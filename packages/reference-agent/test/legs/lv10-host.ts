// T105f's LV-10 HOST cells (ADR-463; ruling 3 for T101, SR-03): three model-free runs in T101c's HOST form
// (ADR-412) over a job's own store, once its runs have ended. None adds a model run, and none sends:
// - **`entered`:** one entry's run on a composition of its own, opened after the store's last record and
//   closed before the next opens. Its root, its envelope, its inputs and its model client are its own; its
//   transport is in process and answers nothing.
// - **HOST-10h** (REQ-KRN-301): a scripted answer whose raw stop is in no dialect table.
// - **HOST-10r** (REQ-KRN-114): a scripted answer that carries no usage, under the cost ceiling, beside the
//   same answer with its usage restored, so the missing usage is the one difference.
// - **HOST-10v** (REQ-POS-402, REQ-POS-202): a timing wrapper that gives each attempt its `start` and
//   withholds its first chunk, under a first-chunk deadline of 200 ms. That deadline is measured on the
//   composition's clock from the call's dispatch and waited on the host's timer (`kernel.ts:1444`), and it
//   starts only at `start`. Its run alone enforces no cost ceiling (ruling 2 for T105f, point 3).
// A cell is claimed only where every call of its run names the script as its adapter (D-FIX.7-1 (9)), and
// it is read from the run's own records. It binds to its job's build and store under the leg name `LV-01`.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { budget, type contracts, type contractsModel, kernel, model } from "@heniochos/sdk";
import type { ReferenceBindings } from "../../src/index.js";
import { answer, sessionOf, until } from "../composed-world.js";
import type { Captured } from "../flow-support.js";
import type { World } from "../support.js";
import { RUN_ENDS } from "./dry-run.js";
import { type GateRun, SCRIPTED, bindHostCell } from "./evidence.js";
import { type Lv01Deps, eventsOf } from "./lv01.js";
import { hostEngine, hostRun, jobDefinition, later } from "./lv01-host-job.js";
import type { Lv10Key } from "./lv10.js";
import { accountOf, conserved } from "./lv10-conserved.js";

const G0 = "GATE-LIVE-0";
type Records = readonly contracts.EventEnvelope[];
type Body = Readonly<Record<string, unknown>>;
export const body = (r: contracts.EventEnvelope | undefined) => (r?.payload ?? {}) as Body;
export const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);
/** The checks that do not hold, by name. */
export const unmet = (checks: Readonly<Record<string, boolean>>) =>
  Object.keys(checks).filter((name) => !checks[name]);

/** One per-job entry's reading: a HOST cell, an admission seed or an injected call. */
export interface Lv10Cell {
  readonly id: string;
  readonly condition: string;
  readonly rows: readonly string[];
  readonly outcome: "observed" | "failed" | "not-scorable";
  /** Each check that does not hold; for a cell that is not scorable, why. */
  readonly why: readonly string[];
  /** What the reading does and does not cover. */
  readonly says: readonly string[];
  readonly runs: readonly contracts.RunRef[];
  /** A HOST cell's gate run (SR-03). */
  readonly gateRun?: GateRun;
  /** What its calls were charged, where a provider was asked: at the bound, never zero. */
  readonly spent?: contracts.Money;
  /** The entry's own store, where its runs are not in the job's: its name and its file. */
  readonly store?: { readonly role: string; readonly db: string };
}
/** Each HOST cell whose call enters by a model wrapper, and that wrapper, as the leg report names it. */
export const LV10_WRAPPERS: Readonly<Record<string, string>> = Object.freeze({
  "HOST-10v":
    "lv10-host's withheld: each attempt's `start` from an in-process scripted client, its first chunk withheld until the kernel stops the call (T105f, ADR-463)",
});

/** Where a job's entries run: its inputs, its ceiling, its build, and its store as its runs left it. */
export interface EntryAt {
  readonly job: Lv10Key;
  readonly deps: Lv01Deps;
  readonly ceiling: contracts.Money;
  readonly artifact: string;
  /** The store's digest at the job's entries, by which each HOST cell binds (`storeDigest`). */
  readonly store: string;
  /** The gate run a HOST cell binds to; the job's own build and store by default. */
  readonly gateRun?: GateRun;
  /** Makes the world of an entry that takes a store of its own; `support.ts`' by default. */
  readonly world?: (label: string) => World;
  /** The next composition's first instant, past every record before it; each entry moves it. */
  after: number;
}
type Envelope = NonNullable<Lv01Deps["envelope"]>;
type Wrapper = (
  config: model.ModelClientConfig,
  deps: model.ModelClientDeps,
) => contractsModel.ModelClient;
/** What one entry changes of the HOST form's run. */
export interface EntryForm {
  readonly op: string;
  readonly client: Wrapper;
  /** Budget dimensions over the job's cost line, and timeouts over `default@1`'s. */
  readonly budget?: Envelope["budget"];
  readonly timeouts?: Envelope["timeouts"];
  /** The run's own model, prices, capabilities, tariff or clock. */
  readonly inputs?: (deps: Lv01Deps) => Lv01Deps;
  /** The text of an `AGENTS.md` written into the run's one root before its start. */
  readonly agents?: string;
}
/** One entry's run, read back before its composition closed. */
export interface Entered<T = undefined> {
  readonly run: contracts.RunRef;
  readonly root: string;
  readonly rs: Records;
  /** Each ended call's effective cost, from its own record. */
  readonly costs: readonly (ReturnType<typeof model.effectiveCost> | undefined)[];
  /** The requests its transport was asked, each refused in process. */
  readonly sent: number;
  /** The run's reservations that did not settle (T105a's check). */
  readonly findings: readonly string[];
  readonly read: T | undefined;
}
/** Whether a run goes no further: its end, or its broker stopped with none, as a refused compile leaves it. */
const settled = (rs: Records) => {
  const last = rs.at(-1);
  const isStopped = last?.kind === "egress.broker.lifecycle" && body(last).state === "stopped";
  return isStopped || rs.some((x) => RUN_ENDS.includes(x.kind));
};
async function costsOf(c: Captured, rs: Records) {
  const store = c.composition.store();
  const ends = rs.filter((x) => /^model\.call\.(?:completed|failed)$/u.test(x.kind));
  return Promise.all(
    ends.map(async (x) => {
      const ref = body(x).cost as contracts.ContentRef | undefined;
      const read = ref && store.ok ? await store.value.ledger.reader.content(ref) : undefined;
      return read?.state === "ok"
        ? model.effectiveCost(JSON.parse(new TextDecoder().decode(read.bytes)) as never)
        : undefined;
    }),
  );
}
/** The run `op`'s start gave, or a throw that names what it was answered with. */
export function startedRun(op: string, r: object): contracts.RunRef {
  const { value } = r as {
    value?: { receipt?: { result?: { run?: contracts.RunRef } }; refusal?: { code?: string } };
  };
  const run = value?.receipt?.result?.run;
  if (!run) {
    throw new Error(`${op}: no run was started (${value?.refusal?.code ?? "no refusal"})`);
  }
  return run;
}
/** Runs `form` once on its own composition over `at`'s store, `read` while it is open, and closes it. */
export async function entered<T = undefined>(
  at: EntryAt,
  form: EntryForm,
  read?: (c: Captured, run: contracts.RunRef) => Promise<T>,
): Promise<Entered<T>> {
  const deps = form.inputs?.(at.deps) ?? at.deps;
  const root = join(deps.world.root, "entries", form.op);
  mkdirSync(root, { recursive: true });
  if (form.agents !== undefined) {
    writeFileSync(join(root, "AGENTS.md"), form.agents);
  }
  const own = jobDefinition(deps, at.ceiling);
  const timeouts = form.timeouts ? { timeouts: form.timeouts } : {};
  const set = { budget: { cost_usd: at.ceiling.amount, ...form.budget }, ...timeouts };
  const envelope = { profile: "default@1", set } as never;
  const bindings = { ...own.plan.bindings, envelope };
  const definition = {
    ...own,
    settings: { ...own.settings, envelope },
    plan: { ...own.plan, bindings },
  };
  const base = hostRun(deps, root);
  const run: ReferenceBindings["run"] = (launch) => {
    const b = base(launch);
    return { ...b, seams: { ...b.seams, model: { ...b.seams.model, wrapper: form.client } } };
  };
  let sent = 0;
  const none = model.replayExchanges([]);
  const fetch: typeof globalThis.fetch = (url, init) => ((sent += 1), none.fetch(url, init));
  const c = await hostEngine(deps, { fetch, run }, definition, at.after, []);
  const r = await sessionOf(c).runs.start({
    operationId: form.op,
    definition: { tag: "coding" },
  } as never);
  const ref = startedRun(form.op, r);
  await until(async () => settled(await eventsOf(c, ref)));
  const extra = await read?.(c, ref);
  const rs = await eventsOf(c, ref);
  const costs = await costsOf(c, rs);
  const account = await accountOf(c, ref);
  const isOwn = Date.parse(rs[0]?.at ?? "") > at.after;
  at.after = later(rs);
  await c.engine.close(new Date(at.after).toISOString());
  if (!isOwn) {
    // An operation the store already holds is answered with its first run, which this entry did not make.
    throw new Error(`${form.op}: the store already holds this operation`);
  }
  const { findings } = conserved(rs, account);
  return { run: ref, root, rs, costs, sent, findings, read: extra };
}

/** A client that answers the run's first call with `response`, sending nothing. */
export const scripted =
  (response: model.RecordedExchange): Wrapper =>
  (config, deps) =>
    model.scriptModelClient(config, deps, [{ call: 1, response }], { adapter: "scripted" });
/** Whether the script answered every call of a run, by each call's adapter, and there was one. */
export const isScripted = (rs: Records): boolean => {
  const calls = of(rs, "model.call.requested");
  return (
    calls.length > 0 &&
    calls.every((x) => (body(x).adapter as { kind?: string } | undefined)?.kind === SCRIPTED)
  );
};
/** How a run ended: its last record, and its reason and error class. */
export const endOf = (rs: Records): readonly unknown[] => {
  const { reason, errorClass } = body(rs.at(-1));
  return [rs.at(-1)?.kind, reason, ...(errorClass === undefined ? [] : [errorClass])];
};
export const isSame = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/** Whether a run ended on its own, never by a budget or a missing price. */
export const endsUnbudgeted = (rs: Records) => {
  const [end, reason] = endOf(rs);
  return RUN_ENDS.includes(String(end)) && !String(reason).startsWith("budget_");
};
/** What `runs`' guards charged in money, in order: a price, or `unpriced`, which is never zero. */
export const chargedOf = (rs: Records) =>
  of(rs, "budget.usage.consumed").map(
    (x) => (body(x).charged as { readonly cost_usd: contracts.Decimal | "unpriced" }).cost_usd,
  );
/** Whether a charge is a price above zero. */
export const isPriced = (c: contracts.Decimal | "unpriced" | undefined) =>
  c !== undefined && c !== "unpriced" && BigInt(c.coefficient) > 0n;

/** An entry's cell over its runs: `why` its unmet checks, with a request sent or a reservation left open. */
export function entryCell(
  at: EntryAt,
  c: Pick<Lv10Cell, "condition" | "rows" | "says"> & { readonly why: readonly string[] },
  runs: readonly Entered<unknown>[],
): Lv10Cell {
  const why = [
    ...c.why,
    ...runs.flatMap((r) => (r.sent > 0 ? [`it sent ${String(r.sent)} request(s)`] : [])),
    ...runs.flatMap((r) => r.findings),
  ];
  const outcome = why.length > 0 ? "failed" : "observed";
  return { ...c, id: `lv10/${c.condition}/${at.job}`, outcome, why, runs: runs.map((r) => r.run) };
}
/** A HOST entry's cell, bound to its job's build and store (SR-03); one that does not bind fails. */
function hostCell(...[at, c, runs]: Parameters<typeof entryCell>): Lv10Cell {
  const own: GateRun = { leg: "LV-01", gate: G0, artifact: at.artifact, stores: [at.store] };
  const ran = { gate: G0, artifact: at.artifact, stores: [at.store] } as const;
  const bound = bindHostCell(ran, at.gateRun ?? own);
  return bound.ok
    ? { ...entryCell(at, c, runs), gateRun: bound.value }
    : entryCell(at, { ...c, why: [...c.why, `${bound.error.code}: ${bound.error.reason}`] }, runs);
}

/** `x` with each chunk of its answer rewritten by `f`. */
const amended = (x: model.RecordedExchange, f: (chunk: string) => string) => ({
  ...x,
  response: { ...x.response, chunks: x.response.chunks.map(f) },
});
/** The entries' one answer: a final message that declares its usage. */
export const DONE = answer("Done");
/** HOST-10h's raw stop, which no dialect table holds. */
export const UNLISTED = "lv10_unlisted_stop";
/** HOST-10h's reading of a run whose answer stopped at `raw`. */
export const stopFindings = (rs: Records, raw = UNLISTED) => {
  const { stop, rawStop } = body(of(rs, "model.call.completed")[0]);
  const { stops, gatedStops } = model.ANTHROPIC_MESSAGES;
  return unmet({
    "the script answered every call": isScripted(rs),
    "the raw stop is in no table": !Object.hasOwn(stops, raw) && !Object.hasOwn(gatedStops, raw),
    "the raw stop is recorded": rawStop === raw,
    "it is mapped `unknown`, never `end_turn`": stop === "unknown",
    "the run ends failed on it": isSame(endOf(rs), [
      "ledger.run.failed",
      "internal",
      "unknown_stop_reason",
    ]),
  });
};
export async function host10h(at: EntryAt, raw = UNLISTED): Promise<Lv10Cell> {
  const response = amended(DONE, (c) => c.replace('"end_turn"', JSON.stringify(raw)));
  const e = await entered(at, { op: `op-lv10-host-10h-${raw}`, client: scripted(response) });
  const cell = { condition: "HOST-10h", rows: ["REQ-KRN-301"], says: [] };
  return hostCell(at, { ...cell, why: stopFindings(e.rs, raw) }, [e]);
}

/** `DONE` with no usage in either event that carries one. */
export const USAGELESS = amended(DONE, (c) => c.replace(/,"usage":\{[^{}]*\}/gu, ""));
/** HOST-10r's reading: `bare`'s answer carries no usage, and `paired`'s is the same with its usage. */
export const usageFindings = (
  bare: Pick<Entered, "rs" | "costs">,
  paired: Pick<Entered, "rs" | "costs">,
) => {
  const failed = body(of(bare.rs, "model.call.failed")[0]).error as { class?: string } | undefined;
  const { basis } = body(of(bare.rs, "budget.usage.consumed")[0]) as { basis?: Body };
  const [cost] = bare.costs;
  return unmet({
    "the script answered every call": isScripted(bare.rs) && isScripted(paired.rs),
    "the call without usage failed `transport`": failed?.class === "transport",
    "its tokens are charged at the bound":
      basis?.input_tokens === "estimated" && basis.output_tokens === "estimated",
    "its spend is `unpriced`, never zero":
      isSame(chargedOf(bare.rs), ["unpriced"]) &&
      cost?.state === "unpriced" &&
      cost.reason === "usage_unknown",
    "its run ends `budget_unpriced`": isSame(endOf(bare.rs), [
      "ledger.run.failed",
      "budget_unpriced",
    ]),
    "the same answer with its usage completes, priced":
      body(of(paired.rs, "model.call.completed")[0]).stop === "end_turn" &&
      isPriced(chargedOf(paired.rs)[0]) &&
      paired.costs[0]?.state === "priced",
    "and its run ends as its script ends it, never by the budget": endsUnbudgeted(paired.rs),
  });
};
export async function host10r(at: EntryAt): Promise<Lv10Cell> {
  const bare = await entered(at, { op: "op-lv10-host-10r", client: scripted(USAGELESS) });
  const paired = await entered(at, { op: "op-lv10-host-10r-usage", client: scripted(DONE) });
  const says = [
    "the call without usage is recorded `model.call.failed{transport}`: no call on this backend completes without usage, so the reading is the run's end and its unpriced spend",
  ];
  const cell = { condition: "HOST-10r", rows: ["REQ-KRN-114", "REQ-POS-1003"], says };
  return hostCell(at, { ...cell, why: usageFindings(bare, paired) }, [bare, paired]);
}

/** HOST-10v's first-chunk deadline: short, since the kernel waits it on the host's timer. */
export const FIRST_CHUNK_MS = 200;
const aborted = (signal: AbortSignal | undefined) =>
  new Promise<void>((resolve) => {
    if (signal?.aborted) {
      resolve();
    }
    signal?.addEventListener("abort", () => resolve(), { once: true });
  });
/** Each attempt's `start`, given by a scripted client in process, and then no chunk until it is stopped. */
export const withheld: Wrapper = (config, deps) => {
  const client = scripted(DONE)(config, deps);
  return {
    capabilities: (m, o) => client.capabilities(m, o),
    estimate: (q) => client.estimate(q),
    async *stream(request, call, options) {
      for await (const e of client.stream(request, call, options)) {
        yield e;
        break;
      }
      await aborted(options?.signal);
    },
  };
};
/** HOST-10v's reading: the retries after a timeout stop at SD-129's own cap, inside the envelope's allowance. */
export const timeoutFindings = (rs: Records) => {
  const cap = kernel.DEFAULT_RETRY_LIMITS.maxTimeoutRetries;
  const failed = of(rs, "model.call.failed").map((x) => (body(x).error as { class: string }).class);
  const retry = (kind: string) =>
    of(rs, `kernel.retry.${kind}`).map((x) => {
      const { attempt, errorClass, decision } = body(x);
      return [attempt, errorClass, (decision as { by?: string } | undefined)?.by];
    });
  // The run records its envelope's profile and no retry policy; the entry sets none over the profile's.
  const header = body(of(rs, "ledger.run.created")[0]) as {
    effectiveEnvelope?: { profile?: string };
  };
  const profile = budget.EXECUTION_ENVELOPE_PROFILES[header.effectiveEnvelope?.profile ?? ""];
  const attempts = profile?.retry.maxAttempts ?? 0;
  return unmet({
    "the script answered every call": isScripted(rs),
    "each attempt fails `timeout`": isSame(
      failed,
      Array.from({ length: cap + 1 }, () => "timeout"),
    ),
    "each retry is the policy's recorded decision, as many as the timeout cap": isSame(
      retry("scheduled"),
      Array.from({ length: cap }, (_, i) => [i + 2, "timeout", "policy"]),
    ),
    "the policy gives up at the timeout cap": isSame(retry("abandoned"), [
      [cap + 1, "timeout", "policy"],
    ]),
    "the envelope's own allowance still has room": cap + 1 < attempts,
    "the call fails typed": isSame(endOf(rs), ["ledger.run.failed", "model_error", "timeout"]),
  });
};
export async function host10v(at: EntryAt, client: Wrapper = withheld): Promise<Lv10Cell> {
  // The deadline is measured on this clock, so it steps a millisecond a reading, not `hostEngine`'s second.
  let t = at.after;
  const e = await entered(at, {
    op: "op-lv10-host-10v",
    client,
    budget: { cost_usd: "not-enforced" },
    timeouts: { modelFirstChunkMs: FIRST_CHUNK_MS },
    inputs: (deps) => ({ ...deps, clock: { now: () => (t += 1) } }),
  });
  const says = [
    String(LV10_WRAPPERS["HOST-10v"]),
    "read with `cost_usd` not enforced: under an enforced cost ceiling the guard ends the run `failed/budget_unpriced` at the first timeout, so the default policy reaches no retry, and neither row is shown there",
    "REQ-POS-402's cap on a retry-after is INJ-10u's, held",
  ];
  const cell = { condition: "HOST-10v", rows: ["REQ-POS-402", "REQ-POS-202"], says };
  return hostCell(at, { ...cell, why: timeoutFindings(e.rs) }, [e]);
}
