# Payments and settlements handoff

Source: Project_Health_Payments_and_Settlements.docx supplied 6 December 2026. This is a frontend implementation with a local service adapter. The source document is unchanged.

## Rules implemented

| Source requirement                   | Implementation                                                                                                                                              |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Four dashboard cards                 | Online collected, cash collected, total collected, awaiting online settlement; clickable details                                                            |
| ₹20 per paid cash/online appointment | 2,000 paise fee, one charge per successfully paid appointment; failed/voided receipts excluded                                                              |
| Cash collection breakdown            | Count, gross collected, fee rate, total fee, hospital net and payable to Project Health                                                                     |
| Linked appointment counts            | Appointment references, patient, payment reference, amount, fee and collection timestamp                                                                    |
| Cash Pay now with QR                 | Full/partial amount input, valid local QR containing demo text only; cannot accept money                                                                    |
| Confirmation and partial payments    | Pending → Processing → Partially settled/Completed or Failed; only confirmed amounts reduce the balance                                                     |
| Fully settled cash                   | Awaiting-payment amount and Pay now removed; receipts/history retained                                                                                      |
| Online fee deduction                 | Net payable = collected minus platform fees                                                                                                                 |
| Daily online settlement              | 11:00–11:30 PM Asia/Kolkata displayed; backend must run the scheduler                                                                                       |
| No manual online payment             | No QR or Pay now; a labelled local simulator lets reviewers exercise transfer updates                                                                       |
| Histories                            | Separate cash and online batches by original IST collection date; linked payments have independent initiation/confirmation times and transaction references |
| Next-day settlement                  | New transaction attached to the original settlement ID and collection date                                                                                  |
| Duplicate prevention                 | Request key reuse returns the existing event; repeated identical confirmation does not add money; conflicting terminal outcomes rejected                    |
| Automatic status refresh             | Local confirmation refreshes the UI; another tab’s storage update refreshes a signed-in workspace when there are no unsaved forms                           |

## Production service boundary

The view uses `getSettlements()`, `beginSettlementPreview()`, `resolveSettlementPreview()` and `syncWorkspace()` on `partnerService`. Replace the preview methods with authenticated server calls. Do not ship simulation controls or trust browser-computed amounts in production.

The server must own hospital/branch scope, settlement IDs, payment references, immutable accepted fee snapshots, collection-date grouping, decimal/paise arithmetic, idempotency keys, amount validation, eligible appointment counts, authorization, audit history and all status transitions. Payment requests must return a provider-approved QR/payment intent. Successful provider webhooks must be authenticated and reconciled on the server; neither scanning a QR nor a client success screen proves payment.

Each settlement response should include its ID, channel, original collection date (Asia/Kolkata), receipt/appointment links, gross and fee amounts in paise, payable amount, confirmed amount, outstanding amount, processing amount, any reconciliation credit, status and transaction history. Every transaction requires an immutable ID, idempotency key, amount, initiation and confirmation timestamps, provider reference and outcome. Use UTC ISO timestamps for events and render explicitly in IST.

The production scheduler initiates eligible online transfers during 23:00–23:30 IST. Provider processing may finish later; processing remains outstanding until confirmation. Server events or authenticated polling should update the active settlement and dashboard without losing the user’s filters. A pending request can be resumed after a reload.

## Preserved data and scope

The existing `project-health-hospital-v2` and per-hospital keys remain. New local `settlementEvents` are additive. Older preview transfers retain their actual amounts/references and are linked to the matching collection-day batch. A cash receipt correction after fee payment may create a reconciliation credit; it is shown explicitly instead of silently issuing a refund or showing a negative outstanding amount.

No extra finance-only role was added. Hospital administrators manage settlements. Front desk staff keep their existing receipt workflow. Partial platform-fee settlements do not imply partial patient consultation payments.

The document does not define bank onboarding, provider choice, gateway charges/taxes, refund/dispute policy, cash fee due dates, reconciliation credits, late confirmations, date cut-off semantics or whether same-day batches close before the online settlement window. Those remain backend/product decisions; no real account or money-movement settings have been invented.
