// Stand-ins of the seams the context part runs over, each typed by its `contracts` seam (T52; ADR-196).
// `context` has only a `contracts` edge (package-graph.csv row 25), so testkit's fake ledger plays the run
// stream and a memory content store plays the ledger's content port: what it captures stays staged until a
// committed group references it (REQ-RUN-219), and a test sets a blob's read state. The rig admits the
// part's own drafts as a real store does here (a stated kind, a body valid against its committed schema
// and under its cap); a fixture producer appends other parts' events (and DK2-3's spill) unvalidated.
// Every fixture is synthetic; nothing reads the network, the home directory or a secret.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  type AmbientDeps,
  type ContentRef,
  type EventEnvelope,
  type RunRef,
  type StoreScope,
  canonicalize,
  check,
  kindTable,
} from "@heniochos/contracts";
import type { ContextItemRef, HandleBinding } from "@heniochos/contracts/harness";
import {
  type ArtifactRef,
  type ContentInput,
  type ContentResult,
  type EventDraft,
  type Projection,
  projectEvent,
} from "@heniochos/contracts/run";
import { createFakeLedger } from "@heniochos/testkit";
import { type ContextFold, resumeContext } from "@heniochos/context";

export const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t52",
  storeEpoch: 0,
} as StoreScope;
export const RUN = { scope: SCOPE, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a52" } as RunRef;
const H = (c: string) => `sha256:${c.repeat(64)}` as const;
const schemaCache = new Map<string, unknown>();
/**
 * The committed body schema of `id` (`heniochos/<path>@<n>` → `packages/contracts/schemas/<path>.<n>.json`),
 * found beside the `contracts` entry the module resolves, so the kit's transpiled copy reads it too.
 */
export function committedSchema(id: string): unknown {
  const m = /^heniochos\/(.+)@(\d+)$/u.exec(id);
  if (!m) {
    throw new Error(`not a schema id: ${id}`);
  }
  if (!schemaCache.has(id)) {
    schemaCache.set(
      id,
      JSON.parse(
        readFileSync(
          fileURLToPath(
            new URL(`../schemas/${m[1]}.${m[2]}.json`, import.meta.resolve("@heniochos/contracts")),
          ),
          "utf8",
        ),
      ),
    );
  }
  return schemaCache.get(id);
}

export type BlobState = "ok" | "erased" | "redacted" | "expired" | "corrupt" | "unavailable";
/** The memory content store: captured blobs stay staged (reading `missing`) until a committed group references them. */
export function contentStore() {
  const blobs = new Map<
    string,
    { bytes: Uint8Array; mediaType: string; committed: boolean; state: BlobState }
  >();
  const by = { stream: { kind: "run", ref: RUN }, seq: 1, hash: H("e") };
  const self = {
    captured: [] as Uint8Array[],
    async capture(input: ContentInput) {
      const n = blobs.size + 1;
      const digest =
        `hmac-sha256:${createHash("sha256").update(`${n}:`).update(input.bytes).digest("hex")}` as const;
      self.captured.push(input.bytes);
      blobs.set(digest, {
        bytes: input.bytes,
        mediaType: input.mediaType,
        committed: false,
        state: "ok",
      });
      return {
        ok: true as const,
        value: {
          ref: {
            digest,
            origin: SCOPE,
            erasureScope: "conv-1",
            epoch: 0,
            digestDomain: "keyed-content@1",
            byteLength: input.bytes.length,
          } as ContentRef as ArtifactRef,
        },
      };
    },
    /** Confirms every blob a committed payload references. */
    confirm(payload: unknown): void {
      const walk = (v: unknown): void => {
        if (typeof v !== "object" || v === null) {
          return;
        }
        const d = (v as { digest?: unknown }).digest;
        if (typeof d === "string" && blobs.has(d)) {
          (blobs.get(d) as { committed: boolean }).committed = true;
        }
        for (const x of Object.values(v)) {
          walk(x);
        }
      };
      walk(payload);
    },
    /** A blob's bytes by digest, staged or committed, or `undefined` (T66's harness compares the bytes it records). */
    peek(digest: string): Uint8Array | undefined {
      return blobs.get(digest)?.bytes;
    },
    /** Stores a structural artifact's bytes under its own reference, staged like a capture (T66's stored assembly). */
    put(ref: ArtifactRef, bytes: Uint8Array): void {
      blobs.set(ref.digest, {
        bytes,
        mediaType: "application/json",
        committed: false,
        state: "ok",
      });
    },
    set(ref: ArtifactRef, state: BlobState): void {
      const b = blobs.get(ref.digest);
      if (b) {
        b.state = state;
      }
    },
    async content(ref: ArtifactRef): Promise<ContentResult> {
      const b = blobs.get(ref.digest);
      if (!b?.committed) {
        return { state: "missing" };
      }
      switch (b.state) {
        case "ok":
          return { state: "ok", bytes: b.bytes, mediaType: b.mediaType, losses: [] };
        case "erased":
          return {
            state: "erased",
            scope: { scope: SCOPE, erasureScope: "conv-1" },
            by,
          } as ContentResult;
        case "redacted":
        case "expired":
          return { state: b.state, by } as ContentResult;
        case "corrupt":
          return { state: "corrupt" };
        default:
          return {
            state: "unavailable",
            refusal: {
              kind: "refused",
              code: "keystore_unavailable",
              reason: "the fixture keystore is closed",
            },
          };
      }
    },
  };
  return self;
}
export type ContentStore = ReturnType<typeof contentStore>;

const enc = new TextEncoder();
const owner = (kind: string) => kindTable.find((k) => k.kind === kind);
/**
 * One run's stream and content store; `append` admits the part's own drafts as a real store does,
 * `fixture` appends another producer's. `deps` fixes the fake ledger's clock and ids, so two rigs fed
 * alike hold byte-identical events.
 */
export function rig(deps: AmbientDeps = {}) {
  const ledger = createFakeLedger({ scope: SCOPE }, deps);
  const store = contentStore();
  const sink = ledger.sink(RUN);
  const self = {
    ledger,
    store,
    /** The kinds `append` committed: the part's own writes. */
    written: [] as string[],
    async append(group: readonly EventDraft[]) {
      for (const d of group) {
        const spec = owner(d.kind);
        if (!spec || spec.maxBodyBytes === "unknown") {
          throw new Error(`kind_unloaded ${d.kind}`);
        }
        const c = check(committedSchema(d.schema.id), d.payload);
        if (!c.ok) {
          throw new Error(`body_invalid ${d.kind} ${JSON.stringify(c.error)}`);
        }
        const text = canonicalize(d.payload);
        if (!text.ok || enc.encode(text.value).length > spec.maxBodyBytes) {
          throw new Error(`body_too_large ${d.kind}`);
        }
      }
      await sink.append(group);
      for (const d of group) {
        self.written.push(d.kind);
        store.confirm(d.payload);
      }
    },
    async fixture(group: readonly EventDraft[]) {
      await sink.append(group);
      for (const d of group) {
        store.confirm(d.payload);
      }
    },
    async events(): Promise<EventEnvelope[]> {
      const out: EventEnvelope[] = [];
      for await (const e of ledger.events(RUN)) {
        out.push(e);
      }
      return out;
    },
    /** A fresh process's re-fold: nothing but the ledger is read. */
    async fold(): Promise<ContextFold> {
      const r = await resumeContext(ledger, RUN);
      if (!r.ok) {
        throw new Error(r.error.code);
      }
      return r.value;
    },
    async text(s: string): Promise<ArtifactRef> {
      return (await store.capture({ bytes: enc.encode(s), mediaType: "text/plain" })).value.ref;
    },
  };
  return self;
}
export type Rig = ReturnType<typeof rig>;

const d = (kind: string, payload: object, scope?: object): EventDraft =>
  ({
    kind,
    schema: { id: `heniochos/fixture/${kind}@1`, digest: H("0") },
    ...(scope ? { scope } : {}),
    payload,
  }) as EventDraft;
/** Fixture events of other parts, by the fields the folds read. */
export const fx = {
  created: (task: ArtifactRef) =>
    d("ledger.run.created", { specVersion: "heniochos/ledger@1", task }),
  requested: (call: number, purpose: string) =>
    d("model.call.requested", { call, attempt: 1, purpose }),
  completed: (call: number, response: ArtifactRef) =>
    d("model.call.completed", { call, attempt: 1, stop: "end_turn", response }),
  failed: (call: number) => d("model.call.failed", { call, attempt: 1 }),
  settled: (effect: number, content: ArtifactRef, spill?: HandleBinding) =>
    d(
      "effects.effect.settled",
      {
        correlationId: `e${effect}`,
        outcome: { kind: "ok", tool: "shell", result: { content, label: content } },
        ...(spill ? { spill } : {}),
      },
      { effect },
    ),
  compaction: (
    epoch: number,
    covered: readonly ContextItemRef[],
    summary: ArtifactRef,
    handles: readonly HandleBinding[],
    outcome = "applied",
  ) =>
    d("context.compaction.recorded", {
      outcome,
      epoch,
      // T75's span form (ADR-251): the first through the last covered item, nothing kept.
      covered: { from: covered[0], through: covered.at(-1), items: covered.length, kept: [] },
      replacement: [{ kind: "summary", role: "user", ref: summary }],
      handles,
      state: { manifestDigest: H("5"), lines: 1, overflow: [] },
    }),
  resumed: () => d("ledger.run.resumed", { fence: 2, previousFence: 1, reason: "holder_dead" }),
  turn: (turn: number) => d("ledger.turn.opened", { turn }),
  step: (step: number) => d("ledger.step.opened", { step }),
  erasure: () => d("ledger.erasure.applied", { state: "applied" }),
};
/** A binding's other fields, for `bindHandles`. */
export const spec = (kind: string, introduced: ContextItemRef, content?: ArtifactRef) =>
  ({
    kind,
    lineage: "lineage-1",
    origin: RUN,
    introduced,
    at: { epoch: 0 },
    ...(content ? { content } : {}),
  }) as never;
export const itemOf = (e: EventEnvelope, item = 1) =>
  ({ event: { run: e.stream.ref, seq: e.seq, hash: e.hash }, item }) as ContextItemRef;

/** A projection maintained incrementally, as a runner keeps it: each catch-up applies the events after its cursor. */
export function incremental<Row>(projection: Projection<Row>) {
  const self = {
    row: undefined as Row | undefined,
    seq: 0,
    async catchUp(r: Rig) {
      for (const e of await r.events()) {
        if (e.seq <= self.seq) {
          continue;
        }
        const out = projectEvent(projection, e, () => self.row);
        if (out) {
          self.row = out.row;
        }
        self.seq = e.seq;
      }
    },
  };
  return self;
}
/**
 * The rebuild check (REQ-RUN-242), the comparison `ledger`'s `assertRebuildEqualsIncremental` makes
 * (ADR-196): `kept`, maintained as groups committed, against a rebuild of the same projection from empty
 * over the run's committed events, by applied position and canonical encoding.
 */
export async function rebuildEqualsIncremental<Row>(
  kept: ReturnType<typeof incremental<Row>>,
  projection: Projection<Row>,
  r: Rig,
): Promise<boolean> {
  const fresh = incremental(projection);
  await fresh.catchUp(r);
  await kept.catchUp(r);
  const [a, b] = [canonicalize(kept.row ?? null), canonicalize(fresh.row ?? null)];
  return a.ok && b.ok && a.value === b.value && kept.seq === fresh.seq;
}
