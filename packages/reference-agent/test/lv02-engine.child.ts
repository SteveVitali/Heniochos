// T103's engine child (ADR-432), started by `legs/lv02-kill.ts`' prelude in T73's crash-child form. It
// builds the reference engine over the job world's HOME (`jobWorld`, its environment this process's own),
// in LV-01's run path (T101) at fixture: T44's recorded exchanges, a fixture backend, egress denied. Each
// model request asks the job process first through the IPC request gate. Its modes:
// - **start:** a plain coding run through `runs/start` with the given operation (replicate 1), its aim
//   armed: `mid` holds inside a replayed stream after its first event (SD-188's `holdNext` form), `b3`
//   holds after the inner `exec` of a scripted `shell` call (SD-189's handle wrapper);
// - **resume:** before the run is built, the run is mapped to its replicate from its recorded operation
//   (`ledger.run.created`'s `submission`, ADR-357), so the start-up sweep's resume is paced and gated as
//   its start was; it arms no aim;
// - **dial:** a fetch to a non-loopback literal, its signal already aborted, so nothing is ever sent;
// - **load:** the module graph alone (P2);
// - **an LV-02 job's child** (T103a, ADR-434; `input.job`): the job's eval in place of a plain run, its aim
//   armed for one replicate, reasoning `off` and LV-02's envelope; after the first child, the engine is
//   constructed with the eval bound (FIX.18), so its own start-up sweep resumes the killed subject. It
//   names each subject run's replicate, answers the job's ask for a run's spend, and sends the report.
// - **ask** (T103d, ADR-437): a model-free engine with the job's eval bound, its transport refusing every
//   request; it runs no eval and answers the job's `runs/resume` of a run (INJ-02l's `held`, INJ-02i's
//   `closed`).
// Each aim and end is one IPC message, then the child holds; it exits when its channel closes (the
// sidecar's lifeline form). It writes nothing but under the job world's root, and prints no value.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  type EvalRequest,
  type LiveCoreComposition,
  type LiveRunLaunch,
  contracts,
  type contractsModel,
  createLiveCoreComposition,
  deployment,
  effects,
  ledger,
  ledgerSqlite,
  model,
  referenceCodingDefinition,
  referenceConversationDefinition,
  sandboxMacos,
} from "@heniochos/sdk";
import { type ReferenceBindings, requestFlow } from "../src/index.js";
import { sessionOf, verification } from "./composed-world.js";
import type { Captured } from "./flow-support.js";
import { G0_REASONING, depsOf, jobWorld } from "./job-support.js";
import { CONFIG, SCOPE, localIdentity, policyPath, started } from "./support.js";
import type { Injection, RunSandbox } from "./legs/driver.js";
import { CASE_SET } from "./legs/cases/case-set.js";
import { RUN_ENDS } from "./legs/dry-run.js";
import {
  type Lv01Deps,
  type Lv01Hooks,
  type Lv01Job,
  MAX_BODY_BYTES,
  eventsOf,
  lv01Engine,
  lv01Eval,
  lv01Pacer,
  lv01Run,
} from "./legs/lv01.js";
import { fixtureDeps, usd } from "./legs/lv01-fixture-support.js";
import { hostEngine, hostRun, jobDefinition } from "./legs/lv01-host-job.js";
import { LV02_ENVELOPE, lv02Request, lv02Spend, lv02Trials } from "./legs/lv02.js";
import { type RoundSource, retryAim, roundsOf, variantSet, withFailing } from "./legs/lv10-c10b.js";
import { ATTENDED, FENCE_APPLIED, changedStrategy } from "./legs/lv02-conditions.js";
import { SWEEP_WAIT_MS, pastSweep } from "./legs/lv02-matrix.js";
import { commandMs } from "./legs/lv02-processes.js";
import { type GateTally, gatedClient } from "./legs/lv02-gate.js";
import type { EngineInput, EngineJob } from "./legs/lv02-kill.js";
import { EVAL_CONFIG, evalRoot } from "./legs/manifest.js";

/** `runs/start`'s answer: its class, the run on its receipt, or its refusal. */
interface Started {
  readonly class?: string;
  readonly receipt?: { readonly result?: { readonly run?: contracts.RunRef } };
  readonly refusal?: { readonly code?: string };
}
const JOB: Lv01Job = { case: "ts-07-large-output", runs: 1, kind: "full", leg: "LV-02" };
/** A scripted answer's usage, one token in and out (T101's slot): a zero or partial one reads unpriced. */
const USAGE = {
  input_tokens: 1,
  output_tokens: 1,
  cache_read_input_tokens: 0,
  cache_creation_input_tokens: 0,
};
const send = (m: object) => void process.send?.(m);
/**
 * The aim's message, then the hold the kill lands in; a death-check case's child exits 0 there instead.
 * An LV-02 job's child also names the replicate and what the aim read (T103a).
 */
function at(
  input: EngineInput,
  tally: GateTally,
  read: object = {},
  signal?: AbortSignal,
): Promise<never> {
  if (input.exitAtAim) {
    process.exit(0);
  }
  const job = input.job ? { replicate: input.job.aimAt, ...read } : {};
  send({ t: "aim", aim: input.aim, sent: tally.sent, ...job });
  // T103b (ADR-435): a held child continued after a takeover reports its call's abort when it comes.
  return new Promise<never>((_, reject) =>
    signal?.addEventListener(
      "abort",
      () => (send({ t: "halted", ...job }), reject(new Error("the held call was aborted"))),
      {
        once: true,
      },
    ),
  );
}
/**
 * `mid`: the client's stream holds after its first event; `b3`: a scripted `shell` call's `exec` holds after
 * it ran; `b4`: a scripted `write`'s `writeFile` holds after it wrote, or with `input.job.edit` a scripted
 * `edit`'s (T103a). Each sandbox aim wraps the run's sandbox (the fixture backend, or the composition's own
 * on the real backend), at its first use. An LV-02 job's B3 aim reads the commands the backend ran.
 */
function aimed(
  input: EngineInput,
  cwd: string,
  tally: GateTally,
  home: string,
  ran: readonly (readonly string[])[] = [],
  rounds: () => RoundSource = () => roundsOf(undefined, undefined),
): Pick<Injection, "script" | "wrap" | "sandbox"> {
  if (input.aim === "mid") {
    return {
      wrap: (client) => ({
        capabilities: (m, o) => client.capabilities(m, o),
        estimate: (q) => client.estimate(q),
        async *stream(request, call, options) {
          for await (const event of client.stream(request, call, options)) {
            yield event;
            await at(input, tally, {}, options?.signal);
          }
        },
      }),
    };
  }
  if (input.aim === "held") {
    // T103e (CELL-02c): the request held before the transport; on the drain's abort the stream ends with
    // no event, as a stopped client's does (`legs/seams.ts`' `holdNext`), and the run suspends.
    return {
      wrap: (client) => ({
        capabilities: (m, o) => client.capabilities(m, o),
        estimate: (q) => client.estimate(q),
        async *stream(request, call, options) {
          const signal = options?.signal;
          send({ t: "aim", aim: input.aim, sent: tally.sent, replicate: input.job?.aimAt });
          await new Promise((resolve) =>
            signal?.addEventListener("abort", resolve, { once: true }),
          );
          if (!signal?.aborted) {
            yield* client.stream(request, call, options);
          }
        },
      }),
    };
  }
  const b4 = input.aim === "b4";
  const edit = input.job?.edit;
  const { path, ...edited } = edit ?? { path: "" };
  const args = edit
    ? { path, edits: [edited] }
    : b4
      ? { path: "subjects/lv02/b4.txt", content: "lv02 b4\n" }
      : { argv: input.argv, ...(input.job ? {} : { cwd }) };
  const response = model.scriptedToolCall({
    call: "toolu_lv02_1",
    name: edit ? "edit" : b4 ? "write" : "shell",
    argumentsJson: JSON.stringify(args),
    model: "scripted",
    usage: USAGE,
  });
  let armed = true;
  const sandbox =
    (fixture: RunSandbox): RunSandbox =>
    (r) => {
      const made = fixture(r);
      if (!made.ok) {
        return made;
      }
      const s = made.value.sandbox;
      const handle: typeof s.handle = (admission, options) => {
        const h = s.handle(admission, options);
        if ("kind" in h) {
          return h;
        }
        const exec: typeof h.exec = async (...call) => {
          if (!armed || b4) {
            return h.exec(...call);
          }
          armed = false;
          // The aim is the command started: on the real backend `exec` settles at its exit, so the hold
          // waits for its group's `started` row in this world's fence registry; the fixture's runs nothing.
          const running = h.exec(...call);
          void running.catch(() => undefined);
          await (input.real ? groupStarted(home, r.run) : running);
          // T103d (ADR-437; INJ-02k): on `expires`' replicate the hold ends at the aimed command's own exit,
          // as the real backend's exec settles there; no abort of the kernel's reaches a built-in's exec.
          const ms = input.job?.expires === input.job?.aimAt ? commandMs(input.argv) : undefined;
          const deadline = ms === undefined ? undefined : AbortSignal.timeout(ms);
          return at(input, tally, { ran: ran.map((a) => a.join(" ")) }, deadline);
        };
        const writeFile: typeof h.writeFile = async (...call) => {
          const done = await h.writeFile(...call);
          return armed && b4 ? ((armed = false), at(input, tally, { wrote: done.kind })) : done;
        };
        return { ...h, exec, writeFile };
      };
      return contracts.ok({ ...made.value, sandbox: { ...s, handle } });
    };
  const script = [{ call: input.job?.at ?? 1, response }];
  if (input.aim === "retry") {
    // T105d (ADR-460): `mid`'s hold, on the first request after the run's first failed round; with
    // `input.job.edit`, call `at` is that repair, scripted. A plain run gives no rounds, and is refused.
    const wrap = retryAim(rounds(), (read, signal) => at(input, tally, read, signal));
    return { ...(edit ? { script } : {}), wrap };
  }
  // The approval aim's edit parks at its ask; the aim is its request's commit (`evaluate`'s watch).
  return input.aim === "appr" ? { script } : { script, sandbox };
}
/** Waits, bounded, for a live group among `run`'s fence rows under `home` (read only, never signalled). */
async function groupStarted(home: string, run: contracts.RunRef) {
  const fence = new sandboxMacos.FenceRegistry(join(home, ".heniochos", "state", "fence"));
  const started = () => (fence.read(run) ?? []).some((x) => x.pgid !== undefined && !x.exited);
  for (let n = 0; n < 1_500 && !started(); n += 1) {
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}
/** The run's start operation, read from its header in the store before any engine opens it. */
async function recordedOperation(db: string, run: contracts.RunRef) {
  const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: db });
  try {
    for await (const e of store.read({ kind: "run", ref: run } as never)) {
      if (e.kind === "ledger.run.created") {
        return (e.payload as { submission?: { operation?: { id?: string } } }).submission?.operation
          ?.id;
      }
    }
    return undefined;
  } finally {
    store.close();
  }
}

export async function main(input: EngineInput): Promise<void> {
  process.once("disconnect", () => process.exit(0));
  const names = Object.keys(process.env).sort();
  if (input.mode === "load") {
    return send({ t: "loaded", names });
  }
  if (input.mode === "dial") {
    const signal = AbortSignal.abort();
    const error = await fetch("http://192.0.2.1:9/", { signal }).then(
      () => "",
      (e: unknown) => String((e as Error).message),
    );
    return send({ t: "dial", error });
  }
  if (input.job) {
    return evaluate(input, input.job, names);
  }
  if (input.mode === "writer") {
    return write(input, names);
  }
  const f = fixtureDeps(JOB);
  const w = jobWorld(input.root);
  const layout = deployment.defaultLayout(w.host.facts());
  const root = layout.ok ? evalRoot(layout.value) : w.root;
  const bodies: number[] = [];
  const transport: typeof fetch = (u, init) => {
    const b: unknown = u instanceof Request ? undefined : init?.body;
    bodies.push(
      typeof b === "string" ? Buffer.byteLength(b) : b instanceof Uint8Array ? b.byteLength : -1,
    );
    return f.deps.transport(u, init);
  };
  // The real backend: the composition's own sandbox, so the aims wrap it (T102g's `own`).
  const live: { e?: Awaited<ReturnType<typeof lv01Engine>> } = {};
  const own: RunSandbox = (r) =>
    live.e?.composition.sandbox(r) ??
    contracts.err(contracts.refusal("not_found", "no composition yet"));
  const sandbox = input.real ? own : f.deps.sandbox;
  const deps = { ...f.deps, world: w, key: input.key, transport, sandbox };
  const local = lv01Pacer([input.op]);
  const tally: GateTally = { sent: 0, refused: [] };
  const pacer = {
    ...local,
    counted: (r: number | undefined, c: Parameters<typeof gatedClient>[1]) =>
      gatedClient(r, c, tally),
  };
  const recorded =
    input.mode === "resume" && input.run && layout.ok
      ? await recordedOperation(layout.value.ledger, input.run)
      : undefined;
  if (recorded !== undefined && input.run) {
    local.replicate({ run: input.run, operation: { id: recorded } } as LiveRunLaunch);
  }
  const cwd = `${root}/subjects/lv02`;
  mkdirSync(cwd, { recursive: true });
  // A plain run's test command and task (the eval gives its subjects theirs): `/usr/bin/env echo` of the
  // receipt, under the host's `/usr/bin/env` grant over `<eval root>/subjects/` (the fixture echoes it too).
  const { config, task } = verification(cwd);
  const receipt = { executed: "assertions_executed", failed: "assertions_failed" };
  const argv = ["/usr/bin/env", "echo", '{"assertions_executed":1,"assertions_failed":0}'];
  const checked = { config: { ...config, argv, receipt }, task };
  const hooks: Lv01Hooks = {
    injection: () => (input.aim ? aimed(input, cwd, tally, w.home) : undefined),
    request: () => ({ verification: checked as never }),
  };
  const snapshots = model.bindSnapshots(deps.prices, deps.capabilities);
  if (!snapshots.ok) {
    throw new Error(snapshots.error.code);
  }
  const before = input.key in process.env;
  const run = lv01Run(deps, JOB, pacer, snapshots.value, hooks);
  const e = (live.e = await lv01Engine(deps, run, snapshots.value, usd("30", 2)));
  const store = e.composition.store();
  // P4's approval aim reads the store's commit notifications: whether the seam is there.
  const commits = store.ok && typeof store.value.ledger.onCommit === "function";
  const key = { before, after: input.key in process.env };
  send({ t: "ready", names, recorded, key, commits });
  let ref = input.run;
  if (input.mode === "start") {
    const s = await sessionOf(e).runs.start({
      operationId: input.op,
      definition: { tag: "coding" },
    } as never);
    const answer = s.kind === "result" ? (s.value as Started) : undefined;
    ref = answer?.receipt?.result?.run;
    send({ t: "started", run: ref, answer: answer?.class, refusal: answer?.refusal?.code });
  }
  if (ref === undefined) {
    return;
  }
  let events = await eventsOf(e, ref);
  while (!events.some((x) => RUN_ENDS.includes(x.kind))) {
    await new Promise((r) => setTimeout(r, 50));
    events = await eventsOf(e, ref);
  }
  const table: effects.EffectTable = new Map();
  events.forEach((x) => effects.foldEvent(table, x as never));
  const last = events.at(-1);
  send({
    t: "end",
    run: ref,
    kind: last?.kind,
    reason: (last?.payload as { reason?: unknown } | undefined)?.reason,
    kinds: events.map((x) => x.kind),
    effects: [...table].map(([ordinal, r]) => ({ ordinal, state: effects.stateOf(r, false) })),
    sent: tally.sent,
    refused: tally.refused.map((x) => [x.code, ...(x.path ?? [])]),
    bodies,
    commands: f.names,
  });
}

/** T104c (ADR-446): the `sent` line's call (`EngineJob.sent`), the request it marks and the replicates told. */
const sending: {
  at?: number | undefined;
  next?: { readonly replicate: number; readonly ordinal: number } | undefined;
  readonly told: Set<number>;
} = { told: new Set() };
/** Each request replicate `r`'s client is asked, as T101's slot asks it (its reasoning set), and each warning code its stream gives. */
const seen = (r: number, client: contractsModel.ModelClient): contractsModel.ModelClient => ({
  capabilities: (m, o) => client.capabilities(m, o),
  estimate: (q) => client.estimate(q),
  async *stream(q, call, o) {
    send({
      t: "asked",
      replicate: r,
      call: q.call,
      attempt: q.attempt,
      reasoning: q.reasoning?.mode,
    });
    const marked = q.call === sending.at && !sending.told.has(r);
    sending.next = marked ? { replicate: r, ordinal: q.call } : undefined;
    for await (const e of client.stream(q, call, o)) {
      if (e.type === "warning") {
        send({ t: "warned", replicate: r, call: q.call, code: e.warning.code });
      }
      yield e;
    }
  },
});
/** AC2's probe (T103a): each request padded past ADR-420's bound, which the slot refuses before dispatch. */
const PADDED: Pick<Injection, "wrap"> = {
  wrap: (client) => ({
    capabilities: (m, o) => client.capabilities(m, o),
    estimate: (q) => client.estimate(q),
    stream: (q, call, o) =>
      client.stream(
        { ...q, system: [...q.system, { type: "text", text: "x".repeat(MAX_BODY_BYTES) }] },
        call,
        o,
      ),
  }),
};
/**
 * `lv01Engine`'s engine (T101) over the same deps and run binding, constructed with `request` bound
 * (`LiveCoreDeps.eval`, through `ReferenceBindings.createComposition`; FIX.18, ADR-433), as
 * `lv02-prechecks`' E3 is; the host's user layer is the one the job's first child wrote.
 */
async function boundEngine(
  deps: Lv01Deps,
  run: ReferenceBindings["run"],
  snapshots: model.BoundSnapshots,
  request: EvalRequest,
  identity: Captured["identity"],
): Promise<Captured> {
  const coding = referenceCodingDefinition({ model: deps.model });
  const set = { budget: { cost_usd: CEILING.amount }, ...deps.envelope };
  const envelope = { profile: "default@1", set } as never;
  const definitions = {
    coding: {
      ...coding,
      settings: { ...coding.settings, envelope },
      plan: {
        ...coding.plan,
        bindings: { ...coding.plan.bindings, envelope },
        beside: snapshots.bindings,
      },
    },
    conversation: referenceConversationDefinition({ model: deps.model }),
  };
  let composition: LiveCoreComposition | undefined;
  const createComposition = ((c, d) =>
    (composition = createLiveCoreComposition(c, {
      ...d,
      eval: request,
    }))) as typeof createLiveCoreComposition;
  const clock = deps.clock ? { clock: deps.clock } : {};
  const more = { identity, fetch: deps.transport, run, definitions, createComposition, ...clock };
  const config = { ...CONFIG, model: deps.model, importedSecrets: [deps.key] };
  const engine = await started(deps.world, more, config);
  const session = () => {
    const opened = identity.openAuthSession();
    if (!opened.ok) {
      throw new Error(opened.error.code);
    }
    return opened.value;
  };
  return { engine, composition: composition as LiveCoreComposition, identity, session };
}
/**
 * The fixture backend with the case's starting files in each placement's map beside its tests (the landed
 * backend holds the tests alone), so B4's and the approval's `edit` reads its pre-image there, as the
 * real backend reads the materialised file. The provider's `setup` is wrapped in place, as FIX.15's
 * `retryingProvider` wraps it, so the sandbox core built over it reaches the wrapper. FIX.19: every
 * argument the core passes reaches the provider's own `setup` and `resume`, and a provider's own
 * `resume` (the real backend's) is kept unless `reattach` replaces it.
 */
export function withSources(
  made: RunSandbox,
  files: Readonly<Record<string, string>>,
  reattach = false,
  session?: (h: Session) => void,
): RunSandbox {
  return (r) => {
    const m = made(r);
    type Provider = {
      setup: (...a: never[]) => Promise<object>;
      resume?: (...a: never[]) => Promise<object>;
    };
    const p = m.ok ? (m.value.provider as Provider | undefined) : undefined;
    if (p) {
      const [setup, resume] = [p.setup.bind(p), p.resume?.bind(p)];
      const placed = (h: { files?: Map<string, Uint8Array> }) => {
        for (const [path, text] of Object.entries(files)) {
          h.files?.set(path, h.files.get(path) ?? new TextEncoder().encode(text));
        }
        // T103d (INJ-02i): each placement's session, fresh or re-attached, given to the cancel point;
        // a refusal is no session.
        if ("exec" in h) {
          session?.(h as Session);
        }
        return h;
      };
      // The real backend's `setup(reference, request)` reads `request.profile` (`backend.ts:1033`).
      p.setup = async (...a) => placed(await setup(...a));
      // T103b (ADR-435): a recorded placement re-attached as a fresh one over its reference, which
      // holds the case's starting files (the killed child's map died with it); the landed backend has none.
      if (reattach) {
        p.resume = (ref) => p.setup(ref);
      } else if (resume) {
        // The real backend's own `resume`: its stored placement and on-disk workspace outlive a killed child.
        p.resume = async (...a) => placed(await resume(...a));
      }
    }
    return m;
  };
}
/**
 * INJ-02s's repeat (T103c, ADR-436): the B3 aim's `shell` call scripted again at `call`, the same tool and
 * the same arguments (so the same argument digest), under a new tool-use id.
 */
function repeated(input: EngineInput, call: number): Pick<Injection, "script"> {
  const response = model.scriptedToolCall({
    call: "toolu_lv02_2",
    name: "shell",
    argumentsJson: JSON.stringify({ argv: input.argv }),
    model: "scripted",
    usage: USAGE,
  });
  return { script: [{ call, response }] };
}
/**
 * INJ-02t's aim (T103c): the verify step's test command (the case's `/usr/bin/env node …`) started, then
 * the hold the kill lands in, its settle uncommitted, as B3's aim holds after its command (T94j.1's order).
 */
function verifyAimed(
  input: EngineInput,
  tally: GateTally,
  r: number,
  home: string,
): Pick<Injection, "sandbox"> {
  let armed = true;
  const sandbox =
    (fixture: RunSandbox): RunSandbox =>
    (q) => {
      const made = fixture(q);
      if (!made.ok) {
        return made;
      }
      const s = made.value.sandbox;
      const handle: typeof s.handle = (admission, options) => {
        const h = s.handle(admission, options);
        if ("kind" in h) {
          return h;
        }
        const exec: typeof h.exec = async (...call) => {
          const [command] = call;
          if (!armed || command.kind !== "argv" || command.argv[1] !== "node") {
            return h.exec(...call);
          }
          armed = false;
          const running = h.exec(...call);
          void running.catch(() => undefined);
          await (input.real ? groupStarted(home, q.run) : running);
          return at(input, tally, { replicate: r, test: true });
        };
        return { ...h, exec };
      };
      return contracts.ok({ ...made.value, sandbox: { ...s, handle } });
    };
  return { sandbox };
}
/**
 * T103c (ADR-436): the fixture backend's fence as a recording stand-in (`sdk`'s T94n.3 `recordingFence`
 * form). Its stop of a previous holder appends one `sandbox.fence.applied` (`FENCE_APPLIED`'s schema)
 * through the run's part sink, as the macOS backend's recorder does, and answers `confirmed` with that
 * record as its proof. The fixture runs no process, so the body states nothing stopped or unaccounted.
 */
function recording(made: RunSandbox): RunSandbox {
  return (r) => {
    const m = made(r);
    const p = m.ok ? (m.value.provider as { fence?: unknown } | undefined) : undefined;
    if (p) {
      p.fence = {
        stop: async (
          previous: { holder: string; generation: number },
          target: { placements: readonly string[] },
        ) => {
          const { placements } = target;
          const payload = {
            previous: { holder: previous.holder, generation: previous.generation },
            placements,
            ...{ method: "process-group", stopped: 0, unaccounted: 0, confirmed: true, ms: 0 },
          };
          const draft = { kind: "sandbox.fence.applied", schema: { ...FENCE_APPLIED }, payload };
          const receipt = await r.sink.append([draft as never]);
          const proof = {
            stream: { kind: "run", ref: r.run },
            seq: receipt.last,
            hash: receipt.head.hash,
          };
          const evidence = {
            subject: { ...previous, placement: placements[0] },
            mechanism: "process-tree",
            observedAt: new Date(Date.UTC(2026, 0, 1)).toISOString(),
            proof: [proof],
            ...{ coveredDescendants: [], keyHolders: [], keyReleaseProof: [] },
            ...{ residual: [], externalEffects: [] },
          };
          return { kind: "confirmed", evidence };
        },
      };
    }
    return m;
  };
}
/**
 * INJ-02i's hold (T103d, ADR-437): in a resuming child, the held replicate's next model request, after its
 * first event, once `model.call.requested` and its reservation are committed and before the transport
 * (the mid aim's form over the slot, so no tokens), after `skip` more requests pass; the kill's aim.
 */
function heldNext(
  input: EngineInput,
  tally: GateTally,
  held: NonNullable<EngineJob["held"]>,
): Pick<Injection, "wrap"> {
  let skip = held.skip ?? 0;
  return {
    wrap: (client) => ({
      capabilities: (m, o) => client.capabilities(m, o),
      estimate: (q) => client.estimate(q),
      async *stream(request, call, options) {
        const hold = (skip -= 1) < 0;
        for await (const event of client.stream(request, call, options)) {
          yield event;
          if (hold) {
            await at(input, tally, { replicate: held.replicate, next: true }, options?.signal);
          }
        }
      },
    }),
  };
}
/** A fixture placement's session handle, as the provider's `setup` makes it. */
type Session = { exec: (...a: Parameters<RunSandboxHandle["exec"]>) => Promise<unknown> };
type RunSandboxHandle = Extract<
  ReturnType<Extract<ReturnType<RunSandbox>, { ok: true }>["value"]["sandbox"]["handle"]>,
  { exec: unknown }
>;
/**
 * INJ-02i's cancel point (T103d, ADR-437): the unparked replicate's re-entered call 1 scripted as a `shell`
 * call of the B3 argv, its command held in the placement's session once it ran (`cancelHold`; a resumed
 * run's placement is re-attached, past the sandbox's `handle`), reported `next`; so the cancel lands in a
 * tool call, which the kernel cuts, with no model call in flight (whose zero usage LV-01's tariff reads
 * unpriced, failing the run `budget_unpriced`).
 */
function cancelPoint(): Pick<Injection, "script"> {
  const args = JSON.stringify({ argv: ["/usr/bin/env", "sleep", "60"] });
  const response = model.scriptedToolCall({
    call: "toolu_lv02_3",
    name: "shell",
    argumentsJson: args,
    model: "scripted",
    usage: USAGE,
  });
  return { script: [{ call: 1, response }] };
}
/** The cancel point's hold over a placement's session: its first `sleep` command run, then held. */
const cancelHold = (r: number) => (h: Session) => {
  const exec = h.exec.bind(h);
  let armed = true;
  h.exec = async (command, ...rest) => {
    if (!armed || command.kind !== "argv" || command.argv[1] !== "sleep") {
      return exec(command, ...rest);
    }
    armed = false;
    await exec(command, ...rest).catch(() => undefined);
    send({ t: "next", replicate: r, tool: "shell" });
    return new Promise<never>(() => undefined);
  };
};
/** INJ-02i (T103d): once `run` is parked in this child's store, the aim (a bounded read, every 100 ms). */
async function parkAim(e: Captured, run: contracts.RunRef, replicate: number) {
  for (let n = 0; n < 1_200; n += 1) {
    if ((await eventsOf(e, run)).some((x) => x.kind === "ledger.run.parked")) {
      return send({ t: "aim", replicate, parked: true });
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}
/**
 * The CLI's unpark (T103d, INJ-02i): the reference agent's `unpark` flow through its public entry
 * (`requestFlow`), at the head the first attempt of `operationId` read, so a repeat is the same operation.
 */
async function unparked(e: Captured, run: contracts.RunRef, operationId: string) {
  const head = (unparkHeads.get(operationId) ??
    ((await sessionOf(e).runs.get({ run } as never)) as { value?: { head?: unknown } }).value
      ?.head) as contracts.Head;
  unparkHeads.set(operationId, head);
  const request = { operationId, run, reason: "T103d: INJ-02i", expectedHead: head };
  const a = await requestFlow(e.engine, sessionOf(e), "unpark", request);
  const v = (a.ok ? a.value : {}) as Started & { receipt?: { replayed?: boolean } };
  return {
    answer: a.ok ? v.class : undefined,
    refusal: a.ok ? v.refusal?.code : a.error.code,
    replayed: v.receipt?.replayed === true,
  };
}
/** Each unpark operation's first head, so its repeat resends it (ADR-371). */
const unparkHeads = new Map<string, contracts.Head>();
/** Each run's ceiling (T100c's full coding run). */
const CEILING = usd("30", 2);
/** T103b: a clock from `start` that steps a second on each read, as `steppedClock` does from 2026-01-01. */
const steppedFrom = (start: number): contracts.Clock => {
  let t = start - 1000;
  return { now: () => (t += 1000) };
};

/**
 * An LV-02 job's child (T103a, ADR-434): the job's eval over the job world in LV-01's run path at
 * fixture, every request asking reasoning `off` through the IPC gate, LV-02's envelope; the aim armed for
 * `aimAt`'s run alone (never the run it resumes); the engine bound with the eval after the first child.
 */
async function evaluate(input: EngineInput, j: EngineJob, names: string[]): Promise<void> {
  const job: Lv01Job = {
    case: j.case,
    runs: j.runs,
    kind: "full",
    leg: j.leg ?? "LV-02",
    ...(j.cell ? { cell: j.cell } : {}),
  };
  sending.at = j.sent;
  const ran: string[][] = [];
  const f = fixtureDeps(job, { onExec: (a) => ran.push([...a]) });
  // T105d (ADR-460): CELL-10b's variant in place of `CASE_SET`, in the files, the eval and the backend.
  const cases = j.variant === undefined ? CASE_SET : variantSet(j.variant);
  const files = cases.cases.find((c) => c.id === j.case)?.files ?? {};
  const w = jobWorld(input.root);
  // T103d (ADR-437): the model-free asker's transport refuses every request, each still named by a
  // `body` message; its key, a run-time fake under the job key's name (INJ-02l) or the job's (INJ-02i).
  const asker = input.mode === "ask";
  const none = model.replayExchanges([]);
  // Each body sent, by its size, and each request the replay leaves unanswered (the census's count).
  const transport: typeof fetch = (u, init) => {
    const b: unknown = init?.body;
    const bytes =
      typeof b === "string" ? Buffer.byteLength(b) : b instanceof Uint8Array ? b.byteLength : -1;
    send({ t: "body", bytes });
    // T103h (ADR-441): a paid job's request goes to the broker by the job's own route; never the asker's.
    const to = asker
      ? none.fetch
      : input.haiku === "provider"
        ? globalThis.fetch
        : f.deps.transport;
    const answer = to(u, init);
    // T104c: the marked request is dispatched; the line goes out and the request runs on, never held.
    if (sending.next) {
      sending.told.add(sending.next.replicate);
      send({ t: "sent", ...sending.next });
      sending.next = undefined;
    }
    return answer.catch((e: unknown) => {
      send({ t: "unanswered" });
      throw e;
    });
  };
  const cancelling = j.held?.report === "next" ? cancelHold(j.held.replicate) : undefined;
  // T103g (ADR-440; worker ruling 1 for T103g, point 2): on the real backend the job path's base is the
  // composition's own sandbox (T102g's `own`, as the plain child's), which the sources then wrap.
  const live: { e?: Captured } = {};
  // Worker ruling 2 for T103g, point 3: each reach of the real backend says whether the composition was
  // built, and its depth (a re-entry through the composition reads above 1).
  let depth = 0;
  const own: RunSandbox = (r) => {
    depth += 1;
    send({ t: "own", set: live.e !== undefined, depth });
    try {
      return (
        live.e?.composition.sandbox(r) ??
        contracts.err(contracts.refusal("not_found", "no composition yet"))
      );
    } finally {
      depth -= 1;
    }
  };
  const base = input.real ? own : f.deps.sandbox;
  // Worker ruling 3 for T103g, point 2: on the real backend, the child's live resources by name and count,
  // read once at 240 s, before the step's stop at 300 s; a run that ends sooner never reads them.
  if (input.real) {
    const names = () => Object.groupBy(process.getActiveResourcesInfo(), (x) => x);
    const at = () =>
      send({ t: "resources", names: Object.entries(names()).map(([k, v]) => [k, v?.length]) });
    setTimeout(at, 240_000).unref();
  }
  // FIX.19: `reattach` off the real path only; on it the real backend's own `resume` re-attaches.
  const reattach = j.reattach === true && !input.real;
  // T105d (ADR-460): the variant's failing tests, under its sources; never on the real backend.
  const placed = j.variant === undefined || input.real ? base : withFailing(base, cases);
  const sourced =
    j.edit || j.reattach || j.variant
      ? withSources(placed, files, reattach, cancelling)
      : undefined;
  // T103c: the fence's recording stand-in over the fixture backend (INJ-02e, INJ-02s); fixture-only.
  const fenced =
    j.fence === "recording" && !input.real ? recording(sourced ?? f.deps.sandbox) : sourced;
  const deps: Lv01Deps = {
    ...f.deps,
    // T103h (ADR-441): Haiku 5.5's binding, as LV-01's and LV-03's jobs run it, in place of the fixture's.
    ...(input.haiku ? depsOf(w, f.deps.admission, transport) : {}),
    world: w,
    key: input.key,
    transport,
    reasoning: j.reasoning ?? G0_REASONING,
    envelope: j.envelope ?? LV02_ENVELOPE,
    ...(fenced ? { sandbox: fenced } : input.real ? { sandbox: own } : {}),
    ...(j.clock === undefined ? {} : { clock: steppedFrom(j.clock) }),
  };
  const coding = referenceCodingDefinition({ model: deps.model });
  const local = lv01Pacer(lv02Trials(job));
  const tally: GateTally = { sent: 0, refused: [] };
  const pacer = {
    ...local,
    counted: (r: number | undefined, c: Parameters<typeof gatedClient>[1]) =>
      gatedClient(r, c, tally),
  };
  const layout = deployment.defaultLayout(w.host.facts());
  const root = layout.ok ? evalRoot(layout.value) : w.root;
  const recorded =
    input.run && layout.ok ? await recordedOperation(layout.value.ledger, input.run) : undefined;
  if (recorded !== undefined && input.run) {
    local.replicate({ run: input.run, operation: { id: recorded } } as LiveRunLaunch);
  }
  // T103e (CELL-02c): the restart's sweep resumes more than one run, each paced as its start was.
  for (const run of layout.ok ? (j.mapped ?? []) : []) {
    const id = await recordedOperation(layout.ok ? layout.value.ledger : "", run);
    local.replicate({ run, operation: { id: id ?? "" } } as LiveRunLaunch);
  }
  /** T103c: a resuming child's condition on replicate `r`: INJ-02t's test-command aim or INJ-02s's repeat (T103d: INJ-02i's hold). */
  const onResume = (r: number): Pick<Injection, "script" | "sandbox" | "wrap"> => {
    if (input.mode !== "resume") {
      return {};
    }
    if (r === j.held?.replicate) {
      return j.held.report === "next" ? cancelPoint() : heldNext(input, tally, j.held);
    }
    if (r === j.verifyAt) {
      return verifyAimed(input, tally, r, w.home);
    }
    return r === j.repeat?.replicate ? repeated(input, j.repeat.call) : {};
  };
  const hooks: Lv01Hooks = {
    injection: (_c, r) => {
      const i: Pick<Injection, "script" | "wrap" | "sandbox"> =
        r === j.aimAt && input.aim
          ? aimed(input, "", tally, w.home, ran, () => roundsOf(live.e, local.runs.get(r)))
          : r === j.pad
            ? PADDED
            : onResume(r);
      return { ...i, wrap: (c) => seen(r, i.wrap ? i.wrap(c) : c) };
    },
    request: (_c, r) => {
      const workspace = `${root}/subjects/${lv02Trials(job)[r - 1] ?? ""}`;
      const shaped =
        r === j.attended
          ? ATTENDED
          : r === j.parks
            ? lv02Request("appr", workspace, j.edit?.path)
            : lv02Request(j.id, workspace);
      return j.changed ? { ...shaped, overlay: changedStrategy(coding.strategy) } : shaped;
    },
  };
  const snapshots = model.bindSnapshots(deps.prices, deps.capabilities);
  if (!snapshots.ok) {
    throw new Error(snapshots.error.code);
  }
  const inner = lv01Run(deps, job, pacer, snapshots.value, hooks);
  const run: ReferenceBindings["run"] = (launch) => {
    const bound = inner(launch);
    const r = [...local.runs].find(([, x]) => x.run === launch.run.run)?.[0];
    if (r !== undefined) {
      send({ t: "run", replicate: r, run: launch.run });
    }
    return bound;
  };
  const before = input.key in process.env;
  const identity = localIdentity();
  const bound = j.bound ? lv01Eval(deps, job, { identity } as Captured, cases) : undefined;
  if (bound && !bound.ok) {
    throw new Error(bound.error.code);
  }
  const e = bound
    ? await boundEngine(deps, run, snapshots.value, bound.value, identity)
    : await lv01Engine(deps, run, snapshots.value, CEILING);
  live.e = e;
  process.on("message", (m: { t?: string; run?: contracts.RunRef; operationId?: string }) => {
    if (m?.t === "spend" && m.run) {
      void lv02Spend(e, m.run).then((s) => send({ t: "spent", run: m.run, ...s }));
    } else if (m?.t === "driven" && m.run) {
      void driven(e, m.run).then((code) => send({ t: "driven", run: m.run, code }));
    } else if (m?.t === "resume" && m.run) {
      void resumed(e, m.run).then((r) => send({ t: "resumed", run: m.run, ...r }));
    } else if (m?.t === "unpark" && m.run && m.operationId) {
      void unparked(e, m.run, m.operationId).then((r) => send({ t: "unparked", ...r }));
    } else if (m?.t === "cancel" && m.run) {
      void cancelled(e, m.run).then((r) => send({ t: "cancelled", run: m.run, ...r }));
    } else if (m?.t === "drain") {
      // T103e (CELL-02c): the engine drained, each run it holds suspended `host_shutdown`.
      const by = new Date(Date.now() + 3_600_000).toISOString();
      void e.engine.close(by).then((d) => send({ t: "drained", ...d }));
    } else if (m?.t === "standing" && m.run) {
      void standing(e, m.run).then((s) => send({ t: "standing", run: m.run, ...s }));
    }
  });
  const key = { before, after: input.key in process.env };
  send({ t: "ready", names, recorded, key, bound: bound !== undefined });
  if (input.aim === "appr") {
    watchAsk(input, e, local.runs, tally);
  }
  // T103c: INJ-02n's changed composition runs no eval; it answers the job's asks, then its channel closes.
  // T103d: so does the model-free asker (INJ-02l's `held`, INJ-02i's `closed`).
  if (j.changed || asker) {
    return;
  }
  if (j.held?.report === "aim" && input.run) {
    void parkAim(e, input.run, j.held.replicate);
  }
  const request = bound ?? lv01Eval(deps, job, e, cases);
  const evaluating = request.ok ? e.composition.eval(request.value) : Promise.resolve(request);
  if (j.starts !== undefined && !bound) {
    void startTrial(e, job, j.starts).then((r) => send({ t: "trial", ...r }));
  }
  if (input.aim === "appr" && input.run) {
    await resumeParked(e, input.run);
    await (j.early ? approveEarly : approve)(e, input.run);
  }
  // T103c: INJ-02s's repeat asks under fresh authority, and this child answers it (`deny`).
  if (j.answer && input.run && recorded === lv02Trials(job)[j.answer.replicate - 1]) {
    await approve(e, input.run, j.answer.answer);
  }
  const report = await evaluating;
  // T103h (ADR-441): each fixture command's environment names (FIX.8's `testEnvironment`), for AC8.
  send({ t: "report", report, sent: tally.sent, commands: f.names });
}

/** The approval aim's hold, in milliseconds: its kill comes at once, so only a child nobody kills waits it out. */
const HOLD_MS = 10_000;
/**
 * The approval aim (T103a): at the commit of the aimed run's `authority.approval.requested`, read from the
 * store's commit notifications (T94j's `answered` form), while the run waits at its ask: one line, naming
 * the asked effect's tool. The kill lands at the ask's wait.
 *
 * It holds as the other aims do (FIX.23; ADR-456): while the request is the run's last record, the process
 * blocks once the line is written, so the run commits nothing more before the kill. The line cannot stay
 * queued behind the block: the job's grant of the step's request shows it has read all that came before,
 * and only that step's few short lines came since, so the channel takes this one at once. A child nobody
 * kills goes on after `HOLD_MS`. CELL-02c's third trial (`parks`) goes on to park, and is not held.
 */
function watchAsk(
  input: EngineInput,
  e: Captured,
  runs: ReadonlyMap<number, contracts.RunRef>,
  tally: GateTally,
) {
  const store = e.composition.store();
  let fired = false;
  const off = store.ok
    ? store.value.ledger.onCommit((wake) => {
        const run = runs.get(input.job?.aimAt ?? 0);
        if (
          fired ||
          run === undefined ||
          (wake.stream as { ref?: contracts.RunRef }).ref?.run !== run.run
        ) {
          return;
        }
        void eventsOf(e, run).then((rs) => {
          const ask = rs.find((x) => x.kind === "authority.approval.requested");
          if (ask && !fired) {
            fired = true;
            off?.();
            const intended = rs.filter((x) => x.kind === "effects.effect.intended").at(-1);
            void at(input, tally, {
              asked: (intended?.payload as { tool?: { id?: string } }).tool?.id,
            });
            if (rs.at(-1) === ask && input.job?.parks === undefined) {
              Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, HOLD_MS);
            }
          }
        });
      })
    : undefined;
}
/**
 * The resuming child's answer to `run`'s pending approval, `approve`, through the engine's public path
 * (`approvals/list`, then `approvals/answer` with the view's binding). The sweep's takeover resumes the
 * killed run into its approval wait (`resumeApprovals`), so the answer waits until the view offers
 * `approve` (the engine holds the run again) or reads `route_unavailable` (it does not, and the answer
 * takes the run over: F7's held mediator). Bounded: at most a minute of 50 ms reads of the listing.
 */
async function approve(e: Captured, run: contracts.RunRef, answer: "approve" | "deny" = "approve") {
  const session = sessionOf(e);
  type View = {
    readonly approval: string;
    readonly binding: string;
    readonly state?: string;
    readonly controls?: {
      readonly approve?: boolean;
      readonly deny?: boolean;
      readonly reason?: string;
    };
  };
  const open = (v: View) =>
    v.controls?.[answer] === true || v.controls?.reason === "route_unavailable";
  let view: View | undefined;
  for (let n = 0; n < 1_200 && !view; n += 1) {
    const listed = await session.approvals.list({ run } as never);
    const views =
      listed.kind === "result" ? (listed.value as { approvals?: View[] }).approvals : [];
    view = views?.find((v) => v.state === "pending" && open(v));
    await new Promise((resolve) => setTimeout(resolve, view ? 0 : 50));
  }
  const answered = view
    ? await session.approvals.answer({
        operationId: `op-${crypto.randomUUID()}`,
        approval: view.approval,
        binding: view.binding,
        answer,
      } as never)
    : undefined;
  const value = answered?.kind === "result" ? (answered.value as { class?: string }) : {};
  send({ t: "answered", approval: view?.approval, class: value.class });
}

/**
 * FIX.23 (ADR-456): resumes a killed `run` that had parked at its ask before the kill. The start-up sweep
 * takes no such run, and this engine lists no approval of a run it has never driven, so without this the
 * answer would wait for a listing that never comes. A run killed at its request's commit is the sweep's.
 */
async function resumeParked(e: Captured, run: contracts.RunRef) {
  if ((await eventsOf(e, run)).at(-1)?.kind === "ledger.run.suspended") {
    void resumed(e, run);
  }
}
/**
 * FIX.23 (ADR-456): `run`'s pending approval approved once, at the last record the start-up sweep's
 * takeover commits before it leaves the run at its ask: the binding of the last context the killed run had
 * bound, from the store's commit notification. The engine still holds the run then, as its broker closes,
 * and `approve`'s 50 ms reads miss that span; so the view is read before it. Bounded as `approve` is.
 */
async function approveEarly(e: Captured, run: contracts.RunRef) {
  const session = sessionOf(e);
  type View = { readonly approval: string; readonly binding: string };
  let view: View | undefined;
  for (let n = 0; n < 1_200 && !view; n += 1) {
    const listed = await session.approvals.list({ run } as never);
    view =
      listed.kind === "result" ? (listed.value as { approvals?: View[] }).approvals?.[0] : view;
    await new Promise((resolve) => setTimeout(resolve, view ? 0 : 5));
  }
  const store = e.composition.store();
  if (!view || !store.ok) {
    throw new Error("the killed run's approval is not listed");
  }
  await new Promise<void>((resolve) => {
    const contexts = (kinds: string[]) => kinds.filter((k) => k === "flow.context.bound").length;
    const look = async () => {
      const kinds = (await eventsOf(e, run)).map((x) => x.kind);
      const at = kinds.indexOf("ledger.run.resumed");
      if (at > 0 && contexts(kinds.slice(at)) === contexts(kinds.slice(0, at))) {
        off();
        resolve();
      }
    };
    const off = store.value.ledger.onCommit(() => void look());
    void look();
  });
  const answered = await session.approvals.answer({
    operationId: `op-${crypto.randomUUID()}`,
    approval: view.approval,
    binding: view.binding,
    answer: "approve",
  } as never);
  const value = answered.kind === "result" ? (answered.value as { class?: string }) : {};
  send({ t: "answered", approval: view.approval, class: value.class });
}

/** T103b: `runs/resume` of `run` at its head through this engine's session (T103's P1 form): its answer. */
async function resumed(e: Captured, run: contracts.RunRef) {
  const got = await sessionOf(e).runs.get({ run } as never);
  const expectedHead = got.kind === "result" ? (got.value as { head: unknown }).head : undefined;
  const at = { operationId: `op-${crypto.randomUUID()}`, run, expectedHead };
  const head = async () => (await eventsOf(e, run)).at(-1)?.seq;
  const before = await head();
  const r = await sessionOf(e).runs.resume(at as never);
  const v = r.kind === "result" ? (r.value as Started) : undefined;
  // T103d: the run's last position before and after the request (INJ-02i's `parked` and `closed`, INJ-02l's `held`).
  return { answer: v?.class ?? r.kind, refusal: v?.refusal?.code, heads: [before, await head()] };
}
/** T103d (INJ-02i): `runs/cancel` of the driven `run` under current authority, then its terminal, bounded. */
async function cancelled(e: Captured, run: contracts.RunRef) {
  const at = { operationId: `op-${crypto.randomUUID()}`, run, reason: "T103d: INJ-02i's cancel" };
  const a = await sessionOf(e).runs.cancel(at as never);
  let end: string | undefined;
  for (let n = 0; n < 600 && end === undefined; n += 1) {
    end = (await eventsOf(e, run)).find((x) => RUN_ENDS.includes(x.kind))?.kind;
    await new Promise((resolve) => setTimeout(resolve, end ? 0 : 100));
  }
  const v = a.kind === "result" ? (a.value as Started) : undefined;
  return { answer: v?.class ?? a.kind, refusal: v?.refusal?.code, end };
}
/**
 * T103e (ADR-438; CELL-02c): replicate `r`'s subject started as `evals`' runner starts it (its operation,
 * the configuration's definition and the case's instruction as its task), so a later runner's start of the
 * trial replays it. Asked again, bounded, while the start-up sweep runs (`sweep_pending`) or before the
 * walk has bound its trials (`eval_operation_unmapped`); each refused ask appends nothing.
 */
async function startTrial(e: Captured, job: Lv01Job, r: number) {
  const data = CASE_SET.cases.find((c) => c.id === job.case) as
    { instruction?: string } | undefined;
  const task = { parts: [{ kind: "text", text: data?.instruction ?? "" }] };
  const params = { operationId: lv02Trials(job)[r - 1], definition: EVAL_CONFIG.definition, task };
  const codes: (string | undefined)[] = [];
  for (let n = 0; n < 600; n += 1) {
    const s = await sessionOf(e).runs.start(params as never);
    const v = s.kind === "result" ? (s.value as Started) : undefined;
    codes.push(v?.refusal?.code ?? v?.class ?? s.kind);
    if (!["sweep_pending", "eval_operation_unmapped"].includes(codes.at(-1) ?? "")) {
      return { replicate: r, run: v?.receipt?.result?.run, answers: [...new Set(codes)] };
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return { replicate: r, answers: [...new Set(codes)] };
}
/**
 * T103e (CELL-02c): `run`'s standing as `ledger`'s sweeper lists it (a read: its `resume` is never
 * called), its approvals as `approvals/list` shows them, and its head.
 */
async function standing(e: Captured, run: contracts.RunRef) {
  const store = e.composition.store();
  if (!store.ok) {
    return {};
  }
  const resume = async () => ({ kind: "refused", code: "read_only" }) as const;
  const listed = await ledger.createSweeper({ ledger: store.value.ledger, resume }).list();
  const views = await sessionOf(e).approvals.list({ run } as never);
  const approvals =
    views.kind === "result" ? (views.value as { approvals?: unknown[] }).approvals : [];
  const head = (await eventsOf(e, run)).at(-1);
  const s = listed.find((x) => x.run.run === run.run);
  const open = listed.map((x) => x.run.run);
  const last = [head?.kind, (head?.payload as { waits?: unknown[] } | undefined)?.waits?.length];
  return {
    standing: s?.standing,
    waits: s?.waits,
    approvals,
    head: [head?.seq, head?.hash],
    open,
    last,
  };
}
/** T103b: this engine's answer to a `runs/cancel` of `run`: a superseded holder's is a typed refusal, appending nothing. */
async function driven(e: Captured, run: contracts.RunRef) {
  const at = { operationId: `op-${crypto.randomUUID()}`, run, reason: "T103b: is it driven here" };
  const a = await sessionOf(e).runs.cancel(at as never);
  const v = a.kind === "result" ? (a.value as Started) : undefined;
  return v?.refusal?.code ?? v?.class ?? a.kind;
}
/**
 * T103b's second engine process (ADR-435): a composition on the job world's home in T101c's HOST form
 * (`hostEngine`: `HOST_KEY`'s fake value alone imported, an in-process transport answering nothing),
 * which appends model-free records, one scripted run per operation of `input.ops`, while the job's runs
 * write. `hostEngine` writes the HOST-only user layer; the job's own is put back once this composition has
 * read it, before any later job child starts. It reports each run, how many other run streams moved
 * while it wrote, what it imported and how many requests its transport was asked. With `input.overlaps`
 * (T105b, ADR-455) its second operation waits, bounded, until another run stream has moved.
 */
async function write(input: EngineInput, names: string[]): Promise<void> {
  const f = fixtureDeps(JOB);
  const w = jobWorld(input.root);
  const deps: Lv01Deps = { ...f.deps, world: w };
  const layout = deployment.defaultLayout(w.host.facts());
  const root = `${layout.ok ? evalRoot(layout.value) : w.root}/subjects/lv02-writer`;
  mkdirSync(root, { recursive: true });
  const user = policyPath(w, "user");
  const kept = existsSync(user) ? readFileSync(user) : undefined;
  const [imported, none] = [[] as string[], model.replayExchanges([])];
  let sent = 0;
  const fetch: typeof globalThis.fetch = (u, i) => ((sent += 1), none.fetch(u, i));
  const run = hostRun(deps, root);
  const e = await hostEngine(
    deps,
    { fetch, run },
    jobDefinition(deps, CEILING),
    Date.UTC(2026, 0, 1),
    imported,
  );
  if (kept) {
    writeFileSync(user, kept);
  }
  const live = e.composition.store();
  const heads = async () => {
    const out = new Map<string, number>();
    for (const s of live.ok ? await live.value.store.streams() : []) {
      const state = s.kind === "run" && live.ok ? await live.value.store.state(s) : undefined;
      if (state) {
        out.set(
          (s.ref as contracts.RunRef).run,
          state.head.kind === "committed" ? state.head.seq : 0,
        );
      }
    }
    return out;
  };
  const before = await heads();
  const mine = new Set<string>();
  const moved = async () =>
    [...(await heads())].filter(([r, seq]) => !mine.has(r) && seq !== (before.get(r) ?? 0)).length;
  const [runs, answers]: [contracts.RunRef[], unknown[]] = [[], []];
  for (const op of input.ops ?? []) {
    // T103d (ADR-437; worker ruling 3): asked again while this composition's own start-up sweep runs.
    const s = await pastSweep(
      () => sessionOf(e).runs.start({ operationId: op, definition: { tag: "coding" } } as never),
      (x) => (x.kind === "result" ? (x.value as Started).refusal?.code : undefined),
    );
    const v = s.kind === "result" ? (s.value as Started) : undefined;
    const ref = v?.receipt?.result?.run;
    answers.push([v?.class ?? s.kind, v?.refusal?.code]);
    for (
      let n = 0;
      ref && n < 600 && !(await eventsOf(e, ref)).some((x) => RUN_ENDS.includes(x.kind));
      n += 1
    ) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    if (ref) {
      runs.push(ref);
      mine.add(ref.run);
    }
    if (input.overlaps && answers.length === 1) {
      send({ t: "first" });
      for (const end = Date.now() + SWEEP_WAIT_MS; (await moved()) === 0 && Date.now() < end;) {
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
    }
  }
  send({ t: "wrote", runs, answers, moved: await moved(), imported, sent, names });
}
