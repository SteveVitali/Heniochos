# O6 — Decomposition hand-off for the Heniochos canonical specification

**Stream:** O · **Kind:** synthesis (hand-off)
**Researched:** 2026-11-11
**Author:** O6 unit worker (Claude Code general-purpose subagent, model `claude-opus-5-5`, effort `xhigh`; launch verified by the coordinator from its transcript)
**Ledger rows covered:** O6
**Allocated REQ range:** none (O6 emits no requirement)
**Pins:** spec `docs/2_canonical_spec.md` SHA256 `778aeb29d5bc3da29f19dc82ef2b729029a5a2edb463cf0d8b2b2490062ee972` at `program/wave-1` commit `ca83f08bc5410f36417a7be3ebb0949cf0961a61`. The skills at `~/agent-skills`, with a clean tree under `skills/`, are at the same commit that the A1 inventory records for agent-skills (`docs/research/A1_artifacts/local-input-hashes.txt`, its prior-programs and skills lines; commit date 2026-10-14T17:13:26-04:00). `decompose-spec/SKILL.md` (328 lines), `build-memory/SKILL.md`, `build-memory/layout.md`, `build-memory/scripts/check-build-memory.sh`, `orchestrate-build/SKILL.md`, `implement-spec/SKILL.md` and `synthesize-spec/modes/ratify.md` are each byte-identical to the digest A1 records for it; `decompose-spec/README.md` (152 lines), which A1 does not list, was read at that commit. The check is `docs/planning/work/O6/gen/skill-identity.mjs`. It prints no digest, because A1's record lists these digests in the same section as local-only material, and this file repeats none of them.
**Confidence overall:** high for the invocation, identity, pattern and rulings (each checked by a kept script, [§11](#self-check)); medium for the round-2 pilot figure, which is planning arithmetic over the experiment designs' assumed costs ([§7.4](#round-2-budget))

**Mode.** Committed and frozen once the coordinator accepts it. Corrections are dated addenda at the end, never rewrites (CONVENTIONS §7 rule 4). This file is the frozen record of the exact invocation and binding constraints that `decompose-spec` Phase 5 step 6 keeps when it is run from here.

---

## 0. Authorization: this file authorizes nothing

<a id="authorization"></a>
**Running `decompose-spec`, `orchestrate-build`, `implement-spec` or `build-memory init` each needs the operator's separate authorization.** This hand-off is not that authorization, and nothing in it may be read as one (AGENTS.md rule 6; the Q-23 2026-11-11 addendum's last interpretation bullet; the O5 acceptance record, qualification 1). `build-memory init` is named because `decompose-spec` invokes it and it writes shared files.
- **Four separate go-aheads.** `decompose-spec` Phase 5 step 1 invokes `build-memory init`, which writes `docs/build/`, `docs/tickets/`, `docs/adr/`, an `AGENTS.md` section and `docs/README.md` rows. An authorization that names `decompose-spec` but not `build-memory init` covers Phases 0–4 only: the session then stops before Phase 5 and presents the plan as `ledger=false` would, writing nothing.
- **Product code.** AGENTS.md's status line holds: no product code is written until the ratified spec has been decomposed in a separately authorized session. `decompose-spec` writes docs only, never code, branches or worktrees.
- **Pushes, merges and spend.** Each stays under its own rule ([§7.7](#standing-limits)). An authorization to decompose is not an authorization to push, merge, publish, spend or open an account.
- **Program state.** The research ledger is frozen by the coordinator only after this unit is accepted (meta-plan §11). The decomposition session writes build memory, never the program's ledger, registers, DECISIONS, OUTLINE_TRACE or units.json.

---

## 1. The exact `decompose-spec` invocation

<a id="invocation"></a>
**The run line.**

<a id="run-line"></a>
```
decompose-spec spec=docs/2_canonical_spec.md build_name=heniochos-spec1 dispatch_target=subagent granularity=balanced mode=seed tail=full sequence_prefix=true ledger=true tickets_dir=docs/tickets
```

Run it from the repository root of the primary checkout, on a commit whose `docs/2_canonical_spec.md` hashes to the pin in [§2](#spec-identity). Check the hash first; on a mismatch, stop.

**Every input the skill defines** (reconciled against `decompose-spec/SKILL.md` at the pinned commit; its frontmatter defines exactly these nine inputs):

<a id="inputs"></a>
| Input | Value | Skill default | Differs? | Reason |
|---|---|---|---|---|
| `spec` | `docs/2_canonical_spec.md` | required, no default | — | The ratified canonical spec (Q-23), pinned by hash in [§2](#spec-identity) |
| `build_name` | `heniochos-spec1` | derived from the spec title | **yes** | One build carries all of spec 1 across rounds 1, 2a, 2b, 3 and 4 (later rounds use `mode=extend` on the same build memory). A derived slug of the long title would be unwieldy as the branch prefix |
| `dispatch_target` | `subagent` | `subagent` | no | The conservative hard ceiling, safe on every later dispatch tier. X4's sizing bands, and so Q-56's "about 85" trigger, were derived against this ceiling (X4:223) |
| `granularity` | `balanced` | `balanced` | no | Q-56 and Q-65 arm the fallback on decompose-spec's own count. Nudging `coarse` or `fine` would move that count for reasons other than the spec |
| `mode` | `seed` | `seed` | no | No build memory exists yet. Round 1 only is seeded; rounds 2a, 2b, 3 and 4 are later `mode=extend` rounds (REQ-ARCH-1209), each with its own authorization |
| `tail` | `full` | `minimal` | **yes** | Meta-plan §11 recommends the full reconciliation tail. Round 1 ends with a backlog of owed live cells, platform holds and release-gate rows that REC.1 to REC.3 reconcile. `tail=full` requires the `## Decomposition decisions` line below |
| `sequence_prefix` | `true` | `true` | no | Lexical order is chain order, and every row sits under a numbered round banner |
| `ledger` | `true` | `true` | no | Seeds the committed `docs/build/LEDGER.md`, subject to the `build-memory init` authorization in [§0](#authorization) |
| `tickets_dir` | `docs/tickets` | `docs/tickets` in committed mode; the gitignored scratch directory in a repository that has not opted in | **yes, for this repository** | The repository has no `docs/build/README.md` marker today, so without this value the skill would fall back to scratch mode. A `tickets_dir` under `docs/` selects committed mode: the contract record is committed beside the spec |

**Manifest lines the decomposition writes** (`build-memory/layout.md` §5; these are not skill inputs):
- `req_id_pattern: REQ-[A-Z]+-[0-9]+` ([§3](#req-id-pattern)).
- `req_index_literal_from: 1`. It makes `## Requirement-ID → ticket index` literal from round 1. Each row holds one id, no id is indexed twice, and each owner is a chain ticket id or `deferred(<phase>)`. The validator then fails an unknown or double-owned id, and warns on a ticket stamp the index does not assign. It does not prove that every id is indexed. So Phase 4's coverage check compares the index with Appendix A's 953 C0 ids and its 40 spec-tier ids, and finds none missing.
- `companions:` the defaults (`DEFERRALS.md`, `_TEMPLATE.md`).

**The `## Decomposition decisions` line that `tail=full` requires.**

<a id="tail-decision"></a>
> tail=full (O6 hand-off, meta-plan §11). All three REC rows read live state, because round 1 has no production surface: it installs from packed tarballs and publishes nothing (REQ-ARCH-1210). The live state is therefore the CI read of every open chain PR plus the GATE-LIVE-1 evidence report. **REC.1** reads both, so that held, platform-held and release-gate rows enter the backlog with their homes. **REC.2** reads both, so that it reconciles landed tickets against the spec's per-requirement exit statuses (pass, hold, not-live, platform-held, release-gate; REQ-ARCH-1502). **REC.3** reads both and seeds the next `mode=extend` round, round 2a.

**Runtime parameters left to `orchestrate-build`** (the skill sets none of them).

<a id="runtime-params"></a>
- **`pinned_base_sha`** must be a commit that carries the pinned spec. Today only `program/wave-1` does: PR #1 against `main` is open, and merging it is the operator's.
- **`build_worktree`, `autonomy` and `dispatch`** are set when `orchestrate-build` is authorized.
- **`parallel`** stays `false`.

---

## 2. The pinned spec identity

<a id="spec-identity"></a>
- **Path and hash.** `docs/2_canonical_spec.md`, SHA256 `778aeb29d5bc3da29f19dc82ef2b729029a5a2edb463cf0d8b2b2490062ee972`.
- **Commit.** `ca83f08bc5410f36417a7be3ebb0949cf0961a61` on `program/wave-1` ("Accept O5: ratification record applied, the spec is canonical").
- **Ratification.** The operator ratified the specification on 2026-11-11 (Q-23, option "Ratify"), together with rulings Q-63 to Q-74. The Status line reads "canonical, ratified by the operator on 2026-11-11 (Q-23), with Q-63 to Q-74 resolved".
- **Content.** The hash is the readiness-audited and ratified content `0bc8bee0e99b66b96c7e74c163a41f8ec77222a7cb03102b2239118aed071f7b` plus the 14 recorded insertions of [`o5-ratification-record.md`](2_canonical_spec_artifacts/o5-ratification-record.md) (SHA256 `332e74b7b7e59a1ea39349de739adfc771074c37aecb12d0b00dc1929374b439`). The insertions are the Status and Delta lines, [§0.5](2_canonical_spec.md#s0-5), the B.4 *Ruled* and *Noted at O5* marks and the §16.2 confirmation line. No requirement row, Appendix A row, count or tier changed (O5 acceptance record).
- **Readiness.** READY: the O4 audit with the O4r1 repair (`docs/planning/READINESS_REPORT.md`; `docs/planning/reviews/2026-11-11_O4r1_acceptance.md`).
- **Requirements.** 2,333 ids: C0 953 (round 1), C1 1,043 (round 2), C2 270 (round 3), C3 27 (round 4) and spec 40 (no round). Dispositions are 2,180 adopted, 152 revised and 1 merged (REQ-ARCH-907 into REQ-ARCH-1000).
- **Adopted contracts.** The contracts that [§0.1](2_canonical_spec.md#s0-1) adopts by reference are part of the specification at the commit it names (`72ae16c9f3b0fa0091c9bbdba9ca12310b9359f4`). The most load-bearing for decomposition is the normative implementation graph [`package-graph.csv`](2_canonical_spec_artifacts/package-graph.csv) (SHA256 `3af339234c371a57baf2c8fed6082bbaaccfa72234240f58355317864383fdab`: 57 packages, acyclic).
- **Amendments.** Any later change follows the spec amendment protocol of `decompose-spec` (amend the spec first, append-only ids, a manifest `## Spec amendments applied` line, an ADR) and needs the operator's approval. A ticket never restates or forks the design.

**Reading plan** (Phase 0). The spec is about 1.9 MB, so "read the spec in full" uses the read-only fan-out that Phase 0 allows.
- **The planning context reads:**
  - §0–§3 (lines 1–1100, about 140 KiB): front matter, rulings, architecture, tiers, gates, legs and budget;
  - §13.5 and §13.7, the build-process rows;
  - this file.
- **Appendix A** (about 416 KiB) is the committed per-requirement record decompose-spec partitions from (§3.5). Its nine columns are id, section, acceptance hook, part, tier, round, layer, disposition and reason. Parse it by script into the session's scratch, for example `awk '/^## Appendix A/,/^## Appendix B/' docs/2_canonical_spec.md | grep '^| REQ-'`. Do not page it into context.
- **Read-only subagents each read one plane's part sections** (§4 Foundation 89 KiB; §5 Run 127; §6 Model 24; §7 Compute 54; §8 Authority 90; §9 Harness 189; §10 Coordination 61; §11 Measurement 125; §12 Surfaces 96; §13 Platform 90). Each returns a compact map of its parts: contract anchors, C0 rows by group, seams, dependencies and the shared decisions not to cut.
- **There is no product code.** The integration anchors are the design-note lines each part cites (§0.1 item 5). Record "re-confirm at build time" against each.

---

## 3. `req_id_pattern`

<a id="req-id-pattern"></a>
```
req_id_pattern: REQ-[A-Z]+-[0-9]+
```

The spec states it in [§0.2](2_canonical_spec.md#s0-2), and it is derived from the ids: `REQ-`, a family of capital letters (ARCH, DX, EVAL, HST, IMP, KRN, OBS, ORC, PLAT, POS, RUN, SCOPE, SEC), a hyphen and a decimal number. The kept check `docs/planning/work/O6/gen/req-pattern-check.mjs` (output in [§11](#self-check)) confirms:
1. All 2,333 Appendix A ids match `^REQ-[A-Z]+-[0-9]+$`.
2. The pattern's literal matches over the whole spec are exactly those 2,333 ids: no match is outside Appendix A, and no Appendix A id goes unmatched.
3. No match is the truncated prefix of a longer token: none is followed by a word character or `-<digit>`, and none is preceded by a word character.

**One validator behaviour to know.** `check-build-memory.sh` builds the spec's id set from the literal matches *plus* the ids it expands from range tokens, continuations and numbered lists (`spec_req_ids`, OF-21). Run verbatim over this spec, it yields 2,524 ids: the 2,333 plus **191 that are not requirements**. They are the unused ids of the two reserved blocks, 96 in REQ-ARCH-1400–1499 and 95 in REQ-ARCH-1500–1599, which the validator expands from those range tokens (spec lines 132 and 4965). The validator would therefore accept one of those reserved ids in a ticket or index row without warning. **The authoritative id set is Appendix A**: index and stamp only Appendix A ids, and treat any reserved-block id as an error.

---

## 4. Binding constraints and cross-cutting invariants (every ticket carries these)

<a id="invariants"></a>
Put these at the top of the manifest's `## Cross-cutting invariants`, citing the spec anchors, never restating the design. Every ticket's gap analysis re-checks them.

### 4.1 Library of parts (Q-20; G1-1, G1-3)

<a id="inv-parts"></a>
- **The part map.** 40 parts on the X1 part map, each separately adoptable, with a public seam, an example and a conformance contract ([§2.1–§2.3](2_canonical_spec.md#s2-3)).
- **The standalone-required set.** 13 parts: `ledger`, `effects`, `budget`, `model`, `sandbox`, `authority`, `keystore`, `hosting`, `trace`, `evals`, `experiments`, `documents` and `strategies`. Each ships its own conformance kit and a smallest adopter with no kernel.
- **The kit rule.** Every part ships its docs page and a conformance kit at its tier, staged S0–S4 per REQ-KRN-221. S5 (one foreign loop) applies from C1, and S6 (a live leg) only to parts with a real backend.
- **The normative graph.** The implementation graph is [`package-graph.csv`](2_canonical_spec_artifacts/package-graph.csv) and its AdoptionGraph invariants 1–8 ([§2.4](2_canonical_spec.md#s2-4)):
  - `contracts` holds only inert types, and TypeBox is its one runtime dependency;
  - no standalone part imports `kernel`, `compose`'s implementation, `server`, `web` or another composition;
  - compositions use public exports only, and any hook they need becomes a typed public seam with a dated deprecation policy;
  - satellites are never imported by a core part, and a part's third-party runtime dependencies sit only in its satellites (compositions and tooling packages may carry curated ones directly);
  - factories are `createX(config, deps)`, and importing a module has no side effects;
  - native helpers sit behind the exec boundary, with no install scripts;
  - the graph is acyclic, and its injected-violation check is a CI gate (LV-11);
  - every published composition carries a bound-part census with a missing-binder mutant (ADR-34).
- **Product defaults live in compositions.** The kernel and the reference agent are optional compositions. Product defaults (sandbox on, budgets on, deny-first) live in the `reference-agent` and `sdk` compositions (G1-3).

### 4.2 Enforced safety by default (Q-41; Q-42; Q-43; Q-48)

<a id="inv-safety"></a>
- **Default-on and fail-closed.** Every agent-spawned command runs in the default-on local sandbox. If enforcement cannot be established, the command is refused with a typed reason, never run unsandboxed. Weaker modes exist only as named capabilities granted through `authority` and recorded on the run (Q-41).
- **No bypass by acknowledgement.** No acknowledgement switches off approval of unsandboxed execution (O3 delta; INJ-04f expects a typed refusal in both branches, [§3.4.1](2_canonical_spec.md#s3-4-1)).
- **Platforms.**
  - Windows refuses at C0 (Q-42).
  - macOS uses `/usr/bin/sandbox-exec` at a fixed path, re-checked at each macOS major (Q-43).
  - Linux is claimed only if LV-12 passes (Q-58).
- **Current authority** ([§2.5](2_canonical_spec.md#s2-5) invariant 2). Every new action needs current authority. History, receipts, mirrors, imports, prose and earlier approvals never confer it. Generations are checked in the dispatch marker's transaction, and complete mediation holds ([§2.8](2_canonical_spec.md#s2-8)).
- **Encryption from the first write** ([§2.5](2_canonical_spec.md#s2-5) invariant 3; Q-48). Captured content is encrypted under its erasure scope's key, and plaintext captured content is never stored. Release to a non-run recipient needs an explicit recorded `plaintext:true` decision.
- **The stated residual.** At C0, admitted egress can carry model-derived private context hidden inside an allowed request. This is bounded impact, not injection immunity.
- **Deny-by-default egress and the credential lists.** The C0 read default refuses `heniochos/credential-stores@1` and `heniochos/credential-files@1` ([Appendix D.2](2_canonical_spec.md#appx-d)).

### 4.3 One ledger identity (Q22-4 A; Q22-5 A; thesis T1)

<a id="inv-ledger"></a>
- **One record, many projections.** Every run, native or hosted, has one record in the run ledger. Trace, search and eval are derived projections with declared lag and loss, never a second source of truth (ADR-05).
- **Streams and stores.** Every durable record lives in exactly one stream of one StoreScope. Run, control and recovery records of a scope commit in one transactional store (D1). The keystore is a separate database (D2), excluded from ledger backups ([§2.6](2_canonical_spec.md#s2-6)).
- **The runtime/harness seam is first-class** ([§2.1](2_canonical_spec.md#s2-1); REQ-ARCH-101). Harness-plane parts keep no durable state of their own and are rebuilt from Run-plane facts.
- **Separate facts.** Accepted, performed and stopped are separate durable facts. A terminal subject never receives later facts. State is durable before it is visible. An unknown is typed, never fabricated or reported as zero ([§2.5](2_canonical_spec.md#s2-5)).

### 4.4 Live-first acceptance (Q-19; Q-56; Q-63)

<a id="inv-live-first"></a>
- **The live core.** Round 1 is the live-verified core: a real model, a real sandbox, a real ledger and one eval. It is built spine-first, and its first live gate (GATE-LIVE-0) runs as soon as the pre-G0 build set has landed, before the rest of the round's tickets. That order is the structural guard against a round whose first live run comes after its last ticket ([§3.3](2_canonical_spec.md#s3-3); REQ-ARCH-1201 as revised).
- **No false passes.**
  - No ticket marks a held requirement or an open observation obligation as passed (REQ-ARCH-1212).
  - A hold is never reported as a pass, and no gate reports a row it did not run (REQ-ARCH-1202, -1300).
  - A not-scorable cell is missing data, counted separately. A cell designed to be not-scorable never holds a row, and an unexpected one does ([§3.4.1](2_canonical_spec.md#s3-4-1)).
- **Fixture acceptance never closes a C0 row.** Per-part kits alone never close a C0 requirement. COMPOSED rows close only on their composed leg. HOST and CI rows close bound to a composed run's build and stores, or, for LV-12, to its source commit and helper digest (SR-03; REQ-SCOPE-300 as revised). NONE rows close at their own layer and are listed as not live-verified (Q-63).
- **No blanket waivers.** No C0 leg is closed by blanket acceptance, "carry" or "document-and-proceed". A waiver needs an operator ruling recorded with the leg named (REQ-SCOPE-316).
- **The composition census.** CI fails when a registered part, tool, hook or surface entry has no production call site (REQ-SCOPE-301).

### 4.5 Confidentiality (REQ-SCOPE-102, -103, -104, -112; Q-60; Q-61)

<a id="inv-confidentiality"></a>
These are the standing build rules for every ticket, in the generic wording, which Q-61 allows only in internal hand-offs and build prompts such as this file and the ticket contracts. Published product surfaces (docs, READMEs, release notes, package metadata) use only a neutral phrase such as "contains no third-party proprietary material" and never refer to a prior project.
1. **The invariant.** No Heniochos artifact names, paths, quotes or cites the proprietary prior project (REQ-SCOPE-102; OL-015, OL-073). That covers code, docs, tests, fixtures, sample data, prompts, package metadata, commit messages, branch and tag names, and PR bodies. Nothing is copied or adapted from the withheld corpus, and no withheld content is sent to third-party model or sandbox APIs (REQ-SCOPE-104).
2. **The local sweep.** Before every commit and every push, run the local term sweep with `CONF_TERMS` set to the primary checkout's absolute term-list path. From a build worktree:
   - before a commit: `CONF_TERMS="<primary checkout>/local-only-docs/confidentiality-terms.txt" bash docs/planning/tools/confidentiality-sweep.sh --staged`;
   - before a push: the same without `--staged`.

   The primary checkout is today `~/Heniochos`. The sweep fails closed on a missing or empty list and reports locations only (contents, paths, commit messages and refs). Until the build's own sweep lands, sweep a PR title, body or comment saved to a scratch file before posting it with a count-only match, `grep -c -i -f "$CONF_TERMS" <file>`, which must print 0. When the build's own REQ-SCOPE-103 sweep lands, it replaces both under the same rule. It also covers stdin, `npm pack` output and tracked archives. It runs on LV-11 on the operator's local runner and is never a hosted-CI job.
3. **Off-limits paths.** Build contexts never open, create or edit `local-only-docs/` or a term list. The sweep reads the list; the context never does (REQ-SCOPE-112).
4. **No term-list digests (REQ-ARCH-1504, as the spec words it).**
   - **The rule.** No file committed after Q-60 (2026-11-10) records an unkeyed digest or a byte length of a local-only term list. Such a record states only the term list's presence and its term count (Q-60).
   - **The check.** LV-11 checks, locally and by location only, that no tracked file other than the exempt line contains the current term list's SHA-256 digest or a prefix of 8 or more hex characters of it. The check covers the term list's digest only. REQ-ARCH-1504 does not govern digests or byte lengths of other local-only files.
   - **Exempt by path:** `docs/research/A1_artifacts/local-input-hashes.txt` line 41, which A1's 2026-11-10 addendum supersedes.
   - **Exempt by location:** the three pre-Q-60 records that Appendix B.4 lists by path and line: `docs/planning/DECISIONS.md` line 199, `docs/research/A1_inputs_and_obligations.md` line 81 and `docs/planning/registers/observation-obligations.csv` line 25.
   - **Until when.** Both exemptions hold until the operator's publication-time purge decision, which Q-74 carries to the first public release gate ([§7.5](#release-gate)). A ticket never edits those frozen records.
   - **The tool.** Never run `docs/planning/tools/hash-local-inputs.sh` in a build context.
5. **Identifier names** come from the spec's glossary and registries, never from spike code or withheld material (REQ-SCOPE-106 as cited in §13.5).

### 4.6 Spikes are throwaway (Q-17; OL-079; REQ-SCOPE-106)

<a id="inv-spikes"></a>
- **Never part of the build.** `spikes/` is never a workspace member, an import target, a build dependency or a published file, and a build check fails if product code imports from it. Notes cite spike measurement sheets, never spike code. Spike trees may be deleted after this hand-off (CONVENTIONS §9.1); deleting one is the operator's decision.
- **Consumed branches.** The three consumed spike branches are never pushed or re-created ([Appendix D.2](2_canonical_spec.md#appx-d); Q-58).

### 4.7 Secrets (REQ-SCOPE-107; OL-080)

<a id="inv-secrets"></a>
- **Where credentials live.** Only in the gitignored repository-root `.env` (names in `.env.example`), loaded with `node --env-file=<primary checkout>/.env …`. They are never printed, logged, passed as a command-line argument or written to a tracked file.
- **What records hold.** Ledgers, run ledgers, PR bodies and readouts record `provided: yes/no` only.
- **The sweep.** Before submitting, run `node --env-file=<primary checkout>/.env docs/planning/tools/secrets-sweep.mjs` (0 hits) until the build's own REQ-SCOPE-107 scan lands.
- **On a leak, stop.** A leaked secret stops the build for rotation; history rewriting is not the remedy.

### 4.8 Reserved strings

<a id="reserved-strings"></a>
These are reserved and normative by reference ([Appendix D.2–D.3](2_canonical_spec.md#appx-d)). A ticket uses them exactly and never invents a sibling:
- **Event registry:** `event-registry.csv` (444 rows) completed by X1r1's `canonical-event-registry.csv` (550 rows).
- **Closed value domains:** `reserved-values.csv` (193 rows across 22 domains), plus `vocabulary-migrations.csv`.
- **Approval contract:** `heniochos/approval-continuation@4` with feature `approvals/continuation@4`.
- **Capabilities:** `capability@2`. `net.listen` and selector-fill need `capability@3` (ADR-29), which no tier places yet. Until a tier places it, a port exposure is refused with a typed reason (REQ-SEC-526).
- **OTel mapping:** `heniochos/otel-genai@2`, with the `heniochos.*` attribute namespace (Q-55: cost stays Heniochos-namespaced).
- **Protocol profiles:** `heniochos/relay@1`, `pybridge@1` and `presentation@1`.
- **Credential lists:** `heniochos/credential-stores@1` and `heniochos/credential-files@1`.
- **Runner branches:** `codex/x4-lv12-<n>`, each used once.
- **Proposed ledger spellings:** `ledger.store.created`, `ledger.store.restored`, `ledger.maintenance.fence_taken`, `ledger.maintenance.fence_released` and `ledger.migration.step_applied`. They are admitted only when round 1 generates the schemas (D.3).
- **Only exact registered entries admit writes.** A namespace, wildcard or pattern match never registers a method or event and never confers authority.

### 4.9 Precedence, and the ratification rulings table

<a id="precedence"></a>
- **Order of precedence** inside the specification ([§0.1](2_canonical_spec.md#s0-1)):
  1. current operator rulings (DECISIONS);
  2. the synthesis rulings SR-01 to SR-22 ([§0.3](2_canonical_spec.md#s0-3); Appendix B.2);
  3. the contracts adopted by reference;
  4. the cited note anchors;
  5. the landscape survey.
- **Contradiction rulings.** A CR ruling (CR-01 to CR-48) governs any adopted text it contradicts (REQ-ARCH-1000).
- **The A-AC rows.** Where an A-AC row and a design contract disagree, the design contract governs, except that a stricter safety-bearing A-AC clause governs (the SR-11 precedence rule, [§5.6](#a-ac)).
- **The [§0.5](2_canonical_spec.md#s0-5) table** records rulings Q-63 to Q-74 and Q-23. **Wherever the specification calls one of those rows open, pending, proposed or awaiting the operator, the ruling governs.** The same holds for every earlier ruling in DECISIONS.
- **Q-23 ratified the ADR candidates.** §2.10's "candidate … for ratification at O5 (Q-23)" ADRs were ratified with the specification. Each keeps its refresh condition, and none authorizes implementation.
- **Do not edit these passages.** The text below still reads as open, but a recorded ruling settles it. A ticket follows the ruling. A ticket never edits the spec to say so, because that is an amendment, and none is needed.

<a id="settled-wording"></a>
| Spec location | Wording that still reads as open | Settled by |
|---|---|---|
| REQ-RUN-220 ([§5.1](2_canonical_spec.md#req-req-run-220), line 1498) | "plaintext captured content is never stored (subject to the operator's ruling on open question 1)" | **Q-48**, "Yes, from C0": encrypted under the erasure scope's data key from the first write; never plaintext |
| REQ-PLAT-112 ([§13.1](2_canonical_spec.md#req-req-plat-112)) | "respect the release-age floor (with any exception from Open question 2 recorded)" | **Q-47**, "Exempt after review": a security release may skip the seven-day floor after a recorded review (advisory, release notes, checksum or provenance) |
| §3.2 (lines 860 and 866); Front-matter O3 delta (line 5) | "Whether the trigger fires … is the operator's at O5 (O2-Q4)"; "presented at O5 with O2-Q4" | **Q-65**, keep one round; the fallback stays armed on decompose-spec's own count ([§5.4](#fallback)) |
| §3.1 (line 810) | "The operator confirms the round-1 size at O5 (O1-Q4)" | **Q-64**, confirm 953 |
| §0.3 SR-03 (line 254); §3.5 (line 960) | "Operator confirmation is proposed as O1-Q1"; "O1 proposes O1-Q1 for the operator at O5" | **Q-63**, confirm: the 62 NONE rows stay in C0, closing at their own layer, listed as not live-verified |
| §3.4.1 LV-12 item (line 939) | "A Linux development environment … which the operator decides at O5 (O2-Q7b)" | **Q-66**, no: keep Q-58's three jobs |
| §3.9 (line 1023); §11.2 (line 3665); §14.1 S-l (line 4845); §15.2 R-18 (line 4902) | "chosen by the operator at O5 (O2-Q7a)"; "The operator chooses at O5"; "once the operator has chosen the execution backend"; "unless the operator chooses E2B templates" | **Q-67**, E2B templates inside the one C1 remote backend, under the existing account; Docker stays held; each paid E2B leg needs its own approval under Q-17 and the C1 cap |
| §8.5 (line 2516); §2.10 ADR-35 | "Q-14 … is confirmed at O5"; "Q-14 at O5" | **Q-68**, Q-1 to Q-15 final as stated in §16.2 |
| §13.3 (line 4607); REQ-PLAT-600 ([§13.3](2_canonical_spec.md#req-req-plat-600)) | "Apache-2.0 (Q-11, working hypothesis for O5)"; "the O5-ratified licence recommendation (Apache-2.0 proposed)" | **Q-68** (Q-11 final: Apache-2.0) |
| §13.3 (lines 4609–4613) | OBS-L4-002 "stays with O5"; OBS-L4-003 "O5 and the first release gate"; "presented at O5" | **Q-74**, carried to the first public release gate as HUMAN rows ([§7.5](#release-gate)) |
| §15.2 R-19 (line 4901) | owner "operator (O5)" | **Q-69** confirms OL-108 (no hosted SaaS in spec 1) as a non-goal. R-19's re-check trigger stays as written |
| §16.2 (column "Ready for O5") | "ready for final confirmation at O5" | **Q-68**, confirmed final (line "Confirmed final at O5 (Q-68, 2026-11-11)") |
| §2.10 status vocabulary (line 710); B.5 | "candidate … for ratification at O5 (Q-23)" | **Q-23**, ratified with the spec |
| §1.3 (line 371); §8.2 (line 2353) | "O5 presents its date as an information item"; "listed for O5 as an information item" | Noted at O5 (B.4). No ruling was asked. The overlap matrix goes to round 2 ([§8.3](#overlap-matrix)), and the keychain cut stands (REQ-SEC-433 as revised) |
| §2.10 ADR-32 refresh | "signing ratification (O5)" | Not ruled at O5. Carried to the first public release gate with OBS-L4-001 (operator approval of signing custody, [§7.5](#release-gate)) |
| §13.1 (line 4516) | "O3 proposes that the coordinator re-own [OBS-L1-003] to O6, for each round's release-fact reads" | Carried as an event-driven release-fact read of every round ([§8.1](#obl-002)) |

### 4.10 Out of scope for every ticket

<a id="out-of-scope"></a>
- **No C4 work.** That means no visual builder, enterprise identity, cloud templates or model–harness co-evolution. No requirement is placed at C4 ([§3.1](2_canonical_spec.md#s3-1)).
- **The seven §1.5 non-goals** (Q-69): OL-050, OL-104 and OL-106 to OL-110. Each keeps its REQ-POS-1403 re-check trigger.
- **No statistical reproduction claims in spec 1** (Q22-9 A). No confirmatory or value claim at C1 (the Q-50 addendum).
- **No second remote backend or local microVM** (Q-51). No Gemini credential (Q-49). No Docker repair or prune (the Docker hold).
- **No publication.** Round 1 publishes nothing (REQ-ARCH-1210), and nothing is published before an operator-approved release gate.
- **No hosted-CI confidentiality sweep** (REQ-SCOPE-103).

---

## 5. Tiers, rounds and acceptance layers

<a id="tiers"></a>
### 5.1 Tiers and rounds

| Tier · round | Requirements | Decomposed as |
|---|---:|---|
| C0 · 1 | 953 | this seed: one spine-first round (Q-56, Q-64) |
| C1 · 2 | 1,043 | two `mode=extend` rounds, 2a and 2b, each with its own live gate (REQ-ARCH-1209) |
| C2 · 3 | 270 | one `mode=extend` round |
| C3 · 4 | 27 | one `mode=extend` round |
| spec | 40 | no round: manifest-level rules ([§5.7](#spec-tier-rows)) |
| **Total** | **2,333** | |

- **Placement.** Every requirement has exactly one tier and one round, and any later slice is recorded as "later: …" (REQ-ARCH-1200). The tier DAG (95 nodes) and the package graph are acyclic, with no edge to a later tier ([§3.1](2_canonical_spec.md#s3-1); `o4r1-graph-check.txt`).
- **The round-1 index.** Under `### Round 1`, each of the 953 C0 ids gets one row naming its ticket, and each of the 40 spec-tier ids one row owned by `deferred(spec)` ([§5.7](#spec-tier-rows)). The 1,340 C1–C3 ids go in the deferred table as `deferred(round-2)`, `deferred(round-3)` or `deferred(round-4)`. Round 2's own extend splits its ids between 2a and 2b by part, per [§3.9](2_canonical_spec.md#s3-9). With `req_index_literal_from: 1`, the validator's "indexed twice" check spans every parsed round. So each later extend **re-owns** its ids' round-1 `deferred(round-N)` rows by amending them to its ticket ids, and never lists those ids again under its own banner.
- **No C0 ticket implements a later slice early.** A C0 row whose tier cell in its part table reads "C0 · 1; later: …" is implemented only to its C0 slice; the later slice is its later round's work.

### 5.2 Round 1: 953 C0 requirements, one spine-first round

<a id="round-1"></a>
- **Composition: 21 parts with a C0 package** ([§3.2](2_canonical_spec.md#s3-2)):
  - Foundation: `contracts`, `compose`, `documents` (the `documents-yaml` satellite only) and `testkit`;
  - Run: `ledger` (SQLite through `node:sqlite`), `effects` and `budget`;
  - Model: `model` (the Anthropic Messages dialect through the AI SDK provider layer);
  - Compute: `sandbox` (local) and `egress` (minimal);
  - Authority: `authority` (minimal own engine) and `keystore` (custody child process);
  - Harness: `context`, `tools`, `instructions`, `verify`, `strategies` and `kernel`;
  - Measurement: `evals`;
  - Surfaces: `reference-agent` and `sdk`.
- **Satellites and cross-cutting labels.** The C0 satellites are `model-aisdk`, `tools-mcp`, `sandbox-local`, `sandbox-linux` and `documents-yaml`. `identity` is a 22nd logical part with 22 C0 rows but no C0 package: its rows are implemented in `authority`, `keystore` and `ledger` (§8.5). Three further labels carry C0 rows: `platform` (104), `docs` (21) and `spec-process` (3).
- **Domain and host.** The domain is coding only (G1-5). The host is the operator's Mac: macOS 14.4 (23E214), arm64, Node v26.13.0. It stays on that build through round 1 (§3.7).
- **The spine is built first.** It is the 178 C0 rows marked `x4_spine`: 154 with a live-executed source layer and 24 placed by a fixed ruling ([§3.3](2_canonical_spec.md#s3-3)).
- **The pre-G0 build set** is the dependency closure of the GATE-LIVE-0 legs, not the spine alone (REQ-ARCH-1201 as revised). Its proxy, the C0 rows with a GATE-LIVE-0 hook, is 596 rows with the spec-process rows excluded or 597 with REQ-PLAT-615 counted (`sizing-o3.txt`, `o3r1-sizing.txt`). The true closure is larger, and **decompose-spec computes it in Phase 1** from its dependency DAG. Order the chain so that the closure lands first, then the GATE-LIVE-0 marker, then the rest.
- **Ticket kinds.**
  - Part tickets are *deterministic*: unit and integration tests plus the part's kit stage.
  - Leg tickets are *agentic*: each live leg's harness, data, scripted injections and evidence report. They are repeat-scored (LV-01 at K = 3) against the 12 public synthetic TypeScript cases with protected tests, which SETUP must define as the benchmark fixture.
  - Each leg ticket names every injection or seeded condition its mapped rows' predicates need (REQ-ARCH-1301).
- **The recall residual** ([§3.4](2_canonical_spec.md#s3-4)). X4r1's sample found about 14% of composed rows needing a condition their leg never defines. Before writing each leg ticket, check every one of its rows against `leg-corrections.csv` and the row's own text. Likely gaps are REQ-KRN-126, REQ-RUN-321, REQ-RUN-334 and REQ-SEC-406. A row whose condition stays undefined is recorded as unscorable on that leg, never passed. A new cell is unfunded and returns to the operator (Q-57).

### 5.3 The gates and the live legs

<a id="gates"></a>
- **Two milestone gates** become GATE marker files with their thresholds quoted verbatim from the spec, recorded before the gated work begins:
  - **GATE-LIVE-0** (REQ-ARCH-1300 as revised, with gate condition **G0-01t**) runs:
    - LV-01 on three cases, one of which is the seeded tamper case, with the scripted protected-file edit (§3.4.1);
    - LV-02, LV-03, LV-05, LV-10 and LV-11;
    - LV-08's model-free cells over the gate's stores.

    It closes **118 of the 178 spine rows**.
  - **GATE-LIVE-1** is the round-1 exit under REQ-ARCH-1502's one rule. Every C0 row is re-checked on its mapped leg there.
- **The spine split is 118 / 44 / 5 / 11:**
  - 118 at GATE-LIVE-0;
  - 44 only at GATE-LIVE-1, including REQ-SCOPE-300, with REQ-PLAT-413 borderline;
  - 5 only on LV-12: REQ-SEC-103, -900, -902, REQ-PLAT-108 and -224. They are conditional on a Linux claim and never block exit;
  - 11 at no live gate (the NONE spine rows).
- **The exit statuses** are pass, hold, not-live, platform-held and release-gate (§3.2 `RoundOneExit`). The LV-12-only and LV-14 rows never block exit. If LV-12 fails within Q-58's three jobs, the 15 LV-12 rows are reported `platform-held` and carry to the next round that runs a Linux leg (Q-66). The 21 release-group NONE rows are reported `release-gate`.
- **The 14 live legs** ([§3.4](2_canonical_spec.md#s3-4); `live-legs.csv` and `leg-corrections.csv` adopted by reference, as amended by §3.4.1). C0 rows by first leg:

| Leg | C0 rows (first leg) | Gate | Model |
|---|---:|---|---|
| LV-01 composed coding eval | 221 | 0 (3 cases incl. tamper), 1 | Haiku 5.5 |
| LV-02 SIGKILL and resume | 97 | 0, 1 | Haiku 5.5 |
| LV-03 sandbox probes | 43 | 0, 1 | Haiku 5.5 (5 runs) |
| LV-04 durable approvals | 83 | 1 | Haiku 5.5 |
| LV-05 broker-only model route, egress | 44 | 0, 1 | Haiku 5.5 |
| LV-06 compaction | 39 | 1 | Haiku 5.5 |
| LV-07 AGENTS.md, skill, MCP | 53 | 1 | Haiku 5.5 |
| LV-08 keystore destroy and ratchet | 30 | 0 (model-free), 1 | none |
| LV-09 standalone adoption from tarballs | 30 | 1 | Haiku 5.5 |
| LV-10 budget ceilings and cancels | 59 | 0, 1 | Haiku 5.5 |
| LV-11 real pipeline on the operator's local runner | 149 | 0, 1 | none |
| LV-12 Linux helper on a recorded ubuntu-24.04 image | 15 | 1, Linux claims only | none |
| LV-13 docs and examples against tarballs | 28 | 1 | Haiku 5.5 (few calls) |
| LV-14 Windows typed refusal | 0 as first leg | 1 | none |
| NONE | 62 | — | — |

The counts are computed from Appendix A's hook column by `docs/planning/work/O6/gen/appx-stats.mjs`. The C0 path kinds are 647 COMPOSED, 74 HOST, 170 CI and 62 NONE ([§3.5](2_canonical_spec.md#s3-5)).

### 5.4 Q-56's fallback, armed on decompose-spec's own count (Q-65)

<a id="fallback"></a>
- **The trigger.** If the Phase-4 critique finds overflow, or more than **about 85 implementation tickets**, round 1 splits into 1a and 1b (Q-56):
  - **1a** ends at GATE-LIVE-0. It is defined as **the dependency closure of the GATE-LIVE-0 legs**, never the 178-row spine (Q-65; REQ-ARCH-1201);
  - **1b** is the remainder, planned with `mode=extend` after 1a's results (OBS-X4-002).
- **What counts.** The count is implementation tickets only. It never includes the gate markers, the HUMAN markers, SETUP or the tail rows (OBS-X4-002).
- **Co-location.** The 111 restated A-AC rows co-locate with their twins and add no ticket of their own ([§5.6](#a-ac)). Q-65 recorded this as the basis of the count.
- **Estimates.** X4's method gives 87 · 78 · 60 tickets at the three bands, and 86 · 77 · 59 with the three spec-process rows excluded (`o3r1-sizing.txt`). These estimate the count; they do not decide it.
- **If the fallback fires**, record it in `## Decomposition decisions` with the count, write 1a's chain under `### Round 1`, and write 1b as skeleton tickets after the GATE-LIVE-0 marker (`Kind: skeleton`, no run line). Any smaller bound must keep the spine and every safety-bearing row, by a published class rule *and* a full-text row review (REQ-ARCH-1304).

### 5.5 Acceptance layers, and how rows map to tickets

<a id="layers"></a>
**The four layers** ([§3.10](2_canonical_spec.md#s3-10)) are engineered → fixture-verified → live-executed → public. An AC tag states the layer the AC must reach (BM-STATUS-01), and the `acceptance_layer` column is the highest layer the row's own round-1 path reaches (SR-22). No C0 or spec row is `public`.

<a id="row-mapping"></a>
| Row class (C0) | Rows | Owning ticket | AC layer in the ticket | Closes at |
|---|---:|---|---|---|
| COMPOSED | 647 | The part ticket that implements it: deterministic tests at fixture layer, plus an AC naming its leg | `fixture-verified` in the part ticket; `live-executed` in the leg ticket's evidence | its leg at GATE-LIVE-0 or GATE-LIVE-1 |
| HOST | 74 | The part ticket. The host cell (LV-03, LV-08, LV-12, …) is in the leg ticket | `fixture-verified` | bound to a composed run's build and stores at the same gate; LV-12 rows bound by `sourceSha` and helper digest (SR-03) |
| CI | 170 | The part or platform ticket that adds the check. LV-11 runs the real pipeline | `fixture-verified` | LV-11 over the composed build's artifacts |
| NONE · review | 13 | The owning part ticket's engineered review AC | `engineered` | review at the first release gate; listed as not live-verified |
| NONE · property | 12 | The part ticket: a fixture plus an API report over the composed build | `fixture-verified` | LV-11 where one exists |
| NONE · later | 16 | The part ticket, for the C0 refusal or unexercised slice | `fixture-verified` | live in the round that exercises the path |
| NONE · release | 21 | The platform or docs ticket that builds the artifact | `engineered` | the first operator-approved release gate, reported `release-gate` (REQ-ARCH-1502 (3)) |

Rows at C1 and later keep their owning note's target layer and are not round-1 work. The 62 NONE rows are listed by group in [§3.6](2_canonical_spec.md#s3-6).

### 5.6 The 111 A-AC rows (SR-11)

<a id="a-ac"></a>
- **Acceptance criteria, not tickets.** 111 C0 POS and SCOPE rows carry reason `A-AC` in Appendix A. Each is an acceptance criterion of its part, with no separate ticket. Assign it to the ticket that owns its part's twin requirement, and index it to that ticket.
- **Apply the SR-11 precedence rule while co-locating** ([Appendix B.2](2_canonical_spec.md#appx-b2)). The design contract governs a conflicting A-AC clause. Where the A-AC clause is stricter on a safety-bearing point (REQ-ARCH-1304's classes), it governs, and the design row is revised to it. That revision is a spec amendment for the operator, never a silent edit.
- **Record each further conflict** in `## Decomposition decisions` as a superseded clause, with both ids.
- **Candidate twins.** O1's TF-IDF candidates are in a gitignored work file (`docs/planning/work/O1/out/restate-candidates.json`). They are an aid only; co-locate by reading.

### 5.7 Cross-cutting labels and the 40 spec-tier rows (FND-O4-006)

<a id="cross-cutting-rows"></a>
- **`platform` (104 C0 rows).** Platform tickets cut by concern, early in the chain, because every part ticket builds on them:
  - the workspace and toolchain (pnpm workspaces, Turborepo and Vitest on the Node LTS lines; REQ-PLAT-100, -101, -105 and -106);
  - the dependency, licence and floor policy as CI checks (§13.2);
  - the test and CI pipeline that LV-11 runs (§13.5);
  - the release and governance artifacts, which close at the release gate.

  The Linux helper rows go with the `sandbox-linux` satellite ticket.
- **`docs` (21 C0 rows).** Each part ticket owns its own docs page (the kit rule). The cross-part docs and examples rows go to one docs ticket ordered before LV-13, which runs them against packed tarballs.
- **`identity` (22 C0 rows).** No package of its own. Each row goes to the `authority`, `keystore` or `ledger` ticket that implements it (§8.5).
- **`spec-process` at C0 (3 rows: REQ-PLAT-605, -615, -619).** All three are release-group NONE rows. They go to the release-artifact platform ticket and close at the release gate. REQ-PLAT-615 also carries a G0 hook.

<a id="spec-tier-rows"></a>
**The 40 spec-tier rows** (25 `spec-process`, 5 `contracts`, 10 `platform`) have no build round and get no implementation ticket. They were audited at O4 (READINESS_REPORT §8). Each binds the build as a manifest-level rule, and the round-1 index lists each one under `### Round 1`, owned by `deferred(spec)`:
- **Gate thresholds** (quoted in the GATE markers): REQ-ARCH-1201, -1202, -1300 and -1502.
- **Operating rules** (in `## Operating rules`):
  - REQ-ARCH-1208, -1305 and -1306 (envelope, concurrency, runner pushes);
  - REQ-ARCH-1209 and -1210 (round shape, release gate);
  - REQ-ARCH-1212 and -1301 (no held row passed; injections named);
  - REQ-ARCH-1304 (any smaller bound);
  - REQ-SCOPE-112 and -113 (this file's standing rules; Q-16 recording);
  - REQ-SCOPE-208 (N ≥ 5 or N ≥ 3 before a performance commitment);
  - REQ-SCOPE-315 and -316 (sizing; no blanket waiver).
- **Specification records that stay true of the spec:**
  - REQ-ARCH-231, -914, -915, -1000 (the CR register; REQ-ARCH-907 merged into it), -1001 to -1004, -1100, -1107, -1109 and -1200;
  - REQ-HST-249;
  - REQ-POS-120, -1400, -1402 and -1403 (positioning re-checks, carried as release-fact reads, [§8.1](#obl-002));
  - REQ-SCOPE-100, -101, -105, -207 and -317.

  An amendment must keep each of them true.

### 5.8 Later rounds (each a separate, separately authorized `mode=extend` round)

<a id="later-rounds"></a>
- **Round 2a (C1)** ([§3.9](2_canonical_spec.md#s3-9)):
  - server, identity (team), trust, profiles, trace, experiments (pilots only) and the remote sandbox (E2B);
  - the C1 slices coordination and hosting depend on: budget child carves and the controller, the scheduler's deadline waker, full egress, the Postgres ledger and full authority policy.
- **Round 2b (C1):** hosting, expose, coordination (subagents, workflows, local fleet and shared state), interop, web and the research composition.
- **Round 2's live legs:**
  - the four-leg demonstration (OBS-P12-004, T8's acceptance evidence);
  - the hosted conformance batches (OBS-H1-001…005, OBS-E3-002);
  - the Harbor pilot on E2B templates (OBS-E3-001; Q-67);
  - the crash matrix on Postgres;
  - the remote fence and E2B egress cells (OBS-S2-002/003);
  - E2's C1 experiments as pilots only.
- **Round 3 (C2):**
  - governed promotion and the production-to-dataset loop;
  - engine adapters (OBS-R6-002 also waits on a Docker repair approval);
  - participant governance, remote parentage and distribution;
  - XC-1's negatives (OBS-X4-003);
  - every confirmatory experiment, gated by OBS-X3-002 and the live A/A check (REQ-EVAL-252).
- **Round 4 (C3):** optimizers and code or package promotion, under their own budget decision.
- **Each later extend round re-owns its ids.** Each round's `mode=extend` decomposition re-owns that round's `deferred(round-N)` rows in the round-1 index ([§5.1](#tiers)), and never re-lists them.
- **Every later round** re-runs the C0 spine legs on the same named host as a regression (REQ-ARCH-1211). Public release happens only at an operator-approved release gate after a round's live exit.

---

## 6. HUMAN rows and gates for round 1

<a id="human-rows"></a>
These go into `## Human prerequisites` as HUMAN marker files, scheduled like tickets. Each has an owner (the operator), a trigger ticket, and the claims its dependents withhold. Paid legs carry `Live stage: operator-gated: <budget>`.

<a id="budget-r1"></a>
| H-row | What the operator does | Trigger (before) | Source |
|---|---|---|---|
| Round-1 budget (funded) | Nothing further: Q-57 funds a build-round-1 budget **capped at USD 162 at list price**, outside the Q-17 research cap. It covers 532 Haiku 5.5 run-equivalents (about USD 24.71 expected, 159.60 at the ceilings) plus the Q-58 runner lines (USD 0.69 worst case). The ticket records the funding and its conditions | SETUP | Q-57; §3.8 |
| Provider spend limit | Set an external provider-side spend limit on the model key. Without it, every paid job is blocked | the first paid leg | Q-57 condition; REQ-ARCH-1208, -1305 |
| GATE-LIVE-0 release | Release GATE-LIVE-0's share: 84 run-equivalents, about USD 3.90 expected and USD 25.20 at the ceilings | the GATE-LIVE-0 legs | Q-57 (released per gate, G0 first); §3.8 |
| GATE-LIVE-1 release | Release the remainder within the cap. Re-runs are manual and drawn from the allowance; failed attempts count. LV-04, -06, -07, -09 and -13 have no re-run allowance inside the cap | the GATE-LIVE-1 legs | Q-57; §3.8 |
| LV-12 pushes (up to 3) | Answer one focused question per push: exact source and workflow commits, an independent exact-commit review, the pre-push rechecks and a STOP-PAID release scoped to that run. Post-run checks cover one run, the head SHA, event push, attempt 1, the artifact hashes, `workflowSha` and `sourceSha`, and the image line. Each run uses a new branch `codex/x4-lv12-<n>`. Model-free, no secrets, at most 30 minutes | each LV-12 run | Q-58; Q-66; REQ-ARCH-1306 |
| LV-14 pushes (up to 3) | The same per-push question for the Windows typed-refusal jobs, at most 5 minutes each | each LV-14 run | Q-58; OBS-X4-004 |
| Any cell beyond the cap | A new cell (for example from the recall residual), a re-run outside the allowance, or any spend beyond USD 162 returns to the operator | as it arises | Q-57 |

Every paid round-1 leg runs under L7's concurrency limits: at most two live jobs, one live model request per job, no same-target concurrent performance probe, and jobs of at most 150 minutes. Each full coding run carries the USD 0.30 envelope (USD 0.90 for LV-06's long cases), enforced by the budget guard before each model call (REQ-ARCH-1208, -1305). The cap is a reservation bound. Nothing was spent in the specification program.

---

## 7. What the build inherits from the rulings

<a id="inherited"></a>
### 7.1 Linux and Windows (Q-58; Q-66; Q-42)

<a id="linux-windows"></a>
- **No Linux development environment** (Q-66). Linux is tested only in up to three GitHub-hosted ubuntu-24.04 jobs, model-free and without secrets (Q-58).
- **Supply terms.** Preinstalled runner parts are a recorded platform surface. The helper is built from round-1 source and hash-verified. Node is the official archive verified by `gpgv`. Other adopted artifacts clear the seven-day floor.
- **What C0 may claim.** C0 may claim Linux, in the measured mode only, if LV-12 passes. Until then, a Linux command that creates files or writes inside a workspace subdirectory is refused (REQ-SEC-103 as revised).
- **Windows.** Windows refuses at C0 (Q-42). LV-14 adds refusal evidence only.

### 7.2 E2B templates for C1 imported cases (Q-67)

<a id="e2b"></a>
- **The backend.** C1 imported Harbor cases run on E2B templates built from the imported images, inside the one C1 remote backend (Q22-8 A), under the existing account.
- **Approvals.** Each paid E2B leg still needs its own approval under Q-17 and "the C1 cap" (Q-67's words). No ruling or spec section defines that cap yet. It is the round-2 build budget the operator sets at the round-2 budget question ([§7.4](#round-2-budget)), and no E2B paid leg runs before that answer.
- **Precondition.** OBS-A2-004, the operator's statement of the E2B plan tier and credit, comes before the first E2B paid leg. It is a round-2 HUMAN row.

### 7.3 The Docker hold

<a id="docker"></a>
- **Docker stays held.** No Docker repair or install is approved (D-DOCKER, [§3.11](2_canonical_spec.md#s3-11); Q-67 leaves the hold unchanged), and no context ever runs a Docker prune (Q-53).
- **What waits on its own approval** (D-DOCKER): every row that needs a container environment. The spec's risk row R-18 ([§15.2](2_canonical_spec.md#s15-2)) names the dependent work, and each round's decomposition checks a row's own text before it schedules container work.

### 7.4 The round-2 budget question (O6 presents it; no answer is pre-filled)

<a id="round-2-budget"></a>
This is a HUMAN row at the head of round 2a, presented to the operator at round-2 planning, after round-1 exit, with round-1 actuals. Its source is the Q-50 2026-11-10 addendum, which reads: "O6 states the pilot budget figure from E2's pilot designs in round 2's funded scope, and presents it to the operator with the round-2 budget question. Spending waits for round-1 exit and that figure." [§3.9](2_canonical_spec.md#s3-9) carries the same two items.

**(a) The round-2 pilot budget figure: about USD 90 expected at cheap-tier list prices.** It is outside the Q-17 research cap, and every input is a planning assumption that the pilots themselves replace.
- **The S-d compaction pilot.** 30 cases × K = 2 × 14 arms, 840 trials: about **USD 39** expected, USD 218 at the ceiling (E2 §7.6; OBS-E2-001).
- **The pilot stages of E2 §8's C1 obligation designs.** E2 §8: "Each paid design starts with a pilot of about 10 % of its trials". The C1 designs total USD 514.07 expected (X4r1 §3.5): OBS-K1-001 80, OBS-K1-005 20, OBS-K3-001 250, OBS-K3-002 84, OBS-K4-009 0.07, OBS-K2-001 51, OBS-K2-003 15, OBS-P12-004 1 and OBS-H1-001 13. Their pilot stages come to about **USD 51.41** expected.
- **Ceilings.** E2 §8 states expected costs only. Each pilot's ceiling is printed by the planner before any spend (REQ-EVAL-218), and the release is per experiment.
- **Not in the figure:**
  - OBS-S3-003, which is round 1 under Q-57;
  - OBS-K4-008, which is C2;
  - OBS-K1-004, OBS-K2-006 and OBS-E2-003, which cost nothing beyond their parent experiments;
  - every confirmatory stage ([§8.4](#confirmatory)).
- **What the operator decides.** Whether OBS-P12-004 (the four-leg demonstration) and OBS-H1-001 (descriptive fidelity bounds) run in full at C1, at about USD 14 together, as mechanism measurements rather than confirmatory experiments. If they do, they are counted here and never again in (b) (X4r1 §3.5).

**(b) The separate round-2 live-verification budget, for the non-experiment cells.** The spec does not size it; size it at round-2 planning from round-1 actuals. It covers:
- the spine regression at round exit (REQ-ARCH-1211);
- the E2B cells (OBS-S2-002, -003);
- the hosted conformance batches (OBS-H1-002…005, OBS-E3-002);
- the remaining obligations X4-Q4 never funded: OBS-E3-001, OBS-K6-002, OBS-P11-002, OBS-R4-001, OBS-S5-002, OBS-W1-002, OBS-W1-003 and OBS-W2-002 (X4r1 §3.5; FND-X4r1-004).

OBS-I1-001 belongs to round 3's budget.

**How the question is presented** (REQ-ARCH-1002; FND-X3r1-002). Each option is checked against every applicable fixed ruling, read in full, with the ruling line recorded: Q-17, Q-50 and its addendum, Q-51, Q-57, Q-67 and Q22-9 A. An option that contradicts a ruling as worded is withdrawn as "requires reopening …; not asked here". The presentation states the expected cost against the ceiling, reads a cap as truncation, and says that the money is outside the Q-17 research cap. These are the presentation conditions applied to Q-50's re-presentation.

**Later budget questions.**
- **Round 3:** every confirmatory experiment. The S-d confirmatory run is about USD 394 expected (USD 2,184 at the ceiling) before its pilot re-plans it (FND-E2-011; X4:508). The confirmatory stages of the §8 designs come with it.
- **Round 4:** the optimizers.

Each is presented at its round's planning, and none is pre-filled.

### 7.5 The first public release gate: HUMAN rows (Q-74)

<a id="release-gate"></a>
- **What blocks.** These block only the first public release, never the build. Nothing is published before an operator-approved release gate after a round's live exit (REQ-ARCH-1210). Each becomes a HUMAN marker scheduled at that gate:
  - **OBS-L4-002**: trademark and common-law review of the name (Q-15 keeps it open; Q-68);
  - **OBS-L4-003**: maintainer and security staffing, and the private reporting route;
  - **OBS-L6-003**: deployment legal scope;
  - **the publication-time purge decision** (Q-60, Q-62; FND-O4-014). It covers:
    - A1's hash record line 41;
    - the landscape §3.3 lines 172, 176 and 177;
    - the frozen carriers in A4 and I1;
    - the three pre-Q-60 tracked records that carry a term-list digest prefix and that REQ-ARCH-1504 exempts by location: `docs/planning/DECISIONS.md` line 199, `docs/research/A1_inputs_and_obligations.md` line 81 and `docs/planning/registers/observation-obligations.csv` line 25 ([Appendix B.4](2_canonical_spec.md#appx-b4); [§4.5](#inv-confidentiality) item 4);
    - the digests of other local-only files in pre-Q-60 records.
- **Further release-gate rows** from the registers: OBS-L4-001 (the root quorum and the operator's approval of signing custody; ADR-32), OBS-L3-003, OBS-L3-004 and OBS-U2-001 ([§8.5](#obl-by-round)).

### 7.6 OBS-007: the recorded no-row exception (Q-71)

<a id="obs-007"></a>
- **What it is.** OBS-007 asked whether the local-only inputs were unchanged since the first inventory. Q-71 closed it **as moot**, with no evidence claimed: no spec claim depends on those inputs, and no local-only file is hashed again.
- **Why its row stays open.** No superseding register row is written, because the prefix rule would copy a digest prefix of the term list. Its register row (`observation-obligations.csv` line 25) stays as written, and DECISIONS Q-71 and the ledger carry the closure.
- **How to treat it.** It is the one register row that names no later owner, by design. The build never re-opens it, and no build check hashes a local-only file.

### 7.7 Standing limits on paid execution, accounts, publication and pushes

<a id="standing-limits"></a>
- **Paid execution.** Every paid job waits on its own build-time release under its round's budget. Round 1's is Q-57. Later rounds' budgets are separate questions. STOP-PAID stays in the specification program's work paths.
- **Accounts, plans and purchases.** No new account, plan, purchase, credential (Gemini, Q-49) or second sandbox backend (Q-51) without an operator ruling. Paid participants authenticate with API keys from `.env`, never a personal subscription login.
- **Installs.** No install outside the build's own declared dependencies under the release-age floor (Q-6, Q-47). No Docker repair or prune. No microVM runtime.
- **Publication.** Nothing is published: no npm publish, no public repository, no release notes, no upstream proposal (Q-55) and no external post, until an operator-approved release gate.
- **Pushes and merges.**
  - Never push to `main`, and never merge without the operator.
  - Chain branches are pushed only under the operator's authorization of `orchestrate-build`.
  - Each runner push is its own focused question (REQ-ARCH-1306).
  - The three consumed spike branches are never pushed or re-created.
- **Harness.** One harness and model per session, recorded in each run ledger header (BM-HARNESS-01). A change of harness or model happens only at a ticket boundary, on the operator's words.

---

## 8. The obligations the build carries

<a id="obligations"></a>
After this unit's register proposals merge, no register row routes active work to a program unit. Every live finding and obligation names a build round, decompose-spec's mapping (seed mode, before round 1), the first public release gate, or an event-driven re-check with its trigger. The complete list, by id, owner and round, is [`decomposition-prompt_artifacts/build-owned-rows.csv`](decomposition-prompt_artifacts/build-owned-rows.csv), generated from the simulated merge of [`current-register-proposals.md`](decomposition-prompt_artifacts/current-register-proposals.md). REQ-ARCH-1212 asks that the hand-off carry every observation obligation with its build round; that file does so. Each round's decomposition reads its own rows from it and from the merged registers.

### 8.1 OBS-002 and the event-driven release-fact re-checks

<a id="obl-002"></a>
- **Every round's release-fact reads.** Every round, from round 1, re-runs the dated landscape and standards delta at its planning, before its live gate:
  - `node docs/planning/tools/delta-check.mjs --standards`, using shell GET only;
  - dispositions per CONVENTIONS §10.
- **The triggers.**
  - Scheduled: every round's planning.
  - Event-driven: a new tag or release in a pinned spec repository, a draft-schema commit, an SDK changing its supported-version list, a repository renamed, archived or relicensed, or an announced acquisition.
- **The readout.** A moved row is dispositioned `no impact`, `addendum` or `new finding`. A finding that changes a requirement is a spec amendment for the operator.
- **The rows it carries:**
  - OBS-002;
  - the positioning re-checks (REQ-POS-1400, -1402, -1403; OBS-P12r1-001…003; OBS-P10-004; OBS-K7-003);
  - OBS-L1-003 (`node:sqlite` stability, which re-opens the SQLite binding on an API change);
  - OBS-K4-006 (the first AI SDK provider-spec V5 release after its floor);
  - OBS-S1-003 (each macOS major, with LV-03 re-run);
  - every row whose owner reads "each round's release-fact reads" in the merged registers.
- **Named release-fact reads** (from the registers):
  - **round 1:** OBS-P2-001, for the compose kit: delta-check output for both pins and a re-read of Cordis's fiber unload, the HMR stage and DSH's vendor manifest at the then-current SHAs;
  - **round 2, positioning reads beside the overlap-matrix re-derivation:** OBS-P2-002 and OBS-P4-001 ($0 local VM spikes of the two sandboxes) and OBS-P6-003 (a re-read of two source files at the then-current pin);
  - **round 2, workflows kit:** OBS-P10-001 (LangGraph's durability default and the `@task` reapply path at the then-current pin);
  - **round 4:** FND-I2-003 (the optimizer integration pins).
- **The baseline** is the 2026-11-11 delta: `docs/planning/reviews/2026-11-11_O5_landscape_delta.md`.

### 8.2 OBS-003: adapter negotiation fixtures

<a id="obl-003"></a>
- **What each adapter declares.** Every protocol adapter declares its preferred revision, the older revisions it accepts, how it detects the peer's revision, and its typed refusal on no overlap. It records the negotiated revision in the run ledger (REQ-SCOPE-200; CONVENTIONS §10). Draft revisions sit behind explicit negotiation and a flag.
- **The fixtures.** OBS-003 becomes a fixture-verified negotiation test in the round that ships each adapter:
  - the stdio MCP client at round 1. It negotiates 2026-07-28 explicitly and never infers the revision from SDK default constants (REQ-ARCH-1103, C0).
  - At round 2: the dual-revision MCP client and server adapters (2026-07-28 with `server/discover`, and the 2025-11-25 handshake; REQ-SCOPE-201, C1), the ACP adapters (v1 preferred, v2 only behind negotiation and a flag), AG-UI and OTel GenAI.

  Each round re-checks the pinned revisions in `docs/research/A2_artifacts/standards-pins.csv` at its release-fact reads.

### 8.3 The overlap-matrix re-derivation at round 2

<a id="overlap-matrix"></a>
- **What remains.** Q-59's eight reads re-checked the five closest incumbents in code. The rest of P12 §5's 31-row overlap matrix is still at its wave-1 pins (FND-O2-113; FND-P12-012; B.4 information item, noted at O5).
- **When.** Round 2 re-derives it at its release-fact reads, by shell GET with captures, **before the four-leg demonstration** (OBS-P12-004, T8's acceptance evidence).
- **What follows from it.** A closed leg becomes a finding that updates REQ-POS-1400.

### 8.4 The C2 confirmatory experiments (Q-50 addendum; SR-10)

<a id="confirmatory"></a>
- **Pilots only at C1.** For each verdict-producing E2 §8 design, only its pilot (about 10% of its trials) runs at C1. Its confirmatory stage and its readout are C2, round 3. That covers OBS-K1-001 (and the T3 verdict it blocks), OBS-K2-001, OBS-K2-003, OBS-K3-001, OBS-K3-002 and OBS-E2-002.
- **What waits for C2.**
  - OBS-K1-004's freeze of `default@1` needs at least 299 trials from OBS-K1-001's full run, so it waits for C2.
  - REQ-EVAL-235, -236 and -250 keep their C1 pilot slices, and their confirmatory parts are C2. REQ-EVAL-252 is C2.
  - T3's value readout is C2. No confirmatory or value claim is made at C1.
  - OBS-X3-002's bootstrap calibration gates the first confirmatory experiment.
- **C1 rows that wait on confirmatory readouts.** Rows such as REQ-KRN-426 and REQ-KRN-541 close at C1 on the pilot or fixture evidence their own text names, and carry no confirmatory claim until C2.

### 8.5 Rows by owner after the merge

<a id="obl-by-round"></a>
The counts are over every register row that stays live after the simulated merge (open or deferred findings, open or carried obligations: 558 rows, plus OBS-007), by the earliest owner each names. One function (`ownerClass` in `docs/planning/work/O6/gen/lib.mjs`) computes this table, the proposals header and the `earliest_owner` column of [`build-owned-rows.csv`](decomposition-prompt_artifacts/build-owned-rows.csv). A clause that begins with the release gate, decompose-spec's mapping or "each (build) round's release-fact reads" is that class; otherwise the class is the earliest build round the clause names (`simulate-merge.mjs`).

| Earliest owner after the merge | Live rows |
|---|---:|
| decompose-spec's ticket mapping (seed mode, before round 1) | 2 |
| build round 1 (many through decompose-spec's seed mapping to a ticket and leg) | 232 |
| build round 2 (2a and 2b) | 246 |
| build round 3 | 53 |
| build round 4 | 4 |
| each round's release-fact reads, from build round 1 | 12 |
| the first public release gate | 9 |
| **Total** | **558** |

- **OBS-007** is the recorded exception ([§7.6](#obs-007)).
- **Two rows close at decomposition itself**: OBS-X4-002, the fallback test on decompose-spec's own count, and FND-O1-011, the count replacing the sizing estimates. Other mapping work is stated in this file without a register row of its own:
  - co-locating the A-AC rows;
  - assigning the platform, docs and identity rows;
  - checking each leg's rows against `leg-corrections.csv`;
  - computing the 1a closure if the fallback fires.

---

## 9. Pointers

<a id="pointers"></a>
- **Research index:** spec [Appendix C](2_canonical_spec.md#appx-c), with every accepted note by unit and its requirement count.
- **Outline trace:** [`docs/OUTLINE_TRACE.md`](OUTLINE_TRACE.md) (115 obligations), and its superset in spec [Appendix F](2_canonical_spec.md#appx-f).
- **Registers:** `docs/planning/registers/`. Findings, observation obligations, requirement map, sources, resource log and dispatch, with `README.md` for the vocabularies. After this unit merges, the live rows are listed in [`build-owned-rows.csv`](decomposition-prompt_artifacts/build-owned-rows.csv).
- **Decisions:** [`docs/planning/DECISIONS.md`](planning/DECISIONS.md) (Q-1 to Q-74 with every addendum); spec §0.5 and Appendix B.
- **Readiness:** [`docs/planning/READINESS_REPORT.md`](planning/READINESS_REPORT.md), and the acceptance records `docs/planning/reviews/2026-11-11_{O4,O4r1,O5}_acceptance.md`.
- **Landscape delta (2026-11-11):** [`docs/planning/reviews/2026-11-11_O5_landscape_delta.md`](planning/reviews/2026-11-11_O5_landscape_delta.md). The O1 delta is in [`standards-delta.md`](2_canonical_spec_artifacts/standards-delta.md).
- **Normative artifacts:**
  - [`package-graph.csv`](2_canonical_spec_artifacts/package-graph.csv);
  - X4's placement and leg CSVs under `docs/design/X4_artifacts/`, as corrected by `docs/design/X4r1_artifacts/`;
  - the sizing outputs [`sizing-o3.txt`](2_canonical_spec_artifacts/sizing-o3.txt) and [`o3r1-sizing.txt`](2_canonical_spec_artifacts/o3r1-sizing.txt);
  - [`c0-paths-o3.txt`](2_canonical_spec_artifacts/c0-paths-o3.txt);
  - [`o4r1-lint-baseline.csv`](2_canonical_spec_artifacts/o4r1-lint-baseline.csv), the glossary lint's baseline for REQ-ARCH-109's LV-11 gate.
- **Program conventions:** `docs/research/CONVENTIONS.md` (evidence classes, spike and secrets rules); `AGENTS.md`.

---

## 10. Register rows routed to O6 (Part B summary)

<a id="part-b"></a>
Every one of the 580 rows has one superseding row in [`current-register-proposals.md`](decomposition-prompt_artifacts/current-register-proposals.md):
- the 413 findings and 165 obligations of `rows.mjs O6` after the O5 merge (`docs/planning/work/_coordinator/O6-routed-2026-11-11.txt`);
- plus FND-R2-023 and FND-E2-011 (O5 acceptance, qualification 3).

That file states the rules, the tallies and the per-row anchors into this file.

**Tallies.**
- **Findings: 415.** 29 become `accept`: 28 from `open` and 1 from `defer`.
  - FND-R2-023 is accepted under Q-48, landing at REQ-RUN-220 (C0, round 1, LV-01).
  - The other 28 are rulings that settle the row (Q-22, Q-68, CR-03, CR-09) or hand-off statements this file now carries, with no build work left.
  - 257 stay `open` and 129 stay `defer`, each with a build owner and time.
- **Obligations: 165, all kept `open`.** No obligation's `required_evidence` is met by a hand-off, so none is `satisfied`.
- **FND-E2-011** stays open. This file states the round-2 pilot figure and records the round-2 budget question ([§7.4](#round-2-budget)). The S-d confirmatory sizing goes to build round 3 as a later budget question.
- **The tiers check, against the reviewed requirement ids.** Each kept row's rounds are read against the requirement ids that O1 and O2 reviewed as carrying it, at their current Appendix A tiers. Where the row spans tiers, each half gets its own round. Shorthand continuations are expanded under their family and checked against Appendix A: "REQ-RUN-204, -247", "REQ-IMP-314 (C1), -315 (C2)" and the ranges "REQ-POS-305..309", "REQ-SEC-725–731" and "REQ-ORC-226 to -228, -231". 333 kept rows carry such ids, and each reason names every one with its tier; runs of consecutive ids at one tier are written compactly, for example "REQ-ORC-226 to -228 (C1)". 194 have none; their reasons say so, or that their only reviewed ids are spec-tier, and name the placement the round rests on.
  - **The first freeze** re-tiered 30 rows.
  - **The correction round** changed 42 more:
    - 6 move from round 2 to round 3 (FND-X2-011, FND-X2-008, FND-W4-001, FND-I3-005, FND-S3-010, FND-X4-007);
    - 4 go from round 2 to rounds 2 and 3 (among them FND-L4-003, which keeps its C1 half);
    - 5 go from round 3 to rounds 2 and 3 (among them FND-S7-011 and FND-L4-004);
    - 3 go from round 3 to rounds 1 and 3;
    - 14 go from round 2 to rounds 1 and 2;
    - 5 go from round 1 to rounds 1 and 2;
    - 3 go from round 1 to rounds 1 and 3;
    - 1 goes from round 1 to rounds 1–3, and 1 from rounds 1–2 to rounds 1–3.
  - **The second correction round** expanded the shorthand ids and changed 12 more:
    - FND-P3-010, FND-R2-005, FND-S3-021, FND-R4-010 and FND-S2-012: round 1 → rounds 1 and 2;
    - FND-U3-013 and FND-K6-008: round 2 → rounds 1 and 2;
    - FND-I3-004: round 2 → rounds 2 and 3;
    - FND-E5-007: round 3 → rounds 2 and 3;
    - FND-E5-005: round 3 → rounds 3 and 4;
    - FND-L3-002: rounds 1 and 3 → rounds 1–3;
    - FND-H2-008: rounds 1 and 2 → rounds 1–3.

    96 more rows changed their reason text only.
  - **The third correction round** expanded ranges and changed 5 more:
    - FND-P3-006, FND-P12-018 and FND-U6-003: round 1 → rounds 1 and 2;
    - FND-S5-006: round 2 → rounds 2 and 3;
    - FND-K5-007: rounds 1 and 2 → rounds 1–3 ("REQ-KRN-713, -724–726": REQ-KRN-725 and -726 are C2).

    148 more rows changed their reason text only.
- **Four more rows, outside the routed set.** The merge simulation over every register row found them. OBS-L1-003 is `carried`, and it would be stale once O6 is done. Its row is a coordinator row with its status kept, because `csvcheck.mjs` admits only `open` or `satisfied`. OBS-E2-001, OBS-K1-005 and OBS-K4-009 name a program unit beside their round.
- **OBS-007** gets no row ([§7.6](#obs-007)).

---

## 11. Self-check and simulated merge

<a id="self-check"></a>
All scripts are kept in `docs/planning/work/O6/gen/` and run from the repository root. Their outputs at freeze are in [`o6-checks.txt`](decomposition-prompt_artifacts/o6-checks.txt).

| Check | Script | Result |
|---|---|---|
| Every skill input covered, against SKILL.md; run line = input table | `prompt-check.mjs` | 9 of 9 inputs (spec, build_name, dispatch_target, granularity, mode, tail, sequence_prefix, ledger, tickets_dir); run line equals the table; no extra key |
| `req_id_pattern` matches exactly the 2,333 ids | `req-pattern-check.mjs` | PASS. 2,333 of 2,333 match anchored; the literal matches over the spec are exactly the Appendix A set; no truncated match; the validator's expansion adds 191 reserved-block ids ([§3](#req-id-pattern)) |
| Every spec anchor and link cited resolves | `prompt-check.mjs` | 0 unresolved, over every relative link and in-file anchor |
| Every Q id cited exists in DECISIONS; REQ, FND, OBS, SR, CR and LV ids resolve | `prompt-check.mjs` | 0 unresolved |
| Skills identity | `skill-identity.mjs` | agent-skills HEAD equals A1's recorded commit; the `skills/` tree is clean; the seven listed files are byte-identical to A1's digests |
| Simulated merge, O4's strict rule, O6 counted done, every register row | `simulate-merge.mjs` | before: 588 live rows, 101 stale (99 under the literal reading); after: 559 live rows, **1 stale, OBS-007**, the recorded exception. 0 live rows name a program unit in their active clause |
| Prefix rule and active-clause hygiene | `prefix.mjs` | 584 rows; 0 violations. Only disposition changes by value (open→accept 28, defer→accept 1) |
| Register tools, unit O6 | `csvcheck.mjs`, `landcheck.mjs`, `regcheck.mjs` | csvcheck exit 0 (415 + 168 superseding, 1 new resource-log row); landcheck 0 rows; regcheck 0 bad |
| Citations | `check-citations.mjs docs/decomposition-prompt.md` | 0 FAIL (0 pinned-repository citations, so the check is vacuous) |
| Term grep over the outputs (file names only) | `checks.sh` | prints nothing |
| Location-only digest-prefix check over the outputs | `digest-loc.mjs` | 0 hits |
| Confidentiality sweep (full surface) | `confidentiality-sweep.sh` | clean |
| Secrets sweep | `secrets-sweep.mjs` | 0 hits |

---

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | Write and verify `docs/decomposition-prompt.md`: the exact decompose-spec invocation | [§1](#invocation) | answered |
| 2 | … binding constraints and invariants | [§4](#invariants) | answered |
| 3 | … `req_id_pattern` | [§3](#req-id-pattern) | answered |
| 4 | … tier and round structure | [§5.1–§5.4](#tiers) | answered |
| 5 | … acceptance layers | [§5.5–§5.7](#layers) | answered |
| 6 | … reconciled against current skill defaults (acceptance) | [§1](#inputs); [§11](#self-check) | answered |
| 7 | … then freeze the ledger | — | not answered by design: the freeze is the coordinator's, after O6's acceptance (dispatch) |

## What I did not examine

- **The GATE-LIVE-0 dependency closure itself.** It is computed by decompose-spec in Phase 1, needed exactly when the fallback fires (REQ-ARCH-1201) — deferred to the decomposition (decompose-spec's mapping, seed mode).
- **The A-AC co-location and the SR-11 conflict pass over the 111 rows** — deferred to the decomposition ([§5.6](#a-ac)).
- **Each leg's row-by-row condition check against `leg-corrections.csv`** (the recall residual) — deferred to the decomposition ([§5.2](#round-1)).
- **The orchestrate-build and implement-spec bodies beyond their contract sections**, and the build-memory templates other than the REC tail templates — out of scope (the dispatch limits those reads to contract sections).
- **The design notes' part sections.** Read only where cited here; the decomposition's read-only fan-out reads them ([§2](#spec-identity)).
- **The round-2 live-verification budget's dollar figure** — not sized in the spec; sized at round-2 planning ([§7.4](#round-2-budget)).

## Open questions

None for the operator now. The round-2 budget question ([§7.4](#round-2-budget)) is recorded for round-2 planning, with no answer pre-filled. The four authorizations of [§0](#authorization) are the operator's to give or withhold.

## Spec requirements emitted

None. O6 has no allocated range and emits no requirement.

## Proposed register entries

All proposed rows are in [`decomposition-prompt_artifacts/current-register-proposals.md`](decomposition-prompt_artifacts/current-register-proposals.md) (findings and observation obligations, superseding only, plus one resource-log row). Merge once.

---

## Addendum (recorded 2026-11-11T23:33:17Z, coordinator): Amendment 1 and the build's spec identity

This file stays frozen; this addendum is appended, never a rewrite. It is recorded during the round-1 decomposition, which the operator authorized (DECISIONS, the Q-23 build-authorization addendum).

- **The build's spec identity.** For the build, it supersedes the pins in [§1](#invocation) and [§2](#spec-identity).
  - The spec: `docs/2_canonical_spec.md`, SHA256 `0ed63488945c6c983ba83f90080bf4123497ba0ce2c38000fc2249c0dabbcc98`. This is the §2 spec plus **Amendment 1**: the 100 recorded entries of [`a1-amendment-record.md`](2_canonical_spec_artifacts/a1-amendment-record.md) (SHA256 `7d73455f1d5e0ec7d203b8d28306f93bdbdd1bb08d3d56d5f0d3c3051ec2eb5a`).
  - The package graph: `package-graph.csv`, SHA256 `2213cb9f56df4170fc2b850e1be52f28f3a3f4dc0c237b4d58801cae62cf474b`.
  - §1's "check the hash first; on a mismatch, stop" applies to these values.
- **Approval and review.**
  - The operator approved every change while the decomposition's open questions were answered. The answers are recorded verbatim in [`a1-operator-answers.md`](2_canonical_spec_artifacts/a1-operator-answers.md) (SHA256 `a5aea415b831779c4fcd7a0d0b1fbf44bbb5c8d681b5d2ec9fff7b6a45f0bf68`).
  - A fresh read-only review accepted the amendment: 6 PASS / 0 PARTIAL / 0 FAIL, with its qualifications (a) and (e) closed by the record's addendum entries.
- **What changed.**
  - **Items A-01 to A-19:**
    - OQ-07 #2: the not-scorable vocabulary is registered.
    - OQ-15: three C0 slices are stated.
    - OQ-17: REQ-PLAT-601 moves to the release group.
    - OQ-01: GATE-LIVE-0's release grows to 90 runs.
    - OQ-02: the leg tables are amended.
    - OQ-03 items 3–5.
    - OQ-04: a minimal read-only and plan mode, set in REQ-POS-1306 in place.
    - OQ-05: a new kernel-free `deployment` package.
    - OQ-08: the C0 trust writer is the instructions loader.
    - OQ-11: the `readonly-commands@1` preset.
    - OQ-13: the npm-only registry preset.
    - OQ-14 and OQ-20: clauses moved to later slices.
    - OQ-19 #1.
    - REQ-DX-332's hosted-writes clause moves to a later slice.
  - **The other answers** (OQ-06, -09, -10, -12, -16, -18, -19 #2–#3, -21, -22) change no spec text. The manifest's `## Decomposition decisions` records them.
- **Counts in this file that change.**
  - [§5.3](#gates) and [§5.5](#layers): the C0 path kinds are **631 COMPOSED, 90 HOST, 169 CI and 63 NONE** (were 647 / 74 / 170 / 62).
    - 16 rows are re-placed to HOST, now observed by a host step.
    - REQ-PLAT-601 moves to NONE (release). The release group is 22.
  - [§6](#budget-r1): the GATE-LIVE-0 release is **90 run-equivalents**, about USD 4.18 expected and USD 27.00 at the ceilings.
    - It is paid from LV-04's freed allowance, which keeps 42 spare.
    - The round-1 totals are unchanged: 532 run-equivalents and USD 160.29, inside the USD 162 cap.
  - [§2](#spec-identity) and [§5.2](#round-1): the graph has **58 packages**. The new one is `deployment`: C0, under the `platform` label, standalone, `contracts` only, with `sdk` importing it. Its C0 limits are run and maintenance only.
  - [§4.8](#reserved-strings): two reserved strings are added.
    - `outcome.not-scorable-reason@1`, in [`reserved-values-amendment-1.csv`](2_canonical_spec_artifacts/reserved-values-amendment-1.csv), with 18 values from K6 and E3, kept source-qualified.
    - `heniochos/preset/readonly-commands@1`, as `authority` part data.
  - [§5.2](#round-1): the recall residual is resolved by spec §3.4.2, which adopts [`leg-amendments-r1.csv`](2_canonical_spec_artifacts/leg-amendments-r1.csv).
    - 107 conditions add **0 model runs**.
    - 9 rows are decided at round-1 exit.
    - GATE-LIVE-0 claims **118** spine rows.
- **Unchanged:** 2,333 ids; C0 953; the spine split 118 / 44 / 5 / 11; every tier and round. Each clause moved to a later slice stays inside its C0 row.

## Addendum (recorded 2026-11-12T01:56:46Z, coordinator): Amendment 1 erratum

This addendum supersedes the spec pin of the previous addendum, for the build.

- **The build's spec identity.** `docs/2_canonical_spec.md` at SHA256 `134431b262833d70ee108ea6a8931792b4c15e53ccd96f0d32c1a9aab8228bfa`. It is the previous addendum's spec plus the erratum entries X01–X11 of [`a1-amendment-record.md`](2_canonical_spec_artifacts/a1-amendment-record.md), which now holds 114 entries (SHA256 `fb7e767145b58bd316b1e928eb19fa2e58fc4b9495e14545e7a77c2a055cce5c`).
- **The leg table.** [`leg-amendments-r1.csv`](2_canonical_spec_artifacts/leg-amendments-r1.csv) is at SHA256 `ea53258f062e17046c25e2322b9809c5c0a8cbc070ee27fa66acc22048e7fe15`. The package graph is unchanged.
- **Why.** Three fresh contract reviews traced defects to the leg table. The erratum makes these changes:
  - INJ-01l and HOST-05f move to the C0 plan path, because C0 has no definition-document loader (§4.3).
  - INJ-05e is withdrawn, and REQ-KRN-213 is decided at round-1 exit.
  - HOST-01v and HOST-09f now observe the design rows' outcomes (SR-11).
  - REQ-SEC-435's OQ-10 cell is added to the exit list, which now reads "ten rows plus the OQ-10 cell".
  - Appendix A's pointer to its machine-readable copy is corrected.
- **Operator answers.** The operator approved two more changes, recorded verbatim in [`a1-operator-answers.md`](2_canonical_spec_artifacts/a1-operator-answers.md) (SHA256 `0ef7cec2a0067623fbabea1e30bc4a8022823fac1ae227ee789c47bc66e2c6a0`):
  - **A-20.** The at-each-spawn clauses of REQ-KRN-112 and REQ-POS-1115 move to later slices.
  - **A-21.** REQ-KRN-228 states the REQ-SEC-401 exception.
- **Review.** A fresh read-only reviewer accepted the erratum: 7 PASS / 0 PARTIAL / 0 FAIL.
- **Unchanged.** There are still 2,333 ids, C0 is still 953, the spine split is still 118 / 44 / 5 / 11, and GATE-LIVE-0 still claims 118 rows.
