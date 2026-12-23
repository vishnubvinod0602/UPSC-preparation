# Phase 4 — CSAT Risk Alerts

## What changed
- Added a personal CSAT risk-alert panel to Insights.
- Uses only the signed-in student's own CSAT full-length mock, daily CSAT practice, and CSAT MRI records.
- High-priority signals:
  - Latest full-length CSAT mock below the existing 66/200 (33% of 200) qualifying benchmark.
  - Two latest recorded full-length mocks both below that benchmark.
- Attention signals:
  - A score drop of at least 10 marks between the two latest full-length mocks.
  - In the latest seven calendar days, fewer than five practice days or fewer than 150 logged practice minutes. The ideal routine remains 30 minutes daily (210 minutes weekly); the alert uses a lower minimum consistency floor to avoid over-alerting.
  - Latest CSAT MRI indicates preparation/practice self-rating <=2/5, stress >=4/5, poor time management, or repeatedly getting trapped in questions.
- Each alert includes the evidence and a suggested next action. The panel also shows high-priority count, attention count, mock count, and practice minutes in the last seven days.
- Missing mock/practice history is identified as a baseline/data gap, not treated as poor performance.

## Data, privacy and limitations
- Reads existing `csatmock`, `csat`, and `mri` records only; no new record type or payload fields are introduced.
- Filters all analytics to the authenticated student's own records. No other student's private CSAT performance or diagnostic notes are exposed.
- Does not predict exam outcomes, infer missing values, or label an area weak from aggregate section-correct counts without corresponding attempted counts.
- Alerts refresh whenever the existing Insights analytics render.

## Existing safeguards retained
- Passphrase authentication and encryption are unchanged.
- No KDF_SALT changes, no EncryptedRecords edits/deletions, and no setupDatabase() execution.
- No Apps Script or Netlify backend changes are required.
- Phases 1–3 remain included in the same project package.
