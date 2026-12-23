/**
 * middleware.ts - Route protection for the (app) group.
 *
 * Firebase Auth is client-side only, so we use a session cookie
 * set by the client after sign-in to protect server-rendered routes.
 *
 * Cookie name: "sr_session"
 * Value: the Firebase ID token (set by auth/signin and auth/signup pages)
 * Cleared by: sign-out action
 *
 * Protected paths: everything under /(app) - /dashboard, /shipments, etc.
 * Public paths: /, /auth/*, /demo, /api/*
 *
 * NOTE: This is a client-side guard only. All API routes perform full
 * server-side token verification via getUserIdFromRequest().
 */

import { NextRequest, NextResponse } from "next/server";

// Paths that do NOT require authentication
const PUBLIC_PATHS = [
  "/",
  "/auth/signin",
  "/auth/signup",
  "/demo",
  "/company/register",
  "/company/pending",
  "/company/rejected",
];

const SESSION_COOKIE = "sr_session";

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow all API routes, Next.js internals, and static public files through
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/favicon") ||
    pathname === "/manifest.json" ||
    pathname === "/sw.js" ||
    pathname === "/firebase-messaging-sw.js" ||
    pathname.match(/\.(ico|png|svg|webmanifest|txt|xml|json)$/)
  ) {
    return NextResponse.next();
  }

  // Allow explicitly public paths
  if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    return NextResponse.next();
  }

  // Check for session cookie - must be a non-empty string (the Firebase ID token)
  const session = req.cookies.get(SESSION_COOKIE);
  const hasSession = !!(session?.value && session.value.length > 10);

  if (!hasSession) {
    // Not authenticated - redirect to sign-in, preserving the intended destination
    const signInUrl = new URL("/auth/signin", req.url);
    signInUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

export const config = {
  // Run middleware on all routes except static files
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
