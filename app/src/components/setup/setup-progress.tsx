import Link from "next/link";
import { setupProgress, type SetupStepId } from "@/lib/setup-steps";
import RememberStep from "./remember-step";

// The strip at the top of every setup page: Back, "Step 2 of 6" and a bar that fills up.
export default function SetupProgress({ step }: { step: SetupStepId }) {
  const { number, total, backHref } = setupProgress(step);
  return (
    <div className="flex flex-col gap-2">
      <RememberStep step={step} />
      <div className="flex items-center justify-between text-sm opacity-70">
        {backHref ? (
          <Link href={backHref} className="underline">
            ← Back
          </Link>
        ) : (
          <span />
        )}
        <span>
          Step {number} of {total}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Profile setup"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={number}
        className="h-1.5 overflow-hidden rounded-full bg-foreground/15"
      >
        <div className="h-full rounded-full bg-accent" style={{ width: `${(number / total) * 100}%` }} />
      </div>
    </div>
  );
}
