/* Paste into Code.gs in the spreadsheet's Apps Script project.
 * Also paste the generated Rooms.js into a second script file named Rooms.
 * No credentials belong in this file or the Vite environment.
 */
var SC_SERVICE = 'scenic-cottage';
var SC_HEADERS = ['ID', 'CreatedAt', 'Status', 'Room', 'CheckIn', 'CheckOut', 'Guest', 'Email', 'Phone', 'QuotedTotalUSD', 'Notification', 'RequestID', 'DataJSON'];
var SC_ZONE = 'Asia/Colombo';
var SC_SESSION_SECONDS = 3600;
var SC_ROOM_HEADERS = ['RoomID', 'PriceUSD', 'Available', 'UpdatedAt'];

function setupScenicCottage() {
  var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error('Open the booking spreadsheet, then Extensions > Apps Script, and run setup here.');
  if (typeof ROOM_CATALOG === 'undefined' || !ROOM_CATALOG.length) throw new Error('Add the generated Rooms.js code first.');
  var props = PropertiesService.getScriptProperties();
  props.setProperty('SPREADSHEET_ID', spreadsheet.getId());
  if (!props.getProperty('MAX_DAILY_BOOKINGS')) props.setProperty('MAX_DAILY_BOOKINGS', '50');
  if (!props.getProperty('ADMIN_USERNAME')) props.setProperty('ADMIN_USERNAME', 'admin');
  spreadsheet.setSpreadsheetTimeZone(SC_ZONE);
  var sheet = spreadsheet.getSheetByName('Bookings') || spreadsheet.insertSheet('Bookings');
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, SC_HEADERS.length).setValues([SC_HEADERS]);
    sheet.setFrozenRows(1);
  }
  SpreadsheetApp.flush();
  scSheet_();
  scLocked_(function () {
    var settings = spreadsheet.getSheetByName('RoomSettings') || spreadsheet.insertSheet('RoomSettings');
    if (settings.getLastRow() === 0) {
      settings.getRange(1, 1, 1, SC_ROOM_HEADERS.length).setValues([SC_ROOM_HEADERS]);
      settings.setFrozenRows(1);
    }
    // Commit new sheet/header writes before validating or reopening the sheet.
    SpreadsheetApp.flush();
    var existing = scRoomSettings_(spreadsheet);
    ROOM_CATALOG.forEach(function (room) {
      if (!existing.some(function (item) { return item.id === room.id; })) settings.appendRow([room.id, room.cost, true, new Date().toISOString()]);
    });
    SpreadsheetApp.flush();
  });
  if (!props.getProperty('AUTH_SECRET')) resetAdminAccess();
  else console.log('Setup complete. Existing bookings and administrator credentials were preserved.');
}

// Owner-only editor function. It is never exposed by doPost.
// Regenerates a high-entropy password and invalidates every existing session.
function resetAdminAccess() {
  var props = PropertiesService.getScriptProperties();
  var password = scRandom_();
  var secret = scRandom_();
  props.setProperty('AUTH_SECRET', secret);
  props.setProperty('ADMIN_USERNAME', props.getProperty('ADMIN_USERNAME') || 'admin');
  props.setProperty('ADMIN_PASSWORD_HASH', scHmac_(password, secret));
  props.setProperty('AUTH_VERSION', scRandom_());
  CacheService.getScriptCache().remove('login-attempts');
  console.log('Save these credentials in a password manager. They are shown only to script editors.');
  console.log('Username: ' + props.getProperty('ADMIN_USERNAME'));
  console.log('Password: ' + password);
}

function doGet() {
  var props = PropertiesService.getScriptProperties();
  return scOutput_({ ready: Boolean(props.getProperty('SPREADSHEET_ID') && props.getProperty('AUTH_SECRET') && typeof ROOM_CATALOG !== 'undefined'), message: 'Scenic Cottage booking service' }, 200);
}

function doPost(event) {
  try {
    if (!event || !event.postData || typeof event.postData.contents !== 'string' || event.postData.contents.length > 16000) scFail_(400, 'Invalid request.');
    var request;
    try { request = JSON.parse(event.postData.contents); } catch (error) { scFail_(400, 'Invalid JSON request.'); }
    if (!request || typeof request !== 'object' || Array.isArray(request)) scFail_(400, 'Invalid request.');
    var props = PropertiesService.getScriptProperties();
    if (!props.getProperty('SPREADSHEET_ID') || !props.getProperty('AUTH_SECRET') || typeof ROOM_CATALOG === 'undefined') scFail_(503, 'Run setupScenicCottage in the Apps Script editor first.');
    var action = String(request.action || '');
    var method = String(request.method || 'GET').toUpperCase();
    var body = request.body || {};
    var query = request.query || {};
    var result;
    if (action === 'admins/login' && method === 'POST') result = scLogin_(body);
    else if (action === 'admins/session' && method === 'GET') result = scRequireAdmin_(request.token);
    else if (action === 'admins/logout' && method === 'POST') {
      scRequireAdmin_(request.token);
      CacheService.getScriptCache().remove('session:' + scHash_(request.token));
      result = { message: 'Signed out.' };
    } else if (action === 'rooms' && method === 'GET') {
      result = { rooms: scRoomSettings_().filter(function (room) { return ROOM_CATALOG.some(function (item) { return item.id === room.id; }); }).map(function (room) { return { id: room.id, cost: room.cost, available: room.available, updatedAt: room.updatedAt }; }) };
    } else if (action === 'rooms' && method === 'PATCH') {
      scRequireAdmin_(request.token);
      result = scUpdateRoom_(body);
    } else if (action === 'bookings/available' && method === 'GET') {
      var room = scRoom_(query.roomId);
      result = { available: room.available, bookedSlots: scActive_(scRecords_()).filter(function (booking) { return booking.roomId === room.id; }).map(scSlot_) };
    } else if (action === 'bookings/all' && method === 'GET') {
      var grouped = {};
      scActive_(scRecords_()).forEach(function (booking) {
        (grouped[booking.roomId] || (grouped[booking.roomId] = [])).push(scSlot_(booking));
      });
      result = { bookingsByRoom: grouped };
    } else if (action === 'bookings' && method === 'POST') result = scCreateBooking_(body);
    else if (action === 'bookings' && method === 'GET') {
      scRequireAdmin_(request.token);
      result = { bookings: scActive_(scRecords_()).map(scAdminRecord_).reverse() };
    } else if (action === 'bookings' && (method === 'PATCH' || method === 'DELETE')) {
      scRequireAdmin_(request.token);
      result = scUpdateBooking_(query.id || body.id, method === 'DELETE' ? 'CANCELLED' : body.status);
    } else scFail_(404, 'Unknown operation. Room content is managed in the website data files.');
    return scOutput_(result, 200);
  } catch (error) {
    // Never return stack traces, credentials, or spreadsheet contents on failure.
    if (!error.scStatus) console.error('Scenic Cottage operation failed. Check spreadsheet headers and project settings.');
    return scOutput_({ error: error.scStatus ? error.message : 'Service unavailable. Please contact the property or try again later.' }, error.scStatus || 503);
  }
}

function scOutput_(data, status) {
  return ContentService.createTextOutput(JSON.stringify({ service: SC_SERVICE, apiVersion: 1, ok: status < 400, status: status, data: status < 400 ? data : undefined, error: status >= 400 ? data.error : undefined })).setMimeType(ContentService.MimeType.JSON);
}
function scFail_(status, message) { var error = new Error(message); error.scStatus = status; throw error; }
function scRandom_() { return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''); }
function scHex_(bytes) { return bytes.map(function (byte) { return ('0' + ((byte + 256) % 256).toString(16)).slice(-2); }).join(''); }
function scHash_(value) { return scHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(value), Utilities.Charset.UTF_8)); }
function scHmac_(value, secret) { return scHex_(Utilities.computeHmacSha256Signature(String(value), secret, Utilities.Charset.UTF_8)); }
function scEqual_(left, right) {
  left = String(left || ''); right = String(right || '');
  var difference = left.length ^ right.length;
  for (var i = 0; i < Math.max(left.length, right.length); i++) difference |= (left.charCodeAt(i) || 0) ^ (right.charCodeAt(i) || 0);
  return difference === 0;
}
function scText_(value, max, required) {
  if (typeof value !== 'string' || value.length > max || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(value)) scFail_(400, 'Invalid text field.');
  var text = value.trim();
  if (required && !text) scFail_(400, 'Please complete all required fields.');
  return text;
}
function scCell_(value) { return /^[=+\-@\t\r]/.test(String(value)) ? "'" + value : value; }
function scDay_(date) { return Utilities.formatDate(new Date(date), SC_ZONE, 'yyyy-MM-dd'); }
function scRoom_(id) {
  var room = ROOM_CATALOG.find(function (item) { return item.id === Number(id); });
  if (!room) scFail_(400, 'Please select a valid room.');
  var setting = scRoomSettings_().find(function (item) { return item.id === room.id; });
  if (!setting) scFail_(503, 'Run setupScenicCottage to add the room settings.');
  return Object.assign({}, room, { cost: setting.cost, available: setting.available });
}
function scRoomSettings_(spreadsheet) {
  var sheet = (spreadsheet || SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'))).getSheetByName('RoomSettings');
  if (!sheet || !sheet.getLastRow() || JSON.stringify(sheet.getRange(1, 1, 1, SC_ROOM_HEADERS.length).getValues()[0]) !== JSON.stringify(SC_ROOM_HEADERS)) scFail_(503, 'Run setupScenicCottage to create the RoomSettings tab.');
  if (sheet.getLastRow() < 2) return [];
  var seen = {};
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).getValues().map(function (row, index) {
    var id = Number(row[0]);
    var cost = Number(row[1]);
    if (!Number.isSafeInteger(id) || seen[id] || !Number.isFinite(cost) || cost <= 0 || cost > 100000 || typeof row[2] !== 'boolean') scFail_(503, 'Invalid RoomSettings row. Ask the administrator to inspect it.');
    seen[id] = true;
    return { id: id, cost: cost, available: row[2], updatedAt: String(row[3]), _row: index + 2 };
  });
}
function scUpdateRoom_(body) {
  if (Object.keys(body).some(function (key) { return ['id', 'cost', 'available'].indexOf(key) === -1; })) scFail_(400, 'Only room price and availability can be changed here.');
  if (typeof body.cost !== 'number' || !Number.isFinite(body.cost) || body.cost <= 0 || body.cost > 100000 || Math.abs(body.cost * 100 - Math.round(body.cost * 100)) > 0.000001 || typeof body.available !== 'boolean') scFail_(400, 'Enter a positive price with at most two decimal places and a valid availability setting.');
  return scLocked_(function () {
    var room = scRoom_(body.id);
    var setting = scRoomSettings_().find(function (item) { return item.id === room.id; });
    var updatedAt = new Date().toISOString();
    SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID')).getSheetByName('RoomSettings').getRange(setting._row, 2, 1, 3).setValues([[body.cost, body.available, updatedAt]]);
    SpreadsheetApp.flush();
    return { room: { id: room.id, cost: body.cost, available: body.available, updatedAt: updatedAt }, message: 'Room settings saved.' };
  });
}
function scLocked_(callback) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) scFail_(503, 'The booking service is busy. Please try again.');
  try { return callback(); } finally { lock.releaseLock(); }
}
function scSheet_() {
  var id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  var sheet = SpreadsheetApp.openById(id).getSheetByName('Bookings');
  if (!sheet || sheet.getLastRow() === 0 || JSON.stringify(sheet.getRange(1, 1, 1, SC_HEADERS.length).getValues()[0]) !== JSON.stringify(SC_HEADERS)) scFail_(503, 'Bookings sheet headers do not match. Restore the documented headers or contact the administrator.');
  return sheet;
}
function scRecords_() {
  var sheet = scSheet_();
  if (sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, SC_HEADERS.length).getValues().map(function (row, index) {
    var booking;
    try { booking = JSON.parse(row[12]); } catch (error) { scFail_(503, 'A booking row is invalid. Ask the administrator to inspect the spreadsheet.'); }
    booking.status = String(row[2]);
    if (['PENDING', 'CONFIRMED', 'CANCELLED'].indexOf(booking.status) === -1) scFail_(503, 'A booking status is invalid. Ask the administrator to inspect the spreadsheet.');
    booking.notification = String(row[10] || 'NOT_REQUESTED');
    booking._row = index + 2;
    return booking;
  });
}
function scActive_(bookings) { return bookings.filter(function (booking) { return booking.status !== 'CANCELLED'; }); }
function scSlot_(booking) { return { checkIn: scDay_(booking.checkIn), checkOut: scDay_(booking.checkOut) }; }
function scPublicRecord_(booking) { return { id: booking.id, roomId: booking.roomId, checkIn: booking.checkIn, checkOut: booking.checkOut, status: booking.status, quote: booking.quote }; }
function scAdminRecord_(booking) { var result = Object.assign({}, booking); delete result._row; delete result.fingerprint; delete result.requestId; return result; }

function scLogin_(body) {
  return scLocked_(function () {
    var cache = CacheService.getScriptCache();
    var attempts = JSON.parse(cache.get('login-attempts') || '{"count":0,"until":0}');
    var now = Date.now();
    if (attempts.until <= now) attempts = { count: 0, until: now + 600000 };
    if (attempts.count >= 8) scFail_(429, 'Too many sign-in attempts. Please wait 10 minutes.');
    var username = typeof body.username === 'string' && body.username.length <= 100 ? body.username.trim() : '';
    var password = typeof body.password === 'string' && body.password.length <= 200 ? body.password : '';
    var props = PropertiesService.getScriptProperties();
    var valid = scEqual_(scHmac_(password, props.getProperty('AUTH_SECRET')), props.getProperty('ADMIN_PASSWORD_HASH')) && scEqual_(username, props.getProperty('ADMIN_USERNAME'));
    if (!valid) {
      attempts.count++;
      cache.put('login-attempts', JSON.stringify(attempts), 600);
      scFail_(401, 'Invalid username or password.');
    }
    cache.remove('login-attempts');
    var token = scRandom_();
    var expiresAt = now + SC_SESSION_SECONDS * 1000;
    cache.put('session:' + scHash_(token), JSON.stringify({ username: username, expiresAt: expiresAt, version: props.getProperty('AUTH_VERSION') }), SC_SESSION_SECONDS);
    return { token: token, expiresAt: expiresAt, username: username };
  });
}
function scRequireAdmin_(token) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token)) scFail_(401, 'Please sign in to the administrator dashboard.');
  var session = JSON.parse(CacheService.getScriptCache().get('session:' + scHash_(token)) || 'null');
  if (!session || session.expiresAt <= Date.now() || session.version !== PropertiesService.getScriptProperties().getProperty('AUTH_VERSION')) scFail_(401, 'Your session expired. Please sign in again.');
  return { username: session.username, expiresAt: session.expiresAt };
}

function scCreateBooking_(body) {
  if (body.website) scFail_(400, 'Unable to accept this booking request.');
  var requestId = scText_(body.requestId, 80, true);
  if (!/^[a-f0-9-]{16,80}$/i.test(requestId)) scFail_(400, 'Invalid booking request identifier.');
  var room = scRoom_(body.roomId);
  var customer = body.customer || {};
  var email = scText_(body.customerEmail, 254, true).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) scFail_(400, 'Please enter a valid email address.');
  var name = scText_(customer.name, 120, true);
  var phone = scText_(customer.contactNumber, 40, true);
  if (!/^\+?[\d ()-]{7,40}$/.test(phone)) scFail_(400, 'Please enter a valid contact number.');
  var country = scText_(customer.address, 120, true);
  var passport = scText_(customer.passportNumber || '', 60, false);
  var nic = scText_(customer.nicNumber || '', 60, false);
  var inputIn = scText_(body.checkIn, 40, true);
  var inputOut = scText_(body.checkOut, 40, true);
  var format = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|\+05:30)$/;
  if (!format.test(inputIn) || !format.test(inputOut) || !isFinite(Date.parse(inputIn)) || !isFinite(Date.parse(inputOut))) scFail_(400, 'Invalid check-in or check-out date.');
  var checkIn = new Date(inputIn).toISOString();
  var checkOut = new Date(inputOut).toISOString();
  if ((inputIn.endsWith('Z') ? checkIn.slice(0, 10) : scDay_(checkIn)) !== inputIn.slice(0, 10) || (inputOut.endsWith('Z') ? checkOut.slice(0, 10) : scDay_(checkOut)) !== inputOut.slice(0, 10)) scFail_(400, 'Invalid calendar date.');
  if (body.quotedNightlyRate !== undefined && Number(body.quotedNightlyRate) !== Number(room.cost)) scFail_(409, 'Room rates changed. Refresh the website or contact the property before booking.');
  var startDay = scDay_(checkIn);
  var endDay = scDay_(checkOut);
  if (startDay < scDay_(new Date()) || new Date(checkIn) < new Date()) scFail_(400, 'Check-in cannot be in the past.');
  var nights = Math.round((Date.parse(endDay) - Date.parse(startDay)) / 86400000);
  if (nights < 1 || nights > 60 || checkOut <= checkIn) scFail_(400, 'Choose a stay of 1 to 60 nights, with check-out after check-in.');
  var details = body.otherDetails || {};
  var otherDetails = { vehicleSupport: details.vehicleSupport === 'YES' ? 'YES' : 'NO', meal: details.meal === 'YES' ? 'YES' : 'NO', guide: details.guide === 'YES' ? 'YES' : 'NO' };
  var quote = { currency: 'USD', nights: nights, nightlyRate: Number(room.cost), roomTotal: Number(room.cost) * nights, serviceCharge: Math.round(Number(room.cost) * nights * 5) / 100 };
  quote.total = Math.round((quote.roomTotal + quote.serviceCharge) * 100) / 100;
  var fingerprint = scHash_(JSON.stringify([room.id, checkIn, checkOut, email, name, phone, country, passport, nic, otherDetails]));
  var created = scLocked_(function () {
    var records = scRecords_();
    var duplicate = records.find(function (booking) { return booking.requestId === requestId; });
    if (duplicate) {
      if (duplicate.fingerprint !== fingerprint) scFail_(409, 'This request was already used. Reload the form for a different booking.');
      return { booking: duplicate, replayed: true };
    }
    var currentRoom = scRoom_(room.id);
    if (!currentRoom.available) scFail_(409, 'This room is currently unavailable. Please choose another room.');
    if (currentRoom.cost !== room.cost) scFail_(409, 'The room price changed. Refresh the website before booking.');
    var dailyLimit = Number(PropertiesService.getScriptProperties().getProperty('MAX_DAILY_BOOKINGS') || 50);
    if (records.filter(function (booking) { return scDay_(booking.createdAt) === scDay_(new Date()); }).length >= dailyLimit) scFail_(429, 'Online requests are temporarily full. Please contact the property directly.');
    var emailKey = 'booking-rate:' + scHash_(email);
    var cache = CacheService.getScriptCache();
    var count = Number(cache.get(emailKey) || 0);
    if (count >= 3) scFail_(429, 'Too many requests for this email. Please contact the property directly.');
    if (scActive_(records).some(function (booking) { return booking.roomId === room.id && startDay < scDay_(booking.checkOut) && endDay > scDay_(booking.checkIn); })) scFail_(409, 'This room was just reserved for these dates. Please select different dates or another room.');
    var booking = { id: Utilities.getUuid(), createdAt: new Date().toISOString(), status: 'PENDING', roomId: room.id, room: { id: room.id, name: room.name }, checkIn: checkIn, checkOut: checkOut, customer: { name: name, contactNumber: phone, address: country, passportNumber: passport, nicNumber: nic }, customerEmail: email, otherDetails: otherDetails, quote: quote, notification: 'PENDING', requestId: requestId, fingerprint: fingerprint };
    var sheet = scSheet_();
    sheet.appendRow([booking.id, booking.createdAt, booking.status, room.name, checkIn, checkOut, scCell_(name), scCell_(email), scCell_(phone), quote.total, booking.notification, requestId, JSON.stringify(booking)]);
    SpreadsheetApp.flush();
    cache.put(emailKey, String(count + 1), 3600);
    return { booking: booking, replayed: false };
  });
  if (!created.replayed) {
    var notification = scNotify_(created.booking);
    scLocked_(function () {
      var booking = scRecords_().find(function (item) { return item.id === created.booking.id; });
      if (booking) scSheet_().getRange(booking._row, 11).setValue(notification);
      SpreadsheetApp.flush();
    });
  }
  return { booking: scPublicRecord_(created.booking), replayed: created.replayed, message: 'Booking request received. The property will confirm your reservation.' };
}

function scUpdateBooking_(id, status) {
  if (['CONFIRMED', 'CANCELLED'].indexOf(status) === -1) scFail_(400, 'Choose CONFIRMED or CANCELLED.');
  return scLocked_(function () {
    var booking = scRecords_().find(function (item) { return item.id === String(id); });
    if (!booking) scFail_(404, 'Booking not found.');
    if (booking.status === 'CANCELLED' && status !== 'CANCELLED') scFail_(409, 'A cancelled booking cannot be confirmed. Create a new reservation instead.');
    scSheet_().getRange(booking._row, 3).setValue(status);
    SpreadsheetApp.flush();
    booking.status = status;
    return { booking: scAdminRecord_(booking), message: status === 'CANCELLED' ? 'Booking cancelled. The dates are available again.' : 'Booking confirmed.' };
  });
}

function scNotify_(booking) {
  var props = PropertiesService.getScriptProperties();
  var owner = (props.getProperty('ADMIN_EMAIL') || '').trim();
  var customerEnabled = props.getProperty('EMAIL_CUSTOMER') === 'true';
  if (!owner && !customerEnabled) return 'NOT_REQUESTED';
  var recipients = owner ? [{ email: owner, owner: true }] : [];
  if (customerEnabled) recipients.push({ email: booking.customerEmail, owner: false });
  var sent = 0;
  try {
    for (var i = 0; i < recipients.length; i++) {
      if (MailApp.getRemainingDailyQuota() < 1) break;
      var recipient = recipients[i];
      var text = 'Scenic Cottage booking request\nReference: ' + booking.id + '\nRoom: ' + booking.room.name + '\nCheck-in: ' + scDay_(booking.checkIn) + '\nCheck-out: ' + scDay_(booking.checkOut) + '\nQuoted total: USD ' + booking.quote.total.toFixed(2) + '\nStatus: PENDING. This is a request, not a confirmed reservation.\n';
      if (recipient.owner) text += 'Guest: ' + booking.customer.name + '\nEmail: ' + booking.customerEmail + '\nPhone: ' + booking.customer.contactNumber;
      MailApp.sendEmail({ to: recipient.email, subject: 'Scenic Cottage booking request ' + booking.id, body: text, name: 'Scenic Cottage' });
      sent++;
    }
  } catch (error) { return sent ? 'PARTIAL' : 'FAILED'; }
  return sent === recipients.length ? 'SENT' : (sent ? 'PARTIAL' : 'QUOTA_EXCEEDED');
}
