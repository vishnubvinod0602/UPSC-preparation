# UI template integration — corrected static build

## Template sources actually included
- Adminator 4.5.1: `public/vendor/adminator/style.3af23b44.css` and `public/vendor/adminator/auth-forms.3d7da6fa.css`.
- Hummingbird UI Kit 1.0.0: `public/vendor/hummingbird/main-CsgFyUFh.css`.

## Adminator authentication structure
The unauthenticated Telegram login page now uses the template's actual structural primitives: `auth-shell`, `auth-aside`, `auth-aside-body`, `auth-aside-eyebrow`, `auth-aside-footer`, `auth-main`, `auth-card`, `auth-submit`, `auth-divider`, and `auth-main-bottom`. The `data-auth-page` selector is present only while the login view is active. App-specific class names remain as hooks for the existing layout and responsive styling.

## Hummingbird components
The application uses real Hummingbird component classes where appropriate, including `btn`, `btn-primary`, `btn-subtle-neutral`, `form-control`, `badge`, `alert`, and `card`. The non-existent `hb-card` class has been removed. Application-specific classes and event handlers are retained.

## Authentication visibility
- `#loginCard` is the unauthenticated Telegram sign-in view.
- `#signedIn` is the authenticated account/workspace view.
- `setAuthenticationView()` synchronizes `hidden`, `.hidden`, `aria-hidden`, and `inert` so the views cannot overlap and inactive controls cannot receive focus.
- The body-level `data-auth-page` selector is removed after authentication and restored on sign-out.

## Preservation and security
No authentication provider, Netlify function, Apps Script storage action, record schema, encryption salt, passphrase, passkey flow, student permissions, or study module logic was intentionally changed. Group comparison snapshots remain encrypted using the existing shared study-record key model. Passphrase removal is not implemented by this UI correction.

## Cache
The service-worker shell cache was bumped to `upsc-studio-shell-v4` so clients can retire the prior cached HTML shell after the updated deployment is installed.

## Validation scope
Static syntax, duplicate IDs, template class references, TOML parsing, and ZIP integrity are checked. No live browser, Telegram OAuth, Netlify, Apps Script, spreadsheet, or device test is implied.
