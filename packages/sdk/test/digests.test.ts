import "./no-network.js";
// T94 AC5's digest half and AC1's assembly code (REQ-KRN-231, REQ-DX-110; SD-164; ADR-296; D-T76-3,
// D-T93-4). The shipped cells compile through `sdk`'s assembly code. At C0 the reference agent, A1
// and A3 give three distinct plan digests sharing one `RunSettings` digest; A2 is C1. The
// conversation definition gives a fourth, distinct from A3's. The hand assembly with no `compose`
// equals compose's plan and digest. Each cell's component list is its resolved plan's. Compiling is
// in production mode, and the caller's implementation digests identify a plan. The components fill
// each declared kind from its part, or hold the host's value.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { digest, unwrap } from "@heniochos/contracts";
import { SLOT_KEYS } from "@heniochos/contracts/compose";
import { resolveExecutionEnvelope } from "@heniochos/budget";
import { assemble, createPlanBinder, toPlan } from "@heniochos/compose";
import * as context from "@heniochos/context";
import { instructionsFromAssembly } from "@heniochos/instructions";
import { toolLoop, verifyRetry } from "@heniochos/strategies";
import * as tools from "@heniochos/tools";
import { TEST_COMMAND_KIND, type TaskValidator, validatorsFromAssembly } from "@heniochos/verify";
import {
  ABLATE_COMPACTION,
  CODING_COMPONENTS,
  CODING_OVERLAYS,
  CODING_SETTINGS,
  type CodingDefinition,
  type CompiledPlan,
  compileDefinition,
  compileShipped,
  definitionComponents,
  referenceCodingDefinition,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { handDigest, handPlan } from "./hand.js";
import { fillersOf } from "./program.js";
import { RUN, bindingOf, configOf } from "./support.js";

const MODEL = { endpoint: "fixture-endpoint", model: "fixture-model" };
const shipped = (implDigests?: Readonly<Record<string, `sha256:${string}`>>) => {
  const r = compileShipped({ model: MODEL }, implDigests ? { implDigests } : {});
  expect(r.ok, r.ok ? "" : JSON.stringify(r.error)).toBe(true);
  return r.ok ? r.value : (undefined as never);
};
const cell = (cells: readonly CompiledPlan[], name: CompiledPlan["cell"]): CompiledPlan =>
  cells.find((c) => c.cell === name) as CompiledPlan;
const H = (c: string): `sha256:${string}` => `sha256:${c.repeat(64)}`;

describe("the shipped cells' plan digests (REQ-KRN-231 at C0; T94 AC5)", () => {
  it("compiles the reference agent, A1 and A3 to three distinct digests over one RunSettings digest; A2 is C1", () => {
    const cells = shipped();
    expect(cells.map((c) => c.cell)).toEqual(["reference", "A1", "A3", "conversation"]);
    const ablation = cells.filter((c) => c.definition === "reference-coding");
    expect(new Set(ablation.map((c) => c.planDigest)).size).toBe(3);
    // One RunSettings digest for every cell: the definition's own settings, digested canonically.
    expect(new Set(cells.map((c) => c.settingsDigest))).toEqual(
      new Set([unwrap(digest(CODING_SETTINGS), "test")]),
    );
    expect(cells.every((c) => c.settings === CODING_SETTINGS)).toBe(true);
    // A2, the edit-strategy knob, needs REQ-KRN-429's C1 knob: no overlay publishes it (D-T93-4).
    expect(CODING_OVERLAYS.map((o) => o.cell)).toEqual(["A1", "A3"]);
    // The conversation definition shares A3's instances under its own identity, and its own digest.
    expect(cell(cells, "conversation").planDigest).not.toBe(cell(cells, "A3").planDigest);
    expect(cell(cells, "A3").strategy.id).toBe(toolLoop.id);
    expect(cell(cells, "A3").verify.stopOn).toEqual([]);
    expect(cell(cells, "reference").verify.stopOn).toEqual(["tests-pass"]);
  });

  it("assembled by hand with no compose, the reference agent gives compose's plan and digest", () => {
    const definition = referenceCodingDefinition({ model: MODEL });
    const compiled = compileDefinition(definition);
    expect(compiled.ok).toBe(true);
    const viaCompose = compiled.ok ? compiled.value : (undefined as never);
    const plan = handPlan(definition);
    expect(plan).toEqual(viaCompose.plan);
    expect(handDigest(plan)).toBe(viaCompose.planDigest);
    expect(
      handDigest(handPlan(referenceCodingDefinition({ model: { ...MODEL, model: "other" } }))),
    ).not.toBe(viaCompose.planDigest);
    // The hand path imports nothing from compose.
    const source = readFileSync(fileURLToPath(new URL("./hand.ts", import.meta.url)), "utf8");
    expect(source.match(/^import .* from "(@heniochos\/[^"]+)";$/gmu)).toEqual([
      'import { type Digest, type JsonObject, type JsonValue, digest, unwrap } from "@heniochos/contracts";',
      'import { type ResolvedPlan, behaviorProjection } from "@heniochos/contracts/compose";',
      'import { resolveExecutionEnvelope } from "@heniochos/budget";',
      'import type { CodingDefinition } from "@heniochos/sdk";',
    ]);
  });

  it("publishes each cell's component list from its resolved plan", () => {
    const cells = shipped();
    for (const c of cells) {
      expect(c.components).toEqual(
        c.plan.instances.map((i) => ({
          instance: i.id,
          kind: i.identity.kind,
          version: i.identity.version,
          slot: i.slot,
        })),
      );
    }
    const kinds = (name: CompiledPlan["cell"]) => cell(cells, name).components.map((x) => x.kind);
    expect(kinds("reference")).toEqual(CODING_COMPONENTS.map((c) => c.declaration.kind));
    expect(kinds("A1")).toEqual(kinds("reference").filter((k) => k !== context.SUMMARIZE_OLDEST));
    expect(kinds("A3")).not.toContain(TEST_COMMAND_KIND);
    expect(kinds("A3")).toContain(toolLoop.id);
  });

  it("compiles in production mode, so a research-only knob away from its default is refused (D-T76-3)", () => {
    const base = referenceCodingDefinition({ model: MODEL });
    const research: CodingDefinition = {
      ...base,
      plan: {
        ...base.plan,
        components: base.plan.components.map((c) =>
          c.name === "compact" ? { ...c, config: { ...c.config, stateCarrier: "off" } } : c,
        ),
      },
    };
    const refused = compileDefinition(research);
    expect(refused.ok).toBe(false);
    // The production flag is what refuses it: the same plan compiles outside production.
    expect(toPlan(research.plan, { resolveEnvelope: resolveExecutionEnvelope }).ok).toBe(true);
  });

  it("binds the caller's implementation digests: with every kind's, the plan is identified, under the same RunSettings digest", () => {
    const kinds = [
      ...CODING_COMPONENTS,
      ...CODING_OVERLAYS.flatMap((o) => o.plan.components ?? []),
    ].map((c) => c.declaration.kind);
    const all = Object.fromEntries(kinds.map((k, n) => [k, H(String(n % 10))]));
    const unidentified = shipped();
    const identified = shipped(all);
    expect(unidentified.every((c) => !c.plan.identified)).toBe(true);
    expect(identified.every((c) => c.plan.identified)).toBe(true);
    for (const [n, c] of identified.entries()) {
      expect(c.planDigest).not.toBe(unidentified[n]?.planDigest);
      expect(c.settingsDigest).toBe(unidentified[n]?.settingsDigest);
    }
    const partial = shipped({ [verifyRetry.id]: H("1") });
    expect(cell(partial, "reference").plan.identified).toBe(false);
  });
});

describe("the components filling each declared kind (REQ-DX-110; T94 AC1)", () => {
  const validator = {
    binding: bindingOf(configOf()),
    validate: async () => ({}),
  } as unknown as TaskValidator;
  const fillers = { ...fillersOf(tools), validator };

  it("fills each kind of every shipped cell from its part, or with the host's value", () => {
    for (const c of shipped()) {
      const components = definitionComponents(c, fillers);
      expect(components.map((x) => x.declaration.kind)).toEqual(c.components.map((x) => x.kind));
      const value = (kind: string) => {
        const i = c.plan.instances.find((x) => x.identity.kind === kind);
        return components.find((x) => x.declaration.kind === kind)?.create(i?.knobs ?? {}, {})
          .value;
      };
      const strategy = c.strategy.id === toolLoop.id ? toolLoop : verifyRetry;
      expect(value(strategy.id)).toBe(strategy);
      expect(value("@heniochos/context#assemble")).toBe(context.assemble);
      expect(value("@heniochos/tools#present")).toBe(tools.present);
      expect(value("@heniochos/tools#codingTools")).toBe(fillers.tools.source);
      expect(value("@heniochos/instructions#compileInstructions")).toBe(fillers.instructions);
      if (c.verify.stopOn.length > 0) {
        expect(value(TEST_COMMAND_KIND)).toBe(validator);
      }
      const compact = c.plan.instances.find((x) => x.identity.kind === context.SUMMARIZE_OLDEST);
      if (compact) {
        // context's `summarize-oldest` for that instance, under the plan's knobs.
        const strategyValue = value(context.SUMMARIZE_OLDEST) as context.CompactionStrategy;
        expect([strategyValue.instance, strategyValue.kind]).toEqual([
          compact.id,
          context.SUMMARIZE_OLDEST,
        ]);
      }
    }
  });

  it("assembles through compose, and each part's binder reads its own filler", async () => {
    const definition = referenceCodingDefinition({ model: MODEL });
    // A1: compose's catalogue makes `context/compact@1` a chain slot, which context's strategy objects do not fill (D-T94-4).
    const compiled = compileDefinition(definition, { overlay: ABLATE_COMPACTION });
    expect(compiled.ok).toBe(true);
    const c = compiled.ok ? compiled.value : (undefined as never);
    const plans = { put: async () => ({}) as never, get: async () => undefined };
    const bound = await createPlanBinder({}, { plans }).bind(RUN, c.resolution);
    expect(bound.ok).toBe(true);
    const assembled = await assemble(bound.ok ? bound.value : (undefined as never), {
      components: definitionComponents(c, fillers),
      seams: {},
    });
    expect(assembled.ok, assembled.ok ? "" : JSON.stringify(assembled.error)).toBe(true);
    const a = assembled.ok ? assembled.value : (undefined as never);
    expect((a.slot(SLOT_KEYS.controlStrategy) as { id: string }).id).toBe(verifyRetry.id);
    expect(validatorsFromAssembly(a).map((v) => v.binding)).toEqual([validator.binding]);
    expect(instructionsFromAssembly(a).map((s) => s.digest)).toEqual([fillers.instructions.digest]);
    const t = tools.toolsFromAssembly(a);
    expect(t.ok && t.value.registry.tools.map((x) => x.definition.id).sort()).toEqual(
      fillers.tools.source.tools.map((x) => x.id).sort(),
    );
    expect(typeof context.contextFromAssembly(a).assemble).toBe("function");
    await a.stop();
  });

  it("refuses a plan with a validator and no test command, before any run", () => {
    const [reference] = shipped();
    let thrown: unknown;
    try {
      definitionComponents(reference as CompiledPlan, fillersOf(tools));
    } catch (e) {
      thrown = e;
    }
    expect(thrown).toMatchObject({
      refusal: { code: "config_invalid", path: ["fillers", "validator"] },
    });
  });
});
