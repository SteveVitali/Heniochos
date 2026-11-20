# @heniochos/authority

The authority part decides which effects a run may cause. This first slice is the pure core those
decisions rest on: the `heniochos/capability@2` vocabulary, the closed scope forms with the one
containment function that serves both matching and attenuation, and the exec decomposition grammar
that turns a command string into the commands a grant must cover. The second slice adds the policy
document `heniochos/policy@1` and its layers, the floor `heniochos/floor@1`, the read-only grant-set
view and the authority event kinds. The third adds the C0 local identity and the refusals that keep
C0 honest about what it cannot verify. The fourth is the entry point, `createAuthority` and `admit`,
with the compile and the enforceability check. Later slices add the decision point, the presets, the
approval stages, revalidation, and the C0 flow facts with principal content release. The one
dependency is `@heniochos/contracts`, and nothing here performs I/O or reads a file. The part adopts
standalone: its smallest adopter, its conformance kit, its standalone ports, its threat model per
admitted profile and its claim tiers close this page.

This package contains no third-party proprietary material.

## The vocabulary

Requirements and grants are spelled in `CAPABILITY_VOCABULARY` (`heniochos/capability@2`), whose
sixteen kinds are `contracts`' `CAPABILITY_KINDS`. `admitCapabilityKind` admits a kind only as an
exact registered entry; an unknown kind, a namespace or a pattern is refused
`capability_kind_unknown`, which a decision records as a deny. `fromCapabilityV1` maps a
`capability@1` value: `exec.unsandboxed` becomes `exec` plus
`sandbox.weaken{mode:'none', placement:'exec'}`, and every shared kind maps unchanged.
`planAuthorityBinding` gives the run plan's authority member, so each run records the vocabulary id.

## Scopes and containment

`normalizeCapability` admits a capability only in its closed forms and returns its normal form:

| form | members | normal form | containment |
|---|---|---|---|
| path set | `include`, `except` | absolute and resolved (no `.` or `..`); sorted | exact: `dir/**` is the subtree with its root, `dir/*` one level, `except` removes |
| host set | `host:port`, `*.domain:port`, IP literals | lower case; canonical IP literals; port 1–65535 | equal, or under a wildcard at any depth, same port; an IP never under a wildcard |
| argv patterns | prefix tokens, alternatives per position, or `opaque` | alternatives sorted, patterns distinct | each inner pattern refines an outer one; `opaque` holds everything and lies only in `opaque` |
| tool and definition references | id, version range, optional digest | closed ranges: `*`, `x.y.z`, `^x.y.z`, `~x.y.z`, `>=a`, `>=a <b` | range inside range; a stated digest must match |
| enumerations and names | finite values | sets sorted | membership, subset; `network` and `pty` by authority order |
| numeric bounds | `maxCost`, `by` | non-negative decimal, trailing zeros removed | at most the bound |

`contains(outer, inner)` is true when every effect `inner` admits is one `outer` admits. It decides
a requirement against a grant and a child grant under its parent, so `attenuate(parent, child)`
refuses `attenuation_widens` whenever the child would hold more. It is total and decidable: any
input returns a boolean, and a value outside the closed forms is contained in nothing. Free text is
never a scope (`scope_free_text`: a command string where patterns belong, a version range in no
closed form); a regular-expression or attribute condition is C1 (`scope_condition_c1`); anything
else outside the forms is `scope_invalid`. `normalizeCommands` normalises an exec scope's
`commands` alone.

## Exec decomposition

`decomposeCommand` splits a command string, as `sh -c` would read it, into word-only simple
commands joined by `&&`, `||`, `;` or `|`. A word is literal text, with quote removal and backslash
escapes. Anything else is `opaque` with its cause: an unsupported construct (expansion,
substitution, subshell, redirection, heredoc, glob, brace, tilde, comment, background, a leading
assignment, a reserved word, negation, a newline, a control or format character), a parse error,
or a limit (`EXEC_LIMITS`). `decomposeArgv` takes an argv call word for word. `execCommands` gives
an exec requirement's `commands`, so `contains` matches a prefix grant only when every decomposed
command matches it. `EXEC_PARSER_VERSION` names the grammar.

`matchExecRules(decomposition, rules)` applies exec rules, each a set of commands with a verdict:

- a permit or ask rule matches only when every command matches one of its prefixes, and the most
  restrictive verdict over the commands wins (deny, then ask, then permit);
- an `opaque` decomposition matches only an `opaque` rule;
- a deny also sees through opacity. It matches the words `literalWords` extracts from an opaque
  script, and from a command whose first token is an interpreter or a wrapper (`indirectionOf`,
  `EXEC_INTERPRETERS`, `EXEC_WRAPPERS`), including each quoted script inside it. When extraction
  stops at `LITERAL_LIMITS`, a deny fails closed;
- a malformed rule refuses the match (`exec_rule_invalid`).

Matching is on exact tokens and never unwraps a wrapper or an interpreter's script. So `sh`,
`bash`, `env`, `xargs`, `sudo`, `python`, `node`, `npx` and their like are prefix-allowable only
by a rule that names them. `createExecMatcher({ rules })` binds a rule set once, refusing
`config_invalid` for a missing or malformed one.

The parser was admitted on three recorded fixture sets in `test/fixtures/`. The differential set
compares it with a reference shell tokenizer whose output was recorded as data; no shell ran. The
adversarial set covers quoting and escaping edge cases, and the forbid-through-opacity set covers
denies behind opacity. The LV-11 check `plat-229.parser-admission` requires all three to pass for
the built parser's version. `monitorVersionDigest` covers `MONITOR_VERSION_PARTS`: the vocabulary,
the containment rules and the parser, each by version. Changing any of them changes the monitor's
version.

## Policy and its layers

`parsePolicy(value)` reads an already-parsed value as `POLICY_SCHEMA` (`heniochos/policy@1`): closed,
inert data with `schema`, `presets`, `defaults`, `forbid`, `grants`, `requests`, `approvals` and
`floor`. The compositions read the policy files; this package takes their data. Before any field
means anything, it refuses, with the path to the cause:

- `policy_executable`: a function or other non-JSON value, a live object, an accessor, or a member
  in `EXECUTABLE_MEMBERS` (includes, imports, a YAML merge key, hooks, scripts, code);
- `policy_secret`: a string holding a credential value by `contracts`' credential patterns (a
  policy names secret handles, never values);
- `policy_interpolation`: `${…}`, `$NAME`, `$(…)`, `{{…}}`, `%{…}` or `<%…` in any string;
- `policy_unknown_field`, `policy_too_large` (`POLICY_LIMITS`; a document is never truncated), and
  `policy_invalid` or a scope code for any other value outside the form.

`resolvePolicy(layers, facts)` layers the documents in `POLICY_LAYERS` precedence: operator, user,
definition, repository. The run layer is minted at run time and is never an input
(`layer_not_input`), and a source that is not a layer, such as model or tool output, is
`layer_unknown`. A user layer stays within the operator's grants. A definition layer only requests,
and a repository layer only tightens: it adds forbids, lowers a granted permit to `ask`, or lowers the
unmatched default. A layer that widens anything is rejected whole (`widening_layer`), which refuses
the admission. A definition request that no operator or user grant covers becomes an `ask` grant in
an interactive run. In an unattended run it refuses admission when required (`admission_denied`) and
is dropped, with its outcome recorded, otherwise. The resolution carries the grants, the forbids,
the bound floor, the unmatched default, each request's outcome and every layer's digest.

## The floor

`bindFloor(context, change?)` binds `FLOOR_SCHEMA` (`heniochos/floor@1`) for one run. Its
`FLOOR_RULES` deny writes to `PROTECTED_PATHS` inside every writable root, `git push` and forced
pushes (`GIT_PUSH`), history rewrites (`GIT_REWRITE`), secret use exposed to the process instead of a
bound destination, writes to another principal's store, and unsandboxed execution in an unattended
run. `matchFloor(floor, probe)` names the rule a requirement breaks. Path rules use `contains` over
single-path witnesses, so a set that reaches a protected path anywhere is denied. Exec rules read
the command through `denyViews`, T29's deny-side views: `git` anywhere in a compound command, behind
a wrapper or an interpreter, or inside an opaque script, past git's global options and inline
aliases. Only an operator-scope policy changes the floor, by lifting named rules at admission
(`floor_change_unauthorized` otherwise); the lift is recorded in the bound floor and its digest, and
the bound floor is frozen.

## The grant set and the authority kinds

The per-run grant table lives inside the package and has no exported mutator. Other parts see a
`GrantSetView`: the run, version, digest, vocabularies, unmatched default and floor, with
`grants`, `forbids` and `matching` as reads. It serialises to its identity only. A grant set changes
only by approval minting, derivation, self-narrowing and revocation, each recorded before it takes
effect, so a grant matches only once its ledger record exists.

`AUTHORITY_KINDS` lists the six authority kinds, each durable with audit retention; a test holds its keys equal to `contracts`' `AUTHORITY_EVENT_KINDS`.
`authority.approval.requested`, `authority.grant.revoked`, `authority.decision.recorded`,
`authority.approval.resolved` and `authority.grant.issued` take this part's bodies
(`AUTHORITY_EVENT_SCHEMAS`; drafts by `approvalRequestedDraft`, `grantRevokedDraft`,
`decisionRecordedDraft` and `approvalResolvedDraft`), as do the issuance and use kinds the approval
stages record; `authority.grants.bound` takes the adopted `approval-continuation@4` body. `checkAuthorityBody` finds a free-text
`basis` (`body_basis_free_text`) and an argument-derived scope or preview held inline instead of by
reference (`body_content_inline`).

## Local identity

`bootstrapLocalIdentity(host, options)` creates the C0 local deployment, its tenant, the owner principal
and the local host's device through a `TrustedLocalHost`: in process or over a trusted stdio
composition, with opaque ids, an installation digest and the machine operator's designation, all
supplied by the host. It reads no account name, path or host name, and a network caller can never become
the owner (`not_authenticated`). `records()` gives the identities as `contracts`' `IdentityRecord`, each
naming what it is a member of, with a status from `IDENTITY_STATUSES`. Pairing another device is C1, so
`pair` is refused `feature_unavailable`.

`openAuthSession(ceiling?)` gives the owner's `PrincipalAuthSession`. Only an auth session the identity
opened authenticates: a copy built by a client does not. `scope(credential, store)` is the one way to a
public lookup. It needs that auth session and one admitted store of the tenant, and then gives a
`ScopedPrincipalPort`. A reference to another scope, another principal's operation receipt and an absent
resource all answer the same `not-visible`, and a reference to another scope is never looked up, so a
foreign store's existence is never revealed.

`authorize(credential, { method, action })` checks a principal method against `contracts`' closed
`PRINCIPAL_METHODS` registry (`method_not_found` outside it) and the auth session's ceiling
(`forbidden`), and gives the principal subject the action is decided for. An ordinary `RunCredential` is
refused `forbidden` for every principal-control namespace and opens no lookup port, so it reaches no
receipt either. An adapter acting with one gains no principal control, approval answer, grant, generic
proxy or child-run start. No run's grant table holds a principal action: opening a table or minting with
one is refused `principal_action_in_run`. The codes in `IDENTITY_REFUSALS` are the code parts of the
reserved `engine.rpc-error@1` values, so the Engine relays each as `engine/<code>`.

## No presence verifier at C0

C0 admits no presence verifier, so nothing here can verify presence, and every check below ends in a
typed refusal, never a pass or a prompt. `PRESENCE_VERIFIER_NOT_ADMITTED`
(`presence_verifier_not_admitted`) names the missing verifier.

- `checkApprovalClass` admits `routine` and `principal`, and refuses `human-interactive`.
- `checkPresenceEvidence` refuses absent evidence (`presence_absent`) and client-asserted evidence
  (`presence_client_asserted`). It refuses each of `PRESENCE_NEGATIVES` (a TTY, a keystroke,
  accessibility automation, an active socket, a peer flag and a cookie) as `presence_not_evidence`, at any
  tier. A well-formed proof is refused too, because its verifier is not admitted.
- `resolvePresence` gives an approval resolution's presence member: `not-required` for `routine` and
  `principal`, with any offered evidence left unconsumed. C0 never records `consumed`.
- `refuseWeakening(request, record)` refuses each weaker sandbox mode, a command outside the sandbox and
  a provenance exception (`PROVENANCE_EXCEPTIONS`) for want of the verifier. A request to disable
  per-call approval of an unsandboxed command is refused `approval_disable_refused` at every tier, with
  or without an unsafe acknowledgement. Each refusal is recorded on the run through the recorder first.
- `resolvePolicy` refuses a `sandbox.weaken` grant or request and a `human-interactive` grant in any
  layer, so policy can neither auto-approve a weaker mode nor turn one into an ask.

## The operator layer

The C0 operator-scope holder is the machine operator (`OperatorScopeHolder`): a host-configured
designation outside the workspace and every run's credentials, which is no principal. The identity's
`bindOperatorLayer(floor, settings)` binds the operator layer at admission. That is the bound floor's
digest and lifts, `workspace.include` and the credential handles named `direct`, as a frozen
`OperatorLayer` with its digest. The run's admission record carries it, in the grant table's bound
record. `changeOperatorLayer` refuses any change during a run (`operator_setting_mid_run`).

## Admission, the compile and the enforceability check

- `createAuthority(config, deps)` takes the host's operator and user policy layers, the protected
  roots as configured `heniochos/protected-root@1` records (custody and keystore are required, never
  guessed), the broker's endpoints and the operator settings. A layer that does not parse, a missing
  root or a missing seam refuses with a typed code.
- `admit(run)` resolves the run's definition and repository layers, then compiles the bound version.
  The compile gives the monitor table, one `heniochos/sandbox-profile@1` per placement and one
  `heniochos/egress-policy@1` per placement, each stamped with the grant-set digest; whatever the
  input leaves out compiles to its deny value. Admission probes the bound backend (a value or a
  factory, judged the same) under each profile and runs the check. Only then does it record
  `authority.grants.bound` through the header seam the composition places in the run's header group
  after the plan binding. It returns a `RunAuthority`, or an `AdmissionRefusal` with every issue.
- The check's four codes are `unenforceable_forbid`, `unenforceable_bound`,
  `backend_dimension_missing` and `widening_layer` (`ENFORCEABILITY_CODES`). It runs again before
  every grant-set change is recorded. An absent backend, a missing helper and an unenforced dimension
  refuse exec; no fallback is built at C0, and the per-call `human-interactive` one is refused
  `presence_verifier_not_admitted`.
- Every profile denies reads and writes of the protected roots, carries both credential lists and
  reaches no Unix socket but the broker's. The probe must report each REQ-SEC-438 target unreachable
  (`CUSTODY_TARGETS`; their recorded sources are `CUSTODY_TARGET_SOURCES`), and `custodyDenials`
  names whatever a profile lacks.

## The decision point, the brand and the census

- `decideEffect(input)` is the reference monitor: a pure, total, deterministic function of the proposed
  effect, the grant-set version with its bound floor, and the recorded context facts (`DecideFacts`).
  It runs steps 0–9 in canonical requirement order, so neither rule order nor requirement order moves a
  decision, and a fault inside it is a deny with basis `monitor-fault`. Verdicts combine deny over ask
  over permit; an unmatched requirement asks only with an approval channel in an attached run; an ask
  with no approver, or of a class C0 cannot serve, is a typed deny; an advisory risk input only raises
  the required approval. The effect-class rules are S3 §4.5's: a `pure` call with no requirements is
  permitted without a grant lookup, a `compensable` call whose compensation is not permitted is decided
  as `irreversible`, and an `irreversible` permit is single-use. Each decision records the integrity
  facts (`integrityOf`), which no C0 rule reads. An egress ask never offers `once`: round 1 has no
  durable single-use retry and origin binding.
- `createDecisionPoint(config, deps)` serves one run: its `point` (`decide`, `revalidate`, `verify`),
  the `guard` the enforcement points check with, and the `drafts` builder the effects gate commits.
  The `Authorization` is branded by the point's minted record: one it never minted is `forged`, one
  whose facts differ is `mismatched`, and a single-use one is `reused` after its first use. A permit's
  `Authorization.decision` names the run's `authority.grants.bound` record, because the decision's own
  record commits in its intent's group. `weakeningDecisionDraft` records a weakening refusal as a deny,
  and `monitorVersionRecord` is the `monitorVersion` every decision records.
- `census(events, options)` finds every dispatch, and every proxied connection, that does not trace to
  a permit in a committed group; `recompute(records)` re-runs `decideEffect` over recorded decisions
  and names any that do not reproduce.

## Presets and the three axes

- The presets are part data (`GRANT_PRESETS`): each a `heniochos/grant-preset@1` document sealed by
  the digest of its body, named by its exact versioned id, and each setting one axis. The sandbox
  presets are `heniochos/preset/read-only@1` (workspace reads; every write and opaque `/bin/sh`
  forbidden) and `heniochos/preset/coding@1` (workspace reads and writes, and opaque `/bin/sh` in the
  workspace, the C0 default `C0_DEFAULT_PRESET`). Both name the two credential lists, which the sandbox
  expands, and both run under `floor@1`, so a protected write is denied by the floor under either.
  `heniochos/preset/unattended@1` is the mediation overlay, and
  `heniochos/preset/readonly-commands@1` (Amendment 1, A-14) is a `routine` permit over the argv forms
  of `contracts`' `READONLY_COMMAND_FORMS`, K3's classifier allowlist. `find` is not permitted: a prefix
  permit cannot exclude its `-exec` and `-delete`.
- A preset an operator or user layer names, or a run's mode selection names, expands at admission
  (`expandPresets`) onto the run's writable roots, with origin `preset`. `authority.grants.bound` names
  each by reference, beside the egress preset documents, never inline; an unknown id refuses
  `preset_unknown`, and more than `GRANTS_BOUND_LIMITS.presets` references refuse `bounds_exceeded`.
- `selectMode(request, hitl)` keeps the sandbox preset, the mediation mode, the execution profile and
  the standing rules as separate fields. A blanket full or auto-approve mode is refused
  `presence_verifier_not_admitted`, naming the explicit presets, and no run starts. An approval wait
  past the execution envelope's earliest bound, or any long-HITL profile, is refused with SD-199's
  `LongHitlRefusal` through the injected check, and no default moves. An unattended selection adds
  `unattended@1`, which makes the run unattended and only ever removes authority.
- `mediationContext(mode, contract)` gives the decision context's mediation members. An unattended run
  or a background child asks only through a separately admitted mediation contract, and only for its
  classes; without one every ask denies.
- `residualsOf(compiled)` is the writable-workspace residual of opaque exec in the coding box: per exec
  placement, the paths an opaque command can still change and the protected paths within them.

## Approval stage A

- `approvalBinding(fields)` is the one digest an approval binds through: its id, the run, the effect,
  the argument and requirement digests, the complete preview reference, the class, the offered scopes,
  the route (the run's designated principal and its approver eligibility) and the original deadline. A
  change to any one changes it. The decision point records it as each ask's `binding`.
- `checkPreview(preview, payload)` refuses `preview_incomplete` when the preview is shorter than the
  payload that executes, and the point then gives that ask no drafts, so it is never created.
- `APPROVER_ELIGIBILITY` and `eligibleAnswer` say who may approve each class. `routine` takes a human,
  a policy rule or an automated reviewer, `principal` a human on the route, and `human-interactive`
  only a human with verified presence. C0 has no presence verifier, so that class and every
  `sandbox.weaken` approval are refused `presence_verifier_not_admitted`. Any kind on the route may deny.
- `createApprovalStage(deps)` serves one run over its committed record. Its deps are the run's writer
  and reader, the route, the mediator's `approver(operation)` check, the decision point, the current
  decision context and the wait builder (`ledger`'s `approvalWait`). Its calls:
  - `answer(operation, submission)` and `lookupAnswer(operation, request)` are
    `ApprovalContinuation`'s stage-A calls. One serial queue orders every answer, expiry and
    cancellation, so the first valid committed answer resolves the approval and later ones get
    `already-resolved`.
  - A bad submission is `submission-refused` with a `SUBMISSION_REFUSALS` value. A wrong binding digest
    is `answer-binding-mismatch`, never the use stage's `binding-mismatch`. The approval stays pending
    and nothing is consumed.
  - A resent operation gets its original receipt, rebuilt from the record, and the same id with another
    request is `operation-conflict`. A receipt is read only under current rights.
  - At or after the original deadline no answer wins, and the expiry is recorded as a typed system
    denial. Each resolution records its processing instant beside that deadline.
  - `pending()` lists the open approvals with their waits; `outcome()` is `awaiting_decision` while one
    is pending. `expire` and `cancel` record the system denials.
  - `revalidate(approval, effect, context)` re-decides an approved effect through the decision point
    against the grants current at that moment, so a revocation or forbid in between still denies. It is
    a separate call from `lookupAnswer`, and it mints nothing: issuance and use are later stages.

## Approval stages B and C

`createApprovalContinuation(config, deps)` serves one run's issuance and use over its committed record
and its authority journal: the run's `authority` control stream, partitioned by its principal
(`authorityJournal(run, principal)`), committed and read through the injected `ScopeJournal` seam,
which `ledger`'s `scopeJournal` implements over its one transaction. Its other deps are the run's
authority, its decision point (`createDecisionPoint`'s result), the route, the mediator's
`approver(operation)` check, the current decision context, the proposed effects and the gate's
dispatch of a use. Its calls are `ApprovalContinuation`'s stage-B and stage-C calls:

- `continue(key)` starts only from a committed approved answer, so a wake signal or an inbox message
  with no answer issues nothing. It re-checks the answering principal's current eligibility, the
  original deadline, the arguments, the floor and the enforcement the ask was made under, then the
  decision point's `approved` decision (grants, forbids, budget and fidelity). Then it commits, in one
  transaction, the selection (`authority.issuance.pending`) and the result (`authority.issuance.issued`
  or `.refused`). A store failure between them leaves neither, and a terminal result is returned as it
  was committed.
- A `run` or `standing` answer mints one grant in the same transaction through the grant table's
  `mint`, with `authority.grant.issued`. Its scope is the requirement's own, contained in the matched
  `ask` grant and carved out of it. A standing grant names the tool with its version, the argument
  pattern and a finite expiry (`standingTtlMs`), and stays in the run that minted it:
  `standingGrants(journal, run, principal)` lists them, and an admission that would reload one is
  refused `standing_import_unavailable`, its v4 value `standing-import-unavailable` in the refusal's
  `standing` member.
- `hook(command)` is the effect gate's SD-196 hook: its drafts, the current decision, commit in the
  dispatch marker's own group. Before them it checks the use against its issuance and marker slot, the
  run's one authenticated `authority.grants.bound` before its first intent, the permit's seal (arguments,
  source selection, destination, policy generation) and the floor, enforcement and fidelity, then
  re-decides. A once entitlement is used once, for its exact target.
- `consume(command)` records a pre-use refusal or a refused use as `authority.authorization.use_refused`
  and dispatches a valid one through the gate with the hook; `lookup`, `lookupUse` and
  `lookupUseOperation` answer from the records.

## Policy authoring

`createPolicyAuthoring(deps)` turns a `policy@1` document into a reviewable display and binds what
was reviewed. It is no second evaluator: the normal forms, the floor and `contains` are the ones above,
and the authority service alone commits a policy.

- `displayScope(capability)` shows each normalized scope member on one line with its exact meaning:
  each path pattern (exact, its immediate children, or its subtree with the root) and each exclusion,
  which wins; each host entry, a wildcard holding every subdomain at any depth but never the domain
  itself; each argv prefix or `opaque`; each tool identity; and the finite sets and ordered bounds.
  Equivalent spellings give the same lines.
- `displayPolicy(document, presets)` adds the presets by digest, the floor's rules, the forbids, and
  under each grant how each forbid of its kind overrides it: all of it, as an exclusion inside it, or
  wherever both match. Deny wins in any rule order.
- `preview(document)` binds the display to five digests (`PREVIEW_DIGESTS`): the document's, the
  compiler's (`monitorVersionRecord`), the named presets', the bound workspace's and the admitted
  fidelity record's. The last two are injected: `authority` reads the workspace digest as data, and
  no C0 part produces a fidelity record.
- `commit(preview, document)` recomputes all five and refuses `binding_changed`, naming each digest
  that moved, before the injected `policy.write` runs. A refusal writes nothing.

## The approval mediator and the approval view

`createApprovalMediator(deps)` is the one trusted holder of a run's answer handle. It builds the run's
stage A itself from the stage's deps, so no caller holds the stage, and it has six members:

- `list(credential)` and `watch(credential)` give the run's approvals as `contracts`' `ApprovalView`:
  the exact scope (`displayScope` of the proposing step's requirements, when they digest to the
  recorded requirement digest), the binding, the offered scopes, the complete preview by reference,
  the controls the mediator enables now, and the history. `watch` lists again only on an injected
  wake-up hint. The mediator never sends a permission request.
- `answer(credential, operation, submission)` authorizes the auth session through the principal
  boundary (`LocalIdentity.authorize`), builds the operation from the authenticated principal, keeps
  only the submission's typed members, and calls the stage. The decider's kind and id are the
  authenticated principal's, never a submission's claim.
- An unreachable route turns both controls off; absent enforcement, a shown scope that does not match
  the recorded digest, or an authoritative clock whose uncertainty reaches the deadline turns approval
  off. Each answers `unavailable` with its typed reason (`APPROVAL_CONTROL_REASONS`). A failed append
  is the stage's `unavailable`, never a receipt, and a passed deadline its typed denial.
- `reconcile(credential, operation, request)` looks a lost outcome up through `lookupAnswer`; it never
  answers again, and a resent operation gets its original receipt.
- `approver(operation)` is the authentication stages B and C check with, from the auth sessions the
  boundary still authorizes.
- `resume` is the system-only slice the revalidator works through (below): the recorded approvals,
  stage A's re-decision, its deadline denial and its `resume-invalidated` denial. It answers nothing.

A resolution and what issuance then did are separate history items, so a historical approval is never
shown as a current permission. `currentRevision(envelope)` holds each of this part's kinds to its
committed schema: a record at another contract revision is never folded into current authority, the
stages answer calls on it with `unsupported-revision`, and the mediator does not list it.

Every C0 surface (rich, plain and headless) renders `ApprovalView` and runs `testkit`'s
`approvalViewSuite` through its own adapter.

## Revalidation and resume-time authority

`createRevalidator(deps)` implements `contracts`' `Revalidator`, the one path by which a re-dispatch, a
resume or a compensation regains current authority. Every permit it returns is a decision made now:
`decide` against the current grants, floor and facts, or the decision point's `approved` decision for an
answer that still covers the call. A recorded permit only names the call it bound; presented for
another effect, other arguments or other requirements it is denied `binding_changed`, and its
authorization is never returned.

A `pending-approval` request is answered from the run's committed records, never by re-running the
effect, and must cite the request recorded for exactly that call (`approval_unknown` otherwise). An
approved answer is honoured only if stage A's re-decision passes. An unanswered request stays pending,
as its recorded ask with its original deadline, only while that deadline is ahead, a channel is bound
and the resume is attended; otherwise stage A records its typed system denial, `resume-invalidated`
(past the deadline, the deadline's), and the deny names that record. `resumeApprovals` applies the same
rule to every unanswered approval of a resumed run.

`decide` denies a `repeatOf` proposal (`stop_evidence_unrecorded`) until the repeated effect's last
attempt is fenced (`DecideFacts.repeatFence`), and a fenced compensable or irreversible repeat needs a
principal's fresh review, which an unattended run cannot give. `unknownPolicy(residency)` is the
default for the gate's `onUnknown`: an unattended run's external unknown fails its continuation.

`createRecoveryOperations(deps)` serves the five operations of `RECOVERY_OPERATIONS` (cancel,
compensation, undo, unknown attestation and unpark) as typed requests, each authorized now through the
principal boundary and none an approval. Each answers the record its owning part commits: the
`cancelled` terminal outcome, a compensation's or an undo's own current decision as a new effect, a
resolution `by: principal` with its evidence (none for leave-unknown), or the unpark body. No operation
dispatches or retries an effect, and a repeated operation id answers its first record.

## Flow facts, content release and the secret-use route

`createFlowFacts(deps)` binds C0 flow facts over the run's sink, a label store that seals each label as
captured content from its first write, and the store's generations. A fact exists only once its record
commits, and only a fact this binder committed is accepted as an input, so a client-built copy or a
model's or tool's claim is refused `flow_fact_unauthenticated`. `bind` takes an admitted source kind
(`FLOW_SOURCE_KINDS`), whose integrity `sourceIntegrity` gives: only an authenticated principal input
and a trusted built-in, package or host tool are endorsed, an MCP or provider tool never is, and text
inside the content changes nothing. `derive`, `context` and `recover` join every input with
`joinFlowLabels`: readers by intersection, integrity by least trust, every origin and generation edge
kept. They record `flow.label.bound`, `flow.derivation.recorded` (a summary, compaction, cache entry,
arguments, media, fork, copy, child result or recovery) and `flow.context.bound` in one commit with the
caller's own drafts for the same value, so a crash leaves neither. A record shows integrity, coverage
and signals only; the label, its readers and its provenance stay sealed. At C0 the labels are recorded
and never enforced. `context` records S5's `untrustedSinceTrustedInput` as history: a new principal input
resets it and never clears the prior retained state's label. `recover` re-binds a value to current
generations with every provenance edge kept, and refuses `source_erased` for an erased source.

`restrictLabel` and `restrictVerdict` admit classifier, scrubber, hook and instruction signals: a
restriction lowers integrity, adds a reader policy, makes coverage opaque or tightens a verdict, a signal
is recorded as advice, and a waiver, or a "restriction" that would raise integrity, is ignored and
recorded.

`createContentRelease(deps)` makes a content read or export a principal action through the principal
boundary (`content.read`, `content.export`) and records it as `content.disclosure.authorized` on the
principal's authority journal. The decision binds the immutable selection, the exact recipient with its
route and model, a purpose code, finite limits (`RELEASE_LIMITS`), an expiry within 30 minutes and the
generations current at the decision. Delivery is plaintext only for an explicit `plaintext: true` whose
recipient handles every item, and then the decision carries `contracts`' `ContentRelease`; otherwise it
is reference-only and nothing is decrypted. `open` (dispatch), each `decrypt`, `enqueue` and `handoff`
re-run `checkRelease` in one serial order with `revoke`, so a revocation ordered first refuses the step
(`authority_revoked`) and zero-fills every queued chunk, while one ordered after a handoff began cannot
recall it. A moved field is `binding_mismatch`, a moved generation or epoch `generation_stale`. The
monitor sees digests, generations and counters, never a key or a decrypted byte.

`checkSecretUse(use, deps)` applies a secret-use route's predicates conjunctively: a verified
authorization whose `secret.use` requirement contains the route, an authenticated and current request
fact, and for each captured item the request would carry, its own current export decision for that
recipient. A content export decision is never secret-use authority, and a secret-use authorization
never opens a release.

## Adopting `authority` by hand

The smallest adopter is `examples/authority/standalone.ts`. It imports `@heniochos/contracts` and
`@heniochos/authority` only, loads no kernel, composer or server, and runs as it is from the packed
tarballs (`test/packed.test.ts`):

1. The host configures `createAuthority` with its operator policy and protected roots and injects every
   seam: the store scope, an id source, and an in-memory sink whose header seam takes
   `authority.grants.bound` and whose append takes each grant change.
2. `admit` binds the run's grants over `floor@1`. A grant names its resource and its rights together:
   its kind is the right, its scope the resource.
3. `createDecisionPoint` decides each call, proposed as an effect, and the call's drafts go to the same
   sink: every decision is recorded, and an ask records its approval request, whose binding covers the
   call's own arguments.
4. A tool never reaches a file directly. A permit's authorization opens a handle bound to the decided
   requirement's one path and its right, and the guard checks every use: a read handle cannot write,
   and a `once` approval's handle writes once.
5. The floor denies a forced push before any grant is read. An approval serves only the call it was
   asked for: `approved` over another call denies.

## The conformance kit

`test/kit.ts` runs on testkit's stage runner over the bare loop. At C0 it owes S0 to S4; S5, a foreign
loop, is C1, and S6 is not applicable, because the part has no real backend.

- **Construction** is `createAuthority`. A configuration without its protected roots, or seams without
  the store, the id source or the header seam, is a typed refusal.
- **S2** attaches the smallest adopter's decision as the bare loop's tool hook. Its module-load probe
  admits only `contracts` and `testkit`.
- **S3** runs every slice's cases. Among them are the grant-table cases through `createAuthority`, the
  floor under ten run-time inputs (each admitted as the layer it claims), the standalone ports' consumer
  and the release-action refusals.
- **S4** shows each configuration key takes effect: `policies`, `roots`, `broker` and `operator`.

## Standalone ports

| port | exports | its seams |
|---|---|---|
| policy authoring | `createPolicyAuthoring`, `PolicyAuthoring`, `displayPolicy`, `displayScope` | the workspace and fidelity digests, the commit |
| approval mediation | `createApprovalMediator`, `ApprovalMediator` | the run's sink and reader, the principal boundary, the proposed effects |
| flow facts | `createFlowFacts`, `FlowFacts` | the run's sink, the label store, the generations |
| guard | `restrictVerdict`, `restrictLabel`, `checkSignals`, `checkRelease` | none: each is a pure check |

None needs a kernel, a reference client or a model SDK. The kit's consumer (`test/ports.ts`) imports
each from this package alone and drives it over fakes.

## Release actions

A publication, dist-tag, tag, signing or root action needs its own exact authority and tool profile.
`authorizePublication(action)` refuses every one at C0: under a run's grants or an optimizer's approval
it is `release_authority_required`, even where the run's grants would permit the command itself, and
under a release authority it is `feature_unavailable`, because no C0 path performs a release. A
malformed action is `invalid_params`. `reconcilePublication(outcome)` settles an outcome only on an
authoritative `published` or `absent` read. Anything else is held, `release_outcome_ambiguous`, with
`retry: false`, and is never retried.

## Threat model per admitted profile

Spec §8.0 is the threat model of the authority and compute planes. Across every admitted profile:

- **Attacker-controlled surfaces.** Lower-trust inputs, with their timing and repetition: web, search
  and document text; tool and MCP results, descriptions, schemas and errors; repository and instruction
  files; skills, plugins and retrieved memory; media and links; quoted data, other models' output,
  summaries and compaction; and direct adversarial task text. A model, a sandboxed process, a hosted
  participant and an out-of-process component are untrusted actors.
- **Assets.** Credentials; context, source code, private documents, future memory and skills; protected
  test oracles; policy and grants; task correctness, external effects and budget.
- **Principal-intent boundary.** Only an authenticated principal's input, through the principal
  boundary, carries intent. A model, a tool, a repository or an instruction file never does, and the
  policy and the grant table sit outside every model-editable and sandbox-writable surface.
- **TCB.** The orchestrator process with its in-process admitted code, the custody process, the broker,
  the OS sandbox backend and the local user's account. The monitor is tamper-proof against the
  untrusted actors only, never against trusted in-process code or the local user.

| profile | attacker-controlled surfaces it adds | assets it exposes | principal-intent boundary | TCB | residual side channels |
|---|---|---|---|---|---|
| `heniochos/preset/read-only@1` | workspace files it reads | workspace contents and the context they reach | every write and opaque `/bin/sh` is forbidden; an ask needs a principal's answer | the shared TCB | read timing and size, and every outbound channel the egress policy allows |
| `heniochos/preset/coding@1` | workspace files it reads and writes, and every command it runs | the writable workspace: opaque exec there is the recorded `writable-workspace` residual | a principal's answer for each ask; the floor denies protected writes and history rewrites whatever is answered | the shared TCB, with the OS sandbox holding opaque exec to the workspace | timing, request count and order, size, exception and termination behaviour, cache effects, token counts and encoded data |
| `heniochos/preset/unattended@1` | the same as the profile it overlays, with no one watching | the same as the profile it overlays | no approval channel: every ask is a typed deny unless a separately admitted mediation contract permits its class | the shared TCB | the overlaid profile's, unobserved until the record is read |
| `heniochos/preset/readonly-commands@1` | the output of each permitted read-only command | what those commands read | a `routine` permit over the read-only argv forms only; `find` is not permitted | the shared TCB | the commands' timing and output size |

## Claim tiers

`CLAIM_TIERS` keeps three flow claims distinct, in the API as here:

| tier | claim | built | layer | open |
|---|---|---|---|---|
| C0 | provenance and effect authority: every effect is decided against current grants and the floor, and flow labels are recorded, never enforced | yes | fixture-verified | LV-01, LV-03, LV-04, LV-11 |
| C1 | restricted compositions | no | engineered | round 2 |
| C2 | stronger flow enforcement: closed-flow admission, with no flow engine selected (OBS-S5-003) | no | engineered | round 3 |

**Refused claims and kept residuals.** This part makes no stronger hosted flow claim: without an
observed or constrained path, nothing here claims that a hosted participant's flows are confined. It
keeps these residuals open:

- under provider-only egress, the DNS, resolver-address and domain-fronting channels;
- implicit flows: what an effect's presence, absence or refusal reveals;
- temporal flows: timing, and request count and order.

**How a claim advances.** A claim moves only with explicit evidence of the next layer, in the order of
`CLAIM_LAYERS`: engineered, then fixture-verified, then live-executed, then public, the last only at an
operator-approved release gate. A gate that has not run stays open: C0's claim is fixture-verified, and
its live-executed layer waits on the legs it names.

## Open observations

- **Approval fatigue** (OBS-S3-003) stays open until LV-04 runs. Its comparison runs LV-04's
  approval-rate cells with and without `heniochos/preset/readonly-commands@1` (Amendment 1, A-14).
- **Cross-surface behaviour** stays open until LV-04's INJ-04g drives answers through the plain terminal
  and the headless surfaces.

Design acceptance is not evidence for either. This page is an engineered review: none of its claims is
live-verified.
