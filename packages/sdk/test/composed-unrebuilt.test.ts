import "./no-network.js";
// T94n deliverable 3, beside T94f's mutants list (ADR-335; deliverable 2's `propose`; deliverable 4's
// catch). A run's test command is permitted and never dispatched when its host crashes. Its resume reads
// the intent's stored arguments through the store, which answers them `missing`, so recovery cannot
// rebuild the step: `propose` is refused `recovery_unsupported`, which the gate leaves uncaught. The port's
// catch answers the resume `resume_refused` `recovery_unsupported`; nothing of the effect runs, the run's
// lease is released, and the run stays open: the next takeover reads `released`.
import { ok } from "@heniochos/contracts";
import type { ComposedRunDeps } from "@heniochos/sdk";
import { TEST_COMMAND_TOOL } from "@heniochos/verify";
import { describe, expect, it } from "vitest";
import { eventsOf } from "./composed-support.js";
import { crashedAt, markerOf, resumedBy } from "./recovery-support.js";

const scoped = (e: { scope?: unknown }) => (e.scope as { effect?: number } | undefined)?.effect;
/** `d` whose store answers the content `digest` names `missing`, as a store that no longer holds it. */
function unreadable(d: ComposedRunDeps, digest: string): ComposedRunDeps {
  const bound = (t: object, key: string | symbol) => {
    const v: unknown = Reflect.get(t, key, t);
    return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
  };
  return {
    ...d,
    composition: {
      ...d.composition,
      store: () => {
        const s = d.composition.store();
        if (!s.ok) {
          return s;
        }
        const reader = new Proxy(s.value.ledger.reader, {
          get: (t, key) =>
            key === "content"
              ? async (ref: { digest?: string }, ...rest: unknown[]) =>
                  ref.digest === digest
                    ? { state: "missing" }
                    : (t.content as (...a: unknown[]) => unknown)(ref, ...rest)
              : bound(t, key),
        });
        const ledger = new Proxy(s.value.ledger, {
          get: (t, key) => (key === "reader" ? reader : bound(t, key)),
        });
        return ok({ ...s.value, ledger });
      },
    },
  };
}

describe("a step recovery cannot rebuild (AC3)", () => {
  it("refuses the resume recovery_unsupported with nothing of the effect run, the lease released and the run open", async () => {
    const s = await crashedAt("unrebuilt", 81, [], markerOf(TEST_COMMAND_TOOL));
    const before = await eventsOf(s.k, s.request.run as never);
    const intent = before.find(
      (e) =>
        e.kind === "effects.effect.intended" &&
        (e.payload as { tool: { id: string } }).tool.id === TEST_COMMAND_TOOL,
    );
    const n = scoped(intent ?? {});
    const digest = (intent?.payload as { args: { digest: string } }).args.digest;
    const commands = s.seen.length;

    const r = await resumedBy(s, [], { deps: (d) => unreadable(d, digest) });
    expect(r.exit).toMatchObject({
      kind: "resume_refused",
      refusal: { code: "recovery_unsupported" },
    });
    const since = r.events.slice(before.length);
    expect(since.map((e) => e.kind)).toContain("ledger.run.resumed");
    // Nothing of the effect runs: no marker, no settle, no command.
    expect(since.filter((e) => scoped(e) === n)).toEqual([]);
    expect(s.seen.length).toBe(commands);
    expect(r.events.some((e) => /^ledger\.run\.(completed|failed|cancelled)$/u.test(e.kind))).toBe(
      false,
    );
    // The lease is released: the next takeover reads `released`.
    const next = await resumedBy(s, [], { after: r.k, deps: (d) => unreadable(d, digest) });
    expect(
      next.events
        .filter((e) => e.kind === "ledger.run.resumed")
        .map((e) => (e.payload as { reason?: string }).reason),
    ).toEqual(["released", "released"]);
  });
});
