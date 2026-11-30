import "./no-network.js";
// T94e's spend on the composed run (D-T36-6, D-T77a-1's fraction and funding; ruling 0 for T94e,
// points 2 and 3; ADR-305), over the scope's SQLite store and T94a's one sidecar: the run account's
// journal on its accounting control stream at a conditioned head, the meter funded from the run's
// resolved envelope, the guard warning at 0.8, the request's admission bound from `model`'s own
// estimate, and the tariff as a typed input with fake rates. Fake credentials only; every root is
// temporary; the model replays scripted exchanges.
import { type EventEnvelope, type RunRef, type StreamRef, ok } from "@heniochos/contracts";
import type { ModelRequest } from "@heniochos/contracts/model";
import type { EventSink, OperationRef } from "@heniochos/contracts/run";
import {
  DEFAULT_EXECUTION_ENVELOPE,
  createBudgetMeter,
  createLedgerJournal,
  requestCommitter,
} from "@heniochos/budget";
import { referenceCodingDefinition } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  RUN_WARN_FRACTION,
  accountingSink,
  runAllocation,
  runBound,
  runBudget,
} from "../src/defaults/run-budget.js";
import {
  type Block,
  type Composed,
  MODEL,
  TARIFF,
  composed,
  install,
  ofKind,
  runOf,
  runScripted,
} from "./composed-support.js";
import { SCOPE } from "./live-support.js";

const FUNDED = ["input_tokens", "model_calls", "money:USD", "output_tokens", "total_tokens"];
const coding = () => referenceCodingDefinition({ model: MODEL });
/** The reference agent with its envelope's budget overridden by `set`. */
const enveloped = (set: object) => {
  const d = coding();
  return {
    ...d,
    plan: {
      ...d.plan,
      bindings: { ...d.plan.bindings, envelope: { profile: "default@1", set: { budget: set } } },
    },
  } as typeof d;
};
const kindsOf = (d: ReturnType<typeof coding>) => d.plan.components.map((c) => c.declaration.kind);
const read = (id: string): Block => ({ tool: "read", id, input: { path: "src/a.txt" } });
const FILES = { files: { "src/a.txt": "a\n" } };
const streamOf = (run: RunRef) =>
  ({
    kind: "control",
    ref: {
      scope: SCOPE,
      partition: "principal-1",
      domain: "accounting",
      stream: `acct-${run.run}`,
    },
  }) as unknown as StreamRef;
async function accounting(k: Composed, run: RunRef): Promise<EventEnvelope[]> {
  const store = k.c.store();
  const out: EventEnvelope[] = [];
  if (store.ok) {
    for await (const e of store.value.ledger.reader.stream(streamOf(run))) {
      out.push(e);
    }
  }
  return out;
}
type Entry = {
  kind?: string;
  allocation?: Record<string, string>;
  amount?: Record<string, string>;
  through?: { seq: number; hash: string };
  owner?: RunRef;
};
const entry = (e: EventEnvelope) => e.payload as Entry;

describe("the run's journal, meter and funding (AC1)", () => {
  it("opens one account per run on its accounting control stream, funds every key from the envelope, reserves each call before its dispatch and accounts each consumption by the next step, whose cursor names it", async () => {
    const k = await composed("spend");
    install(k.w, kindsOf(coding()));
    for (const n of [90, 91, 92]) {
      const run = runOf(n);
      // At each request, the run's reservations already committed: one per call so far.
      const reserved: number[] = [];
      let calls = 0;
      k.before = async () => {
        calls += 1;
        reserved.push(
          (await accounting(k, run)).filter((e) => entry(e).kind === "reserve").length - calls,
        );
      };
      const r = await runScripted(k, n, [[read("toolu_1")]], { backend: FILES });
      k.before = undefined;
      expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
      const acct = await accounting(k, run);
      const [opened] = acct;
      expect([opened?.kind, entry(opened as EventEnvelope).owner?.run]).toEqual([
        "budget.account.opened",
        run.run,
      ]);
      const allocation = entry(opened as EventEnvelope).allocation ?? {};
      expect(Object.keys(allocation).sort()).toEqual(FUNDED);
      expect(allocation).toEqual(runAllocation(DEFAULT_EXECUTION_ENVELOPE));
      expect(reserved).toEqual([0, 0]);
      // Each call reserves money under the enforced cost ceiling, with the fake tariff.
      const reserves = acct.filter((e) => entry(e).kind === "reserve");
      expect(reserves.every((e) => BigInt(entry(e).amount?.["money:USD"] ?? "0") > 0n)).toBe(true);
      // Each consumption record is named by an account step's cursor, the step after its reservation.
      const consumed = ofKind(r.events ?? [], "budget.usage.consumed");
      expect(consumed.length).toBe(reserves.length);
      for (const c of consumed) {
        const step = acct.findIndex(
          (e) => entry(e).kind === "account" && entry(e).through?.hash === c.hash,
        );
        expect(step).toBeGreaterThan(0);
        expect(entry(acct[step - 1] as EventEnvelope).kind).toBe("reserve");
      }
    }
    // A mutant allocation without total_tokens fails the funded-keys case.
    const { total_tokens: _t, ...mutant } = runAllocation(DEFAULT_EXECUTION_ENVELOPE);
    expect(FUNDED.every((key) => Object.hasOwn(mutant, key))).toBe(false);
  });

  it("funds no money when cost_usd is not enforced, and no call reserves money", async () => {
    const k = await composed("no-cost");
    const d = enveloped({ cost_usd: "not-enforced" });
    install(k.w, kindsOf(d));
    const r = await runScripted(k, 93, [], { definition: d });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const acct = await accounting(k, runOf(93));
    expect(Object.keys(entry(acct[0] as EventEnvelope).allocation ?? {}).sort()).toEqual(
      FUNDED.filter((x) => x !== "money:USD"),
    );
    const reserves = acct.filter((e) => entry(e).kind === "reserve");
    expect(reserves.length).toBeGreaterThan(0);
    expect(reserves.some((e) => Object.hasOwn(entry(e).amount ?? {}, "money:USD"))).toBe(false);
  });

  it("records one budget.limit.warned at 0.8 of a ceiling, once, with that fraction", async () => {
    const k = await composed("warn");
    const d = enveloped({ model_calls: 5 });
    install(k.w, kindsOf(d));
    const r = await runScripted(k, 94, [[read("toolu_1")], [read("toolu_2")], [read("toolu_3")]], {
      definition: d,
      backend: FILES,
    });
    const events = r.events ?? [];
    const warned = ofKind(events, "budget.limit.warned");
    expect(warned).toHaveLength(1);
    const body = JSON.stringify(warned[0]?.payload);
    expect(body).toContain('"model_calls"');
    expect(body).toContain(JSON.stringify(RUN_WARN_FRACTION).slice(1, -1));
    // It follows the fourth call's consumption: ceil(0.8 * 5); a guard built at 0.5 would warn at the third.
    const at = (fraction: number) => Math.ceil(fraction * 5);
    const before = events.filter(
      (e) => e.kind === "budget.usage.consumed" && e.seq < (warned[0]?.seq ?? 0),
    ).length;
    expect(before).toBe(at(0.8));
    expect(before).not.toBe(at(0.5));
  });

  it("conditions each journal append on the head its sink last saw: a rival's commit makes the stale append refused, where an unconditioned mutant sink lands it", async () => {
    const k = await composed("conditioned");
    const store = k.c.store();
    if (!store.ok) {
      throw new Error("the store is not ready");
    }
    const { ledger } = store.value;
    const run = runOf(95);
    const budget = runBudget({
      run,
      principal: "principal-1",
      conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4c99",
      envelope: DEFAULT_EXECUTION_ENVELOPE,
      ledger,
    });
    const key = new Uint8Array(32).fill(0x2e);
    expect(await budget.open(key, 1)).toEqual(ok(undefined));
    const op = (id: string) => ({ scope: SCOPE, principal: "principal-1", id }) as OperationRef;
    const reserve = (m: typeof budget.meter, id: string, revision: number) =>
      m.reserve(
        {
          account: budget.account,
          owner: run,
          reservation: id,
          amount: { model_calls: "1" },
          binding: `sha256:${"b".repeat(64)}`,
          expectedRevision: revision,
        } as never,
        op(`op-${id}`),
      );
    const meterOver = (sink: EventSink, history: readonly EventEnvelope[]) =>
      createBudgetMeter(
        {
          account: budget.account,
          owner: run,
          allocation: runAllocation(DEFAULT_EXECUTION_ENVELOPE) as never,
        },
        {
          journal: createLedgerJournal(
            { stream: budget.stream },
            {
              sink,
              store: ledger as never,
              reader: ledger.reader,
              history,
            },
          ),
          commit: requestCommitter(key, 1),
          reader: ledger.reader,
        },
      );
    // The rival takes the journal over from the same history, so its sink starts at the opened record.
    const [opened] = await accounting(k, run);
    const rival = meterOver(
      accountingSink(ledger, budget.stream, "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4c99", {
        start: { kind: "committed", seq: opened?.seq, hash: opened?.hash } as never,
      }),
      await accounting(k, run),
    );
    expect((await reserve(rival, "res-rival", 0)).kind).toBe("accepted");
    // The run's own meter still holds the head before the rival's commit: its append is stale.
    expect((await reserve(budget.meter, "res-stale", 0)).kind).toBe("unknown");
    const count = (await accounting(k, run)).length;
    // A mutant sink that reads the current head at each append lands a stale commit.
    const loose: EventSink = {
      append: async (group) => {
        const all = await accounting(k, run);
        const last = all.at(-1) as EventEnvelope;
        const s = accountingSink(
          {
            transact: (groups, ctx) =>
              ledger.transact(
                groups.map((g) => ({
                  ...g,
                  to: {
                    ...(g.to as object),
                    expected: { kind: "committed", seq: last.seq, hash: last.hash },
                  } as never,
                })),
                ctx,
              ),
          },
          budget.stream,
          "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4c99",
        );
        return s.append(group);
      },
    };
    const behind = createBudgetMeter(
      {
        account: budget.account,
        owner: run,
        allocation: runAllocation(DEFAULT_EXECUTION_ENVELOPE) as never,
      },
      {
        journal: createLedgerJournal(
          { stream: budget.stream },
          {
            sink: loose,
            store: ledger as never,
            reader: ledger.reader,
            history: (await accounting(k, run)).slice(0, 1),
          },
        ),
        commit: requestCommitter(key, 1),
        reader: ledger.reader,
      },
    );
    expect((await reserve(behind, "res-loose", 0)).kind).toBe("accepted");
    expect((await accounting(k, run)).length).toBe(count + 1);
  });
});

describe("the request's admission bound and the tariff (AC2)", () => {
  it("states the bound as model's estimate's bound, labelled conservative, with the tariff and the record's context window", () => {
    const client = {
      estimate: () => ({
        inputTokens: { value: "10", method: "heuristic", errorBound: "30" },
        outputCap: "256",
        cost: { state: "unpriced" },
      }),
    };
    const caps = { limits: { contextTokens: 4096, maxOutputTokens: 256 } } as never;
    const b = runBound(
      () => client as never,
      () => TARIFF as never,
      caps,
    )({
      model: MODEL,
      system: [],
      messages: [],
    } as unknown as ModelRequest);
    expect(b.request?.tokens).toBe("40");
    expect(b.request?.bound).toMatchObject({ kind: "conservative", maxError: "0" });
    expect([b.tariff, b.contextWindow, b.supported]).toEqual([TARIFF, 4096, undefined]);
  });

  it("refuses a call over the remaining tokens before its dispatch, where a mutant counting the estimate's value alone admits it", async () => {
    const k = await composed("bound");
    install(k.w, kindsOf(coding()));
    const first = await runScripted(k, 96, []);
    const requested = ofKind(first.events ?? [], "model.call.requested")[0]?.payload as {
      estimate: { inputTokens: { value: string; errorBound: string } };
    };
    const [value, error] = [
      Number(requested.estimate.inputTokens.value),
      Number(requested.estimate.inputTokens.errorBound),
    ];
    const OUTPUT = 256;
    const ceiling = value + OUTPUT + Math.floor(error / 2);
    // The mutant's count fits under the ceiling; the conservative bound does not.
    expect([value + OUTPUT <= ceiling, value + error + OUTPUT > ceiling]).toEqual([true, true]);
    const sent = k.sent.length;
    const d = enveloped({ total_tokens: ceiling });
    install(k.w, kindsOf(d));
    const r = await runScripted(k, 97, [], { definition: d });
    expect(k.sent.length).toBe(sent);
    expect(ofKind(r.events ?? [], "model.call.requested")).toEqual([]);
    expect(JSON.stringify(r.exit?.outcome)).toContain("total_tokens");
  });

  it("completes under an enforced cost_usd with the test tariff, and with none refuses the run at start tariff_bound_missing: no model call, no broker record and no route", async () => {
    const k = await composed("tariff");
    install(k.w, kindsOf(coding()));
    const priced = await runScripted(k, 98, []);
    expect(priced.exit?.outcome).toMatchObject({ kind: "completed" });
    const sent = k.sent.length;
    const minted = k.minted.length;
    const r = await runScripted(k, 99, [], { seams: { tariff: () => undefined } });
    expect(JSON.stringify(r.exit)).toContain("tariff_bound_missing");
    expect([k.sent.length, k.minted.length]).toEqual([sent, minted]);
    const kinds = (r.events ?? []).map((e) => e.kind);
    expect(kinds.filter((x) => x.startsWith("egress.") || x.startsWith("secrets."))).toEqual([]);
    expect(kinds).not.toContain("model.call.requested");
  });
});
