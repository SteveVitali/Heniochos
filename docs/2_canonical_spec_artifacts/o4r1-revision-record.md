# O4r1 — Repair the readiness blockers before ratification: revision record

**Stream:** O · **Kind:** synthesis (repair unit)
**Researched:** 2026-11-11
**Author:** O4r1 unit worker, Claude Code general-purpose subagent (explicit opus/xhigh, verified by the coordinator before START)
**Ledger rows covered:** O4r1
**Allocated REQ range:** none (the dispatch allocates no block; O4r1 emits no requirement)
**Pins:** base spec `docs/2_canonical_spec.md` SHA256 `f289b9c31fc9cb9dd6e16a65ddfc1e5a74a52b40286ee94b8ea74881e6b3e9b1` (after O3r1, the spec O4 audited); base `package-graph.csv` SHA256 `2364b0270cf9d8a16dc5e0dfeb6c11b4f9f8ad872c116a1792e126ee82f6a183`; repository HEAD e701809 (the base spec and graph are unchanged since dc73f85, the O4 acceptance commit). Outputs and inputs with digests are in [`o4r1-final-manifest.json`](o4r1-final-manifest.json).
**Confidence overall:** high for the mechanical corrections (every edit is replayed byte for byte, and every count and graph figure is reproduced by a kept script); medium for the semantic judgements in the register and contradiction sweeps, each of which names the anchor read.

Generated 2026-11-11T09:50:44Z by `O4R1_STAMP=2026-11-11T09:50:44Z node docs/planning/work/O4r1/gen/apply.mjs` (repository root) from the bases above and the edit list `docs/planning/work/O4r1/gen/edits.mjs` (with `edits-d.mjs` for the Part D residues and `anchors.mjs` for the anchor lists). It repairs the findings O4 routed to O4r1 (FND-O4-001 to -005, -007, -009, -010 and -014; READINESS_REPORT.md §8 and the findings register; the O4 acceptance qualifications) and changes nothing else.

- **Results:** `docs/2_canonical_spec.md`, SHA256 `0bc8bee0e99b66b96c7e74c163a41f8ec77222a7cb03102b2239118aed071f7b`; `docs/2_canonical_spec_artifacts/package-graph.csv`, SHA256 `3af339234c371a57baf2c8fed6082bbaaccfa72234240f58355317864383fdab`.
- **Edits:** 89, applied in the order below: 83 to the spec and 6 to `package-graph.csv`. By finding: FND-O4-001 9, FND-O4-002 8, FND-O4-003 3, FND-O4-004 6, FND-O4-005 58, FND-O4-007 3, FND-O4-010 1, FND-O4-014 4 (an edit that serves several findings counts once for each).
- **Rule:** every old text occurs exactly once in its base and once at the moment it is replaced, and no two old texts of one file overlap. Replaying the entries in order onto the bases reproduces both results byte for byte (`docs/planning/work/O4r1/gen/check-replay.mjs`, which parses this record). Independently of that replay, `docs/planning/work/O4r1/gen/scope.mjs` diffs each base against its result word by word and fails on any change that lies outside every entry's span or beyond the entry's stated scope.
- **Correction before acceptance (2026-11-11).** The first freeze's entry for base line 911 (then R072) spanned a line break and had an empty new text: it deleted §3.4.1's LV-04 OBS-S3-003 item and corrupted the sentence before it (the O4r1 acceptance review, `docs/planning/work/O4r1/review/`). The snippet builder now stays inside one line, an empty replacement needs a declared deletion (none is declared), and that entry is now an in-line edit of line 911 that changes only the banned form 'arms'.
- **Format:** each entry gives the file, the locator, the finding, the reason, its stated scope, the old text and the new text. The texts sit between four-backtick fences, and neither contains one.
- **Companion outputs:** [`o4r1-graph-check.txt`](o4r1-graph-check.txt), [`o4r1-lint-baseline.csv`](o4r1-lint-baseline.csv), [`o4r1-contradiction-sweep.csv`](o4r1-contradiction-sweep.csv), [`o4r1-register-proposals.md`](o4r1-register-proposals.md), [`o4r1-requirement-map-proposals.md`](o4r1-requirement-map-proposals.md), [`o4r1-outline-trace-proposals.csv`](o4r1-outline-trace-proposals.csv), [`o4r1-checks.txt`](o4r1-checks.txt) and [`o4r1-final-manifest.json`](o4r1-final-manifest.json).

## Revisions

### R001 — FM-status

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Front matter, Status (base line 3): O4r1 note appended
- **Finding:** FND-O4-001, FND-O4-002 (all)
- **Reason:** the Status note the dispatch requires for the O4r1 repair
- **Scope:** insertion only; removes no word of the base, and may add any word of the new text

**Old text**

````text
are corrected in place by recorded revisions only ([`o3r1-revision-record.md`](2_canonical_spec_artifacts/o3r1-revision-record.md)).
````

**New text**

````text
are corrected in place by recorded revisions only ([`o3r1-revision-record.md`](2_canonical_spec_artifacts/o3r1-revision-record.md)). **O4r1 repair** (2026-11-11): O4's readiness audit returned NOT READY on two blockers (FND-O4-001, FND-O4-002). The repair unit O4r1 corrects them, and the findings routed to it, in place by recorded revisions only ([`o4r1-revision-record.md`](2_canonical_spec_artifacts/o4r1-revision-record.md)); its acceptance review re-runs O4's checklist items 4, 5, 8 and 9 before O5.
````

### R002 — FM-delta

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Front matter, a new O4r1 repair delta bullet before "Synthesized from" (base line 6)
- **Finding:** FND-O4-001 to FND-O4-014 (all)
- **Reason:** the Delta note the dispatch requires for the O4r1 repair
- **Scope:** insertion only; removes no word of the base, and may add any word of the new text

**Old text**

````text
- **Synthesized from:**
````

**New text**

````text
- **O4r1 repair delta, one paragraph (2026-11-11):** O4's readiness audit ([`READINESS_REPORT.md`](planning/READINESS_REPORT.md)) returned NOT READY on two blockers, and O4r1 corrects this draft in place by recorded revisions only ([`o4r1-revision-record.md`](2_canonical_spec_artifacts/o4r1-revision-record.md)). The normative implementation graph now places `scheduler`, `fleet` and `shared-state` at C1, as CR-34, §2.2 and §3.9 rule, and carries the satellites `trace-otel` and `engine-client` that invariant 4 names; the package graph and the tier DAG are re-checked over the full edge set ([`o4r1-graph-check.txt`](2_canonical_spec_artifacts/o4r1-graph-check.txt); FND-O4-002, FND-O4-003). Stated counts are recounted from Appendix A: R-01, §3.9, the reserved-id table and the repair-note count (FND-O4-004). The glossary lint's strict banned forms are fixed in 26 requirement rows and in six non-row lines, each edited in place within its line (one each in §3.4, §3.4.1, §8.1, §9.1, §11.2 and §13.5), and the vendor, citing and architectural uses that a substitution would change are recorded with reasons in [`o4r1-lint-baseline.csv`](2_canonical_spec_artifacts/o4r1-lint-baseline.csv) (FND-O4-005). `documents`, `keystore` and `strategies` gain contract-anchor lists built from their existing rows (FND-O4-007). Appendix H's pi row follows REQ-POS-328 as revised (FND-O4-010). REQ-ARCH-1504's LV-11 check extends to prefixes of 8 or more hex characters of the term list's digest only, and Appendix B.4 lists the three pre-Q-60 prefix locations by path and line (FND-O4-014). The reservation note in §0.2 no longer quotes two ids that resolve to no requirement. The contradiction rulings CR-01 to CR-48 and SR-01 to SR-22 are swept across their affected contracts ([`o4r1-contradiction-sweep.csv`](2_canonical_spec_artifacts/o4r1-contradiction-sweep.csv)); each text-only residue is fixed here and each residue that needs a decision is routed to O5. Every stale register row gets a superseding proposal ([`o4r1-register-proposals.md`](2_canonical_spec_artifacts/o4r1-register-proposals.md)). The requirement ids stay at 2,333 and C0 stays at 953.
- **Synthesized from:**
````

### R003 — C-repair-notes

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §0.2 Folded ids (base line 130)
- **Finding:** FND-O4-004
- **Reason:** P12r1 (Q-59) emits no id, so nine repair notes emit none; O4 recounted the inventory (READINESS_REPORT item 2)
- **Scope:** may remove only `Eight`; may add any word of the new text

**Old text**

````text
Eight repair notes emit none: S5r1, U6r1, U6r2 and X1r1–X1r5.
````

**New text**

````text
Nine repair notes emit none: P12r1, S5r1, U6r1, U6r2 and X1r1–X1r5 (P12r1, added under Q-59 after O1, counted by O4r1; FND-O4-004).
````

### R004 — C-reserved-o3

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §0.2 reserved-id table, after the O1 row (base line 168)
- **Finding:** FND-O4-004
- **Reason:** the dispatch register allocates REQ-ARCH-1500–1599 to O3, which uses five ids (REQ-ARCH-1500 to -1504); the table lacked the block
- **Scope:** insertion only; removes no word of the base, and may add any word of the new text

**Old text**

````text
| ARCH | 1400–1499 | O1 | 4 | REQ-ARCH-1403 | 96 ids |
````

**New text**

````text
| ARCH | 1400–1499 | O1 | 4 | REQ-ARCH-1403 | 96 ids |
| ARCH | 1500–1599 | O3 | 5 | REQ-ARCH-1504 | 95 ids |
````

### R005 — C-round2

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §3.9 Round 2 (base line 992)
- **Finding:** FND-O4-004
- **Reason:** Appendix A holds 1,043 C1 rows (§0.2 table; §3.1 table)
- **Scope:** may remove only `1,044`; may add any word of the new text

**Old text**

````text
**Round 2 (C1)** holds 1,044 requirements
````

**New text**

````text
**Round 2 (C1)** holds 1,043 requirements
````

### R006 — C-round3

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §3.9 Round 3 (base line 1009)
- **Finding:** FND-O4-004
- **Reason:** Appendix A holds 270 C2 rows (§0.2 table; §3.1 table)
- **Scope:** may remove only `272`; may add any word of the new text

**Old text**

````text
**Round 3 (C2)** holds 272 requirements:
````

**New text**

````text
**Round 3 (C2)** holds 270 requirements:
````

### R007 — C-R01

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §15.2 R-01 (base line 4849)
- **Finding:** FND-O4-004
- **Reason:** Appendix A holds 953 C0 rows after O3 (§0.2; B.4 O1-Q4); 946 was O1's figure
- **Scope:** may remove only `946`; may add any word of the new text

**Old text**

````text
after synthesis round 1 holds 946 C0 requirements against Q-56's 920 (O1-Q4)
````

**New text**

````text
after synthesis round 1 holds 953 C0 requirements against Q-56's 920 (946 after O1, 953 after O3; O1-Q4; O4r1, FND-O4-004)
````

### R008 — U-reservation-note

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §0.2 Reserved ids (base line 151)
- **Finding:** FND-O4-004 (O4 acceptance qualification 5)
- **Reason:** REQ-KRN-559 and REQ-KRN-599 resolve to no requirement: they quote K2's reservation note (K2:1375), not a requirement; the example now names the block without the two unused ids
- **Scope:** may remove only `"REQ-KRN-559` · `…` · `REQ-KRN-599"`; may add any word of the new text

**Old text**

````text
Range-end mentions inside notes, for example "REQ-KRN-559 … REQ-KRN-599 are unused", are reservation notes, not requirements.
````

**New text**

````text
Range-end mentions inside notes, for example K2's statement that the ids after REQ-KRN-558 in its block are unused ([K2:1375](design/K2_context_compaction.md#L1375)), are reservation notes, not requirements.
````

### R009 — G-normative

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §2.4 normative implementation graph sentence (base line 514)
- **Finding:** FND-O4-002, FND-O4-003
- **Reason:** the three tier cells follow CR-34, REQ-ARCH-219, §2.2 and §3.9, and the two satellites invariant 4 names gain rows (X1:640: independent satellites with no server implementation import)
- **Scope:** insertion only; removes no word of the base, and may add any word of the new text

**Old text**

````text
and the `sdk` edges to `keystore`, `egress` and `documents-yaml`. REQ-DX-102 to -105
````

**New text**

````text
and the `sdk` edges to `keystore`, `egress` and `documents-yaml`. **O4r1 corrections (FND-O4-002, FND-O4-003), each marked `O4r1:` in the same column:** the tier cells of `scheduler` (C2 to C1: §2.2's C1 deadline waker, §3.9's round 2a) and of `fleet` and `shared-state` (C3 to C1: CR-34, REQ-ARCH-219, §2.2), the adoption class of `documents` and `strategies` (to standalone-required, as §2.3 states the set), and rows for the two later-tier satellites invariant 4 names, `trace-otel` (C1, the OpenTelemetry exporter over `trace`, ADR-17's open major) and `engine-client` (C1, the generated Engine client of `server`, with no server implementation import, X1:640). REQ-DX-102 to -105
````

### R010 — G-check

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §2.4 graph-check sentence (base line 514)
- **Finding:** FND-O4-002, FND-O4-003
- **Reason:** the dispatch requires the package-graph and tier-DAG checks re-run over the corrected graph and the full edge set (O4 acceptance qualification 5)
- **Scope:** insertion only; removes no word of the base, and may add any word of the new text

**Old text**

````text
its output is [`package-graph-check.txt`](2_canonical_spec_artifacts/package-graph-check.txt).
````

**New text**

````text
its output is [`package-graph-check.txt`](2_canonical_spec_artifacts/package-graph-check.txt). O4r1 re-checked the corrected graph with its own script (57 packages: C0 25, C1 27, C2 5; 0 problems; acyclic) and the tier DAG over the package-graph edges and their union with the seam list, both with the package-tier floor and over the full edge set, in which every slice of a dependent part carries its unqualified edges (all acyclic, 0 edges to a later tier); the output is [`o4r1-graph-check.txt`](2_canonical_spec_artifacts/o4r1-graph-check.txt).
````

### R011 — A-anchors-documents

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §4.3 `documents`, after Tiers (base line 1323)
- **Finding:** FND-O4-007
- **Reason:** a standalone-required part without a contract-anchor list; the list is built from the owning-note lines its existing requirement rows cite, and no requirement is added
- **Scope:** insertion only; removes no word of the base, and may add any word of the new text

**Old text**

````text
the loader.



2 requirements (C0 2); from K7
````

**New text**

````text
the loader.

**Normative contract anchors (owning notes, from the part's existing requirement rows; O4r1, FND-O4-007).** Each anchor is the owning-note line a requirement row of this section cites, plus REQ-DX-112 (the `documents` loader) and REQ-DX-106 (the parser satellite), which §12.6 holds; no requirement is added.

- **K7** — Spec requirements emitted: REQ-KRN-209 [K7:1307](design/K7_composition_definitions.md#L1307) · REQ-KRN-213 [K7:1311](design/K7_composition_definitions.md#L1311)
- **U1** — Spec requirements emitted: REQ-DX-112 [U1:1368](design/U1_sdk_packages.md#L1368) · REQ-DX-106 [U1:1362](design/U1_sdk_packages.md#L1362)

2 requirements (C0 2); from K7
````

### R012 — A-anchors-keystore

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §8.2 `keystore`, after Tiers (base line 2359)
- **Finding:** FND-O4-007
- **Reason:** a standalone-required part without a contract-anchor list; the list is built from the owning-note lines its existing requirement rows cite, and no requirement is added
- **Scope:** insertion only; removes no word of the base, and may add any word of the new text

**Old text**

````text
refusal from C0.



13 requirements (C0 11, C1 1, C2 1); from H2, S4, S5, X4
````

**New text**

````text
refusal from C0.

**Normative contract anchors (owning notes, from the part's existing requirement rows; O4r1, FND-O4-007).** Each anchor is the owning-note line a requirement row of this section cites; no requirement is added.

- **S4** — Spec requirements emitted: REQ-SEC-429 [S4:1418](design/S4_credentials_egress.md#L1418) · REQ-SEC-430 [S4:1419](design/S4_credentials_egress.md#L1419) · REQ-SEC-431 [S4:1420](design/S4_credentials_egress.md#L1420) · REQ-SEC-432 [S4:1421](design/S4_credentials_egress.md#L1421) · REQ-SEC-433 [S4:1427](design/S4_credentials_egress.md#L1427) · REQ-SEC-434 [S4:1428](design/S4_credentials_egress.md#L1428) · REQ-SEC-435 [S4:1429](design/S4_credentials_egress.md#L1429) · REQ-SEC-436 [S4:1430](design/S4_credentials_egress.md#L1430) · REQ-SEC-437 [S4:1431](design/S4_credentials_egress.md#L1431) · REQ-SEC-438 [S4:1432](design/S4_credentials_egress.md#L1432)
- **H2** — Spec requirements emitted: REQ-HST-238 [H2:575](design/H2_being_hosted.md#L575)
- **S5** — Spec requirements emitted: REQ-SEC-708 [S5:457](design/S5_injection_ifc.md#L457)
- **X4** — Spec requirements emitted: REQ-ARCH-1206 [X4:948](design/X4_tier_ladder_live_core.md#L948)

13 requirements (C0 11, C1 1, C2 1); from H2, S4, S5, X4
````

### R013 — A-anchors-strategies

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §9.5 `strategies`, after Tiers (base line 1095)
- **Finding:** FND-O4-007
- **Reason:** a standalone-required part without a contract-anchor list; the list is built from the owning-note lines its existing requirement rows cite, and no requirement is added
- **Scope:** insertion only; removes no word of the base, and may add any word of the new text

**Old text**

````text
**Tiers.** C0 · 1.



6 requirements (C0 6); from K1, U1
````

**New text**

````text
**Tiers.** C0 · 1.

**Normative contract anchors (owning notes, from the part's existing requirement rows; O4r1, FND-O4-007).** Each anchor is the owning-note line a requirement row of this section cites; no requirement is added.

- **K1** — Spec requirements emitted: REQ-KRN-106 [K1:1412](design/K1_loop_control_envelope.md#L1412) · REQ-KRN-107 [K1:1413](design/K1_loop_control_envelope.md#L1413) · REQ-KRN-108 [K1:1414](design/K1_loop_control_envelope.md#L1414) · REQ-KRN-110 [K1:1416](design/K1_loop_control_envelope.md#L1416) · REQ-KRN-111 [K1:1417](design/K1_loop_control_envelope.md#L1417)
- **U1** — Spec requirements emitted: REQ-DX-111 [U1:1367](design/U1_sdk_packages.md#L1367)

6 requirements (C0 6); from K1, U1
````

### R014 — H-pi

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Appendix H.1 pi row (base line 9281)
- **Finding:** FND-O4-010
- **Reason:** REQ-POS-328 as revised (G1-4; FND-O2-004) hosts pi only through the generic ACP client, where an ACP bridge exists, and rules out a pi RPC-JSONL or in-process SDK adapter in spec 1; the operator ruling governs (§0.1)
- **Scope:** may remove only `(RPC/SDK)`; may add any word of the new text

**Old text**

````text
| pi (pi-mono) | compete + host (RPC/SDK) + integrate selected parts
````

**New text**

````text
| pi (pi-mono) | compete + host (generic ACP client only, where an ACP bridge exists; no RPC-JSONL or in-process SDK adapter in spec 1: REQ-POS-328 as revised, G1-4; O4r1, FND-O4-010) + integrate selected parts
````

### R015 — P-1504-text

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §13.7 REQ-ARCH-1504 (base line 4741)
- **Finding:** FND-O4-014
- **Reason:** LV-11 checked only the full digest; O4 found three pre-Q-60 tracked records carrying a 16-hex prefix of the term list's digest; the extension is scoped to the term-list digest only (O4 acceptance qualification 5)
- **Scope:** insertion only; removes no word of the base, and may add any word of the new text

**Old text**

````text
that no tracked file other than that exempt line contains the current term list's SHA-256 digest *(O3; FND-O2-123; O3r1, FND-O3-001)* | C0 · 1 | fixture-verified | LV-11 CI · G0 and G1 | **revised** (new in O3, FND-O2-123; O3r1, FND-O3-001) |
````

**New text**

````text
that no tracked file other than that exempt line contains the current term list's SHA-256 digest or a prefix of 8 or more hex characters of it. The three pre-Q-60 records that carry a 16-hex prefix of it, which Appendix B.4 lists by path and line, are exempt by location until the same publication-time decision. The prefix check covers the term list's digest only, not digests of other local-only files *(O3; FND-O2-123; O3r1, FND-O3-001; O4r1, FND-O4-014)* | C0 · 1 | fixture-verified | LV-11 CI · G0 and G1 | **revised** (new in O3, FND-O2-123; O3r1, FND-O3-001; O4r1, FND-O4-014) |
````

### R016 — P-1504-appxA

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Appendix A REQ-ARCH-1504 (base line 5113)
- **Finding:** FND-O4-014
- **Reason:** the Appendix A reason records the O4r1 revision
- **Scope:** insertion only; removes no word of the base, and may add any word of the new text

**Old text**

````text
| REQ-ARCH-1504 | [§13.7](#req-req-arch-1504) | LV-11 CI · G-LIVE-0 and G-LIVE-1 (location-only digest check on the operator's local runner) | platform | C0 | 1 | fixture-verified | revised | O3 (FND-O2-123): new requirement on O3's block REQ-ARCH-1500–1599; Q-60 ruling (fix forward): presence and term count only, never a digest; the historical A1 line is exempt by path until the publication-time purge decision (peer M3); O3r1 (FND-O3-001): narrowed to term lists as Q-60 rules, and other local-only files are an Appendix B.4 information item |
````

**New text**

````text
| REQ-ARCH-1504 | [§13.7](#req-req-arch-1504) | LV-11 CI · G-LIVE-0 and G-LIVE-1 (location-only digest check on the operator's local runner) | platform | C0 | 1 | fixture-verified | revised | O3 (FND-O2-123): new requirement on O3's block REQ-ARCH-1500–1599; Q-60 ruling (fix forward): presence and term count only, never a digest; the historical A1 line is exempt by path until the publication-time purge decision (peer M3); O3r1 (FND-O3-001): narrowed to term lists as Q-60 rules, and other local-only files are an Appendix B.4 information item; O4r1 (FND-O4-014): LV-11's location-only check extended to prefixes of 8 or more hex characters of the term list's digest only, with the three pre-Q-60 prefix locations of Appendix B.4 exempt by location |
````

### R017 — P-LV11

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §3.4 LV-11 row (base line 900)
- **Finding:** FND-O4-014
- **Reason:** the LV-11 statement matches REQ-ARCH-1504 as revised
- **Scope:** insertion only; removes no word of the base, and may add any word of the new text

**Old text**

````text
(including REQ-ARCH-1504's location-only check for the current term list's digest)
````

**New text**

````text
(including REQ-ARCH-1504's location-only check for the current term list's digest and its prefixes of 8 or more hex characters)
````

### R018 — P-B4-item

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Appendix B.4, the information item on local-only digests (base line 7548)
- **Finding:** FND-O4-014
- **Reason:** the three pre-Q-60 locations join the publication-time purge list, by path and line only; the purge decision is O5's
- **Scope:** insertion only; removes no word of the base, and may add any word of the new text

**Old text**

````text
They are listed for the publication-time purge decision that Q-60 opened.
````

**New text**

````text
They are listed for the publication-time purge decision that Q-60 opened. **Term-list digest prefixes (O4r1; FND-O4-014).** Three pre-Q-60 tracked records carry a 16-hex prefix of the term list's digest. By path and line only, they are `docs/planning/DECISIONS.md` line 199 (Q-25), `docs/research/A1_inputs_and_obligations.md` line 81 (§1.2) and `docs/planning/registers/observation-obligations.csv` line 25 (the OBS-007 row). They join A1 line 41 on the publication-time purge list. REQ-ARCH-1504's LV-11 check finds such prefixes by location only and exempts these three until that decision, which is the operator's at O5.
````

### R019 — L-REQ-RUN-468

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-RUN-468 body row (base line 1654)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'arm' → 'cell' (A3 §7.2: one experimental-unit word); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
model complete with every arm's first request equal to the source's. *(R4:1157)* | C1 · 2 | live-executed |  | adopted
````

**New text**

````text
model complete with every cell's first request equal to the source's. *(R4:1157)* | C1 · 2 | live-executed |  | **revised** (O4r1; FND-O4-005)
````

### R020 — L-REQ-RUN-468-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-RUN-468 Appendix A row (base line 6900)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-RUN-468 | [§5.2](#req-req-run-468) | live-executed: effects conformance kit in round 2 plus its round live leg; source F15 | effects | C1 | 2 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-RUN-468 | [§5.2](#req-req-run-468) | live-executed: effects conformance kit in round 2 plus its round live leg; source F15 | effects | C1 | 2 | live-executed | revised | A-HYP; O4r1 (FND-O4-005): glossary 'arm' → 'cell' |
````

### R021 — L-REQ-POS-111

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-POS-111 body row (base line 3045)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'arm' → 'cell' (A3 §7.2: one experimental-unit word); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
replicates and more than two arms, and reports interval estimates with multiple-comparison control *(P1:648)* | C1 · 2 | fixture-verified |  | adopted
````

**New text**

````text
replicates and more than two cells, and reports interval estimates with multiple-comparison control *(P1:648)* | C1 · 2 | fixture-verified |  | **revised** (O4r1; FND-O4-005)
````

### R022 — L-REQ-POS-111-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-POS-111 Appendix A row (base line 6486)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-POS-111 | [§9.6](#req-req-pos-111) | fixture-verified: kernel conformance kit in round 2; source F13 | kernel | C1 | 2 | fixture-verified | adopted | A-HYP |
````

**New text**

````text
| REQ-POS-111 | [§9.6](#req-req-pos-111) | fixture-verified: kernel conformance kit in round 2; source F13 | kernel | C1 | 2 | fixture-verified | revised | A-HYP; O4r1 (FND-O4-005): glossary 'arm' → 'cell' |
````

### R023 — L-REQ-HST-325

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-HST-325 body row (base line 3192)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'arm' → 'cell' (A3 §7.2: one experimental-unit word); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
and annotations, with no arm-dependent no-event exclusion *(H3:665)* | C1 · 2 | live-executed |  | adopted
````

**New text**

````text
and annotations, with no cell-dependent no-event exclusion *(H3:665)* | C1 · 2 | live-executed |  | **revised** (O4r1; FND-O4-005)
````

### R024 — L-REQ-HST-325-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-HST-325 Appendix A row (base line 5653)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-HST-325 | [§9.7](#req-req-hst-325) | live-executed: hosting conformance kit in round 2 plus its round live leg; source F4/F8 | hosting | C1 | 2 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-HST-325 | [§9.7](#req-req-hst-325) | live-executed: hosting conformance kit in round 2 plus its round live leg; source F4/F8 | hosting | C1 | 2 | live-executed | revised | A-HYP; O4r1 (FND-O4-005): glossary 'arm' → 'cell' |
````

### R025 — L-REQ-EVAL-317

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-EVAL-317 body row (base line 3696)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'arm' → 'cell' (A3 §7.2: one experimental-unit word); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
 mini-swe-agent control-arm adapter runs the harness itself inside the case's sandbox placement on the case's image (REQ-EVAL-311), never as a host subprocess driving its own container environment: it has no access to a container daemon, socket or runtime API, its egress goes only through the broker (litellm routed to the broker with a placeholder credential), fail-closed cost accounting stays on, ambient configuration is redirected, and a pinned dependency set is smoke-tested per adapter version. Its execution backend is the open C1 dependency of §11.2 *(E3:848)* | C1 · 2 | live-executed |  | **revised** (O3; FND-O2-042, FND-E3-015, FND-E3-009, FND-O2-041
````

**New text**

````text
 mini-swe-agent control-cell adapter runs the harness itself inside the case's sandbox placement on the case's image (REQ-EVAL-311), never as a host subprocess driving its own container environment: it has no access to a container daemon, socket or runtime API, its egress goes only through the broker (litellm routed to the broker with a placeholder credential), fail-closed cost accounting stays on, ambient configuration is redirected, and a pinned dependency set is smoke-tested per adapter version. Its execution backend is the open C1 dependency of §11.2 *(E3:848)* | C1 · 2 | live-executed |  | **revised** (O3; FND-O2-042, FND-E3-015, FND-E3-009, FND-O2-041; O4r1, FND-O4-005
````

### R026 — L-REQ-EVAL-317-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-EVAL-317 Appendix A row (base line 5454)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-EVAL-317 | [§11.2](#req-req-eval-317) | live-executed: evals conformance kit in round 2 plus its round live leg; source F10, F18 | evals | C1 | 2 | live-executed | revised | O3 (FND-O2-042, FND-E3-015, FND-E3-009, FND-O2-041): the harness runs inside the case's sandbox placement with no container-daemon access and broker-only egress (REQ-EVAL-311, -313; FND-E3-015(b)); the security lens's concern applied |
````

**New text**

````text
| REQ-EVAL-317 | [§11.2](#req-req-eval-317) | live-executed: evals conformance kit in round 2 plus its round live leg; source F10, F18 | evals | C1 | 2 | live-executed | revised | O3 (FND-O2-042, FND-E3-015, FND-E3-009, FND-O2-041): the harness runs inside the case's sandbox placement with no container-daemon access and broker-only egress (REQ-EVAL-311, -313; FND-E3-015(b)); the security lens's concern applied; O4r1 (FND-O4-005): glossary 'arm' → 'cell' |
````

### R027 — L-REQ-EVAL-215

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-EVAL-215 body row (base line 3756)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'arm' → 'cell' (A3 §7.2: one experimental-unit word); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
in blocks holding every arm of one model for one case and replicate, dispatched together; blocks run replicate-major in a seeded random order recorded in the trial plan, and a resumed experiment continues the recorded order. *(E2:1113)* | C1 · 2 | fixture-verified |  | adopted
````

**New text**

````text
in blocks holding every cell of one model for one case and replicate, dispatched together; blocks run replicate-major in a seeded random order recorded in the trial plan, and a resumed experiment continues the recorded order. *(E2:1113)* | C1 · 2 | fixture-verified |  | **revised** (O4r1; FND-O4-005)
````

### R028 — L-REQ-EVAL-215-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-EVAL-215 Appendix A row (base line 5402)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-EVAL-215 | [§11.3](#req-req-eval-215) | fixture-verified: experiments conformance kit in round 2; source F2, F10 | experiments | C1 | 2 | fixture-verified | adopted | A-HYP |
````

**New text**

````text
| REQ-EVAL-215 | [§11.3](#req-req-eval-215) | fixture-verified: experiments conformance kit in round 2; source F2, F10 | experiments | C1 | 2 | fixture-verified | revised | A-HYP; O4r1 (FND-O4-005): glossary 'arm' → 'cell' |
````

### R029 — L-REQ-EVAL-219

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-EVAL-219 body row (base line 3760)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'arm' → 'cell' (A3 §7.2: one experimental-unit word); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
recorded as a covariate; an arm difference in mean cache-read ratio above 0.10 is flagged `cache_imbalance`. *(E2:1117)* | C1 · 2 | fixture-verified |  | adopted
````

**New text**

````text
recorded as a covariate; a cell difference in mean cache-read ratio above 0.10 is flagged `cache_imbalance`. *(E2:1117)* | C1 · 2 | fixture-verified |  | **revised** (O4r1; FND-O4-005)
````

### R030 — L-REQ-EVAL-219-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-EVAL-219 Appendix A row (base line 5406)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-EVAL-219 | [§11.3](#req-req-eval-219) | fixture-verified: experiments conformance kit in round 2; source F15 | experiments | C1 | 2 | fixture-verified | adopted | A-HYP |
````

**New text**

````text
| REQ-EVAL-219 | [§11.3](#req-req-eval-219) | fixture-verified: experiments conformance kit in round 2; source F15 | experiments | C1 | 2 | fixture-verified | revised | A-HYP; O4r1 (FND-O4-005): glossary 'arm' → 'cell' |
````

### R031 — L-REQ-EVAL-220

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-EVAL-220 body row (base line 3761)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'arm' → 'cell' (A3 §7.2: one experimental-unit word); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
averaged within case and arm, comparisons use paired per-case differences, and no verdict is computed from a test that treats a case's trials as independent. *(E2:1120)* | C1 · 2 | fixture-verified |  | adopted
````

**New text**

````text
averaged within case and cell, comparisons use paired per-case differences, and no verdict is computed from a test that treats a case's trials as independent. *(E2:1120)* | C1 · 2 | fixture-verified |  | **revised** (O4r1; FND-O4-005)
````

### R032 — L-REQ-EVAL-220-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-EVAL-220 Appendix A row (base line 5407)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-EVAL-220 | [§11.3](#req-req-eval-220) | fixture-verified: experiments conformance kit in round 2; source F2, F6 | experiments | C1 | 2 | fixture-verified | adopted | A-HYP |
````

**New text**

````text
| REQ-EVAL-220 | [§11.3](#req-req-eval-220) | fixture-verified: experiments conformance kit in round 2; source F2, F6 | experiments | C1 | 2 | fixture-verified | revised | A-HYP; O4r1 (FND-O4-005): glossary 'arm' → 'cell' |
````

### R033 — L-REQ-EVAL-222

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-EVAL-222 body row (base line 3763)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'arm' → 'cell' (A3 §7.2: one experimental-unit word); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
replicates per case and arm and the planned number of paired cases; K = 1 designs are exploratory only, and no verdict comes from a single sample. *(E2:1122)* | C1 · 2 | fixture-verified |  | adopted
````

**New text**

````text
replicates per case and cell and the planned number of paired cases; K = 1 designs are exploratory only, and no verdict comes from a single sample. *(E2:1122)* | C1 · 2 | fixture-verified |  | **revised** (O4r1; FND-O4-005)
````

### R034 — L-REQ-EVAL-222-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-EVAL-222 Appendix A row (base line 5409)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-EVAL-222 | [§11.3](#req-req-eval-222) | fixture-verified: experiments conformance kit in round 2; source F2, F3 | experiments | C1 | 2 | fixture-verified | adopted | A-HYP |
````

**New text**

````text
| REQ-EVAL-222 | [§11.3](#req-req-eval-222) | fixture-verified: experiments conformance kit in round 2; source F2, F3 | experiments | C1 | 2 | fixture-verified | revised | A-HYP; O4r1 (FND-O4-005): glossary 'arm' → 'cell' |
````

### R035 — L-REQ-EVAL-417

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-EVAL-417 body row (base line 3880)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'arm' → 'cell' (A3 §7.2: one experimental-unit word); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
 denominators by policy/arm/stratum without zero-filling missing scores *(E5:703)* | C2 · 3 | fixture-verified |  | adopted
````

**New text**

````text
 denominators by policy/cell/stratum without zero-filling missing scores *(E5:703)* | C2 · 3 | fixture-verified |  | **revised** (O4r1; FND-O4-005)
````

### R036 — L-REQ-EVAL-417-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-EVAL-417 Appendix A row (base line 5480)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-EVAL-417 | [§11.4](#req-req-eval-417) | fixture-verified: improve conformance kit in round 3; source F2/F6. | improve | C2 | 3 | fixture-verified | adopted | A-X4 FLOOR |
````

**New text**

````text
| REQ-EVAL-417 | [§11.4](#req-req-eval-417) | fixture-verified: improve conformance kit in round 3; source F2/F6. | improve | C2 | 3 | fixture-verified | revised | A-X4 FLOOR; O4r1 (FND-O4-005): glossary 'arm' → 'cell' |
````

### R037 — L-REQ-EVAL-422

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-EVAL-422 body row (base line 3885)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'arm' → 'cell' (A3 §7.2: one experimental-unit word); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
bind recorded assignment/arm and score/coverage identity under declared delay/missingness rules, with harm-only monitoring, unobservable pause and original calibration gates preserved *(E5:708)* | C2 · 3 | live-executed |  | adopted
````

**New text**

````text
bind recorded assignment/cell and score/coverage identity under declared delay/missingness rules, with harm-only monitoring, unobservable pause and original calibration gates preserved *(E5:708)* | C2 · 3 | live-executed |  | **revised** (O4r1; FND-O4-005)
````

### R038 — L-REQ-EVAL-422-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-EVAL-422 Appendix A row (base line 5485)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-EVAL-422 | [§11.4](#req-req-eval-422) | live-executed: improve conformance kit in round 3 plus its round live leg; source F8. | improve | C2 | 3 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-EVAL-422 | [§11.4](#req-req-eval-422) | live-executed: improve conformance kit in round 3 plus its round live leg; source F8. | improve | C2 | 3 | live-executed | revised | A-HYP; O4r1 (FND-O4-005): glossary 'arm' → 'cell' |
````

### R039 — L-REQ-IMP-107

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-IMP-107 body row (base line 3901)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'arm' → 'cell' (A3 §7.2: one experimental-unit word); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
incumbent as a concurrent arm, matched envelopes from the channel's run settings and at least two replicates, and its verdicts are never promotion-eligible. *(I1:1009)* | C2 · 3 | fixture-verified |  | adopted
````

**New text**

````text
incumbent as a concurrent cell, matched envelopes from the channel's run settings and at least two replicates, and its verdicts are never promotion-eligible. *(I1:1009)* | C2 · 3 | fixture-verified |  | **revised** (O4r1; FND-O4-005)
````

### R040 — L-REQ-IMP-107-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-IMP-107 Appendix A row (base line 5669)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-IMP-107 | [§11.4](#req-req-imp-107) | fixture-verified: improve conformance kit in round 3; source F1, F5 | improve | C2 | 3 | fixture-verified | adopted | A-HYP |
````

**New text**

````text
| REQ-IMP-107 | [§11.4](#req-req-imp-107) | fixture-verified: improve conformance kit in round 3; source F1, F5 | improve | C2 | 3 | fixture-verified | revised | A-HYP; O4r1 (FND-O4-005): glossary 'arm' → 'cell' |
````

### R041 — L-REQ-IMP-127

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-IMP-127 body row (base line 3920)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'arm' → 'cell' and 'artefact' → 'artifact' (A3 §7.2, §7.3); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
 for each promotable artefact it loaded, the channel, the resolved digest and any canary arm; the version of every loaded prompt, memory store and skill is part of its source component's configuration and therefore of the plan digest. *(I1:1002)* | C2 · 3 | fixture-verified |  | adopted
````

**New text**

````text
 for each promotable artifact it loaded, the channel, the resolved digest and any canary cell; the version of every loaded prompt, memory store and skill is part of its source component's configuration and therefore of the plan digest. *(I1:1002)* | C2 · 3 | fixture-verified |  | **revised** (O4r1; FND-O4-005)
````

### R042 — L-REQ-IMP-127-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-IMP-127 Appendix A row (base line 5689)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-IMP-127 | [§11.4](#req-req-imp-127) | fixture-verified: improve conformance kit in round 3; source F9 | improve | C2 | 3 | fixture-verified | adopted | A-HYP |
````

**New text**

````text
| REQ-IMP-127 | [§11.4](#req-req-imp-127) | fixture-verified: improve conformance kit in round 3; source F9 | improve | C2 | 3 | fixture-verified | revised | A-HYP; O4r1 (FND-O4-005): glossary 'arm' → 'cell' and 'artefact' → 'artifact' |
````

### R043 — L-REQ-ARCH-822

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-ARCH-822 body row (base line 1213)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'artefact' → 'artifact' (A3 §7.3 spelling); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
than resolve a revoked artefact. *(X2:914)* | C2 · 3 | fixture-verified |  | adopted
````

**New text**

````text
than resolve a revoked artifact. *(X2:914)* | C2 · 3 | fixture-verified |  | **revised** (O4r1; FND-O4-005)
````

### R044 — L-REQ-ARCH-822-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-ARCH-822 Appendix A row (base line 5028)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-ARCH-822 | [§4.1](#req-req-arch-822) | fixture-verified: contracts conformance kit in round 3; source F11 | contracts | C2 | 3 | fixture-verified | adopted | A-HYP |
````

**New text**

````text
| REQ-ARCH-822 | [§4.1](#req-req-arch-822) | fixture-verified: contracts conformance kit in round 3; source F11 | contracts | C2 | 3 | fixture-verified | revised | A-HYP; O4r1 (FND-O4-005): glossary 'artefact' → 'artifact' |
````

### R045 — L-REQ-KRN-545

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-545 body row (base line 2611)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'artefact' → 'artifact' (A3 §7.3 spelling); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
KRN-545 | Off-context artefacts are addressed as `<kind>:<n>` with kinds registered to an owning part (`out` tools, `hist` and `in` context), never by position or random id. *(K2:1429)* | C0 · 1 | live-executed | LV-01 COMPOSED · G0 (3 cases) and G1 (all cases) | adopted
````

**New text**

````text
KRN-545 | Off-context artifacts are addressed as `<kind>:<n>` with kinds registered to an owning part (`out` tools, `hist` and `in` context), never by position or random id. *(K2:1429)* | C0 · 1 | live-executed | LV-01 COMPOSED · G0 (3 cases) and G1 (all cases) | **revised** (O4r1; FND-O4-005)
````

### R046 — L-REQ-KRN-545-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-KRN-545 Appendix A row (base line 5940)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-KRN-545 | [§9.1](#req-req-krn-545) | LV-01 COMPOSED · G-LIVE-0 (3 cases) and G-LIVE-1 (all cases) | context | C0 | 1 | live-executed | adopted | A-HYP |
````

**New text**

````text
| REQ-KRN-545 | [§9.1](#req-req-krn-545) | LV-01 COMPOSED · G-LIVE-0 (3 cases) and G-LIVE-1 (all cases) | context | C0 | 1 | live-executed | revised | A-HYP; O4r1 (FND-O4-005): glossary 'artefact' → 'artifact' |
````

### R047 — L-REQ-DX-251

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-DX-251 body row (base line 2952)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'artefact' → 'artifact' (A3 §7.3 spelling); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
CI regenerates every artefact of REQ-DX-250 and fails the build on any difference from the committed copies. *(U4:1029)* | C0 · 1 | fixture-verified | LV-11 CI · G0 and G1 | adopted
````

**New text**

````text
CI regenerates every artifact of REQ-DX-250 and fails the build on any difference from the committed copies. *(U4:1029)* | C0 · 1 | fixture-verified | LV-11 CI · G0 and G1 | **revised** (O4r1; FND-O4-005)
````

### R048 — L-REQ-DX-251-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-DX-251 Appendix A row (base line 5212)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-DX-251 | [§9.6](#req-req-dx-251) | LV-11 CI · G-LIVE-0 and G-LIVE-1 · bound to the composed run's build and stores (SR-03) | kernel | C0 | 1 | fixture-verified | adopted | A-X4 X4-KEEP |
````

**New text**

````text
| REQ-DX-251 | [§9.6](#req-req-dx-251) | LV-11 CI · G-LIVE-0 and G-LIVE-1 · bound to the composed run's build and stores (SR-03) | kernel | C0 | 1 | fixture-verified | revised | A-X4 X4-KEEP; O4r1 (FND-O4-005): glossary 'artefact' → 'artifact' |
````

### R049 — L-REQ-POS-100

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-POS-100 body row (base line 2977)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'artefact' → 'artifact' (A3 §7.3 spelling); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
POS-100 | No Heniochos artefact copies or derives from non-OSI-licensed incumbent code (Mastra `ee/` directories, Mastra `packages/connect/src/providers/`, VoltOps). Interop uses documented wire formats only *(P1:637)* | C0 · 1 | fixture-verified | LV-11 CI · G0 and G1 | adopted
````

**New text**

````text
POS-100 | No Heniochos artifact copies or derives from non-OSI-licensed incumbent code (Mastra `ee/` directories, Mastra `packages/connect/src/providers/`, VoltOps). Interop uses documented wire formats only *(P1:637)* | C0 · 1 | fixture-verified | LV-11 CI · G0 and G1 | **revised** (O4r1; FND-O4-005)
````

### R050 — L-REQ-POS-100-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-POS-100 Appendix A row (base line 6475)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-POS-100 | [§9.6](#req-req-pos-100) | LV-11 CI · G-LIVE-0 and G-LIVE-1 · bound to the composed run's build and stores (SR-03) | kernel | C0 | 1 | fixture-verified | adopted | A-AC |
````

**New text**

````text
| REQ-POS-100 | [§9.6](#req-req-pos-100) | LV-11 CI · G-LIVE-0 and G-LIVE-1 · bound to the composed run's build and stores (SR-03) | kernel | C0 | 1 | fixture-verified | revised | A-AC; O4r1 (FND-O4-005): glossary 'artefact' → 'artifact' |
````

### R051 — L-REQ-POS-1008

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-POS-1008 body row (base line 3232)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'artefact' → 'artifact' (A3 §7.3 spelling); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
event with its handoff artefact; a change of participant binding is a new admitted run (CR-25; X1 vocabulary-migrations.csv:14; XR-20; REQ-ORC-326). Every model step carries a configuration snapshot *(P8:979)* | C1 · 2 | fixture-verified |  | **revised** (O3; FND-O2-007, FND-K2-022, FND-W1-017
````

**New text**

````text
event with its handoff artifact; a change of participant binding is a new admitted run (CR-25; X1 vocabulary-migrations.csv:14; XR-20; REQ-ORC-326). Every model step carries a configuration snapshot *(P8:979)* | C1 · 2 | fixture-verified |  | **revised** (O3; FND-O2-007, FND-K2-022, FND-W1-017; O4r1, FND-O4-005
````

### R052 — L-REQ-POS-1008-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-POS-1008 Appendix A row (base line 6685)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-POS-1008 | [§9.7](#req-req-pos-1008) | fixture-verified: hosting conformance kit in round 2; source F18, F19, F42 | hosting | C1 | 2 | fixture-verified | revised | O3 (FND-O2-007, FND-K2-022, FND-W1-017): CR-24 mediation value; CR-25 persona switch with the XR-20 new-run case |
````

**New text**

````text
| REQ-POS-1008 | [§9.7](#req-req-pos-1008) | fixture-verified: hosting conformance kit in round 2; source F18, F19, F42 | hosting | C1 | 2 | fixture-verified | revised | O3 (FND-O2-007, FND-K2-022, FND-W1-017): CR-24 mediation value; CR-25 persona switch with the XR-20 new-run case; O4r1 (FND-O4-005): glossary 'artefact' → 'artifact' |
````

### R053 — L-REQ-IMP-101

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-IMP-101 body row (base line 3895)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'artefact' → 'artifact' (A3 §7.3 spelling); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
IMP-101 | Promotable artefacts are a closed set of kinds (definition, overlay, profile, prompt, skill, memory, budget-only run settings, package), each referenced by content digest and schema id; authority policies, sandbox and egress configurations, trust policies, credentials, scorers, datasets, splits, decision rules and standing decisions are never promotable. *(I1:994)* | C2 · 3 | fixture-verified |  | adopted
````

**New text**

````text
IMP-101 | Promotable artifacts are a closed set of kinds (definition, overlay, profile, prompt, skill, memory, budget-only run settings, package), each referenced by content digest and schema id; authority policies, sandbox and egress configurations, trust policies, credentials, scorers, datasets, splits, decision rules and standing decisions are never promotable. *(I1:994)* | C2 · 3 | fixture-verified |  | **revised** (O4r1; FND-O4-005)
````

### R054 — L-REQ-IMP-101-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-IMP-101 Appendix A row (base line 5663)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-IMP-101 | [§11.4](#req-req-imp-101) | fixture-verified: improve conformance kit in round 3; source F8, F9 | improve | C2 | 3 | fixture-verified | adopted | A-HYP |
````

**New text**

````text
| REQ-IMP-101 | [§11.4](#req-req-imp-101) | fixture-verified: improve conformance kit in round 3; source F8, F9 | improve | C2 | 3 | fixture-verified | revised | A-HYP; O4r1 (FND-O4-005): glossary 'artefact' → 'artifact' |
````

### R055 — L-REQ-IMP-118

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-IMP-118 body row (base line 3912)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'artefact' → 'artifact' (A3 §7.3 spelling); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
 mismatch or missing artefact, loader rejection, malware advisory, a new attempted-violation category, a principal's stop) suspends the channel at once to the last promoted version whose admissions are active, records the trigger without a performance claim, and lets the suspended version return only through a new proposal. *(I1:1036)* | C2 · 3 | fixture-verified |  | adopted
````

**New text**

````text
 mismatch or missing artifact, loader rejection, malware advisory, a new attempted-violation category, a principal's stop) suspends the channel at once to the last promoted version whose admissions are active, records the trigger without a performance claim, and lets the suspended version return only through a new proposal. *(I1:1036)* | C2 · 3 | fixture-verified |  | **revised** (O4r1; FND-O4-005)
````

### R056 — L-REQ-IMP-118-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-IMP-118 Appendix A row (base line 5680)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-IMP-118 | [§11.4](#req-req-imp-118) | fixture-verified: improve conformance kit in round 3; source F11 | improve | C2 | 3 | fixture-verified | adopted | A-HYP |
````

**New text**

````text
| REQ-IMP-118 | [§11.4](#req-req-imp-118) | fixture-verified: improve conformance kit in round 3; source F11 | improve | C2 | 3 | fixture-verified | revised | A-HYP; O4r1 (FND-O4-005): glossary 'artefact' → 'artifact' |
````

### R057 — L-REQ-IMP-120

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-IMP-120 body row (base line 3914)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'artefact' → 'artifact' (A3 §7.3 spelling); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
IMP-120 | Removing an artefact from what a channel loads is a `removal` proposal through the full pipeline, which requires `nonInferior` on the primary metric and the safety guards; profile rules use I3's removal-test design. *(I1:1038)* | C2 · 3 | fixture-verified |  | adopted
````

**New text**

````text
IMP-120 | Removing an artifact from what a channel loads is a `removal` proposal through the full pipeline, which requires `nonInferior` on the primary metric and the safety guards; profile rules use I3's removal-test design. *(I1:1038)* | C2 · 3 | fixture-verified |  | **revised** (O4r1; FND-O4-005)
````

### R058 — L-REQ-IMP-120-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-IMP-120 Appendix A row (base line 5682)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-IMP-120 | [§11.4](#req-req-imp-120) | fixture-verified: improve conformance kit in round 3; source F6 | improve | C2 | 3 | fixture-verified | adopted | A-HYP |
````

**New text**

````text
| REQ-IMP-120 | [§11.4](#req-req-imp-120) | fixture-verified: improve conformance kit in round 3; source F6 | improve | C2 | 3 | fixture-verified | revised | A-HYP; O4r1 (FND-O4-005): glossary 'artefact' → 'artifact' |
````

### R059 — L-REQ-IMP-131

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-IMP-131 body row (base line 3924)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'artefact' → 'artifact' (A3 §7.3 spelling); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
 | A content-derived artefact keeps its source store's erasure scope; promoting it into a channel of wider scope is a content export that only a principal can decide; promotion records carry digests and never captured content in plaintext. *(I1:1028)* | C2 · 3 | fixture-verified |  | adopted
````

**New text**

````text
 | A content-derived artifact keeps its source store's erasure scope; promoting it into a channel of wider scope is a content export that only a principal can decide; promotion records carry digests and never captured content in plaintext. *(I1:1028)* | C2 · 3 | fixture-verified |  | **revised** (O4r1; FND-O4-005)
````

### R060 — L-REQ-IMP-131-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-IMP-131 Appendix A row (base line 5693)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-IMP-131 | [§11.4](#req-req-imp-131) | fixture-verified: improve conformance kit in round 3; source F8 | improve | C2 | 3 | fixture-verified | adopted | A-HYP |
````

**New text**

````text
| REQ-IMP-131 | [§11.4](#req-req-imp-131) | fixture-verified: improve conformance kit in round 3; source F8 | improve | C2 | 3 | fixture-verified | revised | A-HYP; O4r1 (FND-O4-005): glossary 'artefact' → 'artifact' |
````

### R061 — L-REQ-SCOPE-102

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-SCOPE-102 body row (base line 4738)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'artefact' → 'artifact' (A3 §7.3 spelling); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
SCOPE-102 | No Heniochos artefact names, paths, quotes or cites the proprietary prior project. This covers code, docs, tests, fixtures, sample data, prompts, package metadata, commit messages, branch and tag names, and PR bodies. *(A1:686)* | C0 · 1 | fixture-verified | LV-11 CI · G0 and G1 · spine | adopted
````

**New text**

````text
SCOPE-102 | No Heniochos artifact names, paths, quotes or cites the proprietary prior project. This covers code, docs, tests, fixtures, sample data, prompts, package metadata, commit messages, branch and tag names, and PR bodies. *(A1:686)* | C0 · 1 | fixture-verified | LV-11 CI · G0 and G1 · spine | **revised** (O4r1; FND-O4-005)
````

### R062 — L-REQ-SCOPE-102-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-SCOPE-102 Appendix A row (base line 6973)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-SCOPE-102 | [§13.7](#req-req-scope-102) | LV-11 CI · G-LIVE-0 and G-LIVE-1 · bound to the composed run's build and stores (SR-03) | platform | C0 | 1 | fixture-verified | adopted | A-AC |
````

**New text**

````text
| REQ-SCOPE-102 | [§13.7](#req-req-scope-102) | LV-11 CI · G-LIVE-0 and G-LIVE-1 · bound to the composed run's build and stores (SR-03) | platform | C0 | 1 | fixture-verified | revised | A-AC; O4r1 (FND-O4-005): glossary 'artefact' → 'artifact' |
````

### R063 — L-REQ-SCOPE-305

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-SCOPE-305 body row (base line 4752)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'artefact' → 'artifact' (A3 §7.3 spelling); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
SCOPE-305 | Off-context artefacts (truncated tool results, offloaded payloads, compaction sources) must be addressed by explicit handles. Handles are printed in the observation the model sees, monotonic over the run's lineage (CR-01; REQ-KRN-547), stable across resume and backed by durable storage. They are never positional indices *(A4:572)* | C0 · 1 | live-executed | LV-01 COMPOSED · G0 (3 cases) and G1 (all cases) | **revised** (O3; FND-O2-001, FND-K2-010
````

**New text**

````text
SCOPE-305 | Off-context artifacts (truncated tool results, offloaded payloads, compaction sources) must be addressed by explicit handles. Handles are printed in the observation the model sees, monotonic over the run's lineage (CR-01; REQ-KRN-547), stable across resume and backed by durable storage. They are never positional indices *(A4:572)* | C0 · 1 | live-executed | LV-01 COMPOSED · G0 (3 cases) and G1 (all cases) | **revised** (O3; FND-O2-001, FND-K2-010; O4r1, FND-O4-005
````

### R064 — L-REQ-SCOPE-305-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-SCOPE-305 Appendix A row (base line 7000)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-SCOPE-305 | [§13.7](#req-req-scope-305) | LV-01 COMPOSED · G-LIVE-0 (3 cases) and G-LIVE-1 (all cases) | platform | C0 | 1 | live-executed | revised | O3 (FND-O2-001, FND-K2-010): handles are monotonic over the run lineage (CR-01; REQ-KRN-547), not per run |
````

**New text**

````text
| REQ-SCOPE-305 | [§13.7](#req-req-scope-305) | LV-01 COMPOSED · G-LIVE-0 (3 cases) and G-LIVE-1 (all cases) | platform | C0 | 1 | live-executed | revised | O3 (FND-O2-001, FND-K2-010): handles are monotonic over the run lineage (CR-01; REQ-KRN-547), not per run; O4r1 (FND-O4-005): glossary 'artefact' → 'artifact' |
````

### R065 — L-REQ-SCOPE-312

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-SCOPE-312 body row (base line 4759)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'artefact' → 'artifact' (A3 §7.3 spelling); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
source and generated artefacts fails CI. Each closed sum has one canonical spelling *(A4:579)* | C0 · 1 | fixture-verified | LV-11 CI · G0 and G1 | adopted
````

**New text**

````text
source and generated artifacts fails CI. Each closed sum has one canonical spelling *(A4:579)* | C0 · 1 | fixture-verified | LV-11 CI · G0 and G1 | **revised** (O4r1; FND-O4-005)
````

### R066 — L-REQ-SCOPE-312-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-SCOPE-312 Appendix A row (base line 7007)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-SCOPE-312 | [§13.7](#req-req-scope-312) | LV-11 CI · G-LIVE-0 and G-LIVE-1 · bound to the composed run's build and stores (SR-03) | platform | C0 | 1 | fixture-verified | adopted | A-AC |
````

**New text**

````text
| REQ-SCOPE-312 | [§13.7](#req-req-scope-312) | LV-11 CI · G-LIVE-0 and G-LIVE-1 · bound to the composed run's build and stores (SR-03) | platform | C0 | 1 | fixture-verified | revised | A-AC; O4r1 (FND-O4-005): glossary 'artefact' → 'artifact' |
````

### R067 — L-REQ-POS-417

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-POS-417 body row (base line 3071)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): bare 'execution plane' → 'Compute plane' (A3 §7.2 mapping); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
services that need an absent execution plane fail with a typed `unavailable` error *(P4:1008)* | C1 · 2 | engineered |  | adopted
````

**New text**

````text
services that need an absent Compute plane fail with a typed `unavailable` error *(P4:1008)* | C1 · 2 | engineered |  | **revised** (O4r1; FND-O4-005)
````

### R068 — L-REQ-POS-417-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-POS-417 Appendix A row (base line 6567)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-POS-417 | [§9.6](#req-req-pos-417) | engineered: kernel conformance kit in round 2; source F8 | kernel | C1 | 2 | engineered | adopted | A-HYP |
````

**New text**

````text
| REQ-POS-417 | [§9.6](#req-req-pos-417) | engineered: kernel conformance kit in round 2; source F8 | kernel | C1 | 2 | engineered | revised | A-HYP; O4r1 (FND-O4-005): glossary bare 'execution plane' → 'Compute plane' |
````

### R069 — L-REQ-POS-318

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-POS-318 body row (base line 3201)
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'thread state' → 'conversation state' (A3 §7.2: thread is citing only); contract text unchanged beyond the banned form
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread` · `adopted`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation` · `**revised**` · `(O4r1;` · `O4r1,` · `FND-O4-005)`

**Old text**

````text
ownership matrix over loop, thread state, tools, native tools, context, compaction and delivery, recorded on the ledger at run start. Surfaces the participant owns are observed through its events or native hooks, never rewritten *(P3:1024)* | C1 · 2 | engineered |  | adopted
````

**New text**

````text
ownership matrix over loop, conversation state, tools, native tools, context, compaction and delivery, recorded on the ledger at run start. Surfaces the participant owns are observed through its events or native hooks, never rewritten *(P3:1024)* | C1 · 2 | engineered |  | **revised** (O4r1; FND-O4-005)
````

### R070 — L-REQ-POS-318-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** REQ-POS-318 Appendix A row (base line 6538)
- **Finding:** FND-O4-005
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-POS-318 | [§9.7](#req-req-pos-318) | engineered: hosting conformance kit in round 2; source F21 | hosting | C1 | 2 | engineered | adopted | A-HYP; O3 (FND-O2-005): owning part corrected to `hosting` by subject (a hosting adapter or hosted-participant criterion); text unchanged |
````

**New text**

````text
| REQ-POS-318 | [§9.7](#req-req-pos-318) | engineered: hosting conformance kit in round 2; source F21 | hosting | C1 | 2 | engineered | revised | A-HYP; O3 (FND-O2-005): owning part corrected to `hosting` by subject (a hosting adapter or hosted-participant criterion); text unchanged; O4r1 (FND-O4-005): glossary 'thread state' → 'conversation state' |
````

### R071 — L-line-893

- **File:** `docs/2_canonical_spec.md`
- **Locator:** non-row line (base line 893), in place
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'arm' → 'cell' (A3 §7.2: one experimental-unit word)
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation`

**Old text**

````text
answer races; approval-rate arms
````

**New text**

````text
answer races; approval-rate cells
````

### R072 — L-line-911

- **File:** `docs/2_canonical_spec.md`
- **Locator:** non-row line (base line 911), in place
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'arm' → 'cell' (A3 §7.2: one experimental-unit word)
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation`

**Old text**

````text
- **LV-04 OBS-S3-003 arms (FND-O2-066).** The arms use the 12 LV-01 cases × K = 3 × 2 arms
````

**New text**

````text
- **LV-04 OBS-S3-003 cells (FND-O2-066).** The cells use the 12 LV-01 cases × K = 3 × 2 cells
````

### R073 — L-line-2186

- **File:** `docs/2_canonical_spec.md`
- **Locator:** non-row line (base line 2186), in place
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'arm' → 'cell' (A3 §7.2: one experimental-unit word)
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation`

**Old text**

````text
-S3-003's approval-rate arms
````

**New text**

````text
-S3-003's approval-rate cells
````

### R074 — L-line-3630

- **File:** `docs/2_canonical_spec.md`
- **Locator:** non-row line (base line 3630), in place
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'arm' → 'cell' (A3 §7.2: one experimental-unit word)
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation`

**Old text**

````text
E3 F13); and REQ-EVAL-317's control arm needs a container
````

**New text**

````text
E3 F13); and REQ-EVAL-317's control cell needs a container
````

### R075 — L-line-2557

- **File:** `docs/2_canonical_spec.md`
- **Locator:** non-row line (base line 2557), in place
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'artefact' → 'artifact' (A3 §7.3 spelling)
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation`

**Old text**

````text
Handles.** Off-context artefacts
````

**New text**

````text
Handles.** Off-context artifacts
````

### R076 — L-line-4672

- **File:** `docs/2_canonical_spec.md`
- **Locator:** non-row line (base line 4672), in place
- **Finding:** FND-O4-005
- **Reason:** glossary lint (REQ-ARCH-109): 'artefact' → 'artifact' (A3 §7.3 spelling)
- **Scope:** may remove only `arm` · `arms` · `an` · `artefact` · `artefacts` · `Artefact` · `Artefacts` · `execution` · `thread`; may add only `cell` · `cells` · `a` · `artifact` · `artifacts` · `Artifact` · `Artifacts` · `Compute` · `conversation`

**Old text**

````text
 terms: no Heniochos artefact
````

**New text**

````text
 terms: no Heniochos artifact
````

### R077 — D-CR48-1000

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §4.1 REQ-ARCH-1000 (base line 1222)
- **Finding:** FND-O4-001 (Part D: CR-48)
- **Reason:** CR-48 (O3; FND-O2-036) is a contradiction ruling recorded in B.3 and applied to REQ-EVAL-224 and REQ-ARCH-912, but the enumerations of the rulings that hold stopped at CR-47 (Part D sweep)
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
This supersedes REQ-ARCH-907's range "CR-01…CR-40" *(X3r1:1221)* | spec (no round) | engineered |  | adopted |
````

**New text**

````text
This supersedes REQ-ARCH-907's range "CR-01…CR-40". O3's CR-48 (Appendix B.3) holds with them *(X3r1:1221; O4r1, CR-48 sweep)* | spec (no round) | engineered |  | **revised** (O4r1; CR-48 sweep) |
````

### R078 — D-CR48-1000-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Appendix A REQ-ARCH-1000 (base line 5064)
- **Finding:** FND-O4-001 (Part D: CR-48)
- **Reason:** Appendix A marks the row revised and records the reason
- **Scope:** may remove only `adopted`; may add any word of the new text

**Old text**

````text
| REQ-ARCH-1000 | [§4.1](#req-req-arch-1000) | engineered: spec review of this text at O2 and the O4 readiness audit | contracts | spec | — | engineered | adopted | A-X4 SPEC |
````

**New text**

````text
| REQ-ARCH-1000 | [§4.1](#req-req-arch-1000) | engineered: spec review of this text at O2 and the O4 readiness audit | contracts | spec | — | engineered | revised | A-X4 SPEC; O4r1 (Part D sweep): O3's CR-48 added to the rulings that hold |
````

### R079 — D-CR48-s03

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §0.3 opening paragraph (base line 245)
- **Finding:** FND-O4-001 (Part D: CR-48)
- **Reason:** CR-48 (O3; FND-O2-036) is a contradiction ruling recorded in B.3 and applied to REQ-EVAL-224 and REQ-ARCH-912, but the enumerations of the rulings that hold stopped at CR-47 (Part D sweep)
- **Scope:** insertion only; removes no word of the base, and may add any word of the new text

**Old text**

````text
The conflicts between accepted notes that X3 and X3r1 ruled, CR-01…CR-47, hold as recorded (REQ-ARCH-1000).
````

**New text**

````text
The conflicts between accepted notes that X3 and X3r1 ruled, CR-01…CR-47, and O3's CR-48 hold as recorded (REQ-ARCH-1000, as revised by O4r1).
````

### R080 — D-CR48-B3-head

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Appendix B.3 heading (base line 7417)
- **Finding:** FND-O4-001 (Part D: CR-48)
- **Reason:** CR-48 (O3; FND-O2-036) is a contradiction ruling recorded in B.3 and applied to REQ-EVAL-224 and REQ-ARCH-912, but the enumerations of the rulings that hold stopped at CR-47 (Part D sweep); the explicit anchor `appx-b3` is unchanged, so no link moves
- **Scope:** may remove only `CR-47`; may add any word of the new text

**Old text**

````text
### B.3 Contradiction register CR-01 … CR-47 (REQ-ARCH-1000)
````

**New text**

````text
### B.3 Contradiction register CR-01 … CR-48 (REQ-ARCH-1000)
````

### R081 — D-CR48-B3-intro

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Appendix B.3 opening sentence and status legend (base line 7420)
- **Finding:** FND-O4-001 (Part D: CR-48)
- **Reason:** CR-48 (O3; FND-O2-036) is a contradiction ruling recorded in B.3 and applied to REQ-EVAL-224 and REQ-ARCH-912, but the enumerations of the rulings that hold stopped at CR-47 (Part D sweep); the table already carries the status O3 for CR-48, which the legend lacked
- **Scope:** may remove only `synthesis.`; may add any word of the new text

**Old text**

````text
The rulings are adopted as recorded in X3 §7 (CR-01…CR-41) and X3r1 §6 (CR-42…CR-47). Statuses:
- **X3:** a ruling in X3;
- **R:** resolved by an accepted ancestor and confirmed;
- **O1:** routed to synthesis.
````

**New text**

````text
The rulings are adopted as recorded in X3 §7 (CR-01…CR-41) and X3r1 §6 (CR-42…CR-47); O3 adds CR-48 (FND-O2-036, below). Statuses:
- **X3:** a ruling in X3;
- **R:** resolved by an accepted ancestor and confirmed;
- **O1:** routed to synthesis;
- **O3:** ruled by O3 (CR-48).
````

### R082 — D-SR22-dx204

- **File:** `docs/2_canonical_spec.md`
- **Locator:** §9.6 REQ-DX-204 layer cell (base line 2941)
- **Finding:** FND-O4-001 (Part D: SR-22)
- **Reason:** SR-22: a row's layer is the highest its own round-1 path reaches, and COMPOSED reaches live-executed; O3 moved REQ-DX-204 into C0 on LV-04 COMPOSED (FND-O2-094) without changing its layer (Part D sweep)
- **Scope:** may remove only `fixture-verified`; may add any word of the new text

**Old text**

````text
*(U4:983)* | C0 · 1 (in-process operationId and replay); C1 · 2 (the wire client) | fixture-verified | LV-04 COMPOSED · G1 only (reconnect reconciliation, REQ-DX-313) | **revised** (O3; FND-O2-094) |
````

**New text**

````text
*(U4:983)* | C0 · 1 (in-process operationId and replay); C1 · 2 (the wire client) | live-executed | LV-04 COMPOSED · G1 only (reconnect reconciliation, REQ-DX-313) | **revised** (O3; FND-O2-094; O4r1, SR-22 layer) |
````

### R083 — D-SR22-dx204-A

- **File:** `docs/2_canonical_spec.md`
- **Locator:** Appendix A REQ-DX-204 (base line 5176)
- **Finding:** FND-O4-001 (Part D: SR-22)
- **Reason:** SR-22: a row's layer is the highest its own round-1 path reaches, and COMPOSED reaches live-executed; O3 moved REQ-DX-204 into C0 on LV-04 COMPOSED (FND-O2-094) without changing its layer (Part D sweep)
- **Scope:** may remove only `fixture-verified`; may add any word of the new text

**Old text**

````text
| REQ-DX-204 | [§9.6](#req-req-dx-204) | LV-04 COMPOSED · GATE-LIVE-1 only (reconnect reconciliation with REQ-DX-313; FND-O2-094) | kernel | C0 | 1 | fixture-verified | revised | O3 (FND-O2-094): tier aligned with C0 REQ-DX-313: operationId on every mutating in-process method at C0; the wire client rule at C1; owning part kernel (moved by O3, FND-O2-094) |
````

**New text**

````text
| REQ-DX-204 | [§9.6](#req-req-dx-204) | LV-04 COMPOSED · GATE-LIVE-1 only (reconnect reconciliation with REQ-DX-313; FND-O2-094) | kernel | C0 | 1 | live-executed | revised | O3 (FND-O2-094): tier aligned with C0 REQ-DX-313: operationId on every mutating in-process method at C0; the wire client rule at C1; owning part kernel (moved by O3, FND-O2-094); O4r1 (Part D sweep, SR-22): layer live-executed, the highest its LV-04 COMPOSED path reaches |
````

### R084 — PG-scheduler

- **File:** `docs/2_canonical_spec_artifacts/package-graph.csv`
- **Locator:** package-graph.csv, row `scheduler`
- **Finding:** FND-O4-002
- **Reason:** §2.2 and §3.9 place the deadline waker at C1 (round 2a), and 11 Appendix A rows of `scheduler` are C1
- **Scope:** may change only the cells `tier` · `o3_change` of row `scheduler`

**Old text**

````text
scheduler,scheduler,Run,core,standalone,C2,contracts,,R5,,
````

**New text**

````text
scheduler,scheduler,Run,core,standalone,C1,contracts,,R5,,O4r1: tier C2 to C1 (§2.2 C1 deadline waker; §3.9 round 2a; ADR-24; 11 C1 rows; FND-O4-002)
````

### R085 — PG-fleet

- **File:** `docs/2_canonical_spec_artifacts/package-graph.csv`
- **Locator:** package-graph.csv, row `fleet`
- **Finding:** FND-O4-002
- **Reason:** CR-34 rules local fleet at C1 ("C1 local, C2 remote"), as REQ-ARCH-219 and §2.2 state; 38 Appendix A rows of `fleet` are C1
- **Scope:** may change only the cells `tier` · `o3_change` of row `fleet`

**Old text**

````text
fleet,fleet,Coordination,core,standalone,C3,contracts,,W3,,
````

**New text**

````text
fleet,fleet,Coordination,core,standalone,C1,contracts,,W3,,O4r1: tier C3 to C1 (CR-34 C1 local; REQ-ARCH-219; §2.2; 38 C1 rows; FND-O4-002)
````

### R086 — PG-shared-state

- **File:** `docs/2_canonical_spec_artifacts/package-graph.csv`
- **Locator:** package-graph.csv, row `shared-state`
- **Finding:** FND-O4-002
- **Reason:** CR-34 and REQ-ARCH-219 supersede the old C3 placeholders for local coordination, as §2.2 states; 30 Appendix A rows of `shared-state` are C1
- **Scope:** may change only the cells `tier` · `o3_change` of row `shared-state`

**Old text**

````text
shared-state,shared-state,Coordination,core,standalone,C3,contracts,,W4,,
````

**New text**

````text
shared-state,shared-state,Coordination,core,standalone,C1,contracts,,W4,,O4r1: tier C3 to C1 (CR-34 C1 local; REQ-ARCH-219; §2.2; 30 C1 rows; FND-O4-002)
````

### R087 — D-PG-documents

- **File:** `docs/2_canonical_spec_artifacts/package-graph.csv`
- **Locator:** package-graph.csv, row `documents`
- **Finding:** FND-O4-002 (Part D: §2.3 under CR-46)
- **Reason:** §2.2 and §2.3 (ADR-01; RV-02; G1-1) name `documents` standalone-required, the one statement of the set; U1's cell read `foundation` (Part D sweep under CR-46's affected normative artifact)
- **Scope:** may change only the cells `adoption_class` · `o3_change` of row `documents`

**Old text**

````text
documents,documents,Foundation,core,foundation,C1,contracts,,U1,"NEW part (proposed to X1): safe document loader shared by compose, authority and profiles (K7 §5.3 parse rules; S3 open question 14)",yaml moved to the satellite documents-yaml (Q22-2 A; REQ-DX-106 as revised; FND-O2-025)
````

**New text**

````text
documents,documents,Foundation,core,standalone-required,C1,contracts,,U1,"NEW part (proposed to X1): safe document loader shared by compose, authority and profiles (K7 §5.3 parse rules; S3 open question 14)",yaml moved to the satellite documents-yaml (Q22-2 A; REQ-DX-106 as revised; FND-O2-025); O4r1: adoption class foundation to standalone-required (§2.3; Part D sweep)
````

### R088 — D-PG-strategies

- **File:** `docs/2_canonical_spec_artifacts/package-graph.csv`
- **Locator:** package-graph.csv, row `strategies`
- **Finding:** FND-O4-002 (Part D: §2.3 under CR-46)
- **Reason:** §2.2 and §2.3 (ADR-01; RV-02; G1-1) name `strategies` standalone-required; U1's cell read `standalone-next-tier` (Part D sweep under CR-46's affected normative artifact)
- **Scope:** may change only the cells `adoption_class` · `o3_change` of row `strategies`

**Old text**

````text
strategies,strategies,Harness,core,standalone-next-tier,C0,contracts,,K1,"NEW part (proposed to X1): pure control strategies (tool-loop, verify-retry at C0); no strategy imports kernel (K1 §4.5)",
````

**New text**

````text
strategies,strategies,Harness,core,standalone-required,C0,contracts,,K1,"NEW part (proposed to X1): pure control strategies (tool-loop, verify-retry at C0); no strategy imports kernel (K1 §4.5)",O4r1: adoption class standalone-next-tier to standalone-required (§2.3; Part D sweep)
````

### R089 — PG-satellites

- **File:** `docs/2_canonical_spec_artifacts/package-graph.csv`
- **Locator:** package-graph.csv, two rows appended after the last row
- **Finding:** FND-O4-003
- **Reason:** §2.4 invariant 4 names `trace-otel` and the generated `engine-client` as satellites of the normative graph; X1:640 rules them independent satellites with no server implementation import; T1 splits `trace` (no OTel dependency) from `trace-otel` (exporter adapter); §2.10 keeps the OTel JS major open under ADR-17; §12.2 names `engine-client` (DOC-053) as `server`'s satellite at C1
- **Scope:** may add only the rows `trace-otel` · `engine-client`; changes no existing row

**Old text**

````text
sandbox-linux,sandbox,Compute,satellite,standalone-required,C0,sandbox;contracts,Heniochos-built Rust exec-boundary launcher binary (never loaded in process),S2,Linux helper (REQ-ARCH-1204; REQ-SEC-103); optional dependency of sandbox-local,new row: Linux helper satellite named in §7.1
````

**New text**

````text
sandbox-linux,sandbox,Compute,satellite,standalone-required,C0,sandbox;contracts,Heniochos-built Rust exec-boundary launcher binary (never loaded in process),S2,Linux helper (REQ-ARCH-1204; REQ-SEC-103); optional dependency of sandbox-local,new row: Linux helper satellite named in §7.1
trace-otel,trace,Measurement,satellite,standalone-required,C1,trace;contracts,OpenTelemetry JS SDK (major open under ADR-17),T1,"OTel exporter adapter over the pure trace projection; usable alone with own SpanRecords (T1 §5; X1 public-surface-joins.csv DOC-052)",O4r1: new row: satellite named in §2.4 invariant 4 (FND-O4-003)
engine-client,server,Surfaces,satellite,composition,C1,contracts,,U4,"Generated public Engine client (method stubs, stream reader, reconnect and operationId handling) with no server implementation import (U4 §7.2; X1 ruling 22 and line 640; public-surface-joins.csv DOC-053)",O4r1: new row: satellite named in §2.4 invariant 4 (FND-O4-003)
````

## Results by finding

| Finding | Result | Where it landed |
|---|---|---|
| FND-O4-001 (blocker) | **fixed.** One superseding row for each of the 188 stale rows (178 findings, 10 obligations) and for the 10 open rows routed to O4r1. Findings: 179 accept, 6 adapt, 3 defer (O5 2, O6 1), 0 rebut. Obligations: 9 open with a later owner (O6 6, build round 2 2, build round 3 1), 1 satisfied (OBS-A2-005). An in-memory merge under O4's strict rule, with O4 now done, leaves no open or deferred row without a later owner and time, except OBS-007 (below). | [`o4r1-register-proposals.md`](o4r1-register-proposals.md) |
| FND-O4-002 (blocker) | **fixed.** `scheduler` C2 → C1, `fleet` and `shared-state` C3 → C1 (CR-34, REQ-ARCH-219, §2.2, §3.9). The corrected graph has 57 packages (C0 25, C1 27, C2 5), 111 edges, 0 problems and is acyclic. The tier DAG is acyclic with 0 upward edges under every edge set: package-graph edges 195 with the package-tier floor and 196 over the full edge set, the union 264 and 265. On the base the same script reproduces O4's 188 and 257 and the reviewer's 194 and 263. | `package-graph.csv`; §2.4; [`o4r1-graph-check.txt`](o4r1-graph-check.txt) |
| FND-O4-003 | **fixed.** `trace-otel` (satellite of `trace`, C1, the OTel JS SDK under ADR-17's open major) and `engine-client` (satellite of `server`, C1, generated, no server implementation import, X1:640) are added. Both are consistent with invariant 4: no core part imports them, and their third-party dependency sits in the satellite. | `package-graph.csv`; §2.4 |
| FND-O4-004 | **fixed.** R-01 reads 953; §3.9 reads 1,043 and 270; the reserved-id table gains O3's REQ-ARCH-1500–1599 block (5 used, 95 reserved); §0.2 counts nine repair notes, P12r1 included. Every count the repair touched agrees with Appendix A, as do the 46 per-section lines, the family table and all 87 blocks. | §0.2, §3.9, §15.2 |
| FND-O4-005 | **strict hits cleared; the widening is deferred to O6 and build round 1.** 27 of the 32 row hits are fixed by substitution in 26 rows ('arm' → 'cell' in 12, 'artefact' → 'artifact' in 13, 'execution plane' → 'Compute plane' in REQ-POS-417, 'thread state' → 'conversation state' in REQ-POS-318), and 6 of the 11 non-row lines likewise, each edited in place within its line (§3.4, §3.4.1, §8.1, §9.1, §11.2, §13.5). Five rows and five lines are vendor, citing or architectural uses (CR-13's "control plane", the Agent Protocol "thread/run" API, an I1 heading quoted as an anchor label), so a substitution would change their meaning; they are recorded with reasons in [`o4r1-lint-baseline.csv`](o4r1-lint-baseline.csv). The lint reports 0 open hits against that baseline. | 26 rows revised; baseline file |
| FND-O4-007 | **fixed.** The three lists are built from the owning-note lines that the parts' existing rows cite. `documents` has 4 anchors (K7, U1), `keystore` 13 (S4, H2, S5, X4) and `strategies` 6 (K1, U1). No requirement is added. | §4.3, §8.2, §9.5 |
| FND-O4-009 | **proposed.** P12r1 and the repair units are added to the units cells of the 15 OLs whose units.json `outline_ids` list them. No status or anchor changes. | [`o4r1-outline-trace-proposals.csv`](o4r1-outline-trace-proposals.csv) |
| FND-O4-010 | **fixed.** Appendix H.1's pi row hosts pi only through the generic ACP client, where an ACP bridge exists (REQ-POS-328 as revised; G1-4). | Appendix H.1 |
| FND-O4-014 | **O4r1's part fixed; the purge decision is O5's.** Appendix B.4 lists the three pre-Q-60 prefix locations by path and line. REQ-ARCH-1504 (revised) and the LV-11 row extend the location-only check to prefixes of 8 or more hex characters of the term list's digest only. A location-only re-check finds that prefix only at those three locations and at the exempt A1 line 41. | REQ-ARCH-1504; §3.4 LV-11; Appendix B.4 |
| Unresolved citations | **fixed.** REQ-KRN-559 and -599 quoted K2's reservation note (K2:1375). The §0.2 example now names the block without the two unused ids, and all 6,520 REQ citations resolve. | §0.2 Reserved ids |
| Part D (qualification 1) | **swept.** 85 checks over all 70 rulings: 80 hold and 5 are residues, all text-only and fixed here: CR-34 (the tier cells), CR-46 (the `documents` and `strategies` adoption-class cells against §2.3's one statement of the set), CR-48 (REQ-ARCH-1000, §0.3 and the B.3 heading and legend stopped at CR-47), SR-19 (R-01's 946) and SR-22 (REQ-DX-204's layer, moved into C0 on a COMPOSED path). No residue needs a decision, so none is routed to O5. | [`o4r1-contradiction-sweep.csv`](o4r1-contradiction-sweep.csv) |

**Correction before acceptance (2026-11-11).** The fresh acceptance review of the first freeze (`docs/planning/work/O4r1/review/O4r1-acceptance-review-verbatim-2026-11-11.md`) found one defective edit, then R072. Its old text spanned a line break and its new text was empty, so it deleted §3.4.1's "LV-04 OBS-S3-003 arms (FND-O2-066)" item, which overrides `live-legs.csv`, and corrupted the sentence before it. The cause was the snippet builder in `gen/edits.mjs`, which grew past the line start. It now stays inside one line and on word boundaries, and every in-line edit is verified to rebuild its line exactly. `gen/apply.mjs` refuses an empty replacement unless the edit declares a deletion (none does), and refuses a lint edit that spans a line break. R072 is now an in-line edit of that line that changes only 'arms' to 'cells', so the item, FND-O2-066's Appendix E landing ("§3.4.1 LV-04 item") and the sentence before it are intact.

A new kept check, `gen/scope.mjs`, works independently of the record's replay. It diffs each base against its result itself, line by line and then word by word. Every removed or added word must lie inside the span of the entry that claims it, within that entry's stated scope (the new **Scope** line of each entry) and within its own old or new text. It passes on this freeze. Pointed at the first freeze's spec (kept as `docs/planning/work/O4r1/first-freeze-spec.md`), it fails with 40 violations at the deleted item. Nothing else changed: the corrected spec differs from the first freeze only at that item and that sentence, and `package-graph.csv` is unchanged.

**The recorded exception.** OBS-007 keeps its prior row. That row carries a 16-hex prefix of the term list's digest, and a prefix-keeping superseding row would copy it into a new tracked row after Q-60. The coordinator's O4 direction therefore withholds the row. OBS-007's O5 route is READINESS_REPORT item 9 and FND-O4-014's deferred landing. Its own text still names only O4, so it is the one row the simulated merge flags.

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | Which recorded spec corrections and superseding register rows clear O4's two blockers and the routed findings (FND-O4-001 to -005, -007, -009, -010, -014), with a recorded full sweep of CR-01 to CR-48 and SR-01 to SR-22, so that checklist items 4, 5, 8 and 9 pass on re-run? | Revisions R001–R089; Results by finding; the companion outputs | answered |

## What I did not examine

- **The full text of every row each ruling affects.** Each Part D check is a kept script (`docs/planning/work/O4r1/gen/sweep.mjs`) plus a reading of the lines it hits. Rows outside a check's locators were not each re-read. *Disposition:* the fresh acceptance review re-runs item 8.
- **Note bodies behind the closed register rows.** For each closure I read the register row, every requirement it names (body text and tier) and the spec or register anchor it cites. Informational closures cite the accepted note's finding as the register records it; I did not re-read those notes in full. *Disposition:* out of scope, because the accepted notes are frozen and were spot-checked at their own acceptance.
- **OUTLINE_TRACE over-listing and omissions by non-repair units** (blind report §3.B). The dispatch asks only for additions of P12r1 and the repair units. A units.json cross-check finds no non-repair unit missing from its OL's cell. *Disposition:* out of scope (add-only dispatch). The over-listed cells are unchanged.
- **The glossary's candidate forms and unmechanized rules.** Bare agent, session, runtime, envelope and manifest; turn, step, capability, workflow, eval harness, orchestration, task, profile, the planning ledger, unqualified T and H ids, Lab and the notation. *Disposition:* deferred to O6 and build round 1's LV-11 gate (FND-O4-005's deferred landing).
- **Adoption-class vocabulary.** U1's `standalone` and X3's `standalone-proposed` differ in spelling. `documents-yaml` keeps `foundation`, because §2.3 names core parts only. Only the two core cells that contradict §2.3 are corrected. *Disposition:* out of scope (no contradiction).
- **OBS-007.** It is not superseded (above). *Disposition:* O5, by the O4 report's route.

## Open questions

1. **OBS-007** (operator, at O5). Close it as moot, or authorize a location-only comparison kept outside committed files. A prefix-keeping superseding row is not possible after Q-60 (FND-O4-014; READINESS_REPORT item 9).
2. **The architectural term "control plane"** (O6, with FND-O4-005). Should the glossary gain a qualified entry for the Heniochos side outside a remote placement (CR-13, ADR-23, S2), so that the baselined rows can later be reworded without changing meaning?

## Spec requirements emitted

None. O4r1 has no allocated range, and the requirement ids stay at 2,333 with C0 at 953. Twenty-nine existing rows are marked `revised`, with no tier or part change: 26 glossary rows, REQ-ARCH-1504, REQ-ARCH-1000 and REQ-DX-204 (layer). They are listed in [`o4r1-requirement-map-proposals.md`](o4r1-requirement-map-proposals.md).

## Proposed register entries

All rows are in [`o4r1-register-proposals.md`](o4r1-register-proposals.md), whose CSV headers equal the registers'. Checks: `csvcheck.mjs` exits 0, and `landcheck.mjs` reports 0 rows. O4r1's own prefix check finds 0 violations over 198 superseding rows, checked against the register, not against O4's proposals.
- **sources.csv:** none. O4r1 read only program files.
- **findings.csv:** 188 superseding rows (178 stale, 10 routed to O4r1). Severities are unchanged, and dispositions change only to accept, adapt or defer.
- **observation-obligations.csv:** 10 superseding rows. OBS-A2-005 is satisfied (its delta-check evidence exists). Nine stay open with later owners. Two carried rows, OBS-P2-001 and OBS-P10-004, become open. The registers README allows open, satisfied, carried and moot, but `csvcheck.mjs` accepts only open or satisfied in proposals.
- **resource-log.csv:** 1 `elapsed_minutes` row.
- **requirement-map.csv:** 29 rows ([`o4r1-requirement-map-proposals.md`](o4r1-requirement-map-proposals.md)).
- **OUTLINE_TRACE units column:** 15 rows ([`o4r1-outline-trace-proposals.csv`](o4r1-outline-trace-proposals.csv)).
