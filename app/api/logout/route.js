import { NextResponse } from "next/server";

// Resolve the public origin from the request headers so the redirect always
// points at the host the user is actually on (Vercel domain, preview URL,
// custom domain or localhost) instead of a hardcoded address.
function getOrigin(request) {
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");

  if (!host) return new URL(request.url).origin;

  const proto =
    request.headers.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");

  return `${proto}://${host}`;
}

export async function POST(request) {
  // 303 = "see other": the browser must follow up with a GET on the target.
  // Using 307 here would replay the POST against /login, which only accepts
  // GET and therefore answers 405 Method Not Allowed.
  const response = NextResponse.redirect(
    new URL("/login", getOrigin(request)),
    303
  );

  response.cookies.set("auth_token", "", {
    httpOnly: true,
    path: "/",
    maxAge: 0,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  return response;
}
