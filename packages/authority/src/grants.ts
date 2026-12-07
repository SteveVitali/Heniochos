/**
 * The per-run grant table (REQ-SEC-200, REQ-SEC-201; SD-108; S3 §3.5, §3.7, §3.10, §3.12, §4.7, §5;
 * ADR-133). This module is internal to `authority`: the package index exports only the read-only
 * `GrantSetView` type, so no other part holds a mutator. The table lives in the trusted host process
 * (never in model context, a sandbox-writable path or a repository file) and is rebuilt from its
 * ledger records after a crash.
 *
 * A grant set changes in exactly four ways, each recorded through the injected recorder before it
 * takes effect, so a grant matches only once its ledger record exists: approval minting (within the
 * matched `ask` grant, which it carves, or, for decision 1's egress ask, an unmatched `net.connect` under
 * the unmatched default `ask`; T94n.4a), derivation for a child run (contained in a parent grant),
 * the run's own narrowing (never a widening), and revocation (operator, cascade, expiry, exhaustion,
 * fidelity). The floor bound at admission is frozen; nothing here changes it.
 *
 * T31 (ADR-136, ADR-139): no grant names a principal action (REQ-SEC-209's floor invariant), so opening
 * a table or minting with one is refused `principal_action_in_run`; and the bound record carries the
 * operator layer bound at admission, over the same floor.
 *
 * T49 (ADR-187): an injected `check` judges each version before its change is recorded, the bound set
 * included, so the enforceability check runs at admission and on every grant-set change; a refusal
 * records nothing and leaves the set as it was.
 */
import {
  type Digest,
  type RecordRef,
  type Refusal,
  type Result,
  type StoreScope,
  digest,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import {
  type CapabilityKind,
  type CapabilityRequirement,
  GRANT_CASCADE_LIMIT,
  GRANT_SET_VOCABULARIES,
  type GrantRevoked,
  PRINCIPAL_ACTIONS,
  type QualifiedSourceGrant,
  REVOCATION_CAUSES,
} from "@heniochos/contracts/authority";
import type { BoundFloor, FLOOR_RULES } from "./floor.js";
import type { OperatorLayer } from "./operator.js";
import type { GrantMode, InputLayer, PolicyRequest, PolicyResolution } from "./policy.js";
import { contains, normalizeCapability } from "./scopes.js";
import { admitCapabilityKind } from "./vocabulary.js";

export type Grant = QualifiedSourceGrant;
export type RevocationCause = (typeof REVOCATION_CAUSES)[number];
/** A forbid rule of the set: a policy forbid with its capability, or a floor rule by id (S3 §3.7 `ForbidRule`). */
export interface ForbidRule {
  readonly id: string;
  readonly kind: CapabilityKind | "*";
  readonly capability?: CapabilityRequirement;
  readonly layer: InputLayer | "floor";
  readonly floor: boolean;
}
/** A read-only view of one version of a run's grant set; never handed to the model or a tool. It serialises to its identity only. */
export interface GrantSetView {
  readonly runId: string;
  readonly version: number;
  readonly digest: Digest;
  readonly vocabularies: typeof GRANT_SET_VOCABULARIES;
  readonly unmatched: "ask" | "deny";
  readonly floor: BoundFloor;
  grants(filter?: { readonly kind?: CapabilityKind }): readonly Grant[];
  forbids(): readonly ForbidRule[];
  /** The recorded, active grants that contain `requirement` at instant `at` (unexpired), less an `ask` grant an approval minted out of for it. */
  matching(requirement: CapabilityRequirement, at?: string): readonly Grant[];
  toJSON(): { readonly runId: string; readonly version: number; readonly digest: Digest };
}
/** A change the recorder must make durable before the table applies it; `revoked` carries its `heniochos/authority/grant-revoked@1` body. */
export type GrantChange =
  | {
      readonly op: "bound";
      readonly runId: string;
      readonly version: 1;
      readonly digest: Digest;
      readonly grants: readonly Grant[];
      readonly floorDigest: Digest;
      readonly policyDigests: PolicyResolution["policyDigests"];
      readonly outcomes: PolicyResolution["outcomes"];
      readonly operator?: OperatorLayer;
    }
  | {
      readonly op: "issued";
      readonly runId: string;
      readonly version: number;
      readonly digest: Digest;
      readonly grant: Grant;
      readonly replaces?: string;
      /** Set only by decision 1's mint (T94n.4a; ADR-348): admission judges it against its ceiling plus this grant. */
      readonly basis?: "default-ask";
    }
  | { readonly op: "revoked"; readonly runId: string; readonly body: GrantRevoked };
/** Makes a change durable and returns its committed record; a rejection or a non-record means nothing was recorded. */
export type GrantRecorder = (change: GrantChange) => Promise<RecordRef>;
export interface GrantTableDeps {
  readonly runId: string;
  readonly store: StoreScope;
  readonly record: GrantRecorder;
  readonly ids: () => string;
  /** The operator layer bound at admission (OQ-07 #3; ADR-139): recorded in the bound record, over this admission's floor. */
  readonly operator?: OperatorLayer;
  /** Judges the version a change would make before it is recorded (T49; ADR-187); a refusal records nothing. */
  readonly check?: (pending: GrantSetView, change: GrantChange) => Promise<Refusal | null>;
}
/**
 * A run's set as its revision-2 `authority.grants.bound` record holds it, with its later revocations in
 * commit order (T94f; ADR-306): the table reopens over it, recording nothing, and keeps the recorded ids.
 */
export interface ReopenedSet {
  readonly grants: readonly Grant[];
  readonly digest: Digest;
  readonly revoked: readonly GrantRevoked[];
}
export interface NarrowingProposal {
  readonly drop?: readonly string[];
  readonly lower?: readonly string[];
  readonly shrink?: readonly {
    readonly grant: string;
    readonly capability: CapabilityRequirement;
  }[];
}
export interface ChildRequest {
  readonly child: string;
  readonly spawn: CapabilityRequirement;
  readonly unattended: boolean;
  readonly requests: readonly PolicyRequest[];
}
export interface Derivation {
  readonly grants: readonly Grant[];
  readonly dropped: readonly PolicyRequest[];
  readonly forbids: readonly ForbidRule[];
  readonly floor: BoundFloor;
  readonly unmatched: "ask" | "deny";
}
export interface ApprovalMint {
  readonly approval: string;
  readonly resolution: RecordRef;
  /** The matched `ask` grant the mint is carved out of; decision 1's mint names none. */
  readonly ask?: string;
  /**
   * `default-ask`: decision 1's mint (T94n.4a; ADR-348; the operator's addendum 21, item 30), of a
   * `net.connect` no grant matches under the unmatched default `ask`, scoped to the run, with no carve.
   */
  readonly basis?: "default-ask";
  readonly capability: CapabilityRequirement;
  readonly scopeKind: "run" | "standing";
  /** The minted grant's expiry: stage B gives every standing grant a finite one (REQ-SEC-618; T58). */
  readonly expiresAt?: string;
  /** Records this mint's `issued` change in place of the table's recorder: approval stage B commits it with its issuance result in one transaction (T58; ADR-209). */
  readonly commit?: GrantRecorder;
}
export interface GrantTable {
  view(): GrantSetView;
  mint(m: ApprovalMint): Promise<Result<Grant, Refusal>>;
  derive(c: ChildRequest): Promise<Result<Derivation, Refusal>>;
  narrow(p: NarrowingProposal): Promise<Result<GrantSetView, Refusal>>;
  revoke(grant: string, cause: RevocationCause): Promise<Result<GrantSetView, Refusal>>;
}

const ID = /^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u;
const capOf = (g: Grant): CapabilityRequirement =>
  ({ kind: g.kind, scope: g.scope }) as CapabilityRequirement;
const stricter = (a: GrantMode, b: GrantMode): GrantMode =>
  a === "ask" || b === "ask" ? "ask" : "permit";
const freeze = <T>(v: T): T => {
  if (typeof v === "object" && v !== null && !Object.isFrozen(v)) {
    for (const k of Reflect.ownKeys(v)) {
      freeze((v as Record<string | symbol, unknown>)[k]);
    }
    Object.freeze(v);
  }
  return v;
};
const isRecordRef = (r: unknown): r is RecordRef =>
  typeof r === "object" &&
  r !== null &&
  typeof (r as RecordRef).hash === "string" &&
  Number.isSafeInteger((r as RecordRef).seq);
/** REQ-SEC-209's floor invariant: a principal action is decided with a principal subject, and no run's grant table ever holds one. */
const principalAction = (kind: unknown, path: readonly (string | number)[]): Refusal | null =>
  (PRINCIPAL_ACTIONS as readonly unknown[]).includes(kind)
    ? refusal(
        "principal_action_in_run",
        "no run's grant table holds a principal action; it is decided with a principal subject",
        path,
      )
    : null;
const FLOOR_KINDS: Readonly<Record<(typeof FLOOR_RULES)[number], CapabilityKind>> = {
  "floor/protected-paths": "fs.write",
  "floor/git-push": "exec",
  "floor/history-rewrite": "exec",
  "floor/secret-unbound": "secret.use",
  "floor/foreign-store": "state.write",
  "floor/unattended-unsandboxed": "sandbox.weaken",
};

/**
 * Opens a run's grant table from its admission resolution. The bound set (version 1) is recorded
 * first; until that record exists the table does not open, so no admitted grant can match. Given a
 * `reopened` set (T94f), the table is rebuilt from its records instead: nothing is recorded, and each
 * version's digest must equal its record's, or the reopen is refused `digest_mismatch`.
 */
export async function openGrantTable(
  resolution: PolicyResolution,
  deps: GrantTableDeps,
  reopened?: ReopenedSet,
): Promise<Result<GrantTable, Refusal>> {
  if (
    !deps ||
    typeof deps.record !== "function" ||
    typeof deps.ids !== "function" ||
    !ID.test(deps.runId ?? "")
  ) {
    return err(
      refusal(
        "config_invalid",
        "the grant table takes the run id, its store, a recorder and an id source",
        ["deps"],
      ),
    );
  }
  const { runId, store } = deps;
  if (deps.operator !== undefined && deps.operator?.floor?.digest !== resolution.floor.digest) {
    return err(
      refusal("config_invalid", "the operator layer is bound over this admission's floor", [
        "deps",
        "operator",
      ]),
    );
  }
  const newId = (): Result<string, Refusal> => {
    const id = deps.ids();
    return typeof id === "string" && ID.test(id)
      ? ok(id)
      : err(refusal("config_invalid", "the id source gives identifiers", ["deps", "ids"]));
  };
  const forbids: ForbidRule[] = [
    ...resolution.forbids.map((f, i) => ({
      id: f.ruleId ?? `${f.layer}/forbid/${i}`,
      kind: f.capability.kind,
      capability: f.capability,
      layer: f.layer,
      floor: false,
    })),
    ...resolution.floor.rules.map((r) => ({
      id: r,
      kind: FLOOR_KINDS[r],
      layer: "floor" as const,
      floor: true,
    })),
  ];
  let active: Grant[] = [];
  const derived: Grant[] = [];
  const carves = new Map<string, string>();
  // Decision 1's minted grants: run-scoped, so `derive` passes them by.
  const defaults = new Set<string>();
  let version = 1;
  const build = (g: Omit<Grant, "id" | "holder">, holder = runId): Result<Grant, Refusal> => {
    const id = newId();
    return id.ok ? ok(freeze({ ...g, holder, id: { scope: store, id: id.value } } as Grant)) : id;
  };
  const setDigest = (grants: readonly Grant[]): Digest => {
    const d = digest({
      runId,
      grants: [...grants].sort((a, b) => (a.id.id < b.id.id ? -1 : 1)),
      forbids,
      floor: resolution.floor.digest,
      unmatched: resolution.unmatched,
    });
    return d.ok ? d.value : (`sha256:${"0".repeat(64)}` as Digest);
  };
  const record = async (
    change: GrantChange,
    pending: GrantSetView,
    via: GrantRecorder = deps.record,
  ): Promise<Result<RecordRef, Refusal>> => {
    if (deps.check) {
      let held: Refusal | null;
      try {
        held = await deps.check(pending, change);
      } catch {
        held = refusal(
          "check_failed",
          "the version could not be judged, so the change does not take effect",
          [],
        );
      }
      if (held) {
        return err(held);
      }
    }
    try {
      const r = await via(change);
      return isRecordRef(r)
        ? ok(r)
        : err(
            refusal(
              "grant_unrecorded",
              "the change has no ledger record, so it does not take effect",
              [],
            ),
          );
    } catch {
      return err(
        refusal(
          "grant_unrecorded",
          "the change has no ledger record, so it does not take effect",
          [],
        ),
      );
    }
  };
  const initial: Grant[] = (reopened?.grants ?? []).map((g) => freeze({ ...g }));
  for (const [i, g] of (reopened ? [] : resolution.grants).entries()) {
    const at = ["grants", i, "capability", "kind"];
    const held = principalAction(g.capability?.kind, at);
    if (held) {
      return err(held);
    }
    const kind = admitCapabilityKind(g.capability?.kind);
    if (!kind.ok) {
      return err(refusal(kind.error.code, kind.error.reason, at));
    }
    const built = build({
      kind: g.capability.kind,
      scope: g.capability.scope,
      mode: g.mode,
      ...(g.approvalClass ? { approvalClass: g.approvalClass } : {}),
      issuer: g.issuer,
      origin: g.origin,
      provenance: { policyDigest: g.policyDigest, ...(g.ruleId ? { ruleId: g.ruleId } : {}) },
    } as Omit<Grant, "id" | "holder">);
    if (!built.ok) {
      return built;
    }
    initial.push(built.value);
  }
  const mismatch = (at: number) =>
    err(
      refusal(
        "digest_mismatch",
        "the reopened set's digest is its record's grant-set digest",
        at === 0 ? ["bound", "grantSetDigest"] : ["revoked", at - 1, "grantSetDigest"],
      ),
    );
  const bound = reopened
    ? setDigest(initial) === reopened.digest
      ? ok(undefined)
      : mismatch(0)
    : await record(
        {
          op: "bound",
          runId,
          version: 1,
          digest: setDigest(initial),
          grants: initial,
          floorDigest: resolution.floor.digest,
          policyDigests: resolution.policyDigests,
          outcomes: resolution.outcomes,
          ...(deps.operator ? { operator: deps.operator } : {}),
        },
        viewOf(initial, 1),
      );
  if (!bound.ok) {
    return bound;
  }
  active = initial;
  // A revocation's chunks share one version and the final digest, so each version is checked once applied.
  for (const [i, b] of (reopened?.revoked ?? []).entries()) {
    const gone = new Set([b.grant, ...b.cascade]);
    active = active.filter((g) => !gone.has(g.id.id));
    version = b.version;
    if (reopened?.revoked[i + 1]?.version !== b.version && setDigest(active) !== b.grantSetDigest) {
      return mismatch(i + 1);
    }
  }
  // One change at a time, so a version and its record never interleave with another change's.
  let queue: Promise<unknown> = Promise.resolve();
  const serial = <T>(f: () => Promise<T>): Promise<T> => {
    const next = queue.then(f, f);
    queue = next.catch(() => undefined);
    return next;
  };
  const issue = async (
    g: Grant,
    replaces?: string,
    via?: GrantRecorder,
    basis?: "default-ask",
  ): Promise<Result<RecordRef, Refusal>> => {
    const next = g.holder === runId ? [...active, g] : active;
    return record(
      {
        op: "issued",
        runId,
        version: version + 1,
        digest: setDigest(next),
        grant: g,
        ...(replaces ? { replaces } : {}),
        ...(basis ? { basis } : {}),
      },
      viewOf(next, version + 1),
      via,
    );
  };
  const descendants = (id: string): Grant[] => {
    const all = [...active, ...derived];
    const out: Grant[] = [];
    const walk = (p: string) => {
      for (const g of all) {
        if (g.parent?.id === p && !out.includes(g)) {
          out.push(g);
          walk(g.id.id);
        }
      }
    };
    walk(id);
    return out;
  };
  const remove = async (grant: Grant, cause: RevocationCause): Promise<Result<void, Refusal>> => {
    const cascade = descendants(grant.id.id);
    const gone = new Set<string>([grant.id.id, ...cascade.map((g) => g.id.id)]);
    const left = active.filter((g) => !gone.has(g.id.id));
    // One record names the grant and up to GRANT_CASCADE_LIMIT of its cascade; each further chunk is its own `parent_revoked` record, so every revoked id is recorded.
    const ids: string[] = cascade.map((g) => g.id.id);
    const chunks: { grant: string; cause: RevocationCause; cascade: string[] }[] = [
      { grant: grant.id.id, cause, cascade: ids.slice(0, GRANT_CASCADE_LIMIT) },
    ];
    for (let i = GRANT_CASCADE_LIMIT; i < ids.length; i += GRANT_CASCADE_LIMIT + 1) {
      chunks.push({
        grant: ids[i] as string,
        cause: "parent_revoked",
        cascade: ids.slice(i + 1, i + 1 + GRANT_CASCADE_LIMIT),
      });
    }
    for (const c of chunks) {
      const body = {
        store,
        grant: c.grant,
        cause: c.cause,
        cascade: c.cascade,
        version: version + 1,
        grantSetDigest: setDigest(left),
      } as unknown as GrantRevoked;
      const r = await record(
        { op: "revoked", runId, body: freeze(body) },
        viewOf(left, version + 1),
      );
      if (!r.ok) {
        return r;
      }
    }
    active = left;
    for (let i = derived.length - 1; i >= 0; i--) {
      if (gone.has((derived[i] as Grant).id.id)) {
        derived.splice(i, 1);
      }
    }
    for (const [minted, ask] of [...carves]) {
      if (gone.has(minted) || gone.has(ask)) {
        carves.delete(minted);
      }
    }
    version += 1;
    return ok(undefined);
  };
  const find = (id: string) => active.find((g) => g.id.id === id);

  const view = (): GrantSetView => viewOf(active, version);
  function viewOf(set: readonly Grant[], v: number): GrantSetView {
    const grants = [...set];
    const d = setDigest(grants);
    return freeze({
      runId,
      version: v,
      digest: d,
      vocabularies: GRANT_SET_VOCABULARIES,
      unmatched: resolution.unmatched,
      floor: resolution.floor,
      grants: (filter?: { readonly kind?: CapabilityKind }) =>
        grants.filter((g) => filter?.kind === undefined || g.kind === filter.kind),
      forbids: () => forbids,
      matching: (requirement: CapabilityRequirement, at?: string) => {
        const live = grants.filter(
          (g) =>
            contains(capOf(g), requirement) &&
            (g.expiresAt === undefined || at === undefined || at < g.expiresAt) &&
            g.uses !== 0,
        );
        return live.filter(
          (g) =>
            !(
              g.mode === "ask" &&
              live.some((m) => m.mode === "permit" && carves.get(m.id.id) === g.id.id)
            ),
        );
      },
      toJSON: () => ({ runId, version: v, digest: d }),
    });
  }

  /** Decision 1's mint: only an unmatched `net.connect` under the unmatched default `ask`, scoped to the run with no expiry, at the requirement's own scope. */
  const mintDefault = async (
    m: ApprovalMint,
    c: ReturnType<typeof normalizeCapability>,
  ): Promise<Result<Grant, Refusal>> => {
    if (
      !c.ok ||
      c.value.kind !== "net.connect" ||
      m.scopeKind !== "run" ||
      m.expiresAt !== undefined ||
      resolution.unmatched !== "ask" ||
      view().matching(c.value).length > 0
    ) {
      return err(
        refusal(
          "mint_without_ask",
          "outside an ask grant an approval mints only an unmatched net.connect for the run, under the unmatched default ask",
          ["basis"],
        ),
      );
    }
    if (!isRecordRef(m.resolution) || typeof m.approval !== "string" || !ID.test(m.approval)) {
      return err(
        refusal(
          "mint_without_approval",
          "minting needs the approval's committed resolution record",
          ["resolution"],
        ),
      );
    }
    const g = build({
      kind: c.value.kind,
      scope: c.value.scope,
      mode: "permit",
      issuer: "authority",
      origin: "approval",
      provenance: {
        approvalId: { scope: store, id: m.approval },
        decision: { kind: "authority.approval.resolved", record: m.resolution },
      },
    } as Omit<Grant, "id" | "holder">);
    if (!g.ok) {
      return g;
    }
    const r = await issue(g.value, undefined, m.commit, "default-ask");
    if (!r.ok) {
      return r;
    }
    active = [...active, g.value];
    defaults.add(g.value.id.id);
    version += 1;
    return ok(g.value);
  };

  const table: GrantTable = {
    view,
    mint: (m) =>
      serial(async () => {
        const held = principalAction((m?.capability as { kind?: unknown } | undefined)?.kind, [
          "capability",
          "kind",
        ]);
        if (held) {
          return err(held);
        }
        const c = normalizeCapability(m?.capability);
        if (m?.basis === "default-ask") {
          return mintDefault(m, c);
        }
        const ask = find(m?.ask ?? "");
        if (ask?.mode !== "ask") {
          return err(
            refusal(
              "mint_without_ask",
              "an approval mints only within the run's matched ask grant",
              ["ask"],
            ),
          );
        }
        if (!isRecordRef(m.resolution) || typeof m.approval !== "string" || !ID.test(m.approval)) {
          return err(
            refusal(
              "mint_without_approval",
              "minting needs the approval's committed resolution record",
              ["resolution"],
            ),
          );
        }
        if (!c.ok || !contains(capOf(ask), c.value)) {
          return err(
            refusal("mint_widens", "a minted grant is never wider than its ask grant", [
              "capability",
            ]),
          );
        }
        if (m.scopeKind !== "run" && m.scopeKind !== "standing") {
          return err(
            refusal(
              "mint_scope_invalid",
              "an approval mints a run or standing grant; a once answer mints no grant",
              ["scopeKind"],
            ),
          );
        }
        if (m.expiresAt !== undefined && !Number.isFinite(Date.parse(m.expiresAt))) {
          return err(
            refusal("mint_scope_invalid", "a grant's expiry is an instant", ["expiresAt"]),
          );
        }
        const g = build({
          kind: c.value.kind,
          scope: c.value.scope,
          mode: "permit",
          ...(ask.approvalClass ? { approvalClass: ask.approvalClass } : {}),
          ...(m.expiresAt ? { expiresAt: m.expiresAt } : {}),
          issuer: "authority",
          origin: "approval",
          provenance: {
            approvalId: { scope: store, id: m.approval },
            decision: { kind: "authority.approval.resolved", record: m.resolution },
          },
        } as Omit<Grant, "id" | "holder">);
        if (!g.ok) {
          return g;
        }
        const r = await issue(g.value, undefined, m.commit);
        if (!r.ok) {
          return r;
        }
        active = [...active, g.value];
        carves.set(g.value.id.id, ask.id.id);
        version += 1;
        return ok(g.value);
      }),
    derive: (c) =>
      serial(async () => {
        if (!c || typeof c.child !== "string" || !ID.test(c.child) || c.child === runId) {
          return err(refusal("derivation_invalid", "a derivation names its child run", ["child"]));
        }
        const spawn = normalizeCapability(c.spawn);
        if (
          !spawn.ok ||
          spawn.value.kind !== "spawn" ||
          !active.some((g) => g.mode === "permit" && contains(capOf(g), spawn.value))
        ) {
          return err(
            refusal(
              "derivation_unauthorized",
              "the parent holds no permitted spawn grant containing this child",
              ["spawn"],
            ),
          );
        }
        const children: Grant[] = [];
        const dropped: PolicyRequest[] = [];
        const requests: readonly PolicyRequest[] = Array.isArray(c.requests) ? c.requests : [];
        for (const [i, q] of requests.entries()) {
          const parents = active.filter(
            (g) => !defaults.has(g.id.id) && contains(capOf(g), q.capability),
          );
          if (parents.length === 0) {
            if (q.required) {
              return err(
                refusal(
                  "derivation_uncovered",
                  "a required child request lies in no parent grant; omitted kinds are never inherited",
                  ["requests", i],
                ),
              );
            }
            dropped.push(q);
            continue;
          }
          const mode = parents.reduce<GrantMode>((m, g) => stricter(m, g.mode), q.mode ?? "permit");
          const parent = parents.find((g) => g.mode === mode) ?? (parents[0] as Grant);
          const g = build(
            {
              kind: q.capability.kind,
              scope: q.capability.scope,
              mode,
              ...(parent.approvalClass ? { approvalClass: parent.approvalClass } : {}),
              ...(parent.expiresAt ? { expiresAt: parent.expiresAt } : {}),
              issuer: "authority",
              origin: "parent",
              parent: parent.id,
              provenance: {},
            } as Omit<Grant, "id" | "holder">,
            c.child,
          );
          if (!g.ok) {
            return g;
          }
          children.push(g.value);
        }
        for (const g of children) {
          const r = await issue(g);
          if (!r.ok) {
            return r;
          }
          derived.push(g);
          version += 1;
        }
        return ok(
          freeze({
            grants: children,
            dropped,
            forbids,
            floor: resolution.floor,
            unmatched: c.unattended ? "deny" : resolution.unmatched,
          }),
        );
      }),
    narrow: (p) =>
      serial(async () => {
        const known = new Set(["drop", "lower", "shrink"]);
        if (!p || typeof p !== "object" || Object.keys(p).some((k) => !known.has(k))) {
          return err(
            refusal(
              "narrowing_widens",
              "narrowing only drops grants, lowers permits to ask or shrinks scopes; anything else is a widening, which is an ask",
              ["proposal"],
            ),
          );
        }
        const plan: { grant: Grant; to?: Grant }[] = [];
        for (const id of p.drop ?? []) {
          const g = find(id);
          if (!g) {
            return err(refusal("grant_unknown", "the run holds no such grant", ["drop"]));
          }
          plan.push({ grant: g });
        }
        for (const id of p.lower ?? []) {
          const g = find(id);
          if (g?.mode !== "permit") {
            return err(
              refusal(
                g ? "narrowing_widens" : "grant_unknown",
                "only a held permit is lowered, to ask",
                ["lower"],
              ),
            );
          }
          const to = build({
            ...g,
            mode: "ask",
            origin: "self-narrowing",
            issuer: "authority",
          } as Omit<Grant, "id" | "holder">);
          if (!to.ok) {
            return to;
          }
          plan.push({ grant: g, to: to.value });
        }
        for (const s of p.shrink ?? []) {
          const g = find(s?.grant);
          const c = normalizeCapability(s?.capability);
          if (!g) {
            return err(refusal("grant_unknown", "the run holds no such grant", ["shrink"]));
          }
          if (!c.ok || !contains(capOf(g), c.value)) {
            return err(
              refusal("narrowing_widens", "a shrunk scope lies within the grant it replaces", [
                "shrink",
              ]),
            );
          }
          const to = build({
            ...g,
            kind: c.value.kind,
            scope: c.value.scope,
            origin: "self-narrowing",
            issuer: "authority",
          } as Omit<Grant, "id" | "holder">);
          if (!to.ok) {
            return to;
          }
          plan.push({ grant: g, to: to.value });
        }
        for (const step of plan) {
          if (step.to) {
            const r = await issue(step.to, step.grant.id.id);
            if (!r.ok) {
              return r;
            }
            active = [...active, step.to];
            version += 1;
          }
          const gone = await remove(step.grant, "self-narrowing");
          if (!gone.ok) {
            return gone;
          }
        }
        return ok(view());
      }),
    revoke: (grant, cause) =>
      serial(async () => {
        if (
          !(REVOCATION_CAUSES as readonly unknown[]).includes(cause) ||
          cause === "self-narrowing"
        ) {
          return err(refusal("revocation_invalid", "a revocation names its cause", ["cause"]));
        }
        const g = find(grant) ?? derived.find((d) => d.id.id === grant);
        if (!g) {
          return err(refusal("grant_unknown", "the run holds no such grant", ["grant"]));
        }
        const r = await remove(g, cause);
        return r.ok ? ok(view()) : r;
      }),
  };
  return ok(Object.freeze(table));
}
