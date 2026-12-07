import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';
import { getBookingNavigationState, getBookingReturnTo } from '../src/lib/bookingNavigation.js';
import { createAppsScriptHarness } from './apps-script-harness.js';

const roomsLocation = { pathname: '/rooms', search: '?checkIn=2035-10-20', hash: '#room-1', state: null };
const bookingState = getBookingNavigationState('/booking?roomId=1', roomsLocation, { source: 'room-card' });
assert.equal(getBookingReturnTo(bookingState), '/rooms?checkIn=2035-10-20#room-1');
assert.equal(bookingState.source, 'room-card');
assert.deepEqual(getBookingNavigationState('/rooms', roomsLocation, { untouched: true }), { untouched: true });
assert.equal(getBookingReturnTo(getBookingNavigationState('/booking', { pathname: '/booking', state: bookingState })), '/rooms?checkIn=2035-10-20#room-1');
for (const value of [undefined, '/booking', '/booking?roomId=1', '//example.com', '/\\example.com', 'https://example.com']) {
  assert.equal(getBookingReturnTo({ bookingReturnTo: value }), '/');
}
console.log('Passed: booking origin tracking, preserved query/hash, repeated booking navigation, and direct-link fallback.');

const walk = directory => fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
  const file = path.join(directory, entry.name);
  return entry.isDirectory() ? walk(file) : [file];
});
const sourceFiles = walk('src');
assert.equal(sourceFiles.filter(file => /\.tsx?$/.test(file)).length, 0, 'Application source must be JS/JSX');
for (const file of sourceFiles.filter(file => /\.jsx?$/.test(file))) {
  const source = fs.readFileSync(file, 'utf8');
  assert.ok(!/from\s+['"](?:next(?:\/|['"])|@prisma\/client)/.test(source), `${file}: server dependency remains`);
  for (const match of source.matchAll(/['"](\/images\/[^'"\n]+)['"]/g)) {
    assert.ok(fs.existsSync(path.join('public', decodeURI(match[1]))), `${file}: missing image ${match[1]}`);
  }
}

globalThis.window = { location: { origin: 'http://localhost:5173' } };
// Tests must never send synthetic bookings to a configured live deployment.
const server = await createServer({ define: { 'import.meta.env.VITE_GOOGLE_SCRIPT_URL': '""' }, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true }, appType: 'custom' });
try {
  const { apiRequest } = await server.ssrLoadModule('/src/services/frontendApi.js');
  const rooms = await (await apiRequest('/api/rooms')).json();
  assert.ok(rooms.rooms.length > 0);
  const room = await (await apiRequest(`/api/rooms?id=${rooms.rooms[0].id}`)).json();
  assert.equal(room.room.id, rooms.rooms[0].id);
  assert.equal((await apiRequest('/api/rooms?id=999999')).status, 404);
  const options = { method: 'POST', body: JSON.stringify({ roomId: room.room.id, checkIn: '2035-10-20T14:00:00Z', checkOut: '2035-10-23T11:00:00Z', customer: { name: 'Preview guest' } }) };
  const reservation = await apiRequest('/api/bookings', options);
  assert.equal(reservation.status, 201);
  const booking = (await reservation.json()).booking;
  const all = await (await apiRequest('/api/bookings')).json();
  assert.equal(all.bookings[0].id, booking.id);
  assert.equal((await apiRequest('/api/bookings', options)).status, 409);
  const available = await (await apiRequest(`/api/bookings/available?roomId=${room.room.id}`)).json();
  assert.equal(available.bookedSlots[0].checkIn, '2035-10-20');
  assert.equal((await apiRequest('/api/bookings', { method: 'POST', body: JSON.stringify({ roomId: room.room.id, checkIn: '2035-10-23', checkOut: '2035-10-20' }) })).status, 400);
  await apiRequest(`/api/bookings?id=${booking.id}`, { method: 'DELETE' });
  assert.equal((await (await apiRequest('/api/bookings')).json()).bookings.length, 0);
  assert.equal((await apiRequest('/api/admins/login', { method: 'POST', body: '{}' })).status, 503);
  console.log('Passed: JS/JSX source, local images, room lookup, preview bookings, overlap protection, availability, invalid dates, deletion, and disabled administrator authentication.');
} finally {
  await server.close();
}

const connectedServer = await createServer({
  define: { 'import.meta.env.VITE_GOOGLE_SCRIPT_URL': '"https://example.invalid/connection-test/exec"' },
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true },
  appType: 'custom',
});
const originalFetch = globalThis.fetch;
globalThis.fetch = () => { throw new Error('Test network handler not installed'); };
try {
  const { apiRequest } = await connectedServer.ssrLoadModule('/src/services/frontendApi.js');
  const storage = new Map();
  window.sessionStorage = { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
  window.dispatchEvent = () => {};
  const remote = createAppsScriptHarness();
  const sent = [];
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'https://example.invalid/connection-test/exec');
    assert.equal(options.headers['Content-Type'], 'text/plain;charset=utf-8');
    assert.equal(options.credentials, 'omit');
    const request = JSON.parse(options.body);
    sent.push(request);
    return new Response(JSON.stringify(remote.request(request.action, request.method, request.body, request.token, request.query)), { headers: { 'Content-Type': 'application/json' } });
  };
  const { rooms } = await (await apiRequest('/api/rooms')).json();
  assert.ok(rooms.length > 0);
  assert.equal((await (await apiRequest(`/api/rooms?id=${rooms[0].id}`)).json()).room.id, rooms[0].id);
  sent.length = 0;
  assert.equal((await apiRequest('/api/bookings')).status, 401);
  assert.equal(sent.length, 0, 'Unauthenticated admin calls should be rejected locally too');
  const login = await apiRequest('/api/admins/login', { method: 'POST', body: JSON.stringify(remote.credentials()) });
  assert.equal(login.status, 200);
  assert.equal(storage.size, 1);
  assert.equal((await apiRequest('/api/admins/session')).status, 200);
  const liveBooking = { requestId: 'abc123abcdef1234', roomId: 1, checkIn: '2035-10-20T14:00:00+05:30', checkOut: '2035-10-23T11:00:00+05:30', customerEmail: 'test@example.com', customer: { name: 'Synthetic guest', contactNumber: '+94771234567', address: 'Sri Lanka' } };
  const saved = await apiRequest('/api/bookings', { method: 'POST', body: JSON.stringify(liveBooking) });
  assert.equal(saved.status, 200);
  assert.equal(sent.at(-1).token, undefined, 'Public booking submission must not transmit an administrator session');
  assert.equal((await (await apiRequest('/api/bookings')).json()).bookings.length, 1);
  assert.ok(sent.at(-1).token);
  assert.equal((await apiRequest('/api/rooms', { method: 'PATCH', body: JSON.stringify({ id: 1, cost: 110.25, available: false }) })).status, 200);
  assert.ok(!(await (await apiRequest('/api/rooms')).json()).rooms.some(room => room.id === 1));
  const disabled = (await (await apiRequest('/api/rooms?includeUnavailable=true')).json()).rooms.find(room => room.id === 1);
  assert.equal(disabled.cost, 110.25);
  assert.equal(disabled.available, false);
  assert.equal(disabled.name, rooms[0].name);
  remote.cached.clear();
  assert.equal((await apiRequest('/api/bookings')).status, 401);
  assert.equal(storage.size, 0, 'Expired server sessions must clear browser credentials');
  globalThis.fetch = async () => new Response(JSON.stringify({ ok: true, message: 'connection test' }));
  const placeholder = await apiRequest('/api/bookings', { method: 'POST', body: JSON.stringify(liveBooking) });
  assert.equal(placeholder.status, 503, 'The old connection-test script must never count as a saved booking');
  console.log('Passed: frontend-to-script protocol, administrator sessions, credential isolation, bookings, shared room prices/availability, local descriptions, and rejection of placeholder scripts. All requests used a local test double.');
} finally {
  globalThis.fetch = originalFetch;
  await connectedServer.close();
}
