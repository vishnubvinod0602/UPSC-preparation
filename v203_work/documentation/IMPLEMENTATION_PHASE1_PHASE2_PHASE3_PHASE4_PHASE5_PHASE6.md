# Integrated UPSC preparation analytics — Phases 1–6

This release is based on the Phase 5 package and includes the actual Phase 1, Phase 3, Phase 4 and Phase 5 code already present in that baseline, restores Phase 2 in the Insights tab, and adds Phase 6.

1. **Phase 1 — Topic weak-area detection:** topic MCQ accuracy, unresolved errors, latest low confidence, pending revisions and sectional-test status.
2. **Phase 2 — Mock-to-syllabus correlation:** exact normalized matching from the GS mock weak-topic free-text field to tracked topics; ambiguous/unmatched entries are surfaced, not guessed.
3. **Phase 3 — Revision effectiveness:** completion, recorded recall, cycle-level recall and matched before/after topic MCQ comparisons.
4. **Phase 4 — CSAT risk alerts:** mock qualification trends, practice consistency and recorded MRI diagnostics.
5. **Phase 5 — Weekly preparation report:** weekly study and mock metrics, timer hours (individual/shared), daily average, week-on-week comparisons and evidence-based priorities.
6. **Phase 6 — Prelims Readiness Index:** transparent weighted diagnostic with missing-data coverage, separate CSAT gate and actionable next steps.

## Integration and safety boundaries
- All six analytics render from the existing Insights and Weekly Report flows; central `renderAnalytics()` refreshes Phases 1–4 and 6 together.
- Personal calculations use `mine(r)` / authenticated-owner filtering. Shared master syllabus is reference data only.
- No new record type or schema is introduced. No Apps Script or Netlify endpoint changes are required.
- Existing Telegram authentication, passphrase unlock, PBKDF2/AES-GCM encryption, `KDF_SALT`, and `EncryptedRecords` remain unchanged. Do not run `setupDatabase()` or perform passphrase migration as part of this release.
- The weekly report still depends on the existing snapshot workflow and the student's unlocked records; this package does not claim to have independently verified live Monday Telegram delivery.

## Validation
JavaScript syntax and ZIP integrity are checked during packaging. This is a code-package validation, not proof of a live deployment or end-to-end Google Sheets/Telegram operation.
