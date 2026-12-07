const key = 'scenic-admin-session';
export const sessionEvent = 'scenic-admin-session-changed';

export function getAdminSession() {
  try {
    const session = JSON.parse(window.sessionStorage.getItem(key) || 'null');
    return session?.token && session.expiresAt > Date.now() ? session : null;
  } catch { return null; }
}
export function setAdminSession(session) {
  window.sessionStorage.setItem(key, JSON.stringify(session));
  window.dispatchEvent(new Event(sessionEvent));
}
export function clearAdminSession() {
  try { window.sessionStorage.removeItem(key); } catch { /* Storage may be disabled. */ }
  window.dispatchEvent(new Event(sessionEvent));
}
