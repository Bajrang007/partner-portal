# Project Health hospital partner portal

Open **index.html** in Chrome or Edge. No build or installation is needed. Open **Explore the demo**, select a sample staff member and click **Sign in**. Both sample accounts use `Demo123!`. The operational sample day is 3 November 2026. Work is saved locally in the browser and all sample accounts use fictional details.

| Sample staff member | Workspace                                                                             |
| ------------------- | ------------------------------------------------------------------------------------- |
| Riya Sharma         | Front desk. Appointments, doctor schedules and visit documents.                       |
| Arun Mehta          | Hospital administrator. Daily work, setup, team permissions, reports and settlements. |

Use **Account & sign out** for screen lock and handover. The local session survives a reload in the current tab. A shared screen locks after 15 minutes of inactivity with a warning one minute before. Team changes apply to the selected hospital demo. The sample facility has one branch.

## Hospital-created accounts and navigation

The public sign-in page shows Project Health branding only. **Become a partner** collects hospital details, then lets the hospital administrator choose a unique login ID and password. The application waits for approval. **Simulate approval & enter** is explicitly a local preview, not a real application or verification. Each registered hospital starts with empty records and a separate local workspace. Add a doctor profile before creating appointment sessions.

In **Settings & policies → Team access → Create staff account**, the administrator chooses the staff login ID, role and initial password. The staff member must choose a different password at their first sign-in. User-created passwords are stored as salted PBKDF2 hashes, not plaintext. Browser storage is still a demonstration, not a production authentication boundary. Account recovery previews a request; it sends no email.

**Documents** sits immediately after **Next step** in appointments and opens the selected visit’s document tab. A saved-document count appears when present. Page headings and dialogs have an arrow-only Back control with accessible labels. Page Back preserves filters, pagination and scroll position during the session, and prompts before discarding unsaved form edits. The arrow is disabled on the starting page.

## Payments and settlements

Implemented from `Project_Health_Payments_and_Settlements.docx` (6 December 2026). Open **Payments & settlements** as an administrator. The four summary cards link to collection history and separate cash/online settlements. The platform fee is **₹20 per paid appointment** for both payment channels.

- **Cash:** open Cash collected, inspect the daily breakdown, or click the appointment count. Pay now accepts a full or partial fee payment and generates a local demonstration QR. Use the labelled simulation controls to preview processing, successful verification or failure. Amounts remain due until confirmation; completed settlements hide Pay now and the outstanding section.
- **Online:** platform fees are deducted from the collections. The screen shows the daily **11:00–11:30 PM IST** settlement window, confirmed transfers and any remaining balance. There is no hospital Pay now or QR flow. A collapsed local-preview control allows testing transfer outcomes; no real scheduled job runs in the frontend.
- **History:** records retain their original IST collection date, paid appointment references, gross collections, platform fees, net payable, confirmed amounts, outstanding amount, actual transaction timestamps, reference IDs and status. Next-day payments remain attached to their original settlement. Cash and online histories export separately to CSV.
- **Totals:** collected cards follow the selected collection dates. Awaiting settlement always shows the all-date online net balance **payable to the hospital**. Cash platform fees **payable to Project Health** are shown separately. Processing and failed attempts do not reduce balances.

Existing preview transfer amounts and references are preserved, not rewritten to fit the new fee model. Duplicate confirmations are idempotent in the local adapter. Paise integers are used for calculations. See `PAYMENTS-HANDOFF.md` for the future backend boundary.

## Doctor profiles and schedules

In **Settings & policies → Doctors**, administrators can add a draft or complete a profile with name, specialization, department, medical registration number and council, qualifications paired with colleges, and consultation fee. Optional JPG/PNG photos have a crop preview; initials appear when absent. Drafts cannot be booked, registration details are not automatically verified, and fee edits do not rewrite existing bookings. Languages and short introductions are intentionally excluded.

In **Doctor schedules**, select the doctor's photo or name to see their profile. Reception can view details; administrators can edit them. Empty sessions support direct date/time edits. Booked date/time changes create a paused review request; each affected patient needs recorded agreement before application. Applying creates a replacement session, preserves the original schedule and booking/payment history, and resets arrival when the visit date changes. Completed visits stay unchanged. Replacement sessions remain paused until an administrator reopens them.

**Update availability** supports a delay with known or unknown arrival time, absence for one session, leave across a date range, and available again. Absence/leave pauses new bookings without cancelling existing appointments. Follow-ups support contact notes, keeping the original appointment with agreement, alternative time/doctor offers, agreement before moving a booking, and cancellation/support drafts. Offers do not reserve capacity; acceptance checks capacity again. Returning availability does not automatically reopen bookings. Front desk can pause with a reason; administrator access is required to reopen or change the timetable.

These actions are local previews. No patient messages are sent, credentials verified, cancellation executed or refund issued. Production needs authoritative availability/capacity checks, audit and consent records, notifications and rescheduling/payment policies in the shared backend.

## Files

- **index.html** loads the standalone portal.
- **hospital-service.js** is the asynchronous adapter for fictional appointments, receipts, schedules, access and local files. The existing storage format is retained.
- **hospital-app.js** coordinates navigation, visit details and form actions.
- **hospital-review.js** contains reports, settings, notifications, audit and form protection.
- **features/payments.js** and **features/payments.css** contain the settlement screens, QR preview, history and partial-payment flows.
- **features/settlement-model.js** calculates local preview batches; production totals must come from the shared backend.
- **vendor/qrcode-generator** contains the local QR encoder and its MIT license. No third-party QR service receives data.
- **features/doctors.js** and **features/doctors.css** contain profile editing, photo previews, reviewed session changes and availability follow-up.
- **features/reception.js** presents appointment search and the document work list.
- **features/staff-access.js** handles hospital registration, staff sign-in, first-password changes, recovery preview, session transitions and screen locking.
- **features/visit-attachment.js** previews, orders and rotates selected pages, using the bundled pdf-lib distribution when an edited document needs assembling. Its license is in **vendor/pdf-lib**.
- **hospital.css** and **features/workspace.css** define the shell, forms and responsive views.

Earlier prototype assets and historical screenshots are retained. Open **index.html** for the current design.

## Shared backend handoff

Production sign-in, recovery, partnership approval, staff credential creation, hospital/branch isolation, audit, patient consent, patient-app delivery, online payments, settlement confirmation and sending support requests require the shared backend. Browser permissions and the sample password are for demonstration. Only use fictional records here. Marking a document expected puts it on the upload list. Saving a local copy is separate from delivering it to the patient. Changes to a doctor's consultation fee apply to future bookings.

The sample has committed appointments. The local rescheduling preview preserves those records until staff record patient agreement. Production cancellation, no-show, refunds, fee differences when switching doctors, and exact slot versus arrival-window policies still need team agreement. Cancellation requests remain support drafts.

## Verification

Run `node --test tests/service.test.cjs tests/settlements.test.cjs tests/doctors.test.cjs` for business rules and the document’s financial examples. Run `node tests/doctors-browser.cjs` for profile/photo, scheduling, availability and role checks. Run `node tests/payments-browser.cjs` for payment workflows and responsive checks. Run `node tests/browser-review.cjs` for existing browser workflows and `node tests/account-navigation.cjs` for registration, staff accounts, document shortcuts and Back navigation with Playwright and Chrome available. Optional environment variables are PLAYWRIGHT_MODULE, BROWSER_EXECUTABLE and REVIEW_OUTPUT_DIR. Browser checks use a new isolated context.
