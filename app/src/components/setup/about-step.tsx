"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { blockedWordMessage, charLength, validateOptionalText } from "@/lib/profile-validation";

// Setup's "Introduce yourself" page: display name and bio, nothing else. Next saves what
// was typed and moves on, so there is no separate Save to forget. Both can be left empty.
export default function AboutStep({
  userId,
  initial,
  displayNameMax,
  bioMax,
  nextHref,
}: {
  userId: string;
  initial: { displayName: string | null; bio: string | null };
  displayNameMax: number;
  bioMax: number;
  nextHref: string;
}) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initial.displayName ?? "");
  const [bio, setBio] = useState(initial.bio ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bioLength = charLength(bio.trim());

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const name = validateOptionalText(displayName, displayNameMax, "Your name");
    if (!name.ok) return setError(name.error);
    const about = validateOptionalText(bio, bioMax, "Bio");
    if (!about.ok) return setError(about.error);

    setBusy(true);
    const { error } = await createClient()
      .from("profiles")
      .update({ display_name: name.value, bio: about.value })
      .eq("id", userId);
    if (error) {
      console.error(error);
      setBusy(false);
      return setError(blockedWordMessage(error) ?? (error.code === "23514" ? "Something there is too long. Shorten it and try again." : "Could not save. Try again."));
    }
    router.push(nextHref);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label htmlFor="setup-name" className="text-sm opacity-80">
        Name
      </label>
      <input
        id="setup-name"
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        placeholder="What friends call you"
        autoComplete="nickname"
        className="field"
      />

      <div className="mt-2 flex items-baseline justify-between">
        <label htmlFor="setup-bio" className="text-sm opacity-80">
          Bio
        </label>
        {/* Counts characters the way the database does, so emoji count as one. */}
        <span id="setup-bio-count" className={`text-xs ${bioLength > bioMax ? "text-danger" : "opacity-60"}`}>
          {bioLength}/{bioMax}
        </span>
      </div>
      <textarea
        id="setup-bio"
        rows={3}
        value={bio}
        onChange={(e) => setBio(e.target.value)}
        aria-describedby="setup-bio-count"
        placeholder="What you are into right now"
        className="field resize-none"
      />

      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <button type="submit" disabled={busy} className="btn mt-4">
        {busy ? "Saving..." : "Next"}
      </button>
    </form>
  );
}
