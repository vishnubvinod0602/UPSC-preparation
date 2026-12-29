# UPSC Study Website v326 — Expanded Diagnostics and PDF Report

## What changed

- Expanded Admin System Diagnostics with browser runtime, secure-context, local-storage round-trip, PWA manifest, service-worker registration, critical static asset, security response header, and API latency checks.
- Retained existing live checks for Netlify/API, Apps Script authentication, server environment, per-account Gemini credentials, admin notification configuration, daily and previous-day checklist, study plan, required spreadsheet tabs and headers, Calendar, daily MCQ quota, PYQ repository, mock history, weekly reports, timer summary, checklist history, and passkey management.
- Added an **Export detailed PDF** action. After diagnostics run, the action opens a print-ready report with summary, every check and its evidence, latency, and recommended follow-up actions. The administrator chooses **Save as PDF** in the browser print dialog.
- Report generation runs locally in the browser and does not send diagnostic content to a third-party PDF service.
- Updated service-worker cache and package version to 1.0.326.

## Safety

- Diagnostics do not intentionally create, edit, or delete student records.
- The Gemini live probe sends a small generation request to each configured key and can consume a small amount of quota.
- The storage check reads schema metadata and does not expose encrypted record contents.
- Never delete encrypted records or key-derivation metadata as a diagnostic repair.

## Verification

- `npm run build` passed, including the new v326 diagnostics/PDF regression test.
- Static validator checked 476 project files.
- No live Netlify, Gemini, Apps Script, Telegram, Sheets, or Calendar requests were made during this local build.

## How to use

1. Deploy the complete v326 project to Netlify.
2. Sign in as administrator and open **Admin Command Centre → System Diagnostics**.
3. Select **Run all diagnostics**.
4. When the results appear, select **Export detailed PDF**.
5. In the browser print dialog, choose **Save as PDF**.
