# Scenic Cottage — React + Vite

```sh
npm ci
npm run dev
```

Use Node.js 22.12 or newer. Dependency installation scripts are disabled in `.npmrc`.

```sh
npm run check
npm run build
npm run preview
```

Edit content in `src/data/*.js` and `src/data/content/**/*Data.js`. Components and pages are `.jsx`; configuration, services, and utilities are `.js`.

Public routes: `/`, `/rooms`, `/services`, `/places`, `/about`, `/booking`.
Admin preview: `/admin/login`, `/admin/dashboard`, `/admin/rooms/view`, `/admin/rooms/add`, `/admin/rooms/edit/:id`, `/admin/bookings`, `/admin/bookings/calendar`.

With no Apps Script URL configured, bookings and admin changes are temporary previews and no real reservation or email is sent. Preview data is cleared on reload.

The complete Apps Script service is in `apps-script/`. Follow [APPS_SCRIPT_SETUP.md](APPS_SCRIPT_SETUP.md) to create the private Sheet, deploy both script files, generate administrator credentials, and connect `.env.local`. A configured URL must point to the real service, not the earlier connection-test script.

See [MIGRATION.md](MIGRATION.md) for the folder structure, image configuration, Google Apps Script contract, security scope, and hosting requirements.

Administrators can update nightly prices and enable/disable booking availability under **View Rooms**. These settings persist in Google Sheets and load into public room lists and the booking form. Existing deployments must follow the **Upgrade an existing deployment** section in [APPS_SCRIPT_SETUP.md](APPS_SCRIPT_SETUP.md) before using these controls.
