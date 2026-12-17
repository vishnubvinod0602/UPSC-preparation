
import { adapt } from "./_compat.mjs";
import { getAppsScriptConfig, getAppsScriptSecret } from "./_apps-script-config.mjs";

const MOCK = [
  "2027-04-15",
  "2027-04-18",
  "2027-04-21",
  "2027-04-24",
  "2027-04-27",
  "2027-04-30",
  "2027-05-03",
  "2027-05-06",
  "2027-05-09",
  "2027-05-12",
  "2027-05-15",
  "2027-05-18"
];

async function appsScript(action, args = []) {
  const { url } = getAppsScriptConfig();
  const secret = getAppsScriptSecret();

  const response = await fetch(url, {
    redirect: "follow",
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      secret,
      action,
      args,
      user: {
        id: "0",
        name: "UPSC Scheduler",
        username: "scheduler",
        isAdmin: false
      }
    })
  });

  const result = await response.json();

  if (!response.ok || result.ok !== true) {
    throw new Error(result.error || "Apps Script request failed.");
  }

  return result;
}

function getIndiaDate() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map(part => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function addDays(dateString, days) {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));

  return date.toISOString().slice(0, 10);
}

async function handler(event) {
  const token = process.env.TELEGRAM_NOTIFY_BOT_TOKEN;
  const chat = process.env.TELEGRAM_GROUP_CHAT_ID;

  if (!token || !chat) {
    throw new Error("Telegram bot token or group ID is missing.");
  }

  // Read the saved schedule from Apps Script.
  const scheduleResult = await appsScript("getSchedule");
  const schedule = scheduleResult.schedule;

  const date = getIndiaDate();

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).format(new Date());

  const [hh, mm] = parts.split(":").map(Number);
  const minute = hh * 60 + mm;

  const due = [];

  const messages = {
    daily: "Daily UPSC study reminder: update today's progress and complete your planned targets.",
    csat: "CSAT reminder: complete your daily 30-minute CSAT practice.",
    revision: "Revision check: review your revision planner and error log."
  };

  for (const key of ["daily", "csat", "revision"]) {
    const item = schedule[key];

    if (!item?.enabled) continue;

    const [h, m] = item.time.split(":").map(Number);
    const scheduledMinute = h * 60 + m;

    if (
      minute >= scheduledMinute &&
      minute < scheduledMinute + 5
    ) {
      due.push({
        key: `${key}_${date}`,
        text: messages[key]
      });
    }
  }

  // Check whether a mock reminder is due.
  if (schedule.mock?.enabled) {
    const targetDate = addDays(
      date,
      Number(schedule.mock.daysBefore || 0)
    );

    const [h, m] = schedule.mock.time.split(":").map(Number);
    const scheduledMinute = h * 60 + m;

    if (
      minute >= scheduledMinute &&
      minute < scheduledMinute + 5 &&
      MOCK.includes(targetDate)
    ) {
      due.push({
        key: `mock_${date}_${targetDate}`,
        text: `Reminder: GS full-length mock ${MOCK.indexOf(targetDate) + 1} is scheduled for ${targetDate}.`
      });
    }
  }

  let sentCount = 0;
  let skippedCount = 0;

  for (const item of due) {
    // Atomically claim the notification key before contacting Telegram. The
    // Apps Script lock prevents overlapping scheduled invocations from sending
    // the same reminder. A stale claim can be reclaimed after ten minutes.
    const claim = await appsScript("claimNotification", [item.key]);
    if (!claim.claimed) { skippedCount++; continue; }

    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          chat_id: chat,
          text: item.text
        })
      }
    );

    const telegram = await response.json();

    if (!response.ok || telegram.ok !== true) {
      throw new Error(
        telegram.description || "Telegram message failed."
      );
    }

    // Record successful delivery in Apps Script.
    await appsScript("markNotificationSent", [item.key]);

    sentCount++;
  }

  return {
    statusCode: 200,
    body: JSON.stringify({
      ok: true,
      sent: sentCount,
      skipped: skippedCount,
      checked: due.length
    })
  };
}

export default adapt(handler);
