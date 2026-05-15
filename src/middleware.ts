import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Lightweight middleware — no heavy Node.js deps (Edge compatible)
// Full auth validation happens in layouts via auth() calls
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check for session token cookie (set by Auth.js)
  const sessionToken =
    request.cookies.get("authjs.session-token")?.value ||
    request.cookies.get("__Secure-authjs.session-token")?.value;

  const isLoggedIn = !!sessionToken;
  const isAuthPage = pathname === "/login" || pathname === "/register";
  const isDashboard = pathname.startsWith("/dashboard");

  // Redirect unauthenticated users away from dashboard
  if (isDashboard && !isLoggedIn) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Redirect authenticated users away from auth pages
  if (isAuthPage && isLoggedIn) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/register"],
};
