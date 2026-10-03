/**
 * DONG-EUN CONSULTING CRM - TELEGRAM & INSTAGRAM INTEGRATION MODULE
 * Real-time Lead Automation Webhook Handlers
 */

export const INSTAGRAM_BUSINESS_CONFIG = {
  handle: '@dongeunconsulting',
  pageUrl: 'https://www.instagram.com/dongeunconsulting?igsi=ZDZmNXd0NmN1MXQ=',
  webhookEndpoint: '/api/v1/webhooks/instagram',
};

export const TELEGRAM_BUSINESS_CONFIG = {
  handle: '@DongEunConsulting_Fergana',
  channelUrl: 'https://t.me/DongEunConsulting_Fergana',
  webhookEndpoint: '/api/v1/webhooks/telegram',
};

export interface TelegramIncomingMessage {
  update_id: number;
  message?: {
    message_id: number;
    from: {
      id: number;
      is_bot: boolean;
      first_name: string;
      last_name?: string;
      username?: string;
    };
    contact?: {
      phone_number: string;
      first_name: string;
      last_name?: string;
    };
    text?: string;
    date: number;
  };
}

export interface InstagramIncomingPayload {
  object: string;
  entry: Array<{
    id: string;
    time: number;
    messaging?: Array<{
      sender: { id: string };
      recipient: { id: string };
      timestamp: number;
      message?: { text: string };
    }>;
    changes?: Array<{
      field: string;
      value: {
        leadgen_id?: string;
        created_time?: number;
        page_id?: string;
        form_id?: string;
      };
    }>;
  }>;
}

/**
 * Parses Telegram Bot / Channel Webhook update into a CRM Lead structure for @DongEunConsulting_Fergana
 */
export const parseTelegramWebhookToLead = (payload: TelegramIncomingMessage) => {
  if (!payload.message) return null;

  const from = payload.message.from;
  const contact = payload.message.contact;
  const text = payload.message.text || '';

  const firstName = contact?.first_name || from.first_name || 'Telegram';
  const lastName = contact?.last_name || from.last_name || 'Murojaatchi';
  const phone = contact?.phone_number
    ? (contact.phone_number.startsWith('+') ? contact.phone_number : `+${contact.phone_number}`)
    : '+998 90 000-00-00';
  const telegramHandle = from.username ? `@${from.username}` : `@DongEunConsulting_Fergana`;

  let interestedProgram = 'TIL KURSI - TOPIKSIZ';
  if (text.toLowerCase().includes('bakalavr')) interestedProgram = 'BAKALAVR - TOPIK 3 / IELTS 5.5';
  else if (text.toLowerCase().includes('magistr')) interestedProgram = 'MAGISTRATURA - TOPIK 3 / IELTS 5.5';
  else if (text.toLowerCase().includes('viza') || text.toLowerCase().includes('kasb')) interestedProgram = 'KASBIY TA’LIM ELECTRON VIZA';

  return {
    first_name: firstName,
    last_name: lastName,
    phone: phone,
    telegram: telegramHandle,
    interested_program: interestedProgram,
    topik_level: 'Yo‘q',
    ielts_score: 'Yo‘q',
    lead_source: 'Telegram' as const,
    status: 'Yangi Murojaat' as const,
    notes: `@DongEunConsulting_Fergana Telegram orqali kelib tushdi. Xabar: "${text}"`,
  };
};

/**
 * Parses Instagram Direct DM / Lead Form Webhook update into a CRM Lead structure for @dongeunconsulting
 */
export const parseInstagramWebhookToLead = (payload: InstagramIncomingPayload) => {
  if (!payload.entry || payload.entry.length === 0) return null;

  const entry = payload.entry[0];
  if (entry.messaging && entry.messaging.length > 0) {
    const msg = entry.messaging[0];
    const text = msg.message?.text || 'Instagram Direct Murojaat';

    return {
      first_name: 'Instagram',
      last_name: 'Klient',
      phone: '+998 90 000-00-00',
      telegram: undefined,
      interested_program: 'BAKALAVR - TOPIK 3 / IELTS 5.5',
      topik_level: 'Yo‘q',
      ielts_score: 'Yo‘q',
      lead_source: 'Instagram' as const,
      status: 'Yangi Murojaat' as const,
      notes: `@dongeunconsulting Instagram DM orqali yuborilgan xabar: "${text}"`,
    };
  }

  return null;
};
