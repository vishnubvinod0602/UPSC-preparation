# Login page redesign

The login page has been redesigned using the uploaded Adminator sign-in page as a visual reference, adapted to the UPSC Preparation Studio and its Telegram-only authentication flow.

- Two-panel desktop composition with a clear brand/story panel and a focused sign-in card.
- Responsive single-column layout for phones and narrow browser windows.
- Fluid typography, wrapping labels, safe-area-friendly spacing, and short-screen adjustments.
- Preserves the existing Telegram login button ID and handler, countdown IDs, status region, and all application/authentication logic.
- Service-worker shell cache version incremented to v2 so the updated page can be fetched after deployment.

No external Adminator scripts, authentication code, or demo login form were copied into the application.

Static validation only; no live browser, Telegram, Netlify, or device installation test was performed.
