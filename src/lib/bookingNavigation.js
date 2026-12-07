const internalOrigin = "https://scenic.invalid";

export function getBookingReturnTo(state) {
  const path = state?.bookingReturnTo;
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return "/";
  const destination = new URL(path, internalOrigin);
  if (destination.origin !== internalOrigin || destination.pathname.replace(/\/$/, "") === "/booking") return "/";
  return destination.pathname + destination.search + destination.hash;
}

export function getBookingNavigationState(to, location, state) {
  const pathname = typeof to === "string" ? to.split(/[?#]/, 1)[0] : to?.pathname;
  if (pathname?.replace(/\/$/, "") !== "/booking") return state;
  const bookingReturnTo = location.pathname.replace(/\/$/, "") === "/booking"
    ? getBookingReturnTo(location.state)
    : location.pathname + location.search + location.hash;
  return { ...state, bookingReturnTo };
}
