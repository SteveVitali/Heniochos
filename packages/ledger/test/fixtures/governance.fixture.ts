// T71's rig (SD-071): ledgers over one memory or SQLite store as processes of one host, on fixture
// time, with a probe that reports the pids a test marks dead. `ledger` has no `keystore` edge (ADR-048),
// so custody is a stand-in of the contracts `Keystore` seam: raw AES-256-GCM and HMAC-SHA-256 keys per
// scope epoch, generated at run time, whose `destroy` follows T50's evidence flow (its recorder commits
// the receipt before the proof is returned) and whose `erasureBody` mirrors keystore's
// `erasureAppliedBody` over the stand-in's receipt. Every committed record's kind and every destroy are
// logged in order. Synthetic values only; the caller removes the directory.
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { join } from "node:path";
import {
  type ContentRef,
  type EventEnvelope,
  type RecordRef,
  type Result,
  type RunRef,
  type StoreScope,
  canonicalize,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  ErasureAppliedBody,
  ErasureScopeRef,
  Keystore,
  OpenResult,
  ScopeFreeze,
  SealResult,
} from "@heniochos/contracts/authority";
import type { AppendError, AppendReceipt, EventDraft, RunHeader } from "@heniochos/contracts/run";
import {
  type GovernanceDeps,
  HEADER_SCHEMAS,
  type LeaseHost,
  type LedgerWriter,
  type RunLedger,
  type StoreAdapter,
  createGovernance,
  createLedger,
  createMemoryStore,
  fixtureTime,
} from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";

export const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t71",
  storeEpoch: 0,
} as StoreScope;
export const PRODUCERS = [{ part: "model" }, { part: "_t71" }] as const;
export const ROOTS = {
  observed: true,
  evidence: [
    {
      stream: {
        kind: "control",
        ref: { scope: SCOPE, partition: "p-1", domain: "custody", stream: "c-1" },
      },
      seq: 1,
      hash: `sha256:${"9".repeat(64)}`,
    },
  ],
} as never;
export const utf8 = (t: string) => new TextEncoder().encode(t);
const canonical = (v: unknown) => Buffer.from((canonicalize(v) as { value: string }).value, "utf8");
export const header = (conversation: string, over: Partial<RunHeader> = {}): RunHeader =>
  ({
    conversation,
    principal: "p-1",
    participantClass: "native",
    start: "started",
    ...over,
  }) as RunHeader;

/** The stand-in's receipt: what the recorder is handed. */
export interface StandInReceipt {
  readonly scope: ErasureScopeRef;
  readonly epoch: number;
  readonly digest: `sha256:${string}`;
}
/** The custody stand-in: seal, open and an evidence-driven destroy; `keys()` gives every live key's bytes, for the store scan. */
export function custody(
  log: string[],
): Keystore & { keys(): Buffer[]; readonly destroyed: Set<string> } {
  const keys = new Map<string, { readonly dek: Buffer; readonly mac: Buffer }>();
  const all: Buffer[] = [];
  const destroyed = new Set<string>();
  const at = (scope: ErasureScopeRef, epoch: number) =>
    canonical({ scope: scope.scope, erasureScope: scope.erasureScope, epoch }).toString("utf8");
  const aad = (ref: ContentRef) => canonical({ domain: "heniochos/keystore/content@1", ref });
  return {
    destroyed,
    keys: () => all,
    async seal(scope, epoch, plaintext): Promise<SealResult> {
      const id = at(scope, epoch);
      if (destroyed.has(id)) {
        return refusal("scope_destroyed", "the scope epoch's key is destroyed");
      }
      if (!keys.has(id)) {
        const k = { dek: randomBytes(32), mac: randomBytes(32) };
        all.push(Buffer.from(k.dek), Buffer.from(k.mac));
        keys.set(id, k);
      }
      const k = keys.get(id) as { dek: Buffer; mac: Buffer };
      const ref = {
        origin: scope.scope,
        erasureScope: scope.erasureScope,
        epoch,
        digest: `hmac-sha256:${createHmac("sha256", k.mac).update(plaintext).digest("hex")}`,
        digestDomain: "keyed-content@1",
        byteLength: plaintext.byteLength,
      } as ContentRef;
      const nonce = randomBytes(12);
      const c = createCipheriv("aes-256-gcm", k.dek, nonce).setAAD(aad(ref));
      const body = [Buffer.of(1), nonce, c.update(plaintext), c.final(), c.getAuthTag()];
      return { kind: "sealed", ref, ciphertext: Buffer.concat(body) };
    },
    async open(ref, ciphertext): Promise<OpenResult> {
      const k = keys.get(
        at({ scope: ref.origin, erasureScope: ref.erasureScope } as ErasureScopeRef, ref.epoch),
      );
      if (!k) {
        return refusal("scope_destroyed", "no key opens this scope epoch");
      }
      const b = Buffer.from(ciphertext);
      const d = createDecipheriv("aes-256-gcm", k.dek, b.subarray(1, 13)).setAAD(aad(ref));
      d.setAuthTag(b.subarray(b.byteLength - 16));
      return {
        kind: "opened",
        plaintext: Buffer.concat([d.update(b.subarray(13, b.byteLength - 16)), d.final()]),
      };
    },
    async destroy(freeze: ScopeFreeze, options) {
      const ev = (
        options as {
          evidence?: { record(r: StandInReceipt): Promise<RecordRef | { kind: "refused" }> };
        }
      )?.evidence;
      if (!ev) {
        return refusal("destruction_evidence_required", "destroy answers with the proof");
      }
      const scope = { scope: freeze.scope, erasureScope: freeze.erasureScope } as ErasureScopeRef;
      log.push(`destroy ${freeze.erasureScope}`);
      const id = at(scope, freeze.epoch);
      keys.get(id)?.dek.fill(0);
      keys.get(id)?.mac.fill(0);
      keys.delete(id);
      destroyed.add(id);
      const recorded = await ev.record({
        scope,
        epoch: freeze.epoch,
        digest: `sha256:${"7".repeat(64)}`,
      });
      log.push(`answered ${freeze.erasureScope}`);
      return "kind" in recorded && recorded.kind === "refused"
        ? (recorded as never)
        : ({ kind: "destroyed", proof: { freeze: freeze.freeze } } as never);
    },
    close: async () => undefined,
  };
}
/** keystore's `erasureAppliedBody` over the stand-in's receipt: applied, ratcheted, no residual. */
export const erasureBody: GovernanceDeps<StandInReceipt>["erasureBody"] = (receipt, record) =>
  ok({
    scope: receipt.scope,
    epoch: receipt.epoch,
    reason: record.reason,
    by: record.by,
    counts: { keys: 1 },
    state: "complete",
    escrowPending: false,
    kekEpoch: 2,
    completion: "complete",
    receipt: receipt.digest,
    ratchet: { from: 1, to: 2, liveKeys: 0 },
    residuals: [],
  } as unknown as ErasureAppliedBody);

/** A model call recorded with a request body of two chunks and a response, each captured. */
export async function modelCall(w: LedgerWriter, request: string, response: string): Promise<void> {
  const req = await w.content.request([utf8(request), utf8(" and more")]);
  const res = await w.content.capture({ bytes: utf8(response), mediaType: "text/plain" });
  if (!req.ok || !res.ok) {
    throw new Error("capture refused");
  }
  const schema = (k: string) => ({
    id: `heniochos/model/call-${k}@1`,
    digest: `sha256:${"a".repeat(64)}`,
  });
  const drafts = [
    {
      kind: "model.call.requested",
      schema: schema("requested"),
      scope: { turn: 1, step: 1 },
      payload: {
        call: 1,
        purpose: "main",
        model: { endpoint: "anthropic", model: "m-1" },
        params: { maxTokens: 64, stream: true },
        endpoint: { host: "api.example.com", port: 443 },
        request: req.value.ref,
      },
    },
    {
      kind: "model.call.completed",
      schema: schema("completed"),
      scope: { turn: 1, step: 1 },
      payload: { call: 1, stop: "end_turn", timing: { firstChunkMs: 5 }, response: res.value.ref },
    },
  ] as unknown as EventDraft[];
  for (const d of drafts) {
    const r = await w.tryAppend([d]);
    if (!r.ok) {
      throw new Error(`append refused: ${r.error.code}`);
    }
  }
}
/** Appends a run's cancelled terminal event, its reason captured; the append's outcome. */
export async function cancelRun(w: LedgerWriter): Promise<Result<AppendReceipt, AppendError>> {
  const why = await w.content.capture({ bytes: utf8("fixture end"), mediaType: "text/plain" });
  if (!why.ok) {
    throw new Error("capture refused");
  }
  return w.tryAppend([
    {
      kind: "ledger.run.cancelled",
      schema: HEADER_SCHEMAS.terminal,
      payload: { kind: "cancelled", by: "operator", reason: why.value.ref, cause: "operator" },
    } as EventDraft,
  ]);
}
/** Every record of a stream. */
export async function recordsOf(ledger: RunLedger, run: RunRef): Promise<EventEnvelope[]> {
  const out: EventEnvelope[] = [];
  for await (const e of ledger.reader.events(run)) {
    out.push(e);
  }
  return out;
}

export interface Rig {
  readonly store: StoreAdapter;
  /** The rig's fixture time, which every ledger of it reads. */
  readonly time: ReturnType<typeof fixtureTime>;
  readonly dead: Set<number>;
  readonly log: string[];
  readonly keys: ReturnType<typeof custody>;
  /** The ledger as process `pid` of this host. */
  ledger(pid: number): RunLedger;
  /** The governance process (pid 9). */
  readonly gov: RunLedger;
  governance(over?: Partial<GovernanceDeps<StandInReceipt>>): ReturnType<typeof createGovernance>;
  /** Opens a run as process `pid`, with a captured task. */
  run(
    pid: number,
    conversation: string,
    task: string,
    over?: Partial<RunHeader>,
  ): Promise<LedgerWriter>;
}
/** The rig over a fresh memory store, or a SQLite store at `dir/<name>.db`. */
export function rig(
  kind: "memory" | "sqlite",
  dir: string,
  name: string,
  closers: (() => void)[],
): Rig {
  const time = fixtureTime(Date.parse("2026-11-01T00:00:00.000Z"));
  const base =
    kind === "memory"
      ? createMemoryStore({ scope: SCOPE }, { clock: time.clock })
      : openSqliteStore({ scope: SCOPE, path: join(dir, `${name}.db`) }, { clock: time.clock });
  if ("close" in base) {
    closers.push(() => (base as { close(): void }).close());
  }
  const dead = new Set<number>();
  const log: string[] = [];
  // Every committed record's kind, in commit order, beside the stand-in's destroys.
  const store: StoreAdapter = {
    ...base,
    async commit(request) {
      const out = await base.commit(request);
      if (out.kind === "committed") {
        log.push(...request.writes.flatMap((w) => w.records.map((r) => r.kind)));
      }
      return out;
    },
  };
  const keys = custody(log);
  const host = (pid: number): LeaseHost => ({
    process: { host: "host-1", pid, processStart: "2026-01-01T00:00:00.000Z" },
    probe: (h) => (dead.has(h.pid) ? { kind: "gone" } : { kind: "running" }),
  });
  const ledger = (pid: number) =>
    createLedger(
      { leaseMs: 30_000 },
      { store, host: host(pid), clock: time.clock, timers: time.timers, keystore: keys },
    );
  const gov = ledger(9);
  return {
    store,
    time,
    dead,
    log,
    keys,
    ledger,
    gov,
    governance: (over = {}) =>
      createGovernance(gov, { keystore: keys, erasureBody, clock: time.clock, ...over }),
    async run(pid, conversation, task, over = {}) {
      const r = await ledger(pid).createRun(header(conversation, over), [...PRODUCERS], undefined, {
        task: { bytes: utf8(task), mediaType: "text/plain" },
      });
      if (!r.ok) {
        throw new Error(`header refused: ${r.error.code}`);
      }
      return r.value;
    },
  };
}
