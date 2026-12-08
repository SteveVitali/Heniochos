import "./no-network.js";
// T94n.6a AC1 (deliverable 1; REQ-KRN-529, REQ-KRN-557; D-T75-3; D-T94g.1-1, cut 3): the usage half on
// the composed run over SQLite, in the summarising world with the summariser's first reply off its
// template, so its repair nudge makes a second call. Both summariser calls are recorded under purpose
// `compaction` (their revision-2 requests, their usage and cost records, and their charges), each
// charged one model call with its tokens and cost and no step; `usageLines` over the run's completed
// calls gives a `compaction` line apart from `main`; the summary applies with no fallback. Fake
// credentials only; every root is temporary; no real sandbox-exec.
import type { ContentRef } from "@heniochos/contracts";
import { type CallUsage, usageLines } from "@heniochos/context";
import { describe, expect, it } from "vitest";
import { ofKind, runScripted } from "./composed-support.js";
import { ON_TEMPLATE, summarising, summarisingTurns, world } from "./views-support.js";

const purposeOf = (e: { readonly payload: unknown }) => (e.payload as { purpose: string }).purpose;

describe("the summariser's usage on the composed run (AC1)", () => {
  it("records and charges both summariser calls, the nudge's included, under compaction, apart from main and with no step", async () => {
    const k = await world("usage-nudge");
    const turns = summarisingTurns(["The span is summarised.", ON_TEMPLATE]);
    const r = await runScripted(k, 98, turns, summarising());
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const events = r.events ?? [];
    const requested = ofKind(events, "model.call.requested");
    expect(requested.map(purposeOf)).toEqual([
      "main",
      "main",
      "main",
      "compaction",
      "compaction",
      "main",
    ]);
    // Each request at revision 2, the nudge's included.
    expect(requested.every((e) => "assembly" in (e.payload as object))).toBe(true);
    // The summary applies on the nudge's reply, with no fallback.
    const [record] = ofKind(events, "context.compaction.recorded");
    expect(record?.payload).toMatchObject({ outcome: "applied", summary: { attempts: 2 } });
    expect((record?.payload as { fallback?: string }).fallback).toBeUndefined();
    // Each call's usage and cost records, read back from the store.
    const store = k.c.store();
    const read = async (ref: unknown) => {
      const c = store.ok ? await store.value.ledger.reader.content(ref as ContentRef) : undefined;
      return JSON.parse(c?.state === "ok" ? new TextDecoder().decode(c.bytes) : "null") as never;
    };
    const calls: CallUsage[] = await Promise.all(
      ofKind(events, "model.call.completed").map(async (e) => {
        const p = e.payload as { usage: unknown; cost: unknown };
        return { usage: await read(p.usage), cost: await read(p.cost) };
      }),
    );
    const attributed = (x: unknown) => (x as { attribution: { purpose: string } }).attribution;
    expect(calls.map((c) => [attributed(c.usage).purpose, attributed(c.cost).purpose])).toEqual(
      requested.map((e) => [purposeOf(e), purposeOf(e)]),
    );
    // The charges: each summariser call one model call, its tokens and its cost, and no step.
    const charges = ofKind(events, "budget.usage.consumed").map(
      (e) =>
        e.payload as {
          purpose: string;
          charged: Record<string, unknown>;
          counters: { steps: number };
        },
    );
    const compaction = charges.filter((c) => c.purpose === "compaction");
    expect(compaction).toHaveLength(2);
    for (const c of compaction) {
      expect(c.charged).toMatchObject({ model_calls: 1, input_tokens: 3, output_tokens: 2 });
      expect(c.charged.cost_usd).toBeDefined();
    }
    // The guard's step count after each charge: a step for each main call, none for the summariser's.
    expect(charges.map((c) => [c.purpose, c.counters.steps])).toEqual([
      ["main", 1],
      ["main", 2],
      ["main", 3],
      ["compaction", 3],
      ["compaction", 3],
      ["main", 4],
    ]);
    // The run's lines: compaction apart from main, its charge counting both calls.
    const lines = usageLines(calls);
    const line = (p: "main" | "compaction") => (lines.ok ? lines.value[p] : undefined);
    const value = (v: unknown) => (v as { value?: string } | undefined)?.value;
    expect([
      value(line("compaction")?.charge.model_calls),
      value(line("main")?.charge.model_calls),
    ]).toEqual(["2", "4"]);
    expect(value(line("compaction")?.charge.total_tokens)).toBe("10");
  });
});
