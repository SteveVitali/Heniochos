// T93a's package-test fixtures (REQ-DX-303; ADR-294): the task's own fields, a test-command
// configuration carrying U2:154's policies, verify's test-command binding over stand-in seams it never
// calls (tests only: nothing under `src` uses a stand-in seam), and the compile: compose's `toPlan`
// with budget's resolver, `createPlanBinder(...).bind` and `assemble`, over stand-in fillers whose
// validator slot answers that binding. Synthetic values only.
import { createHash } from "node:crypto";
import type { ContentRef, Digest, RunRef } from "@heniochos/contracts";
import { type Assembly, type ResolvedPlan, SLOT_KEYS } from "@heniochos/contracts/compose";
import { resolveExecutionEnvelope } from "@heniochos/budget";
import { type CodePlan, assemble, createPlanBinder, toPlan } from "@heniochos/compose";
import { type CodingTaskFields, VERIFICATION_POLICIES } from "@heniochos/sdk";
import {
  type TestCommandConfig,
  type TestCommandDeps,
  type ValidatorBinding,
  createTestCommand,
} from "@heniochos/verify";

export const MODEL = { endpoint: "fixture-endpoint", model: "fixture-model" };
export const H = (c: string): `sha256:${string}` => `sha256:${c.repeat(64)}`;
const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-t93a", storeEpoch: 0 };
export const RUN = { scope: SCOPE, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a00" } as RunRef;
const content = (n: number) =>
  ({
    origin: SCOPE,
    erasureScope: "conversation:fixture",
    epoch: 0,
    digest: `hmac-sha256:${String(n).repeat(64)}`,
    digestDomain: "keyed-content@1",
    byteLength: 16,
  }) as ContentRef;
const ref = (c: string) => ({ schema: { id: "heniochos/case@1", digest: H("c") }, digest: H(c) });
/** The task's own fields, as a composition would capture them. */
export const FIELDS = {
  id: "task-1",
  revision: 0,
  instruction: content(2),
  authoredBy: { kind: "principal", principal: "principal-operator" },
  scope: { workspace: ref("b"), exclusions: [] },
  aggregation: ref("a"),
  requirement: {
    id: "tests",
    statement: content(3),
    predicate: { kind: "assertion-group", definition: ref("f") },
    evidence: [ref("e")],
    coverage: {
      domain: content(4),
      exclusions: [],
      adequacy: "bounded-fixture",
      acceptedLimitations: [],
    },
  },
} as unknown as CodingTaskFields;

/** A test-command configuration for `tests-pass` with U2:154's policies, and any member in `over`. */
export const configOf = (over: Partial<TestCommandConfig> = {}): TestCommandConfig => ({
  instance: "tests-pass",
  version: "0.1.0",
  implDigest: H("9"),
  argv: ["/fixture/bin/check"],
  cwd: "/fixture/workspace",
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
  ...over,
});

const unused = () => Promise.reject(new Error("a stand-in seam is never called"));
const STAND_INS = {
  gate: { run: unused },
  context: {},
  exec: {},
  fence: {},
  budget: { admit: unused },
  propose: unused,
  capture: unused,
} as unknown as TestCommandDeps;
/** verify's test-command binding for `config`, as `createTestCommand` derives it over stand-in seams. */
export const bindingOf = (config: TestCommandConfig): ValidatorBinding =>
  createTestCommand(config, STAND_INS).binding;

export interface Compiled {
  readonly plan: ResolvedPlan;
  readonly planDigest: Digest;
  readonly run: RunRef;
  readonly assembly: Assembly;
}
/** Compiles `plan` through compose, its validator slot's stand-in filler answering `binding`. */
export async function compile(plan: CodePlan, binding = bindingOf(configOf())): Promise<Compiled> {
  const resolved = toPlan(plan, { resolveEnvelope: resolveExecutionEnvelope, production: true });
  if (!resolved.ok) {
    throw new Error(JSON.stringify(resolved.error));
  }
  const texts = new Map<string, string>();
  const plans = {
    // The plan's structural ref: plain `sha256:` over its canonical text (ADR-402).
    put: async (p: { planDigest: string; canonical: string }) => (
      texts.set(p.planDigest, p.canonical),
      {
        digest: `sha256:${createHash("sha256").update(p.canonical).digest("hex")}` as const,
        digestDomain: "structural@1" as const,
        byteLength: Buffer.byteLength(p.canonical),
      }
    ),
    get: async (d: string) => texts.get(d),
  };
  const bound = await createPlanBinder({}, { plans }).bind(RUN, resolved.value);
  if (!bound.ok) {
    throw new Error(JSON.stringify(bound.error));
  }
  const validator = { binding, validate: unused };
  const declared = [
    ...plan.components,
    ...(plan.overlays ?? []).flatMap((o) => o.components ?? []),
  ];
  const components = declared.map(({ declaration }) => ({
    declaration,
    create: () => ({
      value: declaration.fills.includes(SLOT_KEYS.verifyValidator) ? validator : () => undefined,
      dispose: () => undefined,
    }),
  }));
  const assembly = await assemble(bound.value, { components, seams: {} });
  if (!assembly.ok) {
    throw new Error(JSON.stringify(assembly.error));
  }
  const { plan: resolvedPlan, planDigest } = resolved.value;
  return { plan: resolvedPlan, planDigest, run: RUN, assembly: assembly.value };
}
