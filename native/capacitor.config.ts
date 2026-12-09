import type { CapacitorConfig } from "@capacitor/cli";

// The iOS app is a shell: it opens the live website inside the app, so accounts, data and
// every feature are the ones people already have. Nothing from `www` is shown except the
// page for "no connection" (offline.html).
//
// To point a build at another deployment (a Vercel preview, say), run
//   TUNEDIN_URL=https://example.vercel.app npm run sync
const SITE = process.env.TUNEDIN_URL || "https://tuned-in-app.vercel.app";

const config: CapacitorConfig = {
  appId: "com.michaelhu.tunedin",
  appName: "TunedIn",
  webDir: "www",
  // Lets the website tell it is running inside the app, if it ever needs to on the server.
  appendUserAgent: "TunedInApp/1",
  server: {
    url: SITE,
    // Shown when the site cannot be reached.
    errorPath: "offline.html",
    // Pages allowed to open inside the app. Everything else (Spotify, Apple Music links,
    // GitHub) opens in Safari. Last.fm is here because "Connect Last.fm" goes to last.fm to
    // sign in and comes straight back; in Safari the return trip would land signed out.
    allowNavigation: [new URL(SITE).host, "last.fm", "*.last.fm"],
  },
  ios: {
    // The website already keeps clear of the notch and home bar by itself.
    contentInset: "never",
  },
};

export default config;
