# O3r1 revision record

Generated 2026-11-11T00:06:45Z by `O3R1_STAMP=2026-11-11T00:06:45Z node docs/planning/work/O3r1/apply.mjs` (repository root) from O3's accepted spec, SHA256 `54b86da338f8d5b50f4f0223585f3508457d93ae3ca536c960599da493c20fcc` (HEAD 6745f84), and the edit list `docs/planning/work/O3r1/edits.mjs`. It settles the four qualifications of O3's acceptance (FND-O3-001; `docs/planning/reviews/2026-11-10_O3_acceptance.md`) and changes nothing else.

- **Result:** `docs/2_canonical_spec.md`, SHA256 `f289b9c31fc9cb9dd6e16a65ddfc1e5a74a52b40286ee94b8ea74881e6b3e9b1`.
- **Edits:** 27, applied in the order below: (a) 4, (b) 16, (c) 1, (d) 4, and 2 front-matter notes covering all four ("all").
- **Rule:** every old text occurs exactly once in the base and once at the moment it is replaced, and no two old texts overlap. Replaying the entries in order onto the base reproduces the result byte for byte (`docs/planning/work/O3r1/check.mjs`).
- **Qualifications:** (a) REQ-ARCH-1504 narrowed to term lists as Q-60 rules, with the LV-11 statement to match and one Appendix B.4 information item; (b) every sizing figure labelled by method; (c) the broken FND-O2-135 anchor; (d) Q-59 to Q-62 in Appendix B.1, §0.3 and the front matter.
- **Format:** each entry gives the locator, the qualification letter, the finding, the reason, the old text and the new text. The texts sit between four-backtick fences, and neither contains one.

## R01 — FM-status

- **Locator:** Front matter, Status (base line 3)
- **Qualification:** (all)
- **Finding:** FND-O3-001
- **Reason:** the Status note and the one Delta sentence the dispatch requires for the O3r1 correction

**Old text**

````text
The draft goes to the O4 readiness audit, and ratification (Q-23) stays with O5.
````

**New text**

````text
The draft goes to the O4 readiness audit, and ratification (Q-23) stays with O5. **O3r1 correction** (2026-11-10): the four qualifications recorded at O3's acceptance (FND-O3-001) are corrected in place by recorded revisions only ([`o3r1-revision-record.md`](2_canonical_spec_artifacts/o3r1-revision-record.md)).
````

## R02 — FM-delta-sizing

- **Locator:** Front matter, O3 revision delta, sizing sentence (base line 5)
- **Qualification:** (b)
- **Finding:** FND-O3-001
- **Reason:** the figures labelled "X4's own mode" left out the spec-process part that X4's size.mjs counts; each figure is now stated by method, with both sets (FND-O3-001 (b))

**Old text**

````text
Sizing re-run by script on the final text (86 · 77 · 59 in X4's mode, so its conservative band exceeds the "about 85" trigger; 100 with the restated rows counted; the trigger decision is the operator's at O5).
````

**New text**

````text
Sizing re-run by script on the final text (87 · 78 · 60 by X4's method, spec-process counted, and 86 · 77 · 59 with the spec-process rows excluded, so the conservative band exceeds the "about 85" trigger either way; 101 and 100 with the restated rows counted; labels as corrected by O3r1; the trigger decision is the operator's at O5).
````

## R03 — FM-delta-o3r1

- **Locator:** Front matter, O3 revision delta, last sentence (base line 5): one O3r1 Delta sentence appended
- **Qualification:** (all)
- **Finding:** FND-O3-001
- **Reason:** the Status note and the one Delta sentence the dispatch requires for the O3r1 correction

**Old text**

````text
Every change is in [`o3-revision-record.md`](2_canonical_spec_artifacts/o3-revision-record.md).
````

**New text**

````text
Every change is in [`o3-revision-record.md`](2_canonical_spec_artifacts/o3-revision-record.md). **O3r1 correction (2026-11-10):** O3r1 corrected the four qualifications of O3's acceptance (FND-O3-001) by recorded revisions only, narrowing REQ-ARCH-1504 to term lists as Q-60 rules (other local-only files are an Appendix B.4 information item), labelling every sizing figure by method (X4's method counts the three spec-process rows and O3's script excludes them; [`o3r1-sizing.txt`](2_canonical_spec_artifacts/o3r1-sizing.txt)), pointing the FND-O2-135 link at the O2 acceptance record, and listing Q-1 to Q-62 in Appendix B.1 and §0.3 ([`o3r1-revision-record.md`](2_canonical_spec_artifacts/o3r1-revision-record.md)).
````

## R04 — FM-synth-range

- **Locator:** Front matter, Synthesized from, decisions register (base line 8)
- **Qualification:** (d)
- **Finding:** FND-O3-001
- **Reason:** Appendix B.1, §0.3 and the front matter listed Q-1 to Q-58 although O3 applies Q-59 to Q-62 (FND-O3-001 (d))

**Old text**

````text
(Q-1 to Q-58 with every addendum; O3 also applies Q-59 to Q-62)
````

**New text**

````text
(Q-1 to Q-62 with every addendum: O1 synthesized from Q-1 to Q-58, and O3 applies Q-59 to Q-62)
````

## R05 — S03-range

- **Locator:** §0.3 Decision register summary, first sentence (base line 245)
- **Qualification:** (d)
- **Finding:** FND-O3-001
- **Reason:** Appendix B.1, §0.3 and the front matter listed Q-1 to Q-58 although O3 applies Q-59 to Q-62 (FND-O3-001 (d))

**Old text**

````text
Operator rulings Q-1 to Q-58 are listed in Appendix B.1.
````

**New text**

````text
Operator rulings Q-1 to Q-62 are listed in Appendix B.1.
````

## R06 — S32-size-intro

- **Locator:** §3.2 Size, lead paragraph (base line 832)
- **Qualification:** (b)
- **Finding:** FND-O3-001
- **Reason:** the figures labelled "X4's own mode" left out the spec-process part that X4's size.mjs counts; each figure is now stated by method, with both sets (FND-O3-001 (b))

**Old text**

````text
X4's own engineered/behavioural classification for every row X4 placed, Appendix A's parts and tiers; FND-O2-054):
````

**New text**

````text
X4's own engineered/behavioural classification for every row X4 placed, Appendix A's parts and tiers; FND-O2-054). O3's script leaves out the three C0 rows that Appendix A places under `spec-process` (REQ-PLAT-605, -615 and -619), which X4's own `size.mjs` counts as a part (`sizing.txt`: "spec-process e0/b3"). Each figure below is therefore given two ways, by X4's method with spec-process counted and with the spec-process rows excluded, as O3r1 re-derived them ([`o3r1-sizing.txt`](2_canonical_spec_artifacts/o3r1-sizing.txt); FND-O3-001):
````

## R07 — S32-size-zero

- **Locator:** §3.2 Size, bullet "POS and SCOPE rows counted as zero" (base line 833)
- **Qualification:** (b)
- **Finding:** FND-O3-001
- **Reason:** the figures labelled "X4's own mode" left out the spec-process part that X4's size.mjs counts; each figure is now stated by method, with both sets (FND-O3-001 (b))

**Old text**

````text
- **With the POS and SCOPE rows counted as zero tickets (X4's assumption):** 86 · 77 · 59 at the bands (20,10) · (25,12) · (30,15), against 85 · 77 · 60 for the O1 draft. The O2 mvp-realism lens, recomputing in memory with O1's 26 rows as behavioural, found 85/76/60 → 87/78/61.
````

**New text**

````text
- **With the POS and SCOPE rows counted as zero tickets (X4's assumption):** 87 · 78 · 60 by X4's method, spec-process counted, and 86 · 77 · 59 with the spec-process rows excluded, at the bands (20,10) · (25,12) · (30,15); for the O1 draft, 86 · 78 · 61 and 85 · 77 · 60. The O2 mvp-realism lens, recomputing in memory with O1's 26 rows as behavioural, found 85/76/60 → 87/78/61; its starting point is X4's own figures, which count the spec-process part.
````

## R08 — S32-size-beh

- **Locator:** §3.2 Size, bullet "POS and SCOPE rows counted as behavioural" (base line 834)
- **Qualification:** (b)
- **Finding:** FND-O3-001
- **Reason:** the figures labelled "X4's own mode" left out the spec-process part that X4's size.mjs counts; each figure is now stated by method, with both sets (FND-O3-001 (b))

**Old text**

````text
- **With the POS and SCOPE rows counted as behavioural:** 100 · 89 · 68 (the lens:
````

**New text**

````text
- **With the POS and SCOPE rows counted as behavioural:** 101 · 90 · 69 by X4's method, spec-process counted, and 100 · 89 · 68 with the spec-process rows excluded (the lens:
````

## R09 — S32-trigger

- **Locator:** §3.2 Size, bullet "The trigger" (base line 836)
- **Qualification:** (b)
- **Finding:** FND-O3-001
- **Reason:** the figures labelled "X4's own mode" left out the spec-process part that X4's size.mjs counts; each figure is now stated by method, with both sets (FND-O3-001 (b))

**Old text**

````text
At the conservative band X4's own mode now gives 86, which exceeds "about 85" (the lens found 87); with the POS and SCOPE rows counted it gives 100. Whether it fires, or the threshold's basis is restated,
````

**New text**

````text
At the conservative band, with the POS and SCOPE rows counted as zero, X4's method with spec-process counted gives 87 and the count with the spec-process rows excluded gives 86 (the lens found 87); with the POS and SCOPE rows counted they give 101 and 100. The conservative band exceeds "about 85" either way. Whether the trigger fires, or the threshold's basis is restated,
````

## R10 — S32-fallback-proxy

- **Locator:** §3.2 Q-56 ruling, fallback bullet, 1a proxy (base line 842)
- **Qualification:** (b)
- **Finding:** FND-O3-001
- **Reason:** the figures labelled "X4's own mode" left out the spec-process part that X4's size.mjs counts; each figure is now stated by method, with both sets (FND-O3-001 (b))

**Old text**

````text
Its proxy, the 596 C0 rows that carry a GATE-LIVE-0 hook, already sizes at 58 · 52 · 43 tickets at the three bands (68 · 61 · 49 with the POS/SCOPE rows counted), and the true closure is larger (O6 computes it).
````

**New text**

````text
Its proxy, the C0 rows that carry a GATE-LIVE-0 hook, is 596 rows with the spec-process rows excluded, already sizing at 58 · 52 · 43 tickets at the three bands (68 · 61 · 49 with the POS/SCOPE rows counted), and 597 rows by X4's method, spec-process counted (REQ-PLAT-615 carries a G0 hook), sizing at 59 · 53 · 44 (69 · 62 · 50); the true closure is larger (O6 computes it).
````

## R11 — LV11-row

- **Locator:** §3.4 live-leg table, LV-11 row (base line 900)
- **Qualification:** (a)
- **Finding:** FND-O3-001
- **Reason:** Q-60 rules on term lists only; the widened clause conflicted with the promoted hash-local-inputs.sh output and with REQ-ARCH-1504's own "one historical record" claim (FND-O3-001 (a))

**Old text**

````text
| LV-11 | On the operator's local runner, never hosted CI (`live-legs.csv`:12; REQ-SCOPE-103): the real pipeline over the real artifacts: package-graph mutants, API reports, floor and licence admission, sweeps, the composition census with a missing-binder mutant, NFT benchmark tickets (OBS-R2-001/002 on macOS, OBS-K3-004, OBS-S3-001, OBS-S4-002); CI-11a runs the conformance kits | 0, 1 | none |
````

**New text**

````text
| LV-11 | On the operator's local runner, never hosted CI (`live-legs.csv`:12; REQ-SCOPE-103): the real pipeline over the real artifacts: package-graph mutants, API reports, floor and licence admission, sweeps (including REQ-ARCH-1504's location-only check for the current term list's digest), the composition census with a missing-binder mutant, NFT benchmark tickets (OBS-R2-001/002 on macOS, OBS-K3-004, OBS-S3-001, OBS-S4-002); CI-11a runs the conformance kits | 0, 1 | none |
````

## R12 — REQ-ARCH-1201/body

- **Locator:** §3.11 REQ-ARCH-1201 (body row; base line 1064)
- **Qualification:** (b)
- **Finding:** FND-O3-001
- **Reason:** the figures labelled "X4's own mode" left out the spec-process part that X4's size.mjs counts; each figure is now stated by method, with both sets (FND-O3-001 (b))

**Old text**

````text
| <a id="req-req-arch-1201"></a>REQ-ARCH-1201 | Build round 1 is ordered spine-first inside the pre-G0 build set. The pre-G0 build set is the dependency closure of the GATE-LIVE-0 legs, not the 178 spine rows alone, which cannot run LV-01 or LV-02 by themselves. Its proxy is the 596 C0 rows that carry a GATE-LIVE-0 hook (`sizing-o3.txt`). The closure is larger, because it also holds the rows those rows depend on that carry no G0 hook, and O6 computes it at decomposition. Within it the spine rows (the C0 requirements marked `x4_spine`: a live-executed source layer or a fixed-ruling C0 placement) land first. GATE-LIVE-0 closes only the spine rows whose legs run at that gate (REQ-ARCH-1300: 118 of 178), the other spine rows close at GATE-LIVE-1 (44), on the Linux leg only (5, conditional on a Linux claim) or at no live gate (11), and the round exits only at GATE-LIVE-1 under REQ-ARCH-1502 *(X4:943)* | spec (no round) | engineered |  | **revised** (SR-02; O3, FND-O2-053) |
````

**New text**

````text
| <a id="req-req-arch-1201"></a>REQ-ARCH-1201 | Build round 1 is ordered spine-first inside the pre-G0 build set. The pre-G0 build set is the dependency closure of the GATE-LIVE-0 legs, not the 178 spine rows alone, which cannot run LV-01 or LV-02 by themselves. Its proxy is the C0 rows that carry a GATE-LIVE-0 hook: 596 with the spec-process rows excluded (`sizing-o3.txt`), and 597 with the spec-process row REQ-PLAT-615 counted, as X4's method counts it (`o3r1-sizing.txt`). The closure is larger, because it also holds the rows those rows depend on that carry no G0 hook, and O6 computes it at decomposition. Within it the spine rows (the C0 requirements marked `x4_spine`: a live-executed source layer or a fixed-ruling C0 placement) land first. GATE-LIVE-0 closes only the spine rows whose legs run at that gate (REQ-ARCH-1300: 118 of 178), the other spine rows close at GATE-LIVE-1 (44), on the Linux leg only (5, conditional on a Linux claim) or at no live gate (11), and the round exits only at GATE-LIVE-1 under REQ-ARCH-1502 *(X4:943)* | spec (no round) | engineered |  | **revised** (SR-02; O3, FND-O2-053; O3r1, FND-O3-001) |
````

## R13 — REQ-ARCH-1504/body

- **Locator:** §13.7 REQ-ARCH-1504 (body row; base line 4741)
- **Qualification:** (a)
- **Finding:** FND-O3-001
- **Reason:** Q-60 rules on term lists only; the widened clause conflicted with the promoted hash-local-inputs.sh output and with REQ-ARCH-1504's own "one historical record" claim (FND-O3-001 (a))

**Old text**

````text
| <a id="req-req-arch-1504"></a>REQ-ARCH-1504 | No file committed after Q-60 (2026-11-10) records an unkeyed digest or a byte length of a local-only term list, or of any other file under `local-only-docs/`; such a record states only presence and, for a term list, its term count (Q-60). The one historical record, `docs/research/A1_artifacts/local-input-hashes.txt` line 41, is superseded by A1's 2026-11-10 addendum and is exempt by path until the publication-time decision on purging it, because Q-60 left history in place. `docs/planning/tools/hash-local-inputs.sh` is the promoted tool that reports term lists this way. LV-11 checks, locally and by location only, that no tracked file other than that exempt line contains the current term list's SHA-256 digest *(O3; FND-O2-123)* | C0 · 1 | fixture-verified | LV-11 CI · G0 and G1 | **new** (O3; FND-O2-123) |
````

**New text**

````text
| <a id="req-req-arch-1504"></a>REQ-ARCH-1504 | No file committed after Q-60 (2026-11-10) records an unkeyed digest or a byte length of a local-only term list; such a record states only the term list's presence and its term count (Q-60). The historical term-list record that Q-60 names, `docs/research/A1_artifacts/local-input-hashes.txt` line 41, is superseded by A1's 2026-11-10 addendum and is exempt by path until the publication-time decision on purging it, because Q-60 left history in place. `docs/planning/tools/hash-local-inputs.sh` is the promoted tool that reports term lists this way. Q-60 rules on term lists only, so this requirement does not govern digests or byte lengths of other local-only files, which pre-Q-60 records and that tool's output still contain (Appendix B.4 information item). LV-11 checks, locally and by location only, that no tracked file other than that exempt line contains the current term list's SHA-256 digest *(O3; FND-O2-123; O3r1, FND-O3-001)* | C0 · 1 | fixture-verified | LV-11 CI · G0 and G1 | **revised** (new in O3, FND-O2-123; O3r1, FND-O3-001) |
````

## R14 — S16-T10

- **Locator:** §16 thesis table, T10 row (base line 4901)
- **Qualification:** (b)
- **Finding:** FND-O3-001
- **Reason:** the figures labelled "X4's own mode" left out the spec-process part that X4's size.mjs counts; each figure is now stated by method, with both sets (FND-O3-001 (b))

**Old text**

````text
86 · 77 · 59 tickets by O3's re-run of X4's formula (100 with the restated rows counted; §3.2)
````

**New text**

````text
87 · 78 · 60 tickets by X4's method with spec-process counted, 86 · 77 · 59 with the spec-process rows excluded (101 and 100 with the restated rows counted; §3.2)
````

## R15 — REQ-ARCH-1201/appx

- **Locator:** REQ-ARCH-1201 (Appendix A row; base line 5086)
- **Qualification:** (b)
- **Finding:** FND-O3-001
- **Reason:** the figures labelled "X4's own mode" left out the spec-process part that X4's size.mjs counts; each figure is now stated by method, with both sets (FND-O3-001 (b))

**Old text**

````text
| REQ-ARCH-1201 | [§3](#req-req-arch-1201) | engineered: spec review of this text at O2 and the O4 readiness audit | spec-process | spec | — | engineered | revised | O3 (FND-O2-053): spine-first is a priority order inside the dependency closure of the GATE-LIVE-0 legs; 1a is that closure, not the spine filter |
````

**New text**

````text
| REQ-ARCH-1201 | [§3](#req-req-arch-1201) | engineered: spec review of this text at O2 and the O4 readiness audit | spec-process | spec | — | engineered | revised | O3 (FND-O2-053): spine-first is a priority order inside the dependency closure of the GATE-LIVE-0 legs; 1a is that closure, not the spine filter; O3r1 (FND-O3-001): the proxy count labelled by method (596 with the spec-process rows excluded, 597 with them) |
````

## R16 — REQ-ARCH-1504/appx

- **Locator:** REQ-ARCH-1504 (Appendix A row; base line 5113)
- **Qualification:** (a)
- **Finding:** FND-O3-001
- **Reason:** Q-60 rules on term lists only; the widened clause conflicted with the promoted hash-local-inputs.sh output and with REQ-ARCH-1504's own "one historical record" claim (FND-O3-001 (a))

**Old text**

````text
| REQ-ARCH-1504 | [§13.7](#req-req-arch-1504) | LV-11 CI · G-LIVE-0 and G-LIVE-1 (location-only digest check on the operator's local runner) | platform | C0 | 1 | fixture-verified | adopted | O3 (FND-O2-123): new requirement on O3's block REQ-ARCH-1500–1599; Q-60 ruling (fix forward): presence and term count only, never a digest; the historical A1 line is exempt by path until the publication-time purge decision (peer M3) |
````

**New text**

````text
| REQ-ARCH-1504 | [§13.7](#req-req-arch-1504) | LV-11 CI · G-LIVE-0 and G-LIVE-1 (location-only digest check on the operator's local runner) | platform | C0 | 1 | fixture-verified | revised | O3 (FND-O2-123): new requirement on O3's block REQ-ARCH-1500–1599; Q-60 ruling (fix forward): presence and term count only, never a digest; the historical A1 line is exempt by path until the publication-time purge decision (peer M3); O3r1 (FND-O3-001): narrowed to term lists as Q-60 rules, and other local-only files are an Appendix B.4 information item |
````

## R17 — B1-heading

- **Locator:** Appendix B.1 heading (base line 7288)
- **Qualification:** (d)
- **Finding:** FND-O3-001
- **Reason:** Appendix B.1, §0.3 and the front matter listed Q-1 to Q-58 although O3 applies Q-59 to Q-62 (FND-O3-001 (d))

**Old text**

````text
### B.1 Operator rulings Q-1 to Q-58 (DECISIONS.md;
````

**New text**

````text
### B.1 Operator rulings Q-1 to Q-62 (DECISIONS.md;
````

## R18 — B1-rows

- **Locator:** Appendix B.1 table, after the Q-58 row (base line 7327): rows Q-59 to Q-62
- **Qualification:** (d)
- **Finding:** FND-O3-001
- **Reason:** Appendix B.1, §0.3 and the front matter listed Q-1 to Q-58 although O3 applies Q-59 to Q-62 (FND-O3-001 (d))

**Old text**

````text
| Q-58 | Linux runner leg LV-12 and the Windows refusal check LV-14: scope, caps and supply terms; each push asked separately | binds §3.7 |
````

**New text**

````text
| Q-58 | Linux runner leg LV-12 and the Windows refusal check LV-14: scope, caps and supply terms; each push asked separately | binds §3.7 |
| Q-59 | Bounded positioning reads before ratification (2026-11-10): the read-only completion unit P12r1 does the eight positioning and composition reads by shell GET only, alongside O3, and O4 waits on it | applied: P12r1's results folded in O3's fold phase (§1.3, REQ-POS-1402) |
| Q-60 | The committed term-list digest is fixed forward (2026-11-10): a spec rule recording only presence and term count, a promoted fixed hash tool and a dated A1 addendum; no history rewrite, and any purge is decided at publication | binds §13.7 (REQ-ARCH-1504, term lists only); the purge decision is at publication (Appendix B.4) |
| Q-61 | Published surfaces use neutral wording for the confidentiality invariant (2026-11-10); the generic wording stays in internal hand-offs and build prompts only | binds §13.5, REQ-SCOPE-112 and OL-073 |
| Q-62 | Landscape corrections (2026-11-10): one dated addendum for OpenCode 2.0 (vendor-page evidence, not re-read in code) and a neutral restatement of a §3.3 phrase, whose lines join the publication-time purge list; FND-A4-002 and FND-A1-010 close as accept | applied by the coordinator: the dated landscape addendum (2026-11-10), and the two closing rows appended after the O3 merge (Appendix E.5) |
````

## R19 — B4-O1Q4

- **Locator:** Appendix B.4 O1-Q4, question (base line 7511)
- **Qualification:** (b)
- **Finding:** FND-O3-001
- **Reason:** the figures labelled "X4's own mode" left out the spec-process part that X4's size.mjs counts; each figure is now stated by method, with both sets (FND-O3-001 (b))

**Old text**

````text
Re-run by script on the final revision, X4's per-part method gives 86 · 77 · 59 tickets, so its conservative band exceeds the 60–85 band's top; with the POS and SCOPE rows counted it gives 100 (O2-Q4). Confirm round 1 as these 953 requirements?" (Corrected by O3; FND-O2-054.)
````

**New text**

````text
Re-run by script on the final revision, X4's per-part method gives 87 · 78 · 60 tickets with its spec-process part counted and 86 · 77 · 59 with the three spec-process rows excluded, so its conservative band exceeds the 60–85 band's top either way; with the POS and SCOPE rows counted it gives 101 and 100 (O2-Q4). Confirm round 1 as these 953 requirements?" (Corrected by O3; FND-O2-054. Sizing labels corrected by O3r1; FND-O3-001.)
````

## R20 — B4-O2Q4-q

- **Locator:** Appendix B.4 O2-Q4, question, sizing sentences (base line 7521)
- **Qualification:** (b)
- **Finding:** FND-O3-001
- **Reason:** the figures labelled "X4's own mode" left out the spec-process part that X4's size.mjs counts; each figure is now stated by method, with both sets (FND-O3-001 (b))

**Old text**

````text
Re-running X4's own sizing formula over the final revised round 1 gives 86 · 77 · 59 tickets at the three bands, counting the 140 restated POS and SCOPE rows as zero, so X4's own mode at the conservative band (86) exceeds the trigger. The O2 lens's in-memory count was 87 · 78 · 61. Counting those rows as behavioural gives 100 at the conservative band.
````

**New text**

````text
Re-running X4's own sizing formula over the final revised round 1, counting the 140 restated POS and SCOPE rows as zero, gives 87 · 78 · 60 tickets at the three bands by X4's method, which counts the three spec-process rows as a part, and 86 · 77 · 59 with those rows excluded, so the conservative band (87 or 86) exceeds the trigger either way. The O2 lens's in-memory count was 87 · 78 · 61. Counting the POS and SCOPE rows as behavioural gives 101 or 100 at the conservative band.
````

## R21 — B4-O2Q4-proxy

- **Locator:** Appendix B.4 O2-Q4, question, 1a proxy (base line 7521)
- **Qualification:** (b)
- **Finding:** FND-O3-001
- **Reason:** the figures labelled "X4's own mode" left out the spec-process part that X4's size.mjs counts; each figure is now stated by method, with both sets (FND-O3-001 (b))

**Old text**

````text
Its proxy, the 596 rows that carry a G0 hook, already sizes at 58 · 52 · 43 tickets, and the closure is larger. How should the trigger be read?"
````

**New text**

````text
Its proxy, the rows that carry a G0 hook (596 with the spec-process rows excluded, 597 with them), already sizes at 58 · 52 · 43 tickets (59 · 53 · 44 with them), and the closure is larger. How should the trigger be read?"
````

## R22 — B4-O2Q4-B

- **Locator:** Appendix B.4 O2-Q4, option (B) (base line 7524)
- **Qualification:** (b)
- **Finding:** FND-O3-001
- **Reason:** the figures labelled "X4's own mode" left out the spec-process part that X4's size.mjs counts; each figure is now stated by method, with both sets (FND-O3-001 (b))

**Old text**

````text
(86 at the conservative band by O3's script; 87 by the lens)
````

**New text**

````text
(87 at the conservative band by X4's method, spec-process counted, and 86 with the spec-process rows excluded; 87 by the lens)
````

## R23 — B4-O2Q4-rec

- **Locator:** Appendix B.4 O2-Q4, recommendation (base line 7525)
- **Qualification:** (b)
- **Finding:** FND-O3-001
- **Reason:** the figures labelled "X4's own mode" left out the spec-process part that X4's size.mjs counts; each figure is now stated by method, with both sets (FND-O3-001 (b))

**Old text**

````text
  - *Recommendation:* none from O3; the bounded facts are above (`sizing-o3.txt`).
````

**New text**

````text
  - *Recommendation:* none from O3 or O3r1; the bounded facts are above (`sizing-o3.txt`; both figure sets in `o3r1-sizing.txt`).
````

## R24 — B4-info-localonly

- **Locator:** Appendix B.4, after the overlap-matrix information item (base line 7543): one new information item
- **Qualification:** (a)
- **Finding:** FND-O3-001
- **Reason:** Q-60 rules on term lists only; the widened clause conflicted with the promoted hash-local-inputs.sh output and with REQ-ARCH-1504's own "one historical record" claim (FND-O3-001 (a))

**Old text**

````text
- **Information item for O5 (no decision asked): the overlap matrix (FND-O2-113, FND-P12-012).** Q-59's eight reads re-checked the five closest incumbents and the screen-later rows in code at current pins (P12r1), and REQ-POS-1402's re-check was executed within them. The rest of the 31-row P12 §5 overlap matrix is still at its wave-1 pins and was not re-derived. O6 re-derives it at build round 2's release-fact reads, before the four-leg demonstration (T8's acceptance evidence).
````

**New text**

````text
- **Information item for O5 (no decision asked): the overlap matrix (FND-O2-113, FND-P12-012).** Q-59's eight reads re-checked the five closest incumbents and the screen-later rows in code at current pins (P12r1), and REQ-POS-1402's re-check was executed within them. The rest of the 31-row P12 §5 overlap matrix is still at its wave-1 pins and was not re-derived. O6 re-derives it at build round 2's release-fact reads, before the four-leg demonstration (T8's acceptance evidence).
- **Information item for O5 (no decision asked): digests of other local-only files (O3r1; FND-O3-001).** Q-60 rules on the term list, and REQ-ARCH-1504 governs term lists only. Digests of other local-only files appear in pre-Q-60 records, such as `docs/research/A1_artifacts/local-input-hashes.txt` outside line 41 and `docs/research/A4_artifacts/pins.md`. The promoted `docs/planning/tools/hash-local-inputs.sh` still prints digests and byte lengths of other local-only files: a SHA-256 and byte length for any top-level file other than the term list, an aggregate SHA-256 per directory and, with `--key`, per-file SHA-256s. Q-60 does not govern them, and no rule is added for them. They are listed for the publication-time purge decision that Q-60 opened.
````

## R25 — E-FND-O2-053

- **Locator:** Appendix E.1, FND-O2-053 row (base line 7844)
- **Qualification:** (b)
- **Finding:** FND-O3-001
- **Reason:** the figures labelled "X4's own mode" left out the spec-process part that X4's size.mjs counts; each figure is now stated by method, with both sets (FND-O3-001 (b))

**Old text**

````text
| [FND-O2-053](planning/reviews/O2_reviews.md#fnd-o2-053) | mvp-realism L1 | major | The spine is not a buildable subset, so spine-first order and the 1a fallback cannot run as written | **adapt** | REQ-ARCH-1201 and the 1a fallback restated: the pre-G0 set and 1a are the dependency closure of the GATE-LIVE-0 legs (proxy: 596 rows with a G0 hook, 58 · 52 · 43 tickets; the closure is larger and O6 computes it), with the spine as the priority order inside it; the material growth of 1a goes to O5 with O2-Q4 | §3.11 REQ-ARCH-1201; §3.2 fallback; Appendix B.4 O2-Q4 |
````

**New text**

````text
| [FND-O2-053](planning/reviews/O2_reviews.md#fnd-o2-053) | mvp-realism L1 | major | The spine is not a buildable subset, so spine-first order and the 1a fallback cannot run as written | **adapt** | REQ-ARCH-1201 and the 1a fallback restated: the pre-G0 set and 1a are the dependency closure of the GATE-LIVE-0 legs (proxy: the rows with a G0 hook, 596 and 58 · 52 · 43 tickets with the spec-process rows excluded, 597 and 59 · 53 · 44 by X4's method, spec-process counted; the closure is larger and O6 computes it), with the spine as the priority order inside it; the material growth of 1a goes to O5 with O2-Q4 | §3.11 REQ-ARCH-1201; §3.2 fallback; Appendix B.4 O2-Q4 |
````

## R26 — E-FND-O2-054

- **Locator:** Appendix E.1, FND-O2-054 row (base line 7845)
- **Qualification:** (b)
- **Finding:** FND-O3-001
- **Reason:** the figures labelled "X4's own mode" left out the spec-process part that X4's size.mjs counts; each figure is now stated by method, with both sets (FND-O3-001 (b))

**Old text**

````text
| [FND-O2-054](planning/reviews/O2_reviews.md#fnd-o2-054) | mvp-realism L2 | major | The spec's own sizing method does not support its round-1 size claims; the conservative band already trips Q-56's fallback trigger | **adapt** | sizing re-run by script on the final text (86 · 77 · 59 in X4 mode, whose conservative band exceeds the trigger; 100 with POS/SCOPE counted), the trigger basis stated (implementation tickets only), O1-Q4 arithmetic corrected (934/929 after O3; 927/922 before); whether the trigger fires is carried to O5 as O2-Q4 | §3.2 size; sizing-o3.txt; Appendix B.4 O1-Q4 and O2-Q4 |
````

**New text**

````text
| [FND-O2-054](planning/reviews/O2_reviews.md#fnd-o2-054) | mvp-realism L2 | major | The spec's own sizing method does not support its round-1 size claims; the conservative band already trips Q-56's fallback trigger | **adapt** | sizing re-run by script on the final text (87 · 78 · 60 by X4's method, spec-process counted, and 86 · 77 · 59 with the spec-process rows excluded, so the conservative band exceeds the trigger either way; 101 and 100 with POS/SCOPE counted; labels corrected by O3r1, FND-O3-001), the trigger basis stated (implementation tickets only), O1-Q4 arithmetic corrected (934/929 after O3; 927/922 before); whether the trigger fires is carried to O5 as O2-Q4 | §3.2 size; sizing-o3.txt; o3r1-sizing.txt; Appendix B.4 O1-Q4 and O2-Q4 |
````

## R27 — E-FND-O2-135-link

- **Locator:** Appendix E.1, FND-O2-135 row, finding link (base line 7926)
- **Qualification:** (c)
- **Finding:** FND-O3-001
- **Reason:** O2_reviews.md has no #fnd-o2-135 anchor; the O2 acceptance record holds FND-O2-135, and the register row's evidence names it first (FND-O3-001 (c))

**Old text**

````text
[FND-O2-135](planning/reviews/O2_reviews.md#fnd-o2-135)
````

**New text**

````text
[FND-O2-135](planning/reviews/2026-11-10_O2_acceptance.md)
````

## Re-derivation and checks

- **Sizing (qualification b).** Both figure sets were re-derived in memory by `docs/planning/work/O3r1/size-o3r1.mjs`, which reads X4's `size.mjs` formula and O3's `size-o3.mjs` rules and runs neither script. Its output is [`o3r1-sizing.txt`](o3r1-sizing.txt).
  - The only difference between the two sets is whether the three C0 rows that Appendix A places under `spec-process` (REQ-PLAT-605, -615 and -619) count as a part. X4's own `size.mjs` counts spec-process as a part (X4 `sizing.txt`: "spec-process e0/b3"). O3's `size-o3.mjs` filters `part !== 'spec-process'`.
  - **X4's method, spec-process counted:** 87 · 78 · 60 with POS/SCOPE counted 0, and 101 · 90 · 69 behavioural. The G0-hook proxy is 597 rows, sizing at 59 · 53 · 44 (69 · 62 · 50). For the O1 base the figures are 86 · 78 · 61 and 101 · 90 · 70.
  - **Spec-process rows excluded:** 86 · 77 · 59 and 100 · 89 · 68. The G0-hook proxy is 596 rows, sizing at 58 · 52 · 43 (68 · 61 · 49). For the O1 base: 85 · 77 · 60 and 100 · 89 · 69. These equal `sizing-o3.txt` and the output of `size-o3.mjs`'s exported `sizing()`, imported as a cross-check.
  - These equal the acceptance reviewer's figures (87 · 78 · 60 and 101 · 90 · 69; O1 base 86 · 78 · 61). The control, X4's own placement through the same code path, gives X4's stated 85 · 76 · 60.
  - Appendix A's parts, tiers and layers are unchanged by O3r1, so the figures are the same for the base and for the revision.
  - **Trigger.** At the conservative band (20,10), both sets exceed Q-56's "about 85" in either POS/SCOPE mode. O3r1 leaves the decision to the operator at O5 (O2-Q4) and does not pre-answer it.
- **Checks.** `docs/planning/work/O3r1/check.mjs` (results below) confirms that:
  - the record replays byte for byte;
  - every listed locator carries its fix;
  - no "Q-1 to Q-58" remains except the historical O1 clause;
  - no relative link is broken (`docs/planning/work/O3r1/links.mjs`);
  - the stated counts hold: 2,333 ids, C0 953, tiers and the §0.2 family table, Appendix E's 403 rows and their tally.

**Check results** (run 2026-11-11T00:05Z, after the last revision; the spec bytes are unchanged since):
- **`check.mjs`: all PASS, 54 checks.** The record replays byte for byte onto `54b86da3…`. Each old text occurs once in the base and once at application, and no two overlap.
  - Qualifications (a) to (d) hold at every listed locator.
  - Links: 0 broken of 4,340 relative links, 4,160 of them with `#`. The base had 4,336 and 4,161, with the one broken FND-O2-135 link. The four added links point at O3r1 artifacts; the FND-O2-135 link no longer has a fragment.
  - Ids: 2,333 in the body and in Appendix A, sets equal. Tiers: C0 953, C1 1,043, C2 270, C3 27, spec 40. The §0.2 table matches cell for cell.
  - Appendix A: no hook, part, tier, round or layer changed. The only disposition change is REQ-ARCH-1504, `adopted` → `revised`.
  - Appendix E: 403 rows, 316 / 62 / 5 / 20, unchanged.
- **`node docs/planning/tools/check-citations.mjs docs/2_canonical_spec.md`:** 0 unique citations, 0 FAIL. It was run with git's network transports disallowed and auto-gc off; the base also has 0.
- **Register tools:** `csvcheck.mjs` gives findings.csv 1 row, superseding 1 (FND-O3-001), new 0, exit 0. `landcheck.mjs` gives 0.
- **Hygiene:** the term grep over the spec and the O3r1 artifacts prints nothing (clean). `confidentiality-sweep.sh` is clean, and `secrets-sweep.mjs` reports 0 hits.

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | What exact recorded revisions settle FND-O3-001's four qualifications without changing anything else: (a) REQ-ARCH-1504 narrowed to term lists with LV-11 to match; (b) the sizing label with both figure sets; (c) the FND-O2-135 anchor; (d) Q-59 to Q-62 in B.1 and §0.3 | (a) R11, R13, R16, R24; (b) R02, R06–R10, R12, R14, R15, R19–R23, R25, R26; (c) R27; (d) R04, R05, R17, R18; front-matter notes R01, R03 | answered |

## What I did not examine

- **Local-only files.** I did not open, hash or measure any local-only file, and I did not run `hash-local-inputs.sh`. The B.4 item's account of what that tool prints rests on reading its source. Its account of the pre-Q-60 records rests on reading `docs/research/A1_artifacts/local-input-hashes.txt` and `docs/research/A4_artifacts/pins.md`, with every digest redacted before display. Out of scope: rule 4 of the dispatch.
- **Other carriers.** I did not sweep the tracked tree for other files that hold digests of other local-only files. A location-only scan would need those digests, which I may not compute, so the B.4 item names its examples with "such as". The same limit applies to whether any other historical record of a term-list digest exists. REQ-ARCH-1504 now names "the historical term-list record that Q-60 names" and makes no uniqueness claim. Disposition: the publication-time purge decision (Q-60, Q-62).
- **The lens's method.** I did not re-run the O2 lens's in-memory count (87/78/61). The phrase "from X4's own figures (which count the spec-process part)" rests on the lens claim in `docs/planning/reviews/O2_reviews.md` (FND-O2-054: "reproduces 85/76/60", X4's stated figures) and on X4's `sizing.txt`.
- **R-01.** The R-01 risk row (§15) still says "after synthesis round 1 holds 946 C0 requirements … about 60–85 tickets". These are the O1 synthesis count and X4's own band, not O3's sizing labels, so they fall outside the four qualifications and are unchanged. Deferred to O4.
- **Other O3 text.** I did not re-review any O3 text outside the locators listed above.

## Open questions

1. **Coordinator: the REQ-ARCH-1201 map row.** REQ-ARCH-1201's text changed, so `o3r1-requirement-map-proposals.md` lists it as the dispatch requires. It is field-for-field identical to the register's current last row, because the register has no text column and the row is already `revised`. Applying it, or skipping it as a no-op, is the coordinator's call.
2. **Coordinator: pasting the tool's output into O4 reports.** The promoted tool's header says its output "can be pasted into committed notes and audit reports (O4)". With REQ-ARCH-1504 narrowed, that no longer breaches the rule. A pasted report would still commit digests of other local-only files after Q-60, and they would join the publication-time purge list in the B.4 item. Whether O4 pastes it is the coordinator's decision; no operator row is needed.
3. **O4: the R-01 figures.** O4 should decide whether R-01's "946" (true at O1 synthesis; C0 is now 953) needs a restatement.

## Spec requirements emitted

None. O3r1 has no allocated block and emits no new id. It revises the text of two existing requirements:
- REQ-ARCH-1504 (§13.7): narrowed to term lists as Q-60 rules. It is now marked `revised` in the body and in Appendix A.
- REQ-ARCH-1201 (§3.11): its G0-hook proxy count is labelled by method. It is already `revised` in both places.

The requirement ids stay at 2,333 and C0 at 953, with no tier, layer or part change.

## Proposed register entries

- **findings.csv:** one superseding FND-O3-001 row in [`o3r1-register-proposals.md`](o3r1-register-proposals.md). It is not repeated here, so a merge picks it up only once.
- **requirement-map.csv:** the rows in [`o3r1-requirement-map-proposals.md`](o3r1-requirement-map-proposals.md).
- **sources.csv, observation-obligations.csv, resource-log.csv:** none. O3r1 made no network read and no paid call, and opened no obligation.
