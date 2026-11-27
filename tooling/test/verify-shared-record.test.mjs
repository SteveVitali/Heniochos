// T87 AC1 (REQ-KRN-608; SD-140; ADR-282): validators and scorers share T86's one result record.
// `verify` and `evals` have no edge between them (package-graph.csv rows 31 and 43), so the
// agreement is checked here, over the built packages: every record `verify` emits, scored,
// not-scorable or errored, is admitted by `evals`' own `checkScoreRecord`, and the two parts agree on
// which validator declarations state a pass rule.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";

const evals = await import(join(REPO_ROOT, "packages/evals/dist/index.js"));
const verify = await import(join(REPO_ROOT, "packages/verify/dist/index.js"));

const H = (c) => `sha256:${c.repeat(64)}`;
const DECLARATION = {
  scorer: { id: "@heniochos/verify#testCommand", version: "0.1.0" },
  scale: { kind: "binary" },
  direction: "higher",
  gating: true,
  threshold: true,
};
const TARGET = { schema: { id: "heniochos/case@1", digest: H("c") }, digest: H("1") };
const BINDING = {
  instance: "tests-pass",
  component: { kind: "@heniochos/verify#testCommand", version: "0.1.0", implDigest: H("9") },
  configDigest: H("8"),
  onFail: "retry",
};

describe("the shared record across verify and evals (T87 AC1)", () => {
  it("evals admits each record verify emits, under the same declaration", () => {
    const observations = [
      { kind: "scored", value: { kind: "assertion", value: false } },
      { kind: "not-scorable", reason: "verifier_timeout", cause: "instrument" },
      { kind: "not-scorable", reason: "evidence_incomplete", cause: "task" },
      { kind: "errored", code: "receipt_invalid" },
    ];
    for (const o of observations) {
      const record = verify.shareRecord(DECLARATION, TARGET, o);
      expect(record.ok, o.kind).toBe(true);
      expect(evals.checkScoreRecord(record.value, [DECLARATION]), o.kind).toEqual({
        ok: true,
        value: record.value,
      });
    }
  });

  it("both parts admit a validator with a gating pass rule and refuse one without", () => {
    const stated = { declaration: DECLARATION, onNotScorable: "retry" };
    const unstated = { declaration: { ...DECLARATION, gating: false }, onNotScorable: "retry" };
    expect(evals.checkValidatorDeclaration(stated).ok).toBe(true);
    expect(verify.checkValidator({ ...BINDING, validator: stated }).ok).toBe(true);
    expect(evals.checkValidatorDeclaration(unstated).ok).toBe(false);
    expect(verify.checkValidator({ ...BINDING, validator: unstated }).ok).toBe(false);
  });
});
