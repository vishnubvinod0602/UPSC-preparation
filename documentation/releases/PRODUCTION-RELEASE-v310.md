# v310 — Admin System Diagnostics

Added a read-only Admin System Diagnostics panel with checks for Netlify API/Apps Script reachability, primary/backup Gemini key configuration, admin settings read, published study plan, checklist read, and previous-day access-code status. Health endpoint exposes only boolean configuration flags and count of additional keys, never secret values. Diagnostic panel performs no writes/deletes. It does not make a live Gemini generation or force a primary-to-backup failover test; key validity and actual failover remain explicitly unverified.
