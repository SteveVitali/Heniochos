import "./no-network.js";
// T97 deliverable 4 (REQ-SEC-445, REQ-SEC-446; D-T47-3, D-T59-5): the egress kit runs through T19's
// runner over the bare loop. S2's plain-library check and adoption pass, S3 refuses a client with no
// `append` or `keyed` seam and runs every landed case by name (T47's, T59's broker and T60's secret
// cases), and each S4 knob passes. S6, the egress proxy's live leg (LV-05, T104), reads not-run, so
// the report is not a pass.
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { RefusedError } from "@heniochos/contracts";
import { connectBroker, startEgressBroker } from "@heniochos/egress";
import {
  type ConformanceReport,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { afterEach, describe, expect, it } from "vitest";
import { BROKER_CASES } from "./broker-cases.js";
import { EGRESS_CASES } from "./cases.js";
import { SECRET_CASES } from "./secret-cases.js";
import { kit } from "./kit.js";
import { channelPair, keyed, teardown } from "./support.js";

afterEach(teardown);

describe("the egress kit (T97)", () => {
  it("passes S2, every S3 case and refusal and every S4 knob, and reports S6 not-run until LV-05", async () => {
    // The cases make their temporary roots under a root of this test's own, so no other file's count.
    const root = mkdtempSync(join(tmpdir(), "ek-"));
    const outer = process.env.TMPDIR;
    process.env.TMPDIR = root;
    let report: ConformanceReport;
    let left: string[];
    try {
      report = await runStandalone(kit, {
        subject: { version: "0.6.1", implDigest: `sha256:${"9".repeat(64)}` },
        stages: {
          S0: [{ name: "s0.fixture", outcome: "passed" }],
          S1: [{ name: "s1.fixture", outcome: "passed" }],
        },
        probe: () => [{ name: "s2.module-load", outcome: "passed" }],
      });
    } finally {
      if (outer === undefined) {
        delete process.env.TMPDIR;
      } else {
        process.env.TMPDIR = outer;
      }
      left = readdirSync(root);
      rmSync(root, { recursive: true, force: true });
    }
    expect(validateConformanceReport(report).ok).toBe(true);
    // Each case's teardown ran in the kit, as its own vitest file runs it: no temporary root is left.
    expect(left).toEqual([]);
    const failed = Object.values(report.stages)
      .flatMap((s) => s.details)
      .filter((d) => d.outcome === "failed");
    expect(failed).toEqual([]);
    const passed = (name: string) =>
      report.stages.S3.details.some((d) => d.name === name && d.outcome === "passed");
    for (const c of [...EGRESS_CASES, ...BROKER_CASES, ...SECRET_CASES]) {
      expect(passed(c.id), c.id).toBe(true);
    }
    for (const name of ["s3.refusal deps.append", "s3.refusal deps.keyed", "s3.teardown"]) {
      expect(passed(name), name).toBe(true);
    }
    expect(report.stages.S2.details.map((d) => [d.name, d.outcome])).toEqual([
      ["s2.plain-library", "passed"],
      ["s2.bare-loop", "passed"],
      ["s2.module-load", "passed"],
    ]);
    expect(report.knobs.map((k) => [k.name, k.outcome])).toEqual([
      ["listen", "passed"],
      ["restarts", "passed"],
      ["counter", "passed"],
    ]);
    expect(["S2", "S3", "S4"].map((s) => report.stages[s as "S2"].outcome)).toEqual([
      "passed",
      "passed",
      "passed",
    ]);
    expect(report.stages.S6).toMatchObject({
      required: true,
      outcome: "not-run",
      details: [{ name: "s6.live", notRun: "blocked", reason: "live-leg-not-run" }],
    });
    expect(report.summary.status).not.toBe("passed");
  }, 120_000);

  it("refuses a client or a standalone broker with no append or keyed seam seam_missing, before any frame or fork", async () => {
    const [, parent] = channelPair();
    const sent: unknown[] = [];
    parent.send = (m: unknown) => (sent.push(m), true);
    const deps = { append: async () => undefined, keyed: async (t: string) => keyed(t) };
    const refusalOf = (e: unknown) => (e instanceof RefusedError ? e.refusal : e);
    for (const name of ["append", "keyed"] as const) {
      const { [name]: _gone, ...rest } = deps;
      const client = await connectBroker(parent, {}, rest as never).then(
        () => null,
        (e: unknown) => refusalOf(e),
      );
      // The standalone broker refuses synchronously, before its fork.
      let standalone: unknown = null;
      try {
        void startEgressBroker({}, rest as never);
      } catch (e) {
        standalone = refusalOf(e);
      }
      for (const r of [client, standalone]) {
        expect(r).toMatchObject({ code: "seam_missing", path: ["deps", name] });
      }
    }
    expect(sent).toEqual([]);
  });
});
