# v241 Login and Loader Refresh

- Refreshes the unauthenticated login page styling only; authentication markup, handlers, and credential flows are unchanged.
- Preserves the existing signed-in dashboard and its analytics/navigation.
- Enhances the existing exam journey loader with accessible, keyboard-operable stage selectors and rotating preparation cues.
- Does not simulate backend progress or expose a dismiss action while requests are running.
- Adds reduced-motion handling and precaches the new stylesheet in service worker cache v241.

Validation: run `npm run build`. Live Netlify and real-device smoke tests remain required after deployment.
