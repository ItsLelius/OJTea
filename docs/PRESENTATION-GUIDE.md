# OJTea — Presentation and seed data guide

## Seed data overview

The following starting values are generated from `src/seed.ts`. They are fictional, editable fixtures, not actual internship records. All interns have a 240-hour target. Dates are relative to the initial launch, and completed attendance is generated on weekdays. Some data states are deliberately incomplete so the presenters can demonstrate the review process.

| Intern | Approved hours | Example scenario |
|---|---:|---|
| Ana Reyes | 120 | Attendance correction, submitted journal and task |
| Ben Santos | 40 | Overdue task, returned submission, rejected attendance |
| Chloe Dizon | 240 | All requirements approved, evaluation finalized, record pending |
| Dennis Villanueva | 0 | New starter, onboarding task, empty attendance history |
| Elisa Tan | 230 | Near target, revised task, returned insurance proof |
| Francis Lim | 96 | Pending attendance, task and requirement |
| Gabrielle Cruz | 176 | Active intern, approved documentation |
| Hannah Bautista | 240 | Completed hours, issued record ready to print |
| Ivan Mendoza | 64 | Missing attendance and overdue task |
| Jasmine Flores | 144 | Active intern, pending journal and attendance |
| Kyle Ramos | 208 | Near target, evaluation draft |
| Liana Garcia | 0 | New starter, onboarding task |
| Marco Navarro | 240 | Completed, previous declined record request; can request again |
| Nicole Aquino | 80 | Submitted work and requirement awaiting review |
| Owen Castillo | 32 | Delayed attendance and incomplete requirements |

Starting totals: 15 interns, 2 supervisors, 1,910 approved hours out of 3,600 required, 40 pending hours (including one correction), 245 attendance entries, 18 journals, 7 tasks, 13 task submissions, 60 requirement submissions, 5 evaluations, 3 record requests, 39 notifications. All dashboard totals are calculated dynamically. Risk flags depend on the date and stored activity. The attendance-inactivity flag is suppressed after the required hours have been met; overdue tasks and returned work still count as risks.

## Suggested live demonstration

1. Start `npm run presentation`; open two tabs at `http://localhost:5174`.
2. In tab A choose Lelius E. Lawas or John Mark Dayaday. Show the dashboard, review queues, search and intern pagination.
3. In tab B choose Ana Reyes. Show the cup visualization and pending correction. In tab A approve the correction, then show the updated hours in tab B.
4. As Ana, check the documentation task. In tab A review its existing submitted version, return it with feedback, then resubmit in tab B using a sample URL such as `https://example.com/revised-document`. Approve the latest version in tab A.
5. Review a submitted journal and a pending requirement. Show the corresponding notification and status changes in tab B.
6. Sign in as Dennis Villanueva in tab B to show a fresh internship. Time In, wait briefly if desired, then Time Out. Approve the entry in tab A; the recorded duration is the actual elapsed time, not a fabricated eight-hour shift.
7. Open Chloe's pending record request in tab A. Check eligibility and issue the record. Sign in as Chloe in tab B to show print preview. The printable output retains a non-official record disclaimer. Alternatively, Hannah already has an issued record ready to print.
8. Demonstrate that signing out in one tab does not sign out the other.

## Teacher inspection

Open `src/seed.ts`. The numbered comments identify the supervisor accounts, roster, attendance, journals, tasks, requirements, evaluations/records, and notifications. The roster's approved hours and gap settings generate the attendance history. Individual examples use typed, human-readable objects with explicit IDs and statuses. URLs are placeholders. The store preserves any user changes in localStorage.

## Tests and limitations

`npm run test:seed` compiles the actual seed, types, and domain helpers and checks data integrity across seven consecutive dates. The full application build, lint and interactive browser acceptance testing must be run on the presentation machine. There is no actual backend or secure authentication; both roles are a browser-based prototype.
