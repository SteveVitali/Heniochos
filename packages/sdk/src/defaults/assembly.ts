/**
 * The default compositions' assembly code (SD-164; REQ-DX-110, REQ-KRN-231; K7 §5.8, AC-A1; ADR-296).
 * It is the code a composition runs over the published definition data, and every step is a part's own
 * public export.
 * - It compiles a definition, with or without one overlay, through compose's `toPlan`, with budget's
 *   resolver and `production: true`, so a research-only knob set away from its default is refused
 *   (D-T76-3).
 * - It binds each component kind's implementation digest the caller gives. The host computes them
 *   from the installed release (T94b); with none, the plan compiles unidentified.
 * - It lists each compiled plan's components and digests its `RunSettings`.
 * - It builds the components that fill each declared kind from the part that defines it, or from the
 *   host's own value where the filler holds host state: the coding tools over the placement, the
 *   instruction set compiled before assembly, and verify's test command over the run's seams.
 * It adds no mechanism: a program that makes the same calls to the parts behaves identically. Pure.
 */
import type { Digest, Issue, JsonObject, Result } from "@heniochos/contracts";
import type {
  Component,
  ComponentDeclaration,
  ComponentInstance,
  ResolvedPlan,
  RunSettings,
  SlotKey,
} from "@heniochos/contracts/compose";
import type { ControlStrategy, StrategyBinding } from "@heniochos/contracts/harness";
import { resolveExecutionEnvelope } from "@heniochos/budget";
import {
  type CodePlan,
  type CompileOptions,
  type PlanComponent,
  type PlanResolution,
  toPlan,
} from "@heniochos/compose";
import {
  SUMMARIZE_OLDEST,
  SUMMARIZE_OLDEST_KNOBS,
  assemble,
  summarizeOldest,
} from "@heniochos/context";
import type { BoundInstructions } from "@heniochos/instructions";
import { toolLoop, verifyRetry } from "@heniochos/strategies";
import { type CodingTools, present } from "@heniochos/tools";
import { TEST_COMMAND_KIND, type TaskValidator } from "@heniochos/verify";
import { type CodingDefinition, type CodingInputs, referenceCodingDefinition } from "./coding.js";
import { type ConversationDefinition, referenceConversationDefinition } from "./conversation.js";
import { CODING_OVERLAYS, type DefinitionOverlay } from "./overlays.js";
import { refuse } from "./task.js";
import { digestOf, freeze } from "./values.js";

/** A published definition: the reference coding definition or the conversation definition. */
export type PublishedDefinition = CodingDefinition | ConversationDefinition;
/** A shipped cell: the reference coding definition, its overlays A1 and A3, and the conversation definition. */
export type ShippedCell = "reference" | DefinitionOverlay["cell"] | "conversation";
/** How a definition is compiled: one overlay over it, and the caller's implementation digests by component kind. */
export interface DefinitionCompileOptions {
  readonly overlay?: DefinitionOverlay;
  /** Each component kind's implementation digest, from the installed release (T94b computes them). */
  readonly implDigests?: Readonly<Record<string, Digest>>;
  /** The host's credential checks, run on every string of the plan: the run's broker's keyed fingerprints (T94e). */
  readonly credentialChecks?: CompileOptions["credentialChecks"];
}
/** One component of a compiled plan, as the published component list names it. */
export interface PublishedComponent {
  readonly instance: ComponentInstance["id"];
  readonly kind: ComponentInstance["identity"]["kind"];
  readonly version: string;
  readonly slot: SlotKey;
}
/** A compiled definition: its source plan, compose's resolution (for the binder), the resolved plan and its digest, its `RunSettings` and their digest, the strategy, the validators it stops on and its component list. */
export interface CompiledPlan {
  readonly definition: PublishedDefinition["name"];
  readonly cell: ShippedCell;
  readonly source: CodePlan;
  readonly resolution: PlanResolution;
  readonly plan: ResolvedPlan;
  readonly planDigest: Digest;
  readonly settings: RunSettings;
  readonly settingsDigest: Digest;
  readonly strategy: StrategyBinding;
  readonly verify: { readonly stopOn: readonly string[] };
  readonly components: readonly PublishedComponent[];
}
/** The host values a filler holds: the coding tools, the compiled instruction set and, for a plan with a validator, verify's test command. */
export interface DefinitionFillers {
  readonly tools: CodingTools;
  readonly instructions: BoundInstructions;
  readonly validator?: TaskValidator;
}

const withDigest =
  (digests: Readonly<Record<string, Digest>>) =>
  (c: PlanComponent): PlanComponent => {
    const implDigest = digests[c.declaration.kind];
    return implDigest === undefined ? c : { ...c, implDigest };
  };

/**
 * The compile options a definition's plan is compiled under: budget's resolver, `production: true`
 * and the caller's credential checks. `compileDefinition`'s `toPlan` and a fresh start's
 * `resolvePlan` both take them from here, so the two compiles cannot drift (ADR-365).
 */
export function compileOptionsOf(options: DefinitionCompileOptions): CompileOptions {
  const { credentialChecks } = options;
  return {
    resolveEnvelope: resolveExecutionEnvelope,
    production: true,
    ...(credentialChecks ? { credentialChecks } : {}),
  };
}

/**
 * Compiles `definition` (with `options.overlay`, if given) through compose's `toPlan`, with budget's
 * resolver and `production: true`, after binding the caller's implementation digests. Returns the
 * plan, its digest, its `RunSettings` digest and its component list, or compose's issues.
 */
export function compileDefinition(
  definition: PublishedDefinition,
  options: DefinitionCompileOptions = {},
): Result<CompiledPlan, readonly Issue[]> {
  const { overlay, implDigests = {} } = options;
  const bind = withDigest(implDigests);
  const overlays = overlay
    ? [{ ...overlay.plan, components: (overlay.plan.components ?? []).map(bind) }]
    : [];
  const source: CodePlan = {
    ...definition.plan,
    components: definition.plan.components.map(bind),
    ...(overlays.length > 0 ? { overlays } : {}),
  };
  const resolved = toPlan(source, compileOptionsOf(options));
  if (!resolved.ok) {
    return resolved;
  }
  const { plan, planDigest } = resolved.value;
  const cell: ShippedCell =
    overlay?.cell ?? (definition.name === "reference-coding" ? "reference" : "conversation");
  return {
    ok: true,
    value: freeze({
      definition: definition.name,
      cell,
      source,
      resolution: resolved.value,
      plan,
      planDigest,
      settings: definition.settings,
      settingsDigest: digestOf(definition.settings),
      strategy: overlay?.strategy ?? definition.strategy,
      verify: overlay?.verify ?? definition.verify,
      components: plan.instances.map((i) => ({
        instance: i.id,
        kind: i.identity.kind,
        version: i.identity.version,
        slot: i.slot,
      })),
    }),
  };
}

/**
 * Every shipped cell for `inputs.model`, compiled: the reference coding definition, its published
 * overlays A1 and A3, and the conversation definition, in that order (REQ-KRN-231 at C0; A2 is C1).
 */
export function compileShipped(
  inputs: CodingInputs,
  options: Pick<DefinitionCompileOptions, "implDigests"> = {},
): Result<readonly CompiledPlan[], readonly Issue[]> {
  const coding = referenceCodingDefinition(inputs);
  const cells = [
    compileDefinition(coding, options),
    ...CODING_OVERLAYS.map((overlay) => compileDefinition(coding, { ...options, overlay })),
    compileDefinition(referenceConversationDefinition(inputs), options),
  ];
  const failed = cells.find((c) => !c.ok);
  return failed && !failed.ok
    ? failed
    : { ok: true, value: freeze(cells.map((c) => (c.ok ? c.value : (undefined as never)))) };
}

/** The filler of one declared kind for `instance`, from its part or from the host's value. */
function fillerOf(
  declaration: ComponentDeclaration,
  instance: ComponentInstance["id"],
  fillers: DefinitionFillers,
): (config: JsonObject) => unknown {
  switch (declaration.kind) {
    case verifyRetry.id:
      return () => verifyRetry as ControlStrategy<unknown>;
    case toolLoop.id:
      return () => toolLoop as ControlStrategy<unknown>;
    case "@heniochos/context#assemble":
      return () => assemble;
    case SUMMARIZE_OLDEST: {
      const names = new Set(SUMMARIZE_OLDEST_KNOBS.knobs.map((k) => k.name));
      return (config) =>
        summarizeOldest(
          instance,
          Object.fromEntries(Object.entries(config).filter(([k]) => names.has(k))) as JsonObject,
        );
    }
    case "@heniochos/tools#codingTools":
      return () => fillers.tools.source;
    case "@heniochos/tools#present":
      return () => present;
    case "@heniochos/instructions#compileInstructions":
      return () => fillers.instructions;
    case TEST_COMMAND_KIND: {
      const { validator } = fillers;
      if (validator === undefined) {
        refuse("a plan with a validator takes verify's test command", ["fillers", "validator"]);
      }
      return () => validator;
    }
    default:
      return refuse(`no published definition declares the kind ${declaration.kind}`, [
        "plan",
        "components",
      ]);
  }
}

/**
 * The components that fill each kind `compiled`'s plan declares, one per kind, for compose's
 * `assemble`. A plan with `tests-pass` takes `fillers.validator`, or `config_invalid` at
 * `["fillers", "validator"]`.
 */
export function definitionComponents(
  compiled: Pick<CompiledPlan, "source" | "plan">,
  fillers: DefinitionFillers,
): readonly Component<unknown>[] {
  const declared = [
    ...compiled.source.components,
    ...(compiled.source.overlays ?? []).flatMap((o) => o.components ?? []),
  ].map((c) => c.declaration);
  return compiled.plan.instances.map((i) => {
    const declaration = declared.find((d) => d.kind === i.identity.kind) as ComponentDeclaration;
    const fill = fillerOf(declaration, i.id, fillers);
    return {
      declaration,
      create: (config) => ({ value: fill(config), dispose: () => undefined }),
    };
  });
}
