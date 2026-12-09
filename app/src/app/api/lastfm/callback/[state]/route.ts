import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/api";
import { connectPath, parseListeningService } from "@/lib/listening-service";
import { lastfmUsernameForToken } from "@/lib/sources/lastfm-auth";

// GET /api/lastfm/callback/<state>?token=...
// Where Last.fm sends the person back. We check the trip started in this browser, swap the
// one-time token for their Last.fm username, and save only that username. They return to
// the steps for the service they picked (the `lastfm_on` cookie set when they left).
export async function GET(request: NextRequest, { params }: { params: Promise<{ state: string }> }) {
  // Only one of three known words is ever accepted, so the cookie cannot send anyone elsewhere.
  const service = parseListeningService(request.cookies.get("lastfm_on")?.value);
  const back = (result: string) => {
    // An Apple Music listener who went to Last.fm chose that route; keep them on it.
    const extra = { lastfm: result, ...(service === "apple" ? { via: "lastfm" } : {}) };
    const response = NextResponse.redirect(new URL(connectPath(service, extra), request.url));
    response.cookies.set("lastfm_state", "", { maxAge: 0, path: "/api/lastfm/callback" });
    response.cookies.set("lastfm_on", "", { maxAge: 0, path: "/api/lastfm/callback" });
    return response;
  };

  const session = await getSessionUser();
  if (!session) return NextResponse.redirect(new URL("/login", request.url));

  // Without this check, someone could send you a link that quietly attaches THEIR Last.fm
  // account to your TunedIn profile.
  const { state } = await params;
  const expected = request.cookies.get("lastfm_state")?.value;
  if (!expected || expected !== state) return back("failed");

  const token = request.nextUrl.searchParams.get("token") ?? "";
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return back("failed");

  const username = await lastfmUsernameForToken(token);
  if (!username) return back("failed");

  // Saved as the signed-in person, so row-level security limits it to their own settings row.
  const { data, error } = await session.supabase
    .from("user_settings")
    .update({ lastfm_username: username })
    .eq("user_id", session.userId)
    .select("user_id");
  if (error || !data?.length) return back("failed");

  return back("connected");
}
