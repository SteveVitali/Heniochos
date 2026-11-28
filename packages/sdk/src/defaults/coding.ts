/**
 * The reference coding definition as data (SD-165; REQ-DX-305, REQ-DX-307, REQ-POS-508; U2 §3.2; K7
 * §5.8). It is the code-built plan the composition compiles, its `RunSettings`, its authority mode, its
 * strategy binding and the validator instances it stops on. Every value is one the part that defines it
 * exports, and nothing is typed in that a part already defines. The two compaction values U2 proposes
 * for itself (U2:169), which differ from `context`'s defaults, are the only typed values. The execution
 * envelope is `default@1` by profile, which compiling resolves through `budget`'s resolver, so it has
 * no absent-field infinity and admits zero spawns. The sandbox is on, with an enforcing backend and no
 * network, the authority mode is the confined workspace-write preset under the standing read-only
 * command rules, attended, with no automated reviewer. The plan is unidentified until a composition
 * binds each component's implementation digest from the installed release (T94).
 */
import { GRANT_SET_VOCABULARIES } from "@heniochos/contracts/authority";
import {
  type ComponentDeclaration,
  type KnobSpec,
  type RunSettings,
  SLOT_KEYS,
  type SlotKey,
} from "@heniochos/contracts/compose";
import type { ControlStrategy, StrategyBinding } from "@heniochos/contracts/harness";
import type { ModelRef } from "@heniochos/contracts/model";
import { C0_DEFAULT_PRESET, GRANT_PRESETS, type ModeRequest } from "@heniochos/authority";
import { DEFAULT_EXECUTION_ENVELOPE } from "@heniochos/budget";
import type { CodePlan, PlanComponent } from "@heniochos/compose";
import { CONTEXT_KNOBS, SUMMARIZE_OLDEST } from "@heniochos/context";
import { DEFAULT_PLAN_POLICY } from "@heniochos/effects";
import { INSTRUCTION_KINDS } from "@heniochos/instructions";
import { createAiSdkBackend } from "@heniochos/model-aisdk";
import { MACOS_BACKEND_ID } from "@heniochos/sandbox/macos";
import { verifyRetry } from "@heniochos/strategies";
import { CODING_KNOBS } from "@heniochos/tools";
import { TEST_COMMAND_KIND, TEST_COMMAND_PLACEMENT, VERDICT_KINDS } from "@heniochos/verify";
import { CODING_DEBT, type DebtRecord } from "./debt.js";
import { COMPACTION_KNOBS, U2_COMPACTION_VALUES, digestOf, freeze } from "./values.js";

/** The published definition's name and version: a changed value is a new version and a new plan digest. */
export const CODING_DEFINITION = freeze({ name: "reference-coding", version: "0.1.0" } as const);
/**
 * The version of each component declaration the definition authors for a part that declares no
 * component version of its own. A strategy's own version is used where it has one.
 */
export const DECLARATION_VERSION = "0.1.0";
/** The standing read-only command rules (`authority`'s `rules`-axis preset, Amendment 1 A-14). */
export const READONLY_COMMAND_RULES = "heniochos/preset/readonly-commands@1";

/** The run settings every cell of the definition shares (K7 §5.8): `default@1`, the C0 default preset, the macOS sandbox with no network. */
export const CODING_SETTINGS: RunSettings = freeze({
  envelope: { profile: DEFAULT_EXECUTION_ENVELOPE.profile },
  authority: { policy: C0_DEFAULT_PRESET },
  sandbox: { backend: MACOS_BACKEND_ID, network: "none" },
});
/** The run's authority mode (REQ-SEC-600): the confined preset, attended, the execution profile, and the standing rules. */
export const CODING_MODE: ModeRequest = freeze({
  preset: C0_DEFAULT_PRESET,
  mediation: "attended",
  profile: DEFAULT_EXECUTION_ENVELOPE.profile,
  rules: [READONLY_COMMAND_RULES],
});

const declare = (
  kind: string,
  version: string,
  slot: SlotKey,
  knobs: readonly KnobSpec[],
  extra: Partial<Pick<ComponentDeclaration, "emits" | "placement" | "silent">>,
): ComponentDeclaration =>
  ({
    kind,
    version,
    fills: [slot],
    knobs: structuredClone([...knobs]),
    needs: [],
    emits: [],
    placement: "in-process",
    ...extra,
  }) as ComponentDeclaration;
const silent = (reason: string) => ({ silent: { reason } });
/** The control-strategy component for `strategy`, as the plan and an overlay declare it. */
export const strategyComponent = (strategy: ControlStrategy<unknown>): PlanComponent => ({
  name: "control",
  declaration: declare(
    strategy.id,
    strategy.version,
    SLOT_KEYS.controlStrategy,
    strategy.knobs,
    silent("a pure strategy: the kernel records its binding and its directives"),
  ),
});
/**
 * The coding tools' knobs a plan can carry: `CODING_KNOBS` less `environment`, the child environment
 * allowlist, whose value is an object while its declared effect is `exec-arguments`, which compose
 * admits only as argv data. The composition binds the allowlist at construction (ADR-293).
 */
const CODING_TOOL_KNOBS = CODING_KNOBS.knobs.filter((k) => k.name !== "environment");
/** U2 §3.2's components (U2:152), each filling its slot under the part's exported kind or export name and knobs. */
export const CODING_COMPONENTS: readonly PlanComponent[] = freeze([
  strategyComponent(verifyRetry as ControlStrategy<unknown>),
  {
    name: "assemble",
    declaration: declare(
      "@heniochos/context#assemble",
      DECLARATION_VERSION,
      SLOT_KEYS.contextAssemble,
      CONTEXT_KNOBS.knobs,
      silent("it renders a step's request, which the model plane records"),
    ),
  },
  {
    name: "compact",
    declaration: declare(
      SUMMARIZE_OLDEST,
      DECLARATION_VERSION,
      SLOT_KEYS.contextCompact,
      COMPACTION_KNOBS,
      {
        emits: ["context.compaction.recorded"],
      },
    ),
    config: { ...U2_COMPACTION_VALUES },
  },
  {
    name: "coding-tools",
    declaration: declare(
      "@heniochos/tools#codingTools",
      DECLARATION_VERSION,
      SLOT_KEYS.toolsProvider,
      CODING_TOOL_KNOBS,
      silent("its calls run through the permit's sandboxed handle and settle as effects"),
    ),
  },
  {
    name: "output",
    declaration: declare(
      "@heniochos/tools#present",
      DECLARATION_VERSION,
      SLOT_KEYS.toolsOutput,
      [],
      silent("it bounds a tool output to its budget and spills the rest to a handle"),
    ),
  },
  {
    name: "instructions",
    declaration: declare(
      "@heniochos/instructions#compileInstructions",
      DECLARATION_VERSION,
      SLOT_KEYS.instructionsSource,
      [],
      { emits: [...INSTRUCTION_KINDS] },
    ),
  },
  {
    name: "tests-pass",
    declaration: declare(TEST_COMMAND_KIND, DECLARATION_VERSION, SLOT_KEYS.verifyValidator, [], {
      placement: TEST_COMMAND_PLACEMENT,
      emits: Object.values(VERDICT_KINDS),
    }),
  },
]);

/** What the definition takes from its host: the model it binds, by reference (U2 §3.1). */
export interface CodingInputs {
  readonly model: ModelRef;
}
/** The reference coding definition: its identity, run settings, mode, strategy, the validators it stops on, its plan and its debt. */
export interface CodingDefinition {
  readonly name: typeof CODING_DEFINITION.name;
  readonly version: typeof CODING_DEFINITION.version;
  readonly settings: RunSettings;
  readonly mode: ModeRequest;
  readonly strategy: StrategyBinding;
  /** The plan components whose validators the run's task contract stops on (K7's `verify.stopOn`). */
  readonly verify: { readonly stopOn: readonly string[] };
  readonly plan: CodePlan;
  readonly debt: readonly DebtRecord[];
}

/**
 * The reference coding definition for `inputs.model` (U2 §3.1's `referenceCodingDefinition`). The
 * plan's bound records carry the model through `model-aisdk`'s backend, the authority mode's digest
 * over its preset digests, the sandbox settings' digest and the effect plan policy's; the envelope is
 * the settings' profile, resolved at compile. Pure and frozen.
 */
export function referenceCodingDefinition(inputs: CodingInputs): CodingDefinition {
  const presets = [CODING_MODE.preset, ...(CODING_MODE.rules ?? [])].map(
    (id) => GRANT_PRESETS[id]?.digest,
  );
  return freeze({
    ...CODING_DEFINITION,
    settings: CODING_SETTINGS,
    mode: CODING_MODE,
    strategy: { id: verifyRetry.id, version: verifyRetry.version, knobs: {} },
    verify: { stopOn: ["tests-pass"] },
    plan: {
      components: CODING_COMPONENTS,
      bindings: {
        model: { ref: { ...inputs.model }, adapter: createAiSdkBackend().identity },
        authority: {
          policyDigest: digestOf({ mode: CODING_MODE, presets }),
          vocabulary: GRANT_SET_VOCABULARIES.capability,
        },
        sandbox: {
          backend: CODING_SETTINGS.sandbox.backend,
          configDigest: digestOf(CODING_SETTINGS.sandbox),
        },
        envelope: CODING_SETTINGS.envelope,
        effects: { policyDigest: digestOf(DEFAULT_PLAN_POLICY) },
        secrets: [],
      },
    },
    debt: CODING_DEBT,
  });
}
