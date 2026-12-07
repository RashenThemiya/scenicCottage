import { useLocation, useNavigate, useParams, useSearchParams as useRouterSearchParams } from "react-router-dom";
import { getBookingNavigationState, getBookingReturnTo } from "./bookingNavigation";

export function useRouter() {
  const navigate = useNavigate();
  const location = useLocation();
  const go = (url, options = {}) => navigate(url, {
    ...options,
    state: getBookingNavigationState(url, location, options.state),
  });
  return {
    push: go,
    replace: (url, options) => go(url, { ...options, replace: true }),
    back: () => navigate(-1),
    closeBooking: () => navigate(getBookingReturnTo(location.state), { replace: true }),
  };
}

export function usePathname() {
  return useLocation().pathname;
}

export function useSearchParams() {
  return useRouterSearchParams()[0];
}

export { useParams };
export const safePush = (router, url) => url && router.push(url);
