# A1 — Inventory inputs and atomize obligations

**Stream:** A · **Kind:** research
**Researched:** 2026-10-20
**Author:** A1 worker (fresh context; dispatch agent id 7d77c65e)
**Ledger rows covered:** A1
**Allocated REQ range:** REQ-SCOPE-100 … REQ-SCOPE-199 (used 100–113)
**Pins:** Heniochos@f6c436a617abe91010ab3fc6e8f9ccf7f541b00f · SteveVitali/HarnessHarness@7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec (public branch `svitali/harnessharness-r3.11`; local copy `local-only-docs/HarnessHarness/`) · SteveVitali/coding-agent-harness-study@098da71c8dbdcaf43de2b9cf5724307573ec31d5 (public `main`; local copy `local-only-docs/coding-agent-harness-study/`) · prior programs at read-time HEADs (§1.3) · agent-skills@e981ec57d487a2c41d416672483b5a4df15b1233 · Böckeler, "Harness engineering for coding agent users" (martinfowler.com, 2026-04-02)
**Confidence overall:** high for the inventory, hashes, coverage checks and procedure, all of which were measured or tested here. Medium for the atomization and the claim register: those are judgments the coordinator merges and later units test.

Artefacts (`docs/research/A1_artifacts/`):
- `local-input-hashes.txt` — every hash in §1.
- `hash-local-inputs.sh` — reproducible, read-only, and prints opaque labels for withheld entries.
- `load-bearing-claims.csv` — 57 claims.
- `named-project-coverage.csv` — 34 rows.
- `confidentiality-sweep.sh` — the proposed sweep.
- `confidentiality-sweep-fixture-test.md` — its fixture test.

Gitignored WIP (`docs/planning/work/A1/`): items that must never be committed, namely the withheld per-file manifest, the candidate term-list extension and the fingerprint notes.

---

## 0. Answers in brief

1. **Inputs.**
   - Six kinds exist: committed program docs, two operator-owned prior-research corpora, one withheld proprietary corpus, five prior meta-plan programs, and the downstream skill contracts.
   - All are hashed below.
   - The two operator corpora that are stored "local-only" are in fact **public GitHub repositories at the pinned SHAs** (F3). Load-bearing claims drawn from them can therefore cite a public locator.
   - What is missing:
     - the verbatim founding prompt, absent by design (Q-16);
     - the landscape v0.1;
     - the full text of the eleven-system paper (P11);
     - an anchored variant term list (F15);
     - paths for two prior programs in meta-plan §13 (F6).
2. **Obligations.**
   - All 46 seeded OL ids map to at least one unit, except OL-022 (`process`, no unit). I propose O4 as its auditor.
   - Fifteen seeded ids are compound: OL-001, 002, 004, 006, 007, 014, 015, 016, 019, 020, 021, 025, 050, 053 and 055.
   - Eleven obligations are missing entirely.
   - I propose 69 child or new ids, **OL-060 … OL-128** (§3). Parents keep their rows; nothing is merged.
3. **Load-bearing claims.** The register has 57 landscape claims: 41 high, 12 medium, 4 context-only. Each names an owner and a verification method.
   - Three claims have no unit contract that asks them (cline default auto-approve, the mini-swe-agent control arm, AAIF governance).
   - Ten are only partly covered.
   - One evidence-admissibility hazard concerns closed-source internals reported from a source snapshot (F14).
4. **Confidentiality.** §5 sets out:
   - a leak-surface model;
   - worker, coordinator and O4 checklists;
   - a tested local sweep covering contents, paths, commit messages, refs and the staged diff, which fails closed and prints locations only;
   - an incident procedure.

   Two gaps need action:
   - The term list misses variant spellings and distinctive identifiers. A candidate extension catches 652 more withheld-corpus lines with zero hits in this repository. This needs an operator ruling (proposed Q-25).
   - CONVENTIONS has no evidence class for first-principles derivations (F17).

---

## 1. Input inventory (deliverable 1)

All hashes are SHA-256. The full list is in `A1_artifacts/local-input-hashes.txt`, stamped 2026-10-20T20:10:12Z. Local-only hashes were identical at 19:54:39Z and 20:09:48Z, so this unit modified nothing under `local-only-docs/`.

### 1.1 Committed inputs (Heniochos@f6c436a, working tree clean for these paths)

| Path | Role | Authority | Mode | SHA-256 (first 16) |
|---|---|---|---|---|
| `docs/brief.md` | Paraphrased founding brief (Q-16) | Obligation source for OUTLINE_TRACE; ranks with the operator instructions it paraphrases. If exact wording matters, re-ask (Q-16) | frozen | `7d978241e872528e` |
| `docs/planning/DECISIONS.md` | Operator rulings Q-1–Q-24 | ⚑ Q-16–Q-20 binding; Q-1–Q-15 working hypotheses | append-only | `566dd01a1d7e742f` |
| `docs/1_meta_plan.md` (v0.1) | Program method, gates, readiness | Binding method, below ⚑ decisions (meta-plan §2.1) | living | `f5f69eeccaa4fd14` |
| `docs/0_landscape_and_scope.md` (v0.2) | Landscape survey | Starting map, **not** an authority; every claim UNVERIFIED until re-derived (§4) | living → frozen at O1 | `17b283ceab01698e` |
| `docs/OUTLINE_TRACE.md` | Obligations (46 OL ids) | Obligation → unit → spec-anchor lineage | living → frozen at O6 | `e389f277cd417bdd` |
| `docs/planning/units.json` | 78 contracts | Only contract source | living (coordinator) | `8114ae270c5a864f` |
| `docs/research-ledger.md` | Status, §Q, change log | Only status record | living → frozen at O6 | `ac59c302f25f81bf` |
| `docs/research/CONVENTIONS.md` | Note format | Format authority | living (coordinator) | `ff9a284326745c13` |
| `docs/planning/RESUME.md`, `registers/*`, `tools/plan.mjs`, `briefs/*`, `WORK_UNITS.md` (generated) | Runbook, registers, validator, briefs | Procedure and support | per `docs/README.md` | see artefact |
| `AGENTS.md`, `.gitignore`, `.env.example` | Repo rules; ignore boundary; credential *names* only | Standing rules | living | see artefact |

### 1.2 Local-only corpus (`local-only-docs/`, gitignored, never tracked and never in history)

| Label | Files | Aggregate SHA-256 (first 16) | Pin | Public locator | Authority and boundary |
|---|---|---|---|---|---|
| `HarnessHarness` (docs 1–3, `spec/`, `research/` ledger + 216 research ADRs, `docs/adr/` 147 build ADRs, `docs/build/`, 51 crates) | 2293 | `07aed2ff60546ffa` | git `7dbf63c`, 0 dirty | `github.com/SteveVitali/HarnessHarness` @ `7dbf63c` (branch r3.11; public `main` is ahead at `a3c7772`) | Operator's own prior program. Prior-program evidence for *process and concept* lessons (meta-plan §2.1). Citable publicly at the pin. Read-only |
| `coding-agent-harness-study` (six dossiers, 350-row evidence ledger) | 27 | `3f4138fd0157eee4` | git `098da71`, 0 dirty | `github.com/SteveVitali/coding-agent-harness-study` @ `098da71` (= public `main`; snapshot tag `v1.0-snapshot-2026-08-04`) | Operator's own study. Code-level evidence **at 2026-08 pins**, stale for later releases. Citable publicly. Read-only |
| `confidentiality-terms.txt` | 1 (7 terms, no blank lines) | file `4aa559ccdab3f632` | — | none, by design | Operator-owned term list for the sweep. Never copied into tracked files. Changing it is an operator decision (Q-25) |
| `withheld-1` (the proprietary prior project's documentation; name and path withheld) | 5 | `cb05b6b179d22537` | — | none | **Context only.** Never named, pathed, quoted or cited. Two documents concern its agent platform and harness research; three concern its application domain and have low relevance. Any claim it inspires needs a public source or a derivation (OBS-004) |

Key-file hashes for the two named corpora (docs 1–3, spec, readiness, research ledger, operational readiness, build ledger, deferrals; study README, METHODOLOGY, 00/02/11/12) and sub-tree aggregates (ADR sets, spec sections, dossiers, crates) are in the artefact. Two details matter:
- Doc 3 in `HarnessHarness` is byte-identical to the copy in the operator's separate MetaHarness repository (`aad3583f…`).
- `spec/CANONICAL_SPEC.md` is **not** identical: the build repository's spec (`1e68cb1d…`, 2,537,006 B) is the later, ADR-amended version of the MetaHarness copy (`098ab3ce…`, 2,534,675 B).

### 1.3 Prior meta-plan programs (outside the repo; read-only; process lessons only)

| Program | Path | HEAD at read (2026-10-20T20:09:48Z) | Dirty entries | Key documents hashed |
|---|---|---|---|---|
| MetaHarness | `/Users/stevenvitali/MetaHarness` | `85a3960` | 1 | doc 3, `research/LEDGER.md`, `spec/CANONICAL_SPEC.md`, `spec/READINESS_REPORT.md` |
| Rhēma | `/Users/stevenvitali/Rhēma` | `59cd35b` (moved from `2a172ea` during this unit) | 0 | founding prompt, both ledgers, OUTLINE_TRACE, design spec, decomposition prompt |
| Eleutheria | `/Users/stevenvitali/Eleutheria` | `c965d6f` | 2 | research overview, canonical design spec, traceability |
| Episteme | `/Users/stevenvitali/Episteme` | `a3d05b0` | 0 | meta-plan action plan, meta-plan + ledger, canonical spec, ledger, readiness, decomposition prompt |
| Enargeia | `/Users/stevenvitali/Enargeia` | `811f97f` (moved from `b72dd30` during this unit) | 3 | meta-plan, ledger, OUTLINE_TRACE, units.json, RESUME, INPUTS.json |

Two of these programs are being actively worked on. Their pins are read-time snapshots, not frozen inputs (F6). The operator's live HarnessHarness working copy (`/Users/stevenvitali/MetaHarness-harnessharness`, `0ca04bb`, 3 dirty entries, Round 4) is also ahead of the snapshot in §1.2.

### 1.4 Downstream skill contracts (`~/agent-skills@e981ec5`, 0 dirty)

The following are hashed: `synthesize-spec` (SKILL plus the plan/run/synthesize/review/ratify modes), `build-memory` (SKILL, layout, `check-build-memory.sh`), `decompose-spec`, `orchestrate-build` (+ `drive-build.sh`) and `implement-spec`. These define the spec shape the program must hit (OL-017). The meta-plan forbids modifying them during the program (§12).

### 1.5 Authority ladder and read/write boundaries

Precedence follows meta-plan §2.1:
1. current operator instructions (with `brief.md` as their frozen paraphrase);
2. ⚑ Q-16–Q-20;
3. the meta-plan;
4. Q-1–Q-15 hypotheses;
5. accepted notes;
6. the landscape;
7. prior-program examples.

Within the evidence tiers, a pinned public prior-program repository is `prior-program` evidence. A withheld document is not evidence at all.

| Path | A1 worker | Other workers | Coordinator | Never |
|---|---|---|---|---|
| `docs/research/A1_*`, `A1_artifacts/` | write | read | accept / freeze | — |
| `docs/planning/work/A1/` (gitignored) | write | — | inspect on recovery | commit |
| ledger, registers, units.json, OUTLINE_TRACE, DECISIONS, RESUME, CONVENTIONS, meta-plan | read | read | write | worker writes |
| `brief.md` | read | read | dated addendum only | rewrite |
| `WORK_UNITS.md`, `briefs/` | read | read | regenerate | hand edits |
| `local-only-docs/**` | read | read | read (term list: operator) | modify, track, quote the withheld entry |
| prior programs, `~/agent-skills` | read | read | read | modify |
| `.env` | — | load via `--env-file` only | load | read values into any file or log |

### 1.6 What is missing

1. **Verbatim founding prompt.** Absent by design (Q-16). Traceability runs to the paraphrase; if exact wording matters, re-ask. Impact: none if Q-16 is followed.
2. **Landscape v0.1.** Not retained; only the v0.1 → v0.2 delta is summarized (landscape L5–L17). Impact: low.
3. **Full text of arXiv 2609.00006.** Owed to P11 (SRC-L0-008: abstract only).
4. **Variant-safe term list and full-surface sweep.** F15 and F16.
5. **Prior-program locations.** Meta-plan §13 gives no paths for Episteme or Eleutheria; they are recorded in §1.3 (F6).
6. **Accurate visibility labels.** sources.csv rows SRC-L0-003…007 say the corpora are "not visible to collaborators". They are public (F3).
7. **No guarantee that the snapshot is current.** The HarnessHarness snapshot trails public `main` and the operator's Round-4 work. Whether to re-pin is A4's call (OBS-008).

---

## 2. Findings

### F1 — Committed inputs are pinned and clean

**Claim:** Every committed input is tracked at Heniochos@f6c436a with the SHA-256 hashes in §1.1. The working tree is clean for those paths; the only untracked entries are wave-0 worker outputs.
**Status:** VERIFIED
**Evidence class:** operator-statement (brief); prior-program (landscape); program documents inspected and hashed locally
**Evidence:** `git ls-files | xargs shasum -a 256` at f6c436a (`A1_artifacts/local-input-hashes.txt`); `git status --porcelain` showed only `?? docs/research/A1_artifacts/`, `A2_artifacts/` and `A4_prior_program_lessons.md`.
**Retrieved:** 2026-10-20T20:10:12Z
**Counter-evidence:** The coordinator committed f6c436a during this unit, after the brief was generated against 24af3c2. The input files are unchanged between the two commits (same blobs except dispatch/ledger/briefs).
**Implication for the spec:** O1 cites these pins. O4 re-hashes and explains any drift.
**Outline delta:** CONFIRMS meta-plan §12 ("inputs identified by SHA-256 in the A1 inventory").

### F2 — The local-only corpus is intact and was not modified

**Claim:** `local-only-docs/` holds three named entries and one withheld entry. Their aggregate hashes were identical before and after this unit. The directory is untracked and has never appeared in history.
**Status:** VERIFIED
**Evidence class:** measured (local integrity check)
**Evidence:**
- `hash-local-inputs.sh --key`: run 1 at 19:54:39Z and run 2 at 20:09:48Z; `diff` of the two runs was empty.
- `git ls-files local-only-docs | wc -l` = 0; `git log --all -- local-only-docs` is empty; `git check-ignore` matches `.gitignore:1`.
- Both named corpora are git-clean (0 dirty).
**Retrieved:** 2026-10-20T20:09:48Z
**Counter-evidence:** The withheld entry is not a git repository, so only its content hash protects it. That hash covers every file except `.DS_Store`.
**Implication for the spec:** None directly. Readiness item 9 gains a reproducible integrity check (OBS-007).
**Outline delta:** CONFIRMS meta-plan §12; EXTENDS OL-015 with an integrity procedure.

### F3 — The two operator corpora are public repositories at the pinned SHAs

**Claim:** `HarnessHarness@7dbf63c` and `coding-agent-harness-study@098da71` both exist on public GitHub. The local copies are snapshots of public commits, not private material.
**Status:** VERIFIED
**Evidence class:** official-docs (GitHub pages fetched) plus `git ls-remote`
**Evidence:**
- `git ls-remote https://github.com/SteveVitali/coding-agent-harness-study.git` → `HEAD`/`main` = `098da71…`, and tag `v1.0-snapshot-2026-08-04^{}` = `7a2bcee…`.
- `git ls-remote https://github.com/SteveVitali/HarnessHarness.git` → `refs/heads/svitali/harnessharness-r3.11` = `7dbf63c…` and `main` = `a3c7772…`.
- Both GitHub pages render as **Public**.
- The Heniochos remote (`github.com/SteveVitali/Heniochos`) returned 404 to an anonymous fetch, so it is private or not visible.
**Retrieved:** 2026-10-20T20:01:27Z
**Counter-evidence:** Public visibility is the operator's choice and could change. The pin, not the URL, is the citation.
**Implication for the spec:** Claims drawn from these corpora satisfy CONVENTIONS rule 3 by citing `owner/repo@sha:path#L…`. OBS-004 narrows to the withheld corpus alone. Note that the study's claims about *third-party* code still date from 2026-08.
**Outline delta:** CORRECTS sources.csv SRC-L0-003…007 (limitation "not visible to collaborators"). EXTENDS OL-014 and OBS-004.

### F4 — The prior-program honesty ceiling is confirmed, with two nuances

**Claim:** At the pinned snapshot, the prior program's capability account (end of Round 3) records `fixture-verified` as the ceiling, a ~2.5 MB spec and a 51-crate workspace. Two nuances: there is a distinct `foreign-run-verified` class below the ceiling, and Round 4 has begun after the snapshot.
**Status:** VERIFIED
**Evidence class:** prior-program (public repo)
**Evidence:**
- `SteveVitali/HarnessHarness@7dbf63c:docs/build/OPERATIONAL_READINESS.md#L1-L30`: R3.10, 2026-10-16; "the verified ceiling across the stack stays `fixture-verified`"; foreign-run-verified class.
- `spec/CANONICAL_SPEC.md`: 2,537,006 B.
- `AGENTS.md`: 51-crate workspace.
- The HEAD commit subject names an "R4.0 boundary".
**Retrieved:** 2026-10-20T20:01:27Z
**Counter-evidence:** None found. The Round-4 work may lift the ceiling later; it is outside the pinned snapshot.
**Implication for the spec:** The landscape's warning stands (T10, X4 sizing). A4 should cite the public pin, not the local path.
**Outline delta:** CONFIRMS landscape §1 item 9 and §3.4.

### F5 — The 2026-08 study is pinned, public and self-declared stale

**Claim:** The coding-agent-harness study has a 2026-08-04 snapshot (one later punctuation-only commit). It covers opencode, goose, OpenHands app+SDK, pi-mono, mini-swe-agent and cline, and it warns that its findings may already be stale upstream.
**Status:** VERIFIED
**Evidence class:** prior-program (public repo)
**Evidence:** the public README fetched from `github.com/SteveVitali/coding-agent-harness-study` ("Snapshot date: 2026-08-04", "Staleness warning", six subjects, "350-row evidence ledger"); local `git log -1` = 2026-09-09 "docs: fix punctuation…".
**Retrieved:** 2026-10-20T20:01:27Z
**Counter-evidence:** none
**Implication for the spec:** A4's stale-claim list and P11's refresh are the only route for study claims into requirements. Four brief-named harnesses depend on this route (F11).
**Outline delta:** CONFIRMS landscape §0 (snapshot 2026-08-04).

### F6 — Prior meta-plan programs are located but still moving

**Claim:** All five named prior programs (MetaHarness, Rhēma, Eleutheria, Episteme, Enargeia) exist locally with pinnable HEADs. Two of them moved during this unit, and three have uncommitted changes.
**Status:** VERIFIED
**Evidence class:** prior-program
**Evidence:**
- `git rev-parse HEAD` / `status --porcelain` at 20:09:48Z (§1.3).
- Rhēma was `2a172ea` at ~19:58Z and `59cd35b` at 20:09Z; Enargeia was `b72dd30` and then `811f97f`.
- Meta-plan §13 (L419–L421) gives paths for Enargeia and Rhēma only.
- A term-and-variant sweep of the five programs' `docs/**/*.md` found two ordinary-English matches and no reference to the withheld project.
**Retrieved:** 2026-10-20T20:09:48Z
**Counter-evidence:** none
**Implication for the spec:** None on technology (they are process inspiration only). A4 cites the HEAD it read, and lessons drawn from moving programs are dated.
**Outline delta:** EXTENDS meta-plan §13 (paths for Episteme and Eleutheria; pins).

### F7 — Downstream skill contracts have drifted since the most recent prior inventory

**Claim:** `build-memory/scripts/check-build-memory.sh` now hashes to `8721711a…` (82,229 B). The previous program's input inventory, dated 2026-10-14, recorded `8536d2f6…` (81,348 B). Other skill files match.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** local hashes (artefact); `Enargeia/docs/planning/INPUTS.json`.
**Retrieved:** 2026-10-20T20:10:12Z
**Counter-evidence:** none
**Implication for the spec:** O6 must reconcile the hand-off against the skill versions current at O6, not those recorded here.
**Outline delta:** CONFIRMS meta-plan §11 (O6 "reconciled against current skill defaults").

### F8 — Seed trace coverage is complete except OL-022

**Claim:** All 46 seeded OL ids are referenced by at least one unit, and the trace's units column equals the `units.json` back-references. The one exception is OL-022, a `process` obligation referenced by no unit.
**Status:** VERIFIED
**Evidence class:** program documents (scripted comparison)
**Evidence:** Node comparison of `OUTLINE_TRACE.md` rows against `units.json` `outline_ids`: 46 rows, 0 mismatches, no-unit = `OL-022(process)`. `plan.mjs check`: 0 violations, 0 warnings.
**Retrieved:** 2026-10-20T20:11:46Z
**Counter-evidence:** `plan.mjs` deliberately skips `process` ids, so the check passes either way.
**Implication for the spec:** Record O4 as OL-022's auditing unit. Q-18 discipline then has a named verifier.
**Outline delta:** CONFIRMS the OUTLINE_TRACE seed; EXTENDS OL-022.

### F9 — Fifteen seeded obligations are compound

**Claim:** Fifteen seed ids bundle several independently testable legs, often with different owners or tiers: OL-001, 002, 004, 006, 007, 014, 015, 016, 019, 020, 021, 025, 050, 053 and 055.
**Status:** VERIFIED (by reading each row against its source anchor)
**Evidence class:** operator-statement (brief, DECISIONS); prior-program (landscape)
**Evidence:** examples of what each bundles:
- OL-007 joins evaluation (scope row 13, C0) with experimentation (row 17, C1).
- OL-006 joins tracing (C1) with cost accounting (C0, row 3).
- OL-025 bundles 15 hypotheses with distinct testing units (ledger §Q).
- OL-053 bundles seven protocols across client and server roles.
- OL-055 bundles ten lessons.
- OL-015 covers documents now *and* code later.

Full list in §3.2.
**Retrieved:** 2026-10-20T20:11:46Z
**Counter-evidence:** Splitting adds bookkeeping. Some splits (OL-016, OL-019) are close calls; I kept those to one child each.
**Implication for the spec:** O4 item 2 ("compound requirements keep all their legs") applies to obligations too. Each child is discharged separately, and a parent is discharged only when all its children are.
**Outline delta:** EXTENDS OUTLINE_TRACE (children OL-060 … OL-120).

### F10 — Eleven obligations are missing from the seed

**Claim:** Eleven obligations with explicit source anchors have no OL id:
- brief §2.4 "entirely separate";
- brief §2.5 two-pass structure;
- Q-17 "excluded from the build";
- Q-24 credentials;
- landscape §0 re-verification rule;
- theses T9 and T10;
- landscape §3.1 engine/UI seam;
- landscape §1 item 6 interop;
- landscape §3.4 carry-overs (typed refusal; durable-before-visible; one schema source);
- the import of existing user setups that K5 asks about.

**Status:** VERIFIED
**Evidence class:** operator-statement; prior-program
**Evidence:**
- `docs/brief.md#L29` (§2.4: "entirely separate … no connection") and `#L30-L32` (§2.5).
- DECISIONS Q-17 option text ("excluded from the build"); Q-24 ("never written to any committed file").
- Landscape L26, L139, L43, L180.
- Ledger §0 T9/T10 (L41–L42) against OL-030…037, which cover only H1–H8.
- `units.json#L840` (K5 migration question).
**Retrieved:** 2026-10-20T20:11:46Z
**Counter-evidence:** Some of these are partly implied by existing ids (OL-012 for T9; OL-023 for T10). They are still separately testable verdicts (O4 item 7).
**Implication for the spec:** Each becomes an OL id (OL-072 … OL-080, OL-118 … OL-124, OL-127).
**Outline delta:** EXTENDS OUTLINE_TRACE.

### F11 — Four brief-named harnesses and one framework lack a contract owner

**Claim:** No unit contract names cline or mini-swe-agent. The Zed agent appears only as an editor host (H2, inside Helix in P8). OpenHands appears only as Agent Canvas (P8) and an event store (R1). DSPy appears only as an optimizer (I2), with no stance asked. Several landscape-listed projects (AutoGen/AG2, smolagents, Agno, Crush, Aider and others) have no unit at all.
**Status:** VERIFIED
**Evidence class:** program documents (keyword scan of titles, questions, deliverables and acceptance in `units.json`)
**Evidence:** the scan returned `cline: none` and `mini-swe-agent: none`. The full matrix is in `A1_artifacts/named-project-coverage.csv`.
**Retrieved:** 2026-10-20T20:11:46Z
**Counter-evidence:** P11's title includes "refresh the 2026-08 study", and that study covers cline, mini-swe-agent, OpenHands and goose (F5). Coverage therefore exists by implication, but nothing in P11's questions or acceptance would catch its omission.
**Implication for the spec:** Amend P11 (cline, mini-swe-agent, OpenHands app+SDK, goose broker role), E3 (mini-swe-agent control arm), H2 or P8 (the native Zed agent) and P10 (DSPy, AutoGen/AG2, smolagents, Agno). The spec gets a named-project disposition appendix (REQ-SCOPE-101).
**Outline delta:** EXTENDS OL-001 and OL-002 (OL-060, OL-061, OL-062).

### F12 — Discovered ecosystem gaps (the brief's "whatever else")

**Claim:** No unit asks about the following:
- retention, erasure or PII in captured run content;
- local or self-hosted model runtimes;
- voice, realtime or multimodal agents;
- accessibility of the surfaces.

The first two are consequential: the first because an append-only ledger with content capture collides with erasure, the second because of the Q-5 local-first posture.
**Status:** VERIFIED (absence in contracts); the design consequences are UNVERIFIED
**Evidence class:** program documents (keyword scan)
**Evidence:**
- Scan: `retention/erasure/GDPR/privacy/PII: none`; `Ollama/llama.cpp/vLLM: none`; `voice/realtime/multimodal: none`; `accessibility: none`.
- Nearest coverage: R2 asks "redaction, encryption at rest and schema evolution" (`units.json#L985`); T1 asks "redaction, sampling and content upload" (`#L1626`); K4's spike uses cloud providers and a router only.
**Retrieved:** 2026-10-20T20:11:46Z
**Counter-evidence:** Redaction (R2, T1) partly covers PII in exports. Voice and accessibility may be legitimate non-goals for spec 1; P12 should decide, not A1.
**Implication for the spec:**
- R2, T1, E5 and L6 settle a content-retention and erasure model compatible with append-only integrity (e.g. content blobs keyed separately from envelopes).
- K4 and L5 settle local model endpoints.
- P12 screens the rest.
**Outline delta:** EXTENDS OL-011 (OL-125, OL-126, OL-128).

### F13 — The landscape's load-bearing claims are registered with owners

**Claim:** The landscape v0.2 carries 57 distinct claims that feed G1, G2, C0 contracts or ADR candidates. Each is in `A1_artifacts/load-bearing-claims.csv` with an owner and a verification method:
- 41 high, 12 medium, 4 context-only;
- 3 without any covering unit question (LB-20 AAIF, LB-25 cline auto-approve, LB-47 mini-swe-agent control arm);
- 10 partially covered.
**Status:** VERIFIED (that the register is complete against landscape §§1–5 as read); the claims themselves are UNVERIFIED
**Evidence class:** prior-program (landscape)
**Evidence:** landscape@17b283ce L33–L290, read in full; per-claim anchors in the CSV.
**Retrieved:** 2026-10-20T20:11:36Z
**Counter-evidence:** "Load-bearing" is a judgment. I erred toward inclusion: everything that a unit's acceptance, a gate or a C0 row could rest on is included.
**Implication for the spec:** No requirement may rest on a landscape claim. It must cite the owning unit's verification (OL-075). The landscape's own matrix (§4) is replaced wholesale by P12.
**Outline delta:** EXTENDS landscape §0 ("every claim is a hypothesis"), as OL-075.

### F14 — Paper-reported internals of a closed product are an admissibility hazard

**Claim:** The landscape says a March 2026 Claude Code source snapshot was audited in arXiv 2609.00006. CONVENTIONS §4 makes circulated source snapshots inadmissible. Any Claude Code internals claim taken from that paper must therefore be treated as secondary `paper` evidence about a docs-only product, and must never carry adapter or kernel design weight.
**Status:** VERIFIED (that the two texts conflict); the paper's content is UNVERIFIED (P11)
**Evidence class:** prior-program; specification (CONVENTIONS)
**Evidence:** landscape L83 ("a March 2026 snapshot was audited in arXiv 2609.00006"); `CONVENTIONS.md` §4 L59 ("a circulated source snapshot is not an admissible source").
**Retrieved:** 2026-10-20T20:11:36Z
**Counter-evidence:** The paper may describe its Claude Code evidence differently (e.g. as public artefacts). P11 reads the full text and states it.
**Implication for the spec:** P11 and P6 acceptance state the rule. H1's Claude adapter rests on official docs and its own spike only.
**Outline delta:** CORRECTS landscape §2.1 (Claude Code row) as an evidence-use rule.

### F15 — The term list misses variant spellings and distinctive identifiers

**Claim:** The current 7-term list matches only literal spaced, hyphenated or underscored forms. The withheld corpus also uses concatenated and camel-case forms of the project's name and many distinctive class, environment-variable, tool and document identifiers. An anchored candidate extension (43 patterns, kept in gitignored WIP) behaves as follows:
- it matches 652 withheld-corpus lines that the current list misses;
- it matches **0** files in this repository (tracked and untracked);
- it matches **0** files in the two public corpora.

Looser variants of generic words produced false positives in other prior-program documents and were excluded.
**Status:** VERIFIED
**Evidence class:** measured (local scans; counts only)
**Evidence:** `grep -icf` over the withheld corpus after excluding current-list lines → 652; `git ls-files | xargs grep -ilf` → 0; `grep -rilf` over both public corpora → 0; extended sweep run → `clean (50 terms …)`. Two generic-phrase hits in Rhēma and Episteme documents were checked: ordinary English, unrelated.
**Retrieved:** 2026-10-20T20:06Z (scan run; stamped in the fixture sheet at 20:08:54Z)
**Counter-evidence:** No substring list catches paraphrase. The reading audit (§5.4 R1–R4) remains necessary.
**Implication for the spec:** The operator rules on adopting the extension (proposed Q-25). Until then, the coordinator runs the WIP extension in addition at acceptance time.
**Outline delta:** EXTENDS OL-015.

### F16 — The documented sweep covers only tracked contents and cannot run in hosted CI

**Claim:** The AGENTS.md sweep greps the contents of tracked files only. It misses:
- untracked notes awaiting commit;
- file paths;
- commit messages;
- branch and tag names;
- staged diffs.

It also cannot run in hosted CI without publishing the gitignored list. The repository has a GitHub remote and is intended to be open source, so any leak in history becomes public and is expensive to remove, given append-only history and no force-push without the operator. A local, fail-closed, location-only sweep closes all of these gaps.
**Status:** VERIFIED
**Evidence class:** measured (fixture test)
**Evidence:**
- AGENTS.md command, read.
- `git remote -v` → `origin https://github.com/SteveVitali/Heniochos.git`; `git status` "ahead of 'origin/main' by 1 commit".
- `confidentiality-sweep.sh` fixture tests T1–T6 (all as expected) and the live run on f6c436a → clean (`A1_artifacts/confidentiality-sweep-fixture-test.md`).
- `.git/hooks` holds no active hook.
**Retrieved:** 2026-10-20T20:08:54Z
**Counter-evidence:** `git rev-list --all` does not see unreachable objects. Those are not pushed, so the gap does not matter.
**Implication for the spec:**
- Coordinator acceptance and O4 use the full-surface sweep, before every commit and push.
- The build inherits the rule as a local pre-commit/pre-push check, never as a CI job (REQ-SCOPE-103, REQ-SCOPE-112).
**Outline delta:** EXTENDS OL-015 and OL-073.

### F17 — CONVENTIONS has no evidence class for a first-principles derivation

**Claim:** CONVENTIONS rule 3 requires that a load-bearing claim inspired by local-only material carry "a public source or first-principles derivation", yet none of the eight evidence classes names a derivation. Withheld-origin lessons can use neither `prior-program` (no admissible locator) nor silence.
**Status:** VERIFIED
**Evidence class:** specification (CONVENTIONS)
**Evidence:** `CONVENTIONS.md` §2, the evidence-class list; §7 rule 3.
**Retrieved:** 2026-10-20T20:11:36Z
**Counter-evidence:** A derivation could be smuggled in as `paper` or `official-docs` when an argument is supported by literature, but that conflates the classes.
**Implication for the spec:** Add the class `derivation` (an argument written in the note, reviewable on its own terms). Also add the rule that withheld-origin claims never record their origin, even as "prior work". A2 or the coordinator owns the CONVENTIONS amendment.
**Outline delta:** EXTENDS OBS-004 and OL-071.

### F18 — "Verbatim" wording conflicts with Q-16

**Claim:** Three places imply that operator words are recorded verbatim, contrary to Q-16, which allows only selected-option text or a paraphrase:
- O5's deliverable "Recorded verbatim decisions";
- landscape L296 "Verbatim answers … live in DECISIONS.md";
- ledger L46 "Exact words … DECISIONS.md".
**Status:** VERIFIED
**Evidence class:** operator-statement (Q-16) vs program documents
**Evidence:** `units.json#L2800`; landscape L296; ledger L46; DECISIONS recording convention ("Free-text operator messages are paraphrased, not quoted").
**Retrieved:** 2026-10-20T20:11:36Z
**Counter-evidence:** "Verbatim" may be intended to mean the option text as selected, which is agent-authored. The ambiguity alone is enough to risk a breach at O5.
**Implication for the spec:** Amend O5's deliverable to "decisions recorded per the DECISIONS.md convention". Fix the two wordings at their next edit (OL-078, REQ-SCOPE-113).
**Outline delta:** CORRECTS units.json O5; CORRECTS landscape §6 L296 (wording).

### F19 — One landscape phrase fingerprints withheld vocabulary

**Claim:** One phrase in landscape §3.3 reuses capitalised vocabulary that coincides with distinctive usage in the withheld corpus. The phrase is not a name, path or quotation, but it is a fingerprint, and §3.3's lesson list mirrors that corpus's structure.
**Status:** VERIFIED (details only in the gitignored WIP file `fingerprint-notes.LOCAL-ONLY.md`)
**Evidence class:** measured (comparison by reading)
**Evidence:** WIP notes, with the line reference and the recommended neutral wording.
**Retrieved:** 2026-10-20T20:11:36Z
**Counter-evidence:** The vocabulary is ordinary English, and the "guides/sensors" framing is public (Böckeler, martinfowler.com, 2026-04-02, fetched 2026-10-20T20:09Z: guides = feedforward controls, sensors = feedback controls).
**Implication for the spec:**
- Owners restate the §3.3 lessons in Heniochos vocabulary with public or derivation support.
- The next landscape revision lower-cases the phrase.
- The O2 confidentiality lens checks for structural echoes.
**Outline delta:** EXTENDS OL-015 and OL-111 … OL-117.

---

## 3. Obligation atomization (deliverable 2)

### 3.1 Seed check

- 46 seeded ids; every one maps to at least one unit except OL-022 (`process`) (F8).
- **Proposal:** add `O4` to OL-022's units column; its status stays `process`.

### 3.2 Compound seed ids and their children

| Parent | Legs | Children |
|---|---|---|
| OL-001 | named harnesses; "others on the market" | OL-060, OL-062 |
| OL-002 | named frameworks | OL-061 |
| OL-004 | one repository; whole lifecycle | OL-063, OL-064 |
| OL-006 | tracing; accounting/monitoring (different tiers) | OL-065, OL-066 |
| OL-007 | evaluation (C0); experimentation (C1) | OL-067, OL-068 |
| OL-014 | HarnessHarness; study; withheld docs | OL-069, OL-070, OL-071 |
| OL-015 | documents now; build artefacts later | OL-071, OL-073 |
| OL-016 | ledger rigour; completeness for an implementer | OL-076 |
| OL-019 | gate-readout form | OL-077 |
| OL-020 | no verbatim; recording convention; re-ask | OL-078 |
| OL-021 | cap/logging/approval; spikes excluded from build | OL-079 |
| OL-025 | Q-1 … Q-15 | OL-081 … OL-095 |
| OL-050 | six non-goals; RL-export positive leg | OL-104 … OL-110 |
| OL-053 | seven protocols across roles | OL-096 … OL-103 |
| OL-055 | ten §3.3 lessons; §3.4 carry-overs | OL-111 … OL-120 (live-first and small round → OL-023/OL-122; adopt-not-rebuild → OL-086, OL-110) |

**Trace convention proposed:**
- Children name their parent in the source column.
- A parent is discharged only when every child is discharged or de-scoped.
- Parents are never edited away.
- `plan.mjs` parses only columns 1, 2 and 5, so the convention is compatible with it.

### 3.3 Proposed OUTLINE_TRACE rows (append-only; paste-ready)

The units listed include some that do not yet carry the id in `units.json`. The coordinator adds those `outline_ids` (contract amendments in §6).

| OL id | obligation | source | units | status | spec anchor |
|---|---|---|---|---|---|
| OL-060 | Every harness named in the brief has an owning audit or screen and a recorded compete/integrate/host verdict (coverage: A1_artifacts/named-project-coverage.csv) | brief §1 (child of OL-001) | P2, P3, P4, P5, P6, P8, P9, P11, E3, H2, P12 | open | |
| OL-061 | Every framework named in the brief has an owning screen and a compete/integrate/ignore stance | brief §1 (child of OL-002) | P1, P5, P8, P10, I2, P12 | open | |
| OL-062 | Projects found beyond the brief's lists are kept in a discovered-project register, each with a disposition and reason | brief §1, §2.2 (child of OL-001, OL-013) | A2, P12, X5 | open | |
| OL-063 | All parts live in one open-source repository, independently packaged | brief §1 (child of OL-004) | U1, L1, L4 | open | |
| OL-064 | The ecosystem covers the agent lifecycle end to end (build, run, observe, evaluate, improve, deploy), shown by worked examples and scenario walks | brief §1 (child of OL-004) | X2, X3, U6 | open | |
| OL-065 | Tracing: ledger-derived spans, OTel export and a local viewer | brief §1 item 2 (child of OL-006) | T1, T2 | open | |
| OL-066 | Observability beyond traces: cost, latency and token accounting, budgets and live run monitoring | brief §1 item 2 (child of OL-006) | T3, U3 | open | |
| OL-067 | Evaluation: datasets, scorers, benchmark import, eval integrity and production-to-dataset | brief §1 item 3 (child of OL-007) | E1, E3, E4, E5 | open | |
| OL-068 | Experimentation: factorial experiments, statistics and governed promotion | brief §1 item 3 (child of OL-007) | E2, I1, I2 | open | |
| OL-069 | Use the HarnessHarness research and documents for context; port concepts only on evidence (Q-7) | brief §2.3 (child of OL-014) | A4 | open | |
| OL-070 | Use the coding-agent-harness study for context, treat it as stale, and refresh whatever the spec relies on | brief §2.3 (child of OL-014) | A4, P11 | open | |
| OL-071 | Use the proprietary prior project's platform and harness documents only for architectural context and comparative research, yielding generic unattributed lessons with public or derivation support | brief §2.3–2.4 (child of OL-014, OL-015) | A4 | open | |
| OL-072 | Heniochos is entirely separate from the proprietary prior project: no code, data, schema, constant, naming or affiliation carried over | brief §2.4 | A4, O2, O4 | open | |
| OL-073 | The confidentiality invariant binds the build: tickets, code, tests, fixtures, commit messages, branch names and PR bodies never reference the proprietary prior project | brief §2.4 (child of OL-015) | L7, O6 | open | |
| OL-074 | Two-pass pre-planning: a first-pass landscape for operator review, then a second pass that augments it, raises open items interactively and drafts the meta-plan | brief §2.5 | A1 | process | |
| OL-075 | Every load-bearing landscape claim is re-verified from source by a named unit before it shapes a requirement (register: A1_artifacts/load-bearing-claims.csv) | landscape §0; meta-plan §0 | A1, P12, X5, O4 | open | |
| OL-076 | The program yields what a fresh implementation agent needs per requirement: what, why, evidence, composition, standalone adoption, tier/round and verification | brief §2.6; meta-plan §1 (child of OL-016) | O1, O4 | open | |
| OL-077 | Gate readouts ask bounded questions, each with a recommendation, alternatives, consequences and timely evidence, and never pre-fill answers | brief §3; meta-plan §2.6 (child of OL-019) | P12, X3, O5 | open | |
| OL-078 | Operator wording is never reconstructed; decisions are recorded as selected option text or paraphrase, including at ratification; the coordinator re-asks when exact words matter | DECISIONS Q-16 (child of OL-020) | O4, O5 | open | |
| OL-079 | Spikes are throwaway and excluded from the build: never imported, never a workspace member, deletable without loss | DECISIONS Q-17 (child of OL-021) | A2, L7, O6 | open | |
| OL-080 | Credentials never enter tracked files or logs; registers record provided: yes/no only | DECISIONS Q-24 | A2, L7, O4 | open | |
| OL-081 | Q-1 persona hypothesis tested; confirmed or revised at ratification | DECISIONS Q-1 (child of OL-025) | P12, O5 | open | |
| OL-082 | Q-2 framing hypothesis tested; confirmed or revised | DECISIONS Q-2 (child of OL-025) | P12, O5 | open | |
| OL-083 | Q-3 language-posture hypothesis tested; confirmed or revised | DECISIONS Q-3 (child of OL-025) | S1, L1, L2, E3, X3, O5 | open | |
| OL-084 | Q-4 product-and-library hypothesis tested; confirmed or revised | DECISIONS Q-4 (child of OL-025) | P12, U2, O5 | open | |
| OL-085 | Q-5 deployment-posture hypothesis tested; confirmed or revised | DECISIONS Q-5 (child of OL-025) | L5, O5 | open | |
| OL-086 | Q-6 dependency-posture hypothesis tested; confirmed or revised | DECISIONS Q-6 (child of OL-025) | L3, O5 | open | |
| OL-087 | Q-7 HarnessHarness-relationship hypothesis tested; confirmed or revised | DECISIONS Q-7 (child of OL-025) | A4, O5 | open | |
| OL-088 | Q-8 durable-execution hypothesis tested; confirmed or revised | DECISIONS Q-8 (child of OL-025) | R6, X3, O5 | open | |
| OL-089 | Q-9 trace/eval-storage hypothesis tested; confirmed or revised | DECISIONS Q-9 (child of OL-025) | T1, X3, O5 | open | |
| OL-090 | Q-10 hosting-priority hypothesis tested; confirmed or revised | DECISIONS Q-10 (child of OL-025) | P12, H1, O5 | open | |
| OL-091 | Q-11 licence hypothesis tested; confirmed or revised | DECISIONS Q-11 (child of OL-025) | L4, O5 | open | |
| OL-092 | Q-12 reference-agent-breadth hypothesis tested; confirmed or revised | DECISIONS Q-12 (child of OL-025) | P12, O5 | open | |
| OL-093 | Q-13 visual-builder hypothesis tested; confirmed or revised | DECISIONS Q-13 (child of OL-025) | P12, K7, O5 | open | |
| OL-094 | Q-14 tenancy/auth hypothesis tested; confirmed or revised | DECISIONS Q-14 (child of OL-025) | L6, O5 | open | |
| OL-095 | Q-15 name hypothesis tested (npm, GitHub, trademark); confirmed or revised | DECISIONS Q-15 (child of OL-025) | L4, O5 | open | |
| OL-096 | MCP 2026-07-28 client (stateless core, Tasks extension) with version negotiation | landscape §1 item 7, §5.4 (child of OL-053) | A2, K3 | open | |
| OL-097 | MCP server exposing Heniochos capabilities | landscape §5.4 (child of OL-053) | H2 | open | |
| OL-098 | ACP v2 client role for hosting participants | landscape §1 item 7, §5.4 (child of OL-053) | A2, H1 | open | |
| OL-099 | ACP v2 agent role and ACP Registry distribution | landscape §5.4 (child of OL-053) | H2, U2 | open | |
| OL-100 | A2A interoperation | landscape §5.4 (child of OL-053) | W4, H2 | open | |
| OL-101 | AG-UI 1.0 (with A2UI) as the agent–UI wire | landscape §1 item 7 (child of OL-053) | A2, U3 | open | |
| OL-102 | AGENTS.md and Agent Skills conformance, stated per field | landscape §1 item 7 (child of OL-053) | A2, K5 | open | |
| OL-103 | OTel GenAI export pinned to a semconv revision | landscape §1 item 7 (child of OL-053) | A2, T1 | open | |
| OL-104 | Non-goal: model training or fine-tuning | landscape §5.3 (child of OL-050) | E3, P12 | open | |
| OL-105 | In scope: RL-rollout export in a benchmark-harness-compatible format | landscape §5.3 (child of OL-050) | E3 | open | |
| OL-106 | Non-goal for spec 1: a low-code visual builder; definitions stay declarative | landscape §5.3; Q-13 (child of OL-050) | P10, K7, P12 | open | |
| OL-107 | Non-goal: an enterprise search/RAG index; retrieval systems integrate as tools or context | landscape §5.3 (child of OL-050) | P10, K5 | open | |
| OL-108 | Non-goal for spec 1: hosted SaaS; self-hostable and local-first | landscape §5.3; Q-5 (child of OL-050) | L5, P12 | open | |
| OL-109 | Non-goal: a new editor; editors are reached through ACP | landscape §5.3 (child of OL-050) | H2 | open | |
| OL-110 | Non-goal: reimplementing durable engines, analytical stores or microVMs; own the contracts and the ledger, adapt engines | landscape §5.3 (child of OL-050) | R6, R2, S2, X3 | open | |
| OL-111 | Deterministic outer loops: the stochastic step is innermost and bounded; scheduling, admission, gating and acceptance are deterministic with typed exits (public or derivation support required) | landscape §3.3 (child of OL-055) | K1, W2, W3 | open | |
| OL-112 | Delivery semantics: lease fencing, heartbeats, idempotency keys, checkpoint before side effect, cancellation re-checked at each wave (public or derivation support required) | landscape §3.3 (child of OL-055) | R3, R4 | open | |
| OL-113 | Evaluation correctness: unscorable is missing data; no single-sample promotion or rollback; concurrent incumbent arms, replicates, stratified permutation tests, holdouts and a four-outcome verdict (public or derivation support required) | landscape §3.3 (child of OL-055) | E2, I1 | open | |
| OL-114 | Every declared knob has an effect test; inert knobs are rejected (public or derivation support required) | landscape §3.3 (child of OL-055) | K7, E2, L7 | open | |
| OL-115 | Off-context artefacts use explicit, durable, resume-safe handles (public or derivation support required) | landscape §3.3 (child of OL-055) | K2, R4 | open | |
| OL-116 | Typed validation at the agent–computer interface: validate, then repair, then strict (public or derivation support required) | landscape §3.3 (child of OL-055) | K3 | open | |
| OL-117 | Prompt and instruction inflation is measured and bounded: token budgets, progressive disclosure, sensors over rules (public or derivation support required) | landscape §3.3 (child of OL-055) | K2, K5 | open | |
| OL-118 | Typed refusal over silent degradation: unsupported or unknown is typed, never fabricated or zero | landscape §3.4 (child of OL-055) | K1, T3, H3 | open | |
| OL-119 | Durable before visible: state is appended durably before anything can observe it | landscape §3.4 (child of OL-055) | R2, R3 | open | |
| OL-120 | One schema source per contract; generated artefacts; drift fails the build | landscape §3.4 (child of OL-055) | U1, U4, L7 | open | |
| OL-121 | T9: TS-first is viable for systems layers; marked supported, weakened or refuted | ledger §0; meta-plan §4; landscape §5.6 | S1, L1, R2, L2, X3 | open | |
| OL-122 | T10: a small live core is feasible first; marked supported, weakened or refuted | ledger §0; meta-plan §4 | X4 | open | |
| OL-123 | One engine behind every surface: CLI/TUI, web app, ACP agent and server API are clients of a schema-defined engine protocol | landscape §3.1 | U4, U2, U3, H2 | open | |
| OL-124 | Interoperate with the Python evaluation, benchmark and optimizer ecosystems, and with native sandbox helpers where TypeScript cannot enforce | landscape §1 item 6 | L2, E3, I2, S1, L1 | open | |
| OL-125 | Data governance of captured run content: retention, erasure and PII redaction across ledger, exports and datasets, compatible with an append-only ledger | A1 discovery (OL-011) | R2, T1, E5, L6 | open | |
| OL-126 | Local and self-hosted model runtimes are supported by the model plane for local-first and offline use | A1 discovery (OL-011); Q-5 | K4, L5 | open | |
| OL-127 | Users' existing harness setups (instruction files, skills, MCP server configs, subagent definitions) can be imported | landscape §3.1; K5 question | K5, U6 | open | |
| OL-128 | Remaining candidate ecosystem pieces are screened and either added or recorded as non-goals: voice/realtime and multimodal agents, accessibility of surfaces, notification channels, prompt and asset registries | A1 discovery (OL-011) | P12, X3 | open | |

**OL-011 contribution.** OL-125, OL-126 and OL-128 are A1's discoveries. P12 and X3 dispose of them.

---

## 4. Load-bearing-claim register (deliverable 3)

The full register is `A1_artifacts/load-bearing-claims.csv`. Its columns are claim, landscape anchor, what it feeds, priority, owning unit, verification method, required evidence class, contract coverage and amendment. Rules of use:

1. **No requirement cites the landscape.** It cites the owning unit's accepted note (OL-075). P12 replaces §4's overlap matrix wholesale (LB-06).
2. **Verification methods by claim type:**
   - behaviour claims → `inspected-code` at a pinned SHA;
   - protocol claims → `specification` at a pinned revision (A2);
   - licence claims → primary LICENSE files (R6/L3);
   - performance or feasibility → `measured-spike`;
   - market or adoption → `vendor-claim`, tagged provisional (meta-plan §6.2).
3. **High-priority claims by consumer:**
   - G1: LB-01, 02, 04–09.
   - C0 sandbox: LB-12, 21–24.
   - C0 ledger and durability: LB-28, 29, 31–33.
   - C0 kernel shape: LB-34–40.
   - Protocol pins: LB-15, 16, 18, 19.
   - Evals: LB-44, 45.
   - Licences: LB-32, 48.
   - Prior-program sizing: LB-51.
   - Lessons needing re-derivation: LB-52.
   - Per-layer stance: LB-54.
   - Non-goals: LB-55.
4. **Orphans and partial coverage:**
   - No covering question: LB-20 (AAIF → A2), LB-25 (cline auto-approve → P11), LB-47 (mini-swe-agent → E3 + P11).
   - Partial coverage: LB-03, 07, 10, 13, 24, 41, 49 and 50.
   - Contract amendments are listed in §6.
5. **Context-only, never cited for design:** LB-14, LB-53, LB-56 (star counts, growth claims, third-party benchmark numbers) and LB-57 (discovery lists).

---

## 5. Confidentiality procedure (deliverable 4)

### 5.1 Leak surfaces

Every one of these is a committed or published artefact:
- note text and tables;
- `_artifacts/`;
- file and directory names;
- commit messages, branch and tag names, PR bodies;
- spike code, prompts, fixtures and sample data;
- generated files;
- the canonical spec and decomposition prompt;
- later, product code, tests, package metadata and docs.

Two surfaces are non-repository but still count as disclosure:
- withheld content sent to third-party model or sandbox APIs in spikes or evals;
- subagent returns pasted into notes.

Subtler leaks: distinctive vocabulary, internal identifiers, numeric constants, layer numbering and section structure (fingerprints), and attribution phrases such as "in a prior production system".

### 5.2 Worker checklist (before returning a note)

1. Read the withheld entry only if your unit needs architectural context. Never copy anything out of it: no quotations, file names, paths, identifiers, constants, ticket numbers or domain nouns.
2. A lesson may enter a note only if all three hold:
   - (a) it is phrased in Heniochos vocabulary;
   - (b) it is supported by a public source or a written derivation (proposed class `derivation`, F17);
   - (c) it would read the same if the withheld corpus did not exist. That means no "we saw N % in production" and no attribution, even vague.
3. HarnessHarness and study claims cite the **public** pins (F3), never `local-only-docs/…` alone.
4. Never put withheld content into a spike prompt, fixture or eval input, or send it to any external API.
5. Pass rules 1–4 to every read-only subagent you spawn. Sweep their returns before using them.
6. Use only A1's opaque labels (`withheld-1`) if you must refer to the withheld entry's existence or hash.
7. Run `bash docs/research/A1_artifacts/confidentiality-sweep.sh` (plus the WIP extension list via `CONF_TERMS` until Q-25 is answered). It must print `clean`. Report the output line in your note's acceptance section; it contains locations only.
8. Unsure? Raise a proposed §Q row. Do not guess and do not "rephrase until it passes".

### 5.3 Coordinator acceptance checklist (per note; extends RESUME "Accept" step 1)

1. Run the full-surface sweep, which covers contents of tracked *and* untracked files, paths, commit messages, refs, and the staged diff with `--staged` before each commit.
2. Run the existing AGENTS.md command for continuity.
3. Spot-read the note for attribution phrases and fingerprints (the WIP fingerprint list).
4. Commit only after a clean sweep. Never push without the operator.

### 5.4 O4 readiness-audit checklist (meta-plan §11 item 9)

Mechanical checks:
- **M1** Full-surface sweep over HEAD with the current term list(s) → `clean`. A missing or empty list is exit 2, which is a failure, never a pass.
- **M2** `git ls-files local-only-docs` is empty and `git log --all -- local-only-docs` is empty (built into the sweep).
- **M3** Re-run `hash-local-inputs.sh --key`. It either matches `A1_artifacts/local-input-hashes.txt` or every difference is explained by a recorded re-pin (OBS-007).
- **M4** Sweep the decomposition prompt and spec appendices with the same lists. Confirm that the O6 hand-off states the invariant and the local sweep command (OL-073).
- **M5** Q-25 is answered and its ruling applied.
- **M6** Secret hygiene (adjacent, OL-080): no credential values in tracked files or history; `.env` is ignored and untracked.

Reading checks:
- **R1** A reviewer with read access to the withheld entry checks the spec and accepted notes for fingerprints: vocabulary, identifiers, constants, layer numbering, mirrored structure.
- **R2** Every requirement whose lineage passes through a local-only-inspired lesson cites a public source or a derivation (OBS-004, REQ-SCOPE-105).
- **R3** There are no attribution phrases pointing at an unnamed prior project.
- **R4** Q-16: no verbatim operator text appears; DECISIONS entries are option text or paraphrase (OL-078).

### 5.5 Incident procedure

If a hit is found:
1. Stop and do not commit or push.
2. If the hit is uncommitted, fix it and re-sweep.
3. If it is committed but unpushed, tell the operator. Any history rewrite is an operator decision, because history is append-only and pushing is operator-only.
4. If it has been pushed, tell the operator immediately.
5. Record a `findings.csv` row with *location only*, never the leaked text.

---

## 6. Acceptance self-check and proposed contract amendments

**Self-check:**
- Every seeded OL maps to a unit; OL-022 is `process`, and O4 is proposed as its auditor.
- 69 new ids are *proposed*, none merged.
- The sweep over this note and its artefacts printed `clean` (run before return, §Proposed register entries).
- Local hashes are recorded and identical before and after this unit.
- Nothing under `local-only-docs/` was written.

**Proposed amendments to `units.json` (coordinator):**
- P11: name cline, mini-swe-agent, OpenHands app+SDK and goose's broker role in the questions and acceptance. Add the admissibility rule (F14).
- P6: add the same admissibility rule.
- E3: add the mini-swe-agent control arm.
- H2 or P8: add the native Zed agent as a competitor row.
- P10: add DSPy, AutoGen/AG2, smolagents and Agno rows.
- A2: add AAIF governance (LB-20).
- L1: add Bun ownership and licence risk (LB-13).
- L3: list the unverified licences (LB-49).
- R2 and T1: add retention, erasure and PII (OL-125).
- K4: add local model runtimes (OL-126).
- O5: change its deliverable to "decisions recorded per the DECISIONS.md convention" (F18).
- O4: add OL-022.
- Add `outline_ids` for OL-060 … OL-128 per the units column.

---

## Open questions

1. **Operator → proposed Q-25.** May the coordinator append the reviewed candidate patterns (gitignored WIP `docs/planning/work/A1/candidate-terms.LOCAL-ONLY.txt`) to `local-only-docs/confidentiality-terms.txt`?
   - *Recommendation:* yes, comment lines stripped.
   - *Alternatives:* (a) the operator edits the list personally; (b) keep a second gitignored list and pass both through `CONF_TERMS`; (c) leave the list unchanged and rely on reading review.
   - *Consequence of (c):* concatenated and camel-case forms of the project name stay undetected mechanically.
   - *Evidence:* F15.
2. **Coordinator.** Adopt `confidentiality-sweep.sh` into `docs/planning/tools/` and update the AGENTS.md and RESUME sweep commands. Optionally install it as a local (uncommitted) pre-commit hook. (F16)
3. **Coordinator / A2.** Add the `derivation` evidence class and the "no recorded origin for withheld-inspired claims" rule to CONVENTIONS. (F17)
4. **A4.** Re-pin the prior-program snapshot (local r3.11 `7dbf63c` versus public `main` `a3c7772` versus the operator's Round-4 working copy)? State the SHA relied on. (OBS-008)
5. **P11.** Does arXiv 2609.00006 derive its Claude Code observations from a source snapshot? Classify accordingly. (F14)
6. **P12 / X3.** Dispose of A1's discoveries: data governance (OL-125), local model runtimes (OL-126) and the screen list (OL-128).
7. **Coordinator.** At the next landscape revision, apply the wording fix in WIP `fingerprint-notes.LOCAL-ONLY.md` and the L296 "verbatim" wording. Fix ledger L46 at its next write. (F18, F19)

## Spec requirements emitted

- **REQ-SCOPE-100** — The canonical spec carries an OUTLINE_TRACE superset appendix. It lists every OL id, including A1's children, each discharged by a spec anchor or de-scoped by operator ruling. A parent is discharged only when all its children are. · engineered · spec-level (all tiers) · F8, F9
- **REQ-SCOPE-101** — The spec contains a named-project disposition appendix. Every harness and framework named in brief §1 gets compete / integrate / host / ignore, with the accepted note supporting it. · engineered · spec-level · F11
- **REQ-SCOPE-102** — No Heniochos artefact names, paths, quotes or cites the proprietary prior project. This covers code, docs, tests, fixtures, sample data, prompts, package metadata, commit messages, branch and tag names, and PR bodies. · fixture-verified → live-executed · C0 · F15, F16
- **REQ-SCOPE-103** — A local confidentiality sweep runs before commit and before push. It reads gitignored term lists, covers contents, paths, commit messages, refs and the staged diff, fails closed on a missing or empty list, reports locations only, and is never a hosted-CI job. · fixture-verified → live-executed · C0 · F16
- **REQ-SCOPE-104** — No code, schema, fixture, test datum, prompt or constant is copied or adapted from the withheld corpus. No withheld content is sent to third-party model or sandbox APIs in spikes, evals or builds. · engineered (review lens) · C0 · F2, F15
- **REQ-SCOPE-105** — Every requirement whose rationale originates in local-only material cites either a public source (including the public prior-program repos at pinned SHAs) or a written first-principles derivation. · engineered · spec-level · F3, F17
- **REQ-SCOPE-106** — `spikes/` is never a workspace member, an import target or a published file. A build check fails if product code imports from it. · fixture-verified · C0 · F10
- **REQ-SCOPE-107** — No credential value appears in any tracked file or commit. A secret-pattern scan runs locally and in CI, and registers record only provided: yes/no. · fixture-verified · C0 · F10
- **REQ-SCOPE-108** — Captured run content supports a retention policy and erasure, including PII, without breaking append-only ledger integrity. For example, content blobs are keyed separately from envelopes so they can be crypto-erased, and content is redacted before export. Owners R2, T1, E5 and L6 to confirm. · engineered → fixture-verified · C1 hypothesis (C0: content capture local only) · F12
- **REQ-SCOPE-109** — The model plane supports at least one local or self-hosted model endpoint, so the local-first topology runs offline. Owners K4 and L5 to confirm. · live-executed · C1 hypothesis · F12
- **REQ-SCOPE-110** — Every user surface (CLI/TUI, web app, ACP agent, server API) is a client of one engine over a schema-defined protocol; no surface embeds kernel semantics. Owner U4 to confirm. · fixture-verified · C0 for the headless CLI; other surfaces at their own tier · F10, LB-41
- **REQ-SCOPE-111** — Every part's contract answers an unsupported capability or an unmeasured quantity with a typed refusal or a typed unknown, never a fabricated result or zero. · fixture-verified · C0 · F4, F10
- **REQ-SCOPE-112** — The decomposition hand-off states the confidentiality invariant, the local sweep command, the spikes exclusion and the secrets rule as standing build rules for every ticket. · engineered · spec-level (O6) · F10, F16
- **REQ-SCOPE-113** — Operator decisions in the spec and in build memory follow Q-16 (selected option text or paraphrase, no verbatim operator text), including at ratification. · engineered · spec-level · F18

## Proposed register entries

**sources.csv**
```
SRC-A1-001,https://github.com/SteveVitali/HarnessHarness/tree/7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec,HarnessHarness public repository (local snapshot = branch svitali/harnessharness-r3.11),Operator prior program (public),2026-10-20T20:01:27Z,SteveVitali/HarnessHarness@7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec,prior-program,"Public main is ahead (a3c7772); Round-4 work post-dates the snapshot"
SRC-A1-002,https://github.com/SteveVitali/coding-agent-harness-study/tree/098da71c8dbdcaf43de2b9cf5724307573ec31d5,Coding-agent harness study public repository,Operator prior study (public),2026-10-20T20:01:27Z,SteveVitali/coding-agent-harness-study@098da71c8dbdcaf43de2b9cf5724307573ec31d5 (tag v1.0-snapshot-2026-08-04 = 7a2bcee),prior-program,"Third-party code claims pinned at 2026-08; self-declared stale"
SRC-A1-003,/Users/stevenvitali/MetaHarness,MetaHarness program repository (local),Operator prior program,2026-10-20T20:09:48Z,85a3960640b5fcdc1c1627b04a50c005a7271f8e (1 dirty entry),prior-program,"Process lessons only; spec copy predates the build repo's amended spec"
SRC-A1-004,/Users/stevenvitali/Rhēma,Rhēma program repository (local),Operator prior program,2026-10-20T20:09:48Z,59cd35b4f7ee02b0301ed68ec769984ba873d40e,prior-program,"Moving during this unit; process lessons only"
SRC-A1-005,/Users/stevenvitali/Eleutheria,Eleutheria program repository (local),Operator prior program,2026-10-20T20:09:48Z,c965d6fbfd5879a6aa57ac6cf0be5c964ffd26ff (2 dirty),prior-program,"Process lessons only"
SRC-A1-006,/Users/stevenvitali/Episteme,Episteme program repository (local),Operator prior program,2026-10-20T20:09:48Z,a3d05b027bd70f031abd86ad30d9a7e53eabfc32,prior-program,"Process lessons only"
SRC-A1-007,/Users/stevenvitali/Enargeia,Enargeia program repository (local),Operator prior program,2026-10-20T20:09:48Z,811f97fd3ef75df15d07ddc00ec05b8553b053f0 (3 dirty),prior-program,"Moving during this unit; process lessons only"
SRC-A1-008,/Users/stevenvitali/agent-skills/skills,Shared skills (synthesize-spec; build-memory; decompose-spec; orchestrate-build; implement-spec),Operator,2026-10-20T20:10:12Z,e981ec57d487a2c41d416672483b5a4df15b1233,specification,"Re-check at O6; check-build-memory.sh changed since 2026-10-14"
SRC-A1-009,https://martinfowler.com/articles/harness-engineering.html,Harness engineering for coding agent users (Böckeler),martinfowler.com / Thoughtworks,2026-10-20T20:09:00Z,2026-04-02,official-docs,"Practitioner article; public source for the guides/sensors framing"
SRC-L0-003,local-only-docs/HarnessHarness/docs/3_MetaHarness_Meta_Plan_and_Research_Ledger.md,MetaHarness meta-plan (doc 3) — superseding row (A1 F3),Operator prior program (public),2026-10-20T20:01:27Z,SteveVitali/HarnessHarness@7dbf63c (sha256 aad3583f…),prior-program,"Public at the pin; cite the public locator"
SRC-L0-004,local-only-docs/HarnessHarness/docs/2_Harness_Engineering_Genealogy_Anatomy_2026_Frontier_v2.md,Doc 2 — superseding row (A1 F3),Operator prior program (public),2026-10-20T20:01:27Z,SteveVitali/HarnessHarness@7dbf63c (sha256 cec0bafe…),prior-program,"Public at the pin; its 2026 preprint claims are provisional by its own rule"
SRC-L0-005,local-only-docs/HarnessHarness/docs/build/OPERATIONAL_READINESS.md,Operational readiness (end of Round 3) — superseding row (A1 F3),Operator prior program (public),2026-10-20T20:01:27Z,SteveVitali/HarnessHarness@7dbf63c (sha256 c71bd7ff…),prior-program,"Fixture-verified ceiling plus foreign-run-verified class"
SRC-L0-006,local-only-docs/coding-agent-harness-study/research/12-final-synthesis.md,Study final synthesis — superseding row (A1 F3),Operator prior study (public),2026-10-20T20:01:27Z,SteveVitali/coding-agent-harness-study@098da71 (sha256 b97b0b2a…),inspected-code,"Public; stale for later releases"
SRC-L0-007,local-only-docs/coding-agent-harness-study/research/02-comparison-matrix.md,Study comparison matrix — superseding row (A1 F3),Operator prior study (public),2026-10-20T20:01:27Z,SteveVitali/coding-agent-harness-study@098da71 (sha256 b236a39c…),inspected-code,"Public; stale for later releases"
```

**findings.csv**
```
FND-A1-001,A1,major,"Brief-named cline and mini-swe-agent have no unit; Zed agent, OpenHands app+SDK and goose broker role only partially owned; DSPy lacks a stance",open,"Silent omission risk at O4 superset check (F11)","units.json P11/E3/H2 or P8/P10 amendments; OL-060/061","docs/research/A1_artifacts/named-project-coverage.csv"
FND-A1-002,A1,minor,"O5 deliverable 'Recorded verbatim decisions' (and landscape L296, ledger L46 wording) conflict with Q-16",open,"Risk of verbatim operator text at ratification (F18)","units.json O5 deliverable; next landscape/ledger edit; OL-078","docs/planning/units.json#L2800"
FND-A1-003,A1,major,"Closed-source internals reported from a source snapshot (landscape L83, arXiv 2609.00006) are inadmissible as inspected-code (CONVENTIONS §4)",open,"Adapter/kernel design must not rest on them (F14)","P11 and P6 acceptance; CONVENTIONS §4 note","docs/0_landscape_and_scope.md#L83"
FND-A1-004,A1,major,"Confidentiality term list misses concatenated/camel-case name forms and distinctive identifiers (652 withheld lines uncovered; 0 repo hits for the extension)",open,"Mechanical sweep under-detects (F15)","Proposed Q-25; WIP candidate list","docs/research/A1_artifacts/confidentiality-sweep-fixture-test.md"
FND-A1-005,A1,major,"Documented sweep covers tracked contents only (not untracked files, paths, commit messages, refs, staged diff) and cannot run in hosted CI",open,"History becomes public when the repo is published (F16)","Adopt confidentiality-sweep.sh; update AGENTS.md/RESUME commands","docs/research/A1_artifacts/confidentiality-sweep.sh"
FND-A1-006,A1,minor,"CONVENTIONS lacks an evidence class for first-principles derivations required by its own rule 3",open,"Withheld-inspired lessons have no admissible class (F17)","CONVENTIONS §2 amendment (A2/coordinator)","docs/research/CONVENTIONS.md"
FND-A1-007,A1,minor,"sources.csv SRC-L0-003..007 say 'not visible to collaborators' but both corpora are public at the pins",open,"Corrects limitation; narrows OBS-004 (F3)","Superseding sources rows above","git ls-remote 2026-10-20T20:01:27Z"
FND-A1-008,A1,note,"OL-022 (process) is referenced by no unit",open,"Q-18 discipline lacks a named verifier (F8)","OUTLINE_TRACE OL-022 units += O4; O4 outline_ids","docs/OUTLINE_TRACE.md"
FND-A1-009,A1,major,"No unit covers retention/erasure/PII of captured content or local model runtimes; voice/realtime, multimodal and accessibility unscreened",open,"Brief 'whatever else' discovery (F12)","OL-125/126/128; R2, T1, K4 questions; P12 screen","docs/planning/units.json"
FND-A1-010,A1,minor,"One landscape §3.3 phrase fingerprints withheld-corpus vocabulary (details in gitignored WIP)",open,"Fingerprint, not a name/path/quote (F19)","Next landscape revision; O2 confidentiality lens","docs/planning/work/A1/fingerprint-notes.LOCAL-ONLY.md (gitignored)"
FND-A1-011,A1,note,"Meta-plan §13 lacks paths for Episteme and Eleutheria; two prior programs moved during A1",open,"Pins are read-time snapshots (F6)","meta-plan §13 at next edit; A4 cites HEADs","docs/research/A1_inputs_and_obligations.md#13-prior-meta-plan-programs-outside-the-repo-read-only-process-lessons-only"
FND-A1-012,A1,note,"check-build-memory.sh changed since the 2026-10-14 prior inventory",open,"O6 must reconcile against current skills (F7)","O6","docs/research/A1_artifacts/local-input-hashes.txt"
```

**observation-obligations.csv**
```
OBS-004,"Does every load-bearing claim sourced from local-only-docs have a public or first-principles derivation? (superseding row: HarnessHarness and study claims may cite their public repos at pinned SHAs; the withheld entry still requires a public source or derivation)",A1 / A4 then O4,At O4,Per-claim public citation or derivation in the accepted notes,Readiness item 9,docs/planning/READINESS_REPORT.md,open
OBS-006,"Has the operator ruled on extending the confidentiality term list (proposed Q-25)?",Operator,Next coordinator checkpoint,DECISIONS Q-25 entry and a clean full-surface sweep with the adopted list,O4 checklist M5,docs/planning/DECISIONS.md,open
OBS-007,"Are the local inputs unchanged since A1 (or re-pinned with reasons)?",O4,At O4,hash-local-inputs.sh --key output compared with A1_artifacts/local-input-hashes.txt,Readiness item 9 (M3),docs/planning/READINESS_REPORT.md,open
OBS-008,"Which prior-program snapshot does A4 rely on (local r3.11 7dbf63c vs public main a3c7772 vs Round-4 work)?",A4 then coordinator,At A4 acceptance,A4 note states the SHA and any re-pin,A4 concept-port claims,docs/research/A4_prior_program_lessons.md,open
```

**resource-log.csv**
```
A1,inference_usd,,USD,not-measured,"A1 worker session; no metered usage available; no paid API calls made; blank is unknown never zero",2026-10-20T20:11:36Z
A1,elapsed_minutes,21,minutes,estimate,"A1 worker wall time from first read (19:51:15Z) to note draft (20:11:36Z)",2026-10-20T20:11:36Z
```

**Proposed §Q row**
```
| Q-25 | Extend the gitignored confidentiality term list with variant spellings and distinctive identifiers (candidate list in A1 WIP)? | pending — options: append reviewed list (recommended) / operator edits / second gitignored list via CONF_TERMS / no change | O4 M5; coordinator acceptance sweeps |
```

## Addendum 2026-11-10 — term-list digest superseded (Q-60)

Line 41 of `A1_artifacts/local-input-hashes.txt` records an unkeyed SHA-256 and the byte length of the gitignored confidentiality term list. Under operator ruling Q-60 (2026-11-10), that line is superseded. From now on, local-only term lists are recorded by presence and term count only. Use the promoted tool `docs/planning/tools/hash-local-inputs.sh`, which never prints a digest or byte length for the term list. The frozen artifact and tool stay as history; no history rewrite is approved, and any purge is decided at publication time.
