import { Link as RouterLink, useLocation } from "react-router-dom";
import { getBookingNavigationState } from "@/lib/bookingNavigation";

export default function Link({ href = "#", children, scroll, prefetch, replace, state, ...props }) {
  const location = useLocation();
  if (/^(https?:|mailto:|tel:)/.test(href)) return <a href={href} {...props}>{children}</a>;
  return <RouterLink to={href} replace={replace} state={getBookingNavigationState(href, location, state)} {...props}>{children}</RouterLink>;
}
