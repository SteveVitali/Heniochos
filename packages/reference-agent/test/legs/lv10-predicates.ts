// T105g's per-row predicate table for LV-10 at GATE-LIVE-0 (ADR-465), in T104f's form (ADR-449) and by its
// helpers, given LV-10's rows, checks, exit row and later rows: no row passes on the leg's general pass
// alone, only on explicit predicates met on the runs and cells T105 to T105f land.
// - **The table** (`LV10_TABLE`), derived over the row list (`lv10Rows`), never hand-copied: each row's §9
//   statement line, its kind-V rows and what they read, less the exit row (`LV10_EXIT`). One check per
//   kind-V row (`LV10_CHECKS`) splits its how-to-verify into clauses: a test over a run's records, its
//   account, its step or its job's cells; a clause no LV-10 run elicits (`not-run`, named); or a held one.
// - **LV-10's hold rule** (`live-legs.csv` line 11): a run that left a reservation open, passed a ceiling or
//   exits untyped (`findings`) fails each clause it would have met, so it holds the rows that read it.
// - **The readings and the claims** are T104f's: a failed clause holds its row, then a held clause, then an
//   unelicited one; a row passes only when each of its tests is met on some run.
import { budget, contracts, contractsRun, model, tools } from "@heniochos/sdk";
import { usageOf, verificationOf } from "../../src/index.js";
import { type ClaimCell, type ClaimReport, EXIT_ROWS, FINDINGS } from "./claim-report.js";
import type { LegEvent } from "./job-journal.js";
import { LEG_LIMITS, type LegAdmission } from "./jobs.js";
import { LV01_BINDINGS, boundClaims } from "./lv01-bindings.js";
import type { Lv01Row } from "./lv01-rows.js";
import { recordsOf } from "./lv02-kill.js";
import {
  type Check,
  type Clause,
  type Lv05Predicate,
  type Lv05Read,
  type Lv05Run,
  lv05Predicates,
  lv05Readings,
  predicateCells,
} from "./lv05-predicates.js";
import { type BinStep, LEFT } from "./lv10-bin.js";
import { accountIn, attemptHolds, attemptsOf } from "./lv10-c10b.js";
import { type BinCondition, type Lv10Condition, conditionsOn, effectsOf } from "./lv10-cancel.js";
import type { Lv10Evidence } from "./lv10-collect.js";
import { exitFindings, exitOf } from "./lv10-exits.js";
import {
  appliedTimeouts,
  chargesOf,
  compactionsOf,
  purposesOf,
  scriptedCalls,
} from "./lv10-guards.js";
import { isSame, unmet } from "./lv10-host.js";
import type { noticedRequests } from "./lv10-riders.js";
import { LV10_LATER, lv10Rows } from "./lv10-rows.js";

type Records = readonly contracts.EventEnvelope[];
type Body = Readonly<Record<string, unknown>>;
/** One run as the table reads it: its records, its account, what its job adds, and its job's cells. */
export interface Lv10Run extends Lv05Run {
  readonly condition?: Lv10Condition | undefined;
  readonly records: Records;
  /** Its accounting stream. */
  readonly account: Records;
  /** What LV-10's hold rule finds on it: a reservation, its exit, or an overrun (`overruns`). */
  readonly findings: readonly string[];
  /** `cancel` r1 to r3's step; a `c10b` run's records as its kill left them; a run's budget notices. */
  readonly step?: BinStep;
  readonly copy?: Records;
  readonly noticed?: Noticed;
}
type Noticed = Awaited<ReturnType<typeof noticedRequests>>;
const body = (x: contracts.EventEnvelope | undefined) => (x?.payload ?? {}) as Body;
const of = (rs: Records, ...kinds: string[]) => rs.filter((x) => kinds.includes(x.kind));
const every = <T>(xs: readonly T[], f: (x: T, i: number) => boolean) =>
  xs.length === 0 ? undefined : xs.every(f);
const isValue = (v: unknown) =>
  typeof v === "number" || (typeof v === "object" && v !== null && "coefficient" in v);

/** Each overrun past a ceiling. A wall clock is checked at a boundary, so its overshoot is only measured. */
export function overruns(rs: Records, account: Records): string[] {
  const { dimension, overshoot } = body(rs.at(-1));
  const over = (overshoot as { value?: unknown } | undefined)?.value ?? 0;
  const past = typeof over === "number" ? over : Number((over as contracts.Decimal).coefficient);
  const isWall = String(dimension).endsWith("_wall_ms");
  const kept = account.filter((x) => Object.keys(body(x).overrun ?? {}).length > 0);
  return [
    ...(past !== 0 && !isWall ? [`it ends past its \`${String(dimension)}\` ceiling`] : []),
    ...kept.map((x) => `its account records an overrun at ${String(x.seq)}`),
  ];
}

/** A clause's test over a run, by what it reads: a run with a finding meets no clause. */
const test = (reads: string, t: (r: Lv10Run) => boolean | undefined) =>
  Object.assign(
    (given: Lv05Run) => {
      const r = given as Lv10Run;
      const got = t(r);
      return got === true && r.findings.length > 0 ? false : got;
    },
    { reads },
  );
type Test = ReturnType<typeof test>;
const check = (deferral: string, reads: string, ...clauses: Clause[]): Check => ({
  ...{ deferral, reads, clauses },
});
const holds = (rows: string, ...tests: Test[]): Clause[] =>
  tests.map((t) => ({ rows: rows.split(" "), test: t }));
const bar = (rows: string, unelicited: string): Clause => ({ rows: rows.split(" "), unelicited });
const held = (rows: string, why: string): Clause => ({ rows: rows.split(" "), held: why });

// ---- The general pass: what every LV-10 run's records show ----

const ENDS: readonly string[] = contracts.RUN_OUTCOMES.map((o) => `ledger.run.${o}`);
/** The member that gives each outcome's reason. */
const REASON: Readonly<Record<string, string>> = { cancelled: "by", budget_exhausted: "dimension" };
const ended =
  test("each run's one terminal record, its last, from the closed set, with its reason and cause", ({
    records,
  }) => {
    const [end, ...more] = of(records, ...ENDS);
    const p = body(end);
    const kind = String(p.kind);
    return (
      end !== undefined &&
      more.length === 0 &&
      end === records.at(-1) &&
      end.kind === `ledger.run.${kind}` &&
      typeof p[REASON[kind] ?? "reason"] === "string" &&
      (contractsRun.RUN_CAUSES as readonly unknown[]).includes(p.cause)
    );
  });
const mapped = test("each run's terminal: none is the unmapped fact's `failed/internal`", ({
  records,
}) => body(records.at(-1)).reason !== "internal");

const SETTLES = ["budget.usage.consumed", "budget.reservation.released"];
/** Each model call of a run: its request, its reservation on the account, and the records that settle it. */
const callsOf = ({ records, account }: Lv10Run) =>
  of(records, "model.call.requested").map((request) => {
    const { call, attempt } = body(request);
    const isOwn = (x: contracts.EventEnvelope) =>
      String(body(x).reservation).endsWith(`:${String(call)}:${String(attempt)}`);
    return {
      request,
      reserved: account.find((x) => body(x).kind === "reserve" && isOwn(x)),
      settles: of(records, ...SETTLES).filter(isOwn),
    };
  });
const reserved =
  test("each `model.call.requested` after its own reservation on the run's account", (r) =>
    every(callsOf(r), (c) => c.reserved !== undefined && c.reserved.at <= c.request.at));
const settled =
  test("each model call's one `budget.usage.consumed`, or its release on a resume, after it", (r) =>
    every(callsOf(r), (c) => c.settles.length === 1 && Number(c.settles[0]?.seq) > c.request.seq));
const inLoop =
  test("each model call inside an open turn, and a `main` one inside an open step (REQ-KRN-557 charges a summariser's to no step)", ({
    records,
  }) => {
    const isOpen = (at: number, part: string) =>
      of(records, `ledger.${part}.opened`, `ledger.${part}.closed`)
        .findLast((x) => x.seq < at)
        ?.kind.endsWith("opened") === true;
    return every(
      of(records, "model.call.requested"),
      (x) => isOpen(x.seq, "turn") && (body(x).purpose !== "main" || isOpen(x.seq, "step")),
    );
  });

/** The envelope a run records at its start. */
const envelopeOf = ({ records }: Lv10Run) =>
  body(of(records, "ledger.run.created")[0]).effectiveEnvelope as
    { readonly budget: Body; readonly guards: Body; readonly toolBatch: Body } | undefined;
const enveloped =
  test("`ledger.run.created`'s envelope: each dimension a value or `not-enforced`, each limit's tool-batch point, the C0-required ones finite", (r) => {
    const e = envelopeOf(r);
    const dims = contractsRun.BUDGET_DIMENSIONS;
    return (
      e !== undefined &&
      dims.every((d) => isValue(e.budget[d]) || e.budget[d] === "not-enforced") &&
      budget.C0_FINITE_DIMENSIONS.every((d) => isValue(e.budget[d])) &&
      Object.values(e.guards).every(isValue) &&
      [...dims, ...Object.keys(e.guards)].every((k) => typeof e.toolBatch[k] === "string")
    );
  });
const balanced =
  test("the run's account: exact amounts in T3's dimensions, one reservation a call, a cursor with no gap, and what is consumed and held within the allocation at each reservation", ({
    account,
  }) => {
    const used: Record<string, bigint> = {};
    const names = new Set<unknown>();
    const allocation = (body(account[0]).allocation ?? {}) as Readonly<Record<string, string>>;
    let through = 0;
    return every(account, (x, i) => {
      const { revision, kind, reservation, amount, released, consumed, from, ...own } = body(x);
      const isExact = [allocation, amount, released, consumed].every((v) =>
        Object.entries((v ?? {}) as Body).every(
          ([k, n]) =>
            Object.hasOwn(contracts.RESOURCE_DIMENSIONS, k.split(":")[0] ?? "") &&
            /^\d+$/u.test(String(n)),
        ),
      );
      const move = (sign: bigint, v: unknown) =>
        Object.entries((v ?? {}) as Readonly<Record<string, string>>).forEach(([k, n]) => {
          used[k] = (used[k] ?? 0n) + sign * BigInt(n);
        });
      const isNew = kind !== "reserve" || !names.has(reservation);
      if (kind === "reserve") {
        names.add(reservation);
        move(1n, amount);
      }
      move(-1n, released);
      const isNext = kind !== "account" || (from as { seq: number }).seq === through;
      through = kind === "account" ? (own.through as { seq: number }).seq : through;
      const isWithin = Object.entries(used).every(([k, n]) => n <= BigInt(allocation[k] ?? "0"));
      return revision === i && isExact && isNew && isNext && isWithin;
    });
  });
const attempted =
  test("each `model.call.requested` with its one completed or failed record, and each later attempt after its `kernel.retry.scheduled`", ({
    records,
  }) =>
    every(of(records, "model.call.requested"), (x) => {
      const { call, attempt } = body(x);
      const isSameCall = (y: contracts.EventEnvelope) =>
        body(y).call === call && body(y).attempt === attempt;
      const outcomes = of(records, "model.call.completed", "model.call.failed").filter(isSameCall);
      const decided = of(records, "kernel.retry.scheduled").some(
        (y) => y.seq < x.seq && body(y).attempt === attempt,
      );
      return outcomes.length === 1 && (attempt === 1 || decided);
    }));

// ---- A job's cells, and the runs a ceiling, a guard or a condition ends or marks ----

const G0 = "GATE-LIVE-0";
/** A job's cells by name (`lv10/<name>[/<part>]`): a HOST one only bound to LV-01's gate run (SR-03). */
const cell = (name: string, reads = name) =>
  Object.assign(
    (r: Lv05Run) =>
      every(
        r.cells.filter((c) => `${c.id}/`.startsWith(`lv10/${name}/`)),
        (c: Lv05Read) =>
          c.outcome === "observed" &&
          (!name.startsWith("HOST-") || (c.gateRun?.leg === "LV-01" && c.gateRun.gate === G0)),
      ),
    { reads: `the ${reads} cell` },
  );
/** A test on the one run `condition` rides. */
const placed = (condition: Lv10Condition, reads: string, t: (r: Lv10Run) => boolean | undefined) =>
  test(`${reads} (${condition}'s run)`, (r) => (r.condition === condition ? t(r) : undefined));
const endOf = (r: Lv10Run) => body(r.records.at(-1));
const outcomeOf = (x: contracts.EventEnvelope) => body(x).outcome as Body;
const mains = (rs: Records) => purposesOf(rs).filter((p) => p === "main").length;

const ceiling = (dimension: string) =>
  test(`a run's own \`budget_exhausted{${dimension}}\` at the ceiling its envelope records, its overshoot measured`, (r) => {
    const { limit, overshoot, cause } = endOf(r);
    return endOf(r).dimension !== dimension
      ? undefined
      : cause === "subject" &&
          isSame(limit, envelopeOf(r)?.budget[dimension]) &&
          (overshoot as Body).provenance === "measured";
  });
const FOUR = ["steps", "total_tokens", "cost_usd", "run_wall_ms"].map(ceiling);
const tripped = (guard: string) =>
  test(`one \`budget.guard.tripped{${guard}}\` before its run's \`failed\` end, by its reason`, (r) => {
    const trips = of(r.records, "budget.guard.tripped");
    const own = trips.find((x) => body(x).guard === guard);
    const { kind, reason, cause } = endOf(r);
    return own === undefined
      ? undefined
      : trips.length === 1 &&
          typeof body(own).counter === "number" &&
          kind === "failed" &&
          reason === body(own).reason &&
          cause === "subject";
  });
const GUARDS = [
  "maxConsecutiveMalformed",
  "maxConsecutiveToolErrors",
  "maxIdenticalToolErrors",
  "noProgressMs",
].map(tripped);

const amountOf = (v: unknown) =>
  typeof v === "number"
    ? v
    : Number((v as contracts.Decimal).coefficient) / 10 ** (v as contracts.Decimal).scale;
const warned =
  test("each `budget.limit.warned`: its figures at or past its fraction, once a dimension, and the run going on", (r) => {
    const all = of(r.records, "budget.limit.warned");
    return every(all, (x) => {
      const p = body(x);
      const [limit = 0, used = 0, left = 0, fraction = 0] = [
        ...[p.ceiling, p.consumed, p.remaining, p.fraction].map(amountOf),
      ];
      const isLater = (y: contracts.EventEnvelope) => y.seq > x.seq;
      return (
        Math.abs(limit - used - left) < 1e-9 &&
        used >= fraction * limit &&
        all.filter((y) => body(y).dimension === p.dimension).length === 1 &&
        (of(r.records, "ledger.step.opened").some(isLater) || endOf(r).dimension === p.dimension)
      );
    });
  });
const noticed = placed(
  "budget-warning",
  "each request's notices: one remaining-budget line a warning, in the volatile tier, after it, and no other envelope fact in any request",
  ({ records, noticed: sent }) => {
    const at = of(records, "budget.limit.warned")[0]?.seq;
    if (sent === undefined || at === undefined || !sent.some((x) => x.seq > at)) {
      return undefined;
    }
    return sent.every(
      ({ seq, keys, tiers, lines, others }) =>
        others.length === 0 &&
        lines.length === keys.length &&
        keys.length > 0 === seq > at &&
        tiers.every((t) => t === "volatile"),
    );
  },
);

const cutCalls = (rs: Records) =>
  of(rs, "model.call.failed").filter((x) => (body(x).error as Body).class === "aborted");
const aborted = placed(
  "mid-stream",
  "the cancelled call's `model.call.failed{aborted}` in a `cancelled` run",
  (r) => cutCalls(r.records).length === 1 && endOf(r).kind === "cancelled",
);
const stopped = (condition: Lv10Condition, target: string, stop: string) =>
  placed(
    condition,
    `\`kernel.interrupt.applied{${target}, ${stop}}\` before \`ledger.run.cancelled\``,
    (r) =>
      endOf(r).kind === "cancelled" &&
      of(r.records, "kernel.interrupt.applied").some(
        (x) => body(x).target === target && body(x).stop === stop,
      ),
  );
const keptUsage = placed(
  "mid-stream",
  "the cut call's charge: the input the provider sent kept, its unknown output at its reservation",
  (r) => {
    const cut = body(cutCalls(r.records)[0]);
    const own = callsOf(r).find((c) => body(c.request).call === cut.call);
    const { charged, basis } = body(own?.settles[0]) as { charged?: Body; basis?: Body };
    const { output_tokens: bound } = (body(own?.reserved).amount ?? {}) as Body;
    return (
      basis?.input_tokens === "derived" &&
      basis.output_tokens === "estimated" &&
      String(charged?.output_tokens) === bound
    );
  },
);

const mappedStops =
  test("each `model.call.completed`: its raw stop, mapped by the dialect's table and never to `end_turn` where it has none", ({
    records,
  }) =>
    every(of(records, "model.call.completed"), (x) => {
      const { stop, rawStop } = body(x);
      const { stops } = model.ANTHROPIC_MESSAGES;
      const own = Object.entries(stops).find(([raw]) => raw === rawStop)?.[1];
      return typeof rawStop === "string" && (own ? stop === own : stop !== "end_turn");
    }));
const estimated =
  test("each `model.call.requested`'s estimate: its input tokens by method with their error bound, its output cap, and its cost's upper bound on a named price record", ({
    records,
  }) =>
    every(of(records, "model.call.requested"), (x) => {
      const { inputTokens, outputCap, cost } = body(x).estimate as Readonly<Record<string, Body>>;
      return (
        [inputTokens?.value, inputTokens?.errorBound, outputCap].every((n) =>
          /^\d+$/u.test(String(n)),
        ) &&
        typeof inputTokens?.method === "string" &&
        cost?.state === "bounded" &&
        cost.upperBound !== undefined &&
        typeof cost.priceRecord === "string"
      );
    }));

const clamped = placed(
  "INJ-10l",
  "its `shell`'s applied timeout: the declared maximum",
  ({ records }) => appliedTimeouts(records, "shell")[0] === tools.SHELL_TIMEOUT_MS.max,
);
const hard = test("each stopped `shell`'s recorded stop: `hard`, its placement's", ({ records }) =>
  every(
    of(records, "effects.effect.settled")
      .map(outcomeOf)
      .filter((o) => o.tool === "shell" && o.stop !== undefined),
    (o) => o.stop === "hard",
  ));
const unanswered = placed(
  "INJ-10q",
  "its `edit`, above `observe`, settled `unknown{stop_unacknowledged}` with one dispatch marker",
  ({ records }) => {
    const [edit] = effectsOf(records, "edit");
    const { kind, reason } = edit?.settles[0] ? outcomeOf(edit.settles[0]) : {};
    return kind === "unknown" && reason === "stop_unacknowledged" && edit?.markers.length === 1;
  },
);
/** What a run's closing group, its terminal's own commit, holds of `kind`. */
const closing = (rs: Records, kind: string) =>
  of(rs, kind).filter((x) => x.commit === rs.at(-1)?.commit);
const closed = [
  placed(
    "INJ-10q",
    "its `shell`, still dispatched, settled `unknown{run_closed}` in the closing group",
    (r) =>
      every(closing(r.records, "effects.effect.settled").map(outcomeOf), (o) =>
        isSame([o.kind, o.reason], ["unknown", "run_closed"]),
      ),
  ),
  placed(
    "INJ-10q",
    "each unresolved `unknown` resolved `unresolved` by `run_close` in the closing group",
    (r) => {
      const unknown = of(r.records, "effects.effect.settled").filter(
        (x) => outcomeOf(x).kind === "unknown",
      );
      const resolved = closing(r.records, "effects.effect.resolved").map(body);
      return (
        resolved.length === unknown.length &&
        every(resolved, (x) => isSame([x.resolution, x.by], ["unresolved", "run_close"]))
      );
    },
  ),
];

const summarised = placed(
  "INJ-10m",
  "each summariser call's charge: one model call, its tokens and cost and no step, the step ceiling's own steps all taken",
  (r) => {
    const charges = chargesOf(r.records);
    const own = charges.flatMap((c, i) =>
      c.purpose === "compaction" ? [{ ...c, before: charges[i - 1]?.steps }] : [],
    );
    return (
      mains(r.records) === endOf(r).limit &&
      every(
        own,
        ({ charged, steps, before }) =>
          charged.model_calls === 1 &&
          Number(charged.total_tokens) > 0 &&
          isValue(charged.cost_usd) &&
          steps === before,
      )
    );
  },
);
const evicted = placed(
  "INJ-10m-refused",
  "each compaction whose summariser's reservation is refused: `evict` alone, its model named, no summary",
  ({ records }) =>
    every(
      compactionsOf(records),
      (c) => isSame(c.ops, ["evict"]) && c.model !== undefined && !c.summary,
    ),
);
const unprovided = placed(
  "INJ-10j",
  "its end `budget_exhausted{tool_calls}` after the check is blocked and the final message made, never `completed`: on `cost` r2 by the operator's second answer, a departure from `leg-amendments-r1.csv` line 93, whose cost ceiling and forced final step it does not use",
  (r) =>
    isSame([endOf(r).kind, endOf(r).dimension], ["budget_exhausted", "tool_calls"]) &&
    body(of(r.records, "model.call.completed").at(-1)).stop === "end_turn" &&
    body(of(r.records, "verify.requirement.verdict").at(-1)).code === "budget_exhausted" &&
    (body(of(r.records, "verify.task.verdict").at(-1)).decision as Body).kind === "exhausted",
);
const refused = placed(
  "INJ-10w",
  "the broker's three provider-shaped 403s, counted by reason, and the third's interrupt of the turn",
  ({ records }) => {
    const denies = of(records, "egress.request.decided")
      .map(body)
      .filter((x) => x.verdict === "deny");
    return (
      denies.every((x) => x.status === 403 && x.basis === "budget_exhausted") &&
      isSame(
        denies.map((x) => [x.refusals, x.turnInterrupted === true]),
        [
          [1, false],
          [2, false],
          [3, true],
        ],
      ) &&
      of(records, "kernel.interrupt.applied").length > 0
    );
  },
);
const leased = test("a broker-carried call's reservation on a cost lease of the run's account", ({
  account,
}) => account.some((x) => String(body(x).reservation).startsWith("lease-")) || undefined);
const endsAtSteps = (rs: Records) =>
  body(rs.at(-1)).dimension === "steps" && mains(rs) === body(rs.at(-1)).limit;
const stepExit =
  test("each `step` run's `budget_exhausted{steps}` after its last allowed call, with no forced tools-disabled final step: SR-11's design row governs (`docs/tickets/00_MANIFEST.md:3051`; ADR-225), recorded for REC.2; its token, cost and wall-clock ceilings still in force", (r) =>
    r.job === "step"
      ? endsAtSteps(r.records) &&
        ["total_tokens", "cost_usd", "turn_wall_ms"].every((d) => isValue(envelopeOf(r)?.budget[d]))
      : undefined);
const unwrapped = placed(
  "INJ-10n",
  "the step ceiling's end before the script answers the step past it, no call scripted",
  ({ records }) => endsAtSteps(records) && every(scriptedCalls(records), (x) => !x),
);
const invalid = placed(
  "invalid-arguments",
  "its `malformed_output_limit` after three `tools.call.rejected` in a row",
  (r) =>
    of(r.records, "tools.call.rejected").length === 3 &&
    endOf(r).reason === "malformed_output_limit",
);
const finite =
  test("CELL-10b's attempts, from its records and its kill's copy: counted on past the restart, none given back, stopped at the bound its gate recorded, `failed/verification_failed`", ({
    records,
    copy,
  }) => copy && attemptHolds(attemptsOf(records, copy)).length === 0);
const judged =
  test("CELL-10b's `verify.requirement.verdict` for each round, committed before its decision", ({
    records,
    copy,
  }) =>
    copy &&
    every(of(records, "verify.task.verdict"), (x, i) => {
      const last = of(records, "verify.task.verdict")[i - 1]?.seq ?? 0;
      return of(records, "verify.requirement.verdict").some((y) => last < y.seq && y.seq < x.seq);
    }));
const pooled = placed(
  "INJ-10d",
  "its reservations, each on the `work` pool, and its effects, each dispatched once",
  ({ records, account }) =>
    account.every((x) => body(x).kind !== "reserve" || body(x).pool === "work") &&
    every(of(records, "effects.effect.dispatched"), (x) => body(x).attempt === 1),
);

/** `cancel`'s steps 1 to 3, as FIX.25 leaves them (ADR-464): the exit, the state left, and the resume. */
const stepped = (control: BinCondition) =>
  placed(
    control,
    `the step's exit ${String(LEFT[control][0])} with its run ${LEFT[control][1]}, no effect or end settled by the client`,
    ({ step, records }) => {
      if (step === undefined) {
        return undefined;
      }
      const left = records.slice(0, step.resumed?.left);
      const isLeft = LEFT[control][1] === "cancelled" || step.resumed !== undefined;
      return (
        isLeft &&
        step.exit === LEFT[control][0] &&
        step.findings.length === 0 &&
        of(left, "effects.effect.settled", ...ENDS).length === (step.resumed ? 0 : 1)
      );
    },
  );
const STEPS = (["SIGINT", "wait-expired", "reader-closed"] as const).map(stepped);
const printed =
  test("a step's printed result, `run wait`'s where it was resumed: its process's exit, and its terminal's own cause, verification and usage", ({
    step,
    records,
  }) => {
    const { result } = step ?? {};
    const end = records.at(-1)?.payload as contractsRun.TerminalOutcome;
    return (
      result &&
      result.exitCode === (step?.resumed ?? step)?.exit &&
      isSame(result.terminal, end) &&
      isSame(result.verification, verificationOf(end, result.verification.required)) &&
      isSame(result.usage, usageOf(end))
    );
  });
const exits = test("each run's typed exit from its own terminal, 0 for a completion alone", ({
  records,
}) => exitFindings(records).length === 0 && exitOf(records).observed !== "unknown");

// ---- The held rows ----

const LEDGER = "docs/build/LEDGER.md § OPEN FINDINGS";
/** Why each row only `seam-finding` conditions serve holds (`claim-report.ts`' rule). */
const seam = (condition: string) =>
  `only ${condition} serves it, a \`seam-finding\` no LV-10 run rides: ${FINDINGS.seam}`;
export const NO_POOLS = `the run's account opens with its four protected pools empty, and no composed code draws on one (${LEDGER}, 2026-12-31T00:59:26Z)`;

// ---- The checks: one per kind-V row ----

/** HOST-10v's limit, one of its reading and not a clause: neither row it serves names a cost ceiling. */
export const HOST_10V =
  "HOST-10v (its `cost_usd` not enforced: under an enforced cost ceiling the guard ends the run at its first failed call, before any retry decision)";
const APPROVAL = "no GATE-LIVE-0 run waits at an approval (CELL-10c, GATE-LIVE-1 only)";
const AT_ONCE = `attempts in flight at the same time: a composed run dispatches nothing in parallel (${LEDGER}, 2026-12-31T00:59:26Z)`;
const noSeam = (condition: string) => `${condition}'s, a \`seam-finding\` (${FINDINGS.seam})`;

/** Each kind-V row that names LV-10 at GATE-LIVE-0, its how-to-verify clause by clause. */
export const LV10_CHECKS: readonly Check[] = [
  check(
    "D-T2-2",
    "cancel r4",
    ...holds("REQ-DX-128", aborted),
    bar(
      "REQ-DX-128",
      "an operation with no outcome type rejecting with its caller's `signal.reason`: a rejection reaches no record, and no LV-10 cell reads one",
    ),
  ),
  check("D-T5-2", "every run", ...holds("REQ-ARCH-122", ended, mapped)),
  check("D-T10-2", "every run's account", ...holds("REQ-ARCH-212", balanced, settled)),
  check("D-T35-2", "no row: the live raw values the dialect tables lack are T105i's to compare"),
  check("D-T35-3", "no row: the live price table and its sources are T105h's and T105i's to cite"),
  check(
    "D-T35-5",
    "every run's calls; HOST-10h, INJ-10e and the unpriced seed",
    ...holds("REQ-KRN-301", mappedStops, cell("HOST-10h")),
    bar(
      "REQ-KRN-301",
      `a length-truncated response's stop mapped to \`max_tokens\`: ${noSeam("INJ-10g")}`,
    ),
    ...holds("REQ-KRN-302", cell("INJ-10e/unknown-model"), cell("INJ-10e/invalid-key")),
    bar(
      "REQ-KRN-302",
      "gateway metadata and `retryAfterMs` in an error's record: INJ-10e's two calls go straight to the provider (gateways are C1, REQ-KRN-321) and neither answer names a delay; at fixture both replay recorded errors",
    ),
    ...holds("REQ-KRN-308", estimated, cell("seed-unpriced")),
  ),
  check(
    "D-T36-2",
    "every run's account; INJ-10d; INJ-10s's scope record",
    ...holds("REQ-OBS-306", reserved, balanced),
    held("REQ-OBS-306", `it reserves no closure vector before dispatch: ${NO_POOLS}`),
    held("REQ-OBS-308", seam("INJ-10s")),
    ...holds("REQ-OBS-316", balanced),
    bar(
      "REQ-OBS-316",
      "a gauge's, a path depth's and a deadline's own law: the run's account funds counters alone, and no LV-10 record names a dimension's kind",
    ),
    ...holds("REQ-OBS-325", pooled),
    held("REQ-OBS-325", `its first clause is unmet on the composed run: ${NO_POOLS}`),
  ),
  check(
    "D-T40-2",
    "INJ-10q; INJ-10o's reading by T105a",
    held(
      "REQ-RUN-317",
      `the composed run settles an unacknowledged idempotent effect \`unknown{stop_unacknowledged}\` and never re-executes it, so INJ-10o did not run (${LEDGER}, 2026-12-30T03:27:24Z and its notes)`,
    ),
    bar(
      "REQ-RUN-335",
      "a pending cancel re-read before the next wave's markers: INJ-10p rides no GATE-LIVE-0 run (`LV10_PLACEMENT`)",
    ),
    ...holds("REQ-RUN-342", ...closed),
  ),
  check(
    "D-T43-1",
    "every run's estimates and reservations; the unpriced seed; each limit that fired; INJ-10t's scope record",
    ...holds("REQ-OBS-313", estimated),
    bar(
      "REQ-OBS-313",
      "the estimator's version and its bound's kind: a request's record names its method, model, dialect and error bound only, and the guard's own labels reach no record",
    ),
    held("REQ-OBS-314", seam("INJ-10t")),
    ...holds("REQ-OBS-315", estimated, cell("seed-unpriced")),
    bar(
      "REQ-OBS-315",
      "a required enforcement its route cannot give, refused: no LV-10 run asks for one",
    ),
    ...holds("REQ-OBS-317 REQ-POS-618", reserved),
    ...holds("REQ-POS-618", ceiling("cost_usd"), settled),
    bar("REQ-OBS-317 REQ-POS-618", AT_ONCE),
    ...holds("REQ-POS-1014", ...FOUR, ceiling("tool_calls"), ...GUARDS),
    bar(
      "REQ-POS-1014",
      "each other configured limit firing: no LV-10 run reaches `model_calls`, `turn_wall_ms`, `sandbox_ms`, `spawns`, `recursion_depth`, `maxParallelCalls`, or a step, call or approval deadline",
    ),
  ),
  check("D-T44-2", "no row: `tableGaps` over the live exchanges is T105i's"),
  check(
    "D-T44-5",
    "cancel r4",
    ...holds("REQ-KRN-309", keptUsage),
    bar("REQ-KRN-309", `a stream its route cuts: ${noSeam("INJ-10f")}`),
  ),
  check(
    "D-T51-2",
    "every run; HOST-10h; INJ-10g's scope record",
    ...holds("REQ-KRN-103 REQ-KRN-105 REQ-POS-1300", ended),
    ...holds("REQ-KRN-105", mapped, cell("HOST-10h")),
    ...holds("REQ-POS-1300", reserved),
    ...holds("REQ-SCOPE-303", ended, inLoop, enveloped),
    held("REQ-KRN-104 REQ-POS-201", seam("INJ-10g")),
  ),
  check(
    "D-T53-2",
    "T105f's required-instruction seed and its scope record",
    held(
      "REQ-KRN-734",
      `the required half's refusal is not recorded on the run, and no composed run can mark an instruction root optional (${LEDGER}, 2026-12-31T13:20:14Z)`,
    ),
  ),
  check(
    "D-T59-2",
    "INJ-10w; every broker-carried call's account",
    ...holds("REQ-SEC-413", refused, leased),
    bar(
      "REQ-SEC-413",
      `a renewal delayed past its 2 s wait, its overshoot within one lease: no LV-10 run delays one; the 529 and the cut stream are ${noSeam("INJ-10f")}`,
    ),
  ),
  check(
    "D-T64-1",
    "every run's envelope and reservations; each ceiling's and guard's run; INJ-10n; the unpriced seed and HOST-10r",
    ...holds("REQ-KRN-112 REQ-POS-1115", enveloped),
    bar("REQ-KRN-112 REQ-POS-502", `an approval's wait counted on the wall clocks: ${APPROVAL}`),
    ...holds("REQ-KRN-113", reserved, settled, ceiling("total_tokens")),
    bar("REQ-KRN-113", AT_ONCE),
    ...holds(
      "REQ-KRN-114",
      cell("seed-unpriced"),
      cell(
        "HOST-10r",
        "HOST-10r (its run's end and unpriced spend; the call itself is recorded failed)",
      ),
    ),
    ...holds("REQ-KRN-116", ...GUARDS),
    bar(
      "REQ-KRN-116",
      "a guard's counter unchanged across a retry and a resume: no `guards` run is retried or resumed, and CELL-10b's counters stay at zero",
    ),
    ...holds("REQ-POS-200", ...FOUR, enveloped),
    ...holds("REQ-POS-502", unwrapped, reserved, enveloped),
    ...holds("REQ-POS-700", ...FOUR.slice(1), enveloped),
    ...holds("REQ-POS-702", invalid),
    bar("REQ-POS-702", "a turn's cap on automatic compactions: INJ-10m's runs reach none"),
  ),
  check(
    "D-T65-1",
    "every run's attempts; HOST-10v; cancel r4 and r5; the `step` runs; INJ-10f's, INJ-10g's and INJ-10u's scope records",
    held("REQ-KRN-117", seam("INJ-10f")),
    held("REQ-KRN-120 REQ-POS-302", seam("INJ-10g")),
    ...holds(
      "REQ-KRN-122",
      stopped("mid-stream", "stream", "cooperative"),
      stopped("mid-tool", "tool", "hard"),
    ),
    bar(
      "REQ-KRN-122",
      `a child's stop, bottom-up (children are C1, REQ-KRN-115), and a cancel at \`awaiting_decision\`: ${APPROVAL}`,
    ),
    ...holds("REQ-POS-202", attempted),
    ...holds("REQ-POS-202 REQ-POS-402", cell("HOST-10v", HOST_10V)),
    bar(
      "REQ-POS-202",
      `the decision intercepted: no LV-10 record shows a hook change one, which is ${noSeam("INJ-10u")}`,
    ),
    bar(
      "REQ-POS-402",
      `the cap on a provider's retry-after, and a hook-modified decision's record: ${noSeam("INJ-10u")}`,
    ),
    ...holds("REQ-POS-401", stepExit),
  ),
  check(
    "D-T67-1",
    "the static-prefix seed; step r1's requests",
    ...holds("REQ-KRN-509", cell("seed-static-prefix")),
    bar(
      "REQ-KRN-509",
      "the static prefix's size as admission reports it: the context part returns it to the kernel, and no record or cell holds it",
    ),
    ...holds("REQ-KRN-511", noticed),
  ),
  check(
    "D-T69-4",
    "INJ-10l; every stopped `shell`; INJ-10q",
    ...holds("REQ-KRN-419", clamped, hard),
    ...holds("REQ-KRN-420", unanswered),
  ),
  check("D-T76a-2", "INJ-10m's two runs", ...holds("REQ-KRN-557", summarised, evicted)),
  check(
    "D-T77a-2",
    "every warning; the `guards` runs",
    ...holds("REQ-KRN-134", warned),
    ...holds("REQ-KRN-135", ...GUARDS),
  ),
  check(
    "D-T87a-4",
    "CELL-10b's runs",
    ...holds("REQ-KRN-617", finite, judged),
    bar(
      "REQ-KRN-617",
      "a predicate that stays unscorable, ended `failed/verification_unavailable`: CELL-10b's stays refuted, and no other LV-10 run's check is unscorable by design",
    ),
  ),
  check("D-T87a-5", "cost r2", ...holds("REQ-SCOPE-311", unprovided)),
  check(
    "D-T89-1",
    "CELL-10b's runs",
    ...holds("REQ-KRN-616", finite),
    bar(
      "REQ-KRN-616",
      "the gate's deadline reached, and an allow vetoed at its admission: CELL-10b's checks fail, so no round is allowed and none meets its deadline",
    ),
  ),
  check(
    "D-T96-3",
    "every run's typed exit; `cancel` r1 to r3's steps and printed results",
    ...holds("REQ-DX-319", exits, ...STEPS, printed),
    ...holds("REQ-DX-537", ...STEPS.slice(1)),
    bar(
      "REQ-DX-537",
      "the released examples: no LV-10 run prints one (`CLI_RESULT_EXAMPLES`, T96's own cases)",
    ),
  ),
  check(
    "D-T96b-1",
    "`cancel` r1 to r3's steps (INJ-10i)",
    ...holds("REQ-DX-320", ...STEPS, printed),
  ),
  check(
    "D-T98-2",
    "each job's admission, its journal entries and its runs' spend",
    ...holds("REQ-PLAT-414", cell("admission")),
  ),
  // The three rows LV-01's bindings cite: their clauses are read by `lv10BindingCells`.
  check("D-T43-3", "REQ-POS-1003's binding (`LV10_BOUND`)"),
  check("D-T51-1", "REQ-KRN-133's binding (`LV10_BOUND`)"),
  check("D-T90b-1", "REQ-KRN-129's binding (`LV10_BOUND`)"),
];

/** The exit row: §3.4.2's REQ-POS-102 (T100d's `EXIT_ROWS`), unscorable, no entry and no cell. */
export const LV10_EXIT: readonly string[] = lv10Rows()
  .map((r) => r.row)
  .filter((row) => EXIT_ROWS.includes(row));
/** The table over `rows` less the exit row; each entry's `reads` names its checks' records and its own tests'. */
export function lv10Predicates(
  rows: readonly Lv01Row[] = lv10Rows(),
  checks: readonly Check[] = LV10_CHECKS,
  out: readonly string[] = LV10_EXIT,
): ReadonlyMap<string, Lv05Predicate> {
  const table = lv05Predicates(rows, undefined, undefined, checks, out);
  const testsOf = (row: string) =>
    checks.flatMap((k) =>
      k.clauses.flatMap((c) => (c.test && c.rows.includes(row) ? [c.test.reads] : [])),
    );
  return new Map(
    [...table].map(([row, p]) => [
      row,
      { ...p, reads: [p.reads, ...testsOf(row)].filter(Boolean).join("; ") },
    ]),
  );
}
export const LV10_TABLE = lv10Predicates();
/** The table's own check: each row whose entry names no record it reads, no observable or no source. */
export const unnamed = (table: ReadonlyMap<string, Lv05Predicate> = LV10_TABLE): string[] =>
  [...table.values()]
    .filter((p) => p.reads === "" || p.observable === "" || p.source.deferrals.length === 0)
    .map((p) => p.row);

// ---- The cells and the readings, by T104f's functions ----

const named = (text: string) => text.replaceAll("lv05/", "lv10/");
/** `run`'s predicate cells, `lv10/<job>/r<n>/<row>`. */
export const lv10Cells = (run: Lv10Run, checks = LV10_CHECKS, table = LV10_TABLE) =>
  predicateCells(run, checks, table).map((c) => ({ ...c, id: named(c.id) }));
/** Each row's reading over `runs`; the two GATE-LIVE-1 rows read `not-claimed-at-this-gate`. */
export const lv10Readings = (
  runs: readonly Lv10Run[],
  checks = LV10_CHECKS,
  table = LV10_TABLE,
  exit = LV10_EXIT,
) =>
  new Map(
    [...lv05Readings(runs, table, checks, exit, LV10_LATER)].map(([row, x]) => [
      row,
      x.why === undefined ? x : { ...x, why: named(x.why) },
    ]),
  );

// ---- A job's admission (REQ-PLAT-414), and its runs from its evidence ----

type Collected = Pick<Lv10Evidence, "job" | "result" | "runs" | "cells" | "stores">;
const ZERO: contracts.Money = { currency: "USD", amount: { coefficient: "0", scale: 0 } };
const isWithin = (a: contracts.Money | null, b: contracts.Money | null) =>
  a !== null && b !== null && contracts.compareMoney(a, b) !== "greater";
/**
 * D-T98-2's reading of one job, over its admission, the journal's entries for it and its runs' spend, never
 * a run's records alone. An unknown cost is met only where it held the job.
 */
export function admissionCell(e: Collected, events: readonly LegEvent[]) {
  const { plan, admission } = e.result.admitted as LegAdmission;
  const { ref } = admission as { readonly ref?: string };
  const admissions = events.filter((x) => x.kind === "admitted");
  const start = admissions.find((x) => x.ref === ref);
  const end = events.filter((x) => x.kind === "ended").find((x) => x.ref === ref);
  const { authorization, limits } = plan.job;
  const total = admissions.reduce((sum, x) => contracts.addMoney(sum, x.reserved ?? ZERO), ZERO);
  const [credentials, hold] = [start?.credentials ?? [], start?.reserved ?? null];
  const why = unmet({
    "its release's authorization is named": Boolean(authorization),
    "each credential is named, and provided":
      credentials.length > 0 && credentials.every((c) => c.name !== "" && c.provided === "yes"),
    "its worst case, each run at its ceiling, is reserved":
      isWithin(hold, plan.reserved) && isWithin(plan.reserved, hold),
    "its call, trial and job limits are in force":
      limits !== undefined &&
      isWithin(limits.call, limits.trial) &&
      isWithin(limits.trial, limits.job) &&
      isWithin(hold, limits.job),
    "the round's reservations are within its cap": isWithin(total, LEG_LIMITS.cap),
    "it ends within its reservation": isWithin(end?.spent ?? null, hold),
    "an unknown cost holds the job":
      e.runs.every((r) => r.spent !== undefined) || end?.outcome === "held",
  });
  const outcome = why.length > 0 ? "failed" : "observed";
  return { id: `lv10/admission/${e.job.id}`, outcome, why, rows: ["REQ-PLAT-414"] };
}
/** A job's runs as the table reads them: each account and kill read from its store's copy. */
export async function lv10Runs(
  e: Collected,
  events: readonly LegEvent[],
  notices: ReadonlyMap<number, Noticed> = new Map(),
): Promise<Lv10Run[]> {
  const conditions = conditionsOn(e.job.id);
  const cells = [...e.cells, admissionCell(e, events)];
  const copyOf = (role: string) => e.stores.find((s) => s.role === role)?.copy;
  return Promise.all(
    e.runs.map(async ({ replicate, run, records, step, findings }) => {
      const condition = conditions.get(replicate);
      const kill = copyOf(`kill-${String(replicate)}`);
      const own = copyOf(step ? `bin-${String(condition)}` : "job") ?? "";
      const account = await accountIn(own, run, records);
      const sent = notices.get(replicate);
      return {
        ...{ job: e.job.id, replicate, condition, cells, records, account },
        findings: [...findings, ...overruns(records, account)],
        ...(step ? { step } : {}),
        ...(kill ? { copy: await recordsOf(kill, run) } : {}),
        ...(sent ? { noticed: sent } : {}),
      };
    }),
  );
}

// ---- LV-01's four bindings to LV-10 (deliverable 3) ----

const tagged = placed(
  "INJ-10m",
  "each usage record's purpose tag, its summariser calls' `compaction` among them",
  ({ records }) => {
    const tags = chargesOf(records).map((c) => c.purpose);
    return tags.includes("compaction") && tags.every((t) => t === "main" || t === "compaction");
  },
);
/** Each LV-01 row bound to LV-10 (`leg-amendments-r1.csv` 111, 113, 114, 117), by LV-10's cell ids. */
export const LV10_BOUND: Readonly<Record<string, Readonly<Record<string, Test>>>> = Object.freeze({
  "REQ-KRN-129": {
    "lv10/step/ceiling": ceiling("steps"),
    "lv10/token/ceiling": ceiling("total_tokens"),
    "lv10/cost/ceiling": ceiling("cost_usd"),
  },
  "REQ-KRN-133": { "lv10/step/INJ-10m": tagged },
  "REQ-KRN-306": { "lv10/seed-unpriced/cost": cell("seed-unpriced") },
  "REQ-POS-1003": {
    "lv10/seed-unpriced/cost": cell("seed-unpriced"),
    "lv10/HOST-10r/cost": cell("HOST-10r"),
  },
});
/** LV-01's bindings to LV-10 with LV-10's cell ids given, one a cell: `boundClaims`' parameter (T103b's form). */
export const LV10_BINDINGS = Object.freeze(
  LV01_BINDINGS.flatMap((b) =>
    b.leg === "LV-10" ? Object.keys(LV10_BOUND[b.row] ?? {}).map((id) => ({ ...b, cell: id })) : [],
  ),
);
/** Each bound row's LV-10 cells over `runs`: held where a run fails one, `not-run` where none elicits it. */
export const lv10BindingCells = (
  runs: readonly Lv10Run[],
): readonly (ClaimCell & { readonly row: string })[] =>
  Object.entries(LV10_BOUND).flatMap(([row, cells]) =>
    Object.entries(cells).map(([id, t]) => {
      const got = runs.map((r) => t(r));
      const status = got.includes(false) ? "hold" : got.includes(true) ? "pass" : "not-run";
      return { row, cell: id, leg: "LV-10", status, why: t.reads };
    }),
  );
/** The four rows read through `boundClaims` with LV-10's bindings, each beside the claim its own cell gives. */
export const lv10Bound = (claims: ClaimReport) =>
  boundClaims(claims, LV10_BINDINGS).map((x, i) => {
    const { cell: own } = LV10_BINDINGS[i] ?? {};
    const cells = claims.rows.find((r) => r.row === x.row)?.cells ?? [];
    return { ...x, cell: own, on: cells.find((c) => c.leg === "LV-10" && c.cell === own)?.status };
  });
