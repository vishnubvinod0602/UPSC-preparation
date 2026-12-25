import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const [html, sw, tokens, foundation, dashboard, approved] = await Promise.all([
  readFile(join(root, 'public/index.html'), 'utf8'),
  readFile(join(root, 'public/sw.js'), 'utf8'),
  readFile(join(root, 'public/dashdark/upsc-design-tokens.css'), 'utf8'),
  readFile(join(root, 'public/dashdark/upsc-foundation.bundle.css'), 'utf8'),
  readFile(join(root, 'public/dashdark/upsc-dashboard.bundle.css'), 'utf8'),
  readFile(join(root, 'public/dashdark/upsc-approved-design.css'), 'utf8'),
]);
const tokenLink = html.indexOf('/dashdark/upsc-design-tokens.css?v=193');
const foundationLink = html.indexOf('/dashdark/upsc-foundation.bundle.css?v=193');
const dashboardLink = html.indexOf('/dashdark/upsc-dashboard.bundle.css?v=193');
const approvedLink = html.indexOf('/dashdark/upsc-approved-design.css?v=193');
const checks = [
  [tokenLink >= 0 && tokenLink < foundationLink && foundationLink < dashboardLink && dashboardLink < approvedLink, 'CSS layer order must be tokens → foundation → dashboard → approved design.'],
  [sw.includes('upsc-studio-shell-v218') && sw.includes('/dashdark/upsc-design-tokens.css?v=193'), 'Service worker must precache the v193 token layer.'],
  [tokens.includes('--upsc-color-navy: #071d34') && tokens.includes('--upsc-color-blue: #1675d1') && tokens.includes('--upsc-color-background: #edf3fb'), 'Canonical approved palette tokens are missing.'],
  [tokens.includes('--upsc-radius-card') && tokens.includes('--upsc-space-4') && tokens.includes('--upsc-font-sans'), 'Shared geometry, spacing or typography tokens are missing.'],
  [!tokens.includes('!important') && tokens.includes(':root'), 'Token layer must remain declarative and must not introduce forced overrides.'],
  [foundation.includes('BEGIN upsc-dashdark.css') && dashboard.length > 10000 && approved.includes('--navy: #071d34'), 'Existing CSS ownership layers were unexpectedly removed.'],
];
const failures = checks.filter(([ok]) => !ok).map(([, message]) => message);
if (failures.length) { console.error('CSS architecture regression failed:\n - ' + failures.join('\n - ')); process.exit(1); }
console.log('CSS architecture, token order, service-worker cache and legacy layer preservation passed.');
