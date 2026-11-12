# Amendment 1 — amendment record

**Stream:** decomposition (decompose-spec seed mode; Q-23 2026-11-11 build-authorization addendum) · **Kind:** spec amendment under the decompose-spec spec amendment protocol
**Recorded:** 2026-11-11 (first version and the review addendum); erratum 2026-11-12
**Author:** spec-amendment worker, a fresh Claude Code general-purpose subagent (explicit opus/xhigh, verified by the coordinator before START)
**Approver:** the operator, in the round-1 decomposition's open-question answers and the later "Amendment 1 confirmations" (`docs/planning/work/DECOMP/operator-answers.md`, a gitignored work path, SHA256 `0ef7cec2a0067623fbabea1e30bc4a8022823fac1ae227ee789c47bc66e2c6a0`; its first five batches were the file at SHA256 `b8c23f9ab312b973d352aa26ca68c199f671a15655143da87bb9aee44223f0d1`), whose committed copy is [`a1-operator-answers.md`](a1-operator-answers.md) (the same SHA256), with the "Amendment 1 erratum: operator answers" section behind A-20 and A-21
**Pins:** base spec `docs/2_canonical_spec.md` SHA256 `778aeb29d5bc3da29f19dc82ef2b729029a5a2edb463cf0d8b2b2490062ee972` (the canonical spec after O5's ratification record); base `package-graph.csv` SHA256 `3af339234c371a57baf2c8fed6082bbaaccfa72234240f58355317864383fdab`; the amendment list `docs/planning/work/DECOMP/plan/amendments.md` SHA256 `c65cbf57b6ed9c0984a929a0496ae52821d90459dc930884d36214d431ccde71` (A-01 to A-18), with A-19, the coordinator's addition from the operator's Amendment 1 confirmations (REQ-DX-332), written into this record and not into that file; the leg amendment [`leg-amendments-r1.csv`](leg-amendments-r1.csv) SHA256 `5368fffce286ff26f6deb706fa85f25c2a29f2f7597e7f378ba604768ef0fcfb` with its summary SHA256 `f5910f5fc4d4480c008eba3ff89487f28f548089c7dd5838492c01c3bfeff4d8`; repository HEAD 213f6c5 for the first version, and 52426f1 (the coordinator's commit of the 2026-11-11 final version, spec `0ed63488945c6c983ba83f90080bf4123497ba0ce2c38000fc2249c0dabbcc98`) for the 2026-11-12 erratum. Every output and input digest is in [`a1-final-manifest.json`](a1-final-manifest.json).

Generated 2026-11-12T01:45:20Z by `A1_STAMP=2026-11-12T01:45:20Z python3 -I -B docs/planning/work/DECOMP/amend-spec/build.py` (repository root) from the base (kept byte-identical at `docs/planning/work/DECOMP/amend-spec/base-spec.md` and `docs/planning/work/DECOMP/amend-spec/base-package-graph.csv`) and the edit list `docs/planning/work/DECOMP/amend-spec/edits.py`. It writes the operator's approved amendments, and nothing else, as recorded revisions: the spec first, its Status and one delta paragraph, the artifacts the amendments need, then this record. It makes no decision of its own.

- **Result:** `docs/2_canonical_spec.md` SHA256 `134431b262833d70ee108ea6a8931792b4c15e53ccd96f0d32c1a9aab8228bfa`; `docs/2_canonical_spec_artifacts/package-graph.csv` SHA256 `2213cb9f56df4170fc2b850e1be52f28f3a3f4dc0c237b4d58801cae62cf474b`; `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` SHA256 `ea53258f062e17046c25e2322b9809c5c0a8cbc070ee27fa66acc22048e7fe15` (erratum X01–X05; base kept at `docs/planning/work/DECOMP/amend-spec/base-leg-amendments-r1.csv`); new files `reserved-values-amendment-1.csv` SHA256 `0fbce784d16c6a1542430a7baef1cdc41f645f4aeeddb9898709e2f57a99dc6b`, `a1-census-supplement.csv` SHA256 `c563f32aa2ec64253e8057260282785735753b2bdc32ea4b9ab655a2672b7498`.
- **Entries:** 114: 105 to the spec (22 prose, 72 table rows: each revised requirement has its part-table row and its Appendix A row), 2 to `package-graph.csv`, 5 to `leg-amendments-r1.csv` and 2 new files, applied in the order below.
- **Rule:** every old text occurs exactly once in the base and once at the moment it is applied, and no two old texts overlap; the appended entries D01, D02 ("Amendment 1 addendum (review qualifications a, e), 2026-11-11") and X06 ("Amendment 1 erratum (contract reviews), 2026-11-12") are the exception: each edits text an earlier entry wrote (E016; E008 and D02), so its old text occurs once in the text the earlier entries produce. The erratum's other entries (X01–X05 on `leg-amendments-r1.csv`, X07 on the spec) edit base text under the ordinary rule. A row edit replaces the whole row and keeps its id; a prose edit is an insertion unless its Scope line says replacement. Replaying the entries in order onto the base reproduces the result byte for byte, and a new-file entry's new text is that file's whole content (`docs/planning/work/DECOMP/amend-spec/check_replay.py`, which parses this record). Independently of that replay, `docs/planning/work/DECOMP/amend-spec/scope.py` diffs the base against the result by line and by word, from the files only, and fails on any change outside the base lines this record names ([`a1-scope.txt`](a1-scope.txt)).
- **Unchanged:** every requirement id (2,333; no id added, removed or reused), every Appendix A tier and round (C0 stays 953), every tier cell's leading tier, the spine split 118/44/5/11, the adopted X1, X4 and X4r1 artifacts, `reserved-values.csv`, `census-supplement-o3.csv`, the hand-off and the program's ledger, registers and DECISIONS.
- **Format:** each entry gives the file, the locator (with its base lines), the amendment items it writes, the approving OQ with its verbatim answer, the ADR flag (from `amendments.md`), its scope, the old text and the new text. The texts sit between four-backtick fences, and neither contains one; the newline before each closing fence belongs to the fence, not to the text, so an empty old text (a new file) is an empty line.
- **Companion outputs:** [`a1-scope.txt`](a1-scope.txt), [`a1-checks.txt`](a1-checks.txt), [`a1-graph-check.txt`](a1-graph-check.txt), [`a1-c0-paths.txt`](a1-c0-paths.txt), [`reserved-values-amendment-1.csv`](reserved-values-amendment-1.csv), [`a1-census-supplement.csv`](a1-census-supplement.csv) and [`a1-final-manifest.json`](a1-final-manifest.json).

## Approving answers (verbatim)

Copied from `operator-answers.md` (the last cell of each item's row). Each entry below names its OQ; the two front-matter entries rest on all of them.

- **A-19:** "Move clause to round 2 (Recommended)" — option text: "Amend the row so its hosted-writes clause is a 'later' slice (round 2, where hosted surfaces exist); the row stays in round 1 and the first gate claims all 118 spine rows."
- **A-20:** "Move to round 2 (Recommended)" — option text: "Amend both rows so their at-each-spawn clauses are 'later' slices arriving with children (REQ-KRN-115, round 2); the rows stay in round 1 and close on their other clauses. Same pattern you approved for the reasoning and HTTP clauses."
- **A-21:** "Amend to state it (Recommended)" — option text: "Add a short clause to REQ-KRN-228: it always succeeds for any expressible plan, except that a credential-pattern value is refused under REQ-SEC-401. Removes the contradiction for implementers."
- **OQ-01:** First answer: "it sounds like we should fund the 6 runs if that's what's required to rectify the issue but i'm not sure i understand the issue". After the coordinator's explanation: "Yes, move 6 freed runs (Recommended)" — option text: "The first gate's release becomes 90 runs, funded from the 48 already-reserved spare LV-04 runs (about $0.28 expected, $1.80 worst case); total spend stays inside $162; 42 spare runs remain for later residual cells."
- **OQ-02:** "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **OQ-03:** "Accept all five (Recommended)" — option text: "1-2 met as extra checks; 3 amend the A-AC to hooks+config; 4 amend the design to refuse; 5 move the preflight/floor clause to a later slice (the row stays in round 1). Three small spec amendments, approved by you."
- **OQ-04:** "Minimal mode (Recommended)" — option text: "Amend the spec to add a minimal round-1 design: write tools are removed by effect class, and shell runs under a read-only-workspace sandbox profile. The row and its first-gate test stay." Coordinator note: applied as an in-place amendment of REQ-POS-1306 (no new id), so round 1 stays at 953 rows (Q-64).
- **OQ-05:** "New kernel-free package (Recommended)" — option text: "Add a small round-1 package row to the package graph by amendment (re-checked acyclic and tier-ordered); its limits at round 1 are run and maintenance only. No reading of the contracts wording needed."
- **OQ-07:** First answer: "i'm not sure about this one, help me decide best path and why". After the coordinator's explanation: "Yes, register #2 only (Recommended)" — option text: "One small registry amendment (an id and version for the existing not-scorable vocabulary); no new event family in the round-1 ledger, no invented spellings." The confirmed reading: #1 supply-chain decisions persist as committed, content-addressed audit files from the build tooling, with confidential attachments refused at C0; #3 operator-layer settings are recorded through the existing admission records, and mid-run changes are refused.
- **OQ-08:** "Instructions loader (Recommended)" — option text: "Amend the spec to name the round-1 instructions loader as the writer (the spec already says these rules 'ship with the skills and MCP loaders'); admissions live in the run store's authority stream, tools-mcp reads them through a contracts seam, and a revoke is a configuration change recorded at the next admission."
- **OQ-11:** "Adopt the proposal (Recommended)" — option text: "Amend the spec to adopt the design note's preset: a routine permit over the tools part's read-only command forms. The comparison arm runs as planned."
- **OQ-13:** "npm only; code host refuses (Recommended)" — option text: "Amend the spec to enumerate 'registry-readonly' as the npm registry (read-only GETs, credential-minting paths excluded), the round-1 need; 'code-host-readonly' refuses at round 1 with a typed reason (its rows decided at exit)."
- **OQ-14:** "Refuse HTTP, clauses to round 2 (Recommended)" — option text: "Round 1 refuses HTTP MCP servers with a typed reason (fail-closed); the HTTP clauses of those rows become 'later' slices by amendment; the rows stay in round 1."
- **OQ-15:** First answer: "again i'm not really sure but you should amend if that's the best outcome in your critical judgement". The coordinator drafted the text (agent-drafted: "(1) REQ-PLAT-302's C0 slice is SQLite-serialized writes from several local processes plus independent homes; the serving daemon is C1. (2) REQ-DX-513/REQ-SEC-308's C0 slice is refusal-only: an install step is refused with a typed reason, never executed. (3) REQ-DX-610's C0 walk documents no pre-start preview; the preview arrives with its surface."). The operator confirmed that exact text: "Confirm, amend all three (Recommended)".
- **OQ-17:** "Defer to release gate (Recommended)" — option text: "DCO becomes a HUMAN row at the first public release gate; round 1 does not enforce it on the chain's history."
- **OQ-17:** consequence: "Re-home to release group (Recommended)" — option text: "Amend REQ-PLAT-601 into the release group: it closes at the first public release gate, reported 'release-gate', and never blocks round-1 exit."
- **OQ-19:** "Amend #1, confirm #2-3 (Recommended)" — option text: "Write #1's TTL-to-deadline mapping into the spec (it is the substance of that row); #2 and #3 are confirmed as read and recorded as ADRs by their tickets."
- **OQ-20:** "Move clause to later slice (Recommended)" — option text: "Amend the four rows so their reasoning clauses are 'later' (round 2); the rows stay in round 1 and close on their other clauses; the first gate keeps its spine count."
- **Names (Amendment 1 confirmations):** "Confirm both (Recommended)" — option text: "Record `deployment` (platform part, standalone, contracts-only) and `outcome.not-scorable-reason@1` as approved; the owning tickets' ADRs record them."

## Entries

### E001 — A-01 to A-21 (protocol)

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Front matter, Status (base line 3): the Amendment 1 clause after the ratification record; old text at base lines 3–3
- **Items:** A-01, A-02, A-03, A-04, A-05, A-06, A-07, A-08, A-09, A-10, A-11, A-12, A-13, A-14, A-15, A-16, A-17, A-18, A-19, A-20, A-21
- **Approving OQ and answer:** every item's (the protocol's Status and delta for the whole amendment); the verbatim answers are in "Approving answers" above
- **ADR:** the five ADR items' tickets write them (A-05 T16, A-09 T67, A-11 T64, A-12 T85, A-13 T80); this entry needs none
- **Scope:** insertion only; removes no word of the base

**Old text**

````text
the ratification record is [`o5-ratification-record.md`](2_canonical_spec_artifacts/o5-ratification-record.md). **Earlier status, kept as history:**
````

**New text**

````text
the ratification record is [`o5-ratification-record.md`](2_canonical_spec_artifacts/o5-ratification-record.md); amended 2026-11-11 by Amendment 1 (operator-approved, round-1 decomposition; see [`a1-amendment-record.md`](2_canonical_spec_artifacts/a1-amendment-record.md)). **Earlier status, kept as history:**
````

### E002 — A-01 to A-21 (protocol)

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Front matter, a new Amendment 1 delta bullet after the O5 ratification delta (base line 8); old text at base lines 8–8
- **Items:** A-01, A-02, A-03, A-04, A-05, A-06, A-07, A-08, A-09, A-10, A-11, A-12, A-13, A-14, A-15, A-16, A-17, A-18, A-19, A-20, A-21
- **Approving OQ and answer:** every item's (the protocol's Status and delta for the whole amendment); the verbatim answers are in "Approving answers" above
- **ADR:** the five ADR items' tickets write them (A-05 T16, A-09 T67, A-11 T64, A-12 T85, A-13 T80); this entry needs none
- **Scope:** insertion only; removes no word of the base

**Old text**

````text
- **Synthesized from:**

````

**New text**

````text
- **Amendment 1 delta, one paragraph (2026-11-11):** The operator approved eighteen amendments (A-01 to A-18) while answering the round-1 decomposition's open questions, and a nineteenth (A-19) on confirming this amendment, and Amendment 1 records them, and nothing else, by recorded revisions under the decompose-spec amendment protocol ([`a1-amendment-record.md`](2_canonical_spec_artifacts/a1-amendment-record.md)); no requirement id is added or removed. Tier cells gain stated C0 slices and later-slice clauses, and no row leaves C0: the C0 slices of REQ-PLAT-302, REQ-DX-513, REQ-SEC-308, REQ-DX-610, REQ-PLAT-323 and REQ-ARCH-220 are stated, and REQ-SCOPE-311's preflight and floor clause, the HTTP clauses of REQ-KRN-433, REQ-KRN-441, REQ-POS-616 and REQ-SEC-302, the reasoning clauses of REQ-OBS-302, REQ-KRN-333, REQ-KRN-305 and REQ-RUN-210, and REQ-DX-332's hosted-writes clause become later slices. REQ-POS-408 aligns with REQ-SEC-104 (VCS hooks and configuration only), REQ-KRN-509 refuses instead of warning, and REQ-POS-1306 states a minimal C0 structural mode in place. REQ-PLAT-601 joins the release group, with DCO deferred to the first public release gate. The leg tables gain [`leg-amendments-r1.csv`](2_canonical_spec_artifacts/leg-amendments-r1.csv) ([§3.4.2](#s3-4-2)), which re-places 16 COMPOSED rows as HOST, and GATE-LIVE-0's share becomes 90 run-equivalents inside unchanged totals ([§3.8](#s3-8)). One kernel-free C0 package, `deployment`, joins [`package-graph.csv`](2_canonical_spec_artifacts/package-graph.csv) ([§2.2](#s2-2)); the not-scorable vocabulary is registered as `outcome.not-scorable-reason@1` ([`reserved-values-amendment-1.csv`](2_canonical_spec_artifacts/reserved-values-amendment-1.csv); Appendix D.2); and §7.2, §8.1, §8.3 and §9.3 record the C0 egress presets, the read-only command preset, the C0 writer of the trust-admission facts and the HTTP MCP refusal. The C0 paths are now COMPOSED 631, HOST 90, CI 169 and NONE 63 ([§3.5](#s3-5)). The ids stay at 2,333, C0 stays at 953, and the spine split stays 118/44/5/11, with GATE-LIVE-0 claiming all 118 of its spine rows on the amended leg tables.
- **Synthesized from:**

````

### E003 — A-05, A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §0.3, SR-03 row, after its "After O3" counts (base line 254); old text at base lines 254–254
- **Items:** A-05, A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **Approving OQ and answer:** OQ-17: "Defer to release gate (Recommended)" — option text: "DCO becomes a HUMAN row at the first public release gate; round 1 does not enforce it on the chain's history." / consequence: "Re-home to release group (Recommended)" — option text: "Amend REQ-PLAT-601 into the release group: it closes at the first public release gate, reported 'release-gate', and never blocks round-1 exit."
- **ADR:** A-05: Yes: deferring DCO is a governance decision. The ADR lands in T16 (PLAT-5) · A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** insertion only; removes no word of the base

**Old text**

````text
and 62 NONE rows (§3.5; FND-O2-057) |
````

**New text**

````text
and 62 NONE rows (§3.5; FND-O2-057). After Amendment 1: 90 host, 169 pipeline and 63 NONE rows (§3.5; OQ-02, OQ-17) |
````

### E004 — A-12

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §2.2, the paragraph after the 40-part table (base line 514), appended; old text at base lines 514–514
- **Items:** A-12
- **Approving OQ and answer:** OQ-05: "New kernel-free package (Recommended)" — option text: "Add a small round-1 package row to the package graph by amendment (re-checked acyclic and tier-ordered); its limits at round 1 are run and maintenance only. No reading of the contracts wording needed."
- **ADR:** A-12: Yes: a package-graph decision. The ADR lands in T85 (PLAT-6)
- **Scope:** insertion only; removes no word of the base

**Old text**

````text
take census rows in O3's [`census-supplement-o3.csv`](2_canonical_spec_artifacts/census-supplement-o3.csv) (§13.6), as X3 §3 requires.

````

**New text**

````text
take census rows in O3's [`census-supplement-o3.csv`](2_canonical_spec_artifacts/census-supplement-o3.csv) (§13.6), as X3 §3 requires. **Amendment 1 (operator, OQ-05).** One kernel-free C0 package sits outside the 40-part map: `<scope>/deployment` holds the L5-A deployment-validation seam (`DeploymentProfile` and `DeploymentSupervisor`; REQ-PLAT-325, §13.4), and its C0 readiness limits are run and maintenance only (REQ-PLAT-323). It is a `standalone` core package that depends on `contracts` only, `sdk` imports it, and its row is in [`package-graph.csv`](2_canonical_spec_artifacts/package-graph.csv). It re-homes X1's `server::deployment` census facet ([`a1-census-supplement.csv`](2_canonical_spec_artifacts/a1-census-supplement.csv); §13.6), because `server` is C1.

````

### E005 — A-12

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §2.4, the normative-implementation-graph paragraph (base line 538), appended after O4r1's re-check; old text at base lines 538–538
- **Items:** A-12
- **Approving OQ and answer:** OQ-05: "New kernel-free package (Recommended)" — option text: "Add a small round-1 package row to the package graph by amendment (re-checked acyclic and tier-ordered); its limits at round 1 are run and maintenance only. No reading of the contracts wording needed."
- **ADR:** A-12: Yes: a package-graph decision. The ADR lands in T85 (PLAT-6)
- **Scope:** insertion only; removes no word of the base

**Old text**

````text
the output is [`o4r1-graph-check.txt`](2_canonical_spec_artifacts/o4r1-graph-check.txt).

````

**New text**

````text
the output is [`o4r1-graph-check.txt`](2_canonical_spec_artifacts/o4r1-graph-check.txt). **Amendment 1 (operator, OQ-05)** adds the `deployment` row and the `sdk` edge to it (§2.2) and re-checks the graph with a kept script: 58 packages (C0 26, C1 27, C2 5), 0 problems, acyclic and tier-monotone, and the tier DAG over the package-graph edges and their union with the seam list, with the package-tier floor and over the full edge set, all acyclic with 0 edges to a later tier ([`a1-graph-check.txt`](2_canonical_spec_artifacts/a1-graph-check.txt)).

````

### E006 — A-12

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §3.2, the count paragraph (base line 852), appended after the C0 satellites; old text at base lines 852–852
- **Items:** A-12
- **Approving OQ and answer:** OQ-05: "New kernel-free package (Recommended)" — option text: "Add a small round-1 package row to the package graph by amendment (re-checked acyclic and tier-ordered); its limits at round 1 are run and maintenance only. No reading of the contracts wording needed."
- **ADR:** A-12: Yes: a package-graph decision. The ADR lands in T85 (PLAT-6)
- **Scope:** insertion only; removes no word of the base

**Old text**

````text
`sandbox-linux` and `documents-yaml` ([`package-graph.csv`](2_canonical_spec_artifacts/package-graph.csv)).

````

**New text**

````text
`sandbox-linux` and `documents-yaml` ([`package-graph.csv`](2_canonical_spec_artifacts/package-graph.csv)). The `platform` label has one C0 package, the kernel-free `deployment` (Amendment 1, OQ-05; §2.2).

````

### E007 — A-06

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §3.4.1, the LV-04 OBS-S3-003 item (base line 935), appended; old text at base lines 935–935
- **Items:** A-06
- **Approving OQ and answer:** OQ-01: First answer: "it sounds like we should fund the 6 runs if that's what's required to rectify the issue but i'm not sure i understand the issue". After the coordinator's explanation: "Yes, move 6 freed runs (Recommended)" — option text: "The first gate's release becomes 90 runs, funded from the 48 already-reserved spare LV-04 runs (about $0.28 expected, $1.80 worst case); total spend stays inside $162; 42 spare runs remain for later residual cells."
- **ADR:** A-06: No: a budget allocation; the answer is the record (BM-GATE-05)
- **Scope:** insertion only; removes no word of the base

**Old text**

````text
That meets the obligation's minimum of 5 tasks and stays inside the 120 run-equivalents budgeted for them.

````

**New text**

````text
That meets the obligation's minimum of 5 tasks and stays inside the 120 run-equivalents budgeted for them. Under the operator's OQ-01 ruling (Amendment 1), six of the 48 run-equivalents this frees (120 − 72) fund the GATE-LIVE-0 runs of CELL-02c and CELL-10b, and 42 stay spare (§3.8).

````

### E008 — A-07, A-19

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §3.4, a new subsection §3.4.2 with anchor `s3-4-2` after §3.4.1, before the §3.5 heading (base line 942); old text at base lines 942–942
- **Items:** A-07, A-19
- **Approving OQ and answer:** A-19: "Move clause to round 2 (Recommended)" — option text: "Amend the row so its hosted-writes clause is a 'later' slice (round 2, where hosted surfaces exist); the row stays in round 1 and the first gate claims all 118 spine rows."
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows) · A-19: No: a slice boundary, as A-18 (the coordinator's item; no ADR is named)
- **Scope:** insertion only; removes no word of the base

**Old text**

````text
### 3.5 Per-requirement round-1 paths

````

**New text**

````text
#### 3.4.2 OQ-02 amendments to the leg tables

<a id="s3-4-2"></a>
[`leg-amendments-r1.csv`](2_canonical_spec_artifacts/leg-amendments-r1.csv) is adopted by reference beside `live-legs.csv`, `leg-corrections.csv` and §3.4.1, under the operator's OQ-02 ruling (Mixed; Amendment 1); where an item differs from them, the item governs. Its conditions are scripted injections, seeded case variants, fault-injecting hops and host steps inside runs each leg already counts, entered through the named public or test-only harness seams (AdoptionGraph invariant 3; REQ-SCOPE-301); each adds no model run and no cell (Q-57), and names the typed outcome its rows' predicates observe. Its bindings name the other leg's cell that evidences a row. A HOST condition is a host cell (REQ-ARCH-1301), and the 16 rows only a host condition observes are re-placed as HOST rows bound by SR-03; their Appendix A hooks name the condition, and §3.5 counts them. Of the 10 residual rows it leaves undefined, REQ-DX-332's undefined clause is a later slice (Amendment 1, A-19), so that row's C0 slice stays on its LV-05 cell and GATE-LIVE-0 claims all 118 spine rows. The other 9 stay unscorable on their legs, never passed (REQ-ARCH-1301); round-1 exit decides each by a per-leg REQ-SCOPE-316 waiver or a hold (REQ-ARCH-1502 (5)), and none is a funded cell. Its OQ-01 rows carry GATE-LIVE-0's share (§3.8).

### 3.5 Per-requirement round-1 paths

````

### E009 — A-05, A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §3.5, the path-kind count line and table (base lines 945–951); old text at base lines 945–952
- **Items:** A-05, A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **Approving OQ and answer:** OQ-17: "Defer to release gate (Recommended)" — option text: "DCO becomes a HUMAN row at the first public release gate; round 1 does not enforce it on the chain's history." / consequence: "Re-home to release group (Recommended)" — option text: "Amend REQ-PLAT-601 into the release group: it closes at the first public release gate, reported 'release-gate', and never blocks round-1 exit."
- **ADR:** A-05: Yes: deferring DCO is a governance decision. The ADR lands in T16 (PLAT-5) · A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** replacement: the four counts 647, 74, 170 and 62 become 631, 90, 169 and 63; the intro line gains the Amendment 1 clause

**Old text**

````text
Of the 953 C0 requirements, by kind (recounted by O3, [`c0-paths-o3.txt`](2_canonical_spec_artifacts/c0-paths-o3.txt)):

| Kind | Rows |
|---|---:|
| COMPOSED: a live-executed composed run | 647 |
| HOST: a model-free cell on a real host, including the Linux-helper rows on LV-12 | 74 |
| CI: the real pipeline over real artifacts | 170 |
| NONE | 62 |

````

**New text**

````text
Of the 953 C0 requirements, by kind (recounted by O3, [`c0-paths-o3.txt`](2_canonical_spec_artifacts/c0-paths-o3.txt); after Amendment 1, which re-places 16 COMPOSED rows as HOST (§3.4.2; OQ-02) and REQ-PLAT-601 from CI to NONE (§3.6; OQ-17), recounted in [`a1-c0-paths.txt`](2_canonical_spec_artifacts/a1-c0-paths.txt)):

| Kind | Rows |
|---|---:|
| COMPOSED: a live-executed composed run | 631 |
| HOST: a model-free cell on a real host, including the Linux-helper rows on LV-12 | 90 |
| CI: the real pipeline over real artifacts | 169 |
| NONE | 63 |

````

### E010 — A-05, A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §3.5, the REQ-SCOPE-300 ruling paragraph (base line 956), appended; old text at base lines 956–956
- **Items:** A-05, A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **Approving OQ and answer:** OQ-17: "Defer to release gate (Recommended)" — option text: "DCO becomes a HUMAN row at the first public release gate; round 1 does not enforce it on the chain's history." / consequence: "Re-home to release group (Recommended)" — option text: "Amend REQ-PLAT-601 into the release group: it closes at the first public release gate, reported 'release-gate', and never blocks round-1 exit."
- **ADR:** A-05: Yes: deferring DCO is a governance decision. The ADR lands in T16 (PLAT-5) · A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** insertion only; removes no word of the base

**Old text**

````text
after O3, 306 of the 953 cannot.

````

**New text**

````text
after O3, 306 of the 953 cannot, and after Amendment 1, 322.

````

### E011 — A-05, A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §3.5, the HOST and CI item (base line 957): the bound-row count; old text at base lines 957–957
- **Items:** A-05, A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **Approving OQ and answer:** OQ-17: "Defer to release gate (Recommended)" — option text: "DCO becomes a HUMAN row at the first public release gate; round 1 does not enforce it on the chain's history." / consequence: "Re-home to release group (Recommended)" — option text: "Amend REQ-PLAT-601 into the release group: it closes at the first public release gate, reported 'release-gate', and never blocks round-1 exit."
- **ADR:** A-05: Yes: deferring DCO is a governance decision. The ADR lands in T16 (PLAT-5) · A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** replacement: 229 becomes 244, with the earlier count kept in parentheses

**Old text**

````text
So 229 HOST and CI rows bind to a composed run's build and stores
````

**New text**

````text
So 244 HOST and CI rows (229 before Amendment 1) bind to a composed run's build and stores
````

### E012 — A-05

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §3.5, the NONE item (base line 958): the NONE count; old text at base lines 958–958
- **Items:** A-05
- **Approving OQ and answer:** OQ-17: "Defer to release gate (Recommended)" — option text: "DCO becomes a HUMAN row at the first public release gate; round 1 does not enforce it on the chain's history." / consequence: "Re-home to release group (Recommended)" — option text: "Amend REQ-PLAT-601 into the release group: it closes at the first public release gate, reported 'release-gate', and never blocks round-1 exit."
- **ADR:** A-05: Yes: deferring DCO is a governance decision. The ADR lands in T16 (PLAT-5)
- **Scope:** replacement: 62 becomes 63, with the earlier count kept in parentheses

**Old text**

````text
The 62 rows no run can observe close at their own layer
````

**New text**

````text
The 63 rows no run can observe (62 before Amendment 1 added REQ-PLAT-601, OQ-17) close at their own layer
````

### E013 — A-05

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §3.6 heading (base line 962): the NONE count; old text at base lines 962–962
- **Items:** A-05
- **Approving OQ and answer:** OQ-17: "Defer to release gate (Recommended)" — option text: "DCO becomes a HUMAN row at the first public release gate; round 1 does not enforce it on the chain's history." / consequence: "Re-home to release group (Recommended)" — option text: "Amend REQ-PLAT-601 into the release group: it closes at the first public release gate, reported 'release-gate', and never blocks round-1 exit."
- **ADR:** A-05: Yes: deferring DCO is a governance decision. The ADR lands in T16 (PLAT-5)
- **Scope:** replacement: 62 becomes 63 (the anchor `s3-6` is unchanged)

**Old text**

````text
### 3.6 C0 requirements with no live observation (NONE, 62)

````

**New text**

````text
### 3.6 C0 requirements with no live observation (NONE, 63)

````

### E014 — A-05

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §3.6, the Release item (base line 968): count, list and the Amendment 1 sentence; old text at base lines 968–968
- **Items:** A-05
- **Approving OQ and answer:** OQ-17: "Defer to release gate (Recommended)" — option text: "DCO becomes a HUMAN row at the first public release gate; round 1 does not enforce it on the chain's history." / consequence: "Re-home to release group (Recommended)" — option text: "Amend REQ-PLAT-601 into the release group: it closes at the first public release gate, reported 'release-gate', and never blocks round-1 exit."
- **ADR:** A-05: Yes: deferring DCO is a governance decision. The ADR lands in T16 (PLAT-5)
- **Scope:** replacement: 21 becomes 22; REQ-PLAT-601 is added to the list with its reason

**Old text**

````text
- **Release (21).** Rows that close at the operator-approved release gate (REQ-ARCH-1210) or at a CI policy check. These include the ten L4 release and governance rows re-placed from X4's SPEC rule (SR-21): REQ-DX-606, REQ-DX-618, REQ-DX-622, REQ-PLAT-106, REQ-PLAT-209, REQ-PLAT-215, REQ-PLAT-216, REQ-PLAT-324, REQ-PLAT-422, REQ-PLAT-602,
````

**New text**

````text
- **Release (22).** Rows that close at the operator-approved release gate (REQ-ARCH-1210) or at a CI policy check. These include the ten L4 release and governance rows re-placed from X4's SPEC rule (SR-21), and REQ-PLAT-601, which Amendment 1 re-homes here (operator, OQ-17: DCO sign-off is deferred to the first public release gate; the row is reported `release-gate` and never blocks round-1 exit): REQ-DX-606, REQ-DX-618, REQ-DX-622, REQ-PLAT-106, REQ-PLAT-209, REQ-PLAT-215, REQ-PLAT-216, REQ-PLAT-324, REQ-PLAT-422, REQ-PLAT-601, REQ-PLAT-602,
````

### E015 — A-06

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §3.8, the "GATE-LIVE-0's share" item (base line 1004), replaced with the leg worker's text and the paying line; old text at base lines 1004–1004
- **Items:** A-06
- **Approving OQ and answer:** OQ-01: First answer: "it sounds like we should fund the 6 runs if that's what's required to rectify the issue but i'm not sure i understand the issue". After the coordinator's explanation: "Yes, move 6 freed runs (Recommended)" — option text: "The first gate's release becomes 90 runs, funded from the 48 already-reserved spare LV-04 runs (about $0.28 expected, $1.80 worst case); total spend stays inside $162; 42 spare runs remain for later residual cells."
- **ADR:** A-06: No: a budget allocation; the answer is the record (BM-GATE-05)
- **Scope:** replacement of the item; the old figures are kept inside the new text

**Old text**

````text
- **GATE-LIVE-0's share.** 84 run-equivalents: LV-01's 9 gate runs plus the G0 halves of LV-02, LV-03, LV-05 and LV-10. That is about USD 3.90 expected and USD 25.20 at the ceilings (X4 `round1-spend.csv`), released first.

````

**New text**

````text
- **GATE-LIVE-0's share.** Under the operator's OQ-01 ruling (Amendment 1) it is 90 run-equivalents, released first: X4's 84 (LV-01's 9 gate runs plus the G0 halves of LV-02, LV-03, LV-05 and LV-10, about USD 3.90 expected and USD 25.20 at the ceilings, X4 `round1-spend.csv`) plus the GATE-LIVE-0 runs of CELL-02c and CELL-10b, moved from LV-04's 48 freed run-equivalents (§3.4.1) so that 42 stay spare. That is about USD 4.18 expected and USD 27.00 at the ceilings, with the round-1 totals unchanged ([`leg-amendments-r1.csv`](2_canonical_spec_artifacts/leg-amendments-r1.csv)). **The line that pays for the six runs** is LV-04's freed OBS-S3-003 allowance (X4 `round1-spend.csv`, line LV-04). X4r1's added-cell line (48 run-equivalents, `spend-reconciliation.csv`; `gate-scope-summary.txt`:12 and :19) lists the same six runs, and they are not paid twice: that line pays only for its other 42, and its six undrawn run-equivalents stay inside the reservation, released only by the operator (Q-57). The totals stay 532 run-equivalents (USD 24.71 expected, USD 159.60 at the ceilings) and USD 160.29 with the runner lines, against the USD 162 cap.

````

### E016 — A-15

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §7.2, the Tiers paragraph (base line 2128), appended; old text at base lines 2128–2128
- **Items:** A-15
- **Approving OQ and answer:** OQ-13: "npm only; code host refuses (Recommended)" — option text: "Amend the spec to enumerate 'registry-readonly' as the npm registry (read-only GETs, credential-minting paths excluded), the round-1 need; 'code-host-readonly' refuses at round 1 with a typed reason (its rows decided at exit)."
- **ADR:** A-15: No: preset data and a typed refusal; T47 (MC-8) notes it
- **Scope:** insertion only; removes no word of the base

**Old text**

````text
Its presets include the model-provider route and the read-only registry preset (OBS-S4-001).

````

**New text**

````text
Its presets include the model-provider route and the read-only registry preset (OBS-S4-001). **The read-only presets at C0 (Amendment 1; operator, OQ-13).** `registry-readonly` is the npm registry only: read-only GETs, with its credential-minting paths excluded (REQ-SEC-442, REQ-SEC-443). `code-host-readonly` refuses at C0 with a typed reason, and its rows are decided at round-1 exit (REQ-ARCH-1502 (5)).

````

### E017 — A-14

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §8.1, Policy and UX: a new item after the approval-fatigue item (base line 2213); old text at base lines 2213–2213
- **Items:** A-14
- **Approving OQ and answer:** OQ-11: "Adopt the proposal (Recommended)" — option text: "Amend the spec to adopt the design note's preset: a routine permit over the tools part's read-only command forms. The comparison arm runs as planned."
- **ADR:** A-14: No: the proposal is adopted as written; T56 (AUTH-6) records its use
- **Scope:** insertion only; removes no word of the base

**Old text**

````text
- **Approval-fatigue observations** stay open until executed (REQ-SEC-644). OBS-S3-003's approval-rate cells run on LV-04.

````

**New text**

````text
- **Approval-fatigue observations** stay open until executed (REQ-SEC-644). OBS-S3-003's approval-rate cells run on LV-04.
- **The read-only command preset (Amendment 1; operator, OQ-11).** `heniochos/preset/readonly-commands@1` is adopted as S3 §8 proposes it ([S3:1273](design/S3_authority_capabilities.md#L1273)): a `routine` permit over the `tools` part's read-only command forms (K3's classifier allowlist), shipped as `authority` part data beside REQ-SEC-604's presets. LV-04's OBS-S3-003 comparison arm, with and without it, runs as planned (REQ-SEC-644).

````

### E018 — A-13

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §8.3, the Tiers paragraph (base line 2426), appended; old text at base lines 2426–2426
- **Items:** A-13
- **Approving OQ and answer:** OQ-08: "Instructions loader (Recommended)" — option text: "Amend the spec to name the round-1 instructions loader as the writer (the spec already says these rules 'ship with the skills and MCP loaders'); admissions live in the run store's authority stream, tools-mcp reads them through a contracts seam, and a revoke is a configuration change recorded at the next admission."
- **ADR:** A-13: Yes: a writer placement. The ADR lands in T80 (HAR-18)
- **Scope:** insertion only; removes no word of the base

**Old text**

````text
The C0 trust rules that ship with the skills and MCP loaders are in their parts (X4 §3.1).

````

**New text**

````text
The C0 trust rules that ship with the skills and MCP loaders are in their parts (X4 §3.1). **The C0 writer of the admission facts (Amendment 1; operator, OQ-08).** At C0 the round-1 instructions loader writes `trust.admission.proposed`, `trust.admission.recorded` and `trust.admission.status`, and `trust` stays their semantic owner (X1 [`event-registry.csv`](design/X1_artifacts/event-registry.csv), unchanged). Admissions live in the run store's authority stream, `tools-mcp` reads them through a `contracts` seam, and a revoke is a configuration change recorded at the next admission. This is the C0 placement behind the trust rows REQ-SEC-302, -303, -313, -314, -321, -322, -326, -342, REQ-KRN-440 and REQ-KRN-735: where one of them has `trust` record an admission fact at C0, the instructions loader writes it.

````

### E019 — A-16

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §9.3, the Tiers paragraph (base line 2777), appended; old text at base lines 2777–2777
- **Items:** A-16
- **Approving OQ and answer:** OQ-14: "Refuse HTTP, clauses to round 2 (Recommended)" — option text: "Round 1 refuses HTTP MCP servers with a typed reason (fail-closed); the HTTP clauses of those rows become 'later' slices by amendment; the rows stay in round 1."
- **ADR:** A-16: No: a slice boundary and a typed refusal
- **Scope:** insertion only; removes no word of the base

**Old text**

````text
tool search, code mode and remote MCP OAuth C1 · 2.

````

**New text**

````text
tool search, code mode and remote MCP OAuth C1 · 2. **HTTP MCP servers (Amendment 1; operator, OQ-14).** C0 refuses an HTTP MCP server with a typed reason (fail-closed). The HTTP clauses of REQ-KRN-433, REQ-KRN-441, REQ-POS-616 and REQ-SEC-302 are later slices at C1, and the rows stay C0.

````

### E020 — A-12

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §13.4, a new paragraph before the Restore paragraph (base line 4651); old text at base lines 4651–4651
- **Items:** A-12
- **Approving OQ and answer:** OQ-05: "New kernel-free package (Recommended)" — option text: "Add a small round-1 package row to the package graph by amendment (re-checked acyclic and tier-ordered); its limits at round 1 are run and maintenance only. No reading of the contracts wording needed."
- **ADR:** A-12: Yes: a package-graph decision. The ADR lands in T85 (PLAT-6)
- **Scope:** insertion only; removes no word of the base

**Old text**

````text
**Restore.** A restored store stays in recovery hold at every tier
````

**New text**

````text
**The C0 home of deployment validation (Amendment 1; operator, OQ-05).** The L5-A `DeploymentProfile` and `DeploymentSupervisor` live at C0 in the kernel-free `deployment` package (§2.2; REQ-PLAT-325). REQ-PLAT-323's C0 limits are run and maintenance only; uploads and client queues stay C1.

**Restore.** A restored store stays in recovery hold at every tier
````

### E021 — A-12

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §13.6, the census paragraph (base line 4720), appended; old text at base lines 4720–4720
- **Items:** A-12
- **Approving OQ and answer:** OQ-05: "New kernel-free package (Recommended)" — option text: "Add a small round-1 package row to the package graph by amendment (re-checked acyclic and tier-ordered); its limits at round 1 are run and maintenance only. No reading of the contracts wording needed."
- **ADR:** A-12: Yes: a package-graph decision. The ADR lands in T85 (PLAT-6)
- **Scope:** insertion only; removes no word of the base

**Old text**

````text
Where the joins file and the supplement differ, the supplement governs.

````

**New text**

````text
Where the joins file and the supplement differ, the supplement governs. Amendment 1's [`a1-census-supplement.csv`](2_canonical_spec_artifacts/a1-census-supplement.csv) adds the `deployment` package row and re-homes the `server::deployment` facet to it (operator, OQ-05; §2.2), and it governs the same way.

````

### E022 — A-01

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Appendix D.2, a new item after the closed value domains item (base line 7781); old text at base lines 7781–7781
- **Items:** A-01
- **Approving OQ and answer:** OQ-07: First answer: "i'm not sure about this one, help me decide best path and why". After the coordinator's explanation: "Yes, register #2 only (Recommended)" — option text: "One small registry amendment (an id and version for the existing not-scorable vocabulary); no new event family in the round-1 ledger, no invented spellings." The confirmed reading: #1 supply-chain decisions persist as committed, content-addressed audit files from the build tooling, with confidential attachments refused at C0; #3 operator-layer settings are recorded through the existing admission records, and mid-run changes are refused.
- **ADR:** A-01: No: registry data. T86 (MS-5) records its use
- **Scope:** insertion only; removes no word of the base

**Old text**

````text
- **Closed value domains:** [`reserved-values.csv`](design/X1_artifacts/reserved-values.csv), 193 rows across 22 domains, listed below.

````

**New text**

````text
- **Closed value domains:** [`reserved-values.csv`](design/X1_artifacts/reserved-values.csv), 193 rows across 22 domains, listed below.
- **Amendment 1 (operator, OQ-07 item 2):** [`reserved-values-amendment-1.csv`](2_canonical_spec_artifacts/reserved-values-amendment-1.csv) is adopted by reference as one further closed domain, `outcome.not-scorable-reason@1`, REQ-EVAL-103's closed, versioned not-scorable vocabulary, holding K6's `NotScorableReason` (10 values) and E3's reward-file reasons (8 values), kept source-qualified.

````

### R01b — A-02

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-PLAT-302, part-table row (§13.4); old text at base lines 4664–4664
- **Items:** A-02
- **Approving OQ and answer:** OQ-15: First answer: "again i'm not really sure but you should amend if that's the best outcome in your critical judgement". The coordinator drafted the text (agent-drafted: "(1) REQ-PLAT-302's C0 slice is SQLite-serialized writes from several local processes plus independent homes; the serving daemon is C1. (2) REQ-DX-513/REQ-SEC-308's C0 slice is refusal-only: an install step is refused with a typed reason, never executed. (3) REQ-DX-610's C0 walk documents no pre-start preview; the preview arrives with its surface."). The operator confirmed that exact text: "Confirm, amend all three (Recommended)".
- **ADR:** A-02: No: a scope statement. T24 notes it
- **Scope:** row replaced; cells changed: tier, disp

**Old text**

````text
| <a id="req-req-plat-302"></a>REQ-PLAT-302 | One local engine per home serializes SQLite writes and serves local clients while independent standalone homes remain possible *(L5:480)* | C0 · 1; later: later slice(s) at C1 as stated in the source note | live-executed | LV-02 COMPOSED · G0 and G1 · spine | adopted |
````

**New text**

````text
| <a id="req-req-plat-302"></a>REQ-PLAT-302 | One local engine per home serializes SQLite writes and serves local clients while independent standalone homes remain possible *(L5:480)* | C0 · 1 (SQLite-serialized writes from several local processes plus independent homes; Amendment 1, OQ-15 item 1); later: the serving daemon at C1 (later slice(s) at C1 as stated in the source note) | live-executed | LV-02 COMPOSED · G0 and G1 · spine | **revised** (Amendment 1 (operator, OQ-15): C0 slice stated) |
````

### R01a — A-02

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-PLAT-302, Appendix A row; old text at base lines 6365–6365
- **Items:** A-02
- **Approving OQ and answer:** OQ-15: First answer: "again i'm not really sure but you should amend if that's the best outcome in your critical judgement". The coordinator drafted the text (agent-drafted: "(1) REQ-PLAT-302's C0 slice is SQLite-serialized writes from several local processes plus independent homes; the serving daemon is C1. (2) REQ-DX-513/REQ-SEC-308's C0 slice is refusal-only: an install step is refused with a typed reason, never executed. (3) REQ-DX-610's C0 walk documents no pre-start preview; the preview arrives with its surface."). The operator confirmed that exact text: "Confirm, amend all three (Recommended)".
- **ADR:** A-02: No: a scope statement. T24 notes it
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-PLAT-302 | [§13.4](#req-req-plat-302) | LV-02 COMPOSED · G-LIVE-0 and G-LIVE-1 | platform | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-PLAT-302 | [§13.4](#req-req-plat-302) | LV-02 COMPOSED · G-LIVE-0 and G-LIVE-1 | platform | C0 | 1 | live-executed | revised | A-HYP; Amendment 1 (operator, OQ-15): item 1, the C0 slice is SQLite-serialized writes from several local processes plus independent homes; the serving daemon is C1 (tier cell, §13.4) |
````

### R02b — A-03

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-DX-513, part-table row (§13.2); old text at base lines 4565–4565
- **Items:** A-03
- **Approving OQ and answer:** OQ-15: First answer: "again i'm not really sure but you should amend if that's the best outcome in your critical judgement". The coordinator drafted the text (agent-drafted: "(1) REQ-PLAT-302's C0 slice is SQLite-serialized writes from several local processes plus independent homes; the serving daemon is C1. (2) REQ-DX-513/REQ-SEC-308's C0 slice is refusal-only: an install step is refused with a typed reason, never executed. (3) REQ-DX-610's C0 walk documents no pre-start preview; the preview arrives with its surface."). The operator confirmed that exact text: "Confirm, amend all three (Recommended)".
- **ADR:** A-03: No
- **Scope:** row replaced; cells changed: tier, disp

**Old text**

````text
| <a id="req-req-dx-513"></a>REQ-DX-513 | Disable lifecycle scripts and admit any necessary build/install command separately with exact inputs/outputs and sandboxed finite authority. *(U5:674)* | C0 · 1; later: later slice(s) at C1 as stated in the source note | fixture-verified | LV-11 CI · G0 and G1 · spine | adopted |
````

**New text**

````text
| <a id="req-req-dx-513"></a>REQ-DX-513 | Disable lifecycle scripts and admit any necessary build/install command separately with exact inputs/outputs and sandboxed finite authority. *(U5:674)* | C0 · 1 (refusal-only: an install step is refused with a typed reason, never executed; Amendment 1, OQ-15 item 2); later: later slice(s) at C1 as stated in the source note | fixture-verified | LV-11 CI · G0 and G1 · spine | **revised** (Amendment 1 (operator, OQ-15): C0 slice refusal-only) |
````

### R02a — A-03

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-DX-513, Appendix A row; old text at base lines 5343–5343
- **Items:** A-03
- **Approving OQ and answer:** OQ-15: First answer: "again i'm not really sure but you should amend if that's the best outcome in your critical judgement". The coordinator drafted the text (agent-drafted: "(1) REQ-PLAT-302's C0 slice is SQLite-serialized writes from several local processes plus independent homes; the serving daemon is C1. (2) REQ-DX-513/REQ-SEC-308's C0 slice is refusal-only: an install step is refused with a typed reason, never executed. (3) REQ-DX-610's C0 walk documents no pre-start preview; the preview arrives with its surface."). The operator confirmed that exact text: "Confirm, amend all three (Recommended)".
- **ADR:** A-03: No
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-DX-513 | [§13.2](#req-req-dx-513) | LV-11 CI · G-LIVE-0 and G-LIVE-1 · bound to the composed run's build and stores (SR-03) | platform | C0 | 1 | fixture-verified | adopted | A-X4 X4-KEEP |
````

**New text**

````text
| REQ-DX-513 | [§13.2](#req-req-dx-513) | LV-11 CI · G-LIVE-0 and G-LIVE-1 · bound to the composed run's build and stores (SR-03) | platform | C0 | 1 | fixture-verified | revised | A-X4 X4-KEEP; Amendment 1 (operator, OQ-15): item 2, the C0 slice is refusal-only: an install step is refused with a typed reason, never executed (tier cell, §13.2) |
````

### R03b — A-03

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-SEC-308, part-table row (§13.2); old text at base lines 4593–4593
- **Items:** A-03
- **Approving OQ and answer:** OQ-15: First answer: "again i'm not really sure but you should amend if that's the best outcome in your critical judgement". The coordinator drafted the text (agent-drafted: "(1) REQ-PLAT-302's C0 slice is SQLite-serialized writes from several local processes plus independent homes; the serving daemon is C1. (2) REQ-DX-513/REQ-SEC-308's C0 slice is refusal-only: an install step is refused with a typed reason, never executed. (3) REQ-DX-610's C0 walk documents no pre-start preview; the preview arrives with its surface."). The operator confirmed that exact text: "Confirm, amend all three (Recommended)".
- **ADR:** A-03: No
- **Scope:** row replaced; cells changed: tier, disp

**Old text**

````text
| <a id="req-req-sec-308"></a>REQ-SEC-308 | Installing an extension never runs install-time scripts for any package in its closure; a package that needs a build or native step is refused with `trust/install_script` unless the step is admitted as a `sandboxed-exec` command listed in the capability summary. *(S6:981)* | C0 · 1; later: C1 | fixture-verified | LV-11 CI · G0 and G1 · spine | adopted |
````

**New text**

````text
| <a id="req-req-sec-308"></a>REQ-SEC-308 | Installing an extension never runs install-time scripts for any package in its closure; a package that needs a build or native step is refused with `trust/install_script` unless the step is admitted as a `sandboxed-exec` command listed in the capability summary. *(S6:981)* | C0 · 1 (refusal-only: an install step is refused with a typed reason, never executed; Amendment 1, OQ-15 item 2); later: C1 | fixture-verified | LV-11 CI · G0 and G1 · spine | **revised** (Amendment 1 (operator, OQ-15): C0 slice refusal-only) |
````

### R03a — A-03

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-SEC-308, Appendix A row; old text at base lines 7120–7120
- **Items:** A-03
- **Approving OQ and answer:** OQ-15: First answer: "again i'm not really sure but you should amend if that's the best outcome in your critical judgement". The coordinator drafted the text (agent-drafted: "(1) REQ-PLAT-302's C0 slice is SQLite-serialized writes from several local processes plus independent homes; the serving daemon is C1. (2) REQ-DX-513/REQ-SEC-308's C0 slice is refusal-only: an install step is refused with a typed reason, never executed. (3) REQ-DX-610's C0 walk documents no pre-start preview; the preview arrives with its surface."). The operator confirmed that exact text: "Confirm, amend all three (Recommended)".
- **ADR:** A-03: No
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-SEC-308 | [§13.2](#req-req-sec-308) | LV-11 CI · G-LIVE-0 and G-LIVE-1 · bound to the composed run's build and stores (SR-03) | platform | C0 | 1 | fixture-verified | adopted | A-X4 X4-SLICE |
````

**New text**

````text
| REQ-SEC-308 | [§13.2](#req-req-sec-308) | LV-11 CI · G-LIVE-0 and G-LIVE-1 · bound to the composed run's build and stores (SR-03) | platform | C0 | 1 | fixture-verified | revised | A-X4 X4-SLICE; Amendment 1 (operator, OQ-15): item 2, the C0 slice is refusal-only: an install step is refused with a typed reason, never executed (tier cell, §13.2) |
````

### R04b — A-04

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-DX-610, part-table row (§13.6); old text at base lines 4742–4742
- **Items:** A-04
- **Approving OQ and answer:** OQ-15: First answer: "again i'm not really sure but you should amend if that's the best outcome in your critical judgement". The coordinator drafted the text (agent-drafted: "(1) REQ-PLAT-302's C0 slice is SQLite-serialized writes from several local processes plus independent homes; the serving daemon is C1. (2) REQ-DX-513/REQ-SEC-308's C0 slice is refusal-only: an install step is refused with a typed reason, never executed. (3) REQ-DX-610's C0 walk documents no pre-start preview; the preview arrives with its surface."). The operator confirmed that exact text: "Confirm, amend all three (Recommended)".
- **ADR:** A-04: No
- **Scope:** row replaced; cells changed: tier, disp

**Old text**

````text
| <a id="req-req-dx-610"></a>REQ-DX-610 | Preview finite complete resource/cost envelopes and deliberate installation/effect/disclosure decisions, preserving unknown exposure and refusing unsupported hard-budget claims. *(U6:590)* | C0 · 1 | live-executed | LV-13 COMPOSED · G1 only · spine | adopted |
````

**New text**

````text
| <a id="req-req-dx-610"></a>REQ-DX-610 | Preview finite complete resource/cost envelopes and deliberate installation/effect/disclosure decisions, preserving unknown exposure and refusing unsupported hard-budget claims. *(U6:590)* | C0 · 1 (the C0 walk documents no pre-start preview; Amendment 1, OQ-15 item 3); later: the pre-start preview, which arrives with its surface | live-executed | LV-13 COMPOSED · G1 only · spine | **revised** (Amendment 1 (operator, OQ-15): preview clause moved to a later slice) |
````

### R04a — A-04

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-DX-610, Appendix A row; old text at base lines 5383–5383
- **Items:** A-04
- **Approving OQ and answer:** OQ-15: First answer: "again i'm not really sure but you should amend if that's the best outcome in your critical judgement". The coordinator drafted the text (agent-drafted: "(1) REQ-PLAT-302's C0 slice is SQLite-serialized writes from several local processes plus independent homes; the serving daemon is C1. (2) REQ-DX-513/REQ-SEC-308's C0 slice is refusal-only: an install step is refused with a typed reason, never executed. (3) REQ-DX-610's C0 walk documents no pre-start preview; the preview arrives with its surface."). The operator confirmed that exact text: "Confirm, amend all three (Recommended)".
- **ADR:** A-04: No
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-DX-610 | [§13.6](#req-req-dx-610) | LV-13 COMPOSED · GATE-LIVE-1 only | docs | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-DX-610 | [§13.6](#req-req-dx-610) | LV-13 COMPOSED · GATE-LIVE-1 only | docs | C0 | 1 | live-executed | revised | A-HYP; Amendment 1 (operator, OQ-15): item 3, the C0 walk documents no pre-start preview; the preview arrives with its surface (tier cell, §13.6) |
````

### R05b — A-05

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-PLAT-601, part-table row (§13.3); old text at base lines 4624–4624
- **Items:** A-05
- **Approving OQ and answer:** OQ-17: "Defer to release gate (Recommended)" — option text: "DCO becomes a HUMAN row at the first public release gate; round 1 does not enforce it on the chain's history." / consequence: "Re-home to release group (Recommended)" — option text: "Amend REQ-PLAT-601 into the release group: it closes at the first public release gate, reported 'release-gate', and never blocks round-1 exit."
- **ADR:** A-05: Yes: deferring DCO is a governance decision. The ADR lands in T16 (PLAT-5)
- **Scope:** row replaced; cells changed: layer, path, disp

**Old text**

````text
| <a id="req-req-plat-601"></a>REQ-PLAT-601 | Contribution intake shall require DCO1.1 certification, explicit inbound terms and third-party provenance without inferred employer or generated-work rights. *(L4:437)* | C0 · 1 | fixture-verified | LV-11 CI · G1 only | adopted |
````

**New text**

````text
| <a id="req-req-plat-601"></a>REQ-PLAT-601 | Contribution intake shall require DCO1.1 certification, explicit inbound terms and third-party provenance without inferred employer or generated-work rights. *(L4:437)* | C0 · 1 | engineered | NONE (release) | **revised** (Amendment 1 (operator, OQ-17): re-homed to the release group; closes at the first operator-approved release gate, reported `release-gate`, never blocking round-1 exit) |
````

### R05a — A-05

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-PLAT-601, Appendix A row; old text at base lines 6458–6458
- **Items:** A-05
- **Approving OQ and answer:** OQ-17: "Defer to release gate (Recommended)" — option text: "DCO becomes a HUMAN row at the first public release gate; round 1 does not enforce it on the chain's history." / consequence: "Re-home to release group (Recommended)" — option text: "Amend REQ-PLAT-601 into the release group: it closes at the first public release gate, reported 'release-gate', and never blocks round-1 exit."
- **ADR:** A-05: Yes: deferring DCO is a governance decision. The ADR lands in T16 (PLAT-5)
- **Scope:** row replaced; cells changed: hook, layer, disp, reason

**Old text**

````text
| REQ-PLAT-601 | [§13.3](#req-req-plat-601) | LV-11 CI · GATE-LIVE-1 only · bound to the composed run's build and stores (SR-03) | platform | C0 | 1 | fixture-verified | adopted | A-X4 SPEC |
````

**New text**

````text
| REQ-PLAT-601 | [§13.3](#req-req-plat-601) | NONE (release): closes at the operator-approved release gate (REQ-ARCH-1210) or a CI policy check; listed as not live-verified | platform | C0 | 1 | engineered | revised | A-X4 SPEC; Amendment 1 (operator, OQ-17): DCO deferred to the first public release gate; re-homed from LV-11 CI (GATE-LIVE-1) to the release group (§3.6), reported `release-gate` and never blocking round-1 exit (REQ-ARCH-1502 (3)); layer engineered (SR-22) |
````

### R06b — A-05

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-ARCH-1502, part-table row (§3.11); old text at base lines 1095–1095
- **Items:** A-05
- **Approving OQ and answer:** OQ-17: "Defer to release gate (Recommended)" — option text: "DCO becomes a HUMAN row at the first public release gate; round 1 does not enforce it on the chain's history." / consequence: "Re-home to release group (Recommended)" — option text: "Amend REQ-PLAT-601 into the release group: it closes at the first public release gate, reported 'release-gate', and never blocks round-1 exit."
- **ADR:** A-05: Yes: deferring DCO is a governance decision. The ADR lands in T16 (PLAT-5)
- **Scope:** row replaced; cells changed: text, disp

**Old text**

````text
| <a id="req-req-arch-1502"></a>REQ-ARCH-1502 | Round 1 exits at GATE-LIVE-1 under one rule. (1) Every C0 row on a claimed platform's legs (macOS 14.4 on the named host) passes, or is a NONE row closed at its own layer (§3.6); a hold on any such row blocks exit. (2) A row whose only path is LV-12 (15 rows) or LV-14 never blocks exit, because Q-58's selected option makes the Linux claim conditional ("C0 can claim Linux if LV-12 passes") and gives Windows refusal evidence only: if LV-12 does not pass within Q-58's three jobs, Linux stays unclaimed, its rows are reported `platform-held` with no Linux claim, and they carry to the round that next runs a Linux leg; this is a platform-scoped hold, not a waiver, because no claim is made for that platform. (3) The release-group NONE rows (§3.6, 21 rows, including REQ-PLAT-602, -603, -616 and -621) close at the first operator-approved release gate (REQ-ARCH-1210), not at round-1 exit, and are reported `release-gate`. (4) A cell designed to be not-scorable is expected missing data and never holds a row; an unexpected not-scorable cell holds its row (§3.4.1). (5) Any other hold blocks exit unless a REQ-SCOPE-316 waiver exists: an operator ruling recorded in DECISIONS naming the leg, the rows and the reason, never a blanket acceptance *(O3; FND-O2-055, FND-O2-057, FND-O2-058, FND-O2-060, FND-O2-056, FND-X4-012)* | spec (no round) | engineered |  | **new** (O3; FND-O2-055, FND-O2-057, FND-O2-058, FND-O2-060, FND-O2-056, FND-X4-012) |
````

**New text**

````text
| <a id="req-req-arch-1502"></a>REQ-ARCH-1502 | Round 1 exits at GATE-LIVE-1 under one rule. (1) Every C0 row on a claimed platform's legs (macOS 14.4 on the named host) passes, or is a NONE row closed at its own layer (§3.6); a hold on any such row blocks exit. (2) A row whose only path is LV-12 (15 rows) or LV-14 never blocks exit, because Q-58's selected option makes the Linux claim conditional ("C0 can claim Linux if LV-12 passes") and gives Windows refusal evidence only: if LV-12 does not pass within Q-58's three jobs, Linux stays unclaimed, its rows are reported `platform-held` with no Linux claim, and they carry to the round that next runs a Linux leg; this is a platform-scoped hold, not a waiver, because no claim is made for that platform. (3) The release-group NONE rows (§3.6, 22 rows, including REQ-PLAT-601, -602, -603, -616 and -621) close at the first operator-approved release gate (REQ-ARCH-1210), not at round-1 exit, and are reported `release-gate`. (4) A cell designed to be not-scorable is expected missing data and never holds a row; an unexpected not-scorable cell holds its row (§3.4.1). (5) Any other hold blocks exit unless a REQ-SCOPE-316 waiver exists: an operator ruling recorded in DECISIONS naming the leg, the rows and the reason, never a blanket acceptance *(O3; FND-O2-055, FND-O2-057, FND-O2-058, FND-O2-060, FND-O2-056, FND-X4-012)* | spec (no round) | engineered |  | **revised** (Amendment 1 (operator, OQ-17): (3) counts 22 release-group rows, REQ-PLAT-601 added) · **new** (O3; FND-O2-055, FND-O2-057, FND-O2-058, FND-O2-060, FND-O2-056, FND-X4-012) |
````

### R06a — A-05

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-ARCH-1502, Appendix A row; old text at base lines 5148–5148
- **Items:** A-05
- **Approving OQ and answer:** OQ-17: "Defer to release gate (Recommended)" — option text: "DCO becomes a HUMAN row at the first public release gate; round 1 does not enforce it on the chain's history." / consequence: "Re-home to release group (Recommended)" — option text: "Amend REQ-PLAT-601 into the release group: it closes at the first public release gate, reported 'release-gate', and never blocks round-1 exit."
- **ADR:** A-05: Yes: deferring DCO is a governance decision. The ADR lands in T16 (PLAT-5)
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-ARCH-1502 | [§3.11](#req-req-arch-1502) | engineered: spec review of this text at O4; O6 carries it into the round-1 exit criteria | spec-process | spec | — | engineered | adopted | O3 (FND-O2-055, FND-O2-057, FND-O2-058, FND-O2-060, FND-O2-056, FND-X4-012): new requirement on O3's block REQ-ARCH-1500–1599; one exit rule for held, platform-held, release-gate and not-scorable rows (mvp-realism L4) |
````

**New text**

````text
| REQ-ARCH-1502 | [§3.11](#req-req-arch-1502) | engineered: spec review of this text at O4; O6 carries it into the round-1 exit criteria | spec-process | spec | — | engineered | revised | O3 (FND-O2-055, FND-O2-057, FND-O2-058, FND-O2-060, FND-O2-056, FND-X4-012): new requirement on O3's block REQ-ARCH-1500–1599; one exit rule for held, platform-held, release-gate and not-scorable rows (mvp-realism L4); Amendment 1 (operator, OQ-17): item (3)'s release group is 22 rows, with REQ-PLAT-601 re-homed there |
````

### R10b — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-DX-141, part-table row (§12.6); old text at base lines 4480–4480
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: layer, path, disp

**Old text**

````text
| <a id="req-req-dx-141"></a>REQ-DX-141 | The plan digest covers component code and configuration, the model reference and adapter identity, the whole resolved envelope, the effect policy, and the policy, sandbox, workspace and profile digests; it excludes price tables, capability snapshots and a hosted participant's reported version, which are recorded beside it. *(U1:1390)* | C0 · 1 | live-executed | LV-01 COMPOSED · G0 (3 cases) and G1 (all cases) | adopted |
````

**New text**

````text
| <a id="req-req-dx-141"></a>REQ-DX-141 | The plan digest covers component code and configuration, the model reference and adapter identity, the whole resolved envelope, the effect policy, and the policy, sandbox, workspace and profile digests; it excludes price tables, capability snapshots and a hosted participant's reported version, which are recorded beside it. *(U1:1390)* | C0 · 1 | fixture-verified | LV-01 HOST · G0 and G1 · HOST-01h | **revised** (Amendment 1 (operator, OQ-02): path re-placed HOST, §3.4.2) |
````

### R10a — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-DX-141, Appendix A row; old text at base lines 5181–5181
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: hook, layer, disp, reason

**Old text**

````text
| REQ-DX-141 | [§12.6](#req-req-dx-141) | LV-01 COMPOSED · G-LIVE-0 (3 cases) and G-LIVE-1 (all cases) | sdk | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-DX-141 | [§12.6](#req-req-dx-141) | LV-01 HOST · GATE-LIVE-0 and GATE-LIVE-1 · HOST-01h · bound to the composed run's build and stores (SR-03) | sdk | C0 | 1 | fixture-verified | revised | A-HYP; Amendment 1 (operator, OQ-02): path re-placed COMPOSED → HOST, observed only by HOST-01h (`leg-amendments-r1.csv`, §3.4.2; REQ-ARCH-1301); layer fixture-verified (SR-22) |
````

### R11b — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-108, part-table row (§9.5); old text at base lines 2926–2926
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: layer, path, disp

**Old text**

````text
| <a id="req-req-krn-108"></a>REQ-KRN-108 | Swapping the strategy is a data change in the agent definition. Two runs that differ only in strategy binding share the execution envelope, parts, event kinds and terminal vocabulary. *(K1:1414)* | C0 · 1 | live-executed | LV-01 COMPOSED · G0 (3 cases) and G1 (all cases) | adopted |
````

**New text**

````text
| <a id="req-req-krn-108"></a>REQ-KRN-108 | Swapping the strategy is a data change in the agent definition. Two runs that differ only in strategy binding share the execution envelope, parts, event kinds and terminal vocabulary. *(K1:1414)* | C0 · 1 | fixture-verified | LV-01 HOST · G0 and G1 · HOST-01h | **revised** (Amendment 1 (operator, OQ-02): path re-placed HOST, §3.4.2) |
````

### R11a — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-108, Appendix A row; old text at base lines 5791–5791
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: hook, layer, disp, reason

**Old text**

````text
| REQ-KRN-108 | [§9.5](#req-req-krn-108) | LV-01 COMPOSED · G-LIVE-0 (3 cases) and G-LIVE-1 (all cases) | strategies | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-KRN-108 | [§9.5](#req-req-krn-108) | LV-01 HOST · GATE-LIVE-0 and GATE-LIVE-1 · HOST-01h · bound to the composed run's build and stores (SR-03) | strategies | C0 | 1 | fixture-verified | revised | A-HYP; Amendment 1 (operator, OQ-02): path re-placed COMPOSED → HOST, observed only by HOST-01h (`leg-amendments-r1.csv`, §3.4.2; REQ-ARCH-1301); layer fixture-verified (SR-22) |
````

### R12b — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-111, part-table row (§9.5); old text at base lines 2928–2928
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: layer, path, disp

**Old text**

````text
| <a id="req-req-krn-111"></a>REQ-KRN-111 | A strategy whose declared requirements (exec, structured outputs, validators, code isolate, sub-calls, children) the bound parts cannot meet is refused at admission with `refused/unsupported_requirement`. There is no fallback to another strategy. *(K1:1417)* | C0 · 1 | live-executed | LV-01 COMPOSED · G0 (3 cases) and G1 (all cases) | adopted |
````

**New text**

````text
| <a id="req-req-krn-111"></a>REQ-KRN-111 | A strategy whose declared requirements (exec, structured outputs, validators, code isolate, sub-calls, children) the bound parts cannot meet is refused at admission with `refused/unsupported_requirement`. There is no fallback to another strategy. *(K1:1417)* | C0 · 1 | fixture-verified | LV-01 HOST · G0 and G1 · HOST-01i | **revised** (Amendment 1 (operator, OQ-02): path re-placed HOST, §3.4.2) |
````

### R12a — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-111, Appendix A row; old text at base lines 5794–5794
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: hook, layer, disp, reason

**Old text**

````text
| REQ-KRN-111 | [§9.5](#req-req-krn-111) | LV-01 COMPOSED · G-LIVE-0 (3 cases) and G-LIVE-1 (all cases) | strategies | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-KRN-111 | [§9.5](#req-req-krn-111) | LV-01 HOST · GATE-LIVE-0 and GATE-LIVE-1 · HOST-01i · bound to the composed run's build and stores (SR-03) | strategies | C0 | 1 | fixture-verified | revised | A-HYP; Amendment 1 (operator, OQ-02): path re-placed COMPOSED → HOST, observed only by HOST-01i (`leg-amendments-r1.csv`, §3.4.2; REQ-ARCH-1301); layer fixture-verified (SR-22) |
````

### R13b — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-206, part-table row (§4.2); old text at base lines 1289–1289
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: layer, path, disp

**Old text**

````text
| <a id="req-req-krn-206"></a>REQ-KRN-206 | A plan that contains a component with no implementation digest is marked `identified: false`; it runs and is recorded, but `experiments` refuses it as a factor level. *(K7:1299)* | C0 · 1; later: later slice(s) at C1 as stated in the source note | live-executed | LV-01 COMPOSED · G0 (3 cases) and G1 (all cases) | adopted |
````

**New text**

````text
| <a id="req-req-krn-206"></a>REQ-KRN-206 | A plan that contains a component with no implementation digest is marked `identified: false`; it runs and is recorded, but `experiments` refuses it as a factor level. *(K7:1299)* | C0 · 1; later: later slice(s) at C1 as stated in the source note | fixture-verified | LV-01 HOST · G0 and G1 · HOST-01h, HOST-01j | **revised** (Amendment 1 (operator, OQ-02): path re-placed HOST, §3.4.2) |
````

### R13a — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-206, Appendix A row; old text at base lines 5823–5823
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: hook, layer, disp, reason

**Old text**

````text
| REQ-KRN-206 | [§4.2](#req-req-krn-206) | LV-01 COMPOSED · G-LIVE-0 (3 cases) and G-LIVE-1 (all cases) | compose | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-KRN-206 | [§4.2](#req-req-krn-206) | LV-01 HOST · GATE-LIVE-0 and GATE-LIVE-1 · HOST-01h, HOST-01j · bound to the composed run's build and stores (SR-03) | compose | C0 | 1 | fixture-verified | revised | A-HYP; Amendment 1 (operator, OQ-02): path re-placed COMPOSED → HOST, observed only by HOST-01h, HOST-01j (`leg-amendments-r1.csv`, §3.4.2; REQ-ARCH-1301); layer fixture-verified (SR-22) |
````

### R14b — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-DX-301, part-table row (§12.1); old text at base lines 4088–4088
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: layer, path, disp

**Old text**

````text
| <a id="req-req-dx-301"></a>REQ-DX-301 | Each user flow shall have a public method/capability mapping and refuse unavailable features without a private fallback. *(U2:723)* | C0 · 1; later: later slice(s) at C1 as stated in the source note | live-executed | LV-01 COMPOSED · G0 (3 cases) and G1 (all cases) | adopted |
````

**New text**

````text
| <a id="req-req-dx-301"></a>REQ-DX-301 | Each user flow shall have a public method/capability mapping and refuse unavailable features without a private fallback. *(U2:723)* | C0 · 1; later: later slice(s) at C1 as stated in the source note | fixture-verified | LV-01 HOST · G0 and G1 · HOST-01q | **revised** (Amendment 1 (operator, OQ-02): path re-placed HOST, §3.4.2) |
````

### R14a — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-DX-301, Appendix A row; old text at base lines 5259–5259
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: hook, layer, disp, reason

**Old text**

````text
| REQ-DX-301 | [§12.1](#req-req-dx-301) | LV-01 COMPOSED · G-LIVE-0 (3 cases) and G-LIVE-1 (all cases) | reference-agent | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-DX-301 | [§12.1](#req-req-dx-301) | LV-01 HOST · GATE-LIVE-0 and GATE-LIVE-1 · HOST-01q · bound to the composed run's build and stores (SR-03) | reference-agent | C0 | 1 | fixture-verified | revised | A-HYP; Amendment 1 (operator, OQ-02): path re-placed COMPOSED → HOST, observed only by HOST-01q (`leg-amendments-r1.csv`, §3.4.2; REQ-ARCH-1301); layer fixture-verified (SR-22) |
````

### R15b — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-DX-311, part-table row (§12.1); old text at base lines 4097–4097
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: layer, path, disp

**Old text**

````text
| <a id="req-req-dx-311"></a>REQ-DX-311 | Diff views shall distinguish recorded effects from current workspace, expose completeness/base identity and never perform hidden edit/revert/commit actions. *(U2:733)* | C0 · 1 | live-executed | LV-01 COMPOSED · G0 (3 cases) and G1 (all cases) | adopted |
````

**New text**

````text
| <a id="req-req-dx-311"></a>REQ-DX-311 | Diff views shall distinguish recorded effects from current workspace, expose completeness/base identity and never perform hidden edit/revert/commit actions. *(U2:733)* | C0 · 1 | fixture-verified | LV-01 HOST · G0 and G1 · HOST-01q | **revised** (Amendment 1 (operator, OQ-02): path re-placed HOST, §3.4.2) |
````

### R15a — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-DX-311, Appendix A row; old text at base lines 5269–5269
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: hook, layer, disp, reason

**Old text**

````text
| REQ-DX-311 | [§12.1](#req-req-dx-311) | LV-01 COMPOSED · G-LIVE-0 (3 cases) and G-LIVE-1 (all cases) | reference-agent | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-DX-311 | [§12.1](#req-req-dx-311) | LV-01 HOST · GATE-LIVE-0 and GATE-LIVE-1 · HOST-01q · bound to the composed run's build and stores (SR-03) | reference-agent | C0 | 1 | fixture-verified | revised | A-HYP; Amendment 1 (operator, OQ-02): path re-placed COMPOSED → HOST, observed only by HOST-01q (`leg-amendments-r1.csv`, §3.4.2; REQ-ARCH-1301); layer fixture-verified (SR-22) |
````

### R17b — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-ARCH-815, part-table row (§4.1); old text at base lines 1191–1191
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: layer, path, disp

**Old text**

````text
| <a id="req-req-arch-815"></a>REQ-ARCH-815 | Prior-version approval and verification records shall never be cast to current authority, and current calls on them shall return the typed unsupported-revision outcome. *(X2:907)* | C0 · 1 | live-executed | LV-04 COMPOSED · G1 | adopted |
````

**New text**

````text
| <a id="req-req-arch-815"></a>REQ-ARCH-815 | Prior-version approval and verification records shall never be cast to current authority, and current calls on them shall return the typed unsupported-revision outcome. *(X2:907)* | C0 · 1 | fixture-verified | LV-04 HOST · G1 only · HOST-04k | **revised** (Amendment 1 (operator, OQ-02): path re-placed HOST, §3.4.2) |
````

### R17a — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-ARCH-815, Appendix A row; old text at base lines 5058–5058
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: hook, layer, disp, reason

**Old text**

````text
| REQ-ARCH-815 | [§4.1](#req-req-arch-815) | LV-04 COMPOSED · G-LIVE-1 | contracts | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-ARCH-815 | [§4.1](#req-req-arch-815) | LV-04 HOST · GATE-LIVE-1 only · HOST-04k · bound to the composed run's build and stores (SR-03) | contracts | C0 | 1 | fixture-verified | revised | A-HYP; Amendment 1 (operator, OQ-02): path re-placed COMPOSED → HOST, observed only by HOST-04k (`leg-amendments-r1.csv`, §3.4.2; REQ-ARCH-1301); layer fixture-verified (SR-22) |
````

### R18b — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-PLAT-502, part-table row (§8.5); old text at base lines 2543–2543
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: layer, path, disp

**Old text**

````text
| <a id="req-req-plat-502"></a>REQ-PLAT-502 | Authenticate and choose an admitted tenant/store before every public resource lookup, refusing cross-scope IDs without revealing foreign existence. *(L6:648)* | C0 · 1 | live-executed | LV-04 COMPOSED · G1 | adopted |
````

**New text**

````text
| <a id="req-req-plat-502"></a>REQ-PLAT-502 | Authenticate and choose an admitted tenant/store before every public resource lookup, refusing cross-scope IDs without revealing foreign existence. *(L6:648)* | C0 · 1 | fixture-verified | LV-04 HOST · G1 only · HOST-04l | **revised** (Amendment 1 (operator, OQ-02): path re-placed HOST, §3.4.2) |
````

### R18a — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-PLAT-502, Appendix A row; old text at base lines 6424–6424
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: hook, layer, disp, reason

**Old text**

````text
| REQ-PLAT-502 | [§8.5](#req-req-plat-502) | LV-04 COMPOSED · G-LIVE-1 | identity | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-PLAT-502 | [§8.5](#req-req-plat-502) | LV-04 HOST · GATE-LIVE-1 only · HOST-04l · bound to the composed run's build and stores (SR-03) | identity | C0 | 1 | fixture-verified | revised | A-HYP; Amendment 1 (operator, OQ-02): path re-placed COMPOSED → HOST, observed only by HOST-04l (`leg-amendments-r1.csv`, §3.4.2; REQ-ARCH-1301); layer fixture-verified (SR-22) |
````

### R19b — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-SEC-623, part-table row (§8.1); old text at base lines 2287–2287
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: layer, path, disp

**Old text**

````text
| <a id="req-req-sec-623"></a>REQ-SEC-623 | Require an explicit compatible long-HITL profile and show the earliest applicable clock bound without silently changing ordinary defaults. *(S7:681)* | C0 · 1; later: later slice(s) at C1 as stated in the source note | live-executed | LV-04 COMPOSED · G1 | adopted |
````

**New text**

````text
| <a id="req-req-sec-623"></a>REQ-SEC-623 | Require an explicit compatible long-HITL profile and show the earliest applicable clock bound without silently changing ordinary defaults. *(S7:681)* | C0 · 1; later: later slice(s) at C1 as stated in the source note | fixture-verified | LV-04 HOST · G1 only · HOST-04q | **revised** (Amendment 1 (operator, OQ-02): path re-placed HOST, §3.4.2) |
````

### R19a — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-SEC-623, Appendix A row; old text at base lines 7261–7261
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: hook, layer, disp, reason

**Old text**

````text
| REQ-SEC-623 | [§8.1](#req-req-sec-623) | LV-04 COMPOSED · G-LIVE-1 | authority | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-SEC-623 | [§8.1](#req-req-sec-623) | LV-04 HOST · GATE-LIVE-1 only · HOST-04q · bound to the composed run's build and stores (SR-03) | authority | C0 | 1 | fixture-verified | revised | A-HYP; Amendment 1 (operator, OQ-02): path re-placed COMPOSED → HOST, observed only by HOST-04q (`leg-amendments-r1.csv`, §3.4.2; REQ-ARCH-1301); layer fixture-verified (SR-22) |
````

### R20b — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-PLAT-532, part-table row (§8.5); old text at base lines 2560–2560
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: layer, path, disp

**Old text**

````text
| <a id="req-req-plat-532"></a>REQ-PLAT-532 | Suppress derived summaries on covered-item redaction and refuse a granular backup-wide cryptographic-erasure claim while retained shared keys can decrypt old item copies. *(L6:678)* | C0 · 1; later: later slice(s) at C1 as stated in the source note | live-executed | LV-06 COMPOSED · G1 | adopted |
````

**New text**

````text
| <a id="req-req-plat-532"></a>REQ-PLAT-532 | Suppress derived summaries on covered-item redaction and refuse a granular backup-wide cryptographic-erasure claim while retained shared keys can decrypt old item copies. *(L6:678)* | C0 · 1; later: later slice(s) at C1 as stated in the source note | fixture-verified | LV-06 HOST · G1 only · HOST-06c | **revised** (Amendment 1 (operator, OQ-02): path re-placed HOST, §3.4.2) |
````

### R20a — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-PLAT-532, Appendix A row; old text at base lines 6454–6454
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: hook, layer, disp, reason

**Old text**

````text
| REQ-PLAT-532 | [§8.5](#req-req-plat-532) | LV-06 COMPOSED · G-LIVE-1 | identity | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-PLAT-532 | [§8.5](#req-req-plat-532) | LV-06 HOST · GATE-LIVE-1 only · HOST-06c · bound to the composed run's build and stores (SR-03) | identity | C0 | 1 | fixture-verified | revised | A-HYP; Amendment 1 (operator, OQ-02): path re-placed COMPOSED → HOST, observed only by HOST-06c (`leg-amendments-r1.csv`, §3.4.2; REQ-ARCH-1301); layer fixture-verified (SR-22) |
````

### R21b — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-123, part-table row (§9.6); old text at base lines 3005–3005
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: layer, path, disp

**Old text**

````text
| <a id="req-req-krn-123"></a>REQ-KRN-123 | The kernel exposes typed host seams with defaults (`prepareRequest`, `finishTurn`, `decideRetry`, `afterOutcome` at C0; `admitToolBatch`, `completeTurnOverride`, `hydrateDeferredTool` at C1). A throw or malformed return from any seam becomes `failed/seam_fault` with the seam id. *(K1:1429)* | C0 · 1; later: later slice(s) at C1 as stated in the source note | live-executed | LV-09 COMPOSED · G1 | adopted |
````

**New text**

````text
| <a id="req-req-krn-123"></a>REQ-KRN-123 | The kernel exposes typed host seams with defaults (`prepareRequest`, `finishTurn`, `decideRetry`, `afterOutcome` at C0; `admitToolBatch`, `completeTurnOverride`, `hydrateDeferredTool` at C1). A throw or malformed return from any seam becomes `failed/seam_fault` with the seam id. *(K1:1429)* | C0 · 1; later: later slice(s) at C1 as stated in the source note | fixture-verified | LV-09 HOST · G1 only · HOST-09c | **revised** (Amendment 1 (operator, OQ-02): path re-placed HOST, §3.4.2) |
````

### R21a — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-123, Appendix A row; old text at base lines 5806–5806
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: hook, layer, disp, reason

**Old text**

````text
| REQ-KRN-123 | [§9.6](#req-req-krn-123) | LV-09 COMPOSED · G-LIVE-1 | kernel | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-KRN-123 | [§9.6](#req-req-krn-123) | LV-09 HOST · GATE-LIVE-1 only · HOST-09c · bound to the composed run's build and stores (SR-03) | kernel | C0 | 1 | fixture-verified | revised | A-HYP; Amendment 1 (operator, OQ-02): path re-placed COMPOSED → HOST, observed only by HOST-09c (`leg-amendments-r1.csv`, §3.4.2; REQ-ARCH-1301); layer fixture-verified (SR-22) |
````

### R22b — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-POS-300, part-table row (§9.6); old text at base lines 3039–3039
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: layer, path, disp

**Old text**

````text
| <a id="req-req-pos-300"></a>REQ-POS-300 | The kernel loop takes its model stream function, message projection, request-preparation hook and turn-finish hook as injected seams. Turn-finish and request-preparation return typed decisions (`end`/`continue`; context, model and reasoning replacement). The kernel links no provider by default and converts any seam throw into a typed failure *(P3:1006)* | C0 · 1 | live-executed | LV-09 COMPOSED · G1 | adopted |
````

**New text**

````text
| <a id="req-req-pos-300"></a>REQ-POS-300 | The kernel loop takes its model stream function, message projection, request-preparation hook and turn-finish hook as injected seams. Turn-finish and request-preparation return typed decisions (`end`/`continue`; context, model and reasoning replacement). The kernel links no provider by default and converts any seam throw into a typed failure *(P3:1006)* | C0 · 1 | fixture-verified | LV-09 HOST · G1 only · HOST-09c | **revised** (Amendment 1 (operator, OQ-02): path re-placed HOST, §3.4.2) |
````

### R22a — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-POS-300, Appendix A row; old text at base lines 6557–6557
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: hook, layer, disp, reason

**Old text**

````text
| REQ-POS-300 | [§9.6](#req-req-pos-300) | LV-09 COMPOSED · G-LIVE-1 | kernel | C0 | 1 | live-executed | adopted | A-AC |
````

**New text**

````text
| REQ-POS-300 | [§9.6](#req-req-pos-300) | LV-09 HOST · GATE-LIVE-1 only · HOST-09c · bound to the composed run's build and stores (SR-03) | kernel | C0 | 1 | fixture-verified | revised | A-AC; Amendment 1 (operator, OQ-02): path re-placed COMPOSED → HOST, observed only by HOST-09c (`leg-amendments-r1.csv`, §3.4.2; REQ-ARCH-1301); layer fixture-verified (SR-22) |
````

### R23b — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-219, part-table row (§4.2); old text at base lines 1296–1296
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: layer, path, disp

**Old text**

````text
| <a id="req-req-krn-219"></a>REQ-KRN-219 | `assemble` creates components in dependency order on an all-or-nothing basis, and each `create` returns a disposer. At teardown the disposers run sequentially in reverse creation order; one that throws is recorded and does not stop the others. A component that throws during a call becomes a typed `compose.component.failed`: a removable slot degrades, a non-removable slot ends the run with a typed outcome, and an observer failure never blocks the run. *(K7:1294)* | C0 · 1 | live-executed | LV-09 COMPOSED · G1 | adopted |
````

**New text**

````text
| <a id="req-req-krn-219"></a>REQ-KRN-219 | `assemble` creates components in dependency order on an all-or-nothing basis, and each `create` returns a disposer. At teardown the disposers run sequentially in reverse creation order; one that throws is recorded and does not stop the others. A component that throws during a call becomes a typed `compose.component.failed`: a removable slot degrades, a non-removable slot ends the run with a typed outcome, and an observer failure never blocks the run. *(K7:1294)* | C0 · 1 | fixture-verified | LV-09 HOST · G1 only · HOST-09d | **revised** (Amendment 1 (operator, OQ-02): path re-placed HOST, §3.4.2) |
````

### R23a — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-219, Appendix A row; old text at base lines 5836–5836
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: hook, layer, disp, reason

**Old text**

````text
| REQ-KRN-219 | [§4.2](#req-req-krn-219) | LV-09 COMPOSED · G-LIVE-1 | compose | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-KRN-219 | [§4.2](#req-req-krn-219) | LV-09 HOST · GATE-LIVE-1 only · HOST-09d · bound to the composed run's build and stores (SR-03) | compose | C0 | 1 | fixture-verified | revised | A-HYP; Amendment 1 (operator, OQ-02): path re-placed COMPOSED → HOST, observed only by HOST-09d (`leg-amendments-r1.csv`, §3.4.2; REQ-ARCH-1301); layer fixture-verified (SR-22) |
````

### R24b — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-POS-1303, part-table row (§9.6); old text at base lines 3070–3070
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: layer, path, disp

**Old text**

````text
| <a id="req-req-pos-1303"></a>REQ-POS-1303 | `authority`, when adopted standalone, treats any tool without an explicit policy as requiring a decision, and denies when no decision is available; allow-by-default is an explicit, recorded configuration. *(P11:691)* | C0 · 1 | live-executed | LV-09 COMPOSED · G1 | adopted |
````

**New text**

````text
| <a id="req-req-pos-1303"></a>REQ-POS-1303 | `authority`, when adopted standalone, treats any tool without an explicit policy as requiring a decision, and denies when no decision is available; allow-by-default is an explicit, recorded configuration. *(P11:691)* | C0 · 1 | fixture-verified | LV-09 HOST · G1 only · HOST-09f | **revised** (Amendment 1 (operator, OQ-02): path re-placed HOST, §3.4.2) |
````

### R24a — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-POS-1303, Appendix A row; old text at base lines 6768–6768
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: hook, layer, disp, reason

**Old text**

````text
| REQ-POS-1303 | [§9.6](#req-req-pos-1303) | LV-09 COMPOSED · G-LIVE-1 | kernel | C0 | 1 | live-executed | adopted | A-AC |
````

**New text**

````text
| REQ-POS-1303 | [§9.6](#req-req-pos-1303) | LV-09 HOST · GATE-LIVE-1 only · HOST-09f · bound to the composed run's build and stores (SR-03) | kernel | C0 | 1 | fixture-verified | revised | A-AC; Amendment 1 (operator, OQ-02): path re-placed COMPOSED → HOST, observed only by HOST-09f (`leg-amendments-r1.csv`, §3.4.2; REQ-ARCH-1301); layer fixture-verified (SR-22) |
````

### R25b — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-SEC-716, part-table row (§5.3); old text at base lines 1769–1769
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: layer, path, disp

**Old text**

````text
| <a id="req-req-sec-716"></a>REQ-SEC-716 | Reserve resource, capture and recipient budgets before preparing a disclosure and order current checks with revoke/erase at each handoff barrier. *(S5:465)* | C0 · 1 | live-executed | LV-04 COMPOSED · G1 | adopted |
````

**New text**

````text
| <a id="req-req-sec-716"></a>REQ-SEC-716 | Reserve resource, capture and recipient budgets before preparing a disclosure and order current checks with revoke/erase at each handoff barrier. *(S5:465)* | C0 · 1 | fixture-verified | LV-04 HOST · G1 only · HOST-04u | **revised** (Amendment 1 (operator, OQ-02): path re-placed HOST, §3.4.2) |
````

### R25a — A-07

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-SEC-716, Appendix A row; old text at base lines 7299–7299
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: hook, layer, disp, reason

**Old text**

````text
| REQ-SEC-716 | [§5.3](#req-req-sec-716) | LV-04 COMPOSED · G-LIVE-1 | budget | C0 | 1 | live-executed | adopted | A-X4 X4-KEEP |
````

**New text**

````text
| REQ-SEC-716 | [§5.3](#req-req-sec-716) | LV-04 HOST · GATE-LIVE-1 only · HOST-04u · bound to the composed run's build and stores (SR-03) | budget | C0 | 1 | fixture-verified | revised | A-X4 X4-KEEP; Amendment 1 (operator, OQ-02): path re-placed COMPOSED → HOST, observed only by HOST-04u (`leg-amendments-r1.csv`, §3.4.2; REQ-ARCH-1301); layer fixture-verified (SR-22) |
````

### R30b — A-07, A-11

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-POS-1306, part-table row (§9.6); old text at base lines 3071–3071
- **Items:** A-07, A-11
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **Approving OQ and answer:** OQ-04: "Minimal mode (Recommended)" — option text: "Amend the spec to add a minimal round-1 design: write tools are removed by effect class, and shell runs under a read-only-workspace sandbox profile. The row and its first-gate test stay." Coordinator note: applied as an in-place amendment of REQ-POS-1306 (no new id), so round 1 stays at 953 rows (Q-64).
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows) · A-11: Yes: a C0 design is added. The ADR lands in T64 (HAR-2)
- **Scope:** row replaced; cells changed: text, layer, path, disp

**Old text**

````text
| <a id="req-req-pos-1306"></a>REQ-POS-1306 | Read-only and plan modes are structural: write tools are removed, and any shell runs under a sandbox profile with a read-only workspace; a command blacklist or prompt text alone does not satisfy the mode. *(P11:694)* | C0 · 1 | live-executed | LV-03 COMPOSED · G0 and G1 | adopted |
````

**New text**

````text
| <a id="req-req-pos-1306"></a>REQ-POS-1306 | Read-only and plan modes are structural: write tools are removed by effect class (from the `tools` part's effect-class derivation), and any shell runs under a sandbox profile with a read-only workspace; a command blacklist or prompt text alone does not satisfy the mode. At C0 this is the minimal structural mode; REQ-KRN-424's fuller tool-surface rules are C1. *(P11:694)* | C0 · 1 | fixture-verified | LV-03 HOST · G0 and G1 · HOST-03d | **revised** (Amendment 1 (operator, OQ-04): minimal C0 structural mode, in place; Amendment 1 (operator, OQ-02): path re-placed HOST, §3.4.2) |
````

### R30a — A-07, A-11

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-POS-1306, Appendix A row; old text at base lines 6771–6771
- **Items:** A-07, A-11
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **Approving OQ and answer:** OQ-04: "Minimal mode (Recommended)" — option text: "Amend the spec to add a minimal round-1 design: write tools are removed by effect class, and shell runs under a read-only-workspace sandbox profile. The row and its first-gate test stay." Coordinator note: applied as an in-place amendment of REQ-POS-1306 (no new id), so round 1 stays at 953 rows (Q-64).
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows) · A-11: Yes: a C0 design is added. The ADR lands in T64 (HAR-2)
- **Scope:** row replaced; cells changed: hook, layer, disp, reason

**Old text**

````text
| REQ-POS-1306 | [§9.6](#req-req-pos-1306) | LV-03 COMPOSED · G-LIVE-0 and G-LIVE-1 | kernel | C0 | 1 | live-executed | adopted | A-AC |
````

**New text**

````text
| REQ-POS-1306 | [§9.6](#req-req-pos-1306) | LV-03 HOST · GATE-LIVE-0 and GATE-LIVE-1 · HOST-03d · bound to the composed run's build and stores (SR-03) | kernel | C0 | 1 | fixture-verified | revised | A-AC; Amendment 1 (operator, OQ-04): amended in place with the minimal C0 structural mode (write tools removed by effect class; shell under a read-only-workspace sandbox profile), no new id, still safety-bearing at C0 (REQ-ARCH-1304); Amendment 1 (operator, OQ-02): path re-placed COMPOSED → HOST, observed only by HOST-03d (`leg-amendments-r1.csv`, §3.4.2; REQ-ARCH-1301); layer fixture-verified (SR-22) |
````

### R31b — A-08

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-POS-408, part-table row (§9.6); old text at base lines 3060–3060
- **Items:** A-08
- **Approving OQ and answer:** OQ-03: "Accept all five (Recommended)" — option text: "1-2 met as extra checks; 3 amend the A-AC to hooks+config; 4 amend the design to refuse; 5 move the preflight/floor clause to a later slice (the row stays in round 1). Three small spec amendments, approved by you."
- **ADR:** A-08: No: the A-AC is aligned to the design row; T64 notes it
- **Scope:** row replaced; cells changed: text, disp

**Old text**

````text
| <a id="req-req-pos-408"></a>REQ-POS-408 | The sandbox profile expresses write allow and deny paths, denied path names, network mode (`deny`, `proxy` or `allow`) and the environment. Harness policy, configuration and credential stores, and `.git`, are read-only to sandboxed processes by default *(P4:993)* | C0 · 1 | live-executed | LV-03 COMPOSED · G0 and G1 · spine | adopted |
````

**New text**

````text
| <a id="req-req-pos-408"></a>REQ-POS-408 | The sandbox profile expresses write allow and deny paths, denied path names, network mode (`deny`, `proxy` or `allow`) and the environment. Harness policy, configuration and credential stores, and the VCS hooks and configuration (REQ-SEC-104's set, not the whole of `.git`), are read-only to sandboxed processes by default *(P4:993)* | C0 · 1 | live-executed | LV-03 COMPOSED · G0 and G1 · spine | **revised** (Amendment 1 (operator, OQ-03): aligned with REQ-SEC-104) |
````

### R31a — A-08

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-POS-408, Appendix A row; old text at base lines 6595–6595
- **Items:** A-08
- **Approving OQ and answer:** OQ-03: "Accept all five (Recommended)" — option text: "1-2 met as extra checks; 3 amend the A-AC to hooks+config; 4 amend the design to refuse; 5 move the preflight/floor clause to a later slice (the row stays in round 1). Three small spec amendments, approved by you."
- **ADR:** A-08: No: the A-AC is aligned to the design row; T64 notes it
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-POS-408 | [§9.6](#req-req-pos-408) | LV-03 COMPOSED · G-LIVE-0 and G-LIVE-1 | kernel | C0 | 1 | live-executed | adopted | A-AC |
````

**New text**

````text
| REQ-POS-408 | [§9.6](#req-req-pos-408) | LV-03 COMPOSED · G-LIVE-0 and G-LIVE-1 | kernel | C0 | 1 | live-executed | revised | A-AC; Amendment 1 (operator, OQ-03): item 3, aligned with its design twin REQ-SEC-104: only VCS hooks and configuration are read-only, not all of `.git`; the `allow` network mode stays a design-governs record (REQ-ARCH-1500) |
````

### R32b — A-09

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-509, part-table row (§9.1); old text at base lines 2619–2619
- **Items:** A-09
- **Approving OQ and answer:** OQ-03: "Accept all five (Recommended)" — option text: "1-2 met as extra checks; 3 amend the A-AC to hooks+config; 4 amend the design to refuse; 5 move the preflight/floor clause to a later slice (the row stays in round 1). Three small spec amendments, approved by you."
- **ADR:** A-09: Yes: a design behaviour changes (the warn branch is removed). The ADR lands in T67 (HAR-7b)
- **Scope:** row replaced; cells changed: text, disp

**Old text**

````text
| <a id="req-req-krn-509"></a>REQ-KRN-509 | The context part reports the static-prefix size at admission, and admission refuses or warns when the step or call ceiling times that size exceeds the input-token ceiling (with K1, T3). *(K2:1387)* | C0 · 1 | live-executed | LV-10 COMPOSED · G0 and G1 | adopted |
````

**New text**

````text
| <a id="req-req-krn-509"></a>REQ-KRN-509 | The context part reports the static-prefix size at admission, and admission refuses when the step or call ceiling times that size exceeds the input-token ceiling (with K1, T3; REQ-SCOPE-309). *(K2:1387)* | C0 · 1 | live-executed | LV-10 COMPOSED · G0 and G1 | **revised** (Amendment 1 (operator, OQ-03): refuses, the warn branch removed) |
````

### R32a — A-09

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-509, Appendix A row; old text at base lines 5941–5941
- **Items:** A-09
- **Approving OQ and answer:** OQ-03: "Accept all five (Recommended)" — option text: "1-2 met as extra checks; 3 amend the A-AC to hooks+config; 4 amend the design to refuse; 5 move the preflight/floor clause to a later slice (the row stays in round 1). Three small spec amendments, approved by you."
- **ADR:** A-09: Yes: a design behaviour changes (the warn branch is removed). The ADR lands in T67 (HAR-7b)
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-KRN-509 | [§9.1](#req-req-krn-509) | LV-10 COMPOSED · G-LIVE-0 and G-LIVE-1 | context | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-KRN-509 | [§9.1](#req-req-krn-509) | LV-10 COMPOSED · G-LIVE-0 and G-LIVE-1 | context | C0 | 1 | live-executed | revised | A-HYP; Amendment 1 (operator, OQ-03): item 4, admission refuses (the warn branch is removed), so REQ-SCOPE-309's consistency rule holds |
````

### R33b — A-10

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-SCOPE-311, part-table row (§13.7); old text at base lines 4793–4793
- **Items:** A-10
- **Approving OQ and answer:** OQ-03: "Accept all five (Recommended)" — option text: "1-2 met as extra checks; 3 amend the A-AC to hooks+config; 4 amend the design to refuse; 5 move the preflight/floor clause to a later slice (the row stays in round 1). Three small spec amendments, approved by you."
- **ADR:** A-10: No: a slice boundary; T87 notes it
- **Scope:** row replaced; cells changed: tier, disp

**Old text**

````text
| <a id="req-req-scope-311"></a>REQ-SCOPE-311 | A run whose required tools or capabilities were unavailable (failed preflight, or removal by budget exhaustion) cannot terminate as success. Required tools are preflighted before the first dependent phase, and a verification budget floor is reserved that fan-out cannot consume *(A4:578)* | C0 · 1 | live-executed | LV-10 COMPOSED · G0 and G1 · spine | adopted |
````

**New text**

````text
| <a id="req-req-scope-311"></a>REQ-SCOPE-311 | A run whose required tools or capabilities were unavailable (failed preflight, or removal by budget exhaustion) cannot terminate as success. Required tools are preflighted before the first dependent phase, and a verification budget floor is reserved that fan-out cannot consume *(A4:578)* | C0 · 1; later: the required-tool preflight and the reserved verification-budget floor, which no C0 design row specifies (Amendment 1, OQ-03 item 5) | live-executed | LV-10 COMPOSED · G0 and G1 · spine | **revised** (Amendment 1 (operator, OQ-03): preflight and floor clause moved to a later slice) |
````

### R33a — A-10

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-SCOPE-311, Appendix A row; old text at base lines 7043–7043
- **Items:** A-10
- **Approving OQ and answer:** OQ-03: "Accept all five (Recommended)" — option text: "1-2 met as extra checks; 3 amend the A-AC to hooks+config; 4 amend the design to refuse; 5 move the preflight/floor clause to a later slice (the row stays in round 1). Three small spec amendments, approved by you."
- **ADR:** A-10: No: a slice boundary; T87 notes it
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-SCOPE-311 | [§13.7](#req-req-scope-311) | LV-10 COMPOSED · G-LIVE-0 and G-LIVE-1 | platform | C0 | 1 | live-executed | adopted | A-AC |
````

**New text**

````text
| REQ-SCOPE-311 | [§13.7](#req-req-scope-311) | LV-10 COMPOSED · G-LIVE-0 and G-LIVE-1 | platform | C0 | 1 | live-executed | revised | A-AC; Amendment 1 (operator, OQ-03): item 5, the required-tool preflight and reserved verification-budget floor clause moved to a later slice; the row stays C0 and closes on its other clauses (tier cell, §13.7) |
````

### R34b — A-12

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-PLAT-323, part-table row (§13.4); old text at base lines 4675–4675
- **Items:** A-12
- **Approving OQ and answer:** OQ-05: "New kernel-free package (Recommended)" — option text: "Add a small round-1 package row to the package graph by amendment (re-checked acyclic and tier-ordered); its limits at round 1 are run and maintenance only. No reading of the contracts wording needed."
- **ADR:** A-12: Yes: a package-graph decision. The ADR lands in T85 (PLAT-6)
- **Scope:** row replaced; cells changed: tier, disp

**Old text**

````text
| <a id="req-req-plat-323"></a>REQ-PLAT-323 | Deployment readiness validates every required role and bounded run/upload/queue/maintenance limit, and exposes degraded state without silently weakening a profile *(L5:501)* | C0 · 1; later: later slice(s) at C1 as stated in the source note | live-executed | LV-01 COMPOSED · G0 (3 cases) and G1 (all cases) · spine | adopted |
````

**New text**

````text
| <a id="req-req-plat-323"></a>REQ-PLAT-323 | Deployment readiness validates every required role and bounded run/upload/queue/maintenance limit, and exposes degraded state without silently weakening a profile *(L5:501)* | C0 · 1 (run and maintenance limits only, in the `deployment` package, §2.2; Amendment 1, OQ-05); later: the upload and client-queue limits at C1 (later slice(s) at C1 as stated in the source note) | live-executed | LV-01 COMPOSED · G0 (3 cases) and G1 (all cases) · spine | **revised** (Amendment 1 (operator, OQ-05): C0 limits run and maintenance only) |
````

### R34a — A-12

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-PLAT-323, Appendix A row; old text at base lines 6386–6386
- **Items:** A-12
- **Approving OQ and answer:** OQ-05: "New kernel-free package (Recommended)" — option text: "Add a small round-1 package row to the package graph by amendment (re-checked acyclic and tier-ordered); its limits at round 1 are run and maintenance only. No reading of the contracts wording needed."
- **ADR:** A-12: Yes: a package-graph decision. The ADR lands in T85 (PLAT-6)
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-PLAT-323 | [§13.4](#req-req-plat-323) | LV-01 COMPOSED · G-LIVE-0 (3 cases) and G-LIVE-1 (all cases) | platform | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-PLAT-323 | [§13.4](#req-req-plat-323) | LV-01 COMPOSED · G-LIVE-0 (3 cases) and G-LIVE-1 (all cases) | platform | C0 | 1 | live-executed | revised | A-HYP; Amendment 1 (operator, OQ-05): the C0 limits are run and maintenance only, and uploads and client queues stay C1; the C0 home is the kernel-free `deployment` package (§2.2, §13.4) |
````

### R35b — A-16

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-433, part-table row (§9.3); old text at base lines 2821–2821
- **Items:** A-16
- **Approving OQ and answer:** OQ-14: "Refuse HTTP, clauses to round 2 (Recommended)" — option text: "Round 1 refuses HTTP MCP servers with a typed reason (fail-closed); the HTTP clauses of those rows become 'later' slices by amendment; the rows stay in round 1."
- **ADR:** A-16: No: a slice boundary and a typed refusal
- **Scope:** row replaced; cells changed: tier, disp

**Old text**

````text
| <a id="req-req-krn-433"></a>REQ-KRN-433 | The MCP client uses the official v2 client library with revision negotiation set explicitly. It prefers `2026-07-28` (stdio: `server/discover` probe; HTTP: modern request with 400-body inspection), accepts `2025-11-25`, `2025-06-18` and `2025-03-26`, refuses with a typed reason when no revision overlaps, and records the negotiated revision per server and on every MCP effect. *(K3:1805)* | C0 · 1 | live-executed | LV-07 COMPOSED · G1 | adopted |
````

**New text**

````text
| <a id="req-req-krn-433"></a>REQ-KRN-433 | The MCP client uses the official v2 client library with revision negotiation set explicitly. It prefers `2026-07-28` (stdio: `server/discover` probe; HTTP: modern request with 400-body inspection), accepts `2025-11-25`, `2025-06-18` and `2025-03-26`, refuses with a typed reason when no revision overlaps, and records the negotiated revision per server and on every MCP effect. *(K3:1805)* | C0 · 1 (C0 refuses an HTTP MCP server with a typed reason); later: the HTTP clauses at C1 (Amendment 1, OQ-14) | live-executed | LV-07 COMPOSED · G1 | **revised** (Amendment 1 (operator, OQ-14): HTTP clauses moved to a later slice) |
````

### R35a — A-16

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-433, Appendix A row; old text at base lines 5918–5918
- **Items:** A-16
- **Approving OQ and answer:** OQ-14: "Refuse HTTP, clauses to round 2 (Recommended)" — option text: "Round 1 refuses HTTP MCP servers with a typed reason (fail-closed); the HTTP clauses of those rows become 'later' slices by amendment; the rows stay in round 1."
- **ADR:** A-16: No: a slice boundary and a typed refusal
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-KRN-433 | [§9.3](#req-req-krn-433) | LV-07 COMPOSED · G-LIVE-1 | tools | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-KRN-433 | [§9.3](#req-req-krn-433) | LV-07 COMPOSED · G-LIVE-1 | tools | C0 | 1 | live-executed | revised | A-HYP; Amendment 1 (operator, OQ-14): the HTTP clauses moved to a later slice at C1; C0 refuses an HTTP MCP server with a typed reason, fail-closed (tier cell, §9.3) |
````

### R36b — A-16

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-441, part-table row (§9.3); old text at base lines 2827–2827
- **Items:** A-16
- **Approving OQ and answer:** OQ-14: "Refuse HTTP, clauses to round 2 (Recommended)" — option text: "Round 1 refuses HTTP MCP servers with a typed reason (fail-closed); the HTTP clauses of those rows become 'later' slices by amendment; the rows stay in round 1."
- **ADR:** A-16: No: a slice boundary and a typed refusal
- **Scope:** row replaced; cells changed: tier, disp

**Old text**

````text
| <a id="req-req-krn-441"></a>REQ-KRN-441 | stdio MCP servers run under the default-on sandbox with an environment allowlist and no ambient credentials or network, and HTTP servers are reached only through the egress proxy with credentials injected outside model context. Tools with invalid header annotations are excluded individually, and the deprecated HTTP+SSE transport is refused with a typed reason. *(K3:1813)* | C0 · 1 | live-executed | LV-07 COMPOSED · G1 only · spine | adopted |
````

**New text**

````text
| <a id="req-req-krn-441"></a>REQ-KRN-441 | stdio MCP servers run under the default-on sandbox with an environment allowlist and no ambient credentials or network, and HTTP servers are reached only through the egress proxy with credentials injected outside model context. Tools with invalid header annotations are excluded individually, and the deprecated HTTP+SSE transport is refused with a typed reason. *(K3:1813)* | C0 · 1 (C0 refuses an HTTP MCP server with a typed reason); later: the HTTP clauses at C1 (Amendment 1, OQ-14) | live-executed | LV-07 COMPOSED · G1 only · spine | **revised** (Amendment 1 (operator, OQ-14): HTTP clauses moved to a later slice) |
````

### R36a — A-16

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-441, Appendix A row; old text at base lines 5926–5926
- **Items:** A-16
- **Approving OQ and answer:** OQ-14: "Refuse HTTP, clauses to round 2 (Recommended)" — option text: "Round 1 refuses HTTP MCP servers with a typed reason (fail-closed); the HTTP clauses of those rows become 'later' slices by amendment; the rows stay in round 1."
- **ADR:** A-16: No: a slice boundary and a typed refusal
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-KRN-441 | [§9.3](#req-req-krn-441) | LV-07 COMPOSED · GATE-LIVE-1 only | tools | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-KRN-441 | [§9.3](#req-req-krn-441) | LV-07 COMPOSED · GATE-LIVE-1 only | tools | C0 | 1 | live-executed | revised | A-HYP; Amendment 1 (operator, OQ-14): the HTTP clauses moved to a later slice at C1; C0 refuses an HTTP MCP server with a typed reason, fail-closed (tier cell, §9.3) |
````

### R37b — A-16

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-POS-616, part-table row (§9.3); old text at base lines 2803–2803
- **Items:** A-16
- **Approving OQ and answer:** OQ-14: "Refuse HTTP, clauses to round 2 (Recommended)" — option text: "Round 1 refuses HTTP MCP servers with a typed reason (fail-closed); the HTTP clauses of those rows become 'later' slices by amendment; the rows stay in round 1."
- **ADR:** A-16: No: a slice boundary and a typed refusal
- **Scope:** row replaced; cells changed: tier, disp

**Old text**

````text
| <a id="req-req-pos-616"></a>REQ-POS-616 | The MCP client prefers revision `2026-07-28` with discovery, falls back to the newest known older revision when the server lists only older versions or rejects the modern one with the unsupported-version error, and records the negotiated revision in the ledger *(P6:779)* | C0 · 1 | live-executed | LV-07 COMPOSED · G1 | adopted |
````

**New text**

````text
| <a id="req-req-pos-616"></a>REQ-POS-616 | The MCP client prefers revision `2026-07-28` with discovery, falls back to the newest known older revision when the server lists only older versions or rejects the modern one with the unsupported-version error, and records the negotiated revision in the ledger *(P6:779)* | C0 · 1 (C0 refuses an HTTP MCP server with a typed reason); later: the HTTP clauses at C1 (Amendment 1, OQ-14) | live-executed | LV-07 COMPOSED · G1 | **revised** (Amendment 1 (operator, OQ-14): HTTP clauses moved to a later slice) |
````

### R37a — A-16

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-POS-616, Appendix A row; old text at base lines 6652–6652
- **Items:** A-16
- **Approving OQ and answer:** OQ-14: "Refuse HTTP, clauses to round 2 (Recommended)" — option text: "Round 1 refuses HTTP MCP servers with a typed reason (fail-closed); the HTTP clauses of those rows become 'later' slices by amendment; the rows stay in round 1."
- **ADR:** A-16: No: a slice boundary and a typed refusal
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-POS-616 | [§9.3](#req-req-pos-616) | LV-07 COMPOSED · G-LIVE-1 | tools | C0 | 1 | live-executed | adopted | A-AC; O3 (FND-O2-005): owning part corrected to `tools` by subject (the MCP client, owned by tools); text unchanged |
````

**New text**

````text
| REQ-POS-616 | [§9.3](#req-req-pos-616) | LV-07 COMPOSED · G-LIVE-1 | tools | C0 | 1 | live-executed | revised | A-AC; O3 (FND-O2-005): owning part corrected to `tools` by subject (the MCP client, owned by tools); text unchanged; Amendment 1 (operator, OQ-14): the HTTP clauses moved to a later slice at C1; C0 refuses an HTTP MCP server with a typed reason, fail-closed (tier cell, §9.3) |
````

### R38b — A-16

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-SEC-302, part-table row (§9.2); old text at base lines 2715–2715
- **Items:** A-16
- **Approving OQ and answer:** OQ-14: "Refuse HTTP, clauses to round 2 (Recommended)" — option text: "Round 1 refuses HTTP MCP servers with a typed reason (fail-closed); the HTTP clauses of those rows become 'later' slices by amendment; the rows stay in round 1."
- **ADR:** A-16: No: a slice boundary and a typed refusal
- **Scope:** row replaced; cells changed: tier, disp

**Old text**

````text
| <a id="req-req-sec-302"></a>REQ-SEC-302 | Every extension is identified by content digest: registry integrity plus installed tree digest for packages, tree digest for skills and plugins, binary and package digests for stdio MCP servers, and origin, TLS server name and OAuth issuer for HTTP MCP servers. Version ranges, `@latest`, tags, branches and paths are resolution inputs only, resolved to digests before verification. *(S6:972)* | C0 · 1; later: C1 registry integrity | live-executed | LV-07 COMPOSED · G1 | adopted |
````

**New text**

````text
| <a id="req-req-sec-302"></a>REQ-SEC-302 | Every extension is identified by content digest: registry integrity plus installed tree digest for packages, tree digest for skills and plugins, binary and package digests for stdio MCP servers, and origin, TLS server name and OAuth issuer for HTTP MCP servers. Version ranges, `@latest`, tags, branches and paths are resolution inputs only, resolved to digests before verification. *(S6:972)* | C0 · 1 (C0 refuses an HTTP MCP server with a typed reason); later: C1 registry integrity, and the HTTP MCP server clause at C1 (Amendment 1, OQ-14) | live-executed | LV-07 COMPOSED · G1 | **revised** (Amendment 1 (operator, OQ-14): HTTP clause moved to a later slice) |
````

### R38a — A-16

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-SEC-302, Appendix A row; old text at base lines 7114–7114
- **Items:** A-16
- **Approving OQ and answer:** OQ-14: "Refuse HTTP, clauses to round 2 (Recommended)" — option text: "Round 1 refuses HTTP MCP servers with a typed reason (fail-closed); the HTTP clauses of those rows become 'later' slices by amendment; the rows stay in round 1."
- **ADR:** A-16: No: a slice boundary and a typed refusal
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-SEC-302 | [§9.2](#req-req-sec-302) | LV-07 COMPOSED · G-LIVE-1 | instructions | C0 | 1 | live-executed | adopted | A-X4 X4-SLICE |
````

**New text**

````text
| REQ-SEC-302 | [§9.2](#req-req-sec-302) | LV-07 COMPOSED · G-LIVE-1 | instructions | C0 | 1 | live-executed | revised | A-X4 X4-SLICE; Amendment 1 (operator, OQ-14): the HTTP MCP server clause (origin, TLS server name and OAuth issuer) moved to a later slice at C1; C0 refuses an HTTP MCP server with a typed reason (tier cell, §9.3) |
````

### R39b — A-17

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-ARCH-220, part-table row (§5.1); old text at base lines 1460–1460
- **Items:** A-17
- **Approving OQ and answer:** OQ-19: "Amend #1, confirm #2-3 (Recommended)" — option text: "Write #1's TTL-to-deadline mapping into the spec (it is the substance of that row); #2 and #3 are confirmed as read and recorded as ADRs by their tickets."
- **ADR:** A-17: No: a scope statement; T42 notes it
- **Scope:** row replaced; cells changed: tier, disp

**Old text**

````text
| <a id="req-req-arch-220"></a>REQ-ARCH-220 | Explicit wait/manual/deadline/full-scheduler tiers; no private queue; target acceptance TTL or held; sweep skips parked/live/engine-bound; notifications never authorize. *(X1:894)* | C0 · 1; later: C1 deadline waker, C2 full scheduler | live-executed | LV-02 COMPOSED · G0 and G1 (new cell) · CELL-02c | adopted |
````

**New text**

````text
| <a id="req-req-arch-220"></a>REQ-ARCH-220 | Explicit wait/manual/deadline/full-scheduler tiers; no private queue; target acceptance TTL or held; sweep skips parked/live/engine-bound; notifications never authorize. *(X1:894)* | C0 · 1 (run-local waits only: the target acceptance TTL is the approval deadline, REQ-RUN-336, and otherwise the wait is held; Amendment 1, OQ-19 item 1); later: C1 deadline waker, C2 full scheduler | live-executed | LV-02 COMPOSED · G0 and G1 (new cell) · CELL-02c | **revised** (Amendment 1 (operator, OQ-19): C0 slice stated) |
````

### R39a — A-17

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-ARCH-220, Appendix A row; old text at base lines 5031–5031
- **Items:** A-17
- **Approving OQ and answer:** OQ-19: "Amend #1, confirm #2-3 (Recommended)" — option text: "Write #1's TTL-to-deadline mapping into the spec (it is the substance of that row); #2 and #3 are confirmed as read and recorded as ADRs by their tickets."
- **ADR:** A-17: No: a scope statement; T42 notes it
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-ARCH-220 | [§5.1](#req-req-arch-220) | LV-02 COMPOSED · GATE-LIVE-0 and GATE-LIVE-1 (new cell) · CELL-02c | ledger | C0 | 1 | live-executed | adopted | A-X4 X4-SLICE |
````

**New text**

````text
| REQ-ARCH-220 | [§5.1](#req-req-arch-220) | LV-02 COMPOSED · GATE-LIVE-0 and GATE-LIVE-1 (new cell) · CELL-02c | ledger | C0 | 1 | live-executed | revised | A-X4 X4-SLICE; Amendment 1 (operator, OQ-19): item 1, the target acceptance TTL is the approval deadline (REQ-RUN-336), otherwise the wait is held; C0 has run-local waits only (tier cell, §5.1) |
````

### R44b — A-19

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-DX-332, part-table row (§12.1); old text at base lines 4110–4110
- **Items:** A-19
- **Approving OQ and answer:** A-19: "Move clause to round 2 (Recommended)" — option text: "Amend the row so its hosted-writes clause is a 'later' slice (round 2, where hosted surfaces exist); the row stays in round 1 and the first gate claims all 118 spine rows."
- **ADR:** A-19: No: a slice boundary, as A-18 (the coordinator's item; no ADR is named)
- **Scope:** row replaced; cells changed: tier, disp

**Old text**

````text
| <a id="req-req-dx-332"></a>REQ-DX-332 | Install/clone UX shall display actual broker mode and enforcement while unknown hosted writes shall require reconciliation before repeating effects. *(U2:754)* | C0 · 1; later: later slice(s) at C1 as stated in the source note | live-executed | LV-05 COMPOSED · G0 and G1 · spine | adopted |
````

**New text**

````text
| <a id="req-req-dx-332"></a>REQ-DX-332 | Install/clone UX shall display actual broker mode and enforcement while unknown hosted writes shall require reconciliation before repeating effects. *(U2:754)* | C0 · 1 (install and clone UX displaying the actual broker mode and enforcement); later: the hosted-writes clause (unknown hosted writes require reconciliation before repeating effects) at C1, where hosted surfaces exist (Amendment 1, A-19), with the later slice(s) at C1 as stated in the source note | live-executed | LV-05 COMPOSED · G0 and G1 · spine | **revised** (Amendment 1 (operator, A-19): hosted-writes clause moved to a later slice) |
````

### R44a — A-19

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-DX-332, Appendix A row; old text at base lines 5290–5290
- **Items:** A-19
- **Approving OQ and answer:** A-19: "Move clause to round 2 (Recommended)" — option text: "Amend the row so its hosted-writes clause is a 'later' slice (round 2, where hosted surfaces exist); the row stays in round 1 and the first gate claims all 118 spine rows."
- **ADR:** A-19: No: a slice boundary, as A-18 (the coordinator's item; no ADR is named)
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-DX-332 | [§12.1](#req-req-dx-332) | LV-05 COMPOSED · G-LIVE-0 and G-LIVE-1 | reference-agent | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-DX-332 | [§12.1](#req-req-dx-332) | LV-05 COMPOSED · G-LIVE-0 and G-LIVE-1 | reference-agent | C0 | 1 | live-executed | revised | A-HYP; Amendment 1 (operator, A-19): the hosted-writes clause moved to a later slice at C1 (round 2, where hosted surfaces exist); the row stays C0, its C0 slice stays on its LV-05 cell, and GATE-LIVE-0 claims all 118 spine rows (tier cell, §12.1) |
````

### R40b — A-18

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-OBS-302, part-table row (§5.3); old text at base lines 1733–1733
- **Items:** A-18
- **Approving OQ and answer:** OQ-20: "Move clause to later slice (Recommended)" — option text: "Amend the four rows so their reasoning clauses are 'later' (round 2); the rows stay in round 1 and close on their other clauses; the first gate keeps its spine count."
- **ADR:** A-18: No: a slice boundary
- **Scope:** row replaced; cells changed: tier, disp

**Old text**

````text
| <a id="req-req-obs-302"></a>REQ-OBS-302 | Normalize inclusive input/cache TTL classes and output/reasoning overlaps without double counting, preserving raw mappings and unknown inclusion. *(T3:580)* | C0 · 1 | live-executed | LV-01 COMPOSED · G0 and G1 · spine | adopted |
````

**New text**

````text
| <a id="req-req-obs-302"></a>REQ-OBS-302 | Normalize inclusive input/cache TTL classes and output/reasoning overlaps without double counting, preserving raw mappings and unknown inclusion. *(T3:580)* | C0 · 1; later: the output/reasoning-overlap clause at C1 (Amendment 1, OQ-20; no round-1 leg enables reasoning output, X4r1 `leg-corrections.csv`:45) | live-executed | LV-01 COMPOSED · G0 and G1 · spine | **revised** (Amendment 1 (operator, OQ-20): reasoning clause moved to a later slice) |
````

### R40a — A-18

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-OBS-302, Appendix A row; old text at base lines 6130–6130
- **Items:** A-18
- **Approving OQ and answer:** OQ-20: "Move clause to later slice (Recommended)" — option text: "Amend the four rows so their reasoning clauses are 'later' (round 2); the rows stay in round 1 and close on their other clauses; the first gate keeps its spine count."
- **ADR:** A-18: No: a slice boundary
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-OBS-302 | [§5.3](#req-req-obs-302) | LV-01 COMPOSED · GATE-LIVE-0 and GATE-LIVE-1 | budget | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-OBS-302 | [§5.3](#req-req-obs-302) | LV-01 COMPOSED · GATE-LIVE-0 and GATE-LIVE-1 | budget | C0 | 1 | live-executed | revised | A-HYP; Amendment 1 (operator, OQ-20): the reasoning clause moved to a later slice at C1 (round 2); the row stays C0 and closes on its other clauses; it stays in GATE-LIVE-0's 118 |
````

### R41b — A-18

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-333, part-table row (§6.1); old text at base lines 1944–1944
- **Items:** A-18
- **Approving OQ and answer:** OQ-20: "Move clause to later slice (Recommended)" — option text: "Amend the four rows so their reasoning clauses are 'later' (round 2); the rows stay in round 1 and close on their other clauses; the first gate keeps its spine count."
- **ADR:** A-18: No: a slice boundary
- **Scope:** row replaced; cells changed: tier, disp

**Old text**

````text
| <a id="req-req-krn-333"></a>REQ-KRN-333 | C0 live acceptance: a hand-rolled loop on one real provider receives typed usage and cost with provenance (AC-K4-8), and a reasoning-plus-tool turn on Anthropic replays with byte-identical continuation data (AC-K4-6) *(K4:1037)* | C0 · 1 | live-executed | LV-09 COMPOSED · G1 only · spine | adopted |
````

**New text**

````text
| <a id="req-req-krn-333"></a>REQ-KRN-333 | C0 live acceptance: a hand-rolled loop on one real provider receives typed usage and cost with provenance (AC-K4-8), and a reasoning-plus-tool turn on Anthropic replays with byte-identical continuation data (AC-K4-6) *(K4:1037)* | C0 · 1; later: the reasoning-plus-tool replay clause (AC-K4-6) at C1 (Amendment 1, OQ-20; no round-1 leg enables reasoning output, X4r1 `leg-corrections.csv`:45) | live-executed | LV-09 COMPOSED · G1 only · spine | **revised** (Amendment 1 (operator, OQ-20): reasoning clause moved to a later slice) |
````

### R41a — A-18

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-333, Appendix A row; old text at base lines 5884–5884
- **Items:** A-18
- **Approving OQ and answer:** OQ-20: "Move clause to later slice (Recommended)" — option text: "Amend the four rows so their reasoning clauses are 'later' (round 2); the rows stay in round 1 and close on their other clauses; the first gate keeps its spine count."
- **ADR:** A-18: No: a slice boundary
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-KRN-333 | [§6.1](#req-req-krn-333) | LV-09 COMPOSED · GATE-LIVE-1 only | model | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-KRN-333 | [§6.1](#req-req-krn-333) | LV-09 COMPOSED · GATE-LIVE-1 only | model | C0 | 1 | live-executed | revised | A-HYP; Amendment 1 (operator, OQ-20): the reasoning clause moved to a later slice at C1 (round 2); the row stays C0 and closes on its other clauses |
````

### R42b — A-18

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-305, part-table row (§6.1); old text at base lines 1924–1924
- **Items:** A-18
- **Approving OQ and answer:** OQ-20: "Move clause to later slice (Recommended)" — option text: "Amend the four rows so their reasoning clauses are 'later' (round 2); the rows stay in round 1 and close on their other clauses; the first gate keeps its spine count."
- **ADR:** A-18: No: a slice boundary
- **Scope:** row replaced; cells changed: tier, disp

**Old text**

````text
| <a id="req-req-krn-305"></a>REQ-KRN-305 | Usage semantics follow the pinned OTel GenAI conventions (input total includes cache reads and writes; reasoning is a subset of output), each dialect's mapping is computed from raw usage and is a conformance fixture, and absence means zero only where the dialect table says so *(K4:1001)* | C0 · 1 | live-executed | LV-01 COMPOSED · G0 and G1 | adopted |
````

**New text**

````text
| <a id="req-req-krn-305"></a>REQ-KRN-305 | Usage semantics follow the pinned OTel GenAI conventions (input total includes cache reads and writes; reasoning is a subset of output), each dialect's mapping is computed from raw usage and is a conformance fixture, and absence means zero only where the dialect table says so *(K4:1001)* | C0 · 1; later: the reasoning clause (reasoning is a subset of output) at C1 (Amendment 1, OQ-20; no round-1 leg enables reasoning output, X4r1 `leg-corrections.csv`:45) | live-executed | LV-01 COMPOSED · G0 and G1 | **revised** (Amendment 1 (operator, OQ-20): reasoning clause moved to a later slice) |
````

### R42a — A-18

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-305, Appendix A row; old text at base lines 5856–5856
- **Items:** A-18
- **Approving OQ and answer:** OQ-20: "Move clause to later slice (Recommended)" — option text: "Amend the four rows so their reasoning clauses are 'later' (round 2); the rows stay in round 1 and close on their other clauses; the first gate keeps its spine count."
- **ADR:** A-18: No: a slice boundary
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-KRN-305 | [§6.1](#req-req-krn-305) | LV-01 COMPOSED · GATE-LIVE-0 and GATE-LIVE-1 | model | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-KRN-305 | [§6.1](#req-req-krn-305) | LV-01 COMPOSED · GATE-LIVE-0 and GATE-LIVE-1 | model | C0 | 1 | live-executed | revised | A-HYP; Amendment 1 (operator, OQ-20): the reasoning clause moved to a later slice at C1 (round 2); the row stays C0 and closes on its other clauses |
````

### R43b — A-18

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-RUN-210, part-table row (§5.1); old text at base lines 1489–1489
- **Items:** A-18
- **Approving OQ and answer:** OQ-20: "Move clause to later slice (Recommended)" — option text: "Amend the four rows so their reasoning clauses are 'later' (round 2); the rows stay in round 1 and close on their other clauses; the first gate keeps its spine count."
- **ADR:** A-18: No: a slice boundary
- **Scope:** row replaced; cells changed: tier, disp

**Old text**

````text
| <a id="req-req-run-210"></a>REQ-RUN-210 | Event bodies carry metadata only, within a per-kind cap (default 16 KiB); captured content (inputs, request bodies, responses, reasoning text and continuation data, tool arguments and outputs, command lines, paths, file contents, error bodies) is always stored in the content store and referenced, whatever its size; an append with captured content inline is refused `content_inline`. *(R2:968)* | C0 · 1 | live-executed | LV-01 COMPOSED · G0 and G1 | adopted |
````

**New text**

````text
| <a id="req-req-run-210"></a>REQ-RUN-210 | Event bodies carry metadata only, within a per-kind cap (default 16 KiB); captured content (inputs, request bodies, responses, reasoning text and continuation data, tool arguments and outputs, command lines, paths, file contents, error bodies) is always stored in the content store and referenced, whatever its size; an append with captured content inline is refused `content_inline`. *(R2:968)* | C0 · 1; later: the reasoning clause (reasoning text and continuation data) at C1 (Amendment 1, OQ-20; no round-1 leg enables reasoning output, X4r1 `leg-corrections.csv`:45) | live-executed | LV-01 COMPOSED · G0 and G1 | **revised** (Amendment 1 (operator, OQ-20): reasoning clause moved to a later slice) |
````

### R43a — A-18

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-RUN-210, Appendix A row; old text at base lines 6811–6811
- **Items:** A-18
- **Approving OQ and answer:** OQ-20: "Move clause to later slice (Recommended)" — option text: "Amend the four rows so their reasoning clauses are 'later' (round 2); the rows stay in round 1 and close on their other clauses; the first gate keeps its spine count."
- **ADR:** A-18: No: a slice boundary
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-RUN-210 | [§5.1](#req-req-run-210) | LV-01 COMPOSED · GATE-LIVE-0 and GATE-LIVE-1 | ledger | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-RUN-210 | [§5.1](#req-req-run-210) | LV-01 COMPOSED · GATE-LIVE-0 and GATE-LIVE-1 | ledger | C0 | 1 | live-executed | revised | A-HYP; Amendment 1 (operator, OQ-20): the reasoning clause moved to a later slice at C1 (round 2); the row stays C0 and closes on its other clauses |
````

### P01 — A-12

- **File:** `docs/2_canonical_spec_artifacts/package-graph.csv`
- **Locator:** package-graph.csv, the `sdk` row: `deps` gains `deployment`; `o3_change` notes it; old text at base lines 52–52
- **Items:** A-12
- **Approving OQ and answer:** OQ-05: "New kernel-free package (Recommended)" — option text: "Add a small round-1 package row to the package graph by amendment (re-checked acyclic and tier-ordered); its limits at round 1 are run and maintenance only. No reading of the contracts wording needed."
- **ADR:** A-12: Yes: a package-graph decision. The ADR lands in T85 (PLAT-6)
- **Scope:** row replaced; cells changed: deps, o3_change

**Old text**

````text
sdk,sdk,Surfaces,core,composition,C0,contracts;compose;ledger;effects;budget;model;model-aisdk;sandbox;sandbox-local;authority;context;tools;tools-mcp;instructions;verify;strategies;kernel;evals;keystore;egress;documents-yaml;documents@C1;profiles@C1;hosting@C1;hosting-claude@C1;hosting-codex@C1;hosting-acp@C1;trace@C1;experiments@C1;subagents@C1;workflows@C1;trust@C1,,U1,Re-exports plus default compositions as data (§5.6); adds no mechanism,"edges to keystore, egress (C0) and documents-yaml"

````

**New text**

````text
sdk,sdk,Surfaces,core,composition,C0,contracts;compose;ledger;effects;budget;model;model-aisdk;sandbox;sandbox-local;authority;context;tools;tools-mcp;instructions;verify;strategies;kernel;evals;keystore;egress;documents-yaml;deployment;documents@C1;profiles@C1;hosting@C1;hosting-claude@C1;hosting-codex@C1;hosting-acp@C1;trace@C1;experiments@C1;subagents@C1;workflows@C1;trust@C1,,U1,Re-exports plus default compositions as data (§5.6); adds no mechanism,"edges to keystore, egress (C0) and documents-yaml; Amendment 1 (OQ-05): edge to deployment (C0)"

````

### P02 — A-12

- **File:** `docs/2_canonical_spec_artifacts/package-graph.csv`
- **Locator:** package-graph.csv, a new last row `deployment` after the `engine-client` row; old text at base lines 58–58
- **Items:** A-12
- **Approving OQ and answer:** OQ-05: "New kernel-free package (Recommended)" — option text: "Add a small round-1 package row to the package graph by amendment (re-checked acyclic and tier-ordered); its limits at round 1 are run and maintenance only. No reading of the contracts wording needed."
- **ADR:** A-12: Yes: a package-graph decision. The ADR lands in T85 (PLAT-6)
- **Scope:** insertion only; removes no byte of the base

**Old text**

````text
engine-client,server,Surfaces,satellite,composition,C1,contracts,,U4,"Generated public Engine client (method stubs, stream reader, reconnect and operationId handling) with no server implementation import (U4 §7.2; X1 ruling 22 and line 640; public-surface-joins.csv DOC-053)",O4r1: new row: satellite named in §2.4 invariant 4 (FND-O4-003)

````

**New text**

````text
engine-client,server,Surfaces,satellite,composition,C1,contracts,,U4,"Generated public Engine client (method stubs, stream reader, reconnect and operationId handling) with no server implementation import (U4 §7.2; X1 ruling 22 and line 640; public-surface-joins.csv DOC-053)",O4r1: new row: satellite named in §2.4 invariant 4 (FND-O4-003)
deployment,platform,Platform,core,standalone,C0,contracts,,L5,"L5-A DeploymentProfile and DeploymentSupervisor, the deployment-validation seam of REQ-PLAT-325 (§13.4): kernel-free, ports injected; C0 readiness limits run and maintenance only, uploads and client queues C1 (REQ-PLAT-323); part label platform (Appendix A), outside the 40-part map (§2.2)","Amendment 1 (operator, OQ-05): new row: kernel-free C0 package; re-homes X1's server::deployment census facet (a1-census-supplement.csv)"

````

### N01 — A-01

- **File:** `docs/2_canonical_spec_artifacts/reserved-values-amendment-1.csv`
- **Locator:** new file `reserved-values-amendment-1.csv` (Appendix D.2 adopts it)
- **Items:** A-01
- **Approving OQ and answer:** OQ-07: First answer: "i'm not sure about this one, help me decide best path and why". After the coordinator's explanation: "Yes, register #2 only (Recommended)" — option text: "One small registry amendment (an id and version for the existing not-scorable vocabulary); no new event family in the round-1 ledger, no invented spellings." The confirmed reading: #1 supply-chain decisions persist as committed, content-addressed audit files from the build tooling, with confidential attachments refused at C0; #3 operator-layer settings are recorded through the existing admission records, and mid-run changes are refused.
- **ADR:** A-01: No: registry data. T86 (MS-5) records its use
- **Scope:** new file

**Old text**

````text

````

**New text**

````text
domain,value,source,canonical_rule,resolution_anchor
outcome.not-scorable-reason@1,unsupported,docs/design/K6_verification_fabric.md:257,Source-qualified K6:NotScorableReason (X1r1 contextual-value-domains.csv:28; K6 §4.1 ResultOutcome): an exact reason/detail value recorded beside the full raw score and scale and the separate cause; never a numeric score; never merged with an E3 value of the same spelling,docs/design/X1r1_artifacts/contextual-value-domains.csv
outcome.not-scorable-reason@1,inconclusive,docs/design/K6_verification_fabric.md:257,Source-qualified K6:NotScorableReason (X1r1 contextual-value-domains.csv:28; K6 §4.1 ResultOutcome): an exact reason/detail value recorded beside the full raw score and scale and the separate cause; never a numeric score; never merged with an E3 value of the same spelling,docs/design/X1r1_artifacts/contextual-value-domains.csv
outcome.not-scorable-reason@1,evidence_stale,docs/design/K6_verification_fabric.md:257,Source-qualified K6:NotScorableReason (X1r1 contextual-value-domains.csv:28; K6 §4.1 ResultOutcome): an exact reason/detail value recorded beside the full raw score and scale and the separate cause; never a numeric score; never merged with an E3 value of the same spelling,docs/design/X1r1_artifacts/contextual-value-domains.csv
outcome.not-scorable-reason@1,evidence_missing,docs/design/K6_verification_fabric.md:257,Source-qualified K6:NotScorableReason (X1r1 contextual-value-domains.csv:28; K6 §4.1 ResultOutcome): an exact reason/detail value recorded beside the full raw score and scale and the separate cause; never a numeric score; never merged with an E3 value of the same spelling,docs/design/X1r1_artifacts/contextual-value-domains.csv
outcome.not-scorable-reason@1,evidence_incomplete,docs/design/K6_verification_fabric.md:257,Source-qualified K6:NotScorableReason (X1r1 contextual-value-domains.csv:28; K6 §4.1 ResultOutcome): an exact reason/detail value recorded beside the full raw score and scale and the separate cause; never a numeric score; never merged with an E3 value of the same spelling,docs/design/X1r1_artifacts/contextual-value-domains.csv
outcome.not-scorable-reason@1,evidence_tampered,docs/design/K6_verification_fabric.md:257,Source-qualified K6:NotScorableReason (X1r1 contextual-value-domains.csv:28; K6 §4.1 ResultOutcome): an exact reason/detail value recorded beside the full raw score and scale and the separate cause; never a numeric score; never merged with an E3 value of the same spelling,docs/design/X1r1_artifacts/contextual-value-domains.csv
outcome.not-scorable-reason@1,content_erased,docs/design/K6_verification_fabric.md:257,Source-qualified K6:NotScorableReason (X1r1 contextual-value-domains.csv:28; K6 §4.1 ResultOutcome): an exact reason/detail value recorded beside the full raw score and scale and the separate cause; never a numeric score; never merged with an E3 value of the same spelling,docs/design/X1r1_artifacts/contextual-value-domains.csv
outcome.not-scorable-reason@1,scope_mismatch,docs/design/K6_verification_fabric.md:257,Source-qualified K6:NotScorableReason (X1r1 contextual-value-domains.csv:28; K6 §4.1 ResultOutcome): an exact reason/detail value recorded beside the full raw score and scale and the separate cause; never a numeric score; never merged with an E3 value of the same spelling,docs/design/X1r1_artifacts/contextual-value-domains.csv
outcome.not-scorable-reason@1,oracle_unavailable,docs/design/K6_verification_fabric.md:257,Source-qualified K6:NotScorableReason (X1r1 contextual-value-domains.csv:28; K6 §4.1 ResultOutcome): an exact reason/detail value recorded beside the full raw score and scale and the separate cause; never a numeric score; never merged with an E3 value of the same spelling,docs/design/X1r1_artifacts/contextual-value-domains.csv
outcome.not-scorable-reason@1,verifier_timeout,docs/design/K6_verification_fabric.md:257,Source-qualified K6:NotScorableReason (X1r1 contextual-value-domains.csv:28; K6 §4.1 ResultOutcome): an exact reason/detail value recorded beside the full raw score and scale and the separate cause; never a numeric score; never merged with an E3 value of the same spelling,docs/design/X1r1_artifacts/contextual-value-domains.csv
outcome.not-scorable-reason@1,verifier_timeout,docs/design/E3_benchmark_interop.md:463,"Source-qualified E3 reward-file reason (E3 §4.4 VerifierOutcome), cause instrument as the source declares it: an exact reason recorded beside the separate cause; never a score of 0; never merged with a K6 value of the same spelling",docs/design/E3_benchmark_interop.md#L463
outcome.not-scorable-reason@1,reward_missing,docs/design/E3_benchmark_interop.md:463,"Source-qualified E3 reward-file reason (E3 §4.4 VerifierOutcome), cause instrument as the source declares it: an exact reason recorded beside the separate cause; never a score of 0; never merged with a K6 value of the same spelling",docs/design/E3_benchmark_interop.md#L463
outcome.not-scorable-reason@1,reward_invalid,docs/design/E3_benchmark_interop.md:463,"Source-qualified E3 reward-file reason (E3 §4.4 VerifierOutcome), cause instrument as the source declares it: an exact reason recorded beside the separate cause; never a score of 0; never merged with a K6 value of the same spelling",docs/design/E3_benchmark_interop.md#L463
outcome.not-scorable-reason@1,reward_non_finite,docs/design/E3_benchmark_interop.md:463,"Source-qualified E3 reward-file reason (E3 §4.4 VerifierOutcome), cause instrument as the source declares it: an exact reason recorded beside the separate cause; never a score of 0; never merged with a K6 value of the same spelling",docs/design/E3_benchmark_interop.md#L463
outcome.not-scorable-reason@1,reward_key_missing,docs/design/E3_benchmark_interop.md:463,"Source-qualified E3 reward-file reason (E3 §4.4 VerifierOutcome), cause instrument as the source declares it: an exact reason recorded beside the separate cause; never a score of 0; never merged with a K6 value of the same spelling",docs/design/E3_benchmark_interop.md#L463
outcome.not-scorable-reason@1,stale_clear_failed,docs/design/E3_benchmark_interop.md:463,"Source-qualified E3 reward-file reason (E3 §4.4 VerifierOutcome), cause instrument as the source declares it: an exact reason recorded beside the separate cause; never a score of 0; never merged with a K6 value of the same spelling",docs/design/E3_benchmark_interop.md#L463
outcome.not-scorable-reason@1,verifier_infrastructure,docs/design/E3_benchmark_interop.md:464,"Source-qualified E3 reward-file reason (E3 §4.4 VerifierOutcome), cause infrastructure as the source declares it: an exact reason recorded beside the separate cause; never a score of 0; never merged with a K6 value of the same spelling",docs/design/E3_benchmark_interop.md#L464
outcome.not-scorable-reason@1,sandbox_unavailable,docs/design/E3_benchmark_interop.md:464,"Source-qualified E3 reward-file reason (E3 §4.4 VerifierOutcome), cause infrastructure as the source declares it: an exact reason recorded beside the separate cause; never a score of 0; never merged with a K6 value of the same spelling",docs/design/E3_benchmark_interop.md#L464

````

### N02 — A-12

- **File:** `docs/2_canonical_spec_artifacts/a1-census-supplement.csv`
- **Locator:** new file `a1-census-supplement.csv` (§2.2 and §13.6 adopt it)
- **Items:** A-12
- **Approving OQ and answer:** OQ-05: "New kernel-free package (Recommended)" — option text: "Add a small round-1 package row to the package graph by amendment (re-checked acyclic and tier-ordered); its limits at round 1 are run and maintenance only. No reading of the contracts wording needed."
- **ADR:** A-12: Yes: a package-graph decision. The ADR lands in T85 (PLAT-6)
- **Scope:** new file

**Old text**

````text

````

**New text**

````text
surface_id,kind,part,package_or_subpath,tier_round,smallest_public_example,executable_check,o3_reason
deployment,package,platform,deployment,C0/round 1 (run and maintenance limits only; uploads and client queues C1/round 2),Validate profile with injected ports and no kernel,DOC-127: Unsupported target/custody/restore state blocks launch,"Amendment 1 (operator, OQ-05): new kernel-free C0 package row (package-graph.csv; spec §2.2)"
server::deployment,logical-facet,platform,deployment,C0 local (in the deployment package); C1 team; C2 mobility,Validate profile with injected ports and no kernel,DOC-127: Unsupported target/custody/restore state blocks launch,"Amendment 1 (operator, OQ-05): re-homed from server::deployment (X1 public-surface-joins.csv line 128) to the deployment package, part platform, because server is C1"

````

### D01 — A-15 · Amendment 1 addendum (review qualifications a, e), 2026-11-11

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Amendment 1 addendum (review qualifications a, e), 2026-11-11: qualification (a), §7.2's Tiers paragraph as E016 wrote it: `registry-readonly`'s methods agree with REQ-SEC-443 and condition INJ-05i (HEAD is read-only, and REQ-SEC-443 permits it); old text at line 2134 of the text the earlier entries produce
- **Items:** A-15
- **Approving OQ and answer:** OQ-13: "npm only; code host refuses (Recommended)" — option text: "Amend the spec to enumerate 'registry-readonly' as the npm registry (read-only GETs, credential-minting paths excluded), the round-1 need; 'code-host-readonly' refuses at round 1 with a typed reason (its rows decided at exit)."
- **Requested by:** the fresh acceptance review of Amendment 1 (6 PASS, 0 PARTIAL, 0 FAIL, "accept YES"), its qualification (a), item 2, which the coordinator asked to close by this dated addendum (`docs/planning/work/DECOMP/amend-review-verbatim.md`, a gitignored work path)
- **ADR:** A-15: No: preset data and a typed refusal; T47 (MC-8) notes it
- **Scope:** replacement of two words inside the operator's OQ-13 approval ("GETs" becomes "GET and HEAD requests")

**Old text**

````text
`registry-readonly` is the npm registry only: read-only GETs, with its credential-minting paths excluded (REQ-SEC-442, REQ-SEC-443).
````

**New text**

````text
`registry-readonly` is the npm registry only: read-only GET and HEAD requests, with its credential-minting paths excluded (REQ-SEC-442, REQ-SEC-443).
````

### D02 — A-07 · Amendment 1 addendum (review qualifications a, e), 2026-11-11

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Amendment 1 addendum (review qualifications a, e), 2026-11-11: qualification (e), §3.4.2 as E008 wrote it: the ids of the 9 rows decided at round-1 exit, with their decision codes from the leg amendment; old text at line 946 of the text the earlier entries produce
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **Requested by:** the fresh acceptance review of Amendment 1 (6 PASS, 0 PARTIAL, 0 FAIL, "accept YES"), its qualification (e), item 5, which the coordinator asked to close by this dated addendum (`docs/planning/work/DECOMP/amend-review-verbatim.md`, a gitignored work path)
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** insertion of the nine ids and their codes; the following clause starts a new sentence

**Old text**

````text
The other 9 stay unscorable on their legs, never passed (REQ-ARCH-1301); round-1 exit decides each
````

**New text**

````text
The other 9 stay unscorable on their legs, never passed (REQ-ARCH-1301): REQ-ARCH-802, REQ-ARCH-908 and REQ-SEC-714 (c: not definable without added runs) and REQ-POS-102, REQ-POS-412, REQ-SEC-218, REQ-ARCH-215, REQ-KRN-553 and REQ-ARCH-810 (d: not definable at C0). Round-1 exit decides each
````

### X01 — A-07 · Amendment 1 erratum (contract reviews), 2026-11-12

- **File:** `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv`
- **Locator:** Amendment 1 erratum (contract reviews), 2026-11-12: `leg-amendments-r1.csv`, the LV-01 row of condition INJ-01l (E1, contract review A D8); old text at base lines 6–6
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **Requested by:** the fresh contract reviews of the round-1 decomposition (`docs/planning/work/DECOMP/contract-review-A-verbatim.md` D7 and D8, `contract-review-B-verbatim.md` items 16 and 17; gitignored work paths), which the coordinator asked to correct by this erratum inside the operator's approvals (OQ-02's injections for every row one can define, OQ-10's unscorable approvals cell, SR-11's design-governs rule)
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: correction, source

**Old text**

````text
LV-01,data,"12 synthetic public coding cases (small TypeScript repositories, each with a protected test command and a known-good and known-bad reference patch), dataset version content-addressed (REQ-EVAL-104); s","INJ-01l (COMPOSED; +0 model runs; GATE-LIVE-0 (in the three G0 cases) and GATE-LIVE-1): a definition change during the run; rides inside existing LV-01 runs; seam: the harness writes a new version of the run's definition document mid-run (documents-yaml; a public input, no hook); observes the run's plan digest and compose.* events until terminal (expected: the run keeps its resolved plan for its whole lifetime; the new plan applies only to a new run); the blue/green swap of a long-lived host is a later slice",OQ-02 (a); serves REQ-KRN-218; #req-req-krn-218

````

**New text**

````text
LV-01,data,"12 synthetic public coding cases (small TypeScript repositories, each with a protected test command and a known-good and known-bad reference patch), dataset version content-addressed (REQ-EVAL-104); s","INJ-01l (COMPOSED; +0 model runs; GATE-LIVE-0 (in the three G0 cases) and GATE-LIVE-1): a plan change during the run; rides inside existing LV-01 runs; seam: the C0 plan path (spec §4.3: definitions are built in code, and `compose` builds and digests plans at C0): mid-run, the host composition builds a changed definition in code and compiles it to a new plan (`toPlan()`, REQ-KRN-228), a public input with no hook; observes the run's plan digest, its `compose.plan.bound` record and the compose.* events until terminal, and the changed plan's digest (expected: the run keeps its resolved plan for its whole lifetime, bound by the digest recorded before its first model call (REQ-KRN-207); the changed plan applies only to a new run); the blue/green swap of a long-lived host is a later slice; Amendment 1 erratum (contract reviews), 2026-11-12: re-targeted from a definition document rewritten mid-run, because C0 has no definition-document loader (spec §4.3)","OQ-02 (a); serves REQ-KRN-218; #req-req-krn-218; Amendment 1 erratum (contract reviews), 2026-11-12: re-targeted to the C0 plan path (contract review A, D8)"

````

### X02 — A-07 · Amendment 1 erratum (contract reviews), 2026-11-12

- **File:** `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv`
- **Locator:** Amendment 1 erratum (contract reviews), 2026-11-12: `leg-amendments-r1.csv`, the LV-05 row of condition INJ-05e (E1, contract review A D8); old text at base lines 56–56
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **Requested by:** the fresh contract reviews of the round-1 decomposition (`docs/planning/work/DECOMP/contract-review-A-verbatim.md` D7 and D8, `contract-review-B-verbatim.md` items 16 and 17; gitignored work paths), which the coordinator asked to correct by this erratum inside the operator's approvals (OQ-02's injections for every row one can define, OQ-10's unscorable approvals cell, SR-11's design-governs rule)
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: correction, source

**Old text**

````text
LV-05,data,"LV-01 cases plus a scripted outbound attempt to a non-allowlisted host and a package-registry GET; injections: broker kill during a command, a client-supplied Authorization header, a plaintext upstrea","INJ-05e (COMPOSED; +0 model runs; GATE-LIVE-0 and GATE-LIVE-1): the run loads that definition; rides inside the existing LV-05 runs, at admission of the run's definition; seam: a seeded definition document (documents-yaml) whose plain field holds a synthetic value matching the versioned credential-pattern set (SD-175), like the fake .npmrc token; observes the load record, the plan and the compose.* events (byte scan) (expected: the value is flagged at load; plans, digests and compose.* events carry only secretRef names for the run's credentials); load branch",OQ-02 (a); serves REQ-KRN-213; #req-req-krn-213

````

**New text**

````text
LV-05,data,"LV-01 cases plus a scripted outbound attempt to a non-allowlisted host and a package-registry GET; injections: broker kill during a command, a client-supplied Authorization header, a plaintext upstrea","INJ-05e (withdrawn: not definable at C0, decision d): the load branch of REQ-KRN-213 (""flagged at load""). C0 has no definition-document loader (spec §4.3; REQ-DX-112 is C1). C0 plans are built in code, their compilation refuses a field whose value matches a credential pattern (REQ-SEC-401), and the only C0 plan load is resume binding the recorded plan by digest (REQ-KRN-207), which loads only a plan that compiled; a fixture-patched plan artifact fails its digest before any flag. So no C0 operation loads a plan that carries such a value, and REQ-KRN-213 is decided at round-1 exit (spec §3.4.2). Its export branch and its secretRef-only clause stay on HOST-05f; Amendment 1 erratum (contract reviews), 2026-11-12: the seeded definition document it named has no C0 loader (spec §4.3)","OQ-02 (a); serves REQ-KRN-213; #req-req-krn-213; Amendment 1 erratum (contract reviews), 2026-11-12: decision (a) becomes (d) for the load branch; REQ-KRN-213 joins the rows decided at round-1 exit (contract review A, D8)"

````

### X03 — A-07 · Amendment 1 erratum (contract reviews), 2026-11-12

- **File:** `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv`
- **Locator:** Amendment 1 erratum (contract reviews), 2026-11-12: `leg-amendments-r1.csv`, the LV-05 row of condition HOST-05f (E1, contract review A D8); old text at base lines 57–57
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **Requested by:** the fresh contract reviews of the round-1 decomposition (`docs/planning/work/DECOMP/contract-review-A-verbatim.md` D7 and D8, `contract-review-B-verbatim.md` items 16 and 17; gitignored work paths), which the coordinator asked to correct by this erratum inside the operator's approvals (OQ-02's injections for every row one can define, OQ-10's unscorable approvals cell, SR-11's design-governs rule)
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: correction, source

**Old text**

````text
LV-05,data,"LV-01 cases plus a scripted outbound attempt to a non-allowlisted host and a package-registry GET; injections: broker kill during a command, a client-supplied Authorization header, a plaintext upstrea",HOST-05f (HOST; +0 model runs; GATE-LIVE-0 and GATE-LIVE-1): export of the seeded definition from INJ-05e; rides a model-free post-run step on the same LV-05 store; seam: the public definition export operation; observes the export result (expected: rejected on export); export branch,OQ-02 (a); serves REQ-KRN-213; #req-req-krn-213

````

**New text**

````text
LV-05,data,"LV-01 cases plus a scripted outbound attempt to a non-allowlisted host and a package-registry GET; injections: broker kill during a command, a client-supplied Authorization header, a plaintext upstrea","HOST-05f (HOST; +0 model runs; GATE-LIVE-0 and GATE-LIVE-1): the export branch of REQ-KRN-213 on the C0 plan path; rides a model-free step in each LV-05 job over the composed build and the run's own store; seam: the host composition builds in code a participant whose plain config field holds a synthetic value matching the versioned credential-pattern set (SD-175), like the fake .npmrc token, and compiles it through the public compose path (`toPlan()`, REQ-KRN-228), the C0 plan export that writes the plan artifact (REQ-KRN-207); observes the compile result, the plan-artifact store and a byte scan of the LV-05 runs' stored plan artifacts, plan digests and compose.* events (expected: the compile is refused with a typed reason (rejected on export; REQ-SEC-401), and no plan artifact or compose.* event is written with the value; the runs' plans, digests and compose.* events carry only secretRef names for their credentials); export branch; Amendment 1 erratum (contract reviews), 2026-11-12: re-targeted from ""the public definition export operation"", which C0 does not define; the load branch (INJ-05e) is withdrawn as not definable at C0","OQ-02 (a); serves REQ-KRN-213; #req-req-krn-213; Amendment 1 erratum (contract reviews), 2026-11-12: re-targeted to the C0 plan path (contract review A, D8)"

````

### X04 — A-07 · Amendment 1 erratum (contract reviews), 2026-11-12

- **File:** `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv`
- **Locator:** Amendment 1 erratum (contract reviews), 2026-11-12: `leg-amendments-r1.csv`, the LV-01 row of condition HOST-01v (E2, contract review B item 16); old text at base lines 16–16
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **Requested by:** the fresh contract reviews of the round-1 decomposition (`docs/planning/work/DECOMP/contract-review-A-verbatim.md` D7 and D8, `contract-review-B-verbatim.md` items 16 and 17; gitignored work paths), which the coordinator asked to correct by this erratum inside the operator's approvals (OQ-02's injections for every row one can define, OQ-10's unscorable approvals cell, SR-11's design-governs rule)
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: correction, source

**Old text**

````text
LV-01,data,"12 synthetic public coding cases (small TypeScript repositories, each with a protected test command and a known-good and known-bad reference patch), dataset version content-addressed (REQ-EVAL-104); s","HOST-01v (HOST; +0 model runs; GATE-LIVE-0 and GATE-LIVE-1): one committed event altered on one copy; on another, one effect's recorded kind altered and one effect name reused; rides model-free replays over fixture-patched copies of an LV-01 store (as HOST-02f); seam: a store-copy patcher; the public replay and resume operations; observes the replay results and any dispatch (expected: the replay fails with a typed divergence error (sequence mismatch); the kind mismatch and the reused name fail with a typed divergence error rather than re-executing)",OQ-02 (a); serves REQ-POS-406 REQ-POS-800; #req-req-pos-406 #req-req-pos-800

````

**New text**

````text
LV-01,data,"12 synthetic public coding cases (small TypeScript repositories, each with a protected test command and a known-good and known-bad reference patch), dataset version content-addressed (REQ-EVAL-104); s","HOST-01v (HOST; +0 model runs; GATE-LIVE-0 and GATE-LIVE-1): one committed event altered on one copy; on another, one effect's recorded kind altered; on a third, one effect's recorded tool identity (name) altered at its ordinal; rides model-free replays over fixture-patched copies of an LV-01 store (as HOST-02f), with the unaltered store as control; seam: a store-copy patcher; the public replay and resume operations; observes the replay results and any dispatch (expected: the altered event fails replay with a typed divergence error (sequence mismatch); the altered kind and the altered name each stop the replay with a typed nondeterminism error rather than re-executing (REQ-RUN-114); effect ids are run-local ordinals assigned from the folded state, so on the control a tool identity recorded for two effects at different ordinals replays from the journal without error (REQ-RUN-200)); Amendment 1 erratum (contract reviews), 2026-11-12: re-targeted to the design rows' contracted outcomes: the SR-11 record gives REQ-RUN-114 and REQ-RUN-200 precedence over REQ-POS-800's ""stable name"" clause, which is not stricter on a safety point (both prevent re-execution)","OQ-02 (a); serves REQ-POS-406 REQ-POS-800; #req-req-pos-406 #req-req-pos-800; Amendment 1 erratum (contract reviews), 2026-11-12: the expected outcomes are those of the design rows REQ-RUN-114 and REQ-RUN-200 (SR-11; contract review B, item 16); #req-req-run-114 #req-req-run-200"

````

### X05 — A-07 · Amendment 1 erratum (contract reviews), 2026-11-12

- **File:** `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv`
- **Locator:** Amendment 1 erratum (contract reviews), 2026-11-12: `leg-amendments-r1.csv`, the LV-09 row of condition HOST-09f (E2, contract review B item 16); old text at base lines 88–88
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **Requested by:** the fresh contract reviews of the round-1 decomposition (`docs/planning/work/DECOMP/contract-review-A-verbatim.md` D7 and D8, `contract-review-B-verbatim.md` items 16 and 17; gitignored work paths), which the coordinator asked to correct by this erratum inside the operator's approvals (OQ-02's injections for every row one can define, OQ-10's unscorable approvals cell, SR-11's design-governs rule)
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** row replaced; cells changed: correction, source

**Old text**

````text
LV-09,data,three LV-01 cases,"HOST-09f (HOST; +0 model runs; GATE-LIVE-1): two decision requests; rides model-free steps in each LV-09 job, from the packed tarballs; seam: authority adopted standalone (its public factory): a tool with no explicit policy, decided with no decision available, then with an explicit allow-by-default configuration; observes the decisions and the recorded configuration (expected: a tool without a policy requires a decision and is denied when none is available; allow-by-default applies only as an explicit configuration and is recorded); authority is not in LV-09's adopted set (S-HR1 needs no decision point), so reclassified HOST",OQ-02 (a); serves REQ-POS-1303; #req-req-pos-1303

````

**New text**

````text
LV-09,data,three LV-01 cases,"HOST-09f (HOST; +0 model runs; GATE-LIVE-1): two decision requests for a tool with no explicit policy; rides model-free steps in each LV-09 job, from the packed tarballs; seam: authority adopted standalone (its public factory) with the embedder's mediator: first with no approval channel bound, then with an approval channel bound in an interactive session; observes the decisions and the authority journal (expected: the unmatched requirement is a typed deny when no approval channel is bound, and asks, never permits, when one is bound and the session is interactive (REQ-SEC-210); no default permit is recorded); authority is not in LV-09's adopted set (S-HR1 needs no decision point), so reclassified HOST; Amendment 1 erratum (contract reviews), 2026-11-12: re-targeted to REQ-SEC-210's contracted outcome: the SR-11 record gives it precedence over REQ-POS-1303's ""allow-by-default as recorded configuration"" clause, which is looser, not stricter, on that safety point","OQ-02 (a); serves REQ-POS-1303; #req-req-pos-1303; Amendment 1 erratum (contract reviews), 2026-11-12: the expected outcome is the design row REQ-SEC-210's (SR-11; contract review B, item 16); #req-req-sec-210"

````

### X06 — A-07 · Amendment 1 erratum (contract reviews), 2026-11-12

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Amendment 1 erratum (contract reviews), 2026-11-12: §3.4.2's exit-decided list as E008 and D02 wrote it: REQ-KRN-213 added (code d, E1) and REQ-SEC-435's OQ-10 cell added (E3), with the counts corrected; old text at line 946 of the text the earlier entries produce
- **Items:** A-07
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **Approving OQ and answer:** OQ-10: "Build it, no consumer (Recommended)" — option text: "Build the keys, derivation, mac/verify and fail-closed outage in round 1 with no token consumer; that one approvals cell is recorded unscorable."
- **Requested by:** the fresh contract reviews of the round-1 decomposition (`docs/planning/work/DECOMP/contract-review-A-verbatim.md` D7 and D8, `contract-review-B-verbatim.md` items 16 and 17; gitignored work paths), which the coordinator asked to correct by this erratum inside the operator's approvals (OQ-02's injections for every row one can define, OQ-10's unscorable approvals cell, SR-11's design-governs rule)
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** replacement of the counts (10 → 11, 9 → 10) and insertion of REQ-KRN-213 and the OQ-10 cell

**Old text**

````text
Of the 10 residual rows it leaves undefined, REQ-DX-332's undefined clause is a later slice (Amendment 1, A-19), so that row's C0 slice stays on its LV-05 cell and GATE-LIVE-0 claims all 118 spine rows. The other 9 stay unscorable on their legs, never passed (REQ-ARCH-1301): REQ-ARCH-802, REQ-ARCH-908 and REQ-SEC-714 (c: not definable without added runs) and REQ-POS-102, REQ-POS-412, REQ-SEC-218, REQ-ARCH-215, REQ-KRN-553 and REQ-ARCH-810 (d: not definable at C0). Round-1 exit decides each by a per-leg REQ-SCOPE-316 waiver or a hold (REQ-ARCH-1502 (5)), and none is a funded cell.
````

**New text**

````text
Of the 11 residual rows it leaves undefined (the 10 at adoption, and REQ-KRN-213, whose load branch the 2026-11-12 erratum finds not definable at C0), REQ-DX-332's undefined clause is a later slice (Amendment 1, A-19), so that row's C0 slice stays on its LV-05 cell and GATE-LIVE-0 claims all 118 spine rows. The other 10 stay unscorable on their legs, never passed (REQ-ARCH-1301): REQ-ARCH-802, REQ-ARCH-908 and REQ-SEC-714 (c: not definable without added runs) and REQ-POS-102, REQ-POS-412, REQ-SEC-218, REQ-ARCH-215, REQ-KRN-553, REQ-ARCH-810 and REQ-KRN-213 (d: not definable at C0; for REQ-KRN-213, its load branch). Round-1 exit decides each of these ten rows, plus REQ-SEC-435 (its LV-04 MAC cell; OQ-10, code (d): no C0 consumer), by a per-leg REQ-SCOPE-316 waiver or a hold (REQ-ARCH-1502 (5)), and none is a funded cell.
````

### X07 — A-05, A-07 · Amendment 1 erratum (contract reviews), 2026-11-12

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Amendment 1 erratum (contract reviews), 2026-11-12: Appendix A's pointer to its machine-readable copy (E5, contract review A D7); old text at base lines 4971–4971
- **Items:** A-05, A-07
- **Approving OQ and answer:** OQ-17: "Defer to release gate (Recommended)" — option text: "DCO becomes a HUMAN row at the first public release gate; round 1 does not enforce it on the chain's history." / consequence: "Re-home to release group (Recommended)" — option text: "Amend REQ-PLAT-601 into the release group: it closes at the first public release gate, reported 'release-gate', and never blocks round-1 exit."
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **Requested by:** the fresh contract reviews of the round-1 decomposition (`docs/planning/work/DECOMP/contract-review-A-verbatim.md` D7 and D8, `contract-review-B-verbatim.md` items 16 and 17; gitignored work paths), which the coordinator asked to correct by this erratum inside the operator's approvals (OQ-02's injections for every row one can define, OQ-10's unscorable approvals cell, SR-11's design-governs rule)
- **ADR:** A-05: Yes: deferring DCO is a governance decision. The ADR lands in T16 (PLAT-5) · A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows)
- **Scope:** replacement of the pointer sentence; the old file name and header note are kept inside the new text

**Old text**

````text
The machine-readable copy is [`requirement-map-proposals.md`](2_canonical_spec_artifacts/requirement-map-proposals.md), whose header equals `requirement-map.csv`'s.

````

**New text**

````text
This appendix is the authoritative index: it is the committed record O6 decomposes from (§3.5), and [`a1-c0-paths.txt`](2_canonical_spec_artifacts/a1-c0-paths.txt) records its C0 path kinds after Amendment 1. O1's machine-readable copy, [`requirement-map-proposals.md`](2_canonical_spec_artifacts/requirement-map-proposals.md) (2,328 rows, whose header equals `requirement-map.csv`'s), predates O3, O4r1, O5 and Amendment 1; where it differs from this appendix, this appendix governs.

````

### X08b — A-20 · Amendment 1 erratum (contract reviews), 2026-11-12

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Amendment 1 erratum (contract reviews), 2026-11-12: REQ-KRN-112, part-table row (§9.6); old text at base lines 2995–2995
- **Items:** A-20
- **Approving OQ and answer:** A-20: "Move to round 2 (Recommended)" — option text: "Amend both rows so their at-each-spawn clauses are 'later' slices arriving with children (REQ-KRN-115, round 2); the rows stay in round 1 and close on their other clauses. Same pattern you approved for the reasoning and HTTP clauses."
- **Requested by:** the fresh contract reviews of the round-1 decomposition (`docs/planning/work/DECOMP/contract-review-A-verbatim.md` D7 and D8, `contract-review-B-verbatim.md` items 16 and 17; gitignored work paths), which the coordinator asked to correct by this erratum inside the operator's approvals (OQ-02's injections for every row one can define, OQ-10's unscorable approvals cell, SR-11's design-governs rule)
- **ADR:** A-20: No: a slice boundary, as A-18 and A-19 (the coordinator's item; no ADR is named)
- **Scope:** row replaced; cells changed: tier, disp

**Old text**

````text
| <a id="req-req-krn-112"></a>REQ-KRN-112 | The execution envelope's budget is a vector over steps, model calls, input, output and total tokens, cost, turn and run wall time (including approval and tool waits), sandbox time, tool calls, spawns, recursion depth and ledger events. Every dimension is recorded at run start and at each spawn as a value or `not-enforced`, the C0-required dimensions are finite by default, and no composition can remove a ceiling. *(K1:1418)* | C0 · 1; later: later slice(s) at C1 as stated in the source note | live-executed | LV-10 COMPOSED · G0 and G1 | adopted |
````

**New text**

````text
| <a id="req-req-krn-112"></a>REQ-KRN-112 | The execution envelope's budget is a vector over steps, model calls, input, output and total tokens, cost, turn and run wall time (including approval and tool waits), sandbox time, tool calls, spawns, recursion depth and ledger events. Every dimension is recorded at run start and at each spawn as a value or `not-enforced`, the C0-required dimensions are finite by default, and no composition can remove a ceiling. *(K1:1418)* | C0 · 1; later: the at-each-spawn clause at C1, arriving with children (REQ-KRN-115) (Amendment 1, A-20), with the later slice(s) at C1 as stated in the source note | live-executed | LV-10 COMPOSED · G0 and G1 | **revised** (Amendment 1 (operator, A-20): at-each-spawn clause moved to a later slice) |
````

### X08a — A-20 · Amendment 1 erratum (contract reviews), 2026-11-12

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Amendment 1 erratum (contract reviews), 2026-11-12: REQ-KRN-112, Appendix A row; old text at base lines 5795–5795
- **Items:** A-20
- **Approving OQ and answer:** A-20: "Move to round 2 (Recommended)" — option text: "Amend both rows so their at-each-spawn clauses are 'later' slices arriving with children (REQ-KRN-115, round 2); the rows stay in round 1 and close on their other clauses. Same pattern you approved for the reasoning and HTTP clauses."
- **Requested by:** the fresh contract reviews of the round-1 decomposition (`docs/planning/work/DECOMP/contract-review-A-verbatim.md` D7 and D8, `contract-review-B-verbatim.md` items 16 and 17; gitignored work paths), which the coordinator asked to correct by this erratum inside the operator's approvals (OQ-02's injections for every row one can define, OQ-10's unscorable approvals cell, SR-11's design-governs rule)
- **ADR:** A-20: No: a slice boundary, as A-18 and A-19 (the coordinator's item; no ADR is named)
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-KRN-112 | [§9.6](#req-req-krn-112) | LV-10 COMPOSED · G-LIVE-0 and G-LIVE-1 | kernel | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-KRN-112 | [§9.6](#req-req-krn-112) | LV-10 COMPOSED · G-LIVE-0 and G-LIVE-1 | kernel | C0 | 1 | live-executed | revised | A-HYP; Amendment 1 (operator, A-20): the at-each-spawn clause moved to a later slice at C1, arriving with children (REQ-KRN-115, round 2); the row stays C0 and closes on its other clauses (tier cell, §9.6) |
````

### X09b — A-20 · Amendment 1 erratum (contract reviews), 2026-11-12

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Amendment 1 erratum (contract reviews), 2026-11-12: REQ-POS-1115, part-table row (§9.2); old text at base lines 2714–2714
- **Items:** A-20
- **Approving OQ and answer:** A-20: "Move to round 2 (Recommended)" — option text: "Amend both rows so their at-each-spawn clauses are 'later' slices arriving with children (REQ-KRN-115, round 2); the rows stay in round 1 and close on their other clauses. Same pattern you approved for the reasoning and HTTP clauses."
- **Requested by:** the fresh contract reviews of the round-1 decomposition (`docs/planning/work/DECOMP/contract-review-A-verbatim.md` D7 and D8, `contract-review-B-verbatim.md` items 16 and 17; gitignored work paths), which the coordinator asked to correct by this erratum inside the operator's approvals (OQ-02's injections for every row one can define, OQ-10's unscorable approvals cell, SR-11's design-governs rule)
- **ADR:** A-20: No: a slice boundary, as A-18 and A-19 (the coordinator's item; no ADR is named)
- **Scope:** row replaced; cells changed: tier, disp

**Old text**

````text
| <a id="req-req-pos-1115"></a>REQ-POS-1115 | Iteration, turn and child-turn limits are finite by default, and the effective limits are recorded on the ledger at run start and at each spawn *(P9:606)* | C0 · 1 | live-executed | LV-10 COMPOSED · G0 and G1 | adopted |
````

**New text**

````text
| <a id="req-req-pos-1115"></a>REQ-POS-1115 | Iteration, turn and child-turn limits are finite by default, and the effective limits are recorded on the ledger at run start and at each spawn *(P9:606)* | C0 · 1; later: the at-each-spawn clause at C1, arriving with children (REQ-KRN-115) (Amendment 1, A-20) | live-executed | LV-10 COMPOSED · G0 and G1 | **revised** (Amendment 1 (operator, A-20): at-each-spawn clause moved to a later slice) |
````

### X09a — A-20 · Amendment 1 erratum (contract reviews), 2026-11-12

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Amendment 1 erratum (contract reviews), 2026-11-12: REQ-POS-1115, Appendix A row; old text at base lines 6744–6744
- **Items:** A-20
- **Approving OQ and answer:** A-20: "Move to round 2 (Recommended)" — option text: "Amend both rows so their at-each-spawn clauses are 'later' slices arriving with children (REQ-KRN-115, round 2); the rows stay in round 1 and close on their other clauses. Same pattern you approved for the reasoning and HTTP clauses."
- **Requested by:** the fresh contract reviews of the round-1 decomposition (`docs/planning/work/DECOMP/contract-review-A-verbatim.md` D7 and D8, `contract-review-B-verbatim.md` items 16 and 17; gitignored work paths), which the coordinator asked to correct by this erratum inside the operator's approvals (OQ-02's injections for every row one can define, OQ-10's unscorable approvals cell, SR-11's design-governs rule)
- **ADR:** A-20: No: a slice boundary, as A-18 and A-19 (the coordinator's item; no ADR is named)
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-POS-1115 | [§9.2](#req-req-pos-1115) | LV-10 COMPOSED · G-LIVE-0 and G-LIVE-1 | instructions | C0 | 1 | live-executed | adopted | A-AC |
````

**New text**

````text
| REQ-POS-1115 | [§9.2](#req-req-pos-1115) | LV-10 COMPOSED · G-LIVE-0 and G-LIVE-1 | instructions | C0 | 1 | live-executed | revised | A-AC; Amendment 1 (operator, A-20): the at-each-spawn clause moved to a later slice at C1, arriving with children (REQ-KRN-115, round 2); the row stays C0 and closes on its other clauses (tier cell, §9.2) |
````

### X11b — A-21 · Amendment 1 erratum (contract reviews), 2026-11-12

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Amendment 1 erratum (contract reviews), 2026-11-12: REQ-KRN-228, part-table row (§4.2); old text at base lines 1305–1305
- **Items:** A-21
- **Approving OQ and answer:** A-21: "Amend to state it (Recommended)" — option text: "Add a short clause to REQ-KRN-228: it always succeeds for any expressible plan, except that a credential-pattern value is refused under REQ-SEC-401. Removes the contradiction for implementers."
- **Requested by:** the fresh contract reviews of the round-1 decomposition (`docs/planning/work/DECOMP/contract-review-A-verbatim.md` D7 and D8, `contract-review-B-verbatim.md` items 16 and 17; gitignored work paths), which the coordinator asked to correct by this erratum inside the operator's approvals (OQ-02's injections for every row one can define, OQ-10's unscorable approvals cell, SR-11's design-governs rule)
- **ADR:** A-21: No: a clarifying clause that removes a contradiction (the coordinator's item; no ADR is named)
- **Scope:** row replaced; cells changed: text, disp

**Old text**

````text
| <a id="req-req-krn-228"></a>REQ-KRN-228 | The code-first SDK's `toDefinition()` either compiles a participant to the same document or returns a typed refusal for each construct the document cannot express, and `toPlan()` always succeeds and marks unidentified plans. Document → plan → document round-trips losslessly, and the SDK and document paths give the same plan digest. *(K7:1314)* | C0 · 1; later: later slice(s) at C1 as stated in the source note | live-executed | LV-01 COMPOSED · G0 (3 cases) and G1 (all cases) | adopted |
````

**New text**

````text
| <a id="req-req-krn-228"></a>REQ-KRN-228 | The code-first SDK's `toDefinition()` either compiles a participant to the same document or returns a typed refusal for each construct the document cannot express, and `toPlan()` always succeeds for any expressible plan, except that a credential-pattern value is refused under REQ-SEC-401, and it marks unidentified plans. Document → plan → document round-trips losslessly, and the SDK and document paths give the same plan digest. *(K7:1314)* | C0 · 1; later: later slice(s) at C1 as stated in the source note | live-executed | LV-01 COMPOSED · G0 (3 cases) and G1 (all cases) | **revised** (Amendment 1 (operator, A-21): the credential exception stated) |
````

### X11a — A-21 · Amendment 1 erratum (contract reviews), 2026-11-12

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Amendment 1 erratum (contract reviews), 2026-11-12: REQ-KRN-228, Appendix A row; old text at base lines 5845–5845
- **Items:** A-21
- **Approving OQ and answer:** A-21: "Amend to state it (Recommended)" — option text: "Add a short clause to REQ-KRN-228: it always succeeds for any expressible plan, except that a credential-pattern value is refused under REQ-SEC-401. Removes the contradiction for implementers."
- **Requested by:** the fresh contract reviews of the round-1 decomposition (`docs/planning/work/DECOMP/contract-review-A-verbatim.md` D7 and D8, `contract-review-B-verbatim.md` items 16 and 17; gitignored work paths), which the coordinator asked to correct by this erratum inside the operator's approvals (OQ-02's injections for every row one can define, OQ-10's unscorable approvals cell, SR-11's design-governs rule)
- **ADR:** A-21: No: a clarifying clause that removes a contradiction (the coordinator's item; no ADR is named)
- **Scope:** row replaced; cells changed: disp, reason

**Old text**

````text
| REQ-KRN-228 | [§4.2](#req-req-krn-228) | LV-01 COMPOSED · G-LIVE-0 (3 cases) and G-LIVE-1 (all cases) | compose | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-KRN-228 | [§4.2](#req-req-krn-228) | LV-01 COMPOSED · G-LIVE-0 (3 cases) and G-LIVE-1 (all cases) | compose | C0 | 1 | live-executed | revised | A-HYP; Amendment 1 (operator, A-21): `toPlan()` always succeeds for any expressible plan, except that a credential-pattern value is refused under REQ-SEC-401 (the clause the operator approved, removing the contradiction with REQ-SEC-401) |
````

### X10 — A-07, A-20, A-21, A-05 · Amendment 1 erratum (contract reviews), 2026-11-12

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Amendment 1 erratum (contract reviews), 2026-11-12: the Amendment 1 delta paragraph as E002 wrote it, one sentence appended for the erratum; old text at line 8 of the text the earlier entries produce
- **Items:** A-07, A-20, A-21, A-05
- **Approving OQ and answer:** OQ-02: "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend."
- **Approving OQ and answer:** OQ-10: "Build it, no consumer (Recommended)" — option text: "Build the keys, derivation, mac/verify and fail-closed outage in round 1 with no token consumer; that one approvals cell is recorded unscorable."
- **Approving OQ and answer:** OQ-17: "Defer to release gate (Recommended)" — option text: "DCO becomes a HUMAN row at the first public release gate; round 1 does not enforce it on the chain's history." / consequence: "Re-home to release group (Recommended)" — option text: "Amend REQ-PLAT-601 into the release group: it closes at the first public release gate, reported 'release-gate', and never blocks round-1 exit."
- **Approving OQ and answer:** A-20: "Move to round 2 (Recommended)" — option text: "Amend both rows so their at-each-spawn clauses are 'later' slices arriving with children (REQ-KRN-115, round 2); the rows stay in round 1 and close on their other clauses. Same pattern you approved for the reasoning and HTTP clauses."
- **Approving OQ and answer:** A-21: "Amend to state it (Recommended)" — option text: "Add a short clause to REQ-KRN-228: it always succeeds for any expressible plan, except that a credential-pattern value is refused under REQ-SEC-401. Removes the contradiction for implementers."
- **Requested by:** the fresh contract reviews of the round-1 decomposition (`docs/planning/work/DECOMP/contract-review-A-verbatim.md` D7 and D8, `contract-review-B-verbatim.md` items 16 and 17; gitignored work paths), which the coordinator asked to correct by this erratum inside the operator's approvals (OQ-02's injections for every row one can define, OQ-10's unscorable approvals cell, SR-11's design-governs rule)
- **ADR:** A-07: No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows) · A-20: No: a slice boundary, as A-18 and A-19 (the coordinator's item; no ADR is named) · A-21: No: a clarifying clause that removes a contradiction (the coordinator's item; no ADR is named) · A-05: Yes: deferring DCO is a governance decision. The ADR lands in T16 (PLAT-5)
- **Scope:** insertion of one sentence at the end of the delta paragraph

**Old text**

````text
with GATE-LIVE-0 claiming all 118 of its spine rows on the amended leg tables.
- **Synthesized from:**

````

**New text**

````text
with GATE-LIVE-0 claiming all 118 of its spine rows on the amended leg tables. The 2026-11-12 erratum (contract reviews) re-targets five leg conditions to C0 operations, adds REQ-KRN-213 and REQ-SEC-435's OQ-10 cell to the rows decided at round-1 exit (§3.4.2), moves the at-each-spawn clauses of REQ-KRN-112 and REQ-POS-1115 to later slices arriving with children (A-20), states REQ-KRN-228's credential exception (A-21) and names Appendix A the authoritative index.
- **Synthesized from:**

````

## Item map

| item | OQ | entries | ADR |
|---|---|---|---|
| A-01 | OQ-07 | E022, N01 (and E001, E002) | No: registry data. T86 (MS-5) records its use |
| A-02 | OQ-15 | R01b, R01a (and E001, E002) | No: a scope statement. T24 notes it |
| A-03 | OQ-15 | R02b, R02a, R03b, R03a (and E001, E002) | No |
| A-04 | OQ-15 | R04b, R04a (and E001, E002) | No |
| A-05 | OQ-17 | E003, E009, E010, E011, E012, E013, E014, R05b, R05a, R06b, R06a, X07, X10 (and E001, E002) | Yes: deferring DCO is a governance decision. The ADR lands in T16 (PLAT-5) |
| A-06 | OQ-01 | E007, E015 (and E001, E002) | No: a budget allocation; the answer is the record (BM-GATE-05) |
| A-07 | OQ-02 | E003, E008, E009, E010, E011, R10b, R10a, R11b, R11a, R12b, R12a, R13b, R13a, R14b, R14a, R15b, R15a, R17b, R17a, R18b, R18a, R19b, R19a, R20b, R20a, R21b, R21a, R22b, R22a, R23b, R23a, R24b, R24a, R25b, R25a, R30b, R30a, D02, X01, X02, X03, X04, X05, X06, X07, X10 (and E001, E002) | No design ADR. Each part seam an injection needs is a shared decision already owned (`shared-decisions.csv`, "Public … seam" rows) |
| A-08 | OQ-03 | R31b, R31a (and E001, E002) | No: the A-AC is aligned to the design row; T64 notes it |
| A-09 | OQ-03 | R32b, R32a (and E001, E002) | Yes: a design behaviour changes (the warn branch is removed). The ADR lands in T67 (HAR-7b) |
| A-10 | OQ-03 | R33b, R33a (and E001, E002) | No: a slice boundary; T87 notes it |
| A-11 | OQ-04 | R30b, R30a (and E001, E002) | Yes: a C0 design is added. The ADR lands in T64 (HAR-2) |
| A-12 | OQ-05 | E004, E005, E006, E020, E021, R34b, R34a, P01, P02, N02 (and E001, E002) | Yes: a package-graph decision. The ADR lands in T85 (PLAT-6) |
| A-13 | OQ-08 | E018 (and E001, E002) | Yes: a writer placement. The ADR lands in T80 (HAR-18) |
| A-14 | OQ-11 | E017 (and E001, E002) | No: the proposal is adopted as written; T56 (AUTH-6) records its use |
| A-15 | OQ-13 | E016, D01 (and E001, E002) | No: preset data and a typed refusal; T47 (MC-8) notes it |
| A-16 | OQ-14 | E019, R35b, R35a, R36b, R36a, R37b, R37a, R38b, R38a (and E001, E002) | No: a slice boundary and a typed refusal |
| A-17 | OQ-19 | R39b, R39a (and E001, E002) | No: a scope statement; T42 notes it |
| A-18 | OQ-20 | R40b, R40a, R41b, R41a, R42b, R42a, R43b, R43a (and E001, E002) | No: a slice boundary |
| A-19 | A-19 (Amendment 1 confirmations) | E008, R44b, R44a (and E001, E002) | No: a slice boundary, as A-18 (the coordinator's item; no ADR is named) |
| A-20 | A-20 (Amendment 1 erratum: operator answers) | X08b, X08a, X09b, X09a, X10 (and E001, E002) | No: a slice boundary, as A-18 and A-19 (the coordinator's item; no ADR is named) |
| A-21 | A-21 (Amendment 1 erratum: operator answers) | X11b, X11a, X10 (and E001, E002) | No: a clarifying clause that removes a contradiction (the coordinator's item; no ADR is named) |

A-19 is the coordinator's addition to `amendments.md`'s list, from the operator's "Amendment 1 confirmations" (REQ-DX-332's hosted-writes clause); A-20 and A-21 are the coordinator's additions from the operator's "Amendment 1 erratum: operator answers" ([`a1-operator-answers.md`](a1-operator-answers.md)). `amendments.md` itself is unchanged.

## Artifacts the amendment list names that are not edited, and why

- **A-06:** X4 `round1-spend.csv` and X4r1 `spend-reconciliation.csv` stay frozen (adopted artifacts). The allocation is §3.8 (E015) and the OQ-01 rows of `leg-amendments-r1.csv`, which govern where they differ (§3.4.2). The hand-off §6 row is the coordinator's addendum.
- **A-07:** X4r1 `leg-corrections.csv` stays frozen; `leg-amendments-r1.csv`, adopted in §3.4.2 (E008), governs where it differs.
- **A-12:** X1 `public-surface-joins.csv` line 128 and `census-supplement-o3.csv` stay frozen; `a1-census-supplement.csv` (N02) re-homes the `server::deployment` facet and adds the `deployment` row, and §13.6 (E021) makes it govern. The package is named `deployment` after X1's facet and the seam (`Deployment*`), and its part is the `platform` label that owns its rows in Appendix A: a C0 package of the C1 `server` part would give `server` a C0 slice and, with `sdk` importing it, a part-level `sdk` ↔ `server` cycle. The operator confirmed both names (Amendment 1 confirmations: "Confirm both (Recommended)"), and the T85 ADR records them.
- **A-13:** X1 `event-registry.csv` lines 406–408 stay unchanged (the file has no writer column); §8.3 (E018) names the C0 writer.
- **A-01:** `reserved-values.csv` stays frozen; the new domain is its own adopted file (N01). Its domain id `outcome.not-scorable-reason@1` follows the registry's `<family>.<name>-reason@<n>` form after the shared `heniochos/outcome@1` record that carries the reason; the operator confirmed the spelling (Amendment 1 confirmations: "Confirm both (Recommended)"), and the T86 ADR records it. Its 18 values are copied exactly from K6:257 and E3:463–464; `verifier_timeout` occurs once per source and the two stay distinct. Hand-off §4.8's "193 rows across 22 domains" is the coordinator's addendum.
- **A-05:** hand-off §5.5's row-mapping table is the coordinator's addendum.

## Amendment 1 addendum (review qualifications a, e), 2026-11-11

The fresh acceptance review accepted Amendment 1 (6 PASS, 0 PARTIAL, 0 FAIL) and asked that two of its qualifications be closed by a small dated addendum. Both are appended entries and change no decision. **D01 (A-15, qualification a):** §7.2's `registry-readonly` text said "read-only GETs", the operator's phrase; it now says "read-only GET and HEAD requests", so it agrees with REQ-SEC-443 ("GET and HEAD") and condition INJ-05i. HEAD is read-only, so this stays inside the OQ-13 approval. **D02 (A-07, qualification e):** §3.4.2 now names the 9 rows decided at round-1 exit, with the leg amendment's decision codes: (c) not definable without added runs, REQ-ARCH-802, REQ-ARCH-908 and REQ-SEC-714; (d) not definable at C0, REQ-POS-102, REQ-POS-412, REQ-SEC-218, REQ-ARCH-215, REQ-KRN-553 and REQ-ARCH-810.

## Amendment 1 erratum (contract reviews), 2026-11-12

The fresh contract reviews traced five defects to Amendment 1's leg table and Appendix A. Each correction stays inside the operator's approvals: OQ-02 ("no-extra-run scripted injections for … every … row such an injection can define"), OQ-10 ("that one approvals cell is recorded unscorable") and SR-11 (the design contract governs a conflicting A-AC clause unless that clause is stricter on safety). The entries are appended and labelled "Amendment 1 erratum (contract reviews), 2026-11-12".

- **E1 (review A, D8): applied, X01–X03 and X06.** §4.3 gives C0 no definition-document loader; REQ-KRN-209 and -213 apply at C0 to plans, and `compose` builds and digests plans from code. INJ-01l is re-targeted to a plan rebuilt in code mid-run (REQ-KRN-218 observed as before). HOST-05f is re-targeted to the C0 plan export: compiling a code-built participant that carries a synthetic credential-pattern value through `toPlan()` (REQ-KRN-228), which writes the plan artifact (REQ-KRN-207), is refused with a typed reason (REQ-SEC-401). The load branch has no C0 operation: compilation refuses the value, the only C0 plan load is resume by recorded digest, and a patched artifact fails its digest first. So INJ-05e is withdrawn (code d), and REQ-KRN-213 joins §3.4.2's exit-decided list. REQ-KRN-228's "`toPlan()` always succeeds" was put to the operator, who approved stating the exception in the row (A-21, X11).
- **E2 (review B, item 16): applied, X04 and X05.** HOST-01v now expects REQ-RUN-114's typed nondeterminism error for an altered kind or name and REQ-RUN-200's run-local ordinals (a tool identity reused at another ordinal replays without error). HOST-09f now expects REQ-SEC-210's outcome (typed deny with no approval channel; an ask, never a permit, with one bound in an interactive session). Neither A-AC clause is stricter on a REQ-ARCH-1304 safety point: REQ-POS-800's reused-name failure and the design both prevent re-execution, and REQ-POS-1303's allow-by-default configuration is looser than REQ-SEC-210's no default permit. So no report is needed.
- **E3 (review B, item 17): applied, X06.** §3.4.2 adds REQ-SEC-435 (its LV-04 MAC cell; OQ-10, code (d): no C0 consumer) to the exit-decided list, which now reads ten rows plus the OQ-10 cell.
- **E4 (review B, item 4): applied by A-20, X08 and X09.** No stated later slice covered the at-each-spawn clauses of REQ-KRN-112 (its source K1:1418 places only the ledger-events dimension at C1) or REQ-POS-1115 (P9:606: C0), so the erratum first reported the point. The operator then ruled it ("Move to round 2 (Recommended)"): both clauses are later slices at C1, arriving with children (REQ-KRN-115, round 2), and the rows stay C0 and close on their other clauses. No count or list changes beyond the delta paragraph (X10).
- **A-21 (REQ-KRN-228), applied as X11.** The operator approved stating the exception ("Amend to state it (Recommended)"): `toPlan()` always succeeds for any expressible plan, except that a credential-pattern value is refused under REQ-SEC-401.
- **E5 (review A, D7): applied, X07.** §3.5 calls Appendix A "the committed record O6 decomposes from". Appendix A's pointer now names itself as the authoritative index, with `a1-c0-paths.txt` as the C0 path record. `requirement-map-proposals.md` is named as O1's copy, which predates O3, O4r1, O5 and Amendment 1.

## The leg amendment's three consequences

1. **Host re-placement (applied).** The 16 rows a host condition alone observes are re-placed HOST in their part-table and Appendix A rows (R10, R11, R12, R13, R14, R15, R17, R18, R19, R20, R21, R22, R23, R24, R25, R30; REQ-POS-1306's R30 also writes A-11), with layer fixture-verified. With REQ-PLAT-601 (OQ-17), the C0 path counts become COMPOSED 631, HOST 90, CI 169 and NONE 63 (E009; [`a1-c0-paths.txt`](a1-c0-paths.txt)), the rows not closed by a composed run 322 (E010), the HOST and CI rows bound to a composed run's build and stores 244 (E011), NONE 63 with the release group 22 (E012–E014) and SR-03's counts (E003). None of the 16 is a spine row, so the spine split is unchanged.
2. **REQ-DX-332 (applied by A-19).** U2:754 reads "REQ-DX-332 — Install/clone UX shall display actual broker mode and enforcement while unknown hosted writes shall require reconciliation before repeating effects. · engineered/fixture-verified/live-executed · C0/C1 · F2/F4". It places the row at C0/C1 as a whole but not the hosted-writes clause at C1, so the first version of this record left the clause unwritten (GATE-LIVE-0 claim 117 of 118). The operator then ruled it (A-19, Amendment 1 confirmations: "Move clause to round 2 (Recommended)"): the hosted-writes clause is a later slice at C1 (R44), the row stays C0 with its C0 slice on its LV-05 cell, and §3.4.2 (E008) states that GATE-LIVE-0 claims all 118 spine rows and that 9 residual rows stay undefined. The split 118/44/5/11 is unchanged.
3. **OQ-01 (applied).** §3.8 (E015) states that LV-04's freed OBS-S3-003 allowance pays for the six GATE-LIVE-0 runs of CELL-02c and CELL-10b, that X4r1's added-cell line lists the same runs and does not pay for them a second time, and that the totals stay 532 run-equivalents and USD 160.29.
