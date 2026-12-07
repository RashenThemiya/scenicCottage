// In-memory substitutes for Google services. No live deployment is contacted.
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';

export function createAppsScriptHarness({ bufferHeaders = false } = {}) {
  const pendingHeaders = [];
  const rows = [];
  const properties = new Map();
  const cached = new Map();
  const messages = [];
  const logs = [];
  let locked = false;
  let mailFails = false;
  const makeSheet = (rows) => ({
    getLastRow: () => rows.length,
    setFrozenRows: () => {},
    appendRow: row => { assert.ok(locked, 'Booking writes must hold the script lock'); rows.push([...row]); },
    getRange: (row, column, height = 1, width = 1) => ({
      getValues: () => Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => rows[row - 1 + y]?.[column - 1 + x] ?? '')),
      setValues: values => {
        const apply = () => values.forEach((line, y) => line.forEach((value, x) => {
        rows[row - 1 + y] ||= [];
        rows[row - 1 + y][column - 1 + x] = value;
        }));
        if (bufferHeaders && row === 1) pendingHeaders.push(apply);
        else apply();
      },
      setValue: value => { assert.ok(locked); rows[row - 1][column - 1] = value; },
    }),
  });
  const roomRows = [];
  const sheets = new Map([['Bookings', makeSheet(rows)]]);
  const spreadsheet = { getId: () => 'private-test-sheet-id', setSpreadsheetTimeZone: () => {}, getSheetByName: name => sheets.get(name) || null, insertSheet: name => { const sheet = makeSheet(name === 'RoomSettings' ? roomRows : []); sheets.set(name, sheet); return sheet; } };
  const context = vm.createContext({
    console: { log: message => logs.push(message), error: () => {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: key => properties.get(key) ?? null, setProperty: (key, value) => properties.set(key, String(value)) }) },
    CacheService: { getScriptCache: () => ({
      get: key => { const entry = cached.get(key); return entry?.expires > Date.now() ? entry.value : null; },
      put: (key, value, seconds) => cached.set(key, { value, expires: Date.now() + seconds * 1000 }),
      remove: key => cached.delete(key),
    }) },
    LockService: { getScriptLock: () => ({ tryLock: () => { assert.equal(locked, false); locked = true; return true; }, releaseLock: () => { locked = false; } }) },
    SpreadsheetApp: { getActiveSpreadsheet: () => spreadsheet, openById: id => { assert.equal(id, 'private-test-sheet-id'); return spreadsheet; }, flush: () => { pendingHeaders.splice(0).forEach(apply => apply()); } },
    Utilities: {
      getUuid: () => crypto.randomUUID(),
      DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      computeDigest: (algorithm, value) => [...crypto.createHash(algorithm).update(value).digest()],
      computeHmacSha256Signature: (value, secret) => [...crypto.createHmac('sha256', secret).update(value).digest()],
      formatDate: date => new Date(date.getTime() + 330 * 60000).toISOString().slice(0, 10),
    },
    ContentService: { MimeType: { JSON: 'application/json' }, createTextOutput: text => ({ text, setMimeType() { return this; } }) },
    MailApp: { getRemainingDailyQuota: () => 100, sendEmail: message => { if (mailFails) throw new Error('Test quota failure'); messages.push(message); } },
  });
  vm.runInContext(fs.readFileSync('apps-script/Rooms.js', 'utf8'), context);
  vm.runInContext(fs.readFileSync('apps-script/Code.js', 'utf8'), context);
  context.setupScenicCottage();
  const credentials = () => ({ username: properties.get('ADMIN_USERNAME'), password: logs.filter(line => line.startsWith('Password: ')).at(-1)?.slice(10) });
  const request = (action, method = 'GET', body, token, query = {}) => JSON.parse(context.doPost({ postData: { contents: JSON.stringify({ action, method, body, token, query }) } }).text);
  return { context, request, credentials, properties, cached, rows, roomRows, messages, failMail: () => { mailFails = true; } };
}
