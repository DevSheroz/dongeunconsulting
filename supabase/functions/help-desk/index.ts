/**
 * help-desk - files a "Yordam" report and tells the admins on Telegram.
 *
 * The browser cannot insert into support_requests: this function writes the
 * row with the sender taken from the verified JWT, so a report cannot be
 * filed under someone else's name, then posts it through the bot.
 *
 * Secrets (supabase secrets set ...):
 *   TELEGRAM_BOT_TOKEN       from @BotFather
 *   TELEGRAM_ADMIN_CHAT_IDS  comma-separated chat ids that receive reports;
 *                            each person must have pressed Start on the bot
 *
 * Deploy:  supabase functions deploy help-desk
 * Call:    supabase.functions.invoke('help-desk', { body: { area, message, page, user_agent, screenshot_path? } })
 *
 * A screenshot is uploaded by the browser to the private "support" bucket
 * under "<user_id>/" first; only its path comes here.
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

/** Mirrors HelpArea in src/lib/helpDesk.ts and the table's CHECK. */
const AREA_LABELS: Record<string, string> = {
  students: 'Talabalar',
  roadmap: 'Yo‘l xaritasi',
  documents: 'Hujjatlar',
  payments: 'To‘lovlar',
  leads: 'Lidlar',
  tariffs: 'Tariflar',
  profile: 'Profil',
  login: 'Kirish va parol',
  other: 'Boshqa',
};

const MESSAGE_MAX = 500;
/** Per user. Enough for a real problem, not enough to flood the admins' phones. */
const RATE_LIMIT = 5;
const RATE_WINDOW_MIN = 10;

/** Telegram's HTML mode: these three are the only characters to escape. */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST kutilmoqda' }, 405);

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
  const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
  const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const BOT_TOKEN = Deno.env.get('TELEGRAM_BOT_TOKEN') || '';
  const CHAT_IDS = (Deno.env.get('TELEGRAM_ADMIN_CHAT_IDS') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  // ---------------------------------------------------------------
  // 1. WHO IS ASKING
  // ---------------------------------------------------------------
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return json({ error: 'Avtorizatsiya talab qilinadi' }, 401);

  const callerClient = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: caller, error: callerErr } = await callerClient.auth.getUser();
  if (callerErr || !caller?.user) return json({ error: 'Sessiya yaroqsiz' }, 401);

  // Asked as the caller, so it follows RLS exactly - NULL for a user with no
  // profile, or an ADMIN who has not passed 2FA while it is enforced.
  const { data: roleRaw } = await callerClient.rpc('auth_role');
  const role = (roleRaw as string | null) ?? '';
  if (!role) return json({ error: 'Profil topilmadi' }, 403);

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // ---------------------------------------------------------------
  // 2. VALIDATE
  // ---------------------------------------------------------------
  let body: { area?: string; message?: string; page?: string; user_agent?: string; screenshot_path?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'JSON body o‘qib bo‘lmadi' }, 400);
  }

  const area = (body.area || '').trim();
  const message = (body.message || '').trim();
  const page = (body.page || '').trim().slice(0, 300);
  const userAgent = (body.user_agent || '').trim().slice(0, 500);
  const screenshotPath = (body.screenshot_path || '').trim();

  if (!AREA_LABELS[area]) return json({ error: 'Bo‘lim noto‘g‘ri' }, 400);
  if (!message) return json({ error: 'Muammoni qisqacha yozing' }, 400);
  if (message.length > MESSAGE_MAX) {
    return json({ error: `Xabar ${MESSAGE_MAX} belgidan oshmasin` }, 400);
  }

  // A screenshot must sit in the caller's own folder and actually exist, so a
  // report cannot point at someone else's file.
  let screenshot: Blob | null = null;
  if (screenshotPath) {
    const ownFile = new RegExp(`^${caller.user.id}/[A-Za-z0-9._-]+\\.(png|jpe?g|webp)$`, 'i');
    if (!ownFile.test(screenshotPath)) return json({ error: 'Skrinshot manzili noto‘g‘ri' }, 400);
    const { data: file, error: fileErr } = await admin.storage.from('support').download(screenshotPath);
    if (fileErr || !file) return json({ error: 'Skrinshot topilmadi, qayta yuklang' }, 400);
    screenshot = file;
  }

  const since = new Date(Date.now() - RATE_WINDOW_MIN * 60_000).toISOString();
  const { count } = await admin
    .from('support_requests')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', caller.user.id)
    .gte('created_at', since);
  if ((count ?? 0) >= RATE_LIMIT) {
    return json({ error: `Juda ko‘p xabar. ${RATE_WINDOW_MIN} daqiqadan so‘ng qayta urining` }, 429);
  }

  const { data: profile } = await admin.from('users').select('full_name').eq('id', caller.user.id).single();
  const userName = profile?.full_name || caller.user.email || 'Noma’lum';

  // ---------------------------------------------------------------
  // 3. SAVE - before Telegram, so a bot outage never loses a report
  // ---------------------------------------------------------------
  const { data: row, error: insErr } = await admin
    .from('support_requests')
    .insert({
      user_id: caller.user.id,
      user_name: userName,
      user_role: role,
      area,
      message,
      page: page || null,
      user_agent: userAgent || null,
      screenshot_path: screenshot ? screenshotPath : null,
    })
    .select('id, created_at')
    .single();
  if (insErr || !row) return json({ error: `Xabar saqlanmadi: ${insErr?.message || 'noma’lum xato'}` }, 500);

  // ---------------------------------------------------------------
  // 4. TELL THE ADMINS
  // ---------------------------------------------------------------
  const when = new Intl.DateTimeFormat('uz-UZ', {
    timeZone: 'Asia/Tashkent',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(row.created_at));

  const text = [
    `<b>Yordam so‘rovi: ${esc(AREA_LABELS[area])}</b>`,
    '',
    esc(message),
    '',
    `<b>Kimdan:</b> ${esc(userName)} (${esc(role)})`,
    `<b>Sahifa:</b> ${esc(page || '-')}`,
    `<b>Vaqt:</b> ${esc(when)}`,
    `<b>Brauzer:</b> ${esc(userAgent || '-')}`,
  ].join('\n');

  let notified = false;
  if (BOT_TOKEN && CHAT_IDS.length > 0) {
    const results = await Promise.all(
      CHAT_IDS.map(async (chatId) => {
        try {
          const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }),
          });
          if (!res.ok) {
            console.error('Telegram sendMessage failed', chatId, res.status, await res.text());
            return false;
          }
          // The picture follows as a reply to the text, so the two stay paired
          // in the chat. A failed photo does not undo the delivered text.
          if (screenshot) {
            const sent = await res.json().catch(() => null);
            const form = new FormData();
            form.append('chat_id', chatId);
            form.append('photo', screenshot, screenshotPath.split('/').pop() || 'screenshot.png');
            form.append('caption', 'Skrinshot');
            if (sent?.result?.message_id) {
              form.append('reply_parameters', JSON.stringify({ message_id: sent.result.message_id }));
            }
            const photo = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, { method: 'POST', body: form });
            if (!photo.ok) console.error('Telegram sendPhoto failed', chatId, photo.status, await photo.text());
          }
          return true;
        } catch (err) {
          console.error('Telegram sendMessage exception', chatId, err);
          return false;
        }
      })
    );
    notified = results.some(Boolean);
  } else {
    console.error('help-desk: TELEGRAM_BOT_TOKEN or TELEGRAM_ADMIN_CHAT_IDS is not set');
  }

  if (notified) {
    await admin.from('support_requests').update({ telegram_sent_at: new Date().toISOString() }).eq('id', row.id);
  }

  return json({ success: true, id: row.id, notified });
});
