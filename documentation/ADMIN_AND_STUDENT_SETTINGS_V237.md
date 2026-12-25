# UPSC Study Website v237 — admin and student settings update

## Included
- Preserves the v236 application and existing data model.
- Adds a clearer account-scoped Student Profile & Settings landing area with in-page navigation to profile photo, display name, calendar sync and passkey devices.
- Clarifies that student profile/security controls apply to the signed-in student only.
- Makes the additional-passkey request flow explicit: student unlocks with an existing passkey, creates a five-minute one-time QR/token request, admin independently verifies identity and approves, student checks approval, then registers the approved passkey.
- Retains server-side approval enforcement in the Netlify API and Apps Script backend. An additional passkey registration without a valid admin-approved token is rejected.
- Rotates the service-worker cache to v237 and precaches the updated admin/student settings stylesheet.

## Deployment
1. Deploy the contents of this release's `v237/` directory to the existing Netlify site (do not deploy the parent folder as an extra nested level).
2. Keep existing Netlify environment variables and the existing Apps Script deployment URL/configuration.
3. No spreadsheet reset, migration, or Drive folder scan is part of this release.
4. After deployment, open the site in a private/incognito browser or clear the site's cached service worker once, then test login, settings and passkey approval using two controlled student/admin accounts.

## Additional passkey workflow
1. Student signs in and unlocks encrypted study records with an already registered passkey.
2. In Profile & Settings → Passkey devices, select **Request admin approval to add passkey**.
3. Student shows the QR/token to the authorised administrator. The request expires after five minutes.
4. Admin opens Admin → Security → Additional passkey approval queue, scans/pastes the token, verifies the student's identity independently, and approves.
5. Student selects **Check recovery approval**, then **Register approved passkey**.
6. The new passkey must support WebAuthn PRF. The client then creates the encrypted study-key wrapper for that credential.

Approval does not bypass encryption, unlock records, expose the study key, or authorise access to another student's data. The one-time approval is consumed by the server when registration options are requested; if the browser registration is cancelled after that point, a fresh approval request may be needed.

## Validation
`npm run build` completed successfully, including static validation, JS/Apps Script syntax checks, the new v237 settings/admin checks and the existing regression suite. The build does not make live service requests. A live Netlify deployment, real-device WebAuthn/PRF test and end-to-end admin approval test have not been performed in this environment.

## Scope note
This release improves the existing admin command centre and individual student settings, and wires the additional-passkey approval journey to the existing secure backend. It does not claim to add unimplemented student suspension, full student-roster editing, bulk account operations, scheduled exam publishing or detailed export endpoints.
