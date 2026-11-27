# ADR-275: SD-124, the erase coordinator, copy reservations and inventory, and the erasure receipt

- **Status:** Accepted
- **Date:** 2026-11-27
- **Ticket:** T83
- **Requirement ids:** REQ-PLAT-527, REQ-PLAT-528, REQ-PLAT-529, REQ-PLAT-531, REQ-PLAT-533; SD-124 owned; SD-071 (T71), SD-123 (T50), SD-097 (T61), SD-110 (T31) and SD-120 (T63) consumed; REQ-RUN-406 and REQ-ARCH-929 read
- **Spec:** §8.5 (the `identity` rows implemented in `ledger`); L6:673–679; L6-D §6.3 (L6:473–503) and §6.5 (L6:514 onward); L6:469 (the `data.*` facts); ADR-241, ADR-242, ADR-189

## Context

T71 built the one scope freeze/quiesce primitive (`Governance.quiesce`), erasure (`Governance.erase`) and the C0 provenance index (ADR-241, ADR-242). It left four things to T83: the authorized, idempotent operation; the parked runs, which its primitive does not cover (ADR-241, "Parked runs are T83's"); copy reservations and the copy inventory; and a per-destination report. L6 §6.3 orders the phases plan, freeze, quiesce, destroy, propagate and report, and L6 §6.5 names the outcome states. The contract adds a recorded cancel of each parked run before T71's primitive is called (REQ-PLAT-529; REQ-RUN-406 moves a parked run on only by a recorded unpark or a cancel). `ledger` imports `contracts` only (package-graph.csv row 6), so authority, custody, compute and destinations all reach it injected.

## Decision

- **The coordinator** is `createEraseCoordinator(ledger, governance, deps)` in `packages/ledger/src/erase.ts`, the governance module's second file. It takes T71's `Governance` as a dependency, so it calls the one primitive and the one erasure and never re-implements them. Its required seams are `authorize` (current authority for `data.erase` and, for a reservation, `content.export`; T31's ports through the composition) and `compute` (each holder's compute stop: T61's `StopResult` over the run's placements, or `none` when the run placed none). `destinations` is optional. A missing required seam is refused `seam_missing` at construction.
- **One source scope epoch per operation (C0).** "Atomically freeze selected scope generations" is met by T71's single `data.erase.frozen` record, which freezes the source and every copy scope the provenance index reaches. A selection of several unrelated scopes would take several freezes, so at C0 each is its own operation.
- **The operation is idempotent.** `data.erase.requested` binds the operation id to the digest of the request: operation, scope, reason code, principal and accepted collateral. A repeat with the same request continues from what the operation recorded. A completed operation answers its receipt and appends nothing. Another request under the same id is refused `operation_conflict` before anything is appended. An unauthorized request is refused before anything is read or appended.
- **The sequence and its recorded order.** First the plan (`data.erase.requested`). Then the cancel of each open parked run in the scope, through T71's `cancelRun`: a takeover with no resume facts, then `ledger.run.cancelled` with the reason captured. Then T71's one call, which records the freeze first and then cancels the released and dead holders' runs and asks the live ones to stop. Then each holder's writer stop (the primitive's) and compute stop (`compute`), then T71's `erase` with `data.erase.key_destroyed` for each scope, then propagation (`data.erase.copy_result` per destination), then the report (`data.erase.completed`).
  - **The parked-cancel reading (coordinator ruling 1, for REC.2).** T71's primitive is one call that records the freeze and then quiesces. So the parked runs' cancels are recorded just before that call, and the freeze follows inside it. AC2's call-order spy therefore checks this order: plan, the parked-run cancel, T71's call (freeze, then quiesce), stop evidence, destroy, propagate, report.
  - A parked run admits no work in that window: automatic resumers skip it, and only a recorded unpark or a cancel moves it on (REQ-RUN-406).
- **Blocked is a durable, finite state.** These record `data.erase.blocked` with a fixed reason code and the holders, and destroy nothing:
  - an unresolved holder (`holder_stop_unobserved`);
  - a compute stop that is `held`, `unsupported` or throws (`compute_stop_unobserved`);
  - a refused destruction (its refusal code, phase `destroying`).

  A repeat with the same reason and holders records nothing new. No timeout turns into a stop.
- **Copy reservations** (`reserve`, `data.copy.reserved`) carry the class (`own_child`, `dataset`, `summary`, `derivation` or `export`), the sources and their epoch, and the destination: another scope of the store, or an external id.
  - The reservation and its publication serialize against the source's generation on the system stream's compare-and-set (ADR-276). One committed before the freeze joins the erasure's inventory, and none publishes after it.
  - A publication matches its reservation by destination, so `data.copy.published@1` is unchanged.
  - A repeat of a reservation id with the same body answers the same record; another body is refused `reservation_conflict`.
- **The copy inventory** (`inventory(scope)`, the glossary's word for L6's copy manifest) is folded from the system stream and the store's runs, with no second index (ADR-242).
  - It lists every inherited run (a child or fork sharing the scope) and every reserved or published copy the source reaches, transitively.
  - Each scope copy carries its collateral scope: the scope an erasure destroys with the source. The plan records the published ones in `data.erase.requested.collateral`.
  - A copy scope that also holds another source's content is `mixed`. The request must accept it in `collateral`, or the erase is refused `collateral_unaccepted` before mutation (L6 §6.5: deleting unrelated data without that authority is not permitted).
- **Propagation and the receipt states.** Each destination gets one `data.erase.copy_result`, with its outcome in one of L6 §6.5's seven states (`ERASURE_OUTCOMES`), its evidence and its attempt number. A destination already `verified_deleted` is not retried.
  - A scope copy, and the source scope for its inherited runs, is `verified_deleted` with its `ledger.erasure.applied` record as evidence.
  - A reservation that never published is `verified_deleted` with the freeze as evidence: no copy became visible.
  - An export's destination goes through its adapter, else `unsupported`. Its recipient copy goes through an adapter, else `out_of_control`.
  - Each configured raw batch, backup, cache or other destination adapter is asked once. A throw, or an outcome outside the seven states, is `failed`, and the others are still reported.
- **The report.** `data.erase.completed` is `complete` only when every outcome is `verified_deleted` and the `ledger.erasure.applied` records name no escrow (`escrowPending`) and no residual. Otherwise it is `residual`, never a universal "erased".
  - It names the metadata duties kept after content deletion: the run's structural history, the provenance journal, and each content-bearing export's metadata.
  - The receipt (`ErasureReceipt`, L6's at C0) states `assurance: engineering-only` and `legalDisposition: unresolved` (REQ-PLAT-534's line). `status` reads it back for an authorized auth session.
- **The kinds** are stated under producer `ledger`, audit, C0, control stream, with no content slot:

  | kind | maxBodyBytes |
  |---|---|
  | `data.erase.requested` | 11,307 |
  | `data.erase.blocked` | 36,285 (holders ≤ 128) |
  | `data.erase.key_destroyed` | 2,908 |
  | `data.erase.copy_result` | 17,076 (evidence ≤ 8) |
  | `data.erase.completed` | 47,658 (outcomes ≤ 64, duties ≤ 16) |
  | `data.copy.reserved` | 11,163 (sources ≤ 16) |

  **Owner reading (for REC.2, as T71 recorded):** the registry's owner `data-governance` names no graph part, so `ledger`, whose governance module is the sole `data.*` writer (ADR-276), states them.

## Consequences

- **Versions.** contracts 0.32.2 is additive: the six bodies and four vocabularies under `./authority`, registered last. Every peer range stays `^0.32.0`. ledger 0.13.1 is additive. The semver gate sized both minor (a patch-position bump in 0.x).
- **For T94.** It binds the following:
  - `authorize` to T31's identity and current generations;
  - `compute` to T61's `ComputeFence` over each run's placements;
  - `destinations` to the composed run's backups, caches and export adapters;
  - T71's `stop`, `keystore` and `erasureBody` (D-T71-6).
- **Residuals.** Principal content reads of a frozen scope are not refused before erasure (L6 §6.3 lists them). A metadata-only export names no source scope, so its duty is not linked to a scope. Retries of external destinations are bounded only by the caller's repeats; C0 has no scheduler. All three go to T84 and REC.2.

## Alternatives considered

- **Recording the freeze in the coordinator.** Rejected. ADR-241 and the contract keep one freeze/quiesce primitive, and AC1's spy holds it.
- **Passing parked runs to T71's primitive.** Rejected. T71 would take a parked run over as released, which is a resume without a recorded unpark (REQ-RUN-406), and the contract keeps SD-071 unchanged.
- **A revision of `data.copy.published` naming its reservation.** Deferred. Matching by destination suffices at C0, and a body revision is a new schema version.
- **A sweeping "erased" status.** Rejected by L6 §6.3 step 6: complete only when every claimed boundary is accounted.

## Revisit trigger

T94's composed run binds the ports and LV-08's HOST legs run (T107, T121). Other triggers: a selection that must freeze several unrelated scopes atomically; a publication that needs its reservation id in its own record; or T84's resume gate reading the operation's facts.
