# v215 — CSE Prelims 2027 website-wide content standard

## Purpose
The entire preparation studio is explicitly scoped to UPSC Civil Services Preliminary Examination 2027, General Studies Paper I and CSAT Paper II.

## Changes
- Added a shared CSE Prelims 2027 syllabus and content policy, injected into both Gemini GS and CSAT generation prompts.
- GS scope includes current events, History, Geography, Polity/Governance, Economy/Social Development, Environment/Ecology/Biodiversity/Climate Change, and General Science/technology.
- CSAT scope includes comprehension, communication/interpersonal skills, logical reasoning, analytical ability, decision-making/problem-solving, general mental ability, Class X basic numeracy and data interpretation.
- Added exam relevance, question-quality and exclusion rules to prevent generic competitive-exam trivia.
- Explicitly distinguishes newly authored PYQ-style practice from actual UPSC previous-year questions; generated questions cannot claim an official PYQ year or authorship.
- Updated the dashboard header, metadata, manifest, question-bank descriptions and Telegram Mini App branding to CSE Prelims 2027.
- Updated daily MCQ labels to show PYQ-style questions are newly authored.
- Clarified that Fortune IAS PTS checkpoints are supplementary practice dates, not an exam authority or replacement for the official UPSC syllabus/PYQs.
- Advanced service-worker cache to v215.
- Added website-wide content-policy regression tests.

## Verification
- Full `npm run build` passed.
- Existing regression suite passed.
- New CSE Prelims 2027 content-policy tests passed.
- No live Gemini, Netlify, Telegram or Apps Script requests were made.
