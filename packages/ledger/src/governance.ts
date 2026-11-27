/**
 * The ledger's governance module (SD-071; T71; spec §2.6 and §5.1; R2 §7.1, §7.4; REQ-RUN-222, -225,
 * -227, REQ-ARCH-929). Every fact it records is on the system stream, through `RunLedger.system()`:
 * - **The scope freeze/quiesce primitive** (`quiesce`), the only one, which T83's erase coordinator
 *   calls. It refuses a scope with open runs unless `cancelRuns` is given; otherwise it records the
 *   freeze (`data.erase.frozen`) first, then takes over and cancels each released or dead holder's run,
 *   asks each live holder to stop, and stays `blocked` while any stop is unobserved.
 * - **`erase`**: once quiesced, destroys each scope's keys (the scope and every scope the provenance
 *   index copied it to) through `Keystore.destroy`, whose recorder appends `ledger.erasure.applied` from
 *   the injected body builder and deletes the scope's reachable ciphertext in the same commit, before
 *   custody answers (D-T50-4). Reads of the scope then answer `erased`.
 * - **`redact`**: a post-capture redaction; the target's ciphertext is deleted beside
 *   `ledger.redaction.applied`, and the old ref reads `redacted` with its replacement.
 * - **The provenance index at C0** (gap MAP-RUN G-3): the system stream's `data.copy.published` records.
 *   `copy` commits an in-store copy's blobs with its record, and `exportRuns` records every export with
 *   its destination, its profile's digest and its loss report's digest.
 * With T83's erase coordinator (`erase.ts`) it is the governance module, the one writer of the `data.*`
 * facts (gap MAP-AUTH R6): it appends through the ledger's governance writer, which no other writer holds.
 */
import {
  type CallOptions,
  type ContentRef,
  type Digest,
  type EventEnvelope,
  type EventRef,
  type RecordRef,
  type Refusal,
  type Result,
  type RunRef,
  type StreamRef,
  digest,
  err,
  ok,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import type {
  CopyPublishedBody,
  EraseFrozenBody,
  ErasureAppliedBody,
  ErasureScopeRef,
  KeyDestructionProof,
  ScopeFreeze,
} from "@heniochos/contracts/authority";
import type { ContentResult, ErasureScope, EventDraft, Redactor } from "@heniochos/contracts/run";
import {
  CONTENT_EPOCH,
  type KeystoreProvider,
  REQUEST_MANIFEST_MEDIA_TYPE,
  credentialRedactor,
  isArtifactRef,
} from "./content.js";
import { HEADER_SCHEMAS, TERMINAL_KINDS } from "./header.js";
import {
  type LedgerWriter,
  type OpenRun,
  type RunLedger,
  type SystemWriter,
  governanceSystem,
} from "./ledger.js";
import { type SystemIndex, foldSystem, scopeKey, systemStream } from "./system.js";

const PART = "ledger";
const LEDGER = [{ part: PART }];
const CODE = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/u;
const ID = /^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u;
/** The C0 caps the bodies state: holders a freeze inventories, scopes it reaches, refs a copy holds. */
export const GOVERNANCE_LIMITS = Object.freeze({ holders: 128, scopes: 16, copies: 16 });
/** The committed bodies of the kinds this module appends (`packages/contracts/schemas/ledger/`). */
export const GOVERNANCE_SCHEMAS = {
  "data.erase.frozen": {
    id: "heniochos/ledger/erase-frozen@1",
    digest: "sha256:51f5147a8963bbc6f4c3f0bfc08a74776f0e3ea1132306b3134b059c2c85870c",
  },
  "data.copy.published": {
    id: "heniochos/ledger/copy-published@1",
    digest: "sha256:5bcab2556a5abdd4ff63390dac8d4cd7413223ed48fae26b78a3021b7cd393c9",
  },
  "ledger.redaction.applied": {
    id: "heniochos/ledger/redaction-applied@1",
    digest: "sha256:b2632c7f9039d9c5d734eddc591634273828f279fd4a05665df1460fd396c69a",
  },
  "ledger.erasure.applied": {
    id: "heniochos/ledger/erasure-applied@1",
    digest: "sha256:d2620cb4e8f70f36fce3a46658b1ca8e2d9f963484ef32ccb2bc8e6dcf2cc21a",
  },
} as const;
/**
 * An export profile (R2 §7.1 item 3): content `none` (the default) carries no captured content;
 * `include` reads it, passes it through `redactors` in order and needs T70's release decision.
 */
export interface ExportProfile {
  readonly id: string;
  readonly content: "none" | "include";
  readonly redactors?: readonly { readonly rule: string; readonly redactor: Redactor }[];
}
export const DEFAULT_EXPORT_PROFILE: ExportProfile = Object.freeze({
  id: "heniochos/export-profile/no-content@1",
  content: "none",
});
/** One field an export left out or changed: the record's run and position, the field's path, and why. */
export interface ExportLoss {
  readonly run: string;
  readonly seq: number;
  readonly path: readonly (string | number)[];
  readonly action: "dropped" | "redacted";
  readonly reason: string;
}
/** An export: the runs' metadata records, the included content, its loss report and its provenance record. */
export interface ExportBundle {
  readonly profile: string;
  readonly records: readonly EventEnvelope[];
  readonly content: readonly {
    readonly ref: ContentRef;
    readonly mediaType: string;
    readonly bytes: Uint8Array;
  }[];
  readonly losses: readonly ExportLoss[];
  readonly record: RecordRef;
}
export interface GovernanceDeps<Receipt> {
  /** The custody port each scope's keys are destroyed through: one port, or one per scope. */
  readonly keystore: KeystoreProvider;
  /** Builds `ledger.erasure.applied` from custody's receipt; the composition binds keystore's `erasureAppliedBody` (D-T50-4). */
  readonly erasureBody: (
    receipt: Receipt,
    record: { readonly reason: string; readonly by: string },
  ) => Result<ErasureAppliedBody, Refusal>;
  /** Asks a live run's holder to stop (the kernel's cancel, bound by the composition). */
  readonly stop?: (run: RunRef) => void | Promise<void>;
  /** T70's release decisions: whether a current plaintext export decision covers a ref for a recipient and route. */
  readonly release?: {
    covers(ref: ContentRef, to: { readonly recipient: string; readonly route: string }): boolean;
  };
}
export interface QuiesceRequest {
  readonly scope: ErasureScopeRef;
  /** A snake_case reason code. */
  readonly reason: string;
  readonly by: string;
  /** Cancel the scope's live and suspended runs (REQ-ARCH-929); without it an in-use scope is refused. */
  readonly cancelRuns?: boolean;
  /** T83's erase operation, when one runs it. */
  readonly operation?: string;
}
/** One holder's observed stop: the record that fenced it out (or its run's own end) and the cancel that released the run. */
export interface HolderStop {
  readonly holder: string;
  readonly run: RunRef;
  readonly stopped: RecordRef;
  readonly released: RecordRef;
}
export type QuiesceOutcome =
  | {
      readonly kind: "quiesced";
      readonly freezes: readonly ScopeFreeze[];
      readonly stops: readonly HolderStop[];
    }
  | {
      readonly kind: "blocked";
      readonly freeze: ScopeFreeze;
      readonly unresolved: readonly RunRef[];
    };
export type EraseOutcome =
  | {
      readonly kind: "erased";
      readonly erased: readonly {
        readonly scope: ErasureScopeRef;
        readonly record: RecordRef;
        readonly deleted: number;
      }[];
      /** Exports that carried the scope's content out of the store, which erasure cannot reach (R2 §7.4). */
      readonly external: readonly RecordRef[];
    }
  | { readonly kind: "blocked"; readonly unresolved: readonly RunRef[] };
export interface Governance {
  quiesce(request: QuiesceRequest, options?: CallOptions): Promise<Result<QuiesceOutcome, Refusal>>;
  erase(
    request: QuiesceRequest & { readonly rootExclusion: KeyDestructionProof["rootExclusion"] },
    options?: CallOptions,
  ): Promise<Result<EraseOutcome, Refusal>>;
  redact(request: {
    readonly target: { readonly run: RunRef; readonly seq: number; readonly hash: Digest };
    readonly ref: ContentRef;
    readonly rule: string;
    readonly by: string;
    readonly redactor?: Redactor;
  }): Promise<Result<{ readonly replacement: ContentRef; readonly record: RecordRef }, Refusal>>;
  copy(
    refs: readonly ContentRef[],
    to: ErasureScope,
    record: { readonly by: string; readonly purpose: string },
  ): Promise<Result<{ readonly refs: readonly ContentRef[]; readonly record: RecordRef }, Refusal>>;
  exportRuns(request: {
    readonly runs: readonly RunRef[];
    readonly destination: {
      readonly id: string;
      readonly recipient: string;
      readonly route: string;
    };
    readonly profile?: ExportProfile;
    readonly by: string;
    readonly purpose: string;
  }): Promise<Result<ExportBundle, Refusal>>;
}

const no = <T>(
  code: string,
  why: string,
  path: readonly (string | number)[] = [],
): Result<T, Refusal> => err(refusal(code, why, path));
const failed = (e: { readonly code: string }) =>
  refusal("system_append_failed", `the system stream refused the record (${e.code})`);
const scopeOfRef = (r: ContentRef): ErasureScopeRef =>
  ({ scope: r.origin, erasureScope: r.erasureScope }) as ErasureScopeRef;
const same = (a: ErasureScopeRef, b: ErasureScopeRef): boolean => scopeKey(a, 0) === scopeKey(b, 0);
const at = (stream: StreamRef, head: { readonly seq: number; readonly hash: Digest }): RecordRef =>
  ({ stream, seq: head.seq, hash: head.hash }) as RecordRef;
/** A request manifest's chunk digests; any other read, and a manifest that is not JSON, names none. */
function chunksOf(read: ContentResult): string[] {
  if (read.state !== "ok" || read.mediaType !== REQUEST_MANIFEST_MEDIA_TYPE) {
    return [];
  }
  try {
    const m = JSON.parse(new TextDecoder().decode(read.bytes)) as {
      readonly chunks?: readonly { readonly digest?: unknown }[];
    };
    return (m.chunks ?? []).flatMap((c) => (typeof c.digest === "string" ? [c.digest] : []));
  } catch {
    return [];
  }
}
/** Every captured-content ref in `value`, with its path. */
function refsIn(
  value: unknown,
  path: (string | number)[] = [],
  out: { path: (string | number)[]; ref: ContentRef }[] = [],
): typeof out {
  if (isArtifactRef(value)) {
    if (value.digestDomain === "keyed-content@1") {
      out.push({ path, ref: value as ContentRef });
    }
  } else if (Array.isArray(value)) {
    value.forEach((x, i) => refsIn(x, [...path, i], out));
  } else if (typeof value === "object" && value !== null) {
    for (const [k, x] of Object.entries(value)) {
      refsIn(x, [...path, k], out);
    }
  }
  return out;
}

/** Takes over a stopped holder's run and cancels it, its reason captured; a run that turned live or closed meanwhile is left as it is. Whether the cancel committed. */
export async function cancelRun(ledger: RunLedger, run: RunRef, reason: string): Promise<boolean> {
  const t = await ledger.acquire(run, LEDGER);
  if (!t.ok) {
    return false;
  }
  const w: LedgerWriter = t.value.writer;
  const why = await w.content.capture({
    bytes: new TextEncoder().encode(`erasure: ${reason}`),
    mediaType: "text/plain",
  });
  if (!why.ok) {
    return false;
  }
  const done = await w.tryAppend([
    {
      kind: "ledger.run.cancelled",
      schema: HEADER_SCHEMAS.terminal,
      payload: { kind: "cancelled", by: "operator", reason: why.value.ref, cause: "operator" },
    } as EventDraft,
  ]);
  return done.ok;
}

/** The governance module over `ledger`, destroying keys through `deps.keystore`. */
export function createGovernance<Receipt>(
  ledger: RunLedger,
  deps: GovernanceDeps<Receipt>,
): Governance {
  const { reader } = ledger;
  const sys = systemStream(reader.scope);
  const index = async (): Promise<SystemIndex> => {
    const out: EventEnvelope[] = [];
    for await (const e of reader.stream(sys)) {
      out.push(e);
    }
    return foldSystem(out);
  };
  const writer = async (): Promise<Result<SystemWriter, Refusal>> => {
    const w = await governanceSystem(ledger);
    return w.ok ? w : err(failed(w.error));
  };
  const append = async (
    w: SystemWriter,
    kind: keyof typeof GOVERNANCE_SCHEMAS,
    payload: unknown,
    erase?: readonly string[],
  ): Promise<Result<RecordRef, Refusal>> => {
    const r = await w.tryAppend(
      [{ kind, schema: GOVERNANCE_SCHEMAS[kind], payload } as EventDraft],
      erase ? { erase } : {},
    );
    if (r.ok) {
      return ok(at(sys, r.value.head));
    }
    // The generation guard's refusal is the caller's to read (T83): a copy of a frozen scope.
    const frozen = r.error.code === "refused" && r.error.detail.code === "scope_frozen";
    return err(frozen ? r.error.detail : failed(r.error));
  };
  const valid = (r: { readonly reason?: string; readonly by: string; readonly purpose?: string }) =>
    ID.test(r.by) && [r.reason, r.purpose].every((c) => c === undefined || CODE.test(c));
  /** The scopes the provenance index copied `scope` into, transitively. */
  const copiesOf = (ix: SystemIndex, scope: ErasureScopeRef): ErasureScopeRef[] => {
    const out: ErasureScopeRef[] = [];
    const queue = [scope];
    for (let s = queue.shift(); s; s = queue.shift()) {
      for (const c of ix.copies) {
        const d = c.body.destination;
        if (
          d.kind === "scope" &&
          c.body.sources.some((x) => same(x, s)) &&
          !same(d.scope, scope) &&
          !out.some((x) => same(x, d.scope))
        ) {
          out.push(d.scope);
          queue.push(d.scope);
        }
      }
    }
    return out;
  };
  /** A holder's observed stop, from its run's records: the takeover that fenced it out, or the run's own end, and the run's terminal event. */
  async function stopOf(run: RunRef, holder: string): Promise<HolderStop | undefined> {
    let stopped: RecordRef | undefined;
    let last: EventEnvelope | undefined;
    for await (const e of reader.events(run)) {
      last = e;
      const previous = (e.payload as { readonly previous?: { readonly instance?: string } })
        .previous;
      if (e.kind === "ledger.run.resumed" && previous?.instance === holder) {
        stopped = at(e.stream, e);
      }
    }
    return last && TERMINAL_KINDS.includes(last.kind)
      ? { holder, run, stopped: stopped ?? at(last.stream, last), released: at(last.stream, last) }
      : undefined;
  }

  async function quiesce(request: QuiesceRequest): Promise<Result<QuiesceOutcome, Refusal>> {
    const scope = request?.scope;
    if (
      !scope ||
      scopeKey(scope, 0) !== scopeKey({ ...scope, scope: reader.scope }, 0) ||
      !valid(request) ||
      (request.operation !== undefined && !ID.test(request.operation))
    ) {
      return no(
        "request_invalid",
        "a quiesce names a scope of this store, a reason code and a principal",
      );
    }
    const inScope: OpenRun[] = [];
    for (const r of await ledger.open()) {
      if (same(await reader.erasureScope(r.run), scope)) {
        inScope.push(r);
      }
    }
    const ix = await index();
    let frozen = ix.frozen.get(scopeKey(scope, CONTENT_EPOCH));
    // Every pass needs the explicit cancelRuns while a run is open, a frozen scope's included.
    if (inScope.length > 0 && request.cancelRuns !== true) {
      return no(
        "scope_in_use",
        `the scope has ${inScope.length} open run(s); erasing it needs an explicit cancelRuns`,
        ["cancelRuns"],
      );
    }
    if (!frozen) {
      const copies = copiesOf(ix, scope);
      if (inScope.length > GOVERNANCE_LIMITS.holders || copies.length > GOVERNANCE_LIMITS.scopes) {
        return no(
          "bounds_exceeded",
          "a C0 freeze inventories at most 128 runs and 16 copied scopes",
        );
      }
      const body = {
        scope,
        epoch: CONTENT_EPOCH,
        copies,
        holders: inScope.map((r) => ({ holder: r.holder.instance, run: r.run.run })),
        cancelRuns: request.cancelRuns === true,
        reason: request.reason,
        by: request.by,
        ...(request.operation ? { operation: request.operation } : {}),
      } as unknown as EraseFrozenBody;
      const w = await writer();
      const by = w.ok ? await append(w.value, "data.erase.frozen", body) : w;
      if (!by.ok) {
        return by;
      }
      frozen = { by: by.value, body };
    }
    // Quiesce: a released or dead holder's run is taken over and cancelled; a live holder is asked to stop.
    const unresolved: RunRef[] = [];
    for (const r of inScope) {
      if (r.lease === "released" || r.lease === "holder_dead") {
        await cancelRun(ledger, r.run, request.reason);
      } else {
        await Promise.resolve(deps.stop?.(r.run)).catch(() => undefined);
      }
    }
    const holders = [
      ...frozen.body.holders.map((h) => ({
        holder: h.holder,
        run: { scope: reader.scope, run: h.run } as RunRef,
      })),
      ...inScope
        .filter((r) => !frozen.body.holders.some((h) => h.run === r.run.run))
        .map((r) => ({ holder: r.holder.instance, run: r.run })),
    ];
    const stops: HolderStop[] = [];
    for (const h of holders) {
      const s = await stopOf(h.run, h.holder);
      if (s) {
        stops.push(s);
      } else {
        unresolved.push(h.run);
      }
    }
    const freezeOf = (s: ErasureScopeRef): ScopeFreeze =>
      ({
        scope: s.scope,
        erasureScope: s.erasureScope,
        epoch: CONTENT_EPOCH,
        freeze: (frozen as { by: RecordRef }).by,
        holders: same(s, scope) ? holders.map((h) => h.holder) : [],
        registeredCopies: [],
        inFlightReservations: [],
      }) as ScopeFreeze;
    const freezes = [scope, ...frozen.body.copies].map(freezeOf);
    return ok(
      unresolved.length > 0
        ? { kind: "blocked", freeze: freezes[0] as ScopeFreeze, unresolved }
        : { kind: "quiesced", freezes, stops },
    );
  }

  /** The digests of every captured blob the store's records reach in `scope`, request chunks included, read before the keys go. */
  async function reachable(scope: ErasureScopeRef): Promise<string[]> {
    const out = new Set<string>();
    for (const stream of await reader.streams()) {
      for await (const e of reader.stream(stream)) {
        for (const { ref } of refsIn(e.payload)) {
          if (!same(scopeOfRef(ref), scope) || out.has(ref.digest)) {
            continue;
          }
          out.add(ref.digest);
          chunksOf(await reader.content(ref)).forEach((d) => out.add(d));
        }
      }
    }
    return [...out];
  }

  return {
    quiesce: (request) => quiesce(request),
    async erase(request, options) {
      const q = await quiesce(request);
      if (!q.ok || q.value.kind === "blocked") {
        return q.ok && q.value.kind === "blocked"
          ? ok({ kind: "blocked", unresolved: q.value.unresolved })
          : (q as Result<never, Refusal>);
      }
      const { freezes, stops } = q.value;
      const ix = await index();
      const w = await writer();
      if (!w.ok) {
        return w;
      }
      const erased: { scope: ErasureScopeRef; record: RecordRef; deleted: number }[] = [];
      for (const f of freezes) {
        const s = { scope: f.scope, erasureScope: f.erasureScope } as ErasureScopeRef;
        const done = ix.erased.get(scopeKey(s, f.epoch));
        if (done) {
          erased.push({ scope: s, record: done, deleted: 0 });
          continue;
        }
        const digests = await reachable(s);
        let record: RecordRef | undefined;
        // The receipt is recorded, with the ciphertext deleted, before custody answers the destroy.
        const evidence = {
          holders: stops
            .filter((h) => (f.holders as readonly string[]).includes(h.holder))
            .map((h) => ({ holder: h.holder, stopped: h.stopped, released: h.released })),
          rootExclusion: request.rootExclusion,
          record: async (receipt: Receipt): Promise<RecordRef | Refusal> => {
            const body = deps.erasureBody(receipt, { reason: request.reason, by: request.by });
            if (!body.ok) {
              return body.error;
            }
            const r = await append(w.value, "ledger.erasure.applied", body.value, digests);
            record = r.ok ? r.value : undefined;
            return r.ok ? r.value : r.error;
          },
        };
        const port = typeof deps.keystore === "function" ? deps.keystore(s) : deps.keystore;
        const destroyed = port
          ? await port
              .destroy(f, { ...options, evidence } as CallOptions)
              .catch(() => refusal("keystore_unavailable", "the Keystore port failed"))
          : refusal(
              "keystore_unavailable",
              "a scope's keys are destroyed through its Keystore port",
            );
        if (destroyed.kind !== "destroyed" || !record) {
          return err(destroyed.kind === "destroyed" ? failed({ code: "unrecorded" }) : destroyed);
        }
        erased.push({ scope: s, record, deleted: digests.length });
      }
      const reached = erased.map((e) => e.scope);
      const external = ix.copies
        .filter(
          (c) =>
            c.body.destination.kind === "external" &&
            c.body.sources.some((x) => reached.some((y) => same(x, y))),
        )
        .map((c) => c.by);
      return ok({ kind: "erased", erased, external });
    },
    async redact(request) {
      const { target, ref } = request ?? {};
      if (!valid(request) || !/^[a-z][a-z0-9./_@-]{0,127}$/u.test(request.rule ?? "")) {
        return no("request_invalid", "a redaction names its rule and principal");
      }
      const event = await reader.get(target as EventRef);
      if (!event || !refsIn(event.payload).some((x) => x.ref.digest === ref?.digest)) {
        return no(
          "redaction_target_invalid",
          "the target is a committed event that references the ref",
          ["target"],
        );
      }
      const old = await reader.content(ref);
      if (old.state !== "ok") {
        return no("content_unreadable", `the ref reads ${old.state}`, ["ref"]);
      }
      if (old.mediaType === REQUEST_MANIFEST_MEDIA_TYPE) {
        return no(
          "redaction_unsupported",
          "a request body is redacted chunk by chunk, not by its manifest",
          ["ref"],
        );
      }
      const w = await writer();
      if (!w.ok) {
        return w;
      }
      const out = await (request.redactor ?? credentialRedactor()).redact(old.bytes);
      const captured = await w.value
        .content(scopeOfRef(ref))
        .capture({ bytes: out.bytes, mediaType: old.mediaType });
      if (!captured.ok) {
        return captured;
      }
      const replacement = captured.value.ref as ContentRef;
      if (replacement.digest === ref.digest) {
        return no("redaction_noop", "the redactor left the content unchanged", ["redactor"]);
      }
      const body = { target, ref, replacement, rule: request.rule, by: request.by };
      const record = await append(w.value, "ledger.redaction.applied", body, [ref.digest]);
      return record.ok ? ok({ replacement, record: record.value }) : record;
    },
    async copy(refs, to, record) {
      if (!valid(record) || refs.length === 0 || refs.length > GOVERNANCE_LIMITS.copies) {
        return no("request_invalid", "a copy names 1 to 16 refs, a principal and a purpose code");
      }
      const w = await writer();
      if (!w.ok) {
        return w;
      }
      const out: { from: ContentRef; to: ContentRef }[] = [];
      let target: ErasureScopeRef | undefined;
      for (const ref of refs) {
        const c = await w.value.content(scopeOfRef(ref)).copy(ref, to);
        if (!c.ok) {
          return c;
        }
        target = c.value.provenance.scope;
        out.push({ from: ref, to: c.value.ref });
      }
      const sources = refs
        .map(scopeOfRef)
        .filter((s, i, a) => a.findIndex((x) => same(x, s)) === i);
      const body = {
        sources,
        destination: { kind: "scope", scope: target },
        copies: out,
        items: out.length,
        by: record.by,
        purpose: record.purpose,
      } as unknown as CopyPublishedBody;
      const r = await append(w.value, "data.copy.published", body);
      return r.ok ? ok({ refs: out.map((c) => c.to), record: r.value }) : r;
    },
    async exportRuns(request) {
      const profile = request.profile ?? DEFAULT_EXPORT_PROFILE;
      const { destination } = request;
      if (!valid(request) || !ID.test(destination?.id ?? "") || request.runs.length === 0) {
        return no(
          "request_invalid",
          "an export names its runs, a destination, a principal and a purpose code",
        );
      }
      const records: EventEnvelope[] = [];
      for (const run of request.runs) {
        for await (const e of reader.events(run)) {
          records.push(e);
        }
      }
      const found = records.flatMap((e) =>
        refsIn(e.payload, ["payload"]).map((x) => ({ e, ...x })),
      );
      const include = profile.content === "include";
      // Content-bearing exports are governed by T70's decision: every included ref needs one, or nothing leaves.
      const uncovered = found.find(
        (x) => include && deps.release?.covers(x.ref, destination) !== true,
      );
      if (uncovered) {
        return no(
          "release_required",
          "a content-bearing export needs a current release decision for every item",
          ["runs", uncovered.e.seq],
        );
      }
      const losses: ExportLoss[] = [];
      const content: ExportBundle["content"][number][] = [];
      const loss = (x: (typeof found)[number], action: ExportLoss["action"], reason: string) =>
        losses.push({
          run: (x.e.stream.ref as { run?: string }).run ?? "",
          seq: x.e.seq,
          path: x.path,
          action,
          reason,
        });
      for (const x of found) {
        const read = include ? await reader.content(x.ref) : undefined;
        if (read?.state !== "ok") {
          loss(x, "dropped", read ? read.state : "profile_excludes_content");
          continue;
        }
        let bytes = read.bytes;
        for (const { rule, redactor } of profile.redactors ?? []) {
          const r = await redactor.redact(bytes);
          if (r.losses.length > 0) {
            loss(x, "redacted", rule);
          }
          bytes = r.bytes;
        }
        content.push({ ref: x.ref, mediaType: read.mediaType, bytes });
      }
      // The sources are the scopes whose content left: a metadata-only export carried none.
      const sources = content
        .map((x) => scopeOfRef(x.ref))
        .filter((s, i, a) => a.findIndex((y) => same(y, s)) === i);
      if (sources.length > GOVERNANCE_LIMITS.scopes) {
        return no("bounds_exceeded", "a C0 export reads at most 16 erasure scopes");
      }
      const w = await writer();
      if (!w.ok) {
        return w;
      }
      const body = {
        sources,
        destination: {
          kind: "external",
          id: destination.id,
          profile: unwrap(
            digest({
              id: profile.id,
              content: profile.content,
              rules: (profile.redactors ?? []).map((r) => r.rule),
            }),
            PART,
          ),
          lossReport: unwrap(digest(losses), PART),
        },
        copies: [],
        items: content.length,
        by: request.by,
        purpose: request.purpose,
      } as unknown as CopyPublishedBody;
      const r = await append(w.value, "data.copy.published", body);
      return r.ok ? ok({ profile: profile.id, records, content, losses, record: r.value }) : r;
    },
  };
}
