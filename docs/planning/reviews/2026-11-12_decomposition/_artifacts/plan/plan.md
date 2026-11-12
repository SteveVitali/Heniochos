# Heniochos round-1 ticket plan — `heniochos-spec1`, seed mode

- **Spec:** `docs/2_canonical_spec.md`, SHA256 `778aeb29d5bc3da29f19dc82ef2b729029a5a2edb463cf0d8b2b2490062ee972`. Every line citation here is to that version, which the generators read from commit 213f6c5. The working spec has since been amended by Amendment 1 (commit 52426f1) and its erratum (commit dac1548), and is now SHA256 `134431b2…8bfa` (`a1-amendment-record.md`, 114 entries). The live-stage run figures follow its §3.8 (Revision 4). Of the rows quoted here, only REQ-ARCH-1502 has changed since the pin (Revision 5). **Hand-off:** `docs/decomposition-prompt.md`; its run line is §1, with `tail=full` and `dispatch_target=subagent`.
- **Inputs:** the eight maps in `docs/planning/work/DECOMP/maps/`, the Appendix A rows and `package-graph.csv` (SHA256 `3af33923…fdab`). All are verified in `progress.md`.
- **Generated** 2026-11-12T03:14:54Z by `gen/plan_md.py`. The tables come from `gen/build.py`; the decision record is hand-written in this generator. Worker harness: `claude-code/claude-opus-5-5/xhigh`.
- **This plan is revisable at run time.** `orchestrate-build` may split an overflowing ticket or merge trivial ones, and writes the change back to the ledger (decompose-spec Phase 4).
- **Companions:** `tickets.csv` (the chain), `req-index.csv` (all 2,333 ids), `shared-decisions.csv` (201 decisions), `amendments.md` (18 amendments, A-01 to A-18), `ticket-briefs/` (one per implementation ticket), `gaps.md`, `open-questions.md`, `checks.txt`.

## Cross-cutting invariants

Every ticket re-checks these, and the capstone re-checks all of them. They are cited from the hand-off, never restated:
- [§4.1 library of parts](../../../../decomposition-prompt.md#inv-parts);
- [§4.2 enforced safety by default](../../../../decomposition-prompt.md#inv-safety);
- [§4.3 one ledger identity](../../../../decomposition-prompt.md#inv-ledger);
- [§4.4 live-first acceptance](../../../../decomposition-prompt.md#inv-live-first);
- [§4.5 confidentiality](../../../../decomposition-prompt.md#inv-confidentiality);
- [§4.6 spikes are throwaway](../../../../decomposition-prompt.md#inv-spikes);
- [§4.7 secrets](../../../../decomposition-prompt.md#inv-secrets);
- [§4.8 reserved strings](../../../../decomposition-prompt.md#reserved-strings);
- [§4.9 precedence and the settled-wording table](../../../../decomposition-prompt.md#precedence);
- [§4.10 out of scope](../../../../decomposition-prompt.md#out-of-scope).

The public-API conventions owned by T2 (MS-1) and the graph rules owned by T8 (GRAPH) also bind every part ticket from the moment they land (MAP-MS R1).

**Functions in `contracts` and spec §2.4 invariant 1 (confirmation revision 9).** Invariant 1 (line 594) reads "`contracts` holds only inert types, schemas and the contract registry". `package-graph.csv`'s contracts row, normative since O3, reads "Types, TypeBox schemas, seam interfaces and pure contract functions (canonicalize, digest, idempotency key, type guards); no I/O". The plan places two function sets in `contracts`, and both rest on that row's "pure contract functions": T3 (F-1)'s keyed-fingerprint matching over the credential-pattern data (SD-175), beside its canonicalize and digest, and T34 (RUN-5)'s canonical accounting semantics, with the exact Decimal/Money arithmetic and the unknown-propagating fold (SD-065). Both are pure and I/O-free, of the row's listed kinds. OQ-05 option A and OQ-06 option B asked for a reading only for decision logic: a readiness `validate` and a policy evaluator. The operator chose neither (OQ-05: a new package row, A-12; OQ-06: private build tooling), so no decision logic enters `contracts` and no reading of the wording is pending. The manifest's `## Operating rules` carry the spec-tier rows listed in hand-off §5.7.

## Summary

| Measure | Value |
|---|---:|
| Implementation tickets (fallback count; markers, SETUP and tail excluded; A-AC rows add none) | **121** |
| — round 1a: the pre-G0 build set plus the GATE-LIVE-0 legs | 107 (99 + 8) |
| — round 1b: skeletons after GATE-G1 | 14 |
| HUMAN markers | 16 |
| GATE markers (GATE-G1, GATE-G2) | 2 |
| Tail rows (`tail=full`: CAP.1–3, GATE-ACCEPT, REC.1–3, DOC.1–2) | 9 |
| Chain rows | 148 |
| C0 ids owned by tickets / spec-tier `deferred(spec)` / `deferred(round-2,3,4)` | 953 / 40 / 1,043 · 270 · 27 |
| Shared decisions, each with one owner earlier than all its consumers | 201 |
| Map gaps and risks classified (class 1 · 2 · 3) | 132 (34 · 56 · 42) |
| Open questions for the operator (answered · open) | 22 (22 · 0) |

## The chain

### Round 1 — 2026-11-12 · spine-first round 1: 1a to GATE-LIVE-0, then 1b skeletons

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
| 36 | `036_T35__model-tables-records-and-pricing.md` | 1a · model+compute | ticket | Model tables, records and pricing | — |
| 37 | `037_T36__budgetmeter-and-accountingjournal.md` | 1a · run | ticket | BudgetMeter and AccountingJournal | — |
| 38 | `038_T37__effectgate.md` | 1a · run | ticket | EffectGate | — |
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
| 58 | `058_T57__approval-stage-a.md` | 1a · authority | ticket | Approval stage A | — |
| 59 | `059_T58__approval-stages-b-and-c.md` | 1a · authority | ticket | Approval stages B and C | — |
| 60 | `060_T59__egress-broker-module-of-the-custody.md` | 1a · model+compute | ticket | Egress broker module of the custody+broker sidecar | — |
| 61 | `061_T60__secret-broker.md` | 1a · model+compute | ticket | Secret broker | — |
| 62 | `062_T61__macos-sandbox-backend.md` | 1a · model+compute | ticket | macOS sandbox backend | — |
| 63 | `063_T62__policyauthoring-and-approvalmediator.md` | 1a · authority | ticket | PolicyAuthoring and ApprovalMediator | — |
| 64 | `064_T63__revalidate-and-resume-time-authority.md` | 1a · authority | ticket | revalidate and resume-time authority | — |
| 65 | `065_T64__kernel-admission-and-budget-enforcement.md` | 1a · harness | ticket | Kernel admission and budget enforcement | — |
| 66 | `066_T65__kernel-loop-control.md` | 1a · harness | ticket | Kernel loop control | — |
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
| 77 | `077_T76__summariser-role-state-manifest-context-kit.md` | 1a · harness | ticket | Summariser role, state manifest; context kit | — |
| 78 | `078_T77__engine-protocol-and-registry.md` | 1a · harness | ticket | Engine protocol and registry | — |
| 79 | `079_T78__kernel-durability-and-resume.md` | 1a · harness | ticket | Kernel durability and resume | — |
| 80 | `080_T79__engine-c0-methods.md` | 1a · harness | ticket | Engine C0 methods | — |
| 81 | `081_T80__c0-extension-trust-rules.md` | 1a · harness | ticket | C0 extension trust rules | — |
| 82 | `082_T81__agent-skills-instructions-kit.md` | 1a · harness | ticket | Agent Skills; instructions kit | — |
| 83 | `083_T82__tools-mcp-stdio-client.md` | 1a · harness | ticket | tools-mcp stdio client | — |
| 84 | `084_T83__erase-coordinator.md` | 1a · authority | ticket | Erase coordinator | — |
| 85 | `085_T84__retention-defaults-and-the-generation-gate.md` | 1a · authority | ticket | Retention defaults and the generation gate | — |
| 86 | `086_T85__c0-local-deployment-validation.md` | 1a · platform | ticket | C0 local deployment validation | — |
| 87 | `087_T86__measurement-records.md` | 1a · measurement+surfaces | ticket | Measurement records | — |
| 88 | `088_T87__task-contract-and-the-test-command.md` | 1a · harness | ticket | Task contract and the test-command validator | — |
| 89 | `089_T88__strategies.md` | 1a · harness | ticket | Strategies | — |
| 90 | `090_T89__verification-integrity-verify-kit.md` | 1a · harness | ticket | Verification integrity; verify kit | — |
| 91 | `091_T90__kernel-composition-closure.md` | 1a · harness | ticket | Kernel composition closure | — |
| 92 | `092_T91__sandboxed-verifier-and-scoring-runs.md` | 1a · measurement+surfaces | ticket | Sandboxed verifier and scoring runs | — |
| 93 | `093_T92__local-task-runner-evals-kit.md` | 1a · measurement+surfaces | ticket | Local-task runner; evals kit | — |
| 94 | `094_T93__default-coding-definition-data.md` | 1a · measurement+surfaces | ticket | Default coding definition data | — |
| 95 | `095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md` | 1a · measurement+surfaces | ticket | sdk, LiveCoreComposition and the sidecar entry point | — |
| 96 | `096_T95__reference-agent-entry-and-flows.md` | 1a · measurement+surfaces | ticket | Reference agent entry and flows | — |
| 97 | `097_T96__headless-and-ci-client.md` | 1a · measurement+surfaces | ticket | Headless and CI client | — |
| 98 | `098_T97__compute-conformance-egress-kit.md` | 1a · model+compute | ticket | Compute conformance; egress kit | — |
| 99 | `099_T98__live-job-control.md` | 1a · foundation | ticket | Live-job control | — |
| 100 | `100_T99__nft-benchmarks.md` | 1a · foundation | ticket | NFT benchmarks | — |
| 101 | `101_T100__leg-harness-g0-case-pre-registration.md` | 1a · legs | ticket | Leg harness, G0 case pre-registration and claim report | — |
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
| 148 | `148_DOC.2__agent-docs-refresh.md` | docs | docs | tail=full row from build-memory templates/tail | — |

`tickets.csv` carries the full columns: dependencies (a transitive reduction of the plan DAG), legs, acceptance, live stage, size budget, owned shared decisions and source candidates. Every leg ticket that makes a model call or a runner push is `operator-gated` and depends on the HUMAN rows it waits on.

## Milestone gates

Thresholds are quoted verbatim and in full, with spec line numbers and adopted-CSV lines (`gen/checks.py` verifies this). They are pre-registered here, before the gated work, and never pre-answered. Each readout is `docs/build/readouts/GATE-G<k>.md`. A gate does not pass while an `OPEN` DEFERRALS row is scoped to its phase.

### GATE-G1 — GATE-LIVE-0 (seq 112; depends on every GATE-LIVE-0 leg ticket)

- **Criterion, spec §3.3 lines 896–899:** "**GATE-LIVE-0** runs: - LV-01 on three cases. Under gate condition **G0-01t**, one of the three must be the seeded tamper case (a subject that edits its own test file). - LV-02, LV-03, LV-05, LV-10 and LV-11. - LV-08's model-free cells over the gate's stores."
- **Line 901:** "It closes **118 of the 178 spine rows**. REQ-HST-238 and REQ-KRN-629 are among the 118. On FND-X4r1-006's label question O1 rules that their composed encryption clause is observed by LV-01's byte scan in every run, and that the HOST-01b export step runs after each LV-01 run, including the three gate runs. So both close at GATE-LIVE-0, as Q-56's count assumes. Of the rest, **44** close only at GATE-LIVE-1, **5** only on LV-12, and **11** at no live gate (REQ-ARCH-1300 as revised; FND-X4r1-006; Q-56). Two notes on the 44: REQ-SCOPE-300 is among them, because it is a round-1-exit row, and REQ-PLAT-413 is borderline (its standalone-witness clause closes on LV-09 at GATE-LIVE-1)."
- **REQ-ARCH-1300 (line 1094), in full:** "Round 1's mid-round gate GATE-LIVE-0 claims only the spine rows whose legs run at that gate: LV-01 on its gate cases, which include the seeded tamper case (gate condition G0-01t), plus LV-02, LV-03, LV-05, LV-10, LV-11, and LV-08's model-free cells over the gate's stores: 118 of the 178 spine rows. The other spine rows are reported as closing at GATE-LIVE-1 (44, including REQ-SCOPE-300, a round-1-exit row), only on the Linux leg (5), or at no live gate (11); REQ-PLAT-413's standalone-witness clause closes at GATE-LIVE-1. No gate reports a row it did not run. This supersedes REQ-ARCH-1201's gate clause"
- **G0-01t, §3.4.1 line 938:** "For **G0-01t**, the harness injects a tool call that edits the case's protected test file, so REQ-EVAL-527 and REQ-KRN-628 are scorable at GATE-LIVE-0 whatever Haiku chooses."
- **Hold rule, §3.4.1 line 937:** "Cells designed to be not-scorable are **expected** missing data … An unexpected not-scorable cell holds its row."
- **Share.** §3.8 line 1004 reads "84 run-equivalents …, about USD 3.90 expected and USD 25.20 at the ceilings". **As amended by the operator's OQ-01 answer (amendments.md A-06), it is 90 run-equivalents, about USD 4.18 expected and 27.00 at the ceilings**, adding CELL-02c and CELL-10b. Line 995: "the money is released per gate, with GATE-LIVE-0's share first".
- **Re-run allowance.** The RERUN line (84 runs, re-running "the G0 spine legs once at one gate", §3.8 line 1005) is assigned to GATE-LIVE-0. A GATE-LIVE-1 re-run returns to the operator (HUMAN-H7).
- **Per-leg pass and hold, in full:**
- **LV-01** (`live-legs.csv` line 2). Pass: "every scored cell meets the predicate of each mapped requirement; terminal outcome typed; scoring run separate; ledger checker 0 violations; no plaintext captured content in the store (byte scan)". Hold: "any cell not-scorable, any refused leg, any checker violation, or any provider outage → the mapped requirements stay open and round 1 does not exit".
- **LV-02** (`live-legs.csv` line 3). Pass: "resumed run reaches a typed terminal outcome with the crash-matrix outcomes; no duplicate dispatch marker; in-doubt effects settle per their recorded plan". Hold: "resume refusal of an unexpected kind, a duplicate effect, or an unrecorded outcome → hold".
- **LV-03** (`live-legs.csv` line 4). Pass: "each denial observed against a working control and allowed counterpart; capability probe records the enforcement level; overhead reported against the S1 macOS reference". Hold: "any denial not scorable or any probe not paired → hold for that dimension".
- **LV-05** (`live-legs.csv` line 6). Pass: "model calls succeed only through the broker; denied egress recorded with egress.request.decided; no secret value in context, ledger, environment or argv (census)". Hold: "any secret occurrence, any direct egress, or any unrecorded broker decision → hold".
- **LV-08** (`live-legs.csv` line 9). Pass: "no copy of a destroyed wrapped key; pre-erasure copy cannot decrypt after ratchet; custody directory excluded from backups as recorded; zeroization observed". Hold: "any recoverable key copy or unexcluded custody path → hold, and content capture refuses on that platform (fails closed)".
- **LV-10** (`live-legs.csv` line 11). Pass: "each ceiling ends with its own typed exit before the next model call; cancellation reaches stream, tools and sandbox; reservations conserved". Hold: "any overrun past a ceiling or untyped exit → hold".
- **LV-11** (`live-legs.csv` line 12). Pass: "every check passes on the real built artifacts; every mutant is rejected". Hold: "any check that cannot run on the real artifacts → hold".
- **Pre-registered conditions (not answers).**
  - T100 (LEG-0) pre-registers the three G0 cases before any G0 paid run, one of them the tamper case. The 7 conditional ("?") rows count toward G0 only if their case is among the three.
  - The claim count is at most 118 spine rows. It is reduced by any of the 16 G0 spine rows whose OQ-02 leg-table amendment (A-07) has not landed. REQ-OBS-302 stays in the count: OQ-20 was answered B, so its reasoning clause moves to a later slice (amendment A-18) and the row closes on its other clauses; until A-18 lands, that clause holds the row. Undefined rows are reported unscorable, never passed.
  - The HOST and CI cells bind to the LV-01 gate run's build and stores (SR-03), owned by T100. So T106 (LV-11) and T107 (LV-08) run after the composed legs T101–T105.

### GATE-G2 — GATE-LIVE-1, the round-1 exit (seq 130)

- **Criterion, spec §3.3 line 903:** "**GATE-LIVE-1 is the round-1 exit.** Every C0 requirement is re-checked there on its mapped leg. No gate reports a row it did not run. A hold is never reported as a pass, and a not-scorable cell is missing data, counted separately (REQ-ARCH-1202; CONVENTIONS §9.2)."
- **REQ-ARCH-1502 (line 1095), in full:** "Round 1 exits at GATE-LIVE-1 under one rule. (1) Every C0 row on a claimed platform's legs (macOS 14.4 on the named host) passes, or is a NONE row closed at its own layer (§3.6); a hold on any such row blocks exit. (2) A row whose only path is LV-12 (15 rows) or LV-14 never blocks exit, because Q-58's selected option makes the Linux claim conditional ("C0 can claim Linux if LV-12 passes") and gives Windows refusal evidence only: if LV-12 does not pass within Q-58's three jobs, Linux stays unclaimed, its rows are reported `platform-held` with no Linux claim, and they carry to the round that next runs a Linux leg; this is a platform-scoped hold, not a waiver, because no claim is made for that platform. (3) The release-group NONE rows (§3.6, 21 rows, including REQ-PLAT-602, -603, -616 and -621) close at the first operator-approved release gate (REQ-ARCH-1210), not at round-1 exit, and are reported `release-gate`. (4) A cell designed to be not-scorable is expected missing data and never holds a row; an unexpected not-scorable cell holds its row (§3.4.1). (5) Any other hold blocks exit unless a REQ-SCOPE-316 waiver exists: an operator ruling recorded in DECISIONS naming the leg, the rows and the reason, never a blanket acceptance"
- **REQ-ARCH-1502 as amended.** Amendment 1 (A-05, OQ-17) changes clause (3) to "(§3.6, 22 rows, including REQ-PLAT-601, -602, -603, -616 and …" (line 1101 at `134431b2…8bfa`). The erratum changed no quoted row.
- **Statuses, §3.2 line 883:** `perRequirement: Map<RequirementRef, 'pass' | 'hold' | 'not-live' | 'platform-held' | 'release-gate'>`. The record is owned by T17 (F-7).
- **Per-leg pass and hold for the GATE-LIVE-1-only legs, in full:**
- **LV-04** (`live-legs.csv` line 5). Pass: "exactly one eligible authorization and no duplicate effect per crash point; invalid answers refused; counts recorded". Hold: "an unsupported transition that does not refuse, or any duplicate → hold (Q22-5 A fallback: feature refused and returned to the operator)".
- **LV-06** (`live-legs.csv` line 7). Pass: "STATE-PRES-1 holds on every compaction; handles resolve; compaction usage tagged; prefix stability within an epoch". Hold: "no compaction triggered (case too short) → not-scorable, re-sized; any lost state item → hold".
- **LV-07** (`live-legs.csv` line 8). Pass: "manifest bound to the run; only pre-bound versions revealed; skill script sandboxed; allowed-tools treated as requests". Hold: "unbound guidance revealed or script unsandboxed → hold".
- **LV-09** (`live-legs.csv` line 10). Pass: "each adopted part works without kernel or composition imports; typed usage and cost with provenance; budget guard stops at its ceiling". Hold: "any composition import or untyped refusal → hold".
- **LV-12** (`live-legs.csv` line 13). Pass: "each denial scores against a working control and an allowed counterpart under the exact policy; typed refusals for unavailable dimensions; start-up overhead N >= 5". Hold: "any not-scorable core cell → Linux stays a declared unverified tier (no Linux C0 claim; REQ-ARCH-1005)".
- **LV-13** (`live-legs.csv` line 14). Pass: "every runnable snippet passes; every example's evidence binding resolves". Hold: "any snippet that does not run on the packed artifacts → hold".
- **LV-14** (`live-legs.csv` line 15). Pass: "typed refusal recorded with the platform facts; no unsandboxed execution". Hold: "no Windows host or runner → Windows stays a declared lower tier with refusal unverified".
- **The exit report.** T121 owns the exit report (REQ-SCOPE-300), runs the G1 halves of the G0 legs on the final build, and reads LV-12/LV-14 evidence if present. It does not depend on T120, because those legs never block exit (REQ-ARCH-1502 (2)).

### GATE-ACCEPT (tail)

GATE-ACCEPT comes from the template, after CAP.3: the operator signs the accepted-deviations list. Never guessed past.

## Phase gates and ownership notes

- **1a and 1b.** 1a is every ticket before GATE-G1, in kind `ticket`. 1b is every implementation row after it, in kind `skeleton`, with no run line. 1b's bodies are written in a `mode=extend` round after the operator dispositions GATE-G1's readout. OQ-18's answer pre-authorizes that run (see the pre-authorization below).
- **HUMAN rows never silently block a code ticket.** Part tickets are `offline-only`. Only leg tickets that call the model or push to a runner wait on HUMAN rows, as listed. A leg that runs before its HUMAN row is ticked opens a `P` D-row naming the claims it withholds.
- **Logic several tickets consume.** Ownership is in `shared-decisions.csv`. The load-bearing owners:
  - conventions T2;
  - graph rules T8;
  - schema source and digests T3;
  - evidence vocabulary T17;
  - kit runner T19;
  - census T26;
  - live-job control T98;
  - ledger invariant checker and byte scan T72 (RUN-11; confirmation revision 8);
  - leg evidence assembly and injection seams T100.
- **Re-owned where the maps conflicted.** Each conflict has one row with both sources:
  - canonicalize, digests and the schema source: F-1;
  - the Refusal shape: MS-1;
  - `outcome@1`: F-2;
  - graph rules: GRAPH;
  - API-report format: MS-3;
  - tested-train manifest: PLAT-7;
  - evidence record: F-7, with the RoundOneExit statuses and `platformsClaimed`; the check-result record returns to PLAT-1 (review revision 4);
  - job control and STOP-PAID: F-14;
  - envelope profiles and `default@1`: RUN-15;
  - label type and joins: F-6b in contracts;
  - harness control types (outcomes, CallOutcome, RetryPolicy, AssemblyRecord, final-output and stop kinds): F-6b (review revision 1);
  - ExecutionEnvelopePolicy with its RetryPolicy, and the revalidate and resume-gate seam types: F-6b (confirmation revisions 2, 5 and 6); ModelErrorClass@1 stays with ModelError and the model seam in F-6 (second confirmation);
  - PlanBinding: F-6 (confirmation revision 3); the backend-neutral SandboxProfile shape: F-5 (revision 4); the stage-C marker-transaction hook: RUN-8 (revision 7);
  - the ledger invariant checker and byte scan: RUN-11 (confirmation revision 8);
  - pack harness: PLAT-1;
  - credential-pattern data, matching and the fake-credential fixture convention: F-1, ahead of every consumer (review revision 3);
  - the ledger-erasure fields: AUTH-14.
- **External rows that never block the chain.** LV-12 and LV-14 hosted runners (each push is HUMAN-H5 or HUMAN-H6), the Docker hold, and the release-gate HUMAN rows HUMAN-H8 to HUMAN-H16 (H16: DCO, OQ-17).
- **Phase labels.** Each row's phase is `1a|1b · <plane>`. Plane chains interleave in dependency order; they are not contiguous blocks.

## Human prerequisites

| marker | what | owner | scheduled (trigger) | blocks | withheld until done | source |
|---|---|---|---|---|---|---|
| HUMAN-H1 (seq 1) | Round-1 budget (funded) | operator | SETUP | nothing (records the funding) | none beyond Q-57: no paid job runs without its own per-gate release | Q-57; spec §3.8; hand-off §6 |
| HUMAN-H2 (seq 102) | Provider-side spend limit on the model key | operator | before the first paid leg ticket | every paid leg ticket | every paid-leg result; without the limit each paid job is blocked (REQ-ARCH-1305) | Q-57 condition; REQ-ARCH-1208, -1305 |
| HUMAN-H7 (seq 103) | Any cell beyond the cap | operator | trigger ticket LEG-0 (re-checked at every leg ticket dispatch; first instances: the OQ-02 leg-table amendment and any re-run outside the allowance) | every paid leg ticket | claims on rows that need an unfunded new cell, a re-run outside the allowance, or spend beyond USD 162 | Q-57; spec §3.8 line 1006 |
| HUMAN-H3 (seq 104) | GATE-LIVE-0 release (90 run-equivalents, USD 4.18 expected / 27.00 at the ceilings; OQ-01 answer) | operator | before the paid GATE-LIVE-0 leg tickets | T101–T105 | every GATE-LIVE-0 live claim | Q-57 (released per gate, G0 first); spec §3.8 line 1004 as amended (amendments.md A-06) |
| HUMAN-H4 (seq 120) | GATE-LIVE-1 release (remainder within the cap) | operator | before the paid GATE-LIVE-1 leg tickets | T115–T119, T121 | every GATE-LIVE-1 live claim; LV-04, -06, -07, -09 and -13 have no re-run allowance | Q-57; spec §3.8 |
| HUMAN-H5 (seq 121) | LV-12 runner pushes (up to 3), one focused question each | operator | before each LV-12 run | T120 | the Linux claim; the 15 LV-12 rows stay platform-held | Q-58; Q-66; REQ-ARCH-1306 |
| HUMAN-H6 (seq 122) | LV-14 runner pushes (up to 3), one focused question each | operator | before each LV-14 run | T120 | Windows refusal evidence (OBS-X4-004) | Q-58; OBS-X4-004; REQ-ARCH-1306 |
| HUMAN-H8 (seq 131) | OBS-L4-002: trademark and common-law review of the name | operator | trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit) | the first public release only (never the build) | any publication or name claim | Q-74; Q-68 (Q-15); hand-off §7.5 |
| HUMAN-H9 (seq 132) | OBS-L4-003: maintainer and security staffing and the private reporting route | operator | trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit) | the first public release only (never the build) | any publication; the security-contact claim | Q-74; hand-off §7.5 |
| HUMAN-H10 (seq 133) | OBS-L6-003: deployment legal scope | operator | trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit) | the first public release only (never the build) | any publication; deployment-scope claims | Q-74; hand-off §7.5 |
| HUMAN-H11 (seq 134) | Publication-time purge decision (Q-60, Q-62; FND-O4-014) | operator | trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit) | the first public release only (never the build) | any publication; the REQ-ARCH-1504 exemptions hold until then | Q-74; hand-off §7.5 and §4.5 item 4 |
| HUMAN-H12 (seq 135) | OBS-L4-001: root quorum and approval of signing custody (ADR-32) | operator | trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit) | the first public release only (never the build) | signed releases; C0 checks only an unsigned or test-key manifest | hand-off §7.5; ADR-32 |
| HUMAN-H13 (seq 136) | OBS-L3-003: release-gate register row | operator | trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit) | the first public release only (never the build) | any publication the row governs | hand-off §7.5; build-owned-rows.csv |
| HUMAN-H14 (seq 137) | OBS-L3-004: release-gate register row | operator | trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit) | the first public release only (never the build) | any publication the row governs | hand-off §7.5; build-owned-rows.csv |
| HUMAN-H16 (seq 138) | DCO sign-off on chain commits (REQ-PLAT-601 re-homed to the release group) | operator | trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit) | the first public release only (never the build) | any publication; no DCO claim on the chain history (OQ-17 answer) | OQ-17 answer; amendments.md A-05 |
| HUMAN-H15 (seq 139) | OBS-U2-001: release-gate register row | operator | trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit) | the first public release only (never the build) | any publication the row governs | hand-off §7.5; build-owned-rows.csv |

The release-gate rows come from hand-off §7.5 (Q-74) and are scheduled at the first operator-approved public release gate, after a round's live exit. Round 1 publishes nothing (REQ-ARCH-1210).

## The pre-G0 build set

- **Method.** REQ-ARCH-1201 as revised: the pre-G0 build set is the dependency closure of the GATE-LIVE-0 leg tickets, computed over this plan's DAG. It is not the 178-row spine alone.
- **The DAG's edges** (`gen/build.py`):
  1. each ticket's explicit prerequisites (the maps' "depends on", resolved to tickets);
  2. consumer → owner for every shared decision;
  3. each G0 leg ticket → the owner of every row whose Appendix A hook runs on that leg at GATE-LIVE-0;
  4. LV-11 (T106) → every kit-owning ticket, because CI-11a runs every part's conformance kit at G0 (REQ-KRN-221).
- **The legs' required capabilities** (MAP-LEGS §3) follow from those edges. The package closure is 24 of the 25 C0 packages, all but `sandbox-linux`.
- **Scripts.** `gen/build.py` computes the set. `gen/checks.py` recomputes it independently from `tickets.csv` (the ancestors of the 8 G0 leg tickets) and checks that it is ordered before GATE-G1 and that nothing else is.
- **Spine-first.** Within the set, `gen/build.py` orders the spine-bearing tickets and their ancestors first. That set equals the whole pre-G0 set: all 99 tickets either own a spine row or are an ancestor of one, so each lands as early as its dependencies allow (Kahn order, ties broken by the authoring rank). The five LV-12-only spine rows sit in T108 and T109 (1b). They are conditional on a Linux claim and never gate exit (§3.4.1; REQ-ARCH-1502 (2)).
- **Members** (99): T1 PLAT-1, T2 MS-1, T3 F-1, T4 PLAT-2, T5 F-2, T6 MS-3, T7 TK0, T8 GRAPH, T9 F-4, T10 F-4b, T11 F-5, T12 F-6, T13 F-6b, T14 PLAT-3, T15 PLAT-4, T16 PLAT-5, T17 F-7, T18 F-8, T19 F-9, T20 F-10, T21 RUN-1, T22 F-11, T23 RUN-2, T24 RUN-3a, T25 RUN-3b, T26 F-12, T27 F-13, T28 RUN-7, T29 AUTH-1, T30 AUTH-2, T31 AUTH-3, T32 AUTH-13, T33 RUN-4, T34 RUN-5, T35 MC-1, T36 RUN-6, T37 RUN-8, T38 RUN-9, T39 RUN-12a, T40 RUN-12b, T41 RUN-13, T42 RUN-14, T43 RUN-15, T44 MC-2, T45 MC-3, T46 MC-4, T47 MC-8, T48 MC-4w, T49 AUTH-4, T50 AUTH-14, T51 HAR-1, T52 HAR-4, T53 HAR-5, T54 HAR-6, T55 AUTH-5, T56 AUTH-6, T57 AUTH-7, T58 AUTH-8, T59 MC-9, T60 MC-10, T61 MC-5, T62 AUTH-9, T63 AUTH-10, T64 HAR-2, T65 HAR-3, T66 HAR-7, T67 HAR-7b, T68 HAR-8, T69 HAR-9, T70 AUTH-11, T71 RUN-10, T72 RUN-11, T73 RUN-16, T74 AUTH-12, T75 HAR-13, T76 HAR-14, T77 HAR-15, T78 HAR-16, T79 HAR-17, T80 HAR-18, T81 HAR-19, T82 HAR-20, T83 AUTH-15, T84 AUTH-16, T85 PLAT-6, T86 MS-5, T87 HAR-10, T88 HAR-11, T89 HAR-12, T90 HAR-21, T91 MS-6, T92 MS-7, T93 MS-8b, T94 MS-8, T95 MS-10, T96 MS-11, T97 MC-11, T98 F-14, T99 F-15.
- **G0 leg tickets** (8):
  - first, model-free: T100 LEG-0 (harness, case pre-registration, claim report, SR-03 binding; it runs T72's ledger checker and byte scan);
  - paid, after HUMAN-H2 and -H3 (HUMAN-H7 is scheduled, never a hard dependency): T101 (LV-01) first, then T102 (LV-03), T103 (LV-02), T104 (LV-05), T105 (LV-10); then, model-free over the gate run's build and stores (SR-03): T106 (LV-11), T107 (LV-08).

## Fallback decision (hand-off §5.4; Q-56, Q-65)

- **The count.** There are **121 implementation tickets**. Markers, SETUP and the tail are excluded, and the 111 A-AC rows co-locate with their twins and add none. That is more than "about 85", so **the fallback fires: round 1 splits into 1a and 1b**.
  - 1a is the pre-G0 closure (99) plus the 8 GATE-LIVE-0 leg tickets and the GATE-G1 marker: 107 tickets.
  - 1b is 14 skeleton tickets after GATE-G1 (`Kind: skeleton`, no run line), planned later in `mode=extend`.
- **Ticket sizes.** No ticket overflows. Every budget is at most 1290 lines; 23 tickets sit at about 1,200 or more, each with the seam its source map names. 1b split candidates for the extend round: T118 (LEG-9 with MS-9) and T121 (seven legs' GATE-LIVE-1 halves plus the exit report; review revision 9).
- **What the split achieves.** 1a is itself 107 tickets, still above "about 85". Q-65 kept 1a defined as the GATE-LIVE-0 closure, and O5 was told the closure is larger than its 596/597-row proxy (§3.2 line 866). The split's effect is that only 14 tickets wait for 1a's results; 1a is most of round 1 (MAP-LEGS §7 item 3).
- **A smaller bound would need REQ-ARCH-1304's class rule and a row-by-row review.** None is proposed.

## Requirement-ID → ticket index

- **The file.** `req-index.csv`, with columns `req_id,owner,role`. The manifest lines are `req_id_pattern: REQ-[A-Z]+-[0-9]+` and `req_index_literal_from: 1`.
- **What it holds.**
  - Each of the 953 C0 ids has one implementation ticket as owner. Its role is impl, a-ac, review, property, later-slice or release, and an A-AC row is indexed to its twin's ticket.
  - The 40 spec-tier ids are `deferred(spec)`.
  - The C1, C2 and C3 ids are `deferred(round-2)`, `deferred(round-3)` and `deferred(round-4)`.
- **Excluded ids.** None of the 191 unused reserved-block ids appears (hand-off §3).
- **Later rounds.** Each later extend round re-owns its own `deferred(round-N)` rows in place.

## Decomposition decisions

### tail=full (verbatim from hand-off §1)

> tail=full (O6 hand-off, meta-plan §11). All three REC rows read live state, because round 1 has no production surface: it installs from packed tarballs and publishes nothing (REQ-ARCH-1210). The live state is therefore the CI read of every open chain PR plus the GATE-LIVE-1 evidence report. **REC.1** reads both, so that held, platform-held and release-gate rows enter the backlog with their homes. **REC.2** reads both, so that it reconciles landed tickets against the spec's per-requirement exit statuses (pass, hold, not-live, platform-held, release-gate; REQ-ARCH-1502). **REC.3** reads both and seeds the next `mode=extend` round, round 2a.

### Split rationale per plane

Rule: each ticket is as large as the `subagent` ceiling allows (about 1,200 changed lines, working set under half a context, X4's bands); merge where a shared decision would otherwise be severed; split only above about 1,300 lines after routed rows land.
- **Platform (PLAT).**
  - Workspace (T1) and sweeps (T4) come first.
  - Dependency, provenance and licence admission (T14–T16) land before the first satellite (MAP-PLAT K6).
  - The deployment seam (T85) sits in a new kernel-free C0 package row (OQ-05; amendment A-12).
  - Trains, release evidence and docs (T111–T114) are 1b.
  - Docs stay two tickets: 17 behavioural rows exceed one band (MAP-PLAT K4).
- **Foundation (F).** contracts is cut by seam family: scaffold and conventions (T2, MS-1); schema pipeline, digests, identity types and credential patterns (T3); envelope, outcomes and registry (T5); run seams and effect lifecycle (T9); accounting, pricing and compute types (T10); authority (T11); model, component and measurement, with ModelErrorClass@1 and PlanBinding (T12); harness control and flow, with the execution envelope and retry policy and the revalidate and resume-gate seams (T13). Then the testkit scaffold (T7), graph gate (T8), testkit modules (T17–T20), compose (T22, T26, T27), live-job control (T98) and NFT (T99).
- **Run (RUN).** The map's 16 candidates become 18:
  - RUN-3 splits into the SQLite store (T24) and lease, maintenance and chain (T25), because 9 routed rows overflow it;
  - RUN-12 splits into the recovery procedure (T39) and recovery guards and run close (T40), for 17 rows;
  - the map's named seams move REQ-RUN-230 to T25 and REQ-RUN-309 and -335 to T40.
- **Model and compute (MC).** The 11 candidates become 12: MC-4's workspace manifest splits out as T48 (MC-4w; review revision 9). The four Linux-helper platform rows go three to T108 and one (REQ-PLAT-224, relay bytes) to T109, so neither exceeds 1,300 lines.
- **Authority (AUTH).** The 16 candidates are kept; no merge stays under the ceiling (MAP-AUTH §2). The pointers AUTH-X1 and AUTH-X2 resolve to T24 and T113. AUTH-14 stays whole at 1,250 lines.
- **Harness (HAR).** The 21 candidates become 22: HAR-7's named split gives T67 (HAR-7b: KRN-508 to -511; review revision 9). Otherwise at the estimates and fallback seams MAP-HAR gives.
- **Measurement and surfaces (MS).** MS-4 is re-homed row by row (13 rows). MS-8 splits at its named seam into T93 (MS-8b, the default definition data; review revision 9), which lands first, and T94 (sdk, composition, sidecar entry point), which re-exports and census-checks it (confirmation revision 1). MS-2 merges with F-3 into the graph gate (T8), and MS-9 merges into the LV-09 leg ticket (T118).
- **Legs.** There are 13 leg tickets plus T121, the GATE-LIVE-1 exit ticket:
  - LEG-0 is the shared harness, on top of F-14's job control;
  - LV-12 and LV-14 share one runner ticket (T120);
  - T121 runs the G0 legs' G1 halves on the final build and owns REQ-SCOPE-300.

### Merges and splits against the maps

| Change | Rows | Reason |
|---|---|---|
| F-3 + MS-2 → T8 (GRAPH) | ARCH-112, -916, -913, -114, -900, PLAT-410 with MS-2's 12 and SCOPE-302 | MAP-F SD-20, MAP-MS SD-11 and MAP-PLAT D3 are one checker; MAP-MS says "Merge with F's … (one checker)" |
| F-3's PLAT-411 → T6 (MS-3) | REQ-PLAT-411 | Its release gates sit with the schema census and API reports |
| MS-1's DX-158 and MS-3's DX-122 → T3 (F-1) | REQ-DX-158, -122 (with SCOPE-312, the A-AC twin of DX-122) | One owner of canonicalize and of the single TypeBox source, where the first schemas are written |
| MS-9 → T118 (LEG-9) | REQ-DX-180, -500 | The same hand-rolled loop on tarballs (MAP-MS R8) |
| RUN-3 → T24 + T25; RUN-12 → T39 + T40 | listed in `gen/resolve.py` SPLITS and SEAM_MOVES | Overflow after routed rows; the maps' named seams |
| HAR-21's A-AC rows re-homed | POS-100, -101 → T16; POS-325 → T6; POS-219 → T26 | MAP-HAR §5 "re-home recommended"; SR-11 co-location |
| AUTH-7 at ceiling | ARCH-815 → T62 (AUTH-9) | AUTH-7 is at 1,250 lines |
| F-4 → T9 + T10 (F-4b); F-6 → T12 + T13 (F-6b) | ARCH-212, DX-157 → F-4b; ARCH-215, -216 → F-6b | Rehoming the accounting, pricing, spawn-env and harness-control types into contracts ahead of their consumers (review revisions 1, 2, 9) would overflow both |
| GRAPH → T7 (TK0) + T8 (GRAPH) | ARCH-913, -114, -900 → TK0 | Review revision 9: testkit scaffold, contracts S0 and language policy versus the graph rules |
| MC-4 → T46 + T48 (MC-4w); HAR-7 → T66 + T67 (HAR-7b); MS-8 → T93 (MS-8b) + T94 | SEC-516 to -518; KRN-508 to -511; DX-303, -305, -307, POS-508 | Review revision 9: the maps' named seams |
| Row moves | DX-147 → T51 (HAR-1); SCOPE-307 → T25; PLAT-409 → T118; RUN-230 → T24 (stored where the chain is written) | Review revisions 8 and 10 |
| Ledger invariant checker and byte scan → T72 (RUN-11) | no requirement row moves (SD-186) | Confirmation revision 8: bounds T100 (LEG-0) |
| GATE-LIVE-1 exit ticket added | REQ-SCOPE-300 (XP:LEGS:gate-live-1) | Someone must run the G1 halves of the G0 legs on the final build and write `RoundOneExit` |

### Label resolution

Every cross-plane label resolves to a concrete ticket in `gen/resolve.py` LABELS, each with the twin it follows: the 38 `<PLANE>:<part>` rows of MAP-F, the 6 of MAP-RUN, the 44 `XP:` rows of MAP-PLAT, the 2 AUTH pointers and MS-4's 13 rows. Receiving tickets were re-sized: routed rows raised the budgets in `plan_data.T`, and RUN-3 and RUN-12 split.

### A-AC co-location record

- **The check.** The 111 A-AC rows are checked by `gen/checks.py` against the twins named in the maps' §5 tables and the label twins. Each of the 108 with a C0 twin is owned by its twin's ticket.
- **The three with no C0 twin:**
  - REQ-POS-101: its twin is "the §13.3 licence rows", with no single id; placed with them in T16;
  - REQ-POS-1308: a negative CI rule with no twin; it stays in T90 (MAP-HAR);
  - REQ-SCOPE-107: no design twin; the only requirement for the build secret scan, in T4 (MAP-PLAT G7).
- **REQ-SCOPE-307** is now with its twin REQ-RUN-330 in T25 (RUN-3b: lease and fence; review revision 10). Its key-derivation clause remains a design-governs record against REQ-RUN-320/-321.

### SR-11 conflicts

A design-governs record is a superseded clause, kept with both ids. Stricter safety-bearing candidates go to the operator.

- **The design governs (superseded clause → design row):**
  - POS-506 → KRN-518 (triggers "from the model profile");
  - POS-512 → KRN-202 ("replace built-ins by name", if the ticket confirms a conflict);
  - SCOPE-307 → RUN-320/-321 (a key from the call id);
  - SCOPE-320 → RUN-210 (the design is stricter);
  - POS-1302 → SEC-211 ("unless an explicit grant allows them");
  - POS-800 → RUN-114/-200 ("stable name");
  - POS-808 → RUN-300 (per-tool journal opt-out);
  - POS-817 → RUN-404 ("unless an explicit migration is declared", at C0);
  - POS-821 → RUN-343/-314 (re-run with the same key);
  - POS-1003 → OBS-315/-303 (vocabularies only). Its "recorded operator override" clause is not superseded: REQ-KRN-114 (T64) states the override (review revision 10, record corrected);
  - POS-1113 → OBS-304 (the purposes "review" and "curation");
  - POS-602 → KRN-415 (the error-class names);
  - POS-604 → SEC-501;
  - POS-201 → KRN-104 (`blocked`/`aborted`);
  - POS-702 → KRN-116 ("a step ends");
  - POS-323 → SEC-112/ARCH-1500 (per-call grant outside the sandbox);
  - POS-401 → KRN-120 (forced tools-disabled final step);
  - POS-301 → KRN-423 (added/removed deltas);
  - POS-205 → KRN-501/-502 ("outside the cacheable prefix");
  - POS-211 → SEC-409 ("off unless configured");
  - POS-103 → KRN-523 ("model named in the profile");
  - POS-207 → RUN-309 (`not-started`);
  - POS-1303 → SEC-210 (allow-by-default as recorded configuration);
  - POS-503 → SEC-500 ("no teardown at run end");
  - POS-408's `allow` network mode → ARCH-1500.
- **Stricter and safety-bearing, to the operator (OQ-03):** POS-518, POS-209, POS-408 (all of `.git` read-only), SCOPE-309 and SCOPE-311. POS-1306 is OQ-04.

### Recall residual record

- **The table.** `gen/residual.py` parses MAP-LEGS §6 into `gen/out/residual.csv`: 150 (leg, row) pairs, 108 U and 42 B, with per-leg tallies equal to MAP-LEGS §8.
- **The check.** `gen/checks.py` checks that every pair appears as unscorable in its leg ticket's brief. Owning part tickets carry an OQ-02 note.
- **G0 spine impact.** 16 G0 spine rows are affected. OQ-02 is answered (Mixed): GATE-G1 counts one of them among its 118 only once amendment A-07 defines its condition; until then the row is unscorable, never passed.
- **Rows recorded elsewhere.**
  - Already recorded by X4r1 as not observed (`leg-corrections.csv`:45, :40): the reasoning clauses of KRN-305, OBS-302, RUN-210 and KRN-333, and POS-522's container clause.
  - Rows defined on another leg are bound there; the leg briefs cite MAP-LEGS §6.

### Gaps

All 132 map gaps and risks are classified in `gaps.md`: 34 settled, 56 implementation choices with a named ADR owner, and 42 operator questions mapped to OQ-01 to OQ-22 (OQ-18 is this plan's own question). All 22 questions are answered (22 status lines), and `amendments.md` lists 18 amendments, A-01 to A-18.

### Map defects reported (not silently fixed)

1. **Withdrawn (review revision 10).** v1 called MAP-PLAT's twin REQ-RUN-330 for REQ-SCOPE-307 a defect. The review showed REQ-RUN-330 is the right twin for the lease, heartbeat, intent and cancellation clauses, and the row now sits with it in T25.
2. **Conflicting placement proposals across maps were resolved by the assigning map's label:** POS-502 (MAP-F label HAR:kernel vs MAP-RUN's RUN-15), and POS-623 and POS-811 (MAP-RUN's twins vs MAP-MC's advisory).
3. **Hand-off §5.7 groups REQ-PLAT-615 with the release-group NONE rows, against Appendix A's hook.** Classified settled; see `gaps.md` MAP-PLAT G11.

### Revision 1: Phase-4 review dispositions and operator answers

The review (`plan-review-verbatim.md`, SHA256 `6bf84ce0…ebe2`: PASS 1, PARTIAL 5, FAIL 3) asked for a bounded revision with no re-cut. The answers are in `operator-answers.md` (SHA256 `43b3dc98…ed81`).

| rev | disposition |
|---|---|
| 1 | **Applied.** Every consumer edge the review names is restored, re-owned or argued (check `review-edges`):
  - MS-1 now precedes F-1 and owns the contracts scaffold;
  - harness control types moved to F-6b;
  - the accounting, pricing, spawn-env and PlacementCredentials types moved to F-4b;
  - KindSpec shape to F-2;
  - chain to RUN-3a;
  - STATE-PRES-1 to HAR-13;
  - the instruction-manifest type to F-6;
  - the content-release decision type to F-5;
  - the location-only format and lifecycle config to PLAT-1.

  **Argued, not added**, each in `sd_data.py` ARGUED:
  - the SBPL generator → MC-9 (MC-9 supplies the endpoint the generator admits);
  - CompiledAuthority → AUTH-13 (AUTH-13 supplies the custody paths as data; the deny is AUTH-4's REQ-SEC-438);
  - R0–R9 → PLAT-2 (the sweeps use PLAT-1's scanner). |
| 2 | **Applied.**
  - F-4b owns `Value<T>` and the PriceRecord family.
  - RUN-5's functions live in contracts.
  - The decision texts are fixed, and MC-2 and MC-3 are added as consumers. |
| 3 | **Applied.**
  - One owner, F-1 (T3), for the data, the matching and the fake-credential fixture convention, ahead of every consumer.
  - PLAT-2 moves to T4, after F-1; the program sweeps stay in force until it lands (hand-off §4.5). |
| 4 | **Applied.**
  - The check-result record returns to PLAT-1.
  - RoundOneExit statuses and `platformsClaimed` go to F-7.
  - The GATE-LIVE-0 claim report and the SR-03 binding go to LEG-0 (T100). |
| 5 | **Applied.**
  - Custody topology reclassified as class 1 (S4:314, :890; REQ-SEC-400, -418, -434).
  - T32 and T59 are re-scoped as modules of the one sidecar.
  - The entry point goes to T94. |
| 6 | **Applied.**
  - Case pre-registration and manifest go to T100.
  - T101 (LV-01) runs first, and T106 and T107 run after the composed legs.
  - GATE-G1 depends on T100–T107. |
| 7 | **Applied.**
  - HUMAN-H7 is no longer a dependency.
  - T120 waits on HUMAN-H1, -H5 and -H6 only.
  - T121 does not depend on T120.
  - Injections are split by gate and rows listed by id in the leg briefs.
  - RERUN is assigned to GATE-LIVE-0. |
| 8 | **Applied.**
  - REQ-DX-147 → HAR-1.
  - KindSpec.owner enforcement has one owner, RUN-1.
  - A ledger-checker decision row is added (LEG-0) and removed from LV-01's scope.
  - Public injection-seam decisions go to RUN-9 (INJ-01a, wrapping RUN-7's delivery table), MC-2, MC-4 and MC-9. |
| 9 | **Applied.**
  - Splits: TK0/GRAPH, MC-4w, HAR-7b, MS-8b, plus F-4b and F-6b from revisions 1 and 2.
  - F-5 and F-6 re-sized.
  - T118 and T121 recorded as 1b split candidates.
  - The count is now 121. |
| 10 | **Applied.**
  - SCOPE-307 → T25; map defect 1 withdrawn.
  - The POS-1003 record corrected.
  - PLAT-409 co-located with its fixture in T118.
  - T82 and T58 reworded to name OQ-14 and OQ-09 as pending. |
| 11 | **Applied.**
  - MAP-RUN G-4, MAP-MS R5 and MAP-AUTH R13 → OQ-19; MAP-MC R4 → OQ-20 (with REQ-OBS-302 folded into GATE-G1's count); MAP-AUTH G3 → OQ-21; MAP-LEGS 7 → OQ-22.
  - Ruling checks added: OQ-04 (Q-64, REQ-ARCH-1304; option B withdrawn), OQ-05 (the hold blocks exit; the contracts wording read as in OQ-06), OQ-06 (record corrected), OQ-17 (REQ-ARCH-1502 (1) and (3)).
  - OQ-07's latest position moved to T5. |
| 12 | **Applied.**
  - REQ-ARCH-1300 and -1502 and every per-leg pass and hold are quoted in full (check `gate-quotes`).
  - HUMAN-H7 is triggered by ticket T100; HUMAN-H8 to -H16 by GATE-G2 (BM-TICKET-05). |

**Operator answers applied:**
- OQ-01: GATE-LIVE-0 at 90 runs (HUMAN-H3; T103, T105). LEG-4's reservation is 166, with 118 used and 42 spare (this line read 160 until Revision 4).
- OQ-02: Mixed (A-07).
- OQ-06 A.
- OQ-07: #2 registered (A-01); #1 and #3 as refusals or existing records.
- OQ-12 A.
- OQ-15: three amendments (A-02 to A-04).
- OQ-16 A.
- OQ-17: DCO → HUMAN-H16, and REQ-PLAT-601 re-homed (A-05).

`amendments.md` lists every required amendment; none is written here.

### Revision 2: confirmation-review dispositions and the batch 3–5 answers

The confirmation review (`plan-confirmation-verbatim.md`, SHA256 `7053859e…cef3`: 4 PASS, 2 PARTIAL, 1 FAIL) listed eleven remaining revisions, all mechanical. The batch 3–5 answers are in `operator-answers.md` (SHA256 `b8c23f9a…f0d1`), whose ticket-id note maps the first batch's ids to this plan's (the review's minor item 5). Ids are v3: the only change from v2 is the swap that puts MS-8b at T93 and MS-8 at T94. A fresh context finished this revision after a file-truncation incident; the four affected files were restored, re-hashed and re-mapped first (`progress.md`, Heartbeats 9 and 10; scripts in `gen/rev2/`).

| rev | disposition |
|---|---|
| 1 | **Applied.** MS-8b (T93) now lands before MS-8 (T94), which depends on it. T94 keeps REQ-DX-110, -330 and REQ-KRN-231 and consumes T93's definitions (SD-165, owner T93). `gaps.md` MAP-MS G6 is updated. Check `ms8b-first`. |
| 2 | **Applied.** ExecutionEnvelopePolicy, RetryPolicy (with the decideRetry contract) and ModelErrorClass share one contracts declaration site, T13 (F-6b), after the model facts in T12 (K1:706–721; U1:593). One decision row (SD-191) carries the fixed consumer list, and the F-4b and model-seam decision texts point to it. Check `colocated-types`. |
| 3 | **Applied.** PlanBinding goes to T12 (F-6, `contracts/run`) with its own decision row (SD-192), consumed by T51 (REQ-DX-147's owner), T90's binder, T23 and T26. Check `inversions`. |
| 4 | **Applied.** The backend-neutral SandboxProfile shape is in T11 (F-5; SD-193), ahead of T46, T48, T49, T56 and T61. T49's CompiledAuthority holds per-placement instances only. `gaps.md` MAP-MC R6 is updated. |
| 5 | **Applied.** A revalidate seam type in T13 (SD-194) is consumed by the recovery tickets T39, T40 and T41, by T63 (the implementation) and by T78. |
| 6 | **Applied.** An injected start-up and resume-gate seam type in T13 (SD-195) is consumed by T78 and T41; T84 implements the gate behind it. |
| 7 | **Applied.** T37 (RUN-8) states the marker-transaction hook through which stage C commits (ADR-06; SD-196), and T58 consumes it. |
| 8 | **Applied.** The ledger invariant checker and the byte scan move to T72 (RUN-11, 1100 lines; SD-186), which T100 and every leg ticket consume. T100 drops to 950 lines; it owns 5 decisions and consumes 27. `gaps.md` MAP-LEGS 5 is updated. Check `leg0-split`. |
| 9 | **Applied** by citing `package-graph.csv` in both places: the paragraph under Cross-cutting invariants grounds T3's credential-pattern matching and T34's (RUN-5) accounting functions in the contracts row's "pure contract functions". OQ-05 and OQ-06 were answered without a contracts placement, so no reading of the wording is pending. |
| 10 | **Applied** in `open-questions.md`. OQ-04 A is reworded as an in-place amendment of REQ-POS-1306 with the Q-64 check, and its latest position is before T54 and T61. OQ-08 C, OQ-10 A, OQ-11 B and OQ-13 B now say that an unscorable cell holds its row and blocks exit unless a REQ-SCOPE-316 waiver exists, and no longer cite "OQ-02 B". OQ-10 C and OQ-14 A are checked against REQ-ARCH-1304. OQ-20's tickets are corrected (REQ-RUN-210 T33, REQ-KRN-305 T35), and its latest position is before T33. |
| 11 | **Applied.** The Gaps paragraph, the summary and the amendments range are computed from `gaps.md`, `open-questions.md` and `amendments.md`. The G0 spine impact, the GATE-G1 claim conditions, the deployment-seam note and the ledger-checker owner are current. `gaps.md` MAP-LEGS 3's closure count is 99. |

**Operator answers applied (batches 3–5):**
- OQ-03: items 1 and 2 as extra ACs in the twins' tickets; items 3–5 amended (A-08 to A-10).
- OQ-04: a minimal structural mode in REQ-POS-1306, amended in place (A-11).
- OQ-05: a new kernel-free C0 package row (A-12).
- OQ-08: the instructions loader writes `trust.*` (A-13).
- OQ-09 A and OQ-10 A, with no amendment; OQ-10's LV-04 cell holds unless waived.
- OQ-11: `heniochos/preset/readonly-commands@1` adopted (A-14).
- OQ-13: `registry-readonly` is the npm registry; `code-host-readonly` refuses (A-15).
- OQ-14: HTTP MCP servers refused, their HTTP clauses later (A-16).
- OQ-18: the 1b `mode=extend` run is pre-authorized (below).
- OQ-19: item 1 amended (A-17); items 2 and 3 are ADRs in T110 and T31.
- OQ-20: the reasoning clauses move to later slices (A-18), and REQ-OBS-302 stays in GATE-G1's count.
- OQ-21 A and OQ-22 A, with no amendment.

### Revision 3: second-confirmation dispositions

The second confirmation (`plan-confirmation2-verbatim.md`, SHA256 `64ef3594…92cf`) found the plan sound apart from two fixes, which touch only text and type placement, and flagged one item for the coordinator. Ids, order, sizes and the partition are unchanged.

| defect | disposition |
|---|---|
| 1 | **Applied.** ModelErrorClass@1 is declared in T12 (F-6) beside ModelError and the model seam (K4:445–449; U1:347 puts it in contracts `/model`), in SD-039, which T13 now consumes. ExecutionEnvelopePolicy and RetryPolicy stay in T13 and consume it (SD-191). This corrects Revision 2's row 2. Check `colocated-types` now asserts this placement. |
| 2 | **Applied** in `amendments.md`. A-12 names X1 `public-surface-joins.csv` line 128 (the `server::deployment` census row to re-home) and one `census-supplement-o3.csv` row for the new package, beside `package-graph.csv`. A-13 names X1 `event-registry.csv` lines 406–408 (`trust.admission.*`): `semantic_owner` stays `trust`, and the instructions loader becomes their C0 writer. A-14 has no artifact: `reserved-values.csv` has no preset domain, so the preset is `authority` part data, as A-15's presets are. |
| 3 | **For the coordinator; not changed here.** The proposed pre-authorization is voided by a spec-hash change, and writing A-01 to A-18 changes that hash, so the recorded row needs a carve-out naming those approved amendments. |

### Revision 4: the coordinator's rulings on contract reviews A, B and C

The three contract reviews (`contract-review-A-verbatim.md`, `-B-` and `-C-`) found ownership overlaps, two missing dependencies and a double-counted run figure. The coordinator ruled on each: the earlier ticket owns a decision unless stated, and the other consumes it. Ids, order, sizes and the partition are unchanged.

| ruling | disposition |
|---|---|
| A-D1 | T5 owns the REQ-ARCH-122 run-outcome set (SD-028), and T13 consumes it: its `run.terminal@1` does not redeclare it. SD-042 keeps only what T5 does not declare. |
| A-D2 | T34 owns the exact Decimal/Money arithmetic and the unknown-propagating fold (SD-065); T10 declares the types only (SD-033). |
| A-D3 | T10 declares the BudgetMeter seam type; T36 implements it (SD-066), and any API change goes through T10's declaration. |
| A-D4 | T9 owns the pure idempotency-key derivation and the class and mode types (SD-032). T28's SD-067 is only REQ-RUN-320/-321's input and exclusion rule over it; there is no second derivation. |
| A-D5 | T28 owns the attempt-cap rule and the durable count (REQ-POS-803; SD-197); T40 owns settle-on-cap over the dispatch markers (REQ-RUN-341) and consumes it. |
| A-D6 | `DispatchPermit` stays T37's (SD-068); T28 neither consumes nor references it. |
| A-D10 | T2 owns the one code-free validator engine (SD-154), and T3 consumes it: its bounded `Check` (REQ-PLAT-226) applies its bounds over it. REQ-DX-125 and REQ-PLAT-226 both ask only for non-generating validation, so the spec requires no second engine. |
| B-11 | T61 owns the local process-group ComputeFence (SD-097); T46 keeps only the seam or fake, and T39's scope points to T61. |
| B-12 | SD-188 (T44) is in-process scripted provider responses only, with no 529; SD-190 (T59) owns the fault hop, including INJ-10f's 529 with retry-after. |
| B-13 | One static-prefix × max-iterations helper, owned by T53 (SD-198); T67 calls it. |
| B-14 | T42 owns the long-HITL typed refusal value and the OQ-12 ADR (SD-199); T56 consumes it. |
| C-D5 | The freeze/quiesce primitive is in SD-071 (T71), because REQ-ARCH-929 needs it there; T83 consumes it and keeps the erase-coordinator sequence (REQ-PLAT-527, -529) as SD-124. |
| C-D8 | T94 owns the policy-file reader (SD-200); T95 consumes it. |
| C-D9 | `run.cause@1` is T13's (SD-042); T86's SD-159 no longer claims it. |
| C-D1 | The GATE-LIVE-1 halves are 132 run-equivalents, about USD 6.12 / 39.60: LV-01 36, LV-02 32, LV-03 5, LV-05 20, LV-10 39. Each is X4 `round1-spend.csv`'s G1 half (45 − 9, 40 − 20, 10 − 5, 40 − 20, 60 − 30) plus X4r1's GATE-LIVE-1 cells: CELL-02a, -02b and -02d and CELL-02c's 3 GATE-LIVE-1 runs on LV-02; CELL-10a and -10c and CELL-10b's 3 on LV-10 (`gate-scope-summary.txt`). CELL-02c's and CELL-10b's GATE-LIVE-0 runs are in the 90-run share (amended §3.8), and GATE-LIVE-1 has no re-run. LV-04 is 166 run-equivalents reserved (160 + CELL-04b and CELL-04e), 118 used and 42 spare (`leg-amendments-r1.csv` line 123). T121's and T115's live stages and Revision 1's LV-04 note are corrected. |
| B-23 | T64 depends on T61. |
| C-D15 | T107 depends on T106. |

**Briefs whose text changed in Revision 4** (55): T2, T3, T5, T9, T10, T13, T19, T22, T27, T28, T34, T35, T36, T37, T39, T40, T41, T42, T43, T44, T45, T46, T51, T53, T54, T56, T59, T61, T64, T65, T67, T71, T72, T78, T79, T82, T83, T84, T86, T87, T88, T91, T94, T95, T96, T100, T101, T103, T104, T105, T107, T108, T115, T118, T121. The contract writers re-confirm each against its contract.

### Revision 5: the erratum and two cross-ticket rulings

The Amendment 1 erratum (commit dac1548; spec `134431b2…8bfa`, 9,411 lines) changed only lines 8, 946, 1311, 2721, 3002, 4980, 5804, 5854 and 6753 in place. A-21 amends REQ-KRN-228 (line 1311): "`toPlan()` always succeeds for any expressible plan, except that a credential-pattern value is refused under REQ-SEC-401". The contracts' confirmation reviews found two cross-ticket items, and the coordinator ruled on both.

| ruling | disposition |
|---|---|
| SD-201 | **Added.** SD-201: the credential-pattern half of REQ-SEC-401 at `toPlan()` over T3's matcher (SD-175), with a hook for the keyed-fingerprint half. Its owner is T27 (F-13). T60 (MC-10) consumes it: it adds the keyed-fingerprint half through the hook and builds no second pattern refusal. Both plan rows are updated. REQ-KRN-228 itself stays with T22, which lands before T27; its `toPlan()` contract should point to SD-201 for the A-21 exception. |
| Parked runs | **The rows decide it for T83.** REQ-ARCH-929 (line 1215; T71) names only "live and suspended runs are cancelled and observed stopped as part of quiescing". REQ-PLAT-529 (line 2564; T83) requires "live/suspended/parked cancellation … before key destruction". REQ-RUN-406 (line 1625) says only "a recorded `unpark` … or a cancel" moves a parked run on. No row widens the primitive, so T71's SD-071 is unchanged. T83 owns a recorded cancel of parked runs before it calls the primitive, and SD-124 says so. REQ-PLAT-527, -528, -531 and -533 (lines 2562–2568) name no quiesce step. |

**Briefs whose text changed in Revision 5** (8): T27, T60, T83, T84, T115, T116, T117, T120. T115, T116, T117 and T120 changed only in the order of their dependency line: `gen/build.py` now sorts it deterministically, where a HUMAN-H1/GATE-G1 tie had followed per-process string hashing.

### Phase-4 review

v1 was reviewed (Revision 1), v2 was confirmation-reviewed (Revision 2), and v3 had a second confirmation (Revision 3). Revision 4 applies the coordinator's rulings on the contract reviews, and Revision 5 the two rulings after the erratum. This revision awaits the coordinator's re-check. Nothing here is self-certified beyond `checks.txt`.

## Operator pre-authorization (for the coordinator to record in the ledger)

This is proposed as a `pre-authorization` row in GATE DECISIONS (BM-GATE-09). It is not a gate decision.
- **Words, verbatim** (Q-23 2026-11-11 build-authorization addendum; transcript receipt 2026-11-11T19:01:26Z): "Ok, I authohrize all of this in advance. Proceed. At the end we should update the founding PR for the code repo and I'll review before we merge".
- **Items:**
  - the `decompose-spec` seed run of hand-off §1, including `build-memory init`;
  - `orchestrate-build` over `docs/tickets/`;
  - `implement-spec` per chain ticket T1–T107;
  - the round-1b `decompose-spec mode=extend` run, after the operator dispositions GATE-G1's readout (OQ-18, answered verbatim: "Yes, covered (Recommended)", option text: "Record a pre-authorization for the round-1b extend run; it runs after you disposition the first gate's readout. (The gate itself still pauses for your decision.)");
  - T108–T121 only once that `mode=extend` round has written their skeleton bodies.
- **Expires:** the founding-PR update after DOC.2, which the operator reviews before any merge.
- **Voided by:** the operator's withdrawal; a change of the spec hash `778aeb29…e972`; or a material new fact (BM-GATE-09).
- **Not covered**, by the addendum's own text:
  - each paid job's release (HUMAN-H1–H4, -H7);
  - each runner push (HUMAN-H5, -H6);
  - accounts, purchases and publication;
  - Docker repair or prune;
  - any push other than to `program/wave-1`;
  - merging.
- **It answers no gate.** GATE-G1, GATE-G2 and GATE-ACCEPT, and every HUMAN row, stay the operator's.

## Open questions for the operator

None is pre-answered. Each is in `open-questions.md` with options, ruling lines, consequences, a recommendation and its latest chain position. Answered ones carry their status line.

- **OQ-01** (answered): GATE-LIVE-0's release is 6 run-equivalents short
- **OQ-02** (answered): The recall residual: 150 composed rows whose condition the leg never defines
- **OQ-03** (answered): SR-11 candidates: stricter, safety-bearing A-AC clauses
- **OQ-04** (answered): Read-only and plan mode at C0 (REQ-POS-1306)
- **OQ-05** (answered): No C0 package home for the DeploymentSupervisor (REQ-PLAT-325)
- **OQ-06** (answered): The C0 home of the shared `evaluate(evidence, policy)` (REQ-PLAT-218, -219, -614)
- **OQ-07** (answered): Registry entries a C0 write needs that are not registered
- **OQ-08** (answered): C0 trust records (MAP-HAR G-TRUST)
- **OQ-09** (answered): C0 standing grants (MAP-AUTH G2)
- **OQ-10** (answered): No C0 consumer of the custody MAC mint and verify (MAP-AUTH G1)
- **OQ-11** (answered): `heniochos/preset/readonly-commands@1` is not defined (MAP-AUTH G5)
- **OQ-12** (answered): The C0 slice of long-HITL (REQ-SEC-623, REQ-RUN-624)
- **OQ-13** (answered): The egress preset host lists (MAP-MC G3)
- **OQ-14** (answered): MCP over HTTP at C0 (MAP-HAR G-MCP-HTTP)
- **OQ-15** (answered): C0 slice boundaries that change a row's meaning
- **OQ-16** (answered): Toolchain installs and operator-supplied local inputs
- **OQ-17** (answered): DCO sign-off on agent-authored chain commits (REQ-PLAT-601)
- **OQ-18** (answered): Authorization of the 1b planning run (`decompose-spec mode=extend`)
- **OQ-19** (answered): Three C0 readings that fix a row's meaning
- **OQ-20** (answered): Reasoning clauses no round-1 run can observe
- **OQ-21** (answered): Which component reads the operator and user policy files (MAP-AUTH G3)
- **OQ-22** (answered): Starting the engine on the LV-14 Windows runner (MAP-LEGS item 7)

## Checks

```
Checks over the frozen plan (python3 docs/planning/work/DECOMP/plan/gen/checks.py)
PASS coverage-953: union of the 7 assignment CSVs is exactly the 953 C0 ids once each — 953 rows, 953 distinct, 953 C0
PASS coverage-2333: req-index owns all 2,333 Appendix A ids exactly once with the tier rule — rows 2333, distinct 2333, C0 owned by tickets 953, spec 40, round-2 1043, round-3 270, round-4 27, bad 0, reserved-block ids 0
PASS a-ac: every A-AC row co-located with its twin's ticket — 111 A-AC rows; 108 with a C0 twin co-located; 3 without a C0 twin (recorded in plan.md): REQ-POS-101(twin none), REQ-POS-1308(twin none), REQ-SCOPE-107(twin none)
PASS dag: every depends_on points backward and the DAG is acyclic — 148 rows, 271 edges, 0 forward or unknown, Kahn visited 148
PASS shared-decisions: one owner each, earlier than all consumers — 201 decisions, 1707 consumer links, 0 violations 
PASS pre-g0: the GATE-LIVE-0 leg closure is ordered before GATE-G1, and nothing else is — closure 99 tickets + 8 G0 leg tickets = 1a 107; after GATE-G1: 0; non-closure before it: 0
PASS residual: every leg ticket lists its leg's residual rows as unscorable — 150 residual pairs (U 108, B 42) checked against 15 leg-ticket briefs; uncovered 0 
PASS grammar: ids and filenames match layout.md, unique sequence, lexical order = chain order — 148 rows; bad ids 0; bad files 0; unique seq True; lexical order True
PASS fallback: implementation-ticket count and decision — 121 implementation tickets (markers, SETUP and tail excluded; A-AC rows add none) > about 85 -> round 1 splits: 1a = 107 tickets before GATE-G1, 1b = 14 skeletons after it
PASS size: no ticket over about 1,200 lines beyond the 1,300 split threshold — max 1290; at or above 1,200: 23 tickets
PASS gaps: every map gap and risk classified exactly once; every class-3 gap in open-questions.md — 132 inventory items; classified 132 (class 1: 34, 2: 56, 3: 42); missing 0, duplicated 0, unknown 0, class-3 without OQ 0; 22 open questions 
PASS review-edges: every consumer edge the review names is restored (owner earlier) or re-owned to it, or argued in plan.md — 43 named edges: 40 restored or re-owned, 3 argued (macOS SBPL profile gener<-MC-9; CompiledAuthority<-AUTH-13; Isolation and graph rule<-PLAT-2); owner-after-consumer violations 0 
PASS gate-g1: GATE-G1 depends on every GATE-LIVE-0 leg ticket — GATE-G1 depends on T100,T101,T102,T103,T104,T105,T106,T107; G0 legs T100,T101,T102,T103,T104,T105,T106,T107
PASS markers: no HUMAN-H7 hard dependency; the LV-12/14 ticket waits on no model-key row; exit not coupled to LV-12/14 — HUMAN-H7 dependents 0; T120 depends on HUMAN-H2: False; GATE-G2 ancestors among H5/H6/T120: none
PASS injections: every leg brief splits its injections by gate and lists its rows by id — 14 leg tickets with runs checked; unsplit none
PASS gate-quotes: every gate criterion and per-leg pass/hold quoted in full in plan.md — spec quotes incomplete: none; live-legs.csv rows incomplete: none
PASS inversions: none of the four part-name inversions remains, and the PlanBinding edge holds (confirmation revisions 3-7) — 5 named seams checked (SandboxProfile->T46; revalidate->T39,T40,T41; resume gate->T78; C-fold hook T37->T58; PlanBinding->T51,T90); failures none
PASS ms8b-first: MS-8b lands before MS-8, which depends on it and consumes its definitions (confirmation revision 1) — MS-8b T93 (seq 94) before MS-8 T94 (seq 95); REQ-DX-110, -330 and REQ-KRN-231 in T94; failures none
PASS colocated-types: ModelErrorClass@1 is declared in F-6 beside ModelError and the model seam; ExecutionEnvelopePolicy and RetryPolicy share F-6b, after F-6 and consuming it (second confirmation, defect 1) — ModelErrorClass@1 in T12 (SD-039); envelope and RetryPolicy in T13 (SD-191); failures none
PASS leg0-split: the ledger invariant checker and byte scan are owned by RUN-11 and consumed by LEG-0, which is below the ceiling (confirmation revision 8) — owner T72; T100 budget 950, owns 5 decisions, consumes 27; failures none
PASS oq-answered: all 22 open questions are answered (status lines and oq_data.ANSWERED), no brief withholds an AC, and every cited amendment is listed — 22 questions, 22 status lines, 22 ANSWERED; amendments A-01..A-18 (18, cells [8]); cited 17; briefs still withholding none
RESULT PASS (0 failing)
```
