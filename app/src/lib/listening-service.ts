// "What do you listen on?" is the first thing the Connect screen asks. The answer decides
// which single path is shown, so nobody reads instructions for a service they do not use:
//
//   apple    Apple Music. Read directly (one button), or through Last.fm for people who
//            already run a scrobbler.
//   spotify  Spotify. Always through Last.fm, because Spotify's own API caps new apps at
//            25 users.
//   other    Anything else Last.fm can track (YouTube Music, Tidal, ...). Through Last.fm.
//
// The answer travels in the address (`/connect?on=apple`), so the back button works and
// nothing needs saving before the person has connected anything.

export const LISTENING_SERVICES = ["apple", "spotify", "other"] as const;
export type ListeningService = (typeof LISTENING_SERVICES)[number];

/** The service named in a query value, or null for anything else (including "choose"). */
export function parseListeningService(value: unknown): ListeningService | null {
  return typeof value === "string" && (LISTENING_SERVICES as readonly string[]).includes(value)
    ? (value as ListeningService)
    : null;
}

export type ConnectRoute = "apple-direct" | "lastfm";

/**
 * Which path to show for an answer.
 * Apple Music listeners get the direct button unless they asked for Last.fm, already have
 * Last.fm connected (so they land on what they set up), or the server has no Apple keys.
 * `via` is the person's explicit choice and wins when it can be honoured.
 */
export function connectRoute(opts: {
  service: ListeningService;
  via?: unknown;
  appleEnabled: boolean;
  lastfmConnected: boolean;
  appleConnected: boolean;
}): ConnectRoute {
  if (opts.service !== "apple") return "lastfm";
  if (opts.appleConnected) return "apple-direct"; // so they can see it and disconnect
  if (!opts.appleEnabled) return "lastfm";
  if (opts.via === "lastfm") return "lastfm";
  if (opts.via === "direct") return "apple-direct";
  return opts.lastfmConnected ? "lastfm" : "apple-direct";
}

/** The Connect screen's address for an answer, used by links and by the Last.fm return trip. */
export function connectPath(service: ListeningService | null, extra: Record<string, string> = {}): string {
  const query = new URLSearchParams({ ...(service ? { on: service } : {}), ...extra });
  const text = query.toString();
  return text ? `/connect?${text}` : "/connect";
}
