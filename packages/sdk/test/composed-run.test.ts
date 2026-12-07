import "./no-network.js";
// T94c AC2, AC3 and AC7 (deliverables 2, 3 and 7; REQ-DX-110 as a part; ADR-301): composed runs over
// the scope's SQLite store and T94a's one sidecar, one after another (ADR-297 decision 3), started by
// `startComposedRun`. The reference coding definition's run records `compose.plan.bound` with
// `compileDefinition`'s digest and completes with its verification passed; A3 and the conversation
// definition complete with no gate; the header names the three non-silent instances, and only the
// verdicts carry `tests-pass`'s; the test command's records are on the subject run under `effects`.
import type { EventEnvelope, RunRef } from "@heniochos/contracts";
import {
  ABLATE_VALIDATOR,
  MODEL_ROUTE,
  compileDefinition,
  referenceCodingDefinition,
  referenceConversationDefinition,
  startComposedRun,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  type Composed,
  MODEL,
  ROUTE_PATH,
  type Seen,
  backend,
  composed,
  depsOf,
  install,
  requestOf,
  seamsFor,
} from "./composed-support.js";

const coding = () => referenceCodingDefinition({ model: MODEL });
const kindsOf = (d: ReturnType<typeof coding>) => d.plan.components.map((c) => c.declaration.kind);
async function events(k: Composed, run: RunRef): Promise<EventEnvelope[]> {
  const store = k.c.store();
  const out: EventEnvelope[] = [];
  if (store.ok) {
    for await (const e of store.value.ledger.reader.events(run)) {
      out.push(e);
    }
  }
  return out;
}
/** Starts run `n` over `k`, one at a time, and resolves its exit and its committed events. */
async function runOnce(
  k: Composed,
  n: number,
  definition: Parameters<typeof startComposedRun>[0]["definition"] = coding(),
  overlay?: typeof ABLATE_VALIDATOR,
  o: Parameters<typeof backend>[0] = {},
) {
  k.replay([ROUTE_PATH, ROUTE_PATH, ROUTE_PATH]);
  const seen: Seen = { history: [] };
  const request = requestOf(k.w, n, definition, overlay);
  const b = backend(o);
  const seams = seamsFor(seen);
  const started = await startComposedRun(request, depsOf(k, seams, b));
  if (!started.ok) {
    throw new Error(JSON.stringify(started.error));
  }
  const exit = await started.value.handle.exit;
  // The run's own route base, from its model placement's minted credentials (ADR-305); each command's
  // dispatch mints the exec placement's own since T94j.1 (ADR-318).
  const base = k.minted.find((m) => m.routes[MODEL_ROUTE])?.routes[MODEL_ROUTE]?.baseUrl;
  return { started: started.value, exit, events: await events(k, request.run), seen, b, base };
}
const outcome = (exit: unknown) => (exit as { outcome?: Record<string, unknown> }).outcome;

describe("the composed coding run's start (AC2, AC3, AC7)", () => {
  it("records compileDefinition's plan, names the instances, and completes passed with the test command's records under effects", async () => {
    const k = await composed("start");
    install(k.w, kindsOf(coding()));
    const r = await runOnce(k, 1);
    expect(outcome(r.exit)).toMatchObject({
      kind: "completed",
      verification: { required: true, status: "passed" },
    });
    // The plan: compileDefinition's digest, identified by the digests the host read.
    const digests = k.w.host.implDigests(kindsOf(coding())).digests;
    const compiled = compileDefinition(coding(), { implDigests: digests });
    expect(compiled.ok && [compiled.value.planDigest, compiled.value.plan.identified]).toEqual([
      r.started.planDigest,
      true,
    ]);
    expect(r.started.identified).toBe(true);
    const plan = r.events.find((e) => e.kind === "compose.plan.bound");
    expect(plan?.payload).toMatchObject({ binding: { planDigest: r.started.planDigest } });
    // The producers: the header names the three non-silent instances; only verify's kinds and the
    // instruction set's record (T94k; ADR-319) carry one.
    expect(r.started.producers.map((p) => p.part)).toEqual(["context", "instructions", "verify"]);
    const instances: string[] = compiled.ok ? compiled.value.components.map((c) => c.instance) : [];
    expect(r.started.producers.every((p) => instances.includes(p.instance as string))).toBe(true);
    const tests = r.started.producers.find((p) => p.part === "verify");
    const verdicts = r.events.filter((e) => e.kind.startsWith("verify."));
    expect(verdicts.map((e) => e.kind)).toEqual([
      "verify.requirement.verdict",
      "verify.task.verdict",
    ]);
    expect(verdicts.every((e) => e.producer.instance === tests?.instance)).toBe(true);
    const set = r.started.producers.find((p) => p.part === "instructions");
    const discovered = r.events.filter((e) => e.kind.startsWith("instruction."));
    expect(discovered.map((e) => [e.kind, e.producer.instance])).toEqual([
      ["instruction.discovered", set?.instance],
    ]);
    const others = r.events.filter(
      (e) => !e.kind.startsWith("verify.") && !e.kind.startsWith("instruction."),
    );
    expect(others.every((e) => e.producer.instance === undefined)).toBe(true);
    // The test command's intent, dispatch and settle are on the subject run under effects; its decision under authority.
    const effect = r.events.filter((e) => e.kind.startsWith("effects.effect."));
    expect(effect.map((e) => [e.kind, e.producer.part])).toEqual([
      ["effects.effect.intended", "effects"],
      ["effects.effect.dispatched", "effects"],
      ["effects.effect.settled", "effects"],
    ]);
    // The effect decisions: a model request's decision is recorded under authority too (T94n.4c).
    const decided = r.events.filter(
      (e) =>
        e.kind === "authority.decision.recorded" &&
        (e.payload as { subject?: string }).subject === "effect",
    );
    expect(decided.map((e) => e.producer.part)).toEqual(["authority"]);
    // The allow's token binds the head after the validator's own records.
    const task = verdicts.at(-1)?.payload as { token?: { head: number } };
    expect(task.token?.head).toBeGreaterThanOrEqual(effect.at(-1)?.seq ?? Infinity);
    // The admission's fact and the placement's reference committed before the command ran.
    const kinds = r.events.map((e) => e.kind);
    expect(kinds.indexOf("sandbox.probe.recorded")).toBeLessThan(
      kinds.indexOf("sandbox.session.created"),
    );
    expect(kinds.indexOf("sandbox.session.created")).toBeLessThan(
      kinds.indexOf("effects.effect.settled"),
    );
    expect(r.b.calls.filter((c) => c !== "probe")).toEqual(["create", "setup", "exec"]);
    // Each model request went under the placement's route base, and the recorder recorded the brokered handle's mode.
    expect(k.sent).toEqual([`${r.base}/v1/messages`]);
    expect(
      r.events
        .filter((e) => e.kind === "model.call.requested")
        .map((e) => (e.payload as { credentialMode?: string }).credentialMode),
    ).toEqual(["brokered"]);

    // A3 and the conversation definition, on the same sidecar after it: completed, no gate.
    for (const [n, def, overlay] of [
      [2, coding(), ABLATE_VALIDATOR],
      [3, referenceConversationDefinition({ model: MODEL }), undefined],
    ] as const) {
      const other = await runOnce(k, n, def, overlay);
      expect(outcome(other.exit)).toMatchObject({
        kind: "completed",
        verification: { required: false, status: "not-run" },
      });
      expect(other.events.some((e) => e.kind.startsWith("verify."))).toBe(false);
      expect(other.started.producers.map((p) => p.part)).toEqual(["context", "instructions"]);
    }
  });

  it("starts with its plan identified: false when one package's digest is unread, and the run still completes", async () => {
    const k = await composed("unread");
    install(k.w, kindsOf(coding()), ["@heniochos/context"]);
    const r = await runOnce(k, 4);
    expect([r.started.identified, r.started.unread]).toEqual([false, ["@heniochos/context"]]);
    expect(outcome(r.exit)).toMatchObject({ kind: "completed" });
  });
});
