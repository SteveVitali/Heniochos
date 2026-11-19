// T17 AC8 (SD-183; spec §3.2, REQ-ARCH-1502): RoundOneExit accepts only its five statuses, claims a
// platform only when every one of its legs passed, and never renders a hold as a pass. The
// requirement ids here are synthetic; no status of a real requirement is written by this ticket.
import { describe, expect, it } from "vitest";
import { EXIT_STATUSES, renderRoundOneExit, roundOneExit } from "../src/index.js";

const mac = {
  platform: "macos-14.4-arm64",
  legs: [
    { leg: "LV-01", outcome: "passed" as const },
    { leg: "LV-11", outcome: "passed" as const },
  ],
};
const statuses = EXIT_STATUSES.map((s, i) => [`REQ-X-${i + 1}`, s] as const);
const codes = (r: ReturnType<typeof roundOneExit>) => (r.ok ? [] : r.error.map((i) => i.code));

describe("RoundOneExit (AC8)", () => {
  it("accepts each of the five statuses and a platform whose legs all passed", () => {
    const r = roundOneExit(statuses, [mac]);
    expect(r.ok).toBe(true);
    if (!r.ok) {
      return;
    }
    expect(r.value.gate).toBe("GATE-LIVE-1");
    expect([...r.value.perRequirement]).toEqual(statuses);
    expect(r.value.platformsClaimed).toEqual(["macos-14.4-arm64"]);
  });

  it("refuses any other status and a repeated requirement", () => {
    for (const other of ["passed", "PASS", "waived", "not-scorable", "fail", ""]) {
      expect(codes(roundOneExit([["REQ-X-1", other]], []))).toEqual(["exit_status_unknown"]);
    }
    expect(
      codes(
        roundOneExit(
          [
            ["REQ-X-1", "pass"],
            ["REQ-X-1", "hold"],
          ],
          [],
        ),
      ),
    ).toEqual(["exit_requirement_repeated"]);
  });

  it("refuses a platform whose leg did not pass, one with no legs, an unknown platform and a repeated one", () => {
    for (const outcome of ["failed", "not-run"] as const) {
      expect(
        codes(
          roundOneExit(statuses, [
            mac,
            { platform: "linux-ubuntu-24.04", legs: [{ leg: "LV-12", outcome }] },
          ]),
        ),
      ).toEqual(["platform_leg_not_passed"]);
    }
    expect(codes(roundOneExit(statuses, [{ platform: "linux-ubuntu-24.04", legs: [] }]))).toEqual([
      "platform_leg_not_passed",
    ]);
    expect(codes(roundOneExit(statuses, [{ ...mac, platform: "windows-11" }]))).toEqual([
      "platform_unknown",
    ]);
    expect(codes(roundOneExit(statuses, [mac, mac]))).toEqual(["platform_repeated"]);
    const linux = roundOneExit(statuses, [
      mac,
      { platform: "linux-ubuntu-24.04", legs: [{ leg: "LV-12", outcome: "passed" }] },
    ]);
    expect(linux.ok && linux.value.platformsClaimed).toEqual([
      "macos-14.4-arm64",
      "linux-ubuntu-24.04",
    ]);
  });

  it("renders every hold as hold, never as pass", () => {
    const r = roundOneExit(
      [
        ["REQ-X-2", "hold"],
        ["REQ-X-1", "pass"],
        ["REQ-X-3", "hold"],
      ],
      [],
    );
    expect(r.ok).toBe(true);
    if (!r.ok) {
      return;
    }
    const lines = renderRoundOneExit(r.value).trimEnd().split("\n");
    expect(lines).toEqual([
      "GATE-LIVE-1 round-one exit",
      "platforms claimed: none",
      "pass 1, hold 2, not-live 0, platform-held 0, release-gate 0",
      "REQ-X-1  pass",
      "REQ-X-2  hold",
      "REQ-X-3  hold",
    ]);
    for (const l of lines.filter((x) => x.startsWith("REQ-X-2") || x.startsWith("REQ-X-3"))) {
      expect(l).not.toMatch(/\bpass\b/u);
    }
  });
});
