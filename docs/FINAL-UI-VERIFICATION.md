# Consolidated OJTea UI revision

Baseline: OJTea-Donezo-Complete.zip. All existing application routes, state, types, seed data, validators, hours/eligibility calculations, action hook, package dependencies, and original logo are unchanged. This release changes presentation and notification filtering/grouping only. The login retains its existing form, card, spacing, background, and sign-in behavior; account list artwork and display copy were updated as requested.

## Design changes
- Balanced supervisor dashboard with full-width review queues, intern progress and activity, and a content-sized risk panel; no fabricated statistics.
- Donezo-inspired forest green palette, restrained gradients, responsive shared grids and consistent panels, tables, forms, lists, empty states, dialogs and toasts.
- Cup illustration uses vector masks and two liquid layers for approved and pending hours; reduced motion removes the introductory animation. Remaining hours still use the existing approved-hours calculation.
- Notification dropdown and full page share category icons, semantic tones, Today/Earlier groups, relative times, unread text, filters and original mark-read/navigation actions.
- Offline deterministic illustrated account avatars in account menus, login chooser and multiple intern/review surfaces. No external avatar API.
- Grouped sidebar navigation; browser titles and favicon; Geist-first local font stack (requires installed Geist for exact appearance, otherwise system fallback).
- Simulation badges and ordinary labels removed from the production-like screens; development-only testing controls have been removed in the presentation release. The printable record retains the non-official disclaimer. No real authentication or backend added.

## Verification in authoring environment
- TypeScript source transpilation/syntax and relative imports checked; CSS parsed. These checks are not equivalent to full TypeScript type checking.
- Protected files compared byte-for-byte against baseline: store, types, App, seed, hours, eligibility, validate, useAction, package.json, lockfile, logo.
- Chromium static dashboard CSS fixture tested at widths 320, 375, 768, 1024, 1280, 1440, 1920px: no document horizontal overflow. Fixture uses representative sample markup rather than a running React build.
- Representative contrast pairs checked; not a comprehensive WCAG audit.
- npm dependency installation could not finish in this environment. `npm run build` was attempted and failed on missing dependency type definitions. Full React build, lint and live functional/accessibility tests must be done locally.

## Local acceptance checklist
1. Run `npm ci` if dependencies are missing, `npm run build`, `npm run lint`, then `npm run dev`.
2. Sign in independently as intern and supervisor in two tabs at the same localhost origin. Reload each. Verify sessions are retained and isolated.
3. Create and assign a task, submit it in the intern tab, return and resubmit it, then approve it. Verify automatic cross-tab updates.
4. Verify time-in/out, attendance correction/approval, journal review, requirement review, intern registration/editing, evaluation finalization, record request/issuance and browser print.
5. Open notifications on each role. Test All/Unread, mark individual read, mark all read, navigation, Escape, outside click and an empty list.
6. Inspect every page at 375, 768, 1280 and 1440px, with both short and long names/feedback. Check sidebar height, tables, dropdowns and dialogs. Tab through controls; verify visible focus and keyboard access. Enable OS reduced motion and check cup and login.
7. Test the empty, zero-hour, partial, fully approved and pending-hour cup states. Confirm approved/recorded/remaining values match the store.
8. Use the documented presentation origin for a fresh dataset; see README.md for the optional, destructive reset procedure.
