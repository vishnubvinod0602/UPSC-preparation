# v253 — Mock timer auto-submit

Both mixed-source mock papers use the existing 120-minute server-enforced deadline.

When the visible countdown reaches zero, the client now:
1. Disables the manual submit control.
2. Starts exactly one automatic submission of the answers currently selected in the form.
3. Uses the existing server-side scoring and attempt snapshot.
4. Prevents a second automatic submission from the same browser attempt.

The server remains authoritative for the deadline and rejects late submissions. If connectivity fails at expiry, the status displays the submission error; the student should reconnect and contact support rather than assume the attempt was scored.
