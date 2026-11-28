// T90b deliverable 5 (T90 AC7 (moved); REQ-KRN-446's Linux half; REQ-ARCH-1502 (2); ADR-289): the Linux
// half's routing over testkit's built helpers, keyed apart from REQ-KRN-446's own status because
// `roundOneExit` holds one status per requirement. An obligation on LV-12's recorded-stream host cell
// stays open on the macOS fixture's readout; with no Linux platform claimed, the round-one exit accepts
// the half `platform-held` beside the macOS claim; a Linux platform whose LV-12 leg did not pass is
// refused. These are invariants of the helpers, never a living record's value (BM-TEST-01).
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";

const testkit = await import(join(REPO_ROOT, "packages/testkit/dist/index.js"));
const HALF = "REQ-KRN-446#linux";
const REQUIRED = { leg: "LV-12", kind: "HOST", gate: "GATE-LIVE-1", layer: "live-executed" };
/** A synthetic readout: no observation date, epoch zero. */
const readout = (over) => ({
  ...REQUIRED,
  report: `sha256:${"a".repeat(64)}`,
  at: new Date(0).toISOString(),
  outcome: "passed",
  ...over,
});
const MACOS = { platform: "macos-14.4-arm64", legs: [{ leg: "LV-01", outcome: "passed" }] };

describe("REQ-KRN-446's Linux half (T90b AC5; REQ-ARCH-1502 (2))", () => {
  it("stays open on macOS evidence: the fixture's readout and the macOS composed leg never read it", () => {
    let o = testkit.openObligation("D-T90b-linux", [HALF], REQUIRED);
    o = testkit.attachReadout(o, readout({ layer: "fixture-verified" }));
    o = testkit.attachReadout(o, readout({ leg: "LV-01", kind: "COMPOSED", gate: "GATE-LIVE-0" }));
    expect(testkit.obligationStatus(o)).toEqual({ status: "open" });
    expect(testkit.obligationStatus(testkit.attachReadout(o, readout({}))).status).toBe("read");
  });

  it("is accepted platform-held with no Linux claim, beside REQ-KRN-446's own macOS status", () => {
    const exit = testkit.roundOneExit(
      [
        ["REQ-KRN-446", "pass"],
        [HALF, "platform-held"],
      ],
      [MACOS],
    );
    expect(exit.ok).toBe(true);
    expect([...exit.value.perRequirement]).toEqual([
      ["REQ-KRN-446", "pass"],
      [HALF, "platform-held"],
    ]);
    expect(exit.value.platformsClaimed).toEqual(["macos-14.4-arm64"]);
    // Keyed as REQ-KRN-446 itself, the half would contradict its macOS claim: one status per requirement.
    const one = testkit.roundOneExit(
      [
        ["REQ-KRN-446", "pass"],
        ["REQ-KRN-446", "platform-held"],
      ],
      [MACOS],
    );
    expect(one.ok ? [] : one.error.map((i) => i.code)).toEqual(["exit_requirement_repeated"]);
  });

  it("refuses a Linux platform whose LV-12 leg did not pass", () => {
    const linux = { platform: "linux-recorded-image", legs: [{ leg: "LV-12", outcome: "failed" }] };
    const exit = testkit.roundOneExit([[HALF, "pass"]], [MACOS, linux]);
    expect(exit.ok ? [] : exit.error.map((i) => i.code)).toEqual(["platform_leg_not_passed"]);
  });
});
