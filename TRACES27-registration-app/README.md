# TRACES '27 · Custom registration with instant participant ID

This package has not been deployed. It has not accessed or modified your live response sheet.

## Files
- Code.gs — replacement for the Code.gs you shared; keeps the existing default Index.html route, ?action=participants route, named sheet/column helpers, original form submit trigger and legacy email lookup.
- Registration.gs — reads the existing Google Form questions using its exact form ID, validates answers, generates and saves IDs, and returns the saved ID.
- Registration.html — responsive registration form that loads questions from the original form.
- Success.html — purple and white confirmation card matching your supplied reference, with a copy button and fallback.
- test.js — local mock tests, not an Apps Script file.

## What happens
The new web app reads the original form's metadata and the linked sheet's header row. Participants submit through the new page. The server acquires a lock, checks answers, assigns a gender-based random ID (TB00000, TG00000 or TU00000 format), checks the existing sheet and issued-ID history, appends the complete row (including ID), then returns that ID to the confirmation screen. The custom route sends no email. Old IDs and rows are never regenerated.

The existing Google Form is not changed by this app. The custom form saves directly to the response sheet; it does not create a native Google Forms response. Native Forms response totals, response receipts, built-in charts and add-ons that depend on native form submission events will not include these custom registrations. Your website should continue reading from Google Sheets, not the Forms response count.

## IMPORTANT: test first in a separate project
Saving source code in the existing project can immediately change its installed form-submit trigger, even if you do not change its web app deployment. Do NOT paste into the production project yet.

1. Open the original response spreadsheet. Create a brand-new, separate spreadsheet named TRACES27 Registration Test. Create or rename its response tab to exactly Form Responses 1. Copy **only row 1 (the headers)** from the live sheet. Do not copy participant rows. Ensure Timestamp and Participant ID are present.
2. In the test spreadsheet, choose Extensions > Apps Script. Keep it private to you. Do not create any trigger in this test project.
3. Paste Code.gs into Code.gs. Add a new Script file named Registration and paste Registration.gs. Add two HTML files named Registration and Success, with the matching contents. Apps Script adds the .gs/.html extensions automatically. Do not upload test.js or README.md to Apps Script.
4. In Registration.gs set REGISTRATION_MODE to 'TEST' and TEST_SPREADSHEET_ID to the ID of the new test spreadsheet (the text between /d/ and /edit in its URL, not the gid).
5. Select inspectRegistrationSetup_ from the editor's function list and Run. Authorize access with the Google account that owns or can edit the original form. Open the execution log. This function only reads the form layout and headers. If a question is unsupported or mapping is ambiguous, STOP and fix the configuration/implementation before continuing.
6. Choose Deploy > Test deployments > Web app, copy the /dev URL and add ?page=register to it. Only project editors can access /dev. In the test project use ONLY the registration route; do not invoke legacy getMyId, onFormSubmit, or ?action=participants. Those legacy functions are designed for the production project.
7. Use invented test details for Male, Female and Prefer not to say. Verify the app displays TB, TG and TU followed by exactly five digits. Verify each ID is identical to its row in the test sheet. Confirm required errors, choice constraints, date format, emails, and the copy button on desktop and mobile. Test submitting on two devices and a double click. Confirm no email is sent and no real spreadsheet rows change.
8. Compare every question, help text, option, requirement, validation rule and consent notice against the original Google Form. The package supports short text, paragraph, email, multiple choice, dropdown, checkbox, full date, and informational section headers. It deliberately blocks unsupported types, page breaks, file uploads, rich images/videos, grids, scales, date without year, and built-in Other text choices. Prefer not to say must be a normal choice in the Gender question. The owner can then request a targeted adaptation for unsupported types.
9. Original Google Forms custom validation (e.g., phone-number length, checkbox minimum/maximum, regex patterns), verified Google email collection, sign-in/domain access, one-response rules, sections/branching and bot protection are NOT automatically reproduced by FormApp metadata. Have the event team review these before public release. Add matching custom rules in registrationValue_ if required. In this app the email is self-entered, not verified. It does not prevent multiple different submissions from the same email (matches the original lookup's latest-registration behavior). Public registration requires additional abuse controls if needed.
10. Run local test cases and review the legacy API source as described below, then obtain approval before production changes.

## Production deployment — only after approval
1. Back up the existing Apps Script source, existing deployment/version numbers, and the response sheet. Verify the live form and response tab names. Keep the existing Index.html and every other .gs/.html file, especially the file implementing getParticipantsAPI(e). That API source was not supplied, so its internals cannot be verified here.
2. In the existing spreadsheet-bound production project (not a new standalone project), install these four implementation files as above. Both original Google Forms submissions and custom registration must use the same project, script lock and ID generator. Keep the existing spreadsheet onFormSubmit trigger; do not create a duplicate trigger. The new registration path writes its own row and does not depend on that trigger.
3. Set REGISTRATION_MODE = 'LIVE' and leave TEST_SPREADSHEET_ID blank. Never enable LIVE in the copied test project. If you want to stop the legacy unique-ID email too, change SEND_LEGACY_ID_EMAIL to false. The custom app never sends email regardless of this setting. Google Forms' separate response receipt can be turned off in the original form Settings > Responses if desired.
4. Authorize the new FormApp access with the owner account. Run inspectRegistrationSetup_ (read-only) in production and check mapping.
5. In Apps Script Deploy > New deployment > Web app, choose Execute as Me. Choose the smallest access setting that fits the event; choose Anyone only if the registration must be public and your organization allows it. If public, review all callable functions and routes before sharing, especially the existing getParticipantsAPI and getMyId. Legacy email lookup returns an ID for anyone who knows a registered email; participant IDs are NOT authentication credentials. Never expose participant records or secrets through an unauthenticated API; secure the legacy API before publishing.
6. Copy the new /exec URL, append ?page=register (or &page=register if there is already a query). The new registration link is the only link to publish for instant ID display. An old versioned deployment may still run its older ID-generation code for a legacy lookup of a pending native registration; update it only after testing/approval, keeping its URL and verifying the API, or stop directing new participants to that legacy route. Participants using the original Google Form will still see its ordinary thank-you page. Leave the old deployment URL/API path unchanged for your existing callers; if you later update it, verify callers first.
7. After approval, perform one clearly identified test registration through the new /exec link. Verify the saved row, copied ID, old View My ID link, participant website search and Supabase synchronization. Confirm the old API route still returns the expected shape and is authorized. Update frontend/backend validation to allow both existing old IDs and new IDs (new format: /^(TB|TG|TU)\\d{5}$/). Do not regenerate IDs already issued.
8. Only after checks pass, publish the new registration link on your TRACES website. Avoid collecting real responses simultaneously through both links unless your integration has been tested with both.

## Data integrity and limits
- The numeric suffix allows leading zeros (00000–99999). Complete IDs are unique, so TB12345 and TG12345 can both exist. The suffix alone is not globally unique.
- ScriptLock serializes writers from the same Apps Script project. Other projects/manual edits are not covered by that lock. Native form writes to the response sheet are outside the script lock; test combined operation before letting both links accept registrations.
- Script properties reserve new IDs even when their rows are deleted. They also store a request token, answer digest and ID for repeated submission attempts from the same open page. If a connection is interrupted, retry with unchanged answers before reloading. A new page or edited answers can create a new registration. IDs are not returned by email lookup on the custom route.
- Script properties have finite quotas; this implementation is intended for a modest college event. Monitor usage and Apps Script executions. For high volume, move ID/request reservations to a durable database with a unique constraint. If the properties quota is exceeded, app fails without confirming success.
- Formula-like answers are escaped to avoid spreadsheet formula injection.
- Existing response sheet extra columns are left blank on newly appended rows. Check formula-driven columns, integrations, payment fields, and downstream workflows. No Supabase write is added; your existing integration is preserved by retaining the same sheet, header names and API route, but the integration has not been live-tested.
- The default custom registration mode is OFF. Existing registrations and ID history are untouched until you deliberately install and operate the new code.
- To stop custom registration, set mode to OFF and update the custom deployment to a new version, or archive that deployment. Do not delete the original sheet or old registrations. Check for registrations during any deployment transition.

## Official references
Google Apps Script Web Apps: https://developers.google.com/apps-script/guides/web
Form object: https://developers.google.com/apps-script/reference/forms/form
HTML service client/server: https://developers.google.com/apps-script/guides/html/communication
Apps Script quotas: https://developers.google.com/apps-script/guides/services/quotas
