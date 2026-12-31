// T105d's CELL-10b job (ADR-460; REQ-KRN-616, REQ-KRN-617): `ts-04-verify-retry`'s never-passing variant,
// killed after its first failed round and resumed, in T103's engine child, so its attempts read finite
// and not replenished by the restart. Offline: T44's exchanges, the fixture backend with egress denied.
// - **The `retry` aim** (`retryAim`): `mid`'s point (ADR-434: after `model.call.requested` and its
//   reservation, before the transport) on the first request after the run's first failed round. The round
//   is read from the run's committed records at the store's commit notifications, never from the gate.
// - **The variant** (`variantSet`, `withFailing`): T100a's case, which is not in `CASE_SET`, read by the
//   child for its files, its eval and its fixture placements, whose test command answers a failing receipt.
// - **The job** (`runC10b`): `runLv02Job` over LV-10's `c10b`, in its own cell, each child re-attaching the
//   recorded placement, so the resumed run judges its remaining rounds at fixture as a live one does.
// - **The readings** (`attemptsOf`, `attemptHolds`): the rounds on each side of the restart, the bound and
//   the end, each from the run's own records; `accountIn`, the run's account for T105a's check.
import { type contracts, type contractsCompute, type evals, ledgerSqlite } from "@heniochos/sdk";
import type { Captured } from "../flow-support.js";
import { SCOPE } from "../support.js";
import {
  CASE_SET,
  RECEIPT_KEY,
  REWARD_FILES,
  REWARD_KEY,
  SEEDED_MATERIAL,
} from "./cases/case-set.js";
import type { Injection, RunSandbox } from "./driver.js";
import { eventsOf } from "./lv01.js";
import { type HostedJob, type Lv02Deps, runLv02Job } from "./lv02.js";
import { LV10_JOBS, type Lv10Job } from "./lv10.js";

type Records = readonly contracts.EventEnvelope[];

/** A round the run's gate judged, as its `verify.task.verdict` records it. */
export interface Round {
  readonly seq: number;
  readonly kind: string;
  readonly round?: number;
  readonly rounds?: number;
  readonly blocked?: string;
}
/** Every round `rs` records, in order: each task verdict's decision over at least one verdict. */
export const roundsIn = (rs: Records): Round[] =>
  rs
    .filter((x) => x.kind === "verify.task.verdict")
    .map((x) => ({ x, p: x.payload as { decision: Omit<Round, "seq">; verdicts: unknown[] } }))
    .filter(({ p }) => p.verdicts.length > 0)
    .map(({ x, p }) => ({ seq: x.seq, ...p.decision }));

/** What the aim reads of its run: each commit's notification, and the committed records. */
export interface RoundSource {
  /** Calls `wake` after each commit to the run; answers its unsubscribe. */
  readonly onCommit: (wake: () => void) => () => void;
  readonly records: () => Promise<Records>;
}
/** `run`'s source over `e`'s store. */
export function roundsOf(e: Captured | undefined, run: contracts.RunRef | undefined): RoundSource {
  const store = e?.composition.store();
  if (!e || !run || !store?.ok) {
    throw new Error("the aimed run is not in the engine's store");
  }
  return {
    onCommit: (wake) =>
      store.value.ledger.onCommit((w) => {
        if ((w.stream as { ref?: contracts.RunRef }).ref?.run === run.run) {
          wake();
        }
      }),
    records: () => eventsOf(e, run),
  };
}
const firstFailed = (rs: Records) => roundsIn(rs).find((x) => x.kind === "retry");
/**
 * The `retry` aim's wrapper: a request's `start` calls `hold` with the run's first failed round once that
 * round is committed, and passes on before it. The aim is armed by the round's commit notification alone.
 * A request that arrives first is held until the notification does, never on a timer.
 */
export function retryAim(
  source: RoundSource,
  hold: (read: object, signal?: AbortSignal) => Promise<never>,
): NonNullable<Injection["wrap"]> {
  const armed = new Promise<Round>((resolve, reject) => {
    const off = source.onCommit(() => {
      source.records().then((rs) => {
        const round = firstFailed(rs);
        if (round) {
          off();
          resolve(round);
        }
      }, reject);
    });
  });
  return (client) => ({
    capabilities: (m, o) => client.capabilities(m, o),
    estimate: (q) => client.estimate(q),
    async *stream(request, call, options) {
      for await (const event of client.stream(request, call, options)) {
        yield event;
        if (event.type === "start" && firstFailed(await source.records())) {
          await hold({ round: await armed }, options?.signal);
        }
      }
    },
  });
}

/** The variant cases of `SEEDED_MATERIAL`'s entry `id`, as a fixture in `CASE_SET`'s form. */
export const variantSet = (id: string): evals.BenchmarkFixture => ({
  ...CASE_SET,
  cases: (SEEDED_MATERIAL[id]?.variants ?? []).map((v) => v.case),
});
type Placed = contractsCompute.ExecHandle & { readonly files: Map<string, Uint8Array> };
const bytes = (value: unknown) => new TextEncoder().encode(`${JSON.stringify(value)}\n`);
/** What the variant's reporter answers when one check fails: its exit, its receipt and its reward file. */
const FAILED = {
  exit: { kind: "code", code: 1 },
  receipt: { [RECEIPT_KEY]: 1, assertions_failed: 1 },
  reward: { [REWARD_KEY]: 0, [RECEIPT_KEY]: 1 },
} as const;
/** `h` holding `tests`, its test command failing: the landed backend still runs, records and names it. */
function failing(h: Placed, tests: Readonly<Record<string, string>>): Placed {
  for (const [path, text] of Object.entries(tests)) {
    h.files.set(path, new TextEncoder().encode(text));
  }
  const exec: Placed["exec"] = async (command, request, options) => {
    const done = await h.exec(command, request, options);
    const argv = command.kind === "argv" ? command.argv : [];
    if (argv[0] !== "/usr/bin/env" || !("completion" in done)) {
      return done;
    }
    if (argv.includes(REWARD_FILES.json)) {
      h.files.set(REWARD_FILES.json, bytes(FAILED.reward));
    }
    const stdout = new Blob([bytes(FAILED.receipt)]).stream() as typeof done.stdout;
    return { ...done, stdout, completion: { ...done.completion, exit: FAILED.exit } };
  };
  return { ...h, exec };
}
/**
 * The fixture backend with `cases`' tests in each placement, their command failing (`withSources`' form,
 * under it). The landed backend holds `CASE_SET`'s tests alone and answers every test command as passed.
 */
export const withFailing =
  (made: RunSandbox, cases: evals.BenchmarkFixture): RunSandbox =>
  (r) => {
    const m = made(r);
    const tests = Object.fromEntries(cases.cases.flatMap((c) => Object.entries(c.tests.files)));
    const p = m.ok
      ? (m.value.provider as { setup: (...a: never[]) => Promise<Placed> } | undefined)
      : undefined;
    if (p) {
      const setup = p.setup.bind(p);
      p.setup = async (...a) => failing(await setup(...a), tests);
    }
    return m;
  };

const CELL = "CELL-10b";
/** CELL-10b's job as the engine children run it: LV-10's `c10b`, its aim `retry`. */
export const C10B: HostedJob = Object.freeze({
  ...(LV10_JOBS.find((j) => j.id === "c10b") as Lv10Job),
  aim: { aim: "retry" as const },
});
/**
 * Runs `c10b` in engine children, each on the variant and re-attaching. The child's own defaults are the
 * job's: reasoning `off`, USD 0.30 and `maxIdenticalToolErrors` 5 (`LV10_ENVELOPES.c10b`).
 */
export const runC10b = (deps: Lv02Deps): ReturnType<typeof runLv02Job> =>
  runLv02Job(C10B, { ...deps, child: { variant: CELL, reattach: true, ...deps.child } });

/** A killed and resumed run's attempts, read from its records and its kill's copy. */
export interface Attempts {
  /** The rounds recorded before the kill, and those after the restart. */
  readonly before: readonly Round[];
  readonly after: readonly Round[];
  /** The gate's bound, as its first decision records it. */
  readonly bound: number | undefined;
  /** The test commands the run asked for: one attempt a round. */
  readonly commands: number;
  /** The run's last record and its reason. */
  readonly end: string;
}
/** A run's attempts, from its records `rs` and its kill's `copy`, whose last record is the kill's point. */
export function attemptsOf(rs: Records, copy: Records): Attempts {
  const killed = copy.at(-1)?.seq ?? 0;
  const rounds = roundsIn(rs);
  const commands = rs.filter(
    (x) =>
      x.kind === "effects.effect.intended" &&
      (x.payload as { tool?: { id?: string } }).tool?.id === "verify.test-command",
  );
  const last = rs.at(-1);
  const reason = (last?.payload as { reason?: string } | undefined)?.reason;
  return {
    before: rounds.filter((x) => x.seq <= killed),
    after: rounds.filter((x) => x.seq > killed),
    bound: rounds[0]?.rounds,
    commands: commands.length,
    end: `${String(last?.kind)} ${String(reason)}`,
  };
}
/** Each failed check on a run's attempts, by name; none where they are finite and the restart gave none back. */
export function attemptHolds(a: Attempts): string[] {
  const rounds = [...a.before, ...a.after];
  const final = rounds.at(-1);
  const isNumbered = (x: Round, i: number) =>
    x.kind === "retry" && x.round === i + 1 && x.rounds === a.bound;
  const failed: Readonly<Record<string, boolean>> = {
    "round-before-the-kill": a.before.length === 0,
    "round-after-the-restart": a.after.length === 0,
    "count-continues": !rounds.slice(0, -1).every(isNumbered),
    "total-is-the-bound": rounds.length !== a.bound,
    "one-command-a-round": a.commands !== rounds.length,
    "stopped-by-the-gate": final?.kind !== "block" || final.blocked !== "verification_failed",
    "ends-failed": a.end !== "ledger.run.failed verification_failed",
  };
  return Object.keys(failed).filter((name) => failed[name]);
}
/** `run`'s account records in the store at `db`, read once its children are gone (T105a's `accountOf` needs an engine). */
export async function accountIn(
  db: string,
  run: contracts.RunRef,
  rs: Records,
): Promise<contracts.EventEnvelope[]> {
  const { principal } = rs[0]?.payload as { principal?: string };
  const at = { partition: principal, domain: "accounting", stream: `acct-${run.run}` };
  const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: db });
  const out: contracts.EventEnvelope[] = [];
  try {
    for await (const e of store.read({
      kind: "control",
      ref: { scope: run.scope, ...at },
    } as never)) {
      out.push(e);
    }
  } finally {
    store.close();
  }
  return out;
}
