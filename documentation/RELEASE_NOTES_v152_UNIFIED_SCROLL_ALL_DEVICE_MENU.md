# v152 — Unified page scrolling and all-device navigation

- Restored one document-level vertical scroll surface across desktop, tablet and phone.
- Removed fixed-height/nested-overflow behavior from the authenticated sidebar and active workspace pane.
- Desktop keeps the full persistent navigation rail visible.
- Tablet and phone expose a visible navigation toggle; opening it reveals the complete navigation in normal page flow.
- Selecting a section closes the compact menu; Escape and outside-click behavior remain supported.
- Added build assertions for the unified scroll/navigation stylesheet and responsive menu-open rules.
- Structural check confirms all 23 workspace panes remain inside `#workspace`.
- Full build passed; no live browser/device testing was performed.
