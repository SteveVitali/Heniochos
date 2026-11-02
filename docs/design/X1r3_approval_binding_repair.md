# X1r3 — Approval origin, persistent use and caller-declared decision repair

**Stream:** X · **Kind:** review / convergence repair  
**Researched:** 2026-11-02  
**Author:** fresh GPT-6 Astra/xhigh worker `/root/x1r3_binding_repair`  
**Ledger rows covered:** X1r3  
**Allocated REQ range:** REQ-ARCH-500 … REQ-ARCH-599; none emitted  
**Pins:** Local frozen source bodies and exact read ranges/hashes in [source-read-index.json](X1r3_artifacts/source-read-index.json); no fresh external implementation claim.  
**Confidence overall:** medium — proposed engineered contract with finite local representation checks; independent acceptance and all runtime gates remain pending.

## Status and exact precedence

X1, X1r1 and X1r2 remain **unaccepted**. Their initial independent verdicts stay **4 PASS / 0 PARTIAL / 5 FAIL**, **4 PASS / 0 PARTIAL / 5 FAIL**, and **6 PASS / 0 PARTIAL / 3 FAIL**, respectively. All three complete failure reports were read. The controlling second-repair report identifies one consistency family, with original/current target equality and an absent standalone caller event as its two manifestations. This note does not revise any historical verdict.

[approval-contract.md](X1r3_artifacts/approval-contract.md) is the sole complete effective type body for this family's public methods/results, nine event bodies and transaction/producer rules. It replaces the effective v2 proposal with **`heniochos/approval-continuation@3`**, requiring **`approvals/continuation@3`**, under U4's `part/name@revision` grammar. [MR26r3](X1r3_artifacts/migration-overlay.md) is one appended migration after the preserved 36+29+1 history. Nine body overlays add **zero** event identities; the census remains550. All unrelated contracts remain under their previously qualified proposals and passing historical review scopes.

[ancestor-union.json](X1r3_artifacts/ancestor-union.json) records the295distinct ancestor paths:37original,110first-repair,148second-repair, including all WIP and three manifests. Copies of those manifests retain exact bytes. No ancestor builder or checker ran. Hash equality preserves errors as history too; it is not semantic acceptance.

Only the coordinator can independently accept X1r3, then qualified X1r2, qualified X1r1 and qualified X1, using the exact reviewed latest copies. The original proposals remain unmerged until that process. Q22/Q23, Linux inventory/workflow approval, execution, publication and implementation authorization do not follow.

## Part A — immutable issuance and independently current use

Responsibility is the public/persisted binding from an accepted answer through immutable issuance to current dispatch. It does not select a storage backend, execute a monitor, mint a real grant or implement target recovery. S3:886–906/940–1006 and S7:291–382 require exact once scope, run/standing grant containment, separate answer acceptance and current revalidation. R3:356–383/398–510/913–927 and K3:1365–1413 require the admitted same-attempt C1 continuation while preserving original bounds and effect history.

The selected alternative separates original issuance from each current target. Restricting all approval-backed persistent use to the original target and using ordinary grants later would be coherent, but would remove the named persistent continuation path. This repair keeps it and specifies **J1–J4** across the complete types:

- J1: winner, pending selection, original answer receipt, B result and B authorization/permit bind immutable **originTarget** and the same complete fixed selection. Once Selection.exact is that originTarget.
- J2: current command, current decision, current authorization, use receipt and dispatch marker bind the same independently current target/attempt/round.
- J3: once additionally requires current=origin, with the exact authorization consumed in the same C boundary as its receipt/permit/marker. An old consumed once stays spent.
- J4: persistent uses bind the same original qualified grant directly, current scope/requirements and fresh per-use authorization. Run cannot leave its run. Standing must match current principal, exact tool/version-or-digest and normalized pattern, finite expiry/current policy and independently admitted receiving run. Child derivation remains a separate source contract.

The complete pseudo-interface is in the canonical body; this note does not introduce a second type declaration. `consume(command)` takes the original issuance key and the independently current target. `lookup` and `continue` retain the immutable original result. Receipt recovery authorizes **current disclosure before revealing history**, compares the complete verified operation commitment before mutable execution guards, and never authorizes another send. A different operation alias cannot allocate another `(qualified effect,attempt,round)` slot or rewrite the first receipt. Changed arguments/request/intent for an existing binding conflict.

A later distinct effect has its own admitted intent and execution caps; it cannot extend its origin request. A C1 round retains the same effect/intent/attempt/original arguments and original deadline/retry/budget caps, plus exact prior-marker/input-required/input-receipt/new-request lineage and freshly derived requirements. The old B may describe round0 while a current persistent C describes round1. A new once for round1 requires a genuinely new valid approval/answer/key whose original target is round1. Domain input is never permission.

Standing use in a different live admitted run does not reopen the original terminal subject. Current admission, session, grant expiry/revocation, floor/forbid, custody/disclosure, placement/fidelity, budget, writer/fence and terminality all guard C. B's old authorization/generations remain historical and cannot stand in for those checks. Unknown external outcome remains held/reconciled under the original effect-class rules; lookup, deadline or marker proves neither external success nor observed stop.

```mermaid
stateDiagram-v2
 [*] --> Pending
 Pending --> Pending: stale submission refused
 Pending --> Denied: actual human deny or system resolution
 Pending --> PendingIssuance: A accepted answer receipt
 PendingIssuance --> OriginIssued: B immutable original binding
 PendingIssuance --> IssuanceRefused: actual current refusal
 OriginIssued --> CurrentUse: J1 history plus J2/J3 or J4 current checks
 CurrentUse --> UseRefused: current guards fail
 CurrentUse --> Marker: C permit receipt and marker
 Marker --> Unknown: external outcome uncertain
 Unknown --> Held: missing target proof
 Marker --> AwaitingInput: admitted input_required
 AwaitingInput --> CurrentUse: new round and current authority
```

The last transition never replenishes a once entitlement. Producers are the trusted mediator/issuer for A/B and current effect gate for C. Consumers are effects, authorized clients, audit projections and separately admitted recovery. A standalone embedder injects authenticated sessions, journal/marker/custody ports and its own loop without kernel/server/viewer/model. Unsupported atomic guards, missing evidence or unadmitted profiles refuse; bounded recovery preserves the same identity and original deadlines.

Resources retain S7's finite pending/preview/message/rate bounds, original deadlines and protected reconciliation/tombstone capacity. No latency, storage or crypto performance claim is added. **Engineered:** complete representation and finite record witnesses here. **Fixture-verified:** X4's actual generated-schema/journal/current-guard/target oracles remain required. **Live-executed:** separately admitted backend/restart/reconciliation work. **Public:** released exact seam plus independent adopter. C0 round1 basic durable approval; C1 round2 external mediation/reviewer/once-egress only after existing gates. T1/T2/T6/T7 supports; T10 weakens through additional explicit durable coordination; all other theses retain previous scope.

## Part B — an honest caller-declared decision event

R3:461–478 expressly permits a hand-rolled loop to adopt ledger/effects and record `{verdict:'permit',by:'_acme.policy'}` as `authority.decision.recorded` without adopting authority. The v2 dispatch union admitted that case, but its sole decision body still demanded monitor, grant-set, authenticated decider and generation facts. Inventing those fields would turn a compatibility fix into a false enforcement claim.

The sole canonical body now has closed **EnforcedDecisionBody** and **CallerDecisionBody** branches. Caller provenance contains the real caller label, actual bound local input port, encrypted original input, exact target and recorded time; permit and deny are distinct outcomes. It has no grantSet, monitor, authenticated decider/generations, approval key, authorization or consumption. The event's effects-caller producer and owning run stream are explicit. CG-1 records its intent/decision; a deny settles without a marker; ordinary-caller CG-2 references the actual permit. Conditional CG-1/CG-2 folding retains R3's class/preparation rules.

The **host-admitted gate profile** fixes effects-only or mediated mode. No caller tag, origin spelling or `enforcedAuthority` flag selects or downgrades that mode. Mediated consumers require the exact enforced current-permit branch and reject a structurally valid caller permit. B issuance permits, denies and wrong phases also cannot satisfy C. Standalone effects retain their lease, cancellation, preparation, deadline and class-recovery behavior but claim neither authority enforcement nor platform budgets.

An effects-only loop supplies its ordinary decision and encrypted input through its actual host port. The gate fills immutable target/provenance and persists the caller branch; it does not initialize a fictitious authority service. A separately mediated loop injects DecisionPoint and records actual current facts. The canonical standalone example and complete record graphs cover both. Alternatives rejected are a fake monitor/grant-set, an implicit producer exception, and upgrading a caller record because the event name is unchanged.

```mermaid
stateDiagram-v2
 [*] --> AdmittedGate
 AdmittedGate --> CallerInput: effects-only profile
 AdmittedGate --> AuthorityDecision: mediated profile
 CallerInput --> CallerRecord: exact actual provenance and target
 CallerRecord --> CallerMarker: permit plus effects guards
 CallerRecord --> SettledDenied: deny
 CallerRecord --> RefusedByMediator: used as enforced permit
 AuthorityDecision --> EnforcedMarker: exact current permit and guards
 AuthorityDecision --> Refused: deny missing facts or stale generation
```

The event envelope proves its writer/stream/group identity, not enforcement by its name. Current principal/custody/disclosure rules remain separate from immutable causal origin. All nine exact overlays name the one body; no duplicate event identity or competing schema is added. Source producers/consumers and field absence are tested as finite design constraints, not real authentication.

MR26r3 keeps old bytes and loss visible. Prior-schema approval-family records remain inspectable through the existing source-version-aware authorized history reader; they **cannot inhabit v3 Issued/AnswerReceipt/use results**. No runtime projection adapter is specified. V3 lookups return explicit unsupported-revision, continue has its matching state, and consume has its bounded pre-use refusal. A genuinely new v3 approval is a new transaction, never migrated authority. Ordinary current-grant decisions are separately admitted native records, not a downgrade fallback. Missing caller provenance and fake/unknown authority fields cannot be promoted to proof. Unsupported readers refuse before action.

Resources and evidence layers are the same bounded ledger fields, current-host profile and original retention limits. C0 standalone semantics remain C0 round1; public wire/mediated extensions retain their existing tiers. T1/T7 supports standalone part boundaries; T2 supports honest enforcement disclosure; T6 supports durable provenance; T10 weakens through explicit union/compatibility cost. No public adoption has executed.

<a id="affected-rows"></a>
## Exact affected rows and preserved evidence

[affected-clauses.md](X1r3_artifacts/affected-clauses.md) and its JSON contain only six inherited finding clauses (FND-S3-006, FND-R3-020, FND-U4-006, FND-U4-016, FND-S7-005, FND-S7-014), OBS-S7-004, QG-06/QG-16 and XR-06/XR-10. Each preserves its complete previous row, names the precise new qualification and points to the freshly read source bodies. Compound clauses outside that qualification retain the prior audit; they are not falsely re-audited here. The dispatch routing files contain no additional rows.

The separate coordinator-only copies contain345parent findings,78parent observations,5first-repair findings and3second-repair findings. [changed-row-index.json](X1r3_artifacts/changed-row-index.json) lists every changed/unchanged ID and per-file hashes. Changes preserve complete previous rationale/evidence/landing prefixes and all immutable fields/statuses. Unchanged rows remain exactly equal. All three second-repair own findings append qualified-review history distinguishing its passed source audit from the repaired schema failure. Ordinary proposals below contain only X1r3 rows.

The passing341/78/47 source audit, its38material deltas and32rulings remain frozen. The earlier independent review's bounded semantic sample and material-delta reads are historical support only; this unit does not claim to have repeated them. The550event identities,1554source-qualified values,32ARCH200–231requirements,314responsibility rows,199public identities/37cases/284mappings and ten theses remain unchanged. Only FND-A3-001's identifier convention and OBS-A3-001's finite responsibility crosswalk remain eligible closures; they are distinct and neither is a new closure. The340other inherited findings,4original own,5first-repair own,3second-repair own and77observations remain active.

Unchanged passing contracts include verification/release kinds/results, artifact/service subjects, signed provenance-absence waiver versus release-age floor exception, pure evaluator/current wrapper, separate publication/tag/root/revocation actions; qualified identity/current authority, positiveSeq/head0, complete request commitments, mediation/detector origins, distinct generations/presence; five effect classes/awaiting_input/compensation-only absenceSafe/observed stop/separate recovery; accounting attribution/nonoverlap/unknown-not-zero; Q48 first-write custody and copy/restore holds; browser navigate/observe/extract/act and gated selector seam; canary current authority/K≥2; localC1/remoteC2; qualified OSI obligations and promotion C1/C2/C3 split. This is preservation of bounded prior qualifications, not fresh proof of those mechanisms.

For context edits specifically, the fresh U6r2:193–233 and K2:1124–1151 reads retain C0 replace/refresh and C1 rewind/omit. Only rewind mandates the complete settled-suffix effects-still-applied receipt and later-principal-input removal. Omit selects complete closed items without splitting call/result pairs and preserves fact-derived state. Neither restores the workspace or resets handles, budgets, authority or unresolved effects.

## Findings

<a id="f1"></a>
### F1 — Persistent current use must not mutate original issuance

**Claim:** Separating immutable originTarget from current per-use target with J1–J4 makes the persistent C1 and later-effect branches coherent while once stays exactly bound and consumed.  
**Status:** VERIFIED as a documented source inconsistency and engineered derivation; proposed repair awaiting independent review.  
**Evidence class:** derivation.  
**Evidence:** S3:886–906/940–1006; S7:291–382; R3:356–383/398–510/913–927; K3:1365–1413; canonical contract and MR26r3.  
**Retrieved:** actual read windows in source-read-index.json and WIP progress.  
**Counter-evidence:** A restrictive original-target-only approval path was possible; the chosen alternative instead retains the named persistent continuation. Finite examples do not prove backend atomicity, scope normalization or current guard enforcement.  
**Implication for the spec:** Generate one exact origin/current contract and execute original current-authority/continuation gates before admission.  
**Outline delta:** CORRECTS OL-054's proposed harness/runtime join without adding scope.

<a id="f2"></a>
### F2 — Caller provenance needs its own unenforced canonical decision branch

**Claim:** A standalone effects-only decision can be represented honestly only with actual caller provenance and explicit absence of enforced authority, while mediated consumers reject it.  
**Status:** VERIFIED as a documented representation gap and engineered derivation; no runtime claim.  
**Evidence class:** derivation.  
**Evidence:** R3:461–478; S3:940–991; U4:303–315/343–351; L6:153–216/334–411; canonical decision/event/public-result rules and MR26r3.  
**Retrieved:** actual windows in source-read-index.json.  
**Counter-evidence:** An event name or a permit verdict alone cannot establish authority; authentic caller evidence still does not prove a monitor ran. Old missing provenance remains incomplete.  
**Implication for the spec:** Keep closed variants, host-admitted mode, exact producer/stream rules and explicit unsupported old-reader outcomes across public and persisted types.  
**Outline delta:** CORRECTS OL-004/OL-054 standalone adoption and enforcement disclosure.

<a id="f3"></a>
### F3 — Preservation, finite witnesses and independent acceptance are different evidence

**Claim:** The295ancestor files and immutable row histories remain frozen while only exact affected clauses and nine body overlays are qualified; complete finite witness graphs are engineered local evidence only.  
**Status:** VERIFIED for recorded local comparisons; independent acceptance pending.  
**Evidence class:** local-measurement; derivation.  
**Evidence:** ancestor-union.json, changed-row-index.json, witness-check-report.json, validation-report.json and the preserved three failure reports; exact check commands in WIP.  
**Retrieved:** actual UTC stamps in those reports.  
**Counter-evidence:** Hashes preserve historical errors and finite graph checks cannot establish generated schemas, concurrency, target semantics or public adoption. The worker-side peer is design critique, not acceptance.  
**Implication for the spec:** Keep all original gates and qualified acceptance order; no closed observation follows.  
**Outline delta:** CONFIRMS OL-004/OL-054 within prior evidence limits.

## Question coverage

| Brief question / acceptance | Answered in | Status |
|---|---|---|
| Immutable issuance versus once/run/standing current use, later requests and C1 | Part A; canonical J1–J4; complete witnesses | answered as engineered contract |
| Standalone caller event and mediated exclusion | Part B; canonical closed branches/producers/streams; cross-variant negatives | answered as engineered contract |
| Exact public/event/migration/semantic overlays preserving source audits | Status; Parts A/B; affected rows; nine overlays; MR26r3 | answered |
| All295ancestor paths and three failed tallies retained | ancestor-union and final preservation validation | answered mechanically; no acceptance inferred |
| Complete finite record witnesses and fresh peer critique | record-witnesses, checker report and WIP peer report/target hashes | answered within stated engineered scope |
| Exact345/78/5/3latest copies, immutable prefixes and closures | changed-row-index; coordinator-only mirrors | answered; coordinator merge pending |
| Hygiene, manifests and independent nine-group review | validation-report and final manifest | worker checks supplied; independent review remains coordinator work |

## What I did not examine

- No fresh broad source-audit rerun, all314semantic classifications or all32ruling-source checks. **Disposition:** preserve prior passing work as historical bounded support; only listed changed clauses freshly read.
- No external repository/package/provider/standard refresh. **Disposition:** named X5 duties retain their original scope; no new external fact asserted.
- No generated product schemas, real cryptography, authentication, backend transaction, crash, target or public-adopter execution. **Disposition:** X3 integration and X4 original independent evidence remain open; all37inherited crash/negative expectations stay unexecuted. The new finite graph suite is separate.
- No installation, paid leg, model/provider call, Docker/system change, publication, Linux workflow or ratification. **Disposition:** separate operator/coordinator gates remain; STOP-PAID holds.

## Open questions

No new operator question is needed. Existing X2 scenarios, X3 atomic journal/schema/admission choices, X4 independent execution/target/public gates, named X5 refresh, O1 synthesis, O4 final lint and O5/operator ratification remain unfinished. The coordinator's independent nine-group acceptance determines whether this repair may qualify its three ancestors. Worker critique and local checks confer no acceptance.

## Spec requirements emitted

None. REQ-ARCH-500–599 is unused; all32original requirements ARCH200–231 remain exact.

## Proposed register entries

Only repair-owned ordinary proposals follow. Coordinator-only ancestor latest copies are separate and must never be merged as ordinary X1r3 entries. No new observation obligation is emitted because existing gates already cover the missing execution evidence.

<!-- X1r3 ordinary proposals -->

**sources.csv**

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-X1r3-001,docs/design/S3_authority_capabilities.md,X1r3 local source body: S3_authority_capabilities.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:ff5526f62581b6038b6cbd545736da2f0ab10b334f17fe2d7915f2b54aa04fb3,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-002,docs/design/S7_approvals_policy.md,X1r3 local source body: S7_approvals_policy.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:520546a697a0754f98cf3a37ed7b6324a3132a2fd7e6f0fb41fe59b7260244be,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-003,docs/design/R3_effect_transaction_model.md,X1r3 local source body: R3_effect_transaction_model.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:723fd43d51e41bebd6bf3f69721340b77a23721ecc8a2a2ad93431974cdb432c,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-004,docs/design/K3_tools_aci.md,X1r3 local source body: K3_tools_aci.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:cd358c65992f08f20fadf6314cc0c946e3dc80dc13eadd5e76c8e033f46073c2,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-005,docs/design/U4_server_api.md,X1r3 local source body: U4_server_api.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:b49e01dbcfb6701bf412f03ec412d4d1c58eaf9a66499472f223095a4c6b3263,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-006,docs/design/L6_identity_auth.md,X1r3 local source body: L6_identity_auth.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:a49352398f9702142af3a5fd9250b873fabd8f7046701a0b3c0131f35b1f58a6,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-007,docs/design/H2_being_hosted.md,X1r3 local source body: H2_being_hosted.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:53ca63703d514c34f39d55c63abbe8255e1a02d918a599e3460ec71a062b00f3,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-008,docs/design/U3_web_app.md,X1r3 local source body: U3_web_app.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:ce06d430a964af1a50fece01605539bf1fac85cd16ca5c2b137c14d39f21834c,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-009,docs/design/L7_test_strategy_ci.md,X1r3 local source body: L7_test_strategy_ci.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:97ab87e388321a324d336659bdb37415615d6be3f42d6035eaf2b10b6c0d572f,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-010,docs/design/R5_scheduling_triggers.md,X1r3 local source body: R5_scheduling_triggers.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:f41706ea17b06528dbc4aee9b12cb8c06af46ce0079f164e04a169dfa13be95c,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-011,docs/design/K2_context_compaction.md,X1r3 local source body: K2_context_compaction.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:c4560412622a2062832835b395f87e0647c920188f6a69ee70386acd63221195,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-012,docs/design/U6r2_public_case_coverage.md,X1r3 local source body: U6r2_public_case_coverage.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:08c2529af5c03edcd515aa6de441b08fd8d2ab2a62dc82c5b9ba41524c9e298f,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-013,docs/design/X1_ontology_convergence.md,X1r3 local source body: X1_ontology_convergence.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:87ee0313f681b37236d4f780e2362690fce32945889f2d9edb74e68570f32da9,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-014,docs/design/X1r1_convergence_repair.md,X1r3 local source body: X1r1_convergence_repair.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:d61727ea01564115c6fcdc54bb24a009634f07f3edf36882be979bffe9f71c88,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-015,docs/design/X1r2_schema_source_consistency.md,X1r3 local source body: X1r2_schema_source_consistency.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:36e6af1ab88772ce062efca48691bf8a1fad4f41fcc080355e3272415b122729,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-016,docs/design/X1r2_artifacts/approval-contract.md,X1r3 local source body: approval-contract.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:83d0610455d15e8e4723ae1b11c1530c4db4d4680f9898f0ba14d1aeb78ff075,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-017,docs/design/X1r2_artifacts/migration-overlay.md,X1r3 local source body: migration-overlay.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:99fc4d4546bd286afaca5e9691e0d8de16c6031afcdf663da1ecd9db8f5737e5,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-018,docs/design/X1r2_artifacts/approval-event-overlays.json,X1r3 local source body: approval-event-overlays.json,Heniochos planning program,2026-11-02T07:34:36Z,sha256:d469912cace7e7516b94b200ec76e3592d43015b82d0b0d0587863ce8cc1e947,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-019,docs/design/X1r2_artifacts/overlay-index.json,X1r3 local source body: overlay-index.json,Heniochos planning program,2026-11-02T07:34:36Z,sha256:afdb8a04a0c44f9949813fa4a859d1fffaedf71c8e2eff16c3d8115e2f7dd22d,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-020,docs/planning/reviews/2026-11-02_X1_acceptance_convergence_failure.md,X1r3 local source body: 2026-11-02_X1_acceptance_convergence_failure.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:9a879b91316dc464924594d41c42df3361c74f94850b081d09c585d31eadaf24,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-021,docs/planning/reviews/2026-11-02_X1r1_acceptance_consistency_failure.md,X1r3 local source body: 2026-11-02_X1r1_acceptance_consistency_failure.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:ff1c7274998ba41fbaa23465d8ee9fe46974c4c7f7e874b93093b4e22ce1ea4f,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-022,docs/planning/reviews/2026-11-02_X1r2_acceptance_contract_failure.md,X1r3 local source body: 2026-11-02_X1r2_acceptance_contract_failure.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:fafd4deb41f1b0c8d04b45433152ac50bcdeb51e646f100330b83faef2807953,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-023,docs/1_meta_plan.md,X1r3 local source body: 1_meta_plan.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:c227653629e89715a7f6c7cc15bf0159ccc1b26c5bad301b25789c32de6a0056,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-024,docs/planning/DECISIONS.md,X1r3 local source body: DECISIONS.md,Heniochos planning program,2026-11-02T07:34:36Z,sha256:d109d6d0707f097397fb181ddb61d8f869e00ed90a39a8663022876d517134b5,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-025,docs/design/X1r2_artifacts/findings-resolution.json,X1r3 local source body: findings-resolution.json,Heniochos planning program,2026-11-02T07:34:36Z,sha256:da0c01c49acd23000a37aba5e68e2751e74c07d0fb42c525db494d09dfc84cd5,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-026,docs/design/X1r2_artifacts/observations-resolution.json,X1r3 local source body: observations-resolution.json,Heniochos planning program,2026-11-02T07:34:36Z,sha256:9f5b2f0c2c499fdf1c4416dca2eb334fe87a90d82a0fcd87696e8f30312dae36,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-027,docs/design/X1r2_artifacts/question-resolutions.json,X1r3 local source body: question-resolutions.json,Heniochos planning program,2026-11-02T07:34:36Z,sha256:2757524443c6159fdbeca070cabc09bb7d3630344cbd75d47b6acba6d16a7531,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-028,docs/design/X1r2_artifacts/regression-overlay.json,X1r3 local source body: regression-overlay.json,Heniochos planning program,2026-11-02T07:34:36Z,sha256:5a6352fb0ade414b94927cc263ff3f0ebb94cd08936b10aca022976adc81d8bf,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-029,docs/design/X1r2_artifacts/post-parent-findings.json,X1r3 local source body: post-parent-findings.json,Heniochos planning program,2026-11-02T07:34:36Z,sha256:7ea50d276e505ab946ad58eec4664c4d206215dcbb708858b98574e784384999,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
SRC-X1r3-030,docs/design/X1r2_artifacts/post-first-repair-findings.json,X1r3 local source body: post-first-repair-findings.json,Heniochos planning program,2026-11-02T07:34:36Z,sha256:7f7fb7e877a8a0422385680982ef866a4875379aa02240f427ddbea9ee5a209a,derivation,Exact actual ranges/selectors and read window in source-read-index.json; unchanged historical external and runtime claims not reverified.
```

**findings.csv**

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-X1r3-001,X1r3,major,Persistent approval use requires immutable issuance-origin bindings and independently current exact target authority,open,F1; J1–J4 are engineered source derivation only; independent acceptance and actual runtime evidence pending,X3 schema journal and current-use integration; X4 original independent current-authority continuation and target evidence; O1 synthesis,docs/design/X1r3_approval_binding_repair.md#f1; docs/design/X1r3_artifacts/approval-contract.md; docs/design/X1r3_artifacts/migration-overlay.md; docs/design/X1r3_artifacts/witness-check-report.json
FND-X1r3-002,X1r3,major,Standalone caller decisions require an honest unenforced event variant that mediated consumers cannot use as authority,open,F2; exact caller provenance producer stream and configured-mode boundary are engineered; no authentication/runtime claim,X3 exact public event schema and mode integration; X4 cross-variant old-reader and independent adoption evidence; O1 synthesis,docs/design/X1r3_approval_binding_repair.md#f2; docs/design/X1r3_artifacts/approval-contract.md; docs/design/X1r3_artifacts/migration-overlay.md; docs/design/X1r3_artifacts/witness-check-report.json
FND-X1r3-003,X1r3,note,Frozen history exact qualifications and finite representation witnesses remain distinct from independent acceptance and runtime completeness,open,F3; all historical verdicts and bounded prior audit support remain; no new closure or ratification,X2 retained scenario duties; X3 architecture binding; X4 original fixtures live and public evidence; X5 named refresh; O1 synthesis; O4 normative-language lint; O5 operator ratification,docs/design/X1r3_approval_binding_repair.md#f3; docs/design/X1r3_artifacts/approval-contract.md; docs/design/X1r3_artifacts/migration-overlay.md; docs/design/X1r3_artifacts/witness-check-report.json
```

**resource-log.csv**

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
X1r3,paid_model_calls,0,calls,actual,No runtime provider/model calls executed; STOP-PAID retained,2026-11-02T07:45:45Z
X1r3,paid_experiment_usd,0,USD,actual,Source/design repair only; no installs Docker providers or paid execution,2026-11-02T07:45:45Z
X1r3,inference_usd,,USD,not-measured,Native worker 01a19b1c-d702-7cc3-b34d-254fe763b343 Astra/xhigh; one distinct context counted once; billing unavailable,2026-11-02T07:45:45Z
X1r3,inference_usd,,USD,not-measured,Native bounded read-only peer 01a19b2d-4acc-7e81-b076-ab235579e83a /root/x1r3_binding_repair/consistency_peer Astra/xhigh; one distinct context including follow-up counted once; billing unavailable; coordinator acceptance reviewer separate,2026-11-02T07:45:45Z
X1r3,elapsed_minutes,30.03,minutes,actual,Worker elapsed from first-read heartbeat to proposal-generation stamp; overlaps read-only peer,2026-11-02T07:45:45Z
```
