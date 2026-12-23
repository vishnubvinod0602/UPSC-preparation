# Gemini daily concept-identification MCQ generator (v138)

## What it does
- Appears inside the existing 108-day plan.
- Select a date from the 108-day plan and generate 5 or 10 questions based on that day's phase, subject and focus.
- Questions are designed to diagnose conceptual understanding: application, distinctions, statement logic, mechanisms and common misconceptions, not just isolated fact recall.
- Questions are shown one at a time. The answer and explanation are hidden until the student selects an option.
- On an incorrect answer, the app encrypts and saves a private `error` record through the existing authenticated API / Apps Script storage flow. The record contains the plan date, subject, concept tag, question, selected and correct answers, identified misconception, explanation, and unresolved status.
- Correct answers do not create error records. The student can retry an unconfirmed error save without duplicating an acknowledged record.
- Existing Error Lab filters, edit, resolve and delete operations continue to work.

## Configure Gemini
1. Create or copy a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey).
2. In Netlify, open **Site configuration → Environment variables**.
3. Add `GEMINI_API_KEY` with the key value. Do not put the key in HTML, JavaScript, Apps Script source, or a committed `.env` file.
4. Optionally add `GEMINI_MODEL`. Default: `gemini-2.5-flash`.
5. Trigger a new Netlify deploy so the function receives the new environment variable.

The key is read only by `netlify/functions/api.mjs`; Gemini requests are server-side and use the `x-goog-api-key` header. The website never calls Gemini directly. The health endpoint reports `GEMINI_API_KEY` as missing until configured.

## Limits and safeguards
- Authenticated Telegram website session required.
- Request accepts only a plan day 1–108, a real ISO date, bounded subject/focus strings and either 5 or 10 questions.
- Soft per-account limit: eight generation requests per hour per warm function instance. Serverless instance-local limits are best-effort; configure Google AI Studio / Gemini project quotas and billing controls as appropriate.
- Model output is requested as structured JSON and validated server-side before it reaches the browser.
- Every question must have four unique options, one correct index, a concept, concept tag, explanation and four corresponding misconception labels.
- The generated question set is not a substitute for source-book verification. Review explanations against your prescribed sources, especially for changing laws, current affairs and contested interpretations.
- No changes to the existing record schema, encryption, database, Apps Script storage, Telegram bots, timer, or calendar integrations.

## API reference
Uses Gemini `generateContent` with JSON structured output and server-side API-key authentication. See [Gemini API generateContent](https://ai.google.dev/api/generate-content) and [structured output guidance](https://ai.google.dev/gemini-api/docs/structured-output).
