# TunedIn for iPhone

The iPhone app is a thin shell (built with [Capacitor](https://capacitorjs.com)) that opens the
live site, `tuned-in-app.vercel.app`, inside an app. Accounts, friends and data are the ones
people already have, and a change deployed to the website reaches the app without a new build.

What is native:

- **Apple Music sign-in.** "Connect Apple Music" uses iOS's own permission question instead of
  Apple's web sign-in window (`ios/App/App/AppleMusicAuthPlugin.swift`). The website notices it
  is inside the app and calls it (`app/src/components/apple-music-connect.tsx`).
- **A "no connection" screen** (`www/offline.html`).
- Icon, launch screen and the permission texts in `ios/App/App/Info.plist`.

Bundle ID `com.michaelhu.tunedin`, team `G4YGRHCZZM`, iPhone only, iOS 15 and later.

## Run it on your iPhone

You need a Mac with a current Xcode. Node is not needed for this.

1. `git pull`, then open **`native/ios/App/App.xcodeproj`** in Xcode. The first time, Xcode
   spends a minute downloading Capacitor ("Resolving package graph").
2. In the left sidebar click the blue **App** icon, pick the **App** target, and open
   **Signing & Capabilities**. "Automatically manage signing" should be ticked and Team should
   be yours. If Xcode asks you to sign in, use **Xcode, Settings, Accounts**.
3. Plug in your iPhone and choose it in the device menu at the top of the window. The first
   time, the phone asks you to trust the Mac, and to turn on **Developer Mode** (Settings,
   Privacy & Security, Developer Mode, then restart).
4. Press **Run** (the play button). TunedIn opens on the phone, on the login page.

## Send a build to TestFlight

1. In the device menu choose **Any iOS Device (arm64)**.
2. **Product, Archive.** When it finishes the Organizer window opens.
3. **Distribute App, App Store Connect, Upload**, and accept the defaults.
4. After about 10 minutes the build appears in App Store Connect under **TestFlight**. Add
   yourself as an internal tester and install it from the TestFlight app.

For each later upload raise the build number first: the **App** target, **General**, **Build**.

## Changing the shell

Only needed if you edit `capacitor.config.ts` or anything in `www/`. Needs Node 22.

```bash
cd native
npm install
npm run sync     # copies the config and www/ into the Xcode project
```

The two things `sync` writes (`ios/App/App/capacitor.config.json` and `ios/App/App/public/`) are
committed on purpose, so the project builds straight from a clone. Commit them when they change.

To try the app against another deployment: `TUNEDIN_URL=https://some-preview.vercel.app npm run sync`
(and do not commit the result).

## Not here yet

- **Push notifications** and **universal links** (an invite link opening the app). The App ID
  has both turned on; the app does not use them yet, so their entitlements are not added.
- **"Playing right now" from the phone**, which a native app can read and the web cannot
  (see the end of [docs/APPLE_MUSIC.md](../docs/APPLE_MUSIC.md)).
