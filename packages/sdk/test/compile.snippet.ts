// The sdk docs page's snippet, shown there as it is (REQ-DX-305): it compiles the reference coding
// definition to its plan and plan digest through compose, with budget's resolver, and binds its
// verification task over a stand-in test-command configuration. `test/docs.test.ts` runs it.
import { resolveExecutionEnvelope } from "@heniochos/budget";
import { toPlan } from "@heniochos/compose";
import {
  type CodingTaskFields,
  VERIFICATION_POLICIES,
  bindCodingTask,
  referenceCodingDefinition,
} from "@heniochos/sdk";
import type { TestCommandConfig } from "@heniochos/verify";

/** The model the definition binds, by reference. */
export const MODEL = { endpoint: "local-endpoint", model: "example-model" };
/** A stand-in test command for one task: its argv, its workspace, and U2:154's policies. */
const TESTS: TestCommandConfig = {
  instance: "tests-pass",
  version: "0.1.0",
  implDigest: `sha256:${"9".repeat(64)}`,
  argv: ["/usr/bin/make", "test"],
  cwd: "/workspace",
  timeoutMs: 30_000,
  receipt: { executed: "executed", failed: "failed" },
  minExecuted: 1,
  validator: {
    declaration: {
      scorer: { id: "@heniochos/verify#testCommand", version: "0.1.0" },
      scale: { kind: "binary" },
      direction: "higher",
      gating: true,
      threshold: true,
    },
    onNotScorable: VERIFICATION_POLICIES.onNotScorable,
  },
  onFail: VERIFICATION_POLICIES.onFail,
};

/** Compiles the definition to its plan digest, and binds the run's task contract from `fields`. */
export function compileReference(fields: CodingTaskFields) {
  const definition = referenceCodingDefinition({ model: MODEL });
  const compiled = toPlan(definition.plan, {
    resolveEnvelope: resolveExecutionEnvelope,
    production: true,
  });
  if (!compiled.ok) {
    throw new Error("the definition does not compile");
  }
  const task = bindCodingTask(definition, TESTS, fields);
  return { plan: compiled.value.plan, planDigest: compiled.value.planDigest, task };
}
