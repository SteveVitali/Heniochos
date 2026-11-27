// T88 over the built packages (REQ-KRN-107, REQ-KRN-108, REQ-KRN-110; AC2, AC3, AC4): the C0 strategies
// bound in the kernel as it stands, over the ledger's memory store, with T87's real completion gate
// where a run binds one. Every run is built from its definition's binding alone, through
// `selectStrategy`, by the one function `runOf`: so swapping strategies changes data, never code. Run
// start records the binding, its version, its family and the hash of its resolved knob values; one
// knob changes the hash and the knob's declared effect. Two runs that differ only in the binding share
// the execution envelope, parts, event kinds and terminal vocabulary. `verify-retry` repairs on the
// gate's retry, completes on its allow, ends `failed/verification_failed` on its final block when its
// own rounds equal the contract's, and gives up first only when its own rounds are fewer. The kernel
// has no strategies edge, and strategies no kernel edge, so the parts first meet here.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { TASK, completion, contracts, world } from "./kernel-run.mjs";

const strategies = await import(join(REPO_ROOT, "packages/strategies/dist/index.js"));
const { TOOL_LOOP_ID, VERIFY_RETRY_ID, selectStrategy } = strategies;
const binding = (id, knobs = {}) => ({ id, version: "0.1.0", knobs });
/** The tools plane a `non-exec` strategy requires; these runs propose no call, so none is reached. */
const unreached = () => {
  throw new Error("no call is proposed in these runs");
};
const TOOLS = { tools: { propose: unreached, execute: unreached, refused: unreached } };
const DECISIONS = { decisions: { context: unreached } };

/** A kernel run built from `definition` (a strategy binding, as data) alone; `deps` is the composition. */
async function runOf(w, n, definition, deps = {}) {
  const selected = selectStrategy(definition);
  if (!selected.ok) {
    throw new Error(selected.error.code);
  }
  const { strategy, binding: bound } = selected.value;
  const r = await w.run(n, { strategy, ...TOOLS, ...DECISIONS, ...deps }, bound);
  return { ...r, events: await w.events(r.run) };
}
const payloadOf = (r, kind) => r.events.find((e) => e.kind === kind)?.payload;
const terminalOf = (r) =>
  r.events.find((e) =>
    /^ledger\.run\.(completed|failed|cancelled|budget_exhausted|refused)$/u.test(e.kind),
  );
const decisionsOf = (r) =>
  r.events.filter((e) => e.kind === "verify.task.verdict").map((e) => e.payload.decision);
const purposes = (r) =>
  r.events.filter((e) => e.kind === "ledger.step.opened").map((e) => e.payload.directive.purpose);

describe("the C0 strategies in the kernel (T88 AC3): the recorded binding and the knob hash", () => {
  it("records the binding, its version, family and resolved-knob hash at run start; one knob changes the hash and its effect", async () => {
    const w = world();
    const finish = await runOf(w, 11, binding(TOOL_LOOP_ID));
    const yields = await runOf(w, 12, binding(TOOL_LOOP_ID, { onFinal: "yield" }));
    const bound = payloadOf(finish, "kernel.strategy.bound");
    expect(bound).toEqual({
      id: TOOL_LOOP_ID,
      version: "0.1.0",
      family: "tool-loop",
      knobsHash: contracts.digest({ onFinal: "finish" }).value,
      knobs: { onFinal: "finish" },
    });
    // Recorded in the header group, before the run started.
    const kinds = finish.events.map((e) => e.kind);
    expect(kinds.indexOf("kernel.strategy.bound")).toBeLessThan(
      kinds.indexOf("ledger.run.started"),
    );
    const other = payloadOf(yields, "kernel.strategy.bound");
    expect(other.knobsHash).toBe(contracts.digest({ onFinal: "yield" }).value);
    expect(other.knobsHash).not.toBe(bound.knobsHash);
    // `onFinal`'s declared effect: `ledger.turn.closed`'s directive.
    const closed = (r) =>
      r.events.filter((e) => e.kind === "ledger.turn.closed").map((e) => e.payload.directive?.kind);
    expect([closed(finish), closed(yields)]).toEqual([["finish"], ["yield_turn"]]);
    expect([finish.exit.outcome.kind, yields.exit.outcome.kind]).toEqual([
      "completed",
      "completed",
    ]);
  });
});

describe("swapping by data (T88 AC4; REQ-KRN-108)", () => {
  it("two runs that differ only in the binding share the execution envelope, parts, event kinds and terminal vocabulary", async () => {
    const w = world();
    const g = completion(w);
    const loop = await runOf(w, 21, binding(TOOL_LOOP_ID), { completion: g.factory });
    const verify = await runOf(w, 22, binding(VERIFY_RETRY_ID), { completion: g.factory });
    const envelope = (r) => payloadOf(r, "ledger.run.created").effectiveEnvelope;
    expect(envelope(verify)).toEqual(envelope(loop));
    expect(envelope(loop)).toBeDefined();
    const parts = (r) => [...new Set(r.events.map((e) => e.producer.part))].sort();
    expect(parts(verify)).toEqual(parts(loop));
    expect(verify.events.map((e) => e.kind)).toEqual(loop.events.map((e) => e.kind));
    const [a, b] = [terminalOf(loop), terminalOf(verify)];
    expect([a.kind, a.schema]).toEqual([b.kind, b.schema]);
    expect(contracts.RUN_OUTCOMES).toContain(a.kind.slice("ledger.run.".length));
    // Only the binding and the directives' own payloads differ.
    expect([loop.exit.outcome.reason, verify.exit.outcome.reason]).toEqual([
      "answered",
      "submitted",
    ]);
    const [x, y] = [
      payloadOf(loop, "kernel.strategy.bound"),
      payloadOf(verify, "kernel.strategy.bound"),
    ];
    const differing = Object.keys(x).filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k]));
    expect(differing.sort()).toEqual(["family", "id", "knobs", "knobsHash"]);
  });
});

describe("verify-retry over T87's completion gate (T88 AC2; REQ-KRN-110; D-T87-2)", () => {
  it("repairs on the gate's retry with a retry step, and completes submitted on its allow", async () => {
    const w = world();
    const g = completion(w, { passes: (round) => round >= 2 });
    const r = await runOf(w, 31, binding(VERIFY_RETRY_ID), { completion: g.factory });
    expect(r.exit.outcome).toEqual({
      kind: "completed",
      reason: "submitted",
      cause: "subject",
      verification: { required: true, status: "passed" },
    });
    expect(decisionsOf(r).map((d) => d.kind)).toEqual(["retry", "allow"]);
    expect(purposes(r)).toEqual(["main", "retry"]);
  });

  it("with its rounds equal to the contract's, the gate's final block ends the run failed/verification_failed, never strategy_gave_up", async () => {
    const w = world();
    const g = completion(w, { passes: () => false });
    const rounds = binding(VERIFY_RETRY_ID, { maxRounds: TASK.maxRounds });
    const r = await runOf(w, 32, rounds, { completion: g.factory });
    expect(r.exit.outcome).toMatchObject({
      kind: "failed",
      reason: "verification_failed",
      cause: "subject",
    });
    expect(decisionsOf(r)).toEqual([
      { kind: "retry", round: 1, rounds: 3 },
      { kind: "retry", round: 2, rounds: 3 },
      { kind: "block", blocked: "verification_failed" },
    ]);
    expect(purposes(r)).toEqual(["main", "retry", "retry"]);
  });

  it("with fewer rounds than the contract's, it gives up first: failed/strategy_gave_up with the error class verification_failed", async () => {
    const w = world();
    const g = completion(w, { passes: () => false });
    const r = await runOf(w, 33, binding(VERIFY_RETRY_ID, { maxRounds: 1 }), {
      completion: g.factory,
    });
    expect(r.exit.outcome).toEqual({
      kind: "failed",
      reason: "strategy_gave_up",
      cause: "subject",
      errorClass: "verification_failed",
    });
    expect(decisionsOf(r).map((d) => d.kind)).toEqual(["retry"]);
    expect(purposes(r)).toEqual(["main"]);
  });
});
