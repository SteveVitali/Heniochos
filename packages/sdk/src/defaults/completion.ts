/**
 * The completion gate's pairing at compile (REQ-DX-303; ADR-294). A definition whose strategy declares
 * validators (`verify-retry`) compiles only with its bound task contract and a validator paired to it:
 * verify's own constructor, `createCompletionGate`, runs once over the compiled assembly's validator
 * before the kernel's per-run factory is returned, so a definition missing its required verification
 * is refused before any run starts, never at a run's first finish. A definition whose strategy
 * declares none (`tool-loop`: the conversation definition and the A3 overlay) binds no gate. `sdk`
 * adds no mechanism and imports no kernel: the factory's type is structural over `contracts` and
 * `verify` types, and it is the kernel's `deps.completion` (T94).
 */
import type { Clock, RunRef } from "@heniochos/contracts";
import type { Assembly } from "@heniochos/contracts/compose";
import type { TaskContract } from "@heniochos/contracts/harness";
import {
  type AttemptLimits,
  type CompletionGateDeps,
  type VerificationHistory,
  type VerifyCompletionGate,
  createCompletionGate,
  validatorsFromAssembly,
} from "@heniochos/verify";
import type { CodingDefinition } from "./coding.js";
import { refuse, strategyOf } from "./task.js";

/** What compiling a definition gives the pairing: the bound plan's run and the assembly built from it. */
export interface CompiledDefinition {
  readonly run: RunRef;
  readonly assembly: Assembly;
}
/** The gate's task, bounds and seams, all from the caller; the validator's own seams stay the composition's. */
export interface CompletionInputs {
  /** The run's task contract, bound by `bindCodingTask`; none for a definition that declares no validator. */
  readonly task?: TaskContract;
  readonly limits?: AttemptLimits;
  readonly snapshot: CompletionGateDeps["snapshot"];
  readonly history?: VerificationHistory;
  readonly clock?: Clock;
}
/** A run's completion gate from the run and the kernel's head reader: the kernel's `deps.completion`, structurally. */
export type CompletionGateFactory = (
  run: RunRef,
  seams: { readonly head?: CompletionGateDeps["head"] },
) => VerifyCompletionGate;

/**
 * Pairs `definition`'s verification at compile. For a strategy that declares validators, it refuses a
 * task whose class is not `verified` (`config_invalid` at `["config", "task", "acceptance", "class"]`),
 * then constructs verify's gate once, which refuses a task it cannot bind (`task_invalid`), a missing
 * validator (`validator_missing`) and one that is not the requirement's exact oracle
 * (`oracle_mismatch`), and returns the per-run factory. For a strategy that declares none, it returns
 * no factory, and refuses a task given to it (`config_invalid` at `["config", "task"]`).
 */
export function pairCompletionGate(
  definition: Pick<CodingDefinition, "strategy">,
  compiled: CompiledDefinition,
  inputs: CompletionInputs,
): CompletionGateFactory | undefined {
  const { strategy } = strategyOf(definition);
  const declaresValidators = (strategy.requires.validators ?? []).length > 0;
  if (!declaresValidators) {
    if (inputs.task !== undefined) {
      refuse("a definition that declares no validator binds no task contract", ["config", "task"]);
    }
    return undefined;
  }
  if (inputs.task?.acceptance.class !== "verified") {
    refuse("a definition that declares validators binds a verified task", [
      "config",
      "task",
      "acceptance",
      "class",
    ]);
  }
  const [validator] = validatorsFromAssembly(compiled.assembly);
  const config = { task: inputs.task, ...(inputs.limits ? { limits: inputs.limits } : {}) };
  const deps: CompletionGateDeps = {
    run: compiled.run,
    snapshot: inputs.snapshot,
    ...(validator ? { validator } : {}),
    ...(inputs.history ? { history: inputs.history } : {}),
    ...(inputs.clock ? { clock: inputs.clock } : {}),
  };
  // The pairing check itself: verify's constructor binds the task and pairs its validator, calling no seam.
  createCompletionGate(config, deps);
  return (run, seams) =>
    createCompletionGate(config, { ...deps, run, ...(seams.head ? { head: seams.head } : {}) });
}
