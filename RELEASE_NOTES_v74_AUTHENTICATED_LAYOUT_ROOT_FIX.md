# v74 — Authenticated dashboard layout root fix

- Root cause found in the previous build: legacy authenticated CSS applied a 238px workspace margin and fixed the sidebar independently; this conflicted with the newer grid/flex layout and shifted dashboard content off-screen.
- Removed the legacy double positioning through higher-specificity authenticated layout rules.
- Restored a true two-column desktop workspace: fixed-width sidebar plus a fluid dashboard content column.
- Placed the dashboard content in the second grid column and removed the stale workspace intro row.
- Added bounded countdown sizing and min-width:0/overflow protections to stop horizontal clipping.
- Kept the existing dashboard markup, data bindings, navigation handlers, profile photo, Telegram Mini App and Apps Script API unchanged.
- Static syntax and archive checks performed. No live browser/Telegram/Apps Script test performed.
