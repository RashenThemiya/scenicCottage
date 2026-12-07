import { copy } from "@/data/content/pages/admin/DashboardPageData.js";
import Sidebar from "@/components/Admin/Sidebar";
import { googleScriptEnabled } from '@/config/googleScript';
import { integrationCopy } from '@/data/integration';
import { adminDesignCopy as design } from '@/data/admin';
import Link from '@/components/compat/Link';
import { BedDouble, CalendarDays, BookOpen, ArrowUpRight, Leaf } from 'lucide-react';
const icons = { rooms: BedDouble, calendar: CalendarDays, bookings: BookOpen };
export default function AdminDashboard() {
    return <div className="flex min-h-screen bg-gray-100"><Sidebar /><main className="p-6 flex-1 admin-dashboard">
      <p className="admin-eyebrow">{design.eyebrow}</p>
      <header className="admin-welcome"><div><span className="admin-eyebrow">{copy.welcome_to_admin_dashboard}</span><h1>{design.welcome}</h1><p>{design.description}</p></div><Leaf size={100} strokeWidth={0.8} aria-hidden="true" /></header>
      <h2 className="admin-section-title">{design.workspace}</h2>
      <div className="admin-cards">{design.cards.map(card => { const Icon = icons[card.icon]; return <Link key={card.href} href={card.href} className="admin-card"><span className="admin-card-icon"><Icon size={25} /></span><h3>{card.title}</h3><p>{card.detail}</p><span className="admin-card-action">{card.action}<ArrowUpRight size={18} /></span></Link>; })}</div>
      <section className="admin-note"><Leaf size={24} aria-hidden="true" /><div><h2>{design.note}</h2><p>{design.noteDetail}</p></div></section>
      <p className="admin-service-note">{googleScriptEnabled ? integrationCopy.liveDashboard : copy.preview_mode_bookings_and_room_edits}</p>
    </main></div>;
}
