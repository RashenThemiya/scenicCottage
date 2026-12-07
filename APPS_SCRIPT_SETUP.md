# Connect Scenic Cottage to Google Sheets

This guide deploys the complete booking service. No custom Node server, database installation, Google API key, or paid package is required. Your Google account owns the spreadsheet and Apps Script deployment. You must perform the Google authorization and deployment yourself.

The website and service code are prepared locally. They have been tested against in-memory Google-service substitutes, not against your account. Until you finish deployment and the checks below, your existing connection-test URL cannot save real bookings.

## 1. Prepare the spreadsheet

1. Open your **Scenic Cottage Bookings** Google spreadsheet.
2. Click **Share**, and keep **General access → Restricted**.
3. Use a blank tab named **Bookings**. If that tab already contains records, preserve it by renaming it to `Bookings_backup` and create a new blank `Bookings` tab. Do not delete existing customer records.
4. Open **Extensions → Apps Script** from this spreadsheet. Use this bound project rather than an unrelated standalone script.

## 2. Copy the two script files

In your IDE, the deployment code is in `apps-script/`:

- `Code.js`: booking storage, validation, authentication, availability, cancellation, and optional email.
- `Rooms.js`: the five room IDs, names, and initial price defaults exported from `src/data/rooms.js`. Saved RoomSettings prices take priority.

In Google's editor:

1. Open `Code.gs` and replace the earlier connection-test function with **all** of `apps-script/Code.js`.
2. Click **+ → Script** and name the new file **Rooms**.
3. Paste **all** of `apps-script/Rooms.js` into that new file.
4. Save both files.

Google labels JavaScript script files `.gs`. Your local project files remain `.js`/`.jsx`. Do not paste the React components or `src/services/frontendApi.js` into Google.

If you have changed room IDs, names, or prices, first run this in a terminal from `travel_web`:

```sh
npm run apps-script:export
```

Then use the newly generated `apps-script/Rooms.js`.

## 3. Run setup and save your administrator password

1. At the top of Google's editor, select **setupScenicCottage** in the function dropdown.
2. Click **Run**.
3. Google may request authorization. Check that you are authorizing your own script project and the correct Google account. Review the permissions before accepting. This script uses spreadsheets and optional email sending; it does not read your Gmail inbox.
4. Open the **Execution log**.
5. Save the displayed **Username** and generated **Password** in a password manager. The default username is `admin`.

Setup creates the column headers, stores the spreadsheet ID privately in Script Properties, and generates a long random administrator password. The password is never placed in website code or `.env.local`. Only its keyed hash is stored by the service. Anyone with edit access to the script is a trusted administrator and can reset access; do not share script edit access with visitors.

Running setup again preserves existing data and credentials. To generate a replacement password, run **resetAdminAccess** in the editor. It invalidates every existing administrator session and displays a new password in the execution log. Keep the generated password; do not replace it with a short guessed password or edit authentication properties manually.

Sessions last up to one hour and may end earlier if Google evicts cached session data. Sign in again when prompted. Eight failed login attempts temporarily block sign-in for ten minutes across the service. The owner can run `resetAdminAccess` to recover access.

## 4. Optional email notifications

In Google's editor, open **Project Settings → Script properties → Add script property**:

| Property | Value | Effect |
| --- | --- | --- |
| `ADMIN_EMAIL` | Your hotel's notification email address | Sends a notification for a new request. |
| `EMAIL_CUSTOMER` | `true` | Also sends the guest a request receipt. Leave absent/false initially. |
| `MAX_DAILY_BOOKINGS` | `50` | Maximum new requests per day. The default is already 50. |

No notification email is sent unless configured. Start with only `ADMIN_EMAIL` and synthetic test bookings. Customer receipts say **request received**, not reservation confirmed. Meals, guide, and vehicle requests are recorded for the property to arrange; their charges are not included in the room quote.

The Sheet's **Notification** column shows `SENT`, `NOT_REQUESTED`, `PARTIAL`, `FAILED`, or `QUOTA_EXCEEDED`. A saved booking remains saved even if email fails. Status confirmation/cancellation in the dashboard updates the booking but does not automatically send another email. Contact the guest directly to confirm arrangements.

Google imposes email and script quotas: [official quota documentation](https://developers.google.com/apps-script/guides/services/quotas). The built-in daily booking limit, per-email limit, and hidden spam field reduce simple abuse; they are not a substitute for bot protection on a busy public site. Review quotas and consider a CAPTCHA or managed service before high-volume promotion.

## 5. Deploy the real version

If you already deployed the earlier connection-test script:

1. Click **Deploy → Manage deployments**.
2. Select the web-app deployment.
3. Click the pencil/edit icon.
4. Choose **Version → New version**.
5. Set **Execute as → Me**.
6. Set **Who has access → Anyone** if your account allows anonymous access.
7. Click **Deploy**, authorize your own project if prompted, and copy the web-app URL ending in **/exec**.

If there is no deployment, use **Deploy → New deployment → Web app**, then the same settings. A work/school account may restrict anonymous deployments; contact its administrator if **Anyone** is unavailable.

The endpoint is publicly reachable so guests can submit requests without Google sign-in. It runs as you, but the code separately checks the administrator session before returning customer data or allowing booking changes. Keep the spreadsheet itself **Restricted**. Do not use a `/dev` URL in the website.

Google's official references: [web apps and execution permissions](https://developers.google.com/apps-script/guides/web), [versioned deployments](https://developers.google.com/apps-script/concepts/deployments).

## 6. Check the deployed URL

Open the `/exec` URL in a private/incognito browser window. Expect an envelope like:

```json
{
  "service": "scenic-cottage",
  "apiVersion": 1,
  "ok": true,
  "status": 200,
  "data": {
    "ready": true,
    "message": "Scenic Cottage booking service"
  }
}
```

- `ready: false`: add both files and run `setupScenicCottage`.
- The old “service is reachable” message: deploy a **new version** of the updated code.
- A Google sign-in page: check anonymous web-app access and that this is `/exec`.

Opening `/exec` checks deployment readiness only; the actual website test below checks cross-origin POST requests, writes, and admin permissions.

## 7. Connect Vite

In `travel_web/.env.local`, set only your public web-app URL:

```env
VITE_GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
```

Do not put the spreadsheet ID, administrator password, session token, or authentication secret here. All `VITE_` values can be read by website visitors.

Stop your development server with **Ctrl+C**, then restart it:

```sh
npm run dev
```

For the hosted website, configure the same variable in its build environment, then rebuild and redeploy. Rooms still load locally, even if the service is unavailable. There is no silent switch to fake booking success if the live service fails.

## 8. Test before accepting real guests

1. Open `/admin/bookings` without signing in. It should send you to `/admin/login`.
2. Sign in using the generated credentials. The preview bypass button is hidden in live mode.
3. Open a separate private/incognito browser and submit a booking with synthetic details, future dates, and an email you control. Choose a stay of 1–60 nights.
4. Verify that a **PENDING** row appears in your private Sheet and that the website displays a request reference.
5. In the admin dashboard, click **Refresh bookings**. Inspect the guest details and quote.
6. Try another booking for the same room and overlapping dates. It should be rejected or its dates blocked.
7. Click **Confirm** to mark the request confirmed. Click **Cancel** to cancel a test booking and release its dates. Cancellation preserves the spreadsheet row for your audit trail; cancelled bookings are hidden from the active table and calendar.
8. Verify email notification status if you configured email.
9. Sign out. Reload `/admin/bookings`; it should require sign-in again.
10. Test once from the actual hosted website, not only localhost.

Pending and confirmed requests both occupy their dates. Check-out day can be used for the next guest's check-in. Calendar dates and times are interpreted in **Asia/Colombo** regardless of the guest's browser location. Prices are calculated again on the service from saved RoomSettings; the browser cannot choose a cheaper price.

If a request times out, retry without changing the form. The form keeps the same request identifier so an already-saved request is returned instead of creating another row. Avoid refreshing immediately after a network timeout; first inspect the Sheet/admin table.

## Maintaining rooms and the Sheet

### Upgrade an existing deployment for editable prices and availability

1. Copy the updated `apps-script/Code.js` into **Code.gs** in your existing Google Apps Script project and save it. Keep the **Rooms** script too.
2. Select **setupScenicCottage** in the function dropdown and click **Run**. This creates a **RoomSettings** tab and seeds initial prices. Existing bookings, administrator credentials, and saved room settings are preserved.
3. Choose **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**. Saving the editor alone does not update the deployed service. Keep the existing `/exec` URL in `.env.local`.
4. Restart the local Vite server, or build and publish the updated website for production.
5. Sign in and open **View Rooms** (`/admin/rooms/view`). Enter the nightly USD price, check/uncheck **Available for booking**, then click **Save settings** for that room.
6. Open or refresh the public Rooms page to verify the result. Unavailable rooms disappear from public lists and cannot receive new bookings. They remain visible to the administrator so they can be enabled again.

Changes are loaded on page/component load or refresh, not pushed instantly to already-open pages. Booking submission checks the latest saved price and availability again. An outdated quote is rejected with a request to refresh. Existing booking quotes and reservations are preserved; disabling a room does not cancel them.

The availability toggle closes the room globally. Pending and confirmed bookings separately block their reserved dates. This toggle is not a date-range maintenance calendar.

Descriptions, images, and other room content remain hardcoded. To add rooms or change names/IDs:

1. Edit `src/data/rooms.js`.
2. Run `npm run apps-script:export`.
3. Update the **Rooms** file in Google's editor.
   Run **setupScenicCottage** again to seed any new room IDs. Existing saved prices are not overwritten by the exported defaults.
4. Deploy a new Apps Script version.
5. Build and deploy the updated website.

Do not reuse a room ID for a different room while it has bookings. Keep the two catalogs synchronized; the service rejects a stale browser price instead of silently charging a different quote.

Do not rename or reorder the automatically created columns. The final **DataJSON** column is the service's authoritative record; do not edit it. Use the admin dashboard for confirmation and cancellation. Keep the Sheet and script shared only with trusted staff. Take private backups and set an appropriate retention policy for guest IDs and contact details. Public availability responses contain room/date ranges only, never guest names, email addresses, phone numbers, or identity numbers.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Setup says “Run setupScenicCottage to create the RoomSettings tab” | Replace Code.gs with the latest apps-script/Code.js, save, and rerun setup. The updated setup flushes new headers before validation. If it still fails, check that RoomSettings cells A1:D1 are exactly RoomID, PriceUSD, Available, UpdatedAt; do not delete existing data. |
| “Connection-test script is still deployed” | Paste both files and deploy a new version; saving the editor is insufficient. |
| “Service unavailable” | Run setup and inspect **Executions** in Google's editor. Ensure the headers were not changed. |
| Network error/Google login HTML | `/exec` URL, **Anyone** access, work-account policy, blockers, and your actual hosted browser. |
| Rooms fail to load | Update Code.gs, run setup, deploy a new version, and check the `/exec` URL and public web-app access. Live settings never silently fall back to old prices. |
| Cannot sign in | Use the generated script password, not your Google account password. After reset, use the newest credentials. |
| Booking saved but no email | Configure `ADMIN_EMAIL`, check the Notification cell and Google's quota. |
| Room changes do not persist | Use View Rooms and Save settings; check RoomSettings in the private Sheet and ensure the latest script version is deployed. |
| Session expires early | Sign in again; Google's cache can evict sessions before their one-hour expiry. |

Do not use `mode: "no-cors"` to hide a browser error. That would prevent the website from reading whether a booking was actually saved. The prepared client sends a simple `text/plain` POST, follows ContentService redirects, and checks the service's JSON envelope. Deployment permissions and real-browser access must still be verified in your Google account. [Google Content Service](https://developers.google.com/apps-script/guides/content)
