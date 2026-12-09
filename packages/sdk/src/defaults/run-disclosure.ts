/**
 * The composed engine's disclosure gate over a plaintext export (T94n.9; ADR-363; REQ-SEC-716 bound;
 * REQ-DX-110 as a part). One plaintext `content/export` of a run the engine does not hold is one
 * disclosure, over that run's own account, `acct-<run>` (ADR-305), through `budget`'s gate:
 * - `take`, in `decide` before the landed steps: the selection names one run's erasure scope
 *   (`bounds_exceeded` otherwise); the run's slot is taken once no export or resume of the run holds
 *   it; and a run the engine holds is refused `plaintext_unavailable`, its own meter being T94n.9a's;
 * - `open`, before T70's: the run's meter rebuilt from the store under the run scope's request key at
 *   `CONTENT_EPOCH`, the key its account opened under, and the gate reserving the resource, capture and
 *   recipient budgets on it, so a refusal answers `disclosure_budget_exhausted` and nothing is decrypted;
 * - the channel: the gate's `prepare` before each decrypt, and each handoff inside the gate's barrier
 *   step, ordered with `revoke` (the export call's abort) and `erase` (governance's erase of a source
 *   scope), a cancelled one revoking T70's decision and refused with T70's own codes;
 * - the end, once, when the export call settles: the account reservation released with nothing
 *   consumed, the key's copy zero-filled, the scope's port retired and the run's slot freed.
 * A resume takes the run's slot too, so a rebuilt meter and a resumed run never write the account at once.
 */
import {
  type AccountRef,
  type CallOptions,
  type ContentRef,
  type RecordRef,
  type Refusal,
  type Result,
  type RunRef,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { ErasureScopeRef } from "@heniochos/contracts/authority";
import type { EngineHandler } from "@heniochos/contracts/engine";
import type { OperationRef } from "@heniochos/contracts/run";
import type { ContentReleaseAuthority } from "@heniochos/authority";
import {
  type AccountMeter,
  type DisclosureGate,
  createDisclosureGate,
  requestCommitter,
} from "@heniochos/budget";
import type { ExportChannel, ReleasePort } from "@heniochos/kernel";
import type { CustodyKeystore } from "@heniochos/keystore";
import { CONTENT_EPOCH, type RunLedger } from "@heniochos/ledger";
import { PLAINTEXT_UNAVAILABLE } from "./engine-content.js";
import { accountMeter, takenAccount } from "./run-budget.js";

/** The run an erasure scope belongs to, by the owner index: its ref, its principal and its conversation. */
export interface OwningRun {
  readonly run: RunRef;
  readonly principal: string;
  readonly conversation: string;
}
/** A run's account as a disclosure reserves on it: its rebuilt meter, and the request key's copy. */
export interface DisclosureAccount {
  readonly meter: AccountMeter;
  readonly account: AccountRef;
  readonly key: Uint8Array;
}
/** What the registry is built over. */
export interface DisclosureInputs {
  /** The owner index's run of an erasure scope. */
  owning(erasureScope: string): OwningRun | undefined;
  /** Whether the engine holds the run, a terminal-committed one's exit awaited first. */
  held(run: RunRef): Promise<boolean>;
  /** The run's account, rebuilt from the store (`runAccount`). */
  account(owning: OwningRun): Promise<Result<DisclosureAccount, Refusal>>;
  /** Retires each scope's content port, but one a driven run holds. */
  retire(scopes: readonly ErasureScopeRef[]): Promise<void>;
}
/** T70's members a disclosure uses: the decision's `open`, and `revoke`, which purges its queue. */
type Release = Pick<ContentReleaseAuthority, "open" | "revoke">;
/** The engine's live disclosures (deliverable 1's registry). */
export interface EngineDisclosures {
  /** `decide`'s first steps for a plaintext export; its answer records the decision on the slot. */
  take(
    refs: readonly ContentRef[],
    options?: CallOptions,
  ): Promise<Result<(decision: string) => void, Refusal>>;
  /** `open`'s: the reservation on the run's account, then T70's `open`, and the gate's channel over T70's. */
  open(
    decision: string,
    use: Parameters<ReleasePort["open"]>[1],
    release: Release,
  ): Promise<Result<ExportChannel, Refusal>>;
  /** Stops one disclosure: the gate's `revoke`, then T70's. */
  revoke(decision: string): Promise<void>;
  /** Stops each disclosure naming a scope and marks each slot, opened or not, once any handoff in flight ends. */
  erase(scopes: readonly ErasureScopeRef[]): Promise<void>;
  /** `resumed`'s slot, after any export of the run ends; the answer frees it. */
  resuming(run: RunRef): Promise<() => void>;
  /** The `content/export` handler, ending what each call opened when it settles. */
  ending(handler: EngineHandler): EngineHandler;
}
/** One export's hold on its run: its slot, its account and gate once opened, and its end. */
interface Slot {
  readonly owning: OwningRun;
  readonly scope: ErasureScopeRef;
  readonly signal: AbortSignal | undefined;
  readonly free: () => void;
  decision?: string;
  marked?: boolean;
  release?: Release;
  account?: DisclosureAccount;
  gate?: DisclosureGate;
  reserved?: boolean;
  abort?: () => void;
  ended?: Promise<void>;
}

const stopped = (code: "authority_revoked" | "generation_stale", reason: string) =>
  err(refusal(code, reason, ["step", "handoff"]));

/**
 * The run's account rebuilt from the store: its accounting history folded with its opened record's
 * allocation (`meter.ts:369`), under the run scope's MAC key at `CONTENT_EPOCH`, the key run admission
 * opens the account under (`run-broker.ts`). Custody releases the key once, and its copy is zero-filled
 * at the disclosure's end, or here if the rebuild fails.
 */
export async function runAccount(
  ledger: RunLedger,
  keystore: Pick<CustodyKeystore, "scopeKeys">,
  o: OwningRun,
): Promise<Result<DisclosureAccount, Refusal>> {
  const scope = await ledger.reader.erasureScope(o.run);
  const released = await keystore.scopeKeys({ scope, epoch: CONTENT_EPOCH });
  if ("code" in released) {
    return err(released);
  }
  const key = new Uint8Array(released.keys.mac);
  try {
    await released.keys.close();
    const taken = await takenAccount(ledger, o.run, o.principal, o.conversation);
    const built = accountMeter({ ...o, ledger, taken }, {}, requestCommitter(key, CONTENT_EPOCH));
    return ok({ meter: built.meter, account: built.account, key });
  } catch (e) {
    key.fill(0);
    throw e;
  }
}

/** Builds the engine's disclosure registry (deliverable 1). */
export function engineDisclosures(i: DisclosureInputs): EngineDisclosures {
  /** Each run's slot, while an export or a resume holds it. */
  const holders = new Map<string, Promise<void>>();
  const live = new Set<Slot>();
  const byDecision = new Map<string, Slot>();
  /** Each export call's slot, by the options `ending` gives the call. */
  const calls = new WeakMap<object, { slot?: Slot }>();
  /** The scopes an erasure reached: an export on one opens nothing after (ruling 5 for T94n.9). */
  const kept = new Set<string>();

  /** Takes `run`'s slot once no export or resume holds it, with no `await` between the check and the take. */
  async function acquire(run: RunRef): Promise<() => void> {
    const key = JSON.stringify([run.scope.store, run.run]);
    for (let held = holders.get(key); held; held = holders.get(key)) {
      await held;
    }
    let resolve = () => undefined as void;
    const mine = new Promise<void>((r) => (resolve = r));
    holders.set(key, mine);
    return () => {
      if (holders.get(key) === mine) {
        holders.delete(key);
        resolve();
      }
    };
  }
  /** The gate's stop, then T70's revoke, both ordered at once: no later step passes either barrier. */
  const stop = (s: Slot, by: "revoke" | "erase") =>
    Promise.all([
      by === "revoke" ? s.gate?.revoke() : s.gate?.erase(),
      s.release && s.decision ? s.release.revoke(s.decision) : undefined,
    ]);
  const operation = (s: Slot, id: string) =>
    ({ scope: s.owning.run.scope, principal: s.owning.principal, id }) as OperationRef;
  /** The account reservation released with nothing consumed, its proof the account's accounted run cursor. */
  async function settle(s: Slot, a: DisclosureAccount, decision: string) {
    const view = await a.meter.view(a.account);
    if ("code" in view) {
      return;
    }
    const run = view.cursors.find((c) => c.stream.kind === "run");
    const head = run?.head.kind === "committed" ? run.head : undefined;
    await a.meter.settle(
      {
        account: a.account,
        reservation: `disclosure-${decision}` as never,
        proof:
          run && head ? [{ stream: run.stream, seq: head.seq, hash: head.hash } as RecordRef] : [],
        expectedRevision: view.revision,
      },
      operation(s, `op-disclosure-${decision}-release`),
    );
  }
  /** The end, once: a release that cannot be appended leaves the reservation held, holding capacity only. */
  const end = (s: Slot): Promise<void> =>
    (s.ended ??= (async () => {
      live.delete(s);
      if (s.decision) {
        byDecision.delete(s.decision);
      }
      if (s.abort) {
        s.signal?.removeEventListener("abort", s.abort);
      }
      const a = s.account;
      if (a && s.reserved && s.decision) {
        await settle(s, a, s.decision).catch(() => undefined);
      }
      a?.key.fill(0);
      if (a) {
        await i.retire([s.scope]).catch(() => undefined);
      }
      s.free();
    })());
  /** The gate's channel over T70's (deliverable 1). */
  const channel = (
    s: Slot,
    decision: string,
    gate: DisclosureGate,
    t70: ExportChannel,
  ): ExportChannel => ({
    async decrypt(ref: ContentRef, options?: CallOptions) {
      // No item is decrypted, so no buffer is produced, without the disclosure's reservation.
      const ready = gate.prepare(decision);
      return ready.ok ? t70.decrypt(ref, options) : err(ready.error);
    },
    enqueue: (chunk: Uint8Array) => t70.enqueue(chunk),
    // The last current check and the start of T70's handoff share one step of the gate's barrier.
    async handoff() {
      const h = await gate.handoff(decision, () => t70.handoff());
      if (!h.ok) {
        return err(h.error);
      }
      if (h.value.kind === "handed_off") {
        return h.value.value;
      }
      await s.release?.revoke(decision);
      return h.value.by === "revoke"
        ? stopped("authority_revoked", "the export call was aborted before this handoff")
        : stopped("generation_stale", "a source scope's erasure began before this handoff");
    },
  });

  return {
    async take(refs, options) {
      const call = calls.get(options as object);
      if (!call) {
        throw new RangeError("a plaintext export is decided inside the engine's export handler");
      }
      const scopes = [...new Set(refs.map((r) => r.erasureScope))];
      if (scopes.length > 1) {
        return err(
          refusal(
            "bounds_exceeded",
            "a plaintext export's selection names one run's erasure scope",
            ["selection"],
          ),
        );
      }
      const owning = i.owning(scopes[0] as string);
      const [first] = refs;
      if (!owning || !first) {
        return err(refusal("forbidden", "an export needs current read authority over every item"));
      }
      const free = await acquire(owning.run);
      const scope = { scope: first.origin, erasureScope: first.erasureScope } as ErasureScopeRef;
      const s: Slot = { owning, scope, signal: options?.signal, free };
      call.slot = s;
      live.add(s);
      if (await i.held(owning.run)) {
        return err(
          refusal(
            PLAINTEXT_UNAVAILABLE,
            "a held run's plaintext export waits for its own meter (T94n.9a)",
            ["plaintext"],
          ),
        );
      }
      return ok((decision) => {
        s.decision = decision;
        byDecision.set(decision, s);
      });
    },
    async open(decision, use, t70) {
      const s = byDecision.get(decision);
      if (!s) {
        return err(
          refusal("disclosure_unreserved", "a plaintext export opens only the disclosure it took", [
            "decision",
          ]),
        );
      }
      const erased = () =>
        err(refusal("generation_stale", "a source scope's erasure began after the decision"));
      // A slot an erasure marked, or one taken since on a scope an erasure reached, reserves nothing.
      if (s.marked || kept.has(s.scope.erasureScope)) {
        return erased();
      }
      s.release = t70;
      const account = await i.account(s.owning);
      if (!account.ok) {
        return account;
      }
      const a = (s.account = account.value);
      const bytes = use.limits.bytes;
      const config = { account: a.account, run: s.owning.run, captureBytes: bytes, recipients: 1 };
      const gate = (s.gate = createDisclosureGate(config, { meter: a.meter }));
      const view = await a.meter.view(a.account);
      if ("code" in view) {
        return err(refusal("disclosure_budget_exhausted", "the run's account is not open"));
      }
      // ADR-148's one-byte assumption: the captured bytes bound the tokens any recipient is sent of them.
      const budget = {
        resource: { total_tokens: String(bytes) },
        captureBytes: bytes,
        recipients: 1,
      };
      const op = operation(s, `op-disclosure-${decision}`);
      const reserved = await gate.reserve(decision, budget, view.revision, op);
      if (!reserved.ok) {
        return reserved;
      }
      s.reserved = true;
      if (s.marked) {
        return erased();
      }
      const opened = await t70.open(decision, use);
      if (!opened.ok) {
        return opened;
      }
      s.abort = () => void stop(s, "revoke");
      if (s.signal?.aborted) {
        s.abort();
      }
      s.signal?.addEventListener("abort", s.abort, { once: true });
      return ok(channel(s, decision, gate, opened.value));
    },
    async revoke(decision) {
      const s = byDecision.get(decision);
      if (s) {
        await stop(s, "revoke");
      }
    },
    async erase(scopes) {
      const named = new Set(scopes.map((x) => x.erasureScope));
      named.forEach((x) => kept.add(x));
      const hit = [...live].filter((s) => named.has(s.scope.erasureScope));
      hit.forEach((s) => (s.marked = true));
      await Promise.all(hit.map((s) => stop(s, "erase")));
    },
    resuming: (run) => acquire(run),
    ending: (handler) => async (call, options) => {
      const own = { ...options };
      const at: { slot?: Slot } = {};
      calls.set(own, at);
      try {
        return await handler(call, own);
      } finally {
        if (at.slot) {
          await end(at.slot);
        }
      }
    },
  };
}
