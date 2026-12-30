# UPSC Study Website v349 — Manual Daily GS JSON Publishing

- Added an administrator-only **Create and publish a daily GS question bank from JSON** section beside the manual daily CSAT publisher.
- Accepts a planner date, title, and exactly 40 question objects with `stem`, four `options`, zero-based `correctIndex`, `explanation`, `difficulty`, and `upscCategory`.
- Enforces the existing daily GS taxonomy: 8 `Easy`, 8 `Hard`, 24 `UPSC-level`; among UPSC-level questions, exactly 8 each of `UPSC PYQ EASY`, `UPSC PYQ HARD`, and `UPSC 2027 EXPECTED LEVEL`. Easy/Hard questions must use `upscCategory: "Not applicable"`.
- Validates locally before publish and validates again in Apps Script. The server writes the bank through the existing shared MCQ pool and activates it through the existing planner date/day registry.
- Student delivery remains the existing four 10-question sets from the immutable 40-question bank. Manual publishing does not call Gemini and does not overwrite an existing bank for the same exact planner context/revision.

## Deployment

1. Deploy the Netlify source as usual.
2. Update `backend/apps-script/Google_Apps_Script_Backend.gs` in the existing Apps Script project and deploy a new Web App version while preserving the existing deployment URL and access policy.
3. Do not reset or replace the existing spreadsheet, encrypted records, or KDF salt.
4. In Admin → Question Bank, upload the JSON, validate the preview, then publish. A matching planner date/day must exist before publication.

## JSON shape

```json
{
  "date": "2026-12-30",
  "title": "Daily GS Practice",
  "questions": [
    {
      "stem": "Question text",
      "options": ["A", "B", "C", "D"],
      "correctIndex": 0,
      "explanation": "Detailed explanation",
      "difficulty": "Easy",
      "upscCategory": "Not applicable"
    }
  ]
}
```

The `questions` array must contain 40 questions with the exact taxonomy described above. The example is illustrative, not a complete publishable bank.
