# Project Health hospital partner portal

Open **index.html** in Chrome or Edge. No build or installation is needed. Select a sample staff member and click **Sign in**. The operational sample day is 3 November 2026. Work is saved locally in the browser and all sample accounts use fictional details.

| Sample staff member | Workspace                                                                             |
| ------------------- | ------------------------------------------------------------------------------------- |
| Riya Sharma         | Front desk. Appointments, doctor schedules and visit documents.                       |
| Arun Mehta          | Hospital administrator. Daily work, setup, team permissions, reports and settlements. |

Use **Account & sign out** for screen lock and handover. The local session survives a reload in the current tab. A shared screen locks after 15 minutes of inactivity with a warning one minute before. Team changes apply to the selected hospital demo. The sample facility has one branch.

## Files

- **index.html** loads the standalone portal.
- **hospital-service.js** is the asynchronous adapter for fictional appointments, receipts, schedules, access and local files. The existing storage format is retained.
- **hospital-app.js** coordinates navigation, visit details and form actions.
- **hospital-review.js** contains reports, settings, notifications, audit and form protection.
- **features/reception.js** presents appointment search and the document work list.
- **features/staff-access.js** handles sample sign-in, recovery preview, session transitions and screen locking.
- **features/visit-attachment.js** previews, orders and rotates selected pages, using the bundled pdf-lib distribution when an edited document needs assembling. Its license is in **vendor/pdf-lib**.
- **hospital.css** and **features/workspace.css** define the shell, forms and responsive views.

Earlier prototype assets and historical screenshots are retained. Open **index.html** for the current design.

## Shared backend handoff

Production sign-in, recovery, invitations, branch isolation, audit, patient consent, patient-app delivery, online payments, settlement confirmation and sending support requests require the shared backend. Browser permissions and the sample password are for demonstration. Only use fictional records here. Marking a document expected puts it on the upload list. Saving a local copy is separate from delivering it to the patient. Changes to a doctor's consultation fee apply to future bookings.

The sample has committed appointments. Rescheduling, cancellation, no-show, refunds and exact slot versus arrival window policies need agreement before implementation. Staff can open contextual support for affected bookings and doctor sessions.

## Verification

Run `node --test tests/service.test.cjs` for the business rules. Run `node tests/browser-review.cjs` for browser workflows with Playwright and Chrome available. Optional environment variables are PLAYWRIGHT_MODULE, BROWSER_EXECUTABLE and REVIEW_OUTPUT_DIR. Browser checks use a new isolated context.
