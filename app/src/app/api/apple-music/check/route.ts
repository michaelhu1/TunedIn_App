import { NextResponse } from "next/server";
import { getSessionUser, jsonError } from "@/lib/api";
import { appleMusicCredentials, createDeveloperToken } from "@/lib/sources/apple-music-token";

// GET /api/apple-music/check  ->  { ok, reason, appleStatus }
// "Does Apple accept this server's developer token?" The Connect button asks this when
// Apple's sign-in fails, so the message can say whether the problem is the server's Apple
// keys (wrong Team ID or Key ID, or a key without MusicKit turned on) or something in the
// sign-in itself. It makes one harmless catalogue request that needs no listener.
//
// Nothing secret comes back: only whether it worked and Apple's status number.
export async function GET() {
  if (!(await getSessionUser())) return jsonError(401, "Sign in first.");
  const creds = appleMusicCredentials();
  if (!creds) return NextResponse.json({ ok: false, reason: "not_configured", appleStatus: null });

  let token: string;
  try {
    token = createDeveloperToken(creds, 5 * 60);
  } catch (err) {
    console.error("Apple Music developer token could not be signed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ ok: false, reason: "bad_private_key", appleStatus: null });
  }

  try {
    const res = await fetch("https://api.music.apple.com/v1/storefronts/us", {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (res.ok) return NextResponse.json({ ok: true, reason: "ok", appleStatus: res.status });
    console.error(`Apple Music rejected the developer token: HTTP ${res.status}, key ${creds.keyId}, team ${creds.teamId}`);
    return NextResponse.json({
      ok: false,
      reason: res.status === 401 || res.status === 403 ? "token_rejected" : "apple_error",
      appleStatus: res.status,
    });
  } catch {
    return NextResponse.json({ ok: false, reason: "unreachable", appleStatus: null });
  }
}
