/**
 * The reference coding definition's verification task (REQ-DX-303; U2:154; ADR-294). The run's task
 * contract is bound from three inputs: the published verified definition, which fixes the validator
 * instance it stops on (`verify.stopOn`), that instance's component (`tests-pass`, the test command)
 * and the repair rounds its strategy resolves; the task's test-command configuration, whose digest is
 * the oracle's identity, so the argv sits outside the plan digest; and the task's own fields, which a
 * composition captures. U2:154's two policies are data here. Every refusal is the construction
 * convention's `config_invalid` at the offending path, thrown before anything is compiled.
 */
import { RefusedError, digest, refusal } from "@heniochos/contracts";
import type { TaskContract } from "@heniochos/contracts/harness";
import { type SelectedStrategy, TASK_VALIDATORS, selectStrategy } from "@heniochos/strategies";
import { TEST_COMMAND_KIND, type TestCommandConfig } from "@heniochos/verify";
import type { CodingDefinition } from "./coding.js";
import { freeze } from "./values.js";

/** The part id `sdk`'s refusals carry. */
const PART = "sdk";
type Requirement = TaskContract["requirements"][number];
type Instance = Requirement["oracle"]["instance"];

/**
 * U2:154's verification policies, as data: a failing test is repaired (`retry`, within the strategy's
 * rounds), and an errored or not-scorable validator blocks completion with `verification_unavailable`
 * (`block`), so a verified run never escalates without end.
 */
export const VERIFICATION_POLICIES = freeze({ onFail: "retry", onNotScorable: "block" } as const);

/** The task's own fields, which the definition does not fix and a composition captures (T94). */
export interface CodingTaskFields extends Pick<
  TaskContract,
  "id" | "revision" | "instruction" | "authoredBy" | "scope"
> {
  /** The aggregation rule the task's binding names. */
  readonly aggregation: TaskContract["binding"]["aggregation"];
  /** The one requirement's own fields: its id, statement, predicate, evidence and coverage. */
  readonly requirement: Pick<
    TaskContract["requirements"][number],
    "id" | "statement" | "predicate" | "evidence" | "coverage"
  >;
}

/** Throws the construction convention's `config_invalid` at `path`. */
export function refuse(reason: string, path: readonly (string | number)[]): never {
  throw new RefusedError(PART, refusal("config_invalid", reason, path));
}

/** The definition's strategy, selected with every knob resolved, or `config_invalid` at its binding. */
export function strategyOf(definition: Pick<CodingDefinition, "strategy">): SelectedStrategy {
  const selected = selectStrategy(definition.strategy);
  if (!selected.ok) {
    refuse(selected.error.reason, ["definition", "strategy", ...(selected.error.path ?? [])]);
  }
  return selected.value;
}

/**
 * The repair rounds the definition's strategy resolves: its `maxRounds` knob (`verify-retry`'s counts
 * the first test and its repairs). A strategy that declares a validator other than the task
 * contract's, or resolves no rounds, binds no verified task.
 */
function roundsOf(definition: Pick<CodingDefinition, "strategy">): number {
  const { strategy, binding } = strategyOf(definition);
  const declared = strategy.requires.validators ?? [];
  const rounds = binding.knobs.maxRounds;
  const isTaskOnly = declared.length > 0 && declared.every((v) => v === TASK_VALIDATORS);
  if (!isTaskOnly || !Number.isSafeInteger(rounds)) {
    refuse("the strategy declares the task contract's validators and resolves maxRounds", [
      "definition",
      "strategy",
    ]);
  }
  return rounds as number;
}

/** The configuration's mismatch with the definition and U2:154's policies, by path, or none. */
function mismatchOf(config: TestCommandConfig, instance: string, version: string) {
  const checks: readonly (readonly [boolean, readonly string[]])[] = [
    [config.instance === instance, ["config", "instance"]],
    [config.version === version, ["config", "version"]],
    [config.onFail === VERIFICATION_POLICIES.onFail, ["config", "onFail"]],
    [
      config.validator?.onNotScorable === VERIFICATION_POLICIES.onNotScorable,
      ["config", "validator", "onNotScorable"],
    ],
  ];
  return checks.find(([holds]) => !holds)?.[1];
}

/**
 * The run's task contract for the verified `definition` (REQ-DX-303): one requirement whose exact
 * oracle is the test command `config` configures, required, with the class `verified`, `stopOn` its
 * instance alone, `maxRounds` the strategy's resolved knob and U2:154's policies. A definition that
 * stops on no validator, a missing configuration, or one whose instance, version or policies are not
 * the definition's, refuses `config_invalid` at its path. Pure; the result is frozen.
 */
export function bindCodingTask(
  definition: Pick<CodingDefinition, "strategy" | "verify" | "plan">,
  config: TestCommandConfig | undefined,
  fields: CodingTaskFields,
): TaskContract {
  const [instance, ...others] = definition.verify.stopOn;
  if (instance === undefined || others.length > 0) {
    refuse("a verified definition stops on one validator", ["definition", "verify", "stopOn"]);
  }
  const component = definition.plan.components.find((c) => c.name === instance)?.declaration;
  if (component?.kind !== TEST_COMMAND_KIND) {
    refuse("the stopped-on instance is the plan's test command", ["definition", "verify"]);
  }
  if (typeof config !== "object" || config === null) {
    refuse("a verified definition binds a test-command configuration", ["config"]);
  }
  const mismatch = mismatchOf(config, instance, component.version);
  if (mismatch) {
    refuse("the configuration is the definition's test command, with U2:154's policies", mismatch);
  }
  const configDigest = digest(config);
  if (!configDigest.ok) {
    refuse("the configuration has a canonical form", ["config"]);
  }
  const rounds = roundsOf(definition);
  const oracle: Requirement["oracle"] = {
    // The instance is the definition's own, checked equal above.
    instance: instance as Instance,
    component: { kind: TEST_COMMAND_KIND, version: config.version, implDigest: config.implDigest },
    configDigest: configDigest.value,
  };
  const { aggregation, requirement, ...task } = structuredClone(fields);
  return freeze<TaskContract>({
    ...task,
    requirements: [
      {
        ...requirement,
        oracle,
        trigger: "pre-finish",
        freshness: { workspace: "exact-generation" },
        ...VERIFICATION_POLICIES,
      },
    ],
    acceptance: { required: [requirement.id], mode: "all", class: "verified" },
    binding: { stopOn: [oracle.instance], aggregation },
    maxRounds: rounds,
  });
}
