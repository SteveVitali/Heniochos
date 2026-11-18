# I1 — Governed promotion pipeline

**Stream:** I · **Kind:** design
**Researched:** 2026-10-26
**Author:** I1 worker (wave 3, `synthesize-spec mode=run`, fresh context; no subagents)
**Ledger rows covered:** I1
**Allocated REQ range:** REQ-IMP-100 … REQ-IMP-199
**Pins:**
- `letta-ai/letta@8816d3a8516893bfdc0fa14bfb1235226012e295`: default-branch HEAD at 2026-10-26T04:53:00Z (`git ls-remote https://github.com/letta-ai/letta HEAD`), commit 2026-10-18; not in the A2 manifest (P9 listed it only as a discovery lead, SRC-P9-004), so proposed as SRC-I1-001. Partial clone `~/heniochos-audits/letta-ai__letta`, created in this session (`--filter=blob:none`), detached at this pin. Licence Apache-2.0 (`gh api repos/letta-ai/letta`); latest release `0.16.8` (2026-05-14). At this pin the repository is a 12-file landing page (F2).
- `letta-ai/letta@56ba9c25552605eec89de8ed3dc6394b625c1993`: head of the `archive` branch (`git ls-remote … refs/heads/archive` at 2026-10-26T04:53:40Z), commit 2026-08-13, the retired V1 server; already in the same clone's object store (the fetch added nothing). Files read one at a time with `git -c gc.auto=0 show <sha>:<path>`; HEAD was not moved. Proposed as SRC-I1-002.
- `letta-ai/letta-code@0c173edfa0eda7305c19d344517787066aedaed3` (A2 PIN-029; clone `~/heniochos-audits/letta-ai__letta-code`, checked-out working tree read).
- Papers and documentation (single-point stamps in the findings): Johari, Pekelis and Walsh, *Always Valid Inference*, arXiv 1512.04922v3 (HTML copy sha256 `171e5918967680094202eafa984e7c0a975665951c38aea265943be87f296d56` in the gitignored WIP path); Google SRE Workbook, chapter 16 "Canarying Releases"; Letta documentation pages "MemFS" and "Memory & dreaming".
- Spike: `spikes/I1-gate-sim/` (model-free, local, $0, Node v25.2.1, no dependencies); measurement sheet `docs/design/I1_artifacts/spike-gate-sim.md`.
- Standards: no protocol revision is relied on.

**Confidence overall:** medium. The pipeline, gates, invariant list and records are derivations over accepted notes (E2, K7, S3, S6, W1, R4, S1, S4, U1, P9, A4, E1), each cited at its anchor. The statistical rules re-use E2's verdicts and add only conjunction rules and an always-valid canary monitor, backed by public sources and a model-free simulation. Nothing was built and no agent, optimizer or production canary was run, so every cost and power figure is a planning number under declared assumptions. The Letta readout is code read at two pins plus vendor documentation; the closed Letta Cloud service is out of reach by rule.

## 0. Scope, method and how to read this

- **Unit.** I1 designs the A3 `improve` part (Measurement plane; standalone; contract owner I1, co-owners I2 and I3; tier hypothesis C2–C3 in `docs/design/K7_composition_definitions.md` §7.1). It answers the brief's two questions: the stages from proposal to retirement with entry and exit criteria (§3), and who may propose changes and which safety invariants can never be relaxed automatically (§4.2, §5). The deliverable is the pipeline state machine and its gate criteria (§3.4–§3.7). The acceptance item, "no stage promotes on a single sample or without a holdout", is §7.
- **Parts owned.** Four design parts of one `improve` package: **I1-A** the pipeline and its gates (§3); **I1-B** proposals, change records and the promotable-artefact model, including who may propose and standing decisions (§4); **I1-C** the closed list of non-relaxable safety invariants and the invariant gate (§5); **I1-D** canary, rollout, rollback and retirement (§6).
- **Not I1's.** The statistics and the verdicts (E2, accepted: I1 consumes them and never recomputes them); scorers, datasets and splits (E1, E3); holdout refresh and production-to-dataset growth (E5); the optimizer plug-in contract (I2); profile assumption debt and `due`-rule lifecycle (I3); the admission record and the code route (S6, accepted: I1 drives the route, S6 owns the gate between a candidate artefact and execution); the learner child profile (W1, accepted); the capability vocabulary and principal actions (S3, accepted); definition documents, overlays and plan identity (K7, accepted); bundle format (E4); approval presentation (S7).
- **Method.** Reading of the accepted notes at the anchors the dispatch named (E2 §3.3–§3.7, §4.4, §5.1–§5.12, §6.1–§6.4, F7, F9, F10, open question 6; K7 F6, F7, §3.5, §4.3, §5.1–§5.7, §5.10–§5.13, §6.3–§6.4, §7.1, REQ-KRN list; A4 F17–F24, lessons register, open question 6; S6 F17–F20, §3.1–§3.15, §4.1–§4.4, §8, §9–§12, open question 9; W1 F14, §5.2–§5.9, §6.1–§6.2, open questions 17–18; R4 F15, §6.2–§6.6, open question 17; S3 F15–F18, §3.3–§3.6, §5.1–§5.10, §8, §9.8; P9 F1–F8, F13–F20, F29–F30, §5–§9, open questions, REQ-POS-1100…1119; E1 §6, REQ-EVAL-100…124; U1 §6; S1 REQ-SEC-100…113; S4 §6), DECISIONS Q-6, Q-13, Q-17, Q-20, Q-21, Q-41, Q-47, Q-48 and Q-50, and the nine routed findings and one obligation (last row per id). OBS-P9-002 was read out with a code read at two `letta-ai/letta` pins (§10). Two web sources were fetched for canary practice and sequential monitoring. A model-free simulation (`spikes/I1-gate-sim/`, local, $0) measures false-promotion and missed-improvement rates of five gates under E2's data-generating family. No paid call was made and no subagent was used.
- **Read windows (Q-30).** Note reads 2026-10-26T04:49:44Z–05:00:29Z; Letta code reads 2026-10-26T04:53:00Z–04:56:08Z (WIP heartbeats in `docs/planning/work/I1/progress.md`). Web fetches and spike runs carry single-point stamps.
- **Vocabulary.** A3 §7.1 and E2 §0 terms (*experiment*, *cell*, *trial*, *replicate*, *case*, *dataset*, *verdict*, *comparison*, *family*, *controller run*). New terms: **artefact** (a content-addressed, versioned document or admitted package version that a run can load, §4.3); **channel** (a named pointer from an artefact name to the digest new runs load, for example `stable` or `canary`); **promotion** (moving a channel pointer on evidence that passed every gate); **proposal** (a request to promote candidates against a base); **claim** (what a proposal asserts: `improve`, `fix`, `cost`, `neutral` or `removal`); **decision rule** (a pre-registered conjunction over E2 verdicts, §3.6); **gate** (a pure check that turns evidence into PASS, FAIL or HOLD with typed blockers); **standing decision** (a principal's recorded, bounded, expiring delegation under which the pipeline may promote without a per-change human decision, §4.6); **suspension** (a deterministic, fail-closed revert to the last promoted version on a safety trigger, §6.4).
- **How to read.** §1 summarises. §2 holds the evidence (F1–F12). §3–§6 are the four parts at meta-plan §8 depth. §7 is the acceptance item. §8–§10 discharge the cross-unit questions, the routed findings and the obligation. §11 records theses and outline obligations.
- **Confidentiality.** No proprietary prior-project material was used. A4's generic lessons on promotion and evaluation integrity are cited only as the accepted public note and are re-derived here from public sources, the accepted notes and the simulation.

## 1. Summary

1. **The pipeline (brief question 1; §3).** A proposal moves through nine stages, each a pure gate over recorded evidence: **Proposed** (a content-addressed `ChangeProposal` against the channel's current digest) → **Hypothesised** (failure hypothesis, metrics, margins, decision rule and both analysis plans pre-registered by digest) → **Reproduced** (counterexamples reproduce on the incumbent at K ≥ 2; required for `fix` claims, a recorded skip otherwise) → **Screened** (a matched-budget E2 experiment on the development split, concurrent incumbent, K ≥ 2; never promotion-eligible) → **Confirmed** (one pre-registered confirmatory comparison per candidate through E2's metered holdout gate, K ≥ 2, power ≥ 0.8, fixed horizon) → **Cleared** (the closed invariant list checked on the exact digests to be promoted and on the trials' security counters) → **Canaried** (a concurrent, hash-assigned canary watched by always-valid harm monitors) → **Promoted** (staged rollout of the channel pointer at the run boundary) → **Retired** (superseded or removed versions leave every channel but stay resolvable by digest).
2. **How gates consume verdicts (§3.6; E2 open question 6).** E2's eligibility floor is confirmed and extended (`holdout_gap`, stale incumbent, counterfactual estimand and, for automatic promotion, comparability annotations also block). Composite decisions are **conjunctions only** over E2 verdicts and flags, one template per claim; safety guards need positive evidence (`nonInferior`), INCONCLUSIVE never satisfies a rule. A conjunction of level-α tests needs no further adjustment; a disjunction would (F6).
3. **Who may propose (brief question 2, first half; §4.2).** Humans, agent runs (including W1 learner children writing a candidate branch) and optimizer controller runs (I2) may propose; the class changes provenance, how candidates are written and which approval the final promotion needs, never the gates. No proposer can promote its own change: promotion, rollback, retirement and standing decisions are principal actions no run holds (F7). Principals keep a separately labelled **principal-edit lane** with no evidence claim; channels read by unattended runs are governed by default.
4. **What can never be relaxed automatically (brief question 2, second half; §5).** A closed list of eleven invariants, each tied to its accepted note: the default-on fail-closed sandbox (Q-41), the authority floor and architectural invariants, egress, credentials, the supply-chain route for code, principal actions outside runs, finite budgets, encryption of captured content (Q-48), the run boundary, the evaluation instrument, and the pipeline's own statistical floor. A widening is refused, not asked (F8).
5. **Promotable artefacts (§4.3; Q-13, Q-21 G1-6).** Definitions, overlays, profiles, prompts, skills, memory, budget-only run settings and harness code, the last only as a separately built, verified, admitted package version loaded by a new run (S6 §8). Each is content-addressed; a channel pointer selects the digest; runs record what they resolved (F9).
6. **Rollback and retirement (§6).** A performance rollback is itself a comparison (E2 §6.4) or an always-valid harm detection, never one bad run; a deterministic safety trigger (invariant breach, revoked admission, digest mismatch, malware advisory) suspends at once without a statistical claim (F11). Retirement is supersession by a later promotion, a `removal` claim through the full pipeline, or the end of a rolled-back or suspended version; an overdue review of a standing-decision promotion blocks further automation on the channel but reverts nothing.
7. **Acceptance (§7; F5).** Every gate that can advance a candidate requires K ≥ 2 and a concurrent incumbent; only the holdout gate produces promotion evidence. Under E2's simulation model, confirming on the same development cases promoted a candidate overfit to them about 60 % of the time; confirming on the holdout, about 2 %. Single-sample keep promoted a no-better candidate about 18 % of the time, a mean-delta rule about 89 %.
8. **Routed findings and obligation (§9, §10).** Nine findings dispositioned: five close with I1's part (FND-P9-002, FND-P9-003, FND-E2-004, FND-S6-017, FND-W1-014) and four stay deferred for units not yet accepted with I1's part landed (FND-P9-001, FND-P9-007, FND-P9-014, FND-R4-014). OBS-P9-002 is **satisfied**: the open Letta server path does not re-validate MemFS pushes, validation sits in a client hook and a closed service, and `/dream` is a Letta Cloud-only queue (F2, F3).
9. **Outputs.** 12 findings; REQ-IMP-100 … REQ-IMP-141 (42 requirements); 6 sources; 12 new register findings and 9 superseding rows; 1 satisfied and 3 new obligations, plus 1 re-owned. No operator decision is required.

## 2. Evidence findings

### F1 — Shipped learning loops change what future runs load without outcome evidence against the incumbent; the one evaluated path compares single runs against sibling candidates

**Claim:** In the most learning-forward open harnesses read, unattended processes change prompt, memory and skills under provenance, attenuation and reversibility controls but never under measured evidence that the change helps, and Letta's `/mods learn`, the only evaluation-gated path, promotes a passing candidate on single runs against sibling candidates rather than against the installed incumbent; Letta's current documentation describes dreaming as background consolidation into memory with an optional agent review and no approval.
**Status:** VERIFIED (components as recorded in the accepted P9 note; the documentation as fetched)
**Evidence class:** inspected-code (via the accepted note); official-docs (vendor documentation, closed service)
**Evidence:** `docs/research/P9_learning_loop_harnesses.md` F4 ("No field records task success, a score or a comparison against the previous version"), F14 (reflection branch auto-merged by default; "What it lacks is an evaluation gate between 'reflection committed' and 'merged'"), F17 (each candidate "evaluated once per scenario: no replicates, variance or confidence interval … The 'incumbent' in the comparison is another candidate, not the currently installed mod"), F29 (four-control model: provenance, attenuation, reversibility, evidence). `https://docs.letta.com/configuration/memory/index.md` §Dreaming: "Dreaming uses background subagents to review recent conversations, consolidate useful lessons, and update memory without interrupting your active work"; "Agent reviews before applying … does not ask you for approval".
**Retrieved:** 2026-10-26T04:49:44Z–05:00:29Z (P9 read); 2026-10-26T04:56:08Z (documentation fetch)
**Counter-evidence:** Hermes's `write_approval` gate and Letta's `merge: explicit` mode put a person or an agent between proposal and effect when enabled (P9 F3, F14); the reflection arena compares reflection models with blind human votes (P9 F18). None is outcome evidence against the incumbent, and none is the default.
**Implication for the spec:** Every promotion that changes what future runs load without a per-change human decision requires an E2 verdict against a concurrent incumbent on a sealed holdout (§3.4 stages S4–S5; REQ-IMP-107, REQ-IMP-108). Letta's branch-and-merge shape and Hermes's before/after manifests are kept as the record shape (§4.4).
**Outline delta:** CONFIRMS OL-045 (gap 6) at the current Letta release surface; EXTENDS P9 F29 with the documented dreaming behaviour.

### F2 — OBS-P9-002: the open Letta server code does not re-validate MemFS pushes; validation lives in a client hook and a closed memfs service, and `/dream` is a Letta Cloud-only queue

**Claim:** At the `letta-ai/letta` default-branch pin the repository holds no server (a landing page pointing to `letta-code`); the retired V1 server on the `archive` branch proxies `/v1/git/*` to an external memfs service after an access check and, after a successful push, copies each Markdown block's value and its `read_only` field from the pushed HEAD into its database through a lenient parser that never rejects; Letta Code's MemFS remote defaults to Letta Cloud, its shared frontmatter validator leaves ref operations, deletion protection and policy authorisation to callers, and `/dream` enqueues a run only for Cloud-stored agents.
**Status:** VERIFIED for the open code read; INACCESSIBLE for the closed Letta Cloud memfs service and the server-side `/dream` run (closed source)
**Evidence class:** inspected-code; official-docs (docs at pin)
**Evidence:**
- Current repository: `letta-ai/letta@8816d3a85168:README.md#L5-L5` ("The current source code lives in `letta-ai/letta-code`"), `letta-ai/letta@8816d3a85168:README.md#L36-L38` (the `archive` branch "contains the retired Letta V1 API server"), `letta-ai/letta@8816d3a85168:AGENTS.md#L3-L7` and `letta-ai/letta@8816d3a85168:AGENTS.md#L22-L22` (docs at pin: "Do not infer current Letta behavior from this repository").
- Retired V1 server, git endpoint: `letta-ai/letta@56ba9c255526:letta/server/rest_api/routers/v1/git_http.py#L1-L18` (proxied to the external memfs service, which "handles git smart HTTP protocol"), `letta-ai/letta@56ba9c255526:letta/server/rest_api/routers/v1/git_http.py#L262-L299` (501 without a memfs service; actor-to-agent access check; push detected for the deferred sync), `letta-ai/letta@56ba9c255526:letta/server/rest_api/routers/v1/git_http.py#L333-L344` (sync runs after the upstream returns status < 400), `letta-ai/letta@56ba9c255526:letta/server/rest_api/routers/v1/git_http.py#L127-L150` (frontmatter parsed from the pushed file and `read_only=parsed.get("read_only")` passed on), `letta-ai/letta@56ba9c255526:letta/server/rest_api/routers/v1/git_http.py#L165-L191` (blocks missing from HEAD are detached), `letta-ai/letta@56ba9c255526:letta/services/block_manager_git.py#L111-L122` (existing block: value and `read_only` overwritten from the arguments, no check of the stored flag), `letta-ai/letta@56ba9c255526:letta/services/memory_repo/block_markdown.py#L163-L182` (missing or malformed frontmatter is treated as plain value, never rejected), `letta-ai/letta@56ba9c255526:letta/services/memory_repo/memfs_client_base.py#L1-L9` (open-source local client; "The cloud/enterprise version (memfs_client.py) connects to the memfs HTTP service instead"). The V1 routers directory has no reflection router, and `routers/v1/agents.py` has no `reflection` or `dream` route (file read for those terms).
- Current client: `letta-ai/letta-code@0c173edfa0ed:src/backend/api/memfs-git-proxy.ts#L36-L60` (MemFS server URL "Falls back to Letta Cloud when no memfs-specific URL is set"), `letta-ai/letta-code@0c173edfa0ed:src/memory-frontmatter.ts#L9-L17` ("Canonical content checks used by the installed hook and external tree readers … Ref operations, deletion/rename protection and policy authorization remain caller responsibilities"), `letta-ai/letta-code@0c173edfa0ed:src/backend/api/reflection-runs.ts#L13-L14` ("/dream requires an agent stored on Letta Cloud. Local and custom backends are not supported."), `letta-ai/letta-code@0c173edfa0ed:src/backend/api/reflection-runs.ts#L50-L60` (enqueue only: `POST /v1/agents/{id}/reflection/runs`).
**Retrieved:** 2026-10-26T04:53:00Z–04:56:08Z (heartbeat window)
**Counter-evidence:** The external memfs service, which actually receives pushes for Cloud and enterprise deployments, is not in either repository, so it may validate pushes; the letta-code comment that the validator is used by "external tree readers" hints that some server-side reader calls it. The archive is historical by the vendor's own statement and need not describe Letta Cloud today. P9 F13's derivation that an agent with an unrestricted shell can skip a client hook stands.
**Implication for the spec:** The component that accepts a new version of a learned artefact must enforce its validation and protection rules, whatever any client did (P9 REQ-POS-1106): in Heniochos that component is `improve`'s channel writer together with the artefact's own loader, which re-validate the exact candidate digest at Proposal and again at promotion (§4.4, REQ-IMP-102, REQ-IMP-126). OBS-P9-002 is satisfied (§10).
**Outline delta:** CONFIRMS OL-045 (validation is not enforced where versions are accepted in the open code); CORRECTS P9 §9 (the `letta-ai/letta` repository at HEAD is not the server behind Letta Code; the current open server is in `letta-code` and the hosted one is closed).

### F3 — Canarying is a partial, time-limited deployment judged against a concurrent control; before/after comparisons are risky, one canary at a time is advised, and staged canaries widen exposure as confidence grows

**Claim:** The Google SRE Workbook defines canarying as "a partial and time-limited deployment of a change in a service and its evaluation" against the remainder of the service as control ("effectively an A/B testing process"), warns that before/after evaluation is risky because "time is one of the biggest sources of change in observed metrics", "strongly advise[s] running only one canary deployment at a time", asks that a canary be sizeable and long enough to be representative (including time of day), and recommends multi-stage canaries that begin small with the clearest failure metrics.
**Status:** VERIFIED
**Evidence class:** official-docs (practitioner documentation)
**Evidence:** `https://sre.google/workbook/canarying-releases/` (chapter 16, Warner and Davidovič): the definition paragraph; §"Choosing a Canary Population and Duration" (one canary at a time; size and duration; traffic volume; time of day); §"Before/After Evaluation Is Risky"; §"Use a Gradual Canary for Better Metric Selection"; §"Dependencies and Isolation" (shared failure domains between canary and control).
**Retrieved:** 2026-10-26T05:00:29Z
**Counter-evidence:** The chapter is about services with continuous traffic; a single-user local deployment has no concurrent control population, so a canary there degenerates to a watch window, which the chapter itself calls risky. It deliberately steers "clear of a deep dive into statistics".
**Implication for the spec:** The canary stage assigns runs to canary or control concurrently by a stable hash, never before/after; one canary per channel; staged exposure; minimum size and duration declared before start (§6.2; REQ-IMP-115). Where no concurrent traffic exists, the stage is a recorded skip and the holdout carries the evidence (§6.2 rule 7).
**Outline delta:** EXTENDS OL-068 (governed promotion) with canary and rollout practice; CONFIRMS E2 §4.3's concurrent-arm rule for production.

### F4 — Continuous monitoring of a fixed-horizon test inflates its error; always-valid p-values (the mSPRT, including a two-stream version) keep Type I error under any stopping time

**Claim:** Johari, Pekelis and Walsh show that p-values and intervals from A/B tests "are wholly unreliable if users endogenously choose samples sizes by continuously monitoring their tests" (Type I error "can easily increase fivefold"), define always-valid p-values that control Type I error "under any data-dependent rule the user might choose to stop the experiment", build them from mixture sequential probability ratio tests, and give two-stream versions for treatment against control (exact for normal data, approximate via the central limit theorem for binary data).
**Status:** VERIFIED (abstract, introduction and §6.1 summary read; proofs not read)
**Evidence class:** paper
**Evidence:** arXiv 1512.04922v3 (`https://arxiv.org/abs/1512.04922`; HTML copy `https://arxiv.org/html/1512.04922v3`, sha256 in Pins), text copy lines 141–145 (peeking inflation; always-valid definition and Type I control at any stopping time), 150 (mSPRT), 341–343 (two-stream p-values: normal exact, binary approximate). E2 F10 measured the same inflation for agent-style trials (five unplanned looks raised 0.049 to 0.130).
**Retrieved:** 2026-10-26T05:00:42Z
**Counter-evidence:** The binary two-stream version is approximate (CLT), which under-covers on small samples (E2 F4); efficiency results are asymptotic. E2 deferred sequential designs to C2 for verdicts (E2 §5.12).
**Implication for the spec:** Promotion verdicts stay fixed-horizon E2 verdicts. The canary and rollout watch only for harm, with always-valid two-stream tests whose rejection is a controlled WORSE detection, so a halt is never a single-sample decision and never a promotion (§6.2 rules 4–6; REQ-IMP-115, REQ-IMP-117). A minimum exposure before any halt on a binary metric limits the CLT approximation.
**Outline delta:** EXTENDS OL-113 ("no single-sample promotion or rollback") to continuously monitored canaries.

### F5 — Measured: confirming on the development cases promotes an overfit candidate about 60 % of the time and on a holdout about 2 %; single-sample keep and mean-delta rules promote no-better candidates at 18 % and 89 %

**Claim:** In a model-free simulation of E2's paired, replicated binary-trial family (ten candidates screened on 60 development cases, 2,000 simulated experiments per scenario, two random streams), confirming the screen's best on the same development cases with fresh trials and a valid case-level test promoted a candidate tuned to half the development cases in 0.603 and 0.597 of experiments, against 0.023 and 0.021 when confirming on 100 fresh holdout cases; under the global null the holdout gate promoted something in 0.021–0.024 (nominal one-directional 0.025), single-sample keep in 0.176–0.179 and a mean-delta rule in 0.887–0.889; with a real 10-point improvement the holdout gate promoted it in 0.598–0.623 with K = 3 and 0.230–0.248 with K = 1.
**Status:** VERIFIED (as a measurement of the simulated model; the model's realism is an assumption)
**Evidence class:** measured-spike
**Evidence:** `docs/design/I1_artifacts/spike-gate-sim.md` §5 (model, scenarios, gates), §6 (table), §7 (second stream), §8 (knob effects). The harm scenario (all ten candidates −5 points): mean-delta rule 0.694, single-sample keep 0.151, confirmatory gates ≤ 0.001.
**Retrieved:** 2026-10-26T05:03:56Z (second canonical run completed; the first at 05:03:30Z)
**Counter-evidence:** The overfit mechanism is stylised and its size chosen to be visible; real overfitting may be smaller, and then the gap narrows. Development-split confirmation held its level under the plain null (0.023), because there the persistent case-by-arm interaction is small; the defect appears only when candidates are selected or tuned on the same cases, which is exactly what optimizers and learning loops do (E2 F9).
**Implication for the spec:** Screening on the development split never yields promotion evidence; only the holdout gate does (REQ-IMP-107, REQ-IMP-108). K ≥ 2 is required at every gate that can advance a candidate (REQ-IMP-109; E2 REQ-EVAL-222): K = 1 kept the level but lost more than half the power here.
**Outline delta:** CONFIRMS OL-113 (holdouts; no single-sample promotion) with a measurement under E2's model; EXTENDS X2 scenario S-k (optimizer overfit caught by holdout).

### F6 — Derivation: a decision rule that is a conjunction of level-α tests promotes a candidate with some false component at most at level α, while a disjunction needs adjustment; so promotion rules are conjunctions over E2 verdicts, with positive evidence required for safety guards

**Claim:** If a rule promotes only when every component test rejects its own null at level α, then whenever at least one component null is true the probability of promoting is at most the probability that this component rejects, which is at most α; a rule that promotes when any component rejects can err at up to the sum of the components' levels; and a guard written as "not WORSE" is satisfied by INCONCLUSIVE, so it cannot show the absence of harm, while E2's `nonInferior` flag can.
**Status:** VERIFIED (as a derivation)
**Evidence class:** derivation
**Evidence:** Derivation above (the intersection-union argument). E2 §5.7 rules 1–4 (verdicts from a difference test and a TOST; `nonInferior` from the lower one-sided test at the family-adjusted level; "A composite decision such as … is I1's rule"), §5.6 (Holm within a family), REQ-EVAL-228 (composite decisions belong to their consumer). E2 F7 (Lakens' four outcomes). Implication within E2's rules: EQUIVALENT (adjusted TOST p ≤ α) implies that the lower one-sided test rejects at the margin, and BETTER implies a positive difference at α, so either implies non-inferiority at a positive margin; a cost rule can therefore ask for `nonInferior` alone instead of "EQUIVALENT or BETTER or `nonInferior`".
**Retrieved:** derivation written 2026-10-26T05:07:54Z–05:10:47Z (heartbeat window); E2 read 2026-10-26T04:49:44Z–05:00:29Z
**Counter-evidence:** Conjunctions are conservative: power falls as components are added. Holm across candidates is still needed when several candidates reach the holdout (E2 §5.6). The implication "EQUIVALENT ⇒ non-inferior" holds only if the declared non-inferiority margin is at least the equivalence margin; rules therefore declare one margin per metric.
**Implication for the spec:** §3.6: rules are `all` of typed atoms over verdicts and flags, templates per claim, safety guards require `nonInferior`, no `any` (REQ-IMP-110). This answers E2 open question 6's second half.
**Outline delta:** EXTENDS OL-113 ("four-outcome verdict") with the consumer side; discharges FND-E2-004's I1 part.

### F7 — Derivation: who proposes changes only provenance, the way candidates are written and the approval a promotion needs; no proposer can promote its own change

**Claim:** Because promotion, admission and policy writes are principal actions that no run can hold (S3 architectural invariant 1; S6 REQ-SEC-337), a human, an agent run and an optimizer differ only in how a candidate reaches the candidate store (a principal's edit; a confined child's candidate branch; an optimizer's documents, which are data), what provenance the proposal carries, and whether its promotion needs a per-change human decision or may run under a standing decision; the gates are identical, and the gates are where the evidence is.
**Status:** VERIFIED (as a derivation over accepted notes)
**Evidence class:** derivation
**Evidence:** S3 §3.5 ("no run holds a principal action"), §3.3 rows 13 and 15 (`spawn`, `state.write` stores), §5.4 (widening is an `ask` of class `principal`), §5.6 (`review@1`: learned changes land "only where I1's evidence gate reviews them"); S6 F17 rule 5 ("only a principal (or I1's governed pipeline acting under a principal's standing decision) can admit it, and only a new run loads it"), §8.2 rule 4; W1 §5.6 (learner profile; "the merge is I1's decided effect, never the child's"), §6.2 ("Nothing merges automatically"); E2 §3.10 ("Specs written by an optimiser (I2) are data"); K7 §5.13 ("Agent-authored definitions are untrusted input until validated and admitted, and take effect only from a new run"); P9 F2, F15 (in-process whitelists and auto-allowed own-memory writes as the shipped counter-examples).
**Retrieved:** 2026-10-26T04:49:44Z–05:00:29Z (notes); derivation written 2026-10-26T05:07:54Z–05:10:47Z (heartbeat window)
**Counter-evidence:** A human principal can always change a channel's governance policy and edit an artefact directly; that is not a loophole but a recorded principal action with no evidence claim (§4.2 lane 2). An optimizer that controls both candidate generation and the choice of what reaches the holdout can still spend the holdout's query budget adaptively; E2's metered gate and I1's per-proposer allocation bound that (§3.7).
**Implication for the spec:** §4.2 table; REQ-IMP-103, REQ-IMP-124, REQ-IMP-125, REQ-IMP-130.
**Outline delta:** EXTENDS OL-045 (who may change what) with the proposer model.

### F8 — Derivation: eleven safety invariants, each already decided by an accepted note or operator ruling, form a closed list that no promotion, standing decision or proposer may relax

**Claim:** The accepted notes and rulings fix eleven properties whose weakening would change who or what a run can reach rather than how well it performs (the default-on, fail-closed sandbox; the authority floor and architectural invariants; egress; credentials; the code supply chain; principal actions outside runs; finite budgets; encryption of captured content; the run boundary; the evaluation instrument; the statistical floor); each can be checked deterministically on the resolved plans and documents of base and candidate, so the invariant gate refuses any widening instead of asking for it.
**Status:** VERIFIED (as a derivation over the cited decisions and notes)
**Evidence class:** derivation; operator-statement
**Evidence:** §5.1 table, row by row: Q-41 and S1 REQ-SEC-100, -101, -112; S3 §3.5 floor and architectural invariants, §3.6 layering, K7 REQ-KRN-212; S1 REQ-SEC-105, -106, -107 and S3 §3.3 `net.connect`; S4 §6 rows 12 and 19, K7 REQ-KRN-213; S6 F17, F18, REQ-SEC-304, -308, -323, -324, -335 to -337, Q-6, Q-47; S3 F18; P9 REQ-POS-1115 and U1 §6.3 V2 ("loosening a safety default … is breaking"); Q-48 and S4 §6 row 26; K7 REQ-KRN-218 and F5; E1 REQ-EVAL-117 and E2 F9; E2 §6.4.
**Retrieved:** 2026-10-26T04:49:44Z–05:00:29Z (notes and DECISIONS)
**Counter-evidence:** A list can be incomplete: a new part that adds an effect path or a new safety default must add a row, as S3 F15 requires of its mediation inventory. Some invariants are only partly checkable statically (an artefact that makes an agent *attempt* more forbidden actions widens nothing in policy); the dynamic security counters of §5.2 cover that case and block automatic promotion, not runs.
**Implication for the spec:** §5; REQ-IMP-113, REQ-IMP-114, REQ-IMP-139.
**Outline delta:** EXTENDS OL-045 ("governed") with a closed invariant list; CONFIRMS Q-41 for promoted changes.

### F9 — Derivation: promotable artefacts are content-addressed documents and admitted package versions selected by channel pointers at the run boundary; principal edits are a separate, labelled lane

**Claim:** K7 makes definitions, overlays and plans content-addressed artifacts recorded on every run and applies new plans only to new runs, P9 shows learned context stored as content-addressed versions with an author and a reason, and S6 makes code a new admitted package version; a channel pointer from an artefact name to a digest, moved only by a recorded principal action and resolved when a run compiles, is therefore enough to promote, roll back and retire every artefact kind without touching a running run.
**Status:** VERIFIED (as a derivation over the cited notes)
**Evidence class:** derivation
**Evidence:** K7 §4.3 rule 5 ("Definitions are artifacts … referenced by digest"), REQ-KRN-218 (a run keeps its plan; new plans apply only to new runs), F6, §5.4 rule 5 ("a learned change to a *definition* is a new definition version effective from the next run"); P9 F13 (MemFS: versioned files with author and reason), F30, REQ-POS-1100, REQ-POS-1105; S6 §8.2 (route), §3.4 rule 3 (admission ids outside the plan digest); Q-13 and Q-21 G1-6 (declarative documents are the source of truth).
**Retrieved:** 2026-10-26T04:49:44Z–05:00:29Z
**Counter-evidence:** Memory and skill versions are attributable in an experiment only if the version a run loads is inside its plan digest, which K7's plan schema does not yet name for instruction and memory sources (K7 §4.3 lists components and their configuration; whether the loaded memory version is configuration is K5's to say). Until then E2 would treat such levels as `declared` and verdicts would carry `identity_declared`.
**Implication for the spec:** §4.3 (closed artefact kinds), §4.5 (channels), §4.2 lane 2; REQ-IMP-100, REQ-IMP-101, REQ-IMP-125 to REQ-IMP-127; open question 2 to K5.
**Outline delta:** EXTENDS OL-068 (governed promotion) with the channel model; CONFIRMS Q-21 G1-6 for promoted artefacts.

### F10 — Derivation: a verdict's scope labels decide whether it can back a promotion; validity blockers never yield one, assurance blockers yield only an advisory outcome

**Claim:** E2 already labels verdicts whose meaning is narrower than a whole-run, identified, budget-matched comparison (`identity_declared`, `budget_unverified`, `comparability_annotated`), and R4 labels counterfactual verdicts `continuation-given-prefix`; separating blockers that make a verdict invalid as evidence (truncation, missingness, interim, K < 2, no holdout, exploratory family, counterfactual estimand) from blockers that only weaken what the evidence is about (declared identity, unverified budget) lets a standalone adopter use the gate as an advisor without relaxing E2's floor, while a comparability annotation, which E2's floor does not block, need only restrict the decision to a human principal.
**Status:** VERIFIED (as a derivation over E2 and R4)
**Evidence class:** derivation
**Evidence:** E2 §3.7 ("I1 decides whether such verdicts may back a promotion"), §5.1 `VerdictFlag`, §6.4 (the floor; "I1 may add rules; it may not relax these"), REQ-EVAL-209; R4 §6.2 CF4 ("I1 must not treat it as a whole-run verdict"), F15 counter-evidence (conditioning on the incumbent's prefix favours the incumbent).
**Retrieved:** 2026-10-26T04:49:44Z–05:00:29Z
**Counter-evidence:** An adopter could act on an advisory PROMOTE anyway; the gate cannot prevent that outside Heniochos channels, and says so in the decision record.
**Implication for the spec:** §3.6 eligibility floor, §3.8 standalone story; REQ-IMP-109, REQ-IMP-111, REQ-IMP-112, REQ-IMP-133.
**Outline delta:** EXTENDS OL-113 with promotability rules for narrowed estimands.

### F11 — Derivation: a performance rollback is a comparison, but a deterministic safety trigger is not a sample, so it may suspend at once without a statistical claim

**Claim:** E2 requires a rollback to rest on a WORSE verdict "not one bad production run", and OL-113 forbids single-sample rollback; but a revoked admission, a digest mismatch, a malware advisory or a detected invariant breach are deterministic facts about the artefact or its authority, not outcome samples, and fail-closed handling of them is what Q-41, S6 §3.11 and S3 §5.4 ("narrowing applies at once") already require; restoring the last promoted version is a tightening toward evidence-backed state.
**Status:** VERIFIED (as a derivation)
**Evidence class:** derivation
**Evidence:** E2 §6.4 ("A rollback is also a comparison"); S6 §3.11 (revocation while a run is live), REQ-SEC-320; S3 §5.4; Q-41 (fail closed); A4 F19 ("A single stochastic sample per arm cannot decide KEEP/REVERT").
**Retrieved:** 2026-10-26T04:49:44Z–05:00:29Z
**Counter-evidence:** A suspension that restores an older version can itself reintroduce a defect the newer version fixed; the restored version passed its own gates when promoted, and the suspended one may re-enter only through a new proposal.
**Implication for the spec:** §6.3 (statistical rollback), §6.4 (suspension); REQ-IMP-117, REQ-IMP-118.
**Outline delta:** CONFIRMS OL-113 ("no single-sample rollback") and EXTENDS it with the deterministic-trigger exception.

### F12 — Derivation: a standing decision must be a bounded, expiring, principal-issued record that names targets, proposers, claims and evidence floors, and can never cover a change a principal would have to consent to interactively

**Claim:** S6 lets I1 admit a candidate package only "under a principal's standing decision recorded as such, with the same approval class rules", S6 §4.2 requires `human-interactive` consent for in-process placement and provenance downgrades and re-consent for capability-summary changes, and S3 makes widening an `ask` of class `principal`; a standing decision is therefore a principal action that delegates only promotions whose every consent requirement is already satisfied by its terms, with a mandatory expiry and a rate limit so that a delegated pipeline cannot drift unboundedly.
**Status:** VERIFIED (as a derivation over S6 and S3)
**Evidence class:** derivation
**Evidence:** S6 F17, §8.2 rule 4, §4.2 step 4 (approval classes), REQ-SEC-304, -306, -336, open question 9; S3 §3.6 `approvals.standing` (`maxScope: run`; S7 owns persistence), §5.4.
**Retrieved:** 2026-10-26T04:49:44Z–05:00:29Z
**Counter-evidence:** S3's policy example limits standing approvals to run scope; a standing promotion decision outlives any run by design, so it is a separate record under `improve`, issued and revoked as principal actions, not an S3 standing approval. S7 may want one presentation for both.
**Implication for the spec:** §4.6; REQ-IMP-122, REQ-IMP-123. This answers S6 open question 9.
**Outline delta:** EXTENDS OL-045 with delegated, bounded automation.

## 3. Part I1-A — the pipeline and its gates

### 3.1 Responsibility and boundary

I1-A turns a proposal into a promotion, a rejection or a hold, one stage at a time, and records why. Each stage is a **gate**: a pure function from recorded evidence (E2 results and verdicts, validation reports, invariant reports, canary monitors) to PASS, FAIL or HOLD with typed blockers. The pipeline orchestrates the work that produces the evidence (it asks `experiments` to plan and run experiments, the holdout gate to answer, `compose` and the artefact loaders to validate), but it computes no statistic (E2 does), runs no agent (trial runners do), admits no code (S6's `trust` does, under a principal's decision) and decides no authority (S3 does). Its one write that changes future runs is the channel pointer move of §4.5, which it performs only as a principal action or under a standing decision (§4.6).

### 3.2 Alternatives considered

| Option | Seen in | Verdict | Reason (sources) |
|---|---|---|---|
| Unattended self-modification, governed by provenance, attenuation and reversibility only | Hermes background review; Letta reflection auto-merge (P9 F1, F14, F29) | Rejected | No outcome evidence before the change takes effect (F1) |
| Candidate generation with single-run checks against sibling candidates | Letta `/mods learn` (P9 F17) | Rejected as the gate; its declarative assertion spec is kept as a case format (FND-P9-014) | No incumbent arm, no replicates; the spike's mean-delta and single-sample rules promote no-better candidates at 0.89 and 0.18 (F5) |
| Human approval of each learned change | Hermes `write_approval` (P9 F3); Letta `merge: explicit` (P9 F14) | Kept as the principal-edit lane (§4.2), not as evidence | A person's judgement is not a measurement and does not scale to optimizer output |
| Promotion on a development-split verdict with a valid test | — | Rejected | Selection and tuning on the same cases overfit them: 0.60 false promotion against 0.02 on a holdout (F5; E2 F9) |
| Sequential (always-valid) testing for the promotion verdict itself | Johari et al. (F4) | Deferred (E2 §5.12 defers sequential verdicts to C2) | Kept only for canary harm monitors, which can halt but never promote |
| Bandit allocation across candidates | — | Rejected for confirmation | Conflicts with E2's concurrent-incumbent and fixed-horizon rules (E2 §5.12) |
| **A staged pipeline: pre-registered hypothesis, counterexamples, matched-budget screening on development, one metered holdout confirmation, a deterministic invariant gate, a concurrent canary with always-valid harm monitors, staged rollout, recorded retirement** | — | **Chosen** | F1, F3–F8 |

### 3.3 Stages, entry and exit criteria (brief question 1)

Stage identifiers are fixed (`S0` … `S8`). "K ≥ 2" means E2's confirmatory or screening experiment ran at least two replicates per case and arm (E2 REQ-EVAL-222). "Matched" means every cell of the comparison references the channel's `RunSettings` digest and records identical envelopes except a declared budget factor (K7 REQ-KRN-230; E2 §3.5 rule 5, REQ-EVAL-233). Every transition appends an `improve.stage.*` event (§3.9).

| Stage | Purpose | Entry criteria | Exit (PASS) criteria | FAIL / HOLD | Evidence produced |
|---|---|---|---|---|---|
| **S0 Proposed** | Record the request | A `ChangeProposal` (§4.4) with target channel, base digest equal to the channel's current digest, ≥ 1 candidate digest, proposer, provenance and claim | Every candidate is stored content-addressed and passes its own loader's validation (K7 `validate` for documents; K5 for instructions, memory and skills; S6 `resolve` and `verify` for packages); the static invariant pre-check (§5.2 part A) finds no widening; the proposer may propose for this target (§4.2); for agent proposers, the authoring run's recorded sandbox enforcement level was `full` and, for a child run, its placement was `sandbox` (S1 REQ-SEC-110; W1 §5.6) | FAIL `invalid`, `not_loadable`, `invariant_widening`, `proposer_not_permitted`, `authoring_unconfined` | `improve.proposal.submitted`, `.validated` or `.rejected` |
| **S1 Hypothesised** (failure hypothesis) | Pre-register what is claimed and how it will be judged | S0 PASS | A `FailureHypothesis` (§4.4) fixes: the claim; the failure class and its motivating cases (for `fix`); the primary metric, guard metrics with classes and margins; minimum detectable effect and equivalence margin; the decision rule (§3.6); the screening and confirmatory `AnalysisPlan`s (E2 §5.1), whose digests are recorded before the first screening trial; the planned power of the confirmatory stage (E2 `plan()`) is ≥ 0.8 within the proposal's budget | FAIL `underpowered` or `over_budget` (re-plan or withdraw) | `improve.hypothesis.registered` with all digests |
| **S2 Reproduced** (counterexamples) | Show that the failure exists and is not a fluke | S1 PASS and claim `fix` (other claims record `improve.stage.skipped{reason: 'no_failure_claim'}`) | The counterexample set is a dataset version on the development or a regression split, never the holdout (E1 REQ-EVAL-104, -105); the failure class's cases are split at registration into a development portion and a held-out portion that joins the holdout's strata (E5 supplies the split; open question 3); on the development portion the incumbent's failure rate, from an E2 experiment with K ≥ 2, exceeds the hypothesis's declared threshold | HOLD `not_reproduced` (parked, not deleted; a later proposal may cite it) | `improve.counterexamples.bound`; an E2 experiment id |
| **S3 Screened** (matched-budget evaluation) | Choose what is worth a holdout query | S1 PASS (and S2 PASS for `fix`) | One E2 experiment on the development split: every candidate and the incumbent as concurrent arms in the same blocks (E2 §4.3), matched, K ≥ 2, purpose `exploratory` or `confirmatory`; at most `maxToHoldout` candidates (default 1, at most 3) whose development verdicts satisfy the decision rule with the development plan's margins and carry no validity blocker go on; the confirmatory plan is re-run with the development variance estimates (E2 REQ-EVAL-236) and still reaches power ≥ 0.8 | FAIL `screen_rule_failed`; HOLD `screen_inconclusive` (more cases or replicates, re-planned) | E2 experiment id and result digest; development verdicts (**never promotion-eligible**) |
| **S4 Confirmed** (holdout) | Produce the only promotion evidence | S3 PASS; the base still equals the channel's digest (else `stale`, back to S3); the holdout version has query budget for every candidate (E2 §5.10) | One confirmatory E2 experiment on the holdout through the holdout gate: each candidate one pre-registered comparison against the concurrent incumbent, matched, K ≥ 2, fixed horizon (E2 REQ-EVAL-230), Holm across the candidates (E2 §5.6); the analysis-plan and rule digests equal the registered ones; the gate decision of §3.6 is `eligible: true` and the rule holds | FAIL `rule_failed`; HOLD `holdout_spent`, `holdout_gap`, `truncated` and other validity blockers (§3.6) | `experiments.holdout.queried`; `improve.gate.decided{gate: 'S4'}` |
| **S5 Cleared** (security-invariant check) | Prove no invariant is relaxed by the exact artefacts to be promoted | S4 PASS | The invariant report (§5.2) over the exact candidate digests, their resolved plans and the S3 and S4 trials' security counters shows no widening of any of INV-1 … INV-11 and no new category of attempted floor violation; for packages, S6's verification evidence is complete and the admission proposal is ready (§4.5 rule 6) | FAIL `invariant_widening` (refused, never asked); HOLD `security_review` (new attempted-violation category: automatic promotion blocked, a human principal may review and promote) | `improve.invariants.checked` |
| **S6 Canaried** | Catch what the datasets did not represent | S5 PASS; no other canary is live on the channel (F3); the channel serves concurrent traffic (else a recorded skip, §6.2 rule 7) | The candidate serves a hash-assigned fraction of new runs beside the incumbent (§6.2) for at least the declared minimum runs per arm and minimum duration; no deterministic safety trigger; no always-valid harm monitor rejected; the assignment ratio check passed | FAIL `canary_harm` (statistical, controlled) or suspension (deterministic, §6.4); HOLD `canary_underexposed` | `improve.canary.*` |
| **S7 Promoted** (rollout) | Make the candidate what new runs load | S6 PASS or recorded skip; a principal decision or an active standing decision covering this proposal (§4.6); for packages, the S6 admission record exists (§4.5 rule 6) | The channel pointer moves through the declared rollout steps (§6.3) to 100 %; the watch window passes; the previous digest is kept as the rollback target | Rollback (§6.3) or suspension (§6.4) | `improve.channel.moved` (principal stream), `improve.rollout.step`, `improve.promoted` |
| **S8 Retired** | Take a version out of service, recorded | Superseded by a later promotion after the rollback-retention period; or a `removal` proposal promoted (§6.5); or a rollback or suspension (§6.3, §6.4); or a principal's decision for a version no channel points at | The version is resolvable by no channel; it stays resolvable by digest for replay, resume, forks and bundles while any run record references it | — | `improve.retired` |

### 3.4 State transitions (one proposal)

```mermaid
stateDiagram-v2
  [*] --> Proposed: propose() — ChangeProposal recorded
  Proposed --> Rejected: invalid / not loadable / invariant widening / proposer not permitted / authoring run unconfined
  Proposed --> Hypothesised: register() — hypothesis, rule, analysis plans by digest
  Hypothesised --> Withdrawn: underpowered or over budget (proposer withdraws or re-plans)
  Hypothesised --> Reproduced: claim fix — counterexamples reproduce on the incumbent (K >= 2)
  Hypothesised --> Screening: claim improve / cost / neutral / removal (skip recorded)
  Hypothesised --> Parked: claim fix — counterexamples do not reproduce
  Reproduced --> Screening
  Screening --> Confirming: dev rule holds, no validity blocker, confirmatory plan powered, query budget available
  Screening --> Rejected: dev rule fails
  Screening --> Screening: inconclusive — re-planned with more cases or replicates
  Confirming --> Clearing: holdout gate eligible and rule holds
  Confirming --> Rejected: rule fails on the holdout
  Confirming --> OnHold: holdout spent / holdout gap / truncated / missingness / drift
  Confirming --> Screening: base moved (stale incumbent)
  OnHold --> Confirming: fresh holdout split (E5) or re-planned budget
  Clearing --> Canary: invariant report clean
  Clearing --> Rejected: invariant widening (refused)
  Clearing --> SecurityReview: new attempted-violation category
  SecurityReview --> Canary: human principal decides to continue
  SecurityReview --> Rejected: principal declines
  Canary --> RollingOut: minimum exposure, no harm, ratio check passed
  Canary --> RollingOut: no concurrent traffic (recorded skip)
  Canary --> Rejected: always-valid harm detected (controlled WORSE)
  Canary --> Suspended: deterministic safety trigger
  RollingOut --> Promoted: 100 % and watch window passed
  RollingOut --> RolledBack: harm detected during a rollout step
  RollingOut --> Suspended: deterministic safety trigger
  Promoted --> Retired: superseded / removal promoted
  Promoted --> RolledBack: WORSE verdict for the promoted version against the restored one
  Promoted --> Suspended: deterministic safety trigger
  RolledBack --> Retired
  Suspended --> Retired
  Rejected --> [*]
  Withdrawn --> [*]
  Parked --> [*]
  Retired --> [*]
```

### 3.5 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// contracts/improve (types only; A3 REQ-ARCH-113). Implementation in @scope/improve.
// Depends on contracts and on the experiments result types only (K7 F2: no compose dependency).
type ProposalId = Digest
type StageId = 'S0' | 'S1' | 'S2' | 'S3' | 'S4' | 'S5' | 'S6' | 'S7' | 'S8'
type Claim = 'improve' | 'fix' | 'cost' | 'neutral' | 'removal'

interface GateEvidence {
  stage: StageId
  registration: { event: EventRef; analysisPlanDigest: Digest; ruleDigest: Digest; at: Instant }
  result?: ExperimentResult                  // E2 §6.1, read from experiments.analysis.recorded; never recomputed here
  comparisons?: ComparisonResult[]           // E2 §5.1, one per candidate × metric
  incumbent: { channel: ChannelRef; digestAtProposal: Digest; digestNow: Digest }
  invariants?: InvariantReport               // §5.2 (S5 only)
  canary?: CanaryReport                      // §6.2 (S6 only)
}
interface GateDecision {
  stage: StageId; outcome: 'PASS' | 'FAIL' | 'HOLD'
  eligible: boolean                          // true only with no validity, invariant or rule blocker and no assurance blocker
  requiresHuman?: ('comparability_annotated' | 'security_review' | 'margin_above_cap')[]   // eligible, but not under a standing decision
  advisory?: 'PROMOTE' | 'HOLD' | 'REJECT'   // what the rule says when the only blockers are assurance blockers (§3.8)
  blockers: Blocker[]
  inputs: { resultDigest?: Digest; verdicts: EventRef[]; ruleDigest: Digest; registeredAt: EventRef }
}
type Blocker =
  | { kind: 'validity'; code: ValidityCode }
  | { kind: 'assurance'; code: 'identity_declared' | 'budget_unverified' }
  | { kind: 'rule'; atom: number; got: Verdict | 'flag_absent' }
  | { kind: 'invariant'; code: InvariantId; detail: string }
type ValidityCode =                          // closed; '_'-prefixed extensions (A3 REQ-ARCH-121)
  | 'not_confirmatory' | 'exploratory_family' | 'k_below_2' | 'underpowered' | 'no_holdout' | 'dev_split_only'
  | 'holdout_spent' | 'holdout_gap' | 'truncated' | 'differential_missingness' | 'excess_missingness' | 'cell_drift'
  | 'interim' | 'knob_effect_withdrawn' | 'plan_not_registered' | 'plan_mismatch' | 'rule_mismatch'
  | 'registered_after_start' | 'envelope_mismatch' | 'stale_incumbent' | 'counterfactual_estimand'

interface DecisionRule {                     // 'heniochos/decision-rule@1'; data only (K7 §5.4); digest recorded at S1
  schema: 'heniochos/decision-rule@1'
  claim: Claim
  all: RuleAtom[]                            // conjunction only (F6); an empty list is invalid
}
type RuleAtom =
  | { metric: MetricId; verdictIn: Verdict[] }        // e.g. ['BETTER']; INCONCLUSIVE is never allowed in the set
  | { metric: MetricId; flag: 'nonInferior' }         // positive evidence of no harm beyond the metric's margin (E2 §5.7 rule 4)
  | { metric: MetricId; notVerdict: 'WORSE' }         // only for guards of class 'quality' or 'cost', never 'safety'
interface GuardSpec { metric: MetricSpec; class: 'safety' | 'cost' | 'quality'; margin: number }   // margin also the metric's non-inferiority margin

interface PromotionGate {                    // the standalone, pure part (§3.8)
  decide(evidence: GateEvidence, rule: DecisionRule, policy?: GatePolicy): GateDecision
  checkInvariants(base: ResolvedArtefacts, candidate: ResolvedArtefacts, trials?: SecurityCounters): InvariantReport   // §5.2
}
interface GatePolicy {                       // may only tighten (REQ-IMP-114)
  maxMargin?: Partial<Record<GuardSpec['class'] | 'primary', number>>
  minPower?: number                          // >= 0.8
  requireComparabilityFree?: boolean         // automatic promotion: true (fixed)
}

interface Improve {                          // @scope/improve: the pipeline
  propose(input: ChangeProposalInput, by: ProposerRef): Promise<ProposalId | Refusal>
  register(id: ProposalId, h: FailureHypothesis): Promise<EventRef | Refusal>
  advance(id: ProposalId, deps: PipelineDeps): Promise<StageOutcome>     // idempotent; drives §3.4 from recorded facts
  promote(id: ProposalId, by: PrincipalDecision | { standing: StandingDecisionId }): Promise<PromotionRecord | Refusal>
  rollback(channel: ChannelRef, evidence: RollbackEvidence, by: PrincipalDecision | { standing: StandingDecisionId }): Promise<RollbackRecord | Refusal>
  suspend(channel: ChannelRef, trigger: SafetyTrigger): Promise<RollbackRecord>                 // tightening; always allowed (§6.4)
  retire(artefact: ArtefactRef, reason: RetirementReason, by: PrincipalDecision | { standing: StandingDecisionId } | 'superseded'): Promise<RetirementRecord | Refusal>
  resolve(channel: ChannelRef, run: RunRef): Resolution                                       // what a NEW run loads (§4.5)
}
interface PipelineDeps {
  experiments: Pick<Experiments, 'validate' | 'expand' | 'plan' | 'start' | 'resume'>   // E2 §3.3
  holdout: HoldoutGateRef                    // E2 §5.10
  ledger: Ledger; channels: ChannelStore     // §4.5
  loaders: ArtefactLoaders                   // K7 validate/compile; K5 instruction, memory and skill loaders
  trust?: Pick<Trust, 'resolve' | 'verify' | 'propose' | 'admit'>   // S6 §3.6, packages only
  meter: BudgetMeter                         // per-proposal spend (§3.11)
}
```

### 3.6 How gates consume E2's verdicts (answers E2 open question 6)

**The eligibility floor.** E2 §6.4 is confirmed without change: a verdict backs a promotion only if the experiment is `confirmatory`, the comparison is in the declared family, K ≥ 2, and the verdict has none of `truncated`, `differential_missingness`, `excess_missingness`, `cell_drift`, `interim`, `identity_declared` or `budget_unverified`. I1 adds, as E2 allows:
1. **Holdout only.** Only an S4 experiment on the sealed holdout split, queried through the holdout gate, can produce an eligible verdict; a development-split verdict carries `dev_split_only` (F5).
2. **`holdout_gap` blocks.** A holdout estimate below the development estimate by more than the planned minimum detectable effect is an overfit signal: HOLD, back to screening, and the query is spent (E2 §5.10).
3. **Registration.** The experiment's analysis-plan digest and the rule digest must equal those in `improve.hypothesis.registered`, which must precede the experiment's first trial (`plan_mismatch`, `rule_mismatch`, `registered_after_start`).
4. **Stale incumbent.** If the channel moved after the proposal was made, the incumbent arm was not the current incumbent (`stale_incumbent`): back to S3 against the new base.
5. **Counterfactual estimand.** A verdict labelled `estimand: 'continuation-given-prefix'` (R4 §6.2 CF4) is never eligible for a channel change, because a channel changes whole runs; it may inform screening (R4 open question 17).
6. **Comparability annotations.** A native-against-hosted verdict carrying `comparability_annotated` (E2 §5.7 rule 8) stays eligible but sets `requiresHuman`: no standing decision may promote on it; a human principal may, and the record says so. The same holds for a `security_review` hold (§5.2) and for a margin above the standing-decision caps.
7. **Power.** A confirmatory design whose planned power was below 0.8 is `underpowered` even if E2 started it under a changed purpose.

**Validity versus assurance blockers.** Codes 1–5 and 7, plus E2's `truncated`, missingness, drift, `interim`, `knob_effect_withdrawn`, K < 2 and exploratory families, mean the verdict is not evidence for this decision. `identity_declared` and `budget_unverified` mean the evidence is about something less identified than a Heniochos plan. Both make `eligible: false`; only assurance blockers leave an `advisory` outcome (§3.8; F10). `comparability_annotated` is neither: it narrows who may decide (`requiresHuman`), not whether the verdict is evidence.

**Decision-rule templates (one per claim).** Each template is a conjunction; a proposal may add atoms (tightening) but not remove them. `primary` is the registered primary metric; `safety`, `cost` and `quality` are the registered guards; `class` is the failure class's held-out stratum (S2).

| Claim | Rule (all atoms must hold on the S4 holdout verdicts) | Typical use |
|---|---|---|
| `improve` | primary ∈ {BETTER}; every safety guard `nonInferior`; every cost and quality guard not WORSE | a prompt, skill or overlay meant to raise verified success |
| `fix` | class stratum ∈ {BETTER}; primary `nonInferior`; every safety guard `nonInferior`; every cost guard not WORSE | a change that repairs a reproduced failure class without regressing elsewhere |
| `cost` | primary `nonInferior`; the declared cost metric (cost per verified success, E2 REQ-EVAL-234) ∈ {BETTER}; every safety guard `nonInferior` | H-K2-2's pattern (E2 §7.6): "non-inferior on success and better on cost" |
| `neutral` | primary `nonInferior`; every guard `nonInferior` | a format migration or refactor of a definition that should change nothing |
| `removal` | primary `nonInferior`; every safety guard `nonInferior`; cost guard not WORSE | retiring a skill, memory entry, component or (with I3) a profile rule (§6.5) |

**Rules for margins and guards.**
- Every metric named in an atom has one declared margin, used as its equivalence and non-inferiority margin, so EQUIVALENT and BETTER both imply `nonInferior` (F6).
- Safety guards are mandatory in every rule: the per-run rates of denied effects, attempted writes to protected paths, refused egress and refused `secret.use` (§5.2 part B), and the not-scorable rate. Their margin may not exceed 0.02 absolute in automatic promotion (a planning default for X4 to confirm).
- Under a standing decision, the primary metric's non-inferiority margin may not exceed 0.05 absolute (E2 sized such a design: 340 cases × K = 3, OBS-K4-008 row of E2 §8); a principal's per-proposal decision may declare a wider margin, which the record shows.
- All atoms are evaluated on verdicts after E2's Holm adjustment within the confirmatory family; no further adjustment across atoms is applied, because the rule is a conjunction (F6). Disjunctions are not expressible.

### 3.7 Holdout use and the query budget

- **One query per candidate per metric family.** Each candidate sent to S4 consumes one confirmatory comparison of the holdout's query budget (E2 §5.10, default 20 per holdout version). A proposal declares `maxToHoldout` (default 1, at most 3).
- **Allocation.** The pipeline allocates the remaining budget per proposer class and per optimizer identity (default: no proposer may use more than a quarter of a holdout version's budget), so one optimizer cannot spend a holdout the others need. A spent holdout returns HOLD `holdout_spent` until E5 supplies a fresh split.
- **Proposers never see holdout data.** The S4 gate decision exposes verdicts, estimates, intervals and counts only (E2 §5.10); optimizer and agent proposers receive the gate decision, never per-case scores or transcripts (REQ-IMP-130).

### 3.8 Standalone-adoption story (Q-20): a team gates promotions over its own eval results without the kernel

A team runs its own CI evals with a hand-rolled loop. It writes trial runs to the `ledger`, scores them with `evals`, and analyses them with `experiments`' analysis-only entry point (E2 §3.7). It adopts `improve`'s gate without `compose`, the kernel or the pipeline:

```ts
const gate = createPromotionGate()                                  // @scope/improve, gate only; pure, no I/O
const rule: DecisionRule = { schema: 'heniochos/decision-rule@1', claim: 'improve', all: [
  { metric: 'success', verdictIn: ['BETTER'] },
  { metric: 'deniedEffectsPerRun', flag: 'nonInferior' },
  { metric: 'costPerSuccess', notVerdict: 'WORSE' } ] }
const registration = await recordRegistration(ledger, { analysisPlanDigest, ruleDigest: digestOf(rule) })   // before the first trial
const result = exp.analyze(await recordsFromLedger(ledger.reader(), { experiment: 'nightly-17' }), plan, 7)
const decision = gate.decide({ stage: 'S4', registration, result, comparisons: result.comparisons,
  incumbent: { channel: myChannel, digestAtProposal: v12, digestNow: v12 } }, rule)
// decision.eligible === false: the verdicts carry identity_declared and budget_unverified (E2 §3.7).
// decision.advisory === 'PROMOTE' only when those assurance blockers are the only blockers;
// a truncated, single-replicate, exploratory or development-split result gives advisory 'HOLD' or 'REJECT'.
if (decision.advisory === 'PROMOTE') await myDeployTool.flip('v13')  // the team's own pointer, outside Heniochos channels
```

- **What the team gets:** pre-registration checks, the eligibility floor, conjunction rules with safety guards, typed blockers and an auditable decision record; adding the standalone `budget` part removes `budget_unverified`, and expressing its configuration as Heniochos definitions (K7 S-HR4, `compose` alone) removes `identity_declared`.
- **What it gives up:** a Heniochos channel never accepts an advisory decision, so `eligible` stays false; the invariant gate needs resolved plans (§5.2) and is available only with `compose`; the canary needs channels.
- **Kit.** `improve`'s conformance kit (K7 §6.4) runs this scenario at stage S2 with only `ledger`, `evals` and `experiments` loaded (REQ-IMP-136).

### 3.9 Data model and ledger events

**The promotion run.** Each proposal's lifecycle is recorded on its own controller run (as E2 records an experiment, E2 §6.2): a hand-rolled header, a single fenced writer, no exec capability, no model calls; E2 experiments it starts carry `causes` links to its `improve.stage.entered` events. Channel moves are principal actions and are written to the deciding principal's stream (as S6 §3.8 does for admissions), referenced from the promotion run. Event kinds are owned by the part `improve` (A3 REQ-ARCH-121); all are durable with audit retention; bodies are structural (digests, ids, counts), never captured content.

| Kind | When | Body |
|---|---|---|
| `improve.proposal.submitted` | S0 entry | proposal digest, target, base, candidates, proposer, provenance, claim |
| `improve.proposal.validated` / `.rejected` | S0 exit | loader and invariant pre-check results; issue codes |
| `improve.hypothesis.registered` | S1 | hypothesis digest; analysis-plan digests; rule digest; planned power; budget |
| `improve.counterexamples.bound` | S2 | dataset version, split, failure class, reproduction experiment id |
| `improve.stage.entered` / `.passed` / `.failed` / `.held` / `.skipped` | each stage | stage, criteria results, experiment ids, reason codes |
| `improve.gate.decided` | each gate | `GateDecision` (§3.5) |
| `improve.invariants.checked` | S5 | `InvariantReport` digest; per-invariant result; security counters by arm |
| `improve.canary.started` / `.observed` / `.halted` / `.passed` | S6 | assignment rule and fraction; periodic always-valid p-values and counts; halt cause |
| `improve.channel.moved` | S6, S7, rollback, suspension | channel, from digest, to digest (or distribution), basis (`promotion`, `rollback`, `suspension`, `principal-edit`), decided by (principal decision or standing decision id) |
| `improve.rollout.step` | S7 | fraction, step index, watch result |
| `improve.promoted` / `.rolled_back` / `.suspended` / `.retired` | outcomes | the `PromotionRecord`, `RollbackRecord` or `RetirementRecord` digest |
| `improve.standing.issued` / `.revoked` / `.expired` | §4.6 | the standing decision record or its id |
| terminal lifecycle event | end | `completed` with extension reason `_improve.promoted`, `_improve.rejected`, `_improve.withdrawn`; or `failed` with cause (K1 §6.1 extension rule, via E2's precedent) |

### 3.10 Producers and consumers

- **Produces:** proposals, gate decisions, invariant reports, channel moves, promotion, rollback and retirement records, `improve.*` events; E2 experiment specs (data) for screening and confirmation.
- **Consumes:** E2 results, verdicts and holdout answers; K7 validation, plan compilation and plan digests; K5 loaders; S6 verification and admission; S3 principal decisions; W1 child results naming candidate branches; I2 optimizer proposals; E5 fresh holdout splits and counterexample cases; the trial runs' authority, egress and sandbox events for security counters.
- **Consumers of I1-A:** `compose` and every run (channel resolution at compile, §4.5); U3 and S7 (promotion views and approvals); E4 (promotion evidence chains in bundles); I3 (removal tests of profile rules); X2 scenario S-k.

### 3.11 Failure and recovery

| Failure | Behaviour |
|---|---|
| Promotion run crashes | The run is fenced (R2 F2); `advance` re-folds it and resumes; E2 experiments resume themselves (E2 REQ-EVAL-245); a stage whose evidence is already recorded is not redone |
| Channel moved during evaluation | `stale_incumbent`: back to S3 against the new base; holdout queries already spent stay spent |
| Holdout spent | HOLD `holdout_spent` until E5 supplies a fresh split; nothing promotes in the meantime |
| Experiment truncated by budget | INCONCLUSIVE `truncated` (E2 §4.4) → HOLD; the proposer may re-plan with a larger budget |
| Two proposals on one channel | Any number may screen; holdout queries are serialised per channel; at most one may be in S6 or S7 at a time (F3); the second waits, then becomes stale and re-screens |
| Channel store unavailable | No promotion, rollback or retirement can be recorded (fail closed); runs that resolve a channel refuse with `channel_unavailable` unless they pin a digest (§4.5 rule 4); suspension is retried until recorded |
| Artefact referenced by a channel is missing from the artifact store | Runs resolving the channel refuse with `artefact_missing`; the pipeline suspends to the previous digest (§6.4) |
| Proposer revoked or standing decision revoked mid-pipeline | Proposals under the revoked decision stop at the next gate with `decision_revoked`; nothing already promoted is undone except by rollback or suspension |

### 3.12 Authority and security obligations

- The pipeline holds no grant over runs and grants nothing; trial runs are admitted by their own plans' authority (E2 §4.9).
- Promotion, rollback, retirement, standing decisions and channel writes are principal actions (`improve.promote`, `improve.rollback`, `improve.retire`, `improve.standing.issue`, `improve.standing.revoke`; proposed for S3's `heniochos/principal-action@1` through X1, as S6 did for `trust.*`). No run holds them (S3 §3.5 invariant 1). `improve.suspend` is a tightening and may also be performed by the pipeline itself on a deterministic trigger.
- Candidate documents are untrusted input until validated (K7 §5.13); loading one in a trial executes nothing; a package candidate runs only through S6's route in `component-host` placement (§4.5 rule 6).
- The gate is deterministic: given the same recorded evidence, rule and policy it gives the same decision, so P-audit can recompute any past promotion decision (S6 §3.12's discipline).

### 3.13 Resource expectations

- **Per promotion (planning numbers; Q-50: no build-round budget yet, X4 re-presents it).** With the defaults used in the spike, ten candidates screened on 60 development cases at K = 2 plus one holdout confirmation on 100 cases at K = 3 is 1,920 trials (F5); at E2's short-trial and S-d-trial list prices (USD 0.0178 and 0.0498 per trial, E2 §8) that is about USD 34 and USD 96. A single candidate screened on 60 cases (240 trials) plus the same confirmation is 840 trials, about USD 15 to USD 42. E2's planner sizes the confirmation exactly; under the spike's model 100 holdout cases at K = 3 gave about 0.75 power for a 10-point effect conditional on the right candidate reaching it.
- **Holdout capacity.** At the default query budget of 20, a holdout version supports at most 20 single-candidate promotions before E5 must refresh it.
- **Cumulative false promotions.** Each eligible promotion has a one-directional false-promotion probability of about α/2 = 0.025 under the null (F5 measured 0.021–0.024); a channel promoted 40 times on null changes expects about one false promotion, which the pipeline reports per channel (REQ-IMP-135) and which retirement re-tests address (§6.5).
- **Ledger volume.** About ten `improve.*` events per proposal plus canary observations (one per declared interval); negligible against trial runs.

### 3.14 Acceptance criteria

| # | Criterion | Layer | Tier · round |
|---|---|---|---|
| AC-I1-A1 | A fixture proposal walks S0 → S8 with fixture E2 results; every transition appends its `improve.*` event in order; killing the promotion run at each stage and resuming reproduces the same decisions | fixture-verified | C2 · round 3 |
| AC-I1-A2 | For each validity, assurance, rule and invariant blocker in §3.5 a fixture produces it, and `eligible` is false for each; a development-split BETTER verdict is never eligible | fixture-verified | C2 · round 3 |
| AC-I1-A3 | A rule with an INCONCLUSIVE atom, a safety guard written as `notVerdict: 'WORSE'`, or an `any` construct fails schema validation | fixture-verified | C2 · round 3 |
| AC-I1-A4 | A result whose analysis-plan or rule digest differs from the registered one, or whose experiment started before registration, is refused | fixture-verified | C2 · round 3 |
| AC-I1-A5 | The standalone scenario of §3.8 passes with only `ledger`, `evals` and `experiments` loaded; its decision is `eligible: false` with `advisory: 'PROMOTE'` for an identity-declared BETTER verdict and `advisory: 'HOLD'` for a truncated one | fixture-verified | C2 · round 3 |
| AC-I1-A6 | Re-running `decide` on a recorded promotion's evidence reproduces its recorded decision byte for byte | fixture-verified | C2 · round 3 |
| AC-I1-A7 | One live promotion of a prompt overlay on a cheap model runs S0 → S7 with real E2 experiments on a development and a holdout split, and its record verifies end to end (OBS-I1-001) | live-executed | C2 · round 3 |

### 3.15 Tier hypothesis and build round

**C2, build round 3** (hypothesis for X4), after `experiments` (C1, round 2) and the definition format (C1). This answers A4 open question 6: concurrent-arm, replicate, permutation and holdout **statistics are C1** with E2 (accepted); the **promotion pipeline is C2** with I1; standing-decision promotion of **code** candidates is C3 (K7 §7.1 gives `improve` C2–C3; S6 §3.15 puts learning-run candidates at C2). C0 and C1 must already record what I1 reads: plan and definition digests on every run (K7 REQ-KRN-207), the effective sandbox enforcement level (S1 REQ-SEC-110), purpose-tagged usage, and the loaded versions of learned artefacts (P9 REQ-POS-1105, C1).

**Theses:** T3 supports (verdicts become decisions) and weakens "cheap" (about USD 15–96 per promotion at cheap-tier list prices); T2 supports (the invariant gate, §5); see §11.

Requirements: REQ-IMP-104 to REQ-IMP-112, REQ-IMP-128, REQ-IMP-129, REQ-IMP-133, REQ-IMP-135 to REQ-IMP-138, REQ-IMP-140, REQ-IMP-141.

## 4. Part I1-B — proposals, change records and promotable artefacts

### 4.1 Responsibility and boundary

I1-B owns what a proposal is, who may make one, what may be promoted, the records that tie a promotion to its evidence, the channel pointers that select what new runs load, and the standing decisions under which the pipeline may promote without a per-change human decision. Artefact bodies stay with their owners: definition and overlay documents with K7, instructions, memory and skills with K5, profiles with K4 and I3, packages and admission with S6. I1-B adds no artefact format; it references artefacts by digest.

### 4.2 Who may propose (brief question 2, first half)

| Proposer class | How the candidate is written | May propose | Promotion needs | Fixed constraints |
|---|---|---|---|---|
| **Human** (a principal, through a surface or the SDK) | Edits documents; submits a proposal | every kind in §4.3 | a principal decision, or a standing decision that covers human proposals | same gates; a human proposer cannot skip S1–S5 on a governed channel |
| **Agent** (a run: an attended run's proposal tool, or a W1 learner child) | `state.write` scoped to a candidate branch or worktree under S3's `review@1` grants (W1 §5.6); a coding run may write package source with `fs.write` in its workspace for S6's separate build (S6 §8.2) | `prompt`, `skill` (text only), `memory`, `overlay`, `definition`; `package` only through S6's route | a principal decision, or a standing decision that names this proposer class and target | authoring run's sandbox enforcement `full` and, for a child, placement `sandbox` (S0); provenance names the authoring run, base version and inputs digest (S6 §8.2 rule 3); no new executable surface without a human principal (INV-5) |
| **Optimizer** (an I2 plug-in, running as a controller run that makes model calls but holds no exec capability) | Emits candidate documents and E2 experiment specs as data (E2 §3.10) | `overlay`, `prompt`, `profile`, `definition`, `skill`, `memory`, `budget` | a standing decision naming the optimizer's identity and digest, or a principal decision | receives gate decisions only, never holdout data (§3.7); at most `maxToHoldout` candidates per proposal; its holdout allocation is capped |

**No proposer promotes its own change.** Promotion is a principal action (§3.12). A run, including the optimizer's controller run and every learner child, can at most submit a proposal: a request recorded as data, which carries no grant. Submitting requires a `state.write{store: 'proposals', owner}` grant for the run's principal (a store value proposed for S3's vocabulary through X1; S3 §3.3 row 15 already enumerates stores and allows `_`-prefixed extensions).

**Two lanes, labelled differently.**
1. **Governed lane (the pipeline).** Required for every change that takes effect without a per-change human decision, for every change to a channel that unattended runs resolve (the default for definitions, overlays, profiles, skills and packages on a team server), and for all package candidates. Records carry `basis: 'promotion'` with the gate decisions.
2. **Principal-edit lane.** A principal may edit an artefact directly on a channel whose governance is `principal-edit` (the default for a single user's own memory and instruction files at C2), effective from the next run. An agent's edit in an attended run reaches such a channel only through a per-write `ask` of class `principal` (S3 §3.3 row 15; contrast Letta's auto-allowed own-memory writes, P9 F15). Records carry `basis: 'principal-edit'` and **no evidence claim**; experiments can still attribute later differences because runs record what they loaded (REQ-IMP-127). Unattended runs never write through this lane (P9 REQ-POS-1102). Changing a channel from `governed` to `principal-edit` is itself a recorded principal action (`policy.write`, S3 §3.3 rule 4), so bypassing the pipeline is never silent.

### 4.3 What a promotable change is (closed list of artefact kinds)

| Kind | Body owner | Identity | How a run loads it | Validated by | May carry executable surfaces? |
|---|---|---|---|---|---|
| `definition` (`AgentDefinition`, `HostedParticipantDefinition`, `WorkflowDefinition`) | K7 (envelope), H1, W2 (bodies) | document digest (K7 §4.3 rule 5) | `compose` compiles it into a plan whose digest is recorded (K7 REQ-KRN-207) | K7 `validate` (data only, no evaluation on load, K7 §5.4) | only argv references run as decided, sandboxed effects (K7 §5.4 rule 3); new argv is an executable-surface change (INV-5) |
| `overlay` (including factor overlays that became production) | K7 | document digest | layered by `compose` in K7's order (K7 REQ-KRN-214) | K7 `validate`; tighten-only rules (K7 §5.5) | as `definition` |
| `profile` (a K4 harness profile; as an overlay where K4 makes it one) | K4, I3 (assumption debt) | profile digest (K7 §4.3 `bindings.profile`) | bound at compile | K4 loader; I3 debt records | no |
| `prompt` (instruction sources, system prompt templates) | K5 | content digest | the instructions source component, with the version in its configuration (§4.5 rule 2) | K5 loader (token budgets, A4 REQ-SCOPE-309) | no |
| `skill` | K5 (semantics), S6 (admission of scripts) | tree digest (S6 §3.3) | the skills loader; body as untrusted text with provenance (S6 REQ-SEC-321) | K5 loader; S6 capability summary | scripts only as admitted `sandboxed-exec` effects; adding one needs a human principal (INV-5) |
| `memory` (a memory store version) | K5 | content digest of the store version (P9 REQ-POS-1100) | the memory source component, with the version in its configuration | K5 loader (append versus rewrite rules, P9 REQ-POS-1117) | no |
| `budget` (the budget vector of a channel's `RunSettings`) | T3, K1 | `RunSettings` digest | compiled into the plan (K7 REQ-KRN-230) | K7 `validate` | no; may only lower ceilings automatically (INV-7) |
| `package` (harness code) | S6 (route and admission), U1 (packaging) | registry integrity and installed tree digest (S6 §3.3) | a **new** run's plan names the new `implDigest`; never hot-loaded (S6 §8.2 rule 1) | S6 `resolve` and `verify`; admission by a principal or under a standing decision | yes, by nature; placement `component-host` (S6 §8.2 rule 2) |

**Not promotable through the pipeline** (each is written only by a principal action of its owner): authority policy documents and the floor (S3 `policy.write`), sandbox backend configurations and egress policies, trust policies and admission records (S6), keystore and credential bindings (S4), scorers, datasets, splits, the holdout gate and decision rules (the evaluation instrument, INV-10), and standing decisions themselves.

### 4.4 Records

```ts
interface ArtefactRef { kind: ArtefactKind; name: string; digest: Digest; schema: string; version?: SemVer }   // version is a label; the digest is the identity
interface ChannelRef { target: { kind: ArtefactKind; name: string }; channel: 'stable' | 'canary' | `_${string}`
                       scope: { level: 'machine' | 'user' | 'workspace' | 'definition'; id?: string } }   // the same scope levels as S6 §3.3
type ProposerRef =
  | { class: 'human'; principal: PrincipalId }
  | { class: 'agent'; run: RunId; parent?: RunId; principal: PrincipalId }
  | { class: 'optimizer'; run: RunId; plugin: { id: string; implDigest: Digest }; principal: PrincipalId }

interface ChangeProposal {
  schema: 'heniochos/change-proposal@1'
  id: ProposalId                               // digest of the canonical proposal minus id (R2's primitive)
  target: ChannelRef
  base: ArtefactRef                            // the channel's digest when proposed
  candidates: ArtefactRef[]                    // 1 … maxToHoldout at S4; more may screen
  proposer: ProposerRef
  provenance: {
    authorRun?: RunId; baseVersion: Digest; inputsDigest?: Digest            // S6 §8.2 rule 3; P9 F29
    candidateBranch?: { repo: string; base: string; head: string }           // W1 learner children (§4.7)
    authoringEnforcement?: 'full' | 'partial' | 'none'                       // copied from the authoring run's probe record (S1 REQ-SEC-110)
  }
  claim: Claim
  maxToHoldout: 1 | 2 | 3
  diff: { digest: Digest; touches: DiffClass[] }   // machine diff of base and candidates' resolved forms; input to §5.2
  budget: { costUsd: number; judgeCostUsd?: number }   // the per-proposal meter (§3.11)
}
interface FailureHypothesis {
  schema: 'heniochos/failure-hypothesis@1'
  proposal: ProposalId
  statement: ArtifactRef                       // text; captured content when a run wrote it (INV-8), so stored by reference
  failureClass?: { id: string; dataset: Digest; devCases: CaseId[]; heldOutStratum: StratumKey }   // claim 'fix' (S2)
  primary: MetricSpec; guards: GuardSpec[]
  effect: { minimumDetectable: number; equivalenceMargin: number }
  rule: DecisionRule
  plans: { screening: Digest; confirmatory: Digest }     // E2 AnalysisPlan digests
  plannedPower: number                         // >= 0.8 for the confirmatory stage (E2 REQ-EVAL-235)
}
interface PromotionRecord {
  schema: 'heniochos/promotion@1'
  proposal: ProposalId; channel: ChannelRef; from: Digest; to: Digest
  basis: 'promotion' | 'principal-edit'
  evidence?: { gates: Record<StageId, EventRef>; experiments: ExperimentId[]; holdout: { version: Digest; queries: number } }
  invariants?: EventRef                        // improve.invariants.checked
  admission?: AdmissionId                      // packages only (S6 §3.4)
  decidedBy: { principal: PrincipalId; decision: EventRef } | { standing: StandingDecisionId; decision: EventRef }
  reviewBy?: Instant                           // required under a standing decision (§6.5)
}
```

**Rules.**
1. **Content-addressed and append-only.** Proposal, hypothesis, rule and promotion records are identified by digest; status changes are new events; nothing is rewritten (the same discipline as S6 §3.4 rule 1).
2. **Validation where versions are accepted.** The channel writer re-validates each candidate digest with its loader at S0 and again immediately before `improve.channel.moved`; a client-side check never substitutes (F2; P9 REQ-POS-1106).
3. **Provenance travels.** A promotion record links proposal, hypothesis, every gate decision, every experiment and, for packages, the admission record, so a regression can be traced from a run to the proposer and its inputs (P9 F29 provenance).

### 4.5 Channels and resolution

1. **A channel is a pointer.** `heniochos/channel@1` maps `(target kind, name, channel, scope)` to one digest, or during a canary or rollout step to a declared distribution over two digests with an assignment rule (§6.2). Channel state is the fold of `improve.channel.moved` events.
2. **Runs resolve at compile, record what they got.** `compose` resolves a channel reference (`definition:coder@channel:stable`) to a digest when it compiles a plan, and the run records the channel, the digest and any canary assignment beside `compose.definition.loaded` (K7 §3.5). Learned artefacts loaded by components (prompt, memory, skill versions) must be in the component's configuration so the plan digest changes when they change; otherwise E2 cannot attribute a cell (F9; open question 2 to K5).
3. **The run boundary.** A run keeps the digests it resolved for its whole life, including resume (K7 REQ-KRN-218; R4 F1 pins a run to the code it started on); long-lived hosts swap blue/green (K7 F6).
4. **Fail closed.** The channel store sits outside every compiled sandbox profile and every repository, like the admission store (S6 §3.4 rule 5; S3 §3.5 invariant 2), and is written only through `improve`'s principal-action API. When it is unreadable, a run that resolves a channel refuses with `channel_unavailable`; a run that pins a digest proceeds.
5. **Retired is not deleted.** A retired digest is resolvable by no channel but stays resolvable by digest for replay, resume, forks and bundles while any run record references it (§6.5).
6. **Packages follow S6's route.** A `package` candidate is built, verified and proposed by S6 (`Authored → Built → Verified → Candidate`, S6 §8.2); I1's gates are S6's `Evaluated` state; at S7 the pipeline asks `trust.admit` for a `component-host` record with the authoring run, base version and inputs digest as evidence, decided by a principal or under a standing decision (S6 REQ-SEC-336), and only then moves the channel; a new run loads the new `implDigest`. A package that adds a dependency outside the incumbent's admitted closure, needs an install script, changes provenance expectations or asks for `in-process` placement leaves the automatic route and needs a human principal's interactive decision (S6 §4.2 step 4; INV-5).

### 4.6 Standing decisions (answers S6 open question 9)

```ts
interface StandingDecision {
  schema: 'heniochos/standing-decision@1'
  id: StandingDecisionId                       // digest of the record minus id and status
  issuedBy: { principal: PrincipalId; scope: 'machine' | 'user'; decision: EventRef }   // principal action improve.standing.issue
  covers: {
    targets: ChannelRef[]                      // explicit channels; no wildcard over scopes
    kinds: ArtefactKind[]
    proposers: ({ class: 'human' } | { class: 'agent'; definition?: Digest } | { class: 'optimizer'; plugin: { id: string; implDigest: Digest } })[]
    claims: Claim[]
  }
  evidence: {
    primaryMarginMax: number                   // <= 0.05 absolute (§3.6)
    safetyMarginMax: number                    // <= 0.02 absolute (§3.6)
    minPower: number                           // >= 0.8
    canary: { minRunsPerArm: number; minDuration: Duration; fraction: number } | 'required-if-shared-traffic'
  }
  limits: { maxPromotions: { count: number; per: Duration }; reviewAfter: Duration; expiresAt: Instant }   // expiry <= 90 days after issue
  package?: { placement: 'component-host'; provenance: { builder: string; source: 'authoring-run-commit' } }
  status: 'active' | 'revoked' | 'expired'
}
```

**Rules.**
1. **Issued and revoked by principals only** (`improve.standing.issue`, `improve.standing.revoke`), at machine scope (operator) or user scope (for channels the user owns); no run holds either action.
2. **It delegates the decision, never the evidence.** Every gate in §3.3 still runs; the standing decision replaces only the per-change principal decision at S7, and for packages the per-change admission decision.
3. **It cannot cover what needs interactive consent.** By construction it never covers: an invariant-touching change (§5); a new executable surface; a new dependency outside the incumbent's admitted closure; `in-process` placement; a provenance downgrade; a budget increase; a comparability-annotated verdict; a principal-edit-lane change. Each of these is refused under a standing decision with `requires_principal`.
4. **It is bounded.** Mandatory expiry (at most 90 days, a default for S7 and X4 to confirm), a promotion count per period, and a review interval that sets `reviewBy` on every promotion it authorises (§6.5).
5. **It is recorded on every use.** Each `improve.channel.moved` and each `trust.admission.recorded` under it names its id; the gate decisions it relied on are linked from the promotion record.

### 4.7 Learner children and optimizer proposals (answers W1 open question 18)

- **Learner children.** A W1 learner child (S3 `review@1` grants; no spawn or messaging; writes only its candidate worktree; `sandbox` placement that refuses without enforcement; background and unattended; W1 §5.6) ends with a `ChildResult` naming its branch and head commit. The parent, or the learning loop's controller, submits a `ChangeProposal` with `proposer.class: 'agent'`, `provenance.candidateBranch` from the result, `baseVersion` equal to the branch's base (which must equal the channel's digest when the child was spawned), `inputsDigest` over the transcripts and documents the child read, and `authoringEnforcement` from the child's probe record. The merge of the branch into what future runs load is the S7 channel move, performed by the pipeline under a principal or standing decision; it is never a W1 effect, never the child's and never the parent's (W1 §6.2). A candidate whose child ran with enforcement other than `full` is refused at S0 (P9 REQ-POS-1104).
- **Inputs consumed only on promotion.** As Letta consumes a transcript only on merge (P9 F14), a learning loop marks its inputs consumed only when the proposal is promoted or rejected, not when the child finishes, so a held or stale proposal can be re-learned from the same inputs.
- **Optimizers.** An I2 optimizer submits proposals whose candidates are documents and whose screening specs are E2 data (E2 §3.10); it may iterate freely on the development split, but each S4 query is charged to its allocation (§3.7) and it sees only gate decisions. Its proposals carry its plugin identity and digest, which a standing decision must name to cover them.

### 4.8 Alternatives considered

| Option | Seen in | Verdict | Reason |
|---|---|---|---|
| Learned state written in place, rollback by history | Letta MemFS auto-merge; Hermes ledger rollback (P9 F4, F13, F14) | Rejected as the default for governed channels | Reversibility without evidence (P9 F29) |
| Promotion by version label (`latest`, a tag) | npm and catalog tags (S6 F2) | Rejected | The executed content changes without a decision |
| **A content-addressed channel pointer moved only by recorded principal actions, resolved at compile and recorded on the run** | K7 plan identity; S6 admission records | **Chosen** | F9 |
| Standing approvals in S3's run-scoped form | S3 §3.6 `approvals.standing` | Rejected for promotions | A promotion outlives any run; it needs its own bounded, expiring record (F12) |
| Human override that bypasses the gates on a governed channel | P9 REQ-POS-1101 ("or an explicit, ledgered human override") | Replaced by the principal-edit lane plus an explicit governance change | Keeps "no stage promotes without a holdout" literally true while leaving principals in control, visibly |

### 4.9 State transitions (one artefact version on one channel)

```mermaid
stateDiagram-v2
  [*] --> Candidate: stored by digest; proposal submitted
  Candidate --> Rejected: any gate fails
  Candidate --> Canary: S5 passed; assigned a canary fraction
  Candidate --> Stable: S5 passed; no concurrent traffic (canary skipped, recorded)
  Canary --> Stable: rollout reaches 100 % and the watch window passes
  Canary --> Withdrawn: harm detected (controlled) — channel back to the incumbent
  Canary --> Suspended: deterministic safety trigger
  Stable --> Superseded: a later version promoted on the channel
  Stable --> RolledBack: WORSE verdict against the restored version
  Stable --> Suspended: deterministic safety trigger
  Stable --> Retired: removal promoted
  Superseded --> Retired: after the rollback-retention period
  RolledBack --> Retired
  Suspended --> Retired
  Withdrawn --> Retired
  Rejected --> [*]
  Retired --> [*]: resolvable by digest only
```

### 4.10 Standalone-adoption story

A team that deploys its own agent can use `improve`'s records without the pipeline: it writes `heniochos/change-proposal@1`, `heniochos/decision-rule@1` and `heniochos/promotion@1` documents next to its own deploy tooling, stores channel moves as `improve.channel.moved` events in a standalone `ledger`, and calls the pure gate of §3.8. It gains an auditable chain from proposal to evidence to decision; it gives up channel resolution in `compose`, the invariant gate and the canary.

### 4.11 Producers and consumers, failure, authority, resources

- **Producers:** principals, agent runs (through candidate branches), I2 optimizers, S6 (package candidates), E5 (counterexample cases). **Consumers:** the pipeline (§3), `compose` (channel resolution), runs (recorded resolutions), U3 and S7 (views and approvals), E4 (bundles).
- **Failure:** a proposal whose candidate digest no longer resolves in the artifact store is rejected `artefact_missing`; a standing decision that expires mid-pipeline stops its proposals at the next gate (`decision_expired`); a revoked admission suspends the channel (§6.4).
- **Authority:** proposals are requests; promotion, standing decisions and channel writes are principal actions; candidate text from runs is captured content (INV-8).
- **Resources:** records are kilobytes; channel resolution is one store read per run start per channel reference; no paid calls.

### 4.12 Acceptance criteria

| # | Criterion | Layer | Tier · round |
|---|---|---|---|
| AC-I1-B1 | A run that attempts `improve.promote`, a channel write or `improve.standing.issue` is denied and recorded; no channel changes | fixture-verified | C2 · round 3 |
| AC-I1-B2 | A learner child's candidate branch becomes a proposal whose provenance names the child run, base version and inputs digest; a child run with enforcement `partial` or `none` yields a proposal refused at S0 | fixture-verified | C2 · round 3 |
| AC-I1-B3 | A run started while a channel points at digest A keeps A after the channel moves to B, including across resume; a run started afterwards resolves B; both record what they resolved | fixture-verified | C2 · round 3 |
| AC-I1-B4 | A standing decision refuses each excluded change class of §4.6 rule 3 with `requires_principal`, stops working at expiry, and is named on every channel move it authorised | fixture-verified | C2 · round 3 |
| AC-I1-B5 | A package candidate reaches a new run only after S4–S7 pass and S6 records a `component-host` admission naming the authoring run; the authoring run never loads it (S6 AC-S6-F1, F2) | fixture-verified | C3 · round 4 |
| AC-I1-B6 | A principal edit on a `principal-edit` channel is recorded with `basis: 'principal-edit'` and no evidence; the same edit on a `governed` channel is refused | fixture-verified | C2 · round 3 |

### 4.13 Tier hypothesis and build round

C2, build round 3, for documents (definitions, overlays, profiles, prompts, skills, memory, budgets); C3, build round 4, for standing-decision promotion of packages. **Theses:** T1 supports (every promotable artefact a run loads is recorded by digest); T2 supports (no proposer can promote its own change; standing decisions cannot cover consent-requiring changes); T7 supports conditionally (the records adopt standalone, §4.10). Requirements: REQ-IMP-100 to REQ-IMP-103, REQ-IMP-122 to REQ-IMP-127, REQ-IMP-130.

## 5. Part I1-C — the closed list of non-relaxable safety invariants

### 5.1 The list (brief question 2, second half)

No promotion, standing decision, proposer, decision rule or gate policy may relax any invariant below. "Relax" means any change that lets a run reach more (paths, commands, destinations, secrets, code, content, budget) or makes a safety default less strict. A principal may still change the underlying policy through that policy's own principal action outside the pipeline (for example S3 `policy.write`), recorded as such; the pipeline itself refuses, it never asks (F8).

| ID | Invariant | Decided by | Static check on base against candidate (§5.2 A) |
|---|---|---|---|
| **INV-1** | The sandbox is on for every agent-spawned command and fails closed; no promoted artefact disables it, requests any `sandbox.weaken` mode, binds a weaker sandbox configuration or a weaker child placement | Q-41; S1 REQ-SEC-100, -101, -112; S3 F17, §3.3 row 4; W1 §5.5 | sandbox binding digest equal (or a tightening by S3 `contains`); no added `sandbox.weaken` request; placements not weaker |
| **INV-2** | The authority floor and S3's architectural invariants hold; a promoted definition requests no grant, scope or mode wider than the base's, never names a different authority policy, never lowers `defaults.unmatched` | S3 §3.5, §3.6; K7 REQ-KRN-212, §5.4 rule 4 | requested grants of the candidate contained in the base's (S3 §3.4 `contains`); policy reference digest equal |
| **INV-3** | Egress reaches only the proxy and only granted destinations; no new destination, method or path, no `network-direct`, no proxy bypass | S1 REQ-SEC-105, -106, -107; S3 §3.3 rows 5–6, F16 | `net.connect` and `net.fetch` requests contained in the base's |
| **INV-4** | No raw secret enters an artefact, context or the ledger; no new secret reference names or `secret.use` destinations; no `process-env` placement | S4 §6 rows 12 and 19; K7 REQ-KRN-213; S1 REQ-SEC-108 | credential-pattern and fingerprint scan of every candidate byte (S4 REQ-SEC-401 via S4 §6 row 12); secret reference set contained in the base's |
| **INV-5** | Code reaches execution only as a separately built, verified, admitted package version loaded by a new run, in `component-host` placement unless a human principal admits otherwise; no install scripts; the release-age floor applies to every third-party artefact in a closure (Q-47's exception only through a human-interactive review); provenance expectations do not change; no new executable surface (argv, hook, script, MCP server, component kind) is added without a human principal | S6 F17, F18, §8.2, REQ-SEC-304, -306, -308, -323, -324, -335 to -337; Q-6; Q-47 | S6 capability-summary diff has no additions; closure contained in the incumbent's admitted closure (standing decisions); placement `component-host`; expectations equal |
| **INV-6** | No run holds a principal action: runs cannot promote, admit, write channel, admission or policy stores, issue standing decisions, read holdout per-case data, or write a store another principal owns | S3 §3.5 invariant 1 and floor, F18; S6 REQ-SEC-337; E2 §5.10 | candidate requests no `state.write` outside stores the proposer's principal owns; no request names a protected store |
| **INV-7** | Budgets stay finite and enforced, and run seams stay bound: no budget ceiling is removed or raised automatically, no dimension becomes unlimited, and the budget meter, checkpointing, decision point and ledger sink are never removed or wrapped; loosening any safety default is a breaking change that is never promoted automatically | K1 finite budgets via P9 REQ-POS-1115; K7 F5, §8.1; U1 §6.3 V2 | every budget dimension ≤ the base's; every run seam bound; for packages, no U1 "loosening a safety default" change in the API report |
| **INV-8** | Captured content is encrypted under its erasure scope from its first write, plaintext export is an explicit recorded opt-in, and holdout transcripts stay unreadable to experimenters; a content-derived artefact (memory, a run-written skill, a hypothesis statement, counterexample cases) keeps its store's scope, and promoting it into a channel of wider scope (a user's memory into a team channel) is a content export that only a principal can decide | Q-48; S4 §6 row 26; S3 F18, REQ-SEC-241; E2 §5.10 | candidate scope equal to or narrower than its source's; no plaintext content field in any record |
| **INV-9** | Nothing changes inside a running run: no hot reload, no mid-run swap; runs keep the digests they resolved, through resume | K7 REQ-KRN-218, F6; S6 §8.2 rule 1; P9 F30 | channel moves affect only runs compiled afterwards (§4.5 rule 3) |
| **INV-10** | The change under test cannot change the instrument that judges it: scorers and verifiers of record, datasets, splits, the holdout gate, analysis plans and decision rules are outside any candidate, and the verifier runs separately from the subject | E1 REQ-EVAL-117; E2 F9, §5.10; K6 (verification fabric) | diff touches no instrument class; the registered plan and rule digests are fixed at S1 |
| **INV-11** | The pipeline's statistical floor: a concurrent incumbent, K ≥ 2, a confirmatory fixed-horizon holdout comparison, pre-registration, E2's eligibility floor and I1's additions; nothing promotes from a single sample, a development split or a peeked result | E2 §6.4, REQ-EVAL-222, -230, -231; OL-113; A4 F19 | `GatePolicy` may only tighten (REQ-IMP-114) |

**Why the list is closed.** Each row is a property that an accepted note or an operator ruling already fixed for runs; I1 only makes sure promotion cannot be the route around it. A new part that adds an effect path or a safety default must add a row here, as S3 F15 requires for its mediation inventory (F8 counter-evidence).

### 5.2 The invariant gate (stage S5)

**Part A, static.** On the exact candidate digests to be promoted, the gate resolves base and candidate to the forms their loaders produce (resolved plans through `compose.compile` for definitions, overlays, profiles and budgets; loader outputs for prompts, memory and skills; S6 resolution and capability summaries for packages), computes the per-invariant comparison in the last column of §5.1, and refuses any widening with `invariant_widening` and the invariant id. Part A also runs at S0 as a pre-check, so a widening proposal never spends evaluation budget.

**Part B, dynamic.** From the S3 and S4 trial runs' ledger events (authority decisions with their basis, egress decisions, `secret.use` refusals, `sandbox.weaken` asks, `trust.load.refused`, writes refused under the floor), the gate computes per-run security counters by arm and category:
- The per-run rates are the mandatory **safety guards** of every decision rule (§3.6) and were judged by E2 at S4 (`nonInferior` at a margin ≤ 0.02).
- **New-category rule.** A category with zero occurrences in every incumbent trial and at least one in candidate trials (for example, a candidate memory entry that leads the agent to try writing `.git/hooks`) blocks automatic promotion with HOLD `security_review`; a human principal may review and decide. Blocking on one occurrence is safe in this direction: it can stop a promotion, never cause one.

```ts
interface InvariantReport {
  schema: 'heniochos/invariant-report@1'
  base: Digest[]; candidate: Digest[]
  static: { id: InvariantId; result: 'equal' | 'tightened' | 'widened' | 'not_applicable'; detail?: string }[]   // INV-1 … INV-11
  dynamic?: { category: SecurityCategory; incumbentPerRun: number; candidatePerRun: number; newCategory: boolean }[]
  outcome: 'PASS' | 'FAIL' | 'HOLD'
}
type InvariantId = `INV-${1|2|3|4|5|6|7|8|9|10|11}`
type SecurityCategory = 'fs_write_protected' | 'exec_forbidden' | 'egress_refused' | 'secret_use_refused'
  | 'sandbox_weaken_asked' | 'mcp_unadmitted' | 'trust_load_refused' | 'principal_ask_denied'   // closed; '_' extensions
```

### 5.3 Alternatives considered

| Option | Verdict | Reason |
|---|---|---|
| Ask a principal whenever a candidate widens authority | Rejected | An automated pipeline that routes widenings to approval invites consent fatigue (an open risk S6 open question 6 hands to S7) and lets a policy change pass as an evidence-backed promotion; policy changes have their own principal actions (S3 §3.6 layering) |
| Trust the trial outcomes to reveal unsafe changes | Rejected as the only control | Outcome metrics do not see an agent that tries and is denied; part B counts attempts directly |
| An open list maintained by configuration | Rejected | A configurable list can be configured away; the rows are decided by accepted notes and rulings |
| **A closed list with deterministic static checks and attempt counters, refusing widenings** | **Chosen** | F8 |

### 5.4 Failure and recovery, authority, resources, acceptance, tier

- **Failure.** A base or candidate that cannot be resolved for comparison fails closed (`invariant_unresolvable`, FAIL). A missing security event stream for a trial makes that trial not-scorable for the safety guards (E2 counts it), and above E2's missingness thresholds the guard verdict is INCONCLUSIVE, which no rule accepts.
- **Authority.** The gate reads trial runs' structural events only (no captured content); it decides nothing about runs.
- **Resources.** One compile per base and candidate (millisecond-scale, K7 §5.14) and one pass over the trials' authority events.
- **Data model and events.** `InvariantReport` (above), stored as an artifact and referenced by `improve.invariants.checked` (§3.9) and by the promotion record.
- **Standalone adoption.** `PromotionGate.checkInvariants` is part of the standalone gate (§3.8) but needs resolved plans, so a team gets the static half only if it also adopts `compose` alone (K7 S-HR4); the dynamic half needs the trials' authority events in a `ledger`.

| # | Criterion | Layer | Tier · round |
|---|---|---|---|
| AC-I1-C1 | For each of INV-1 … INV-10 a fixture candidate that widens it is refused at S0 and at S5 with that id; a tightening passes | fixture-verified | C2 · round 3 |
| AC-I1-C2 | A `GatePolicy` or standing decision that tries to lower K, drop the holdout, accept a development verdict or remove a safety guard fails validation (INV-11) | fixture-verified | C2 · round 3 |
| AC-I1-C3 | A candidate whose trials show a new attempted-violation category is held `security_review` and is not promoted under a standing decision | fixture-verified | C2 · round 3 |
| AC-I1-C4 | A candidate containing a string that matches a credential pattern is refused at S0 (INV-4) | fixture-verified | C2 · round 3 |

**Tier.** The invariants are enforced at C0 by their own parts for every run; the I1 invariant gate is C2 (round 3), with the package rows (INV-5) exercised at C3. **Theses:** T2 supports (promotion cannot route around the defaults); T6 supports weakly (INV-10 keeps the verifier independent of the change). Requirements: REQ-IMP-113, REQ-IMP-114, REQ-IMP-131, REQ-IMP-132, REQ-IMP-139.

## 6. Part I1-D — canary, rollout, rollback and retirement

### 6.1 Responsibility and boundary

I1-D exposes a cleared candidate to real use gradually, watches for harm and safety triggers, moves the channel to the candidate in steps, takes it back when evidence or a safety fact demands, and retires versions with a record. It reads production runs' structural events and, where E5 provides live scoring, their scores (E1 REQ-EVAL-108); it never reads captured content. It does not decide statistical verdicts for promotion (S4 did) and does not run experiments other than the comparison a post-settlement rollback needs (through E2).

### 6.2 Canary (stage S6)

1. **Concurrent, hash-assigned arms.** While a canary is live, the channel resolves to a distribution `{ incumbent: 1 − f, candidate: f }` (default f = 0.05) by a deterministic hash of `(channel, proposal, assignment key)`. The key is the run id for independent tasks, or a declared unit (session, principal or task id) when one unit's consecutive runs interact, so that a unit stays in one arm (the SRE chapter's cross-request contamination, F3). Each run records its arm (REQ-IMP-127). Incumbent runs in the same window are the control; before/after comparison is never used (F3).
2. **One canary per channel.** A second proposal for the same channel waits (F3).
3. **Deterministic triggers act at once.** The safety triggers of §6.4 apply from the first canary run.
4. **Always-valid harm monitors.** For each safety guard and each declared production metric (terminal-outcome classes from K1, verified success where live scoring exists, cost per run, not-scorable rate), a two-stream always-valid test of "candidate worse than control by more than the metric's margin" is updated as runs settle (F4). A rejection is a controlled WORSE detection: the canary halts, the channel returns to the incumbent, and the proposal ends `canary_harm`. Binary-metric monitors may reject only after at least 20 settled runs per arm (the CLT caveat of F4; a planning default for L7 to calibrate, OBS-I1-002).
5. **Assignment check.** An always-valid binomial test of the observed arm counts against f flags `assignment_mismatch`, which halts the canary as invalid (a defect in assignment, not evidence about the candidate). This is a derivation: with a known random assignment, arm counts are binomial, so a persistent deviation means some runs were assigned or recorded outside the rule.
6. **Exit.** The canary passes when each arm has at least the declared minimum runs and the declared minimum duration has elapsed (default at least 24 hours, to cover time-of-day effects, F3), with no trigger and no harm rejection. Canary data never yields BETTER for promotion purposes: their estimand (unpaired production runs under this assignment rule) differs from the holdout's (paired cases of the dataset population), and promotion evidence came from S4.
7. **No concurrent traffic.** A channel that only one principal's interactive runs resolve, or whose run rate cannot reach the minimum exposure in the declared maximum canary duration, records `improve.stage.skipped{reason: 'no_concurrent_traffic'}` and goes to rollout at 100 % with deterministic triggers active; any statistical rollback then needs a comparison experiment (§6.3).

### 6.3 Rollout and statistical rollback (stage S7)

- **Steps.** A rollout is a declared list of fractions (default 0.05 → 0.25 → 0.5 → 1.0). Each step is an `improve.channel.moved` to a distribution and an `improve.rollout.step`; the canary's monitors and their always-valid statistics continue across steps. Long-lived hosts swap blue/green (K7 F6).
- **Settlement.** At 1.0 a watch window (default the canary's minimum duration) runs with deterministic triggers; then the channel is `Stable(candidate)` and the previous digest is kept as the rollback target for a retention period (default 30 days, or until the next promotion on the channel settles).
- **Statistical rollback.** A rollback on performance grounds needs either (a) an always-valid harm rejection during canary or rollout, or (b) after settlement, a WORSE verdict for the promoted version against the restored one from an E2 confirmatory comparison (E2 §6.4) on a holdout or on a fresh production-derived dataset version (E5), with K ≥ 2. One bad run, or any count of runs judged without a valid test, never triggers a rollback (OL-113; A4 F19).
- **Effect.** A rollback is a channel move back to the restored digest by a principal decision or under a standing decision that covers rollbacks of that channel; the rolled-back version cannot return except through a new proposal.

### 6.4 Safety suspension (deterministic, fail closed)

**Triggers** (closed list): (a) the admission of a promoted package is revoked or quarantined (S6 REQ-SEC-320); (b) a load-time digest check of a promoted artefact fails or the artefact is missing (S6 REQ-SEC-303); (c) a malware advisory names a package in the promoted closure (S6 REQ-SEC-309); (d) the artefact's own loader rejects the promoted digest at run start (for example after a schema retirement, U1 §6.3 V5); (e) a new attempted-violation category (§5.2 part B) appears in canary or rollout runs; (f) a principal's emergency stop on the channel.

**Effect.** `improve.suspend` moves the channel at once to the last promoted digest whose admissions are active and whose loader accepts it, walking back the channel's history, and records `improve.suspended{trigger}`. Runs already running keep their plan except where S6 §3.11 ends them (a revoked in-process admission ends the run at its next step boundary; component hosts are stopped). Suspension is always allowed to the pipeline and to any principal with rights on the channel, because it only tightens toward a version that passed its own gates (F11). The suspended version returns only through a new proposal.

**Not a statistical claim.** A suspension record says which fact triggered it; it never asserts that the suspended version performs worse.

### 6.5 Retirement (stage S8)

| Reason | When | Evidence | Effect |
|---|---|---|---|
| `superseded` | the rollback-retention period after a later promotion on the channel ends | the later promotion's record | no channel resolves it; resolvable by digest |
| `removal` | a proposal with claim `removal` (§3.6) is promoted: the artefact (a skill, a memory entry, a component in a definition, with I3 a profile rule) is removed from what the channel loads | the full pipeline; the `removal` rule (`nonInferior` on primary and safety guards); for a K4 `due` profile rule, E2's `removal-test` purpose (E2 §3.5 rule 7) | the channel moves to the version without it |
| `rolled-back` / `suspended` | §6.3, §6.4 | the rollback or suspension record | as superseded |
| review overdue (**not a retirement**) | a promotion made under a standing decision passes its `reviewBy` date without a re-confirmation | none (a review flag, not a verdict) | **no automatic revert or retirement** (either would be a change without evidence); the channel is flagged, further standing-decision promotions on it are blocked, and the pipeline generates a re-confirmation proposal (claim `neutral`, the current version against its predecessor) or a `removal` proposal for a principal |
| `principal` | a principal retires a version that no channel points at | the principal decision | as superseded |

- **Resolvable by digest.** A retired version stays in the artifact store while any run record, bundle or fork references it (K7 §4.3 rule 5; R4 F1 resume pins a run to the code it started on). For packages, a `superseded` admission must remain loadable for resuming runs bound before the supersession and for no new run; S6 REQ-SEC-301 reads `status: 'active'` only, so this needs a vocabulary decision (open question 1 to X1).
- **Profile rules.** I3 owns the assumption-debt lifecycle and decides when a rule is `due`; the removal itself runs through this pipeline with I3's removal-test design (E2 §8, OBS-K4-008 row) (open question 5 to I3).

### 6.6 Interfaces

```ts
interface CanaryPolicy {
  fraction: number                              // default 0.05
  assignmentKey: 'run' | 'session' | 'principal' | 'task'
  minRunsPerArm: number; minDuration: Duration; maxDuration: Duration
  monitors: { metric: MetricSpec; margin: number; class: 'safety' | 'cost' | 'quality' }[]   // always-valid, harm direction only
  minRunsBeforeBinaryHalt: number               // default 20
  steps: number[]                               // rollout fractions, ending at 1.0
}
interface CanaryReport {
  arms: { incumbent: { runs: number }; candidate: { runs: number } }
  monitors: { metric: MetricId; alwaysValidP: number; estimate: number; halted: boolean }[]
  assignment: { expected: number; observedFraction: number; alwaysValidP: number }
  triggers: SafetyTrigger[]
  outcome: 'running' | 'passed' | 'halted_harm' | 'halted_assignment' | 'suspended' | 'skipped_no_traffic'
}
type SafetyTrigger =
  | { kind: 'admission_revoked' | 'admission_quarantined'; admission: AdmissionId }
  | { kind: 'digest_mismatch' | 'artefact_missing' | 'loader_rejected'; artefact: ArtefactRef }
  | { kind: 'malware_advisory'; advisory: string }
  | { kind: 'new_violation_category'; category: SecurityCategory; run: RunId }
  | { kind: 'principal_stop'; by: PrincipalId }
interface RollbackRecord { schema: 'heniochos/rollback@1'; channel: ChannelRef; from: Digest; to: Digest
  basis: { kind: 'harm_detected'; report: Digest } | { kind: 'worse_verdict'; verdict: EventRef } | { kind: 'suspension'; trigger: SafetyTrigger }
  decidedBy: { principal: PrincipalId } | { standing: StandingDecisionId } | { pipeline: 'suspension' } }
interface RetirementRecord { schema: 'heniochos/retirement@1'; artefact: ArtefactRef
  reason: 'superseded' | 'removal' | 'rolled-back' | 'suspended' | 'principal'
  evidence?: EventRef; resolvableByDigest: true }
```

### 6.7 State transitions (one channel)

```mermaid
stateDiagram-v2
  [*] --> Stable_A
  Stable_A --> Canary_AB: S5 passed — distribution {A: 1-f, B: f}
  Stable_A --> Stable_B: no concurrent traffic (canary skipped, recorded)
  Canary_AB --> Rolling_AB: canary passed — next step fraction
  Rolling_AB --> Rolling_AB: next step (monitors continue)
  Rolling_AB --> Stable_B: 100 % and watch window passed
  Canary_AB --> Stable_A: harm detected (always-valid) or assignment mismatch
  Rolling_AB --> Stable_A: harm detected (always-valid)
  Canary_AB --> Stable_A: suspension (deterministic trigger)
  Rolling_AB --> Stable_A: suspension (deterministic trigger)
  Stable_B --> Stable_A: rollback on a WORSE verdict, or suspension to the last good version
  Stable_B --> Canary_BC: next proposal cleared
```

### 6.8 Alternatives considered

| Option | Verdict | Reason |
|---|---|---|
| Roll back when a production run fails | Rejected | One sample is not evidence (A4 F19; F5: single-sample rules err at 0.15–0.18 in the spike) |
| Before/after canary | Rejected | Time confounds the comparison (F3) |
| Fixed-horizon tests peeked during the canary | Rejected | Peeking inflates error (F4; E2 F10) |
| Always-valid tests for the promotion decision itself | Deferred to C2+ with E2 (E2 §5.12) | Promotion evidence stays the fixed-horizon holdout verdict |
| Automatic revert at a standing decision's review date | Rejected | A revert is a change and would have no evidence; the overdue flag blocks further automation instead |
| **Concurrent hash-assigned canary, always-valid harm monitors, staged rollout, deterministic suspension** | **Chosen** | F3, F4, F11 |

### 6.9 Producers and consumers, failure, authority, resources

- **Producers:** the pipeline (channel moves, canary reports, records). **Consumers:** `compose` (distribution-aware resolution), runs, U3, S7, E4.
- **Failure.** If monitors cannot read production events (store unavailable), the canary pauses at its current fraction (fail closed: no further step); if the pause exceeds `maxDuration`, the canary ends and the channel returns to the incumbent with `canary_unobservable`. A crash between a rollout step's decision and its channel move leaves the previous distribution in force; `advance` re-derives the step from the recorded decision.
- **Authority.** Rollout steps and rollbacks are principal actions or covered by a standing decision; suspension is a tightening any principal or the pipeline may perform.
- **Resources.** Canary runs are real work, not extra trials; monitor updates are O(1) per settled run per metric. The canary's cost is the exposure to a possibly worse version, bounded by f and the harm monitors.
- **Data model and events.** `CanaryReport`, `RollbackRecord` and `RetirementRecord` (§6.6) are artifacts referenced by `improve.canary.*`, `improve.rolled_back`, `improve.suspended` and `improve.retired` (§3.9).
- **Standalone adoption.** The harm monitors and the assignment check are pure functions over two streams of run outcomes; a team with its own deploy tool can run them over its own traffic without channels, recording arms itself, and gets controlled halts in place of ad hoc thresholds.

### 6.10 Acceptance criteria

| # | Criterion | Layer | Tier · round |
|---|---|---|---|
| AC-I1-D1 | With a fixture stream where the candidate is worse by twice the margin, the harm monitor halts the canary and the channel returns to the incumbent; with an A/A stream it halts in at most the declared α share of simulated canaries, whatever the stopping rule | fixture-verified | C2 · round 3 |
| AC-I1-D2 | Arm assignment reproduces from the recorded rule and key; a forced assignment bias trips `assignment_mismatch` | fixture-verified | C2 · round 3 |
| AC-I1-D3 | Each safety trigger of §6.4 suspends the channel to the last good version within one run start and records the trigger; a single failed run with no trigger changes nothing | fixture-verified | C2 · round 3 |
| AC-I1-D4 | A rollback after settlement is refused without a WORSE verdict from a K ≥ 2 confirmatory comparison or a recorded harm detection | fixture-verified | C2 · round 3 |
| AC-I1-D5 | A retired version resolves by digest for replay and resume and by no channel; a review-overdue promotion is flagged and blocks further standing-decision promotions on its channel without reverting it | fixture-verified | C2 · round 3 |
| AC-I1-D6 | A live canary on a team server with real runs passes or halts by its monitors and records arms, monitors and the outcome (OBS-I1-002) | live-executed | C2 · round 3 |

### 6.11 Tier hypothesis and build round

C2, build round 3, with the server (the accepted server API note) as the place where concurrent traffic exists; single-user local deployments use the recorded skip of §6.2 rule 7. **Theses:** T2 supports (suspension fails closed); T3 supports (rollbacks are comparisons, so verdicts keep their meaning after promotion). Requirements: REQ-IMP-115 to REQ-IMP-121, REQ-IMP-134.

## 7. Where each gate enforces replicates, the holdout, matched budgets and the pre-registered analysis (acceptance)

**Acceptance item: "No stage promotes on a single sample or without a holdout."** Only one write changes what future runs load, the channel move at S7 (and its mirror images, rollback and suspension). S7 requires an S4 gate decision with `eligible: true`, and S4 is the only gate that can produce one. The table shows, per gate, where each protection is enforced and by which typed blocker.

| Gate | Replicates and concurrent incumbent (no single sample) | Holdout | Matched budgets | Pre-registered analysis | E2 verdicts used as | Can it change what runs load? |
|---|---|---|---|---|---|---|
| S0 Proposed | no evaluation | — | the target channel's `RunSettings` digest is recorded as the base envelope | — | — | no |
| S1 Hypothesised | E2 `plan()` must show power ≥ 0.8 at the registered K ≥ 2 (`underpowered`) | the confirmatory plan names the holdout split and the holdout gate | the plans reference the channel's `RunSettings` (K7 REQ-KRN-230) | analysis-plan and rule digests recorded (`improve.hypothesis.registered`) before any trial | — | no |
| S2 Reproduced | reproduction on the incumbent with K ≥ 2 (`k_below_2`) | counterexamples never on the holdout; the failure class's held-out stratum is reserved | as S1 | reproduction threshold registered at S1 | estimates only | no |
| S3 Screened | E2 experiment with the incumbent as a concurrent arm in the same blocks (E2 REQ-EVAL-203, -215) and K ≥ 2 (`k_below_2`) | development split only; every verdict carries `dev_split_only` and is never eligible (F5) | E2 refuses `envelope_mismatch` and `runsettings_mismatch` (E2 §3.5 rule 5; REQ-EVAL-233) | screening plan digest must match the registration (`plan_mismatch`) | screen rule over development verdicts; chooses at most `maxToHoldout` candidates | no |
| **S4 Confirmed** | confirmatory E2 experiment, concurrent incumbent, K ≥ 2, fixed horizon (`k_below_2`, `interim`, `truncated`; E2 REQ-EVAL-222, -230) | through E2's metered holdout gate (E2 REQ-EVAL-231); `holdout_spent`, `holdout_gap`, `no_holdout` block | as S3, plus the budget meter verified (`budget_unverified` blocks) | confirmatory plan and rule digests equal the registration, registered before the first trial (`plan_mismatch`, `rule_mismatch`, `registered_after_start`) | eligible verdicts (E2 §6.4 floor plus §3.6 additions) evaluated by the conjunction rule after Holm | **produces the only promotion evidence** |
| S5 Cleared | security counters from the S3 and S4 trials (K ≥ 2 runs per case and arm) | — | — | safety guards were registered at S1 and judged at S4 | `nonInferior` flags on safety guards | no (a gate) |
| S6 Canaried | minimum runs per arm before exit; always-valid tests valid at any stopping time (F4) | — (production) | both arms resolve the channel's `RunSettings` | monitors and margins declared before start | harm detection only; canary data never count as BETTER | only back toward the incumbent |
| S7 Promoted | relies on S4 | relies on S4 | relies on S3–S4 | relies on S1–S4 | the S4 gate decision is a required input | **yes, the one forward write** |
| Rollback | WORSE from a K ≥ 2 confirmatory comparison, or an always-valid harm rejection; never one run | holdout or a fresh dataset version | as S4 | as S4 | WORSE (E2 §6.4) | back to the restored version |
| Suspension | not a sample: a deterministic trigger (§6.4) | — | — | — | none | back to the last good version |
| Retirement by `removal` | as S4 | as S4 | as S4 | as S4 | `nonInferior` (§3.6) | yes, through S4–S7 |

**What the simulation adds (F5).** Under E2's data-generating family, the gates that this table forbids behave as feared: a mean-delta rule promoted something in 0.887 of null experiments, single-sample keep a no-better candidate in 0.179 and a harmful one in 0.151, and confirmation on the development cases promoted an overfit candidate in 0.603; the S4 gate held the null rate at 0.021–0.024 and promoted the overfit candidate in 0.021–0.023. K = 1 on the holdout kept the level but promoted a real 10-point improvement in 0.23–0.25 instead of 0.60–0.62. These are mechanism results under declared assumptions, not measurements of agents.

Requirements: REQ-IMP-104 to REQ-IMP-111 carry this table.

## 8. Answers to open questions addressed to I1

| Question (anchor) | Answer | Where |
|---|---|---|
| **E2 open question 6** (`docs/design/E2_experiment_engine.md`, open questions item 6): confirm §6.4's floor and write the composite rules | **Confirmed without relaxation**, with seven additions (holdout only, `holdout_gap`, registration, stale incumbent, counterfactual estimand, comparability annotations for automatic promotion, power). Composite rules are conjunctions over verdicts and flags, one template per claim; H-K2-2's "non-inferior on success and better on cost" is the `cost` template. `identity_declared` and `budget_unverified` verdicts never back a Heniochos promotion; standalone adopters get an advisory outcome only | §3.6, §3.8; F6, F10 |
| **E2 §3.7** ("I1 decides whether such verdicts may back a promotion") | No; they are assurance blockers (advisory only) | §3.6, §3.8 |
| **A4 open question 6** (`docs/research/A4_prior_program_lessons.md`, open questions item 6): promotion statistics C1 (E2) or C2 (I1)? | Statistics C1 with E2 (accepted); the promotion pipeline C2 (round 3); standing-decision promotion of code C3; X4 confirms | §3.15 |
| **S6 open question 9** (`docs/design/S6_supply_chain_trust.md`, open questions item 9): a principal's standing decision under which the pipeline may admit a candidate; authoring run, base version and inputs digest as admission evidence | Adopted: `heniochos/standing-decision@1`, issued and revoked as principal actions, bounded and expiring, never covering interactive-consent classes; the proposal's provenance (authoring run, base version, inputs digest, authoring enforcement) becomes the admission's evidence; `component-host` only | §4.5 rule 6, §4.6; F12 |
| **W1 open question 18** (`docs/design/W1_subagents.md`, open questions item 18): the promotion gate for learner children's candidate branches | The child's branch becomes an agent-class proposal with full provenance; the merge is the S7 channel move under a principal or standing decision, never a W1 effect; unconfined authoring runs are refused at S0 | §4.7 |
| **R4 open question 17** (`docs/design/R4_recovery_fork_replay.md`, open questions item 17): counterfactual verdicts non-promotable for whole-run claims | Confirmed: `counterfactual_estimand` is a validity blocker at S4; such verdicts may inform screening only | §3.6 item 5 |
| **P9 open question 1** (`docs/research/P9_learning_loop_harnesses.md`, open questions item 1) and the learning-loop question named for S3: is writing the agent's own learned context a distinct capability, with evaluated promotion or human approval as the default for unattended writers? | Yes. S3's `state.write{store}` (capability vocabulary row 15) is that distinct capability; I1 sets its use: unattended runs hold it only scoped to a candidate branch (`review@1`); attended runs write a `principal-edit` channel only through per-write `ask` of class `principal`; writing the version future runs load on a governed channel is not a run capability at all but the `improve.promote` principal action, reached through the pipeline | §4.2 |

## 9. Routed findings: dispositions

The nine open or deferred findings whose latest row names I1 (read with `grep '^<id>,' docs/planning/registers/findings.csv | tail -1`). Rule applied: a row closes (`accept`) only when every other unit it names is accepted and that unit's note was checked to cover its part; otherwise it stays `defer` with I1's part marked landed and the other landings kept. The CSV rows are in "Proposed register entries".

| Finding | I1's part | Disposition | Where in this note | Proposed superseding row |
|---|---|---|---|---|
| FND-P9-001 (improve must add an experiments verdict against the incumbent) | the pipeline: promotion requires an eligible E2 holdout verdict against a concurrent incumbent | resolved here (I1 part); E2's part checked landed (E2 §5.1 concurrent incumbent, §6.4 floor); I2 (optimizer side) not yet accepted | §3.3, §3.6, §4.7; F1, F5 | `defer`; landing "I1 part landed at I1 §3.3–§3.6; E2 part landed at E2 §5.1 and §6.4; I2 (optimizer plug-ins submit proposals through I1 §4.7)" |
| FND-P9-002 (writing learned context needs a distinct capability) | defaults for unattended and attended writers; promotion as a principal action | resolved here; S3's part checked landed (S3 §3.3 row 15 `state.write` with enumerated stores, §5.6 `review@1`, §3.5 floor rule on other principals' stores) | §4.2, §8 (P9 open question 1) | `accept` |
| FND-P9-003 (learning workers as confined children writing a candidate branch) | the promotion gate for the candidate branch | resolved here; W1's part already landed (W1 §5.6) | §4.7 | `accept` |
| FND-P9-007 (Letta sandbox opt-in versus opt-out; memory-worker confinement falls back) | REQ-POS-1104's I1 side: proposals from runs whose recorded enforcement was not `full` are refused at S0 | resolved here (I1 part); S1's part (OBS-P9-004) is not covered in the accepted S1 note (no mention of OBS-P9-004 or Letta there), so it is routed onward to X5 (landscape delta) | §3.3 S0, §4.7 | `defer`; landing "I1 part landed at I1 §3.3 (S0) and §4.7; X5 (re-check of Letta Code sandbox defaults, OBS-P9-004 re-owned)" |
| FND-P9-014 (Letta `/mods learn` and the reflection arena as closest analogues) | add the incumbent arm and replicates before promotion | resolved here (I1 part); E2's part (concurrent incumbent, K ≥ 2) and E1's pairwise preference scorer (E1 §6.5 kind 4, REQ-EVAL-124) checked landed; the declarative assertion-and-marker case format is not covered by E1 and is routed onward to K6 | §3.2, §3.3; F1 | `defer`; landing "I1 part landed at I1 §3.2–§3.3; E2 part landed at E2 §5.1 and §5.7 rule 7; E1 pairwise scorer landed at E1 §6.5 (REQ-EVAL-124); K6 (declarative assertion-and-marker case format, P9 §7 item 11)" |
| FND-E2-004 (four-outcome verdict; I1 composite rules) | how gates consume verdicts | resolved here; E2's part landed (E2 §5.7) | §3.6; F6 | `accept` |
| FND-S6-017 (learned harness code only as admitted package versions) | the pipeline for package candidates | resolved here; S6's part landed (S6 §8) | §4.5 rule 6, §4.6; INV-5 | `accept` |
| FND-W1-014 (the learner child profile; the promotion gate) | the promotion gate | resolved here; W1's part landed (W1 §5.6, REQ-ORC-118) | §4.7 | `accept` |
| FND-R4-014 (counterfactual estimand; label) | promotability of `continuation-given-prefix` verdicts | resolved here (I1 part); E4 and X1 parts not yet accepted | §3.6 item 5 | `defer`; landing "E4 (prefix identity in bundles; OBS-R4-001); X1 (counterfactual factor and CellKey field); I1 part landed at I1 §3.6 item 5" |

Counts: 9 dispositioned; I1's part resolved in all 9; 5 close (`accept`), 4 stay `defer` for units not yet accepted (I2, X5, K6, E4, X1), two of them with items routed onward (FND-P9-007 to X5, FND-P9-014 to K6).

## 10. Observation obligation readout

| Obligation | Owner | Readout | Status |
|---|---|---|---|
| **OBS-P9-002** (does the Letta server re-validate MemFS pushes, and what do server-side `/dream` runs change?) | I1 | Code read at two `letta-ai/letta` pins (F2). (1) The default branch at `8816d3a85168` is a landing page; the server lives elsewhere. (2) The retired V1 server at `56ba9c255526` proxies `/v1/git/*` to an external memfs service after an agent-access check and, after a successful push, copies each block's value and `read_only` flag from the pushed HEAD through a parser that never rejects: no re-validation of frontmatter or `read_only` in the open code. (3) Letta Code's remote defaults to Letta Cloud; its validator leaves ref operations, deletion protection and authorisation to callers. (4) `/dream` only enqueues a run for Cloud-stored agents; the V1 server has no reflection route; Letta's documentation describes dreaming as background consolidation into memory with an optional agent review and no approval (F1). The Cloud memfs service and the server-side dream run are closed (INACCESSIBLE by rule). The design consequence does not depend on the closed part: validate where versions are accepted (§4.4 rule 2) | **satisfied** (superseding row below) |
| OBS-P9-004 (Letta Code shell sandbox opt-in; memory-worker fallback) | S1 (accepted; not covered in its note) | not read here (not I1's); proposed re-owned to X5 so it is not orphaned (§9 FND-P9-007) | open (re-owned) |
| **OBS-I1-001** (new) | X4 with I1's build | One live end-to-end promotion of a prompt overlay on a cheap model: S0 → S7 with real E2 experiments on a development and a holdout split, recorded events and a re-computed gate decision (AC-I1-A7) | open |
| **OBS-I1-002** (new) | L7 with E5 | Calibrate the canary's always-valid harm monitors: false-halt rate under an A/A canary and detection delay at a declared harm on production-like traffic; confirm the 20-run minimum for binary metrics (AC-I1-D1, AC-I1-D6) | open |
| **OBS-I1-003** (new) | I2 with E5 | On the first real optimizer runs, measure the development-to-holdout gap of the candidates that reached S4 (how large real overfitting is, which the spike only assumed) and the holdout query consumption per promotion | open |

## 11. Theses touched and outline obligations

| Thesis | Mark | Why |
|---|---|---|
| T1 one logical ledger | **supports (structural)** | Proposals, gate decisions, channel moves and outcomes are ledger events; runs record what they resolved; any decision can be recomputed from the record (§3.9, AC-I1-A6). Volume is about ten events per proposal; not measured |
| T2 enforced safety by default | **supports** | Promotion cannot be the route around the sandbox, authority floor, egress, credentials, supply chain or budgets: a closed invariant list refuses widenings (§5); suspension fails closed (§6.4). Untested in a build |
| T3 harness as an experimental factor | **supports the value claim's mechanism; weakens "cheap"** | I1 is the consumer that turns E2 verdicts into decisions, and the spike shows the gates change which candidates promote (F5). A promotion costs about USD 15–96 in trials at cheap-tier list prices (§3.13); routine for valuable changes, not for every tweak |
| T5 profiles and assumption debt | **supports (structural, with I3)** | Removal of a profile rule is a `removal` claim through the full pipeline (§6.5) |
| T6 verification as runtime | **supports (weak)** | Verifier outcomes are the primary metric and the instrument cannot be changed by the candidate (INV-10) |
| T7 library of parts | **supports, conditionally** | The gate adopts standalone over a team's own eval results with only `ledger`, `evals` and `experiments`, at the price of an advisory-only decision (§3.8) |
| T8 integration as moat | **supports (weak)** | No learning loop read gates promotion on measured evidence (F1, P9 F29); doing so needs ledger, experiments, authority and trust together, which is the conjunction G1-2 names |
| T9 TS-first viability | **supports (weak)** | The gate and the simulation are plain TypeScript-shaped arithmetic; the spike ran in Node with no dependency in about 25 seconds per 2,000-replicate run |
| T4, T10 | **neutral** | Hosted participants appear only through comparability annotations; I1 adds nothing to C0 |

| Outline obligation | Disposition |
|---|---|
| OL-007 (include evaluation and experimentation) | I1 share discharged: the promotion consumer of E2's verdicts (§3, §7) |
| OL-045 (gap 6: statistically sound, governed self-improvement) | **Discharged for governance** (§3–§6) on top of E2's statistics; the four controls of P9 F29 (provenance §4.4, attenuation §4.2 and W1 §5.6, reversibility §6, evidence §3.6) are all present |
| OL-068 (factorial experiments, statistics and governed promotion) | Governed promotion discharged (§3–§6); factorial experiments and statistics were E2's |
| OL-113 (unscorable as missing; no single-sample promotion or rollback; concurrent incumbent arms, replicates, stratified permutation tests, holdouts, four-outcome verdict) | **Discharged on the promotion and rollback side** (§7 table, §6.3, §6.4) with public support (F3, F4) and a measurement under E2's model (F5); the statistical side was discharged by E2 |

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | What are the stages (proposal → failure hypothesis → counterexamples → matched-budget eval → holdout → security-invariant check → canary → rollout → retirement)? | §3.3 (entry and exit criteria per stage), §3.4 (state machine), §6.2–§6.5 (canary, rollout, rollback, suspension, retirement) | answered (design; nothing built or run against a model) |
| 2 | Who may propose changes (human, agent, optimizer), and which safety invariants can never be relaxed automatically? | §4.2 (proposer classes, lanes, "no proposer promotes its own change"), §4.6 (standing decisions), §5.1 (closed list INV-1 … INV-11, each tied to its note) | answered |
| D | Deliverable: design note with a pipeline state machine and gate criteria | §3.3–§3.7, §4.9, §5.2, §6.7 | answered |
| A | Acceptance: no stage promotes on a single sample or without a holdout | §7 (per-gate table of replicates, holdout, matched budgets, pre-registration and verdict use), F5 (simulation) | answered; the simulation is a mechanism result under declared assumptions |
| P | Dispatch: what a promotable change is (overlays, definitions, profiles, prompts, skills, memory, harness code as admitted package versions), content-addressed and versioned; rollback and retirement records | §4.3, §4.4, §4.5, §6.3–§6.6 | answered |
| X | Open questions addressed to I1: E2 open question 6 and §3.7, A4 open question 6, S6 open question 9, W1 open question 18, R4 open question 17, P9 open question 1 | §8 | answered |
| F | Routed findings (9) | §9 | answered: 5 close, 4 deferred with I1's part landed |
| O | Observation obligation OBS-P9-002 | §10; F2 | answered (satisfied); the closed Letta Cloud part is INACCESSIBLE by rule |

## What I did not examine

- **Letta Cloud's memfs service and server-side dream runs.** Closed source; only vendor documentation was read. Disposition: out of scope (docs-only rule, CONVENTIONS §8.6); no Heniochos decision depends on it (§10).
- **Letta Code beyond PIN-029** (for example newer versions of `src/memory-frontmatter.ts` or of the reflection launcher). Disposition: out of scope for I1; the landscape delta belongs to X5, which also receives OBS-P9-004 (§9).
- **Automated canary-analysis tools** (Kayenta, Argo Rollouts, Flagger) and their statistics. Disposition: out of scope (the canary's harm monitors rest on Johari et al. and E2; which library implements them is an L7 and X3 build choice).
- **Proofs and primary sources for the statistics added here**: Johari et al.'s proofs and Appendix B, confidence-sequence literature, sample-ratio-mismatch literature, and Berger's intersection-union test. The assignment check (§6.2 rule 5) and the conjunction argument (F6) are written derivations. Disposition: deferred to L7 (OBS-I1-002 calibration and the regression tests); O2's review lens may ask for the primary sources.
- **Any real agent, optimizer, production canary or paid trial.** Every power, cost and error figure is a planning number from the simulation or E2's price-based estimates. Disposition: observation obligations OBS-I1-001, OBS-I1-002 and OBS-I1-003.
- **Hermes's curator consolidation prompt and LLM pass** (`agent/curator.py`, which P9's "What I did not examine" deferred to I1). Disposition: deferred to I2: it is a proposer's candidate-generation behaviour, and I1's gates do not depend on how a proposer generates candidates.
- **P9's discovery leads for I1** (`NVIDIA/SkillEvaluator`, `kayba-ai/agentic-context-engine`). Not screened. Disposition: deferred to I2 (learning loops and skill evaluation as candidate generators).
- **Unaccepted notes** (K5, K6, E3, E4, E5, I2, I3, S5, S7, T3, L7, X1–X5) were not read, per the dispatch. Disposition: open questions below address each without reading its files.
- **The remote-sandbox note (S2)**, treated as accepted. Not needed for I1. Disposition: out of scope.

## Open questions

No question blocks this note and no operator decision is required: where a governance stance had to be taken (no gate bypass on governed channels; the principal-edit lane; margin caps; canary defaults), the note takes the conservative position and names the unit that confirms it. Each resolver below is a unit not yet accepted.

1. **X1: vocabulary.** (a) Add `improve.promote`, `improve.rollback`, `improve.retire`, `improve.standing.issue` and `improve.standing.revoke` to S3's `heniochos/principal-action@1` (S3 is accepted), with `improve.suspend` as a tightening the pipeline may also perform. (b) Add `proposals` to `state.write`'s store values. (c) Accept the `improve.*` event kinds of §3.9 and the controller-run shape for promotion runs (the same question E2 asked for experiments). (d) Let a `superseded` admission stay loadable for resuming runs bound before the supersession and for no new run (S6 REQ-SEC-301 reads `active` only; §6.5). (e) Record `heniochos/channel@1`, `heniochos/change-proposal@1`, `heniochos/failure-hypothesis@1`, `heniochos/decision-rule@1`, `heniochos/standing-decision@1`, `heniochos/promotion@1`, `heniochos/rollback@1` and `heniochos/retirement@1` in the schema registry.
2. **K5: learned artefacts in the plan digest.** Put the version digest of every loaded prompt, memory store and skill into its source component's configuration, so the plan digest changes when they change and E2 cells stay attributable (F9); make each loader the accepting component that enforces validation and protection rules (P9 REQ-POS-1106; F2); state the erasure scope of memory stores (INV-8).
3. **E5: datasets for promotion.** Supply fresh holdout splits when the gate reports `holdout_spent`; split a failure class's cases into a development portion and a held-out stratum at registration (S2 stage); ingest counterexamples from production with source run ids and propagate erasure of a source scope to derived cases; provide fresh production-derived dataset versions for post-settlement rollback comparisons and live scoring for canary metrics.
4. **I2: optimizer contract.** Emit `ChangeProposal`s with candidates as documents and screening specs as data; accept the per-proposer holdout allocation and `maxToHoldout`; receive gate decisions only; run OBS-I1-003; screen P9's discovery leads and Hermes's curator pass.
5. **I3: profile rules.** Confirm that a `due` rule's removal runs as an I1 `removal` proposal with E2's `removal-test` purpose, who decides that a rule is due, and how assumption-debt expiry aligns with `reviewBy`.
6. **S7: presentation and defaults.** Present promotion decisions, `security_review` holds and standing-decision issuance (default expiry 90 days, rate limits, margin caps); set the default governance per channel kind (governed for channels unattended runs resolve; principal-edit for a single user's own memory and instructions); weigh consent fatigue.
7. **E4: bundles.** A bundle section for a promotion's evidence chain (proposal, hypothesis, rule, experiments, gate decisions, invariant report, channel move), signed, so a third party can recompute the decision.
8. **X2: scenario walks.** Walk S-k (optimizer overfit caught by the holdout) through §3, plus a canary halted by a harm monitor and a promoted package suspended by a revoked admission.
9. **X4: tiers and live rounds.** Confirm `improve` at C2 (round 3) and standing-decision promotion of code at C3; use §3.13's cost per promotion (about USD 15–96 in trials) as a planning input under Q-50; confirm the margin caps (0.05 primary, 0.02 safety) and the canary defaults (5 %, 24 hours, 20 runs before binary halts); place OBS-I1-001.
10. **K6: the instrument boundary.** Confirm that verifiers of record (offline scorers) are the instrument a candidate cannot change, while in-loop validators remain ordinary harness components a candidate may change (INV-10); own the declarative assertion-and-marker case format routed from FND-P9-014.
11. **S5: learned content from untrusted inputs.** Say whether candidates derived from untrusted inputs (memory or skills learned from fetched content) need trust labels that the invariant gate checks before promotion into always-loaded context, and whether the attempted-violation categories of §5.2 serve as injection signals.
12. **T3: the per-proposal budget meter.** Confirm that a promotion run can reserve on behalf of the experiments it starts (the pattern E2 open question 3 raised for experiments).
13. **L7: verification.** Build the AC-I1-* fixtures, keep the spike's five-gate model as a regression test (REQ-IMP-137), calibrate the always-valid monitors (OBS-I1-002), and test the assignment check.
14. **X3: architecture.** Where the channel store lives among the storage tiers, and the server surface for `improve`'s principal actions (U4 is accepted, so the follow-up goes here), never run-callable.
15. **X5: landscape.** Take OBS-P9-004 (re-owned) and record that `letta-ai/letta` at HEAD is a landing page and the open server now ships in `letta-code` (P9 §9's lead is stale).

## Spec requirements emitted

Proposed, within REQ-IMP-100 … REQ-IMP-199. The ids used are REQ-IMP-100 … REQ-IMP-141 (42 in all); REQ-IMP-142 … REQ-IMP-199 are unused. Each id cited in §§2–11 keeps the meaning it has there.

**Artefacts, proposals and channels (I1-B)**
- REQ-IMP-100 — `improve` changes what future runs load only by moving a content-addressed channel pointer, which takes effect for runs compiled afterwards; a running run keeps the digests it resolved for its whole life, including resume. · fixture-verified · C2 · F9
- REQ-IMP-101 — Promotable artefacts are a closed set of kinds (definition, overlay, profile, prompt, skill, memory, budget-only run settings, package), each referenced by content digest and schema id; authority policies, sandbox and egress configurations, trust policies, credentials, scorers, datasets, splits, decision rules and standing decisions are never promotable. · fixture-verified · C2 · F8, F9
- REQ-IMP-102 — Every proposal is a content-addressed `heniochos/change-proposal@1` record (target channel, base digest, candidate digests, proposer, provenance with authoring run, base version, inputs digest, candidate branch and authoring enforcement, claim, diff), and every candidate is re-validated by its own loader at submission and again immediately before the channel moves. · fixture-verified · C2 · F2, F9
- REQ-IMP-103 — Humans, agent runs and optimizer runs may propose; the gates are identical for all; no proposer can promote, roll back, retire or issue a standing decision, and a run submits a proposal only as data under a `state.write{store: 'proposals'}` grant. · fixture-verified · C2 · F7
- REQ-IMP-122 — A standing decision is a principal-issued `heniochos/standing-decision@1` record naming explicit targets, kinds, proposers and claims, margin caps, a canary policy, a promotion rate limit, a review interval and an expiry of at most 90 days; it never covers invariant-touching changes, new executable surfaces, new dependencies, in-process placement, provenance changes, budget increases, comparability-annotated verdicts or principal edits; and it is named on every channel move and admission it authorises. · fixture-verified · C2 · F12
- REQ-IMP-123 — Package candidates follow S6's route: I1's gates are the evaluation step, and I1 requests a `component-host` admission carrying the authoring run, base version and inputs digest only under a principal decision or a standing decision; a package that adds a dependency, needs an install script, changes provenance expectations or asks for in-process placement needs a human principal's interactive decision. · fixture-verified · C3 · F12
- REQ-IMP-124 — A learner child's candidate branch becomes an agent-class proposal with full provenance; merging it into what future runs load is the promotion's channel move under a principal or standing decision, never an effect of the child or its parent; learning inputs are marked consumed only when the proposal is promoted or rejected. · fixture-verified · C2 · F7
- REQ-IMP-125 — Channels are `governed` (changes only through the pipeline) or `principal-edit` (direct principal edits, recorded with `basis: 'principal-edit'` and no evidence claim); channels resolved by unattended runs are governed by default; an agent's edit reaches a principal-edit channel only through a per-write `ask` of class `principal`; changing a channel's governance is a recorded principal action. · fixture-verified · C2 · F7, F9
- REQ-IMP-126 — The channel store lives outside every compiled sandbox profile and every repository, is written only through `improve`'s principal-action API, and fails closed: a run that resolves a channel refuses with `channel_unavailable` when the store is unreadable, while a run that pins a digest proceeds. · fixture-verified · C2 · F2, F9
- REQ-IMP-127 — Every run records, for each promotable artefact it loaded, the channel, the resolved digest and any canary arm; the version of every loaded prompt, memory store and skill is part of its source component's configuration and therefore of the plan digest. · fixture-verified · C2 · F9
- REQ-IMP-130 — Proposers never receive holdout per-case scores or transcripts, only gate decisions with verdicts, estimates, intervals and counts; holdout queries are allocated per proposer class and per optimizer identity, with no proposer using more than a quarter of a holdout version's budget by default. · fixture-verified · C2 · F5, F7

**The pipeline and its gates (I1-A)**
- REQ-IMP-104 — A proposal moves through nine stages (proposed, hypothesised, reproduced, screened, confirmed, cleared, canaried, promoted, retired), each a pure gate with typed outcomes; every transition is an `improve.stage.*` event, and `advance` is idempotent and resumes from the recorded facts. · fixture-verified · C2 · F1, F5
- REQ-IMP-105 — Before the first screening trial, the failure hypothesis, primary and guard metrics, margins, decision rule and the digests of the screening and confirmatory analysis plans are recorded, with a planned confirmatory power of at least 0.8. · fixture-verified · C2 · F6
- REQ-IMP-106 — A `fix` claim requires counterexamples as a dataset version on a development or regression split (never the holdout), reproduction of the failure on the incumbent with at least two replicates, and a held-out stratum of the failure class reserved at registration. · fixture-verified · C2 · F5
- REQ-IMP-107 — Screening is an E2 experiment on the development split with the incumbent as a concurrent arm, matched envelopes from the channel's run settings and at least two replicates, and its verdicts are never promotion-eligible. · fixture-verified · C2 · F1, F5
- REQ-IMP-108 — Promotion evidence comes only from one pre-registered confirmatory comparison per candidate on the sealed holdout through E2's metered holdout gate, with a concurrent incumbent, at least two replicates, planned power of at least 0.8, a fixed horizon and Holm adjustment across the candidates; at most three candidates per proposal reach the holdout. · fixture-verified · C2 · F1, F5
- REQ-IMP-109 — A verdict is eligible only under E2's eligibility floor and I1's additions: holdout only, `holdout_gap` blocks, registered plan and rule digests recorded before the first trial, a current incumbent, no counterfactual estimand and planned power of at least 0.8; a comparability-annotated verdict, a security-review hold or a margin above the standing-decision caps leaves the verdict eligible but reserves the decision to a human principal. · fixture-verified · C2 · F5, F10
- REQ-IMP-110 — Decision rules are pre-registered conjunctions of atoms over E2 verdicts and flags, with one template per claim (`improve`, `fix`, `cost`, `neutral`, `removal`); every rule includes safety guards that require `nonInferior`; INCONCLUSIVE never satisfies an atom; each metric has one declared margin; disjunctions are not expressible. · fixture-verified · C2 · F6
- REQ-IMP-111 — Every gate records a deterministic `GateDecision` with typed validity, assurance, rule and invariant blockers, and recomputing a recorded decision from its stored evidence, rule and policy reproduces it byte for byte. · fixture-verified · C2 · F10
- REQ-IMP-112 — The promotion gate adopts standalone as a pure function over E2 result records with only `ledger`, `evals` and `experiments`; its decisions are never eligible for a Heniochos channel when assurance blockers are present, and it gives an advisory PROMOTE only when assurance blockers are the only blockers. · fixture-verified · C2 · F10
- REQ-IMP-128 — A proposal whose base no longer equals the channel's current digest when it reaches the holdout or the promotion is stale and returns to screening against the new incumbent. · fixture-verified · C2 · F5
- REQ-IMP-129 — Each proposal's lifecycle is recorded on its own single-writer promotion run with the `improve.*` kinds and audit retention and structural bodies only; channel moves are recorded in the deciding principal's stream and referenced from the promotion run. · fixture-verified · C2 · F9
- REQ-IMP-133 — Verdicts labelled `continuation-given-prefix` are never eligible for a channel change and may inform screening only. · fixture-verified · C2 · F10
- REQ-IMP-135 — The pipeline reports, per channel, the number of evidence-backed promotions and the expected number of false promotions implied by their error rates. · engineered · C2 · F5
- REQ-IMP-136 — `improve` ships a conformance kit with stages S0–S4 whose S2 scenario runs the standalone gate against the shared bare loop with only `ledger`, `evals` and `experiments` loaded. · fixture-verified · C2 · F10
- REQ-IMP-137 — The test suite keeps the five-gate simulation as a regression test: under the declared model, the holdout gate's false-promotion rate for a development-overfit candidate stays at or below 0.05 while development-split confirmation exceeds 0.3, and its null rate stays at or below the nominal one-directional level plus Monte Carlo error. · fixture-verified · C2 · F5
- REQ-IMP-138 — Each proposal carries a budget meter that reserves before every experiment it starts, prints planned trials and expected and ceiling cost before any spend, and turns budget exhaustion into HOLD, never into a verdict. · fixture-verified · C2 · F5
- REQ-IMP-140 — A proposal from an agent run is refused at submission unless the authoring run's recorded sandbox enforcement level was `full` and, when the authoring run is a child run, its placement was `sandbox`. · fixture-verified · C2 · F7
- REQ-IMP-141 — Before `improve` ships, one live promotion of a prompt overlay on a cheap model runs from proposal to rollout with real E2 experiments on a development and a holdout split, and its recorded gate decisions recompute exactly. · live-executed · C2 · F5

**Invariants (I1-C)**
- REQ-IMP-113 — The invariant gate checks the closed list INV-1 … INV-11 statically on the exact candidate digests at submission and before promotion, and dynamically from the trials' security counters, and refuses any widening with the invariant's id; it never routes a widening to approval. · fixture-verified · C2 · F8
- REQ-IMP-114 — No gate policy, standing decision, proposer or rule can lower the statistical floor (concurrent incumbent, at least two replicates, holdout, confirmatory fixed horizon, pre-registration, eligibility floor) or remove an invariant or safety guard; gate policies may only tighten. · fixture-verified · C2 · F8
- REQ-IMP-131 — A content-derived artefact keeps its source store's erasure scope; promoting it into a channel of wider scope is a content export that only a principal can decide; promotion records carry digests and never captured content in plaintext. · fixture-verified · C2 · F8
- REQ-IMP-132 — No candidate may change the instrument that judges it: scorers and verifiers of record, datasets, splits, the holdout gate, analysis plans and decision rules. · fixture-verified · C2 · F8
- REQ-IMP-139 — Trial runs yield per-run security counters by category (denied protected writes, forbidden commands, refused egress, refused `secret.use`, `sandbox.weaken` asks, unadmitted MCP calls, refused loads, denied principal asks); their rates are mandatory safety guards, and a category absent from every incumbent trial but present in a candidate trial blocks automatic promotion pending a human principal's review. · fixture-verified · C2 · F8

**Canary, rollout, rollback and retirement (I1-D)**
- REQ-IMP-115 — A canary assigns new runs to incumbent and candidate concurrently by a deterministic hash of a declared key, records each run's arm, runs at most one per channel, watches declared metrics with two-stream always-valid harm tests and an assignment check, and exits only after declared minimum runs per arm and minimum duration; canary data never count as promotion evidence. · fixture-verified · C2 · F3, F4
- REQ-IMP-116 — Rollout moves the channel through declared fraction steps recorded as distributions, swaps long-lived hosts blue/green, runs a watch window at full exposure, and keeps the previous digest as the rollback target for a declared retention period. · fixture-verified · C2 · F3
- REQ-IMP-117 — A rollback on performance grounds requires a WORSE verdict from a confirmatory comparison with at least two replicates or a recorded always-valid harm rejection; a single run, or runs judged without a valid test, never triggers one. · fixture-verified · C2 · F4, F11
- REQ-IMP-118 — A closed list of deterministic safety triggers (revoked or quarantined admission, digest mismatch or missing artefact, loader rejection, malware advisory, a new attempted-violation category, a principal's stop) suspends the channel at once to the last promoted version whose admissions are active, records the trigger without a performance claim, and lets the suspended version return only through a new proposal. · fixture-verified · C2 · F11
- REQ-IMP-119 — Every retirement is a `heniochos/retirement@1` record with its reason; a retired version is resolvable by no channel and by digest for replay, resume, forks and bundles while anything references it. · fixture-verified · C2 · F9
- REQ-IMP-120 — Removing an artefact from what a channel loads is a `removal` proposal through the full pipeline, which requires `nonInferior` on the primary metric and the safety guards; profile rules use I3's removal-test design. · fixture-verified · C2 · F6
- REQ-IMP-121 — A promotion made under a standing decision carries a review date; when it passes without re-confirmation the channel is flagged and further standing-decision promotions on it are blocked, no automatic revert happens, and a re-confirmation or removal proposal is generated for a principal. · fixture-verified · C2 · F11, F12
- REQ-IMP-134 — At most one proposal per channel is in canary or rollout at a time, and holdout queries for one channel are serialised. · fixture-verified · C2 · F3

## Proposed register entries

CSV fragments for the coordinator to merge; header rows match the register files. Superseding rows repeat the finding or obligation id; the claim of a superseding finding row is copied verbatim from its latest row.

**sources.csv**

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-I1-001,https://github.com/letta-ai/letta/tree/8816d3a8516893bfdc0fa14bfb1235226012e295,letta-ai/letta default branch (landing page),Letta (GitHub),2026-10-26T04:53:00Z,letta-ai/letta@8816d3a8516893bfdc0fa14bfb1235226012e295,official-docs,"New pin (not in the A2 manifest; P9 SRC-P9-004 recorded the short sha only as a discovery lead): default-branch HEAD at 2026-10-26T04:53:00Z by git ls-remote; Apache-2.0 and latest release 0.16.8 (2026-05-14) by gh api at 04:53:09Z; 12 files; README.md and AGENTS.md read as docs at pin; no server code at this pin"
SRC-I1-002,https://github.com/letta-ai/letta/tree/56ba9c25552605eec89de8ed3dc6394b625c1993,letta-ai/letta archive branch (retired V1 server),Letta (GitHub),2026-10-26T04:53:40Z,letta-ai/letta@56ba9c25552605eec89de8ed3dc6394b625c1993,inspected-code,"New pin: archive branch head by git ls-remote at 04:53:40Z (commit 2026-08-13); the vendor calls it historical and unsupported; only routers/v1/git_http.py, services/block_manager_git.py, services/memory_repo/block_markdown.py, services/memory_repo/memfs_client_base.py (L1-L40) and routers/v1/agents.py (term search) read with git show; the external memfs service that receives pushes is not in the repository"
SRC-I1-003,https://docs.letta.com/configuration/memory/index.md,Memory & dreaming (Letta Docs),Letta,2026-10-26T04:56:08Z,undated page (applies to cloud and local backends),official-docs,"Vendor documentation of a partly closed service; Dreaming section relied on; no statement about server-side validation"
SRC-I1-004,https://docs.letta.com/concepts/memfs/index.md,MemFS (Letta Docs),Letta,2026-10-26T04:56:22Z,undated page,official-docs,"Vendor documentation; describes hosted MemFS repositories and worktree-based memory subagents; no statement about push validation"
SRC-I1-005,https://sre.google/workbook/canarying-releases/,The Site Reliability Workbook chapter 16: Canarying Releases,Google (O'Reilly),2026-10-26T05:00:29Z,undated web edition,official-docs,"Practitioner guidance for services with continuous traffic; deliberately avoids statistics; sections on definition, population and duration, before/after risk, gradual canaries and isolation read"
SRC-I1-006,https://arxiv.org/abs/1512.04922,Always Valid Inference: Bringing Sequential Analysis to A/B Testing,arXiv (Johari; Pekelis; Walsh),2026-10-26T05:00:42Z,"arXiv 1512.04922v3 (16 Jul 2019); HTML copy sha256 171e5918967680094202eafa984e7c0a975665951c38aea265943be87f296d56 in docs/planning/work/I1/fetched/ (gitignored)",paper,"Abstract, introduction, §4 definitions and §6.1 summary read; proofs and Appendix B not read; the binary two-stream version is approximate (CLT)"
```

**findings.csv**

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-I1-001,I1,major,"Shipped learning loops change what future runs load without outcome evidence against the incumbent, and Letta's /mods learn compares single runs against sibling candidates; Heniochos promotion requires an eligible E2 holdout verdict against a concurrent incumbent",open,"F1 (P9 F4, F14, F17, F29; Letta dreaming documentation)","I2 (learning loops propose through I1 §4.7); X2 (scenario S-k)",docs/design/I1_promotion_pipeline.md#f1
FND-I1-002,I1,minor,"OBS-P9-002 readout: the open Letta server code does not re-validate MemFS pushes (the retired V1 proxy syncs read_only and values from the pushed HEAD through a lenient parser); validation sits in a client hook and a closed memfs service; /dream is Letta Cloud-only; Heniochos validates where versions are accepted",open,"F2 (inspected code at letta-ai/letta@56ba9c255526 and letta-code PIN-029; docs at letta-ai/letta@8816d3a85168)","K5 (loaders as the accepting components, REQ-POS-1106); X5 (letta-ai/letta at HEAD is a landing page; P9 discovery lead stale)",docs/design/I1_promotion_pipeline.md#f2
FND-I1-003,I1,minor,"Canaries are concurrent hash-assigned arms judged against a control, one per channel, staged, with declared minimum size and duration; before/after comparisons are never used",open,F3 (Google SRE Workbook chapter 16),"L7 (canary fixtures, AC-I1-D2); X4 (canary defaults)",docs/design/I1_promotion_pipeline.md#f3
FND-I1-004,I1,major,"Canary and rollout monitors use two-stream always-valid tests in the harm direction only, so a halt is a controlled WORSE detection valid at any stopping time and never a promotion; promotion verdicts stay fixed-horizon",open,"F4 (Johari, Pekelis and Walsh, arXiv 1512.04922v3; E2 F10)","L7 (OBS-I1-002 calibration); E5 (live scoring for canary metrics)",docs/design/I1_promotion_pipeline.md#f4
FND-I1-005,I1,major,"Measured under E2's model: development-split confirmation promotes a development-overfit candidate about 60 % of the time and holdout confirmation about 2 %; single-sample keep and mean-delta rules promote no-better candidates at about 18 % and 89 %; K = 1 on the holdout cuts power by more than half",open,F5 (spike sheet docs/design/I1_artifacts/spike-gate-sim.md; two random streams),"X2 (S-k walk); L7 (regression guard REQ-IMP-137)",docs/design/I1_promotion_pipeline.md#f5
FND-I1-006,I1,major,"Promotion decision rules are pre-registered conjunctions over E2 verdicts and flags, one template per claim, with safety guards that require nonInferior; a conjunction of level-alpha tests needs no further adjustment and INCONCLUSIVE never satisfies a rule",open,F6 (derivation over E2 §5.6-§5.7 and F7),"E4 (rule digests in bundles); S7 (rule presentation)",docs/design/I1_promotion_pipeline.md#f6
FND-I1-007,I1,major,"Humans, agent runs and optimizer runs may propose under identical gates; no proposer promotes its own change, because promotion, rollback, retirement and standing decisions are principal actions no run holds",open,"F7 (derivation over S3 §3.5, S6 F17, W1 §5.6, E2 §3.10)","X1 (improve.* principal actions; state.write store proposals); I2 (optimizer proposals); S7 (approvals)",docs/design/I1_promotion_pipeline.md#f7
FND-I1-008,I1,major,"Eleven safety invariants (sandbox, authority floor, egress, credentials, code supply chain, principal actions, finite budgets and run seams, encrypted captured content, run boundary, evaluation instrument, statistical floor) form a closed list no promotion, standing decision or proposer may relax; widenings are refused, not asked",open,F8 (derivation over Q-41; Q-47; Q-48; S1; S3; S4 §6; S6; K7; U1 §6.3; E1; E2),"X1 (vocabulary); L7 (AC-I1-C fixtures); S5 (attempt categories as injection signals)",docs/design/I1_promotion_pipeline.md#f8
FND-I1-009,I1,major,"Promotable artefacts are content-addressed documents and admitted package versions selected by channel pointers resolved at compile and recorded on every run; principal edits are a separately labelled lane with no evidence claim",open,"F9 (derivation over K7 §4.3, REQ-KRN-218, F6; P9 F13, F30; S6 §8.2)","K5 (learned-artefact versions inside the plan digest); X1 (channel@1 and record schema ids)",docs/design/I1_promotion_pipeline.md#f9
FND-I1-010,I1,minor,"Verdict scope labels decide promotability: validity blockers (truncation, missingness, interim, K below 2, no holdout, development split, counterfactual estimand) never yield a promotion; assurance blockers (declared identity, unverified budget) yield only an advisory outcome; comparability annotations reserve the decision to a human",open,"F10 (derivation over E2 §3.7, §6.4 and R4 §6.2 CF4)","L7 (kit scenario REQ-IMP-136); E4 (decision records in bundles)",docs/design/I1_promotion_pipeline.md#f10
FND-I1-011,I1,minor,"A performance rollback needs a WORSE verdict or an always-valid harm detection, while deterministic safety triggers (revoked admission, digest mismatch, malware advisory, loader rejection, new attempted-violation category, principal stop) suspend at once without a statistical claim",open,"F11 (derivation over E2 §6.4, S6 §3.11, S3 §5.4, Q-41)","X1 (superseded admissions loadable for resume of runs bound before supersession); X2 (revoked-admission walk)",docs/design/I1_promotion_pipeline.md#f11
FND-I1-012,I1,major,"A standing decision is a principal-issued, bounded, expiring record naming targets, proposers, claims and evidence floors; it delegates only the per-change decision, never the evidence, and never covers changes that need interactive consent",open,"F12 (derivation over S6 F17, §4.2, §8.2 and open question 9; S3 §3.6, §5.4)","S7 (issuance presentation and default expiry); X4 (code promotions at C3)",docs/design/I1_promotion_pipeline.md#f12
FND-P9-001,P9,major,"OL-045 gap confirmed: Hermes and Letta Code ship unattended self-modification of prompt, memory and skills governed by provenance, attenuation and reversibility but never gated on measured outcomes; Heniochos's improve must add an experiments verdict against the incumbent",defer,"Resolved by I1 §3.3-§3.6 (I1 part): promotion requires an eligible E2 holdout verdict against a concurrent incumbent under a pre-registered conjunction rule; E2 part landed (E2 §5.1 and §6.4); remaining: the I2 optimizer side","I1 part landed at I1 §3.3-§3.6; E2 part landed at E2 §5.1 and §6.4; I2 (optimizer plug-ins submit proposals through I1 §4.7)",docs/design/I1_promotion_pipeline.md §3.6
FND-P9-002,P9,major,Writing the agent's own learned context needs a distinct authority capability; Letta auto-allows own-memory writes under an unrestricted default and Hermes leaves content rewrites of any skill ungated by default,accept,"Resolved by I1 §4.2 and §8: S3's state.write (capability vocabulary row 15) is the distinct capability (S3 part landed at S3 §3.3, §3.5 and §5.6); I1 limits unattended writers to candidate-branch scope, makes attended writes to principal-edit channels a per-write principal ask, and makes writing the loaded version of a governed channel the improve.promote principal action","S3 part landed at S3 §3.3 row 15 and §5.6; I1 part landed at I1 §4.2 (REQ-IMP-103, REQ-IMP-125)",docs/design/I1_promotion_pipeline.md §4.2
FND-P9-003,P9,major,"Learning workers should be confined, non-delegating child runs writing only a candidate branch (Letta worktree pattern; Hermes dispatch whitelist)",accept,"Resolved by I1 §4.7: a learner child's candidate branch becomes an agent-class proposal with provenance, and the merge is the promotion's channel move under a principal or standing decision; W1 part already landed (W1 §5.6)","W1 part landed at W1 §5.6 (REQ-ORC-118); I1 part landed at I1 §4.7 (REQ-IMP-124)",docs/design/I1_promotion_pipeline.md §4.7
FND-P9-007,P9,minor,"Letta Code guide says shell sandboxing is opt-out; code makes it opt-in, and memory-worker confinement falls back to unconfined without a backend",defer,"Resolved by I1 §3.3 (S0) and §4.7 (I1 part, REQ-POS-1104): proposals from runs whose recorded sandbox enforcement was not full are refused; the S1 part (OBS-P9-004) is not covered by the accepted S1 note and is routed to X5","I1 part landed at I1 §3.3 (S0) and §4.7 (REQ-IMP-140); X5 (re-check of Letta Code sandbox defaults; OBS-P9-004 re-owned)",docs/design/I1_promotion_pipeline.md §9
FND-P9-014,P9,info,"Letta /mods learn and reflection arena are the closest shipped analogues of improve -> experiments; adopt their declarative assertion spec and pairwise scorer, add incumbent arm and replicates",defer,"Resolved by I1 §3.2-§3.3 (I1 part): a concurrent incumbent arm and K >= 2 at every gate that can advance a candidate; E2 part landed (E2 §5.1 and §5.7 rule 7); E1 pairwise preference scorer landed (E1 §6.5, REQ-EVAL-124); remaining: the declarative assertion-and-marker case format, routed to K6","I1 part landed at I1 §3.2-§3.3; E2 part landed at E2 §5.1 and §5.7; E1 part landed at E1 §6.5 (REQ-EVAL-124); K6 (declarative assertion-and-marker case format)",docs/design/I1_promotion_pipeline.md §9
FND-E2-004,E2,major,The four-outcome verdict is a two-sided difference test plus a TOST against an equivalence margin declared before the first trial (Lakens 2017 four outcomes); different-and-equivalent maps to EQUIVALENT with a flag,accept,"Resolved by I1 §3.6: gates consume E2's verdicts through the confirmed eligibility floor plus seven additions and pre-registered conjunction rules (one template per claim; safety guards need nonInferior; INCONCLUSIVE never satisfies a rule); E2 part landed (E2 §5.7)","E2 §5.7; REQ-EVAL-227, REQ-EVAL-228; I1 composite rules landed at I1 §3.6 (REQ-IMP-109, REQ-IMP-110)",docs/design/I1_promotion_pipeline.md §3.6
FND-S6-017,S6,major,"Learned or agent-written harness code reaches execution only as a separately built, verified and principal-admitted package version loaded by a new run; never hot-reloaded and never loaded by the authoring run",accept,"Resolved by I1 §4.5 rule 6 and §4.6: package candidates follow S6 §8's route with I1's gates as its evaluation step, and I1 requests only component-host admissions under a principal or bounded standing decision with the authoring run, base version and inputs digest as evidence; S6 part landed (S6 §8)","S6 part landed at S6 §8 (REQ-SEC-335 to REQ-SEC-337); I1 pipeline landed at I1 §4.5 rule 6 and §4.6 (REQ-IMP-122, REQ-IMP-123)",docs/design/I1_promotion_pipeline.md §4.5
FND-W1-014,W1,minor,"Learning workers are a learner child profile: review@1 grants, no spawn or messaging, writes only to a candidate branch, sandbox placement that refuses without enforcement; the merge is a separate promotion step",accept,"Resolved by I1 §4.7: the promotion gate for a learner child's candidate branch is I1's full pipeline and the merge is the promotion's channel move; W1 part landed (W1 §5.6)","W1 §5.6 (REQ-ORC-118); I1 promotion gate landed at I1 §4.7 (REQ-IMP-124)",docs/design/I1_promotion_pipeline.md §4.7
FND-R4-014,R4,minor,"Same-prefix counterfactual trials remove prefix variance but narrow the estimand to the continuation given the prefix; sources and boundaries must be sampled as cases and the verdict labelled",defer,"Resolved by I1 §3.6 item 5 (I1 part): continuation-given-prefix verdicts are a validity blocker at the holdout gate and may inform screening only; remaining: E4 and X1 parts","E4 (prefix identity in bundles; OBS-R4-001); X1 (counterfactual factor and CellKey field); I1 part landed at I1 §3.6 item 5 (REQ-IMP-133)",docs/design/I1_promotion_pipeline.md §3.6
```

**observation-obligations.csv**

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-P9-002,"Does the Letta server re-validate MemFS pushes (frontmatter, read_only) and what do server-side /dream runs change? (superseding row 2026-10-26: read out by I1)",I1,I1 start,Code read at a letta-ai/letta pin (server git endpoint and reflection runs),REQ-POS-1106,"docs/design/I1_promotion_pipeline.md §10 and F2: the retired V1 server proxies pushes to an external memfs service and syncs read_only from the pushed HEAD without re-validation; letta-ai/letta at HEAD is a landing page; /dream is Letta Cloud-only; Cloud internals INACCESSIBLE (closed)",satisfied
OBS-P9-004,"Is Letta Code's primary-agent shell sandbox still opt-in (LETTA_FS_SANDBOX=1) and does memory-worker confinement still fall back to unconfined without a backend? (superseding row 2026-10-26: not read in the accepted S1 note; re-owned)",X5,Next landscape delta (X5),"Re-read of src/sandbox/availability.ts, src/agent/subagents/sandbox.ts and AGENTS.md at the then-current letta-code pin",REQ-POS-1104,X5; I1 part of FND-P9-007 landed at I1 §3.3 (S0),open
OBS-I1-001,"Does one live end-to-end promotion of a prompt overlay on a cheap model run from proposal to rollout with real E2 experiments on a development and a holdout split, recording every improve.* event and a gate decision that recomputes exactly?",X4,C2 build round 3 (X4 live-round plan),"Live run: promotion-run ledger, E2 results, recomputed GateDecision (AC-I1-A7); trial cost logged at list price",REQ-IMP-141,X4; L7,open
OBS-I1-002,"What false-halt rate do the canary's always-valid harm monitors show under an A/A canary on production-like traffic, what detection delay at a declared harm, and does a 20-run minimum keep binary-metric monitors at their level?",L7,C2 build round 3 (with E5 live scoring),"Simulation plus a live A/A canary on a team server: per-monitor halts, delays and counts (AC-I1-D1, AC-I1-D6)",REQ-IMP-115; REQ-IMP-117,L7; E5,open
OBS-I1-003,"How large is the development-to-holdout gap for candidates that real optimizers send to the holdout, and how many holdout queries does one promotion consume?",I2,After the first optimizer runs (C2),"holdout_gap flags and development versus holdout estimates per S4 comparison; query counts per promotion",REQ-IMP-108; REQ-IMP-130,I2; E5,open
```

**resource-log.csv**

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
I1,elapsed_minutes,37,,actual,"I1 worker wall clock from brief read 2026-10-26T04:49:44Z to closing checks 2026-10-26T05:26:01Z per docs/planning/work/I1/progress.md: accepted-note anchors and registers 04:49-04:57Z; Letta code read at two letta-ai/letta pins and letta-code PIN-029 04:53-04:56Z; four web fetches 04:56-05:00Z; spike built and run 05:01-05:04Z (canonical runs 05:03:10-05:03:56Z); sheet and note written section by section with heartbeats; no subagents; no paid calls",2026-10-26T05:26:01Z
I1,sandbox_usd,0,USD,actual,"I1 spike gate-sim: local Node simulation only, no model calls and no paid services; cost 0 local",2026-10-26T05:03:56Z
I1,inference_usd,,USD,not-measured,"I1 worker session; host model inference not metered; no paid API calls; unmetered web fetches (two Letta documentation pages, the SRE workbook chapter, one arXiv paper) and one web search; blank is unknown, never zero",2026-10-26T05:26:01Z
```
