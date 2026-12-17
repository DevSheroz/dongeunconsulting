/**
 * create-staff-user - provisions a real, loginable account.
 *
 * Creating an account for somebody else requires the service_role key, which
 * bypasses RLS completely and therefore must never reach a browser. This
 * function is the only place it lives.
 *
 * It performs both halves of a user in one call:
 *   1. auth.users     - the credential (this is what makes login possible)
 *   2. public.users    - the profile row carrying `role` (what RLS reads)
 * If the second fails, the first is deleted again so no orphan is left behind.
 *
 * Deploy:  supabase functions deploy create-staff-user
 * Call:    supabase.functions.invoke('create-staff-user', { body: {...} })
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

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

interface Payload {
  email: string;
  full_name: string;
  role: Role;
  username?: string;
  phone?: string;
  /** Job title (MUTAXASSISLIK / LAVOZIMI). Descriptive only; never a role. */
  specialization?: string;
  password?: string;
  /** When true, email an invite instead of setting a password directly. */
  send_invite?: boolean;
  /** Optional: link this account to an existing public.students row. */
  student_id?: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST kutilmoqda' }, 405);

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
  const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
  const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  // ---------------------------------------------------------------
  // 1. AUTHORISE THE CALLER
  //
  // Without this the endpoint would let anyone mint an ADMIN account.
  // The caller's own JWT is used, so their identity cannot be spoofed by
  // anything in the request body.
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

  // An ADMIN may create any role. Other staff may create STUDENT accounts and
  // nothing else - converting a lead into a student is a call-centre job, and
  // it silently failed while this required an ADMIN.
  const CREATE_RIGHTS: Record<string, readonly Role[]> = {
    ADMIN: ALLOWED_ROLES,
    DIRECTOR: ['STUDENT'],
    CALL_CENTER: ['STUDENT'],
    CONSULTANT: ['STUDENT'],
  };
  const callerRole = callerProfile?.role ?? '';
  const mayCreate = CREATE_RIGHTS[callerRole] ?? [];

  if (mayCreate.length === 0) {
    return json({ error: 'Sizda hisob yaratish huquqi yo‘q' }, 403);
  }

  // ---------------------------------------------------------------
  // 2. VALIDATE
  // ---------------------------------------------------------------
  let body: Payload;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'JSON body o‘qib bo‘lmadi' }, 400);
  }

  const email = (body.email || '').trim().toLowerCase();
  const fullName = (body.full_name || '').trim();
  const role = body.role;

  if (!email || !email.includes('@')) return json({ error: 'Email noto‘g‘ri' }, 400);
  if (!fullName) return json({ error: 'To‘liq ism kiritilmadi' }, 400);
  if (!ALLOWED_ROLES.includes(role)) {
    return json({ error: `Role noto‘g‘ri. Ruxsat etilgan: ${ALLOWED_ROLES.join(', ')}` }, 400);
  }
  if (!mayCreate.includes(role)) {
    return json(
      { error: `Sizning rolingiz (${callerRole}) faqat quyidagilarni yarata oladi: ${mayCreate.join(', ')}` },
      403
    );
  }
  if (!body.send_invite && (!body.password || body.password.length < 8)) {
    return json({ error: 'Parol kamida 8 belgidan iborat bo‘lishi kerak' }, 400);
  }

  const username = (body.username || email.split('@')[0]).trim().toLowerCase();

  // ---------------------------------------------------------------
  // 3. CREATE THE AUTH ACCOUNT
  // ---------------------------------------------------------------
  let newUserId: string;

  if (body.send_invite) {
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email);
    if (error) return json({ error: `Taklifnoma yuborilmadi: ${error.message}` }, 400);
    newUserId = data.user.id;
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: body.password,
      email_confirm: true, // no confirmation round-trip; admin vouches for them
    });
    if (error) return json({ error: `Hisob yaratilmadi: ${error.message}` }, 400);
    newUserId = data.user.id;
  }

  // ---------------------------------------------------------------
  // 4. CREATE THE PROFILE ROW - and undo step 3 if it fails
  // ---------------------------------------------------------------
  const { error: profileErr } = await admin.from('users').insert({
    id: newUserId,
    username,
    email,
    full_name: fullName,
    role,
    phone: body.phone || null,
    specialization: (body.specialization || '').trim() || null,
  });

  if (profileErr) {
    await admin.auth.admin.deleteUser(newUserId);
    const hint = profileErr.code === '23505' ? ' (username yoki email band)' : '';
    return json({ error: `Profil yaratilmadi${hint}: ${profileErr.message}` }, 400);
  }

  // A CONSULTANT without a consultants row resolves to my_consultant_id() =
  // NULL and would see zero students, so create it here rather than leaving it
  // as a manual follow-up.
  if (role === 'CONSULTANT') {
    await admin.from('consultants').insert({
      user_id: newUserId,
      full_name: fullName,
      phone: body.phone || null,
      specialization: 'Konsultant',
    });
  }

  // Link an existing student record to this new login, if one was named.
  if (role === 'STUDENT' && body.student_id) {
    await admin.from('students').update({ user_id: newUserId }).eq('id', body.student_id);
  }

  await admin.from('activity_logs').insert({
    user_id: caller.user.id,
    user_name: 'ADMIN',
    action: `Yangi foydalanuvchi yaratildi: ${fullName} (${role})`,
    entity: 'Users',
    entity_id: newUserId,
  });

  // Never echo the password back.
  return json({
    success: true,
    user: { id: newUserId, email, username, full_name: fullName, role },
    invited: Boolean(body.send_invite),
  });
});
