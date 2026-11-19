// T50 deliverable 7 (REQ-PLAT-423): the keystore kit runs through T19's runner over the bare loop. S2's
// adoption, every S3 case and every S4 knob pass by name; S6, the LV-08 leg's, is wired with a live
// scenario per port case and reads not-run without the leg's hook, so the report is not a pass.
import {
  type ConformanceReport,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { KEYSTORE_CASES, PORT_CASES } from "./cases.js";
import { kit } from "./kit.js";

describe("the keystore kit", () => {
  it("passes S2's adoption, every S3 case and every S4 knob, and reports S6 not-run until the LV-08 leg", async () => {
    const report: ConformanceReport = await runStandalone(kit, {
      subject: { version: "0.2.0", implDigest: `sha256:${"6".repeat(64)}` },
      stages: {
        S0: [{ name: "s0.fixture", outcome: "passed" }],
        S1: [{ name: "s1.fixture", outcome: "passed" }],
      },
      probe: () => [{ name: "s2.module-load", outcome: "passed" }],
    });
    expect(validateConformanceReport(report).ok).toBe(true);
    expect(
      [
        ...report.stages.S2.details,
        ...report.stages.S3.details,
        ...report.stages.S4.details,
      ].filter((d) => d.outcome === "failed"),
    ).toEqual([]);
    for (const c of KEYSTORE_CASES) {
      expect(
        report.stages.S3.details.some((d) => d.name === c.id && d.outcome === "passed"),
        c.id,
      ).toBe(true);
    }
    for (const id of [
      "keystore.first-write-evidence",
      "keystore.secrets",
      "keystore.destroy",
      "keystore.ratchet-copy",
      "keystore.receipts",
      "keystore.masters",
      "keystore.backup-restore",
    ]) {
      expect(
        KEYSTORE_CASES.map((c) => c.id),
        id,
      ).toContain(id);
    }
    expect(report.knobs.map((k) => [k.name, k.outcome])).toEqual([
      ["dir", "passed"],
      ["custodyDir", "passed"],
      ["backup", "passed"],
      ["provider", "passed"],
    ]);
    expect([report.stages.S2.outcome, report.stages.S3.outcome, report.stages.S4.outcome]).toEqual([
      "passed",
      "passed",
      "passed",
    ]);
    expect(report.stages.S6).toMatchObject({
      required: true,
      outcome: "not-run",
      details: [
        { name: "s6.live", outcome: "not-run", notRun: "blocked", reason: "live-leg-not-run" },
      ],
    });
    expect(kit.live?.map((s) => s.id)).toEqual(PORT_CASES.map((c) => `lv08.${c.id}`));
    expect(report.summary.status).not.toBe("passed");
  }, 90_000);
});
