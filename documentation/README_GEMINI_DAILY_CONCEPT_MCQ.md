# Gemini daily concept-identification MCQ generator (v139)

## What it does
- Appears as a separate **Daily Concept MCQ** item in the workspace menu; its question context is still drawn from the selected 108-day plan date.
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
4. Set `GEMINI_MODEL` and `GEMINI_FALLBACK_MODELS` in Netlify private environment-variable settings. Keep the fallback value out of source files, documentation, frontend assets, logs and API responses. Use only model IDs enabled for your API project with usable quota.
5. Trigger a new Netlify deploy so the function receives the private environment variables.

The key is read only by `netlify/functions/api.mjs`; Gemini requests are server-side and use the `x-goog-api-key` header. The website never calls Gemini directly. The health endpoint reports `GEMINI_API_KEY` as missing until configured.

## Per-student daily generation counter
- Each authenticated student account has 10 successful MCQ-generation requests per India calendar day.
- The MCQ menu page shows `used / 10` and the remaining allowance; the counter refreshes after generation and when the card is initialised.
- The authoritative count is stored in Apps Script Script Properties, keyed by a SHA-256 hash of the verified student ID. Apps Script Script Lock serializes reservations across concurrent requests and Netlify instances.
- One generated set counts as one request whether it contains 5 or 10 questions. A generation is counted only after a complete, validated question set is returned and its reservation is committed. Failed requests release only their own reservation token; overload retries and fallback-model attempts are part of the same single generation and do not create extra charges. Concurrent in-flight requests reserve a slot but do not appear as successful usage. If every configured model is unavailable, a popup explains the failure and confirms that the daily quota was not used.
- The quota resets at midnight `Asia/Kolkata` time. This application cap is separate from Google's model/project RPM, TPM and RPD limits.

## Limits and safeguards
- Authenticated Telegram website session required.
- Request accepts only a plan day 1–108, a real ISO date, bounded subject/focus strings and either 5 or 10 questions.
- Application limit: 10 successful generation requests per student per India calendar day. Google AI Studio model quotas still apply independently and may be lower.
- Model output is requested as structured JSON and validated server-side before it reaches the browser.
- Every question must have four unique options, one correct index, a concept, concept tag, explanation and four corresponding misconception labels.
- The generated question set is not a substitute for source-book verification. Review explanations against your prescribed sources, especially for changing laws, current affairs and contested interpretations.
- No changes to the existing student record schema, encryption, database tables, Telegram bots, timer, or calendar integrations. The quota uses separate Script Properties only.

## API reference
Uses Gemini `generateContent` with JSON structured output and server-side API-key authentication. See [Gemini API generateContent](https://ai.google.dev/api/generate-content) and [structured output guidance](https://ai.google.dev/gemini-api/docs/structured-output).

## Deploying the daily counter
The quota counter requires the updated canonical Apps Script backend as well as the Netlify package. Deploy the ZIP to Netlify, then copy `backend/apps-script/Google_Apps_Script_Backend.gs` into the existing Apps Script project and deploy a new version of the existing Web App. Keep its existing deployment URL, execution identity, access settings and all existing Script Properties. Do not run database setup/reset functions, delete properties, or clear student records. The quota entries are added automatically as hashed per-student Script Properties.


**Generation reliability (v142):** The MCQ endpoint uses one 22-second overall generation budget, a 4.5-second per-model request timeout, and up to four models total (one primary plus up to three fallbacks). Each model is tried once in sequence so all configured models get an opportunity within the shared time budget. All models share one quota reservation; failed generation releases it.
