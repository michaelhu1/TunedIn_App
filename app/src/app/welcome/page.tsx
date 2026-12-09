import { redirect } from "next/navigation";

// The old last step of sign-up (pick artists). First-run setup at /setup now covers it, one
// page per part of the profile; this address is kept so old links and open tabs land there.
export default function WelcomePage() {
  redirect("/setup");
}
