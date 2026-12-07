/**
 * The authority seams' records (SD-035, SD-037; ADR-057, ADR-059; spec §4.1, §2.5, §2.8; X1 §4 and
 * §4.1, XR-07–XR-09; S3 §3.3–§3.4; U1 §3.5), C0 slice: the one TypeBox source of each shape the
 * decision point and the trust evaluator carry. `heniochos/capability@2` is closed: exactly the
 * sixteen registered kinds, each with its S3 scope, and the candidate extensions sit under their own
 * revision, never inside it. Off the export map (ADR-023).
 */
import {
  type TLiteral,
  type TObject,
  type TProperties,
  type TSchema,
  type TUnion,
  Type,
} from "typebox";
import {
  ADMISSION_LEVELS,
  ADMISSION_LIMITS,
  ADMISSION_PLACEMENTS,
  ADMISSION_STATES,
  APPROVAL_CLASSES,
  DECLARED_PERMISSION_SOURCES,
  APPROVAL_SCOPES,
  APPROVER_KINDS,
  CAPABILITY_KINDS,
  CREDENTIAL_LISTS,
  DECISION_BASES,
  DECISION_GRANT_LIMIT,
  FLOW_INTEGRITY,
  GRANT_CASCADE_LIMIT,
  IDENTITY_STATUSES,
  ISSUANCE_GRANT_LIMIT,
  PRE_USE_REFUSALS,
  PRINCIPAL_ACTIONS,
  REVOCATION_CAUSES,
  STANDING_IMPORT_REFUSALS,
  SYSTEM_DECIDERS,
  WEAKER_MODES,
} from "../authority/vocabulary.js";
import { identifierPatterns } from "../identifiers.js";
import { EFFECT_CLASSES } from "../run/vocabulary.js";
import { accountRef, decimal, dimension } from "./accounting.js";
import { mediationEvidence } from "./evidence.js";
import {
  contentDigest,
  contentRef,
  digest,
  id,
  immutableRef,
  instant,
  literals,
  object,
  ordinal,
  originEvent,
  recordRef,
  requestCommitment,
  runRef,
  safeUInt,
  scope,
} from "./identity.js";
import { reason } from "./outcomes.js";
import { effectRef, operationRef } from "./run.js";

type Kind = (typeof CAPABILITY_KINDS)[number];
const text = (maxLength = 256) => Type.String({ minLength: 1, maxLength });
const port = () => Type.Integer({ minimum: 1, maximum: 65535 });
const host = () =>
  Type.String({
    maxLength: 253,
    pattern:
      "^(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,62})(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,62}))*|\\[[0-9A-Fa-f:.]+\\])$",
  });
/**
 * The bounds a capability scope takes when a record holds it inline (T55; ADR-204): `set` entries in a
 * path, host, name or argv-alternative set and `set` argv patterns (S7:273's policy-document bound,
 * "256 entries per set"), `words` positions in one argv pattern (T29's `EXEC_LIMITS.maxWords`: a longer
 * prefix can never match a decomposed command), and `label` characters in a schema id or component
 * reference. Off the wire, a scope is checked by `authority`'s normal form instead.
 */
export const SCOPE_BOUNDS = { set: 256, words: 1024, label: 256 } as const;
type Bounds = typeof SCOPE_BOUNDS | undefined;
const most = (b: Bounds, key: "set" | "words") => (b ? { maxItems: b[key] } : {});
const names = (b?: Bounds) =>
  Type.Array(text(), { minItems: 1, uniqueItems: true, ...most(b, "set") });
/** An `ImmutableRef`, with its schema id bounded when held inline. */
const ref = (b?: Bounds) =>
  b
    ? object({
        schema: object({
          id: Type.String({ pattern: identifierPatterns.schemaId, maxLength: b.label }),
          digest: digest(),
        }),
        digest: digest(),
      })
    : immutableRef();

// ---- Scope types (S3 §3.4, the C0 closed forms; containment is T29's) ----

/** An absolute path, a `dir/**` subtree or a `dir/*` level. */
const pathPattern = () =>
  Type.String({ maxLength: 4096, pattern: "^/(?:[^/\\u0000*]+/)*(?:[^/\\u0000*]+|\\*\\*|\\*)?$" });
const pathSet = (b?: Bounds) =>
  object({
    include: Type.Array(pathPattern(), { minItems: 1, ...most(b, "set") }),
    except: Type.Array(pathPattern(), most(b, "set")),
  });
/** Exact `host:port`, an explicit `*.domain:port` wildcard, or an exact IP literal. */
const hostPortSet = (b?: Bounds) =>
  Type.Array(
    Type.String({
      maxLength: 262,
      pattern:
        "^(?:\\*\\.)?(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,62})(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,62}))*|\\[[0-9A-Fa-f:.]+\\]):[0-9]{1,5}$",
    }),
    { minItems: 1, uniqueItems: true, ...most(b, "set") },
  );
/** Prefix tokens with alternatives per position. */
const argvPattern = (b?: Bounds) =>
  Type.Array(Type.Array(text(4096), { minItems: 1, ...most(b, "set") }), {
    minItems: 1,
    ...most(b, "words"),
  });
const toolRef = () =>
  object({ tool: id("tool"), versions: text(), implDigest: Type.Optional(digest()) });
const definitionRef = (b?: Bounds) =>
  Type.Union([
    object({ kind: Type.Literal("digest"), digest: digest() }),
    object({
      kind: Type.Literal("component"),
      component: Type.String({
        pattern: identifierPatterns.componentKind,
        ...(b ? { maxLength: b.label } : {}),
      }),
      versions: text(),
    }),
  ]);

/** Each `capability@2` kind's scope fields (S3 §3.3; XR-07: `exec` has normalized commands, `secret.use` its destination and exposure, `code.exec` its bindings), bounded by `b` when given. */
const scopesOf = (b?: Bounds) =>
  ({
    "fs.read": { paths: pathSet(b) },
    "fs.write": { paths: pathSet(b), mode: literals(["create", "modify", "delete"] as const) },
    exec: {
      program: text(4096),
      commands: Type.Union([Type.Array(argvPattern(b), most(b, "set")), Type.Literal("opaque")]),
      cwd: pathSet(b),
      network: literals(["none", "proxy"] as const),
      pty: Type.Boolean(),
    },
    "sandbox.weaken": {
      mode: literals(WEAKER_MODES),
      placement: literals([
        "exec",
        "browser",
        "mcp-stdio",
        "component-host",
        "hosted-participant",
      ] as const),
      paths: Type.Optional(pathSet(b)),
      socket: Type.Optional(pathPattern()),
    },
    "net.fetch": { hosts: hostPortSet(b), methods: names(b) },
    "net.connect": {
      host: host(),
      port: port(),
      protocol: literals(["http", "https", "tcp"] as const),
      sni: Type.Optional(host()),
      origin: effectRef(),
    },
    "net.search": { provider: id("provider") },
    browser: { origins: hostPortSet(b), actions: names(b) },
    "mcp.call": { server: id("mcp-server"), tool: text(), admitted: Type.Boolean() },
    "model.call": {
      purpose: text(),
      provider: Type.Optional(id("provider")),
      model: Type.Optional(text()),
      maxCost: Type.Optional(decimal()),
    },
    "secret.use": {
      name: text(),
      destination: hostPortSet(b),
      exposure: literals(["header", "process-env"] as const),
    },
    "principal.ask": { channel: text() },
    spawn: {
      definition: definitionRef(b),
      requestDigest: digest(),
      carve: ref(b),
      isolation: text(),
    },
    "code.exec": {
      isolate: text(),
      limits: ref(b),
      bindings: Type.Array(toolRef(), most(b, "set")),
    },
    "state.write": {
      store: Type.Union([
        literals(["memory", "skills", "definitions", "schedules"] as const),
        Type.String({ pattern: "^_[a-z][a-z0-9-]{0,63}$" }),
      ]),
      owner: text(),
    },
    "budget.extend": { dimension: dimension(), by: decimal() },
  }) satisfies Record<Kind, Record<string, TSchema>>;
const SCOPES = scopesOf();
type Scopes = ReturnType<typeof scopesOf>;
type Kinds = typeof CAPABILITY_KINDS;
type Members<T extends readonly Kind[], X extends TProperties> = {
  -readonly [I in keyof T]: T[I] extends Kind
    ? TObject<{ kind: TLiteral<T[I]>; scope: TObject<Scopes[T[I]]> } & X>
    : never;
};
type ScopeMembers<T extends readonly Kind[]> = {
  -readonly [I in keyof T]: T[I] extends Kind ? TObject<Scopes[T[I]]> : never;
};

/** One capability@2 member: its kind and that kind's scope; `extra` adds the same members to every kind; `bounded` bounds the scope (`SCOPE_BOUNDS`). */
export const capabilityOf = <K extends Kind, X extends TProperties = Record<never, never>>(
  kind: K,
  extra?: X,
  bounded = false,
) =>
  object({
    kind: Type.Literal(kind),
    scope: object((bounded ? scopesOf(SCOPE_BOUNDS) : SCOPES)[kind] as Scopes[K]),
    ...(extra as X),
  });
/** A union with one member per capability@2 kind, in registry order; `bounded` bounds every scope (`SCOPE_BOUNDS`). */
export const byKind = <X extends TProperties = Record<never, never>>(
  extra?: X,
  $id?: string,
  bounded = false,
) =>
  Type.Union(
    CAPABILITY_KINDS.map((k) => capabilityOf(k, extra, bounded)),
    $id ? { $id } : {},
  ) as unknown as TUnion<Members<Kinds, X>>;
/** Any capability@2 kind's scope, for a record whose kind is a separate member (S3's `Grant`). */
export const anyScope = () =>
  Type.Union(CAPABILITY_KINDS.map((k) => object(SCOPES[k]))) as unknown as TUnion<
    ScopeMembers<Kinds>
  >;

export const CapabilityKindSchema = Type.Union(literals(CAPABILITY_KINDS).anyOf, {
  $id: "heniochos/capability-kind@1",
});
/** A requirement says what a call needs and a grant what a run holds; both are a `(kind, scope)` of this one vocabulary. */
export const CapabilityRequirementSchema = byKind({}, "heniochos/capability-requirement@1");
/**
 * K3's `exec.unsandboxed`, as S3 rule 2 projects it: `exec` together with
 * `sandbox.weaken{mode:'none', placement:'exec'}`. Neither half alone runs a command unsandboxed.
 */
export const UnsandboxedExecutionSchema = object(
  {
    exec: capabilityOf("exec"),
    weaken: object({
      kind: Type.Literal("sandbox.weaken"),
      scope: object({
        ...SCOPES["sandbox.weaken"],
        mode: Type.Literal("none"),
        placement: Type.Literal("exec"),
      }),
    }),
  },
  "heniochos/capability/unsandboxed-execution@1",
);
/**
 * The candidate capabilities (X1 XR-07; ADR-29), under their own revision and never a capability@2
 * kind: inbound port exposure, with placement, generation, protocol, port, audience, authentication
 * and a finite expiry; and credential selector-fill. Neither follows from an outbound `net.connect`
 * or a header `secret.use` grant, and both stay unavailable until their revision is admitted.
 */
export const CandidateCapabilitySchema = Type.Union(
  [
    object({
      kind: Type.Literal("net.listen"),
      revision: Type.Literal("heniochos/capability-candidate@1"),
      scope: object({
        placement: id("placement"),
        generation: safeUInt(),
        protocol: literals(["http", "https", "tcp"] as const),
        port: port(),
        audience: names(),
        authentication: literals(["required", "none"] as const),
        expiresAt: instant(),
      }),
    }),
    object({
      kind: Type.Literal("secret.use:selector-fill"),
      revision: Type.Literal("heniochos/capability-candidate@1"),
      scope: object({
        name: text(),
        origins: hostPortSet(),
        selector: contentRef(),
        expiresAt: instant(),
      }),
    }),
  ],
  { $id: "heniochos/capability-candidate@1" },
);

// ---- The decision seam (SD-035; X1 §4) ----

/** Independent generations: writer fence, grant-set version, session, freeze epoch and placement never stand for one another. */
export const generationTuple = ($id?: string) =>
  object(
    {
      storeEpoch: safeUInt(),
      session: safeUInt(),
      principalPolicy: safeUInt(),
      grants: safeUInt(),
      writer: ordinal(),
      scopeFreeze: safeUInt(),
      placement: safeUInt(),
    },
    $id,
  );
/** A permit's authorization (X1's `AuthorizationRef`; U1's `Authorization`): bound to one effect, its argument digest, its requirements and its generations. Never a public approval receipt. */
export const authorization = ($id?: string) =>
  object(
    {
      scope: scope(),
      decision: recordRef(),
      effect: effectRef(),
      args: contentDigest(),
      requirements: digest(),
      generation: generationTuple(),
      expiresAt: instant(),
      singleUse: Type.Boolean(),
    },
    $id,
  );
export const ProposedEffectSchema = object(
  {
    effect: effectRef(),
    args: contentRef(),
    argsDigest: contentDigest(),
    requirements: Type.Array(byKind()),
    origin: literals(["model", "invoke", "nested", "egress", "hosted", "kernel"] as const),
    effectClass: literals(EFFECT_CLASSES),
    preview: contentRef(),
    mediation: mediationEvidence(),
    // The run's unresolved `unknown` effect whose tool and argument digest this proposal repeats (REQ-RUN-315; T39).
    repeatOf: Type.Optional(ordinal()),
  },
  "heniochos/proposed-effect@1",
);
export const DecisionSchema = Type.Union(
  [
    object({ verdict: Type.Literal("permit"), authorization: authorization() }),
    object({ verdict: Type.Literal("deny"), reason: reason(), record: recordRef() }),
    object({
      verdict: Type.Literal("ask"),
      approval: id("approval"),
      binding: digest(),
      class: literals(APPROVAL_CLASSES),
      deadline: instant(),
    }),
  ],
  { $id: "heniochos/decision@1" },
);
/** Residency (attached or unattended) and approver eligibility are separate members; `unattended-deny` denies every ask. */
export const DecisionContextSchema = object(
  {
    run: runRef(),
    principal: id("principal"),
    residency: literals(["attached", "unattended"] as const),
    approverEligibility: literals(["unattended-deny", "human", "routine-reviewer"] as const),
    generation: generationTuple(),
    evaluatedAt: instant(),
    policy: immutableRef(),
    budgetAccount: accountRef(),
    taintFacts: Type.Array(recordRef()),
  },
  "heniochos/decision-context@1",
);
/** A one-use, at most 60 s, bound proof of fresh human presence under an admitted verifier. It proves presence, not comprehension. */
export const presenceProof = ($id?: string) =>
  object(
    {
      verifier: immutableRef(),
      principal: id("principal"),
      session: id("auth-session"),
      generation: safeUInt(),
      challenge: id("challenge"),
      target: digest(),
      offeredScope: digest(),
      surface: immutableRef(),
      expiresAt: instant(),
      attestation: contentRef(),
    },
    $id,
  );

// ---- The trust evaluator and admission subjects (SD-037; X1 §4.1, `admission@1`) ----

const verificationEvidence = ($id?: string) =>
  object(
    {
      subject: immutableRef(),
      kind: literals([
        "integrity",
        "signature",
        "provenance",
        "malware",
        "vulnerability",
        "release-age",
        "licence",
        "review",
      ] as const),
      result: literals(["pass", "fail", "absent", "stale", "unavailable"] as const),
      source: immutableRef(),
      collectedAt: instant(),
      details: Type.Unknown(),
    },
    $id,
  );
/** The wrapper's input: the evidence, and the explicit instant at which it materializes release-age and freshness. */
export const EvidenceBundleSchema = object(
  {
    subject: immutableRef(),
    policy: immutableRef(),
    evaluatedAt: instant(),
    collectorVersions: Type.Array(immutableRef()),
    evidence: Type.Array(verificationEvidence()),
  },
  "heniochos/evidence-bundle@1",
);
const trustPolicy = <S extends string>(policyScope: S, $id: string) =>
  object(
    { identity: immutableRef(), scope: Type.Literal(policyScope), rules: Type.Unknown() },
    $id,
  );
/** A project's release policy and an operator's extension policy are distinct types. */
export const ProjectTrustPolicySchema = trustPolicy(
  "project-distribution",
  "heniochos/trust-policy/project@1",
);
export const ExtensionTrustPolicySchema = trustPolicy(
  "operator-extension",
  "heniochos/trust-policy/extension@1",
);
/** The pure evaluator's verdict: admit, consent or reject. `hold` is not a fourth verdict. */
export const TrustVerdictSchema = object(
  { verdict: literals(["admit", "consent", "reject"] as const), reasons: Type.Array(reason()) },
  "heniochos/trust-verdict@1",
);
/** The wrapper's result: evidence ready for the evaluator, or an operational hold (critical stale or unavailable evidence, unresolved consent). */
export const TrustMaterializationSchema = Type.Union(
  [
    object({ kind: Type.Literal("ready"), evidence: Type.Array(verificationEvidence()) }),
    object({ kind: Type.Literal("hold"), reasons: Type.Array(reason(), { minItems: 1 }) }),
  ],
  { $id: "heniochos/trust-materialization@1" },
);
export const AdmissionStateSchema = Type.Union(literals(ADMISSION_STATES).anyOf, {
  $id: "heniochos/admission-state@1",
});
/**
 * An executable closure with its installed tree, or a remote service by endpoint and protocol: a
 * service has no local tree digest to fabricate. Its references' schema ids are bounded, so an
 * admission is a bounded record (T80).
 */
const subject = () =>
  Type.Union([
    object({
      kind: Type.Literal("executable"),
      closure: ref(SCOPE_BOUNDS),
      installedTree: digest(),
      transport: digest(),
    }),
    object({
      kind: Type.Literal("remote-service"),
      endpoint: ref(SCOPE_BOUNDS),
      protocol: object({
        id: Type.String({ pattern: identifierPatterns.schemaId, maxLength: SCOPE_BOUNDS.label }),
        digest: digest(),
      }),
      credentialAudience: digest(),
    }),
  ]);
/**
 * S6's trusted-computing-base statement (SD-051; ADR-108): the admitted package runs `in-process`, so
 * it joins the run's trusted computing base with the in-memory keys it can reach. Only an admission
 * that carries it allows a third-party `in-process` placement (REQ-SEC-301); its absence admits only
 * out-of-process placements.
 */
const tcbStatement = () =>
  object({ inProcess: Type.Literal(true), keys: Type.Literal("in-memory-reachable") });
const admitted = <const S extends readonly (typeof ADMISSION_STATES)[number][]>(
  states: S,
  $id?: string,
) =>
  object(
    {
      scope: scope(),
      admission: id("admission"),
      subject: subject(),
      evidence: ref(SCOPE_BOUNDS),
      policy: ref(SCOPE_BOUNDS),
      state: literals(states),
      tcb: Type.Optional(tcbStatement()),
      // REQ-SEC-314's other members (S6 §3.4; T80, SD-142): structural only, since a path, an argv or
      // a description is content and enters a record by digest. Optional, so T11's records still hold.
      placement: Type.Optional(literals(ADMISSION_PLACEMENTS)),
      admissionScope: Type.Optional(
        object({
          level: literals(ADMISSION_LEVELS),
          trustSet: Type.Optional(digest()),
          definition: Type.Optional(digest()),
        }),
      ),
      capabilitySummary: Type.Optional(digest()),
      requests: Type.Optional(
        Type.Array(
          object({
            source: literals(DECLARED_PERMISSION_SOURCES),
            as: literals(["request", "claim"] as const),
            digest: digest(),
          }),
          { maxItems: ADMISSION_LIMITS.requests },
        ),
      ),
      mcp: Type.Optional(digest()),
      members: Type.Optional(
        Type.Array(id("admission"), { maxItems: ADMISSION_LIMITS.members, uniqueItems: true }),
      ),
      expectations: Type.Optional(digest()),
      decider: Type.Optional(
        object({
          principal: id("principal"),
          approvalClass: literals(["principal", "human-interactive"] as const),
        }),
      ),
      supersedes: Type.Optional(id("admission")),
    },
    $id,
  );
/** Current local admission (`admission@1`): its store scope, subject, evidence, policy, state and, for an in-process admission, the `tcb` statement. */
export const AdmittedSubjectSchema = admitted(ADMISSION_STATES, "heniochos/admission@1");
/**
 * What a load or resume may select. A new selection needs an `admitted` subject; a superseded one
 * serves only the pinned resume of the immutable plan that bound it. A revoked, held, proposed or
 * quarantined subject serves neither: revocation is its own state, not supersession.
 */
export const AdmissionSelectionSchema = Type.Union(
  [
    object({ kind: Type.Literal("new-selection"), subject: admitted(["admitted"] as const) }),
    object({
      kind: Type.Literal("pinned-resume"),
      plan: immutableRef(),
      subject: admitted(["admitted", "superseded"] as const),
    }),
  ],
  { $id: "heniochos/admission/selection@1" },
);
/** Admission evidence imported from another store: its origin and the state it had there. It is evidence, never current local authority. */
export const ImportedAdmissionSchema = object(
  {
    kind: Type.Literal("import-evidence"),
    origin: originEvent(),
    subject: subject(),
    evidence: immutableRef(),
    policy: immutableRef(),
    originState: literals(ADMISSION_STATES),
  },
  "heniochos/admission/imported@1",
);

// ---- The authority kinds with no v4 overlay (SD-109; ADR-134; S3 §3.9): structural fields and digests,
// argument-derived content by reference, every string and array bounded (ADR-105) ----

/**
 * `authority.approval.requested`: an `ask` recorded with its intent. The preview and the
 * argument-derived requirement scopes are captured content, so erasure removes them and the chain
 * still verifies; the approval binds to their digests.
 */
export const ApprovalRequestedSchema = object(
  {
    approval: id("approval"),
    effect: effectRef(),
    approvalClass: literals(APPROVAL_CLASSES),
    deadline: instant(),
    preview: contentRef(),
    requirements: contentRef(),
    requirementDigest: digest(),
    argsDigest: contentDigest(),
    offeredScopes: Type.Array(literals(APPROVAL_SCOPES), {
      minItems: 1,
      maxItems: APPROVAL_SCOPES.length,
      uniqueItems: true,
    }),
  },
  "heniochos/authority/approval-requested@1",
);
/** `authority.grant.revoked`: a grant left the set by revocation, expiry or exhaustion, with the grants it cascaded to and the set's new version. */
export const GrantRevokedSchema = object(
  {
    store: scope(),
    grant: id("grant"),
    cause: literals(REVOCATION_CAUSES),
    cascade: Type.Array(id("grant"), { maxItems: GRANT_CASCADE_LIMIT, uniqueItems: true }),
    version: ordinal(),
    grantSetDigest: digest(),
  },
  "heniochos/authority/grant-revoked@1",
);

/**
 * `authority.decision.recorded`, C0 (T55; ADR-203; S3 §3.9's source body, the registry's payload
 * contract): one decision, structural fields and digests only. It commits in the decide group with
 * its intent, so it names that intent by the effect ordinal, never by a `RecordRef` (ADR-153); the
 * requirements are re-derived from the intent's recorded tool and arguments, and only their digest
 * is held. Its context facts (the integrity facts of REQ-SEC-239, an advisory input of REQ-SCOPE-323)
 * and `inputDigest` let a recomputation re-run `decide` and reproduce it. A weakening refusal is
 * recorded as a deny of its own subject (ADR-137).
 */
const decisionCode = () =>
  Type.String({ pattern: "^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$", maxLength: 64 });
const monitorVersion = () =>
  object({
    vocabulary: text(),
    containment: text(),
    parser: text(),
    decide: text(),
    digest: digest(),
  });
/** Revision 1's effect member, built once per revision so revision 2 carries it unchanged (T94n.4b; ADR-349). */
const effectDecision = () =>
  object({
    subject: Type.Literal("effect"),
    effect: ordinal(),
    origin: literals(["model", "invoke", "nested", "egress", "hosted", "kernel"] as const),
    verdict: literals(["permit", "deny", "ask"] as const),
    basis: literals(DECISION_BASES),
    effectClass: literals(EFFECT_CLASSES),
    kinds: Type.Array(literals(CAPABILITY_KINDS), {
      maxItems: CAPABILITY_KINDS.length,
      uniqueItems: true,
    }),
    requirementDigest: digest(),
    argsDigest: contentDigest(),
    grantSetVersion: ordinal(),
    grantSetDigest: digest(),
    floorDigest: digest(),
    grantIds: Type.Array(id("grant"), { maxItems: DECISION_GRANT_LIMIT, uniqueItems: true }),
    consumed: Type.Array(id("grant"), { maxItems: DECISION_GRANT_LIMIT, uniqueItems: true }),
    ruleIds: Type.Array(text(), { maxItems: 1 }),
    approval: Type.Optional(
      object({
        id: id("approval"),
        class: literals(APPROVAL_CLASSES),
        binding: digest(),
        deadline: instant(),
        offeredScopes: Type.Array(literals(APPROVAL_SCOPES), {
          minItems: 1,
          maxItems: APPROVAL_SCOPES.length,
          uniqueItems: true,
        }),
      }),
    ),
    code: Type.Optional(decisionCode()),
    advisory: Type.Optional(
      object({
        risk: literals(["low", "medium", "high"] as const),
        source: literals(["model", "judge"] as const),
      }),
    ),
    integrity: object({
      untrustedSinceTrustedInput: Type.Boolean(),
      labels: object({
        joined: Type.Optional(literals(FLOW_INTEGRITY)),
        endorsed: safeUInt(),
        untrusted: safeUInt(),
        unknown: safeUInt(),
      }),
    }),
    monitorVersion: monitorVersion(),
    evaluatedAt: instant(),
    inputDigest: digest(),
  });
/** Revision 1's weakening member (ADR-137), built once per revision as the effect member is. */
const weakeningDecision = () =>
  object({
    subject: Type.Literal("weakening"),
    request: literals([
      "weaker-mode",
      "unsandboxed-command",
      "provenance-exception",
      "approval-disable",
      "invalid",
    ] as const),
    mode: Type.Optional(literals(WEAKER_MODES)),
    verdict: Type.Literal("deny"),
    basis: literals(DECISION_BASES),
    code: decisionCode(),
    monitorVersion: monitorVersion(),
  });
export const DecisionRecordedSchema = Type.Union([effectDecision(), weakeningDecision()], {
  $id: "heniochos/authority/decision-recorded@1",
});

// ---- The local identity model (SD-110; REQ-PLAT-500, -502, -505, -508; L6 §3.1, §3.3, §4.1), C0 slice ----

/** A tenant of a deployment: an administrative data partition, never a legal person. */
const tenantRef = ($id?: string) =>
  object({ deployment: id("deployment"), tenant: id("tenant") }, $id);
/** A principal, qualified by its tenant: a principal id is unique only within its tenant. */
const principalRef = ($id?: string) =>
  object({ deployment: id("deployment"), tenant: id("tenant"), principal: id("principal") }, $id);
export const TenantRefSchema = tenantRef("heniochos/identity/tenant-ref@1");
export const PrincipalRefSchema = principalRef("heniochos/identity/principal-ref@1");
/**
 * A principal's auth session (L6 §3.1's `PrincipalSession`): its subject, kind, generation and the
 * principal actions it may ask for. The ceiling only caps a request; it is never a grant, and a
 * client-built copy of one authenticates nothing.
 */
export const PrincipalAuthSessionSchema = object(
  {
    subject: principalRef(),
    session: id("auth-session"),
    device: Type.Optional(id("device")),
    kind: literals(["human", "service", "delegate", "reviewer"] as const),
    generation: safeUInt(),
    ceiling: Type.Array(literals(PRINCIPAL_ACTIONS), {
      maxItems: PRINCIPAL_ACTIONS.length,
      uniqueItems: true,
    }),
    expiresAt: Type.Optional(instant()),
  },
  "heniochos/identity/principal-auth-session@1",
);
const status = () => literals(IDENTITY_STATUSES);
/**
 * REQ-PLAT-500's six identity kinds as distinct records, each naming what it is a member of: a tenant
 * its deployment, a principal its tenant, a device, an auth session and a delegation their principal.
 * A device carries its integrity binding (the local host's installation at C0; an enrolled key from C1).
 */
export const IdentityRecordSchema = Type.Union(
  [
    object({ kind: Type.Literal("deployment"), id: id("deployment"), status: status() }),
    object({
      kind: Type.Literal("tenant"),
      id: id("tenant"),
      deployment: id("deployment"),
      status: status(),
    }),
    object({
      kind: Type.Literal("principal"),
      id: id("principal"),
      tenant: tenantRef(),
      generation: safeUInt(),
      status: status(),
    }),
    object({
      kind: Type.Literal("device"),
      id: id("device"),
      principal: principalRef(),
      binding: digest(),
      status: status(),
    }),
    object({
      kind: Type.Literal("session"),
      id: id("auth-session"),
      principal: principalRef(),
      device: Type.Optional(id("device")),
      generation: safeUInt(),
      status: status(),
    }),
    object({
      kind: Type.Literal("delegation"),
      id: id("delegation"),
      principal: principalRef(),
      delegate: principalRef(),
      status: status(),
    }),
  ],
  { $id: "heniochos/identity/record@1" },
);

export const GenerationTupleSchema = generationTuple("heniochos/generation-tuple@1");
export const AuthorizationSchema = authorization("heniochos/authorization@1");
export const PresenceProofSchema = presenceProof("heniochos/presence-proof@1");
export const VerificationEvidenceSchema = verificationEvidence("heniochos/verification-evidence@1");

export const authoritySources = {
  CapabilityKind: CapabilityKindSchema,
  CapabilityRequirement: CapabilityRequirementSchema,
  UnsandboxedExecution: UnsandboxedExecutionSchema,
  CandidateCapability: CandidateCapabilitySchema,
  GenerationTuple: GenerationTupleSchema,
  Authorization: AuthorizationSchema,
  ProposedEffect: ProposedEffectSchema,
  Decision: DecisionSchema,
  DecisionContext: DecisionContextSchema,
  PresenceProof: PresenceProofSchema,
  VerificationEvidence: VerificationEvidenceSchema,
  EvidenceBundle: EvidenceBundleSchema,
  ProjectTrustPolicy: ProjectTrustPolicySchema,
  ExtensionTrustPolicy: ExtensionTrustPolicySchema,
  TrustVerdict: TrustVerdictSchema,
  TrustMaterialization: TrustMaterializationSchema,
  AdmissionState: AdmissionStateSchema,
  AdmittedSubject: AdmittedSubjectSchema,
  AdmissionSelection: AdmissionSelectionSchema,
  ImportedAdmission: ImportedAdmissionSchema,
  ApprovalRequested: ApprovalRequestedSchema,
  GrantRevoked: GrantRevokedSchema,
  TenantRef: TenantRefSchema,
  PrincipalRef: PrincipalRefSchema,
  PrincipalAuthSession: PrincipalAuthSessionSchema,
  IdentityRecord: IdentityRecordSchema,
} as const;
/** T55's body, registered after every other source so no earlier type's printed form changes. */
export const decisionSources = { DecisionRecorded: DecisionRecordedSchema } as const;

/**
 * A grant preset (SD-116; S3 §8, S7 §3.3; T56): `authority` part data, named by its exact versioned id
 * in a `policy@1` operator or user layer or by a run's mode selection, and recorded by reference
 * (`{ schema, digest }`) in `authority.grants.bound`'s `presets`, never inline. Each preset sets one
 * axis: `sandbox` (fs and opaque exec, with the credential lists it names), `mediation` (`unattended@1`'s
 * mode) or `rules` (argv-prefix exec permits). A `workspace` entry's absolute patterns are rebased onto
 * each of the run's writable roots at expansion. `residual` names what a permit leaves to the sandbox.
 */
const presetEntry = <X extends TProperties>(extra: X) =>
  byKind(
    {
      id: Type.String({ pattern: "^[a-z0-9][a-z0-9./_-]{0,63}$" }),
      workspace: Type.Boolean(),
      ...extra,
    },
    undefined,
    true,
  );
export const GrantPresetSchema = object(
  {
    id: Type.String({
      pattern: "^heniochos/preset/[a-z][a-z0-9-]{0,63}@[1-9][0-9]{0,8}$",
      maxLength: 128,
    }),
    axis: literals(["sandbox", "mediation", "rules"] as const),
    grants: Type.Array(
      presetEntry({
        mode: literals(["permit", "ask"] as const),
        approvalClass: Type.Optional(literals(APPROVAL_CLASSES)),
      }),
      { maxItems: SCOPE_BOUNDS.set },
    ),
    forbid: Type.Array(presetEntry({}), { maxItems: SCOPE_BOUNDS.set }),
    lists: Type.Array(literals(CREDENTIAL_LISTS), {
      maxItems: CREDENTIAL_LISTS.length,
      uniqueItems: true,
    }),
    mode: Type.Optional(Type.Literal("unattended")),
    residual: Type.Optional(Type.Literal("writable-workspace")),
    digest: digest(),
  },
  "heniochos/grant-preset@1",
);
/** T56's document, registered after T55's body for the same reason. */
export const presetSources = { GrantPreset: GrantPresetSchema } as const;

/**
 * `authority.approval.resolved`, C0 (T57; SD-117; S3:687's source body, the registry's payload contract,
 * with the stage-A facts of REQ-SEC-219, REQ-SEC-611, REQ-SEC-612 and REQ-RUN-625): the one resolution
 * of one approval, structural fields and digests only. A valid answer records its operation and request
 * commitment (the receipt a retry is answered from), the approver kind and identity the mediator
 * authenticated, the selected scope, the policy and generations it was accepted under, and its
 * processing instant beside the request's original deadline. A deadline, cancellation, resume or run end
 * records the system decider and a typed denial. It names the request's record, an earlier group; the v4
 * `ResolutionBody` names records of its own group, which no producer can (ADR-153, ADR-203).
 */
const boundedPolicy = () =>
  object({
    schema: object({
      id: Type.String({ pattern: identifierPatterns.schemaId, maxLength: SCOPE_BOUNDS.label }),
      digest: digest(),
    }),
    digest: digest(),
  });
const answered = () => ({
  approval: id("approval"),
  effect: ordinal(),
  requested: recordRef(),
  class: literals(APPROVAL_CLASSES),
  bindingDigest: digest(),
  operation: operationRef(),
  request: requestCommitment(),
  answerId: id("answer"),
  decider: object({ kind: literals(APPROVER_KINDS), id: id("principal") }),
  policy: boundedPolicy(),
  generations: generationTuple(),
  deadline: instant(),
  processedAt: instant(),
});
export const ApprovalResolvedSchema = Type.Union(
  [
    object({
      resolution: Type.Literal("approved"),
      answer: Type.Literal("approve"),
      scope: literals(APPROVAL_SCOPES),
      ...answered(),
    }),
    object({
      resolution: Type.Literal("denied"),
      answer: Type.Literal("deny"),
      ...answered(),
      code: decisionCode(),
    }),
    object({
      resolution: Type.Literal("system-denied"),
      approval: id("approval"),
      effect: ordinal(),
      requested: recordRef(),
      class: literals(APPROVAL_CLASSES),
      bindingDigest: digest(),
      decider: object({ kind: literals(SYSTEM_DECIDERS) }),
      code: decisionCode(),
      deadline: instant(),
      processedAt: instant(),
    }),
  ],
  { $id: "heniochos/authority/approval-resolved@1" },
);
/** T57's body, registered after T56's document for the same reason. */
export const resolutionSources = { ApprovalResolved: ApprovalResolvedSchema } as const;

/**
 * Approval stages B and C, C0 (T58; SD-118; SD-078; ADR-209): `authority`'s own bodies for
 * `authority.issuance.pending`, `.issued` and `.refused`, `authority.grant.issued` and
 * `authority.authorization.use_refused`, on the run's authority control journal. Each v4 body names
 * records of its own commit group (`Issued.resultRef` names itself, `issuanceDecision` and the carve's
 * `issuanceEvent` its group's other records), which no producer can (ADR-153, ADR-203). So the issuance
 * key is three ids, the approved resolution is named by its record (an earlier group), and the issuance
 * decision's facts are members of the result. A selected scope and a standing argument pattern are
 * argument-derived, so they are content by reference in the `selected` and `pattern` slots (REQ-SEC-223).
 */
const issuanceKey = () =>
  object({ approval: id("approval"), answer: id("answer"), ordinal: Type.Literal(1) });
/** A standing grant's tool identity: its id with a version or an implementation digest, never a bare name (REQ-POS-519). */
const toolIdentity = () =>
  Type.Union([
    object({ tool: id("tool"), version: text(64), implDigest: Type.Optional(digest()) }),
    object({ tool: id("tool"), implDigest: digest() }),
  ]);
const selected = () =>
  Type.Union([
    object({ kind: literals(["once", "run"] as const), selected: contentRef() }),
    object({
      kind: Type.Literal("standing"),
      selected: contentRef(),
      pattern: contentRef(),
      toolIdentity: toolIdentity(),
      expiresAt: instant(),
    }),
  ]);
/** The current facts B re-validated under after approval (REQ-SEC-613): the grant set, the floor, the enforcement and the fidelity, and the decision's basis. */
const issuanceFacts = () =>
  object({
    grantSetVersion: ordinal(),
    grantSetDigest: digest(),
    floorDigest: digest(),
    enforcement: digest(),
    fidelity: digest(),
    basis: literals(DECISION_BASES),
    evaluatedAt: instant(),
  });
/** What a prepared permit is sealed to (REQ-SEC-714): the normalized arguments, the source selection, the destination and the policy generation. */
const permitSeal = () =>
  object({
    argsDigest: contentDigest(),
    selection: digest(),
    destination: digest(),
    policy: digest(),
  });
const issuanceBase = () => ({ key: issuanceKey(), effect: ordinal(), selectionDigest: digest() });
export const IssuancePendingSchema = object(
  {
    ...issuanceBase(),
    resolution: recordRef(),
    selection: selected(),
    originalDeadline: instant(),
  },
  "heniochos/authority/issuance-pending@1",
);
const issuedBase = () => ({
  ...issuanceBase(),
  authorization: object({
    id: id("authorization"),
    singleUse: Type.Boolean(),
    expiresAt: instant(),
  }),
  seal: permitSeal(),
  current: issuanceFacts(),
  originalDeadline: instant(),
});
export const IssuanceIssuedSchema = Type.Union(
  [
    object({ ...issuedBase(), scopeKind: Type.Literal("once") }),
    object({
      ...issuedBase(),
      scopeKind: literals(["run", "standing"] as const),
      grants: Type.Array(id("grant"), {
        minItems: 1,
        maxItems: ISSUANCE_GRANT_LIMIT,
        uniqueItems: true,
      }),
    }),
  ],
  { $id: "heniochos/authority/issuance-issued@1" },
);
export const IssuanceRefusedSchema = object(
  { ...issuanceBase(), code: decisionCode(), current: Type.Optional(issuanceFacts()) },
  "heniochos/authority/issuance-refused@1",
);
const grantIssuedBase = () => ({
  store: scope(),
  grant: id("grant"),
  holder: id("run"),
  kind: literals(CAPABILITY_KINDS),
  selected: contentRef(),
  scopeDigest: digest(),
  key: issuanceKey(),
  carve: object({ ask: id("grant") }),
  version: ordinal(),
  grantSetDigest: digest(),
});
export const GrantIssuedSchema = Type.Union(
  [
    object({ ...grantIssuedBase(), scopeKind: Type.Literal("run") }),
    object({
      ...grantIssuedBase(),
      scopeKind: Type.Literal("standing"),
      pattern: contentRef(),
      toolIdentity: toolIdentity(),
      expiresAt: instant(),
    }),
  ],
  { $id: "heniochos/authority/grant-issued@1" },
);
const useBase = () => ({
  key: issuanceKey(),
  effect: ordinal(),
  operation: operationRef(),
  request: requestCommitment(),
});
export const UseRefusedSchema = Type.Union(
  [
    object({ stage: Type.Literal("pre-use"), ...useBase(), reason: literals(PRE_USE_REFUSALS) }),
    object({
      stage: Type.Literal("C"),
      ...useBase(),
      attempt: ordinal(),
      reason: Type.Union([decisionCode(), literals(STANDING_IMPORT_REFUSALS)]),
    }),
  ],
  { $id: "heniochos/authority/use-refused@1" },
);
/** T58's bodies, registered after T57's. */
export const issuanceSources = {
  IssuancePending: IssuancePendingSchema,
  IssuanceIssued: IssuanceIssuedSchema,
  IssuanceRefused: IssuanceRefusedSchema,
  GrantIssued: GrantIssuedSchema,
  UseRefused: UseRefusedSchema,
} as const;
/**
 * Revision 2 of `authority.grant.issued` (T94n.4a; ADR-348; the operator's addendum 24): the grant an
 * approval of an egress ask from the unmatched default mints, which no `ask` grant carves. Revision 1's
 * run member with `basis: "default-ask"` in place of the carve, its kind `net.connect` only. One object,
 * so no matched, `once` or `standing` grant takes it. Registered after every other source, so no earlier
 * type's printed form changes.
 */
export const GrantIssuedV2Schema = object(
  {
    store: scope(),
    grant: id("grant"),
    holder: id("run"),
    kind: Type.Literal("net.connect"),
    selected: contentRef(),
    scopeDigest: digest(),
    key: issuanceKey(),
    basis: Type.Literal("default-ask"),
    version: ordinal(),
    grantSetDigest: digest(),
    scopeKind: Type.Literal("run"),
  },
  "heniochos/authority/grant-issued@2",
);
export const grantIssuedRevisionSources = { GrantIssuedV2: GrantIssuedV2Schema } as const;

/**
 * A model request's authorization (T94n.4b; ADR-349; the operator's addendum 25, (a2)): bound to one
 * run's call and attempt, the sent body's plain `sha256`, the model route's credential binding, its
 * requirement digest and its generations, as an effect's authorization is to its effect. `decision`
 * names the run's committed `authority.grants.bound`. Never recorded and never on the broker channel:
 * only its binding and digest cross it.
 */
export const RequestAuthorizationSchema = object(
  {
    scope: scope(),
    decision: recordRef(),
    request: object({ call: ordinal(), attempt: ordinal(), digest: digest() }),
    binding: id("binding"),
    requirements: digest(),
    generation: generationTuple(),
    expiresAt: instant(),
    singleUse: Type.Boolean(),
  },
  "heniochos/authority/request-authorization@1",
);
/**
 * Revision 2 of `authority.decision.recorded` (T94n.4b; ADR-349): revision 1's two members, unchanged,
 * and a model request's decision, which names no effect. Its `request.digest` is the stored body's keyed
 * digest, as `model.call.requested` names the body (REQ-RUN-208), never the plain `sha256`. It never
 * asks, and it consumes no grant use. Registered after every other source, so no earlier type's printed
 * form changes.
 */
export const DecisionRecordedV2Schema = Type.Union(
  [
    effectDecision(),
    weakeningDecision(),
    object({
      subject: Type.Literal("model-request"),
      request: object({ call: ordinal(), attempt: ordinal(), digest: contentDigest() }),
      binding: id("binding"),
      verdict: literals(["permit", "deny"] as const),
      basis: literals(DECISION_BASES),
      kinds: Type.Array(literals(CAPABILITY_KINDS), {
        maxItems: CAPABILITY_KINDS.length,
        uniqueItems: true,
      }),
      requirementDigest: digest(),
      grantSetVersion: ordinal(),
      grantSetDigest: digest(),
      floorDigest: digest(),
      grantIds: Type.Array(id("grant"), { maxItems: DECISION_GRANT_LIMIT, uniqueItems: true }),
      ruleIds: Type.Array(text(), { maxItems: 1 }),
      code: Type.Optional(decisionCode()),
      monitorVersion: monitorVersion(),
      evaluatedAt: instant(),
      inputDigest: digest(),
    }),
  ],
  { $id: "heniochos/authority/decision-recorded@2" },
);
export const requestDecisionSources = {
  RequestAuthorization: RequestAuthorizationSchema,
  DecisionRecordedV2: DecisionRecordedV2Schema,
} as const;
