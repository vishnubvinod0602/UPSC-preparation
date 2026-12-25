import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const [site, mini, css, sw] = await Promise.all([
  readFile(join(root, 'public/index.html'), 'utf8'),
  readFile(join(root, 'public/telegram-mini-app.html'), 'utf8'),
  readFile(join(root, 'public/dashdark/upsc-approved-design.css'), 'utf8'),
  readFile(join(root, 'public/sw.js'), 'utf8'),
]);
const checks = [
  [site.includes('/dashdark/upsc-design-tokens.css?v=193') && site.includes('/dashdark/upsc-approved-design.css?v=193'), 'Website does not load the approved design stylesheet.'],
  [mini.includes('/dashdark/upsc-approved-design.css?v=193') && mini.includes('class="telegram-mini-app"'), 'Mini App does not load the approved theme in its scoped body.'],
  [css.includes('--navy: #071d34') && css.includes('--navy2: #0c3154') && css.includes('--blue: #1675d1'), 'Approved navy and blue design tokens are missing.'],
  [css.includes('body.telegram-mini-app .task.readonly') && css.includes('body.telegram-mini-app .hero'), 'Mini App theme adapter is missing checklist or hero styling.'],
  [mini.includes('Please complete and submit Daily MCQ · Set 1 in the main UPSC Study Website') && mini.includes('e.preventDefault();e.stopPropagation()'), 'Mini App Daily MCQ read-only tap guidance is missing.'],
  [mini.includes("tg.setHeaderColor?.('#071d34')") && mini.includes("tg.setBackgroundColor?.('#edf3fb')"), 'Telegram chrome colours do not match the approved palette.'],
  [(sw.includes('upsc-studio-shell-v231') || sw.includes('upsc-studio-shell-v232') || sw.includes('upsc-studio-shell-v235') || sw.includes('upsc-studio-shell-v236') || sw.includes('upsc-studio-shell-v241')) && sw.includes('/dashdark/upsc-design-tokens.css?v=193') && sw.includes('/dashdark/upsc-approved-design.css?v=193'), 'Service worker cache version or approved stylesheet precache is missing.'],
];
const failures = checks.filter(([ok]) => !ok).map(([, message]) => message);
if (failures.length) { console.error('Approved design regression failed:\n - ' + failures.join('\n - ')); process.exit(1); }
console.log('Approved design and Mini App read-only checklist regression passed.');
