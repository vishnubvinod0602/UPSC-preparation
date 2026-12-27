# UPSC Study Website v285 — Current Affairs Question Stem Rendering Fix

## Fix
- Normalize Current Affairs question stems from supported JSON field names, including `stem`, `question`, `questionText`, `question_text`, and nested question payloads.
- Render the stem in a dedicated visible block rather than a generic paragraph, with explicit visibility, typography, wrapping, and stacking styles.
- Validate all four answer options before rendering.
- If a received item has options but no usable stem, show a clear diagnostic and log the missing stem instead of silently showing an incomplete question.
- Preserve Current Affairs answer scoring, explanations, source metadata, attempts, and Error Lab behavior.
- Preserve v284 separation: planner-day GS uses Gemini-generated GS questions only; CSAT remains separate.

## Deploy
1. Replace repository contents with this release and deploy Netlify.
2. No Apps Script redeployment is required for this frontend rendering fix.
3. Hard-refresh the site and reload the Current Affairs practice set.

## Validation
Run `npm run build`. The build includes the v285 stem-render regression test and the prior regression suite.
