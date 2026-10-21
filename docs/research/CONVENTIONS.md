# Research & design note conventions

Every note under `docs/research/` (research) or `docs/design/` (design) follows this file. The format extends the `build-memory` research-CONVENTIONS template. A2 may propose additions (audit and spike protocol details) via a coordinator-applied amendment, recorded in the change log at the end of this file.

## 1. File naming and header

File: `<UNIT>_<slug>.md` (e.g. `P1_mastra_voltagent.md`), exactly the `output` path in `units.json`. Supporting material goes in a sibling directory `<UNIT>_artifacts/` (measurement sheets, extracted tables, small captures).

```
# <UNIT> — <title>

**Stream:** <letter> · **Kind:** research | design | convergence | gate
**Researched:** <date -u +%F>
**Author:** <agent / session id>
**Ledger rows covered:** <UNIT>
**Allocated REQ range:** REQ-<FAMILY>-<first> … REQ-<FAMILY>-<last>
**Pins:** <owner/repo@sha, spec revisions, doc versions consulted>
**Confidence overall:** high | medium | low — <why>
```

## 2. Finding format (required for every material claim)

```
### F<n> — <short claim>

**Claim:** <one sentence>
**Status:** VERIFIED | PARTIALLY VERIFIED | UNVERIFIED | CONTRADICTED | INACCESSIBLE
**Evidence class:** inspected-code | specification | official-docs | vendor-claim | paper | measured-spike | local-measurement | operator-statement | prior-program | derivation | secondary
**Evidence:** <owner/repo@sha:path#Lx-Ly | URL actually fetched | spike sheet path>, with what it showed
**Retrieved:** <date -u +%FT%TZ, at the read/fetch/measurement>
**Counter-evidence:** <the strongest disconfirming evidence found, or "none found after <search>">
**Implication for the spec:** <what the design must do>
**Outline delta:** CONFIRMS | CORRECTS | EXTENDS | CONTRADICTS <landscape §x | brief §x | OL-nnn> — <detail>
```

Three classes were added under Q-28:
- **`derivation`**: a first-principles argument written out in the note and reviewable on its own terms. A lesson that local-only material inspired must be supported by a public source or by a `derivation`, and never records where it came from, not even as "prior work" (rule 3).
- **`local-measurement`**: hashes, scans, counts or scripted comparisons over program files or other local files, with the exact command recorded. Measurements that need a spike tree stay `measured-spike`.
- **`secondary`**: expert essays, encyclopedias and third-party summaries or comparisons. They may support mechanism or discovery claims, never the sole support for a C0 requirement or an ADR (rule 6).

**Retrieved windows (Q-30).** For reads of pinned code or docs at a pin, `Retrieved` may be a read window `<start>–<end>`, both ends taken from `date -u` (for example from WIP heartbeats) and bracketing the reads behind that finding. Web fetches, forge metadata and measurements keep a single-point stamp taken at the fetch or measurement.

## 3. Design-note body (design / convergence units)

For each part owned (meta-plan §8):
- responsibility and boundary;
- alternatives considered;
- interfaces (TypeScript-flavoured pseudo-signatures, not code) with a **standalone-adoption story**;
- data model and ledger events;
- state transitions (Mermaid);
- producers and consumers;
- failure and recovery;
- authority/security obligations;
- resource expectations;
- acceptance criteria with acceptance layer (`engineered → fixture-verified → live-executed → public`);
- tier hypothesis (C0–C4) and build round;
- theses touched (T1–T10, each marked supports / weakens / refutes).

Diagrams use Mermaid; wireframes use ASCII.

## 4. Code-audit citations

- Pin every repo: `owner/repo@<40-char sha>` (record the clone path in the note's Pins line; clones live outside this repo).
- Cite as `owner/repo@<short-sha>:path/to/file.ts#L10-L42`. A claim about behaviour cites code. A claim about intent may cite docs, and must say so.
- Vertical slices: loop · context/compaction · tools/ACI · permissions/sandbox · persistence/events · extension surface · observability/eval hooks · multi-agent · protocols. Mark an unexamined slice `n/a(<reason>)`.
- Closed-source products are `docs-only`. Workers never read a circulated or leaked source snapshot themselves and never infer internals beyond documentation. A public reimplementation derived from such a leak (for example Claw Code) may be read and cited as an ordinary public repository; what it says or implies about the closed product counts as `paper`-level evidence under Q-27 (Q-40). Under Q-27, a third-party publication's report of a closed product's internals (for example arXiv 2609.00006 on Claude Code) is admissible as `paper` evidence and is cited as that publication's finding. A C0 requirement or ADR that rests on such a report also needs public documentation or Heniochos's own black-box measurement.

## 5. Spike evidence (Q-17)

- Code: `spikes/<UNIT>-<slug>/`, which is throwaway, never imported by product code, and deletable.
- Measurement sheet `<UNIT>_artifacts/spike-<slug>.md` records:
  - host/OS/arch and runtime versions;
  - exact commands;
  - inputs;
  - raw results (tables);
  - repetitions and variance;
  - cost per paid batch (`not measured` if unknown, never 0);
  - limitations.
- Paid legs need Q-24 `provided: yes` and a coordinator budget check. Above the Q-17 cap, or for any new account or plan, stop and ask.
- Secrets live only in the gitignored repo-root `.env` (names in `.env.example`) and the process environment it loads (§9.3). Never write keys, tokens or credentials to any tracked or committable file, log or capture. Registers record `provided: yes/no`.

## 6. Required closing sections

```
## Question coverage
| # | Unit question (abridged) | Answered in | Status: answered / partial / not answered |
(one row per question in the brief; partial or not answered says why)

## What I did not examine
<each item: what was not read, run or checked, and its disposition: deferred to <unit> · out of scope (reason) · observation obligation (proposed row)>

## Open questions
<numbered; each names who can resolve it (operator → proposed §Q row; another unit → unit id)>

## Spec requirements emitted
- REQ-<FAMILY>-<n> — <requirement in one sentence> · acceptance layer · tier hypothesis · source finding F<n>
  (only ids inside the allocated range; these are *proposed* until synthesis dispositions them)

## Proposed register entries
<CSV fragments the coordinator merges; workers never edit registers directly>
- sources.csv: source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
- findings.csv: finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
- observation-obligations.csv: obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
- resource-log.csv: unit_id,category,amount,currency,measure_kind,source,recorded_at
```

## 7. Rules

1. **Nothing cited that was not read.** `UNVERIFIED` and `INACCESSIBLE` are honest outcomes, not gaps to paper over.
2. A note answers its unit's questions. It does not restate the spec, other notes or the landscape survey.
3. **Confidentiality.** Never name, path, quote or cite the proprietary prior project referenced in the brief. Generic lessons may be stated without attribution. Material from `local-only-docs/` may inform a claim, but a load-bearing claim also needs a public source or first-principles derivation.
4. Accepted notes are **frozen**. Corrections are dated addenda at the end (`## Addendum <date -u +%F> — <reason>`), never rewrites.
5. Workers write only their note, its `_artifacts/`, their WIP path and, for a unit with a spike, its own `spikes/<UNIT>-<slug>/` tree (§9.1). Shared state belongs to the coordinator.
6. Prefer primary sources (code, specifications, official docs) over third-party summaries. Third-party comparisons are discovery aids only.

## 8. Code-audit protocol (A2)

### 8.1 Pins and clones

- **Manifest.** Wave-1 pins live in `docs/research/A2_artifacts/repo-pins.csv` (one row per repo and role). It is frozen with the A2 note. A later pin is a superseding `sources.csv` row (`SRC-<UNIT>-nnn`, `pin_or_version` = `owner/repo@<40-hex>`, reason in `limitations`).
- **Statuses.**
  - `code-audit`: vertical-slice audit at the pin (§8.3).
  - `screen`: README and docs-level reading at the pin, plus targeted code reads.
  - `docs-only`: closed source (§8.6).
  - `spec-pin`: a standard pinned at a release-tag commit or, when there are no tags, at a commit (§10).
  - `version-pin`: a runtime pinned by release tag, chosen by the owning unit.
  - `baseline-2026-08`: a 2026-08 study pin, used for refresh deltas only (§8.5).
  - `moved`: archived; the code lives elsewhere.
  - `discovery-lead`: metadata only; the suggested owner decides.
- **One pin per repo per wave.** Every note that cites a repo cites the manifest SHA, so citations from different notes describe the same tree.
- **Pin choice.** Code pins are the default-branch HEAD at the probe instant; the latest release at that instant is recorded beside it. Spec pins use the release-tag commit. Per-package monorepo tags are not pins. A claim about *shipped* behaviour checks the cited lines at the release tag (`git show <tag>:<path>`) or says `unreleased at pin`.
- **Re-pin** only when the pin is unreachable, or when a release during the audit changes an audited slice. Record both SHAs in the Pins line and propose a superseding `sources.csv` row. Never move a shared clone.
- **Clones** live outside this repo under `$HENIOCHOS_AUDIT_ROOT` (default `~/heniochos-audits/<owner>__<repo>`): one shared partial clone per repo, detached at the pin.
  - Create and verify them with `bash docs/planning/tools/clone-pins.sh [--unit <ID>]`. The script refuses a root inside the repo, never re-pins, and only fetches the commit object for `baseline-2026-08` rows.
  - Never edit a shared clone's working tree or move it off its pin. Builds and test runs use a per-unit worktree, which adds only worktree metadata to the clone's `.git`: `git -C <clone> worktree add ~/heniochos-audits/_worktrees/<UNIT>/<owner>__<repo> <sha>`.
  - Never `git pull` a pinned clone. Pre-existing local clones at 2026-08 study pins are provenance, not audit clones; leave them untouched.
- **Pins line.** The note header lists every `owner/repo@<40-hex>` with its clone path, every spec revision, and every package as `name@version` with its registry digest in hex (`dist.shasum`). Base64 integrity strings can trip the repository's text sweeps.

### 8.2 Citation forms

| Source | Form | Evidence class |
|---|---|---|
| Code or tests at a pin | `owner/repo@<12-hex>:path#Lx-Ly` | inspected-code |
| Docs inside a pinned repo (README, `docs/`, CHANGELOG) | same form, marked "docs at pin" | official-docs |
| Published package artifact (types, constants) | `npm:<name>@<version>:<path in tarball>#Lx-Ly`, digest in Pins | inspected-code |
| Specification at a tag or commit | `owner/repo@<12-hex> (tag <t>):path#Lx-Ly`, or the versioned spec URL | specification |
| Web page | the URL actually fetched, its Retrieved stamp, and any version or date the page shows | official-docs, specification or vendor-claim |
| Forge metadata (HEAD, tags, releases, archived flag, reported licence) | the `gh api` path or `git ls-remote` URL, with its stamp | official-docs |

- **Format.** Short SHAs are 12 hex characters. A range covers the lines that carry the claim; split ranges wider than about 40 lines. The permalink is mechanical: `https://github.com/<owner>/<repo>/blob/<sha>/<path>#Lx-Ly`.
- **Precedence.** When sources disagree, tests outrank implementation, implementation outranks in-repo docs, and in-repo docs outrank website docs and release posts. Record the disagreement as `CONTRADICTED`, citing both sides.
- **Check.** Only lines actually read are cited. Before submitting, run `node docs/planning/tools/check-citations.mjs <note>`; it must report no `FAIL`. It checks resolution only: repo pinned, SHA a known pin, path present, range inside the file. Spot-checkers still read the lines (RESUME.md).

### 8.3 Vertical slices and what each records

| Slice | Questions | Minimum record |
|---|---|---|
| loop | Who drives a turn? Stop, retry and cancellation conditions; typed exits; step and token budgets; parallel tool calls; where the stochastic step sits inside deterministic control | entry point; termination and error paths; budget enforcement point |
| context/compaction | Prompt assembly order (stable → volatile); cache breakpoints; compaction trigger, algorithm and what survives; instruction files (AGENTS.md); prompt-size guards | assembly function; trigger threshold; preserved-state list |
| tools/ACI | Tool schema and validation (validate → repair → strict); edit strategy; output truncation; handles for large off-context results; MCP client and negotiated revision | registry and validation path; edit algorithm; truncation limits; MCP version string |
| permissions/sandbox | Authority model and defaults; approval flow; OS enforcement (filesystem, network, process) versus in-process rules; what an approved shell command can reach; secret handling | default mode; mechanism per OS; network default; bypass paths |
| persistence/events | Run/session record format and store; ordering; resume, fork and replay; idempotency; checkpoint-before-side-effect; schema versioning | record types; storage format and path; resume semantics |
| extension surface | Plugins, hooks, skills, packages; lifecycle; isolation; install-time code execution, signing and provenance | hook list; loader; trust model |
| observability/eval hooks | Tracing and OTel GenAI usage; usage and cost fields; scorer or eval integration; replay for evals; knobs with no observable effect | exporter; usage fields; semconv revision; eval entry point |
| multi-agent | Subagents (context-isolated or not), handoffs, background work, fan-out budgets, coordination | spawn path; isolation; budget propagation |
| protocols | MCP, ACP, A2A, AG-UI, app-server or HTTP APIs, AGENTS.md and Agent Skills support; roles played; versions negotiated at the pin | handshake version strings; roles; fallback behaviour |

Each audit renders one slice table per project:

`| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |`

- **Status** is `examined`, `partial(timebox: <what was not read>)` or `n/a(<reason>)`. `n/a` is only for a slice that does not apply to the project; an applicable slice that was not read is `partial(timebox: …)` with the files not read listed (Q-32).
- **Label rule (Q-33).** The §8.4 boxes are caps, not targets. A slice is examined when every question in the table above has its minimum record. Use `partial(timebox: …)` only when the slice's box was actually spent, as its minutes or file-read count must show. A slice stopped earlier is `partial(not read: <files>; deferred to <unit>)`.
- **Dossier header.** It also records the licence boundary, the latest release against the pin, and whether anything was built or run. Static reading is the default.

### 8.4 Time-boxing

- Orientation per project: at most 30 minutes (layout, entry points, package graph, licence boundary, release against pin).
- Each slice: at most 30 minutes of wall-clock time or about 25 file reads, whichever comes first. On overrun, stop, mark the slice `partial(timebox: …)` and list what was not read.
- Each project: at most 5 hours. Where the dispatch allows read-only fan-out, use one subagent per project. The worker re-reads at least 3 subagent citations per project before using them. A worker that can only call a sequential search helper meets this with at least one read-only search pass per project, writing that project's section to disk before starting the next (Q-32 addendum).
- Actual minutes go in the slice table, one figure per slice (derived from WIP heartbeats where reads interleave; never `n/r`), and the unit logs one `elapsed_minutes` resource-log row. For a unit auditing more than one project, the one-subagent-per-project rule above is the default, not an option (Q-32).

### 8.5 Refresh deltas and discovery

- **Refresh.** Where a 2026-08 study dossier exists (opencode, goose, OpenHands app and SDK, pi, mini-swe-agent, cline):
  - Re-verify every dossier claim the audit relies on at the new pin, tag it CONFIRMS or CORRECTS, and cite both SHAs (manifest rows `baseline-2026-08`).
  - Study claims are stale by default. Cite the study at its public pin (`SteveVitali/coding-agent-harness-study@098da71c8dbd`), never at `local-only-docs/`.
- **Discovery (OL-013).** Each P audit spends at most 30 minutes listing adjacent projects missing from the catalogue, preferring inspectable open source. It returns a *Discovered projects* table for P12: repo@sha, reported licence, one-line role with its source, suggested owner. Self-descriptions are `vendor-claim`.

### 8.6 Docs-only and licence boundaries

- **Docs-only.** For closed-source products, cite official docs, public repository files (changelogs, examples, plugin manifests), published type declarations and documented CLI help.
  - Never de-obfuscate bundled code, and never infer internals beyond the documentation.
  - Workers never read a circulated or leaked source snapshot. Public leak-derived reimplementations are ordinary public repositories for reading purposes, and their statements about the closed product are `paper`-level evidence (Q-40). A third-party paper's report of a closed product's internals, even one based on such a snapshot, is admissible as `paper` evidence and is cited as the paper's finding. It may shape hypotheses and designs. A C0 requirement or ADR that rests on it also needs public documentation or Heniochos's own black-box measurement (Q-27; §4).
- **Licence boundary.** Where the forge reports `NOASSERTION` or no licence, the audit reads the licence files at the pin and records the boundary (for example `ee/` directories or source-available terms). The spec copies nothing from code outside an OSI licence.

## 9. Spike protocol (A2, Q-17)

### 9.1 Layout and throwaway guarantee

```
spikes/<UNIT>-<slug>/
  README.md      throwaway banner, owning unit, question, budget, credential names, run command
  package.json   "private": true, name "@spike/<unit>-<slug>", exact-pinned deps, not a workspace member
  <lockfile>     kept for reproducibility
  run.mjs        single entry point; secrets only from process.env; writes raw output to out/
  inputs/        small fixed inputs (no secrets, no proprietary material)
  out/           raw outputs (gitignored, as are node_modules/ and .venv/)
```

The README template is `docs/research/A2_artifacts/spike-readme-template.md`. The guarantee has five parts:
1. Nothing outside the spike tree imports, requires, builds or copies code from `spikes/`. This becomes a CI check once product code exists (L3, L7).
2. Spikes are never workspace members or build dependencies.
3. Notes cite measurement sheets, never spike code, for results. Spike paths appear only as "how to reproduce".
4. Deleting `spikes/<UNIT>-<slug>/` loses nothing that a note depends on.
5. Spike trees contain no secrets and no proprietary material.

The owning worker writes only its own spike tree, besides its note, `_artifacts/` and WIP path. At acceptance the coordinator decides whether to commit the tree so measurements stay reproducible. Spike trees may be deleted after O6.

### 9.2 Measurement sheet

Copy `docs/research/A2_artifacts/spike-sheet-template.md` to `<UNIT>_artifacts/spike-<slug>.md` and fill every field. The template covers §5's fields plus claim type, a budget pre-flight, a knob-effect check and a hygiene block. The two templates are frozen artifacts and name `docs/research/A2_artifacts/tools/`; run the promoted copies in `docs/planning/tools/` instead.
- Local timing claims: N ≥ 5 per condition, with warm-up runs discarded and counted.
- Paid model or participant cells: N ≥ 3 where the allocation allows. Otherwise the cell is labelled `single-sample (provisional)` and cannot justify a C0 commitment (meta-plan §6.2).
- `not-scorable` outcomes are missing data. They are counted separately, never as failures.
- A parameter with no observable effect is reported as *inert*, not as a result.

### 9.3 Secrets

- **Storage.** Credentials live only in the gitignored repo-root `.env`. Their names are listed in `.env.example`. Load them with `node --env-file=.env …`.
- **Never print or log values.** That means no `cat .env`, `env`, `printenv`, `set -x` or verbose HTTP logging, and never a secret passed as a command-line argument.
- **Child processes** receive an explicit environment allowlist, never the whole environment. Remote sandboxes receive no credentials unless the leg tests credential mediation.
- **Raw captures** are redacted before anything leaves `out/`. Strip `Authorization`, `x-api-key`, `api-key` and `cookie` headers, drop environment dumps, and reduce SDK error objects to message and status.
- **Sweep.** Before submitting, run `node --env-file=.env docs/planning/tools/secrets-sweep.mjs`. Its default scope is every tracked or committable file. It prints only file names and variable or pattern names, and must report no hits.
- **Leaks.** If a secret reaches a tracked or committable file, the worker stops and reports it. The operator rotates the key; history rewriting is not the remedy.
- **Registers** record `provided: yes/no` only.

### 9.4 Budget pre-flight and cost logging

- **Dispatch is the budget check.** At dispatch the coordinator runs `node docs/planning/tools/budget-status.mjs`, which must exit 0. It confirms that logged spend plus allocations stay within the cap and that the reserve stays at or above the floor. A paid leg within the unit's remaining allocation is then pre-approved.
- **Pre-flight.** Before each paid leg, the sheet records the provider and model, the maximum calls or trials, token caps, list prices (URL and Retrieved stamp) and the worst-case cost. The leg runs only if `budget-status.mjs --plan <UNIT>=<worst case>` exits 0. Otherwise the worker stops and proposes a reserve draw.
- **Hard caps in code:** `max_tokens`, maximum calls or turns, a wall-clock timeout, and a running cost meter that aborts at the worst-case figure.
- **Model tiers.** Replicates use the cheapest tier that completes the task. Each arm gets at most one mid-tier cell unless the pre-flight shows headroom. Frontier tiers need coordinator approval.
- **Participants** (hosted harnesses) authenticate with API keys from `.env` only, never with a personal subscription login, which is unmetered and may imply a plan.
- **Logging.** Each paid batch becomes one proposed resource-log row:
  - `actual` when the provider reports cost;
  - `estimate` (tokens × list price, citing the price page) when only usage is reported;
  - blank amount with `not-measured` when neither is known, never 0.
  - Free-tier or prepaid-credit use is logged as `estimate` at list price with the note `free-tier credit; cash 0`, and counts against the unit allocation (the conservative reading of Q-17).
  - Running out of credits is a stop, not a purchase.
- **Approvals.** Above the cap, or for any new account, paid plan or purchase, stop and ask the operator (Q-17).

### 9.5 Allocation of the Q-17 cap

| Bucket | USD | Use |
|---|---|---|
| K4 | 10 | Model adapter probes across three providers (tiny prompts) |
| S2 | 15 | Remote sandbox lifecycle on the existing E2B account; a second backend needs a new account and therefore operator approval |
| H1 | 25 | Headless Claude Code and Codex participant runs on toy tasks |
| E3 | 40 | 1–3 Harbor tasks, hosted participant against a minimal TS agent, local Docker |
| Reserve | 60 | Unallocated; setup and verification spend is charged here; floor $40 |
| **Total** | **150** | |

S1, L1, R2 and T1 are local-only ($0).
- **Reserve draws.** The coordinator may approve draws while the reserve stays at or above $40. Typical uses are an independent re-run of a measurement that feeds a C0 commitment, an overrun, or a later unit's spike. A draw that would take the reserve below $40 goes to the operator.

## 10. Standards pins and landscape delta (A2)

- **Pins.** Protocol and standard revisions are pinned in `docs/research/A2_artifacts/standards-pins.csv`. Each row gives the revision, status at pin, locator at a tag or commit, SDK signal, negotiation rule, re-check triggers and owner units. A note that relies on a protocol cites the pinned revision and locator, and states whether the shipped SDKs it depends on implement that revision.
- **Negotiation rule for the spec.** Every protocol adapter declares:
  - a preferred revision;
  - the older revisions it accepts;
  - how it detects the peer's revision;
  - its typed refusal when there is no overlap.

  It records the negotiated revision in the run ledger. Draft or prerelease revisions sit behind explicit negotiation and a feature flag.
- **Re-check triggers.**
  - *Scheduled:* when a design unit that owns a protocol starts (K3, K5, K7, H1, H2, T1, U3, U4, W4); X5 after wave 3; O1 immediately before drafting.
  - *Event-driven:* a new tag or release in a pinned spec repo, a draft-schema commit, an SDK changing its supported-version list, or a repo that is renamed, archived or relicensed. An announced acquisition also triggers one.
- **Delta procedure.**
  1. Run `node docs/planning/tools/delta-check.mjs --standards`. It reports renames, archival, licence changes, latest release and commits since each pin, and adds protocol-specific probes. Compare its output with the dated baseline in `docs/research/A2_artifacts/standards-baseline.txt`.
  2. Fetch the changelog of anything that moved.
  3. Disposition every delta as `no impact`, `addendum to <note>` or `new finding` (findings.csv).
  4. X5 records the full delta. O1 records the stamp, the delta count and the dispositions in the spec front matter.

## Change log
- 2026-10-20 — created with the meta-plan v0.1 (extends the build-memory research-CONVENTIONS template: evidence class, counter-evidence, pins, spike sheets, proposed register entries, confidentiality).
- 2026-10-20 — A2 amendment applied: §8 code-audit protocol, §9 spike protocol and Q-17 allocation, §10 standards pins and landscape delta (source: docs/research/A2_evidence_audit_spike_protocols.md and docs/research/A2_artifacts/).
- 2026-10-20 — operator rulings Q-27 and Q-28 applied:
  - §2: three new evidence classes (`derivation`, `local-measurement`, `secondary`).
  - §4 and §8.6: third-party reports of closed-product internals are admissible as `paper` evidence, with corroboration required when load-bearing.
  - §5: secrets wording aligned with §9.3.
  - §6: two new required sections, "Question coverage" and "What I did not examine".
  - §7 rule 5: spike trees are a worker write location.
  - §8.1: worktree wording.
  - Tool paths now point to `docs/planning/tools/`.
- 2026-10-20 — operator ruling Q-30 applied: §2 allows heartbeat-bounded `Retrieved` windows for pinned reads; web fetches, forge metadata and measurements keep single-point stamps.
- 2026-10-21 — operator ruling Q-32 applied: §8.3 restricts `n/a` to slices that do not apply; §8.4 requires per-slice minutes and makes one subagent per project the default for multi-project audits.
- 2026-10-21 — operator rulings Q-32 addendum and Q-33 applied: §8.4 accepts one sequential search pass per project, with each project's section written before the next; §8.3 gains the label rule (boxes are caps; `partial(timebox)` only when the box was spent, otherwise `partial(not read: …; deferred to <unit>)`).
- 2026-10-21 — operator ruling Q-40 applied: §4 and §8.6 admit public reimplementations derived from a leaked snapshot (for example Claw Code) as ordinary public repositories; their statements about the closed product are `paper`-level evidence; the snapshot itself stays excluded.
