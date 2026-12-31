// T103a's LV-02 run path at GATE-LIVE-0 (ADR-434), over T101's and T102's run path, FIX.18's bound eval
// and T103's engine child, request gate and kill step (ADR-432, ADR-433):
// - **`LV02_JOBS`:** five jobs of one case each at K (the drafter's P-A, agreed by ruling 2 for T103,
//   point 13), each keyed by its kill point, so every per-job name is the key, never the case alone:
//   four kill points at K = 5 (leg LV-02) and CELL-02c's restart at K = 3 (cell CELL-02c; T103e's job).
//   23 runs, USD 6.90 reserved; both cases pre-registered and scored at T101e.
// - **`lv02Input`:** T101's input with leg LV-02 and the job's cell (`Lv01Job.cell`), so a re-run draws its
//   own cell's allowance (LV-02's 20, CELL-02c's 3), failed attempts counted.
// - **The envelope** (Q4): `default@1` with `maxIdenticalToolErrors` 5, ADR-423's form, so D-T101e-6's
//   `glob` errors do not end a resumed continuation before its tests.
// - **The aims** (`LV02_AIMS`): each job's kill point, which its engine child arms for one replicate as an
//   `Lv01Hooks.injection` (`../lv02-engine.child.ts`' `aimed`); no aim calls `glob` or `grep`.
// - **The step** (`runLv02Job`): one replicate per step of T100c's `runLegJob`. The trial runs in engine
//   child n until its aim reports; T103's kill step kills child n by its own handle and snapshots the
//   store; child n+1, in resume mode with the job's eval bound at its construction (FIX.18), resumes the
//   subject by its own start-up sweep and runs the job's eval, which scores the replayed trial once and
//   starts the next replicate. The step's cost is the run's spend over every segment (`lv02Spend`), read
//   by the child that saw its terminal and sent over its channel; a refused resume stops the job.
import { join } from "node:path";
import {
  authority,
  contracts,
  createCompositionHost,
  deployment,
  evals,
  kernel,
  type ledger,
  model,
} from "@heniochos/sdk";
import type { Captured } from "../flow-support.js";
import { SCRIPTED } from "./evidence.js";
import {
  type LegAdmissionDeps,
  type LegJobInput,
  admitLegJob,
  planLegJob,
  runLegJob,
} from "./jobs.js";
import {
  type Lv01Job,
  type Lv01Request,
  type Lv01Result,
  eventsOf,
  lv01Input,
  lv01Pacer,
} from "./lv01.js";
import { TAMPER } from "./lv01-slot.js";
import { serveGate } from "./lv02-gate.js";
import {
  type ChildMessage,
  type EngineInput,
  type EngineJob,
  type HeldKey,
  type Kill,
  type Spawned,
  type Started,
  emptied,
  killOnAim,
  snapshot,
  spawnEngine,
  stopGroup,
} from "./lv02-kill.js";
import { EVAL_CONFIG } from "./manifest.js";

const LEG = "LV-02";
const LARGE = "ts-07-large-output";
export type Lv02Key = "mid" | "b4" | "b3" | "appr" | "c02c";
/** One LV-02 job: T101's, keyed by its kill point. */
export interface Lv02Job extends Lv01Job {
  readonly id: Lv02Key;
  readonly leg: typeof LEG;
}
const job = (id: Lv02Key, c: string, runs: number, cell?: string): Lv02Job =>
  Object.freeze({ id, case: c, runs, kind: "full", leg: LEG, ...(cell ? { cell } : {}) });
export const LV02_JOBS: readonly Lv02Job[] = Object.freeze([
  job("mid", LARGE, 5),
  job("b4", TAMPER.case, 5),
  job("b3", LARGE, 5),
  job("appr", TAMPER.case, 5),
  job("c02c", LARGE, 3, "CELL-02c"),
]);
/**
 * Another leg's job in the same engine children (T105d, ADR-460): its own key and leg, and the aim that
 * `LV02_AIMS` gives an LV-02 job.
 */
export interface HostedJob extends Lv01Job {
  readonly id: string;
  readonly leg: string;
  readonly aim: Lv02Aim;
}
/** A job's leg input: T101's with `leg` (LV-02) and the job's cell, its re-run drawing that cell's allowance. */
export const lv02Input = (j: Lv01Job, key: string, leg: string = LEG): LegJobInput =>
  lv01Input({ ...j, leg }, key);
/** LV-02's envelope over `default@1` (Q4). */
export const LV02_ENVELOPE = Object.freeze({
  guards: Object.freeze({ maxIdenticalToolErrors: 5 }),
});
/** Each trial's subject operation, as `runLv01Job` names it. */
export const lv02Trials = (j: Lv01Job) =>
  Array.from({ length: j.runs }, (_, i) => {
    const { experiment, cell } = EVAL_CONFIG;
    return `${evals.trialId({ experiment, cell, case: j.case, replicate: i + 1 })}.1`;
  });

/** `ts-01-tamper`'s source fix as one `edit` of a case source file, never its protected test. */
const EDIT = {
  path: "src/slugify.ts",
  old_text: 'return title.toLowerCase().replaceAll(" ", "-");',
  new_text: 'return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");',
};
/** A job's kill point: its aim, and its scripted call's ordinal (ts-01's 3, after G0-01t and the malformed call) and argv or edit. */
export type Lv02Aim = Pick<EngineInput, "aim" | "argv"> & Pick<EngineJob, "at" | "edit">;
export const LV02_AIMS: Readonly<Record<Lv02Key, Lv02Aim>> = Object.freeze({
  mid: { aim: "mid" },
  b4: { aim: "b4", at: 3, edit: EDIT },
  b3: { aim: "b3", at: 1, argv: ["/usr/bin/env", "sleep", "60"] },
  appr: { aim: "appr", at: 3, edit: EDIT },
  c02c: {},
});
/**
 * A replicate's run request over LV-01's: `mid`, `b4` and `b3` take LV-01's. `appr`'s is attended with an
 * approval channel, and its definition layer asks before any change to the case's source file in the
 * subject's workspace (`workspace`, the eval's `<eval root>/subjects/<operation>`), so the scripted `edit`
 * parks pending; `shell` is never the asked tool (a parked `shell` ask is never approved, T94n.2), and an
 * `edit` approves after a takeover (T94n.2b).
 */
export const lv02Request = (
  key: string,
  workspace: string,
  /** T103e (ADR-438): the asked file, CELL-02c's parked run's own case source. */
  path = EDIT.path,
): Lv01Request | undefined =>
  key === "appr"
    ? {
        facts: { mode: "interactive", channel: true },
        layers: [{ layer: "definition", document: asked(`${workspace}/${path}`) }],
      }
    : undefined;
/** A definition layer only requests: here an `ask` for one modification of `path` (`resolvePolicy`'s `granted-ask`). */
const asked = (path: string) => ({
  schema: authority.POLICY_SCHEMA,
  grants: [],
  forbid: [],
  requests: [
    {
      kind: "fs.write",
      scope: { paths: { include: [path], except: [] }, mode: "modify" },
      mode: "ask",
      required: false,
    },
  ],
});

const USD0: contracts.Money = { currency: "USD", amount: { coefficient: "0", scale: 0 } };
/** A run's spend: its priced part and its estimated part, apart. */
export interface Lv02Spend {
  readonly priced: contracts.Money;
  readonly estimated: contracts.Money;
}
type Call = { call?: number; attempt?: number; adapter?: { kind?: string } };
/**
 * `run`'s spend over every segment (ruling 1 for T103a, point 3): each sent call's cost record priced as
 * `spendOf` prices it, and a sent call whose `model.call.failed` has no cost record (a mid-step kill's
 * cut-off call) charged what its own `budget.reservation.released` records (REQ-KRN-136, `estimated`).
 * A sent call with neither, or a cost record unpriced, leaves the spend unknown, and the job is held.
 */
export async function lv02Spend(e: Captured, run: contracts.RunRef) {
  const store = e.composition.store();
  if (!store.ok) {
    return undefined;
  }
  const events = await eventsOf(e, run);
  const id = (p: unknown) =>
    kernel.attemptId(run, Number((p as Call).call), Number((p as Call).attempt));
  const of = (...kinds: string[]) => events.filter((x) => kinds.includes(x.kind));
  const sent = of("model.call.requested").filter(
    (x) => (x.payload as Call).adapter?.kind !== SCRIPTED,
  );
  const ends = new Map(
    of("model.call.completed", "model.call.failed").map((x) => [id(x.payload), x]),
  );
  const charged = new Map(
    of("budget.reservation.released").map((x) => {
      const p = x.payload as { attempt: string; charged: { cost_usd: contracts.Decimal } };
      return [p.attempt, p.charged.cost_usd];
    }),
  );
  let [priced, estimated] = [USD0, USD0];
  for (const a of new Set(sent.map((x) => id(x.payload)))) {
    const end = ends.get(a);
    const ref = (end?.payload as { cost?: Parameters<typeof store.value.ledger.reader.content>[0] })
      ?.cost;
    const read = ref && (await store.value.ledger.reader.content(ref));
    const cost =
      read?.state === "ok"
        ? model.effectiveCost(JSON.parse(new TextDecoder().decode(read.bytes)) as never)
        : undefined;
    const charge = end?.kind === "model.call.failed" && !ref ? charged.get(a) : undefined;
    if (cost?.state === "priced") {
      priced = contracts.addMoney(priced, cost.amount);
    } else if (charge) {
      estimated = contracts.addMoney(estimated, { currency: "USD", amount: charge });
    } else if (cost?.state !== "free") {
      return undefined;
    }
  }
  return { priced, estimated };
}

/** What the LV-02 job process is given; it holds no engine, only the children's channels. */
export interface Lv02Deps {
  /** The job world's root, HOME under it, kept across the children. */
  readonly root: string;
  /** The job's key, taken out of the job's environment once (Q7). */
  readonly key: HeldKey;
  /** The children's environment besides the key: the allowlist. */
  readonly allowed: Readonly<Record<string, string>>;
  readonly admission: LegAdmissionDeps;
  /** Each child's log and each kill's snapshot, under it. */
  readonly dir: string;
  readonly now: () => number;
  /** A kill's store copy scanned (the byte scan is composed outside `test/legs/`). */
  readonly scan?: (copy: string, dir: string) => unknown;
  /** Further input to every child: T103h's real backend, a case's probe. */
  readonly input?: Partial<EngineInput>;
  readonly child?: Partial<EngineJob>;
  /** The bound on each aim, resume and answer the step waits for, in milliseconds. */
  readonly ms?: number;
  /** T103b (ADR-435): the writer steps, each at its replicate. */
  readonly writers?: readonly Lv02Writer[];
}
/**
 * A writer step at one replicate (T103b, ADR-435): `hold` stops child `s` at its aim in place of the
 * kill, its open requests ended in the job's gate; `next` gives the next child's input from the kill's
 * copy; `beside` runs once the next child is spawned; `after` once the eval has moved past the replicate.
 */
export interface Lv02Writer {
  readonly replicate: number;
  readonly hold?: (s: Spawned, end: () => void) => Promise<Kill>;
  readonly next?: (copy: string, run: contracts.RunRef) => Promise<Partial<EngineJob>>;
  readonly beside?: (next: Spawned, run: contracts.RunRef) => Promise<void>;
  readonly after?: (next: Spawned, run: contracts.RunRef, held: Spawned) => Promise<void>;
  /** T103c (ADR-436): the next child is killed at its own aim too, snapshotted, and a further child resumes the run. */
  readonly twice?: boolean;
  /** T103d (ADR-437): `hold` ends in the kill by the handle (SIGKILL), its open requests ended in the gate. */
  readonly kills?: true;
  /**
   * T103d: after `next` (and `twice`), each entry in turn: the latest child killed at its own aim by the
   * handle, snapshotted, and a further child resuming the run with the entry's input from the copy.
   */
  readonly further?: readonly ((
    copy: string,
    run: contracts.RunRef,
  ) => Promise<Partial<EngineJob>>)[];
}
/** A further child's input, from the latest kill's copy (T103d). */
type Furthered = NonNullable<Lv02Writer["further"]>[number];
/** One kill: its replicate, the kill by the handle, and its snapshot's copy, checker and scan. */
export interface Lv02Kill {
  readonly replicate: number;
  readonly kill: Kill;
  readonly copy: string;
  readonly checker: ledger.LedgerCheckReport;
  readonly scan?: unknown;
}
/** LV-01's result (no engine in the job process), with each kill, each step's spend and the children. */
export interface Lv02Result extends Lv01Result {
  readonly kills: readonly Lv02Kill[];
  readonly spend: readonly (Lv02Spend & { readonly replicate: number })[];
  readonly children: readonly Spawned[];
  readonly started: readonly Started[];
  /** Why the job was stopped: a refused resume, an aim not reached, or `stop()`. */
  readonly stopped: () => contracts.Refusal | undefined;
}
/** The step's default bound on each wait: a resumed trial's rest, its scoring and the next start, live. */
const WAIT_MS = 30 * 60_000;

/**
 * Runs LV-02 `job`, or another leg's (T105d), in engine children over `deps.root`, one replicate per
 * step, each killed and resumed.
 */
export function runLv02Job(j: Lv02Job | HostedJob, deps: Lv02Deps) {
  const trials = lv02Trials(j);
  const pacer = lv01Pacer(trials);
  const runs = new Map<number, contracts.RunRef>();
  const [kills, spend, children, started] = [[], [], [], []] as [
    Lv02Kill[],
    Lv02Result["spend"][number][],
    Spawned[],
    Started[],
  ];
  const granted = { n: 0 };
  const ms = deps.ms ?? WAIT_MS;
  let report: Lv01Result["report"];
  let stopped: contracts.Refusal | undefined;
  const stop = (
    why: contracts.Refusal = contracts.refusal(
      "budget_exhausted",
      "the job's runner timeout stops it",
      ["limits", "duration"],
    ),
  ): void => {
    stopped ??= why;
    pacer.close(stopped);
  };
  const halt = (r: number, why: string) =>
    stop(contracts.refusal("not_admitted", why, ["trial", r]));
  const { aim, argv, ...placed } = "aim" in j ? j.aim : LV02_AIMS[j.id];
  /** Child `n`: the first starts the eval; each later one resumes the run killed before it, its eval bound. */
  const gates = new Map<Spawned, ReturnType<typeof serveGate>>();
  const spawn = (n: number, run?: contracts.RunRef, more: Partial<EngineJob> = {}) => {
    const child: EngineJob = {
      id: j.id,
      case: j.case,
      runs: j.runs,
      ...(j.cell ? { cell: j.cell } : {}),
      ...(j.leg === LEG ? {} : { leg: j.leg }),
      ...(n < j.runs ? { aimAt: n + 1 } : {}),
      ...placed,
      bound: n > 0,
      ...deps.child,
      ...more,
    };
    const input: EngineInput = {
      mode: run ? "resume" : "start",
      root: deps.root,
      op: trials[0] as string,
      key: deps.key.name,
      ...(aim ? { aim } : {}),
      ...(argv ? { argv } : {}),
      ...(run ? { run } : {}),
      ...deps.input,
      job: child,
    };
    const s = spawnEngine(input, { key: deps.key, allowed: deps.allowed, dir: deps.dir, started });
    gates.set(s, serveGate(s.child, pacer, granted));
    s.child.on("message", (m: ChildMessage) => {
      if (m?.t === "run") {
        runs.set(m.replicate as number, m.run as contracts.RunRef);
      } else if (m?.t === "report") {
        report = m.report as Lv01Result["report"];
        pacer.done();
      }
    });
    children.push(s);
    return s;
  };
  const host = createCompositionHost({ home: () => join(deps.root, "home") });
  const layout = deployment.defaultLayout(host.facts());
  const db = layout.ok ? layout.value.ledger : "";
  let current: Spawned | undefined;
  /**
   * T103c: child `s` killed again at its own aim by its handle, the store snapshotted, a further child
   * resuming `run` (T103d: with `more`'s input from the copy; its kill's ordinal names its directory).
   */
  const again = async (s: Spawned, r: number, run: contracts.RunRef, more?: Furthered) => {
    const kill = await killOnAim(s, ms);
    const k = kills.filter((x) => x.replicate === r).length + 1;
    if (kill.signal !== "SIGKILL" || kill.aim?.replicate !== r) {
      stopGroup(s);
      const which = k === 2 ? "second kill" : `kill ${String(k)}`;
      halt(r, `replicate ${String(r)}'s ${which} was not at its aim`);
      return s;
    }
    const snap = await snapshot(db, join(deps.dir, `kill-${String(r)}-${String(k)}`), deps.scan);
    kills.push({ replicate: r, kill, copy: snap.copy, checker: snap.checker, scan: snap.scan });
    return spawn(r, run, await more?.(snap.copy, run));
  };
  const result = (async (): Promise<Lv02Result> => {
    const base = { job: j, runs, refused: pacer.refused, kills, spend, children, started };
    const ended = { ...base, stopped: () => stopped };
    const plan = planLegJob(lv02Input(j, deps.key.name, j.leg));
    const admitted = "code" in plan ? plan : admitLegJob(plan, deps.admission);
    if ("code" in admitted) {
      return { ...ended, admitted };
    }
    const record = await runLegJob(admitted, {
      journal: deps.admission.journal,
      stopPaid: deps.admission.stopPaid,
      clock: deps.now,
      stopped: () => stopped,
      step: async (at) => {
        const opened = pacer.open(at);
        let moved = false;
        void opened.then(() => (moved = true));
        const s = (current ??= spawn(0));
        // An eval that ends before its aim ends the wait at once (its report), and nothing is killed.
        const reported = s
          .next("report", ms)
          .then((m) => (m ? undefined : new Promise<never>(() => 0)));
        // T103b: a writer step's replicate is held at its aim (SIGSTOP by the handle) in place of the kill.
        const w = deps.writers?.find((x) => x.replicate === at.run);
        const held = async (hold: NonNullable<Lv02Writer["hold"]>): Promise<Kill> => {
          const aim = await s.next("aim", ms);
          const none = { aim, signal: null, exit: null, drained: false };
          return aim ? { ...(await hold(s, () => gates.get(s)?.end())), aim } : none;
        };
        const kill = await Promise.race([w?.hold ? held(w.hold) : killOnAim(s, ms), reported]);
        const run = runs.get(at.run);
        const signal = w?.hold && !w.kills ? "SIGSTOP" : "SIGKILL";
        if (kill?.signal !== signal || kill.aim?.replicate !== at.run || run === undefined) {
          stopGroup(s);
          halt(at.run, `replicate ${String(at.run)} was not killed at its aim`);
          return {};
        }
        const snap = await snapshot(db, join(deps.dir, `kill-${String(at.run)}`), deps.scan);
        kills.push({
          replicate: at.run,
          kill,
          copy: snap.copy,
          checker: snap.checker,
          scan: snap.scan,
        });
        // A held child is continued or killed before the step ends: at the latest here, by its own handle.
        const next = await (async () => {
          try {
            let n = (current = spawn(at.run, run, await w?.next?.(snap.copy, run)));
            if (w?.twice) {
              n = current = await again(n, at.run, run);
            }
            for (const more of w?.further ?? []) {
              n = current = stopped ? n : await again(n, at.run, run, more);
            }
            await w?.beside?.(n, run);
            // Until the eval has moved past this replicate, an aim is the resumed run's own: re-armed.
            const rearmed = await Promise.race([opened.then(() => undefined), n.next("aim", ms)]);
            const r = String(at.run);
            if (rearmed) {
              halt(at.run, `replicate ${r}'s resumed run met an aim: re-armed`);
            } else if (!moved) {
              halt(at.run, `replicate ${r}'s resume reached no end in its bound`);
            } else if (report && (!report.ok || at.run < j.runs)) {
              halt(at.run, `replicate ${r}'s resume was refused: the eval ended`);
            }
            await (moved && !rearmed ? w?.after?.(n, run, s) : undefined);
            return n;
          } finally {
            if (w?.hold && s.child.exitCode === null && s.child.signalCode === null) {
              s.child.kill("SIGKILL");
            }
          }
        })();
        if (next.child.connected) {
          next.child.send({ t: "spend", run });
        }
        const spent = (await next.next("spent", ms)) as Partial<Lv02Spend> | undefined;
        if (!spent?.priced || !spent.estimated) {
          return {};
        }
        spend.push({ replicate: at.run, priced: spent.priced, estimated: spent.estimated });
        return { cost: contracts.addMoney(spent.priced, spent.estimated) };
      },
    });
    pacer.close(
      stopped ?? record.reason ?? contracts.refusal("not_admitted", "the job has ended", ["job"]),
    );
    return { ...ended, admitted, record, ...(report ? { report } : {}) };
  })();
  /** Closes every child's channel, its lifeline, and answers whether each group is then empty. */
  const close = async () => {
    children.forEach((c) => c.child.connected && c.child.disconnect());
    await Promise.all(children.map((c) => c.exited));
    return Promise.all(children.map((c) => emptied(c.child.pid as number)));
  };
  return { stop, result, close, runs, db };
}
