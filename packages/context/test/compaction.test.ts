import "./no-network.js";
// T75 AC1–AC8 at the fixture layer: every compaction case T75 hands T76's context kit holds by name
// (deliverable 6); AC3's property test over generated histories; and a third-party plan that would
// split a pair, refused.
import { describe, expect, it } from "vitest";
import { type CompactionStrategy, type TranscriptItem, summarizeOldest } from "@heniochos/context";
import { COMPACTION_CASES, chainOf, compact, history, must, observe } from "./compaction.js";
import { HISTORIES, SEED } from "./fixtures/compaction.fixture.js";

/** A seeded generator (mulberry32), so every run generates the same histories. */
function random(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}
const key = (i: TranscriptItem) => `${i.item.event.seq}.${i.item.item}`;

describe("the context kit's T75 cases", () => {
  it("names each case once", () => {
    expect(new Set(COMPACTION_CASES.map((c) => c.id)).size).toBe(COMPACTION_CASES.length);
  });
  for (const c of COMPACTION_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined as never);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    });
  }
});

describe("pairing (AC3; REQ-KRN-517, REQ-POS-1301)", () => {
  it(`over ${HISTORIES} generated histories, no compaction splits a tool call from its result and no kept tail opens on one`, async () => {
    const next = random(SEED);
    let applied = 0;
    for (let n = 0; n < HISTORIES; n += 1) {
      let script = "";
      const length = 6 + Math.floor(next() * 24);
      while (script.length < length) {
        script += next() < 0.08 ? "p" : `a${"t".repeat(Math.floor(next() * 4))}`;
      }
      const sizes = [...script].map(() => 20 + Math.floor(next() * 600));
      const r = await history(script, (i) => sizes[i] ?? 100);
      const keep = { tokens: 50 + Math.floor(next() * 2_000), maxFractionOfWindow: 0.5 };
      const chain = chainOf(r, {
        components: [summarizeOldest("c-1", { keepRecent: keep })],
        window: 2_000 + Math.floor(next() * 18_000),
      });
      const fraction = 0.02 + next() * 0.5;
      const live = (await observe(r)).view.items;
      // Each tool result's call is the nearest earlier assistant item.
      const owner = new Map<string, string>();
      let call = "";
      for (const i of live) {
        if (i.role === "assistant") {
          call = key(i);
        } else if (i.role === "tool") {
          owner.set(key(i), call);
        }
      }
      const out = await compact(r, chain, (o) =>
        chain.explicit(o, {
          kind: "compact",
          reason: "manual",
          implicit: false,
          target: { fractionOfWindow: fraction },
        }),
      );
      if (out?.body.outcome !== "applied") {
        continue;
      }
      applied += 1;
      const after = (await r.fold()).transcript.items;
      const covered = new Set(after.filter((i) => i.covered !== undefined).map(key));
      for (const [tool, owning] of owner) {
        expect(covered.has(tool), `history ${n}: ${tool} and ${owning}`).toBe(covered.has(owning));
      }
      const pins = new Set(out.body.covered?.kept.map((k) => `${k.event.seq}.${k.item}`));
      const tail = after.find(
        (i) => i.covered === undefined && i.source !== "compaction" && !pins.has(key(i)),
      );
      expect(tail?.role, `history ${n}`).not.toBe("tool");
    }
    // The generator reaches the property: most histories compact.
    expect(applied).toBeGreaterThan(HISTORIES / 2);
  }, 300_000); // ADR-267 (addendum 11): measured at 153,000 ms under load, past ADR-197's 120 s

  it("refuses a third-party plan that would split a pair, as a malformed plan", async () => {
    const r = await history("atatat");
    const splitter: CompactionStrategy = {
      instance: "split-1",
      kind: "@fixture/context#compact.split",
      threshold: () => 0,
      trigger: () => null,
      target: () => ({ totalTokens: 0, historyTokens: 0 }),
      // Covers the task and the first assistant turn, leaving its tool result first in the tail.
      plan: () => ({ through: 1, summarize: false }),
    };
    const chain = chainOf(r, { components: [splitter] });
    const obs = await observe(r);
    const need = must(chain.explicit(obs, { kind: "compact", reason: "manual", implicit: false }));
    const plan = chain.plan(obs, need, await r.events());
    expect(plan.ok || plan.error.code).toBe("plan_invalid");
  });
});
