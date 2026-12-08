/**
 * admin-reset-password - sets a new password for an existing account.
 *
 * Changing someone else's password requires the service_role key, which
 * bypasses RLS and must never reach a browser. Editing the password field in
 * the admin UI without this endpoint only rewrites a local record: the UI says
 * it saved, the credential in auth.users is untouched, and the person keeps
 * signing in with their old password.
 *
 * Deploy:  supabase functions deploy admin-reset-password
 * Call:    supabase.functions.invoke('admin-reset-password', { body: {...} })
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

  // ---------------------------------------------------------------
  // 1. AUTHORISE THE CALLER
  // Without this, anyone could reset any password, including an ADMIN's.
  // ---------------------------------------------------------------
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

  // ---------------------------------------------------------------
  // 2. VALIDATE
  // ---------------------------------------------------------------
  let body: { user_id?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'JSON body o‘qib bo‘lmadi' }, 400);
  }

  const targetId = (body.user_id || '').trim();
  const password = body.password || '';

  if (!targetId) return json({ error: 'user_id kiritilmadi' }, 400);
  if (password.length < 8) {
    return json({ error: 'Parol kamida 8 belgidan iborat bo‘lishi kerak' }, 400);
  }

  // The profile row is what the admin UI lists, so a target without one is a
  // stale entry rather than a real account.
  const { data: target } = await admin
    .from('users')
    .select('id, full_name, email, role')
    .eq('id', targetId)
    .single();
  if (!target) return json({ error: 'Foydalanuvchi topilmadi' }, 404);

  if (!isAdmin && target.role !== 'STUDENT') {
    return json({ error: 'Siz faqat talabalar parolini almashtira olasiz' }, 403);
  }

  // ---------------------------------------------------------------
  // 3. SET THE PASSWORD
  // ---------------------------------------------------------------
  const { error: updErr } = await admin.auth.admin.updateUserById(targetId, { password });
  if (updErr) {
    return json({ error: `Parol o‘zgartirilmadi: ${updErr.message}` }, 400);
  }

  // A password set by staff is temporary: the trigger on auth.users has just
  // stamped password_changed_at, so clear it and the student is asked to
  // choose their own on the next sign-in (student_onboarding.sql).
  await admin.from('users').update({ password_changed_at: null }).eq('id', targetId);

  // Never log the password itself.
  await admin.from('activity_logs').insert({
    user_id: caller.user.id,
    user_name: 'ADMIN',
    action: `Parol almashtirildi: ${target.full_name}`,
    entity: 'Users',
    entity_id: targetId,
  });

  return json({ success: true, user: { id: targetId, email: target.email } });
});
