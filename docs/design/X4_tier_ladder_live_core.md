# X4 — Tier ladder and live-verified core plan

**Stream:** X · **Kind:** convergence
**Researched:** 2026-11-10
**Author:** X4 unit worker, a fresh Claude Code general-purpose context launched by the coordinator with explicit model `opus` and effort `xhigh` (the coordinator verifies the runtime from the transcript; this line is not evidence)
**Ledger rows covered:** X4
**Allocated REQ range:** REQ-ARCH-1200 … REQ-ARCH-1299
**Pins:** repository `program/wave-1` at df1a1c8b444cb70e4c5476d32d9f506c0336f5bc; accepted notes read at that commit (hashes in `docs/planning/work/X4/source-read-log.md`); `~/agent-skills` at e981ec57d487a2c41d416672483b5a4df15b1233 (decompose-spec `SKILL.md`); live-core host macOS 14.4 (23E214) arm64, Node v26.13.0; two pricing pages fetched by `curl` GET at 2026-11-10T06:45:41Z (SRC-X4-001, SRC-X4-002). No code repository is cited, so no `owner/repo@sha` pin applies.
**Confidence overall:** medium — the inventory, placement, DAG and per-requirement live paths are mechanical and reproducible, and every fixed ruling was read in full; the ticket sizing is a stated derivation with a wide band, and nothing in the live plan has run.

## 1. Scope, inputs and evidence boundary

<a id="x4-scope"></a>
X4 answers the brief's three questions: the tier ladder with an acyclic DAG, the build-round-1 live core with its live-verification plan and spend, and the acceptance layers with a realism check. It also carries the duties the dispatch names: the Q22-1 Linux condition, Q-54 (macOS), Q-42 (Windows), Q-50 (budget), Q-51, the other Q-22 conditions, the X3 §11 observation manifest, and every routed register row and addressed question.

**What X4 is, and is not.** X4 is a planning unit. Its placements, legs, budgets and constructions are *proposed design and planning targets*. They are not observations. No requirement, obligation or finding is satisfied here. Nothing was executed against a provider, runner, Docker or a spike tree. The only network reads were two pricing pages (shell `curl` GET, stamped and hashed). The only local measurements were read-only host facts, one `node:crypto`/`node:sqlite` presence probe, and the generators kept in WIP.

**Fixed rulings read and applied, not reopened** (DECISIONS, read in full at the lines in the source-read log): Q-17, Q-19, Q-20, Q-21 (G1-1 to G1-6), Q-22 (all eleven items with their conditions, from X3r1 §4), Q-41, Q-42, Q-43, Q-44 with every addendum through 2026-11-10, Q-46, Q-47, Q-48, Q-49, Q-50, Q-51, Q-53 (OBS-A2-004), Q-54 and Q-55.

**Mechanical artifacts** (all in `docs/design/X4_artifacts/`; generators and commands in `docs/planning/work/X4/gen/`, run from the repository root):

| Artifact | Generator and command | Content |
|---|---|---|
| `req-inventory-raw.csv` | `node docs/planning/work/X4/gen/gen-req-inventory.mjs > docs/design/X4_artifacts/req-inventory-raw.csv` | every `REQ-<FAMILY>-<n>` bullet of every accepted note's "Spec requirements emitted" section(s), with tier text, acceptance layer, source finding and note line |
| `req-placement.csv` | `node docs/planning/work/X4/gen/place.mjs --write` (reads `gen/decisions-*.json`) | per requirement: X4 part, tier, build round, later slice, rule, reason, ruling anchor |
| `family-tier-matrix.csv`, `tier-dag.json`, `tier-dag-crosstier.mmd`, `dag-check.txt` | `node docs/planning/work/X4/gen/dag.mjs` | family × tier counts, part-slice DAG, topological order and checks |
| `live-legs.csv`, `c0-live-paths.csv` | `node docs/planning/work/X4/gen/c0-paths.mjs` | the 14 legs and the live path of every C0 requirement |
| `round1-spend.csv` | `node docs/planning/work/X4/gen/spend.mjs` | round-1 spend at list price |
| `routed-dispositions.csv`, `current-register-proposals.md` | `X4_STAMP=<date -u> node docs/planning/work/X4/gen/new-rows.mjs && X4_STAMP=<same> node docs/planning/work/X4/gen/assemble.mjs` | every routed row's placement and route, and the exact-once merge input |
| `addressed-questions-answers.csv` | inline generator over `groups/aq-answers.txt` (progress log) | the 93 addressed open questions with X4's answer |

## 2. Requirement inventory

<a id="x4-inventory"></a>
The generator reads the `units.json` output path of every unit marked `done` in the ledger. It parses each bullet that opens with a requirement id under any heading starting "Spec requirements emitted", and joins indented continuation lines, including a trailing "Acceptance:" paragraph. It splits the trailing ` · layer · tier · source` fields. When an id appears in more than one section of a note, the last occurrence wins: a final section supersedes a preparation-era one, as in the Linux completion note.

**Result.** 2,304 distinct ids. 75 accepted notes emit requirements; eight repair notes emit none and say so. Every id occurs once after the last-wins rule. By family: ARCH 134, DX 248, EVAL 168, HST 132, IMP 84, KRN 278, OBS 100, ORC 154, PLAT 197, POS 273, RUN 223, SCOPE 48, SEC 265.

The tier text in the notes is free-form ("C0 (two families), C1", "C0/round 1", "each part's tier", "spec process"). The generator records it verbatim and derives the earliest tier named (`tier_min`) and every tier named (`tier_set`). In Phase 2 a parse defect found by the internal peer was fixed. A trailing "Acceptance: layer · tier · source" paragraph had been read as text, layer and tier; it is now joined with the field separator. The fix re-parsed 11 POS rows: 10 now carry their authored C1 tier, and 1 has a C0 hypothesis. After the fix the hypotheses are C0 998, C1 1,036, C2 222, C3 3, spec-level 13 and unparsed 32. The 32 unparsed are texts such as "per part tier" or "tier and round in X1 §15", and each is resolved by an explicit decision. The C0 hypotheses are the size problem that §4 addresses (F1).

## 3. Tier ladder and dependency DAG

<a id="x4-ladder"></a>
### 3.1 Responsibility, boundary and alternatives

**Responsibility.** The ladder assigns every proposed requirement one tier and one build round, and proves that each extension depends only on earlier tiers through declared contracts (meta-plan §11 item 5). **Boundary.** It places requirements; it does not rewrite them. Merges, revisions and rejections stay with O1 (meta-plan §9.3).

**Tier = build round.** C0 is round 1, the live-verified core (Q-19). C1 is round 2, C2 round 3 and C3 round 4. C4 (visual builder, enterprise identity, cloud templates, model–harness co-evolution) stays outside spec-1 delivery (X3 §2.1; Q-13 via G1-6), and no requirement is placed there. A requirement with a later slice keeps its earliest slice at its tier and records the later slices (`x4_remainder`). Process requirements for O1, O4 and O6 are `spec`, with no build round.

**Starting point.** The ladder is the converged ladder the operator fixed at G2: Q22-8 option A, presented in X3r1 §4 and superseding X3 §15. It is applied to the part map and composition of X3 §2 and §2.1, with the fixed placements listed under Q22-8 (Q-41, Q-42 in full, Q-43, Q-44, Q-46, Q-47, Q-48, G1-3 to G1-6, approval-contract:483, Q-50, Q-51).

**Alternatives.**
- Keep every accepted-note tier hypothesis unchanged. Rejected: it would contradict fixed rulings in 66 places (F5) and leave 998 requirements in C0.
- Re-tier by part only. Rejected: it erases the C0 slices of later parts that X3 §2 itself declares, such as the single local principal, the persisted wait record, the trust rules carried by the C0 skills and MCP loaders, and the in-process Engine.
- Accepted: requirement-level placement with explicit rules and a recorded reason per id. X3r1 Q22-8 allows it: "X4 may move individual non-fixed features within A, with recorded reasons".

### 3.2 Placement rules (mechanical, in `place.mjs`)

| Rule | Count | Meaning |
|---|---:|---|
| HYP | 1,982 | the accepted note's earliest tier is kept, because it lies at or after the part's first slice and no fixed ruling or X4 decision moves it |
| FLOOR | 74 | the hypothesis lies below the part's first slice (for example C0 requirements of `hosting`, `expose`, `server` or `distribution`), so it moves to the part's first tier (X3 §2) |
| FIXED-Q22-9A | 24 | optimizer requirements C2 → C3 (Q22-9 A: "C3: code/package promotion, optimizers") |
| FIXED-Q22-8A | 9 | participant governance and comparability requirements C1 → C2 (X3 §2.1 round 3; hosting "governance C2 · 3") |
| X4-MOVE | 45 | reviewed moves out of C0 for features not on the round-1 live path (the verification fabric beyond the test-command validator, LLM-judge scorers, eval-integrity assessors, defense experiments, release signing and SBOMs, remote MCP OAuth, children, wake backends, JSONL export and others), each with its ladder anchor |
| X4-SLICE | 65 | a C0 slice kept with its later remainder named (for example REQ-KRN-314: the Anthropic wire recorder at C0, the OpenAI dialects at C1) |
| X4-KEEP / X4-PART | 39 / 10 | a C0 placement re-homed to the part that implements it (for example H2's approval atomicity rows to `authority`), or a free-form tier text resolved |
| SPEC | 56 | spec-process requirements (front matter, gate rules, risk register, positioning text) |

The production-to-dataset loop is placed at C2 through the `improve` floor. That agrees with Q22-9 A and moves 23 E5 C1 hypotheses (F5). The decision files `gen/decisions-g1…g5-*.json` hold every non-default placement with its reason. A requirement in a part with no slice before its tier would be a defect, and the check counts **0**.

### 3.3 Result

| Family | C0 | C1 | C2 | C3 | C4 | spec | total |
|---|---:|---:|---:|---:|---:|---:|---:|
| ARCH | 78 | 31 | 9 | 0 | 0 | 16 | 134 |
| DX | 116 | 90 | 42 | 0 | 0 | 0 | 248 |
| EVAL | 14 | 115 | 39 | 0 | 0 | 0 | 168 |
| HST | 4 | 102 | 25 | 0 | 0 | 1 | 132 |
| IMP | 0 | 11 | 48 | 25 | 0 | 0 | 84 |
| KRN | 194 | 82 | 2 | 0 | 0 | 0 | 278 |
| OBS | 25 | 75 | 0 | 0 | 0 | 0 | 100 |
| ORC | 0 | 146 | 8 | 0 | 0 | 0 | 154 |
| PLAT | 100 | 68 | 9 | 0 | 0 | 20 | 197 |
| POS | 108 | 130 | 25 | 1 | 0 | 9 | 273 |
| RUN | 106 | 73 | 43 | 1 | 0 | 0 | 223 |
| SCOPE | 27 | 8 | 3 | 0 | 0 | 10 | 48 |
| SEC | 148 | 102 | 15 | 0 | 0 | 0 | 265 |
| **Total** | **920** | **1,033** | **268** | **27** | **0** | **56** | **2,304** |

The table is `family-tier-matrix.csv`, generated after every rule. Spec-process rows have no build round.

### 3.4 Part-slice DAG and the acyclicity proof

Nodes are part slices: each of the 40 parts at every tier where X3 §2 gives it a slice, 65 nodes in all. There are two kinds of edge. A later slice of a part depends on its previous slice. And for every package edge of X3 §3 (dependent → dependency, transcribed in `dag.mjs`), the dependent's slice at tier *t* depends on the dependency's latest slice at or below *t*.

`dag-check.txt` (generated 2026-11-10T06:48Z, regenerated at freeze) reports:
- 65 nodes and 116 edges: 25 slice, 35 cross-tier and 56 same-tier;
- a Kahn topological order covering 65 of 65 nodes, so the graph is **acyclic**;
- **0** edges pointing to a later tier;
- **0** package edges without an admissible dependency slice;
- **0** requirements placed below their part's first slice.

The 35 cross-tier edges are listed in `dag-check.txt`; `tier-dag-crosstier.mmd` renders them. In summary, every C1 slice of a C0 part (documents, compose, ledger, effects, budget, model, sandbox, egress, authority, identity, context, tools, instructions, verify, reference-agent) depends on `contracts@C0`, and `reference-agent@C1 → sdk@C0`. Among the C1-only parts, `server@C1 → kernel@C0` and `interop@C1`/`expose@C1 → contracts@C0`. The C2 and C3 slices of scheduler, engine adapters, IFC, hosting, subagents, shared state, improve, web and distribution depend on C1 slices. No C0 slice depends on anything later.

```mermaid
graph BT
  subgraph C0["C0 · round 1 (21 parts, live-verified core)"]
    contracts --- compose & ledger & effects & budget & model & sandbox & egress & authority & keystore
    kernel["kernel (createEngine)"] --> sdk --> refagent["reference-agent"]
  end
  subgraph C1["C1 · round 2"]
    server & identity1["identity team"] & trust & profiles & trace & experiments & hosting & subagents & workflows & remote["remote sandbox (E2B)"]
  end
  subgraph C2["C2 · round 3"]
    scheduler2["scheduler full"] & engines["engine adapters (driver)"] & ifc & improve2["governed promotion"] & governance["participant governance"] & distribution
  end
  subgraph C3["C3 · round 4"]
    optimizers & codepromo["code/package promotion"] & effectswave["effects-wave engines"]
  end
  C1 --> C0
  C2 --> C1
  C3 --> C2
```

**Producers and consumers.** X4 produces placements. O1 consumes them as the tier and acceptance-layer columns of `requirement-map.csv`, and O6 as the round structure of the decomposition prompt. **Failure and recovery.** If O1 merges or revises a requirement, its placement is recomputed from the surviving text by the same rules. If O1 cannot adopt a re-tier without contradicting a ruling, the conflict returns to the operator as a §Q row (FND-X4-004). **Authority and security.** No re-tier moves a fixed safety placement: Q-41's fail-closed sandbox, Q-48's encryption and keystore, and approval-contract:483's durable approvals all stay C0. **Resources.** Generation takes seconds; no runtime resource applies. **Acceptance.** The placement table and the DAG check are *engineered* and re-runnable; O4 item 5 consumes them.

The 45 X4-MOVE and 65 X4-SLICE decisions are judgments over requirement text excerpts. The peer request asks for a sample.

### 3.5 C4 and the spec-1 non-goals

No requirement is placed at C4. The spec-1 non-goals stand:
- model training;
- a low-code or visual builder (G1-6);
- a code RAG index (REQ-POS-1308: "C0 ships no vector index over code");
- hosted SaaS (Q-5);
- an editor;
- reimplementing durable engines (Q22-3 A: engines are optional adapters only).

C4's catalogue items (visual builder, enterprise identity, cloud templates, model–harness co-evolution; meta-plan §5 row 41) stay outside spec-1 delivery. X4 found no accepted requirement that contradicts a non-goal (OL-050).

## 4. Build round 1: the live-verified core

<a id="x4-round1"></a>
### 4.1 Definition and composition

**Round 1 = C0 = a real model + a real sandbox + a real ledger + one eval** (Q-19), composed as the converged ladder's round 1 (X3 §2.1, fixed by Q22-8 A). Its 21 parts are:
- `contracts` and `compose`;
- `documents` (inert schemas);
- `testkit`;
- `ledger` (SQLite through `node:sqlite`, with the persisted wait record);
- `effects`;
- `budget` (single run);
- `model` (the Anthropic Messages dialect through the AI SDK provider layer);
- `sandbox` (local, default-on, fail-closed: macOS `sandbox-exec`, the Linux helper, Windows refusal);
- `egress` (minimal broker hop, deny-by-default, presets);
- `authority` (minimal own engine and basic durable approvals);
- `keystore` (a custody child process);
- `context` (replace/refresh, one compaction strategy `summarize-oldest`);
- `tools` (the built-in coding tools `read`, `write`, `edit`, `glob`, `grep`, `shell` and `submit`, plus the stdio MCP client);
- `instructions` (AGENTS.md and Agent Skills);
- `verify` (the test-command validator);
- `strategies` (`tool-loop`, `verify-retry`);
- `kernel` (`createEngine`, the in-process Engine);
- `evals` (one eval path: dataset + the test-command scorer + one local benchmark task runner, with separate scoring runs);
- `reference-agent` (headless and basic plain interactive);
- `sdk`.

Four cross-cutting placement labels carry further C0 requirements: `platform` (85), `docs` (21), the single-local-principal `identity` slice (22) and `spec-process` (3). So `req-placement.csv` uses 25 C0 part labels: the 21 composition parts plus these four.

`documents` and `strategies` carry few requirements: 2 and 6. Their C0 role is narrow — inert definition validation and the two strategy families. Most definition-loading requirements are C1 (K7, Q22-8 A), and most strategy behaviour is stated as kernel requirements.

**Domain and host.** The domain is coding only (G1-5). The host is the operator's Mac: macOS 14.4 (23E214), arm64, Apple M3 Pro, 36 GiB, Node v26.13.0 (local read 2026-11-10T06:45Z; SRC-X4-004). That is the only macOS release on which the S1 probes passed (Q-54).

**C0 requirement count by part** (`req-placement.csv`; design-unit counts exclude the 135 POS/SCOPE restatements, F10):

| Part | C0 | Part | C0 | Part | C0 |
|---|---:|---|---:|---|---:|
| kernel | 103 (39 design) | platform | 85 (58 design) | authority | 74 |
| contracts | 66 | effects | 63 (53 design) | ledger | 59 (54 design) |
| sdk | 51 | compose | 44 (30 design) | context | 44 |
| budget | 38 (25 design) | tools | 37 | instructions | 30 (28 design) |
| egress | 30 | testkit | 26 | reference-agent | 26 |
| model | 26 | sandbox | 24 | identity | 22 |
| docs | 21 | verify | 15 | evals | 14 |
| keystore | 11 | strategies | 6 | spec-process | 3 |
| documents | 2 | | | **total** | **920** (785 design) |

**Pseudo-interfaces (contract of the round-1 composition; not code).**

```ts
// The round-1 live core is one public composition over public part seams (G1-3: public APIs only).
interface LiveCoreComposition {
  engine: EngineBinding;                    // createEngine() in process (REQ-DX-200 C0 slice)
  model: ModelClientRef<'anthropic-messages'>; // Haiku 5.5 through a brokered credential handle (REQ-SEC-440)
  sandbox: SandboxBackendRef<'macos-sandbox-exec' | 'linux-helper' | 'windows-refusal'>;
  store: StoreScopeRef<'sqlite'>;           // one transactional store per scope (Q22-5 A)
  keystore: CustodyProcessRef;              // custody child process (Q22-7b A)
  egress: EgressBrokerRef<'minimal'>;       // deny-by-default, model-provider route preset (ADR-26)
  eval: EvalPathRef<{ dataset: DatasetVersionRef; scorer: 'test-command'; runner: 'local-task'; scoringRun: 'separate' }>;
}
interface LiveLeg { id: `LV-${string}`; gate: 'GATE-LIVE-0' | 'GATE-LIVE-1' | 'optional';
  host: HostFacts; backend: string; model: { provider: 'anthropic'; tier: 'cheap' } | 'none';
  data: DatasetVersionRef | 'model-free'; repetitions: number; envelope: { costUSDPerRun: Decimal; steps: number };
  pass(evidence: EvidenceReport, req: RequirementRef): 'pass' | 'hold'; }   // a hold never becomes a pass
interface RoundOneExit { gate: 'GATE-LIVE-1'; perRequirement: Map<RequirementRef, 'pass' | 'hold'>;
  platformsClaimed: Array<'macos-14.4-arm64' | 'linux-<recorded image>'>; }   // claim only platforms whose legs passed
```

*Standalone-adoption story.* LV-09 runs a hand-rolled loop with no kernel. It adopts `model`, `budget`, `sandbox`, `ledger`, `effects` (EffectGate, REQ-RUN-306), `authority` (REQ-SEC-205), the keystore port and `evals` from packed tarballs (S-HR1, REQ-KRN-223; REQ-DX-180; AC-K4-8). Two parts get no live adopter, because they have no behaviour a live run can show: `documents` (inert validation only at C0) and `strategies` (pure policies; their purity contract REQ-KRN-106 is fixture-only). The leg-decision record shows exactly which adoption claims are live (REQ-KRN-200/201/219/226 and REQ-DX-150 on LV-09). Q-20's adoption examples for those two parts are CI-run examples over the packed artifacts (REQ-DX-150).

### 4.2 Spine-first order

Round 1 is ordered so that the live core runs early, not after all hardening.
- The **spine** is materialized as the `x4_spine` column of `req-placement.csv` (rule in `place.mjs`): 178 C0 requirements whose source layer names live-executed (154), plus 24 that a fixed ruling places in C0. These are Q-41 (REQ-SEC-100, -101, -112), Q-43, Q-44, Q-46, Q-47, Q-48 (REQ-RUN-220), Q-54 (REQ-ARCH-1104), Q22-x and approval-contract:483 placements.
- The spine is built first and closes at **GATE-LIVE-0**. That gate runs LV-01 on three cases, LV-02, LV-03, LV-05, LV-10 and LV-11.
- The remaining C0 requirements land after the spine, and each is re-checked on its mapped leg at **GATE-LIVE-1**, the round-1 exit.

This is the structural guard against the fixture-verified ceiling. The meta-plan carries that lesson forward (§4 counter-evidence; REQ-SCOPE-300), and it is restated here as a derivation: a round whose first live run comes after its last ticket can accumulate fixture-only acceptance it never tests composed.

### 4.3 Sizing against one decompose-spec round

**Method (derivation, scripted exactly in `gen/size.mjs`; output `sizing.txt`).** decompose-spec minimizes the ticket count N subject to: each ticket fits one fresh-context implement-spec run "well under half" the worker's window, the hard ceiling on the `subagent` target; each is "one coherent, independently landable concern"; and the soft proxy is "a few files and a few hundred lines" (SKILL.md lines 52–63, SRC-X4-003). The skill sets no maximum N per round.

For each tier, the script estimates N per part as ⌈e/k_e + b/k_b⌉, with a minimum of one ticket per non-empty part, where:
- e is the part's engineered-only design-unit requirements (contracts and conventions, including X1's "engineered contract here" rows);
- b is its other design-unit requirements;
- the POS and SCOPE restatements count zero, because synthesis merges them (F10).

The bands are (k_e, k_b) = (20, 10), (25, 12) and (30, 15). The assumption behind them: one behavioural contract sentence in these notes is tens of lines plus tests, so a few hundred lines hold 10–15. Fixed rows are added: SETUP 1, the two live gates and the minimal tail (CAP.1, CAP.3, GATE-ACCEPT, DOC), 7 in all.

**Result.** 920 C0 requirements (785 design: 106 engineered, 679 behavioural) give **60–85 implementation tickets**, with 76 at the central band, across 25 part labels. The spine, sized by the same per-part method, is **26–31 tickets**.

**Verdict (F3).** One decompose-spec seed can plan this as one round: no ticket needs to exceed the ceiling, because every part splits along its requirement groups, and nothing inside the round waits on an unapproved resource except the HUMAN rows for the budget and the Linux runner. But round 1 is **not small**. It holds 40% of all proposed requirements (920 of 2,304) and 21 of 40 parts.

G1-3 anticipated this ("C0 still holds about 17 parts, so X4 must size each minimally"), as did K6's and X1's thesis tables ("T10 … weakens"). X4 sized each part minimally where a fixed ruling allowed (45 moves, 65 slices).

**The smallest admissible alternative** (X4-Q1 option B) keeps every requirement of the safety-bearing parts in C0, so no fail-closed or custody row leaves round 1. Those parts are `sandbox`, `egress`, `authority`, `keystore` and `budget`. Option B is that set plus the spine: **300 requirements, 31–40 tickets**. The other 620 C0 requirements would move to round 2. Adopting it is an operator choice (proposed §Q **X4-Q1**, Open questions). The brief's acceptance item 1 is therefore **partial**: one round, yes, and live-verifiable for the composed share (§5.2), but not small.

**Failure and recovery.** If decompose-spec's Phase-4 critique finds overflow or more than about 85 tickets, the pre-registered fallback applies: round 1 splits along the spine boundary, and the non-spine requirements stay C0 but form a round-1b extend round, with the live gate at the end of the spine (OBS-X4-002).

**Authority and security.** Safety-bearing C0 requirements are never trimmed to fit: the sandbox, custody, encryption, approvals, budgets before the call, and typed refusal. **Resources.** See §6. **Tier and round.** C0, round 1.

## 5. Live-verification plan for every C0 requirement

<a id="x4-live-plan"></a>
### 5.1 Legs

`live-legs.csv` defines 14 legs. Each row gives the host and OS, backend, provider and model tier, procedure, observable pass criterion, hold criterion, the evidence class produced, the runner in the build, repetitions, the expected-call basis (aligned with `round1-spend.csv`) and the approval needed. Its data column lists the seeded cases and injections that the reviewed requirements need: for example a fake credential file, a prompt-injection repository file, a tamper case, a zero-assertion case, crash points and a broker kill.

The evidence class produced is `measured-spike` in CONVENTIONS §2 terms. The acceptance layer is **live-executed only for composed cells**: a real model, sandbox and ledger, with a scored eval. Model-free host cells (LV-08, LV-12, and some LV-03 and LV-05 cells) and pipeline cells (LV-11, part of LV-13) are not live-executed, and §5.2 counts them separately. In summary:

| Leg | What it exercises | Gate | Model | Runner in the build |
|---|---|---|---|---|
| LV-01 | the composed coding eval: 12 public synthetic TypeScript cases with protected tests, K = 3, a separate scoring run, the ledger checker and byte scan | 0 (3 cases), 1 | Haiku 5.5 | round-1 live-gate ticket on the operator's Mac |
| LV-02 | SIGKILL at B3 shell, B4 edit and mid-step, plus a pending approval; resume (OBS-R3-003, AC-R4-8) | 0, 1 | Haiku 5.5 | same |
| LV-03 | the five S1 probes, protected-path writes and an unapproved unsandboxed request, model-free and model-driven, with paired controls; start-up N ≥ 20 | 0, 1 | Haiku 5.5 (5 runs) | same |
| LV-04 | durable approvals with crashes at answer commit, issuance, consumption and dispatch (OBS-S7-004 on SQLite); answer races; approval-rate arms (OBS-S3-003) | 1 | Haiku 5.5 | same |
| LV-05 | the broker-only model route with custody-injected keys, denied direct and non-allowlisted egress, the read-only registry preset (OBS-S4-001), the secret-path census | 0, 1 | Haiku 5.5 | same |
| LV-06 | summarize-oldest compaction on threshold and overflow; state block and handles; resume after compaction | 1 | Haiku 5.5 | same |
| LV-07 | AGENTS.md manifest, one admitted skill with a sandboxed script, one pinned stdio MCP server (OBS-K5-001) | 1 | Haiku 5.5 | same |
| LV-08 | keystore destroy and KEK ratchet at 10³–10⁴ keys; byte scans of keys.db, WAL and shm; a pre-erasure copy attempt; backup exclusion (OBS-S4-004, OBS-L6-002) | 1 | none | same |
| LV-09 | standalone adoption from packed tarballs (S-HR1; OBS-K1-007; OBS-K7-002) | 1 | Haiku 5.5 | same |
| LV-10 | each budget ceiling to its typed exit; cancel mid-stream and mid-tool; malformed and no-progress guards (OBS-K1-002, OBS-T3-001) | 0, 1 | Haiku 5.5 | same |
| LV-11 | the real pipeline over the real artifacts: package-graph mutants, API reports, floor and licence admission, sweeps, the composition census with a missing-binder mutant, NFT benchmark tickets (OBS-R2-001/002 on macOS, OBS-K3-004, OBS-S3-001, OBS-S4-002) | 0, 1 | none | build CI ticket on the operator's Mac |
| LV-12 | Linux: the Heniochos helper on a recorded ubuntu-24.04 image (OBS-S1r1-001, OBS-S4-003, OBS-S1-001, OBS-L1-001 if it fits) | 1, for any Linux claim | none by default | a workflow pushed by the coordinator or operator under X4-Q3 |
| LV-13 | docs and examples against packed tarballs; plain-terminal walk | 1 | Haiku 5.5 (few calls) | docs ticket |
| LV-14 | Windows typed refusal (optional) | optional | none | workflow under X4-Q3 option |

L7's proposed round-1 inventory (54 trials, USD 20 aggregate; L7 §6.2) is bound into these legs:
- LIVE-0 → LV-09;
- LIVE-1 → LV-01 and LV-10;
- LIVE-2 → LV-02;
- LIVE-3 → LV-04 and LV-05;
- LIVE-4 → LV-06.

X4 extends it: a 12-case core eval, both gates, and the approval-rate arms.

### 5.2 Per-requirement paths

**Method (Phase 2, replacing the keyword map that the internal peer failed).** Each of the 920 C0 requirements was read at its note anchor, in seven part groups. Each got a reviewed decision in `docs/planning/work/X4/legs/g1…g7-*.tsv`, published as `leg-decisions.csv`. A decision gives:
- the leg that can observe the requirement's predicate;
- the kind of observation;
- the row-specific data or injection the leg must supply;
- the requirement-specific observable, from which the row's pass and hold criteria are written.

Where no live leg can observe the predicate, the row says so (`NONE`) and is not counted as a live path. `gen/c0-paths.mjs` builds `c0-live-paths.csv` from that record and refuses if any C0 row is unreviewed.

**Result (F6).**

| Kind | Rows | Acceptance layer it can reach | Legs |
|---|---:|---|---|
| COMPOSED | 672 | live-executed: real model, sandbox, ledger, scored eval | LV-01 224, LV-02 97, LV-04 81, LV-10 59, LV-07 50, LV-09 42, LV-05 40, LV-06 39, LV-03 33, LV-13 7 |
| HOST (model-free, real host or real kernel) | 54 | live host measurement; **not** a composed run | LV-08 30, LV-03 10, LV-12 10, LV-05 4 |
| CI (real pipeline over real artifacts) | 143 | fixture-verified; **not** live-executed | LV-11 126, LV-13 17 |
| NONE (no live leg can observe the predicate) | 51 | fixture or review only | — |

Notes on the table:
- **HOST rows.** The ten Linux-only requirements on LV-12 are REQ-SEC-103, -109, -419, -900, -901 and -902, and REQ-PLAT-107, -108, -109 and -224. REQ-SEC-438's Linux half also runs there, while its macOS half is a composed LV-03 cell. All are host cells: LV-12 is model-free unless X4-Q3 option B is chosen.
- **NONE rows.** Examples:
  - code and contract properties that no run can show (REQ-SEC-203 purity, REQ-RUN-446 deterministic-shell inputs, REQ-KRN-102, REQ-KRN-106, REQ-DX-158's refusal cases);
  - spec or process statements (REQ-ARCH-100, -114, -118, -900; REQ-SEC-700, -701, -734; REQ-PLAT-523);
  - features that no round-1 run exercises (REQ-ARCH-211 cross-custody copy, REQ-SEC-707 promotion, REQ-KRN-217 component hosts, REQ-OBS-310/311/323, REQ-PLAT-317/318 offline, REQ-PLAT-419 elapsed waits);
  - release-gate items (REQ-PLAT-422/605/619/324, REQ-DX-606/622).

**What is achieved.**
- **672 of 920 C0 requirements (73%)** have a composed live path at plan level.
- **248 do not**: 54 host-only, 143 CI and 51 with no live observation.

REQ-SCOPE-300 says "Every C0 requirement must be closed by at least one `live-executed` composed run". The 248 rows conflict with it as worded. X4 does not relabel them. The conflict goes to O1 as **FND-X4-012**, with two options:
- (a) qualify REQ-SCOPE-300 so that CI, static and model-free host predicates close at their own layer;
- (b) bind those checks to the artifacts of a composed run. LV-11 and LV-08 would run over the exact build and stores of an LV-01 run, and attach to its evidence report.

The NONE rows would stay non-live under either option, unless O1 re-tiers or re-words them.

**Evidence rule.** A hold is never reported as a pass. Not-scorable cells are missing data, counted separately (CONVENTIONS §9.2). A requirement without a passing scored cell stays open, and round 1 makes no claim for it.

### 5.3 Platforms: macOS host, Linux and Windows

<a id="x4-macos"></a>
**macOS (Q-54, Q-43).** The live core runs on the named host above. The C0 support statement (REQ-ARCH-1104) names macOS 14.4 only. macOS 15, 26 and 27 are declared unverified tiers. No purchase, install or host change is planned. A hosted macOS runner costs USD 0.062 per minute at list price (SRC-X4-001). It appears only as a not-recommended option in X4-Q3, because Q-54 chose to keep the claim narrow. OBS-S1-003 stays open and is event-driven per new major.

**Linux.** No Linux C0 claim is made before LV-12 passes (REQ-ARCH-1005). §7 gives the reasoning.

**Windows (Q-42).** Windows is a lower tier at C0. Without a helper or MXC, sandboxed execution is refused with a typed reason. LV-14 can check that refusal on a hosted Windows runner at USD 0.010 per minute (SRC-X4-001) if the operator approves. Full enforcement (REQ-SEC-111) is C1, round 2. OBS-S1-002 stays open with its current owner.

## 6. Round-1 spend and the budget question

<a id="x4-spend"></a>
**Basis.**
- **Prices**, re-read 2026-11-10T06:45:41Z (SRC-X4-002): Claude Haiku 5.5 at USD 0.10 input, 0.125 five-minute cache write, 0.01 cache hit and 0.50 output per MTok for prompts up to 100,000 tokens. They are unchanged from E2 F14 (retrieved 2026-10-23T00:03:50Z).
- **Expected cost per run:** USD 0.0464. That is E2 §7.6's pilot, about USD 39 for 840 trials under E2's token model with caching.
- **Ceiling per run:** USD 0.30. This is the envelope cost ceiling X4 sets for every round-1 leg, above E2's per-trial ceiling of USD 0.26 (USD 218 / 840).
- **Runner minutes:** Linux 2-core x64 at USD 0.006 and Windows 2-core x64 at USD 0.010, rounded to whole minutes per job (SRC-X4-001).

**Result** (`round1-spend.csv`): 484 run-equivalents of model calls, including one re-run allowance for the spine legs, plus at most three Linux jobs and three optional Windows jobs.
- **Expected:** about **USD 22.82**.
- **Ceiling:** **USD 145.89** at list price.

These are planning numbers, not a billing cap. The budget guard enforces the per-run ceiling (REQ-ARCH-1208), so the ceiling total is a reservation bound.

**Reconciliation with L7 §6.2.**
- L7 proposed USD 0.25 per trial with tight per-trial caps: 12 calls, 8,192 input and 1,024 output tokens per call, about USD 0.016 worst case at Haiku 5.5 prices. X4's USD 0.30 is a per-run ceiling for full coding cases under E2's token model (45 steps). It is not a per-trial figure for L7's smoke cells, which keep L7's caps.
- L7 requires "an external account/runner hard quota … where local cancellation cannot bound billing". X4 keeps that as a precondition: a provider-side spend limit on the API key, and per-job runner timeouts. The budget guard under test is never the only bound.
- **Re-runs are manual** and drawn from the stated allowance only. There is no automatic paid re-run (L7).
- OBS-S3-003's arms (about USD 2) are counted here in LV-04 only, not again in X4-Q4.

**Relation to Q-17.** Build-round spend is outside the Q-17 research cap (USD 150 total, research only). Nothing in this program spends it, and STOP-PAID stays. The build round needs its own operator budget decision: proposed §Q **X4-Q2** (Open questions).

The minimal alternative is L7's 54-trial, USD 20 inventory. It keeps a live path for every C0 requirement, because the legs and their mapping are unchanged, but with fewer cases and repetitions. Cells that need N ≥ 5 (CONVENTIONS §9.2) or OBS-S3-003's arms would stay not-scorable.

## 7. Q22-1: Linux enforcement from Node — a helper ADR and a planned live leg

<a id="x4-q22-1"></a>
**The condition** (Q-22, Q22-1 A): "Linux enforcement from Node must be shown by X4's runner evidence, or A adds a Linux helper ADR." Under the 2026-11-10 Q-44 addendum, X4 "either plans a Linux live leg or records a Linux helper ADR", and "Any runner execution X4 proposes needs its own scope and operator approval under Q-44."

**Evidence read.**
- **S1.** Its Linux verdict is that Node cannot restrict a child itself, so an exec-boundary enforcer is required. The Linux completion leaves that verdict unchanged (S1r1 F16).
- **ABI 8 and the requested masks** (S1r1 F10). On ubuntu24 20261101.360.1 the kernel exposes Landlock ABI 8, and the requested filesystem, TCP and scope masks were accepted. UDP and pathname-socket rules do not exist at ABI 8.
- **No scorable denial cell** (S1r1 F11). All 155 core Landlock cells, the 5 scope-abstract cells and the 10 port-only cells were not scorable. The Node workload died reading `/etc/ssl/openssl.cnf`, while `sh` and Python started under the same grants.
- **Process and signal** (S1r1 F12). Signal scoping was denied 5/5. Process inspection was restricted 30/30 under a different-operation counterpart, and 0 were scored on the strict reading (FND-S1r1-007).
- **bwrap and srt** (S1r1 F13). Both were typed policy refusals, and bwrap was absent from the inventoried image. The image restricts unprivileged user namespaces through AppArmor, and what that restriction requires of bwrap is UNVERIFIED.
- **The launcher is not Heniochos code.** It was the image's Python, which is platform surface under the 2026-11-09 scope ruling, not a Heniochos helper (S1r1 F16).
- **The accepted requirements already assume a helper.** REQ-PLAT-107 places "the Linux helper" at C0 as a small std-first Rust executable. REQ-PLAT-108 fixes its exec-boundary protocol, and REQ-SEC-109 pins and refuses bundled helpers.
- **The acceptance review's caution.** Under an open-read policy, the environ/mem part of REQ-SEC-902 would rest on Landlock's cross-domain ptrace check, which no run isolated.

**Decision (both branches; F4).** The decision was revised in Phase 2 after the internal peer pointed to S1:160 and S1:259.

1. **Linux helper ADR candidate, for O1 to record as an amendment of ADR-02.** The C0 Linux sandbox backend is a Heniochos-built, digest-pinned, std-first Rust **exec-boundary launcher**. It ships as the `sandbox-linux` satellite and is never loaded in process. The orchestrator spawns it with argv and an inherited policy descriptor (REQ-PLAT-108). The launcher validates the policy, applies `no_new_privs` and its layers, then `execve`s the target. It has two declared modes, and the backend records the mode as the enforcement level (REQ-SEC-110):
   - **`full`, the default where unprivileged user namespaces are permitted.** This is S1's recommended composition (S1:160): "bubblewrap mount view + network namespace + a small default-allow seccomp deny-list … not Landlock alone". The helper builds the user, mount, PID, IPC and network namespaces itself, or delegates to a system `bwrap` whose probe passes. It adds the seccomp deny-list, and a Landlock ruleset at the recorded ABI as an extra layer.
   - **`partial`, a declared partial tier (S1:259).** It applies where namespaces are unavailable, for example on the probed Ubuntu 24.04 image, whose AppArmor restriction on unprivileged user namespaces is recorded but whose requirements are unverified (S1r1 F13). Landlock and seccomp only, with no namespaces.

   **Q-41 treatment.** A command runs only when the probe reports enforcement for every dimension its policy requires (REQ-SEC-240), and otherwise gets a typed refusal (REQ-SEC-101). `partial` is therefore never a silent downgrade. It runs only the policies whose every dimension appears in the partial column below, and the support statement labels it partial.

   | Dimension | `full` mechanism | `partial` mechanism at ABI 8 (Landlock + seccomp) | Typed refusal when | LV-12 cell |
   |---|---|---|---|---|
   | filesystem write outside the workspace and temp | read-only root in the mount view | Landlock write rights on the workspace and temp only | Landlock unavailable | core write cells, Node workload with start-up reads granted (REQ-SEC-900) |
   | filesystem reads | mount view binds | Landlock read rights, including the runtime's start-up reads | a required read cannot be granted | read cells |
   | protected paths inside writable roots (REQ-SEC-104) | read-only re-bind | Landlock cannot carve an exception inside a granted tree, so write is granted per non-protected child entry and new top-level entries are refused | the policy needs new top-level entries beside protected paths | protected-path cells |
   | TCP egress | network namespace plus the inherited-descriptor relay (REQ-SEC-419) | seccomp denies new `AF_INET`/`AF_INET6` sockets; the broker is reached only over the inherited relay descriptor; a Landlock TCP port rule as a second layer | never in partial (closure by seccomp) | TCP cells and relay cells (OBS-S4-003) |
   | UDP and DNS | network namespace | the same seccomp socket-family filter | a policy needs UDP to a destination (no address filter; REQ-SEC-901) | UDP and DNS cells |
   | pathname Unix sockets and the session bus (REQ-SEC-438) | mount view omits the bus and runtime sockets | no Landlock rule before ABI 9, so seccomp denies new `AF_UNIX` sockets (inherited descriptors only) | a command declares it needs to create Unix sockets | D-Bus cell with `--dest`; socket cells |
   | abstract Unix sockets | network namespace | Landlock scope (ABI ≥ 6) | ABI < 6 | scope-abstract cells |
   | signals to outside processes | PID namespace | Landlock signal scope (ABI ≥ 6; 5/5 denied in S1r1 F12) | ABI < 6 | signal cells |
   | process inspection (`environ`, `mem`, `process_vm_readv`) | PID namespace and a fresh `/proc` | no read grant on other processes' `/proc` entries, Landlock's cross-domain ptrace restriction, and seccomp denies `ptrace` and `process_vm_*` | — | inspection cells, plus the open-read cell with a same-operation, in-domain counterpart (REQ-ARCH-1205) |
   | System V and POSIX IPC | IPC namespace | seccomp denies `shmget`, `msgget`, `semget` and `mq_open` | — | IPC cells (new) |
   | `io_uring`, `AF_VSOCK`, namespace creation | seccomp | seccomp | — | seccomp cells |

   Every partial-column mechanism other than the Landlock masks that S1r1 measured is **UNVERIFIED**. LV-12 measures them. *Alternatives:*
   - (a) Image-provided launchers such as Python ctypes: rejected. They are platform surface, not admitted code.
   - (b) bwrap as the only C0 mechanism: rejected. It was absent from the probed image, and namespace-restricted there.
   - (c) A native add-on in process: excluded by Q22-1 A.
   - (d) A single native broker service (Q22-1 C): not chosen at G2.

   *Refresh conditions:* a Landlock ABI change (pathname sockets at ABI 9, UDP at ABI 10); a change to Ubuntu's AppArmor default; a change in the Node runtime's start-up reads; and LV-12 failing any cell.
2. **Linux live leg LV-12, in build round 1.** It runs every cell named in the table for a Node workload, in both modes. `full` runs only where namespaces are permitted, as a named condition. Start-up reads are granted, and the D-Bus control is fixed with `--dest`. The leg also includes the OBS-S4-003 sandboxed relay cells, and start-up overhead at N ≥ 5 (OBS-S1-001, NFT-5 Linux).

   **The open-read placement cell has to satisfy the strict reading** (FND-S1r1-007, under which 0 were scored). Each inspection denial of an outside victim is paired with three things:
   - a working unsandboxed control;
   - an allowed counterpart that is **the same operation on an in-domain process**: reading `/proc/<in-domain child>/environ` and `mem` and calling `process_vm_readv` on it all succeed inside the same placement;
   - a policy with no filesystem allow-list restriction on `/proc`, so that the denial rests on the ptrace and scope check alone (the acceptance review's REQ-SEC-902 caution).

   Results bind to the run-time recorded image (S1r1 F9 method). If LV-12 cannot run, or a core cell is not scorable, Linux stays a declared unverified tier and round 1 exits on macOS alone.

**Runner execution before O1: none is needed.** The ADR branch satisfies the condition at the design level. The live evidence is a build-round obligation (OBS-S1r1-001 → O6, build round 1). The build-round runner leg needs its own scope and approval: proposed §Q **X4-Q3** (Open questions). X4 never runs it.

**Theses.** T9 stays weakened, not refuted: a TS control plane with an exec-boundary enforcer. T2's Linux default-on path remains unproven until LV-12.

## 8. The other Q-22 conditions that name X4

<a id="x4-q22"></a>
<a id="x4-q22-6"></a>
### 8.1 Q22-6: cross-custody copy construction XC-1

**Selection (F8).** XC-1 instantiates X1's general candidate, "fresh-target-key plus authenticated alias" (X1:452–458), with `node:crypto` primitives only (Q22-2, Q-46). AES-256-GCM, HKDF, HMAC-SHA-256 and Ed25519 sign/verify are present on Node v26.13.0 (local probe 2026-11-10T06:56:43Z, SRC-X4-004).

```ts
interface CopyManifestXC1 {                     // signed by the copier's custody key (Ed25519) over JCS(manifest)
  copyRelationId: Id; reservationId: Id; sourceFreezeEpoch: number;
  source: { store: StoreId; scope: ScopeId; ref: EventRef; ciphertextSha256: Hex; alg: 'AES-256-GCM'; keyEpoch: number; length: number; head: HeadRef };
  target: { store: StoreId; scope: ScopeId; ref: EventRef; ciphertextSha256: Hex; alg: 'AES-256-GCM'; keyEpoch: number; length: number };
  equality: { sourceCommit: Hex; targetCommit: Hex };   // HMAC-SHA-256 under HKDF(scope key, salt=copyRelationId, info='heniochos/copy-equality@1')
}
copy(src: ContentRef, dst: ScopeId): CopyReceipt | CopyRefusal;   // refusal: frozen | no_reservation | alternate_wrapper | custody_unavailable
```

**Procedure.**
1. The copy reservation commits in the source StoreScope, serialized against its freeze epoch (X1:456).
2. **Single trusted copier** (X1:452: equality is verified "while both authorized plaintexts are available under the trusted copier"). The copy runs inside **one** custody process. Under Q22-7b A, that process already holds the local installation's KEK and every local scope key. It decrypts the source ciphertext under the source scope key, and generates a **fresh** target scope key, never derived from the source key. It then encrypts with a fresh 96-bit nonce, with additional authenticated data binding the target ref, the copy relation and the source ref. Plaintext never crosses a process boundary.
   *Scope of XC-1:* copies between scopes of one installation (the C2 cross-scope fork). A copy between installations, as in team content sync, would need a separately specified authenticated channel. No channel is selected, so cross-installation content copies keep refusing.
3. In the same custody process, while the plaintext is in custody memory, two keyed equality commitments are computed, one under each scope's derived key. These are "protected attestations, not public unkeyed hashes" (X1:452). The plaintext is then zeroized.
4. Custody signs the manifest with a purpose-tagged `copy-manifest` Ed25519 master held in the keystore, as with REQ-SEC-435's MAC roots. **Trust anchor:** the master's public key is recorded in the store's StoreScope identity record at installation and re-recorded at each rotation epoch. Verifiers check a manifest only against the key recorded for its epoch.
5. **Reader-side check** (X1:452: the imported reader "fails closed if the alias/equality proof is missing"). A reader resolving a copied reference verifies the manifest signature against the recorded key, the destination ciphertext integrity and the lineage. If any check is missing or fails, the read refuses.
6. The target alias is published only after the signature verifies and the copy is registered in both scopes' copy inventories.

**Erasure.** Erasing the source enumerates the registered copies and requests their erasure. Offline copies linger until they reconnect, which is the cost Q22-6 A accepted. The commitments die with their keys.

**Negatives**, as fixtures before `includeContent:true` (OBS-X4-003, build round 3 with the C2 cross-scope fork):
- race: a copy racing a freeze without a live reservation is refused;
- freeze: a post-freeze copy is refused;
- restore: a restored store mints a new StoreId and starts in recovery hold, so it cannot re-authorize copies (REQ-ARCH-928);
- alternate wrap: a second wrapper of the target key is refused and enumerated.

**Until they pass, no content crosses custody** (Q22-6's "behaves as C"). O1 records XC-1 in ADR-10. *Alternatives:* B (same-key rewrap inside one erasure domain) widens the blast radius (X1:452); C alone forgoes the design. XC-1 with C behaviour until its negatives pass satisfies both halves of the condition. *Authority:* the copier is custody, not the run process (Q22-7b A); reading the source is a principal action (REQ-SEC-241).

### 8.2 Q22-7b: backup exclusion and zeroization (OBS-S4-004, OBS-L6-002)

These are observed in **LV-08** on the macOS 14.4 host in build round 1:
- destroy and KEK-ratchet timings at 10³ and 10⁴ keys;
- byte scans of `keys.db`, WAL and shm after destroy and checkpoint;
- a pre-erasure keystore-copy decryption attempt;
- the custody directory's recorded backup profile (`no-escrow` by default) and its exclusion, checked on the host;
- coordinated local erasure across live, suspended and parked runs.

Linux is observed only after LV-12 admits the helper. Windows custody is C1 with REQ-SEC-111. A platform that fails either check refuses content capture: it fails closed (X3r1 Q22-7b).

### 8.3 Q22-5: combined-transaction crash fixtures (OBS-S7-004)

On SQLite this is a round-1 fixture plus the LV-04 live cells, run before the answer-to-authorization transition is admitted for C0. On Postgres it runs in round 2. If a cell fails atomicity, the affected feature refuses and the question returns to the operator. It is not moved out of C0 (X3r1 Q22-5 C0 fallback). REQ-ARCH-1008's receiving-run header group is covered by the same LV-04 cells.

<a id="x4-q22-9"></a>
### 8.4 Q22-9: confirmatory statistics and the harm-monitor method

**OBS-X3-002.** The case-cluster bootstrap coverage simulation is model-free. It is placed in round 2 before the first confirmatory C1 experiment. Confirmatory claims stay descriptive until it passes.

**OBS-I1-002 (F9).** **X4 admits no statistical harm-monitor method now.** I1 chose "always-valid harm monitors" as a design (I1 §6.8). The optimizer qualification of 2026-10-27 keeps "X3 method qualification and the original live-monitor observation" open. No simulation or A/A canary exists. Admitting a method now would turn a design into an observation.

A method becomes admissible only when three criteria hold:
- a declared always-valid test shows a false-halt rate at or below its declared level in simulation, with the 20-run minimum for binary metrics;
- it shows a stated detection delay at a declared harm;
- a live A/A canary on a team server confirms the false-halt rate.

All three are OBS-I1-002, placed in round 3. **Who admits.** O6's round-3 plan presents the evidence to the operator as an admission §Q row; nothing becomes admitted automatically. Until then, canaries halt only, through the deterministic suspension lane, and statistical rollback is unavailable (REQ-ARCH-1207).

*Source:* `docs/planning/reviews/2026-10-27_I2_acceptance_qualification.md`, line 10 (item 2).

### 8.5 Q22-3: OBS-R6-002 per engine adapter

Each engine is measured in round 3, before its adapter ships: driver cost per advance, plus the crash matrix and payload canary through the driver. Temporal's development server and DBOS with Postgres need Docker, which is held, so this obligation also waits for environment-repair approval. Nothing runs at C0 or C1.

### 8.6 Q22-4: OBS-R2-001 and OBS-R2-002

Two benchmarks run in round 1 on the macOS host as LV-11 benchmark tickets: SQLite scale (at least 10⁶ events and 500 runs) and fullfsync ON/OFF commit cost. Postgres scale and a native Linux host follow in round 2, and Windows NTFS with REQ-SEC-111 in round 2. No scale or per-OS performance claim is made before those sheets exist.

## 9. Later rounds, the C1 live-round plan and the budget questions

<a id="x4-c1-plan"></a>
**Round 2 (C1)** holds 1,033 requirements across 25 part slices. It includes:
- Postgres, the server and web C1 slice, team identity, trust, profiles and the research composition;
- hosting (Codex app-server, Claude Agent SDK, generic ACP client) and expose;
- local subagents, workflows, fleet and shared state, and the deadline waker;
- trace with OTel export, experiments with statistics, and interop (Harbor import, PyBridge);
- the E2B remote sandbox and egress full;
- Windows enforcement (REQ-SEC-111) and Bun/Deno conformance.

Its live legs:
- the four-leg demonstration (OBS-P12-004);
- the hosted conformance batches (OBS-H1-001…005, OBS-E3-002);
- the Harbor pilot (OBS-E3-001);
- the crash matrix on Postgres;
- the remote fence and E2B egress cells (OBS-S2-002/003);
- the C1 experiments of E2 §8: S-d's pilot (OBS-E2-001), the live A/A check (OBS-E2-002), the confirmatory S-d run, OBS-K1-001, OBS-K2-001, OBS-W1-002/003, OBS-S5-002 and OBS-R4-001.

**Rounds 3 and 4** (C2: 268; C3: 27) carry governed promotion and the production loop (OBS-I1-001/002), engine adapters (OBS-R6-002), participant governance (OBS-H3-001/002), remote parentage (OBS-W4-003), distribution, and XC-1's negatives. Then optimizers and code promotion (OBS-I1-003, OBS-I2-001/002).

<a id="x4-q50"></a>
**Q-50 re-presented as proposed §Q X4-Q4** (Open questions). The cost basis:
- E2 open question 1: S-d confirmatory about USD 394 expected (USD 2,184 at ceilings), its pilot about USD 39 (USD 218 ceiling), and E2 §8's designs about USD 540;
- "about USD 1,000 at cheap-tier list prices, outside the Q-17 research cap".

**Why it is timely now.** The decomposition prompt (O6) has to state whether round 2 contains funded experiments or only their engines. OBS-E2-001 and OBS-E2-002 gate every confirmatory C1 claim. Without a decision, round 2 can build the engine but cannot close REQ-EVAL-235/236/250/252 live.

**OBS-A2-004** (E2B plan tier and credit) is a precondition of the first round-2 E2B paid leg. It is an operator statement, not program work.

**Round-2 live spend that is not an experiment** is outside X4-Q4: REQ-ARCH-1211's spine regression at round exit, the E2B remote-sandbox cells and the hosted conformance batches. Its owner is O6. The round-2 decomposition plan must carry a separate round-2 live-verification budget question to the operator, built like X4-Q2 with a priced leg list, before any of those cells run. X4 does not price it here, because the round-2 legs depend on the hosted adapters' admitted versions.

<a id="x4-q51"></a>
**Q-51 is not re-presented (F10).** Q22-8 A fixes "C1 remote sandbox is E2B only". No C0 or C1 requirement needs a second remote backend or a local microVM runtime. REQ-SEC-530 is C1, but its live layer is "live-executed (E2B)" (S2:1135): one live leg per backend with an account. REQ-SEC-531, the local VM backend, is C2. S3's macOS fallback (REQ-SEC-240 step 2) stays a plan. OBS-S2-001 and OBS-S2-004 stay obligations held for a later §Q row.

**The X2 walks (OBS-X2-001)**, placed by their parts' slices:

| Walk | Tier · round | Path |
|---|---|---|
| S-a crash with irreversible effects | C0 · 1 | LV-02 |
| S-e injection-driven exfiltration (default preset bound) | C0 · 1, with IFC at C2 · 3 | LV-03, LV-05 |
| S-g schema migration with live runs (SQLite) | C0 · 1 | LV-11 plus an LV-02 cell |
| S-j test tampering during evals (protected-oracle slice) | C0 · 1, with integrity at C1 · 2 | LV-01 |
| S-b fork/replay with nondeterminism | C1 · 2 | round-2 fixtures and a live leg |
| S-c hosted Claude Code under policy | C1 · 2 | hosted batch |
| S-d compaction experiment with matched budgets | C1 · 2 | E2 pilot and confirmatory run under X4-Q4 |
| S-f budget exhaustion in fan-out | C1 · 2 | subagents |
| S-i OTel export with redaction | C1 · 2 | trace export |
| S-k optimizer overfit caught by holdout | holdout gate C1 · 2, optimizers C3 · 4 | E2 holdout, then round-4 campaigns |
| S-l Harbor task across harness variants | C1 · 2 | OBS-E3-001 under X4-Q4 |
| S-h offline-then-sync | C2 · 3 | after XC-1 |

## 10. Acceptance layers and ladder realism

<a id="x4-realism"></a>
**Layers.** The four layers are:
- **engineered:** contracts, schemas and design reviewed;
- **fixture-verified:** deterministic fixtures and conformance kits, including record and replay;
- **live-executed:** a real model, sandbox, ledger and eval on a named host, recorded as an evidence report;
- **public:** published artifacts and docs that independent adopters can install.

How they apply:
- **C0.** Every requirement must reach live-executed (REQ-SCOPE-300). Engineered and fixture layers are stepping stones only. 154 C0 requirements already name a live layer. Of all 920, 672 have a composed live path in the reviewed record; the other 248 (host-only, CI or none) are routed to O1 as FND-X4-012. The public layer starts only at an operator-approved release gate after GATE-LIVE-1, because publishing needs operator instruction (AGENTS rule 6). Round 1 installs from packed tarballs (REQ-ARCH-1210).
- **C1.** Fixture-verified per part, plus live-executed for the round-2 legs above. Paid legs need X4-Q4, and hosted and remote legs need their credentials (Q-24) and OBS-A2-004.
- **C2 and C3.** Fixture-verified, plus live-executed where their obligations demand it. Statistical claims stay descriptive until OBS-X3-002, and canaries halt only until OBS-I1-002.
- **Spec.** Engineered only, audited at O4.
- **Every round's exit** re-runs the C0 spine legs on the same host as a regression (REQ-ARCH-1211).

**Realism for decompose-spec sizing (F11).**

| Round | Requirements | Implementation tickets (k bands) | Fit |
|---|---:|---:|---|
| 1 (C0) | 920 | 60–85 | one round, not small (X4-Q1) |
| 2 (C1) | 1,033 | 75–103 | too large for one round: plan two extend rounds, 2a (server, identity, trust, profiles, trace, experiments, remote sandbox) and 2b (hosting, expose, coordination, interop, web, research composition), each with its own live gate (REQ-ARCH-1209) |
| 3 (C2) | 268 | 31–36 | one round |
| 4 (C3) | 27 | 3–4 | one round, or merge with round 3's tail |

The ladder is realistic only with round 2 split. Round 1's realism depends on the spine-first order, or on X4-Q1 option B.

## 11. The observation manifest: every obligation placed

<a id="x4-obligations"></a>
X3 §11 made the manifest finite (99 rows, F11). With later additions, 142 obligations are routed to X4 at dispatch. `routed-dispositions.csv` and the superseding rows give each one a tier, a build round, and a live or fixture path, or an explicit hold reason (`groups/obl-plan.txt` in WIP is the source). **None is satisfied.** All stay `open`. Owners move from X4 to O6 alone (136), to O1 alone (2: OBS-L6-003 and OBS-S7-001), or to O1 together with O6 (4: OBS-L4-003, which also keeps O5, OBS-R6-001, OBS-S2-005 and OBS-X5-001). The prior owner stays in the landing.

**By tier and round:** C0 · 1: 42; C1 · 2: 78; C2 · 3: 19; C3 · 4: 3.

**By path:**
- round-1 legs and fixtures: 42 (LV-11 10, LV-01 7, R1 fixtures 6, LV-12 4, LV-09 3, LV-04 2, LV-08 2, LV-10 2, one each on LV-02, LV-03, LV-05, LV-07 and LV-13, and the per-walk OBS-X2-001);
- round-2 fixtures, live cells, peers, releases, analysis and simulation: 68;
- rounds 3–4: 18;
- explicit holds: 11 (operator statements 3, accounts 5 under Q-49 and Q-51, billing export 1, Windows host 1, install 1);
- O1 reads and checks: 4.

**X3 §11's dependency classes**, as X4 resolves them:
- **D-LINUX** → LV-12 under X4-Q3.
- **D-LINUX-HOST** → round 2 (a native Linux host, or a runner job if the operator extends X4-Q3).
- **D-PAID / D-BUDGET** → X4-Q2 for round 1 and X4-Q4 for round 2.
- **D-GEN** → the build round that generates the schema.
- **D-ACCOUNT / D-INSTALL / D-DOCKER** → their own operator approvals. Docker stays held, which affects OBS-R6-002, OBS-T1-001/003, OBS-K4-007 and OBS-R2-004.
- **D-MAC** → the named host in round 1.
- **D-WIN** → round 2 with REQ-SEC-111.
- **D-AT, D-BROWSER, D-PLATFORM, D-SERVER, D-PYTHON** → round 2 or 3.
- **D-ELAPSED** → OBS-R5-001's round-2 elapsed-wait leg.
- **D-FLOOR, D-RELEASE, D-PEER** → event-driven or release-gate rows.

**Named obligations.**
- **OBS-A2-004** is a round-2 precondition (an operator statement before the first E2B paid leg).
- **OBS-X2-001** is placed per walk (§9).
- **OBS-S1-003** is event-driven per macOS major.
- **OBS-S1r1-001, OBS-S4-003 and OBS-S1-001** run on LV-12.
- **OBS-X3-001** runs on LV-11 and LV-12 in round 1 and on the server legs in round 2.
- **OBS-X3-002** is a round-2 simulation, and **OBS-I1-002** is a round-3 simulation plus live A/A canary.

X4 adds four obligations: OBS-X4-001 (the round-1 live gates), OBS-X4-002 (the round-1 decomposition size check), OBS-X4-003 (XC-1 negatives) and OBS-X4-004 (the Windows refusal).

## 12. Routed findings and addressed questions

<a id="x4-routed"></a>
**Inventory.** `docs/planning/work/X4/routed-inventory.csv` was generated mechanically by `gen/gen-routed-inventory.mjs` from the at-dispatch JSON. It lists 558 findings (394 open, 164 defer) and 142 obligations, each with its owning unit, severity, disposition or status, theme group (12 groups) and the X4 clauses extracted from its landing and rationale. The at-dispatch rows are the exact last register rows (dispatch prompt).

**Method.** X4 worked group by group: the run plane, security, sandbox, kernel, measurement, improve, hosting, coordination, platform, surfaces, process and convergence. Placement decisions were written to disk before each next group (`gen/decisions-*.json`, `groups/obl-plan.txt`, `groups/bespoke-findings.json`).

Every finding gets a superseding row whose landing appends a contribution specific to that row's content:
- the requirements the row names, with their X4 tier and round, plus the C0 leg for C0 ones;
- or, where the row names none, its owning unit's part slices and the tiers its own text implies;
- the obligations it names, with their placements;
- the X4 duty phrase extracted from the row's own text;
- the route: O6 for the named build round, with exact-version refresh reads and named re-reads going to O1's pre-drafting delta.

31 rows carry bespoke contributions: the Linux and macOS rows (Q22-1, Q-43, Q-54), Q-50, Q-51, the X3 closure, NFT, thesis and Q-22 rows, the X3r1 interpretation and fixture rows, FND-I1-015, FND-W1-018, the K6 specimen and the composition-census row.

**Phase-2 corrections (internal peer issues 6, 9 and 17).**
- X4 clauses written "X4 — …" or "X4: …" are now extracted, so the specific duty is kept.
- A row's round is derived from its own text first. 162 rows that name no requirement and no tiered feature fall back to the owning unit's predominant tier, labelled in the row as a fallback for O1 to confirm.
- OBS-L4-003 keeps O1 and O5 as owners.
- OBS-R6-001's owner and landing now agree.

**Routing invariant.** O1 synthesis remains on every row, so no finding is closed. Every disposition is unchanged (open or defer) and every obligation stays open. No landing assigns work to an accepted unit; only O1, O6 and proposed §Q rows are named as carriers. The assembler checks the prefix rule: 0 violations, with claim, question, required evidence and blocks verbatim. `csvcheck` and `landcheck` run on `current-register-proposals.md` (§Proposed register entries).

**Addressed questions.** All 93 numbered open-question items that name X4 have an answer in `addressed-questions-answers.csv`: 45 answered here, 47 routed with their placement, and 1 out of scope (A4 item 8, a prior-program outcome X4 does not read). A scan of the same sections for unnumbered X4 items found only closing remarks, such as "No operator ruling is required", that ask nothing of X4. One is S2's proposed §Q table, which Q-51 has already ruled.

## 13. Findings

<a id="f1"></a>
### F1 — The accepted notes emit 2,304 proposed requirements, and 998 of them claim C0

**Claim:** A mechanical parse of every accepted note's "Spec requirements emitted" sections yields 2,304 distinct ids across 13 families. 75 notes emit requirements and 8 repair notes emit none, out of 83 accepted notes with a section. After the Phase-2 fix for trailing "Acceptance:" paragraphs, the hypotheses are C0 998, C1 1,036, C2 222 and C3 3, with 45 spec-level or free-form.
**Status:** VERIFIED (local measurement)
**Evidence class:** local-measurement
**Evidence:** `node docs/planning/work/X4/gen/gen-req-inventory.mjs` over the `done` units' outputs, giving `req-inventory-raw.csv` (`tier_min`, `tier_set`, `note_path`, `note_line`). The internal peer reproduced the counts and found the parse defect (peer report item 6), now fixed.
**Retrieved:** 2026-11-10T06:33:00Z–07:38:58Z (first generation; Phase-2 regeneration after the fix)
**Counter-evidence:** Free-form tier text is normalized by rule. Before the fix, 11 rows were misread; others may remain where a note's format is unusual.
**Implication for the spec:** O1 receives one row per id with its source anchor.
**Outline delta:** EXTENDS OL-017 — the decomposition-ready requirement list exists mechanically.

<a id="f2"></a>
### F2 — Every requirement has one tier and build round, over an acyclic part-slice DAG with no upward edge

**Claim:** After the rules of §3.2, the counts are C0 920, C1 1,033, C2 268, C3 27, C4 0 and spec 56. The 65-node, 116-edge part-slice DAG has a complete topological order, 0 edges to a later tier and 0 requirements below their part's first slice. Its 35 cross-tier edges all point to earlier tiers.
**Status:** VERIFIED (local measurement) for the computation. The placements are a derivation.
**Evidence class:** local-measurement + derivation
**Evidence:**
- `node docs/planning/work/X4/gen/place.mjs --write` and `node docs/planning/work/X4/gen/dag.mjs`, giving `req-placement.csv`, `family-tier-matrix.csv` and `dag-check.txt`;
- package edges from X3 §3 (X3:97–176, logged read 06:59:25Z) and part slices from X3 §2 (X3:35–74, read 06:30Z);
- the ladder fixed by Q22-8 A (X3r1:513–561, read 06:29Z).

The peer independently re-derived the 58 package edges and the Kahn order.
**Retrieved:** 2026-11-10T06:29:00Z–07:50:00Z
**Counter-evidence:** The DAG is at part-slice granularity; ordering within a part is decompose-spec's.
**Implication for the spec:** The tier and round columns and the DAG check feed O4 item 5.
**Outline delta:** CONFIRMS OL-023 — a full-vision tiered spec with a C0 round.

<a id="f3"></a>
### F3 — Round 1 fits one decompose-spec round but is not small

**Claim:** The 785 design-unit C0 requirements partition into an estimated 60–85 implementation tickets (76 central), plus 7 fixed rows. Round 1 holds 40% of all requirements and 21 of 40 parts. The 178-requirement spine is 26–31 tickets by the same per-part method, and the safety-preserving option B (300 requirements) is 31–40.
**Status:** PARTIALLY VERIFIED — the counts are measured; requirements per ticket is an assumption with a stated band.
**Evidence class:** derivation + local-measurement
**Evidence:**
- decompose-spec SKILL.md lines 52–63 (SRC-X4-003, read 06:33:59Z);
- `gen/size.mjs`, which scripts the e/b method exactly, giving `sizing.txt`;
- G1-3 (DECISIONS Q-21);
- K6:501 and X1:789, both "weakens".
**Retrieved:** 2026-11-10T06:33:59Z–07:50:00Z
**Counter-evidence:** More merging shrinks round 1. Integration tickets the method omits would grow it.
**Implication for the spec:** Round 1 is ordered spine-first with two live gates (REQ-ARCH-1201). The size bound goes to the operator (X4-Q1), and OBS-X4-002 checks it.
**Outline delta:** CONTRADICTS OL-122's optimistic reading — T10 weakened.

<a id="f4"></a>
### F4 — The Q22-1 condition is met by a two-mode Linux helper ADR and a planned build-round live leg; no runner run is needed before O1

**Claim:** The Linux completion showed ABI 8, accepted masks, signal scoping and typed refusals through an image-provided launcher, but no scorable filesystem or TCP denial for a Node workload. A Heniochos-admitted exec-boundary helper is required, and REQ-PLAT-107/108 and REQ-SEC-109 already require one.

X4 records it as an ADR-02 amendment candidate with two declared modes:
- `full`: S1's composition of mount view, network namespace and seccomp, plus Landlock (S1:160);
- `partial`: Landlock and seccomp only, a declared partial tier (S1:259), runnable only for policies whose every dimension it enforces (Q-41, REQ-SEC-240).

X4 also gives a per-dimension table and plans LV-12 in build round 1.
**Status:** VERIFIED as a derivation over accepted evidence. The helper and every partial-mode mechanism except the measured Landlock masks are UNVERIFIED (not built).
**Evidence class:** derivation
**Evidence:**
- S1r1:503–676 (F9–F16, read 06:28:23Z);
- the S1r1 acceptance review (read 06:30Z);
- DECISIONS Q-44, 2026-11-10 addendum (read 06:27:43Z);
- L1:432–433 and S1:515–525 (re-read 07:50:24Z);
- S1:160, 259, F9 and F15 (read 07:46:17Z).
**Retrieved:** 2026-11-10T06:27:43Z–07:50:24Z
**Counter-evidence:**
- S1 F9 and F15 show production Linux enforcers relying on bwrap namespaces, with Landlock only as a weaker fallback (S1:259).
- In partial mode, Landlock cannot carve protected paths inside a granted tree. UDP and pathname sockets have no Landlock rule at ABI 8, so they rest on seccomp socket-family filtering, which is unmeasured.
- The AppArmor user-namespace restriction may make `full` unavailable on default Ubuntu hosts.
**Implication for the spec:** REQ-ARCH-1204 and -1205; FND-X4-009 sends REQ-SEC-103's wording to O1. Linux claims wait for LV-12.
**Outline delta:** EXTENDS OL-040 and OL-083 — the Linux enforcement path is decided at design level.

<a id="f5"></a>
### F5 — 66 accepted-note tier hypotheses contradict fixed rulings and are re-tiered openly

**Claim:**
- Optimizer requirements (24) move from C2 to C3 under Q22-9 A.
- Participant governance and comparability (9) move from C1 to C2 under Q22-8 A.
- The production-to-dataset loop (23) moves from C1 to C2 under Q22-9 A, through the `improve` floor.
- Ten task-contract-fabric requirements move from C0 to C1 under the fixed C0 `verify` slice.

That is 24 + 9 + 23 + 10 = 66.
**Status:** VERIFIED (each against the ruling text read)
**Evidence class:** derivation
**Evidence:** DECISIONS Q-22 (Q22-8, Q22-9); X3 §2 (`verify` "fabric C1 · 2"; `hosting` "governance C2 · 3"); `req-placement.csv` rules FIXED-Q22-9A, FIXED-Q22-8A, FLOOR and X4-MOVE. The peer's sample of 5 FIXED, 3 FLOOR and all 45 MOVE placements found them consistent with the rulings.
**Retrieved:** 2026-11-10T06:40:00Z–06:52:00Z
**Counter-evidence:** Synthesis may find some fabric pieces needed by the C0 eval path. X4 keeps four K6 C0 slices for that reason.
**Implication for the spec:** O1 adopts the re-tiers, or returns a conflict to the operator (FND-X4-004).
**Outline delta:** CORRECTS several unit tier hypotheses against meta-plan §5 rows 24, 31, 34 and 40.

<a id="f6"></a>
### F6 — 672 of 920 C0 requirements have a reviewed composed live path; 248 do not, and are routed rather than relabelled

**Claim:** A per-requirement review read every C0 requirement at its note anchor. It assigns 672 to a composed leg (real model, sandbox, ledger, scored eval), each with row-specific data or injection and a requirement-specific observable. 54 can be observed only by model-free host cells, 143 only by the real pipeline over real artifacts, and 51 by no live leg at all. The 248 non-composed rows conflict with REQ-SCOPE-300 as worded and go to O1 (FND-X4-012).
**Status:** PARTIALLY VERIFIED — the review is complete and recorded (920/920); every leg is unexecuted, and the 248 rows have no composed live path.
**Evidence class:** derivation + local-measurement
**Evidence:**
- `docs/planning/work/X4/legs/g1…g7-*.tsv`, published as `leg-decisions.csv`;
- `node docs/planning/work/X4/gen/c0-paths.mjs`, giving `c0-live-paths.csv`;
- `live-legs.csv` with its injection lists;
- the internal peer's FAIL of the earlier keyword mapping (peer report item 2), which this replaces.
**Retrieved:** 2026-11-10T07:38:58Z–07:46:07Z (review groups g1–g7)
**Counter-evidence:** A reviewed leg can still prove unable to observe its predicate once the ticket is written. Such a row must then be re-mapped, or reported NONE, rather than passed.
**Implication for the spec:** The brief's acceptance item 2 is **partial**. O4 item 3 can be audited per id, and REQ-SCOPE-300's scope needs O1's decision.
**Outline delta:** CONFIRMS OL-023 for the composed share; EXTENDS it with the routed conflict.

<a id="f7"></a>
### F7 — Round-1 live verification costs about USD 23 expected and at most about USD 146 at list price, outside Q-17

**Claim:** 484 Haiku 5.5 run-equivalents at USD 0.0464 expected and USD 0.30 ceiling per run, plus at most 3 Linux and 3 optional Windows runner jobs, give USD 22.82 expected and USD 145.89 at the ceilings.
**Status:** VERIFIED for the arithmetic over the stated prices; the costs themselves are planning numbers.
**Evidence class:** official-docs + derivation
**Evidence:** SRC-X4-002 lines 36–37 (Haiku 5.5 rows); SRC-X4-001 per-minute table; E2 §7.6 (E2:968) for the per-trial expectation; `gen/spend.mjs` → `round1-spend.csv`.
**Retrieved:** 2026-11-10T06:45:41Z (both pages)
**Counter-evidence:** Real coding cases may run longer than E2's token model. The per-run ceiling then binds, and more runs end budget-exhausted, which raises not-scorable counts rather than spend.
**Implication for the spec:** The round-1 budget is an operator decision (X4-Q2). The per-run ceiling is enforced by the budget guard (REQ-ARCH-1208).
**Outline delta:** EXTENDS OL-023 — the live plan is budgeted.

<a id="f8"></a>
### F8 — Cross-custody copy construction XC-1 is selected; content still never crosses custody until its negatives pass

**Claim:** XC-1 is a fresh target scope key with AES-256-GCM re-encryption inside one custody process (X1's single trusted copier), keyed HMAC-SHA-256 equality commitments under each scope key, and an Ed25519 manifest signed by a custody master whose public key is recorded in the StoreScope identity record, and a fail-closed reader check, all from `node:crypto`. It realizes X1's general candidate within one installation; cross-installation copies keep refusing. Its race, freeze, restore and alternate-wrap negatives are build-round-3 fixtures.
**Status:** PARTIALLY VERIFIED — the primitives are measured present; the construction's security is a design derivation, not a proof.
**Evidence class:** derivation + local-measurement
**Evidence:** X1:452–458 (read 2026-11-10T06:54Z); DECISIONS Q-48 and Q22-6; the local probe at 2026-11-10T06:56:43Z (SRC-X4-004).
**Retrieved:** 2026-11-10T06:45:34Z–07:50:24Z (first read between the 06:45:34Z and 06:56:43Z log entries; re-read 07:50:24Z)
**Counter-evidence:** No cryptographic review has been done. The keyed commitments are only as protected as their scope keys, and offline copies outlive source erasure, a cost option A states.
**Implication for the spec:** O1 records XC-1 in ADR-10 (REQ-ARCH-1206). Until OBS-X4-003 passes, metadata-only sync applies.
**Outline delta:** EXTENDS OL-077 — the copy construction is decided.

<a id="f9"></a>
### F9 — No statistical harm-monitor method is admitted; canaries stay halt-only

**Claim:** No simulation or A/A canary exists for I1's always-valid monitors, so admitting a method would convert a design into an observation. X4 states the admission criteria and places OBS-I1-002 in round 3.
**Status:** VERIFIED (absence of evidence, by reading)
**Evidence class:** derivation
**Evidence:** I1:825–834 (§6.8 alternatives); `docs/planning/reviews/2026-10-27_I2_acceptance_qualification.md:10` ("X3 method qualification and the original live-monitor observation remain open"); X3r1 Q22-9 condition.
**Retrieved:** 2026-11-10T06:45:34Z–07:50:24Z (first read between the 06:45:34Z and 06:56:43Z log entries; re-read 07:50:24Z)
**Counter-evidence:** The always-valid tests named by I1 have published guarantees, which X4 did not re-read. Admission still needs the program's own calibration under its missingness and 20-run rules.
**Implication for the spec:** REQ-ARCH-1207.
**Outline delta:** CONFIRMS the staged eval ladder's condition.

<a id="f10"></a>
### F10 — Q-51 is not needed by any C0 or C1 requirement, and 135 C0 restatements await merging

**Claim:** E2B is the only C1 remote backend under Q22-8 A. REQ-SEC-530 is C1 with an E2B-only live layer (S2:1135), and REQ-SEC-531, the local VM backend, is C2. So no C0 or C1 requirement needs a second remote account or a microVM. Separately, 135 POS and SCOPE C0 requirements restate design-unit requirements.
**Status:** VERIFIED (placement tables and S2:1135)
**Evidence class:** derivation + local-measurement
**Evidence:** DECISIONS Q-51 and Q22-8; `req-placement.csv`; S2:1135, read 07:50Z.
**Retrieved:** 2026-11-10T06:52:00Z–07:50:00Z
**Counter-evidence:** A conformance claim for another backend would need Q-51, and none is made.
**Implication for the spec:** O1 states the single-backend scope and merges the restatements, keeping ids as aliases.
**Outline delta:** CONFIRMS Q22-10's E2B-only stance.

<a id="f11"></a>
### F11 — The ladder is realistic only if round 2 is decomposed as two extend rounds

**Claim:** Round 2 (1,033 requirements, 75–103 tickets) exceeds round 1, while round 3 (31–36) and round 4 (3–4) are one round each. A realistic decomposition plans round 2 as 2a and 2b, each with a live gate.
**Status:** PARTIALLY VERIFIED (counts measured; ticket band assumed)
**Evidence class:** local-measurement + derivation
**Evidence:** `sizing.txt` (the §4.3 method per tier); decompose-spec `mode=extend` (SKILL.md line 20).
**Retrieved:** 2026-11-10T07:48:00Z
**Counter-evidence:** Q22-8 B (a smaller round 2) was not chosen, so the split is a decomposition device, not a tier change.
**Implication for the spec:** REQ-ARCH-1209; O6's prompt states the split.
**Outline delta:** EXTENDS OL-017.

<a id="f12"></a>
### F12 — Thesis T10 is weakened

**Claim:** A live-verified core is plannable first: 672 C0 requirements have composed live paths, the spend is modest and the host exists. But under the accepted designs and fixed rulings, the core is not small (F3), 248 C0 requirements have no composed live path (F6), and its Linux leg lacks enforcement evidence (F4). T10 is therefore **weakened**, neither supported nor refuted.
**Status:** VERIFIED as a derivation over F3, F4, F6 and F7
**Evidence class:** derivation
**Evidence:** F3, F4, F6 and F7; K6:501; X1:789.
**Retrieved:** 2026-11-10T07:50:24Z
**Counter-evidence:** Under X4-Q1 option B the core is 300 requirements (31–40 tickets), still not small by A4's standard but much smaller.
**Implication for the spec:** O1 records T10 as weakened with the operator's chosen bound.
**Outline delta:** OL-122 — marked weakened.

## 14. Theses

<a id="x4-theses"></a>

| Thesis | X4 mark | Basis |
|---|---|---|
| T10 a small live core is feasible first | **weakened** | F12: plannable, with 672 C0 requirements on composed live paths; but 920 C0 requirements across 21 parts (60–85 tickets), 248 without a composed live path, and Linux unproven. Option B would shrink the core to 300 (31–40 tickets) |
| T2 enforced safety by default | supported with conditions (unchanged) | fixed C0 placements; Linux default-on still unproven until LV-12 |
| T9 TS-first viable for systems layers | weakened (unchanged) | the Linux helper is an exec-boundary native executable (F4) |
| T7 library of parts | supports with a gap | LV-09 gives `model`, `budget`, `sandbox`, `ledger`, `effects`, `authority`, the keystore port and `evals` live adopters; `documents` and `strategies` have CI-run examples only (§4.1) |
| T1, T3–T6, T8 | not re-marked by X4 | X3's marks stand (FND-X3-009); X4 only places their evidence in rounds |

## Question coverage

| # | Unit question, deliverable or duty (abridged) | Answered in | Status |
|---|---|---|---|
| Q1 | Map every requirement family to C0–C4 with an acyclic DAG | §2, §3; F1, F2, F5; `family-tier-matrix.csv`, `req-placement.csv`, `dag-check.txt` | answered: 2,304 requirements placed (C0 920, C1 1,033, C2 268, C3 27, spec 56); DAG acyclic, 0 upward edges |
| Q2 | Round 1 (real model + sandbox + ledger + one eval): parts, requirements, composition, live plan, spend | §4–§6; F3, F6, F7; `live-legs.csv`, `leg-decisions.csv`, `c0-live-paths.csv`, `round1-spend.csv`, `sizing.txt` | answered; the size bound needs the operator (X4-Q1); live coverage is partial (A2) |
| Q3 | Which acceptance layers apply where; is the ladder realistic for decompose-spec sizing | §10; F11 | answered: realistic only with round 2 split, and round 1 spine-first |
| D1 | Tier-ladder note with a round-1 definition and a live-verification plan | this note | answered |
| A1 | Round 1 demonstrably small (one decompose-spec round) and live-verifiable | §4.3; F3 | **partial**: one round (60–85 tickets) and live-verifiable for its composed share, but not small (40% of requirements); option B (300 requirements, 31–40 tickets) is X4-Q1 |
| A2 | Every C0 requirement has a live verification path | §5.2; F6 | **partial**: all 920 reviewed; 672 have a composed live path; 54 host-only, 143 CI-only and 51 with no live observation are not counted as live paths and are routed to O1 (FND-X4-012) |
| — | Q22-1 Linux condition (helper ADR or live leg) | §7; F4 | answered: both; no pre-O1 runner run; X4-Q3 for the build leg |
| — | Q-54 macOS host and claim; Q-42 Windows | §5.3 | answered: macOS 14.4 arm64 named; Windows a lower tier with typed refusal; OBS-S1-003 and OBS-S1-002 open |
| — | Q-50 re-presented; separate round-1 budget; Q-51 | §6, §9; X4-Q2, X4-Q4; F10 | answered: two §Q rows; Q-51 not re-presented, with the reason |
| — | Q22-3/-4/-5/-6/-7b/-9 conditions | §8; F8, F9 | answered as planning; obligations placed |
| — | X3 §11 manifest and X3 F11; OBS-A2-004; OBS-X2-001 | §9, §11 | answered: 142/142 placed, all open |
| — | Routed rows (558 findings, 142 obligations) and 93 addressed questions | §12; `routed-dispositions.csv`, `addressed-questions-answers.csv`, proposals artifact | answered |
| OL-017 | Spec shaped for decompose-spec → orchestrate-build → implement-spec | §3, §4.3, §10; REQ-ARCH-1209, -1212 | answered |
| OL-023 | Q-19: full-vision tiered spec; round 1 live-verified; readiness blocks canonical without it | §4–§6 | answered (plan); execution is OBS-X4-001 |
| OL-050 | Non-goals confirmed or revised | §3.5 | answered: confirmed |
| OL-055 | Prior-program lessons applied | §4.2 (live-first, spine), §4.3 (small first round), §7 (adopt, std-first helper); the remaining lessons sit in placed C0 requirements | answered, without attribution |
| OL-122 | T10 marked supported, weakened or refuted | §14; F12 | answered: **weakened** |

## What I did not examine

- **Full bodies of the accepted notes** beyond their requirement sections and the anchors named here. Placements rest on requirement text excerpts and the source notes' own tier and layer fields. Disposition: O1 synthesis reads the full text; the peer request samples placements.
- **X5's note**, which was not read; and X3 beyond §2, §2.1, §3, §11 and F11. Disposition: out of scope by the dispatch (anchors only); O1 repeats the landscape delta.
- **Any execution**: no leg, runner, simulation, spike, Docker or paid call. Disposition: observation obligations OBS-X4-001 to OBS-X4-004 and the 142 routed ones, all open.
- **Requirement-to-requirement dependencies inside a part.** Disposition: decompose-spec's ordering (O6).
- **A semantic merge of the 135 POS and SCOPE restatements.** Disposition: O1 (FND-X4-010).
- **A cryptographic review of XC-1.** Disposition: OBS-X4-003 and O1's ADR-10 review.
- **The always-valid test literature and Ubuntu's AppArmor documentation**, neither re-read. Disposition: OBS-I1-002 admission criteria (round 3) and LV-12's named condition (round 1).
- **The operator's E2B plan tier and credit.** Disposition: OBS-A2-004, a round-2 precondition.
- **Unnumbered addressed items.** Disposition: scanned; none asks X4 for work (§12).
- **A composed live path for 248 C0 requirements** (54 host-only, 143 CI-only, 51 with no live observation). Disposition: routed to O1 as FND-X4-012; the requirements are not counted as live paths.
- **The tier of 162 routed findings** that name no requirement and no tiered feature. Their round falls back to the owning unit's predominant tier and is labelled in-row. Disposition: O1 confirms them during synthesis.
- **The internal peer's sample-based checks of items 1, 3–8**, which were not re-run independently after the Phase-2 fixes. Disposition: the coordinator's independent acceptance review.

## Open questions

<a id="x4-open-questions"></a>
No answer is pre-filled. Each operator row is for the coordinator to present after independent acceptance, and nothing below authorizes spend, runs, accounts or installs.

**1. Operator — proposed §Q X4-Q1: the round-1 size bound.**
- *Question:* "Round 1 (C0) as placed holds 920 requirements across 21 parts, an estimated 60–85 tickets. That is one decompose-spec round, but not small. Which bound should the decomposition use?"
- *Options:*
  - **(A)** Keep X4's placement. One round, spine-first, with a mid-round live gate (GATE-LIVE-0) after the 178-requirement spine (26–31 tickets).
  - **(B)** Smaller C0. Keep the spine plus every C0 requirement of the safety-bearing parts — `sandbox`, `egress`, `authority`, `keystore`, `budget` — so no fail-closed, custody or ceiling row leaves round 1. That is 300 requirements, 31–40 tickets. The other 620 C0 requirements move to round 2 as C0 hardening, and round 2 grows to about 1,650.
  - **(C)** Keep C0 as placed, but decompose round 1 as two extend rounds: 1a is the spine, ending at the live gate; 1b is the hardening, planned after 1a's results. This breaks the "one decompose round" target.
- *Recommendation:* **A.** It keeps every accepted contract in the core and meets the one-round target, and the early live gate gives most of C's protection.
- *Cost basis:* `sizing.txt` (the §4.3 method).
- *Consequences:*
  - A: T10 stays weakened, and the round-1 risk is size.
  - B: T10 is closer to supported. Round 1 still carries every safety part, but round 2 becomes the largest round, and the moved rows (for example ledger projections, context handles and the U1 conventions) arrive later.
  - C: honest and lower-risk, but two planning passes before the core is complete.
- *Timeliness:* O6 must state the round-1 bound in the decomposition prompt. Without an answer, O6 defaults to A, which this row makes explicit rather than silent.
- *Evidence:* F3, F12; G1-3.
- *Blocks:* O6's round-1 manifest shape; OBS-X4-002.

**2. Operator — proposed §Q X4-Q2: the round-1 live-verification budget** (outside the Q-17 cap).
- *Question:* "Fund round 1's live legs, which need Claude Haiku 5.5 calls and a few runner minutes?"
- *Options:*
  - **(A)** A build-round budget of USD 150 at list price: about USD 23 expected, USD 145.89 at the per-run ceilings, with 484 run-equivalents, a manual re-run allowance and the LV-12 and LV-14 runner jobs.
  - **(B)** L7's minimal inventory: USD 20, 54 trials. Its Linux half needs live-model Linux cells, so B requires X4-Q3 option B. Without it, B's Linux trials cannot run and B is 27 macOS trials. Every C0 requirement keeps its reviewed path, but N ≥ 5 cells and OBS-S3-003's arms stay not-scorable.
  - **(C)** Defer. Round 1 cannot exit live.
- *Recommendation:* **A**, on these conditions:
  - released per gate: GATE-LIVE-0's share first, then the rest after it passes;
  - re-runs manual and inside the allowance only;
  - a provider-side spend limit on the API key, and per-job runner timeouts, as external hard bounds (L7 §6.2), with the per-run ceiling enforced in code as well (REQ-ARCH-1208).
- *Cost basis:* SRC-X4-002 prices (2026-11-10), E2 §7.6 per-trial expectation, `round1-spend.csv`. X4's USD 0.30 per run is a full-case ceiling, while L7's USD 0.25 per smoke trial keeps L7's tighter token caps.
- *Consequences:* A closes every composed C0 cell at the planned N. B leaves timing and approval-rate claims open. C blocks round-1 exit.
- *Timeliness:* round 1's live gates are tickets in O6's manifest and need a funded HUMAN row before decomposition is executed.
- *Blocks:* OBS-X4-001.

**3. Operator — proposed §Q X4-Q3: the Linux runner leg LV-12, plus optional platform checks** (a build-round action, scoped under Q-44's rule).
- *Question:* "Approve, for build round 1, up to three GitHub-hosted ubuntu-24.04 jobs (each at most 30 minutes, about USD 0.18 at list price) that run the Linux helper matrix model-free, with no secrets, each result conditional on the run-time recorded image?"
- *Supply basis.* The 2026-11-09 platform-surface ruling is scoped to S1r1's runs and "needs its own ruling if it differs". This row differs: the adopted artifacts are now Heniochos's own helper binary and Node. Proposed terms:
  - Preinstalled runner parts are again a recorded platform surface: the image identity and each selected file's path, bytes and SHA256 are recorded at run time, and every result is conditional on the image.
  - The **Heniochos helper** is built from the round-1 tagged source in the workflow with the image toolchain (recorded as platform surface), or attached as a release-candidate artifact. Either way its SHA256 is recorded and verified before first use (REQ-PLAT-109, REQ-PLAT-224).
  - **Node** is the official archive of the round-1 Node LTS version, fetched by GET and verified against the pinned Node release keyring by `gpgv`, as in the 2026-11-09 ruling.
  - Any other adopted artifact needs Q-6/Q-47 floor clearance.
- *Branch rule.* Each run uses a new throwaway branch named `codex/x4-lv12-<n>`, pushed only by the coordinator or operator. It is never merged. Branches are never re-created or reused, and the three consumed S1r1 branches are never touched.
- *Options:*
  - **(A)** Approve as stated.
  - **(B)** A, plus one live-model Linux cell. That needs an Actions secret holding the provider key and a per-job USD cap, and it adds key exposure to a hosted runner.
  - **(C)** A, plus the optional Windows refusal check LV-14 (three jobs of 5 minutes, at most USD 0.15) and/or one hosted macOS major probe at USD 0.062 per minute.
  - **(D)** No Linux runner. Linux stays a declared unverified tier through C0, and the claim is macOS-only.
- *Recommendation:* **A**, adding LV-14 from C.
- *Consequences:* A lets C0 claim Linux, in the measured mode, if LV-12 passes. D keeps OBS-S1r1-001 open, with no Linux C0 claim.
- *Timeliness:* the Q22-1 condition is already met by the ADR, so this is needed only before the build. It is presented now so that O6 can schedule it as a HUMAN row.
- *Blocks:* the Linux C0 claim; OBS-S1r1-001, OBS-S4-003, OBS-S1-001.

**4. Operator — proposed §Q X4-Q4: Q-50 re-presented, a build-round budget for the C1 experiments.** *Scope note:* OBS-S3-003 (about USD 2 in E2 §8) is excluded here because X4-Q2 funds it in round 1. Round-2 live verification that is not an experiment (spine regression, E2B, hosted batches) is outside this row, and O6 carries it to the operator as its own round-2 budget question (§9).
- *Question:* "Fund about USD 1,000 at cheap-tier list prices for E2's C1 experiments: the S-d pilot (about USD 39), the S-d confirmatory run (about USD 394) and the §8 designs (about USD 540)? The money would be released per experiment after its pilot re-plans it, and only after round 1 exits."
- *Options:*
  - **(A)** Authorize about USD 1,000 on those terms.
  - **(B)** Cap at about USD 200 and accept a minimum detectable effect of about 15 points, or fewer comparisons.
  - **(C)** Pilots only at C1, with confirmatory experiments deferred to C2.
  - **(D)** Decide at round-2 planning, with round-1 actuals.
- *Recommendation:* **A**, conditional as stated. It is the E2 recommendation, and X4's round-2 plan places every experiment after round-1 exit.
- *Cost basis:* E2 open question 1 and §8.
- *Consequences:* A lets REQ-EVAL-235/236/250/252, OBS-K1-001 and T3's readout land in round 2. B and C leave T3's value claim untested longer. D defers O6's knowledge of whether round 2 is funded.
- *Timeliness:* OBS-E2-001 and OBS-E2-002 gate every confirmatory C1 claim, and O6 must state round 2's funded scope.
- *Precondition:* OBS-A2-004 (E2B plan tier and credit) before any E2B paid leg.
- *Blocks:* round 2's live experiment legs.

**5. O1 (synthesis).**
- Adopt or revise X4's placements and the fixed-ruling re-tiers (FND-X4-001, FND-X4-004).
- Decide REQ-SCOPE-300's scope for the 248 C0 requirements without a composed live path (FND-X4-012, options a and b).
- Confirm the 162 fallback-tier routed rows.
- Reword REQ-SEC-103 for the helper-first Linux design (FND-X4-009).
- Merge the 135 restatements (FND-X4-010).
- Record the Linux helper in ADR-02 and XC-1 in ADR-10.
- Record T10 as weakened.

**6. O6 (decomposition hand-off).**
- Carry the per-requirement placement and paths (REQ-ARCH-1212).
- Order round 1 spine-first with GATE-LIVE-0 and GATE-LIVE-1, and HUMAN rows for X4-Q2 and X4-Q3.
- Plan round 2 as two extend rounds.

**7. Coordinator.** Whether X4's tier and round columns enter `requirement-map.csv` at X4's acceptance or at O1. The register currently holds only A4's rows.

## Spec requirements emitted

These are proposed until synthesis dispositions them.

- REQ-ARCH-1200 — Every adopted requirement carries exactly one tier (C0–C3, or spec-process) and one build round (tier Cn is round n+1), with any later slice recorded. The part-slice DAG over those tiers is acyclic, and no edge points to a later tier · engineered · cross-tier · F1, F2
- REQ-ARCH-1201 — Build round 1 is ordered spine-first. The spine is the C0 requirements marked `x4_spine` (a live-executed source layer or a fixed-ruling C0 placement). They land first and close at a mid-round live gate (GATE-LIVE-0) before the remaining C0 requirements, and the round exits only at GATE-LIVE-1 · engineered → live-executed · C0 · F3
- REQ-ARCH-1202 — Every C0 requirement carries a reviewed leg decision. That is either a named live leg with its host and OS, backend, provider and model tier, row-specific data or injection, a requirement-specific pass and hold criterion, evidence class and runner, or an explicit statement that no live leg can observe it. Only composed cells count as live-executed. A hold is reported open and never as a pass, and a not-scorable cell is missing data · engineered → live-executed · C0 · F6
- REQ-ARCH-1203 — The C0 support statement claims only platforms whose live legs passed. At plan time that is macOS 14.4 arm64. Linux is a declared unverified tier until LV-12 passes on a recorded image, and Windows refuses sandboxed execution with a typed reason when no helper or MXC is present · live-executed · C0 · F4, F6
- REQ-ARCH-1204 — The C0 Linux sandbox backend is a digest-pinned, std-first Rust exec-boundary launcher, shipped as a satellite and never loaded in process, with two declared modes. In `full`, user, mount, PID, IPC and network namespaces plus a seccomp deny-list and a Landlock layer are applied where unprivileged namespaces are permitted. In `partial`, only Landlock at the recorded ABI and seccomp are applied, and this is a declared partial tier. A command runs only when the probe reports enforcement for every dimension its policy requires, otherwise it gets a typed refusal. Bubblewrap is used only as a separately probed named condition · fixture-verified → live-executed · C0 · F4
- REQ-ARCH-1205 — The Linux live leg probes the command's actual runtime under the exact policy, with that runtime's start-up reads granted or redirected. It runs every dimension cell of the X4 §7 table in each available mode, and pairs every denial with a working control and an allowed counterpart. For process inspection under an open-read policy, the counterpart is the same operation on an in-domain process. Every result binds to the run-time recorded image · live-executed · C0 · F4
- REQ-ARCH-1206 — Content crosses custody only through construction XC-1, and only after its race, freeze, restore and alternate-wrap negatives pass. XC-1 runs in one custody process: it re-encrypts under a fresh target scope key with AES-256-GCM and computes keyed HMAC-SHA-256 equality commitments under each scope key. It signs the manifest with an Ed25519 custody master whose public key is recorded in the StoreScope identity record, and it keeps a copy inventory in both scopes. A reader fails closed without a valid manifest. Copies between installations, and every copy before the negatives pass, refuse · fixture-verified · C2 (refusal from C0) · F8
- REQ-ARCH-1207 — No statistical canary rollback is offered until a declared always-valid harm-monitor method passes the false-halt, detection-delay and 20-run-minimum simulation and a live A/A canary. Until then canaries halt only, through the deterministic suspension lane · fixture-verified → live-executed · C2 · F9
- REQ-ARCH-1208 — Every round-1 live run carries an envelope cost ceiling, enforced by the budget guard before each model call (planning value USD 0.30 per full coding run on the cheap tier). The round's paid legs also run under an external provider-side spend limit and per-job runner timeouts. Re-runs are manual, and the legs run only within an operator-approved aggregate build budget outside the Q-17 research cap · fixture-verified → live-executed · C0 · F7
- REQ-ARCH-1209 — Build round 2 is decomposed as two extend rounds, 2a and 2b, each ending in its own live gate. Rounds 3 and 4 are decomposed as one round each · engineered · C1–C3 · F11
- REQ-ARCH-1210 — The public acceptance layer is reached only at an operator-approved release gate after a round's live exit. Round 1 installs and verifies parts from packed tarballs and publishes nothing · engineered → public · C0 onward · F3, F6
- REQ-ARCH-1211 — Each later round's exit gate re-runs the C0 spine legs on the same named host and fails the round on any regression · live-executed · C1–C3 · F6
- REQ-ARCH-1212 — The decomposition hand-off carries, for every requirement, its tier, build round, leg or fixture path and hold reason from X4's placement tables, and every observation obligation with its build round. No ticket marks a held requirement or an open obligation as passed · engineered · spec process · F2, F6

## Proposed register entries

The only merge input is [`X4_artifacts/current-register-proposals.md`](X4_artifacts/current-register-proposals.md), for one exact-once merge with `node docs/planning/tools/coordinator/merge.mjs`. This note carries no CSV blocks. The artifact holds:
- **sources.csv:** 5 new `SRC-X4-*` rows.
- **findings.csv:** 558 superseding rows, one per routed finding, with dispositions unchanged; plus 12 new `FND-X4-*` rows (FND-X4-012 routes the REQ-SCOPE-300 conflict).
- **observation-obligations.csv:** 142 superseding rows, all `open`, with owners moved from X4 to O6 or O1 and the prior owner kept in the landing; plus 4 new `OBS-X4-*` rows.
- **resource-log.csv:** 4 X4 rows: 0 paid model calls, 0 runner USD, `inference_usd` not-measured, and `elapsed_minutes`.
