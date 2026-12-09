import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { BIO_MAX, DISPLAY_NAME_MAX, MAX_FAVORITES, getFullProfile } from "@/lib/profile";
import { findSetupStep, setupProgress } from "@/lib/setup-steps";
import { getPopularArtists } from "@/lib/sources/artists";
import { createClient } from "@/lib/supabase/server";
import ArtistPicker from "@/components/artist-picker";
import AvatarUpload from "@/components/profile-editor/avatar-upload";
import FavoritesEditor from "@/components/profile-editor/favorites-editor";
import AboutStep from "@/components/setup/about-step";
import GenresStep from "@/components/setup/genres-step";
import SetupProgress from "@/components/setup/setup-progress";

// One page of first-run setup (see src/lib/setup-steps.ts for the list and the reasoning).
// Each page holds one part of the profile, built from the same pieces as Edit profile, so
// what is saved here is exactly what that screen edits later.
//
// Two ways a page saves, and the button under it follows from that:
//   * Pages where a tap saves at once (photo, songs, genres) end in a plain "Next" link.
//   * Pages with typing or a set of picks (name and bio, artists) save when Next is pressed,
//     and offer "Skip" beside it.
export default async function SetupStepPage({ params }: { params: Promise<{ step: string }> }) {
  const step = findSetupStep((await params).step);
  if (!step) notFound();
  // The last step is the Connect screen, which has its own address.
  if (step.id === "connect") redirect(step.href);

  const me = await requireProfile({ duringSetup: true });
  if (me.setupDone) redirect("/me/edit");

  const supabase = await createClient();
  const profile = await getFullProfile(supabase, me.handle);
  if (!profile) notFound();
  const { nextHref } = setupProgress(step.id);
  const savesOnNext = step.id === "about" || step.id === "artists";

  return (
    <main className="flex flex-col gap-6">
      <SetupProgress step={step.id} />
      <header>
        <h1 className="text-3xl font-bold">{step.title}</h1>
        <p className="mt-2 text-sm opacity-70">{step.intro}</p>
      </header>

      {step.id === "photo" && <AvatarUpload userId={profile.id} handle={profile.handle} currentUrl={profile.avatarUrl} />}

      {step.id === "about" && (
        <AboutStep
          userId={profile.id}
          initial={{ displayName: profile.displayName, bio: profile.bio }}
          displayNameMax={DISPLAY_NAME_MAX}
          bioMax={BIO_MAX}
          nextHref={nextHref}
        />
      )}

      {step.id === "artists" && (
        <ArtistPicker popular={await getPopularArtists(18)} initial={profile.favoriteArtists} doneHref={nextHref} doneLabel="Next" />
      )}

      {step.id === "songs" && <FavoritesEditor userId={profile.id} initial={profile.favorites} max={MAX_FAVORITES} />}

      {step.id === "genres" && <GenresStep userId={profile.id} initial={profile.genres} />}

      {savesOnNext ? (
        <Link href={nextHref} className="text-center text-sm underline opacity-70">
          Skip for now
        </Link>
      ) : (
        <Link href={nextHref} className="btn block">
          Next
        </Link>
      )}
      <p className="text-center text-xs opacity-50">You can change any of this later from your profile.</p>
    </main>
  );
}
