/**
 * mfa-backup-codes — one-time recovery codes for TOTP two-factor auth.
 *
 * Supabase Auth has TOTP but no backup codes, so they live here:
 *
 *   { action: 'status' }    → how many unused codes the caller has left.
 *   { action: 'generate' }  → replaces the caller's codes with 10 new ones and
 *                             returns them ONCE. Requires an aal2 session, so a
 *                             stolen password alone cannot mint codes.
 *   { action: 'redeem', code }
 *                           → for someone who has passed the password step
 *                             (aal1) but lost their authenticator. A valid code
 *                             removes their TOTP factors; they then sign in with
 *                             the password alone and must enrol again (an ADMIN
 *                             is forced to, once enforcement is on).
 *
 * Only SHA-256 hashes are stored. The codes carry ~49 bits of randomness each
 * and redemption is rate limited, so a fast hash is sufficient.
 *
 * Deploy:  supabase functions deploy mfa-backup-codes
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json', ...extra },
  });

const CODE_COUNT = 10;
// No 0/o, 1/l/i: codes get read off paper.
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

// Redemption limits, per 15 minutes.
const WINDOW_MINUTES = 15;
const MAX_FAILS_PER_USER = 5;
const MAX_FAILS_PER_IP = 20;

const normalize = (code: string) => code.toLowerCase().replace(/[^a-z0-9]/g, '');

const sha256 = async (text: string) => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
};

/** Unbiased random code, formatted xxxxx-xxxxx. */
const randomCode = () => {
  const out: string[] = [];
  const limit = 256 - (256 % ALPHABET.length);
  while (out.length < 10) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    for (const b of bytes) {
      if (b < limit && out.length < 10) out.push(ALPHABET[b % ALPHABET.length]);
    }
  }
  return `${out.slice(0, 5).join('')}-${out.slice(5).join('')}`;
};

/** Claims of a JWT that auth.getUser() has already verified. */
const claimsOf = (authHeader: string): Record<string, unknown> => {
  try {
    const part = authHeader.replace(/^Bearer\s+/i, '').split('.')[1];
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, '=')));
  } catch {
    return {};
  }
};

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
  const userId = caller.user.id;
  const aal = claimsOf(authHeader).aal;

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || null;
  const record = (event: string, success: boolean, detail?: string) =>
    admin.from('auth_security_events').insert({ user_id: userId, event, success, ip, detail: detail ?? null });

  let body: { action?: string; code?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'JSON body o‘qib bo‘lmadi' }, 400);
  }

  // -----------------------------------------------------------------
  if (body.action === 'status') {
    const { count } = await admin
      .from('mfa_backup_codes')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .is('used_at', null);
    return json({ remaining: count ?? 0 });
  }

  // -----------------------------------------------------------------
  if (body.action === 'generate') {
    if (aal !== 'aal2') {
      return json({ error: 'Zaxira kodlar uchun avval 2FA kodini kiriting' }, 403);
    }
    const codes = Array.from({ length: CODE_COUNT }, randomCode);
    const rows = await Promise.all(
      codes.map(async (c) => ({ user_id: userId, code_hash: await sha256(normalize(c)) }))
    );

    // Old codes stop working the moment new ones exist.
    const { error: delErr } = await admin.from('mfa_backup_codes').delete().eq('user_id', userId);
    if (delErr) return json({ error: 'Eski kodlarni o‘chirib bo‘lmadi' }, 500);
    const { error: insErr } = await admin.from('mfa_backup_codes').insert(rows);
    if (insErr) return json({ error: 'Kodlarni saqlab bo‘lmadi' }, 500);

    await record('backup_codes_generated', true);
    return json({ codes });
  }

  // -----------------------------------------------------------------
  if (body.action === 'redeem') {
    const since = new Date(Date.now() - WINDOW_MINUTES * 60_000).toISOString();

    const [{ count: userFails }, { count: ipFails }] = await Promise.all([
      admin
        .from('auth_security_events')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('event', 'backup_code_redeem')
        .eq('success', false)
        .gte('created_at', since),
      ip
        ? admin
            .from('auth_security_events')
            .select('id', { count: 'exact', head: true })
            .eq('ip', ip)
            .eq('event', 'backup_code_redeem')
            .eq('success', false)
            .gte('created_at', since)
        : Promise.resolve({ count: 0 }),
    ]);

    if ((userFails ?? 0) >= MAX_FAILS_PER_USER || (ipFails ?? 0) >= MAX_FAILS_PER_IP) {
      await record('backup_code_redeem', false, 'rate_limited');
      return json(
        { error: `Juda ko‘p noto‘g‘ri urinish. ${WINDOW_MINUTES} daqiqadan so‘ng qayta urining.` },
        429,
        { 'Retry-After': String(WINDOW_MINUTES * 60) }
      );
    }

    const code = normalize(body.code || '');
    if (code.length !== 10) {
      await record('backup_code_redeem', false, 'malformed');
      return json({ error: 'Zaxira kod noto‘g‘ri' }, 400);
    }

    const hash = await sha256(code);
    const { data: match } = await admin
      .from('mfa_backup_codes')
      .update({ used_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('code_hash', hash)
      .is('used_at', null)
      .select('id');

    if (!match || match.length === 0) {
      await record('backup_code_redeem', false, 'no_match');
      return json({ error: 'Zaxira kod noto‘g‘ri yoki allaqachon ishlatilgan' }, 400);
    }

    // Remove the lost authenticator. Remaining codes belonged to it, so they go
    // too; the user generates a fresh set after enrolling again.
    const { data: factors, error: listErr } = await admin.auth.admin.mfa.listFactors({ userId });
    if (listErr) return json({ error: '2FA qurilmalarini o‘qib bo‘lmadi' }, 500);
    for (const f of factors?.factors ?? []) {
      const { error } = await admin.auth.admin.mfa.deleteFactor({ id: f.id, userId });
      if (error) return json({ error: '2FA qurilmasini o‘chirib bo‘lmadi' }, 500);
    }
    await admin.from('mfa_backup_codes').delete().eq('user_id', userId);

    await record('backup_code_redeem', true);
    await admin.from('activity_logs').insert({
      user_id: userId,
      user_name: caller.user.email ?? null,
      action: 'Zaxira kod ishlatildi — 2FA qurilmasi o‘chirildi',
      entity: 'Auth',
      entity_id: userId,
    });

    return json({ success: true });
  }

  return json({ error: 'Noma’lum action' }, 400);
});
