// T93a AC1 and AC2 (REQ-DX-303; ADR-294; T93 AC2 (moved)): the verified definition's task contract,
// bound from its `verify.stopOn`, its `tests-pass` component, the test-command configuration and its
// strategy's resolved `maxRounds`, with U2:154's policies as data; and its pairing at compile, where
// verify's own constructor refuses each variant missing its required verification before any factory
// is returned. The conversation definition and the A3 overlay compile with no gate. The kernel half is
// `tooling/test/sdk-verification.test.mjs`'s; variant (e), the gate unbound under `verify-retry`, is
// the kernel's own refusal, held by `packages/kernel/test/completion.test.ts` ("admits a strategy that
// declares a validator only with the gate bound"). The design note is frozen, so its text is an invariant.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type EventSeq, RefusedError } from "@heniochos/contracts";
import { SLOT_KEYS } from "@heniochos/contracts/compose";
import type { TaskContract } from "@heniochos/contracts/harness";
import type { CodePlan } from "@heniochos/compose";
import { TASK_VALIDATORS, TOOL_LOOP_ID, selectStrategy, toolLoop } from "@heniochos/strategies";
import { TEST_COMMAND_KIND, bindTaskContract, createCompletionGate } from "@heniochos/verify";
import {
  ABLATE_VALIDATOR,
  CODING_COMPONENTS,
  CODING_VALUES,
  CONVERSATION_DEFINITION,
  VERIFICATION_POLICIES,
  bindCodingTask,
  pairCompletionGate,
  referenceCodingDefinition,
  referenceConversationDefinition,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { type Compiled, FIELDS, H, MODEL, RUN, bindingOf, compile, configOf } from "./support.js";

const U2 = readFileSync(
  fileURLToPath(new URL("../../../docs/design/U2_reference_agent_cli.md", import.meta.url)),
  "utf8",
);
const coding = () => referenceCodingDefinition({ model: MODEL });
const conversation = () => referenceConversationDefinition({ model: MODEL });
const task = (config = configOf()) => bindCodingTask(coding(), config, FIELDS);
const snapshot = async () => H("1");
/** A3 as a definition: the overlay's strategy and stop set over the coding definition, and its plan. */
const a3 = () => ({
  ...coding(),
  strategy: ABLATE_VALIDATOR.strategy ?? coding().strategy,
  verify: ABLATE_VALIDATOR.verify ?? coding().verify,
  plan: { ...coding().plan, overlays: [ABLATE_VALIDATOR.plan] } as CodePlan,
});
/** The code and path of the refusal `act` throws, or undefined when it throws none. */
function refusalOf(act: () => unknown): { code: string; path: unknown } | undefined {
  try {
    act();
  } catch (e) {
    if (e instanceof RefusedError) {
      return { code: e.code, path: e.refusal.path };
    }
    throw e;
  }
  return undefined;
}
const invalid = (...path: (string | number)[]) => ({ code: "sdk/config_invalid", path });
const ids = (c: Compiled) => c.plan.instances.map((i) => i.id).sort();

describe("the verified definition's task contract (T93a AC1)", () => {
  it("binds one required requirement whose oracle is the test command the configuration derives, with U2:154's policies", () => {
    const definition = coding();
    const config = configOf();
    const contract = task(config);
    const [requirement] = contract.requirements;
    const binding = bindingOf(config);
    expect(requirement?.oracle).toEqual({
      instance: binding.instance,
      component: binding.component,
      configDigest: binding.configDigest,
    });
    const testsPass = CODING_COMPONENTS.find((c) => c.name === "tests-pass")?.declaration;
    expect(testsPass?.kind).toBe(TEST_COMMAND_KIND);
    expect(requirement?.oracle.component).toMatchObject({
      kind: testsPass?.kind,
      version: testsPass?.version,
    });
    expect([requirement?.oracle.instance]).toEqual(definition.verify.stopOn);
    expect(contract.binding.stopOn).toEqual(definition.verify.stopOn);
    expect(contract.acceptance).toEqual({
      required: [requirement?.id],
      mode: "all",
      class: "verified",
    });
    // U2:154's policies: repair rounds after a failing test, and a block on an errored or not-scorable validator.
    expect(U2).toContain("A failing test allows at most two repair rounds after the first test");
    expect(U2).toContain(
      "an errored/not-scorable validator blocks completion with `verification_unavailable`",
    );
    expect(VERIFICATION_POLICIES).toEqual({ onFail: "retry", onNotScorable: "block" });
    expect(requirement).toMatchObject(VERIFICATION_POLICIES);
    expect(bindTaskContract(contract)).toMatchObject({ ok: true });
    expect(Object.isFrozen(contract.requirements)).toBe(true);
    // The strategy requests no validator absent from the contract: only the task contract's own.
    const selected = selectStrategy(definition.strategy);
    expect(selected.ok && selected.value.strategy.requires.validators).toEqual([TASK_VALIDATORS]);
  });

  it("refuses a configuration that is not the definition's, a missing one, and a definition that stops on no validator", () => {
    const declared = configOf().validator;
    const cases: readonly (readonly [string, ReturnType<typeof configOf> | undefined, string[]])[] =
      [
        ["instance", configOf({ instance: "other" }), ["config", "instance"]],
        ["version", configOf({ version: "0.2.0" }), ["config", "version"]],
        ["onFail", configOf({ onFail: "block" }), ["config", "onFail"]],
        [
          "onNotScorable",
          configOf({ validator: { ...declared, onNotScorable: "retry" } }),
          ["config", "validator", "onNotScorable"],
        ],
        ["missing, variant (d)", undefined, ["config"]],
      ];
    for (const [name, config, path] of cases) {
      expect(
        refusalOf(() => bindCodingTask(coding(), config, FIELDS)),
        name,
      ).toEqual(invalid(...path));
    }
    for (const definition of [conversation(), a3()]) {
      expect(refusalOf(() => bindCodingTask(definition, configOf(), FIELDS))).toEqual(
        invalid("definition", "verify", "stopOn"),
      );
    }
  });

  it("takes maxRounds from the strategy's resolved knob, which follows the knob when it changes", () => {
    const selected = selectStrategy(coding().strategy);
    expect(selected.ok).toBe(true);
    const resolved = selected.ok ? selected.value.binding.knobs.maxRounds : undefined;
    expect(task().maxRounds).toBe(resolved);
    expect(task().maxRounds).toBe(CODING_VALUES.repair.maxRounds);
    const knob = { ...coding(), strategy: { ...coding().strategy, knobs: { maxRounds: 2 } } };
    expect(bindCodingTask(knob, configOf(), FIELDS).maxRounds).toBe(2);
    // `tool-loop` declares no validator and resolves no rounds, so it binds no verified task.
    const loop = { ...coding(), strategy: a3().strategy };
    expect(refusalOf(() => bindCodingTask(loop, configOf(), FIELDS))).toEqual(
      invalid("definition", "strategy"),
    );
  });

  it("keeps the argv outside the plan digest: two configurations differing only in argv give one plan digest and two contract identities", async () => {
    const [first, second] = [configOf(), configOf({ argv: ["/fixture/bin/other"] })];
    const identity = (t: TaskContract) => {
      const bound = bindTaskContract(t);
      return bound.ok ? bound.value.identity : undefined;
    };
    const [a, b] = [identity(task(first)), identity(task(second))];
    expect(a).toBeDefined();
    expect(b).toBeDefined();
    expect(a).not.toBe(b);
    const plans = [await compile(coding().plan), await compile(coding().plan, bindingOf(second))];
    expect(new Set(plans.map((p) => p.planDigest)).size).toBe(1);
  });
});

describe("the completion gate's pairing at compile (T93a AC2)", () => {
  it("pairs the verified definition through verify's constructor and returns the kernel's per-run factory", async () => {
    const compiled = await compile(coding().plan);
    const factory = pairCompletionGate(coding(), compiled, { task: task(), snapshot });
    expect(typeof factory).toBe("function");
    const gate = factory?.(compiled.run, { head: async () => 7 as EventSeq });
    expect(gate?.required).toBe(true);
    expect(gate?.task.required.map((r) => r.oracle.instance)).toEqual(coding().verify.stopOn);
    expect(gate?.limits.rounds).toBe(CODING_VALUES.repair.maxRounds);
  });

  it("refuses each variant missing its required verification when the pairing is called, before any factory", async () => {
    const published = task();
    const plan = coding().plan;
    const unpaired = {
      ...plan,
      components: plan.components.filter((c) => c.name !== "tests-pass"),
    };
    const reclassed: TaskContract = {
      ...published,
      acceptance: { required: [], mode: "all", class: "unverified" },
      binding: { ...published.binding, stopOn: [] },
    };
    const variants = [
      ["(a) tests-pass removed", unpaired, configOf(), published, "verify/validator_missing"],
      ["(b) another configuration", plan, configOf({ argv: ["/x"] }), published, "oracle"],
      ["(b) another version", plan, configOf({ version: "0.2.0" }), published, "oracle"],
      ["(b) another implementation", plan, configOf({ implDigest: H("8") }), published, "oracle"],
      [
        "(c) required set emptied",
        plan,
        configOf(),
        { ...published, acceptance: { ...published.acceptance, required: [] } },
        "verify/task_invalid",
      ],
      ["(f) reclassed unverified", plan, configOf(), reclassed, "sdk/config_invalid"],
    ] as const;
    const expected: Readonly<Record<string, { code: string; path: unknown }>> = {
      "verify/validator_missing": { code: "verify/validator_missing", path: ["deps", "validator"] },
      oracle: { code: "verify/oracle_mismatch", path: ["oracle"] },
      "verify/task_invalid": {
        code: "verify/task_invalid",
        path: ["config", "task", "acceptance", "required"],
      },
      "sdk/config_invalid": invalid("config", "task", "acceptance", "class"),
    };
    for (const [name, variantPlan, config, variantTask, code] of variants) {
      const compiled = await compile(variantPlan, bindingOf(config));
      const paired = () => pairCompletionGate(coding(), compiled, { task: variantTask, snapshot });
      expect(refusalOf(paired), name).toEqual(expected[code]);
    }
    // (d), no configuration, is the binding's refusal before the pairing is reached (AC1).
    expect(refusalOf(() => bindCodingTask(coding(), undefined, FIELDS))).toEqual(invalid("config"));
    // Unrefused, (f) would pass verify's constructor, its gate requiring nothing.
    expect(createCompletionGate({ task: reclassed }, { run: RUN, snapshot }).required).toBe(false);
  });

  it("compiles the A3 overlay and the conversation definition with no gate, their control toolLoop's", async () => {
    for (const definition of [conversation(), a3()]) {
      const compiled = await compile(definition.plan);
      expect(pairCompletionGate(definition, compiled, { snapshot })).toBeUndefined();
      expect(
        refusalOf(() => pairCompletionGate(definition, compiled, { task: task(), snapshot })),
      ).toEqual(invalid("config", "task"));
      const slots = compiled.plan.instances.map((i) => [i.slot, i.identity.kind]);
      expect(slots).toContainEqual([SLOT_KEYS.controlStrategy, TOOL_LOOP_ID]);
      expect(slots.some(([slot]) => slot === SLOT_KEYS.verifyValidator)).toBe(false);
      expect(definition.strategy.id).toBe(TOOL_LOOP_ID);
    }
  });

  it("states the conversation definition as data over the coding definition, under its own identity", async () => {
    const [chat, base] = [conversation(), coding()];
    expect([chat.name, chat.version]).toEqual([
      CONVERSATION_DEFINITION.name,
      CONVERSATION_DEFINITION.version,
    ]);
    expect(new Set([chat.name, base.name, ABLATE_VALIDATOR.name]).size).toBe(3);
    expect([chat.settings, chat.mode, chat.debt]).toEqual([base.settings, base.mode, base.debt]);
    expect(chat.settings).toBe(base.settings);
    expect(chat.plan.bindings).toEqual(base.plan.bindings);
    expect(chat.strategy).toEqual({ id: toolLoop.id, version: toolLoop.version, knobs: {} });
    expect(chat.verify).toEqual({ stopOn: [] });
    const names = base.plan.components.map((c) => c.name).filter((n) => n !== "tests-pass");
    expect(chat.plan.components.map((c) => c.name)).toEqual(names);
    for (const c of chat.plan.components.filter((x) => x.name !== "control")) {
      expect(c).toBe(base.plan.components.find((x) => x.name === c.name));
    }
    expect(chat.plan.components.find((c) => c.name === "control")).toEqual(
      ABLATE_VALIDATOR.plan.components?.[0],
    );
    // Its plan digest differs from A3's, whose resolved plan records its overlay; the instances are the same.
    const [own, overlay] = [await compile(chat.plan), await compile(a3().plan)];
    expect(own.planDigest).not.toBe(overlay.planDigest);
    expect(ids(own)).toEqual(ids(overlay));
  });
});
