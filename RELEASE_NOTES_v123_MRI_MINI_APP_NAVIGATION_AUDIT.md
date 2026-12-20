# v123 — Mini App MRI navigation correction

- Corrected both Mini App MRI buttons to open the authenticated main workspace with an explicit `openTab=mri` request.
- The main workspace consumes that request on its first `showTab` call, opens the real `tab-mri` panel, and removes the query string from browser history.
- This avoids the previous `/#mri` link, which did not map to the actual tab-based workspace navigation.
- No MRI storage, encryption, authentication, student ownership, or existing records were changed.
- Static validation only; live Telegram and Apps Script integration must be tested after deployment.
