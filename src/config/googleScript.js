// Add the deployed Google Apps Script web-app URL when it is ready.
// Until then the frontend-only preview keeps edits in memory until reload.
export const GOOGLE_SCRIPT_URL = (import.meta.env.VITE_GOOGLE_SCRIPT_URL || "").trim();

export const googleScriptEnabled = Boolean(GOOGLE_SCRIPT_URL);
