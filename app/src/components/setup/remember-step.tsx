"use client";

import { useEffect } from "react";
import { SETUP_STEP_COOKIE, type SetupStepId } from "@/lib/setup-steps";

// Notes which setup page the person has reached, so that closing the tab and coming back
// (or tapping an old link into the app) resumes here and not at the first page. It is only
// a bookmark: the value is one of a fixed list of page names and nothing trusts it.
export default function RememberStep({ step }: { step: SetupStepId }) {
  useEffect(() => {
    document.cookie = `${SETUP_STEP_COOKIE}=${step}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
  }, [step]);
  return null;
}
