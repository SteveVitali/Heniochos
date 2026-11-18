# X1r2 — Approval schema and semantic source consistency

**Stream:** X · **Kind:** review / convergence repair  
**Researched:** 2026-11-02  
**Author:** GPT-6 Astra/xhigh, fresh X1r2 worker  
**Ledger rows covered:** X1r2  
**Allocated REQ range:** REQ-ARCH-400 … REQ-ARCH-499; none emitted  
**Pins:** Frozen local source contracts; exact hashes, actual read ranges and UTC stamps in `X1r2_artifacts/source-read-index.json` and `docs/planning/work/X1r2/source-read-log.jsonl`. No fresh external implementation claim.  
**Confidence overall:** medium — engineered specification repair; independent acceptance and all implementation evidence remain pending.

## 1. Status, precedence and acceptance order

Both frozen returns are **unaccepted**. Their independent initial verdicts each remain **4 PASS / 0 PARTIAL / 5 FAIL**. The complete reports at `docs/planning/reviews/2026-11-02_X1_acceptance_convergence_failure.md` and `docs/planning/reviews/2026-11-02_X1r1_acceptance_consistency_failure.md` were read; neither report nor any ancestor byte is amended. The frozen manifests cover 37 original-parent files and 110 first-repair files, including WIP:147 distinct paths, with no duplicated shared path disguised as additional evidence. The preservation report checks their bytes and hashes, not their truth.

`X1r2_artifacts/overlay-index.json` defines narrow precedence. [approval-contract.md](X1r2_artifacts/approval-contract.md) is the **sole effective type body** for the nine changed event bodies, approval public results and A/B/C transitions, under schema `heniochos/approval-continuation@2`, negotiated feature `approvals/continuation@2`. The feature follows U4:303–316's `part/name@revision` grammar. Event CSV/JSON rows refer to that body; they do not define a competing payload. [migration-overlay.md](X1r2_artifacts/migration-overlay.md) adds MR26r2, expressly qualifying historical MR26 without replacing its bytes. Unchanged first-repair contracts remain effective proposals, subject to independent qualified acceptance.

[README.md](X1r2_artifacts/README.md) gives the complete artifact map; [validation-report.json](X1r2_artifacts/validation-report.json) records final local checks.

For findings, questions and observations, each current JSON/CSV record carries the **exact full first-repair row** as `original_row`, its canonical hash, actual source ranges, effective contribution, narrow requirement argument, audit correction and active duties. Historical incorrect claims remain only as attributed history. `semantic-resolutions.md` is the human mirror. For all 32 rulings, `regression-overlay` preserves the exact original and first-repair argument and supplies one current argument. No wildcard rewrite, silent migration or omitted ancestor qualification is authorized.

Independent order is **accept X1r2 → qualify and accept X1r1 → qualify and accept X1**, using the exact reviewed coordinator-only copies. `post-first-repair-findings` contains all five first-repair ordinary proposals; `post-parent-findings` contains 345 original-parent proposals; `post-parent-observations` contains 78. Each retains immutable fields/status and complete previous rationale/evidence/landing prefixes before its X1r2 qualification. None is an ordinary proposal here. Only the coordinator executes merges; this worker supplies no acceptance verdict.

## 2. Part A — one approval type, event and transaction contract

Responsibility is the public and persisted contract joining a valid winning answer to a later issuance and current effect use. It does not implement a database, cryptographic scheme, presence verifier, broker or runtime. The trusted authority journal owns A (winner, operation receipt, actual presence consumption and pending issuance) and B (immutable issuance or refusal). The effect driver owns C (current decision, actual authorization/use receipt and dispatch marker). Logical stream separation cannot weaken atomicity: a backend must expose the required authoritative atomic journal boundary or an independently proved equivalent conditional-append/serialization construction. Projections alone cannot authorize.

S7:291–317's committed answer before later issuance is selected. S3:876–1006 supplies exact binding, current revalidation, once versus run/standing, and atomic persistent grant/ask carving. Its earlier all-in-one resolution group is allowed only as a physical optimization preserving all logical identities/outcomes. A callback without a durable pending obligation and a grant followed by eventual carve are rejected: either loses recoverability or creates excess authority. Once issues the actual exact single-use authorization with no persistent grant or carve. Run/standing requires the exact unique grant, immutable matched ask revision and atomically committed except revision. B remains issued history after later C refusal.

The explicit scope invariant is `normalized exact requirement ⊆ fixed selected scope ⊆ original admitted offered/matched-ask ceiling`; independently, `fixed selected scope ⊆ actual current matched ask at the revision atomically carved`. A revision conflict can re-evaluate the fixed selection under the same issuance key, but cannot enlarge it. Missing capability, revision or atomic primitive refuses; temporary storage failure leaves pending rather than inventing a final receipt.

The complete TypeScript-flavoured unions in the canonical artifact discriminate successful once/run/standing issuance and use, ordinary mediated versus caller-declared dispatch, human deny versus system resolution, and pre-use refusal versus committed C refusal. Successful references select exact permit phase and scope. Decision facts retain actual `grantIds`, rule IDs, monitor, grant-set revision and applicable consumed-grant identities; nonapproval grant ancestry remains root or derived. A once entitlement is never a fabricated grant. Early failures carry only identities genuinely available at that stage. `UseCommand` binds authenticated operation and full verified request to issuance/use/target; receipt recovery applies current disclosure before returning exact history and precedes mutable issuance/use checks.

A standalone embedder supplies public authenticated session, journal, current-authority, effect-marker and custody ports, with no kernel/server/viewer/model dependency. An effects-only adopter retains R3:398–508's caller-declared decision and explicitly lacks mediated-authority enforcement. Public clients submit, look up and request bounded continuation work; they never receive a privileged issuer port. The nine event overlays state exact producer, authoritative stream, commit group and transition. Existing event identities are retained.

```mermaid
stateDiagram-v2
 [*] --> Pending
 Pending --> Pending: stale or invalid submission refused
 Pending --> Denied: valid A deny or system resolution
 Pending --> IssuancePending: A winner receipt presence pending
 IssuancePending --> OnceIssued: B exact once authorization
 IssuancePending --> GrantIssued: B run or standing grant plus atomic carve
 IssuancePending --> IssuanceRefused: B immutable refusal
 OnceIssued --> UseRefused: C current guard fails
 GrantIssued --> UseRefused: C current guard fails
 OnceIssued --> Marker: C decision receipt consumption marker
 GrantIssued --> Marker: C fresh authorization decision receipt marker
 Marker --> Unknown: send or lost acknowledgement
 Unknown --> Reconciled: admitted current recovery proof
 Unknown --> Held: missing authoritative result
```

R3:492's one-marker-per-effect/attempt wording conflicts with its same-attempt `awaiting_input` continuation at369/918 and K3:1367–1369. The versioned reconciliation uses one canonical `(qualified effect, attempt, round)` slot, independent of operation ID **and issuance key**. C0 stays round0. C1 positive rounds require exact prior marker, committed input-required, input receipt, continuation request and original finite bounds. New command aliases cannot duplicate a slot. The prior once remains spent: another round needs independently current ordinary/persistent authority or a new valid approval for that exact continuation. Domain input grants no authority. Missing lineage/schema evidence leaves continuation unsupported. Task polling is not another initial dispatch. The migration and finite fixtures use this same rule; old ambiguous records remain incomplete history.

S7:350–382's once-egress gate remains: the refused socket stays closed; a new exact origin-bound retry requires its actual one-use authorization and atomic C consumption/marker before forwarding. Lost/unknown use never replenishes it. Until the typed retry relation, broker port and independent fixtures are admitted, once is not offered and no implicit reusable run grant substitutes. This qualifies S4's old generic mint/recompile path; persistent run/standing may use that path under its exact carve.

Failures are exhaustively enumerated in the canonical matrix: successful and negative scope variants; ordinary dispatch; valid deny versus stale/malformed answers; expiry/revoke/cancel/terminal before and between A/B/C; crash before/after every group; lost acknowledgements; conflicting revisions; unsupported primitives; unknown committed dispatch; authorized receipt lookup before mutable checks. A migration cannot mint a winner, receipt, grant, authorization, consumption or absence proof. `legacy-incomplete` remains readable but cannot authorize resumed dispatch. Subject terminality remains immutable; separately admitted recovery uses its own current authority.

Resources are S7's bounded pending/preview/rate counts and original absolute deadlines, plus protected journal/reconciliation capacity; no indefinite retry or tombstone deletion while relevant use is unknown. **Engineered:** the unions, groups, migration and finite representation assertions supplied here. **Fixture-verified:** future generated schemas with independent journal/target oracles, not this Python assertion sheet. **Live-executed:** separately authorized real backend restart/reconciliation. **Public:** exact released seam plus independent adopter. C0 round 1 basic approval; C1 round 2 external mediation/reviewer/once-egress only after original gates. Theses T1/T2/T6/T7 gain design support; T10 is weakened by explicit journal/custody complexity, not disproved by a timing result.

## 3. Part B — exact semantic source joins and preserved duties

Responsibility is the bounded source-resolution dataset:341 findings,78 observations and47 question groups, plus32 regression arguments. This part supplies no execution authority or new product mechanism. The worker read the original correction anchors, all original ruling source ranges and every additional helper range relied on; `source-read-index` consolidates actual read-log coverage and hashes. The two read-only helpers are separate verified Astra/xhigh contexts; their reports are locators, and the worker's reread is required before adoption. Original source bodies, provenance qualifications and entire compound contributions matter; a matching topic word or unique citation does not establish support.

Alternatives rejected are a generic per-row completion phrase, a link to a nearby requirement, and copying every unchanged registry body. They obscure the actual defect or create competing authority. The selected overlays retain exact history and replace only the effective contribution/argument that was wrong. `material-deltas.json` isolates every contract-clause or owner-duty change from source-anchor and provenance changes; `semantic-audit-summary.json` gives final counts. `out-of-scope` means no direct parent REQ join, **not** omitted contribution, closed finding or erased owner.

```ts
interface AuditedResolution {
 original_row: Immutable<ExactFirstRepairRow>;
 original_row_sha256: Digest;
 source_records: {path: string; ranges: [number,number][]; sha256: Digest}[];
 audit_disposition: 'supported'|'corrected'|'out-of-scope';
 effectiveContribution: string; // concrete field name follows record kind
 requirement_arguments: NarrowSourceArgument[];
 remaining_owner: string; resolution_anchor: string;
 evidence_boundary: 'source derivation only';
}
// Review artifact only. There is no runtime loader or generated public API here.
```

An independent reviewer can consume these inert CSV/JSON views without Heniochos. Producers are accepted source contracts, exact inherited proposals and this worker's source audit; consumers are X2 scenario design, X3 architecture, X4 execution, explicitly named X5 refresh, O1 synthesis and O5/operator ratification. Missing source support fails the contribution rather than closing it through vocabulary. A corrected record is a new overlay revision, never an edit to the original claim. Actual evidence/readout/blocks/status and every unfinished co-owner remain active in the exact preserved history and explicit effective duties. No new work is assigned to accepted source units.

```mermaid
stateDiagram-v2
 [*] --> FrozenHistory
 FrozenHistory --> Located: exact row and source identity
 Located --> Read: actual worker source body
 Read --> Supported: all asserted clauses supported
 Read --> Corrected: explicit source clause or duty repair
 Read --> OutsideJoin: no direct parent requirement
 Supported --> ReviewBundle
 Corrected --> ReviewBundle
 OutsideJoin --> ReviewBundle: independent source duties retained
 ReviewBundle --> IndependentReview: frozen manifest
```

Mandatory source corrections are concrete. QG-05 now cites U1:345–355 for `contracts/compose` ownership and the six dependency removals, without verification/testkit substitution. FND-K4-021 and related QG-02/QG-34 now state K2:1209–1216's full provider-native/pauseAfter same-step continuation and disabled-to-unknown mapping. FND-L7-008 replaces governed promotion C1 with I1:445–459/658–660's C2 round 3 pipeline/documents and C3 round 4 standing-decision code/packages, retaining C1 statistics/review fixtures and the exact historical wrong claim. Other material corrections include ACP invalid/cancelled answer remaining pending; pending approval versus unsettled-effect fork disposition; omitted public child/persona fields; exact invariant-specific requirement joins; outcome variant projection; and restored X3/X4/X5/O1 duties.

The final semantic audit has **38 material deltas**: 23 finding contributions/duties, 7 question answers/duties and 8 observation clauses/duties. Another 163 records receive source-anchor, provenance or narrow-join repairs (108 findings, 32 questions, 23 observations), while 265 retain their contribution unchanged (210 findings, 8 questions, 47 observations). Disposition is a separate axis: a record outside a direct parent requirement still keeps its full contribution and duties. Observation corrections include the X3 live-equality gate, exact closing-commit-to-ack interval, target-specific probe matching, interrupt-request versus stop, once lineage/A/B/C, O5 custody contingency and X3 workflow convergence. No additional obligation closes.

FND-A3-001's eligible closure is only the unit/thesis/landscape **identifier convention**. OBS-A3-001's eligible closure is only the existing finite **responsibility-plane crosswalk**. All 340 other inherited findings remain open/defer, four parent findings and five first-repair findings stay open, and 77 observations stay open. No whole-spec lint, fresh all 314-source semantic rerun, runtime, independent public adoption or architecture ratification follows from either closure. O4 final normative-language lint and O5/operator ratification remain.

Resource bounds are the finite row/source sets, exact ranges and local parsing/hashing; no spike, install, provider, Docker or paid experiment ran. **Engineered:** source audit and complete mirrored records. **Fixture-verified:** representation assertions only as explicitly labelled, never the underlying product gates. **Live-executed/public:** all original evidence remains with its named unaccepted owners. This is a pre-spec repair with no build-round advancement; later implementation follows each original C0/C1/C2/C3 boundary. Theses T1/T7 gain clearer ownership/adoption contracts; T10 remains conditional on actual implementation breadth.

## 4. Regression scope and unchanged passing contracts

All 32 original rulings and source arguments were read. XR-30's effective vocabulary is **navigate / observe / extract / act**, matching original X1:536/679 and U6r2:131–139. Click/type are not implicit aliases. Selector credential authorization remains a separate, unadmitted seam until explicit binding and evidence exist. The erroneous first-repair argument remains historical text only. XR-06/XR-10 carry the exact approval/round contract above; XR-14/XR-15 carry direct U1/K2 joins; XR-18 preserves first-repair outcome projection rather than inventing another result union; XR-32 distinguishes the two bounded closures.

The untouched verification/release contracts retain nine typed evidence kinds and five results, executable-artifact versus remote-service subjects, negative/absent/unavailable/stale evidence, exact signed provenance-absence waiver versus **release-age floor exception** under Q-47, pure two-argument evaluator versus fixed-time wrapper and operational hold. Exact stage/publish/tag/deprecate/sign/root/revoke actions, artifact and tag bindings, governance quorum/root recovery and ambiguous-outcome reconciliation stay in force. Their expanded repair schemas are explicitly engineered; source bodies supply obligations without falsely claiming those wire fields were already implemented.

Other passing qualifications remain: immutable qualified origin versus current custody/authorization; positive committed Seq versus empty head0; complete request commitment and authorized receipt lookup; three mediation origins with separate detector/heuristic provenance; distinct generations and fresh presence; five effect classes, awaiting_input, compensator-only absenceSafe, observed stop and separately admitted post-terminal recovery; finite Operations and NotificationSink; exact attempt versus aggregate/fee/nonoverlap/held accounting; Q-48 first-write encryption, separate keystore, copy/freeze/restore holds and honest residuals; C0 replace/refresh versus C1 rewind/omit with complete settled suffix; current-forward optimizer authority and K≥2 evidence; local-fleet C1 versus remote-parent C2; OSI copying subject to actual licence/distribution obligations. No generic audit qualification relaxes them.

`preservation-report.json` records 550 event identities, including all 16 restored governance/release events, two historical sandbox exec projections and the separate deferred checkpoint candidate. It retains 1554 **source-qualified value records**, not a global enum cardinality;36 original plus 29 first-repair migrations;32 parent requirements ARCH200–231;314 crosswalk rows;199 public identities;37 cases;284 mappings;ten thesis labels. This unit adds zero event identities, nine body overlays and one migration overlay, counted separately. Counts and hashes cannot prove semantic completeness; the exact source arguments and independent review supply the separate evidence.

## 5. Findings and evidence limits

<a id="f1"></a>
### F1 — Exact source joins and unfinished duties need explicit effective corrections

**Claim:** The first-repair dataset contains source anchors that do not support their complete contribution, omitted source clauses and omitted owner duties; the indexed X1r2 overlays correct these while retaining all immutable history and active evidence gates.  
**Status:** VERIFIED for the local source comparison and identified defects; proposed engineered corrections, pending independent acceptance.  
**Evidence class:** derivation.  
**Evidence:** U1:345–355; K2:1209–1216; I1:445–459/658–660; `X1r2_artifacts/source-audit.json`, `material-deltas.json`, `semantic-resolutions.md`; actual read ranges/hashes in `source-read-index.json`.  
**Retrieved:** actual per-source UTC windows in `source-read-index.json`; no fresh external verification.  
**Counter-evidence:** Many rows retain their contribution unchanged; citation repair is not automatically a semantic contract change. Design does not satisfy unexecuted observation, and the finite audit does not reread every historical external source.  
**Implication for the spec:** Consume the explicit current record, preserve its immutable predecessor and every unfinished downstream duty.  
**Outline delta:** EXTENDS OL-004/OL-054 by making existing part and seam obligations source-specific, without adding product scope.

<a id="f2"></a>
### F2 — Approval results, events and migration require one scope-discriminated contract

**Claim:** A/B/C can express once, run and standing coherently only when actual issuance, authorization, current use and atomic marker evidence are joined, with early failures containing no fabricated later identity.  
**Status:** VERIFIED as a source inconsistency and engineered repair; no implementation claim.  
**Evidence class:** derivation.  
**Evidence:** S3:876–1006; S7:291–382; R3:356–383/398–508/913–927; K3:1365–1413; `X1r2_artifacts/approval-contract.md`, event overlays and MR26r2 migration.  
**Retrieved:** actual source-read log windows; fixture report has its own actual execution stamp.  
**Counter-evidence:** Type bodies and finite assertions cannot demonstrate real transaction atomicity, fencing, current presence, broker containment or exactly-once external effects. An unsupported primitive disables admission.  
**Implication for the spec:** Bind this sole effective body in generated schemas and public journal/marker ports, then execute the original independent crash/current-authority gates.  
**Outline delta:** EXTENDS OL-054; preserves independently adoptable authority/effect boundaries.

<a id="f3"></a>
### F3 — Preserved inventories and corrected regression arguments have separate evidence scopes

**Claim:** The frozen 147 ancestor files and all specified identities/counts are preserved; nine approval bodies, one migration and exact semantic/regression arguments are separately overlaid, with both failed verdicts intact.  
**Status:** VERIFIED for local hashes/counts and the documented source derivations; not independent acceptance.  
**Evidence class:** derivation; local-measurement.  
**Evidence:** `X1r2_artifacts/preservation-report.json`, frozen manifests, `regression-overlay.json`, separate post-parent and post-first-repair qualification copies; X1:536/679/778–789 and U6r2:131–139.  
**Retrieved:** actual stamps in preservation/consistency reports and source-read index.  
**Counter-evidence:** Mechanical preservation retains erroneous historical claims too. Only explicit current overlays qualify them; no historical review tally changes and no runtime/public evidence is manufactured.  
**Implication for the spec:** Independently review X1r2, then apply reviewed qualifications in order before accepting either ancestor.  
**Outline delta:** CONFIRMS OL-004/OL-054 subject to original evidence and ratification boundaries.

## Question coverage

| Brief question / acceptance group | Answer and complete review target |
|---|---|
| Public answer/receipt/issuance/current use and commit groups | §2; canonical contract; nine exact event mirrors; finite representation fixtures |
| Unsupported semantic joins and all downstream duties | §3;341 finding,78 observation and47 question records; material-delta index; source-read index |
| Schema revision, old history and absent/loss/refusal | §1–2; feature approvals/continuation@2; MR26r2; legacy-incomplete/current-disclosure rules |
| Both failed returns and manifest-covered WIP frozen | §1/4;147-path preservation report and exact copied ancestor manifests |
| Once/run/standing, ordinary path and stage-specific identity | §2; scope-specific successful/negative unions, actual grant consumption and canonical round slot |
| Exact original claims/status/requirements/counts | §3–4; immutable original rows; complete latest345/78 and five-row coordinator copies |
|32 regression arguments and passing-contract checks | §4; original rulings plus one effective argument per record; XR-30 four canonical verbs |
| Original evidence gates and bounded closures | §3–5; FND-A3 identifier convention separate from OBS-A3 finite plane crosswalk |
| Independent review, ordinary proposals and hygiene | §1/5; validation report; only X1r2-owned proposals below; coordinator review pending |

Every one of the 47 inherited question groups has its exact original subquestion text and a complete effective answer in `question-resolutions.json/csv` and `semantic-resolutions.md`; the table above is not a substitute for those row-level answers.

## What I did not examine

- No generated product schemas, runtime implementation, backend transaction/concurrency, real presence verifier, target or independent public adopter was executed. **Disposition:** original X3 architecture and X4 fixture/live/public gates remain active; unsupported profiles stay unavailable.
- No new external repository/package/standard/provider verification or refresh. Accepted-note external claims remain historically qualified. **Disposition:** only explicitly named X5 refresh duties continue; no new pin or acquisition.
- No fresh semantic rerun of every 314 positioning slice or all 69 documentation source notes. **Disposition:** preserve exact historical314/199/37/284 evidence and both bounded closures; no expanded completeness claim.
- No Linux inventory admission, Docker repair, runtime/model install, paid leg, external publication or messages. **Disposition:** separately pending operator/coordinator authorization remains separate; STOP-PAID is retained.
- No architecture/specification ratification or independent acceptance. **Disposition:** X3/O1/O5/operator and coordinator retain their original roles; this return is frozen for their review.

## Open questions

No new operator question or ontology conflict is left undecided by this repair. Existing architecture choices—actual atomic journal/current-generation construction, admitted continuation and once-egress ports, copy/custody scheme, target evidence and original method/trigger gates—retain their exact existing owners. They are implementation/admission gates, not permission to reinterpret these contracts. O5/operator alone ratifies architecture/spec scope. Independent nine-group acceptance remains coordinator work.

## Spec requirements emitted

None. REQ-ARCH-400–499 remains unused; all 32 parent requirements ARCH200–231 remain exact. This repair corrects existing contracts and support, without duplicating requirements or claiming implementation.

## Proposed register entries

Ordinary proposals contain only X1r2-owned source, finding and resource rows. No inherited finding/obligation or ancestor ordinary proposal appears below. No new observation obligation is required: the original gates already cover the necessary evidence. Separate coordinator-only artifacts preserve all required ancestor qualifications and status.



<!-- X1r2 own generated proposals -->

**sources.csv**

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-X1r2-001,docs/design/A3_ontology_seed.md,X1r2 actual source-body derivation: A3_ontology_seed,Heniochos planning program,2026-11-02T06:19:59Z,sha256:4877903d6be73e6ee7382708e238341f36d85d41ea5bb70dd06797bf728a9143,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-002,docs/design/E2_experiment_engine.md,X1r2 actual source-body derivation: E2_experiment_engine,Heniochos planning program,2026-11-02T06:21:34Z,sha256:d23938349ed03c98a51dd48a74c4030195289194f4eb649738589262017b8c64,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-003,docs/design/E3_benchmark_interop.md,X1r2 actual source-body derivation: E3_benchmark_interop,Heniochos planning program,2026-11-02T06:21:34Z,sha256:a368250f40d39a98c09d071be21daa883a56bdb99638c6bc61bd2fa769b7fee3,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-004,docs/design/E4_bundles_integrity.md,X1r2 actual source-body derivation: E4_bundles_integrity,Heniochos planning program,2026-11-02T06:21:34Z,sha256:537579e73f37717aae91fa8d335bbe90a1885cc39590876f4710c1f05c44d68b,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-005,docs/design/E5_production_dataset_loop.md,X1r2 actual source-body derivation: E5_production_dataset_loop,Heniochos planning program,2026-11-02T06:21:34Z,sha256:7fda0d78953d5b144e32c41e47e118f993406f10021a86110427132a39a711cb,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-006,docs/design/H1_participant_abi.md,X1r2 actual source-body derivation: H1_participant_abi,Heniochos planning program,2026-11-02T06:19:59Z,sha256:7b0800487013d5d1b37025cdf151e4c00d27cc73aa5dead0b6216f3bde8657c6,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-007,docs/design/H2_being_hosted.md,X1r2 actual source-body derivation: H2_being_hosted,Heniochos planning program,2026-11-02T06:35:35Z,sha256:53ca63703d514c34f39d55c63abbe8255e1a02d918a599e3460ec71a062b00f3,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-008,docs/design/H3_participant_governance.md,X1r2 actual source-body derivation: H3_participant_governance,Heniochos planning program,2026-11-02T06:21:34Z,sha256:363e6132f264045b431244ea7cabc2973b4a2730534911ffebd3eeacad11a28c,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-009,docs/design/I1_promotion_pipeline.md,X1r2 actual source-body derivation: I1_promotion_pipeline,Heniochos planning program,2026-11-02T06:21:34Z,sha256:d367bd0e137dd7ee2f34f637661a2416f8c7860a53341fab41a529634460c1c8,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-010,docs/design/I2_optimizers_learning.md,X1r2 actual source-body derivation: I2_optimizers_learning,Heniochos planning program,2026-11-02T06:04:51Z,sha256:a6e4a87c197c723566f551b857bf8cb354a5fc5860ceb6f5e0beb8cddeaf77c3,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-011,docs/design/I3_profiles_assumption_debt.md,X1r2 actual source-body derivation: I3_profiles_assumption_debt,Heniochos planning program,2026-11-02T06:21:34Z,sha256:b51d95314583afdaea5ac120bb65546092bdb229d0d290ce94138c4e7d87eba3,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-012,docs/design/K1_loop_control_envelope.md,X1r2 actual source-body derivation: K1_loop_control_envelope,Heniochos planning program,2026-11-02T06:04:51Z,sha256:5a15e6f2f49e5efcf753740a848ec3590b8544e2ae99b6af7f319d6696330029,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-013,docs/design/K2_context_compaction.md,X1r2 actual source-body derivation: K2_context_compaction,Heniochos planning program,2026-11-02T06:21:34Z,sha256:c4560412622a2062832835b395f87e0647c920188f6a69ee70386acd63221195,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-014,docs/design/K3_tools_aci.md,X1r2 actual source-body derivation: K3_tools_aci,Heniochos planning program,2026-11-02T06:38:36Z,sha256:cd358c65992f08f20fadf6314cc0c946e3dc80dc13eadd5e76c8e033f46073c2,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-015,docs/design/K4_model_plane.md,X1r2 actual source-body derivation: K4_model_plane,Heniochos planning program,2026-11-02T06:38:36Z,sha256:e3cb1d76fde79c24c20719d068f0b0dcf1b49c60a0447fc3231cfc268092a5b5,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-016,docs/design/K5_instructions_skills_memory.md,X1r2 actual source-body derivation: K5_instructions_skills_memory,Heniochos planning program,2026-11-02T06:04:51Z,sha256:2564fcf9a7b804bb504fd0fc9180c0defca78fabebd04b1ed5b0718c14d9b124,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-017,docs/design/K6_verification_fabric.md,X1r2 actual source-body derivation: K6_verification_fabric,Heniochos planning program,2026-11-02T06:21:34Z,sha256:268e3cf49e315805cb638e9411a85555d8f642d98d2187f5d83ef03841a29d60,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-018,docs/design/K7_composition_definitions.md,X1r2 actual source-body derivation: K7_composition_definitions,Heniochos planning program,2026-11-02T06:38:36Z,sha256:9775e277371fc917a263708840be53ab2aa0ede14e04199b363a96476d814b13,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-019,docs/design/L2_python_interop.md,X1r2 actual source-body derivation: L2_python_interop,Heniochos planning program,2026-11-02T06:21:34Z,sha256:b48a5146641f8746b7b008c17b7ea77298f5290765b9b60f6c72268cdbbc4a5e,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-020,docs/design/L3_dependency_policy.md,X1r2 actual source-body derivation: L3_dependency_policy,Heniochos planning program,2026-11-02T06:38:36Z,sha256:0d5ba83b0409e6e45c246b52f3a4e66c707146e5a6cedca3e0902374e56a2d1b,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-021,docs/design/L5_deployment_topologies.md,X1r2 actual source-body derivation: L5_deployment_topologies,Heniochos planning program,2026-11-02T06:21:34Z,sha256:4556e98a9654100005194634cd483883c5c1ee80b0740601a41223ad5416961b,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-022,docs/design/L6_identity_auth.md,X1r2 actual source-body derivation: L6_identity_auth,Heniochos planning program,2026-11-02T06:21:34Z,sha256:a49352398f9702142af3a5fd9250b873fabd8f7046701a0b3c0131f35b1f58a6,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-023,docs/design/L7_test_strategy_ci.md,X1r2 actual source-body derivation: L7_test_strategy_ci,Heniochos planning program,2026-11-02T06:31:42Z,sha256:97ab87e388321a324d336659bdb37415615d6be3f42d6035eaf2b10b6c0d572f,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-024,docs/design/R2_ledger_design.md,X1r2 actual source-body derivation: R2_ledger_design,Heniochos planning program,2026-11-02T06:19:59Z,sha256:89c293b1547d9ed85ee735eecc7507bea7bf9552cdfa3c466c853d8cadc2200e,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-025,docs/design/R3_effect_transaction_model.md,X1r2 actual source-body derivation: R3_effect_transaction_model,Heniochos planning program,2026-11-02T06:21:34Z,sha256:723fd43d51e41bebd6bf3f69721340b77a23721ecc8a2a2ad93431974cdb432c,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-026,docs/design/R4_recovery_fork_replay.md,X1r2 actual source-body derivation: R4_recovery_fork_replay,Heniochos planning program,2026-11-02T06:21:34Z,sha256:fb69822081a91472323691f8215951614ed59b57eda1d2f9401249ca0bee2e64,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-027,docs/design/R5_scheduling_triggers.md,X1r2 actual source-body derivation: R5_scheduling_triggers,Heniochos planning program,2026-11-02T06:21:34Z,sha256:f41706ea17b06528dbc4aee9b12cb8c06af46ce0079f164e04a169dfa13be95c,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-028,docs/design/S2_remote_sandbox_manifest.md,X1r2 actual source-body derivation: S2_remote_sandbox_manifest,Heniochos planning program,2026-11-02T06:21:34Z,sha256:eec2cc3b6e055309f4ff25edaf5d6c7ad9b509ae64a6108ad3af7cb298c7c94f,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-029,docs/design/S3_authority_capabilities.md,X1r2 actual source-body derivation: S3_authority_capabilities,Heniochos planning program,2026-11-02T06:38:36Z,sha256:ff5526f62581b6038b6cbd545736da2f0ab10b334f17fe2d7915f2b54aa04fb3,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-030,docs/design/S4_credentials_egress.md,X1r2 actual source-body derivation: S4_credentials_egress,Heniochos planning program,2026-11-02T06:38:36Z,sha256:f2777f45ae39c44239aaf5ccd071fa6d31897099f4ef2ccb0a5ecb6662b8d486,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-031,docs/design/S5_injection_ifc.md,X1r2 actual source-body derivation: S5_injection_ifc,Heniochos planning program,2026-11-02T06:21:34Z,sha256:9ad12288cac1f114ff41f692baa45ca71f41ffed72db8dd8545f8ce0fbed3c27,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-032,docs/design/S5r1_routing_repair.md,X1r2 actual source-body derivation: S5r1_routing_repair,Heniochos planning program,2026-11-02T06:14:34Z,sha256:b6e11b4eb3a92d8c3915e299df3dffd1cef3d1ec3dc689d52cbd44e3999ff3e1,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-033,docs/design/S6_supply_chain_trust.md,X1r2 actual source-body derivation: S6_supply_chain_trust,Heniochos planning program,2026-11-02T06:21:34Z,sha256:dd6e36cb107cc787d99183d4a39d08c4288fb071fe469094d5644e8f9ec72eb0,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-034,docs/design/S7_approvals_policy.md,X1r2 actual source-body derivation: S7_approvals_policy,Heniochos planning program,2026-11-02T06:21:34Z,sha256:520546a697a0754f98cf3a37ed7b6324a3132a2fd7e6f0fb41fe59b7260244be,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-035,docs/design/T1_otel_mapping.md,X1r2 actual source-body derivation: T1_otel_mapping,Heniochos planning program,2026-11-02T06:35:35Z,sha256:2f1997c97750760ec24474e954ade5cba347003f7bc9f8aa8f7c19da144693e3,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-036,docs/design/T2_trace_viewer.md,X1r2 actual source-body derivation: T2_trace_viewer,Heniochos planning program,2026-11-02T06:21:34Z,sha256:34d8b9cd746a6a9aa9c5e41ff5528d3a09a943f6628166107e5cfcb57d6e2d48,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-037,docs/design/T3_accounting_budgets.md,X1r2 actual source-body derivation: T3_accounting_budgets,Heniochos planning program,2026-11-02T06:38:36Z,sha256:bbddc23c610639441f145312799a9302636491b68e1fe2d8f1f9085153e13128,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-038,docs/design/U1_sdk_packages.md,X1r2 actual source-body derivation: U1_sdk_packages,Heniochos planning program,2026-11-02T06:41:11Z,sha256:814717aa79bed293c0a161ec2f719afb13bbb599ae28df0be03cfda901da3652,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-039,docs/design/U2_reference_agent_cli.md,X1r2 actual source-body derivation: U2_reference_agent_cli,Heniochos planning program,2026-11-02T06:20:14Z,sha256:aae4609d2b218396796bd7564c69e5f3c44c6e94e57d9274c25608685465c168,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-040,docs/design/U3_web_app.md,X1r2 actual source-body derivation: U3_web_app,Heniochos planning program,2026-11-02T06:21:34Z,sha256:ce06d430a964af1a50fece01605539bf1fac85cd16ca5c2b137c14d39f21834c,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-041,docs/design/U4_server_api.md,X1r2 actual source-body derivation: U4_server_api,Heniochos planning program,2026-11-02T06:28:10Z,sha256:b49e01dbcfb6701bf412f03ec412d4d1c58eaf9a66499472f223095a4c6b3263,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-042,docs/design/U5_distribution.md,X1r2 actual source-body derivation: U5_distribution,Heniochos planning program,2026-11-02T06:38:36Z,sha256:81d58435de6102221c38e8322fe5fec29d285f9d48c2b0bf92b98a60f45d6b18,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-043,docs/design/U6_docs_onboarding.md,X1r2 actual source-body derivation: U6_docs_onboarding,Heniochos planning program,2026-11-02T06:21:34Z,sha256:89f5bce055c13d0cdb16e0975f5bc946e3cb9501a7a12dd0843bb9274d30df02,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-044,docs/design/U6r1_coverage_repair.md,X1r2 actual source-body derivation: U6r1_coverage_repair,Heniochos planning program,2026-11-02T06:15:52Z,sha256:82d417d5b4112a54a5459cae2277943496647255b19ad879ebde27e9f34aaa21,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-045,docs/design/U6r2_artifacts/census-summary.json,X1r2 actual source-body derivation: census-summary,Heniochos planning program,2026-11-02T06:21:34Z,sha256:03734738bab656d2b886fe595b2389ce5e9ecb9bc7af1c4489c16eb0086ffa58,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-046,docs/design/U6r2_artifacts/public-cases.csv,X1r2 actual source-body derivation: public-cases,Heniochos planning program,2026-11-02T06:21:34Z,sha256:4a63da87e01c095449e264be861c6840f4140ab461a376cc409d108d4bd13011,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-047,docs/design/U6r2_artifacts/source-responsibilities.csv,X1r2 actual source-body derivation: source-responsibilities,Heniochos planning program,2026-11-02T06:21:34Z,sha256:24f51bd8f7fead1680257431a1d6115d2ba79a7beb3a44882c42fc4e33245da9,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-048,docs/design/U6r2_public_case_coverage.md,X1r2 actual source-body derivation: U6r2_public_case_coverage,Heniochos planning program,2026-11-02T06:21:34Z,sha256:08c2529af5c03edcd515aa6de441b08fd8d2ab2a62dc82c5b9ba41524c9e298f,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-049,docs/design/W1_subagents.md,X1r2 actual source-body derivation: W1_subagents,Heniochos planning program,2026-11-02T06:21:34Z,sha256:c90bc4bf73edf717e7301f05616c9496e440ab38e59f7b0a4da81dad63eb76cd,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-050,docs/design/W2_workflows_graphs.md,X1r2 actual source-body derivation: W2_workflows_graphs,Heniochos planning program,2026-11-02T06:16:26Z,sha256:6cb74ed7d0782e8df4f5a56fed92b7547458c07ba09906b4cb0c6956f5f15172,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-051,docs/design/W3_fleets.md,X1r2 actual source-body derivation: W3_fleets,Heniochos planning program,2026-11-02T06:21:34Z,sha256:4d35fd5669d03d6ba98a5e5ffceed17e4e26228ca65b17546c8a0ce38119e9f3,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-052,docs/design/W4_artifacts/source-and-delta-readout.md,X1r2 actual source-body derivation: source-and-delta-readout,Heniochos planning program,2026-11-02T06:16:26Z,sha256:8e305f8a2a3e83b0a6d0c9dccefe34a940755c6746403dd68943260f06ca3965,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-053,docs/design/W4_multi_agent_coordination.md,X1r2 actual source-body derivation: W4_multi_agent_coordination,Heniochos planning program,2026-11-02T06:16:26Z,sha256:50325650af36549c1c61c9f8b4ba31ecbf4261e377ed14d25bece2626126bb59,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-054,docs/design/X1_ontology_convergence.md,X1r2 actual source-body derivation: X1_ontology_convergence,Heniochos planning program,2026-11-02T06:38:36Z,sha256:87ee0313f681b37236d4f780e2362690fce32945889f2d9edb74e68570f32da9,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-055,docs/design/X1r1_convergence_repair.md,X1r2 actual source-body derivation: X1r1_convergence_repair,Heniochos planning program,2026-11-02T06:28:10Z,sha256:d61727ea01564115c6fcdc54bb24a009634f07f3edf36882be979bffe9f71c88,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-056,docs/planning/DECISIONS.md,X1r2 actual source-body derivation: DECISIONS,Heniochos planning program,2026-11-02T06:21:34Z,sha256:d109d6d0707f097397fb181ddb61d8f869e00ed90a39a8663022876d517134b5,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-057,docs/planning/registers/findings.csv,X1r2 actual source-body derivation: findings,Heniochos planning program,2026-11-02T06:21:34Z,sha256:58ca5b3434683c65fcdf4511a3f801bd0de7e421a6beb510e66fd27982330c19,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-058,docs/planning/registers/sources.csv,X1r2 actual source-body derivation: sources,Heniochos planning program,2026-11-02T06:21:34Z,sha256:a9114e0a31b8afe7187f56e95f22056d7d3cc3624d0cf53b721bb6c3d038355c,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-059,docs/planning/reviews/2026-10-27_I2_acceptance_qualification.md,X1r2 actual source-body derivation: 2026-10-27_I2_acceptance_qualification,Heniochos planning program,2026-11-02T06:16:26Z,sha256:a7b040ebc7e939654f643c91a479571cb79074bca2981a2e75ba770393ccbea9,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-060,docs/planning/reviews/2026-11-02_U6r1_acceptance_qualification.md,X1r2 actual source-body derivation: 2026-11-02_U6r1_acceptance_qualification,Heniochos planning program,2026-11-02T06:16:26Z,sha256:d532b7a316be0fa3e6df43047da54458dcd053d57a6125dd24b97a5013c8d217,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-061,docs/research/E1_eval_primitives.md,X1r2 actual source-body derivation: E1_eval_primitives,Heniochos planning program,2026-11-02T06:16:26Z,sha256:b1cfd06cede1c7312825dfd09c9b847ef72c49507ee998cb6757c81ed7cba44f,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-062,docs/research/L1_ts_runtime_toolchain.md,X1r2 actual source-body derivation: L1_ts_runtime_toolchain,Heniochos planning program,2026-11-02T06:16:26Z,sha256:dd74f125beba7d84357379a0e014db41880ce08a7a6c30b629ae30c165b8bb68,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-063,docs/research/L4_licence_governance_naming.md,X1r2 actual source-body derivation: L4_licence_governance_naming,Heniochos planning program,2026-11-02T06:16:26Z,sha256:6769651382fcd3341dec61dabe3245ee75c6914e4e5664a1c32b3aaf729deafe,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-064,docs/research/P1r1_mastra_evented_persistence.md,X1r2 actual source-body derivation: P1r1_mastra_evented_persistence,Heniochos planning program,2026-11-02T06:20:14Z,sha256:9485000c222940fe24c3a04e4531dd5e4fc0fe96bb3b633d1f1994bb25bbaa5f,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-065,docs/research/P4r1_gemini_kilo_completion.md,X1r2 actual source-body derivation: P4r1_gemini_kilo_completion,Heniochos planning program,2026-11-02T06:20:14Z,sha256:b540f3ac55dedd9f15f5faad4fde931c6460636191079e656c96af6b9231eaba,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
SRC-X1r2-066,docs/research/R6_durable_engine_adapters.md,X1r2 actual source-body derivation: R6_durable_engine_adapters,Heniochos planning program,2026-11-02T06:16:26Z,sha256:d818d7fe8828c7edf9d27d6651f0b3e46ac43d4a196dd7f7678e876adda1dcbd,derivation,Exact ranges and actual windows in source-read-index.json; inherited external assertions not freshly verified; no runtime/public evidence.
```

**findings.csv**

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-X1r2-001,X1r2,major,Exact source joins and active downstream duties require explicit corrections while immutable claims and bounded closures remain unchanged,open,F1; source-derived engineered repair only; independent acceptance and original runtime evidence remain pending,X2 exact retained scenario walks; X3 schema and architecture binding; X4 original independent evidence; X5 explicitly retained refresh; O1 synthesis; O5 operator ratification,docs/design/X1r2_schema_source_consistency.md#f1; docs/design/X1r2_artifacts/source-audit.json; docs/design/X1r2_artifacts/preservation-report.json
FND-X1r2-002,X1r2,major,Approval answer issuance and current use require scope-discriminated identities atomic boundaries and loss-preserving migration,open,F2; source-derived engineered repair only; independent acceptance and original runtime evidence remain pending,X3 authority journal public schema and marker integration; X4 independent crash concurrency and current-authority evidence; O1 synthesis,docs/design/X1r2_schema_source_consistency.md#f2; docs/design/X1r2_artifacts/source-audit.json; docs/design/X1r2_artifacts/preservation-report.json
FND-X1r2-003,X1r2,note,Frozen histories inventories and current regression arguments remain separate from independent acceptance and runtime completeness,open,F3; source-derived engineered repair only; independent acceptance and original runtime evidence remain pending,X3 exact registry and public bindings; X4 independent fixtures live and public evidence; X5 named refresh; O1 synthesis; O4 final normative-language lint; O5 operator ratification,docs/design/X1r2_schema_source_consistency.md#f3; docs/design/X1r2_artifacts/source-audit.json; docs/design/X1r2_artifacts/preservation-report.json
```

**resource-log.csv**

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
X1r2,paid_model_calls,0,calls,actual,No runtime provider/model calls executed; STOP-PAID retained,2026-11-02T06:42:02Z
X1r2,paid_experiment_usd,0,USD,actual,Source-only repair; no paid execution installs Docker or publication,2026-11-02T06:42:02Z
X1r2,inference_usd,,USD,not-measured,Native worker 01a19ac8-1b44-7cd1-980a-996a704aee04 Astra/xhigh; one distinct context counted once; billing unavailable; independent acceptance reviewer separate,2026-11-02T06:42:02Z
X1r2,inference_usd,,USD,not-measured,Native source audit A helper including observation follow-up 01a19ac8-f6c4-73e1-b291-ded0ba436b1a Astra/xhigh; one distinct context counted once; billing unavailable; independent acceptance reviewer separate,2026-11-02T06:42:02Z
X1r2,inference_usd,,USD,not-measured,Native source audit B helper 01a19ac9-0cb1-7b80-a165-0a9545d4b758 Astra/xhigh; one distinct context counted once; billing unavailable; independent acceptance reviewer separate,2026-11-02T06:42:02Z
X1r2,elapsed_minutes,58.92,minutes,actual,Worker wall time from first actual required-read heartbeat through this proposal-generation stamp; overlaps helper time,2026-11-02T06:42:02Z
```
