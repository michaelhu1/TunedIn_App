"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { GENRES, MAX_GENRES } from "@/lib/profile-options";
import { toggleChoice } from "@/lib/profile-validation";
import { ChipGroup } from "@/components/profile-editor/chips";
import SaveStatus, { useSaveState } from "@/components/profile-editor/save-status";

type Genre = (typeof GENRES)[number];
// Genres are stored as the lowercase tag itself, so the tag doubles as its label.
const GENRE_OPTIONS = GENRES.map((g) => [g, g] as const);

// Setup's genre page: just the tags. Each tap saves, as in Edit profile, where the rest of
// that section (making music, a note) can be filled in later.
export default function GenresStep({ userId, initial }: { userId: string; initial: string[] }) {
  const [genres, setGenres] = useState<Genre[]>(() => GENRES.filter((g) => initial.includes(g)));
  const save = useSaveState();

  async function toggle(genre: Genre) {
    const before = genres;
    const next = toggleChoice(genres, genre, GENRES, MAX_GENRES);
    setGenres(next);
    save.saving();
    const { error } = await createClient().from("profiles").update({ genres: next }).eq("id", userId);
    if (error) {
      console.error(error);
      setGenres(before);
      return save.failed(error.code === "23514" ? `Pick up to ${MAX_GENRES} genres.` : "Could not save. Try again.");
    }
    save.saved();
  }

  return (
    <div className="flex flex-col gap-3">
      <ChipGroup
        id="setup-genres"
        label={`Up to ${MAX_GENRES}`}
        options={GENRE_OPTIONS}
        selected={genres}
        max={MAX_GENRES}
        limitHint={`That is ${MAX_GENRES}. Tap one to remove it and pick another.`}
        disabled={save.busy}
        onToggle={toggle}
      />
      <SaveStatus state={save.state} />
    </div>
  );
}
