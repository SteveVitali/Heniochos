/**
 * The erase coordinator (SD-124; T83; spec §8.5; L6 §6.3, §6.5; REQ-PLAT-527, -528, -529, -531,
 * -533), the half of the ledger's governance module that `governance.ts` does not hold. One erase
 * operation covers one source scope epoch and every copy the provenance index and the copy
 * reservations reach. Its sequence, each phase recorded on the system stream before it advances:
 * 1. **plan**: current authority for `data.erase` (the injected `authorize`), the copy inventory with
 *    its collateral scopes explicit, and `data.erase.requested`, which binds the operation's id to its
 *    request's digest;
 * 2. **the parked runs' cancel**, recorded before T71's primitive is called (REQ-RUN-406);
 * 3. **T71's primitive** (`Governance.quiesce`): the freeze, then the quiesce of live and suspended runs;
 * 4. **stop evidence**: each holder's writer stop (the primitive's) and compute stop (`compute`, over
 *    T61's `StopResult`); one unobserved stop records `data.erase.blocked` and destroys nothing;
 * 5. **destroy**: T71's `erase`, through T50's `destroy`, then `data.erase.key_destroyed` per scope;
 * 6. **propagate**: one `data.erase.copy_result` per destination, raw batch, backup, cache and
 *    recipient copy, each in its own outcome state;
 * 7. **report**: `data.erase.completed`, naming the metadata duties kept after content deletion.
 * A repeat continues from what the operation recorded; a completed operation answers its receipt.
 */
import {
  type CallOptions,
  type EventEnvelope,
  type RecordRef,
  type Refusal,
  type Result,
  type RunRef,
  digest,
  err,
  ok,
  refusal,
  requireSeams,
  unwrap,
} from "@heniochos/contracts";
import {
  type CopyPublishedBody,
  type CopyReservedBody,
  ERASURE_LIMITS,
  ERASURE_OUTCOMES,
  ERASURE_RESERVATION_CLASSES,
  type EraseBlockedBody,
  type EraseCompletedBody,
  type EraseCopyResultBody,
  type EraseRequestedBody,
  type ErasureAppliedBody,
  type ErasureScopeRef,
  type KeyDestructionProof,
  type PrincipalAuthSession,
} from "@heniochos/contracts/authority";
import type { EventDraft, StopResult } from "@heniochos/contracts/run";
import { CONTENT_EPOCH } from "./content.js";
import { type Governance, cancelRun } from "./governance.js";
import { type RunLedger, governanceSystem } from "./ledger.js";
import { foldSystem, scopeKey, systemStream } from "./system.js";
import { readWaits } from "./waits.js";

const PART = "ledger";
const CODE = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/u;
const ID = /^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u;
/** The committed bodies of the kinds the coordinator appends (`packages/contracts/schemas/ledger/`). */
export const ERASE_SCHEMAS = {
  "data.copy.reserved": {
    id: "heniochos/ledger/copy-reserved@1",
    digest: "sha256:e452f00e9454d950df69748ff9799dfbd863cc2f517ff9d2fc2f036c35bf76ee",
  },
  "data.erase.requested": {
    id: "heniochos/ledger/erase-requested@1",
    digest: "sha256:3639bb3e809ed41aa68a280be3a2ec409f6ad385cec3ff7edf7cef25d50dfed8",
  },
  "data.erase.blocked": {
    id: "heniochos/ledger/erase-blocked@1",
    digest: "sha256:9db0b4244a30fb1a65a5a17921fdcadc3f95ae55c0336376220411283666ae8d",
  },
  "data.erase.key_destroyed": {
    id: "heniochos/ledger/erase-key-destroyed@1",
    digest: "sha256:2a28001442c24778746d974d2723bcc77bd42bdc51d712d57d7ba3d493e559e5",
  },
  "data.erase.copy_result": {
    id: "heniochos/ledger/erase-copy-result@1",
    digest: "sha256:cd434d50a9b71e48be789f5e44c8c9928226c4f62fed1bab64f175c3b0c88eeb",
  },
  "data.erase.completed": {
    id: "heniochos/ledger/erase-completed@1",
    digest: "sha256:57853393c6917bcdaf5fcb264483f529bc3682fc305f590e89bde8334a1a7376",
  },
} as const;
type EraseKind = keyof typeof ERASE_SCHEMAS;
export type ErasureOutcome = (typeof ERASURE_OUTCOMES)[number];
export type ErasureTarget = EraseCopyResultBody["target"];

/** Current authority for a principal action over scopes (T31's ports, bound by the composition): the principal it acts for, or a refusal. */
export type EraseAuthorize = (
  request: {
    readonly session: PrincipalAuthSession;
    readonly action: "data.erase" | "content.export";
    readonly scopes: readonly ErasureScopeRef[];
  },
  options?: CallOptions,
) => Promise<Result<{ readonly principal: string }, Refusal>>;
/** A holder's compute stop: T61's `StopResult` over the run's placements, or `none` when the run placed no compute (the composition's binding says which). */
export type ComputeStop = (
  holder: { readonly run: RunRef; readonly holder: string },
  options?: CallOptions,
) => Promise<StopResult | { readonly kind: "none" }>;
/** One place a copy of the scope's data may live outside the store: a configured destination, a raw batch, a backup, a cache or a recipient copy. */
export interface ErasureDestination {
  readonly kind: Exclude<ErasureTarget["kind"], "scope">;
  readonly id: string;
  erase(
    request: {
      readonly operation: string;
      readonly scope: ErasureScopeRef;
      readonly epoch: number;
    },
    options?: CallOptions,
  ): Promise<{ readonly outcome: ErasureOutcome; readonly evidence?: readonly RecordRef[] }>;
}
export interface EraseCoordinatorDeps {
  readonly authorize: EraseAuthorize;
  readonly compute: ComputeStop;
  readonly destinations?: readonly ErasureDestination[];
}
export interface EraseRequest {
  /** The operation's id: a repeat with the same request continues it, and another request under it is refused. */
  readonly operation: string;
  readonly scope: ErasureScopeRef;
  /** A snake_case reason code. */
  readonly reason: string;
  readonly session: PrincipalAuthSession;
  /** The copy scopes the caller accepts destroying although they also hold another source's content. */
  readonly collateral?: readonly ErasureScopeRef[];
  readonly rootExclusion: KeyDestructionProof["rootExclusion"];
}
export interface ReserveRequest {
  readonly reservation: string;
  readonly class: CopyReservedBody["class"];
  readonly sources: readonly ErasureScopeRef[];
  readonly destination: CopyReservedBody["destination"];
  readonly session: PrincipalAuthSession;
  /** A snake_case purpose code. */
  readonly purpose: string;
}
/** One entry of a scope's copy inventory: an inherited run, a reserved copy or a published one, with the scope it destroys with the source. */
export interface CopyInventoryEntry {
  readonly class: NonNullable<EraseCopyResultBody["class"]>;
  readonly id: string;
  readonly state: "inherited" | "reserved" | "published";
  readonly target: ErasureTarget;
  /** The in-store scope an erasure of the source destroys with it. */
  readonly collateral?: ErasureScopeRef;
  /** That scope also holds content of a source outside this erasure, so the request must accept it. */
  readonly mixed?: boolean;
  /** The reservation or publication record. */
  readonly record?: RecordRef;
}
export interface ErasureCopyResult {
  readonly target: ErasureTarget;
  readonly class?: EraseCopyResultBody["class"];
  readonly outcome: ErasureOutcome;
  readonly evidence: readonly RecordRef[];
  readonly attempt: number;
}
/** The operation's receipt, from its records: L6's `ErasureReceipt` at C0. */
export interface ErasureReceipt {
  readonly operation: string;
  readonly phase: "pending" | "blocked" | EraseCompletedBody["state"];
  readonly scope: ErasureScopeRef;
  readonly epoch: number;
  readonly requested: RecordRef;
  readonly blocked?: Pick<EraseBlockedBody, "phase" | "reason" | "holders">;
  readonly keys: "pending" | "destroyed";
  /** The observed compute stops the report counted. */
  readonly compute: number;
  readonly copies: readonly ErasureCopyResult[];
  readonly escrow?: EraseCompletedBody["escrow"];
  readonly ciphertext?: EraseCompletedBody["ciphertext"];
  readonly metadata: EraseCompletedBody["metadata"];
  readonly report?: RecordRef;
  readonly assurance: "engineering-only";
  readonly legalDisposition: "unresolved";
}
export interface EraseCoordinator {
  /** The scope's copy inventory now: inherited runs, reservations and publications, each with its collateral scope. */
  inventory(scope: ErasureScopeRef): Promise<Result<readonly CopyInventoryEntry[], Refusal>>;
  /** Reserves a copy, derivation or export against its sources' generation (`data.copy.reserved`); a frozen source refuses it `scope_frozen`. */
  reserve(request: ReserveRequest, options?: CallOptions): Promise<Result<RecordRef, Refusal>>;
  erase(request: EraseRequest, options?: CallOptions): Promise<Result<ErasureReceipt, Refusal>>;
  status(
    operation: string,
    session: PrincipalAuthSession,
    options?: CallOptions,
  ): Promise<Result<ErasureReceipt, Refusal>>;
}

/** What the system stream holds about one operation. */
interface Operation {
  requested?: { readonly by: RecordRef; readonly body: EraseRequestedBody };
  blocked?: EraseBlockedBody;
  readonly keys: Set<string>;
  readonly results: Map<string, ErasureCopyResult>;
  completed?: { readonly by: RecordRef; readonly body: EraseCompletedBody };
}
const no = <T>(code: string, why: string, path: readonly (string | number)[] = []) =>
  err(refusal(code, why, path)) as Result<T, Refusal>;
const same = (a: ErasureScopeRef, b: ErasureScopeRef): boolean => scopeKey(a, 0) === scopeKey(b, 0);
const targetKey = (t: { readonly kind: string; readonly id: string }) => `${t.kind}:${t.id}`;
const at = (e: EventEnvelope): RecordRef =>
  ({ stream: e.stream, seq: e.seq, hash: e.hash }) as RecordRef;
const classOf = (s: ErasureScopeRef): CopyInventoryEntry["class"] =>
  s.erasureScope.startsWith("dataset:")
    ? "dataset"
    : s.erasureScope.startsWith("export:")
      ? "export"
      : "own_child";

/** The erase coordinator over `ledger` and T71's governance module, whose freeze/quiesce primitive and erasure it calls. */
export function createEraseCoordinator(
  ledger: RunLedger,
  governance: Governance,
  deps: EraseCoordinatorDeps,
): EraseCoordinator {
  requireSeams(PART, deps, ["authorize", "compute"]);
  const { reader } = ledger;
  const destinations = deps.destinations ?? [];
  const ours = (s: ErasureScopeRef | undefined) =>
    s !== undefined && ID.test(s.erasureScope ?? "") && same(s, { ...s, scope: reader.scope });

  async function records(): Promise<EventEnvelope[]> {
    const out: EventEnvelope[] = [];
    for await (const e of reader.stream(systemStream(reader.scope))) {
      out.push(e);
    }
    return out;
  }
  function operations(es: readonly EventEnvelope[]): Map<string, Operation> {
    const ops = new Map<string, Operation>();
    for (const e of es) {
      const b = e.payload as { readonly operation?: string };
      if (!e.kind.startsWith("data.erase.") || typeof b.operation !== "string") {
        continue;
      }
      const op: Operation = ops.get(b.operation) ?? { keys: new Set<string>(), results: new Map() };
      ops.set(b.operation, op);
      if (e.kind === "data.erase.requested") {
        op.requested = { by: at(e), body: e.payload as EraseRequestedBody };
      } else if (e.kind === "data.erase.blocked") {
        op.blocked = e.payload as EraseBlockedBody;
      } else if (e.kind === "data.erase.key_destroyed") {
        op.keys.add(scopeKey((e.payload as { scope: ErasureScopeRef }).scope, CONTENT_EPOCH));
      } else if (e.kind === "data.erase.copy_result") {
        const r = e.payload as EraseCopyResultBody;
        const { target, outcome, evidence, attempt } = r;
        op.results.set(targetKey(target), {
          target,
          ...(r.class ? { class: r.class } : {}),
          outcome,
          evidence,
          attempt,
        });
      } else if (e.kind === "data.erase.completed") {
        op.completed = { by: at(e), body: e.payload as EraseCompletedBody };
      }
    }
    return ops;
  }
  /** Appends one record through a governance writer taken for it, as T71's module does, so neither supersedes the other's next append. */
  async function append(kind: EraseKind, payload: unknown): Promise<Result<RecordRef, Refusal>> {
    const w = await governanceSystem(ledger);
    if (!w.ok) {
      return no("system_append_failed", `the system writer is unavailable (${w.error.code})`);
    }
    const r = await w.value.tryAppend([
      { kind, schema: ERASE_SCHEMAS[kind], payload } as EventDraft,
    ]);
    if (r.ok) {
      const { seq, hash } = r.value.head;
      return ok({ stream: w.value.stream, seq, hash } as RecordRef);
    }
    return r.error.code === "refused" && r.error.detail.code === "scope_frozen"
      ? err(r.error.detail)
      : no("system_append_failed", `the system stream refused the record (${r.error.code})`);
  }
  async function authorize(
    session: PrincipalAuthSession,
    action: "data.erase" | "content.export",
    scopes: readonly ErasureScopeRef[],
    options?: CallOptions,
  ): Promise<Result<string, Refusal>> {
    if (!(session?.ceiling ?? []).includes(action)) {
      return no("forbidden", `the auth session's ceiling holds no ${action}`, ["session"]);
    }
    const r = await Promise.resolve()
      .then(() => deps.authorize({ session, action, scopes }, options))
      .catch(() => err(refusal("forbidden", "the authority check failed")));
    if (!r.ok) {
      return r;
    }
    return ID.test(r.value.principal)
      ? ok(r.value.principal)
      : no("forbidden", "the authority check named no principal");
  }

  /** The inventory over the system stream's records: inherited runs, then every reserved and published copy the source reaches, transitively. */
  async function inventoryOf(
    es: readonly EventEnvelope[],
    scope: ErasureScopeRef,
  ): Promise<CopyInventoryEntry[]> {
    const out: CopyInventoryEntry[] = [];
    const scopeTarget = (s: ErasureScopeRef) =>
      ({ kind: "scope", id: s.erasureScope }) as unknown as ErasureTarget;
    for (const stream of await reader.streams()) {
      const run = stream.kind === "run" ? (stream.ref as RunRef) : undefined;
      let created: { readonly parent?: unknown; readonly forkOf?: unknown } | undefined;
      for await (const e of run ? reader.events(run) : []) {
        created = e.payload as typeof created;
        break;
      }
      if (run && (created?.parent || created?.forkOf)) {
        if (same(await reader.erasureScope(run), scope)) {
          const target = scopeTarget(scope);
          out.push({ class: "inherited", id: run.run, state: "inherited", target });
        }
      }
    }
    const reserved = es
      .filter((e) => e.kind === "data.copy.reserved")
      .map((e) => ({ by: at(e), body: e.payload as CopyReservedBody }));
    const copies = foldSystem(es).copies;
    // The scopes the source reaches through any reserved or published copy, transitively; `reached`
    // grows as the loop finds copies of copies, and the loop visits each scope it adds.
    const reached = [scope];
    const inReach = (s: ErasureScopeRef) => reached.some((x) => same(x, s));
    for (const from of reached) {
      for (const { sources, destination: d } of [...reserved, ...copies].map((x) => x.body)) {
        if (d.kind === "scope" && sources.some((s) => same(s, from)) && !inReach(d.scope)) {
          reached.push(d.scope);
        }
      }
    }
    const lands = (d: CopyReservedBody["destination"], c: CopyPublishedBody["destination"]) =>
      d.kind === "scope"
        ? c.kind === "scope" && same(c.scope, d.scope)
        : c.kind === "external" && c.id === d.id;
    const entry = (
      dest: CopyReservedBody["destination"],
      base: Omit<CopyInventoryEntry, "target" | "collateral" | "mixed">,
    ): CopyInventoryEntry => {
      if (dest.kind === "external") {
        return {
          ...base,
          target: { kind: "destination", id: dest.id } as unknown as ErasureTarget,
        };
      }
      // A scope copy also holding content from outside the reach destroys unrelated data with the source.
      const mixed = copies.some(
        (c) => lands(dest, c.body.destination) && !c.body.sources.every(inReach),
      );
      return {
        ...base,
        target: scopeTarget(dest.scope),
        collateral: dest.scope,
        ...(mixed ? { mixed } : {}),
      };
    };
    for (const r of reserved.filter((x) => x.body.sources.some(inReach))) {
      const done = copies.some((c) => lands(r.body.destination, c.body.destination));
      const state = done ? "published" : "reserved";
      out.push(
        entry(r.body.destination, {
          class: r.body.class,
          id: r.body.reservation,
          state,
          record: r.by,
        }),
      );
    }
    for (const c of copies.filter((x) => x.body.sources.some(inReach))) {
      const d = c.body.destination;
      if (!reserved.some((r) => lands(r.body.destination, d))) {
        const dest = (
          d.kind === "scope" ? d : { kind: "external", id: d.id }
        ) as CopyReservedBody["destination"];
        const cls = d.kind === "scope" ? classOf(d.scope) : "export";
        out.push(
          entry(dest, { class: cls, id: `copy-${c.by.seq}`, state: "published", record: c.by }),
        );
      }
    }
    return out;
  }

  /** Records a blocked phase, once per distinct reason and holder set, and answers the receipt. */
  async function block(
    op: Operation,
    blocked: Pick<EraseBlockedBody, "phase" | "reason" | "holders">,
    operation: string,
  ): Promise<Result<ErasureReceipt, Refusal>> {
    const body = {
      operation,
      ...blocked,
      holders: blocked.holders.slice(0, ERASURE_LIMITS.holders),
    };
    if (JSON.stringify(op.blocked) !== JSON.stringify(body)) {
      const r = await append("data.erase.blocked", body);
      if (!r.ok) {
        return r;
      }
      op.blocked = body as unknown as EraseBlockedBody;
    }
    return ok(receiptOf(op));
  }
  function receiptOf(op: Operation): ErasureReceipt {
    const req = op.requested as NonNullable<Operation["requested"]>;
    const done = op.completed?.body;
    const keys = op.keys.has(scopeKey(req.body.scope, req.body.epoch));
    const blocked = op.blocked
      ? { phase: op.blocked.phase, reason: op.blocked.reason, holders: op.blocked.holders }
      : undefined;
    return {
      operation: req.body.operation,
      phase: done?.state ?? (blocked ? "blocked" : "pending"),
      scope: req.body.scope,
      epoch: req.body.epoch,
      requested: req.by,
      ...(blocked && !done ? { blocked } : {}),
      keys: keys ? "destroyed" : "pending",
      compute: done?.compute ?? 0,
      copies: [...op.results.values()],
      ...(done ? { escrow: done.escrow, ciphertext: done.ciphertext } : {}),
      metadata: done?.metadata ?? [],
      ...(op.completed ? { report: op.completed.by } : {}),
      assurance: "engineering-only",
      legalDisposition: "unresolved",
    };
  }
  /** One destination's outcome through its adapter; a throw or an outcome outside L6's states is `failed`. */
  async function reach(
    d: ErasureDestination,
    request: Parameters<ErasureDestination["erase"]>[0],
    options?: CallOptions,
  ): Promise<{ readonly outcome: ErasureOutcome; readonly evidence: readonly RecordRef[] }> {
    const r = await Promise.resolve()
      .then(() => d.erase(request, options))
      .catch(() => undefined);
    return r && ERASURE_OUTCOMES.includes(r.outcome)
      ? { outcome: r.outcome, evidence: (r.evidence ?? []).slice(0, ERASURE_LIMITS.evidence) }
      : { outcome: "failed", evidence: [] };
  }

  async function erase(
    request: EraseRequest,
    options?: CallOptions,
  ): Promise<Result<ErasureReceipt, Refusal>> {
    const { operation, scope, reason } = request ?? ({} as Partial<EraseRequest>);
    const collateral = request?.collateral ?? [];
    if (
      !ID.test(operation ?? "") ||
      !ours(scope) ||
      !CODE.test(reason ?? "") ||
      !collateral.every(ours) ||
      request.rootExclusion?.observed !== true
    ) {
      return no(
        "request_invalid",
        "an erase names its operation, a scope of this store, a reason code and the observed root exclusion",
      );
    }
    const by = await authorize(request.session, "data.erase", [scope, ...collateral], options);
    if (!by.ok) {
      return by;
    }
    const keyOf = (s: ErasureScopeRef) => scopeKey(s, CONTENT_EPOCH);
    const bound = unwrap(
      digest({ operation, scope, reason, by: by.value, collateral: collateral.map(keyOf).sort() }),
      PART,
    );
    let es = await records();
    const op: Operation = operations(es).get(operation) ?? { keys: new Set(), results: new Map() };
    if (op.requested && op.requested.body.request !== bound) {
      return no("operation_conflict", "the operation id names another erase request", [
        "operation",
      ]);
    }
    if (op.completed) {
      return ok(receiptOf(op));
    }
    // 1. Plan: the copy inventory, its collateral scopes explicit, and the persisted operation.
    if (!op.requested) {
      const inventory = await inventoryOf(es, scope);
      // The collateral scopes are the published scope copies: an erasure destroys each with the source.
      const scopes = inventory.flatMap((x) =>
        x.collateral && x.state === "published" ? [x.collateral] : [],
      );
      const unique = scopes.filter((s, i) => scopes.findIndex((x) => same(x, s)) === i);
      const unaccepted = inventory.find(
        (x) => x.mixed && !collateral.some((c) => same(c, x.collateral as ErasureScopeRef)),
      );
      if (unaccepted) {
        return no(
          "collateral_unaccepted",
          "a copy scope also holds another source's content; the request must accept destroying it",
          ["collateral"],
        );
      }
      const frozen = foldSystem(es).frozen.get(keyOf(scope));
      if (frozen && frozen.body.operation !== operation) {
        return no("scope_frozen", "another erasure froze the scope", ["scope"]);
      }
      if (unique.length > ERASURE_LIMITS.scopes || inventory.length > ERASURE_LIMITS.outcomes) {
        return no("bounds_exceeded", "a C0 erase reaches at most 16 copy scopes and 64 copies");
      }
      const body = {
        operation,
        request: bound,
        scope,
        epoch: CONTENT_EPOCH,
        inventory: unwrap(digest(inventory), PART),
        copies: inventory.length,
        collateral: unique,
        reason,
        by: by.value,
      };
      const r = await append("data.erase.requested", body);
      if (!r.ok) {
        return r;
      }
      op.requested = { by: r.value, body: body as unknown as EraseRequestedBody };
    }
    // 2. The parked runs' cancel, recorded before T71's primitive (REQ-RUN-406: a cancel moves a parked run on).
    const parked: { run: RunRef; holder: string }[] = [];
    for (const r of await ledger.open()) {
      if (same(await reader.erasureScope(r.run), scope)) {
        if ((await readWaits(reader, r.run, 0, options)).parked) {
          if (await cancelRun(ledger, r.run, reason)) {
            parked.push({ run: r.run, holder: r.holder.instance });
          }
        }
      }
    }
    // 3. T71's primitive: the freeze, then the quiesce of live and suspended runs.
    const quiesce = { scope, reason, by: by.value, cancelRuns: true, operation };
    const q = await governance.quiesce(quiesce, options);
    if (!q.ok) {
      return q;
    }
    if (q.value.kind === "blocked") {
      const holders = q.value.unresolved.map((x) => ({ run: x.run }));
      const blocked = { phase: "quiescing", reason: "holder_stop_unobserved", holders };
      return block(op, blocked as unknown as EraseBlockedBody, operation);
    }
    // 4. Every holder's compute stop is observed before any key is destroyed.
    const unseen: { run: string; holder: string }[] = [];
    let stops = 0;
    for (const h of [...q.value.stops, ...parked]) {
      const c = await Promise.resolve()
        .then(() => deps.compute({ run: h.run, holder: h.holder }, options))
        .catch(() => ({ kind: "unsupported" }) as const);
      stops += c.kind === "confirmed" ? 1 : 0;
      if (c.kind !== "confirmed" && c.kind !== "none") {
        unseen.push({ run: h.run.run, holder: h.holder });
      }
    }
    if (unseen.length > 0) {
      const holders = unseen as unknown as EraseBlockedBody["holders"];
      const blocked = { phase: "quiescing", reason: "compute_stop_unobserved", holders } as const;
      return block(op, blocked, operation);
    }
    // 5. Destroy through T71's erasure and T50's destroy; each scope's receipt is already recorded.
    const e = await governance.erase({ ...quiesce, rootExclusion: request.rootExclusion }, options);
    if (!e.ok || e.value.kind === "blocked") {
      const holders = e.ok && e.value.kind === "blocked" ? e.value.unresolved : [];
      const blocked = {
        phase: e.ok ? "quiescing" : "destroying",
        reason: e.ok ? "holder_stop_unobserved" : e.error.code,
        holders: holders.map((x) => ({ run: x.run })),
      } as unknown as EraseBlockedBody;
      return block(op, blocked, operation);
    }
    const erased = e.value.erased;
    for (const x of erased.filter((y) => !op.keys.has(keyOf(y.scope)))) {
      const body = { operation, scope: x.scope, epoch: CONTENT_EPOCH, erasure: x.record };
      const r = await append("data.erase.key_destroyed", { ...body, deleted: x.deleted });
      if (!r.ok) {
        return r;
      }
      op.keys.add(keyOf(x.scope));
    }
    // 6. Propagate: each listed copy and each destination reported with its own outcome.
    es = await records();
    const sys = foldSystem(es);
    const erasedBy = (s: ErasureScopeRef) => sys.erased.get(keyOf(s));
    const source = erasedBy(scope) as RecordRef;
    const freeze = sys.frozen.get(keyOf(scope))?.by as RecordRef;
    const results: Omit<ErasureCopyResult, "attempt">[] = [];
    const used = new Set<string>();
    const ask = async (d: ErasureDestination | undefined, fallback: ErasureOutcome) =>
      d
        ? (used.add(targetKey(d)),
          await reach(d, { operation, scope, epoch: CONTENT_EPOCH }, options))
        : { outcome: fallback, evidence: [] };
    const exportsOut: RecordRef[] = [];
    for (const x of await inventoryOf(es, scope)) {
      if (x.target.kind === "scope") {
        const rec = x.collateral ? erasedBy(x.collateral) : source;
        // A reservation never published leaves no copy: the freeze refuses its publication.
        const evidence = rec ?? (x.state === "reserved" ? freeze : undefined);
        const outcome = evidence ? "verified_deleted" : "unknown";
        results.push({
          target: x.target,
          class: x.class,
          outcome,
          evidence: evidence ? [evidence] : [],
        });
        continue;
      }
      const find = (kind: ErasureDestination["kind"]) =>
        destinations.find((d) => d.kind === kind && d.id === x.target.id);
      results.push({
        target: x.target,
        class: x.class,
        ...(await ask(find("destination"), "unsupported")),
      });
      if (x.state === "published") {
        // Whatever the recipient downloaded is outside the store's control unless an adapter reaches it.
        const target = { kind: "recipient_copy", id: x.target.id } as unknown as ErasureTarget;
        results.push({
          target,
          class: x.class,
          ...(await ask(find("recipient_copy"), "out_of_control")),
        });
        exportsOut.push(x.record as RecordRef);
      }
    }
    for (const d of destinations.filter((y) => !used.has(targetKey(y)))) {
      results.push({
        target: { kind: d.kind, id: d.id } as unknown as ErasureTarget,
        ...(await reach(d, { operation, scope, epoch: CONTENT_EPOCH }, options)),
      });
    }
    for (const x of results) {
      const before = op.results.get(targetKey(x.target));
      if (before?.outcome === "verified_deleted") {
        continue;
      }
      const result = { ...x, attempt: (before?.attempt ?? 0) + 1 };
      const r = await append("data.erase.copy_result", { operation, ...result });
      if (!r.ok) {
        return r;
      }
      op.results.set(targetKey(x.target), result);
    }
    // 7. Report: complete only with every destination deleted and no escrow or ciphertext residual.
    const applied = es
      .filter((x) => x.kind === "ledger.erasure.applied")
      .map((x) => x.payload as ErasureAppliedBody)
      .filter((b) => erased.some((y) => same(y.scope, b.scope)));
    const escrow = applied.some((b) => b.escrowPending) ? "pending" : "none";
    const ciphertext = applied.some((b) => b.residuals.length > 0) ? "residual" : "deleted";
    const outcomes = [...op.results.values()].map(({ target, outcome }) => ({ target, outcome }));
    const complete =
      escrow === "none" &&
      ciphertext === "deleted" &&
      outcomes.every((x) => x.outcome === "verified_deleted");
    const metadata = [
      { duty: "structural_history", record: source },
      { duty: "provenance_journal", record: op.requested.by },
      ...exportsOut.map((record) => ({ duty: "metadata_export", record })),
    ].slice(0, ERASURE_LIMITS.duties);
    const report = {
      operation,
      state: complete ? "complete" : "residual",
      keys: "destroyed",
      ciphertext,
      escrow,
      compute: stops,
      outcomes: outcomes.slice(0, ERASURE_LIMITS.outcomes),
      metadata,
      assurance: "engineering-only",
      legal: "unresolved",
    } as unknown as EraseCompletedBody;
    const r = await append("data.erase.completed", report);
    if (!r.ok) {
      return r;
    }
    op.completed = { by: r.value, body: report };
    return ok(receiptOf(op));
  }

  return {
    async inventory(scope) {
      return ours(scope)
        ? ok(await inventoryOf(await records(), scope))
        : no("request_invalid", "an inventory names a scope of this store", ["scope"]);
    },
    async reserve(request, options) {
      const { reservation, sources, destination } = request ?? ({} as Partial<ReserveRequest>);
      if (
        !ID.test(reservation ?? "") ||
        !ERASURE_RESERVATION_CLASSES.includes(request.class) ||
        !sources?.length ||
        sources.length > ERASURE_LIMITS.scopes ||
        !sources.every(ours) ||
        !(destination?.kind === "scope"
          ? ours(destination.scope)
          : ID.test(destination?.id ?? "")) ||
        !CODE.test(request.purpose ?? "")
      ) {
        return no(
          "request_invalid",
          "a reservation names its id, class, 1 to 16 source scopes of this store, a destination and a purpose code",
        );
      }
      const scopes = [...sources, ...(destination.kind === "scope" ? [destination.scope] : [])];
      const by = await authorize(request.session, "content.export", scopes, options);
      if (!by.ok) {
        return by;
      }
      const body = {
        reservation,
        class: request.class,
        sources,
        epoch: CONTENT_EPOCH,
        destination,
        by: by.value,
        purpose: request.purpose,
      };
      const earlier = (await records()).find(
        (e) =>
          e.kind === "data.copy.reserved" &&
          (e.payload as CopyReservedBody).reservation === reservation,
      );
      if (earlier) {
        return JSON.stringify(unwrap(digest(earlier.payload), PART)) ===
          JSON.stringify(unwrap(digest(body), PART))
          ? ok(at(earlier))
          : no("reservation_conflict", "the reservation id names another reservation", [
              "reservation",
            ]);
      }
      return append("data.copy.reserved", body);
    },
    erase: (request, options) => erase(request, options),
    async status(operation, session, options) {
      const op = operations(await records()).get(operation);
      const scopes = op?.requested ? [op.requested.body.scope] : [];
      const by = await authorize(session, "data.erase", scopes, options);
      if (!by.ok) {
        return by;
      }
      return op?.requested
        ? ok(receiptOf(op))
        : no("not_found", "no erase operation has this id", ["operation"]);
    },
  };
}
