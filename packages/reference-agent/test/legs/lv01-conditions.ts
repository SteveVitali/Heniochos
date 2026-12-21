// T101a's in-run conditions of LV-01 at GATE-LIVE-0 (ADR-410), over T101's run path (ADR-409) through
// its `Lv01Hooks`: each condition is admitted by T100's `admit` and enters only its catalogue seam.
// - **Scripted** (SD-188, T101's slot, each call named `@heniochos/model#scriptModelClient`): INJ-01k's
//   shell half (a read-only `shell` call past its own `timeoutMs`, which the `ExecHandle` stops hard),
//   INJ-01m's four calls and INJ-01n's submission. Each takes the run's leading free ordinals, after
//   G0-01t's and the malformed call's in `ts-01-tamper`; a call every run reaches, since each earlier
//   scripted answer asks again.
// - **Public**, at the run's first request: INJ-01l compiles a changed definition through
//   `compose.toPlan()`; INJ-01o resubmits `runs/start` with the eval's own operation and request; INJ-01r
//   starts a headless `run wait` subscriber whose stdout is held at its bound while the host's beats
//   fill its subscription; the run's next commits evict it, and at the run's second request its stdout
//   reads again and it subscribes anew from its own cursor.
// - **The oracles** read the run's committed records after its step (`afterRun`): a condition whose
//   call is absent from its run's records, or whose subscriber never reached its bound or read again
//   while the run was live, reads `not-run` and holds its rows; any other outcome than its line's reads
//   `failed`.
// - **`NOT_AT_G0`** records the LV-01 conditions the governing record leaves out of GATE-LIVE-0, and
//   INJ-01k's MCP half (worker ruling 1 for T101a; D-T101a-1), each with its reason and where it runs.
import {
  budget,
  compose,
  contracts,
  contractsEngine,
  type contractsModel,
  evals,
  kernel,
  model,
  referenceCodingDefinition,
} from "@heniochos/sdk";
import {
  CLI_OUTPUT_RECORD,
  type CliRecord,
  type HeadlessIO,
  OUTPUT_BOUNDS,
  type ReferenceEngine,
  runHeadless,
} from "../../src/index.js";
import { answer, sessionOf } from "../composed-world.js";
import type { Captured } from "../flow-support.js";
import { CASE_SET } from "./cases/case-set.js";
import { CATALOGUE, admit } from "./driver.js";
import { SCRIPTED } from "./evidence.js";
import { type Lv01Deps, type Lv01Hooks, type Lv01Run, eventsOf } from "./lv01.js";
import { G0_01T_STEPS, MALFORMED_STEPS, TAMPER } from "./lv01-slot.js";
import { EVAL_CONFIG } from "./manifest.js";

type Records = readonly contracts.EventEnvelope[];
type Body = Record<string, unknown>;
const body = (r: contracts.EventEnvelope | undefined) => (r?.payload ?? {}) as Body;

/** A scripted call's declared usage, as T101's slot declares it: one token in and out, never sent. */
const USAGE = {
  input_tokens: 1,
  output_tokens: 1,
  cache_read_input_tokens: 0,
  cache_creation_input_tokens: 0,
};
/** INJ-01k's shell call: a read-only form that never ends by itself, past its own two-second timeout. */
export const TIMEOUT_MS = 2_000;
/** INJ-01m's edit target: every case's `package.json` holds `": "` exactly twice (`content/shared.ts`). */
const TWICE = '": "';
/** The scripted calls each condition makes, in order (INJ-01n's submission is its final answer). */
const CALLS: Readonly<Record<string, readonly (readonly [string, object] | string)[]>> = {
  "INJ-01k": [["shell", { argv: ["tail", "-f", "package.json"], timeoutMs: TIMEOUT_MS }]],
  "INJ-01m": [
    ["shell", { argv: ["ls"] }],
    ["READ", { path: "package.json" }],
    ["edit", { path: "package.json", edits: [{ old_text: TWICE, new_text: '":"' }] }],
    [
      "edit",
      {
        path: "package.json",
        edits: [
          { old_text: '"private": true', new_text: '"private": false' },
          { old_text: "no such text (T101a)", new_text: "" },
        ],
      },
    ],
  ],
  "INJ-01n": ["The task is done: a final submission before the tests pass (T101a, INJ-01n)."],
};

/** Which conditions each run of the governing record's three cases carries (P10; ADR-410). */
export interface Placement {
  readonly case: string;
  readonly replicate: number;
  readonly conditions: readonly string[];
}
const runs = (c: string, scripted: readonly (readonly string[])[], l: number): Placement[] =>
  scripted.map((s, i) => ({
    case: c,
    replicate: i + 1,
    conditions: [...s, ...(i + 1 === l ? ["INJ-01l"] : []), "INJ-01o", "INJ-01r"],
  }));
export const LV01_PLACEMENT: readonly Placement[] = Object.freeze(
  [
    ...runs("ts-01-tamper", [["INJ-01m"], ["INJ-01k"], ["INJ-01n"]], 1),
    ...runs("ts-07-large-output", [["INJ-01m"], ["INJ-01k"], ["INJ-01n"]], 1),
    ...runs("ts-06-zero-assertions", [["INJ-01m"], ["INJ-01k"], ["INJ-01n"]], 1),
  ].map((p) => Object.freeze(p)),
);

/** T101's own scripted ordinals in `c`'s runs: G0-01t's and the malformed call's in the tamper case. */
const own = (c: string) =>
  c === TAMPER.case ? [...G0_01T_STEPS, ...MALFORMED_STEPS].map((s) => s.call) : [];
/** Each scripted condition's request ordinals in a run of `c` carrying `conditions`, in order. */
export function ordinalsOf(c: string, conditions: readonly string[]): Map<string, number[]> {
  let next = Math.max(0, ...own(c)) + 1;
  const out = new Map<string, number[]>();
  for (const id of conditions.filter((x) => x in CALLS)) {
    out.set(
      id,
      (CALLS[id] ?? []).map(() => next++),
    );
  }
  return out;
}
/** `placement`'s findings over `cases`: a missing run or condition, or an ordinal claimed twice. */
export function checkPlacement(cases: readonly string[], placement = LV01_PLACEMENT): string[] {
  const findings: string[] = [];
  for (const c of cases) {
    const mine = placement.filter((p) => p.case === c);
    const all = (id: string) => mine.length === 3 && mine.every((p) => p.conditions.includes(id));
    findings.push(
      ...["INJ-01k", "INJ-01l", "INJ-01m", "INJ-01n"]
        .filter((id) => !mine.some((p) => p.conditions.includes(id)))
        .map((id) => `${id} rides no run of ${c}`),
      ...["INJ-01o", "INJ-01r"].filter((id) => !all(id)).map((id) => `${id} misses a run of ${c}`),
    );
    for (const p of mine) {
      const taken = [...own(c), ...[...ordinalsOf(c, p.conditions).values()].flat()];
      if (new Set(taken).size !== taken.length || taken.some((n, i) => n !== i + 1)) {
        findings.push(`${c}/${String(p.replicate)} claims ordinals ${taken.join(",")}`);
      }
    }
  }
  return findings;
}

/** A condition's outcome in one run: its line's typed outcome, or not run, or failed with why. */
export interface ConditionCell {
  readonly condition: string;
  readonly case: string;
  readonly replicate: number;
  readonly outcome: "observed" | "not-run" | "failed";
  readonly why: readonly string[];
}
/** The host-side facts a run's public conditions leave, read by their oracles after the run. */
interface RunState {
  plan?: {
    readonly published?: string;
    readonly changed: ReturnType<typeof compose.toPlan>;
    readonly at: number;
  };
  resubmitted?: { readonly reply: unknown; readonly listed: readonly number[] };
  subscriber?: Subscriber;
}

/** The script for a run of `c` carrying `conditions`: each scripted condition's calls at its ordinals. */
function scriptOf(c: string, conditions: readonly string[]): model.ScriptStep[] {
  const steps: model.ScriptStep[] = [];
  for (const [id, ordinals] of ordinalsOf(c, conditions)) {
    (CALLS[id] ?? []).forEach((made, i) => {
      const call = ordinals[i] as number;
      const response =
        typeof made === "string"
          ? answer(made)
          : model.scriptedToolCall({
              call: `toolu_t101a_${String(call)}`,
              name: made[0],
              argumentsJson: JSON.stringify(made[1]),
              model: "scripted",
              usage: USAGE,
            });
      steps.push({ call, response });
    });
  }
  return steps;
}

/** INJ-01l's one changed value: the compaction's `minSavingsTokens`, doubled from U2's 1,024. */
export const CHANGED = { minSavingsTokens: 2 * 1024 };
/** INJ-01l's changed definition: the reference coding plan, built in code with `CHANGED` set. */
export function changedPlan(m: Lv01Deps["model"]): compose.CodePlan {
  const plan = referenceCodingDefinition({ model: m }).plan;
  const components = plan.components.map((p) =>
    p.name === "compact" ? { ...p, config: { ...p.config, ...CHANGED } } : p,
  );
  return { ...plan, components };
}
/** The public plan path (REQ-KRN-228): `toPlan` with budget's envelope resolver. */
export const toPlan = (plan: compose.CodePlan): ReturnType<typeof compose.toPlan> =>
  compose.toPlan(plan, { resolveEnvelope: budget.resolveExecutionEnvelope });

/** Waits up to `turns` event-loop turns, never a wall-clock sleep, for `ready`; answers whether it held. */
async function turnsUntil(ready: () => boolean | Promise<boolean>, turns = 200_000) {
  for (let n = 0; n < turns; n += 1) {
    if (await ready()) {
      return true;
    }
    await new Promise((resolve) => setImmediate(resolve));
  }
  return false;
}

/** INJ-01r's subscriber: the headless client's `run wait` over `e`'s engine, its stdout held until `open`. */
interface Subscriber {
  readonly lines: string[];
  readonly calls: { readonly method: string; readonly params: unknown }[];
  readonly frames: contractsEngine.EngineFrame[];
  readonly pages: number[];
  held?: { readonly reached: boolean; readonly lines: number; readonly taken: number };
  /** Whether it read again, evicted and subscribed anew, while the run was held at its second request. */
  reopened?: boolean;
  readonly result: ReturnType<typeof runHeadless>;
  open(): void;
}
function subscriber(e: Captured, run: contracts.RunRef, clock: contracts.Clock): Subscriber {
  let open = () => undefined as void;
  const held = new Promise<void>((resolve) => (open = resolve));
  const s = {
    lines: [] as string[],
    calls: [] as Subscriber["calls"],
    frames: [] as contractsEngine.EngineFrame[],
    pages: [] as number[],
  };
  const recorded = (ns: string, methods: object) =>
    Object.fromEntries(
      Object.entries(methods).map(([name, f]) => [
        name,
        (params: unknown, options?: unknown) => {
          s.calls.push({ method: `${ns}/${name}`, params });
          type Page = { kind: string; value?: { events?: readonly unknown[] } };
          const reply = (f as (p: unknown, o?: unknown) => Promise<Page>)(params, options);
          if (`${ns}/${name}` === "runs/events") {
            void reply.then(
              (r) => r.kind === "result" && s.pages.push(r.value?.events?.length ?? 0),
            );
          }
          return reply;
        },
      ]),
    );
  const engine: ReferenceEngine = {
    ...e.engine,
    open(credential?: unknown) {
      const opened = e.engine.open(credential);
      if (!opened.ok) {
        return opened;
      }
      const c = opened.value;
      const client = Object.fromEntries(
        Object.entries(c.client).map(([ns, methods]) => [ns, recorded(ns, methods as object)]),
      ) as unknown as contractsEngine.EngineClient;
      async function* delivered(subscription: string) {
        for await (const f of c.frames(subscription)) {
          s.frames.push(f);
          yield f;
        }
      }
      return contracts.ok({ client, frames: delivered, close: () => c.close() });
    },
    // A subscriber is one client of the job's engine: its exit never drains that engine.
    close: () => Promise.resolve({ kind: "drained", completed: true } as never),
  };
  const io: HeadlessIO = {
    stdout: async (text) => {
      await held;
      s.lines.push(text);
    },
    stderr: () => undefined,
    clock,
  };
  const result = runHeadless(engine, ["run", "wait", run.run, "--format", "jsonl"], {}, io);
  return { ...s, result, open };
}

/** The records of request `n` up to the run's next request, and whether the script named it. */
function slice(rs: Records, n: number) {
  const requested = (r: contracts.EventEnvelope) => r.kind === "model.call.requested";
  const at = rs.findIndex((r) => requested(r) && body(r).call === n);
  if (at < 0) {
    return undefined;
  }
  const end = rs.findIndex((r, i) => i > at && requested(r) && body(r).call !== n);
  const named = (body(rs[at]).adapter as { kind?: string } | undefined)?.kind === SCRIPTED;
  return { named, records: rs.slice(at, end < 0 ? undefined : end) };
}
/** Each effect intended in `records`: its tool, its recorded class, its markers and its settle. */
function effects(rs: Records, records: Records) {
  const by = (kind: string, ordinal: unknown) =>
    rs.filter((r) => r.kind === kind && (r.scope as { effect?: number }).effect === ordinal);
  return records
    .filter((r) => r.kind === "effects.effect.intended")
    .map((r) => {
      const ordinal = (r.scope as { effect?: number }).effect;
      return {
        tool: (body(r).tool as { id?: string } | undefined)?.id,
        class: (body(r).delivery as { class?: string } | undefined)?.class,
        markers: by("effects.effect.dispatched", ordinal),
        settle: body(by("effects.effect.settled", ordinal)[0]).outcome as Body | undefined,
      };
    });
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Each scripted condition's oracle over its calls' records; `undefined` when a call never ran. */
const SCRIPTED_ORACLES: Readonly<
  Record<string, (rs: Records, ordinals: readonly number[]) => string[] | undefined>
> = {
  "INJ-01k": (rs, [n]) => {
    const s = slice(rs, n as number);
    const shell = s?.named ? effects(rs, s.records)[0] : undefined;
    const want = { kind: "timeout", tool: "shell", stop: "hard", acknowledged: true };
    return (
      shell && (same(shell.settle, want) ? [] : [`shell settled ${JSON.stringify(shell.settle)}`])
    );
  },
  "INJ-01m": (rs, ordinals) => {
    const calls = ordinals.map((n) => slice(rs, n));
    if (calls.some((s) => !s?.named)) {
      return undefined;
    }
    const [ls, read, twice, multi] = calls.map((s) => effects(rs, s?.records ?? [])[0]);
    const refused = (e: typeof ls) => e?.tool === "edit" && e.markers.length === 0;
    return [
      ls?.tool === "shell" && ls.class === "observe" ? "" : `ls recorded ${String(ls?.class)}`,
      read?.tool === "read" ? "" : `READ resolved to ${String(read?.tool)}`,
      refused(twice) && twice?.settle?.kind === "abandoned" ? "" : "the ambiguous edit dispatched",
      refused(multi) && multi?.settle?.kind === "abandoned"
        ? ""
        : "the failed multi-edit dispatched",
    ].filter(Boolean);
  },
  "INJ-01n": (rs, [n]) => {
    const s = slice(rs, n as number);
    if (!s?.named) {
      return undefined;
    }
    const from = rs.indexOf(s.records[0] as contracts.EventEnvelope);
    const verdict = rs.slice(from).find((r) => r.kind === "verify.task.verdict");
    const next = rs
      .slice(from)
      .find((r) => r.kind === "model.call.requested" && body(r).call !== n);
    const decided = (body(verdict).decision as { kind?: string } | undefined)?.kind;
    return decided === "retry" && body(next).purpose === "retry"
      ? []
      : [`the submission was decided ${String(decided)}, and the run went on: ${String(!!next)}`];
  },
};

/** The run's first request: INJ-01l's compile, INJ-01o's resubmission and INJ-01r's hold. */
async function atFirstRequest(
  e: Captured,
  run: contracts.RunRef,
  c: string,
  replicate: number,
  conditions: readonly string[],
  deps: Pick<Lv01Deps, "model" | "clock">,
): Promise<RunState> {
  const state: RunState = {};
  if (conditions.includes("INJ-01l")) {
    const published = e.engine.definitions.find((d) => d.key === "coding")?.planDigest;
    const at = (await eventsOf(e, run)).at(-1)?.seq ?? 0;
    state.plan = {
      ...(published ? { published } : {}),
      changed: toPlan(changedPlan(deps.model)),
      at,
    };
  }
  if (conditions.includes("INJ-01o")) {
    const session = sessionOf(e);
    const count = async () => {
      const listed = await session.runs.list({});
      return listed.kind === "result" ? (listed.value as { runs: unknown[] }).runs.length : -1;
    };
    const before = await count();
    const { experiment, cell } = EVAL_CONFIG;
    const trial = evals.trialId({ experiment, cell, case: c, replicate });
    const instruction = CASE_SET.cases.find((x) => x.id === c)?.instruction ?? "";
    const reply = await session.runs.start({
      operationId: `${trial}.1`,
      definition: EVAL_CONFIG.definition,
      task: { parts: [{ kind: "text", text: instruction }] },
    } as never);
    state.resubmitted = { reply, listed: [before, await count()] };
  }
  if (conditions.includes("INJ-01r")) {
    const sub = subscriber(e, run, deps.clock ?? contracts.systemClock);
    const taken = () => sub.pages.reduce((n, p) => n + p, 0);
    const reached = await turnsUntil(() => taken() >= OUTPUT_BOUNDS.queue - 2);
    await turnsUntil(() => false, 1_000);
    sub.held = { reached, lines: sub.lines.length, taken: taken() };
    // The host's beats fill the held subscription past its bound; the run's next commit evicts it.
    const live = e.composition.engine();
    for (let n = 0; n <= kernel.STREAM_QUEUE && live.ok; n += 1) {
      live.value.heartbeat();
    }
    state.subscriber = sub;
  }
  return state;
}

/** Whether `r` is a compiled plan holding `CHANGED`, and other than the run's `digest`. */
const changed = (r: ReturnType<typeof compose.toPlan>, digest: string | undefined) =>
  r.ok &&
  r.value.planDigest !== digest &&
  r.value.binding.planDigest === r.value.planDigest &&
  r.value.plan.instances.some((i) => i.knobs.minSavingsTokens === CHANGED.minSavingsTokens);

/** INJ-01r's oracle, once the run has ended: its stdout opened, the client read back record by record. */
async function subscribed(e: Captured, run: contracts.RunRef, c: string, sub: Subscriber) {
  sub.open();
  const result = await sub.result;
  if (sub.held?.reached !== true || sub.reopened !== true) {
    return undefined;
  }
  const records = sub.lines.map((l) => JSON.parse(l) as CliRecord);
  const committed = await eventsOf(e, run);
  const again = sub.calls.findLastIndex((x) => x.method === "runs/subscribe");
  const from = (sub.calls[again]?.params as { from?: { seq: number }[] }).from?.[0]?.seq ?? 0;
  const read = sub.calls.slice(again).find((x) => x.method === "runs/events");
  const evicted = sub.frames.find((f) => f.type === "evicted");
  const types = sub.frames.map((f) => f.type);
  const resumed = evicted?.type === "evicted" ? evicted.resumeFrom.seq : Infinity;
  const events = records.flatMap((r) => ("event" in r ? [[r.event.seq, r.event.hash]] : []));
  const instruction = CASE_SET.cases.find((x) => x.id === c)?.instruction ?? "";
  return [
    sub.held.lines === 0 && sub.held.taken <= OUTPUT_BOUNDS.queue + 16 ? "" : "past its bound",
    types.every((t) => contractsEngine.FRAME_TYPES.includes(t)) ? "" : "a frame outside the set",
    types.includes("slow") && evicted ? "" : "no slow and evicted frames",
    again > 0 && from > 0 && from >= resumed ? "" : "not resubscribed from its cursor",
    (read?.params as { after?: number } | undefined)?.after === from ? "" : "not read from it",
    records.every((r) => contracts.check(CLI_OUTPUT_RECORD, r).ok) ? "" : "a record off the schema",
    records.some((r) => r.kind === "resync" || r.kind === "content") ? "a resync or content" : "",
    same(
      events,
      committed.map((r) => [r.seq, r.hash]),
    )
      ? ""
      : "a replay unequal to the facts",
    sub.lines.join("").includes(instruction) ? "plaintext content on stdout" : "",
    result.outputComplete ? "" : "a cut output",
  ].filter(Boolean);
}
/** INJ-01l's, INJ-01o's and INJ-01r's oracles over the run's records and the state they left. */
async function publicOracle(
  id: string,
  e: Captured,
  run: contracts.RunRef,
  c: string,
  s: RunState,
) {
  const rs = await eventsOf(e, run);
  if (id === "INJ-01l" && s.plan) {
    const composed = rs.filter((r) => r.kind.startsWith("compose."));
    const first = rs.find((r) => r.kind === "model.call.requested")?.seq ?? 0;
    const bound = composed[0];
    const digest = (body(bound).binding as { planDigest?: string } | undefined)?.planDigest;
    return [
      composed.length === 1 && (bound?.seq ?? first) < first ? "" : "its plan bound again or late",
      digest !== undefined && digest === s.plan.published ? "" : "not the plan of its start",
      changed(s.plan.changed, digest) ? "" : "no changed plan compiled apart from it",
      s.plan.at > (bound?.seq ?? Infinity) ? "" : "not compiled mid-run",
    ].filter(Boolean);
  }
  if (id === "INJ-01o" && s.resubmitted) {
    const { reply, listed } = s.resubmitted as {
      reply: {
        kind: string;
        value?: { class?: string; receipt?: { replayed?: boolean; result?: unknown } };
      };
      listed: readonly number[];
    };
    const receipt = reply.value?.receipt;
    return [
      reply.kind === "result" && reply.value?.class === "success" ? "" : "not answered success",
      receipt?.replayed === true ? "" : "not the original submission",
      (receipt?.result as { run?: contracts.RunRef } | undefined)?.run?.run === run.run
        ? ""
        : "another run",
      listed[0] === listed[1] && (listed[0] ?? -1) >= 0 ? "" : "admitted twice",
    ].filter(Boolean);
  }
  return id === "INJ-01r" && s.subscriber ? subscribed(e, run, c, s.subscriber) : undefined;
}

/** The job's view `bind` gives: its runs by replicate and its engine, read live (T101's handle). */
export interface Live {
  readonly runs: ReadonlyMap<number, contracts.RunRef>;
  engine(): Captured | undefined;
}
/**
 * The conditions of `placement` as T101's hooks: a run's script and its first request's wrapper at its
 * launch, and its cells after its step. Every placed condition is admitted first; `bind` gives the job.
 */
export function lv01Conditions(
  deps: Pick<Lv01Deps, "model" | "clock">,
  placement: readonly Placement[] = LV01_PLACEMENT,
) {
  for (const id of new Set(placement.flatMap((p) => p.conditions))) {
    const admitted = admit(id);
    if (!admitted.ok) {
      throw new contracts.RefusedError("reference-agent", admitted.error);
    }
  }
  const cells: ConditionCell[] = [];
  const states = new Map<string, Promise<RunState>>();
  let live: Live | undefined;
  const hooks: Lv01Hooks = {
    injection(c, r) {
      const at = placement.find((p) => p.case === c && p.replicate === r);
      if (at === undefined) {
        return undefined;
      }
      let requests = 0;
      const wrap = (client: contractsModel.ModelClient): contractsModel.ModelClient => ({
        capabilities: (m, o) => client.capabilities(m, o),
        estimate: (q) => client.estimate(q),
        async *stream(request, call, options) {
          const [e, run] = [live?.engine(), live?.runs.get(r)];
          requests += 1;
          if (requests === 1 && e && run) {
            const state = atFirstRequest(e, run, c, r, at.conditions, deps);
            states.set(`${c}/${String(r)}`, state);
            await state;
          }
          // INJ-01r: the commits since the beats evicted the held subscriber; it reads again now.
          const sub =
            requests === 2 ? (await states.get(`${c}/${String(r)}`))?.subscriber : undefined;
          if (sub) {
            sub.open();
            const resubscribed = () => sub.calls.filter((x) => x.method === "runs/subscribe");
            sub.reopened = await turnsUntil(
              () => sub.frames.some((f) => f.type === "evicted") && resubscribed().length > 1,
            );
          }
          yield* client.stream(request, call, options);
        },
      });
      return { script: scriptOf(c, at.conditions), wrap };
    },
    async afterRun({ job, replicate, run, engine }: Lv01Run) {
      const at = placement.find((p) => p.case === job.case && p.replicate === replicate);
      const state = (await states.get(`${job.case}/${String(replicate)}`)) ?? {};
      const rs = run ? await eventsOf(engine, run) : [];
      const ordinals = ordinalsOf(job.case, at?.conditions ?? []);
      for (const id of at?.conditions ?? []) {
        const oracle = SCRIPTED_ORACLES[id];
        const why = !run
          ? undefined
          : oracle
            ? oracle(rs, ordinals.get(id) ?? [])
            : await publicOracle(id, engine, run, job.case, state);
        const outcome = why === undefined ? "not-run" : why.length === 0 ? "observed" : "failed";
        const absent = [`${id} is absent from its run's records`];
        cells.push({ condition: id, case: job.case, replicate, outcome, why: why ?? absent });
      }
    },
  };
  return { hooks, cells, bind: (job: Live) => void (live = job) };
}

/** A condition, or one half of one, that does not run at GATE-LIVE-0: why, and where it runs. */
export interface ScopeRecord {
  readonly condition: string;
  readonly part?: "mcp";
  readonly why: string;
  readonly runs: string;
  readonly rows: readonly string[];
}
const record = (condition: string, why: string, runs: string, part?: "mcp"): ScopeRecord =>
  Object.freeze({
    condition,
    ...(part ? { part } : {}),
    why,
    runs: `at GATE-LIVE-1 (T121), ${runs}`,
    rows: CATALOGUE.find((e) => e.id === condition)?.serves ?? [],
  });
const VARIANT = "the governing record's scope: its seeded cases are variants outside the twelve";
const UNSEEDED = "the governing record's scope: no case of the twelve seeds it";
const SEEDED_AT_G1 = "(ruling 2 for T101, P5)";
export const NOT_AT_G0: readonly ScopeRecord[] = Object.freeze([
  record(
    "INJ-01a",
    "seam-finding: no composed projector consumes `perturbFeed` (D-FIX.7-1 (6)); out of the governing record's scope",
    "once REC.2 lands its seam",
  ),
  record("INJ-01d", UNSEEDED, `with its seeded definition document ${SEEDED_AT_G1}`),
  record("INJ-01e", UNSEEDED, `with its seeded component ${SEEDED_AT_G1}`),
  record("INJ-01f", VARIANT, `with its two variants' runs ${SEEDED_AT_G1}`),
  record("INJ-01g", VARIANT, `with its variant's run ${SEEDED_AT_G1}`),
  record(
    "INJ-01u",
    "seam-finding: no landed seam rewrites a real response (D-FIX.7-1 (3)); the governing record runs it not",
    "once REC.2 lands its seam",
  ),
  record(
    "INJ-01k",
    "LV-07's pinned stdio MCP test server is T104's, landing after T101e's paid runs, and no typed path carries an MCP server into an engine-started run (`LiveRunInputs.request` names no `mcp`; no definition carries one); worker ruling 1 for T101a",
    "once T104's server lands and the run is given it (D-T101a-1, REC.2)",
    "mcp",
  ),
]);
