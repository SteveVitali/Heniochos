# X1r4 — Retained-source witness conformance

**Stream:** X · **Kind:** convergence repair  
**Researched:** 2026-11-02  
**Author:** native GPT-6 Astra/xhigh `/root/x1r4_witness_conformance`  
**Ledger rows covered:** X1r4  
**Allocated REQ range:** REQ-ARCH-600 … REQ-ARCH-699; none emitted  
**Pins:** actual local source hashes/ranges in [source-read-index.json](X1r4_artifacts/source-read-index.json); no external refresh  
**Confidence overall:** medium — engineered source/body convergence and bounded local measurements; actual schema, authentication, atomic storage and independent acceptance remain separate.

## Status and exact precedence

This proposed repair supplies source-shaped finite records and a narrowly authorized v4 standing-holder clarification. All four predecessor returns remain unaccepted and their proposals unmerged. Their original verdicts remain X1 **4/0/5**, X1r1 **4/0/5**, X1r2 **6/0/3**, X1r3 **7/0/2**. The last report passed groups1/2/4/6/7/8/9 and failed3/5 for retained-source witness completeness. Those are historical review results, not superseded by a local checker.

The sole complete effective proposed body is [approval-contract.md](X1r4_artifacts/approval-contract.md), schema `heniochos/approval-continuation@4`, negotiated feature `approvals/continuation@4`. [Canonical provenance](X1r4_artifacts/canonical-provenance.json) binds its deterministic flattening from the exact frozen v3 body plus the [standing-import amendment](X1r4_artifacts/standing-import-amendment.md). The amendment supplies delta/rationale; it is not a competing complete body. [Precedence](X1r4_artifacts/precedence.json) binds exact hashes. Ten existing event-body overlays and two explicit qualified refusal-value overlays refer to that one body. MR26r4 appends after the unchanged36+29+MR26r2+MR26r3 chain. All other retained source bodies remain in force.

The original intent/requested record repair needed no schema change. The later source-derived holder ambiguity did: the [coordinator scope amendment](../planning/work/X1r4/coordinator-scope-amendment.md) authorizes the smallest explicit distinction between immutable standing provenance and the actual receiving-run held grant. All349ancestor paths, including WIP and all four manifests, remain frozen; no ancestor builder or checker ran. Final preservation and all own checks are separately recorded. Nothing here grants runtime, workflow, merge, publication or ratification authority.

## Findings

<a id="f1"></a>
### F1 — Complete retained source fields require explicit body and reference ownership

**Claim:** Finite positive approval graphs can represent the retained source bodies only after correcting the full source fields/domains and expanding known declared leaf constructors under explicit qualification context.  
**Status:** VERIFIED for the bounded engineered derivation/local measurements; no production-schema or runtime claim.  
**Evidence class:** derivation; local-measurement  
**Evidence:** R3 `docs/design/R3_effect_transaction_model.md:398–421,482–510,600–615`; S3 `docs/design/S3_authority_capabilities.md:514–548,594–603,680–688`; K3 `docs/design/K3_tools_aci.md:846–895`; X1 `docs/design/X1_ontology_convergence.md:24–94,128–149`; R2 `docs/design/R2_ledger_design.md:369–400`; [inventory](X1r4_artifacts/source-record-inventory.md), [expanded-source checks](X1r4_artifacts/expanded-source-check-report.json), [witness checks](X1r4_artifacts/witness-check-report.json).  
**Retrieved:** 2026-11-02T08:13:11Z–2026-11-02T09:01:33Z; exact per-source selectors and hashes are in the read index.  
**Counter-evidence:** The predecessor checker accepted missing `tool.surfaceName`, substituted approval-request fields, invalid recovery delivery and malformed declared leaves. Bounded ad-hoc checking can repeat that error. Concrete owner schemas are therefore read and checked separately; opaque owner-named types, full journal envelopes and actual authentication remain explicitly limited.  
**Implication for the spec:** Retain source field identities/domains, keep qualified logical references separate from bare source fields, and require actual generated-schema/codec and runtime evidence at X3/X4.  
**Outline delta:** CORRECTS OL-054 finite witness completeness; no new runtime responsibility or source-owned event identity.

The42-entry [inventory](X1r4_artifacts/source-record-inventory.json) covers every instantiated event/support record kind, public receipt/command type and source grant/leaf boundary. Each entry names the effective owner/hash, actual source ranges, required/conditional fields, domains and joins. The finite graphs instantiate12ledger event identities, two declared public receipt bodies and two explicitly synthetic supporting record kinds. Presence-consumed and issuance-refused remain canonical but uninstantiated. `sourceAtoms`, `pendingBindings`, `recordContexts`, `current` and call results are explicit synthetic fixture data, never additional ledger identities or evidence of authentication.

The repairs include:

- Every intended tool has exact `id/version/surfaceName`; admitted implementation identity stays a separate tool fact. Recovery delivery uses R3's `recompute|at-least-once|at-most-once`; the source key is a `sha256:` string.
- Every requested body has exactly `approvalId/effect/approvalClass/deadline/previewRef/requirementDigest/argsDigest/offeredScopes`, joined to the actual ask and immutable pending binding. `effect` remains a run-local ordinal under explicit scope. An embedded target or ask envelope cannot replace those source fields. The linked S7 pending fixture also commits policy/fidelity, class/route, complete preview/digest and offered id-to-scope patterns before visibility; the accepted winner joins those exact original values.
- Grants include actual `holder` and source provenance `approvalId`; source issuer/origin/mode/conditional-use/expiry domains remain intact. Denied K3 outcomes contain the actual decision reference. Input-required retains exact `attempt/round/requestRef`; fixture effect/lineage bookkeeping is outside that source body.
- Declared X1 `OperationRef`, `StoreScope`, `RunRef`, run `EventRef`, control `RecordRef`, `ScopedId`, `SchemaRef`, `Digest`, `ContentDigest`, `ContentRef`, `RequestCommitment` and `RequestBinding` have complete expansion. X1:175–177 defines the seven-field GenerationTuple base; the approval profile explicitly adds its independent source generation, and all eight dimensions are checked. An operation is `{scope,principal,id}`, with its request separately bound. RequestBinding targets a discriminated StreamRef and commits the complete bounded request body.

[Expanded witnesses](X1r4_artifacts/expanded-witnesses.json) and the [constructor table](X1r4_artifacts/fixture-constructor-expansion.json) expose every concrete leaf expansion. [Source-body projections](X1r4_artifacts/source-body-projections.json) contain80positive retained-source projections: source bare grant/approval ids resolve only under the immutable qualification context, while the canonical outer graph retains qualified references. Argument-derived grant scopes expand to actual ContentRef metadata with explicit synthetic structured Scope content, as S3's event convention permits. This is a reversible fixture projection, not a newly invented product encoding. The graph envelope is a fixture locator/group/writer/producer wrapper; it does not claim a dense authenticated RecordEnvelope or actual event-chain hashes.

Genuinely undeclared owner-named types, such as `EligibilityDecision`, `Policy`, `Fidelity`, `CommittedDomainInputReceipt` and `EnforcementProbe`, retain clearly identified symbolic fixtures. Known declared leaves nested inside them still expand. The public synthetic MAC key is test data; fixture hashing establishes only deterministic commitments/equality, never cryptographic custody or authenticated current authority. No hidden source schema is inferred from fixture spelling.

<a id="f2"></a>
### F2 — Standing reimport needs a distinct receiving-run holder and current dual guard

**Claim:** A source-conforming standing import must preserve original issuance/policy provenance while representing a distinct actual receiving-run grant, its durable admission relation and independently current guards.  
**Status:** VERIFIED as engineered source derivation under the coordinator's bounded amendment; execution remains unverified.  
**Evidence class:** derivation  
**Evidence:** S3 `docs/design/S3_authority_capabilities.md:207–222,594–603,684,876–906,1063–1079,1477–1488`; S7 `docs/design/S7_approvals_policy.md:350–380`; L6 `docs/design/L6_identity_auth.md:153–219,334–411`; the [complete v4 body](X1r4_artifacts/approval-contract.md) and [MR26r4](X1r4_artifacts/migration-overlay.md).  
**Retrieved:** 2026-11-02T08:13:11Z–2026-11-02T09:01:33Z.  
**Counter-evidence:** V3's universal same-qualified-grant J4 rule did not explicitly distinguish immutable original holder evidence from S3's actual receiving holder. Reading `holder` as issuer run would silently relax S3:601/1074. No source establishes that interpretation; it is withdrawn. Rebinding one qualified immutable id to two bodies, or inventing transferable finite-use counters, would also violate the retained contract.  
**Implication for the spec:** V4 adds an explicit bounded import mapping and fails closed when its evidence or current guards are unavailable; original-run terminality is distinct from policy persistence.  
**Outline delta:** EXTENDS OL-054 only for the holder/admission distinction; the standing branch retains C1 and its original evidence gates.

The exact shape is in the one canonical body: `StandingApprovalUse` joins `ApprovalUse`; its closed `grantBinding` is either `origin-held` or `receiving-run`. `QualifiedSourceGrant` explicitly qualifies S3's bare id/provenance fields and captured-scope event convention; it does not rename the underlying SourceGrant schema. `StandingImportBinding` preserves original key/result/grant, receiving run, distinct imported grant, principal/tool/pattern/scope, original expiry, admission time, authenticated policy and immutable admission grant-set revision. The exact mapping appears in the v4 `authority.grants.bound` header before the receiving run's first intent/C. This event is existing; no new event identity is minted.

Original B, J1 and its qualified grant remain immutable. Run use and origin-held standing use select that actual original holder. Receiving-run standing use selects a new `issuer:user`, `origin:user-policy`, `holder:r2` grant with a different qualified id. The current decision selects that held grant; it cannot select the old holder's grant by label. Original and held policy bounds both apply: current principal/tool/pattern/requirements, original selection/ceiling, current floor/forbid, finite expiry, session/custody/disclosure, fidelity, budget, writer and receiving-run terminality. No scope/expiry widening, once renewal, origin-run resurrection or historical rewrite is allowed.

`StandingCurrentGuard` is required on every standing approval-use permit decision. It serializes original-policy status/expiry/revocation generation and actual held-grant status/expiry/current grant-set revision with the C commit group/generations. Historical admission revision is not current authorization. The finite r2 case deliberately uses admission revision1 and current revision2. Either revocation or expiry refuses a new C. Finite source `uses` cannot be transferred by this profile and therefore refuses import; repeated imports cannot renew it. Supporting a shared transferable counter would require separately specified and tested serialization, outside this repair.

The two new v4 reason refinements are `standing-import-invalid` and `standing-import-unavailable`; inherited reason domains remain owned by their sources. They add two qualified values to the historical1554 for1556effective. The550event identities remain unchanged, with ten explicit body overlays. V4 public results consistently use Revision4. Prior approval versions remain source-aware history only; no projection casts them to native v4 success. `consume` can return its declared pre-use unsupported refusal, authorized `issuance-not-visible` refusal, or unavailable result; bare `not-visible` remains a ScopedLookup outcome.

## State, producers, failure and standalone use

```mermaid
stateDiagram-v2
 [*] --> OriginalB: A winner and B issuance
 OriginalB --> SameRunC: original held grant and current guards
 OriginalB --> ReceivingAdmission: persisted finite standing policy
 ReceivingAdmission --> ReceivingC: distinct held grant and durable mapping
 ReceivingAdmission --> Refused: missing mapping or finite source uses
 ReceivingC --> Marker: current origin and held guards serialize with C
 ReceivingC --> Refused: either revoke or expiry or current guard failure
 Marker --> HistoricalReceipt: lookup does not authorize another send
```

Authority produces the receiving header/mapping and current enforced decision. The effect gate consumes that decision and commits C with receipt/marker; identity/custody services supply actual current facts. Read models expose schema and authority discriminators. The old origin run can be terminal without a new append there; a receiving live run must be independently admitted. Header admission is not a new approval answer or B issuance. Missing admission does not manufacture a successful receipt. Original v3 A/B/C, J2 current-target equality, J3 exact once consumption, caller/enforced separation, C1 lineage, canonical `(effect,attempt,round)` slot, aliases and authorized history-before-mutable-check lookup remain mandatory.

A hand-written effects-only loop still binds its actual caller port and records the closed caller-declared body without authority-service fields. A mediated loop injects its trusted current DecisionPoint and journal. Same-run approval use needs no import service. Cross-run standing use additionally requires user-policy admission and exact durable mapping; clients still supply only `consume`'s key/use/target/operation/request, never a trusted import body. Unsupported import is a visible refusal. Standalone adoption, current authentication and real released consumers remain X3/X4 duties.

## Finite evidence and preserved qualification chain

<a id="f3"></a>
### F3 — Finite consistency and frozen qualification history do not close execution gates

**Claim:** The repaired finite records and append-only qualification copies preserve predecessor history and unfinished duties without converting design checks into runtime evidence.  
**Status:** VERIFIED for bounded local preservation/count/equality measurements; independent acceptance remains pending.  
**Evidence class:** derivation; local-measurement  
**Evidence:** All four copied frozen manifests, [ancestor union](X1r4_artifacts/ancestor-union.json), [changed-row index](X1r4_artifacts/changed-row-index.json), [coverage map](X1r4_artifacts/coverage-map.json), and final own validation/preservation reports.  
**Retrieved:** 2026-11-02T08:13:11Z–2026-11-02T09:01:33Z.  
**Counter-evidence:** Hashes and exact row copies preserve errors too. The prior four failed reviews show that finite mechanical consistency is insufficient for acceptance; the independent source peer and coordinator review remain separate.  
**Implication for the spec:** Preserve every historical failed verdict and open evidence gate; merge only after coordinator qualified acceptance, without runtime/public/ratification inference.  
**Outline delta:** CONFIRMS OL-004 qualification and evidence boundaries; no new completion claim.

The [coverage map](X1r4_artifacts/coverage-map.md) enumerates47cases:17positive body/interaction graphs and30deliberately invalid derivatives. [Negative derivations](X1r4_artifacts/negative-derivations.json) bind every complete valid baseline and every changed path; actual multi-constraint failures are disclosed. The [change map](X1r4_artifacts/witness-change-map.json) binds every change from the40predecessor cases and the seven added import negatives. The retained unknown-once example denotes synthetic pre-reconciliation uncertainty/history lookup, not an illegal settled-unknown observe outcome or evidence of an actual send.

Own dependency-free checks run only in X1r4 WIP. They check source required fields/domains, complete expanded requests, copied immutable B, reference/phase/group/chronology joins, current target/authority, caller/mode separation, canonical slots, alias lookup and bounded import guards. The independent expanded-source check recomputes public fixture commitments and source projections. Neither checker claims exhaustive generated-schema validation. Consumed presence, B refusal, all source-grant consumption, caller-deny, once-egress and broad failure-matrix branches remain prose/future evidence. All37historical crash expectations remain unexecuted. No actual backend/provider/target/cryptographic or public-adopter run occurred.

One fresh explicitly read-only native GPT-6 Astra/xhigh peer `/root/x1r4_witness_conformance/source_conformance_peer` independently reads actual retained source bodies and all47graphs, concrete expansions and80source projections. Its exact launch/follow-up prompts, runtime verification, target hashes and verbatim final verdict are preserved under `docs/planning/work/X1r4/`. The peer identified captured-content, previsibility pending-binding, current-snapshot chronology, writer-expiry and known GenerationTuple classification defects; those bounded corrections are included in this candidate. The final hash-bound report is authoritative for the peer's stated coverage and limits. Peer critique is not coordinator acceptance.

The coordinator-only latest copies preserve345parent findings,78observations,5first-repair findings,3second-repair findings and3third-repair findings. Exactly17rows append actual holder/version/source-coverage qualification:8parent findings,1observation,3first-repair,2second-repair and all3third-repair findings;417rows remain exactly equal to immediate predecessors. Immutable fields/statuses and all rationale/evidence/landing prefixes remain intact. [Changed-row index](X1r4_artifacts/changed-row-index.json) and CSV/JSON mirrors expose every row. The separate11[affected-clause overlays](X1r4_artifacts/affected-clauses.json) preserve complete predecessor rows, including QG-06/QG-16/XR-06/XR-10 history; unchanged compound clauses are not re-audited.

The historical341/78/47audit,38material corrections,32REQ-ARCH200–231/rulings,314responsibility rows,199public identities/37cases/284mappings and ten thesis qualifications remain preserved. The historical1554qualified values and migration chain remain intact with the explicit new overlays counted above. Only the existing FND-A3-001 identifier convention and OBS-A3-001 responsibility-plane crosswalk remain eligible bounded historical closures. All other inherited findings and77observations retain their active statuses/duties. No new closure is proposed. Verification/release/current-authority/accounting/custody/observed-stop/context-edit/browser/canary/promotion/fleet qualifications remain. Rewind alone retains its complete settled-suffix/later-input-removal duty; omit retains its separate complete-selection/fact-state rules.

## Resources, acceptance layers and thesis effects

No paid/provider execution occurred. Worker native inference and the one fresh peer context are each unmeasured, never zero. The resource log separately records paid execution0 and elapsed wall time. Import metadata is bounded by admitted per-run grants, original finite expiry and retained S7 pending/message/preview/rate limits; no latency/storage/crypto performance was measured. Unsupported finite-use transfer refuses instead of adding an unmeasured shared counter implementation.

Engineered evidence is this complete proposed body, source argument and finite representation checks. X3 must bind actual schemas/codecs/header/current-policy services and consumers; X4 must independently verify actual generated schemas, atomic journal boundaries, concurrent revoke/import, expiry, old readers, restart/crash/target behavior and independent public adoption. Live/public and O5 ratification remain open. C0 round1 basic approval/effects-only/same-run guarantees are preserved; standing and other C1 round2 features retain their original gates. No tier advancement follows. T1/T2/T6/T7 are supported by explicit identities/current guards/history; T10 is weakened by the necessary admission/policy serialization cost. T3/T4/T5/T8/T9 retain their prior scope without a new claim.

## Question coverage

| # | Unit question | Answered in | Status |
|---|---|---|---|
| 1 | Retained owner bodies and complete field/reference repair | F1,42-entry inventory, expansion/source projections | answered at engineered finite-body layer |
| 2 | Complete positives and derived negatives preserving passing core | coverage/change maps, both bounded check reports | answered for stated47cases; runtime matrix explicitly deferred |
| 3 | Immutable provenance versus actual receiving holder | F2, complete v4 body, MR26r4, r2/negative graphs | answered as explicit source-derived design |
| 4 | Frozen histories, qualifications, evidence limits and downstream gates | precedence, manifests, latest copies/index, acceptance layers | answered; coordinator acceptance pending |

## What I did not examine

- No external sources, dependency versions or repository implementations were refreshed; unchanged prior source audits remain historical. X5 retains named refresh duties.
- No actual schemas/codecs, journal/backend/concurrency/restart/provider/effect target, authentication/key custody or public adopter were executed. X3 integration and X4 original fixture/live/public gates remain.
- Full dense journal RecordEnvelope chains and all narrative matrix branches are outside the finite body claim; coverage-map.json names each uninstantiated branch. No inferred evidence closes them.
- No unchanged compound qualification clause was re-audited. All previous X2/X3/X4/X5/O1/O4/O5 co-owner duties remain, including verification/release and the distinct context-edit duties.

## Open questions

1. X3 must choose and bind actual schemas/codecs, authenticated policy/admission stores and the guarded current-use transaction; this note supplies the bounded contract, not an implementation choice already tested.
2. X4 must supply independent full schema, header/import/current-authority, concurrency/crash/target and public-consumer evidence. Finite-use standing import remains refused unless a future separately specified shared allowance is proven.
3. Coordinator independently reviews this frozen return before qualified acceptance in order X1r4, X1r3, X1r2, X1r1, X1. O1 synthesis/O4 normative lint/O5 ratification remain. Q22/Q23 and the separate unanswered Linux inventory/workflow approval remain pending; no new operator question is needed for this bounded repair.

## Spec requirements emitted

None. REQ-ARCH-600–699 remains unused; existing scope/holder/current-authority/receipt duties suffice. The v4 shapes and migration are explicit proposed design amendments, not new runtime evidence.

## Proposed register entries

Only X1r4-owned ordinary sources/findings/resources follow. The434ancestor latest-copy rows are coordinator-only qualifications and never ordinary proposals. New observation obligations:0; original gates retain their exact evidence duties.

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-X1r4-001,docs/design/R3_effect_transaction_model.md,X1r4 actual local source: R3_effect_transaction_model,Heniochos planning program,2026-11-02T08:26:08Z,sha256:723fd43d51e41bebd6bf3f69721340b77a23721ecc8a2a2ad93431974cdb432c,derivation,Actual bounded source ranges/read windows in source-read-index.json; no fresh external/runtime verification. Source schemas and symbolic fixture encoding are explicitly distinguished.
SRC-X1r4-002,docs/design/S3_authority_capabilities.md,X1r4 actual local source: S3_authority_capabilities,Heniochos planning program,2026-11-02T08:51:27Z,sha256:ff5526f62581b6038b6cbd545736da2f0ab10b334f17fe2d7915f2b54aa04fb3,derivation,Actual bounded source ranges/read windows in source-read-index.json; no fresh external/runtime verification. Source schemas and symbolic fixture encoding are explicitly distinguished.
SRC-X1r4-003,docs/design/S7_approvals_policy.md,X1r4 actual local source: S7_approvals_policy,Heniochos planning program,2026-11-02T08:26:08Z,sha256:520546a697a0754f98cf3a37ed7b6324a3132a2fd7e6f0fb41fe59b7260244be,derivation,Actual bounded source ranges/read windows in source-read-index.json; no fresh external/runtime verification. Source schemas and symbolic fixture encoding are explicitly distinguished.
SRC-X1r4-004,docs/design/L6_identity_auth.md,X1r4 actual local source: L6_identity_auth,Heniochos planning program,2026-11-02T08:26:08Z,sha256:a49352398f9702142af3a5fd9250b873fabd8f7046701a0b3c0131f35b1f58a6,derivation,Actual bounded source ranges/read windows in source-read-index.json; no fresh external/runtime verification. Source schemas and symbolic fixture encoding are explicitly distinguished.
SRC-X1r4-005,docs/design/K3_tools_aci.md,X1r4 actual local source: K3_tools_aci,Heniochos planning program,2026-11-02T08:26:08Z,sha256:cd358c65992f08f20fadf6314cc0c946e3dc80dc13eadd5e76c8e033f46073c2,derivation,Actual bounded source ranges/read windows in source-read-index.json; no fresh external/runtime verification. Source schemas and symbolic fixture encoding are explicitly distinguished.
SRC-X1r4-006,docs/design/U4_server_api.md,X1r4 actual local source: U4_server_api,Heniochos planning program,2026-11-02T08:26:08Z,sha256:b49e01dbcfb6701bf412f03ec412d4d1c58eaf9a66499472f223095a4c6b3263,derivation,Actual bounded source ranges/read windows in source-read-index.json; no fresh external/runtime verification. Source schemas and symbolic fixture encoding are explicitly distinguished.
SRC-X1r4-007,docs/design/X1_ontology_convergence.md,X1r4 actual local source: X1_ontology_convergence,Heniochos planning program,2026-11-02T08:51:27Z,sha256:87ee0313f681b37236d4f780e2362690fce32945889f2d9edb74e68570f32da9,derivation,Actual bounded source ranges/read windows in source-read-index.json; no fresh external/runtime verification. Source schemas and symbolic fixture encoding are explicitly distinguished.
SRC-X1r4-008,docs/design/R2_ledger_design.md,X1r4 actual local source: R2_ledger_design,Heniochos planning program,2026-11-02T08:26:08Z,sha256:89c293b1547d9ed85ee735eecc7507bea7bf9552cdfa3c466c853d8cadc2200e,derivation,Actual bounded source ranges/read windows in source-read-index.json; no fresh external/runtime verification. Source schemas and symbolic fixture encoding are explicitly distinguished.
SRC-X1r4-009,docs/design/X1r3_artifacts/approval-contract.md,X1r4 actual local source: approval-contract,Heniochos planning program,2026-11-02T08:26:08Z,sha256:bd8af3422fc8ed60430a1385ed1accfb4c2d6adac5075fc49b38b06ae2818284,derivation,Actual bounded source ranges/read windows in source-read-index.json; no fresh external/runtime verification. Source schemas and symbolic fixture encoding are explicitly distinguished.
SRC-X1r4-010,docs/planning/reviews/2026-11-02_X1r3_acceptance_witness_failure.md,X1r4 actual local source: 2026-11-02_X1r3_acceptance_witness_failure,Heniochos planning program,2026-11-02T08:26:08Z,sha256:603f2a93b2b590516b25eee2d05536c027337fec1355fdcccbac2dd686c6d8bb,derivation,Actual bounded source ranges/read windows in source-read-index.json; no fresh external/runtime verification. Source schemas and symbolic fixture encoding are explicitly distinguished.
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-X1r4-001,X1r4,major,Complete finite approval source bodies require actual owner fields domains and explicit concrete reference expansion,open,F1; source inventory and independent bounded field/commitment/join checks; no generated-schema/runtime claim,X3 source schema codec and journal integration; X4 independent full schema and runtime source-body evidence; O1 synthesis,docs/design/X1r4_witness_source_conformance.md#f1; docs/design/X1r4_artifacts/approval-contract.md; docs/design/X1r4_artifacts/coverage-map.json; docs/design/X1r4_artifacts/changed-row-index.json
FND-X1r4-002,X1r4,major,Standing reimport requires immutable policy provenance distinct receiving-run held grant and serialized current dual revocation expiry guards,open,F2; v4 source-derived holder clarification authorized by coordinator; finite-use import refuses; no authority widening or actual execution claim,X3 exact v4 policy admission holder and current-use integration; X4 independent import revocation expiry concurrency crash and public evidence; O1 synthesis,docs/design/X1r4_witness_source_conformance.md#f2; docs/design/X1r4_artifacts/approval-contract.md; docs/design/X1r4_artifacts/coverage-map.json; docs/design/X1r4_artifacts/changed-row-index.json
FND-X1r4-003,X1r4,major,Frozen histories precise qualifications and finite witness coverage remain separate from independent acceptance and runtime completeness,open,All four initial failed verdicts and349ancestor paths retained; seventeenappend qualifications and417exact rows; peer critique is not acceptance,X2 retained scenario duties; X3 architecture binding; X4 original fixture live and public gates; X5 named refresh; O1 synthesis; O4 normative lint; O5 ratification,docs/design/X1r4_witness_source_conformance.md#f3; docs/design/X1r4_artifacts/approval-contract.md; docs/design/X1r4_artifacts/coverage-map.json; docs/design/X1r4_artifacts/changed-row-index.json
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
X1r4,paid_model_calls,0,calls,actual,No runtime provider/model calls executed; STOP-PAID retained,2026-11-02T09:02:01Z
X1r4,paid_experiment_usd,0,USD,actual,Source/design repair only; no installs Docker providers or paid execution,2026-11-02T09:02:01Z
X1r4,inference_usd,,USD,not-measured,Native worker 01a19b51-7e20-74b2-acf2-58d16da9ea63 /root/x1r4_witness_conformance Astra/xhigh; one distinct context counted once; billing unavailable,2026-11-02T09:02:01Z
X1r4,inference_usd,,USD,not-measured,Native read-only peer 01a19b6d-e14c-71e3-bf9c-25604e4ac02c /root/x1r4_witness_conformance/source_conformance_peer Astra/xhigh; one distinct context including follow-up counted once; billing unavailable; coordinator reviewer separate,2026-11-02T09:02:01Z
X1r4,elapsed_minutes,48.83,minutes,actual,Worker elapsed first-read heartbeat to proposal-generation stamp; overlaps read-only peer,2026-11-02T09:02:01Z
```
