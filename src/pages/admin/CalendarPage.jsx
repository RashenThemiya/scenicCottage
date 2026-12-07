import { copy } from "@/data/content/pages/admin/CalendarPageData.js";
import { apiRequest } from "@/services/frontendApi";
import { useEffect, useState } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import Sidebar from "@/components/Admin/Sidebar";
import { bookingDateTime } from '@/lib/bookingDates';
export default function BookingCalendarPage() {
    const [bookings, setBookings] = useState([]);
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const fetchBookings = async () => {
        try {
            setLoading(true);
            setError(null);
            const res = await apiRequest("/api/bookings");
            const data = await res.json();
            if (!res.ok)
                throw new Error(data.error || "Failed to fetch bookings");
            setBookings(data.bookings);
            // Count bookings per date
            const dateCount = {};
            data.bookings.forEach((b) => {
                const start = new Date(bookingDateTime(b.checkIn).date);
                const end = new Date(bookingDateTime(b.checkOut).date);
                const curr = new Date(start);
                while (curr < end) {
                    const key = curr.toISOString().split("T")[0]; // YYYY-MM-DD
                    dateCount[key] = (dateCount[key] || 0) + 1;
                    curr.setUTCDate(curr.getUTCDate() + 1);
                }
            });
            // Map bookings to events with color based on booking count
            const calendarEvents = data.bookings.map((b) => {
                const start = new Date(bookingDateTime(b.checkIn).date);
                const end = new Date(bookingDateTime(b.checkOut).date);
                // Determine intensity based on max count in the range
                let maxCount = 0;
                const temp = new Date(start);
                while (temp < end) {
                    const key = temp.toISOString().split("T")[0];
                    if (dateCount[key] > maxCount)
                        maxCount = dateCount[key];
                    temp.setUTCDate(temp.getUTCDate() + 1);
                }
                // Color: more bookings = darker color
                const colorIntensity = Math.min(255, 50 + maxCount * 40);
                const color = `rgb(255, ${255 - colorIntensity}, ${255 - colorIntensity})`;
                return {
                    id: String(b.id),
                    title: `${b.customer.name} - ${b.room.name}`,
                    start: bookingDateTime(b.checkIn).date,
                    end: bookingDateTime(b.checkOut).date,
                    allDay: true,
                    backgroundColor: color,
                    borderColor: color,
                };
            });
            setEvents(calendarEvents);
        }
        catch (err) {
            setError(err.message);
        }
        finally {
            setLoading(false);
        }
    };
    useEffect(() => {
        fetchBookings();
    }, []);
    if (loading)
        return <div className="flex min-h-screen"><Sidebar /><main className="flex-1"><p role="status">{copy.loading_calendar}</p></main></div>;
    if (error)
        return <div className="flex min-h-screen"><Sidebar /><main className="flex-1"><p role="alert" className="text-red-500">{error}</p></main></div>;
    return (<div className="flex">
      <Sidebar />
      <div className="p-6 flex-1">
        <h1 className="text-3xl font-bold mb-6">{copy.booking_calendar}</h1>
        <FullCalendar plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]} initialView="dayGridMonth" headerToolbar={{
            left: "prev,next today",
            center: "title",
            right: "dayGridMonth,timeGridWeek,timeGridDay",
        }} events={events} height="auto"/>
      </div>
    </div>);
}
