// T86 AC6 (REQ-ARCH-116; SD-159; ADR-281): read-only measurement over a fixture run store, with T21's
// kind registry at append. `evals` keeps `contracts` as its only dependency, and only the effects and
// budget suites may hold a ledger devDependency (SD-080), so the binding is checked here, over the
// built packages: scoring leaves every subject-run record byte-identical, the score is appended to
// the scoring run as `evals.score.recorded` under the `evals` producer, and a run-owned kind from the
// measurement plane is refused by the registry.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";

const contracts = await import(join(REPO_ROOT, "packages/contracts/dist/index.js"));
const ledger = await import(join(REPO_ROOT, "packages/ledger/dist/index.js"));
const testkit = await import(join(REPO_ROOT, "packages/testkit/dist/index.js"));
const evals = await import(join(REPO_ROOT, "packages/evals/dist/index.js"));

const H = (c) => `sha256:${c.repeat(64)}`;
const SCOPE = { deployment: "local", tenant: "local", store: "local", storeEpoch: 0 };
const SUBJECT = { scope: SCOPE, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a71" };
const SCORING = { scope: SCOPE, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a72" };
const DECLARATION = {
  scorer: { id: "@heniochos/evals#testCommand", version: "1.0.0" },
  scale: { kind: "binary" },
  direction: "higher",
  gating: true,
  threshold: true,
};
const CASE = { schema: { id: "heniochos/case@1", digest: H("c") }, digest: H("1") };

/** Every event of `run`, each by the digest of its canonical form. */
async function snapshot(store, run) {
  const out = [];
  for await (const e of store.events(run)) {
    out.push(contracts.digest(e).value);
  }
  return out;
}

describe("read-only measurement over a fixture run store (T86 AC6)", () => {
  it("leaves the subject run byte-identical and appends only evals-owned kinds, refused otherwise by T21's registry", async () => {
    const store = testkit.createFakeLedger({ scope: SCOPE });
    const receipt = await store.sink(SUBJECT).append([
      {
        kind: "_app.model.completed",
        schema: { id: "heniochos/app/model-completed@1", digest: H("a") },
        payload: { text: "done" },
      },
      {
        kind: "_app.run.ended",
        schema: { id: "heniochos/app/run-ended@1", digest: H("a") },
        payload: { outcome: "completed", steps: 1 },
      },
    ]);
    const terminal = { run: SUBJECT, seq: receipt.last, hash: receipt.head.hash };
    const before = await snapshot(store, SUBJECT);
    const sink = ledger.createValidatingSink(
      { producer: { part: "evals" }, conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a73" },
      { sink: store.sink(SCORING) },
    );
    const address = evals.declarationDigest(DECLARATION).value;
    const scorer = {
      identity: { kind: DECLARATION.scorer.id, version: DECLARATION.scorer.version },
      score: async (subject) => ({
        kind: "scored",
        target: subject.case,
        scale: { schema: evals.MEASUREMENT_SCHEMAS.declaration, digest: address },
        raw: { kind: "assertion", value: true },
        evidence: [
          { stream: { kind: "run", ref: SUBJECT }, seq: terminal.seq, hash: terminal.hash },
        ],
      }),
    };
    const measurement = evals.createMeasurement(
      { declarations: [DECLARATION] },
      { reader: store, sink },
    );
    const subject = {
      trial: { scope: SCOPE, trial: "trial-1", subject: SUBJECT, scoring: [] },
      case: CASE,
      subject: { run: SUBJECT, terminal },
      evidence: [],
    };
    const record = await measurement.score(scorer, subject);
    expect(record.outcome.kind).toBe("scored");
    await measurement.record(record, terminal);

    expect(before).toHaveLength(2);
    expect(await snapshot(store, SUBJECT)).toEqual(before);
    const appended = [];
    for await (const e of store.events(SCORING)) {
      appended.push(e);
    }
    expect(appended.map((e) => e.kind)).toEqual(["evals.score.recorded"]);
    expect(sink.registry.get("evals.score.recorded")?.ownerPart).toBe("evals");
    expect(appended[0].payload).toMatchObject({ outcome: "scored", target: terminal });

    // A run-owned kind under the measurement plane's producer is refused by the registry, before any write.
    const started = {
      kind: "ledger.run.started",
      schema: { id: "heniochos/ledger/run-started@1", digest: H("a") },
      payload: {},
    };
    for (const draft of [started, { ...started, kind: "model.call.requested" }]) {
      const refused = await sink.append([draft]).then(
        () => "admitted",
        (e) => e.refusal?.code,
      );
      expect(refused, draft.kind).toBe("owner_mismatch");
    }
    expect(await snapshot(store, SCORING)).toHaveLength(1);
    // And the score kind under another part's producer is refused the same way.
    const kernel = ledger.createValidatingSink(
      { producer: { part: "kernel" }, conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a73" },
      { sink: store.sink(SCORING) },
    );
    const draft = {
      kind: "evals.score.recorded",
      schema: evals.MEASUREMENT_SCHEMAS.scoreRecorded,
      payload: appended[0].payload,
    };
    expect(
      await kernel.append([draft]).then(
        () => "admitted",
        (e) => e.refusal?.code,
      ),
    ).toBe("owner_mismatch");
  });
});
