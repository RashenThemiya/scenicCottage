import { copy } from "@/data/content/pages/admin/BookingsPageData.js";
import { apiRequest } from "@/services/frontendApi";
import React, { useEffect, useState } from "react";
import Sidebar from "@/components/Admin/Sidebar";
import { integrationCopy } from '@/data/integration';
import { bookingDateTime } from '@/lib/bookingDates';
export default function BookingListPage() {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [expandedId, setExpandedId] = useState(null);
    const fetchBookings = async () => {
        try {
            setLoading(true);
            setError(null);
            const res = await apiRequest("/api/bookings");
            const data = await res.json();
            if (!res.ok)
                throw new Error(data.error || "Failed to fetch bookings");
            setBookings(data.bookings);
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
    const handleDelete = async (id) => {
        if (!confirm(integrationCopy.cancelQuestion))
            return;
        try {
            const res = await apiRequest(`/api/bookings?id=${id}`, { method: "DELETE" });
            const data = await res.json();
            if (!res.ok)
                throw new Error(data.error || "Failed to delete booking");
            alert(data.message);
            fetchBookings();
        }
        catch (err) {
            alert(err.message);
        }
    };
    const handleConfirm = async (id) => {
        const response = await apiRequest(`/api/bookings?id=${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ status: 'CONFIRMED' }) });
        const result = await response.json();
        if (!response.ok) { alert(result.error); return; }
        fetchBookings();
    };
    // Split datetime into date and time
    const splitDateTime = (datetime) => {
        return bookingDateTime(datetime);
    };
    if (loading)
        return <div className="flex min-h-screen"><Sidebar /><main className="flex-1"><p role="status">{copy.loading}</p></main></div>;
    if (error)
        return <div className="flex min-h-screen"><Sidebar /><main className="flex-1"><p role="alert" className="text-red-500">{error}</p><button onClick={fetchBookings} className="mt-4 px-4 py-2 rounded bg-green-700 text-white">{integrationCopy.refresh}</button></main></div>;
    return (<div className="flex">
      <Sidebar />

      <div className="p-6 flex-1">
        <h1 className="text-3xl font-bold mb-6">{copy.all_bookings}</h1>
        <button onClick={fetchBookings} className="mb-4 px-4 py-2 rounded bg-green-700 text-white">{integrationCopy.refresh}</button>

        <table className="w-full table-auto border-collapse border border-gray-300 rounded-lg overflow-hidden shadow-sm">
          <thead>
            <tr className="bg-gray-100">
              <th className="border px-4 py-3">{copy.id}</th>
              <th className="border px-4 py-3">{copy.customer}</th>
              <th className="border px-4 py-3">{copy.room}</th>
              <th className="border px-4 py-3">{copy.checkin_date}</th>
              <th className="border px-4 py-3">{copy.checkin_time}</th>
              <th className="border px-4 py-3">{copy.checkout_date}</th>
              <th className="border px-4 py-3">{copy.checkout_time}</th>
              <th className="border px-4 py-3">{copy.actions}</th>
            </tr>
          </thead>

          <tbody>
            {bookings.map((booking) => {
            const isOpen = expandedId === booking.id;
            const checkIn = splitDateTime(booking.checkIn);
            const checkOut = splitDateTime(booking.checkOut);
            return (<React.Fragment key={booking.id}>
                  <tr className="hover:bg-gray-100">
                    <td className="border px-4 py-3">{booking.id}</td>
                    <td className="border px-4 py-3">{booking.customer.name}</td>
                    <td className="border px-4 py-3">{booking.room.name}</td>

                    {/* Separate date and time */}
                    <td className="border px-4 py-3">{checkIn.date}</td>
                    <td className="border px-4 py-3">{checkIn.time}</td>
                    <td className="border px-4 py-3">{checkOut.date}</td>
                    <td className="border px-4 py-3">{checkOut.time}</td>

                    <td className="border px-4 py-3 flex items-center gap-2">
                      <button onClick={() => setExpandedId(isOpen ? null : booking.id)} className="px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 flex items-center gap-1">
                        {isOpen ? "Hide Details" : "Show Details"}
                        <span className={`transition-transform ${isOpen ? "rotate-180" : "rotate-0"}`}>{copy.text}</span>
                      </button>

                      {booking.status !== 'CONFIRMED' && <button onClick={() => handleConfirm(booking.id)} className="px-2 py-1 bg-green-700 text-white rounded">{integrationCopy.confirm}</button>}

                      <button onClick={() => handleDelete(booking.id)} className="px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600">{integrationCopy.cancel}</button>
                    </td>
                  </tr>

                  {isOpen && (<tr>
                      <td colSpan={8} className="bg-gray-50 p-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {/* CUSTOMER DETAILS */}
                          <div className="bg-white border rounded-lg p-4 shadow-sm">
                            <h3 className="text-lg font-semibold mb-2">{copy.customer_details}</h3>
                            <div className="space-y-1 text-gray-700">
                              <p><b>{copy.name}</b> {booking.customer.name}</p>
                              <p><b>{copy.passport}</b> {booking.customer.passportNumber}</p>
                              <p><b>{copy.nic}</b> {booking.customer.nicNumber}</p>
                              <p><b>{copy.address}</b> {booking.customer.address}</p>
                              <p><b>{copy.contact}</b> {booking.customer.contactNumber}</p>
                              <p><b>{integrationCopy.email}:</b> {booking.customerEmail}</p>
                            </div>
                          </div>

                          {/* ROOM DETAILS */}
                          <div className="bg-white border rounded-lg p-4 shadow-sm">
                            <h3 className="text-lg font-semibold mb-2">{copy.room_details}</h3>
                            <div className="space-y-1 text-gray-700">
                              <p><b>{copy.name}</b> {booking.room.name}</p>
                              <p><b>{copy.id_2}</b> {booking.room.id}</p>
                              <p><b>{integrationCopy.status}:</b> {booking.status || 'PENDING'}</p>
                              <p><b>{integrationCopy.quotedTotal}:</b> {booking.quote?.total ?? '—'}</p>
                            </div>
                          </div>

                          {/* ADDITIONAL DETAILS */}
                          {booking.otherDetails && (<div className="bg-white border rounded-lg p-4 shadow-sm md:col-span-2">
                              <h3 className="text-lg font-semibold mb-2">{copy.additional_details}</h3>
                              <div className="grid grid-cols-2 gap-4 text-gray-700">
                                <p><b>{copy.vehicle_support}</b> {booking.otherDetails.vehicleSupport}</p>
                                <p><b>{copy.meal}</b> {booking.otherDetails.meal}</p>
                                <p><b>{copy.guide}</b> {booking.otherDetails.guide}</p>
                              </div>
                            </div>)}
                        </div>
                      </td>
                    </tr>)}
                </React.Fragment>);
        })}

            {bookings.length === 0 && (<tr>
                <td colSpan={8} className="text-center py-4">{copy.no_bookings_found}</td>
              </tr>)}
          </tbody>
        </table>
      </div>
    </div>);
}
