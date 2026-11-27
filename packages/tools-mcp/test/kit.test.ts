import "./no-network.js";
// T82c AC1 (REQ-KRN-405; ADR-274): the tools-mcp kit passes S2 to S4 through T19's runner over the bare
// loop. S2's plain-library check covers the construction, which never loads the client library, and
// the adoption completes one MCP call decided by the adopter's own port. Every S3 case passes by name,
// each required key and seam is refused with a typed refusal at a path, and every knob and limit takes
// effect. Removing the adopter's call, deciding it by the loop's own decision point, or dropping one
// required key's refusal fails the kit. S0 and S1 are the CI side's, which krn-221 runs.
import { type HeniochosError, RefusedError } from "@heniochos/contracts";
import {
  type ConformanceReport,
  type StandaloneKit,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import type { McpServerConfig } from "@heniochos/tools-mcp";
import { describe, expect, it } from "vitest";
import { type AdopterOptions, adopt } from "./adopter.js";
import { CONFIG, type KitDeps, construct, kitDeps } from "./construct.js";
import { MCP_CASES } from "./kit-cases.js";
import { kit } from "./kit.js";
import { memoryServer } from "./memory.js";

type Kit = StandaloneKit<McpServerConfig, KitDeps>;
const run = (k: Kit): Promise<ConformanceReport> =>
  runStandalone(k, {
    subject: { version: "0.1.0", implDigest: `sha256:${"7".repeat(64)}` },
    stages: {
      S0: [{ name: "s0.fixture", outcome: "passed" }],
      S1: [{ name: "s1.fixture", outcome: "passed" }],
    },
    probe: () => [{ name: "s2.module-load", outcome: "passed" }],
  });
const detail = (r: ConformanceReport, name: string) =>
  [...r.stages.S2.details, ...r.stages.S3.details].find((d) => d.name === name);
/** The kit with the adopter changed, and only S2 and S3's obligatory cases left to run. */
const adopting = (options: AdopterOptions): Kit => ({
  ...kit,
  adopt: (seams) => adopt(seams, options),
  scenarios: [],
  knobs: [],
  limits: [],
});
/** The refusal `construct` throws for `config` and `deps`. */
function refusalOf(config: McpServerConfig, deps: KitDeps) {
  try {
    construct(config, deps);
  } catch (e) {
    return e instanceof RefusedError ? (e as HeniochosError & { refusal: object }).refusal : e;
  }
  return undefined;
}
const HEAVY = 120_000;

describe("the tools-mcp kit (T82c AC1)", () => {
  it(
    "passes S2 to S4 with every case by name, each required key and seam refused, and every knob and limit effective",
    async () => {
      const report = await run(kit);
      expect(validateConformanceReport(report).ok).toBe(true);
      const failing = (["S2", "S3", "S4"] as const).flatMap((s) =>
        report.stages[s].details.filter((d) => d.outcome !== "passed").map((d) => `${s} ${d.name}`),
      );
      expect(failing).toEqual([]);
      expect(report.stages.S2.details.map((d) => d.name)).toEqual([
        "s2.plain-library",
        "s2.bare-loop",
        "s2.module-load",
      ]);
      const ids = [
        ...MCP_CASES.map((c) => c.id),
        "s3.refusal config.id",
        "s3.refusal config.transport",
        "s3.refusal deps.exec",
        "s3.teardown",
        "s3.namespace-and-envelope",
      ];
      for (const id of ids) {
        expect(detail(report, id)?.outcome, id).toBe("passed");
      }
      expect(report.knobs.map((k) => `${k.kind} ${k.name} ${k.outcome}`).sort()).toEqual([
        "knob credentialIdentity passed",
        "knob id passed",
        "knob mapping passed",
        "knob protocol passed",
        "knob required passed",
        "knob roots passed",
        "knob timeouts passed",
        "knob transport passed",
        "limit listTtlMs passed",
        "limit timeouts.callMs passed",
      ]);
      expect([report.stages.S6.outcome, report.summary.status]).toEqual(["not-run", "passed"]);
    },
    HEAVY,
  );

  it("refuses each required key and the session seam with the client's code at a path", () => {
    const { deps } = kitDeps({ sink: { append: async () => ({}) as never } }, memoryServer({}));
    const { id: _id, ...noId } = CONFIG;
    const { transport: _transport, ...noTransport } = CONFIG;
    const { exec: _exec, ...noExec } = deps;
    expect(refusalOf(noId as McpServerConfig, deps)).toMatchObject({
      code: "config_invalid",
      path: ["id"],
    });
    expect(refusalOf(noTransport as McpServerConfig, deps)).toMatchObject({
      code: "config_invalid",
      path: ["transport"],
    });
    expect(refusalOf(CONFIG, noExec)).toMatchObject({
      code: "seam_missing",
      path: ["deps", "exec"],
    });
  });

  it(
    "fails S2's bare loop when the adopter's MCP call is removed, or decided by the loop's own decision point",
    async () => {
      const decidedByTheLoop = await run(adopting({ decide: (seams) => seams.decisions }));
      expect(detail(decidedByTheLoop, "s2.bare-loop")).toEqual({
        name: "s2.bare-loop",
        outcome: "failed",
        reason: "adoption-threw",
      });
      const noCall = await run(adopting({ call: false }));
      expect(detail(noCall, "s2.bare-loop")?.outcome).toBe("failed");
      expect(detail(noCall, "s2.plain-library")?.outcome).toBe("passed");
    },
    HEAVY,
  );

  it(
    "fails S3 when one required key's refusal is removed from the construction",
    async () => {
      const permissive: Kit = {
        ...adopting({}),
        construct: (config, deps) => construct({ ...config, id: config.id ?? "memory" }, deps),
      };
      const report = await run(permissive);
      expect(detail(report, "s3.refusal config.id")).toEqual({
        name: "s3.refusal config.id",
        outcome: "failed",
        reason: "permissive-default",
      });
    },
    HEAVY,
  );
});
