/** Shared Telegram inline keyboards used by initial setup and subsequent edits. */
export function timerKeyboard(miniAppUrl = "") {
  const rows = [];
  if (miniAppUrl) rows.push([{ text: "🚀 OPEN UPSC STUDY MINI APP", url: miniAppUrl }]);
  rows.push([{ text: "🛠 ADMIN CONTROL CENTRE", callback_data: "admin|open" }]);
  return { inline_keyboard: rows };
}

export function adminKeyboard() {
  return { inline_keyboard: [
    [
      { text: "🌅 Reset today", callback_data: "admin|reset|day" },
      { text: "🗓 Reset this week", callback_data: "admin|reset|week" }
    ],
    [{ text: "⏱ Reset all timer totals", callback_data: "admin|reset|complete" }],
    [{ text: "🗑 Clear ALL study records", callback_data: "admin|reset|record" }],
    [{ text: "↩ Return to study timers", callback_data: "admin|back" }]
  ] };
}

export function confirmKeyboard(token) {
  return { inline_keyboard: [
    [{ text: "⚠️ YES — CONFIRM RESET", callback_data: `admin|confirm|${token}` }],
    [{ text: "✖ Cancel — keep my data", callback_data: `admin|cancel|${token}` }]
  ] };
}

export function timerPanelText(details = "Tap the button below to open your study dashboard directly inside Telegram.") {
  return `🎓  UPSC STUDY COMMAND CENTRE\n━━━━━━━━━━━━━━━━━━━━\n${details}\n\n📱 OPEN THE MINI APP for individual timers, the shared timer, daily checklist and partner progress.\n\n👥 Both approved students can use this same group button. Your Telegram account securely identifies your own study space.\n\n🔐 Access is restricted to the two authorised student accounts. Shared reminders continue as separate group messages.`;
}
