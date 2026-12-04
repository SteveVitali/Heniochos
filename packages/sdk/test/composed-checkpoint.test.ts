import "./no-network.js";
// T94n deliverable 3, the checkpoint case over the composition (ADR-335; ADR-260 decision 6; REQ-POS-208;
// D-T78-4). Over a fresh run's records and a resumed run's, with its re-execution, every side-effecting
// call runs, and runs only after its intent, which carries its `effect.class@1` class. The log is the
// test's own, in one order: each committed intent through a writer wrap, and each executed command at the
// fixture backend's exec. The check restates `checkpointFindings`' form (`kernel/test/resume-support.ts`)
// here, rather than importing `kernel`'s test support.
import { ok } from "@heniochos/contracts";
import { EFFECT_CLASSES, type EventDraft } from "@heniochos/contracts/run";
import type { LedgerWriter } from "@heniochos/ledger";
import type { ComposedRunDeps } from "@heniochos/sdk";
import { referenceCodingDefinition } from "@heniochos/sdk";
import { TEST_COMMAND_TOOL } from "@heniochos/verify";
import { describe, expect, it } from "vitest";
import { CHECK, MODEL, composed, install, runScripted } from "./composed-support.js";
import { crashedAt, markerOf, resumedBy } from "./recovery-support.js";

type Checkpoint = { readonly intent: string; readonly class: string } | { readonly action: string };
const TOOL = "/fixture/bin/tool";
const HOST = { programs: [TOOL] };
const KINDS = referenceCodingDefinition({ model: MODEL }).plan.components.map(
  (c) => c.declaration.kind,
);
const shell = (id: string, program: string) => ({ tool: "shell", id, input: { argv: [program] } });

/** `checkpointFindings`' form: each call executed, after an intent of its tool that carries an `effect.class@1` class. */
function findings(log: readonly Checkpoint[], calls: readonly string[]): readonly string[] {
  const out: string[] = [];
  for (const tool of calls) {
    const action = log.findIndex((x) => "action" in x && x.action === tool);
    const intent = log.findIndex((x) => "intent" in x && x.intent === tool);
    if (action < 0) {
      out.push(`${tool}: never executed`);
    } else if (intent < 0 || intent > action) {
      out.push(`${tool}: executed with no intent recorded before it`);
    } else if (
      !(EFFECT_CLASSES as readonly string[]).includes((log[intent] as { class: string }).class)
    ) {
      out.push(`${tool}: its intent carries no effect.class@1 class`);
    }
  }
  return out;
}
/** `d` whose run writers (the header's and a takeover's) log each committed intent, with its class. */
function committing(d: ComposedRunDeps, log: Checkpoint[]): ComposedRunDeps {
  const bound = (t: object, key: string | symbol) => {
    const v: unknown = Reflect.get(t, key, t);
    return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
  };
  const logged = (group: readonly EventDraft[]) => {
    for (const e of group) {
      if (e.kind === "effects.effect.intended") {
        const p = e.payload as { tool: { id: string }; delivery: { class: string } };
        log.push({ intent: p.tool.id, class: p.delivery.class });
      }
    }
  };
  // `append` resolves once the group is committed (and throws if not); `tryAppend` answers a Result.
  const wrap = (w: LedgerWriter) =>
    new Proxy(w, {
      get: (t, key) =>
        key === "append"
          ? async (group: readonly EventDraft[], ...rest: unknown[]) => {
              const r = await (t.append as (...a: unknown[]) => Promise<unknown>)(group, ...rest);
              logged(group);
              return r;
            }
          : key === "tryAppend"
            ? async (group: readonly EventDraft[], ...rest: unknown[]) => {
                const r = await (t.tryAppend as (...a: unknown[]) => Promise<{ ok: boolean }>)(
                  group,
                  ...rest,
                );
                if (r.ok) {
                  logged(group);
                }
                return r;
              }
            : bound(t, key),
    });
  return {
    ...d,
    composition: {
      ...d.composition,
      store: () => {
        const s = d.composition.store();
        if (!s.ok) {
          return s;
        }
        const ledger = new Proxy(s.value.ledger, {
          get: (t, key) =>
            key === "createRun" || key === "acquire"
              ? async (...a: unknown[]) => {
                  const r = await (
                    t[key] as (...x: unknown[]) => Promise<{ ok: boolean; value?: object }>
                  )(...a);
                  if (!r.ok || !r.value) {
                    return r;
                  }
                  return key === "createRun"
                    ? ok(wrap(r.value as LedgerWriter))
                    : ok({
                        ...r.value,
                        writer: wrap((r.value as { writer: LedgerWriter }).writer),
                      });
                }
              : bound(t, key),
        });
        return ok({ ...s.value, ledger });
      },
    },
  };
}
/** The backend's programs, each logging its call as the backend executes it. */
const programs = (log: Checkpoint[]) => ({
  [CHECK]: async (_o?: unknown, _r?: unknown, echo?: (out: string) => Promise<unknown>) => {
    log.push({ action: TEST_COMMAND_TOOL });
    return echo?.(JSON.stringify({ executed: 1, failed: 0 }));
  },
  [TOOL]: async (_o?: unknown, _r?: unknown, echo?: (out: string) => Promise<unknown>) => {
    log.push({ action: "shell" });
    return echo?.("done");
  },
});

describe("the checkpoint case over the composition (AC3; REQ-POS-208)", () => {
  it("runs each side-effecting call of a fresh run only after its intent, with its class", async () => {
    const log: Checkpoint[] = [];
    const k = await composed("checkpoint-fresh");
    install(k.w, KINDS);
    const r = await runScripted(k, 82, [[shell("toolu_1", TOOL)]], {
      backend: { programs: programs(log) },
      host: HOST,
      edit: (q, d) => [q, committing(d, log)],
    });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(findings(log, ["shell", TEST_COMMAND_TOOL])).toEqual([]);
  });

  it("runs each call of a resumed run, its re-dispatched test command among them, only after its intent", async () => {
    const log: Checkpoint[] = [];
    const s = await crashedAt(
      "checkpoint-resumed",
      83,
      [[shell("toolu_1", TOOL)]],
      markerOf(TEST_COMMAND_TOOL),
      {
        backend: { programs: programs(log) },
        host: HOST,
        edit: (q, d) => [q, committing(d, log)],
      },
    );
    // The test command was permitted and never dispatched: its only action is recovery's re-dispatch.
    expect(log.filter((x) => "action" in x && x.action === TEST_COMMAND_TOOL)).toEqual([]);
    const crashed = log.length;
    const r = await resumedBy(s, [], { host: HOST, deps: (d) => committing(d, log) });
    expect(r.events.some((e) => e.kind === "ledger.run.resumed")).toBe(true);
    expect(log.slice(crashed)).toContainEqual({ action: TEST_COMMAND_TOOL });
    expect(findings(log, ["shell", TEST_COMMAND_TOOL])).toEqual([]);
  });
});
