import fs from "node:fs";
import assert from "node:assert/strict";

const ui = fs.readFileSync("public/index.html", "utf8");
const api = fs.readFileSync("netlify/functions/api.mjs", "utf8");
const sw = fs.readFileSync("public/sw.js", "utf8");

const calendarStart = ui.indexOf("['Google Calendar permissions and configuration'");
const calendarEnd = ui.indexOf("['Gemini generation history and recent failures'", calendarStart);
const calendarCheck = ui.slice(calendarStart, calendarEnd);
assert.ok(calendarCheck.includes("response.calendarDiagnostics"), "calendar check must unwrap the Netlify API response");
assert.ok(calendarCheck.includes("d.sharedCalendar?.configured"), "calendar check must inspect shared calendar configuration");
assert.ok(calendarCheck.includes("d.sharedCalendar?.accessible"), "calendar check must inspect shared calendar accessibility");
assert.ok(calendarCheck.includes("d.students"), "calendar check must inspect saved student calendar accessibility");

const adminSettingsStart = ui.indexOf("['Admin settings and notification schedule'");
const adminSettingsEnd = ui.indexOf("['Published study plan · today'", adminSettingsStart);
const adminSettingsCheck = ui.slice(adminSettingsStart, adminSettingsEnd);
assert.ok(adminSettingsCheck.includes("Notification delivery is not fully configured"), "missing Telegram/recipient setup must be a warning");

const geminiStart = api.indexOf('if (action === "diagnoseGeminiAccounts")');
const geminiEnd = api.indexOf('if (action === "auditCsePrelimsStoredContent")', geminiStart);
const geminiCheck = api.slice(geminiStart, geminiEnd);
assert.ok(geminiCheck.includes("await response.json()"), "Gemini probe must parse provider response under timeout");
assert.ok(geminiCheck.includes('error?.name === "AbortError"'), "Gemini body-read timeout must remain classified as timeout");
assert.ok(geminiCheck.includes("await requireAdmin(event)"), "Gemini credential probe must remain administrator-only");

assert.match(sw, /upsc-studio-shell-v367/);
assert.match(JSON.parse(fs.readFileSync("package.json", "utf8")).version,/^1\.0\.\d+$/);
console.log("v319 calendar diagnostic response mapping, notification readiness, Gemini timeout and cache-version checks passed.");
