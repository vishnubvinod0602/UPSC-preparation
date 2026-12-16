function env(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing Netlify environment variable: ${name}`);
  return value;
}
async function appsScript(action, args) {
  const response = await fetch(env("APPS_SCRIPT_URL"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      secret: env("NETLIFY_API_SECRET"),
      action,
      args: Array.isArray(args) ? args : [],
      user: null
    })
  });
  const text = await response.text();
  let result;
  try { result = JSON.parse(text); }
  catch { throw new Error("Apps Script returned a non-JSON response."); }
  if (!response.ok || result.ok !== true) throw new Error(result.error || "Weekly report data request failed.");
  return result;
}
function istDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(date);
  const get = type => parts.find(part => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}
function previousWeekRange(now = new Date()) {
  const today = istDateParts(now);
  const current = new Date(`${today}T00:00:00Z`);
  const weekday = current.getUTCDay();
  const daysSinceMonday = (weekday + 6) % 7;
  const monday = new Date(current.getTime() - (daysSinceMonday + 7) * 86400000);
  const sunday = new Date(monday.getTime() + 6 * 86400000);
  return {
    weekStart: monday.toISOString().slice(0, 10),
    weekEnd: sunday.toISOString().slice(0, 10)
  };
}
function hours(ms) { return (Math.max(0, Number(ms || 0)) / 3600000).toFixed(1); }
function studentLines(item) {
  const s = item.snapshot || {};
  const name = String(item.studentName || s.studentName || "Student").slice(0, 60);
  const weak = Array.isArray(s.weakSubjects) && s.weakSubjects.length
    ? s.weakSubjects.slice(0, 3).map(x => `${x.subject} (${Number(x.accuracy).toFixed(0)}%)`).join(", ")
    : "Not enough MCQ data to flag a weak subject";
  const focus = Array.isArray(s.focusSubjects) && s.focusSubjects.length
    ? s.focusSubjects.slice(0, 3).join(", ")
    : "No subject focus data";
  const accuracy = Number(s.mcqAttempted) > 0
    ? `${(Number(s.mcqCorrect || 0) / Math.max(1, Number(s.mcqCorrect || 0) + Number(s.mcqWrong || 0)) * 100).toFixed(1)}%`
    : "—";
  const lines = [
    `👤 ${name}`,
    `• Personal timer: ${(Number(s.individualTimerMs || 0) / 3600000).toFixed(1)} h`
  ];
  if (s.snapshotAvailable === false) {
    lines.push("• Other study metrics: unavailable (no unlocked report snapshot was submitted for this week)");
    return lines.join("\n");
  }
  lines.push(
    `• Study days: ${Number(s.studyDays || 0)}/7 · Progress entries: ${Number(s.progressEntries || 0)}`,
    `• MCQs: ${Number(s.mcqAttempted || 0)} attempted · ${Number(s.mcqCorrect || 0)} correct · ${Number(s.mcqWrong || 0)} wrong · Accuracy: ${accuracy}`,
    `• GS mocks: ${Number(s.gsMocks || 0)} · Average: ${Number(s.avgGsScore || 0).toFixed(1)}/200`,
    `• CSAT: ${Number(s.csatEntries || 0)} practice logs · ${Number(s.csatMocks || 0)} mocks · PYQs: ${Number(s.pyqEntries || 0)}`,
    `• Revisions: ${Number(s.revisionEntries || 0)} · Errors logged: ${Number(s.errorsLogged || 0)} · Topics covered: ${Number(s.topicsCovered || 0)}`,
    `• Weak subjects: ${weak}`,
    `• Main subject focus: ${focus}`
  );
  return lines.join("\n");
}
async function telegramSend(text) {
  const response = await fetch(`https://api.telegram.org/bot${env("TELEGRAM_NOTIFY_BOT_TOKEN")}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: env("TELEGRAM_GROUP_CHAT_ID"),
      text,
      disable_web_page_preview: true
    })
  });
  const result = await response.json();
  if (!response.ok || result.ok !== true) throw new Error(result.description || "Telegram weekly report delivery failed.");
}
export default async function handler() {
  const range = previousWeekRange();
  const state = await appsScript("getWeeklyReportsForDelivery", [range]);
  if (state.sent) return { statusCode: 200, body: JSON.stringify({ ok: true, skipped: "already-sent", ...range }) };
  const ids = String(process.env.ALLOWED_TELEGRAM_IDS || "").split(",").map(x => x.trim()).filter(x => /^\d+$/.test(x));
  if (ids.length !== 2 || new Set(ids).size !== 2) throw new Error("ALLOWED_TELEGRAM_IDS must contain exactly two distinct Telegram IDs.");
  const timerState = await appsScript("getWeeklyTimerSummaryForDelivery", [{ ...range, studentIds: ids }]);
  const saved = (state.reports || []).filter(item => item.weekStart === range.weekStart);
  const items = ids.map((id, index) => {
    const existing = saved.find(item => String(item.studentId) === id);
    const snapshot = existing ? { ...(existing.snapshot || {}) } : { snapshotAvailable: false };
    snapshot.individualTimerMs = Number(timerState.individualByStudent && timerState.individualByStudent[id] || 0);
    snapshot.sharedTimerMs = 0;
    if (!existing) snapshot.snapshotAvailable = false;
    return existing ? { ...existing, snapshot } : { weekStart: range.weekStart, weekEnd: range.weekEnd, studentId: id, studentName: `Student ${index + 1}`, snapshot };
  });
  const sections = items.map(studentLines);
  const sharedHours = (Number(timerState.sharedTimerMs || 0) / 3600000).toFixed(1);
  const text = [
    "📊 UPSC CSE — WEEKLY STUDY REPORT",
    `${range.weekStart} to ${range.weekEnd} · Asia/Kolkata`,
    "",
    ...sections.flatMap((section, index) => index ? ["", section] : [section]),
    `\n👥 Shared group timer: ${sharedHours} h (counted once for the group)`,
    "",
    "This report contains study statistics only. Personal notes and answer explanations are not shared."
  ].filter(Boolean).join("\n");
  await telegramSend(text.slice(0, 3900));
  await appsScript("markWeeklyReportSent", [{ weekStart: range.weekStart }]);
  return { statusCode: 200, body: JSON.stringify({ ok: true, sent: true, students: items.length, snapshotsAvailable: saved.length, ...range }) };
}
