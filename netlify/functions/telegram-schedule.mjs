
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

async function getMiniAppLink(token) {
  const response = await fetch(`https://api.telegram.org/bot${token}/getMe`, { method: "POST" });
  const data = await response.json();
  if (!response.ok || data.ok !== true || !data.result?.username) throw new Error(data.description || "Could not resolve the Telegram Mini App bot username.");
  return `https://t.me/${data.result.username}?startapp=study`;
}

async function handler(event) {
  const token = process.env.TELEGRAM_NOTIFY_BOT_TOKEN;
  const miniAppBotToken = process.env.TELEGRAM_TIMER_BOT_TOKEN;
  const chat = process.env.TELEGRAM_GROUP_CHAT_ID;

  if (!token || !chat) {
    throw new Error("Telegram notification bot token or group ID is missing.");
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
    daily: "📋 Your daily UPSC checklist is ready. Open the Telegram Study Mini App to view and update your personal checklist and focus timer. Both students can see each other’s progress and encourage one another.",
    newspaper: "📰 Good morning! Newspaper time. Read today's newspaper, identify important national and international developments, and make concise issue-based notes for UPSC. Focus on relevance, causes, implications and possible solutions.",
    csat: "CSAT reminder: complete your daily 30-minute CSAT practice.",
    revision: "Revision check: review your revision planner and error log."
  };

  for (const key of ["daily", "newspaper", "csat", "revision"]) {
    const item = schedule[key];

    if (!item?.enabled) continue;

    const [h, m] = item.time.split(":").map(Number);
    const scheduledMinute = h * 60 + m;

    if (
      minute >= scheduledMinute
    ) {
      let text = messages[key];
      if (key === "daily") {
        if (!miniAppBotToken) throw new Error("TELEGRAM_TIMER_BOT_TOKEN is required for the Telegram Study Mini App.");
        due.push({ key: `daily_${date}`, text, deliveryToken: token, needsMiniAppLink: true });
        continue;
      }
      due.push({
        key: `${key}_${date}`,
        text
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
    // the same reminder. A failed delivery claim can be reclaimed after two minutes; reminders remain eligible after their scheduled time until successfully delivered.
    const claim = await appsScript("claimNotification", [item.key]);
    if (!claim.claimed) { skippedCount++; continue; }

    const deliveryToken = item.deliveryToken || token;
    let deliveryText = item.text;
    if (item.needsMiniAppLink) deliveryText += `\n\n📱 Open Study Mini App: ${await getMiniAppLink(miniAppBotToken)}`;
    const response = await fetch(
      `https://api.telegram.org/bot${deliveryToken}/sendMessage`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          chat_id: chat,
          text: deliveryText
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
