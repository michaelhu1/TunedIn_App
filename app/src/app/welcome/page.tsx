import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { getPopularArtists } from "@/lib/sources/artists";
import ArtistPicker from "@/components/artist-picker";

// Sign-up's first step about music: tap a few artists you like. It is quick and needs no
// account anywhere else, so everyone leaves sign-up with a profile that says something.
// Next comes "What do you listen on?" (/connect), which is one button for Apple Music and
// two short steps for Spotify, and can be skipped; the prompt on Home brings people back.
export default async function WelcomePage() {
  await requireProfile();
  const popular = await getPopularArtists(18);

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col gap-5 px-6 py-10">
      <header>
        <p className="text-sm opacity-60">Almost done</p>
        <h1 className="mt-1 text-3xl font-bold">Who do you listen to?</h1>
        <p className="mt-2 text-sm opacity-70">
          Pick up to five artists. They go on your profile and help us find people with your taste.
        </p>
      </header>
      <ArtistPicker popular={popular} doneHref="/connect" doneLabel="Next" />
      <Link href="/connect" className="text-center text-sm underline opacity-70">
        Skip for now
      </Link>
    </main>
  );
}
