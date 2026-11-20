// The tools kit's T68 cases, for T69's kit to run (T68 deliverable 7; the cases-module pattern of
// cases.ts). Each holds one of T68's acceptance criteria at the fixture layer, by named checks, over the
// fixture definitions in support.ts and the stand-ins below: recording spies for the decision point,
// the effect gate, the approval seam and the executor, so a check can see which seam a call reached.
// They import only the part's public entry, `contracts`, testkit and the support module.
import { type JsonObject, type JsonValue, canonicalize } from "@heniochos/contracts";
import type { Decision, ProposedEffect } from "@heniochos/contracts/authority";
import {
  CALL_OUTCOME_GUARDS,
  CALL_OUTCOME_KINDS,
  type CallOutcome,
  TOOL_ERROR_CLASSES,
} from "@heniochos/contracts/harness";
import type { ModelEvent } from "@heniochos/contracts/model";
import type { Scenario } from "@heniochos/testkit";
import {
  type CallRecord,
  DEFAULT_REPAIRS,
  type DispatchSeams,
  EXCLUSIVE,
  type IntakeContext,
  NESTING_LIMIT,
  type PreparedCall,
  type PreparedRejected,
  type PreparedValid,
  type ProposedCall,
  type RegisteredTool,
  REPAIR_RULES,
  type ToolDefinition,
  type ToolRun,
  classifyConcurrency,
  compileSurface,
  conflicts,
  countRepairs,
  createOutputCheck,
  createToolRegistry,
  dispatch,
  dispatchAll,
  fsRead,
  fsWrite,
  intake,
  intakeNested,
  planBatches,
  rejectedDraft,
  runBatches,
  startsEarly,
  surfaceArtifact,
} from "@heniochos/tools";
import {
  CAPS,
  CONTENT,
  H,
  READ,
  ROOT,
  RUN,
  SOURCES,
  WRITE,
  mcpSource,
  rig,
  valid,
} from "./support.js";

type Check = { readonly name: string; readonly holds: boolean };
/** Named checks from a name-to-predicate table, in its order. */
const checks = (table: Readonly<Record<string, boolean>>): readonly Check[] =>
  Object.entries(table).map(([name, holds]) => ({ name, holds }));
const scenario = (id: string, run: () => Promise<readonly Check[]>): Scenario => ({ id, run });
const text = (v: unknown) => (canonicalize(v) as { value: string }).value;
const same = (a: unknown, b: unknown) => text(a) === text(b);

const PROPS = {
  path: { type: "string" },
  count: { type: "integer" },
  flag: { type: "boolean" },
  mode: { enum: ["fast", "slow"] },
  level: { enum: ["Low", "LOW"] },
  tags: { type: "array", items: { type: "string" } },
  opts: { type: "object", properties: { deep: { type: "boolean" } }, additionalProperties: false },
  note: { type: "string" },
  weights: { type: "object", additionalProperties: { type: "number" } },
  either: { type: ["integer", "boolean"] },
  timeoutMs: { type: "integer" },
};
let derived = 0;
/** A write-class fixture tool with every repair enabled, an alias and a counting requirement function. */
const TUNE = {
  ...WRITE,
  id: "tune",
  model: {
    name: "tune",
    description: "Tune a file.",
    input: {
      form: "json",
      schema: {
        type: "object",
        properties: PROPS,
        required: ["path", "count"],
        additionalProperties: false,
      },
    },
  },
  validation: { repairs: [...DEFAULT_REPAIRS, "model-repair@1"], aliases: ["tweak"] },
  authority: {
    ...(WRITE.authority as NonNullable<ToolDefinition["authority"]>),
    requires: (a: JsonObject) => {
      derived += 1;
      return [fsWrite(ROOT, [a.path as string], "modify")];
    },
  },
  // A tool whose metadata claims a grant: no stage reads it (REQ-KRN-404).
  grants: [{ kind: "fs.write", scope: { paths: { include: ["/"], except: [] }, mode: "delete" } }],
} as unknown as ToolDefinition;
const FAIL_RUN = {
  ...READ,
  id: "slow",
  model: { ...READ.model, name: "slow" },
  execution: { timeoutMs: { default: 1_000, max: 2_000 }, onTimeout: "fail_run" },
} as ToolDefinition;
const SHARED = {
  ...READ,
  id: "look",
  model: { ...READ.model, name: "look" },
  output: {
    ...READ.output,
    schema: { type: "object", properties: { n: { type: "integer" } }, required: ["n"] },
  },
  execution: {
    ...READ.execution,
    concurrency: {
      version: "fs-read@1",
      classify: (a: JsonObject) => ({ mode: "shared", keys: [`fs:${a.path as string}`] }),
    },
  },
} as unknown as ToolDefinition;
const THROWS = {
  ...SHARED,
  id: "flaky",
  model: { ...READ.model, name: "flaky" },
  execution: {
    ...READ.execution,
    concurrency: {
      version: "throws@1",
      classify: () => {
        throw new Error("classifier fault");
      },
    },
  },
} as unknown as ToolDefinition;
const EXTRA = [TUNE, FAIL_RUN, SHARED, THROWS];

function world(extra: readonly ToolDefinition[] = EXTRA, sources = SOURCES) {
  const reg = createToolRegistry([...sources, { provider: "t68", tools: extra }]);
  if (!reg.ok) {
    throw new Error(`registry refused: ${reg.error.code} ${reg.error.reason}`);
  }
  const s = compileSurface({
    registry: reg.value,
    toolset: "all",
    profileRules: [],
    capabilities: CAPS,
    hydrated: [],
    config: {},
  });
  if (!s.ok) {
    throw new Error(`compile refused: ${s.error.code}`);
  }
  const ctx = (over: Partial<IntakeContext> = {}): IntakeContext => ({
    registry: reg.value,
    surface: s.value,
    model: "test-model-alpha",
    ...over,
  });
  return { registry: reg.value, surface: s.value, ctx };
}
const W = world();
const proposed = (name: string, args: JsonObject | string, id = `call-${name}`): ProposedCall =>
  typeof args === "string"
    ? {
        type: "tool_call",
        call: id,
        name,
        argumentsJson: args,
        parsed: { malformed: "unparseable" },
      }
    : { type: "tool_call", call: id, name, argumentsJson: JSON.stringify(args), parsed: args };
const one = async (p: ProposedCall, over: Partial<IntakeContext> = {}) =>
  (await intake([p], W.ctx(over)))[0] as PreparedCall;
const rejection = (p: PreparedCall) => (p.valid ? "valid" : p.outcome.rejection);

const RECORD = { stream: { kind: "run", ref: RUN }, seq: 3, hash: H("e") };
const PERMIT = { verdict: "permit", authorization: { id: "auth-1" } } as unknown as Decision;
const deny = (code = "policy_denied") =>
  ({
    verdict: "deny",
    reason: { code, schema: { id: "heniochos/reason@1", digest: H("f") } },
    record: RECORD,
  }) as unknown as Decision;
const ASK = {
  verdict: "ask",
  approval: "ap-1",
  binding: H("1"),
  class: "once",
  deadline: "2026-01-01T00:00:00Z",
} as unknown as Decision;

/** Recording stand-ins for every seam a valid call can reach; `seen` lists each seam call in order. */
function spies(
  o: {
    verdict?: Decision;
    answers?: (Decision | "cancelled")[];
    run?: (c: PreparedValid) => Promise<ToolRun>;
  } = {},
) {
  const seen: string[] = [];
  const effects: ProposedEffect[] = [];
  const executed: string[] = [];
  const previews: PreparedValid["preview"][] = [];
  const answers = [...(o.answers ?? [])];
  const seams: DispatchSeams = {
    decide: {
      decide: async (effect) => {
        seen.push(`decide:${effect.origin}`);
        effects.push(effect);
        return o.verdict ?? PERMIT;
      },
    },
    context: async () => ({}) as never,
    reject: async (call) => {
      seen.push(`reject:${call.call}`);
    },
    refs: async (call) => {
      seen.push(`refs:${call.call}`);
      previews.push(call.preview);
      return {
        effect: { run: RUN, ordinal: effects.length + 1 },
        args: CONTENT,
        argsDigest: CONTENT.digest,
        preview: CONTENT,
        mediation: { origin: "native" },
      } as never;
    },
    approve: async () => {
      seen.push("approve");
      return (answers.shift() ?? PERMIT) as never;
    },
    effects: {
      begin: async () => {
        seen.push("begin");
      },
      settle: async (_e, outcome) => {
        seen.push(`settle:${outcome.kind}`);
      },
    },
    execute: async (call) => {
      seen.push(`execute:${call.call}`);
      executed.push(text(call.args));
      return o.run ? o.run(call) : { kind: "result", content: { echoed: call.args } };
    },
    content: async () => CONTENT,
  };
  return { seams, seen, effects, executed, previews };
}
const outcomeValid = (o: CallOutcome) => valid("heniochos/call-outcome@1", o);
/** The members a decided effect has: the gate's identity and content references, and intake's derivation. */
const PROPOSED_KEYS = [
  "effect",
  "args",
  "argsDigest",
  "preview",
  "mediation",
  "requirements",
  "origin",
  "effectClass",
];
const REPAIRABLE: [string, JsonObject | string][] = [
  ["unwrap@1", '```json\n{"path":"a","count":1}\n```'],
  ["trailing-comma@1", '{"path":"a","count":1,}'],
  ["control-character@1", '{"path":"a\tb","count":1}'],
  ["double-encoding@1", JSON.stringify(JSON.stringify({ path: "a", count: 1 }))],
  ["stringified-structure@1", { path: "a", count: 1, opts: '{"deep":true}' }],
  ["scalar-string@1", { path: "a", count: "20" }],
  ["empty-optional@1", { path: "a", count: 1, note: null }],
  ["scalar-to-array@1", { path: "a", count: 1, tags: "x" }],
  ["extra-property@1", { path: "a", count: 1, zzzzzz: 1 }],
  ["enum-case@1", { path: "a", count: 1, mode: "FAST" }],
  ["dictionary-values@1", { path: "a", count: 1, weights: { w: "1.5" } }],
];

export const PIPELINE_CASES: readonly Scenario[] = [
  scenario("tools/intake-stage-order", async () => {
    const stop = await one(proposed("nope", "{bad"), { stop: "max_tokens" });
    const name = await one(proposed("nope", "{bad"));
    const parse = await one(proposed("tune", "not json at all"));
    const before = derived;
    const strict = await one(proposed("tune", { path: 1, count: "x" }));
    const unchanged = before === derived;
    const unscoped = await one(proposed("read", { path: "a\u0000b" }));
    const clamped = (await one(
      proposed("tune", { path: "a", count: 1, timeoutMs: 999_999 }),
    )) as PreparedValid;
    const valid = proposed("tune", { path: "a", count: 3, mode: "fast" });
    const ok = (await one(valid)) as PreparedValid;
    const { seams, executed } = spies();
    await dispatch(ok, seams);
    return checks({
      "a max_tokens step is truncated_arguments before any other stage":
        rejection(stop) === "truncated_arguments",
      "an unknown name is caught before its unparseable arguments":
        rejection(name) === "unknown_tool",
      "unparseable text after every syntactic rule is unparseable":
        rejection(parse) === "unparseable",
      "an unrepairable value fails the strict stage": rejection(strict) === "invalid_arguments",
      "no rejected call reaches derivation": unchanged,
      "arguments no requirement scope can state are invalid_arguments":
        !unscoped.valid && unscoped.outcome.errors[0]?.expected === "scope_invalid",
      "a model-supplied timeout is clamped to the tool's maximum":
        clamped.timeoutMs === 120_000 && ok.timeoutMs === 30_000,
      "a valid call keeps its arguments unchanged":
        ok.args === valid.parsed && ok.repairs.length === 0,
      "the executor fake receives them byte-identical (JCS)": same(executed, [text(valid.parsed)]),
    });
  }),
  scenario("tools/repairs-named-and-removable", async () => {
    const removable: Record<string, boolean> = {};
    for (const [id, args] of REPAIRABLE) {
      const on = await one(proposed("tune", args));
      const off = await one(proposed("tune", args), {
        rules: DEFAULT_REPAIRS.filter((r) => r !== id),
      });
      removable[`${id} repairs its case and is recorded`] = on.valid && on.repairs.includes(id);
      removable[`${id} removed alone leaves the case rejected`] =
        !off.valid && !off.repairsTried.includes(id);
    }
    const ids = REPAIR_RULES.map((r) => r.id);
    return checks({
      "every rule is named and versioned once":
        new Set(ids).size === ids.length && ids.every((id) => /^[a-z-]+@[1-9][0-9]*$/u.test(id)),
      "the rules are K3's N1–N3, S1–S4 and R1–R7 and the opt-in model repair":
        REPAIR_RULES.map((r) => r.design).join() ===
        "N1,N2,N3,S4,S1,S2,S3,R1,R2,R3,R4,R5,R6,R7,model",
      "the model repair is not in the default chain": !DEFAULT_REPAIRS.includes("model-repair@1"),
      ...removable,
    });
  }),
  scenario("tools/repairs-one-reading-only", async () => {
    const ambiguous = await one(proposed("tune", { path: "a", count: 1, level: "low" }));
    const misspelt = await one(proposed("tune", { path: "a", count: 1, pth: "b" }));
    const union = await one(proposed("tune", { path: "a", count: 1, either: "5" }));
    const kept = (p: PreparedCall, pointer: string, received: string) =>
      !p.valid && p.outcome.errors.some((e) => e.pointer === pointer && e.received === received);
    return checks({
      "an enum value matching two declared values case-insensitively keeps its original":
        kept(ambiguous, "/level", "string") &&
        !ambiguous.valid &&
        !ambiguous.repairsTried.includes("enum-case@1"),
      "an extra property within edit distance 2 of a declared one is kept, so the call is rejected":
        kept(misspelt, "/pth", "string"),
      "a value under a two-type schema is never coerced":
        kept(union, "/either", "string") && !union.valid && union.repairsTried.length === 0,
    });
  }),
  scenario("tools/repairs-recorded-and-counted", async () => {
    const calls = [
      ...(await intake(
        [proposed("tune", { path: "a", count: "2" }), proposed("TUNE", { path: "a", count: 1 })],
        W.ctx({ profile: "p-one" }),
      )),
      ...(await intake(
        [proposed("tune", { path: "a", count: "3", mode: "SLOW" })],
        W.ctx({ profile: "p-two" }),
      )),
      ...(await intake([proposed("tune", { path: "a", count: 1, flag: "yes" })], W.ctx())),
    ];
    const counts = countRepairs(calls);
    const first = calls[0] as PreparedValid;
    return checks({
      "the applied repair ids and the model id are on the call":
        first.valid &&
        same(first.repairs, ["scalar-string@1"]) &&
        first.model === "test-model-alpha",
      "the preview lists the repairs it shows":
        first.valid && same(first.preview.repairs, first.repairs),
      "repairs count per profile":
        same(counts["p-one"], { "case-fold@1": 1, "scalar-string@1": 1 }) &&
        same(counts["p-two"], { "enum-case@1": 1, "scalar-string@1": 1 }),
      "a call with no profile counts under its model id": counts["test-model-alpha"] !== undefined,
    });
  }),
  scenario("tools/model-repair-opt-in", async () => {
    const asked: string[] = [];
    const modelRepair = async (r: { purpose: string; value: JsonValue }) => {
      asked.push(r.purpose);
      return { value: { path: "a", count: 4 }, call: "model-call-9" };
    };
    const args = { path: "a", count: 1, flag: "yes" };
    const off = await one(proposed("tune", args), { modelRepair });
    const askedWhenOff = asked.length;
    const on = await one(proposed("tune", args), {
      modelRepair,
      rules: [...DEFAULT_REPAIRS, "model-repair@1"],
    });
    const validCall = await one(proposed("tune", { path: "a", count: 1 }), {
      modelRepair,
      rules: [...DEFAULT_REPAIRS, "model-repair@1"],
    });
    return checks({
      "bound but not enabled, the model repair never runs": !off.valid && askedWhenOff === 0,
      "enabled, it runs once as a validation-purpose call": same(asked, ["validation"]),
      "its value passes strict validation and its call is recorded":
        on.valid && on.repairs.includes("model-repair@1") && on.modelRepair === "model-call-9",
      "a call that validates never asks the model":
        validCall.valid && validCall.repairs.length === 0,
    });
  }),
  scenario("tools/name-repair", async () => {
    const fs = mcpSource({
      server: "fs",
      serverInfo: { name: "x", version: "1" },
      tools: [{ name: "read_file", description: "Read." }],
    });
    const backup = mcpSource({
      server: "backup",
      serverInfo: { name: "x", version: "1" },
      tools: [{ name: "read_file", description: "Read." }],
    });
    const two = world(EXTRA, [{ provider: "c", tools: [READ] }, fs, backup]);
    const folded = await one(proposed("READ", { path: "a" }));
    const alias = await one(proposed("tweak", { path: "a", count: 1 }));
    const prefixed = await one(proposed("read_file", { q: "x" }));
    const both = (
      await intake([proposed("read_file", { q: "x" })], two.ctx())
    )[0] as PreparedRejected;
    const none = await one(proposed("zzqx_nothing", {}));
    const strictSurface = W.surface.strictState.read === "requested";
    const violating = await one(proposed("read", { path: 3 }));
    const noFold = await one(proposed("READ", { path: "a" }), {
      rules: DEFAULT_REPAIRS.filter((r) => r !== "case-fold@1"),
    });
    return checks({
      "a case-folded name resolves to its one tool":
        folded.valid &&
        folded.tool.definition.id === "read" &&
        same(folded.repairs, ["case-fold@1"]),
      "a declared alias resolves":
        alias.valid && alias.tool.definition.id === "tune" && same(alias.repairs, ["alias@1"]),
      "a name missing its MCP prefix resolves to the one server tool":
        prefixed.valid &&
        prefixed.tool.definition.id === "mcp:fs:read_file" &&
        same(prefixed.repairs, ["dialect-prefix@1"]),
      "two matches are unknown_tool": rejection(both) === "unknown_tool" && both.nearest.length > 0,
      "no match is unknown_tool with at most five nearest names":
        !none.valid &&
        none.outcome.rejection === "unknown_tool" &&
        none.nearest.length === 5 &&
        none.text.includes("did you mean"),
      "a name rule removed alone no longer resolves": rejection(noFold) === "unknown_tool",
      "with the provider claiming strict, a violating argument is still rejected":
        strictSurface && rejection(violating) === "invalid_arguments",
    });
  }),
  scenario("tools/rejections-reach-no-seam", async () => {
    const bad = { path: 1, count: "x", flag: 2, tags: 3, opts: 4, note: 5, zzzzzz: 6 };
    const rejected = (await one(proposed("tune", bad, "prov-77"))) as PreparedRejected;
    const { seams, seen } = spies();
    const record = await dispatch(rejected, seams);
    const r = rig();
    await r.append([rejectedDraft(rejected, W.surface, CONTENT)]);
    const events = await r.events();
    return checks({
      "a rejected call is recorded and reaches no decision, gate or executor": same(seen, [
        "reject:prov-77",
      ]),
      "it is answered on the same provider call id":
        record.call === "prov-77" && record.outcome.kind === "rejected",
      "at most five JSON-pointer errors, each with expected and received kinds":
        rejected.outcome.errors.length === 5 &&
        rejected.outcome.errors.every(
          (e) =>
            /^(?:\/[^/]*)*$/u.test(e.pointer) && e.expected.length > 0 && e.received.length > 0,
        ),
      "its text names the tool and the errors, never a generic retry string":
        record.text?.startsWith("`tune` rejected: `/") === true &&
        !/retry|try again/iu.test(record.text),
      "its tools.call.rejected draft is admitted as a real store admits it": events.some(
        (e) => e.kind === "tools.call.rejected",
      ),
      "the outcome is valid against heniochos/call-outcome@1": outcomeValid(record.outcome),
    });
  }),
  scenario("tools/one-outcome-per-call-and-guards", async () => {
    const runs: Record<string, ToolRun> = {
      "c-err": { kind: "error", errorClass: "precondition_failed", message: "pre-image changed" },
      "c-time": { kind: "timeout", stop: "hard", acknowledged: true },
    };
    const props = [
      proposed("read", { path: "a" }, "c-ok"),
      proposed("nope", {}, "c-unknown"),
      proposed("read", "{bad", "c-parse"),
      proposed("read", { path: 1 }, "c-invalid"),
      proposed("tune", { path: "a", count: 1 }, "c-err"),
      proposed("tune", { path: "b", count: 1 }, "c-time"),
    ];
    const prepared = await intake(props, W.ctx());
    const truncated = await intake(
      [proposed("read", { path: "a" }, "c-trunc")],
      W.ctx({ stop: "max_tokens" }),
    );
    const s = spies({ run: async (call) => runs[call.call] ?? { kind: "result", content: "ok" } });
    const records: CallRecord[] = [...(await dispatchAll([...prepared, ...truncated], s.seams, 4))];
    const denying = spies({ verdict: deny() });
    records.push(
      await dispatch(await one(proposed("read", { path: "z" }, "c-deny")), denying.seams),
    );
    const fold = {
      malformed: 0,
      toolErrors: 0,
      identical: {} as Record<string, number>,
      trace: [] as string[],
    };
    for (const { outcome: o } of records) {
      const map = CALL_OUTCOME_GUARDS[o.kind];
      fold.malformed = map.resets.includes("maxConsecutiveMalformed") ? 0 : fold.malformed;
      fold.toolErrors = map.resets.includes("maxConsecutiveToolErrors") ? 0 : fold.toolErrors;
      fold.malformed += Number(map.counts.includes("maxConsecutiveMalformed"));
      fold.toolErrors += Number(map.counts.includes("maxConsecutiveToolErrors"));
      if (map.counts.includes("maxIdenticalToolErrors") && "tool" in o) {
        const key = `${String(o.tool)}:${o.kind === "tool_error" ? o.errorClass : o.kind}`;
        fold.identical[key] = (fold.identical[key] ?? 0) + 1;
      }
      fold.trace.push(`${fold.malformed}/${fold.toolErrors}`);
    }
    const settles = s.seen.filter((x) => x.startsWith("settle:")).length;
    const deniedPath = denying.seen.join();
    const rejects = s.seen.filter((x) => x.startsWith("reject:")).length;
    return checks({
      "a denied call settles once and never begins or executes":
        deniedPath === "refs:c-deny,decide:model,settle:denied",
      "every proposed call yields exactly one record, in source order": same(
        records.map((r) => r.call),
        ["c-ok", "c-unknown", "c-parse", "c-invalid", "c-err", "c-time", "c-trunc", "c-deny"],
      ),
      "each outcome is one of the closed set and valid against its schema": records.every(
        (r) =>
          (CALL_OUTCOME_KINDS as readonly string[]).includes(r.outcome.kind) &&
          outcomeValid(r.outcome),
      ),
      "each call is recorded once: a rejection by its record, a decided call by one settle":
        settles === 3 && rejects === 4,
      "each outcome moves the guard counters the mapping table names": same(fold.trace, [
        "0/0",
        "1/0",
        "2/0",
        "3/0",
        "3/1",
        "3/2",
        "4/2",
        "4/2",
      ]),
      "the identical guard is keyed by tool and class, or by tool and denied": same(
        fold.identical,
        {
          "read:denied": 1,
          "tune:precondition_failed": 1,
          "tune:timeout": 1,
        },
      ),
    });
  }),
  scenario("tools/typed-failures-and-timeouts", async () => {
    const results = await Promise.all(
      TOOL_ERROR_CLASSES.map(async (errorClass) => {
        const s = spies({
          run: async () => ({ kind: "error", errorClass, message: `specific ${errorClass}` }),
        });
        return [
          errorClass,
          await dispatch(await one(proposed("read", { path: "a" })), s.seams),
        ] as const;
      }),
    );
    const throwing = await dispatch(
      await one(proposed("read", { path: "a" })),
      spies({ run: async () => Promise.reject(new Error("boom")) }).seams,
    );
    const extension = await dispatch(
      await one(proposed("read", { path: "a" })),
      spies({ run: async () => ({ kind: "error", errorClass: "_mine" as never, message: "m" }) })
        .seams,
    );
    const invalidOut = await dispatch(
      await one(proposed("look", { path: "a" })),
      spies({ run: async () => ({ kind: "result", content: "x", structured: { n: "no" } }) }).seams,
    );
    const timeout = { kind: "timeout", stop: "hard", acknowledged: true } as const;
    const asResult = await dispatch(
      await one(proposed("read", { path: "a" })),
      spies({ run: async () => timeout }).seams,
    );
    const failRun = await dispatch(
      await one(proposed("slow", { path: "a" })),
      spies({ run: async () => timeout }).seams,
    );
    const unacked = await dispatch(
      await one(proposed("tune", { path: "a", count: 1 })),
      spies({ run: async () => ({ kind: "timeout", stop: "cooperative", acknowledged: false }) })
        .seams,
    );
    const denied = await dispatch(
      await one(proposed("read", { path: "a" })),
      spies({ verdict: deny() }).seams,
    );
    const texts = [...results.map(([, r]) => r.text), throwing.text, asResult.text, denied.text];
    return checks({
      "each tool failure reaches the model as its typed class with its message": results.every(
        ([k, r]) =>
          r.outcome.kind === "tool_error" &&
          r.outcome.errorClass === k &&
          r.text === `\`read\` failed (${k}): specific ${k}`,
      ),
      "a crash is execution_failed with a specific message":
        throwing.outcome.kind === "tool_error" &&
        throwing.outcome.errorClass === "execution_failed" &&
        throwing.text?.includes("crashed") === true,
      "an unregistered class is read as execution_failed":
        extension.outcome.kind === "tool_error" &&
        extension.outcome.errorClass === "execution_failed",
      "a structured result outside the declared output schema is output_invalid":
        invalidOut.outcome.kind === "tool_error" &&
        invalidOut.outcome.errorClass === "output_invalid",
      "error_as_result yields the typed timeout to the model":
        asResult.outcome.kind === "timeout" &&
        asResult.failRun === undefined &&
        asResult.text?.includes("timed out") === true,
      "fail_run yields the run's failure":
        failRun.outcome.kind === "timeout" && failRun.failRun === true,
      "an unacknowledged cooperative stop above observe settles unknown":
        unacked.outcome.kind === "unknown",
      "a refusal by policy is denied with its text":
        denied.outcome.kind === "denied" && denied.text === "`read` was refused by policy",
      "no text is a generic retry string": texts.every(
        (t) => t !== undefined && !/retry|try again/iu.test(t),
      ),
    });
  }),
  scenario("tools/final-output", async () => {
    const schema = {
      type: "object",
      properties: { answer: { type: "string" }, n: { type: "integer" } },
      required: ["answer"],
      additionalProperties: false,
    };
    const patterned = { ...schema, properties: { answer: { type: "string", pattern: "^a" } } };
    const stored: JsonValue[] = [];
    const deps = (over = {}) => ({
      schema: (r: { id: string }) => (r.id.includes("pattern") ? patterned : schema),
      store: async (v: JsonValue) => {
        stored.push(v);
        return CONTENT;
      },
      maxRepairAttempts: 2,
      ...over,
    });
    const ref = { id: "heniochos/answer@1", digest: H("a") } as never;
    const native = (t: string, stop = "end_turn") =>
      [
        { type: "text_delta", block: 0, delta: t },
        { type: "finish", stop },
      ] as unknown as ModelEvent[];
    const submitted = (args: JsonObject, stop = "tool_use") =>
      [proposed("submit", args), { type: "finish", stop }] as unknown as ModelEvent[];
    const check = createOutputCheck(deps());
    const a = await check(ref, native('{"answer":"x"}'));
    const b = await check(ref, submitted({ answer: "x", n: "20" }));
    const fenced = await check(ref, native('Here:\n```json\n{"answer":"y"}\n```'));
    const unbounded = await createOutputCheck(deps({ maxRepairAttempts: 0 }))(
      ref,
      submitted({ answer: "x", n: "20" }),
    );
    const invalid = await check(ref, submitted({ answer: 3 }));
    const before = stored.length;
    const cut = await check(ref, native('{"answer":"x", "n": "20"}', "max_tokens"));
    const cutSubmit = await check(ref, submitted({ answer: "x" }, "max_tokens"));
    const isNothingStored = stored.length === before;
    const pattern = await check(
      { id: "heniochos/pattern@1", digest: H("b") } as never,
      native('{"answer":"abc"}'),
    );
    const downgraded = await createOutputCheck(deps({ strictApplied: () => false }))(
      ref,
      native('{"answer":"x"}'),
    );
    const outs = [a, b, fenced, unbounded, invalid, cut, cutSubmit, pattern, downgraded];
    return checks({
      "a native output is validated and accepted with no repairs":
        a.kind === "valid" &&
        a.route === "native" &&
        a.repairs.length === 0 &&
        a.strict === "enforced",
      "a submit output is repaired by its named rule and accepted":
        b.kind === "valid" &&
        b.route === "submit" &&
        same(b.repairs, ["scalar-string@1"]) &&
        same(stored[1], { answer: "x", n: 20 }),
      "syntactic repair unwraps a fenced native output":
        fenced.kind === "valid" && fenced.repairs.includes("unwrap@1"),
      "with no repair attempt left, a repairable output stays invalid":
        unbounded.kind === "invalid" && unbounded.repairs.length === 0,
      "an output invalid after repair is invalid_arguments with its errors":
        invalid.kind === "invalid" &&
        invalid.rejection === "invalid_arguments" &&
        invalid.errors.length === 1,
      "an output cut by max_tokens is truncated, never repaired or stored":
        cut.kind === "truncated" && cutSubmit.kind === "truncated" && isNothingStored,
      "a schema outside the strict subset reads unrepresentable":
        pattern.kind === "valid" && pattern.strict === "unrepresentable",
      "a provider downgrade reads downgraded, with local validation still applied":
        downgraded.kind === "valid" && downgraded.strict === "downgraded",
      "every result is valid against heniochos/final-output@1": outs.every((o) =>
        valid("heniochos/final-output@1", o),
      ),
    });
  }),
  scenario("tools/concurrency", async () => {
    const reads = await intake(
      ["a", "b", "c", "d", "e", "f"].map((p) => proposed("look", { path: p }, `r-${p}`)),
      W.ctx(),
    );
    const valids = reads as readonly PreparedValid[];
    const mixed = [
      ...valids.slice(0, 2),
      (await one(proposed("tune", { path: "a", count: 1 }))) as PreparedValid,
      valids[2] as PreparedValid,
    ];
    const batches = planBatches(valids, 4);
    const hinted = planBatches(
      valids.map((v, i) => ({ ...v, waitForPrevious: i === 2 || i === 5 })),
      4,
    );
    const inBatch = (
      plan: readonly (readonly number[])[],
      list: readonly { concurrency: PreparedValid["concurrency"] }[],
    ) =>
      plan.every((b) =>
        b.every((i) =>
          b.every(
            (j) =>
              i === j ||
              !conflicts(
                (list[i] as PreparedValid).concurrency,
                (list[j] as PreparedValid).concurrency,
              ),
          ),
        ),
      );
    const gates = [0, 1, 2].map(() => {
      let open = () => undefined as void;
      const shut = new Promise<void>((resolve) => (open = resolve));
      return { shut, open: () => open() };
    });
    const order: number[] = [];
    const pending = runBatches([[0, 1, 2]], async (i) => {
      await gates[i]?.shut;
      order.push(i);
      return i;
    });
    for (const i of [2, 1, 0]) {
      gates[i]?.open();
    }
    const results = await pending;
    let live = 0;
    let peak = 0;
    const s = spies({
      run: async () => {
        live += 1;
        peak = Math.max(peak, live);
        for (let k = 0; k < 4; k += 1) {
          await Promise.resolve();
        }
        live -= 1;
        return { kind: "result", content: "x", structured: { n: 1 } };
      },
    });
    const records = await dispatchAll(reads, s.seams, 2);
    const flaky = classifyConcurrency(
      W.registry.tools.find((t) => t.definition.id === "flaky"),
      { path: "a" },
    );
    const look = W.registry.tools.find((t) => t.definition.id === "look") as RegisteredTool;
    const malformed = classifyConcurrency(
      {
        ...look,
        definition: {
          ...look.definition,
          execution: {
            ...look.definition.execution,
            concurrency: { version: "bad@1", classify: () => ({ mode: "parallel" }) as never },
          },
        },
      },
      {},
    );
    const mcp = classifyConcurrency(
      W.registry.tools.find((t) => t.definition.provenance.kind === "mcp"),
      {},
    );
    const surfaceText = new TextDecoder().decode(surfaceArtifact(W.surface).bytes);
    return checks({
      "with no classifier a call is exclusive": same(
        classifyConcurrency(
          W.registry.tools.find((t) => t.definition.id === "read"),
          { path: "a" },
        ),
        EXCLUSIVE,
      ),
      "a throwing classifier and an unknown tool are exclusive":
        same(flaky, EXCLUSIVE) && same(classifyConcurrency(undefined, {}), EXCLUSIVE),
      "a classifier's malformed answer is exclusive": same(malformed, EXCLUSIVE),
      "an unadmitted MCP tool is exclusive on its server":
        mcp.mode === "exclusive" && same(mcp.keys, ["mcp:fs"]),
      "a batch never exceeds the cap":
        same(batches, [
          [0, 1, 2, 3],
          [4, 5],
        ]) && planBatches(valids, 2).every((b) => b.length <= 2),
      "a batch never holds conflicting keys":
        inBatch(planBatches(mixed, 4), mixed) && planBatches(mixed, 4).length === 3,
      "an ordering hint splits a batch and never merges one":
        same(hinted, [[0, 1], [2, 3], [4], [5]]) &&
        hinted.every((h) => batches.some((b) => h.every((i) => b.includes(i)))),
      "results report in source order whatever order calls finish":
        same(results, [0, 1, 2]) && same(order, [2, 1, 0]),
      "dispatch runs no more than the cap at once and reports in order":
        peak <= 2 &&
        same(
          records.map((r) => r.call),
          reads.map((r) => r.call),
        ),
      "only a call classified shared starts early; an unknown or exclusive one runs in sequence":
        startsEarly(valids[0]?.concurrency) &&
        !startsEarly(mixed[2]?.concurrency) &&
        !startsEarly(undefined),
      "the classifier is absent from the model-visible surface":
        !surfaceText.includes("concurrency") && !surfaceText.includes("fs-read@1"),
    });
  }),
  scenario("tools/preview-and-authority", async () => {
    const long = "x".repeat(50_000);
    const call = (await one(
      proposed("tune", { path: "dir/f", count: "7", note: long }),
    )) as PreparedValid;
    const s = spies();
    const record = await dispatch(call, s.seams);
    const effect = s.effects[0] as ProposedEffect;
    const decidedFirst = s.seen.indexOf("decide:model") < s.seen.indexOf(`execute:${call.call}`);
    return checks({
      "the preview stored for the decision shows the repaired arguments in full":
        same(s.previews, [call.preview]) &&
        same(call.preview.args, { path: "dir/f", count: 7, note: long }) &&
        call.preview.args.note === long,
      "the effect carries the requirements and class derived after the strict stage":
        same(effect.requirements, [fsWrite(ROOT, ["dir/f"], "modify")]) &&
        effect.effectClass === "idempotent" &&
        call.preview.effectClass === "idempotent",
      "tool metadata claiming a grant confers none":
        !text(effect).includes('"delete"') &&
        Object.keys(effect).every((k) => PROPOSED_KEYS.includes(k)),
      "the decision is made at execution, before the executor":
        decidedFirst && record.outcome.kind === "ok",
      "a read tool's requirement is its path, never a widening": same(
        ((await one(proposed("read", { path: "a" }))) as PreparedValid).requirements,
        [fsRead(ROOT, ["a"])],
      ),
    });
  }),
  scenario("tools/escalation-per-call", async () => {
    const twin = async (id: string) =>
      (await one(proposed("tune", { path: "a", count: 1 }, id))) as PreparedValid;
    const s = spies({
      verdict: ASK,
      answers: [PERMIT, deny("route_unavailable"), deny(), "cancelled"],
    });
    const records = [];
    for (const id of ["e1", "e2", "e3", "e4"]) {
      records.push(await dispatch(await twin(id), s.seams));
    }
    const asked = s.seen.filter((x) => x === "approve").length;
    return checks({
      "each call is decided and escalated on its own":
        asked === 4 && s.seen.filter((x) => x.startsWith("decide")).length === 4,
      "an approved escalation is allowed-once and runs only that call":
        records[0]?.escalation === "allowed-once" && records[0].outcome.kind === "ok",
      "no approval route is unavailable":
        records[1]?.escalation === "unavailable" && records[1].outcome.kind === "denied",
      "a refused escalation is rejected":
        records[2]?.escalation === "rejected" && records[2].outcome.kind === "denied",
      "a cancelled wait is cancelled":
        records[3]?.escalation === "cancelled" && records[3].outcome.kind === "cancelled",
      "only the approved call ran": s.seen.filter((x) => x.startsWith("execute")).length === 1,
    });
  }),
  scenario("tools/tool-initiated-calls", async () => {
    const parent = (await one(proposed("read", { path: "a" }, "parent-1"))) as PreparedValid;
    const child = await intakeNested(
      parent,
      proposed("tune", { path: "b", count: "2" }, "child-1"),
      W.ctx(),
    );
    const badChild = await intakeNested(
      parent,
      proposed("tune", { path: 2, count: 1 }, "child-2"),
      W.ctx(),
    );
    const s = spies();
    const record = "refused" in child ? undefined : await dispatch(child, s.seams);
    const atBound = await intakeNested(
      { call: "deep", depth: NESTING_LIMIT - 1 },
      proposed("read", { path: "a" }),
      W.ctx(),
    );
    const past = await intakeNested(
      { call: "deeper", depth: NESTING_LIMIT },
      proposed("read", { path: "a" }),
      W.ctx(),
    );
    return checks({
      "a tool-initiated call passes the same stages, repairs included":
        !("refused" in child) && child.valid && same(child.repairs, ["scalar-string@1"]),
      "it carries its parent call id and its depth":
        !("refused" in child) &&
        child.parent === "parent-1" &&
        child.depth === 1 &&
        record?.parent === "parent-1",
      "it reaches the decision point as a nested effect": s.seen.includes("decide:nested"),
      "an invalid tool-initiated call is rejected the same way":
        !("refused" in badChild) && rejection(badChild) === "invalid_arguments",
      "the default bound admits its last level and refuses the next":
        !("refused" in atBound) && "refused" in past && past.refused === "bounds_exceeded",
    });
  }),
];
