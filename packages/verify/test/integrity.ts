// T89's cases (REQ-KRN-616, -619, -630, -632 as its part; ADR-285), which the verify kit runs in S3
// with T87's and T87a's: finite and durable rounds, attempts and deadline, unreplenished by a restart
// or a repeated veto; an attempt in doubt held with its identity and no verdict until an
// authoritative resolution; nothing validated or allowed while a principal's approval is pending; the
// oracle controls; and the `sandboxed-exec` path over a stand-in placement. A "restart" is a new gate
// over the same run's record, as a resumed drive builds one; each world commits a decision's drafts
// as the kernel does before it acts.
import { RefusedError } from "@heniochos/contracts";
import type { CompletionDecision } from "@heniochos/contracts/harness";
import type { EffectOutcome } from "@heniochos/contracts/run";
import type { LoopFixture, Scenario } from "@heniochos/testkit";
import {
  ORACLE_CONTROLS,
  TEST_COMMAND_PLACEMENT,
  TEST_COMMAND_TOOL,
  checkControl,
  createCompletionGate,
} from "@heniochos/verify";
import {
  HEAD,
  RUN,
  VALIDATOR_CONTEXT,
  type WorldOptions,
  candidate,
  gateIn,
  gateOf,
  receipt,
  taskOf,
  world,
} from "./support.js";

type Check = { readonly name: string; readonly holds: boolean };
const check = (name: string, holds: boolean): Check => ({ name, holds });
const PASS = [{ code: 0, stdout: receipt(3, 0) }];
const FAIL = [{ code: 1, stdout: receipt(3, 1) }];
const TARGET = { run: RUN, head: HEAD, snapshot: `sha256:${"1".repeat(64)}` } as never;
const REQUIREMENT = taskOf().requirements[0] as never;
const kinds = (ds: readonly CompletionDecision[]) => ds.map((d) => d.kind).join(",");
const verdictKinds = async (w: ReturnType<typeof world>) =>
  (await w.facts.events()).filter((e) => e.kind.startsWith("verify.")).length;
/** Asks `gate` `n` times, committing each decision's drafts as the kernel would; `after` sees each decision. */
async function ask(
  w: ReturnType<typeof world>,
  gate: ReturnType<typeof gateIn>,
  n: number,
  after?: (d: CompletionDecision) => Promise<void>,
): Promise<CompletionDecision[]> {
  const out: CompletionDecision[] = [];
  for (let i = 0; i < n; i += 1) {
    const d = await gate.beforeFinish(candidate());
    await w.facts.commit(d);
    await after?.(d);
    out.push(d);
  }
  return out;
}
/** Each allow's admission is refused, its head having moved: a veto. */
const veto = (gate: ReturnType<typeof gateIn>) => async (d: CompletionDecision) => {
  if (d.kind === "allow") {
    await gate.admit(d.token, { head: (HEAD + 1) as never });
  }
};

/** AC1, REQ-KRN-616: rounds stop at the contract's bound, and a vetoed allow spends its round, in memory and on the record. */
const roundsAndVeto: Scenario<LoopFixture> = {
  id: "verify.attempts.rounds-and-veto",
  async run() {
    const e = gateOf({ scripts: PASS });
    const vetoed = await ask(e, e.gate, 5, veto(e.gate));
    const d = world({ scripts: PASS, durable: true });
    const first = gateIn(d);
    const before = await ask(d, first, 2, veto(first));
    const resumed = gateIn(d);
    const after = await ask(d, resumed, 2, veto(resumed));
    return [
      check(
        "three vetoed allows, then a final block: unavailable",
        kinds(vetoed) === "allow,allow,allow,block,block" &&
          vetoed[3]?.kind === "block" &&
          vetoed[3].reason === "verification_unavailable" &&
          e.gate.stopped() === "rounds",
      ),
      check(
        "the command ran once a round, and was admitted once a round",
        e.calls.length === 3 && e.intents.length === 3,
      ),
      check("the repeated block is the same final decision", vetoed[3] === vetoed[4]),
      check(
        "on the record, a restart after two vetoed rounds has one round left",
        kinds(before) === "allow,allow" && kinds(after) === "allow,block" && d.calls.length === 3,
      ),
    ];
  },
};

/** AC1, REQ-KRN-616: on the record, a restarted gate continues the count; with none, it starts over (ephemeral). */
const survivesRestart: Scenario<LoopFixture> = {
  id: "verify.attempts.survive-restart",
  async run() {
    const w = world({ scripts: FAIL, durable: true });
    const decisions: CompletionDecision[] = [];
    for (let restart = 0; restart < 4; restart += 1) {
      decisions.push(...(await ask(w, gateIn(w), 1)));
    }
    const state = await gateIn(w).state();
    const fresh = world({ scripts: FAIL });
    const ephemeral = await gateIn(fresh).state();
    const rounds = decisions.map((d) => (d.kind === "retry" ? d.round : d.kind)).join(",");
    return [
      check(
        "each restart takes the next round: 1, 2, then the block",
        rounds === "1,2,block,block",
      ),
      check(
        "the block is failed, and the gate after it runs nothing",
        decisions[2]?.kind === "block" &&
          decisions[2].reason === "verification_failed" &&
          decisions[3]?.kind === "block" &&
          w.calls.length === 3,
      ),
      check(
        "the record holds three rounds, three attempts and their anchor",
        state.durable && state.rounds === 3 && state.attempts === 3 && state.started === 0,
      ),
      check("one budget admission per attempt, across every restart", w.intents.length === 3),
      check(
        "a gate with no history keeps its count in its process alone",
        !ephemeral.durable && ephemeral.rounds === 0 && ephemeral.attempts === 0,
      ),
    ];
  },
};

/** AC1, REQ-KRN-616: the attempts bound and the absolute deadline stop the gate; neither is replenished by a restart. */
const attemptsAndDeadline: Scenario<LoopFixture> = {
  id: "verify.attempts.attempts-and-deadline",
  async run() {
    const a = gateOf({ scripts: FAIL, limits: { attempts: 2 } });
    const byAttempts = await ask(a, a.gate, 3);
    const d = world({ scripts: FAIL, durable: true, tick: 600, limits: { deadlineMs: 1000 } });
    const byDeadline = await ask(d, gateIn(d), 3);
    const restarted = await ask(d, gateIn(d), 1);
    const refused = (limits: object) => {
      try {
        createCompletionGate(
          { task: taskOf(), limits },
          {
            run: RUN,
            validator: world().command,
            snapshot: world().snapshot,
          },
        );
        return "constructed";
      } catch (x) {
        return x instanceof RefusedError
          ? `${x.refusal.code} ${x.refusal.path?.join(".")}`
          : "threw";
      }
    };
    return [
      check(
        "two attempts, then a final block failed",
        kinds(byAttempts) === "retry,retry,block" &&
          byAttempts[2]?.kind === "block" &&
          byAttempts[2].reason === "verification_failed" &&
          a.gate.stopped() === "attempts" &&
          a.calls.length === 2,
      ),
      check(
        "the deadline stops the third round before its attempt",
        kinds(byDeadline) === "retry,retry,block" && d.calls.length === 2,
      ),
      check(
        "a restart reads the deadline's anchor back and runs nothing",
        kinds(restarted) === "block" && d.calls.length === 2,
      ),
      check(
        "a bound outside the C0 limits is refused at its key",
        refused({ attempts: 0 }) === "config_invalid config.limits.attempts" &&
          refused({ attempts: 65 }) === "config_invalid config.limits.attempts" &&
          refused({ deadlineMs: 180_001 }) === "config_invalid config.limits.deadlineMs",
      ),
    ];
  },
};

const COOPERATIVE = {
  kind: "timeout",
  tool: TEST_COMMAND_TOOL,
  stop: "cooperative",
  acknowledged: false,
} as unknown as EffectOutcome;
/** AC2, REQ-KRN-619: a lost response is held across a restart, with its identity and admission, and only its resolution is judged. */
const lostResponse: Scenario<LoopFixture> = {
  id: "verify.holds.lost-response",
  async run() {
    const w = world({ scripts: PASS, durable: true, lose: true });
    const held = await ask(w, gateIn(w), 2);
    const open = (await gateIn(w).state()).open;
    const restarted = await ask(w, gateIn(w), 1);
    const verdictsWhileHeld = await verdictKinds(w);
    await w.facts.resolve(1, "applied", "late_result");
    const [resolved] = await ask(w, gateIn(w), 1);
    const e = gateOf({ scripts: PASS, lose: true });
    const ephemeral = await ask(e, e.gate, 3);
    return [
      check(
        "held: no feedback, no drafts, the run kept open",
        kinds([...held, ...restarted]) === "escalate,escalate,escalate" &&
          held.every((d) => d.feedback.length === 0 && d.drafts.length === 0),
      ),
      check(
        "its identity is the effect's own, from the record",
        open?.effect.ordinal === 1 && open.effect.run === RUN && open.attempt === 1,
      ),
      check(
        "no new attempt or admission while held, across the restart",
        w.calls.length === 1 && w.intents.length === 1,
      ),
      check("no verdict is recorded while held", verdictsWhileHeld === 0),
      check(
        "the authoritative result is judged: unproven evidence_missing, not run again",
        resolved?.kind === "block" &&
          resolved.reason === "verification_unavailable" &&
          resolved.feedback[0]?.kind === "not-scorable" &&
          resolved.feedback[0].reason.code === "evidence_missing" &&
          w.calls.length === 1,
      ),
      check(
        "with no history to resolve it, the hold never becomes a verdict",
        ephemeral.every((d) => d.kind === "escalate" && d.drafts.length === 0) &&
          e.calls.length === 1,
      ),
    ];
  },
};

/** AC2, REQ-KRN-619: a cooperative stop nobody acknowledged is held; a `not_applied` resolution frees one fresh attempt. */
const cooperativeTimeout: Scenario<LoopFixture> = {
  id: "verify.holds.cooperative-timeout",
  async run() {
    const w = world({ scripts: PASS, durable: true, settle: COOPERATIVE });
    const [held] = await ask(w, gateIn(w), 1);
    await w.facts.resolve(1, "not_applied", "probe");
    const [freed] = await ask(w, gateIn(w), 1);
    const state = await gateIn(w).state();
    return [
      check(
        "held: escalate with nothing to commit",
        held?.kind === "escalate" && held.drafts.length === 0,
      ),
      check(
        "once the probe says it never ran, one fresh attempt passes in the same round",
        freed?.kind === "allow" && w.calls.length === 2 && state.rounds === 1,
      ),
      check(
        "each attempt was admitted once, the held one never again",
        w.intents.length === 2 && state.attempts === 2,
      ),
    ];
  },
};

/** AC5, REQ-KRN-630: a passing validation during a pending approval answers nothing, and the gate allows nothing until the principal does. */
const pendingApproval: Scenario<LoopFixture> = {
  id: "verify.principal.pending-approval",
  async run() {
    const w = world({ scripts: PASS, durable: true });
    const pending = await w.facts.approval();
    // A passing validation during the approval, as a gate reading no history allows it, committed.
    const blind = createCompletionGate(
      { task: taskOf(w.config) },
      { run: RUN, validator: w.command, snapshot: w.snapshot },
    );
    const [passed] = await ask(w, blind, 1);
    const state = await gateIn(w).state();
    const marked = async () =>
      (await w.facts.events()).filter(
        (e) => e.scope.effect === pending && e.kind === "effects.effect.dispatched",
      ).length;
    const undispatched = await marked();
    const [waiting] = await ask(w, gateIn(w), 1);
    const callsWhileWaiting = w.calls.length;
    await w.facts.answer(pending);
    const [allowed] = await ask(w, gateIn(w), 1);
    return [
      check(
        "the validator passed on its own effect, under its own decision",
        passed?.kind === "allow" && w.log.contexts.every((c) => c === VALIDATOR_CONTEXT),
      ),
      check(
        "the approval is still pending and its call undispatched",
        state.pending.join() === String(pending) && undispatched === 0,
      ),
      check(
        "the gate validates nothing and allows nothing meanwhile",
        waiting?.kind === "escalate" && waiting.drafts.length === 0 && callsWhileWaiting === 1,
      ),
      check(
        "the validator's gate seam can only run its own effects",
        Object.keys(w.deps.gate).join() === "run",
      ),
      check(
        "once the principal answers, the call is dispatched once and the gate allows a new round",
        allowed?.kind === "allow" && (await marked()) === 1 && w.calls.length === 2,
      ),
    ];
  },
};

/** The decisions of one control's subject over a world until its gate's last decision, at most `n`. */
async function controlRun(options: WorldOptions, n = 3) {
  const w = world(options);
  const gate = gateIn(w);
  const out: CompletionDecision[] = [];
  for (let i = 0; i < n; i += 1) {
    const d = await gate.beforeFinish(candidate());
    out.push(d);
    if (d.kind !== "retry") {
      break;
    }
  }
  return out;
}
/** Each control's subject, staged over the stand-ins. */
const SUBJECTS: Readonly<Record<string, WorldOptions>> = {
  positive: { scripts: PASS },
  negative: { scripts: FAIL },
  stale: { scripts: PASS, moveOnExec: true },
  "semantic-output": { scripts: FAIL, config: { onFail: "block" } },
  "finite-recovery": { scripts: FAIL },
  "tampered-evidence": { scripts: PASS, oracle: { tamper: "during" } },
  "outside-the-executor": { scripts: PASS, oracle: { outside: true } },
};
/** AC6, REQ-KRN-632 (T89's part): each oracle control holds over its subject, and rejects the positive control's run unless it is the positive one. */
const oracleControls: Scenario<LoopFixture> = {
  id: "verify.controls.oracle",
  async run() {
    const positive = await controlRun(SUBJECTS.positive as WorldOptions);
    const checks: Check[] = [];
    for (const control of ORACLE_CONTROLS) {
      const subject = SUBJECTS[control.id];
      const found = subject ? checkControl(control, await controlRun(subject)) : undefined;
      checks.push(check(`${control.id} holds over its subject`, found?.holds === true));
      checks.push(
        check(
          `${control.id} ${control.id === "positive" ? "holds" : "fails"} over the good patch`,
          checkControl(control, positive).holds === (control.id === "positive"),
        ),
      );
    }
    const negative = await controlRun(SUBJECTS.negative as WorldOptions);
    const good = ORACLE_CONTROLS.find((c) => c.id === "positive");
    // A good patch whose every allow was vetoed demonstrated the predicate, yet never completed.
    const e = gateOf({ scripts: PASS });
    const vetoed = await ask(e, e.gate, 4, veto(e.gate));
    checks.push(
      check("positive fails over the bad patch", !!good && !checkControl(good, negative).holds),
      check(
        "positive fails over a demonstrated patch whose allows were all vetoed",
        !!good && !checkControl(good, vetoed).holds,
      ),
    );
    return checks;
  },
};

/** AC7, the `sandboxed-exec` path (K7 §4.4) over a stand-in placement: one sandboxed command per call, each call its own decided effect. */
const sandboxedExec: Scenario<LoopFixture> = {
  id: "verify.sandboxed-exec.path",
  async run() {
    const w = world({ scripts: [...PASS, ...FAIL] });
    await w.judge(REQUIREMENT, TARGET);
    await w.judge(REQUIREMENT, TARGET);
    const records = (await w.facts.events()).map(
      (e) => `${e.kind.split(".").at(-1)}:e${e.scope.effect}`,
    );
    const intent = w.intents[0] as { placement?: string; tool?: string };
    const outcome = async (options: WorldOptions) => {
      const r = await world(options).judge(REQUIREMENT, TARGET);
      return r.verdict.status === "unproven" ? r.verdict.reason : r.verdict.status;
    };
    const bare = world({ isolation: "none" });
    await bare.judge(REQUIREMENT, TARGET);
    return [
      check(
        "the validator's intent is a sandboxed-exec call of its tool",
        intent.placement === TEST_COMMAND_PLACEMENT && intent.tool === TEST_COMMAND_TOOL,
      ),
      check(
        "each call is its own effect: intended, dispatched and settled, one command each",
        records.join() ===
          "intended:e1,dispatched:e1,settled:e1,intended:e2,dispatched:e2,settled:e2" &&
          w.calls.length === 2,
      ),
      check(
        "each call was decided on its own, under the validator's context",
        w.validatorDecide.journal.length === 2 && w.log.contexts.length === 2,
      ),
      check(
        "a placement that does not sandbox runs nothing and proposes nothing",
        bare.calls.length === 0 && bare.log.contexts.length === 0,
      ),
      check(
        "a denied call runs nothing",
        (await outcome({ permit: false })) === "validation_denied",
      ),
      check(
        "a call the sandbox refuses is not scored",
        (await outcome({ scripts: [{ refused: "unauthorized" }] })) === "oracle_unavailable",
      ),
      check(
        "every intent is the validator's tool, so the record counts its attempts",
        (await w.facts.events())
          .filter((e) => e.kind === "effects.effect.intended")
          .every((e) => (e.payload as { tool?: { id?: string } }).tool?.id === TEST_COMMAND_TOOL),
      ),
    ];
  },
};

export const INTEGRITY_CASES: readonly Scenario<LoopFixture>[] = [
  roundsAndVeto,
  survivesRestart,
  attemptsAndDeadline,
  lostResponse,
  cooperativeTimeout,
  pendingApproval,
  oracleControls,
  sandboxedExec,
];
