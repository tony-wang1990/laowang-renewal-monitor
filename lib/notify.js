// Reminder notifier: config entry + placeholder logic.
// No secrets are hardcoded. All credentials come from environment variables:
//   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, MAIL_TO
//   TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID
//   REMIND_DAYS (comma list, default "30,7,1")
//
// Current behaviour (v0.1 skeleton): find items expiring within the
// configured windows and report what WOULD be sent (logged). Real sending
// is a drop-in: implement sendMail() / sendTelegram() with nodemailer /
// node-telegram-bot-api and call them from notify() when configured.
//
// A daily check runs inside the server (setInterval); an external cron or
// a manual call to GET /api/reminders/check can trigger it too.
function env(name, def) {
  const v = process.env[name];
  return v === undefined || v === '' ? def : v;
}

function config() {
  return {
    smtpHost: env('SMTP_HOST', ''),
    smtpPort: parseInt(env('SMTP_PORT', '587'), 10),
    smtpUser: env('SMTP_USER', ''),
    smtpPass: env('SMTP_PASS', ''),
    mailFrom: env('MAIL_FROM', ''),
    mailTo: env('MAIL_TO', ''),
    telegramBotToken: env('TELEGRAM_BOT_TOKEN', ''),
    telegramChatId: env('TELEGRAM_CHAT_ID', ''),
    remindDays: env('REMIND_DAYS', '30,7,1')
      .split(',').map((s) => parseInt(s.trim(), 10)).filter((n) => !isNaN(n)),
  };
}

function configured() {
  const c = config();
  return {
    email: !!(c.smtpHost && c.smtpUser && c.mailTo),
    telegram: !!(c.telegramBotToken && c.telegramChatId),
  };
}

// Items expiring within `days` (inclusive), sorted by expiry.
function dueItems(items, days) {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return items
    .map((it) => {
      const d = new Date(it.expiry + 'T00:00:00');
      const left = Math.round((d - now) / 86400000);
      return { ...it, daysLeft: left };
    })
    .filter((it) => it.daysLeft >= 0 && it.daysLeft <= days)
    .sort((a, b) => a.daysLeft - b.daysLeft);
}

function buildMessage(items, days) {
  const lines = items.map(
    (it) => `- ${it.name} (${it.type}) expires in ${it.daysLeft} day(s) on ${it.expiry}` +
      (it.cost ? `, ${it.cost} ${it.currency || ''}` : '')
  );
  return `Renewal reminder (within ${days} days):\n${lines.join('\n')}`;
}

// Placeholder sender: logs what would be sent. Replace the bodies of
// sendMail()/sendTelegram() with real implementations when wiring them up.
async function sendMail(subject, text) {
  const c = config();
  if (!c.smtpHost || !c.smtpUser || !c.mailTo) {
    console.log('[notify] email not configured, skipping send. Subject:', subject);
    return { channel: 'email', sent: false, reason: 'not configured' };
  }
  // TODO: wire nodemailer here (SMTP_HOST/PORT/USER/PASS) and send.
  console.log('[notify] email configured — would send to', c.mailTo, '| Subject:', subject);
  console.log(text);
  return { channel: 'email', sent: false, reason: 'placeholder: nodemailer not wired yet' };
}

async function sendTelegram(text) {
  const c = config();
  if (!c.telegramBotToken || !c.telegramChatId) {
    console.log('[notify] telegram not configured, skipping send.');
    return { channel: 'telegram', sent: false, reason: 'not configured' };
  }
  // TODO: POST to https://api.telegram.org/bot<TOKEN>/sendMessage here.
  console.log('[notify] telegram configured — would send to chat', c.telegramChatId);
  console.log(text);
  return { channel: 'telegram', sent: false, reason: 'placeholder: Telegram API not wired yet' };
}

async function notify(items) {
  const c = config();
  const results = [];
  for (const days of c.remindDays) {
    const due = dueItems(items, days);
    if (!due.length) continue;
    const msg = buildMessage(due, days);
    results.push({ windowDays: days, count: due.length, items: due.map((i) => i.name) });
    await sendMail(`Renewal reminder: ${due.length} item(s) within ${days} days`, msg);
    await sendTelegram(msg);
  }
  return { windows: c.remindDays, results, configured: configured() };
}

module.exports = { config, configured, dueItems, buildMessage, notify };
