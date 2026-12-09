import { NextResponse, type NextRequest } from "next/server";

// The API changes files on this computer and patches Spotify, so it only
// answers this app: requests must come from localhost (no DNS rebinding) and,
// when a browser sends an Origin, from this same origin (no other website).
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

export function proxy(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  if (!LOCAL.test(host)) {
    return NextResponse.json({ error: "reskin studio only accepts requests from this computer" }, { status: 403 });
  }
  const origin = request.headers.get("origin");
  if (origin && origin !== `http://${host}`) {
    return NextResponse.json({ error: "cross-origin requests are not allowed" }, { status: 403 });
  }
  return NextResponse.next();
}

export const config = { matcher: "/api/:path*" };
