"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

// "Connect Apple Music": one button. It opens Apple's own sign-in window (MusicKit JS, a
// script served by Apple), the person approves, and Apple hands back a token that lets
// TunedIn read which songs they played. The token goes straight to our server and is kept
// there; this page does not hold on to it.
//
// Apple's script is only loaded where `canAuthorize` is true (the Connect screen), and only
// for people who are not connected yet. It is fetched as soon as the screen opens, not on
// the tap, because browsers only allow a tap to open a window if nothing slow happens
// between the tap and the window.

const MUSICKIT_SRC = "https://js-cdn.music.apple.com/musickit/v3/musickit.js";

type MusicKitInstance = { authorize(): Promise<string> };
type MusicKitGlobal = {
  configure(config: { developerToken: string; app: { name: string; build: string } }): Promise<unknown>;
  getInstance(): MusicKitInstance;
};

// Inside the iPhone app there is no Apple window at all: iOS asks the question itself, for
// the Apple ID already on the phone, and hands the same kind of token back (see
// native/ios/App/App/AppleMusicAuthPlugin.swift). The app puts `Capacitor` on the page.
type NativeAppleMusic = { authorize(options: { developerToken: string }): Promise<{ musicUserToken: string }> };
declare global {
  interface Window {
    MusicKit?: MusicKitGlobal;
    Capacitor?: { isNativePlatform?: () => boolean; Plugins?: { AppleMusicAuth?: NativeAppleMusic } };
  }
}

function nativeAppleMusic(): NativeAppleMusic | null {
  const cap = window.Capacitor;
  return cap?.isNativePlatform?.() ? cap.Plugins?.AppleMusicAuth ?? null : null;
}

async function fetchDeveloperToken(): Promise<string> {
  const res = await fetch("/api/apple-music/token");
  if (!res.ok) throw new Error("token");
  return ((await res.json()) as { developerToken: string }).developerToken;
}

function loadMusicKit(): Promise<MusicKitGlobal> {
  if (window.MusicKit) return Promise.resolve(window.MusicKit);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), 15_000);
    document.addEventListener(
      "musickitloaded",
      () => {
        clearTimeout(timer);
        if (window.MusicKit) resolve(window.MusicKit);
        else reject(new Error("missing"));
      },
      { once: true },
    );
    if (!document.querySelector(`script[src="${MUSICKIT_SRC}"]`)) {
      const script = document.createElement("script");
      script.src = MUSICKIT_SRC;
      script.async = true;
      script.onerror = () => {
        clearTimeout(timer);
        reject(new Error("blocked"));
      };
      document.head.appendChild(script);
    }
  });
}

// What the reader last found for this person (see src/lib/apple-music-sync.ts).
const STATUS_TEXT: Record<string, string> = {
  ok: "Reading your plays automatically.",
  expired: "Apple Music stopped sharing your plays with TunedIn. This happens every few months, or if your subscription lapsed. Connect again to carry on.",
  error: "Apple Music did not answer last time. We will keep trying.",
};

function ago(iso: string): string {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  return mins < 60 ? `${mins} min ago` : `${Math.round(mins / 60)}h ago`;
}

export default function AppleMusicConnect({
  connected,
  status = null,
  syncedAt = null,
  replacesLastfm = false,
  canAuthorize = false,
}: {
  connected: boolean;
  status?: string | null;
  syncedAt?: string | null;
  /** True when the person has Last.fm connected, which connecting Apple Music will replace. */
  replacesLastfm?: boolean;
  /** True on the Connect screen, where the button itself is shown. Elsewhere it is a link there. */
  canAuthorize?: boolean;
}) {
  const router = useRouter();
  const kit = useRef<MusicKitInstance | null>(null);
  const isNative = useRef(false);
  const [ready, setReady] = useState(false);
  // Set after the first paint, so the server and the browser draw the same thing first.
  const [nativeApp, setNativeApp] = useState(false);
  useEffect(() => setNativeApp(nativeAppleMusic() !== null), []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const needsConnect = !connected || status === "expired";
  const prepare = canAuthorize && needsConnect;

  useEffect(() => {
    if (!prepare) return;
    let cancelled = false;
    (async () => {
      try {
        const native = nativeAppleMusic();
        if (native) {
          const developerToken = await fetchDeveloperToken();
          if (cancelled) return;
          kit.current = { authorize: async () => (await native.authorize({ developerToken })).musicUserToken };
          isNative.current = true;
          setReady(true);
          return;
        }
        const [MusicKit, developerToken] = await Promise.all([loadMusicKit(), fetchDeveloperToken()]);
        await MusicKit.configure({ developerToken, app: { name: "TunedIn", build: "1.0.0" } });
        if (cancelled) return;
        kit.current = MusicKit.getInstance();
        setReady(true);
      } catch {
        if (!cancelled) setError("Could not reach Apple Music. Check your connection, or turn off any content blocker for this page, and reload.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [prepare]);

  async function save(musicUserToken: string | null): Promise<boolean> {
    const res = await fetch("/api/apple-music", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ musicUserToken }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Could not save. Try again.");
      return false;
    }
    router.refresh();
    return true;
  }

  // Apple's sign-in failed or was closed. Ask our server whether Apple accepts its keys at
  // all, so the message points at the real cause and not always at the person.
  async function explainFailure(thrown: unknown): Promise<string> {
    const detail = thrown instanceof Error ? thrown.message : typeof thrown === "string" ? thrown : "";
    // In the app, iOS asks once. After a "Don't Allow" only the Settings app can change it.
    const code = (thrown as { code?: string } | null)?.code;
    if (code === "denied" || code === "restricted") {
      return "Apple Music access is turned off for TunedIn. Open the Settings app, go to Apps, TunedIn, and turn on Media & Apple Music. Then try again.";
    }
    try {
      const res = await fetch("/api/apple-music/check");
      const check = (await res.json()) as { ok?: boolean; reason?: string; appleStatus?: number | null };
      if (check.reason === "token_rejected") {
        return `Apple Music is not set up correctly on TunedIn yet (Apple refused our key, code ${check.appleStatus}). This is on our side, not yours.`;
      }
      if (check.reason === "bad_private_key" || check.reason === "not_configured") {
        return "Apple Music is not set up correctly on TunedIn yet. This is on our side, not yours.";
      }
    } catch {
      // Fall through to the general message.
    }
    return `Apple Music was not connected. Approve TunedIn in Apple's window to continue.${detail ? ` (Apple said: ${detail.slice(0, 120)})` : ""}`;
  }

  // Apple's window is a separate tab on a phone. If it shows an error, or is closed in a way
  // Apple's script does not notice, authorize() never finishes and the button would say
  // "Waiting for Apple..." for good. So: once the person is looking at this page again, give
  // Apple a few seconds to report back, then stop waiting. Rejects; never resolves.
  function cameBackWithoutAnswer(): Promise<never> {
    return new Promise((_, reject) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      let left = false;
      const check = () => {
        if (document.visibilityState === "hidden" || !document.hasFocus()) {
          left = true;
          clearTimeout(timer);
          timer = undefined;
        } else if (left && !timer) {
          timer = setTimeout(() => {
            stop();
            reject(new Error("no answer from Apple's window"));
          }, 4000);
        }
      };
      const stop = () => {
        document.removeEventListener("visibilitychange", check);
        window.removeEventListener("focus", check);
        window.removeEventListener("blur", check);
        clearInterval(poll);
      };
      document.addEventListener("visibilitychange", check);
      window.addEventListener("focus", check);
      window.addEventListener("blur", check);
      // Give up listening after ten minutes whatever happens.
      const poll = setInterval(check, 1000);
      setTimeout(stop, 10 * 60_000);
    });
  }

  async function connect() {
    if (!kit.current) return;
    setBusy(true);
    setError(null);
    let token: string | null = null;
    let thrown: unknown = null;
    try {
      // Must be the first thing after the tap: this is what opens Apple's window.
      const asked = kit.current.authorize();
      // The app has no separate window to get lost in, and iOS's own question makes this
      // page look "left", so the watchdog only runs on the web.
      token = isNative.current ? await asked : await Promise.race([asked, cameBackWithoutAnswer()]);
    } catch (err) {
      thrown = err;
      token = null;
    }
    if (!token) setError(await explainFailure(thrown));
    else await save(token);
    setBusy(false);
  }

  async function disconnect() {
    setBusy(true);
    setError(null);
    await save(null);
    setBusy(false);
  }

  const button = canAuthorize ? (
    <button type="button" className="btn block w-full" disabled={!ready || busy} onClick={connect}>
      {busy ? "Waiting for Apple..." : !ready && !error ? "Getting ready..." : connected ? "Connect Apple Music again" : "Connect Apple Music"}
    </button>
  ) : (
    <Link href="/connect?on=apple&via=direct" className="self-start underline">
      {connected ? "Connect Apple Music again" : "Connect Apple Music"}
    </Link>
  );

  return (
    <div className="flex flex-col gap-2 text-sm">
      {connected && (
        <>
          <p>
            <span className="font-semibold">Apple Music</span> connected
          </p>
          <p className={status && status !== "ok" ? "text-danger" : "opacity-60"}>
            {status ? STATUS_TEXT[status] ?? "" : "We will start reading your plays in a moment."}
            {status === "ok" && syncedAt ? ` Last checked ${ago(syncedAt)}.` : ""}
          </p>
        </>
      )}
      {needsConnect && button}
      {needsConnect && canAuthorize && !connected && (
        <p className="text-xs opacity-60">
          {nativeApp ? "iOS will ask if TunedIn may use Apple Music." : "You sign in with Apple, in Apple\u2019s own window."} TunedIn only reads which songs you play, never your
          password, and needs an Apple Music subscription to read from.
          {replacesLastfm ? " This replaces your Last.fm connection, so plays are not counted twice." : ""}
        </p>
      )}
      {connected && (
        <button type="button" className="self-start underline opacity-70" disabled={busy} onClick={disconnect}>
          Disconnect
        </button>
      )}
      {error && <p role="alert" className="text-danger">{error}</p>}
    </div>
  );
}
