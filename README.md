<<<<<<< HEAD
# Project Health — hospital partner portal

Standalone, frontend-only hospital workspace based on **Patient Appointments and Digital Medical History.docx**. No PawPath application files or services are used.

## Open

Open `index.html` in Chrome or Edge. No install or build step is required. Alternatively serve this folder with a static HTTP server. The two origins have separate browser storage.

The default role is Front desk. The **Preview as** selector reveals Hospital administrator screens. This is a UI demonstration, not authentication. Use fictional data only.

## Current implementation

- Appointments: date selection, search by patient/appointment ID, doctor and status filters, six-row pagination, upcoming visits, and a review list for completed visits without documents.
- Appointment workspace: patient/booking verification, arrival and completion actions, separate payment status, timestamped activity, and administrator visit corrections with reasons.
- Payments: exact-fee cash receipt confirmation, duplicate-collection prevention, retained failed online attempts, administrator correction of mistaken cash entries, and collection totals derived from current receipts. Corrections are not refunds.
- Documents: four specified categories, PDF/JPG/PNG selection, preview, type/signature and 10 MB validation, local file persistence, viewing, download, and reasoned withdrawal. Metadata always retains patient and appointment context through the appointment association. Files are stored in IndexedDB, not sent anywhere.
- Schedules: platform-reserved capacity, separate booked/completed counts, remaining places, pause/reopen, administrator create/edit, overlapping-session checks, and protection for dates/times with existing bookings.
- Administrator overview: visit counts by appointment date and collections by receipt date, explicitly labelled.
- Payments & settlements: collection history and CSV export; sample read-only transfers; all-date settlement balance separate from the receipt-period filter. Cash is excluded from settlements.
- Help: contextual appointment/transfer references, callback details and local request history. Requests are explicitly unsent. Call/email buttons remain disabled until genuine contacts are supplied.
- Settings: hospital profile, optional patient instructions with preview, local doctor profiles, staff invitation drafts, provisional operating rules and draft policies.
- Previous records: a patient-permission flow demonstration on Ravi Kumar / APT-1042 only. Five-minute scoped fictional access, revoke, and a printable sample that clearly states that original clinical documents are missing. No real QR scanner, consent service or cross-hospital medical data exists.
- Responsive layout, scrollable sidebar, native modal focus management, labelled forms, visible focus states, reduced-motion support and empty/error feedback.

### Completeness review — 11 November 2026

See [FRONTEND-REVIEW.md](FRONTEND-REVIEW.md) for the source-by-source scope and remaining dependencies. This pass adds independent department/payment filters and appointment sorting; all-date history; report presets and custom ranges; doctor/department summaries; transaction and settlement details; notifications with persisted read states; hospital-wide activity search; staff and affiliation controls; support conversations; and unsaved-change warnings.

The optional **Demo account** screen now previews login, recovery and end-session forms. These are explicitly fictional; they do not create accounts or provide security. Ravi's record-access preview uses the displayed fictional reference `DEMO-RAVI-2026`, with decline/grant/revoke choices.

## Active files

- `index.html`: app shell.
- `hospital.css`: responsive design.
- `hospital-app.js`: views, forms and interactions.
- `hospital-service.js`: local mock adapter and state rules; future shared-API boundary.
- `hospital-review.js`: reports, notifications, hospital activity, administration details and draft protection.
- `tests/service.test.cjs`: regression checks for payment invariants, transitions, capacity, persistence and file validation.
- `tests/browser-review.cjs`: browser checks for the additional workflows; requires Playwright and Chrome. Optional environment variables: `PLAYWRIGHT_MODULE`, `BROWSER_EXECUTABLE`, `REVIEW_OUTPUT_DIR`. Default screenshots go to the operating system's temporary directory.

Earlier `app.js`, `services.js`, `styles.css` and `workspace.css` are retained as the previous prototype and are **not loaded**. Their older local-storage key is untouched. A pre-change file backup is in `../tmp/partner-portal-before-document-update`.

## Demo assumptions and boundaries

- Operational demo day: **3 November 2026**, with future bookings on 4 November. User actions have their actual timestamps; report receipt dates use Asia/Kolkata. Appointment dates and receipt dates are intentionally distinct.
- Bookings are already confirmed. Sessions reserve places for platform patients, not all hospital traffic. Completed visits never release capacity.
- Money is represented as whole rupees in this prototype. Production should use integer minor units plus currency and server-confirmed transactions.
- Sample settlements assume no fees, refunds or adjustments. They are not an actual ledger or bank integration.
- Arrival instructions are optional hospital-managed content intended for the patient app. Saving here updates only the demo.
- No real login, server-enforced permissions, tenant isolation, patient messaging, invitations, payment processing, support delivery, malware scanning or consent/audit service is present.
- No doctor portal or full hospital management system is introduced.
- Cancellation, no-show, rescheduling, refunds, exact slot generation, medicine-bill/doctor-summary ownership and final access rules remain decisions. These are identified in Operating rules instead of being silently invented; contextual support preserves the existing booking.
- Production file uploads need authenticated signed uploads, safe previews, virus scanning, immutable metadata, correction policy, access auditing and authorisation. Local previews are for fictional test files only.
- Local storage uses the versioned key `project-health-hospital-v2`; files use IndexedDB `project-health-demo-files`. Reset demo clears this version’s data. Browser storage can be cleared or evicted and is not durable medical storage.

## Backend handoff

Keep the asynchronous adapter boundary, replacing the local implementation with the shared API. All production mutations need server-side hospital/branch scope, staff permission checks, stable entity IDs, version/concurrency handling and idempotency. The three products must share appointment, visit, payment, document and settlement definitions.

Minimum shared entities: hospital/branch, doctor affiliation, patient profile distinct from account phone number, session, appointment, visit events, payment attempts/receipts, document metadata, record-access grants, settlements, staff accounts and support requests.

A future backend must enforce transitions and calculate authoritative totals; it must not trust the role selector or browser state. Failed requests must not be presented as saved. Online payments and settlement confirmations are system-owned.

## Verification

Run `node --test tests/service.test.cjs` with Node 24 or compatible. Browser workflow checks were run in headless Chrome at desktop, mobile and short-height sizes, using isolated fictional data. The UI was checked for arrival/completion, cash/void history, PDF persistence and withdrawal, schedule protections, reports, settings, support, consent preview, menu scrolling and horizontal overflow.

The completeness review passed **9 service tests, 15 additional browser checks, and 16 original browser workflow checks**. Run `node tests/browser-review.cjs` with Playwright available to reproduce the additional review. Tests use fictional data in an isolated browser context and do not alter the user's open browser data.
=======
# partner-portal
>>>>>>> 48102a3818228a32ae325aac348bb4281c7eec80
