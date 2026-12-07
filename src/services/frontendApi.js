import { roomCatalog } from "@/data/rooms";
import { initialBookings } from "@/data/bookings";
import { GOOGLE_SCRIPT_URL, googleScriptEnabled } from "@/config/googleScript";
import { clearAdminSession, getAdminSession, setAdminSession } from "./adminSession";

const KEYS = { rooms: "scenic-rooms", bookings: "scenic-bookings" };
const previewState = new Map();
const read = (key, fallback) => previewState.get(key) || fallback;
const write = (key, value) => previewState.set(key, value);
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json" },
});

async function callGoogleScript(action, payload = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      credentials: "omit",
      redirect: "follow",
      cache: "no-store",
      signal: controller.signal,
      body: JSON.stringify({ action, ...payload }),
    });
    if (!response.ok) throw new Error("Google Apps Script request failed. Check the web-app deployment permissions.");
    let result;
    try { result = await response.json(); } catch { throw new Error("The script returned a page instead of JSON. Deploy it as a public web app and use its /exec URL."); }
    if (result?.service !== 'scenic-cottage' || result.apiVersion !== 1 || typeof result.ok !== 'boolean') {
      throw new Error("The connection-test script is still deployed. Replace it with apps-script/Code.js and Rooms.js, run setup, and deploy a new version.");
    }
    return result;
  } catch (error) {
    if (error.name === 'AbortError') throw new Error("The service took too long to respond. A booking may already be saved; retry without changing the form to avoid duplicates.");
    if (error instanceof TypeError) throw new Error("Cannot reach the booking service. Check your connection, the /exec URL, and anonymous web-app access.");
    throw error;
  } finally { clearTimeout(timeout); }
}

async function localApi(url, options = {}) {
  const parsed = new URL(url, window.location.origin);
  const method = (options.method || "GET").toUpperCase();
  const rooms = read(KEYS.rooms, roomCatalog);
  const bookings = read(KEYS.bookings, initialBookings);

  if (parsed.pathname === "/api/admins/login") {
    return json({ error: "Administrator sign-in will be enabled with Google Apps Script." }, 503);
  }

  if (parsed.pathname === "/api/rooms") {
    const id = Number(parsed.searchParams.get("id"));
    if (method === "GET") {
      if (!id) return json({ rooms: parsed.searchParams.has('includeUnavailable') ? rooms : rooms.filter(room => room.available !== false) });
      const room = rooms.find((item) => item.id === id);
      return room ? json({ room }) : json({ error: "Room not found" }, 404);
    }
    if (method === "DELETE") {
      write(KEYS.rooms, rooms.filter((room) => room.id !== id));
      return json({ message: "Room deleted" });
    }
    const input = JSON.parse(options.body || "{}");
    if (method === "POST") {
      const room = { ...input, id: Math.max(0, ...rooms.map((item) => item.id)) + 1 };
      write(KEYS.rooms, [...rooms, room]);
      return json({ room }, 201);
    }
    if (method === "PATCH") {
      const updated = rooms.map((room) => room.id === Number(input.id) ? { ...room, ...input } : room);
      write(KEYS.rooms, updated);
      return json({ room: updated.find((room) => room.id === Number(input.id)) });
    }
  }

  if (parsed.pathname === "/api/bookings/available") {
    const roomId = Number(parsed.searchParams.get("roomId"));
    return json({ available: rooms.find(room => room.id === roomId)?.available !== false, bookedSlots: bookings.filter((booking) => booking.roomId === roomId).map((booking) => ({ checkIn: booking.checkIn.slice(0, 10), checkOut: booking.checkOut.slice(0, 10) })) });
  }

  if (parsed.pathname === "/api/bookings/all") {
    const bookingsByRoom = bookings.reduce((result, booking) => {
      (result[booking.roomId] ||= []).push(booking);
      return result;
    }, {});
    return json({ bookingsByRoom });
  }

  if (parsed.pathname === "/api/bookings") {
    if (method === "GET") return json({ bookings });
    if (method === "DELETE") {
      const id = Number(parsed.searchParams.get("id"));
      write(KEYS.bookings, bookings.filter((booking) => booking.id !== id));
      return json({ message: "Booking deleted" });
    }
    if (method === "PATCH") {
      const input = JSON.parse(options.body || '{}');
      const id = Number(parsed.searchParams.get('id') || input.id);
      const booking = bookings.find(item => item.id === id);
      if (!booking) return json({ error: 'Booking not found' }, 404);
      booking.status = input.status;
      write(KEYS.bookings, bookings);
      return json({ booking });
    }
    const input = JSON.parse(options.body || "{}");
    const room = rooms.find((item) => item.id === Number(input.roomId || input.room));
    if (!room) return json({ error: "Please select a valid room" }, 400);
    if (room.available === false) return json({ error: 'This room is currently unavailable.' }, 409);
    const checkIn = input.checkIn || input.checkInDate;
    const checkOut = input.checkOut || input.checkOutDate;
    if (!checkIn || !checkOut || !Number.isFinite(Date.parse(checkIn)) || !Number.isFinite(Date.parse(checkOut)) || new Date(checkIn) >= new Date(checkOut)) {
      return json({ error: "Check-out must be after check-in" }, 400);
    }
    if (bookings.some((booking) => booking.roomId === room.id && new Date(checkIn) < new Date(booking.checkOut) && new Date(checkOut) > new Date(booking.checkIn))) {
      return json({ error: "This room is already reserved for those dates in this preview" }, 409);
    }
    const booking = {
      ...input,
      status: 'PENDING',
      id: Math.max(0, ...bookings.map((item) => item.id)) + 1,
      roomId: room?.id,
      room: room || { id: input.roomId, name: "Room" },
      customer: input.customer || {
        name: `${input.firstName || ""} ${input.lastName || ""}`.trim(),
        passportNumber: input.passportNumber || "—",
        nicNumber: input.nicNumber || "—",
        address: input.address || input.country || "—",
        contactNumber: input.phone || "—",
      },
      checkIn: input.checkIn || input.checkInDate,
      checkOut: input.checkOut || input.checkOutDate,
    };
    write(KEYS.bookings, [...bookings, booking]);
    return json({ booking, message: "Booking received" }, 201);
  }

  return json({ error: "Unknown frontend API route" }, 404);
}

export async function apiRequest(url, options) {
    const parsed = new URL(url, window.location.origin);
    if (googleScriptEnabled) {
      const action = parsed.pathname.replace('/api/', '');
      const method = (options?.method || 'GET').toUpperCase();
      const protectedOperation = action === 'admins/session' || action === 'admins/logout' || (action === 'bookings' && method !== 'POST') || (action === 'rooms' && method !== 'GET');
      const session = getAdminSession();
      if (protectedOperation && !session) {
        clearAdminSession();
        return json({ error: 'Please sign in to the administrator dashboard.' }, 401);
      }
      try {
        const result = await callGoogleScript(action, {
          method,
          query: Object.fromEntries(parsed.searchParams),
          body: options?.body ? JSON.parse(options.body) : undefined,
          ...(protectedOperation ? { token: session.token } : {}),
        });
        if (!result.ok) {
          if (result.status === 401 && protectedOperation) clearAdminSession();
          return json({ error: result.error || 'The service rejected this request.' }, result.status || 400);
        }
        const data = result.data;
        if (action === 'rooms' && method === 'GET') {
          if (!Array.isArray(data?.rooms)) throw new Error('Update Apps Script and run setup to enable shared room settings.');
          const rooms = roomCatalog.map(room => {
            const setting = data.rooms.find(item => item.id === room.id);
            if (!setting || !Number.isFinite(setting.cost) || setting.cost <= 0 || typeof setting.available !== 'boolean') throw new Error('Room settings are incomplete. Run setupScenicCottage in Apps Script.');
            return { ...room, cost: setting.cost, available: setting.available };
          });
          const id = Number(parsed.searchParams.get('id'));
          if (id) { const room = rooms.find(item => item.id === id); return room ? json({ room }) : json({ error: 'Room not found' }, 404); }
          return json({ rooms: parsed.searchParams.has('includeUnavailable') ? rooms : rooms.filter(room => room.available) });
        }
        if (action === 'admins/login') {
          if (!/^[a-f0-9]{64}$/i.test(data?.token || '') || !Number.isFinite(data?.expiresAt) || data.expiresAt <= Date.now()) throw new Error('The service returned an invalid administrator session.');
          setAdminSession(data);
        }
        if (action === 'admins/logout') clearAdminSession();
        if (action === 'bookings' && method === 'POST' && !data?.booking?.id) throw new Error('The service did not acknowledge a saved booking. Please check the deployment.');
        if (action === 'bookings/all' && !data?.bookingsByRoom) throw new Error('The service did not return availability data.');
        if (action === 'bookings/available' && !Array.isArray(data?.bookedSlots)) throw new Error('The service did not return availability data.');
        if (action === 'bookings' && method === 'GET' && !Array.isArray(data?.bookings)) throw new Error('The service did not return administrator booking records.');
        return json(data);
      } catch (error) { return json({ error: error.message || 'Booking service unavailable.' }, 503); }
    }
    return localApi(url, options);
}
