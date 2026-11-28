# Workspace corrections

Baseline: OJTea-Consolidated-Redesign-Complete.zip. No dependencies, store, routes, seed, validation, action hooks, login files, logo or types were changed.

- Shared two-column card grids stretch to matching edges. Attendance's action remains aligned at the bottom. On narrow screens cards stack in source order.
- Supervisor dashboard removes the clipped risk-list scrollbar, aligns progress and risk cards for up to three flagged interns, and switches to a full-width multi-column risk list for larger queues. All risk reasons remain visible.
- All existing single-select controls using the shared Select component use the themed floating combobox. The hidden native select retains form values and dispatches a real change event to existing handlers. Supports keyboard navigation, Escape, type-ahead, outside click, disabled options and viewport-aware placement. Native fallback for grouped/multiple choices. Native date inputs intentionally remain unchanged.
- Record status filter has a compact width. Notifications in both roles retain their existing data/actions with a shared row style, clear filter counts and full-page header/card styling.
- Only route content transitions (180 ms); the sidebar and topbar persist. Reduced motion is respected. New navigations return to the page top; browser back/forward does not force a scroll reset.

## Verification

42 TypeScript implementation files transpiled without syntax diagnostics; 220 relative imports/re-exports resolved; CSS parsed. Chromium dashboard layout fixture at 320, 375, 768, 1024, 1280, 1440 and 1920 CSS pixels had no horizontal page overflow. At 1280–1920 the paired dashboard cards aligned, including a three-risk fixture at 1440. A six-risk fixture used separate full-width rows and no internal risk clipping. This is a layout fixture, not a fully running application. Full npm build could not complete because React/router and other npm packages are not installed in this environment. Runtime select, keyboard, touch, dialog and all feature flow acceptance remain to be checked locally.

## Local checks

1. Run npm install (if needed), npm run build, npm run lint, npm run dev.
2. Supervisor dashboard: inspect the progress/risk row, resize browser, verify every reason is visible and links work.
3. Student attendance: inspect aligned card edges; time in/out and filter statuses.
4. Record requests: choose each status; verify counts and list update. Repeat on tasks, journals, requirements, attendance review, and evaluation ratings. Verify keyboard arrows, Enter, Escape, Tab, outside click and popup flipping near bottom; test touch on a phone.
5. Open notification dropdown, switch filters, mark read, open target, visit full Notifications page as both roles.
6. Navigate between pages, check sidebar/topbar remain stationary, no delayed loading, and reduced-motion setting disables motion.
7. Run two independent tabs, update data in one, verify other tab synchronizes without changing its session.
