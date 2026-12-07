export function bookingDateTime(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return { date: '—', time: '—' };
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(date).map(part => [part.type, part.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}:${parts.second}` };
}

export function bookingNights(checkInDate, checkOutDate) {
  if (!checkInDate || !checkOutDate) return 0;
  return Math.max(0, Math.round((Date.parse(checkOutDate) - Date.parse(checkInDate)) / 86400000));
}

export function makeRequestId() {
  return [...crypto.getRandomValues(new Uint8Array(24))].map(byte => byte.toString(16).padStart(2, '0')).join('');
}
