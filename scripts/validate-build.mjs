import { readdir, readFile, writeFile, unlink } from "node:fs/promises";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const failures = [];
const checked = [];
const requiredEnv = [
  "ADMIN_TELEGRAM_ID", "ALLOWED_TELEGRAM_IDS", "APPS_SCRIPT_URL", "NETLIFY_API_SECRET",
  "SESSION_SECRET", "TELEGRAM_GROUP_CHAT_ID", "TELEGRAM_NOTIFY_BOT_TOKEN",
  "TELEGRAM_OIDC_CLIENT_ID", "TELEGRAM_OIDC_CLIENT_SECRET", "TELEGRAM_REDIRECT_URI",
  "TELEGRAM_TIMER_BOT_TOKEN", "TELEGRAM_WEBHOOK_SECRET", "WEBAUTHN_ORIGIN", "WEBAUTHN_RP_ID"
];

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (["node_modules", ".netlify", "dist"].includes(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (entry.isFile()) checked.push(path);
  }
}
await walk(root);

for (const path of checked.filter(path => /\.(mjs|js|cjs)$/.test(path))) {
  const result = spawnSync(process.execPath, ["--check", path], { encoding: "utf8" });
  if (result.status !== 0) failures.push(`${relative(root, path)}: ${result.stderr || result.stdout}`);
}
for (const path of checked.filter(path => path.endsWith(".gs"))) {
  const temporaryPath = join(root, ".apps-script-build-check.cjs");
  try {
    await writeFile(temporaryPath, await readFile(path, "utf8"), "utf8");
    const result = spawnSync(process.execPath, ["--check", temporaryPath], { encoding: "utf8" });
    if (result.status !== 0) failures.push(`${relative(root, path)}: ${result.stderr || result.stdout}`);
  } finally { await unlink(temporaryPath).catch(() => {}); }
}

const config = await readFile(join(root, "netlify/functions/_apps-script-config.mjs"), "utf8");
const api = await readFile(join(root, "netlify/functions/api.mjs"), "utf8");
const html = await readFile(join(root, "public/index.html"), "utf8");
const toml = await readFile(join(root, "netlify.toml"), "utf8");
const envExample = await readFile(join(root, ".env.example"), "utf8");
const gs = await readFile(join(root, "Google_Apps_Script_Backend.gs"), "utf8");

if (!config.includes("process.env.APPS_SCRIPT_URL")) failures.push("Apps Script URL must be read from Netlify environment only.");
if (config.includes("script.google.com/macros/s/")) failures.push("A deployed Apps Script URL is hardcoded in source; remove it and use APPS_SCRIPT_URL.");
if (!api.includes("requestAppsScriptFollowingRedirects")) failures.push("Apps Script redirect handler is missing.");
if (!api.includes("async function appsScriptPing()") || !api.includes('action: "health"')) failures.push("Authenticated Apps Script health probe is missing.");
if (!api.includes("assertWebAuthnConfig")) failures.push("Explicit WebAuthn environment validation is missing.");
if (!gs.includes('if(action==="health")')) failures.push("Apps Script authenticated health action is missing.");
if (!toml.includes('functions = "netlify/functions"')) failures.push("Netlify functions directory is not configured.");
if (!html.includes("function gas(")) failures.push("Frontend API request helper is missing.");
for (const name of requiredEnv) {
  if (!new RegExp(`^${name}=`, "m").test(envExample)) failures.push(`Environment template is missing ${name}.`);
}
const envNames = [...envExample.matchAll(/^([A-Z0-9_]+)=/gm)].map(match => match[1]);
if (envNames.length !== requiredEnv.length || requiredEnv.some(name => !envNames.includes(name))) failures.push(".env.example must contain exactly the 14 requested environment variable names.");

const frontendActions = [...html.matchAll(/\bgas\(\s*['"]([^'"]+)['"]/g)].map(match => match[1]);
const apiActions = new Set([...api.matchAll(/action\s*===\s*"([^"]+)"/g)].map(match => match[1]));
apiActions.add("deleteRecord");
for (const action of new Set(frontendActions)) if (!apiActions.has(action)) failures.push(`Frontend action has no API route: ${action}`);

const packageJson = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
if (packageJson.type !== "module") failures.push("package.json must declare type=module.");
if (failures.length) {
  console.error("Build validation failed:");
  for (const failure of failures) console.error(" - " + failure);
  process.exit(1);
}
console.log("Static implementation validation passed.");
console.log(`Checked ${checked.length} project files; JS/Apps Script syntax, environment template and frontend API mappings are valid.`);
console.log("No live service requests were made.");
