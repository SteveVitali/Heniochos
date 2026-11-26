/**
 * Per-call concurrency (REQ-KRN-418, REQ-POS-203, -404; SD-138; ADR-237; K3 §4.6). A tool's classifier
 * is never model-visible: it sits in the definition's execution spec, which no surface declaration
 * carries. An absent or throwing classifier, an unknown tool and a malformed answer each mean
 * `exclusive`, and an unadmitted MCP tool is exclusive on its server (an admitted one only as its mapping states). The planner walks calls in
 * source order, never puts conflicting keys in one batch nor more than the execution envelope's
 * `maxParallelCalls`, and a model's ordering hint only splits a batch. Results report in source order.
 */
import type { JsonObject } from "@heniochos/contracts";
import type { CallConcurrency } from "@heniochos/contracts/harness";
import type { RegisteredTool } from "./definition.js";

/** The classification of a call no classifier vouches for: exclusive on everything. */
export const EXCLUSIVE: CallConcurrency = Object.freeze({ mode: "exclusive", keys: ["*"] });

/** `heniochos/call-concurrency@1`'s resource-key pattern: `*`, `*-read`, or a known prefix. */
const KEY = /^(?:\*(?:-read)?|(?:fs|proc|mcp|browser):\S.*)$/u;
const isClassification = (v: unknown): v is CallConcurrency => {
  const c = v as Partial<CallConcurrency> | null;
  const keys = c?.keys;
  const keysValid =
    keys === undefined ||
    (Array.isArray(keys) &&
      keys.every((k) => typeof k === "string" && k.length <= 4096 && KEY.test(k)));
  return (c?.mode === "shared" || c?.mode === "exclusive") && keysValid;
};

/** The call's classification from its validated arguments; `exclusive` unless its tool's classifier answers a valid one. */
export function classifyConcurrency(
  tool: RegisteredTool | undefined,
  args: JsonObject,
): CallConcurrency {
  const p = tool?.definition.provenance;
  if (p?.kind === "mcp") {
    // An unadmitted server's tool is exclusive on its server; only an admission mapping makes it shared (REQ-KRN-440).
    const shared = p.trust === "admitted" && p.mapping.concurrency === "shared";
    return { mode: shared ? "shared" : "exclusive", keys: [`mcp:${p.server}`] };
  }
  const classify = tool?.foreign ? undefined : tool?.definition.execution.concurrency?.classify;
  if (classify === undefined) {
    return EXCLUSIVE;
  }
  try {
    const answer: unknown = classify(args);
    return isClassification(answer) ? answer : EXCLUSIVE;
  } catch {
    // A throwing classifier is the same as none (K3 §4.6).
    return EXCLUSIVE;
  }
}

const keysOf = (c: CallConcurrency): readonly string[] => c.keys ?? ["*"];
/** Whether two classifications may run in one batch: two shared ones always may; an exclusive one conflicts on a shared key, `*` or `*-read`. */
export function conflicts(a: CallConcurrency, b: CallConcurrency): boolean {
  if (a.mode === "shared" && b.mode === "shared") {
    return false;
  }
  const [x, y] = [keysOf(a), keysOf(b)];
  const isWide = (keys: readonly string[]) => keys.includes("*") || keys.includes("*-read");
  return isWide(x) || isWide(y) || x.some((k) => y.includes(k));
}

/** One call as the planner sees it: its classification, and whether the model asked it to wait for the calls before it. */
export interface Plannable {
  readonly concurrency: CallConcurrency;
  readonly waitForPrevious?: boolean;
}
/**
 * The batches for calls in source order, as source indexes. A `shared` call joins the current batch
 * when that holds no conflicting key and is under `cap`; any other call starts the next batch. A wait
 * hint then splits its batch before the hinted call, so the hinted plan refines the plain one: a
 * hint never merges two batches.
 */
export function planBatches(
  calls: readonly Plannable[],
  cap: number,
): readonly (readonly number[])[] {
  const limit = Math.max(1, Math.trunc(cap));
  const plain: number[][] = [];
  calls.forEach((call, i) => {
    const current = plain.at(-1);
    const fits =
      current !== undefined &&
      call.concurrency.mode === "shared" &&
      current.length < limit &&
      current.every((j) => !conflicts((calls[j] as Plannable).concurrency, call.concurrency));
    if (fits) {
      current.push(i);
    } else {
      plain.push([i]);
    }
  });
  return plain.flatMap((batch) => {
    const split: number[][] = [];
    for (const i of batch) {
      const isHinted = calls[i]?.waitForPrevious === true;
      const last = split.at(-1);
      if (last === undefined || isHinted) {
        split.push([i]);
      } else {
        last.push(i);
      }
    }
    return split;
  });
}

/**
 * Runs `batches` one after another, each batch's calls concurrently, and reports every result in
 * source order whatever order the calls finish in.
 */
export async function runBatches<T>(
  batches: readonly (readonly number[])[],
  run: (index: number) => Promise<T>,
): Promise<readonly T[]> {
  const results = new Map<number, T>();
  for (const batch of batches) {
    const done = await Promise.all(batch.map(async (i) => [i, await run(i)] as const));
    for (const [i, r] of done) {
      results.set(i, r);
    }
  }
  return [...results.keys()].sort((a, b) => a - b).map((i) => results.get(i) as T);
}

/**
 * Whether a streamed call may start before the step's stream ends (REQ-POS-404): only a call whose
 * classifier marked it `shared`; a call whose tool is unknown or did not resolve runs in sequence.
 */
export const startsEarly = (concurrency: CallConcurrency | undefined): boolean =>
  concurrency?.mode === "shared";
