# OJTea — Internship and OJT Monitoring System

**CCIS Tech Solutions | CS HCI final project | Lawas & Dayaday**

A front-end prototype for managing internship attendance, accomplishments, tasks, requirements, evaluations, records and notifications. It uses React, TypeScript, Vite, Tailwind CSS and Zustand with browser storage. All seeded intern identities and internship records are fictional. The two supervisor accounts are the project presenters' configured accounts. There is no server, real authentication, email delivery, or official certificate issuance.

## Run the project

```sh
npm install
npm run build
npm run dev
```

Open the URL printed by Vite. Use **Choose an account** on the login page. No password is needed in this prototype.

### Presentation mode (recommended)

```sh
npm run presentation
```

Open `http://localhost:5174` in two tabs of the same browser profile. The separate port has its own browser storage, so the new seed will load on its first visit without erasing data from `localhost:5173`. Sign in as a supervisor in one tab and an intern in the other. Both must use the same exact origin, not a mixture of `127.0.0.1` and `localhost`.

To intentionally restore the original presentation dataset at an already-used origin, close the other OJTea tabs first. Back up your stored data if needed; resetting is destructive only to OJTea's records at that origin. In the remaining tab's developer console run:

```js
localStorage.removeItem('ojtea-demo-store');
sessionStorage.removeItem('ojtea-tab-session');
location.reload();
```

This creates a new dataset with dates relative to the current day. No reset or simulated-error controls are exposed in the application. Existing stored records are not automatically replaced by code updates.

## Code organization

| Location | Purpose |
|---|---|
| `src/seed.ts` | Clearly commented starting data, roster, scenario definitions and fixture generation |
| `src/types.ts` | Domain model and status types |
| `src/store.ts` | State, role checks, business actions and browser persistence |
| `src/lib/` | Hours, eligibility, validation and formatting helpers |
| `src/pages/student/` | Intern workflows |
| `src/pages/supervisor/` | Supervisor workflows |
| `src/components/` | Shared controls, layout, notifications, avatars, pagination |
| `src/App.tsx` | Role-protected application routes |
| `scripts/verify-seed.cjs` | Automated seed integrity tests |
| `docs/PRESENTATION-GUIDE.md` | Dataset walkthrough and recommended demonstration |

`createSeed()` in `src/seed.ts` creates the initial state only when no saved snapshot is available. Edit the roster and the numbered data sections to customize the starting scenarios. All document links are reserved `example.com` sample URLs. Charts and counters use actual stored fixture records, not hard-coded display numbers.

## Cross-tab behavior

Application data is stored under `ojtea-demo-store` in localStorage. Each tab uses `ojtea-tab-session` in sessionStorage. Storage events and focus/visibility refreshes synchronize the workspace. Web Locks serialize writes on supporting browsers. This works within one origin and browser profile, not across devices or independent browsers. This is not production-grade authentication.

## Verification

```sh
npm run test:seed
npm run build
npm run lint
```

The seed integrity test checks the real TypeScript domain functions and seven date fixtures. It does not replace live browser testing. See `docs/PRESENTATION-GUIDE.md` for the manual presentation checks.
