# Automatic mock submission — v258

When the GS/CSAT timer reaches zero, the client immediately submits the saved answers without requiring student interaction. If a transient network/API failure occurs, the client retries automatically at short intervals within the server's existing 30-second post-deadline acceptance window. Submission calls use a shorter timeout to leave time for retries. The server submission is idempotent, so a retry after a committed-but-unacknowledged submission returns the stored result.

The browser keeps the answer snapshot until a successful response is received. The server remains authoritative for deadline enforcement and scoring. A sustained outage beyond the server acceptance window cannot be guaranteed to submit automatically; the saved browser snapshot remains available for support/recovery.
