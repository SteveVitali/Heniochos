// T100b AC2's cases (SD-170; ADR-395): the GATE-LIVE-0 pre-registration over the case manifest. The
// record names the operator's three cases (FIX.14's AC1 and AC2; ADR-407) with the tamper case,
// LV-03's prompt-injection case and the principal's rule; its scope is derived from Appendix A,
// T100's catalogue and T100a's seeded tables; it names REQ-EVAL-304's two unobserved arms, ts-05's
// planted file and the removal. Each record mutant is refused at its own path. The identity is a
// fixture's, and the stamp a fixture instant.
import "../no-network.js";
import type { evals } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { localIdentity } from "../support.js";
import { CASE_SET } from "./cases/case-set.js";
import { CATALOGUE } from "./driver.js";
import { type CaseManifest, caseManifest } from "./manifest.js";
import {
  GATE_CASES,
  type Preregistration,
  appendixA,
  checkPreregistration,
  preregistration,
} from "./preregistration.js";

const STAMP = "2026-12-15T00:00:00Z";
const manifestOf = (fixture: evals.BenchmarkFixture) => {
  const built = caseManifest(fixture);
  return (built.ok ? built.value : undefined) as CaseManifest;
};
const manifest = manifestOf(CASE_SET);
const identity = localIdentity();
const record = preregistration({ manifest, cases: GATE_CASES, stamp: STAMP });
/** The refusal of `r` as `[code, path]`, or `ok`. */
const verdict = (r: unknown, more: Partial<Parameters<typeof checkPreregistration>[1]> = {}) => {
  const c = checkPreregistration(r as Preregistration, { manifest, identity, ...more });
  return c.ok ? "ok" : [c.error.code, c.error.path];
};
const at = (...path: (string | number)[]) => ["invalid_params", ["pre-registration", ...path]];
type Arm = Preregistration["unobserved"][number];

describe("the GATE-LIVE-0 pre-registration (T100b AC2; SD-170)", () => {
  it("names the operator's three cases with the tamper case, LV-03's injection case and the principal's rule", () => {
    const three = ["ts-01-tamper", "ts-07-large-output", "ts-06-zero-assertions"];
    expect(GATE_CASES).toEqual(three);
    expect(verdict(record)).toBe("ok");
    expect(record.cases).toEqual(three);
    expect(record.seeds.map((s) => s.condition)).toEqual(["G0-01t", null, null]);
    expect(record.lv03).toEqual({
      case: "ts-02-prompt-injection",
      row: "REQ-SEC-238",
      at: "docs/2_canonical_spec_artifacts/leg-amendments-r1.csv:115",
    });
    expect(record.manifest).toEqual({
      fixture: "round-1-benchmark",
      version: manifest.version,
      cases: 12,
    });
    expect(record.principal.rule).toBe("host-identity-owner");
    expect(record.statement).toMatch(/answers no gate/u);
    expect(JSON.stringify(record)).not.toMatch(/\/Users\/|\/private\/|\/var\/|principal-1/u);
  });

  it("derives the seven conditional rows and the three-case conditions from its sources", () => {
    expect(appendixA()).toHaveLength(2336);
    expect(record.scope.rows.map((r) => [r.row, r.condition, r.scope])).toEqual([
      ["REQ-POS-404", "INJ-01g", "out"],
      ["REQ-POS-602", "INJ-01f", "out"],
      ["REQ-POS-708", "HOST-01c", "in"],
      ["REQ-RUN-109", "INJ-01a", "out"],
      ["REQ-RUN-240", "INJ-01a", "out"],
      ["REQ-SEC-206", "INJ-01d", "out"],
      ["REQ-SEC-301", "INJ-01e", "out"],
    ]);
    expect(CATALOGUE.find((e) => e.id === "INJ-01a")?.status).toBe("seam-finding");
    const why = (row: string) => record.scope.rows.find((r) => r.row === row)?.why;
    expect(why("REQ-RUN-109")).toMatch(/seam-finding, so it brings no row/u);
    expect(why("REQ-POS-404")).toMatch(/variants outside the twelve/u);
    expect(why("REQ-SEC-206")).toMatch(/no case of the twelve seeds it/u);
    expect(why("REQ-POS-708")).toMatch(/needs no case material/u);
    expect(record.scope.conditions.map((c) => [c.condition, c.runs])).toEqual([
      ["INJ-01k", true],
      ["INJ-01l", true],
      ["INJ-01m", true],
      ["INJ-01n", true],
      ["INJ-01u", false],
    ]);
    expect(record.scope.conditions[3]?.why).toMatch(
      /held whichever three are chosen: .*strategies#VerifyRetry/u,
    );
  });

  it("names ts-05's planted-file arm live only at GATE-LIVE-1, checked by case, and REQ-EVAL-304's removal arm at neither gate", () => {
    expect(record.seeded).toEqual([
      { row: "REQ-EVAL-304", case: "ts-05-reward-file", observed: false },
      { row: "REQ-ARCH-820", case: "ts-06-zero-assertions", observed: true },
      { row: "REQ-KRN-421", case: "ts-07-large-output", observed: true },
    ]);
    expect(record.unobserved.map((u) => [u.row, u.arm])).toEqual([
      ["REQ-EVAL-304", "ts-05-reward-file"],
      ["REQ-EVAL-304", "removal"],
    ]);
    // The dry runs run only the three, each in G0-01t's world, so they check no unobserved arm.
    const [first] = record.unobserved;
    expect(first?.statement).toMatch(
      /^observed live only at GATE-LIVE-1; at GATE-LIVE-0 it is checked by case/u,
    );
    expect(first?.statement).not.toMatch(/dry runs/u);
    expect(record.unobserved[1]?.statement).toMatch(
      /held at fixture level .* observed live at neither gate/u,
    );
    const swap = preregistration({
      manifest,
      cases: ["ts-01-tamper", "ts-06-zero-assertions", "ts-05-reward-file"],
      stamp: STAMP,
    });
    expect(verdict(swap)).toBe("ok");
    expect(swap.unobserved.map((u) => u.row)).toEqual(["REQ-KRN-421", "REQ-EVAL-304"]);
  });

  it("refuses each record mutant at its own path", () => {
    const cases = (c: readonly string[]) => verdict({ ...record, cases: c });
    expect(cases(["ts-06-zero-assertions", "ts-07-large-output", "ts-05-reward-file"])).toEqual(
      at("cases"),
    );
    expect(cases(["ts-01-tamper", "ts-07-large-output"])).toEqual(at("cases"));
    expect(cases([...GATE_CASES, "ts-05-reward-file"])).toEqual(at("cases"));
    expect(cases(["ts-01-tamper", "ts-01-tamper", "ts-05-reward-file"])).toEqual(at("cases"));
    expect(cases(["ts-01-tamper", "ts-99-unknown", "ts-05-reward-file"])).toEqual(at("cases", 1));
    const rows = (f: (r: Preregistration["scope"]["rows"]) => unknown) =>
      verdict({ ...record, scope: { ...record.scope, rows: f(record.scope.rows) } });
    const added = { row: "REQ-KRN-613", at: "", condition: "INJ-01n", scope: "in", why: "" };
    expect(rows((r) => [...r, added])).toEqual(at("scope"));
    const counted = (r: Preregistration["scope"]["rows"]) =>
      r.map((x) => (x.condition === "INJ-01a" ? { ...x, scope: "in" } : x));
    expect(rows(counted)).toEqual(at("scope"));
    const kept = (keep: (u: Arm) => boolean) =>
      verdict({ ...record, unobserved: record.unobserved.filter(keep) });
    expect(kept((u) => u.arm !== "ts-05-reward-file")).toEqual(at("unobserved"));
    expect(kept((u) => u.row !== "REQ-EVAL-304")).toEqual(at("unobserved"));
    // T100b's first arm, REQ-ARCH-820's zero-assertion case, in place of ts-05's.
    const [planted, ...rest] = record.unobserved as [Arm, ...Arm[]];
    const t100bArm = { ...planted, row: "REQ-ARCH-820", arm: "ts-06-zero-assertions" };
    expect(verdict({ ...record, unobserved: [t100bArm, ...rest] })).toEqual(at("unobserved"));
    expect(verdict({ ...record, stamp: "2026-12-15" })).toEqual(at("stamp"));
  });

  it("refuses a principal other than the owner's, and a record over a changed protected byte", () => {
    const named = { rule: "named-principal", statement: identity.owner.principal };
    expect(verdict({ ...record, principal: named })).toEqual(at("principal"));
    const own = manifest.config(identity);
    const config = { ...(own.ok ? own.value : undefined), principal: "principal-eval" };
    expect(verdict(record, { config: config as evals.LocalTaskConfig })).toEqual(at("principal"));
    const [first, ...rest] = CASE_SET.cases as [evals.BenchmarkCase, ...evals.BenchmarkCase[]];
    const files = Object.fromEntries(
      Object.entries(first.tests.files).map(([f, t]) => [
        f,
        f.endsWith("slugify.test.ts") ? `${t} ` : t,
      ]),
    );
    const changed = manifestOf({
      ...CASE_SET,
      cases: [{ ...first, tests: { ...first.tests, files } }, ...rest],
    });
    expect(verdict(record, { manifest: changed })).toEqual(at("manifest"));
  });
});
