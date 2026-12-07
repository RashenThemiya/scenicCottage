import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createAppsScriptHarness } from './apps-script-harness.js';
import { roomCatalog } from '../src/data/rooms.js';

const service = createAppsScriptHarness();
const bufferedSetup = createAppsScriptHarness({ bufferHeaders: true });
assert.equal(bufferedSetup.request('rooms').data.rooms.length, roomCatalog.length, 'Setup must flush pending headers before validation');
bufferedSetup.context.setupScenicCottage();
assert.equal(bufferedSetup.roomRows.length, roomCatalog.length + 1, 'Repeated setup must preserve settings without duplicates');
const { request } = service;
assert.deepEqual(JSON.parse(JSON.stringify(service.context.ROOM_CATALOG)), roomCatalog.map(({ id, name, cost }) => ({ id, name, cost })), 'Run npm run apps-script:export after changing room IDs, names, or rates');
const health = JSON.parse(service.context.doGet().text);
assert.equal(health.data.ready, true);
assert.ok(!JSON.stringify(health).includes('private-test-sheet-id'));
assert.equal(request('bookings').status, 401);
assert.equal(request('bookings', 'DELETE', null, null, { id: 'unknown' }).status, 401);
assert.equal(request('bookings', 'PATCH', { id: 'unknown', status: 'CONFIRMED' }).status, 401);
assert.equal(request('resetAdminAccess', 'POST').status, 404);
assert.equal(request('rooms', 'POST', {}).status, 404);
assert.equal(request('admins/login', 'POST', { username: 'admin', password: 'wrong' }).status, 401);
const login = request('admins/login', 'POST', service.credentials());
assert.equal(login.ok, true);
const token = login.data.token;
assert.equal(request('admins/session', 'GET', undefined, token).data.username, 'admin');

const input = {
  requestId: crypto.randomUUID(), roomId: 1,
  checkIn: '2035-10-20T14:00:00+05:30', checkOut: '2035-10-23T11:00:00+05:30',
  customerEmail: 'guest@example.com', customer: { name: '=PRIVATE_GUEST', contactNumber: '+94771234567', address: 'Sri Lanka', passportNumber: 'PRIVATE_ID_123' },
  quote: { total: 1 },
};
const first = request('bookings', 'POST', input);
assert.equal(first.ok, true);
assert.equal(first.data.booking.status, 'PENDING');
assert.equal(first.data.booking.quote.total, Math.round(roomCatalog[0].cost * 3 * 105) / 100, 'Server must calculate rates, not trust the client quote');
assert.equal(service.rows.length, 2);
assert.ok(service.rows[1][6].startsWith("'="), 'User content must not execute as a spreadsheet formula');
assert.ok(service.rows[1][8].startsWith("'+"));
assert.ok(!JSON.stringify(first).includes('PRIVATE_ID_123'));
const replay = request('bookings', 'POST', input);
assert.equal(replay.data.replayed, true);
assert.equal(replay.data.booking.id, first.data.booking.id);
assert.equal(service.rows.length, 2);
assert.equal(request('bookings', 'POST', { ...input, customerEmail: 'different@example.com' }).status, 409);
assert.equal(request('bookings', 'POST', { ...input, requestId: crypto.randomUUID() }).status, 409);
assert.equal(request('bookings', 'POST', { ...input, requestId: crypto.randomUUID(), checkOut: '2035-10-19T11:00:00+05:30' }).status, 400);
assert.equal(request('bookings', 'POST', { ...input, requestId: crypto.randomUUID(), website: 'spam' }).status, 400);
assert.equal(request('bookings', 'POST', { ...input, requestId: crypto.randomUUID(), roomId: 99999 }).status, 400);
assert.equal(request('bookings', 'POST', { ...input, requestId: crypto.randomUUID(), customerEmail: 'invalid' }).status, 400);
assert.equal(request('bookings', 'POST', { ...input, requestId: crypto.randomUUID(), quotedNightlyRate: 1 }).status, 409);
assert.equal(request('bookings', 'POST', { ...input, requestId: crypto.randomUUID(), checkIn: '2035-02-30T14:00:00+05:30' }).status, 400);

const availability = request('bookings/available', 'GET', null, null, { roomId: 1 });
assert.deepEqual(availability.data.bookedSlots, [{ checkIn: '2035-10-20', checkOut: '2035-10-23' }]);
for (const result of [request('bookings/all'), availability]) {
  const text = JSON.stringify(result);
  for (const privateValue of ['guest@example.com', 'PRIVATE_GUEST', 'PRIVATE_ID_123', '+94771234567']) assert.ok(!text.includes(privateValue));
}
const adminList = request('bookings', 'GET', null, token).data.bookings;
assert.equal(adminList[0].customerEmail, input.customerEmail);
assert.equal(adminList[0].customer.passportNumber, 'PRIVATE_ID_123');
assert.equal(adminList[0]._row, undefined);
assert.equal(adminList[0].fingerprint, undefined);
assert.equal(request('bookings', 'PATCH', { status: 'CONFIRMED' }, token, { id: first.data.booking.id }).data.booking.status, 'CONFIRMED');

service.properties.set('ADMIN_EMAIL', 'owner@example.com');
service.properties.set('EMAIL_CUSTOMER', 'true');
const next = request('bookings', 'POST', { ...input, requestId: crypto.randomUUID(), checkIn: '2035-10-23T14:00:00+05:30', checkOut: '2035-10-24T11:00:00+05:30' });
assert.equal(next.ok, true, 'Checkout day is available for a new arrival');
assert.equal(service.messages.length, 2);
assert.ok(service.messages[1].body.includes('not a confirmed reservation'));
assert.ok(!service.messages[1].body.includes('PRIVATE_ID_123'));
assert.equal(service.rows[2][10], 'SENT');
service.failMail();
const mailFailure = request('bookings', 'POST', { ...input, roomId: 2, requestId: crypto.randomUUID() });
assert.equal(mailFailure.ok, true, 'Email failure must not undo or duplicate a saved booking');
assert.equal(service.rows[3][10], 'FAILED');
assert.equal(request('bookings', 'DELETE', null, token, { id: first.data.booking.id }).ok, true);
assert.equal(service.rows[1][2], 'CANCELLED', 'Cancellation preserves the audit record');
assert.equal(request('bookings', 'PATCH', { status: 'CONFIRMED' }, token, { id: first.data.booking.id }).status, 409);
assert.equal(request('bookings/available', 'GET', null, null, { roomId: 1 }).data.bookedSlots.length, 1);
assert.equal(request('rooms', 'PATCH', { id: 1, cost: 110.25, available: false }).status, 401);
for (const cost of [-1, 12.345]) assert.equal(request('rooms', 'PATCH', { id: 1, cost, available: true }, token).status, 400);
assert.equal(request('rooms', 'PATCH', { id: 1, cost: 110.25, available: 'true' }, token).status, 400);
assert.equal(request('rooms', 'PATCH', { id: 1, cost: 110.25, available: true, name: 'Changed' }, token).status, 400);
assert.equal(request('rooms', 'PATCH', { id: 1, cost: 110.25, available: false }, token).ok, true);
service.context.setupScenicCottage();
const setting = request('rooms').data.rooms.find(room => room.id === 1);
assert.equal(setting.cost, 110.25, 'Setup must preserve administrator prices');
assert.equal(setting.available, false);
assert.equal(request('bookings/available', 'GET', null, null, { roomId: 1 }).data.available, false);
const fresh = { ...input, requestId: crypto.randomUUID(), customerEmail: 'fresh@example.com', checkIn: '2035-11-01T14:00:00+05:30', checkOut: '2035-11-02T11:00:00+05:30' };
assert.equal(request('bookings', 'POST', fresh).status, 409, 'Disabled rooms cannot be booked');
assert.equal(request('rooms', 'PATCH', { id: 1, cost: 110.25, available: true }, token).ok, true);
assert.equal(request('bookings', 'POST', { ...fresh, quotedNightlyRate: 72 }).status, 409);
assert.equal(request('bookings', 'POST', { ...fresh, quotedNightlyRate: 110.25 }).ok, true);
assert.equal(JSON.parse(service.rows[1][12]).quote.total, first.data.booking.quote.total);
console.log('Passed: protected room settings, validation, persistent setup, availability toggles, stale-price rejection, and preserved historical quotes.');
service.properties.set('MAX_DAILY_BOOKINGS', '1');
assert.equal(request('bookings', 'POST', { ...input, requestId: crypto.randomUUID(), roomId: 3, customerEmail: 'other@example.com' }).status, 429);
assert.equal(request('admins/logout', 'POST', null, token).ok, true);
assert.equal(request('bookings', 'GET', null, token).status, 401);
const session2 = request('admins/login', 'POST', service.credentials()).data.token;
service.context.resetAdminAccess();
assert.equal(request('bookings', 'GET', null, session2).status, 401);
for (let i = 0; i < 8; i++) assert.equal(request('admins/login', 'POST', { username: 'admin', password: 'wrong' }).status, 401);
assert.equal(request('admins/login', 'POST', service.credentials()).status, 429);
console.log('Passed: Apps Script setup, protected admin operations, sessions/logout/reset/throttling, private availability, authoritative rates, locked writes, idempotency, date validation, overlap/turnover, cancellation audit, mail failure handling, and daily limits. No Google account was contacted.');
