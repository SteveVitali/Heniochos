// T21 AC9, T23, T24 and T72 AC2: the ledger's kit cases hold over the real registry, its construction
// refuses a missing store, its adoption commits the bare loop's groups through a run writer, the store
// conformance suite holds as a scenario over the memory store and over SQLite, the checker kills one
// seeded corruption per invariant, and S4 runs both knobs and the per-group limit. S0 and S1 are the CI
// side's; S6 is a live leg LV-11's CI-11a runs through the live hook, so here the report is blocked,
// never passed.
import { LEDGER_INVARIANTS } from "@heniochos/ledger";
import {
  type ConformanceReport,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { LEDGER_CASES, LIVE_CASES, kit } from "./kit.js";
import { LEDGER_PROJECTION_CASES } from "./projection-cases.js";
import { WAIT_CASES, waitAdoption } from "./wait-cases.js";

/** The two stage cases' bound (ADR-333, raised from 60 s for host load; every time is still recorded). */
const KIT_STAGE_CASE_TIMEOUT_MS = 240_000;
/** The wait-seams case's bound (ADR-333, raised from 30 s for host load). */
const WAIT_SEAMS_CASE_TIMEOUT_MS = 120_000;

describe("the ledger kit", () => {
  it(
    "passes S2, S3 and S4 over the bare loop, and stays blocked on S6 until a live leg runs it",
    async () => {
      const report: ConformanceReport = await runStandalone(kit, {
        subject: { version: "0.3.0", implDigest: `sha256:${"1".repeat(64)}` },
        stages: {
          S0: [{ name: "s0.fixture", outcome: "passed" }],
          S1: [{ name: "s1.fixture", outcome: "passed" }],
        },
        probe: () => [{ name: "s2.module-load", outcome: "passed" }],
      });
      expect(validateConformanceReport(report).ok).toBe(true);
      expect([
        report.stages.S2.outcome,
        report.stages.S3.outcome,
        report.stages.S4.outcome,
      ]).toEqual(["passed", "passed", "passed"]);
      expect(report.stages.S3.details.filter((d) => d.outcome !== "passed")).toEqual([]);
      for (const c of [...LEDGER_CASES.map((x) => x.id), "s3.refusal deps.store"]) {
        expect(
          report.stages.S3.details.some((d) => d.name.startsWith(c) && d.outcome === "passed"),
          c,
        ).toBe(true);
      }
      // The one suite, over the memory store and over SQLite, each its own passing scenario.
      for (const c of [
        "passes-the-store-conformance-suite",
        "passes-the-store-conformance-suite-on-sqlite",
      ]) {
        expect(
          report.stages.S3.details.some((d) => d.name === c && d.outcome === "passed"),
          c,
        ).toBe(true);
      }
      expect(report.knobs.map((k) => `${k.kind} ${k.name} ${k.outcome}`).sort()).toEqual([
        "knob extensions passed",
        "knob workers passed",
        "limit maxEventsPerGroup passed",
      ]);
      expect([report.stages.S6.outcome, report.summary.status]).toEqual(["not-run", "blocked"]);
      // T72: T38's projection cases, and the checker killing one seeded corruption per invariant.
      for (const c of [
        ...LEDGER_PROJECTION_CASES.map((x) => x.id),
        "s3.mutant original",
        ...LEDGER_INVARIANTS.map((i) => `s3.mutant ${i.id}`),
      ]) {
        expect(
          report.stages.S3.details.some((d) => d.name.startsWith(c) && d.outcome === "passed"),
          c,
        ).toBe(true);
      }
    },
    KIT_STAGE_CASE_TIMEOUT_MS,
  );

  it(
    "registers S6 for LV-11's CI-11a against the disk store, each live case holding when run, and never passes S6 offline",
    async () => {
      expect(kit.live?.map((s) => s.id)).toEqual([
        "ci-11a.store-conformance-on-disk",
        "ci-11a.checker-and-byte-scan-on-disk",
      ]);
      for (const c of LIVE_CASES) {
        const checks = await c.run(undefined as never);
        expect(
          checks.filter((x) => !x.holds).map((x) => x.name),
          c.id,
        ).toEqual([]);
        expect(checks.length, c.id).toBeGreaterThan(0);
      }
      const report = await runStandalone(kit, {
        subject: { version: "0.12.0", implDigest: `sha256:${"1".repeat(64)}` },
        probe: () => [{ name: "s2.module-load", outcome: "passed" }],
      });
      expect(report.stages.S6).toMatchObject({
        required: true,
        outcome: "not-run",
        details: [
          { name: "s6.live", outcome: "not-run", notRun: "blocked", reason: "live-leg-not-run" },
        ],
      });
    },
    KIT_STAGE_CASE_TIMEOUT_MS,
  );

  it(
    "stages T42's wait seams: the adoption in S2 and each wait case in S3 (REQ-RUN-633)",
    async () => {
      expect(await waitAdoption()).toBe(true);
      const report = await runStandalone(kit, {
        subject: { version: "0.8.0", implDigest: `sha256:${"1".repeat(64)}` },
        probe: () => [{ name: "s2.module-load", outcome: "passed" }],
      });
      expect(report.stages.S2.details.find((d) => d.name === "s2.bare-loop")?.outcome).toBe(
        "passed",
      );
      expect(WAIT_CASES.map((c) => c.id)).toEqual([
        "admits-the-c0-triggers-and-refuses-later-kinds",
        "takes-the-approval-deadline-as-the-ttl-and-holds-every-other-wait",
        "refuses-a-long-hitl-profile-with-sd-199",
        "lists-parked-lineage-live-and-unproven-runs-without-advancing-them",
      ]);
      for (const c of WAIT_CASES) {
        expect(
          report.stages.S3.details
            .filter((d) => d.name.startsWith(c.id))
            .every((d) => d.outcome === "passed") &&
            report.stages.S3.details.some((d) => d.name.startsWith(c.id)),
          c.id,
        ).toBe(true);
      }
    },
    WAIT_SEAMS_CASE_TIMEOUT_MS,
  );
});
