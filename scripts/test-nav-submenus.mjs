import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url));
const [html,css,sw]=await Promise.all([
  readFile(join(root,"public/index.html"),"utf8"),
  readFile(join(root,"public/dashdark/upsc-approved-design.css"),"utf8"),
  readFile(join(root,"public/sw.js"),"utf8")
]);
const checks=[
  [html.includes("function initWorkspaceSubmenus()"),"Accessible submenu initializer is missing."],
  [html.includes("aria-controls",html.indexOf("function initWorkspaceSubmenus()")),"Submenu ARIA controls are missing."],
  [html.includes("panel.hidden=true") && html.includes("panel.hidden=false"),"Submenu collapsed/expanded state handling is missing."],
  [html.includes("openContainingGroup(active)"),"Active navigation group is not restored on load."],
  [css.includes(".nav-submenu-toggle") && css.includes(".nav-submenu-items[hidden]"),"Submenu design or hidden-state CSS is missing."],
  [(sw.includes("upsc-studio-shell-v231") || sw.includes("upsc-studio-shell-v232") || sw.includes("upsc-studio-shell-v235") || sw.includes("upsc-studio-shell-v236") || sw.includes("upsc-studio-shell-v237")) && sw.includes("upsc-approved-design.css?v=193"),"Service worker cache was not advanced for v193."],
  [html.includes("upsc-approved-design.css?v=193"),"Website approved CSS version is stale."]
];
const failures=checks.filter(([ok])=>!ok).map(([,message])=>message);
if(failures.length){console.error("Navigation submenu regression failed:\n - "+failures.join("\n - "));process.exit(1);}
console.log("Navigation submenu accessibility, state, styling and cache checks passed.");
