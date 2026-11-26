/**
 * Admissions at C0 (T80; SD-142, Amendment 1 A-13; ADR-264; REQ-SEC-314, REQ-SEC-322, REQ-SEC-326,
 * REQ-SEC-313, REQ-ARCH-810). An admission is a content-addressed `heniochos/admission@1` record
 * with an append-only status history. The instructions loader writes the admission facts
 * (`trust.admission.proposed`, `.recorded` and `.status`, owned by `trust`) to the principal's
 * authority stream in the run store, through the injected `ScopeJournal`, and reads them back for
 * `tools-mcp` through `contracts`' `AdmissionReader`. A revoke is a configuration change recorded
 * at the next admission. Self-declared permissions are recorded as requests or claims and grant
 * nothing, and a code-bearing repository resource stays inert unless an admission at workspace scope
 * or higher names its digest.
 */
import {
  type CallOptions,
  type Digest,
  type EventEnvelope,
  type Refusal,
  type Result,
  type StoreScope,
  type StreamRef,
  digest,
  err,
  ok,
} from "@heniochos/contracts";
import {
  ADMISSION_LIMITS,
  type AdmissionReader,
  type AdmittedSubject,
  type SandboxProfile,
  type TrustAdmissionStatus,
} from "@heniochos/contracts/authority";
import type { EventDraft, ScopeJournal } from "@heniochos/contracts/run";
import { within } from "./files.js";
import { refuse, trustDraft } from "./kinds.js";
import { type ExtensionIdentity, subjectOf } from "./trust.js";

type Admission = AdmittedSubject["admission"];
type Status = TrustAdmissionStatus["newStatus"];
type Requests = NonNullable<AdmittedSubject["requests"]>;
const known = (v: unknown): Digest => (digest(v) as { readonly value: Digest }).value;

/** The control stream id of a principal's admissions in its authority domain. */
export const ADMISSION_STREAM = "trust-admissions";
/** A principal's admission stream: the run store's authority stream that REQ-SEC-314 and A-13 name, never a run's. */
export const admissionStream = (scope: StoreScope, principal: string): StreamRef =>
  ({
    kind: "control",
    ref: { scope, partition: principal, domain: "authority", stream: ADMISSION_STREAM },
  }) as unknown as StreamRef;

/** What an extension says about its own authority (REQ-SEC-322), held in memory only. */
export interface DeclaredPermissions {
  readonly allowedTools?: readonly string[];
  readonly declaredPermissions?: unknown;
  readonly mcpAnnotations?: unknown;
  readonly catalogDescription?: string;
}
/** Records each self-declared permission by digest: tool lists and declared permissions as requests, annotations and descriptions as claims. None is a grant. */
export function declaredClaims(declared: DeclaredPermissions = {}): Requests {
  const out: Requests[number][] = [];
  const add = (source: Requests[number]["source"], as: "request" | "claim", v: unknown) => {
    if (v !== undefined) {
      out.push({ source, as, digest: known(v) });
    }
  };
  add("allowed-tools", "request", declared.allowedTools);
  add("declared-permissions", "request", declared.declaredPermissions);
  add("mcp-annotations", "claim", declared.mcpAnnotations);
  add("catalog-description", "claim", declared.catalogDescription);
  return out;
}

/** A principal's decision to admit one verified extension, as its configuration states it. */
export interface AdmissionDecision {
  readonly identity: ExtensionIdentity;
  readonly scope: StoreScope;
  readonly placement: NonNullable<AdmittedSubject["placement"]>;
  readonly admissionScope: NonNullable<AdmittedSubject["admissionScope"]>;
  /** The digest over every executable surface the extension declares (S6 §2 F3). */
  readonly capabilitySummary: Digest;
  readonly declared?: DeclaredPermissions;
  readonly mcp?: Digest;
  readonly members?: readonly Admission[];
  readonly expectations?: Digest;
  readonly evidence: AdmittedSubject["evidence"];
  readonly policy: AdmittedSubject["policy"];
  readonly decider: NonNullable<AdmittedSubject["decider"]>;
  readonly tcb?: AdmittedSubject["tcb"];
  /** The active record this one updates, and the consent a changed summary or expectations needs (REQ-ARCH-810). */
  readonly update?: { readonly previous: AdmittedSubject; readonly consent?: Consent };
}
/** A principal's full re-consent: the capability summary and expectations it was shown. */
export interface Consent {
  readonly capabilitySummary: Digest;
  readonly expectations?: Digest;
}

/** An admission's address (S6 §3.4): the digest of the record without its id and its state. */
export function admissionAddress(record: AdmittedSubject): Admission {
  const { admission: _id, state: _state, ...content } = record;
  return known(content) as Admission;
}

/**
 * REQ-ARCH-810's C0 slice: an update whose capability summary or provenance expectations change is
 * refused `summary_changed` until a full re-consent to the new digests is recorded; an update with
 * both unchanged needs none. The age floor and the waiver clauses are C1 (§3.7).
 */
export function checkUpdate(
  previous: AdmittedSubject,
  next: Consent,
  consent?: Consent,
): Result<"unchanged" | "re-consented", Refusal> {
  const changed = [
    ...(previous.capabilitySummary === next.capabilitySummary ? [] : ["capabilitySummary"]),
    ...(previous.expectations === next.expectations ? [] : ["expectations"]),
  ];
  if (changed.length === 0) {
    return ok("unchanged");
  }
  return consent?.capabilitySummary === next.capabilitySummary &&
    consent.expectations === next.expectations
    ? ok("re-consented")
    : err(
        refuse(
          "summary_changed",
          "an update that changes its capability summary or provenance expectations needs full re-consent",
          [changed[0] as string],
        ),
      );
}

/**
 * Admits one verified extension (REQ-SEC-314): the content-addressed record and the drafts the
 * loader commits to the principal's admission stream, `trust.admission.proposed` then `.recorded`,
 * and for an update the previous record's `superseded` status. Workspace scope never places in
 * process, and in-process placement needs machine scope and the `tcb` statement (S6 §3.4).
 */
export function admit(
  decision: AdmissionDecision,
): Result<{ readonly record: AdmittedSubject; readonly drafts: readonly EventDraft[] }, Refusal> {
  const d = decision;
  if (
    d.placement === "in-process" &&
    (d.admissionScope.level !== "machine" || d.tcb === undefined)
  ) {
    return err(
      refuse(
        "scope",
        "in-process placement needs a machine-scope admission carrying the tcb statement",
        ["placement"],
      ),
    );
  }
  const requests = declaredClaims(d.declared);
  if (
    requests.length > ADMISSION_LIMITS.requests ||
    (d.members?.length ?? 0) > ADMISSION_LIMITS.members
  ) {
    return err(
      refuse(
        "bounds_exceeded",
        "an admission names at most 16 declared permissions and 32 members",
      ),
    );
  }
  const previous = d.update?.previous;
  if (previous) {
    if (previous.state !== "admitted") {
      return err(refuse("not_admitted", "only an active admission is updated", ["update"]));
    }
    const u = checkUpdate(
      previous,
      {
        capabilitySummary: d.capabilitySummary,
        ...(d.expectations ? { expectations: d.expectations } : {}),
      },
      d.update?.consent,
    );
    if (!u.ok) {
      return u;
    }
  }
  const content = {
    scope: d.scope,
    subject: subjectOf(d.identity),
    evidence: d.evidence,
    policy: d.policy,
    ...(d.tcb ? { tcb: d.tcb } : {}),
    placement: d.placement,
    admissionScope: d.admissionScope,
    capabilitySummary: d.capabilitySummary,
    requests,
    ...(d.mcp ? { mcp: d.mcp } : {}),
    ...(d.members ? { members: [...d.members] } : {}),
    ...(d.expectations ? { expectations: d.expectations } : {}),
    decider: d.decider,
    ...(previous ? { supersedes: previous.admission } : {}),
  };
  const record = {
    ...content,
    admission: known(content) as Admission,
    state: "admitted",
  } as AdmittedSubject;
  const diff = known({ from: previous?.capabilitySummary ?? null, to: d.capabilitySummary });
  const drafts = [
    trustDraft("trust.admission.proposed", {
      proposalDigest: known({ admission: record.admission, diff }),
      capabilitySummaryDigest: d.capabilitySummary,
      diffDigest: diff,
      approvalClass: d.decider.approvalClass,
    }),
    trustDraft("trust.admission.recorded", record),
    ...(previous
      ? [statusDraft(previous.admission, "superseded", "update", d.decider.principal)]
      : []),
  ];
  return ok({ record, drafts });
}

/** One appended status change. Check it against the folded history first (`changeStatus`). */
const statusDraft = (
  id: Admission,
  newStatus: Status,
  cause: TrustAdmissionStatus["cause"],
  by: string,
): EventDraft =>
  trustDraft("trust.admission.status", { id, newStatus, cause, by } as TrustAdmissionStatus);

/** One recorded admission, its current status and its appended history. */
export interface AdmissionEntry {
  readonly record: AdmittedSubject;
  readonly status: Status;
  readonly history: readonly TrustAdmissionStatus[];
}
const NEXT: Readonly<Record<Status, readonly Status[]>> = {
  active: ["superseded", "revoked", "quarantined"],
  superseded: ["revoked", "quarantined"],
  revoked: [],
  quarantined: [],
};
const STATE: Readonly<Record<Status, AdmittedSubject["state"]>> = {
  active: "admitted",
  superseded: "superseded",
  revoked: "revoked",
  quarantined: "quarantined",
};
/** An entry as the current `admission@1` view: its state follows its last status. */
export const currentRecord = (e: AdmissionEntry): AdmittedSubject => ({
  ...e.record,
  state: STATE[e.status],
});

/**
 * Folds an admission stream (append-only, S6 §3.4 rule 1). A record whose id is not its content's
 * address, a second record under one id, a status for an unknown admission, and a status change a
 * history cannot take are each refused: nothing is ever rewritten.
 */
export function foldAdmissions(
  events: readonly EventEnvelope[],
): Result<ReadonlyMap<Admission, AdmissionEntry>, Refusal> {
  const out = new Map<Admission, AdmissionEntry>();
  for (const e of events) {
    if (e.kind === "trust.admission.recorded") {
      const record = e.payload as AdmittedSubject;
      if (record.admission !== admissionAddress(record)) {
        return err(refuse("digest_mismatch", "an admission's id is the digest of its content"));
      }
      if (out.has(record.admission)) {
        return err(
          refuse("admission_rewrite", "an admission is recorded once and never rewritten"),
        );
      }
      out.set(record.admission, { record, status: "active", history: [] });
    } else if (e.kind === "trust.admission.status") {
      const s = e.payload as TrustAdmissionStatus;
      const next = changeStatus(out, s);
      if (!next.ok) {
        return next;
      }
      out.set(s.id, next.value);
    }
  }
  return ok(out);
}
/** The entry after one status change, or why its history cannot take it. */
function changeStatus(
  entries: ReadonlyMap<Admission, AdmissionEntry>,
  s: TrustAdmissionStatus,
): Result<AdmissionEntry, Refusal> {
  const at = entries.get(s.id);
  if (!at) {
    return err(refuse("not_admitted", "a status change names a recorded admission"));
  }
  if (!NEXT[at.status].includes(s.newStatus)) {
    return err(
      refuse(
        "admission_rewrite",
        `an admission's ${at.status} status cannot become ${s.newStatus}`,
      ),
    );
  }
  return ok({ record: at.record, status: s.newStatus, history: [...at.history, s] });
}
/** A status change's draft, checked against the folded history first: revoke, quarantine or supersede. */
export function statusChange(
  entries: ReadonlyMap<Admission, AdmissionEntry>,
  change: TrustAdmissionStatus,
): Result<EventDraft, Refusal> {
  const next = changeStatus(entries, change);
  return next.ok ? ok(statusDraft(change.id, change.newStatus, change.cause, change.by)) : next;
}

/**
 * A revoke is a configuration change recorded at the next admission (A-13): every active or
 * superseded admission the principal's configuration no longer lists is recorded `revoked`.
 */
export function reconcileAdmissions(
  entries: ReadonlyMap<Admission, AdmissionEntry>,
  configured: ReadonlySet<Admission>,
  by: string,
): readonly EventDraft[] {
  return [...entries.values()]
    .filter(
      (e) =>
        (e.status === "active" || e.status === "superseded") && !configured.has(e.record.admission),
    )
    .map((e) => statusDraft(e.record.admission, "revoked", "principal", by));
}

/** Reads a principal's admission stream from the journal, and folds it. */
export async function readAdmissions(
  journal: ScopeJournal,
  principal: string,
  options?: CallOptions,
): Promise<Result<ReadonlyMap<Admission, AdmissionEntry>, Refusal>> {
  const events: EventEnvelope[] = [];
  for await (const e of journal.read(admissionStream(journal.scope, principal), options)) {
    events.push(e);
  }
  return foldAdmissions(events);
}
/** Commits one admission group to the principal's stream at its current head; a concurrent writer conflicts. */
export async function commitAdmission(
  journal: ScopeJournal,
  principal: string,
  drafts: readonly EventDraft[],
  options?: CallOptions,
): Promise<Result<void, Refusal>> {
  const stream = admissionStream(journal.scope, principal);
  const r = await journal.commit(
    [{ to: { stream, expected: await journal.head(stream, options) }, group: drafts }],
    options,
  );
  return r.ok
    ? ok(undefined)
    : err(
        refuse(
          "admission_not_recorded",
          `the admission group was not committed: ${r.error.error.code}`,
        ),
      );
}
/** `contracts`' `AdmissionReader` over a principal's admission stream: the active admission of a subject, read fresh on each call. */
export function admissionReader(journal: ScopeJournal, principal: string): AdmissionReader {
  return {
    async current(subject, options) {
      const entries = await readAdmissions(journal, principal, options);
      if (!entries.ok) {
        return undefined;
      }
      const e = [...entries.value.values()].find(
        (x) =>
          x.status === "active" &&
          x.record.subject.kind === "executable" &&
          (x.record.subject.installedTree === subject || x.record.subject.transport === subject),
      );
      return e ? currentRecord(e) : undefined;
    },
  };
}

/** A repository-supplied or run-written code-bearing resource, by an in-memory key and its digest (REQ-SEC-326, REQ-SEC-313). */
export interface CodeBearing {
  readonly key: string;
  readonly kind:
    | "extension"
    | "plugin"
    | "mcp-config"
    | "hook"
    | "skill-with-scripts"
    | "package"
    | "foreign-config";
  readonly digest: Digest;
}
/** The scopes at which a repository resource may be admitted: workspace or higher (REQ-SEC-326). */
const LEVELS: readonly string[] = Object.freeze(["workspace", "user", "machine"]);
/**
 * Which code-bearing resources load (REQ-SEC-326; S6 §7.2): only those an active admission at
 * workspace scope or higher names by digest. Every other one is inert, so after the set's digest
 * changes its new or changed members stay inert until a new decision, and a file a run wrote stays
 * inert until a principal admits it (REQ-SEC-313). `set` is the trust set's digest.
 */
export function selectLoadable(
  candidates: readonly CodeBearing[],
  entries: ReadonlyMap<Admission, AdmissionEntry>,
): {
  readonly set: Digest;
  readonly load: readonly CodeBearing[];
  readonly inert: readonly CodeBearing[];
} {
  const admitted = new Set(
    [...entries.values()]
      .filter(
        (e) =>
          e.status === "active" &&
          LEVELS.includes(e.record.admissionScope?.level ?? "") &&
          e.record.subject.kind === "executable",
      )
      .map((e) => (e.record.subject as { readonly installedTree: Digest }).installedTree),
  );
  const sorted = [...candidates].sort((a, b) =>
    Buffer.compare(Buffer.from(a.key), Buffer.from(b.key)),
  );
  return {
    set: known(sorted.map((c) => [c.key, c.digest])),
    load: sorted.filter((c) => admitted.has(c.digest)),
    inert: sorted.filter((c) => !admitted.has(c.digest)),
  };
}

/**
 * The admission store's location (REQ-SEC-314; S6 §3.4 rule 5): outside every repository and every
 * root a compiled sandbox profile lets the box read or write.
 */
export function checkAdmissionStore(
  store: string,
  around: {
    readonly repositories: readonly string[];
    readonly profiles: readonly SandboxProfile[];
  },
): Result<void, Refusal> {
  const reachable = around.profiles.flatMap((p) => [
    ...(p.fs?.read?.allow ?? []),
    ...(p.fs?.write?.allow ?? []),
  ]);
  const inside = [...around.repositories, ...reachable.map((r) => r.path)].some(
    (root) => within(root, store) || within(store, root),
  );
  return inside
    ? err(
        refuse(
          "admission_store_exposed",
          "the admission store lies inside a repository or a root the box may reach",
        ),
      )
    : ok(undefined);
}
