# UPSC Prelims Preparation Studio v175

## CSS refactor and navigation submenu release

### CSS architecture
- Uses the approved navy / blue / light-blue design tokens as the visual authority.
- Retains the consolidated foundation and dashboard CSS bundles and the approved design adapter.
- Advances the website and Telegram Mini App approved stylesheet URL to `v=175`.
- Advances the service-worker cache name and precached approved stylesheet to v175 to avoid stale CSS after deployment.
- Preserves source CSS and vendor CSS; no vendor stylesheet was modified or deleted.

### Navigation submenu
- Converts the existing PLAN & LEARN, PRACTICE & REVIEW, ANALYSE & TRACK, and ACCOUNT & ADMINISTRATION navigation sections into collapsible submenus.
- Uses native buttons with `aria-controls` and `aria-expanded` for keyboard and assistive-technology support.
- Preserves all existing navigation actions, tab IDs, analytics shortcuts, admin visibility, and sign-out behavior.
- Automatically expands the submenu containing the active tab.
- Uses two-column submenu links on tablet/phone, switching to one column on very narrow screens.
- Retains unified document scrolling; submenus do not create independent scroll containers.

### Validation
- `npm run build` passed, including all existing regression suites and the new submenu regression test.
- All 14 external CSS files parsed with zero syntax errors.
- All 18 main-page and 5 Mini App embedded style blocks parsed with zero syntax errors.
- ZIP integrity verified after packaging.

### Not performed
- No live Netlify deployment, Telegram Mini App session, or physical-device browser visual test was performed.
