import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  handle: string;
  avatar_url: string | null;
  school: { name: string; short_name: string; slug: string };
  /** False while a new account is still walking through first-run setup (/setup). */
  setupDone: boolean;
};

/**
 * Has this person finished first-run setup?
 *
 * Asked separately from the profile itself, and any failure counts as "yes": if the
 * database does not have the column yet (code deployed before the migration), nobody is
 * locked out of the app or sent round in circles.
 */
export async function isSetupDone(supabase: SupabaseClient, userId: string): Promise<boolean> {
  const { data, error } = await supabase.from("profiles").select("setup_completed_at").eq("id", userId).maybeSingle();
  if (error || !data) return true;
  return (data as { setup_completed_at: string | null }).setup_completed_at !== null;
}

// For pages that need an account: sends signed-out visitors to /login, signed-in people
// without a profile to /onboarding, and people who have not finished first-run setup to
// /setup. The setup pages themselves (and Connect, its last step) pass `duringSetup` so
// they open for someone who is part-way through.
export async function requireProfile(opts: { duringSetup?: boolean } = {}): Promise<Profile> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data }, setupDone] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, handle, avatar_url, school:schools(name, short_name, slug)")
      .eq("id", user.id)
      .maybeSingle(),
    isSetupDone(supabase, user.id),
  ]);
  if (!data) redirect("/onboarding");
  if (!setupDone && !opts.duringSetup) redirect("/setup");
  return { ...(data as unknown as Omit<Profile, "setupDone">), setupDone };
}
