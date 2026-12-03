/**
 * The terminable worker (ADR-125; REQ-PLAT-227; L3 F5). Each job runs in a fresh worker thread with
 * fixed heap and stack limits, no inherited execution flags and an empty environment. The job's
 * deadline starts when the worker has loaded its job runner and posts `READY`, so the worker's own start
 * and module load are not counted against it (ADR-332, amending ADR-125; D-T34a-1). A worker that has not
 * posted `READY` within the fixed startup limit is terminated, `work_failed`. At the deadline, or when the
 * caller's signal aborts, the worker is terminated, so work that would run past its bound is stopped, not
 * awaited. A worker that crashes, runs out of memory or exits without a result is `work_failed`. Every path terminates the worker before the promise settles, so nothing outlives a
 * call.
 */
import {
  type CallOptions,
  type JsonValue,
  type Refusal,
  type Result,
  callSignal,
  err,
  refusal,
} from "@heniochos/contracts";
import { Worker } from "node:worker_threads";
import type { Job, JobResult } from "./work.js";

/** The worker's one message before its result: its job runner is loaded, and the job's deadline starts. */
const READY = "heniochos:bounded-worker-ready";
/**
 * The worker's entry: it loads the job runner, posts `READY`, then posts the one job's result. A fixed
 * text, never built from input; it is the only sender of `READY`.
 */
const BOOT = `const { parentPort, workerData } = require("node:worker_threads"); import(workerData.entry).then((m) => { parentPort.postMessage(${JSON.stringify(READY)}); parentPort.postMessage(m.runJob(workerData.job)); });`;
/**
 * The startup limit: the most milliseconds from spawn to `READY`. It is no knob and no part of the job's
 * deadline; it keeps a worker whose runner never loads from hanging the call. It sits far above every
 * start measured under host load (ADR-332), so load does not reach it.
 */
const STARTUP_MS = 60_000;
const ENTRY = new URL("./work.js", import.meta.url).href;
/** The worker's fixed resource limits: room for a capped document, nothing near the host's. */
const RESOURCES = {
  maxOldGenerationSizeMb: 64,
  maxYoungGenerationSizeMb: 16,
  stackSizeMb: 4,
} as const;
const FAILED = refusal("work_failed", "the bounded worker stopped without a result");
const UNSTARTED = refusal(
  "work_failed",
  "the bounded worker did not load its job runner within its startup limit and was terminated",
);
const LATE = refusal(
  "work_deadline_exceeded",
  "the work ran past its deadline and its worker was terminated",
);
const UNCOPIED = refusal("work_failed", "the work's input is not plain data a worker can receive");
/**
 * The rejection for an abort: the caller's reason when it is an `Error` (an abort or timeout
 * `DOMException` is one), otherwise an `Error` that carries it as its cause (ADR-230).
 */
const abortError = (reason: unknown): Error =>
  reason instanceof Error ? reason : new Error("the work was aborted", { cause: reason });

/** Runs `job` in a fresh worker under `deadlineMs`; on abort, rejects with the caller's `signal.reason` (`abortError`). */
export function runBounded<F = Refusal>(
  job: Job,
  deadlineMs: number,
  options: CallOptions = {},
): Promise<Result<JsonValue, F | Refusal>> {
  const signal = callSignal(options);
  if (signal?.aborted) {
    return Promise.reject(abortError(signal.reason));
  }
  return new Promise((resolve, reject) => {
    // A clean start: no inherited execution flags or preloads, an empty environment, its output captured.
    let worker: Worker;
    try {
      worker = new Worker(BOOT, {
        eval: true,
        workerData: { entry: ENTRY, job },
        resourceLimits: RESOURCES,
        execArgv: [],
        env: {},
        stdout: true,
        stderr: true,
      });
    } catch {
      return resolve(err(UNCOPIED));
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    let settled = false;
    const finish = (settle: () => void) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener("abort", aborted);
      worker.removeAllListeners();
      worker.on("error", () => undefined);
      void worker.terminate().then(settle, settle);
    };
    const aborted = () => finish(() => reject(abortError(signal?.reason)));
    signal?.addEventListener("abort", aborted, { once: true });
    // The startup limit runs from spawn. The first `READY` replaces it with the job's deadline, once:
    // a later `READY` changes no timer, and a result settles the call whenever it comes.
    timer = setTimeout(() => finish(() => resolve(err(UNSTARTED))), STARTUP_MS);
    let started = false;
    worker.on("message", (m: JobResult | typeof READY) => {
      if (m !== READY) {
        finish(() => resolve(m as Result<JsonValue, F | Refusal>));
      } else if (!started) {
        started = true;
        clearTimeout(timer);
        timer = setTimeout(() => finish(() => resolve(err(LATE))), deadlineMs);
      }
    });
    worker.once("error", () => finish(() => resolve(err(FAILED))));
    worker.once("exit", () => finish(() => resolve(err(FAILED))));
  });
}
