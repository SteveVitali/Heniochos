# O5 — Ratification record: revision record

**Stream:** O · **Kind:** gate (operator ratification; bookkeeping part)
**Researched:** 2026-11-11
**Author:** O5 unit worker, Claude Code general-purpose subagent (explicit opus/xhigh, verified by the coordinator before START)
**Ledger rows covered:** O5
**Allocated REQ range:** none (O5 emits no requirement)
**Pins:** base spec `docs/2_canonical_spec.md` SHA256 `0bc8bee0e99b66b96c7e74c163a41f8ec77222a7cb03102b2239118aed071f7b` (the spec ratified by Q-23, after O4r1); repository HEAD ae9d75c, the coordinator dispatch commit on top of 6055cc9, which changes no spec, findings or obligations row. Outputs and inputs with digests are in [`o5-final-manifest.json`](o5-final-manifest.json).
**Confidence overall:** high: every edit is an insertion replayed byte for byte, and an independent word-level diff confirms that nothing else changed.

Generated 2026-11-11T14:32:17Z by `O5_STAMP=2026-11-11T14:32:17Z node docs/planning/work/O5/gen/apply.mjs` (repository root) from the base above (kept byte-identical at `docs/planning/work/O5/base-spec.md`) and the edit list `docs/planning/work/O5/gen/edits.mjs`. It applies only the ratification record that Q-23's 2026-11-11 addendum names, with the rulings Q-63 to Q-74 as recorded in [`DECISIONS.md`](../planning/DECISIONS.md), and makes no decision of its own.

- **Result:** `docs/2_canonical_spec.md`, SHA256 `778aeb29d5bc3da29f19dc82ef2b729029a5a2edb463cf0d8b2b2490062ee972`.
- **Edits:** 14, applied in the order below, all to the spec: 2 in the front matter (Status and the O5 delta sentence), 1 new subsection (§0.5), 10 in Appendix B.4 and 1 in §16.2.
- **Rule:** every old text occurs exactly once in the base and once at the moment it is applied, and no two old texts overlap. Every edit is an insertion: its new text is its old text with one span added, so no character of the base is removed. Replaying the entries in order onto the base reproduces the result byte for byte (`docs/planning/work/O5/gen/check-replay.mjs`, which parses this record). Independently of that replay, `docs/planning/work/O5/gen/scope.mjs` diffs the base against the result by line and then by word, from the two files only, and fails on any deleted word, any change outside the five Part A locations it derives from the base's own headings, or any changed requirement or Appendix A row ([`o5-scope.txt`](o5-scope.txt)).
- **Unchanged:** no requirement row, Appendix A row, count, tier or other text. Because no requirement changes, there are no requirement-map proposals.
- **Placement of §0.5.** The dispatch places the new subsection "at the end of §0, after §0.3". §0.4, the table of contents, is the last subsection of §0 in the base, so §0.5 follows it and precedes the §1 heading; that is both the end of §0 and after §0.3. The table of contents lists only top-level sections and appendices, so it needs no new entry.
- **Option letters.** Each *Ruled* line gives the option letter as presented in this spec's B.4 row and in the O5 ratification packet (`docs/planning/reviews/2026-11-11_O5_ratification_packet.md`); each DECISIONS interpretation names the same letter (Q-63 to Q-67), and Q-23's and Q-74's letters are the packet's items 13 (A, Ratify) and 12 (A, carry all four).
- **Format:** each entry gives the file, the locator, the ruling, the reason, its stated scope, the old text and the new text. The texts sit between four-backtick fences, and neither contains one.
- **Companion outputs:** [`o5-scope.txt`](o5-scope.txt), [`o5-register-proposals.md`](o5-register-proposals.md), [`o5-outline-trace-proposals.csv`](o5-outline-trace-proposals.csv), [`o5-checks.txt`](o5-checks.txt) and [`o5-final-manifest.json`](o5-final-manifest.json).

## Revisions

### R01 — FM-status

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Front matter, Status (base line 3): the canonical status and its date put first; the earlier status kept as history; old text at base line 3
- **Ruling:** Q-23
- **Reason:** dispatch Part A item 1 (Status)
- **Scope:** insertion only, inside the line after `- **Status:** `; removes no word of the base

**Old text**

````text
- **Status:** Draft for operator review · 2026-11-10 · 
````

**New text**

````text
- **Status:** canonical, ratified by the operator on 2026-11-11 (Q-23), with Q-63 to Q-74 resolved ([§0.5](#s0-5)); the ratification record is [`o5-ratification-record.md`](2_canonical_spec_artifacts/o5-ratification-record.md). **Earlier status, kept as history:** Draft for operator review · 2026-11-10 · 
````

### R02 — FM-delta

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Front matter, a new O5 ratification delta bullet before "Synthesized from" (base line 7); old text at base line 7
- **Ruling:** Q-23
- **Reason:** dispatch Part A item 1 (one Delta sentence for O5)
- **Scope:** insertion only, before the anchor; removes no word of the base

**Old text**

````text
- **Synthesized from:**
````

**New text**

````text
- **O5 ratification delta, one sentence (2026-11-11):** The operator ratified this specification as it stood at SHA256 `0bc8bee0e99b66b96c7e74c163a41f8ec77222a7cb03102b2239118aed071f7b`, together with rulings Q-63 to Q-74 (Q-23), and O5 adds only the ratification record (this Status, the rulings table in [§0.5](#s0-5), the *Ruled* and *Noted at O5* marks in [Appendix B.4](#appx-b4) and the confirmation line in [§16.2](#s16-2)), recorded in [`o5-ratification-record.md`](2_canonical_spec_artifacts/o5-ratification-record.md), with no requirement row, Appendix A row, count or tier changed.
- **Synthesized from:**
````

### R03 — S0-5

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §0, a new subsection §0.5 "Ratification rulings (O5)" with anchor `s0-5`, at the end of §0 (after §0.3 and the §0.4 table of contents, which lists only top-level sections), before the §1 heading (base line 306); old text at base line 306
- **Ruling:** Q-23, Q-63 to Q-74
- **Reason:** dispatch Part A item 2
- **Scope:** insertion only, before the anchor; removes no word of the base

**Old text**

````text
## 1. Product definition, positioning and scope
````

**New text**

````text
### 0.5 Ratification rulings (O5)

<a id="s0-5"></a>
The operator resolved the rulings Q-63 to Q-74 on 2026-11-11 and then ratified this specification the same day (Q-23). **Precedence:** wherever this specification calls one of these rows open, pending, proposed or awaiting the operator, the ruling in this table governs. Each ruling's full record (the question as presented, the selected option, its interpretation and its consequences) is in [`DECISIONS.md`](planning/DECISIONS.md) under the heading of its id; the table paraphrases it. Applying this table changes no requirement row, Appendix A row, count or tier.

| Ruling | Decision (paraphrased from DECISIONS) | What it governs | Full record |
|---|---|---|---|
| Q-23 | Ratify: the specification at SHA256 `0bc8bee0e99b66b96c7e74c163a41f8ec77222a7cb03102b2239118aed071f7b`, together with Q-63 to Q-74, becomes canonical once this ratification record is applied and verified; the canonical identity is the post-record hash, which O6 pins | the Status line (front matter); B.4's Q-23 row; this table's precedence | [DECISIONS](planning/DECISIONS.md), Q-23 2026-11-11 addendum |
| Q-63 | Confirm (B.4 O1-Q1 option (A)): the 62 C0 rows no run can observe stay in C0, closing at their own layer and listed as not live-verified, consistent with Q-19 and Q-56 | B.4 O1-Q1; SR-03; REQ-SCOPE-300; [§3.6](#s3-6); O4 readiness item 3 stands as passed on this reading | [DECISIONS](planning/DECISIONS.md), Q-63 |
| Q-64 | Confirm 953 (B.4 O1-Q4 option (A)): round 1 is one round of the 953 C0 requirements, and the decomposition prompt states 953 | B.4 O1-Q4; SR-19; [§3.2](#s3-2); O6's round-1 manifest statement | [DECISIONS](planning/DECISIONS.md), Q-64 |
| Q-65 | Keep one round (B.4 O2-Q4 option (B)): Q-56's fallback stays armed on decompose-spec's own ticket count, the restated rows co-locate with their twins, and 1a stays defined as the GATE-LIVE-0 closure if the fallback fires | B.4 O2-Q4; SR-02; REQ-ARCH-1201's 1a definition; O6's round-1 shape | [DECISIONS](planning/DECISIONS.md), Q-65 |
| Q-66 | No, keep three jobs (B.4 O2-Q7b option (A)): no Linux development environment is added; if all three Q-58 runner jobs fail, Linux stays an unclaimed tier and its rows carry to the next Linux leg; Q-58 is unchanged | B.4 O2-Q7b; [§3.7](#s3-7); the Linux claim; OBS-S1r1-001 and OBS-X4r1-001 | [DECISIONS](planning/DECISIONS.md), Q-66 |
| Q-67 | E2B templates (B.4 O2-Q7a option (A)): C1 imported Harbor cases run on E2B templates built from the imported images, inside the one C1 remote backend (Q22-8 A), under the existing account; the Docker hold is unchanged, and each paid E2B leg still needs its own approval under Q-17 and the C1 cap | B.4 O2-Q7a; OBS-E3-001; REQ-EVAL-310 and REQ-EVAL-317's live layer; R-18 | [DECISIONS](planning/DECISIONS.md), Q-67 |
| Q-68 | Confirm all: Q-1 to Q-15 are final as stated in §16.2, with the T1–T10 marks as recorded; Q-15 keeps OBS-L4-002 open (Q-74); this is the final-confirmation part of Q-23 | [§16.2](#s16-2); [§16.1](#s16-1); B.4's Q-23 row (final confirmation of Q-1 to Q-15) | [DECISIONS](planning/DECISIONS.md), Q-68 |
| Q-69 | Confirm all: the seven §1.5 landscape non-goals stand as non-goals of spec 1, each with its re-check trigger | [§1.5](#s1-5); REQ-POS-1403; OL-050, OL-104 and OL-106 to OL-110 (trace status de-scoped by operator ruling); FND-O4-008 | [DECISIONS](planning/DECISIONS.md), Q-69 |
| Q-70 | Ruling plus first principles: the eight prior-program-derived requirements keep their existing operator-ruling and first-principles backing, with no new reads, and no prior-program pin is cited as public evidence | REQ-SCOPE-300, -301, -302, -311, -315, -316, -317 and -321; OBS-004; FND-O4-011 | [DECISIONS](planning/DECISIONS.md), Q-70 |
| Q-71 | Close as moot: OBS-007 closes with no evidence claimed, because no spec claim depends on the local-only inputs; no local-only file is hashed again, and no superseding register row is written | OBS-007; FND-O4-014's local-input item | [DECISIONS](planning/DECISIONS.md), Q-71 |
| Q-72 | Re-run now: the coordinator re-ran the dated landscape delta before Q-23 and recorded its stamp and dispositions; every moved row is no impact on ratification ([2026-11-11 delta](planning/reviews/2026-11-11_O5_landscape_delta.md)) | REQ-SCOPE-207's delta immediately before ratification; FND-O4-012 | [DECISIONS](planning/DECISIONS.md), Q-72 |
| Q-73 | Addendum plus historical: one dated landscape addendum notes the new homes of the archived pydantic-ai-harness and Strands TS repositories, keeping the original text, and the brief's two pre-planning details are confirmed as historical | FND-A2-002; FND-O4-015; the [landscape survey](0_landscape_and_scope.md)'s 2026-11-11 addendum | [DECISIONS](planning/DECISIONS.md), Q-73 |
| Q-74 | Carry to release gate: OBS-L4-002, OBS-L4-003, OBS-L6-003 and the publication-time purge decision stay open, blocking only the first public release and not the build; O6 states them as release-gate HUMAN rows; nothing is published | B.4's carried operator rows; B.4's purge item (Q-60, Q-62; FND-O4-014); the §16.2 Q-15 row (OBS-L4-002) | [DECISIONS](planning/DECISIONS.md), Q-74 |

## 1. Product definition, positioning and scope
````

### R04 — B4-O1-Q1

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Appendix B.4, O1-Q1 row: a *Ruled* line after its *Blocks* line; old text at base line 7527
- **Ruling:** Q-63
- **Reason:** dispatch Part A item 3
- **Scope:** insertion only, after the anchor; removes no word of the base

**Old text**

````text
  - *Blocks:* O4 item 3; O6's round-1 exit criteria.
````

**New text**

````text
  - *Blocks:* O4 item 3; O6's round-1 exit criteria.
  - *Ruled:* Q-63 (A) on 2026-11-11.
````

### R05 — B4-O1-Q4

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Appendix B.4, O1-Q4 row: a *Ruled* line after its *Blocks* line; old text at base line 7537
- **Ruling:** Q-64
- **Reason:** dispatch Part A item 3
- **Scope:** insertion only, after the anchor; removes no word of the base

**Old text**

````text
  - *Blocks:* O6's round-1 manifest statement.
````

**New text**

````text
  - *Blocks:* O6's round-1 manifest statement.
  - *Ruled:* Q-64 (A) on 2026-11-11.
````

### R06 — B4-O2-Q4

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Appendix B.4, O2-Q4 row: a *Ruled* line after its *Blocks* line; old text at base line 7544
- **Ruling:** Q-65
- **Reason:** dispatch Part A item 3
- **Scope:** insertion only, after the anchor; removes no word of the base

**Old text**

````text
  - *Blocks:* O6's round-1 shape; REQ-ARCH-1201's 1a definition.
````

**New text**

````text
  - *Blocks:* O6's round-1 shape; REQ-ARCH-1201's 1a definition.
  - *Ruled:* Q-65 (B) on 2026-11-11.
````

### R07 — B4-O2-Q7a

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Appendix B.4, O2-Q7a row: a *Ruled* line after its *Blocks* line; old text at base line 7552
- **Ruling:** Q-67
- **Reason:** dispatch Part A item 3
- **Scope:** insertion only, after the anchor; removes no word of the base

**Old text**

````text
  - *Blocks:* OBS-E3-001; REQ-EVAL-310 and -317's live layer; R-18.
````

**New text**

````text
  - *Blocks:* OBS-E3-001; REQ-EVAL-310 and -317's live layer; R-18.
  - *Ruled:* Q-67 (A) on 2026-11-11.
````

### R08 — B4-O2-Q7b

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Appendix B.4, O2-Q7b row: a *Ruled* line after its *Blocks* line; old text at base line 7559
- **Ruling:** Q-66
- **Reason:** dispatch Part A item 3
- **Scope:** insertion only, after the anchor; removes no word of the base

**Old text**

````text
  - *Blocks:* the Linux claim; OBS-S1r1-001 and OBS-X4r1-001.
````

**New text**

````text
  - *Blocks:* the Linux claim; OBS-S1r1-001 and OBS-X4r1-001.
  - *Ruled:* Q-66 (A) on 2026-11-11.
````

### R09 — B4-info-keychain

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Appendix B.4, information item on the macOS file-based login keychain (FND-O2-074): a *Noted at O5* line; old text at base line 7560
- **Ruling:** Q-23 (information item; no decision asked)
- **Reason:** dispatch Part A item 3 (information items noted at O5)
- **Scope:** insertion only, after the anchor; removes no word of the base

**Old text**

````text
C0 custody is therefore `kek-file` only (REQ-SEC-433 as revised).
````

**New text**

````text
C0 custody is therefore `kek-file` only (REQ-SEC-433 as revised).
  - *Noted at O5* (2026-11-11).
````

### R10 — B4-info-overlap

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Appendix B.4, information item on the overlap matrix (FND-O2-113, FND-P12-012): a *Noted at O5* line; old text at base line 7561
- **Ruling:** Q-23 (information item; no decision asked)
- **Reason:** dispatch Part A item 3 (information items noted at O5)
- **Scope:** insertion only, after the anchor; removes no word of the base

**Old text**

````text
O6 re-derives it at build round 2's release-fact reads, before the four-leg demonstration (T8's acceptance evidence).
````

**New text**

````text
O6 re-derives it at build round 2's release-fact reads, before the four-leg demonstration (T8's acceptance evidence).
  - *Noted at O5* (2026-11-11).
````

### R11 — B4-info-digests

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Appendix B.4, information item on digests of other local-only files and the term-list prefixes (FND-O3-001, FND-O4-014): a *Noted at O5* line with the Q-74 ruling on the purge decision it names; old text at base line 7562
- **Ruling:** Q-74
- **Reason:** dispatch Part A item 3 (information items noted at O5; the purge decision is a carried operator row under Q-74)
- **Scope:** insertion only, after the anchor; removes no word of the base

**Old text**

````text
exempts these three until that decision, which is the operator's at O5.
````

**New text**

````text
exempts these three until that decision, which is the operator's at O5.
  - *Noted at O5* (2026-11-11). *Ruled:* Q-74 (A) on 2026-11-11 for the publication-time purge decision: carried open to the first public release gate.
````

### R12 — B4-Q-23

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Appendix B.4, Q-23 row: a *Ruled* line; old text at base line 7563
- **Ruling:** Q-23, Q-68
- **Reason:** dispatch Part A item 3
- **Scope:** insertion only, after the anchor; removes no word of the base

**Old text**

````text
It is presented after the O4 readiness audit; P12r1's results are folded (Q-59; O3 fold phase). Ratification is never inferred from row completion.
````

**New text**

````text
It is presented after the O4 readiness audit; P12r1's results are folded (Q-59; O3 fold phase). Ratification is never inferred from row completion.
  - *Ruled:* Q-23 (A) on 2026-11-11; the final confirmation of Q-1 to Q-15 is ruled by Q-68 (confirm all) on the same date.
````

### R13 — B4-carried

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Appendix B.4, "Operator rows carried for O5": a *Ruled* line after its last item; old text at base line 7571
- **Ruling:** Q-74
- **Reason:** dispatch Part A item 3 (the carried operator rows, Q-74)
- **Scope:** insertion only, after the anchor; removes no word of the base

**Old text**

````text
  - the round-2 pilot budget figure and round-2 live budget, both O6's to present.
````

**New text**

````text
  - the round-2 pilot budget figure and round-2 live budget, both O6's to present.
  - *Ruled:* Q-74 (A) on 2026-11-11 for OBS-L4-002, OBS-L4-003 and OBS-L6-003: carried open to the first public release gate, as release-gate HUMAN rows that O6 states. Q-23 is ruled above. The two round-2 budget items are not ruled at O5 and stay O6's to present.
````

### R14 — S16-2

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §16.2, one sentence after the table (after the Q-15 row, base line 4936); old text at base line 4936
- **Ruling:** Q-68
- **Reason:** dispatch Part A item 4
- **Scope:** insertion only, after the anchor; removes no word of the base

**Old text**

````text
sent at X5's read; **trademark and common-law review not done** | L4, X5 | yes, with OBS-L4-002 open (outside the read-only boundary) |
````

**New text**

````text
sent at X5's read; **trademark and common-law review not done** | L4, X5 | yes, with OBS-L4-002 open (outside the read-only boundary) |

Confirmed final at O5 (Q-68, 2026-11-11).
````
