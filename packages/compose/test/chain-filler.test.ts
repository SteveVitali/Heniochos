// T94c AC1 (deliverable 1; D-T94-4; REQ-KRN-516, REQ-KRN-522; ADR-300): the catalogue names a chain
// slot's filler form, and compose's create check reads it. `context/compact@1` is an ordered strategy
// list, so its fillers are strategy objects, read back through `slot`; the stage chains
// `model/request@1` and `tools/args@1` still refuse a filler that is not a stage function. compose's
// source names no slot key: the check reads the catalogue's data, never a key.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SLOT_CATALOGUE, SLOT_KEYS } from "@heniochos/contracts/compose";
import { assemble } from "@heniochos/compose";
import { describe, expect, it } from "vitest";
import { type Journal, bindFor, component, runLog } from "./fixtures/assembly.fixture.js";
import { ASSEMBLE, CACHE, OUTPUT, STRICT, declare, plan, use } from "./fixtures/plans.fixture.js";

const COMPACT = declare("@heniochos/context#summarizeOldest", SLOT_KEYS.contextCompact);
const SECOND = declare("@heniochos/context#dropOldest", SLOT_KEYS.contextCompact);
const strategyOf = (id: string) => () => ({ id, instance: `i-${id}`, plan: () => null });
/** A plan with two compaction strategies and the two stage chains, each filled as `values` says. */
async function assembled(values: { readonly args?: unknown; readonly request?: unknown } = {}) {
  const journal: Journal = [];
  const { bound } = await bindFor(
    plan([use(ASSEMBLE), use(OUTPUT), use(COMPACT), use(SECOND), use(STRICT), use(CACHE)]),
  );
  const r = await assemble(bound, {
    components: [
      component(ASSEMBLE, journal),
      component(OUTPUT, journal),
      component(COMPACT, journal, { value: strategyOf("summarize") }),
      component(SECOND, journal, { value: strategyOf("drop") }),
      component(STRICT, journal, "args" in values ? { value: () => values.args } : {}),
      component(CACHE, journal, "request" in values ? { value: () => values.request } : {}),
    ],
    seams: {},
    sinks: runLog().sinks,
  });
  return { r, bound };
}

describe("a chain slot's filler form, from the catalogue (AC1)", () => {
  it("the catalogue names the strategy form on context/compact@1 only; every other chain is a stage chain", () => {
    const chains = SLOT_CATALOGUE.filter((s) => s.kind === "chain");
    expect(chains.map((s) => [s.key, s.chainFiller ?? "stage"])).toEqual([
      [SLOT_KEYS.contextCompact, "strategy"],
      [SLOT_KEYS.modelRequest, "stage"],
      [SLOT_KEYS.toolsArgs, "stage"],
    ]);
    expect(SLOT_CATALOGUE.filter((s) => s.chainFiller !== undefined)).toHaveLength(1);
  });

  it("assembles strategy objects in context/compact@1, in plan order, read back through slot with their members", async () => {
    const { r } = await assembled();
    expect(r.ok ? "ok" : JSON.stringify(r.error)).toBe("ok");
    const a = r.ok ? r.value : (undefined as never);
    const compaction = a.slot<{ id: string; instance: string }>(
      SLOT_KEYS.contextCompact,
    ) as readonly { id: string; instance: string }[];
    expect(
      compaction.map((s) => [s.id, s.instance, typeof (s as { plan?: unknown }).plan]),
    ).toEqual([
      ["summarize", "i-summarize", "function"],
      ["drop", "i-drop", "function"],
    ]);
    await a.stop();
  });

  it.each([
    ["tools/args@1", { args: { not: "a stage" } }],
    ["model/request@1", { request: { not: "a stage" } }],
  ] as const)(
    "still refuses a non-function filler of the stage chain %s as create_failed",
    async (_k, v) => {
      const { r } = await assembled(v);
      expect(r.ok ? null : r.error.code).toBe("create_failed");
    },
  );

  it("compose's source holds no slot key, and no reference to the key table, so the check is keyed by catalogue data alone", () => {
    const src = fileURLToPath(new URL("../src/", import.meta.url));
    const text = readdirSync(src, { recursive: true })
      .filter((f) => String(f).endsWith(".ts"))
      .map((f) => readFileSync(join(src, String(f)), "utf8"))
      .join("\n");
    expect(text).not.toMatch(/\bSLOT_KEYS\b/u);
    for (const slot of SLOT_CATALOGUE) {
      expect(text.includes(slot.key), slot.key).toBe(false);
    }
  });
});
