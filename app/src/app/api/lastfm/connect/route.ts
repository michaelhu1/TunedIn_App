import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/api";
import { connectPath, parseListeningService } from "@/lib/listening-service";
import { lastfmAuthUrl, lastfmWebAuthEnabled } from "@/lib/sources/lastfm-auth";

// GET /api/lastfm/connect?on=spotify
// Starts "Connect Last.fm": sends the signed-in person to Last.fm to sign in and approve.
// A random value is kept in a cookie and put in the return address, so that when Last.fm
// sends someone back we know the trip started here, in this browser (see the callback).
// `on` is the service they said they listen on; it is remembered the same way so they come
// back to the same set of steps.
export async function GET(request: NextRequest) {
  if (!(await getSessionUser())) return NextResponse.redirect(new URL("/login", request.url));
  const service = parseListeningService(request.nextUrl.searchParams.get("on"));
  if (!lastfmWebAuthEnabled()) {
    return NextResponse.redirect(new URL(connectPath(service, { lastfm: "unavailable" }), request.url));
  }

  const state = randomBytes(16).toString("hex");
  const callback = new URL(`/api/lastfm/callback/${state}`, request.nextUrl.origin).toString();
  const response = NextResponse.redirect(lastfmAuthUrl(process.env.LASTFM_API_KEY!, callback));
  const cookie = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: request.nextUrl.protocol === "https:",
    maxAge: 15 * 60,
    path: "/api/lastfm/callback",
  };
  response.cookies.set("lastfm_state", state, cookie);
  if (service) response.cookies.set("lastfm_on", service, cookie);
  else response.cookies.set("lastfm_on", "", { ...cookie, maxAge: 0 });
  return response;
}
