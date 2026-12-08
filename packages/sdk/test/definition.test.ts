// T93 AC1 (REQ-DX-305; SD-165; ADR-293): the reference coding definition, compiled through compose with
// budget's resolver injected, binds `default@1` and U2 §3.2's compaction values, every one finite and
// covered by exactly one debt record with its calibration obligation. Every value is the defining part's
// own, imported and held equal here; U2's two provisional values are the only typed ones, held to
// U2:169. The design note is frozen (accepted notes are amended only by addenda), so reading its table
// is reading an invariant. The plan digest is a function of every value, and an ablation overlay changes
// only what it names, over the one shared `RunSettings`.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type JsonObject, digest, identifierPatterns } from "@heniochos/contracts";
import { type ComponentInstance, type ResolvedPlan, SLOT_KEYS } from "@heniochos/contracts/compose";
import {
  C0_FINITE_DIMENSIONS,
  DEFAULT_EXECUTION_ENVELOPE,
  resolveExecutionEnvelope,
} from "@heniochos/budget";
import { type CodePlan, toPlan } from "@heniochos/compose";
import * as context from "@heniochos/context";
import * as instructions from "@heniochos/instructions";
import { TOOL_LOOP_ID, VERIFY_RETRY_ID, selectStrategy } from "@heniochos/strategies";
import * as tools from "@heniochos/tools";
import { VERDICT_KINDS } from "@heniochos/verify";
import {
  ABLATE_COMPACTION,
  ABLATE_VALIDATOR,
  CODING_DEBT,
  CODING_OVERLAYS,
  CODING_SETTINGS,
  CODING_VALUES,
  type CodingDefinition,
  type DefinitionOverlay,
  U2_COMPACTION_VALUES,
  referenceCodingDefinition,
  valueAt,
  valuePaths,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";

const MODEL = { endpoint: "fixture-endpoint", model: "fixture-model" };
const U2 = readFileSync(
  fileURLToPath(new URL("../../../docs/design/U2_reference_agent_cli.md", import.meta.url)),
  "utf8",
);
/** The U2 §3.2 profile table's row whose first cell is `field`. */
const row = (field: string): string => {
  const line = U2.split("\n").find((l) => l.startsWith(`| ${field} |`));
  expect(line, field).toBeDefined();
  return line as string;
};
const n = (s: string | undefined): number => Number((s ?? "").replaceAll(",", ""));
const match = (text: string, re: RegExp): RegExpMatchArray => {
  const m = text.match(re);
  expect(m, String(re)).not.toBeNull();
  return m as RegExpMatchArray;
};

const compile = (plan: CodePlan): { plan: ResolvedPlan; planDigest: string } => {
  const r = toPlan(plan, { resolveEnvelope: resolveExecutionEnvelope, production: true });
  expect(r.ok, r.ok ? "" : JSON.stringify(r.error)).toBe(true);
  return r.ok ? r.value : (undefined as never);
};
const definition = (): CodingDefinition => referenceCodingDefinition({ model: MODEL });
const withOverlay = (o: DefinitionOverlay): CodePlan => ({
  ...definition().plan,
  overlays: [o.plan],
});
const instanceIn = (plan: ResolvedPlan, slot: string): ComponentInstance => {
  const i = plan.instances.find((x) => x.slot === slot);
  expect(i, slot).toBeDefined();
  return i as ComponentInstance;
};
const numbers = (v: unknown): number[] =>
  typeof v === "number"
    ? [v]
    : typeof v === "object" && v !== null
      ? Object.values(v).flatMap(numbers)
      : [];

describe("the reference coding definition's values (T93 AC1)", () => {
  it("binds default@1 by profile: the compiled envelope is budget's, as U2 §3.2 lists it, with no absent-field infinity", () => {
    const { plan } = compile(definition().plan);
    expect(definition().settings.envelope).toEqual({ profile: DEFAULT_EXECUTION_ENVELOPE.profile });
    expect(plan.bindings.envelope).toEqual(DEFAULT_EXECUTION_ENVELOPE);
    expect(CODING_VALUES.envelope).toEqual(DEFAULT_EXECUTION_ENVELOPE);
    const budget = plan.bindings.envelope.budget;
    // U2:160: each listed dimension's bound; the USD ceiling is the exact decimal 2.00.
    const listed = [...row("`default@1` budget").matchAll(/([a-z_]+) ([0-9][0-9,.]*)/gu)];
    expect(listed.length).toBe(9);
    for (const [, name, value] of listed) {
      const bound = budget[name as keyof typeof budget];
      expect(bound, name).toEqual(
        name === "cost_usd" ? { coefficient: (value ?? "").replace(".", ""), scale: 2 } : n(value),
      );
    }
    // U2:161: the dimensions K1 permits unbounded at C0 are explicitly not-enforced, never absent.
    const open = [...row("Other dimensions").matchAll(/`([a-z_]+)`/gu)].map((m) => m[1]);
    expect(open.length).toBe(4);
    for (const d of open) {
      expect(budget[d as keyof typeof budget], d).toBe("not-enforced");
    }
    expect(Object.keys(budget)).toHaveLength(13);
    for (const d of C0_FINITE_DIMENSIONS) {
      expect(typeof budget[d], d).toBe("number");
    }
    expect(numbers(CODING_VALUES).every(Number.isFinite)).toBe(true);
  });

  it("binds U2 §3.2's compaction values: context's defaults, and U2's two provisional values typed and cited (U2:168–169)", () => {
    const compact = instanceIn(compile(definition().plan).plan, SLOT_KEYS.contextCompact);
    expect(compact.knobs).toEqual(CODING_VALUES.compaction);
    for (const registration of [
      context.SUMMARIZE_OLDEST_KNOBS,
      context.COMPACTION_CHAIN_KNOBS,
      context.STATE_BLOCK_KNOBS,
    ]) {
      for (const k of registration.knobs) {
        const typed = Object.hasOwn(U2_COMPACTION_VALUES, k.name);
        expect(compact.knobs[k.name], k.name).toEqual(
          typed ? U2_COMPACTION_VALUES[k.name as keyof typeof U2_COMPACTION_VALUES] : k.default,
        );
        // A typed value is one context does not already define.
        expect(typed && compact.knobs[k.name] === k.default, k.name).toBe(false);
      }
    }
    const table = row("Compaction");
    const knobs = compact.knobs as JsonObject;
    expect(knobs.trigger).toBe("fraction");
    expect(knobs.triggerFractionOfWindow).toBe(n(match(table, /trigger at ([\d.]+) window/u)[1]));
    expect(knobs.targetFractionOfWindow).toBe(n(match(table, /target ([\d.]+)/u)[1]));
    const keep = match(table, /keep min\(([\d,]+) tokens, ([\d.]+) window\)/u);
    expect(knobs.keepRecent).toEqual({ tokens: n(keep[1]), maxFractionOfWindow: n(keep[2]) });
    expect(knobs.summaryMaxTokens).toBe(n(match(table, /summary cap ([\d,]+)/u)[1]));
    expect(table).toContain("one summary repair");
    expect(knobs.maxSummaryAttempts).toBe(1);
    expect(knobs.maxCompactionsPerTurn).toBe(
      n(match(table, /at most (\d+) compactions\/turn/u)[1]),
    );
    const shrink = match(table, /overflow shrink \[([^\]]+)\] with (\d+) attempt/u);
    expect(knobs.overflowShrink).toEqual((shrink[1] ?? "").split(",").map(n));
    expect(knobs.overflowAttempts).toBe(n(shrink[2]));
    const completeness = row("Compaction completeness");
    expect(completeness).toContain("deterministic state carrier on");
    expect(knobs.stateCarrier).toBe("immediate");
    for (const name of Object.keys(U2_COMPACTION_VALUES)) {
      expect(knobs[name], name).toBe(
        n(match(completeness, new RegExp(`\`${name}: (\\d+)\``, "u"))[1]),
      );
    }
  });

  it("covers every value with exactly one debt record, with U2:181's fields and its calibration obligation", () => {
    const values = [
      ...valuePaths(CODING_VALUES.envelope, "envelope"),
      ...valuePaths(CODING_VALUES.compaction, "compaction"),
      ...valuePaths(CODING_VALUES.repair, "repair"),
    ];
    expect(values.length).toBeGreaterThan(50);
    for (const path of values) {
      expect(
        CODING_DEBT.filter((r) => r.values.includes(path)).map((r) => r.id),
        path,
      ).toHaveLength(1);
    }
    expect(CODING_DEBT.flatMap((r) => r.values).sort()).toEqual([...values].sort());
    expect(CODING_DEBT.map((r) => r.id)).toEqual(["AD-U2-01", "AD-U2-02", "AD-U2-03"]);
    for (const r of CODING_DEBT) {
      expect(r).toMatchObject({ because: "design-hypothesis", onModelChange: true });
      expect(r.recheckDays).toBeLessThanOrEqual(90);
      expect(r.assumption.length).toBeGreaterThan(20);
      expect(r.sources.some((s) => s.startsWith("U2:"))).toBe(true);
      expect(r.predicate.models).toBe("any");
      for (const field of ["owner", "readout", "revisit"] as const) {
        expect(r.obligation[field].length, `${r.id} ${field}`).toBeGreaterThan(5);
      }
      // The record's digest is over exactly the values it covers, as the definition binds them.
      const covered = Object.fromEntries(r.values.map((p) => [p, valueAt(p)]));
      expect(r.profile.digest).toBe((digest(covered) as { value: string }).value);
    }
    const [envelope, compaction, repair] = CODING_DEBT;
    expect(envelope?.profile.id).toBe(DEFAULT_EXECUTION_ENVELOPE.profile);
    expect(envelope?.obligation.observation).toBe("OBS-K1-004");
    expect(compaction?.predicate.capabilities).toEqual(["context-window"]);
    // AD-U2-03: two repair rounds after the first test (U2:154) and the 16-input queue (U2:165).
    expect(U2).toContain("at most two repair rounds after the first test");
    expect(valueAt("repair.maxRounds")).toBe(3);
    expect(valueAt("envelope.steering.maxQueued")).toBe(
      n(match(row("Steering"), /`maxQueued: (\d+)`/u)[1]),
    );
    expect(repair?.values).toEqual(["repair.maxRounds", "envelope.steering.maxQueued"]);
    expect(definition().debt).toBe(CODING_DEBT);
  });

  it("names each component by its part's export, kind and knobs, and each emitted kind is its part's", () => {
    const parts: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {
      "@heniochos/context": context,
      "@heniochos/tools": tools,
      "@heniochos/instructions": instructions,
    };
    const { components } = definition().plan;
    for (const c of components) {
      const [pkg, name] = c.declaration.kind.split("#") as [string, string];
      if (parts[pkg] && !name.includes(".")) {
        expect(typeof parts[pkg][name], c.declaration.kind).toBe("function");
      }
    }
    const by = (n: string) => components.find((c) => c.name === n)?.declaration;
    expect(by("control")?.kind).toBe(VERIFY_RETRY_ID);
    expect(by("compact")?.kind).toBe(context.SUMMARIZE_OLDEST);
    expect(context.CONTEXT_KINDS).toEqual(
      expect.arrayContaining([...(by("compact")?.emits ?? [""])]),
    );
    expect(by("instructions")?.emits).toEqual([...instructions.INSTRUCTION_KINDS]);
    expect(by("tests-pass")?.emits).toEqual(Object.values(VERDICT_KINDS));
    // Every declared knob is the part's own registered knob; the tools' environment allowlist is bound at construction.
    expect(by("coding-tools")?.knobs.map((k) => k.name)).toEqual(["output"]);
    expect(by("assemble")?.knobs).toEqual([...context.CONTEXT_KNOBS.knobs]);
  });

  it("versions its plan digest: the same data gives one digest, and each changed value, version or binding a new one", () => {
    const base = compile(definition().plan);
    expect(compile(definition().plan).planDigest).toBe(base.planDigest);
    expect(base.plan.schema).toBe("heniochos/plan@1");
    expect(base.plan.identified).toBe(false);
    // Its model adapter's kind is in REQ-DX-132's grammar, so plan@1's `componentIdentity` admits it (T94n.6).
    expect(base.plan.bindings.model.adapter.kind).toMatch(
      new RegExp(identifierPatterns.componentKind, "u"),
    );
    const plan = definition().plan;
    const changed = (components: CodePlan["components"]) => ({ ...plan, components });
    const configure = (name: string, config: JsonObject) =>
      changed(plan.components.map((c) => (c.name === name ? { ...c, config } : c)));
    const variants: Readonly<Record<string, CodePlan>> = {
      envelope: {
        ...plan,
        bindings: {
          ...plan.bindings,
          envelope: { profile: "default@1", set: { budget: { steps: 99 } } },
        },
      },
      compaction: configure("compact", { ...U2_COMPACTION_VALUES, minSavingsTokens: 2048 }),
      repair: configure("control", { maxRounds: 2 }),
      version: changed(
        plan.components.map((c) =>
          c.name === "assemble" ? { ...c, declaration: { ...c.declaration, version: "0.1.1" } } : c,
        ),
      ),
      model: {
        ...plan,
        bindings: {
          ...plan.bindings,
          model: { ...plan.bindings.model, ref: { ...MODEL, model: "other" } },
        },
      },
    };
    const digests = Object.entries(variants).map(([k, v]) => [k, compile(v).planDigest] as const);
    expect(new Set([base.planDigest, ...digests.map(([, d]) => d)]).size).toBe(digests.length + 1);
  });

  it("changes only what each ablation overlay names, over the one shared RunSettings", () => {
    const base = compile(definition().plan);
    const ids = (p: ResolvedPlan) => new Set(p.instances.map((i) => i.id));
    const diff = (a: Set<string>, b: Set<string>) => [...a].filter((x) => !b.has(x));
    const named = (p: ResolvedPlan, slot: string) => instanceIn(p, slot).id;
    expect(CODING_OVERLAYS).toEqual([ABLATE_COMPACTION, ABLATE_VALIDATOR]);
    const a1 = compile(withOverlay(ABLATE_COMPACTION));
    expect(diff(ids(base.plan), ids(a1.plan))).toEqual([
      named(base.plan, SLOT_KEYS.contextCompact),
    ]);
    expect(diff(ids(a1.plan), ids(base.plan))).toEqual([]);
    const a3 = compile(withOverlay(ABLATE_VALIDATOR));
    expect(diff(ids(base.plan), ids(a3.plan)).sort()).toEqual(
      [
        named(base.plan, SLOT_KEYS.controlStrategy),
        named(base.plan, SLOT_KEYS.verifyValidator),
      ].sort(),
    );
    const [added] = diff(ids(a3.plan), ids(base.plan));
    expect(a3.plan.instances.find((i) => i.id === added)).toMatchObject({
      slot: SLOT_KEYS.controlStrategy,
      identity: { kind: TOOL_LOOP_ID },
    });
    for (const p of [a1, a3]) {
      expect(p.plan.bindings).toEqual(base.plan.bindings);
      expect(p.plan.overlays).toHaveLength(1);
    }
    expect(new Set([base.planDigest, a1.planDigest, a3.planDigest]).size).toBe(3);
    // Neither overlay carries run settings: every cell shares the definition's, so budgets match by construction.
    for (const o of CODING_OVERLAYS) {
      expect(
        Object.keys(o).every((k) => ["name", "cell", "plan", "strategy", "verify"].includes(k)),
      ).toBe(true);
    }
    expect(definition().settings).toBe(CODING_SETTINGS);
    expect(ABLATE_COMPACTION.strategy).toBeUndefined();
    // A3 is one compound treatment: the validator removed, nothing stopped on, control rebound to toolLoop.
    expect(ABLATE_VALIDATOR.verify).toEqual({ stopOn: [] });
    expect(definition().verify).toEqual({ stopOn: ["tests-pass"] });
    const selected = selectStrategy(ABLATE_VALIDATOR.strategy as never);
    expect(selected.ok && selected.value.strategy.requires).toEqual({ tools: "any" });
  });
});
