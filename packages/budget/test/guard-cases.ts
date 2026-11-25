// T43's kit cases (SD-075, SD-076; AC1–AC6, AC8, AC10): the admission bound, residual exposure and the
// USD ceiling, broker leases and disclosure reservations, the guard over the hand-rolled loop, the
// execution envelope profiles, and the explicit refusal of each capability an adopter lacks. They
// import only public entry points and the package's own test fixtures, so the kit runs them as they are
// (S1); the package suite runs them too (cases.test.ts).
import { RefusedError, canonicalize } from "@heniochos/contracts";
import type { CallOutcome } from "@heniochos/contracts/harness";
import {
  checkEstimate,
  createDisclosureGate,
  createExecutionGuard,
  createLeaseBroker,
  createMemoryLeaseLog,
  hardAdmissionBound,
  reportedPlusDelta,
  residualExposure,
} from "@heniochos/budget";
import { DEFAULT_EXECUTION_ENVELOPE, resolveExecutionEnvelope } from "@heniochos/budget";
import type { Scenario } from "@heniochos/testkit";
import {
  ACCOUNT,
  H,
  LOOSE,
  RUN,
  TARIFF,
  estimate,
  op,
  records,
  rig,
  stream,
  usageOf,
  usd,
  withLimit,
} from "./fixtures/guard.fixture.js";
import { runHandLoop } from "./hand-loop.js";

const code = (r: { ok: boolean; error?: { code: string } }): string =>
  r.ok ? "ok" : (r.error?.code ?? "?");
const thrown = (f: () => unknown): string | undefined => {
  try {
    f();
    return undefined;
  } catch (e) {
    return e instanceof RefusedError ? e.refusal.code : "untyped";
  }
};
const ok = (tool = "exec"): CallOutcome =>
  ({ kind: "ok", tool, result: { label: "fixture" } }) as unknown as CallOutcome;
const verdict = async (a: Promise<{ verdict: string; outcome?: unknown }>) => {
  const r = await a;
  return r.verdict === "stop"
    ? (r.outcome as { kind: string; dimension?: string; reason?: string })
    : r.verdict;
};
const ANCHOR = {
  reportedInput: "1000",
  model: "m",
  dialect: "d",
  rendering: H("1"),
  prefix: H("2"),
  report: "complete",
} as const;
const NOW = {
  request: H("3"),
  model: "m",
  dialect: "d",
  rendering: H("1"),
  prefix: H("2"),
  compacted: false,
  appended: ["40", "2"],
} as const;
const ALL = ["input_tokens", "output_tokens", "total_tokens", "cost_usd"] as const;
/** Equal as canonical JSON, members in any order; a value with no canonical form is never equal. */
const same = (a: unknown, b: unknown): boolean =>
  ((x, y) => x.ok && y.ok && x.value === y.value)(canonicalize(a), canonicalize(b));
/** A guard record's body without its counters snapshot. */
const named = (payload: Record<string, unknown> | undefined) => {
  const { counters: _, ...rest } = payload ?? {};
  return rest;
};
const steps = (n: number, tools = 0) =>
  Array.from({ length: n }, (_, i) => ({
    usage: usageOf(100, 50),
    ms: 1000,
    tools: i < n - 1 ? Array.from({ length: Math.max(tools, 1) }, () => ({ outcome: ok() })) : [],
  }));

export const GUARD_CASES: readonly Scenario[] = [
  {
    id: "labels-every-estimate-and-admits-only-hard-bounds",
    run: async () => {
      const { domain: _, ...unlabelled } = estimate(10);
      const hard = (bound: Parameters<typeof estimate>[1]) =>
        code(
          hardAdmissionBound({
            request: estimate(100, bound),
            output: 10,
            tariff: TARIFF,
            required: [...ALL],
            supported: [...ALL],
          }),
        );
      return [
        {
          name: "an estimate missing its domain is refused estimate_unlabelled",
          holds:
            code(checkEstimate(unlabelled)) === "estimate_unlabelled" &&
            code(checkEstimate({ ...estimate(1), version: "" })) === "estimate_unlabelled",
        },
        {
          name: "exact and conservative bounds admit a hard ceiling",
          holds:
            hard({ kind: "exact" }) === "ok" &&
            hard({ kind: "conservative", maxError: "5", evidence: H("9"), domain: "fixture" }) ===
              "ok",
        },
        {
          name: "an empirical sample maximum and an unknown bound never authorize hard admission",
          holds:
            hard({ kind: "empirical", n: 54, min: "0", max: "87", corpus: H("8") }) ===
              "estimate_not_hard" && hard({ kind: "unknown" }) === "estimate_not_hard",
        },
        {
          name: "a conservative bound adds its maximum error to the input bound",
          holds: ((r) => r.ok && r.value.inputTokens === 105)(
            hardAdmissionBound({
              request: estimate(100, {
                kind: "conservative",
                maxError: "5",
                evidence: H("9"),
                domain: "fixture",
              }),
              output: 10,
              required: [],
              supported: [],
            }),
          ),
        },
      ];
    },
  },
  {
    // INJ-10t's branches at the fixture layer (AC10): a compaction, a prefix edit and a suspect report after a reported-plus-delta estimate.
    id: "uses-reported-plus-delta-only-with-a-valid-anchor",
    run: async () => {
      const valid = reportedPlusDelta(ANCHOR, NOW);
      return [
        {
          name: "a valid anchor adds every appended chunk, advisory (unknown bound)",
          holds:
            valid.ok &&
            valid.value.tokens === "1042" &&
            valid.value.method === "reported_plus_delta" &&
            valid.value.bound.kind === "unknown",
        },
        {
          name: "the advisory estimate never admits a hard ceiling",
          holds:
            valid.ok &&
            code(
              hardAdmissionBound({
                request: valid.value,
                output: 1,
                required: ["total_tokens"],
                supported: ["total_tokens"],
              }),
            ) === "estimate_not_hard",
        },
        {
          name: "a compaction invalidates it",
          holds:
            code(reportedPlusDelta(ANCHOR, { ...NOW, compacted: true })) === "anchor_compacted",
        },
        {
          name: "a prefix edit invalidates it",
          holds:
            code(reportedPlusDelta(ANCHOR, { ...NOW, prefix: H("4") })) === "anchor_prefix_edited",
        },
        {
          name: "a model change invalidates it",
          holds:
            code(reportedPlusDelta(ANCHOR, { ...NOW, model: "m2" })) === "anchor_model_changed",
        },
        {
          name: "a rendering change invalidates it",
          holds:
            code(reportedPlusDelta(ANCHOR, { ...NOW, rendering: H("5") })) ===
            "anchor_rendering_changed",
        },
        {
          name: "a suspect report invalidates it",
          holds:
            code(reportedPlusDelta({ ...ANCHOR, report: "suspect" }, NOW)) ===
            "anchor_report_suspect",
        },
      ];
    },
  },
  {
    id: "binds-hard-admission-to-every-bound",
    run: async () => {
      const full = {
        request: estimate(100),
        output: 50,
        tariff: TARIFF,
        required: [...ALL],
        supported: [...ALL],
      };
      const { request: _r, ...noRequest } = full;
      const { output: _o, ...noOutput } = full;
      const { tariff: _t, ...noTariff } = full;
      const r = await rig(withLimit(LOOSE, "cost_usd", usd("100", 2)));
      return [
        {
          name: "a missing rendered-request bound is refused",
          holds: code(hardAdmissionBound(noRequest)) === "request_bound_missing",
        },
        {
          name: "a missing declared output bound is refused",
          holds: code(hardAdmissionBound(noOutput)) === "output_bound_missing",
        },
        {
          name: "a missing tariff under a cost requirement is refused",
          holds: code(hardAdmissionBound(noTariff)) === "tariff_bound_missing",
        },
        {
          name: "an unbounded price change is refused",
          holds:
            code(
              hardAdmissionBound({ ...full, tariff: { ...TARIFF, change: { kind: "unbounded" } } }),
            ) === "tariff_unbounded",
        },
        {
          name: "an unsupported required enforcement is refused",
          holds:
            code(hardAdmissionBound({ ...full, supported: ["input_tokens"] })) ===
            "unsupported_enforcement",
        },
        {
          name: "with every bound present, the cost bound is exact at the top reachable rate",
          holds: ((x) =>
            x.ok &&
            x.value.cost !== "unpriced" &&
            x.value.cost.coefficient === "200" &&
            x.value.cost.scale === 3)(
            hardAdmissionBound({
              ...full,
              tariff: {
                ...TARIFF,
                rates: [{ input: usd("5", 4), output: usd("1", 3) }, ...TARIFF.rates],
              },
            }),
          ),
        },
        {
          name: "a call within the ceiling is admitted by the guard",
          holds:
            (await verdict(
              r.guard.beforeModelCall({
                attempt: "a-1",
                purpose: "main",
                request: estimate(100),
                output: 50,
                tariff: TARIFF,
              }),
            )) === "admit",
        },
      ];
    },
  },
  {
    id: "counts-every-simultaneous-attempt-under-a-usd-ceiling",
    run: async () => {
      // Ceiling 0.50 USD; each call's conservative bound is 0.20 USD.
      const r = await rig(withLimit(LOOSE, "cost_usd", usd("50", 2)));
      const call = (attempt: string) =>
        r.guard.beforeModelCall({
          attempt,
          purpose: "main",
          request: estimate(100),
          output: 50,
          tariff: TARIFF,
        });
      const [a, b] = [await call("s-1"), await call("s-2")];
      const both = await r.guard.view();
      const third = await verdict(call("s-3"));
      await r.guard.afterResponse("s-1", usageOf(60, 20));
      const reconciled = await r.guard.view();
      const fourth = await verdict(call("s-4"));
      await r.guard.afterResponse("s-2", usageOf(100, 50));
      await r.guard.afterResponse("s-4", usageOf(100, 50));
      const end = await r.guard.view();
      return [
        {
          name: "two simultaneous attempts are both in the in-flight exposure",
          holds:
            a.verdict === "admit" &&
            b.verdict === "admit" &&
            both.inFlight.model_calls === 2 &&
            (both.inFlight.cost_usd as { coefficient: string; scale: number }).coefficient ===
              "400",
        },
        {
          name: "a call that fits alone but not beside the in-flight bound is refused before the call",
          holds:
            typeof third === "object" &&
            third.kind === "budget_exhausted" &&
            third.dimension === "cost_usd",
        },
        {
          name: "the response reconciles: its actuals are charged and the rest of its bound released",
          holds:
            reconciled.consumed.cost_usd !== undefined &&
            (reconciled.consumed.cost_usd as { coefficient: string }).coefficient === "100" &&
            fourth === "admit",
        },
        {
          name: "the observed overshoot stays within the documented maximum",
          holds:
            end.overshoot.coefficient === "0" &&
            residualExposure([
              { attempt: "x", unreserved: usd("1", 2) },
              { attempt: "x", unreserved: usd("1", 2) },
            ]).ok &&
            code(residualExposure([{ attempt: "y", unreserved: "unbounded" }])) ===
              "exposure_unbounded",
        },
      ];
    },
  },
  {
    id: "fences-leases-and-settles-each-attempt-once",
    run: async () => {
      const r = await rig();
      const log = createMemoryLeaseLog();
      const broker = createLeaseBroker({ generation: 1 }, { log, clock: r.clock });
      const granted = await broker.grant(
        r.meter,
        {
          lease: "lease-1",
          account: ACCOUNT,
          run: RUN,
          route: "route-1",
          vector: { input_tokens: "1000" },
          expiresAt: 60_000,
          maxInFlight: 2,
          expectedRevision: 0,
        },
        op("lease"),
      );
      const reserved = broker.reserve("lease-1", "att-1", { input_tokens: "400" });
      const tooBig = broker.reserve("lease-1", "att-2", { input_tokens: "700" });
      broker.reserve("lease-1", "att-3", { input_tokens: "300" });
      const partial = broker.settle("lease-1", "att-1", { input_tokens: "150" });
      broker.hold("lease-1", "att-3");
      const closed = broker.close("lease-1");
      const restarted = createLeaseBroker(
        { generation: 2 },
        { log: createMemoryLeaseLog(log.entries()) },
      );
      const successor = createLeaseBroker({ generation: 2 }, { log });
      successor.fence(2);
      const staleAfterFence = broker.reserve("lease-1", "att-4", { input_tokens: "1" });
      const funded = await r.meter.view(ACCOUNT);
      return [
        {
          name: "a grant is account-backed: its vector is reserved on the account first",
          holds: granted.ok && "reserved" in funded && funded.reserved.input_tokens === "1000",
        },
        {
          name: "an attempt beyond the lease's remaining bound is refused before forwarding",
          holds: reserved.ok && code(tooBig) === "lease_exhausted",
        },
        {
          name: "a partial settlement releases the proven-unused rest; a held attempt stays held at close",
          holds:
            partial.ok &&
            partial.value.available.input_tokens === "550" &&
            closed.ok &&
            closed.value.held.input_tokens === "300" &&
            closed.value.released.input_tokens === "550",
        },
        {
          name: "a restarted broker reconstructs the lease from its log",
          holds:
            restarted.view("lease-1")?.attempts["att-1"]?.state === "settled" &&
            restarted.view("lease-1")?.closed === true,
        },
        {
          name: "after the fence rises, the older generation is refused",
          holds:
            code(staleAfterFence) === "generation_stale" &&
            thrown(() =>
              createLeaseBroker({ generation: 1 }, { log: createMemoryLeaseLog(log.entries()) }),
            ) === "generation_stale",
        },
      ];
    },
  },
  {
    // HOST-04u's branches at the fixture layer (AC10): a disclosure prepared while revoked and one while erased.
    id: "reserves-before-disclosure-and-orders-the-handoff-barrier",
    run: async () => {
      const r = await rig();
      const gate = () =>
        createDisclosureGate(
          { account: ACCOUNT, run: RUN, captureBytes: 4096, recipients: 2 },
          { meter: r.meter },
        );
      const g1 = gate();
      const unreserved = g1.prepare("d-1");
      const budget = { resource: { model_calls: "1" }, captureBytes: 1024, recipients: 1 };
      const rev = async () => ((await r.meter.view(ACCOUNT)) as { revision: number }).revision;
      await g1.reserve("d-1", budget, await rev(), op("d1"));
      const sent: string[] = [];
      const revoked = g1.revoke();
      const blocked = await g1.handoff("d-1", () => sent.push("d-1"));
      const g2 = gate();
      await g2.reserve("d-2", budget, await rev(), op("d2"));
      const erased = g2.erase();
      const blockedErase = await g2.handoff("d-2", () => sent.push("d-2"));
      const g3 = gate();
      await g3.reserve("d-3", budget, await rev(), op("d3"));
      const done = await g3.handoff("d-3", () => sent.push("d-3"));
      const late = await g3.revoke();
      await Promise.all([revoked, erased]);
      return [
        {
          name: "a disclosure without a prior reservation is refused",
          holds:
            code(unreserved) === "disclosure_unreserved" &&
            code(await g1.handoff("d-x", () => 0)) === "disclosure_unreserved",
        },
        {
          name: "a revoke ordered at the barrier before the handoff stops it",
          holds: blocked.ok && blocked.value.kind === "cancelled" && blocked.value.by === "revoke",
        },
        {
          name: "an erase ordered at the barrier before the handoff stops it",
          holds:
            blockedErase.ok &&
            blockedErase.value.kind === "cancelled" &&
            blockedErase.value.by === "erase",
        },
        {
          name: "a revoke ordered after a handoff cannot recall it and is recorded as after",
          holds:
            done.ok &&
            done.value.kind === "handed_off" &&
            late.after.includes("d-3") &&
            sent.join() === "d-3",
        },
      ];
    },
  },
  {
    id: "stops-the-hand-rolled-loop-at-each-ceiling-through-its-typed-exit",
    run: async () => {
      const methods = [
        "admit",
        "beforeModelCall",
        "afterResponse",
        "onToolOutcome",
        "onSpawn",
        "onChildUsage",
        "tick",
      ];
      const exitOn = async (name: string, value: unknown) => {
        const r = await rig(withLimit(LOOSE, name, value));
        const exit = await runHandLoop(r.guard, {
          turns: steps(3),
          request: () => estimate(100),
          output: 50,
          tariff: TARIFF,
          clock: r.clock,
        });
        return exit.kind === "stopped" && exit.outcome.kind === "budget_exhausted"
          ? exit.outcome.dimension
          : exit.kind;
      };
      const r = await rig();
      return [
        {
          name: "the guard exposes the seven methods",
          holds: methods.every(
            (m) => typeof (r.guard as unknown as Record<string, unknown>)[m] === "function",
          ),
        },
        {
          name: "a token ceiling stops it",
          holds: (await exitOn("total_tokens", 400)) === "total_tokens",
        },
        {
          name: "a cost ceiling stops it",
          holds: (await exitOn("cost_usd", usd("50", 2))) === "cost_usd",
        },
        {
          name: "a wall-clock ceiling stops it",
          holds: (await exitOn("turn_wall_ms", 2500)) === "turn_wall_ms",
        },
        {
          name: "under the loose policy it completes",
          holds:
            (
              await runHandLoop(r.guard, {
                turns: steps(3),
                request: () => estimate(100),
                output: 50,
                tariff: TARIFF,
                clock: r.clock,
              })
            ).kind === "completed",
        },
      ];
    },
  },
  {
    id: "records-provenance-channel-and-accumulation-per-call",
    run: async () => {
      const r = await rig();
      const run = (attempt: string, usage: ReturnType<typeof usageOf> | undefined) =>
        r.guard
          .beforeModelCall({
            attempt,
            purpose: "main",
            request: estimate(100),
            output: 50,
            tariff: TARIFF,
          })
          .then(() => r.guard.afterResponse(attempt, usage));
      await run("c-1", usageOf(100, 40, "cumulative", "participant", "turn-1"));
      await run("c-2", usageOf(250, 90, "cumulative", "participant", "turn-1"));
      await run("c-3", undefined);
      const [a, b, c] = (await records(r.ledger)) as {
        channel: string;
        accumulation: string;
        charged: { input_tokens: number; output_tokens: number; cost_usd: unknown };
        basis: { input_tokens: string; cost_usd: string };
      }[];
      return [
        {
          name: "each record carries its channel, accumulation and per-field basis",
          holds:
            a?.channel === "participant" &&
            a.accumulation === "cumulative" &&
            a.basis.input_tokens === "reported" &&
            a.basis.cost_usd === "priced",
        },
        {
          name: "a cumulative report is differenced against the last one of its scope",
          holds: b?.charged.input_tokens === 150 && b.charged.output_tokens === 50,
        },
        {
          name: "an unreported call's tokens are charged at its reserved bound as estimated, and its cost is unpriced, never zero",
          holds:
            c?.charged.input_tokens === 100 &&
            c.charged.output_tokens === 50 &&
            c.basis.input_tokens === "estimated" &&
            c.basis.cost_usd === "unpriced" &&
            c.charged.cost_usd === "unpriced",
        },
      ];
    },
  },
  {
    // REQ-POS-1003's Amendment 1 binding at the fixture layer (AC10): the unpriced-model seed (the admission branch) and HOST-10r (usage with unavailable provenance mid-run).
    id: "refuses-unpriced-spend-under-a-budget",
    run: async () => {
      const r = await rig(DEFAULT_EXECUTION_ENVELOPE);
      const first = await verdict(
        r.guard.beforeModelCall({
          attempt: "u-1",
          purpose: "main",
          request: estimate(100),
          output: 50,
        }),
      );
      const mid = await rig(DEFAULT_EXECUTION_ENVELOPE);
      await mid.guard.beforeModelCall({
        attempt: "u-3",
        purpose: "main",
        request: estimate(100),
        output: 50,
        tariff: TARIFF,
      });
      const host10r = await verdict(mid.guard.afterResponse("u-3", undefined));
      const [hop] = (await records(mid.ledger)) as {
        charged: { cost_usd: unknown; total_tokens: number };
      }[];
      const free = await rig(withLimit(LOOSE, "cost_usd", "not-enforced"));
      const unbudgeted = await verdict(
        free.guard.beforeModelCall({
          attempt: "u-2",
          purpose: "main",
          request: estimate(100),
          output: 50,
        }),
      );
      await free.guard.afterResponse("u-2", usageOf(10, 5));
      const [rec] = (await records(free.ledger)) as { charged: { cost_usd: unknown } }[];
      return [
        {
          name: "an unpriced model under a cost ceiling is refused budget_unpriced",
          holds:
            typeof first === "object" &&
            first.kind === "refused" &&
            first.reason === "budget_unpriced",
        },
        {
          name: "a response with unavailable usage under a cost ceiling fails the run budget_unpriced, its spend recorded unpriced, never zero",
          holds:
            typeof host10r === "object" &&
            host10r.kind === "failed" &&
            host10r.reason === "budget_unpriced" &&
            hop?.charged.cost_usd === "unpriced" &&
            hop.charged.total_tokens === 150,
        },
        {
          name: "with no cost ceiling, unpriced spend proceeds and is recorded unpriced, never zero",
          holds:
            unbudgeted === "admit" &&
            rec?.charged.cost_usd === "unpriced" &&
            (await free.guard.view()).unpriced,
        },
      ];
    },
  },
  {
    id: "folds-its-counters-from-the-ledger-through-the-reader",
    run: async () => {
      const r = await rig();
      await runHandLoop(r.guard, {
        turns: steps(3),
        request: () => estimate(100),
        output: 50,
        tariff: TARIFF,
        clock: r.clock,
      });
      const [before, after] = [await r.guard.view(), await r.reopen().view()];
      return [
        {
          name: "a fresh guard over the same run has the same consumption and counters",
          holds:
            JSON.stringify([after.consumed, after.counters]) ===
              JSON.stringify([before.consumed, before.counters]) &&
            before.consumed.model_calls === 3 &&
            before.consumed.tool_calls === 2,
        },
        {
          name: "the meter was accounted and settled: nothing stays reserved once no attempt is in flight",
          holds: ((f) =>
            "reserved" in f &&
            Object.keys(f.reserved).length === 0 &&
            f.committed.model_calls === "3")(await r.meter.view(ACCOUNT)),
        },
      ];
    },
  },
  {
    id: "resolves-the-execution-envelope-from-its-profile",
    run: async () => {
      const set = { budget: { steps: 10 }, guards: { maxParallelCalls: 2 } };
      const resolved = resolveExecutionEnvelope("default@1", set);
      return [
        {
          name: "the default profile resolves to default@1's values",
          holds:
            JSON.stringify(resolveExecutionEnvelope("default@1")) ===
            JSON.stringify(DEFAULT_EXECUTION_ENVELOPE),
        },
        {
          name: "an override replaces only the fields it names",
          holds:
            resolved.budget.steps === 10 &&
            resolved.budget.model_calls === 150 &&
            resolved.guards.maxParallelCalls === 2 &&
            resolved.guards.maxConsecutiveMalformed === 3 &&
            resolved.profile === "default@1",
        },
        {
          name: "an unknown profile and a malformed override are typed refusals",
          holds:
            thrown(() => resolveExecutionEnvelope("nope@1")) === "profile_unknown" &&
            thrown(() => resolveExecutionEnvelope("default@1", { budget: { steps: -1 } })) ===
              "override_invalid",
        },
      ];
    },
  },
  {
    id: "refuses-each-capability-an-adopter-lacks",
    run: async () => {
      const r = await rig();
      const make = (deps: Record<string, unknown>, policy = DEFAULT_EXECUTION_ENVELOPE) =>
        thrown(() =>
          createExecutionGuard(
            { policy, run: RUN, account: ACCOUNT, principal: "p" },
            deps as never,
          ),
        );
      const seams = { meter: r.meter, sink: r.ledger.sink(RUN), reader: r.ledger };
      const hosted = await verdict(
        r.guard.beforeModelCall({
          attempt: "h-1",
          purpose: "main",
          request: estimate(10),
          output: 10,
          tariff: TARIFF,
          supported: ["model_calls"],
        }),
      );
      return [
        {
          name: "a guard without a meter, a sink or a reader is refused seam_missing",
          holds: ["meter", "sink", "reader"].every(
            (s) =>
              make(Object.fromEntries(Object.entries(seams).filter(([k]) => k !== s))) ===
              "seam_missing",
          ),
        },
        {
          name: "an execution envelope with a C0-required limit not enforced, or a C1 limit, is refused",
          holds:
            make(seams, withLimit(DEFAULT_EXECUTION_ENVELOPE, "steps", "not-enforced")) ===
              "limit_not_finite" &&
            make(seams, withLimit(DEFAULT_EXECUTION_ENVELOPE, "ledger_events", 10)) ===
              "limit_unsupported",
        },
        {
          name: "a route that cannot enforce a required dimension before dispatch is refused",
          holds:
            typeof hosted === "object" &&
            hosted.kind === "refused" &&
            hosted.reason === "unsupported_requirement",
        },
        {
          name: "a meter over a journal without atomic transfer refuses a carve transfer",
          holds: (await r.meter.transfer({} as never, op("t"))).kind === "refused",
        },
      ];
    },
  },
  // T77a's three kinds (REQ-KRN-134 to -136; ADR-257), one case each.
  {
    id: "records-a-warning-once-at-the-warn-fraction",
    run: async () => {
      const r = await rig(withLimit(LOOSE, "steps", 10));
      const verdicts: string[] = [];
      for (let i = 1; i <= 8; i += 1) {
        verdicts.push(await verdict(r.guard.admit({ kind: "step" })).then(String));
      }
      const [w] = (await stream(r.ledger)).map((e) => [e.kind, e.payload] as const);
      await r.reopen().admit({ kind: "step" });
      return [
        {
          name: "a charge reaching 0.8 of a ceiling records one warning with its figures, and the step is admitted",
          holds:
            verdicts.every((v) => v === "admit") &&
            w?.[0] === "budget.limit.warned" &&
            same(named(w[1]), {
              dimension: "steps",
              ceiling: 10,
              consumed: 8,
              remaining: 2,
              fraction: { coefficient: "8", scale: 1 },
            }),
        },
        {
          name: "a guard rebuilt over the run warns the dimension no second time",
          holds: (await stream(r.ledger)).length === 1,
        },
      ];
    },
  },
  {
    id: "records-a-guard-trip-before-its-stop",
    run: async () => {
      const r = await rig(withLimit(LOOSE, "maxConsecutiveToolErrors", 2));
      const error = {
        kind: "tool_error",
        tool: "exec",
        errorClass: "execution_failed",
        message: {},
      };
      await r.guard.onToolOutcome(error as unknown as CallOutcome);
      const stop = await r.guard.onToolOutcome(error as unknown as CallOutcome);
      const trips = await stream(r.ledger);
      const again = await r.reopen().admit({ kind: "step" });
      return [
        {
          name: "the trip is recorded with its guard, counter, reason, stop and profile, and the stop is T43's",
          holds:
            trips.length === 1 &&
            trips[0]?.kind === "budget.guard.tripped" &&
            same(named(trips[0].payload), {
              guard: "maxConsecutiveToolErrors",
              counter: 2,
              reason: "tool_error_limit",
              admission: stop,
              policy: LOOSE.profile,
            }) &&
            same(stop, {
              verdict: "stop",
              outcome: {
                kind: "failed",
                reason: "tool_error_limit",
                cause: "subject",
                guard: "maxConsecutiveToolErrors",
              },
            }),
        },
        {
          name: "a guard rebuilt after the trip returns the same stop and records nothing",
          holds: same(again, stop) && (await stream(r.ledger)).length === 1,
        },
      ];
    },
  },
  {
    id: "releases-an-unconsumed-reservation-on-resume-at-its-bound",
    run: async () => {
      const r = await rig();
      const call = (attempt: string) => ({
        attempt,
        purpose: "main" as const,
        request: estimate(100),
        output: 50,
        tariff: TARIFF,
      });
      await r.guard.beforeModelCall(call("k-1"));
      const resumed = r.reopen();
      const early = await verdict(resumed.beforeModelCall(call("k-2")));
      const reconciled = await verdict(resumed.reconcile());
      const [released] = await stream(r.ledger);
      const f = (await r.meter.view(ACCOUNT)) as { reserved: object; committed: object };
      return [
        {
          name: "a resumed guard refuses a model call before it reconciles",
          holds: typeof early === "object" && early.reason === "invariant_violated",
        },
        {
          name: "the reservation is charged its bound, estimated and priced, with one release",
          holds:
            reconciled === "admit" &&
            released?.kind === "budget.reservation.released" &&
            same(released.payload.charged, {
              model_calls: 1,
              input_tokens: 100,
              output_tokens: 50,
              total_tokens: 150,
              cost_usd: usd("200000000", 9),
            }) &&
            same(released.payload.basis, {
              input_tokens: "estimated",
              output_tokens: "estimated",
              cost_usd: "priced",
            }),
        },
        {
          name: "the meter commits the bound and frees none of it",
          holds:
            same(f.reserved, {}) &&
            same(f.committed, {
              model_calls: "1",
              input_tokens: "100",
              output_tokens: "50",
              total_tokens: "150",
              "money:USD": "200000000",
            }),
        },
        {
          name: "a second rebuild reconciles nothing",
          holds:
            (await verdict(r.reopen().reconcile())) === "admit" &&
            (await stream(r.ledger)).length === 1,
        },
      ];
    },
  },
];
