import { copy } from "@/data/content/pages/BookingPageData.js";
import { Suspense } from "react";
import BookingPage from '@/components/Helper/BookingForm/BookingPage';
export default function Booking() {
    return (<div className="min-h-screen flex items-center justify-center bg-gray-100">
      <Suspense fallback={<div>{copy.loading_booking}</div>}>
        <BookingPage />
      </Suspense>
    </div>);
}
