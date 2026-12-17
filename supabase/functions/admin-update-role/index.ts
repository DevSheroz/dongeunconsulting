/**
 * admin-update-role - changes a user's role.
 *
 * Role is the only field RLS reads to decide what someone can see, so it is
 * not writable from the browser: `authenticated` has no UPDATE privilege on
 * public.users.role. Without that restriction any signed-in user could PATCH
 * their own row to ADMIN.
 *
 * This is the only way the column changes, and it requires an ADMIN caller.
 *
 * Deploy:  supabase functions deploy admin-update-role
 * Call:    supabase.functions.invoke('admin-update-role', { body: {...} })
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

// Must match users_role_check in the database.
const ALLOWED_ROLES = ['STUDENT', 'CONSULTANT', 'CALL_CENTER', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT'] as const;
type Role = (typeof ALLOWED_ROLES)[number];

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

  if (callerProfile?.role !== 'ADMIN') {
    return json({ error: 'Faqat ADMIN rolni o‘zgartira oladi' }, 403);
  }

  let body: { user_id?: string; role?: Role };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'JSON body o‘qib bo‘lmadi' }, 400);
  }

  const targetId = (body.user_id || '').trim();
  const role = body.role;

  if (!targetId) return json({ error: 'user_id kiritilmadi' }, 400);
  if (!role || !ALLOWED_ROLES.includes(role)) {
    return json({ error: `Role noto‘g‘ri. Ruxsat etilgan: ${ALLOWED_ROLES.join(', ')}` }, 400);
  }

  const { data: target } = await admin
    .from('users')
    .select('id, full_name, role, phone')
    .eq('id', targetId)
    .single();
  if (!target) return json({ error: 'Foydalanuvchi topilmadi' }, 404);
  if (target.role === role) return json({ success: true, unchanged: true });

  // Never leave the system without an administrator - including by an admin
  // demoting themselves.
  if (target.role === 'ADMIN' && role !== 'ADMIN') {
    const { count } = await admin
      .from('users')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'ADMIN');
    if ((count ?? 0) <= 1) {
      return json({ error: 'Tizimdagi yagona ADMIN rolini o‘zgartirib bo‘lmaydi' }, 400);
    }
  }

  const { error: updErr } = await admin
    .from('users')
    .update({ role, updated_at: new Date().toISOString() })
    .eq('id', targetId);
  if (updErr) return json({ error: `Rol o‘zgartirilmadi: ${updErr.message}` }, 400);

  // A CONSULTANT without a consultants row resolves to my_consultant_id() =
  // NULL and would see zero students, so make sure one exists - the same thing
  // create-staff-user does when provisioning a consultant.
  if (role === 'CONSULTANT') {
    const { data: existing } = await admin
      .from('consultants')
      .select('id')
      .eq('user_id', targetId)
      .maybeSingle();
    if (!existing) {
      await admin.from('consultants').insert({
        user_id: targetId,
        full_name: target.full_name,
        phone: target.phone || null,
        specialization: 'Konsultant',
      });
    }
  }

  await admin.from('activity_logs').insert({
    user_id: caller.user.id,
    user_name: 'ADMIN',
    action: `Rol o‘zgartirildi: ${target.full_name} (${target.role} → ${role})`,
    entity: 'Users',
    entity_id: targetId,
  });

  return json({ success: true, user: { id: targetId, role } });
});
