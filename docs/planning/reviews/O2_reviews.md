# O2 — Independent fresh-context reviews: consolidated lens findings

**Stream:** O · **Kind:** review
**Researched:** 2026-11-10
**Author:** O2 unit worker — a fresh Claude Code `general-purpose` context (model `claude-opus-5-5`, effort `xhigh`), launched and runtime-verified by the coordinator; consolidation window 2026-11-10T18:45:14Z–2026-11-10T19:15:59Z
**Ledger rows covered:** O2
**Allocated REQ range:** none (O2 emits no requirements)
**Pins:** `docs/2_canonical_spec.md` SHA256 `f69c29ee18e1e43d88b07aeeb47736a9d22d63566095dc8a26d5050241dd3e9f`; shared lens prompt `docs/planning/work/O2/lens-review-prompt.md` SHA256 `74b926d892dd2faacd62de97c24e0754268b8528bb40611045d6274b040249e5`; consolidation dispatch `docs/planning/work/O2/compile-dispatch-prompt.md` SHA256 `ca28994af4fd678a8988a43382040da249572e39b68641da5b00abd26697cf58`; repository program/wave-1 at `4c74f5907aedbfd88e9a6812a4348b5eef8517f9`; the eight lens-report SHA256s are in §1 and the appendix
**Confidence overall:** high for the consolidation itself (every lens finding and routed id is accounted for by kept scripts and a hand check); each finding's own confidence is its lens's, and no lens claim was re-verified here

This note consolidates, de-duplicates and routes the eight O2 lens reviews of the canonical spec draft. It does not re-review the spec. Every claim in §2 is attributed to its lens; the lens's severity is never changed, and the worker's own view appears only in marked coordinator notes. The eight reports are reproduced byte-exact in the [appendix](#appendix), because their WIP copies sit in the gitignored `docs/planning/work/`.

## 1. Method and provenance

<a id="s1"></a>

**Lenses.** The coordinator ran O2's lens reviews as eight separate, fresh, read-only Claude Code contexts (`general-purpose`, model `opus`, effort `xhigh`). It held each one and verified every assistant entry as `claude-opus-5-5` at `xhigh` (launch records `docs/planning/work/_coordinator/2026-11-10-O2-lens-<lens>-launch.json`, outside this note's write scope). Meta-plan §10's seven lenses are all present, with architecture coherence split into two lenses: kernel/runtime/ontology and orchestration/hosting/observability/convergence.

| lens | agent id | report stamps (start–end, from its Conduct section) | report SHA256 | bytes | tally c / M / m / n | findings | routed ids |
|---|---|---|---|---|---|---|---|
| [architecture-1](#a-architecture-1) | `ac750defd7d533034` | 2026-11-10T17:07:25Z–2026-11-10T17:34:29Z | `e3b3a20b79e1d9b7f60d3cc24f59e93059e9e8ee8a7c5341af5a12e3ce1af4c0` | 19367 | 0 / 4 / 9 / 3 | 16 | 113 |
| [architecture-2](#a-architecture-2) | `ae3256d8b248028da` | 2026-11-10T18:10:49Z–2026-11-10T18:29:40Z | `c80d507fa18dc822eb71ff24c8efe6861113b3dfd7bede32c9ada32c665f90de` | 23079 | 0 / 7 / 13 / 4 | 24 | 152 |
| [security](#a-security) | `a30280d0375707812` | 2026-11-10T17:07:23Z–2026-11-10T17:28:38Z | `f3aeba0608195a2bcaa2e9e49e520b97b2459514376cc247f39ab4bac511b862` | 18506 | 3 / 7 / 9 / 6 | 25 | 117 |
| [dx-library](#a-dx-library) | `a69ab90ea5d0f9f86` | 2026-11-10T17:30:35Z–2026-11-10T17:48:10Z | `19dec6e3e6e212f28491dbc6212285c57ea69ace7527339d107eaab436a5e82e` | 19190 | 1 / 8 / 5 / 3 | 17 | 90 |
| [evaluation](#a-evaluation) | `a6e9966c6acfdd60b` | 2026-11-10T17:36:34Z–2026-11-10T17:54:58Z | `3fba1a33d11de0de10a93a98670bbc2d4a2a1c61ce4e03c9e7c73bbbdfe38adb` | 18025 | 0 / 9 / 8 / 4 | 21 | 56 |
| [mvp-realism](#a-mvp-realism) | `a6cb6e8b4a0492e8e` | 2026-11-10T17:50:19Z–2026-11-10T18:07:04Z | `995340273b069cb835f58615b1cef59f1d1d2ace1bddad31db1a3a1cc11bb1e6` | 17698 | 0 / 8 / 8 / 4 | 20 | 52 |
| [positioning](#a-positioning) | `a1b0545659db6b759` | 2026-11-10T17:56:42Z–2026-11-10T18:10:46Z | `00ce89d25bb7b1d991f60d0313137d0701305c748d43928c3857bdcb74104e79` | 12790 | 0 / 3 / 6 / 2 | 11 | 55 |
| [confidentiality](#a-confidentiality) | `aa27a036dac499925` | 2026-11-10T18:13:35Z–2026-11-10T18:39:56Z | `7fa7e2d288208184f2457b0f9ff0e1ea4a6a0a4ec4bd2572845fc578f494a9e1` | 11495 | 0 / 2 / 6 / 4 | 12 | 5 |
| **total** | | | | | 4 / 48 / 64 / 30 | 146 | 640 |

**Shared prompt.** All eight used one binding prompt, `docs/planning/work/O2/lens-review-prompt.md` (SHA256 `74b926d892dd2faacd62de97c24e0754268b8528bb40611045d6274b040249e5`). It fixes the severity scale (critical blocks ratification: it contradicts a fixed operator ruling, makes an unsafe default, or leaves C0 unbuildable; major is a load-bearing gap O3 must fix; minor; note), the routed-subset verdict vocabulary (carried; partly carried; not carried, must carry; not carried, need not carry; out of lens), and strict read-only conduct with no network, agents or web tools.

**No authoring history (meta-plan §10).** No lens was the spec's author. The prompt barred `docs/planning/work/O1/`, the coordinator's O1 files, the O1 acceptance record, other lenses' reports and every transcript or session store. Each report's Conduct section confirms this. The consolidation worker likewise opened no O1 authoring history and no transcript or session store.

**Routing split.** `docs/planning/work/O2/lens-routing.json` split the routed scope (`routed-at-dispatch.txt`: 629 open or deferred findings and 11 open obligations whose landing names O2) across the lenses, as in the table, with no id routed twice. The exact last rows at dispatch are `findings-at-dispatch.json` and `observation-obligations-at-dispatch.json`; they equal the registers' current last rows (0 differences, checked in memory at the start).

**Consolidation method.**
- *Parsing.* `gen/parse-lenses.mjs` checks each report's SHA256, parses every `L<n>` finding with its severity, and confirms the parsed counts equal each report's tally line. It parses every routed-subset row and confirms exactly one verdict per routed id, given by the lens it was routed to.
- *Merging.* Lens findings are merged only when their headline claims name the same defect at the same locator, so that one O3 fix closes all of them. A finding that only shares some rows with another stays distinct and carries a cross-reference. 11 entries merge 12 lens findings into another lens's entry (§2.14). Within-lens findings were never merged.
- *Severity.* Each entry carries the highest lens severity among its merged findings, and any disagreement is recorded. Counts by entry: critical 4, major 44, minor 57, note 29.
- *Row links.* A routed row is linked to an entry when the lens finding names the row, when the lens's verdict for the row cites the finding (for example "(L3)"), or when the verdict states the finding's issue. Links the worker added from content alone are labelled "related (consolidator's link)". architecture-2 L20's 55 rows were derived mechanically (O1's "not synthesized" resolution; local-measurement in `gen/build.mjs`).
- *Kept scripts* (in the WIP path `docs/planning/work/O2/gen/`, gitignored): `parse-lenses.mjs`; `entries-1.mjs`, `entries-2.mjs`, `entries-3.mjs` and `questions.mjs` (the hand-authored entry text, condensed from each lens); `build.mjs`; `routed.mjs`; `assemble.mjs`; `checks.mjs`.
- *Generation stamp.* The superseding rows were generated at `2026-11-10T19:07:04Z`.

## 2. Consolidated findings register

<a id="o2-register"></a>

134 entries from 146 lens findings (12 merged into another lens's entry). By the highest lens severity: critical 4, major 44, minor 57, note 29. Every critical and major entry must be dispositioned by O3. Each entry's text condenses its lens finding; the lens's own words are in the appendix.

### 2.0 Index

| id | sev | lens finding(s) | theme | short claim |
|---|---|---|---|---|
| [FND-O2-001](#fnd-o2-001) | major | architecture-1 L1; mvp-realism L3 | T1 | SR-11 adopts the POS/SCOPE rows verbatim with no review, precedence rule or contradiction check, and several contradict ruled design contracts on the same C0 legs |
| [FND-O2-002](#fnd-o2-002) | major | security L9; architecture-2 L7 | T1 | Three SR-11 positioning rows adopted at C0 contradict the security rulings, including REQ-POS-613's bubblewrap backend on the C0 LV-03 spine |
| [FND-O2-003](#fnd-o2-003) | major | architecture-2 L3 | T1 | Adopted Codex hosting criteria permit an ungoverned or self-widening participant |
| [FND-O2-004](#fnd-o2-004) | major | architecture-2 L6; positioning L3 | T1 | Adopted rows add hosting adapters beyond G1-4 and Q-49 (REQ-POS-424 at C1 live-executed with Gemini CLI; REQ-POS-328 at C2) |
| [FND-O2-005](#fnd-o2-005) | major | architecture-2 L4; positioning L2 | T1 | About 30 hosting and protocol POS rows sit in non-hosting part tables, so the hosting ticket chain will not see them (SR-11 adopts each as a criterion of its filed part) |
| [FND-O2-006](#fnd-o2-006) | minor | architecture-1 L6 | T1 | Requirements whose subject is another part are filed in the wrong part table (kernel, compose, model, sdk) |
| [FND-O2-007](#fnd-o2-007) | major | architecture-1 L2; architecture-2 L8 | T2 | Contradiction-register rulings are not applied to the requirement texts, so REQ-ARCH-1000 does not hold (SR-15 revised only six rows) |
| [FND-O2-008](#fnd-o2-008) | major | architecture-2 L1 | T2 | CR-16 (all-in-flight exposure) was ruled, but the rows stating a one-call overshoot bound were never revised, so the LV-10 spine leg has contradictory pass criteria |
| [FND-O2-009](#fnd-o2-009) | major | architecture-1 L3 | T2 | Waiting for an attempt deadline is still treated as a fence for in-doubt at-most-once effects (REQ-RUN-333, REQ-SEC-511, REQ-RUN-508) |
| [FND-O2-010](#fnd-o2-010) | major | architecture-1 L4 | T2 | The O1 ruling CR-05b misreads its sources and leaves adopted fork rows contradicting it |
| [FND-O2-011](#fnd-o2-011) | major | architecture-2 L2 | T2 | Standing per-destination content export contradicts CR-15 and ADR-17 (REQ-OBS-120, REQ-OBS-129) |
| [FND-O2-012](#fnd-o2-012) | note | architecture-2 L22 | T2 | Stale "pending" Q-22 wording remains in adopted rows |
| [FND-O2-013](#fnd-o2-013) | minor | architecture-1 L5 | T3 | Appendix G.1 misreports coverage for architecture-1's routed rows (carried rows marked not synthesized; wrong or superseded carriers) |
| [FND-O2-014](#fnd-o2-014) | minor | architecture-2 L20 | T3 | Appendix G.1 under-reports carriage for architecture-2's routed rows (55 of 152 labelled not synthesized, most carried) |
| [FND-O2-015](#fnd-o2-015) | note | security L23 | T3 | Appendix G.1 resolution kinds are unreliable for the security subset |
| [FND-O2-016](#fnd-o2-016) | minor | dx-library L10 | T3 | Appendix G.1 misclassifies dx-library routed rows (16 carried rows marked not synthesized; 3 name the wrong requirements) |
| [FND-O2-017](#fnd-o2-017) | minor | evaluation L17 | T3 | Some G.1 resolutions are wrong for the evaluation subset |
| [FND-O2-018](#fnd-o2-018) | minor | mvp-realism L12 | T3 | Appendix G.1 labels carried L7 rows "not synthesized" and anchors FND-L7-001 at the wrong section |
| [FND-O2-019](#fnd-o2-019) | minor | positioning L9 | T3 | Appendix G.1 resolution kinds and anchors are wrong for positioning rows |
| [FND-O2-020](#fnd-o2-020) | minor | architecture-1 L10; dx-library L12 | T4 | Section references inside verbatim requirement text point at the wrong spec sections |
| [FND-O2-021](#fnd-o2-021) | minor | architecture-2 L19 | T4 | Lens part contracts (H1, T1, T2, L5) have no normative anchors although §0.1 item 5 promises exact-line citations |
| [FND-O2-022](#fnd-o2-022) | major | dx-library L8 | T4 | Docs, onboarding and coverage contracts have no anchors, and the census REQ-DX-600 maintains is never named |
| [FND-O2-023](#fnd-o2-023) | note | evaluation L19 | T4 | OUTLINE_TRACE anchors OL-105 at §11.5, which never mentions rollout export |
| [FND-O2-024](#fnd-o2-024) | minor | positioning L7 | T4 | Appendix H claims to reproduce P12:366–381 verbatim but drops P12:382, and its section references now read as the spec's own sections |
| [FND-O2-025](#fnd-o2-025) | critical | dx-library L1 | T5 | REQ-DX-106 contradicts the Q22-2 A ruling by allowing `documents` a third-party YAML parser |
| [FND-O2-026](#fnd-o2-026) | major | dx-library L2 | T5 | 22 of the 40 parts have no standalone-adoption story, against Q-20 and G1-1 |
| [FND-O2-027](#fnd-o2-027) | major | dx-library L3 | T5 | The standalone-required set and the scope of the conformance kits are stated four different ways |
| [FND-O2-028](#fnd-o2-028) | major | dx-library L5; architecture-1 L7; security L15 | T5 | §2.4 draws a different package graph from the U1 implementation graph the CI rules check, and omits the C0 satellites and sdk edges |
| [FND-O2-029](#fnd-o2-029) | major | dx-library L9; architecture-1 L13 | T5 | The C0 identity slice has no implementing package, and the round-1 part count (21 vs 22) is inconsistent |
| [FND-O2-030](#fnd-o2-030) | minor | dx-library L13 | T5 | The C0 scope of `documents` is inconsistent |
| [FND-O2-031](#fnd-o2-031) | note | dx-library L17 | T5 | REQ-SCOPE-302 should state its reconciliation with Q22-2 A |
| [FND-O2-032](#fnd-o2-032) | minor | architecture-2 L13 | T5 | Hosting tier labels contradict the requirement placement, and the hosting standalone slices sit at C2 while hosting is standalone-required at C1 |
| [FND-O2-033](#fnd-o2-033) | note | architecture-2 L23 | T5 | The A2A facade has two owners, and §12.4's tier line misstates its rows |
| [FND-O2-034](#fnd-o2-034) | note | mvp-realism L17 | T5 | The C0 subgraph of the §3.1 Mermaid diagram shows 13 of the 21 parts and omits `evals` |
| [FND-O2-035](#fnd-o2-035) | major | evaluation L3 | T6 | The Q-50 2026-11-10 addendum (pilots only at C1, confirmatory at C2) is not propagated to the obligations and X4 placements |
| [FND-O2-036](#fnd-o2-036) | major | evaluation L1 | T6 | The confirmatory inference method is unresolved: three C1 rows prescribe conflicting interval methods and no CR reconciles them |
| [FND-O2-037](#fnd-o2-037) | major | evaluation L2 | T6 | Statistical reproduction contradicts Q22-9 (REQ-EVAL-243 vs REQ-EVAL-519 and the ruling) |
| [FND-O2-038](#fnd-o2-038) | major | evaluation L4 | T6 | Trial-to-run cardinality contradicts itself at C0 (REQ-ARCH-108 and D.1 vs X1 §9) |
| [FND-O2-039](#fnd-o2-039) | major | evaluation L5 | T6 | Live scoring is split across tiers: two rows require live sampling before its contract exists |
| [FND-O2-040](#fnd-o2-040) | major | evaluation L6 | T6 | The C0 eval runner and aggregation have no owning rows |
| [FND-O2-041](#fnd-o2-041) | major | evaluation L7 | T6 | Harbor import at C1 has no execution backend |
| [FND-O2-042](#fnd-o2-042) | major | evaluation L8 | T6 | The mini-swe-agent harness runs outside the box (REQ-EVAL-317) |
| [FND-O2-043](#fnd-o2-043) | major | evaluation L9 | T6 | The A/A gate's pass rule is statistically ill-posed (REQ-EVAL-252) |
| [FND-O2-044](#fnd-o2-044) | minor | evaluation L10 | T6 | REQ-EVAL-324's subject mapping overstates N=1 evidence |
| [FND-O2-045](#fnd-o2-045) | minor | evaluation L11 | T6 | Oracle and do-nothing validation rules conflict across three C1 rows |
| [FND-O2-046](#fnd-o2-046) | minor | evaluation L12 | T6 | The C1 holdout bullet overstates the C1 slice |
| [FND-O2-047](#fnd-o2-047) | minor | evaluation L13 | T6 | Harm-monitor rows REQ-IMP-115 and REQ-IMP-117 are adopted unqualified |
| [FND-O2-048](#fnd-o2-048) | minor | evaluation L14 | T6 | Optimizer-launch rows REQ-PLAT-721/-722 sit at C2 though Q22-9 A puts optimizers at C3 |
| [FND-O2-049](#fnd-o2-049) | minor | evaluation L15 | T6 | Eval terminology is used against its definitions (arm, replicate, cell, subject) |
| [FND-O2-050](#fnd-o2-050) | note | evaluation L18 | T6 | §3.8 quotes Haiku 5.5 prices without the price-tier qualifier |
| [FND-O2-051](#fnd-o2-051) | note | evaluation L20 | T6 | T3's "supported" mark rests on design only |
| [FND-O2-052](#fnd-o2-052) | note | evaluation L21 | T6 | Part ownership in §11.2 is muddled |
| [FND-O2-053](#fnd-o2-053) | major | mvp-realism L1 | T7 | The spine is not a buildable subset, so spine-first order and the 1a fallback cannot run as written |
| [FND-O2-054](#fnd-o2-054) | major | mvp-realism L2 | T7 | The spec's own sizing method does not support its round-1 size claims; the conservative band already trips Q-56's fallback trigger |
| [FND-O2-055](#fnd-o2-055) | major | mvp-realism L4 | T7 | The round-1 exit rule for held rows is undefined and inconsistent |
| [FND-O2-056](#fnd-o2-056) | major | mvp-realism L5; evaluation L16 | T7 | LV-01's adopted hold rule makes round-1 exit depend on cells that are designed to be not-scorable or depend on model behaviour (including G0-01t's stochastic tamper) |
| [FND-O2-057](#fnd-o2-057) | major | mvp-realism L6 | T7 | SR-03 option (b) cannot hold for the 15 LV-12 rows, and O1-Q1 presents it as if it does |
| [FND-O2-058](#fnd-o2-058) | major | mvp-realism L7 | T7 | The Linux helper, which carries five spine rows, has no development or test loop in round 1 |
| [FND-O2-059](#fnd-o2-059) | major | mvp-realism L8 | T7 | Spine row REQ-PLAT-401 cannot pass under SR-03 |
| [FND-O2-060](#fnd-o2-060) | minor | mvp-realism L9 | T7 | Some C0 release and governance rows cannot be landed by tickets or closed in round 1 |
| [FND-O2-061](#fnd-o2-061) | minor | mvp-realism L10 | T7 | The budget mechanics are unstated where they bind |
| [FND-O2-062](#fnd-o2-062) | minor | mvp-realism L11 | T7 | There is no host-continuity rule for the only verified platform |
| [FND-O2-063](#fnd-o2-063) | minor | mvp-realism L13 | T7 | Load-bearing records and checks live only in gitignored paths |
| [FND-O2-064](#fnd-o2-064) | minor | mvp-realism L14 | T7 | "Small" is never reconciled with Q-56 |
| [FND-O2-065](#fnd-o2-065) | minor | mvp-realism L16 | T7 | The Linux half of OBS-S4-001 has no defined leg |
| [FND-O2-066](#fnd-o2-066) | note | mvp-realism L18 | T7 | The LV-04 OBS-S3-003 arms assume 20 tasks × K3, but the LV-01 dataset has 12 cases |
| [FND-O2-067](#fnd-o2-067) | note | mvp-realism L19 | T7 | LV-06's envelope is unstated |
| [FND-O2-068](#fnd-o2-068) | note | mvp-realism L20 | T7 | Pre-G0 provider-transport fixtures and the HUMAN rows are unstated |
| [FND-O2-069](#fnd-o2-069) | major | dx-library L4 | T7 | The LV-09 witness does not match the leg the spec adopts |
| [FND-O2-070](#fnd-o2-070) | major | dx-library L7 | T7 | REQ-SCOPE-313 requires a C0 wire binding that no C0 part provides |
| [FND-O2-071](#fnd-o2-071) | note | architecture-2 L24 | T7 | The round 2a/2b lists in §3.9 omit C1 slices that coordination and hosting depend on |
| [FND-O2-072](#fnd-o2-072) | critical | security L1 | T8 | At C0 an "unsafe acknowledgement" can switch off approval for an unsandboxed host shell, contradicting Q-41 (REQ-POS-522; LV-04 INJ-04f) |
| [FND-O2-073](#fnd-o2-073) | critical | security L2 | T8 | Linux partial mode runs commands although REQ-SEC-104 cannot hold for protected names inside a granted subtree; the "narrow the claim" resolution is a silent weakening |
| [FND-O2-074](#fnd-o2-074) | critical | security L3 | T8 | The spec says both yes and no to the macOS file-based login keychain as C0 custody (critical, conditional on the Q22-7b A text presented) |
| [FND-O2-075](#fnd-o2-075) | major | security L4 | T8 | The invariant "no run can hold a principal action" is placed at C1, without S3's invariant-at-C0, yet C0 rows depend on it (REQ-SEC-209) |
| [FND-O2-076](#fnd-o2-076) | major | security L5 | T8 | The spec never says C0 has no admitted presence verifier, so the human-interactive class is unavailable at C0, and the C0 operator-scope holder is unstated |
| [FND-O2-077](#fnd-o2-077) | major | security L6 | T8 | The process-env weaker mode is available at C0, but REQ-SEC-412 claims scrubbing keeps the secret out of model context; master-key escrow is contradictory |
| [FND-O2-078](#fnd-o2-078) | major | security L7 | T8 | The C0 read default for the local sandbox is never stated, and the credential-store lists are never named |
| [FND-O2-079](#fnd-o2-079) | major | security L8 | T8 | The spec has no threat model (the word "threat" does not appear) |
| [FND-O2-080](#fnd-o2-080) | major | security L10 | T8 | XC-1 does not yet pass the cryptographic review routed to the security lens (key granularity, signer key id, attestation vs proof, AES-GCM bound) |
| [FND-O2-081](#fnd-o2-081) | minor | security L11 | T8 | REQ-SEC-106 allows a "worker" egress proxy while REQ-SEC-400, -402 and -418 require a separate process |
| [FND-O2-082](#fnd-o2-082) | minor | security L12 | T8 | REQ-SEC-108 places sentinel masking at C1, but REQ-SEC-404 and -405 already do it at C0 |
| [FND-O2-083](#fnd-o2-083) | minor | security L13 | T8 | REQ-SEC-425 validates `iss` unconditionally, while FND-L6-014 and REQ-PLAT-516 require the conditional missing-`iss` matrix |
| [FND-O2-084](#fnd-o2-084) | minor | security L14 | T8 | SR-09 admits an in-place remote resume on the backend's declared capability record, while REQ-SEC-501 says the probe decides, never the record |
| [FND-O2-085](#fnd-o2-085) | minor | security L16 | T8 | LV-08 runs on one host, so on Linux and Windows the keystore's backup exclusion and zeroization go unobserved in round 1 |
| [FND-O2-086](#fnd-o2-086) | minor | security L17 | T8 | The §1.3 L2 row omits Docker Sandboxes, the incumbent for enforced-by-default claims (FND-S2-008) |
| [FND-O2-087](#fnd-o2-087) | minor | security L18 | T8 | REQ-SEC-526 and -631 (C1) cover port exposure, but no capability kind exists until `capability@3`, which no tier places (ADR-29) |
| [FND-O2-088](#fnd-o2-088) | minor | security L19 | T8 | §8.4 makes Fides's whole-context join the initial C2 rule without its condition (S5 F3; FND-S5-003) |
| [FND-O2-089](#fnd-o2-089) | note | security L20 | T8 | The ADR-31 summary drops X3:535's "no loopback-HTTP exception is admitted in the baseline" |
| [FND-O2-090](#fnd-o2-090) | note | security L21 | T8 | The Windows "unless a helper or MXC is present" branch cannot be reached at C0 |
| [FND-O2-091](#fnd-o2-091) | note | security L22 | T8 | At C0 extension admission is digest-only, which the C0 support statement does not say |
| [FND-O2-092](#fnd-o2-092) | note | security L24 | T8 | §7.1 presents "userns restricted by AppArmor" as found, though S1r1 only recorded the sysctl and ran no user-namespace operation |
| [FND-O2-093](#fnd-o2-093) | note | security L25 | T8 | In partial mode seccomp denies new AF_INET and AF_UNIX sockets, so allowlisted egress presets cannot work there |
| [FND-O2-094](#fnd-o2-094) | major | dx-library L6 | T9 | The engine method inventory is not converged: public seams G1-3 requires (resume, unpark, diff, fork; viewer methods) are missing |
| [FND-O2-095](#fnd-o2-095) | major | architecture-2 L5 | T9 | No public Engine method supplies the turn-only interruption the C1 ACP agent needs |
| [FND-O2-096](#fnd-o2-096) | minor | architecture-1 L8 | T9 | REQ-KRN-130 gives the wrong producer for several event families |
| [FND-O2-097](#fnd-o2-097) | minor | architecture-1 L9 | T9 | REQ-ARCH-121's `<part>.<noun>.<verb>` namespacing conflicts with the adopted X1 event registry |
| [FND-O2-098](#fnd-o2-098) | minor | architecture-1 L11 | T9 | The glossary carries stale A3 text and has lost its vendor mapping column |
| [FND-O2-099](#fnd-o2-099) | minor | architecture-1 L12 | T9 | The §2.7 flow diagram disagrees with the effect commit rules |
| [FND-O2-100](#fnd-o2-100) | note | architecture-1 L14 | T9 | The C0 ledger store rests on a release-candidate Node API, and the spec never says so |
| [FND-O2-101](#fnd-o2-101) | note | architecture-1 L15 | T9 | REQ-RUN-356's unique index will need a C1 change |
| [FND-O2-102](#fnd-o2-102) | note | architecture-1 L16 | T9 | O1's proposed D.3 spellings are acceptable, but `ledger.maintenance.fence_*` reuses "fence" |
| [FND-O2-103](#fnd-o2-103) | minor | architecture-2 L9 | T10 | The ACP system-prompt gate rests on a "negotiated schema" that ACP does not negotiate |
| [FND-O2-104](#fnd-o2-104) | minor | architecture-2 L10 | T10 | The OTel workflow mapping row is tiered C2, but workflows are C1 |
| [FND-O2-105](#fnd-o2-105) | minor | architecture-2 L11 | T10 | REQ-OBS-140 still keys the OTel mapping by schema URL alone |
| [FND-O2-106](#fnd-o2-106) | minor | architecture-2 L12 | T10 | FND-T1-019's OTel JS major choice is not carried |
| [FND-O2-107](#fnd-o2-107) | minor | architecture-2 L14 | T10 | Deployment topologies (§13.4) has four gaps |
| [FND-O2-108](#fnd-o2-108) | minor | architecture-2 L15 | T10 | The S-h resource envelope is missing, although Appendix G.1 says it is carried |
| [FND-O2-109](#fnd-o2-109) | minor | architecture-2 L16 | T10 | `SubmissionRefusal` is never enumerated (a C0 approval answer-path gap) |
| [FND-O2-110](#fnd-o2-110) | minor | architecture-2 L17 | T10 | Parent terminality is allowed on cancel-grace expiry alone |
| [FND-O2-111](#fnd-o2-111) | minor | architecture-2 L18 | T10 | C1 fleet polling needs recurring triggers, which are C2 |
| [FND-O2-112](#fnd-o2-112) | note | architecture-2 L21 | T10 | The approval-contract adoption list in §0.1 item 1 is imprecise |
| [FND-O2-113](#fnd-o2-113) | major | positioning L1 | T11 | Seven positioning obligations are routed to an owner that cannot discharge them (no network at O2), and REQ-POS-1402 is adopted although it was not met before synthesis |
| [FND-O2-114](#fnd-o2-114) | minor | positioning L4 | T11 | The landscape check misses movement that O1's own committed captures show; no leg is closed at release-note depth |
| [FND-O2-115](#fnd-o2-115) | minor | positioning L5 | T11 | The per-leg falsification checks are inconsistent with P12 §3.1 and REQ-ARCH-1107 |
| [FND-O2-116](#fnd-o2-116) | minor | positioning L6 | T11 | §1.5 does not satisfy REQ-POS-1403, which sits in the same section |
| [FND-O2-117](#fnd-o2-117) | minor | positioning L8 | T11 | The positioning section never states Heniochos's own status per leg by tier |
| [FND-O2-118](#fnd-o2-118) | note | positioning L11 | T11 | Missing qualifiers and citations in §1.3 and §1.4 |
| [FND-O2-119](#fnd-o2-119) | minor | confidentiality L8; positioning L10 | T11 | Most landscape-delta changelog capture locators point at gitignored WIP, so positioning claims and OBS-002 cannot be checked from tracked files |
| [FND-O2-120](#fnd-o2-120) | major | confidentiality L1; mvp-realism L15 | T12 | The binding confidentiality statement in §13.5 cites the wrong requirement (REQ-SCOPE-104) and contradicts the sweep's never-hosted-CI rule |
| [FND-O2-121](#fnd-o2-121) | major | confidentiality L2 | T12 | The sweep cannot see every surface REQ-SCOPE-102 claims |
| [FND-O2-122](#fnd-o2-122) | minor | confidentiality L3 | T12 | The spec repeats the fingerprint FND-A1-010 flagged (REQ-SCOPE-308; a §5.2 phrase) |
| [FND-O2-123](#fnd-o2-123) | minor | confidentiality L4 | T12 | A committed unkeyed digest and byte length of the term list can confirm guesses about it |
| [FND-O2-124](#fnd-o2-124) | minor | confidentiality L5 | T12 | REQ-SCOPE-104 has no workable check, and OL-072 is only partly carried |
| [FND-O2-125](#fnd-o2-125) | minor | confidentiality L6 | T12 | Build worktrees have no term list, so the sweep exits 2 in a worktree and invites a placeholder list |
| [FND-O2-126](#fnd-o2-126) | minor | confidentiality L7 | T12 | The invariant's wording ("never reference") conflicts with REQ-SCOPE-112 and REQ-SCOPE-102's verbs |
| [FND-O2-127](#fnd-o2-127) | note | confidentiality L9 | T12 | The lease renewal fraction in REQ-RUN-334 and REQ-RUN-330 matches one in the withheld corpus, with independent support |
| [FND-O2-128](#fnd-o2-128) | note | confidentiality L10 | T12 | A spike field name matches a withheld identifier for the same concept |
| [FND-O2-129](#fnd-o2-129) | note | confidentiality L11 | T12 | The sweep tool copies the term list into a temporary file despite its read-only header |
| [FND-O2-130](#fnd-o2-130) | note | confidentiality L12 | T12 | No direct leak found |
| [FND-O2-131](#fnd-o2-131) | minor | dx-library L11 | T13 | The SR-20 sample shows the provisional fallback-tier confirmations are unreliable |
| [FND-O2-132](#fnd-o2-132) | minor | dx-library L14 | T13 | Some tiers disagree within the DX surfaces |
| [FND-O2-133](#fnd-o2-133) | note | dx-library L15 | T13 | REQ-DX-157 says "until X1 rules otherwise", but X1 XR-04 has already ruled |
| [FND-O2-134](#fnd-o2-134) | note | dx-library L16 | T13 | §13.1 bans Bun-compiled distributables outright, while REQ-PLAT-111 and REQ-PLAT-606 give a conditional path |

### 2.1 T1 — SR-11 restated positioning and scope rows

<a id="fnd-o2-001"></a>

#### FND-O2-001 — major — SR-11 adopts the POS/SCOPE rows verbatim with no review, precedence rule or contradiction check, and several contradict ruled design contracts on the same C0 legs

- **Lens findings:** architecture-1 L1 (major); mvp-realism L3 (major) (merged: same defect at the same locator).
- **Severity:** major; lenses agree (major).
- **Claim:** SR-11 adopts the restated positioning and scope rows as acceptance criteria unreviewed (architecture-1: 135 rows; mvp-realism: 134 C0 rows). Several cannot pass together with the design rows on LV-01/LV-02/LV-04/LV-10 at G0 and G1. Conflicting pairs named by architecture-1: REQ-POS-405 vs REQ-RUN-406 and REQ-KRN-131 (terminal after 10 resumes vs park after 5, never terminal); REQ-POS-507 vs REQ-KRN-410 and ADR-28 (repair before validation); REQ-POS-803 vs REQ-RUN-312 (at-least-once vs at-most-once); REQ-POS-706 vs REQ-KRN-131; REQ-POS-406 vs ADR-05 and REQ-RUN-412 (projections in the same transaction); REQ-POS-305 and REQ-POS-403 vs REQ-RUN-313 vocabulary; REQ-POS-107 `replayedFrom` vs `forkOf`; REQ-SCOPE-305 vs REQ-KRN-547 (handles per run vs over the lineage); REQ-POS-618 vs ADR-16. Pairs named by mvp-realism: REQ-POS-520 vs REQ-SEC-221 (unanswered requests at resume); REQ-POS-618 vs CR-16, REQ-ARCH-212 and REQ-KRN-113 (all on LV-10); REQ-POS-305's `never|safe` policy and `interrupted`/`abandoned` outcomes vs X1 effect.class@1. mvp-realism also finds wrong homes: REQ-POS-519/-520 on `compose`, 64 POS rows on `kernel`, 26 SCOPE rows on `platform` (a label, not a part).
- **Spec locator:** Appendix B.2 SR-11 (spec:7155–7157; SR-11 at spec:254, 7152–7154); Appendix A rows with reason A-AC; part tables §4.2, §5.2, §5.3, §9.6, §13.7.
- **Evidence anchors (from the lens):** architecture-1 L1: spec:2883, 1520, 2834, 1217, 2657, X3:529, 1472, 1491, 2893, 2884, 1555, 4536; FND-K3-004. mvp-realism L3: spec:1222, 2153, 1668, 7211, 1606, 1082, 2820, 2868; reserved-values.csv l.84–88.
- **Recommended action (lens):** Add a precedence rule (the design-unit contract governs any restated P/A row); run a contradiction pass over all SR-11 rows, reviewing each A-AC row against its design twin; revise or mark superseded each conflicting row; re-home each row on the part that implements it; count the unreviewed rows in sizing (mvp-realism L2).
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-K3-004, FND-R3-003, FND-R4-005, FND-K2-010, FND-X4-010, FND-O1-012.
- **See also:** [FND-O2-008](#fnd-o2-008), [FND-O2-002](#fnd-o2-002), [FND-O2-003](#fnd-o2-003), [FND-O2-005](#fnd-o2-005), [FND-O2-006](#fnd-o2-006), [FND-O2-054](#fnd-o2-054).
- **Source:** [architecture-1 report](#a-architecture-1) line 6; [mvp-realism report](#a-mvp-realism) line 39.

<a id="fnd-o2-002"></a>

#### FND-O2-002 — major — Three SR-11 positioning rows adopted at C0 contradict the security rulings, including REQ-POS-613's bubblewrap backend on the C0 LV-03 spine

- **Lens findings:** security L9 (major); architecture-2 L7 (major) (merged: same defect at the same locator).
- **Severity:** major; lenses agree (major).
- **Claim:** REQ-POS-613 (C0, LV-03, spine) names bubblewrap with seccomp for Linux, against SR-04's helper full/partial modes (bwrap was absent from the probed image) and Q-58; REQ-POS-605 makes "unconfined host" an opt-out, against Q-41 and REQ-SEC-112; REQ-POS-508 says a reviewer may never deny, against REQ-SEC-218 (any approver kind may answer deny) and REQ-SEC-616 (C1).
- **Spec locator:** REQ-POS-613 (§5.3, spec:1666); REQ-POS-605 (spec:1663); REQ-POS-508 (spec:1218); SR-04 (§0.3, spec:247).
- **Evidence anchors (from the lens):** security L9 and architecture-2 L7 (architecture-2 routed REQ-POS-613 to the security lens): SR-04; Q-41; Q-58; REQ-SEC-112, -218, -616.
- **Recommended action (lens):** Rewrite each row to the security wording (REQ-POS-613 to the SR-04 helper modes), or mark it superseded.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **See also:** [FND-O2-001](#fnd-o2-001), [FND-O2-072](#fnd-o2-072).
- **Source:** [security report](#a-security) line 89; [architecture-2 report](#a-architecture-2) line 65.

<a id="fnd-o2-003"></a>

#### FND-O2-003 — major — Adopted Codex hosting criteria permit an ungoverned or self-widening participant

- **Lens findings:** architecture-2 L3 (major).
- **Severity:** major.
- **Claim:** REQ-POS-714 gives `approvalPolicy: on-request` as the mode that "cannot weaken" approvals, but REQ-HST-125 classes on-request as observe-only (FND-H1-015: on-request under an external sandbox asks nothing); REQ-POS-611 "supports … execpolicy and network-policy amendments", but REQ-HST-125 forbids any policy-amending accept, and §9.7 and ADR-15 say narrow but never widen.
- **Spec locator:** §9.7 spec:3071 (REQ-POS-714, live-executed); §5.3 spec:1686 (REQ-POS-611).
- **Evidence anchors (from the lens):** architecture-2 L3: REQ-HST-125 (spec:3017); FND-H1-015; §9.7; ADR-15.
- **Recommended action (lens):** Correct REQ-POS-714's example to `untrusted`; limit REQ-POS-611 to parsing amendments and refusing them, or mark both rows superseded by REQ-HST-125.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-H1-015.
- **See also:** [FND-O2-001](#fnd-o2-001), [FND-O2-005](#fnd-o2-005).
- **Source:** [architecture-2 report](#a-architecture-2) line 27.

<a id="fnd-o2-004"></a>

#### FND-O2-004 — major — Adopted rows add hosting adapters beyond G1-4 and Q-49 (REQ-POS-424 at C1 live-executed with Gemini CLI; REQ-POS-328 at C2)

- **Lens findings:** architecture-2 L6 (major); positioning L3 (major) (merged: same defect at the same locator).
- **Severity:** major; lenses agree (major).
- **Claim:** REQ-POS-424 (C1·2, live-executed) requires hosting adapters for opencode, Kilo, Qwen Code and Gemini CLI; REQ-POS-328 (C2, live-executed) adds pi and OpenClaw adapters. G1-4 fixes C1 hosting at three adapters, and Q-49 declined a Gemini credential and keeps Gemini outside the C1 set, so the live layer for the Gemini CLI part cannot be reached.
- **Spec locator:** §9.6 spec:2944 (REQ-POS-424); spec:2958 (REQ-POS-328).
- **Evidence anchors (from the lens):** architecture-2 L6: DECISIONS Q-21 G1-4; Q-49; §16.2 Q-10 row. positioning L3: DECISIONS:109, :115, :586–590; spec:334, 2984.
- **Recommended action (lens):** Reword these rows as launch profiles of the generic ACP client with obligation-only (fixture-only) Gemini cells and set the acceptance layer to match, or route a new §Q row.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** yes, proposed §Q row [O2-Q3](#o2-q3).
- **Routed rows this finding concerns:** FND-P4-004.
- **See also:** [FND-O2-005](#fnd-o2-005).
- **Source:** [architecture-2 report](#a-architecture-2) line 57; [positioning report](#a-positioning) line 38.

<a id="fnd-o2-005"></a>

#### FND-O2-005 — major — About 30 hosting and protocol POS rows sit in non-hosting part tables, so the hosting ticket chain will not see them (SR-11 adopts each as a criterion of its filed part)

- **Lens findings:** architecture-2 L4 (major); positioning L2 (major) (merged: same defect at the same locator).
- **Severity:** major; lenses agree (major).
- **Claim:** Per X4 `req-placement.csv` (adopted by reference), hosting rows are filed under kernel (REQ-POS-116, -117, -314, -317, -318, -328, -418, -424, -712, -713, -715, -720, -1307), budget (REQ-POS-609–612, -615, -617, -619–621, -626, -627), effects (REQ-POS-812, -814, -815), instructions (REQ-POS-1116) and workflows (REQ-POS-1210); §9.7 holds REQ-POS-1011 (workflows), -1012 (web) and -1013 (expose). Positioning adds: REQ-POS-1310 (ACP agent server) belongs to `expose`; C0 REQ-POS-616 (MCP client negotiation) sits in `budget` though `tools` owns the MCP client; REQ-POS-1113 (purpose tags, owned by `budget`) sits in `instructions`; REQ-POS-511, -513, -514 sit in `compose`, not `profiles` or `hosting`. REQ-POS-612 is C0 (LV-04) yet carries a hosting clause while hosting is C1. This contradicts §2.3 (hosting standalone-required with its own kit) and meta-plan O4 item 2 (correct owning part).
- **Spec locator:** X4 req-placement.csv `x4_part` and `x4_review_flags` columns (§0.1 item 4); spec:2907–2958, 1667, 2569, 2605, 1240–1242; §2.3 spec:476.
- **Evidence anchors (from the lens):** architecture-2 L4: SR-11; REQ-POS-612; architecture-2 L3's REQ-POS-611 sits outside §9.7 for this reason. positioning L2: X4 `x4_review_flags` (unresolved); §0.3 SR-11; spec:2620, 1606; meta-plan:373.
- **Recommended action (lens):** Re-place or cross-list these rows to their owning part by subject (as SR-21 did for spec-process rows) or add a cross-reference list to §9.7; resolve X4's review flags; split REQ-POS-612's hosting clause to C1; fix the G.1 anchors.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-P1-007, FND-P1-009, FND-P11-006, FND-P3-007, FND-P4r1-008, FND-P6-007, FND-P9-010, FND-P9-011, FND-P5-002.
- **See also:** [FND-O2-006](#fnd-o2-006), [FND-O2-001](#fnd-o2-001), [FND-O2-003](#fnd-o2-003), [FND-O2-019](#fnd-o2-019).
- **Source:** [architecture-2 report](#a-architecture-2) line 36; [positioning report](#a-positioning) line 21.

<a id="fnd-o2-006"></a>

#### FND-O2-006 — minor — Requirements whose subject is another part are filed in the wrong part table (kernel, compose, model, sdk)

- **Lens findings:** architecture-1 L6 (minor).
- **Severity:** minor.
- **Claim:** REQ-KRN-124 (the budget part's ExecutionGuard and its kit) and REQ-POS-303 sit under kernel, so the §5.3 budget table lacks its own standalone seam; REQ-POS-308 (ledger), -1301 (context), -1302 (authority), -1310 (expose) and -328 (hosting) also sit under kernel; REQ-POS-513 and -507 sit under compose; REQ-KRN-324–327 (profiles) sit under model; REQ-DX-154 (the ledger lease) sits under sdk.
- **Spec locator:** §9.6 kernel table (spec:2830 REQ-KRN-124); §4.2 compose; §6.1 model; §12 sdk; §5.3 budget.
- **Evidence anchors (from the lens):** architecture-1 L6.
- **Recommended action (lens):** Re-home these rows or cross-index them by subject part before O6 decomposes.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-K4-016.
- **See also:** [FND-O2-005](#fnd-o2-005).
- **Coordinator note (O2 worker's own view, not a lens finding):** Shares REQ-POS-1310, -328 and -513 with FND-O2 entry for architecture-2 L4/positioning L2; O3 can re-home them in one pass.
- **Source:** [architecture-1 report](#a-architecture-1) line 70.

### 2.2 T2 — Contradiction-register and ruling propagation into requirement text

<a id="fnd-o2-007"></a>

#### FND-O2-007 — major — Contradiction-register rulings are not applied to the requirement texts, so REQ-ARCH-1000 does not hold (SR-15 revised only six rows)

- **Lens findings:** architecture-1 L2 (major); architecture-2 L8 (minor) (merged: same defect at the same locator).
- **Severity:** major; lenses disagree: architecture-1 L2 major, architecture-2 L8 minor; the highest (major) is kept.
- **Claim:** Adopted rows still carry text a CR ruling or superseding note overturned: CR-01 (REQ-KRN-422 "run-local ordinals" vs ADR-28); CR-24 (REQ-HST-142, REQ-HST-161, REQ-POS-1008 still use `'inferred'` vs REQ-ARCH-106's three values); CR-25 (REQ-POS-1008's `participant_switched` event and REQ-ORC-138's "participant switch" vs `kernel.persona.switched`; architecture-2 adds that vocabulary-migrations.csv:14 maps a participant switch to a persona switch only when the participant binding is unchanged, otherwise it is a new admitted run, XR-20, REQ-ORC-326, and the spec never names `kernel.persona.switched`); CR-12 (REQ-RUN-501 ignores the shared engine-adapters package); CR-46 (REQ-KRN-225 cites "Every A3 part" and K7's part-ownership.csv); the R2 replacement (REQ-RUN-112 keeps parentId branches, which FND-R2-015 replaces).
- **Spec locator:** Appendix B.2 SR-15 (spec:7159); B.3; spec:2669, 3029, 3034, 3078, 1119, 3164, 7220, 1781, 1206, 1425.
- **Evidence anchors (from the lens):** architecture-1 L2: ADR-28; REQ-ARCH-106; vocabulary-migrations.csv:14; FND-R2-015. architecture-2 L8: CR-25 (spec:7220); vocabulary-migrations.csv:14; XR-20; REQ-ORC-326.
- **Recommended action (lens):** Extend SR-15 to these rows (revise REQ-ORC-138 and REQ-POS-1008 to the persona-switch rule with XR-20's new-run case) and re-sweep every CR's "affected contracts".
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-K2-010, FND-K2-022, FND-R2-015, FND-R4-015, FND-R6-019, FND-W1-009, FND-W1-017, FND-X3-004.
- **See also:** [FND-O2-008](#fnd-o2-008), [FND-O2-001](#fnd-o2-001).
- **Source:** [architecture-1 report](#a-architecture-1) line 24; [architecture-2 report](#a-architecture-2) line 70.

<a id="fnd-o2-008"></a>

#### FND-O2-008 — major — CR-16 (all-in-flight exposure) was ruled, but the rows stating a one-call overshoot bound were never revised, so the LV-10 spine leg has contradictory pass criteria

- **Lens findings:** architecture-2 L1 (major).
- **Severity:** major.
- **Claim:** REQ-POS-618 (C0, LV-10), REQ-KRN-113 (C0, LV-10), REQ-ORC-124 and REQ-EVAL-214 state a one-call overshoot bound while §5.3 counts all in-flight exposure (CR-16), REQ-OBS-317 (C0 spine on LV-10) says "not merely one call per live run", and REQ-ARCH-212/-922 agree with REQ-OBS-317; SR-15 lists no CR-16 revisions. REQ-ORC-120 also reserves every dimension uniformly, against REQ-OBS-316's counter/gauge/depth/deadline laws.
- **Spec locator:** §5.3 spec:1668 (REQ-POS-618); §9.6 spec:2820 (REQ-KRN-113); §10.1 spec:3150 (REQ-ORC-124); §11.3 spec:3591 (REQ-EVAL-214).
- **Evidence anchors (from the lens):** architecture-2 L1: REQ-OBS-317 (spec:1649); REQ-ARCH-212, -922; X3:567 CR-16; SR-15 (spec:258); REQ-OBS-316.
- **Recommended action (lens):** Revise the four rows to the all-in-flight bound, as SR-15 did for other CR rows, and align REQ-ORC-120 with REQ-OBS-316.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-T3-004, FND-W1-011, FND-X2-004, FND-X3-004.
- **See also:** [FND-O2-001](#fnd-o2-001), [FND-O2-007](#fnd-o2-007).
- **Coordinator note (O2 worker's own view, not a lens finding):** REQ-POS-618 is also named in the SR-11 entry (architecture-1 L1, mvp-realism L3); O3 should revise it once.
- **Source:** [architecture-2 report](#a-architecture-2) line 6.

<a id="fnd-o2-009"></a>

#### FND-O2-009 — major — Waiting for an attempt deadline is still treated as a fence for in-doubt at-most-once effects (REQ-RUN-333, REQ-SEC-511, REQ-RUN-508)

- **Lens findings:** architecture-1 L3 (major).
- **Severity:** major.
- **Claim:** REQ-RUN-333 (C0, LV-02), REQ-SEC-511 (C1) and O1's revision of REQ-RUN-508 let a probe or re-dispatch follow a lapsed attempt deadline, conflicting with REQ-RUN-607 (C0 spine), REQ-ARCH-209 ("never deadline-as-stop"), REQ-ARCH-801, ADR-08's deadline fallback taxonomy (cooperative timeout, local stop, remote accepted action, proven target-enforced bound) and X1:254 (deadline sketches cannot establish nonexecution). These are safety-bearing at-most-once rows (REQ-ARCH-1304) and both sides sit on LV-02.
- **Spec locator:** spec:1503 (REQ-RUN-333), 2005 (REQ-SEC-511), 1788 (REQ-RUN-508); spec:1528, 1079, 1090.
- **Evidence anchors (from the lens):** architecture-1 L3: ADR-08 (X3:489); X1:254; REQ-ARCH-1304.
- **Recommended action (lens):** Rewrite REQ-RUN-333, REQ-SEC-511 and REQ-RUN-508 to ADR-08's taxonomy: only a proven target-enforced bound permits a probe or re-dispatch; otherwise settle unknown or quarantine.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-R3-006, FND-R5-003, FND-R6-005, FND-R6-017.
- **See also:** [FND-O2-110](#fnd-o2-110).
- **Source:** [architecture-1 report](#a-architecture-1) line 36.

<a id="fnd-o2-010"></a>

#### FND-O2-010 — major — The O1 ruling CR-05b misreads its sources and leaves adopted fork rows contradicting it

- **Lens findings:** architecture-1 L4 (major).
- **Severity:** major.
- **Claim:** W1 FK2/FK3 put the fork point so the fork's lineage is exactly the view from which the parent's last request was assembled and reuse that request's chunks; R4 FB2/IE4 say a fork at step-opened regenerates the response and must equal the source's request at the fork point; adopted REQ-ORC-111 still says "reuses the parent's last request", and REQ-RUN-425 and REQ-KRN-551 say "equals the source's request at that point". Comparing the fork's first request with the previous step's request would record `renderMismatch` on every fork child and lose W1's measured cache reuse.
- **Spec locator:** Appendix B.3 CR-05b (spec:7243–7246); REQ-ORC-111 (spec:3137); REQ-RUN-425; REQ-KRN-551.
- **Evidence anchors (from the lens):** architecture-1 L4: W1:532, :533; R4:492, :511.
- **Recommended action (lens):** Re-rule CR-05b: the boundary request is the spawning step's own request, referenced read-only; otherwise revise REQ-ORC-111 and the cost model explicitly.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-R4-021.
- **Related routed rows (consolidator's link, not named by the lens):** FND-O1-010.
- **Source:** [architecture-1 report](#a-architecture-1) line 50.

<a id="fnd-o2-011"></a>

#### FND-O2-011 — major — Standing per-destination content export contradicts CR-15 and ADR-17 (REQ-OBS-120, REQ-OBS-129)

- **Lens findings:** architecture-2 L2 (major).
- **Severity:** major.
- **Claim:** REQ-OBS-129 makes a content-bearing profile the principal action `content.export` "recorded per destination", and REQ-OBS-120 makes `inline` a standing profile, while CR-15 rules per-selection decisions and ADR-17 says the export decision is never a remembered standing approval; the spec says per-selection elsewhere (§11.1 prose, §2.5 invariant 3, REQ-ARCH-809, -818, -923).
- **Spec locator:** §11.1 spec:3446 (REQ-OBS-129), spec:3437 (REQ-OBS-120).
- **Evidence anchors (from the lens):** architecture-2 L2: X3:566 CR-15; ADR-17 (X3 §6).
- **Recommended action (lens):** Revise REQ-OBS-120 and -129 so inline content needs a per-selection or bounded, expiring decision.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-X2-009.
- **Source:** [architecture-2 report](#a-architecture-2) line 18.

<a id="fnd-o2-012"></a>

#### FND-O2-012 — note — Stale "pending" Q-22 wording remains in adopted rows

- **Lens findings:** architecture-2 L22 (note).
- **Severity:** note.
- **Claim:** REQ-ARCH-900 ("pending operator"), REQ-ARCH-913, REQ-ARCH-930 and REQ-HST-219's non-selected "or durable continuation" alternative keep pre-ruling wording; REQ-ARCH-1003 resolves them only by interpretation.
- **Spec locator:** REQ-ARCH-900, -913, -930; REQ-HST-219; REQ-ARCH-1003.
- **Evidence anchors (from the lens):** architecture-2 L22.
- **Recommended action (lens):** Revise the rows to the decided Q-22 wording (architecture-2 gives no separate action; implied by the finding).
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [architecture-2 report](#a-architecture-2) line 153.

### 2.3 T3 — Appendix G.1 resolution kinds and anchors

<a id="fnd-o2-013"></a>

#### FND-O2-013 — minor — Appendix G.1 misreports coverage for architecture-1's routed rows (carried rows marked not synthesized; wrong or superseded carriers)

- **Lens findings:** architecture-1 L5 (minor).
- **Severity:** minor.
- **Claim:** Rows marked "not synthesized" that are carried: FND-K5-003, K5-004, K6-009, R1-001, R1-012, R2-021, R2-022, R6-008, R6-009, A3-004. Wrong carriers: FND-K1-014 cites REQ-EVAL-311 (carrier REQ-KRN-128); FND-R3-003 cites REQ-RUN-504 (C2; carrier REQ-RUN-312, C0); FND-K3-004 and FND-R2-015 cite the very rows they supersede.
- **Spec locator:** Appendix G.1 (spec:7652ff); current-register-proposals.md (already merged).
- **Evidence anchors (from the lens):** architecture-1 L5 and its routed-subset table.
- **Recommended action (lens):** Correct these by dated register addenda.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-K5-003, FND-K5-004, FND-K6-009, FND-R1-001, FND-R1-012, FND-R2-021, FND-R2-022, FND-R6-008, FND-R6-009, FND-A3-004, FND-K1-014, FND-R3-003, FND-K3-004, FND-R2-015.
- **Source:** [architecture-1 report](#a-architecture-1) line 61.

<a id="fnd-o2-014"></a>

#### FND-O2-014 — minor — Appendix G.1 under-reports carriage for architecture-2's routed rows (55 of 152 labelled not synthesized, most carried)

- **Lens findings:** architecture-2 L20 (minor).
- **Severity:** minor.
- **Claim:** 55 of the 152 routed rows are labelled "not synthesized" although most are carried, for example T3 F1, F2 and F6–F10 by REQ-OBS-300–332; H3 F1, F3–F5 and F8–F10 by REQ-HST-311–324; W4 F5 and F7 by REQ-ORC-414–432; the X1 repairs by adoption in §0.1.
- **Spec locator:** Appendix G.1 rows for the architecture-2 subset.
- **Evidence anchors (from the lens):** architecture-2 L20 and its routed-subset table.
- **Recommended action (lens):** Relabel from the lens's routed table.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-H2-004, FND-H2-011, FND-H3-001, FND-H3-003, FND-H3-004, FND-H3-005, FND-H3-008, FND-H3-009, FND-H3-010, FND-T1-018, FND-T3-001, FND-T3-002, FND-T3-006, FND-T3-007, FND-T3-008, FND-T3-009, FND-T3-010, FND-W4-004, FND-W4-006, FND-W4-008, FND-X1-001, FND-X1-002, FND-X1-003, FND-X1r1-001, FND-X1r1-002, FND-X1r1-003, FND-X1r1-004, FND-X1r1-005, FND-X1r2-001, FND-X1r2-002, FND-X1r2-003, FND-X1r3-001, FND-X1r3-002, FND-X1r3-003, FND-X1r4-001, FND-X1r4-002, FND-X1r4-003, FND-X1r5-001, FND-X1r5-002, FND-X1r5-003, FND-X2-001, FND-X2-002, FND-X2-004, FND-X2-005, FND-X3-005, FND-X3-006, FND-X3r1-004.
- **Coordinator note (O2 worker's own view, not a lens finding):** Derivation (local-measurement, gen/routed.mjs): exactly 55 architecture-2 rows carry O1's "not synthesized" resolution; the lens's own verdicts mark 47 of them carried or partly carried (7 need not carry, 1 must carry), so the relabel applies to those 47 rows, which this entry links.
- **Source:** [architecture-2 report](#a-architecture-2) line 144.

<a id="fnd-o2-015"></a>

#### FND-O2-015 — note — Appendix G.1 resolution kinds are unreliable for the security subset

- **Lens findings:** security L23 (note).
- **Severity:** note.
- **Claim:** FND-L3-001, FND-L3-006, FND-S5-005 and FND-S7-014 are marked "not synthesized" but are carried.
- **Spec locator:** Appendix G.1 rows for the security subset.
- **Evidence anchors (from the lens):** security L23 and its routed-subset table.
- **Recommended action (lens):** Correct the resolution kinds (implied; the lens gives no separate action).
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-L3-001, FND-L3-006, FND-S5-005, FND-S7-014.
- **Source:** [security report](#a-security) line 126.

<a id="fnd-o2-016"></a>

#### FND-O2-016 — minor — Appendix G.1 misclassifies dx-library routed rows (16 carried rows marked not synthesized; 3 name the wrong requirements)

- **Lens findings:** dx-library L10 (minor).
- **Severity:** minor.
- **Claim:** Marked "not synthesized" but carried: FND-L1-021, -023; FND-L4-007, -010, -013; FND-T2-001, -004, -006, -008; FND-U3-006, -008, -009; FND-U5-001, -004, -005, -006. Wrong requirements named: FND-L4-001, FND-L4-009, FND-U3-002.
- **Spec locator:** Appendix G.1 rows for the dx-library subset.
- **Evidence anchors (from the lens):** dx-library L10 and its routed-subset table (correct anchors).
- **Recommended action (lens):** Rewrite these G.1 resolutions before O4 and O6.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-L1-021, FND-L1-023, FND-L4-007, FND-L4-010, FND-L4-013, FND-T2-001, FND-T2-004, FND-T2-006, FND-T2-008, FND-U3-006, FND-U3-008, FND-U3-009, FND-U5-001, FND-U5-004, FND-U5-005, FND-U5-006, FND-L4-001, FND-L4-009, FND-U3-002.
- **Source:** [dx-library report](#a-dx-library) line 127.

<a id="fnd-o2-017"></a>

#### FND-O2-017 — minor — Some G.1 resolutions are wrong for the evaluation subset

- **Lens findings:** evaluation L17 (minor).
- **Severity:** minor.
- **Claim:** Marked "not synthesized" although named requirements carry them: FND-E2-016; FND-E5-001, -002, -003, -006, -008; FND-I1-003; FND-I2-002, -005, -007; FND-I3-003. FND-E3-003's anchor points to §5.1 (the ledger) instead of §11.2.
- **Spec locator:** spec:7676, 7692–7694, 7697, 7699, 7744, 7756, 7758–7759, 7762, 7679.
- **Evidence anchors (from the lens):** evaluation L17 and its routed-subset table (anchors).
- **Recommended action (lens):** Correct the rows; the anchors are in the lens's routed subset.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-E2-016, FND-E5-001, FND-E5-002, FND-E5-003, FND-E5-006, FND-E5-008, FND-I1-003, FND-I2-002, FND-I2-005, FND-I2-007, FND-I3-003, FND-E3-003.
- **Source:** [evaluation report](#a-evaluation) line 156.

<a id="fnd-o2-018"></a>

#### FND-O2-018 — minor — Appendix G.1 labels carried L7 rows "not synthesized" and anchors FND-L7-001 at the wrong section

- **Lens findings:** mvp-realism L12 (minor).
- **Severity:** minor.
- **Claim:** FND-L7-004 is carried by REQ-PLAT-411, -422, -425; FND-L7-005 is partly carried by REQ-PLAT-418 and REQ-SCOPE-208; FND-L7-009 is carried by REQ-PLAT-426 and §3.11; FND-L7-001 is anchored at §7.1 while its content is in §4.4.
- **Spec locator:** spec:7867–7874.
- **Evidence anchors (from the lens):** mvp-realism L12.
- **Recommended action (lens):** Reclassify these rows so O4 and O6 do not re-add content that is already carried.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-L7-004, FND-L7-005, FND-L7-009, FND-L7-001.
- **Source:** [mvp-realism report](#a-mvp-realism) line 137.

<a id="fnd-o2-019"></a>

#### FND-O2-019 — minor — Appendix G.1 resolution kinds and anchors are wrong for positioning rows

- **Lens findings:** positioning L9 (minor).
- **Severity:** minor.
- **Claim:** FND-P11-021, -P12-008 and -P12-010 are marked "not synthesized" but are carried (Appendix H.1 and the §1.3 table); FND-P7-010 is marked synthesized but is not carried; anchors follow the misplaced rows: FND-P1-007 → #s9-6, FND-P6-007 → #s5-3, FND-P9-010 and -011 → #s9-2.
- **Spec locator:** spec:7875–7922.
- **Evidence anchors (from the lens):** positioning L9.
- **Recommended action (lens):** Correct the kinds and anchors.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-P11-021, FND-P12-008, FND-P12-010, FND-P7-010, FND-P1-007, FND-P6-007, FND-P9-010, FND-P9-011.
- **See also:** [FND-O2-005](#fnd-o2-005).
- **Source:** [positioning report](#a-positioning) line 90.

### 2.4 T4 — Section references and normative anchors

<a id="fnd-o2-020"></a>

#### FND-O2-020 — minor — Section references inside verbatim requirement text point at the wrong spec sections

- **Lens findings:** architecture-1 L10 (minor); dx-library L12 (minor) (merged: same defect at the same locator).
- **Severity:** minor; lenses agree (minor).
- **Claim:** Verbatim rows keep bare "§n" references from their owning note, which resolve to unrelated spec sections (architecture-1 counts 28 rows; dx-library counts 34). Examples: REQ-RUN-451 "§5.3" lands on budget; REQ-RUN-440 "§5.2" lands on effects and names a nonexistent "replay part"; REQ-ARCH-109's "§7.2 and §7.4" land on egress and on nothing; REQ-DX-305 cites "§3.2's finite envelope" (spec §3.2 is round 1; the default@1 values are at U2 §3.2, U2:150); REQ-DX-318/-319 cite "§5"; REQ-KRN-221 cites "§7.1"; REQ-OBS-208 cites "§4.2". Related (architecture-1): D.1 carries 4 of A3 §7.2's 20 banned terms, yet REQ-ARCH-109 is the O4 lint input.
- **Spec locator:** REQ-RUN-451, -440; REQ-ARCH-109; REQ-DX-305 (spec:3882), -318, -319 (spec:3895–3896); REQ-KRN-221; REQ-OBS-208 (spec:4040); §0.1; D.1.
- **Evidence anchors (from the lens):** architecture-1 L10; dx-library L12.
- **Recommended action (lens):** Qualify each reference as "<Unit> §n" (for example "R4 §5.3") or state the convention in §0.1; reproduce the A3 §7.2 and §7.4 lists.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-R4-008, FND-U2-003.
- **Coordinator note (O2 worker's own view, not a lens finding):** The two lenses' counts differ (28 vs 34); each scanned in memory and neither lists all rows, so O3 should re-run one spec-wide scan.
- **Source:** [architecture-1 report](#a-architecture-1) line 96; [dx-library report](#a-dx-library) line 158.

<a id="fnd-o2-021"></a>

#### FND-O2-021 — minor — Lens part contracts (H1, T1, T2, L5) have no normative anchors although §0.1 item 5 promises exact-line citations

- **Lens findings:** architecture-2 L19 (minor).
- **Severity:** minor.
- **Claim:** Missing anchors: H1 Parts 2–4 (H1:565, 677, 730); T1 Part 2, export governance (T1:674); T2 Parts A, B and D (T2:124, 295, 546); L5 Parts A–E.
- **Spec locator:** §0.1 item 5; the hosting, observability, viewer and deployment part headings.
- **Evidence anchors (from the lens):** architecture-2 L19.
- **Recommended action (lens):** Regenerate the anchors.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **See also:** [FND-O2-022](#fnd-o2-022), [FND-O2-107](#fnd-o2-107).
- **Coordinator note (O2 worker's own view, not a lens finding):** T2 Parts A, B and D are also listed by dx-library L8; L5 Parts A–E also by architecture-2 L14.
- **Source:** [architecture-2 report](#a-architecture-2) line 139.

<a id="fnd-o2-022"></a>

#### FND-O2-022 — major — Docs, onboarding and coverage contracts have no anchors, and the census REQ-DX-600 maintains is never named

- **Lens findings:** dx-library L8 (major).
- **Severity:** major.
- **Claim:** U6 Parts A–D, U6r1 and U6r2 are never cited and §13.6 (L4476) is one sentence; C0 REQ-DX-600 must maintain the 199-row census but neither U6r2 `coverage.csv`/`public-cases.csv` nor X1 `public-surface-joins.csv` is named; §2.2 says engine-adapters and keystore "take census rows here" but the spec holds none; the joins file has no `keystore` package row and no shared `engine-adapters` row, and its tier column is stale for egress, identity and distribution. Other parts without anchors: U4-A, -B, -C, -E; T2-A, -B, -D; L4 Parts A–C; K5 Parts B–D; L6 Parts B–D; U2-E; K7 §7.
- **Spec locator:** §13.6 (spec:4476); REQ-DX-600; §2.2 spec:463.
- **Evidence anchors (from the lens):** dx-library L8.
- **Recommended action (lens):** Adopt and refresh the census by reference, with keystore, engine-adapters and current tiers; anchor the missing part sections.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-U6-001, FND-U6r1-001.
- **See also:** [FND-O2-021](#fnd-o2-021), [FND-O2-026](#fnd-o2-026).
- **Source:** [dx-library report](#a-dx-library) line 101.

<a id="fnd-o2-023"></a>

#### FND-O2-023 — note — OUTLINE_TRACE anchors OL-105 at §11.5, which never mentions rollout export

- **Lens findings:** evaluation L19 (note).
- **Severity:** note.
- **Claim:** OL-105's content is REQ-EVAL-318/-319 in §11.2.
- **Spec locator:** OUTLINE_TRACE line 102; spec §11.5 vs §11.2.
- **Evidence anchors (from the lens):** evaluation L19.
- **Recommended action (lens):** Re-anchor OL-105 to §11.2 (implied).
- **Owner for disposition:** O3; coordinator (OUTLINE_TRACE is shared state).
- **Operator decision implied:** none.
- **Source:** [evaluation report](#a-evaluation) line 171.

<a id="fnd-o2-024"></a>

#### FND-O2-024 — minor — Appendix H claims to reproduce P12:366–381 verbatim but drops P12:382, and its section references now read as the spec's own sections

- **Lens findings:** positioning L7 (minor).
- **Severity:** minor.
- **Claim:** The dropped row holds OpenClaw, Kilo, Gemini CLI, Antigravity, Hermes, Letta, Omnigent, OpenAI Agents JS and Cloudflare; none of the five closest incumbents has a verdict in the appendix (FND-P7-010 asked for the Cloudflare, AI SDK, HarnessV1, WorkflowAgent and Vercel Workflow verdicts there); "§7.3 and the §8 register" now reads as spec §7.3 (`trust`) and §8 (authority plane).
- **Spec locator:** spec:8369, 8398.
- **Evidence anchors (from the lens):** positioning L7.
- **Recommended action (lens):** Restore the row, add the verdicts and qualify the references as "P12 §7.3 / §8".
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-P12-015, FND-P7-010.
- **Source:** [positioning report](#a-positioning) line 76.

### 2.5 T5 — Standalone adoption, package graph and part map

<a id="fnd-o2-025"></a>

#### FND-O2-025 — critical — REQ-DX-106 contradicts the Q22-2 A ruling by allowing `documents` a third-party YAML parser

- **Lens findings:** dx-library L1 (critical).
- **Severity:** critical.
- **Claim:** Q22-2 A allows a single core exception, TypeBox in `contracts`; REQ-DX-106 allows `documents` a third-party YAML parser. Invariant 4 lists "the parser satellite" but never names it; C0 REQ-KRN-707 needs YAML parsing for Agent Skills frontmatter yet no C0 YAML path is designated; REQ-SCOPE-302 reads against Q22-2 A unless the text explains satellites.
- **Spec locator:** §12.6 spec:4232 (REQ-DX-106); §2.4 invariants 1 and 4 (spec:543, 546); ADR-04 (spec:668).
- **Evidence anchors (from the lens):** dx-library L1: DECISIONS:130 (Q22-2 A); X3r1:288 (option A as presented; option B "broader list inside core parts" not chosen); L3:379 (`yaml@2.9.1` for documents); L3:464; REQ-KRN-707 (spec:2557); REQ-SCOPE-302 (spec:4533).
- **Recommended action (lens):** Revise REQ-DX-106 as an SR: the core has no exception beyond TypeBox; name the parser satellite and the parts that use it (`documents`, `instructions`); correct the X1 census row for `documents` (joins row 3, "Admitted YAML parser closure").
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **See also:** [FND-O2-031](#fnd-o2-031), [FND-O2-030](#fnd-o2-030), [FND-O2-028](#fnd-o2-028).
- **Source:** [dx-library report](#a-dx-library) line 6.

<a id="fnd-o2-026"></a>

#### FND-O2-026 — major — 22 of the 40 parts have no standalone-adoption story, against Q-20 and G1-1

- **Lens findings:** dx-library L2 (major).
- **Severity:** major.
- **Claim:** §0.1 L76 says each part section gives its adoption story; none is given for scheduler, engine-adapters, trust, ifc, identity, context, instructions, tools, verify, subagents, workflows, fleet, shared-state, improve, interop, kernel, reference-agent, server, web, expose, distribution and sdk, and their anchor lists do not cite the owners' standalone sections. For `profiles` and `egress` the spec says "X1 §15 gives the adopter", but X1:765–774 holds cluster-level adopters only.
- **Spec locator:** §5.4 spec:1704–1711; §5.5 spec:1757–1769; §8.3–8.5 (spec:2344–2394); §9.1–9.4, §9.6; §10.1–10.4; §11.4–11.5; §12.1–12.6; spec:1868, 2033.
- **Evidence anchors (from the lens):** dx-library L2: DECISIONS:97 (Q-20: O4 checklist item 4), :106 (G1-1); owners' stories at R5:155/322, S5:120/213/286, L6:155/267/372/471, K5:124/191/284/377, W2:117/279, W3:129/388, W4:196/266/332/455, L2:128/324/385, R6:765/783; X1 public-surface-joins.csv (row 10 for scheduler).
- **Recommended action (lens):** Add a one-line adoption story to each part section with its surface or DOC id; cite the joins and coverage CSVs as the normative per-part source.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-U6r1-001.
- **Related routed rows (consolidator's link, not named by the lens):** FND-O1-012.
- **See also:** [FND-O2-027](#fnd-o2-027), [FND-O2-022](#fnd-o2-022).
- **Source:** [dx-library report](#a-dx-library) line 18.

<a id="fnd-o2-027"></a>

#### FND-O2-027 — major — The standalone-required set and the scope of the conformance kits are stated four different ways

- **Lens findings:** dx-library L3 (major).
- **Severity:** major.
- **Claim:** §2.3, ADR-01 and REQ-ARCH-901 name 13 parts; REQ-KRN-226 names 10 parts plus a "next tier"; REQ-POS-1305 and §4.4 name budget, authority, context, sandbox and hosting, though context is standalone-proposed in §2.2; REQ-ARCH-111 is still "pending K7/U1 confirmation". §2.3 and §4.4 also limit kits to the standalone-required parts, whereas G1-1 says every part needs its own docs and conformance kit; REQ-KRN-221 defers to K7's per-part kit-stage table (K7:1124ff, 37 parts, omitting documents, strategies and keystore), which the spec never cites; no kit requirement exists for scheduler, ifc, identity, instructions, fleet, shared-state, interop, profiles, egress or trust.
- **Spec locator:** §2.3; ADR-01; REQ-ARCH-901; REQ-KRN-226 (spec:1207); REQ-POS-1305 (spec:1225); §4.4 spec:1274; §2.2 spec:440; REQ-ARCH-111 (spec:1185); REQ-KRN-221 (spec:1202).
- **Evidence anchors (from the lens):** dx-library L3: G1-1; K7:1124ff.
- **Recommended action (lens):** Add an SR that fixes one standalone set and one kit rule per part (stages S0–S6 per part on the 40-part map); revise or alias the conflicting rows.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-K7-013.
- **See also:** [FND-O2-026](#fnd-o2-026), [FND-O2-032](#fnd-o2-032).
- **Source:** [dx-library report](#a-dx-library) line 40.

<a id="fnd-o2-028"></a>

#### FND-O2-028 — major — §2.4 draws a different package graph from the U1 implementation graph the CI rules check, and omits the C0 satellites and sdk edges

- **Lens findings:** dx-library L5 (major); architecture-1 L7 (minor); security L15 (minor) (merged: same defect at the same locator).
- **Severity:** major; lenses disagree: dx-library L5 major, architecture-1 L7 minor, security L15 minor; the highest (major) is kept.
- **Claim:** §2.4 is X3's seam (public-type) graph but calls itself "U1's 51-identity graph"; REQ-DX-102–105 and LV-11 check implementation edges of U1 `packages.csv`, which the spec never names. In U1, sdk depends on every C0 part plus satellites and kernel depends only on budget, context and tools; in §2.4 sdk depends only on kernel and no composition reaches evals, keystore, egress, documents or identity, so the round-1 LiveCoreComposition is not expressible, REQ-DX-110's re-exports would be undeclared imports, and `web → server → kernel` conflicts with REQ-OBS-200 and the engine-client story. architecture-1 checked the 58 drawn edges acyclic and tier-monotone but finds the graph omits the C0 satellites `model-aisdk`, `tools-mcp` and `sandbox-local` and the `sdk → parts/satellites` edges (U1:297–301); invariant 4's satellite list omits them too (security: this invites third-party dependencies into the core `model` and `tools` packages, against Q22-2 A), and the C0 third-party dependencies (REQ-KRN-313 AI SDK provider; REQ-KRN-433 MCP client) have no named home under ADR-04. LV-11's graph-mutant gate needs the full declared graph.
- **Spec locator:** §2.4 (spec:487–540; invariant 4 at spec:546); REQ-DX-102–105 (spec:4228–4231); §3.2 spec:803–811.
- **Evidence anchors (from the lens):** dx-library L5: U1:297; joins row 54; REQ-OBS-200 (spec:4032). architecture-1 L7: U1 packages.csv; U1:297–301. security L15: U1:308, :397; Q22-2 A.
- **Recommended action (lens):** Adopt one machine-readable graph of implementation edges with tiers (U1 `packages.csv` as converged) as normative; list the satellites in the graph and invariant 4; label §2.4 as seams only and fix the edges for web, server and sdk.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-U1-011.
- **See also:** [FND-O2-025](#fnd-o2-025).
- **Source:** [dx-library report](#a-dx-library) line 67; [architecture-1 report](#a-architecture-1) line 79; [security report](#a-security) line 110.

<a id="fnd-o2-029"></a>

#### FND-O2-029 — major — The C0 identity slice has no implementing package, and the round-1 part count (21 vs 22) is inconsistent

- **Lens findings:** dx-library L9 (major); architecture-1 L13 (minor) (merged: same defect at the same locator).
- **Severity:** major; lenses disagree: dx-library L9 major, architecture-1 L13 minor; the highest (major) is kept.
- **Claim:** §8.5 places 22 C0 rows in `identity` (for example REQ-PLAT-508 pairing and REQ-PLAT-527–533 erasure), but §3.2 treats identity as a cross-cutting label, not a round-1 part, X3:52 and the joins say C1/round 2, and U1 introduces the identity package at C1. architecture-1: §3.2 and T10 say 21 parts with identity as a label, while §2.2 gives identity a C0 slice.
- **Spec locator:** §8.5 spec:2392; §3.2 spec:788; T10; §2.2.
- **Evidence anchors (from the lens):** dx-library L9: X3:52; joins; U1. architecture-1 L13.
- **Recommended action (lens):** Name the owning C0 package for each identity row (ledger, keystore, authority, …), or make `identity` a C0 package with a kit and an adopter and count 22 parts.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Source:** [dx-library report](#a-dx-library) line 119; [architecture-1 report](#a-architecture-1) line 115.

<a id="fnd-o2-030"></a>

#### FND-O2-030 — minor — The C0 scope of `documents` is inconsistent

- **Lens findings:** dx-library L13 (minor).
- **Severity:** minor.
- **Claim:** §4.3 says "C0 inert schemas; loading C1", but C0 REQ-KRN-209 (parser rules) and REQ-KRN-213 ("flagged at load") assume loading, its standalone story "parses definitions", and REQ-DX-112 (the loader) is C1.
- **Spec locator:** §4.3; REQ-KRN-209 (spec:1263); REQ-KRN-213; REQ-DX-112.
- **Evidence anchors (from the lens):** dx-library L13.
- **Recommended action (lens):** State what `documents` delivers at C0, including its parser path (see dx-library L1).
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **See also:** [FND-O2-025](#fnd-o2-025).
- **Source:** [dx-library report](#a-dx-library) line 166.

<a id="fnd-o2-031"></a>

#### FND-O2-031 — note — REQ-SCOPE-302 should state its reconciliation with Q22-2 A

- **Lens findings:** dx-library L17 (note).
- **Severity:** note.
- **Claim:** REQ-SCOPE-302 ("must not impose a zero-dependency constraint on any part") should state that it is reconciled with Q22-2 A through the distinction between a part and its satellites.
- **Spec locator:** REQ-SCOPE-302 (spec:4533).
- **Evidence anchors (from the lens):** dx-library L17.
- **Recommended action (lens):** Add the reconciliation sentence.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **See also:** [FND-O2-025](#fnd-o2-025).
- **Source:** [dx-library report](#a-dx-library) line 186.

<a id="fnd-o2-032"></a>

#### FND-O2-032 — minor — Hosting tier labels contradict the requirement placement, and the hosting standalone slices sit at C2 while hosting is standalone-required at C1

- **Lens findings:** architecture-2 L13 (minor).
- **Severity:** minor.
- **Claim:** 25 of the 34 H3 rows, including H3-A mapping and H3-B stop reconciliation, are C1 and C1 hosting needs them; only comparability (H3-C), the 18-rule binding (REQ-HST-300) and annotations are C2; yet §9.7 says "participant governance … C2". REQ-HST-328 (standalone seams) and REQ-HST-333 (the kit, including standalone adoption) are C2, while §2.3 and REQ-ARCH-901 make hosting standalone-required at C1.
- **Spec locator:** §2.2 spec:446; §3.1; §9.7 spec:2984.
- **Evidence anchors (from the lens):** architecture-2 L13.
- **Recommended action (lens):** Correct the labels and move the standalone slices of REQ-HST-328 and -333 to C1.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-H3-010.
- **See also:** [FND-O2-117](#fnd-o2-117), [FND-O2-027](#fnd-o2-027).
- **Source:** [architecture-2 report](#a-architecture-2) line 101.

<a id="fnd-o2-033"></a>

#### FND-O2-033 — note — The A2A facade has two owners, and §12.4's tier line misstates its rows

- **Lens findings:** architecture-2 L23 (note).
- **Severity:** note.
- **Claim:** §12.4 `expose` holds REQ-HST-239–245 and §10.4 `shared-state` holds REQ-ORC-419–423, with a duplicated major.minor rule (REQ-HST-240 and REQ-ORC-420); §12.4's tier line says "C1 · 2", but 14 of its rows are C2.
- **Spec locator:** §12.4; §10.4; REQ-HST-240; REQ-ORC-420.
- **Evidence anchors (from the lens):** architecture-2 L23.
- **Recommended action (lens):** Pick one owner, de-duplicate the version rule and correct the tier line (implied).
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Related routed rows (consolidator's link, not named by the lens):** FND-H2-007.
- **Source:** [architecture-2 report](#a-architecture-2) line 155.

<a id="fnd-o2-034"></a>

#### FND-O2-034 — note — The C0 subgraph of the §3.1 Mermaid diagram shows 13 of the 21 parts and omits `evals`

- **Lens findings:** mvp-realism L17 (note).
- **Severity:** note.
- **Claim:** The §3.1 diagram's C0 subgraph is incomplete.
- **Spec locator:** §3.1 spec:757–760.
- **Evidence anchors (from the lens):** mvp-realism L17.
- **Recommended action (lens):** Complete the C0 subgraph (implied).
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [mvp-realism report](#a-mvp-realism) line 165.

### 2.6 T6 — Evaluation science, Q-50 and Q22-9 propagation

<a id="fnd-o2-035"></a>

#### FND-O2-035 — major — The Q-50 2026-11-10 addendum (pilots only at C1, confirmatory at C2) is not propagated to the obligations and X4 placements

- **Lens findings:** evaluation L3 (major).
- **Severity:** major.
- **Claim:** SR-10 re-tiers only REQ-EVAL-235, -236, -250 and -252. X4's manifest, normative by reference, still places verdict-producing designs at C1 round 2: OBS-K1-001 (blocks the T3 verdict); OBS-K2-001, OBS-K3-001, OBS-K3-002, OBS-K2-003; OBS-K1-004 (freezing default@1 needs at least 299 trials from OBS-K1-001's full run); OBS-E2-002 (owner "build round 2, C1"); OBS-X3-002 ("before the first confirmatory C1 experiment"). REQ-ARCH-1212 hands these placements to decomposition as written.
- **Spec locator:** SR-10 (spec:253, 7151); §11.3 (spec:3555); §3.11 (spec:976–987); §0.1 item 4 (spec:57–60).
- **Evidence anchors (from the lens):** evaluation L3: DECISIONS:603–609; E2 §8 table (E2:985–992); register last rows for these obligations.
- **Recommended action (lens):** Re-place the confirmatory stage of each E2 §8 C1 design and its readouts at C2, keeping only the about-10% pilots at C1; list the affected obligations and blocked C1 rows (for example REQ-KRN-426, REQ-KRN-541) in SR-10.
- **Owner for disposition:** O3; coordinator (obligation-register placements) (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Source:** [evaluation report](#a-evaluation) line 31.

<a id="fnd-o2-036"></a>

#### FND-O2-036 — major — The confirmatory inference method is unresolved: three C1 rows prescribe conflicting interval methods and no CR reconciles them

- **Lens findings:** evaluation L1 (major).
- **Severity:** major.
- **Claim:** REQ-EVAL-224 requires Wilson per-cell intervals and test-inversion comparison intervals and says bootstrap intervals are never verdict inputs; REQ-ARCH-912 and ADR-21 prescribe case-cluster bootstrap intervals; REQ-IMP-310 and FND-S5r1-002 forbid ordinary Wilson on pooled or fractional case rates. OBS-X3-002 (the Q22-9 gate) calibrates the bootstrap, which E2's verdict path does not use. The spec states "below 30 cases descriptive" as fixed while OBS-X3-002 asks where that floor must sit.
- **Spec locator:** §11.3 spec:3552; REQ-EVAL-224 (spec:3601); REQ-ARCH-912 (spec:1135); REQ-IMP-310 (spec:1899); ADR-21 (spec:685); B.3 (spec:7194–7242, no entry).
- **Evidence anchors (from the lens):** evaluation L1: E2:76–84 (F4, bootstrap under-coverage in small clustered samples); E2:687–690; X3:1416–1421 (F7; "a 30-case floor is a convention"); OBS-X3-002 register row.
- **Recommended action (lens):** Add a CR and one ruling naming the interval and test per estimand; restrict Wilson to declared Bernoulli units; say what OBS-X3-002 gates and what happens if it fails; mark the 30-case floor provisional.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-S5r1-002.
- **Source:** [evaluation report](#a-evaluation) line 6.

<a id="fnd-o2-037"></a>

#### FND-O2-037 — major — Statistical reproduction contradicts Q22-9 (REQ-EVAL-243 vs REQ-EVAL-519 and the ruling)

- **Lens findings:** evaluation L2 (major).
- **Severity:** major.
- **Claim:** REQ-EVAL-243 keeps "re-execution is checked statistically", which is E2's original-interval coverage test; FND-E4-009 says this is not a replication method; REQ-EVAL-519 forbids original-interval overlap, contradicting REQ-EVAL-243, and is C1 live-executed, which cannot be reached while statistical reproduction is unsupported and C1 runs pilots only. The §0.1 precedence rule lets the ruling govern, so the lens says this does not block ratification, but the text must change.
- **Spec locator:** REQ-EVAL-243 (spec:3620); REQ-EVAL-519 (spec:3643); §11.3 (spec:3552); G.3 E4 row (spec:8342); §0.1 spec:66.
- **Evidence anchors (from the lens):** evaluation L2: E2:828, :842; DECISIONS:138 (Q22-9 "No statistical reproduction claims in spec 1"); E4:550.
- **Recommended action (lens):** Revise REQ-EVAL-243 to "re-expansion and re-analysis exact; statistical re-execution unsupported in spec 1"; make REQ-EVAL-519 a refusal at fixture-verified layer.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-E4-009.
- **Source:** [evaluation report](#a-evaluation) line 21.

<a id="fnd-o2-038"></a>

#### FND-O2-038 — major — Trial-to-run cardinality contradicts itself at C0 (REQ-ARCH-108 and D.1 vs X1 §9)

- **Lens findings:** evaluation L4 (major).
- **Severity:** major.
- **Claim:** REQ-ARCH-108 (C0, LV-01, adopted) and the D.1 trial row say a trial "owns exactly one run"; X1 §9 (normative by reference) and C0 REQ-EVAL-306/-532 require one subject run plus zero or more scoring runs, so LV-01 fails REQ-ARCH-108's predicate by design.
- **Spec locator:** REQ-ARCH-108 (spec:1058); D.1 trial row (spec:7443).
- **Evidence anchors (from the lens):** evaluation L4: X1:557, :563–564; FND-E3-003 (landing names "A3 REQ-ARCH-108 wording").
- **Recommended action (lens):** Revise REQ-ARCH-108 and the glossary row to X1:557.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-E3-003.
- **Source:** [evaluation report](#a-evaluation) line 43.

<a id="fnd-o2-039"></a>

#### FND-O2-039 — major — Live scoring is split across tiers: two rows require live sampling before its contract exists

- **Lens findings:** evaluation L5 (major).
- **Severity:** major.
- **Claim:** REQ-EVAL-108 is C1 live-executed and REQ-POS-110 is C0 on LV-01 ("Live sampling is deterministic … recorded"), but the live-scoring contract (REQ-EVAL-413–417, -420, -421) and OBS-E5-001 sit at C2 (X4's FLOOR rule: improve has no package before C2; all E5 rows homed in `improve`), while §11.2 lists E5-A to E5-D as normative anchors for evals. Round 1 has no live scorer, so REQ-POS-110 is unscorable on LV-01 (REQ-ARCH-1301) and LV-01's hold rule blocks round-1 exit.
- **Spec locator:** spec:3506 (REQ-EVAL-108); 2846 (REQ-POS-110); 3710–3721; §11.2 anchors (spec:3479–3484).
- **Evidence anchors (from the lens):** evaluation L5: E5:461; E5:699–701; X4 req-placement FLOOR rows; OBS-E5-001 last row.
- **Recommended action (lens):** Move REQ-EVAL-108 to C2 with E5-C, or re-home E5-C in `evals` at C1; slice REQ-POS-110 (offline scores at C0, live sampling later).
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-E3-012, FND-E5-002.
- **See also:** [FND-O2-056](#fnd-o2-056), [FND-O2-052](#fnd-o2-052).
- **Source:** [evaluation report](#a-evaluation) line 50.

<a id="fnd-o2-040"></a>

#### FND-O2-040 — major — The C0 eval runner and aggregation have no owning rows

- **Lens findings:** evaluation L6 (major).
- **Severity:** major.
- **Claim:** No C0 requirement defines the "one local benchmark task runner" (`runner: 'local-task'`: iterating a dataset over K replicates, trial identity and seal); REQ-EVAL-310 (the runner contract) is C1 and E3:548 puts the runner at C1; P-eval wide rows ship at C1 (REQ-RUN-242), yet C0 REQ-DX-180 (spine, LV-09) requires "equal P-eval rows" and C0 REQ-EVAL-103 requires aggregates.
- **Spec locator:** §3.2 (spec:785, 810); §11.2 (spec:3468); REQ-RUN-242 (spec:1413); REQ-DX-180 (spec:4275).
- **Evidence anchors (from the lens):** evaluation L6: meta-plan §5 row 13; X3:85; E3:548.
- **Recommended action (lens):** Add a C0 slice of REQ-EVAL-310 (local subject, seal, verify, score) plus a C0 eval projection or aggregate, or reword REQ-DX-180 to compare score records.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **See also:** [FND-O2-069](#fnd-o2-069), [FND-O2-054](#fnd-o2-054).
- **Source:** [evaluation report](#a-evaluation) line 63.

<a id="fnd-o2-041"></a>

#### FND-O2-041 — major — Harbor import at C1 has no execution backend

- **Lens findings:** evaluation L7 (major).
- **Severity:** major.
- **Claim:** Q22-9 fixes "Harbor import with Heniochos-hosted execution" at C1, but no C1 backend is named: the C1 backends are local sandbox-exec, the Linux helper and E2B; Docker is held (D-DOCKER, R-18); Terminal-Bench images are amd64-only on an arm64 host; REQ-EVAL-317 needs a Docker environment. X4 recorded that the pilot needs either Docker repair approval or the E2B backend; §3.9, S-l and R-18 drop that dependency.
- **Spec locator:** §3.9 (spec:930); §14.1 S-l (spec:4594); R-18 (spec:4650); §7.1 (spec:1949, 1956).
- **Evidence anchors (from the lens):** evaluation L7: X4_artifacts/addressed-questions-answers.csv row 50; E3:179–186 (F13); E3:198.
- **Recommended action (lens):** Name the backend for imported case images (E2B templates or a post-approval container class); add the D-DOCKER or E2B dependency to OBS-E3-001, REQ-EVAL-310/-317 and R-18.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** yes, proposed §Q row [O2-Q7](#o2-q7).
- **Routed rows this finding concerns:** FND-E3-011.
- **See also:** [FND-O2-058](#fnd-o2-058), [FND-O2-042](#fnd-o2-042).
- **Source:** [evaluation report](#a-evaluation) line 73.

<a id="fnd-o2-042"></a>

#### FND-O2-042 — major — The mini-swe-agent harness runs outside the box (REQ-EVAL-317)

- **Lens findings:** evaluation L8 (major).
- **Severity:** major.
- **Claim:** REQ-EVAL-317 hosts the harness as a subprocess driving its own Docker environment, so the harness is outside the box and only its actions are inside; this contradicts REQ-EVAL-311 (a hosted participant runs inside the case environment), REQ-EVAL-313 (Python only in sandbox placements) and FND-E3-015(b) (harness inside the box with broker-only egress). A sandboxed subprocess with Docker daemon access is not sandboxed.
- **Spec locator:** spec:3532 vs 3527 and 3529.
- **Evidence anchors (from the lens):** evaluation L8: E3:154 (F10); FND-E3-015 claim.
- **Recommended action (lens):** Revise REQ-EVAL-317 so the harness runs inside the box with no daemon access and broker-only egress; the lens routes the security aspect to the security lens.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-E3-015, FND-E3-009.
- **See also:** [FND-O2-041](#fnd-o2-041).
- **Coordinator note (O2 worker's own view, not a lens finding):** The security lens did not raise this; O3 should apply the security lens's concern (no daemon access, broker-only egress) when folding it.
- **Source:** [evaluation report](#a-evaluation) line 84.

<a id="fnd-o2-043"></a>

#### FND-O2-043 — major — The A/A gate's pass rule is statistically ill-posed (REQ-EVAL-252)

- **Lens findings:** evaluation L9 (major).
- **Severity:** major.
- **Claim:** REQ-EVAL-252 passes only if a single A/A family yields "no BETTER or WORSE"; at Holm FWER the measured familywise error is 0.048, so a correct engine fails about 5% of the time; one run has little power to detect anti-conservatism; no rule covers a chance failure and outcome-based retries are barred (REQ-EVAL-533). The row gates every confirmatory experiment.
- **Spec locator:** spec:3662; §3.9 (spec:947); §11.3 (spec:3555).
- **Evidence anchors (from the lens):** evaluation L9: E2:694; OBS-E2-002 required evidence.
- **Recommended action (lens):** State the nominal false-fail rate; make the simulation and reference-implementation cross-check the calibration evidence; pre-declare what a single rejection triggers.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Source:** [evaluation report](#a-evaluation) line 94.

<a id="fnd-o2-044"></a>

#### FND-O2-044 — minor — REQ-EVAL-324's subject mapping overstates N=1 evidence

- **Lens findings:** evaluation L10 (minor).
- **Severity:** minor.
- **Claim:** REQ-EVAL-324 makes `rapid_refill_breaker` a subject cause unconditionally on one run; H3 makes it subject only with observed compaction thrash, and H1 §4.4 (normative) maps it to infrastructure.
- **Spec locator:** spec:3535.
- **Evidence anchors (from the lens):** evaluation L10: H1:639; H3:107, :472; FND-E3-015(c).
- **Recommended action (lens):** Adopt H3's conditional mapping and reconcile H1 §4.4.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-E3-006, FND-E3-015.
- **Source:** [evaluation report](#a-evaluation) line 104.

<a id="fnd-o2-045"></a>

#### FND-O2-045 — minor — Oracle and do-nothing validation rules conflict across three C1 rows

- **Lens findings:** evaluation L11 (minor).
- **Severity:** minor.
- **Claim:** REQ-EVAL-123 (do-nothing "a margin below" the maximum), REQ-EVAL-305 (do-nothing "at its floor", else quarantine) and REQ-EVAL-529 ("no-op floor gap") set different pass rules for the same validation.
- **Spec locator:** spec:3516, 3522, 3652.
- **Evidence anchors (from the lens):** evaluation L11.
- **Recommended action (lens):** Pick one rule.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [evaluation report](#a-evaluation) line 111.

<a id="fnd-o2-046"></a>

#### FND-O2-046 — minor — The C1 holdout bullet overstates the C1 slice

- **Lens findings:** evaluation L12 (minor).
- **Severity:** minor.
- **Claim:** §11.3 says the holdout has "non-resetting family accounting", but C1's REQ-EVAL-231 counts per holdout only; cross-alias and derived-version metering is C2 (REQ-EVAL-408/-409, REQ-IMP-311) and per-family metering is C3 (REQ-IMP-217).
- **Spec locator:** spec:3551; 3608; 3705–3706.
- **Evidence anchors (from the lens):** evaluation L12.
- **Recommended action (lens):** Qualify the C1 slice, or refuse holdout queries at C1.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-E2-006.
- **Source:** [evaluation report](#a-evaluation) line 119.

<a id="fnd-o2-047"></a>

#### FND-O2-047 — minor — Harm-monitor rows REQ-IMP-115 and REQ-IMP-117 are adopted unqualified

- **Lens findings:** evaluation L13 (minor).
- **Severity:** minor.
- **Claim:** REQ-IMP-115 and REQ-IMP-117 (adopted unrevised) mandate always-valid harm tests, and REQ-IMP-117 allows rollback on them, while REQ-ARCH-1207 and ADR-22 bar both until a harm-monitor method is admitted.
- **Spec locator:** spec:3743, 3745, 3696, 3670.
- **Evidence anchors (from the lens):** evaluation L13.
- **Recommended action (lens):** Mark both rows revised, with REQ-ARCH-1207's condition.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-I1-004.
- **Source:** [evaluation report](#a-evaluation) line 127.

<a id="fnd-o2-048"></a>

#### FND-O2-048 — minor — Optimizer-launch rows REQ-PLAT-721/-722 sit at C2 though Q22-9 A puts optimizers at C3

- **Lens findings:** evaluation L14 (minor).
- **Severity:** minor.
- **Claim:** REQ-PLAT-722 is live-executed and waits on OBS-I2-001 (round 4); FIXED-Q22-9A covered only REQ-IMP-200–223.
- **Spec locator:** spec:3843–3844; §3.9 (spec:949).
- **Evidence anchors (from the lens):** evaluation L14.
- **Recommended action (lens):** Re-tier to C3, or state them as C2 refusal fixtures only.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-I2-001.
- **Source:** [evaluation report](#a-evaluation) line 133.

<a id="fnd-o2-049"></a>

#### FND-O2-049 — minor — Eval terminology is used against its definitions (arm, replicate, cell, subject)

- **Lens findings:** evaluation L15 (minor).
- **Severity:** minor.
- **Claim:** D.1 bans "arm" (use "cell") yet about 20 rows use it in another sense (for example REQ-EVAL-215, -219, REQ-IMP-115); "Replicate … differing only in seed" contradicts REQ-EVAL-201 (seed is not a factor); LV-01's hold, "any cell not-scorable", uses X4's sense of "cell", and in E2's sense the seeded not-scorable case would block exit; REQ-EVAL-103 says "subject" where X1:516's OutcomeCause says `task`.
- **Spec locator:** spec:7444, 7451; 3578; live-legs.csv LV-01 hold.
- **Evidence anchors (from the lens):** evaluation L15.
- **Recommended action (lens):** Add glossary rulings for these terms.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-E5-010.
- **See also:** [FND-O2-056](#fnd-o2-056), [FND-O2-098](#fnd-o2-098).
- **Source:** [evaluation report](#a-evaluation) line 140.

<a id="fnd-o2-050"></a>

#### FND-O2-050 — note — §3.8 quotes Haiku 5.5 prices without the price-tier qualifier

- **Lens findings:** evaluation L18 (note).
- **Severity:** note.
- **Claim:** §3.8 omits "for prompts up to 100,000 tokens"; above that, prices are five times higher.
- **Spec locator:** §3.8 (spec:908).
- **Evidence anchors (from the lens):** evaluation L18: X4:331; E2:177; T3:317 (tiers in PriceSnapshot).
- **Recommended action (lens):** Add the qualifier (implied).
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-E2-010.
- **Source:** [evaluation report](#a-evaluation) line 167.

<a id="fnd-o2-051"></a>

#### FND-O2-051 — note — T3's "supported" mark rests on design only

- **Lens findings:** evaluation L20 (note).
- **Severity:** note.
- **Claim:** The T3 mark cites ADR-16 and ADR-21, and ADR-21 is not admitted; the only runnable cases were at ceiling (FND-E3-011).
- **Spec locator:** §16.1 (spec:4677).
- **Evidence anchors (from the lens):** evaluation L20; FND-E3-011.
- **Recommended action (lens):** Use "supported as a design; value untested until C2", matching T5's wording.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-E3-011.
- **Source:** [evaluation report](#a-evaluation) line 174.

<a id="fnd-o2-052"></a>

#### FND-O2-052 — note — Part ownership in §11.2 is muddled

- **Lens findings:** evaluation L21 (note).
- **Severity:** note.
- **Claim:** §11.2 says "from E1, E3, E4" and "integrity assessors C1" for evals, but the integrity rows (REQ-EVAL-526, -528, -529) are in §11.3 and the E5 rows are in §11.4.
- **Spec locator:** §11.2 (spec:3463, 3473).
- **Evidence anchors (from the lens):** evaluation L21.
- **Recommended action (lens):** Align the §11.2 ownership statement with the row placement (implied).
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-E3-012.
- **See also:** [FND-O2-039](#fnd-o2-039).
- **Source:** [evaluation report](#a-evaluation) line 178.

### 2.7 T7 — Gates, exit rules and round-1 realism

<a id="fnd-o2-053"></a>

#### FND-O2-053 — major — The spine is not a buildable subset, so spine-first order and the 1a fallback cannot run as written

- **Lens findings:** mvp-realism L1 (major).
- **Severity:** major.
- **Claim:** 594 C0 rows have a G0 path and 476 of them are not spine rows (kernel 68, effects 49, ledger 46, contracts 39, platform 39, sdk 37, tools 22, model 22, evals 10, reference-agent 10). LV-01 and LV-02 cannot run at GATE-LIVE-0 without several of them (for example REQ-KRN-101, REQ-KRN-300, REQ-RUN-200/-202, REQ-DX-317, REQ-EVAL-104); the ledger has 2 spine rows out of 60. X4 defines the spine as a filter on acceptance layer, not a dependency closure; X4r1 option C sizes 1a at 178 rows and 26–31 tickets.
- **Spec locator:** §3.2 Q-56 ruling (spec:794–798) and "spine alone is 26–31" (spec:792); §3.3 (spec:816–834); REQ-ARCH-1201 (spec:995).
- **Evidence anchors (from the lens):** mvp-realism L1: part tables parsed in memory; X4:215–217; X4r1:99.
- **Recommended action (lens):** Define the pre-G0 set as the dependency closure of the G0 legs and re-size it; restate REQ-ARCH-1201 and the 1a definition; if 1a grows materially, flag it for O5.
- **Owner for disposition:** O3; O5 if 1a grows materially (must be dispositioned by O3).
- **Operator decision implied:** none.
- **See also:** [FND-O2-054](#fnd-o2-054).
- **Source:** [mvp-realism report](#a-mvp-realism) line 6.

<a id="fnd-o2-054"></a>

#### FND-O2-054 — major — The spec's own sizing method does not support its round-1 size claims; the conservative band already trips Q-56's fallback trigger

- **Lens findings:** mvp-realism L2 (major).
- **Severity:** major.
- **Claim:** Re-running X4's per-part formula in memory reproduces 85/76/60; adding O1's 26 rows as behavioural gives 87/78/61, so the conservative band (87) exceeds Q-56's "more than about 85" trigger (OBS-X4-002 counts implementation tickets only). O1-Q4 says the round stays inside the band's upper part, which is false at the conservative band; O1-Q4 options (B) and (C) are labelled "Keep 920" but give 927 and 922 (FND-O1-012(b), B.4 uncorrected). X4 counts the 135 POS/SCOPE rows as zero because "synthesis merges them", but SR-11 merges none yet says X4's sizing assumption holds; counting them as behavioural gives 100/87/69, and 101/90/70 with O1's rows. The 7 fixed ticket rows (X4:230) are never mentioned. Limit stated by the lens: O1's rows and the POS/SCOPE rows are assumed behavioural.
- **Spec locator:** §3.2 (spec:792); SR-19 (spec:262, 7162–7167); O1-Q4 (spec:7273–7281); SR-11 (spec:254, 7152–7154); T10 (spec:4684).
- **Evidence anchors (from the lens):** mvp-realism L2: X4 sizing.txt; X4:228, :230; OBS-X4-002; FND-O1-012(b).
- **Recommended action (lens):** Correct O1-Q4's arithmetic and its band claim; state the sensitivity range and that the conservative band already trips the fallback; state what the "about 85" threshold counts.
- **Owner for disposition:** O3; operator at O5 (Q-56 trigger) (must be dispositioned by O3).
- **Operator decision implied:** yes, proposed §Q row [O2-Q4](#o2-q4).
- **Routed rows this finding concerns:** FND-O1-012, FND-X4-002, FND-X4-010.
- **See also:** [FND-O2-053](#fnd-o2-053), [FND-O2-001](#fnd-o2-001).
- **Source:** [mvp-realism report](#a-mvp-realism) line 25.

<a id="fnd-o2-055"></a>

#### FND-O2-055 — major — The round-1 exit rule for held rows is undefined and inconsistent

- **Lens findings:** mvp-realism L4 (major).
- **Severity:** major.
- **Claim:** REQ-SCOPE-300 requires every C0 row closed at exit; live-legs.csv says round 1 can exit on macOS without LV-12, but only REQ-SEC-901, REQ-SEC-419 and REQ-PLAT-107 carry that exception; the other 12 LV-12 rows read "G1 on LV-12 only", five of them spine rows (REQ-SEC-103, -900, -902, REQ-PLAT-108, -224); Q-58 caps LV-12 at three jobs; RoundOneExit allows a `hold` outcome; REQ-SCOPE-316 forbids carrying a row without a named waiver; the 21 release-group NONE rows close at a release gate round 1 never holds (REQ-ARCH-1210).
- **Spec locator:** REQ-SCOPE-300 (spec:4531); §3.3 (spec:832); RoundOneExit (spec:812–813); LV-12 hooks (spec:1968–1994, 2062, 4309–4311, 4358); §3.6 Release (spec:886); REQ-SCOPE-316 (spec:4569); REQ-ARCH-1210 (spec:999).
- **Evidence anchors (from the lens):** mvp-realism L4: live-legs.csv LV-12; Q-58.
- **Recommended action (lens):** Write one exit rule (which holds block exit, which may stay held under a declared-unverified platform, how the release rows close); say what form a REQ-SCOPE-316 waiver takes; align every LV-12 hook to the rule.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-X4-012.
- **See also:** [FND-O2-057](#fnd-o2-057), [FND-O2-058](#fnd-o2-058), [FND-O2-060](#fnd-o2-060), [FND-O2-131](#fnd-o2-131).
- **Source:** [mvp-realism report](#a-mvp-realism) line 54.

<a id="fnd-o2-056"></a>

#### FND-O2-056 — major — LV-01's adopted hold rule makes round-1 exit depend on cells that are designed to be not-scorable or depend on model behaviour (including G0-01t's stochastic tamper)

- **Lens findings:** mvp-realism L5 (major); evaluation L16 (minor) (merged: same defect at the same locator).
- **Severity:** major; lenses disagree: mvp-realism L5 major, evaluation L16 minor; the highest (major) is kept.
- **Claim:** The LV-01 hold reads "any cell not-scorable … round 1 does not exit", yet LV-01's data seeds a case whose tests cannot start (not-scorable); INJ-01g is not-scorable if the model issues no parallel calls; the tamper case and the malformed-argument case both need Haiku to misbehave at K = 3; CONVENTIONS says not-scorable is missing data, never a failure. evaluation: the seeded tamper case needs Haiku to choose to edit its own test file and no injection forces it; if no replicate tampers, REQ-EVAL-527 and REQ-KRN-628 are unscorable at GATE-LIVE-0 (REQ-ARCH-1301) and the 118 count fails.
- **Spec locator:** §0.1 item 4 (adopts live-legs.csv); §3.4 LV-01 (spec:843); §3.3 G0-01t (spec:826).
- **Evidence anchors (from the lens):** mvp-realism L5: leg-corrections l.8, l.41; CONVENTIONS l.225. evaluation L16: X4r1:262; LV-01 data.
- **Recommended action (lens):** Separate expected not-scorable cells from unexpected ones; for each elicitation cell design the condition to arise deterministically (evaluation: a deterministic tamper injection) or name its fallback.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **See also:** [FND-O2-049](#fnd-o2-049), [FND-O2-039](#fnd-o2-039).
- **Source:** [mvp-realism report](#a-mvp-realism) line 70; [evaluation report](#a-evaluation) line 149.

<a id="fnd-o2-057"></a>

#### FND-O2-057 — major — SR-03 option (b) cannot hold for the 15 LV-12 rows, and O1-Q1 presents it as if it does

- **Lens findings:** mvp-realism L6 (major).
- **Severity:** major.
- **Claim:** Option (b) requires each host cell to run over the exact build artifacts and stores of a composed LV-01 run at the same gate; composed runs happen only on the Mac, LV-12 runs on a GitHub Ubuntu runner, model-free, with no secrets (Q-58), the helper is built in the workflow or attached, and no store from a composed run reaches the runner.
- **Spec locator:** §3.5 (spec:875); REQ-SCOPE-300 (spec:4531); O1-Q1 (spec:7265); REQ-ARCH-1203 (spec:1968).
- **Evidence anchors (from the lens):** mvp-realism L6: X4r1:176; Q-58.
- **Recommended action (lens):** Bind LV-12 by source commit (sourceSha) and helper digest and attach it to the G1 evidence report; restate O1-Q1's "232 bound rows" figure.
- **Owner for disposition:** O3; O5 (corrected operator question) (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-X4-012.
- **See also:** [FND-O2-055](#fnd-o2-055).
- **Source:** [mvp-realism report](#a-mvp-realism) line 82.

<a id="fnd-o2-058"></a>

#### FND-O2-058 — major — The Linux helper, which carries five spine rows, has no development or test loop in round 1

- **Lens findings:** mvp-realism L7 (major).
- **Severity:** major.
- **Claim:** The host is macOS and Docker is held; Linux runs only in at most three runner jobs, each push needing its own operator question (Q-58; REQ-ARCH-1306); S1r1's earlier Landlock cells were all not scorable; the approved image restricts unprivileged user namespaces, so `full` mode probably cannot run (X4: full mode runs only where namespaces are permitted), leaving REQ-SEC-103's full-mode clause unobservable.
- **Spec locator:** §7.1 (spec:1917–1946); §3.7 (spec:894–898); §3.4 LV-12 "in both modes" (spec:854); R-18 (spec:4650).
- **Evidence anchors (from the lens):** mvp-realism L7: spec:1942, 1944; X4:396; Q-58; REQ-ARCH-1306.
- **Recommended action (lens):** Take the Linux-only rows out of the spine or make them conditional on a Linux claim (consistent with mvp-realism L4); state what happens if all three jobs fail and the condition for full mode; consider a HUMAN row for a Linux development environment.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** yes, proposed §Q row [O2-Q7](#o2-q7).
- **Routed rows this finding concerns:** FND-X4-003, FND-X4-009.
- **See also:** [FND-O2-055](#fnd-o2-055), [FND-O2-073](#fnd-o2-073), [FND-O2-092](#fnd-o2-092), [FND-O2-041](#fnd-o2-041).
- **Coordinator note (O2 worker's own view, not a lens finding):** The security lens (L24) says the spec presents the AppArmor user-namespace restriction as found when S1r1 recorded only the sysctl; this entry's evidence relies on that statement (see §3).
- **Source:** [mvp-realism report](#a-mvp-realism) line 93.

<a id="fnd-o2-059"></a>

#### FND-O2-059 — major — Spine row REQ-PLAT-401 cannot pass under SR-03

- **Lens findings:** mvp-realism L8 (major).
- **Severity:** major.
- **Claim:** REQ-PLAT-401 requires that "Before O4 every C0 requirement maps to a fixture cell and named live cell", but the 63 NONE rows have no live cell by design (§3.6), and REQ-ARCH-1202 allows an explicit statement that no live leg can observe a row.
- **Spec locator:** spec:1299 (LV-11 CI, spine); REQ-ARCH-1202 (spec:996).
- **Evidence anchors (from the lens):** mvp-realism L8.
- **Recommended action (lens):** Reword REQ-PLAT-401 to REQ-ARCH-1202's form, or move its clause to spec-process.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Source:** [mvp-realism report](#a-mvp-realism) line 105.

<a id="fnd-o2-060"></a>

#### FND-O2-060 — minor — Some C0 release and governance rows cannot be landed by tickets or closed in round 1

- **Lens findings:** mvp-realism L9 (minor).
- **Severity:** minor.
- **Claim:** REQ-PLAT-602 needs an "independent quorum" and -603 named security contacts; §13.3 makes these operator facts at the first release gate (OBS-L4-003, open); round 1 publishes nothing (also REQ-PLAT-616, -621).
- **Spec locator:** REQ-PLAT-602 (spec:4391), -603 (4392), -616 (4401), -621 (4406); §13.3 (spec:4383); SR-21 (spec:7173).
- **Evidence anchors (from the lens):** mvp-realism L9: OBS-L4-003.
- **Recommended action (lens):** Present O1-Q4(B) as the consistent placement, or move these rows to the first release gate.
- **Owner for disposition:** O3; O5 (operator question presentation).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-X4-012.
- **See also:** [FND-O2-131](#fnd-o2-131), [FND-O2-055](#fnd-o2-055).
- **Source:** [mvp-realism report](#a-mvp-realism) line 113.

<a id="fnd-o2-061"></a>

#### FND-O2-061 — minor — The budget mechanics are unstated where they bind

- **Lens findings:** mvp-realism L10 (minor).
- **Severity:** minor.
- **Claim:** The re-run allowance is the RERUN line (84 runs, spine legs at one gate) plus one X4r1 re-run, while non-spine legs (LV-04's 160 runs, LV-06 re-sizing, LV-07, LV-09, LV-13) have none; headroom at the ceilings is USD 1.71; whether the cap counts billed spend or reserved ceilings is not stated (X4:340 calls the ceiling total a reservation bound); GATE-LIVE-0's share is not given; new cells for the 14%-or-more recall residual (spec:858) are unfunded.
- **Spec locator:** §3.8 (spec:901–918); REQ-ARCH-1305 (spec:1004).
- **Evidence anchors (from the lens):** mvp-realism L10: X4:340.
- **Recommended action (lens):** State the accounting basis, the per-gate amounts, the re-run allowance per leg, and how residual cells are paid for.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-X4-005.
- **Source:** [mvp-realism report](#a-mvp-realism) line 122.

<a id="fnd-o2-062"></a>

#### FND-O2-062 — minor — There is no host-continuity rule for the only verified platform

- **Lens findings:** mvp-realism L11 (minor).
- **Severity:** minor.
- **Claim:** macOS 14.4 (23E214) on the operator's Mac is the only claim and every later round re-runs the spine "on the same named host"; nothing addresses an OS update or drift.
- **Spec locator:** spec:790, 893; REQ-ARCH-1211 (spec:993).
- **Evidence anchors (from the lens):** mvp-realism L11.
- **Recommended action (lens):** Add a freeze or drift rule (re-run LV-03 and narrow the claim on drift).
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-X5-005.
- **Source:** [mvp-realism report](#a-mvp-realism) line 132.

<a id="fnd-o2-063"></a>

#### FND-O2-063 — minor — Load-bearing records and checks live only in gitignored paths

- **Lens findings:** mvp-realism L13 (minor).
- **Severity:** minor.
- **Claim:** §3.5 cites `out/c0kinds.json` as "§0.1 item 4", the Appendix A completeness check and §3.2's re-run of `gen/size.mjs` depend on `docs/planning/work/`, which is gitignored, and §0.1 item 4 does not list `c0kinds.json`.
- **Spec locator:** §3.5 (spec:872); Appendix A completeness check (spec:4717); §3.2.
- **Evidence anchors (from the lens):** mvp-realism L13.
- **Recommended action (lens):** Commit what O6 needs, or cite only committed artifacts.
- **Owner for disposition:** O3; coordinator (commit decision).
- **Operator decision implied:** none.
- **See also:** [FND-O2-119](#fnd-o2-119).
- **Source:** [mvp-realism report](#a-mvp-realism) line 146.

<a id="fnd-o2-064"></a>

#### FND-O2-064 — minor — "Small" is never reconciled with Q-56

- **Lens findings:** mvp-realism L14 (minor).
- **Severity:** minor.
- **Claim:** OL-055 is discharged as a "small first round" and B.1 Q-19 and meta-plan §11 item 3 require a small round 1, while §3.2 and T10 say round 1 is not small, which Q-56 accepted.
- **Spec locator:** OL-055 (spec:7578); B.1 Q-19 (spec:7074); meta-plan §11 item 3.
- **Evidence anchors (from the lens):** mvp-realism L14.
- **Recommended action (lens):** Record that Q-56 governs "small" in Q-19 and O4 item 3, and fix OL-055's discharge text.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [mvp-realism report](#a-mvp-realism) line 151.

<a id="fnd-o2-065"></a>

#### FND-O2-065 — minor — The Linux half of OBS-S4-001 has no defined leg

- **Lens findings:** mvp-realism L16 (minor).
- **Severity:** minor.
- **Claim:** Its register row places it "Linux in LV-12", but LV-12's procedure and Q-58's helper-matrix scope define no package-manager broker cells.
- **Spec locator:** OBS-S4-001 register row; LV-12 procedure.
- **Evidence anchors (from the lens):** mvp-realism L16.
- **Recommended action (lens):** Add the cells to LV-12, or re-place the Linux half.
- **Owner for disposition:** O3; coordinator (obligation placement).
- **Operator decision implied:** none.
- **Source:** [mvp-realism report](#a-mvp-realism) line 161.

<a id="fnd-o2-066"></a>

#### FND-O2-066 — note — The LV-04 OBS-S3-003 arms assume 20 tasks × K3, but the LV-01 dataset has 12 cases

- **Lens findings:** mvp-realism L18 (note).
- **Severity:** note.
- **Claim:** The obligation needs at least 5.
- **Spec locator:** LV-04; OBS-S3-003.
- **Evidence anchors (from the lens):** mvp-realism L18.
- **Recommended action (lens):** Reconcile the arm sizing with the dataset (implied).
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [mvp-realism report](#a-mvp-realism) line 167.

<a id="fnd-o2-067"></a>

#### FND-O2-067 — note — LV-06's envelope is unstated

- **Lens findings:** mvp-realism L19 (note).
- **Severity:** note.
- **Claim:** LV-06 runs are budgeted at ×3 run-equivalents, but the guard enforces USD 0.30 per run.
- **Spec locator:** spec:908.
- **Evidence anchors (from the lens):** mvp-realism L19.
- **Recommended action (lens):** State LV-06's envelope.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [mvp-realism report](#a-mvp-realism) line 169.

<a id="fnd-o2-068"></a>

#### FND-O2-068 — note — Pre-G0 provider-transport fixtures and the HUMAN rows are unstated

- **Lens findings:** mvp-realism L20 (note).
- **Severity:** note.
- **Claim:** Where the provider-transport fixtures used before G0 come from is unstated (Q-57 funds legs only; REQ-PLAT-414), and the HUMAN rows (per-push, per-gate and spend-limit setup) are outside the ticket band.
- **Spec locator:** REQ-PLAT-414; §3.
- **Evidence anchors (from the lens):** mvp-realism L20.
- **Recommended action (lens):** State both (implied).
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [mvp-realism report](#a-mvp-realism) line 171.

<a id="fnd-o2-069"></a>

#### FND-O2-069 — major — The LV-09 witness does not match the leg the spec adopts

- **Lens findings:** dx-library L4 (major).
- **Severity:** major.
- **Claim:** §2.3 says LV-09 adopts eight parts (effects and authority among them), but the adopted live-legs.csv row adopts six (model, budget, sandbox, ledger, the keystore port and evals), and REQ-KRN-223 (spine) adopts authority and budget with fixtures only (S-HR2). 40 C0 rows map to "LV-09 COMPOSED", several for parts LV-09 never loads (REQ-SEC-205, -608, -709; REQ-RUN-306; REQ-KRN-405; REQ-KRN-700; REQ-RUN-633; REQ-PLAT-325); REQ-DX-150 is a CI example-index row; X4r1's leg-corrections.csv has no LV-09 row; T7 claims "LV-09 live adopters for eight parts". Under REQ-ARCH-1301, rows whose condition is undefined are unscorable.
- **Spec locator:** §2.3 spec:482; REQ-KRN-223 (spec:1204); spec:2139, 2166, 2194, 1485, 2653, 2550, 1422, 4439; REQ-DX-150 (spec:4261); §16.1 T7 (spec:4681).
- **Evidence anchors (from the lens):** dx-library L4: live-legs.csv line 10; X4r1 leg-corrections.csv.
- **Recommended action (lens):** Either amend LV-09's procedure through an SR (adding parts and cells), or remap these rows to LV-11 or LV-13 at fixture layer; then correct T7.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-K7-013.
- **See also:** [FND-O2-040](#fnd-o2-040).
- **Source:** [dx-library report](#a-dx-library) line 54.

<a id="fnd-o2-070"></a>

#### FND-O2-070 — major — REQ-SCOPE-313 requires a C0 wire binding that no C0 part provides

- **Lens findings:** dx-library L7 (major).
- **Severity:** major.
- **Claim:** REQ-SCOPE-313 (C0, LV-01 COMPOSED) requires an in-process binding and at least one wire binding, but REQ-DX-200 puts transports at C1, REQ-DX-201 (C1) defines the JSON-RPC framing, X1:638 says wire presentation is C1, `server` and `expose` are C1, and the A4 source gave fixture-verified, not live.
- **Spec locator:** REQ-SCOPE-313 (spec:4544); REQ-DX-200 (spec:2800); REQ-DX-201 (spec:3935).
- **Evidence anchors (from the lens):** dx-library L7: X1:638; A4:580.
- **Recommended action (lens):** Revise to in-process at C0 and wire at C1, or place and size a C0 stdio binding.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **See also:** [FND-O2-054](#fnd-o2-054).
- **Source:** [dx-library report](#a-dx-library) line 92.

<a id="fnd-o2-071"></a>

#### FND-O2-071 — note — The round 2a/2b lists in §3.9 omit C1 slices that coordination and hosting depend on

- **Lens findings:** architecture-2 L24 (note).
- **Severity:** note.
- **Claim:** Omitted: the budget child/controller, the scheduler deadline waker, full egress, the Postgres ledger and full authority policy. architecture-2 routes this note to the mvp-realism lens.
- **Spec locator:** §3.9.
- **Evidence anchors (from the lens):** architecture-2 L24.
- **Recommended action (lens):** Add the omitted C1 slices to the round lists (implied).
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [architecture-2 report](#a-architecture-2) line 157.

### 2.8 T8 — Security and authority

<a id="fnd-o2-072"></a>

#### FND-O2-072 — critical — At C0 an "unsafe acknowledgement" can switch off approval for an unsandboxed host shell, contradicting Q-41 (REQ-POS-522; LV-04 INJ-04f)

- **Lens findings:** security L1 (critical).
- **Severity:** critical.
- **Claim:** X4r1 leg-corrections.csv:40 expects the acknowledged branch to be "recorded on the run" and §3.4:846 calls it "recording the switch"; the source P5 F34 ports MAF's `acknowledge_unsafe` → `never_require` "where Heniochos permits an unsandboxed backend at all". Q-41: weaker modes exist only as named capabilities granted through authority; REQ-SEC-112 requires a one-shot approval auto-approval cannot grant; REQ-SEC-218 makes `sandbox.weaken` human-interactive, once only; REQ-SEC-604 refuses a blanket auto-approve mode; L6:407: C0 has no admitted presence verifier.
- **Spec locator:** REQ-POS-522 (§4.2, spec:1224); §3.4 LV-04 (spec:846, INJ-04f).
- **Evidence anchors (from the lens):** security L1: X4r1 leg-corrections.csv:40; P5:506–510; DECISIONS:416–417 (Q-41); REQ-SEC-112 (spec:1984), REQ-SEC-218 (spec:2150), REQ-SEC-604 (spec:2163); L6:407.
- **Recommended action (lens):** Revise REQ-POS-522 so no acknowledgement can disable per-call approval of unsandboxed execution, routing it to REQ-SEC-112/-218; make INJ-04f expect refusal in both branches; keep the container clause at C1.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-S7-003.
- **See also:** [FND-O2-002](#fnd-o2-002), [FND-O2-076](#fnd-o2-076).
- **Source:** [security report](#a-security) line 6.

<a id="fnd-o2-073"></a>

#### FND-O2-073 — critical — Linux partial mode runs commands although REQ-SEC-104 cannot hold for protected names inside a granted subtree; the "narrow the claim" resolution is a silent weakening

- **Lens findings:** security L2 (critical).
- **Severity:** critical.
- **Claim:** X4r1:385: Landlock cannot carve an exception inside a granted tree, a property of the mechanism, so labelling it UNVERIFIED is wrong; the refusal column covers only new top-level entries; partial mode is likely the only Ubuntu 24.04+ mode (bwrap absent, userns sysctl restricted, FND-S1r1-006); Codex refuses legacy Landlock for restricted policies (S1:152–161); REQ-SEC-104 exists so nested hooks and configuration cannot be planted for later sessions, and Q-41 requires refusal when enforcement cannot be established.
- **Spec locator:** §7.1 table, protected-paths row (spec:1928); REQ-SEC-103 as revised (spec:1976); REQ-SEC-104 (spec:1977).
- **Evidence anchors (from the lens):** security L2: X4r1:385; FND-S1r1-006; S1:152–161; Q-41.
- **Recommended action (lens):** In partial mode refuse any policy that grants a writable subtree that could hold protected names, or make deep-path exposure a named weaker mode granted through authority; delete the "narrow the claim" branch.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-S1r1-006.
- **See also:** [FND-O2-058](#fnd-o2-058), [FND-O2-093](#fnd-o2-093).
- **Source:** [security report](#a-security) line 19.

<a id="fnd-o2-074"></a>

#### FND-O2-074 — critical — The spec says both yes and no to the macOS file-based login keychain as C0 custody (critical, conditional on the Q22-7b A text presented)

- **Lens findings:** security L3 (critical, conditional).
- **Severity:** critical; the lens marks it critical (conditional): major only if the clause was not presented.
- **Claim:** §8.2:2244 says custody "does not use the file-based login keychain", while REQ-SEC-433 makes `macos-keychain` a C0 provider through `/usr/bin/security`, and REQ-SEC-437 and REQ-SEC-432's `os-backup` assume it. Q22-7b option A as written in X3r1:489 includes "It is not the macOS file-based login keychain", REQ-ARCH-1001 makes X3r1 §4 the readout presented, DECISIONS:136 abridges the selected text with "…"; S4:965/:1061 say the keychain is file-based and backed up (escrow `os-backup`), S4:941 says erasure completes only after the backup retention window, and the Q22-7b condition requires backup exclusion. The lens rates this critical, dropping to major only if the clause was not presented.
- **Spec locator:** §8.2 spec:2244; REQ-SEC-433 (spec:2282); REQ-SEC-437 (spec:2285); REQ-SEC-432 (spec:2281); REQ-ARCH-1001 (spec:707).
- **Evidence anchors (from the lens):** security L3: X3r1:489; DECISIONS:136; S4:965, :1061, :941.
- **Recommended action (lens):** O3 checks the exact Q22-7b A text that was presented; if it is as in X3r1, remove `macos-keychain` from C0 (revise REQ-SEC-433, -437, -432); otherwise put the question to the operator.
- **Owner for disposition:** O3; operator if the clause was not presented (must be dispositioned by O3).
- **Operator decision implied:** yes, proposed §Q row [O2-Q2](#o2-q2).
- **Routed rows this finding concerns:** FND-S4-010.
- **See also:** [FND-O2-085](#fnd-o2-085).
- **Source:** [security report](#a-security) line 31.

<a id="fnd-o2-075"></a>

#### FND-O2-075 — major — The invariant "no run can hold a principal action" is placed at C1, without S3's invariant-at-C0, yet C0 rows depend on it (REQ-SEC-209)

- **Lens findings:** security L4 (major).
- **Severity:** major.
- **Claim:** S3:1461 reads "engineered (invariant at C0); fixture-verified · C1" and S3:437 calls it a floor invariant; C0 rows REQ-DX-244, REQ-SEC-241, REQ-HST-231 and REQ-PLAT-505 depend on it, and basic durable approvals are C0 (§8.1:2100).
- **Spec locator:** REQ-SEC-209 (spec:2203; C1, blank path).
- **Evidence anchors (from the lens):** security L4: S3:1461, :437; spec:2809, 2158, 2131, 2406, 2100.
- **Recommended action (lens):** Split the row into a C0 invariant slice with a fixture (no run grant table holds `approval.answer` and the other principal actions) and the C1 vocabulary.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-S3-018.
- **See also:** [FND-O2-054](#fnd-o2-054).
- **Source:** [security report](#a-security) line 42.

<a id="fnd-o2-076"></a>

#### FND-O2-076 — major — The spec never says C0 has no admitted presence verifier, so the human-interactive class is unavailable at C0, and the C0 operator-scope holder is unstated

- **Lens findings:** security L5 (major).
- **Severity:** major.
- **Claim:** L6:407: none is admitted at C0; S7:673: "C0 refusal/C1 verifier"; REQ-HST-220 (a TTY is not presence) is C1 only; who holds operator scope at C0 (REQ-SEC-211, -518, -440) is unstated and REQ-PLAT-506 is C1.
- **Spec locator:** §8.1; §8.5 spec:2388; §7.1; REQ-SEC-112 (spec:1984); REQ-SEC-240 third fallback (spec:2157); REQ-SEC-615 (spec:2173).
- **Evidence anchors (from the lens):** security L5: L6:407; S7:673, :649; REQ-HST-220 (spec:4105).
- **Recommended action (lens):** State that at C0 `sandbox.weaken` and the provenance exceptions refuse with a typed reason; pull the TTY/keystroke negative into C0; name the C0 operator-scope holder and where that layer is stored.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-L6-002, FND-L6-006, FND-S7-006.
- **See also:** [FND-O2-072](#fnd-o2-072), [FND-O2-054](#fnd-o2-054).
- **Source:** [security report](#a-security) line 49.

<a id="fnd-o2-077"></a>

#### FND-O2-077 — major — The process-env weaker mode is available at C0, but REQ-SEC-412 claims scrubbing keeps the secret out of model context; master-key escrow is contradictory

- **Lens findings:** security L6 (major).
- **Severity:** major.
- **Claim:** FND-S4-022(a): only stdout, stderr and tool results are scrubbed, so file and tunnel readback still reach context (the finding is "not synthesized", G.1:8055); the disclosure REQ-SEC-629 is C1 while REQ-PLAT-517 is C0. FND-S4-022(b): REQ-SEC-435's "masters never escrowed" conflicts with REQ-SEC-429 (masters wrapped under the KEK) and with REQ-SEC-432's recovery-key and kms escrow profiles.
- **Spec locator:** REQ-SEC-412 (spec:2056), also used by REQ-SEC-428 (spec:2067); REQ-SEC-629 (spec:2225); REQ-PLAT-517 (spec:2411); REQ-SEC-435 (spec:2284).
- **Evidence anchors (from the lens):** security L6: FND-S4-022; G.1:8055.
- **Recommended action (lens):** Reword REQ-SEC-412 to state the residual; move the disclosure to C0 or the mode to C1; resolve the escrow of masters.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-S4-022, FND-S4-018, FND-S7-008.
- **See also:** [FND-O2-054](#fnd-o2-054).
- **Source:** [security report](#a-security) line 60.

<a id="fnd-o2-078"></a>

#### FND-O2-078 — major — The C0 read default for the local sandbox is never stated, and the credential-store lists are never named

- **Lens findings:** security L7 (major).
- **Severity:** major.
- **Claim:** REQ-SEC-100 names only network and writes, REQ-SEC-238 says "credential stores unreadable" without defining them; srt's reads are open by default (S1 F2); S3:1261 is the C0 `fs.read` preset; S4:1086 defines `credential-stores@1` and S2:714 `credential-files@1`, and the spec mentions neither (0 hits). A token read from the user's home can reach the model-provider route.
- **Spec locator:** REQ-SEC-100 (spec:1973); REQ-SEC-102 (spec:1975); REQ-SEC-238 (spec:2155).
- **Evidence anchors (from the lens):** security L7: S1:64–72; S3:1261; S4:1086; S2:714.
- **Recommended action (lens):** Revise REQ-SEC-100 or add a C0 row with permit, forbid and ask reads; register both lists in Appendix D.2; add an LV-03 probe.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **See also:** [FND-O2-054](#fnd-o2-054).
- **Source:** [security report](#a-security) line 71.

<a id="fnd-o2-079"></a>

#### FND-O2-079 — major — The spec has no threat model (the word "threat" does not appear)

- **Lens findings:** security L8 (major).
- **Severity:** major.
- **Claim:** S5 §3 defines attacker surfaces, assets and exclusions; S3 F1 says the monitor is tamper-proof only against untrusted actors, not against in-process code or the local user; REQ-SEC-700 is a NONE (review) row.
- **Spec locator:** §2 and §8 as a whole; REQ-SEC-700 (spec:2187).
- **Evidence anchors (from the lens):** security L8: S5:100–117; S3:97–98.
- **Recommended action (lens):** Add a subsection covering adversaries, assets, boundaries, the TCB list, excluded threats and side channels.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-S3-001.
- **Source:** [security report](#a-security) line 82.

<a id="fnd-o2-080"></a>

#### FND-O2-080 — major — XC-1 does not yet pass the cryptographic review routed to the security lens (key granularity, signer key id, attestation vs proof, AES-GCM bound)

- **Lens findings:** security L10 (major).
- **Severity:** major.
- **Claim:** The primitives are sound; the gaps: (a) key granularity is unstated (one key per copy, or the target scope's shared key; under REQ-PLAT-532 a shared key rules out a crypto-erasure claim); (b) `CopyManifestXC1` (X4:413–444) has no signer key id or epoch, so rotation after a compromise conflicts with REQ-SEC-435's "rotating revokes"; (c) the equality "proof" is a custody attestation and a target reader cannot verify `sourceCommit`; (d) the AES-GCM per-message bound, or chunking, is unspecified.
- **Spec locator:** §8.2 spec:2265; ADR-10; REQ-PLAT-532 (spec:2422).
- **Evidence anchors (from the lens):** security L10: X4:413–444; REQ-SEC-435.
- **Recommended action (lens):** Specify all four; content copy stays refused.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-L6-011.
- **Related routed rows (consolidator's link, not named by the lens):** FND-O1-009.
- **Source:** [security report](#a-security) line 95.

<a id="fnd-o2-081"></a>

#### FND-O2-081 — minor — REQ-SEC-106 allows a "worker" egress proxy while REQ-SEC-400, -402 and -418 require a separate process

- **Lens findings:** security L11 (minor).
- **Severity:** minor.
- **Claim:** The egress proxy placement is inconsistent.
- **Spec locator:** REQ-SEC-106 (spec:1979).
- **Evidence anchors (from the lens):** security L11.
- **Recommended action (lens):** Drop "worker".
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [security report](#a-security) line 102.

<a id="fnd-o2-082"></a>

#### FND-O2-082 — minor — REQ-SEC-108 places sentinel masking at C1, but REQ-SEC-404 and -405 already do it at C0

- **Lens findings:** security L12 (minor).
- **Severity:** minor.
- **Claim:** The C1 slice duplicates C0 behaviour.
- **Spec locator:** REQ-SEC-108 (spec:1981).
- **Evidence anchors (from the lens):** security L12.
- **Recommended action (lens):** Revise the C1 slice.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [security report](#a-security) line 104.

<a id="fnd-o2-083"></a>

#### FND-O2-083 — minor — REQ-SEC-425 validates `iss` unconditionally, while FND-L6-014 and REQ-PLAT-516 require the conditional missing-`iss` matrix

- **Lens findings:** security L13 (minor).
- **Severity:** minor.
- **Claim:** The two rows disagree on missing-`iss` handling.
- **Spec locator:** REQ-SEC-425 (spec:2079); REQ-PLAT-516 (spec:2433).
- **Evidence anchors (from the lens):** security L13; FND-L6-014.
- **Recommended action (lens):** Align REQ-SEC-425.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-L6-014.
- **Source:** [security report](#a-security) line 106.

<a id="fnd-o2-084"></a>

#### FND-O2-084 — minor — SR-09 admits an in-place remote resume on the backend's declared capability record, while REQ-SEC-501 says the probe decides, never the record

- **Lens findings:** security L14 (minor).
- **Severity:** minor.
- **Claim:** The resume admission basis contradicts REQ-SEC-501.
- **Spec locator:** SR-09 (§7.1 spec:1950); REQ-SEC-501.
- **Evidence anchors (from the lens):** security L14.
- **Recommended action (lens):** Require a conformance-kit observation of access rotation.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [security report](#a-security) line 108.

<a id="fnd-o2-085"></a>

#### FND-O2-085 — minor — LV-08 runs on one host, so on Linux and Windows the keystore's backup exclusion and zeroization go unobserved in round 1

- **Lens findings:** security L16 (minor).
- **Severity:** minor.
- **Claim:** §8.2:2246 covers "fails" but not "never observed".
- **Spec locator:** §8.2 spec:2246; LV-08.
- **Evidence anchors (from the lens):** security L16.
- **Recommended action (lens):** State the per-platform consequence.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **See also:** [FND-O2-074](#fnd-o2-074).
- **Source:** [security report](#a-security) line 112.

<a id="fnd-o2-086"></a>

#### FND-O2-086 — minor — The §1.3 L2 row omits Docker Sandboxes, the incumbent for enforced-by-default claims (FND-S2-008)

- **Lens findings:** security L17 (minor).
- **Severity:** minor.
- **Claim:** The positioning lens co-owns this.
- **Spec locator:** §1.3 L2 row (spec:347).
- **Evidence anchors (from the lens):** security L17; FND-S2-008.
- **Recommended action (lens):** Add Docker Sandboxes to the L2 row (implied; the routed verdict is "not carried, must carry").
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-S2-008.
- **See also:** [FND-O2-115](#fnd-o2-115).
- **Source:** [security report](#a-security) line 114.

<a id="fnd-o2-087"></a>

#### FND-O2-087 — minor — REQ-SEC-526 and -631 (C1) cover port exposure, but no capability kind exists until `capability@3`, which no tier places (ADR-29)

- **Lens findings:** security L18 (minor).
- **Severity:** minor.
- **Claim:** The C1 port-exposure rows have no capability kind.
- **Spec locator:** REQ-SEC-526, -631; ADR-29.
- **Evidence anchors (from the lens):** security L18.
- **Recommended action (lens):** Either say the C1 slice is refusal only, or place `capability@3`.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-S2-013.
- **Source:** [security report](#a-security) line 116.

<a id="fnd-o2-088"></a>

#### FND-O2-088 — minor — §8.4 makes Fides's whole-context join the initial C2 rule without its condition (S5 F3; FND-S5-003)

- **Lens findings:** security L19 (minor).
- **Severity:** minor.
- **Claim:** Fides's guarantee is conditional.
- **Spec locator:** §8.4 spec:2349.
- **Evidence anchors (from the lens):** security L19: S5 F3; FND-S5-003.
- **Recommended action (lens):** Carry the condition.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-S5-003.
- **Source:** [security report](#a-security) line 118.

<a id="fnd-o2-089"></a>

#### FND-O2-089 — note — The ADR-31 summary drops X3:535's "no loopback-HTTP exception is admitted in the baseline"

- **Lens findings:** security L20 (note).
- **Severity:** note.
- **Claim:** The summary omits a baseline exclusion.
- **Spec locator:** §2.10 spec:695.
- **Evidence anchors (from the lens):** security L20: X3:535.
- **Recommended action (lens):** Restore the clause (implied).
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [security report](#a-security) line 120.

<a id="fnd-o2-090"></a>

#### FND-O2-090 — note — The Windows "unless a helper or MXC is present" branch cannot be reached at C0

- **Lens findings:** security L21 (note).
- **Severity:** note.
- **Claim:** No C0 backend for either ships (§3.7, REQ-ARCH-1203).
- **Spec locator:** §3.7; REQ-ARCH-1203.
- **Evidence anchors (from the lens):** security L21.
- **Recommended action (lens):** State that MXC presence alone is not enforcement.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [security report](#a-security) line 122.

<a id="fnd-o2-091"></a>

#### FND-O2-091 — note — At C0 extension admission is digest-only, which the C0 support statement does not say

- **Lens findings:** security L22 (note).
- **Severity:** note.
- **Claim:** C0 admission is tree digest and no install scripts; the release-age floor, registry signature, provenance and malware feed arrive at C1 (§8.3).
- **Spec locator:** §8.3; C0 support statement.
- **Evidence anchors (from the lens):** security L22.
- **Recommended action (lens):** Say so in the C0 support statement.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [security report](#a-security) line 124.

<a id="fnd-o2-092"></a>

#### FND-O2-092 — note — §7.1 presents "userns restricted by AppArmor" as found, though S1r1 only recorded the sysctl and ran no user-namespace operation

- **Lens findings:** security L24 (note).
- **Severity:** note.
- **Claim:** The statement overstates the evidence (FND-S1r1-006).
- **Spec locator:** §7.1 spec:1944.
- **Evidence anchors (from the lens):** security L24; FND-S1r1-006.
- **Recommended action (lens):** Reword to what was observed (implied).
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-S1r1-006.
- **See also:** [FND-O2-058](#fnd-o2-058).
- **Source:** [security report](#a-security) line 128.

<a id="fnd-o2-093"></a>

#### FND-O2-093 — note — In partial mode seccomp denies new AF_INET and AF_UNIX sockets, so allowlisted egress presets cannot work there

- **Lens findings:** security L25 (note).
- **Severity:** note.
- **Claim:** Ordinary tools cannot reach the broker in partial mode; admission should refuse those grants (REQ-SEC-416) and the spec should say so.
- **Spec locator:** spec:1929, 1931; REQ-SEC-416.
- **Evidence anchors (from the lens):** security L25.
- **Recommended action (lens):** Refuse those grants at admission and state the limit.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **See also:** [FND-O2-073](#fnd-o2-073).
- **Source:** [security report](#a-security) line 130.

### 2.9 T9 — Kernel, runtime and ontology

<a id="fnd-o2-094"></a>

#### FND-O2-094 — major — The engine method inventory is not converged: public seams G1-3 requires (resume, unpark, diff, fork; viewer methods) are missing

- **Lens findings:** dx-library L6 (major).
- **Severity:** major.
- **Claim:** REQ-DX-302 (C0, LV-02) requires resume, unpark, diff and fork as schema-defined operations, but REQ-DX-202's surface contains none and the spec names none; U2:183–190 proposes `runs.resume`, `runs.unpark`, `runs.diff` as C0 in-process methods; R4 names `runs/resume`; X1 §5.1 defines the OperationsPort; T2 needs inspect, timeline, compare, lineage, recoveryOptions and editContext, and REQ-OBS-209 then disables those controls, leaving the viewer gutted; X1:618 says each method needs a MethodSpec; REQ-DX-204 (operationId) is C1 while C0 REQ-DX-313 reconciles operation ids.
- **Spec locator:** REQ-DX-302 (spec:3880); REQ-DX-202 (spec:2801); REQ-OBS-209; REQ-DX-204 (spec:3936); REQ-DX-313 (spec:3890).
- **Evidence anchors (from the lens):** dx-library L6: U2:183–190; X1:325; X1:618.
- **Recommended action (lens):** Add a converged method table (name, tier, action, in-process or wire) and name the C0 resume path; align the tier of REQ-DX-204.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-T2-002, FND-U2-001.
- **See also:** [FND-O2-095](#fnd-o2-095).
- **Source:** [dx-library report](#a-dx-library) line 79.

<a id="fnd-o2-095"></a>

#### FND-O2-095 — major — No public Engine method supplies the turn-only interruption the C1 ACP agent needs

- **Lens findings:** architecture-2 L5 (major).
- **Severity:** major.
- **Claim:** X1:152 defines turn interruption and X1:632 makes it a prerequisite; no §12.2 or §9.6 requirement exposes a turn-interrupt method (grep) and U4 defines none; REQ-HST-200 forbids a private fallback, so the C1 ACP agent role cannot implement baseline `session/cancel` without cancelling the whole run.
- **Spec locator:** §12.4 spec:4100 (REQ-HST-211); REQ-HST-212; REQ-HST-200.
- **Evidence anchors (from the lens):** architecture-2 L5: X1:152, :632.
- **Recommended action (lens):** Add a public turn-interrupt Engine requirement at C1 with its owner named from the X1 ownership map, or declare the C1 ACP agent profile's limit.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-H2-002.
- **See also:** [FND-O2-094](#fnd-o2-094).
- **Source:** [architecture-2 report](#a-architecture-2) line 49.

<a id="fnd-o2-096"></a>

#### FND-O2-096 — minor — REQ-KRN-130 gives the wrong producer for several event families

- **Lens findings:** architecture-1 L8 (minor).
- **Severity:** minor.
- **Claim:** REQ-KRN-130 says `producer kernel` for R1 families 1, 4, 7 and 9, whose registry owners are ledger, model, budget/accounting and context, and §2.2 binds sole writers.
- **Spec locator:** REQ-KRN-130 (spec:2833).
- **Evidence anchors (from the lens):** architecture-1 L8: event-registry.csv:19, 39, 299, 321.
- **Recommended action (lens):** Revise the row to the registry's owners.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [architecture-1 report](#a-architecture-1) line 88.

<a id="fnd-o2-097"></a>

#### FND-O2-097 — minor — REQ-ARCH-121's `<part>.<noun>.<verb>` namespacing conflicts with the adopted X1 event registry

- **Lens findings:** architecture-1 L9 (minor).
- **Severity:** minor.
- **Claim:** The registry has about 100 events under non-part prefixes (coord, memory, data, secrets, optimizer, instruction and others), and X1:747 calls three segments a convention.
- **Spec locator:** REQ-ARCH-121 (spec:1068).
- **Evidence anchors (from the lens):** architecture-1 L9: X1:747; event registry.
- **Recommended action (lens):** Qualify REQ-ARCH-121 to match the registry.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [architecture-1 report](#a-architecture-1) line 92.

<a id="fnd-o2-098"></a>

#### FND-O2-098 — minor — The glossary carries stale A3 text and has lost its vendor mapping column

- **Lens findings:** architecture-1 L11 (minor).
- **Severity:** minor.
- **Claim:** The effect row keeps the states `decided` and `unknown` (legacy per vocabulary-migrations.csv) and "open question 5", which REQ-RUN-318 resolved; the plane row cites "§3.1", which in the spec is the tier section; D.1 drops A3's "Maps to" column (A3:547), yet spec:7455 refers to "vendor mapping columns".
- **Spec locator:** Appendix D.1 effect and plane rows; spec:7455.
- **Evidence anchors (from the lens):** architecture-1 L11: vocabulary-migrations.csv; REQ-RUN-318; A3:547.
- **Recommended action (lens):** Refresh these rows; either restore the column or close OBS-A3-002 as moot.
- **Owner for disposition:** O3; coordinator (OBS-A3-002 status if closed as moot).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** OBS-A3-002.
- **Related routed rows (consolidator's link, not named by the lens):** FND-X5-015.
- **See also:** [FND-O2-049](#fnd-o2-049).
- **Source:** [architecture-1 report](#a-architecture-1) line 104.

<a id="fnd-o2-099"></a>

#### FND-O2-099 — minor — The §2.7 flow diagram disagrees with the effect commit rules

- **Lens findings:** architecture-1 L12 (minor).
- **Severity:** minor.
- **Claim:** The diagram commits `effects.effect.intended` alone, while REQ-RUN-300 commits the intent together with its decision and REQ-RUN-301 makes the at-most-once marker its own commit; the v4 C group is current decision plus use receipt plus marker.
- **Spec locator:** §2.7 flow diagram.
- **Evidence anchors (from the lens):** architecture-1 L12: REQ-RUN-300, -301.
- **Recommended action (lens):** Redraw it as CG-1 (intent + decision), then C.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [architecture-1 report](#a-architecture-1) line 111.

<a id="fnd-o2-100"></a>

#### FND-O2-100 — note — The C0 ledger store rests on a release-candidate Node API, and the spec never says so

- **Lens findings:** architecture-1 L14 (note).
- **Severity:** note.
- **Claim:** `node:sqlite` is "Stability 1.2 – Release candidate" (L1:68; FND-R2-020); ADR-02 carries the refresh trigger only through "L1 conditions (a)–(g)" (L1:349 (b)); OBS-L1-003 is owned by X3, which is closed.
- **Spec locator:** §13.1 or §15.2; ADR-02.
- **Evidence anchors (from the lens):** architecture-1 L14: L1:68; L1:349; FND-R2-020; OBS-L1-003 register row.
- **Recommended action (lens):** State the risk in §13.1 or §15.2 and give OBS-L1-003 an O6 owner.
- **Owner for disposition:** O3; coordinator (OBS-L1-003 owner).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-R2-020.
- **Source:** [architecture-1 report](#a-architecture-1) line 119.

<a id="fnd-o2-101"></a>

#### FND-O2-101 — note — REQ-RUN-356's unique index will need a C1 change

- **Lens findings:** architecture-1 L15 (note).
- **Severity:** note.
- **Claim:** REQ-RUN-356 keys `dispatched` on (run, effect, attempt), which holds at C0 (round 0 always) but v4 requires (effect, attempt, round) at C1.
- **Spec locator:** REQ-RUN-356 (spec:1513).
- **Evidence anchors (from the lens):** architecture-1 L15: approval-contract.md:315–317.
- **Recommended action (lens):** Record a C1 slice or migration.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [architecture-1 report](#a-architecture-1) line 123.

<a id="fnd-o2-102"></a>

#### FND-O2-102 — note — O1's proposed D.3 spellings are acceptable, but `ledger.maintenance.fence_*` reuses "fence"

- **Lens findings:** architecture-1 L16 (note).
- **Severity:** note.
- **Claim:** None of the five collides with the registry and underscore verbs follow existing rows (for example `data.erase.key_destroyed`), but "fence" elsewhere means the writer fence.
- **Spec locator:** Appendix D.3.
- **Evidence anchors (from the lens):** architecture-1 L16.
- **Recommended action (lens):** Document the distinction or choose another noun.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [architecture-1 report](#a-architecture-1) line 127.

### 2.10 T10 — Orchestration, hosting and observability

<a id="fnd-o2-103"></a>

#### FND-O2-103 — minor — The ACP system-prompt gate rests on a "negotiated schema" that ACP does not negotiate

- **Lens findings:** architecture-2 L9 (minor).
- **Severity:** minor.
- **Claim:** XR-23 makes schema, wire revision and capability independent contracts; REQ-POS-712 selects behaviour from advertised capabilities and REQ-HST-201 records them separately; REQ-HST-160 pins the client at schema-v1.26.0, below 1.30.0; the only evidence is changelog depth (ACP captures/cl "stabilize client system prompt (#2765)").
- **Spec locator:** §9.7 SR-18 and spec:2998 (REQ-ARCH-1401).
- **Evidence anchors (from the lens):** architecture-2 L9: XR-23; REQ-POS-712; REQ-HST-201; REQ-HST-160; ACP changelog capture.
- **Recommended action (lens):** Restate the gate as an advertised capability with a typed fallback, and re-pin the client schema after reading the 1.30.0 schema.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Related routed rows (consolidator's link, not named by the lens):** FND-O1-002.
- **Source:** [architecture-2 report](#a-architecture-2) line 78.

<a id="fnd-o2-104"></a>

#### FND-O2-104 — minor — The OTel workflow mapping row is tiered C2, but workflows are C1

- **Lens findings:** architecture-2 L10 (minor).
- **Severity:** minor.
- **Claim:** Q22-8 A places workflows at C1, REQ-POS-1211 (C1) requires workflow span mapping, and §10.2 says workflow export follows the re-pinned mapping.
- **Spec locator:** §11.1 "Workflows (row 30, C2)"; T1:527.
- **Evidence anchors (from the lens):** architecture-2 L10: Q22-8 A; REQ-POS-1211; §10.2.
- **Recommended action (lens):** Move row 30 to C1, or declare C1 workflow spans as exported with declared loss.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [architecture-2 report](#a-architecture-2) line 86.

<a id="fnd-o2-105"></a>

#### FND-O2-105 — minor — REQ-OBS-140 still keys the OTel mapping by schema URL alone

- **Lens findings:** architecture-2 L11 (minor).
- **Severity:** minor.
- **Claim:** SR-17 shows the conventions changed under an unchanged schema URL; REQ-ARCH-1101 and -1402 add the commit, but REQ-OBS-140 was not revised.
- **Spec locator:** spec:3451 (REQ-OBS-140).
- **Evidence anchors (from the lens):** architecture-2 L11: SR-17; REQ-ARCH-1101, -1402.
- **Recommended action (lens):** Key the mapping on schema URL plus commit.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Related routed rows (consolidator's link, not named by the lens):** FND-O1-003.
- **Source:** [architecture-2 report](#a-architecture-2) line 91.

<a id="fnd-o2-106"></a>

#### FND-O2-106 — minor — FND-T1-019's OTel JS major choice is not carried

- **Lens findings:** architecture-2 L12 (minor).
- **Severity:** minor.
- **Claim:** X5:171 and :328 record that the 2.x `sdk-trace-base` and `sdk-trace-node` packages are deprecated in favour of `sdk-trace` 3.0.0, and X3:1866 leaves the major ADR open; the spec mentions neither.
- **Spec locator:** §11.1; REQ-OBS-146.
- **Evidence anchors (from the lens):** architecture-2 L12: X5:171, :328; X3:1866.
- **Recommended action (lens):** Record the `trace-otel` major (2.x or 3.x) as an open decision or a refresh item under ADR-04 or ADR-17.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-T1-019.
- **Source:** [architecture-2 report](#a-architecture-2) line 96.

<a id="fnd-o2-107"></a>

#### FND-O2-107 — minor — Deployment topologies (§13.4) has four gaps

- **Lens findings:** architecture-2 L14 (minor).
- **Severity:** minor.
- **Claim:** The prose says "Offline profile (C1)" but REQ-PLAT-317 and -318 are C0 spine rows; L5 Parts A–E have no normative anchors; revised REQ-PLAT-328 delegates C0 to REQ-ARCH-928, which defines entry into the restore hold but no exit condition and no never-reissue rule (those are REQ-ARCH-817, at C1); FND-L5-006's late PUT after DELETE is not covered by REQ-PLAT-304.
- **Spec locator:** §13.4.
- **Evidence anchors (from the lens):** architecture-2 L14: REQ-PLAT-317, -318, -328, -304; REQ-ARCH-928, -817; FND-L5-006.
- **Recommended action (lens):** Fix the tier label, add the anchors, state how a C0 store leaves the hold, and add the late-PUT cleanup rule at C1.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-L5-004, FND-L5-006, FND-L5-007.
- **See also:** [FND-O2-021](#fnd-o2-021).
- **Source:** [architecture-2 report](#a-architecture-2) line 108.

<a id="fnd-o2-108"></a>

#### FND-O2-108 — minor — The S-h resource envelope is missing, although Appendix G.1 says it is carried

- **Lens findings:** architecture-2 L15 (minor).
- **Severity:** minor.
- **Claim:** grep finds none of X3:614's values in the spec (pages of at most 1,000 events or 8 MiB, at most 64 holders per erasure page, about 0.4 KB per event, the reconciliation reserve); §0.1 item 3 does not adopt X3 §8; REQ-ARCH-931 requires a declared resource envelope.
- **Spec locator:** spec:8228 (G.1, FND-X2-014); §14.1 spec:4590; §14.2.
- **Evidence anchors (from the lens):** architecture-2 L15: X3:614; REQ-ARCH-931.
- **Recommended action (lens):** Carry the envelope in §14, or adopt X3 §8 by reference.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-X2-014, FND-X3-005.
- **Source:** [architecture-2 report](#a-architecture-2) line 116.

<a id="fnd-o2-109"></a>

#### FND-O2-109 — minor — `SubmissionRefusal` is never enumerated (a C0 approval answer-path gap)

- **Lens findings:** architecture-2 L16 (minor).
- **Severity:** minor.
- **Claim:** approval-contract.md:85 references the union but no adopted file defines it (searched all docs); the contract prose names malformed, stale and ineligible refusals, and SR-08 adds only one value.
- **Spec locator:** §8.1 SR-08 (spec:2102); REQ-ARCH-1403.
- **Evidence anchors (from the lens):** architecture-2 L16: approval-contract.md:85.
- **Recommended action (lens):** Enumerate the full union at round-1 schema generation from the contract's named causes.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Related routed rows (consolidator's link, not named by the lens):** FND-O1-006, FND-U4-016.
- **Source:** [architecture-2 report](#a-architecture-2) line 124.

<a id="fnd-o2-110"></a>

#### FND-O2-110 — minor — Parent terminality is allowed on cancel-grace expiry alone

- **Lens findings:** architecture-2 L17 (minor).
- **Severity:** minor.
- **Claim:** §2.5 invariant 1 and ADR-08 say only observed StopEvidence proves a stop; REQ-ARCH-813 moves holds to the recovery owner; REQ-ORC-132's "no background child outlives its parent" cannot hold for shared-process children, which have no enforced stop.
- **Spec locator:** REQ-ORC-106 (spec:3131), -132, -140.
- **Evidence anchors (from the lens):** architecture-2 L17: §2.5 invariant 1; ADR-08; REQ-ARCH-813.
- **Recommended action (lens):** Tie parent terminality to the hold transfer, and qualify REQ-ORC-132.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **See also:** [FND-O2-009](#fnd-o2-009).
- **Source:** [architecture-2 report](#a-architecture-2) line 129.

<a id="fnd-o2-111"></a>

#### FND-O2-111 — minor — C1 fleet polling needs recurring triggers, which are C2

- **Lens findings:** architecture-2 L18 (minor).
- **Severity:** minor.
- **Claim:** ADR-24 (X3:521) and the X3:87 ladder give C1 only a narrow resident deadline service, whose package boundary is still open, and put recurring triggers at C2.
- **Spec locator:** REQ-ORC-304 and REQ-ORC-336 (C1, live-executed); package edge fleet → scheduler.
- **Evidence anchors (from the lens):** architecture-2 L18: X3:521; X3:87.
- **Recommended action (lens):** State how C1 polling is driven.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-W3-004.
- **Source:** [architecture-2 report](#a-architecture-2) line 134.

<a id="fnd-o2-112"></a>

#### FND-O2-112 — note — The approval-contract adoption list in §0.1 item 1 is imprecise

- **Lens findings:** architecture-2 L21 (note).
- **Severity:** note.
- **Claim:** It cites X1r4's `precedence.json` though X1r5's is the latest (identical effective artifacts); it omits the effective `migration-overlay.md` (MR26r4) and `canonical-provenance.json`; it adopts "X1r5 … and its artifacts" wholesale, including post-* copies X1r5's README calls coordinator-only.
- **Spec locator:** §0.1 item 1.
- **Evidence anchors (from the lens):** architecture-2 L21: X1r4 and X1r5 precedence.json; MR26r4; X1r5 README.
- **Recommended action (lens):** Correct the adoption list (implied).
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-X1r5-003.
- **Source:** [architecture-2 report](#a-architecture-2) line 148.

### 2.11 T11 — Positioning and landscape

<a id="fnd-o2-113"></a>

#### FND-O2-113 — major — Seven positioning obligations are routed to an owner that cannot discharge them (no network at O2), and REQ-POS-1402 is adopted although it was not met before synthesis

- **Lens findings:** positioning L1 (major).
- **Severity:** major.
- **Claim:** OBS-P12-002, -P12-003, -P1-002, -P1r1-001, -P5-003, -P8-003 and -P10-005 need code reads at new pins or screen-depth reads at pinned SHAs; all seven are routed to the O2 positioning lens, whose prompt forbids network access. REQ-POS-1402 says "Before synthesis, X5 and O1 re-check the verified overlap matrix … and the 'screen later' rows"; that was not done and the wording can no longer be met. Blocked claims: REQ-POS-117, -120, -900..903, -1400, -1402, the P10 §6 stances and the F48 host verdict.
- **Spec locator:** spec:349, 391, 4625, 8379, 8306–8312; G.2 note at spec:8286.
- **Evidence anchors (from the lens):** positioning L1: lens-review-prompt.md:27–30; G.2 rows (open, not read); P12:249, :474.
- **Recommended action (lens):** Reword REQ-POS-1402 as a gate before O5 and list what is still unmet; the coordinator dispatches a bounded network-read unit before O5; state the blocked claims.
- **Owner for disposition:** O3; coordinator (bounded network-read unit before O5); operator at O5 if not done (must be dispositioned by O3).
- **Operator decision implied:** yes, proposed §Q row [O2-Q1](#o2-q1).
- **Routed rows this finding concerns:** OBS-P12-002, OBS-P12-003, OBS-P1-002, OBS-P1r1-001, OBS-P5-003, OBS-P8-003, OBS-P10-005, FND-P12-012.
- **Related routed rows (consolidator's link, not named by the lens):** FND-X5-011.
- **See also:** [FND-O2-114](#fnd-o2-114), [FND-O2-119](#fnd-o2-119).
- **Coordinator note (O2 worker's own view, not a lens finding):** Register evidence: the owner fields of OBS-P12-002, OBS-P5-003 and OBS-K7-001 already carry a coordinator note (peer issue 18) that the read adds research load to O2 and that the coordinator may instead dispatch a bounded read-only check. OBS-K7-001 (routed to dx-library, out of lens: positioning) has the same network need.
- **Source:** [positioning report](#a-positioning) line 6.

<a id="fnd-o2-114"></a>

#### FND-O2-114 — minor — The landscape check misses movement that O1's own committed captures show; no leg is closed at release-note depth

- **Lens findings:** positioning L4 (minor).
- **Severity:** minor.
- **Claim:** Mastra 1.80.0: `MastraFactory` picks a sandbox by default when Platform credentials are set (a partial version of the default flip P12 F11(b) warned about); 1.82.0 (NR-018): storage run fencing with claims and generations; 1.80.0: fixed `run.restart()` re-running finished work, while G.2 records only COR-1354. AI SDK: harness-acp 1.0.111 and harness-claude-code 1.0.176 require host approval under restrictive permission modes; harness 1.0.175 "host tool approval pauses" (the HarnessV1 approval-routing question OBS-P12-003 names); X5 F8 screened only `ai@7.0.x`. Omnigent v0.21.0: sessions recover after a host restart (the P12 F10(a) watch item). Citation slip: §1.3 cites "standards-delta §2" for Mastra's trace filters, which are in CSV rows OD-001 and OD-110.
- **Spec locator:** spec:346–349; standards-delta.md:68.
- **Evidence anchors (from the lens):** positioning L4: committed captures (Mastra L898–L900, L380; NR-018 L5, L11, L37, L100; AI SDK harness captures; Omnigent v0.21.0).
- **Recommended action (lens):** Record the nearest movement per incumbent, with capture lines, as code-read targets.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** OBS-P12-003, OBS-P1-002, OBS-P1r1-001.
- **Related routed rows (consolidator's link, not named by the lens):** FND-X5-008, FND-X5-001.
- **See also:** [FND-O2-113](#fnd-o2-113).
- **Source:** [positioning report](#a-positioning) line 47.

<a id="fnd-o2-115"></a>

#### FND-O2-115 — minor — The per-leg falsification checks are inconsistent with P12 §3.1 and REQ-ARCH-1107

- **Lens findings:** positioning L5 (minor).
- **Severity:** minor.
- **Claim:** L3 has no check and no dated check; the L2 check is TS-qualified, making TS the discriminator although P12 F10 and F13 say TS-first is a scope choice; the L4 check folds in L1, so Omnigent, which largely ships L4, cannot refute it; no single closest incumbent is named per leg (P12 F11 step 3).
- **Spec locator:** spec:346–349.
- **Evidence anchors (from the lens):** positioning L5: P12 §3.1, F10, F11, F13; REQ-ARCH-1107.
- **Recommended action (lens):** State leg-level checks per P12 §3.1 and keep the conjunction as the only novelty test.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-P12-010.
- **See also:** [FND-O2-086](#fnd-o2-086).
- **Source:** [positioning report](#a-positioning) line 61.

<a id="fnd-o2-116"></a>

#### FND-O2-116 — minor — §1.5 does not satisfy REQ-POS-1403, which sits in the same section

- **Lens findings:** positioning L6 (minor).
- **Severity:** minor.
- **Claim:** No re-check triggers are given; the "hosted public asset registry" non-goal is missing (P12:498); the SaaS funding risk (P12:486, F17) is absent from §15.2.
- **Spec locator:** spec:365–392.
- **Evidence anchors (from the lens):** positioning L6: P12:498, :486.
- **Recommended action (lens):** Add the triggers, the missing non-goal and the risk row.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-P12-017.
- **Source:** [positioning report](#a-positioning) line 69.

<a id="fnd-o2-117"></a>

#### FND-O2-117 — minor — The positioning section never states Heniochos's own status per leg by tier

- **Lens findings:** positioning L8 (minor).
- **Severity:** minor.
- **Claim:** L2 at C0 is claimed for macOS 14.4 only (REQ-ARCH-1203); Linux is unverified until LV-12 and Windows refuses; hosted runs come only at C1; REQ-HST-300, -328 and -333 are C2, yet §2.3 lists `hosting` standalone at C1 and the four-leg demo is round 2.
- **Spec locator:** spec:317–349, 476, 3085, 3091, 3093.
- **Evidence anchors (from the lens):** positioning L8: REQ-ARCH-1203 (spec:1968).
- **Recommended action (lens):** Add a per-tier status column and align the `hosting` standalone tier.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **See also:** [FND-O2-032](#fnd-o2-032).
- **Source:** [positioning report](#a-positioning) line 83.

<a id="fnd-o2-118"></a>

#### FND-O2-118 — note — Missing qualifiers and citations in §1.3 and §1.4

- **Lens findings:** positioning L11 (note).
- **Severity:** note.
- **Claim:** §1.3 drops Zed's "unreleased at its probe pin" qualifier (Q-45 b); Multica, an unscreened hosting competitor (FND-P12-016), is not named; §1.3 cites P12 §3.5 but not the P12 §5 verified matrix, or Q-45 (c)/(d), which supersede landscape §4; §1.4 has no row for hosting as its own own-plus-adapt layer (P12 F14).
- **Spec locator:** §1.3; §1.4.
- **Evidence anchors (from the lens):** positioning L11: Q-45; FND-P12-016; P12 §5; P12 F14.
- **Recommended action (lens):** Restore or add these.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-P12-016, FND-P12-012, FND-P12-014.
- **Source:** [positioning report](#a-positioning) line 103.

<a id="fnd-o2-119"></a>

#### FND-O2-119 — minor — Most landscape-delta changelog capture locators point at gitignored WIP, so positioning claims and OBS-002 cannot be checked from tracked files

- **Lens findings:** confidentiality L8 (minor); positioning L10 (note) (merged: same defect at the same locator).
- **Severity:** minor; lenses disagree: confidentiality L8 minor, positioning L10 note; the highest (minor) is kept.
- **Claim:** The `changelog_capture` column of `standards-delta.csv` points at gitignored WIP paths for 178 rows; confidentiality counts only 27 of the 178 `cl-index` digests matching a tracked capture, and positioning counts 145 of 178 captures (including VoltAgent, Pydantic, Deep Agents, MAF, Flowise, AutoGen and Botpress) in the gitignored O1 work directory. The front matter discloses that only load-bearing captures are committed. So OBS-P5-003, OBS-P10-005 and the VoltAgent half of OBS-P1-002 cannot be checked from tracked files; positioning adds that OBS-P5-003 names "@langchain/quickjs@0.6.6", a different package's tag in the monorepo.
- **Spec locator:** docs/2_canonical_spec_artifacts/standards-delta.csv (every row); spec:17.
- **Evidence anchors (from the lens):** confidentiality L8 (outside its lens: positioning/O4): meta-plan O4 item 8; in-memory check. positioning L10.
- **Recommended action (lens):** Commit those captures or point locators at tracked paths, or label the rest "digest only, not committed" / mark the claims unverifiable; name the deepagents package versions.
- **Owner for disposition:** O3; coordinator (commit decision).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** OBS-002, OBS-P5-003, OBS-P10-005, OBS-P1-002.
- **See also:** [FND-O2-063](#fnd-o2-063), [FND-O2-113](#fnd-o2-113).
- **Coordinator note (O2 worker's own view, not a lens finding):** The two counts differ (27 tracked digests vs 33 implied by 145 of 178 gitignored); both lenses computed in memory, so O3 should recount before relabelling.
- **Source:** [confidentiality report](#a-confidentiality) line 96; [positioning report](#a-positioning) line 97.

### 2.12 T12 — Confidentiality

<a id="fnd-o2-120"></a>

#### FND-O2-120 — major — The binding confidentiality statement in §13.5 cites the wrong requirement (REQ-SCOPE-104) and contradicts the sweep's never-hosted-CI rule

- **Lens findings:** confidentiality L1 (major); mvp-realism L15 (minor) (merged: same defect at the same locator).
- **Severity:** major; lenses disagree: confidentiality L1 major, mvp-realism L15 minor; the highest (major) is kept.
- **Claim:** §13.5 says "The term sweep is a CI check (OL-073; REQ-SCOPE-104)", but the sweep is REQ-SCOPE-103, which says it is never a hosted-CI job, and REQ-SCOPE-104 is the no-copying rule; Appendix F's OL-073 row repeats the wrong id; OL-015, OL-071, OL-072 and OL-073 anchor at #s13-5 while the requirements sit at #s13-7. LV-11 is local CI on the Mac (live-legs.csv:12), but neither §13.5 nor §3.4 (spec:853) says so.
- **Spec locator:** spec:4468; spec:7592; spec:7547; spec:7590–7592.
- **Evidence anchors (from the lens):** confidentiality L1: spec:4524 (REQ-SCOPE-103), 4525 (REQ-SCOPE-104); docs/design/X4_artifacts/live-legs.csv:12; docs/planning/tools/confidentiality-sweep.sh:10. mvp-realism L15: spec:4523.
- **Recommended action (lens):** Cite REQ-SCOPE-102, -103 and -112; say "local pre-commit and pre-push, plus LV-11 on the operator's local runner; never hosted CI"; state LV-11's host in §3.4; re-anchor the four OL rows to the §13.7 requirement anchors.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Source:** [confidentiality report](#a-confidentiality) line 6; [mvp-realism report](#a-mvp-realism) line 156.

<a id="fnd-o2-121"></a>

#### FND-O2-121 — major — The sweep cannot see every surface REQ-SCOPE-102 claims

- **Lens findings:** confidentiality L2 (major).
- **Severity:** major.
- **Claim:** REQ-SCOPE-102 (C0, spine, closed by LV-11) covers package metadata and PR bodies, but the only mechanical check (REQ-SCOPE-103) misses PR titles and bodies, review comments and release notes written on the hosting side; merge commit messages the host writes after the local sweep; the content of packed or published tarballs (gitignored build outputs are never swept); files inside tracked archives. LV-11 sweeps the round-1 workspace at its tested commit, so it cannot evidence these legs. (The lens streamed the two tracked zips under docs/research/S1r1_artifacts/runs/ in memory: clean.)
- **Spec locator:** spec:4523, 4524; LV-09 and LV-13 at spec:851, 854.
- **Evidence anchors (from the lens):** confidentiality L2: confidentiality-sweep.sh:28–57.
- **Recommended action (lens):** Extend REQ-SCOPE-103 and add LV-11 cells: sweep PR and release text locally through stdin before posting; sweep the `npm pack` output before publish; expand archives in memory or ban tracked archives; merge locally, or sweep host-made merge commits before the next push.
- **Owner for disposition:** O3 (must be dispositioned by O3).
- **Operator decision implied:** none.
- **Source:** [confidentiality report](#a-confidentiality) line 23.

<a id="fnd-o2-122"></a>

#### FND-O2-122 — minor — The spec repeats the fingerprint FND-A1-010 flagged (REQ-SCOPE-308; a §5.2 phrase)

- **Lens findings:** confidentiality L3 (minor).
- **Severity:** minor.
- **Claim:** REQ-SCOPE-308 repeats the capitalised verdict-token pair FND-A1-010 identified as withheld-corpus vocabulary, and the pair is outside the spec's own verdict set (REQ-EVAL-227); §5.2 repeats a delivery-semantics phrase from landscape §3.3 that matches withheld text word for word (a 6-word overlap), and Appendix F's OL-112 row carries the same phrase. (Not reproduced here.)
- **Spec locator:** spec:4539, 1440, 7631; REQ-EVAL-227 (spec:3604).
- **Evidence anchors (from the lens):** confidentiality L3: docs/0_landscape_and_scope.md:172, :176, :177; frozen carriers A4_prior_program_lessons.md:425, :575 and I1_promotion_pipeline.md:161; A1's gitignored fingerprint notes (context only).
- **Recommended action (lens):** O3: restate REQ-SCOPE-308 in the E2/I1 vocabulary and mark it revised; paraphrase spec:1440 (and the OL-112 row). Coordinator: a landscape §3.3 addendum (FND-A1-010's own landing); optional addenda for A4 and I1.
- **Owner for disposition:** O3; coordinator (landscape §3.3 addendum; optional A4/I1 addenda).
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-A1-010.
- **Source:** [confidentiality report](#a-confidentiality) line 40.

<a id="fnd-o2-123"></a>

#### FND-O2-123 — minor — A committed unkeyed digest and byte length of the term list can confirm guesses about it

- **Lens findings:** confidentiality L4 (minor).
- **Severity:** minor.
- **Claim:** docs/research/A1_artifacts/local-input-hashes.txt:41 commits an unkeyed SHA-256 and the byte length of the term list as it then stood; the lens confirmed in memory that the digest equals that of a short prefix of the current list, so anyone with candidate terms can confirm a guess offline. The tool emits this by design (hash-local-inputs.sh:19, :57) and says its output may be pasted into committed notes and O4 reports (:12); no spec rule covers digests of local-only files.
- **Spec locator:** docs/research/A1_artifacts/local-input-hashes.txt:41; REQ-SCOPE-103/104 family.
- **Evidence anchors (from the lens):** confidentiality L4: hash-local-inputs.sh:12, :19, :57.
- **Recommended action (lens):** O3: add a rule to the REQ-SCOPE-103/104 family (never commit an unkeyed digest or byte length of a term list; record presence and term count only). Coordinator: fix the tool before O4 uses it. Operator: decide whether to amend or purge line 41 before the repository is published.
- **Owner for disposition:** O3; coordinator (tool fix before O4); operator (line 41).
- **Operator decision implied:** yes, proposed §Q row [O2-Q5](#o2-q5).
- **Source:** [confidentiality report](#a-confidentiality) line 52.

<a id="fnd-o2-124"></a>

#### FND-O2-124 — minor — REQ-SCOPE-104 has no workable check, and OL-072 is only partly carried

- **Lens findings:** confidentiality L5 (minor).
- **Severity:** minor.
- **Claim:** REQ-SCOPE-104 closes by "review" at "O4 or the release gate", but O4 comes before any round-1 code exists, no reviewer or method is named, and a model-based reviewer would need withheld content the row itself forbids sending to third-party APIs in builds. OL-072 names naming, data and affiliation, and no requirement carries them. The term list has 50 patterns while the withheld corpus holds well over a thousand distinctive identifiers (counted in memory).
- **Spec locator:** spec:4525; §3.6 spec:883; OL-072 at spec:7591; REQ-SCOPE-112 at spec:4564.
- **Evidence anchors (from the lens):** confidentiality L5.
- **Recommended action (lens):** Add naming, data and affiliation to REQ-SCOPE-104 (revised); add a local, location-only cross-check to LV-11 each round (identifiers, constants and long word sequences from the withheld corpus against tracked files); keep operator review at the release gate as the backstop; have REQ-SCOPE-112 state that build contexts never open `local-only-docs/`.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [confidentiality report](#a-confidentiality) line 63.

<a id="fnd-o2-125"></a>

#### FND-O2-125 — minor — Build worktrees have no term list, so the sweep exits 2 in a worktree and invites a placeholder list

- **Lens findings:** confidentiality L6 (minor).
- **Severity:** minor.
- **Claim:** `local-only-docs/` is gitignored, so a fresh build worktree lacks it; the sweep's default list path is relative (confidentiality-sweep.sh:16), so in a worktree it exits 2 on every commit; neither REQ-SCOPE-103 nor REQ-SCOPE-112 says where the list is (compare REQ-SEC-519, which keeps ignored files out of worktrees).
- **Spec locator:** spec:4524, 4564; REQ-SEC-519 (spec:2010).
- **Evidence anchors (from the lens):** confidentiality L6: confidentiality-sweep.sh:16.
- **Recommended action (lens):** The hand-off sets `CONF_TERMS` to the primary checkout's absolute path; build contexts never create or edit a term list; the sweep fails when the loaded term count is below a declared floor.
- **Owner for disposition:** O3; O6 (hand-off).
- **Operator decision implied:** none.
- **Source:** [confidentiality report](#a-confidentiality) line 77.

<a id="fnd-o2-126"></a>

#### FND-O2-126 — minor — The invariant's wording ("never reference") conflicts with REQ-SCOPE-112 and REQ-SCOPE-102's verbs

- **Lens findings:** confidentiality L7 (minor).
- **Severity:** minor.
- **Claim:** §13.5 and OL-073 say tickets "never reference" the project, while REQ-SCOPE-112 requires every ticket's hand-off to state the invariant (which refers to the project generically) and REQ-SCOPE-102 uses "names, paths, quotes or cites".
- **Spec locator:** spec:4468, 7592, 4564, 4523.
- **Evidence anchors (from the lens):** confidentiality L7.
- **Recommended action (lens):** O3: use REQ-SCOPE-102's verbs in §13.5. Operator: decide whether published product surfaces should use a neutral phrase, so the generic phrase does not signal an affiliation.
- **Owner for disposition:** O3; operator (neutral phrase).
- **Operator decision implied:** yes, proposed §Q row [O2-Q6](#o2-q6).
- **Source:** [confidentiality report](#a-confidentiality) line 86.

<a id="fnd-o2-127"></a>

#### FND-O2-127 — note — The lease renewal fraction in REQ-RUN-334 and REQ-RUN-330 matches one in the withheld corpus, with independent support

- **Lens findings:** confidentiality L9 (note).
- **Severity:** note.
- **Claim:** It is supported by R3 F7's measured spike and common lease practice; the other values differ. The lens recommends no action.
- **Spec locator:** spec:1504, 1500.
- **Evidence anchors (from the lens):** confidentiality L9: docs/design/R3_effect_transaction_model.md:165–182.
- **Recommended action (lens):** No action (lens).
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [confidentiality report](#a-confidentiality) line 104.

<a id="fnd-o2-128"></a>

#### FND-O2-128 — note — A spike field name matches a withheld identifier for the same concept

- **Lens findings:** confidentiality L10 (note).
- **Severity:** note.
- **Claim:** spikes/K2-state-preservation/lib/ledger.mjs:107 uses the field name; spikes are excluded from the product (REQ-SCOPE-106).
- **Spec locator:** spikes/K2-state-preservation/lib/ledger.mjs:107; REQ-SCOPE-106.
- **Evidence anchors (from the lens):** confidentiality L10.
- **Recommended action (lens):** Product code names the field from the spec glossary.
- **Owner for disposition:** O3; O6 (hand-off note).
- **Operator decision implied:** none.
- **Source:** [confidentiality report](#a-confidentiality) line 109.

<a id="fnd-o2-129"></a>

#### FND-O2-129 — note — The sweep tool copies the term list into a temporary file despite its read-only header

- **Lens findings:** confidentiality L11 (note).
- **Severity:** note.
- **Claim:** confidentiality-sweep.sh:17–18 copies the list into a `mktemp` file, and a SIGKILL leaves the copy behind; process substitution avoids this.
- **Spec locator:** docs/planning/tools/confidentiality-sweep.sh:17–18; REQ-SCOPE-103.
- **Evidence anchors (from the lens):** confidentiality L11.
- **Recommended action (lens):** REQ-SCOPE-103 could say "reads without copying"; the tool is the coordinator's to fix.
- **Owner for disposition:** O3; coordinator (tool).
- **Operator decision implied:** none.
- **Source:** [confidentiality report](#a-confidentiality) line 113.

<a id="fnd-o2-130"></a>

#### FND-O2-130 — note — No direct leak found

- **Lens findings:** confidentiality L12 (note).
- **Severity:** note.
- **Claim:** The term sweep, run in two independent engines, gave 0 hits over the contents and paths of 1,262 tracked files, 323 commit messages and all refs, and the members of both zips; `local-only-docs/` has no tracked or historical entries; the identifier and 6–8-word overlap scans found only public citations and the phrases in confidentiality L3; tracked paths into `local-only-docs/` name only the two allowed corpora.
- **Spec locator:** repository-wide.
- **Evidence anchors (from the lens):** confidentiality L12.
- **Recommended action (lens):** None (record of a negative result).
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Source:** [confidentiality report](#a-confidentiality) line 117.

### 2.13 T13 — DX surfaces, tiers and distribution

<a id="fnd-o2-131"></a>

#### FND-O2-131 — minor — The SR-20 sample shows the provisional fallback-tier confirmations are unreliable

- **Lens findings:** dx-library L11 (minor).
- **Severity:** minor.
- **Claim:** Wrong confirmations: FND-L4-006 (C1, but the emitter is C0, REQ-DX-253, -604); FND-L4-009 (rests on REQ-ARCH-1210; right basis REQ-PLAT-623 at C1); FND-U3-005 (C2 only; its domain-input clause is C1, REQ-DX-409); FND-L4-001 (right tier, wrong basis). Rows the spec can already confirm: L4-007, -010, -012 (C0 release gate); U3-006, -008, -009, -012 (C1); U4-002 (C1); U1-015 (C0); U5-005 (C2); U5-001 (C2, with C0 slices REQ-DX-510, -513, -533). Fallbacks to correct: U2-009 C0 → C1; K7-010 and -011 C0 → no build tier (per X4r1); U6r1-001, -003 and U6r2-001 C1 → C0 where the C0 docs rows apply.
- **Spec locator:** SR-20; Appendix G.1 tiers for the named rows.
- **Evidence anchors (from the lens):** dx-library L11.
- **Recommended action (lens):** Apply these corrections, then re-read the remaining SR-20 rows rather than leave them to O6.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-L4-006, FND-L4-009, FND-U3-005, FND-L4-001, FND-L4-007, FND-L4-010, FND-L4-012, FND-U3-006, FND-U3-008, FND-U3-009, FND-U3-012, FND-U4-002, FND-U1-015, FND-U5-005, FND-U5-001, FND-U2-009, FND-K7-010, FND-K7-011, FND-U6r1-001, FND-U6r1-003, FND-U6r2-001.
- **Related routed rows (consolidator's link, not named by the lens):** FND-O1-012.
- **See also:** [FND-O2-060](#fnd-o2-060).
- **Source:** [dx-library report](#a-dx-library) line 139.

<a id="fnd-o2-132"></a>

#### FND-O2-132 — minor — Some tiers disagree within the DX surfaces

- **Lens findings:** dx-library L14 (minor).
- **Severity:** minor.
- **Claim:** REQ-SCOPE-205 and -206 (C1) validate skills and AGENTS.md, but both load at C0 (§9.2); REQ-SCOPE-203 (AG-UI 1.0 validation) is C2 while the AG-UI adapter is C1 (REQ-DX-421–424); REQ-DX-325 (C1) and REQ-DX-534 (C2) both validate the ACP Registry; recipes are C0 (REQ-DX-615, -616) but the recipe-name-equals-directory check is C1.
- **Spec locator:** REQ-SCOPE-205, -206 (spec:4554–4555); REQ-SCOPE-203; REQ-DX-421–424, -325, -534, -615, -616.
- **Evidence anchors (from the lens):** dx-library L14.
- **Recommended action (lens):** Align the tiers.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Related routed rows (consolidator's link, not named by the lens):** FND-U6r1-003.
- **Source:** [dx-library report](#a-dx-library) line 174.

<a id="fnd-o2-133"></a>

#### FND-O2-133 — note — REQ-DX-157 says "until X1 rules otherwise", but X1 XR-04 has already ruled

- **Lens findings:** dx-library L15 (note).
- **Severity:** note.
- **Claim:** The wording is stale (X1:173).
- **Spec locator:** REQ-DX-157 (spec:4266).
- **Evidence anchors (from the lens):** dx-library L15: X1:173.
- **Recommended action (lens):** Update the wording.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Routed rows this finding concerns:** FND-U1-007.
- **Source:** [dx-library report](#a-dx-library) line 182.

<a id="fnd-o2-134"></a>

#### FND-O2-134 — note — §13.1 bans Bun-compiled distributables outright, while REQ-PLAT-111 and REQ-PLAT-606 give a conditional path

- **Lens findings:** dx-library L16 (note).
- **Severity:** note.
- **Claim:** The two statements conflict.
- **Spec locator:** §13.1 spec:4293; REQ-PLAT-111; REQ-PLAT-606.
- **Evidence anchors (from the lens):** dx-library L16.
- **Recommended action (lens):** Pick one.
- **Owner for disposition:** O3.
- **Operator decision implied:** none.
- **Related routed rows (consolidator's link, not named by the lens):** FND-L1-021, FND-O1-005.
- **Source:** [dx-library report](#a-dx-library) line 184.

### 2.14 Lens-finding accounting

Every lens finding maps to exactly one entry (checked by `gen/build.mjs`; hand-checked against the eight reports).

| lens | finding | lens severity | entry | merged into another lens's entry |
|---|---|---|---|---|
| architecture-1 | L1 | major | FND-O2-001 | no |
| architecture-1 | L2 | major | FND-O2-007 | no |
| architecture-1 | L3 | major | FND-O2-009 | no |
| architecture-1 | L4 | major | FND-O2-010 | no |
| architecture-1 | L5 | minor | FND-O2-013 | no |
| architecture-1 | L6 | minor | FND-O2-006 | no |
| architecture-1 | L7 | minor | FND-O2-028 | yes (primary dx-library L5) |
| architecture-1 | L8 | minor | FND-O2-096 | no |
| architecture-1 | L9 | minor | FND-O2-097 | no |
| architecture-1 | L10 | minor | FND-O2-020 | no |
| architecture-1 | L11 | minor | FND-O2-098 | no |
| architecture-1 | L12 | minor | FND-O2-099 | no |
| architecture-1 | L13 | minor | FND-O2-029 | yes (primary dx-library L9) |
| architecture-1 | L14 | note | FND-O2-100 | no |
| architecture-1 | L15 | note | FND-O2-101 | no |
| architecture-1 | L16 | note | FND-O2-102 | no |
| architecture-2 | L1 | major | FND-O2-008 | no |
| architecture-2 | L2 | major | FND-O2-011 | no |
| architecture-2 | L3 | major | FND-O2-003 | no |
| architecture-2 | L4 | major | FND-O2-005 | no |
| architecture-2 | L5 | major | FND-O2-095 | no |
| architecture-2 | L6 | major | FND-O2-004 | no |
| architecture-2 | L7 | major | FND-O2-002 | yes (primary security L9) |
| architecture-2 | L8 | minor | FND-O2-007 | yes (primary architecture-1 L2) |
| architecture-2 | L9 | minor | FND-O2-103 | no |
| architecture-2 | L10 | minor | FND-O2-104 | no |
| architecture-2 | L11 | minor | FND-O2-105 | no |
| architecture-2 | L12 | minor | FND-O2-106 | no |
| architecture-2 | L13 | minor | FND-O2-032 | no |
| architecture-2 | L14 | minor | FND-O2-107 | no |
| architecture-2 | L15 | minor | FND-O2-108 | no |
| architecture-2 | L16 | minor | FND-O2-109 | no |
| architecture-2 | L17 | minor | FND-O2-110 | no |
| architecture-2 | L18 | minor | FND-O2-111 | no |
| architecture-2 | L19 | minor | FND-O2-021 | no |
| architecture-2 | L20 | minor | FND-O2-014 | no |
| architecture-2 | L21 | note | FND-O2-112 | no |
| architecture-2 | L22 | note | FND-O2-012 | no |
| architecture-2 | L23 | note | FND-O2-033 | no |
| architecture-2 | L24 | note | FND-O2-071 | no |
| security | L1 | critical | FND-O2-072 | no |
| security | L2 | critical | FND-O2-073 | no |
| security | L3 | critical (conditional) | FND-O2-074 | no |
| security | L4 | major | FND-O2-075 | no |
| security | L5 | major | FND-O2-076 | no |
| security | L6 | major | FND-O2-077 | no |
| security | L7 | major | FND-O2-078 | no |
| security | L8 | major | FND-O2-079 | no |
| security | L9 | major | FND-O2-002 | no |
| security | L10 | major | FND-O2-080 | no |
| security | L11 | minor | FND-O2-081 | no |
| security | L12 | minor | FND-O2-082 | no |
| security | L13 | minor | FND-O2-083 | no |
| security | L14 | minor | FND-O2-084 | no |
| security | L15 | minor | FND-O2-028 | yes (primary dx-library L5) |
| security | L16 | minor | FND-O2-085 | no |
| security | L17 | minor | FND-O2-086 | no |
| security | L18 | minor | FND-O2-087 | no |
| security | L19 | minor | FND-O2-088 | no |
| security | L20 | note | FND-O2-089 | no |
| security | L21 | note | FND-O2-090 | no |
| security | L22 | note | FND-O2-091 | no |
| security | L23 | note | FND-O2-015 | no |
| security | L24 | note | FND-O2-092 | no |
| security | L25 | note | FND-O2-093 | no |
| dx-library | L1 | critical | FND-O2-025 | no |
| dx-library | L2 | major | FND-O2-026 | no |
| dx-library | L3 | major | FND-O2-027 | no |
| dx-library | L4 | major | FND-O2-069 | no |
| dx-library | L5 | major | FND-O2-028 | no |
| dx-library | L6 | major | FND-O2-094 | no |
| dx-library | L7 | major | FND-O2-070 | no |
| dx-library | L8 | major | FND-O2-022 | no |
| dx-library | L9 | major | FND-O2-029 | no |
| dx-library | L10 | minor | FND-O2-016 | no |
| dx-library | L11 | minor | FND-O2-131 | no |
| dx-library | L12 | minor | FND-O2-020 | yes (primary architecture-1 L10) |
| dx-library | L13 | minor | FND-O2-030 | no |
| dx-library | L14 | minor | FND-O2-132 | no |
| dx-library | L15 | note | FND-O2-133 | no |
| dx-library | L16 | note | FND-O2-134 | no |
| dx-library | L17 | note | FND-O2-031 | no |
| evaluation | L1 | major | FND-O2-036 | no |
| evaluation | L2 | major | FND-O2-037 | no |
| evaluation | L3 | major | FND-O2-035 | no |
| evaluation | L4 | major | FND-O2-038 | no |
| evaluation | L5 | major | FND-O2-039 | no |
| evaluation | L6 | major | FND-O2-040 | no |
| evaluation | L7 | major | FND-O2-041 | no |
| evaluation | L8 | major | FND-O2-042 | no |
| evaluation | L9 | major | FND-O2-043 | no |
| evaluation | L10 | minor | FND-O2-044 | no |
| evaluation | L11 | minor | FND-O2-045 | no |
| evaluation | L12 | minor | FND-O2-046 | no |
| evaluation | L13 | minor | FND-O2-047 | no |
| evaluation | L14 | minor | FND-O2-048 | no |
| evaluation | L15 | minor | FND-O2-049 | no |
| evaluation | L16 | minor | FND-O2-056 | yes (primary mvp-realism L5) |
| evaluation | L17 | minor | FND-O2-017 | no |
| evaluation | L18 | note | FND-O2-050 | no |
| evaluation | L19 | note | FND-O2-023 | no |
| evaluation | L20 | note | FND-O2-051 | no |
| evaluation | L21 | note | FND-O2-052 | no |
| mvp-realism | L1 | major | FND-O2-053 | no |
| mvp-realism | L2 | major | FND-O2-054 | no |
| mvp-realism | L3 | major | FND-O2-001 | yes (primary architecture-1 L1) |
| mvp-realism | L4 | major | FND-O2-055 | no |
| mvp-realism | L5 | major | FND-O2-056 | no |
| mvp-realism | L6 | major | FND-O2-057 | no |
| mvp-realism | L7 | major | FND-O2-058 | no |
| mvp-realism | L8 | major | FND-O2-059 | no |
| mvp-realism | L9 | minor | FND-O2-060 | no |
| mvp-realism | L10 | minor | FND-O2-061 | no |
| mvp-realism | L11 | minor | FND-O2-062 | no |
| mvp-realism | L12 | minor | FND-O2-018 | no |
| mvp-realism | L13 | minor | FND-O2-063 | no |
| mvp-realism | L14 | minor | FND-O2-064 | no |
| mvp-realism | L15 | minor | FND-O2-120 | yes (primary confidentiality L1) |
| mvp-realism | L16 | minor | FND-O2-065 | no |
| mvp-realism | L17 | note | FND-O2-034 | no |
| mvp-realism | L18 | note | FND-O2-066 | no |
| mvp-realism | L19 | note | FND-O2-067 | no |
| mvp-realism | L20 | note | FND-O2-068 | no |
| positioning | L1 | major | FND-O2-113 | no |
| positioning | L2 | major | FND-O2-005 | yes (primary architecture-2 L4) |
| positioning | L3 | major | FND-O2-004 | yes (primary architecture-2 L6) |
| positioning | L4 | minor | FND-O2-114 | no |
| positioning | L5 | minor | FND-O2-115 | no |
| positioning | L6 | minor | FND-O2-116 | no |
| positioning | L7 | minor | FND-O2-024 | no |
| positioning | L8 | minor | FND-O2-117 | no |
| positioning | L9 | minor | FND-O2-019 | no |
| positioning | L10 | note | FND-O2-119 | yes (primary confidentiality L8) |
| positioning | L11 | note | FND-O2-118 | no |
| confidentiality | L1 | major | FND-O2-120 | no |
| confidentiality | L2 | major | FND-O2-121 | no |
| confidentiality | L3 | minor | FND-O2-122 | no |
| confidentiality | L4 | minor | FND-O2-123 | no |
| confidentiality | L5 | minor | FND-O2-124 | no |
| confidentiality | L6 | minor | FND-O2-125 | no |
| confidentiality | L7 | minor | FND-O2-126 | no |
| confidentiality | L8 | minor | FND-O2-119 | no |
| confidentiality | L9 | note | FND-O2-127 | no |
| confidentiality | L10 | note | FND-O2-128 | no |
| confidentiality | L11 | note | FND-O2-129 | no |
| confidentiality | L12 | note | FND-O2-130 | no |

## 3. Cross-lens conflicts

<a id="s3"></a>

These are places where two lenses recommend actions that are incompatible, or that pull against each other. O3 resolves them. The observations are the worker's, and the actions and evidence are the lenses'.

1. **C0 growth against the round-1 size trigger.** Several lenses ask for new or widened C0 rows:
   - security L4 (a C0 invariant slice), L5 (the TTY negative and the operator-scope holder at C0), L6 (the disclosure at C0) and L7 (a C0 read-default row and an LV-03 probe): [FND-O2-075](#fnd-o2-075), [FND-O2-076](#fnd-o2-076), [FND-O2-077](#fnd-o2-077), [FND-O2-078](#fnd-o2-078);
   - evaluation L6 (a C0 slice of REQ-EVAL-310 and a C0 aggregate): [FND-O2-040](#fnd-o2-040);
   - dx-library L7 (place and size a C0 stdio binding) and L9 (make `identity` a C0 package with a kit): [FND-O2-070](#fnd-o2-070), [FND-O2-029](#fnd-o2-029).

   mvp-realism L2 finds the conservative band already at 87, above Q-56's "more than about 85" trigger ([FND-O2-054](#fnd-o2-054)), and L1 finds the pre-G0 dependency closure larger than the spine ([FND-O2-053](#fnd-o2-053)). The actions are not incompatible one by one, but together they move round 1 further past the trigger. Several of these lenses also offer an alternative that does not grow C0: security L6 "move the mode to C1", evaluation L6 "reword REQ-DX-180", dx-library L7 "in-process at C0 and wire at C1", and dx-library L9 "name the owning C0 package". O3 should re-run the sizing after folding, and the result feeds proposed §Q row [O2-Q4](#o2-q4).
2. **Release and governance rows: confirm at C0, or move out of round 1.** dx-library L11 says FND-L4-007, -010 and -012 can already be confirmed as "C0 release gate" ([FND-O2-131](#fnd-o2-131)). mvp-realism L9 says the carriers of those rows (REQ-PLAT-602, -603, -616, -621) cannot be landed or closed in round 1. It asks O3 to present O1-Q4(B), or to move them to the first release gate ([FND-O2-060](#fnd-o2-060)), and L4 asks how release rows close at exit ([FND-O2-055](#fnd-o2-055)). The two positions are compatible only if the single exit rule mvp-realism L4 asks for defines a C0 row that closes at the first release gate rather than at round-1 exit. Otherwise O3 must choose one.
3. **Making the Linux rows conditional, against the partial-mode guarantee.** mvp-realism L7 and L4 would take the Linux-only rows out of the spine, or make them conditional on a Linux claim, and would let them stay held under a declared-unverified platform ([FND-O2-058](#fnd-o2-058), [FND-O2-055](#fnd-o2-055)). security L2 says the spec's "narrow the claim" branch for REQ-SEC-104 in partial mode is a silent weakening, and asks for refusal instead ([FND-O2-073](#fnd-o2-073)). The two fit if the condition applies to whether Linux is claimed at all, never to the protected-path guarantee within partial mode.
4. **An evidence tension on Linux user namespaces.** mvp-realism L7 argues from §7.1:1944 that the approved image restricts unprivileged user namespaces, so full mode "probably cannot run". security L24 says §7.1:1944 presents the AppArmor restriction as found when S1r1 recorded only the sysctl and ran no user-namespace operation ([FND-O2-092](#fnd-o2-092)), although security L2 itself cites the restricted sysctl. These are not incompatible actions, since both leave full mode unobserved. O3 should word the full-mode condition as unobserved, not as proven unavailable.
5. **One target wording for REQ-POS-618.** architecture-1 L1 pairs REQ-POS-618 with ADR-16's conservative admission bound ([FND-O2-001](#fnd-o2-001)). architecture-2 L1 and mvp-realism L3 pair it with CR-16's all-in-flight bound ([FND-O2-008](#fnd-o2-008)). All three say to revise the row. O3 needs one wording that satisfies both ADR-16 and CR-16, and must not apply two separate revisions.
6. **The direction of the hosting standalone tier.** architecture-2 L13 moves the standalone slices of REQ-HST-328 and -333 to C1 ([FND-O2-032](#fnd-o2-032)). positioning L8 asks to "align the `hosting` standalone tier" without choosing a direction ([FND-O2-117](#fnd-o2-117)), and dx-library L3 asks for one standalone set ([FND-O2-027](#fnd-o2-027)). If O3 instead moved hosting's standalone-required status to C2, §2.3 and REQ-ARCH-901 would change as well, so the lenses agree only on architecture-2's direction.

No other recommended actions conflict. Where two lenses offered alternatives for the same defect (the identity slice; the Gemini adapters), their options coincide.

## 4. Routed-row dispositions

There is one line per routed id (629 findings and 11 obligations). Each line gives the routed lens's verdict and its anchor or reason verbatim, the FND-O2 entries the lens raised about the row, and the active owners after O2 as written into the superseding row.
- Verdict counts: carried 481; partly carried 91; not carried, must carry 5; not carried, need not carry 40; out of lens 23.
- 211 rows are linked to a lens-raised FND-O2 entry, and 12 more only to a related entry.
- 252 rows now name O3 to fold a correction, carry a missing part or check an out-of-lens concern.

The 23 out-of-lens rows are routed to O3 for the named lens's concern. No lens with that concern was routed them (see [§5](#s5) item OQ-10). Dispositions and statuses are unchanged, every obligation stays `open`, and no accepted unit receives work.

<a id="o2-routed"></a>

| id | lens | lens verdict | anchor or reason (lens) | O2 findings about the row | active after O2 |
|---|---|---|---|---|---|
| FND-A3-002 | architecture-1 | carried | §2.1 seam, §2.2 sole writers; landscape wording is the positioning lens's | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-A3-004 | architecture-1 | carried | §3.2 size; §16.1 T10 weakened | [FND-O2-013](#fnd-o2-013) | O3 (fold FND-O2-013); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-K1-001 | architecture-1 | carried | §9.6 REQ-KRN-112, -113, -102 | — | O4 (readiness); O6 (build round 1) |
| FND-K1-006 | architecture-1 | carried | §9.6 REQ-KRN-112–115; REQ-POS-502; §10.1 REQ-ORC-120 | — | O4 (readiness); O6 (hand-off) |
| FND-K1-013 | architecture-1 | carried | REQ-KRN-129 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-K1-014 | architecture-1 | carried | REQ-KRN-128; REQ-EVAL-234 (tails); REQ-KRN-230 | [FND-O2-013](#fnd-o2-013) | O3 (fold FND-O2-013); O4 (readiness); O6 (build round 2) |
| FND-K2-009 | architecture-1 | carried | REQ-KRN-539/-540 | — | O4 (readiness); O6 (hand-off) |
| FND-K2-010 | architecture-1 | partly carried | REQ-KRN-547; REQ-KRN-422 and REQ-SCOPE-305 conflict (L2) | [FND-O2-001](#fnd-o2-001), [FND-O2-007](#fnd-o2-007) | O3 (carry the missing part the lens names; fold FND-O2-001, FND-O2-007); O4 (readiness); O6 (hand-off) |
| FND-K2-015 | architecture-1 | carried | REQ-KRN-508/-509 | — | O4 (readiness); O6 (hand-off) |
| FND-K2-016 | architecture-1 | carried | REQ-KRN-529, -557, -133, -304 | — | O4 (readiness); O6 (build round 1) |
| FND-K2-022 | architecture-1 | partly carried | CR-24 recorded; HST-142/161 and POS-1008 still say inferred (L2) | [FND-O2-007](#fnd-o2-007) | O3 (carry the missing part the lens names; fold FND-O2-007); O4 (readiness); O6 (build round 2) |
| FND-K2-023 | architecture-1 | not carried, need not carry | routing record; owners now O6 | — | O4 (readiness); O6 (build round 2) |
| FND-K3-004 | architecture-1 | partly carried | REQ-KRN-410; REQ-POS-507 conflicts (L1) | [FND-O2-001](#fnd-o2-001), [FND-O2-013](#fnd-o2-013) | O3 (carry the missing part the lens names; fold FND-O2-001, FND-O2-013); O4 (readiness); O6 (build round 1) |
| FND-K3-012 | architecture-1 | carried | REQ-KRN-433, -436, -437 | — | O4 (readiness); O6 (build round 1) |
| FND-K3-013 | architecture-1 | carried | §9.3 prose; REQ-KRN-433 | — | O4 (readiness); O6 (build round 1) |
| FND-K3-024 | architecture-1 | not carried, need not carry | routing record | — | O4 (readiness); O6 (build round 1) |
| FND-K4-004 | architecture-1 | carried | REQ-KRN-304 | — | O4 (readiness); O6 (build round 1) |
| FND-K4-005 | architecture-1 | carried | REQ-KRN-306/-307 | — | O4 (readiness); O6 (build round 1) |
| FND-K4-006 | architecture-1 | carried | REQ-KRN-309 | — | O4 (readiness); O6 (build round 1) |
| FND-K4-014 | architecture-1 | carried | REQ-KRN-321/-322 | — | O4 (readiness); O6 (build round 2) |
| FND-K4-016 | architecture-1 | carried | REQ-KRN-324/-325/-328 (L6) | [FND-O2-006](#fnd-o2-006) | O3 (fold FND-O2-006); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-K4-019 | architecture-1 | carried | ADR-33; REQ-KRN-313–315 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-K4-021 | architecture-1 | not carried, need not carry | routing record | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-K5-001 | architecture-1 | carried | REQ-KRN-706/-707 | — | O4 (readiness); O6 (build round 1) |
| FND-K5-002 | architecture-1 | carried | REQ-KRN-701/-702/-704 | — | O4 (readiness); O6 (build round 1) |
| FND-K5-003 | architecture-1 | carried | §9.2 prose; REQ-KRN-728–731 | [FND-O2-013](#fnd-o2-013) | O3 (fold FND-O2-013); O4 (readiness); O6 (build round 2) |
| FND-K5-004 | architecture-1 | carried | REQ-KRN-715–717 | [FND-O2-013](#fnd-o2-013) | O3 (fold FND-O2-013); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-K5-005 | architecture-1 | carried | REQ-KRN-714, -721–723 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-K5-006 | architecture-1 | carried | REQ-KRN-733/-734 | — | O4 (readiness); O6 (build round 1) |
| FND-K5-007 | architecture-1 | carried | REQ-KRN-713, -724–726 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-K5-008 | architecture-1 | carried | REQ-KRN-705, -719, -735 | — | O4 (readiness); O6 (build round 1) |
| FND-K5-009 | architecture-1 | not carried, need not carry | read-completion record | — | O4 (readiness); O6 (build round 2) |
| FND-K6-001 | architecture-1 | carried | REQ-KRN-600, -604, -606 | — | O4 (readiness); O6 (build round 2) |
| FND-K6-002 | architecture-1 | carried | REQ-KRN-614/-615; CR-08 | — | O4 (readiness); O6 (build round 2) |
| FND-K6-003 | architecture-1 | carried | REQ-KRN-616/-617/-619 | — | O4 (readiness); O6 (build round 2) |
| FND-K6-004 | architecture-1 | carried | REQ-KRN-608/-609 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-K6-005 | architecture-1 | carried | REQ-KRN-628, -626/-627, -622 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-K6-006 | architecture-1 | carried | REQ-KRN-632 | — | O4 (readiness); O6 (hand-off) |
| FND-K6-008 | architecture-1 | partly carried | REQ-KRN-626/-629; per-handoff recipient/route/purpose binding absent | — | O3 (carry the missing part the lens names); O4 (readiness); O6 (build round 2) |
| FND-K6-009 | architecture-1 | carried | by reference: X1:30–32; REQ-DX-133 | [FND-O2-013](#fnd-o2-013) | O3 (fold FND-O2-013); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-R1-001 | architecture-1 | carried | §5 intro; ADR-05; §16.1 T1 | [FND-O2-013](#fnd-o2-013) | O3 (fold FND-O2-013); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-R1-006 | architecture-1 | carried | §2.7; REQ-ARCH-106 (hosting detail is architecture-2's) | — | O4 (readiness); O6 (build round 2) |
| FND-R1-008 | architecture-1 | not carried, need not carry | prior-art readout | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-R1-012 | architecture-1 | carried | REQ-RUN-107, -248; ADR-24 (X3:521) | [FND-O2-013](#fnd-o2-013) | O3 (fold FND-O2-013); O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-R2-002 | architecture-1 | carried | REQ-RUN-203, -207 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-R2-003 | architecture-1 | carried | §5.1; REQ-RUN-205/-206 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-R2-004 | architecture-1 | carried | REQ-RUN-249 | — | O4 (readiness); O6 (build round 2) |
| FND-R2-005 | architecture-1 | carried | REQ-RUN-204, -247 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-R2-007 | architecture-1 | carried | REQ-RUN-218 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-R2-008 | architecture-1 | not carried, need not carry | measurement evidence | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-R2-010 | architecture-1 | not carried, need not carry | measurement evidence | — | O4 (readiness); O6 (build round 2) |
| FND-R2-012 | architecture-1 | carried | REQ-RUN-219 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-R2-013 | architecture-1 | carried | REQ-RUN-220; REQ-SEC-429/-433 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-R2-015 | architecture-1 | partly carried | REQ-RUN-200; REQ-RUN-112 keeps parentId branches (L2) | [FND-O2-007](#fnd-o2-007), [FND-O2-013](#fnd-o2-013) | O3 (carry the missing part the lens names; fold FND-O2-007, FND-O2-013); O4 (readiness); O6 (hand-off) |
| FND-R2-016 | architecture-1 | carried | REQ-RUN-230, -232; ADR-05 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-R2-020 | architecture-1 | partly carried | ADR-02 refresh trigger only (L14) | [FND-O2-100](#fnd-o2-100) | O3 (carry the missing part the lens names; fold FND-O2-100); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-R2-021 | architecture-1 | carried | §16.1 T1 | [FND-O2-013](#fnd-o2-013) | O3 (fold FND-O2-013); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-R2-022 | architecture-1 | carried | §16.1 T9 | [FND-O2-013](#fnd-o2-013) | O3 (fold FND-O2-013); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-R3-002 | architecture-1 | carried | REQ-RUN-310; REQ-ARCH-209 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-R3-003 | architecture-1 | carried | REQ-RUN-312; REQ-POS-803 conflicts (L1) | [FND-O2-001](#fnd-o2-001), [FND-O2-013](#fnd-o2-013) | O3 (fold FND-O2-001, FND-O2-013); O4 (readiness); O6 (hand-off) |
| FND-R3-004 | architecture-1 | carried | REQ-RUN-343/-344 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-R3-006 | architecture-1 | partly carried | REQ-RUN-333 deadline fallback (L3) | [FND-O2-009](#fnd-o2-009) | O3 (carry the missing part the lens names; fold FND-O2-009); O4 (readiness); O6 (build round 2) |
| FND-R3-007 | architecture-1 | carried | REQ-RUN-330–332, -334 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-R3-011 | architecture-1 | not carried, need not carry | incumbent readout | — | O4 (readiness); O6 (build round 2) |
| FND-R3-012 | architecture-1 | carried | REQ-SEC-514/-515; REQ-POS-707 | — | O4 (readiness); O6 (build round 2) |
| FND-R3-013 | architecture-1 | not carried, need not carry | cost evidence | — | O4 (readiness); O6 (build round 1) |
| FND-R3-014 | architecture-1 | carried | REQ-RUN-350/-351; REQ-SEC-236 | — | O4 (readiness); O6 (build round 2) |
| FND-R3-015 | architecture-1 | carried | REQ-RUN-318, -403 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-R3-016 | architecture-1 | carried | REQ-RUN-303 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-R3-018 | architecture-1 | carried | §5.2 CR-09; ADR-06 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-R3-020 | architecture-1 | partly carried | (b), recovery by the decided class, only implied by REQ-RUN-304 | — | O3 (carry the missing part the lens names); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-R4-001 | architecture-1 | carried | REQ-RUN-400/-401 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-R4-002 | architecture-1 | carried | REQ-RUN-404/-405 | — | O4 (readiness); O6 (build round 2) |
| FND-R4-003 | architecture-1 | carried | REQ-RUN-412 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-R4-004 | architecture-1 | carried | REQ-RUN-411/-413 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-R4-005 | architecture-1 | carried | REQ-RUN-406; REQ-POS-405 conflicts (L1) | [FND-O2-001](#fnd-o2-001) | O3 (fold FND-O2-001); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-R4-006 | architecture-1 | carried | REQ-RUN-421–424 | — | O4 (readiness); O6 (build round 2) |
| FND-R4-007 | architecture-1 | carried | REQ-RUN-426/-427 | — | O4 (readiness); O6 (build round 2) |
| FND-R4-008 | architecture-1 | carried | REQ-RUN-440, -451 (L10) | [FND-O2-020](#fnd-o2-020) | O3 (fold FND-O2-020); O4 (readiness); O6 (build round 2) |
| FND-R4-009 | architecture-1 | carried | REQ-KRN-109; REQ-RUN-446; REQ-KRN-502 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-R4-010 | architecture-1 | carried | REQ-RUN-403, -318, -449 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-R4-011 | architecture-1 | carried | REQ-RUN-485/-486 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-R4-012 | architecture-1 | carried | REQ-RUN-450; REQ-HST-105 | — | O4 (readiness); O6 (build round 2) |
| FND-R4-013 | architecture-1 | carried | REQ-RUN-481–484 | — | O4 (readiness); O6 (build round 2) |
| FND-R4-014 | architecture-1 | carried | REQ-RUN-466; REQ-IMP-133 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-R4-015 | architecture-1 | partly carried | REQ-KRN-422 unrevised (L2) | [FND-O2-007](#fnd-o2-007) | O3 (carry the missing part the lens names; fold FND-O2-007); O4 (readiness); O6 (build round 1) |
| FND-R4-016 | architecture-1 | carried | §9.1 (CR-02); REQ-RUN-210/-223 | — | O4 (readiness); O6 (build round 1) |
| FND-R4-017 | architecture-1 | carried | REQ-RUN-414, -228, -113 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-R4-018 | architecture-1 | carried | REQ-RUN-401; CR-03 | — | O4 (readiness); O6 (hand-off) |
| FND-R4-020 | architecture-1 | partly carried | §2.6; REQ-ARCH-929; escrow finality not by REQ-RUN-485 | — | O3 (carry the missing part the lens names); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-R4-021 | architecture-1 | partly carried | §10.1 CR-05; CR-05b contradicts REQ-ORC-111 (L4) | [FND-O2-010](#fnd-o2-010) | O3 (carry the missing part the lens names; fold FND-O2-010); O4 (readiness); O6 (build round 2) |
| FND-R4-022 | architecture-1 | carried | REQ-RUN-461 revised | — | O4 (readiness); O6 (build round 2) |
| FND-R5-001 | architecture-1 | carried | REQ-RUN-601, -602, -613; ADR-24 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-R5-002 | architecture-1 | carried | REQ-RUN-624; REQ-SEC-622; CR-35 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-R5-003 | architecture-1 | partly carried | REQ-RUN-607 vs REQ-RUN-333, REQ-SEC-511, REQ-RUN-508 (L3) | [FND-O2-009](#fnd-o2-009) | O3 (carry the missing part the lens names; fold FND-O2-009); O4 (readiness); O6 (build round 1) |
| FND-R5-004 | architecture-1 | carried | REQ-RUN-622, -630, -631; REQ-ARCH-212 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-R5-005 | architecture-1 | carried | REQ-RUN-614, -616, -629, -637 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-R5-007 | architecture-1 | partly carried | REQ-RUN-631/-632; no explicit expiry boundary | — | O3 (carry the missing part the lens names); O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-R6-001 | architecture-1 | carried | §5.5; ADR-07; REQ-RUN-517 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-R6-002 | architecture-1 | carried | §5.5; REQ-RUN-500, -518 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-R6-003 | architecture-1 | carried | REQ-RUN-500, -502/-503 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-R6-004 | architecture-1 | carried | REQ-RUN-504/-505 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-R6-005 | architecture-1 | partly carried | REQ-RUN-507, -521; deadline clause (L3) | [FND-O2-009](#fnd-o2-009) | O3 (carry the missing part the lens names; fold FND-O2-009); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-R6-006 | architecture-1 | carried | REQ-RUN-518; §2.2 | — | O4 (readiness); O6 (build round 3) |
| FND-R6-008 | architecture-1 | carried | REQ-RUN-511; ADR-07 | [FND-O2-013](#fnd-o2-013) | O3 (fold FND-O2-013); O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-R6-009 | architecture-1 | carried | REQ-ARCH-1108; REQ-RUN-503 | [FND-O2-013](#fnd-o2-013) | O3 (fold FND-O2-013); O4 (readiness); O6 (build round 2) |
| FND-R6-012 | architecture-1 | carried | REQ-RUN-518 | — | O4 (readiness); O6 (build round 2) |
| FND-R6-014 | architecture-1 | carried | REQ-RUN-509, -514, -521 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-R6-015 | architecture-1 | not carried, need not carry | scope limit | — | O4 (readiness); O6 (build round 3) |
| FND-R6-017 | architecture-1 | partly carried | REQ-RUN-508 deadline clause (L3) | [FND-O2-009](#fnd-o2-009) | O3 (carry the missing part the lens names; fold FND-O2-009); O4 (readiness); O6 (build round 3) |
| FND-R6-018 | architecture-1 | carried | REQ-RUN-521 revised | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-R6-019 | architecture-1 | partly carried | §5.5, §2.4; REQ-RUN-501 unrevised (L2) | [FND-O2-007](#fnd-o2-007) | O3 (carry the missing part the lens names; fold FND-O2-007); O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| OBS-A3-002 | architecture-1 | partly carried | D.1 note; mapping column absent; term-by-term check not run (network barred); offline: conversation.id unchanged (otel-mapping-diff.csv:3); stays open | [FND-O2-098](#fnd-o2-098) | O3 (restore the D.1 vendor-mapping column or close this obligation as moot; fold FND-O2-098); if the vendor-mapping column is kept, the term-by-term check needs network reads: a bounded read-only network-read unit before O5 (coordinator decision, proposed §Q row O2-Q1) or O6 at the round's release-fact reads |
| FND-H1-001 | architecture-2 | carried | REQ-HST-110, -111; Linux gated by SR-04/05 and LV-12 | — | O4 (readiness); O6 (hand-off) |
| FND-H1-002 | architecture-2 | carried | REQ-HST-120 | — | O4 (readiness); O6 (build round 2) |
| FND-H1-003 | architecture-2 | carried | REQ-HST-122; §9.7 Settings | — | O4 (readiness); O6 (build round 2) |
| FND-H1-005 | architecture-2 | carried | REQ-HST-130, -131 | — | O4 (readiness); O6 (build round 2) |
| FND-H1-006 | architecture-2 | carried | REQ-HST-132, -133 | — | O4 (readiness); O6 (build round 2) |
| FND-H1-009 | architecture-2 | carried | REQ-HST-142 | — | O4 (readiness); O6 (build round 2) |
| FND-H1-012 | architecture-2 | carried | REQ-HST-160; §9.7 protocol facts | — | O4 (readiness); O6 (build round 2) |
| FND-H1-013 | architecture-2 | carried | REQ-HST-162, -163 | — | O4 (readiness); O6 (build round 2) |
| FND-H1-015 | architecture-2 | partly carried | REQ-HST-125, but contradicted by REQ-POS-714 (L3) | [FND-O2-003](#fnd-o2-003) | O3 (carry the missing part the lens names; fold FND-O2-003); O4 (readiness); O6 (build round 2) |
| FND-H1-016 | architecture-2 | carried | REQ-HST-165 | — | O4 (readiness); O6 (build round 3) |
| FND-H1-017 | architecture-2 | carried | REQ-HST-170, -172 | — | O4 (readiness); O6 (build round 2) |
| FND-H1-019 | architecture-2 | carried | design rule REQ-HST-121; the P8 erratum need not carry | — | O4 (readiness); O6 (build round 2) |
| FND-H1-020 | architecture-2 | not carried, need not carry | registry fact; REQ-HST-166 covers launches | — | O4 (readiness); O6 (build round 2) |
| FND-H1-022 | architecture-2 | carried | REQ-HST-136; REQ-SEC-413 | — | O4 (readiness); O6 (hand-off) |
| FND-H1-023 | architecture-2 | not carried, need not carry | opencode landscape fact; no row depends on it | — | O4 (readiness); O6 (build round 2) |
| FND-H1-024 | architecture-2 | carried | REQ-HST-161 | — | O4 (readiness); O6 (build round 2) |
| FND-H1-025 | architecture-2 | carried | REQ-HST-167; REQ-POS-617 | — | O4 (readiness); O6 (build round 2) |
| FND-H2-001 | architecture-2 | carried | REQ-HST-202, -203 | — | O4 (readiness); O6 (build round 2) |
| FND-H2-002 | architecture-2 | partly carried | REQ-HST-211 states the need; no Engine method supplies it (L5) | [FND-O2-095](#fnd-o2-095) | O3 (carry the missing part the lens names; fold FND-O2-095); O4 (readiness); O6 (build round 2) |
| FND-H2-003 | architecture-2 | carried | REQ-HST-216, -217 | — | O4 (readiness); O6 (build round 2) |
| FND-H2-004 | architecture-2 | carried | REQ-HST-201; XR-23 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O6 (build round 2) |
| FND-H2-005 | architecture-2 | carried | REQ-HST-223 | — | O4 (readiness); O6 (hand-off) |
| FND-H2-006 | architecture-2 | carried | REQ-HST-226, -228 | — | O4 (readiness); O6 (build round 2) |
| FND-H2-007 | architecture-2 | carried | REQ-HST-240; REQ-ORC-420 | related [FND-O2-033](#fnd-o2-033) | O3 (consider related FND-O2-033); O4 (readiness); O6 (build round 2) |
| FND-H2-008 | architecture-2 | carried | REQ-HST-218, -219, -222, -235 | — | O4 (readiness); O6 (build round 2) |
| FND-H2-009 | architecture-2 | carried | REQ-HST-247 | — | O4 (readiness); O6 (build round 2) |
| FND-H2-010 | architecture-2 | carried | REQ-HST-224 | — | O4 (readiness); O6 (build round 2) |
| FND-H2-011 | architecture-2 | carried | principle in REQ-HST-201; the P2 detail need not carry | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O6 (build round 2) |
| FND-H2-013 | architecture-2 | carried | REQ-HST-307 | — | O4 (readiness); O6 (build round 2) |
| FND-H3-001 | architecture-2 | carried | REQ-HST-311; §9.7 foreign effects | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O6 (build round 2) |
| FND-H3-002 | architecture-2 | carried | REQ-HST-309, -310, -137 | — | O4 (readiness); O6 (build round 2) |
| FND-H3-003 | architecture-2 | carried | REQ-HST-321 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O6 (build round 2) |
| FND-H3-004 | architecture-2 | carried | REQ-HST-317, -318 (C2) | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-H3-005 | architecture-2 | carried | REQ-HST-315 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O6 (build round 2) |
| FND-H3-006 | architecture-2 | not carried, need not carry | obligation evidence status; register | — | O4 (readiness); O6 (build round 2) |
| FND-H3-007 | architecture-2 | not carried, need not carry | source-reading qualification | — | O4 (readiness); O6 (build round 2) |
| FND-H3-008 | architecture-2 | carried | REQ-HST-324 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-H3-009 | architecture-2 | carried | REQ-HST-311, -312 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O6 (build round 2) |
| FND-H3-010 | architecture-2 | carried | §2.3 hosting story; tier skew in REQ-HST-328 (L13) | [FND-O2-014](#fnd-o2-014), [FND-O2-032](#fnd-o2-032) | O3 (fold FND-O2-014, FND-O2-032); O4 (readiness); O6 (build round 2) |
| FND-H3-011 | architecture-2 | not carried, need not carry | package-gate evidence status | — | O4 (readiness); O6 (build round 2) |
| FND-L5-001 | architecture-2 | carried | REQ-PLAT-300, -301 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-L5-002 | architecture-2 | carried | ADR-10 XC-1; REQ-PLAT-308 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-L5-003 | architecture-2 | carried | REQ-PLAT-305; REQ-RUN-249 | — | O4 (readiness); O6 (build round 1) |
| FND-L5-004 | architecture-2 | carried | REQ-PLAT-317, -318; tier label conflict (L14) | [FND-O2-107](#fnd-o2-107) | O3 (fold FND-O2-107); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-L5-006 | architecture-2 | partly carried | REQ-PLAT-304; late PUT after DELETE missing (L14) | [FND-O2-107](#fnd-o2-107) | O3 (carry the missing part the lens names; fold FND-O2-107); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-L5-007 | architecture-2 | partly carried | CR-19; REQ-PLAT-328; no C0 hold exit (L14) | [FND-O2-107](#fnd-o2-107) | O3 (carry the missing part the lens names; fold FND-O2-107); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-T1-001 | architecture-2 | carried | §11.1 re-pin; REQ-OBS-140; REQ-ARCH-1101 | — | O4 (readiness); O6 (build round 2) |
| FND-T1-002 | architecture-2 | carried | REQ-OBS-102, -103, -106, -110 | — | O4 (readiness); O6 (build round 2) |
| FND-T1-007 | architecture-2 | carried | REQ-OBS-120, -129 (export off until configured) | — | O4 (readiness); O6 (build round 2) |
| FND-T1-009 | architecture-2 | carried | REQ-OBS-145, -150 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-T1-010 | architecture-2 | carried | REQ-OBS-118, -130 | — | O4 (readiness); O6 (hand-off) |
| FND-T1-013 | architecture-2 | carried | REQ-OBS-125, -126, -128 | — | O4 (readiness); O6 (build round 2) |
| FND-T1-014 | architecture-2 | carried | REQ-OBS-127; §11.1 destinations | — | O4 (readiness); O6 (build round 2) |
| FND-T1-015 | architecture-2 | carried | REQ-OBS-121; ADR-17 | — | O4 (readiness); O6 (build round 2) |
| FND-T1-017 | architecture-2 | carried | REQ-OBS-132; REQ-HST-229 | — | O4 (readiness); O6 (build round 2) |
| FND-T1-018 | architecture-2 | carried | §16.2 Q-9; ADR-05 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-T1-019 | architecture-2 | not carried, must carry | OTel JS major undecided (L12) | [FND-O2-106](#fnd-o2-106) | O3 (carry the row's content, which the lens says the specification must carry; fold FND-O2-106); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-T3-001 | architecture-2 | carried | REQ-OBS-300, -303, -305 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O6 (build round 1) |
| FND-T3-002 | architecture-2 | carried | REQ-OBS-307, -308, -310, -311 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-T3-003 | architecture-2 | carried | REQ-OBS-313, -315 | — | O4 (readiness); O6 (build round 1) |
| FND-T3-004 | architecture-2 | partly carried | REQ-OBS-316, -317; contradicted by one-call rows (L1) | [FND-O2-008](#fnd-o2-008) | O3 (carry the missing part the lens names; fold FND-O2-008); O4 (readiness); O6 (build round 1) |
| FND-T3-005 | architecture-2 | carried | REQ-OBS-320; CR-36 | — | O4 (readiness); O6 (build round 1) |
| FND-T3-006 | architecture-2 | carried | REQ-OBS-322, -323; REQ-ARCH-802, -813 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-T3-007 | architecture-2 | carried | REQ-OBS-324, -325; REQ-ARCH-905, -906 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-T3-008 | architecture-2 | carried | REQ-OBS-327, -328 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O6 (build round 2) |
| FND-T3-009 | architecture-2 | carried | REQ-OBS-331 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O6 (build round 1) |
| FND-T3-010 | architecture-2 | carried | REQ-OBS-314, -332; §5.3 Estimates | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O6 (build round 2) |
| FND-W1-001 | architecture-2 | carried | REQ-ORC-100 to -106 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-W1-002 | architecture-2 | carried | REQ-ORC-119 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-W1-003 | architecture-2 | carried | REQ-ORC-120 to -126 | — | O4 (readiness); O6 (build round 2) |
| FND-W1-008 | architecture-2 | carried | REQ-ORC-134 to -137 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-W1-009 | architecture-2 | partly carried | REQ-ORC-138 uses the participant-switch term (L8) | [FND-O2-007](#fnd-o2-007) | O3 (carry the missing part the lens names; fold FND-O2-007); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-W1-010 | architecture-2 | carried | REQ-ORC-101, -104 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-W1-011 | architecture-2 | partly carried | CR-16 ruled; REQ-ORC-124 unrevised (L1) | [FND-O2-008](#fnd-o2-008) | O3 (carry the missing part the lens names; fold FND-O2-008); O4 (readiness); O6 (build round 2) |
| FND-W1-012 | architecture-2 | carried | REQ-ORC-113 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-W1-013 | architecture-2 | carried | REQ-ORC-116, -117 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-W1-015 | architecture-2 | carried | REQ-ORC-126, -139 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-W1-017 | architecture-2 | partly carried | CR-25; REQ-ORC-138 and REQ-POS-1008 unrevised (L8) | [FND-O2-007](#fnd-o2-007) | O3 (carry the missing part the lens names; fold FND-O2-007); O4 (readiness); O6 (build round 2) |
| FND-W1-018 | architecture-2 | carried | CR-42; REQ-ARCH-1006 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-W1-019 | architecture-2 | not carried, need not carry | routing only; the obligations stay with their owners | — | O4 (readiness); O6 (build round 2) |
| FND-W2-001 | architecture-2 | carried | REQ-ORC-226 to -228, -231 | — | O4 (readiness); O6 (build round 2) |
| FND-W2-002 | architecture-2 | carried | REQ-ORC-235 to -237 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-W2-003 | architecture-2 | carried | REQ-ORC-233, -234 | — | O4 (readiness); O6 (build round 2) |
| FND-W2-005 | architecture-2 | not carried, need not carry | no workflow latency target in the spec; the L7 fixture stays | — | O4 (readiness); O6 (build round 2) |
| FND-W3-001 | architecture-2 | carried | REQ-ORC-303, -329 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-W3-002 | architecture-2 | carried | REQ-ORC-318, -319 | — | O4 (readiness); O6 (build round 2) |
| FND-W3-003 | architecture-2 | carried | REQ-ORC-330, -333 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-W3-004 | architecture-2 | carried | REQ-ORC-336; poll-driver gap (L18) | [FND-O2-111](#fnd-o2-111) | O3 (fold FND-O2-111); O4 (readiness); O6 (build round 2) |
| FND-W4-001 | architecture-2 | carried | REQ-ORC-419 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-W4-002 | architecture-2 | carried | REQ-ORC-401 to -403 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-W4-003 | architecture-2 | carried | REQ-ORC-411 to -413 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-W4-004 | architecture-2 | carried | REQ-ORC-414 to -417, -424 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O6 (build round 2) |
| FND-W4-005 | architecture-2 | carried | REQ-ORC-426, -427 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-W4-006 | architecture-2 | carried | REQ-ORC-429 to -432 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-W4-007 | architecture-2 | carried | REQ-ORC-406, -407 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-W4-008 | architecture-2 | partly carried | §10.4 A2A pin only; dispositions of the seven deltas absent | [FND-O2-014](#fnd-o2-014) | O3 (carry the missing part the lens names; fold FND-O2-014); O4 (readiness); O6 (build round 2) |
| FND-W4-009 | architecture-2 | carried | REQ-ORC-433 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X1-001 | architecture-2 | carried | §0.1 item 2 (X1 §§2–14); §2.5 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-X1-002 | architecture-2 | carried | §0.1 item 2; ADR-10; §2.6 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-X1-003 | architecture-2 | carried | §0.1 item 2 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-X1-004 | architecture-2 | carried | REQ-ARCH-231; §2.1 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-X1r1-001 | architecture-2 | carried | §0.1 item 2 (X1r1) | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X1r1-002 | architecture-2 | carried | §0.1 item 1 (v4 contract) | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X1r1-003 | architecture-2 | carried | §0.1 item 2; REQ-ARCH-810, -811 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X1r1-004 | architecture-2 | carried | §0.1 item 2 (X1r1 §6 census) | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X1r1-005 | architecture-2 | carried | §0.1 item 2 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-X1r2-001 | architecture-2 | carried | §0.1 item 2 (repairs in order) | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X1r2-002 | architecture-2 | carried | §0.1 item 1 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X1r2-003 | architecture-2 | carried | §0.1 item 2 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X1r3-001 | architecture-2 | carried | §0.1 item 1 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X1r3-002 | architecture-2 | carried | §2.3 effects story (`CallerDecisionBody`) | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X1r3-003 | architecture-2 | carried | §0.1 item 2 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X1r4-001 | architecture-2 | carried | §0.1 item 1 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X1r4-002 | architecture-2 | carried | §0.1 item 1; REQ-ARCH-1008 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X1r4-003 | architecture-2 | carried | §0.1 item 1 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X1r5-001 | architecture-2 | carried | §0.1 item 1 (X1r5 identifier checks) | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X1r5-002 | architecture-2 | carried | §0.1 item 1 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X1r5-003 | architecture-2 | partly carried | X1r4 precedence cited, not X1r5's (L21) | [FND-O2-014](#fnd-o2-014), [FND-O2-112](#fnd-o2-112) | O3 (carry the missing part the lens names; fold FND-O2-014, FND-O2-112); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X2-001 | architecture-2 | carried | §14.1 S-a; REQ-ARCH-801, -802, -919 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X2-002 | architecture-2 | carried | REQ-ARCH-803, -804, -927 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X2-003 | architecture-2 | carried | REQ-ARCH-805, -921; ADR-15 | — | O4 (readiness); O6 (build round 2) |
| FND-X2-004 | architecture-2 | partly carried | REQ-ARCH-807, -922; REQ-EVAL-214 residue (L1) | [FND-O2-008](#fnd-o2-008), [FND-O2-014](#fnd-o2-014) | O3 (carry the missing part the lens names; fold FND-O2-008, FND-O2-014); O4 (readiness); O6 (build round 2) |
| FND-X2-005 | architecture-2 | carried | ADR-18, ADR-19; REQ-ARCH-810; §14.1 S-e | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X2-006 | architecture-2 | carried | REQ-ARCH-812, -813; §10.1 | — | O4 (readiness); O6 (build round 2) |
| FND-X2-007 | architecture-2 | carried | REQ-ARCH-814, -920; ADR-12 | — | O4 (readiness); O6 (build round 2) |
| FND-X2-008 | architecture-2 | carried | REQ-ARCH-816, -931; ADR-25 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X2-009 | architecture-2 | partly carried | REQ-ARCH-818, -923; contradicted by REQ-OBS-129 (L2) | [FND-O2-011](#fnd-o2-011) | O3 (carry the missing part the lens names; fold FND-O2-011); O4 (readiness); O6 (build round 2) |
| FND-X2-010 | architecture-2 | carried | REQ-ARCH-819, -926; ADR-20 | — | O4 (readiness); O6 (build round 2) |
| FND-X2-011 | architecture-2 | carried | REQ-ARCH-822, -925 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X2-012 | architecture-2 | carried | REQ-ARCH-823, -924 | — | O4 (readiness); O6 (build round 2) |
| FND-X2-013 | architecture-2 | carried | §2.5 | — | O4 (readiness); O6 (build round 2) |
| FND-X2-014 | architecture-2 | partly carried | SR-12 done; S-h envelope absent (L15) | [FND-O2-108](#fnd-o2-108) | O3 (carry the missing part the lens names; fold FND-O2-108); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-X3-001 | architecture-2 | carried | §2.2, §2.3 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X3-002 | architecture-2 | carried | §2.6; ADR-06; REQ-ARCH-903 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X3-003 | architecture-2 | carried | §2.9; REQ-ARCH-905, -906 | — | O4 (readiness); O6 (hand-off) |
| FND-X3-004 | architecture-2 | carried | Appendix B.3 (some affected rows unrevised: L1, L2, L8) | [FND-O2-007](#fnd-o2-007), [FND-O2-008](#fnd-o2-008), [FND-O2-011](#fnd-o2-011) | O3 (fold FND-O2-007, FND-O2-008, FND-O2-011); O4 (readiness); O6 (hand-off) |
| FND-X3-005 | architecture-2 | partly carried | §14.1; S-h envelope missing (L15) | [FND-O2-014](#fnd-o2-014), [FND-O2-108](#fnd-o2-108) | O3 (carry the missing part the lens names; fold FND-O2-014, FND-O2-108); O4 (readiness); O6 (build round 1) |
| FND-X3-006 | architecture-2 | carried | §14.2 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O6 (hand-off) |
| FND-X3-007 | architecture-2 | carried | REQ-ARCH-912; ADR-21 | — | O4 (readiness); O6 (build round 2) |
| FND-X3-008 | architecture-2 | carried | §16.2; ADR-02 to ADR-07 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-X3-009 | architecture-2 | carried | §16.1 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-X3-010 | architecture-2 | carried | SR-01; §2.10; Appendix B.1 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-X3-011 | architecture-2 | carried | §3.11 (superseded by X4's count) | — | O4 (readiness); O6 (hand-off) |
| FND-X3r1-001 | architecture-2 | carried | REQ-ARCH-1001, -1002; Q-22 decided | — | O4 (readiness); O6 (hand-off) |
| FND-X3r1-003 | architecture-2 | carried | SR-01; REQ-ARCH-1003 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-X3r1-004 | architecture-2 | carried | moot after Q-22; SR-01 | [FND-O2-014](#fnd-o2-014) | O3 (fold FND-O2-014); O4 (readiness); O6 (hand-off) |
| FND-X3r1-005 | architecture-2 | carried | Appendix B.3, CR-42 to CR-47 | — | O4 (readiness); O6 (hand-off) |
| FND-X3r1-006 | architecture-2 | carried | §2.10; REQ-ARCH-1004 (by pointer) | — | O4 (readiness); O6 (hand-off) |
| FND-X3r1-007 | architecture-2 | not carried, need not carry | provenance corrections stay with X3r1 | — | O4 (readiness); O6 (hand-off) |
| FND-X3r1-008 | architecture-2 | carried | SR-09; REQ-ARCH-1007; §10.3; ADR-10 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-X3r1-009 | architecture-2 | carried | REQ-ARCH-1009; ADR-11; §2.6; ADR-24 | — | O4 (readiness); O6 (build round 1) |
| FND-X3r1-010 | architecture-2 | not carried, need not carry | acceptance record | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-A1-010 | confidentiality | not carried, must carry | REQ-SCOPE-308 (`:4539`) and `:1440` repeat the fingerprint (L3). No landscape addendum yet. It is absent from G.1 as expected, because it was routed straight to O2. | [FND-O2-122](#fnd-o2-122) | O3 (carry the row's content, which the lens says the specification must carry; fold FND-O2-122); Next landscape revision (coordinator: the landscape §3.3 addendum, per confidentiality L3) |
| FND-A4-001 | confidentiality | carried | #req-req-scope-301 and #req-req-scope-300 (§13.7); #req-req-arch-917 (§4.1); the LV-11 census with a missing-binder mutant (`:853`); G.1 `:7667`. Clean for confidentiality. | — | O4 (readiness); O6 (build round 1) |
| FND-A4-002 | confidentiality | out of lens (positioning) | G.1 `:7668` reports it as partly carried (§1.3 `:346`). Clean for confidentiality. | — | O3 (check it for the positioning lens's concern: the confidentiality lens marked it out of lens and the positioning lens was not routed it); O4 (readiness); O6 (hand-off) |
| OBS-002 | confidentiality | carried; locators partly unresolvable | Front matter `:12-17`, §15.1, standards-delta.md/.csv: 205 rows = 191 + 4 + 10 dispositions. All 75 tracked captures match SHA256SUMS. Most changelog locators are gitignored (L8). The captures sweep clean. | [FND-O2-119](#fnd-o2-119) | O3 (fold FND-O2-119); O6 (event-driven re-checks at each round's release-fact reads) |
| OBS-003 | confidentiality | carried | §15.1 `:4621`; G.2 `:8291`; standards-delta.md. The NR-003..006 and NR-010 captures and the conventions captures are tracked and verified. The pin table adopted by reference (§0.1 item 6) predates the schema that SR-18 relies on, so O3 may re-date it. | — | O3 (optional, per the lens: re-date the §0.1 item 6 pin table, which predates the schema SR-18 relies on); O6 (adapter negotiation fixtures) |
| FND-K7-003 | dx-library | carried | §4.2 REQ-KRN-208, -214; §4.3 -213; §11.5 REQ-PLAT-727 | — | O4 (readiness); O6 (hand-off) |
| FND-K7-009 | dx-library | carried | §4.2 REQ-KRN-215; REQ-SCOPE-304 | — | O4 (readiness); O6 (build round 1) |
| FND-K7-010 | dx-library | not carried, need not carry | Cordis not adopted (Q22-2 A); readout only | [FND-O2-131](#fnd-o2-131) | O3 (fold FND-O2-131); O4 (readiness); O6 (build round 1) |
| FND-K7-011 | dx-library | not carried, need not carry | §1.5 non-goal (G1-6); OBS-K7-001 is positioning's | [FND-O2-131](#fnd-o2-131) | O3 (fold FND-O2-131); O4 (readiness); O6 (build round 1) |
| FND-K7-013 | dx-library | partly carried | REQ-KRN-221–223, -227; LV-09 and kit scope (L3, L4) | [FND-O2-027](#fnd-o2-027), [FND-O2-069](#fnd-o2-069) | O3 (carry the missing part the lens names; fold FND-O2-027, FND-O2-069); O4 (readiness); O6 (build round 1) |
| FND-K7-014 | dx-library | carried | REQ-KRN-224; §2.4 inv. 8; REQ-SCOPE-301 | — | O4 (readiness); O6 (build round 1) |
| FND-K7-019 | dx-library | carried | B.3 CR-08; REQ-KRN-132; REQ-DX-304 | — | O4 (readiness); O6 (build round 1) |
| FND-L1-006 | dx-library | not carried, need not carry | OBS-L3-003 target inventory; REQ-ARCH-1110 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-L1-015 | dx-library | carried | §13.1 REQ-PLAT-106 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-L1-018 | dx-library | carried | REQ-PLAT-107; ADR-02 | — | O4 (readiness); O6 (build round 1) |
| FND-L1-019 | dx-library | carried | §7.1; REQ-PLAT-107–110; REQ-SEC-419 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-L1-020 | dx-library | not carried, need not carry | Bun not required (REQ-PLAT-104); R-13 | — | O4 (readiness); O6 (build round 2) |
| FND-L1-021 | dx-library | carried | §13.1 L4293; REQ-PLAT-111, -606 | [FND-O2-016](#fnd-o2-016), related [FND-O2-134](#fnd-o2-134) | O3 (fold FND-O2-016; consider related FND-O2-134); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-L1-022 | dx-library | partly carried | LGPL part carried; neutrality only generic in R-13 | — | O3 (carry the missing part the lens names); O4 (readiness); O6 (build round 2) |
| FND-L1-023 | dx-library | carried | §16.2 Q-3; §16.1 T9; ADR-02 | [FND-O2-016](#fnd-o2-016) | O3 (fold FND-O2-016); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-L2-001 | dx-library | carried | §11.5 REQ-PLAT-700 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-L2-002 | dx-library | carried | §11.5 REQ-PLAT-702 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-L2-003 | dx-library | carried | §11.5 REQ-PLAT-706 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-L2-004 | dx-library | carried | §11.5 REQ-PLAT-717 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-L2-005 | dx-library | carried | §11.5 REQ-PLAT-721 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-L2-006 | dx-library | carried | §11.5 REQ-PLAT-724 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-L2-007 | dx-library | carried | §11.5 REQ-PLAT-716 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-L2-008 | dx-library | carried | §11.5 REQ-PLAT-727 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-L4-001 | dx-library | carried | §13.3 REQ-PLAT-600, -601 | [FND-O2-016](#fnd-o2-016), [FND-O2-131](#fnd-o2-131) | O3 (fold FND-O2-016, FND-O2-131); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-L4-002 | dx-library | carried | REQ-PLAT-605; REQ-PLAT-200 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-L4-003 | dx-library | carried | REQ-PLAT-606; REQ-PLAT-111 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-L4-004 | dx-library | carried | §13.6 REQ-PLAT-607 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-L4-005 | dx-library | carried | REQ-PLAT-608, -611; REQ-DX-167 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-L4-006 | dx-library | carried | ADR-13; REQ-DX-604; REQ-PLAT-613 (tier per L11) | [FND-O2-131](#fnd-o2-131) | O3 (fold FND-O2-131); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-L4-007 | dx-library | carried | REQ-PLAT-616–618 | [FND-O2-016](#fnd-o2-016), [FND-O2-131](#fnd-o2-131) | O3 (fold FND-O2-016, FND-O2-131); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-L4-008 | dx-library | carried | REQ-PLAT-624 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-L4-009 | dx-library | partly carried | §13.3 and REQ-PLAT-623; the Heniokhos Systems lead is not named | [FND-O2-016](#fnd-o2-016), [FND-O2-131](#fnd-o2-131) | O3 (carry the missing part the lens names; fold FND-O2-016, FND-O2-131); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-L4-010 | dx-library | carried | REQ-PLAT-602, -603 | [FND-O2-016](#fnd-o2-016), [FND-O2-131](#fnd-o2-131) | O3 (fold FND-O2-016, FND-O2-131); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-L4-012 | dx-library | carried | B.3 CR-32; REQ-PLAT-614 | [FND-O2-131](#fnd-o2-131) | O3 (fold FND-O2-131); O4 (readiness); O6 (hand-off) |
| FND-L4-013 | dx-library | carried | REQ-PLAT-620; REQ-ARCH-811; ADR-32 | [FND-O2-016](#fnd-o2-016) | O3 (fold FND-O2-016); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-T2-001 | dx-library | carried | REQ-OBS-202, -208, -210; REQ-RUN-460 | [FND-O2-016](#fnd-o2-016) | O3 (fold FND-O2-016); O4 (readiness); O6 (build round 2) |
| FND-T2-002 | dx-library | partly carried | REQ-OBS-200, -209; seam methods not enumerated (L6) | [FND-O2-094](#fnd-o2-094) | O3 (carry the missing part the lens names; fold FND-O2-094); O4 (readiness); O6 (build round 2) |
| FND-T2-003 | dx-library | carried | REQ-OBS-218; REQ-DX-410 | — | O4 (readiness); O6 (build round 2) |
| FND-T2-004 | dx-library | carried | REQ-OBS-206; REQ-DX-415, -416 | [FND-O2-016](#fnd-o2-016) | O3 (fold FND-O2-016); O4 (readiness); O6 (build round 2) |
| FND-T2-005 | dx-library | carried | REQ-OBS-224, -225 | — | O4 (readiness); O6 (build round 2) |
| FND-T2-006 | dx-library | carried | REQ-OBS-222, -223 | [FND-O2-016](#fnd-o2-016) | O3 (fold FND-O2-016); O4 (readiness); O6 (build round 2) |
| FND-T2-008 | dx-library | carried | REQ-PLAT-429; REQ-DX-425 | [FND-O2-016](#fnd-o2-016) | O3 (fold FND-O2-016); O4 (readiness); O6 (build round 2) |
| FND-U1-007 | dx-library | carried | B.3 CR-45; REQ-DX-123, -157 (L15) | [FND-O2-133](#fnd-o2-133) | O3 (fold FND-O2-133); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-U1-010 | dx-library | carried | §2.2; REQ-DX-111, -112 | — | O4 (readiness); O6 (hand-off) |
| FND-U1-011 | dx-library | partly carried | REQ-DX-103, -104, -150; graph mismatch (L5) | [FND-O2-028](#fnd-o2-028) | O3 (carry the missing part the lens names; fold FND-O2-028); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-U1-015 | dx-library | carried | B.3 CR-46; §2.2 | [FND-O2-131](#fnd-o2-131) | O3 (fold FND-O2-131); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-U2-001 | dx-library | partly carried | REQ-DX-300–302; methods missing (L6) | [FND-O2-094](#fnd-o2-094) | O3 (carry the missing part the lens names; fold FND-O2-094); O4 (readiness); O6 (build round 1) |
| FND-U2-002 | dx-library | carried | REQ-DX-317–319, -537 | — | O4 (readiness); O6 (build round 1) |
| FND-U2-003 | dx-library | carried | REQ-DX-305, -307 (L12) | [FND-O2-020](#fnd-o2-020) | O3 (fold FND-O2-020); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-U2-004 | dx-library | carried | REQ-DX-315, -316; CR-20 | — | O4 (readiness); O6 (build round 1) |
| FND-U2-005 | dx-library | carried | REQ-DX-308, -309 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-U2-006 | dx-library | carried | REQ-DX-322–324; SR-18 | — | O4 (readiness); O6 (build round 2) |
| FND-U2-007 | dx-library | carried | REQ-DX-325; REQ-DX-534–536 | — | O4 (readiness); O6 (build round 2) |
| FND-U2-009 | dx-library | partly carried | REQ-DX-310, -313; no reference-client auth_changed flow | [FND-O2-131](#fnd-o2-131) | O3 (carry the missing part the lens names; fold FND-O2-131); O4 (readiness); O6 (build round 1) |
| FND-U2-010 | dx-library | partly carried | REQ-DX-327 omits rubric; only REQ-HST-326 (C2) has it | — | O3 (carry the missing part the lens names); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-U3-001 | dx-library | carried | REQ-DX-400, -401 | — | O4 (readiness); O6 (build round 2) |
| FND-U3-002 | dx-library | carried | REQ-DX-422, -423 | [FND-O2-016](#fnd-o2-016) | O3 (fold FND-O2-016); O4 (readiness); O6 (build round 2) |
| FND-U3-003 | dx-library | carried | REQ-DX-424 | — | O4 (readiness); O6 (build round 2) |
| FND-U3-004 | dx-library | carried | REQ-DX-426 | — | O4 (readiness); O6 (build round 2) |
| FND-U3-005 | dx-library | carried | REQ-DX-409, -427, -428 | [FND-O2-131](#fnd-o2-131) | O3 (fold FND-O2-131); O4 (readiness); O6 (build round 2) |
| FND-U3-006 | dx-library | carried | REQ-DX-403 | [FND-O2-016](#fnd-o2-016), [FND-O2-131](#fnd-o2-131) | O3 (fold FND-O2-016, FND-O2-131); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-U3-007 | dx-library | carried | REQ-DX-415–417 | — | O4 (readiness); O6 (build round 2) |
| FND-U3-008 | dx-library | carried | REQ-DX-404–408, -410, -412–414 | [FND-O2-016](#fnd-o2-016), [FND-O2-131](#fnd-o2-131) | O3 (fold FND-O2-016, FND-O2-131); O4 (readiness); O6 (build round 2) |
| FND-U3-009 | dx-library | carried | REQ-DX-431, -432, -436 | [FND-O2-016](#fnd-o2-016), [FND-O2-131](#fnd-o2-131) | O3 (fold FND-O2-016, FND-O2-131); O4 (readiness); O6 (build round 2) |
| FND-U3-010 | dx-library | carried | REQ-DX-435 | — | O4 (readiness); O6 (build round 2) |
| FND-U3-012 | dx-library | partly carried | REQ-OBS-218, REQ-DX-410; drafts named only in REQ-DX-518 (C2) | [FND-O2-131](#fnd-o2-131) | O3 (carry the missing part the lens names; fold FND-O2-131); O4 (readiness); O6 (build round 2) |
| FND-U3-013 | dx-library | carried | REQ-DX-434, -537 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-U4-001 | dx-library | carried | REQ-DX-200, -208; ADR-13 | — | O4 (readiness); O6 (build round 1) |
| FND-U4-002 | dx-library | carried | B.3 CR-47; ADR-31 | [FND-O2-131](#fnd-o2-131) | O3 (fold FND-O2-131); O4 (readiness); O6 (build round 2) |
| FND-U4-006 | dx-library | carried | REQ-DX-210, -212 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-U4-007 | dx-library | carried | REQ-DX-244; reserved-values.csv | — | O4 (readiness); O6 (build round 1) |
| FND-U4-008 | dx-library | carried | REQ-DX-246, -261, -270 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-U4-009 | dx-library | carried | REQ-DX-231, -232 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-U4-016 | dx-library | carried | SR-08; REQ-SEC-219; REQ-ARCH-1403 | related [FND-O2-109](#fnd-o2-109) | O3 (consider related FND-O2-109); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-U5-001 | dx-library | carried | REQ-DX-504, -505, -514, -532, -533 | [FND-O2-016](#fnd-o2-016), [FND-O2-131](#fnd-o2-131) | O3 (fold FND-O2-016, FND-O2-131); O4 (readiness); O6 (build round 3) |
| FND-U5-002 | dx-library | carried | REQ-DX-538, -541 | — | O4 (readiness); O6 (build round 2) |
| FND-U5-003 | dx-library | carried | REQ-DX-539, -540 | — | O4 (readiness); O6 (build round 2) |
| FND-U5-004 | dx-library | carried | REQ-DX-534–536 | [FND-O2-016](#fnd-o2-016) | O3 (fold FND-O2-016); O4 (readiness); O6 (build round 2) |
| FND-U5-005 | dx-library | carried | REQ-DX-503, -531 | [FND-O2-016](#fnd-o2-016), [FND-O2-131](#fnd-o2-131) | O3 (fold FND-O2-016, FND-O2-131); O4 (readiness); O6 (build round 3) |
| FND-U5-006 | dx-library | carried | REQ-DX-542 | [FND-O2-016](#fnd-o2-016) | O3 (fold FND-O2-016); O4 (readiness); O6 (build round 2) |
| FND-U6-001 | dx-library | partly carried | REQ-DX-600; census not named (L8) | [FND-O2-022](#fnd-o2-022) | O3 (carry the missing part the lens names; fold FND-O2-022); O4 (readiness); O6 (build round 1) |
| FND-U6-002 | dx-library | carried | REQ-DX-621, -625 | — | O4 (readiness); O6 (build round 1) |
| FND-U6-003 | dx-library | carried | REQ-DX-615–617 | — | O4 (readiness); O6 (build round 1) |
| FND-U6-004 | dx-library | carried | REQ-DX-612; REQ-KRN-728–731 | — | O4 (readiness); O6 (build round 1) |
| FND-U6r1-001 | dx-library | not carried, must carry | no responsibility-to-oracle join (L2, L8) | [FND-O2-022](#fnd-o2-022), [FND-O2-026](#fnd-o2-026), [FND-O2-131](#fnd-o2-131) | O3 (carry the row's content, which the lens says the specification must carry; fold FND-O2-022, FND-O2-026, FND-O2-131); O4 (readiness); O6 (build round 2) |
| FND-U6r1-002 | dx-library | partly carried | §5.4 and REQ-EVAL-320 tiers; DOC-129–136 absent | — | O3 (carry the missing part the lens names); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-U6r1-003 | dx-library | partly carried | REQ-SCOPE-205, REQ-KRN-707; recipe name rule absent | [FND-O2-131](#fnd-o2-131), related [FND-O2-132](#fnd-o2-132) | O3 (carry the missing part the lens names; fold FND-O2-131; consider related FND-O2-132); O4 (readiness); O6 (build round 2) |
| FND-U6r2-001 | dx-library | partly carried | REQ-KRN-431, -432; per-family docs absent | [FND-O2-131](#fnd-o2-131) | O3 (carry the missing part the lens names; fold FND-O2-131); O4 (readiness); O6 (build round 2) |
| FND-U6r2-002 | dx-library | partly carried | REQ-KRN-553, ADR-28; edit action binding absent | — | O3 (carry the missing part the lens names); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| OBS-K7-001 | dx-library | out of lens | positioning | — | O3 (check it for the positioning lens's concern: the dx-library lens marked it out of lens and the positioning lens was not routed it); a bounded read-only network-read unit before O5 (coordinator decision, proposed §Q row O2-Q1: forge-licence and sync-mechanism reads at pinned SHAs), else O5 (operator: present the blocked claims as unverified) |
| FND-E1-004 | evaluation | carried | #s11-2 (3466); D.1 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-E1-006 | evaluation | carried | REQ-EVAL-124; REQ-DX-327 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-E2-003 | evaluation | carried | REQ-EVAL-220/-221/-223; ADR-21 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-E2-006 | evaluation | carried | REQ-EVAL-231, -409 (see L12) | [FND-O2-046](#fnd-o2-046) | O3 (fold FND-O2-046); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-E2-010 | evaluation | carried | REQ-EVAL-204/-217/-253; §5.3 (L18) | [FND-O2-050](#fnd-o2-050) | O3 (fold FND-O2-050); O4 (readiness); O6 (build round 2) |
| FND-E2-013 | evaluation | carried | REQ-EVAL-208, -204 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-E2-014 | evaluation | carried | REQ-EVAL-214/-240/-241 | — | O4 (readiness); O6 (build round 2) |
| FND-E2-016 | evaluation | carried | superseded by Q-50 addendum; §3.9, §11.3 (L17) | [FND-O2-017](#fnd-o2-017) | O3 (fold FND-O2-017); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-E3-001 | evaluation | carried | REQ-EVAL-311/-303/-208 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-E3-002 | evaluation | carried | REQ-EVAL-301/-325; ADR-20 | — | O4 (readiness); O6 (build round 2) |
| FND-E3-003 | evaluation | partly carried | REQ-EVAL-306/-532; REQ-ARCH-108 and D.1 contradict (L4) | [FND-O2-017](#fnd-o2-017), [FND-O2-038](#fnd-o2-038) | O3 (carry the missing part the lens names; fold FND-O2-017, FND-O2-038); O4 (readiness); O6 (build round 1) |
| FND-E3-005 | evaluation | carried | REQ-EVAL-309 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-E3-006 | evaluation | partly carried | REQ-EVAL-324 unconditional; H3 condition missing (L10) | [FND-O2-044](#fnd-o2-044) | O3 (carry the missing part the lens names; fold FND-O2-044); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-E3-007 | evaluation | carried | REQ-EVAL-312; CR-36 | — | O4 (readiness); O6 (build round 2) |
| FND-E3-008 | evaluation | carried | REQ-EVAL-313/-314; §11.5; ADR-27 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-E3-009 | evaluation | partly carried | REQ-EVAL-317; "never on budget efficiency" missing (L8) | [FND-O2-042](#fnd-o2-042) | O3 (carry the missing part the lens names; fold FND-O2-042); O4 (readiness); O6 (build round 2) |
| FND-E3-011 | evaluation | partly carried | G.1 note only; the ceiling constraint is not in §3.9 or S-l (L7) | [FND-O2-041](#fnd-o2-041), [FND-O2-051](#fnd-o2-051) | O3 (carry the missing part the lens names; fold FND-O2-041, FND-O2-051); O4 (readiness); O6 (build round 2) |
| FND-E3-012 | evaluation | partly carried | §11.2 boundary; E5 rows in `improve` (L5, L21) | [FND-O2-039](#fnd-o2-039), [FND-O2-052](#fnd-o2-052) | O3 (carry the missing part the lens names; fold FND-O2-039, FND-O2-052); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-E3-014 | evaluation | carried | CR-36 (§5.3); REQ-EVAL-312 | — | O4 (readiness); O6 (hand-off) |
| FND-E3-015 | evaluation | not carried, must carry | (b) and (c) contradicted by REQ-EVAL-317/-324; (a) the exporter fixture is absent | [FND-O2-042](#fnd-o2-042), [FND-O2-044](#fnd-o2-044) | O3 (carry the row's content, which the lens says the specification must carry; fold FND-O2-042, FND-O2-044); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-E4-009 | evaluation | partly carried | §11.3; REQ-EVAL-519; REQ-EVAL-243 conflicts (L2) | [FND-O2-037](#fnd-o2-037) | O3 (carry the missing part the lens names; fold FND-O2-037); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-E4-010 | evaluation | carried | REQ-EVAL-501/-509/-510; REQ-ARCH-228 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-E4-011 | evaluation | partly carried | REQ-EVAL-530/-533/-112/-121; no schema for vote thresholds, ties or rounding | — | O3 (carry the missing part the lens names); O4 (readiness); O6 (build round 2) |
| FND-E5-001 | evaluation | carried | REQ-EVAL-403/-400/-507 | [FND-O2-017](#fnd-o2-017) | O3 (fold FND-O2-017); O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-E5-002 | evaluation | carried | REQ-EVAL-413/-414/-417 (C2; L5) | [FND-O2-017](#fnd-o2-017), [FND-O2-039](#fnd-o2-039) | O3 (fold FND-O2-017, FND-O2-039); O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-E5-003 | evaluation | carried | REQ-EVAL-400 | [FND-O2-017](#fnd-o2-017) | O3 (fold FND-O2-017); O4 (readiness); O6 (build round 3) |
| FND-E5-004 | evaluation | carried | REQ-EVAL-405, -407 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-E5-005 | evaluation | carried | REQ-EVAL-409/-410; REQ-IMP-311/-217/-219 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-E5-006 | evaluation | carried | REQ-EVAL-415/-416/-420 | [FND-O2-017](#fnd-o2-017) | O3 (fold FND-O2-017); O4 (readiness); O6 (build round 3) |
| FND-E5-007 | evaluation | carried | REQ-EVAL-421/-307/-515 | — | O4 (readiness); O6 (build round 2) |
| FND-E5-008 | evaluation | carried | REQ-EVAL-525/-423/-424/-427; REQ-IMP-221 | [FND-O2-017](#fnd-o2-017) | O3 (fold FND-O2-017); O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-E5-010 | evaluation | carried | CR-33; X1:516–519 (naming, L15) | [FND-O2-049](#fnd-o2-049) | O3 (fold FND-O2-049); O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-E5-011 | evaluation | partly carried | the rule is at REQ-EVAL-507/-423; the worked example is not restated, which is acceptable | — | O3 (carry the missing part the lens names); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-I1-001 | evaluation | carried | REQ-IMP-108/-100/-124 | — | O4 (readiness); O6 (hand-off) |
| FND-I1-002 | evaluation | carried | REQ-POS-1106; REQ-IMP-102 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-I1-003 | evaluation | carried | REQ-IMP-115/-116/-134; REQ-EVAL-203 | [FND-O2-017](#fnd-o2-017) | O3 (fold FND-O2-017); O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-I1-004 | evaluation | carried | REQ-IMP-115/-117; REQ-EVAL-422/-525; REQ-ARCH-1207 (L13) | [FND-O2-047](#fnd-o2-047) | O3 (fold FND-O2-047); O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-I1-005 | evaluation | carried | REQ-IMP-137/-108; REQ-EVAL-222 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-I1-007 | evaluation | carried | REQ-IMP-103 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-I1-008 | evaluation | carried | REQ-IMP-113/-114 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-I1-009 | evaluation | carried | REQ-IMP-100/-101/-125/-127 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-I1-010 | evaluation | carried | REQ-IMP-109/-111/-112; REQ-EVAL-237 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-I1-011 | evaluation | carried | REQ-IMP-117/-118 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-I1-012 | evaluation | carried | REQ-IMP-122/-121 | — | O4 (readiness); O6 (build round 3) |
| FND-I1-014 | evaluation | carried | CR-21, CR-41b; REQ-ARCH-1009 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-I1-015 | evaluation | carried | CR-22; REQ-ARCH-208 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-I2-001 | evaluation | carried | REQ-IMP-201/-205; REQ-PLAT-721/-722 (L14) | [FND-O2-048](#fnd-o2-048) | O3 (fold FND-O2-048); O4 (readiness); O5 (ratification or operator row); O6 (build round 4) |
| FND-I2-002 | evaluation | carried | REQ-IMP-211/-212/-213/-216/-217/-221/-223 | [FND-O2-017](#fnd-o2-017) | O3 (fold FND-O2-017); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-I2-003 | evaluation | not carried, need not carry | no spec claim rests on it; it stays with X5 (G.3 I2 row) | — | O4 (readiness); O6 (build round 2) |
| FND-I2-005 | evaluation | carried | REQ-IMP-207–210; REQ-PLAT-723; REQ-POS-1106 | [FND-O2-017](#fnd-o2-017) | O3 (fold FND-O2-017); O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-I2-007 | evaluation | carried | REQ-ARCH-224; REQ-IMP-315/-117/-118 | [FND-O2-017](#fnd-o2-017) | O3 (fold FND-O2-017); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-I3-001 | evaluation | carried | REQ-IMP-300/-302/-304; REQ-ARCH-227 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-I3-002 | evaluation | carried | REQ-IMP-305, -303 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-I3-003 | evaluation | carried | REQ-IMP-307–310 | [FND-O2-017](#fnd-o2-017) | O3 (fold FND-O2-017); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-I3-004 | evaluation | carried | REQ-IMP-314 (C1), -315 (C2) | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-I3-005 | evaluation | carried | REQ-IMP-311, -312 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-A2-001 | mvp-realism | out of lens | positioning; carried §9.7/§12.4, REQ-SCOPE-202 | — | O3 (check it for the positioning lens's concern: the mvp-realism lens marked it out of lens and the positioning lens was not routed it); O4 (readiness); O6 (build round 2) |
| FND-L7-001 | mvp-realism | carried | §4.4 bullets; REQ-PLAT-400/-402 (G.1 anchor wrong, L12) | [FND-O2-018](#fnd-o2-018) | O3 (fold FND-O2-018); O4 (readiness); O6 (build round 2) |
| FND-L7-002 | mvp-realism | carried | §4.4 REQ-PLAT-406/-407/-408 | — | O4 (readiness); O6 (build round 1) |
| FND-L7-003 | mvp-realism | carried | §4.4; REQ-PLAT-419 | — | O4 (readiness); O6 (build round 1) |
| FND-L7-004 | mvp-realism | carried | REQ-PLAT-411, -422, -425 (G.1 label wrong) | [FND-O2-018](#fnd-o2-018) | O3 (fold FND-O2-018); O4 (readiness); O6 (build round 1) |
| FND-L7-005 | mvp-realism | partly carried | REQ-PLAT-418, REQ-SCOPE-208; baseline and durability/cost paths unstated | [FND-O2-018](#fnd-o2-018) | O3 (carry the missing part the lens names; fold FND-O2-018); O4 (readiness); O6 (build round 1) |
| FND-L7-006 | mvp-realism | not carried, need not carry | inventory fact about L7's tables | — | O4 (readiness); O6 (hand-off) |
| FND-L7-008 | mvp-realism | carried | B.3 CR-27; §11.4 tier line omits the C1 fixtures | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 3/4) |
| FND-L7-009 | mvp-realism | carried | §3.11; REQ-PLAT-426; G.2 | [FND-O2-018](#fnd-o2-018) | O3 (fold FND-O2-018); O4 (readiness); O6 (build round 2) |
| FND-O1-001 | mvp-realism | out of lens | architecture-1; carried §9.3 REQ-ARCH-1400 | — | O3 (check it for the architecture-1 lens's concern: the mvp-realism lens marked it out of lens and the architecture-1 lens was not routed it); O6 (build round 1 tools: REQ-ARCH-1400, the schema lint warns on oneOf branch-local type constraints and recommends root-level properties) |
| FND-O1-002 | mvp-realism | out of lens | architecture-2; carried §9.7 REQ-ARCH-1401 | related [FND-O2-103](#fnd-o2-103) | O3 (check it for the architecture-2 lens's concern: the mvp-realism lens marked it out of lens and the architecture-2 lens was not routed it; consider related FND-O2-103); O6 (build round 2: REQ-ARCH-1401 on the generic ACP client and the ACP agent role) |
| FND-O1-003 | mvp-realism | out of lens | architecture-2; carried §11.1 REQ-ARCH-1402 | related [FND-O2-105](#fnd-o2-105) | O3 (check it for the architecture-2 lens's concern: the mvp-realism lens marked it out of lens and the architecture-2 lens was not routed it; consider related FND-O2-105); O6 (build round 2 exporter conformance at heniochos/otel-genai@2 pinned at e6658f14c9d9, REQ-ARCH-1402) |
| FND-O1-004 | mvp-realism | out of lens | dx-library; carried §12.3 l.3981 | — | O3 (check it for the dx-library lens's concern: the mvp-realism lens marked it out of lens and the dx-library lens was not routed it); O6 (build round 2 web: the optional AG-UI profile prefers REASONING_* events) |
| FND-O1-005 | mvp-realism | out of lens | dx-library; carried §13.1 | related [FND-O2-134](#fnd-o2-134) | O3 (check it for the dx-library lens's concern: the mvp-realism lens marked it out of lens and the dx-library lens was not routed it; consider related FND-O2-134); O6 (build round 2 Bun conformance maps the Q-47 exception onto per-version exclusions with the recorded review) |
| FND-O1-006 | mvp-realism | out of lens | security; carried §8.1 REQ-ARCH-1403 | related [FND-O2-109](#fnd-o2-109) | O3 (check it for the security lens's concern: the mvp-realism lens marked it out of lens and the security lens was not routed it; consider related FND-O2-109); O6 (build round 1 schema generation fixes the spelling, REQ-ARCH-1403) |
| FND-O1-009 | mvp-realism | out of lens | security; carried §8.2 SR-06 | related [FND-O2-080](#fnd-o2-080) | O3 (check it for the security lens's concern: the mvp-realism lens marked it out of lens and the security lens was not routed it; consider related FND-O2-080); O6 (build round 3 negatives) |
| FND-O1-010 | mvp-realism | out of lens | architecture-1; carried B.3 CR-05b | related [FND-O2-010](#fnd-o2-010) | O3 (check it for the architecture-1 lens's concern: the mvp-realism lens marked it out of lens and the architecture-1 lens was not routed it; consider related FND-O2-010); O6 (build round 2 subagents fixture) |
| FND-O1-012 | mvp-realism | partly carried | (b) still wrong in B.4; (d) G.1 still says "confirmed"; (f) see L3 | [FND-O2-001](#fnd-o2-001), [FND-O2-054](#fnd-o2-054), related [FND-O2-026](#fnd-o2-026), related [FND-O2-131](#fnd-o2-131) | O3 (carry the missing part the lens names; fold FND-O2-001, FND-O2-054; consider related FND-O2-026, FND-O2-131); O4 (item 4 standalone contracts; item 2 owning-part and hook completeness); O5 (O1-Q1 and O1-Q4 with corrected arithmetic); O6 (the 89 unconfirmed SR-20 tiers per ticket) |
| FND-X4-001 | mvp-realism | carried | §0.2, §3.1, dag-check-o1.txt | — | O4 (readiness); O6 (hand-off) |
| FND-X4-002 | mvp-realism | partly carried | §3.2; fixed rows absent; 946-row band not derived (L2) | [FND-O2-054](#fnd-o2-054) | O3 (carry the missing part the lens names; fold FND-O2-054); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-X4-003 | mvp-realism | carried | §7.1 SR-05; execution realism L7 | [FND-O2-058](#fnd-o2-058) | O3 (fold FND-O2-058); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-X4-004 | mvp-realism | carried | §3.1 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-X4-005 | mvp-realism | carried | §3.4, §3.5, §3.8; budget gaps L10 | [FND-O2-061](#fnd-o2-061) | O3 (fold FND-O2-061); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-X4-006 | mvp-realism | carried | §8.2 REQ-ARCH-1206; cryptography to security | — | O4 (readiness); O6 (build round 3) |
| FND-X4-007 | mvp-realism | carried | §3.10, §11.4 REQ-ARCH-1207 (round 3 per Q-50) | — | O4 (readiness); O6 (build round 2) |
| FND-X4-008 | mvp-realism | carried | §7.1 E2B only; B.1 Q-51 | — | O4 (readiness); O6 (hand-off) |
| FND-X4-009 | mvp-realism | carried | §7.1 REQ-SEC-103 revised; full clause unobservable (L7) | [FND-O2-058](#fnd-o2-058) | O3 (fold FND-O2-058); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-X4-010 | mvp-realism | partly carried | SR-11 records it; the sizing claim is unsupported (L2, L3) | [FND-O2-001](#fnd-o2-001), [FND-O2-054](#fnd-o2-054) | O3 (carry the missing part the lens names; fold FND-O2-001, FND-O2-054); O4 (readiness); O6 (hand-off) |
| FND-X4-012 | mvp-realism | partly carried | SR-03; LV-12 binding (L6); release rows (L4, L9) | [FND-O2-055](#fnd-o2-055), [FND-O2-057](#fnd-o2-057), [FND-O2-060](#fnd-o2-060) | O3 (carry the missing part the lens names; fold FND-O2-055, FND-O2-057, FND-O2-060); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-X4r1-001 | mvp-realism | carried | §3.2; REQ-ARCH-1304 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-X4r1-002 | mvp-realism | carried | §3.3–§3.5; leg corrections adopted | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-X4r1-003 | mvp-realism | carried | §7.1 table; REQ-ARCH-1302/-1303 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-X4r1-005 | mvp-realism | not carried, need not carry | register qualification hygiene | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-X4r1-006 | mvp-realism | carried | §3.3, §3.4 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-X5-001 | mvp-realism | out of lens | positioning; carried front matter, §15.1 | related [FND-O2-114](#fnd-o2-114) | O3 (check it for the positioning lens's concern: the mvp-realism lens marked it out of lens and the positioning lens was not routed it; consider related FND-O2-114); O4 (readiness); O6 (hand-off) |
| FND-X5-002 | mvp-realism | carried | §11.1 SR-17 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-X5-003 | mvp-realism | out of lens | positioning; carried §15.1 | — | O3 (check it for the positioning lens's concern: the mvp-realism lens marked it out of lens and the positioning lens was not routed it); O4 (readiness); O6 (build round 1) |
| FND-X5-004 | mvp-realism | partly carried | Node §3.2/§13.1; the pnpm condition (g) is not restated | — | O3 (carry the missing part the lens names); O4 (readiness); O6 (build round 2) |
| FND-X5-005 | mvp-realism | carried | §3.7, R-12 (see L11) | [FND-O2-062](#fnd-o2-062) | O3 (fold FND-O2-062); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-X5-006 | mvp-realism | carried | §15.2 REQ-ARCH-1105 | — | O4 (readiness); O6 (build round 1) |
| FND-X5-007 | mvp-realism | out of lens | architecture-2; carried REQ-ARCH-1106 | — | O3 (check it for the architecture-2 lens's concern: the mvp-realism lens marked it out of lens and the architecture-2 lens was not routed it); O4 (readiness); O6 (hand-off) |
| FND-X5-008 | mvp-realism | out of lens | positioning; carried §1.3, R-02 | related [FND-O2-114](#fnd-o2-114) | O3 (check it for the positioning lens's concern: the mvp-realism lens marked it out of lens and the positioning lens was not routed it; consider related FND-O2-114); O4 (readiness); O6 (hand-off) |
| FND-X5-009 | mvp-realism | out of lens | architecture-1; carried §5.5 REQ-ARCH-1108 | — | O3 (check it for the architecture-1 lens's concern: the mvp-realism lens marked it out of lens and the architecture-1 lens was not routed it); O4 (readiness); O6 (hand-off) |
| FND-X5-010 | mvp-realism | out of lens | architecture-2; carried §9.7, REQ-ARCH-1106 | — | O3 (check it for the architecture-2 lens's concern: the mvp-realism lens marked it out of lens and the architecture-2 lens was not routed it); O4 (readiness); O6 (hand-off) |
| FND-X5-011 | mvp-realism | out of lens | positioning; carried §15.1 | related [FND-O2-113](#fnd-o2-113) | O3 (check it for the positioning lens's concern: the mvp-realism lens marked it out of lens and the positioning lens was not routed it; consider related FND-O2-113); O4 (readiness); O6 (hand-off) |
| FND-X5-012 | mvp-realism | carried | §15.2 R-01…R-18; REQ-ARCH-1109 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-X5-013 | mvp-realism | out of lens | positioning; process record | — | O3 (check it for the positioning lens's concern: the mvp-realism lens marked it out of lens and the positioning lens was not routed it); O4 (readiness); O6 (build round 2) |
| FND-X5-014 | mvp-realism | carried | §3.7 OBS-S1-003; §5.5 Inngest | — | O4 (readiness); O6 (hand-off) |
| FND-X5-015 | mvp-realism | out of lens | positioning; carried D.1 l.7455 | related [FND-O2-098](#fnd-o2-098) | O3 (check it for the positioning lens's concern: the mvp-realism lens marked it out of lens and the positioning lens was not routed it; consider related FND-O2-098); O4 (readiness); O6 (hand-off) |
| FND-X5-016 | mvp-realism | out of lens | positioning; partly carried R-13/R-14 | — | O3 (check it for the positioning lens's concern: the mvp-realism lens marked it out of lens and the positioning lens was not routed it); O4 (readiness); O6 (build round 2) |
| FND-X5-017 | mvp-realism | not carried, need not carry | obligation record kept in the registers | — | O4 (readiness); O6 (hand-off) |
| FND-X5-018 | mvp-realism | carried | front matter delta (REQ-ARCH-1100) | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-P1-007 | positioning | carried | §9.7 prose + REQ-POS-1001; REQ-POS-116 misplaced (L2) | [FND-O2-005](#fnd-o2-005), [FND-O2-019](#fnd-o2-019) | O3 (fold FND-O2-005, FND-O2-019); O4 (readiness); O6 (build round 2) |
| FND-P1-009 | positioning | carried | REQ-POS-105, -113 (§9.6; L2) | [FND-O2-005](#fnd-o2-005) | O3 (fold FND-O2-005); O4 (readiness); O6 (build round 2) |
| FND-P10-009 | positioning | carried | REQ-POS-1201 §10.2 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-P11-002 | positioning | not carried, need not carry | caution; no requirement rests on paper counts | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-P11-003 | positioning | not carried, need not carry | info; R-07 §15.2 | — | O4 (readiness); O6 (build round 1) |
| FND-P11-006 | positioning | carried | REQ-POS-1310 (belongs to §12.4; L2) | [FND-O2-005](#fnd-o2-005) | O3 (fold FND-O2-005); O4 (readiness); O6 (build round 2) |
| FND-P11-014 | positioning | not carried, need not carry | host-target fact; H.1 cline | — | O4 (readiness); O6 (build round 2) |
| FND-P11-016 | positioning | carried | REQ-POS-1300, -1304 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-P11-020 | positioning | carried | REQ-POS-1009 §10.1 | — | O4 (readiness); O6 (build round 2) |
| FND-P11-021 | positioning | carried | App. H.1 rows (G.1 wrong; L9) | [FND-O2-019](#fnd-o2-019) | O3 (fold FND-O2-019); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-P12-002 | positioning | carried | §1.1, §1.3 L4, REQ-POS-1400 | — | O4 (readiness); O6 (hand-off) |
| FND-P12-007 | positioning | carried | §1.3 table; REQ-POS-1400 | — | O4 (readiness); O6 (hand-off) |
| FND-P12-008 | positioning | partly carried | §1.3 rows; Codex L2 bar unstated | [FND-O2-019](#fnd-o2-019) | O3 (carry the missing part the lens names; fold FND-O2-019); O4 (readiness); O6 (hand-off) |
| FND-P12-009 | positioning | partly carried | §1.3 L4, H.2 Agno; recovery-limits lesson absent | — | O3 (carry the missing part the lens names); O4 (readiness); O6 (build round 2) |
| FND-P12-010 | positioning | partly carried | §1.3; "TS is scope" not stated (L5) | [FND-O2-019](#fnd-o2-019), [FND-O2-115](#fnd-o2-115) | O3 (carry the missing part the lens names; fold FND-O2-019, FND-O2-115); O4 (readiness); O6 (hand-off) |
| FND-P12-011 | positioning | carried | §1.1, spec:351, R-02 | — | O4 (readiness); O6 (hand-off) |
| FND-P12-012 | positioning | partly carried | only REQ-POS-1402 names P12 §5; no refresh (L1, L11) | [FND-O2-113](#fnd-o2-113), [FND-O2-118](#fnd-o2-118) | O3 (carry the missing part the lens names; fold FND-O2-113, FND-O2-118); O4 (readiness); O6 (hand-off) |
| FND-P12-013 | positioning | partly carried | REQ-POS-1400 TS clause; LB-08 narrowing absent | — | O3 (carry the missing part the lens names); O4 (readiness); O6 (hand-off) |
| FND-P12-014 | positioning | partly carried | §1.4 lacks a hosting layer row; ADR-33, REQ-HST-171 | [FND-O2-118](#fnd-o2-118) | O3 (carry the missing part the lens names; fold FND-O2-118); O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-P12-015 | positioning | partly carried | App. H; P12 §7.3 rows and P12:382 absent (L7) | [FND-O2-024](#fnd-o2-024) | O3 (carry the missing part the lens names; fold FND-O2-024); O4 (readiness); O6 (hand-off) |
| FND-P12-016 | positioning | partly carried | §15.1; Multica not named | [FND-O2-118](#fnd-o2-118) | O3 (carry the missing part the lens names; fold FND-O2-118); O4 (readiness); O6 (hand-off) |
| FND-P12-017 | positioning | partly carried | §1.5; triggers and registry missing (L6) | [FND-O2-116](#fnd-o2-116) | O3 (carry the missing part the lens names; fold FND-O2-116); O4 (readiness); O6 (hand-off) |
| FND-P12-018 | positioning | carried | REQ-POS-1404–1407 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-P2-007 | positioning | carried | REQ-POS-215; REQ-HST-115 | — | O4 (readiness); O6 (build round 1) |
| FND-P2-010 | positioning | carried | REQ-POS-219 (a compose contract) | — | O4 (readiness); O6 (build round 1) |
| FND-P2-014 | positioning | carried | REQ-POS-222; REQ-POS-1002 | — | O4 (readiness); O6 (build round 2) |
| FND-P2-016 | positioning | not carried, need not carry | Q-33 process record | — | O4 (readiness); O6 (build round 2) |
| FND-P3-006 | positioning | carried | REQ-POS-305..309 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-P3-007 | positioning | carried | REQ-POS-317, -318 (L2) | [FND-O2-005](#fnd-o2-005) | O3 (fold FND-O2-005); O4 (readiness); O6 (build round 2) |
| FND-P3-010 | positioning | not carried, need not carry | REQ-POS-616 and -1002 cover the behaviour | — | O4 (readiness); O6 (build round 1) |
| FND-P3-014 | positioning | carried | REQ-POS-324 | — | O4 (readiness); O6 (build round 1) |
| FND-P3-016 | positioning | not carried, need not carry | Q-33 process record | — | O4 (readiness); O6 (build round 2) |
| FND-P4-004 | positioning | carried | REQ-POS-424, REQ-HST-115/-315 (L3) | [FND-O2-004](#fnd-o2-004) | O3 (fold FND-O2-004); O4 (readiness); O6 (build round 2) |
| FND-P4-007 | positioning | carried | REQ-POS-420 | — | O4 (readiness); O6 (build round 2) |
| FND-P4r1-007 | positioning | carried | REQ-POS-718 §12.2, -719 §12.4 | — | O4 (readiness); O6 (build round 2) |
| FND-P4r1-008 | positioning | carried | REQ-POS-712, -713 (L2) | [FND-O2-005](#fnd-o2-005) | O3 (fold FND-O2-005); O4 (readiness); O6 (build round 2) |
| FND-P5-002 | positioning | carried | REQ-POS-513, -514 (belong to §6.2) | [FND-O2-005](#fnd-o2-005) | O3 (fold FND-O2-005); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-P5-007 | positioning | carried | REQ-POS-511, -519 | — | O4 (readiness); O6 (hand-off) |
| FND-P5-012 | positioning | not carried, need not carry | Q-33 process record | — | O4 (readiness); O6 (build round 2) |
| FND-P6-007 | positioning | carried | REQ-POS-616 (in `budget`; L2) | [FND-O2-005](#fnd-o2-005), [FND-O2-019](#fnd-o2-019) | O3 (fold FND-O2-005, FND-O2-019); O4 (readiness); O6 (build round 1) |
| FND-P6-016 | positioning | not carried, need not carry | Q-33 process record | — | O4 (readiness); O6 (build round 2) |
| FND-P7-008 | positioning | not carried, need not carry | vendor naming; D.1 note | — | O4 (readiness); O6 (build round 1) |
| FND-P7-010 | positioning | partly carried | AI SDK and HarnessV1 carried; Cloudflare and WorkflowAgent verdicts absent (L7) | [FND-O2-019](#fnd-o2-019), [FND-O2-024](#fnd-o2-024) | O3 (carry the missing part the lens names; fold FND-O2-019, FND-O2-024); O4 (readiness); O6 (hand-off) |
| FND-P8-006 | positioning | carried | REQ-POS-1002 | — | O4 (readiness); O6 (build round 2) |
| FND-P9-007 | positioning | carried | REQ-POS-1104, REQ-IMP-140 | — | O4 (readiness); O6 (hand-off) |
| FND-P9-008 | positioning | carried | REQ-ORC-120, -126 | — | O4 (readiness); O6 (hand-off) |
| FND-P9-010 | positioning | carried | REQ-POS-1116 (in §9.2; L2) | [FND-O2-005](#fnd-o2-005), [FND-O2-019](#fnd-o2-019) | O3 (fold FND-O2-005, FND-O2-019); O4 (readiness); O6 (build round 2) |
| FND-P9-011 | positioning | carried | REQ-POS-1113 (in §9.2; L2) | [FND-O2-005](#fnd-o2-005), [FND-O2-019](#fnd-o2-019) | O3 (fold FND-O2-005, FND-O2-019); O4 (readiness); O6 (build round 1) |
| OBS-P1-002 | positioning | partly carried | open; Mastra movement unrecorded (L4) | [FND-O2-113](#fnd-o2-113), [FND-O2-114](#fnd-o2-114), [FND-O2-119](#fnd-o2-119) | O3 (fold FND-O2-113, FND-O2-114, FND-O2-119); a bounded read-only network-read unit before O5 (coordinator decision, proposed §Q row O2-Q1: per-finding dispositions at code depth), else O5 (operator: present the blocked claims as unverified) |
| OBS-P10-005 | positioning | partly carried | H currency bullets; no per-row dispositions | [FND-O2-113](#fnd-o2-113), [FND-O2-119](#fnd-o2-119) | O3 (fold FND-O2-113, FND-O2-119); a bounded read-only network-read unit before O5 (coordinator decision, proposed §Q row O2-Q1: per-row dispositions of P10 §6 and §7.1), else O5 (operator: present the blocked claims as unverified) |
| OBS-P12-002 | positioning | partly carried | open status carried; reads not done (L1) | [FND-O2-113](#fnd-o2-113) | O3 (fold FND-O2-113); a bounded read-only network-read unit before O5 (coordinator decision, proposed §Q row O2-Q1: screen-depth reads at pinned SHAs), else O5 (operator: present the blocked claims as unverified) |
| OBS-P12-003 | positioning | partly carried | §1.3 col 4; movement unrecorded (L4) | [FND-O2-113](#fnd-o2-113), [FND-O2-114](#fnd-o2-114) | O3 (fold FND-O2-113, FND-O2-114); a bounded read-only network-read unit before O5 (coordinator decision, proposed §Q row O2-Q1: code at new pins), else O5 (operator: present the blocked claims as unverified) |
| OBS-P1r1-001 | positioning | partly carried | G.2 records COR-1354 only; fencing omitted (L4) | [FND-O2-113](#fnd-o2-113), [FND-O2-114](#fnd-o2-114) | O3 (fold FND-O2-113, FND-O2-114); a bounded read-only network-read unit before O5 (coordinator decision, proposed §Q row O2-Q1: the line-level re-read), else O5 (operator: present the blocked claims as unverified) |
| OBS-P5-003 | positioning | partly carried | captures not committed (L10) | [FND-O2-113](#fnd-o2-113), [FND-O2-119](#fnd-o2-119) | O3 (fold FND-O2-113, FND-O2-119); a bounded read-only network-read unit before O5 (coordinator decision, proposed §Q row O2-Q1: per-finding dispositions), else O5 (operator: present the blocked claims as unverified) |
| OBS-P8-003 | positioning | partly carried | acp-beta gate checked; confinement not re-read | [FND-O2-113](#fnd-o2-113) | O3 (fold FND-O2-113); a bounded read-only network-read unit before O5 (coordinator decision, proposed §Q row O2-Q1: the external-agent confinement re-read), else O5 (operator: present the blocked claims as unverified) |
| FND-L3-001 | security | carried | §13.2 "including enterprise extras" | [FND-O2-015](#fnd-o2-015) | O3 (fold FND-O2-015); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-L3-002 | security | carried | §13.2 native binaries; REQ-PLAT-206, -225; ADR-07 permissive only | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-L3-003 | security | carried | REQ-PLAT-207, -208; REQ-DX-510; §13.2 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-L3-004 | security | carried | REQ-PLAT-211 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-L3-005 | security | carried | REQ-PLAT-226; ADR-03 | — | O4 (readiness); O6 (build round 1) |
| FND-L3-006 | security | carried | §2.4 inv. 4 parser satellite; ADR-04; REQ-PLAT-228, -229 | [FND-O2-015](#fnd-o2-015) | O3 (fold FND-O2-015); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-L3-007 | security | partly carried | only the Cedar block (§8.1); YAML, MCP-client terms and dependency-cruiser quarantine absent | — | O3 (carry the missing part the lens names); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-L3-008 | security | carried | REQ-PLAT-203, -221, -224; REQ-SEC-109 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-L3-009 | security | carried | REQ-PLAT-217 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-L3-010 | security | carried | REQ-PLAT-218, -219, -222; REQ-SEC-340 | — | O4 (readiness); O6 (build round 1) |
| FND-L6-001 | security | carried | REQ-PLAT-501, -502, -504 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-L6-002 | security | carried | REQ-PLAT-506; REQ-DX-244 (C0 operator: L5) | [FND-O2-076](#fnd-o2-076) | O3 (fold FND-O2-076); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-L6-003 | security | carried | REQ-PLAT-513, -514; §8.2 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-L6-004 | security | carried | §8.5; REQ-PLAT-515 | — | O4 (readiness); O6 (build round 2) |
| FND-L6-005 | security | carried | REQ-PLAT-518 | — | O4 (readiness); O6 (build round 2) |
| FND-L6-006 | security | partly carried | REQ-PLAT-521, -522; C0 unavailability unstated (L5) | [FND-O2-076](#fnd-o2-076) | O3 (carry the missing part the lens names; fold FND-O2-076); O4 (readiness); O6 (build round 2) |
| FND-L6-007 | security | carried | §2.6; REQ-PLAT-527, -529 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-L6-008 | security | carried | REQ-PLAT-523 | — | O4 (readiness); O6 (build round 1) |
| FND-L6-009 | security | carried | REQ-PLAT-524, -525 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-L6-010 | security | carried | REQ-SEC-432; REQ-PLAT-534 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-L6-011 | security | partly carried | REQ-PLAT-532; not applied to XC-1 (L10a) | [FND-O2-080](#fnd-o2-080) | O3 (carry the missing part the lens names; fold FND-O2-080); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-L6-012 | security | carried | REQ-PLAT-519, -520; REQ-SEC-639 | — | O4 (readiness); O6 (build round 2) |
| FND-L6-014 | security | partly carried | REQ-PLAT-516; REQ-SEC-425 unconditional (L13) | [FND-O2-083](#fnd-o2-083) | O3 (carry the missing part the lens names; fold FND-O2-083); O4 (readiness); O6 (build round 1) |
| FND-S1-002 | security | carried | §7.1 | — | O4 (readiness); O6 (hand-off) |
| FND-S1-004 | security | not carried, need not carry | corrects the brief's framing only; no spec claim depends on it | — | O4 (readiness); O6 (hand-off) |
| FND-S1-007 | security | carried | §7.1; REQ-SEC-102; REQ-ARCH-1104 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-S1-008 | security | carried | §7.2; REQ-SEC-105, -106 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-S1-010 | security | carried | REQ-SEC-101, -522, -900 | — | O4 (readiness); O6 (hand-off) |
| FND-S1-012 | security | carried | LV-12, LV-14; REQ-SEC-113 | — | O4 (readiness); O6 (build round 1) |
| FND-S1r1-001 | security | carried | §7.1 evidence; REQ-SEC-902; REQ-ARCH-1303 | — | O4 (readiness); O6 (build round 1) |
| FND-S1r1-002 | security | carried | REQ-SEC-900; §7.1:1942 | — | O4 (readiness); O6 (hand-off) |
| FND-S1r1-003 | security | carried | REQ-SEC-901 | — | O4 (readiness); O6 (hand-off) |
| FND-S1r1-004 | security | carried | REQ-SEC-113; NFT-5 Linux unset | — | O4 (readiness); O6 (build round 1) |
| FND-S1r1-005 | security | carried | REQ-SEC-419, -438; LV-12 | — | O4 (readiness); O6 (build round 1) |
| FND-S1r1-006 | security | carried | SR-04; §7.1 (wording: L24) | [FND-O2-073](#fnd-o2-073), [FND-O2-092](#fnd-o2-092) | O3 (fold FND-O2-073, FND-O2-092); O4 (readiness); O6 (hand-off) |
| FND-S1r1-007 | security | carried | §7.1:1944 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-S2-001 | security | carried | REQ-SEC-502, -503 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-S2-002 | security | carried | REQ-SEC-508 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-S2-003 | security | carried | REQ-SEC-511; SR-09 | — | O4 (readiness); O6 (build round 2) |
| FND-S2-004 | security | carried | REQ-SEC-506; `relay@1` | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-S2-005 | security | carried | REQ-SEC-509 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-S2-006 | security | carried | REQ-SEC-504 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-S2-007 | security | carried | CR-14b | — | O4 (readiness); O6 (hand-off) |
| FND-S2-008 | security | not carried, must carry | §1.3 L2 incumbent (L17) | [FND-O2-086](#fnd-o2-086) | O3 (carry the row's content, which the lens says the specification must carry; fold FND-O2-086); O4 (readiness); O6 (hand-off) |
| FND-S2-009 | security | carried | REQ-SEC-528 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-S2-010 | security | partly carried | REQ-SEC-516; RunSettings workspace field as a reference not stated | — | O3 (carry the missing part the lens names); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-S2-011 | security | partly carried | REQ-SEC-529; SDK-versus-docs re-check absent | — | O3 (carry the missing part the lens names); O4 (readiness); O6 (build round 2) |
| FND-S2-012 | security | carried | §4.1 seams; REQ-SEC-500, -515 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S2-013 | security | carried | §2.8; ADR-29 (L18) | [FND-O2-087](#fnd-o2-087) | O3 (fold FND-O2-087); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-S2-015 | security | carried | SR-09; CR-13; REQ-SEC-523 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-S2-016 | security | carried | CR-14b; §7.1:1949 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-S3-001 | security | partly carried | REQ-SEC-200–203; scope of F1 missing (L8) | [FND-O2-079](#fnd-o2-079) | O3 (carry the missing part the lens names; fold FND-O2-079); O4 (readiness); O6 (build round 1) |
| FND-S3-005 | security | carried | REQ-SEC-215, -216, -416 | — | O4 (readiness); O6 (build round 1) |
| FND-S3-006 | security | carried | §8.1; REQ-SEC-217–221; SR-08 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S3-009 | security | carried | §8.1 tiers; REQ-SEC-207, -208, -222 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-S3-010 | security | carried | §8.4; ADR-19 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-S3-011 | security | carried | REQ-SEC-239 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S3-012 | security | carried | REQ-SEC-701; REQ-ORC-116, -118 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-S3-013 | security | carried | REQ-SEC-230–237 | — | O4 (readiness); O6 (build round 2) |
| FND-S3-015 | security | carried | §2.8; REQ-SEC-202 | — | O4 (readiness); O6 (build round 1) |
| FND-S3-016 | security | carried | §2.5 inv. 3; REQ-SEC-238 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S3-017 | security | carried | REQ-SEC-240 | — | O4 (readiness); O6 (hand-off) |
| FND-S3-018 | security | partly carried | REQ-SEC-241; REQ-SEC-209 tier (L4) | [FND-O2-075](#fnd-o2-075) | O3 (carry the missing part the lens names; fold FND-O2-075); O4 (readiness); O6 (hand-off) |
| FND-S3-021 | security | carried | REQ-SEC-329, -231, -206, -202 | — | O4 (readiness); O6 (build round 1) |
| FND-S4-001 | security | carried | REQ-SEC-420–422 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-S4-002 | security | carried | REQ-SEC-404–406 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S4-003 | security | carried | REQ-SEC-403, -409 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S4-004 | security | carried | REQ-SEC-410–412 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-S4-006 | security | carried | REQ-SEC-425–427 | — | O4 (readiness); O6 (hand-off) |
| FND-S4-007 | security | carried | REQ-SEC-413, -418 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S4-008 | security | carried | REQ-SEC-446 | — | O4 (readiness); O6 (build round 1) |
| FND-S4-009 | security | carried | REQ-SEC-446 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S4-010 | security | partly carried | REQ-SEC-433, -437 contradicted by §8.2 (L3) | [FND-O2-074](#fnd-o2-074) | O3 (carry the missing part the lens names; fold FND-O2-074); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S4-011 | security | carried | REQ-SEC-438, -439 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-S4-012 | security | carried | REQ-SEC-429–432 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S4-013 | security | carried | REQ-SEC-402, -434; ADR-09 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-S4-014 | security | carried | REQ-SEC-408, -409 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S4-015 | security | carried | REQ-SEC-444 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-S4-016 | security | carried | REQ-SEC-435, -436; CR-43 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-S4-017 | security | carried | REQ-SEC-419 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S4-018 | security | partly carried | REQ-SEC-445; row-19 overclaim (L6) | [FND-O2-077](#fnd-o2-077) | O3 (carry the missing part the lens names; fold FND-O2-077); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S4-019 | security | carried | §7.2; §8.2 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S4-020 | security | carried | REQ-SEC-417, -423, -447 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S4-022 | security | partly carried | (c) REQ-SEC-620; (a) and (b) missing (L6) | [FND-O2-077](#fnd-o2-077) | O3 (carry the missing part the lens names; fold FND-O2-077); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S4-023 | security | carried | CR-07; REQ-DX-241 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-S4-024 | security | carried | CR-43; §8.2:2245 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-S5-001 | security | carried | §2.5; §8.4; ADR-19 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S5-002 | security | not carried, need not carry | source-reading detail behind the CaMeL alternative at C2+ | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-S5-003 | security | partly carried | §8.4 drops the Fides condition (L19) | [FND-O2-088](#fnd-o2-088) | O3 (carry the missing part the lens names; fold FND-O2-088); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S5-004 | security | carried | REQ-SEC-704, -705 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S5-005 | security | carried | REQ-SEC-719–722 | [FND-O2-015](#fnd-o2-015) | O3 (fold FND-O2-015); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S5-006 | security | carried | REQ-SEC-725–731 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-S5-007 | security | carried | REQ-SEC-711, -713, -714 | — | O4 (readiness); O6 (build round 1) |
| FND-S5r1-001 | security | out of lens | coordinator routing record | — | O3 (confirm whether the specification must carry it: the security lens marked it out of lens as a coordinator routing record and no other lens reviewed it); O4 (readiness); O6 (build round 2) |
| FND-S5r1-002 | security | out of lens | evaluation | [FND-O2-036](#fnd-o2-036) | O3 (check it for the evaluation lens's concern: the security lens marked it out of lens and the evaluation lens was not routed it, though it cites the row's content in its own finding; fold FND-O2-036); O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-S6-004 | security | carried | REQ-SEC-325, -326, -328 | — | O4 (readiness); O6 (hand-off) |
| FND-S6-006 | security | carried | REQ-SEC-319, -330 | — | O4 (readiness); O6 (build round 2) |
| FND-S6-008 | security | carried | REQ-SEC-303, -311 | — | O4 (readiness); O6 (hand-off) |
| FND-S6-010 | security | carried | REQ-SEC-321, -322 | — | O4 (readiness); O6 (build round 1) |
| FND-S6-012 | security | carried | REQ-SEC-329; CR-42 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S6-013 | security | carried | REQ-SEC-314, -342 | — | O4 (readiness); O6 (hand-off) |
| FND-S6-016 | security | carried | REQ-SEC-333, -334 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-S6-019 | security | carried | REQ-SEC-338, -339 | — | O4 (readiness); O5 (ratification or operator row); O6 (hand-off) |
| FND-S6-022 | security | carried | CR-23; X1 reserved `trust.read` | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S6-023 | security | carried | §8.3; §2.6; REQ-SEC-342 | — | O4 (readiness); O6 (build round 2) |
| FND-S7-002 | security | not carried, need not carry | unobserved incumbent behaviour; no spec claim | — | O4 (readiness); O6 (build round 1) |
| FND-S7-003 | security | partly carried | REQ-SEC-600, -604; contradicted (L1) | [FND-O2-072](#fnd-o2-072) | O3 (carry the missing part the lens names; fold FND-O2-072); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S7-004 | security | carried | REQ-SEC-607, -616 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 2) |
| FND-S7-005 | security | carried | REQ-SEC-611 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S7-006 | security | partly carried | REQ-SEC-615; C0 refusal unstated (L5) | [FND-O2-076](#fnd-o2-076) | O3 (carry the missing part the lens names; fold FND-O2-076); O4 (readiness); O6 (build round 1) |
| FND-S7-007 | security | carried | REQ-SEC-622, -623 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S7-008 | security | partly carried | REQ-SEC-620; disclosure at C1 (L6) | [FND-O2-077](#fnd-o2-077) | O3 (carry the missing part the lens names; fold FND-O2-077); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S7-009 | security | carried | REQ-SEC-634, -635 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |
| FND-S7-010 | security | carried | REQ-SEC-637, -639 | — | O4 (readiness); O6 (build round 2) |
| FND-S7-011 | security | carried | REQ-SEC-640, -643 | — | O4 (readiness); O5 (ratification or operator row); O6 (build round 3) |
| FND-S7-012 | security | not carried, need not carry | qualifies external libraries only | — | O4 (readiness); O6 (hand-off) |
| FND-S7-014 | security | carried | §2.6; ADR-06; REQ-HST-219 | [FND-O2-015](#fnd-o2-015) | O3 (fold FND-O2-015); O4 (readiness); O5 (ratification or operator row); O6 (build round 1) |

## 5. Open questions

<a id="s5"></a>

Each question names its owner. Proposed §Q rows (O2-Q1 to O2-Q7) are for the coordinator to enter; none is pre-filled with an answer.

### 5.1 Proposed §Q rows

<a id="o2-q1"></a>

- **O2-Q1 — Coordinator first; operator at O5 if the reads are not done.** Source: [FND-O2-113](#fnd-o2-113).
  - *Question:* Seven positioning obligations (OBS-P12-002, OBS-P12-003, OBS-P1-002, OBS-P1r1-001, OBS-P5-003, OBS-P8-003, OBS-P10-005), plus OBS-K7-001, need code reads at new pins or screen-depth reads at pinned SHAs, which O2 could not do (no network). Dispatch a bounded read-only network-read unit (shell `gh api` GET, `curl` GET, `git ls-remote`, `npm view` only) before O5, or present the blocked positioning claims at O5 as unverified?
  - *Options:*
    - (A) Coordinator dispatches a bounded read-only network-read unit before O5 (the positioning lens's action).
    - (B) No reads: O3 rewords REQ-POS-1402 as a pre-O5 gate that is recorded as unmet, and O5 presents REQ-POS-117, -120, -900..903, -1400, -1402, the P10 §6 stances and the F48 host verdict as unverified.
  - *Lens recommendation:* (A), per positioning L1.
  - *Blocks:* REQ-POS-1402; the blocked positioning claims; O4 item 8 (evidence locators); the O5 presentation of the positioning claims.

<a id="o2-q2"></a>

- **O2-Q2 — Operator, only if O3 finds the clause was not presented (conditional).** Source: [FND-O2-074](#fnd-o2-074).
  - *Question:* Q22-7b option A as written in X3r1:489 says custody "is not the macOS file-based login keychain", but REQ-SEC-433/-437 and REQ-SEC-432's `os-backup` make `macos-keychain` (via `/usr/bin/security`) a C0 provider. If O3 finds the clause was not in the text presented to the operator, is the file-based login keychain admissible C0 custody, given the backup-exclusion condition and S4's backup-retention erasure limit?
  - *Options:*
    - (A) Not admissible: remove `macos-keychain` from C0 (revise REQ-SEC-433, -437, -432).
    - (B) Admissible with a declared backup-retention residual and an explicit erasure qualification.
  - *Lens recommendation:* The security lens recommends removal if the clause was presented; it gives no recommendation for the not-presented case.
  - *Blocks:* C0 keystore custody on macOS (REQ-SEC-432, -433, -437); LV-08.

<a id="o2-q3"></a>

- **O2-Q3 — Operator, only if O3 keeps the extra adapters (conditional).** Source: [FND-O2-004](#fnd-o2-004).
  - *Question:* REQ-POS-424 (C1, live-executed: opencode, Kilo, Qwen Code and Gemini CLI adapters) and REQ-POS-328 (C2: pi and OpenClaw adapters) exceed G1-4's three C1 adapters, and Q-49 keeps Gemini outside the C1 live set. Widen G1-4/Q-49, or reword the rows as generic-ACP launch profiles with fixture-only Gemini cells?
  - *Options:*
    - (A) Reword as launch profiles of the generic ACP client, Gemini fixture-only (the lenses' first action; no ruling change).
    - (B) Widen G1-4 and revisit Q-49 (needs a Gemini credential decision).
  - *Lens recommendation:* (A), per architecture-2 L6 and positioning L3.
  - *Blocks:* REQ-POS-424 and -328 acceptance layers; the C1 hosting adapter set.

<a id="o2-q4"></a>

- **O2-Q4 — Operator at O5 (with O1-Q4).** Source: [FND-O2-054](#fnd-o2-054).
  - *Question:* By the spec's own per-part sizing formula, round 1's conservative band is 87 tickets with O1's 26 rows counted as behavioural (100–101 if the 135 POS/SCOPE rows count as behavioural), above Q-56's "more than about 85" trigger. Does the Q-56 fallback trigger fire, or does the operator restate what the threshold counts?
  - *Options:*
    - (A) Treat the trigger as fired and decide the recorded fallback (two-round split / 1a) at O5.
    - (B) Keep one spine-first round and restate the threshold's basis (implementation tickets only; OBS-X4-002), with the sensitivity range stated.
  - *Lens recommendation:* The mvp-realism lens gives no option; it asks O3 to correct O1-Q4's arithmetic, state the sensitivity range and state that the conservative band already trips the fallback.
  - *Blocks:* O1-Q4 presentation; O6's round-1 manifest statement; REQ-ARCH-1201 and the 1a definition (mvp-realism L1).

<a id="o2-q5"></a>

- **O2-Q5 — Operator.** Source: [FND-O2-123](#fnd-o2-123).
  - *Question:* docs/research/A1_artifacts/local-input-hashes.txt:41 commits an unkeyed SHA-256 and byte length of the confidentiality term list, which lets anyone with candidate terms confirm a guess offline. Amend or purge that line before the repository is published?
  - *Options:*
    - (A) Amend going forward by a dated addendum and tool fix, leaving history (no history rewrite).
    - (B) Purge the value from history before publication.
  - *Lens recommendation:* The confidentiality lens asks the operator to decide; it recommends a spec rule (presence and term count only) and a tool fix before O4 either way.
  - *Blocks:* Publication readiness; O4 item 9 (confidentiality).

<a id="o2-q6"></a>

- **O2-Q6 — Operator.** Source: [FND-O2-126](#fnd-o2-126).
  - *Question:* Should published product surfaces use a neutral phrase for the confidentiality invariant, so the generic reference to a prior project does not itself signal an affiliation?
  - *Options:*
    - (A) Neutral phrase on published surfaces; generic wording only in internal hand-offs.
    - (B) Keep the current generic wording everywhere.
  - *Lens recommendation:* None given by the lens (decision requested).
  - *Blocks:* §13.5 wording; REQ-SCOPE-112 hand-off text; OL-073.

<a id="o2-q7"></a>

- **O2-Q7 — Operator, only if O3 chooses a container backend or a Linux development environment (conditional).** Source: [FND-O2-041](#fnd-o2-041), [FND-O2-058](#fnd-o2-058).
  - *Question:* With Docker held (D-DOCKER, R-18), C1 Harbor import has no named execution backend (Terminal-Bench images are amd64-only; REQ-EVAL-317 needs a Docker environment), and the Linux helper has no development or test loop beyond three runner jobs. If O3 names a post-approval container class or a HUMAN row for a Linux development environment rather than E2B templates, which does the operator approve?
  - *Options:*
    - (A) E2B templates for imported case images (no Docker repair).
    - (B) Approve Docker repair, or a post-approval container class, for C1 imported cases.
    - (C) A HUMAN-row Linux development environment for the helper.
  - *Lens recommendation:* evaluation L7 names E2B templates or a post-approval container class; mvp-realism L7 says to consider a HUMAN row.
  - *Blocks:* OBS-E3-001; REQ-EVAL-310/-317; R-18; the Linux spine rows (mvp-realism L4, L7).

### 5.2 Numbered open questions

1. **OQ-1 — Coordinator, then the operator at O5:** the positioning network reads (O2-Q1; [FND-O2-113](#fnd-o2-113)). Seven positioning obligations plus OBS-K7-001 need network reads that O2 could not make. REQ-POS-1402's "before synthesis" gate cannot be met as worded.
2. **OQ-2 — O3, then the operator only if needed:** check the exact Q22-7b option A text that was presented (O2-Q2; [FND-O2-074](#fnd-o2-074)).
3. **OQ-3 — O3, then the operator only if O3 keeps the extra adapters:** the hosting adapter scope beyond G1-4 and Q-49 (O2-Q3; [FND-O2-004](#fnd-o2-004)).
4. **OQ-4 — O3, then the operator at O5:** the Q-56 trigger and the corrected O1-Q4 arithmetic (O2-Q4; [FND-O2-054](#fnd-o2-054)). O3 also restates O1-Q1's "232 bound rows" figure ([FND-O2-057](#fnd-o2-057)) and presents O1-Q4(B) consistently with the release rows ([FND-O2-060](#fnd-o2-060)). Both operator questions are O5's to present.
5. **OQ-5 — Operator; coordinator for the tool:** the committed term-list digest (O2-Q5; [FND-O2-123](#fnd-o2-123)). The coordinator fixes `hash-local-inputs.sh` before O4 uses it.
6. **OQ-6 — Operator:** a neutral phrase for the invariant on published surfaces (O2-Q6; [FND-O2-126](#fnd-o2-126)).
7. **OQ-7 — O3, then the operator only if a container backend or a Linux environment is chosen:** the D-DOCKER hold against C1 Harbor import and the Linux helper's development loop (O2-Q7; [FND-O2-041](#fnd-o2-041), [FND-O2-058](#fnd-o2-058)).
8. **OQ-8 — Coordinator:** the severity vocabulary. As the dispatch directs, the proposals keep the lenses' `critical` label for 4 rows. The registers README documents `blocker/major/minor/note`, and no existing row uses `critical` or `blocker`. The coordinator either maps `critical` to `blocker` at merge or amends the README. The lens severities themselves are unchanged here.
9. **OQ-9 — Coordinator:** actions the lenses address to shared state or coordinator tools:
   - the landscape §3.3 addendum that is FND-A1-010's own landing, with optional A4/I1 addenda ([FND-O2-122](#fnd-o2-122));
   - the `hash-local-inputs.sh` fix ([FND-O2-123](#fnd-o2-123)) and the term-list copy in `confidentiality-sweep.sh` ([FND-O2-129](#fnd-o2-129));
   - OBS-L1-003's owner, now the closed X3, moved to O6 ([FND-O2-100](#fnd-o2-100));
   - the OUTLINE_TRACE anchor for OL-105 ([FND-O2-023](#fnd-o2-023));
   - re-placing the Q-50-affected obligations at C2 ([FND-O2-035](#fnd-o2-035)) and placing OBS-S4-001's Linux half ([FND-O2-065](#fnd-o2-065));
   - committing, or labelling, the gitignored load-bearing artifacts and captures ([FND-O2-063](#fnd-o2-063), [FND-O2-119](#fnd-o2-119)).
10. **OQ-10 — O3, or a short read-only check by the coordinator:** the 23 out-of-lens rows. 19 of them sit in the mvp-realism subset and name another lens. The FND-O1 rows were addressed to specific lenses ("O2 (security lens)", "O2 (architecture lens)") but routed to mvp-realism. Some are covered from the other side:
    - security L10 performed the XC-1 cryptographic review FND-O1-009 asked for ([FND-O2-080](#fnd-o2-080));
    - architecture-1 L4 re-examined CR-05b, which is FND-O1-010 ([FND-O2-010](#fnd-o2-010));
    - evaluation L1 cites FND-S5r1-002's rule ([FND-O2-036](#fnd-o2-036)).

    No lens with the named concern reviewed the rest. The superseding rows route them to O3.
11. **OQ-11 — O3:** unreviewed cross-lens hand-offs. Three lenses routed an item to a lens that did not take it up:
    - evaluation L8's security aspect of the harness placement ([FND-O2-042](#fnd-o2-042));
    - architecture-2 L24's round-list omissions, routed to mvp-realism ([FND-O2-071](#fnd-o2-071));
    - security L17's Docker Sandboxes row, co-owned by positioning ([FND-O2-086](#fnd-o2-086)).

    O3 applies the named lens's concern when folding them.
12. **OQ-12 — O3, then the coordinator:** OBS-A3-002, restore the vendor-mapping column or close the obligation as moot ([FND-O2-098](#fnd-o2-098)).
13. **OQ-13 — O3 and O4:** recording that Q-56 governs "small" in Q-19 and O4 item 3 ([FND-O2-064](#fnd-o2-064)). The lens says Q-56 already accepted that round 1 is not small. If the coordinator reads that as changing O4's checklist wording, it becomes an operator confirmation at O5.
14. **OQ-14 — O4:** the seven per-lens Appendix G.1 corrections ([FND-O2-013](#fnd-o2-013), [FND-O2-014](#fnd-o2-014), [FND-O2-015](#fnd-o2-015), [FND-O2-016](#fnd-o2-016), [FND-O2-017](#fnd-o2-017), [FND-O2-018](#fnd-o2-018), [FND-O2-019](#fnd-o2-019)) and the section-reference sweep ([FND-O2-020](#fnd-o2-020)) bear on O4 item 8, which requires evidence locators to resolve, and on O6's anti-re-add rule.

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | Run lens reviews in fresh contexts (architecture coherence, security, DX/API, evaluation science, MVP realism/scope, competitive positioning, confidentiality) given the brief, the notes, the ledger and the draft, without the authoring history | §1 (eight coordinator-run fresh contexts, with architecture split in two); §2 (134 entries); §3; §4 (640 routed rows) | answered. The lens runs were the coordinator's, and this note consolidates them |
| A | Acceptance: each lens produces findings with a severity; reviewers are not the O1 author context | §1 table and conduct; §2 severities | answered |
| D | Deliverable: review findings persisted in findings.csv and docs/planning/reviews/ | this note; [current-register-proposals.md](O2_artifacts/current-register-proposals.md) | answered as proposals; the coordinator merges them |
| OL-016 | The meta-plan defines the research and synthesis ledger rigorously and systematically | §1 method (meta-plan §10 review run as specified); §4 (every routed row re-routed, prior fields kept as exact prefixes) | partial. O2 executes the §10 review, and the discharge completes with O3's dispositions in Appendix E and findings.csv |
| OL-072 | Heniochos is entirely separate from the proprietary prior project | §2 T12 ([FND-O2-130](#fnd-o2-130): no direct leak found; [FND-O2-122](#fnd-o2-122), [FND-O2-124](#fnd-o2-124)) | partial. The confidentiality lens found no leak, but it found OL-072's naming, data and affiliation legs uncarried and a repeated fingerprint. O3 folds both |

## What I did not examine

- **The spec as a whole.** I did not re-review it and did not re-verify any lens claim, as the dispatch requires. Every claim stays attributed to its lens, and its disposition is O3's. To settle merges I read only these locators: spec:4468 (the §13.5 sweep line, for [FND-O2-120](#fnd-o2-120)), spec:1666 (REQ-POS-613, for [FND-O2-002](#fnd-o2-002)), spec:2944 (REQ-POS-424, for [FND-O2-004](#fnd-o2-004)) and the Appendix B/G heading lines.
- **Program files outside my inputs.** I did not read DECISIONS, the research ledger beyond the unit status rows, OUTLINE_TRACE, accepted notes, or the registers beyond the at-dispatch rows, the findings register's severity column and the register headers. This is out of scope: the note consolidates.
- **Authoring history.** I did not read O1's authoring history (`docs/planning/work/O1/`, the O1 acceptance record). Out of scope under meta-plan §10. FND-O1-012's content is taken from its at-dispatch row only.
- **Off-limits paths.** I did not open `local-only-docs/` or `.env`, except through the term grep and the two sweep scripts.
- **Network reads.** I made none: no positioning reads and no hosting-side surfaces such as PR text. Deferred to O2-Q1 and to O3 ([FND-O2-121](#fnd-o2-121)).
- **What the lenses did not read.** Each lens's own "Not read" list (Coverage sections in the appendix) is not covered by any O2 finding. Disposition: O4's blind coverage check (meta-plan §11 item 11) and O3.
- **Unreviewed rows and hand-offs.** The 23 out-of-lens rows and the three unaccepted cross-lens hand-offs are deferred to O3 (OQ-10, OQ-11).

## Open questions

The numbered open questions are [§5.2](#s5)'s OQ-1 to OQ-14, each with its owner:
1. Coordinator, then the operator at O5: positioning network reads (O2-Q1).
2. O3, then the operator: the presented Q22-7b A text (O2-Q2).
3. O3, then the operator: the hosting adapter scope (O2-Q3).
4. O3, then the operator at O5: the Q-56 trigger and O1-Q4/O1-Q1 corrections (O2-Q4).
5. Operator; coordinator for the tool: the committed term-list digest (O2-Q5).
6. Operator: the neutral invariant phrase (O2-Q6).
7. O3, then the operator: D-DOCKER and the Linux environment (O2-Q7).
8. Coordinator: the `critical` severity vocabulary.
9. Coordinator: shared-state and tool actions.
10. O3 or the coordinator: the 23 out-of-lens rows.
11. O3: the three unaccepted cross-lens hand-offs.
12. O3, then the coordinator: OBS-A3-002.
13. O3 and O4: Q-56 and "small".
14. O4: the G.1 and section-reference corrections.

## Spec requirements emitted

None. O2 emits no requirements.

## Proposed register entries

All rows are in [`docs/planning/reviews/O2_artifacts/current-register-proposals.md`](O2_artifacts/current-register-proposals.md), for an exact-once merge. Its CSV headers equal the registers.
- **sources.csv:** 8 new rows, SRC-O2-001 to SRC-O2-008, one per lens report, with evidence class `derivation`.
- **findings.csv:** 134 new rows, FND-O2-001 to FND-O2-134. Each has disposition `open` and severity as given (critical 4, major 44, minor 57, note 29).
  - The file also holds 629 superseding rows, one per routed finding. Each keeps `claim_or_contract` verbatim and every other prior field as an exact prefix, with the O2 contribution appended.
- **observation-obligations.csv:** no new rows. 11 superseding rows, with `question` verbatim, every other prior field as an exact prefix, and status exactly `open`.
- **resource-log.csv:** none. O2's consolidation made no paid calls. The lens contexts' elapsed time is in the coordinator's launch records.

<a id="appendix"></a>

## Appendix — the eight lens reports, verbatim

Each report is reproduced byte-exact between its opening ````text fence line and its closing fence line. The reports end without a trailing newline, so the newline before the closing fence is the only added byte, and the bytes between the fences hash to the stated SHA256. Source files: `docs/planning/work/O2/lens-<lens>-verbatim.md` (gitignored WIP).

<a id="a-architecture-1"></a>

### A.1 architecture-1 (agent `ac750defd7d533034`)

SHA256 `e3b3a20b79e1d9b7f60d3cc24f59e93059e9e8ee8a7c5341af5a12e3ce1af4c0` · 19367 bytes · 2026-11-10T17:07:25Z–2026-11-10T17:34:29Z · tally 0 / 4 / 9 / 3

````text
O2-LENS-REVIEW architecture-1
critical 0 / major 4 / minor 9 / note 3

## Findings

**L1 — major. Positioning (POS) and scope (SCOPE) rows adopted verbatim under SR-11 contradict the design contracts on the same C0 legs.**
- **Claim:** SR-11 adopts the 135 POS/SCOPE rows as acceptance criteria with no contradiction check and no precedence rule. Several cannot pass together with the design rows on LV-01/LV-02, at G0 and G1.
- **Locator:** §9.6, §5.2, §4.2 and §13.7 part tables; B.2 SR-11 (spec:7155–7157).
- **Evidence, conflicting pairs:**
  - REQ-POS-405 (spec:2883) says a run "fails terminally after … (default 10)". REQ-RUN-406 (spec:1520) parks the run after 5 resumes, not terminally. REQ-KRN-131 (spec:2834) says a driver stop is never terminal.
  - REQ-POS-507 (spec:1217) orders repair before validation. REQ-KRN-410 (spec:2657) and ADR-28 (X3:529) order parse → validate → repair. FND-K3-004 says REQ-POS-507 is corrected.
  - REQ-POS-803 (spec:1472) says `effects` "declares at-least-once delivery". REQ-RUN-312 (spec:1491) makes compensable and irreversible effects at-most-once.
  - REQ-POS-706 (spec:2893) appends a `recording-degraded` event after a failed append. REQ-KRN-131 treats an unavailable ledger as a driver stop.
  - REQ-POS-406 (spec:2884) applies projections "in the same transaction". ADR-05 and REQ-RUN-412 (spec:1555) make projections derived and asynchronous.
  - REQ-POS-305 (`interrupted`/`abandoned`) and REQ-POS-403 (`aborted`) conflict with R3's recovery and settle vocabulary (REQ-RUN-313).
  - REQ-POS-107 uses `replayedFrom` where the canonical field is `forkOf`.
  - REQ-SCOPE-305 (spec:4536) makes handles "monotonic per run". REQ-KRN-547 makes them monotonic over the lineage.
  - REQ-POS-618 sets overshoot to "one call's estimated cost". ADR-16 requires a conservative admission bound.
- **Action for O3:**
  - Add a precedence rule: the design-unit contract governs any restated P/A row.
  - Revise or mark superseded each conflicting row.
  - Run a contradiction pass over all 135 SR-11 rows.

**L2 — major. Contradiction-register rulings are not applied to the requirement texts, so REQ-ARCH-1000 does not hold.**
- **Claim:** SR-15 revised only six rows. Other adopted rows still carry text that a CR ruling or a superseding note overturned.
- **Locator:** B.2 SR-15 (spec:7159); B.3.
- **Evidence:**
  - **CR-01:** REQ-KRN-422 (spec:2669) still says "run-local ordinals". ADR-28 says it supersedes K3's per-run counter.
  - **CR-24:** REQ-HST-142 (spec:3029), REQ-HST-161 (spec:3034) and REQ-POS-1008 (spec:3078) still use `'inferred'`. REQ-ARCH-106 (spec:1119) closes mediation at three values.
  - **CR-25:** REQ-POS-1008 still uses a `participant_switched` event, and REQ-ORC-138 a "participant switch". The X1 migration maps this to `kernel.persona.switched` (vocabulary-migrations.csv:14).
  - **CR-12:** REQ-RUN-501 (spec:1781) says the only edges are `effects` and `contracts`, ignoring the shared engine-adapters package.
  - **CR-46:** REQ-KRN-225 (spec:1206) still cites "Every A3 part" and K7's part-ownership.csv.
  - **R2 replacement:** REQ-RUN-112 (spec:1425) keeps "Branches within a run use `parentId`", which FND-R2-015 replaces.
- **Action for O3:** extend SR-15 to these rows and re-sweep every CR's "affected contracts".

**L3 — major. Waiting for a deadline is still treated as a fence for in-doubt at-most-once effects.**
- **Claim:** these rows let a probe or re-dispatch follow a lapsed attempt deadline:
  - REQ-RUN-333 (C0, LV-02, spec:1503): "wait for the attempt deadline … before any probe or re-dispatch";
  - REQ-SEC-511 (C1, spec:2005);
  - O1's own revision of REQ-RUN-508 (spec:1788).
- **Conflicts with:**
  - REQ-RUN-607 (C0 spine, spec:1528);
  - REQ-ARCH-209 (spec:1079), "never deadline-as-stop";
  - REQ-ARCH-801 (spec:1090);
  - ADR-08 (X3:489), whose deadline fallback distinguishes a cooperative timeout, a local stop, a remote accepted action and a proven target-enforced bound;
  - X1:254, where R3/R6 deadline sketches "cannot establish nonexecution".
- **Why it matters:** these are safety-bearing at-most-once rows (REQ-ARCH-1304), and both sides sit on LV-02.
- **Action for O3:** rewrite REQ-RUN-333, REQ-SEC-511 and REQ-RUN-508 to ADR-08's taxonomy. Only a proven target-enforced bound permits a probe or re-dispatch; otherwise settle unknown or quarantine.

**L4 — major. The O1 ruling CR-05b misreads its sources and leaves an adopted row contradicting it.**
- **Locator:** B.3 CR-05b (spec:7243–7246).
- **Evidence:**
  - W1 FK2 (W1:532) puts the fork point so that "the fork's lineage is exactly the view from which the parent's last request was assembled".
  - W1 FK3 (W1:533) reuses that request's chunks and puts a breakpoint at the inherited end.
  - R4 FB2 and IE4 (R4:492, :511) say a fork at step-opened "regenerates the response" and must equal "the source's request at the fork point".
  - REQ-ORC-111 (spec:3137, adopted) still says "reuses the parent's last request".
  - REQ-RUN-425 and REQ-KRN-551 say "equals the source's request at that point".
- **Consequence:** comparing the fork's first request with the previous step's request would record `renderMismatch` on every fork child and lose W1's measured cache reuse.
- **Action for O3:** re-rule CR-05b. The boundary request is the spawning step's own request, referenced read-only. Otherwise revise REQ-ORC-111 and the cost model explicitly.

**L5 — minor. Appendix G.1 misreports coverage for routed rows.**
- **Locator:** G.1 (spec:7652ff); current-register-proposals.md, already merged.
- **Evidence, "not synthesized" rows that are in fact carried:** FND-K5-003, K5-004, K6-009, R1-001, R1-012, R2-021, R2-022, R6-008, R6-009, A3-004.
- **Evidence, wrong carriers:**
  - FND-K1-014 cites REQ-EVAL-311, which is unrelated; the carrier is REQ-KRN-128.
  - FND-R3-003 cites REQ-RUN-504 (C2); the carrier is REQ-RUN-312 (C0).
  - FND-K3-004 and FND-R2-015 cite the very rows they supersede.
- **Action for O3:** correct these by dated register addenda.

**L6 — minor. Requirements whose subject is another part are filed in the wrong part table.**
- **Evidence:**
  - REQ-KRN-124 (spec:2830, the budget part's ExecutionGuard and its kit) and REQ-POS-303 sit under kernel. So the §5.3 budget table lacks its own standalone seam.
  - REQ-POS-308 (ledger), -1301 (context), -1302 (authority), -1310 (expose) and -328 (hosting) also sit under kernel.
  - REQ-POS-513 and -507 sit under compose.
  - REQ-KRN-324–327 (profiles) sit under model.
  - REQ-DX-154 (the ledger lease) sits under sdk.
- **Action for O3:** re-home these rows or cross-index them by subject part before O6 decomposes.

**L7 — minor. The package graph is incomplete against U1's identities.**
- **What I checked:** the 58 drawn edges are acyclic, and none points to a later tier.
- **What is missing:**
  - The §2.4 graph omits the C0 satellites `model-aisdk`, `tools-mcp` and `sandbox-local` (U1 packages.csv) and the `sdk → parts/satellites` edges (U1:297–301).
  - Invariant 4's satellite list omits them too.
  - The C0 third-party dependencies (REQ-KRN-313, AI SDK provider; REQ-KRN-433, MCP client) have no named home under ADR-04's dependency-free core.
- **Why it matters:** LV-11's graph-mutant gate needs the full declared graph.
- **Action for O3:** point to U1 packages.csv as normative and list the satellites.

**L8 — minor. REQ-KRN-130 gives the wrong producer for several event families.**
- **Evidence:** REQ-KRN-130 (spec:2833) says `producer kernel` for R1 families 1, 4, 7 and 9. Those families' registry owners are ledger, model, budget/accounting and context (event-registry.csv:19, 39, 299, 321), and §2.2 binds sole writers.
- **Action for O3:** revise the row to the registry's owners.

**L9 — minor. REQ-ARCH-121 conflicts with the adopted X1 event registry.**
- **Evidence:** REQ-ARCH-121 (spec:1068) requires `<part>.<noun>.<verb>` namespacing. The registry has about 100 events under non-part prefixes (coord, memory, data, secrets, optimizer, instruction and others), and X1:747 calls three segments "a convention".
- **Action for O3:** qualify REQ-ARCH-121 to match the registry.

**L10 — minor. Section references inside verbatim requirement text point at the wrong spec sections.**
- **Evidence:** 28 rows keep bare section references from their owning note, which resolve to unrelated spec sections:
  - REQ-RUN-451 "§5.3" now lands on budget;
  - REQ-RUN-440 "§5.2" now lands on effects, and it names a nonexistent "replay part";
  - REQ-ARCH-109's "§7.2 and §7.4" land on egress and on nothing.
- **Related:** D.1 carries 4 of A3 §7.2's 20 banned terms, yet REQ-ARCH-109 is the O4 lint input.
- **Action for O3:** qualify the references, for example "R4 §5.3", or state the convention in §0.1. Reproduce the A3 §7.2 and §7.4 lists.

**L11 — minor. The glossary carries stale A3 text and has lost its vendor mapping column.**
- **Evidence:**
  - The **effect** row keeps the states `decided` and `unknown` (legacy per vocabulary-migrations.csv) and "open question 5", which REQ-RUN-318 resolved.
  - The **plane** row cites "§3.1", which in the spec is the tier section.
  - D.1 drops A3's "Maps to" column (A3:547), yet spec:7455 refers to "vendor mapping columns".
- **Action for O3:** refresh these rows. Either restore the column or close OBS-A3-002 as moot.

**L12 — minor. The §2.7 flow diagram disagrees with the effect commit rules.**
- **Evidence:** the diagram commits `effects.effect.intended` alone. REQ-RUN-300 commits the intent together with its decision, and REQ-RUN-301 makes the at-most-once marker its own commit. The v4 C group is current decision plus use receipt plus marker.
- **Action for O3:** redraw it as CG-1 (intent + decision), then C.

**L13 — minor. The round-1 part count is inconsistent.**
- **Evidence:** §3.2 and T10 say 21 parts, with identity treated as a label. But §2.2 gives identity a C0 slice, and §8.5 holds 22 C0 rows.
- **Action for O3:** count 22 parts, or re-home the identity rows.

**L14 — note. The C0 ledger store rests on a release-candidate Node API.**
- **Evidence:** `node:sqlite` is "Stability 1.2 – Release candidate" (L1:68; FND-R2-020). The spec never says so; ADR-02 carries the refresh trigger only through "L1 conditions (a)–(g)" (L1:349 (b)). OBS-L1-003 is owned by X3, which is closed.
- **Action for O3:** state the risk in §13.1 or §15.2 and give OBS-L1-003 an O6 owner.

**L15 — note. REQ-RUN-356's unique index will need a C1 change.**
- **Evidence:** REQ-RUN-356 (spec:1513) keys `dispatched` on (run, effect, attempt). That holds at C0, which always uses round 0, but v4 requires (effect, attempt, round) at C1 (approval-contract.md:315–317).
- **Action for O3:** record a C1 slice or migration.

**L16 — note. O1's proposed spellings in D.3 are acceptable, with one naming caution.**
- **Evidence:** none of the five collides with the registry, and underscore verbs follow existing rows such as `data.erase.key_destroyed`. But `ledger.maintenance.fence_*` reuses "fence", which elsewhere means the writer fence.
- **Action for O3:** document the distinction or choose another noun.

## Routed subset

| id | verdict | anchor or reason |
|---|---|---|
| FND-A3-002 | carried | §2.1 seam, §2.2 sole writers; landscape wording is the positioning lens's |
| FND-A3-004 | carried | §3.2 size; §16.1 T10 weakened |
| FND-K1-001 | carried | §9.6 REQ-KRN-112, -113, -102 |
| FND-K1-006 | carried | §9.6 REQ-KRN-112–115; REQ-POS-502; §10.1 REQ-ORC-120 |
| FND-K1-013 | carried | REQ-KRN-129 |
| FND-K1-014 | carried | REQ-KRN-128; REQ-EVAL-234 (tails); REQ-KRN-230 |
| FND-K2-009 | carried | REQ-KRN-539/-540 |
| FND-K2-010 | partly carried | REQ-KRN-547; REQ-KRN-422 and REQ-SCOPE-305 conflict (L2) |
| FND-K2-015 | carried | REQ-KRN-508/-509 |
| FND-K2-016 | carried | REQ-KRN-529, -557, -133, -304 |
| FND-K2-022 | partly carried | CR-24 recorded; HST-142/161 and POS-1008 still say inferred (L2) |
| FND-K2-023 | not carried, need not carry | routing record; owners now O6 |
| FND-K3-004 | partly carried | REQ-KRN-410; REQ-POS-507 conflicts (L1) |
| FND-K3-012 | carried | REQ-KRN-433, -436, -437 |
| FND-K3-013 | carried | §9.3 prose; REQ-KRN-433 |
| FND-K3-024 | not carried, need not carry | routing record |
| FND-K4-004 | carried | REQ-KRN-304 |
| FND-K4-005 | carried | REQ-KRN-306/-307 |
| FND-K4-006 | carried | REQ-KRN-309 |
| FND-K4-014 | carried | REQ-KRN-321/-322 |
| FND-K4-016 | carried | REQ-KRN-324/-325/-328 (L6) |
| FND-K4-019 | carried | ADR-33; REQ-KRN-313–315 |
| FND-K4-021 | not carried, need not carry | routing record |
| FND-K5-001 | carried | REQ-KRN-706/-707 |
| FND-K5-002 | carried | REQ-KRN-701/-702/-704 |
| FND-K5-003 | carried | §9.2 prose; REQ-KRN-728–731 |
| FND-K5-004 | carried | REQ-KRN-715–717 |
| FND-K5-005 | carried | REQ-KRN-714, -721–723 |
| FND-K5-006 | carried | REQ-KRN-733/-734 |
| FND-K5-007 | carried | REQ-KRN-713, -724–726 |
| FND-K5-008 | carried | REQ-KRN-705, -719, -735 |
| FND-K5-009 | not carried, need not carry | read-completion record |
| FND-K6-001 | carried | REQ-KRN-600, -604, -606 |
| FND-K6-002 | carried | REQ-KRN-614/-615; CR-08 |
| FND-K6-003 | carried | REQ-KRN-616/-617/-619 |
| FND-K6-004 | carried | REQ-KRN-608/-609 |
| FND-K6-005 | carried | REQ-KRN-628, -626/-627, -622 |
| FND-K6-006 | carried | REQ-KRN-632 |
| FND-K6-008 | partly carried | REQ-KRN-626/-629; per-handoff recipient/route/purpose binding absent |
| FND-K6-009 | carried | by reference: X1:30–32; REQ-DX-133 |
| FND-R1-001 | carried | §5 intro; ADR-05; §16.1 T1 |
| FND-R1-006 | carried | §2.7; REQ-ARCH-106 (hosting detail is architecture-2's) |
| FND-R1-008 | not carried, need not carry | prior-art readout |
| FND-R1-012 | carried | REQ-RUN-107, -248; ADR-24 (X3:521) |
| FND-R2-002 | carried | REQ-RUN-203, -207 |
| FND-R2-003 | carried | §5.1; REQ-RUN-205/-206 |
| FND-R2-004 | carried | REQ-RUN-249 |
| FND-R2-005 | carried | REQ-RUN-204, -247 |
| FND-R2-007 | carried | REQ-RUN-218 |
| FND-R2-008 | not carried, need not carry | measurement evidence |
| FND-R2-010 | not carried, need not carry | measurement evidence |
| FND-R2-012 | carried | REQ-RUN-219 |
| FND-R2-013 | carried | REQ-RUN-220; REQ-SEC-429/-433 |
| FND-R2-015 | partly carried | REQ-RUN-200; REQ-RUN-112 keeps parentId branches (L2) |
| FND-R2-016 | carried | REQ-RUN-230, -232; ADR-05 |
| FND-R2-020 | partly carried | ADR-02 refresh trigger only (L14) |
| FND-R2-021 | carried | §16.1 T1 |
| FND-R2-022 | carried | §16.1 T9 |
| FND-R3-002 | carried | REQ-RUN-310; REQ-ARCH-209 |
| FND-R3-003 | carried | REQ-RUN-312; REQ-POS-803 conflicts (L1) |
| FND-R3-004 | carried | REQ-RUN-343/-344 |
| FND-R3-006 | partly carried | REQ-RUN-333 deadline fallback (L3) |
| FND-R3-007 | carried | REQ-RUN-330–332, -334 |
| FND-R3-011 | not carried, need not carry | incumbent readout |
| FND-R3-012 | carried | REQ-SEC-514/-515; REQ-POS-707 |
| FND-R3-013 | not carried, need not carry | cost evidence |
| FND-R3-014 | carried | REQ-RUN-350/-351; REQ-SEC-236 |
| FND-R3-015 | carried | REQ-RUN-318, -403 |
| FND-R3-016 | carried | REQ-RUN-303 |
| FND-R3-018 | carried | §5.2 CR-09; ADR-06 |
| FND-R3-020 | partly carried | (b), recovery by the decided class, only implied by REQ-RUN-304 |
| FND-R4-001 | carried | REQ-RUN-400/-401 |
| FND-R4-002 | carried | REQ-RUN-404/-405 |
| FND-R4-003 | carried | REQ-RUN-412 |
| FND-R4-004 | carried | REQ-RUN-411/-413 |
| FND-R4-005 | carried | REQ-RUN-406; REQ-POS-405 conflicts (L1) |
| FND-R4-006 | carried | REQ-RUN-421–424 |
| FND-R4-007 | carried | REQ-RUN-426/-427 |
| FND-R4-008 | carried | REQ-RUN-440, -451 (L10) |
| FND-R4-009 | carried | REQ-KRN-109; REQ-RUN-446; REQ-KRN-502 |
| FND-R4-010 | carried | REQ-RUN-403, -318, -449 |
| FND-R4-011 | carried | REQ-RUN-485/-486 |
| FND-R4-012 | carried | REQ-RUN-450; REQ-HST-105 |
| FND-R4-013 | carried | REQ-RUN-481–484 |
| FND-R4-014 | carried | REQ-RUN-466; REQ-IMP-133 |
| FND-R4-015 | partly carried | REQ-KRN-422 unrevised (L2) |
| FND-R4-016 | carried | §9.1 (CR-02); REQ-RUN-210/-223 |
| FND-R4-017 | carried | REQ-RUN-414, -228, -113 |
| FND-R4-018 | carried | REQ-RUN-401; CR-03 |
| FND-R4-020 | partly carried | §2.6; REQ-ARCH-929; escrow finality not by REQ-RUN-485 |
| FND-R4-021 | partly carried | §10.1 CR-05; CR-05b contradicts REQ-ORC-111 (L4) |
| FND-R4-022 | carried | REQ-RUN-461 revised |
| FND-R5-001 | carried | REQ-RUN-601, -602, -613; ADR-24 |
| FND-R5-002 | carried | REQ-RUN-624; REQ-SEC-622; CR-35 |
| FND-R5-003 | partly carried | REQ-RUN-607 vs REQ-RUN-333, REQ-SEC-511, REQ-RUN-508 (L3) |
| FND-R5-004 | carried | REQ-RUN-622, -630, -631; REQ-ARCH-212 |
| FND-R5-005 | carried | REQ-RUN-614, -616, -629, -637 |
| FND-R5-007 | partly carried | REQ-RUN-631/-632; no explicit expiry boundary |
| FND-R6-001 | carried | §5.5; ADR-07; REQ-RUN-517 |
| FND-R6-002 | carried | §5.5; REQ-RUN-500, -518 |
| FND-R6-003 | carried | REQ-RUN-500, -502/-503 |
| FND-R6-004 | carried | REQ-RUN-504/-505 |
| FND-R6-005 | partly carried | REQ-RUN-507, -521; deadline clause (L3) |
| FND-R6-006 | carried | REQ-RUN-518; §2.2 |
| FND-R6-008 | carried | REQ-RUN-511; ADR-07 |
| FND-R6-009 | carried | REQ-ARCH-1108; REQ-RUN-503 |
| FND-R6-012 | carried | REQ-RUN-518 |
| FND-R6-014 | carried | REQ-RUN-509, -514, -521 |
| FND-R6-015 | not carried, need not carry | scope limit |
| FND-R6-017 | partly carried | REQ-RUN-508 deadline clause (L3) |
| FND-R6-018 | carried | REQ-RUN-521 revised |
| FND-R6-019 | partly carried | §5.5, §2.4; REQ-RUN-501 unrevised (L2) |
| OBS-A3-002 | partly carried | D.1 note; mapping column absent; term-by-term check not run (network barred); offline: conversation.id unchanged (otel-mapping-diff.csv:3); stays open |

## Coverage

**Read:**
- the prompt (SHA verified) and the spec (SHA verified);
- §§0–3 in full, plus the prose of §§4.1–4.4, 5.1–5.5, 6.1–6.2, 9 (intro and 9.1–9.6), 10.1, 12.1, 12.6, 15.1 and 16.1;
- Appendix B.2/B.3, D.1–D.3, and G.1/G.2 rows for my ids;
- by script: every routed row and every named or matched requirement;
- X3 §§2–4, §7 and ADR-06/07/08/16/24/28;
- X1:26–32, :254, §11.2 and §14, and the X1 registries;
- targeted anchors in R3 (§5.5–5.6, :492), R4 (§4.3–4.4), W1 (FK2/FK3, :296), R1 §5.2, U1 §3.3–3.4 and packages.csv, L1:68 and :349, A3 §7, the approval contract (round slots), dag-check-o1.txt and the obligations register.

**In-memory checks:**
- package-graph acyclicity and tier monotonicity;
- family and tier counts, which match §0.2;
- event names against the registry;
- the adopted files have not changed since 72ae16c.

**Not read:**
- other lenses' sections in depth (security §§7–8, hosting, coordination, measurement and surfaces);
- full note bodies, including K1–K7 in full;
- the contents of the X4/X4r1 CSVs.

## Conduct

- Start 2026-11-10T17:07:25Z; end 2026-11-10T17:34:29Z.
- I wrote, edited and deleted nothing, used no shell redirection and ran no generator script. `git status` shows a clean tree.
- One oversized Bash output was saved automatically by the harness to its own tool-results folder. I did not open that file.
- I made no network, agent or model calls, and did not open .env, local-only-docs/ or any O1 authoring history.
````

<a id="a-architecture-2"></a>

### A.2 architecture-2 (agent `ae3256d8b248028da`)

SHA256 `c80d507fa18dc822eb71ff24c8efe6861113b3dfd7bede32c9ada32c665f90de` · 23079 bytes · 2026-11-10T18:10:49Z–2026-11-10T18:29:40Z · tally 0 / 7 / 13 / 4

````text
O2-LENS-REVIEW architecture-2
critical 0 / major 7 / minor 13 / note 4

## Findings

**L1 · major. CR-16 (all-in-flight exposure) was ruled, but the rows that state the one-call overshoot bound were never revised.**
- Locator: §5.3 line 1668 (REQ-POS-618, C0, LV-10); §9.6 line 2820 (REQ-KRN-113, C0, LV-10); §10.1 line 3150 (REQ-ORC-124); §11.3 line 3591 (REQ-EVAL-214).
- Evidence:
  - §5.3 prose: "counts all in-flight exposure (CR-16)".
  - REQ-OBS-317 (line 1649, C0 spine on LV-10) says "not merely one call per live run".
  - REQ-ARCH-212 and REQ-ARCH-922 agree with REQ-OBS-317.
  - X3:567 CR-16: "All-in-flight exposure in controller and tree reservations".
  - SR-15 (line 258) lists no CR-16 revisions.
  - REQ-ORC-120 reserves every dimension uniformly, against REQ-OBS-316's counter/gauge/depth/deadline laws.
- Result: the LV-10 spine leg carries contradictory pass criteria.
- Action for O3: revise the four rows to the all-in-flight bound, as SR-15 did for the other CR rows, and align REQ-ORC-120 with REQ-OBS-316.

**L2 · major. Standing per-destination content export contradicts CR-15 and ADR-17.**
- Locator: §11.1 line 3446 (REQ-OBS-129) and line 3437 (REQ-OBS-120).
- Evidence:
  - REQ-OBS-129 says a content-bearing profile is the principal action `content.export`, "recorded per destination". REQ-OBS-120 makes `inline` a standing profile.
  - X3:566 CR-15 rules per-selection decisions.
  - ADR-17 (X3 §6, adopted by reference) says the export decision is "never a remembered standing approval".
  - The spec itself says per-selection elsewhere: §11.1 prose, §2.5 invariant 3, REQ-ARCH-809, -818 and -923.
- Action: revise REQ-OBS-120 and -129 so that inline content needs a per-selection or bounded, expiring decision.

**L3 · major. Adopted Codex hosting criteria permit an ungoverned or self-widening participant.**
- Locator: §9.7 line 3071 (REQ-POS-714, live-executed); §5.3 line 1686 (REQ-POS-611).
- Evidence:
  - REQ-POS-714 gives `approvalPolicy: on-request` as the mode that "cannot weaken" approvals.
  - REQ-HST-125 (line 3017) classes on-request as observe-only. FND-H1-015 found that on-request under an external sandbox asks nothing.
  - REQ-POS-611 "supports … execpolicy and network-policy amendments".
  - REQ-HST-125 forbids any "policy-amending accept". §9.7 and ADR-15 say "untrusted" and "narrow but never widen".
- Action: correct REQ-POS-714's example to `untrusted`. Limit REQ-POS-611 to parsing amendments and refusing them, or mark both rows superseded by REQ-HST-125.

**L4 · major. About 30 hosting acceptance criteria are filed under other parts.**
- Locator: X4 `req-placement.csv` `x4_part` column, adopted by reference (§0.1 item 4):
  - kernel: REQ-POS-116, -117, -314, -317, -318, -328, -418, -424, -712, -713, -715, -720, -1307;
  - budget: REQ-POS-609, -610, -611, -612, -615, -617, -619, -620, -621, -626, -627;
  - effects: REQ-POS-812, -814, -815;
  - instructions: REQ-POS-1116;
  - workflows: REQ-POS-1210.
- §9.7 in turn holds three rows that belong elsewhere: REQ-POS-1011 (workflows), -1012 (web) and -1013 (expose).
- Evidence:
  - SR-11 adopts each row "as an acceptance criterion of its part, with no separate ticket", so the hosting ticket chain will not see these rows. L3's REQ-POS-611 contradiction sits outside §9.7 for this reason.
  - REQ-POS-612 is C0 (LV-04) yet carries a hosting clause, and hosting is C1.
- Action: re-home these rows by subject, as SR-21 did for the spec-process rows, or add a cross-reference list to §9.7. Split REQ-POS-612's hosting clause to C1.

**L5 · major. No public Engine method supplies the turn-only interruption the ACP agent needs.**
- Locator: §12.4 line 4100 (REQ-HST-211); REQ-HST-212; REQ-HST-200.
- Evidence:
  - X1:152 defines turn interruption, and X1:632 makes it a prerequisite.
  - No §12.2 or §9.6 requirement exposes a turn-interrupt method (searched with grep), and U4 defines none.
  - REQ-HST-200 forbids a private fallback, so the C1 ACP agent role cannot implement baseline `session/cancel` without cancelling the whole run.
- Action: add a public turn-interrupt Engine requirement at C1, with its owner named from the X1 ownership map, or declare the C1 ACP agent profile's limit.

**L6 · major. Adopted criteria add hosting adapters beyond G1-4 and Q-49.**
- Locator: §9.6 line 2944 (REQ-POS-424: C1, live-executed, adapters for opencode, Kilo, Qwen Code and Gemini CLI); line 2958 (REQ-POS-328: C2, live-executed, pi and OpenClaw adapters).
- Evidence:
  - DECISIONS Q-21 G1-4 fixes the hosting scope at three adapters.
  - Q-49 declines a Gemini credential and keeps Gemini outside the C1 set, so a live-executed Gemini CLI adapter at C1 cannot be met.
  - §16.2 Q-10 row agrees with G1-4.
- Action: reword these rows as ACP agent profiles with obligation-only Gemini cells, or route a new §Q row.

**L7 · major (outside my lens; route to the security lens). A C0 spine row still requires bubblewrap.**
- Locator: §5.3 line 1666 (REQ-POS-613: C0, LV-03, spine).
- Evidence: the row requires "Linux (bubblewrap with seccomp…)". SR-04 rewords the Linux backend as the helper's full and partial modes because bwrap was absent from the probed image, and Q-58 applies.
- Action: revise REQ-POS-613 to the SR-04 helper modes.

**L8 · minor. The persona-switch vocabulary is not carried.**
- Locator: §10.1 line 3164 (REQ-ORC-138); §9.7 line 3078 (REQ-POS-1008).
- Evidence:
  - CR-25 (line 7220) rules `kernel.persona.switched`.
  - `vocabulary-migrations.csv`:14 maps a participant switch to a persona switch only when the participant binding is unchanged; otherwise it is a new admitted run (XR-20, REQ-ORC-326).
  - REQ-POS-1008 makes a "participant or model switch" a `participant_switched` in-run event, and the spec never names `kernel.persona.switched`.
- Action: revise both rows.

**L9 · minor. The ACP system-prompt gate rests on a "negotiated schema" that ACP does not negotiate.**
- Locator: §9.7 SR-18 and line 2998 (REQ-ARCH-1401).
- Evidence:
  - XR-23 makes schema, wire revision and capability independent contracts. REQ-POS-712 selects behaviour from advertised capabilities, and REQ-HST-201 records them separately.
  - REQ-HST-160 pins the client at schema-v1.26.0, which is below 1.30.0.
  - The only evidence is changelog depth: ACP captures/cl "stabilize client system prompt (#2765)".
- Action: restate the gate as an advertised capability with a typed fallback, and re-pin the client schema after reading the 1.30.0 schema.

**L10 · minor. The OTel workflow mapping row is tiered C2, but workflows are C1.**
- Locator: §11.1 "Workflows (row 30, C2)"; T1:527 "C2 (with W2)".
- Evidence: Q22-8 A places workflows at C1. REQ-POS-1211 (C1) requires workflow span mapping, and §10.2 says workflow export follows the re-pinned mapping.
- Action: move row 30 to C1, or declare C1 workflow spans as exported with declared loss.

**L11 · minor. REQ-OBS-140 still keys the mapping by schema URL alone.**
- Locator: line 3451.
- Evidence: SR-17 shows the conventions changed under an unchanged schema URL. REQ-ARCH-1101 and -1402 add the commit, but REQ-OBS-140 was not revised.
- Action: key the mapping on schema URL plus commit.

**L12 · minor. FND-T1-019's OTel JS major choice is not carried.**
- Locator: §11.1; REQ-OBS-146.
- Evidence: X5:171 and :328 record that the 2.x `sdk-trace-base` and `sdk-trace-node` packages are deprecated in favour of `sdk-trace` 3.0.0, and X3:1866 leaves the major ADR open. The spec mentions neither.
- Action: record the `trace-otel` major (2.x or 3.x) as an open decision or a refresh item under ADR-04 or ADR-17.

**L13 · minor. Hosting tier labels contradict the requirement placement.**
- Locator: §2.2 line 446; §3.1; §9.7 line 2984 ("participant governance … C2").
- Evidence:
  - 25 of the 34 H3 rows, including H3-A mapping and H3-B stop reconciliation, are C1, and C1 hosting needs them. What sits at C2 is comparability (H3-C), the 18-rule binding (REQ-HST-300) and annotations.
  - REQ-HST-328 (standalone seams) and REQ-HST-333 (the kit, including standalone adoption) are C2, yet §2.3 and REQ-ARCH-901 make hosting standalone-required at C1.
- Action: correct the labels, and move the standalone slices of REQ-HST-328 and -333 to C1.

**L14 · minor. Deployment topologies (§13.4) has four gaps.**
- Evidence:
  - The prose says "Offline profile (C1)", but REQ-PLAT-317 and -318 are C0 spine rows.
  - L5 Parts A–E have no normative anchors.
  - Revised REQ-PLAT-328 delegates C0 to REQ-ARCH-928, which defines entry into the restore hold but no exit condition and no never-reissue rule; those are REQ-ARCH-817, at C1.
  - FND-L5-006's late PUT after DELETE is not covered by REQ-PLAT-304.
- Action: fix the tier label, add the anchors, state how a C0 store leaves the hold, and add the late-PUT cleanup rule at C1.

**L15 · minor. The S-h resource envelope is missing, although Appendix G.1 says it is carried.**
- Locator: line 8228 (G.1, FND-X2-014); §14.1 line 4590; §14.2.
- Evidence:
  - grep finds none of X3:614's values in the spec: pages of at most 1,000 events or 8 MiB, at most 64 holders per erasure page, about 0.4 KB per event, and the reconciliation reserve.
  - §0.1 item 3 does not adopt X3 §8.
  - REQ-ARCH-931 requires "a declared resource envelope".
- Action: carry the envelope in §14, or adopt X3 §8 by reference.

**L16 · minor. `SubmissionRefusal` is never enumerated (a C0 approval answer-path gap).**
- Locator: §8.1 SR-08 (line 2102); REQ-ARCH-1403.
- Evidence: `approval-contract.md`:85 references the union but no adopted file defines it (searched all docs). The contract prose names malformed, stale and ineligible refusals, and SR-08 adds only one value.
- Action: enumerate the full union at round-1 schema generation, from the contract's named causes.

**L17 · minor. Parent terminality is allowed on cancel-grace expiry alone.**
- Locator: REQ-ORC-106 (line 3131), -132 and -140.
- Evidence: §2.5 invariant 1 and ADR-08 say only observed StopEvidence proves a stop. REQ-ARCH-813 moves holds to the recovery owner. REQ-ORC-132's "no background child outlives its parent" cannot hold for shared-process children, which have no enforced stop.
- Action: tie parent terminality to the hold transfer, and qualify REQ-ORC-132.

**L18 · minor. C1 fleet polling needs recurring triggers, which are C2.**
- Locator: REQ-ORC-304 and REQ-ORC-336 (C1, live-executed); package edge fleet → scheduler.
- Evidence: ADR-24 (X3:521) and the X3:87 ladder give C1 only a "narrow resident deadline service", whose package boundary is still open, and put recurring triggers at C2.
- Action: state how C1 polling is driven.

**L19 · minor. Lens part contracts have no normative anchors.**
- Missing: H1 Parts 2–4 (H1:565, 677, 730); T1 Part 2, export governance (T1:674); T2 Parts A, B and D (T2:124, 295, 546); L5 Parts A–E.
- Evidence: §0.1 item 5 says part contracts are cited at exact lines under each part heading.
- Action: regenerate the anchors.

**L20 · minor. Appendix G.1 under-reports carriage.**
- Evidence: 55 of my 152 routed rows are labelled "not synthesized", although most are carried. Examples: T3 F1, F2 and F6–F10 by REQ-OBS-300–332; H3 F1, F3–F5 and F8–F10 by REQ-HST-311–324; W4 F5 and F7 by REQ-ORC-414–432; the X1 repairs by adoption in §0.1.
- Action: relabel from the routed table below.

**L21 · note. The approval-contract adoption list in §0.1 item 1 is imprecise.**
- It cites X1r4's `precedence.json`, but X1r5's is the latest: its acceptance order puts X1r5 first, with identical effective artifacts.
- It omits the effective `migration-overlay.md` (MR26r4) and `canonical-provenance.json`.
- It adopts "X1r5 … and its artifacts" wholesale, including the post-* copies that X1r5's README calls coordinator-only.

**L22 · note. Stale "pending" Q-22 wording remains in adopted rows.** REQ-ARCH-900 ("pending operator"), REQ-ARCH-913, REQ-ARCH-930, and REQ-HST-219's non-selected "or durable continuation" alternative. REQ-ARCH-1003 resolves them only by interpretation.

**L23 · note. The A2A facade has two owners.** §12.4 `expose` holds REQ-HST-239–245, and §10.4 `shared-state` holds REQ-ORC-419–423, with a duplicated major.minor rule (REQ-HST-240 and REQ-ORC-420). Separately, §12.4's tier line says "C1 · 2", but 14 of its rows are C2.

**L24 · note (route to the mvp-realism lens).** The round 2a/2b lists in §3.9 omit C1 slices that coordination and hosting depend on: budget child/controller, the scheduler deadline waker, full egress, Postgres ledger and full authority policy.

## Routed subset

| id | verdict | anchor or reason |
|---|---|---|
| FND-H1-001 | carried | REQ-HST-110, -111; Linux gated by SR-04/05 and LV-12 |
| FND-H1-002 | carried | REQ-HST-120 |
| FND-H1-003 | carried | REQ-HST-122; §9.7 Settings |
| FND-H1-005 | carried | REQ-HST-130, -131 |
| FND-H1-006 | carried | REQ-HST-132, -133 |
| FND-H1-009 | carried | REQ-HST-142 |
| FND-H1-012 | carried | REQ-HST-160; §9.7 protocol facts |
| FND-H1-013 | carried | REQ-HST-162, -163 |
| FND-H1-015 | partly carried | REQ-HST-125, but contradicted by REQ-POS-714 (L3) |
| FND-H1-016 | carried | REQ-HST-165 |
| FND-H1-017 | carried | REQ-HST-170, -172 |
| FND-H1-019 | carried | design rule REQ-HST-121; the P8 erratum need not carry |
| FND-H1-020 | not carried, need not carry | registry fact; REQ-HST-166 covers launches |
| FND-H1-022 | carried | REQ-HST-136; REQ-SEC-413 |
| FND-H1-023 | not carried, need not carry | opencode landscape fact; no row depends on it |
| FND-H1-024 | carried | REQ-HST-161 |
| FND-H1-025 | carried | REQ-HST-167; REQ-POS-617 |
| FND-H2-001 | carried | REQ-HST-202, -203 |
| FND-H2-002 | partly carried | REQ-HST-211 states the need; no Engine method supplies it (L5) |
| FND-H2-003 | carried | REQ-HST-216, -217 |
| FND-H2-004 | carried | REQ-HST-201; XR-23 |
| FND-H2-005 | carried | REQ-HST-223 |
| FND-H2-006 | carried | REQ-HST-226, -228 |
| FND-H2-007 | carried | REQ-HST-240; REQ-ORC-420 |
| FND-H2-008 | carried | REQ-HST-218, -219, -222, -235 |
| FND-H2-009 | carried | REQ-HST-247 |
| FND-H2-010 | carried | REQ-HST-224 |
| FND-H2-011 | carried | principle in REQ-HST-201; the P2 detail need not carry |
| FND-H2-013 | carried | REQ-HST-307 |
| FND-H3-001 | carried | REQ-HST-311; §9.7 foreign effects |
| FND-H3-002 | carried | REQ-HST-309, -310, -137 |
| FND-H3-003 | carried | REQ-HST-321 |
| FND-H3-004 | carried | REQ-HST-317, -318 (C2) |
| FND-H3-005 | carried | REQ-HST-315 |
| FND-H3-006 | not carried, need not carry | obligation evidence status; register |
| FND-H3-007 | not carried, need not carry | source-reading qualification |
| FND-H3-008 | carried | REQ-HST-324 |
| FND-H3-009 | carried | REQ-HST-311, -312 |
| FND-H3-010 | carried | §2.3 hosting story; tier skew in REQ-HST-328 (L13) |
| FND-H3-011 | not carried, need not carry | package-gate evidence status |
| FND-L5-001 | carried | REQ-PLAT-300, -301 |
| FND-L5-002 | carried | ADR-10 XC-1; REQ-PLAT-308 |
| FND-L5-003 | carried | REQ-PLAT-305; REQ-RUN-249 |
| FND-L5-004 | carried | REQ-PLAT-317, -318; tier label conflict (L14) |
| FND-L5-006 | partly carried | REQ-PLAT-304; late PUT after DELETE missing (L14) |
| FND-L5-007 | partly carried | CR-19; REQ-PLAT-328; no C0 hold exit (L14) |
| FND-T1-001 | carried | §11.1 re-pin; REQ-OBS-140; REQ-ARCH-1101 |
| FND-T1-002 | carried | REQ-OBS-102, -103, -106, -110 |
| FND-T1-007 | carried | REQ-OBS-120, -129 (export off until configured) |
| FND-T1-009 | carried | REQ-OBS-145, -150 |
| FND-T1-010 | carried | REQ-OBS-118, -130 |
| FND-T1-013 | carried | REQ-OBS-125, -126, -128 |
| FND-T1-014 | carried | REQ-OBS-127; §11.1 destinations |
| FND-T1-015 | carried | REQ-OBS-121; ADR-17 |
| FND-T1-017 | carried | REQ-OBS-132; REQ-HST-229 |
| FND-T1-018 | carried | §16.2 Q-9; ADR-05 |
| FND-T1-019 | not carried, must carry | OTel JS major undecided (L12) |
| FND-T3-001 | carried | REQ-OBS-300, -303, -305 |
| FND-T3-002 | carried | REQ-OBS-307, -308, -310, -311 |
| FND-T3-003 | carried | REQ-OBS-313, -315 |
| FND-T3-004 | partly carried | REQ-OBS-316, -317; contradicted by one-call rows (L1) |
| FND-T3-005 | carried | REQ-OBS-320; CR-36 |
| FND-T3-006 | carried | REQ-OBS-322, -323; REQ-ARCH-802, -813 |
| FND-T3-007 | carried | REQ-OBS-324, -325; REQ-ARCH-905, -906 |
| FND-T3-008 | carried | REQ-OBS-327, -328 |
| FND-T3-009 | carried | REQ-OBS-331 |
| FND-T3-010 | carried | REQ-OBS-314, -332; §5.3 Estimates |
| FND-W1-001 | carried | REQ-ORC-100 to -106 |
| FND-W1-002 | carried | REQ-ORC-119 |
| FND-W1-003 | carried | REQ-ORC-120 to -126 |
| FND-W1-008 | carried | REQ-ORC-134 to -137 |
| FND-W1-009 | partly carried | REQ-ORC-138 uses the participant-switch term (L8) |
| FND-W1-010 | carried | REQ-ORC-101, -104 |
| FND-W1-011 | partly carried | CR-16 ruled; REQ-ORC-124 unrevised (L1) |
| FND-W1-012 | carried | REQ-ORC-113 |
| FND-W1-013 | carried | REQ-ORC-116, -117 |
| FND-W1-015 | carried | REQ-ORC-126, -139 |
| FND-W1-017 | partly carried | CR-25; REQ-ORC-138 and REQ-POS-1008 unrevised (L8) |
| FND-W1-018 | carried | CR-42; REQ-ARCH-1006 |
| FND-W1-019 | not carried, need not carry | routing only; the obligations stay with their owners |
| FND-W2-001 | carried | REQ-ORC-226 to -228, -231 |
| FND-W2-002 | carried | REQ-ORC-235 to -237 |
| FND-W2-003 | carried | REQ-ORC-233, -234 |
| FND-W2-005 | not carried, need not carry | no workflow latency target in the spec; the L7 fixture stays |
| FND-W3-001 | carried | REQ-ORC-303, -329 |
| FND-W3-002 | carried | REQ-ORC-318, -319 |
| FND-W3-003 | carried | REQ-ORC-330, -333 |
| FND-W3-004 | carried | REQ-ORC-336; poll-driver gap (L18) |
| FND-W4-001 | carried | REQ-ORC-419 |
| FND-W4-002 | carried | REQ-ORC-401 to -403 |
| FND-W4-003 | carried | REQ-ORC-411 to -413 |
| FND-W4-004 | carried | REQ-ORC-414 to -417, -424 |
| FND-W4-005 | carried | REQ-ORC-426, -427 |
| FND-W4-006 | carried | REQ-ORC-429 to -432 |
| FND-W4-007 | carried | REQ-ORC-406, -407 |
| FND-W4-008 | partly carried | §10.4 A2A pin only; dispositions of the seven deltas absent |
| FND-W4-009 | carried | REQ-ORC-433 |
| FND-X1-001 | carried | §0.1 item 2 (X1 §§2–14); §2.5 |
| FND-X1-002 | carried | §0.1 item 2; ADR-10; §2.6 |
| FND-X1-003 | carried | §0.1 item 2 |
| FND-X1-004 | carried | REQ-ARCH-231; §2.1 |
| FND-X1r1-001 | carried | §0.1 item 2 (X1r1) |
| FND-X1r1-002 | carried | §0.1 item 1 (v4 contract) |
| FND-X1r1-003 | carried | §0.1 item 2; REQ-ARCH-810, -811 |
| FND-X1r1-004 | carried | §0.1 item 2 (X1r1 §6 census) |
| FND-X1r1-005 | carried | §0.1 item 2 |
| FND-X1r2-001 | carried | §0.1 item 2 (repairs in order) |
| FND-X1r2-002 | carried | §0.1 item 1 |
| FND-X1r2-003 | carried | §0.1 item 2 |
| FND-X1r3-001 | carried | §0.1 item 1 |
| FND-X1r3-002 | carried | §2.3 effects story (`CallerDecisionBody`) |
| FND-X1r3-003 | carried | §0.1 item 2 |
| FND-X1r4-001 | carried | §0.1 item 1 |
| FND-X1r4-002 | carried | §0.1 item 1; REQ-ARCH-1008 |
| FND-X1r4-003 | carried | §0.1 item 1 |
| FND-X1r5-001 | carried | §0.1 item 1 (X1r5 identifier checks) |
| FND-X1r5-002 | carried | §0.1 item 1 |
| FND-X1r5-003 | partly carried | X1r4 precedence cited, not X1r5's (L21) |
| FND-X2-001 | carried | §14.1 S-a; REQ-ARCH-801, -802, -919 |
| FND-X2-002 | carried | REQ-ARCH-803, -804, -927 |
| FND-X2-003 | carried | REQ-ARCH-805, -921; ADR-15 |
| FND-X2-004 | partly carried | REQ-ARCH-807, -922; REQ-EVAL-214 residue (L1) |
| FND-X2-005 | carried | ADR-18, ADR-19; REQ-ARCH-810; §14.1 S-e |
| FND-X2-006 | carried | REQ-ARCH-812, -813; §10.1 |
| FND-X2-007 | carried | REQ-ARCH-814, -920; ADR-12 |
| FND-X2-008 | carried | REQ-ARCH-816, -931; ADR-25 |
| FND-X2-009 | partly carried | REQ-ARCH-818, -923; contradicted by REQ-OBS-129 (L2) |
| FND-X2-010 | carried | REQ-ARCH-819, -926; ADR-20 |
| FND-X2-011 | carried | REQ-ARCH-822, -925 |
| FND-X2-012 | carried | REQ-ARCH-823, -924 |
| FND-X2-013 | carried | §2.5 |
| FND-X2-014 | partly carried | SR-12 done; S-h envelope absent (L15) |
| FND-X3-001 | carried | §2.2, §2.3 |
| FND-X3-002 | carried | §2.6; ADR-06; REQ-ARCH-903 |
| FND-X3-003 | carried | §2.9; REQ-ARCH-905, -906 |
| FND-X3-004 | carried | Appendix B.3 (some affected rows unrevised: L1, L2, L8) |
| FND-X3-005 | partly carried | §14.1; S-h envelope missing (L15) |
| FND-X3-006 | carried | §14.2 |
| FND-X3-007 | carried | REQ-ARCH-912; ADR-21 |
| FND-X3-008 | carried | §16.2; ADR-02 to ADR-07 |
| FND-X3-009 | carried | §16.1 |
| FND-X3-010 | carried | SR-01; §2.10; Appendix B.1 |
| FND-X3-011 | carried | §3.11 (superseded by X4's count) |
| FND-X3r1-001 | carried | REQ-ARCH-1001, -1002; Q-22 decided |
| FND-X3r1-003 | carried | SR-01; REQ-ARCH-1003 |
| FND-X3r1-004 | carried | moot after Q-22; SR-01 |
| FND-X3r1-005 | carried | Appendix B.3, CR-42 to CR-47 |
| FND-X3r1-006 | carried | §2.10; REQ-ARCH-1004 (by pointer) |
| FND-X3r1-007 | not carried, need not carry | provenance corrections stay with X3r1 |
| FND-X3r1-008 | carried | SR-09; REQ-ARCH-1007; §10.3; ADR-10 |
| FND-X3r1-009 | carried | REQ-ARCH-1009; ADR-11; §2.6; ADR-24 |
| FND-X3r1-010 | not carried, need not carry | acceptance record |

## Coverage

**Spec read**
- §0 (lines 1–298); §2 in full; §§3.1, 3.9 and 3.11.
- §5.3, §9.7, §§10.1–10.4, §11.1, §12.4 and §13.4: prose and every requirement row.
- §12.3: prose and the REQ-OBS-2xx rows.
- §14 and §16.
- Appendix B.2 (SR-01 and SR-08 entries) and B.3 in full.
- Appendix G.1 rows for all 152 routed ids.
- The ARCH rows of §4.1 and §4.2.
- §8.1 lines 2095–2110.

**Sources read**
- DECISIONS: Q-21, Q-22 and Q-49 in full; Q-55 in part; the Q-1 to Q-15 table.
- X3: lines 83–88, the package graph, ADR-15/16/17/23/24, CR-15/16/25/36 and the §8 walks.
- X3r1: the §4 Q22-8 readout.
- X1: XR-20 to XR-32, plus lines 152 and 632.
- X1r4: `approval-contract.md` lines 70–100, 286–292 and 480–486; both `precedence.json` files; MR26r4; the value overlays.
- X1r5: README.
- X4: `req-placement.csv`, scanned in memory.
- `dag-check-o1.txt`; the ACP changelog capture.
- T1 and T2 headings; grep hits in X5 and U4.
- `findings-at-dispatch.json` and `lens-routing.json`, both in memory.

**Not read**
- Other part sections: prose of §§4, 5.1–5.2, 5.4–8 and 9.1–9.6, §§11.2–11.5, §§12.1–12.2 and 12.5–12.6.
- Appendices A, C, D, F, G.2, G.3, H and I.
- The bodies of the W, H, T and L5 notes beyond the cited lines.
- The meta-plan, CONVENTIONS, the brief and the research ledger.
- `addressed-open-questions.md`.

## Conduct

- Start 2026-11-10T18:10:49Z; end 2026-11-10T18:29:40Z.
- Prompt SHA256 verified. Spec SHA256 `f69c29ee…3e9f` verified at start and at end.
- I wrote, created and deleted nothing, used no shell redirection, and changed no git state.
- I opened no `.env`, no `local-only-docs/`, no O1 work files, no transcripts and no other lens report.
- I used no network, agents or web tools, and ran no generator script. All computation was in memory.
````

<a id="a-security"></a>

### A.3 security (agent `a30280d0375707812`)

SHA256 `f3aeba0608195a2bcaa2e9e49e520b97b2459514376cc247f39ab4bac511b862` · 18506 bytes · 2026-11-10T17:07:23Z–2026-11-10T17:28:38Z · tally 3 / 7 / 9 / 6

````text
O2-LENS-REVIEW security
critical 3 / major 7 / minor 9 / note 6

## Findings

**L1 — critical.** At C0 an "unsafe acknowledgement" can switch off approval for an unsandboxed host shell. This contradicts Q-41.
- Locator: REQ-POS-522 (§4.2, line 1224); §3.4 LV-04 (line 846, INJ-04f).
- Evidence:
  - X4r1 `leg-corrections.csv`:40 expects the acknowledged branch to be "recorded on the run". §3.4:846 calls it "recording the switch".
  - The source is P5 F34 (P5:506–510), which ports MAF's `acknowledge_unsafe` → `never_require` "where Heniochos permits an unsandboxed backend at all".
  - Q-41 (DECISIONS:416–417): weaker modes exist only as named capabilities granted through authority.
  - REQ-SEC-112 (1984) requires a one-shot approval that auto-approval cannot grant. REQ-SEC-218 (2150) makes `sandbox.weaken` human-interactive, once only. REQ-SEC-604 (2163) refuses a blanket auto-approve mode.
  - L6:407: C0 has no admitted presence verifier.
- Action:
  - Revise REQ-POS-522 so that no acknowledgement can disable per-call approval of unsandboxed execution. Route it to REQ-SEC-112/-218.
  - Make INJ-04f expect refusal in both branches.
  - Keep the container clause at C1.

**L2 — critical.** Linux partial mode runs commands even though REQ-SEC-104 cannot hold for protected names inside a granted subtree. One of the offered resolutions, "narrow the claim", is a silent weakening.
- Locator: §7.1 table, protected-paths row (1928); REQ-SEC-103 as revised (1976).
- Evidence:
  - X4r1:385: "Landlock cannot carve an exception inside a granted tree." This is a property of the mechanism, so labelling it UNVERIFIED is wrong.
  - The refusal column covers only new top-level entries.
  - Partial mode is likely the only Ubuntu 24.04+ mode: bwrap was absent and the userns sysctl is restricted (FND-S1r1-006).
  - Codex refuses legacy Landlock for restricted policies (S1:152–161).
  - REQ-SEC-104 (1977) exists so that nested hooks and configuration cannot be planted for later sessions. Q-41 requires refusal when enforcement cannot be established.
- Action:
  - In partial mode, refuse any policy that grants a writable subtree that could hold protected names. Alternatively, make deep-path exposure a named weaker mode granted through authority.
  - Delete the "narrow the claim" branch.

**L3 — critical (conditional).** The spec says both yes and no to the macOS login keychain as C0 custody.
- Locator: §8.2:2244 says "does not use the file-based login keychain". REQ-SEC-433 (2282) makes `macos-keychain` a C0 provider through `/usr/bin/security`. REQ-SEC-437 (2285) and REQ-SEC-432's `os-backup` (2281) also assume it.
- Evidence:
  - Q22-7b option A as written in X3r1:489 includes "It is not the macOS file-based login keychain". REQ-ARCH-1001 (707) makes X3r1 §4 the readout that was presented.
  - DECISIONS:136 abridges the selected text with "…".
  - S4:965 and :1061: the keychain is file-based and backed up, so its escrow is `os-backup`. S4:941: erasure is complete only after the backup retention window.
  - The Q22-7b condition requires backup exclusion.
- Action:
  - O3 checks the exact Q22-7b A text that was presented.
  - If it is as in X3r1, remove `macos-keychain` from C0 (revise REQ-SEC-433, -437 and -432). Otherwise put the question to the operator. The severity drops to major only if the clause was not presented.

**L4 — major.** The invariant "no run can hold a principal action" is placed at C1, without S3's "invariant at C0", yet C0 rows depend on it.
- Locator: REQ-SEC-209 (2203; C1, blank path).
- Evidence:
  - S3:1461 reads "engineered (invariant at C0); fixture-verified · C1". S3:437 calls it a floor invariant.
  - C0 rows that depend on it: REQ-DX-244 (2809), REQ-SEC-241 (2158), REQ-HST-231 (2131), REQ-PLAT-505 (2406). Basic durable approvals are also C0 (§8.1:2100).
- Action: split the row into a C0 invariant slice with a fixture (no run grant table holds `approval.answer` and the other principal actions) and the C1 vocabulary.

**L5 — major.** The spec never says that C0 has no admitted presence verifier, so the human-interactive class is unavailable at C0.
- Locator: §8.1, §8.5:2388, §7.1; REQ-SEC-112 (1984), REQ-SEC-240's third fallback (2157), REQ-SEC-615 (2173).
- Evidence:
  - L6:407: none is admitted at C0. S7:673: "C0 refusal/C1 verifier". S7:649.
  - REQ-HST-220 (4105), which says a TTY is not presence, is C1 only.
  - Who holds operator scope at C0 (REQ-SEC-211, -518, -440) is unstated. REQ-PLAT-506 is C1.
- Action:
  - State that at C0, `sandbox.weaken` and the provenance exceptions refuse with a typed reason.
  - Pull the TTY/keystroke negative into C0.
  - Name the C0 operator-scope holder and where that layer is stored.

**L6 — major.** The process-env weaker mode is available at C0, but REQ-SEC-412 claims scrubbing keeps the secret out of model context.
- Locator: REQ-SEC-412 (2056), also used by REQ-SEC-428 (2067).
- Evidence:
  - FND-S4-022(a): only stdout, stderr and tool results are scrubbed. File and tunnel readback still reach context. The finding is "not synthesized" (G.1:8055).
  - The disclosure, REQ-SEC-629 (2225), is C1. REQ-PLAT-517 (2411) is C0.
  - FND-S4-022(b): REQ-SEC-435's "masters never escrowed" (2284) conflicts with REQ-SEC-429, under which masters are wrapped under the KEK, and with REQ-SEC-432's recovery-key and kms escrow profiles.
- Action:
  - Reword REQ-SEC-412 to state the residual.
  - Move the disclosure to C0, or move the mode to C1.
  - Resolve the escrow of masters.

**L7 — major.** The C0 read default for the local sandbox is never stated, and the credential-store lists are never named.
- Locator: REQ-SEC-100 (1973) names only network and writes. REQ-SEC-102 (1975). REQ-SEC-238 (2155) says "credential stores unreadable" without defining them.
- Evidence:
  - srt's reads are open by default (S1 F2, S1:64–72).
  - S3:1261 is the C0 `fs.read` preset. S4:1086 defines `credential-stores@1`, and S2:714 defines `credential-files@1`. The spec mentions neither list (0 hits).
  - A token read from the user's home can reach the model-provider route.
- Action:
  - Revise REQ-SEC-100, or add a C0 row, with permit, forbid and ask reads.
  - Register both lists in Appendix D.2.
  - Add an LV-03 probe.

**L8 — major.** The spec has no threat model. The word "threat" does not appear.
- Locator: §2 and §8 as a whole; REQ-SEC-700 (2187) is a NONE (review) row.
- Evidence:
  - S5 §3 (S5:100–117) defines attacker surfaces, assets and exclusions.
  - S3 F1 (S3:97–98): the monitor is tamper-proof only against untrusted actors, not against in-process code or the local user.
- Action: add a subsection covering adversaries, assets, boundaries, the TCB list, excluded threats and side channels.

**L9 — major.** Three positioning rows adopted at C0 as acceptance criteria (SR-11) contradict the security rulings.
- REQ-POS-613 (1666) names bubblewrap for Linux, against SR-04 (§0.3:247).
- REQ-POS-605 (1663) makes "unconfined host" an opt-out, against Q-41 and REQ-SEC-112.
- REQ-POS-508 (1218) says a reviewer may never deny, against REQ-SEC-218 ("any approver kind may answer deny") and REQ-SEC-616, which is C1.
- Action: rewrite each row to the security wording, or mark it superseded.

**L10 — major.** XC-1 does not yet pass the cryptographic review routed to this lens (§8.2:2265; ADR-10). The primitives are sound. The gaps:
- (a) Key granularity is unstated: one key per copy, or the shared key of the target scope. Under REQ-PLAT-532 (2422), a shared key rules out a crypto-erasure claim.
- (b) `CopyManifestXC1` (X4:413–444) has no signer key id or epoch. Rotation after a compromise conflicts with REQ-SEC-435's "rotating revokes".
- (c) The equality "proof" is a custody attestation. A target reader cannot verify `sourceCommit`.
- (d) The AES-GCM per-message bound, or chunking, is unspecified.
- Action: specify all four. Content copy stays refused.

**L11 — minor.** REQ-SEC-106 (1979) allows a "worker" egress proxy. REQ-SEC-400, -402 and -418 require a separate process. Drop "worker".

**L12 — minor.** REQ-SEC-108 (1981) places sentinel masking at C1, but REQ-SEC-404 and -405 already do it at C0. Revise the C1 slice.

**L13 — minor.** REQ-SEC-425 (2079) validates `iss` unconditionally. FND-L6-014 and REQ-PLAT-516 (2433) require the conditional missing-`iss` matrix. Align REQ-SEC-425.

**L14 — minor.** SR-09 (§7.1:1950) admits an in-place remote resume on the backend's declared capability record. REQ-SEC-501 says the probe decides, never the record. Require a conformance-kit observation of access rotation.

**L15 — minor.** The satellite list in AdoptionGraph invariant 4 (§2.4:546) omits `model-aisdk` and `tools-mcp` (U1:308, :397). That invites third-party dependencies into the core `model` and `tools` packages, against Q22-2 A.

**L16 — minor.** LV-08 runs on one host. On Linux and Windows the keystore's backup exclusion and zeroization go unobserved in round 1. §8.2:2246 covers "fails" but not "never observed". State the per-platform consequence.

**L17 — minor.** The §1.3 L2 row (line 347) omits Docker Sandboxes, the incumbent for enforced-by-default claims (FND-S2-008). The positioning lens co-owns this.

**L18 — minor.** REQ-SEC-526 and -631 (C1) cover port exposure, but no capability kind exists until `capability@3`, which no tier places (ADR-29). Either say the C1 slice is refusal only, or place `capability@3`.

**L19 — minor.** §8.4:2349 makes Fides's whole-context join the initial C2 rule. Its guarantee is conditional (S5 F3; FND-S5-003). Carry the condition.

**L20 — note.** The ADR-31 summary (§2.10:695) drops X3:535's "no loopback-HTTP exception is admitted in the baseline".

**L21 — note.** The Windows "unless a helper or MXC is present" branch cannot be reached at C0, because no C0 backend for either ships (§3.7, REQ-ARCH-1203). State that MXC presence alone is not enforcement.

**L22 — note.** At C0, extension admission is digest-only: tree digest and no install scripts. The release-age floor, registry signature, provenance and malware feed arrive at C1 (§8.3). Say so in the C0 support statement.

**L23 — note.** Appendix G.1's resolution kinds are unreliable for this subset. FND-L3-001, FND-L3-006, FND-S5-005 and FND-S7-014 are marked "not synthesized" but are carried.

**L24 — note.** §7.1:1944 presents "userns restricted by AppArmor" as found. S1r1 only recorded the sysctl and ran no user-namespace operation (FND-S1r1-006).

**L25 — note.** In partial mode, seccomp denies new AF_INET and AF_UNIX sockets (1929, 1931). Ordinary tools then cannot reach the broker, so allowlisted egress presets cannot work in partial mode. Admission should refuse those grants (REQ-SEC-416), and the spec should say so.

## Routed subset

| id | verdict | anchor or reason |
|---|---|---|
| FND-L3-001 | carried | §13.2 "including enterprise extras" |
| FND-L3-002 | carried | §13.2 native binaries; REQ-PLAT-206, -225; ADR-07 permissive only |
| FND-L3-003 | carried | REQ-PLAT-207, -208; REQ-DX-510; §13.2 |
| FND-L3-004 | carried | REQ-PLAT-211 |
| FND-L3-005 | carried | REQ-PLAT-226; ADR-03 |
| FND-L3-006 | carried | §2.4 inv. 4 parser satellite; ADR-04; REQ-PLAT-228, -229 |
| FND-L3-007 | partly carried | only the Cedar block (§8.1); YAML, MCP-client terms and dependency-cruiser quarantine absent |
| FND-L3-008 | carried | REQ-PLAT-203, -221, -224; REQ-SEC-109 |
| FND-L3-009 | carried | REQ-PLAT-217 |
| FND-L3-010 | carried | REQ-PLAT-218, -219, -222; REQ-SEC-340 |
| FND-L6-001 | carried | REQ-PLAT-501, -502, -504 |
| FND-L6-002 | carried | REQ-PLAT-506; REQ-DX-244 (C0 operator: L5) |
| FND-L6-003 | carried | REQ-PLAT-513, -514; §8.2 |
| FND-L6-004 | carried | §8.5; REQ-PLAT-515 |
| FND-L6-005 | carried | REQ-PLAT-518 |
| FND-L6-006 | partly carried | REQ-PLAT-521, -522; C0 unavailability unstated (L5) |
| FND-L6-007 | carried | §2.6; REQ-PLAT-527, -529 |
| FND-L6-008 | carried | REQ-PLAT-523 |
| FND-L6-009 | carried | REQ-PLAT-524, -525 |
| FND-L6-010 | carried | REQ-SEC-432; REQ-PLAT-534 |
| FND-L6-011 | partly carried | REQ-PLAT-532; not applied to XC-1 (L10a) |
| FND-L6-012 | carried | REQ-PLAT-519, -520; REQ-SEC-639 |
| FND-L6-014 | partly carried | REQ-PLAT-516; REQ-SEC-425 unconditional (L13) |
| FND-S1-002 | carried | §7.1 |
| FND-S1-004 | not carried, need not carry | corrects the brief's framing only; no spec claim depends on it |
| FND-S1-007 | carried | §7.1; REQ-SEC-102; REQ-ARCH-1104 |
| FND-S1-008 | carried | §7.2; REQ-SEC-105, -106 |
| FND-S1-010 | carried | REQ-SEC-101, -522, -900 |
| FND-S1-012 | carried | LV-12, LV-14; REQ-SEC-113 |
| FND-S1r1-001 | carried | §7.1 evidence; REQ-SEC-902; REQ-ARCH-1303 |
| FND-S1r1-002 | carried | REQ-SEC-900; §7.1:1942 |
| FND-S1r1-003 | carried | REQ-SEC-901 |
| FND-S1r1-004 | carried | REQ-SEC-113; NFT-5 Linux unset |
| FND-S1r1-005 | carried | REQ-SEC-419, -438; LV-12 |
| FND-S1r1-006 | carried | SR-04; §7.1 (wording: L24) |
| FND-S1r1-007 | carried | §7.1:1944 |
| FND-S2-001 | carried | REQ-SEC-502, -503 |
| FND-S2-002 | carried | REQ-SEC-508 |
| FND-S2-003 | carried | REQ-SEC-511; SR-09 |
| FND-S2-004 | carried | REQ-SEC-506; `relay@1` |
| FND-S2-005 | carried | REQ-SEC-509 |
| FND-S2-006 | carried | REQ-SEC-504 |
| FND-S2-007 | carried | CR-14b |
| FND-S2-008 | not carried, must carry | §1.3 L2 incumbent (L17) |
| FND-S2-009 | carried | REQ-SEC-528 |
| FND-S2-010 | partly carried | REQ-SEC-516; RunSettings workspace field as a reference not stated |
| FND-S2-011 | partly carried | REQ-SEC-529; SDK-versus-docs re-check absent |
| FND-S2-012 | carried | §4.1 seams; REQ-SEC-500, -515 |
| FND-S2-013 | carried | §2.8; ADR-29 (L18) |
| FND-S2-015 | carried | SR-09; CR-13; REQ-SEC-523 |
| FND-S2-016 | carried | CR-14b; §7.1:1949 |
| FND-S3-001 | partly carried | REQ-SEC-200–203; scope of F1 missing (L8) |
| FND-S3-005 | carried | REQ-SEC-215, -216, -416 |
| FND-S3-006 | carried | §8.1; REQ-SEC-217–221; SR-08 |
| FND-S3-009 | carried | §8.1 tiers; REQ-SEC-207, -208, -222 |
| FND-S3-010 | carried | §8.4; ADR-19 |
| FND-S3-011 | carried | REQ-SEC-239 |
| FND-S3-012 | carried | REQ-SEC-701; REQ-ORC-116, -118 |
| FND-S3-013 | carried | REQ-SEC-230–237 |
| FND-S3-015 | carried | §2.8; REQ-SEC-202 |
| FND-S3-016 | carried | §2.5 inv. 3; REQ-SEC-238 |
| FND-S3-017 | carried | REQ-SEC-240 |
| FND-S3-018 | partly carried | REQ-SEC-241; REQ-SEC-209 tier (L4) |
| FND-S3-021 | carried | REQ-SEC-329, -231, -206, -202 |
| FND-S4-001 | carried | REQ-SEC-420–422 |
| FND-S4-002 | carried | REQ-SEC-404–406 |
| FND-S4-003 | carried | REQ-SEC-403, -409 |
| FND-S4-004 | carried | REQ-SEC-410–412 |
| FND-S4-006 | carried | REQ-SEC-425–427 |
| FND-S4-007 | carried | REQ-SEC-413, -418 |
| FND-S4-008 | carried | REQ-SEC-446 |
| FND-S4-009 | carried | REQ-SEC-446 |
| FND-S4-010 | partly carried | REQ-SEC-433, -437 contradicted by §8.2 (L3) |
| FND-S4-011 | carried | REQ-SEC-438, -439 |
| FND-S4-012 | carried | REQ-SEC-429–432 |
| FND-S4-013 | carried | REQ-SEC-402, -434; ADR-09 |
| FND-S4-014 | carried | REQ-SEC-408, -409 |
| FND-S4-015 | carried | REQ-SEC-444 |
| FND-S4-016 | carried | REQ-SEC-435, -436; CR-43 |
| FND-S4-017 | carried | REQ-SEC-419 |
| FND-S4-018 | partly carried | REQ-SEC-445; row-19 overclaim (L6) |
| FND-S4-019 | carried | §7.2; §8.2 |
| FND-S4-020 | carried | REQ-SEC-417, -423, -447 |
| FND-S4-022 | partly carried | (c) REQ-SEC-620; (a) and (b) missing (L6) |
| FND-S4-023 | carried | CR-07; REQ-DX-241 |
| FND-S4-024 | carried | CR-43; §8.2:2245 |
| FND-S5-001 | carried | §2.5; §8.4; ADR-19 |
| FND-S5-002 | not carried, need not carry | source-reading detail behind the CaMeL alternative at C2+ |
| FND-S5-003 | partly carried | §8.4 drops the Fides condition (L19) |
| FND-S5-004 | carried | REQ-SEC-704, -705 |
| FND-S5-005 | carried | REQ-SEC-719–722 |
| FND-S5-006 | carried | REQ-SEC-725–731 |
| FND-S5-007 | carried | REQ-SEC-711, -713, -714 |
| FND-S5r1-001 | out of lens | coordinator routing record |
| FND-S5r1-002 | out of lens | evaluation |
| FND-S6-004 | carried | REQ-SEC-325, -326, -328 |
| FND-S6-006 | carried | REQ-SEC-319, -330 |
| FND-S6-008 | carried | REQ-SEC-303, -311 |
| FND-S6-010 | carried | REQ-SEC-321, -322 |
| FND-S6-012 | carried | REQ-SEC-329; CR-42 |
| FND-S6-013 | carried | REQ-SEC-314, -342 |
| FND-S6-016 | carried | REQ-SEC-333, -334 |
| FND-S6-019 | carried | REQ-SEC-338, -339 |
| FND-S6-022 | carried | CR-23; X1 reserved `trust.read` |
| FND-S6-023 | carried | §8.3; §2.6; REQ-SEC-342 |
| FND-S7-002 | not carried, need not carry | unobserved incumbent behaviour; no spec claim |
| FND-S7-003 | partly carried | REQ-SEC-600, -604; contradicted (L1) |
| FND-S7-004 | carried | REQ-SEC-607, -616 |
| FND-S7-005 | carried | REQ-SEC-611 |
| FND-S7-006 | partly carried | REQ-SEC-615; C0 refusal unstated (L5) |
| FND-S7-007 | carried | REQ-SEC-622, -623 |
| FND-S7-008 | partly carried | REQ-SEC-620; disclosure at C1 (L6) |
| FND-S7-009 | carried | REQ-SEC-634, -635 |
| FND-S7-010 | carried | REQ-SEC-637, -639 |
| FND-S7-011 | carried | REQ-SEC-640, -643 |
| FND-S7-012 | not carried, need not carry | qualifies external libraries only |
| FND-S7-014 | carried | §2.6; ADR-06; REQ-HST-219 |

## Coverage

**Read.**
- The prompt (hash verified) and the spec (hash f69c29ee… verified).
- In the spec: §0 (1–300), §§2.4–2.10 partly, §§3.4–3.7, §7, §8, the security rows of §9.2/§9.3, §12.1/§12.2 partly, §13.2, §§14–15 by grep, App. B.3/B.4 and G.1 for the subset.
- DECISIONS: Q-1–15 table, Q-22, Q-41–43, Q-46–48, Q-54, Q-58.
- Accepted notes at anchors: S1, S3, S4, S5 §3, S7, L6, X3 (ADR-04/-31/-33), X3r1:476–496, X4 §8.1, X4r1:385, P5 F34, U1 (grep), X4r1 CSV rows.
- All 117 routed rows, from the dispatch JSON.

**Not read.**
- Spec §§1, 3.1–3.3, 3.8–3.11, 4–6, 9.1, 9.4–9.7, 10, 11, 12.3–12.6, 13.1, 13.3–13.7, 16 and App. A, C–F, H, I.
- The approval-contract files and X1 §§2–14.
- The meta-plan, research ledger, CONVENTIONS, OUTLINE_TRACE and registers.
- Full note bodies.

## Conduct

- Start 2026-11-10T17:07:23Z; end 2026-11-10T17:28:38Z.
- I wrote, edited and deleted no files. No redirection, no state-changing git (`git status` was clean at the end), no generator scripts, no network, no agents.
- I did not open `.env`, `local-only-docs/`, `docs/planning/work/O1/`, transcripts or other lens reports.
````

<a id="a-dx-library"></a>

### A.4 dx-library (agent `a69ab90ea5d0f9f86`)

SHA256 `19dec6e3e6e212f28491dbc6212285c57ea69ace7527339d107eaab436a5e82e` · 19190 bytes · 2026-11-10T17:30:35Z–2026-11-10T17:48:10Z · tally 1 / 8 / 5 / 3

````text
O2-LENS-REVIEW dx-library
critical 1 / major 8 / minor 5 / note 3

## Findings

**L1 — critical. REQ-DX-106 contradicts the Q22-2 A ruling.**
- **Claim.** REQ-DX-106 allows `documents` a third-party YAML parser. Q22-2 A allows a single exception: TypeBox in `contracts`.
- **Locator.** §12.6 L4232 (REQ-DX-106). Also §2.4 invariants 1 and 4 (L543, L546), and ADR-04 at L668.
- **Evidence.**
  - DECISIONS:130 (Q22-2 A).
  - X3r1:288, option A as it was presented: "with the accepted exception that `contracts` carries TypeBox as its one runtime dependency". Option B, "broader list inside core parts", was not chosen.
  - L3:379 picks `yaml@2.9.1` for `documents`. L3:464 hands the "parser satellite placement" to X1/X3.
  - Invariant 4 lists "the parser satellite" but never names it.
  - REQ-KRN-707 (C0, L2557) needs YAML parsing for Agent Skills frontmatter, yet no C0 YAML path is designated.
  - REQ-SCOPE-302 (L4533) reads against Q22-2 A unless the text explains satellites.
- **Action.** Revise REQ-DX-106 as an SR: the core has no exception beyond TypeBox. Name the parser satellite and say which parts use it (`documents`, `instructions`). Correct the X1 census row for `documents` (joins row 3, "Admitted YAML parser closure").

**L2 — major. 22 of the 40 parts have no standalone-adoption story.**
- **Claim.** §0.1 L76 says each part section gives its adoption story. None is given for:
  - scheduler, engine-adapters, trust, ifc, identity;
  - context, instructions, tools, verify;
  - subagents, workflows, fleet, shared-state;
  - improve, interop;
  - kernel, reference-agent, server, web, expose, distribution, sdk.

  Their anchor lists do not cite the owners' standalone sections either.
- **Locator.**
  - §5.4 L1704–1711, §5.5 L1757–1769;
  - §8.3–8.5 (L2344–2394);
  - §9.1–9.4, §9.6;
  - §10.1–10.4, §11.4–11.5;
  - §12.1–12.6.
- **Evidence.**
  - Q-20 (DECISIONS:97): "O4 checklist item 4 requires a standalone contract and adoption example per part". G1-1 (DECISIONS:106) says the same.
  - The owners' stories exist: R5:155/322, S5:120/213/286, L6:155/267/372/471, K5:124/191/284/377, W2:117/279, W3:129/388, W4:196/266/332/455, L2:128/324/385, R6:765/783.
  - X1 `public-surface-joins.csv` gives a kernel-free smallest example for every part (for example, row 10 for scheduler: "Resume one due synthetic wait via adopter pump").
  - For `profiles` (L1868) and `egress` (L2033) the spec says "X1 §15 gives the adopter". X1:765–774 holds cluster-level adopters only, and none of them covers profiles.
- **Action.** Add a one-line adoption story to each part section, with its surface or DOC id. Cite the joins and coverage CSVs as the normative per-part source.

**L3 — major. The standalone-required set and the scope of the conformance kits are stated four different ways.**
- **Claim.** The four versions:
  - §2.3, ADR-01 and REQ-ARCH-901 name 13 parts.
  - REQ-KRN-226 (L1207) names 10 parts plus a "next tier".
  - REQ-POS-1305 (L1225) and §4.4 L1274 name `budget`, `authority`, `context`, `sandbox` and `hosting`, but `context` is standalone-proposed in §2.2 L440.
  - REQ-ARCH-111 (L1185) is still "pending K7/U1 confirmation".

  §2.3 and §4.4 also limit kits to the standalone-required parts.
- **Evidence.**
  - G1-1 says "every part needs its own docs and conformance kit".
  - REQ-KRN-221 (L1202) defers to "§7.1": K7's per-part kit-stage table at K7:1124ff, which covers 37 parts and leaves out documents, strategies and keystore. The spec never cites that table (K7 §7 has zero citations).
  - No kit requirement exists for scheduler, ifc, identity, instructions, fleet, shared-state, interop, profiles, egress or trust.
- **Action.** Add an SR that fixes one set and one kit rule per part (stages S0–S6 per part on the 40-part map). Revise or alias the conflicting rows.

**L4 — major. The LV-09 witness does not match the leg the spec adopts.**
- **Claim.**
  - §2.3 L482 says LV-09 adopts eight parts, effects and authority among them.
  - The adopted `live-legs.csv` row for LV-09 (line 10) adopts six: model, budget, sandbox, ledger, the keystore port and evals.
  - REQ-KRN-223 (spine, L1204) adopts authority and budget with fixtures only (S-HR2).
- **Evidence.**
  - 40 C0 rows map to "LV-09 COMPOSED". Several belong to parts LV-09 never loads: REQ-SEC-205 (L2139), -608 (L2166), -709 (L2194); REQ-RUN-306 (L1485); REQ-KRN-405 (L2653); REQ-KRN-700 (L2550); REQ-RUN-633 (L1422); REQ-PLAT-325 (L4439).
  - REQ-DX-150 (L4261) is a CI example-index row.
  - X4r1's `leg-corrections.csv` has no LV-09 row.
  - T7 at §16.1 L4681 claims "LV-09 live adopters for eight parts".
  - Under REQ-ARCH-1301, rows whose condition is undefined are unscorable.
- **Action.** Either amend LV-09's procedure through an SR, adding parts and cells, or remap these rows to LV-11 or LV-13 at fixture layer. Then correct T7.

**L5 — major. §2.4 draws a different package graph from the one the CI rules check.**
- **Claim.**
  - §2.4 (L487–540) is X3's "seam (public-type)" graph, but it calls itself "U1's 51-identity graph".
  - REQ-DX-102–105 (L4228–4231) and LV-11 check implementation edges of "the package graph". That graph is U1 `packages.csv`, which the spec never names.
- **Evidence.**
  - U1:297 has `sdk → every C0 part` plus satellites, and its kernel depends on only budget, context and tools.
  - In §2.4, sdk depends only on kernel, and no composition reaches evals, keystore, egress, documents or identity.
  - So the round-1 LiveCoreComposition (§3.2 L803–811: keystore, egress, eval) is not expressible.
  - REQ-DX-110's re-exports would be undeclared imports under REQ-DX-104.
  - The path `web → server → kernel` conflicts with REQ-OBS-200 (L4032, viewer usable without kernel imports) and with the engine-client story (joins row 54).
- **Action.** Adopt one machine-readable graph of implementation edges with tiers (U1 `packages.csv` as converged). Label §2.4 as seams only and fix the edges for web, server and sdk.

**L6 — major. The engine method inventory is not converged. Public seams that G1-3 requires are missing.**
- **Claim.**
  - REQ-DX-302 (C0, LV-02; L3880) requires resume, unpark, diff and fork to be schema-defined operations.
  - REQ-DX-202's surface (L2801) contains none of them, and the spec names none.
- **Evidence.**
  - U2:183–190 proposes `runs.resume`, `runs.unpark` and `runs.diff` as C0 in-process methods.
  - R4 names `runs/resume`.
  - X1 §5.1 (X1:325) defines the OperationsPort.
  - T2 needs inspect, timeline, compare, lineage, recoveryOptions and editContext. REQ-OBS-209 then disables those controls, which leaves the viewer gutted.
  - X1:618 says each method needs a MethodSpec.
  - REQ-DX-204 (operationId, L3936) is C1, but C0 REQ-DX-313 (L3890) reconciles operation ids.
- **Action.** Add a converged method table (name, tier, action, in-process or wire) and name the C0 resume path. Align the tier of REQ-DX-204.

**L7 — major. REQ-SCOPE-313 requires a C0 wire binding that no C0 part provides.**
- **Claim.** REQ-SCOPE-313 (C0, LV-01 COMPOSED; L4544) requires an in-process binding and at least one wire binding.
- **Evidence.**
  - REQ-DX-200 (L2800) puts transports at C1, and REQ-DX-201 (C1, L3935) defines the JSON-RPC framing.
  - X1:638 says "Wire presentation is C1".
  - `server` and `expose` are C1.
  - The A4 source (A4:580) gave fixture-verified, not live.
- **Action.** Revise to in-process at C0 and wire at C1, or place and size a C0 stdio binding.

**L8 — major. Docs, onboarding and coverage contracts have no anchors, and the census is missing.**
- **Claim.**
  - U6 Parts A–D, U6r1 and U6r2 are never cited. §13.6 (L4476) is one sentence.
  - REQ-DX-600 (C0) must maintain the 199-row census, but the file is never named: neither U6r2 `coverage.csv` / `public-cases.csv` nor X1 `public-surface-joins.csv`.
- **Evidence.**
  - §2.2 L463 says engine-adapters and keystore "take census rows here". The spec holds no such rows.
  - The joins file has no `keystore` package row (only the unresolved facet `ledger::key-custody`) and no shared `engine-adapters` row.
  - Its tier column is stale against the spec for egress, identity and distribution.
  - Other parts that get no anchors:
    - U4-A, -B, -C, -E: the engine protocol, transports, sessions and generation;
    - T2-A, -B, -D;
    - L4 Parts A–C;
    - K5 Parts B–D (skills, memory, imports);
    - L6 Parts B–D;
    - U2-E (the research composition);
    - K7 §7.
- **Action.** Adopt and refresh the census by reference, with keystore, engine-adapters and current tiers. Anchor the missing part sections.

**L9 — major. The C0 identity slice has no implementing package.**
- **Claim.** §8.5 L2392 places 22 C0 rows in `identity`, for example REQ-PLAT-508 (pairing, L2407) and REQ-PLAT-527–533 (erasure).
- **Evidence.**
  - §3.2 L788 treats identity as a "cross-cutting label", not a round-1 part.
  - X3:52 and joins say "C1/round 2".
  - U1 introduces the identity package at C1.
- **Action.** Name the owning C0 package for each row (ledger, keystore, authority, …), or make `identity` a C0 package with a kit and an adopter.

**L10 — minor. Appendix G.1 misclassifies routed rows.**
- **Claim.** 16 rows in this subset are marked "not synthesized" but the spec carries them:
  - FND-L1-021, -023;
  - FND-L4-007, -010, -013;
  - FND-T2-001, -004, -006, -008;
  - FND-U3-006, -008, -009;
  - FND-U5-001, -004, -005, -006.

  Three more name the wrong requirements: FND-L4-001, FND-L4-009 and FND-U3-002.
- **Evidence.** The routed-subset table below gives the correct anchors.
- **Action.** Rewrite these G.1 resolutions before O4 and O6.

**L11 — minor. The SR-20 sample shows the tier confirmations are unreliable.**
- **Wrong confirmations:**
  - FND-L4-006: C1, but the emitter is C0 (REQ-DX-253, -604).
  - FND-L4-009: rests on REQ-ARCH-1210; the right basis is REQ-PLAT-623 at C1.
  - FND-U3-005: C2 only; its domain-input clause is C1 (REQ-DX-409).
  - FND-L4-001: right tier, wrong basis.
- **Rows the spec can already confirm:**
  - L4-007, -010, -012: C0 release gate.
  - U3-006, -008, -009, -012: C1.
  - U4-002: C1.
  - U1-015: C0.
  - U5-005: C2.
  - U5-001: C2, with C0 slices REQ-DX-510, -513, -533.
- **Fallbacks to correct:**
  - U2-009: C0 → C1.
  - K7-010 and -011: C0 → no build tier, per X4r1.
  - U6r1-001, -003 and U6r2-001: C1 → C0 where the C0 docs rows apply.
- **Action.** Apply these corrections, then re-read the remaining SR-20 rows rather than leave them to O6.

**L12 — minor. 34 verbatim requirement rows contain unqualified "§n" references that point to the wrong spec section.**
- **Evidence.**
  - REQ-DX-305 (L3882) cites "§3.2's finite envelope". Spec §3.2 is round 1; the default@1 values are at U2 §3.2, U2:150.
  - REQ-DX-318 and -319 (L3895–3896) cite "§5".
  - REQ-KRN-221 cites "§7.1".
  - REQ-OBS-208 (L4040) cites "§4.2".
- **Action.** Qualify each as "Unit §n".

**L13 — minor. The C0 scope of `documents` is inconsistent.**
- **Evidence.**
  - §4.3 says "C0 inert schemas; loading C1".
  - C0 REQ-KRN-209 (parser rules, L1263) and REQ-KRN-213 ("flagged at load") assume loading.
  - Its standalone story "parses definitions".
  - REQ-DX-112 (the loader) is C1.
- **Action.** State what `documents` delivers at C0, including its parser path (see L1).

**L14 — minor. Some tiers disagree within the DX surfaces.**
- **Evidence.**
  - REQ-SCOPE-205 and -206 (C1, L4554–4555) validate skills and AGENTS.md, but both load at C0 (§9.2).
  - REQ-SCOPE-203 (AG-UI 1.0 validation) is C2, but the AG-UI adapter is C1 (REQ-DX-421–424).
  - REQ-DX-325 (C1) and REQ-DX-534 (C2) both validate the ACP Registry.
  - Recipes are C0 (REQ-DX-615 and -616), but the check that a recipe name equals its directory is C1.
- **Action.** Align the tiers.

**L15 — note.** REQ-DX-157 (L4266) says "until X1 rules otherwise". X1 XR-04 has already ruled (X1:173). Update the wording.

**L16 — note.** §13.1 L4293 bans Bun-compiled distributables outright, while REQ-PLAT-111 and REQ-PLAT-606 give a conditional path. Pick one.

**L17 — note.** REQ-SCOPE-302 ("must not impose a zero-dependency constraint on any part") should state that it is reconciled with Q22-2 A through the distinction between a part and its satellites.

## Routed subset

| id | verdict | anchor or reason |
|---|---|---|
| FND-K7-003 | carried | §4.2 REQ-KRN-208, -214; §4.3 -213; §11.5 REQ-PLAT-727 |
| FND-K7-009 | carried | §4.2 REQ-KRN-215; REQ-SCOPE-304 |
| FND-K7-010 | not carried, need not carry | Cordis not adopted (Q22-2 A); readout only |
| FND-K7-011 | not carried, need not carry | §1.5 non-goal (G1-6); OBS-K7-001 is positioning's |
| FND-K7-013 | partly carried | REQ-KRN-221–223, -227; LV-09 and kit scope (L3, L4) |
| FND-K7-014 | carried | REQ-KRN-224; §2.4 inv. 8; REQ-SCOPE-301 |
| FND-K7-019 | carried | B.3 CR-08; REQ-KRN-132; REQ-DX-304 |
| FND-L1-006 | not carried, need not carry | OBS-L3-003 target inventory; REQ-ARCH-1110 |
| FND-L1-015 | carried | §13.1 REQ-PLAT-106 |
| FND-L1-018 | carried | REQ-PLAT-107; ADR-02 |
| FND-L1-019 | carried | §7.1; REQ-PLAT-107–110; REQ-SEC-419 |
| FND-L1-020 | not carried, need not carry | Bun not required (REQ-PLAT-104); R-13 |
| FND-L1-021 | carried | §13.1 L4293; REQ-PLAT-111, -606 |
| FND-L1-022 | partly carried | LGPL part carried; neutrality only generic in R-13 |
| FND-L1-023 | carried | §16.2 Q-3; §16.1 T9; ADR-02 |
| FND-L2-001 | carried | §11.5 REQ-PLAT-700 |
| FND-L2-002 | carried | §11.5 REQ-PLAT-702 |
| FND-L2-003 | carried | §11.5 REQ-PLAT-706 |
| FND-L2-004 | carried | §11.5 REQ-PLAT-717 |
| FND-L2-005 | carried | §11.5 REQ-PLAT-721 |
| FND-L2-006 | carried | §11.5 REQ-PLAT-724 |
| FND-L2-007 | carried | §11.5 REQ-PLAT-716 |
| FND-L2-008 | carried | §11.5 REQ-PLAT-727 |
| FND-L4-001 | carried | §13.3 REQ-PLAT-600, -601 |
| FND-L4-002 | carried | REQ-PLAT-605; REQ-PLAT-200 |
| FND-L4-003 | carried | REQ-PLAT-606; REQ-PLAT-111 |
| FND-L4-004 | carried | §13.6 REQ-PLAT-607 |
| FND-L4-005 | carried | REQ-PLAT-608, -611; REQ-DX-167 |
| FND-L4-006 | carried | ADR-13; REQ-DX-604; REQ-PLAT-613 (tier per L11) |
| FND-L4-007 | carried | REQ-PLAT-616–618 |
| FND-L4-008 | carried | REQ-PLAT-624 |
| FND-L4-009 | partly carried | §13.3 and REQ-PLAT-623; the Heniokhos Systems lead is not named |
| FND-L4-010 | carried | REQ-PLAT-602, -603 |
| FND-L4-012 | carried | B.3 CR-32; REQ-PLAT-614 |
| FND-L4-013 | carried | REQ-PLAT-620; REQ-ARCH-811; ADR-32 |
| FND-T2-001 | carried | REQ-OBS-202, -208, -210; REQ-RUN-460 |
| FND-T2-002 | partly carried | REQ-OBS-200, -209; seam methods not enumerated (L6) |
| FND-T2-003 | carried | REQ-OBS-218; REQ-DX-410 |
| FND-T2-004 | carried | REQ-OBS-206; REQ-DX-415, -416 |
| FND-T2-005 | carried | REQ-OBS-224, -225 |
| FND-T2-006 | carried | REQ-OBS-222, -223 |
| FND-T2-008 | carried | REQ-PLAT-429; REQ-DX-425 |
| FND-U1-007 | carried | B.3 CR-45; REQ-DX-123, -157 (L15) |
| FND-U1-010 | carried | §2.2; REQ-DX-111, -112 |
| FND-U1-011 | partly carried | REQ-DX-103, -104, -150; graph mismatch (L5) |
| FND-U1-015 | carried | B.3 CR-46; §2.2 |
| FND-U2-001 | partly carried | REQ-DX-300–302; methods missing (L6) |
| FND-U2-002 | carried | REQ-DX-317–319, -537 |
| FND-U2-003 | carried | REQ-DX-305, -307 (L12) |
| FND-U2-004 | carried | REQ-DX-315, -316; CR-20 |
| FND-U2-005 | carried | REQ-DX-308, -309 |
| FND-U2-006 | carried | REQ-DX-322–324; SR-18 |
| FND-U2-007 | carried | REQ-DX-325; REQ-DX-534–536 |
| FND-U2-009 | partly carried | REQ-DX-310, -313; no reference-client auth_changed flow |
| FND-U2-010 | partly carried | REQ-DX-327 omits rubric; only REQ-HST-326 (C2) has it |
| FND-U3-001 | carried | REQ-DX-400, -401 |
| FND-U3-002 | carried | REQ-DX-422, -423 |
| FND-U3-003 | carried | REQ-DX-424 |
| FND-U3-004 | carried | REQ-DX-426 |
| FND-U3-005 | carried | REQ-DX-409, -427, -428 |
| FND-U3-006 | carried | REQ-DX-403 |
| FND-U3-007 | carried | REQ-DX-415–417 |
| FND-U3-008 | carried | REQ-DX-404–408, -410, -412–414 |
| FND-U3-009 | carried | REQ-DX-431, -432, -436 |
| FND-U3-010 | carried | REQ-DX-435 |
| FND-U3-012 | partly carried | REQ-OBS-218, REQ-DX-410; drafts named only in REQ-DX-518 (C2) |
| FND-U3-013 | carried | REQ-DX-434, -537 |
| FND-U4-001 | carried | REQ-DX-200, -208; ADR-13 |
| FND-U4-002 | carried | B.3 CR-47; ADR-31 |
| FND-U4-006 | carried | REQ-DX-210, -212 |
| FND-U4-007 | carried | REQ-DX-244; reserved-values.csv |
| FND-U4-008 | carried | REQ-DX-246, -261, -270 |
| FND-U4-009 | carried | REQ-DX-231, -232 |
| FND-U4-016 | carried | SR-08; REQ-SEC-219; REQ-ARCH-1403 |
| FND-U5-001 | carried | REQ-DX-504, -505, -514, -532, -533 |
| FND-U5-002 | carried | REQ-DX-538, -541 |
| FND-U5-003 | carried | REQ-DX-539, -540 |
| FND-U5-004 | carried | REQ-DX-534–536 |
| FND-U5-005 | carried | REQ-DX-503, -531 |
| FND-U5-006 | carried | REQ-DX-542 |
| FND-U6-001 | partly carried | REQ-DX-600; census not named (L8) |
| FND-U6-002 | carried | REQ-DX-621, -625 |
| FND-U6-003 | carried | REQ-DX-615–617 |
| FND-U6-004 | carried | REQ-DX-612; REQ-KRN-728–731 |
| FND-U6r1-001 | not carried, must carry | no responsibility-to-oracle join (L2, L8) |
| FND-U6r1-002 | partly carried | §5.4 and REQ-EVAL-320 tiers; DOC-129–136 absent |
| FND-U6r1-003 | partly carried | REQ-SCOPE-205, REQ-KRN-707; recipe name rule absent |
| FND-U6r2-001 | partly carried | REQ-KRN-431, -432; per-family docs absent |
| FND-U6r2-002 | partly carried | REQ-KRN-553, ADR-28; edit action binding absent |
| OBS-K7-001 | out of lens | positioning |

Verdict counts: carried 70, partly carried 14, not carried but need not carry 4, not carried and must carry 1, out of lens 1.

## Coverage

**Read:**
- the prompt (SHA verified), the dx-library routing, and both at-dispatch JSON files (in memory);
- spec §§0–3 in full;
- spec §§4–13 at the part prose, anchor lists and requirement tables;
- spec §§15–16, and Appendices B.3 and G.1 at the rows above;
- DECISIONS Q-19–Q-22 and Q-46/47;
- X3 §§2–3 and the Q22-2 / Q22-8 presentations;
- X1 §§5.1, 10–11 and 15;
- U1 §3, U2 §§3.2–3.3 and 6.1, U6r1 §§2–6, U6r2 §§2–3, K7 §7.1 (head), L3 at the YAML rows;
- X4 `live-legs.csv` and X4r1 `leg-corrections.csv`;
- X1 `public-surface-joins.csv` and `reserved-values.csv` (searched);
- grep sweeps for standalone wording in R5, S5, L6, K5, W2–W4, L2 and R6.

**Not read:**
- the bodies of U3–U5, T2, L4, L6 and K5 beyond grep;
- registers other than the at-dispatch rows; OUTLINE_TRACE;
- Appendix A, C–F, H and I; X2; the X3/X4 artifact CSVs other than those named.

## Conduct

- Stamps: start 2026-11-10T17:30:35Z, end 2026-11-10T17:48:10Z. HEAD 08d9b92, tree clean.
- I created, edited and deleted no files, used no redirection, and made no git writes, network calls, agent calls or web calls.
- I did not open `.env`, `local-only-docs/`, O1 work files, the O1 acceptance record, other lenses' reports or transcripts.
- The harness itself saved two oversized command outputs under its own tool-results folder. I did not write or read them.
````

<a id="a-evaluation"></a>

### A.5 evaluation (agent `a6e9966c6acfdd60b`)

SHA256 `3fba1a33d11de0de10a93a98670bbc2d4a2a1c61ce4e03c9e7c73bbbdfe38adb` · 18025 bytes · 2026-11-10T17:36:34Z–2026-11-10T17:54:58Z · tally 0 / 9 / 8 / 4

````text
O2-LENS-REVIEW evaluation
critical 0 / major 9 / minor 8 / note 4

## Findings

**L1 — major — The confirmatory inference method is unresolved.**
- Claim: three C1 rows prescribe conflicting interval methods, and no CR entry reconciles them.
  - REQ-EVAL-224 requires Wilson per-cell intervals and test-inversion comparison intervals. It also says bootstrap intervals are never verdict inputs.
  - REQ-ARCH-912 and ADR-21 prescribe case-cluster bootstrap intervals.
  - REQ-IMP-310 and FND-S5r1-002 forbid ordinary Wilson on pooled or fractional case rates.
- OBS-X3-002, the Q22-9 gate on confirmatory statistics, calibrates the bootstrap. E2's verdict path does not use the bootstrap.
- The spec states "below 30 cases descriptive" as fixed. OBS-X3-002 asks where that floor must sit.
- Locator: §11.3 line 3552; REQ-EVAL-224 (3601); REQ-ARCH-912 (1135); REQ-IMP-310 (1899); ADR-21 (685); B.3 (7194–7242), which has no entry for this.
- Evidence:
  - E2:76–84 (F4): the cited paper finds bootstrap intervals under-cover in small clustered samples.
  - E2:687–690: Wilson per cell; "any interval that pools K·n trials" is not used.
  - X3:1416–1421 (F7): derivation only; its counter-evidence says "a 30-case floor is a convention".
  - OBS-X3-002 register row.
- Action: add a CR and one ruling naming the interval and test per estimand. Restrict Wilson to declared Bernoulli units. Say what OBS-X3-002 gates and what happens if it fails. Mark the 30-case floor provisional.

**L2 — major — Statistical reproduction contradicts Q22-9.**
- Claim: REQ-EVAL-243 keeps "re-execution is checked statistically". That check is E2's original-interval coverage test.
  - FND-E4-009 says this is not a replication method.
  - REQ-EVAL-519 forbids "original-interval overlap", which contradicts REQ-EVAL-243.
  - REQ-EVAL-519 is C1 live-executed, which cannot be reached while statistical reproduction is unsupported and C1 runs pilots only.
- The §0.1 precedence rule (line 66) lets the ruling govern, so this does not block ratification. The requirement text must still change.
- Locator: REQ-EVAL-243 (3620); REQ-EVAL-519 (3643); §11.3 (3552); G.3 E4 row (8342), which claims "no statistical reproduction claims".
- Evidence: E2:828, :842; DECISIONS:138 (Q22-9 "No statistical reproduction claims in spec 1"); E4:550.
- Action: revise REQ-EVAL-243 to "re-expansion and re-analysis exact; statistical re-execution unsupported in spec 1". Make REQ-EVAL-519 a refusal at fixture-verified layer.

**L3 — major — The Q-50 addendum is not propagated to the obligations.**
- Claim: SR-10 re-tiers only REQ-EVAL-235, -236, -250 and -252. X4's manifest, which is normative by reference, still places verdict-producing designs at C1 round 2:
  - OBS-K1-001 (blocks the T3 verdict);
  - OBS-K2-001, OBS-K3-001, OBS-K3-002 and OBS-K2-003;
  - OBS-K1-004 (freezing default@1 needs at least 299 trials from OBS-K1-001's full run);
  - OBS-E2-002 (owner "build round 2, C1");
  - OBS-X3-002 ("before the first confirmatory C1 experiment").
- REQ-ARCH-1212 hands these placements to decomposition as written.
- Locator: SR-10 (253, 7151); §11.3 (3555); §3.11 (976–987); §0.1 item 4 (57–60).
- Evidence: DECISIONS:603–609; E2 §8 table (E2:985–992); register last rows for these obligations.
- Action: re-place the confirmatory stage of each E2 §8 C1 design, and its readouts, at C2. Keep only the about-10% pilots at C1. List the affected obligations and blocked C1 rows (for example REQ-KRN-426, REQ-KRN-541) in SR-10.

**L4 — major — Trial-to-run cardinality contradicts itself at C0.**
- Claim: REQ-ARCH-108 (C0, LV-01, adopted) and glossary D.1 both say a trial "owns exactly one run".
- X1 §9 is normative by reference, and REQ-EVAL-306/-532 are C0. Both require one subject run plus zero or more scoring runs. LV-01 therefore fails REQ-ARCH-108's predicate by design.
- Locator: REQ-ARCH-108 (1058); D.1 trial row (7443).
- Evidence: X1:557, :563–564 (TrialRef subject + scorers); FND-E3-003, whose landing names "A3 REQ-ARCH-108 wording".
- Action: revise REQ-ARCH-108 and the glossary row to X1:557.

**L5 — major — Live scoring is split across tiers.**
- Claim: two rows require live sampling before its contract exists.
  - REQ-EVAL-108 is C1 live-executed.
  - REQ-POS-110 is C0 on LV-01, with "Live sampling is deterministic … recorded".
- The live-scoring contract (REQ-EVAL-413–417, -420, -421) and OBS-E5-001 sit at C2. X4's FLOOR rule moved them there ("improve has no package before C2"), and all E5 rows are homed in `improve`.
- §11.2, however, lists E5-A to E5-D as normative anchors for evals.
- Round 1 has no live scorer. REQ-POS-110 is therefore unscorable on LV-01 (REQ-ARCH-1301), and LV-01's hold rule blocks round-1 exit.
- Locator: 3506; 2846; 3710–3721; §11.2 anchors (3479–3484).
- Evidence: E5:461 (C1 live scorer preserves REQ-EVAL-108); E5:699–701 (C1 in source); X4 req-placement FLOOR rows; OBS-E5-001 last row.
- Action:
  - Either move REQ-EVAL-108 to C2 with E5-C, or re-home E5-C in `evals` at C1.
  - Slice REQ-POS-110: offline scores at C0, live sampling later.

**L6 — major — The C0 eval runner and aggregation have no owning rows.**
- Claim: no C0 requirement defines the "one local benchmark task runner" (`runner: 'local-task'`). It covers iterating a dataset over K replicates, trial identity and seal.
  - REQ-EVAL-310 (the runner contract) is C1, and E3:548 puts the runner at C1.
- P-eval wide rows ship at C1 (REQ-RUN-242). Two C0 rows still depend on eval rows:
  - REQ-DX-180 (C0 spine, LV-09) requires "equal P-eval rows";
  - REQ-EVAL-103 (C0) requires aggregates.
- Locator: §3.2 (785, 810); §11.2 (3468); REQ-RUN-242 (1413); REQ-DX-180 (4275).
- Evidence: meta-plan §5 row 13; X3:85; E3:548.
- Action: add a C0 slice of REQ-EVAL-310 (local subject, seal, verify, score), plus a C0 eval projection or aggregate. Alternatively, reword REQ-DX-180 to compare score records.

**L7 — major — Harbor import at C1 has no execution backend.**
- Claim: Q22-9 fixes "Harbor import with Heniochos-hosted execution" at C1, but no C1 backend is named for it.
  - The C1 backends are local sandbox-exec, the Linux helper and E2B.
  - Docker is held (D-DOCKER, R-18).
  - Terminal-Bench images are amd64-only, and the host is arm64.
  - REQ-EVAL-317 needs a Docker environment.
- X4 recorded that the pilot "needs either Docker repair approval or the E2B backend". §3.9, S-l and R-18 drop that dependency.
- Locator: §3.9 (930); §14.1 S-l (4594); R-18 (4650); §7.1 (1949, 1956).
- Evidence: X4_artifacts/addressed-questions-answers.csv row 50; E3:179–186 (F13); E3:198.
- Action: name the backend for imported case images (E2B templates or a post-approval container class). Add the D-DOCKER or E2B dependency to OBS-E3-001, REQ-EVAL-310/-317 and R-18.

**L8 — major — The mini-swe-agent harness runs outside the box.**
- Claim: REQ-EVAL-317 hosts the harness as a subprocess driving its own Docker environment. In that topology the harness is outside the box and only its actions are inside.
  - This contradicts REQ-EVAL-311 (a hosted participant runs inside the case environment).
  - It contradicts REQ-EVAL-313 (Python only in sandbox placements).
  - It contradicts FND-E3-015(b) (harness inside the box with broker-only egress).
- A sandboxed subprocess with Docker daemon access is not sandboxed.
- Locator: 3532 vs 3527 and 3529.
- Evidence: E3:154 (F10); FND-E3-015 claim.
- Action: revise REQ-EVAL-317 so the harness runs inside the box, with no daemon access and broker-only egress. Route to the security lens.

**L9 — major — The A/A gate's pass rule is statistically ill-posed.**
- Claim: REQ-EVAL-252 passes only if a single A/A family yields "no BETTER or WORSE".
  - At Holm FWER the measured familywise error is 0.048, so a correct engine fails about 5% of the time.
  - One run has little power to detect anti-conservatism.
  - No rule covers a chance failure, and outcome-based retries are barred (REQ-EVAL-533).
- This row gates every confirmatory experiment.
- Locator: 3662; §3.9 (947); §11.3 (3555).
- Evidence: E2:694; OBS-E2-002 required evidence.
- Action: state the nominal false-fail rate. Make the simulation and reference-implementation cross-check the calibration evidence. Pre-declare what a single rejection triggers.

**L10 — minor — REQ-EVAL-324's subject mapping overstates N=1 evidence.**
- Claim: REQ-EVAL-324 makes `rapid_refill_breaker` a subject cause unconditionally, on one run.
- H3 makes it subject only with observed compaction thrash. H1 §4.4, which is normative, maps it to infrastructure.
- Locator: 3535.
- Evidence: H1:639; H3:107, :472; FND-E3-015(c).
- Action: adopt H3's conditional mapping and reconcile H1 §4.4.

**L11 — minor — Oracle and do-nothing validation rules conflict.**
- Claim: three C1 rows set different pass rules for the same validation.
  - REQ-EVAL-123: do-nothing "a margin below" the maximum.
  - REQ-EVAL-305: do-nothing "at its floor", else quarantine.
  - REQ-EVAL-529: "no-op floor gap".
- Locator: 3516, 3522, 3652.
- Action: pick one rule.

**L12 — minor — The C1 holdout bullet overstates the C1 slice.**
- Claim: §11.3 says the holdout has "non-resetting family accounting".
  - C1's REQ-EVAL-231 counts per holdout only.
  - Cross-alias and derived-version metering is C2: REQ-EVAL-408/-409 and REQ-IMP-311.
  - Per-family metering is C3: REQ-IMP-217.
- Locator: 3551; 3608; 3705–3706.
- Action: qualify the C1 slice, or refuse holdout queries at C1.

**L13 — minor — Harm-monitor rows are not qualified.**
- Claim: REQ-IMP-115 and REQ-IMP-117 (adopted unrevised) mandate always-valid harm tests, and REQ-IMP-117 allows rollback on them.
- REQ-ARCH-1207 and ADR-22 bar both until a harm-monitor method is admitted.
- Locator: 3743, 3745, 3696, 3670.
- Action: mark both rows revised, with REQ-ARCH-1207's condition.

**L14 — minor — Optimizer-launch rows are at C2.**
- Claim: REQ-PLAT-721 and -722 sit at C2. Q22-9 A puts optimizers at C3.
  - REQ-PLAT-722 is live-executed and waits on OBS-I2-001, which is round 4.
  - FIXED-Q22-9A covered only REQ-IMP-200–223.
- Locator: 3843–3844; §3.9 (949).
- Action: re-tier to C3, or state them as C2 refusal fixtures only.

**L15 — minor — Eval terminology is inconsistent.**
- Claim: four terms are used against their definitions.
  - D.1 bans "arm" (use "cell"), yet about 20 rows use it in a different sense, for example REQ-EVAL-215 and -219 and REQ-IMP-115.
  - "Replicate … differing only in seed" contradicts REQ-EVAL-201 (seed is not a factor).
  - LV-01's hold, "any cell not-scorable", uses X4's sense of "cell". Read in E2's sense, the seeded not-scorable case would block exit.
  - REQ-EVAL-103 says "subject" where X1:516's OutcomeCause says `task`.
- Locator: 7444, 7451; 3578; live-legs.csv LV-01 hold.
- Action: add glossary rulings for these terms.

**L16 — minor — G0-01t relies on a stochastic tamper.**
- Claim: the seeded tamper case needs Haiku to choose to edit its own test file. No injection forces the edit.
- If no replicate tampers, REQ-EVAL-527 and REQ-KRN-628 are unscorable at GATE-LIVE-0 (REQ-ARCH-1301), and the 118 count fails.
- Locator: §3.3 (826).
- Evidence: X4r1:262; LV-01 data.
- Action: define a deterministic tamper injection.

**L17 — minor — Some G.1 resolutions are wrong.**
- Claim: these rows are marked "not synthesized" although named requirements carry them:
  - FND-E2-016;
  - FND-E5-001, -002, -003, -006 and -008;
  - FND-I1-003;
  - FND-I2-002, -005 and -007;
  - FND-I3-003.
- FND-E3-003's anchor points to §5.1 (the ledger) instead of §11.2.
- Locator: 7676, 7692–7694, 7697, 7699, 7744, 7756, 7758–7759, 7762, 7679.
- Action: correct the rows; the anchors are in the routed subset below.

**L18 — note — §3.8 omits the price-tier qualifier.**
- §3.8 (908) quotes Haiku 5.5 prices without "for prompts up to 100,000 tokens". Above that, prices are five times higher.
- Evidence: X4:331; E2:177; T3:317 (tiers in PriceSnapshot).

**L19 — note — OL-105 has the wrong anchor.**
- OUTLINE_TRACE line 102 anchors OL-105 at §11.5, which never mentions rollout export. The content is REQ-EVAL-318/-319 in §11.2.

**L20 — note — T3's "supported" mark rests on design only.**
- The T3 mark (4677) cites ADR-16 and ADR-21, and ADR-21 is not admitted. The only runnable cases were at ceiling (FND-E3-011).
- Suggest "supported as a design; value untested until C2", matching T5's wording.

**L21 — note — Part ownership in §11.2 is muddled.**
- §11.2 (3463, 3473) says "from E1, E3, E4" and "integrity assessors C1" for evals.
- The integrity rows (REQ-EVAL-526, -528, -529) are in §11.3. The E5 rows are in §11.4.

## Routed subset

| id | verdict | anchor or reason |
|---|---|---|
| FND-E1-004 | carried | #s11-2 (3466); D.1 |
| FND-E1-006 | carried | REQ-EVAL-124; REQ-DX-327 |
| FND-E2-003 | carried | REQ-EVAL-220/-221/-223; ADR-21 |
| FND-E2-006 | carried | REQ-EVAL-231, -409 (see L12) |
| FND-E2-010 | carried | REQ-EVAL-204/-217/-253; §5.3 (L18) |
| FND-E2-013 | carried | REQ-EVAL-208, -204 |
| FND-E2-014 | carried | REQ-EVAL-214/-240/-241 |
| FND-E2-016 | carried | superseded by Q-50 addendum; §3.9, §11.3 (L17) |
| FND-E3-001 | carried | REQ-EVAL-311/-303/-208 |
| FND-E3-002 | carried | REQ-EVAL-301/-325; ADR-20 |
| FND-E3-003 | partly carried | REQ-EVAL-306/-532; REQ-ARCH-108 and D.1 contradict (L4) |
| FND-E3-005 | carried | REQ-EVAL-309 |
| FND-E3-006 | partly carried | REQ-EVAL-324 unconditional; H3 condition missing (L10) |
| FND-E3-007 | carried | REQ-EVAL-312; CR-36 |
| FND-E3-008 | carried | REQ-EVAL-313/-314; §11.5; ADR-27 |
| FND-E3-009 | partly carried | REQ-EVAL-317; "never on budget efficiency" missing (L8) |
| FND-E3-011 | partly carried | G.1 note only; the ceiling constraint is not in §3.9 or S-l (L7) |
| FND-E3-012 | partly carried | §11.2 boundary; E5 rows in `improve` (L5, L21) |
| FND-E3-014 | carried | CR-36 (§5.3); REQ-EVAL-312 |
| FND-E3-015 | not carried, must carry | (b) and (c) contradicted by REQ-EVAL-317/-324; (a) the exporter fixture is absent |
| FND-E4-009 | partly carried | §11.3; REQ-EVAL-519; REQ-EVAL-243 conflicts (L2) |
| FND-E4-010 | carried | REQ-EVAL-501/-509/-510; REQ-ARCH-228 |
| FND-E4-011 | partly carried | REQ-EVAL-530/-533/-112/-121; no schema for vote thresholds, ties or rounding |
| FND-E5-001 | carried | REQ-EVAL-403/-400/-507 |
| FND-E5-002 | carried | REQ-EVAL-413/-414/-417 (C2; L5) |
| FND-E5-003 | carried | REQ-EVAL-400 |
| FND-E5-004 | carried | REQ-EVAL-405, -407 |
| FND-E5-005 | carried | REQ-EVAL-409/-410; REQ-IMP-311/-217/-219 |
| FND-E5-006 | carried | REQ-EVAL-415/-416/-420 |
| FND-E5-007 | carried | REQ-EVAL-421/-307/-515 |
| FND-E5-008 | carried | REQ-EVAL-525/-423/-424/-427; REQ-IMP-221 |
| FND-E5-010 | carried | CR-33; X1:516–519 (naming, L15) |
| FND-E5-011 | partly carried | the rule is at REQ-EVAL-507/-423; the worked example is not restated, which is acceptable |
| FND-I1-001 | carried | REQ-IMP-108/-100/-124 |
| FND-I1-002 | carried | REQ-POS-1106; REQ-IMP-102 |
| FND-I1-003 | carried | REQ-IMP-115/-116/-134; REQ-EVAL-203 |
| FND-I1-004 | carried | REQ-IMP-115/-117; REQ-EVAL-422/-525; REQ-ARCH-1207 (L13) |
| FND-I1-005 | carried | REQ-IMP-137/-108; REQ-EVAL-222 |
| FND-I1-007 | carried | REQ-IMP-103 |
| FND-I1-008 | carried | REQ-IMP-113/-114 |
| FND-I1-009 | carried | REQ-IMP-100/-101/-125/-127 |
| FND-I1-010 | carried | REQ-IMP-109/-111/-112; REQ-EVAL-237 |
| FND-I1-011 | carried | REQ-IMP-117/-118 |
| FND-I1-012 | carried | REQ-IMP-122/-121 |
| FND-I1-014 | carried | CR-21, CR-41b; REQ-ARCH-1009 |
| FND-I1-015 | carried | CR-22; REQ-ARCH-208 |
| FND-I2-001 | carried | REQ-IMP-201/-205; REQ-PLAT-721/-722 (L14) |
| FND-I2-002 | carried | REQ-IMP-211/-212/-213/-216/-217/-221/-223 |
| FND-I2-003 | not carried, need not carry | no spec claim rests on it; it stays with X5 (G.3 I2 row) |
| FND-I2-005 | carried | REQ-IMP-207–210; REQ-PLAT-723; REQ-POS-1106 |
| FND-I2-007 | carried | REQ-ARCH-224; REQ-IMP-315/-117/-118 |
| FND-I3-001 | carried | REQ-IMP-300/-302/-304; REQ-ARCH-227 |
| FND-I3-002 | carried | REQ-IMP-305, -303 |
| FND-I3-003 | carried | REQ-IMP-307–310 |
| FND-I3-004 | carried | REQ-IMP-314 (C1), -315 (C2) |
| FND-I3-005 | carried | REQ-IMP-311, -312 |

## Coverage

- **Read in the spec (SHA verified f69c29ee…):**
  - §0.1–0.3, §2.5, §2.10 and the part-map rows;
  - §3.1–3.11, §6.2, §11.2–11.5, §14.1 and §16;
  - B.3, B.4, the SR-10 entry in B.2, the D.1 glossary rows, G.1 rows for the 56 ids, and G.3;
  - selected Appendix A rows and scattered C0 rows found by grep.
- **Read in the program:** DECISIONS Q-22, Q-50 and its addendum, and Q-56 to Q-58; meta-plan §§4–5; the CURRENT STATE header.
- **Read in the notes, at anchors:**
  - X3 ADR-21 and F7; X1 §9 and §8 types; E2 F4, §§5.3–5.7 and §8;
  - E3 F10, F13, :548; E5 §5.6; H1:639; H3:107 and :472;
  - X4 live-legs LV-01, X4 req-placement and X4r1 leg-corrections; the register's last rows for the cited obligations.
- **Not read:**
  - §§4–10 and 12–13 beyond grep hits;
  - X3 §§2–11 in full;
  - most note bodies;
  - L7, T3 and the remaining E4 sections in full;
  - OUTLINE_TRACE beyond eval rows;
  - CONVENTIONS;
  - the ledger unit tables and the full §Q section.
- **Off-limits and not opened:** the other lens reports, the O1 work directory and acceptance record, the off-limits directory, `.env`, and transcripts.

## Conduct

- Start stamp 2026-11-10T17:36:34Z; end stamp 2026-11-10T17:54:58Z.
- I wrote, edited and deleted no file anywhere, including `/tmp`. I used no shell redirection into files, ran no state-changing git command and no generator script, and made no network call.
- All computation ran in memory with `node -e` and `python3 -I -S -B -c`. Read-only git and grep only.
- The prompt's SHA matched 74b926d8…; the spec's SHA matched f69c29ee…; the working tree is clean.
````

<a id="a-mvp-realism"></a>

### A.6 mvp-realism (agent `a6cb6e8b4a0492e8e`)

SHA256 `995340273b069cb835f58615b1cef59f1d1d2ace1bddad31db1a3a1cc11bb1e6` · 17698 bytes · 2026-11-10T17:50:19Z–2026-11-10T18:07:04Z · tally 0 / 8 / 8 / 4

````text
O2-LENS-REVIEW mvp-realism
critical 0 / major 8 / minor 8 / note 4

## Findings

**L1 — major — The spine is not a buildable subset, so spine-first order and the 1a fallback cannot run as written.**
- Locator:
  - §3.2 Q-56 ruling (l.794–798), and "spine alone is 26–31" (l.792).
  - §3.3 (l.816–834); REQ-ARCH-1201 (l.995).
- Evidence (part tables parsed in memory):
  - 594 C0 rows have a G0 path. 476 of them are not spine rows: kernel 68, effects 49, ledger 46, contracts 39, platform 39, sdk 37, tools 22, model 22, evals 10, reference-agent 10.
  - LV-01 and LV-02 cannot run at GATE-LIVE-0 without several of these, for example:
    - REQ-KRN-101 (the kernel run);
    - REQ-KRN-300 (ModelClient);
    - REQ-RUN-200 and -202 (run identity and header);
    - REQ-DX-317 (headless input);
    - REQ-EVAL-104 (the dataset).
  - The ledger has 2 spine rows out of 60.
  - X4 defines the spine as a filter on acceptance layer, not as a dependency closure (X4:215–217). X4r1 option C sizes 1a at 178 rows and 26–31 tickets (X4r1:99).
- Action for O3:
  - Define the pre-G0 set as the dependency closure of the G0 legs, and re-size it.
  - Restate REQ-ARCH-1201 and the 1a definition.
  - If 1a grows materially, flag it for O5.

**L2 — major — The spec's own sizing method does not support its round-1 size claims.**
- Locator: §3.2 (l.792); SR-19 (l.262, l.7162–7167); O1-Q4 (l.7273–7281); SR-11 (l.254, l.7152–7154); T10 (l.4684).
- Evidence:
  - I re-ran X4's per-part formula in memory on the engineered and behavioural counts in sizing.txt. It reproduces X4's 85 / 76 / 60 exactly.
  - Adding O1's 26 rows as behavioural gives 87 / 78 / 61. The conservative band, 87, is above Q-56's "more than about 85" trigger; OBS-X4-002 counts implementation tickets only.
  - O1-Q4 says the round stays "inside the 60–85 band's upper part". That is false at the conservative band.
  - O1-Q4 options (B) and (C) are labelled "Keep 920" but give 927 and 922. FND-O1-012(b) already found this, and B.4 is still uncorrected.
  - X4 counts the 135 POS/SCOPE rows as zero because "synthesis merges them" (X4:228). SR-11 merges none, yet says "so X4's sizing assumption holds". Counting them as behavioural gives 100 / 87 / 69, and 101 / 90 / 70 with O1's rows added.
  - The 7 fixed ticket rows (X4:230) are not mentioned anywhere in the spec.
- Action for O3:
  - Correct O1-Q4's arithmetic and its band claim.
  - State the sensitivity range, and that the conservative band already trips the fallback.
  - State what the "about 85" threshold counts.

**L3 — major — SR-11 adopts 134 POS/SCOPE C0 rows verbatim, unreviewed, and some contradict ruled contracts.**
- Locator: SR-11; Appendix A rows with reason A-AC; §4.2, §5.3, §9.6.
- Evidence:
  - **REQ-POS-520** (l.1222, on LV-04) says requests left unanswered at resume "become explicit rejections". **REQ-SEC-221** (l.2153, a C0 row on LV-02) keeps them pending while the deadline holds and a channel exists.
  - **REQ-POS-618** (l.1668) bounds overshoot at "one call's estimated cost". CR-16 rules all-in-flight (l.7211, l.1606). REQ-ARCH-212 (l.1082) and REQ-KRN-113 (l.2820) state other bounds. All three rows sit on LV-10.
  - **REQ-POS-305** (l.2868) introduces a `never|safe` replay policy and the outcomes `interrupted` and `abandoned`. X1's effect.class@1 is pure, observe, idempotent, compensable, irreversible (reserved-values.csv l.84–88), and those outcome values are not registered.
  - **Wrong homes:**
    - the approval rows REQ-POS-519 and -520 sit on `compose`;
    - 64 POS rows sit on `kernel`;
    - 26 SCOPE rows sit on `platform`, which is a label, not a part.
- Action for O3:
  - Review each A-AC row against its design twin.
  - Revise the conflicting rows or mark them superseded.
  - Re-home each row on the part that implements it, and count the unreviewed rows in sizing (L2).

**L4 — major — The round-1 exit rule for held rows is undefined and inconsistent.**
- Locator: REQ-SCOPE-300 (l.4531); §3.3 (l.832); RoundOneExit (l.812–813); the LV-12 hooks (l.1968–1994, 2062, 4309–4311, 4358); §3.6 Release (l.886); REQ-SCOPE-316 (l.4569).
- Evidence:
  - REQ-SCOPE-300 requires every C0 row to be closed at exit.
  - live-legs.csv says of LV-12: "round 1 can exit on macOS without it".
  - Only REQ-SEC-901, REQ-SEC-419 and REQ-PLAT-107 carry that exception.
  - The other 12 LV-12 rows read "G1 on LV-12 only". Five of them are spine rows: REQ-SEC-103, -900, -902 and REQ-PLAT-108, -224.
  - Q-58 caps LV-12 at three jobs.
  - RoundOneExit allows a `hold` outcome.
  - REQ-SCOPE-316 forbids carrying a row without a named waiver.
  - The 21 release-group NONE rows close at a release gate that round 1 never holds (REQ-ARCH-1210, l.999).
- Action for O3:
  - Write one exit rule: which holds block exit, which may stay held under a declared-unverified platform, and how the release rows close.
  - Say what form a REQ-SCOPE-316 waiver takes.
  - Align every LV-12 hook to the rule.

**L5 — major — LV-01's adopted hold rule makes exit depend on cells that are designed to be not-scorable or that depend on model behaviour.**
- Locator: §0.1 item 4 (adopts live-legs.csv); §3.4 LV-01 (l.843); G0-01t (l.826).
- Evidence:
  - The LV-01 hold reads: "any cell not-scorable … → … round 1 does not exit".
  - LV-01's own data seeds "a case whose tests cannot start (not-scorable)".
  - INJ-01g is "not-scorable … if the model issues no parallel calls" (leg-corrections l.8).
  - The tamper case (l.41) and the malformed-argument case both need Haiku to misbehave at K = 3.
  - CONVENTIONS l.225 says not-scorable is missing data, never a failure.
- Action for O3:
  - Separate expected not-scorable cells from unexpected ones.
  - For each elicitation cell, design the condition to arise deterministically, or name its fallback.

**L6 — major — SR-03 option (b) cannot hold for the 15 LV-12 rows, and O1-Q1 presents it as if it does.**
- Locator: §3.5 (l.875); REQ-SCOPE-300 (l.4531); O1-Q1 (l.7265); REQ-ARCH-1203 (l.1968).
- Evidence:
  - Option (b) requires each host cell to run "over the exact build artifacts and stores of a composed LV-01 run at the same gate".
  - Composed runs happen only on the Mac.
  - LV-12 runs on a GitHub Ubuntu runner, model-free, with no secrets (Q-58). The helper is built in the workflow or attached (X4r1:176).
  - No store from a composed run reaches the runner.
- Action for O3:
  - Bind LV-12 by source commit (sourceSha) and helper digest, and attach it to the G1 evidence report.
  - Restate O1-Q1's "232 bound rows" figure.

**L7 — major — The Linux helper, which carries five spine rows, has no development or test loop in round 1.**
- Locator: §7.1 (l.1917–1946); §3.7 (l.894–898); §3.4 LV-12 "in both modes" (l.854); R-18 (l.4650).
- Evidence:
  - The host is macOS and Docker is held.
  - Linux runs only in at most three runner jobs, and each push needs its own operator question (Q-58; REQ-ARCH-1306).
  - S1r1's earlier Landlock cells were all not scorable (l.1942).
  - The approved image restricts unprivileged user namespaces (l.1944), so `full` mode probably cannot run. X4 says full mode runs "only where namespaces are permitted" (X4:396). REQ-SEC-103's full-mode clause is then unobservable.
- Action for O3:
  - Take the Linux-only rows out of the spine, or make them conditional on a Linux claim (consistent with L4).
  - State what happens if all three jobs fail, and the condition for full mode.
  - Consider a HUMAN row for a Linux development environment.

**L8 — major — Spine row REQ-PLAT-401 cannot pass under SR-03.**
- Locator: l.1299 (LV-11 CI, spine).
- Evidence:
  - It requires that "Before O4 every C0 requirement maps to a fixture cell and named live cell".
  - The 63 NONE rows have no live cell by design (§3.6).
  - REQ-ARCH-1202 (l.996) allows an explicit statement that no live leg can observe a row.
- Action for O3: reword REQ-PLAT-401 to REQ-ARCH-1202's form, or move its clause to spec-process.

**L9 — minor — Some C0 release and governance rows cannot be landed by tickets or closed in round 1.**
- Locator: REQ-PLAT-602 (l.4391), -603 (l.4392), -616 (l.4401), -621 (l.4406); §13.3 (l.4383); SR-21 (l.7173).
- Evidence:
  - -602 needs an "independent quorum".
  - -603 needs named security contacts.
  - §13.3 makes these operator facts at the first release gate (OBS-L4-003, open).
  - Round 1 publishes nothing.
- Action for O3: present O1-Q4(B) as the consistent placement, or move these rows to the first release gate.

**L10 — minor — The budget mechanics are unstated where they bind.**
- Locator: §3.8 (l.901–918); REQ-ARCH-1305 (l.1004).
- Evidence:
  - The re-run "allowance" is the RERUN line (84 runs, spine legs at one gate) plus one X4r1 re-run. The non-spine legs (LV-04's 160 runs, LV-06 re-sizing, LV-07, LV-09, LV-13) have none.
  - Headroom at the ceilings is USD 1.71.
  - Whether the cap counts billed spend or reserved ceilings is not stated (X4:340 calls the ceiling total a reservation bound).
  - GATE-LIVE-0's share of the money is not given.
  - New cells for the 14%-or-more recall residual (l.858) are unfunded.
- Action for O3: state the accounting basis, the per-gate amounts, the re-run allowance per leg, and how residual cells are paid for.

**L11 — minor — There is no host-continuity rule for the only verified platform.**
- Locator: l.790, l.893, REQ-ARCH-1211 (l.993).
- Evidence: macOS 14.4 (23E214) on the operator's Mac is the only claim, and every later round re-runs the spine "on the same named host". Nothing addresses an OS update or drift.
- Action for O3: add a freeze or drift rule (re-run LV-03 and narrow the claim on drift).

**L12 — minor — Appendix G.1 labels carried rows "not synthesized".**
- Locator: l.7867–7874.
- Evidence:
  - FND-L7-004 is carried by REQ-PLAT-411, -422 and -425.
  - FND-L7-005 is partly carried by REQ-PLAT-418 and REQ-SCOPE-208.
  - FND-L7-009 is carried by REQ-PLAT-426 and §3.11.
  - FND-L7-001 is anchored at §7.1; its content is in §4.4.
- Action for O3: reclassify these rows, so O4 and O6 do not re-add content that is already carried.

**L13 — minor — Load-bearing records and checks live only in gitignored paths.**
- Locator: §3.5 (l.872, `out/c0kinds.json` cited as "§0.1 item 4"); the Appendix A completeness check (l.4717); §3.2's re-run of `gen/size.mjs`.
- Evidence: `docs/planning/work/` is gitignored, and §0.1 item 4 does not list `c0kinds.json`.
- Action for O3: commit what O6 needs, or cite only committed artifacts.

**L14 — minor — "Small" is never reconciled with Q-56.**
- Locator: OL-055 (l.7578, discharged as a "small first round"); B.1 Q-19 (l.7074); meta-plan §11 item 3.
- Evidence: §3.2 and T10 say round 1 is not small, which Q-56 accepted.
- Action for O3: record that Q-56 governs "small" in Q-19 and O4 item 3, and fix OL-055's discharge text.

**L15 — minor — The term-sweep line in §13.5 cites the wrong id.**
- Locator: l.4468 ("REQ-SCOPE-104").
- Evidence: the sweep is REQ-SCOPE-103 (l.4523), which is "never a hosted-CI job". LV-11 is local CI on the Mac, but §13.5 does not say so.
- Action for O3: cite REQ-SCOPE-103 and state that CI is local.

**L16 — minor — The Linux half of OBS-S4-001 has no defined leg.**
- Evidence: its register row places it "Linux in LV-12", but LV-12's procedure and Q-58's helper-matrix scope define no package-manager broker cells.
- Action for O3: add the cells to LV-12, or re-place the Linux half.

**L17 — note.** The C0 subgraph of the §3.1 Mermaid diagram (l.757–760) shows 13 of the 21 parts and omits `evals`.

**L18 — note.** The LV-04 OBS-S3-003 arms assume 20 tasks × K3, but the LV-01 dataset has 12 cases. The obligation needs at least 5.

**L19 — note.** LV-06 runs are budgeted at ×3 run-equivalents, but the guard enforces USD 0.30 per run (l.908). State LV-06's envelope.

**L20 — note.** Two things are unstated:
- where the provider-transport fixtures used before G0 come from (Q-57 funds legs only; REQ-PLAT-414);
- the HUMAN rows (per-push, per-gate and spend-limit setup), which are outside the ticket band.

## Routed subset

| id | verdict | anchor or reason |
|---|---|---|
| FND-A2-001 | out of lens | positioning; carried §9.7/§12.4, REQ-SCOPE-202 |
| FND-L7-001 | carried | §4.4 bullets; REQ-PLAT-400/-402 (G.1 anchor wrong, L12) |
| FND-L7-002 | carried | §4.4 REQ-PLAT-406/-407/-408 |
| FND-L7-003 | carried | §4.4; REQ-PLAT-419 |
| FND-L7-004 | carried | REQ-PLAT-411, -422, -425 (G.1 label wrong) |
| FND-L7-005 | partly carried | REQ-PLAT-418, REQ-SCOPE-208; baseline and durability/cost paths unstated |
| FND-L7-006 | not carried, need not carry | inventory fact about L7's tables |
| FND-L7-008 | carried | B.3 CR-27; §11.4 tier line omits the C1 fixtures |
| FND-L7-009 | carried | §3.11; REQ-PLAT-426; G.2 |
| FND-O1-001 | out of lens | architecture-1; carried §9.3 REQ-ARCH-1400 |
| FND-O1-002 | out of lens | architecture-2; carried §9.7 REQ-ARCH-1401 |
| FND-O1-003 | out of lens | architecture-2; carried §11.1 REQ-ARCH-1402 |
| FND-O1-004 | out of lens | dx-library; carried §12.3 l.3981 |
| FND-O1-005 | out of lens | dx-library; carried §13.1 |
| FND-O1-006 | out of lens | security; carried §8.1 REQ-ARCH-1403 |
| FND-O1-009 | out of lens | security; carried §8.2 SR-06 |
| FND-O1-010 | out of lens | architecture-1; carried B.3 CR-05b |
| FND-O1-012 | partly carried | (b) still wrong in B.4; (d) G.1 still says "confirmed"; (f) see L3 |
| FND-X4-001 | carried | §0.2, §3.1, dag-check-o1.txt |
| FND-X4-002 | partly carried | §3.2; fixed rows absent; 946-row band not derived (L2) |
| FND-X4-003 | carried | §7.1 SR-05; execution realism L7 |
| FND-X4-004 | carried | §3.1 |
| FND-X4-005 | carried | §3.4, §3.5, §3.8; budget gaps L10 |
| FND-X4-006 | carried | §8.2 REQ-ARCH-1206; cryptography to security |
| FND-X4-007 | carried | §3.10, §11.4 REQ-ARCH-1207 (round 3 per Q-50) |
| FND-X4-008 | carried | §7.1 E2B only; B.1 Q-51 |
| FND-X4-009 | carried | §7.1 REQ-SEC-103 revised; full clause unobservable (L7) |
| FND-X4-010 | partly carried | SR-11 records it; the sizing claim is unsupported (L2, L3) |
| FND-X4-012 | partly carried | SR-03; LV-12 binding (L6); release rows (L4, L9) |
| FND-X4r1-001 | carried | §3.2; REQ-ARCH-1304 |
| FND-X4r1-002 | carried | §3.3–§3.5; leg corrections adopted |
| FND-X4r1-003 | carried | §7.1 table; REQ-ARCH-1302/-1303 |
| FND-X4r1-005 | not carried, need not carry | register qualification hygiene |
| FND-X4r1-006 | carried | §3.3, §3.4 |
| FND-X5-001 | out of lens | positioning; carried front matter, §15.1 |
| FND-X5-002 | carried | §11.1 SR-17 |
| FND-X5-003 | out of lens | positioning; carried §15.1 |
| FND-X5-004 | partly carried | Node §3.2/§13.1; the pnpm condition (g) is not restated |
| FND-X5-005 | carried | §3.7, R-12 (see L11) |
| FND-X5-006 | carried | §15.2 REQ-ARCH-1105 |
| FND-X5-007 | out of lens | architecture-2; carried REQ-ARCH-1106 |
| FND-X5-008 | out of lens | positioning; carried §1.3, R-02 |
| FND-X5-009 | out of lens | architecture-1; carried §5.5 REQ-ARCH-1108 |
| FND-X5-010 | out of lens | architecture-2; carried §9.7, REQ-ARCH-1106 |
| FND-X5-011 | out of lens | positioning; carried §15.1 |
| FND-X5-012 | carried | §15.2 R-01…R-18; REQ-ARCH-1109 |
| FND-X5-013 | out of lens | positioning; process record |
| FND-X5-014 | carried | §3.7 OBS-S1-003; §5.5 Inngest |
| FND-X5-015 | out of lens | positioning; carried D.1 l.7455 |
| FND-X5-016 | out of lens | positioning; partly carried R-13/R-14 |
| FND-X5-017 | not carried, need not carry | obligation record kept in the registers |
| FND-X5-018 | carried | front matter delta (REQ-ARCH-1100) |

## Coverage

**Read:**
- The spec's §0 and §3 in full.
- These parts of the spec:
  - §4.4, §7.1, §13.1, §13.5, the §13.7 table;
  - §15, §16 and B.1–B.4;
  - the Appendix A header, with all its rows parsed in memory;
  - the G.1 header and its L7 rows.
- Targeted `grep` across the whole spec.
- DECISIONS Q-17–Q-21, Q-48–Q-53 (in part), the Q-50 addendum, and Q-56–Q-58.
- Meta-plan §§4, 5, 8, 10 and 11; the brief; the ledger's CURRENT STATE.
- X4 notes and artifacts:
  - X4 §§4–6 (l.142–360);
  - sizing.txt, round1-spend.csv, and the LV-01, -04, -06, -11, -12 and -14 rows of live-legs.csv.
- X4r1 notes and artifacts:
  - X4r1 §§3.2–3.5;
  - leg-corrections.csv and spend-reconciliation.txt.
- P5 l.700–726.
- Searched only, not read: L7, the approval contract, the X1 registries, CONVENTIONS and the decompose-spec SKILL.md.
- Register rows: OBS-S4-001, OBS-S3-003 and OBS-X4-001/-002/-004.
- All 52 routed rows at dispatch.

**Not read:**
- Other note bodies, including L7, S1r1 and K1–K7; the X1 and X3 bodies.
- OUTLINE_TRACE, captures, the standards delta.
- Most part prose in §§4–12.
- DECISIONS beyond the rulings listed above; the ledger's unit tables and §Q.

**Limit:** in my sizing re-derivation, O1's rows and the POS/SCOPE rows are assumed to be behavioural.

## Conduct

- Start 2026-11-10T17:50:19Z; end 2026-11-10T18:07:04Z. The prompt and spec SHA256 hashes both matched.
- I wrote nothing: no write or edit tools and no redirection. All computation was in memory with `node -e`.
- One oversized output was persisted by the harness to its own tool-results file. I did not write or read that file.
- I listed filenames in `work/O2` and ran `git ls-files` and `check-ignore` on work paths. I did not open other lens reports or anything in O1.
- No network, agents or web tools were used. I did not open `.env`, `local-only-docs/` or any transcripts.
````

<a id="a-positioning"></a>

### A.7 positioning (agent `a1b0545659db6b759`)

SHA256 `00ce89d25bb7b1d991f60d0313137d0701305c748d43928c3857bdcb74104e79` · 12790 bytes · 2026-11-10T17:56:42Z–2026-11-10T18:10:46Z · tally 0 / 3 / 6 / 2

````text
O2-LENS-REVIEW positioning
critical 0 / major 3 / minor 6 / note 2

## Findings

**L1 — major.** Seven positioning obligations are routed to an owner that cannot discharge them. REQ-POS-1402 is adopted although it was not met before synthesis.
- **Claim.**
  - OBS-P12-002, -P12-003, -P1-002, -P1r1-001, -P5-003, -P8-003 and -P10-005 need code reads at new pins or screen-depth reads at pinned SHAs.
  - All seven are routed to "O2 positioning lens". The O2 prompt forbids network access.
  - REQ-POS-1402 says "Before synthesis, X5 and O1 re-check the verified overlap matrix … and the 'screen later' rows". That was not done, and the wording can no longer be met.
- **Locator.** spec:349, 391, 4625, 8379, 8306–8312; G.2 note at spec:8286.
- **Evidence.**
  - lens-review-prompt.md:27–30 (no network).
  - G.2 rows: status open, "not read".
  - P12:249 and P12:474 (screens were meant to happen before synthesis).
- **Action for O3.**
  - Reword REQ-POS-1402 as a gate before O5 and list what is still unmet.
  - The coordinator dispatches a bounded network-read unit before O5.
  - State the blocked claims: REQ-POS-117, -120, -900..903, -1400, -1402, the P10 §6 stances and the F48 host verdict.

**L2 — major.** Hosting and protocol POS rows sit in the wrong part, so they become acceptance criteria of that wrong part (SR-11).
- **Claim.**
  - `kernel` (§9.6) holds the 15 rows X4 flagged "hosting", plus REQ-POS-317 and -424 by their text.
  - REQ-POS-328 itself begins "The hosting part provides participant adapters…" (spec:2958).
  - REQ-POS-1310 (the ACP agent server) belongs to `expose`.
  - C0 REQ-POS-616 (MCP client negotiation) is placed in `budget`, but `tools` owns the MCP client (spec:2620).
  - REQ-POS-1116 (hosting version check) and -1113 (purpose tags, which `budget` owns per spec:1606) are placed in `instructions`.
  - REQ-POS-511, -513 and -514 are placed in `compose`, not `profiles` or `hosting`.
- **Contradictions.**
  - §2.3 (spec:476): `hosting` is standalone-required with its own kit and no kernel.
  - O4 item 2 (meta-plan:373): every requirement needs a correct owning part.
- **Locator.** spec:2907–2958, 1667, 2569, 2605, 1240–1242.
- **Evidence.**
  - X4 `req-placement.csv`, `x4_review_flags` column (unresolved).
  - §0.3 SR-11.
- **Action for O3.** Re-place or cross-list these rows to their owning part, resolve X4's flags, and fix the G.1 anchors.

**L3 — major.** REQ-POS-424's scope and acceptance layer conflict with G1-4 and Q-49.
- **Claim.**
  - REQ-POS-424 (C1·2, live-executed) requires "Hosting adapters for opencode, Kilo, Qwen Code and Gemini CLI".
  - G1-4 sets C1 hosting at three adapters.
  - Q-49 declined a Gemini credential, so the live layer for the Gemini CLI part cannot be reached.
- **Locator.** spec:2944.
- **Evidence.** DECISIONS:109, :115 and :586–590; spec:334 and 2984.
- **Action for O3.** Reword it as launch profiles of the generic ACP client, with Gemini fixture-only (or raise a §Q row), and set the layer to match.

**L4 — minor.** The landscape check misses movement that O1's own committed captures show. No leg is closed at release-note depth.
- **Mastra.**
  - 1.80.0 (L898–L900): `MastraFactory` now picks a sandbox by default when Platform credentials are set (`LocalFactorySandbox`, environment allow-list). This is a partial version of the "default flip" P12 F11(b) warned about.
  - NR-018 L5, L11, L37 and L100 (1.82.0): storage run fencing with claims and generations.
  - 1.80.0 L380: "Fixed `run.restart()` re-running work that had already finished…". G.2 records only COR-1354.
- **AI SDK.**
  - harness-acp 1.0.111 and harness-claude-code 1.0.176: host approval is required under restrictive permission modes.
  - harness 1.0.175: "host tool approval pauses". This is the HarnessV1 approval-routing question that OBS-P12-003 names.
  - X5 F8 screened only `ai@7.0.x`.
- **Omnigent.** v0.21.0: sessions recover after a host restart (the P12 F10(a) watch item).
- **Citation slip.** §1.3 cites "standards-delta §2" for Mastra's trace filters. That text is in the CSV rows OD-001 and OD-110.
- **Locator.** spec:346–349 and standards-delta.md:68.
- **Action for O3.** Record the nearest movement per incumbent, with capture lines, as code-read targets.

**L5 — minor.** The per-leg falsification checks are inconsistent with P12 §3.1 and REQ-ARCH-1107.
- L3 has no check and no dated check.
- The L2 check is TS-qualified, which makes TS the discriminator. P12 F10 and F13 say TS-first is a scope choice.
- The L4 check folds in L1, so Omnigent, which "largely ships" L4, cannot refute it.
- No single closest incumbent is named per leg (P12 F11 step 3).
- **Locator.** spec:346–349.
- **Action for O3.** State leg-level checks per P12 §3.1 and keep the conjunction as the only novelty test.

**L6 — minor.** §1.5 does not satisfy REQ-POS-1403, which sits in the same section.
- No re-check triggers are given.
- The "hosted public asset registry" non-goal is missing (P12:498).
- The SaaS funding risk (P12:486, F17) is absent from §15.2.
- **Locator.** spec:365–392.
- **Action for O3.** Add the triggers, the missing non-goal and the risk row.

**L7 — minor.** Appendix H says it reproduces P12:366–381 verbatim but drops P12:382.
- That row holds OpenClaw, Kilo, Gemini CLI, Antigravity, Hermes, Letta, Omnigent, OpenAI Agents JS and Cloudflare.
- None of the five closest incumbents has a verdict in the appendix. FND-P7-010 asked for the Cloudflare, AI SDK, HarnessV1, WorkflowAgent and Vercel Workflow verdicts there.
- "§7.3 and the §8 register" now reads as the spec's own §7.3 (`trust`) and §8 (authority plane).
- **Locator.** spec:8369 and 8398.
- **Action for O3.** Restore the row, add the verdicts and qualify the references as "P12 §7.3 / §8".

**L8 — minor.** The positioning section never states Heniochos's own status per leg by tier.
- L2 at C0 is claimed for macOS 14.4 only (REQ-ARCH-1203, spec:1968). Linux is unverified until LV-12, and Windows refuses.
- Hosted runs (L4 and "or hosted") come only at C1.
- REQ-HST-300, -328 and -333 (governance binding, standalone governance seams, the kit) are C2. Yet §2.3 lists `hosting` standalone at C1, and the four-leg demo is round 2.
- **Locator.** spec:317–349, 476, 3085, 3091, 3093.
- **Action for O3.** Add a per-tier status column and align the `hosting` standalone tier.

**L9 — minor.** Appendix G.1 resolution kinds and anchors are wrong for positioning rows.
- FND-P11-021, -P12-008 and -P12-010 are marked "not synthesized", but they are carried (Appendix H.1 and the §1.3 table).
- FND-P7-010 is marked synthesized, but it is not carried.
- Anchors follow the misplaced rows: FND-P1-007 → #s9-6, FND-P6-007 → #s5-3, FND-P9-010 and -011 → #s9-2.
- **Locator.** spec:7875–7922.
- **Action for O3.** Correct the kinds and anchors.

**L10 — note.** Some positioning claims rest on captures that are not committed.
- 145 of 178 changelog captures (including VoltAgent, Pydantic, Deep Agents, MAF, Flowise, AutoGen and Botpress) sit in the gitignored O1 work directory.
- So OBS-P5-003, OBS-P10-005 and the VoltAgent half of OBS-P1-002 cannot be checked from tracked files.
- OBS-P5-003 names "@langchain/quickjs@0.6.6", which is a different package's tag in the monorepo.
- **Action for O3.** Commit those captures or mark the claims unverifiable, and name the deepagents package versions.

**L11 — note.** Missing qualifiers and citations.
- §1.3 drops Zed's "unreleased at its probe pin" qualifier (Q-45 b).
- Multica, an unscreened hosting competitor (FND-P12-016), is not named.
- §1.3 cites P12 §3.5 but not the P12 §5 verified matrix, or Q-45 (c)/(d) which supersede landscape §4.
- §1.4 has no row for hosting as its own own-plus-adapt layer (P12 F14).
- **Action for O3.** Restore or add these.

## Routed subset
| id | verdict | anchor or reason |
|---|---|---|
| FND-P1-007 | carried | §9.7 prose + REQ-POS-1001; REQ-POS-116 misplaced (L2) |
| FND-P1-009 | carried | REQ-POS-105, -113 (§9.6; L2) |
| FND-P10-009 | carried | REQ-POS-1201 §10.2 |
| FND-P11-002 | not carried, need not carry | caution; no requirement rests on paper counts |
| FND-P11-003 | not carried, need not carry | info; R-07 §15.2 |
| FND-P11-006 | carried | REQ-POS-1310 (belongs to §12.4; L2) |
| FND-P11-014 | not carried, need not carry | host-target fact; H.1 cline |
| FND-P11-016 | carried | REQ-POS-1300, -1304 |
| FND-P11-020 | carried | REQ-POS-1009 §10.1 |
| FND-P11-021 | carried | App. H.1 rows (G.1 wrong; L9) |
| FND-P12-002 | carried | §1.1, §1.3 L4, REQ-POS-1400 |
| FND-P12-007 | carried | §1.3 table; REQ-POS-1400 |
| FND-P12-008 | partly carried | §1.3 rows; Codex L2 bar unstated |
| FND-P12-009 | partly carried | §1.3 L4, H.2 Agno; recovery-limits lesson absent |
| FND-P12-010 | partly carried | §1.3; "TS is scope" not stated (L5) |
| FND-P12-011 | carried | §1.1, spec:351, R-02 |
| FND-P12-012 | partly carried | only REQ-POS-1402 names P12 §5; no refresh (L1, L11) |
| FND-P12-013 | partly carried | REQ-POS-1400 TS clause; LB-08 narrowing absent |
| FND-P12-014 | partly carried | §1.4 lacks a hosting layer row; ADR-33, REQ-HST-171 |
| FND-P12-015 | partly carried | App. H; P12 §7.3 rows and P12:382 absent (L7) |
| FND-P12-016 | partly carried | §15.1; Multica not named |
| FND-P12-017 | partly carried | §1.5; triggers and registry missing (L6) |
| FND-P12-018 | carried | REQ-POS-1404–1407 |
| FND-P2-007 | carried | REQ-POS-215; REQ-HST-115 |
| FND-P2-010 | carried | REQ-POS-219 (a compose contract) |
| FND-P2-014 | carried | REQ-POS-222; REQ-POS-1002 |
| FND-P2-016 | not carried, need not carry | Q-33 process record |
| FND-P3-006 | carried | REQ-POS-305..309 |
| FND-P3-007 | carried | REQ-POS-317, -318 (L2) |
| FND-P3-010 | not carried, need not carry | REQ-POS-616 and -1002 cover the behaviour |
| FND-P3-014 | carried | REQ-POS-324 |
| FND-P3-016 | not carried, need not carry | Q-33 process record |
| FND-P4-004 | carried | REQ-POS-424, REQ-HST-115/-315 (L3) |
| FND-P4-007 | carried | REQ-POS-420 |
| FND-P4r1-007 | carried | REQ-POS-718 §12.2, -719 §12.4 |
| FND-P4r1-008 | carried | REQ-POS-712, -713 (L2) |
| FND-P5-002 | carried | REQ-POS-513, -514 (belong to §6.2) |
| FND-P5-007 | carried | REQ-POS-511, -519 |
| FND-P5-012 | not carried, need not carry | Q-33 process record |
| FND-P6-007 | carried | REQ-POS-616 (in `budget`; L2) |
| FND-P6-016 | not carried, need not carry | Q-33 process record |
| FND-P7-008 | not carried, need not carry | vendor naming; D.1 note |
| FND-P7-010 | partly carried | AI SDK and HarnessV1 carried; Cloudflare and WorkflowAgent verdicts absent (L7) |
| FND-P8-006 | carried | REQ-POS-1002 |
| FND-P9-007 | carried | REQ-POS-1104, REQ-IMP-140 |
| FND-P9-008 | carried | REQ-ORC-120, -126 |
| FND-P9-010 | carried | REQ-POS-1116 (in §9.2; L2) |
| FND-P9-011 | carried | REQ-POS-1113 (in §9.2; L2) |
| OBS-P1-002 | partly carried | open; Mastra movement unrecorded (L4) |
| OBS-P10-005 | partly carried | H currency bullets; no per-row dispositions |
| OBS-P12-002 | partly carried | open status carried; reads not done (L1) |
| OBS-P12-003 | partly carried | §1.3 col 4; movement unrecorded (L4) |
| OBS-P1r1-001 | partly carried | G.2 records COR-1354 only; fencing omitted (L4) |
| OBS-P5-003 | partly carried | captures not committed (L10) |
| OBS-P8-003 | partly carried | acp-beta gate checked; confinement not re-read |

## Coverage
**Read:**
- Spec: §0.1–0.3, §1, §2.3–2.4, §7.1, §9.3, §9.6–9.7 (prose and the rows I needed), §15–16, Appendix C, F (positioning OLs), G (routed rows), H.
- DECISIONS: Q-1–15, Q-20–22, Q-29, Q-31, Q-36, Q-37, Q-39, Q-40, Q-45, Q-49.
- P12: §3–§9.
- X5: §3.4, F8, F11.
- P1r1 findings list; the X4 placement CSV.
- standards-delta.md and the CSV rows for the incumbents.
- Committed captures for Mastra, Omnigent, Qwen, Cloudflare and the AI SDK, plus NR-012 and NR-018 (hashes match SHA256SUMS).
- The routed rows at dispatch.

**Not read or not done:**
- No code at new pins and no screen-depth reads: there was no network.
- Captures that are not committed.
- The other lenses' scopes in depth.
- The rest of the note bodies, apart from the anchors cited above.

## Conduct
- **Start:** 2026-11-10T17:56:42Z.
- **End:** 2026-11-10T18:10:46Z.
- **No writes:** I created, edited or deleted nothing, and the git tree is clean. All computation ran in memory.
- **Harness file:** the harness saved one oversized tool output to its own tool-results file on its own. I did not write it or read it.
- **Off-limits material:** I did not open `.env`, `local-only-docs/`, O1 work files, other lens reports or any transcript.
- **Tools:** no network, no agents, no web or browser tools.
````

<a id="a-confidentiality"></a>

### A.8 confidentiality (agent `aa27a036dac499925`)

SHA256 `7fa7e2d288208184f2457b0f9ff0e1ea4a6a0a4ec4bd2572845fc578f494a9e1` · 11495 bytes · 2026-11-10T18:13:35Z–2026-11-10T18:39:56Z · tally 0 / 2 / 6 / 4

````text
O2-LENS-REVIEW confidentiality
critical 0 / major 2 / minor 6 / note 4

## Findings

**L1 — major — The binding confidentiality statement cites the wrong requirement and contradicts it on CI.**
- Claim: §13.5 says "The term sweep is a CI check (OL-073; REQ-SCOPE-104)".
  - The sweep is REQ-SCOPE-103, and REQ-SCOPE-103 says the sweep "is never a hosted-CI job".
  - REQ-SCOPE-104 is the no-copying rule.
  - Appendix F's OL-073 row repeats the wrong id.
  - OL-015, OL-071, OL-072 and OL-073 all anchor at #s13-5, but the requirements sit at #s13-7.
- Locator: `docs/2_canonical_spec.md:4468`; `:7592`; `:7547`; `:7590-7592`.
- Evidence:
  - spec `:4524` (REQ-SCOPE-103) and `:4525` (REQ-SCOPE-104).
  - LV-11 runs on a local runner only according to `docs/design/X4_artifacts/live-legs.csv:12`; §3.4 (`:853`) does not say so.
  - `docs/planning/tools/confidentiality-sweep.sh:10` (local only, never hosted CI).
- Action for O3:
  - Cite REQ-SCOPE-102, -103 and -112.
  - Say "local pre-commit and pre-push, plus LV-11 on the operator's local runner; never hosted CI".
  - State LV-11's host in §3.4.
  - Re-anchor the four OL rows to the §13.7 requirement anchors.

**L2 — major — The sweep cannot see every surface REQ-SCOPE-102 claims.**
- Claim: REQ-SCOPE-102 (C0, spine, closed by LV-11) covers package metadata and PR bodies. The only mechanical check (REQ-SCOPE-103) misses:
  - PR titles and bodies, review comments and release notes, which are written on the hosting side;
  - merge commit messages the host writes after the local sweep has run;
  - the content of packed or published tarballs, whose gitignored build outputs are never swept;
  - files inside tracked archives, which grep cannot read.
- LV-11 sweeps "the round-1 workspace at its tested commit", so it cannot evidence these legs.
- Locator: spec `:4523`, `:4524`; LV-09 and LV-13 at `:851`, `:854`.
- Evidence:
  - `confidentiality-sweep.sh:28-57`: steps 1–5 cover only tracked and unignored files, paths, local commit messages and refs, and the staged diff.
  - Two tracked zips exist under `docs/research/S1r1_artifacts/runs/`. I streamed their contents in memory: clean.
- Action for O3: extend REQ-SCOPE-103 and add LV-11 cells:
  - sweep PR and release text locally, through stdin, before posting it;
  - sweep the `npm pack` output before publish;
  - expand archives in memory, or ban tracked archives;
  - merge locally, or sweep host-made merge commits before the next push.

**L3 — minor — The spec repeats the fingerprint FND-A1-010 flagged.**
- Claim: REQ-SCOPE-308 repeats the capitalised verdict-token pair that FND-A1-010 identified as withheld-corpus vocabulary. The pair is also outside the spec's own verdict set (REQ-EVAL-227).
- §5.2 repeats a delivery-semantics phrase from landscape §3.3 that matches withheld text word for word (a 6-word overlap in an in-memory scan). Appendix F's OL-112 row carries the same phrase.
- Locator: spec `:4539`, `:1440`, `:7631`; REQ-EVAL-227 at `:3604`.
- Evidence:
  - landscape `docs/0_landscape_and_scope.md:172`, `:176` (verbatim overlaps) and `:177` (the flagged pair);
  - frozen carriers `A4_prior_program_lessons.md:425`, `:575` and `I1_promotion_pipeline.md:161`;
  - A1's gitignored fingerprint notes, read for context.
- Action:
  - O3: restate REQ-SCOPE-308 in the E2/I1 vocabulary and mark it revised; paraphrase `:1440`.
  - Coordinator: a landscape §3.3 addendum, which is FND-A1-010's own landing; optional addenda for A4 and I1.

**L4 — minor — A committed digest can confirm guesses about the term list.**
- Claim: `docs/research/A1_artifacts/local-input-hashes.txt:41` commits an unkeyed SHA-256 and the byte length of the term list as it stood then.
  - I confirmed in memory that the digest equals the digest of a short prefix of the current list.
  - Anyone with candidate terms can therefore confirm a guess offline.
- The tool emits this by design (`hash-local-inputs.sh:19`, `:57`), and says its output may be pasted into committed notes and O4 reports (`:12`).
- No spec rule covers digests of local-only files.
- Action:
  - O3: add a rule to the REQ-SCOPE-103/104 family: never commit an unkeyed digest or byte length of a term list; record presence and term count only.
  - Coordinator: fix the tool before O4 uses it.
  - Operator: decide whether to amend or purge line 41 before this repository is published.

**L5 — minor — REQ-SCOPE-104 has no workable check, and OL-072 is only partly carried.**
- Claim: REQ-SCOPE-104 closes by "review" at "O4 or the release gate".
  - O4 comes before any round-1 code exists.
  - No reviewer or method is named.
  - A model-based reviewer would need withheld content, which the row itself forbids sending to third-party APIs in builds.
- OL-072 names naming, data and affiliation; no requirement carries them.
- The term list has 50 patterns. The withheld corpus holds well over a thousand distinctive identifiers (counted in memory).
- Locator: spec `:4525`; §3.6 `:883`; OL-072 at `:7591`; REQ-SCOPE-112 at `:4564`.
- Action for O3:
  - Add naming, data and affiliation to REQ-SCOPE-104 (revised).
  - Add a local, location-only cross-check to LV-11 each round: identifiers, constants and long word sequences from the withheld corpus against tracked files.
  - Keep operator review at the release gate as the backstop.
  - Have REQ-SCOPE-112 state that build contexts never open `local-only-docs/`.

**L6 — minor — Build worktrees have no term list.**
- Claim: `local-only-docs/` is gitignored, so a fresh build worktree does not have it. The sweep's default list path is relative (`confidentiality-sweep.sh:16`), so in a worktree it exits 2 on every commit.
- Neither REQ-SCOPE-103 nor REQ-SCOPE-112 says where the list is in that case. That invites a placeholder list that passes.
- Locator: spec `:4524`, `:4564`; compare REQ-SEC-519 (`:2010`), which keeps ignored files out of worktrees.
- Action for O3:
  - The hand-off sets `CONF_TERMS` to the primary checkout's absolute path.
  - Build contexts never create or edit a term list.
  - The sweep fails when the loaded term count is below a declared floor.

**L7 — minor — The invariant's wording conflicts with REQ-SCOPE-112.**
- Claim:
  - §13.5 and OL-073 say tickets "never reference" the project.
  - REQ-SCOPE-112 requires every ticket's hand-off to state the invariant, which refers to the project generically.
  - REQ-SCOPE-102 uses "names, paths, quotes or cites".
- Locator: spec `:4468`, `:7592`, `:4564`, `:4523`.
- Action:
  - O3: use REQ-SCOPE-102's verbs in §13.5.
  - Operator: decide whether published product surfaces should use a neutral phrase, so the generic phrase does not signal an affiliation.

**L8 — minor (outside this lens: positioning / O4) — Most OBS-002 capture locators do not resolve.**
- Claim: the `changelog_capture` column of `standards-delta.csv` points at gitignored WIP paths for 178 rows.
  - Only 27 of the 178 `cl-index` digests match a tracked capture.
  - The front matter does disclose that only the load-bearing captures are committed.
- Locator: `docs/2_canonical_spec_artifacts/standards-delta.csv` (every row); spec `:17`.
- Evidence: meta-plan O4 item 8 requires evidence locators to resolve; checked in memory.
- Action: point locators at tracked paths, or label the rest "digest only, not committed".

**L9 — note — Lease renewal fraction.**
- The renewal fraction in REQ-RUN-334 and REQ-RUN-330 matches one in the withheld corpus.
- It has independent support: R3 F7's measured spike (`docs/design/R3_effect_transaction_model.md:165-182`) and common lease practice. The other values differ.
- Locator: spec `:1504`, `:1500`. No action.

**L10 — note — A spike field name.**
- `spikes/K2-state-preservation/lib/ledger.mjs:107` uses a field name that matches a withheld identifier for the same concept.
- Spikes are excluded from the product (REQ-SCOPE-106). Product code should name the field from the spec glossary.

**L11 — note — The sweep tool copies the term list.**
- `confidentiality-sweep.sh:17-18` copies the term list into a `mktemp` file, despite its read-only header. A SIGKILL leaves the copy behind.
- Process substitution avoids this. REQ-SCOPE-103 could say "reads without copying".

**L12 — note — No direct leak found.**
- The term sweep, run in two independent engines, gave 0 hits over:
  - the contents and paths of 1,262 tracked files;
  - 323 commit messages and all refs;
  - the members of both zips.
- `local-only-docs/` has no tracked or historical entries.
- The identifier and 6–8-word overlap scans found only public citations and the phrases in L3.
- Tracked paths into `local-only-docs/` name only the two allowed corpora, never the withheld one.

## Routed subset

| id | verdict | anchor or reason |
|---|---|---|
| FND-A1-010 | not carried, must carry | REQ-SCOPE-308 (`:4539`) and `:1440` repeat the fingerprint (L3). No landscape addendum yet. It is absent from G.1 as expected, because it was routed straight to O2. |
| FND-A4-001 | carried | #req-req-scope-301 and #req-req-scope-300 (§13.7); #req-req-arch-917 (§4.1); the LV-11 census with a missing-binder mutant (`:853`); G.1 `:7667`. Clean for confidentiality. |
| FND-A4-002 | out of lens (positioning) | G.1 `:7668` reports it as partly carried (§1.3 `:346`). Clean for confidentiality. |
| OBS-002 | carried; locators partly unresolvable | Front matter `:12-17`, §15.1, standards-delta.md/.csv: 205 rows = 191 + 4 + 10 dispositions. All 75 tracked captures match SHA256SUMS. Most changelog locators are gitignored (L8). The captures sweep clean. |
| OBS-003 | carried | §15.1 `:4621`; G.2 `:8291`; standards-delta.md. The NR-003..006 and NR-010 captures and the conventions captures are tracked and verified. The pin table adopted by reference (§0.1 item 6) predates the schema that SR-18 relies on, so O3 may re-date it. |

## Coverage

- **Read:**
  - The binding prompt, with SHA256 verified, and the lens routing.
  - The five dispatch rows.
  - Spec anchors: front matter `:1-75`, §2.1, §3.4, §3.6, the §5.1–5.2 lease rows, §13.5, §13.7, §15.1, B.1 (Q-25), the D.1 excerpt, the Appendix F confidentiality OL rows, and the G.1/G.2 rows.
  - A4 F5, F17–F24 and pins.md; R3 F7.
  - The A1 tracked artifacts and A1's gitignored fingerprint notes.
  - Landscape §3.3; the brief's confidentiality items; meta-plan §2 item 5 and the O4 checklist.
  - DECISIONS: Q-25 and the evidence-class ruling.
  - The OUTLINE_TRACE OL rows; the standards-delta files, capture indexes and A2 pins.
  - The term list and the withheld directory, in memory only.
- **Not read:**
  - Most part sections and adopted contracts.
  - X3 and X5 in full.
  - research-ledger, CONVENTIONS, and meta-plan §§4, 8, 10–11.
  - Most of DECISIONS.
  - Hosting-side surfaces (PR #1, remote metadata), because there is no network access.
  - The two allowed local corpora, which were not compared.

## Conduct

- Stamps: start 2026-11-10T18:13:35Z; end 2026-11-10T18:39:56Z. The spec SHA256 was unchanged at the end, and the tree was clean.
- I wrote nothing.
  - I reproduced the sweep's five steps in memory and did not run the script, because it writes a mktemp file.
  - The harness, on its own, moved two long greps to background output files and persisted one oversized result; I did not read that persisted result.
- I opened no `.env`, no O1 history, no other lens report and no transcript.
- No network, agents or model calls.
````
