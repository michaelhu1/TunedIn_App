import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { SETUP_STEP_COOKIE, resumeSetupHref } from "@/lib/setup-steps";

// /setup: where a new account lands, and where the app sends anyone who has not finished.
// Picks up at the page they last reached.
export default async function SetupPage() {
  const profile = await requireProfile({ duringSetup: true });
  if (profile.setupDone) redirect("/home");
  redirect(resumeSetupHref((await cookies()).get(SETUP_STEP_COOKIE)?.value));
}
