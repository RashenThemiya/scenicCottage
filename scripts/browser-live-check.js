// Exercises live-mode UI against the real Apps Script code with Google-service
// substitutes. All script.google.com requests are intercepted before network I/O.
import assert from 'node:assert/strict';
import { createAppsScriptHarness } from './apps-script-harness.js';

const base = process.env.QA_BASE_URL || 'http://127.0.0.1:4183';
const debug = process.env.QA_DEBUGGER_URL || 'http://127.0.0.1:9228';
const deployment = createAppsScriptHarness();
const target = await (await fetch(`${debug}/json/new?about:blank`, { method: 'PUT' })).json();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
const pending = new Map();
const exceptions = [];
let serial = 0;
let requests = 0;
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++serial;
  pending.set(id, { resolve, reject });
  socket.send(JSON.stringify({ id, method, params }));
});
socket.onmessage = ({ data }) => {
  const message = JSON.parse(data);
  if (message.id) {
    const task = pending.get(message.id);
    if (task) { pending.delete(message.id); message.error ? task.reject(message.error) : task.resolve(message.result); }
  }
  if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  if (message.method === 'Fetch.requestPaused') {
    const { requestId, request } = message.params;
    let response;
    try {
      requests++;
      const input = JSON.parse(request.postData);
      response = deployment.request(input.action, input.method, input.body, input.token, input.query);
    } catch (error) {
      exceptions.push(error.message);
      response = { service: 'scenic-cottage', apiVersion: 1, ok: false, status: 503, error: 'Local test handler failed' };
    }
    send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }], body: Buffer.from(JSON.stringify(response)).toString('base64') }).catch(error => exceptions.push(error.message));
  }
};
async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
const wait = expression => evaluate(`new Promise((resolve, reject) => { const start = Date.now(); const timer = setInterval(() => { if (document.body && (${expression})) { clearInterval(timer); resolve(true); } else if (Date.now() - start > 30000) { clearInterval(timer); reject(new Error('Timed out: ' + ${JSON.stringify(expression)})); } }, 100); })`);
async function clickText(text) {
  await wait(`[...document.querySelectorAll('button')].some(button => button.textContent.trim().startsWith(${JSON.stringify(text)}) && !button.disabled)`);
  return evaluate(`[...document.querySelectorAll('button')].find(button => button.textContent.trim().startsWith(${JSON.stringify(text)})).click()`);
}
async function fill(selector, text) {
  await evaluate(`(() => { const input = document.querySelector(${JSON.stringify(selector)}); input.focus(); input.select?.(); })()`);
  await send('Input.insertText', { text });
}
async function navigate(path, text) {
  await send('Page.navigate', { url: base + path });
  await wait(`document.body.textContent.includes(${JSON.stringify(text)})`);
}
await send('Runtime.enable');
await send('Page.enable');
await send('Fetch.enable', { patterns: [{ urlPattern: 'https://script.google.com/*', requestStage: 'Request' }] });
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
try {
  await navigate('/admin/bookings', 'Admin Login');
  assert.equal(await evaluate(`location.pathname`), '/admin/login');
  assert.equal(await evaluate(`document.body.textContent.includes('Open dashboard preview')`), false);
  await fill('input[autocomplete="username"]', deployment.credentials().username);
  await fill('input[type="password"]', deployment.credentials().password);
  await clickText('Login');
  await wait(`location.pathname === '/admin/bookings' && document.body.textContent.includes('All Bookings')`);
  console.log('Passed: live administrator routes require a server-verified sign-in; preview bypass is hidden.');

  await navigate('/booking?roomId=1&checkIn=2035-10-20&checkOut=2035-10-23', 'Secure Your Stay');
  await fill('input[placeholder="Enter your First Name here..."]', 'Integration');
  await fill('input[placeholder="Enter your Last Name here..."]', 'Guest');
  await fill('input[type="email"]', 'integration@example.com');
  await fill('input[type="tel"]', '+94771234567');
  await fill('input[role="combobox"]', 'Sri Lanka');
  await wait(`document.querySelector('[role="option"]')`);
  await evaluate(`document.querySelector('[role="option"]').click()`);
  await wait(`[...document.querySelectorAll('button')].some(button => button.textContent.trim() === 'Send booking request' && !button.disabled)`);
  await clickText('Send booking request');
  await wait(`document.body.textContent.includes('Booking request received')`);
  assert.equal(deployment.rows.length, 2);
  assert.equal(deployment.rows[1][2], 'PENDING');
  await clickText('OK');
  await wait(`location.pathname === '/'`);
  console.log('Passed: live booking form creates a pending spreadsheet record and displays its reference.');

  await navigate('/admin/bookings', 'All Bookings');
  await wait(`document.body.textContent.includes('Integration Guest')`);
  await clickText('Show Details');
  await wait(`document.body.textContent.includes('integration@example.com')`);
  await clickText('Confirm');
  await wait(`!document.body.textContent.includes('Confirm') && document.body.textContent.includes('Integration Guest')`);
  assert.equal(deployment.rows[1][2], 'CONFIRMED');
  console.log('Passed: authenticated administrator reads guest details and confirms a booking.');

  await navigate('/admin/bookings/calendar', 'Booking Calendar');
  await wait(`document.querySelector('.fc')`);
  await navigate('/admin/rooms/add', 'Room content is managed in your website files');
  await navigate('/admin/bookings', 'All Bookings');
  await wait(`document.body.textContent.includes('Integration Guest')`);
  // Accept only this synthetic cancellation dialog.
  const originalHandler = socket.onmessage;
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
    originalHandler(event);
  };
  await clickText('Cancel');
  await wait(`document.body.textContent.includes('No bookings found')`);
  assert.equal(deployment.rows[1][2], 'CANCELLED');
  await clickText('Sign out');
  await wait(`location.pathname === '/admin/login'`);
  await navigate('/admin/bookings', 'Admin Login');
  assert.equal(await evaluate(`location.pathname`), '/admin/login');
  assert.ok(requests > 5);
  assert.deepEqual(exceptions, []);
  console.log('Passed: calendar, read-only live room management, cancellation audit, logout, and re-protection on reload; no browser exceptions. Google was not contacted.');
} catch (error) {
  console.error(JSON.stringify({ exceptions, page: await evaluate('document.body.textContent.slice(-1800)') }));
  throw error;
} finally {
  await fetch(`${debug}/json/close/${target.id}`).catch(() => {});
  socket.close();
}
