import { readdir, readFile } from "node:fs/promises";
import { join, extname } from "node:path";
import vm from "node:vm";

const root = new URL("../public/", import.meta.url);
async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(full));
    else if (extname(entry.name).toLowerCase() === ".html") files.push(full);
  }
  return files;
}
const files = await walk(root.pathname);
const mainHtml = await readFile(join(root.pathname, "index.html"), "utf8");
if (!mainHtml.includes('</div>\n\n</section>\n<section class="tabpane hidden" id="tab-subjectTracker">')) {
  throw new Error("Workspace structure regression: the subject tracker must remain inside #workspace after the Daily MCQ pane.");
}
if (!mainHtml.includes('id="tab-admin"') || !mainHtml.includes('id="tab-dashboard"')) {
  throw new Error("Required dashboard/admin panes are missing.");
}
if (!mainHtml.includes('id="v152-unified-page-scroll-and-all-device-navigation"')) {
  throw new Error("Unified all-device page scrolling/navigation CSS is missing.");
}
if (!mainHtml.includes('@media (max-width:980px)') || !mainHtml.includes('#workspaceSidebar.menu-open #workspaceNavItems')) {
  throw new Error("Responsive menu-open rules are missing.");
}
let checked = 0;
for (const file of files) {
  const html = await readFile(file, "utf8");
  const scripts = [...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
  for (let i = 0; i < scripts.length; i++) {
    const source = scripts[i][1].trim();
    if (!source) continue;
    try { new vm.Script(source, { filename: `${file}#inline-${i + 1}` }); }
    catch (error) { throw new Error(`Inline script syntax error in ${file} (script ${i + 1}): ${error.message}`); }
    checked++;
  }
}
console.log(`Inline HTML script syntax checks passed (${checked} scripts across ${files.length} HTML files).`);
