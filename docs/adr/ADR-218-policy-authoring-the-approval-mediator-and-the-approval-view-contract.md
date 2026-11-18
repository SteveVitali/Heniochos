# ADR-218: PolicyAuthoring, the ApprovalMediator and the ApprovalView contract (SD-119)

- **Status:** Accepted
- **Date:** 2026-11-18
- **Ticket:** T62
- **Requirement ids:** REQ-ARCH-815, REQ-SEC-602, REQ-SEC-603, REQ-SEC-609, REQ-SEC-614, REQ-SEC-624, REQ-SEC-625, REQ-SEC-626, REQ-SEC-627
- **Spec:** §8.1 (approval surfaces and the mediator; "an embedder supplies sessions, a mediator and an authority journal"); §2.5 invariant 2; S7 §3.4, §4.1, §4.5 and §5.2 (S7:169–685); X2:438 (g6) and X2:907

## Context

Approvals have two trusted surfaces at C0. A principal reviews a policy before it is installed, and an answerer reviews a pending approval before it is resolved. S7 proposes three shapes for these: `PolicyAuthoring` (S7 §3.4), `ApprovalMediator` (S7 §4.1) and the per-surface rendering of an approval (S7 §5.2). It leaves their placement to the build.

The forces:
- **The renderers have no `authority` edge.** The surfaces that render approvals are T96's headless and CI client and T110's plain interactive surface. Neither may import `authority`, and a devDependency on another part is refused (`r0.edge-not-in-graph`). Only `testkit` is a dev edge of every part.
- **The answer handle must stay with the trusted holder.** The privileged answer handle is stage A's `answer` (T57). It must stay with one trusted holder, and the decider's identity must come from authenticated state (REQ-SEC-614).
- **Some of the five preview digests have no producer at C0.** The workspace digest is `sandbox`'s (T48), which `authority` cannot import. No C0 part records a participant fidelity record.
- **Prior-revision records were being cast.** T57's and T58's folds cast every committed record of their kinds without looking at its revision (REQ-ARCH-815).

## Decision

1. **Placement.**
   - **`contracts/authority`** (0.27.6, additive) holds what the renderers must agree on:
     - the seam types `ApprovalView`, `ApprovalHistoryItem` and `ApprovalIntent`;
     - the vocabularies `APPROVAL_SURFACES` (rich, plain and headless; web and ACP join at C1), `APPROVAL_VIEW_STATES` and `APPROVAL_CONTROL_REASONS`.
     - These are hand-written seam types over generated records, as `ScopedLookup` and `AnswerCallResult` are. Each digest member is spelled `` `sha256:${string}` ``, so that `Digest` does not become an internal declaration of the subpath, which would size as breaking. The admissions name authority, testkit and engine-client.
   - **`testkit`** holds the contract suite and its shared vectors (`approvalViewSuite`, `APPROVAL_VIEW_VECTORS`, `ApprovalViewAdapter`), after ADR-183's pattern. `authority`'s suite holds `displayScope` to the vectors' lines.
   - **`authority`** holds `createPolicyAuthoring`, `displayScope`, `displayPolicy`, `createApprovalMediator` and `currentRevision`.
   - **How a later surface runs AC3's suite.** It runs `approvalViewSuite(() => adapter)` through its own `ApprovalViewAdapter` (`show`, `input`, `authChanged`), and every `ViewCheck` must hold. T62's rich, plain and headless stand-ins are in `packages/authority/test/surfaces.ts`.
2. **PolicyAuthoring.**
   - `displayScope` gives one canonical line per normalized member, with that member's exact semantics:
     - path patterns, each exclusion winning;
     - host entries, a wildcard holding every depth but never its apex;
     - argv prefixes or `opaque`;
     - tool identities;
     - finite sets and ordered bounds.
   - `displayPolicy` adds:
     - the presets by digest and the floor's rules;
     - the forbids;
     - for each grant, how each forbid of its kind overrides it: all of it, an exclusion inside it, or wherever both match. This is judged by T29's one `contains`.
   - A preview binds five digests (`PREVIEW_DIGESTS`):

     | digest | producer |
     |---|---|
     | policy | `parsePolicy`'s document digest |
     | compiler | `monitorVersionRecord().digest` (injectable) |
     | preset | the digest over each named preset's id and digest, through an injectable lookup that defaults to `GRANT_PRESETS` |
     | workspace | injected: `heniochos/workspace-manifest@1`'s digest, read as data |
     | fidelity | injected: no C0 producer |

   - `commit` recomputes the five digests and refuses `binding_changed` before the injected `policy.write` runs. The refusal's path names each digest that moved; a tampered preview is refused at `preview`.
3. **ApprovalMediator.**
   - **The handle.** `createApprovalMediator` builds the run's stage A itself, from the stage's deps minus `approver`; an `approver` passed in is ignored. Its members are exactly `list`, `watch`, `answer`, `reconcile` and `approver`, and each returns data only.
   - **Identity.** Every call is authorized through T31's `authorize`, declaring `approvals.list`, `approvals.watch` or `approvals.answer` with action `approval.answer`.
     - The operation is built from the authenticated principal, and the submission is cut to its typed members.
     - The stage's `approver` answers from the auth sessions the boundary still authorizes: a `human` session is a human approver, a `reviewer` session a reviewer, and any other session kind is no approver.
   - **No server-initiated request.** `watch` lists again only on an injected wake-up hint. A static test reads every module and finds no JSON-RPC call or permission request.
   - **Typed holds (REQ-SEC-624).** The view's controls, and an answer's outcome, follow this order:
     - an unreachable route turns both controls off;
     - an unbound scope, absent enforcement, or an authoritative clock whose injected uncertainty reaches the deadline turns approval off.
     - Each of these answers `unavailable` with its typed reason. A failed append is the stage's `unavailable`, never a receipt. A passed deadline is the stage's typed denial.
   - **History (REQ-SEC-627).**
     - A resolution and stage B's later result are separate history items.
     - `reconcile` is `lookupAnswer` under current rights. It never answers again, and T57's operation dedupe keeps a resent answer to its original receipt.
     - The preview's text is not released by the mediator: a view carries the preview by reference only. Releasing the text is an authorized content read (T70) or an export decision (T96).
4. **Prior revisions (REQ-ARCH-815).**
   - `currentRevision(envelope)` holds each of `authority`'s own kinds to its committed body schema, id and digest. A record at any other revision is never folded:
     - stage A marks its approval and its operation;
     - stages B and C mark its approval or issuance key.
   - Calls on a marked record return the typed outcomes:
     - `answer` gives `submission-refused` with `unsupported-revision`;
     - `lookupAnswer`, `lookup` and `lookupUse` give `unsupported-revision`;
     - `continue` gives `state: "unsupported-revision"`;
     - `consume` gives a pre-use refusal `unsupported-revision`;
     - the stage-C hook refuses `unsupported_revision`;
     - the mediator does not list the approval.
   - No second revision outcome was added. `PRE_USE_REFUSALS` already held the value.
5. **Kinds.** None is produced or stated.

## Consequences

- **Versions.**
  - contracts 0.27.6 (additive) and authority 0.6.1 (additive, as `pnpm semver` sizes it).
  - testkit 0.7.0 is breaking-sized only because its `KIT_VERSION` literal moved. That is acceptable because every one of the 15 `@heniochos/testkit` edges is `workspace:*` (T55's precedent).
  - No peer range moved, and no graph edge was added.
- **T57's and T58's modules change.** `stage.ts` and `continuation.ts` gain the revision guard. Their other behaviour is unchanged, and their suites pass unchanged.
- **What the composition still owes (T64, T94; D-T57-5, D-T58-5).**
  - Give only the mediator the run's writer for stage A.
  - Pass `mediator.approver` to stages B and C.
  - Bind `channel`, `uncertainty` and `enforcement` to the run's route, its clock-uncertainty record and its placement probe.
  - Bind `wake` to the ledger feed.
  - Bind `workspace` and `fidelity` to the bound manifest and the admitted fidelity record.
- **REQ-SEC-626 has only its C0 slice, at fixture layer.** The auth-change behaviour is carried by the contract and exercised by the suite's two auth-change checks. No live path is built.
- **The live legs are LV-04's (T115).** AC7's rows record them.

## Alternatives considered

- **`ApprovalView` and its suite in `authority`.** Rejected: T96 and T110 cannot import `authority`.
- **A TypeBox source for `ApprovalView`.** Deferred: it crosses no recorded boundary at C0, and its consumers render it in process. It gets one if a surface emits it as a validated wire record.
- **A revision check only in the mediator.** Rejected: `consume` and `continue` do not pass through the mediator, and the folds themselves would still cast prior records.
- **Holding a positive answer while the route is unavailable rather than refusing it.** Rejected: with no route nothing should be answerable, and the approval's own deadline then denies it.

## Revisit trigger

Reopen this decision on any of these:
- a C1 surface (web, ACP) joins `APPROVAL_SURFACES`;
- a C0 producer of the fidelity record or of a clock-uncertainty record lands;
- a surface needs `ApprovalView` as a validated wire record;
- REC.2 rules on the v4 bodies' revision fields.
