# CSS refactor v193 — Phase 1 and Phase 2

## Source and safety boundary

This release is based on the complete v192 project. The existing dashboard, MRI, Error Lab,
Daily MCQ and Telegram Mini App styles are retained. No legacy stylesheet was deleted and no
existing `!important` declaration was mass-removed: the active foundation/dashboard/approved
layers use deliberate cascade overrides, so deleting them without browser-level visual
comparison would risk regressions.

## Phase 1 — safe CSS audit and cleanup baseline

- Confirmed the main website loads vendor Adminator/Hummingbird styles followed by the UPSC
  foundation, dashboard, runtime-visibility and approved-design layers.
- Confirmed the Telegram Mini App loads the approved design layer independently.
- Parsed the active Dashdark CSS files during the audit. There were no byte-identical duplicate
  declarations inside an individual rule block to remove safely.
- Recorded the high `!important` counts as a migration backlog rather than deleting declarations
  based on text matching. Many are intentional cascade guards.
- Preserved historical theme/reference CSS files because runtime JavaScript may still use
  feature-specific classes and the files are retained as rollback/reference material.
- Added regression coverage for stylesheet existence, ordering and cache versioning.

## Phase 2 — token foundation and layer ownership

A new `public/dashdark/upsc-design-tokens.css` defines the approved navy/blue palette,
semantic colors, spacing, radii, typography and shadow tokens. It contains variables only and
therefore does not change current rendering by itself.

The main website loads tokens before the existing foundation/dashboard/approved layers. The
service worker precaches the new file and uses cache `upsc-studio-shell-v193`.

### Ownership map

1. Vendor styles: third-party Adminator/Hummingbird base styles; do not edit for product styling.
2. `upsc-design-tokens.css`: canonical shared design values; variables only.
3. `upsc-foundation.bundle.css`: legacy-compatible base and application shell.
4. `upsc-dashboard.bundle.css`: dashboard, navigation, panels and responsive dashboard layout.
5. `upsc-v132-runtime-visibility.css`: targeted runtime visibility repairs; keep narrowly scoped.
6. `upsc-approved-design.css`: final approved navy/blue visual adapter and Mini App theme.
7. Inline page styles: legacy feature-specific behavior; migrate only after selector ownership and
   browser screenshots are verified.

## Deliberately deferred

- Replacing existing literal colors with variables throughout the active bundles.
- Removing `!important` declarations.
- Splitting the large dashboard bundle into independently loaded feature bundles.
- Deleting unused-looking historical stylesheets.

These changes require visual regression coverage across desktop/tablet/mobile and all major
modules. This release establishes a safe foundation and testable ownership map without changing
feature behavior or existing page geometry.
