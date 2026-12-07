import { copy } from "@/data/content/components/Admin/SidebarData.js";
import Link from "@/components/compat/Link";
import { usePathname } from "@/lib/navigation";
import { useState } from "react";
import { googleScriptEnabled } from '@/config/googleScript';
import { integrationCopy } from '@/data/integration';
import { apiRequest } from '@/services/frontendApi';
import { clearAdminSession } from '@/services/adminSession';
import { useRouter } from '@/lib/navigation';
export default function Sidebar() {
    const pathname = usePathname();
    const router = useRouter();
    const [showRooms, setShowRooms] = useState(true);
    const [showBookings, setShowBookings] = useState(true);
    return (<nav aria-label="Admin navigation" className="admin-sidebar w-64 h-screen bg-gray-800 text-white flex flex-col p-4">
      <Link href="/" className="admin-brand">Scenic<span>Cottage · Sigiriya</span></Link>
      <h2 className="text-2xl font-bold mb-6">{copy.admin_panel}</h2>

      {/* Dashboard */}
      <Link href="/admin/dashboard" className={`p-2 rounded hover:bg-gray-700 ${pathname === "/admin/dashboard" ? "bg-gray-700" : ""}`}>{copy.dashboard}</Link>

      {/* Rooms Section */}
      <div className="mt-4">
        <button onClick={() => setShowRooms(!showRooms)} className="w-full text-left p-2 rounded hover:bg-gray-700 font-semibold">{copy.rooms}</button>
        {showRooms && (<div className="flex flex-col ml-4 mt-2 gap-1">
            {!googleScriptEnabled && <Link href="/admin/rooms/add" className={`p-2 rounded hover:bg-gray-700 ${pathname === "/admin/rooms/add" ? "bg-gray-700" : ""}`}>{copy.add_new_room}</Link>}
            <Link href="/admin/rooms/view" className={`p-2 rounded hover:bg-gray-700 ${pathname === "/admin/rooms/view" ? "bg-gray-700" : ""}`}>{copy.view_rooms}</Link>
          </div>)}
      </div>

      {/* Bookings Section */}
      <div className="mt-4">
        <button onClick={() => setShowBookings(!showBookings)} className="w-full text-left p-2 rounded hover:bg-gray-700 font-semibold">{copy.bookings}</button>
        {showBookings && (<div className="flex flex-col ml-4 mt-2 gap-1">
            <Link href="/admin/bookings" className={`p-2 rounded hover:bg-gray-700 ${pathname === "/admin/bookings" ? "bg-gray-700" : ""}`}>{copy.view_bookings}</Link>
            {/* Calendar Button */}
            <Link href="/admin/bookings/calendar" className={`p-2 rounded hover:bg-gray-700 ${pathname === "/admin/bookings/calendar" ? "bg-gray-700" : ""}`}>{copy.view_calendar}</Link>
          </div>)}
      </div>
      <div className="admin-sidebar-footer">
        {googleScriptEnabled && <button className="w-full p-2 rounded bg-gray-700 text-left" onClick={async () => {
          try { await apiRequest('/api/admins/logout', { method: 'POST' }); }
          finally { clearAdminSession(); router.replace('/admin/login'); }
        }}>{integrationCopy.signOut}</button>}
        <Link href="/" className="admin-back">← Back to website</Link>
      </div>
    </nav>);
}
