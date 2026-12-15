
import { adapt } from "./_compat.mjs";
import { jwtVerify } from "jose";
import { randomUUID } from "node:crypto";

const ISSUER = "https://oauth.telegram.org";
const JWKS = new URL("https://oauth.telegram.org/.well-known/jwks.json");

const DEFAULT_SCHEDULE = {
  timezone: "Asia/Kolkata",
  daily: { enabled: true, time: "07:00" },
  csat: { enabled: true, time: "19:00" },
  revision: { enabled: true, time: "08:00" },
  mock: { enabled: true, time: "07:00", daysBefore: 1 }
};

const MOCK_DATES = [
  "2027-04-15", "2027-04-19", "2027-04-23",
  "2027-04-27", "2027-05-01", "2027-05-05",
  "2027-05-09", "2027-05-13", "2027-05-17", "2027-05-20"
];

function env(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing Netlify environment variable: ${name}`);
  return value;
}

function parseCookies(header = "") {
  return Object.fromEntries(
    header.split(";").map(x => x.trim()).filter(Boolean).map(x => {
      const i = x.indexOf("=");
      return [
        decodeURIComponent(x.slice(0, i)),
        decodeURIComponent(x.slice(i + 1))
      ];
    })
  );
}

function json(statusCode, body, headers = {}) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers
    },
    body: JSON.stringify(body)
  };
}

function allowedIds() {
  const ids = env("ALLOWED_TELEGRAM_IDS")
    .split(",").map(x => x.trim()).filter(Boolean);

  if (
    ids.length !== 2 ||
    ids.some(x => !/^\d+$/.test(x)) ||
    new Set(ids).size !== 2
  ) {
    throw new Error(
      "ALLOWED_TELEGRAM_IDS must contain exactly two different numeric Telegram user IDs."
    );
  }

  return ids;
}

function adminId() {
  const id = env("ADMIN_TELEGRAM_ID").trim();

  if (!allowedIds().includes(id)) {
    throw new Error(
      "ADMIN_TELEGRAM_ID must be one of the two approved Telegram IDs."
    );
  }

  return id;
}

async function sessionUser(event) {
  const cookies = parseCookies(event.headers.cookie || "");
  const token = cookies.study_session;

  if (!token) throw new Error("Please sign in with Telegram.");

  const secret = new TextEncoder().encode(env("SESSION_SECRET"));

  const { payload } = await jwtVerify(token, secret, {
    issuer: "upsc-study-group",
    audience: "upsc-study-group"
  });

  const id = String(payload.tgId || "");

  if (!allowedIds().includes(id)) {
    throw new Error("This Telegram account is not approved.");
  }

  return {
    id,
    name: String(payload.name || ""),
    username: String(payload.username || ""),
    isAdmin: id === adminId()
  };
}

async function requireAdmin(event) {
  const user = await sessionUser(event);
  if (!user.isAdmin) throw new Error("Administrator access only.");
  return user;
}

async function appsScript(action, args, user) {
  const response = await fetch(env("APPS_SCRIPT_URL"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      secret: env("NETLIFY_API_SECRET"),
      action,
      args,
      user
    })
  });

  const text = await response.text();

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      "Apps Script returned an invalid response. Check the Web App deployment and URL."
    );
  }

  if (!response.ok || data.ok === false) {
    throw new Error(data.error || `Apps Script request failed (${response.status}).`);
  }

  return data;
}

function validateRecord(record) {
  const types = [
    "progress", "mock", "error", "csat", "pyq", "revision", "syllabus", "masterplan", "csatmock"
  ];

  if (
    !record ||
    !types.includes(String(record.recordType)) ||
    !record.ciphertext ||
    !record.iv
  ) {
    throw new Error("Incomplete encrypted record.");
  }

  if (
    String(record.ciphertext).length > 90000 ||
    String(record.iv).length > 100
  ) {
    throw new Error("Encrypted record is too large or invalid.");
  }
}

function validateSchedule(schedule) {
  const result = { timezone: "Asia/Kolkata" };

  for (const key of ["daily", "csat", "revision", "mock"]) {
    const item = schedule?.[key] || {};
    const time = String(item.time || "");

    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      throw new Error(`Invalid time for ${key}.`);
    }

    result[key] = {
      enabled: item.enabled === true,
      time
    };

    if (key === "mock") {
      const days = Number(item.daysBefore);

      if (!Number.isInteger(days) || days < 0 || days > 14) {
        throw new Error("Mock notice must be 0–14 days.");
      }

      result.mock.daysBefore = days;
    }
  }

  return result;
}

async function telegramSend(text) {
  const token = env("TELEGRAM_NOTIFY_BOT_TOKEN");
  const chat = env("TELEGRAM_GROUP_CHAT_ID");

  const response = await fetch(
    `https://api.telegram.org/bot${token}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chat,
        text,
        disable_web_page_preview: true
      })
    }
  );

  const data = await response.json();

  if (!response.ok || !data.ok) {
    throw new Error(data.description || "Telegram send failed.");
  }
}

async function handler(event) {
  try {
    if (event.httpMethod !== "POST") {
      return json(405, { error: "POST required." });
    }

    const body = JSON.parse(event.body || "{}");
    const args = Array.isArray(body.args) ? body.args : [];
    const action = new URL(event.rawUrl).searchParams.get("action");

    const user = await sessionUser(event);

    if (action === "authenticate") {
      const result = await appsScript("authenticate", [], user);

      return json(200, {
        ok: true,
        id: user.id,
        name: user.name,
        username: user.username,
        student: allowedIds().indexOf(user.id) === 0
          ? "Student 1"
          : "Student 2",
        isAdmin: user.isAdmin,
        allowedIds: allowedIds(),
        kdfSalt: result.kdfSalt
      });
    }

    if (action === "listRecords") {
      const result = await appsScript("listRecords", [], user);

      return json(200, {
        ok: true,
        currentEmail: user.id,
        records: result.records || []
      });
    }

    if (action === "saveRecord") {
      validateRecord(args[0]);

      const result = await appsScript("saveRecord", args, user);
      return json(200, result);
    }

    if (action === "updateRecord" || action === "deleteRecord") {
      if (action === "updateRecord") {
        validateRecord(args[1]);
      }

      const result = await appsScript(action, args, user);
      return json(200, result);
    }

    if (action === "getAdminSettings") {
      const admin = await requireAdmin(event);
      const result = await appsScript("getAdminSettings", [], admin);

      return json(200, {
        ...result,
        telegramConfigured: !!process.env.TELEGRAM_NOTIFY_BOT_TOKEN,
        recipientsConfigured: !!process.env.TELEGRAM_GROUP_CHAT_ID
      });
    }

    if (action === "saveAdminSettings") {
      const admin = await requireAdmin(event);
      const clean = validateSchedule(args[0]);

      const result = await appsScript(
        "saveAdminSettings",
        [clean],
        admin
      );

      return json(200, result);
    }

    if (action === "sendTelegramTest") {
      await requireAdmin(event);

      await telegramSend(
        "UPSC CSE Study Group: notification bot test successful."
      );

      return json(200, { ok: true });
    }

    return json(404, { error: "Unknown action." });

  } catch (error) {
    return json(400, {
      error: error.message || "Request failed."
    });
  }
}

export default adapt(handler);
