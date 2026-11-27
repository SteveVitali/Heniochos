/**
 * The closed vocabularies of the authority seams (SD-035, SD-037; ADR-057, ADR-059), each spelled
 * once and read by the schema sources. `capability@2`, `sandbox.weaker-mode@1` and
 * `authority.basis@1` are adopted registry domains (spec Appendix D.2; S3 §3.3); the tests hold each
 * equal to the generated registry.
 */

/** `heniochos/capability@2` (S3 §3.3; XR-07): closed and versioned, so an unknown kind is denied. A new kind needs a new revision. */
export const CAPABILITY_KINDS = [
  "fs.read",
  "fs.write",
  "exec",
  "sandbox.weaken",
  "net.fetch",
  "net.connect",
  "net.search",
  "browser",
  "mcp.call",
  "model.call",
  "secret.use",
  "principal.ask",
  "spawn",
  "code.exec",
  "state.write",
  "budget.extend",
] as const;

/** `sandbox.weaker-mode@1`: each a named weakening that needs separately offered current authority. */
export const WEAKER_MODES = [
  "none",
  "network-direct",
  "write-outside-roots",
  "unix-socket",
  "nested-weaker",
] as const;

/** X1's candidate capabilities (XR-07): each needs a new revision, and no existing grant implies one. */
export const CANDIDATE_CAPABILITIES = ["net.listen", "secret.use:selector-fill"] as const;

/** `authority.basis@1`: why a decision was reached. A basis never replaces the verdict or the authorization. */
export const DECISION_BASES = [
  "no-requirement",
  "grant",
  "default-ask",
  "default-deny",
  "no-approver",
  "floor",
  "forbid",
  "budget-exhausted",
  "fidelity",
  "approval",
  "deadline",
  "revalidated",
  "revalidation-failed",
  "monitor-fault",
  "unknown-kind",
] as const;

/**
 * Why an enforcement point refuses a presented authorization once `decide` is wired (REQ-SEC-202; S3
 * §4.9; T55): none was presented, the decision point never minted it, it binds other facts than the
 * minted record or the call, or it is single-use and was already used.
 */
export const AUTHORIZATION_REFUSALS = ["absent", "forged", "mismatched", "reused"] as const;

/**
 * The most grants one `authority.decision.recorded` names as matched, and as consumed (T55; ADR-203):
 * a C0 cap sized so the body's derived bound fits one record of the C0 stores (65,536 bytes), below
 * S7:273's 256 entries per set. `decide` refuses a decision that would name more as a recorded
 * monitor fault, never truncating it.
 */
export const DECISION_GRANT_LIMIT = 128;

/** Who may answer an ask (S3 §3.5 `ApprovalClass`). */
export const APPROVAL_CLASSES = ["routine", "principal", "human-interactive"] as const;

/** X1 §4.1: an admission's lifecycle. `held` is operational state, never a trust verdict. */
export const ADMISSION_STATES = [
  "proposed",
  "held",
  "admitted",
  "superseded",
  "revoked",
  "quarantined",
] as const;

/**
 * An admission record's append-only status history (S6 §3.4; REQ-SEC-314; T80): `active` from its
 * recording, then `superseded`, `revoked` or `quarantined`. A status is not a phase of
 * `ADMISSION_STATES`: an `active` record is the state `admitted`.
 */
export const ADMISSION_STATUSES = ["active", "superseded", "revoked", "quarantined"] as const;
/** Why an admission's status changed (S6 §3.4 `RevocationCause`, and `update` for a supersession). */
export const ADMISSION_CAUSES = [
  "principal",
  "malware_advisory",
  "provenance_downgrade",
  "digest_mismatch",
  "expired",
  "superseded",
  "operator_policy",
  "update",
] as const;
/** Where an admission places its extension (S6 §3.4; K7 §4.4 and K3 §7.3). */
export const ADMISSION_PLACEMENTS = [
  "in-process",
  "component-host",
  "sandboxed-exec",
  "mcp-stdio",
  "mcp-http",
] as const;
/** The scope an admission covers (S6 §3.4 `scope.level`); workspace scope never allows `in-process`. */
export const ADMISSION_LEVELS = ["machine", "user", "workspace", "definition"] as const;
/**
 * The permissions an extension declares about itself (REQ-SEC-322; S6:1002), each recorded as a
 * request or a claim and never as a grant.
 */
export const DECLARED_PERMISSION_SOURCES = [
  "allowed-tools",
  "declared-permissions",
  "mcp-annotations",
  "catalog-description",
] as const;
/** The most self-declared permissions, and the most plugin members, one admission names (a C0 cap, T80). */
export const ADMISSION_LIMITS = { requests: 16, members: 32 } as const;
/** A load-time check's issue (S6 §3.8 `trust.load.refused`): the code part of a `trust/*` refusal. */
export const LOAD_ISSUES = ["digest_mismatch", "not_admitted", "revoked"] as const;

/**
 * The placement refusals REQ-SEC-301 reserves (SD-051; ADR-108; S6 §3.6 `TrustIssue`), spelled
 * exactly: no admission that covers the placement, an installed digest that differs from the
 * admitted one, a revoked or quarantined admission, and an admission whose scope does not cover the
 * run. `compose` returns them as compile issues and never moves a placement instead. A later trust
 * code joins this list when its owner lands.
 */
export const TRUST_REFUSAL_CODES = [
  "trust/not_admitted",
  "trust/digest_mismatch",
  "trust/revoked",
  "trust/scope",
] as const;

/** The approval family's schema and negotiated feature, exactly as adopted (spec §0.1 item 1). */
export const APPROVAL_REVISION = "heniochos/approval-continuation@4";
export const APPROVAL_FEATURE = "approvals/continuation@4";

/** Each approval event identity and the schema id of its exact body (`approval-event-overlays.csv`): ten overlays, no new identity. */
export const APPROVAL_EVENT_BODIES = {
  "authority.approval.resolved": "heniochos/approval-continuation/resolution-body@1",
  "authority.issuance.pending": "heniochos/approval-continuation/pending-issuance@1",
  "authority.issuance.issued": "heniochos/approval-continuation/issued@1",
  "authority.issuance.refused": "heniochos/approval-continuation/issuance-refusal@1",
  "authority.authorization.use_refused": "heniochos/approval-continuation/use-refusal-body@1",
  "authority.decision.recorded": "heniochos/approval-continuation/decision-body@1",
  "authority.grant.issued": "heniochos/approval-continuation/grant-issued-body@1",
  "effects.effect.dispatched": "heniochos/approval-continuation/dispatch-body@1",
  "approval.presence.consumed": "heniochos/approval-continuation/presence-consumed-body@1",
  "authority.grants.bound": "heniochos/approval-continuation/grants-bound-body-v4@1",
} as const;

/** The vocabularies a v4 grant-set header names (S3's `GrantSetView.vocabularies`); policy and floor are T30's. */
export const GRANT_SET_VOCABULARIES = {
  capability: "heniochos/capability@2",
  policy: "heniochos/policy@1",
  floor: "heniochos/floor@1",
} as const;

/** The scopes an approval may offer (S3 §3.9 `offeredScopes`, §4.7 table): once, the run, or standing. */
export const APPROVAL_SCOPES = ["once", "run", "standing"] as const;

/**
 * Who answers an approval (S3:687's `decider.kind`; §4.7 rule 1): a human principal, a human with
 * verified fresh presence, a policy rule, or an automated reviewer. The kind comes from the trusted
 * mediator's authentication of the answering operation, never from a submission (S7 §4.1).
 */
export const APPROVER_KINDS = ["human", "human-interactive", "policy", "reviewer"] as const;
/** What resolves an approval with no answer (S3:687 and the v4 `ResolutionBody`'s system-denied `decider`): its deadline, a resume that invalidated it, a cancellation, or the run ending. */
export const SYSTEM_DECIDERS = [
  "deadline",
  "resume-invalidated",
  "cancelled",
  "run-terminal",
] as const;

/**
 * The v4 `SubmissionRefusal` union (SR-08, spec §8.1; REQ-ARCH-1403; FND-O2-109; T57): the named causes
 * a submission is refused for at answer time, spelled at schema generation as the v4 contract's values
 * are. Each refuses only that submission, leaves the approval pending and consumes nothing.
 * `answer-binding-mismatch` is the answer-stage binding-digest mismatch, distinct from the use-stage
 * `binding-mismatch` of `UseRefusalBody`; `operation-conflict` is an operation id already committed
 * with another request (S7 §4.2; approval-contract.md:315).
 */
export const SUBMISSION_REFUSALS = [
  "malformed-submission",
  "stale-submission",
  "ineligible-answerer",
  "answer-binding-mismatch",
  "operation-conflict",
] as const;

/**
 * The C0 surfaces that render the `ApprovalView` contract (SD-119; REQ-SEC-625; S7 §5.2): the rich and the
 * plain terminal and the headless client. The web viewer and ACP are C1 and join this list when they land.
 */
export const APPROVAL_SURFACES = ["rich", "plain", "headless"] as const;
/** An `ApprovalView`'s state: its approval pending, or its one committed resolution (T57's three branches). */
export const APPROVAL_VIEW_STATES = ["pending", "approved", "denied", "system-denied"] as const;
/**
 * Why a view's controls are off (SD-119; REQ-SEC-624, -626, -627): already resolved, no reachable route, an
 * uncertain authoritative clock near the deadline, absent enforcement, a shown scope not bound to the
 * recorded requirement digest, or an authentication change. None is ever an approval.
 */
export const APPROVAL_CONTROL_REASONS = [
  "already_resolved",
  "route_unavailable",
  "clock_uncertain",
  "enforcement_unavailable",
  "scope_unbound",
  "auth_changed",
] as const;

/**
 * The use stage's pre-use refusals: the pre-use branch of the v4 `UseRefusalBody`
 * (approval-contract.md:282–291), which `authority`'s own C0 use-refusal body records unchanged (T58; ADR-209).
 */
export const PRE_USE_REFUSALS = [
  "issuance-not-visible",
  "issuance-not-found",
  "issuance-pending",
  "issuance-refused",
  "binding-mismatch",
  "unsupported-revision",
] as const;
/** `V4UseRefusal`'s two refinements (qualified-value-overlays.csv): at C0 a standing import is refused `standing-import-unavailable` (OQ-09). */
export const STANDING_IMPORT_REFUSALS = [
  "standing-import-invalid",
  "standing-import-unavailable",
] as const;
/**
 * The most grants one approval issuance mints (T58; ADR-209). A C0 cap with a reopen clause: the grant
 * table records one mint per change, so B's one transaction carries one minted grant, its carve and its
 * result; an effect whose ask spans several requirements is approved `once` at C0, and a batch mint
 * reopens the cap.
 */
export const ISSUANCE_GRANT_LIMIT = 1;

/**
 * Why a grant left the grant set (S3 §3.9 `authority.grant.revoked`; §3.10): revocation, expiry or use
 * exhaustion, and a run's own narrowing (S3 §5.4 drops grants, and every drop is recorded; ADR-133).
 */
export const REVOCATION_CAUSES = [
  "operator",
  "parent_revoked",
  "expired",
  "exhausted",
  "participant_fidelity",
  "self-narrowing",
] as const;

/** The most grants one `authority.grant.revoked` names in its cascade (S7 §3.4: 256 entries per set); a longer cascade takes more records. */
export const GRANT_CASCADE_LIMIT = 256;

/**
 * `principal-action@X1` (L6 §3.3; spec Appendix D.2): the principal actions, spelled
 * exactly. They are decided with a principal subject, and no run can ever hold one (REQ-SEC-209).
 */
export const PRINCIPAL_ACTIONS = [
  "content.read",
  "content.export",
  "approval.answer",
  "policy.write",
  "grant.revoke",
  "run.start",
  "run.observe",
  "run.control",
  "definition.read",
  "definition.write",
  "server.admin",
  "trust.read",
  "identity.manage",
  "data.erase",
  "data.policy",
] as const;

/**
 * The closed principal-method registry at C0 (SD-110; REQ-PLAT-505; spec §9.6's C0 method rows): each
 * principal-control namespace and the principal actions its methods may declare. A method outside it,
 * or one declaring an action its namespace does not register, is refused; C1 adds `definitions`,
 * `server` and the rest. It is frozen to its leaves, so no caller can widen it at run time. Ordinary run credentials are refused for every namespace and receipt path.
 */
export const PRINCIPAL_METHODS = Object.freeze({
  runs: Object.freeze(["run.start", "run.observe", "run.control"] as const),
  approvals: Object.freeze(["approval.answer"] as const),
  content: Object.freeze(["content.read", "content.export"] as const),
});

/** REQ-PLAT-500's six identity kinds (L6 §3.1): distinct opaque identities, each with explicit membership. */
export const IDENTITY_KINDS = [
  "deployment",
  "tenant",
  "principal",
  "device",
  "session",
  "delegation",
] as const;
/** The finite status set of an identity record (L6 §3.3's lifecycle; an uninitialized identity has no record). */
export const IDENTITY_STATUSES = [
  "active",
  "disabled",
  "recovery-hold",
  "erasure-pending",
  "tombstoned",
] as const;

/**
 * SD-111 (REQ-ARCH-1500, REQ-SEC-615, REQ-PLAT-522; L6:407): C0 admits no presence verifier, so the
 * `human-interactive` class is unavailable. Every weaker sandbox mode, a command outside the sandbox
 * and a provenance exception are refused with this `heniochos/refusal@1` code, which names the missing
 * verifier, and are never offered as a prompt. It is the refusal-grammar form of
 * `TRUST_REFUSAL_CODES`' `trust/not_admitted` for the presence verifier.
 */
export const PRESENCE_VERIFIER_NOT_ADMITTED = "presence_verifier_not_admitted";

/** The two normative credential read-forbid lists (spec Appendix D.2), by name; each backend expands them. */
export const CREDENTIAL_LISTS = [
  "heniochos/credential-stores@1",
  "heniochos/credential-files@1",
] as const;

/**
 * The bounds of `authority.grants.bound`'s body (T55; ADR-204), each from a cited source: at most one
 * policy digest per layer `resolvePolicy` keeps (operator, user, definition, repository) and the
 * operator layer's (ADR-139); the presets and each scope set at S7:273's 256 entries per set; one
 * admission outcome per definition-layer request, at most S7:273's 4,096 rules per document; and no
 * standing import, which C0 never makes (admission records none until a standing grant can be issued).
 * `admit` refuses a body past `presets` before it records (T56): grant presets by id, egress presets
 * per placement.
 */
export const GRANTS_BOUND_LIMITS = {
  policyDigests: 5,
  presets: 256,
  admissionOutcomes: 4096,
  standingImports: 0,
} as const;

/**
 * REQ-SEC-223's six authority event kinds, by exact name (S3:1463). One list for every part that reads
 * it: only these kinds may declare structural positions in their kind-table entry (T56a; ADR-207),
 * which `ledger`'s loader checks and `authority`'s `AUTHORITY_KINDS` is held equal to. The kind table
 * has more `authority.*` kinds, so a prefix is never the test.
 */
export const AUTHORITY_EVENT_KINDS = Object.freeze([
  "authority.grants.bound",
  "authority.decision.recorded",
  "authority.approval.requested",
  "authority.approval.resolved",
  "authority.grant.issued",
  "authority.grant.revoked",
] as const);

/**
 * The read-only command forms (Amendment 1, A-14; spec §8.1): K3's `shell` classifier allowlist
 * (docs/design/K3_tools_aci.md:1249, AC-K3-15 at :1289), in its order, as argv forms. `argv` is the
 * words a call's argv starts with, and `without` the words that take a call out of the form. One list
 * for both parts: `authority`'s `heniochos/preset/readonly-commands@1` permits from it, and `tools`'
 * classifier (T69) lowers to `observe` from it. Redirection, pipes and substitution are not argv forms.
 */
export const READONLY_COMMAND_FORMS: readonly {
  readonly argv: readonly string[];
  readonly without?: readonly string[];
}[] = Object.freeze(
  [
    ["ls"],
    ["cat"],
    ["head"],
    ["tail"],
    ["wc"],
    ["git", "status"],
    ["git", "diff"],
    ["git", "log"],
    ["rg"],
    ["find"],
    ["pwd"],
    ["which"],
    ["echo"],
  ].map((argv) =>
    Object.freeze(
      argv[0] === "find"
        ? { argv: Object.freeze(argv), without: Object.freeze(["-exec", "-delete"]) }
        : { argv: Object.freeze(argv) },
    ),
  ),
);

/**
 * S5 §4.1's integrity levels (SD-038; ADR-076), from most to least trusted: `endorsed` means endorsed
 * for a bounded use, never true or privileged; `unknown` is the least trusted and suits no rule that
 * needs endorsement. A join takes the later of two positions.
 */
export const FLOW_INTEGRITY = ["endorsed", "untrusted", "unknown"] as const;

/**
 * The C0 flow-fact vocabularies (SD-121, T70; S5 §4.1–§4.3; X1r1 registry rows `flow.label.bound`,
 * `flow.derivation.recorded` and `flow.context.bound`). A source kind is the admitted adapter's
 * assignment, never content's claim: only an authenticated principal input and a trusted built-in,
 * package or host tool are endorsed, an MCP or provider tool never is, and an opaque retained state
 * has opaque coverage.
 */
export const FLOW_SOURCE_KINDS = [
  "principal",
  "principal-quote",
  "builtin-tool",
  "package-tool",
  "host-tool",
  "mcp-tool",
  "provider-tool",
  "repository",
  "external",
  "opaque-state",
  "unknown",
] as const;
/** S5 §4.2's producers and transformations a derivation records, `recovery` among them: each joins every input it was built from. */
export const FLOW_TRANSFORMS = [
  "model-output",
  "retained-state",
  "summary",
  "compaction",
  "truncation",
  "redaction",
  "cache",
  "arguments",
  "media",
  "parse",
  "fork",
  "copy",
  "child-result",
  "recovery",
] as const;
/** REQ-SEC-718's signal sources and what became of a signal: a restriction or a signal applied, or a waiver ignored. */
export const FLOW_SIGNAL_SOURCES = ["classifier", "scrubber", "hook", "instruction"] as const;
export const FLOW_SIGNAL_EFFECTS = ["restricted", "signalled", "ignored"] as const;
/** The inputs one flow record names, the signals it records and the items one disclosure selects; a wider join composes through intermediate derivations, never by dropping an input. */
export const FLOW_LIMITS = Object.freeze({ inputs: 32, signals: 16, selection: 32 });
/** The principal content actions a `content.disclosure.authorized` decision records (REQ-SEC-241), and how its bytes may leave. */
export const DISCLOSURE_OPERATIONS = ["content.read", "content.export"] as const;
export const DISCLOSURE_DELIVERIES = ["plaintext", "reference-only"] as const;

/**
 * The erase coordinator's vocabularies (SD-124; T83; L6 §6.3, §6.5; REQ-PLAT-528, -531, -533). The copy
 * classes the copy inventory tracks (an inherited run shares its source's scope, so only the others
 * reserve a copy); the kinds of destination the report gives one outcome each; L6 §6.5's outcome
 * states, which are proposals for X1's convergence; and the metadata duties kept after content deletion.
 */
export const ERASURE_COPY_CLASSES = [
  "inherited",
  "own_child",
  "dataset",
  "summary",
  "derivation",
  "export",
] as const;
export const ERASURE_RESERVATION_CLASSES = [
  "own_child",
  "dataset",
  "summary",
  "derivation",
  "export",
] as const;
export const ERASURE_DESTINATION_KINDS = [
  "scope",
  "destination",
  "raw_batch",
  "backup",
  "cache",
  "recipient_copy",
] as const;
export const ERASURE_OUTCOMES = [
  "verified_deleted",
  "acknowledged_unverified",
  "retention_pending",
  "unsupported",
  "failed",
  "unknown",
  "out_of_control",
] as const;
export const ERASURE_METADATA_DUTIES = [
  "structural_history",
  "provenance_journal",
  "metadata_export",
] as const;
/** The C0 caps the erase bodies state, each sized to keep a body inside one 65,536-byte store record. */
export const ERASURE_LIMITS = Object.freeze({
  holders: 128,
  scopes: 16,
  outcomes: 64,
  evidence: 8,
  duties: 16,
});
/**
 * The retention classes a governance policy bounds (SD-125; T84; L6 §6.2; REQ-PLAT-524): captured
 * content, run metadata (structural history and ordinary audit), sessions, datasets, exports and
 * backups. Each has a finite, purpose-linked default under a deployment ceiling; none is unbounded.
 */
export const RETENTION_CLASSES = [
  "content",
  "metadata",
  "sessions",
  "datasets",
  "exports",
  "backups",
] as const;
