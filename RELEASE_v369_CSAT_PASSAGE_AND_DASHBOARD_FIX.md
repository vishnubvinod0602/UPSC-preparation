# Release 1.0.369 — CSAT passage visibility and Preparation Overview refresh

## Changes
- Daily CSAT passage rendering now accepts `text`, `passage`, `passageText`, `content`, and `body` passage fields.
- When legacy compact CSAT records retain passage content inside a Reading Comprehension question stem, the renderer extracts the passage and displays the question separately.
- If a passage record is incomplete, the renderer attempts to recover its text from linked question stems and displays a clear repair message rather than silently omitting content.
- Compact CSAT manual import validates linked questions across all passage groups (not only the first passage).
- The main dashboard explicitly refreshes Preparation Overview when the dashboard tab is opened, in addition to the normal full-data render cycle.

## Verification
- Static implementation validation passed (543 project files).
- Apps Script and Netlify API syntax checks passed.
- CSAT manual import, compact JSON, multiple passage, and daily CSAT rendering regression tests passed.
- Dashboard preservation and new v369 regression tests passed.
- No live Netlify deployment or Google Apps Script / spreadsheet write was performed.
