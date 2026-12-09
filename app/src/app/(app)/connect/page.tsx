import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import AppleMusicConnect from "@/components/apple-music-connect";
import { connectPath, connectRoute, parseListeningService, type ListeningService } from "@/lib/listening-service";
import { appleMusicEnabled } from "@/lib/sources/apple-music-token";
import { lastfmWebAuthEnabled } from "@/lib/sources/lastfm-auth";
import { SETUP_DONE_HREF } from "@/lib/setup-steps";
import { createClient } from "@/lib/supabase/server";
import SetupProgress from "@/components/setup/setup-progress";
import ConnectSteps from "./steps";

// "Connect your music". The last page of first-run setup (src/lib/setup-steps.ts), where it
// shows the setup progress strip and its exit finishes setup, and reached later from Home
// and Settings. TunedIn does not play music: it reads what you
// already stream.
//
// It opens with one question, "What do you listen on?", and then shows only the steps for
// that answer (see src/lib/listening-service.ts):
//   Apple Music   one button, read directly. Or through Last.fm for people who prefer it.
//   Spotify       through a free Last.fm account linked to Spotify.
//   Something else  through Last.fm.
// The direct Apple Music button needs the server's Apple keys (docs/APPLE_MUSIC.md);
// without them Apple Music listeners are shown the Last.fm route.

const HEADINGS: Record<ListeningService, { title: string; intro: string }> = {
  spotify: {
    title: "Connect Spotify",
    intro:
      "Two steps, about two minutes, once. After that everything you play on Spotify shows up here by itself and counts toward the charts, your stats and your taste matches.",
  },
  apple: {
    title: "Connect Apple Music through Last.fm",
    intro:
      "Two steps, once. Last.fm keeps track of what you play on Apple Music, and TunedIn reads it from there. After that your plays show up here by themselves.",
  },
  other: {
    title: "Connect through Last.fm",
    intro:
      "Two steps, once. Last.fm keeps track of what you play on almost any player, and TunedIn reads it from there. After that your plays show up here by themselves.",
  },
};

export default async function ConnectPage({
  searchParams,
}: {
  searchParams: Promise<{ on?: string; via?: string; lastfm?: string }>;
}) {
  const profile = await requireProfile({ duringSetup: true });
  const inSetup = !profile.setupDone;
  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("user_settings")
    .select("lastfm_username, apple_music_connected_at, apple_music_status, apple_music_synced_at")
    .eq("user_id", profile.id)
    .maybeSingle();
  const params = await searchParams;
  const outcome = params.lastfm;
  const appleEnabled = appleMusicEnabled();
  const appleConnected = Boolean(settings?.apple_music_connected_at);
  const lastfmConnected = Boolean(settings?.lastfm_username);
  const connected = appleConnected || lastfmConnected;

  // No answer yet: ask. Someone already connected skips the question and sees what they have.
  const answer = parseListeningService(params.on);
  const asking = params.on === "choose" || (!answer && !connected);

  // During setup the way out records that setup is finished; afterwards it is just Home.
  // The setup one is a plain <a>, not <Link>: Link fetches its target ahead of the tap, and
  // fetching /setup/done is what marks setup finished.
  const exit = inSetup ? (
    <a href={SETUP_DONE_HREF} className={connected ? "btn block w-full" : "underline opacity-70"}>
      {connected ? "Finish" : "Not now"}
    </a>
  ) : (
    <Link href="/home" className="underline opacity-70">
      {connected ? "Done" : "Not now"}
    </Link>
  );

  if (asking) {
    return (
      <main className="flex flex-col gap-6">
        {inSetup && <SetupProgress step="connect" />}
        <header>
          <h1 className="text-2xl font-bold">What do you listen on?</h1>
          <p className="mt-2 text-sm opacity-70">
            Connect it once and everything you play shows up here by itself. It counts toward the charts,
            your stats and your taste matches.
          </p>
        </header>

        <nav aria-label="Music service" className="flex flex-col gap-3">
          <Choice href={connectPath("apple")} title="Apple Music" detail={appleEnabled ? "One button. Sign in with Apple." : "Through a free Last.fm account."} current={appleConnected} />
          <Choice href={connectPath("spotify")} title="Spotify" detail="Two steps, through a free Last.fm account." />
          <Choice href={connectPath("other")} title="Something else" detail="YouTube Music, Tidal, and most other players." />
        </nav>

        {lastfmConnected && (
          <p className="text-sm opacity-70">
            You are connected through Last.fm as <span className="font-semibold">{settings?.lastfm_username}</span>.
          </p>
        )}

        <div className="flex flex-col items-center text-center text-sm">{exit}</div>
      </main>
    );
  }

  const service: ListeningService = answer ?? (appleConnected ? "apple" : "spotify");
  const route = connectRoute({ service, via: params.via, appleEnabled, lastfmConnected, appleConnected });

  return (
    <main className="flex flex-col gap-6">
        {inSetup && <SetupProgress step="connect" />}
      {route === "apple-direct" ? (
        <>
          <header>
            <h1 className="text-2xl font-bold">Connect Apple Music</h1>
            <p className="mt-2 text-sm opacity-70">
              One button, once. After that everything you play on Apple Music shows up here by itself and
              counts toward the charts, your stats and your taste matches.
            </p>
          </header>

          <section className="flex flex-col gap-2 rounded-xl border border-foreground/15 p-4">
            <AppleMusicConnect
              connected={appleConnected}
              status={settings?.apple_music_status ?? null}
              syncedAt={settings?.apple_music_synced_at ?? null}
              replacesLastfm={lastfmConnected}
              canAuthorize={appleEnabled}
            />
          </section>

          {!appleConnected && (
            <p className="text-sm">
              <span className="opacity-70">Already send your Apple Music plays to Last.fm? </span>
              <Link href={connectPath("apple", { via: "lastfm" })} className="underline">
                Use Last.fm instead
              </Link>
            </p>
          )}
        </>
      ) : (
        <>
          <header>
            <h1 className="text-2xl font-bold">{HEADINGS[service].title}</h1>
            <p className="mt-2 text-sm opacity-70">{HEADINGS[service].intro}</p>
          </header>

          <ConnectSteps
            service={service}
            connectedAs={settings?.lastfm_username ?? null}
            oneTap={lastfmWebAuthEnabled()}
            justConnected={outcome === "connected"}
            failed={outcome === "failed"}
          />

          {service === "apple" && appleEnabled && (
            <p className="text-sm">
              <span className="opacity-70">Rather not set up Last.fm? </span>
              <Link href={connectPath("apple", { via: "direct" })} className="underline">
                Connect Apple Music with one button
              </Link>
            </p>
          )}
        </>
      )}

      <div className="flex flex-col items-center gap-3 text-sm">
        {exit}
        <Link href="/connect?on=choose" className="underline opacity-50">
          I listen on something else
        </Link>
      </div>
    </main>
  );
}

function Choice({ href, title, detail, current }: { href: string; title: string; detail: string; current?: boolean }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-xl border border-foreground/15 p-4">
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">
          {title}
          {current && <span className="ml-2 text-xs font-normal opacity-60">Connected</span>}
        </span>
        <span className="block text-sm opacity-70">{detail}</span>
      </span>
      <span aria-hidden className="opacity-50">
        →
      </span>
    </Link>
  );
}
