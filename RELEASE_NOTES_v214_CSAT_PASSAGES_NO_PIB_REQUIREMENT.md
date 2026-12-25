# v214 — CSAT passage source independence

## Change
- Removed the requirement for CSAT reading-comprehension passages to be supported by PIB releases.
- CSAT passages may now use general, static, conceptual, argumentative or analytical UPSC-level subject matter.
- Kept PIB-only Google Search grounding for the CSAT current-affairs concept note.
- Kept PIB-only source requirements for GS current-affairs banks on CSAT planner days.
- Updated regression tests to prove that passages are accepted without PIB grounding while the CSAT current-affairs concept note still requires verified PIB grounding.
- Updated service-worker cache to `upsc-studio-shell-v214`.

## Verification
- Full `npm run build` passed.
- All existing planner, GS, CSAT, PIB, history, recovery and UI regression tests passed.
- Live Gemini, Netlify and Apps Script integrations were not exercised.
