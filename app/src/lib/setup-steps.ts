// First-run setup: the short pages a new account walks through before the app opens.
//
// One thing per page, in the order the finished profile shows them, and the last page is
// "What do you listen on?" (the Connect screen). By then the person has a profile they
// made, which is the moment connecting their music is most worth two minutes to them.
//
// Every page can be skipped: the point is to walk through them once, not to force answers.
// Everything here can be changed later from Edit profile.

export const SETUP_STEPS = [
  { id: "photo", href: "/setup/photo", title: "Add a photo", intro: "So friends recognise you. A picture of anything works." },
  { id: "about", href: "/setup/about", title: "Introduce yourself", intro: "Your name and a line about you, at the top of your profile." },
  { id: "artists", href: "/setup/artists", title: "Who do you listen to?", intro: "Pick up to five artists. They go on your profile and help us find people with your taste." },
  { id: "songs", href: "/setup/songs", title: "What is on repeat?", intro: "Up to four songs. They are the first thing people see on your profile, and they can play them." },
  { id: "genres", href: "/setup/genres", title: "Pick your genres", intro: "Shown as tags under your bio." },
  // The Connect screen itself. It lives at /connect because people come back to it later.
  { id: "connect", href: "/connect", title: "What do you listen on?", intro: "" },
] as const;

export type SetupStep = (typeof SETUP_STEPS)[number];
export type SetupStepId = SetupStep["id"];

/** Where setup starts, and where anything unrecognised falls back to. */
export const FIRST_SETUP_HREF = SETUP_STEPS[0].href;
/** Marks setup finished and opens the app. */
export const SETUP_DONE_HREF = "/setup/done";
/** Cookie remembering the page someone reached, so closing the tab does not start them over. */
export const SETUP_STEP_COOKIE = "setup_step";

export function findSetupStep(id: unknown): SetupStep | null {
  return SETUP_STEPS.find((s) => s.id === id) ?? null;
}

/** "Step 2 of 6" and where Back and Next lead. The last step's Next finishes setup. */
export function setupProgress(id: SetupStepId): { number: number; total: number; backHref: string | null; nextHref: string } {
  const index = SETUP_STEPS.findIndex((s) => s.id === id);
  return {
    number: index + 1,
    total: SETUP_STEPS.length,
    backHref: index > 0 ? SETUP_STEPS[index - 1].href : null,
    nextHref: index < SETUP_STEPS.length - 1 ? SETUP_STEPS[index + 1].href : SETUP_DONE_HREF,
  };
}

/** Where to resume from a remembered step. Only known steps are honoured. */
export function resumeSetupHref(remembered: unknown): string {
  return findSetupStep(remembered)?.href ?? FIRST_SETUP_HREF;
}
