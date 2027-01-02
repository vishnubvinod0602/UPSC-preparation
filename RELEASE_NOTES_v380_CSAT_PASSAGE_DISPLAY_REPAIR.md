# v380 — CSAT passage and question display repair

## Changes
- Hardened the Daily CSAT renderer to reconcile question-to-passage links even when a saved passage has text but its nested `questions` array is empty or incomplete.
- Supports both embedded passage text in a Reading Comprehension question stem and the normalized `passages[].questions[]` representation.
- Reconciles links using passage text, question ID, and passage index, while avoiding duplicate rendering.
- Keeps unlinked questions visible through the existing fallback section and retains the rendered-question count warning.
- Rotated the service-worker cache to v380 and updated the API/UI release diagnostics to 1.0.380.

## Validation
- Added a regression test against the uploaded `daily-csat-practice-2027-01-02.json` fixture: 16 questions, 10 Basic Numeracy, 3 Logical Reasoning, 3 Reading Comprehension, and 3 independently extractable passages.
- Full build and regression suite results are recorded after validation.

## Deployment boundary
This release is a source-code repair. It does not deploy to Netlify or publish/modify a Google Sheets CSAT bank. Deploy the ZIP and publish the JSON through Admin Command Center if it has not already been published.
