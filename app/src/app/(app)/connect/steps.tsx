"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { ListeningService } from "@/lib/listening-service";

// Connecting through Last.fm, in two plain steps:
//   1. Connect Last.fm (one button; you sign in on last.fm and come back).
//   2. Get your plays into Last.fm. What that takes depends on the service the person said
//      they listen on, so only that one is described:
//        spotify  turn on Spotify inside Last.fm (one link straight to that page)
//        apple    a scrobbler app, since Apple Music cannot send plays by itself
//        other    whatever Last.fm lists for their player
// After step 1 we quietly start reading plays; there is nothing to test or confirm. Plays
// appear on Home by themselves, usually within a few minutes of the next song.
export default function ConnectSteps({
  service,
  connectedAs,
  oneTap,
  justConnected,
  failed,
}: {
  /** What the person said they listen on. Decides step 2. */
  service: ListeningService;
  connectedAs: string | null;
  /** True when the server has what it needs for the one-button Last.fm sign-in. */
  oneTap: boolean;
  justConnected: boolean;
  failed: boolean;
}) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(failed ? "Last.fm did not finish connecting. Try again." : null);

  // Straight after connecting, start the first import in the background.
  const startReading = () => fetch("/api/lastfm/sync", { method: "POST" }).then(() => router.refresh()).catch(() => {});
  useEffect(() => {
    if (justConnected && connectedAs) startReading();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function connectByName(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/lastfm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: username.trim().replace(/^@/, "") }),
    });
    setBusy(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Could not connect. Try again.");
      return;
    }
    router.refresh();
    startReading();
  }

  const byName = (
    <form onSubmit={connectByName} className="flex flex-col gap-2">
      <label htmlFor="connect-lastfm" className="text-xs opacity-70">
        Your Last.fm username
      </label>
      <div className="flex gap-2">
        <input
          id="connect-lastfm"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Last.fm username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="field min-w-0 flex-1"
        />
        <button type="submit" disabled={busy || !username.trim()} className="btn px-4">
          {busy ? "Checking..." : "Connect"}
        </button>
      </div>
    </form>
  );

  return (
    <ol className="flex flex-col gap-4">
      <Step n={1} title="Connect Last.fm" done={Boolean(connectedAs)}>
        {connectedAs ? (
          <p>
            Connected as <span className="font-semibold">{connectedAs}</span>.
          </p>
        ) : (
          <>
            <p>Last.fm is the free service that keeps track of what you play. TunedIn reads it from there.</p>
            {oneTap ? (
              <>
                {/* A normal link, not client navigation: it leaves the app for last.fm. */}
                <a href={`/api/lastfm/connect?on=${service}`} className="btn block">
                  Connect Last.fm
                </a>
                <p className="text-xs opacity-60">
                  No account yet? You can create one on the page that opens. We only learn your username,
                  never your password.
                </p>
                <details className="text-xs">
                  <summary className="cursor-pointer opacity-70">Type my username instead</summary>
                  <div className="mt-2">{byName}</div>
                </details>
              </>
            ) : (
              <>
                <ExternalLink href="https://www.last.fm/join">No account yet? Create one free</ExternalLink>
                {byName}
              </>
            )}
            {error && <p role="alert" className="text-danger">{error}</p>}
          </>
        )}
      </Step>

      {service === "spotify" && (
        <Step n={2} title="Turn on Spotify inside Last.fm" dimmed={!connectedAs}>
          <p>
            Open the page below, find <span className="font-semibold">Spotify Scrobbling</span> and press{" "}
            <span className="font-semibold">Connect</span>. Sign in to Spotify when it asks.
          </p>
          <StepButton href="https://www.last.fm/settings/applications" enabled={Boolean(connectedAs)}>
            Open Last.fm&apos;s Spotify page ↗
          </StepButton>
          <p className="text-xs opacity-60">
            That is everything. From your next song on, what you play on Spotify shows up in TunedIn by
            itself, usually within a few minutes.
          </p>
          <Troubleshooting />
        </Step>
      )}

      {service === "apple" && (
        <Step n={2} title="Send your Apple Music plays to Last.fm" dimmed={!connectedAs}>
          <p>
            Apple Music does not send plays to Last.fm by itself; a small scrobbler app does it. Already
            use one? Then you are done.
          </p>
          <StepButton href="https://www.last.fm/about/trackmymusic" enabled={Boolean(connectedAs)}>
            See Last.fm&apos;s apps for Apple Music ↗
          </StepButton>
          <p className="text-xs opacity-60">
            Install one, sign in to it with your Last.fm account, and what you play on Apple Music shows up
            in TunedIn by itself, usually within a few minutes.
          </p>
          <Troubleshooting />
        </Step>
      )}

      {service === "other" && (
        <Step n={2} title="Turn on your player in Last.fm" dimmed={!connectedAs}>
          <p>
            Last.fm lists how to connect each player: some have a switch in their own settings, others use
            a small app. Find yours on the page below.
          </p>
          <StepButton href="https://www.last.fm/about/trackmymusic" enabled={Boolean(connectedAs)}>
            Open Last.fm&apos;s Track My Music ↗
          </StepButton>
          <p className="text-xs opacity-60">
            Once Last.fm is recording your plays, they show up in TunedIn by themselves, usually within a
            few minutes.
          </p>
          <Troubleshooting />
        </Step>
      )}
    </ol>
  );
}

function Step({ n, title, done, dimmed, children }: { n: number; title: string; done?: boolean; dimmed?: boolean; children: React.ReactNode }) {
  return (
    <li className={`flex gap-3 rounded-xl border border-foreground/15 p-4 ${dimmed ? "opacity-50" : ""}`}>
      <span
        aria-hidden
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
          done ? "bg-live text-background" : "bg-accent text-accent-foreground"
        }`}
      >
        {done ? "✓" : n}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2 text-sm">
        <h2 className="font-semibold">
          {title}
          {done && <span className="sr-only"> (done)</span>}
        </h2>
        {children}
      </div>
    </li>
  );
}

function StepButton({ href, enabled, children }: { href: string; enabled: boolean; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className={`btn block ${enabled ? "" : "pointer-events-none"}`}
      aria-disabled={!enabled}
      tabIndex={enabled ? undefined : -1}
    >
      {children}
    </a>
  );
}

function Troubleshooting() {
  return (
    <p className="text-xs opacity-60">
      Nothing after ten minutes? In Last.fm&apos;s privacy settings, make sure &quot;Hide recent listening
      information&quot; is off. Settings in TunedIn shows whether your plays are coming through.
    </p>
  );
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer noopener" className="self-start underline">
      {children} ↗
    </a>
  );
}
