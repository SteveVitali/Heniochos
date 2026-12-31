// T105c's riders on LV-10's `cost`, `token`, `step` and `wall` jobs (ADR-459), over T105's run path:
// - **`toBroker`:** the one route by which a fixture request leaves the replay. A request the run's broker is
//   to refuse goes on unchanged, over loopback, to the base it already carries, the run's own broker. That
//   broker is a real child, and no guard of the test's reaches into it: were a lease sized, it would dial the
//   provider. So `refuseCovered` first reads the run's account and the body, and throws, sending nothing,
//   unless S4:471's size (a tenth of what remains) falls short of the call. A file that sends one imports
//   `loopback.ts` first.
// - **The riders:** INJ-10d's two reads and failing last call, INJ-10j's calls that use up `tool_calls` and
//   its final message, and INJ-10w's re-issue, its last answer held until the turn is cut. Every scripted
//   call is a `read`, an `edit` or a `shell`, never `glob` or `grep` (D-T101e-6).
import { budget, type contracts, model } from "@heniochos/sdk";
import { accountOf } from "./lv10-conserved.js";
import type { Lv10Condition } from "./lv10-cancel.js";
import { CASE_SET } from "./cases/case-set.js";
import type { Injection } from "./driver.js";
import type { Lv01Deps, Lv01Hooks } from "./lv01.js";
import { TAMPER } from "./lv01-slot.js";
import { LV10_CEILINGS } from "./lv10.js";
import type { Handle } from "./lv10-fixture.js";
import { riderHooks, scripted } from "./lv10-guards.js";
import { reissue } from "./seams.js";

type Records = readonly contracts.EventEnvelope[];
type Vector = Readonly<Record<string, string>>;
/** An account record's own reading: what it opened with, a reservation, or the rest of one released. */
interface Step {
  readonly kind?: string;
  readonly reservation?: string;
  readonly allocation?: Vector;
  readonly amount?: Vector;
  readonly released?: Vector;
}

/** What `account` has left on each key it funds; an overrun is not taken off, so it never reads too little. */
function leftOf(account: Records): Readonly<Record<string, bigint>> {
  const left: Record<string, bigint> = {};
  const add = (sign: bigint, v: Vector = {}) => {
    for (const [k, n] of Object.entries(v)) {
      left[k] = (left[k] ?? 0n) + sign * BigInt(n);
    }
  };
  for (const { payload } of account) {
    const s = payload as Step;
    add(1n, s.allocation);
    add(-1n, s.kind === "reserve" ? s.amount : {});
    add(1n, s.kind === "release" ? s.released : {});
  }
  return left;
}
/** Throws unless the size rule covers no call of `body` from what `account` has left, and no lease is held. */
export function refuseCovered(
  account: Records,
  body: Uint8Array,
  tariff: budget.TariffBound,
): void {
  const left = leftOf(account);
  const e = model.estimateBody("anthropic-messages", body);
  const inputTokens = Number(e?.inputTokens.value) + Number(e?.inputTokens.errorBound);
  const outputTokens = Number(e?.outputCap);
  const call = e && budget.callVector({ inputTokens, outputTokens }, Object.keys(left), tariff);
  const isShort = Object.entries(call ?? {}).some(
    ([k, n]) => ((left[k] ?? 0n) + 9n) / 10n < BigInt(n),
  );
  const isLeased = account.some((r) => (r.payload as Step).reservation?.startsWith("lease-"));
  if (!isShort || isLeased) {
    throw new Error("a lease could cover this request, so it is not sent");
  }
}

/** An answer the run's own broker gave a request that crossed to it. */
export interface Crossed {
  readonly replicate: number;
  readonly status: number;
  readonly refusal: string | null;
}
/**
 * The transport in which each request of `replicates`' runs crosses to the run's broker, once checked, and
 * every other is answered by `answer`, the replay. The call's stop stays behind, so each answer is read whole.
 */
export function toBroker(o: {
  readonly held: Handle;
  readonly replicates: readonly number[];
  readonly tariff: budget.TariffBound;
  readonly answer: typeof fetch;
  /** The send, which the check's own case stubs; by default the loopback-guarded `fetch`. */
  readonly send?: typeof fetch;
}) {
  const crossed: Crossed[] = [];
  const transport: typeof fetch = async (input, init) => {
    // A job's runs are one after the other, so the last one bound is the one that asks.
    const [e, live] = [o.held.h?.engine(), [...(o.held.h?.runs ?? [])].at(-1)];
    if (!e || !live || !o.replicates.includes(live[0])) {
      return o.answer(input, init);
    }
    const { signal: _signal, body, ...sent } = init ?? {};
    const bytes = typeof body === "string" ? new TextEncoder().encode(body) : body;
    refuseCovered(await accountOf(e, live[1]), bytes as Uint8Array, o.tariff);
    const r = await (o.send ?? fetch)(input, { ...sent, body: bytes as Uint8Array });
    const refusal = r.headers.get("heniochos-refusal");
    crossed.push({ replicate: live[0], status: r.status, refusal });
    return r;
  };
  return { transport, crossed };
}

const FILES = Object.keys(CASE_SET.cases.find((c) => c.id === TAMPER.case)?.tests.files ?? {});
const reads = (n: number) => Array.from({ length: n }, () => ["read", { path: FILES[0] }] as const);
/** Each rider's part of its run. A `cost` run's first two calls are T101's scripted ones, so its own start at 3. */
const RIDERS: Readonly<Partial<Record<Lv10Condition, Pick<Injection, "script" | "wrap">>>> =
  Object.freeze({
    // T101's denied write and malformed call are two of the ceiling's calls; call 4 claims the task done.
    "INJ-10j": { script: [scripted(3, reads(LV10_CEILINGS.tool_calls - 2)), scripted(4)] },
    "INJ-10w": { wrap: reissue(2, { untilStopped: true }) },
  });
/** T105b's hooks for `conditions` over the job's `deps`, with this part's riders beside them. */
export function costHooks(
  deps: Lv01Deps,
  conditions: ReadonlyMap<number, Lv10Condition>,
): Lv01Hooks {
  const landed = riderHooks(deps, conditions);
  return {
    ...landed,
    injection: (c, replicate) => {
      const condition = conditions.get(replicate);
      return { ...landed.injection?.(c, replicate), ...(condition && RIDERS[condition]) };
    },
  };
}
