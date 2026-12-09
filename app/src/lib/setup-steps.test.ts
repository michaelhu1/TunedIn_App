import { describe, expect, it } from "vitest";
import { FIRST_SETUP_HREF, SETUP_DONE_HREF, SETUP_STEPS, findSetupStep, resumeSetupHref, setupProgress } from "./setup-steps";

describe("setup steps", () => {
  it("ends with connecting music", () => {
    expect(SETUP_STEPS.at(-1)).toMatchObject({ id: "connect", href: "/connect" });
  });

  it("chains every step to the next and the last to the finish", () => {
    SETUP_STEPS.forEach((step, i) => {
      const p = setupProgress(step.id);
      expect(p.number).toBe(i + 1);
      expect(p.total).toBe(SETUP_STEPS.length);
      expect(p.backHref).toBe(i === 0 ? null : SETUP_STEPS[i - 1].href);
      expect(p.nextHref).toBe(i === SETUP_STEPS.length - 1 ? SETUP_DONE_HREF : SETUP_STEPS[i + 1].href);
    });
  });

  it("finds steps by id and nothing else", () => {
    expect(findSetupStep("songs")?.href).toBe("/setup/songs");
    for (const bad of ["done", "", "../home", undefined, null, 2]) expect(findSetupStep(bad)).toBeNull();
  });

  it("resumes at a remembered step, or the start", () => {
    expect(resumeSetupHref("genres")).toBe("/setup/genres");
    expect(resumeSetupHref("connect")).toBe("/connect");
    expect(resumeSetupHref("https://evil.example")).toBe(FIRST_SETUP_HREF);
    expect(resumeSetupHref(undefined)).toBe(FIRST_SETUP_HREF);
  });
});
