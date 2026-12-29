# UPSC Study Website v275 — PYQ import fixes

## Fixed
1. Classification:
   - Accepts explicit `paper` / `paper_type` at question or exam metadata level (`GS` or `CSAT`).
   - Detects CSAT/Paper II signals including comprehension, logical/analytical reasoning, decision making, interpersonal skills, basic numeracy, data interpretation and quantitative aptitude.
   - Detects GS/Paper I signals.
   - Rejects ambiguous classification rather than silently placing a question in GS.
2. ID collisions:
   - Imported IDs are namespaced by exam, year, paper, paper set, original question ID and a SHA-256 content fingerprint.
   - Repeated Q001 identifiers across different years/papers no longer collide.
   - Exact duplicate question text remains skipped by repository deduplication.
3. Mock metadata:
   - Mock API now returns original question number, paper set, page, section, subtopic, difficulty, cognitive level, exam tips, keywords and source provenance.
   - Student mock UI displays safe provenance/metadata (original number, set, PDF page, section/subtopic, difficulty and cognitive level) without exposing answers or exam tips during the examination.

## Verification
- Full existing `npm run build` and regression suite, plus v275 regression tests.
- No live Apps Script execution, Google Sheets writes or live mock creation performed.

## Deployment
1. Deploy the full ZIP to Netlify.
2. Replace Apps Script source with the v275 `Google_Apps_Script_Backend.gs` and deploy a new Web App version.
3. Keep existing Apps Script URL, spreadsheet ID and secrets unchanged.
4. Test imports with explicit GS, explicit CSAT, and two separate papers both containing `Q001`.
5. Check mock preview to confirm source metadata appears and answer keys remain server-side.
