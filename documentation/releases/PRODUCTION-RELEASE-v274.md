# UPSC Study Website v274 — Admin PYQ JSON Import

## Added
- Admin-only PYQ JSON upload, validation preview and import controls in the Admin Control Panel → Question Bank & PYQs.
- Supports the supplied `exam_metadata` + `questions` structure.
- Maps verified MCQs into the existing authentic PYQ repository used by the GS and CSAT mock engine.
- Preserves metadata including original question number, paper set, page, section, subtopic, difficulty, cognitive level, solution details, option analysis, exam tips, keywords, confidence, verification status and source PDF.
- Derives GS vs CSAT repository classification from the question or exam subject/section.
- Requires year 1995–2027, exactly four ordered A–D options, valid correct answer, solution explanation and `verification_status: Verified`.
- Rejects non-MCQ questions.
- Admin-only Netlify API route and Apps Script `requireAdmin_` guard.
- Batch import is validated before writes; duplicate stems are skipped, ID/content conflicts fail, and write/read-back verification protects the import.
- Existing Drive read-only importer, question repository, student records and mock ratios remain unchanged.

## Existing mock behaviour
- Imported GS PYQs are eligible for the existing 80-PYQ + 20-Gemini GS mock composition.
- Imported CSAT PYQs are eligible for the existing 64-PYQ + 16-Gemini CSAT mock composition.
- No Gemini generation is triggered by importing PYQs or starting a mock.

## Deployment
1. Deploy the full ZIP to Netlify.
2. Replace Apps Script source with `backend/apps-script/Google_Apps_Script_Backend.gs` and deploy a new Web App version using the existing deployment.
3. Keep existing `APPS_SCRIPT_URL`, secrets, spreadsheet ID and Gemini keys.
4. In Admin Control Panel → Question Bank & PYQs, choose the structured JSON file, validate preview, then import.
5. Check repository status for GS/CSAT totals.

## Verification limits
Automated build and regression tests validate code paths and schema contracts. Live Apps Script execution, spreadsheet writes, and actual mock assembly using imported rows must be verified after deployment.
