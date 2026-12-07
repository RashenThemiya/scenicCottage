import { copy } from "@/data/content/AppData.js";
import { useEffect, lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import ResponsiveNav from "@/components/Helper/Navbar/ResponsiveNav";
import Footer from "@/components/Helper/Footer/Footer";
import RequireAdmin from '@/components/Admin/RequireAdmin';
import RoomEditorGate from '@/components/Admin/RoomEditorGate';
import '@/admin.css';
const HomePage = lazy(() => import("@/pages/HomePage"));
const AboutPage = lazy(() => import("@/pages/AboutPage"));
const RoomsPage = lazy(() => import("@/pages/RoomsPage"));
const ServicesPage = lazy(() => import("@/pages/ServicesPage"));
const PlacesPage = lazy(() => import("@/pages/PlacesPage"));
const BookingPage = lazy(() => import("@/pages/BookingPage"));
const LoginPage = lazy(() => import("@/pages/admin/LoginPage"));
const DashboardPage = lazy(() => import("@/pages/admin/DashboardPage"));
const BookingsPage = lazy(() => import("@/pages/admin/BookingsPage"));
const CalendarPage = lazy(() => import("@/pages/admin/CalendarPage"));
const RoomsViewPage = lazy(() => import("@/pages/admin/RoomsViewPage"));
const RoomAddPage = lazy(() => import("@/pages/admin/RoomAddPage"));
const RoomEditPage = lazy(() => import("@/pages/admin/RoomEditPage"));

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }

    const scrollToHash = () => {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (!target) return false;
      target.scrollIntoView({ block: "start", behavior: "smooth" });
      return true;
    };

    if (scrollToHash()) return;

    const observer = new MutationObserver(() => {
      if (scrollToHash()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    const timeout = window.setTimeout(() => observer.disconnect(), 10000);

    return () => {
      observer.disconnect();
      window.clearTimeout(timeout);
    };
  }, [pathname, hash]);
  return null;
}

export default function App() {
  const { pathname } = useLocation();
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
  return (
    <div className={isAdmin ? 'admin-theme' : undefined}>
      <ScrollToTop />
      {!isAdmin && <ResponsiveNav />}
      <Suspense fallback={<div className="min-h-screen grid place-items-center text-[#003b14]" role="status">{copy.loading}</div>}><Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/rooms" element={<RoomsPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/places" element={<PlacesPage />} />
        <Route path="/booking" element={<BookingPage />} />
        <Route path="/admin" element={<Navigate to="/admin/login" replace />} />
        <Route path="/admin/login" element={<LoginPage />} />
        <Route element={<RequireAdmin />}>
        <Route path="/admin/dashboard" element={<DashboardPage />} />
        <Route path="/admin/bookings" element={<BookingsPage />} />
        <Route path="/admin/bookings/calendar" element={<CalendarPage />} />
        <Route path="/admin/rooms/view" element={<RoomsViewPage />} />
        <Route path="/admin/rooms/add" element={<RoomEditorGate><RoomAddPage /></RoomEditorGate>} />
        <Route path="/admin/rooms/edit/:id" element={<RoomEditorGate><RoomEditPage /></RoomEditorGate>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes></Suspense>
      {!isAdmin && <Footer />}
    </div>
  );
}
