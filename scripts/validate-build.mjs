import { readdir, readFile, writeFile, unlink } from "node:fs/promises";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const failures = [];
const checked = [];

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

for (const path of checked.filter(path => path.endsWith(".mjs") || path.endsWith(".js") || path.endsWith(".cjs"))) {
  const result = spawnSync(process.execPath, ["--check", path], { encoding: "utf8" });
  if (result.status !== 0) failures.push(`${relative(root,path)}: ${result.stderr || result.stdout}`);
}

for (const path of checked.filter(path => path.endsWith(".gs"))) {
  const temporaryPath = join(root, ".apps-script-build-check.cjs");
  try {
    await writeFile(temporaryPath, await readFile(path, "utf8"), "utf8");
    const result = spawnSync(process.execPath, ["--check", temporaryPath], { encoding: "utf8" });
    if (result.status !== 0) failures.push(`${relative(root,path)}: ${result.stderr || result.stdout}`);
  } finally {
    await unlink(temporaryPath).catch(() => {});
  }
}

const config = await readFile(join(root, "netlify/functions/_apps-script-config.mjs"), "utf8");
const api = await readFile(join(root, "netlify/functions/api.mjs"), "utf8");
const html = await readFile(join(root, "public/index.html"), "utf8");
const toml = await readFile(join(root, "netlify.toml"), "utf8");

if (!config.includes("PINNED_APPS_SCRIPT_URL")) failures.push("Apps Script production URL pin is missing.");
if (!api.includes("requestAppsScriptFollowingRedirects")) failures.push("Apps Script redirect handler is missing.");
if (!api.includes("currentMethod = \"GET\"")) failures.push("Apps Script ContentService 302/303 GET redirect handling is missing.");
if (!api.includes("appsScriptPing()")) failures.push("Live upstream Apps Script health probe is missing.");
if (!api.includes("googleCalendarDiagnostics")) failures.push("Read-only Apps Script calendar diagnostics route is missing.");
if (!toml.includes('functions = "netlify/functions"')) failures.push("Netlify functions directory is not configured.");
if (!html.includes("function gas(")) failures.push("Frontend API request helper is missing.");
const gs = await readFile(join(root, "Apps_Script_Storage_Isolation.gs"), "utf8");
if (!gs.includes("function googleCalendarDiagnostics_()")) failures.push("Apps Script read-only calendar diagnostics are missing.");
if (!gs.includes("getGoogleCalendarStatus")) failures.push("Apps Script calendar action compatibility aliases are missing.");

const frontendActions = [...html.matchAll(/\bgas\(\s*['"]([^'"]+)['"]/g)].map(match => match[1]);
const apiActions = new Set([...api.matchAll(/action\s*===\s*"([^"]+)"/g)].map(match => match[1]));
apiActions.add("deleteRecord");
for (const action of new Set(frontendActions)) {
  if (!apiActions.has(action)) failures.push(`Frontend action has no API route: ${action}`);
}

const packageJson = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
if (packageJson.type !== "module") failures.push("package.json must declare type=module.");

if (failures.length) {
  console.error("Build validation failed:");
  for (const failure of failures) console.error(" - " + failure);
  process.exit(1);
}

console.log("Static implementation validation passed.");
console.log(`Checked ${checked.length} project files; JavaScript/Apps Script syntax and frontend API route mapping are valid.`);
console.log("No live service requests were made.");
