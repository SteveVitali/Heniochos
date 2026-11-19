// T12 AC6 and AC7 (REQ-ARCH-217; SD-041, SD-134; ADR-066, ADR-067): the verification TaskContract
// and the coordination DelegationTaskContract are distinct; a task contract missing a required
// binder fails; maxRounds counts the initial round plus repairs; a policy not-scorable outcome is
// neither errored nor a failure. Participant, Scorer, Spawner, the engine ports, ContextControl's
// C0 subset and the instruction-manifest and skills-index items sit at their homes over sourced records.
import { readFileSync } from "node:fs";
import { describe, expect, expectTypeOf, it } from "vitest";
import type { DelegationTaskContract, Spawner } from "../src/coordination/index.js";
import {
  type ContextControl,
  type Participant,
  type RunEnv,
  type RunHandle,
  type TaskContract,
  checkTaskContract,
  repairRounds,
} from "../src/harness/index.js";
import { type JsonSchema, check, seamTypeHomes, validator } from "../src/index.js";
import type { Scorer } from "../src/measurement/index.js";
import { DelegationTaskContractSchema, SpawnRequestSchema } from "../src/sources/coordination.js";
import {
  ContextEditSchema,
  InstructionItemSchema,
  PrincipalInputSchema,
  RunSpecSchema,
  SkillIndexItemSchema,
  TaskContractSchema,
} from "../src/sources/harness.js";
import { ScoringSubjectSchema } from "../src/sources/measurement.js";
import { OutcomeRecordSchema } from "../src/sources/outcomes.js";
import { PACKAGE_DIR } from "./support/node.js";
import { H, immutableRef, recordRef, runRef, scope } from "./support/values.js";

const valid = (schema: object, value: unknown) =>
  check(schema, JSON.parse(JSON.stringify(value))).ok;
const report = (entry: string) =>
  JSON.parse(readFileSync(`${PACKAGE_DIR}api/${entry}.api.json`, "utf8")) as {
    exports: Record<string, { kind: string }>;
  };
const content = {
  origin: scope,
  erasureScope: "es-1",
  epoch: 0,
  digest: `hmac-sha256:${"a".repeat(64)}`,
  digestDomain: "keyed-content@1",
  byteLength: 12,
};
const eventRef = { run: runRef, seq: 4, hash: H("e") };
const operation = { scope, principal: "principal-1", id: "op-1" };
const requirement = (id: string, instance: string) => ({
  id,
  statement: content,
  predicate: { kind: "assertion-group", definition: immutableRef },
  oracle: {
    component: { kind: "@heniochos/verify#testCommand", version: "0.1.0", implDigest: H("1") },
    configDigest: H("2"),
    instance,
  },
  evidence: [immutableRef],
  trigger: "pre-finish",
  coverage: {
    domain: content,
    exclusions: [],
    adequacy: "bounded-fixture",
    acceptedLimitations: [],
  },
  freshness: { workspace: "exact-generation" },
  onFail: "retry",
  onNotScorable: "block",
});
const task = {
  id: "task-1",
  revision: 1,
  instruction: content,
  authoredBy: { kind: "principal", principal: "principal-1" },
  scope: { workspace: immutableRef, exclusions: [] },
  requirements: [requirement("tests-pass", "ci-tests"), requirement("lint-clean", "ci-lint")],
  acceptance: { required: ["tests-pass", "lint-clean"], mode: "all", class: "verified" },
  binding: { stopOn: ["ci-tests", "ci-lint"], aggregation: immutableRef },
  maxRounds: 3,
};
const delegation = {
  task: "task-2",
  owner: "principal-1",
  base: 0,
  parent: runRef,
  parentSpawnEffect: { run: runRef, ordinal: 2 },
  definition: H("3"),
  input: content,
  inputDigest: content.digest,
  resultSchema: H("4"),
  domain: immutableRef,
  authorityCeiling: H("5"),
  derivation: eventRef,
  funding: "res-1",
  limits: {
    expiry: "2026-11-13T00:00:00Z",
    attended: false,
    depthLeft: 1,
    spawnsLeft: 2,
    concurrencyPermit: "permit-1",
  },
  placement: immutableRef,
  operation,
};
const codes = (t: unknown) => {
  const r = checkTaskContract(t as TaskContract);
  return r.ok ? [] : r.error.map((i) => i.code);
};

describe("TaskContract and DelegationTaskContract (AC6; REQ-ARCH-217)", () => {
  it("are distinct types and schemas: neither validates as the other", () => {
    expect((TaskContractSchema as { $id?: string }).$id).toBe(
      "heniochos/verification/task-contract@1",
    );
    expect((DelegationTaskContractSchema as { $id?: string }).$id).toBe(
      "heniochos/coordination/delegation-task-contract@1",
    );
    expect(valid(TaskContractSchema, task)).toBe(true);
    expect(valid(DelegationTaskContractSchema, delegation)).toBe(true);
    expect(valid(TaskContractSchema, delegation)).toBe(false);
    expect(valid(DelegationTaskContractSchema, task)).toBe(false);
    expectTypeOf<TaskContract>().not.toMatchTypeOf<DelegationTaskContract>();
    expectTypeOf<DelegationTaskContract>().not.toMatchTypeOf<TaskContract>();
  });

  it("a task contract missing one required binder fails validation", () => {
    for (const member of [
      "requirements",
      "acceptance",
      "binding",
      "maxRounds",
      "scope",
      "instruction",
    ]) {
      const { [member]: _gone, ...rest } = task as Record<string, unknown>;
      expect(valid(TaskContractSchema, rest), member).toBe(false);
    }
    const { oracle: _o, ...unbound } = requirement("tests-pass", "ci-tests");
    expect(valid(TaskContractSchema, { ...task, requirements: [unbound] })).toBe(false);
    expect(codes(task)).toEqual([]);
    expect(codes({ ...task, binding: { ...task.binding, stopOn: ["ci-tests"] } })).toEqual([
      "verify/binder_missing",
    ]);
    expect(
      codes({ ...task, binding: { ...task.binding, stopOn: ["ci-tests", "ci-lint", "ci-extra"] } }),
    ).toEqual(["verify/binder_unbound"]);
    expect(
      codes({ ...task, binding: { ...task.binding, stopOn: ["ci-tests", "ci-tests", "ci-lint"] } }),
    ).toEqual(["verify/binder_duplicate"]);
    expect(
      codes({
        ...task,
        acceptance: { ...task.acceptance, required: ["tests-pass", "lint-clean", "docs"] },
      }),
    ).toEqual(["verify/required_unknown"]);
    expect(
      codes({
        ...task,
        acceptance: { ...task.acceptance, required: [] },
        binding: { ...task.binding, stopOn: [] },
      }),
    ).toEqual(["verify/required_empty"]);
    expect(
      codes({
        ...task,
        acceptance: { ...task.acceptance, class: "unverified", required: [] },
        binding: { ...task.binding, stopOn: [] },
      }),
    ).toEqual([]);
    expect(
      codes({ ...task, requirements: [...task.requirements, requirement("tests-pass", "ci-x")] }),
    ).toEqual(["verify/requirement_duplicate"]);
  }, 30_000);

  it("maxRounds counts the initial round plus repairs: 3 is one initial round and two repairs, and 0 is refused", () => {
    expect(repairRounds(task.maxRounds)).toBe(2);
    expect(repairRounds(1)).toBe(0);
    expect(valid(TaskContractSchema, { ...task, maxRounds: 1 })).toBe(true);
    expect(valid(TaskContractSchema, { ...task, maxRounds: 0 })).toBe(false);
    expect(valid(TaskContractSchema, { ...task, maxRepairs: 2 })).toBe(false);
  });

  it("a policy not-scorable outcome is neither an error nor a failure, and has its own policy", () => {
    const [scored, notScorable, errored] = ["scored", "not-scorable", "errored"].map((kind) =>
      validator(
        OutcomeRecordSchema.anyOf.find(
          (b) => b.properties.kind.const === kind,
        ) as unknown as JsonSchema,
      ),
    );
    const policy = {
      kind: "not-scorable",
      target: immutableRef,
      cause: "policy",
      reason: {
        code: "policy_denied",
        schema: { id: "heniochos/not-scorable-reason@1", digest: H("6") },
      },
    };
    expect(valid(OutcomeRecordSchema, policy)).toBe(true);
    expect(notScorable?.(policy).ok).toBe(true);
    expect(errored?.({ ...policy, kind: "errored" }).ok).toBe(false);
    expect(scored?.({ ...policy, kind: "scored" }).ok).toBe(false);
    const { onNotScorable: _p, ...onePolicy } = requirement("tests-pass", "ci-tests");
    expect(
      valid(TaskContractSchema, {
        ...task,
        requirements: [onePolicy, requirement("lint-clean", "ci-lint")],
      }),
    ).toBe(false);
  });
});

describe("Participant, Scorer, Spawner and the engine ports (AC7; SD-041)", () => {
  it("each seam is homed and exported from its subpath, over records with one source each", () => {
    expect([
      seamTypeHomes.Participant,
      seamTypeHomes.Spawner,
      seamTypeHomes.Scorer,
      seamTypeHomes.ContextControl,
    ]).toEqual(["./harness", "./coordination", "./measurement", "./harness"]);
    expect(Object.keys(report("harness").exports)).toEqual(
      expect.arrayContaining([
        "Participant",
        "RunEnv",
        "RunHandle",
        "RunSpec",
        "PrincipalInput",
        "ContextControl",
        "TaskContract",
        "InstructionItem",
        "SkillIndexItem",
      ]),
    );
    expect(Object.keys(report("coordination").exports)).toEqual(
      expect.arrayContaining(["Spawner", "SpawnRequest", "DelegationTaskContract"]),
    );
    expect(Object.keys(report("measurement").exports)).toEqual(
      expect.arrayContaining(["Scorer", "ScoringSubject"]),
    );
    for (const name of ["Participant", "Spawner", "Scorer", "RunEnv"]) {
      expect(Object.keys(report("index").exports), name).not.toContain(name);
    }
  });

  it("types: a participant declares its class; the environment injects the run seams; a spawn and a score are typed", () => {
    expectTypeOf<Participant["participantClass"]>().toEqualTypeOf<"native" | "hosted">();
    expectTypeOf<ReturnType<Participant["start"]>>().toEqualTypeOf<RunHandle>();
    expectTypeOf<keyof RunEnv>().toEqualTypeOf<
      "sink" | "decide" | "budget" | "model" | "exec" | "spawn" | "effects"
    >();
    expectTypeOf<Awaited<ReturnType<Spawner["spawn"]>>>().toMatchTypeOf<
      RunHandle | { kind: "refused" }
    >();
    expectTypeOf<Awaited<ReturnType<Scorer["score"]>>["kind"]>().toEqualTypeOf<
      "scored" | "not-scorable" | "errored"
    >();
    expectTypeOf<ReturnType<ContextControl["capabilities"]>>().toEqualTypeOf<{
      readonly replace: true;
      readonly refreshPrefix: true;
      readonly rewind: false;
      readonly omit: false;
    }>();
  });

  it("the records validate, and the spawn request, run spec and scoring subject refuse what they must", () => {
    const spec = {
      conversation: { scope, conversation: "conv-1" },
      principal: "principal-1",
      task: { parts: [{ kind: "text", text: "fix the test" }] },
    };
    expect(valid(RunSpecSchema, spec)).toBe(true);
    expect(valid(PrincipalInputSchema, { parts: [] })).toBe(false);
    expect(
      valid(SpawnRequestSchema, {
        child: spec,
        capabilities: [
          { kind: "fs.read", scope: { paths: { include: ["/work/**"], except: [] } } },
        ],
        budget: { model_calls: "10" },
      }),
    ).toBe(true);
    expect(
      valid(SpawnRequestSchema, {
        child: spec,
        capabilities: [{ kind: "fs.everything", scope: {} }],
        budget: {},
      }),
    ).toBe(false);
    const subject = {
      trial: { scope, trial: "trial-1", subject: runRef, scoring: [] },
      case: immutableRef,
      subject: { run: runRef, terminal: eventRef },
      evidence: [recordRef],
    };
    expect(valid(ScoringSubjectSchema, subject)).toBe(true);
    expect(valid(ScoringSubjectSchema, { ...subject, subject: { run: runRef } })).toBe(false);
  });

  it("ContextControl's C0 edits are replace and refresh only, on an exact item", () => {
    const replace = {
      op: "replace",
      item: { event: eventRef, item: 1 },
      replacement: content,
      reason: "redaction",
    };
    expect(valid(ContextEditSchema, replace)).toBe(true);
    expect(
      valid(ContextEditSchema, {
        op: "refresh_prefix",
        tiers: ["stable"],
        binding: immutableRef,
        reason: "instruction_change",
      }),
    ).toBe(true);
    expect(valid(ContextEditSchema, { ...replace, item: { event: eventRef } })).toBe(false);
    expect(
      valid(ContextEditSchema, { op: "rewind", to: {}, by: "principal", reason: content }),
    ).toBe(false);
  });

  it("the instruction-manifest and skills-index items keep paths and text as captured content, and an index entry carries no grant", () => {
    const item = {
      id: "src-1",
      version: immutableRef,
      path: content,
      root: "root-1",
      scope: { base: content, targets: content, actions: ["write"] },
      profile: immutableRef,
      content,
      bytes: 512,
      required: true,
      precedence: { sourceRank: 0, depth: 1, ordinal: 0 },
      truncation: { state: "none", originalBytes: 512 },
    };
    expect(valid(InstructionItemSchema, item)).toBe(true);
    expect(valid(InstructionItemSchema, { ...item, path: "AGENTS.md" })).toBe(false);
    const skill = {
      id: { namespace: "skills-1", name: "release-notes" },
      tree: immutableRef,
      format: "agentskills-69ef37e9424c",
      validationProfile: immutableRef,
      files: immutableRef,
      name: "release-notes",
      description: "Drafts release notes from merged changes.",
      metadata: {},
      requestedTools: ["read"],
      executableSummary: content,
      origin: immutableRef,
      scope: immutableRef,
      validity: "valid",
    };
    expect(valid(SkillIndexItemSchema, skill)).toBe(true);
    expect(valid(SkillIndexItemSchema, { ...skill, grants: ["exec"] })).toBe(false);
  });
});
