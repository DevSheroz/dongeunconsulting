/**
 * delete-staff-user - removes both halves of an account.
 *
 * The counterpart to create-staff-user. Deleting only the public.users profile
 * would leave a working credential behind: the person could still authenticate,
 * they would simply have no role. Deleting only the auth.users row would leave
 * an orphan profile. Both must go, and only the service_role key can touch
 * auth.users - hence an Edge Function.
 *
 * activity_logs.user_id is ON DELETE SET NULL and carries user_name as text, so
 * the audit trail survives with the actor's name intact.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST kutilmoqda' }, 405);

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
  const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
  const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return json({ error: 'Avtorizatsiya talab qilinadi' }, 401);

  const callerClient = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: caller, error: callerErr } = await callerClient.auth.getUser();
  if (callerErr || !caller?.user) return json({ error: 'Sessiya yaroqsiz' }, 401);

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // auth_role() is asked as the caller rather than read with the service key,
  // so it applies exactly the rules RLS does - including returning NULL for an
  // ADMIN session that has not passed 2FA once enforcement is switched on.
  const { data: callerRoleRaw } = await callerClient.rpc('auth_role');
  const callerProfile = { role: (callerRoleRaw as string | null) ?? '' };
  // Staff may manage STUDENT accounts only; an ADMIN may manage anyone. The
  // target's role is re-read from the database rather than trusted from the
  // request, so a caller cannot widen their own reach by lying about it.
  const STAFF_ROLES = ['DIRECTOR', 'CALL_CENTER', 'CONSULTANT'];
  const callerRole = callerProfile?.role ?? '';
  const isAdmin = callerRole === 'ADMIN';
  const isStaff = STAFF_ROLES.includes(callerRole);

  if (!isAdmin && !isStaff) {
    return json({ error: 'Sizda bu amalni bajarish huquqi yo‘q' }, 403);
  }

  let body: { user_id?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'JSON body o‘qib bo‘lmadi' }, 400);
  }

  const targetId = (body.user_id || '').trim();
  if (!targetId) return json({ error: 'user_id kiritilmadi' }, 400);

  // Deleting yourself would end your own session mid-request.
  if (targetId === caller.user.id) {
    return json({ error: 'O‘z hisobingizni o‘chira olmaysiz' }, 400);
  }

  const { data: target } = await admin
    .from('users').select('id, full_name, role').eq('id', targetId).single();
  if (!target) return json({ error: 'Foydalanuvchi topilmadi' }, 404);

  if (!isAdmin && target.role !== 'STUDENT') {
    return json({ error: 'Siz faqat talaba hisobini o‘chira olasiz' }, 403);
  }

  // Never leave the system without an administrator.
  if (target.role === 'ADMIN') {
    const { count } = await admin
      .from('users').select('id', { count: 'exact', head: true }).eq('role', 'ADMIN');
    if ((count ?? 0) <= 1) {
      return json({ error: 'Tizimdagi yagona ADMIN o‘chirib bo‘lmaydi' }, 400);
    }
  }

  // Order matters: drop the credential first. If the profile delete then fails,
  // the leftover is a role with no login - inert. The reverse would leave a
  // working login with no role.
  const { error: authErr } = await admin.auth.admin.deleteUser(targetId);
  if (authErr && !/not found/i.test(authErr.message)) {
    return json({ error: `Hisob o‘chirilmadi: ${authErr.message}` }, 400);
  }

  const { error: profileErr } = await admin.from('users').delete().eq('id', targetId);
  if (profileErr) return json({ error: `Profil o‘chirilmadi: ${profileErr.message}` }, 400);

  await admin.from('activity_logs').insert({
    user_id: caller.user.id,
    user_name: 'ADMIN',
    action: `Foydalanuvchi o‘chirildi: ${target.full_name} (${target.role})`,
    entity: 'Users',
    entity_id: targetId,
  });

  return json({ success: true, deleted: targetId });
});
