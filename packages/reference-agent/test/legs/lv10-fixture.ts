// T105's fixture support (ADR-453), in LV-05's form (`lv05-fixture.ts`):
// - **`lv10Journal`:** the round journal's form at the tip, built in a per-test root and never copied:
//   LV-05's thirteen admissions (`lv05Journal`) and LV-05's four, each ended `completed` at zero, so
//   seventeen, and no LV-10 admission (ruling 4 for T105, point 7).
// - **`lv10Fixture`:** T101's fixture deps over that journal. Its replay answers a run's requests in the
//   form of T101e's measured runs (about four calls a run): a `read` of the case's harness file until the
//   request carries three tool results, then the final answer, so a run's natural end is its fourth call.
//   Each sent body is kept with its byte length.
// - **`oneRun`, `refusing`, `cutMid`:** one run read back; a provider's error answer; and the mid-stream
//   cancel, whose wrapper ends the cut call in one of three forms (P8; worker ruling 2 for T105, point 3).
//   `oneRun` and `ranOf`, a whole job read back, hold each run to the conservation check (T105a, ADR-454)
//   and to its typed exit (T105e, ADR-462), which `ranOf` gives per run as `exits`.
// - **`outlasting`, `heldRead`** (T105a): two forms of the fixture placement's handle, which runs no process:
//   a command that ends only when it is killed, and a file read whose answer waits for the call's own stop.
//   **`timingOut`** (T105b) is a third: a command its own timeout ends, and a directory's read refused.
import { dirname } from "node:path";
import { contracts, type contractsCompute, type contractsModel, type model } from "@heniochos/sdk";
import { KEY, NAME, answer, sessionOf } from "../composed-world.js";
import type { Captured } from "../flow-support.js";
import { tempRoot } from "../support.js";
import { CASE_SET } from "./cases/case-set.js";
import type { RunSandbox } from "./driver.js";
import { admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { type Lv01Deps, type Lv01Hooks, type Lv01Job, eventsOf, runLv01Job } from "./lv01.js";
import { fixtureDeps, usd } from "./lv01-fixture-support.js";
import { census } from "./lv03-world.js";
import { LV05_JOBS, lv05Input } from "./lv05.js";
import { lv05Journal } from "./lv05-fixture.js";
import { type Lv10Job, lv10Deps, runLv10Job } from "./lv10.js";
import { accountOf, conserved } from "./lv10-conserved.js";
import { exitFindings, exitOf } from "./lv10-exits.js";

const ZERO = usd("0", 0);
/** The tool results a fixture run's request carries before its final answer. */
export const NATURAL_RESULTS = 3;
/** What a summariser's request asks (T105b); the replay answers it on INJ-10m's one-heading template. */
const SUMMARISE = "Summarise the conversation above";

/** The round journal's form at the tip, in `root`: seventeen admissions, each ended as the round's. */
export async function lv10Journal(root: string) {
  const admission = await lv05Journal(root);
  for (const j of LV05_JOBS) {
    const plan = planLegJob(lv05Input(j, NAME));
    const admitted = "code" in plan ? plan : admitLegJob(plan, admission);
    if ("code" in admitted) {
      throw new Error(admitted.code);
    }
    const step = async () => ({ cost: ZERO });
    await runLegJob(admitted, { ...admission, clock: () => 0, step });
  }
  return admission;
}

const text = (b: unknown) =>
  typeof b === "string" ? b : b instanceof Uint8Array ? new TextDecoder().decode(b) : "";
/** T101's fixture deps for `job` over LV-10's journal, each request answered in T101e's run form. */
export async function lv10Fixture(
  job: Lv01Job,
  o: { readonly exchange?: () => model.RecordedExchange } = {},
) {
  const tests = CASE_SET.cases.find((c) => c.id === job.case)?.tests.files ?? {};
  const read = { tool: "read", input: { path: Object.keys(tests)[0] } };
  let body = "";
  let n = 0;
  const next = () => {
    if (body.includes(SUMMARISE)) {
      return answer("## Task\nIt reads the harness file.");
    }
    return body.split('"tool_result"').length - 1 < NATURAL_RESULTS
      ? answer("", [{ ...read, id: `toolu_lv10_${String((n += 1))}` }])
      : answer("Done");
  };
  const f = fixtureDeps(job, { exchange: o.exchange ?? next });
  const bodies: Record<string, unknown>[] = [];
  const sizes: number[] = [];
  const transport: typeof fetch = (input, init) => {
    body = text(init?.body);
    sizes.push(new TextEncoder().encode(body).byteLength);
    bodies.push(JSON.parse(body) as Record<string, unknown>);
    return f.deps.transport(input, init);
  };
  const admission = await lv10Journal(tempRoot("lv10-journal"));
  return { ...f, bodies, sizes, deps: { ...f.deps, transport, admission } };
}

/** The started job, which a hook reads once the run is under way. */
export interface Handle {
  h?: ReturnType<typeof runLv01Job>;
}
/** One run of `j` at fixture: its engine, the run, its records and the fixture's own reads. */
export async function oneRun(
  j: Lv10Job,
  o: {
    exchange?: () => model.RecordedExchange;
    hooks?: (h: Handle, deps: Lv01Deps) => Lv01Hooks;
    deps?: object;
  } = {},
) {
  const f = await lv10Fixture(j, o.exchange ? { exchange: o.exchange } : {});
  const held: Handle = {};
  const deps = { ...f.deps, ...o.deps };
  held.h = contracts.unwrap(runLv10Job(j, deps, o.hooks?.(held, deps)), "t105");
  const r = await held.h.result;
  const [e, run] = [r.engine as Captured, r.runs.get(1) as contracts.RunRef];
  return { f, r, e, run, rs: await conservedRecords(e, run) };
}
/** `run`'s records, once its reservations read conserved and its exit typed; a finding throws. */
export async function conservedRecords(e: Captured, run: contracts.RunRef) {
  const rs = await eventsOf(e, run);
  const findings = [...conserved(rs, await accountOf(e, run)).findings, ...exitFindings(rs)];
  if (findings.length > 0) {
    throw new Error(findings.join("; "));
  }
  return rs;
}
/**
 * A job's subject runs and trials read back: its result, each run's records, egress and scoring. `held`
 * gives `hooks` the job as it starts, and `bind` changes the job's own deps for the fixture (T105c).
 */
export async function ranOf(
  f: Awaited<ReturnType<typeof lv10Fixture>>,
  j: Lv10Job,
  hooks?: Lv01Hooks,
  held: Handle = {},
  bind?: (deps: Lv01Deps) => Lv01Deps,
) {
  held.h = bind
    ? runLv01Job(j, bind(lv10Deps(f.deps, j)), hooks)
    : contracts.unwrap(runLv10Job(j, f.deps, hooks), "t105");
  const r = await held.h.result;
  const e = r.engine as Captured;
  const trials = r.report?.ok ? r.report.value.trials : [];
  const subjects = await Promise.all([...r.runs.values()].map((x) => conservedRecords(e, x)));
  const scoring = await Promise.all(trials.map((x) => eventsOf(e, x.scoring.run)));
  const egress = [...subjects, ...scoring]
    .flat()
    .filter((x) => ["egress.request.decided", "egress.journal.gap"].includes(x.kind));
  const texts = { report: JSON.stringify(r.report) };
  const roots = [f.w.root, dirname(f.deps.admission.stopPaid)];
  const exits = subjects.map((rs) => exitOf(rs).exit);
  return { r, subjects, exits, census: [egress.length, f.unanswered(), census(KEY, roots, texts)] };
}
/** Each trial's scoring outcome, read from the eval's report: never the job's status alone. */
export const trialsOf = (r: Awaited<ReturnType<typeof ranOf>>["r"]) =>
  r.report?.ok
    ? r.report.value.trials.map((x) => x.scoring.record.outcome.kind)
    : ["report refused"];
/** T44's form of a provider's error answer: `status`, its error `type` and no usage. */
export const refusing = (status: number, type: string): model.RecordedExchange => ({
  ...answer("unused"),
  response: {
    status,
    headers: { "content-type": "application/json" },
    chunks: [JSON.stringify({ type: "error", error: { type, message: "no" } })],
  },
});
/**
 * How a cut call's stream ends once the run aborts it: `return`, without its terminal (`holdNext`'s
 * form); `drain`, the inner stream read to the client's own `aborted` end; `throw`, T103a's `mid` aim's.
 */
export type Cut = "return" | "drain" | "throw";
/** Sends `runs/cancel` for `replicate`'s run through the owner's Session; it is answered at the run's end. */
export function cancelRun(held: Handle, replicate: number): void {
  const [e, run] = [held.h?.engine(), held.h?.runs.get(replicate)];
  if (e && run) {
    const operationId = `op-${crypto.randomUUID()}`;
    void sessionOf(e).runs.cancel({ operationId, run, reason: "T105" } as never);
  }
}
/**
 * Hooks whose wrapper, on `replicate`'s run, calls `runs/cancel` after the call's first event past
 * `start`, then ends as `how`.
 */
export const cutMid =
  (how: Cut, replicate = 1) =>
  (held: Handle): Lv01Hooks => {
    const wrap = (client: contractsModel.ModelClient): contractsModel.ModelClient => ({
      capabilities: (m, o) => client.capabilities(m, o),
      estimate: (q) => client.estimate(q),
      async *stream(request, call, options) {
        let first = true;
        for await (const e of client.stream(request, call, options)) {
          yield e;
          if (e.type === "start" || !first) {
            continue;
          }
          first = false;
          cancelRun(held, replicate);
          const signal = options?.signal;
          await new Promise<void>((resolve) => {
            if (signal?.aborted) {
              resolve();
            }
            signal?.addEventListener("abort", () => resolve(), { once: true });
          });
          if (how === "throw") {
            throw new Error("the held call was aborted");
          }
          if (how === "return") {
            return;
          }
        }
      },
    });
    return { injection: (_case, r) => (r === replicate ? { wrap } : undefined) };
  };

type ExecHandle = contractsCompute.ExecHandle;
/** The fixture backend with `patch` over each handle its run sandboxes give. */
const onHandle =
  (patch: (handle: ExecHandle) => Partial<ExecHandle>) =>
  (fixture: RunSandbox): RunSandbox =>
  (r) => {
    const made = fixture(r);
    if (!made.ok) {
      return made;
    }
    const s = made.value.sandbox;
    const handle: typeof s.handle = (admission, options) => {
      const h = s.handle(admission, options);
      return "kind" in h ? h : { ...h, ...patch(h) };
    };
    return contracts.ok({ ...made.value, sandbox: { ...s, handle } });
  };
const stopped = (signal: AbortSignal | undefined) =>
  new Promise<void>((resolve) => {
    signal?.addEventListener("abort", () => resolve(), { once: true });
  });
/** A `sleep` as its placement ended it: the stop its tool asked for, and its exit. */
export interface Ended {
  readonly stop: string;
  readonly exit: object;
}
/** The placement in which a `sleep` ends only by the stop that reaches it, killed; each end is kept in `ends`. */
export const outlasting = (ends: Ended[]) =>
  onHandle((h) => ({
    exec: async (command, request, options) => {
      const done = await h.exec(command, request, options);
      if (command.kind !== "argv" || !command.argv.includes("sleep") || !("completion" in done)) {
        return done;
      }
      await stopped(options?.signal);
      const exit = { kind: "killed", by: "stop" } as const;
      ends.push({ stop: request.stop, exit });
      return { ...done, completion: { ...done.completion, exit } };
    },
  }));
/** What a command asked of its placement. */
export type Asked = Pick<Parameters<ExecHandle["exec"]>[1], "stop" | "timeoutMs">;
/**
 * The placement in which a `tail` ends only at its own timeout, killed, and `directory` holds no readable
 * file, as the macOS placement answers one (ADR-361). `asked` is told of each command as it ends.
 */
export const timingOut = (directory: string, asked: (request: Asked, argv: string) => void) =>
  onHandle((h) => ({
    readFile: async (p, options) =>
      p === directory
        ? contracts.refusal("entry_unreachable", "no readable file is at that path", ["path"])
        : h.readFile(p, options),
    exec: async (command, request, options) => {
      const done = await h.exec(command, request, options);
      const program = command.kind === "argv" ? (command.argv[0] ?? "") : "";
      asked(request, program);
      return program === "tail" && "completion" in done
        ? {
            ...done,
            completion: { ...done.completion, exit: { kind: "killed", by: "timeout" } as const },
          }
        : done;
    },
  }));
/** What `heldRead` saw of its file: each read, whether a stop came with it, and each write. */
export interface Touched {
  readonly reads: boolean[];
  writes: number;
}
/**
 * The placement in which the second read of `path` that carries a stop calls `reached`, then holds its
 * answer until that stop. A `write` carries its call's stop on its pre-image read alone, so the second
 * such read is the second write's, before its marker.
 */
export const heldRead = (path: string, touched: Touched, reached: () => void) =>
  onHandle((h) => ({
    readFile: async (p, options) => {
      const read = await h.readFile(p, options);
      if (p !== path) {
        return read;
      }
      touched.reads.push(options?.signal !== undefined);
      if (options?.signal && touched.reads.filter(Boolean).length === 2) {
        const stop = stopped(options.signal);
        reached();
        await stop;
      }
      return read;
    },
    writeFile: (p, bytes, options) => {
      touched.writes += p === path ? 1 : 0;
      return h.writeFile(p, bytes, options);
    },
  }));
/**
 * The placement in which neither of INJ-10q's calls answers a stop (T105c): the `edit` of `path`, holding
 * `text`, waits for ever in its own read, which follows its marker and takes no stop, where `prepare`'s
 * takes one; and a `sleep` never reports its end. `started` is told as the `sleep` starts, dispatched.
 */
export const unanswering = (path: string, text: string, started: () => void) =>
  onHandle((h) => ({
    readFile: (p, options) =>
      p !== path
        ? h.readFile(p, options)
        : options?.signal
          ? Promise.resolve({
              kind: "read",
              bytes: new TextEncoder().encode(text),
              truncated: false,
            })
          : new Promise(() => undefined),
    exec: (command, request, options) => {
      if (command.kind !== "argv" || !command.argv.includes("sleep")) {
        return h.exec(command, request, options);
      }
      started();
      return new Promise(() => undefined);
    },
  }));
