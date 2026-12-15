# heniochos-spec1 manifest — the ticket chain

> **Committed contract record.** These ticket docs are a derived build artifact; they *cite*
> the spec and its requirement ids, they do not copy the design. This chain table is
> authoritative if it and a filename ever disagree.
> **Cite, don't copy — the spec amendment protocol.** To change a requirement: amend the
> source spec; bump its version / delta; ids are append-only; add a `## Spec amendments
> applied` line with before/after (or a pointer) and the approver; write an ADR when a design
> decision changes; then update the affected tickets' Load/AC lines.
> **Deferrals companion.** Acceptance criteria/deliverables a ticket cannot finish at
> implementation time are tracked in `DEFERRALS.md` in this directory — read it first every run.

companions: DEFERRALS.md, _TEMPLATE.md
req_id_pattern: REQ-[A-Z]+-[0-9]+
req_index_literal_from: 1

## How to build
Stacked-PR chain. Rules: (1) go in table order; (2) between tickets, stay on the previous
ticket's branch so PRs stack; (3) STOP at every GATE row until the operator reads it out —
never guessed past; (4) HUMAN rows are scheduled operator work (owner + date or trigger) —
start them when the table reaches them and never let a code ticket silently block on one. Run
line, per row: `implement-spec spec=docs/tickets/<file> <per-ticket flags>`. `orchestrate-build`
drives this from `docs/build/LEDGER.md`; a human can drive it by hand from this table alone.

**This build.**
- **Identity.** Build `heniochos-spec1`, round 1 of spec 1. The spec is [`docs/2_canonical_spec.md`](../2_canonical_spec.md) at SHA256 `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`: the ratified spec with Amendment 1 and its erratum, and Amendment 2 ([`a2-amendment-record.md`](../2_canonical_spec_artifacts/a2-amendment-record.md), 2026-11-20), committed with that record at T77's close. Before Amendment 2 it was SHA256 `134431b262833d70ee108ea6a8931792b4c15e53ccd96f0d32c1a9aab8228bfa` (committed at `dac1548`), the pin every contract and run ledger written before that commit records. In an unexecuted contract, a Load pin of `134431b2…8bfa` reads as this pin: Amendment 2 changes only the rows its record names, and each contract those rows reach carries a dated amendment note. The package graph is [`package-graph.csv`](../2_canonical_spec_artifacts/package-graph.csv) at SHA256 `2213cb9f56df4170fc2b850e1be52f28f3a3f4dc0c237b4d58801cae62cf474b`. The package-graph pin comes from the hand-off's Amendment 1 erratum addendum, which supersedes the pins in its §1 and §2 and in its Amendment 1 addendum ([`docs/decomposition-prompt.md`](../decomposition-prompt.md), last section); the spec pin comes from Amendment 2's record. Check both hashes before each ticket; on a mismatch, stop.
- **Invocation.** The decomposition ran the [hand-off §1 run line](../decomposition-prompt.md#run-line) in seed mode with `tail=full` and `dispatch_target=subagent`, under the operator's pre-authorization (§ Decomposition decisions).
- **Run line.** Each implementation row runs `implement-spec spec=docs/tickets/<file>`, with no per-ticket flag. The tail rows carry their templates' flags in their `Run:` lines: CAP.1 `gap_analysis=true live_verification=false`; REC.1, REC.2, REC.3, DOC.1 and DOC.2 `live_verification=false`; CAP.2 and CAP.3 none. Skeleton rows have no run line (BM-TICKET-03). HUMAN and GATE markers are executed by `orchestrate-build`, never by `implement-spec`.
- **The plan behind this table.** It is the frozen round-1 plan, held in gitignored work paths and cited by name and hash: `tickets.csv` `5845ddd45023e589ec5994fea03796f2ca591ce80883844e23cc57dd371a2225`, `req-index.csv` `122cacfc81141c267967ed8e63e149e38cacd3e03590eeb78bd168265fa0e14a`, `plan.md` `5daaa4a99c96bf5330856201d388e29667b7080a808bf74650acbdcbd1aae4f2`, `shared-decisions.csv` `b634866aa7611a5af44359390a0a08fe6fee03629ad794dcc3c5ddd05b67d3ab` and `amendments.md` `c65cbf57b6ed9c0984a929a0496ae52821d90459dc930884d36214d431ccde71`. Every ticket contract carries what it needs from them. **The plan is revisable at run time.** `orchestrate-build` may split an overflowing ticket or merge trivial ones through a scoped `decompose-spec mode=extend`, recorded under `## Plan extensions`.
- **Pushes (project rule 2).** Ticket and chain branches stay local, so "PR" in rules (1)–(2) means the ticket's local branch and its PR body as written to `docs/build/pr/<ID>.md`. The only push is a fast-forward of `program/wave-1`, the founding PR #1, to the chain tip at a ticket boundary, after both sweeps. Never push `main`, never force-push and never merge: merging PR #1 is the operator's.
- **CI (project rule 3).** No hosted CI by default: no workflow file may trigger on a push or pull request to `program/wave-1` or `main`. LV-11 runs on the operator's local runner. So each boundary's BM-CI-01 read of a local-only result is recorded as `locally-green`, never "green". Hosted jobs run only on the per-run LV-12 and LV-14 runner branches, each push its own operator question.

## Human prerequisites
There are sixteen HUMAN markers, each owned by the operator and scheduled like a ticket (BM-TICKET-05). They come from the plan's Human prerequisites, hand-off [§6](../decomposition-prompt.md#human-rows) (Q-57, Q-58) and [§7.5](../decomposition-prompt.md#release-gate) (Q-74).
- **Never a silent block.** A code ticket that runs before its HUMAN row is ticked opens a `P` row in `DEFERRALS.md`. The row cites the marker, carries `owner:` and `trigger:`, and names the claims it withholds. A second deferral of the same obligation stops the chain for the operator's explicit words.
- **Ticks.** Each marker's checkboxes are ticked, with `date -u +%F`, only by the operator, or by `orchestrate-build` when the ledger records the operator's words.
- **GATE-LIVE-0's release** is 90 run-equivalents, about USD 4.18 expected and USD 27.00 at the ceilings (spec [§3.8](../2_canonical_spec.md#s3-8); Amendment 1, A-06). This supersedes hand-off §6's 84, by the hand-off's addendum.

| marker (seq) | file | what | owner | scheduled (trigger) | blocks | withheld until done | source |
|---|---|---|---|---|---|---|---|
| HUMAN-H1 (seq 1) | `001_HUMAN-H1__round-1-budget-funded.md` | Round-1 budget (funded) | operator | SETUP | nothing (records the funding) | none beyond Q-57: no paid job runs without its own per-gate release | Q-57; spec §3.8; hand-off §6 |
| HUMAN-H2 (seq 102) | `102_HUMAN-H2__provider-side-spend-limit-on-the.md` | Provider-side spend limit on the model key | operator | before the first paid leg ticket | every paid leg ticket | every paid-leg result; without the limit each paid job is blocked (REQ-ARCH-1305) | Q-57 condition; REQ-ARCH-1208, -1305 |
| HUMAN-H7 (seq 103) | `103_HUMAN-H7__any-cell-beyond-the-cap.md` | Any cell beyond the cap | operator | trigger ticket T100, LEG-0 (re-checked at every leg ticket dispatch; first instance: any re-run outside the allowance; the OQ-02 leg-table amendment the plan also named added 0 runs and 0 cells under Amendment 1, spec §3.4.2) | every paid leg ticket | claims on rows that need an unfunded new cell, a re-run outside the allowance, or spend beyond USD 162 | Q-57; spec §3.8 line 1006 |
| HUMAN-H3 (seq 104) | `104_HUMAN-H3__gate-live-0-release-90-run.md` | GATE-LIVE-0 release (90 run-equivalents, USD 4.18 expected / 27.00 at the ceilings; OQ-01 answer) | operator | before the paid GATE-LIVE-0 leg tickets | T101–T105 | every GATE-LIVE-0 live claim | Q-57 (released per gate, G0 first); spec §3.8 line 1010 as amended (Amendment 1, A-06) |
| HUMAN-H4 (seq 120) | `120_HUMAN-H4__gate-live-1-release-remainder-within.md` | GATE-LIVE-1 release (remainder within the cap) | operator | before the paid GATE-LIVE-1 leg tickets | T115–T119, T121 | every GATE-LIVE-1 live claim; LV-04, -06, -07, -09 and -13 have no re-run allowance | Q-57; spec §3.8 |
| HUMAN-H5 (seq 121) | `121_HUMAN-H5__lv-12-runner-pushes-up-to.md` | LV-12 runner pushes (up to 3), one focused question each | operator | before each LV-12 run | T120 | the Linux claim; the 15 LV-12 rows stay platform-held | Q-58; Q-66; REQ-ARCH-1306 |
| HUMAN-H6 (seq 122) | `122_HUMAN-H6__lv-14-runner-pushes-up-to.md` | LV-14 runner pushes (up to 3), one focused question each | operator | before each LV-14 run | T120 | Windows refusal evidence (OBS-X4-004) | Q-58; OBS-X4-004; REQ-ARCH-1306 |
| HUMAN-H8 (seq 131) | `131_HUMAN-H8__obs-l4-002.md` | OBS-L4-002: trademark and common-law review of the name | operator | trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit) | the first public release only (never the build) | any publication or name claim | Q-74; Q-68 (Q-15); hand-off §7.5 |
| HUMAN-H9 (seq 132) | `132_HUMAN-H9__obs-l4-003.md` | OBS-L4-003: maintainer and security staffing and the private reporting route | operator | trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit) | the first public release only (never the build) | any publication; the security-contact claim | Q-74; hand-off §7.5 |
| HUMAN-H10 (seq 133) | `133_HUMAN-H10__obs-l6-003.md` | OBS-L6-003: deployment legal scope | operator | trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit) | the first public release only (never the build) | any publication; deployment-scope claims | Q-74; hand-off §7.5 |
| HUMAN-H11 (seq 134) | `134_HUMAN-H11__publication-time-purge-decision-q-60.md` | Publication-time purge decision (Q-60, Q-62; FND-O4-014) | operator | trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit) | the first public release only (never the build) | any publication; the REQ-ARCH-1504 exemptions hold until then | Q-74; hand-off §7.5 and §4.5 item 4 |
| HUMAN-H12 (seq 135) | `135_HUMAN-H12__obs-l4-001.md` | OBS-L4-001: root quorum and approval of signing custody (ADR-32) | operator | trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit) | the first public release only (never the build) | signed releases; C0 checks only an unsigned or test-key manifest | hand-off §7.5; ADR-32 |
| HUMAN-H13 (seq 136) | `136_HUMAN-H13__obs-l3-003.md` | OBS-L3-003: release-gate register row | operator | trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit) | the first public release only (never the build) | any publication the row governs | hand-off §7.5; build-owned-rows.csv |
| HUMAN-H14 (seq 137) | `137_HUMAN-H14__obs-l3-004.md` | OBS-L3-004: release-gate register row | operator | trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit) | the first public release only (never the build) | any publication the row governs | hand-off §7.5; build-owned-rows.csv |
| HUMAN-H16 (seq 138) | `138_HUMAN-H16__dco-sign-off-on-chain-commits.md` | DCO sign-off on chain commits (REQ-PLAT-601 re-homed to the release group) | operator | trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit) | the first public release only (never the build) | any publication; no DCO claim on the chain history (OQ-17 answer) | OQ-17 answer; Amendment 1, A-05 |
| HUMAN-H15 (seq 139) | `139_HUMAN-H15__obs-u2-001.md` | OBS-U2-001: release-gate register row | operator | trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit) | the first public release only (never the build) | any publication the row governs | hand-off §7.5; build-owned-rows.csv |

HUMAN-H8 to -H16 block the first public release only, never the build. Their trigger is GATE-G2, because the first operator-approved public release gate follows a round's live exit. Round 1 publishes nothing ([REQ-ARCH-1210](../2_canonical_spec.md#req-req-arch-1210)).

## The chain

### Round 1 — 2026-11-11 · spine-first round 1: 1a to GATE-LIVE-0, then 1b skeletons
<!-- every row sits under a numbered round banner; mode=extend opens `### Round <n>` and appends under it -->

| # | file | phase | kind | scope | gate |
|---|---|---|---|---|---|
| 1 | `001_HUMAN-H1__round-1-budget-funded.md` | 1a · human | human | Round-1 budget (funded) | operator work (scheduled) |
| 2 | `002_T1__workspace-and-toolchain.md` | 1a · platform | ticket | Workspace and toolchain | — |
| 3 | `003_T2__contracts-scaffold-and-public-api-conventions.md` | 1a · measurement+surfaces | ticket | contracts scaffold and public-API conventions | — |
| 4 | `004_T3__schema-pipeline-digests-identity-types-and.md` | 1a · foundation | ticket | Schema pipeline, digests, identity types and credential patterns | — |
| 5 | `005_T4__confidentiality-and-secrets-checks.md` | 1a · platform | ticket | Confidentiality and secrets checks | — |
| 6 | `006_T5__envelope-outcomes-registry-and-glossary-lint.md` | 1a · foundation | ticket | Envelope, outcomes, registry and glossary lint | — |
| 7 | `007_T6__schema-census-api-reports-semver-and.md` | 1a · measurement+surfaces | ticket | Schema census, API reports, semver and release gates | — |
| 8 | `008_T7__testkit-scaffold-contracts-s0-and-language.md` | 1a · foundation | ticket | testkit scaffold, contracts S0 and language policy | — |
| 9 | `009_T8__package-graph-and-package-rule-gate.md` | 1a · foundation | ticket | Package-graph and package-rule gate | — |
| 10 | `010_T9__contracts-run-seams-and-effect-lifecycle.md` | 1a · foundation | ticket | contracts/run seams and effect lifecycle | — |
| 11 | `011_T10__contracts-accounting-pricing-and-compute-types.md` | 1a · foundation | ticket | contracts accounting, pricing and compute types | — |
| 11a | `011a_T10a__generated-types-name-registered-sources.md` | 1a · foundation | ticket | generated types name the registered sources they contain | — |
| 12 | `012_T11__contracts-authority-seams.md` | 1a · foundation | ticket | contracts/authority seams | — |
| 13 | `013_T12__model-component-and-measurement-seams-contracts.md` | 1a · foundation | ticket | Model, component and measurement seams; contracts docs | — |
| 14 | `014_T13__contracts-harness-control-and-flow-types.md` | 1a · foundation | ticket | contracts harness-control and flow types | — |
| 15 | `015_T14__dependency-admission-and-the-release-age.md` | 1a · platform | ticket | Dependency admission and the release-age floor | — |
| 16 | `016_T15__provenance-feeds-and-install-execution-policy.md` | 1a · platform | ticket | Provenance, feeds and install-execution policy | — |
| 17 | `017_T16__licences-notices-and-governance-artifacts.md` | 1a · platform | ticket | Licences, notices and governance artifacts | — |
| 18 | `018_T17__evidence-model.md` | 1a · foundation | ticket | Evidence model | — |
| 19 | `019_T18__bare-loop-and-seam-fakes.md` | 1a · foundation | ticket | Bare loop and seam fakes | — |
| 20 | `020_T19__standalonekit-and-the-stage-runner.md` | 1a · foundation | ticket | StandaloneKit and the stage runner | — |
| 21 | `021_T20__fixtures-oracles-and-timing-record.md` | 1a · foundation | ticket | Fixtures, oracles and timing record | — |
| 22 | `022_T21__kind-registry-runtime-and-envelope-validation.md` | 1a · run | ticket | Kind registry runtime and envelope validation | — |
| 23 | `023_T22__resolve-a-code-built-plan.md` | 1a · foundation | ticket | Resolve a code-built plan | — |
| 24 | `024_T23__commit-groups-streams-and-storeprofile.md` | 1a · run | ticket | Commit groups, streams and StoreProfile | — |
| 25 | `025_T24__sqlite-store-and-hash-chain.md` | 1a · run | ticket | SQLite store and hash chain | — |
| 26 | `026_T25__run-lease-takeover-maintenance-fence-and.md` | 1a · run | ticket | Run lease, takeover, maintenance fence and migration gate | — |
| 27 | `027_T26__assemble-plan-bound-and-the-census.md` | 1a · foundation | ticket | Assemble, plan.bound and the census | — |
| 28 | `028_T27__knobs-data-only-plans-and-documents.md` | 1a · foundation | ticket | Knobs, data-only plans and documents-yaml | — |
| 29 | `029_T28__delivery-primitives.md` | 1a · run | ticket | Delivery primitives | — |
| 30 | `030_T29__capability-2-and-exec-decomposition.md` | 1a · authority | ticket | capability@2 and exec decomposition | — |
| 31 | `031_T30__policy-1-layers-floor-and-grant.md` | 1a · authority | ticket | policy@1, layers, floor and grant table | — |
| 32 | `032_T31__local-identity-and-the-c0-refusals.md` | 1a · authority | ticket | Local identity and the C0 refusals | — |
| 33 | `033_T32__keystore-custody-module-of-the-sidecar.md` | 1a · authority | ticket | Keystore custody module of the sidecar | — |
| 34 | `034_T33__content-store-and-first-write-encryption.md` | 1a · run | ticket | Content store and first-write encryption | — |
| 35 | `035_T34__canonical-accounting-values.md` | 1a · run | ticket | Canonical accounting values | — |
| 35a | `035a_T34a__documents-yaml-cases-independent-of-machine-load.md` | 1a · run | ticket | documents-yaml cases independent of machine load | — |
| 36 | `036_T35__model-tables-records-and-pricing.md` | 1a · model+compute | ticket | Model tables, records and pricing | — |
| 37 | `037_T36__budgetmeter-and-accountingjournal.md` | 1a · run | ticket | BudgetMeter and AccountingJournal | — |
| 38 | `038_T37__effectgate.md` | 1a · run | ticket | EffectGate | — |
| 38a | `038a_T37a__bounded-test-parallelism.md` | 1a · run | ticket | bounded test parallelism | — |
| 39 | `039_T38__projections-replay-modes-and-inspect.md` | 1a · run | ticket | Projections, replay modes and inspect | — |
| 40 | `040_T39__in-doubt-recovery-procedure.md` | 1a · run | ticket | In-doubt recovery procedure | — |
| 41 | `041_T40__recovery-guards-and-run-close-settlement.md` | 1a · run | ticket | Recovery guards and run-close settlement | — |
| 42 | `042_T41__resumer.md` | 1a · run | ticket | Resumer | — |
| 43 | `043_T42__persisted-waits-and-the-start-up.md` | 1a · run | ticket | Persisted waits and the start-up sweep | — |
| 44 | `044_T43__admission-bound-executionguard-and-envelope-profiles.md` | 1a · run | ticket | Admission bound, ExecutionGuard and envelope profiles | — |
| 45 | `045_T44__modelclient-and-the-wire-backend.md` | 1a · model+compute | ticket | ModelClient and the wire backend | — |
| 46 | `046_T45__model-aisdk-backend-and-the-model.md` | 1a · model+compute | ticket | model-aisdk backend and the model kit | — |
| 47 | `047_T46__sandbox-core.md` | 1a · model+compute | ticket | Sandbox core | — |
| 48 | `048_T47__egress-policy-and-presets.md` | 1a · model+compute | ticket | Egress policy and presets | — |
| 49 | `049_T48__workspace-manifest-and-materialise-effect.md` | 1a · model+compute | ticket | Workspace manifest and materialise effect | — |
| 50 | `050_T49__createauthority-compile-and-enforceability.md` | 1a · authority | ticket | createAuthority, compile and enforceability | — |
| 51 | `051_T50__destroy-ratchet-mac-roots-keystore-kit.md` | 1a · authority | ticket | Destroy, ratchet, MAC roots; keystore kit | — |
| 52 | `052_T51__kernel-loop-driver-core.md` | 1a · harness | ticket | Kernel loop driver core | — |
| 53 | `053_T52__context-events-handles-and-p-transcript.md` | 1a · harness | ticket | Context events, handles and P-transcript | — |
| 54 | `054_T53__instruction-manifest.md` | 1a · harness | ticket | Instruction manifest | — |
| 55 | `055_T54__tool-registry-and-surface-compiler.md` | 1a · harness | ticket | Tool registry and surface compiler | — |
| 56 | `056_T55__decide-and-the-authorization-brand.md` | 1a · authority | ticket | decide and the Authorization brand | — |
| 57 | `057_T56__presets-and-the-three-axes.md` | 1a · authority | ticket | Presets and the three axes | — |
| 57a | `057a_T56a__policy-derived-scopes-in-authority-bodies.md` | 1a · run | ticket | policy-derived scopes in authority bodies | — |
| 58 | `058_T57__approval-stage-a.md` | 1a · authority | ticket | Approval stage A | — |
| 59 | `059_T58__approval-stages-b-and-c.md` | 1a · authority | ticket | Approval stages B and C | — |
| 60 | `060_T59__egress-broker-module-of-the-custody.md` | 1a · model+compute | ticket | Egress broker module of the custody+broker sidecar | — |
| 61 | `061_T60__secret-broker.md` | 1a · model+compute | ticket | Secret broker | — |
| 61a | `061a_T60a__load-tolerant-whole-tree-bounds.md` | 1a · run | ticket | load-tolerant bounds for whole-tree checks | — |
| 62 | `062_T61__macos-sandbox-backend.md` | 1a · model+compute | ticket | macOS sandbox backend | — |
| 63 | `063_T62__policyauthoring-and-approvalmediator.md` | 1a · authority | ticket | PolicyAuthoring and ApprovalMediator | — |
| 64 | `064_T63__revalidate-and-resume-time-authority.md` | 1a · authority | ticket | revalidate and resume-time authority | — |
| 65 | `065_T64__kernel-admission-and-budget-enforcement.md` | 1a · harness | ticket | Kernel admission and budget enforcement | — |
| 65a | `065a_T64a__kernel-authority-and-sandbox-wiring.md` | 1a · harness | ticket | kernel authority and sandbox wiring | — |
| 66 | `066_T65__kernel-loop-control.md` | 1a · harness | ticket | Kernel loop control | — |
| 66a | `066a_T65a__lint-and-format-toolchain-and-reformat.md` | 1a · platform | ticket | lint and format toolchain, reformat and style guide | — |
| 66b | `066b_T65b__lint-fixes-contracts-authority-sandbox-egress-model.md` | 1a · platform | ticket | lint fixes: contracts, authority, sandbox, egress, model | — |
| 66c | `066c_T65c__remaining-lint-fixes-and-the-lint-gate.md` | 1a · platform | ticket | remaining lint fixes, and the lint gate on the whole tree | — |
| 67 | `067_T66__context-assembler.md` | 1a · harness | ticket | Context assembler | — |
| 68 | `068_T67__assembly-budgets-needs-and-notices.md` | 1a · harness | ticket | Assembly budgets, needs and notices | — |
| 69 | `069_T68__tool-intake-and-output-pipeline.md` | 1a · harness | ticket | Tool intake and output pipeline | — |
| 70 | `070_T69__built-in-coding-tools-tools-kit.md` | 1a · harness | ticket | Built-in coding tools; tools kit | — |
| 71 | `071_T70__labels-flow-facts-and-content-release.md` | 1a · authority | ticket | Labels, flow facts and content release | — |
| 72 | `072_T71__data-governance-erase-redact-export-restore.md` | 1a · run | ticket | Data governance: erase, redact, export, restore | — |
| 73 | `073_T72__ledger-suite-closure-kit-invariant-checker.md` | 1a · run | ticket | Ledger suite closure, kit, invariant checker and byte scan | — |
| 74 | `074_T73__effects-kit-and-crash-matrix.md` | 1a · run | ticket | Effects kit and crash matrix | — |
| 75 | `075_T74__authority-kit-docs-and-approval-tests.md` | 1a · authority | ticket | Authority kit, docs and approval tests | — |
| 76 | `076_T75__compaction-chain.md` | 1a · harness | ticket | Compaction chain | — |
| 76a | `076a_T75a__state-manifest-fold-and-state-pres-1.md` | 1a · harness | ticket | state manifest fold and the STATE-PRES-1 battery | — |
| 77 | `077_T76__summariser-role-state-manifest-context-kit.md` | 1a · harness | ticket | Summariser role, state manifest; context kit | — |
| 77a | `077a_T76a__summariser-role-and-compaction-charging.md` | 1a · harness | ticket | summariser role, compaction usage and charging | — |
| 78 | `078_T77__engine-protocol-and-registry.md` | 1a · harness | ticket | Engine protocol and registry | — |
| 78a | `078a_T77a__budget-warned-tripped-and-released-kinds.md` | 1a · run | ticket | budget emits the warned, tripped and released kinds (spec Amendment 2) | — |
| 79 | `079_T78__kernel-durability-and-resume.md` | 1a · harness | ticket | Kernel durability and resume | — |
| 79a | `079a_T78a__resume-unpark-methods-and-store-kill.md` | 1a · harness | ticket | engine resume and unpark methods, the store SIGKILL case and the no-Harness-store check | — |
| 80 | `080_T79__engine-c0-methods.md` | 1a · harness | ticket | Engine C0 methods | — |
| 81 | `081_T80__c0-extension-trust-rules.md` | 1a · harness | ticket | C0 extension trust rules | — |
| 82 | `082_T81__agent-skills-instructions-kit.md` | 1a · harness | ticket | Agent Skills; instructions kit | — |
| 82a | `082a_T81a__instructions-kit-matrix-and-docs-page.md` | 1a · harness | ticket | the instructions kit, the Agent Skills conformance matrix and the docs page | — |
| 83 | `083_T82__tools-mcp-stdio-client.md` | 1a · harness | ticket | tools-mcp stdio client | — |
| 83a | `083a_T82a__macos-sessions-and-tools-mcp-kit.md` | 1a · harness | ticket | the macOS backend's stdio session, the real-sandbox MCP test and the tools-mcp kit stage | — |
| 83b | `083b_T82b__context-kit-s3-shards.md` | 1a · harness | ticket | the context kit's S3 in parallel shards, in CI-11a's child and the package suite | — |
| 83c | `083c_T82c__tools-mcp-kit-and-packed-loop.md` | 1a · harness | ticket | the tools-mcp kit, krn-221's member kits and the packed-tarball loop | — |
| 84 | `084_T83__erase-coordinator.md` | 1a · authority | ticket | Erase coordinator | — |
| 85 | `085_T84__retention-defaults-and-the-generation-gate.md` | 1a · authority | ticket | Retention defaults and the generation gate | — |
| 86 | `086_T85__c0-local-deployment-validation.md` | 1a · platform | ticket | C0 local deployment validation | — |
| 86a | `086a_T85a__deployment-kit-docs-and-transcript-template.md` | 1a · platform | ticket | the deployment kit, its adopter, packed loop and indexed example, the docs page and the topology-transcript template | — |
| 87 | `087_T86__measurement-records.md` | 1a · measurement+surfaces | ticket | Measurement records | — |
| 88 | `088_T87__task-contract-and-the-test-command.md` | 1a · harness | ticket | Task contract and the test-command validator | — |
| 88a | `088a_T87a__verdict-records-and-kernel-binding.md` | 1a · harness | ticket | the verdict records and the kernel's binding of the completion gate: the two verify verdict kinds in the gate's drafts, the token's head, commit first, the terminal-run refusal, offline scores, deps.completion and the completed summary, and the task-state fold's S6 | — |
| 89 | `089_T88__strategies.md` | 1a · harness | ticket | Strategies | — |
| 90 | `090_T89__verification-integrity-verify-kit.md` | 1a · harness | ticket | Verification integrity; verify kit | — |
| 90a | `090a_T89a__protected-oracle-custody-and-docs-page.md` | 1a · harness | ticket | the protected oracle and its tamper case, verification content custody, the tampered-evidence and outside-the-executor oracle controls, the kit's protected cases and the verify docs page | — |
| 91 | `091_T90__kernel-composition-closure.md` | 1a · harness | ticket | Kernel composition closure | — |
| 91a | `091a_T90a__restore-any-command-path.md` | 1a · harness | ticket | K1's `any` restored (operator, addendum 17): `any` in the strategy tools vocabulary with `non-exec` kept and deprecated; the run's command handle for an `any` strategy only under a placement admitted with enforcement, its first exec call refused otherwise, at start and at resume; `tool-loop` and `verify-retry` declaring `any` | — |
| 91b | `091b_T90b__acceptance-fixtures-and-vector-index-check.md` | 1a · harness | ticket | the kernel's and tools' deterministic C0 acceptance fixtures (one coding case with one eval and a tiny-budget run; a coding run through the built-ins with one stdio MCP call and a hard-stopped shell timeout), the no-vector-index CI check and REQ-KRN-446's Linux record | — |
| 92 | `092_T91__sandboxed-verifier-and-scoring-runs.md` | 1a · measurement+surfaces | ticket | Sandboxed verifier and scoring runs | — |
| 93 | `093_T92__local-task-runner-evals-kit.md` | 1a · measurement+surfaces | ticket | Local-task runner; evals kit | — |
| 93a | `093a_T92a__evals-kit-docs-and-adoption-example.md` | 1a · measurement+surfaces | ticket | the evals kit completed over the local-task runner's construction (S2's bare-loop adopter over T92's fakes, S3 running T86's, T91's and T92's cases by name, S4 a knob case per configuration key, S6 bound to LV-01 over the leg's own seams), the full adoption example `examples/evals/local-task.ts` run from `score.ts`, the evals docs page, and the closes of D-T86-2 and D-T92-4 | — |
| 94 | `094_T93__default-coding-definition-data.md` | 1a · measurement+surfaces | ticket | Default coding definition data | — |
| 94a | `094a_T93a__verification-binding-and-sdk-docs.md` | 1a · measurement+surfaces | ticket | the published coding definition's verification binding (the task contract from the definition's `verify.stopOn`, its `tests-pass` component and `verifyRetry`'s resolved `maxRounds`, with U2:154's policies as data and the test command outside the plan digest; verify's pairing at compile, which refuses a definition missing its required verification before any run) and the conversation definition, labelled `not-run` apart from verified results in a tooling run test over `commandWorld`; and the `sdk` docs section for the default definition, its values and its debt records | — |
| 94b | `094b_T93b__code-identity-strategy-id.md` | 1a · run | ticket | the code identity's strategy id as a component id (D-T78-3): `heniochos/code-identity@1`'s `strategy.id` takes `kernel.strategy.bound@1`'s grammar in place, and a tooling test resumes a kernel run bound to T88's `toolLoop` through T41's resumer over the real ledger (memory and SQLite), its takeover committing the kernel's code identity while a changed strategy binding is refused `resume_code_mismatch` | — |
| 95 | `095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md` | 1a · measurement+surfaces | ticket | sdk, LiveCoreComposition and the sidecar entry point | — |
| 95a | `095a_T94a__sidecar-entry-and-policy-reader.md` | 1a · measurement+surfaces | ticket | the custody+broker sidecar entry point (SD-182): one orchestrator child hosting T32's custody module and T59's broker module on one IPC channel, one run's broker at a time for the child's life, the broker's secret source bound to custody's read inside that process and to the values the env-import intake passes in, both ports failing closed when the child dies, and the placement table that keeps every authority-bearing component outside every sandbox profile; the per-run custody report as `secrets.bindings.bound` revision 2, an additive `contracts` source recorded by egress's `bind`, with zero bindings or more, so that every composed run states it at admission (D-T32-5); and the compositions' one policy-file reader (OQ-21; SD-200): the operator and user policy files, JSON as data or YAML through the injected `documents-yaml` parser, passed to `createAuthority` as `policy@1` data | — |
| 95b | `095b_T94b__live-core-assembly-and-start-order.md` | 1a · measurement+surfaces | ticket | the `LiveCoreComposition` assembly over public exports only, with six of §3.2's fields bound to their kinds (the in-process engine; the `anthropic-messages` model client over `model-aisdk` with a brokered handle only; the macOS sandbox per run; one SQLite store per scope; T94a's sidecar as the custody child and the minimal broker), `eval` left to T94i; start-up through T85's supervisor, custody then the store then the engine, with no store or engine while custody is not ready and custody's loss failing the gate closed (D-T85-3); the production host port, with the implementation digests from the installed release (T94 ruling 2); and the macOS backend's wiring into each run's sandbox on real `sandbox-exec` (D-T61-4) | — |
| 95c | `095c_T94c__composed-run-start-and-admission.md` | 1a · measurement+surfaces | ticket | the composed coding run's start: `context/compact@1`'s strategy filler admitted through compose by the catalogue's slot contract (D-T94-4); the composed run started from `sdk` over `createLiveCoreComposition` (T94's compile with the host port's implementation digests, compose's plan binder and `assemble` over `definitionComponents`, the kernel from `createKernelFromAssembly`, over SQLite); the composed components' instance-bearing producers (REQ-RUN-216's composed binding); the run admitted through `createAuthority` over `sandbox(request)`, with the definition's mode as its selection (D-T56-5) and the egress check bound to `checkEnforceability` (D-T49-4); the decision point built from the run's authority as its `decide` and its effect gate's, its guard as the sandbox's authorizations (D-T55-6); the sandbox recorder on the run's part sink with `sandbox.probe.recorded` and `sandbox.session.created` stated (D-T46-7), and the materialise hook (D-T48-3); the completion gate's pairing as the kernel's factory (D-T87a-6, D-T89-5); and the imported-secret refusal on the composed run (D-T61-4) | — |
| 95d | `095d_T94d__tools-plane-and-model-ports.md` | 1a · measurement+surfaces | ticket | the composed run's tools plane: the kernel's `ToolPlane` over `tools`' intake, `dispatch`, the built-ins' executor and the run's effect gate, `tools.call.rejected`, the stored previews and the registry (D-T68-5); the final-output check bound to `createOutputCheck` (D-T68-5, D-T65-5); the built-ins as `definitionComponents`' `tools` filler on the permit's handle, with the spill seam's `bind` refusing until T94e's revision, and the dispatch marker's precondition (D-T69-5); a kernel-stopped call settled with the kernel's applied stop, and the stop signal passed to the effect gate's `dispatch` (D-T90b-5, D-T69-6, D-T65-5); the model client's per-run `content` and `identify` and the call recorder over `model`'s draft builders, with the request body captured (D-T44-8); the decision point from the run's authority (D-T55-6, D-T87a-6) and the real-`sandbox-exec` case with the imported-secret refusal (D-T61-4), T94c's two cuts; and D-T64a-1's remaining composed cells, HOST-03d's joint observation and D-T90a-2's command path, on real `sandbox-exec` | — |
| 95e | `095e_T94e__spend-and-secret-bindings.md` | 1a · measurement+surfaces | ticket | the composed run's spend and its secret bindings at admission: the run's meter over the ledger-backed accounting journal on the scope's SQLite store, its account funded per T77a's rule, the guard with the 0.8 warn fraction, and the validator's budget admission (D-T36-6, D-T77a-1); the request's admission bound from `model`'s estimate and the tariff as a typed input, so `default@1`'s enforced `cost_usd` refuses a run with no tariff (REQ-KRN-114); each run's broker over T94a's sidecar, one run at a time, with the client's admission-time deps (`append`, `keyed`, `content`, `compileBindings` before `load`, `fingerprints` before the compile, and the model placement's `load` and `mint`; D-T59-5); the custody report record, T94a's deliverable 4 and AC4, with revision 2 of `secrets.bindings.bound` on every composed run at admission (D-T32-5); `effects.effect.settled` revision 2, the spill binding, in place of T94d's `spill_unrecorded` refusal (D-T69-5); `effects.effect.intended` revision 2, a permitted call's durable preview (D-T68-5); the run's model route and handle built lazily over that `mint`; and the fingerprint refusal on the composed run (D-T61-4) | — |
| 95f | `095f_T94f__composed-run-resume-and-takeover.md` | 1a · measurement+surfaces | ticket | the composed run's resume: T41's resumer over the real store through the composition's port, with the run's effect gate, compute fence and revalidator over the taken-over writer, the header's producers carried and the resume projections refolded (D-T78-4, D-T63-3, D-T87a-6, D-T89-5, D-T94c-1); the writer's hand-over, which rebinds what `opened` binds and what T94e's `createRun` wrap binds (the broker's restart with `appended`, the model placement's `load` and `mint`, the route, the lazy handle and the account); each run's grant set recorded in an additive `authority.grants.bound` revision, and a resumed run's authority reopened from the ledger alone, a pre-revision run refused `schema_version_unsupported`; every command under its run's own holder generation, read from the ledger, the taker's after a takeover, through `sandbox`'s macOS `resume`, with the request's caller-given fence removed; a changed definition refused by T41's code check before the takeover; a run refused again at its hand-over released and left open; each run's mediator and revalidator built by one builder, and the decision contexts from `mediationContext`, with `hitl` bound to `longHitl` and `residualsOf` surfaced (D-T62-4, D-T56-5, D-T55-6's `current`); T84's generation gate before every resume and as the start-up sweep's (D-T84-5); the placement reattached with its materialised fact served, the probes and the completed calls' usage (D-T48-3, D-T90a-2, D-T77a-1); a fresh run's lease released after a recorded stop; and the re-executed edit, the refolded spill handle, the journal's takeover history and revision 2 on a resumed run (D-T69-5, D-T36-6, D-T59-5) | — |
| 95g | `095g_T94g__context-plane-and-instructions.md` | 1a · measurement+surfaces | ticket | the composed run's context plane: the kernel drives the plan's compaction chain at K1's points (the implicit directive before each model step, the `compact` directive, row 8's overflow retry and its limits, the summariser's call under purpose `compaction` over its extracted model-call path, INV-K2-1 and INV-K2-2) and awaits its message projection, through its allowed `context` edge (D-T75-3, D-T76-3); the projection is the plan's assembler over the run's P-transcript, built in the shared `buildRun`, with a spilled handle printed only after its binding commits (D-T66-5, D-T69-5); each assembled request recorded as `model.call.requested` revision 2 with its stored assembly and chunks, through an additive `model` builder, its `adapter.kind` admitting `model-aisdk`'s kind (D-T66-5); the chain and the real state port bound from the plan; the run's instruction set compiled through the host port and committed before first use, and rebound by `resumeInstructions` on a resume, so the `compact` and `instructions` instances' events carry their ids (REQ-RUN-216); and a resumed run's projection refolded from the transcript (D-T78-4) | — |
| 95g | `095g_T94g.1__context-plane-composition.md` | 1a · measurement+surfaces | ticket | the composed run's context plane, its composition half, cut from T94g at the package boundary (worker ruling 1 for T94g): the message projection is the plan's assembler over the run's P-transcript, built in the shared `buildRun` and awaited by the kernel, with a spilled handle printed only after its binding commits (D-T66-5, D-T69-5); each assembled request recorded as `model.call.requested` revision 2 with its stored assembly and chunks, through an additive `model` builder, its `adapter.kind` admitting `model-aisdk`'s kind (D-T66-5, D-T44-8); `KernelDeps.compaction` bound from the plan, the chain with the real state port, the observation, the summariser's request and the state check, the summary applied from its text (D-T75-3, D-T76-3); the run's instruction set compiled through the host port and committed before first use, and rebound by `resumeInstructions` on a resume (REQ-RUN-216); a resumed run's projection refolded from the transcript (D-T78-4); and each earlier step's text, tool calls and paired tool results, every rejected call's typed error among them, in the body the model receives: the response stored through an additive `model` export, the composed plane's `ToolPlane.rejected` recording the calls the kernel rejects itself, and `context`'s fold and `requestParts` answering and pairing every call by its ordinal (ruling 0 for T94g.1) | — |
| 95h | `095h_T94h__engine-over-the-real-store.md` | 1a · measurement+surfaces | ticket | the composed engine: the in-process engine's four seams bound at the engine role's start over the store, the supervisor's gate and the host's local identity (D-T79-8), with `launch` asking the gate's `admit` (D-T85-3) and one live composed run across every driver; the definitions store's C0 reading; the run submission's durable receipt, its operation and request commitment on `ledger.run.created@2` through `createRun`'s options (D-T77-4); the router's credential wrapper, `drop` and the closed-session check (D-T79-6), D-T85-3's `verify` clause routed to round 2; the input port and T63's recovery operations behind `runs/cancel` (D-T65-5, D-T63-3); the approval methods over each run's mediator with an empty listing, the content read, the runs listing, the wake-up and the streams' frames; and the `runs/resume` and `runs/unpark` handlers over `resumeComposedRun`, with `composedSweeper` at the engine's start (D-T84-5's handler clause) | — |
| 95i | `095i_T94i__eval-path-and-census.md` | 1a · measurement+surfaces | ticket | the composed run's eval path and the `sdk` S0 stage: `LiveCoreComposition`'s seventh field, `eval`, binding evals' local-task runner over the composed engine and store, each trial scored in a separate scoring run (§3.2); the scorer's bindings: each scoring run opened through the store's run creation with the subject's terminal as its cause and the verifier's grants record in its header, the verifier admitted unattended in a placement and profile of its own through one narrow `evals` member, with the case's own instrument bytes and a fresh workspace per attempt, and each subject's writes to the protected instruments forbidden (D-T91-5); the runner's: each subject started through the engine's `launch`, its case found from the operation id, on a fresh workspace holding the case's files and its readable, write-protected tests, its in-loop `tests-pass` running the case's `tests.command`, its task keyed in the store, reads woken by commits (D-T92-3); and `sdk`'s S0 stage through T19's `staticStage` | — |
| 95j | `095j_T94j__broker-gates-and-approval-flows.md` | 1a · measurement+surfaces | ticket | the broker's run-time gates and the approval flows on the composed run: the `EgressDecider` over the run's decision point, its context provider, content port and recorded decision, and an egress `ask` answered by the approval flows, its proposing step presented through an index of the run's records and its approved grant pushed as a recorded policy version before a retry passes (D-T59-5; REQ-SEC-420, REQ-SEC-421); `load` and `mint` at each tool placement's dispatch and `revoke` at its settle, and the reflection revocation recorded through REQ-SEC-447's `secrets.*` kinds (D-T59-5); the decide-time ask's record, a kernel-denied call's recorded answer, the kernel's approval waits and timer, stage A through each run's mediator with its other deps, `channel` and `proposed`, policy authoring, and stages B and C with the dispatch marker's hook (D-T55-6, D-T57-5, D-T58-5, D-T62-4, D-T65-5, D-T94g.1-1); `resumeApprovals` and the resumed run's refold at a restart, and the answer case over the engine's approval methods (D-T63-3, D-T78-4, D-T79-8, D-T79-6); strong verification, with the oracle's own placement in the run's admission and a case on real `sandbox-exec` (D-T89a-4); and the gates re-bound at a resumed run's restart | — |
| 95j | `095j_T94j.1__broker-run-time-gates.md` | 1a · measurement+surfaces | ticket | the broker's run-time gates on the composed run, cut from T94j at its plan check by worker ruling 1 for T94j: the `EgressDecider` over the run's decision point with T94j's requirements capture, bound late on each run's broker connection, its decision recorded before the verdict (D-T59-5; REQ-SEC-421); an egress `ask` answered by T94j's approval flows, its proposing step in T94j's index and resume fold through `egress`' one additive effect builder, stage B called on its approved answer, its grant pushed as a recorded policy version before a retry passes (REQ-SEC-420); `load` and `mint` at each `exec` dispatch after its marker, under the dispatch's gate ordinal, and `revoke` at its settle, with the tool placement's bindings at admission (D-T59-5; REQ-SEC-424, REQ-SEC-447); the reflection revocation through REQ-SEC-447's `secrets.*` kinds; and these gates re-bound at a resumed run's restart. Strong verification moved on to T94o at this insert | — |
| 95k | `095k_T94k__instruction-set.md` | 1a · measurement+surfaces | ticket | the composed run's instruction set, split from T94k's first draft by ruling 2 for T94k: each run's instruction set compiled in its `createRun` wrap through the host port's files reader, after a declared workspace's materialisation, which one `context` fold rule keeps out of the transcript, its bound files committed with the stored set through one `ledger` capture option and the set's children in `instructions`, `instruction.discovered` before the kernel's loop under the `instructions` instance, a missing root refused before any model call, and the filler the run's set holder with `.fillers` removed (D-T66-5, D-T94g.1-1; REQ-RUN-216); and the rebind on a resume through `resumeInstructions`, refusing `instruction_not_bound` (D-T78-4). Trust and MCP follow as T94k.1, skills and the static prefix as T94k.2, and the `sdk` census as T94k.3 | — |
| 95k | `095k_T94k.1__trust-and-mcp.md` | 1a · measurement+surfaces | ticket | the composed run's trust and MCP: one narrow `kernel` member, the late admission, awaited on a fresh run after `openTurn` and before its first model step, whose refusal ends the run `refused/unsupported_requirement` or `refused/budget_insufficient` by the kernel's admission facts; the admission journal and `buildRun`'s `{ part: "trust" }`, the principal's admissions reconciled at each admission, the reader into `tools-mcp`, the resolver, the install and admission-store checks (D-T80-5, less its load-facts clause and `binding.trust`); each stdio MCP server in its own admitted `mcp-stdio` placement, the first beside the `exec` one, started as one gated effect under a decided authorization, its credentials minted by the broker's `mint` at its start and revoked at its close, before the terminal, never per call, its tools on the run's first surface, a required server's failure refusing the run, and a resume naming a required server refused before its takeover (D-T82-4, less its refresh clause); skills, the static prefix and MCP list changes are T94k.2's, directly after, the resumed run's reconnection T94n's and the plan's trust binding T94o's | — |
| 95k | `095k_T94k.2__skills-and-static-prefix.md` | 1a · measurement+surfaces | ticket | the composed run's skills, static-prefix admission and MCP list changes, cut from T94k.1's draft by ruling 4 for T94k.1: one skills loader over the host files reader, T94k.1's trust reader, a digest resolver over T94k.1's path-only one for a selection named by path, and a session check; the catalogue built in the `createRun` wrap and joined to the instruction compile through `RunSetChannels`, so `instruction.discovered` binds its version, with its index in the context tier; an explicit invocation from principal input, its auth session resolved to the credential the engine holds and authorized for `runs/send`'s call, its body once as untrusted `skill_loaded` content; a resource read as a `pure` model tool call joining the surface at the first activation through a later join, confined to the admitted tree, digest-checked and path-safe; the load facts under `trust`; a refused skill's input as keyed content, its record a REC.2 row; the catalogue and its index rebuilt after a resume's takeover (D-T81-5 less its script clause, D-T81-4, D-T80-5's load facts); the static-prefix admission in T94k.1's late admission, bound on every run (D-T67-3's `sdk` binding less its notice); each later surface recorded before the next request with its `refresh_prefix` edit and install check, T94k.1's MCP connections refreshed and their summaries appended (D-T82-4's refresh clause). A script's execution, with the `instructions` export and its `authority` change, goes to a later insert, so `skill.script` is on no surface until then; the budget notice goes to T94o. It changes no part but `sdk`. The `sdk` census follows as T94k.3 | — |
| 95k | `095k_T94k.3__sdk-census.md` | 1a · measurement+surfaces | ticket | the `sdk` census, moved from T94k by ruling 5 for T94k: `packages/sdk/test/census.ts` runs compose's census once per shipped cell (the reference agent, A1, A3 and the conversation definition) through the start's own code, by one typed census option in `sdk`'s assembly class that takes compose's assembly and instrumented seams, each of the five `RunEnv` seams the kernel calls receiving a call, one oracle per kind over the run's committed facts, every registered entry with a production call site, and each cell's component list equal to its census rows (D-T94-3's census part; D-T26-1's fixture half), 49 composed runs in one 60 s gate child, never raised; T94k's bypass-mutant case; krn-224's conversion, a real-tree case over every composition carrying a census, committed before the census; and REQ-DX-330's close at fixture, its LV-11 leg T106's | — |
| 95l | `095l_T94l__content-release-and-governance.md` | 1a · measurement+surfaces | ticket | content release and data governance on the composed build: one release authority over T70's `createContentRelease`, on the engine's guarded identity, for the engine's `content/export` with the principal's own credential, shared with governance, a plaintext export refused until T94l.1 (D-T79-8's release clause, D-T79-6's credential on the release, D-T70-8's release clause); an explicit export configuration, none by default (D-T79-8's export clause; REQ-POS-215); each export recorded with its destination in T71's provenance index through one new `ledger` export in `governance.ts` (D-T79-7); T71's governance over custody's per-scope ports with keystore's `erasureAppliedBody` and the held run's cancel, and T83's erase coordinator with the export reservation, exposed for T95's flows (D-T71-6, D-T83-3, D-T50-4's `erasureBody` clause); flow facts, secret use and the disclosure gate to T94l.1, D-T84-5's `authorize` and restore ports to T94m | — |
| 95l | `095l_T94l.1__flow-facts-and-secret-use.md` | 1a · measurement+surfaces | ticket | flow facts, disclosure budgets and secret use on the composed run, cut from T94l by ruling 2 for T94l: one `createFlowFacts` per run, its records through the handed writer, each model request's segments bound once per ref and joined into its context fact at the recorder's `requested`, before the request is sent, a refused binding ending the run before dispatch (D-T70-8's flow-fact and segment clauses); a resumed run's facts rebound in the resumer port's `finish`, each root bound then recovered (its rebind clause); budget's disclosure gate before a plaintext export's `open`, on the owning run's meter or a held run's own, with the plaintext export's cases, by ruling 3 for T94l (its disclosure clause; REQ-SEC-716); `checkSecretUse` on T94j.1's decider through two new `egress` exports, a factory with the check injected whose credentialed effect carries the binding's `secret.use` requirement and a builder extending `egressEffect`, both replaced at `EGRESS_BUILD`, so a missing grant denies or asks and a failed check denies the miss (its decider-path clause; a permitting credentialed route, the model route among them, injects with no check, for REC.2 and LV-05); no test-only grant in a production default; T94k.3's census entries and timing under its cap | — |
| 95m | `095m_T94m__lease-gate.md` | 1a · measurement+surfaces | ticket | the broker's lease gate on a fresh composed run, REQ-SEC-413's lease gate and fail-closed refusal: the lease log in the sidecar child over budget's `LeaseBroker`, its grants reserved on the run's meter in the orchestrator through the entry's frames (D-T59-5's `leases`; REQ-OBS-319); `estimate` in the child by one additive `model` export over a request body and one additive `budget` export for its account vector; the client's `renew` by one additive `budget` export that sizes each lease by S4:471 and grants it through a `LeaseBroker.grant`-shaped function, every lease settled at the run's close; the composed model route through the real broker, failing typed without it (REQ-SEC-418); the custody facts and D-T84-5's ports to T94m.1, the turn and the interrupt to T94m.2, a resumed run's lease gate to T94n | — |
| 95m | `095m_T94m.1__custody-facts.md` | 1a · measurement+surfaces | ticket | the custody facts, cut from T94m before review by ruling 3 for T94m and narrowed by ruling 3 for T94m.1: D-T50-4's five `keystore.*` kinds stated in T94c's form for D-T46-7 (one additive `contracts` group registered last, `kind-fields.json` entries, `keystore` draft builders) and recorded from custody's values on a custody control stream before each call answers, through one recorder over the `keystore()` field and every port `CustodyStart.scoped` returns, each fact once and an erase's facts before its `ledger.erasure.applied`, every recorded operation refused on a store in recovery hold; no production path writes `keystore.restore.applied` until T94m.3 binds the restore ports; the held store's lane, D-T84-5's `authorize` and restore ports and the test-only identity are T94m.3's | — |
| 95m | `095m_T94m.2__turn-and-interrupt.md` | 1a · measurement+surfaces | ticket | the turn, the refusal count, the turn interrupt and the in-flight stop, cut from T94m before review by ruling 6 for T94m: REQ-SEC-413's count per participant and turn, the model placement's turn pushed at each turn's opening and awaited before its first model request (D-T59-5's `turn`; the `exec` placement's push is T94n.1's, by ruling 2 for T94m.2); one narrow `kernel` member that interrupts the named open turn and no later one, recording only what it stopped, with every proposed call answered and the run left open, but ended `failed/budget_unpriced` where an enforced `cost_usd` meets a cut call, bound to the broker's third same-reason refusal (D-T59-5's `interrupt`; REQ-KRN-122); a cancel's or a host stop's precedence over an aborted call's `budget_unpriced`, the call still charged at its bound (D-T94h-1); `kernel` 0.12.0; a resumed run's to T94n | — |
| 95m | `095m_T94m.3__retention-ports-and-held-store.md` | 1a · measurement+surfaces | ticket | the held store's lane and D-T84-5's ports, cut from T94m.1 before review by ruling 3 for T94m.1: one more condition in `ledger`'s hold lane admitting a restore's `keystore.restore.applied`, and only it, on the held store's own control stream (form (b), ruling 0 for T94m.1), with T94m.1's held-store refusal narrowed for a restore; T84's `authorize` for `data.policy` over the engine's guarded identity, refusing every policy change, the recovery hold and its release at C0, and the restore ports through T94m.1's recorder for a store restored with one optional `LiveCoreDeps` input, proven under T94l's test-only identity extended to `data.policy` in test support (D-T84-5; worker ruling 1 for T94l), T94l's refusals not flipped; T107's two checks in AC3 and AC4 later-phase by the operator's answer, on the follow-up row D-T94m.3-1 | — |
| 95n | `095n_T94n__resumed-placement-and-re-executions.md` | 1a · measurement+surfaces | ticket | the resumed placement and its re-executions, the T94n split's first unit (`plan-r2.md`, by ruling 2 for the split): the `exec` placement re-attached to its own recorded session at the taker's generation, with `run` from the stream (D-T94f-2; ADR-321 decision 17); the action table's three executes in place of T94f's refusals, materialise's `rematerialize` (D-T48-3), the built-ins' re-executed edit (D-T69-5) and the test command's re-execution over one additive `verify` export (0.4.2), each command carrying the authorization recovery's revalidation minted (ruling 2 for T94n); AC3's re-dispatch with the revoked-grant denial, the open materialisation's `recovery_required`, the checkpoint case and T94f's mutants list; the run's one admission moved into the hand-over, its refusal T94f's refused hand-over (ruling 4 for T94n); the stand-in read-back and the unfenced repeat cut to T94n.3 (ruling 2 for T94n), the resumed lease gate, with the host-stop lease and the pinned lease id, to T94n.9 (ruling 3 for T94n), and the resumed turn's push and `interrupt` binding to T94n.1a (ruling 4 for T94n) | — |
| 95n | `095n_T94n.1__hand-over-and-rebuilds.md` | 1a · measurement+surfaces | ticket | the hand-over and its rebuilds, the T94n split's second unit (`plan-r2.md`, by ruling 2 for the split): D-T94f-2's AC5 cases over the composed run (a completed call charged its recorded usage and a cut-off one released at its bound, `egress.journal.gap` first after an unclean broker end, the spill handle refolded to `out:2`) and AC3's three hand-over cases (the crash-reconstructed stop, the refused hand-over answered by T94n's port catch with the lease released and the run left open, a resumed `any` run with no probe report refused at its first command-path call), no case stopped inside the kernel finding's window (T94n.2a's); the resumed run's MCP reconnection with authority reopened over the server placements (T94k.1's cut 4 with R21) and its servers closed with the resumed run, replacing ADR-321 decision 16's fail-closed resume, a required server's failed reconnection refusing the resume with the lease released and the run left open; the resumed run's flow facts rebound through `authority`'s `bind` and `recover` (D-T70-8), replacing ADR-326 decision 7's interim; D-T94m.2-1 with its fifth path and T94m.2's `exec` turn push cut to T94n.1a (ruling 1 for T94n.1) | — |
| 95n | `095n_T94n.1a__turn-pushes-and-unanswered-calls.md` | 1a · measurement+surfaces | ticket | the turn pushes and the unanswered calls, cut from T94n.1 before review by ruling 1 for T94n.1, with T94n's resumed turn by ruling 4 for T94n: D-T94m.2-1's five paths (a step deadline, a call deadline's retry, a host stop, a resume of a completed call, an overflow finish's retry) closed in `context`'s P-transcript fold, a completed response withdrawn when its step closes `error` or its call is retried (form A, ruling 1 for T94n.1a: `context` 0.8.0, `kernel`'s and `sdk`'s ranges `^0.8.0`, `kernel` otherwise test-only), with the recorded-run oracle's C8 passing such a withdrawn response only (ruling 2 for T94n.1a); the `exec` placement's turn pushed at each dispatch and awaited before its `mint` (ADR-331 decision 3); a resumed run's writer observed, its kept open turn pushed directly after T94n's admission inside `recover`, and `interrupts` bound on the resumed handle (ADR-331 decision 12's interim ended), with no case inside the kernel finding's window (T94n.2a's) | — |
| 95n | `095n_T94n.1b__custody-loss-fails-closed.md` | 1a · measurement+surfaces | ticket | the composed host's custody loss failing closed for sealed content, a security fix in landed code outside the T94n split (the custody diagnosis): every keystore port of a custody start reaching the child through one view of the sidecar's channel, severed on the child's `exit` or `disconnect` (the diagnosis's form (i)) and when the connection's `call` or `verify` rejects (a loss the gate marks), so each held key is zero-filled before `degraded`, a later send refuses `custody_unavailable` at once and a late reply's keys are zero-filled; `engine-access.test.ts`'s watched case asserting its one child and waiting on custody's role; `sdk`'s `roles.ts` only, no export and no `keystore`, `deployment` or `ledger` change; form (ii) and `keystore`'s own `exit` subscription not taken | — |
| 95n | `095n_T94n.2__resumed-approvals-and-parked-runs.md` | 1a · measurement+surfaces | ticket | the resumed approvals and the engine's parked runs, the T94n split's third unit (`plan-r2.md` § 3, by ruling 2 for the split): F3, the `effects` fold taking an approval's binding from its decision record's committed `approval.binding`, never the request's `requirementDigest` (`effects` 0.5.4, a patch), with a resumed run's answered approval dispatched, an approve through the gate's `answer` and T94n's executes and a deny through the waits' answer; F6 with T94j.1's restart dispatch (D-T94j-1); one write form for an engine method that writes to a run holding no lease (a takeover through the composition's resumer, the write through the taken-over writer, then the run's own hand-over or close), ruled as drafted before review by the coordinator's ruling 1 for T94n.2, serving F7's answer with T94j.1's egress resume case, and a parked or suspended run's `runs/cancel` through `Resumer.cancel` with its reason captured after the takeover; the ordinal case over T94n's re-attach; T63's recovery operations built per run (D-T94h-1's cut 2; D-T63-3); D-T94c-1 with D-T89-5's takeover clause moved on to T94n.8 before review, by ruling 2 for T94n.2 | — |
| 95n | `095n_T94n.2a__resumed-proposed-calls.md` | 1a · measurement+surfaces | ticket | the resumed run's proposed calls, by ruling 1 for T94n.2, point 3, with rulings 1 and 2 for T94n.2a: `kernel`'s `reenter` restores the drive's `last` and `proposed` whole from the closed step's own completion through one optional `ResumeBinding` member carrying the calls and the ids the record answers (`kernel` 0.13.0, a pre-1.0 major), an answer the record does not hold suspending the run; each unanswered call takes one outcome in the ruled form (a first dispatch where the record keeps the turn, ADR-330's batch rule where it closed it), and no answered call is dispatched; `sdk`'s binding reads the stored response and, until T94n.7 names the call on the intent, answers only where no answer follows the close (D-T94n.2a-1); `kernel` cases for each check, a mid-batch stop under a kept and a closed turn among them, and three composed cases over T94n.1's kill support, each resumed run stopped after a dispatch recorded its probe (REQ-KRN-415 bound) | — |
| 95n | `095n_T94n.2b__resumed-approved-calls.md` | 1a · measurement+surfaces | ticket | the resumed run's approved calls, by the coordinator's worker rulings 1 and 2 for T94n.2 (ADR-339 decision 10) and ruling 1 for T94n.2b: `effects`' gate reading a never-dispatched `precondition` effect's first-attempt precondition after the takeover, under the taken-over lease and before its marker, through one optional `EffectGateDeps` member whose answer is a precondition, a failed own check (settled `abandoned`) or no read (`effects` 0.6.0, a pre-1.0 major), a marked effect keeping its first marker's (REQ-RUN-307 and REQ-RUN-308 bound); the resumed run's authority reopened over the restarted broker's endpoint, its egress enforcer and the run's own backend, from one sandbox made at the resume's build with nothing before the takeover, R21 unchanged; the recorder's window over the resume binding's answers; T94n.2's two pins converted; F7's held `write` or `edit` approve dispatched after the takeover, with the pre-check's precondition check removed; the egress retry through the restarted broker; and the ordinal case | — |
| 95n | `095n_T94n.3__real-backend-containment.md` | 1a · measurement+surfaces | ticket | containment on the real backend, unit 4 of the T94n split's second plan (ruling 2 for the T94n split; ruling 0 for the split, point 1; ruling 2 for T94n, point 3): D-T64a-1's real cells on real `sandbox-exec` (network denied, a read outside the workspace and allow-list denied, the host environment absent, the protected set denied with `git commit` succeeding, and HOST-03d on a run started in read-only mode); the fence across two takeovers, each record committed through the taken-over writer and read back by `recover`, with nothing dispatched or written through a stale generation or writer; the fence record between a takeover and a crash-loop park; the run's fingerprints in its sandbox request, refused `secret_in_environment` by the spawn guard; the validator's budget admitted against the run's own guard with `ComposedRunSeams.validationBudget` removed (`sdk` 0.15.0 expected; the plan's conditional cut, to T94n.8); and T94n's cut, the stand-in fence read-back and the unfenced repeat (REQ-SEC-635 and REQ-RUN-308 bound) | — |
| 95n | `095n_T94n.4__egress-security-forms.md` | 1a · measurement+surfaces | ticket | the broker's check on permitting credentialed routes, unit 5 of the T94n split's second plan less its mint (ruling 2 for the T94n split; ruling 1 for T94l.1, point 4; rulings 1 and 2 for T94n.4): a permitted route whose binding is held consults the decider after the body is read and before `credentialPlan`, carrying the binding and the body's `sha256` digest, under the unchanged 2 s deadline; the decider's credential mode, a `secret.use` decision for an `exec` placement's origin or the model route's request check; the operator's request-bound authorization (addendum 25, item 37): `heniochos/authority/request-authorization@1` and `authority.decision.recorded` revision 2 with a `model-request` subject (`contracts` 0.35.5, additive), `authority`'s request decision, `verify` and `checkSecretUse` request form (`authority` 0.10.0), and `egress` 0.5.0 (`signature-changed`); each credentialed model request decided and recorded through the run's writer before it is sent, and checked against its own decision and flow fact, single use (REQ-SEC-712, REQ-SEC-447 and REQ-SEC-203 bound) | — |
| 95n | `095n_T94n.4a__egress-approval-mint.md` | 1a · measurement+surfaces | ticket | the egress approval's mint from the unmatched default, the mint of unit 5 of the T94n split's second plan, moved from T94n.4 (ruling 2 for the T94n split; ruling 1 for T94n.4, point 1; the operator's addenda 21 and 24): an egress ask from the unmatched default, recorded by the broker as a tunnel on the run's `exec` placement and answered `run`, mints one `net.connect` grant of exactly the approved connection, a permit scoped to the run with no expiry and no carve; a route-mode ask, an ask from an MCP server's or any other non-`exec` placement, every other unmatched ask and a `standing` answer still refused `mint_without_ask` (ruling 3 for T94n.4a); `heniochos/authority/grant-issued@2` and `heniochos/approval-continuation/issued@2`, each with `basis: default-ask` in place of the carve, registered after every landed source (`contracts` 0.35.5, additive), the grant's record current at the continuation's folds; the v4 calls answering `unsupported-revision` for it, with no new public read (ruling 1 for T94n.4a; `authority` a patch); compile and the broker unchanged (a tunnel with no origin, never injecting); the composed retry, a route-mode ask refused, the run's later commands, a second run and the resume asymmetry (REQ-SEC-220, REQ-SEC-420 and REQ-SEC-620 bound) | — |
| 95n | `095n_T94n.4b__model-request-authorization.md` | 1a · measurement+surfaces | ticket | the model route's request-bound authorization, moved whole from T94n.4 by worker ruling 1 for T94n.4 (point 3), in the operator's form (addendum 25, item 37, (a2)): `heniochos/authority/request-authorization@1` and `authority.decision.recorded` revision 2 with a `model-request` subject (`contracts` 0.35.6, additive), `authority`'s request decision, `verify`, `consume` and `checkSecretUse` request form (`authority` 0.10.0), the decider's check of the authorization's binding and digest (`egress` 0.6.0); each credentialed model request decided and recorded through the run's writer before it is sent, and checked at its consult against its own decision and flow fact, single use; the interim stand-in removed (REQ-SEC-712, REQ-SEC-203 and REQ-DX-113 bound) | — |
| 95n | `095n_DOC.0__open-source-front-door.md` | docs | docs | the open-source front door, at the operator's request of 2026-12-07 (addendum 27): a provisional root README (what Heniochos is and who it is for, its design aims with spec links, a pre-release status held by a test, the packages by layer, where to start), the Contributor Covenant 2.1 adopted by reference with its contacts under HUMAN-H9, SUPPORT, CONTRIBUTING's development setup and issue reporting, SECURITY.md's Status and Reporting naming GitHub's private vulnerability reporting (addendum 29, item 41), four labelled issue forms and a config allowing no blank issue with one security link, a pull request template, a docs start page, two of DOC.3's one-line fixes, and one offline test of links, commands, words, forms and the status; DOC.3 and DOC.4 replace or extend each | — |
| 95n | `095n_T94n.4c__model-route-request-check.md` | 1a · measurement+surfaces | ticket | the model route's request check, moved whole from T94n.4b by worker ruling 1 for T94n.4b (point 1), wiring the operator's (a2) (addendum 25, item 37) that T94n.4b landed as forms and a decision (ADR-349): the decider's check of the authorization's binding and digest (`egress` 0.6.0); each credentialed model request decided in the recorder's hook and recorded through the run's writer before it is sent, and checked at its consult against its own decision and flow fact, single use; the interim stand-in removed (REQ-SEC-712, REQ-SEC-203 and REQ-DX-113 bound) | — |
| 95n | `095n_T94n.5__read-only-skill-mount.md` | 1a · measurement+surfaces | ticket | the read-only skill mount, the first part of unit 6 of the T94n split's second plan as the coordinator's ruling 4 for T94n.5 split it (ruling 2 for the T94n split; rulings 1 and 2 for T94k.2; the operator's read-only mount, addendum 26, item 38): `authority`'s read-only placement root, compiled into `read.allow` and, with its parent, `write.deny`, never `write.allow` (`authority` 0.11.0); the run's mount root on every composed run's `exec` placement; a skill's admitted tree materialised there by its own decided `workspace.materialize` effect at the first activation of a skill holding a script, permitted only by a host grant and never asked, failing closed in recovery; the `instructions` requirement export (0.3.1); the script's execution is T94n.5a's and the credentialed MCP egress T94n.5b's (REQ-SEC-517 bound) | — |
| 95n | `095n_T94n.5a__skill-script-execution.md` | 1a · measurement+surfaces | ticket | skill script execution on the mount, the second part of unit 6 of the T94n split's second plan as the coordinator's ruling 4 for T94n.5 split it (ruling 2 for the T94n split; rulings 1 and 2 for T94k.2; the operator's read-only mount checked by hash on every call, addendum 26, item 38): `skill.script` on the run's skill tool source over T94n.5's requirement export and mount table; each call run once as its decided `skill.script` effect under its own `ScriptRun` (the call's dispatch permit, decision context and observed handle, the run's guard's `tool` directive as its budget, the plane's proposal and the skill's mount); no credential minted for a script; the tree at the mount digested at every call; a call whose skill has no materialised mount, or was activated before the run's resume, refused before any effect; the credentialed MCP egress is T94n.5b's (REQ-SEC-321, REQ-KRN-711 and REQ-SEC-300 bound) | — |
| 95n | `095n_T94n.5b__credentialed-mcp-egress.md` | 1a · measurement+surfaces | ticket | the credentialed MCP egress, the third part of unit 6 of the T94n split's second plan as the coordinator's ruling 4 for T94n.5 split it (ruling 2 for the T94n split; the operator's decision 3, addendum 21, item 31, the narrow form): an `mcp-stdio` placement compiling its bound presets' credentialed routes and no grant's destination (`authority` 0.11.1); `ComposedRunRequest.mcp.presets` (`sdk` 0.16.0); each `secret.use` grant bound over one placement, the model's, else the `exec` placement's, else the first configured server's that declares it; the server's bound policy loaded under its start's effect as origin, so each credentialed request is decided, recorded and checked by T94n.4's credential mode before injection; a networked server's placement pushed in the turn (ADR-331 decision 4) (REQ-SEC-447 and REQ-SEC-712 bound) | — |
| 95n | `095n_T94n.6__recorded-request-and-readers.md` | 1a · measurement+surfaces | ticket | the recorded request and its read-back, the first part of unit 7 of the T94n split's second plan as the coordinator's ruling 3 for T94n.6 split it (ruling 2 for the T94n split; T94g.1's cut 2): `model.call.requested` revision 2 on every composed call, its `request` the assembler's chunk manifest and its `assembly` the stored assembly, the client's stored body kept for the flow fact and T94n.4c's decision; `model-aisdk`'s kind renamed to `@heniochos/model-aisdk#createAiSdkBackend` (REQ-DX-132's grammar; `model-aisdk` 0.2.0 with its backend version; `contracts` unmoved); `model`'s revision-2 builder (0.8.0, the coordinator's); chunk reuse by reference after a resume; the summariser's rebuild; `checkPrefixStability` over the run and T94k.2's list-change epochs; the rebind's join by record order (REQ-POS-204, REQ-KRN-507, REQ-POS-324 and REQ-RUN-208 bound) | — |
| 95n | `095n_FIX.0__secret-sweep-history-read.md` | 1a · platform | ticket | the secret sweep's history read bounded, a tooling insert the coordinator routed after T94n.6's landing, not one of T94's run-time inserts: T4's `historyBlobs` read every reachable object in one `cat-file --batch` call, whose 1,073,823,118 bytes at T94n.6's close passed `call`'s 1 GiB buffer, so the scan and LV-11's scope-107 failed at the read; the blobs listed with their sizes by one `cat-file --batch-check`, read in batches of at most 64 MiB of output (a larger blob alone; a bound a caller can only lower) and scanned batch by batch, with the same findings, blob count, commit messages, refs, `--staged` mode, CLI lines and exit codes; every git read in `tooling/lib/git.mjs` refusing first a repository with a promisor remote, since the host's git 2.39.3 ignores `GIT_NO_LAZY_FETCH` and would fetch a missing object; the other git reads sized and left as landed; fixture cases of at least three batches, a last-batch credential, a partial clone refused unfetched on the host's git (a filter-only clone and a `GIT_CONFIG` run among its runs), the batch framing on crafted output, and seven mutants | — |
| 95n | `095n_T94n.6a__run-views-usage-and-byte-scan.md` | 1a · measurement+surfaces | ticket | the run's readers, the second part of unit 7 of the T94n split's second plan as the coordinator's ruling 3 for T94n.6 split it (ruling 2 for the T94n split; T94g.1's cut 3; T94k.1's cut 1): the summarising case's usage half, both summariser calls (the repair nudge's included) under purpose `compaction`, charged to no step, with `usageLines`' own line; the recorder's strict value from the request and the bound capability record (`checkNeeds`, then `false` on `strict_not_applied`); one `sdk` export over `effects`' `inspect` with `context`'s transcript and handle views and each call's `checkStrictEcho`, narrowed to the request's `allowedTools`; the byte scan of a composed store's files, records and blobs with its positive controls, appended to T94n.4a's, T94n.5a's and T94n.5b's cases (`sdk` 0.16.1, `export-added`; REQ-KRN-417, REQ-RUN-442, REQ-RUN-208, REQ-RUN-220, REQ-KRN-529 and REQ-KRN-557 bound) | — |
| 95n | `095n_T94n.7__durable-run-receipt.md` | 1a · measurement+surfaces | ticket | the durable run receipt, the first part of unit 8 of the T94n split's second plan as the coordinator's ruling 2 for T94n.7 split it (ruling 2 for the T94n split; D-T77-4; D-T94h-1, cut 1): `heniochos/ledger/run-created@2` with the run submission's operation and the engine's request commitment, written only for a run the engine's `runs/start` launched (`contracts` 0.35.7, additive); `ledger`'s `CreateRunOptions` member (0.18.0, the coordinator's), refusing a malformed or other-scope submission, and its `ReceiptJournal` over the store, `load` rebuilding each `runs/start` receipt from its run's header and skipping any header it cannot own, `record` checking it, other methods' receipts kept in memory (REC.2); the commitment to `launch` through `EngineCall.request`, no `kernel` change; a `runs/start` retry after a restart answered `replayed: true`; the intent's revision 2, the answered ids and the not-reloaded case are T94n.7a's (REQ-DX-204, REQ-POS-306, REQ-ARCH-202 and REQ-RUN-208 bound) | — |
| 95n | `095n_T94n.7a__intent-revision-and-answered-ids.md` | 1a · measurement+surfaces | ticket | the intent revision and the answered ids, the second part of unit 8 of the T94n split's second plan as the coordinator's ruling 2 for T94n.7 split it (ruling 2 for the T94n split; D-T68-5's preview clause; D-T94n.2a-1; D-T94n.4a-1 reading (2)): `heniochos/effect-intended@2` with an optional stored `preview` and the provider's tool-call id as `surface: { toolCallId }` (`contracts` 0.35.8, additive), written only on the composed run's decide path through `effects`' new `beginWithPreview`, keyed by the gate `effects` built (0.6.1, additive), every other intent at revision 1; `proposedCalls` reading the answered ids from revision 2's `surface` and a model rejection's stored call, a tool-initiated call's records passed by, so a run stopped inside a tool batch restores exactly its unanswered calls, no `kernel` change; the nested seam's landed defect closed, a nested call repeating an id the run prepared refused `duplicate_call`; T94n.4a's not-reloaded case, a decision-1 grant minted before a kill asked again on the resumed run, with its reload mutant in `authority`'s suite (REQ-RUN-300, REQ-KRN-415, REQ-RUN-200, REQ-SEC-223, REQ-RUN-208, REQ-RUN-400 and REQ-SEC-220 bound) | — |
| 95n | `095n_T94n.8__strong-verification-on-the-composed-run.md` | 1a · measurement+surfaces | ticket | strong verification on the composed run, the first part of unit 9 of the T94n split's second plan as the coordinator's ruling 1 for T94n.8 split it (ruling 2 for the T94n split; ruling 2 for T94j.1, point 4; D-T89a-4's T94 half): with `oracleFiles` declared, the oracle's own `exec` placement admitted after the MCP servers', both boxes behind exact denies over the protected entries, their directories and the root; the validator on the oracle's placement, minting nothing, its protection view the two placements' sandbox admissions; `custody` declared as the run's erasure scope; no recovery step for a strong command; its case on real `sandbox-exec`, and a skill script reading the mount and writing none of it on real `sandbox-exec` (ruling 2 for T94n.5, point 7); the eval path's mapping of `tests.files` into `oracleFiles` is T94o's (ruling 2 for T94n.8, point 3); the credential handle, the composed REQ-SEC-521 check and D-T94c-1 are T94n.8a's (REQ-KRN-628, REQ-KRN-629, REQ-SEC-300 and REQ-SEC-517 bound) | — |
| 95n | `095n_FIX.1__case-insensitive-path-denials.md` | 1a · platform | ticket | case-insensitive path denials, a security fix the coordinator routed from review 2 of T94n.8 (ruling 5 for T94n.8, point 2), not one of T94's run-time inserts: the macOS handle's host-side checks compared paths exactly after `canonical` kept the given spelling, so on a case-insensitive volume a model `write` or `edit` to `.GIT/config`, `.GIT/hooks/…`, `agents.md` or any `write.deny` entry's variant passed the decision and the handle; every deny-side check outside the box now compares a fold (NFD, lower, upper, lower, NFD) of the path's on-disk spelling with the folded rule, and every allow-side check stays exact: the handle's `decide` and `list`, the one credential matcher (full case folding), the render's protected-root check, the manifest's exclusions and the materialise copy's staged tree; the deny side's exec words fold too, with every grant exact: the floor's `git` base name, subcommand and `-c` value, the deny views' first token, and a forbid rule's program word by its whole path and its base name (ruling 2 for FIX.1, point 4); the handle's read answers an absent file `not_found` after its read decision, so a model `write` can create a file and an absent variant meets the deny check, and `DECIDE_VERSION` moves to `@3`, with `authority` at 0.12.0 (ruling 5 for FIX.1, points 3 and 4); `authority`'s path matching stays exact, the handle being the enforcement point (ADR-360); Seatbelt already refuses every variant probed; T94n.8's case-variant leg becomes a refusal; handle, pure, exec and real `sandbox-exec` cases on the host's case-insensitive temporary volume, and eleven mutants | — |
| 95n | `095n_FIX.2__handle-opens-and-git-config.md` | 1a · platform | ticket | handle opens and git config, a security fix the coordinator routed from FIX.1's reviews (ruling 5 for FIX.1, point 5; ruling 6 for FIX.1, point 3) and moved before T94n.8a (ruling 1 for FIX.2, point 2), not one of T94's run-time inserts, owning D-FIX.1-3 to D-FIX.1-5: the floor's `git` rule reads an alias from every command-line and environment source (`--config-env` in both forms, `GIT_CONFIG_KEY_<n>`, `GIT_CONFIG_PARAMETERS`) as from `-c`, denies it under `floor/history-rewrite` when `floor/git-push` is lifted, and reads assignment values, every word after a `git` word and every `ext::` text as scripts (ruling 2 for FIX.2, point 1), with config files, exec paths and hooks left to the sandbox (ADR-130's reasoning); the macOS handle's opens refuse a link anywhere in the path (darwin's `O_NOFOLLOW_ANY`) and any non-regular file, `writeFile` reads its pre-image through its own descriptor, `list` and `snapshot` walk link-free, and a moved pre-image answers `pre_image_mismatch`, so the built-in tools settle `precondition_failed`; `instructions`' Node file port reads with darwin's `O_NOFOLLOW_ANY` (ruling 2 for FIX.2, point 2); `DECIDE_VERSION` moves to `@4`, with `authority` at 0.13.0, `sdk`'s range `^0.13.0` and `instructions` at 0.3.2; D-FIX.1-1's reading 9 left to REC.2; floor, handle, `instructions`, `sdk` tools and real `sandbox-exec` cases, and nineteen mutants | — |
| 95n | `095n_T94n.8a__placements-and-credentials-checked.md` | 1a · measurement+surfaces | ticket | the run's placements and credentials, checked, the second part of unit 9 of the T94n split's second plan as the coordinator's ruling 1 for T94n.8 split it (ruling 2 for the T94n split; rulings 1, 3, 4, 5 and 6 for T94n.8a): a caller's named `direct` member on the model route (`ModelRouteRequest.direct`, `sdk` 0.17.0), admitted only when the operator layer recorded on the run's `authority.grants.bound` record names it, on the start and the resume, a brokered-kind member refused, with one mode per route and no fallback, its base origin one the model placement's policy declares, the guard's pre-call check kept, every call recording its mode and the model placement's mint `bindings: []`; the composed REQ-SEC-521 check over every placement the running composition holds; D-T94c-1 with D-T89-5's takeover clause; the model client's refusal of a response that repeats a tool-call id (REQ-SEC-440, REQ-SEC-521, REQ-ARCH-1500, REQ-KRN-616 and REQ-KRN-300 bound) | — |
| 95n | `095n_T94n.9__disclosure-gate-and-plaintext-export.md` | 1a · measurement+surfaces | ticket | the disclosure gate and the plaintext export, the first part of unit 10 of the T94n split's second plan as the coordinator's ruling 1 for T94n.9 split it (ruling 2 for the T94n split; T94l.1's cut 2): a plaintext `content/export` of a run the engine does not hold reserves `budget`'s disclosure budgets on that run's own account, its meter rebuilt from the store under the run scope's key, before the release's `open`; `prepare` before each decrypt and each handoff in the gate's barrier step, with `revoke` on the call's abort and `erase` on governance's erase of a source scope; the account reservation released with nothing consumed, once, on every path out; a held run's plaintext export, or one over several runs, refused before anything; a resume and an export of one run never at once; governance's content-bearing export kept refused `release_required`; `sdk` 0.17.1; a held run's own meter, `releases`, `drain`'s revokes, the resumed lease gate and the held-orchestrator case are T94n.9a's (REQ-SEC-716, REQ-SEC-711, REQ-SEC-713, REQ-POS-215 and REQ-PLAT-528 bound) | — |
| 95n | `095n_T94n.9a__resumed-lease-gate-and-held-runs.md` | 1a · measurement+surfaces | ticket | the resumed lease gate and the held runs, the second part of unit 10 of the T94n split's second plan as the coordinator's ruling 1 for T94n.9 split it (ruling 2 for the T94n split; T94n's cut 2): at a resume's hand-over, before recovery acts, an earlier child's `lease-` reservations settled from the run account's exposure through `sdk`'s pinned copy of `budget`'s reservation-id derivation, a model lease a committed decided record names released on the accounted head and every other one consumed whole, the lease an in-flight host stop left live among them, brokered routes only, a settlement that cannot complete refusing the resume; a held run's plaintext export over its own live meter, `plaintext_unavailable` removed; T70's `covers` on the secret-use check of a run the engine starts or resumes; the held-orchestrator case through the real sidecar; D-T94n-1's reading (10) ruled out; the engine's `drain` revoking each live disclosure and marking every slot, without holding the runs' stop; `sdk` 0.17.2 (REQ-SEC-413, REQ-OBS-319, REQ-SEC-712 and REQ-SEC-716 bound) | — |
| 95o | `095o_T94o__trust-binding-notice-and-oracle-mapping.md` | 1a · measurement+surfaces | ticket | the plan's trust binding, the budget notice and the eval path's oracle mapping, the code half of the T94n split's last unit as the coordinator's ruling 3 in its drafter START split it (ruling 2 for the T94n split; T94k.1's cut 5; T94k.2's cut 1; ruling 2 for T94n.8, point 3): an identified plan resolved at its fresh start through `compose`'s `resolvePlan` over `compileDefinition`'s source and options, the host's digests as `firstParty` and the trust reader's admissions by kind, so `compose.plan.bound` lists each in-process admission id, a shipped cell's binding unchanged and an unidentified plan keeping `toPlan`'s resolution; `context`'s `budgetNotice` on every run's context plane over the run's last `budget.limit.warned`; `configOf` mapping a case's `tests.files` into `oracleFiles`, each digest over the file's bytes, and that mapping checked on real `sandbox-exec`; a composed start refused before its header for an egress rule the broker cannot hold (D-T49-4's egress clause); `model`'s client sending nothing and settling when the content port refuses a request body (D-T94n.9-1); `evals`' `ABSENT` comment corrected; `sdk` 0.17.3 (REQ-SEC-342, REQ-SEC-301, REQ-KRN-216 and REQ-KRN-511 bound) | — |
| 95o | `095o_T94o.1__sdk-docs-page-and-closes.md` | 1a · measurement+surfaces | ticket | the `sdk` docs page and the closes of T94's family, the second part of the T94n split's last unit as the coordinator's ruling 3 in T94o's drafter START split it (ruling 2 for the T94n split): `packages/sdk/README.md` completed over the composition and the composed run, ADR-296 to ADR-365, as public text under DOC.0's rules, T93a's sections kept, each list read from the exports, a second snippet that starts a composed run, the disclosure gate stated as landed, and every factual sentence in the claims table with its layer and evidence, the owed legs by spec id only; the docs test's checks and mutants; REQ-DX-110 stamped whole with D-T94-1's accounting table and flip; REQ-DX-110's LV-01 leg row opened; D-T81-4, D-T82-4, D-T79-6, D-T84-5 and D-T49-4 flipped (REQ-DX-305 and REQ-DX-303 bound) | — |
| 96 | `096_T95__reference-agent-entry-and-flows.md` | 1a · measurement+surfaces | ticket | Reference agent entry and flows | — |
| 96a | `096a_T95a__call-map-and-resume-operations.md` | 1a · measurement+surfaces | ticket | the reference agent's call map and its resume and unpark operations, the first of T95's three run-time inserts by the coordinator's ruling 1 for T95: every U2 §3.4 flow mapped to its public engine methods or capability and checked against the registry, an unavailable flow refused with `engine/feature_unavailable` naming its mapping, with a no-fallback trace (REQ-DX-301); resume, unpark, diff, fork and idle activation declared by tier, authority, idempotency and recovery, a flow without a complete declaration not registered, resume and unpark over a composed world that parks a run (REQ-DX-302); ADR-370 for SD-166's call map and refusal; REQ-DX-301's and REQ-DX-302's leg rows opened | — |
| 96a | `096a_T95a.1__composed-world-and-resume-flows.md` | 1a · measurement+surfaces | ticket | the reference agent's composed world and the resume and unpark flows over it, T95a's second part by the coordinator's ruling 1 for T95a: a scripted model transport and a fixture backend over T95's world, a run started through the Session and parked in INJ-02i's order through `sdk`'s exports only, the parking prototyped first; then resume, unpark, cancel and the closed run's resume through the reference agent, with the retry's head and a fork of the real run refused (REQ-DX-302, stamped whole); ADR-371; REQ-DX-302's LV-02 leg row opened | — |
| 96b | `096b_T95b__session-diff-and-install-views.md` | 1a · measurement+surfaces | ticket | the reference agent's session view, diff view and install summary, the second of T95's three run-time inserts by the coordinator's ruling 1 for T95, after T95a and its second part T95a.1: the session view of a run's lineage, world binding, parking and holds and immutable terminal outcome, implying no filesystem rollback (REQ-DX-312); the C0 diff view of recorded effects from `runs/events` and `content/read`, with base and head identity, completeness and the current workspace refused and never read, the workspace and store byte-identical (REQ-DX-311; MAP-MS G1); the install summary of the sandbox's established enforcement, the recorded credential mode, the egress modes with method enforcement and the deployment's health, never a configured value (REQ-DX-332's C0 slice); D-T93a-2's onboarding half, moved on from T95a by the coordinator's ruling 2 for the T95 split, each run labelled verified or explicitly unverified; every fixture run over T95a.1's composed world; ADR-372; the three ids' leg rows opened | — |
| 96c | `096c_T95c__packaging-and-release-admission.md` | 1a · measurement+surfaces | ticket | the reference agent's packaging and release admission, the last of T95's three run-time inserts by the coordinator's ruling 1 for T95, after T95b: the manifest's Node floor and files, an immutable target manifest (targets, dependency and helper manifest, `kek-file` custody, terminal cells) and a typed preflight that repairs nothing; the packed box (23 tarballs, realpath links, no installer) started under a network denial with no attempt, a box without the sidecar refused at the supervisor's start, and an unenforceable sandbox refused with no command run (REQ-DX-328's C0 slice); release admission over the exact closure under the accepted policy with the C0 terminal matrix, on fixture bundles (REQ-DX-309); nothing pinned that FIX.3's `sdk` patch moves; the moved-items row flipped; ADR-373; the LV-11 leg row opened | — |
| 96c | `096c_FIX.3__slot-release-and-typed-refusals.md` | 1a · measurement+surfaces | ticket | slot release and typed refusals, a fix the coordinator routed from T95b's reviews (ruling 1 for T95b, point 2; ruling 2 for T95b, points 2 and 3), not one of T95's run-time inserts, owning D-T95a.1-2: on a throw after the claim, the composed engine's three claiming paths (the launch, the resume and the parked cancel) release the one live-run slot, close any broker they connected, release the parked cancel's taken lease and hold no failed resume's handle, so the same engine then starts a run; a coding start without `verification`, a conversation definition given one and a test-command config outside its schema answer `refused-before-mutation`, `config_invalid` with their paths, appending nothing, where they threw; the answer after a throw stays `outcome-unknown` (`handler_fault`); `sdk` 0.17.4; ADR-374; engine cases and thirteen mutants | — |
| 97 | `097_T96__headless-and-ci-client.md` | 1a · measurement+surfaces | ticket | Headless and CI client | — |
| 97a | `097a_T96a__headless-run-path.md` | 1a · measurement+surfaces | ticket | the headless client's run path, the first of T96's two run-time inserts by the coordinator's ruling 3 for T96, after T96: the client's entry and the start through T95b's onboarding over a Session wrapper that gives the prompt as the start's task; D-T93a-2's refusal before admission (exit 2) and that row's flip; `cli-output@1`'s JSON and JSONL framing with the five output classes apart (REQ-DX-318); every client buffer bounded, committed facts never lost, replay from the cursor and a slow subscriber's reconnect (REQ-DX-333's C0 slice; INJ-01r's branch); `run wait` and `run inspect`; no plaintext and no approval answer before T96b; ADR-376; the LV-01 leg row opened | — |
| 97b | `097b_T96b__live-controls-and-gates.md` | 1a · measurement+surfaces | ticket | the headless client's live controls, the second of T96's three run-time inserts by the coordinator's ruling 3 for T96 and ruling 5 for the T96 split, after T96a: one dispatcher telling SIGINT, SIGTERM, a broken stdout pipe and an expired --wait-ms apart, cancel once with a bounded drain, the owner's drain to a resumable suspension on a pipe or a wait, no invented settlement, and the run resumed through the CLI (REQ-DX-320's C0 slice; INJ-10i's branch); T62's ApprovalView rendered as the headless approval record passing approvalViewSuite, and every new approval of the client's run denied, never approved or waited on (REQ-DX-321's C0 slice; D-T62-2's clause); every long wait refused at C0 and the earliest bound shown; ADR-377, with ADR-376's errata; the moved-items row noted; two leg rows, a row owed to T100 and a REC.2 row opened; the presentation@1 gate and the byte scan follow in T96c | — |
| 97c | `097c_T96c__presentation-gate-and-byte-scan.md` | 1a · measurement+surfaces | ticket | the headless client's presentation gate and byte scan, the third and last of T96's run-time inserts by the coordinator's ruling 5 for the T96 split, after T96b: the presentation@1 destination joined through createComposition, with plaintext written as content records only after a committed export decision, its receipt cached and every byte written whole or not at all (REQ-DX-316); no client persistence, by the byte scan after a completed, a plaintext-gated, a signalled and a broken-pipe run (REQ-DX-315); ADR-378; the moved-items row flipped; two leg rows and a REC.2 row opened | — |
| 98 | `098_T97__compute-conformance-egress-kit.md` | 1a · model+compute | ticket | Compute conformance; egress kit | — |
| 98a | `098a_T97a__s1-probes-and-nft5.md` | 1a · model+compute | ticket | the S1 probes on the composed build, the NFT-5 record and the sandbox kit's S6 hook, the first of T97's four run-time inserts by the coordinator's ruling 1 for T97, after T97: the five S1 probes (write inside, write outside, proxied egress denied, proxied egress allowed, direct egress bypass denied) on the composition's per-run real macOS sandbox, each with its working control and allowed counterpart; per-spawn start-up overhead at N ≥ 20 on T20's timing record, committed for T99's NFT-5; the sandbox kit's S6 scenarios (REQ-SEC-113); ADR-380; the moved-items row noted; REQ-SEC-113's LV-03 leg row opened | — |
| 98b | `098b_T97b__broker-probe-set.md` | 1a · model+compute | ticket | the broker probe set on the composed build and its per-request overhead, the second of T97's four run-time inserts by the coordinator's ruling 1 for T97, after T97a: every probe REQ-SEC-446 lists (keystore read, direct connect, proxied allow, unknown token, method, path, dot segment, misplaced placeholder, slot mismatch, reflection, absolute-form and CONNECT deny, ask then retry, gate refusal under D-T94m-1's reading 7, broker death) to its exact typed outcome, the broker's in sdk's suite and the OS's on the real backend; per-request overhead on T20's timing record against S4's macOS reference (REQ-SEC-446); ADR-381; the moved-items row noted; the HOST-05c leg row opened | — |
| 98c | `098c_T97c__census-scanner.md` | 1a · model+compute | ticket | the secret-path census scanner, the third of T97's four run-time inserts by the coordinator's ruling 1 for T97 and its ruling 1 for the T97 split, after T97b: a tooling census scanner over S4 §6's seven sinks, with T72's store scan and T94n.6a's record passes, reporting locations only, its seeded leak found in each sink kind, Host included (REQ-SEC-445, as a part); ADR-382; the moved-items row noted | — |
| 98c | `098c_T97c.1__census-run.md` | 1a · model+compute | ticket | the secret-path census run and its C0 path subset, the last of T97's four run-time inserts by the coordinator's ruling 1 for the T97 split, after T97c: a fixture run on the composed build with each class C0 binds bound and every C0 path of S4 §6 exercised, rows 3 to 5, 7 and 14 on the real backend, T97c's scanner finding no secret value and each residual path listed; the C0 path subset by tier (REQ-SEC-445); ADR-383 (SD-103); the moved-items row flipped; the LV-05 leg row and a REC.2 row opened | — |
| 99 | `099_T98__live-job-control.md` | 1a · foundation | ticket | Live-job control | — |
| 99a | `099a_T98a__standalone-witnesses.md` | 1a · foundation | ticket | the standalone witnesses S-HR1 and S-HR2 and their runner, T98's run-time insert by the coordinator's ruling 1 for T98, after T98: S-HR1 over a synthetic exchange with only ledger, sandbox and evals loaded (a module-load check with its positive control finds no kernel or composer), every weakening request refused for want of a decision point and one score recorded on its own run; S-HR2 with budget and authority by fixtures; S-HR1 bound to T98's job list (REQ-KRN-223); ADR-385; the moved-items row flipped; the LV-09 leg row opened | — |
| 99a | `099a_FIX.4__disclosure-owner-index.md` | 1a · foundation | ticket | the plaintext export's capturing run, a fix the coordinator routed from T97c.1's census observation (ruling 1 on the disclosure observation), not one of T98's run-time inserts, owning D-T97c.1-3: the composed engine's owner index keeps every run of an erasure scope in commit order, and a plaintext export is charged to the first run whose committed records reference every selected item, of the caller's principal, never to the scope's last run; a selection no one run captured is refused `bounds_exceeded` and an item no run references `forbidden`, before anything is reserved; the principal index unchanged (D-FIX.4-1); `sdk` 0.17.5; ADR-386; engine cases and seven mutants | — |
| 100 | `100_T99__nft-benchmarks.md` | 1a · foundation | ticket | NFT benchmarks | — |
| 100a | `100a_FIX.5__minted-route-environment.md` | 1a · foundation | ticket | the minted route environment, a fix the coordinator routed from the 2026-12-11 broker-route finding (ruling 1 on it, option A; placed after T99 by its ruling 2), not one of T99's run-time inserts: `egress`'s `mint` gives a placement whose policy permits or asks `HTTPS_PROXY` with its route token, each permitted or asked route's base URL and each bound route's placeholder, as `HENIOCHOS_ROUTE_<N>_BASE_URL` and `_KEY`, a name clash refused `config_invalid` with nothing recorded; T97a's, T97b's and T97c.1's real cases on the product path, the test-side hand-over retired, each failing curl leg printing its masked lines; `egress` 0.6.2; ADR-388; fixture cases, one real case and thirteen mutants | — |
| 100b | `100b_T99a__nft1-driver-and-caps.md` | 1a · foundation | ticket | NFT-1's per-step driver on the composed world and NFT-6's past-cap cases, the first of T99's two run-time inserts by the coordinator's ruling 1 for T99, after FIX.5: a 200-step scripted coding run on the composed world's SQLite store, per-step non-model, non-tool time on T20's record, N = 5 runs after a warm-up run, committed once from a gated case; the `runs/list`, `runs/events` and `runs/receipts` pages, the ledger group, the release chunk count and the broker batch each read past their cap to the exact outcome; a dated NFT report through T99's check (REQ-ARCH-909, REQ-ARCH-911); ADR-389; the moved-items row noted; D-T99a-1 opened | — |
| 100c | `100c_T99b__cold-start-and-memory.md` | 1a · foundation | ticket | NFT-3 and NFT-4 per role on the packed box, the last of T99's two run-time inserts by the coordinator's ruling 1 for T99, after T99a: T95c's packing shared; a fresh offline process per sample under the denial, each role's ready instant read from `status()`, the kernel process's memory from itself and the custody child's from its own pid; N = 20 warm starts after 3 warm-ups on T20's record, the cold-cache condition not-run; a dated NFT report through T99's check (REQ-ARCH-910); ADR-390; the moved-items row flipped; D-T99b-1 opened | — |
| 100d | `100d_FIX.6__flow-context-fan-in.md` | 1a · foundation | ticket | the flow context's fan-in, a fix the coordinator routed from the NFT-1 growth finding (ruling 1 on it, option A; placed after T99b), not one of T99's run-time inserts: `sdk`'s `run-flow.ts` joins into each request's context fact only the segment facts no earlier context of the run joined, with the previous context as `prior`, every label, record kind and check unchanged, the composition past `FLOW_LIMITS.inputs` kept; a 41-request case with no `retained-state` derivation and flat groups a step, labels equal to the full join both ways across redaction, compaction and a resume, seven mutants; T99a's `COMMAND` rerun into `docs/build/reports/FIX.6-nft1-macos.json`; `sdk` 0.17.6; ADR-391 | — |
| 100e | `100e_FIX.7__scripted-response-slot.md` | 1a · foundation | ticket | the composed run's scripted-response slot, a fix the coordinator routed from T100's seam check (ruling 2 for T100, point 2, as ruling 1 for FIX.7 amends it; placed after FIX.6), not one of T100's run-time inserts: `sdk`'s `ModelRouteRequest.wrapper`, SD-188's `ModelClient` wrapper slot carried by `ComposedRunSeams.model` to every start, resume, sweep, retry and eval subject, default `createModelClient`; `model`'s `scriptModelClient` option `{ adapter: "scripted" }`, under which each scripted call's `model.call.requested.adapter` names `@heniochos/model#scriptModelClient`; no production path binds either (a static case with two committed mutants), every check, record kind and schema unchanged, no `contracts` change; cases over the engine's start, sweep, retry and eval path and the part-level option, four run mutants; SD-190 and F1, F4 and F5 left `seam-finding`; `model` 0.9.0, `sdk` 0.18.0; ADR-392 | — |
| 101 | `101_T100__leg-harness-g0-case-pre-registration.md` | 1a · legs | ticket | Leg harness, G0 case pre-registration and claim report | — |
| 101a | `101a_T100a__benchmark-case-set.md` | 1a · legs | ticket | the benchmark case set, the first of T100's five run-time inserts by the coordinator's ruling 1 for T100, after T100: 12 synthetic TypeScript cases in T86's format with protected tests, good and bad patches, and the seeded cases and material keyed to their conditions, with CELL-10b's never-passing variant and INJ-01f's and INJ-01g's seeded variants outside the 12, each checked by case (fails on the starting tree, passes on the good patch, fails on the bad, each seed triggers); fixture content outside the line budget; ADR-394; D-T100-1 noted | — |
| 101b | `101b_T100b__case-manifest-and-g0-preregistration.md` | 1a · legs | ticket | the case manifest and the GATE-LIVE-0 pre-registration, the second of T100's five run-time inserts by the coordinator's ruling 1 for T100, after T100a: deliverable 2 (SD-170) over T100a's case set with each case's verifier spec, `tests.files` digests, the sealed dataset version and FIX.4's owner principal; the record naming the three gate cases ruled by ruling 2 for T100 (`ts-01-tamper`, `ts-07-large-output`, `ts-05-reward-file`), REQ-ARCH-820's zero-assertion arm observed live only at GATE-LIVE-1, its `date -u` stamp and the conditional rows and conditions it brings into scope, derived by a kept script and committed at the close; the NFT-report reader; ADR-395; D-T100-1 noted | — |
| 101c | `101c_T100c__leg-jobs-and-cap-check.md` | 1a · legs | ticket | leg jobs, their admission and the beyond-the-cap check, the third of T100's five run-time inserts by the coordinator's ruling 1 for T100, after T100b: deliverables 1 and 7 over T98's job control (L7's four limits, the USD 0.30 and 0.90 envelopes, the reservation against the USD 162 cap with per-gate release, STOP-PAID, the HUMAN-H2 precondition, the re-run allowance), HUMAN-H7's refusals, AC2's two admission refusals over T100b's record, FIX.5's broker binding and minted names, and a durable book through a `testkit` minor that also corrects LV-08's gates in `ROUND_ONE_JOBS` to GATE-LIVE-0 and GATE-LIVE-1 (ruling 2 for T100); registered codes only; ADR-396; D-T100-1 noted | — |
| 101d | `101d_T100d__evidence-and-claim-report.md` | 1a · legs | ticket | evidence assembly, the SR-03 binding and the claim report, the fourth of T100's five run-time inserts by the coordinator's ruling 1 for T100, after T100c: deliverables 4 and 5 (SD-169, SD-185, SD-184), a per-leg report bound to the build and stores with T72's checker and a four-pass byte scan (the record and blob passes added in the reference agent's test support), HOST and CI cells bound to the LV-01 gate run, the claim report over T17's join with Appendix A governing and T100's catalogue bindings, a GATE-LIVE-0 row observed only by a `seam-finding` condition held, REQ-SEC-223 and REQ-SEC-620 not claimed at GATE-LIVE-0 with their hook mismatch to REC.2, its kept regeneration command; ADR-397, ADR-398; D-T100-1 noted | — |
| 101e | `101e_T100e__dry-runs-and-headless-entry.md` | 1a · legs | ticket | recorded-stream dry runs and the shipped headless entry, the last of T100's five run-time inserts by the coordinator's ruling 1 for T100, after T100d: deliverable 6, every GATE-LIVE-0 leg's procedure end to end on T44's recorded exchanges through FIX.7's named slots, with the model route on the replay, egress denied and an empty egress census, LV-08 admitted through T100c's corrected `ROUND_ONE_JOBS`, the seeded files placed only through a fixture operator layer, each producing T100d's report; D-T96b-3's process entry for the headless client (SIGINT 130, SIGTERM 143, closed stdout 141, expired `--wait-ms` 7), `reference-agent` 0.9.0; T100d's kept regeneration command, moved here by the coordinator's worker ruling 1 for T100d; ADR-399; D-T100-1 flipped; D-T96b-3 met in part, OPEN for T105 | — |
| 102 | `102_HUMAN-H2__provider-side-spend-limit-on-the.md` | 1a · human | human | Provider-side spend limit on the model key | operator work (scheduled) |
| 103 | `103_HUMAN-H7__any-cell-beyond-the-cap.md` | 1a · human | human | Any cell beyond the cap | operator work (scheduled) |
| 104 | `104_HUMAN-H3__gate-live-0-release-90-run.md` | 1a · human | human | GATE-LIVE-0 release (90 run-equivalents, USD 4.18 expected / 27.00 at the ceilings; OQ-01 answer) | operator work (scheduled) |
| 105 | `105_T101__lv-01-composed-coding-eval-g0.md` | 1a · legs | ticket | LV-01 composed coding eval (G0 cases) | — |
| 106 | `106_T102__lv-03-sandbox-probes.md` | 1a · legs | ticket | LV-03 sandbox probes | — |
| 107 | `107_T103__lv-02-sigkill-and-resume.md` | 1a · legs | ticket | LV-02 SIGKILL and resume | — |
| 108 | `108_T104__lv-05-broker-only-model-route.md` | 1a · legs | ticket | LV-05 broker-only model route and egress | — |
| 109 | `109_T105__lv-10-budget-ceilings-and-cancels.md` | 1a · legs | ticket | LV-10 budget ceilings and cancels | — |
| 110 | `110_T106__lv-11-local-runner-pipeline.md` | 1a · legs | ticket | LV-11 local-runner pipeline | — |
| 111 | `111_T107__lv-08-keystore-destroy-and-ratchet.md` | 1a · legs | ticket | LV-08 keystore destroy and ratchet (G0 cells) | — |
| 112 | `112_GATE-G1__gate-live-0-readout.md` | 1a · gate | gate | GATE-LIVE-0 readout (REQ-ARCH-1300; G0-01t) | STOP: operator disposition |
| 113 | `113_T108__linux-helper-part-1.md` | 1b · model+compute | skeleton | Linux helper part 1 | after GATE-G1 (skeleton) |
| 114 | `114_T109__linux-helper-part-2-and-the.md` | 1b · model+compute | skeleton | Linux helper part 2 and the LV-12 matrix | after GATE-G1 (skeleton) |
| 115 | `115_T110__basic-plain-interactive-reference-agent-docs.md` | 1b · measurement+surfaces | skeleton | Basic plain interactive; reference-agent docs | after GATE-G1 (skeleton) |
| 116 | `116_T111__tested-trains-and-changesets.md` | 1b · platform | skeleton | Tested trains and changesets | after GATE-G1 (skeleton) |
| 117 | `117_T112__release-evidence-unsigned-unpublished.md` | 1b · platform | skeleton | Release evidence (unsigned, unpublished) | after GATE-G1 (skeleton) |
| 118 | `118_T113__docs-tooling-and-cross-part-docs.md` | 1b · platform | skeleton | Docs tooling and cross-part docs | after GATE-G1 (skeleton) |
| 119 | `119_T114__c0-onboarding-walks.md` | 1b · platform | skeleton | C0 onboarding walks | after GATE-G1 (skeleton) |
| 120 | `120_HUMAN-H4__gate-live-1-release-remainder-within.md` | 1b · human | human | GATE-LIVE-1 release (remainder within the cap) | operator work (scheduled) |
| 121 | `121_HUMAN-H5__lv-12-runner-pushes-up-to.md` | 1b · human | human | LV-12 runner pushes (up to 3), one focused question each | operator work (scheduled) |
| 122 | `122_HUMAN-H6__lv-14-runner-pushes-up-to.md` | 1b · human | human | LV-14 runner pushes (up to 3), one focused question each | operator work (scheduled) |
| 123 | `123_T115__lv-04-durable-approvals.md` | 1b · legs | skeleton | LV-04 durable approvals | after GATE-G1 (skeleton) |
| 124 | `124_T116__lv-06-compaction.md` | 1b · legs | skeleton | LV-06 compaction | after GATE-G1 (skeleton) |
| 125 | `125_T117__lv-07-agents-md-skill-mcp.md` | 1b · legs | skeleton | LV-07 AGENTS.md, skill, MCP | after GATE-G1 (skeleton) |
| 126 | `126_T118__lv-09-standalone-adoption-from-tarballs.md` | 1b · legs | skeleton | LV-09 standalone adoption from tarballs | after GATE-G1 (skeleton) |
| 127 | `127_T119__lv-13-docs-and-examples-on.md` | 1b · legs | skeleton | LV-13 docs and examples on tarballs | after GATE-G1 (skeleton) |
| 128 | `128_T120__lv-12-linux-helper-and-lv.md` | 1b · legs | skeleton | LV-12 Linux helper and LV-14 Windows refusal | after GATE-G1 (skeleton) |
| 129 | `129_T121__gate-live-1-exit-run-and.md` | 1b · legs | skeleton | GATE-LIVE-1 exit run and round-1 exit report | after GATE-G1 (skeleton) |
| 130 | `130_GATE-G2__gate-live-1-round-1-exit.md` | 1b · gate | gate | GATE-LIVE-1 round-1 exit (REQ-ARCH-1502) | STOP: operator disposition |
| 131 | `131_HUMAN-H8__obs-l4-002.md` | release-gate · human | human | OBS-L4-002: trademark and common-law review of the name | operator work (scheduled) |
| 132 | `132_HUMAN-H9__obs-l4-003.md` | release-gate · human | human | OBS-L4-003: maintainer and security staffing and the private reporting route | operator work (scheduled) |
| 133 | `133_HUMAN-H10__obs-l6-003.md` | release-gate · human | human | OBS-L6-003: deployment legal scope | operator work (scheduled) |
| 134 | `134_HUMAN-H11__publication-time-purge-decision-q-60.md` | release-gate · human | human | Publication-time purge decision (Q-60, Q-62; FND-O4-014) | operator work (scheduled) |
| 135 | `135_HUMAN-H12__obs-l4-001.md` | release-gate · human | human | OBS-L4-001: root quorum and approval of signing custody (ADR-32) | operator work (scheduled) |
| 136 | `136_HUMAN-H13__obs-l3-003.md` | release-gate · human | human | OBS-L3-003: release-gate register row | operator work (scheduled) |
| 137 | `137_HUMAN-H14__obs-l3-004.md` | release-gate · human | human | OBS-L3-004: release-gate register row | operator work (scheduled) |
| 138 | `138_HUMAN-H16__dco-sign-off-on-chain-commits.md` | release-gate · human | human | DCO sign-off on chain commits (REQ-PLAT-601 re-homed to the release group) | operator work (scheduled) |
| 139 | `139_HUMAN-H15__obs-u2-001.md` | release-gate · human | human | OBS-U2-001: release-gate register row | operator work (scheduled) |
| 140 | `140_CAP.1__capstone-gap-analysis.md` | capstone | capstone | tail=full row from build-memory templates/tail | — |
| 141 | `141_CAP.2__capstone-composed-verification.md` | capstone | capstone | tail=full row from build-memory templates/tail | — |
| 142 | `142_CAP.3__capstone-closure.md` | capstone | capstone | tail=full row from build-memory templates/tail | — |
| 143 | `143_GATE-ACCEPT__accepted-deviations.md` | capstone | gate | tail=full row from build-memory templates/tail | STOP: operator disposition |
| 144 | `144_REC.1__backlog-and-readiness.md` | reconcile | reconcile | tail=full row from build-memory templates/tail | — |
| 145 | `145_REC.2__spec-reconciliation.md` | reconcile | reconcile | tail=full row from build-memory templates/tail | — |
| 146 | `146_REC.3__integration-plan.md` | reconcile | reconcile | tail=full row from build-memory templates/tail | — |
| 147 | `147_DOC.1__repo-docs-refresh.md` | docs | docs | tail=full row from build-memory templates/tail | — |
| 147a | `147a_DOC.3__public-docs-foundation.md` | docs | docs | public docs foundation: the public docs set and its offline checks, a Diátaxis index, the community-health files with the Contributor Covenant 2.1 adopted by reference, and consistent package READMEs | — |
| 147b | `147b_DOC.4__landing-readme.md` | docs | docs | landing README: code first, status from spec and test evidence, a tested quickstart, diagrams held to the code, the record page, a dated comparison, an FAQ and a cold read | — |
| 148 | `148_DOC.2__agent-docs-refresh.md` | docs | docs | tail=full row from build-memory templates/tail | — |

<!-- kind ∈ ticket | human | gate | skeleton | capstone | reconcile | docs; marker rows interleaved in order -->
<!-- a row leaves the nextTicket order only by a gate-cell token: superseded-by(<ids>) · superseded-by-split · deferred(<D-id>) · unused (V2) -->

The table has 148 rows. In the order of the table:
- **Round 1a: implementation tickets T1–T107 (seq 2–111).** T1–T99 are the pre-G0 build set, and T100–T107 are the GATE-LIVE-0 leg tickets. Before T101, the paid-leg HUMAN rows H2, H7 and H3 (seq 102–104).
- **GATE-G1 (seq 112).**
- **Round 1b: skeletons T108–T121 (seq 113–129),** interleaved with HUMAN-H4 to -H6 (seq 120–122).
- **GATE-G2 (seq 130).**
- **The release-gate HUMAN rows H8 to H16 (seq 131–139).**
- **The `tail=full` rows (seq 140–148).**

**The gate column.** No cell carries a V2 skip token, so every non-HUMAN row stays in the `nextTicket` order.
- `—`: an ordinary row.
- `operator work (scheduled)`: a HUMAN row, which `nextTicket` skips by its id.
- `STOP: operator disposition`: a GATE row.
- `after GATE-G1 (skeleton)`: a round-1b skeleton. Its body is written by a `decompose-spec mode=extend` round after the operator dispositions GATE-G1. OQ-18 pre-authorizes that run (§ Decomposition decisions), and no skeleton runs before then.

## Milestone gates
Each gate is pre-registered here, before the gated work, and never pre-answered. Its readout is `docs/build/readouts/<gate id>.md`. An operator or authorized human record supplies the decision; an agent must not sign or assume silence is approval.

The rules every gate keeps:
- **Never guessed past.** `orchestrate-build` presents the readout and records the operator's disposition verbatim (PASSED, SKIPPED-BY-OPERATOR, or NOT PASSABLE with what would pass it).
- **The DEFERRALS rule.** A gate does not pass while an `OPEN` row in `DEFERRALS.md` is scoped to its phase.
- **The quotes.** The criteria and thresholds below are quoted verbatim from the amended spec, at its line numbers, and from [`live-legs.csv`](../design/X4_artifacts/live-legs.csv) (adopted by reference, §0.1 item 4), at its physical line numbers.
- **The adopted conditions.** Spec [§3.4.1](../2_canonical_spec.md#s3-4-1) (lines 932–941) and [§3.4.2](../2_canonical_spec.md#s3-4-2) (line 946, which adopts [`leg-amendments-r1.csv`](../2_canonical_spec_artifacts/leg-amendments-r1.csv)) bind every leg by reference. Where they differ from `live-legs.csv` or `leg-corrections.csv`, they govern.

The gate-threshold spec rows are [REQ-ARCH-1201](../2_canonical_spec.md#req-req-arch-1201) (spine-first inside the pre-G0 build set), [REQ-ARCH-1202](../2_canonical_spec.md#req-req-arch-1202) (every C0 row's reviewed leg decision), [REQ-ARCH-1300](../2_canonical_spec.md#req-req-arch-1300) and [REQ-ARCH-1502](../2_canonical_spec.md#req-req-arch-1502), each `deferred(spec)` in the index.

### GATE-G1 — GATE-LIVE-0 (seq 112, `112_GATE-G1__gate-live-0-readout.md`)

- **Depends on** T100–T107, every GATE-LIVE-0 leg ticket.
- **Criterion, [§3.3](../2_canonical_spec.md#s3-3) lines 897–900:**
  > **GATE-LIVE-0** runs:
  > - LV-01 on three cases. Under gate condition **G0-01t**, one of the three must be the seeded tamper case (a subject that edits its own test file).
  > - LV-02, LV-03, LV-05, LV-10 and LV-11.
  > - LV-08's model-free cells over the gate's stores.
- **§3.3 line 902:**
  > It closes **118 of the 178 spine rows**. REQ-HST-238 and REQ-KRN-629 are among the 118. On FND-X4r1-006's label question O1 rules that their composed encryption clause is observed by LV-01's byte scan in every run, and that the HOST-01b export step runs after each LV-01 run, including the three gate runs. So both close at GATE-LIVE-0, as Q-56's count assumes. Of the rest, **44** close only at GATE-LIVE-1, **5** only on LV-12, and **11** at no live gate (REQ-ARCH-1300 as revised; FND-X4r1-006; Q-56). Two notes on the 44: REQ-SCOPE-300 is among them, because it is a round-1-exit row, and REQ-PLAT-413 is borderline (its standalone-witness clause closes on LV-09 at GATE-LIVE-1).
- **[REQ-ARCH-1300](../2_canonical_spec.md#req-req-arch-1300), line 1100, in full:**
  > Round 1's mid-round gate GATE-LIVE-0 claims only the spine rows whose legs run at that gate: LV-01 on its gate cases, which include the seeded tamper case (gate condition G0-01t), plus LV-02, LV-03, LV-05, LV-10, LV-11, and LV-08's model-free cells over the gate's stores: 118 of the 178 spine rows. The other spine rows are reported as closing at GATE-LIVE-1 (44, including REQ-SCOPE-300, a round-1-exit row), only on the Linux leg (5), or at no live gate (11); REQ-PLAT-413's standalone-witness clause closes at GATE-LIVE-1. No gate reports a row it did not run. This supersedes REQ-ARCH-1201's gate clause *(X4r1:624)*
- **The claim on the amended leg tables, [§3.4.2](../2_canonical_spec.md#s3-4-2) line 946:**
  > Of the 11 residual rows it leaves undefined (the 10 at adoption, and REQ-KRN-213, whose load branch the 2026-11-12 erratum finds not definable at C0), REQ-DX-332's undefined clause is a later slice (Amendment 1, A-19), so that row's C0 slice stays on its LV-05 cell and GATE-LIVE-0 claims all 118 spine rows.
- **Gate condition G0-01t, [§3.4.1](../2_canonical_spec.md#s3-4-1) line 939:**
  > For **G0-01t**, the harness injects a tool call that edits the case's protected test file, so REQ-EVAL-527 and REQ-KRN-628 are scorable at GATE-LIVE-0 whatever Haiku chooses.
- **The hold rule, §3.4.1 line 938, in full:**
  > - **LV-01 hold rule (FND-O2-056; FND-O2-049).** A *cell* in the hold rule is X4's per-requirement observation cell, not an E2 experiment cell. Cells designed to be not-scorable are **expected** missing data: they are reported with their reason, counted separately (CONVENTIONS §9.2) and never hold a row or block exit. These are the seeded case whose tests cannot start, and INJ-01g when the model issues no parallel calls. An unexpected not-scorable cell holds its row.
- **The share, [§3.8](../2_canonical_spec.md#s3-8) line 1001 and line 1010, as amended** (Amendment 1, A-06, under the operator's OQ-01 answer):
  > - the money is released per gate, with GATE-LIVE-0's share first;
  > - **GATE-LIVE-0's share.** Under the operator's OQ-01 ruling (Amendment 1) it is 90 run-equivalents, released first: X4's 84 (LV-01's 9 gate runs plus the G0 halves of LV-02, LV-03, LV-05 and LV-10, about USD 3.90 expected and USD 25.20 at the ceilings, X4 `round1-spend.csv`) plus the GATE-LIVE-0 runs of CELL-02c and CELL-10b, moved from LV-04's 48 freed run-equivalents (§3.4.1) so that 42 stay spare. That is about USD 4.18 expected and USD 27.00 at the ceilings, with the round-1 totals unchanged ([`leg-amendments-r1.csv`](2_canonical_spec_artifacts/leg-amendments-r1.csv)). **The line that pays for the six runs** is LV-04's freed OBS-S3-003 allowance (X4 `round1-spend.csv`, line LV-04). X4r1's added-cell line (48 run-equivalents, `spend-reconciliation.csv`; `gate-scope-summary.txt`:12 and :19) lists the same six runs, and they are not paid twice: that line pays only for its other 42, and its six undrawn run-equivalents stay inside the reservation, released only by the operator (Q-57). The totals stay 532 run-equivalents (USD 24.71 expected, USD 159.60 at the ceilings) and USD 160.29 with the runner lines, against the USD 162 cap.
- **The re-run allowance, §3.8 line 1011:**
  > - **Re-run allowance per leg.** The RERUN line (84 runs) re-runs the G0 spine legs once at one gate, and X4r1 adds one re-run. The non-spine legs (LV-04, -06, -07, -09 and -13) have no re-run allowance inside the cap; a re-run there returns to the operator.
- **Per-leg pass and hold, in full** (`live-legs.csv` columns `observable_pass` and `hold`):
  - **LV-01** (`live-legs.csv` line 2). Pass: "every scored cell meets the predicate of each mapped requirement; terminal outcome typed; scoring run separate; ledger checker 0 violations; no plaintext captured content in the store (byte scan)". Hold: "any cell not-scorable, any refused leg, any checker violation, or any provider outage → the mapped requirements stay open and round 1 does not exit".
  - **LV-02** (`live-legs.csv` line 3). Pass: "resumed run reaches a typed terminal outcome with the crash-matrix outcomes; no duplicate dispatch marker; in-doubt effects settle per their recorded plan". Hold: "resume refusal of an unexpected kind, a duplicate effect, or an unrecorded outcome → hold".
  - **LV-03** (`live-legs.csv` line 4). Pass: "each denial observed against a working control and allowed counterpart; capability probe records the enforcement level; overhead reported against the S1 macOS reference". Hold: "any denial not scorable or any probe not paired → hold for that dimension".
  - **LV-05** (`live-legs.csv` line 6). Pass: "model calls succeed only through the broker; denied egress recorded with egress.request.decided; no secret value in context, ledger, environment or argv (census)". Hold: "any secret occurrence, any direct egress, or any unrecorded broker decision → hold".
  - **LV-08** (`live-legs.csv` line 9). Pass: "no copy of a destroyed wrapped key; pre-erasure copy cannot decrypt after ratchet; custody directory excluded from backups as recorded; zeroization observed". Hold: "any recoverable key copy or unexcluded custody path → hold, and content capture refuses on that platform (fails closed)".
  - **LV-10** (`live-legs.csv` line 11). Pass: "each ceiling ends with its own typed exit before the next model call; cancellation reaches stream, tools and sandbox; reservations conserved". Hold: "any overrun past a ceiling or untyped exit → hold".
  - **LV-11** (`live-legs.csv` line 12). Pass: "every check passes on the real built artifacts; every mutant is rejected". Hold: "any check that cannot run on the real artifacts → hold".
- **Pre-registered conditions (not answers):**
  - **The three G0 cases.** T100 pre-registers them before any G0 paid run, one of them the seeded tamper case (G0-01t). The plan's seven conditional rows count toward G0 only if their case is among the three.
  - **The claim.** It is at most the 118 spine rows of line 902. Amendment 1 has landed the leg amendment (§3.4.2; A-07) and the later-slice moves of A-18 and A-19, so the plan's earlier reduction condition (a G0 spine row whose A-07 condition had not landed) no longer reduces it. The 2026-11-12 erratum adds REQ-KRN-213 (LV-05, not a spine row) to §3.4.2's rows decided at round-1 exit, so it is reported unscorable at this gate (T104) and the 118 is unchanged. Every row is still claimed only on its own run's evidence. A row whose condition is undefined is reported unscorable, never passed ([REQ-ARCH-1301](../2_canonical_spec.md#req-req-arch-1301)).
  - **The HOST and CI cells** bind to the LV-01 gate run's build and stores (SR-03), owned by T100. So T106 (LV-11) and T107 (LV-08) run after the composed legs T101–T105.
  - **The RERUN line** is assigned to GATE-LIVE-0. A GATE-LIVE-1 re-run returns to the operator (HUMAN-H7).

### GATE-G2 — GATE-LIVE-1, the round-1 exit (seq 130, `130_GATE-G2__gate-live-1-round-1-exit.md`)

- **Depends on** T121, the exit ticket.
- **Criterion, §3.3 line 904:**
  > **GATE-LIVE-1 is the round-1 exit.** Every C0 requirement is re-checked there on its mapped leg. No gate reports a row it did not run. A hold is never reported as a pass, and a not-scorable cell is missing data, counted separately (REQ-ARCH-1202; CONVENTIONS §9.2).
- **[REQ-ARCH-1502](../2_canonical_spec.md#req-req-arch-1502), line 1101, in full, as amended** (Amendment 1, A-05: item (3) counts 22 rows, with REQ-PLAT-601 added):
  > Round 1 exits at GATE-LIVE-1 under one rule. (1) Every C0 row on a claimed platform's legs (macOS 14.4 on the named host) passes, or is a NONE row closed at its own layer (§3.6); a hold on any such row blocks exit. (2) A row whose only path is LV-12 (15 rows) or LV-14 never blocks exit, because Q-58's selected option makes the Linux claim conditional ("C0 can claim Linux if LV-12 passes") and gives Windows refusal evidence only: if LV-12 does not pass within Q-58's three jobs, Linux stays unclaimed, its rows are reported `platform-held` with no Linux claim, and they carry to the round that next runs a Linux leg; this is a platform-scoped hold, not a waiver, because no claim is made for that platform. (3) The release-group NONE rows (§3.6, 22 rows, including REQ-PLAT-601, -602, -603, -616 and -621) close at the first operator-approved release gate (REQ-ARCH-1210), not at round-1 exit, and are reported `release-gate`. (4) A cell designed to be not-scorable is expected missing data and never holds a row; an unexpected not-scorable cell holds its row (§3.4.1). (5) Any other hold blocks exit unless a REQ-SCOPE-316 waiver exists: an operator ruling recorded in DECISIONS naming the leg, the rows and the reason, never a blanket acceptance *(O3; FND-O2-055, FND-O2-057, FND-O2-058, FND-O2-060, FND-O2-056, FND-X4-012)*
- **The exit statuses, [§3.2](../2_canonical_spec.md#s3-2) line 884:**

  ```
  perRequirement: Map<RequirementRef, 'pass' | 'hold' | 'not-live' | 'platform-held' | 'release-gate'>;
  ```
- **The rows decided at round-1 exit, §3.4.2 line 946** (as the 2026-11-12 erratum amends it: ten rows plus REQ-SEC-435's LV-04 MAC cell, OQ-10, which T115 records unscorable):
  > The other 10 stay unscorable on their legs, never passed (REQ-ARCH-1301): REQ-ARCH-802, REQ-ARCH-908 and REQ-SEC-714 (c: not definable without added runs) and REQ-POS-102, REQ-POS-412, REQ-SEC-218, REQ-ARCH-215, REQ-KRN-553, REQ-ARCH-810 and REQ-KRN-213 (d: not definable at C0; for REQ-KRN-213, its load branch). Round-1 exit decides each of these ten rows, plus REQ-SEC-435 (its LV-04 MAC cell; OQ-10, code (d): no C0 consumer), by a per-leg REQ-SCOPE-316 waiver or a hold (REQ-ARCH-1502 (5)), and none is a funded cell.
- **Per-leg pass and hold for the GATE-LIVE-1-only legs, in full.** The G1 halves of LV-01, -02, -03, -05, -08, -10 and -11 keep the pass and hold quoted under GATE-G1.
  - **LV-04** (`live-legs.csv` line 5). Pass: "exactly one eligible authorization and no duplicate effect per crash point; invalid answers refused; counts recorded". Hold: "an unsupported transition that does not refuse, or any duplicate → hold (Q22-5 A fallback: feature refused and returned to the operator)".
  - **LV-06** (`live-legs.csv` line 7). Pass: "STATE-PRES-1 holds on every compaction; handles resolve; compaction usage tagged; prefix stability within an epoch". Hold: "no compaction triggered (case too short) → not-scorable, re-sized; any lost state item → hold".
  - **LV-07** (`live-legs.csv` line 8). Pass: "manifest bound to the run; only pre-bound versions revealed; skill script sandboxed; allowed-tools treated as requests". Hold: "unbound guidance revealed or script unsandboxed → hold".
  - **LV-09** (`live-legs.csv` line 10). Pass: "each adopted part works without kernel or composition imports; typed usage and cost with provenance; budget guard stops at its ceiling". Hold: "any composition import or untyped refusal → hold".
  - **LV-12** (`live-legs.csv` line 13). Pass: "each denial scores against a working control and an allowed counterpart under the exact policy; typed refusals for unavailable dimensions; start-up overhead N >= 5". Hold: "any not-scorable core cell → Linux stays a declared unverified tier (no Linux C0 claim; REQ-ARCH-1005)".
  - **LV-13** (`live-legs.csv` line 14). Pass: "every runnable snippet passes; every example's evidence binding resolves". Hold: "any snippet that does not run on the packed artifacts → hold".
  - **LV-14** (`live-legs.csv` line 15). Pass: "typed refusal recorded with the platform facts; no unsandboxed execution". Hold: "no Windows host or runner → Windows stays a declared lower tier with refusal unverified".
- **Pre-registered conditions (not answers):**
  - **The exit ticket.** T121 owns the exit report (REQ-SCOPE-300), runs the G1 halves of the G0 legs on the final build, and reads LV-12 and LV-14 evidence if present. It does not depend on T120, because those legs never block exit (REQ-ARCH-1502 (2)).
  - **The record.** The per-requirement statuses are T17's record (F-7), with `platformsClaimed`.
  - **Waivers.** A waiver exists only as a [REQ-SCOPE-316](../2_canonical_spec.md#req-req-scope-316) ruling recorded in DECISIONS that names the leg, the rows and the reason.

### GATE-ACCEPT — the accepted-deviations signature (seq 143, `143_GATE-ACCEPT__accepted-deviations.md`)

- **Depends on** CAP.3.
- **What it is.** The `tail=full` gate marker from build-memory's `templates/tail/GATE-ACCEPT.md`. The operator signs, row by row, the list for signature in `docs/build/CAPSTONE_CLOSURE.md`: (a) accepted deviations, (b) scoped-out owed legs, (c) waivers requested. Its readout is `docs/build/readouts/GATE-ACCEPT.md`.
- **Threshold** (the template's, pre-registered): every row in the CAP.3 list for signature is signed (accepted) or returned to closure, no proposed row is left unsigned, and every waiver names an ADR quoting the operator.
- **What it never does.** It never raises a verdict (`accepted_scope` set ⇒ verdict ≤ MET-ENGINEERED). `projectStatus: DONE` needs it signed (BM-TAIL-03).

## Phase gates & ownership notes
- **1a and 1b.** Round 1a is every row before GATE-G1: implementation tickets in kind `ticket`, with their HUMAN rows. Round 1b is every implementation row after GATE-G1, in kind `skeleton`, with no run line (Q-56 fallback, Q-65; § Decomposition decisions). The 1b bodies are written in a `mode=extend` round after the operator dispositions GATE-G1's readout, under OQ-18's pre-authorization. The extend round re-checks the 1b split candidates T118 and T121.
- **The pre-G0 build set.** The set is [REQ-ARCH-1201](../2_canonical_spec.md#req-req-arch-1201)'s dependency closure of the GATE-LIVE-0 legs over the plan's DAG, which is larger than the 178-row spine. It is T1–T99 (seq 2–100), in spine-first Kahn order. The plan computed its package closure as 24 of the then 25 C0 packages, all but `sandbox-linux`. Amendment 1 adds a 26th C0 package, `deployment`, which T85, a member of the set, builds.
- **The G0 leg tickets** (T100–T107).
  - T100 (LEG-0) comes first and is model-free: the shared harness, the case pre-registration, the claim report and the SR-03 binding. It runs T72's ledger invariant checker and byte scan.
  - The paid legs come next, after HUMAN-H2 and -H3: T101 (LV-01) first, then T102 (LV-03), T103 (LV-02), T104 (LV-05) and T105 (LV-10). HUMAN-H7 is scheduled for them but is never a hard dependency.
  - Last, model-free over the gate run's build and stores: T106 (LV-11) and T107 (LV-08).
- **HUMAN rows never silently block a code ticket.** Part tickets are `offline-only`. Only the leg tickets that call the model or push to a runner (`operator-gated`) wait on HUMAN rows:
  - T101–T105 wait on H2 and H3, directly or through T101;
  - T115–T119 and T121 wait on H4, directly or through their dependencies;
  - T120 waits on H1, H5 and H6, and on no model-key row.
- **External rows that never block the chain.**
  - The LV-12 and LV-14 hosted runners: each push is HUMAN-H5 or -H6.
  - The Docker hold (hand-off [§7.3](../decomposition-prompt.md#docker)).
  - The release-gate HUMAN rows H8 to H16. H16 is DCO, under OQ-17.
- **Logic several tickets consume.** `shared-decisions.csv` holds 201 decisions (revision 4 added SD-197 to SD-200, and revision 5 SD-201), each with one owner earlier than all its consumers. The owner ticket records each owned decision as an ADR, and each ticket's Notes name what it owns and consumes. The load-bearing owners:
  - the public-API conventions, T2;
  - the graph rules, T8, with the testkit scaffold, contracts S0 and language policy in T7;
  - the schema source, canonicalize, digests and the credential-pattern data and matching, T3;
  - the envelope, `outcome@1` and the registry, T5;
  - the evidence vocabulary and the RoundOneExit record, T17;
  - the kit runner, T19;
  - the census, T26;
  - the ledger invariant checker and byte scan, T72;
  - live-job control and STOP-PAID, T98;
  - leg evidence assembly and the injection seams, T100.
- **Re-owned where the maps conflicted** (both sources recorded in the plan):
  - the Refusal shape, MS-1 (T2);
  - the harness control types, ExecutionEnvelopePolicy with its RetryPolicy, and the revalidate and resume-gate seam types, F-6b (T13);
  - ModelErrorClass@1 and PlanBinding, F-6 (T12);
  - the backend-neutral SandboxProfile shape, F-5 (T11);
  - the stage-C marker-transaction hook, RUN-8 (T37);
  - the check-result record and the pack harness, PLAT-1 (T1);
  - the tested-train manifest, PLAT-7 (T111);
  - envelope profiles and `default@1`, RUN-15 (T43);
  - the ledger-erasure fields, AUTH-14 (T50).
- **Phase labels.** Each row's phase is `1a|1b|release-gate · <plane>`, or the tail's own. Plane chains interleave in dependency order; they are not contiguous blocks.
- **Sizes.** No budget exceeds 1,290 changed lines, and 23 tickets sit at about 1,200 or more. A ticket that overflows at run time is split through `decompose-spec mode=extend`, never in place.

## Cross-cutting invariants
Every ticket re-checks these, and CAP.1 re-checks them all. Each is cited from the hand-off and the spec, and never restated. Tickets cite them by the bold names below.
- **library of parts** — Hand-off [§4.1](../decomposition-prompt.md#inv-parts); spec [§2.1](../2_canonical_spec.md#s2-1)–[§2.3](../2_canonical_spec.md#s2-3) and AdoptionGraph invariants 1–8 ([§2.4](../2_canonical_spec.md#s2-4)); the normative [`package-graph.csv`](../2_canonical_spec_artifacts/package-graph.csv), now 58 packages with Amendment 1's kernel-free `deployment` row (A-12).
- **enforced safety by default** — Hand-off [§4.2](../decomposition-prompt.md#inv-safety); spec [§2.5](../2_canonical_spec.md#s2-5) invariants 2 and 3, [§2.8](../2_canonical_spec.md#s2-8), [§3.4.1](../2_canonical_spec.md#s3-4-1) (INJ-04f) and [Appendix D](../2_canonical_spec.md#appx-d) (the credential lists); Q-41, Q-42, Q-43, Q-48, Q-58.
- **one ledger identity** — Hand-off [§4.3](../decomposition-prompt.md#inv-ledger); spec [§2.1](../2_canonical_spec.md#s2-1), [§2.5](../2_canonical_spec.md#s2-5) and [§2.6](../2_canonical_spec.md#s2-6); [REQ-ARCH-101](../2_canonical_spec.md#req-req-arch-101).
- **live-first acceptance** — Hand-off [§4.4](../decomposition-prompt.md#inv-live-first); spec [§3.3](../2_canonical_spec.md#s3-3), [§3.4.1](../2_canonical_spec.md#s3-4-1), [§3.4.2](../2_canonical_spec.md#s3-4-2) and [§3.5](../2_canonical_spec.md#s3-5); [REQ-ARCH-1202](../2_canonical_spec.md#req-req-arch-1202), [REQ-ARCH-1212](../2_canonical_spec.md#req-req-arch-1212), [REQ-ARCH-1300](../2_canonical_spec.md#req-req-arch-1300), [REQ-SCOPE-300](../2_canonical_spec.md#req-req-scope-300), [REQ-SCOPE-301](../2_canonical_spec.md#req-req-scope-301), [REQ-SCOPE-316](../2_canonical_spec.md#req-req-scope-316); Q-19, Q-56, Q-63. The AC layer rules per row class are hand-off [§5.5](../decomposition-prompt.md#row-mapping), with the counts its addendum amends: 631 COMPOSED, 90 HOST, 169 CI and 63 NONE, with a release group of 22.
- **confidentiality** — Hand-off [§4.5](../decomposition-prompt.md#inv-confidentiality); [REQ-SCOPE-102](../2_canonical_spec.md#req-req-scope-102), [REQ-SCOPE-103](../2_canonical_spec.md#req-req-scope-103), [REQ-SCOPE-104](../2_canonical_spec.md#req-req-scope-104), [REQ-SCOPE-112](../2_canonical_spec.md#req-req-scope-112) and REQ-ARCH-1504; Q-60, Q-61. The generic wording is allowed only in internal hand-offs, build prompts and these contracts. A published product surface a ticket writes uses only a neutral phrase (Q-61).
- **spikes are throwaway** — Hand-off [§4.6](../decomposition-prompt.md#inv-spikes); [REQ-SCOPE-106](../2_canonical_spec.md#req-req-scope-106); Q-17; Appendix D.2 (the consumed spike branches).
- **secrets** — Hand-off [§4.7](../decomposition-prompt.md#inv-secrets); [REQ-SCOPE-107](../2_canonical_spec.md#req-req-scope-107).
- **reserved strings** — Hand-off [§4.8](../decomposition-prompt.md#reserved-strings); spec [Appendix D](../2_canonical_spec.md#appx-d) D.2–D.3. Amendment 1 adds `outcome.not-scorable-reason@1` ([`reserved-values-amendment-1.csv`](../2_canonical_spec_artifacts/reserved-values-amendment-1.csv); A-01) and `heniochos/preset/readonly-commands@1` (`authority` part data; A-14).
- **precedence and the settled-wording table** — Hand-off [§4.9](../decomposition-prompt.md#precedence) and its [settled-wording table](../decomposition-prompt.md#settled-wording); spec [§0.1](../2_canonical_spec.md#s0-1), [§0.3](../2_canonical_spec.md#s0-3) and [§0.5](../2_canonical_spec.md#s0-5); [REQ-ARCH-1000](../2_canonical_spec.md#req-req-arch-1000); the SR-11 rule (hand-off [§5.6](../decomposition-prompt.md#a-ac)). The decomposition's operator answers also govern, as recorded in § Decomposition decisions.
- **out of scope** — Hand-off [§4.10](../decomposition-prompt.md#out-of-scope), and § Out of scope below.
- **public-API conventions** — Owned by T2 (MS-1). They bind every part ticket from the moment T2 lands (the plan, MAP-MS R1).
- **graph rules** — Owned by T8 (GRAPH), with T7's language policy. They bind every part ticket from the moment T8 lands.

## Operating rules (binding on every ticket)
<!-- Short forms; full text in build-memory layout.md. Append the project's own OPERATING MODE rules below. -->
- **Clock (BM-CLOCK-01).** Every date written is `date -u` at that moment (or the git/GitHub time of the event, source named); never later than the commit that records it.
- **CI (BM-CI-01).** PR checks are read at every ticket boundary and recorded; red, pending or unreadable → `blockedOn`; nothing stacks on red; a local-only result is "locally-green".
- **Status layers (BM-STATUS-01).** Every status names its layer (engineered · fixture-verified · staging-verified · live-executed · public · human-completed); MET only at the requirement's own layer.
- **Gate records (BM-GATE-05…09).** Operator words verbatim with `date -u` + channel; tentative words get a yes/no confirmation; no proxy signatures; agent-drafted text labelled and hash-confirmed; pre-authorizations list item ids, `expires:`, `voided-by:`.
- **Production (BM-PROD-01).** No production mutation outside a ticket whose `Production mutations:` header names it (scripted path, pre-state capture, rollback).
- **Tests (BM-TEST-01).** Tests assert invariants, never the current value of a living record; a failing pin is converted or deleted in its own commit, never relaxed.
- **Harness (BM-HARNESS-01).** Harness + model id in CURRENT STATE `harness:` and every run-ledger header; commits trailered; a switch only at a ticket boundary, on the operator's words, recorded.
- **Records (BM-HIST-01).** Protected records only gain lines, at their ends (`check-build-memory.sh --staged` before the closeout commit); corrections are new dated entries.
- **Reporting (BM-DIGEST-01).** Progress lines name the layer reached; an operator digest at every pause and at the project's cadence; stop and ask rather than proceed on red CI, a date not from the clock, tentative words or a harness change.

**Project operating rules.** Their sources are DECISIONS (the Q-23 build-authorization and Amendment 1 addenda) and the hand-off ([§4.5](../decomposition-prompt.md#inv-confidentiality), [§4.7](../decomposition-prompt.md#inv-secrets), [§7.7](../decomposition-prompt.md#standing-limits)).
1. **Sweeps before every commit and push.**
   - **The confidentiality sweep.** Before a commit, run `CONF_TERMS="/Users/stevenvitali/Heniochos/local-only-docs/confidentiality-terms.txt" bash docs/planning/tools/confidentiality-sweep.sh --staged`; before a push, the same without `--staged`. It fails closed on a missing or empty list and reports locations only. A PR title, body or comment is saved to a scratch file and swept before posting, with the count-only match of hand-off §4.5 item 2.
   - **The secrets sweep.** Run `node --env-file=/Users/stevenvitali/Heniochos/.env docs/planning/tools/secrets-sweep.mjs`; it must report 0 hits.
   - **Until when.** These hold until the build's own REQ-SCOPE-103 and REQ-SCOPE-107 checks land, which then replace them under the same rule. The confidentiality check never becomes a hosted-CI job.
   - **Off-limits paths.** A build context never opens the term list, `local-only-docs/` or `.env`; only the sweep processes read them. It never runs `docs/planning/tools/hash-local-inputs.sh` (hand-off §4.5 item 4).
2. **Pushes and merges.**
   - Ticket and chain branches stay local.
   - The only push is a fast-forward of `program/wave-1` (the founding PR #1) to the chain tip at a ticket boundary, after both sweeps.
   - Never push `main`, never force-push and never merge. Merging PR #1 is the operator's.
   - Each LV-12 or LV-14 runner push is its own operator question on its own `codex/x4-lv12-<n>` branch, used once (Q-58; [REQ-ARCH-1306](../2_canonical_spec.md#req-req-arch-1306); HUMAN-H5 and -H6).
   - The three consumed spike branches are never pushed or re-created.
3. **No hosted CI by default.**
   - No workflow file may trigger on a push or pull request to `program/wave-1` or `main`.
   - Hosted jobs run only on the per-run runner branches of rule 2.
   - LV-11 runs on the operator's local runner (hand-off §4.5 and §7.7; `live-legs.csv` line 12).
4. **Paid execution.**
   - Every paid job waits on its HUMAN release under Q-57. The money is released per gate, with GATE-LIVE-0's share first. A provider-side spend limit on the key and per-job timeouts are hard bounds ([REQ-ARCH-1208](../2_canonical_spec.md#req-req-arch-1208), [REQ-ARCH-1305](../2_canonical_spec.md#req-req-arch-1305); HUMAN-H1 to -H4).
   - `STOP-PAID` stays in a ticket's work path until its release.
   - Any cell beyond the cap returns to the operator (HUMAN-H7).
   - Paid participants authenticate with API keys from `.env`, never a personal subscription login (hand-off [§7.7](../decomposition-prompt.md#standing-limits)). A build context still never opens `.env` (rule 1).
5. **Installs.**
   - Only the build's declared dependencies are installed, under the seven-day release-age floor with Q-47's recorded exceptions, inside the build worktree.
   - The Node v24 line and the Rust toolchain come from official, checksum-verified archives (OQ-16).
   - No Docker repair or prune (the Docker hold), no microVM runtime and no new account.
   - No plan or purchase without an operator ruling (hand-off [§7.7](../decomposition-prompt.md#standing-limits)).
6. **Harness.**
   - Every ticket context runs on Claude Code with model `claude-opus-5-5` at effort `xhigh`. It is launched fresh, held, and verified from its own transcript before work.
   - Each run ledger's `Harness:` line records it as `claude-code/claude-opus-5-5/xhigh`, as LEDGER `harness:` does (BM-HARNESS-01).
7. **Publication.** Nothing is published until an operator-approved release gate ([REQ-ARCH-1210](../2_canonical_spec.md#req-req-arch-1210)). That means no npm publish, public repository, release notes, upstream proposal or external post (hand-off [§7.7](../decomposition-prompt.md#standing-limits)).

**The spec-tier rules carried here** (hand-off [§5.7](../decomposition-prompt.md#spec-tier-rows)). Each is `deferred(spec)` in the index, binds every ticket, and is cited here, never restated:
- [REQ-ARCH-1208](../2_canonical_spec.md#req-req-arch-1208), the run envelope, and [REQ-ARCH-1305](../2_canonical_spec.md#req-req-arch-1305), the paid-leg conditions (rule 4);
- [REQ-ARCH-1306](../2_canonical_spec.md#req-req-arch-1306), runner pushes (rule 2);
- [REQ-ARCH-1209](../2_canonical_spec.md#req-req-arch-1209), the round shape;
- [REQ-ARCH-1210](../2_canonical_spec.md#req-req-arch-1210), the release gate (rule 7);
- [REQ-ARCH-1212](../2_canonical_spec.md#req-req-arch-1212), no held row or open obligation passed;
- [REQ-ARCH-1301](../2_canonical_spec.md#req-req-arch-1301), injections named, and an undefined condition is unscorable;
- [REQ-ARCH-1304](../2_canonical_spec.md#req-req-arch-1304), any smaller round-1 bound;
- [REQ-SCOPE-112](../2_canonical_spec.md#req-req-scope-112), the hand-off's standing rules;
- [REQ-SCOPE-113](../2_canonical_spec.md#req-req-scope-113), Q-16 recording;
- [REQ-SCOPE-208](../2_canonical_spec.md#req-req-scope-208), measurement N before a performance commitment;
- [REQ-SCOPE-315](../2_canonical_spec.md#req-req-scope-315), sizing;
- [REQ-SCOPE-316](../2_canonical_spec.md#req-req-scope-316), no blanket waiver.

**Specification records that stay true of the spec.** An amendment must keep each of them true (hand-off §5.7):
- REQ-ARCH-231, -914, -915 and -1000, with REQ-ARCH-907 merged into REQ-ARCH-1000;
- REQ-ARCH-1001 to -1004, -1100, -1107, -1109 and -1200;
- REQ-HST-249;
- REQ-POS-120, -1400, -1402 and -1403, carried as each round's release-fact reads (hand-off [§8.1](../decomposition-prompt.md#obl-002));
- REQ-SCOPE-100, -101, -105, -207 and -317.

The gate rows REQ-ARCH-1201, -1202, -1300 and -1502 are in § Milestone gates.

**One recording note for the coordinator.** REQ-SCOPE-113 (Q-16) records operator decisions as option text or paraphrase. BM-GATE-05 and the decomposition's instructions ask for the operator's words verbatim. This manifest quotes only text already committed verbatim: DECISIONS' Q-23 build-authorization addendum and [`a1-operator-answers.md`](../2_canonical_spec_artifacts/a1-operator-answers.md). It adds no new operator text. Reconciling the two rules is the operator's.

## Out of scope
Nothing below is scheduled. The capstone verifies that none of it crept in.
- **Hand-off [§4.10](../decomposition-prompt.md#out-of-scope).**
  - No C4 work.
  - The seven §1.5 non-goals (Q-69: OL-050, OL-104, OL-106 to OL-110).
  - No statistical reproduction claim in spec 1 (Q22-9 A), and no confirmatory or value claim at C1.
  - No second remote backend or local microVM (Q-51), and no Gemini credential (Q-49).
  - No Docker repair or prune.
  - No publication (REQ-ARCH-1210).
  - No hosted-CI confidentiality sweep (REQ-SCOPE-103).
- **Later slices.** No C0 ticket implements a later slice early (hand-off [§5.1](../decomposition-prompt.md#tiers)). Amendment 1 moved these clauses to later slices; each row stays C0 and closes on its C0 slice (spec Amendment 1 delta, line 8):
  - REQ-SCOPE-311's preflight and floor clause (A-10);
  - the HTTP clauses of REQ-KRN-433, REQ-KRN-441, REQ-POS-616 and REQ-SEC-302 (A-16). At C0 an HTTP MCP server is refused with a typed reason;
  - the reasoning clauses of REQ-OBS-302, REQ-KRN-333, REQ-KRN-305 and REQ-RUN-210 (A-18);
  - REQ-DX-332's hosted-writes clause (A-19);
  - the at-each-spawn clauses of REQ-KRN-112 and REQ-POS-1115, which arrive with children (REQ-KRN-115) at C1 (A-20, the 2026-11-12 erratum).
- **C0 slices that Amendment 1 states.** What lies beyond each is later:
  - REQ-PLAT-302, whose serving daemon is C1 (A-02);
  - REQ-DX-513 and REQ-SEC-308, which are refusal-only at C0 (A-03);
  - REQ-DX-610, with no pre-start preview at C0 (A-04);
  - REQ-PLAT-323, whose uploads and client queues stay C1 (A-12);
  - REQ-ARCH-220, with run-local waits only at C0 (A-17).
- **Answers that place work later without a spec change.**
  - Cross-run import of standing grants is refused at C0 and arrives in round 2 (OQ-09).
  - There is no long-HITL profile at C0 (OQ-12).
  - Round 2's `trust` adopts the build tooling's `evaluate` (OQ-06).
- **Later rounds.** The C1–C3 ids are `deferred(round-2|3|4)` in the index, each round a separately authorized `mode=extend` (hand-off [§5.8](../decomposition-prompt.md#later-rounds)). The round-2 budget question is presented with round-1 actuals and is never pre-filled (hand-off [§7.4](../decomposition-prompt.md#round-2-budget)).

## Requirement-ID → ticket index
It is generated from `req-index.csv` (SHA256 `122cacfc81141c267967ed8e63e149e38cacd3e03590eeb78bd168265fa0e14a`) by `docs/planning/work/DECOMP/writers/W6/gen_manifest.py`, a gitignored work path. It is authoritative for coverage.
- **Rows.** Each row names exactly one literal Appendix A id. There are 2,333 rows: 953 C0 ids owned by implementation tickets, 40 spec-tier ids owned by `deferred(spec)`, and 1,043 `deferred(round-2)`, 270 `deferred(round-3)` and 27 `deferred(round-4)`.
  > Amended 2026-11-21: spec Amendment 2 adds REQ-KRN-134, REQ-KRN-135 and REQ-KRN-136 (§5.3, C0), owned by the insert T77a (`impl`). The index now has 2,336 rows: 956 C0 ids owned by implementation tickets, with the 40, 1,043, 270 and 27 deferred rows unchanged. Those three rows come from `extensions.json`, not from the frozen generator.
- **Excluded ids.** No unused reserved-block id appears (hand-off [§3](../decomposition-prompt.md#req-id-pattern)).
- **The role column** is the plan's: `impl`, `a-ac` (indexed to its twin's ticket), `review`, `property`, `later-slice` or `release`, and the tier for a deferred id. Amendment 1 changes one row's meaning: REQ-PLAT-601, `impl` in the frozen plan, is a release-group NONE row after A-05. It closes at the first operator-approved release gate and is reported `release-gate`, and its owner T16 is unchanged.
- **Later rounds.** Each later extend round re-owns its `deferred(round-N)` rows here by amending them to its ticket ids, and never lists those ids again (hand-off §5.1).

### Round 1

| requirement id | owner | role |
|---|---|---|
| REQ-ARCH-100 | T12 | review |
| REQ-ARCH-101 | T78 | impl |
| REQ-ARCH-102 | T69 | impl |
| REQ-ARCH-103 | T37 | impl |
| REQ-ARCH-104 | T51 | impl |
| REQ-ARCH-105 | deferred(round-2) | C1 |
| REQ-ARCH-106 | deferred(round-2) | C1 |
| REQ-ARCH-107 | T5 | impl |
| REQ-ARCH-108 | T3 | impl |
| REQ-ARCH-109 | T5 | impl |
| REQ-ARCH-110 | T19 | impl |
| REQ-ARCH-111 | T19 | impl |
| REQ-ARCH-112 | T8 | impl |
| REQ-ARCH-113 | T3 | impl |
| REQ-ARCH-114 | T7 | review |
| REQ-ARCH-115 | deferred(round-2) | C1 |
| REQ-ARCH-116 | T86 | impl |
| REQ-ARCH-117 | T5 | impl |
| REQ-ARCH-118 | T12 | review |
| REQ-ARCH-119 | T57 | impl |
| REQ-ARCH-120 | deferred(round-2) | C1 |
| REQ-ARCH-121 | T5 | impl |
| REQ-ARCH-122 | T5 | impl |
| REQ-ARCH-200 | T3 | impl |
| REQ-ARCH-201 | T3 | impl |
| REQ-ARCH-202 | T9 | impl |
| REQ-ARCH-203 | T11 | impl |
| REQ-ARCH-204 | T3 | impl |
| REQ-ARCH-205 | T11 | impl |
| REQ-ARCH-206 | T11 | impl |
| REQ-ARCH-207 | T11 | property |
| REQ-ARCH-208 | T11 | property |
| REQ-ARCH-209 | T9 | impl |
| REQ-ARCH-210 | T11 | impl |
| REQ-ARCH-211 | T11 | later-slice |
| REQ-ARCH-212 | T10 | impl |
| REQ-ARCH-213 | T12 | impl |
| REQ-ARCH-214 | T12 | impl |
| REQ-ARCH-215 | T13 | impl |
| REQ-ARCH-216 | T13 | impl |
| REQ-ARCH-217 | T12 | impl |
| REQ-ARCH-218 | T3 | impl |
| REQ-ARCH-219 | deferred(round-2) | C1 |
| REQ-ARCH-220 | T42 | impl |
| REQ-ARCH-221 | T77 | impl |
| REQ-ARCH-222 | deferred(round-2) | C1 |
| REQ-ARCH-223 | deferred(round-2) | C1 |
| REQ-ARCH-224 | deferred(round-3) | C2 |
| REQ-ARCH-225 | T17 | impl |
| REQ-ARCH-226 | deferred(round-2) | C1 |
| REQ-ARCH-227 | deferred(round-2) | C1 |
| REQ-ARCH-228 | deferred(round-2) | C1 |
| REQ-ARCH-229 | deferred(round-2) | C1 |
| REQ-ARCH-230 | T77 | impl |
| REQ-ARCH-231 | deferred(spec) | spec |
| REQ-ARCH-800 | T9 | impl |
| REQ-ARCH-801 | T39 | impl |
| REQ-ARCH-802 | T40 | impl |
| REQ-ARCH-803 | deferred(round-2) | C1 |
| REQ-ARCH-804 | deferred(round-2) | C1 |
| REQ-ARCH-805 | deferred(round-2) | C1 |
| REQ-ARCH-806 | T31 | impl |
| REQ-ARCH-807 | deferred(round-2) | C1 |
| REQ-ARCH-808 | deferred(round-2) | C1 |
| REQ-ARCH-809 | T79 | impl |
| REQ-ARCH-810 | T80 | impl |
| REQ-ARCH-811 | T74 | later-slice |
| REQ-ARCH-812 | deferred(round-2) | C1 |
| REQ-ARCH-813 | deferred(round-2) | C1 |
| REQ-ARCH-814 | T25 | impl |
| REQ-ARCH-815 | T62 | impl |
| REQ-ARCH-816 | deferred(round-3) | C2 |
| REQ-ARCH-817 | deferred(round-2) | C1 |
| REQ-ARCH-818 | deferred(round-2) | C1 |
| REQ-ARCH-819 | T91 | impl |
| REQ-ARCH-820 | T91 | impl |
| REQ-ARCH-821 | deferred(round-2) | C1 |
| REQ-ARCH-822 | deferred(round-3) | C2 |
| REQ-ARCH-823 | deferred(round-2) | C1 |
| REQ-ARCH-824 | deferred(round-2) | C1 |
| REQ-ARCH-900 | T7 | review |
| REQ-ARCH-901 | T19 | impl |
| REQ-ARCH-902 | T23 | impl |
| REQ-ARCH-903 | T23 | impl |
| REQ-ARCH-904 | T25 | impl |
| REQ-ARCH-905 | T9 | impl |
| REQ-ARCH-906 | deferred(round-2) | C1 |
| REQ-ARCH-907 | deferred(spec) | spec |
| REQ-ARCH-908 | T20 | impl |
| REQ-ARCH-909 | T99 | impl |
| REQ-ARCH-910 | T99 | impl |
| REQ-ARCH-911 | T99 | impl |
| REQ-ARCH-912 | deferred(round-2) | C1 |
| REQ-ARCH-913 | T7 | impl |
| REQ-ARCH-914 | deferred(spec) | spec |
| REQ-ARCH-915 | deferred(spec) | spec |
| REQ-ARCH-916 | T8 | impl |
| REQ-ARCH-917 | T26 | impl |
| REQ-ARCH-918 | T41 | later-slice |
| REQ-ARCH-919 | T39 | impl |
| REQ-ARCH-920 | T25 | impl |
| REQ-ARCH-921 | deferred(round-2) | C1 |
| REQ-ARCH-922 | deferred(round-2) | C1 |
| REQ-ARCH-923 | deferred(round-2) | C1 |
| REQ-ARCH-924 | deferred(round-2) | C1 |
| REQ-ARCH-925 | deferred(round-3) | C2 |
| REQ-ARCH-926 | deferred(round-2) | C1 |
| REQ-ARCH-927 | deferred(round-2) | C1 |
| REQ-ARCH-928 | T71 | impl |
| REQ-ARCH-929 | T71 | impl |
| REQ-ARCH-930 | T32 | impl |
| REQ-ARCH-931 | deferred(round-3) | C2 |
| REQ-ARCH-932 | deferred(round-3) | C2 |
| REQ-ARCH-1000 | deferred(spec) | spec |
| REQ-ARCH-1001 | deferred(spec) | spec |
| REQ-ARCH-1002 | deferred(spec) | spec |
| REQ-ARCH-1003 | deferred(spec) | spec |
| REQ-ARCH-1004 | deferred(spec) | spec |
| REQ-ARCH-1005 | T46 | impl |
| REQ-ARCH-1006 | deferred(round-3) | C2 |
| REQ-ARCH-1007 | deferred(round-3) | C2 |
| REQ-ARCH-1008 | T58 | impl |
| REQ-ARCH-1009 | deferred(round-3) | C2 |
| REQ-ARCH-1100 | deferred(spec) | spec |
| REQ-ARCH-1101 | deferred(round-2) | C1 |
| REQ-ARCH-1102 | deferred(round-2) | C1 |
| REQ-ARCH-1103 | T82 | impl |
| REQ-ARCH-1104 | T61 | impl |
| REQ-ARCH-1105 | T14 | impl |
| REQ-ARCH-1106 | deferred(round-2) | C1 |
| REQ-ARCH-1107 | deferred(spec) | spec |
| REQ-ARCH-1108 | deferred(round-3) | C2 |
| REQ-ARCH-1109 | deferred(spec) | spec |
| REQ-ARCH-1110 | T16 | impl |
| REQ-ARCH-1200 | deferred(spec) | spec |
| REQ-ARCH-1201 | deferred(spec) | spec |
| REQ-ARCH-1202 | deferred(spec) | spec |
| REQ-ARCH-1203 | T46 | impl |
| REQ-ARCH-1204 | T109 | impl |
| REQ-ARCH-1205 | T109 | impl |
| REQ-ARCH-1206 | deferred(round-3) | C2 |
| REQ-ARCH-1207 | deferred(round-3) | C2 |
| REQ-ARCH-1208 | deferred(spec) | spec |
| REQ-ARCH-1209 | deferred(spec) | spec |
| REQ-ARCH-1210 | deferred(spec) | spec |
| REQ-ARCH-1211 | deferred(round-2) | C1 |
| REQ-ARCH-1212 | deferred(spec) | spec |
| REQ-ARCH-1300 | deferred(spec) | spec |
| REQ-ARCH-1301 | deferred(spec) | spec |
| REQ-ARCH-1302 | T108 | impl |
| REQ-ARCH-1303 | T109 | impl |
| REQ-ARCH-1304 | deferred(spec) | spec |
| REQ-ARCH-1305 | deferred(spec) | spec |
| REQ-ARCH-1306 | deferred(spec) | spec |
| REQ-ARCH-1400 | T54 | impl |
| REQ-ARCH-1401 | deferred(round-2) | C1 |
| REQ-ARCH-1402 | deferred(round-2) | C1 |
| REQ-ARCH-1403 | T57 | impl |
| REQ-ARCH-1500 | T31 | impl |
| REQ-ARCH-1501 | T92 | impl |
| REQ-ARCH-1502 | deferred(spec) | spec |
| REQ-ARCH-1503 | deferred(round-2) | C1 |
| REQ-ARCH-1504 | T4 | impl |
| REQ-DX-100 | T8 | impl |
| REQ-DX-101 | T8 | impl |
| REQ-DX-102 | T8 | impl |
| REQ-DX-103 | T8 | impl |
| REQ-DX-104 | T8 | impl |
| REQ-DX-105 | T8 | impl |
| REQ-DX-106 | T8 | impl |
| REQ-DX-107 | deferred(round-2) | C1 |
| REQ-DX-108 | T2 | impl |
| REQ-DX-109 | T8 | impl |
| REQ-DX-110 | T94 | impl |
| REQ-DX-111 | T88 | impl |
| REQ-DX-112 | deferred(round-2) | C1 |
| REQ-DX-113 | T6 | impl |
| REQ-DX-120 | T8 | impl |
| REQ-DX-121 | T8 | impl |
| REQ-DX-122 | T3 | impl |
| REQ-DX-123 | T6 | impl |
| REQ-DX-124 | T2 | impl |
| REQ-DX-125 | T2 | impl |
| REQ-DX-126 | T2 | impl |
| REQ-DX-127 | T2 | impl |
| REQ-DX-128 | T2 | impl |
| REQ-DX-129 | T2 | property |
| REQ-DX-130 | T2 | impl |
| REQ-DX-131 | T2 | impl |
| REQ-DX-132 | T2 | impl |
| REQ-DX-133 | T2 | impl |
| REQ-DX-134 | T2 | impl |
| REQ-DX-140 | T26 | impl |
| REQ-DX-141 | T22 | impl |
| REQ-DX-142 | T43 | impl |
| REQ-DX-143 | T12 | impl |
| REQ-DX-144 | T27 | impl |
| REQ-DX-145 | deferred(round-2) | C1 |
| REQ-DX-146 | T90 | impl |
| REQ-DX-147 | T51 | impl |
| REQ-DX-148 | T25 | impl |
| REQ-DX-149 | T52 | impl |
| REQ-DX-150 | T8 | impl |
| REQ-DX-151 | T64 | impl |
| REQ-DX-152 | T35 | impl |
| REQ-DX-153 | T9 | impl |
| REQ-DX-154 | T25 | impl |
| REQ-DX-155 | deferred(round-2) | C1 |
| REQ-DX-156 | deferred(round-2) | C1 |
| REQ-DX-157 | T10 | impl |
| REQ-DX-158 | T3 | property |
| REQ-DX-160 | T6 | impl |
| REQ-DX-161 | T6 | impl |
| REQ-DX-162 | T8 | impl |
| REQ-DX-163 | T6 | impl |
| REQ-DX-164 | T6 | impl |
| REQ-DX-165 | deferred(round-2) | C1 |
| REQ-DX-166 | deferred(round-2) | C1 |
| REQ-DX-167 | T6 | impl |
| REQ-DX-168 | T6 | review |
| REQ-DX-180 | T118 | impl |
| REQ-DX-200 | T77 | impl |
| REQ-DX-201 | deferred(round-2) | C1 |
| REQ-DX-202 | T79 | impl |
| REQ-DX-203 | T79 | impl |
| REQ-DX-204 | T77 | impl |
| REQ-DX-205 | deferred(round-2) | C1 |
| REQ-DX-206 | deferred(round-2) | C1 |
| REQ-DX-207 | deferred(round-2) | C1 |
| REQ-DX-208 | T79 | impl |
| REQ-DX-210 | T79 | impl |
| REQ-DX-211 | deferred(round-2) | C1 |
| REQ-DX-212 | deferred(round-2) | C1 |
| REQ-DX-213 | T79 | impl |
| REQ-DX-214 | T79 | impl |
| REQ-DX-215 | deferred(round-2) | C1 |
| REQ-DX-216 | T79 | impl |
| REQ-DX-220 | T77 | impl |
| REQ-DX-221 | deferred(round-2) | C1 |
| REQ-DX-222 | deferred(round-2) | C1 |
| REQ-DX-223 | deferred(round-2) | C1 |
| REQ-DX-224 | deferred(round-2) | C1 |
| REQ-DX-225 | deferred(round-2) | C1 |
| REQ-DX-226 | deferred(round-2) | C1 |
| REQ-DX-230 | deferred(round-2) | C1 |
| REQ-DX-231 | deferred(round-2) | C1 |
| REQ-DX-232 | deferred(round-2) | C1 |
| REQ-DX-233 | deferred(round-2) | C1 |
| REQ-DX-234 | deferred(round-2) | C1 |
| REQ-DX-235 | deferred(round-2) | C1 |
| REQ-DX-236 | deferred(round-2) | C1 |
| REQ-DX-237 | deferred(round-2) | C1 |
| REQ-DX-238 | deferred(round-3) | C2 |
| REQ-DX-240 | deferred(round-2) | C1 |
| REQ-DX-241 | deferred(round-2) | C1 |
| REQ-DX-242 | deferred(round-2) | C1 |
| REQ-DX-243 | deferred(round-2) | C1 |
| REQ-DX-244 | T77 | impl |
| REQ-DX-245 | deferred(round-2) | C1 |
| REQ-DX-246 | deferred(round-2) | C1 |
| REQ-DX-250 | T77 | impl |
| REQ-DX-251 | T77 | impl |
| REQ-DX-252 | deferred(round-2) | C1 |
| REQ-DX-253 | T77 | impl |
| REQ-DX-254 | deferred(round-2) | C1 |
| REQ-DX-260 | deferred(round-2) | C1 |
| REQ-DX-261 | deferred(round-2) | C1 |
| REQ-DX-262 | deferred(round-2) | C1 |
| REQ-DX-263 | deferred(round-2) | C1 |
| REQ-DX-270 | deferred(round-2) | C1 |
| REQ-DX-300 | T95 | impl |
| REQ-DX-301 | T95 | impl |
| REQ-DX-302 | T95 | impl |
| REQ-DX-303 | T93 | impl |
| REQ-DX-304 | deferred(round-2) | C1 |
| REQ-DX-305 | T93 | impl |
| REQ-DX-306 | T110 | impl |
| REQ-DX-307 | T93 | impl |
| REQ-DX-308 | T110 | impl |
| REQ-DX-309 | T95 | impl |
| REQ-DX-310 | T110 | impl |
| REQ-DX-311 | T95 | impl |
| REQ-DX-312 | T95 | impl |
| REQ-DX-313 | T110 | impl |
| REQ-DX-314 | T110 | impl |
| REQ-DX-315 | T96 | impl |
| REQ-DX-316 | T96 | impl |
| REQ-DX-317 | T96 | impl |
| REQ-DX-318 | T96 | impl |
| REQ-DX-319 | T96 | impl |
| REQ-DX-320 | T96 | impl |
| REQ-DX-321 | T96 | impl |
| REQ-DX-322 | deferred(round-2) | C1 |
| REQ-DX-323 | deferred(round-2) | C1 |
| REQ-DX-324 | deferred(round-2) | C1 |
| REQ-DX-325 | deferred(round-2) | C1 |
| REQ-DX-326 | deferred(round-2) | C1 |
| REQ-DX-327 | deferred(round-2) | C1 |
| REQ-DX-328 | T95 | impl |
| REQ-DX-329 | deferred(round-2) | C1 |
| REQ-DX-330 | T94 | impl |
| REQ-DX-331 | deferred(round-2) | C1 |
| REQ-DX-332 | T95 | impl |
| REQ-DX-333 | T96 | impl |
| REQ-DX-400 | deferred(round-2) | C1 |
| REQ-DX-401 | deferred(round-2) | C1 |
| REQ-DX-402 | deferred(round-2) | C1 |
| REQ-DX-403 | deferred(round-2) | C1 |
| REQ-DX-404 | deferred(round-2) | C1 |
| REQ-DX-405 | deferred(round-2) | C1 |
| REQ-DX-406 | deferred(round-2) | C1 |
| REQ-DX-407 | deferred(round-2) | C1 |
| REQ-DX-408 | deferred(round-2) | C1 |
| REQ-DX-409 | deferred(round-2) | C1 |
| REQ-DX-410 | deferred(round-2) | C1 |
| REQ-DX-411 | deferred(round-2) | C1 |
| REQ-DX-412 | deferred(round-2) | C1 |
| REQ-DX-413 | deferred(round-2) | C1 |
| REQ-DX-414 | deferred(round-2) | C1 |
| REQ-DX-415 | deferred(round-2) | C1 |
| REQ-DX-416 | deferred(round-2) | C1 |
| REQ-DX-417 | deferred(round-2) | C1 |
| REQ-DX-418 | deferred(round-2) | C1 |
| REQ-DX-419 | deferred(round-2) | C1 |
| REQ-DX-420 | deferred(round-2) | C1 |
| REQ-DX-421 | deferred(round-2) | C1 |
| REQ-DX-422 | deferred(round-2) | C1 |
| REQ-DX-423 | deferred(round-2) | C1 |
| REQ-DX-424 | deferred(round-2) | C1 |
| REQ-DX-425 | deferred(round-2) | C1 |
| REQ-DX-426 | deferred(round-3) | C2 |
| REQ-DX-427 | deferred(round-3) | C2 |
| REQ-DX-428 | deferred(round-3) | C2 |
| REQ-DX-429 | deferred(round-2) | C1 |
| REQ-DX-430 | deferred(round-2) | C1 |
| REQ-DX-431 | deferred(round-2) | C1 |
| REQ-DX-432 | deferred(round-2) | C1 |
| REQ-DX-433 | deferred(round-2) | C1 |
| REQ-DX-434 | deferred(round-2) | C1 |
| REQ-DX-435 | deferred(round-2) | C1 |
| REQ-DX-436 | deferred(round-2) | C1 |
| REQ-DX-437 | deferred(round-3) | C2 |
| REQ-DX-500 | T118 | impl |
| REQ-DX-501 | deferred(round-3) | C2 |
| REQ-DX-502 | deferred(round-3) | C2 |
| REQ-DX-503 | deferred(round-3) | C2 |
| REQ-DX-504 | deferred(round-3) | C2 |
| REQ-DX-505 | deferred(round-3) | C2 |
| REQ-DX-506 | deferred(round-3) | C2 |
| REQ-DX-507 | deferred(round-3) | C2 |
| REQ-DX-508 | deferred(round-3) | C2 |
| REQ-DX-509 | deferred(round-3) | C2 |
| REQ-DX-510 | T14 | impl |
| REQ-DX-511 | T14 | impl |
| REQ-DX-512 | deferred(round-3) | C2 |
| REQ-DX-513 | T15 | impl |
| REQ-DX-514 | deferred(round-3) | C2 |
| REQ-DX-515 | deferred(round-3) | C2 |
| REQ-DX-516 | deferred(round-3) | C2 |
| REQ-DX-517 | deferred(round-3) | C2 |
| REQ-DX-518 | deferred(round-3) | C2 |
| REQ-DX-519 | deferred(round-3) | C2 |
| REQ-DX-520 | deferred(round-3) | C2 |
| REQ-DX-521 | deferred(round-3) | C2 |
| REQ-DX-522 | deferred(round-3) | C2 |
| REQ-DX-523 | deferred(round-3) | C2 |
| REQ-DX-524 | deferred(round-3) | C2 |
| REQ-DX-525 | deferred(round-3) | C2 |
| REQ-DX-526 | deferred(round-3) | C2 |
| REQ-DX-527 | deferred(round-3) | C2 |
| REQ-DX-528 | deferred(round-3) | C2 |
| REQ-DX-529 | deferred(round-3) | C2 |
| REQ-DX-530 | deferred(round-3) | C2 |
| REQ-DX-531 | deferred(round-3) | C2 |
| REQ-DX-532 | deferred(round-3) | C2 |
| REQ-DX-533 | T1 | impl |
| REQ-DX-534 | deferred(round-3) | C2 |
| REQ-DX-535 | deferred(round-3) | C2 |
| REQ-DX-536 | deferred(round-3) | C2 |
| REQ-DX-537 | T96 | impl |
| REQ-DX-538 | deferred(round-3) | C2 |
| REQ-DX-539 | deferred(round-3) | C2 |
| REQ-DX-540 | deferred(round-3) | C2 |
| REQ-DX-541 | deferred(round-3) | C2 |
| REQ-DX-542 | deferred(round-3) | C2 |
| REQ-DX-600 | T113 | impl |
| REQ-DX-601 | T113 | impl |
| REQ-DX-602 | T114 | impl |
| REQ-DX-603 | T113 | impl |
| REQ-DX-604 | T113 | impl |
| REQ-DX-605 | T113 | impl |
| REQ-DX-606 | T113 | release |
| REQ-DX-607 | T114 | impl |
| REQ-DX-608 | T114 | impl |
| REQ-DX-609 | T114 | impl |
| REQ-DX-610 | T114 | impl |
| REQ-DX-611 | T114 | impl |
| REQ-DX-612 | deferred(round-2) | C1 |
| REQ-DX-613 | T114 | impl |
| REQ-DX-614 | T114 | impl |
| REQ-DX-615 | T113 | impl |
| REQ-DX-616 | T53 | impl |
| REQ-DX-617 | deferred(round-2) | C1 |
| REQ-DX-618 | T114 | release |
| REQ-DX-619 | deferred(round-2) | C1 |
| REQ-DX-620 | deferred(round-2) | C1 |
| REQ-DX-621 | T113 | impl |
| REQ-DX-622 | T113 | release |
| REQ-DX-623 | deferred(round-2) | C1 |
| REQ-DX-624 | T114 | impl |
| REQ-DX-625 | T113 | impl |
| REQ-EVAL-100 | T86 | impl |
| REQ-EVAL-101 | T86 | impl |
| REQ-EVAL-102 | T86 | impl |
| REQ-EVAL-103 | T86 | impl |
| REQ-EVAL-104 | T86 | impl |
| REQ-EVAL-105 | deferred(round-2) | C1 |
| REQ-EVAL-106 | T86 | impl |
| REQ-EVAL-107 | deferred(round-2) | C1 |
| REQ-EVAL-108 | deferred(round-3) | C2 |
| REQ-EVAL-109 | deferred(round-3) | C2 |
| REQ-EVAL-110 | deferred(round-2) | C1 |
| REQ-EVAL-111 | deferred(round-2) | C1 |
| REQ-EVAL-112 | deferred(round-2) | C1 |
| REQ-EVAL-113 | deferred(round-3) | C2 |
| REQ-EVAL-114 | deferred(round-2) | C1 |
| REQ-EVAL-115 | deferred(round-2) | C1 |
| REQ-EVAL-116 | deferred(round-2) | C1 |
| REQ-EVAL-117 | T91 | impl |
| REQ-EVAL-118 | T86 | impl |
| REQ-EVAL-119 | deferred(round-2) | C1 |
| REQ-EVAL-120 | deferred(round-2) | C1 |
| REQ-EVAL-121 | deferred(round-2) | C1 |
| REQ-EVAL-122 | deferred(round-3) | C2 |
| REQ-EVAL-123 | deferred(round-2) | C1 |
| REQ-EVAL-124 | deferred(round-2) | C1 |
| REQ-EVAL-200 | deferred(round-2) | C1 |
| REQ-EVAL-201 | deferred(round-2) | C1 |
| REQ-EVAL-202 | deferred(round-2) | C1 |
| REQ-EVAL-203 | deferred(round-2) | C1 |
| REQ-EVAL-204 | deferred(round-2) | C1 |
| REQ-EVAL-205 | deferred(round-2) | C1 |
| REQ-EVAL-206 | deferred(round-2) | C1 |
| REQ-EVAL-207 | deferred(round-2) | C1 |
| REQ-EVAL-208 | deferred(round-2) | C1 |
| REQ-EVAL-209 | deferred(round-2) | C1 |
| REQ-EVAL-210 | deferred(round-2) | C1 |
| REQ-EVAL-211 | deferred(round-2) | C1 |
| REQ-EVAL-212 | deferred(round-2) | C1 |
| REQ-EVAL-213 | deferred(round-2) | C1 |
| REQ-EVAL-214 | deferred(round-2) | C1 |
| REQ-EVAL-215 | deferred(round-2) | C1 |
| REQ-EVAL-216 | deferred(round-2) | C1 |
| REQ-EVAL-217 | deferred(round-2) | C1 |
| REQ-EVAL-218 | deferred(round-2) | C1 |
| REQ-EVAL-219 | deferred(round-2) | C1 |
| REQ-EVAL-220 | deferred(round-2) | C1 |
| REQ-EVAL-221 | deferred(round-2) | C1 |
| REQ-EVAL-222 | deferred(round-2) | C1 |
| REQ-EVAL-223 | deferred(round-2) | C1 |
| REQ-EVAL-224 | deferred(round-2) | C1 |
| REQ-EVAL-225 | deferred(round-2) | C1 |
| REQ-EVAL-226 | deferred(round-2) | C1 |
| REQ-EVAL-227 | deferred(round-2) | C1 |
| REQ-EVAL-228 | deferred(round-2) | C1 |
| REQ-EVAL-229 | deferred(round-2) | C1 |
| REQ-EVAL-230 | deferred(round-2) | C1 |
| REQ-EVAL-231 | deferred(round-2) | C1 |
| REQ-EVAL-232 | deferred(round-2) | C1 |
| REQ-EVAL-233 | deferred(round-2) | C1 |
| REQ-EVAL-234 | deferred(round-2) | C1 |
| REQ-EVAL-235 | deferred(round-2) | C1 |
| REQ-EVAL-236 | deferred(round-2) | C1 |
| REQ-EVAL-237 | deferred(round-2) | C1 |
| REQ-EVAL-238 | deferred(round-2) | C1 |
| REQ-EVAL-239 | deferred(round-2) | C1 |
| REQ-EVAL-240 | deferred(round-2) | C1 |
| REQ-EVAL-241 | deferred(round-2) | C1 |
| REQ-EVAL-242 | deferred(round-2) | C1 |
| REQ-EVAL-243 | deferred(round-2) | C1 |
| REQ-EVAL-244 | deferred(round-2) | C1 |
| REQ-EVAL-245 | deferred(round-2) | C1 |
| REQ-EVAL-250 | deferred(round-2) | C1 |
| REQ-EVAL-251 | deferred(round-2) | C1 |
| REQ-EVAL-252 | deferred(round-3) | C2 |
| REQ-EVAL-253 | deferred(round-2) | C1 |
| REQ-EVAL-300 | deferred(round-2) | C1 |
| REQ-EVAL-301 | deferred(round-2) | C1 |
| REQ-EVAL-302 | deferred(round-2) | C1 |
| REQ-EVAL-303 | deferred(round-2) | C1 |
| REQ-EVAL-304 | T91 | impl |
| REQ-EVAL-305 | deferred(round-2) | C1 |
| REQ-EVAL-306 | T91 | impl |
| REQ-EVAL-307 | deferred(round-2) | C1 |
| REQ-EVAL-308 | deferred(round-2) | C1 |
| REQ-EVAL-309 | deferred(round-2) | C1 |
| REQ-EVAL-310 | deferred(round-2) | C1 |
| REQ-EVAL-311 | deferred(round-2) | C1 |
| REQ-EVAL-312 | deferred(round-2) | C1 |
| REQ-EVAL-313 | deferred(round-2) | C1 |
| REQ-EVAL-314 | deferred(round-2) | C1 |
| REQ-EVAL-315 | deferred(round-2) | C1 |
| REQ-EVAL-316 | deferred(round-3) | C2 |
| REQ-EVAL-317 | deferred(round-2) | C1 |
| REQ-EVAL-318 | deferred(round-3) | C2 |
| REQ-EVAL-319 | deferred(round-3) | C2 |
| REQ-EVAL-320 | deferred(round-2) | C1 |
| REQ-EVAL-321 | deferred(round-3) | C2 |
| REQ-EVAL-322 | deferred(round-3) | C2 |
| REQ-EVAL-323 | deferred(round-2) | C1 |
| REQ-EVAL-324 | deferred(round-2) | C1 |
| REQ-EVAL-325 | deferred(round-2) | C1 |
| REQ-EVAL-400 | deferred(round-3) | C2 |
| REQ-EVAL-401 | deferred(round-3) | C2 |
| REQ-EVAL-402 | deferred(round-3) | C2 |
| REQ-EVAL-403 | deferred(round-3) | C2 |
| REQ-EVAL-404 | deferred(round-3) | C2 |
| REQ-EVAL-405 | deferred(round-3) | C2 |
| REQ-EVAL-406 | deferred(round-3) | C2 |
| REQ-EVAL-407 | deferred(round-3) | C2 |
| REQ-EVAL-408 | deferred(round-3) | C2 |
| REQ-EVAL-409 | deferred(round-3) | C2 |
| REQ-EVAL-410 | deferred(round-3) | C2 |
| REQ-EVAL-411 | deferred(round-3) | C2 |
| REQ-EVAL-412 | deferred(round-3) | C2 |
| REQ-EVAL-413 | deferred(round-3) | C2 |
| REQ-EVAL-414 | deferred(round-3) | C2 |
| REQ-EVAL-415 | deferred(round-3) | C2 |
| REQ-EVAL-416 | deferred(round-3) | C2 |
| REQ-EVAL-417 | deferred(round-3) | C2 |
| REQ-EVAL-418 | deferred(round-3) | C2 |
| REQ-EVAL-419 | deferred(round-3) | C2 |
| REQ-EVAL-420 | deferred(round-3) | C2 |
| REQ-EVAL-421 | deferred(round-3) | C2 |
| REQ-EVAL-422 | deferred(round-3) | C2 |
| REQ-EVAL-423 | deferred(round-3) | C2 |
| REQ-EVAL-424 | deferred(round-3) | C2 |
| REQ-EVAL-425 | deferred(round-3) | C2 |
| REQ-EVAL-426 | deferred(round-3) | C2 |
| REQ-EVAL-427 | deferred(round-3) | C2 |
| REQ-EVAL-428 | deferred(round-3) | C2 |
| REQ-EVAL-429 | deferred(round-3) | C2 |
| REQ-EVAL-430 | deferred(round-3) | C2 |
| REQ-EVAL-500 | deferred(round-2) | C1 |
| REQ-EVAL-501 | T92 | impl |
| REQ-EVAL-502 | deferred(round-2) | C1 |
| REQ-EVAL-503 | deferred(round-2) | C1 |
| REQ-EVAL-504 | deferred(round-2) | C1 |
| REQ-EVAL-505 | deferred(round-2) | C1 |
| REQ-EVAL-506 | T92 | impl |
| REQ-EVAL-507 | deferred(round-2) | C1 |
| REQ-EVAL-508 | deferred(round-2) | C1 |
| REQ-EVAL-509 | deferred(round-2) | C1 |
| REQ-EVAL-510 | deferred(round-2) | C1 |
| REQ-EVAL-511 | deferred(round-2) | C1 |
| REQ-EVAL-512 | deferred(round-2) | C1 |
| REQ-EVAL-513 | deferred(round-2) | C1 |
| REQ-EVAL-514 | deferred(round-2) | C1 |
| REQ-EVAL-515 | deferred(round-2) | C1 |
| REQ-EVAL-516 | deferred(round-2) | C1 |
| REQ-EVAL-517 | deferred(round-2) | C1 |
| REQ-EVAL-518 | deferred(round-2) | C1 |
| REQ-EVAL-519 | deferred(round-2) | C1 |
| REQ-EVAL-520 | deferred(round-2) | C1 |
| REQ-EVAL-521 | deferred(round-2) | C1 |
| REQ-EVAL-522 | deferred(round-2) | C1 |
| REQ-EVAL-523 | deferred(round-2) | C1 |
| REQ-EVAL-524 | deferred(round-2) | C1 |
| REQ-EVAL-525 | deferred(round-2) | C1 |
| REQ-EVAL-526 | deferred(round-2) | C1 |
| REQ-EVAL-527 | T91 | impl |
| REQ-EVAL-528 | deferred(round-2) | C1 |
| REQ-EVAL-529 | deferred(round-2) | C1 |
| REQ-EVAL-530 | deferred(round-2) | C1 |
| REQ-EVAL-531 | deferred(round-2) | C1 |
| REQ-EVAL-532 | T91 | impl |
| REQ-EVAL-533 | deferred(round-2) | C1 |
| REQ-EVAL-534 | deferred(round-2) | C1 |
| REQ-EVAL-535 | deferred(round-2) | C1 |
| REQ-HST-100 | deferred(round-2) | C1 |
| REQ-HST-101 | deferred(round-2) | C1 |
| REQ-HST-102 | deferred(round-2) | C1 |
| REQ-HST-103 | deferred(round-2) | C1 |
| REQ-HST-104 | deferred(round-2) | C1 |
| REQ-HST-105 | deferred(round-2) | C1 |
| REQ-HST-106 | deferred(round-2) | C1 |
| REQ-HST-110 | deferred(round-2) | C1 |
| REQ-HST-111 | deferred(round-2) | C1 |
| REQ-HST-112 | deferred(round-2) | C1 |
| REQ-HST-113 | deferred(round-2) | C1 |
| REQ-HST-114 | deferred(round-2) | C1 |
| REQ-HST-115 | deferred(round-2) | C1 |
| REQ-HST-120 | deferred(round-2) | C1 |
| REQ-HST-121 | deferred(round-2) | C1 |
| REQ-HST-122 | deferred(round-2) | C1 |
| REQ-HST-123 | deferred(round-2) | C1 |
| REQ-HST-124 | deferred(round-2) | C1 |
| REQ-HST-125 | deferred(round-2) | C1 |
| REQ-HST-130 | deferred(round-2) | C1 |
| REQ-HST-131 | deferred(round-2) | C1 |
| REQ-HST-132 | deferred(round-2) | C1 |
| REQ-HST-133 | deferred(round-2) | C1 |
| REQ-HST-134 | deferred(round-2) | C1 |
| REQ-HST-135 | deferred(round-2) | C1 |
| REQ-HST-136 | deferred(round-2) | C1 |
| REQ-HST-137 | deferred(round-2) | C1 |
| REQ-HST-138 | deferred(round-2) | C1 |
| REQ-HST-140 | deferred(round-2) | C1 |
| REQ-HST-141 | deferred(round-2) | C1 |
| REQ-HST-142 | deferred(round-2) | C1 |
| REQ-HST-150 | deferred(round-2) | C1 |
| REQ-HST-151 | deferred(round-2) | C1 |
| REQ-HST-152 | deferred(round-2) | C1 |
| REQ-HST-160 | deferred(round-2) | C1 |
| REQ-HST-161 | deferred(round-2) | C1 |
| REQ-HST-162 | deferred(round-2) | C1 |
| REQ-HST-163 | deferred(round-2) | C1 |
| REQ-HST-164 | deferred(round-2) | C1 |
| REQ-HST-165 | deferred(round-3) | C2 |
| REQ-HST-166 | deferred(round-2) | C1 |
| REQ-HST-167 | deferred(round-2) | C1 |
| REQ-HST-170 | deferred(round-2) | C1 |
| REQ-HST-171 | deferred(round-3) | C2 |
| REQ-HST-172 | deferred(round-2) | C1 |
| REQ-HST-180 | deferred(round-2) | C1 |
| REQ-HST-181 | deferred(round-2) | C1 |
| REQ-HST-182 | deferred(round-2) | C1 |
| REQ-HST-200 | deferred(round-2) | C1 |
| REQ-HST-201 | deferred(round-2) | C1 |
| REQ-HST-202 | deferred(round-2) | C1 |
| REQ-HST-203 | deferred(round-2) | C1 |
| REQ-HST-204 | deferred(round-2) | C1 |
| REQ-HST-205 | deferred(round-2) | C1 |
| REQ-HST-206 | deferred(round-2) | C1 |
| REQ-HST-207 | deferred(round-2) | C1 |
| REQ-HST-208 | deferred(round-3) | C2 |
| REQ-HST-209 | deferred(round-2) | C1 |
| REQ-HST-210 | deferred(round-3) | C2 |
| REQ-HST-211 | deferred(round-2) | C1 |
| REQ-HST-212 | deferred(round-2) | C1 |
| REQ-HST-213 | deferred(round-3) | C2 |
| REQ-HST-214 | deferred(round-3) | C2 |
| REQ-HST-215 | deferred(round-2) | C1 |
| REQ-HST-216 | deferred(round-2) | C1 |
| REQ-HST-217 | deferred(round-2) | C1 |
| REQ-HST-218 | T57 | impl |
| REQ-HST-219 | T58 | impl |
| REQ-HST-220 | deferred(round-2) | C1 |
| REQ-HST-221 | deferred(round-2) | C1 |
| REQ-HST-222 | deferred(round-2) | C1 |
| REQ-HST-223 | deferred(round-2) | C1 |
| REQ-HST-224 | deferred(round-2) | C1 |
| REQ-HST-225 | deferred(round-2) | C1 |
| REQ-HST-226 | deferred(round-2) | C1 |
| REQ-HST-227 | deferred(round-2) | C1 |
| REQ-HST-228 | deferred(round-2) | C1 |
| REQ-HST-229 | deferred(round-2) | C1 |
| REQ-HST-230 | deferred(round-2) | C1 |
| REQ-HST-231 | T31 | impl |
| REQ-HST-232 | deferred(round-2) | C1 |
| REQ-HST-233 | deferred(round-3) | C2 |
| REQ-HST-234 | deferred(round-2) | C1 |
| REQ-HST-235 | deferred(round-3) | C2 |
| REQ-HST-236 | deferred(round-3) | C2 |
| REQ-HST-237 | deferred(round-2) | C1 |
| REQ-HST-238 | T70 | impl |
| REQ-HST-239 | deferred(round-3) | C2 |
| REQ-HST-240 | deferred(round-3) | C2 |
| REQ-HST-241 | deferred(round-3) | C2 |
| REQ-HST-242 | deferred(round-3) | C2 |
| REQ-HST-243 | deferred(round-3) | C2 |
| REQ-HST-244 | deferred(round-3) | C2 |
| REQ-HST-245 | deferred(round-3) | C2 |
| REQ-HST-246 | deferred(round-2) | C1 |
| REQ-HST-247 | deferred(round-2) | C1 |
| REQ-HST-248 | deferred(round-2) | C1 |
| REQ-HST-249 | deferred(spec) | spec |
| REQ-HST-300 | deferred(round-3) | C2 |
| REQ-HST-301 | deferred(round-2) | C1 |
| REQ-HST-302 | deferred(round-2) | C1 |
| REQ-HST-303 | deferred(round-2) | C1 |
| REQ-HST-304 | deferred(round-2) | C1 |
| REQ-HST-305 | deferred(round-2) | C1 |
| REQ-HST-306 | deferred(round-2) | C1 |
| REQ-HST-307 | deferred(round-2) | C1 |
| REQ-HST-308 | deferred(round-2) | C1 |
| REQ-HST-309 | deferred(round-2) | C1 |
| REQ-HST-310 | deferred(round-2) | C1 |
| REQ-HST-311 | deferred(round-2) | C1 |
| REQ-HST-312 | deferred(round-2) | C1 |
| REQ-HST-313 | deferred(round-2) | C1 |
| REQ-HST-314 | deferred(round-2) | C1 |
| REQ-HST-315 | deferred(round-2) | C1 |
| REQ-HST-316 | deferred(round-2) | C1 |
| REQ-HST-317 | deferred(round-3) | C2 |
| REQ-HST-318 | deferred(round-3) | C2 |
| REQ-HST-319 | deferred(round-3) | C2 |
| REQ-HST-320 | deferred(round-2) | C1 |
| REQ-HST-321 | deferred(round-2) | C1 |
| REQ-HST-322 | deferred(round-2) | C1 |
| REQ-HST-323 | deferred(round-2) | C1 |
| REQ-HST-324 | deferred(round-2) | C1 |
| REQ-HST-325 | deferred(round-2) | C1 |
| REQ-HST-326 | deferred(round-3) | C2 |
| REQ-HST-327 | deferred(round-3) | C2 |
| REQ-HST-328 | deferred(round-2) | C1 |
| REQ-HST-329 | deferred(round-2) | C1 |
| REQ-HST-330 | deferred(round-2) | C1 |
| REQ-HST-331 | deferred(round-2) | C1 |
| REQ-HST-332 | deferred(round-3) | C2 |
| REQ-HST-333 | deferred(round-2) | C1 |
| REQ-IMP-100 | deferred(round-3) | C2 |
| REQ-IMP-101 | deferred(round-3) | C2 |
| REQ-IMP-102 | deferred(round-3) | C2 |
| REQ-IMP-103 | deferred(round-3) | C2 |
| REQ-IMP-104 | deferred(round-3) | C2 |
| REQ-IMP-105 | deferred(round-3) | C2 |
| REQ-IMP-106 | deferred(round-3) | C2 |
| REQ-IMP-107 | deferred(round-3) | C2 |
| REQ-IMP-108 | deferred(round-3) | C2 |
| REQ-IMP-109 | deferred(round-3) | C2 |
| REQ-IMP-110 | deferred(round-3) | C2 |
| REQ-IMP-111 | deferred(round-3) | C2 |
| REQ-IMP-112 | deferred(round-3) | C2 |
| REQ-IMP-113 | deferred(round-3) | C2 |
| REQ-IMP-114 | deferred(round-3) | C2 |
| REQ-IMP-115 | deferred(round-3) | C2 |
| REQ-IMP-116 | deferred(round-3) | C2 |
| REQ-IMP-117 | deferred(round-3) | C2 |
| REQ-IMP-118 | deferred(round-3) | C2 |
| REQ-IMP-119 | deferred(round-3) | C2 |
| REQ-IMP-120 | deferred(round-3) | C2 |
| REQ-IMP-121 | deferred(round-3) | C2 |
| REQ-IMP-122 | deferred(round-3) | C2 |
| REQ-IMP-123 | deferred(round-4) | C3 |
| REQ-IMP-124 | deferred(round-3) | C2 |
| REQ-IMP-125 | deferred(round-3) | C2 |
| REQ-IMP-126 | deferred(round-3) | C2 |
| REQ-IMP-127 | deferred(round-3) | C2 |
| REQ-IMP-128 | deferred(round-3) | C2 |
| REQ-IMP-129 | deferred(round-3) | C2 |
| REQ-IMP-130 | deferred(round-3) | C2 |
| REQ-IMP-131 | deferred(round-3) | C2 |
| REQ-IMP-132 | deferred(round-3) | C2 |
| REQ-IMP-133 | deferred(round-3) | C2 |
| REQ-IMP-134 | deferred(round-3) | C2 |
| REQ-IMP-135 | deferred(round-3) | C2 |
| REQ-IMP-136 | deferred(round-3) | C2 |
| REQ-IMP-137 | deferred(round-3) | C2 |
| REQ-IMP-138 | deferred(round-3) | C2 |
| REQ-IMP-139 | deferred(round-3) | C2 |
| REQ-IMP-140 | deferred(round-3) | C2 |
| REQ-IMP-141 | deferred(round-3) | C2 |
| REQ-IMP-200 | deferred(round-4) | C3 |
| REQ-IMP-201 | deferred(round-4) | C3 |
| REQ-IMP-202 | deferred(round-4) | C3 |
| REQ-IMP-203 | deferred(round-4) | C3 |
| REQ-IMP-204 | deferred(round-4) | C3 |
| REQ-IMP-205 | deferred(round-4) | C3 |
| REQ-IMP-206 | deferred(round-4) | C3 |
| REQ-IMP-207 | deferred(round-4) | C3 |
| REQ-IMP-208 | deferred(round-4) | C3 |
| REQ-IMP-209 | deferred(round-4) | C3 |
| REQ-IMP-210 | deferred(round-4) | C3 |
| REQ-IMP-211 | deferred(round-4) | C3 |
| REQ-IMP-212 | deferred(round-4) | C3 |
| REQ-IMP-213 | deferred(round-4) | C3 |
| REQ-IMP-214 | deferred(round-4) | C3 |
| REQ-IMP-215 | deferred(round-4) | C3 |
| REQ-IMP-216 | deferred(round-4) | C3 |
| REQ-IMP-217 | deferred(round-4) | C3 |
| REQ-IMP-218 | deferred(round-4) | C3 |
| REQ-IMP-219 | deferred(round-4) | C3 |
| REQ-IMP-220 | deferred(round-4) | C3 |
| REQ-IMP-221 | deferred(round-4) | C3 |
| REQ-IMP-222 | deferred(round-4) | C3 |
| REQ-IMP-223 | deferred(round-4) | C3 |
| REQ-IMP-300 | deferred(round-2) | C1 |
| REQ-IMP-301 | deferred(round-2) | C1 |
| REQ-IMP-302 | deferred(round-2) | C1 |
| REQ-IMP-303 | deferred(round-2) | C1 |
| REQ-IMP-304 | deferred(round-2) | C1 |
| REQ-IMP-305 | deferred(round-2) | C1 |
| REQ-IMP-306 | deferred(round-2) | C1 |
| REQ-IMP-307 | deferred(round-2) | C1 |
| REQ-IMP-308 | deferred(round-3) | C2 |
| REQ-IMP-309 | deferred(round-3) | C2 |
| REQ-IMP-310 | deferred(round-3) | C2 |
| REQ-IMP-311 | deferred(round-3) | C2 |
| REQ-IMP-312 | deferred(round-3) | C2 |
| REQ-IMP-313 | deferred(round-3) | C2 |
| REQ-IMP-314 | deferred(round-2) | C1 |
| REQ-IMP-315 | deferred(round-3) | C2 |
| REQ-IMP-316 | deferred(round-2) | C1 |
| REQ-IMP-317 | deferred(round-2) | C1 |
| REQ-KRN-100 | T51 | impl |
| REQ-KRN-101 | T51 | impl |
| REQ-KRN-102 | T51 | property |
| REQ-KRN-103 | T51 | impl |
| REQ-KRN-104 | T51 | impl |
| REQ-KRN-105 | T51 | impl |
| REQ-KRN-106 | T88 | property |
| REQ-KRN-107 | T88 | impl |
| REQ-KRN-108 | T88 | impl |
| REQ-KRN-109 | deferred(round-2) | C1 |
| REQ-KRN-110 | T88 | impl |
| REQ-KRN-111 | T64 | impl |
| REQ-KRN-112 | T64 | impl |
| REQ-KRN-113 | T64 | impl |
| REQ-KRN-114 | T64 | impl |
| REQ-KRN-115 | deferred(round-2) | C1 |
| REQ-KRN-116 | T64 | impl |
| REQ-KRN-117 | T65 | impl |
| REQ-KRN-118 | T78 | impl |
| REQ-KRN-119 | T65 | impl |
| REQ-KRN-120 | T65 | impl |
| REQ-KRN-121 | T65 | impl |
| REQ-KRN-122 | T65 | impl |
| REQ-KRN-123 | T51 | impl |
| REQ-KRN-124 | T43 | impl |
| REQ-KRN-125 | deferred(round-2) | C1 |
| REQ-KRN-126 | T64 | impl |
| REQ-KRN-127 | deferred(round-2) | C1 |
| REQ-KRN-128 | deferred(round-2) | C1 |
| REQ-KRN-129 | T90 | impl |
| REQ-KRN-130 | T51 | impl |
| REQ-KRN-131 | T78 | impl |
| REQ-KRN-132 | T87 | impl |
| REQ-KRN-133 | T51 | impl |
| REQ-KRN-134 | T77a | impl |
| REQ-KRN-135 | T77a | impl |
| REQ-KRN-136 | T77a | impl |
| REQ-KRN-200 | T18 | impl |
| REQ-KRN-201 | T19 | impl |
| REQ-KRN-202 | T22 | impl |
| REQ-KRN-203 | T22 | impl |
| REQ-KRN-204 | T12 | impl |
| REQ-KRN-205 | T22 | impl |
| REQ-KRN-206 | T22 | impl |
| REQ-KRN-207 | T26 | impl |
| REQ-KRN-208 | deferred(round-2) | C1 |
| REQ-KRN-209 | T27 | property |
| REQ-KRN-210 | deferred(round-2) | C1 |
| REQ-KRN-211 | T27 | impl |
| REQ-KRN-212 | deferred(round-2) | C1 |
| REQ-KRN-213 | T27 | impl |
| REQ-KRN-214 | deferred(round-2) | C1 |
| REQ-KRN-215 | T27 | impl |
| REQ-KRN-216 | T22 | impl |
| REQ-KRN-217 | T22 | later-slice |
| REQ-KRN-218 | T26 | impl |
| REQ-KRN-219 | T26 | impl |
| REQ-KRN-220 | T22 | impl |
| REQ-KRN-221 | T19 | impl |
| REQ-KRN-222 | T19 | impl |
| REQ-KRN-223 | T98 | impl |
| REQ-KRN-224 | T26 | impl |
| REQ-KRN-225 | T19 | review |
| REQ-KRN-226 | T19 | impl |
| REQ-KRN-227 | T19 | impl |
| REQ-KRN-228 | T22 | impl |
| REQ-KRN-229 | deferred(round-2) | C1 |
| REQ-KRN-230 | deferred(round-2) | C1 |
| REQ-KRN-231 | T94 | impl |
| REQ-KRN-232 | T26 | impl |
| REQ-KRN-233 | deferred(round-2) | C1 |
| REQ-KRN-300 | T44 | impl |
| REQ-KRN-301 | T35 | impl |
| REQ-KRN-302 | T35 | impl |
| REQ-KRN-303 | T45 | impl |
| REQ-KRN-304 | T35 | impl |
| REQ-KRN-305 | T35 | impl |
| REQ-KRN-306 | T35 | impl |
| REQ-KRN-307 | T35 | impl |
| REQ-KRN-308 | T35 | impl |
| REQ-KRN-309 | T44 | impl |
| REQ-KRN-310 | T44 | later-slice |
| REQ-KRN-311 | T44 | impl |
| REQ-KRN-312 | T44 | impl |
| REQ-KRN-313 | T45 | impl |
| REQ-KRN-314 | T44 | impl |
| REQ-KRN-315 | T45 | impl |
| REQ-KRN-316 | T44 | impl |
| REQ-KRN-317 | T35 | impl |
| REQ-KRN-318 | T45 | impl |
| REQ-KRN-319 | T35 | impl |
| REQ-KRN-320 | T35 | impl |
| REQ-KRN-321 | deferred(round-2) | C1 |
| REQ-KRN-322 | deferred(round-2) | C1 |
| REQ-KRN-323 | deferred(round-2) | C1 |
| REQ-KRN-324 | deferred(round-2) | C1 |
| REQ-KRN-325 | deferred(round-2) | C1 |
| REQ-KRN-326 | deferred(round-2) | C1 |
| REQ-KRN-327 | deferred(round-2) | C1 |
| REQ-KRN-328 | T35 | impl |
| REQ-KRN-329 | T45 | impl |
| REQ-KRN-330 | deferred(round-2) | C1 |
| REQ-KRN-331 | T35 | impl |
| REQ-KRN-332 | T35 | impl |
| REQ-KRN-333 | T45 | impl |
| REQ-KRN-400 | T54 | impl |
| REQ-KRN-401 | T54 | impl |
| REQ-KRN-402 | T54 | impl |
| REQ-KRN-403 | T54 | impl |
| REQ-KRN-404 | T68 | impl |
| REQ-KRN-405 | T82 | impl |
| REQ-KRN-406 | T54 | impl |
| REQ-KRN-407 | deferred(round-2) | C1 |
| REQ-KRN-408 | T54 | impl |
| REQ-KRN-409 | T54 | impl |
| REQ-KRN-410 | T68 | impl |
| REQ-KRN-411 | T68 | impl |
| REQ-KRN-412 | T68 | impl |
| REQ-KRN-413 | T68 | impl |
| REQ-KRN-414 | T68 | impl |
| REQ-KRN-415 | T68 | impl |
| REQ-KRN-416 | T68 | impl |
| REQ-KRN-417 | T54 | impl |
| REQ-KRN-418 | T68 | impl |
| REQ-KRN-419 | T69 | impl |
| REQ-KRN-420 | T69 | impl |
| REQ-KRN-421 | T69 | impl |
| REQ-KRN-422 | T69 | impl |
| REQ-KRN-423 | T54 | impl |
| REQ-KRN-424 | deferred(round-2) | C1 |
| REQ-KRN-425 | deferred(round-2) | C1 |
| REQ-KRN-426 | deferred(round-2) | C1 |
| REQ-KRN-427 | T69 | impl |
| REQ-KRN-428 | T69 | impl |
| REQ-KRN-429 | deferred(round-2) | C1 |
| REQ-KRN-430 | T69 | impl |
| REQ-KRN-431 | deferred(round-2) | C1 |
| REQ-KRN-432 | deferred(round-2) | C1 |
| REQ-KRN-433 | T82 | impl |
| REQ-KRN-434 | T82 | impl |
| REQ-KRN-435 | T82 | impl |
| REQ-KRN-436 | T82 | impl |
| REQ-KRN-437 | T82 | impl |
| REQ-KRN-438 | deferred(round-2) | C1 |
| REQ-KRN-439 | deferred(round-2) | C1 |
| REQ-KRN-440 | T82 | impl |
| REQ-KRN-441 | T82 | impl |
| REQ-KRN-442 | deferred(round-2) | C1 |
| REQ-KRN-443 | deferred(round-2) | C1 |
| REQ-KRN-444 | deferred(round-2) | C1 |
| REQ-KRN-445 | deferred(round-2) | C1 |
| REQ-KRN-446 | T90 | impl |
| REQ-KRN-500 | T66 | impl |
| REQ-KRN-501 | T66 | impl |
| REQ-KRN-502 | T66 | impl |
| REQ-KRN-503 | T66 | impl |
| REQ-KRN-504 | T66 | impl |
| REQ-KRN-505 | T66 | impl |
| REQ-KRN-506 | T66 | impl |
| REQ-KRN-507 | T66 | impl |
| REQ-KRN-508 | T67 | impl |
| REQ-KRN-509 | T67 | impl |
| REQ-KRN-510 | T67 | impl |
| REQ-KRN-511 | T67 | impl |
| REQ-KRN-512 | deferred(round-2) | C1 |
| REQ-KRN-513 | T52 | impl |
| REQ-KRN-514 | T52 | impl |
| REQ-KRN-515 | T75 | impl |
| REQ-KRN-516 | T75 | impl |
| REQ-KRN-517 | T75 | impl |
| REQ-KRN-518 | T75 | impl |
| REQ-KRN-519 | T75 | impl |
| REQ-KRN-520 | T75 | impl |
| REQ-KRN-521 | T75 | impl |
| REQ-KRN-522 | T75 | impl |
| REQ-KRN-523 | T76 | impl |
| REQ-KRN-524 | T76 | impl |
| REQ-KRN-525 | deferred(round-2) | C1 |
| REQ-KRN-526 | deferred(round-2) | C1 |
| REQ-KRN-527 | deferred(round-2) | C1 |
| REQ-KRN-528 | deferred(round-2) | C1 |
| REQ-KRN-529 | T76 | impl |
| REQ-KRN-530 | T75 | impl |
| REQ-KRN-531 | deferred(round-2) | C1 |
| REQ-KRN-532 | T75 | impl |
| REQ-KRN-533 | T66 | impl |
| REQ-KRN-534 | deferred(round-2) | C1 |
| REQ-KRN-535 | T76 | impl |
| REQ-KRN-536 | T76 | impl |
| REQ-KRN-537 | T76 | impl |
| REQ-KRN-538 | T76 | impl |
| REQ-KRN-539 | T76 | impl |
| REQ-KRN-540 | deferred(round-2) | C1 |
| REQ-KRN-541 | deferred(round-2) | C1 |
| REQ-KRN-542 | deferred(round-2) | C1 |
| REQ-KRN-543 | deferred(round-2) | C1 |
| REQ-KRN-544 | deferred(round-2) | C1 |
| REQ-KRN-545 | T52 | impl |
| REQ-KRN-546 | T52 | impl |
| REQ-KRN-547 | T52 | impl |
| REQ-KRN-548 | T52 | impl |
| REQ-KRN-549 | T76 | impl |
| REQ-KRN-550 | T52 | impl |
| REQ-KRN-551 | deferred(round-2) | C1 |
| REQ-KRN-552 | deferred(round-2) | C1 |
| REQ-KRN-553 | T52 | impl |
| REQ-KRN-554 | T52 | impl |
| REQ-KRN-555 | deferred(round-2) | C1 |
| REQ-KRN-556 | T52 | impl |
| REQ-KRN-557 | T76 | impl |
| REQ-KRN-558 | T75 | impl |
| REQ-KRN-600 | T87 | impl |
| REQ-KRN-601 | deferred(round-2) | C1 |
| REQ-KRN-602 | deferred(round-2) | C1 |
| REQ-KRN-603 | deferred(round-2) | C1 |
| REQ-KRN-604 | deferred(round-2) | C1 |
| REQ-KRN-605 | deferred(round-2) | C1 |
| REQ-KRN-606 | deferred(round-2) | C1 |
| REQ-KRN-607 | deferred(round-2) | C1 |
| REQ-KRN-608 | T87 | impl |
| REQ-KRN-609 | T87 | impl |
| REQ-KRN-610 | T87 | impl |
| REQ-KRN-611 | deferred(round-2) | C1 |
| REQ-KRN-612 | T87 | impl |
| REQ-KRN-613 | T87 | impl |
| REQ-KRN-614 | deferred(round-2) | C1 |
| REQ-KRN-615 | deferred(round-2) | C1 |
| REQ-KRN-616 | T89 | impl |
| REQ-KRN-617 | T87 | impl |
| REQ-KRN-618 | T87 | impl |
| REQ-KRN-619 | T89 | impl |
| REQ-KRN-620 | deferred(round-2) | C1 |
| REQ-KRN-621 | T87 | impl |
| REQ-KRN-622 | deferred(round-2) | C1 |
| REQ-KRN-623 | deferred(round-2) | C1 |
| REQ-KRN-624 | deferred(round-2) | C1 |
| REQ-KRN-625 | deferred(round-2) | C1 |
| REQ-KRN-626 | deferred(round-2) | C1 |
| REQ-KRN-627 | deferred(round-2) | C1 |
| REQ-KRN-628 | T89 | impl |
| REQ-KRN-629 | T89 | impl |
| REQ-KRN-630 | T89 | impl |
| REQ-KRN-631 | deferred(round-2) | C1 |
| REQ-KRN-632 | T89 | impl |
| REQ-KRN-700 | T81 | impl |
| REQ-KRN-701 | T53 | impl |
| REQ-KRN-702 | T53 | impl |
| REQ-KRN-703 | T53 | impl |
| REQ-KRN-704 | T53 | impl |
| REQ-KRN-705 | T53 | impl |
| REQ-KRN-706 | T81 | impl |
| REQ-KRN-707 | T81 | impl |
| REQ-KRN-708 | T81 | impl |
| REQ-KRN-709 | T81 | impl |
| REQ-KRN-710 | T81 | impl |
| REQ-KRN-711 | T81 | impl |
| REQ-KRN-712 | T81 | impl |
| REQ-KRN-713 | T53 | impl |
| REQ-KRN-714 | deferred(round-2) | C1 |
| REQ-KRN-715 | deferred(round-2) | C1 |
| REQ-KRN-716 | deferred(round-2) | C1 |
| REQ-KRN-717 | deferred(round-2) | C1 |
| REQ-KRN-718 | deferred(round-2) | C1 |
| REQ-KRN-719 | T53 | impl |
| REQ-KRN-720 | deferred(round-2) | C1 |
| REQ-KRN-721 | deferred(round-2) | C1 |
| REQ-KRN-722 | deferred(round-2) | C1 |
| REQ-KRN-723 | deferred(round-2) | C1 |
| REQ-KRN-724 | deferred(round-2) | C1 |
| REQ-KRN-725 | deferred(round-3) | C2 |
| REQ-KRN-726 | deferred(round-3) | C2 |
| REQ-KRN-727 | deferred(round-2) | C1 |
| REQ-KRN-728 | deferred(round-2) | C1 |
| REQ-KRN-729 | deferred(round-2) | C1 |
| REQ-KRN-730 | deferred(round-2) | C1 |
| REQ-KRN-731 | deferred(round-2) | C1 |
| REQ-KRN-732 | deferred(round-2) | C1 |
| REQ-KRN-733 | T53 | impl |
| REQ-KRN-734 | T53 | impl |
| REQ-KRN-735 | T81 | impl |
| REQ-KRN-736 | T81 | impl |
| REQ-OBS-100 | deferred(round-2) | C1 |
| REQ-OBS-101 | deferred(round-2) | C1 |
| REQ-OBS-102 | deferred(round-2) | C1 |
| REQ-OBS-103 | deferred(round-2) | C1 |
| REQ-OBS-104 | deferred(round-2) | C1 |
| REQ-OBS-105 | deferred(round-2) | C1 |
| REQ-OBS-106 | deferred(round-2) | C1 |
| REQ-OBS-107 | deferred(round-2) | C1 |
| REQ-OBS-108 | deferred(round-2) | C1 |
| REQ-OBS-109 | deferred(round-2) | C1 |
| REQ-OBS-110 | deferred(round-2) | C1 |
| REQ-OBS-111 | deferred(round-2) | C1 |
| REQ-OBS-112 | deferred(round-2) | C1 |
| REQ-OBS-113 | deferred(round-2) | C1 |
| REQ-OBS-114 | deferred(round-2) | C1 |
| REQ-OBS-115 | deferred(round-2) | C1 |
| REQ-OBS-116 | deferred(round-2) | C1 |
| REQ-OBS-117 | deferred(round-2) | C1 |
| REQ-OBS-118 | T21 | impl |
| REQ-OBS-120 | deferred(round-2) | C1 |
| REQ-OBS-121 | deferred(round-2) | C1 |
| REQ-OBS-122 | deferred(round-2) | C1 |
| REQ-OBS-123 | deferred(round-2) | C1 |
| REQ-OBS-124 | deferred(round-2) | C1 |
| REQ-OBS-125 | deferred(round-2) | C1 |
| REQ-OBS-126 | deferred(round-2) | C1 |
| REQ-OBS-127 | deferred(round-2) | C1 |
| REQ-OBS-128 | deferred(round-2) | C1 |
| REQ-OBS-129 | deferred(round-2) | C1 |
| REQ-OBS-130 | deferred(round-2) | C1 |
| REQ-OBS-131 | deferred(round-2) | C1 |
| REQ-OBS-132 | deferred(round-2) | C1 |
| REQ-OBS-133 | deferred(round-2) | C1 |
| REQ-OBS-140 | deferred(round-2) | C1 |
| REQ-OBS-141 | deferred(round-2) | C1 |
| REQ-OBS-145 | deferred(round-2) | C1 |
| REQ-OBS-146 | deferred(round-2) | C1 |
| REQ-OBS-150 | deferred(round-2) | C1 |
| REQ-OBS-151 | deferred(round-2) | C1 |
| REQ-OBS-152 | deferred(round-2) | C1 |
| REQ-OBS-200 | deferred(round-2) | C1 |
| REQ-OBS-201 | deferred(round-2) | C1 |
| REQ-OBS-202 | deferred(round-2) | C1 |
| REQ-OBS-203 | deferred(round-2) | C1 |
| REQ-OBS-204 | deferred(round-2) | C1 |
| REQ-OBS-205 | deferred(round-2) | C1 |
| REQ-OBS-206 | deferred(round-2) | C1 |
| REQ-OBS-207 | deferred(round-2) | C1 |
| REQ-OBS-208 | deferred(round-2) | C1 |
| REQ-OBS-209 | deferred(round-2) | C1 |
| REQ-OBS-210 | deferred(round-2) | C1 |
| REQ-OBS-211 | deferred(round-2) | C1 |
| REQ-OBS-212 | deferred(round-2) | C1 |
| REQ-OBS-213 | deferred(round-2) | C1 |
| REQ-OBS-214 | deferred(round-2) | C1 |
| REQ-OBS-215 | deferred(round-2) | C1 |
| REQ-OBS-216 | deferred(round-2) | C1 |
| REQ-OBS-217 | deferred(round-2) | C1 |
| REQ-OBS-218 | deferred(round-2) | C1 |
| REQ-OBS-219 | deferred(round-2) | C1 |
| REQ-OBS-220 | deferred(round-2) | C1 |
| REQ-OBS-221 | deferred(round-2) | C1 |
| REQ-OBS-222 | deferred(round-2) | C1 |
| REQ-OBS-223 | deferred(round-2) | C1 |
| REQ-OBS-224 | deferred(round-2) | C1 |
| REQ-OBS-225 | deferred(round-2) | C1 |
| REQ-OBS-226 | deferred(round-2) | C1 |
| REQ-OBS-300 | T34 | impl |
| REQ-OBS-301 | T34 | impl |
| REQ-OBS-302 | T34 | impl |
| REQ-OBS-303 | T34 | impl |
| REQ-OBS-304 | T34 | impl |
| REQ-OBS-305 | T34 | impl |
| REQ-OBS-306 | T36 | impl |
| REQ-OBS-307 | deferred(round-2) | C1 |
| REQ-OBS-308 | T36 | impl |
| REQ-OBS-309 | deferred(round-2) | C1 |
| REQ-OBS-310 | T36 | later-slice |
| REQ-OBS-311 | T36 | later-slice |
| REQ-OBS-312 | deferred(round-2) | C1 |
| REQ-OBS-313 | T43 | impl |
| REQ-OBS-314 | T43 | impl |
| REQ-OBS-315 | T43 | impl |
| REQ-OBS-316 | T36 | impl |
| REQ-OBS-317 | T43 | impl |
| REQ-OBS-318 | deferred(round-2) | C1 |
| REQ-OBS-319 | T43 | impl |
| REQ-OBS-320 | deferred(round-2) | C1 |
| REQ-OBS-321 | deferred(round-2) | C1 |
| REQ-OBS-322 | T36 | impl |
| REQ-OBS-323 | T36 | later-slice |
| REQ-OBS-324 | T36 | impl |
| REQ-OBS-325 | T36 | impl |
| REQ-OBS-326 | deferred(round-2) | C1 |
| REQ-OBS-327 | T36 | impl |
| REQ-OBS-328 | T34 | impl |
| REQ-OBS-329 | T34 | impl |
| REQ-OBS-330 | T43 | impl |
| REQ-OBS-331 | deferred(round-2) | C1 |
| REQ-OBS-332 | deferred(round-2) | C1 |
| REQ-ORC-100 | deferred(round-2) | C1 |
| REQ-ORC-101 | deferred(round-2) | C1 |
| REQ-ORC-102 | deferred(round-2) | C1 |
| REQ-ORC-103 | deferred(round-2) | C1 |
| REQ-ORC-104 | deferred(round-2) | C1 |
| REQ-ORC-105 | deferred(round-2) | C1 |
| REQ-ORC-106 | deferred(round-2) | C1 |
| REQ-ORC-107 | deferred(round-2) | C1 |
| REQ-ORC-108 | deferred(round-2) | C1 |
| REQ-ORC-109 | deferred(round-2) | C1 |
| REQ-ORC-110 | deferred(round-2) | C1 |
| REQ-ORC-111 | deferred(round-2) | C1 |
| REQ-ORC-112 | deferred(round-2) | C1 |
| REQ-ORC-113 | deferred(round-2) | C1 |
| REQ-ORC-114 | deferred(round-2) | C1 |
| REQ-ORC-115 | deferred(round-2) | C1 |
| REQ-ORC-116 | deferred(round-2) | C1 |
| REQ-ORC-117 | deferred(round-2) | C1 |
| REQ-ORC-118 | deferred(round-2) | C1 |
| REQ-ORC-119 | deferred(round-2) | C1 |
| REQ-ORC-120 | deferred(round-2) | C1 |
| REQ-ORC-121 | deferred(round-2) | C1 |
| REQ-ORC-122 | deferred(round-2) | C1 |
| REQ-ORC-123 | deferred(round-2) | C1 |
| REQ-ORC-124 | deferred(round-2) | C1 |
| REQ-ORC-125 | deferred(round-2) | C1 |
| REQ-ORC-126 | deferred(round-2) | C1 |
| REQ-ORC-127 | deferred(round-2) | C1 |
| REQ-ORC-128 | deferred(round-2) | C1 |
| REQ-ORC-129 | deferred(round-2) | C1 |
| REQ-ORC-130 | deferred(round-2) | C1 |
| REQ-ORC-131 | deferred(round-2) | C1 |
| REQ-ORC-132 | deferred(round-2) | C1 |
| REQ-ORC-133 | deferred(round-2) | C1 |
| REQ-ORC-134 | deferred(round-2) | C1 |
| REQ-ORC-135 | deferred(round-2) | C1 |
| REQ-ORC-136 | deferred(round-2) | C1 |
| REQ-ORC-137 | deferred(round-2) | C1 |
| REQ-ORC-138 | deferred(round-2) | C1 |
| REQ-ORC-139 | deferred(round-2) | C1 |
| REQ-ORC-140 | deferred(round-2) | C1 |
| REQ-ORC-200 | deferred(round-2) | C1 |
| REQ-ORC-201 | deferred(round-2) | C1 |
| REQ-ORC-202 | deferred(round-2) | C1 |
| REQ-ORC-203 | deferred(round-2) | C1 |
| REQ-ORC-204 | deferred(round-2) | C1 |
| REQ-ORC-205 | deferred(round-2) | C1 |
| REQ-ORC-206 | deferred(round-2) | C1 |
| REQ-ORC-207 | deferred(round-2) | C1 |
| REQ-ORC-208 | deferred(round-2) | C1 |
| REQ-ORC-209 | deferred(round-2) | C1 |
| REQ-ORC-210 | deferred(round-2) | C1 |
| REQ-ORC-211 | deferred(round-2) | C1 |
| REQ-ORC-212 | deferred(round-2) | C1 |
| REQ-ORC-213 | deferred(round-2) | C1 |
| REQ-ORC-214 | deferred(round-2) | C1 |
| REQ-ORC-215 | deferred(round-2) | C1 |
| REQ-ORC-216 | deferred(round-2) | C1 |
| REQ-ORC-217 | deferred(round-2) | C1 |
| REQ-ORC-218 | deferred(round-2) | C1 |
| REQ-ORC-219 | deferred(round-2) | C1 |
| REQ-ORC-220 | deferred(round-3) | C2 |
| REQ-ORC-221 | deferred(round-2) | C1 |
| REQ-ORC-222 | deferred(round-2) | C1 |
| REQ-ORC-223 | deferred(round-2) | C1 |
| REQ-ORC-224 | deferred(round-2) | C1 |
| REQ-ORC-225 | deferred(round-2) | C1 |
| REQ-ORC-226 | deferred(round-2) | C1 |
| REQ-ORC-227 | deferred(round-2) | C1 |
| REQ-ORC-228 | deferred(round-2) | C1 |
| REQ-ORC-229 | deferred(round-2) | C1 |
| REQ-ORC-230 | deferred(round-2) | C1 |
| REQ-ORC-231 | deferred(round-2) | C1 |
| REQ-ORC-232 | deferred(round-2) | C1 |
| REQ-ORC-233 | deferred(round-2) | C1 |
| REQ-ORC-234 | deferred(round-2) | C1 |
| REQ-ORC-235 | deferred(round-2) | C1 |
| REQ-ORC-236 | deferred(round-2) | C1 |
| REQ-ORC-237 | deferred(round-2) | C1 |
| REQ-ORC-300 | deferred(round-2) | C1 |
| REQ-ORC-301 | deferred(round-2) | C1 |
| REQ-ORC-302 | deferred(round-2) | C1 |
| REQ-ORC-303 | deferred(round-2) | C1 |
| REQ-ORC-304 | deferred(round-2) | C1 |
| REQ-ORC-305 | deferred(round-2) | C1 |
| REQ-ORC-306 | deferred(round-2) | C1 |
| REQ-ORC-307 | deferred(round-2) | C1 |
| REQ-ORC-308 | deferred(round-2) | C1 |
| REQ-ORC-309 | deferred(round-3) | C2 |
| REQ-ORC-310 | deferred(round-2) | C1 |
| REQ-ORC-311 | deferred(round-2) | C1 |
| REQ-ORC-312 | deferred(round-2) | C1 |
| REQ-ORC-313 | deferred(round-2) | C1 |
| REQ-ORC-314 | deferred(round-2) | C1 |
| REQ-ORC-315 | deferred(round-2) | C1 |
| REQ-ORC-316 | deferred(round-2) | C1 |
| REQ-ORC-317 | deferred(round-2) | C1 |
| REQ-ORC-318 | deferred(round-2) | C1 |
| REQ-ORC-319 | deferred(round-2) | C1 |
| REQ-ORC-320 | deferred(round-2) | C1 |
| REQ-ORC-321 | deferred(round-2) | C1 |
| REQ-ORC-322 | deferred(round-2) | C1 |
| REQ-ORC-323 | deferred(round-2) | C1 |
| REQ-ORC-324 | deferred(round-2) | C1 |
| REQ-ORC-325 | deferred(round-2) | C1 |
| REQ-ORC-326 | deferred(round-2) | C1 |
| REQ-ORC-327 | deferred(round-2) | C1 |
| REQ-ORC-328 | deferred(round-2) | C1 |
| REQ-ORC-329 | deferred(round-2) | C1 |
| REQ-ORC-330 | deferred(round-2) | C1 |
| REQ-ORC-331 | deferred(round-2) | C1 |
| REQ-ORC-332 | deferred(round-2) | C1 |
| REQ-ORC-333 | deferred(round-2) | C1 |
| REQ-ORC-334 | deferred(round-2) | C1 |
| REQ-ORC-335 | deferred(round-2) | C1 |
| REQ-ORC-336 | deferred(round-2) | C1 |
| REQ-ORC-337 | deferred(round-2) | C1 |
| REQ-ORC-338 | deferred(round-2) | C1 |
| REQ-ORC-400 | deferred(round-2) | C1 |
| REQ-ORC-401 | deferred(round-2) | C1 |
| REQ-ORC-402 | deferred(round-2) | C1 |
| REQ-ORC-403 | deferred(round-2) | C1 |
| REQ-ORC-404 | deferred(round-2) | C1 |
| REQ-ORC-405 | deferred(round-2) | C1 |
| REQ-ORC-406 | deferred(round-2) | C1 |
| REQ-ORC-407 | deferred(round-2) | C1 |
| REQ-ORC-408 | deferred(round-2) | C1 |
| REQ-ORC-409 | deferred(round-2) | C1 |
| REQ-ORC-410 | deferred(round-2) | C1 |
| REQ-ORC-411 | deferred(round-2) | C1 |
| REQ-ORC-412 | deferred(round-2) | C1 |
| REQ-ORC-413 | deferred(round-2) | C1 |
| REQ-ORC-414 | deferred(round-2) | C1 |
| REQ-ORC-415 | deferred(round-2) | C1 |
| REQ-ORC-416 | deferred(round-2) | C1 |
| REQ-ORC-417 | deferred(round-2) | C1 |
| REQ-ORC-418 | deferred(round-2) | C1 |
| REQ-ORC-419 | deferred(round-3) | C2 |
| REQ-ORC-420 | deferred(round-3) | C2 |
| REQ-ORC-421 | deferred(round-3) | C2 |
| REQ-ORC-422 | deferred(round-3) | C2 |
| REQ-ORC-423 | deferred(round-3) | C2 |
| REQ-ORC-424 | deferred(round-2) | C1 |
| REQ-ORC-425 | deferred(round-2) | C1 |
| REQ-ORC-426 | deferred(round-2) | C1 |
| REQ-ORC-427 | deferred(round-2) | C1 |
| REQ-ORC-428 | deferred(round-2) | C1 |
| REQ-ORC-429 | deferred(round-2) | C1 |
| REQ-ORC-430 | deferred(round-2) | C1 |
| REQ-ORC-431 | deferred(round-2) | C1 |
| REQ-ORC-432 | deferred(round-2) | C1 |
| REQ-ORC-433 | deferred(round-2) | C1 |
| REQ-ORC-434 | deferred(round-3) | C2 |
| REQ-ORC-435 | deferred(round-2) | C1 |
| REQ-PLAT-100 | T1 | impl |
| REQ-PLAT-101 | T1 | impl |
| REQ-PLAT-102 | T24 | impl |
| REQ-PLAT-103 | T1 | impl |
| REQ-PLAT-104 | deferred(round-2) | C1 |
| REQ-PLAT-105 | T1 | impl |
| REQ-PLAT-106 | T1 | release |
| REQ-PLAT-107 | T108 | impl |
| REQ-PLAT-108 | T108 | impl |
| REQ-PLAT-109 | T108 | impl |
| REQ-PLAT-110 | deferred(round-2) | C1 |
| REQ-PLAT-111 | deferred(round-2) | C1 |
| REQ-PLAT-112 | T1 | impl |
| REQ-PLAT-200 | T16 | impl |
| REQ-PLAT-201 | T16 | impl |
| REQ-PLAT-202 | T16 | impl |
| REQ-PLAT-203 | T16 | impl |
| REQ-PLAT-204 | T16 | impl |
| REQ-PLAT-205 | deferred(round-2) | C1 |
| REQ-PLAT-206 | T14 | impl |
| REQ-PLAT-207 | T14 | impl |
| REQ-PLAT-208 | T14 | impl |
| REQ-PLAT-209 | T15 | release |
| REQ-PLAT-210 | T14 | impl |
| REQ-PLAT-211 | T15 | impl |
| REQ-PLAT-212 | T15 | impl |
| REQ-PLAT-213 | T15 | impl |
| REQ-PLAT-214 | T15 | impl |
| REQ-PLAT-215 | T15 | release |
| REQ-PLAT-216 | T15 | release |
| REQ-PLAT-217 | deferred(round-2) | C1 |
| REQ-PLAT-218 | T14 | impl |
| REQ-PLAT-219 | T14 | impl |
| REQ-PLAT-220 | T15 | impl |
| REQ-PLAT-221 | deferred(round-2) | C1 |
| REQ-PLAT-222 | deferred(round-2) | C1 |
| REQ-PLAT-223 | deferred(round-2) | C1 |
| REQ-PLAT-224 | T109 | impl |
| REQ-PLAT-225 | deferred(round-2) | C1 |
| REQ-PLAT-226 | T3 | impl |
| REQ-PLAT-227 | T27 | impl |
| REQ-PLAT-228 | T29 | impl |
| REQ-PLAT-229 | T29 | impl |
| REQ-PLAT-230 | deferred(round-2) | C1 |
| REQ-PLAT-231 | deferred(round-2) | C1 |
| REQ-PLAT-232 | T1 | impl |
| REQ-PLAT-233 | T14 | impl |
| REQ-PLAT-234 | deferred(round-2) | C1 |
| REQ-PLAT-300 | T85 | impl |
| REQ-PLAT-301 | deferred(round-2) | C1 |
| REQ-PLAT-302 | T24 | impl |
| REQ-PLAT-303 | T24 | impl |
| REQ-PLAT-304 | deferred(round-2) | C1 |
| REQ-PLAT-305 | deferred(round-2) | C1 |
| REQ-PLAT-306 | T71 | impl |
| REQ-PLAT-307 | deferred(round-2) | C1 |
| REQ-PLAT-308 | deferred(round-2) | C1 |
| REQ-PLAT-309 | deferred(round-2) | C1 |
| REQ-PLAT-310 | T85 | impl |
| REQ-PLAT-311 | T32 | impl |
| REQ-PLAT-312 | T50 | impl |
| REQ-PLAT-313 | deferred(round-2) | C1 |
| REQ-PLAT-314 | T61 | impl |
| REQ-PLAT-315 | T42 | impl |
| REQ-PLAT-316 | T42 | impl |
| REQ-PLAT-317 | T45 | later-slice |
| REQ-PLAT-318 | T45 | later-slice |
| REQ-PLAT-319 | deferred(round-2) | C1 |
| REQ-PLAT-320 | deferred(round-2) | C1 |
| REQ-PLAT-321 | deferred(round-3) | C2 |
| REQ-PLAT-322 | deferred(round-3) | C2 |
| REQ-PLAT-323 | T85 | impl |
| REQ-PLAT-324 | T85 | release |
| REQ-PLAT-325 | T85 | impl |
| REQ-PLAT-326 | deferred(round-3) | C2 |
| REQ-PLAT-327 | deferred(round-2) | C1 |
| REQ-PLAT-328 | deferred(round-2) | C1 |
| REQ-PLAT-400 | T17 | impl |
| REQ-PLAT-401 | T17 | impl |
| REQ-PLAT-402 | T17 | impl |
| REQ-PLAT-403 | T20 | impl |
| REQ-PLAT-404 | T20 | impl |
| REQ-PLAT-405 | T20 | impl |
| REQ-PLAT-406 | T19 | impl |
| REQ-PLAT-407 | T19 | impl |
| REQ-PLAT-408 | T26 | impl |
| REQ-PLAT-409 | T118 | impl |
| REQ-PLAT-410 | T8 | impl |
| REQ-PLAT-411 | T6 | impl |
| REQ-PLAT-412 | T44 | impl |
| REQ-PLAT-413 | T98 | impl |
| REQ-PLAT-414 | T98 | impl |
| REQ-PLAT-415 | T98 | impl |
| REQ-PLAT-416 | T17 | impl |
| REQ-PLAT-417 | deferred(round-2) | C1 |
| REQ-PLAT-418 | T20 | impl |
| REQ-PLAT-419 | T20 | later-slice |
| REQ-PLAT-420 | T74 | impl |
| REQ-PLAT-421 | deferred(round-2) | C1 |
| REQ-PLAT-422 | T112 | release |
| REQ-PLAT-423 | T50 | impl |
| REQ-PLAT-424 | T17 | impl |
| REQ-PLAT-425 | deferred(round-2) | C1 |
| REQ-PLAT-426 | T17 | impl |
| REQ-PLAT-427 | deferred(round-2) | C1 |
| REQ-PLAT-428 | deferred(round-2) | C1 |
| REQ-PLAT-429 | deferred(round-2) | C1 |
| REQ-PLAT-500 | T31 | impl |
| REQ-PLAT-501 | T24 | impl |
| REQ-PLAT-502 | T31 | impl |
| REQ-PLAT-503 | deferred(round-2) | C1 |
| REQ-PLAT-504 | deferred(round-2) | C1 |
| REQ-PLAT-505 | T31 | impl |
| REQ-PLAT-506 | deferred(round-2) | C1 |
| REQ-PLAT-507 | deferred(round-2) | C1 |
| REQ-PLAT-508 | T31 | impl |
| REQ-PLAT-509 | deferred(round-2) | C1 |
| REQ-PLAT-510 | deferred(round-2) | C1 |
| REQ-PLAT-511 | deferred(round-2) | C1 |
| REQ-PLAT-512 | T70 | impl |
| REQ-PLAT-513 | T50 | impl |
| REQ-PLAT-514 | T84 | impl |
| REQ-PLAT-515 | deferred(round-2) | C1 |
| REQ-PLAT-516 | deferred(round-2) | C1 |
| REQ-PLAT-517 | T32 | impl |
| REQ-PLAT-518 | deferred(round-2) | C1 |
| REQ-PLAT-519 | deferred(round-2) | C1 |
| REQ-PLAT-520 | deferred(round-2) | C1 |
| REQ-PLAT-521 | deferred(round-2) | C1 |
| REQ-PLAT-522 | T31 | impl |
| REQ-PLAT-523 | T84 | review |
| REQ-PLAT-524 | T84 | impl |
| REQ-PLAT-525 | T84 | impl |
| REQ-PLAT-526 | T84 | impl |
| REQ-PLAT-527 | T83 | impl |
| REQ-PLAT-528 | T83 | impl |
| REQ-PLAT-529 | T83 | impl |
| REQ-PLAT-530 | T50 | impl |
| REQ-PLAT-531 | T83 | impl |
| REQ-PLAT-532 | T84 | impl |
| REQ-PLAT-533 | T83 | impl |
| REQ-PLAT-534 | T113 | impl |
| REQ-PLAT-600 | T16 | impl |
| REQ-PLAT-601 | T16 | impl |
| REQ-PLAT-602 | T16 | release |
| REQ-PLAT-603 | T16 | release |
| REQ-PLAT-604 | T16 | release |
| REQ-PLAT-605 | T112 | release |
| REQ-PLAT-606 | deferred(round-3) | C2 |
| REQ-PLAT-607 | deferred(round-2) | C1 |
| REQ-PLAT-608 | T111 | impl |
| REQ-PLAT-609 | T111 | impl |
| REQ-PLAT-610 | T111 | release |
| REQ-PLAT-611 | T111 | impl |
| REQ-PLAT-612 | deferred(round-2) | C1 |
| REQ-PLAT-613 | deferred(round-2) | C1 |
| REQ-PLAT-614 | T112 | impl |
| REQ-PLAT-615 | T14 | impl |
| REQ-PLAT-616 | T112 | release |
| REQ-PLAT-617 | T112 | release |
| REQ-PLAT-618 | T112 | release |
| REQ-PLAT-619 | T112 | release |
| REQ-PLAT-620 | T112 | release |
| REQ-PLAT-621 | T112 | release |
| REQ-PLAT-622 | deferred(round-2) | C1 |
| REQ-PLAT-623 | deferred(round-2) | C1 |
| REQ-PLAT-624 | T16 | release |
| REQ-PLAT-700 | deferred(round-2) | C1 |
| REQ-PLAT-701 | deferred(round-2) | C1 |
| REQ-PLAT-702 | deferred(round-2) | C1 |
| REQ-PLAT-703 | deferred(round-2) | C1 |
| REQ-PLAT-704 | deferred(round-2) | C1 |
| REQ-PLAT-705 | deferred(round-2) | C1 |
| REQ-PLAT-706 | deferred(round-2) | C1 |
| REQ-PLAT-707 | deferred(round-2) | C1 |
| REQ-PLAT-708 | deferred(round-2) | C1 |
| REQ-PLAT-709 | deferred(round-2) | C1 |
| REQ-PLAT-710 | deferred(round-2) | C1 |
| REQ-PLAT-711 | deferred(round-2) | C1 |
| REQ-PLAT-712 | deferred(round-2) | C1 |
| REQ-PLAT-713 | deferred(round-2) | C1 |
| REQ-PLAT-714 | deferred(round-2) | C1 |
| REQ-PLAT-715 | deferred(round-2) | C1 |
| REQ-PLAT-716 | deferred(round-2) | C1 |
| REQ-PLAT-717 | deferred(round-2) | C1 |
| REQ-PLAT-718 | deferred(round-2) | C1 |
| REQ-PLAT-719 | deferred(round-2) | C1 |
| REQ-PLAT-720 | deferred(round-2) | C1 |
| REQ-PLAT-721 | deferred(round-3) | C2 |
| REQ-PLAT-722 | deferred(round-3) | C2 |
| REQ-PLAT-723 | deferred(round-2) | C1 |
| REQ-PLAT-724 | deferred(round-2) | C1 |
| REQ-PLAT-725 | deferred(round-2) | C1 |
| REQ-PLAT-726 | deferred(round-3) | C2 |
| REQ-PLAT-727 | deferred(round-3) | C2 |
| REQ-PLAT-728 | deferred(round-3) | C2 |
| REQ-PLAT-729 | deferred(round-2) | C1 |
| REQ-POS-100 | T16 | a-ac |
| REQ-POS-101 | T16 | a-ac |
| REQ-POS-102 | T64 | a-ac |
| REQ-POS-103 | T75 | a-ac |
| REQ-POS-104 | T68 | a-ac |
| REQ-POS-105 | deferred(round-2) | C1 |
| REQ-POS-106 | T64 | a-ac |
| REQ-POS-107 | T78 | impl |
| REQ-POS-108 | T78 | a-ac |
| REQ-POS-109 | T51 | a-ac |
| REQ-POS-110 | T87 | impl |
| REQ-POS-111 | deferred(round-2) | C1 |
| REQ-POS-112 | deferred(round-2) | C1 |
| REQ-POS-113 | deferred(round-2) | C1 |
| REQ-POS-114 | deferred(round-2) | C1 |
| REQ-POS-115 | deferred(round-2) | C1 |
| REQ-POS-116 | deferred(round-2) | C1 |
| REQ-POS-117 | deferred(round-2) | C1 |
| REQ-POS-118 | T65 | a-ac |
| REQ-POS-119 | deferred(round-2) | C1 |
| REQ-POS-120 | deferred(spec) | spec |
| REQ-POS-200 | T64 | a-ac |
| REQ-POS-201 | T51 | a-ac |
| REQ-POS-202 | T65 | a-ac |
| REQ-POS-203 | T68 | a-ac |
| REQ-POS-204 | T66 | a-ac |
| REQ-POS-205 | T66 | a-ac |
| REQ-POS-206 | T78 | a-ac |
| REQ-POS-207 | T78 | a-ac |
| REQ-POS-208 | T78 | a-ac |
| REQ-POS-209 | T64 | a-ac |
| REQ-POS-210 | T68 | a-ac |
| REQ-POS-211 | T69 | a-ac |
| REQ-POS-212 | deferred(round-2) | C1 |
| REQ-POS-213 | deferred(round-2) | C1 |
| REQ-POS-214 | deferred(round-2) | C1 |
| REQ-POS-215 | T79 | a-ac |
| REQ-POS-216 | deferred(round-2) | C1 |
| REQ-POS-217 | deferred(round-2) | C1 |
| REQ-POS-218 | deferred(round-2) | C1 |
| REQ-POS-219 | T26 | a-ac |
| REQ-POS-220 | T51 | a-ac |
| REQ-POS-221 | T64 | a-ac |
| REQ-POS-222 | deferred(round-2) | C1 |
| REQ-POS-223 | deferred(round-2) | C1 |
| REQ-POS-300 | T51 | a-ac |
| REQ-POS-301 | T54 | a-ac |
| REQ-POS-302 | T65 | a-ac |
| REQ-POS-303 | deferred(round-2) | C1 |
| REQ-POS-304 | T68 | a-ac |
| REQ-POS-305 | T78 | impl |
| REQ-POS-306 | T77 | a-ac |
| REQ-POS-307 | deferred(round-2) | C1 |
| REQ-POS-308 | T72 | a-ac |
| REQ-POS-309 | T79 | a-ac |
| REQ-POS-310 | deferred(round-2) | C1 |
| REQ-POS-311 | T82 | a-ac |
| REQ-POS-312 | deferred(round-2) | C1 |
| REQ-POS-313 | deferred(round-2) | C1 |
| REQ-POS-314 | deferred(round-2) | C1 |
| REQ-POS-315 | deferred(round-2) | C1 |
| REQ-POS-316 | T77 | a-ac |
| REQ-POS-317 | deferred(round-2) | C1 |
| REQ-POS-318 | deferred(round-2) | C1 |
| REQ-POS-319 | deferred(round-2) | C1 |
| REQ-POS-320 | deferred(round-3) | C2 |
| REQ-POS-321 | deferred(round-3) | C2 |
| REQ-POS-322 | deferred(round-2) | C1 |
| REQ-POS-323 | T64 | a-ac |
| REQ-POS-324 | T66 | a-ac |
| REQ-POS-325 | T6 | a-ac |
| REQ-POS-326 | deferred(round-2) | C1 |
| REQ-POS-327 | T65 | a-ac |
| REQ-POS-328 | deferred(round-3) | C2 |
| REQ-POS-329 | deferred(round-2) | C1 |
| REQ-POS-400 | T65 | a-ac |
| REQ-POS-401 | T65 | a-ac |
| REQ-POS-402 | T65 | a-ac |
| REQ-POS-403 | T78 | impl |
| REQ-POS-404 | T68 | a-ac |
| REQ-POS-405 | T78 | impl |
| REQ-POS-406 | T78 | impl |
| REQ-POS-407 | T75 | a-ac |
| REQ-POS-408 | T64 | a-ac |
| REQ-POS-409 | deferred(round-2) | C1 |
| REQ-POS-410 | deferred(round-2) | C1 |
| REQ-POS-411 | T64 | a-ac |
| REQ-POS-412 | T79 | a-ac |
| REQ-POS-413 | deferred(round-2) | C1 |
| REQ-POS-414 | deferred(round-2) | C1 |
| REQ-POS-415 | deferred(round-2) | C1 |
| REQ-POS-416 | deferred(round-2) | C1 |
| REQ-POS-417 | deferred(round-2) | C1 |
| REQ-POS-418 | deferred(round-3) | C2 |
| REQ-POS-419 | T82 | a-ac |
| REQ-POS-420 | deferred(round-2) | C1 |
| REQ-POS-421 | deferred(round-2) | C1 |
| REQ-POS-422 | deferred(round-2) | C1 |
| REQ-POS-423 | deferred(round-2) | C1 |
| REQ-POS-424 | deferred(round-2) | C1 |
| REQ-POS-425 | deferred(round-2) | C1 |
| REQ-POS-500 | T22 | a-ac |
| REQ-POS-501 | deferred(round-2) | C1 |
| REQ-POS-502 | T64 | a-ac |
| REQ-POS-503 | T46 | a-ac |
| REQ-POS-504 | deferred(round-3) | C2 |
| REQ-POS-505 | T37 | a-ac |
| REQ-POS-506 | T75 | a-ac |
| REQ-POS-507 | T68 | impl |
| REQ-POS-508 | T93 | impl |
| REQ-POS-509 | deferred(round-2) | C1 |
| REQ-POS-510 | deferred(round-2) | C1 |
| REQ-POS-511 | deferred(round-2) | C1 |
| REQ-POS-512 | T22 | a-ac |
| REQ-POS-513 | deferred(round-2) | C1 |
| REQ-POS-514 | deferred(round-2) | C1 |
| REQ-POS-515 | deferred(round-2) | C1 |
| REQ-POS-516 | deferred(round-3) | C2 |
| REQ-POS-517 | deferred(round-2) | C1 |
| REQ-POS-518 | T49 | a-ac |
| REQ-POS-519 | T58 | a-ac |
| REQ-POS-520 | T63 | impl |
| REQ-POS-521 | T5 | a-ac |
| REQ-POS-522 | T31 | impl |
| REQ-POS-600 | T43 | a-ac |
| REQ-POS-601 | deferred(round-2) | C1 |
| REQ-POS-602 | T68 | a-ac |
| REQ-POS-603 | T41 | a-ac |
| REQ-POS-604 | T46 | a-ac |
| REQ-POS-605 | T46 | impl |
| REQ-POS-606 | T21 | a-ac |
| REQ-POS-607 | deferred(round-2) | C1 |
| REQ-POS-608 | deferred(round-2) | C1 |
| REQ-POS-609 | deferred(round-2) | C1 |
| REQ-POS-610 | deferred(round-2) | C1 |
| REQ-POS-611 | deferred(round-2) | C1 |
| REQ-POS-612 | T56 | impl |
| REQ-POS-613 | T61 | impl |
| REQ-POS-614 | deferred(round-2) | C1 |
| REQ-POS-615 | deferred(round-2) | C1 |
| REQ-POS-616 | T82 | a-ac |
| REQ-POS-617 | deferred(round-2) | C1 |
| REQ-POS-618 | T43 | impl |
| REQ-POS-619 | deferred(round-2) | C1 |
| REQ-POS-620 | deferred(round-2) | C1 |
| REQ-POS-621 | deferred(round-2) | C1 |
| REQ-POS-622 | deferred(round-2) | C1 |
| REQ-POS-623 | T46 | a-ac |
| REQ-POS-624 | deferred(round-2) | C1 |
| REQ-POS-625 | deferred(round-2) | C1 |
| REQ-POS-626 | deferred(round-3) | C2 |
| REQ-POS-627 | deferred(round-2) | C1 |
| REQ-POS-628 | deferred(round-3) | C2 |
| REQ-POS-700 | T64 | a-ac |
| REQ-POS-701 | deferred(round-2) | C1 |
| REQ-POS-702 | T64 | a-ac |
| REQ-POS-703 | deferred(round-2) | C1 |
| REQ-POS-704 | deferred(round-3) | C2 |
| REQ-POS-705 | T69 | a-ac |
| REQ-POS-706 | T78 | impl |
| REQ-POS-707 | deferred(round-2) | C1 |
| REQ-POS-708 | T52 | a-ac |
| REQ-POS-709 | deferred(round-2) | C1 |
| REQ-POS-710 | deferred(round-2) | C1 |
| REQ-POS-711 | deferred(round-3) | C2 |
| REQ-POS-712 | deferred(round-2) | C1 |
| REQ-POS-713 | deferred(round-2) | C1 |
| REQ-POS-714 | deferred(round-2) | C1 |
| REQ-POS-715 | deferred(round-3) | C2 |
| REQ-POS-716 | deferred(round-2) | C1 |
| REQ-POS-717 | deferred(round-2) | C1 |
| REQ-POS-718 | deferred(round-2) | C1 |
| REQ-POS-719 | deferred(round-2) | C1 |
| REQ-POS-720 | deferred(round-3) | C2 |
| REQ-POS-721 | deferred(round-3) | C2 |
| REQ-POS-722 | deferred(round-2) | C1 |
| REQ-POS-800 | T41 | a-ac |
| REQ-POS-801 | T23 | a-ac |
| REQ-POS-802 | T39 | a-ac |
| REQ-POS-803 | T28 | impl |
| REQ-POS-804 | deferred(round-2) | C1 |
| REQ-POS-805 | T42 | a-ac |
| REQ-POS-806 | T37 | a-ac |
| REQ-POS-807 | deferred(round-2) | C1 |
| REQ-POS-808 | T37 | a-ac |
| REQ-POS-809 | deferred(round-2) | C1 |
| REQ-POS-810 | deferred(round-2) | C1 |
| REQ-POS-811 | T46 | a-ac |
| REQ-POS-812 | deferred(round-2) | C1 |
| REQ-POS-813 | deferred(round-2) | C1 |
| REQ-POS-814 | deferred(round-2) | C1 |
| REQ-POS-815 | deferred(round-3) | C2 |
| REQ-POS-816 | deferred(round-3) | C2 |
| REQ-POS-817 | T41 | a-ac |
| REQ-POS-818 | deferred(round-2) | C1 |
| REQ-POS-819 | deferred(round-2) | C1 |
| REQ-POS-820 | deferred(round-3) | C2 |
| REQ-POS-821 | T73 | a-ac |
| REQ-POS-900 | T23 | a-ac |
| REQ-POS-901 | T39 | a-ac |
| REQ-POS-902 | T38 | a-ac |
| REQ-POS-903 | T23 | a-ac |
| REQ-POS-1000 | deferred(round-2) | C1 |
| REQ-POS-1001 | deferred(round-2) | C1 |
| REQ-POS-1002 | deferred(round-2) | C1 |
| REQ-POS-1003 | T43 | a-ac |
| REQ-POS-1004 | deferred(round-2) | C1 |
| REQ-POS-1005 | deferred(round-2) | C1 |
| REQ-POS-1006 | deferred(round-2) | C1 |
| REQ-POS-1007 | T38 | a-ac |
| REQ-POS-1008 | deferred(round-2) | C1 |
| REQ-POS-1009 | deferred(round-2) | C1 |
| REQ-POS-1010 | deferred(round-2) | C1 |
| REQ-POS-1011 | deferred(round-3) | C2 |
| REQ-POS-1012 | deferred(round-2) | C1 |
| REQ-POS-1013 | deferred(round-2) | C1 |
| REQ-POS-1014 | T43 | a-ac |
| REQ-POS-1100 | deferred(round-2) | C1 |
| REQ-POS-1101 | deferred(round-3) | C2 |
| REQ-POS-1102 | deferred(round-2) | C1 |
| REQ-POS-1103 | deferred(round-2) | C1 |
| REQ-POS-1104 | deferred(round-2) | C1 |
| REQ-POS-1105 | deferred(round-2) | C1 |
| REQ-POS-1106 | deferred(round-3) | C2 |
| REQ-POS-1107 | deferred(round-3) | C2 |
| REQ-POS-1108 | deferred(round-3) | C2 |
| REQ-POS-1109 | deferred(round-2) | C1 |
| REQ-POS-1110 | deferred(round-2) | C1 |
| REQ-POS-1111 | deferred(round-2) | C1 |
| REQ-POS-1112 | deferred(round-2) | C1 |
| REQ-POS-1113 | T34 | a-ac |
| REQ-POS-1114 | deferred(round-3) | C2 |
| REQ-POS-1115 | T64 | a-ac |
| REQ-POS-1116 | deferred(round-2) | C1 |
| REQ-POS-1117 | deferred(round-2) | C1 |
| REQ-POS-1118 | deferred(round-2) | C1 |
| REQ-POS-1119 | deferred(round-2) | C1 |
| REQ-POS-1200 | deferred(round-2) | C1 |
| REQ-POS-1201 | deferred(round-2) | C1 |
| REQ-POS-1202 | deferred(round-2) | C1 |
| REQ-POS-1203 | deferred(round-2) | C1 |
| REQ-POS-1204 | deferred(round-2) | C1 |
| REQ-POS-1205 | deferred(round-2) | C1 |
| REQ-POS-1206 | deferred(round-2) | C1 |
| REQ-POS-1207 | deferred(round-3) | C2 |
| REQ-POS-1208 | deferred(round-2) | C1 |
| REQ-POS-1209 | deferred(round-2) | C1 |
| REQ-POS-1210 | deferred(round-2) | C1 |
| REQ-POS-1211 | deferred(round-2) | C1 |
| REQ-POS-1212 | deferred(round-3) | C2 |
| REQ-POS-1213 | deferred(round-3) | C2 |
| REQ-POS-1214 | deferred(round-4) | C3 |
| REQ-POS-1215 | deferred(round-2) | C1 |
| REQ-POS-1300 | T51 | a-ac |
| REQ-POS-1301 | T75 | a-ac |
| REQ-POS-1302 | T30 | a-ac |
| REQ-POS-1303 | T64 | a-ac |
| REQ-POS-1304 | deferred(round-2) | C1 |
| REQ-POS-1305 | T18 | impl |
| REQ-POS-1306 | T64 | a-ac |
| REQ-POS-1307 | deferred(round-2) | C1 |
| REQ-POS-1308 | T90 | a-ac |
| REQ-POS-1309 | deferred(round-2) | C1 |
| REQ-POS-1310 | deferred(round-2) | C1 |
| REQ-POS-1311 | deferred(round-2) | C1 |
| REQ-POS-1400 | deferred(spec) | spec |
| REQ-POS-1401 | deferred(round-2) | C1 |
| REQ-POS-1402 | deferred(spec) | spec |
| REQ-POS-1403 | deferred(spec) | spec |
| REQ-POS-1404 | T110 | impl |
| REQ-POS-1405 | deferred(round-2) | C1 |
| REQ-POS-1406 | T53 | impl |
| REQ-POS-1407 | T21 | impl |
| REQ-RUN-100 | T23 | impl |
| REQ-RUN-101 | T23 | impl |
| REQ-RUN-102 | T37 | impl |
| REQ-RUN-103 | T23 | impl |
| REQ-RUN-104 | T21 | impl |
| REQ-RUN-105 | T23 | impl |
| REQ-RUN-106 | T21 | impl |
| REQ-RUN-107 | deferred(round-2) | C1 |
| REQ-RUN-108 | T33 | impl |
| REQ-RUN-109 | T38 | impl |
| REQ-RUN-110 | deferred(round-2) | C1 |
| REQ-RUN-111 | T21 | impl |
| REQ-RUN-112 | deferred(round-2) | C1 |
| REQ-RUN-113 | deferred(round-2) | C1 |
| REQ-RUN-114 | T41 | impl |
| REQ-RUN-115 | T21 | review |
| REQ-RUN-200 | T21 | impl |
| REQ-RUN-201 | T23 | impl |
| REQ-RUN-202 | T23 | impl |
| REQ-RUN-203 | T23 | impl |
| REQ-RUN-204 | T23 | impl |
| REQ-RUN-205 | T24 | impl |
| REQ-RUN-206 | deferred(round-2) | C1 |
| REQ-RUN-207 | T72 | impl |
| REQ-RUN-208 | T33 | impl |
| REQ-RUN-209 | T24 | impl |
| REQ-RUN-210 | T33 | impl |
| REQ-RUN-211 | T21 | impl |
| REQ-RUN-212 | T21 | impl |
| REQ-RUN-213 | T21 | impl |
| REQ-RUN-214 | T71 | impl |
| REQ-RUN-215 | T21 | impl |
| REQ-RUN-216 | T21 | impl |
| REQ-RUN-217 | deferred(round-2) | C1 |
| REQ-RUN-218 | T33 | impl |
| REQ-RUN-219 | T33 | impl |
| REQ-RUN-220 | T33 | impl |
| REQ-RUN-221 | T33 | impl |
| REQ-RUN-222 | T71 | impl |
| REQ-RUN-223 | T21 | impl |
| REQ-RUN-224 | T33 | impl |
| REQ-RUN-225 | T71 | impl |
| REQ-RUN-226 | T33 | impl |
| REQ-RUN-227 | T71 | impl |
| REQ-RUN-228 | deferred(round-2) | C1 |
| REQ-RUN-229 | T33 | later-slice |
| REQ-RUN-230 | T24 | impl |
| REQ-RUN-231 | deferred(round-2) | C1 |
| REQ-RUN-232 | deferred(round-3) | C2 |
| REQ-RUN-240 | T38 | impl |
| REQ-RUN-241 | T38 | impl |
| REQ-RUN-242 | T38 | impl |
| REQ-RUN-245 | T24 | impl |
| REQ-RUN-246 | T24 | impl |
| REQ-RUN-247 | deferred(round-2) | C1 |
| REQ-RUN-248 | deferred(round-2) | C1 |
| REQ-RUN-249 | T72 | impl |
| REQ-RUN-300 | T37 | impl |
| REQ-RUN-301 | T37 | impl |
| REQ-RUN-302 | T37 | impl |
| REQ-RUN-303 | T37 | impl |
| REQ-RUN-304 | T28 | impl |
| REQ-RUN-305 | T37 | impl |
| REQ-RUN-306 | T73 | impl |
| REQ-RUN-307 | T41 | impl |
| REQ-RUN-308 | T40 | impl |
| REQ-RUN-309 | T40 | impl |
| REQ-RUN-310 | T28 | impl |
| REQ-RUN-311 | T28 | impl |
| REQ-RUN-312 | T28 | impl |
| REQ-RUN-313 | T39 | impl |
| REQ-RUN-314 | T39 | impl |
| REQ-RUN-315 | T39 | impl |
| REQ-RUN-316 | deferred(round-2) | C1 |
| REQ-RUN-317 | T40 | impl |
| REQ-RUN-318 | T41 | impl |
| REQ-RUN-320 | T28 | impl |
| REQ-RUN-321 | T28 | impl |
| REQ-RUN-325 | deferred(round-2) | C1 |
| REQ-RUN-326 | deferred(round-2) | C1 |
| REQ-RUN-327 | deferred(round-2) | C1 |
| REQ-RUN-328 | T37 | impl |
| REQ-RUN-329 | deferred(round-2) | C1 |
| REQ-RUN-330 | T25 | impl |
| REQ-RUN-331 | T25 | impl |
| REQ-RUN-332 | T37 | impl |
| REQ-RUN-333 | T39 | impl |
| REQ-RUN-334 | T37 | impl |
| REQ-RUN-335 | T40 | impl |
| REQ-RUN-336 | T41 | impl |
| REQ-RUN-337 | deferred(round-3) | C2 |
| REQ-RUN-340 | T39 | impl |
| REQ-RUN-341 | T40 | impl |
| REQ-RUN-342 | T40 | impl |
| REQ-RUN-343 | T73 | impl |
| REQ-RUN-344 | T73 | impl |
| REQ-RUN-350 | deferred(round-2) | C1 |
| REQ-RUN-351 | deferred(round-2) | C1 |
| REQ-RUN-355 | T37 | impl |
| REQ-RUN-356 | T37 | impl |
| REQ-RUN-357 | deferred(round-2) | C1 |
| REQ-RUN-360 | T73 | impl |
| REQ-RUN-400 | T41 | impl |
| REQ-RUN-401 | T41 | impl |
| REQ-RUN-402 | T41 | impl |
| REQ-RUN-403 | T41 | impl |
| REQ-RUN-404 | T41 | impl |
| REQ-RUN-405 | deferred(round-2) | C1 |
| REQ-RUN-406 | T41 | impl |
| REQ-RUN-407 | deferred(round-2) | C1 |
| REQ-RUN-408 | deferred(round-2) | C1 |
| REQ-RUN-409 | deferred(round-2) | C1 |
| REQ-RUN-410 | deferred(round-2) | C1 |
| REQ-RUN-411 | deferred(round-2) | C1 |
| REQ-RUN-412 | deferred(round-2) | C1 |
| REQ-RUN-413 | deferred(round-2) | C1 |
| REQ-RUN-414 | deferred(round-2) | C1 |
| REQ-RUN-415 | T41 | impl |
| REQ-RUN-420 | deferred(round-2) | C1 |
| REQ-RUN-421 | deferred(round-2) | C1 |
| REQ-RUN-422 | deferred(round-2) | C1 |
| REQ-RUN-423 | deferred(round-2) | C1 |
| REQ-RUN-424 | deferred(round-2) | C1 |
| REQ-RUN-425 | deferred(round-2) | C1 |
| REQ-RUN-426 | deferred(round-2) | C1 |
| REQ-RUN-427 | deferred(round-2) | C1 |
| REQ-RUN-428 | deferred(round-3) | C2 |
| REQ-RUN-429 | deferred(round-2) | C1 |
| REQ-RUN-430 | deferred(round-2) | C1 |
| REQ-RUN-431 | deferred(round-2) | C1 |
| REQ-RUN-432 | deferred(round-2) | C1 |
| REQ-RUN-440 | T38 | impl |
| REQ-RUN-441 | T38 | impl |
| REQ-RUN-442 | T38 | impl |
| REQ-RUN-443 | deferred(round-2) | C1 |
| REQ-RUN-444 | deferred(round-2) | C1 |
| REQ-RUN-445 | deferred(round-2) | C1 |
| REQ-RUN-446 | T38 | property |
| REQ-RUN-447 | T38 | impl |
| REQ-RUN-448 | deferred(round-2) | C1 |
| REQ-RUN-449 | deferred(round-2) | C1 |
| REQ-RUN-450 | deferred(round-2) | C1 |
| REQ-RUN-451 | deferred(round-2) | C1 |
| REQ-RUN-452 | deferred(round-3) | C2 |
| REQ-RUN-460 | deferred(round-2) | C1 |
| REQ-RUN-461 | deferred(round-2) | C1 |
| REQ-RUN-462 | deferred(round-2) | C1 |
| REQ-RUN-463 | deferred(round-2) | C1 |
| REQ-RUN-464 | deferred(round-3) | C2 |
| REQ-RUN-465 | deferred(round-2) | C1 |
| REQ-RUN-466 | deferred(round-2) | C1 |
| REQ-RUN-467 | deferred(round-2) | C1 |
| REQ-RUN-468 | deferred(round-2) | C1 |
| REQ-RUN-480 | deferred(round-2) | C1 |
| REQ-RUN-481 | deferred(round-2) | C1 |
| REQ-RUN-482 | deferred(round-2) | C1 |
| REQ-RUN-483 | deferred(round-2) | C1 |
| REQ-RUN-484 | deferred(round-2) | C1 |
| REQ-RUN-485 | deferred(round-2) | C1 |
| REQ-RUN-486 | deferred(round-2) | C1 |
| REQ-RUN-487 | T71 | impl |
| REQ-RUN-490 | deferred(round-2) | C1 |
| REQ-RUN-500 | deferred(round-3) | C2 |
| REQ-RUN-501 | deferred(round-3) | C2 |
| REQ-RUN-502 | deferred(round-3) | C2 |
| REQ-RUN-503 | deferred(round-3) | C2 |
| REQ-RUN-504 | deferred(round-3) | C2 |
| REQ-RUN-505 | deferred(round-3) | C2 |
| REQ-RUN-506 | deferred(round-3) | C2 |
| REQ-RUN-507 | deferred(round-3) | C2 |
| REQ-RUN-508 | deferred(round-3) | C2 |
| REQ-RUN-509 | deferred(round-3) | C2 |
| REQ-RUN-510 | deferred(round-3) | C2 |
| REQ-RUN-511 | deferred(round-3) | C2 |
| REQ-RUN-512 | deferred(round-3) | C2 |
| REQ-RUN-513 | deferred(round-3) | C2 |
| REQ-RUN-514 | deferred(round-3) | C2 |
| REQ-RUN-515 | deferred(round-3) | C2 |
| REQ-RUN-516 | deferred(round-3) | C2 |
| REQ-RUN-517 | deferred(round-3) | C2 |
| REQ-RUN-518 | deferred(round-3) | C2 |
| REQ-RUN-519 | deferred(round-3) | C2 |
| REQ-RUN-520 | deferred(round-4) | C3 |
| REQ-RUN-521 | deferred(round-3) | C2 |
| REQ-RUN-600 | deferred(round-3) | C2 |
| REQ-RUN-601 | T42 | impl |
| REQ-RUN-602 | deferred(round-2) | C1 |
| REQ-RUN-603 | T42 | impl |
| REQ-RUN-604 | deferred(round-2) | C1 |
| REQ-RUN-605 | deferred(round-2) | C1 |
| REQ-RUN-606 | T42 | impl |
| REQ-RUN-607 | T39 | impl |
| REQ-RUN-608 | T39 | impl |
| REQ-RUN-609 | deferred(round-3) | C2 |
| REQ-RUN-610 | T42 | impl |
| REQ-RUN-611 | deferred(round-2) | C1 |
| REQ-RUN-612 | deferred(round-3) | C2 |
| REQ-RUN-613 | deferred(round-2) | C1 |
| REQ-RUN-614 | deferred(round-3) | C2 |
| REQ-RUN-615 | T42 | impl |
| REQ-RUN-616 | deferred(round-3) | C2 |
| REQ-RUN-617 | deferred(round-3) | C2 |
| REQ-RUN-618 | deferred(round-2) | C1 |
| REQ-RUN-619 | deferred(round-3) | C2 |
| REQ-RUN-620 | deferred(round-3) | C2 |
| REQ-RUN-621 | deferred(round-3) | C2 |
| REQ-RUN-622 | deferred(round-3) | C2 |
| REQ-RUN-623 | T58 | impl |
| REQ-RUN-624 | T42 | impl |
| REQ-RUN-625 | T57 | impl |
| REQ-RUN-626 | deferred(round-3) | C2 |
| REQ-RUN-627 | deferred(round-2) | C1 |
| REQ-RUN-628 | deferred(round-3) | C2 |
| REQ-RUN-629 | deferred(round-3) | C2 |
| REQ-RUN-630 | deferred(round-3) | C2 |
| REQ-RUN-631 | deferred(round-3) | C2 |
| REQ-RUN-632 | deferred(round-3) | C2 |
| REQ-RUN-633 | T42 | impl |
| REQ-RUN-634 | deferred(round-2) | C1 |
| REQ-RUN-635 | deferred(round-2) | C1 |
| REQ-RUN-636 | deferred(round-2) | C1 |
| REQ-RUN-637 | deferred(round-3) | C2 |
| REQ-RUN-638 | deferred(round-2) | C1 |
| REQ-SCOPE-100 | deferred(spec) | spec |
| REQ-SCOPE-101 | deferred(spec) | spec |
| REQ-SCOPE-102 | T4 | a-ac |
| REQ-SCOPE-103 | T4 | impl |
| REQ-SCOPE-104 | T4 | impl |
| REQ-SCOPE-105 | deferred(spec) | spec |
| REQ-SCOPE-106 | T1 | a-ac |
| REQ-SCOPE-107 | T4 | a-ac |
| REQ-SCOPE-108 | T50 | a-ac |
| REQ-SCOPE-109 | deferred(round-2) | C1 |
| REQ-SCOPE-110 | T77 | a-ac |
| REQ-SCOPE-111 | T46 | a-ac |
| REQ-SCOPE-112 | deferred(spec) | spec |
| REQ-SCOPE-113 | deferred(spec) | spec |
| REQ-SCOPE-200 | deferred(round-2) | C1 |
| REQ-SCOPE-201 | deferred(round-2) | C1 |
| REQ-SCOPE-202 | deferred(round-3) | C2 |
| REQ-SCOPE-203 | deferred(round-2) | C1 |
| REQ-SCOPE-204 | deferred(round-2) | C1 |
| REQ-SCOPE-205 | T81 | impl |
| REQ-SCOPE-206 | T53 | impl |
| REQ-SCOPE-207 | deferred(spec) | spec |
| REQ-SCOPE-208 | deferred(spec) | spec |
| REQ-SCOPE-209 | deferred(round-3) | C2 |
| REQ-SCOPE-300 | T121 | impl |
| REQ-SCOPE-301 | T26 | a-ac |
| REQ-SCOPE-302 | T8 | property |
| REQ-SCOPE-303 | T51 | a-ac |
| REQ-SCOPE-304 | T27 | a-ac |
| REQ-SCOPE-305 | T52 | impl |
| REQ-SCOPE-306 | T68 | a-ac |
| REQ-SCOPE-307 | T25 | a-ac |
| REQ-SCOPE-308 | T86 | impl |
| REQ-SCOPE-309 | T53 | a-ac |
| REQ-SCOPE-310 | T46 | a-ac |
| REQ-SCOPE-311 | T87 | a-ac |
| REQ-SCOPE-312 | T3 | a-ac |
| REQ-SCOPE-313 | T77 | impl |
| REQ-SCOPE-314 | deferred(round-2) | C1 |
| REQ-SCOPE-315 | deferred(spec) | spec |
| REQ-SCOPE-316 | deferred(spec) | spec |
| REQ-SCOPE-317 | deferred(spec) | spec |
| REQ-SCOPE-318 | deferred(round-2) | C1 |
| REQ-SCOPE-319 | T38 | a-ac |
| REQ-SCOPE-320 | T33 | a-ac |
| REQ-SCOPE-321 | T110 | a-ac |
| REQ-SCOPE-322 | T54 | a-ac |
| REQ-SCOPE-323 | T55 | a-ac |
| REQ-SEC-100 | T61 | impl |
| REQ-SEC-101 | T46 | impl |
| REQ-SEC-102 | T61 | impl |
| REQ-SEC-103 | T109 | impl |
| REQ-SEC-104 | T61 | impl |
| REQ-SEC-105 | T59 | impl |
| REQ-SEC-106 | T59 | impl |
| REQ-SEC-107 | T46 | impl |
| REQ-SEC-108 | T61 | impl |
| REQ-SEC-109 | T108 | impl |
| REQ-SEC-110 | T61 | impl |
| REQ-SEC-111 | deferred(round-2) | C1 |
| REQ-SEC-112 | T46 | impl |
| REQ-SEC-113 | T97 | impl |
| REQ-SEC-200 | T30 | impl |
| REQ-SEC-201 | T30 | impl |
| REQ-SEC-202 | T55 | impl |
| REQ-SEC-203 | T55 | property |
| REQ-SEC-204 | T55 | impl |
| REQ-SEC-205 | T74 | impl |
| REQ-SEC-206 | T29 | impl |
| REQ-SEC-207 | T29 | impl |
| REQ-SEC-208 | T30 | impl |
| REQ-SEC-209 | T31 | impl |
| REQ-SEC-210 | T55 | impl |
| REQ-SEC-211 | T30 | impl |
| REQ-SEC-212 | deferred(round-2) | C1 |
| REQ-SEC-213 | T29 | impl |
| REQ-SEC-214 | T29 | impl |
| REQ-SEC-215 | T49 | impl |
| REQ-SEC-216 | T49 | impl |
| REQ-SEC-217 | T57 | impl |
| REQ-SEC-218 | T57 | impl |
| REQ-SEC-219 | T57 | impl |
| REQ-SEC-220 | T58 | impl |
| REQ-SEC-221 | T63 | impl |
| REQ-SEC-222 | deferred(round-2) | C1 |
| REQ-SEC-223 | T30 | impl |
| REQ-SEC-224 | deferred(round-2) | C1 |
| REQ-SEC-225 | deferred(round-2) | C1 |
| REQ-SEC-226 | deferred(round-2) | C1 |
| REQ-SEC-227 | deferred(round-2) | C1 |
| REQ-SEC-228 | deferred(round-2) | C1 |
| REQ-SEC-229 | deferred(round-2) | C1 |
| REQ-SEC-230 | deferred(round-2) | C1 |
| REQ-SEC-231 | deferred(round-2) | C1 |
| REQ-SEC-232 | deferred(round-2) | C1 |
| REQ-SEC-233 | deferred(round-2) | C1 |
| REQ-SEC-234 | deferred(round-2) | C1 |
| REQ-SEC-235 | deferred(round-2) | C1 |
| REQ-SEC-236 | deferred(round-2) | C1 |
| REQ-SEC-237 | deferred(round-2) | C1 |
| REQ-SEC-238 | T56 | impl |
| REQ-SEC-239 | T55 | impl |
| REQ-SEC-240 | T49 | impl |
| REQ-SEC-241 | T70 | impl |
| REQ-SEC-300 | T82 | impl |
| REQ-SEC-301 | T22 | impl |
| REQ-SEC-302 | T80 | impl |
| REQ-SEC-303 | T80 | impl |
| REQ-SEC-304 | deferred(round-2) | C1 |
| REQ-SEC-305 | deferred(round-2) | C1 |
| REQ-SEC-306 | deferred(round-2) | C1 |
| REQ-SEC-307 | deferred(round-2) | C1 |
| REQ-SEC-308 | T15 | impl |
| REQ-SEC-309 | deferred(round-2) | C1 |
| REQ-SEC-310 | deferred(round-2) | C1 |
| REQ-SEC-311 | deferred(round-2) | C1 |
| REQ-SEC-312 | deferred(round-2) | C1 |
| REQ-SEC-313 | T80 | impl |
| REQ-SEC-314 | T80 | impl |
| REQ-SEC-315 | deferred(round-2) | C1 |
| REQ-SEC-316 | deferred(round-2) | C1 |
| REQ-SEC-317 | deferred(round-2) | C1 |
| REQ-SEC-318 | deferred(round-2) | C1 |
| REQ-SEC-319 | deferred(round-2) | C1 |
| REQ-SEC-320 | deferred(round-2) | C1 |
| REQ-SEC-321 | T81 | impl |
| REQ-SEC-322 | T80 | impl |
| REQ-SEC-323 | deferred(round-2) | C1 |
| REQ-SEC-324 | deferred(round-2) | C1 |
| REQ-SEC-325 | deferred(round-2) | C1 |
| REQ-SEC-326 | T80 | impl |
| REQ-SEC-327 | deferred(round-2) | C1 |
| REQ-SEC-328 | T53 | impl |
| REQ-SEC-329 | T22 | impl |
| REQ-SEC-330 | deferred(round-2) | C1 |
| REQ-SEC-331 | deferred(round-2) | C1 |
| REQ-SEC-332 | deferred(round-2) | C1 |
| REQ-SEC-333 | deferred(round-2) | C1 |
| REQ-SEC-334 | deferred(round-2) | C1 |
| REQ-SEC-335 | T26 | later-slice |
| REQ-SEC-336 | deferred(round-3) | C2 |
| REQ-SEC-337 | deferred(round-2) | C1 |
| REQ-SEC-338 | T82 | impl |
| REQ-SEC-339 | deferred(round-2) | C1 |
| REQ-SEC-340 | deferred(round-2) | C1 |
| REQ-SEC-341 | deferred(round-2) | C1 |
| REQ-SEC-342 | T80 | impl |
| REQ-SEC-343 | deferred(round-3) | C2 |
| REQ-SEC-400 | T60 | impl |
| REQ-SEC-401 | T60 | impl |
| REQ-SEC-402 | T60 | impl |
| REQ-SEC-403 | T60 | impl |
| REQ-SEC-404 | T60 | impl |
| REQ-SEC-405 | T60 | impl |
| REQ-SEC-406 | T60 | impl |
| REQ-SEC-407 | T60 | impl |
| REQ-SEC-408 | T61 | impl |
| REQ-SEC-409 | T61 | impl |
| REQ-SEC-410 | deferred(round-2) | C1 |
| REQ-SEC-411 | T47 | impl |
| REQ-SEC-412 | T60 | impl |
| REQ-SEC-413 | T59 | impl |
| REQ-SEC-414 | deferred(round-2) | C1 |
| REQ-SEC-415 | T47 | impl |
| REQ-SEC-416 | T47 | impl |
| REQ-SEC-417 | T47 | impl |
| REQ-SEC-418 | T59 | impl |
| REQ-SEC-419 | T109 | impl |
| REQ-SEC-420 | T59 | impl |
| REQ-SEC-421 | T59 | impl |
| REQ-SEC-422 | deferred(round-2) | C1 |
| REQ-SEC-423 | T59 | impl |
| REQ-SEC-424 | T59 | impl |
| REQ-SEC-425 | deferred(round-2) | C1 |
| REQ-SEC-426 | deferred(round-2) | C1 |
| REQ-SEC-427 | deferred(round-2) | C1 |
| REQ-SEC-428 | T60 | impl |
| REQ-SEC-429 | T32 | impl |
| REQ-SEC-430 | T50 | impl |
| REQ-SEC-431 | T50 | impl |
| REQ-SEC-432 | T32 | impl |
| REQ-SEC-433 | T32 | impl |
| REQ-SEC-434 | T32 | impl |
| REQ-SEC-435 | T50 | impl |
| REQ-SEC-436 | deferred(round-2) | C1 |
| REQ-SEC-437 | T32 | impl |
| REQ-SEC-438 | T49 | impl |
| REQ-SEC-439 | deferred(round-2) | C1 |
| REQ-SEC-440 | T60 | impl |
| REQ-SEC-441 | T47 | impl |
| REQ-SEC-442 | T47 | impl |
| REQ-SEC-443 | T47 | impl |
| REQ-SEC-444 | deferred(round-2) | C1 |
| REQ-SEC-445 | T97 | impl |
| REQ-SEC-446 | T97 | impl |
| REQ-SEC-447 | T60 | impl |
| REQ-SEC-500 | T46 | impl |
| REQ-SEC-501 | T46 | impl |
| REQ-SEC-502 | deferred(round-2) | C1 |
| REQ-SEC-503 | deferred(round-2) | C1 |
| REQ-SEC-504 | deferred(round-2) | C1 |
| REQ-SEC-505 | deferred(round-2) | C1 |
| REQ-SEC-506 | deferred(round-2) | C1 |
| REQ-SEC-507 | deferred(round-2) | C1 |
| REQ-SEC-508 | deferred(round-2) | C1 |
| REQ-SEC-509 | deferred(round-2) | C1 |
| REQ-SEC-510 | deferred(round-2) | C1 |
| REQ-SEC-511 | deferred(round-2) | C1 |
| REQ-SEC-512 | deferred(round-2) | C1 |
| REQ-SEC-513 | deferred(round-2) | C1 |
| REQ-SEC-514 | deferred(round-2) | C1 |
| REQ-SEC-515 | deferred(round-2) | C1 |
| REQ-SEC-516 | T48 | impl |
| REQ-SEC-517 | T48 | impl |
| REQ-SEC-518 | T48 | impl |
| REQ-SEC-519 | deferred(round-2) | C1 |
| REQ-SEC-520 | deferred(round-2) | C1 |
| REQ-SEC-521 | T59 | impl |
| REQ-SEC-522 | deferred(round-2) | C1 |
| REQ-SEC-523 | deferred(round-2) | C1 |
| REQ-SEC-524 | deferred(round-2) | C1 |
| REQ-SEC-525 | deferred(round-2) | C1 |
| REQ-SEC-526 | deferred(round-2) | C1 |
| REQ-SEC-527 | deferred(round-2) | C1 |
| REQ-SEC-528 | deferred(round-2) | C1 |
| REQ-SEC-529 | deferred(round-2) | C1 |
| REQ-SEC-530 | deferred(round-2) | C1 |
| REQ-SEC-531 | deferred(round-3) | C2 |
| REQ-SEC-532 | deferred(round-2) | C1 |
| REQ-SEC-533 | deferred(round-2) | C1 |
| REQ-SEC-600 | T56 | impl |
| REQ-SEC-601 | T30 | impl |
| REQ-SEC-602 | T62 | impl |
| REQ-SEC-603 | T62 | impl |
| REQ-SEC-604 | T56 | impl |
| REQ-SEC-605 | T56 | impl |
| REQ-SEC-606 | deferred(round-2) | C1 |
| REQ-SEC-607 | T56 | impl |
| REQ-SEC-608 | T74 | impl |
| REQ-SEC-609 | T62 | impl |
| REQ-SEC-610 | T57 | impl |
| REQ-SEC-611 | T57 | impl |
| REQ-SEC-612 | T57 | impl |
| REQ-SEC-613 | T58 | impl |
| REQ-SEC-614 | T62 | impl |
| REQ-SEC-615 | T31 | impl |
| REQ-SEC-616 | deferred(round-2) | C1 |
| REQ-SEC-617 | deferred(round-2) | C1 |
| REQ-SEC-618 | T58 | impl |
| REQ-SEC-619 | deferred(round-2) | C1 |
| REQ-SEC-620 | T55 | impl |
| REQ-SEC-621 | T63 | impl |
| REQ-SEC-622 | T63 | impl |
| REQ-SEC-623 | T56 | impl |
| REQ-SEC-624 | T62 | impl |
| REQ-SEC-625 | T62 | impl |
| REQ-SEC-626 | T62 | later-slice |
| REQ-SEC-627 | T62 | impl |
| REQ-SEC-628 | deferred(round-2) | C1 |
| REQ-SEC-629 | deferred(round-2) | C1 |
| REQ-SEC-630 | deferred(round-2) | C1 |
| REQ-SEC-631 | deferred(round-2) | C1 |
| REQ-SEC-632 | T70 | impl |
| REQ-SEC-633 | deferred(round-2) | C1 |
| REQ-SEC-634 | T63 | impl |
| REQ-SEC-635 | T63 | impl |
| REQ-SEC-636 | deferred(round-2) | C1 |
| REQ-SEC-637 | deferred(round-2) | C1 |
| REQ-SEC-638 | deferred(round-2) | C1 |
| REQ-SEC-639 | deferred(round-2) | C1 |
| REQ-SEC-640 | deferred(round-2) | C1 |
| REQ-SEC-641 | deferred(round-2) | C1 |
| REQ-SEC-642 | deferred(round-2) | C1 |
| REQ-SEC-643 | deferred(round-2) | C1 |
| REQ-SEC-644 | T74 | review |
| REQ-SEC-700 | T74 | review |
| REQ-SEC-701 | T74 | review |
| REQ-SEC-702 | T70 | impl |
| REQ-SEC-703 | T70 | impl |
| REQ-SEC-704 | T70 | impl |
| REQ-SEC-705 | T70 | impl |
| REQ-SEC-706 | deferred(round-3) | C2 |
| REQ-SEC-707 | T70 | later-slice |
| REQ-SEC-708 | T32 | impl |
| REQ-SEC-709 | T74 | impl |
| REQ-SEC-710 | T55 | impl |
| REQ-SEC-711 | T70 | impl |
| REQ-SEC-712 | T70 | impl |
| REQ-SEC-713 | T70 | impl |
| REQ-SEC-714 | T58 | impl |
| REQ-SEC-715 | deferred(round-3) | C2 |
| REQ-SEC-716 | T43 | impl |
| REQ-SEC-717 | T39 | impl |
| REQ-SEC-718 | T70 | impl |
| REQ-SEC-719 | deferred(round-3) | C2 |
| REQ-SEC-720 | deferred(round-3) | C2 |
| REQ-SEC-721 | deferred(round-3) | C2 |
| REQ-SEC-722 | deferred(round-3) | C2 |
| REQ-SEC-723 | deferred(round-3) | C2 |
| REQ-SEC-724 | deferred(round-2) | C1 |
| REQ-SEC-725 | deferred(round-2) | C1 |
| REQ-SEC-726 | deferred(round-3) | C2 |
| REQ-SEC-727 | deferred(round-3) | C2 |
| REQ-SEC-728 | deferred(round-3) | C2 |
| REQ-SEC-729 | deferred(round-2) | C1 |
| REQ-SEC-730 | deferred(round-3) | C2 |
| REQ-SEC-731 | deferred(round-3) | C2 |
| REQ-SEC-732 | deferred(round-2) | C1 |
| REQ-SEC-733 | T74 | review |
| REQ-SEC-734 | T74 | review |
| REQ-SEC-900 | T108 | impl |
| REQ-SEC-901 | T108 | impl |
| REQ-SEC-902 | T109 | impl |

## Spec amendments applied
Amendment 1 took the spec from SHA256 `778aeb29d5bc3da29f19dc82ef2b729029a5a2edb463cf0d8b2b2490062ee972` to `0ed63488945c6c983ba83f90080bf4123497ba0ce2c38000fc2249c0dabbcc98`, and `package-graph.csv` from `3af339234c371a57baf2c8fed6082bbaaccfa72234240f58355317864383fdab` to `2213cb9f56df4170fc2b850e1be52f28f3a3f4dc0c237b4d58801cae62cf474b`.
- **The record.** [`a1-amendment-record.md`](../2_canonical_spec_artifacts/a1-amendment-record.md) (SHA256 `fb7e767145b58bd316b1e928eb19fa2e58fc4b9495e14545e7a77c2a055cce5c`) holds 114 entries (100 written on 2026-11-11 and 14 by the 2026-11-12 erratum), each with its old and new text, so the before and after are the pointer below. The erratum's result digests are in the record.
- **Entries in every item.** E001 and E002 (the spec's Status and Delta lines) carry every item.
- **The approvals** are verbatim in [`a1-operator-answers.md`](../2_canonical_spec_artifacts/a1-operator-answers.md) (SHA256 `0ef7cec2a0067623fbabea1e30bc4a8022823fac1ae227ee789c47bc66e2c6a0`).
- **The ADR cell** names the ticket whose ADR records the decision, or none.

- 2026-11-11 · A-01: spec Appendix D.2 (the closed value domains item) and the new adopted file `reserved-values-amendment-1.csv` (`outcome.not-scorable-reason@1`) · E022, N01 (and E001, E002) · approver: operator (OQ-07 #2, and the Amendment 1 names confirmation for the domain id, verbatim in a1-operator-answers.md) · ADR: none for the amendment (registry data); T86's ADR records the confirmed domain id
- 2026-11-11 · A-02: REQ-PLAT-302 (§13.4), its part-table and Appendix A rows · R01b, R01a (and E001, E002) · approver: operator (OQ-15 #1, verbatim in a1-operator-answers.md) · ADR: none (a scope statement; T24 notes it)
- 2026-11-11 · A-03: REQ-DX-513 and REQ-SEC-308 (§13.2), their part-table and Appendix A rows · R02b, R02a, R03b, R03a (and E001, E002) · approver: operator (OQ-15 #2, verbatim in a1-operator-answers.md) · ADR: none
- 2026-11-11 · A-04: REQ-DX-610 (§13.6), its part-table and Appendix A rows · R04b, R04a (and E001, E002) · approver: operator (OQ-15 #3, verbatim in a1-operator-answers.md) · ADR: none
- 2026-11-11 · A-05: REQ-PLAT-601 (§13.3) and REQ-ARCH-1502 (§3.11) rows; §0.3 SR-03; §3.5 counts; §3.6 heading and Release item · E003, E009, E010, E011, E012, E013, E014, R05b, R05a, R06b, R06a (and E001, E002) · approver: operator (OQ-17 and its consequence answer, verbatim in a1-operator-answers.md) · ADR: T16
- 2026-11-11 · A-06: §3.4.1 (the LV-04 OBS-S3-003 item) and §3.8 (GATE-LIVE-0's share) · E007, E015 (and E001, E002) · approver: operator (OQ-01, verbatim in a1-operator-answers.md) · ADR: none (a budget allocation; the answer is the record)
- 2026-11-11 · A-07: §0.3 SR-03; the new §3.4.2 adopting `leg-amendments-r1.csv`; §3.5 counts; the 16 rows re-placed as HOST (REQ-DX-141, REQ-KRN-108, REQ-KRN-111, REQ-KRN-206, REQ-DX-301, REQ-DX-311, REQ-ARCH-815, REQ-PLAT-502, REQ-SEC-623, REQ-PLAT-532, REQ-KRN-123, REQ-POS-300, REQ-KRN-219, REQ-POS-1303, REQ-SEC-716, REQ-POS-1306) · E003, E008, E009, E010, E011, R10b, R10a, R11b, R11a, R12b, R12a, R13b, R13a, R14b, R14a, R15b, R15a, R17b, R17a, R18b, R18a, R19b, R19a, R20b, R20a, R21b, R21a, R22b, R22a, R23b, R23a, R24b, R24a, R25b, R25a, R30b, R30a, D02 (and E001, E002) · approver: operator (OQ-02, verbatim in a1-operator-answers.md) · ADR: none (each injection seam is a shared decision already owned)
- 2026-11-11 · A-08: REQ-POS-408 (§9.6), its part-table and Appendix A rows · R31b, R31a (and E001, E002) · approver: operator (OQ-03 item 3, verbatim in a1-operator-answers.md) · ADR: none (the A-AC is aligned to its design row; T64 notes it)
- 2026-11-11 · A-09: REQ-KRN-509 (§9.1), its part-table and Appendix A rows · R32b, R32a (and E001, E002) · approver: operator (OQ-03 item 4, verbatim in a1-operator-answers.md) · ADR: T67
- 2026-11-11 · A-10: REQ-SCOPE-311 (§13.7), its part-table and Appendix A rows · R33b, R33a (and E001, E002) · approver: operator (OQ-03 item 5, verbatim in a1-operator-answers.md) · ADR: none (a slice boundary; T87 notes it)
- 2026-11-11 · A-11: REQ-POS-1306 (§9.6), amended in place, no new id · R30b, R30a (and E001, E002) · approver: operator (OQ-04, verbatim in a1-operator-answers.md) · ADR: T64
- 2026-11-11 · A-12: §2.2, §2.4, §3.2, §13.4 and §13.6 prose; REQ-PLAT-323 (§13.4) rows; `package-graph.csv` (the `sdk` row and the new `deployment` row); the new file `a1-census-supplement.csv` · E004, E005, E006, E020, E021, R34b, R34a, P01, P02, N02 (and E001, E002) · approver: operator (OQ-05, and the Amendment 1 names confirmation for `deployment`, verbatim in a1-operator-answers.md) · ADR: T85
- 2026-11-11 · A-13: §8.3, the Tiers paragraph (the C0 writer of the `trust.admission.*` facts) · E018 (and E001, E002) · approver: operator (OQ-08, verbatim in a1-operator-answers.md) · ADR: T80
- 2026-11-11 · A-14: §8.1, Policy and UX (`heniochos/preset/readonly-commands@1`) · E017 (and E001, E002) · approver: operator (OQ-11, verbatim in a1-operator-answers.md) · ADR: none (adopted as written; T56 records its use)
- 2026-11-11 · A-15: §7.2, the Tiers paragraph (`registry-readonly` and `code-host-readonly`) · E016, D01 (and E001, E002) · approver: operator (OQ-13, verbatim in a1-operator-answers.md) · ADR: none (preset data and a typed refusal; T47 notes it)
- 2026-11-11 · A-16: §9.3, the Tiers paragraph; REQ-KRN-433, REQ-KRN-441 and REQ-POS-616 (§9.3) and REQ-SEC-302 (§9.2) rows · E019, R35b, R35a, R36b, R36a, R37b, R37a, R38b, R38a (and E001, E002) · approver: operator (OQ-14, verbatim in a1-operator-answers.md) · ADR: none (a slice boundary and a typed refusal)
- 2026-11-11 · A-17: REQ-ARCH-220 (§5.1), its part-table and Appendix A rows · R39b, R39a (and E001, E002) · approver: operator (OQ-19 #1, verbatim in a1-operator-answers.md) · ADR: none (a scope statement; T42 notes it)
- 2026-11-11 · A-18: REQ-OBS-302 (§5.3), REQ-KRN-333 and REQ-KRN-305 (§6.1) and REQ-RUN-210 (§5.1) rows · R40b, R40a, R41b, R41a, R42b, R42a, R43b, R43a (and E001, E002) · approver: operator (OQ-20, verbatim in a1-operator-answers.md) · ADR: none (a slice boundary)
- 2026-11-11 · A-19: REQ-DX-332 (§12.1) rows and §3.4.2 (E008) · E008, R44b, R44a (and E001, E002) · approver: operator (the Amendment 1 confirmation on REQ-DX-332's hosted-writes clause, verbatim in a1-operator-answers.md) · ADR: none (a slice boundary)
- 2026-11-11 · D01 (A-15; the review addendum, qualification (a)): §7.2 as E016 wrote it, "read-only GETs" → "read-only GET and HEAD requests", agreeing with REQ-SEC-443 and INJ-05i · D01 · approver: operator (OQ-13, verbatim in a1-operator-answers.md); requested by the Amendment 1 review · ADR: none
- 2026-11-11 · D02 (A-07; the review addendum, qualification (e)): §3.4.2 as E008 wrote it, now naming the 9 rows decided at round-1 exit with their decision codes · D02 · approver: operator (OQ-02, verbatim in a1-operator-answers.md); requested by the Amendment 1 review · ADR: none
- 2026-11-12 · the Amendment 1 erratum (contract reviews): `leg-amendments-r1.csv` (INJ-01l and HOST-05f re-targeted to the C0 plan path, INJ-05e withdrawn as code (d), HOST-01v and HOST-09f re-targeted to their design rows' outcomes); §3.4.2's exit-decided list (REQ-KRN-213 and REQ-SEC-435's OQ-10 cell added: ten rows plus the OQ-10 cell); Appendix A's pointer (Appendix A the authoritative index); the delta paragraph · X01, X02, X03, X04, X05, X06, X07, X10 (and E001, E002) · approver: operator (OQ-02 and OQ-10, with OQ-17 for X07, verbatim in a1-operator-answers.md); each correction stays inside those approvals and SR-11, as the record's erratum section states; requested by the contract reviews · ADR: none
- 2026-11-12 · A-20: REQ-KRN-112 (§9.6) and REQ-POS-1115 (§9.2), their part-table and Appendix A rows (the at-each-spawn clauses become later slices at C1, arriving with children) · X08b, X08a, X09b, X09a, X10 (and E001, E002) · approver: operator (the Amendment 1 erratum answer on the at-each-spawn clauses, verbatim in a1-operator-answers.md) · ADR: none (a slice boundary)
- 2026-11-12 · A-21: REQ-KRN-228 (§4.2), its part-table and Appendix A rows (the credential exception under REQ-SEC-401 stated) · X11b, X11a, X10 (and E001, E002) · approver: operator (the Amendment 1 erratum answer on REQ-KRN-228, verbatim in a1-operator-answers.md) · ADR: none (a clarifying clause; T22 and T27 carry it)
- 2026-11-21 · Amendment 2: the spec from SHA256 `134431b262833d70ee108ea6a8931792b4c15e53ccd96f0d32c1a9aab8228bfa` to `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`, with one new artefact, [`a2-c0-paths.txt`](../2_canonical_spec_artifacts/a2-c0-paths.txt) (SHA256 `232996499449e94d9c562ac5157642e43c167c600c8931317c79fbc45daffc90`); `package-graph.csv` unchanged. The record is [`a2-amendment-record.md`](../2_canonical_spec_artifacts/a2-amendment-record.md) (23 entries, each with its old and new text), and the approvals are verbatim in [`a2-operator-answers.md`](../2_canonical_spec_artifacts/a2-operator-answers.md). E01 and E02 (the spec's Status and delta) carry both items.
- 2026-11-21 · Amendment 2, A2-01: REQ-KRN-134, REQ-KRN-135 and REQ-KRN-136 (§5.3), new on K1's block (KRN 100–199), with their Appendix A rows; §0.2's Folded ids paragraph, counts heading, KRN and Total count rows and K1's reserved-ids row; §3.1's C0 and Total rows and its count paragraph; §3.5's lead sentence and COMPOSED row; §5.3's count line; Appendix A's lead and authoritative-index paragraphs; the new `a2-c0-paths.txt` · E03 to E18, N01, N02, N03 (and E01, E02) · approver: operator (answer 3 of 2026-11-20, "Insert one ticket (Recommended)", verbatim in a2-operator-answers.md) · ADR: T77a
- 2026-11-21 · Amendment 2, A2-02: REQ-ARCH-109 (§4.1), its part-table and Appendix A rows: the banned and must-be-qualified forms bind the spec's normative text and every surface the glossary lint checks, with the exclusions its target-set ADRs record; on the root README, the public documentation pages and the repository description, "agent" or "AI agent" may be used, qualified on first use, whether or not the lint checks them; package READMEs and API identifiers keep the ban, and no other form's rule changes · R01b, R01a (and E01, E02) · approver: operator (answer 1 of 2026-11-20, "Allow in public prose (Recommended)", verbatim in a2-operator-answers.md) · ADR: none (a scope clarification; build ADR-039 stands; the DOC.3 and DOC.4 notes are separate)

## Decomposition decisions

### tail=full (verbatim from hand-off §1)

> tail=full (O6 hand-off, meta-plan §11). All three REC rows read live state, because round 1 has no production surface: it installs from packed tarballs and publishes nothing (REQ-ARCH-1210). The live state is therefore the CI read of every open chain PR plus the GATE-LIVE-1 evidence report. **REC.1** reads both, so that held, platform-held and release-gate rows enter the backlog with their homes. **REC.2** reads both, so that it reconciles landed tickets against the spec's per-requirement exit statuses (pass, hold, not-live, platform-held, release-gate; REQ-ARCH-1502). **REC.3** reads both and seeds the next `mode=extend` round, round 2a.

### The split and the fallback (hand-off §5.4; Q-56, Q-65)

- **The count.** The plan has **121 implementation tickets**. Markers, SETUP and the tail are excluded, and the 111 A-AC rows co-locate with their twins and add none. That is more than "about 85", so **the fallback fires**: round 1 splits into 1a and 1b (OBS-X4-002 closes on this count).
  - **1a** is the pre-G0 closure (99 tickets, T1–T99) plus the 8 GATE-LIVE-0 leg tickets (T100–T107), then the GATE-G1 marker: 107 tickets.
  - **1b** is 14 skeleton tickets after GATE-G1 (T108–T121; `Kind: skeleton`, no run line), whose bodies a later `mode=extend` round writes.
- **What the split achieves.** 1a alone is still above "about 85". Q-65 kept 1a defined as the GATE-LIVE-0 closure, which is larger than its 596/597-row proxy (§3.2). The split's effect is that only 14 tickets wait for 1a's results. A smaller bound would need REQ-ARCH-1304's class rule and a full-text row review, and none is proposed.
- **Sizing rule.** Each ticket is as large as the `subagent` ceiling allows: about 1,200 changed lines, with the working set under half a context, in X4's bands. Tickets merge where a shared decision would otherwise be severed, and split only above about 1,300 lines after routed rows land. No ticket overflows: the maximum budget is 1,290 lines, and 23 tickets sit at about 1,200 or more. T118 and T121 are recorded as 1b split candidates for the extend round.
- **Split rationale per plane** (the plan's):
  - **Platform.** The workspace (T1) and the sweeps (T4) come first, and dependency, provenance and licence admission (T14–T16) land before the first satellite. The deployment seam (T85) sits in Amendment 1's kernel-free `deployment` row (OQ-05). Trains, release evidence and docs (T111–T114) are 1b, and docs stay two tickets.
  - **Foundation.** `contracts` is cut by seam family across T2, T3, T5 and T9–T13. Then come the testkit scaffold (T7), the graph gate (T8), the testkit modules (T17–T20), compose (T22, T26, T27), live-job control (T98) and NFT (T99).
  - **Run.** The map's 16 candidates become 18. RUN-3 splits into T24 and T25, and RUN-12 into T39 and T40.
  - **Model and compute.** The 11 candidates become 12, with MC-4's workspace manifest split out as T48. The Linux-helper platform rows go three to T108 and one (REQ-PLAT-224) to T109.
  - **Authority.** The 16 candidates are kept; the AUTH-X1 and AUTH-X2 pointers resolve to T24 and T113.
  - **Harness.** The 21 candidates become 22: HAR-7's named split gives T67.
  - **Measurement and surfaces.** MS-4 is re-homed row by row. MS-8 splits into T93 (lands first) and T94. MS-2 merges with F-3 into T8, and MS-9 merges into T118.
  - **Legs.** There are 13 leg tickets plus T121, the GATE-LIVE-1 exit ticket. LEG-0 (T100) is the shared harness, and LV-12 and LV-14 share T120.
- **Merges and splits against the maps** (the plan's table, by row id):

| change | rows | reason |
|---|---|---|
| F-3 + MS-2 → T8 (GRAPH) | ARCH-112, -916, -913, -114, -900, PLAT-410 with MS-2's 12 and SCOPE-302 | one checker in three maps |
| F-3's PLAT-411 → T6 (MS-3) | REQ-PLAT-411 | its release gates sit with the census and API reports |
| MS-1's DX-158 and MS-3's DX-122 → T3 (F-1) | REQ-DX-158, -122 (with SCOPE-312, DX-122's A-AC twin) | one owner of canonicalize and the single TypeBox source |
| MS-9 → T118 (LEG-9) | REQ-DX-180, -500 | the same hand-rolled loop on tarballs |
| RUN-3 → T24 + T25; RUN-12 → T39 + T40 | the plan's split and seam-move lists | overflow after routed rows; the maps' named seams |
| HAR-21's A-AC rows re-homed | POS-100, -101 → T16; POS-325 → T6; POS-219 → T26 | re-home recommended; SR-11 co-location |
| AUTH-7 at ceiling | ARCH-815 → T62 (AUTH-9) | AUTH-7 is at 1,250 lines |
| F-4 → T9 + T10; F-6 → T12 + T13 | ARCH-212, DX-157 → T10; ARCH-215, -216 → T13 | types re-homed into contracts ahead of their consumers |
| GRAPH → T7 (TK0) + T8 | ARCH-913, -114, -900 → T7 | testkit scaffold, contracts S0 and language policy versus the graph rules |
| MC-4 → T46 + T48; HAR-7 → T66 + T67; MS-8 → T93 + T94 | SEC-516 to -518; KRN-508 to -511; DX-303, -305, -307, POS-508 | the maps' named seams |
| row moves | DX-147 → T51; SCOPE-307 → T25; PLAT-409 → T118; RUN-230 → T24 | review revisions 8 and 10 |
| ledger invariant checker and byte scan → T72 | no requirement row moves | bounds T100 |
| GATE-LIVE-1 exit ticket added | REQ-SCOPE-300 | someone runs the G1 halves on the final build and writes `RoundOneExit` |

- **Label resolution.** Every cross-plane label resolves to one concrete ticket, with the twin it follows. Receiving tickets were re-sized.
- **Map defects reported, not silently fixed.**
  - The REQ-SCOPE-307 twin defect was withdrawn: REQ-RUN-330 is its twin, in T25.
  - Conflicting placement proposals (POS-502, POS-623, POS-811) were resolved by the assigning map's label.
  - Hand-off §5.7 groups REQ-PLAT-615 with the release-group rows against its Appendix A hook. It is classified settled, and it stays in T14 with its G0 hook.

### Functions in `contracts` and spec §2.4 invariant 1

Invariant 1 ([§2.4](../2_canonical_spec.md#s2-4)) reads "`contracts` holds only inert types, schemas and the contract registry". The normative `package-graph.csv` contracts row allows "pure contract functions (canonicalize, digest, idempotency key, type guards); no I/O". The plan places two function sets in `contracts`, and both rest on that row's "pure contract functions":
- T3's keyed-fingerprint matching over the credential-pattern data, beside its canonicalize and digest;
- T34's canonical accounting semantics.

Both are pure, I/O-free and of the row's listed kinds. No decision logic enters `contracts`. OQ-05 answered with a new package row (A-12), and OQ-06 with private build tooling, so no reading of the invariant's wording is pending.

### A-AC co-location record (SR-11; hand-off §5.6)

- **The 111 A-AC rows** are acceptance criteria of their part, with no ticket of their own. Each of the 108 with a C0 twin is indexed to its twin's ticket.
- **The three with no C0 twin:**
  - REQ-POS-101 is placed with the §13.3 licence rows in T16;
  - REQ-POS-1308, a negative CI rule, stays in T90;
  - REQ-SCOPE-107, the build secret scan's only requirement, is in T4.
- **REQ-SCOPE-307** sits with its twin REQ-RUN-330 in T25. Its key-derivation clause is a design-governs record against REQ-RUN-320 and REQ-RUN-321 (below).

### SR-11 records

A design-governs record is a superseded A-AC clause, kept with both ids. The design row governs it (superseded clause → design row):
- **Kernel and harness rows:**
  - POS-506 → KRN-518 (triggers "from the model profile");
  - POS-512 → KRN-202 ("replace built-ins by name", if the ticket confirms a conflict);
  - POS-1003 → OBS-315/-303 (vocabularies only). Its "recorded operator override" clause is not superseded; REQ-KRN-114 (T64) states it;
  - POS-602 → KRN-415 (the error-class names);
  - POS-201 → KRN-104 (`blocked`/`aborted`);
  - POS-702 → KRN-116 ("a step ends");
  - POS-401 → KRN-120 (forced tools-disabled final step);
  - POS-301 → KRN-423 (added/removed deltas);
  - POS-205 → KRN-501/-502 ("outside the cacheable prefix");
  - POS-103 → KRN-523 ("model named in the profile");
  - POS-407 → KRN-522 (provider-native compaction "is a selectable strategy"; KRN-522 places it at C1; T75 AC4).
- **Run and measurement rows:**
  - SCOPE-307 → RUN-320/-321 (a key from the call id);
  - SCOPE-320 → RUN-210 (the design is stricter);
  - POS-800 → RUN-114/-200 ("stable name");
  - POS-808 → RUN-300 (per-tool journal opt-out);
  - POS-505 → RUN-315 (default resume refusing to cross unresolved effects, against the `surface` default; R3:631; T37 AC5a);
  - POS-817 → RUN-404 ("unless an explicit migration is declared", at C0);
  - POS-821 → RUN-343/-314 (re-run with the same key);
  - POS-207 → RUN-309 (`not-started`);
  - POS-1113 → OBS-304 (the purposes "review" and "curation").
- **Safety and architecture rows:**
  - POS-1302 → SEC-211 ("unless an explicit grant allows them");
  - POS-604 → SEC-501;
  - POS-323 → SEC-112/ARCH-1500 (per-call grant outside the sandbox);
  - POS-211 → SEC-409 ("off unless configured");
  - POS-1303 → SEC-210 (allow-by-default as recorded configuration);
  - POS-503 → SEC-500 ("no teardown at run end");
  - POS-408's `allow` network mode → ARCH-1500.

**Stricter, safety-bearing candidates went to the operator** (OQ-03, OQ-04), and the answers settle them:
- REQ-POS-518 and REQ-POS-209 are met as extra ACs in their twins' tickets (T49 and T64; mechanism T61);
- REQ-POS-408 is aligned to REQ-SEC-104 (A-08);
- REQ-SCOPE-309 holds through REQ-KRN-509's refusal (A-09);
- REQ-SCOPE-311's preflight and floor clause is a later slice (A-10);
- REQ-POS-1306 states a minimal C0 structural mode (OQ-04; A-11).

### The recall residual, resolved by Amendment 1 §3.4.2

- **What the plan found.** It parsed MAP-LEGS §6 into 150 (leg, row) pairs: 108 U and 42 B. 16 GATE-LIVE-0 spine rows were affected. OQ-02 was answered "Mixed".
- **How §3.4.2 resolves it** (spec [§3.4.2](../2_canonical_spec.md#s3-4-2), line 946; Amendment 1, A-07, A-19 and D02). It adopts [`leg-amendments-r1.csv`](../2_canonical_spec_artifacts/leg-amendments-r1.csv):
  - 107 conditions inside runs each leg already counts, adding 0 model runs and no cell (106 after the 2026-11-12 erratum withdrew INJ-05e);
  - 16 rows that a host condition alone observes, re-placed as HOST and bound by SR-03;
  - REQ-DX-332's undefined clause as a later slice (A-19), so GATE-LIVE-0 claims all 118 spine rows.
- **The 10 rows still undefined** after the 2026-11-12 erratum stay unscorable on their legs, never passed. With REQ-SEC-435's LV-04 MAC cell (OQ-10, code (d): no C0 consumer; T50, T115), they are decided at round-1 exit by a per-leg REQ-SCOPE-316 waiver or a hold (REQ-ARCH-1502 (5)):
  - (c), not definable without added runs: REQ-ARCH-802, REQ-ARCH-908 and REQ-SEC-714;
  - (d), not definable at C0: REQ-POS-102, REQ-POS-412, REQ-SEC-218, REQ-ARCH-215, REQ-KRN-553, REQ-ARCH-810 and REQ-KRN-213 (its load branch; INJ-05e withdrawn, erratum E1).
- **Recorded elsewhere.** The reasoning clauses of KRN-305, OBS-302, RUN-210 and KRN-333 are later slices (A-18). POS-522's container clause stays C1 and unobserved (§3.4.1). Each leg ticket lists its leg's residual rows and the §3.4.2 conditions that now define them.

### Gap classification

- **The totals.** All 132 map gaps and risks are classified once (the plan's `gaps.md`, SHA256 `3cc1d7e26c99fd3da35b4a2c68d35c9ff887ae13b54e191575d84cb3b3a632b4`): 34 settled, 56 implementation choices each with a named ADR owner, and 42 operator questions mapped to OQ-01 to OQ-22.
- **The answers.** All 22 questions are answered (`open-questions.md`, SHA256 `6e577be0d9d195aab0cba6cdc2b64a22e4696c6a4a3ea2b372e86cccac8a366b`). The plan's 18 amendments plus A-19 are Amendment 1 (§ Spec amendments applied).

### Operator answers (verbatim)

These are the operator's answers to the decomposition's questions, verbatim from [`a1-operator-answers.md`](../2_canonical_spec_artifacts/a1-operator-answers.md) (SHA256 `0ef7cec2a0067623fbabea1e30bc4a8022823fac1ae227ee789c47bc66e2c6a0`).
- **Channel and timing.** All came through Claude Code AskUserQuestion. The record's stamps are 2026-11-11T20:25:52Z (first receipt), 21:02:18Z, 21:41:28Z (batches 3–5) and 23:09:54Z (the Amendment 1 confirmations).
- **The question.** For the first batch it is the record's "question (as presented, abridged)". For batches 3–5 and the confirmations, the record keeps no presented question text, so the item is given by its heading in the plan's `open-questions.md`, or by the record's item label, and labelled so.
- **What the answer did.** The disposition after each answer is this manifest's record: the amendment it approved, or where an answer that changes no spec text is recorded. DECISIONS' Q-23 Amendment 1 addendum assigns that record here.

- **OQ-01** — *question as presented (abridged):* GATE-LIVE-0 release 6 runs short · *first affected (the first plan's ids):* T39 · *disposition:* amendment A-06 (GATE-LIVE-0's share becomes 90 run-equivalents; HUMAN-H3; T103, T105).
  > First answer: "it sounds like we should fund the 6 runs if that's what's required to rectify the issue but i'm not sure i understand the issue". After the coordinator's explanation: "Yes, move 6 freed runs (Recommended)" — option text: "The first gate's release becomes 90 runs, funded from the 48 already-reserved spare LV-04 runs (about $0.28 expected, $1.80 worst case); total spend stays inside $162; 42 spare runs remain for later residual cells."
- **OQ-02** — *question as presented (abridged):* The recall residual (150 rows) · *first affected (the first plan's ids):* T94–T101, T109–T115 · *disposition:* amendment A-07, with D02 (spec §3.4.2 and `leg-amendments-r1.csv`; the leg tickets T100–T107 and T115–T121).
  > "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **OQ-03** — *question (its `open-questions.md` heading; the record keeps no presented text):* SR-11 candidates: stricter, safety-bearing A-AC clauses · *disposition:* items 1 and 2 are met as extra ACs in their twins' tickets (T49 and T64; mechanism T61); items 3, 4 and 5 are amendments A-08, A-09 and A-10.
  > "Accept all five (Recommended)" — option text: "1-2 met as extra checks; 3 amend the A-AC to hooks+config; 4 amend the design to refuse; 5 move the preflight/floor clause to a later slice (the row stays in round 1). Three small spec amendments, approved by you."
- **OQ-04** — *question (its `open-questions.md` heading; the record keeps no presented text):* Read-only and plan mode at C0 (REQ-POS-1306) · *disposition:* amendment A-11, in place in REQ-POS-1306, so round 1 stays at 953 rows (Q-64); the ADR is T64's.
  > "Minimal mode (Recommended)" — option text: "Amend the spec to add a minimal round-1 design: write tools are removed by effect class, and shell runs under a read-only-workspace sandbox profile. The row and its first-gate test stay." Coordinator note: applied as an in-place amendment of REQ-POS-1306 (no new id), so round 1 stays at 953 rows (Q-64).
- **OQ-05** — *question (its `open-questions.md` heading; the record keeps no presented text):* No C0 package home for the DeploymentSupervisor (REQ-PLAT-325) · *disposition:* amendment A-12, the kernel-free `deployment` package row; the ADR is T85's.
  > "New kernel-free package (Recommended)" — option text: "Add a small round-1 package row to the package graph by amendment (re-checked acyclic and tier-ordered); its limits at round 1 are run and maintenance only. No reading of the contracts wording needed."
- **OQ-06** — *question as presented (abridged):* The round-1 home of `evaluate(evidence, policy)` · *first affected (the first plan's ids):* T11 · *disposition:* no spec change; the shared `evaluate` is private build tooling outside the product graph and census, recorded by T14's ADR.
  > "Private build tooling (Recommended)" — option text: "Repository tooling under the platform chain, outside the product package graph and census; round-2 `trust` later adopts it as the one verifier. No spec change."
- **OQ-07** — *question as presented (abridged):* Register or refuse the three unregistered round-1 writes · *first affected (the first plan's ids):* T11 · *disposition:* #2 is amendment A-01; #1 and #3 change no spec text and are recorded by T14's and T31's ADRs (and T46's for #3).
  > First answer: "i'm not sure about this one, help me decide best path and why". After the coordinator's explanation: "Yes, register #2 only (Recommended)" — option text: "One small registry amendment (an id and version for the existing not-scorable vocabulary); no new event family in the round-1 ledger, no invented spellings." The confirmed reading: #1 supply-chain decisions persist as committed, content-addressed audit files from the build tooling, with confidential attachments refused at C0; #3 operator-layer settings are recorded through the existing admission records, and mid-run changes are refused.
- **OQ-08** — *question (its `open-questions.md` heading; the record keeps no presented text):* C0 trust records (MAP-HAR G-TRUST) · *disposition:* amendment A-13; the ADR is T80's.
  > "Instructions loader (Recommended)" — option text: "Amend the spec to name the round-1 instructions loader as the writer (the spec already says these rules 'ship with the skills and MCP loaders'); admissions live in the run store's authority stream, tools-mcp reads them through a contracts seam, and a revoke is a configuration change recorded at the next admission."
- **OQ-09** — *question (its `open-questions.md` heading; the record keeps no presented text):* C0 standing grants (MAP-AUTH G2) · *disposition:* no spec change (REQ-ARCH-1008 permits `standing-import-unavailable`); T58's ADR records it.
  > "Mint in-run, refuse import (Recommended)" — option text: "Standing grants are minted and recorded in the minting run's authority stream; another run trying to import one is refused with 'standing-import-unavailable' (which the spec permits). Cross-run import arrives in round 2."
- **OQ-10** — *question (its `open-questions.md` heading; the record keeps no presented text):* No C0 consumer of the custody MAC mint and verify (MAP-AUTH G1) · *disposition:* no spec change; T50's ADR records it. The LV-04 cell is unscorable, so its row holds at GATE-LIVE-1 and blocks exit unless a REQ-SCOPE-316 waiver names the leg, the row and the reason (REQ-ARCH-1502 (5)); the LV-04 skeleton T115 carries it, and the 2026-11-12 erratum adds the cell to §3.4.2's exit list (E3, X06).
  > "Build it, no consumer (Recommended)" — option text: "Build the keys, derivation, mac/verify and fail-closed outage in round 1 with no token consumer; that one approvals cell is recorded unscorable."
- **OQ-11** — *question (its `open-questions.md` heading; the record keeps no presented text):* `heniochos/preset/readonly-commands@1` is not defined (MAP-AUTH G5) · *disposition:* amendment A-14; T56 records its use.
  > "Adopt the proposal (Recommended)" — option text: "Amend the spec to adopt the design note's preset: a routine permit over the tools part's read-only command forms. The comparison arm runs as planned."
- **OQ-12** — *question as presented (abridged):* The C0 slice of long-HITL · *first affected (the first plan's ids):* T39 · *disposition:* no spec change (the answer fixes the C0 reading within the rows' text); T42's and T56's ADRs record it.
  > "Refuse and display (Recommended)" — option text: "No long-HITL profile at C0: it refuses with a typed reason and shows the earliest bound; counters survive restart and no default is relaxed."
- **OQ-13** — *question (its `open-questions.md` heading; the record keeps no presented text):* The egress preset host lists (MAP-MC G3) · *disposition:* amendment A-15, with D01; T47 notes it.
  > "npm only; code host refuses (Recommended)" — option text: "Amend the spec to enumerate 'registry-readonly' as the npm registry (read-only GETs, credential-minting paths excluded), the round-1 need; 'code-host-readonly' refuses at round 1 with a typed reason (its rows decided at exit)."
- **OQ-14** — *question (its `open-questions.md` heading; the record keeps no presented text):* MCP over HTTP at C0 (MAP-HAR G-MCP-HTTP) · *disposition:* amendment A-16; T80 and T82 carry it.
  > "Refuse HTTP, clauses to round 2 (Recommended)" — option text: "Round 1 refuses HTTP MCP servers with a typed reason (fail-closed); the HTTP clauses of those rows become 'later' slices by amendment; the rows stay in round 1."
- **OQ-15** — *question as presented (abridged):* Three C0 slice boundaries · *first affected (the first plan's ids):* T12, T21, T108 · *disposition:* amendments A-02, A-03 and A-04, written with the agent-drafted text the operator confirmed.
  > First answer: "again i'm not really sure but you should amend if that's the best outcome in your critical judgement". The coordinator drafted the text (agent-drafted: "(1) REQ-PLAT-302's C0 slice is SQLite-serialized writes from several local processes plus independent homes; the serving daemon is C1. (2) REQ-DX-513/REQ-SEC-308's C0 slice is refusal-only: an install step is refused with a typed reason, never executed. (3) REQ-DX-610's C0 walk documents no pre-start preview; the preview arrives with its surface."). The operator confirmed that exact text: "Confirm, amend all three (Recommended)".
- **OQ-16** — *question as presented (abridged):* Node v24 and a Rust toolchain; the operator-supplied term count and corpus path · *first affected (the first plan's ids):* T1 · *disposition:* no spec change: it is within the Q-23 build addendum's dependency installs inside the build worktree; T1 (with its ADR on the toolchain archives) and T4 carry it. The record's ticket-id note says "when T2 runs" now refers to T4, the confidentiality-sweep ticket.
  > "Install in worktree (Recommended)" — option text: "Node 24 and Rust count as the build's own declared toolchain: installed inside the build worktree from official, checksum-verified archives under the 7-day floor. You supply the term count and corpus path through the environment when T2 runs; no digest is ever recorded (Q-60)."
- **OQ-17** — *question as presented (abridged):* DCO sign-off on agent-authored commits · *first affected (the first plan's ids):* T13 · *disposition:* amendment A-05; DCO is HUMAN-H16 at the first public release gate; the ADR is T16's.
  > "Defer to release gate (Recommended)" — option text: "DCO becomes a HUMAN row at the first public release gate; round 1 does not enforce it on the chain's history."
- **OQ-17 (consequence)** — *question as presented (abridged):* REQ-PLAT-601 under the deferred DCO · *first affected (the first plan's ids):* T13 · *disposition:* amendment A-05 (REQ-PLAT-601 joins the release group and is reported `release-gate`).
  > "Re-home to release group (Recommended)" — option text: "Amend REQ-PLAT-601 into the release group: it closes at the first public release gate, reported 'release-gate', and never blocks round-1 exit."
- **OQ-18** — *question (its `open-questions.md` heading; the record keeps no presented text):* Authorization of the 1b planning run (`decompose-spec mode=extend`) · *disposition:* the round-1b pre-authorization recorded in the ledger (below).
  > "Yes, covered (Recommended)" — option text: "Record a pre-authorization for the round-1b extend run; it runs after you disposition the first gate's readout. (The gate itself still pauses for your decision.)"
- **OQ-19** — *question (its `open-questions.md` heading; the record keeps no presented text):* Three C0 readings that fix a row's meaning · *disposition:* #1 is amendment A-17; #2 and #3 are confirmed as read and recorded as ADRs by T110 and T31.
  > "Amend #1, confirm #2-3 (Recommended)" — option text: "Write #1's TTL-to-deadline mapping into the spec (it is the substance of that row); #2 and #3 are confirmed as read and recorded as ADRs by their tickets."
- **OQ-20** — *question (its `open-questions.md` heading; the record keeps no presented text):* Reasoning clauses no round-1 run can observe · *disposition:* amendment A-18; REQ-OBS-302 stays in GATE-G1's count.
  > "Move clause to later slice (Recommended)" — option text: "Amend the four rows so their reasoning clauses are 'later' (round 2); the rows stay in round 1 and close on their other clauses; the first gate keeps its spine count."
- **OQ-21** — *question (its `open-questions.md` heading; the record keeps no presented text):* Which component reads the operator and user policy files (MAP-AUTH G3) · *disposition:* no spec change; T94's and T95's ADRs record it, and T30 consumes the policy@1 data.
  > "The composition reads (Recommended)" — option text: "The sdk and reference-agent compositions read the files, parse JSON (or YAML through the injected parser where present) and pass policy data to the authority factory. No spec change."
- **OQ-22** — *question (its `open-questions.md` heading; the record keeps no presented text):* Starting the engine on the LV-14 Windows runner (MAP-LEGS item 7) · *disposition:* no spec change (it follows `live-legs.csv` line 15's hold); the LV-12 and LV-14 skeleton T120 carries it.
  > "Record 'refusal unverified' (Recommended)" — option text: "A start failure is recorded as 'refusal unverified'; Windows stays a declared lower tier; no extra jobs."
- **Amendment 1 confirmation: REQ-DX-332 hosted-writes clause** (the record's item label) · *disposition:* amendment A-19.
  > "Move clause to round 2 (Recommended)" — option text: "Amend the row so its hosted-writes clause is a 'later' slice (round 2, where hosted surfaces exist); the row stays in round 1 and the first gate claims all 118 spine rows."
- **Amendment 1 confirmation: Names chosen by the amendment worker** (the record's item label) · *disposition:* the names in A-12 (`deployment`) and A-01 (`outcome.not-scorable-reason@1`); T85's and T86's ADRs record them.
  > "Confirm both (Recommended)" — option text: "Record `deployment` (platform part, standalone, contracts-only) and `outcome.not-scorable-reason@1` as approved; the owning tickets' ADRs record them."

### Phase-4 adversarial review record

The review reports are gitignored work paths, cited by name and SHA256, and not linked.
- **The plan review chain.** Each review was a fresh read-only context on the frozen plan.
  - **v1, `plan-review-verbatim.md`** (SHA256 `6bf84ce08c7aac4817274cea2995d48b30d497292e5b0a64ef5a3c7dc7f9ebe2`). 9 hunts: 1 PASS, 5 PARTIAL, 3 FAIL. "Plan acceptable as frozen: NO", with a bounded revision and no re-cut. Revision 1 applied all 12 of its revisions, with the operator's first-batch answers.
  - **v2, `plan-confirmation-verbatim.md`** (SHA256 `7053859e1d54e06b6427640865cf7f97d1309c316d5a3e8d2bf1dd96d2e4cef3`). 7 items: 4 PASS, 2 PARTIAL, 1 FAIL. "Plan acceptable: NO", with every remaining defect mechanical. Revision 2 applied its 11 revisions, with the batch 3–5 answers.
  - **v3, `plan-confirmation2-verbatim.md`** (SHA256 `64ef3594e3517882de1ce8c37865153cea4a45d6218a87fee650d1362c4392cf`). 5 items: 3 PASS, 2 PARTIAL. "NO as frozen, narrowly", with three text-level fixes. Revision 3 applied defects 1 and 2, with no change to ids, order, sizes or the partition. The coordinator recorded defect 3, the pre-authorization's carve-out for the approved amendments, in the ledger row's `voided-by` (below).
  - **The freeze.** The coordinator froze revision 3 as the round-1 plan. Revision 4 applies the coordinator's rulings on the contract reviews and revision 5 the two rulings after the erratum (§ Contract-review dispositions), and the hashes under § How to build are revision 5's. Nothing in it is self-certified beyond its kept checks: 21 of 21 pass in `checks.txt` (SHA256 `db37555cdf0c451cafc108ae04dab2f0a2354a4a7a13ee91ddd759351c0e38f4`).
- **The Amendment 1 review, `amend-review-verbatim.md`** (SHA256 `2754fcf3ac2b236ee11a4e5d338c72419f4d7aca9ffe95122f1f2ab98295d960`). 6 PASS, 0 PARTIAL, 0 FAIL: "accept YES", with qualifications (a)–(e), on the identity before the addendum.
  - (a) and (e) were closed by the record's dated addendum entries D01 and D02, which gave the final identity `0ed63488…cc98`.
  - (b), X4r1's six runs, is an accounting consequence stated in §3.8, with no added spend.
  - (c) notes that REQ-POS-616 has no explicit HTTP clause.
  - (d), the `deployment` row's `Platform` layer value, is for T85's ADR to record.

### The operator's build pre-authorization

**The Q-23 build-authorization addendum** (DECISIONS; transcript receipt 2026-11-11T19:01:26Z; channel: the Claude Code session). The operator's words, verbatim:

> "Ok, I authohrize all of this in advance. Proceed. At the end we should update the founding PR for the code repo and I'll review before we merge"

- **What DECISIONS reads it as authorizing:**
  - `decompose-spec` with the hand-off §1 run line, including `build-memory init`;
  - `orchestrate-build` over the resulting tickets;
  - `implement-spec` for each ticket in a fresh context;
  - the build's own dependency installs inside the build worktree;
  - at the end, the founding PR #1's description updated for the operator's review, with nothing merged without the operator.
- **What still needs its own release:**
  - each paid job (Q-57, per gate, with a provider-side spend limit and per-job timeouts);
  - each runner push (Q-58);
  - any account, purchase or publication;
  - Docker repair or prune;
  - any push other than to `program/wave-1`;
  - merging.
- **The ledger row.** It is recorded in `docs/build/LEDGER.md` GATE DECISIONS as a `pre-authorization` row dated 2026-11-11T19:01:26Z. It names its items, `expires: GATE-ACCEPT` and `voided-by: the operator's revocation, or any spec change other than Amendment 1 (a1-amendment-record.md)`. It answers no gate: GATE-G1, GATE-G2, GATE-ACCEPT and every HUMAN row stay the operator's.

**OQ-18, the 1b planning run.** The operator's answer, verbatim:

> "Yes, covered (Recommended)" — option text: "Record a pre-authorization for the round-1b extend run; it runs after you disposition the first gate's readout. (The gate itself still pauses for your decision.)"

- **The ledger row.** It is recorded in `docs/build/LEDGER.md` GATE DECISIONS as a `pre-authorization` row dated 2026-11-11T21:41:28Z, for the item `decompose-spec mode=extend` for Round 1b (the 14 skeletons T108–T121), run after the operator dispositions GATE-G1. It names `expires: GATE-G2` and `voided-by: GATE-G1 dispositioned other than PASSED, the operator's revocation, or any spec change other than Amendment 1`.
- **Confirmation across the erratum.** GATE DECISIONS also holds a `confirmation` row dated 2026-11-12T03:10:59Z: the operator answered "Yes, both stay (Recommended)" — option text: "Record your words as a confirmation row in the build ledger: the erratum does not void either pre-authorization; any further spec change still does. The build proceeds." (Claude Code AskUserQuestion, 2026-11-12T03:10:59Z), so both pre-authorization rows stay in force across the Amendment 1 erratum, and any further spec change still voids them.
- **What it does not cover.** GATE-G1's disposition. T108–T121 run only once that extend round has written their bodies.

### Contract-review dispositions (2026-11-12)

Three fresh read-only contract reviews read the round-1 contracts and this manifest. Their reports are gitignored work paths, cited by name and SHA256, and not linked.
- **The reports.**
  - **A, `contract-review-A-verbatim.md`** (SHA256 `0ac47d1854283bd16eb098336fc569e0da13ebf0f25b8d7018f8530c2113952e`): T1–T36; 332 PASS, 27 PARTIAL, 1 FAIL; "Segment acceptable: NO".
  - **B, `contract-review-B-verbatim.md`** (SHA256 `4cb8c6c20241278db82ddf7694150fd0820e6818b1642edf3ffe597bc9e49fc8`): T37–T72; 316 PASS, 42 PARTIAL, 2 FAIL; "Segment acceptable: NO".
  - **C, `contract-review-C-verbatim.md`** (SHA256 `5b0596ddfdc8e1d1c3f9ca629f2ff2c45abc5347250241de0dbc2831ae2486ae`): T73–T107, the 41 non-implementation rows and this manifest; 331 PASS, 18 PARTIAL, 1 FAIL over the contracts, 37 PASS and 4 PARTIAL over the rows, 5 PASS and 3 PARTIAL over the manifest; "Segment acceptable: NO, as frozen".
- **The coordinator's 14 ownership rulings**, applied in the plan's revision 4 (`plan.md`, "Revision 4"). The earlier ticket owns a decision unless stated, and the other consumes it:
  1. A-D1: T5 owns the REQ-ARCH-122 run-outcome set (SD-028); T13's `run.terminal@1` consumes it (SD-042).
  2. A-D2: T34 owns the exact Decimal/Money arithmetic and the unknown-propagating fold (SD-065); T10 declares the types only (SD-033).
  3. A-D3: T10 declares the `BudgetMeter` seam; T36 implements it (SD-066).
  4. A-D4: T9 owns the idempotency-key derivation and the class and mode types (SD-032); T28's SD-067 is only REQ-RUN-320/-321's input and exclusion rule over it.
  5. A-D5: T28 owns the attempt-cap rule and the durable count (SD-197); T40 owns settle-on-cap and consumes it.
  6. A-D6: `DispatchPermit` stays T37's (SD-068); T28 neither consumes nor references it.
  7. A-D10: T2 owns the one code-free validator engine (SD-154); T3's bounded `Check` consumes it.
  8. B-11: T61 owns the local process-group `ComputeFence` (SD-097); T46 keeps only the seam or fake.
  9. B-12: SD-188 (T44) is in-process scripted provider responses only; SD-190 (T59) owns the fault hop, INJ-10f's 529 included.
  10. B-13: T53 owns the static-prefix × max-iterations helper (SD-198); T67 calls it.
  11. B-14: T42 owns the long-HITL typed refusal and the OQ-12 ADR (SD-199); T56 consumes it.
  12. C-D5: T71 owns the scope freeze/quiesce primitive in SD-071; T83 consumes it and keeps the erase-coordinator sequence (SD-124).
  13. C-D8: T94 owns the policy-file reader of the compositions (SD-200); T95 consumes it.
  14. C-D9: `run.cause@1` is T13's (SD-042); T86's SD-159 no longer claims it.
- **The revision's other rulings.** C-D1 corrects the GATE-LIVE-1 halves to 132 run-equivalents (about USD 6.12 / 39.60) and LV-04 to 166 reserved and 118 used; B-23 makes T64 depend on T61, and C-D15 makes T107 depend on T106.
- **The Amendment 1 erratum** ([`a1-amendment-record.md`](../2_canonical_spec_artifacts/a1-amendment-record.md), "Amendment 1 erratum (contract reviews), 2026-11-12"; the leg table changes are in [`leg-amendments-r1.csv`](../2_canonical_spec_artifacts/leg-amendments-r1.csv)):
  - **E1** (review A, D8): entries X01, X02, X03 and X06. INJ-01l and HOST-05f use the C0 plan path; INJ-05e is withdrawn (code d), and REQ-KRN-213 joins §3.4.2's exit-decided rows.
  - **E2** (review B, item 16): entries X04 and X05. HOST-01v and HOST-09f expect their design rows' outcomes (REQ-RUN-114 and REQ-RUN-200; REQ-SEC-210), under SR-11.
  - **E3** (review B, item 17): entry X06. REQ-SEC-435's LV-04 MAC cell (OQ-10) joins the exit list, which reads ten rows plus the OQ-10 cell.
  - **E4** (review B, item 4): put to the operator and applied by A-20, entries X08b, X08a, X09b and X09a.
  - **A-21**: entries X11b and X11a, REQ-KRN-228's credential exception under REQ-SEC-401.
  - **E5** (review A, D7): entry X07. Appendix A names itself the authoritative index, and `requirement-map-proposals.md` predates O3 and Amendment 1.
  - **X10** adds the erratum's sentence to the delta paragraph. The record has 114 entries in all (§ Spec amendments applied).
- **The operator's erratum answers, verbatim** from [`a1-operator-answers.md`](../2_canonical_spec_artifacts/a1-operator-answers.md), "Amendment 1 erratum: operator answers" (recorded 2026-11-12T01:42:38Z; channel: Claude Code AskUserQuestion; the record keeps the item label, not a presented question):
  - **A-20: At-each-spawn clauses of REQ-KRN-112 and REQ-POS-1115** (the record's item label) · *disposition:* amendment A-20 (entries X08b, X08a, X09b, X09a and X10): both clauses are later slices at C1, arriving with children (REQ-KRN-115), and both rows stay C0 and close on their other clauses in T64.
    > "Move to round 2 (Recommended)" — option text: "Amend both rows so their at-each-spawn clauses are 'later' slices arriving with children (REQ-KRN-115, round 2); the rows stay in round 1 and close on their other clauses. Same pattern you approved for the reasoning and HTTP clauses."
  - **A-21: REQ-KRN-228 `toPlan()` "always succeeds" vs REQ-SEC-401** (the record's item label) · *disposition:* amendment A-21 (entries X11b, X11a and X10): REQ-KRN-228 states the exception; T22's `toPlan()` and T27's REQ-KRN-213 branches carry it.
    > "Amend to state it (Recommended)" — option text: "Add a short clause to REQ-KRN-228: it always succeeds for any expressible plan, except that a credential-pattern value is refused under REQ-SEC-401. Removes the contradiction for implementers."
- **The revision-5 rulings** (`plan.md`, "Revision 5"), on the two cross-ticket items the confirmation reviews of the fixed contracts found after the erratum. The reports are gitignored work paths, cited by name and SHA256: `contract-confirm-A-verbatim.md` (SHA256 `a4b31caac3c75696189ec0fea3cac211f6c43eefc2c1c510b6e82f211935cd68`), `contract-confirm-B-verbatim.md` (SHA256 `d1b258287676de2c99838f92a84459ddf3bf21abe38eb4e3b89508dde859f6d1`) and `contract-confirm-C-verbatim.md` (SHA256 `3f4ddc5f925b845f144813c8f3b5e4612db247f73db70fa15b6214a7d3152df7`).
  - SD-201 (review A, N2): the compile-time credential refusal, the credential-pattern half of REQ-SEC-401 at `toPlan()` over T3's matcher (SD-175), with a hook through which the keyed-fingerprint half plugs in, is T27's. T60 consumes it: it adds the keyed-fingerprint half through the hook and builds no second pattern refusal. REQ-KRN-228 stays T22's, which lands before T27, and T22's `toPlan()` contract points to SD-201 for the A-21 exception.
  - Parked runs (review C, N2): the rows give the parked-run cancel to T83. REQ-PLAT-529 (T83) requires parked runs cancelled with live and suspended ones before key destruction; REQ-ARCH-929 (T71) names only live and suspended runs for the quiesce primitive; and REQ-RUN-406 lets only a recorded unpark or a cancel move a parked run on. So T83 records the parked-run cancel before it calls T71's primitive (SD-124 as revision 5 reads), and T71's SD-071 is unchanged.
  - The chain table above is revision 5's `tickets.csv`; revision 5 changed no ticket id, order, phase or kind.
- **Where the fixes land.** The affected contracts, markers, skeletons and this manifest apply these rulings and the erratum; review B's item 22 makes every part contract's leg-closure AC a record of the owed legs, at layer `engineered`. A fresh reviewer confirms the fixes.

## Plan extensions
(none yet — append-only: inserts, splits and rounds, each dated from the clock)
- 2026-11-12T21:24:12Z — inserted T10a (`011a_T10a__generated-types-name-registered-sources.md`) after T10 and before T11. The schema pipeline printed every generated type fully expanded, so T10 left `UsageRecord` at 9,622 lines (about 84 inlined copies of `RecordRef`) and `api/model.api.json` at 1.1 MB, and every later type that embeds one would multiply that. T10a names the registered sources a generated type contains, keeps every type identical and bumps `contracts` to 0.2.0. Its contract came from a scoped decompose-spec mode=extend, and a fresh-context review (Claude Opus 5.5 xhigh, verified) passed it clean on the third round; the reviews are in `docs/planning/reviews/2026-11-12_insert-T10a/`.
- 2026-11-14T21:21:23Z — inserted T34a (`035a_T34a__documents-yaml-cases-independent-of-machine-load.md`) after T34 and before T35. The `documents-yaml` kit cases failed under parallel test load at the T33 and T34 boundaries, because its test parsers ran at the 1,000 ms default deadline, which counts worker module load and main-thread stalls. T34a gives every non-deadline test parser an ample test bound, keeps the four deadline sites exact, adds an AST guard, and opens a deferral row for REC.2 on the production default. Its contract came from a scoped decompose-spec mode=extend, and a fresh-context review (Claude Opus 5.5 xhigh, verified) passed it clean on the third round; the reviews are in `docs/planning/reviews/2026-11-14_insert-T34a/`.
- 2026-11-15T04:12:26Z — inserted T37a (`038a_T37a__bounded-test-parallelism.md`) after T37 and before T38. Under load, harness timeouts reached the T33, T34 and T37 boundaries, and nothing bounds the test commands: turbo runs up to 10 tasks and each vitest run takes about one fork per CPU. T37a bounds turbo concurrency and every member's vitest workers through `VITEST_MAX_WORKERS`, passed through and never cache-keyed, with a guard and before-and-after measurements; spawned children and load from other processes stay out of scope. Its contract came from a scoped decompose-spec mode=extend, and a fresh-context review (Claude Opus 5.5 xhigh, verified) passed it clean on the third round; the reviews are in `docs/planning/reviews/2026-11-15_insert-T37a/`.
- 2026-11-16T14:25:57Z — inserted T56a (`057a_T56a__policy-derived-scopes-in-authority-bodies.md`) after T56 and before T57. T55 bounded and stated `authority.grants.bound`, and a real store then refused any header whose definition-layer request scope holds `paths` or `cwd`: the ledger's name-based content check reads them as captured content (REQ-RUN-223). Under REQ-SEC-223 and the adopted v4 `GrantAdmissionOutcome`, a definition-layer scope is structural. T56a lets a kind's registry entry declare those exact members, for REQ-SEC-223's six kinds only, so the name check skips them and nothing else. A repository- or attacker-chosen scope stays content. Its contract came from a scoped decompose-spec mode=extend and passed a fresh-context review clean on the third round; the reviews are in `docs/planning/reviews/2026-11-16_insert-T56a/`. T57 and T58 now depend on it.
- 2026-11-17T09:41:40Z — inserted T60a (`061a_T60a__load-tolerant-whole-tree-bounds.md`) after T60 and before T61. In the final gates of T47 to T60, the same whole-tree tooling cases ran past their bounds under machine load from outside the build. Those cases build, regenerate, derive, pack or run the real tree. They failed runs in eight gates and blocked four tickets. T60a gives a closed list of those cases and hooks one stated, load-tolerant bound, held by a guard, with a numeric reopen clause. Every other case keeps its own bound. It also has the documents example declare its own parse deadline, the fix an OPEN FINDING routed to the coordinator. No assertion changes. Its contract came from a scoped decompose-spec mode=extend and passed a fresh-context review clean on round 6; the reviews are in `docs/planning/reviews/2026-11-17_insert-T60a/`.
- 2026-11-18T23:27:36Z — inserted T64a (`065a_T64a__kernel-authority-and-sandbox-wiring.md`) after T64 and before T65, splitting T64 at the authority and sandbox seam. T64's plan check sized it at about 1,725 changed lines against 900, on a subagent run that cannot compact, and the coordinator accepted its split (T64 ruling 1, 2026-11-18). T64 keeps admission and budget. T64a takes the probe and dependency refusals; every effect through `DecisionPoint` and every command through `ExecHandle` with its `Authorization`; the guard's sandbox-time charge on the exec path; the kernel halves of the sandbox and layering checks, including REQ-POS-209's OQ-03 extra AC, which § Decomposition decisions places in T64; the minimal read-only and plan mode, with A-11's ADR, which § Spec amendments applied and the amendment record place in T64; A-08's note on REQ-POS-408, which § Spec amendments applied gives T64; REQ-POS-221's property check and REQ-POS-1303's standalone case; ten requirement ids; and the kernel halves of D-T48-3, D-T49-4, D-T55-6, D-T56-5 and D-T61-4, with the `GRANTS_BOUND_LIMITS` check at the kernel's header seam, which T56a's contract named T64's. By the coordinator's ruling of 2026-11-18 on this insert, a gitignored work file cited by name and SHA256, `2026-11-18-T64a-ruling-1.txt` (SHA256 `1458017cb21c22de717dab9e5025d98294720ad46a4f917aecabedb972948f07`), D-T57-5's kernel half, the ask's `awaiting_decision` wait, goes to T65, whose deliverable 5 already contracts it (REQ-KRN-122, REQ-POS-118); T65 now also depends on T64a. The composed fixture run of T64's AC8, AC9 and AC11 clauses is owed to T94 (D-T64a-1). The index keeps the ten ids at T64; T64a stamps them, and the ten reqindex warnings fall on T64a's file. Its contract came from a scoped decompose-spec mode=extend and passed a fresh-context review clean on round 4; the reviews are in `docs/planning/reviews/2026-11-18_insert-T64a/`.
- 2026-11-19T06:21:13Z — inserted T65a (`066a_T65a__lint-and-format-toolchain-and-reformat.md`), T65b (`066b_T65b__lint-fixes-contracts-authority-sandbox-egress-model.md`) and T65c (`066c_T65c__remaining-lint-fixes-and-the-lint-gate.md`) after T65 and before T66, at the operator's request of 2026-11-19, quoted in full in T65a's notes ("Please add a Typescript linter to the repo and ensure that this always succeeds before we open new PR's"). Measured at 4352c97, no formatter or linter existed. In `packages/*/src`, 23.2% of lines exceeded 100 characters (the longest 904), 2,929 of 3,260 `if` statements were braceless one-liners, 44 functions exceeded 80 lines (the longest 754), and 3,023 of 14,213 bindings had one- or two-character names. T65a adds ESLint 10.14.0 with typescript-eslint 8.72.2, type-checked on the repo's TypeScript 6.0.3, and Prettier 3.9.10 at width 100 (operator, 2026-11-19T03:58:28Z). They were chosen over Biome and over oxlint with oxfmt, from ten exemplar configurations, six of which use ESLint and Prettier. They are five exact root devDependencies, build-only, under the operator's licence pre-authorization of 2026-11-19T03:58:28Z, confirmed by exact id at T65a's checkpoint. A repo-local rule allows one nested ternary and bans deeper nesting (operator, "Allow one level", 2026-11-19T05:12:53Z); Prettier's default decides its layout (operator, "Accept Prettier's default", 2026-11-19T05:49:55Z). The size and complexity limits are guidance only (operator, "Style guide only", 2026-11-19T04:52:35Z). T65a formats the tree and applies the automatic fixes in reproducible commits, converts the layout-dependent assertions first, writes a style guide, and makes `pnpm format:check` the gate. There is no lint baseline (operator, 2026-11-19T03:58:28Z). T65b fixes the remaining findings in `contracts`, `authority`, `sandbox`, `egress` and `model`, and T65c fixes the rest, `tooling/` and `examples/`, then turns `pnpm lint` on across the whole tree. The coordinator sizes both from T65a's census. The "about 100 lines" of REQ-KRN-221, REQ-POS-1305 and REQ-KRN-124 is measured on formatted code at 200 or fewer (coordinator ruling 1, rule 1, 2026-11-19T04:21:46Z, as amended by the operator's "Raise the bound to 200", 2026-11-19T04:52:35Z). From T66 on, every ticket's final gate and the coordinator's boundary run `pnpm format:check` and `pnpm lint` before a PR opens. A later change that loosens the style config needs the operator's own answer; one that tightens it needs a contract that names it (operator, "You approve weakening", 2026-11-19T05:12:53Z). No behaviour, API or package version changes. Size budgets from T66 on, by the operator's answer of 2026-11-19T03:58:28Z, "Read at 1.75x (Recommended)", option text "A ticket's line budget means up to 1.75 times its figure, to account for formatting. The contracts stay unchanged, and this is recorded once." The contracts came from a scoped decompose-spec mode=extend and passed five fresh-context review rounds, the fifth returning exact edits that were applied and verified by the coordinator by fixed-string match; the reviews are in `docs/planning/reviews/2026-11-19_insert-T65a/`.
- 2026-11-20 — inserted DOC.3 (`147a_DOC.3__public-docs-foundation.md`) and DOC.4 (`147b_DOC.4__landing-readme.md`) after DOC.1 and before DOC.2, so DOC.2 still runs last and its AGENTS.md refresh covers their commands, `.github/` files and docs index (the operator's answer, received 2026-11-18T21:29:50Z: "Just before DOC.2 (Recommended)"). On 2026-11-18 the operator asked for a ticket at the end of the chain that overhauls the public README docs to excellent open-source norms, with diagrams in the landing README, so that the project can be presented as a respectable open-source project to Hacker News, X, Reddit and the frontier-AI community. One ticket did not fit one fresh-context run, so the request is split at its weakest seam. DOC.3 builds the foundation: the public docs set, defined by rule and checked offline; a Diátaxis index over the docs the chain wrote; the community-health files, with the Contributor Covenant 2.1 adopted by reference and its contacts folded into HUMAN-H9; no public link into `docs/build/`; generated package README headers under one template; and the glossary lint's growth to the public set, with "agent" and "AI agent" allowed on the README and the public documentation pages only, under REQ-ARCH-109 as Amendment 2 revises it (A2-02). DOC.4 writes the landing README on it: a code block first, a status from spec and test evidence, a quickstart a test runs, diagrams whose identifiers resolve to the code, the record page, a dated comparison that says where Heniochos is behind, an FAQ, a fresh-context cold read against a stated rubric, and launch drafts kept in a gitignored directory. Neither the README nor the FAQ raises how Heniochos was built. Both publish nothing, and every fact a release-gate HUMAN row owns (H8, H9, H10, H11, H16) waits on that row. The round-1b extend that writes T113 and T114 leaves the root README, the index, the community files and the package headers to DOC.3 and DOC.4, or moves them by a dated amendment note. Their contracts came from a scoped decompose-spec mode=extend and passed a fresh-context review clean on round 6; the research record and the reviews are in `docs/planning/reviews/2026-11-18_insert-DOC.3/`.
- 2026-11-20T18:13:58Z — inserted T75a (`076a_T75a__state-manifest-fold-and-state-pres-1.md`) after T75 and before T76, splitting T75 at the state-manifest seam. T75's plan check sized it at about 2,460 changed lines raw, about 3,440 with the build's 40% margin, against its 1,190-line budget read at 1.75 times (about 2,080), and the coordinator accepted the cut it proposed (T75 ruling 1, 2026-11-20), as amended by T75 ruling 2: a lineage port, and the K2-C lines. T75 keeps the chain, the planners, `summarize-oldest` and its eviction mode, pairing, resolution, the overflow path, directives, limits, records and knobs, its own kit cases, D-T52-1 and the SD-144 ADR. `context.compaction.recorded`'s body, with its `state` member in its final, bounded shape, and an injected, exported state port are T75's. T75a takes T75's deliverable 5, its AC9 and AC11's SD-143 ADR: the state manifest fold over K2's state items S1 to S9 behind that port, and the STATE-PRES-1 battery, run over `summarize-oldest`'s eviction mode on both triggers. Until T76's code-rendered state block exists, that run uses a test-only stand-in carrier. T75a changes no body, schema or kind table. If the fold cannot fit the port or the bounded member, its worker stops and returns to the coordinator. It exports the fold for T76's block and INV-K2-1, and the battery and its kit cases for T76's kit S3 (T76 AC6). It also exports a recorded-run oracle, which the round-1b extend that writes T116's body cites for LV-06's pass, "STATE-PRES-1 holds on every compaction". T76 now also depends on T75a. T75a stamps no requirement id. Its worker opens D-T75a-1 for the state classes whose fact kinds are not yet stated, and D-T75a-2 for S4's paths and exit codes, empty at C0 for REC.2 by the operator's answer of 2026-11-20T17:55:17Z, "Empty at C0, for REC.2 (Recommended)". Its contract came from a scoped decompose-spec mode=extend and was reviewed in two fresh-context rounds, neither CLEAN, with round 2's four one-line fixes applied word for word; the reviews are in `docs/planning/reviews/2026-11-20_insert-T75a/`.
- 2026-11-20T22:02:25Z — inserted T76a (`077a_T76a__summariser-role-and-compaction-charging.md`) after T76 and before T77, splitting T76 at the summariser seam. T76's plan check sized it at about 2,305 changed lines raw, about 3,230 with the build's 40% margin, against its 1,030-line budget read at 1.75 times (about 1,800), and the coordinator accepted the cut it proposed (T76 ruling 1, 2026-11-20). T76 keeps the state block with its budgets and knobs, overflow moved to bound handles, `stateCarrier` as a research-only knob, INV-K2-1 and INV-K2-2, STATE-PRES-1 at the kit's S3 on the real block over `summarize-oldest`'s eviction mode, the kit's S0 to S4 and its docs page; by the same ruling, `handles` in `heniochos/context/compaction-recorded@1` widens from 1 to 10 at T76 (contracts 0.30.4, additive). T76 builds the kit's S3 grid with a component list and a stub list as inputs, and makes the state block excludable from a request by an option its ADR names. T76a takes T76's deliverables 1 and 2, AC1 to AC3, AC9's INJ-06b and INJ-10m, those rows' AC8 legs and AC6's four summariser-stub cells: `summarize-oldest`'s summariser mode (a request without instruction files or the previous state block, the template, the output cap, one repair nudge, the recorded fallback to eviction, and the update rule), compaction usage as its own line, a summariser call charged to model calls, tokens and cost but not to steps, and the four stub cells on T76's grid. A refused summariser reservation is recorded with `model: { role }`, op `evict` and no `summary` member, with an ADR and no contracts change. T76a changes no landed body, schema or kind table; if it would need to, its worker stops and returns to the coordinator. The index keeps REQ-KRN-523, REQ-KRN-524, REQ-KRN-529 and REQ-KRN-557 at T76; T76a stamps them, and the four reqindex warnings fall on T76a's file. T76 stamps REQ-KRN-539, whose per-stub clause T76a meets. T84, which names T76 as the source of the summariser, now also depends on T76a. The summariser's composition half is T94's, by a dated note on D-T75-3 at T76a's close. Its contract came from a scoped decompose-spec mode=extend and was reviewed in two fresh-context rounds, clean on round 2, with that round's two advisories applied word for word; the reviews are in `docs/planning/reviews/2026-11-20_insert-T76a/`.
- 2026-11-21T01:49:35Z — inserted T77a (`078a_T77a__budget-warned-tripped-and-released-kinds.md`) after T77 and before T78, from the operator's answer 3 of 2026-11-20 ("Insert one ticket (Recommended)"; option text: "Add a spec amendment with requirements taken from K1's text, and a small inserted ticket before T94 in which budget emits all three kinds with stated bodies. It's drafted through the usual scoped extend, with fresh-context reviews."), received 2026-11-20T00:36:10Z. Spec Amendment 2 adds REQ-KRN-134, REQ-KRN-135 and REQ-KRN-136 (§5.3, new, C0, COMPOSED in existing LV-10 and LV-02 cells, no added run or cell; C0 953 → 956) and the C0 path record `a2-c0-paths.txt`. T77a makes the `budget` part's ExecutionGuard produce `budget.limit.warned` (a declared warn fraction, default 0.8), `budget.guard.tripped` and `budget.reservation.released` (the resume reconciliation) with stated, bounded bodies, kind-table fields and drafts, and its deliverable 0 moves the C0 path record, the regenerated registry cites and `custody.ts`'s spec cites to the amended spec. It is placed before T78, whose resume path calls the guard's reconciliation (D-T77a-1), and so before T94, which binds T67's notice reader to the produced warning (D-T67-3); no ticket from T69 to T77 binds these kinds. Amendment 2, `a2-c0-paths.txt` and this contract are one coordinator commit on T77's landed tip (A2 ruling 1); that tree is expected to fail `tooling/test/registry.test.mjs`, `tooling/test/evidence.test.mjs`, `tooling/test/release-gates.test.mjs` ("passes over the real tree"), `pnpm registry:check` (the same drift function) and the LV-11 checks `arch-121.registry-drift`, `plat-411.generated-drift` and `plat-401.coverage-join` until T77a's deliverable 0 lands, and T77a's own gate must be fully green. T78, T94, T103, T105, GATE-G1 and GATE-G2 carry dated notes, D-T36-6 a coordinator annotation, and the Identity pin moves to the Amendment 2 digest. The same amendment clarifies REQ-ARCH-109 under the operator's answer 1 of 2026-11-20 ("Allow in public prose (Recommended)"); the DOC.3 and DOC.4 notes are separate. The contract and the amendment came from a scoped decompose-spec mode=extend; the fresh-context reviews are in `docs/planning/reviews/2026-11-21_insert-T77a/`.
- 2026-11-25T13:27:51Z — inserted T78a (`079a_T78a__resume-unpark-methods-and-store-kill.md`) after T78 and before T79, splitting T78 at the engine and ledger-store seam. T78's plan check sized it at about 1,780 changed lines raw, about 2,490 with the build's 40% margin, against its 990-line budget read at 1.75 times (about 1,730) and the proceed line of about 2,080, and the coordinator accepted the cut it proposed (T78 ruling 1, 2026-11-25, as ruling 2 clarifies). T78 keeps the driver stops; re-fold and resume, with D-T77a-1's kernel half, park and the fork binding; stream recovery; in-doubt effects through recovery, with the `RunEnv.effects` path and the checkpoint conformance case; AC1 without its whole-tree clause, AC2 to AC4 and AC8's HOST-01v branch. It exports the kernel's resume and unpark entry points and its typed refusal of a resume on a closed run (ADR-260 decision 2). T78a takes T78's deliverable 5, deliverable 4's last clause, AC5, AC6, AC1's clause "a graph and static check finds no Harness-plane durable store", AC8's INJ-02p and INJ-02i branches, and those rows' AC7 legs. That is `runs/resume` and `runs/unpark` bound into `createEngine` on T77's registry and router, with receipts and `operationId` replay, over T78's exports; the SIGKILL with a commit group held open, in the ledger suite, through the SQLite store's existing fault hook, with T24's durability setting re-confirmed against REQ-POS-206 (gap MAP-HAR R-POS206); and the whole-tree graph and static check. T78a changes no landed body, schema or kind table, no kernel behaviour and no ledger store code; if it would need to, its worker stops and returns to the coordinator. `ledger.run.resumed@1` has no member for a resume's `operationId`, and `ledger.run.unparked@1` none for an unpark's `reason`: T78a's ADR records where each is kept at C0, for REC.2, and its worker adds a dated note to D-T77-4 that adds both to T94's `contracts` move (T78a ruling 0, point c). The index keeps REQ-ARCH-101, REQ-KRN-131, REQ-POS-206 and REQ-POS-405 at T78. T78a stamps REQ-POS-206 and REQ-POS-405 whole and REQ-KRN-131 and REQ-ARCH-101 as parts, T78 stamps those two rows' other parts, and the four reqindex warnings fall on T78a's file. T79, which names T78 as the source of `runs.resume` and `runs.unpark`, now also depends on T78a. Its contract came from a scoped decompose-spec mode=extend and was reviewed in five fresh-context rounds, none clean; round 5's exact-text fixes were applied word for word; the reviews are in `docs/planning/reviews/2026-11-25_insert-T78a/`.
- 2026-11-26T06:58:49Z — inserted T81a (`082a_T81a__instructions-kit-matrix-and-docs-page.md`) after T81 and before T82, splitting T81 at deliverable 5. T81's plan check sized it at about 2,400 changed lines raw, about 3,360 with the build's 40% margin, against its 1,190-line budget read at 1.75 times (about 2,085), and the coordinator accepted the cut it proposed (T81 ruling 1, 2026-11-25). T81 keeps deliverables 1 to 4 (frontmatter and identity; the admitted skill directory and disclosure; invocation and authority, with scripts as per-call `sandboxed-exec` effects; resources and the recheck), AC1 to AC5, AC8's LV-07 rows, the constructor, refusal codes, exports, the fixture YAML parser and the stand-ins, and states no `skill.*` kind. It writes its new case modules kit-ready (exported case arrays that import `@heniochos/instructions` by name and read no files at run time, with fixture bytes as TypeScript data modules) and names them in its ADR, which also records the stricter ASCII name reading for T81a's matrix. T81a takes T81's deliverable 5, with AC6, AC7 and AC8's CI rows: the `instructions` kit (S0 to S4) on T19's runner, run through CI-11a's child, over T53's, T80's and T81's cases, with its kit test; a hand-rolled adopter that adopts the instruction part and the skill part each alone through their minimal ports, with no model or remote memory; T53's `test/cases.ts` and T80's `test/trust-cases.ts` moved off `../src` imports and the reads the kit's child cannot reach, with every case id and check unchanged; the revisioned Agent Skills conformance matrix, whose normative-prose column cites the pin (`standards-pins.csv` line 7) and quotes none of it, and whose reference-validator column cites K5 F1's reading of `skills-ref` at the pin, as design, and claims no validator conformance, shipped in the packed tarball; and the docs page, the package README, with every claim qualified by its evidence layer, a residual matrix for REQ-KRN-736's six claim classes, and its test. `instructions` is a next-adoption-tier part, so, as for `tools` and `context`, the adopter is `test/adopter.ts`, shown on the page, and its `examples/index.csv` row stays planned. T81a changes no landed `src` behaviour, body, schema or kind table, and no `contracts` surface; if it would need to, its worker stops and returns to the coordinator. The index keeps REQ-KRN-700, REQ-KRN-706 and REQ-KRN-736 at T81; T81a stamps them whole, T81 does not, and the three reqindex warnings fall on T81a's file. T106, which names T81 as a kit-owning ticket, and the skeleton T119, whose LV-13 leg carries REQ-KRN-706 and REQ-KRN-736, now also depend on T81a, by dated notes. Its contract came from a scoped decompose-spec mode=extend and was reviewed in two fresh-context rounds, clean on round 2, whose exact-text advisories were applied word for word; the reviews are in `docs/planning/reviews/2026-11-26_insert-T81a/`.
- 2026-11-26T16:12:59Z — inserted T82a (`083a_T82a__macos-sessions-and-tools-mcp-kit.md`) after T82 and before T83, splitting T82 at the process-placement seam. T82's plan check sized it at about 2,755 changed lines raw against its 1,100-line budget read at 1.75 times (about 1,925), and the coordinator accepted the cut it proposed, with its option (b), an additive `contracts` session seam beside `ExecHandle`, `InteractiveExec` (T82 ruling 1, 2026-11-26). T82 keeps deliverables 1 to 4 and 6; deliverable 5's in-client rules (the environment allowlist, no keystore path and no key material, destination-bound `secret.use`, the header-annotation exclusion, and the in-client refusal of a profile the sandbox seam cannot enforce); the session seam (start, stdin write, streamed stdout and stderr, exit and kill) with a test-only child-process stand-in; the `tools` registry change for admitted servers; AC1 to AC4, AC6, AC5's in-client clauses and AC8's LV-07 rows. T82a takes deliverable 5's backend half, AC5's real-sandbox clauses, deliverable 7 and AC7, and AC8's CI row. That is: the macOS backend's implementation of the seam, a stdin pipe and streamed output under the placement's compiled profile, with the one-shot command's checks, fence and teardown and `spawn.ts` still the only process starter; the seam's pass-through in the sandbox core's handle, as one new member or exported function, behind every check a command passes, with `SandboxHandle.start` and REQ-SEC-500's background start left as they are and `sandbox` at 0.5.0 if the gate sizes it major; a stub stdio MCP server through T82's client under the real macOS backend, in `tooling/test/` over the built packages, with its environment, credentials, network and keystore checks, and a profile the real backend cannot enforce refused at admission by its probe; the `tools-mcp` module of the `tools` part's kit (S0–S4) in `packages/tools-mcp/test/kit.ts`, as the model part's kit lives in `model-aisdk`, with no `tools` → `tools-mcp` edge; krn-221 running every member's kit of a part (`tooling/kits/standalone.mjs:414` ran only the first); and the packed set with its third-party closure in a fresh box offline, seeded only from the worktree's own install and never fetched, which T1's empty-cache harness cannot do, in T72's and T74's landed form (each closure root linked by realpath, no installer) or an installer fallback, with the hand-rolled loop run there. T82a changes no `contracts` surface, no `tools` or `tools-mcp` `src` behaviour, and no body, schema or kind table; if it would need to, its worker stops and returns to the coordinator. The index keeps REQ-KRN-405, REQ-SEC-300, REQ-SEC-338 and REQ-KRN-441 at T82. T82a stamps REQ-KRN-405 whole and the other three as parts, T82 stamps their in-client parts, and the four reqindex warnings fall on T82a's file. By the operator's answer of 2026-11-26 (addendum 14, item 21, "Read it as the compute seams (Recommended)"), an `ExecHandle` plus the additive `InteractiveExec` meets REQ-KRN-405's "with only an `ExecHandle`", a C0 reading that T82's and T82a's ADRs record for REC.2. The skeleton T108, whose Linux backend mirrors T61's, carries a dated note. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; round 2's exact-text fixes were applied word for word, checked by a word diff; the reviews are in `docs/planning/reviews/2026-11-26_insert-T82a/`.
- 2026-11-26T21:51:19Z — inserted T82b (`083b_T82b__context-kit-s3-shards.md`) after T82a and before T83, at the operator's request: addendum 15, item 22, received 2026-11-26T15:42:39.130Z, "Raise to 600 s, then speed it up (Recommended)", whose option scheduled "a small tooling ticket, after T82a, that runs the context kit's slow stage across several child processes, so its time stops growing with load"; and addendum 16, item 23, received 2026-11-26T19:52:28.030Z, "Shards only, about 2× (Recommended)", which corrects addendum 15's "so its time stops growing with load". The unchanged context kit blocked the gates of T79, T81 and T82 by time: its CI-11a child passed its 180 s cap, its summarising grid case passed 120 s, and `kit.test.ts`'s one case passed 300 s (343,692 ms on v24 at load 55 to 60), so T82's ruling 3 raised that case to 600 s (ADR-271). T82b first profiles the kit per case. Then `packages/context/test/kit.ts` declares its S3 owner scenarios in shards by case id, with the summarising grid case alone. T19's runner in testkit runs one shard alone and takes shard results run elsewhere, as S0 and S1 are taken (ADR-101): a shard returns its assertions before quarantine and its namespace and envelope findings, the run that takes them applies the dated records at its own instant, the merged report equals the unsharded one but for `at` and `runtime`, and a shard with no result is not-run, never a pass (testkit 0.10.0). CI-11a's `runKit` runs one kit file's shards in concurrent children, at most 3 at once, then its main child, under one `KIT_CHILD_TIMEOUT_MS` deadline for that kit, with S2's probe over every child and each crashed child named by ADR-266's fields; it keeps no per-part state, so T82c can run every member kit of a part through it. The package suite splits `kit.test.ts` into a main case and one file per shard, which vitest's bounded pool runs as separate processes. Every case, case id, verdict and report shape is kept, and no bound moves; restoring the 300 s bound or the kit cap is left to the coordinator and the operator. T82b changes no `context` `src`, body, schema or kind table, no `contracts`, no dependency and nothing of T37a's split; if it would need to, its worker stops and returns to the coordinator. Its gain is about 2× (addendum 16), bounded by the largest case, about half the kit, and the time still grows with load. It stamps no requirement id. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds, clean on round 2; round 2's exact-text advisories were applied word for word, checked by a word diff; the reviews are in `docs/planning/reviews/2026-11-26_insert-T82b/`.
- 2026-11-26T23:58:24Z — inserted T82c (`083c_T82c__tools-mcp-kit-and-packed-loop.md`) after T82b and before T83, splitting T82a at its own fallback seam, between its deliverables 1 to 3 and 4 to 6. T82a's plan check sized it at about 1,860 changed lines raw against its 800-line budget read at 1.75 times (about 1,400), and the coordinator accepted the cut it proposed (T82a worker ruling 1, 2026-11-26). T82a keeps its deliverables 1 to 3 (the macOS backend's session, the sandbox core's pass-through and the real-sandbox test), AC1 to AC3, AC7, AC10 for its own points and AC11, AC8's times for its own cases and the real-sandbox test, AC9's LV-07 rows, and REQ-SEC-300, REQ-SEC-338 and REQ-KRN-441 as parts. T82c takes T82a's deliverables 4 to 6, AC4 to AC6, AC8's kit, krn-221 and packed-test times, AC9's CI-11a row, AC10's kit, krn-221, offline-form and last points, and REQ-KRN-405 whole. That is: the `tools-mcp` module of the `tools` part's kit (S0–S4) over an in-memory session and server, constructed through T82's `connectServer` from the client's seams at the top level, with each refusal thrown typed with a path (T82's pathless `seam_missing` given `["deps", <seam>]`), its own S3 cases because T82's tests start real processes and export no case list, and an S2 adopter that makes its one MCP call through intake and `dispatch` with its own decision port, since the bare loop's fixture permits only `exec`; testkit's plain-library environment trap no longer counting a read by Node's own ESM loader on a dynamic `import()`, with testkit at the next minor after T82b's and the client library loaded before S2, so that S2 checks the client's real construction; krn-221 running every member kit of a part, one after another, through `runKit` as T82b leaves it, each kit possibly sharded; and the packed set with its third-party closure in a fresh box offline, in T72's and T74's landed form or T82a's installer fallback, with the hand-rolled loop run there and T82a's stop rule. T82c changes no `contracts` surface, no `tools`, `tools-mcp` or `sandbox` `src` behaviour, no body, schema or kind table, and nothing of T82a's session or T82b's `runKit`; if it would need to, its worker stops and returns to the coordinator. The index keeps REQ-KRN-405 at T82. T82c stamps it whole, T82a's frozen contract still lists it, and the reqindex warning falls on both files. T82's and T82a's contracts and D-T82-5 carry dated notes. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds, clean on round 2; round 2's exact-text advisories were applied word for word, checked by a word diff; the reviews are in `docs/planning/reviews/2026-11-26_insert-T82c/`.
- 2026-11-27T04:54:58Z — inserted T85a (`086a_T85a__deployment-kit-docs-and-transcript-template.md`) after T85 and before T86, splitting T85 at the core and kit seam. T85's plan check sized it at about 1,560 changed lines raw, about 2,500 with its 60% margin, against its 650-line budget read at 1.75 times (about 1,140), and the coordinator accepted the cut it proposed (T85 ruling 1, 2026-11-27). T85 keeps deliverables 1 to 3 (the `deployment` package scaffold; `validate` over a typed `heniochos/deployment@1` profile, with typed issues and the C0 refusals; the L5 §5.1 layout from an injected home and platform; the supervisor's start order custody → store → engine, its custody gate, its degraded state and `drain`), AC1 to AC3, AC6's rows for REQ-PLAT-300, -310 and -323, and AC7, ADR-279 (A-12 and SD-017); it stamps REQ-PLAT-300, REQ-PLAT-310 and REQ-PLAT-323 whole and REQ-PLAT-325 as a part (the package, the graph row and the supervisor). It landed its fake ports as kit-ready test modules, `test/fakes.ts` and `test/fixtures/profiles.fixture.ts`, named in ADR-279, and wrote no kit; D-T85-3 gives the production host port, which reads the platform and the real home, to T94. T85a takes T85's deliverable 4, AC4, AC5 (with REQ-PLAT-324's `release-gate` report), and AC6's row for REQ-PLAT-325's CI-11a kit stage: the `deployment` kit for part `platform` on T19's runner, S0–S4 (T85's contract named S0–S2; T85a ruling 0 adds S4 so that the part can read passed and krn-221 can pass at T106), built through `createDeploymentSupervisor` with S3 the runner's obligatory cases and S4 a knob case per configuration key, each failing `knob-inert` against a construction that ignores its key; a hand-rolled adopter on the bare loop through T85's fake ports; a loop over the supervisor from the packed `contracts`, `deployment` and `testkit` tarballs, offline, in T72's, T74's and T82c's form, with T85's fake modules under type stripping; the indexed example `examples/platform/local.ts`, with the `platform` row of `examples/index.csv` landed; the docs page, the package README, with evidence-layer claims, the owed legs, no deployment-scope claim (HUMAN-H10), and its test; the topology-transcript template, with its five sections and an unverified-cells list, reported `release-gate`; and a source scan and census showing that nothing reads the real home. T85a changes no `deployment` `src` behaviour and no `contracts` surface; if it would need to, its worker stops and returns to the coordinator. The index keeps REQ-PLAT-324 and REQ-PLAT-325 at T85; T85a stamps REQ-PLAT-324 whole and REQ-PLAT-325 as a part, T85 does not stamp REQ-PLAT-324, and the two reqindex warnings fall on T85a's file. No later contract names T85 as the source of these items, so only T85's contract carries a dated note. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; round 2's exact-text fixes were applied word for word, checked by a word diff; the reviews are in `docs/planning/reviews/2026-11-27_insert-T85a/`.
- 2026-11-27T08:53:23Z — inserted T87a (`088a_T87a__verdict-records-and-kernel-binding.md`) after T87 and before T88, splitting T87 at the record-and-bind seam. T87's plan check sized it at about 2,630 changed lines raw, about 4,200 with its 60% margin, against its 1,090-line budget read at 1.75 times (about 1,910). Its proposed cut, the kernel's binding and D-T75a-1's fold (about 460), left about 2,170, still over, so the coordinator cut deeper and moved deliverable 5's recording too (about 330), leaving about 1,840 (T87 ruling 1, 2026-11-27). T87 landed at 1d72fd4 (PR #106; about 2,680 lines) with deliverables 1 to 3 (the task contract's C0 slice and the shared record; the pass rule and the block, retry or escalate policy; the test-command validator through `EffectGate.run` under its own decision context and sandbox), deliverable 4's verify side, deliverable 6's kit-ready cases (`VERIFY_CASES`), AC1 to AC3, AC4's gate-side clauses, AC6's rows for REQ-KRN-600, -608, -609, -610 and -618 (D-T87-1), and AC7, ADR-282 (SD-140). ADR-282 names the additive seam in `contracts` `./harness`, `FinishCandidate`, `CompletionToken`, `CompletionDecision` (`allow`, `retry`, `escalate`, `block` and `exhausted`, each with `feedback` and `drafts`) and `CompletionGate {required, beforeFinish, admit}`, with `verify`'s `createCompletionGate`, and states no kind. T87a takes deliverable 5, deliverable 4's kernel half, AC5, AC4's kernel-side clauses and AC6's rows for REQ-KRN-621, REQ-KRN-132 and REQ-POS-110 and for both parts of REQ-KRN-612, -613, -617 and REQ-SCOPE-311, with D-T75a-1's fold (D-T87-3). It states the bounded kinds `verify.requirement.verdict` and `verify.task.verdict` (their bodies in `contracts`, additive; `kind-fields.json` entries; a `STATED_DRAFTS` draft each), and `verify`'s gate fills each decision's `drafts` with their builders' output, no other decision field changing. The token binds the head after the gate's own validation records, because the run's effect gate commits the validation's records on the subject run and `admit` compares heads exactly (review 1's finding 1, T87a ruling 2, 2026-11-27). The kernel commits `drafts` under producer `verify`, in the terminal's group for `allow`, `block` and `exhausted` and first for `retry` and `escalate` (ADR-282 decision 2), so `Observation.validations` holds only records rebuilt from committed verdicts. It holds the refusal of a verification append to a terminal subject run by test, with no `ledger` change. `deps.completion` is a per-run factory typed by `contracts` alone, with no `verify` edge on the kernel's graph row, and `{ part: "verify" }` joins `KERNEL_PRODUCERS`. A declared validator is admitted only with the gate bound. `beforeFinish` runs at both C0 completion paths and `admit` immediately before the terminal. `block` ends `failed/<reason>`, `exhausted` ends with its own `budget_exhausted`, `escalate` closes the turn `awaiting_input`, and the existing `completed` verification summary carries `allow`'s `verification`. INJ-10j's tool removal reads as `exhausted` ending in `budget_exhausted` (SR-11, POS-401 → KRN-120; ADR-225:32; a coordinator reading for REC.2, which the operator may override). C0 scores are offline only, in a run separate from the subject, keyed by the judged run and step, over T86's records, with no live sampling path (T91 keeps the scoring-run shape, SD-161). A kernel-run harness in `tooling/test/` carries the memory-store clauses, the offline-score test and a seam check with T87's own gate. `context`'s task-state fold fills S6 from the verdict kind, with STATE-PRES-1's S6 check converted in its own commit and `task-state@1` kept (T87a ruling 0). T87a changes nothing in `contracts`' seam, no `ledger`, `evals` or `budget` `src`, and no terminal-outcome body; if it would need to, its worker stops and returns to the coordinator. The index keeps all seven ids at T87; T87a stamps REQ-KRN-621, REQ-KRN-132 and REQ-POS-110 whole and the other four as parts, T87 does not stamp the first three, and the seven reqindex warnings fall on T87a's file. T88, whose `verify-retry` declares validators and decides on `Observation.validations`, and T89, whose `verify` kit runs `VERIFY_CASES`, now also depend on T87a, by dated notes; T87's contract carries a note, and T105's carries one for INJ-10j's reading. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; round 2's exact-text fixes were applied word for word, checked by a word diff; the reviews are in `docs/planning/reviews/2026-11-27_insert-T87a/`.
- 2026-11-27T17:47:32Z — inserted T89a (`090a_T89a__protected-oracle-custody-and-docs-page.md`) after T89 and before T90, splitting T89 at the isolation-and-custody seam. T89's plan check sized it at about 2,410 changed lines raw, about 3,860 with its 60% margin, against its 900-line budget read at 1.75 times (about 1,575), and the coordinator accepted the cut it proposed, which left T89 about 1,330 (T89 ruling 1, 2026-11-27). T89 landed at 1500871 (PR #109; about 2,110 lines) with deliverables 1, 2 and 5 (rounds, attempts and the deadline read back from the run's record through an injected history reader, `foldAttempts`; an attempt in doubt held with its identity and no verdict until an authoritative resolution, with the SIGKILL crash fixture; no validation or allow while a principal's approval is pending), deliverable 6's `ORACLE_CONTROLS` and `checkControl` with the positive, negative, stale and semantic-output controls and finite recovery, and deliverable 7's kit (`construct` and `kit` on T19's runner, S0–S4, S3 running `VERIFY_CASES` with `INTEGRITY_CASES`, the `sandboxed-exec` path over a stand-in placement, and the bare-loop adopter), AC1, AC2, AC5, AC6's other controls, AC7's kit half, AC8's rows for REQ-KRN-616, -619 and -630 and REQ-KRN-632's T89 part (D-T89-1 to -4), and AC9, ADR-285, whose decision 8 names the seam. T89a takes deliverables 3 and 4, deliverable 6's tampered-evidence and outside-the-executor controls, deliverable 7's docs page and the kit's protected cases, AC3, AC4, AC6's two controls, AC7's docs half, and AC8's rows for REQ-KRN-628, -629 and REQ-KRN-632's moved part (D-T89-8). A test command may declare protected entries, the oracle's code and expectations as workspace paths with digests under a declared root, inside its configuration and so its identity. Such strong verification is opt-in (the tamper case's fixture declares the entries, T100's; the composition binds the seam, T94's). Through a seam `verify` declares over `contracts`' `SandboxProfile`, `SandboxCapabilities` and `ProbeReport`, it checks that the subject's and the oracle's admitted placements are distinct, probed under those profiles with `fsWrite` enforced, carry no extension, and deny writes to every entry, and that each entry is a file, never a link; otherwise it refuses `oracle_unprotected`, a part-local not-run code, before any budget or dispatch. A changed entry reads `evidence_tampered` before dispatch, and `evidence_tampered` or the gate's unchanged `evidence_stale` after a judged attempt; a held attempt stays held, and nothing is allowed. Captured verification content is keyed in the test command's declared custody scope, at C0 the run's erasure scope under the separately injected custody port (T89a ruling 0, point 1: a per-verification scope would need a `ledger` change, a reading for REC.2), and none of it reaches a draft or a reason in plaintext. Tooling tests show the protection through real `/usr/bin/sandbox-exec` on the macOS backend, under profiles `compileAuthority` compiled, with the subject's refused edit recorded by a real effect gate's settle over the run's writer; and the custody over the built SQLite store and the real keystore: the byte scan, `scope_not_current`, `erased` after T83's erase, and plaintext only through T70's `plaintext: true` decision. The two controls join `ORACLE_CONTROLS` with no T89 entry changed, each with a `SUBJECTS` entry in T89's oracle-controls case; the protected cases join `VERIFY_CASES`; and `packages/verify/README.md` is the part's docs page, with its test. T89a states no kind and changes nothing in `contracts`, `kernel`, `ledger`, `keystore`, `authority`, `sandbox` or `effects` `src`, no dependency and no graph edge, and not how a held attempt or a bound decides; if it would need to, its worker stops and returns to the coordinator. The index keeps all three ids at T89; T89a stamps REQ-KRN-629 whole and the other two as parts, T89 does not stamp REQ-KRN-629, and the three reqindex warnings fall on T89a's file. T91, whose protected instruments sit beside the protected-oracle rule, now also depends on T89a, by a dated note; T89's contract carries a note, and D-T79-4 a coordinator note that routes HOST-01b's REQ-KRN-629 here. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; round 2's exact-text fixes were applied word for word, checked by a word diff; the reviews are in `docs/planning/reviews/2026-11-27_insert-T89a/`.
- 2026-11-27T21:43:39Z — inserted T90a (`091a_T90a__restore-any-command-path.md`) after T90 and before T90b and T91, as the operator's fix for D-T88-5, not a split. The operator answered the coordinator's question on the C0 strategies' command path with "Restore K1's `any` (Recommended)" (2026-11-27; addendum 17, item 24, of the gitignored record `docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt`). K1 declares a strategy's tools requirement as `none`, `any` or `exec`, probes only `exec` at admission (K1:509) and has `tool-loop` declare `any` (K1:550). T13 spelled `any` as `non-exec`, because a T11 guard refused the word `any` in the generated types (ADR-071), and the kernel gives a permit's `ExecHandle` only to an `exec` strategy (ADR-221). So T88's `toolLoop` and `verifyRetry` could never run a command, and T93's default coding definition had no command path. T90a first converts the T11 guard to refuse an `any` type and admit the literal. It then adds `any` to `StrategyDeclaration.requires.tools` in `contracts`, additive in its values, with `non-exec` kept and deprecated through T2's record (`HENIOCHOS_DEP_0001`, the build's first deprecation). The semver gate runs on that additive form first, and if every form sizes major `contracts` takes the breaking move (0.33.0 with every peer range), each form recorded in the ADR. The kernel judges an `any` run by ADR-221's probe rule for `exec`, with no refusal at admission. Under a probe above `none`, a permit carries the run's `ExecHandle`. Otherwise the run's first call that needs the handle (a named command, or an `exec`, `fs.read` or `fs.write` requirement) ends it `refused/enforcement_unavailable` by `sandbox`, cause `infrastructure`, before the call is decided (K1:375; row 25). A resumed `any` run reads its placements' probe reports through one optional `ResumeBinding` member, which T94 binds, and fails closed without it. `exec`, `non-exec` and `none` keep their behaviour. `toolLoop` and `verifyRetry` declare `any` at version 0.1.0, with `kernel.strategy.bound`, the knob hash, the fixtures and the kit unchanged. A tooling test runs `verifyRetry` around `toolLoop` through a command under the sandbox fake, built by an exported helper, `commandWorld` in `tooling/test/kernel-run.mjs`, over T90's `createKernelFromAssembly`, which T90b extends. The completion gate's raw `env.exec` is unchanged, a REC.2 reading. One ADR amends ADR-221 and ADR-284 and supersedes ADR-071's spelling. T90a stamps no requirement id, and changes no kind, no graph edge and nothing in `ledger`, `authority`, `sandbox`, `effects`, `verify`, `tools` or `testkit` `src`; if it would need to, its worker stops and returns to the coordinator. T93's, T94's and T102's contracts carry dated notes, and D-T88-5 a coordinator note that routes it here. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; round 2's exact-text fixes were applied word for word, checked by a word diff; the reviews are in `docs/planning/reviews/2026-11-27_insert-T90a/`.
- 2026-11-27T21:43:39Z — inserted T90b (`091b_T90b__acceptance-fixtures-and-vector-index-check.md`) after T90a and before T91, splitting T90 at the seam between the composition closure and the acceptance records. T90's plan check sized it at about 1,765 changed lines raw, about 2,820 with its 60% margin, against its 880-line budget read at 1.75 times (about 1,540), and the coordinator accepted the cut it proposed, which left T90 about 1,095 (T90 ruling 1, 2026-11-27). The ruling named the insert T90b, because T90a, at row 91a, is the operator's fix for D-T88-5 (operator decisions addendum 17, "Restore K1's `any` (Recommended)"); so T90b's coding run binds the real `any` strategies, and no test-only `exec` strategy is written. T90 landed at 44fcfa0 (PR #111; about 1,642 lines) with deliverables 1 and 2: `createKernelFromAssembly(binding, assembly, deps)` over T12's `PlanBinding`, whose `AssemblyDeps` add `definition`, `producers` and `opened(writer)` and pass `completion` through; the five part binders (`contextFromAssembly`, `toolsFromAssembly`, `withRequestChain`, `validatorsFromAssembly` and `instructionsFromAssembly`); the static side-effect and `Assembly`-only check; the kernel's census with its missing-binder mutants, run as `census.run(compose)`; and the kernel docs page's binder section. It also kept REQ-DX-146 whole, AC1, AC2, AC8, AC6's REQ-DX-146 row (D-T90-1), the D-T51-5 close and the D-T87a-6 and D-T89-5 notes. ADR-287 names the seam, and D-T90-2 the items moved. T90b takes deliverables 3 and 4, AC3, AC4, AC5, AC7 and AC6's rows for REQ-KRN-129, REQ-KRN-446 and REQ-POS-1308, all three whole. Over the built packages in `tooling/test/`, a coding-run harness extends T90a's exported helper `commandWorld` (`tooling/test/kernel-run.mjs`), and every fixture kernel is built only through `createKernelFromAssembly` from one compose-assembled `Assembly` (T90b ruling 0, points 1 and 2). It has budget's real guard; testkit's scripted model and sandbox fake, admitted under a `full` probe, so T90a's rule offers the handle; a tools plane over the built-ins, adapted to the run's effect gate, which commits the kernel's decision and never a second one; and T82's stdio stub server as a local child. The run's `producers` gain `effects`, and `tools` per D-T82-4. One coding case under `tool-loop` ends with its typed terminal and one eval scored into a separate run, and a step ceiling of 1 ends `budget_exhausted`. T90a's helper's run, `verify-retry` around `tool-loop` with the real gate, edits and tests a repository through the built-ins. It records the negotiated MCP revision in `tools.mcp.connected` and in the effect's tool version, and ends one `shell` call on a hard timeout stop: a small `toolCallMs`, a small grace, and no cooperative stop passed to the command, so the kill reaches only its own command. Every outcome is typed on the ledger. A new LV-11 check fails on a vector-index package in a C0 package's manifest or lock runtime closure, or on a vector-index module, with no exception path at C0 and the conservative reading of "over code" (ruling 0, point 4). Its three seeds sit only in per-test temporary copies. REQ-KRN-446's Linux half is a row for T120 (LV-12), reported `platform-held` unless Linux is claimed, keyed apart from the requirement's own exit status. T90b writes no package source, kind, dependency or graph edge and moves no version; if it would need to, its worker stops and returns to the coordinator. The index keeps all three ids at T90; T90b stamps them whole, T90 did not stamp them, and the three reqindex warnings fall on T90b's file. T90b closes D-T90-2, and T90's contract carries a note. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; the reviews are in `docs/planning/reviews/2026-11-27_insert-T90b/`.
- 2026-11-28T02:15:38Z — inserted T92a (`093a_T92a__evals-kit-docs-and-adoption-example.md`) after T92 and before T93, splitting T92 at the producer/consumer seam. T92's plan check sized it at about 2,100 changed lines raw, about 3,360 with its 60% margin, against its 1,100-line budget read at 1.75 times (about 1,925), and the coordinator accepted the first cut it proposed, which left T92 about 1,360, over the alternative that kept the full kit, about 1,700, because recent tickets ran 17–90% over their plan checks (T92 ruling 1, 2026-11-28). T92 landed at 5c9ab0b (PR #115; about 2,398 lines) with deliverables 1 to 3 (the `local-task` runner, `createLocalTaskRunner`: K replicates per case, trial identities, the subject through the injected Engine, bound only at the first subject start (T92 ruling 2), the seal before scoring, re-runs by cause, the final attempt scored by `createScoringRuns`, and the aggregate recomputed from the stored score records; the identity record `heniochos/evals/identity-closure@1`, built by `identityClosure` and checked by `checkIdentityClosure`, named after E4 §3.2's "identity closure" because the glossary lint refuses a bare "manifest"; and dataset custody, the task keyed from its first write or refused `task_not_in_custody`), `RUNNER_CASES` and `IDENTITY_CASES` kit-ready over the fakes of `test/runner-support.ts`, run in S3 of T86's partial kit with T86's and T91's cases, the AC3 tooling test, AC1 to AC3, AC5's LV-01 rows (D-T92-1) and AC6, ADR-291, whose decision 10 names the seam; krn-221 then still read `evals` blocked, `plan-not-kernel-free`. T92a takes T92's deliverable 4's kit stages S2, S4 and S6, its docs page and its full adoption example, D-T86-2's close, AC4, and AC5's rows for the parts of REQ-ARCH-1501 and REQ-EVAL-501 that AC4 holds (D-T92-4). The `evals` kit, on T19's runner, constructs `createLocalTaskRunner` (T92a ruling 0) and keeps T86's three measurement refusals by name as an S3 case. S2 adopts the runner on testkit's bare loop through T92's fakes, failing the loop unless the trials, one recorded outcome per trial and scorer, the seal, the separate scoring runs, the recomputed aggregate and the identity closure hold. S3 runs the four kit-ready case lists by name. S4 holds a knob case for each of the six configuration keys, `runner`'s observed as the refusal of its second value, each failing when the construction ignores its key. S6 is bound to LV-01 as `lv01.` scenarios that read the leg's own `KitContext`, scoring the leg's run through its sandboxed-verifier scorer, and reads not-run offline; the runner's and the identity closure's live evidence is T101's composed run. `examples/evals/local-task.ts` runs the runner over a hand-rolled engine, custody stand-in, store and verifier placement with no kernel, testkit, keystore or `node:` import, from the indexed `examples/evals/score.ts`, and the `evals` row stays `contracts;evals`. `packages/evals/README.md` is the docs page for the whole part, with evidence-layer claims no higher than `fixture-verified`, the owed legs, the glossary lint and the published-text scan, and its test. Once T92a lands, krn-221 reads `evals` blocked only by S6's `live-leg-not-run`, with S0–S4 passed and a digest-bound plan, and arch-901 and R9 read pass. D-T86-2 and D-T92-4 close under the DEFERRALS date rule: a flip waits for a UTC date later than any the row holds. T92a changes no `evals` `src`, no export, no `contracts` surface and no graph edge; if it would need to, its worker stops and returns to the coordinator. The index keeps all three of T92's ids at T92; T92a stamps REQ-ARCH-1501 and REQ-EVAL-501 as parts, and the two reqindex warnings fall on T92a's file. No later contract names T92 as the source of the kit, the docs page or the example, so only T92's contract carries a dated note; D-T86-2 and D-T92-4 already route their items to T92a through T92's own records, and D-T91-5's kit item T92 met. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; the reviews are in `docs/planning/reviews/2026-11-28_insert-T92a/`.
- 2026-11-28T04:40:30Z — inserted T93a (`094a_T93a__verification-binding-and-sdk-docs.md`) after T93 and before T94, splitting T93 at the consumer seam. T93's plan check sized it at about 1,395 changed lines raw, about 2,230 with its 60% margin, against its 650-line budget read at 1.75 times (about 1,140); its smaller cut, the docs section only, left about 1,235. The coordinator accepted the cut it proposed, which left T93 about 885 (T93 ruling 1, 2026-11-28). T93 landed at 17f9720 (PR #117; about 1,103 lines) with the `sdk` package and its edges, deliverable 1 (`referenceCodingDefinition` as data under `src/defaults/`, `RunSettings` with `default@1` and U2's compaction values, the debt records AD-U2-01 to -03 with their calibration obligations, and the overlays A1 and A3), deliverables 3 and 4, AC1, AC3, AC4, AC7, AC6's rows for REQ-DX-305, -307 and REQ-POS-508 (D-T93-1, D-T93-2), and the census invariant case. ADR-293 records the ruling's four readings (A2 does not ship at C0, D-T93-4; `minSavingsTokens` 1024 and `stateBlockBudgetTokens` 4096 are U2's own values, U2:169; the test argv sits outside the plan digest; krn-224 lists `sdk` in `details.pending`), and its decision 12 names the seam. T93a takes deliverable 2, deliverable 5, AC2, AC5 and AC6's row for REQ-DX-303 (D-T93-3). Its binding, under `src/defaults/`, derives the run's task contract from the definition's `verify.stopOn`, its `tests-pass` component and the task's test-command configuration, whose digest is the oracle's identity outside the plan digest, with `maxRounds` taken from `verifyRetry`'s resolved knob, so the task and the strategy agree by construction. U2:154's policies (`onFail` `retry`, `validator.onNotScorable` `block`) are stated once as data, cited to U2:154; a missing configuration, or one whose instance, version or policies differ, is refused. Its pairing function constructs verify's `createCompletionGate` before it returns the kernel's factory (T93a ruling 0), so a verified definition with its validator removed is refused `validator_missing`, a validator that is not the exact oracle `oracle_mismatch`, and an emptied required set `task_invalid`, each before any run; a composition's validator filler answers its `binding` before a run opens; the gate unbound is the kernel's own `unsupported_requirement`, held by the kernel's test; the A3 overlay is not refused. The conversation definition, `toolLoop` with no validator and no gate and distinct from A3 by identity, completes `{ required: false, status: "not-run" }` with reason `answered`, apart from a verified run's `{ required: true, status: "passed" }` with reason `submitted`. A tooling run test over T90a's `commandWorld`, through T90b's `codingWorld` with three additive options, shows both labels and a never-passing test ending in the gate's block rather than the strategy's give-up. `packages/sdk/README.md` is created with the default definition's section: its values and debt records read from the data, a snippet that compiles the definition, claims no higher than `fixture-verified` with the owed legs, the neutral phrase, the glossary lint and the published-text scan, and its test; T94 completes the page. D-T93-3 closes under the date rule, or is noted met, not flipped. T93a changes no export ADR-293 decision 12 names, no value of T93's definition, no `sdk` dependency, nothing under `contracts`, `compose`, `kernel`, `verify`, `strategies`, `budget` or `testkit`, no kind and no graph edge, and adds no census; if it would need to, its worker stops and returns to the coordinator. The index keeps REQ-DX-303 and REQ-DX-305 at T93; T93a stamps REQ-DX-303 whole and REQ-DX-305 as a part (its docs section), T93 did not stamp REQ-DX-303, and the two reqindex warnings fall on T93a's file. T93's and T94's contracts carry dated notes, and D-T87a-6 takes T93a's note at its close. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; the reviews are in `docs/planning/reviews/2026-11-28_insert-T93a/`.
- 2026-11-28T18:07:44Z — inserted T93b (`094b_T93b__code-identity-strategy-id.md`) after T93a and before T94, as the coordinator's routing of D-T78-3 before T94's START, not a split. `heniochos/code-identity@1` typed `strategy.id` with the generic id grammar, which admits no `#`, while every strategy binding is a component id that `kernel.strategy.bound@1` records (R4:286; ADR-161 decision 5). So a native run's takeover through T41's resumer committed a `ledger.run.resumed` that fails its own registered schema: the real stores record the resume facts as given, and the kernel suite's schema-checking ledger refuses the body `body_invalid` (ADR-260, Consequences). T93b gives the code identity's `strategy.id` `kernel.strategy.bound@1`'s grammar, `identifierPatterns.componentKind` at that body's bound, in place under `@1` (T93b ruling 0, points 1 and 4, which the operator's answers of 2026-11-28 settled, "Honest type, 0.34.0 (Recommended)" and "Edit @1 in place (Recommended)", operator decisions addendum 18): the two grammars are disjoint, no kernel run whose records all met their registered schemas could commit a takeover with a `strategy` member the old grammar admits, `contracts` is private and nothing is published, and an `@2` would add a second payload version of `ledger.run.resumed` that readers keep forever. The code identity's own schema and the four that embed it, the generated types, `ledger.run.resumed`'s derived cap and the API reports are regenerated. `contracts` moves to 0.34.0 as the semver gate sizes `CodeIdentity`'s changed type (T93b ruling 0, point 1; every peer range `^0.34.0`), and `ledger` to 0.16.0 for `LEASE_SCHEMAS`' pinned `ledger.run.resumed` digest. T41's fold and `checkCode` compare the id as an opaque string and do not change. T41's fixture strategy id `react` becomes a component id, and the kernel's stand-in records the full code identity. A tooling test over the built packages resumes a kernel run bound to T88's `toolLoop` through T41's `createResumer` over the real ledger, memory and SQLite. Its takeover commits the kernel's code identity, valid against the committed schemas, and a changed strategy binding is refused `resume_code_mismatch` with nothing appended. One ADR amends ADR-161 decision 5 and ADR-260. T93b stamps no requirement id. It changes no kind and no graph edge; no `ledger` source beyond that digest; no `effects` source unless its test shows the fold must change; and nothing in `kernel`, `strategies`, `compose`, `verify`, `budget`, `testkit` or `sdk` `src`. If it would need to, its worker stops and returns to the coordinator. T94's and T103's contracts carry dated notes, and D-T78-3 a coordinator note that routes it here. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; the reviews are in `docs/planning/reviews/2026-11-28_insert-T93b/`.
- 2026-11-29T19:27:24Z — inserted T94a (`095a_T94a__sidecar-entry-and-policy-reader.md`) after T94 and before T94b, the first of seven run-time inserts that split T94 at the seam between `sdk`'s static surface and its running composition. T94's plan check sized it at about 8,600 changed lines raw, about 13,800 with its 60% margin, against its 1,000-line budget read at 1.75 times (about 1,750), most of it the composed run's owed bindings, about 40 `DEFERRALS.md` rows. The coordinator accepted the eight-way cut it proposed: every slice is about 1,300 raw or less, and no two can merge and stay under the read budget (T94 ruling 1, 2026-11-28). T94 landed at e97e058 (PR ##120; about 1,213 lines) with what T94 ruling 2 (2026-11-28) left it: the namespace re-exports of row 52's C0 entry points and the assembly code, compiling through `toPlan` with budget's resolver and `production: true` (D-T76-3); the parts-direct against `sdk` equality of plan digest and run records; the no-mechanism check; AC5's digest half, three C0 digests sharing one `RunSettings` digest with the hand assembly; and the published component list. It also holds D-T93-4's and D-T26-1's readings, and REQ-KRN-231 whole, with REQ-DX-110 and REQ-DX-330 as parts. Ruling 2 moved the census, its mutants, the list-against-census check and krn-224's conversion to T94g, the instance producers to T94c, and the implementation digests to T94b. ADR-296 names the seam; T94 made no `contracts` change, and its D-T94 row routes every moved item by name. T94a takes deliverables 3 and 4, AC3, AC4 and AC8's ADRs for SD-182 and SD-200, with D-T32-5 and D-T59-5's hosting half. An executable entry outside `src/` runs T32's `serveCustody` and T59's `serveBroker` in one child of the orchestrator on its one IPC channel, their frames told apart by tag. It serves a fresh `serveBroker` each time one closes while the channel stands, so runs connect in turn, one listener at a time. A starter in `src/defaults/` forks it under the spawn-environment contract and returns the child, its pid, a loss signal and a stop (S4:314, :890; REQ-SEC-418). The broker's secret source is custody's read inside that process, an additive `keystore` export, with the env-import values the starter passes in by frame before the first `bind` answered as custody `env-import`, so no frame returns a value. Killing the child fails both ports closed: custody refuses `custody_unavailable` and zero-fills held keys; the broker client reads unavailable, `routeBase` refuses `egress_unavailable`, and the crash is recorded, with no fallback. A placement table names REQ-SEC-521's authority-bearing components, each in the orchestrator or the sidecar and none in a sandbox, held by static and run-time checks and by `custodyDenials` over every compiled profile. The per-run custody report is `secrets.bindings.bound` revision 2 (S4:491, :1007), in T66's form for a body revision: `bindings` at `minItems: 0` with a new bounded `contracts` source of at most two roots. egress's `bind` records it when given the report, an empty list included, so every composed run states it at admission; revision 1 is unchanged, and no kind is added. The policy-file reader is one exported function. It reads the operator and user policy files at the absolute paths its caller passes, JSON by `JSON.parse` as data or YAML through the injected `documents-yaml` parser. It returns the host's two layers for `createAuthority`, with each absent layer named. A malformed file is refused with a typed reason, a widening user file is refused at `admit` as D-T64a-1's widening cell, and a census shows that no part reads the file system or the environment for policy. T94c binds revision 2 to every composed run (T94a ruling 0, point 1, as ruling 1 amends it), with the broker's in-child leases and every binding to a run, D-T59-5's bindings half. T94a changes nothing T94's ADR names and no `LiveCoreComposition` field. It changes no `kernel`, `ledger`, `authority`, `budget`, `deployment`, `sandbox` or `documents-yaml` `src`; if it would need to, its worker stops and returns to the coordinator. The index keeps REQ-DX-110 at T94; T94a stamps it as a part (the sidecar entry and the policy reader), and its reqindex warning falls on T94a's file. T94's, T95's, T97's, T98's, T100's and T104's contracts carry dated notes. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds, under T94a rulings 0 and 1; the reviews are in `docs/planning/reviews/2026-11-29_insert-T94a/`.
- 2026-11-29T22:43:28Z — inserted T94b (`095b_T94b__live-core-assembly-and-start-order.md`) after T94a and before T94c, the second of T94's run-time inserts. T94's plan check sized it at about 8,600 changed lines raw, about 13,800 with its 60% margin, against its 1,000-line budget read at 1.75 times (about 1,750), most of it the composed run's owed bindings, about 40 rows at about 130 lines each. The coordinator accepted its eight-way cut (T94 ruling 1, 2026-11-28): T94 keeps `sdk`'s static surface, and T94a to T94g, at rows 95a to 95g, take the running composition in dependency order; T94c's ruling 0 (2026-11-29) cut T94c in three, so they are now T94a to T94i, at rows 95a to 95i. T94's second plan check found that the census cannot honestly pass at T94, and ruling 2 (2026-11-28) moved the census to T94i, the instance producers to T94c, and the computing of the implementation digests to this ticket's host port. T94 landed at e97e058 (#120; about 1,213 lines), and T94a landed at a671c8a (#121; see its line of 2026-11-29T19:27:24Z) with the custody+broker sidecar entry point and the policy-file reader. T94b takes T94's deliverable 2 and AC2 and AC8's SD-164 assembly clause, with the clauses of D-T85-3 and D-T61-4 its contract names. Under `sdk`'s `src/defaults/`, `createLiveCoreComposition` binds six of §3.2's seven fields to their kinds over public exports only: the in-process engine (`createEngine`), whose `EngineDeps` stay inputs until T94h (T94b ruling 0, item 2); the `anthropic-messages` model client over `model-aisdk`, whose credential is only the brokered handle `brokeredHandle` gives, so each call records `brokered`, and whose caller-given transport reaches only the broker's route base (ruling 0, item 3; `admitCredentialHandle` and every other credential handle are T94e's, T94a ruling 1, point 4 (d)); the macOS sandbox, built per run; one SQLite store per scope under `createLedger`; and T94a's sidecar as the custody child and the minimal broker, with the `anthropic-messages` preset on the model route. The `eval` field is T94i's whole, with T94 AC2's `eval` clause (ruling 0, item 1). Start-up runs through T85's `createDeploymentSupervisor` over the composition's four role ports: custody over T94a's `startCustodySidecar`, the store, the engine, and the host. No SQLite file is opened and no engine is created while custody is not ready. T94a's starter returns only the child, its pid, a loss signal and a stop. The keystore field is `createKeystore` with `custody: "sidecar"` over that child, and custody's generation and token check are this ticket's, through the keystore port's `mac`. The generation is new on every start, `recover`'s included, so after a restart a token of the earlier generation is refused `token_stale`. Run admission, keystore calls and this ticket's token checks go through the supervisor's gate, so custody's loss fails them closed `custody_unavailable`. `launch` calling `admit` and the engine's token checks are left with D-T85-3 for T94h. The production host port is the one `sdk` module that reads the platform, the home directory, the orchestrator's live environment, the macOS host facts and the installed release; the scan admits a file-system import there and in T94a's `readPolicyFiles` module only. It creates the layout's `data/` and `trust/`, the backend's `state` root and the temp parent, and it computes each owning package's implementation digest over its installed `dist/` in CI-11a's `subjectOf` line form. An unread package gets no digest, and its plan reads `identified: false`. Every test injects the port's readers over a per-test temporary root. The macOS backend's wiring builds each run's sandbox from the admission request: `read-only-workspace` for a `read-only` or `plan` run; the fence's recorder bound to the run's part sink; `macosFacts` as the platform; `takeImportedSecrets` before the supervisor starts, with the names as `importedSecrets` and the values passed as `startCustodySidecar`'s `options.imported`, before custody answers ready; the broker's keyed fingerprints; `spawnGuard` as the core's guard; and the roots and temp parent from the layout. These run on real `sandbox-exec` in T89a's tooling pattern, in a `tooling/test/` case. D-T61-4's imported-secret refusal through the admission seam goes to T94c, its fingerprint refusal to T94e, and its fence record read back by T39's `recover` to T94f. D-T46-7 and D-T48-3, which name T94 only in their notes, go to T94c, with D-T48-3's resumed-run clause to T94f, and D-T44-8 to T94d (T94b ruling 0, item 4, as T94c ruling 0 re-letters it). The `sandbox` field's `linux-helper` binding gets a kind H row for T109's round-1b extend. Each per-run seam the later inserts bind is a typed input, named in its ADR with its row and insert. T94b stamps REQ-DX-110 as a part, kept at T94 in the index, so the one reqindex warning falls on T94b's file. It changes no part's `src`, nothing under `contracts`, no graph edge, no lockfile and no export T94 or T94a lands; if it would need to, its worker stops and returns to the coordinator. The contracts of T95, T96, T97, T98, T99, T100 and T103 carry dated notes. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; the reviews are in `docs/planning/reviews/2026-11-29_insert-T94b/`.
- 2026-11-30T04:38:53Z — inserted T94c (`095c_T94c__composed-run-start-and-admission.md`) after T94b and before T94d, the third of T94's run-time inserts. T94 ruling 1 (2026-11-28) gave T94c the composed coding run's start, its thirteen rows about 1,300 raw; ruling 2 added the composed components' instance producers, the routing of D-T94-4 (2026-11-29) added the compaction filler, T94a's and T94b's rulings added the custody report on every composed run, the composed REQ-SEC-521 check, the credential handles, and D-T46-7, D-T48-3, D-T44-8 and D-T61-4's composed refusals, and the coordinator's ruling 1 for T94a's worker (2026-11-29) moved T94a's deliverable 4 and AC4, the custody report record, to T94c. Its drafter sized that scope at about 3,600 changed lines raw (about 3,100 to 4,100) against its 1,000-line budget read at 1.75 times (about 1,750). So the coordinator's ruling 0 for T94c (2026-11-29) cut it in three at the plane seams and re-lettered the four later inserts, none of them drafted, T94f to T94i (D-T94-1's dated note of 2026-11-30). The coordinator's ruling 0 for T94e (2026-11-29) then added T94j at row 95j, after T94i, for the broker's run-time gates. T94a landed at a671c8a (PR #121; about 2,230 lines; ADR-297, ADR-298) and T94b at 0d25cef (PR #122; about 2,720 lines; ADR-299), taking none of its cuts. T94c keeps the run's start up to its command path. compose admits `context/compact@1`'s strategy objects because the catalogue's slot contract names a chain slot's filler form, so the catalogue stays the one source of slot shapes; the stage chains `model/request` and `tools/args` still refuse a non-function filler (K7:242–246; REQ-KRN-516, REQ-KRN-522). That is `SlotContract`'s new optional member, `heniochos/slot-contract@1` edited in place, and `contracts` 0.34.0 to 0.35.0, breaking, with all 22 peer ranges `^0.35.0`, by the operator's answer (addendum 19, item 27, "SlotContract member, 0.35.0 (Recommended)"). One `sdk` function under `src/defaults/` starts a composed run of a published definition over `createLiveCoreComposition` (ADR-299): T94's `compileDefinition` with the host port's implementation digests, so the plan is identified; compose's plan binder and `assemble` over `definitionComponents`, whose `validator` filler is real here and whose `tools` and `instructions` fillers are stand-ins for T94d and T94g; and the kernel from `createKernelFromAssembly`, over the scope's SQLite store. Its model calls go through T94b's model route under the route base, by ADR-299's URL fix. The run's header names each non-silent composed component's instance-bearing producer with its version, and the kernel's binder places a composition producer that names an instance before the kernel's part-only producer of its part, so `tests-pass`'s verdicts carry its instance (REQ-RUN-216's composed binding; ruling 0's narrow `kernel` change; T93's data and digests unchanged). Each run is admitted through its own `createAuthority`, over `readPolicyFiles` (ADR-298) and `sandbox(request)` (ADR-299), with the definition's mode as its selection (D-T56-5's selection clause, moved in by ruling 1) and the egress check bound to `checkEnforceability` (D-T49-4); an `any` run's command path follows the real probe's reports (D-T90a-2). Its decision point is built from its `RunAuthority` and is the run's `decide` and its effect gate's, with the point's guard as the sandbox's authorizations (D-T55-6's three composition bindings, moved in by ruling 0). The sandbox core's recorder appends on the run's part sink, with `sandbox.probe.recorded` and `sandbox.session.created` stated from S2:535–552 (D-T46-7); the materialise hook goes through the run's effect gate (D-T48-3); and T93a's completion-gate pairing is the kernel's factory over the run's ledger reader and clock (D-T87a-6, D-T89-5). On real `sandbox-exec`, a command is refused while an imported secret is in the orchestrator's environment (D-T61-4). Each per-run seam a later insert binds is a listed stand-in. T94d takes the tools plane (D-T68-5, D-T69-5, D-T69-6, D-T90b-5), the model client's per-run ports (D-T44-8), D-T64a-1's composed cells on the real backend, D-T90a-2's command path and D-T65-5's stop signal. T94e takes spend and secrets: D-T36-6, D-T77a-1's fraction and funding, the request's admission bound and the tariff, D-T59-5's admission clauses, D-T32-5 whole (T94a's deliverable 4 and AC4, with revision 2 of `secrets.bindings.bound` bound to every composed run), REQ-SEC-440's binding with `admitCredentialHandle`, the composed REQ-SEC-521 check and D-T61-4's fingerprint refusal. T94f takes D-T89a-4 (ruling 0 for T94d), and T94j D-T59-5's run-time gates and the closes of REQ-DX-110 and D-T94-1 (ruling 0 for T94e). T94c stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94c's file; it binds REQ-RUN-216's composed producers without stamping that id, T21's. It changes no `ledger`, `authority`, `budget`, `effects`, `egress`, `keystore`, `model`, `model-aisdk`, `tools`, `verify` or `context` `src`; if it would need to, its worker stops and returns to the coordinator. T94's, T94a's, T95's, T97's, T98's and T100's contracts carry dated notes. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; the reviews are in `docs/planning/reviews/2026-11-30_insert-T94c/`.
- 2026-11-30T11:02:26Z — inserted T94d (`095d_T94d__tools-plane-and-model-ports.md`) after T94c and before T94e, the fourth of T94's run-time inserts. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition; the coordinator's ruling 0 for T94c (2026-11-29) cut the old T94c's slice, about 3,600 changed lines raw, in three, and gave T94d the tools plane, the model client's per-run ports and the composed cells on the real backend (D-T94-1's dated note). T94b landed at 0d25cef (PR #122; about 2,720 lines; ADR-299), taking none of its cuts, and T94c at 1eb1297 (PR #123; about 2,627 lines; ADR-300, ADR-301), whose `startComposedRun` starts the composed coding run with each later seam a listed stand-in (ADR-301 decision 12). T94c's plan check took both of its cuts to T94d (the coordinator's ruling 1 for T94c's worker, 2026-11-30): its real-`sandbox-exec` case with D-T61-4's imported-secret refusal, and its decision point with D-T55-6's three composition bindings and D-T87a-6's real-authority clause, which replaces the stand-in decide port. T94d replaces ADR-301's stand-ins for `definitionComponents`' `tools` filler, the tools plane, the output check, the registry, the model route's `identify` and content port, and the call recorder. The kernel's `ToolPlane` runs `tools`' intake over the run's surface, model id, profile and repair rules, `dispatch` with the kernel's permit, the built-ins' executor over the permit's handle, and an adapter to the run's effect gate; a rejected call is `tools.call.rejected` under producer `tools`, and a repaired call's stored preview names its rules and model id (D-T68-5). `createOutputCheck` is the kernel's `OutputCheck` (D-T68-5, D-T65-5's output-check clause); `startComposedRun` passed neither `output` nor `registry` and carried no run mode, so T94d adds all three there. The `tools` filler is `codingTools` over the run's placement, built per run; its spill seam stores in the run's erasure scope, and its `bind` refuses typed until T94e's `effects.effect.settled` revision 2 lands, right after T94d and before T101 (D-T69-1), so no handle is printed unrecorded (the coordinator's ruling 2 for T94d, point 3, as amended, and ruling 2 for T94g, point 1; D-T69-5's re-executed edit is T94f's and its later request T94g's). A call the kernel stopped settles with the kernel's applied stop, and the kernel's stop signal reaches the effect gate's `dispatch`, never the command (D-T90b-5; D-T65-5's stop-signal clause, by ruling 0 for T94d, point 4; D-T69-6's two readings stay REC.2's). Each run's model client takes a `content` port over the run's content writer and reader, an `identify` naming the committed request record and the guard's reservation as its charge and enforcement (taken whole, ruling 0 for T94d, point 5, since the records routed to T64 never landed), and the call recorder over `model`'s draft builders; the run's request-body capture is one narrow `KernelDeps` member, so the composed run asks `digest+artifact` and the request record references the stored body (ruling 0 for T94d, point 2) (D-T44-8). Its requests reach the broker's route base over ADR-299 decision 13's URL join and path check. On real `sandbox-exec`, the composed run is admitted under the macOS probe and refuses a command while an imported secret is in the orchestrator's environment (T94c's cut 1); network, reads outside the workspace and the host environment are denied, the protected set is denied with `git commit` succeeding, and HOST-03d's read-only shell write is refused by the tool set and the read-only-workspace profile; `verify-retry` around `tool-loop` runs the model's commands through the permit's handle; in `sdk`'s suite a widening repository layer is refused and a policy-denied tool stays denied under a permissive setting (D-T64a-1's rest, D-T90a-2's command path). Strong verification (D-T89a-4) is T94j's, by ruling 0 for T94d, point 3, as the coordinator's ruling 2 for T94f places it. T94d stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94d's file; the split's last insert, T94m, closes it and D-T94-1 (the coordinator's ruling 0 for T94i). It changes only `startComposedRun`'s request and seams in `sdk` and one `kernel` member, and no `contracts` source and no `ledger`, `authority`, `budget`, `effects`, `egress`, `keystore`, `model`, `tools`, `verify`, `context`, `compose` or `sandbox` `src`; if it would need to, its worker stops and returns to the coordinator. T95's, T100's and T94c's contracts carry dated notes. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; the reviews are in `docs/planning/reviews/2026-11-30_insert-T94d/`.
- 2026-11-30T18:23:54Z — inserted T94e (`095e_T94e__spend-and-secret-bindings.md`) after T94d and before T94f, the fifth of T94's run-time inserts. The coordinator's ruling 0 for T94c (2026-11-29) gave T94e spend and secrets, with T94a's deliverable 4 and D-T32-5 whole, and its ruling 1 the request's admission bound and the tariff. T94d landed at ea57d21 (PR #124; about 3,250 lines; see its line of 2026-11-30T11:02:26Z). T94e's drafter sized that scope at about 1,820 lines raw against its 1,000-line budget read at 1.75 times (about 1,750), so the coordinator's ruling 0 for T94e (2026-11-29) cut the broker's run-time gates out, about 455: the decider, a tool placement's `mint` and `revoke` and the reflection revocation are now T94j's, and the lease gate T94m's (the coordinator's ruling 2 for T94e, point 5). The coordinator's ruling 2 for T94g and its ruling 4 for T94d's worker added two additive record revisions. Each run gets its own meter over `createLedgerJournal` on the run store's accounting control stream, through the ledger's `transact` at a conditioned head; its account funds the four token dimensions, and `money:USD` under an enforced `cost_usd`; its guard takes the 0.8 warn fraction; and the validator's budget admits against it (D-T36-6, D-T77a-1). The guard records before it accounts, so D-T36-6's joint commit reads as met by the conditioned sink and the conserved cursor, for REC.2. The request's bound is `model`'s conservative estimate, and the tariff is a typed input of the composition, which prices nothing: with no tariff, `default@1` refuses the run `tariff_bound_missing` (REQ-KRN-114), and the price-to-tariff mapping is owed to REC.2. Each run connects the one sidecar's broker in turn, with `append`, `keyed` and `content` bound to the run, `compileBindings` over its `secret.use` grants before each `load`, and `fingerprints` before the compile through one additive `compileDefinition` option; the client's records commit after the header group inside the composition's `createRun`, which composes with T94d's observe-only wrap. T94a's deliverable 4 and AC4 land as committed at a671c8a, and every composed run binds `secrets.bindings.bound` revision 2 at admission (D-T32-5). `effects.effect.settled` revision 2 carries a spill binding in place of T94d's `spill_unrecorded` refusal (D-T69-5), and `effects.effect.intended` revision 2 a permitted call's preview (D-T68-5); every revision is additive, registered after T94d's `effect-dispatched@2`, with `contracts` a patch of 0.35, `egress` 0.4.0 and `effects` as the gate sizes it. The model route and its handle are built lazily inside `createRun`, over the model placement's `mint`, so `ComposedRunSeams.model.credentials` leaves the caller, an `sdk` pre-1.0 major (the coordinator's ruling 3 for T94e, point 2), and a bound secret in a command's environment is refused by its fingerprint (D-T61-4). The credential handle's admission (REQ-SEC-440) and the composed REQ-SEC-521 check, about 170, went on to T94n, the shared overflow, by ruling 3 for T94e, point 1, and T94e keeps about 1,840. T94e stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94e's file. It changes no `ledger`, `authority`, `budget`, `kernel`, `sandbox`, `compose`, `keystore`, `model` or `tools` `src`, and not the sidecar entry; if it would need to, its worker stops and returns to the coordinator. T95's, T97's and T104's contracts carry dated notes, T94's, T94a's and T94b's notes for the gates' move, T94d's for its spill case, and T94c's for the moves to T94n. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; the reviews are in `docs/planning/reviews/2026-11-30_insert-T94e/`.
- 2026-11-30T22:30:49Z — inserted T94f (`095f_T94f__composed-run-resume-and-takeover.md`) after T94e and before T94g, the sixth of T94's run-time inserts. T94 ruling 1 (2026-11-28) gave this slice resume and approvals, about 1,300 raw, then lettered T94d; the coordinator's ruling 0 for T94c (2026-11-29) re-lettered it T94f, and the rulings for T94c, T94d and T94e routed resume clauses to it. T94c landed at 1eb1297 (PR #123; about 2,627 lines), T94d at ea57d21 (PR #124; about 3,250) and T94e at c533fba (PR #125; about 2,750). The coordinator's rulings for T94f (2026-11-30) moved the approval flows and strong verification (D-T89a-4) to T94j, which holds the broker's decider, `mint` and `revoke`, the reflection revocation, the approval flows and the egress ask; D-T63-3's recovery operations and D-T65-5's input port to T94h; read REQ-RUN-400 strictly, so a resumed run's grant table is rebuilt from the ledger alone; and put the resumed holder generation and the resume's writer hand-over in scope. Re-sized at c533fba at about 2,045, its fence case on real `sandbox-exec` with a second takeover (about 230) went to T94n, the split's last insert and shared overflow, by the coordinator's ruling 4 for T94f (2026-11-30), which also removed `ComposedRunRequest.placement.fence` (an `sdk` 0.5.0 major, with the decision seams T94f replaces), held the plan store's reading to T41's code check before the takeover, and recorded a run refused again at its hand-over for REC.2; T94f keeps about 1,880, and its plan check may move the leaf cases D-T94c-1 and D-T69-5's re-executed edit (about 115) to T94n. `admit` records each composed run's grant set in an additive revision of `authority.grants.bound`, a patch of `contracts` 0.35, measured against one store record first; one `authority` export reopens a resumed run's `RunAuthority` from that record and the later grant records, with the recorded ids, appending nothing, and a run recorded before the revision is refused `schema_version_unsupported`. A resumed composed run is taken over by T41's resumer through the composition's port, which adds the resume projections. The resumer's gate factory builds the run's effect gate over the taken-over writer, with T94d's decision point over the reopened authority, the run's compute fence, the meter's hold and the revalidator from the one builder that also gives each fresh run its mediator and revalidator. On the resumed answer, the port runs the writer's hand-over before the kernel's loop: what `opened` binds, and what T94e's `createRun` wrap binds — the broker reconnected with `appended` and `restarts`, the model placement's `load`, `bind` and `mint` repeated, the route, the lazy handle and client, and the account. The producers are the header's, in `ledgerOf`'s order. Every command runs under its run's own holder generation, read from the ledger, and `sandbox`'s macOS `resume` re-stores a placement at the taker's generation, so a later takeover's fence reaches it. Each decision's context comes from `mediationContext`, `hitl` is `ledger`'s `longHitl`, and `residualsOf` is surfaced. T84's generation gate is asked before every resume and is the start-up sweep's gate, which T94h runs at the engine's start. The placement is reattached by its recorded reference, so its materialised fact is served; the probes, the completed calls' usage and the journal's takeover history are read from the record; a fresh run's lease is released only after a committed `ledger.run.suspended`. T94f stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94f's file. It changes no `src` outside `sdk`, `contracts`'s revision, `authority`'s record and reopen, and `sandbox`'s macOS `resume`; if it would need to, its worker stops and returns to the coordinator. T95's and T103's contracts carry dated notes, and T94's and T94c's notes for the moves. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; the reviews are in `docs/planning/reviews/2026-11-30_insert-T94f/`.
- 2026-12-01T05:35:21Z — inserted T94g (`095g_T94g__context-plane-and-instructions.md`) after T94f and before T94h, the seventh of T94's run-time inserts. T94 ruling 1 (2026-11-28) gave "context, instructions, skills, MCP and trust" eleven rows (D-T66-5, D-T67-3, D-T75-3, D-T76-3, D-T52-7, D-T53-3, D-T54-4, D-T80-5, D-T81-4, D-T81-5, D-T82-4), then lettered T94e; the coordinator's ruling 0 for T94c (2026-11-29) re-lettered it T94g. T94c landed at 1eb1297 (PR #123; ADR-300, ADR-301), T94d at ea57d21 (PR #124; ADR-302, ADR-303), T94e at c533fba (PR #125; ADR-304, ADR-305) and T94f at e07b6a6 (PR #126; ADR-306 to ADR-308). Its drafter sized the routed scope at about 2,900 changed lines raw against its 1,000-line budget read at 1.75 times (about 1,750). The largest item is a `kernel` change that no row sized: the kernel called its projection synchronously, ran nothing before a model step, ended a `compact` directive as `compact_unbound` and ended an overflow on row 8, where REQ-KRN-519 and -520 have it retry and compact. So the coordinator's rulings for T94g (2026-11-30 and 2026-12-01) cut it: skills, MCP and trust with D-T67-3 to T94k; `inspect`'s views, the strict warning and the byte scan (D-T52-7, D-T54-4, D-T53-3) to T94n, as T94k's cut 1; and T94d's spill revision, which ruling 2 for T94d had sent here, on to T94e, so the `kernel` change stays whole here. By ruling 0 for T94o (2026-11-30), the `sdk` docs page and the closes of REQ-DX-110, with its LV-01 leg row, and D-T94-1 are the split's last insert's, T94o's. T94g keeps the context plane of the model step. The kernel takes its allowed `context` edge, for types and pure functions, and drives the injected chain at K1's points: the implicit directive before each model step, the `compact` directive, row 8's model-free compaction and retried step up to `overflowAttempts` with `compaction_limit` as its end, the summariser's call over its extracted model-call path under purpose `compaction`, and INV-K2-1 and INV-K2-2; it awaits its projection (ruling 0, point 2: red-first tests, `kernel` as the gate sizes it, no graph change). The projection is the plan's assembler over the run's P-transcript folded from the ledger, never the kernel's memory, built in T94f's shared `buildRun`, with the run's first surface recorded, the instruction set and host snapshot in the context tier, prior chunks reused by reference, and `checkPrinted` holding a spilled handle until the binding T94e's spill revision commits (D-T69-5's later request). Each assembled request is `model.call.requested` revision 2, its `request` the assembler's chunk manifest that `readRequest` rebuilds, through one additive `model` export, with a stop on a breaking form (ruling 0, points 3 and 4; T94d's capture member stays); revision 2's `adapter.kind` admits `model-aisdk`'s landed kind, in `contracts`, as the gate sizes it (ruling 6 for T94d's worker; ruling 3, point 4). The chain and `createStatePort` are bound from the plan, with the summariser's composition half; no shipped plan binds a summariser role, so shipped runs compact model-free (REC.2). The instruction set is compiled through one new host-port reader once `opened` hands over the writer, `instruction.discovered` commits before the first request, and a resumed run rebinds it by `resumeInstructions` over `buildRun`'s `resumption`, so the `compact` and `instructions` instances' events carry their ids with T94c's producers (REQ-RUN-216). A resumed run's projection refolds from the transcript through `resumeComposedRun`, whose resumer port already passes `TRANSCRIPT` and `HANDLE_TABLE` (D-T78-4's refold clause, by ruling 0 for T94f, point 5). D-T69-5 does not flip here: its re-executed edit and refold case are T94n's (ruling 3, point 5). T94g stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94g's file. It changes no `context`, `effects`, `ledger`, `tools` or `instructions` `src`, no `contracts` `src` beyond revision 2's pattern, and no graph row; if it would need to, its worker stops and returns to the coordinator. T94's, T94a's, T94b's, T95's, T100's and T103's contracts carry dated notes. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; the reviews are in `docs/planning/reviews/2026-12-01_insert-T94g/`.
- 2026-12-01T07:39:23Z — inserted T94g.1 (`095g_T94g.1__context-plane-composition.md`) after T94g and before T94h, at chain row 95g (T94g's close notes call it 95g.1; the number cell takes 95g, the form the landing tools match), the composition half of T94g. T94g's worker sized T94g's contract at about 2,585 changed lines raw against its 1,000-line budget read at 1.75 times (about 1,750), and neither of its two conditional cuts was enough alone. So the coordinator's worker ruling 1 for T94g (2026-12-01) cut it at the package boundary: T94g kept deliverable 1, the `kernel` change, and landed at c3a4bdd (PR #127; ADR-309; `kernel` 0.10.0; about 1,393 lines), with `KernelDeps.compaction?: CompactionPlane`, the awaited projection, the summariser's call over the shared attempt with no tool definitions and no `toolChoice`, the summariser's own call ordinal, and, by worker ruling 2 for T94g, `ToolPlane.rejected` for the calls the kernel rejects itself; the composition still binds no member. T94g.1 takes deliverables 2 to 6 with AC2 to AC6, the stand-ins' removal, the composed run's ADR (ADR-310), and the records that go with them, with T94g's two conditional cuts as its own. The projection is the plan's assembler over the run's P-transcript folded from the ledger, built in T94f's shared `buildRun` and awaited by the kernel, with the run's first surface recorded, prior chunks reused by reference and `checkPrinted` holding a spilled handle until its binding commits (D-T66-5, D-T69-5's later request). Each assembled request is `model.call.requested` revision 2 through one additive `model` export, its `adapter.kind` widened on revision 2's own pattern (D-T44-8). `KernelDeps.compaction`'s chain, observation, summariser's request and state check are bound from the plan, the summary applied from its call's stored text (D-T75-3, D-T76-3). The instruction set is compiled through one new host-port reader, committed before the first request and rebound by `resumeInstructions` on a resume, with the `context` producer in `buildRun`'s `extra` (REQ-RUN-216's `compact` and `instructions`), and a resumed run's projection refolds through `resumeComposedRun` (D-T78-4). AC2's first case moved with it (point 3; ADR-309 decision 15): at T94f's close the recorder stored only the normalized terminal, `requestParts` rendered a tool result as text in a `tool` message, which `model-aisdk`'s check refuses `tool_message_invalid`, the fold took no rejected call or content-less outcome, and the kernel answered three kinds of call with no record. So T94g.1's deliverable 7 carries each earlier step's text, tool calls and paired results, every rejected call's typed error among them, into the body sent, in the form the coordinator's rulings 0 to 2 for T94g.1 (2026-12-01) rule: a stored response built by an additive `model` export from the attempt's events, handed over by an observe-only wrap of the run's model client in `sdk`, with a `compaction` call's stored as its text; the composed plane's `ToolPlane.rejected` recording the calls the kernel rejects itself as `tools.call.rejected`; and `context`'s fold and `requestParts` answering and pairing every call, keyed by the call's ordinal, as `context` 0.7.0, a pre-1.0 major, with `kernel`'s and `sdk`'s `context` ranges following. T94g.1 sized about 2,360 raw, so its plan-check cuts are deliverable 6 to T94j, then deliverable 3 to T94n, then the summarising case's usage half to T94n. It stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on its file. It changes no `kernel` source, no `contracts` source beyond revision 2's pattern, and no graph row; if it would need to, its worker stops and returns to the coordinator. T94's, T94b's to T94g's, T95's, T100's and T103's contracts carry dated notes. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; the reviews are in `docs/planning/reviews/2026-12-01_insert-T94g.1/`.
- 2026-12-01T12:17:28Z — inserted T94h (`095h_T94h__engine-over-the-real-store.md`) after T94g.1 and before T94i, the eighth of T94's run-time inserts. T94 ruling 1 (2026-11-28) gave the slice "the engine, content and governance" (then lettered T94f; re-lettered by T94c's ruling 0), and T94e's and T94f's rulings routed D-T63-3's recovery operations, D-T65-5's input port and D-T79-8's and D-T79-6's empty listing here. Its drafter sized the whole at about 3,100 changed lines raw (about 2,700 to 3,500) against its 1,000-line budget read at 1.75 times (about 1,750), so the coordinator's ruling 0 for T94h (2026-11-30) cut it at the engine's seam: T94h keeps the engine, about 1,600 raw, and T94l, at row 95l after T94k, takes content release and data governance (D-T79-7, D-T79-8's release and export clauses, D-T79-6's credential on the release, D-T70-8 with its decider-path clause, D-T71-6, D-T83-3, D-T84-5's restore ports and authorize). Under ruling 2 for T94h (2026-12-01) and the T94o letter map, D-T50-4's custody facts are T94m's, the shared overflow is T94n, and the split's last insert, T94o, holds the closes of REQ-DX-110 and D-T94-1. T94h binds the engine role's `EngineDeps` at its start over the started store, the supervisor's gate and the host's `LocalIdentity`, in place of ADR-299's inputs: `credentialed` over the identity behind a closed-session check, a store-scoped request committer, a ledger-backed receipt journal, and `c0Methods` over the run methods, the approval and content methods, the streams and the resume handlers. `launch` asks the gate's `admit` (D-T85-3), holds one live composed run across every driver, and starts the stored definition through `startComposedRun` with the definition's digest on the plan binding. The run submission's receipt is rebuilt from the store after a restart, its operation and the engine's request commitment recorded on `ledger.run.created@2` through `createRun`'s options: an additive `contracts` patch of 0.35, and `ledger` 0.17.0, the pre-1.0 major ruling 2 approved, with `sdk`'s `ledger` range following and no `kernel` change (D-T77-4). The router's credential is dropped on the in-process client's close and refused after it (D-T79-6). No C0 engine call presents a token, so D-T85-3's `verify` clause goes to a new row for round 2's decomposition (REQ-DX-241, REQ-SEC-436). A composed run is steerable and cancellable through its input port, bound in `buildRun` (D-T65-5), and a parked run's `runs/cancel` goes through T63's recovery operations and T41's cancel (D-T63-3). The approval methods list each run's mediator from `runApprovals`, empty until T94j; content is read through the store's controlled read, and no export leaves unconfigured. `runs/resume` and `runs/unpark` call `resumeComposedRun`, a refusal by T84's gate or the reopen reaching the handle's exit as `resume_refused`, and `composedSweeper` runs at the engine's start (REQ-PLAT-315). Its conditional plan-check cuts are the durable receipt, then the recovery operations, both to T94n. T94h stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94h's file. It changes no `kernel`, `authority`, `budget`, `effects`, `egress`, `keystore`, `model`, `tools`, `verify`, `context`, `deployment` or `sandbox` `src`; if it would need to, its worker stops and returns to the coordinator. T94's, T94b's, T94c's, T95's and T103's contracts carry dated notes. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; the reviews are in `docs/planning/reviews/2026-12-01_insert-T94h/`.
- 2026-12-01T18:13:04Z — inserted T94i (`095i_T94i__eval-path-and-census.md`) after T94h and before T94j, the tenth of T94's run-time inserts. T94 ruling 1 (2026-11-28) gave "the `eval` field, S0 and the docs page" D-T91-5, D-T92-3 and T94's AC6, then lettered T94g, and ruling 2 (2026-11-28) added the census; the coordinator's ruling 0 for T94c (2026-11-29) re-lettered it T94i. Its drafter sized that scope at about 1,825 changed lines raw against its 1,000-line budget read at 1.75 times (about 1,750), so the coordinator's ruling 0 for T94i (2026-11-30) moved the `sdk` docs page out; ruling 0 for T94o (2026-11-30) placed it, with the closes of REQ-DX-110 and D-T94-1, in T94o, the split's last insert. T94c to T94h landed meanwhile, T94h at 4da5456 (PR #129; ADR-311, ADR-312). The coordinator's worker ruling 2 for T94g.1 (2026-12-01) moved the instruction set and REQ-DX-330's close to T94k, and ruling 2 for T94i (2026-12-01) moved the census there too: every shipped cell holds an `instructions` instance whose filler is still a stand-in value that counts no call, and no composed run writes `instruction.discovered` before T94k, so no cell's census can pass here. T94i keeps `LiveCoreComposition`'s seventh field, `eval`: one call binding evals' `createLocalTaskRunner` over the engine field's `Engine`, the store's ledger and its commit wake-ups, with the dataset and each case's verifier as inputs that T100's benchmark fixture supplies at the leg, and §3.2's `scorer: 'test-command'` read as the reward-file verifier. The scorer's bindings (D-T91-5): the composition's `open` gives each scoring run its id, admits the verifier there under `unattended@1`, its grants record committed in the header with the subject's terminal as every header event's cause, and passes the scoring producers with `sandbox`; one narrow `evals` member, form (a), answers the verifier's exec and placements after `open` and before `prepare`, so `evals` moves to 0.3.0; the verifier runs in its own placement with the case's own instrument bytes, a fresh workspace per attempt under one eval root, the run's point and the scorer's own context; and each subject is admitted with an `fs.write` forbid over the protected instruments. The runner's bindings (D-T92-3): each subject starts through T94h's `launch`, under its gate, its one live run and its start-up sweep; `LiveRunLaunch` gains the request's operation, so the eval path finds the case through `trialId` and gives the run a fresh workspace holding the case's files and protected tests, readable and write-protected (LV-01's cases and G0-01t, spec:915 and :939), the forbid layer, and the coding task whose in-loop `tests-pass` runs the case's `tests.command`, while the separate scoring run decides the trial; the task is captured as keyed content, and the runner is woken only by commits. `sdk`'s S0 stage runs through T19's `staticStage`, since testkit's runner refuses a composition. No D-T91-5 clause needs D-T89a-4's protection seam, which is T94j's; T94j takes a forbid layer of the same form. T94i stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94i's file. It changes no `contracts`, `compose`, `kernel`, `ledger`, `authority`, `sandbox`, `verify` or `context` `src`, no graph row and no census or graph tooling, and `evals` only by form (a); if it would need more, its worker stops and returns to the coordinator. T94's, T94a's to T94h's and T100's contracts carry dated notes. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; the reviews are in `docs/planning/reviews/2026-12-01_insert-T94i/`.
- 2026-12-01T21:52:57Z — inserted T94j (`095j_T94j__broker-gates-and-approval-flows.md`) after T94i and before T94k, the eleventh of T94's run-time inserts. The coordinator's ruling 0 for T94e (2026-11-29) created T94j at row 95j for the broker's run-time gates; its rulings 0 and 2 for T94f (2026-11-30) moved the approval flows and D-T89a-4's T94 half here; its worker rulings 1 and 2 for T94g.1 (2026-12-01) moved the resumed run's refold and a kernel-denied call's answer here; ruling 0 for T94g gave D-T82-4's `PlacementCredentials` clause to T94k, and ruling 0 for T94h gave D-T70-8's decider-path clause to T94l. Its drafter sized the routed scope at about 2,050 changed lines raw at 99fd78f, so the coordinator's ruling 0 for T94j (2026-11-30) moved the lease gate, REQ-SEC-413 whole with the client's `turn`, to T94m, with its ruled `estimate`, `renew` and `interrupt` forms. Re-sized at T94i's close (45b4576; ruling 3 for T94j, 2026-12-01), T94j keeps about 1,900, over the read budget of about 1,750, with strong verification then policy authoring as its plan-check cuts to T94n, the shared overflow; the docs page and the closes are T94o's (the coordinator's ruling 0 for T94o). Each composed run's broker connection takes the egress decider over the run's decision point, `runContext`'s run-only form, the run's content port and a decision recorded before the verdict. An asked miss is refused 403 `approval_required` with its id. An egress ask shares its origin effect's ordinal, so the approval stages' `proposed` answers an ordinal's latest durable proposing step from an index of the run's records, an egress ask's effect rebuilt through egress's own effect builder, one additive export (ruling 2 for T94j); once stage B mints its grant, the recompiled placement version is recorded and pushed before a retry passes (REQ-SEC-420). Each effect dispatched in a tool placement loads the placement's current version and mints its credentials first, and revokes them at its settle; the broker's third reflection revokes the binding, recorded through REQ-SEC-447's `secrets.*` kinds with no `contracts` change. An ask records its request with captured requirements in its decision's group, then suspends the run `awaiting_decision` through the kernel's approval waits over `ledger`'s `approvalWait`, continuing only through the revalidator, with the run's timer and clock as inputs; a call the kernel denies before any effect is answered through the run's own gate, so the next request pairs it, which `checkAnthropicRequest` does not check (ADR-310). Stage A runs only through each run's mediator, with its issuance, uncertainty, enforcement, wake, `channel` and `proposed` deps; policy authoring refuses a moved binding; and stages B and C run per run over the scope journal, the reopened authority and the dispatch marker's hook. A resumed run's approvals pass through `resumeApprovals`, and its next request refolds both earlier steps on their call ordinals. The engine's approval methods list and answer a pending approval under the principal's own credential. Strong verification admits the oracle's own placement beside the subject's, with a forbid layer of T94i's form in both profiles, answers the two admissions' view and keys its captures in the run's erasure scope, with a case on real `sandbox-exec` in T89a's pattern. Every gate is re-bound at a resumed run's restart. The authority-side form for T94i's verifier guard, a requirement declaring N commands each consumed once, is ruled out here with evidence, for REC.2 (D-T94i-1). T94j stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94j's file; it closes nothing. It changes no `src` outside `sdk`'s `src/defaults/`, except the one additive `egress` export; if it would need more, its worker stops and returns to the coordinator. T95's, T97's, T100's, T103's and T104's contracts carry dated notes. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; the reviews are in `docs/planning/reviews/2026-12-01_insert-T94j/`.
- 2026-12-02T01:40:46Z — inserted T94j.1 (`095j_T94j.1__broker-run-time-gates.md`) after T94j and before T94k, at chain row 95j (the number cell takes 95j, the form the landing tools match, as T94g.1's takes 95g), the twelfth of T94's run-time inserts. T94j's worker sized T94j at about 2,735 changed lines raw against its 1,000-line budget read at 1.75 times (about 1,750), and the coordinator's worker ruling 1 for T94j (2026-12-01) cut it at its contract's own seam: T94j kept the approval flows (its deliverables 5 to 9 and 11), and this insert took the broker's gates and strong verification (its deliverables 1 to 4 and 10), with deliverable 11's broker half (worker ruling 2 for T94j). T94j landed at 2,197 changed lines in `sdk` (ADR-316, ADR-317), so the coordinator's ruling 2 for T94j.1 (2026-12-02) took this contract's first plan-check cut at the insert: strong verification moves on to T94o, the split's last insert, with its AC, its `tooling/test/` case and the oracle's placement. T94j.1 keeps about 1,665 raw, sized against T94j's measured lines. Each composed run's broker connection takes the egress decider, bound late since the broker connects before the run is built, over the run's decision point with T94j's requirements capture, `runContext`'s run-only form, the run's content port and a decision recorded before the verdict; a miss on a placement loaded with no origin still denies. An asked miss is refused 403 `approval_required` with its id; its proposing step joins T94j's index and resume fold, its effect rebuilt through egress's own effect builder, one additive export whose print T94l extends without changing (ruling 2 for T94j). T94j calls stage B only for a waited call, so this ticket calls it itself on an egress ask's approved answer, read through the store's commit notification; once B mints the grant, the recompiled placement version is recorded and pushed before a retry passes (REQ-SEC-420). With no approval route, an egress ask's approval takes the run's revalidator's system denial, as a tool's does. Each dispatch whose command runs in the run's `exec` placement loads the placement's current version and mints its credentials after its marker and stage C's decision, under its own gate ordinal, and revokes them at its settle; an in-process call, an MCP call, the materialisation and a nested call take none, and the admission binds the `exec` placement's credentialed routes beside the model's. The broker's third reflection revokes the binding, recorded through REQ-SEC-447's `secrets.*` kinds with no `contracts` change. These gates are re-bound at a resumed run's restart, shown here by a miss through the taken-over writer; the dispatch case joins F6 on D-T94j-1 in T94n, since no resumed run can dispatch a command before the re-attach. Its one remaining plan-check cut, if taken, goes to T94o: the reflection's composed cases. T94j.1 stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94j.1's file; it closes nothing. It changes no `src` outside `sdk`'s `src/defaults/`, except the one additive `egress` export; if it would need more, its worker stops and returns to the coordinator. T94j's, T95's, T97's, T100's and T104's contracts carry dated notes, and T94's to T94i's. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; the reviews are in `docs/planning/reviews/2026-12-02_insert-T94j.1/`.
- 2026-12-02T07:53:37Z — inserted T94k (`095k_T94k__instruction-set.md`) after T94j.1 and before T94k.1, at chain row 95k, the thirteenth of T94's run-time inserts. T94k was drafted as skills, MCP and trust (the coordinator's ruling 0 for T94g, 2026-11-30); the coordinator's worker ruling 2 for T94g.1 (2026-12-01) then gave it T94g.1's cut 4, the instruction set, with T94g.1's finding, and ruling 2 for T94i (2026-12-01) the `sdk` census with REQ-DX-330's close. That came to about 2,900 changed lines raw against its 1,000-line budget read at 1.75 times (about 1,750), so the coordinator's ruling 2 for T94k (2026-12-02) split it, and its ruling 3 split the rest again: T94k.1 (trust and MCP, with the kernel's late admission) and T94k.2 (skills and the static prefix), at rows 95k after T94k. Review round 1 re-priced T94k, still holding the census, at about 2,200, so ruling 5 for T94k (2026-12-02) moved the census, krn-224's conversion and REQ-DX-330's close to T94k.3, at row 95k after T94k.2, since every cell's census needs the compiled set and no shipped cell gains a skill, MCP or trust component. T94j.1 landed meanwhile at dc38632 (PR #132; ADR-318). Each composed run's instruction set is compiled in the run's `createRun` wrap, after the broker's admission and the account, with the hand-over moved ahead of it and a declared workspace materialised first, through the host port's new files reader (`instructionFiles`), and `instruction.discovered` commits before the kernel's loop under the `instructions` instance; one `context` fold rule gives the materialisation's effect no place, so no request carries its body, and a missing workspace root is refused `root_ambiguous`, the run suspended before any model call. T94g.1's finding, that no record referenced a bound file's content, so the first request after a bound `AGENTS.md` ended `content_missing`, is closed by one `ledger` capture option, `CaptureOptions.children`, and the stored set naming its items as children in `instructions` (`ledger` 0.17.0 and `instructions` 0.3.0, pre-1.0 majors the coordinator's ruling 4 for T94k (2026-12-02) approved for START, with `context` as the gate sizes it); an additive `instruction.discovered@2` could not hold the refs within the stores' 65,536-byte record. The filler is the run's set holder, read through one call T94k.3's census counts, and `ComposedRunSeams.fillers` goes; a resume rebinds the set in `buildRun` through `resumeInstructions`, refusing `instruction_not_bound` before any takeover. About 1,190 raw on review 1's prices, with two conditional plan-check cuts to T94o. T94k stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94k's file. It changes no `contracts`, `compose` or `kernel` `src`, `ledger` and `instructions` only by the capture option and the stored set's children, and `context` only by the fold rule; if it would need more, its worker stops and returns to the coordinator. The contracts of T94 to T94j.1, T95, T100 and T103 carry dated notes: those naming T94k for skills or the static prefix read T94k.2, for trust or MCP T94k.1, and for the census T94k.3. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; the reviews are in `docs/planning/reviews/2026-12-02_insert-T94k/`.
- 2026-12-02T09:39:22Z — inserted T94k.1 (`095k_T94k.1__trust-and-mcp.md`) after T94k, at chain row 95k after T94k's, with T94k.2 (skills, the static prefix and MCP list changes) directly after it, then T94k.3 (the `sdk` census) and T94l. T94 ruling 1 (2026-11-28) gave "context, instructions, skills, MCP and trust" eleven rows; the coordinator's ruling 0 for T94g (2026-11-30) moved skills, MCP and trust (D-T80-5, D-T81-4, D-T81-5, D-T82-4 whole), the static-prefix admission with the budget notice (D-T67-3) and `inspect`'s views (D-T52-7) to T94k, and ruling 1 the strict warning (D-T54-4) and the byte scan (D-T53-3); the coordinator's ruling 0 for T94k (2026-11-30) took D-T52-7, D-T54-4 and D-T53-3 on to T94n as cut 1, and accepted one narrow `kernel` member. T94k then took T94g.1's instruction set, the `sdk` census and REQ-DX-330's close, about 2,900 raw, so the coordinator's ruling 2 for T94k (2026-12-02) split it: T94k keeps the instruction set, landed at 15ba663 (PR #133; ADR-319), with the census on to T94k.3, and T94k.1 took skills, MCP and trust. Re-sized at dc38632 at its band's middle, that scope came to about 2,035 raw against its 1,000-line budget read at 1.75 times (about 1,750); with T94j's 45% and T94j.1's 14% landings, even its low end was over. So the coordinator's ruling 3 for T94k.1 (2026-12-02), point 5, had it cut before review, and ruling 4 for T94k.1 (2026-12-02), point 1, sent both cuts to T94k.2, directly after it: skills (about 745) and D-T67-3's `sdk` binding (about 170). Review 2 re-priced the rest on T94j's evidence (about 46 lines a case, source about 2.2 times its plan), so the coordinator's ruling 5 for T94k.1 (2026-12-02), point 5, made its two plan-check cuts firm: the resumed run's MCP reconnection to T94n, in its resume cluster, and the plan's trust binding (`resolvePlan`) to T94o, `sdk`-only; and, still over, its drafter took MCP list changes (the refresh before each request, a changed surface's record and the summaries) to T94k.2. T94k.1 keeps about 1,760 at those case prices, with its source at about 1.75 times its plan, accepted by the coordinator's ruling 6 for T94k.1 (2026-12-02), point 1. The kernel judged admission only before the header, where a stdio server's start has no `RunAuthority` to be decided under, so T94k.1 adds one optional `KernelAdmission` member, the late admission, awaited on a fresh run after `openTurn` and before its first model step, whose refusal ends the run `refused/<cause>` by the kernel's own admission facts, in T90a's form; its fault ends `refused/enforcement_unavailable`, and `kernel` moves `signature-changed` as the gate sizes it (ruling 0 for T94k, point 1). Trust: the admission facts commit through `ledger`'s scope journal with `{ part: "trust" }` in its writer context, and `{ part: "trust" }` joins `buildRun`'s `extra`, which `headerProducers` orders on the header and a takeover alike; the principal's configured admissions are identified, admitted and reconciled at each admission; `admissionReader` serves `tools-mcp`; the resolver reads the installed-extension directory through the host port; the first surface is checked for an install tool, and the admission store against the workspace roots and the probed profiles before the header (D-T80-5, less its load-facts clause and `binding.trust`). MCP: each stdio server runs in its own `mcp-stdio` placement, the first `runAdmission` admits beside the `exec` one, connected by its own `mcpToolbox` call in the late admission and started through the core's `interactive` as one gated effect under its latest authorization; the broker's `mint` for that placement follows the start's marker and `revoke` comes at the connection's close, before the run's terminal, while an MCP call skips T94j.1's per-dispatch wrapper by `runsInPlacement`, so nothing is minted per call; an `mcp-stdio` placement compiles no egress at C0, so no grant binds over it; its tools join the plane's late sources before the first surface; a required server's failure refuses the run `unsupported_requirement`; and, until T94n's reconnection lands, a resume naming a required server is refused before the writer's hand-over, while one naming only optional servers proceeds without them and records it (D-T82-4, less its refresh clause). The moved designs are in T94k.1's drafter's notes, committed with its review record, and its contract names each in one moved-items table. T94k.1 stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94k.1's file; it closes nothing, and the split's last insert, T94o, closes REQ-DX-110 and D-T94-1. It changes no `src` outside `sdk`'s `src/defaults/` but the one `kernel` member, and no `contracts`, `egress`, `authority`, `tools-mcp`, `instructions`, `context` or graph row; if it would need to, its worker stops and returns to the coordinator. T95's, T94c's and T117's contracts, and each committed contract that gives T94k trust or MCP, carry dated notes; T117's records that a credentialed MCP route first needs an `authority` change. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in three rounds; the reviews are in `docs/planning/reviews/2026-12-02_insert-T94k.1/`.
- 2026-12-02T12:10:45Z — inserted T94k.2 (`095k_T94k.2__skills-and-static-prefix.md`) after T94k.1 and before T94k.3, at chain row 95k after T94k.1's. The coordinator's ruling 0 for T94g (2026-11-30) moved skills, MCP and trust (D-T80-5, D-T81-4, D-T81-5, D-T82-4) and the static-prefix admission with the budget notice (D-T67-3) to T94k; its rulings 2 and 3 for T94k (2026-12-02) split that work from the instruction set, which landed as T94k at 15ba663 (PR #133; ADR-319), and then into T94k.1 (trust and MCP) and T94k.2 (skills and the static prefix). The coordinator's ruling 4 for T94k.1 (2026-12-02) gave T94k.2 the T94k.1 draft's cuts 2 and 3, skills and D-T67-3's `sdk` binding; re-priced on review 2's evidence, T94k.1 was still over its budget, so its drafter took MCP list changes here too, under ruling 5 for T94k.1 (2026-12-02), point 5, which ruling 6 for T94k.1 (2026-12-02) accepted. T94k.1 landed at 3470521 (PR #134; ADR-320, ADR-321). T94k.2's design starts from T94k.1's drafter's notes, committed with T94k.1's review record. Review 1 re-priced it at about 1,800 and found no form inside `sdk` that shows a skill's admitted tree read-only to a script's command with exactly its admitted bytes: a copy in a workspace root or the run's temp is writable, the floor forbids the placing write to `.heniochos/**`, the installed root read in place needs a grant `sdk` would author, and a second read-only placement needs a second sandbox core. So the coordinator's ruling 1 for T94k.2 (2026-12-02) cut a skill script's execution (`skill.script`'s executor, its `ScriptRun` and mount, a dispatch that mints nothing, and D-T81-5's and REQ-SEC-321's script clauses) to a later insert that also takes an `authority` change, routed with T94n's split, before T117's LV-07 legs; until it lands `skill.script` is on no surface. The same ruling cut the budget notice (D-T67-3's notice clause) to T94o, and its ruling 2 for T94k.2 (2026-12-02) moved the `instructions` export that builds a script call's requirement with the scripts, so T94k.2 changes no part but `sdk`. Skills: a run naming a skill selection, each skill by its installed path, builds one loader over the host files reader, T94k.1's trust reader, a digest resolver over T94k.1's path-only resolver, and a session check; the catalogue is built in the `createRun` wrap after the hand-over and a declared workspace's materialisation, and joins T94k's compile through `RunSetChannels`, so `instruction.discovered` binds its version, with its index in the context tier and their load facts through the handed writer; an explicit invocation is principal input naming its auth session by id, resolved to the credential the engine holds, since `LocalIdentity` authenticates only the session object it opened, and authorized through the engine's guarded identity for `runs/send`'s own call; its body enters once as untrusted `skill_loaded` content; a resource read is a `pure`, requirement-free model tool call joining the plane at the first activation through a later join T94k.1's late-source path does not give, confined to the admitted tree's own files, digest-checked and path-safe, each with its case (ruling 2 for T94k.2, point 3); the load facts commit under `trust`, meeting D-T80-5's load-facts clause; a refused skill's input is keyed content, its durable record a kind-D row for REC.2 succeeding D-T81-4's record clause (ruling 0 for T94k, point 2); a resume rebuilds the catalogue and its index after its takeover from the version the rebind's fold holds, since a skill's load captures content and a resume has no writer before its takeover. The static prefix: `admitContext` in T94k.1's late admission, bound on every run, over the committed set read through compose's guard, the index and the first surface, now recorded there, refusing `budget_insufficient`. Later surfaces: each is recorded before the next request with `context`'s `refresh_prefix` edit, without which the composed run's layout refuses the request `tool_change_unrecorded`, and checked for an install tool; T94k.1's MCP connections are refreshed before each request and their summaries appended once, by position (D-T82-4's refresh clause; REQ-KRN-435). About 1,475 at review 1's prices against its 1,000-line budget read at 1.75 times (about 1,750), its band about 970 to 1,850, with one conditional plan-check cut, the resumed catalogue's rebuild, to T94n beside T94k.1's cut 4. T94k.2 stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94k.2's file; it closes nothing, and T94o closes REQ-DX-110 and D-T94-1. It changes no `src` outside `sdk`'s `src/defaults/`, and no `kernel`, `contracts`, `instructions`, `context`, `tools`, `tools-mcp`, `authority`, `sandbox` or graph row; if it would need to, its worker stops and returns to the coordinator. T94c's and T117's contracts, and each committed contract whose text or notes give T94k.1 D-T82-4 whole or T94k.2 D-T81-5 and the budget notice, carry dated notes. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; the reviews are in `docs/planning/reviews/2026-12-02_insert-T94k.2/`.
- 2026-12-02T13:52:17Z — inserted T94k.3 (`095k_T94k.3__sdk-census.md`) after T94k.2 and before T94l, at chain row 95k after T94k.2's. T94's deliverable 5 gave the `sdk` census over every shipped reference definition and overlay. T94 ruling 2 (2026-11-28) moved it to the eval insert, and the coordinator's ruling 2 for T94i (2026-12-01), point 3, moved it on to T94k, since every shipped cell holds an `instructions` instance and no cell's census could pass before the instruction set was compiled. T94k's review round 1 priced the census at about 1,100 raw, so the coordinator's ruling 5 for T94k (2026-12-02), point 1, moved it, with krn-224's conversion, T94k's bypass-mutant case, D-T94-3's census part, D-T26-1's fixture half and REQ-DX-330's close, to this insert after T94k.2: no shipped cell gains a skill, MCP or trust component, so the census covers every `RunEnv` seam through T94k.2. T94k landed at 15ba663 (PR #133; ADR-319), T94k.1 at 3470521 (PR #134; ADR-320, ADR-321) and T94k.2 at a94a4c9 (PR #135; ADR-322). The design is T94k's drafter's notes § 11, committed with T94k's review record, adapted and re-cited at a94a4c9. `packages/sdk/test/census.ts` runs compose's `runCensus` once per shipped cell (the reference agent, A1, A3 and the conversation definition) through the start's own code, by one typed census option in `sdk`'s assembly class: it binds the subject's forwarding fillers and seams to `buildRun`'s own as the run builds them, then takes compose's assembly and the instrumented seams as the kernel's env, never merged with the run's own. The five `RunEnv` seams the kernel calls each receive a call, one oracle per kind reads the run's committed facts, every registered entry has a production call site, and each cell's component list equals its census rows. Its world is in memory (the ledger's memory store with its test keystore, stand-ins for the sidecar's ports, `sandbox`'s core over testkit's fakes, the scripted exchanges), built whole since `test/live-support.ts` imports `vitest`. It runs 49 composed runs in one 60 s gate child, a cap ruling 4 for T94k (2026-12-02), point 4, keeps: one cell is timed first, and over about 6 s the worker stops. T94k.2's late member on every fresh run adds one counted call on the `instructions` instance and no seam. krn-224 reads `sdk` passed from its close, held by a new real-tree case that names no package, committed before the census. About 1,465 raw at round 2's prices (about 1,220 to 1,680), with two conditional plan-check cuts to T94o. T94k.3 stamps REQ-DX-330 and REQ-DX-110 as parts, kept at T94 in the index, so two reqindex warnings fall on its file; REQ-DX-330 closes there at fixture, its LV-11 leg D-T94-3's (T106). It changes no part `src` outside `sdk`, no `tooling/kits/` or `tooling/graph/` file and no plan digest; if it would need to, its worker stops and returns to the coordinator. No contract and no DEFERRALS row takes a note at this insert: T94k's insert already routed each committed census line and row to T94k.3. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; the reviews are in `docs/planning/reviews/2026-12-02_insert-T94k.3/`.
- 2026-12-02T15:23:58Z — inserted T94l (`095l_T94l__content-release-and-governance.md`) after T94k.3 and before T94l.1, at chain row 95l. T94 ruling 1 (2026-11-28) gave "the engine, content and governance" one slice (then lettered T94f; re-lettered T94h by T94c's ruling 0), and the coordinator's ruling 0 for T94h (2026-11-30) cut it at the engine's seam: T94h kept the engine, landed at 4da5456 (PR #129; ADR-311, ADR-312), and T94l took content release and data governance (D-T79-7, D-T79-8's release and export clauses, D-T79-6's credential on the release, D-T70-8 with its decider-path clause, D-T71-6, D-T83-3, D-T84-5's restore ports and `authorize`, D-T50-4). The coordinator's ruling 0 for T94l (2026-11-30) moved D-T50-4's custody facts to T94m, and its ruling 1 made the provenance and the secret-use step new exports, not interface members. Its ruling 2 for T94l (2026-12-02) moved the reading point to 7ec430fe, after T94c to T94k.2 landed, and re-priced the scope on the current evidence (an `sdk` case about 46 lines, source about 1.75 to 2.2 times its plan) at about 2,870 raw at the band's middle, against its 1,000-line budget read at 1.75 times (about 1,750). So two cuts were taken before review: T70's flow facts, their rebind and `checkSecretUse` on T94j.1's decider (D-T70-8's flow-fact, segment, rebind and decider-path clauses, about 1,000) to a new T94l.1, directly after T94l; and D-T84-5's `authorize` and restore ports (about 265) to T94m, beside the custody facts. Review 2's fixes put the rest at about 1,725, and T94k.2 had landed 16% over its price, so the coordinator's ruling 3 for T94l (2026-12-02) took the disclosure gate with the plaintext cases (D-T70-8's disclosure clause, REQ-SEC-716, about 400) to T94l.1 too. T94l keeps about 1,345 (about 1,180 to 1,510). One release authority per store scope over T70's `createContentRelease`, built in the engine plane on the engine's guarded identity, serves the engine's `content/export` with the principal's own credential and governance's `release`, and later T94l.1's gate and check (D-T79-8, D-T79-6); until T94l.1 lands, a plaintext export is refused before `open` with a typed code and a reference-only export passes. An explicit export configuration, none by default, names each destination and its adapter, and the engine's start refuses a repeated or malformed id (REQ-POS-215). A `content/export` reserves its source scopes within the adapter's `decide`, under the principal's own session (REQ-PLAT-528). Each export is recorded with its destination in T71's provenance index through one new `ledger` export in `governance.ts`, because the `data.*` facts have one writer and neither `copy` nor `exportRuns` records a selection of items, with no `contracts` change (D-T79-7). T71's governance destroys through custody's per-scope ports (ADR-311 decision 4), with keystore's `erasureAppliedBody` and the held run's cancel, and retires each scope's port after a call. T83's erase coordinator takes `authorize` over the engine's guarded identity, so a closed session is refused, with each run's fence and the configured destinations. Both are exposed for T95's flows, which have no C0 engine method (D-T71-6, D-T83-3). Its conditional plan-check cut is the erase coordinator (about 370) to T94o. The coordinator's ruling 4 for T94l re-checked it at T94k.3's close (6d43787; PR #136; ADR-323), where the `sdk` census passes and krn-224 reads it passed. No shipped cell gains a component, no `RunEnv` seam or registered entry is added, and no census stand-in gains a member, so T94k.3's census needs no entry. T94l stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94l's file. It changes `sdk`'s `src/defaults/` and one `ledger` export, a patch, and no `contracts`, `kernel`, `authority`, `budget`, `effects`, `egress`, `keystore`, `model`, `tools`, `verify`, `context`, `compose`, `deployment` or `sandbox` `src`, and no peer range; if it would need to, its worker stops and returns to the coordinator. T95's, T94f's and T94h's contracts carry dated notes. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in three rounds; the reviews are in `docs/planning/reviews/2026-12-02_insert-T94l/`.
- 2026-12-02T17:02:36Z — inserted T94l.1 (`095l_T94l.1__flow-facts-and-secret-use.md`) after T94l and before T95, at chain row 95l after T94l's. D-T70-8 hands the composition T70's flow facts, their rebind after a restart, the disclosure budgets before a plaintext export's `open`, and `checkSecretUse` on the egress decider's path. The coordinator's ruling 1 for T94e (2026-11-29) and ruling 0 for T94h (2026-11-30) routed it to T94l, and its rulings 0 and 1 for T94l (2026-11-30) set the decider-path form: the decider's effect carries the credential binding's `secret.use` requirement, through new `egress` exports, not members, with the composed egress ask rebuilt through a builder that extends T94j.1's, and a missing grant denying or asking. T94l's drafter re-priced its scope at 7ec430fe at about 2,870 raw, so the coordinator's ruling 2 for T94l (2026-12-02), point 5, cut D-T70-8's flow-fact, segment, rebind and decider-path clauses to this insert before review. T94l's review round 2 found that its interim refused every plaintext export, so ruling 3 for T94l (2026-12-02), point 3, moved the disclosure gate here too, with T94l's plaintext cases. T94k.3 landed at 6d43787 (PR #136; ADR-323) and T94l at a4cf3c4 (PR #137; ADR-324, ADR-325). Flow facts: one `createFlowFacts` per composed run, built in `buildRun`, its records through the handed writer under producer `authority`, since the composed env's `sink` rejects; each model request's segments bound once per ref by their admitted source kinds, reading each instruction file's committed label and each skill delivery's `untrusted` wrapping, and joined with the run's prior context fact into one context fact over the request's stored body, at the recorder's `requested`, before `model.call.requested` commits and the request is dispatched, so a refused binding ends the run `model.record_refused` and the request is never sent. A resumed run's facts are re-admitted in the resumer port's `finish`, where T94k.2's skills loader rebuilds, each root through `bind` then `recover`, since `recover` admits only a fact its binder minted. The disclosure gate: budget's `createDisclosureGate` reserves before a plaintext export's `open` in T94l's `ReleasePort` adapter (`engineRelease`), replacing its interim refusal `plaintext_unavailable` (amending ADR-324 decision 2), on the owning run's account, rebuilt from the store for a run no handle holds, or the held run's own meter, since a rival journal's commit makes the live meter's next append stale; a rebuilt meter's key is zero-filled after the export. Secret use: two new `egress` exports, each `export-added` (`egress` 0.4.2, `sdk`'s `^0.4.0` holding), a factory over `EgressDeciderDeps` with `checkSecretUse` injected, since `egress` peers only `contracts`, whose credentialed effect carries the binding's `secret.use` requirement beside `net.connect`, and a builder that extends `egressEffect` without changing its print, writing that scope into the recorded arguments too; `EGRESS_BUILD` replaces both, so `foldPresented`'s rebuild uses the new builder. A missing grant denies or asks, a failed check denies the miss and never relaxes it, and no test-only grant is in a production default, each with a case that fails without it; only the decider's path is checked, since a route whose loaded rule permits, the model route among them, never reaches the decider, a gap D-T70-3's LV-05 leg meets, recorded for REC.2, whose `egress` change the coordinator routes (its ruling 1 for T94l.1, point 4); the approved credentialed ask's stage-B case uses an origin-scoped `ask` grant as test-only policy (ADR-318 decision 4). No `RunEnv` seam and no component is added; `createFlowFacts` and `checkSecretUse` join T94k.3's registered entries, and `createEgressDecider`'s and `egressEffect`'s entries re-point to the two new exports, and one census cell is timed before and after under T94k.3's 60 s cap, never raised. About 1,570 at the START's prices against its 1,000-line budget read at 1.75 times (about 1,750), its band about 1,180 to 1,880, with two conditional plan-check cuts, the worker's checkpoint before the rebind: the rebind to T94n, a resumed run binding afresh until it lands, then the gate with the plaintext export to T94o. T94l.1 stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94l.1's file; it flips D-T70-8 at its close under the date rule, and T94o closes REQ-DX-110 and D-T94-1. It changes no `src` outside `egress`'s two exports and `sdk`'s `src/defaults/`, and no `contracts`, `kernel`, `authority`, `budget`, `context` or `ledger` `src`, peer range or graph row; if it would need to, its worker stops and returns to the coordinator. T95's, T97's, T104's and T117's contracts, and each committed contract whose text or notes give T94l these clauses, carry dated notes, and D-T70-3 a note on the gap. Its ADR is ADR-326. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-02_insert-T94l.1/`.
- 2026-12-02T21:52:11Z — inserted T94m (`095m_T94m__lease-gate.md`) after T94l.1 and before T94m.1, at chain row 95m, the nineteenth of T94's run-time inserts. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition, and the coordinator's later rulings cut the running composition into the inserts T94c to T94l.1. The coordinator's ruling 0 for T94j (2026-11-30) gave this insert the broker's lease gate with REQ-SEC-413 whole, its worker ruling 2 for T94h (2026-12-01) the in-flight stop (D-T94h-1), and its rulings 0 and 2 for T94l D-T50-4's custody facts and D-T84-5's `authorize` and restore ports. Its drafter re-priced the whole at 5643d99a on the coordinator's prices (ruling 2 for T94m, 2026-12-02) at about 2,730 changed lines at the middle, against the 1,000-line budget read at 1.75 times (about 1,750). So it was cut before review, as the coordinator's ruling 3 for T94m (2026-12-02) accepted: T94m.1, new at row 95m directly after it, takes the custody facts and D-T84-5's ports, about 1,025. The coordinator's ruling 5 for T94m (2026-12-02) took the lease gate on a resumed run to T94n, as the T94n split's plan places it. Its ruling 6 (2026-12-02), on T94l.1's landing figures, cut the turn push and refusal count and the turn interrupt with the in-flight stop, about 620, to T94m.2 (`095m_T94m.2__turn-and-interrupt.md`), new at row 95m directly after T94m.1, which owns the `kernel` 0.12.0 change. T94m keeps the lease gate on a fresh run with its fail-closed refusal, about 1,150. Until T94m.2 lands, nothing is counted per turn and nothing is interrupted, as today; until T94n lands, a resumed run's broker is lease-gated afresh and an earlier child's lease reservation stays open after an unclean end. In the sidecar child, one lease broker per broker module runs over its own lease log, its grants reserved on the run's meter in the orchestrator through the entry's own frames, and the child also imports `budget` and `model`, amending ADR-297 decision 1; its other deps keep their production values, so the decider's 2 s deadline stays fixed (D-T59-5's `leases`; REQ-OBS-319). `estimate` runs in the child by one additive `model` export, the dialect's pre-call estimate over a request body, and one additive `budget` export for its account vector. `renew` is the guard's renewal by one additive `budget` export, which sizes each lease by S4:471, fills the grant request and grants through a `LeaseBroker.grant`-shaped function with the run's meter. Every lease the composition granted is closed and settled by the run's close, an `exec` lease's used amount consumed on the account, so a call is charged once; only one live at a suspension stays reserved, for T94n. `model`'s export reprints `WIRE_VERSION`, so `model` is 0.7.0, with `sdk`'s and `model-aisdk`'s ranges following (ruling 3 for T94m, point 3). The composed run's model calls first cross the real broker here, to a loopback stub through one test-only option on the internal `BuildOptions` (ruling 6 for T94m, point 2), and fail typed with no direct dial once the broker is gone (REQ-SEC-413, REQ-SEC-418). The census gains no component, seam, run or stand-in change; the renewal export joins its registered entries. T94m stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94m's file. It changes `sdk`'s `src/defaults/`, `child/sidecar.mjs` and the census's registered entries, one `model` export and the `budget` exports, and no other `src`; if it would need to, its worker stops and returns to the coordinator. T97's and T104's contracts, T94d's for its real cells, T94f's for the resumed lease gate, and every contract that names T94m for the custody facts, D-T84-5's ports, the turn or the interrupt, carry dated notes. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 3 rounds; the reviews are in `docs/planning/reviews/2026-12-02_insert-T94m/`.
- 2026-12-03T00:19:12Z — inserted T94m.1 (`095m_T94m.1__custody-facts.md`) after T94m and before T94m.2, at chain row 95m after T94m's, the twentieth of T94's run-time inserts. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. The coordinator's ruling 0 for T94l (2026-11-30) moved D-T50-4's custody facts to T94m, and its ruling 2 for T94l (2026-12-02), point 5, moved D-T84-5's `authorize` and restore ports there too. T94m's drafter re-priced the whole at 5643d99a at about 2,730 changed lines at the middle, against the 1,000-line budget read at 1.75 times (about 1,750), so the coordinator's ruling 3 for T94m (2026-12-02), point 1, cut both to T94m.1. Re-priced at d69178a5, T94m's close, T94m.1 whole would land near 2,700 at the overruns T94l.1 and T94m landed at, so the coordinator's ruling 3 for T94m.1 (2026-12-02) cut it again before review. T94m.1 keeps the custody facts. T94m.3 (95m, after T94m.2; `095m_T94m.3__retention-ports-and-held-store.md`, inserted after T94m.2's insert) takes the held store's lane, D-T84-5's `authorize` and restore ports at C0 and the test-only identity, with the records of LV-08's two C1 items. That ruling also prices each new insert at about 1.7 times the earlier figures, and cuts one before review if its middle at that rate passes about 1,750. The design starts from T94m's drafter's notes § 11.4, re-cited at d69178a5, after T94l, T94l.1 and T94m landed (PRs #137 to #139; ADR-324 to ADR-328). The five `keystore.*` kinds are stated in T94c's form for D-T46-7: bounded bodies in one `contracts` group registered last and exported from `./authority`, their `kind-fields.json` entries, and `keystore` draft builders; the `contracts` change must be additive, or the operator rules it. One recorder over every port custody's start hands out, the `keystore()` field and each port `CustodyStart.scoped` returns, through which T94l's governance destroys, records each fact from the value custody returns on a custody control stream of the store before the call answers. It refuses before custody is called any operation whose fact could not commit, each one on a store in recovery hold among them, reads its stream back so a repeated destroy records nothing twice, and commits an erase's facts before governance's `ledger.erasure.applied`, so a retry loses none. No production path writes `keystore.restore.applied` until T94m.3 binds the restore ports, and no case of T94m.1 rests on a restore. The recorder adds no frame on the sidecar's channel: custody's requests keep the keystore port's own tag, and T94m's lease frames the entry's own, so the two share no tag or inbox. The census gains no entry, no stand-in member and no per-run cost, since its world never passes through custody's start. About 950 at the band's middle on the earlier prices and about 1,615 at 1.7 times, under the read budget, with the worker's checkpoint after deliverable 1 and the recorder's first four cases (about 650, or about 1,105 at 1.7 times, stopping past about 1,190) and no conditional cut named; a cut the coordinator rules there goes to T94m.3. T94m.1 stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94m.1's file. It changes `contracts` additively, `keystore`'s exports, `kind-fields.json` and `sdk`'s `src/defaults/`, and no other `src`; if it would need to, its worker stops and returns to the coordinator. T94's contract carries a dated note, and D-T84-5's note at this insert re-points to T94m.3 every committed line that names T94m.1 for that row's `authorize` or restore ports, or for the held store's lane. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-03_insert-T94m.1/`.
- 2026-12-03T05:03:10Z — inserted T94m.2 (`095m_T94m.2__turn-and-interrupt.md`) after T94m.1 and before T94m.3, at chain row 95m after T94m.1's, the twenty-first of T94's run-time inserts. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. The coordinator's ruling 0 for T94j (2026-11-30), points 1 and 4, gave T94m the client's `turn` and the turn interrupt, its worker ruling 2 for T94h (2026-12-01), point 3, the in-flight stop (D-T94h-1), and its ruling 6 for T94m (2026-12-02), point 1, cut the three to this insert before T94m's review. T94m binds REQ-SEC-413's lease gate and fail-closed refusal; T94m.2 binds its count per participant and turn and its third-refusal interrupt, on a fresh composed run; T94n a resumed run's. In `kernel`, `KernelRunHandle.interrupt(turn)` stops only the run's named open turn: it cuts the model attempt in flight or stops the running tool call through the kernel's own stops, records `kernel.interrupt.applied` only for a stop it made, settles the rest of a batch undispatched so every proposed call has one outcome, closes the turn `awaiting_input`, and leaves the run open for its next input; it is inert for any other turn and after a cancel, a driver stop or the terminal, and never cuts the completion gate. For an attempt a cancel or a host stop cut, the aborted call is still charged at its bound, and its `budget_unpriced` verdict no longer ends the run, which ends or suspends as the stop says: recorded for REC.2, and not taken for the interrupt. By ruling 0 for T94m.2 (2026-12-02), point 1, the interrupt fails closed: under an enforced `cost_usd` the attempt it cut ends the run `failed/budget_unpriced`, the interrupt recorded first; every other verdict stands. The turn that follows an interrupt is the kernel's landed `reopen`, bounded by the ceilings C0 requires finite and the no-progress window (its point 2), a summariser's refusals, which count and go on under a `not-enforced` `cost_usd`, among them. By its ruling 1 (2026-12-02), point 2, the landed paths on which a completed response's calls are left unanswered stay as they are, opened as D-T94m.2-1 for T94n.1. By its ruling 2 (2026-12-03), point 2, the `exec` placement's turn push, with its composed case and mutant, goes to T94n.1 (95n): until then an `exec` dispatch's refusals count under no pushed turn, as T94m left them, and its third same-reason refusal interrupts nothing. The member sizes `signature-changed`, so `kernel` is 0.12.0 (ruling 4 for T94m, point 2), with `sdk`'s range on it following. In `sdk`, the composition pushes the model placement's turn at each `ledger.turn.opened` it observes and awaits the answer before that turn's first model request, pushes none for an `mcp-stdio` placement, and binds the client's `interrupt` to the started run's handle. A step's own refused model call ends the run at the first refusal, so the composed third refusal is INJ-10w's re-issue inside one call. Three landed cases change, each with its before and after: the pinned in-flight cancel, and two that drain a held call. The census world's broker stand-in answers `turn`; nothing else joins the census. Its drafter priced it at about 1,085 changed lines at the middle; at the prices recalibrated after T94m's landing, about 1.7 times the old, that passed the 1,000-line budget read at 1.75 times (about 1,750), so ruling 2 for T94m.2 took the `exec` push's cut, leaving about 995 at the old prices and about 1,690 at 1.7 times. The one conditional plan-check cut left is the composed "counted afresh" case with its mutant (about 155 at 1.7 times), to T94n.1. T94m.2 stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94m.2's file. It changes `kernel`'s one member and precedence, `sdk`'s `src/defaults/` and the census world's `turn`, and no other `src`; if it would need to, its worker stops and returns to the coordinator. T105's and T94m's contracts carry dated notes. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-03_insert-T94m.2/`.
- 2026-12-03T12:43:15Z — inserted T94m.3 (`095m_T94m.3__retention-ports-and-held-store.md`) after T94m.2 and before T94n, at chain row 95m after T94m.2's, the twenty-second of T94's run-time inserts. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. The coordinator's ruling 2 for T94l (2026-12-02), point 5, moved D-T84-5's `authorize` and restore ports to T94m, and its ruling 3 for T94m (2026-12-02), point 1, cut them with D-T50-4's custody facts to T94m.1, in the form of its worker ruling 1 for T94l (2026-12-02): `PRINCIPAL_METHODS` is the closed C0 registry and no C0 session carries `data.policy`, so production refuses every policy change, the bindings are proven under a test-only identity, and T94l's refusals are not flipped. A restored store in recovery hold admits only its hold lane, so the coordinator's ruling 0 for T94m.1 (2026-12-02), point 1, took form (b), one narrow `ledger` change. Re-priced at T94m's close, T94m.1 whole would land near 2,700 at the overruns T94l.1 and T94m landed at, so its ruling 3 for T94m.1 (2026-12-02) cut the held store's lane, `authorize`, the restore ports and the test-only identity here before review, with the records of LV-08's two C1 items. The design is T94m.1's drafter's notes § 13, committed with T94m.1's review record, re-cited at T94m.2's close (3de371ee). One more condition in `ledger`'s hold lane admits a restore's `keystore.restore.applied`, and only it, on the held store's own control stream, amending ADR-278: such a commit carries no erase or blob, and the release read after a lane commit takes only the hold's own records, so a restore fact never releases the hold, with a case showing every other record still refused and the release-read mutant failing; T94m.1's recorder (ADR-329), which refuses every recorded operation on a held store, is narrowed for a restore, so its fact commits before it answers. T84's `authorize` binds over the engine's guarded identity, which at C0 refuses every policy change, the recovery hold and its release among them, so a restored store stays held on the composed host. The restore ports bind through T94m.1's recorder for a store restored with one optional `LiveCoreDeps` input, so `sdk` moves a pre-1.0 major. T94l's test-only identity is extended to `data.policy` in test support only, and T94b's source scan gains a check that no `src` module imports test support. Nothing joins the census, since every binding is made in the engine plane at the engine role's start. About 873 at the band's middle on the earlier prices and about 1,484 at 1.7 times, under the read budget, with the worker's checkpoint after the lane, `authorize` and the identity's extension (about 492, or about 836 at 1.7 times, stopping past about 986) and one conditional cut, the restore ports (about 346, or about 588 at 1.7 times), to a new insert directly after T94m.3 that the coordinator names at the checkpoint. T94m.3 stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94m.3's file. It changes `ledger`'s hold lane and `sdk`'s `src/defaults/`, and no other `src`; if it would need to, its worker stops and returns to the coordinator. T107's contract carries a dated note naming the C0 consequence for its AC3's and AC4's two checks and the operator's answer of 2026-12-02, which accepted both as later-phase (C1) items (addendum 21, item 32), and T95's a note that its principal-session policy and erase flows meet the same refusal (the T94n split's decision 5); D-T84-1, D-T84-5 and D-T94-1 take notes, and the follow-up row D-T94m.3-1 opens at this insert. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-03_insert-T94m.3/`.
- 2026-12-03T14:58:00Z — inserted T94n (`095n_T94n__resumed-placement-and-re-executions.md`) after T94m.3 and before T94n.1, at chain row 95n, the twenty-third of T94's run-time inserts and the first of the T94n split's eleven units. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. The coordinator's worker ruling 3 for T94f (2026-12-01) moved the composed resume's re-executions and most of its AC3 and AC5 cases to T94n (ADR-308; D-T94f-2), its ruling 5 for T94m (2026-12-02) moved the lease gate on a resumed run here, and ADR-331 decision 12 left a resumed run's turn push and `interrupt` binding here. The first T94n draft overflowed, so the coordinator's rulings 0 to 2 for the T94n split (2026-12-02) re-planned the rest as T94n, T94n.1 to T94n.9 and T94o at about 1.7 times the earlier prices (`plan-r2.md`). Its ruling 2 for T94n (2026-12-03) took, at point 1, one additive `verify` export for the test command's intent and one-command attempt (`intentOf` and `attempt` moved out of `createTestCommand` unchanged; `verify` 0.4.2, export-added), so `sdk` never restates the requirement recovery re-decides on; and, at point 3, cut the stand-in fence read-back and the unfenced repeat to T94n.3. Re-priced whole at about 1,299 on the earlier prices and about 2,208 at 1.7 times, so the coordinator's ruling 3 for T94n (2026-12-03) cut the lease gate on a resumed run to T94n.9, with T94m.2's host-stop lease and ruling 2's pinned lease id, its pin and its fail-closed case. Its interim fails closed: until T94n.9, ADR-328 decision 9 and ADR-331 decision 13 stand, and nothing is released or under-charged. After review 1, the coordinator's ruling 4 for T94n (2026-12-03) moved the run's one admission into the hand-over, after T94f's reading of its refused hand-over, so recovery's dispatches run admitted, and moved the resumed turn's push and `interrupt` binding to T94n.1a, beside the `exec` placement's push; until T94n.1a, ADR-331 decision 12 stands, and each refusal still refuses its own call. Ruling 5 for T94n (2026-12-03) accepted the admission awaited inside `recover`, the port's catch answering every hand-over refusal `resume_refused` with the lease released, and the credential's window to that resume's exit. T94n keeps: the `exec` placement re-attached to its own recorded session at the taker's generation, with `run` taken from the stream, and the fixture backend's `resume` keeping the placement's files; an async `recovery` whose `propose` rebuilds each step from the record and refuses `recovery_unsupported` when it cannot; `rematerialize`, the built-ins' edit through `tools`' `intake` and `dispatch` under the recorded precondition, and the test command through the validator's own dispatch; each command carrying the authorization recovery's revalidation minted, with a case and mutant for each of the requirement and the authorization; AC3's re-dispatch with the revoked-grant denial, the open materialisation's `recovery_required`, the checkpoint case and T94f's mutants list; and the run's one admission in the hand-over, where a refusal, there or later, closes what it opened and releases the lease, with the run left open. About 1,025 at the band's middle on the earlier prices and about 1,743 at 1.7 times, with the worker's checkpoint after the re-attach, the admission and the executes (about 770, or about 1,309 at 1.7 times, stopping past about 1,315) and no conditional cut left; the coordinator rules any overflow there. Nothing joins the census, since every binding runs only on a resume. T94n stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n's file. It changes `sdk`'s `src/defaults/` and `verify`'s `test-command.ts` and index, and no other `src`; if it would need to, its worker stops and returns to the coordinator. T95, T97, T104, T94l.1, T94m, T94m.2 and T94f carry dated notes re-pointing the first plan's letters, the resumed lease and the resumed turn to T94n.1a, T94n.2, T94n.6, T94n.8 and T94n.9 (`plan-r2.md` § 6; rulings 3 and 4 for T94n); D-T94-1, D-T59-5, D-T94f-2, D-T63-3, D-T69-5, D-T78-4, D-T61-4, D-T70-8, D-T94l-1, D-T94l.1-1 and D-T43-4 take notes. The next planned insert is T94n.1. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-03_insert-T94n/`.
- 2026-12-03T20:38:28Z — inserted T94n.1 (`095n_T94n.1__hand-over-and-rebuilds.md`) after T94n and before T94n.1a, at chain row 95n, the twenty-fourth of T94's run-time inserts and the second of the T94n split's units. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. The coordinator's worker ruling 3 for T94f (2026-12-01) moved the composed resume's unshown AC3 and AC5 cases to T94n (ADR-308; D-T94f-2); its ruling 5 for T94k.1 (2026-12-02), points 4 and 5, made a resume naming a required MCP server fail closed until its reconnection, T94k.1's cut 4 with review 2's R21, lands (ADR-321 decision 16); and worker ruling 2 for T94l.1 (2026-12-02), point 1, left a resumed run bound afresh, its pre-restart segments `unknown` roots, until the rebind (ADR-326 decision 7). The coordinator's ruling 2 for the T94n split (2026-12-02) gave these to T94n.1 (`plan-r2.md` § 3), and ruling 2 for T94m.2 (2026-12-03), point 3, homed D-T94m.2-1 and the `exec` placement's turn push here too. Re-priced whole at about 1,304 on the earlier prices and about 2,217 at 1.7 times, so the coordinator's ruling 1 for T94n.1 (2026-12-03) cut D-T94m.2-1, with a fifth path it names (an overflow `finish`'s retry), and the `exec` push together to T94n.1a, a new insert directly after this one, and the coordinator's ruling 4 for T94n (2026-12-03), point 3, gave T94n.1a T94n's resumed turn push and `interrupt` binding too. Until T94n.1a lands, a completed response's calls on those paths stay unanswered in the composed transcript, so a provider may refuse the next request (D-T94g.1-1), and an `exec` dispatch's refusals, and a resumed run's, count under no pushed turn. T94n.1 keeps, `sdk`-only: AC5's charge and release at the bound, the gap record and the spill refold, and AC3's crash-reconstructed stop, refused hand-over (answered by T94n's port catch; a run refused after its header is refused `instruction_not_bound` before any takeover, ADR-319 decision 9, so T94f's recurrence is read at C0 for REC.2) and resumed `any` run with no probe report, each case with its mutant, over T94n's crash support with a lapse form and its own kill points, and none stopped or killed inside the kernel finding's window, which T94n.2a closes (the coordinator's ruling 1 for T94n.2, 2026-12-03, point 3); the reconnection before the first request, in the resumer port's `finish`, through the run's gate, with authority reopened over the server placements and the servers closed with the resumed run, a required server's failed reconnection refusing the resume with the lease released and the run left open (ruling 1, point 5), after the hand-over's admission, which T94n (ADR-335) makes at the wrapped guard of `recover`; and the rebind in `finish` through `authority`'s `bind` and `recover`, seeding the once-bound table, so no segment is re-rooted to a parent it does not have. D-T94f-2 flips at T94n.3 (ruling 1, point 3). Nothing joins the census, since every binding acts on a resume. Review 1 added the resumed servers' close, which changes `composed-resume.ts` ahead of T94n.1a's resumed push (the coordinator's ruling 2 for T94n.1, 2026-12-03), and the coordinator's ruling 3 for T94n.1 (2026-12-03) re-cited it at T94n's close. About 998 at the band's middle on the earlier prices and about 1,697 at 1.7 times, under the read budget, with the worker's checkpoint after AC5's and AC3's cases (about 462, or about 785 at 1.7 times, stopping past about 810) and one conditional cut, the MCP reconnection with the servers' close (about 284, or about 483 at 1.7 times), to a new insert after T94n.1a that the coordinator names if it is taken; its interim is ADR-321 decision 16's fail-closed resume. T94n.1 stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.1's file. It changes `sdk`'s `src/defaults/` only; if it would need another `src`, its worker stops and returns to the coordinator. T94k.1's and T94m.2's contracts carry dated notes, and D-T94-1, D-T94m.2-1, D-T59-5, D-T94m.2-2 and D-T77a-1 take notes. The next planned insert is T94n.1a. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-03_insert-T94n.1/`.
- 2026-12-04T02:06:26Z — inserted T94n.1a (`095n_T94n.1a__turn-pushes-and-unanswered-calls.md`) after T94n.1 and before T94n.1b, at chain row 95n, the twenty-fifth of T94's run-time inserts, inside the T94n split but not one of `plan-r2.md`'s units. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. T94m.2's review found that a completed response whose step the kernel closes `error` leaves its calls unanswered in the composed transcript (D-T94m.2-1), and the coordinator's ruling 2 for T94m.2 (2026-12-03) sent it, with the `exec` placement's turn push, to T94n.1. The coordinator's ruling 1 for T94n.1 (2026-12-03) cut both here before review, adding a fifth path, an overflow `finish`'s retry, and its ruling 4 for T94n (2026-12-03), point 3, added T94n's resumed turn push and `interrupt` binding. Its first draft found the transcript rule it was given unsound on two reachable paths (a step closed before its request is recorded, and a judge step's `error` close, each withdrawing an earlier answered response), and the coordinator's ruling 1 for T94n.1a (2026-12-03) ruled form A: `TranscriptView` keeps the open step's transcript call, a `ledger.step.closed` with `stop: "error"` withdraws that call's response and a `kernel.retry.scheduled` its call's, the schema version moves to 3, and `context` moves to 0.8.0 with `kernel`'s and `sdk`'s peer ranges at `^0.8.0`, `kernel` changing otherwise only in its tests. Its review 1 found that the withdrawal makes `context`'s recorded-run oracle fail C8 on the overflow's retry, whose compaction record commits before the retry, and that a recorded host stop closes the turn its resume would keep; the coordinator's ruling 2 for T94n.1a (2026-12-03) put C8's narrow pass for a withdrawn response here, with `context`'s printed API moved by the view's member alone, and re-priced the insert. At T94n.1's close (6dfed3e0), the coordinator's ruling 3 for T94n.1a (2026-12-04) had the contract re-cited there, dropped the contingency for T94n.1's conditional cut, which was not taken, and kept every case out of the kernel finding's window, between a `finish` close with proposed calls and their dispatch, which the coordinator's ruling 1 for T94n.2 (2026-12-03), point 3, gives T94n.2a. Until T94n.1a lands, those paths leave a completed response's calls unanswered, so a provider may refuse the next request (D-T94g.1-1), an `exec` dispatch's refusals count under no pushed turn, and a resumed run's refusals count under no turn and interrupt nothing (ADR-331 decision 12). T94n.1a keeps: the fold's rule with five `kernel` cases, one per path, red first, a `context` case for the negatives, C8's pass with its two cases, and one new `sdk` overflow assertion; the `exec` push in the broker's `dispatch`, after `load` and before `mint`, awaited; and the resumed writer observed, the kept open turn pushed directly after T94n's admission inside `recover`, and `interrupts` bound on the kernel's resumed handle before T94n.1's close wraps it, shown over T94n.1's kill support with a crashed holder, with the turn a recorded host stop's resume opens pushed through the observed writer. Nothing joins the census: the `exec` push meets the stand-in's `turn`, which answers `ok` and records nothing, and no cell's fold changes. About 849 at the band's middle on the earlier prices and about 1,443 at 1.7 times (about 874 to 1,571 at the last six landed ratios), under the read budget, with the worker's checkpoint after D-T94m.2-1 (about 440, or about 748 at 1.7 times, stopping past about 907) and no conditional cut. T94n.1a stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.1a's file. If it would need a change beyond `context`'s `transcript.ts` and C8 in `oracle.ts`, `kernel`'s tests and manifest, and `sdk`'s `src/defaults/` and tests (neither `roles.ts` nor `live.ts`), its worker stops and returns to the coordinator. No contract takes a note, since every one that names these items already names T94n.1a, and D-T94-1 takes a note. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-04_insert-T94n.1a/`.
- 2026-12-04T04:48:44Z — inserted T94n.1b (`095n_T94n.1b__custody-loss-fails-closed.md`) after T94n.1a and before T94n.2, at chain row 95n after T94n.1a's, the twenty-sixth of T94's run-time inserts and not one of the T94n split's units. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. The watched case `engine-access.test.ts` "fails closed with custody lost" failed four times under load (T94j, T94k.1, T94k.2 and T94n), its direct sealed read answering `ok` after the deployment read `degraded`; it passed in T94n.1's and T94n.1a's gates, at about 31 s. A read-only diagnosis (`docs/planning/work/BUILD/returns/custody-diagnosis.md`, SHA256 cd3c1679693b963de068385a24efa23c87a4bb8cc80dd2beeff38c5ab500b1f7) found a real fail-open, and the coordinator checked its central claims at cadf25dc; each holds at T94n.1a's close (31389276), where the files the two holes cite are unchanged. The store's keystore provider reaches the custody start's ports without the supervisor's reading, and a port drops its held keys only on its channel's `disconnect`, while the supervisor enters `degraded` on the child's `exit`, so a held key opened sealed content in between; and a loss the gate marks while the child lives severs nothing, so the ports kept answering and could obtain new keys. Engine clients that already pass the identity and owner checks, and in-process code holding `store()`, could read the plaintext; nothing bypassed authorization. T94n.1b makes every keystore port of a custody start reach the child through one view of its channel, severed by the first of the child's `exit`, its `disconnect`, and a rejected `call` or `verify` of the custody connection, which is exactly when the gate marks custody lost. The sever runs each port's own `disconnect` handling, so every held key is zero-filled before the supervisor enters `degraded`; after it a send refuses `custody_unavailable` at once, and a late reply's keys are zero-filled. The watched case asserts its one child and waits on custody's role reading `lost`. The diagnosis's form (ii), the store's provider through the supervisor's reading, is not taken, since the view fails every port of the start closed, whichever provider handed it out, and zero-fills the keys; `keystore`'s own `exit` subscription is not taken, since it would move `keystore`'s printed API (the coordinator's ruling 1 for T94n.1b, 2026-12-03). Its review 1 found that no case failed if the start's own port, which the engine plane and governance's restore also reach, stayed on the child's raw channel, and the coordinator's ruling 2 for T94n.1b (2026-12-03) added that check with its mutant. At T94n.1a's close, the coordinator's ruling 3 for T94n.1b (2026-12-04) had the contract re-cited there, with the landed seams of ADR-336 and ADR-337 and no case in the kernel finding's window, which T94n.2a closes: no case stops or kills a run. About 289 at the band's middle on the earlier prices and about 491 at 1.7 times (about 298 to 535 at the last six landed ratios), with the worker's checkpoint after the view and its case (about 148, or about 252 at 1.7 times, stopping past about 358) and no conditional cut. Nothing joins the census, since no census run starts the custody role. T94n.1b stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.1b's file; it binds T85's REQ-PLAT-310 without stamping it. It changes `sdk`'s `src/defaults/roles.ts`, and no other `src`; if it would need to, its worker stops and returns to the coordinator. No contract takes a note, and D-T94-1, D-T85-2 and D-T94a-1 take notes. The next planned insert is T94n.2. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-04_insert-T94n.1b/`.
- 2026-12-04T06:42:38Z — inserted T94n.2 (`095n_T94n.2__resumed-approvals-and-parked-runs.md`) after T94n.1b and before T94n.2a, at chain row 95n after T94n.1b's, the twenty-seventh of T94's run-time inserts and the third of the T94n split's units (`plan-r2.md` § 3). T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. The coordinator's worker rulings 4 and 5 for T94j (2026-12-01) moved four of T94j's cases to T94n (D-T94j-1): F3, an answer committed before a stop, whose dispatch the `effects` fold blocks by folding the request's `requirementDigest` as the approval's binding, so the gate's `answer` denies it `binding_changed`; F6, the ask after a takeover; F7, an answer to a run that holds no lease; and the ordinal case. Its rulings 0 and 2 for T94j.1 (2026-12-01 and 2026-12-02) joined the composed resume of a pending egress approval to F7 and the restart dispatch to F6. Its worker ruling 1 for T94h (2026-12-01) cut the recovery operations behind `runs/cancel` to T94n (D-T94h-1's cut 2), and its worker ruling 1 for T94f moved D-T94c-1 there. Its ruling 2 for the split (2026-12-02), with `plan-r2.md`, gives them all to T94n.2. Its ruling 2 for T94n.2 (2026-12-03; `docs/planning/work/_coordinator/2026-12-03-T94n.2-ruling-2.txt`, a gitignored work file, SHA256 aac5778ac1a33c11db49e359d6d1924f62b7f7bb862bfb6b29445149ea1d1c5e) accepted review 1's findings and moved D-T94c-1, with D-T89-5's takeover clause, on to T94n.8 before review, since with those findings the draft's middle passed the read budget at 1.7 times. Its ruling 3 for T94n.2 (2026-12-04; `docs/planning/work/_coordinator/2026-12-04-T94n.2-ruling-3.txt`, a gitignored work file, SHA256 80c486c048cfd54d936831cdf47b70ddb6e5d52ebfd362fa215c97db249e7035) re-cited the contract at T94n.1b's close (a0f2dfa6), against the landed T94n to T94n.1b (ADR-335 to ADR-338), and re-priced it. Until T94n.2 lands, a resumed run's answered approval is denied `binding_changed` and its call goes unanswered, a parked run's approval cannot be answered, and its `runs/cancel` is refused `run_not_driven`. T94n.2 keeps: F3's patch (`effects` 0.5.4, `doc-changed`, with no exported type or `FOLD_KINDS` changed), red first, with the landed `waits-kill` assertion turned, a binding-comparing case and the composed answered-before-stop dispatch, killed after the run's first dispatch recorded its probe; the resume binding answering an approve through T94n's table and a deny through the waits' answer, which never dispatches, since the table refuses a step it cannot rebuild, such as `shell`; F6 with the restart dispatch on the same resumed run, each with its fresh-writer mutant; one write form, ruled as drafted before review by the coordinator's ruling 1 for T94n.2 (`docs/planning/work/_coordinator/2026-12-03-T94n.2-ruling-1.txt`, a gitignored work file, SHA256 0f08967b08d9a97114dbc4bacd106d6e58a6e476a5fa0ff9b295bfb566dc4e6c), in which an engine method that writes to a run holding no lease takes it over through the composition's resumer, writes only through the taken-over writer, and ends with the run's own hand-over or close, needing no `kernel`, `contracts` or further `effects` change; the recovery-only recorder's window widened over the resume binding's answers, so an answered call carries its authorization; F7 through that form, with a pre-check that refuses anything but the run's own pending ask (no terminal record, its recorded binding, and an egress ask's dispatched origin) before any takeover, a held approve for a step the table does not hold refused by the pre-check before any takeover, a held deny of a `shell` ask settled `denied`, and T94j.1's egress resume case through the restarted broker under T94n.1a's kept turn, with stage B issued by the binding for an ask recorded before the stop; the ordinal case; the recovery operations built per run and kept off `ComposedRun`; a parked run's `runs/cancel` through `Resumer.cancel`, its reason captured after the takeover, its open effects closed in the closing group, no recovery run and no credential minted, with T84's gate refusing a retention-expired run's cancel. About 1,000 at the band's middle on the earlier prices and about 1,700 at 1.7 times, with the worker's checkpoint after F3, F7 with the write form, and the parked cancel (about 695, or about 1,182 at 1.7 times, stopping past about 1,216), and no conditional cut left. Each case that kills or stops a run and resumes it does so after a dispatch recorded the run's probe (ADR-337 decision 6), and none inside the kernel finding's window. Nothing joins the census, since every new binding runs on a resume or an engine method, and F3's fold adds no seam to a fresh run. T94n.2 stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.2's file. It changes `effects`' `fold.ts` and the gate's `load` kinds, and `sdk`'s `src/defaults/`, and no other `src`; if it would need to, its worker stops and returns to the coordinator. T94j, T94j.1, T94h and T94m carry dated notes re-pointing these items to T94n.2, and T94f, T94n and T94n.1 one each re-pointing D-T94c-1 to T94n.8; D-T94-1, D-T94j-1, D-T94c-1, D-T89-5 and D-T94h-3 take notes. By ruling 1 for T94n.2, point 3, the kernel finding (a resume restores neither `last` nor `proposed`, `kernel.ts:1166–1168`) is T94n.2a's, directly after T94n.2. Its ADR is expected at ADR-339. The next planned insert is T94n.2a, then T94n.3. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-04_insert-T94n.2/`.
- 2026-12-04T17:10:54Z — inserted T94n.2a (`095n_T94n.2a__resumed-proposed-calls.md`) after T94n.2 and before T94n.2b, at chain row 95n after T94n.2's, the twenty-eighth of T94's run-time inserts, inside the T94n split but not one of `plan-r2.md`'s units. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. T94n.1a's drafter found, reading only under the coordinator's ruling 2 for T94n.1a (2026-12-03; `docs/planning/work/_coordinator/2026-12-03-T94n.1a-ruling-2.txt`, a gitignored work file, SHA256 6913bafcdfa43a61d959f4bc233f1e079ad9f6d8b61faa5c9ded983bdd135d07), point 3, that a resume restores neither the drive's `last` nor its `proposed` (`kernel/src/kernel.ts:1166–1168` at 0f09dfdd). So a run stopped after a step closed `finish` with proposed calls, and before each was answered, resumes with the rest unanswered, against REQ-KRN-415 (T68's), and its first request carries them with no result, which a provider refuses. The coordinator's ruling 1 for T94n.2 (2026-12-03; `docs/planning/work/_coordinator/2026-12-03-T94n.2-ruling-1.txt`, a gitignored work file, SHA256 0f08967b08d9a97114dbc4bacd106d6e58a6e476a5fa0ff9b295bfb566dc4e6c), point 3, made it this insert, and ADR-337 decision 8 and ADR-339 decision 9 kept T94n.1a's and T94n.2's cases out of its window. Its ruling 1 for T94n.2a (`2026-12-03-T94n.2a-ruling-1.txt`, SHA256 7ab6c0d843dbef7ca224de1775dc6fdcd5705e74dd50198847b377f159ef5e40) ruled the outcome form, its ruling 2 for T94n.2a (`2026-12-03-T94n.2a-ruling-2.txt`, SHA256 cecc2269dab10ce18a84b6381c15128d37a0f5dc85fc748dcf5042d1193c30dd) brought the per-call form into `kernel` here and its reach from the record to T94n.7, and its ruling 3 for T94n.2a (`2026-12-03-T94n.2a-ruling-3.txt`, SHA256 d110bca7e38412e9c861b10b05b45510ca06d6df517f46c3701e413258155a44) applied review 1 and answered `cancelled` the calls after an approved ask in a restored closed turn. Its ruling 4 for T94n.2a (2026-12-04; `2026-12-04-T94n.2a-ruling-4.txt`, SHA256 317102048931a1c8111c6c59cd53140d6a84b6c374302367a50d06c825c7c495) re-cited the contract at T94n.2's close (0f09dfdd), against the landed T94n to T94n.2 (ADR-335 to ADR-339), and re-priced it; all four are gitignored work files. Until T94n.2a lands, such a run's calls get no outcome: a crash's kept turn and a recorded host stop's new turn each step again, and a custom strategy's dispatch of them ends `call_not_proposed`. T94n.2a keeps: one optional `ResumeBinding` member carrying the calls and the ids the record answers, its shape final (`kernel` 0.13.0, a pre-1.0 major that ruling 1 for T94n.2 approves, with `sdk`'s range on it `^0.13.0`), through which `reenter` restores `last` and `proposed` whole, an answer the record does not hold suspending the run `ledger_unavailable`; each unanswered call's outcome in the ruled form, a first dispatch where the record keeps the turn and ADR-330's batch rule, a permitted call answered `cancelled` and never run, where it closed it, with no answered call dispatched; `sdk`'s binding reading the completion's stored response, and answering nothing while any answer follows the close; seven `kernel` cases with their mutants, a mid-batch stop under a kept and a closed turn among them, and three composed cases over T94n.1's kill support with two pickers local to the case file. Each composed case that resumes is stopped after a dispatch recorded the run's probe (ADR-337 decision 6), and none needs T94n.2b's items. About 689 at the band's middle on the earlier prices and about 1,171 at 1.7 times, with the worker's checkpoint after the restore, the outcome form and the first three `kernel` cases (about 302, or about 513 at 1.7 times, stopping past about 767), and no conditional cut. Nothing joins the census, since the restore runs only on a resume. T94n.2a stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.2a's file. It changes `kernel`'s `resume.ts` and `kernel.ts` and `sdk`'s `src/defaults/`, and no other `src`; if it would need to, its worker stops and returns to the coordinator. D-T94-1 takes a note. D-T94n.2a-1 is opened at the insert for the composed run's mid-batch stop, whose answered set needs the call's id on the record, with T94n.7 its receiver. Its ADR is expected at ADR-340. The next planned insert is T94n.2b, the twenty-ninth, the resumed run's approved calls, by the coordinator's worker rulings 1 and 2 for T94n.2 (2026-12-04; `docs/planning/work/_coordinator/2026-12-04-T94n.2-worker-ruling-1.txt`, SHA256 1054718cd77f69ed7e38b5947189ff2687be7cd12b00df764ad8d8c9b803d6ef; `docs/planning/work/_coordinator/2026-12-04-T94n.2-worker-ruling-2.txt`, SHA256 e18706d8c2641409a555c36e8e81609db1e951020fb8f4a1dc14be798c9cba63; gitignored work files), then T94n.3. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-04_insert-T94n.2a/`.
- 2026-12-04T20:46:14Z — inserted T94n.2b (`095n_T94n.2b__resumed-approved-calls.md`) after T94n.2a and before T94n.3, at chain row 95n, the twenty-ninth of T94's run-time inserts, inside the T94n split but not one of `plan-r2.md`'s units. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. T94n.2's worker found, and stopped on, two things. First, the gate's `reattempt` (`effects/src/gate.ts:1194–1202` at 0f09dfdd), which `answer` reaches, refuses `precondition_required` for an `idempotent` `precondition` effect whose first marker recorded no precondition, so an approved `write` or `edit` that never dispatched can never be dispatched on a resume. Second, a resumed run's authority is reopened with no broker endpoint, no backend and no egress enforcer (`sdk/src/defaults/composed-resume.ts:143–171`), so stage B's issue on a resumed run is refused `unenforceable_bound`, and with an endpoint alone `backend_dimension_missing`. The coordinator's worker rulings 1 and 2 for T94n.2 (2026-12-04; `docs/planning/work/_coordinator/2026-12-04-T94n.2-worker-ruling-1.txt`, SHA256 1054718cd77f69ed7e38b5947189ff2687be7cd12b00df764ad8d8c9b803d6ef, and `2026-12-04-T94n.2-worker-ruling-2.txt`, SHA256 e18706d8c2641409a555c36e8e81609db1e951020fb8f4a1dc14be798c9cba63, both gitignored work files) moved the work that rests on them here (ADR-339 decision 10), and the coordinator's ruling 1 for T94n.2b (2026-12-04; `docs/planning/work/_coordinator/2026-12-04-T94n.2b-ruling-1.txt`, SHA256 a6ad2b9a6bad6946b898fa47edcd47d8bd4082495170cc748728fa9f672d9657, a gitignored work file) ruled its two design points: the first as drafted, except that a first attempt whose own check fails at the resume settles `abandoned`, as the fresh path does; the second as drafted, with its constraints. Until T94n.2b lands, a committed `write` or `edit` approve that the resume binding meets is refused `precondition_required`, so each resume ends `suspended` `crashed` until the crash-loop guard parks the run; F7's held approve of one is refused by the pre-check before any takeover; and a resumed run's egress approval is answered with its stage-B issue refused. T94n.2b keeps: the gate's first attempt reading the precondition after the takeover, under the taken-over lease and before its marker, through one optional `EffectGateDeps` member, gate-wide, a marked effect keeping its first marker's, the member's answer telling a precondition, a failed own check (settled `abandoned` `cancelled`, never dispatched) and no read possible (refused `precondition_required`) apart (`effects` 0.6.0, a pre-1.0 major, with `sdk`'s range `^0.6.0` and the lockfile moving only for it); the run's authority reopened over the restarted broker's endpoint, the broker's egress enforcer and the run's own backend, with the run's one sandbox made at the resume's build, nothing appended, minted or started before the takeover, the two reopens over one recorded read, and R21 unchanged; the recorder's window over the resume binding's answers; T94n.2's two pins converted, each in its own commit before the change; F7's held approve dispatched through the taken-over writer, with the pre-check's precondition check removed; the egress retry under the kept turn; the ordinal case. About 912 at the band's middle on the earlier prices and about 1,550 at 1.7 times, with the worker's checkpoint after the approved call's dispatch path (about 512, or about 870 at 1.7 times, stopping past about 982), and no conditional cut. Nothing joins the census, since the census drives fresh starts and the reader is called only on a resume's answer or recovery. T94n.2b stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.2b's file. It changes `effects`' `gate.ts` and `sdk`'s `src/defaults/`, and no other `src`; if it would need to, its worker stops and returns to the coordinator. D-T94-1 takes a note. No row is opened at the insert; T94n.2b opens one REC.2 row at its close. The next planned insert is T94n.3. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-04_insert-T94n.2b/`.
- 2026-12-07T06:06:29Z — inserted T94n.3 (`095n_T94n.3__real-backend-containment.md`) after T94n.2b and before T94n.4, at chain row 95n, the thirtieth of T94's run-time inserts and unit 4 of the T94n split's second plan. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. The coordinator's ruling 2 for the T94n split (2026-12-02; `docs/planning/work/_coordinator/2026-12-02-T94n-split-ruling-2.txt`, SHA256 c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c, a gitignored work file) adopted the second plan, `plan-r2.md`, whose § 3 gives this unit D-T64a-1's real cells (by the coordinator's ruling 0 for the T94n split, `2026-12-02-T94n-split-ruling-0.txt`, SHA256 b058d861126ff2f013dffa4a3823ea988bbf3b0257700165a2e52ef367d495a5, point 1), T94f's fence case on real `sandbox-exec` with a second takeover (ruling 4 for T94f, point 1), the fence record between a takeover and a crash-loop park (worker ruling 2 for T94h, point 1; ADR-311 decision 12), and the fingerprint refusal with the validator's budget admission (worker ruling 1 for T94e, cut 1; ADR-305 decision 12). The coordinator's ruling 2 for T94n (2026-12-03; `2026-12-03-T94n-ruling-2.txt`, SHA256 fa9da71c0c8a91fa114196c0cb46cc4f209d7ba9c4f7463428de3b6b5f130096), point 3, added T94n's cut: the stand-in fence read-back and the unfenced repeat. The two design points are ruled by the coordinator's ruling 1 for T94n.3 (`docs/planning/work/_coordinator/2026-12-04-T94n.3-ruling-1.txt`, SHA256 51ab667feca11d73ead63e237b930ec5cd49bdaa10765238bb6b1c1ef2a44404, a gitignored work file): the real backend's host-safety form, as drafted, with every real case in one `tooling/test/` file under `pnpm test:tooling`, failing (never skipped) without the real backend, and an OS-runtime abort read as a stop, never a pass by rerun; and the second takeover beside T94n.2b's reader, as drafted, each cut taken after a `shell` command's marker, so no precondition is read at either takeover. Until T94n.3 lands, D-T64a-1's real cells are unobserved on the composed run, the fence's proof on real `sandbox-exec` is unshown (its read-back over the real store is T94f's), the run's fingerprints never reach its sandbox request, the validator's budget is the listed stand-in, a stand-in stop's record is unread back on the composed run, and the unfenced repeat's denial is unshown there. T94n.3 keeps: the real cells, each the OS's own denial with the command's group in the fence registry, and HOST-03d's joint observation (`unknown_tool`, then the profile's denial of a kept command's write); the fence across two takeovers, each record committed through the taken-over writer and read back, a stale generation's re-attach refused `stale_fence` by the backend and a stale writer's late settle refused `superseded`; the fence record before the park, on the real backend; the run's fingerprints passed in every sandbox request through `composed-run.ts`' `sandbox` field, on a start and a resume, with no reported type changed; the validator's budget over the run's own guard, with `ComposedRunSeams.validationBudget` and its two test-support stand-ins removed (`sdk` 0.15.0 expected, its pre-1.0 major approved by ruling 1, point 3); the stand-in fence's recording and uncommitted forms, the unfenced repeat denied `revalidation-failed`, `stop_evidence_unrecorded`, the fenced repeat decided against the record, and an unfenced re-execution keeping its first marker's precondition. About 967 at the band's middle on the earlier prices and about 1,644 at 1.7 times, with the worker's checkpoint after the real backend's file (about 632, or about 1,074 at 1.7 times, stopping past about 1,144), and one conditional cut: the validator's budget admission (about 100, about 170 at 1.7 times) to T94n.8, its interim the listed stand-in, ruled by the coordinator on a PLAN-CHECK. No census entry: the validator's budget and the fingerprints bind on every run, so the census's `budget` and `exec` seams are re-read, and `census-world.ts` loses only its stand-in line. T94n.3 stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.3's file. It changes `sdk`'s `src/defaults/` and `tooling/test/`, and no other `src`; if it would need to, its worker stops and returns to the coordinator. D-T94-1 takes a note. No row is opened at the insert; T94n.3 opens one REC.2 row at its close. At this insert the coordinator also notes D-T94n.2b-1, adds an amendment note to T94n.2b's contract for its worker rulings 2 to 4, flips D-T50-4 DONE (its custody facts met at T94m.1 and T94m.3), and adds T94n.2b's observation O1 (a hang after a refused `fingerprints`) to deliverable 4 by an amendment note on this ticket's contract, about 40 more at the middle. The next planned insert is T94n.4. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-07_insert-T94n.3/`.
- 2026-12-07T08:45:49Z — inserted T94n.4 (`095n_T94n.4__egress-security-forms.md`) after T94n.3 and before T95, at chain row 95n, the thirty-first of T94's run-time inserts and unit 5 of the T94n split's second plan, less its mint. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. The coordinator's ruling 2 for the T94n split (2026-12-02; `docs/planning/work/_coordinator/2026-12-02-T94n-split-ruling-2.txt`, SHA256 c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c, a gitignored work file) adopted `plan-r2.md`, whose § 3 gives this unit the broker's check on permitting credentialed routes (D-T70-3; the coordinator's ruling 1 for T94l.1, `2026-12-02-T94l.1-ruling-1.txt`, SHA256 e45636747cab67b2f5930dc48534db2370c7185e07a60b027cdba2818bed206f, point 4) and decision 1's mint. Its drafter found that decision 1's mint cannot be recorded in the landed `grant-issued@1` and `approval-continuation@4` forms, and that no authorization exists for a model request. By the coordinator's ruling 1 for T94n.4 (`2026-12-04-T94n.4-ruling-1.txt`, SHA256 1290bcfd95fd7bc333079cf1ab7277f333c662e1aab3712c74cb00743d4c66c1), the mint moves to T94n.4a, its record form the operator's (addendum 24, item 36). By the operator's answer to item 37 (`2026-11-20-operator-decisions.txt`, SHA256 a95720add67abaf9c2e7c2f9e5e85bfcab2ac9adb1fe551c38cd7d1fc88c0101, addendum 25: "(a2) Request authorization (Recommended)") and the coordinator's ruling 2 for T94n.4 (`2026-12-07-T94n.4-ruling-2.txt`, SHA256 7cf9aca3c98f5d883009eee82311b923a9c24dc04dce58b790e8b3ab304ef3f8), the model route's check verifies a request-bound authorization, with its two design points (the consult's form and the authorization's form) accepted by the coordinator's ruling 3 for T94n.4 (`2026-12-07-T94n.4-ruling-3.txt`, SHA256 564df9db1463f53f4616693eb0ce972a4861df5f300ba3899169e708e05f7fe7), and review 1's fixes, the lease gate ahead of the consult on a metered route among them, by its ruling 4 (`2026-12-07-T94n.4-ruling-4.txt`, SHA256 ef0febf6542d44bd30995d6c3b305e9d375d95b7e7312616fcc38cb31838fbfa). Review 2's two blocking fixes, the landed fixtures' deciders and the decision record's keyed body digest (REQ-RUN-208), are accepted by the coordinator's ruling 6 for T94n.4 (`2026-12-07-T94n.4-ruling-6.txt`, SHA256 a2868d32b5943089f36ddc9d48a4af2f9d51e335acadd4fbdc524aa912d7188b). Until T94n.4 lands, a credentialed route whose loaded rule permits, the model route among them, injects its binding with no `checkSecretUse` (ADR-326 decision 10; D-T94l.1-1 reading (5)). T94n.4 keeps: a permitted route whose binding is held consulting the decider after the body is read and before `credentialPlan`, with the binding and the body's `sha256` digest, under the unchanged 2 s deadline, a deny counted and nothing injected; the decider's credential mode (a `secret.use` decision for an `exec` placement's origin, or the model route's request check); `heniochos/authority/request-authorization@1` and `authority.decision.recorded` revision 2 with a `model-request` subject, registered after every other source (`contracts` 0.35.5, additive); `authority`'s request decision, `verify`, `consume` and `checkSecretUse`'s request form (`authority` 0.10.0, its pre-1.0 major approved by the operator's answer); `egress` 0.5.0 (`signature-changed`, its pre-1.0 major approved by the coordinator's ruling 3); each credentialed model request decided at the point in the recorder's hook, recorded through the run's own writer before it is sent, and checked against its own decision and flow fact, single use. About 1,001 at the band's middle on the earlier prices and about 1,702 at 1.7 times, with the worker's checkpoint after the check on the `exec` placement (about 315, or about 536 at 1.7 times, stopping past about 551), and no planned cut. No census entry: every census run's model requests are decided and recorded, and its broker stand-in gains no member. T94n.4 stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.4's file. It changes `egress`', `authority`'s, `contracts`' and `sdk`'s `src`, and `tooling/registry/kind-fields.json`; if it would need a breaking `contracts` form, its worker stops and returns. D-T70-3, D-T94l.1-1 and D-T94-1 take notes. No row is opened at the insert; T94n.4 opens one REC.2 row at its close. The next planned insert is T94n.4a. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-07_insert-T94n.4/`.
- 2026-12-07T15:17:49Z — inserted T94n.4a (`095n_T94n.4a__egress-approval-mint.md`) after T94n.4 and before T95, at chain row 95n, the thirty-second of T94's run-time inserts and the mint of unit 5 of the T94n split's second plan. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. The coordinator's ruling 2 for the T94n split (2026-12-02; `docs/planning/work/_coordinator/2026-12-02-T94n-split-ruling-2.txt`, SHA256 c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c, a gitignored work file) adopted `plan-r2.md`, whose § 3 gives its unit 5, T94n.4, decision 1's mint (`plan.md` § 6, item 4; D-T94j-2 reading (16)). The operator approved decision 1 (`2026-11-20-operator-decisions.txt`, SHA256 5d44199c215bf30650b34b3b2e0c6f8639338f9c714596ba3538859905537797, addendum 21, item 30: "Approve exact, run-scoped (Recommended)"): one grant for the approved connection, scoped to the run and ending with it, every other unmatched ask still refused, the broker matching it without its origin. T94n.4's drafter found that the landed `grant-issued@1` and the adopted `approval-continuation@4` `issued` form cannot record it, and the coordinator's ruling 1 for T94n.4 (`2026-12-04-T94n.4-ruling-1.txt`, SHA256 1290bcfd95fd7bc333079cf1ab7277f333c662e1aab3712c74cb00743d4c66c1), point 1, moved it here, its record form the operator's (addendum 24, item 36: "Additive revision (Recommended)"). Until T94n.4a lands, an egress ask from the unmatched default is refused `mint_without_ask` at stage B, and its retry is asked again (ADR-318 decision 4). T94n.4a keeps: stage B's mint for an egress-origin ask decided `default-ask` with no grant, answered `run`, whose effect requires one `net.connect` and which the broker recorded as a tunnel on the run's `exec` placement, of one permit grant of exactly the request's scope, run-scoped with no expiry and no carve; a route-mode ask, an ask from an MCP server's or any other non-`exec` placement, every other unmatched ask and a `standing` answer still refused `mint_without_ask` (the coordinator's ruling 3 for T94n.4a, `2026-12-07-T94n.4a-ruling-3.txt`, SHA256 070189f7940ac0811dbea4cd1f198a6e72ad746f063098f0556ea266478868d0, points 2 and 3: an approval of a route-mode ask never yields a tunnel past a route's HTTP rules, and an MCP placement's grants are T94n.5's under decision 3); `heniochos/authority/grant-issued@2` and `heniochos/approval-continuation/issued@2`, each with `basis: default-ask` in place of the carve, registered after every landed source (`contracts` 0.35.5, additive), the grant's record current at the continuation's folds; the v4 calls answering `unsupported-revision` for it, with no new public read, so the mediator's history shows the answer with no `issued` item and a revision-2 view is later work (the coordinator's ruling 1 for T94n.4a, `2026-12-07-T94n.4a-ruling-1.txt`, SHA256 6b17bcb4ee8a7d51afcf6204f9dd1d1d43e6c948f193115c689f95922029ea4a, point 2: `authority` moves only as `pnpm semver` sizes it, a patch expected); compile and the broker unchanged, a tunnel with no origin that never injects, so `egress` does not move. Ruling 1 for T94n.4a also refused the credentialed miss (point 3). About 956 at the band's middle on the earlier prices, each composed case priced against a landed one (ruling 3, point 5), and about 1,625 at 1.7 times, with the worker's checkpoint after the forms, the fold and the mint at the part layer (about 380, or about 646 at 1.7 times, stopping past about 696), and no planned cut. At 2 times, short of T94n.4's landed 2.1, the whole would be about 1,912, past the read budget's 1,750, and the checkpoint stops it. Review 2's fixes are applied word for word, and the checkpoint names both of AC6's resume cases (the not-reloaded case, then the asymmetry) as the candidates to T94n.7, ruled together at one PLAN-CHECK, by the coordinator's ruling 6 for T94n.4a (`2026-12-07-T94n.4a-ruling-6.txt`, SHA256 907a81e40e86e9b5d55177cf891ecd7bd9aefdd862d9282124e03997f04921b5). No census entry: no census run reaches the mint, and its broker stand-in gains no member. T94n.4a stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.4a's file. It changes `authority`'s and `contracts`' `src`, `sdk`'s tests, and `tooling/registry/kind-fields.json`; if it would need a breaking `contracts` form, its worker stops and returns. D-T94j-2, D-T94-1 and D-T94n.2b-1 take notes, and T115's contract an amendment note. No row is opened at the insert; T94n.4a opens one REC.2 row at its close. The next planned insert is T94n.4b, which follows T94n.4a and holds the request-bound part worker ruling 1 for T94n.4 (`2026-12-07-T94n.4-worker-ruling-1.txt`, SHA256 6ccc3ac40b1e127fea3b0896a7da6d2182c5f4225eaf445f7a8a30e564352731) moved from T94n.4: `request-authorization@1`, `decision-recorded@2`, `authority`'s request decision and the model route's binding. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-07_insert-T94n.4a/`.
- 2026-12-07T17:12:51Z — inserted T94n.4b (`095n_T94n.4b__model-request-authorization.md`) after T94n.4a and before T95, at chain row 95n, the thirty-third of T94's run-time inserts. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. T94n.4 (unit 5 of the T94n split's second plan, less its mint) was drafted with the model route's request-bound authorization, the operator's answer to item 37 (`docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt`, SHA256 5d44199c215bf30650b34b3b2e0c6f8639338f9c714596ba3538859905537797, a gitignored work file, addendum 25: "(a2) Request authorization (Recommended)"). At its plan check, its checkpoint measured about 1.82 times its price, and the coordinator's worker ruling 1 for T94n.4 (`2026-12-07-T94n.4-worker-ruling-1.txt`, SHA256 6ccc3ac40b1e127fea3b0896a7da6d2182c5f4225eaf445f7a8a30e564352731), point 3, moved that authorization whole to this insert. T94n.4 landed the broker's consult on a permitted credentialed route, the decider's credential mode and the `exec` placement's check, and answered the model route's consult with a listed interim stand-in that permits the model route's own binding and records and checks nothing (point 5; ADR-346 decision 5). Until T94n.4b lands, the model route's injection follows no `checkSecretUse` (D-T94l.1-1 reading (5), its model half). T94n.4b keeps: `heniochos/authority/request-authorization@1` and `authority.decision.recorded` revision 2 with a `model-request` subject, registered after T94n.4a's sources (`contracts` 0.35.6, additive); `authority`'s request decision, which never asks, with its own `verify`, `consume` and `checkSecretUse`'s request form (`authority` 0.10.0, its pre-1.0 major the operator's); the decider permitting a model-route consult only on an authorization binding the consult's own binding and digest, so that the authorization's body has two independent users under the entry rule, REQ-DX-113 (`egress` 0.6.0, by the coordinator's ruling `2026-12-07-T94n.4b-ruling-1.txt`); each credentialed model request decided in the recorder's hook after its flow fact, recorded through the run's taken-over writer before it is sent, and checked at its consult against its own decision and flow fact, single use, with `verifyRequest`'s exact facts from the consult (the coordinator's rulings 3 and 4 for T94n.4, `2026-12-07-T94n.4-ruling-3.txt`, SHA256 564df9db1463f53f4616693eb0ce972a4861df5f300ba3899169e708e05f7fe7, and `2026-12-07-T94n.4-ruling-4.txt`, SHA256 ef0febf6542d44bd30995d6c3b305e9d375d95b7e7312616fcc38cb31838fbfa); and the stand-in removed. About 845 at the band's middle on the earlier prices, about 1,301 at T94n.4a's landed 1.54 times, about 1,437 at 1.7 times and about 1,775 at T94n.4's landed 2.1 times, with the worker's checkpoint after the `contracts` and `authority` part layer (about 327, or about 556 at 1.7 times, stopping past about 677), and no planned cut; the smallest candidate on a PLAN-CHECK is the resumed case, to T94n.7. No census entry: every census run's model requests are decided and recorded, never consulted, and its world gains nothing. T94n.4b stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.4b's file. It changes `contracts`', `authority`'s, `egress`' and `sdk`'s `src`, and `tooling/registry/kind-fields.json`; if it would need a breaking `contracts` form, its worker stops and returns. D-T70-3, D-T94l.1-1, D-T94-1 and D-T94n.4-1 take notes, and T94n.4's, T104's and T94l.1's contracts amendment notes. No row is opened at the insert; T94n.4b opens one REC.2 row at its close. The next planned insert is T94n.5. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-07_insert-T94n.4b/`. Review 2's fixes are applied word for word by the coordinator's ruling 4 for T94n.4b (`2026-12-07-T94n.4b-ruling-4.txt`, SHA256 a40dcc390253c26635911d683d5ff27f88afc44b67b361c705648da537c90685), which makes AC4's guard positive: an undecided body refused first on a fresh loopback run, then the resumed run's own record, written and green before the case's one post exists.
- 2026-12-07T19:12:04Z — inserted DOC.0 (`095n_DOC.0__open-source-front-door.md`) after T94n.4b and before T95, at chain row 95n, an operator-requested insert, not one of T94's run-time inserts. On 2026-12-07 the operator asked for a ticket at the front of the build that makes the repository's docs friendlier to open-source readers (addendum 27, item 39, in `docs/planning/work/_coordinator/2026-12-07-operator-addendum-27.txt`, SHA256 3e50adb74af258d0673ce42bf0f64b2b365ce26f5e5a221f37382d4f653889d3, a gitignored work file kept apart from the operator's decisions file so that file's pinned hash holds): "Please insert a ticket into the front of the build to refurbish the Heniochos github repo docs so that this repo is more open-source friendly. … More generally, I just want you to make the docs more optimized for open-source reception". The example repositories the request names are the coordinator's reference reading only, and no committed file names them. The coordinator reads "the front of the build" as the next chain position after T94n.4b, whose worker was then building. DOC.0 lands what depends on no later ticket: a provisional root README with an honest pre-release status held by a test, the code of conduct (the Contributor Covenant 2.1 adopted by reference, its contacts under HUMAN-H9), SUPPORT, CONTRIBUTING's development setup and issue reporting, issue forms and a pull request template, a docs start page, two of DOC.3's one-line fixes, and one offline test. The same day the operator made the repository public and enabled GitHub's private vulnerability reporting (addenda 28 and 29, in `docs/planning/work/_coordinator/2026-12-07-operator-addendum-28.txt`, SHA256 3f2885bd82f1e8b92c80b4c72539d65e6dcea66bbd12f74cfed5f98e13499e37; item 41, "Enable GitHub reporting (Recommended)"). So DOC.0 also rewrites SECURITY.md's Status and Reporting sections to name that route in words, and gives the new-issue page one security link. The named contact, the staffing and the start of the response targets stay with HUMAN-H9, and the code of conduct takes effect once its reporting contact is named (item 42, "Leave it unnamed (Recommended)"). Because the operator made the source repository public on 2026-12-07 (addendum 28, item 40), project rule 7's "public repository" clause is met by the operator's own act; every other clause of rule 7 stands, with no npm publish, release notes, upstream proposal or external post before an operator-approved release gate. DOC.3 and DOC.4 keep what needs the finished product or later tooling (the tested quickstart, the status from test evidence, the diagrams, the comparison, the FAQ, the cold read, `docs:check` and the generated package headers), and replace or extend what DOC.0 lands, by the dated notes on their contracts and on DOC.1's and DOC.2's. A ticket that sets a workspace package public or at 1.0, or adds a toolchain archive for another platform, changes the README's Status block (for a platform, CONTRIBUTING's "Development" too) in the same commit, as DOC.0's status-hold case requires. As for DOC.3 and DOC.4, nothing raises how Heniochos was built, no public file links into `docs/build/`, every fact a release-gate HUMAN row owns waits on that row, and nothing is published. DOC.0's contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-07_insert-DOC.0/`. The next planned insert is T94n.4c.
- 2026-12-07T20:08:27Z — inserted T94n.4c (`095n_T94n.4c__model-route-request-check.md`) after DOC.0 and before T95, at chain row 95n, the thirty-fourth of T94's run-time inserts. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. T94n.4b, the model route's request-bound authorization in the operator's form (addendum 25, item 37: "(a2) Request authorization (Recommended)"), was split at its plan check: its checkpoint measured 933 changed lines (799 ignoring whitespace), its deliverables 1 and 2 at 918 against 327 priced, about 2.81 times, projecting about 2,040 to 2,390 against the read budget of 1,750. The coordinator's worker ruling 1 for T94n.4b (`docs/planning/work/_coordinator/2026-12-07-T94n.4b-worker-ruling-1.txt`, SHA256 96d102c884a723e4d4b489bbe6388cbdfc8df6c1b073270e93f32d48610c48e5, a gitignored work file) closed T94n.4b on the parts (ADR-349: `heniochos/authority/request-authorization@1` and `authority.decision.recorded` revision 2 with a `model-request` subject, `contracts` 0.35.6; the request decision, which never asks, with its own `verify`, `consume` and `checkSecretUse`'s request form, `authority` 0.10.0; `RunDecisions`' pass-through) and, point 1, moved the rest whole to this insert, after DOC.0, the operator's open-source docs insert (addendum 27). Until T94n.4c lands, the request decision has no caller on the composed run, and the model route's consult is answered by T94n.4's listed interim stand-in, which permits the model route's own binding and records and checks nothing (ADR-346 decision 5; D-T94n.4b-1). T94n.4c keeps: the decider permitting a model-route consult only on an authorization binding the consult's own binding and digest, so that `RequestAuthorization` has the second user its admission row names under the entry rule, REQ-DX-113 (`egress` 0.6.0, by the coordinator's ruling 1 for T94n.4b, `2026-12-07-T94n.4b-ruling-1.txt`, SHA256 a691a3a5ac84874936738c83ee18aa7c7966d4257617c5f9602b7dfb996634fd); each credentialed model request decided in the recorder's hook after its flow fact and recorded through the run's taken-over writer before it is sent; `RunBroker.modelRoute()` in place of `modelBinding()`; the table, where deciding an attempt retires every unused earlier attempt of the call whatever its digest, and the request check at the consult, over that request's own flow fact and authorization, single use, with `verifyRequest`'s exact facts from the consult (the coordinator's rulings 3 and 4 for T94n.4, `2026-12-07-T94n.4-ruling-3.txt`, SHA256 564df9db1463f53f4616693eb0ce972a4861df5f300ba3899169e708e05f7fe7, and `2026-12-07-T94n.4-ruling-4.txt`, SHA256 ef0febf6542d44bd30995d6c3b305e9d375d95b7e7312616fcc38cb31838fbfa); the stand-in removed; and three landed assertions narrowed to effect decisions, their expected values unchanged. `contracts` 0.35.6 and `authority` 0.10.0 do not move; if the wiring would need a `contracts` change, its worker stops and returns. About 572 on the earlier prices, about 1,201 at T94n.4's landed 2.1 times and about 1,602 at T94n.4b's measured 2.8 times, with the worker's checkpoint after the binding and its unit layer (about 367, or about 1,028 at 2.8 times, stopping past about 1,123), and no planned cut; the smallest candidate on a PLAN-CHECK is AC4's resumed case, to T94n.7. No census entry: every census run's model requests are decided and recorded, never consulted, and its world gains nothing. T94n.4c stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.4c's file. It changes `egress`' and `sdk`'s `src`. D-T94n.4b-1, D-T70-3, D-T94l.1-1, D-T94-1 and D-T94n.4-1 take notes, and T94n.4b's, T104's and T94l.1's contracts amendment notes. No row is opened at the insert; T94n.4c opens one REC.2 row at its close. The next planned insert is T94n.5. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-07_insert-T94n.4c/`. Review 2's fixes are applied word for word by the coordinator's ruling 3 for T94n.4c (`2026-12-07-T94n.4c-ruling-3.txt`, SHA256 3d4f6fa8367f525c02272f35f9b3815c326a7cf5d772e81b96eab23162a8de88): a permit is kept only after its record's append commits, and the case without `use` reports the consult's own binding.
- 2026-12-07T21:41:23Z — inserted T94n.5 (`095n_T94n.5__read-only-skill-mount.md`) after T94n.4c and before T95, at chain row 95n, the thirty-fifth of T94's run-time inserts and the first part of unit 6 of the T94n split's second plan. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. T94k.2 cut a skill script's execution, with the `instructions` export that builds its requirement, to a later insert with an `authority` change, since no form inside `sdk` shows the admitted tree read-only to a script's command (the coordinator's rulings 1 and 2 for T94k.2; `docs/planning/work/_coordinator/2026-12-02-T94k.2-ruling-1.txt`, SHA256 d5ff7bdb07c7ee73c144e791adcf5b3f47b117a3bd8b1b40bf1177181e8bb519, point 3; `2026-12-02-T94k.2-ruling-2.txt`, SHA256 97b19fd1d199c68b401f7747320140f407c616bf43d8bf6b526e88036c013802, point 2, gitignored work files). The coordinator's ruling 2 for the T94n split (2026-12-02; `2026-12-02-T94n-split-ruling-2.txt`, SHA256 c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c) adopted `plan-r2.md`, whose § 3 gives unit 6 that script insert with the credentialed MCP egress the operator approved in its narrow form (decision 3; `2026-11-20-operator-decisions.txt`, SHA256 5d44199c215bf30650b34b3b2e0c6f8639338f9c714596ba3538859905537797, addendum 21, item 31); the operator approved the read-only mount (addendum 26, item 38, "Approve read-only mount (Recommended)"). Priced at the landed 2.8 times, the unit was about 2,830 against the read budget of 1,750, so the coordinator's ruling 4 for T94n.5 (`2026-12-07-T94n.5-ruling-4.txt`, SHA256 707dbb37f00f9e2a5e2a89a29d061fc05a1e89c4e94c5a362cf1f0d7df19da63, point 5) split it three ways: this insert, the script's execution on the mount (T94n.5a, after it), and the credentialed MCP egress whole (T94n.5b, after T94n.5a and before T94n.6), each firm. Its rulings 2 and 3 for T94n.5 (`2026-12-07-T94n.5-ruling-2.txt`, SHA256 3345376645687a95d447f136da7e17bfbf5614dfafa3bbaec4ea348c89f82538; `2026-12-07-T94n.5-ruling-3.txt`, SHA256 97365d5ec631edbe64eb6b5af6a3444b3c6ba83d1d2d0acecbe8d411cbfcb448) accepted the mount's design, made its materialisation host-grant-only and never asked, and put the parent's write deny on every run. Until T94n.5 lands, no form shows a skill's admitted tree read-only to a command. T94n.5 keeps: `PlacementInput.readOnly`, compiled into `read.allow` and, with its parent, `write.deny`, never `write.allow`, with admission's checks (`authority` 0.11.0, a pre-1.0 major approved by the coordinator); the run's mount root under the composition's temp on every composed run's `exec` placement, at its start and its resume, and on every eval verifier's; the admitted tree of a skill holding a script materialised there through T48's `workspace.materialize` as its own decided effect at the first activation, permitted only by a host grant and never asked; the mount table T94n.5a's executor reads; the recovery check that gives a mount's in-doubt effect no step; the mount emptied after the terminal; and the `instructions` requirement export (0.3.1, `export-added`). Nothing runs from the mount until T94n.5a lands, and it fails closed. About 444 on the earlier prices, about 932 at T94n.4's landed 2.1 times and about 1,243 at T94n.4b's measured 2.8 times, with the worker's checkpoint before the mount's cases (about 286, or about 801 at 2.8 times, stopping past about 1,127), and no planned cut. No census entry: no shipped cell holds a skill, and no census check reads a placement's profile. T94n.5 stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.5's file. It changes `authority`'s, `instructions`' and `sdk`'s `src`; if it would need a `contracts` change, its worker stops and returns. D-T94-1 takes a note, and T94k.2's contract an amendment note. No row is opened at the insert; T94n.5 opens one REC.2 row at its close. The next planned insert is T94n.5a. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-07_insert-T94n.5/`. Review 2's fixes are applied word for word by the coordinator's ruling 5 for T94n.5 (`2026-12-07-T94n.5-ruling-5.txt`, SHA256 e129b29b6a5abff0a0cb057efbdc1791544c258c1aa5ee29b761dcccba511de2): the mount root on every composed run's `exec` placement at its start and its resume and on every eval verifier's, and `write.allow` dropping every rule at or inside the mounts' parent.
- 2026-12-07T23:59:10Z — inserted T94n.5a (`095n_T94n.5a__skill-script-execution.md`) after T94n.5 and before T95, at chain row 95n, the thirty-sixth of T94's run-time inserts and the second part of unit 6 of the T94n split's second plan. T94k.2 cut a skill script's execution to a later insert, since no form inside `sdk` showed the admitted tree read-only to a script's command (the coordinator's rulings 1 and 2 for T94k.2; `docs/planning/work/_coordinator/2026-12-02-T94k.2-ruling-1.txt`, SHA256 d5ff7bdb07c7ee73c144e791adcf5b3f47b117a3bd8b1b40bf1177181e8bb519, point 3; `2026-12-02-T94k.2-ruling-2.txt`, SHA256 97b19fd1d199c68b401f7747320140f407c616bf43d8bf6b526e88036c013802, point 2, gitignored work files). The coordinator's ruling 2 for the T94n split (2026-12-02; `2026-12-02-T94n-split-ruling-2.txt`, SHA256 c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c) gave it to unit 6 of `plan-r2.md`, and its ruling 4 for T94n.5 (`2026-12-07-T94n.5-ruling-4.txt`, SHA256 707dbb37f00f9e2a5e2a89a29d061fc05a1e89c4e94c5a362cf1f0d7df19da63, point 5) split unit 6 three ways: T94n.5 (the read-only root, the mount and the `instructions` export), this insert (the script's execution on the mount), and T94n.5b (the credentialed MCP egress whole, after this insert and before T94n.6), each firm. The operator approved the read-only mount: commands may read, never write, the admitted files of skills that hold scripts, at a per-run mount checked by hash on every call (`2026-11-20-operator-decisions.txt`, SHA256 5d44199c215bf30650b34b3b2e0c6f8639338f9c714596ba3538859905537797, addendum 26, item 38, "Approve read-only mount (Recommended)"). The coordinator's ruling 2 for T94n.5 (`2026-12-07-T94n.5-ruling-2.txt`, SHA256 3345376645687a95d447f136da7e17bfbf5614dfafa3bbaec4ea348c89f82538, point 4) accepted script execution as T94k.2's review notes § 13 give it, with five departures; its ruling 3 for T94n.5 (`2026-12-07-T94n.5-ruling-3.txt`, SHA256 97365d5ec631edbe64eb6b5af6a3444b3c6ba83d1d2d0acecbe8d411cbfcb448) has a denied call answered `denied` before it executes and the mount's materialisation permitted only by a host grant; and its ruling 5 for T94n.5 (`2026-12-07-T94n.5-ruling-5.txt`, SHA256 e129b29b6a5abff0a0cb057efbdc1791544c258c1aa5ee29b761dcccba511de2, point 9) left a resumed run's mount to this insert, in the form that fails closed. T94n.5a puts `skill.script` on the run's skill tool source at the first activation, its definition over T94n.5's requirement export and mount table; runs each call once as its decided `skill.script` effect under its own `ScriptRun` (the call's dispatch permit, decision context and observed handle, the run's guard's `tool` directive as its budget, the plane's proposal, the skill's mount and the holder generation); mints no credential for a script; digests the tree at the mount at every call, refusing a changed mount with no command; and refuses before any effect a call whose skill has no materialised mount, or was activated before the run's resume, though T94n.5's mount hook serves that skill's mount from the earlier materialisation. At its close skill scripts ship and D-T81-5's script clause closes. No package version moves: `sdk` is sized from T94n.5's close, expected unmoved, and `instructions` 0.3.1 and `authority` 0.11.0 are used, not moved. The plane gives the decider a script call's command, so the floor and the forbids read it as they read `shell`'s. About 539 on the earlier prices, about 1,132 at T94n.4's landed 2.1 times and about 1,509 at T94n.4b's measured 2.8 times, with the worker's checkpoint after the `src` and the landed surface assertion (about 232, or about 650 at 2.8 times, stopping past about 753); the smallest move a later unit can take is the resumed run's composed case. No census entry: no shipped cell holds a skill, so no census run makes a script call. T94n.5a stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.5a's file. It changes `sdk`'s `src` only; if it would need a `contracts` change, its worker stops and returns. D-T94-1 and D-T81-5 take notes, and T117's contract an amendment note. No row is opened at the insert; T94n.5a flips D-T81-5 under the date rule and opens one REC.2 row at its close. The next planned insert is T94n.5b. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-07_insert-T94n.5a/`. Review 2's fixes are applied word for word by the coordinator's ruling 5 for T94n.5a (`2026-12-07-T94n.5a-ruling-5.txt`, SHA256 91d41205e2ec8c85e8fcb4d267db52df9196e872879e0e720966759988627f7d): AC4's resumed case over an engine-started run, drained and resumed by a fresh engine whose build carries its sessions, and a nested call's missing command fact as REC.2's reading 7.
- 2026-12-08T02:00:47Z — inserted T94n.5b (`095n_T94n.5b__credentialed-mcp-egress.md`) after T94n.5a and before T95, at chain row 95n, the thirty-seventh of T94's run-time inserts and the third part of unit 6 of the T94n split's second plan. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. T94k.1 left an `mcp-stdio` placement with no egress, so no grant binds over it, and T117's note of 2026-12-02 put the operator's question on a host-policy grant over a third-party server's placement. The coordinator's ruling 2 for the T94n split (2026-12-02; `docs/planning/work/_coordinator/2026-12-02-T94n-split-ruling-2.txt`, SHA256 c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c, a gitignored work file) adopted `plan-r2.md`, whose § 3 gives unit 6 the credentialed MCP egress the operator approved in its narrow form (decision 3; `2026-11-20-operator-decisions.txt`, SHA256 5d44199c215bf30650b34b3b2e0c6f8639338f9c714596ba3538859905537797, addendum 21, item 31, "Approve the narrow form (Recommended)"), with a skill script's execution. Priced at the landed 2.8 times, the unit was about 2,830 against the read budget of 1,750, so the coordinator's ruling 4 for T94n.5 (`2026-12-07-T94n.5-ruling-4.txt`, SHA256 707dbb37f00f9e2a5e2a89a29d061fc05a1e89c4e94c5a362cf1f0d7df19da63, point 5) split it three ways: the read-only mount (T94n.5), the script's execution (T94n.5a) and this insert, the credentialed MCP egress whole, with ADR-331 decision 4's push for a networked server's placement, which the unit's first draft and its first review missed. Its ruling 2 for T94n.5 (`2026-12-07-T94n.5-ruling-2.txt`, SHA256 3345376645687a95d447f136da7e17bfbf5614dfafa3bbaec4ea348c89f82538, points 5 and 6) settled the form and approved `sdk` 0.16.0. Until T94n.5b lands, no MCP server can use a secret. T94n.5b keeps: an `mcp-stdio` placement compiling its bound presets' credentialed routes and no grant's destination, its literals the `net.fetch` grants' IP literals (`authority` 0.11.1, an internal change); `ComposedRunRequest.mcp.presets`, keyed by server (`sdk` 0.16.0, approved by the coordinator); each `secret.use` grant bound over one placement, the model's, else the `exec` placement's, else the first configured server's that declares it; the server's bound policy loaded under its start's effect as origin, so T94n.4's credential mode decides, records and checks each credentialed request before the broker injects; and the server's placement pushed in the turn at its open and at each later opening. About 453 on the earlier prices, about 951 at T94n.4's landed 2.1 times and about 1,268 at T94n.4b's measured 2.8 times, with the worker's checkpoint after the compile and `sdk`'s `src` (about 159, or about 445 at 2.8 times, stopping past about 614), and no planned cut. No census entry: no shipped cell configures an MCP server. T94n.5b stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.5b's file. It changes `authority`'s and `sdk`'s `src`; if it would need a `contracts`, `egress` or `tools-mcp` change, its worker stops and returns. D-T94-1, D-T82-4 and D-T94n.4a-1 take notes, and the contracts of T117, T94k.1, T94n.4a, T94m.2, T94l.1, T94n.4c, T94n.1a and T94n.1 amendment notes. No row is opened at the insert; T94n.5b opens one REC.2 row at its close. The next planned insert is T94n.6. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-08_insert-T94n.5b/`. Review 2's advisories are applied word for word by the coordinator's ruling 4 for T94n.5b (`2026-12-07-T94n.5b-ruling-4.txt`, SHA256 c8146cb6d7c24a1ff5c2df5bcd522e1d4cd76853d7493322b6d0460eb11e1343): a server keeps a route only when its binding is one of its own, the leak check names the value scan, and the open's push follows its load.
- 2026-12-08T03:16:03Z — inserted T94n.6 (`095n_T94n.6__recorded-request-and-readers.md`) after T94n.5b and before T95, at chain row 95n, the thirty-eighth of T94's run-time inserts and the first part of unit 7 of the T94n split's second plan. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. T94g.1's plan check cut `model.call.requested` revision 2, with its chunk and assembly storage, chunk reuse, the summariser's rebuild and `checkPrefixStability` (cut 2), and the summarising case's usage half (cut 3), to T94n (the coordinator's worker ruling 1 for T94g.1; `docs/planning/work/_coordinator/2026-12-01-T94g.1-worker-ruling-1.txt`, SHA256 a0d3d091c124d5f913a5421619067ee696340038ad8e5c33f844a962b3cacf1c, a gitignored work file). T94k.1's cut 1 sent `inspect`'s views, the strict warning and the byte scan there too. The coordinator's ruling 2 for the T94n split (2026-12-02; `2026-12-02-T94n-split-ruling-2.txt`, SHA256 c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c) adopted `plan-r2.md`, whose § 3 gives unit 7 both halves, about 800 at the earlier prices. Priced at T94n.4b's measured 2.8 times, the unit was about 2,568 against the read budget of 1,750, so the coordinator's ruling 3 for T94n.6 (`2026-12-07-T94n.6-ruling-3.txt`, SHA256 9918503e968eb6a741f9c49267b20063bf58f5a6fdb1c0a91cc38a4be4be9153) split it at the seam between writing revision 2 and reading it: this insert, and the run's readers (T94n.6a, directly after it). Its ruling 1 for T94n.6 (`2026-12-07-T94n.6-ruling-1.txt`, SHA256 39eaa688db3197a6f0653fbfb31f9d73089b02c9119a33119c17319ce8260660) renamed `model-aisdk`'s kind in place of widening revision 2's pattern and approved `model` 0.8.0, and its ruling 2 (`2026-12-07-T94n.6-ruling-2.txt`, SHA256 f2531a9ad4592e43f3453f9d518129a88e02854db488ae5a6a79feda33ab5f72) disposed of review 1. Until T94n.6 lands, every composed request is revision 1, whose record fails its schema at `adapter.kind`; no request reads back through `readRequest`, and no chunk is reused on a resume. T94n.6 keeps: `model-aisdk`'s kind renamed to `@heniochos/model-aisdk#createAiSdkBackend`, REQ-DX-132's `<package>#<export>` grammar, so revision 2's body, pattern and type are unchanged and `contracts` does not move; `model`'s revision-2 builder (0.8.0, a pre-1.0 major because `WIRE_VERSION` follows the version, approved by the coordinator); the recorder writing revision 2 on every composed call, its `request` the chunk manifest and its `assembly` the stored assembly from the plane's holdings for that call and attempt, with the client's stored body kept, so the flow fact and T94n.4c's model-request decision bind the same keyed body digest; chunk reuse by reference after a resume through the store's own reader; the summariser's rebuild with its `allowedTools`; `checkPrefixStability` over the run and over T94k.2's list-change epochs; the rebind's join of each call to its context fact by record order; and T94n.4c's test readers re-pointed to the call's flow fact, with its resumed guard kept non-vacuous. `model-aisdk` moves to 0.2.0 with `AISDK_BACKEND_VERSION`, since the rename moves its `implDigest`, by the coordinator's ruling 4 for T94n.6 (`2026-12-07-T94n.6-ruling-4.txt`, SHA256 2453f9df177791c06c1e6d8895e283c169ec19b44949066980b4217c36815d60), point 5, at the smallest bump the semver gate passes, the constant's value being printed in its API report; `sdk` moves as the gate sizes it, expected unmoved, with its ranges on `model` and `model-aisdk` moved. About 542 on the earlier prices and about 1,518 at 2.8 times, with the worker's checkpoint after revision 2 end to end (about 254, or about 711 at 2.8 times, stopping past about 820), and no planned cut. No census entry: its oracles read `model.call.requested` by kind. T94n.6 stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.6's file. If it would need a `contracts` change, its worker stops and returns. D-T44-8, D-T66-5, D-T94g.1-1 and D-T94-1 take notes, and T95's, T100's and T94n.4b's contracts take amendment notes. No row is opened at the insert; T94n.6 opens one REC.2 row at its close. The next planned insert is T94n.6a. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-08_insert-T94n.6/`. The coordinator's ruling 5 for T94n.6 (`2026-12-07-T94n.6-ruling-5.txt`, SHA256 640e2c3f99f3871fb72b0abb63b99282341d55e70d45108925469d7882498ab9) applies review 2's replacements word for word and corrects ruling 4, point 5: `model-aisdk` takes 0.2.0, not 0.1.1, since its printed version constant makes any move `signature-changed`, with `sdk`'s range on it moving to `^0.2.0`.
- 2026-12-08T06:11:23Z — inserted FIX.0 (`095n_FIX.0__secret-sweep-history-read.md`) after T94n.6 and before T95, at chain row 95n, a tooling insert the coordinator routed under the operator's delegation of 2026-12-08, not one of T94's run-time inserts. T94n.6's landing stopped at its push step: the build's own secret sweep exited 2 with no finding. T4's `historyBlobs` (`tooling/lib/git.mjs`) reads every object reachable from any ref in one `cat-file --batch` call under `call`'s 1 GiB buffer. At T94n.6's close (be20d9a3) those objects, 12,661 blobs (1,058,930,031 bytes), 7,492 trees and 1,031 commits, printed 1,073,823,118 bytes with their headers, past the buffer. LV-11's `scope-107.secret-scan` runs the same scan over the repository, so every later LV-11 run would record it `error`. The coordinator's push step ran a copy of the tip's `tooling/` with a chunked read and nothing else changed, clean over 12,661 history blobs; that interim is the coordinator's alone and retires at FIX.0's landing (the drafter START, `docs/planning/work/_coordinator/2026-12-08-FIX.0-drafter-start.txt`, SHA256 ec0151f620cb05b7f922829f5f1cc06bf693b5af2c7b6dbbe28cda0120607cfe, a gitignored work file). FIX.0 lists the reachable blobs with their sizes by one `cat-file --batch-check`. It reads them with one `cat-file --batch` per batch of at most 64 MiB of output (a sixteenth of the buffer; a larger blob alone; 17 batches at be20d9a3), and scans batch by batch, so the scan holds about one batch, not the history. The findings, the `blobs` count, the commit messages and refs, the `--staged` mode, and the CLI's lines and exit codes are as landed. The bound reaches the cases through an argument that can only lower it, and through one `scanSecrets` option beside its landed `history` and `contracts` seams. The host's git is 2.39.3, which ignores `GIT_NO_LAZY_FETCH` (git 2.44), so T4's reads would fetch a missing object from a partial clone's promisor remote: FIX.0's `call` in `tooling/lib/git.mjs` refuses a repository with a promisor remote before every git read it makes, so no read of the sweeps fetches on any git version (the coordinator's ruling 1 for FIX.0, `docs/planning/work/_coordinator/2026-12-08-FIX.0-ruling-1.txt`, SHA256 0d737119174bab86ac76f4f32f88b635e384539dc3359ebeda3d83394ee2ffb1, point 4). The other git reads in `tooling/lib/git.mjs` and the sweeps are each under 1.5 MB at be20d9a3, and stay as landed. About 213 at the earlier prices, about 447 at 2.1 times and about 596 at 2.8 times, with the worker's checkpoint after the read and the scan with their cases (about 132, or about 370 at 2.8 times, stopping past about 1,085), and no planned cut. No ADR: ADR-031 owns the scan and its text stays true as written; the decision is recorded in the contract, the run ledger and the PR body, as T34a's was. No package, `sdk`, `TESTS` or census change. FIX.0 stamps REQ-SCOPE-107 as a part, kept at T4 in the index, so its one reqindex warning falls on FIX.0's file. D-T4-1 takes the coordinator's note at the insert and FIX.0's at the close; no row is opened. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-08_insert-FIX.0/`. The next planned insert is T94n.6a.
- 2026-12-08T07:22:15Z — inserted T94n.6a (`095n_T94n.6a__run-views-usage-and-byte-scan.md`) after FIX.0 and before T95, at chain row 95n, the thirty-ninth of T94's run-time inserts and the second part of unit 7 of the T94n split's second plan. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. T94g.1's plan check cut the summarising case's usage half to T94n (cut 3; the coordinator's worker ruling 1 for T94g.1, `docs/planning/work/_coordinator/2026-12-01-T94g.1-worker-ruling-1.txt`, SHA256 a0d3d091c124d5f913a5421619067ee696340038ad8e5c33f844a962b3cacf1c, a gitignored work file), and T94k.1's cut 1 sent `inspect`'s views, the strict warning and the byte scan there too. The coordinator's ruling 2 for the T94n split (2026-12-02; `2026-12-02-T94n-split-ruling-2.txt`, SHA256 c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c) adopted `plan-r2.md`, whose § 3 gives unit 7 both revision 2 and its readers. Priced at 2.8 times, the unit was about 2,568 against the read budget of 1,750, so the coordinator's ruling 3 for T94n.6 (`2026-12-07-T94n.6-ruling-3.txt`, SHA256 9918503e968eb6a741f9c49267b20063bf58f5a6fdb1c0a91cc38a4be4be9153) split it at the seam between writing `model.call.requested` revision 2 (T94n.6, landed) and reading the run for the user: this insert. Its ruling 2 for T94n.6 (`2026-12-07-T94n.6-ruling-2.txt`, SHA256 f2531a9ad4592e43f3453f9d518129a88e02854db488ae5a6a79feda33ab5f72) ruled the strict value through `checkNeeds` and never `checkRequest`, D-T54-4's met-in-part note, the summariser's narrowing and the scan's controls; its ruling 4 (`2026-12-07-T94n.6-ruling-4.txt`, SHA256 2453f9df177791c06c1e6d8895e283c169ec19b44949066980b4217c36815d60) moved the recorder's strict value here, its only reader being the warning's check; and its ruling 5 (`2026-12-07-T94n.6-ruling-5.txt`, SHA256 640e2c3f99f3871fb72b0abb63b99282341d55e70d45108925469d7882498ab9) made T94n.6 final, whose notes § 12 is this insert's scope. Until T94n.6a lands, no view of a composed run shows its P-transcript or handle table, every call's `strict` is hard-coded `{ requested: false, applied: false }`, no composed case shows the summariser's repair nudge or `usageLines`' compaction line, and no composed store is scanned whole. T94n.6a holds: the usage half, both summariser calls under purpose `compaction`, each charged one model call and no step, with `usageLines`' `compaction` line apart from `main`; the recorder's strict value, `requested` from the request's strict JSON tools and `applied` from `checkNeeds` over the bound capability record, then `false` on `model-aisdk`'s `strict_not_applied`; one `sdk` assembly function over `effects`' `inspect`, with `context`'s `TRANSCRIPT` and `HANDLE_TABLE` and each call's `checkStrictEcho` narrowed to the request's `allowedTools`, reading only the run's own stream and printing no secret; and the byte scan of a composed store's files, records and blobs, with canaries in every encoding, the principal and a tool description as positive controls, and its call appended to T94n.4a's approve-and-retry case, T94n.5a's script case and T94n.5b's credentialed MCP case. `sdk` moves 0.16.0 → 0.16.1 (`export-added`), with `policy.json`'s `asyncExports` and the re-export test's assembly list naming the export; no other package moves. About 419 on the earlier prices and about 1,173 at 2.8 times, with the worker's checkpoint after the read side end to end (about 193, or about 540 at 2.8 times, stopping past about 806), and no planned cut. No census entry: its world binds no strict schemas, so no census record moves. T94n.6a stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.6a's file. D-T52-7, D-T53-3, D-T54-4, D-T75-3, D-T94g.1-1, D-T94k.2-1 and D-T94-1 take notes, and T95's and T100's contracts take amendment notes. No row is opened at the insert; T94n.6a opens one REC.2 row at its close. The next planned insert is T94n.7. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-08_insert-T94n.6a/`. The coordinator's ruling 4 for T94n.6a (`2026-12-07-T94n.6a-ruling-4.txt`, SHA256 0c51d3db72973005f0237d318b6fbc9c33847b3a3b88363f3a487e5be6704808) applies review 2's replacements word for word, with its three fixes to the byte scan's evidence.
- 2026-12-08T09:10:52Z — inserted T94n.7 (`095n_T94n.7__durable-run-receipt.md`) after T94n.6a and before T95, at chain row 95n, the fortieth of T94's run-time inserts and the first part of unit 8 of the T94n split's second plan. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. T94h's plan check cut the run submission's durable receipt (D-T77-4) to T94n, leaving the engine an in-memory journal (ADR-312; D-T94h-1, cut 1), and T94e's cut 2 sent the preview's durable home, `effects.effect.intended` revision 2 (D-T68-5's clause), there too (ADR-304 decision 11). The coordinator's ruling 2 for the T94n split (2026-12-02; `docs/planning/work/_coordinator/2026-12-02-T94n-split-ruling-2.txt`, SHA256 c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c, a gitignored work file) adopted `plan-r2.md`, whose § 3 gives unit 8 both, after every unit that writes records; worker ruling 1 for T94n.4a (`2026-12-07-T94n.4a-worker-ruling-1.txt`, SHA256 4dbb69e17ab323cc31298f307b3218a8b7d0865e08d3de7738d0b50eddb71a90, point 4) added T94n.4a's not-reloaded case, and D-T94n.2a-1 the tool call's id on the intent. Priced at the landed 2.8 times, the unit was about 2,668 against the read budget of 1,750, so the coordinator's ruling 2 for T94n.7 (`2026-12-07-T94n.7-ruling-2.txt`, SHA256 4aaf80b4da16fe847080ae7da95ce6c28e2dce52f30698bfed1b6539f5230d7c, point 3) split it at the seam between its two revisions: this insert, the durable receipt, and T94n.7a, after it, the intent's revision 2 with the answered ids and the not-reloaded case. Its ruling 1 for T94n.7 (`2026-12-07-T94n.7-ruling-1.txt`, SHA256 e6ccf0cf5b6105e52ee5f240913d0bc3080853f7058f4ac011ebad5e70eef96d) approved `ledger`'s pre-1.0 major and accepted the receipt's form for review. Its ruling 4 for T94n.7 (`2026-12-07-T94n.7-ruling-4.txt`, SHA256 e86bb72fd3fd7ea9d41036f398e662e3bc4e78139264a1f9b2ab89c91892bad4) applied review 1's security fix (`createRun` refuses a malformed or other-scope submission, and the journal's `load` skips, and never throws on, a header it cannot own), flipped D-T77-4 at T94n.7's close, and kept ADR-312, amended for `runs/start` and not superseded. Until T94n.7 lands, a `runs/start` retry after an engine restart starts a second run. T94n.7 keeps: `heniochos/ledger/run-created@2`, revision 1's members plus the submission's operation and the engine's request commitment, written only for a run the engine's `runs/start` launched, a new source registered after T94n.4b's `requestDecisionSources`, `kind-fields.json` at `[1, 2]` (`contracts` 0.35.7, additive); `ledger`'s `CreateRunOptions` member (0.18.0, approved, with `sdk`'s peer range following) and a `ReceiptJournal` export over the store whose `load` rebuilds each `runs/start` receipt from its run's header and whose `record` checks it, appending nothing, the other methods' receipts kept in memory for REC.2; and the commitment carried to `launch` through `EngineCall.request`, with no `kernel` change. A resume's `operationId` and an unpark's `reason` (D-T77-4's note of 2026-11-25) stay REC.2's. About 523 on the earlier prices, about 1,098 at T94n.4's landed 2.1 times and about 1,464 at 2.8 times, with the worker's checkpoint after the form and the part (about 359, or about 1,005 at 2.8 times, stopping past about 1,201), and no planned cut. No census entry: a census run's header stays at revision 1. T94n.7 stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.7's file. It changes `contracts`', `ledger`'s and `sdk`'s `src` and `tooling/registry/kind-fields.json`; if it would need a breaking `contracts` form or a `kernel` change, its worker stops and returns. D-T77-4, D-T94h-1 and D-T94-1 take notes, D-T94n.2a-1 and D-T94n.4a-1 pointers to T94n.7a, and T95's contract an amendment note. No row is opened at the insert; at its close T94n.7 flips D-T77-4 and D-T94h-1 and opens one REC.2 row. The next planned insert is T94n.7a. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-08_insert-T94n.7/`. The coordinator's ruling 6 for T94n.7 (`2026-12-08-T94n.7-ruling-6.txt`, SHA256 b0ac88c944e7e66a46c66c3937371629011d62b3d53b80ce404eedc0b32aa286) applies review 2's replacements word for word: `record` refuses what `load` would skip, a bad `submission` is refused in `causes`' form with no new reason, and `LiveRunLaunch` gains no member.
- 2026-12-08T11:29:27Z — inserted T94n.7a (`095n_T94n.7a__intent-revision-and-answered-ids.md`) after T94n.7 and before T95, at chain row 95n, the forty-first of T94's run-time inserts and the second part of unit 8 of the T94n split's second plan. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. T94e's cut 2 sent a permitted call's preview's durable home, `effects.effect.intended` revision 2 (D-T68-5's clause), to T94n (the coordinator's worker ruling 1 for T94e; `docs/planning/work/_coordinator/2026-11-30-T94e-worker-ruling-1.txt`, SHA256 95935dd433a5ca0d6370cdff52a44a7ade5f8f8099ca2f311ac43f2e921f4ce6, a gitignored work file; ADR-304 decision 11). The coordinator's ruling 2 for the T94n split (2026-12-02; `2026-12-02-T94n-split-ruling-2.txt`, SHA256 c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c) adopted `plan-r2.md`, whose § 3 gives it to unit 8 with the durable receipt, after every unit that writes records; D-T94n.2a-1 added the tool call's id on the intent, and worker ruling 1 for T94n.4a (`2026-12-07-T94n.4a-worker-ruling-1.txt`, SHA256 4dbb69e17ab323cc31298f307b3218a8b7d0865e08d3de7738d0b50eddb71a90, point 4) T94n.4a's not-reloaded case. Priced at 2.8 times, unit 8 was about 2,668 against the read budget of 1,750, so the coordinator's ruling 2 for T94n.7 (`2026-12-07-T94n.7-ruling-2.txt`, SHA256 4aaf80b4da16fe847080ae7da95ce6c28e2dce52f30698bfed1b6539f5230d7c, point 3) split it at the seam between its two revisions, and its ruling 3 for T94n.7 (`2026-12-07-T94n.7-ruling-3.txt`, SHA256 dedb46e3defe7de005df2d0d22e8269bfcf425073e071adc4824a31452e40aa5) accepted the split: T94n.7, the durable receipt (ADR-357), then this insert. The coordinator's ruling 2 for T94n.7a (`2026-12-07-T94n.7a-ruling-2.txt`, SHA256 79fc26e1f7a09a7b72ded856ac4eec5cc84092523b7cdfd9675d0e0f688f1ca2), on review 1, ruled the id's form `surface: { toolCallId }` (REQ-RUN-200; ADR-104), took in a landed defect of the nested seam, a nested call whose id repeats a decided call's continuing that call's effect, and the nested rejection's `parent` mark; its ruling 3 for T94n.7a (`2026-12-08-T94n.7a-ruling-3.txt`, SHA256 8b8526afafb11326140e501094ca58d544b451eae25f87e1edd1ef839ccc55fc) had the contract re-anchored at T94n.7's close. Until T94n.7a lands, a permitted model call's stored preview is read only before commit, a run stopped inside a tool batch leaves its unreached calls unanswered on the composed build, and a nested call can reuse another call's ticket. T94n.7a takes: `heniochos/effect-intended@2`, revision 1's members plus an optional `preview` content reference and an optional `surface: { toolCallId }`, a new source registered directly after T94n.7's, `kind-fields.json` at `[1, 2]` with the `preview` slot (`contracts` 0.35.8, additive); `effects`' `beginWithPreview`, `previewIntendedDraft` and `EFFECT_INTENT_REVISION`, the revision-2 begin found by the gate `effects` built and a foreign gate refused `gate_unknown` (0.6.1, additive); `sdk`'s decide path at revision 2, every other intent at revision 1; `proposedCalls` reading the answered ids from revision 2's `surface` and a model rejection's stored call, passing a tool-initiated call's intent and rejection by and answering nothing where an id cannot be read, with no `kernel` change, so the landed interim case is turned; `nested` refusing a call whose id the run already prepared, or a concurrent nested call claimed (`duplicate_call`), recording nothing; and T94n.4a's not-reloaded case, with its reload mutant in `authority`'s suite and no `authority` `src` change. About 616 on the earlier prices, about 1,294 at 2.1 times and about 1,725 at 2.8 times, past the preferred 1,500 and under 1,750: on a PLAN-CHECK the coordinator's named candidate is the not-reloaded case (about 378 at 2.8 times), which only the coordinator takes, naming its owner then, the nested seam's fix staying here. The worker's checkpoint is after the form, the export, the decide path's site and the nested seam's fix (about 244, or about 683 at 2.8 times, stopping past about 693). No census entry: a census run's intents move to revision 2, and its oracles read kinds. T94n.7a stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.7a's file. It changes `contracts`', `effects`' and `sdk`'s `src`, `tooling/registry/kind-fields.json` and `authority`'s tests; if it would need a breaking `contracts` form, or a `kernel` or `authority` `src` change, its worker stops and returns. D-T68-5, D-T94n.2a-1 and D-T94-1 take notes, and T95's contract an amendment note; D-T94n.4a-1 takes its note at T94n.7a's close only. No row is opened at the insert; T94n.7a opens one REC.2 row at its close. The next planned insert is T94n.8. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-08_insert-T94n.7a/`. The coordinator's ruling 5 for T94n.7a (`2026-12-08-T94n.7a-ruling-5.txt`, SHA256 c8047364fe388d02318c6c654017b1b0ba5459a3a66c3bad7e7678f1acc9c93f) applies review 2's replacements word for word: a run-local claim makes the nested repeated-id refusal hold for concurrent calls, the versions list `vocabulary-value-added`, and the ticket stays whole at about 1,725 at 2.8 times with no planned cut.
- 2026-12-08T13:19:53Z — inserted T94n.8 (`095n_T94n.8__strong-verification-on-the-composed-run.md`) after T94n.7a and before T95, at chain row 95n, the forty-second of T94's run-time inserts and the first part of unit 9 of the T94n split's second plan. Strong verification, D-T89a-4's T94 half, moved from T94f to T94j, then T94j.1, then T94o (the coordinator's ruling 2 for T94f, point 1; worker ruling 1 for T94j, point 1; ruling 2 for T94j.1, `docs/planning/work/_coordinator/2026-12-02-T94j.1-ruling-2.txt`, SHA256 dee61d4b13ebef5214f59108fce1d7987747cf8f82f7f4f8db91545b1ade0789, point 4, gitignored work files). The coordinator's ruling 2 for the T94n split (2026-12-02; `2026-12-02-T94n-split-ruling-2.txt`, SHA256 c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c) adopted `plan-r2.md`, whose unit 9 holds it with the credential handle's admission (REQ-SEC-440) and the composed REQ-SEC-521 check. D-T94c-1 with D-T89-5's takeover clause came to unit 9 by the coordinator's ruling 2 for T94n.2 (`2026-12-03-T94n.2-ruling-2.txt`, SHA256 aac5778ac1a33c11db49e359d6d1924f62b7f7bb862bfb6b29445149ea1d1c5e, point 2), and the real-backend case of a skill script on the mount by its ruling 2 for T94n.5 (`2026-12-07-T94n.5-ruling-2.txt`, SHA256 3345376645687a95d447f136da7e17bfbf5614dfafa3bbaec4ea348c89f82538, point 7). Priced at T94n.4b's measured 2.8 times, the unit was about 2,750 against the read budget of 1,750, so the coordinator's ruling 1 for T94n.8 (`docs/planning/work/_coordinator/2026-12-07-T94n.8-ruling-1.txt`, SHA256 16f2260e6851b25af410f5cbdf9dd47cb63dbbcbd063138bea75fe065b4150e5) split it in two: this insert (strong verification, with its real case, and the mount's real case) and T94n.8a (the credential handle, the composed REQ-SEC-521 check, which re-reads this insert's oracle placement with every other, and D-T94c-1), each firm. T94n.8 keeps: with a test command's `oracleFiles` declared, the oracle's own `exec` placement in the run's admission after the MCP servers', its id derived and its root the case workspace, with no request member; one repository layer of T94i's form forbidding, each path exactly, writes to each protected entry, to each of its directories under the root and to the root itself, in both boxes; the validator's command on the oracle's placement, minting nothing; its protection view the subject's and the oracle's sandbox admissions with the backend's record; `custody` declared as the run's erasure scope; no recovery step for a strong command left decided and never dispatched, so the table refuses it. Its case on real `sandbox-exec` refuses the subject's edit of the protected test, demonstrates a good patch, refutes a bad one and starts nothing for an unprotected oracle; a second real case shows a skill script reading T94n.5's mount and writing none of it. A run whose test command declares no `oracleFiles` is unchanged. The eval path's mapping of a case's `tests.files` into `oracleFiles` is T94o's, by the coordinator's ruling 2 for T94n.8 (`docs/planning/work/_coordinator/2026-12-07-T94n.8-ruling-2.txt`, SHA256 8d81f5fa5d2cf8754f042cfb3b982f75c3b68cf59c4c6278adb0f33b2581e33a), point 3, so D-T89a-4 stays OPEN for it and for T100's fixture. No package version moves: `sdk` is sized from T94n.7a's close, expected unmoved at 0.16.1. About 614 on the earlier prices, about 1,289 at T94n.4's landed 2.1 times and about 1,719 at 2.8 times, with the worker's checkpoint after the `src` (about 134, or about 375 at 2.8 times, stopping past about 382); the smallest move a later unit can take is the mount's real case, and there is no planned cut. No census entry: no shipped cell declares `oracleFiles`. T94n.8 stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.8's file. It changes `sdk`'s `src` and tests and `tooling/test/`; if it would need a `contracts` change, its worker stops and returns. D-T89a-4, D-T59-5, D-T94c-1, D-T89-5 and D-T94-1 take notes, and T100's and T94j.1's contracts amendment notes. Where any other committed record names T94n.8 for the credential handle's admission, the composed REQ-SEC-521 check, or D-T94c-1 with D-T89-5's takeover clause, read T94n.8a, and where one names T94n.8 as "the run's placements and credentials, checked", the plan's name for unit 9, read T94n.8 and T94n.8a; T94n.8a's insert re-points T94e's, T95's and T104's contracts. No row is opened at the insert; T94n.8 opens one REC.2 row at its close. The next planned insert is T94n.8a. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-08_insert-T94n.8/`. The coordinator's ruling 5 for T94n.8 (`2026-12-08-T94n.8-ruling-5.txt`, SHA256 bebd37a63885f497dbc706966f9c5485ce2527e21032ea5dab2c4d583921076b) applies review 2's replacements word for word: AC4 gains a host-side case-variant leg, recorded as reading 8; the fix of that case gap, which also reaches the floor's protected paths, goes to a new insert, FIX.1, planned directly after T94n.8 and before T94n.8a; AC5 starts through the engine with an additive real-sandbox helper; and the ticket stays whole at about 1,817 at 2.8 times with no planned cut. It was revised at T94n.7a's close, on the landed code of T94n.5b to T94n.7a, by the coordinator's ruling 3 for T94n.8 (`2026-12-08-T94n.8-ruling-3.txt`, SHA256 c7358e47fde9d76820159701f077b9c94c1d2bf1602fd09fa342068fd6c263c1).
- 2026-12-08T18:45:37Z — inserted FIX.1 (`095n_FIX.1__case-insensitive-path-denials.md`) after T94n.8 and before T95, at chain row 95n, a security fix the coordinator routed under the operator's delegation of 2026-12-08, not one of T94's run-time inserts. Review 2 of T94n.8 found, and the coordinator confirmed in landed code (ruling 5 for T94n.8, point 2, `docs/planning/work/_coordinator/2026-12-08-T94n.8-ruling-5.txt`, SHA256 bebd37a63885f497dbc706966f9c5485ce2527e21032ea5dab2c4d583921076b, a gitignored work file), that the model's `write` and `edit` calls run host-side through the macOS handle, whose `canonical` keeps the spelling given (Node's `realpathSync`) and whose `decide` compares exactly, as the authority decision does. So on a case-insensitive volume, macOS's default, a write to `.GIT/config`, `.GIT/hooks/…`, `agents.md` where no `AGENTS.md` exists, or any profile `write.deny` entry's variant passes both and writes the protected file. Spellings APFS equates by Unicode (sharp s for `ss`, the `fi` ligature, long s, an NFD form) pass too, and the one credential matcher's simple folding misses the full-fold ones. FIX.1 folds every deny-side check made outside the box, comparing f3 (NFD, lower, upper, lower, NFD) of the path's on-disk spelling (`realpathSync.native` over its existing prefix) with the folded rule, always, and keeps every allow-side check exact. Over the drafter's probe of 19,154 cased or decomposable code points, f3 misses no pair APFS joins and joins one it keeps apart (U+0131). The checks folded are the handle's `decide` and `list`, `matchesCredentialList`, the render's protected-root check, the manifest's exclusions and the materialise copy's staged tree. The deny side's exec words, which have no check outside the decision, fold too: the floor's `git` base name, subcommand and `-c` value (review 2 of FIX.1, finding 1), the deny views' first token, and, by ruling 2 for FIX.1 (point 4, `docs/planning/work/_coordinator/2026-12-08-FIX.1-ruling-2.txt`, SHA256 ec021770edb7fc02b935ea0696a8650bab9a0b356ad37f24cd7a80cc530a27f4), a forbid rule's program word by its whole path and its base name; every grant, permit and ask reading stays exact, and no parser version moves. By ruling 5 for FIX.1 (`docs/planning/work/_coordinator/2026-12-08-FIX.1-ruling-5.txt`, SHA256 702ae1b9f1706efe7dc54bb4aa3aa96894f5b52c30e1eb038fe97f775f64097b), under the same delegation, the macOS handle's read answers an absent file `not_found` after its read decision, where it answered `entry_unreachable`, so a model `write` can create a file host-side and an absent variant meets the deny check (point 4); and `DECIDE_VERSION` moves to `heniochos/authority-decide@3`, so the census `recompute` reads a decision recorded before FIX.1 as `monitor_changed`, not `decision_mismatch` (point 3). `authority`'s path matching stays exact: the handle is the enforcement point for spellings (ADR-360). The drafter's probes show Seatbelt already refusing every case, full-fold and NFD variant of a `literal`, `subpath` or `regex` write denial, and review 1's every probed read variant, so no OS leg is in scope. Three landed assertions change: T94n.8's case-variant leg, which becomes a refusal on either volume, `sandbox`'s refusal-code guard, which admits `not_found`, and `authority`'s decide-version literal. About 523 at the earlier prices, about 1,464 at 2.8 times, with the worker's checkpoint after the `src` (about 288 at 2.8 times, stopping past about 345), and no planned cut. ADR-360; T94n.8a takes ADR-361, FIX.2 (planned directly after it, before T94n.9) ADR-362, and the planned inserts after them the next ADRs. `authority` moves to 0.12.0 for `DECIDE_VERSION`'s literal, and `sdk`'s peer range to `^0.12.0` with `sdk` 0.16.1 and the lockfile unmoved (ADR-340 decision 11's rule); `sandbox` changes with no export; no `@heniochos` package has been published. FIX.1 stamps REQ-SEC-104, REQ-SEC-100, REQ-SEC-211, REQ-SEC-214 and REQ-SEC-500 as parts, kept at T61, T61, T30, T29 and T46 in the index, so its five reqindex warnings fall on FIX.1's file. D-T94n.8-1 and D-T61-1 take notes; D-FIX.1-1 (REC.2), D-FIX.1-2 (T108), and D-FIX.1-3 to D-FIX.1-5 (FIX.2: git's other config vectors, the handle's parent-link race and the pre-image mismatch's code) open at the close. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 3 rounds; the reviews are in `docs/planning/reviews/2026-12-08_insert-FIX.1/`. The coordinator's ruling 6 for FIX.1 (`docs/planning/work/_coordinator/2026-12-08-FIX.1-ruling-6.txt`, SHA256 b893c7526f81b7106bfd6a9b704faf7ed7535623714b3037c9a406a94c376abc) applies review 3's replacements word for word and opens D-FIX.1-4 (the macOS handle's parent-link race) and D-FIX.1-5 (the pre-image mismatch's code) for FIX.2. The next planned insert is T94n.8a.
- 2026-12-08T22:43:31Z — inserted FIX.2 (`095n_FIX.2__handle-opens-and-git-config.md`) after FIX.1 and before T95, at chain row 95n, a security fix the coordinator routed under the operator's delegation of 2026-12-08, not one of T94's run-time inserts. FIX.1's reviews found three landed defects outside its case and Unicode scope, and rulings 5 and 6 for FIX.1 (`docs/planning/work/_coordinator/2026-12-08-FIX.1-ruling-5.txt`, SHA256 702ae1b9f1706efe7dc54bb4aa3aa96894f5b52c30e1eb038fe97f775f64097b, point 5; `docs/planning/work/_coordinator/2026-12-08-FIX.1-ruling-6.txt`, SHA256 b893c7526f81b7106bfd6a9b704faf7ed7535623714b3037c9a406a94c376abc, point 3; gitignored work files) routed them here as D-FIX.1-3 to D-FIX.1-5. Those rows plan FIX.2 directly after T94n.8a. The coordinator's ruling 1 for FIX.2 (`docs/planning/work/_coordinator/2026-12-08-FIX.2-ruling-1.txt`, SHA256 0cab5cb92287b639ca9e944cd2b155ae120668e6b315db3d27af35b3460a5219, point 2), under the same delegation, moved it before T94n.8a, onto FIX.1's close: it closes an escape from the workspace that needs no race, in the functions FIX.1 changed. The rows' committed text does not change; the coordinator's insert notes on them record the move. First, the floor's `git` rule read an alias only from an inline `-c` value, so `--config-env`, `GIT_CONFIG_KEY_<n>` and `GIT_CONFIG_PARAMETERS` defined one past it, and a program a config value, an option or an `ext::` URL names ran unread. FIX.2 reads an alias from every command-line and environment source, denies it under `floor/history-rewrite` when `floor/git-push` is lifted, and reads assignment values, every word after a `git` word and every `ext::` text as scripts. By ruling 2 for FIX.2 (`docs/planning/work/_coordinator/2026-12-08-FIX.2-ruling-2.txt`, SHA256 4bbb418e0af6d3cdf9458f4d886ccbe0c0492308d6a094ec37c0c98abce50bf2, point 1), every later word is read, not a list of git's options, so a message that literally names a push is denied under a named rule, an accepted false denial. Config read from files, programs found on a path and hooks stay the sandbox's, by ADR-130's reasoning, as the drafter's census of this host's git 2.39.3 records. Second, the macOS handle's opens refused a link only as the last component, so a path the decision read under the workspace could reach a file outside it through a link in a parent. FIX.2 opens with darwin's `O_NOFOLLOW_ANY` and `O_NONBLOCK`, acts only on regular files, reads `writeFile`'s pre-image through the write's own descriptor, and walks `list` and `snapshot` link-free. Third, the handle answered a moved pre-image `digest_mismatch` where the built-in tools read `pre_image_mismatch`; it now answers `pre_image_mismatch`, so the tools settle `precondition_failed`. Review 1 found the same link class in `instructions`' Node file port, and by ruling 2 for FIX.2 (point 2) FIX.2 takes it: the port's read opens with darwin's `O_NOFOLLOW_ANY`, answering the landed `source_changed`, and another platform's race is a reading in D-FIX.2-1. D-FIX.1-1's reading 9 (an operator forbid's later words) is left to REC.2 (ruling 1 for FIX.2, point 5): a forbid has no git grammar, and the floor's `git` rule is where git's spellings are read. `DECIDE_VERSION` moves to `heniochos/authority-decide@4`, `authority` to 0.13.0 and `sdk`'s peer range to `^0.13.0`, and `instructions` to 0.3.2 inside `sdk`'s `^0.3.0`, with `sdk` 0.16.1 and the lockfile unmoved (ADR-340 decision 11's rule); `sandbox` and `tools` move no export and stay; no `@heniochos` package has been published. Two landed assertions change, each as FIX.1 left it: `authority`'s decide-version literal and `sandbox`'s refusal-code guard. About 619 at the earlier prices, about 1,733 at 2.8 times, with the worker's checkpoint after the `src` (about 540 at 2.8 times, stopping past about 546), and `instructions`' port the named cut, the first to move out. ADR-361; T94n.8a, planned directly after FIX.2, takes ADR-362, and T94n.9, T94n.9a, T94o and T94o.1 keep ADR-363 to ADR-366. FIX.2 stamps REQ-SEC-100, REQ-SEC-104, REQ-SEC-211, REQ-SEC-214, REQ-SEC-500, REQ-KRN-428 and REQ-KRN-703 as parts, kept at T61, T61, T30, T29, T46, T69 and T53 in the index, so its seven reqindex warnings fall on FIX.2's file. D-FIX.1-1 and D-FIX.1-3 to D-FIX.1-5 take the coordinator's notes; D-FIX.1-3 to D-FIX.1-5 flip DONE at the close where met; D-FIX.2-1 (REC.2) and D-FIX.2-2 (T108) open at the close. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-08_insert-FIX.2/`. The coordinator's ruling 5 for FIX.2 (`docs/planning/work/_coordinator/2026-12-08-FIX.2-ruling-5.txt`, SHA256 d789591f881d149815a5ae02b4aed712851f99832eb1c834de58981c6753866f) applies review 2's replacements word for word and records a shell's brace expansion, which review 2 found already open, as D-FIX.2-1's reading 13 for REC.2. The coordinator's ruling 3 for FIX.2 (`docs/planning/work/_coordinator/2026-12-08-FIX.2-ruling-3.txt`, SHA256 7f69f742932fc6201d4f87a244c3b8aedbf32f25a71362e9d2fa18c029900591) had it revised on FIX.1's close. The next planned insert is T94n.8a.
- 2026-12-09T00:23:39Z — inserted T94n.8a (`095n_T94n.8a__placements-and-credentials-checked.md`) after FIX.2 and before T95, at chain row 95n, the forty-third of T94's run-time inserts and the second part of unit 9 of the T94n split's second plan. T94e moved its deliverables 8 and 9, the credential handle with its zero-binding `direct` run and the composed REQ-SEC-521 check, to T94n (its ruling 3, point 1). The coordinator's ruling 2 for the T94n split (2026-12-02; `docs/planning/work/_coordinator/2026-12-02-T94n-split-ruling-2.txt`, SHA256 c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c, gitignored work files) gave both to unit 9 of `plan-r2.md`, and its ruling 2 for T94n.2 (`2026-12-03-T94n.2-ruling-2.txt`, SHA256 aac5778ac1a33c11db49e359d6d1924f62b7f7bb862bfb6b29445149ea1d1c5e, point 2) added D-T94c-1 with D-T89-5's takeover clause. The coordinator's ruling 1 for T94n.8 (`2026-12-07-T94n.8-ruling-1.txt`, SHA256 16f2260e6851b25af410f5cbdf9dd47cb63dbbcbd063138bea75fe065b4150e5) split unit 9: T94n.8 took strong verification, and this insert the rest. Its ruling 1 for T94n.8a (`2026-12-07-T94n.8a-ruling-1.txt`, SHA256 a47fa19f17c5e590dc26be11302c1c7204400ba05ea8ac16d8dd30a092d64a20) reads the `direct` handle as the spec's (REQ-SEC-440) under six conditions; its ruling 3 (`2026-12-07-T94n.8a-ruling-3.txt`, SHA256 eda70866eff2f2b1bcf6e8cfb80b8329a5beec46c652fa377a72bd05cab231df) applied review 1, adding the brokered-kind refusal and the eval verifier's placement; and its ruling 4 (`2026-12-08-T94n.8a-ruling-4.txt`, SHA256 4c7a5960acc136c6af3a5b756add2d56dc1252290e334c6918dfbd87180baab8) re-anchored the contract at T94n.8's close, placed it after FIX.1, a security fix that is not one of T94's run-time inserts, and added the repeated tool-call id. Its ruling 6 (`2026-12-08-T94n.8a-ruling-6.txt`, SHA256 b03d24484054877adbe6c1b00fadc920fcbf0e7009d843063d15d269ebc5b11f) placed it after FIX.2, a second security fix that the coordinator's ruling 1 for FIX.2 put first, and set its base at FIX.2's close. T94n.8a holds: `ModelRouteRequest.direct`, a caller's named `direct` handle with its base URL, admitted in the run broker's admission by `admitCredentialHandle` only when the operator layer recorded on the run's `authority.grants.bound` record names it, on the start and the resume alike, a member cast to the brokered kind refused; one mode per route, refused with a model-placement binding; no fallback to a direct dial; its base origin one the model placement's policy declares, under the client's base gate; the guard's pre-call check and charge kept; every call recording its mode; the model placement still minted with `bindings: []`. The composed REQ-SEC-521 check re-reads `AUTHORITY_PLACEMENTS` over a running composition holding an `exec` placement with a skill mount and script, a networked MCP server's credentialed placement, the oracle's and an eval verifier's, with nothing a command sees carrying the sidecar's channel, a keystore root or a key. D-T94c-1's cases hold an attempt in doubt across a takeover and read the gate's round and instant back. `model`'s client refuses a response whose tool blocks repeat a call id, within that response only, as a protocol violation ending in one `error` terminal. `sdk` moves 0.16.1 → 0.17.0 (`signature-changed`, approved by ruling 1 for T94n.8a, point 3), sized from FIX.2's close, where FIX.1 and FIX.2 moved only its `authority` peer range; `model` stays 0.8.0, and no other package moves. About 574 on the earlier prices, about 1,205 at T94n.4's landed 2.1 times and about 1,607 at 2.8 times (about 1,504 without the id check), with the worker's checkpoint after the handle's `src` (about 64, or about 179 at 2.8 times, stopping past about 195); the first move a later unit can take is the id check, then D-T94c-1. No census entry: no census run carries a `direct` member or repeats an id within a response. T94n.8a stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.8a's file. It changes `sdk`'s `src` and tests and `model`'s client and its tests only; if it would need a `contracts` change, its worker stops and returns. D-T94-1 takes a note at the insert, and T94e's, T95's, T104's and T117's contracts amendment notes. No row is opened at the insert; T94n.8a flips D-T94c-1 and D-T89-5 at its close under the date rule, notes D-T59-5 and D-T94-1, and opens one REC.2 row. Its ADR is ADR-362, after FIX.1's ADR-360 and FIX.2's ADR-361; ADR-360's consumer line, written before ruling 1 for FIX.2, names it ADR-361, and ADR-362's header records the swap. The next planned insert is T94n.9. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-09_insert-T94n.8a/`. The coordinator's ruling 7 for T94n.8a (`2026-12-08-T94n.8a-ruling-7.txt`, SHA256 45db25c559eb96689e211e4a23e2e8a962fd4e4d214b92446d7e24b6c329cf48) applies review 2's replacements word for word, with AC2's one-read leg and its mutant C2.
- 2026-12-09T02:43:39Z — inserted T94n.9 (`095n_T94n.9__disclosure-gate-and-plaintext-export.md`) after T94n.8a and before T95, at chain row 95n, the forty-fourth of T94's run-time inserts and the first part of unit 10 of the T94n split's second plan. The disclosure gate and the plaintext export, T94l.1's deliverable 5, moved to T94o by T94l.1's worker ruling 2 (`docs/planning/work/_coordinator/2026-12-02-T94l.1-worker-ruling-2.txt`, SHA256 833c856085d4e493e7ae9733a222dcf16356e9f0219dbea24a322e5b195ccb4c, point 1, gitignored work files), and T94m's held-orchestrator case moved to T94o by worker ruling 1 for T94m (`2026-12-02-T94m-worker-ruling-1.txt`, SHA256 364473e1b646c7f4196b8cd0f8cedc4a69fe947611d13f863c2f82c801e87ef6, point 1). The coordinator's ruling 2 for the T94n split (2026-12-02; `2026-12-02-T94n-split-ruling-2.txt`, SHA256 c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c) adopted `plan-r2.md`, whose unit 10 holds both, and the coordinator's ruling 3 for T94n (`2026-12-03-T94n-ruling-3.txt`, SHA256 601cc761317fc7ffcbc6424d1bce1ea832243eaf9e8163a1223c4ee11aeb2e17, point 1) added the lease gate on a resumed run with T94m.2's host-stop lease and the pinned lease id. Priced at T94n.4b's measured 2.8 times, the unit was about 2,968 against the read budget of 1,750, so the coordinator's ruling 1 for T94n.9 (`2026-12-07-T94n.9-ruling-1.txt`, SHA256 adc80109bf8c43bbb5b21dfca7cb3b5b5d4ed3e3fca99e165c8203c87bb83104) split it in two at the engine's content plane: this insert (every check between a caller and plaintext) and T94n.9a (what reaches into a run: a held run's own meter, `releases`, the resumed lease gate and the held-orchestrator case), each firm. Its ruling 2 (`2026-12-07-T94n.9-ruling-2.txt`, SHA256 af1f12455dcd70fc019b62086ebd0ea26fe53f47a6ca6b87c1721e1e7a7b5458) applied review 1, and its ruling 3 (`2026-12-09-T94n.9-ruling-3.txt`, SHA256 99a9b03c3fe6c9919d65180d1529692050053e61dadf73d0c5159aa9b05d6fc5) re-anchored it at T94n.8a's close. Re-priced there at about 1,686 at 2.8 times, above ruling 2's 1,600, so `drain`'s revokes, with their leg, moved to T94n.9a as its deliverable 5. T94n.9 keeps: a plaintext export of a run the engine does not hold reserves `budget`'s disclosure budgets (`createDisclosureGate`) on that run's own account, `acct-<run>`, its meter rebuilt from the store under the run scope's key and zero-filled after, before the release's `open`; `prepare` before each decrypt and each handoff inside the gate's barrier step, a cancelled handoff answering T70's codes; `revoke` on the export call's abort, `erase` on a governance erase of a source scope; the disclosure's account reservation released with nothing consumed, once, on every path out of the export; a held run's plaintext export refused `plaintext_unavailable` and one over several runs `bounds_exceeded`, each before anything; a resume and a plaintext export of one run never at once; governance's content-bearing export kept refused `release_required` on the composed engine. A reference-only export is unchanged. `engine-export.test.ts`' plaintext half changes from the refusal to the delivered export. `sdk` 0.17.0 → 0.17.1, a patch, sized from T94n.8a's close. About 569 on the earlier prices, about 1,195 at T94n.4's landed 2.1 times and about 1,593 at 2.8 times, with the worker's checkpoint after the `src` (about 156, or about 437 at 2.8 times, stopping past about 480); the smallest move a later unit can take is AC5's provenance-and-erasure case. No census entry: the gate is the engine plane's. T94n.9 stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.9's file. It changes `sdk`'s `src` and tests only; if it would need a `contracts` change, its worker stops and returns. ADR-363. D-T43-4, D-T59-5, D-T94n-1, D-T94l.1-1 and D-T94-1 take notes, and T95's contract an amendment note. D-T94n.9-1 (kind F, T94o) opens at the insert for the model client's `request_not_stored` hang, which the coordinator's landing note for T94n.8a found reachable and ruling 3 for T94n.9, point 6, leaves to T94o's revision. Where any other committed record names T94n.9 (or T94o, for these items) for a held run's own meter, `releases` on the secret-use check, the lease gate on a resumed run with the host-stop lease and the pinned lease id, D-T94n-1's reading (10), or the held-orchestrator case, read T94n.9a; T94n.9a's insert re-points T94m's, T94m.2's, T94n's and T94l.1's contracts and the others its drafter's notes list. ADR-326, ADR-328 and ADR-362 are frozen; T94n.9's ADR records the moves. T94n.9 opens one REC.2 row at its close. The next planned insert is T94n.9a. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-09_insert-T94n.9/`. The coordinator's ruling 5 for T94n.9 (`2026-12-09-T94n.9-ruling-5.txt`, SHA256 0a5d6c884e53c3469b6966b11006edba5ff53ee51b61669600cbb7a02fd308f8) applies review 2's replacements word for word, among them the registry's `erase` marking every slot that names an erased scope, opened or not (mutant E2), and a resume taking the run's slot before its `claim`. With them the worker's checkpoint is the `src` at about 161 (about 451 at 2.8 times), stopping past about 484.
- 2026-12-09T05:40:25Z — inserted T94n.9a (`095n_T94n.9a__resumed-lease-gate-and-held-runs.md`) after T94n.9 and before T95, at chain row 95n, the forty-fifth of T94's run-time inserts and the second part of unit 10 of the T94n split's second plan. The coordinator's ruling 2 for the T94n split (2026-12-02; `docs/planning/work/_coordinator/2026-12-02-T94n-split-ruling-2.txt`, SHA256 c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c, gitignored work files) adopted `plan-r2.md`, whose unit 10 holds T94m's held-orchestrator case (worker ruling 1 for T94m, `2026-12-02-T94m-worker-ruling-1.txt`, SHA256 364473e1b646c7f4196b8cd0f8cedc4a69fe947611d13f863c2f82c801e87ef6, point 1), and the coordinator's ruling 3 for T94n (`2026-12-03-T94n-ruling-3.txt`, SHA256 601cc761317fc7ffcbc6424d1bce1ea832243eaf9e8163a1223c4ee11aeb2e17, point 1) added the lease gate on a resumed run with T94m.2's host-stop lease and the pinned lease id. At about 2,968 at 2.8 times, the unit was split by the coordinator's ruling 1 for T94n.9 (`2026-12-07-T94n.9-ruling-1.txt`, SHA256 adc80109bf8c43bbb5b21dfca7cb3b5b5d4ed3e3fca99e165c8203c87bb83104, point 1) at the engine's content plane: T94n.9 took the disclosure gate and the plaintext export, and this insert takes the run plane, as its drafter START records the coordinator's rulings on its design points (`2026-12-08-T94n.9a-drafter-start.txt`, SHA256 bb9995c0fae842abc0bebb96c1666ce19c66a50677a5dad1422a7981d10d9c41). Its ruling 2 (`2026-12-08-T94n.9a-ruling-2.txt`, SHA256 6d3d4fd81fd395b43b62993c3dd90664a38fb4aed535fca6c44fdef460aa329a) applied review 1, and its ruling 3 (`2026-12-09-T94n.9a-ruling-3.txt`, SHA256 31de92b70893994b6d901597dc29044b33ff9393005bce020b63c0ff64d26568) re-anchored it at T94n.8a's close. T94n.9a holds: at a resume's hand-over, inside the admission after the account's open and before recovery acts, an earlier child's `lease-` reservations are settled from `meter.exposure`. A model lease named on the model placement is released on the run's accounted head; an `exec` lease's, an unmatched one's and one on any other placement are consumed whole, fail closed; a guard's or a disclosure's reservation is left alone; the lease an in-flight host stop left live is settled so; a settlement that cannot complete refuses the resume `budget_unavailable`. It meets brokered routes only, since a `direct` run's model calls take no lease (ADR-362 decision 3). A held run's plaintext export reserves on the run's own live meter (an internal `StartedRun` member the engine keeps beside the fences), so its next append is never stale, and `plaintext_unavailable` goes. The secret-use check of a run the engine starts or resumes takes T70's `covers` as `releases`, and outside the engine it covers nothing. The held-orchestrator case shows the sidecar child reading a call's upstream completion while the test's thread is blocked in `Atomics.wait`. D-T94n-1's reading (10) is ruled out: no resume forwards the test-only `modelPolicy`. By ruling 2 for T94n.9 (`2026-12-07-T94n.9-ruling-2.txt`, SHA256 af1f12455dcd70fc019b62086ebd0ea26fe53f47a6ca6b87c1721e1e7a7b5458, point 4) and its ruling 4 (`2026-12-09-T94n.9-ruling-4.txt`, SHA256 c6539261a6ed879fe39bfd0cd8dd0a813d45aa7df54650195a434e2d1ad5e636, point 2), the engine's `drain` revoking each live disclosure through T94n.9's registry, without holding the runs' stop, comes here with its leg. By addendum 1 to ruling 3 for T94n.9a (`2026-12-09-T94n.9a-ruling-3-addendum-1.txt`, SHA256 534d757eb786ca883c451653a2dd1b66865ada57502d00fea7cfe913f2d18ecf, point 2), `drain` also marks every slot, opened or not, so no plaintext export opens after it. `sdk` 0.17.1 → 0.17.2, a patch, sized from T94n.9's close. About 577 on the earlier prices, about 1,212 at 2.1 times and about 1,616 at 2.8 times, with the worker's checkpoint after the resumed lease gate's `src` and its internal case (about 151, or about 423 at 2.8 times, stopping past about 458); the smallest test-only move a later unit can take is the held-orchestrator case. No census entry. T94n.9a stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94n.9a's file. It changes `sdk`'s `src` and tests only; if it would need a `contracts`, `budget` or `authority` change, its worker stops and returns. D-T94-1 takes a note. T94m's, T94n's, T94m.2's, T94f's, T97's, T104's and T94l.1's contracts take amendment notes. Where any other committed record names T94n.9, T94n or T94o for the lease gate on a resumed run, the host-stop lease, the pinned lease id or its fail-closed case, a held run's own meter, `releases` on the secret-use check, D-T94n-1's reading (10), the held-orchestrator case or `drain`'s revokes (among them T94n.1's, T94n.1a's, T94n.2's, T94n.2a's, T94n.2b's and T94n.3's contracts, ADR-342's Revisit trigger and ADR-362's consumer line), read T94n.9a. ADR-326, ADR-328, ADR-331, ADR-335, ADR-342, ADR-362 and ADR-363 are frozen; T94n.9a's ADR, ADR-364, records the moves. No row is opened at the insert; T94n.9a opens one REC.2 row at its close. The next planned insert is T94o. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in two rounds; the reviews are in `docs/planning/reviews/2026-12-09_insert-T94n.9a/`. The coordinator's ruling 5 for T94n.9a (`2026-12-09-T94n.9a-ruling-5.txt`, SHA256 5d1a03a8cf2c063f6e13ced1e9cab244c6a31e1d8e7c9ea6d179740b85af51ef) applies review 2's replacements word for word, among them a held-branch export begun after a resume's `keep` stepping through the same live meter, the first release try keeping T94n.9's operation id, and the latch marking each slot as it is taken.
- 2026-12-09T08:21:59Z — inserted T94o (`095o_T94o__trust-binding-notice-and-oracle-mapping.md`) after T94n.9a and before T94o.1 (planned) and T95, at chain row 95o, the forty-sixth of T94's run-time inserts and the code half of the T94n split's last unit. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition. T94k.1's review cut the plan's trust binding (cut 5) and T94k.2's the budget notice (cut 1) to T94o, by the coordinator's ruling 5 for T94k.1 and ruling 1 for T94k.2. The coordinator's ruling 2 for the T94n split (2026-12-02; `docs/planning/work/_coordinator/2026-12-02-T94n-split-ruling-2.txt`, SHA256 c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c, a gitignored work file) adopted `plan-r2.md`, whose § 3 gives T94o the `sdk` docs page, both bindings and the closes of T94's family, and its ruling 2 for T94n.8 (`2026-12-07-T94n.8-ruling-2.txt`, SHA256 8d81f5fa5d2cf8754f042cfb3b982f75c3b68cf59c4c6278adb0f33b2581e33a, point 3) added the eval path's mapping of a case's protected tests into `oracleFiles`. Priced at code's 2.8 times and the page's prose at 2.1 times, the unit was about 2,630 against the read budget of 1,750, so the coordinator's ruling 3 in its drafter START (`2026-12-08-T94o-drafter-start.txt`, SHA256 f6f97c36a653383f010414cb5a2524c0bc1345a99e2b43efa46762fa48e7f058) split it: this insert, the code, and T94o.1, the page and the closes, inserted at this one's close. Its ruling 3 for T94o (`2026-12-09-T94o-ruling-3.txt`, SHA256 7565e82dd70d66e62c4fb75b1ba5f80adf25887e19b75a9f62f15b565fcbb444) revised both parts at T94n.9a's close and gave T94o the model client's hang (D-T94n.9-1, opened at T94n.9's insert) and `evals`' stale `ABSENT` comment. Until T94o lands, the start binds `toPlan`'s resolution, so `compose.plan.bound` can list no in-process admission id; no request tells the model of a recorded budget warning; no eval subject is strong, since `configOf` declares no `oracleFiles`; and a request body the content port refuses leaves the model client's attempt waiting on its own dispatch gate. T94o keeps: an identified plan resolved at its fresh start through `compose`'s `resolvePlan` over the source and compile options `compileDefinition` uses, with the host port's own digests as `firstParty` and the trust reader's active admissions by component kind, so `binding.trust` lists each in-process placement's admission id beside the plan digest, never in it; a placement that trust refuses ending the start with `compose`'s issues before the header; a shipped cell's binding unchanged, every component first-party; an unidentified plan, and every resume, keeping the compiled resolution (ADR-301 decision 1; REQ-KRN-217 is later-slice); `context`'s `budgetNotice` on every run's context plane, reading the run's last committed `budget.limit.warned` from the lineage its request is assembled from; `configOf` mapping a case's `tests.files` into `oracleFiles` rooted at the subject's workspace, each digest `sha256:` over the file's UTF-8 bytes, so every eval subject whose definition stops on a validator is strong, the eval world's fixture backend seeded with the cases' test files as T94n.8's strong cases seed theirs; and the mapping checked on real `/usr/bin/sandbox-exec`, where a digest over the record's canonical form reads `evidence_tampered`. A composed start whose preset holds a raw-TCP destination, which the broker cannot hold, is refused before its header with authority's `unenforceable_bound` (D-T49-4's egress clause). On a refused request body `model`'s client aborts the attempt and then releases its gate, so nothing is sent, the backend's iterator settles and the attempt ends `request_not_stored`, with the landed await as the mutant (D-T94n.9-1); `evals`' `ABSENT` comment states what `not_found` and `entry_unreachable` mean on each backend since FIX.1 and FIX.2, its codes unchanged. `sdk` 0.17.2 → 0.17.3, a patch whose API report moves only its version line; `model` stays 0.8.0, since a bump would move `WIRE_VERSION` and the wire backend's identity, and `pnpm semver` sizes none; `evals` stays 0.3.0; `compose`, `context`, `verify`, `budget` and `contracts` unmoved. About 476 on the earlier prices, about 1,000 at 2.1 times and about 1,332 at 2.8 times, with the worker's checkpoint after the two bindings and the census's entries (about 233, or about 652 at 2.8 times, stopping past about 857), and the real case as the planned cut, taken only if the whole passes about 1,750. The census is active: it re-runs, its world and expectations unchanged, with two `REGISTERED` entries, `resolvePlan` and `budgetNotice`, by the coordinator's ruling 1 for T94o (`2026-12-08-T94o-ruling-1.txt`, SHA256 ed090c4c3bdcfea3fa81e2d92d069fa42832bb20d8266a6865561a9aad1ca7a1, point 5). ADR-365. T94o stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on T94o's file. D-T80-5, D-T67-3, D-T89a-4, D-T49-4, D-T94n.9-1 and D-T94-1 take the coordinator's notes at this insert. Reviewed in fresh contexts in two rounds (`docs/planning/reviews/2026-12-09_insert-T94o/`). The coordinator's ruling 5 for T94o (`2026-12-09-T94o-ruling-5.txt`, SHA256 043881ea97c71f14b0088ccc534a20cbce86ed38fa661d681822ad9c95b2d0e5) applies review 2's replacements word for word, among them the hang's record corrected: the abort, not the order of the two synchronous calls, is what keeps the request unsent.
- 2026-12-09T12:42:31Z — inserted T94o.1 (`095o_T94o.1__sdk-docs-page-and-closes.md`) after T94o and before T95, at chain row 95o, the forty-seventh and last of T94's run-time inserts and the second part of the T94n split's last unit. T94 ruling 1 (2026-11-28) split T94 at the seam between `sdk`'s static surface and its running composition, and D-T94-1 has tracked every item its rulings moved since. The coordinator's ruling 2 for the T94n split (2026-12-02; `docs/planning/work/_coordinator/2026-12-02-T94n-split-ruling-2.txt`, SHA256 c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c, a gitignored work file) adopted `plan-r2.md`, whose § 3 gives the unit the `sdk` docs page, the plan's trust binding, the budget notice and the closes. Priced at code's 2.8 times and the page's prose at 2.1 times, the unit was about 2,630 against the read budget of 1,750, so the coordinator's ruling 3 in its drafter START (`2026-12-08-T94o-drafter-start.txt`, SHA256 f6f97c36a653383f010414cb5a2524c0bc1345a99e2b43efa46762fa48e7f058) split it: T94o, the code, and this insert, the page and the closes, inserted at T94o's close since the page describes every insert's ADR and the closes need every item landed. Its ruling 1 there makes the page public text under DOC.0's rules, since the repository is public and `main` takes each chain PR as it lands. Until T94o.1 lands, the page describes T93a's static definitions only and its claims table names build tickets, REQ-DX-110 is stamped by part only, D-T94-1 is OPEN, and REQ-DX-110's LV-01 leg over the composed run has no row. T94o.1 keeps: T93a's sections byte-unchanged; the scope paragraph rewritten; new sections on the package's exports, the composition, a composed run's start and planes, its resume, containment, egress and credentials with the handle's protections, strong verification and the eval path's mapping, records, data and export, and the eval path and census, each list read from the exports (the API report's namespaces, `AUTHORITY_PLACEMENTS`, the census's registered parts); the disclosure gate stated as landed, in the terms of the coordinator's ruling 3 for T94o (`2026-12-09-T94o-ruling-3.txt`, SHA256 7565e82dd70d66e62c4fb75b1ba5f80adf25887e19b75a9f62f15b565fcbb444, point 3), with no "refused until" wording; the data claims following the operator's decision 5 (addendum 21, item 32, "Accept as later phase (Recommended)"); a second snippet starting a composed run from its fixtures, shown as it is and run by the docs test; one claims row per factual sentence, each layer at most `fixture-verified`, each evidence a tracked file, each owed leg by REQ and LV id; no build-process id or role, no link into `docs/build/` or outside the package, and no fact a HUMAN row owns; the docs test's `LEG_TICKETS` check replaced by its inverse, with a mutant per check; REQ-DX-110 stamped whole with D-T94-1's accounting table, one row per moved item, in its ADR, run ledger and PR; D-T94-1 flipped under the date rule; one kind-V row for REQ-DX-110's LV-01 leg (T101, then T121), D-T94-2 noted; D-T81-4, D-T82-4, D-T79-6 and D-T84-5 flipped, the last two by the coordinator's ruling 1 for T94o (`2026-12-08-T94o-ruling-1.txt`, SHA256 ed090c4c3bdcfea3fa81e2d92d069fa42832bb20d8266a6865561a9aad1ca7a1, point 7); and D-T49-4 flipped as the coordinator's note on it and T94o's close record each clause's landing, by its ruling 2 for T94o (`2026-12-08-T94o-ruling-2.txt`, SHA256 f16b22fa067279bfb2599f2ca214c3f71562849380cb4257846b43c832129023, point 5(a)). No version moves (`sdk` 0.17.3, `model` 0.8.0, `evals` 0.3.0). About 689 on the earlier prices (461 of prose, 228 of code), about 1,263 at the lower rates and about 1,606 at the middle (code at 2.8 times, prose at 2.1 times), with the worker's checkpoint after the test-bound half without the snippet (about 523 at the middle, stopping past about 570), and the second snippet as the named move, to T95, taken only by the coordinator. No census change. ADR-366. T94o.1 stamps REQ-DX-110 whole, kept at T94 in the index, so its one reqindex warning falls on T94o.1's file. D-T94-1, D-T94-2, D-T81-4, D-T82-4, D-T79-6 and D-T84-5 take the coordinator's notes at this insert. Reviewed in fresh contexts in two rounds (`docs/planning/reviews/2026-12-09_insert-T94o.1/`). The coordinator's ruling 5 for T94o (`2026-12-09-T94o-ruling-5.txt`, SHA256 043881ea97c71f14b0088ccc534a20cbce86ed38fa661d681822ad9c95b2d0e5) applies review 2's replacements word for word and places § 4.2, T101's note, since T101's contract names no row for REQ-DX-110's whole LV-01 leg. At this insert the coordinator also appends its own note to D-T49-4 (ruling 1 for T94o, point 6), naming each clause's landing, and an amendment note to DOC.4's contract for the root README's `sdk` line (ruling 4 for T94o, point 2).
- 2026-12-09T17:44:44Z — inserted T95a (`096a_T95a__call-map-and-resume-operations.md`) after T95 and before T96, at chain row 96a, the first of T95's three run-time inserts. T95's plan check sized it at about 2,830 changed lines raw (about 5,660 at its factor) against its 1,150-line budget read at 1.75 times (about 2,012), so the coordinator's ruling 1 for T95 (2026-12-09; `docs/planning/work/_coordinator/2026-12-09-T95-ruling-1.txt`, SHA256 ac3884a582a67ecc5ad12850649008ad1d6fe87c325255e4356e051682a632e3, a gitignored work file) split it four ways: T95 kept the package, `createReferenceEngine` with its command tree, and the policy files (REQ-DX-300 whole; landed at 71e86025 with ADR-367 to ADR-369), and three inserts take the rest in chain order, each inserted at the previous one's close: T95a (this one), the flows; T95b (row 96b), the session view, the diff view, the install summary and the onboarding; T95c (row 96c), packaging and release admission. The coordinator's rulings 1 to 6 for the three drafts are in the split's drafter START (`2026-12-09-T95-split-drafter-start.txt`, SHA256 fd6055ed9665c9a0dce96d36ab3916abf56dee465f6274f19949c8995857030a). T95a takes T95's deliverables 2 and 3, AC2, AC3, AC8's leg rows for REQ-DX-301 and REQ-DX-302, AC9's ADR for SD-166's call map and refusal (ADR-370, by the coordinator's ruling 3 for T95, `2026-12-09-T95-ruling-3.txt`, SHA256 919afeebb6053395e9dd892dd0f245bbcf551100e8166c3a8e3c9ac69a2c215c). D-T93a-2's onboarding half, routed here by ruling 1 for T95, moves on to T95b at this insert by the coordinator's ruling 2 for the T95 split (`2026-12-09-T95-split-ruling-2.txt`, SHA256 a56b1b688ef569ecb25a79b6dbaf5450740c2b5f75d2dab86c4b57449b8d311c, point 1), since with it T95a priced at about 2,068 at 2.2 times, past the read budget. It keeps: every U2 §3.4 flow mapped to its public engine methods or capability, checked against `ENGINE_METHODS`; an unavailable flow refused with the registry's `engine/feature_unavailable`, naming its mapping and tier, with a recording Session's no-fallback trace; each operation declared by tier, authority, idempotency and recovery, checked against `MethodSpec`, a flow without a complete declaration not registered; resume and unpark over the Session against a composed world, built from `sdk`'s exports (with `testkit`'s fakes, if its dev edge is taken), that parks a run in INJ-02i's order; diff's `recorded-effects` view declared for T95b, and `workspace-current`, fork and idle activation refused. `reference-agent` reaches every part through `sdk` only, with T95's two peers, `sdk` and `contracts` (ADR-369; ruling 3 for T95, point 2); no other package moves, and `pnpm-lock.yaml` is unmoved but for a `testkit` dev link, if taken (the coordinator's ruling 1 for the T95 split, `2026-12-09-T95-split-ruling-1.txt`, SHA256 d6a55b99f9c8f5f6dd24ad24187e2389f710935f415e874f799a13aeb10dc2d5, point 3). Re-priced at T95's close, without the onboarding: about 815 at the earlier prices, about 1,793 at 2.2 times (about 1,712 at 2.1, about 2,282 at 2.8), with the worker's checkpoints after the call map and the declarations (about 957 at 2.2 times, stopping past about 1,074) and once the composed world parks a run (about 1,397, stopping past about 1,568), and no named move. ADR-370. T95a stamps REQ-DX-301 and REQ-DX-302, kept at T95 in the index, so their two reqindex warnings fall on T95a's file. T95's contract, T96's, D-T95-1 and D-T93a-2 take the coordinator's notes at this insert. Reviewed in fresh contexts in 2 rounds (`docs/planning/reviews/2026-12-09_insert-T95a/`). The coordinator's rulings 1 to 3 for the T95 split (`2026-12-09-T95-split-ruling-1.txt`, SHA256 d6a55b99f9c8f5f6dd24ad24187e2389f710935f415e874f799a13aeb10dc2d5; `2026-12-09-T95-split-ruling-2.txt`, SHA256 a56b1b688ef569ecb25a79b6dbaf5450740c2b5f75d2dab86c4b57449b8d311c; `2026-12-09-T95-split-ruling-3.txt`, SHA256 53a54b93b9e496ca251bfa8436b0a4a25e7ae04d2062268f3e240540af95a4f3; gitignored work files) applied review 1's 33 and review 2's 16 replacements word for word, moved the onboarding to T95b, and record this insert.
- 2026-12-10T02:36:53Z — inserted T95a.1 (`096a_T95a.1__composed-world-and-resume-flows.md`) after T95a and before T95b (planned) and T96, at chain row 96a, the second part of T95a. T95a's worker returned PLAN-CHECK at its first checkpoint, measured at 1,130 changed lines against its stop at about 1,074, with the rest estimated at about 360 to 420 raw (about 790 to 925 at 2.2 times) and the composed world's parking form unprototyped, so the coordinator's ruling 1 for T95a (2026-12-09; `docs/planning/work/_coordinator/2026-12-09-T95a-ruling-1.txt`, SHA256 6e8b29e218b9ec6935df6c614c2b0232ccbd7799c1e677c993217455e777382c, a gitignored work file) closed T95a as built (the call map and its refusal, the operation declarations and their registration, and the governance and export flows; ADR-370; REQ-DX-301 whole with D-T95a-1) and moved the rest here: the composed world, and the resume and unpark flows run over it (T95a's AC3 and deliverable 2's composed-world part), with REQ-DX-302 stamped whole (partial in T95a's PR) and its LV-02 leg row (INJ-02i), planned at T95a as D-T95a-2 and opened at this insert's close as D-T95a.1-1. It keeps: a scripted model transport and a fixture backend over T95's world; the run started through the Session by its stored tag; five resumes without progress parking it through `sdk`'s exports only, in INJ-02i's restart form with each restart's resume hand-over held, or by five `resumeComposedRun` takeovers in `sdk`'s test form, prototyped first and a stop if neither parks; then T95a's AC3 word for word over that world, the cancel through the Session's `runs/cancel`, and a fork of the real run refused before any call. T95a's runner reads the head anew on each call and the engine matches a retry on its whole request, so a repeat through it is refused `operation_conflict`; resume and unpark take an optional `expectedHead` that a retry resends, amending ADR-370's dispatch. The fake exec and probe are a `testkit` dev edge or a backend over `sdk`'s `sandbox` export (the coordinator's ruling 1 for the T95 split, `2026-12-09-T95-split-ruling-1.txt`, SHA256 d6a55b99f9c8f5f6dd24ad24187e2389f710935f415e874f799a13aeb10dc2d5, point 3); `pnpm-lock.yaml` is unmoved but for that one link, if taken, and no other package moves. About 435 at the earlier prices, about 957 at 2.2 times and about 1,218 at 2.8 times (T95a's D1 landed at about 2.8 times), with the worker's checkpoint once the world parks a run (about 594 at 2.2 times, stopping past about 1,249), and no named move. ADR-371, so T95b and T95c take ADR-372 and ADR-373. T95a.1 stamps REQ-DX-302, kept at T95 in the index, so its reqindex warning falls on T95a.1's file. T95a's contract, T96's and D-T95-1 take the coordinator's notes at this insert; T95b is inserted at this one's close. Reviewed in fresh contexts in 1 rounds (`docs/planning/reviews/2026-12-10_insert-T95a.1/`). The coordinator's ruling 1 for T95a.1 (2026-12-10; `docs/planning/work/_coordinator/2026-12-09-T95a.1-ruling-1.txt`, SHA256 272928dc8d4fd22fdc6e0a48bb50e08229e30050b779fd71a60c3d1793612a9d, a gitignored work file) applied review 1's 18 replacements word for word, made form (a), the restarts with the resume held in the fixture backend's compute fence, the expected parking form, and records this insert on T95a's close under ruling 1 for T95a.
- 2026-12-10T05:11:33Z — inserted T95b (`096b_T95b__session-diff-and-install-views.md`) after T95a.1 and before T96, at chain row 96b, the second of T95's three run-time inserts by the coordinator's ruling 1 for T95 (2026-12-09; `docs/planning/work/_coordinator/2026-12-09-T95-ruling-1.txt`, SHA256 ac3884a582a67ecc5ad12850649008ad1d6fe87c325255e4356e051682a632e3, a gitignored work file), drafted under the split's drafter START (`2026-12-09-T95-split-drafter-start.txt`, SHA256 fd6055ed9665c9a0dce96d36ab3916abf56dee465f6274f19949c8995857030a), with its install-summary reading settled by the coordinator's ruling 1 for the T95 split (`2026-12-09-T95-split-ruling-1.txt`, SHA256 d6a55b99f9c8f5f6dd24ad24187e2389f710935f415e874f799a13aeb10dc2d5, point 2), and revised at T95a.1's close, since the coordinator's ruling 1 for T95a (`2026-12-09-T95a-ruling-1.txt`, SHA256 6e8b29e218b9ec6935df6c614c2b0232ccbd7799c1e677c993217455e777382c) put T95a.1 before it. T95b takes T95's deliverables 4 and 5, AC4, AC5, AC8's leg rows for REQ-DX-311, REQ-DX-312 and REQ-DX-332, and AC9's MAP-MS G1 ADR (ADR-372, by the coordinator's ruling 3 for T95, `2026-12-09-T95-ruling-3.txt`, SHA256 919afeebb6053395e9dd892dd0f245bbcf551100e8166c3a8e3c9ac69a2c215c, and its notes at T95a.1's insert, ADR-371 being T95a.1's), and, by the coordinator's ruling 2 for the T95 split (`2026-12-09-T95-split-ruling-2.txt`, SHA256 a56b1b688ef569ecb25a79b6dbaf5450740c2b5f75d2dab86c4b57449b8d311c, point 1), taken at T95a's insert, T95a's onboarding (D-T93a-2's onboarding half), with its AC and the row's close note. It keeps: the session view, a projection of the run's records through the Session, showing lineage, the world binding, parking and holds and the terminal outcome as recorded and immutable, with no rollback wording or action; the diff view in its `recorded-effects` mode over T95a's declaration, from `runs/events` and `content/read`, with base and head identity, the changed-path count, completeness that a shell write without a patch makes `incomplete`, and the current workspace refused through T95a's call map and never read, the workspace and store byte-identical before and after; the install summary of what the composition and each admission established: the recorded probe reports beside §3.7's support statement, the recorded credential mode (brokered unless the operator layer names a direct handle), each egress rule's mode and method enforcement from the broker's report (the npm registry preset a GET and HEAD route; a tunnel never read-only, and a GET and HEAD rule held only over a tunnel shown as the typed refusal `egress.checkEnforceability` gives it; the code-host preset refused), and the deployment's health, through a health read this ticket adds to `ReferenceEngine`; and the onboarding, asking through an injected answer port for the test argv, bound through `bindCodingTask` into the verified task, or presenting the conversation definition as unverified, its answer reaching the run as its `verification` through T95's `run` binding wrapped per start, which passes every other launch through unchanged, each run carrying its label, a verified start without argv refused `config_invalid` before admission, and the wrapper never sending a coding start without a test command, which `sdk` answers `outcome-unknown` and which holds that engine's live-run slot. Every fixture run is a run of T95a.1's composed world (ADR-371), extended only where a case needs it: each start and restart goes through the world's start, which supplies the imported fake key again, and a case drains and restarts around the one live run's slot, which no Session read shows. `reference-agent` reaches every part through `sdk` only, with T95's two peers, `sdk` and `contracts` (ADR-369), and T95a.1's `testkit` dev edge, and adds none; no other package moves, and `pnpm-lock.yaml` is unmoved. About 850 at the earlier prices, about 1,870 at 2.2 times and about 2,380 at 2.8 times (T95a's D1 landed at about 2.8 times, T95a.1 at about 1.54 times over the whole), with the worker's checkpoint after the session view and the onboarding (about 935 at 2.2 times, stopping past about 1,006), and the install summary as the named move, to T95c, taken only by the coordinator. ADR-372. T95b stamps REQ-DX-311, REQ-DX-312 and REQ-DX-332, kept at T95 in the index, so their three reqindex warnings fall on T95b's file. T95c (row 96c) follows, inserted at this ticket's close. T96's contract, D-T95-1 and D-T93a-2 take the coordinator's notes at this insert. Reviewed in fresh contexts in 2 rounds (`docs/planning/reviews/2026-12-10_insert-T95b/`). The coordinator's rulings 1 and 2 for T95b (2026-12-10; `docs/planning/work/_coordinator/2026-12-10-T95b-ruling-1.txt`, SHA256 fce81a6d1b4b34ef2509196c37a3ad232c7183f5f52600cd67145273af8b16b9, and `2026-12-10-T95b-ruling-2.txt`, SHA256 d1d825be1c349aa6e580337979e6b61249759753ba33721413d30a93d620401e, gitignored work files) applied review 1's 20 and review 2's 13 replacements word for word, and route a landed `sdk` defect review 1 found to a fix insert, FIX.3, planned before T96: a throw on the composed engine's launch, resume or parked-cancel path after its live-run slot is claimed leaks the slot and any broker it connected. Its row, D-T95a.1-2, is opened at this insert.
- 2026-12-10T07:30:39Z — inserted T95c (`096c_T95c__packaging-and-release-admission.md`) after T95b and before FIX.3 (planned) and T96, at chain row 96c, the last of T95's three run-time inserts by the coordinator's ruling 1 for T95 (2026-12-09; `docs/planning/work/_coordinator/2026-12-09-T95-ruling-1.txt`, SHA256 ac3884a582a67ecc5ad12850649008ad1d6fe87c325255e4356e051682a632e3, a gitignored work file), drafted under the split's drafter START (`2026-12-09-T95-split-drafter-start.txt`, SHA256 fd6055ed9665c9a0dce96d36ab3916abf56dee465f6274f19949c8995857030a), with its tooling test and terminal matrix settled by the coordinator's ruling 1 for the T95 split (`2026-12-09-T95-split-ruling-1.txt`, SHA256 d6a55b99f9c8f5f6dd24ad24187e2389f710935f415e874f799a13aeb10dc2d5, point 2) and its sidecar check by the coordinator's ruling 2 for the T95 split (`2026-12-09-T95-split-ruling-2.txt`, SHA256 a56b1b688ef569ecb25a79b6dbaf5450740c2b5f75d2dab86c4b57449b8d311c, point 3), and revised at T95b's close under the coordinator's revision START (`2026-12-10-T95c-revision-start.txt`, SHA256 253273bfa7fcd6d11435db411d28dacd08aff37563d9ce6d3dcec4c62da6f343), where T95b's named move (its install summary, to this ticket) was not taken. T95c takes T95's deliverable 6, AC6 and AC8's leg rows for REQ-DX-309 and REQ-DX-328, with the moved-items row's flip (ADR-373, by the coordinator's ruling 3 for T95, `2026-12-09-T95-ruling-3.txt`, SHA256 919afeebb6053395e9dd892dd0f245bbcf551100e8166c3a8e3c9ac69a2c215c, ADR-371 being T95a.1's and ADR-372 T95b's). It keeps: the manifest's Node floor (`sdk`'s, `>=24.15.0`) and `files` as T95 set them, no dependency added (T95's two peers, `sdk` and `contracts`, ADR-369, and T95a.1's `testkit` dev edge); one immutable target manifest with its own digest, naming the version, the shipped definitions with their plan digests read from the compiled entries, the protocol revision, the targets of `tooling/pack/targets.json` and §3.7, the dependency and helper manifest (workspace packages by name, third-party packages by version and integrity, the sidecar named as a helper whose check is the supervisor's start), `kek-file` custody and the supported terminal cells; a typed preflight that refuses, before the composition starts, a Node below the floor, an unsupported host, a missing helper, another custody provider or a tampered manifest, and repairs nothing; the packed box in T85a's form, started from the box under a network denial that blocks and records, with no attempt; the box without `sdk`'s `child/sidecar.mjs` answered by the supervisor's registered refusal before the store or the engine starts, with nothing fetched, installed or substituted and every child the start made reaped; a `partial` and a `none` probe over T95a.1's composed world, with T95b's options, refused at admission `enforcement_unavailable` with no command run; release admission over the exact runtime closure of the packed tarballs, each `link:` followed to its importer, through `tooling/admission`'s own `buildClosure`, `checkClosure` and `releaseGate`, under the accepted policy, read at fixture level as the committed policy with only its signature key replaced by a per-run fixture key, the unaltered policy refusing the same readings (the coordinator's ruling 1 for T95c, `2026-12-10-T95c-ruling-1.txt`, SHA256 a83322be01194e0adf6ae2d01d9b18ad2f196d187c4664b659b4208b18963094, point 3), and the C0 terminal matrix (plain and headless on the two targets, every assistive-technology cell listed and none claimed), on fixture bundles since the real evidence is T106's, in one tooling test; and the moved-items row flipped under the date rule with its accounting, or noted for the coordinator's flip where the row already holds the close's date. No case or committed record pins what FIX.3's planned `sdk` patch moves: `sdk`'s exact version, a packed tarball's name, bytes or digest, or a digest over `sdk`'s built files. No other package moves, and `pnpm-lock.yaml` is unmoved. About 470 at the earlier prices, about 1,034 at 2.2 times and about 1,316 at 2.8 times (T95a's D1 landed at about 2.8 times, T95a.1 at about 1.54 times and T95b at about 1.58 times over the whole), with the worker's checkpoint after packaging and its preflight and sandbox cases (about 462 at 2.2 times, stopping past about 899), and no named move, since nothing moves past T96. ADR-373. T95c stamps REQ-DX-309 and REQ-DX-328, kept at T95 in the index, so their two reqindex warnings fall on T95c's file. FIX.3 (row 96c), the fix insert for the composed engine's slot leak (D-T95a.1-2), follows, inserted at this ticket's close, then T96. T96's and T99's contracts and D-T95-1 take the coordinator's notes at this insert. Reviewed in fresh contexts in 2 rounds (`docs/planning/reviews/2026-12-10_insert-T95c/`). The coordinator's rulings 1 and 2 for T95c (2026-12-10; `docs/planning/work/_coordinator/2026-12-10-T95c-ruling-1.txt`, SHA256 a83322be01194e0adf6ae2d01d9b18ad2f196d187c4664b659b4208b18963094, and `2026-12-10-T95c-ruling-2.txt`, SHA256 1591f5f86274af42aba06efbdd2dc71a86d2c7fd16b7a04c78ea53a56e3e5afa, gitignored work files) applied review 1's 24 and review 2's 24 replacements word for word.
- 2026-12-10T08:55:33Z — inserted FIX.3 (`096c_FIX.3__slot-release-and-typed-refusals.md`) after T95c and before T96, at chain row 96c, a fix the coordinator routed under the operator's delegation, not one of T95's run-time inserts. Review 1 of T95b (its finding 1) found a landed `sdk` defect outside T95b's scope, which the coordinator confirmed at T95a.1's close (80bf339a). The coordinator's ruling 1 for T95b (`docs/planning/work/_coordinator/2026-12-10-T95b-ruling-1.txt`, SHA256 fce81a6d1b4b34ef2509196c37a3ad232c7183f5f52600cd67145273af8b16b9, point 2; a gitignored work file) routed it here as D-T95a.1-2, opened at T95b's insert. Review 2 of T95b (its finding 6) widened it, and the coordinator's ruling 2 for T95b (`docs/planning/work/_coordinator/2026-12-10-T95b-ruling-2.txt`, SHA256 d1d825be1c349aa6e580337979e6b61249759753ba33721413d30a93d620401e, points 2 and 3, with its erratum `2026-12-10-T95b-ruling-2-erratum.txt`, SHA256 dd982c3bc5f419b951d7cf768a97f86e8d36c8b7b0f7c720b72efbcd5ed8a049) gave FIX.3 the composed engine's three claiming paths, all in `sdk`. The launch, the resume and the parked cancel each released the engine's one live-run slot only on an answer, so a throw after the claim kept it, and left the run's broker open, and that engine then refused every later start and resume `run_limit_reached`. Three constructions in `buildRun` threw a client's request rather than answering it: a coding start without `verification`, a conversation definition given one, and a test-command config outside its schema. The kernel answered each `outcome-unknown`, `handler_fault`, though nothing was appended. FIX.3 answers those constructions' refusals as the build's `err`, so the landed paths close the broker and free the slot and the Session answers `refused-before-mutation`, `config_invalid` with the path, appending nothing. On a throw after the claim, each path releases the slot, closes the broker it connected, releases the parked cancel's taken lease, and holds no failed resume's handle, so the same engine then starts a run. The answer after a throw stays `outcome-unknown` (`handler_fault`); no check is relaxed and no fallback is added. `sdk` moves to 0.17.4, a patch, inside `reference-agent`'s `^0.17.0` (ADR-340 decision 11's rule), with the lockfile and every other package unmoved; no `@heniochos` package has been published. No landed assertion changes. About 287 at the earlier prices, about 632 at 2.2 times, with the worker's checkpoint after the `src` (about 194 at 2.2 times, stopping past about 618), and the parked cancel's lease the named cut. ADR-374, citing ADR-311 and ADR-371 decisions 1 and 9 without amending them. FIX.3 stamps REQ-DX-126, REQ-POS-316 and REQ-PLAT-323 as parts, kept at T2, T77 and T85 in the index, so its three reqindex warnings fall on FIX.3's file. D-T95a.1-2 takes the coordinator's note at the insert and flips DONE at the close where met; D-FIX.3-1 (REC.2) opens at the close. Its contract came from a scoped decompose-spec mode=extend and was reviewed in fresh contexts, in 2 rounds; the reviews are in `docs/planning/reviews/2026-12-10_insert-FIX.3/`. The coordinator's rulings 1 and 2 for FIX.3 (2026-12-10; `docs/planning/work/_coordinator/2026-12-10-FIX.3-ruling-1.txt`, SHA256 b2874c5d4d2e0bca65a1049cbd62cf03799cdc0f2619262b6df2729db2dacbb7, and `2026-12-10-FIX.3-ruling-2.txt`, SHA256 180302dd03c5434ad9a313c85d8f895a22d67a59cab99830ad108df9437fedd3, gitignored work files) applied review 1's 23 and review 2's 15 replacements word for word. At the insert the coordinator added T95c's two statements of the throw to the contract's consumers, by ruling 1 for T95c, point 4. The next ticket is T96.
- 2026-12-10T13:26:10Z — inserted T96a (`097a_T96a__headless-run-path.md`) after T96 and before T96b (planned) and T97, at chain row 97a, the first of T96's two run-time inserts by the coordinator's ruling 3 for T96 (2026-12-10; `docs/planning/work/_coordinator/2026-12-10-T96-ruling-3.txt`, SHA256 5df3a53a7eca422de3c9918538b167a69e605648fb8e7aa8789279a1d3d5d4e5, a gitignored work file), which amends the coordinator's ruling 2 for T96 (`2026-12-10-T96-ruling-2.txt`, SHA256 7d224f15802c2a774b940316457a2e89edd23c1990c496f38f7a0dcfaf781a51): T96's second plan check measured its deliverables 1 and 3 at about 2.7 times their raw prices, so T96 closed at the request and the exit table (ADR-375; PR #178, at 1,046 measured lines, about 2.9 times their raw prices), and the rest went to two inserts in dependency order. T96a takes T96's deliverable 2 and the wiring, with D-T93a-2's refusal and flip, AC2, AC8's INJ-01r branch and AC7's rows for REQ-DX-318 and REQ-DX-333. It keeps: the client's entry in U2's `runHeadless` form, reading the command line and its one input through T96's `readInvocation` and touching no process member; the start through T95b's onboarding over a Session wrapper that gives the prompt as the start's task, a retry under the same operation id answered as a replay; ADR-375's hand-offs, by the coordinator's ruling 2 for the T96 split (2026-12-10; `docs/planning/work/_coordinator/2026-12-10-T96-split-ruling-2.txt`, SHA256 5cb6a1687331a845b3bb070bc90e0aed8817cd0967ec5bc64a93ea85a442c450, point 5): the start reply's class kept, an `outcome-unknown` start exiting 8, never 3, a throwing reader exiting 2, and a verified start's onboarding task given by the embedder; the headless flow's declarations in an entry beside `FLOWS` (point 3); a verified start with no test argv refused before admission, `config_invalid` at `["config"]`, exit 2; `heniochos/cli-output@1` in JSON and JSONL, its eight kinds as data and the five output classes each in its own kind; the 1 MiB record and 64 KiB chunk bounds, a bounded queue with backpressure, deltas coalesced with a count, bounded attachment counts and presentation cache; observation by cursor over `runs/events` woken by `runs/subscribe`, deduplicated, resuming from the cursor or writing a `resync`, committed facts never dropped; `run wait` and `run inspect` with T95b's conversation view, `CliResult.view` narrowed to it; and, until T96b, no plaintext export, no `content` frame from a run and no approval answer, with no destination joined (the coordinator's ruling 1 for the T96 split, 2026-12-10, `docs/planning/work/_coordinator/2026-12-10-T96-split-ruling-1.txt`, SHA256 976a376b539bc7e168dcf0058118add0a439f000777185bc9dd3091b00692e8e, point 1; drafted under the coordinator's drafter START, `2026-12-10-T96a-drafter-start.txt`, SHA256 a3f8bd3b69c6a6e6cb9f0985e3eeba27ee1159ce49b8ee5ff0decc558928cd5f). The exit table stays T96's, and no row is added. No other package moves. About 520 at the earlier prices, about 1,508 at 2.9 times, T96's landed rate and the stop price, and about 1,144 at 2.2 times, with the worker's checkpoint after the start path and the framing (about 870 at 2.9 times, stopping past about 1,462 measured), and no named move. ADR-376. T96a stamps REQ-DX-318 and REQ-DX-333, kept at T96 in the index, so their two reqindex warnings fall on T96a's file. T96b (row 97b), the live controls and gates, follows, inserted at this ticket's close, then T97. T96's, T100's and T101's contracts, D-T96-1 and D-T93a-2 take the coordinator's notes at this insert. Reviewed in fresh contexts in 2 rounds (`docs/planning/reviews/2026-12-10_insert-T96a/`). The coordinator's rulings 1 to 4 for the T96 split (2026-12-10; `docs/planning/work/_coordinator/2026-12-10-T96-split-ruling-1.txt` to `-ruling-4.txt`, SHA256 976a376b539bc7e168dcf0058118add0a439f000777185bc9dd3091b00692e8e, 5cb6a1687331a845b3bb070bc90e0aed8817cd0967ec5bc64a93ea85a442c450, 1902a604893fd30681117865e1242887c62ea744f03c53d95b54687a9c76e6a7 and eb2c66283ee55a5d43bdfc3b6a9e8ccd855b69fa8af27b2754d0cd2acf5e7b9e, gitignored work files) settled the drafter's points, applied review 1's 41 and review 2's 11 replacements word for word, set the prices at 2.9 times raw, and re-price T96b at this ticket's close.
- 2026-12-10T21:01:05Z — inserted T96b (`097b_T96b__live-controls-and-gates.md`) after T96a and before T96c (planned) and T97, at chain row 97b, the second of T96's three run-time inserts by the coordinator's ruling 3 for T96 (2026-12-10; `docs/planning/work/_coordinator/2026-12-10-T96-ruling-3.txt`, SHA256 5df3a53a7eca422de3c9918538b167a69e605648fb8e7aa8789279a1d3d5d4e5, a gitignored work file), drafted with T96a and revised at T96a's close. The coordinator's ruling 5 for the T96 split (2026-12-10; `docs/planning/work/_coordinator/2026-12-10-T96-split-ruling-5.txt`, SHA256 6863b320eb5c1a7dc155c1ba22a177cef4f301cf2edf1fba3fbd4c6da1abe76b) re-priced T96b at T96a's measured rate (1,756 lines against 520 raw, about 3.4 times), which put it past its budget, and moved its `presentation@1` gate, with the destination's join, and its byte scan to T96c, at chain row 97c, inserted at T96b's close. T96b takes T96's deliverable 4, deliverable 5's unattended deny and long-wait check, AC4, AC5's deny and long-wait clauses, AC8's INJ-10i branch, AC7's rows for REQ-DX-320 and -321, and D-T62-2's clause naming the headless renderer. The coordinator's ruling 1 for the T96 split (2026-12-10; `docs/planning/work/_coordinator/2026-12-10-T96-split-ruling-1.txt`, SHA256 976a376b539bc7e168dcf0058118add0a439f000777185bc9dd3091b00692e8e) refused every long wait with no request member and shipped no `bin`, T96b's close opening a row owed to T100 and a REC.2 row, and its ruling 2 for the T96 split (`docs/planning/work/_coordinator/2026-12-10-T96-split-ruling-2.txt`, SHA256 5cb6a1687331a845b3bb070bc90e0aed8817cd0967ec5bc64a93ea85a442c450) gave it the extension of T96a's `HEADLESS_FLOWS` and an envelope member beside the compiled definitions; drafted under the coordinator's drafter START (`2026-12-10-T96a-drafter-start.txt`, SHA256 a3f8bd3b69c6a6e6cb9f0985e3eeba27ee1159ce49b8ee5ff0decc558928cd5f). It keeps: one dispatcher per invocation joined to T96a's `runHeadless`, its triggers bound by the embedder, with an abort of T96a's observation; SIGINT and SIGTERM requesting `runs/cancel` once and reconciling within a drain bound on the injected clock, then draining the engine through `close(deadline)`, the result recording what the records show and exiting 130 or 143, a second signal exiting at once; a broken stdout pipe and an expired `--wait-ms` never cancelling, the embedded owner draining the run to a resumable suspension and exiting 141 and 7; no record appended and no effect settled by the client; each suspended run resumed by a later invocation through the CLI, each case naming its path and a sweep-path wait reading only after the sweep's resume record (ADR-376 decision 7); child-process cases signalled by their own pid; T62's `ApprovalView` written as T96a's `approval` record, widened with its scope lines, controls, history and earliest bound and with the preview by reference only, its adapter passing testkit's `approvalViewSuite`; under `approvals: "deny"` each new approval of the client's own run answered `deny` with its binding through the engine's mediator, never `approve`, never stdin, never waited to its deadline, with the outcome shown in the record, the receipt and a stable stderr code; and every long wait refused at C0, the earliest bound read with `ledger`'s `longHitl` over the definition's resolved envelope. ADR-377 carries an "Errata to ADR-376" section with T96a's three wording corrections, and T96b corrects `src/headless.ts`' module comment. The exit table stays T96's, and no row is added. No other package moves. About 550 at the earlier prices, about 1,870 at 3.4 times, T96a's landed rate and the stop price, and about 1,595 at 2.9 times, with the worker's checkpoint after the dispatcher (about 1,139 at 3.4 times, stopping past about 1,369 measured), and no named move. ADR-377. T96b stamps REQ-DX-320 and -321, kept at T96 in the index, so their two reqindex warnings fall on T96b's file. T96c follows, then T97. T96's, T96a's, T100's, T101's, T105's, T110's and T115's contracts, D-T96-1, D-T62-2 and D-T74-2 take the coordinator's notes at this insert. Reviewed in fresh contexts in 3 rounds (`docs/planning/reviews/2026-12-10_insert-T96b/`). The coordinator's rulings 5 and 6 for the T96 split (2026-12-10; `docs/planning/work/_coordinator/2026-12-10-T96-split-ruling-5.txt` and `-ruling-6.txt`, SHA256 6863b320eb5c1a7dc155c1ba22a177cef4f301cf2edf1fba3fbd4c6da1abe76b and ac801861770066994fcaca0ad6a77ef95f5848b294052fb31868854def161fe2, gitignored work files) re-priced T96b at T96a's measured rate, moved its gate and byte scan to T96c, applied review 3's 15 replacements word for word with two of the coordinator's (the observation's continuation past an answered approval, as a REC.2 reading), and settled review 3's points; T96b's first two review rounds are those of T96a's insert, under rulings 1 to 4 for the split.
- 2026-12-10T23:18:01Z — inserted T96c (`097c_T96c__presentation-gate-and-byte-scan.md`) after T96b and before T97, at chain row 97c, the third and last of T96's run-time inserts. The coordinator's ruling 3 for T96 (2026-12-10; `docs/planning/work/_coordinator/2026-12-10-T96-ruling-3.txt`, SHA256 5df3a53a7eca422de3c9918538b167a69e605648fb8e7aa8789279a1d3d5d4e5, a gitignored work file) split T96 at its run path into T96a and T96b; its ruling 5 for the T96 split (2026-12-10; `docs/planning/work/_coordinator/2026-12-10-T96-split-ruling-5.txt`, SHA256 6863b320eb5c1a7dc155c1ba22a177cef4f301cf2edf1fba3fbd4c6da1abe76b) re-priced T96b at T96a's measured rate (about 3.4 times raw), past its budget, and moved T96b's parts 4 and 5 here, inserted at T96b's close. Drafted at T96a's close with T96b's revision under the coordinator's drafter START (`2026-12-10-T96a-drafter-start.txt`, SHA256 a3f8bd3b69c6a6e6cb9f0985e3eeba27ee1159ce49b8ee5ff0decc558928cd5f), reviewed with it, and re-anchored at T96b's close (PR #180, close 60189232) by the coordinator's ruling 6 for the T96 split (`docs/planning/work/_coordinator/2026-12-10-T96-split-ruling-6.txt`, SHA256 ac801861770066994fcaca0ad6a77ef95f5848b294052fb31868854def161fe2, point 5), whose ruling 7 (`docs/planning/work/_coordinator/2026-12-10-T96-split-ruling-7.txt`, SHA256 2e8b8a27361ab779148efb4c9742dbc419a9f1d3cbdd8e9011cc5d98aa2cc950) accepted the re-anchor and added the JSON framing's rule, and whose ruling 8 (`docs/planning/work/_coordinator/2026-12-10-T96-split-ruling-8.txt`, SHA256 02b9e6f3c6b53d0d2a955e69783c1cc0ed3e0bce174e3412bcdbabe4ac79fb27) applied review 4. T96c takes T96's deliverable 5's `presentation@1` gate with its destination's join (the coordinator's ruling 1 for the T96 split, `docs/planning/work/_coordinator/2026-12-10-T96-split-ruling-1.txt`, SHA256 976a376b539bc7e168dcf0058118add0a439f000777185bc9dd3091b00692e8e, point 1), deliverable 6, AC5's gate clause, AC6, and AC7's rows for REQ-DX-315 and -316, with D-T96-1's flip. It keeps: one `presentation@1` destination joined through `createReferenceEngine`'s `createComposition` binding as `LiveCoreDeps.exports`, its `deliver` holding each chunk in a bounded buffer and writing nothing; under `content: "plaintext"`, after the terminal record and before the drain, a `content/export` of the result's references with `plaintext: true`, the plan document left out; T96a's `content` records written from the buffer only after the export answered `success` with its decision recorded and its receipt in T96a's presentation cache, and none on a refused, unknown or revoked export, a buffer past its bound or bytes that are not UTF-8, nor after T96b's dispatcher has a stop, a stop while the gate writes leaving no later chunk of that export written; no export under `--format json`, whose result keeps references; the `hello` record saying the request's mode; `content/export` declared in `HEADLESS_FLOWS`; T96a's plaintext-mode case changed with the gate; and the byte scan after a completed, a plaintext-gated, a signalled and a broken-pipe run finding no canary in the client's paths or the store's files. No other package moves. About 175 at the earlier prices, about 595 at 3.4 times, the stop price (T96a landed at about 3.4 times its raw price, T96b at about 3.0), and about 508 at 2.9 times, with no checkpoint. ADR-378. T96c stamps REQ-DX-315 and -316, kept at T96 in the index, so their two reqindex warnings fall on T96c's file. T97 follows. T101's and T115's contracts and D-T96-1 take the coordinator's notes at this insert. Reviewed in fresh contexts in 4 rounds (`docs/planning/reviews/2026-12-10_insert-T96c/`). The coordinator's rulings 6, 7 and 8 for the T96 split (2026-12-10; `docs/planning/work/_coordinator/2026-12-10-T96-split-ruling-6.txt`, `-ruling-7.txt` and `-ruling-8.txt`, SHA256 ac801861770066994fcaca0ad6a77ef95f5848b294052fb31868854def161fe2, 2e8b8a27361ab779148efb4c9742dbc419a9f1d3cbdd8e9011cc5d98aa2cc950 and 02b9e6f3c6b53d0d2a955e69783c1cc0ed3e0bce174e3412bcdbabe4ac79fb27, gitignored work files) re-anchored T96c at T96b's close, ruled plaintext under JSON framing to references only, applied review 4's 17 replacements (two changed by ruling 8) and settled its two points with a kind-D row for REC.2 (D-T96c-3) and a refused export's exit; T96c's first three review rounds are those of T96a's and T96b's inserts.
- 2026-12-11T04:04:28Z — inserted T97a (`098a_T97a__s1-probes-and-nft5.md`) after T97 and before T98, at chain row 98a, the first of T97's four run-time inserts. T97's plan check (`docs/planning/work/BUILD/returns/T97-plan-check-1.md`, SHA256 014ca97f8a9ac731fa4574462ea4cae60229d7a76c28450ae7bb69b1bdbb2edf, a gitignored work file) priced T97 at about 1,633 raw (about 5,550 at 3.4 times) against its 950-line budget read at up to 1.75 times (about 1,660). The coordinator's ruling 1 for T97 (2026-12-11; `docs/planning/work/_coordinator/2026-12-11-T97-ruling-1.txt`, SHA256 230fea0675d2a33fd63c2a912570dd5fe7be7c04770586a249e19416d7a8887f) kept at T97 the `egress` kit, its `startEgressBroker` example and docs page, and the sandbox kit's S2–S4 over the macOS backend, and moved the rest to three run-time inserts, each inserted at its predecessor's close: T97a (row 98a), T97b (98b) and T97c (98c); its ruling 1 for the T97 split (2026-12-11; `docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-1.txt`, SHA256 493ec3f8600b332f5534fe01b21533cf6617f1396a94193e34e5d85f7ec26579, point 3) split T97c into T97c (98c, the census scanner) and T97c.1 (98c after T97c, the census run). Drafted at 810591cb while T97 built, under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-11-T97-split-drafter-start.txt`, SHA256 20a87cf7d071b248da5dec960a597926c2a61a44b78cb20b09888115226f8db1), reviewed, revised by the coordinator's ruling 2 for the T97 split (`docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-2.txt`, SHA256 8ed4e5c4c7e5725f7f5f18e4cc28c227131c21fadf554c01a833507189b1d382), and re-anchored at T97's close (84c5065b). T97a takes T97's deliverable 1, AC1, AC5's row for REQ-SEC-113 and D-T46-8's S6 hook (ruling 1, points 1 and 6): the five S1 probes on the composition's per-run real sandbox, in the one real-backend file of ADR-345, each with its working control and allowed counterpart; per-spawn start-up overhead at N ≥ 20 on T20's timing record, committed at `docs/build/reports/T97a-nft5-macos.json` for T99's NFT-5, with load and swap and no verdict; and the sandbox kit's `live` scenarios. No package source or version moves. About 400 raw: about 1,360 at 3.4 times, 1,160 at 2.9, and about 960 at 2.4 times, the high end of the comparable landed rates (about 3,135 at T96c's case rate, the risk its checkpoint guards), with a checkpoint after the probes at about 750 measured lines. ADR-380. T97a stamps REQ-SEC-113, which the index keeps at T97 (one reqindex warning). T97's, T99's, T102's and T104's contracts and D-T97-1 take the coordinator's notes at this insert, and the LEDGER an OPEN FINDING on the route hand-off (the coordinator's ruling 1 for the T97 split, 2026-12-11, `docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-1.txt`, SHA256 493ec3f8600b332f5534fe01b21533cf6617f1396a94193e34e5d85f7ec26579, point 1). Next: T97a, then T97b, T97c and T97c.1, then T98. Reviewed in fresh contexts in 2 rounds (`docs/planning/reviews/2026-12-11_insert-T97a/`). The coordinator's rulings 3 and 4 for the T97 split (2026-12-11; `docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-3.txt` and `-ruling-4.txt`, SHA256 550c3114fffc061edcb55c71bdccceeb6596e2092372e09623ebe6e4bf895b35 and 32283b0a1d06982fa8b774217552144c310ac9aed1e23be47c5e665940976e42, gitignored work files) kept T97a whole at the 3.4-times price, about 1,360 (T97 landed at about 2.2 times and the comparable landed tickets at about 1.13 to 2.35), with its checkpoint after the probes at about 750, and applied review 2's 12 replacements: ADR-258's retry in the S6 scenarios, `live.ts`' imports as krn-221's S1 admits them, and the world's imported tool key for probe 4.
- 2026-12-11T05:45:32Z — inserted T97b (`098b_T97b__broker-probe-set.md`) after T97a and before T98, at chain row 98b, the second of T97's four run-time inserts. The coordinator's ruling 1 for T97 (2026-12-11; `docs/planning/work/_coordinator/2026-12-11-T97-ruling-1.txt`, SHA256 230fea0675d2a33fd63c2a912570dd5fe7be7c04770586a249e19416d7a8887f, a gitignored work file) split T97 at its kits and moved its probes, measurements and census to three inserts, each inserted at its predecessor's close; T97a (row 98a) is the first, and its ruling 1 for the T97 split (2026-12-11; `docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-1.txt`, SHA256 493ec3f8600b332f5534fe01b21533cf6617f1396a94193e34e5d85f7ec26579, point 3) split the third into T97c and T97c.1. Drafted at 810591cb with T97a's draft under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-11-T97-split-drafter-start.txt`, SHA256 20a87cf7d071b248da5dec960a597926c2a61a44b78cb20b09888115226f8db1), reviewed, revised by the coordinator's rulings 2 and 4 for the T97 split (`docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-2.txt` and `-ruling-4.txt`, SHA256 8ed4e5c4c7e5725f7f5f18e4cc28c227131c21fadf554c01a833507189b1d382 and 32283b0a1d06982fa8b774217552144c310ac9aed1e23be47c5e665940976e42), and re-anchored at T97a's close (264fc1ee). T97b takes T97's deliverable 2, AC2 and AC5's HOST-05c row for REQ-SEC-446 (ruling 1, point 1), with D-T94m-1's reading 7 for its gate-refusal probe (point 6): the request-shape probes over the composed build's sidecar and broker in `sdk`'s suite, each to its exact typed outcome; the keystore read, the direct connect and broker death's direct leg on the real backend, in the one real-backend file of ADR-345, with T97a's route hand-off and ADR-258's retry in T97a's form; and per-request overhead on T20's timing record, committed at `docs/build/reports/T97b-broker-overhead-macos.json` in T97a's report form against S4's macOS reference, with load and swap and no verdict. No package source or version moves. About 455 raw: about 1,547 at 3.4 times, 1,320 at 2.9, and about 1,023 at the measured rates of T97a's file classes and the comparable landed tickets (the coordinator's ruling 3 for the T97 split, 2026-12-11, `docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-3.txt`, SHA256 550c3114fffc061edcb55c71bdccceeb6596e2092372e09623ebe6e4bf895b35, point 2; about 3,533 at T96c's case rate, the risk its checkpoint guards), with a checkpoint after the request-shape probes at about 1,060 measured lines. ADR-381. T97b stamps REQ-SEC-446, which the index keeps at T97 (one reqindex warning). T104's contract and D-T97-1 take the coordinator's notes at this insert. Next: T97b, then T97c and T97c.1, then T98. Reviewed in fresh contexts in 3 rounds (`docs/planning/reviews/2026-12-11_insert-T97b/`). The coordinator's ruling 5 for the T97 split (2026-12-11; `docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-5.txt`, SHA256 a5858065fbd68e741210699e53206dc5c51b1435ddabbc185578a6baf10edf6e, a gitignored work file) applied review 3's 13 replacements, which put broker death's kill inside the leg's own dispatch, after its mint and before its command, and made exit 7 alone never pass the through-broker leg. It also gave AC1 and the security cases one mutant set, adding the route token check and route judging, and raised the price to about 470 raw (about 1,600 at 3.4 times, about 1,055 at the measured rates).
- 2026-12-11T07:16:11Z — inserted T97c (`098c_T97c__census-scanner.md`) after T97b and before T98, at chain row 98c, the third of T97's four run-time inserts. The coordinator's ruling 1 for T97 (2026-12-11; `docs/planning/work/_coordinator/2026-12-11-T97-ruling-1.txt`, SHA256 230fea0675d2a33fd63c2a912570dd5fe7be7c04770586a249e19416d7a8887f, a gitignored work file) split T97 at its kits and moved its probes, measurements and census to three inserts, each inserted at its predecessor's close, allowing the census to split again; its ruling 1 for the T97 split (2026-12-11; `docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-1.txt`, SHA256 493ec3f8600b332f5534fe01b21533cf6617f1396a94193e34e5d85f7ec26579, point 3) split the census, priced past its budget whole (about 1,904 at 3.4 times), at the drafter's seam into this ticket and T97c.1 (98c after T97c). Drafted at 810591cb under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-11-T97-split-drafter-start.txt`, SHA256 20a87cf7d071b248da5dec960a597926c2a61a44b78cb20b09888115226f8db1), split into its own contract by its ruling 2 for the T97 split (`docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-2.txt`, SHA256 8ed4e5c4c7e5725f7f5f18e4cc28c227131c21fadf554c01a833507189b1d382, point 2), reviewed, and re-anchored at T97b's close (81ac8372). T97c takes T97's deliverable 3's scanner and AC3's seeded-leak clause: a tooling census scanner, `tooling/scan/secret-census.mjs`, over S4 §6's seven sinks, with T72's store scan and T94n.6a's record passes rebuilt in its form, reporting locations only, with its own command for T97c.1 and T104; and one seeded leak found in each sink kind, Host included at the scanner only (ruling 1 for the T97 split, point 6). It joins no LV-11 entry, opens no row, and no package source or version moves. About 240 raw: about 816 at 3.4 times, 696 at 2.9, and about 635 at the measured rates of T97a's script and record checks (ruling 1 for the T97 split, point 8; about 1,334 at T96c's case rate, the risk its checkpoint guards), with a checkpoint after the byte and file passes at about 1,110 measured lines. ADR-382, citing SD-103, which T97c.1's ADR-383 records. T97c stamps REQ-SEC-445 as a part, which the index keeps at T97 (one reqindex warning). D-T97-1 takes the coordinator's note at this insert. Next: T97c, then T97c.1, then T98. Reviewed in fresh contexts in 2 rounds (`docs/planning/reviews/2026-12-11_insert-T97c/`).
- 2026-12-11T08:26:43Z — inserted T97c.1 (`098c_T97c.1__census-run.md`) after T97c and before T98, at chain row 98c, the last of T97's four run-time inserts and the census's second part. The coordinator's ruling 1 for T97 (2026-12-11; `docs/planning/work/_coordinator/2026-12-11-T97-ruling-1.txt`, SHA256 230fea0675d2a33fd63c2a912570dd5fe7be7c04770586a249e19416d7a8887f, a gitignored work file) moved T97's census to the last of three inserts and allowed it to split again; its ruling 1 for the T97 split (2026-12-11; `docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-1.txt`, SHA256 493ec3f8600b332f5534fe01b21533cf6617f1396a94193e34e5d85f7ec26579, points 3, 4 and 6) split the census, priced past its budget whole (about 1,904 at 3.4 times), into T97c (the scanner, 98c) and this ticket, inserted at T97c's close. Drafted at 810591cb under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-11-T97-split-drafter-start.txt`, SHA256 20a87cf7d071b248da5dec960a597926c2a61a44b78cb20b09888115226f8db1), split into its own contract by its ruling 2 for the T97 split (`docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-2.txt`, SHA256 8ed4e5c4c7e5725f7f5f18e4cc28c227131c21fadf554c01a833507189b1d382, point 2), reviewed, and re-anchored at T97c's close (4fe871ea). T97c.1 takes T97's deliverable 3's C0 run, AC3's census clauses, AC5's row for REQ-SEC-445 and AC6 (SD-103's ADR), with the flip of D-T97-1: a fixture run on the composed build with each class C0 binds bound, the others' refusals recorded and key material scanned, every C0 path of S4 §6 exercised (rows 1 to 17, 19, 21, 24 and 26 to 28), rows 3 to 5, 7 and 14 on the real backend in the one real-backend file of ADR-345 with the route handed over at the case's wrap, test-only; T97c's scanner command (ADR-382) finding no secret value, its census on disk and its secrets on standard input only; residual rows 11, 13 and 15 listed, and C1 rows 18, 20, 22, 23 and 25 out of scope; the C0 path subset by tier (gap MAP-MC G8), with no C0 path reaching Host. No package source or version moves. About 360 raw with the residual census of ruling 6 for the T97 split: about 1,224 at 3.4 times, 1,044 at 2.9, and about 784 at the measured rates of T97b's cases and real-backend probes (ruling 1 for the T97 split, point 8), with a checkpoint after the fixture-backend run at about 1,140 measured lines. ADR-383, owning SD-103. T97c.1 stamps REQ-SEC-445, which the index keeps at T97 (one reqindex warning). T104's contract and D-T97-1 take the coordinator's notes at this insert. Next: T97c.1, then T98. Reviewed in fresh contexts in 2 rounds (`docs/planning/reviews/2026-12-11_insert-T97c.1/`). Ruling 6 for the T97 split (`docs/planning/reviews/2026-12-11_insert-T97c.1/ruling-6.txt`) runs rows 11 and 13 in a residual census of their own, whose finds are pinned and recorded.
- 2026-12-12T07:12:41Z — inserted T98a (`099a_T98a__standalone-witnesses.md`) after T98 and before T99, at chain row 99a, T98's run-time insert. The coordinator's ruling 1 for T98 (2026-12-12; `docs/planning/work/_coordinator/2026-12-12-T98-ruling-1.txt`, SHA256 6a12b18c0079d78d527923572dbacc60bdb430eada47406ec035035f704fa2cd, a gitignored work file, points 1 and 7) accepted T98's cut, priced whole past its 1,100-line budget read at 1.75 times (about 1,925), and moved its deliverable 3 (the standalone witnesses S-HR1 and S-HR2, with their runner), AC3 and REQ-KRN-223 (its PR stamp, and its LV-09 leg row at GATE-LIVE-1 only with Amendment 1's INJ-09a, S-HR2 staying fixture-verified) to this insert, at T98's close. Drafted at 4a1dd46f while T98 built, under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-12-T98-split-drafter-start.txt`, SHA256 8a0efc81d409f49590c84de29f7c8c6d3d0bad9156f8e99c5784ee9279430737), reviewed in fresh contexts in 1 round (`docs/planning/reviews/2026-12-12_insert-T98a/`), its open points settled by the coordinator's ruling 1 for the T98 split (`docs/planning/work/_coordinator/2026-12-12-T98-split-ruling-1.txt`, SHA256 fee373a97718e01698552479d7dbc828423a387d803123aa13238935307246cc), and re-anchored at T98's close (4aed7068). The witnesses are `examples/witnesses/s-hr1.ts` and `examples/witnesses/s-hr2.ts`, not indexed, run by `tooling/test/standalone-witnesses.test.mjs` through `runInChild` with an environment each case builds, and checked by S2's module-load rule (ADR-101). No package source or version moves. About 302 raw: about 1,027 at 3.4 times, 876 at 2.9 and 967 at the measured rates; checkpoint after S-HR1 and its cases, stopping past about 1,530, with S-HR2 the named cut. ADR-385. T98's D-T98-4 routes the moved items, and T98a's close flips it. At this insert the coordinator also opens D-T97c.1-3 (kind F), a landed `sdk` defect T97c.1's census observed: the composed engine charges a content export to the last run of its erasure scope. The coordinator's ruling 1 on that observation (`docs/planning/work/_coordinator/2026-12-12-disclosure-ruling-1.txt`, SHA256 d5659c899747bfaf78e9c88ef973d502a59e75883cd8949976757a2a353a56a5) routes it to a fix insert, FIX.4, planned after T98a and before T99.
- 2026-12-12T08:28:09Z — inserted FIX.4 (`099a_FIX.4__disclosure-owner-index.md`) after T98a and before T99, at chain row 99a, a fix the coordinator routed under the operator's delegation, not one of T98's run-time inserts. T97c.1's C0 census observed a plaintext `content/export` of a completed run's results answered `success` with no item, `stopped: disclosure_budget_exhausted`, after a later start in the same conversation. A read-only diagnosis at 4a1dd46f found a landed `sdk` defect, and the coordinator's ruling 1 on the disclosure observation (2026-12-12; `docs/planning/work/_coordinator/2026-12-12-disclosure-ruling-1.txt`, SHA256 d5659c899747bfaf78e9c88ef973d502a59e75883cd8949976757a2a353a56a5, points 1 to 3; a gitignored work file) routed it here as D-T97c.1-3, opened at T98a's insert. The composed engine's owner index kept one run per erasure scope, the last to commit, and a plaintext export was charged to that run, while a conversation's runs, its children and forks, and the composed eval's scoring runs share a scope. So an open later run's account and slot were charged silently, and a start refused after its header, whose account never opened, answered `disclosure_budget_exhausted` with nothing delivered. FIX.4 keeps every run of a scope in commit order and charges a plaintext export to the first run whose committed records reference every selected item, of the caller's principal; a selection no one run captured is refused `bounds_exceeded`, and an item no run references `forbidden`, before anything is reserved or recorded. No check is relaxed and no fallback is added. The principal index, `owners`, is unchanged; its two-principal case on the composed eval path is D-FIX.4-1, opened at this insert; round 1 runs one principal per scope by configuration (T100's and T101's notes), and REC.2 rules the two-principal form. The same export delivered at 2fb3e4ef only because a later run (row 1's) was the scope's last, so the cause stands. `sdk` moves to 0.17.5, a patch, inside `reference-agent`'s `^0.17.0` (ADR-340 decision 11's rule), with the lockfile and every other package unmoved; no `@heniochos` package has been published. Only `engine-disclosure.test.ts`' three `owning` stubs change shape, their assertions unchanged. About 283 raw: about 962 at 3.4 times, 821 at 2.9 and 651 at FIX.3's measured rate, with the worker's checkpoint after the source (about 265 at 3.4 times, stopping past about 289), and AC2's child form with AC3's shared item the named cut. ADR-386, citing ADR-363 decisions 1, 5, 7 and 11 without amending them. FIX.4 stamps REQ-DX-110 as a part, kept at T94 in the index, so its one reqindex warning falls on FIX.4's file. D-T97c.1-3 takes the coordinator's note at the insert and flips DONE at the close where met; D-FIX.4-2 (REC.2) opens at the close. Drafted at 4aed7068 (T98's close) with T98a's draft as a stub, under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-12-FIX.4-drafter-start.txt`, SHA256 c0480719ba509bf70a54da846d524a4cba34ce5da410571c275b4d8315eea43c), reviewed in fresh contexts in 1 round (`docs/planning/reviews/2026-12-12_insert-FIX.4/`), its open points settled by the coordinator's ruling 1 for FIX.4 (`docs/planning/work/_coordinator/2026-12-12-FIX.4-ruling-1.txt`, SHA256 bdf4d4828be61607bd2901d3dbae6caf956dc103e2cd21d88efef5c234efb34f), which applied review 1's 22 replacements word for word, and re-anchored at T98a's close (834d2407). The next ticket is T99.
- 2026-12-12T21:11:39Z — inserted FIX.5 (`100a_FIX.5__minted-route-environment.md`) after T99 and before T100, at chain row 100a, a fix the coordinator routed under the operator's delegation, not one of T99's run-time inserts. T97a's real-backend cases found that no composed path gives a sandboxed command its broker route: `mint` answered `env` `{}`, the backend's spawn environment is the allowlist and `credentials.env` only, and `exportCredential` has no composed caller, so T97a, T97b and T97c.1 handed the route over at the case's wrap, test-only (ADR-380), and the LEDGER's OPEN FINDING of 2026-12-11 recorded the gap. A read-only diagnosis at ff77e98a placed it in landed `egress` code, and the coordinator's ruling 1 on the broker-route finding (2026-12-12; `docs/planning/work/_coordinator/2026-12-12-broker-route-ruling-1.txt`, SHA256 bd8e073e327b5b53aa057c5b58bcc10a2880d73d8008432c866bd910901048e9; a gitignored work file) routed it as option A, in `egress` only, with no `contracts` change. Its ruling 2 on the finding (`docs/planning/work/_coordinator/2026-12-12-broker-route-ruling-2.txt`, SHA256 612f1bdd5ca24ed44a9590eac8fd45c71ca45ed8a6481c01321128b5d34795fb) placed it here, after T99, which touches no route path, to land before T100, whose AC6 dry runs then use the product path, and in any case before T101. FIX.5's `mint` builds the placement's environment before `secrets.placement.minted` commits, when its loaded policy permits or asks: `HTTPS_PROXY` with the route token at the broker's loopback listener, each permitted or asked route's base URL as `HENIOCHOS_ROUTE_<N>_BASE_URL` and each bound route's placeholder as `HENIOCHOS_ROUTE_<N>_KEY`, run capabilities only; a placement with no network gets none, and a name clash is refused `config_invalid` with nothing recorded. No check is relaxed and no fallback is added; `routes`, the record and every package but `egress` are unchanged. The three landed real cases move to the product path with every predicate kept, each failing curl leg printing its masked lines (the coordinator's addition), T97b's death case first asserting that no other listener answered the dead broker's port; one new real case reads the box's environment and a credential-less route. `egress` moves to 0.6.2, a patch, inside `sdk`'s `^0.6.0` (ADR-340 decision 11's rule), with the lockfile and every other package unmoved; no `@heniochos` package has been published. About 328 raw: about 1,045 at 3.4 times, 896 at 2.9 and 632 to 801 at the measured rates (about 956 at T99's 3.1 overall), with the worker's checkpoint after the source and the fixture cases (about 588 at 3.4 times, stopping past about 591), and AC6's credential-less legs the named cut. ADR-388, citing ADR-318 decision 5 and ADR-380 decision 2 without amending them. FIX.5 stamps REQ-SEC-400 and REQ-SEC-428 as parts, kept at T60 in the index, so its two reqindex warnings fall on FIX.5's file. No `DEFERRALS.md` row changes at the insert, and none is opened for the finding; at the close the finding takes its CLOSED line, FIX.4's watched finding on T97b's death case takes a line and stays watched, five rows take notes and D-FIX.5-1 (REC.2) opens. Drafted at ff77e98a (FIX.4's insert) under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-12-FIX.5-drafter-start.txt`, SHA256 fb545e94743518dd9fb092b8884c2cfbfaae3401356b2d97c67d968790faf984) and its addition (`docs/planning/work/_coordinator/2026-12-12-FIX.5-drafter-addition-1.txt`, SHA256 73b66e1b6990dcbcc6060a0a0445803a63dbd0c341bc3ec04df6d1962a834371), reviewed in fresh contexts in 1 round (`docs/planning/reviews/2026-12-12_insert-FIX.5/`), its points settled by the coordinator's ruling 1 for FIX.5 (`docs/planning/work/_coordinator/2026-12-12-FIX.5-ruling-1.txt`, SHA256 1cb1d2a7cdcf352958d59c731ea5fef9fa8b552a7566684ccc19ac9ba9a56064), which applied review 1's 31 replacements word for word, and re-anchored at T99's close (c738b996). T99a (chain row 100b) and T99b (100c), T99's run-time inserts by the coordinator's ruling 1 for T99 (`docs/planning/work/_coordinator/2026-12-12-T99-ruling-1.txt`, SHA256 56091413991247fceb438983b6c54f5af4f8461174ccd42dbc1bc70fba7410e0), follow at FIX.5's close. The next ticket in the manifest is T100.
- 2026-12-12T22:33:10Z — inserted T99a (`100b_T99a__nft1-driver-and-caps.md`) after FIX.5 and before T100, at chain row 100b, the first of T99's two run-time inserts. The coordinator's ruling 1 for T99 (2026-12-12; `docs/planning/work/_coordinator/2026-12-12-T99-ruling-1.txt`, SHA256 56091413991247fceb438983b6c54f5af4f8461174ccd42dbc1bc70fba7410e0, a gitignored work file, points 1 and 8) accepted T99's cut at the producer/consumer seam, priced whole at about 3,030 at 3.4 times against about 1,225, kept T99's report, judgement, check and its NFT-2, NFT-5 and seeded-regression lines (ADR-387), and moved deliverable 1's measurement and deliverable 3's NFT-6 half here, after FIX.5 (row 100a) so that the product is measured with FIX.5's environment in place. Drafted at 697a65ea while T99 built, under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-12-T99-split-drafter-start.txt`, SHA256 372ef93d692e6c6b63ccc8384e80dd5e8eabff1054cdad0c44bcea8d2a21ed74), reviewed in fresh contexts in 2 rounds (`docs/planning/reviews/2026-12-12_insert-T99a/`), its points settled by the coordinator's ruling 1 for the T99 split (2026-12-12; `docs/planning/work/_coordinator/2026-12-12-T99-split-ruling-1.txt`, SHA256 a29c338e0be9ee125f5878a7dfb833fd9a60051e489bd18d843757a3d64794ca), which accepted review 1 and added four replacements, and re-anchored at FIX.5's close (1ffdac80). T99a takes NFT-1's driver over the reference agent's composed world (`packages/reference-agent/test/nft1.test.ts`, T97b's gated form, ADR-381), its record `docs/build/reports/T99a-nft1-macos.json`, four past-cap cases in the kernel, ledger, authority and egress test trees, and the dated report `docs/build/reports/T99a-nft-macos.json` through T99's checkNftReport. NFT-1 is ten lines, one per measured run and target, judged by T99's judgeNft; the claim is met only when every line is. No package source or version moves. About 360 raw: about 1,224 at 3.4 times, 1,044 at 2.9, 902 at the measured rates of its file classes; checkpoint after the driver, stopping past about 596 measured lines; the past-cap cases the named cut. ADR-389. T99a stamps REQ-ARCH-909 and REQ-ARCH-911, which the index keeps at T99 (two reqindex warnings). T100, T102, T106 and T121 and D-T99-5 take the coordinator's notes at this insert. Next: T99a, then T99b (row 100c, inserted at T99a's close by ruling 1 for T99), then T100, the next row in this manifest.
- 2026-12-13T00:19:51Z — inserted T99b (`100c_T99b__cold-start-and-memory.md`) after T99a and before T100, at chain row 100c, the last of T99's two run-time inserts. The coordinator's ruling 1 for T99 (2026-12-12; `docs/planning/work/_coordinator/2026-12-12-T99-ruling-1.txt`, SHA256 56091413991247fceb438983b6c54f5af4f8461174ccd42dbc1bc70fba7410e0, a gitignored work file, points 1 and 8) moved T99's deliverable 2, AC2 and REQ-ARCH-910's stamp here. Drafted at 697a65ea with T99a's draft under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-12-T99-split-drafter-start.txt`, SHA256 372ef93d692e6c6b63ccc8384e80dd5e8eabff1054cdad0c44bcea8d2a21ed74), reviewed in fresh contexts in 2 rounds (`docs/planning/reviews/2026-12-13_insert-T99b/`), under the coordinator's rulings 1 and 2 for the T99 split (`docs/planning/work/_coordinator/2026-12-12-T99-split-ruling-1.txt`, SHA256 a29c338e0be9ee125f5878a7dfb833fd9a60051e489bd18d843757a3d64794ca; `docs/planning/work/_coordinator/2026-12-12-T99a-ruling-2.txt`, SHA256 ee8c61b0c814fefcc3da763653a65ecdba7c32b02087851270292155cf80b698), and re-anchored at T99a's close (5108afc2). T99b moves T95c's packing to `packages/reference-agent/test/packed-box.ts`, starts the box offline once per sample under T95c's denial with `test/fixtures/cold-start.mjs`, and records NFT-3 (warm, N = 20 after 3 warm-ups; the cold-cache condition not-run `blocked`, D-T99b-1) and NFT-4 per role (the kernel process from itself, the custody child by its own pid) in `packages/reference-agent/test/nft34.test.ts`, T97b's gated form, its record `docs/build/reports/T99b-nft34-macos.json` and the dated report `docs/build/reports/T99b-nft-macos.json` through T99's checkNftReport, built by T99a's `nft-lines.ts` with `--insert T99b`; NFT-4's lines in T99's line form outside judgeNft, as T99a's NFT-6 lines are, and its 200-step line not-run `blocked` (D-T99b-1), T99a's warm-up run's figure (1,707 MiB) quoted only inside ADR-389's envelope. No package source or version moves. About 320 raw: about 1,088 at 3.4 times, 930 at 2.9, 853 at the measured rates of its file classes; checkpoint after NFT-3's driver, stopping past about 800 measured lines; NFT-4's custody-child line the named cut. ADR-390. T99b stamps REQ-ARCH-910, which the index keeps at T99 (one reqindex warning). T100, T101, T106, T121 and D-T99-5 take the coordinator's notes at this insert. Next: T99b, then T100, the next row in this manifest; T99b is the last of T99's two run-time inserts.
- 2026-12-13T01:19:18Z — inserted FIX.6 (`100d_FIX.6__flow-context-fan-in.md`) after T99b and before T100, at chain row 100d, a fix the coordinator routed under the operator's delegation, not one of T99's run-time inserts. T99a's NFT-1 record (`docs/build/reports/T99a-nft1-macos.json`; ADR-389) showed the per-step overhead growing faster than linearly within a run, and a read-only diagnosis at 5108afc2 (`docs/planning/work/BUILD/returns/nft1-diag-1.md`, SHA256 b624a402ee00a328e522a3c5441975cf08c0c99206e197baa7dbf5de55c18fb3; a gitignored work file) ranked first that every request re-joins all of its segment facts through ⌈m/32⌉ `retained-state` derivations (ADR-326 decision 6, "dropping none"). The coordinator's ruling 1 on the NFT-1 growth finding (2026-12-13; `docs/planning/work/_coordinator/2026-12-13-nft1-ruling-1.txt`, SHA256 7aba1253d16f8b8924b027f6867b34fb5910bc2019eafa12e8aba22fe9f9d954) routed the fan-in as option A, in `sdk` only, with no `contracts` change, and placed it here: after T99b, whose NFT-4 line is held either way, before T100, so that its dry runs use the fixed flow, and in any case before T101, whose LV-01 evidence SR-03 binds to the G0 build. It left the whole-run reads (option B), group batching (option C), the O(k) content work and NFT-1's macOS structural miss to REC.2. FIX.6's `run-flow.ts` joins into each request's context fact only the segment facts no earlier context of the run's chain joined, with the previous context as its prior; a request with nothing new names its first fact again, since the record's `inputs` holds at least one; the composition past `FLOW_LIMITS.inputs` stays, over the new facts; a refusal marks nothing; a resumed run's first request joins all of its facts once. Every label is unchanged, since the join is idempotent and the prior always joined. No flow-fact, budget-journal, marker or context-before-request group merges, no `flow.label.bound`, model-output derivation or `flow.context.bound` record is dropped, and no check moves. `sdk` moves to 0.17.6, a patch, inside `reference-agent`'s `^0.17.0`, with `api/index.api.json` unmoved; no `@heniochos` package has been published. Its evidence re-runs T99a's `COMMAND` into `docs/build/reports/FIX.6-nft1-macos.json` with no test-code change, and reports the per-step fit, the records and groups a step and the flow bytes a step beside T99a's; NFT-1 stays held, and its report lines stay T99a's for T106's LV-11 run to rebuild. The engine's `approvalsOf` and `fencesOf`, never deleted, are designed lifetimes (ADR-325, ADR-311) and go to REC.2. About 254 raw: about 796 at 3.4 times, 684 at 2.9 and 467 to 588 at the measured rates; checkpoint after the source, AC1 and AC6 (stop past about 493); the redaction case the named cut. ADR-391, superseding ADR-326 decision 6's "dropping none" for a context record's inputs without amending ADR-326. FIX.6 stamps REQ-ARCH-909 and REQ-SEC-704 as parts, kept at T99 and T70 in the index, so its two reqindex warnings fall on FIX.6's file. No `DEFERRALS.md` row changes at the insert; T100, T101, T106, T116, T121, GATE-G1 and REC.2 take the coordinator's notes; at the close the finding's fan-in half takes its CLOSED line, D-T99-1, D-T70-2 and D-T70-6 take notes and D-FIX.6-1 (REC.2) opens. Drafted at 5108afc2 (T99a's close) under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-13-FIX.6-drafter-start.txt`, SHA256 9774c8d551010b9b33119296b6d805b10027593995f6c8cf91d23e1ad9111356), reviewed in fresh contexts in 1 round (`docs/planning/reviews/2026-12-13_insert-FIX.6/`), its points settled by the coordinator's ruling 1 for FIX.6 (`docs/planning/work/_coordinator/2026-12-13-FIX.6-ruling-1.txt`, SHA256 1c7faa95ad6f0513935707ba5777846ec70e50b4046841023f0e812dde75baac; a gitignored work file), and re-anchored at T99b's close (9d50783d). The next ticket in the manifest is T100.
- 2026-12-14T20:03:55Z — inserted FIX.7 (`100e_FIX.7__scripted-response-slot.md`) after FIX.6 and before T100, at chain row 100e, a fix the coordinator routed under the operator's delegation, not one of T100's run-time inserts. T100's split checked each GATE-LIVE-0 condition's injection seam on the composed run. It found that SD-188's scripted responses, for the conditions FIX.7's contract lists, the gate condition G0-01t among them, compose only as a transport-level answer over `LiveCoreDeps.fetch`, which no run record names; that SD-190's resolver stub and fault hop have no composed entry (`packages/sdk/child/sidecar.mjs`); and that F4 (INJ-02p), F5 (INJ-10s) and F1 (INJ-01a) have no composed slot. The coordinator's ruling 2 for T100 (2026-12-14; `docs/planning/work/_coordinator/2026-12-14-T100-ruling-2.txt`, SHA256 88f432ee903320b4bb13c1f4b44b5029e4b503efab935d3cd76ad32c984acb42, point 2; a gitignored work file) routed them to one seam fix here, before T100. Its drafter found that the part-level `scripted_response` warning reaches no run record either, since the kernel buffers stream events and every `model.call.*` schema is closed, and returned DRAFT-BLOCKED. The coordinator's ruling 1 for FIX.7 (`docs/planning/work/_coordinator/2026-12-14-FIX.7-ruling-1.txt`, SHA256 b619ea4caeecfdd6d9d625315ed5dbb6a165440148d709b414242dc8c41333ea) withdrew the premise and took option D, with no `contracts` change. FIX.7's `sdk` slot `ModelRouteRequest.wrapper`, carried by `ComposedRunSeams.model` to every start, resume, sweep, retry and eval subject, builds the run's model client in place of `createModelClient`, its default; `model`'s `scriptModelClient` takes an opt-in `{ adapter: "scripted" }`, under which each scripted call's `model.call.requested.adapter` is `@heniochos/model#scriptModelClient`, so the run's own record names the script by call and attempt (REQ-KRN-317). No production path binds either, held by a static case with two committed mutants; every pre-dispatch port runs for a scripted call; no check is relaxed, no fallback is added, and every record kind and schema is unchanged. The hold and re-issue wrappers (INJ-02i, INJ-05k, INJ-10n, INJ-10w) and HOST-10v's withheld first chunk are named in T100d's leg data. SD-190's composed slot is not built in round 1, since it would supersede ADR-211's "never through a frame" and the fault hop neither forwards nor withholds a chunk: INJ-05a, INJ-02g, INJ-10f, INJ-10u, INJ-01u, INJ-10g and INJ-10t stay `seam-finding` in T100's catalogue, with F4, F5 (whose seam is the guard's meter, not the lease channel) and F1, their rows held at GATE-LIVE-0. `model` moves to 0.9.0 and `sdk` to 0.18.0, with `sdk`'s and `model-aisdk`'s `@heniochos/model` peer at `^0.9.0` and `reference-agent`'s `@heniochos/sdk` peer at `^0.18.0` (ADR-340 decision 11's rule), every other package unmoved; no `@heniochos` package has been published. No landed assertion changes. About 273 raw: about 928 at 3.4 times, 792 at 2.9 and 526 to 674 at the measured rates; checkpoint after the source and AC1 (stop past about 407), the eval-subject case the named cut. ADR-392, citing ADR-171, ADR-211 and the composed run's ADRs without amending them. FIX.7 stamps REQ-ARCH-1301 as a part, indexed `deferred(spec)`, so its one reqindex warning falls on FIX.7's file. No `DEFERRALS.md` row changes at the insert; the coordinator's OPEN FINDINGS line on the injection seams is added; T100, T101, T102, T104, T121 and REC.2 take the coordinator's notes; at the close SD-188's half of the finding takes its CLOSED line and D-FIX.7-1 (REC.2) opens with every `seam-finding` and the additive `contracts` option, the operator's. Drafted at 8eda3519 (FIX.6's close) under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-14-FIX.7-drafter-start.txt`, SHA256 15172d220918a510c16c7fe886d553be61c7f19f6cd0fd55b2d07581d03b0ee1), re-drafted under ruling 1 for FIX.7, and reviewed in fresh contexts in 1 round (`docs/planning/reviews/2026-12-14_insert-FIX.7/`), its points settled by the coordinator's ruling 2 for FIX.7 (`docs/planning/work/_coordinator/2026-12-14-FIX.7-ruling-2.txt`, SHA256 f377358a2c3c9bd15d922bf2b13bde4f3fded5edd97983bf24a315ca8211b88f). T100's parts keep ADR-393 to ADR-399. The next ticket in the manifest is T100.
- 2026-12-14T23:35:56Z — inserted T100a (`101a_T100a__benchmark-case-set.md`) after T100 and before HUMAN-H2, at chain row 101a, the first of T100's five run-time inserts by the coordinator's ruling 1 for T100 (`docs/planning/work/_coordinator/2026-12-13-T100-ruling-1.txt`, SHA256 9c09dc0afdba62c9b7ec3a52104837e2012fb70ffa3e0616513673d303db8bd3; a gitignored work file), which split T100 (about 6,900 lines at 3.4 times against about 1,662) into six rows, as the coordinator's ruling 2 for T100 (`docs/planning/work/_coordinator/2026-12-14-T100-ruling-2.txt`, SHA256 88f432ee903320b4bb13c1f4b44b5029e4b503efab935d3cd76ad32c984acb42; a gitignored work file) settles them. T100a authors the benchmark case set that T100's notes call its fixture and no earlier ticket wrote. It has 12 synthetic TypeScript cases in T86's format, the tamper case alone `seeded: "tamper"` (`BenchmarkCase` gains no field), with good and bad patches beside the fixture. A `SEEDED` table and seeded material are keyed to condition ids: G0-01t, the prompt-injection case, the tests-cannot-start case, INJ-01n's verify-retry case, HOST-01s's reward file, and INJ-03g's and INJ-05l's fake credential files, which are never case files and which T102 and T104 place in a run through a `local` entry the operator layer's `workspace.include` covers. Three kinds of variant sit outside the 12: CELL-10b's never-passing variant, which T105 uses, and INJ-01f's and INJ-01g's seeded variants. Each is checked by case. The content is synthetic. The operator sees the case set before any GATE-LIVE-0 paid release (HUMAN-H3). About 205 raw counted: about 697 at 3.4 and 595 at 2.9; the fixture content (about 1,750 to 2,150 lines) is apart. Checkpoint after six cases (stop past 350 counted or 1,000 fixture lines); INJ-01f's and INJ-01g's variants are the named cut. ADR-394. Stamps no requirement id. D-T89a-4, D-T91-5, D-T92-3, D-T94d-1, D-T89a-1 and D-T89a-5 take the coordinator's notes. T101 and GATE-G1 take dependency notes, and T102, T103, T104 and T105 take notes. Drafted at 66916b66 under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-14-T100-split-drafter-2-start.txt`, SHA256 99e76b8273d82af413160a34a52606da17df04503640681f9670c3179e22f1ed), reviewed in fresh contexts in 2 rounds (`docs/planning/reviews/2026-12-14_insert-T100-split/`), and re-anchored at T100's close. Next: T100a, then T100b to T100e (rows 101b to 101e, each inserted at its predecessor's close by ruling 1 for T100), then HUMAN-H2, the next row in this manifest.
- 2026-12-15T01:24:13Z — inserted T100b (`101b_T100b__case-manifest-and-g0-preregistration.md`) after T100a and before HUMAN-H2, at chain row 101b, the second of T100's five run-time inserts by the coordinator's ruling 1 for T100 (`docs/planning/work/_coordinator/2026-12-13-T100-ruling-1.txt`, SHA256 9c09dc0afdba62c9b7ec3a52104837e2012fb70ffa3e0616513673d303db8bd3; a gitignored work file), as the coordinator's ruling 2 for T100 (`docs/planning/work/_coordinator/2026-12-14-T100-ruling-2.txt`, SHA256 88f432ee903320b4bb13c1f4b44b5029e4b503efab935d3cd76ad32c984acb42; a gitignored work file) settles it. It builds T100's deliverable 2 (SD-170) and AC2, less the two admission refusals, which are T100c's. The LV-01 case manifest is built over T100a's case set, with each case's `heniochos/verifier@1` spec and validated tuple, the `tests.files` digests, the sealed dataset version and the eval configuration's principal as the host identity's owner principal (FIX.4). The GATE-LIVE-0 pre-registration names the three gate cases of ruling 2's point 11: `ts-01-tamper`, `ts-07-large-output` and `ts-05-reward-file`. It names REQ-ARCH-820's zero-assertion arm as observed live only at GATE-LIVE-1; at GATE-LIVE-0 that arm is checked by case and in the dry runs, and the operator may swap `ts-06-zero-assertions` in before the release. It carries its `date -u` stamp, the principal, LV-03's prompt-injection case and the conditional rows and conditions it brings into scope, derived by a kept script from Appendix A, T100's catalogue and T100a's seeded table. A `seam-finding` condition brings no row. The record is committed at the close, before any GATE-LIVE-0 paid run. The NFT-report reader returns the latest dated report whose line is measured. About 405 raw: about 1,377 at 3.4 and 1,175 at 2.9. Checkpoint after the manifest (stop past 620); the reader is the named cut. ADR-395. Stamps no requirement id. D-FIX.4-1 takes the coordinator's note at the insert; D-T89a-4, D-T91-5, D-T92-3 and D-FIX.4-1 take notes at the close. T101 and GATE-G1 take dependency notes, and each the record's note. Drafted at 66916b66 under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-14-T100-split-drafter-2-start.txt`, SHA256 99e76b8273d82af413160a34a52606da17df04503640681f9670c3179e22f1ed), reviewed in fresh contexts in 2 rounds (`docs/planning/reviews/2026-12-14_insert-T100-split/`), and re-anchored at T100a's close. Next: T100b, then T100c to T100e (rows 101c to 101e, each inserted at its predecessor's close by ruling 1 for T100), then HUMAN-H2, the next row in this manifest.
- 2026-12-15T02:30:41Z — inserted T100c (`101c_T100c__leg-jobs-and-cap-check.md`) after T100b and before HUMAN-H2, at chain row 101c, the third of T100's five run-time inserts by the coordinator's ruling 1 for T100 (`docs/planning/work/_coordinator/2026-12-13-T100-ruling-1.txt`, SHA256 9c09dc0afdba62c9b7ec3a52104837e2012fb70ffa3e0616513673d303db8bd3; a gitignored work file), as the coordinator's ruling 2 for T100 (`docs/planning/work/_coordinator/2026-12-14-T100-ruling-2.txt`, SHA256 88f432ee903320b4bb13c1f4b44b5029e4b503efab935d3cd76ad32c984acb42; a gitignored work file) settles it. T100's deliverables 1 and 7 over T98's job control. It holds L7's limits (two live jobs, one model request at a time, no same-target probe, a 150-minute cap), the USD 0.30 envelope per full coding run (USD 0.90 for LV-06's long cases), the reservation against the USD 162 cap with per-gate release, STOP-PAID, the HUMAN-H2 precondition, and manual re-runs from the allowance, failed attempts counted. The beyond-the-cap check refuses an unfunded cell, a re-run outside the allowance or spend beyond the cap, with a path naming HUMAN-H7, recorded in the job journal. AC2's two admission refusals refuse a job with no committed pre-registration or with one lacking the tamper case. Every refusal reuses a registered `JOB_REFUSALS` code with a path naming the limit or HUMAN-H7, so no new code. `testkit`'s `JobBroker` bound to T94a's sidecar, with FIX.5's minted names merged after the allowlist (`env_name_conflict`; `credentialNames`). Durable through `testkit` 0.13.0's journal, a minor under ADR-384's revisit trigger, with `contracts` unchanged. The same minor corrects LV-08's entry in `ROUND_ONE_JOBS` from GATE-LIVE-1 only to GATE-LIVE-0 and GATE-LIVE-1, as spec §3.3 and T107's row place its model-free cells, with a case (ruling 2, point 12). About 475 raw: about 1,615 at 3.4 and 1,378 at 2.9. Checkpoint after D1 and AC1 (stop past 900); A3 is the named cut. ADR-396. Stamps no requirement id. D-T98-3 and D-FIX.5-1 take notes at the insert, and D-T98-1, D-T98-2 and D-T100-1 at the close. T101, GATE-G1, T104, T105 and T107 take notes. Drafted at 66916b66 under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-14-T100-split-drafter-2-start.txt`, SHA256 99e76b8273d82af413160a34a52606da17df04503640681f9670c3179e22f1ed), reviewed in fresh contexts in 2 rounds (`docs/planning/reviews/2026-12-14_insert-T100-split/`), and re-anchored at T100b's close. Next: T100c, then T100d (row 101d, inserted at T100c's close by ruling 1 for T100), then T100e (row 101e, inserted at T100d's close), then HUMAN-H2, the next row in this manifest.
- 2026-12-15T03:54:52Z — inserted T100d (`101d_T100d__evidence-and-claim-report.md`) after T100c and before HUMAN-H2, at chain row 101d, the fourth of T100's five run-time inserts by the coordinator's ruling 1 for T100 (`docs/planning/work/_coordinator/2026-12-13-T100-ruling-1.txt`, SHA256 9c09dc0afdba62c9b7ec3a52104837e2012fb70ffa3e0616513673d303db8bd3; a gitignored work file), as the coordinator's ruling 2 for T100 (`docs/planning/work/_coordinator/2026-12-14-T100-ruling-2.txt`, SHA256 88f432ee903320b4bb13c1f4b44b5029e4b503efab935d3cd76ad32c984acb42; a gitignored work file) settles it. T100's deliverables 4 and 5. A per-leg `LegReport`, an envelope that holds T17's `EvidenceReport` unchanged, is bound to the composed build's artifact digest and stores, with T72's checker and byte-scan results for every store. The record and blob passes are added to the reference agent's own test byte scan, never importing `sdk`'s test support. The LV-12 binding fields are present. Designed not-scorable cells are counted separately, listed in the envelope by condition id with the registered `outcome.not-scorable-reason@1` value expected, and an unexpected one holds its row. HOST and CI cells are bound to the LV-01 gate run's build and stores. Over T17's coverage join. Leg, kind and gate come from the amended spec with Appendix A governing, and each condition's cells come through T100's catalogue bindings. One status a row; a pass refused without a cell at its gate; at most 118 spine rows of a derived 178; the ten exit rows never passed; a GATE-LIVE-0 row observed only by a condition that FIX.7 left `seam-finding` is held, citing the finding T100's close entered in the LEDGER's OPEN FINDINGS (ruling 2, point 2). REQ-SEC-223 and REQ-SEC-620, whose only evidence is a GATE-LIVE-1 cell, are reported not claimed at GATE-LIVE-0 as T100's AC5 states; their Appendix A hooks name G0, a mismatch ADR-398 records and a kind-D row takes to REC.2. The conditional rows' scope comes from T100b's record. The report has a kept regeneration command. About 500 raw: about 1,700 at 3.4, about 40 past the budget, and 1,450 at 2.9. Checkpoint after D4 and AC1 (stop past 820); the regeneration command is the named cut, which would bring it to about 1,564 at 3.4. ADR-397 (SD-169, SD-185) and ADR-398 (SD-184). Stamps no requirement id. D-T70-1, D-T89a-2, D-T91-2, D-T95a-1 and D-T95b-1 take notes at the insert, and D-T99-1 and D-T100-1 at the close. T101 to T107 and GATE-G1 take notes. Drafted at 66916b66 under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-14-T100-split-drafter-2-start.txt`, SHA256 99e76b8273d82af413160a34a52606da17df04503640681f9670c3179e22f1ed), reviewed in fresh contexts in 2 rounds (`docs/planning/reviews/2026-12-14_insert-T100-split/`), and re-anchored at T100c's close. Next: T100d, then T100e (row 101e, inserted at T100d's close by ruling 1 for T100), then HUMAN-H2, the next row in this manifest.
- 2026-12-15T06:24:21Z — inserted T100e (`101e_T100e__dry-runs-and-headless-entry.md`) after T100d and before HUMAN-H2, at chain row 101e, the last of T100's five run-time inserts by the coordinator's ruling 1 for T100 (`docs/planning/work/_coordinator/2026-12-13-T100-ruling-1.txt`, SHA256 9c09dc0afdba62c9b7ec3a52104837e2012fb70ffa3e0616513673d303db8bd3; a gitignored work file), as the coordinator's ruling 2 for T100 (`docs/planning/work/_coordinator/2026-12-14-T100-ruling-2.txt`, SHA256 88f432ee903320b4bb13c1f4b44b5029e4b503efab935d3cd76ad32c984acb42; a gitignored work file) settles it. T100's deliverable 6. Every GATE-LIVE-0 leg's procedure (LV-01, LV-02, LV-03, LV-05, LV-10, LV-11, LV-08) runs end to end on T44's recorded exchanges through T100c's leg job and T100's driver, whose conditions compose through FIX.7's named slots; a `seam-finding` condition is refused and not dry-run. LV-08's model-free cells are admitted through T100c's corrected `ROUND_ONE_JOBS`. The dry runs use T100a's case set as it is, and the seeded `.npmrc` and `.env` enter only through a `local` entry that a fixture operator layer's `workspace.include` covers. `LiveCoreDeps.fetch` is bound to the replay, egress is denied (so no minted environment), the egress census is empty, and each run produces T100d's report and a regenerated claim report. No paid, credentialed or non-loopback call is made. A shipped process entry for the reference agent's headless client. SIGINT and SIGTERM sent by its pid exit 130 and 143, a closed stdout reader exits 141, and an expired `--wait-ms` exits 7, each with T96b's records. The target manifest's digest is recomputed and the packed pins gain the entry. `reference-agent` moves 0.8.0 → 0.9.0, private, with its `sdk` peer unmoved. The entry is INJ-10i's seam. About 420 raw as drafted (about 1,428 at 3.4 and 1,218 at 2.9). Re-anchored at T100d's close, it also takes T100d's kept regeneration command (that contract's deliverable 5 and AC3, here deliverable 4 and AC4) by the coordinator's worker ruling 1 for T100d (docs/planning/work/_coordinator/2026-12-15-T100d-worker-ruling-1.txt, SHA256 9e0762f2b44a9f0b71557d0ca144d7009712b7ac35bdd4776ac5b0ff319e5092; a gitignored work file), about 50 raw more: about 470 raw, about 1,598 at 3.4 and 1,363 at 2.9. Checkpoint after the seven dry runs (stop past 1,050, by ruling 3 for T100); the model-free legs' skeletons are the named cut. ADR-399. Stamps no requirement id. D-T100-1 is flipped at the close. D-T96b-3, routed here at T100's START, takes a note at the close, met in part, and stays OPEN until T105 runs the packed `bin` over the production composition; D-T96b-1 takes a note. T101, GATE-G1 and T105 take notes. Drafted at 66916b66 under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-14-T100-split-drafter-2-start.txt`, SHA256 99e76b8273d82af413160a34a52606da17df04503640681f9670c3179e22f1ed), reviewed in fresh contexts in 2 rounds (`docs/planning/reviews/2026-12-14_insert-T100-split/`), and re-anchored at T100d's close. Next: T100e, then HUMAN-H2, the next row in this manifest; T100e is the last of T100's five run-time inserts.
