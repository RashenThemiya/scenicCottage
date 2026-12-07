# Scenic Cottage migration

The complete Apps Script implementation is now in `apps-script/`. Use [APPS_SCRIPT_SETUP.md](APPS_SCRIPT_SETUP.md) for the current deployment instructions. Google authorization and deployment must still be completed in your account.

The application uses React and Vite. All application modules are `.jsx` or `.js`; CSS, HTML, JSON configuration, and image assets retain their normal formats. Next.js API handlers, Prisma, MySQL, SQL backups, authentication secrets, email credentials, Docker, and server initialization are removed after validation.

## Preserved interface

The existing component markup, Tailwind classes, green palette, Poppins typography, responsive layouts, motion transitions, carousels, booking modal, room forms, booking table, and calendar were carried across. Next image/link/navigation/head features are handled by small components in `src/components/compat` and `src/lib/navigation.js`.

The local `data/rooms.ts` catalog supplies the initial room descriptions and prices. These are editable in `src/data/rooms.js`. No existing customer records or administrator accounts are imported. Exact database-backed room content may differ from the live site and should be reviewed before launch. Automated build and workflow checks cannot establish pixel-for-pixel equivalence to a live Next.js deployment.

## Content editing

- `src/data/rooms.js`: rooms, prices, amenities, images.
- `src/data/about.js`, `services.js`, `amenities.js`, `destination.js`, `location01.js` through `location08.js`: editorial content.
- `src/data/content/**/**Data.js`: component-specific labels, headings, paragraphs, placeholders, and static arrays. The path mirrors the component/page that uses it.
- `src/data/images.js`: public Drive/image URL overrides, with optional responsive variants.
- `src/data/optimizedImages.js`: generated local image variants; regenerate with `npm run images:optimize`.
- `src/constant`: navigation and social links.

## Booking and administrator preview

With no Apps Script URL configured, the application stores room edits and preview bookings in JavaScript memory in the current browser tab. Navigate within the site to see a preview booking under `/admin/bookings`; reloading clears the preview. Nothing is sent to the hotel, another device, a database, or an email service.

With no service URL, `/admin/login` offers a dashboard-preview button and no real records are present. With a service URL, that bypass is hidden, admin routes verify the server session, and the script authorizes each read/change of private booking data. Administrator credentials are generated in Google's editor and are never bundled with the website.

The original code linked to `/admin/bookings/edit/:id` without an implementation. The booking table now supports inspecting, confirming, and cancelling real bookings. Cancellation preserves the Sheet row as an audit record. Editing guest details or rescheduling a booking is not provided; cancel and submit a new request instead.

## Google Apps Script contract

Copy `.env.example` to `.env.local` and set `VITE_GOOGLE_SCRIPT_URL` after deploying both script files and running setup. Restart Vite after changing environment variables. This URL is public configuration. Never put a secret, Google credential, or administrator password in a `VITE_` variable.

`src/services/frontendApi.js` sends a `POST` request with a `text/plain` JSON body:

With Apps Script configured, room descriptions and images remain local while prices and availability load from the private Sheet's RoomSettings tab. Administrators can save those two fields from View Rooms. Public lists exclude disabled rooms. Existing pages load updates on their next load/refresh; booking submission validates the latest settings. Without a configured URL, edits remain temporary previews.

```json
{
  "action": "bookings",
  "method": "POST",
  "query": {},
  "body": {"roomId": 1, "checkIn": "2030-01-01T14:00:00Z", "checkOut": "2030-01-03T11:00:00Z"}
}
```

Expected actions/shapes:

| Action | Request | Response |
| --- | --- | --- |
| `rooms` | GET | `{ "rooms": [...] }` |
| `rooms` | GET, query.id | `{ "room": {...} }` |
| `rooms` | PATCH (admin token) | Body `{id, cost, available}`; saves shared price and global availability. |
| `rooms` | POST/DELETE | Preview only; full room content remains in website files. |
| `bookings` | GET | `{ "bookings": [...] }` |
| `bookings` | POST | `{ "booking": {...} }` |
| `bookings` | PATCH/DELETE, query.id | Confirm/cancel; requires an administrator session. |
| `bookings/available` | GET, query.roomId | `{ "bookedSlots": [{ "checkIn": "2030-01-01", "checkOut": "2030-01-03" }] }` |
| `bookings/all` | GET | `{ "bookingsByRoom": { "1": [...] } }` |
| `admins/login` | POST | `{ "token": "...", "expiresAt": 0, "username": "admin" }` |
| `admins/session` | GET | Validated administrator session. |
| `admins/logout` | POST | Revokes the session. |

The script wraps results as `{ "service": "scenic-cottage", "apiVersion": 1, "ok": true, "status": 200, "data": {...} }`. Errors use `ok: false`, an error status, and `error`. The frontend validates this envelope before exposing the data to components; an old health-test script cannot masquerade as successful booking storage. Administrator operations carry a server-issued session token in the JSON body. The script validates inputs and server-side prices, locks booking writes, returns only date ranges publicly, and separately records notification outcomes. Runtime enforcement is in Apps Script, not just the route guard.

## Images and Drive

Local originals remain available while Google Drive assets are unconfigured. Responsive WebP variants use native `srcset`, browser caching, asynchronous decoding, and lazy loading. Hero images are prioritized. The image configuration accepts already compressed and resized image URLs, allowing Drive assets to be supplied later without layout changes. Failed remote images fall back to local originals.

For Drive, upload precompressed variants, grant public read access only to public website images, and enter URLs that return image bytes (not the Drive sharing-page HTML). Test embedding, redirects, permissions, and caching from the deployed website. Google documents API `thumbnailLink` URLs as short-lived; avoid storing those as permanent content URLs. See https://developers.google.com/workspace/drive/api/reference/rest/v3/files.

Drive is the requested storage destination, but direct image serving speed and caching depend on the URLs and sharing settings. No Drive upload or integration has been performed in this migration. Keep the local assets until remote loading is verified.

## Security and validation

Dependency lifecycle scripts are disabled by `.npmrc`. Dependencies use the official npm registry, exact top-level versions, and a lockfile with integrity hashes. `npm audit` checks published vulnerability advisories; it does not certify that every dependency is free of malicious behavior. No original `node_modules` folder was present at the initial inspection, so no specific original malicious package was identified. The incomplete installation created during migration was deleted and replaced.

Switching frameworks does not itself remove supply-chain risks. Keep the lockfile reviewed, run `npm ci`, and audit dependencies when updating. This repository contains no backend credentials or real booking records in the frontend source.

Static hosting must rewrite non-asset URLs to `index.html` so deep links such as `/rooms` and `/admin/bookings` work. Vite serves this fallback during development; configure it separately in production hosting.

## Verification completed

- `npm run check`: JS/JSX-only application source, image references, catalog lookup, preview booking submission, overlap protection, availability, invalid-date rejection, booking deletion, and disabled placeholder authentication passed.
- `npm run build`: static production build passed.
- `npm audit`: zero known vulnerabilities in the resolved dependency tree at verification time.
- Browser checks: all 13 public/admin route cases loaded; room details expanded; the actual booking form submitted a synthetic reservation that appeared in the admin table through SPA navigation; home, rooms, places, and booking layouts fit a 390-pixel viewport; no browser JavaScript exceptions occurred.
- The home-page screenshot was visually inspected. A pixel comparison with the original live Next.js deployment has not been performed.

The optional `scripts/browser-check.js` exercises preview mode using the browser debugging protocol at `http://127.0.0.1:9228` and the built Vite preview at `http://127.0.0.1:4173`. `scripts/browser-live-check.js` exercises configured mode at port 4183, intercepting all Google script requests and running the actual service code against in-memory Google-service substitutes. Both require a separately started isolated test browser. Override `QA_DEBUGGER_URL` or `QA_BASE_URL` if needed. These checks cannot verify your Google deployment permissions, scopes, quotas, or real cross-origin access.
