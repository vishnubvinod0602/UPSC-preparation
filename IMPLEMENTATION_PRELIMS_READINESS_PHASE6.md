# Phase 6 — UPSC Prelims Readiness Index

Implemented in the Insights tab as a personal, evidence-based 0–100 diagnostic. It uses only the signed-in student's decrypted records plus the shared master syllabus. Missing components are excluded from the weighted average rather than scored as zero; evidence coverage (available weight out of 100) is shown separately.

| Component | Weight | Evidence / calculation |
|---|---:|---|
| GS mock performance | 25 | Mean score of up to the latest three GS mocks, normalized against 200 |
| Topic MCQ accuracy | 20 | Correct / (correct + wrong), only after at least five decided topic-level MCQs |
| Syllabus milestone coverage | 15 | Master-syllabus topics marked complete / all master-syllabus topics |
| Revision recall | 15 | Mean recorded 0–100 recall score for completed revisions with a score |
| PYQ engagement | 10 | Share of master-syllabus topics with at least one logged PYQ entry; not a claim about total PYQ completion |
| Error-resolution discipline | 10 | Resolved logged errors / all logged errors |
| Study consistency | 5 | Distinct daily-progress log days in the latest 28 days / 28 |

The component weights and descriptive bands are transparent heuristic settings, not empirically validated predictors of UPSC results. The index is not a probability of qualifying or an AIR prediction. The CSAT qualifying benchmark (66.67/200) is displayed separately as a gate, not blended into GS readiness. Latest MRI diagnostics can add an action prompt. Weekly timer-hour analytics remain in the Phase 5 Weekly Report, where server-sourced timer summaries are available.

## Data and privacy
- All personal metrics are filtered to the authenticated owner.
- Shared master syllabus is used only as the denominator/reference list.
- No personal notes or error explanations are exposed to the other student.
- No backend, encryption, record schema, passphrase, `KDF_SALT`, or `EncryptedRecords` change.
