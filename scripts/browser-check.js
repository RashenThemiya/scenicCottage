import assert from 'node:assert/strict';
import fs from 'node:fs';

const base = process.env.QA_BASE_URL || 'http://127.0.0.1:4173';
const debuggerUrl = process.env.QA_DEBUGGER_URL || 'http://127.0.0.1:9228';
const target = await (await fetch(`${debuggerUrl}/json/new?about:blank`, { method: 'PUT' })).json();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let sequence = 0;
const pending = new Map();
const errors = [];
socket.onmessage = ({ data }) => {
  const message = JSON.parse(data);
  if (message.id) {
    const task = pending.get(message.id);
    if (task) { pending.delete(message.id); message.error ? task.reject(message.error) : task.resolve(message.result); }
  }
  if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++sequence;
  pending.set(id, { resolve, reject });
  socket.send(JSON.stringify({ id, method, params }));
});
async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
async function wait(expression) {
  return evaluate(`new Promise((resolve, reject) => { const started = Date.now(); const timer = setInterval(() => { if (${expression}) { clearInterval(timer); resolve(true); } else if (Date.now() - started > 25000) { clearInterval(timer); reject(new Error('Timed out: ' + ${JSON.stringify(expression)})); } }, 100); })`);
}
async function navigate(route, expected) {
  await send('Page.navigate', { url: base + route });
  await wait(`document.querySelector('#root')?.innerText.includes(${JSON.stringify(expected)})`);
  return evaluate(`({ title: document.title, headings: [...document.querySelectorAll('h1,h2')].slice(0,3).map(h => h.innerText), width: innerWidth, scrollWidth: document.documentElement.scrollWidth })`);
}
await send('Runtime.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
try {
  for (const [origin, expected, entry, reload] of [
    ['/rooms?checkIn=2035-10-20&checkOut=2035-10-23#room-1', 'Our Suites & Rooms', 'card', false],
    ['/about', 'Rooted in Nature', 'link', false],
    ['/services', 'Our Premium Services', 'link', true],
  ]) {
    await navigate(origin, expected);
    if (entry === 'card') {
      await wait(`document.querySelectorAll('[id^="room-"]').length > 0`);
      await evaluate(`[...document.querySelectorAll('button')].find(button => button.textContent.trim() === 'Book Now').click()`);
    } else {
      await evaluate(`document.querySelector('a[href="/booking"]').click()`);
    }
    await wait(`location.pathname === '/booking' && document.querySelector('[aria-label="Close booking form"]')`);
    if (reload) {
      await send('Page.reload');
      await wait(`document.querySelector('[aria-label="Close booking form"]')`);
    }
    await evaluate(`document.querySelector('[aria-label="Close booking form"]').click()`);
    await wait(`location.pathname + location.search + location.hash === ${JSON.stringify(origin)} && !document.querySelector('[aria-label="Close booking form"]')`);
    await wait(`document.body.textContent.includes(${JSON.stringify(expected)})`);
    console.log(`Passed: booking close returns to ${origin}${reload ? ' after reloading the booking page' : ''}.`);
  }
  await navigate('/booking', 'Secure Your Stay');
  await evaluate(`document.querySelector('[aria-label="Close booking form"]').click()`);
  await wait(`location.pathname === '/' && document.body.textContent.includes('Your Perfect Getaway')`);
  console.log('Passed: directly opened booking closes to the home page even with earlier browser history.');
  for (const [route, expected] of [
    ['/', 'Your Perfect Getaway'], ['/rooms', 'Find Your Sanctuary'], ['/about', 'Rooted in Nature'],
    ['/services', 'Our Premium Services'], ['/places', 'Explore Nature & History'], ['/booking?roomId=1&checkIn=2035-10-20&checkOut=2035-10-23', 'Secure Your Stay'],
    ['/admin/login', 'Admin Login'], ['/admin/dashboard', 'Welcome to Admin Dashboard'],
    ['/admin/rooms/view', 'All Rooms'], ['/admin/rooms/add', 'Add New Room'], ['/admin/rooms/edit/1', 'Edit Room'],
    ['/admin/bookings', 'All Bookings'], ['/admin/bookings/calendar', 'Booking Calendar'],
  ]) {
    const result = await navigate(route, expected);
    assert.ok(result.scrollWidth <= result.width + 1 || route.startsWith('/admin'), `Horizontal overflow on ${route}`);
    console.log(JSON.stringify({ route, ...result }));
  }
  await navigate('/rooms', 'Our Suites & Rooms');
  await wait(`document.querySelectorAll('[id^="room-"]').length === 5`);
  const detailsClicked = await evaluate(`(() => { const button = [...document.querySelectorAll('button')].find(b => /details/i.test(b.innerText)); if (!button) return false; button.click(); return true; })()`);
  assert.ok(detailsClicked, 'Room details button missing');
  await wait(`document.body.textContent.includes('Room Overview')`);

  await navigate('/booking?roomId=1&checkIn=2035-10-20&checkOut=2035-10-23', 'Secure Your Stay');
  async function fill(selector, text) {
    await evaluate(`(() => { const input = document.querySelector(${JSON.stringify(selector)}); input.focus(); input.select?.(); })()`);
    await send('Input.insertText', { text });
  }
  await fill('input[placeholder="Enter your First Name here..."]', 'Preview');
  await fill('input[placeholder="Enter your Last Name here..."]', 'Guest');
  await fill('input[type="email"]', 'preview@example.com');
  await fill('input[type="tel"]', '+94771234567');
  await fill('input[role="combobox"]', 'Sri Lanka');
  await wait(`document.querySelector('[role="option"]')`);
  await evaluate(`document.querySelector('[role="option"]').click()`);
  await wait(`[...document.querySelectorAll('button')].some(button => button.innerText === 'Confirm Booking' && !button.disabled)`);
  await evaluate(`[...document.querySelectorAll('button')].find(button => button.innerText === 'Confirm Booking').click()`);
  await wait(`document.body.innerText.includes('Preview booking saved')`);
  await evaluate(`[...document.querySelectorAll('button')].find(button => button.innerText === 'OK').click()`);
  await wait(`location.pathname === '/admin/bookings' && document.body.innerText.includes('Preview Guest')`);
  console.log('Passed: booking form submission appears in the administrator booking table within the same tab.');

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  for (const [route, expected] of [['/', 'Your Perfect Getaway'], ['/rooms', 'Find Your Sanctuary'], ['/places', 'Explore'], ['/booking', 'Secure Your Stay']]) {
    const result = await navigate(route, expected);
    assert.ok(result.scrollWidth <= 391, `Mobile horizontal overflow on ${route}`);
    console.log(JSON.stringify({ mobile: true, route, ...result }));
  }
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await navigate('/', 'Your Perfect Getaway');
  await wait(`document.querySelector('img')?.complete && document.querySelector('img')?.naturalWidth > 0`);
  if (process.env.QA_SCREENSHOT) {
    const screenshot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(process.env.QA_SCREENSHOT, Buffer.from(screenshot.data, 'base64'));
  }
  assert.deepEqual(errors, [], 'Browser runtime exceptions');
  console.log('Passed: all public/admin routes, room detail interaction, mobile layout checks, loaded hero image, and no browser runtime exceptions.');
} catch (error) {
  console.error(JSON.stringify({ errors, details: await evaluate(`({ body: document.body.innerText.slice(-1400), inputs: [...document.querySelectorAll('input')].map(input => ({ type: input.type, placeholder: input.placeholder, value: input.value })), buttons: [...document.querySelectorAll('button')].map(button => ({ text: button.innerText, disabled: button.disabled })) })`) }));
  throw error;
} finally {
  await fetch(`${debuggerUrl}/json/close/${target.id}`).catch(() => {});
  socket.close();
}
