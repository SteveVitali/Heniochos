import "./no-network.js";
// The kernel's binding of the completion gate (T87a; SD-140; ADR-282 decision 2; K6 §4.2, §4.5): AC2's
// commit-first rule, AC3's kernel-side refusals after the terminal and AC4's terminal admission, over T51's
// test ledger and a stand-in of `contracts`' `CompletionGate` that scripts each decision value. The kernel
// has no `verify` edge (package-graph.csv row 33), so the stand-in's verdict drafts are small conforming
// bodies of the two stated kinds; T87's real gate meets the kernel in `tooling/test/completion-gate.test.mjs`.
import {
  type EventSeq,
  type OutcomeRecord,
  type Refusal,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  CompletionDecision,
  CompletionGate,
  CompletionToken,
  Directive,
  FinishCandidate,
  Observation,
  RunEnv,
} from "@heniochos/contracts/harness";
import type { EventDraft, EventSink, RunWriter, TerminalOutcome } from "@heniochos/contracts/run";
import { describe, expect, it } from "vitest";
import {
  type CompletionFactory,
  KERNEL_PRODUCERS,
  type KernelDeps,
  type KernelRunHandle,
  type ResumeBinding,
  createKernel,
} from "../src/index.js";
import {
  CONTEXT,
  DEFINITION,
  POLICY,
  RUN,
  SPEC,
  type Rig,
  cref,
  inputPort,
  kinds,
  payloadsOf,
  rig,
  strategy,
} from "./support.js";
import { standInResumer } from "./resume-support.js";

const H = (c: string) => `sha256:${c.repeat(64)}` as const;
const SCALE = { schema: { id: "heniochos/scorer-declaration@1", digest: H("a") }, digest: H("d") };
const TARGET = {
  schema: { id: "heniochos/verify/validation-target@1", digest: H("b") },
  digest: H("c"),
};
const REQUIREMENT = "verify.requirement.verdict";
const TASK = "verify.task.verdict";
const outcome = (pass: boolean, n: number) =>
  ({
    kind: "scored",
    target: { ...TARGET, digest: H(String(n % 10)) },
    scale: SCALE,
    raw: { kind: "assertion", value: pass },
    evidence: [],
  }) as unknown as OutcomeRecord;
/** A conforming `verify.requirement.verdict` draft over `o`, as `verify`'s builder bounds it. */
const requirementDraft = (o: OutcomeRecord): EventDraft => {
  const s = o as unknown as { target: unknown; scale: unknown; raw: { value: boolean } };
  return {
    kind: REQUIREMENT,
    schema: { id: "heniochos/verify/requirement-verdict@1", digest: H("0") },
    payload: {
      validator: "tests-pass",
      requirement: "tests",
      status: s.raw.value ? "demonstrated" : "refuted",
      record: {
        scorer: { id: "@heniochos/verify#testCommand", version: "0.1.0" },
        declaration: H("d"),
        outcome: "scored",
        target: s.target,
        scale: s.scale,
        value: s.raw,
        evidence: [],
      },
    },
  } as unknown as EventDraft;
};
const taskDraft = (decision: object, extra: object = {}): EventDraft =>
  ({
    kind: TASK,
    schema: { id: "heniochos/verify/task-verdict@1", digest: H("0") },
    payload: { task: H("1"), verdicts: [], decision, ...extra },
  }) as unknown as EventDraft;
const EXHAUSTED = {
  kind: "budget_exhausted",
  dimension: "cost_usd",
  limit: { coefficient: "10", scale: 2 },
  observed: { coefficient: "10", scale: 2 },
  overshoot: "unknown",
  cause: "subject",
} as unknown as Extract<TerminalOutcome, { kind: "budget_exhausted" }>;

type Step =
  | "allow"
  | "retry"
  | "escalate"
  | "block"
  | "unavailable"
  | "exhausted"
  | "throw"
  | "untyped"
  | "unpassed"
  | "held"
  | "feedback";
type Seams = Parameters<CompletionFactory>[1];
/** A stand-in gate: each `beforeFinish` answers the next scripted value (the last repeats), its drafts conforming verdicts. */
function standIn(
  script: readonly Step[],
  o: {
    /** Runs before each answer, as a validator's work would: it may append through the run's writer. */
    readonly during?: (seams: Seams, candidate: FinishCandidate) => Promise<void>;
    /** The n-th admission's refusal, if any; otherwise the head must be the token's. */
    readonly refuse?: (n: number) => Refusal | undefined;
  } = {},
) {
  const log = {
    candidates: [] as FinishCandidate[],
    decisions: [] as CompletionDecision[],
    admits: [] as { token: CompletionToken; head: EventSeq }[],
    built: 0,
  };
  const factory: CompletionFactory = (run, seams) => {
    log.built += 1;
    const gate: CompletionGate = {
      required: true,
      async beforeFinish(candidate) {
        const n = log.candidates.push(candidate);
        const step = script[n - 1] ?? (script.at(-1) as Step);
        await o.during?.(seams, candidate);
        const feedback = [outcome(step === "allow" || step === "unpassed", n)];
        const verdict = requirementDraft(feedback[0] as OutcomeRecord);
        const answer = (kind: string, extra: object = {}, task: object = {}, of: object = {}) => {
          const d = {
            kind,
            feedback,
            drafts: [verdict, taskDraft({ kind, ...of }, task)],
            ...extra,
          };
          log.decisions.push(d as CompletionDecision);
          return d as CompletionDecision;
        };
        if (step === "held" || step === "feedback") {
          // verify's hold (ADR-285 decision 3), an escalate with no feedback and no drafts; or an
          // adopter's escalate with feedback and no drafts, which is none (FIX.20).
          const d = { kind: "escalate", feedback: step === "held" ? [] : feedback, drafts: [] };
          log.decisions.push(d as CompletionDecision);
          return d as CompletionDecision;
        }
        if (step === "throw") {
          throw new Error("the validator crashed");
        }
        if (step === "untyped") {
          return { kind: "maybe" } as unknown as CompletionDecision;
        }
        if (step === "allow" || step === "unpassed") {
          const head = await seams.head();
          const token = { run, task: H("1"), head, snapshot: H("2"), digest: H("3") };
          const verification =
            step === "allow"
              ? { required: true, status: "passed" }
              : { required: false, status: "not-run" };
          return answer("allow", { verification, token }, { token, fence: head });
        }
        if (step === "retry") {
          return answer("retry", { round: n, rounds: 3 });
        }
        if (step === "block" || step === "unavailable") {
          const reason = step === "block" ? "verification_failed" : "verification_unavailable";
          return answer("block", { reason }, {}, { blocked: reason });
        }
        return step === "exhausted"
          ? answer("exhausted", { outcome: EXHAUSTED })
          : answer("escalate");
      },
      async admit(token, current) {
        const n = log.admits.push({ token, head: current.head });
        const refused = o.refuse?.(n);
        if (refused) {
          return err(refused);
        }
        return current.head === token.head
          ? ok(token)
          : err(refusal("completion_stale", "the run's head moved after the verdict", ["head"]));
      },
    };
    return gate;
  };
  return { factory, log };
}

/** A strategy over the decide function `decide`, keeping each observation's validations and the ledger's length at that decision. */
function finishing(r: { ledger: Rig["ledger"] }, decide: (o: Observation, n: number) => Directive) {
  const seen: { validations: unknown[]; at: number }[] = [];
  const s = strategy((o) => {
    seen.push({ validations: [...o.validations], at: r.ledger.log.length });
    return decide(o, seen.length);
  });
  return { s, seen };
}
const FINISH = { kind: "finish", reason: "submitted" } as Directive;
const YIELD = { kind: "yield_turn" } as Directive;
const terminalOf = (r: Rig) =>
  kinds(r).find(
    (k) =>
      k.startsWith("ledger.run.") &&
      k !== "ledger.run.created" &&
      k !== "ledger.run.started" &&
      k !== "ledger.run.resumed" &&
      k !== "ledger.run.suspended",
  );
/** The test ledger with every append group's kinds logged, and `drop` taken out of the producers its runs open with. */
function grouped(r: Rig, drop?: string) {
  const groups: string[][] = [];
  const writers: RunWriter[] = [];
  const inner = r.deps.ledger;
  const ledger = {
    ...inner,
    async createRun(header, producers, evidence, content) {
      const kept = drop ? producers.filter((p) => p.part !== drop) : producers;
      const opened = await inner.createRun(header, kept, evidence, content);
      if (!opened.ok) {
        return opened;
      }
      const w = opened.value;
      const logged: RunWriter = {
        run: w.run,
        fence: w.fence,
        get head() {
          return w.head;
        },
        async append(g, options) {
          const receipt = await w.append(g, options);
          groups.push(g.map((d) => d.kind));
          return receipt;
        },
      };
      writers.push(logged);
      return ok(logged);
    },
  } as KernelDeps["ledger"];
  return { ledger, groups, writers };
}
const start = (r: Rig, deps: Partial<KernelDeps>, env: RunEnv = r.env) =>
  createKernel(DEFINITION, { ...r.deps, ...deps }).start(SPEC, env);

describe("verdicts commit before the kernel acts on them (T87a AC2; REQ-KRN-621)", () => {
  it("a retry and an escalate commit their drafts first, and the next decision sees exactly the rebuilt feedback", async () => {
    const r = await rig([]);
    const g = standIn(["retry", "escalate", "allow"]);
    const { s, seen } = finishing(r, () => FINISH);
    const exit = await start(r, { strategy: s, completion: g.factory }).exit;
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    const [retry, escalate] = g.log.decisions as CompletionDecision[];
    expect(seen.map((x) => x.validations)).toEqual([[], retry?.feedback, escalate?.feedback]);
    // Each verdict was committed before the decision that saw it.
    const verdictAt = (i: number) =>
      r.ledger.log.findIndex(
        (e, j) =>
          e.kind === REQUIREMENT &&
          r.ledger.log.slice(0, j).filter((x) => x.kind === REQUIREMENT).length === i,
      );
    expect(verdictAt(0)).toBeLessThan(seen[1]?.at as number);
    expect(verdictAt(1)).toBeLessThan(seen[2]?.at as number);
    // The escalate's drafts and its awaiting_input close are one group; the next turn opens before the finish is asked again.
    const closes = payloadsOf(r, "ledger.turn.closed").map(
      (p) => (p.outcome as { kind: string }).kind,
    );
    expect(closes).toEqual(["awaiting_input", "run_ended"]);
    expect(g.log.candidates).toHaveLength(3);
    expect(g.log.built).toBe(1);
  });

  it("with the verdict group's append failed, the strategy sees nothing, no terminal is recorded, and the resume asks the gate again", async () => {
    const r = await rig([]);
    const g = standIn(["retry", "retry", "allow"]);
    const { s, seen } = finishing(r, () => FINISH);
    r.ledger.failAppend = 2;
    const b = {
      resumer: standInResumer(r.ledger),
      recovery: () => ({ placements: [], context: CONTEXT, actions: {} as never }),
      usage: async () => undefined,
    } as unknown as ResumeBinding;
    const k = createKernel(DEFINITION, {
      ...r.deps,
      strategy: s,
      completion: g.factory,
      resume: b,
    });
    expect(await k.start(SPEC, r.env).exit).toMatchObject({
      kind: "suspended",
      stop: "recording-degraded",
    });
    expect(kinds(r).filter((x) => x === REQUIREMENT || x === TASK)).toEqual([]);
    expect(terminalOf(r)).toBeUndefined();
    expect(seen.map((x) => x.validations)).toEqual([[]]);
    r.ledger.kill(RUN);
    const resumed = await k.resume(RUN, r.env).exit;
    expect(resumed).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    // The resumed run asked the gate again, decided once on nothing, then on the committed retry.
    expect(g.log.candidates).toHaveLength(3);
    expect(seen.slice(1).map((x) => x.validations)).toEqual([[], g.log.decisions[1]?.feedback]);
  });

  it.each([
    ["allow", "ledger.run.completed"],
    ["block", "ledger.run.failed"],
    ["exhausted", "ledger.run.budget_exhausted"],
  ] as const)(
    "%s commits its drafts and the terminal in one group, the terminal last; with that append failed, neither is recorded",
    async (step, terminal) => {
      const r = await rig([]);
      const g = standIn([step]);
      const { ledger, groups } = grouped(r);
      expect(
        await start(r, { ledger, strategy: strategy(() => FINISH), completion: g.factory }).exit,
      ).toMatchObject({ kind: "ended" });
      expect(groups.at(-1)).toEqual([REQUIREMENT, TASK, "ledger.turn.closed", terminal]);
      const failed = await rig([]);
      failed.ledger.failAppend = 2;
      const exit = await start(failed, {
        strategy: strategy(() => FINISH),
        completion: standIn([step]).factory,
      }).exit;
      expect(exit).toMatchObject({ kind: "suspended", stop: "recording-degraded" });
      expect(
        kinds(failed).filter((x) => x === REQUIREMENT || x === TASK || x === terminal),
      ).toEqual([]);
    },
  );

  it("a resumed run decides on the validations the uninterrupted run decided on", async () => {
    const decide = (o: Observation) =>
      o.validations.length
        ? ({
            kind: "model_step",
            purpose: "main",
            need: { view: "full" },
            toolset: "none",
          } as Directive)
        : FINISH;
    const live = await rig([{ text: "fixed" }]);
    const a = finishing(live, decide);
    await start(live, { strategy: a.s, completion: standIn(["retry", "allow"]).factory }).exit;
    // The same run, with the append after the retry's verdict group (the step's open) failed.
    const r = await rig([{ text: "fixed" }]);
    const b = finishing(r, decide);
    const g = standIn(["retry", "allow"]);
    r.ledger.failAppend = 3;
    const binding = {
      resumer: standInResumer(r.ledger),
      recovery: () => ({ placements: [], context: CONTEXT, actions: {} as never }),
      usage: async () => undefined,
    } as unknown as ResumeBinding;
    const k = createKernel(DEFINITION, {
      ...r.deps,
      strategy: b.s,
      completion: g.factory,
      resume: binding,
    });
    expect(await k.start(SPEC, r.env).exit).toMatchObject({
      kind: "suspended",
      stop: "recording-degraded",
    });
    r.ledger.kill(RUN);
    expect(await k.resume(RUN, r.env).exit).toMatchObject({
      kind: "ended",
      outcome: { kind: "completed" },
    });
    const at = a.seen.map((x) => x.validations);
    expect(at[1]).toHaveLength(1);
    // The interrupted decision and the resumed one each saw the uninterrupted run's second validations.
    expect(b.seen.map((x) => x.validations).slice(0, 3)).toEqual([at[0], at[1], at[1]]);
  });

  it("with verify taken out of the run's producers, a verdict group is refused owner_mismatch", async () => {
    const r = await rig([]);
    const { ledger } = grouped(r, "verify");
    const exit = await start(r, {
      ledger,
      strategy: strategy(() => FINISH),
      completion: standIn(["allow"]).factory,
    }).exit;
    expect(exit).toMatchObject({
      kind: "suspended",
      stop: "recording-degraded",
      error: { detail: { code: "owner_mismatch" } },
    });
    expect(KERNEL_PRODUCERS.map((p) => p.part)).toContain("verify");
  });
});

describe("no verification fact after the terminal (T87a AC3, the kernel side; REQ-KRN-621)", () => {
  it("the part sink refuses after_terminal, a resume of the closed run is refused closed, and a decision settled after a cancellation appends nothing", async () => {
    const r = await rig([]);
    let sink: EventSink | undefined;
    const admission = {
      admit: async (q: { sink: EventSink }) => ((sink = q.sink), { kind: "admitted", probes: [] }),
    } as unknown as NonNullable<KernelDeps["admission"]>;
    const b = {
      resumer: standInResumer(r.ledger),
      recovery: () => ({ placements: [], context: CONTEXT, actions: {} as never }),
      usage: async () => undefined,
    } as unknown as ResumeBinding;
    const k = createKernel(DEFINITION, {
      ...r.deps,
      admission,
      strategy: strategy(() => FINISH),
      completion: standIn(["allow"]).factory,
      resume: b,
    });
    expect(await k.start(SPEC, r.env).exit).toMatchObject({
      kind: "ended",
      outcome: { kind: "completed" },
    });
    const n = kinds(r).length;
    const late = await sink?.append([requirementDraft(outcome(true, 9))]).then(
      () => "appended",
      (e: unknown) => (e as { refusal?: Refusal }).refusal?.code,
    );
    expect(late).toBe("after_terminal");
    expect(await k.resume(RUN, r.env).exit).toMatchObject({
      kind: "resume_refused",
      refusal: { code: "closed" },
    });
    expect(kinds(r)).toHaveLength(n);

    const c = await rig([]);
    const ref: { h?: KernelRunHandle } = {};
    const g = standIn(["allow"], {
      during: async () => void (await ref.h?.cancel("stop", "principal")),
    });
    ref.h = start(c, {
      inputs: inputPort().port,
      strategy: strategy(() => FINISH),
      completion: g.factory,
    });
    expect(await ref.h.exit).toMatchObject({ kind: "ended", outcome: { kind: "cancelled" } });
    expect(g.log.decisions).toHaveLength(1);
    expect(kinds(c).filter((x) => x === REQUIREMENT || x === TASK)).toEqual([]);
    expect(g.log.admits).toEqual([]);
  });
});

describe("terminal admission through the completion gate (T87a AC4; REQ-KRN-612, -613, -617, -132, REQ-SCOPE-311)", () => {
  it("admits a strategy that declares a validator only with the gate bound", async () => {
    const declaring = {
      ...strategy(() => FINISH),
      requires: { tools: "none", validators: ["tests-pass"] },
    } as unknown as KernelDeps["strategy"];
    const without = await rig([]);
    const refused = await start(without, { strategy: declaring }).exit;
    expect(refused).toMatchObject({
      kind: "ended",
      outcome: { kind: "refused", reason: "unsupported_requirement" },
      refusal: { path: ["strategy", "requires", "validators"] },
    });
    const bound = await rig([]);
    expect(
      await start(bound, { strategy: declaring, completion: standIn(["allow"]).factory }).exit,
    ).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
  });

  it.each([
    ["the finish directive", FINISH, "submitted"],
    ["the finishTurn seam's end", YIELD, "answered"],
  ] as const)(
    "through %s, completes only on an allow that admit accepts, with the decision's verification",
    async (_, directive, reason) => {
      const r = await rig([]);
      const g = standIn(["allow"]);
      const exit = await start(r, { strategy: strategy(() => directive), completion: g.factory })
        .exit;
      expect(exit).toEqual({
        kind: "ended",
        outcome: {
          kind: "completed",
          reason,
          cause: "subject",
          verification: { required: true, status: "passed" },
        },
      });
      expect(g.log.candidates).toEqual([{ run: RUN, reason, head: expect.any(Number) as unknown }]);
      expect(g.log.admits).toEqual([
        {
          token: (g.log.decisions[0] as { token: CompletionToken }).token,
          head: g.log.admits[0]?.head,
        },
      ]);
    },
  );

  it("one writer between the candidate and the terminal: only the validation's records land, and an input sent meanwhile never does", async () => {
    const r = await rig([]);
    const { ledger, writers } = grouped(r);
    const { port } = inputPort();
    const ref: { h?: KernelRunHandle; sent?: Promise<unknown> } = {};
    const FENCE = {
      kind: "sandbox.fence.applied",
      schema: { id: "heniochos/sandbox-fence-applied@1", digest: H("0") },
      payload: {
        previous: { holder: "holder-1", generation: 1 },
        placements: ["pl-1"],
        method: "process-group",
        stopped: 1,
        unaccounted: 0,
        confirmed: true,
        ms: 12,
      },
    } as unknown as EventDraft;
    const g = standIn(["allow"], {
      during: async () => {
        ref.sent = (ref.h as KernelRunHandle)
          .send(
            { parts: [{ kind: "text", text: "late" }] } as never,
            { id: "op-1", principal: "principal-1" } as never,
          )
          .then(
            () => "sent",
            (e: unknown) => (e as { refusal?: Refusal }).refusal?.code,
          );
        await (writers[0] as RunWriter).append([FENCE]);
        await (writers[0] as RunWriter).append([FENCE]);
      },
    });
    ref.h = start(r, {
      ledger,
      inputs: port,
      strategy: strategy(() => FINISH),
      completion: g.factory,
    });
    expect(await ref.h.exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    expect(await ref.sent).toBe("after_terminal");
    const from = g.log.candidates[0]?.head as number;
    const to = g.log.admits[0]?.head as number;
    expect(to - from).toBe(2);
    expect(r.ledger.log.slice(from, to).map((e) => e.kind)).toEqual([
      "sandbox.fence.applied",
      "sandbox.fence.applied",
    ]);
    expect(kinds(r)).not.toContain("ledger.input.received");
  });

  it("a moved head or a refused admission records no completion: the allow's drafts commit first, and a later finish asks again", async () => {
    for (const refuse of [
      (n: number) => (n === 1 ? refusal("completion_stale", "moved", ["head"]) : undefined),
      (n: number) => (n === 1 ? refusal("token_invalid", "forged", ["token"]) : undefined),
    ]) {
      const r = await rig([]);
      const g = standIn(["allow"], { refuse });
      const exit = await start(r, { strategy: strategy(() => FINISH), completion: g.factory }).exit;
      expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
      expect(g.log.candidates).toHaveLength(2);
      expect(kinds(r).filter((x) => x === TASK)).toHaveLength(2);
      expect(kinds(r).filter((x) => x === "ledger.run.completed")).toHaveLength(1);
      expect(kinds(r).indexOf(TASK)).toBeLessThan(kinds(r).indexOf("ledger.turn.closed"));
    }
    // A validator that moves the head after the token is refused by the head rule itself, and asked again.
    const r = await rig([]);
    let moved = false;
    const { ledger, writers } = grouped(r);
    const g = standIn(["allow"], { refuse: () => undefined });
    const gate = (run: Parameters<CompletionFactory>[0], seams: Seams): CompletionGate => {
      const inner = g.factory(run, seams);
      return {
        ...inner,
        beforeFinish: async (c, o) => {
          const d = await inner.beforeFinish(c, o);
          if (!moved) {
            moved = true;
            await (writers[0] as RunWriter).append([requirementDraft(outcome(true, 7))]);
          }
          return d;
        },
      };
    };
    expect(
      await start(r, { ledger, strategy: strategy(() => FINISH), completion: gate }).exit,
    ).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    expect(g.log.admits.map((a) => a.head === a.token.head)).toEqual([false, true]);
  });

  it("a valid submission stays a finish candidate: the run does not finish on it, no shape repair runs, and its result is the candidate's", async () => {
    const envelope = {
      ...POLICY,
      validation: {
        finalOutput: { id: "heniochos/kernel-test/answer@1", digest: H("9") },
        maxRepairAttempts: 1,
      },
    } as typeof POLICY;
    const checks: unknown[] = [];
    const output: KernelDeps["output"] = async (_schema, response) => (
      checks.push(response.length),
      { kind: "valid", route: "native", result: cref("e"), repairs: [], strict: "enforced" }
    );
    const r = await rig([{ text: '{"answer":"42"}' }], { output }, envelope);
    const g = standIn(["retry", "allow"]);
    const s = strategy((o) =>
      o.last
        ? FINISH
        : ({
            kind: "model_step",
            purpose: "main",
            need: { view: "full" },
            toolset: "none",
          } as Directive),
    );
    const exit = await createKernel(
      { ...DEFINITION, envelope },
      { ...r.deps, strategy: s, completion: g.factory },
    ).start(SPEC, r.env).exit;
    expect(exit).toMatchObject({
      kind: "ended",
      outcome: { kind: "completed", result: cref("e") },
    });
    // The retried candidate was not a completion; the next finish is the same unrepaired submission.
    expect(g.log.candidates.map((c) => c.result)).toEqual([cref("e"), cref("e")]);
    expect(r.model.requests.map((q) => q.purpose)).toEqual(["main"]);
    expect(checks).toHaveLength(2);
  });

  it.each([
    [
      ["retry", "retry", "block"],
      { kind: "failed", reason: "verification_failed", cause: "subject" },
    ],
    [
      ["retry", "unavailable"],
      { kind: "failed", reason: "verification_unavailable", cause: "instrument" },
    ],
    [["exhausted"], EXHAUSTED],
  ] as const)("%j ends with its own outcome, never completed", async (script, expected) => {
    const r = await rig([]);
    const exit = await start(r, {
      strategy: strategy(() => FINISH),
      completion: standIn(script).factory,
    }).exit;
    expect(exit).toMatchObject({ kind: "ended", outcome: expected });
    expect(kinds(r)).not.toContain("ledger.run.completed");
  });

  it("block ends failed and escalate closes the turn awaiting_input on both paths; on the finishTurn end a retry keeps the turn open", async () => {
    for (const d of [FINISH, YIELD]) {
      const blocked = await rig([]);
      expect(
        await start(blocked, {
          strategy: strategy(() => d),
          completion: standIn(["block"]).factory,
        }).exit,
      ).toMatchObject({
        kind: "ended",
        outcome: { kind: "failed", reason: "verification_failed" },
      });
      const escalated = await rig([]);
      expect(
        await start(escalated, {
          strategy: strategy(() => d),
          completion: standIn(["escalate", "allow"]).factory,
        }).exit,
      ).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
      expect(
        payloadsOf(escalated, "ledger.turn.closed").map(
          (p) => (p.outcome as { kind: string }).kind,
        ),
      ).toEqual(["awaiting_input", "run_ended"]);
    }
    const r = await rig([]);
    expect(
      await start(r, {
        strategy: strategy(() => YIELD),
        completion: standIn(["retry", "allow"]).factory,
      }).exit,
    ).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    expect(
      kinds(r).filter((x) => x === "ledger.turn.opened" || x === "ledger.turn.closed"),
    ).toEqual(["ledger.turn.opened", "ledger.turn.closed"]);
  });

  it.each([
    ["throws", "throw", "gate_threw"],
    ["answers no typed decision", "untyped", "decision_untyped"],
    ["allows a required task with its verification not passed", "unpassed", "decision_untyped"],
  ] as const)(
    "a gate that %s ends failed/verification_unavailable · instrument, never completed",
    async (_, step, errorClass) => {
      const r = await rig([]);
      const exit = await start(r, {
        strategy: strategy(() => FINISH),
        completion: standIn([step]).factory,
      }).exit;
      expect(exit).toMatchObject({
        kind: "ended",
        outcome: {
          kind: "failed",
          reason: "verification_unavailable",
          cause: "instrument",
          errorClass,
        },
      });
      expect(kinds(r).filter((x) => x === REQUIREMENT || x === TASK)).toEqual([]);
    },
  );

  it("without the gate, both exits keep verification not run and not required", async () => {
    for (const [d, reason] of [
      [FINISH, "submitted"],
      [YIELD, "answered"],
    ] as const) {
      const r = await rig([]);
      expect(await start(r, { strategy: strategy(() => d) }).exit).toEqual({
        kind: "ended",
        outcome: {
          kind: "completed",
          reason,
          cause: "subject",
          verification: { required: false, status: "not-run" },
        },
      });
    }
  });
});

describe("a hold that no pending input answers ends the run (FIX.20; ADR-442; ADR-285 decision 3; K6:343)", () => {
  const closesOf = (r: Rig) =>
    payloadsOf(r, "ledger.turn.closed").map((p) => (p.outcome as { kind: string }).kind);

  it("ends failed/verification_unavailable · instrument in its awaiting_input close's group on both paths, with or without an input port: one turn, the gate asked once", async () => {
    for (const d of [FINISH, YIELD]) {
      for (const inputs of [undefined, inputPort().port]) {
        const r = await rig([]);
        const { ledger, groups } = grouped(r);
        const g = standIn(["held", "allow"]);
        const exit = await start(r, {
          ledger,
          ...(inputs ? { inputs } : {}),
          strategy: strategy(() => d),
          completion: g.factory,
        }).exit;
        expect(exit).toMatchObject({
          kind: "ended",
          outcome: {
            kind: "failed",
            reason: "verification_unavailable",
            cause: "instrument",
            errorClass: "verification_held",
          },
        });
        // Asked once and never admitted, with nothing of verify's recorded; one turn, closed once, its directive kept.
        expect([g.log.candidates.length, g.log.admits.length]).toEqual([1, 0]);
        expect(kinds(r).filter((x) => x === REQUIREMENT || x === TASK)).toEqual([]);
        expect(payloadsOf(r, "ledger.turn.opened").map((p) => p.trigger)).toEqual(["task"]);
        expect(
          payloadsOf(r, "ledger.turn.closed").map((p) => [
            (p.outcome as { kind: string }).kind,
            (p.directive as { kind: string } | undefined)?.kind,
          ]),
        ).toEqual([["awaiting_input", d.kind]]);
        // The close and the terminal are one group, the run's last.
        expect([groups.at(-1), kinds(r).slice(-2)]).toEqual([
          ["ledger.turn.closed", "ledger.run.failed"],
          ["ledger.turn.closed", "ledger.run.failed"],
        ]);
      }
    }
  });

  it("with a follow-up pending, the hold closes its turn awaiting_input, the input opens the next one (SD-130), and the later finish is asked again", async () => {
    const r = await rig([]);
    const ref: { h?: KernelRunHandle; sent?: Promise<unknown> } = {};
    // Sent during the first (retry) decision, queued behind its completion section: it is committed, and
    // still pending, when the second finish is held.
    const g = standIn(["retry", "held", "allow"], {
      during: async () => {
        ref.sent ??= (ref.h as KernelRunHandle).send(
          { parts: [{ kind: "text", text: "go on" }] } as never,
          { scope: RUN.scope, principal: "principal-1", id: "op-held" } as never,
          { whenBusy: "follow_up" },
        );
      },
    });
    ref.h = start(r, {
      inputs: inputPort().port,
      strategy: strategy(() => FINISH),
      completion: g.factory,
    });
    expect(await ref.h.exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    expect(await ref.sent).toMatchObject({ kind: "accepted" });
    expect(payloadsOf(r, "ledger.turn.opened").map((p) => p.trigger)).toEqual(["task", "input"]);
    expect(closesOf(r)).toEqual(["awaiting_input", "run_ended"]);
    expect(g.log.candidates).toHaveLength(3);
  });

  it("an escalate with feedback and no drafts is no hold: on both paths its turn closes awaiting_input, the loop goes on, and the later finish is asked again", async () => {
    for (const d of [FINISH, YIELD]) {
      const r = await rig([]);
      const g = standIn(["feedback", "allow"]);
      const exit = await start(r, {
        inputs: inputPort().port,
        strategy: strategy(() => d),
        completion: g.factory,
      }).exit;
      expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
      expect(payloadsOf(r, "ledger.turn.opened").map((p) => p.trigger)).toEqual([
        "task",
        "continue",
      ]);
      expect(closesOf(r)).toEqual(["awaiting_input", "run_ended"]);
      expect(g.log.candidates).toHaveLength(2);
    }
  });
});
