// T74 AC1 and AC3 (REQ-SEC-205, -608, -709; D-T29-5, D-T30-5, D-T31-4): the authority kit runs through
// T19's runner over the bare loop. S2's adoption, S3's refusal, floor and teardown cases and every
// scenario, and S4's knobs all pass, so the report passes at C0 with S0 and S1 supplied as CI-11a
// supplies them. The standalone ports are public exports in the API report, and their consumer imports
// only `contracts`, `authority` and `testkit`.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  type ConformanceReport,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { AUTHORITY_CASES, PARSER_ADMISSION_SCENARIOS, RUNTIME_INPUTS } from "./cases.js";
import { GRANT_CASES } from "./grant-cases.js";
import { kit } from "./kit.js";
import { PORT_CASES } from "./ports.js";
import { PUBLICATION_CASES } from "./publication-cases.js";

const read = (p: string) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), "utf8");

describe("the authority kit (T74)", () => {
  it("passes S0 to S4 at C0: adoption, refusals, the floor under every runtime input, every case and every knob", async () => {
    const report: ConformanceReport = await runStandalone(kit, {
      subject: { version: "0.8.1", implDigest: `sha256:${"5".repeat(64)}` },
      stages: {
        S0: [{ name: "s0.fixture", outcome: "passed" }],
        S1: [{ name: "s1.fixture", outcome: "passed" }],
      },
      probe: () => [{ name: "s2.module-load", outcome: "passed" }],
    });
    expect(validateConformanceReport(report).ok).toBe(true);
    const failed = Object.values(report.stages).flatMap((s) =>
      s.details.filter((d) => d.outcome === "failed").map((d) => `${d.name}: ${d.reason}`),
    );
    expect(failed).toEqual([]);
    const s3 = report.stages.S3.details;
    for (const c of [...AUTHORITY_CASES, ...GRANT_CASES, ...PORT_CASES, ...PUBLICATION_CASES]) {
      expect(
        s3.some((d) => d.name === c.id && d.outcome === "passed"),
        c.id,
      ).toBe(true);
    }
    for (const id of PARSER_ADMISSION_SCENARIOS) {
      expect(
        AUTHORITY_CASES.some((c) => c.id === id),
        id,
      ).toBe(true);
    }
    expect(s3.filter((d) => d.name.startsWith("s3.refusal ")).map((d) => d.name)).toEqual([
      "s3.refusal config.roots",
      "s3.refusal deps.store",
      "s3.refusal deps.ids",
      "s3.refusal deps.header",
    ]);
    const floor = s3.filter((d) => d.name.startsWith("s3.floor "));
    expect(floor.map((d) => d.name.slice("s3.floor ".length))).toEqual(
      RUNTIME_INPUTS.map((i) => i.name),
    );
    expect(report.knobs.map((k) => [k.name, k.outcome])).toEqual(
      ["policies", "roots", "broker", "operator"].map((k) => [k, "passed"]),
    );
    expect(report.stages.S2.details.map((d) => [d.name, d.outcome])).toEqual([
      ["s2.plain-library", "passed"],
      ["s2.bare-loop", "passed"],
      ["s2.module-load", "passed"],
    ]);
    expect(report.summary).toEqual({ status: "passed", required: ["S0", "S1", "S2", "S3", "S4"] });
  }, 120_000);

  it("lists each standalone port in the API report, and its consumer imports no kernel, reference client or model SDK", () => {
    const exported = Object.keys(
      (JSON.parse(read("../api/index.api.json")) as { exports: Record<string, unknown> }).exports,
    );
    for (const name of [
      "createPolicyAuthoring",
      "PolicyAuthoring",
      "createApprovalMediator",
      "ApprovalMediator",
      "createFlowFacts",
      "FlowFacts",
      "restrictVerdict",
      "checkSignals",
      "checkRelease",
      "CLAIM_TIERS",
    ]) {
      expect(exported, name).toContain(name);
    }
    const consumer = read("./ports.ts");
    const packages = [...consumer.matchAll(/ from "([^".][^"]*)";/gu)].map((m) => m[1]);
    expect(packages.length).toBeGreaterThan(0);
    expect(
      packages.filter((p) => !/^@heniochos\/(contracts|authority|testkit)(\/|$)/u.test(p ?? "")),
    ).toEqual([]);
  });
});
