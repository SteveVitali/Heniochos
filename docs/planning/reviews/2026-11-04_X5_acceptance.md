# Risk register and landscape delta refresh — independent acceptance review

Recorded: 2026-11-04T08:46:02Z. The frozen recovery return was reviewed by a fresh, read-only Claude Code general-purpose context, agent `a3a34332d0231db57`, launched with explicit model `opus` and effort `xhigh`. Its own subagent transcript shows all 373 assistant entries on `claude-opus-5-5` at effort `xhigh`, from 2026-11-04T08:13:12Z to 08:44:25Z, using only Bash and Read.

**Result: 7 PASS / 5 PARTIAL / 0 FAIL — accept with recorded qualifications; no repair unit.** The coordinator accepts the frozen return on the exact target below. Shared-state merge and closure are recorded in the ledger and registers.

**Reviewed target**
- Primary `docs/research/X5_risks_landscape_delta.md`: SHA256 `de90aa9149a591954204304a57b04f67752615cdea1742e7575d11d5a37be8a2` (2,342,463 bytes, 1,768 lines; most of the size is CSV blocks).
- Final manifest `docs/research/X5_artifacts/final-manifest.json`: SHA256 `d6c1494a40d50d7afeb5eca354f529087672d4a2c0357b9e2426d0a1651924ed`.
- The manifest lists 355 own files: the primary, 12 artifacts, 283 recovery WIP files, 4 peer copies, 54 historical WIP files and the binding prompt. 342 of them are gitignored WIP and are never committed. The coordinator and the reviewer each checked all 355 against the bytes on disk and found them exact, with no unlisted own file. A gitignored coordinator snapshot of the 356 frozen files is kept outside Git.
- Allocation REQ-ARCH-1100–1199; REQ-ARCH-1100–1110 emitted.

**Provenance**
- **Paused first attempt.** A Devin worker reached its Phase-1 stop at the 2026-11-03 operator pause, with an unfrozen draft and no peer run. Its exact bytes are archived with a checkpoint manifest and were not used as evidence. The reviewer compared ten claims with that draft and found that, where they differ, the frozen version is the one the fresh evidence supports.
- **Recovery worker.** A fresh Claude Code general-purpose context, `a097f1ad478c7bead`, with all 526 assistant entries on `claude-opus-5-5` at `xhigh` from 06:02:13Z to 08:10:58Z. It used only Bash, Read, Write and Edit. Network reads were limited to gh api GET, git ls-remote, npm view and plain curl GET, with no model-mediated fetch tools. It froze at 08:10:01Z, and the manifest was written at 08:10:37Z.
- **Internal peer.** A separate read-only context, `a33d0a3e04bcaa937` (277 entries, `claude-opus-5-5` at `xhigh`; Bash and Read only), launched by the coordinator under the two-phase protocol. It tallied 2 PASS / 9 PARTIAL / 0 FAIL, with 7 major issues. The worker fixed every numbered issue and rebutted none; the dispositions are in note §15. The peer pass is critique only and confers no acceptance.
- **Launcher probe.** A read-only probe (`acc72c2144b9d2824`, 4 entries, `claude-opus-5-5` at `xhigh`) verified the launcher before the first launch.

**Coordinator checks on the frozen bytes**
- check-citations with the worker's allow list: 0 clone-form citations, 0 FAIL. Forge reads are cited by FR id, API path, ref, stamp and capture SHA256, by design.
- csvcheck: exit 0. 54 sources; 432 findings (17 new, 415 superseding); 34 observations (1 new, 33 superseding); 3 resource rows.
- landcheck: 0. Prefix check against current last rows: 448 superseding rows, 0 defects; 7 satisfied; no X5 owner.
- Term grep over note and artifacts: clean. Full confidentiality sweep: clean (50 terms). Credential sweep: at commit.
- All 54 historical WIP files match the pause checkpoint.

**Coordinator confirmation of the chronology qualification.** The S1 note was researched on 2026-10-21 on macOS 14.4, and Q-43 was ruled the same day. The frozen evidence's Apple table dates macOS 15, 26 and 27 to 2024-09-16, 2025-09-15 and 2026-09-14. All three majors therefore predate S1 and the ruling; only point release 27.2 (2026-10-26) is later. The bounded claim stands: no macOS release newer than 14.4 has been probed. X5-Q1 is presented with its timeliness worded accordingly.

**Recorded qualifications** (register row FND-X5-018 plus superseding qualification rows on FND-X5-004, FND-X5-005, FND-X5-008 and OBS-002; the frozen note is not edited):
1. **Changelog leg.** 49 moved A2-manifest rows and 69 register-pin rows are dispositioned no impact without a changelog fetch, which CONVENTIONS §10 step 2 requires. The fetch is routed to O1's pre-drafting delta (OBS-002). The reviewer's own changelog reads of several of these projects changed no disposition.
2. **Bun.** The Bun release bodies read were install stubs; Bun's release notes were never read. Bun 1.4.4's security fixes are unrecorded (D-064, D-106). L1 condition (c), the macOS SQLite half, and condition (g), the Bun half, are unverified rather than "not fired". F4's counter-evidence and What I did not examine #19 misdescribe that evidence. Routed to X4.
3. **macOS chronology** (F5, FND-X5-005, F14, R-12): all three majors predate S1 and Q-43, as confirmed above.
4. **AI SDK count.** "17 ai@7.0.x releases since their pins" is 15 (F8, R-02, FND-X5-008). D-020 and D-094 keep the stale "fix only" wording for ai@7.0.162, a residual of peer major 6.3.
5. **Keyed-row specificity** (dispatch addendum 3, minor). FND-P6-007, FND-R4-013, FND-H2-001 and FND-H2-013 carry duty-key paragraphs on protocols their claims do not mention. FND-A4-001's contribution covers only one of the three programs its claim names. Synthesis disregards that text.
6. **Observation qualifications.** OBS-A4-001's readout trigger is evidenced directly: R4.5d landed 2026-10-21, and PR #160 merged 2026-10-23. The disclosed method substitution on OBS-P9-005 and the section-only AGENTS.md read on OBS-P9-004 stay recorded.
7. **Hygiene.** The OBS-P4-003 landing cites forge reads in a quasi clone form; read it as FR-114 and FR-115. F17's Retrieved window should end at 07:43:47Z. §14's elapsed-time wording differs from the resource-log row, which runs to 08:06:13Z. The elapsed-minutes resource row has a blank unit cell (minutes).

**Scope of acceptance.** Acceptance confirms the landscape-delta and risk-register contract at the depth recorded. Seven routed observations are satisfied on evidence of the kind their required_evidence names: read or release records, verified element by element by the reviewer. No runtime, fixture, live or public behaviour is established. These remain open:
- the 26 other routed observations and OBS-X5-001;
- the macOS probes (OBS-S1-003);
- the runner-only Linux completion, whose inventory workflow is unapproved;
- the Q-50 build-round budget, which X4 re-presents;
- X4's G2 conditions;
- Q-23 at O5.

**Accounting.** Unit paid execution is 0. Worker, peer, reviewer and probe inference is unmeasured and recorded once each; this is not zero. The recorded program subtotal is unchanged at USD 0.6984160222 of 150, and the reserve at USD 58.9920819778 above the 40 floor. STOP-PAID is retained.

## Independent review (verbatim final report)

I recommend **accept with recorded qualifications**. I found nothing that contradicts a load-bearing claim and no failure of the unit contract, but several evidence legs are missing and a few wordings must be corrected. The tally is 7 PASS, 5 PARTIAL, 0 FAIL.

# X5 independent acceptance review (frozen recovery return)

**Bytes reviewed.** Nothing differs from the binding.
- Binding prompt SHA256 `bfddfe5e…bbf21c9`: matches. I read it in full.
- Primary `de90aa91…a37be8a2`: matches (2,342,463 bytes, 1,768 lines).
- Manifest `d6c1494a…651924ed`: matches.
- Recovery dispatch prompt `fd0d9588…0775` and Phase-2 message `bb93a31d…b69b`: match. Both read in full, along with the brief.
- I recomputed all 355 manifest entries, not a sample: 355/355 match on bytes and SHA256.
- The 356-file snapshot under `_coordinator/X5-frozen-20261104T081134Z/` matches all 355 entries.
- There is no unlisted own file under `docs/planning/work/X5/` or `docs/research/X5_artifacts/`.

## 1. Verdicts

### Group 1 — Landscape delta completeness: PASS
- All 199 rows of `X5_artifacts/delta-dispositions.csv` map exactly once onto the three fresh TSVs:
  - 87 A2-manifest rows, 93 register-pin rows and 19 probe rows;
  - no rows missing, unused or duplicated, and `delta_verbatim` equals the TSV text in every case.
- The artifact TSVs are byte-identical to `recovery/delta-check-*.tsv`, and FR-001 matches `3089b5a2…`.
- All 19 probe baselines equal `A2_artifacts/standards-baseline.txt` (2026-10-20T20:45:31Z); 7 changed.
- Each row has exactly one disposition. The tallies equal §3 (note L67–L72):
  - A2 manifest: 71 no impact / 1 addendum / 15 new finding;
  - register pins: 83 / 3 / 7;
  - probes: 18 / 0 / 1;
  - total: 172 / 4 / 23.
- No A2 row carries a LICENCE or ARCHIVED token. RENAMED appears only for `huggingface/OpenEnv`.

### Group 2 — Disposition correctness: PARTIAL
**Sample checked.** More than 20 no-impact rows: D-005, D-007, D-015, D-026, D-028, D-029, D-045, D-049–D-053, D-064–D-066, D-083, D-088, D-125, D-151–D-152, D-161, D-194–D-195. I also checked every addendum and new-finding basis (D-001, 009, 016–022, 054, 057, 060, 062, 063, 068, 084, 144, 162, 165, 188) against the saved captures.

**Evidence leg missing.** CONVENTIONS §10 step 2 and dispatch Produce §1 say "fetch the changelog of anything that moved". That was done only for the movers that bear on contracts or duties.
- 49 moved A2 rows (41 with a new release) and 69 register-pin rows are "no impact" on a generic "behaviour … not re-read" reason, with no changelog read.
- What I did not examine #13 frames this as the audit box, but a changelog fetch is one GET per project.

**My own changelog checks.** Live reads of openai-agents-js, Temporal TS v1.25.0, Restate TS v1.18.x, DBOS v5.4 and E2B 2.62.x, plus saved bodies for Deno 2.9.8, MCP TS SDK v2.4.0/1.32.2, goose and opencode, show nothing that changes a disposition.
- Temporal's "Breaking Changes" section is scoped to its `google-adk-agents` wrapper.
- Restate deprecates `enableLazyState`.

**Unrecorded item.** D-064 and D-106 (Bun bun-v1.4.3 → bun-v1.4.4) rest on GitHub release bodies that are install stubs linking to Bun's blog. I checked all four, 1.4.1–1.4.4.
- The blog was never read, so Bun 1.4.4's security fixes are not recorded. opencode v1.19.4's notes (FR-112) name them: Brotli, TLS, HTTP/1.1–3, WebSocket, fetch.
- This is not material to contracts: Bun is a C1 runtime, and 1.4.4 is past the floor.

**Stale reason.** D-020 and D-094 still say ai@7.0.162 is a "tool-approval continuation fix only". That contradicts F8's corrected reading (FR-199 `4d6d830`: durable WorkflowAgent telemetry).

**Positioning and contracts.** I found no unrecorded archival, rename, licence change, acquisition or protocol revision. "No delta alters positioning or contracts" (§3.4) holds at the stated depth.

### Group 3 — Named refresh duties: PARTIAL
**Recomputation.** I recomputed every age and floor-clear instant from the saved captures; zero defects.
- `release-age-advisories.tsv`: all 29 rows exact for publish instant, +7 days, age to two decimals, the yes/no column and newest-eligible per semver.
- F4: Node v26.13.0 published 2026-10-28T16:57:41Z, clears 2026-11-04T16:57:41Z; v26.12.1 is a security release in the dist index.
- F6: every "now clear" and "inside the floor" instant.
- F7: Harbor v0.25.0 published 2026-10-25T20:27:33Z; Langfuse v4.71.0 cleared 2026-11-03T15:03:06Z, v4.72.0 clears 2026-11-05T16:14:48Z, v4.74.0 clears 2026-11-10T13:49:10Z.
- §3.3 and the sdk-trace instant (2026-10-20T18:27:15Z): exact.

**Live re-fetch of 10 instants.** All equal the captures.
- npm: ai 7.0.162, @openai/codex 0.166.0, @anthropic-ai/claude-agent-sdk 0.3.318, e2b 2.62.2, workflow 5.3.0, @agentclientprotocol/sdk 2.4.0, @restatedev/restate-sdk 1.18.2, @dbos-inc/dbos-sdk 5.4.0.
- gh: Harbor v0.25.0 and Langfuse v4.74.0.

**Other duties verified against captures.**
- OTel GenAI: FR-005/006/042 and fragments; HEAD is still `633cbb06` live.
- MCP constants: FR-156, FR-157, FR-173. ACP v2 draft and non-ISO currency: FR-011, FR-012.
- AG-UI FR-022; Agent Skills and AGENTS.md unchanged.
- AI SDK: `language-model` holds only v2, v3 and v4 (FR-087).
- Q-43: Apple table rows parsed from FR-069; host is 14.4 23E214 (FR-070).
- L1 (b) and pnpm (g) checked.
- Provider policy texts and Registry texts are honestly left open with X4 and O1.

**Missing leg.** L1 condition (c) is a disjunction (L1 L349: "Bun bundles its own SQLite on macOS by default, or …"). Only the compat-page half was checked.
- F4's counter-evidence and What I did not examine #19 say Bun's release notes "contain no 'sqlite' line". In fact those notes were never read; the bodies read are install stubs.
- Condition (g)'s Bun half rests on the same unread notes.
- So (c) and (g) for Bun are unverified, not "not fired". (c) is already routed to X4.

### Group 4 — Observation satisfactions: PASS
I quoted each required_evidence and earliest_readout from the register's last row (at-dispatch equals the current last row for all 34), then checked every element against the captures myself.

| Obligation | Required evidence | Captures checked | Result |
|---|---|---|---|
| OBS-L1-004 | "Anthropic-side source and LICENSE.md at the newest Bun tag compared with bun-v1.4.3" (readout "X5 refresh; event-driven…") | FR-065 (datePublished 2025-12-03, "remain open source and MIT-licensed"); FR-060 (bun-v1.4.4 newest); FR-061/062 diff (L50 reworded plus added rows; line 1 identical) | met |
| OBS-P9-004 | "Re-read of src/sandbox/availability.ts, src/agent/subagents/sandbox.ts and AGENTS.md at the then-current letta-code pin" | HEAD `df234ac1` (FR-088); availability.ts L53–L71, L73–L94, L96–L115, L118–L121 and sandbox.ts L112–L116 hold | met. Qualification: AGENTS.md was read at L670–L707 only, but I found no sandbox text outside that section |
| OBS-P11-003 | delta-check plus resolveToolPolicy and main.ts at the then-current pin | FR-093 L216–L223, L2492–L2499; FR-094 L800–L813, L880–L896 | met |
| OBS-P8-005 | delta-check plus SPEC.md §1, §10, §14.3 and §18 at the then-current pin | HEAD equals PIN-027; section headings at L16, L950/L1179, L1690/L1706, L2204/L2252; L3 "Draft v1"; L2239 TODO | met |
| OBS-P9-005 | "git show <release-tag>:<path> for each cited path" | Re-derived the 35 P9 paths: 30 blob-identical in FR-098/099; in the other 5, every P9-cited block is verbatim at v1.56.0 | met. Method substitution (forge reads instead of `git show`) is disclosed and byte-equivalent |
| OBS-P4-003 | "gh api repos/anomalyco/opencode/releases/latest" | FR-111 v1.19.5, not a prerelease | met |
| OBS-A4-001 | "HarnessHarness OPERATIONAL_READINESS row at live-executed with a dated probe record"; readout "When HarnessHarness R4.5d lands" | FR-143 L200–L228 live-executed rows; FR-180 `hh-live-evidence/1`, recorded_at 2026-10-23T03:09:50Z, `pass` | met. The note states the readout trigger as an inference; my live search (08:35:19Z) shows R4.5d commits on 2026-10-21 and PR #160 merged 2026-10-23, so the trigger has passed |

- All 26 other superseding obligations stay open with owners O1, X4 or O5. The S1, L1 and H2 tokens in owner text are only descriptive.
- OBS-S7-004 correctly gets no row: X5 appears only in its generic clause.
- OBS-X5-001 is open with O1 (with X4).
- No satisfaction closes work another unit still owes.

### Group 5 — Routed rows: PARTIAL
**Coverage.** All 415 findings and 34 obligations appear exactly once in `routed-dispositions.csv` (449 rows).

**My prefix check against the current `findings.csv` last rows.** 0 defects on 415 rows.
- claim, unit and severity are verbatim, and every field is an exact prefix of the current row;
- transitions are 272 open→open and 143 defer→defer;
- no terminal disposition is used;
- no appended landing or rationale assigns work to an accepted unit.

**Audit of 63 rows**, against `recovery/row-review.csv`:
- all 40 reclassified external rows (12 fresh, 11 not re-read, 7 static, 10 generic);
- 13 internal rows read in full, plus a mechanical scan of all 216 internal claims (no misclassification found);
- 10 keyed rows.

The external contributions are accurate and row-specific. I checked endo AHEAD 1, openai-agents-js 0.20.0→0.21.0, e2b, vercel/sandbox, TypeBox, unbash, Ink v8.0.0 and api-extractor against the TSVs.

**Defect (addendum 3, minor).** The 159 keyed rows were not hand-reviewed, and some carry duty-key text that is not specific to the row:
- FND-P6-007 gets the ACP paragraph, though the row never mentions ACP;
- FND-R4-013, FND-H2-001 and FND-H2-013 get the MCP paragraph, which their rows never mention;
- FND-A4-001's contribution covers only one of the three programs its claim names.

### Group 6 — Risk register: PASS
- 18 rows; `risk-register.csv` has every field filled, and the §6 table mirrors it exactly.
- The required risks are present (R-01 to R-07 brief; R-08 to R-11 from X3) plus seven from the delta.
- Owners are X4, O1, O4 or the operator.
- The evidence is real:
  - X3 L663 ("~21 parts");
  - X3 L668 (manifest brought to "99 rows");
  - DECISIONS L108 (G1-3 "about 17");
  - X3r1 acceptance L247 ("No observation is satisfied");
  - Q-50 at L483;
  - D-DOCKER has 5 rows;
  - "P11 F3" is cited through P12 F11 counter-evidence (d) at L248.
- R-02 inherits the AI SDK release-count error (see Group 8).

### Group 7 — The two registers: PASS
**Coverage and owners.**
- 81 discovered-project rows and 57 load-bearing-claim rows; every row has a disposition and a reason.
- Owners are O1 (46), X4 (9) or "none further" (2 re-verified); the 55 rows routed to accepted units are absorbed.
- §7/§8 tallies match.

**Re-verified rows checked against captures:**
- LB-16 (FR-011, FR-012);
- LB-18 (FR-006 manifest L7–L8);
- LB-25 (FR-093);
- LB-50 (FR-080 L69; FR-150 L23; FR-181 datePublished 2026-03-09).

**Partial rows checked:** LB-13, LB-09, LB-28 (the quote is in FR-136, split by markup), LB-44 (FR-074). Each says what was not re-read.

**Licence check.** A mechanical comparison of all 79 P12 licences with FR-154 shows no licence or archival drift.

### Group 8 — Findings and requirements: PARTIAL
I read 11 of 17 findings against their captures: F1 (FR-047 independently: 102 files, 0 licence files, 2 manifests, 27 sandbox paths), F2, F3, F4, F5, F6, F7, F8, F9, F10 and F15. Their claims, evidence classes and implications are supported, with these defects:

- **F5 chronology is false.** It says Apple shipped 15, 26 and 27 "after S1 measured enforcement on macOS 14.4".
  - S1 was researched 2026-10-21 (S1 header), and Q-43 was ruled 2026-10-21 on "macOS 14.4 here". All three majors predate both; only 27.2, a point release on 2026-10-26, is later.
  - This weakens "Q-43's re-check is unmet for three majors" (FND-X5-005, F14, R-12) and X5-Q1's "Why now" (L1174). No new major has shipped since the ruling.
  - The bounded claim and REQ-ARCH-1104 still stand: nothing newer than 14.4 has been probed.
- **F8 and R-02 overcount AI SDK releases.** They say 17 ai@7.0.x releases "since their pins". PIN-021 is at 2026-10-20T19:49:38Z, while 7.0.146 (04:12:45Z) and 7.0.147 (18:36:31Z) predate it, so the count is 15. The conclusion is unaffected.
- **F4:** the Bun legs of conditions (c) and (g), as in Group 3.
- **F17's Retrieved window** ends 07:42:06Z, but it relies on the Phase-2 P9 and register re-reads at 07:43:29Z–07:43:47Z.

**Requirements.** REQ-ARCH-1100…1110 lie inside 1100–1199; each traces to F1–F14 and carries a layer and a tier.

**G2 consistency.** §9 and F14 use Q-22 as decided (DECISIONS L129–L139, option A on all eleven items).

**Proposed §Q rows.** X5-Q1 and X5-Q2 are bounded, give options, a recommendation and consequences, and decide nothing. X5-Q2's timeliness is verified (#490 landed 2026-10-27T16:43:29Z). X5-Q1's "Why now" must be re-worded (above).

### Group 9 — Provenance, evidence boundary and hygiene: PASS
**Hashes and logs.**
- 198 of 199 FR capture hashes match; FR-072 is disclosed as overwritten and uncited.
- All 42 local read-log entries hash-match the current files.
- `source-read-index.csv` keeps 241 own reads (06:02:36Z–07:43:47Z, `supports=yes`) separate from 54 historical reads (`no`).

**Read forms and history.**
- The capture tools (`cap`, `agecheck`, `discmeta`) use only `gh api` GET (`-H Accept`, `--jq`), `npm view`, `git ls-remote` and `curl -sSL`; I found no forbidden flag.
- All 54 historical WIP files match the pause checkpoint.

**Write set.** Nothing was written outside the X5 set.
- The only newer tracked files are the coordinator's dispatch writes (06:02:39Z, committed in 66c6c30), and they are clean.
- The tracked tree is clean.

**Structure.**
- All closing sections are present; there are no duplicate headings (58).
- The sources, findings, obligations and resource-log headers match the registers.
- §12 maps all 33 items (28 groups), with honest statuses 17 / 12 / 3 / 1.
- Manifest gitignored flags agree with `git check-ignore` for all 355 entries (0 mismatches); the 5 term-matching captures are gitignored and non-committable.

**Minor hygiene.**
- The OBS-P4-003 landing (note L1732) cites forge reads in quasi clone form (`anomalyco/opencode@9bbb8ce18c80 (tag v2.2.5):…edit.ts#L258`) instead of FR-114/FR-115.
- §14 says elapsed time runs "to the Phase-1 stamp", while the resource-log row runs to 08:06:13Z.

### Focus A — Peer majors: PARTIAL
- **2.1/6.2 (OTel rename): fixed everywhere.** F6 L309/L328, §4 L171, FND-X5-006, §12 #32 and the FND-T1-019 contribution. Verified against FR-176–FR-179 (sdk-trace 3.0.0, published 2026-10-20T18:27:15Z; base and node 2.12.0 marked "Use @opentelemetry/sdk-trace package").
- **3.1 (reclassification): fixed.** The per-row review exists, and my 63-row audit confirms it.
- **6.1 (inngest-js compare scope): fixed and correct.**
- **6.3 (AI SDK and Qwen): fixed in F8.** I scanned all 17 bodies; the 7.0.149, 7.0.158 and 7.0.162 quotes and the Qwen v0.26.6 quote are exact, and no body mentions HarnessV1 routing.
  - Residual: D-020 and D-094 still carry the inverted "fix only" wording.
- **6.4 (unlogged reads): fixed.** Logged at 07:43:09Z–07:43:47Z, hashes match, and the F1 and F15 windows bracket them.
  - Residual: the F17 window does not.

### Focus B — Peer minors: PASS
I checked 25: 1.1, 1.2, 1.3, 2.2, 2.3, 2.4, 2.5, 3.4, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3, 6.5, 6.6, 6.8, 7.2, 7.4, 10.1–10.3, 11.1 and 11.3. All are fixed in the bytes.
- Nothing was rebutted.
- 1.2 and 7.2 were resolved by new reads, not by downgrades or edits, and I found no disposition that edits a problem away.

### Focus C — No reliance on the earlier draft: PASS
I compared 10 claims against the archived draft:
- Node clear instant: draft date only; frozen instant from FR-076.
- Langfuse latest: v4.72.0 → v4.74.0, confirmed live.
- Langfuse newest eligible: v4.70.1 → v4.71.0.
- ai: 7.0.161 → 7.0.162, confirmed live.
- OTel JS: draft "3.0 clears" → frozen rename (FR-176–FR-179).
- Satisfactions: 4 → 7; the three additions are verified fresh.
- Risks: 16 → 18.
- Delta totals: re-derived from the fresh TSVs.
- `node:sqlite` Stability 1.2 and the Bun compat statuses agree, and the fresh FR-056/058/059 captures support them.

Where the two differ, the frozen version is the one the fresh evidence supports.

## 2. Read scope, commands and network reads

**Read:**
- in full: the binding prompt, recovery dispatch prompt, Phase-2 message, brief, CONVENTIONS §10, note prose L1–L1222, and the peer report;
- parsed mechanically: all CSV blocks, all 12 artifacts, the manifest, the read log, `row-review.csv` and about 75 raw captures;
- targeted lines: DECISIONS L100–L140 and L428–L434 plus headings; X3 L663–L689; S1 header; L1 L349; T1 L9/L67/L494; P12 L42–L58 and L241–L265 plus `discovered-projects.csv`; A1 load-bearing CSV; X3r1 acceptance (grep); ledger statuses; registers parsed; the pause checkpoint; the paused draft (grep only); the A2 baseline and pins.

**Not read:** `.env` and `local-only-docs/`. The sweeps were not run.

**Command classes, all read-only:** shasum, wc, ls, find, stat, grep, sed, awk, cut, head, cat; `git status`, `git log` and `git check-ignore` on the main repo only (no audit clone touched); inline `node -` parsers on stdin; and the network reads below. I wrote no files anywhere.

**Network reads: 27 of 30.** Each was stamped by `date -u` immediately before the read.

| # | Stamp (2026-11-04) | Read | Result |
|---|---|---|---|
| 1–8 | 08:34:21Z–08:34:23Z | malformed `npm view` attempts (shell word-split error) | no usable output; counted conservatively |
| 9–16 | 08:34:46Z–08:34:48Z | `npm view <pkg> time` for ai, @openai/codex, @anthropic-ai/claude-agent-sdk, e2b, workflow, @agentclientprotocol/sdk, @restatedev/restate-sdk, @dbos-inc/dbos-sdk | all 8 instants equal the captures |
| 17 | 08:35:03Z | gh api openai-agents-js releases | no breaking or licence item in 0.21.0 |
| 18 | 08:35:04Z | gh api Temporal TS v1.25.0 | breaking change scoped to its ADK wrapper |
| 19 | 08:35:04Z | gh api Restate TS releases | `enableLazyState` deprecated |
| 20 | 08:35:05Z | gh api DBOS releases | nothing material |
| 21 | 08:35:05Z | gh api E2B releases | nothing material |
| 22 | 08:35:18Z | gh api Harbor releases/latest | v0.25.0, 2026-10-25T20:27:33Z |
| 23 | 08:35:18Z | gh api Langfuse v4.74.0 | 2026-11-03T13:49:10Z |
| 24 | 08:35:19Z | gh api search/commits HarnessHarness R4.5d | 6 hits; R4.5d landed |
| 25 | 08:35:19Z | `curl -sSL` bun.com/blog/bun-v1.4.4 | stdout only |
| 26 | 08:35:40Z | gh api advisories for @modelcontextprotocol/client | 2 advisories, patched at 2.3.0 and 2.2.0 |
| 27 | 08:35:41Z | git ls-remote semantic-conventions-genai HEAD | `633cbb060b16`, unchanged |

## 3. Tally
- **PASS (7):** Groups 1, 4, 6, 7 and 9; Focus B; Focus C.
- **PARTIAL (5):** Groups 2, 3, 5 and 8; Focus A.
- **FAIL:** 0.

## 4. Recommendation: accept with recorded qualifications
1. **Changelog leg.** 49 moved A2 rows and 69 register-pin rows are no impact without a changelog fetch (CONVENTIONS §10 step 2). Record this, and assign the fetch to O1's pre-drafting delta (OBS-002).
2. **Bun.** The Bun notes were never read; the GitHub bodies are stubs.
   - Bun 1.4.4's security fixes are unrecorded (D-064/D-106).
   - L1 conditions (c) (macOS SQLite half) and (g) (Bun half) are unverified, not "not fired".
   - The wording in F4's counter-evidence and in What I did not examine #19 misdescribes the evidence.
3. **F5, FND-X5-005, F14 and R-12 chronology.**
   - All three majors predate S1 and Q-43; only 27.2 is later.
   - X5-Q1's "Why now" must be re-worded before it goes to the operator.
4. **AI SDK.** "17 releases since the pins" should be 15 (F8, R-02, FND-X5-008). D-020 and D-094 keep the stale "fix only" wording, a residual of peer major 6.3.
5. **Keyed-row specificity.** Strip or qualify the non-specific duty-key text in FND-P6-007, FND-R4-013, FND-H2-001 and FND-H2-013, and record that FND-A4-001 covers only one of its named programs.
6. **OBS-A4-001.** Record R4.5d's landing (2026-10-21; PR #160 merged 2026-10-23) as direct evidence for the readout. Keep the disclosed qualifications on OBS-P9-005 (method substitution) and OBS-P9-004 (AGENTS.md section read).
7. **Hygiene.**
   - Re-cite the OBS-P4-003 landing as FR-114/FR-115.
   - Extend F17's Retrieved window to 07:43:47Z.
   - Align §14's elapsed-time wording with the resource-log row.
