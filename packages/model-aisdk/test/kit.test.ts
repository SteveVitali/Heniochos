// The model kit (T45 AC3–AC5, AC9; D-T35-1, D-T44-1) and the upgrade check (REQ-KRN-315: the kit runs on
// every adopted-package upgrade). The adopted provider packages are this package's only third-party
// dependencies, so an upgrade changes its lock entries and turbo re-runs this suite; the check first holds
// the installed versions to the declared exact pins (an upgrade must move `AISDK_ADOPTION` with them, which
// changes the backend's implementation digest), then runs the kit through T19's runner. S0 and S1 are the
// CI side's (CI-11a), supplied here as fixtures; S6 is the live leg's (LV-09), not-run here.
import "./no-network.js";
import { createRequire } from "node:module";
import { AISDK_ADOPTION } from "@heniochos/model-aisdk";
import {
  type ConformanceReport,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { MODEL_CASES, PROVIDER_CASES, recordedEvidence } from "./cases.js";
import { RECORDED, TEXT } from "./fixtures/kit.fixture.js";
import { kit } from "./kit.js";
import { OFFLINE_CASES } from "./offline.js";
import { BACKEND_CASES } from "./parity.js";

const pkg = createRequire(import.meta.url)("../package.json") as {
  version: string;
  dependencies: Record<string, string>;
};

describe("the upgrade check", () => {
  it("holds the installed provider packages to the exact pins the backend declares", () => {
    const req = createRequire(import.meta.url);
    expect(pkg.dependencies).toEqual(AISDK_ADOPTION.packages);
    for (const [name, version] of Object.entries(AISDK_ADOPTION.packages)) {
      expect((req(`${name}/package.json`) as { version: string }).version, name).toBe(version);
    }
  });
});

describe("the model kit", () => {
  it("passes S2, S3 and S4 over the bare loop, with T35's, T44's, the backend and the offline cases by name", async () => {
    const report: ConformanceReport = await runStandalone(kit, {
      subject: { version: pkg.version, implDigest: `sha256:${"4".repeat(64)}` },
      stages: {
        S0: [{ name: "s0.fixture", outcome: "passed" }],
        S1: [{ name: "s1.fixture", outcome: "passed" }],
      },
      probe: () => [{ name: "s2.module-load", outcome: "passed" }],
    });
    expect(validateConformanceReport(report).ok).toBe(true);
    for (const s of ["S2", "S3", "S4"] as const) {
      expect(
        report.stages[s].details.filter((d) => d.outcome !== "passed"),
        s,
      ).toEqual([]);
    }
    expect(report.stages.S2.details.map((d) => d.name).sort()).toEqual([
      "s2.bare-loop",
      "s2.module-load",
      "s2.plain-library",
    ]);
    for (const c of [...MODEL_CASES, ...PROVIDER_CASES, ...BACKEND_CASES, ...OFFLINE_CASES]) {
      expect(
        report.stages.S3.details.some((d) => d.name === c.id && d.outcome === "passed"),
        c.id,
      ).toBe(true);
    }
    for (const r of ["config.endpoint", "config.backend", "deps.fetch", "deps.identify"]) {
      expect(
        report.stages.S3.details.some(
          (d) => d.name === `s3.refusal ${r}` && d.outcome === "passed",
        ),
        r,
      ).toBe(true);
    }
    expect(report.knobs.map((k) => `${k.name} ${k.outcome}`).sort()).toEqual([
      "backend passed",
      "capabilities passed",
      "endpoint passed",
      "prices passed",
    ]);
    expect(report.summary.required).toEqual(["S0", "S1", "S2", "S3", "S4", "S6"]);
    expect([report.stages.S6.outcome, report.stages.S6.details[0]?.reason]).toEqual([
      "not-run",
      "live-leg-not-run",
    ]);
    expect(report.summary.status).not.toBe("passed");
  }, 180_000);
  it("runs the real-provider case over recorded exchanges only: none here, so it has nothing to run", async () => {
    expect(RECORDED).toEqual([]);
    const c = recordedEvidence([TEXT]);
    expect([c.mode, (await c.run(undefined as never)).length]).toEqual(["real-provider", 0]);
  });
});
