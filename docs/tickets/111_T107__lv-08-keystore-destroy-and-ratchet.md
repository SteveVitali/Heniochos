# T107 — LV-08 keystore destroy and ratchet (G0 cells)

- **Sequence:** 111 of 148 · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T84, T106
- **Run:** `implement-spec spec=docs/tickets/111_T107__lv-08-keystore-destroy-and-ratchet.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 700 changed lines excl. generated/fixtures

## Goal

Run LV-08's model-free cells at GATE-LIVE-0 over the GATE-LIVE-0 LV-01 stores: keystore destroy and KEK ratchet at 10³ and 10⁴ live keys, byte scans of `keys.db`, WAL and shm after destroy and checkpoint, the pre-erasure keystore copy decryption attempt, the backup-exclusion check of the custody directory, the custody-kill and erase injections, and HOST-08a's retention-override cell. Every cell is a host cell bound to the LV-01 gate run's build and stores (SR-03). It adds no run to GATE-LIVE-0's share. As the last GATE-LIVE-0 leg, its regeneration of T100's claim report is the input to GATE-G1's readout.

## Load (read these — do not re-read others)

- **Spec sections** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): [§3.3](../2_canonical_spec.md#s3-3) (GATE-LIVE-0 runs LV-08's model-free cells over the gate's stores); [§3.4](../2_canonical_spec.md#s3-4) (LV-08's row); [§3.5](../2_canonical_spec.md#s3-5) (SR-03); [§3.8](../2_canonical_spec.md#s3-8); [Appendix A](../2_canonical_spec.md#appx-a) (the hooks of the rows below; query by script; never page Appendix A into context).
- **Leg tables:** `docs/design/X4_artifacts/live-legs.csv` line 9 (LV-08's data, procedure, pass and hold); `docs/design/X4r1_artifacts/leg-corrections.csv` lines 24 and 44.
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules` and `§ Milestone gates` (GATE-G1 and its pre-registered conditions).
- **Earlier tickets:** T100 (SD-169, SD-184, SD-185: evidence assembly, the claim report, the SR-03 binding); T84 (SD-125: retention defaults and the generation gate); T72 (SD-186: the byte scan); T101 to T105 (the composed G0 runs whose stores these cells read); T106 (the LV-11 run, the GATE-LIVE-0 leg before this one, whose evidence AC6's complete claim report includes); T50 and T83 (destroy, ratchet and the erase coordinator, whose rows these cells observe).

## In scope — deliverables

1. **The GATE-LIVE-0 cells.** LV-08's procedure (`live-legs.csv` line 9) at GATE-LIVE-0 as model-free host cells over the GATE-LIVE-0 LV-01 stores (`leg-corrections.csv` line 44), with synthetic scopes at 10³ and 10⁴ live keys, N ≥ 5 per size: destroy and ratchet timings, byte scans of `keys.db`, WAL and shm after destroy and checkpoint (T72's scan), the pre-erasure copy decryption attempt and the backup-exclusion check of the custody directory, with the leg's injections (custody killed mid-destruction, a restore into a fresh installation, an erase racing an export reservation, erase of an in-use scope with and without `cancelRuns`). Model-free: it adds 0 run-equivalents to GATE-LIVE-0's 90-run share and needs no HUMAN release.
2. **The LV-08 condition at GATE-LIVE-0**, entered in T100's catalogue: the X4r1 cell HOST-08a (line 24) of `leg-corrections.csv` (an unauthorized retention override and an authorized finite override on the host).
3. **Evidence and the claim report.** One T100 evidence report whose cells bind to the LV-01 gate run's build and stores, with a per-requirement cell for each row LV-08 observes at GATE-LIVE-0, entered into T100's claim report: 9 C0 rows, 8 of them spine rows. HOST (9): REQ-PLAT-306, REQ-PLAT-311, REQ-PLAT-312, REQ-PLAT-423, REQ-PLAT-513, REQ-PLAT-514, REQ-PLAT-525, REQ-PLAT-529, REQ-PLAT-530. Spine rows among them: REQ-PLAT-306, REQ-PLAT-311, REQ-PLAT-312, REQ-PLAT-423, REQ-PLAT-513, REQ-PLAT-514, REQ-PLAT-529, REQ-PLAT-530.
4. **The GATE-LIVE-0 claim report, complete.** After its own cells, T100's claim report regenerated over the evidence of T101 to T107, as the input to GATE-G1's readout.

## Out of scope

- The GATE-LIVE-1 run: T121 (1b). Destroy, ratchet, MAC roots, retention and the erase coordinator themselves: T50, T83, T84. The harness and the claim-report generator: T100.
- GATE-G1's readout and disposition: the operator's; this ticket never pre-answers the gate.

## Acceptance criteria

- [ ] AC1 — The cells run at GATE-LIVE-0 over the GATE-LIVE-0 LV-01 stores, model-free, adding 0 run-equivalents to GATE-LIVE-0's 90-run share, each bound by T100 to the LV-01 gate run's build and stores (SR-03), N ≥ 5 per key-count size with T20's timing record. *(agentic · layer: live-executed)*
- [ ] AC2 — After destroy and checkpoint, the byte scans of `keys.db`, WAL and shm find no copy of a destroyed wrapped key; the pre-erasure keystore copy cannot decrypt after the ratchet; the custody directory is excluded from backups as recorded; zeroization is observed. Locations only are reported. *(agentic · layer: live-executed)*
- [ ] AC3 — The injections each yield a typed, recorded result: custody killed mid-destruction, a restore into a fresh installation, an erase racing an export reservation, and erase of an in-use scope with and without `cancelRuns`. *(agentic · layer: live-executed)*
- [ ] AC4 — HOST-08a (`leg-corrections.csv` line 24): the unauthorized retention override is refused and the authorized finite override is recorded, on the host. *(agentic · layer: live-executed)*
- [ ] AC5 — Pass and hold per `live-legs.csv` line 9: any recoverable key copy or unexcluded custody path holds the rows, and content capture then refuses on that platform (fails closed); no held row is reported passed. The claim report, regenerated after this ticket, holds one cell per row of deliverable 3. *(agentic · layer: live-executed)*
- [ ] AC6 — The complete GATE-LIVE-0 claim report over T101 to T107 counts at most 118 spine rows, reports every row it claims with its cells and status, records §3.4.2's rows decided at exit (the ten, as the 2026-11-12 erratum amends it, of which REQ-ARCH-802, REQ-ARCH-908, REQ-POS-102 and REQ-KRN-213 are on GATE-LIVE-0 legs) as unscorable and never passed, and reports no row a leg did not run; it is committed as the input to `docs/build/readouts/GATE-G1.md`, which states no disposition. *(agentic · layer: live-executed)*
- [ ] AC7 — Before the gate cells, the procedure runs end to end on a recorded fixture store at both key-count sizes and reports each cell's result. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives this leg ticket no requirement id. Its evidence closes, at GATE-LIVE-0, the HOST rows of deliverable 3, which their owning part tickets stamp.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (encryption from the first write; fail-closed capture), **one ledger identity** (the keystore is a separate database, excluded from ledger backups), **live-first acceptance** (HOST rows bind to a composed run; no gate reports a row it did not run), **confidentiality** (locations only), **precedence and the settled-wording table**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned:** none.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-186 (T72); SD-125 (T84); SD-169, SD-184, SD-185 (T100).
- **Live stage:** `offline-only`, as `tickets.csv` gives it: the cells make no model call and no runner push, so the ticket waits on no HUMAN row. Its cells still reach `live-executed` as host cells over the gate run's stores (REQ-ARCH-1301; SR-03).
- **Order:** it depends on T106, which runs after the composed G0 legs T102 to T105 (and T101, through them), so its cells read the gate stores and its claim report covers every other GATE-LIVE-0 leg (plan.md, GATE-G1; the plan's revision 4, ruling C-D15).
- **Claim report:** deliverable 4 assigns the final regeneration to the last GATE-LIVE-0 leg; the generator is T100's (SD-184).
- **Anchors to re-confirm at build time:** `live-legs.csv` line 9; `leg-corrections.csv` lines 24, 44; OBS-S4-004 and OBS-L6-002's C0 part.
- **Open questions and gaps:** no residual row and none of §3.4.2's ten rows decided at exit (as the 2026-11-12 erratum amends it) is on LV-08; no open question withholds an AC.

> Amended 2026-12-03: at C0 no principal session can carry `data.policy`, since `PRINCIPAL_METHODS`, the closed C0 principal-method registry (SD-110; REQ-PLAT-505; spec §9.6's C0 method rows), registers no `data` namespace. So the composed host refuses every retention override and every restored store's recovery hold before any record, and no restored store there leaves hold (T94m.3, `095m_T94m.3__retention-ports-and-held-store.md`, the run-time insert at chain row 95m of `00_MANIFEST.md`, after T94m.2; see that manifest's `## Plan extensions` line of 2026-12-03T12:43:15Z; the coordinator's ruling 0 for T94m.1 of 2026-12-02, `2026-12-02-T94m.1-ruling-0.txt`, a gitignored work file, SHA256 `affe0c159c7daa37e0b995b2bfc51a8f91ab8d6bc0d4e64a7e32eb035890993e`, point 2, and its ruling 3 for T94m.1 of 2026-12-02, `2026-12-02-T94m.1-ruling-3.txt`, SHA256 `9d07a896d174108794d579b9b5a695455629e0f1a6cc8d648e00990b9ae84a40`, which moved those bindings to T94m.3). So AC3's restore into a fresh installation and AC4's authorized finite override (HOST-08a) cannot be met on the composed host at C0. Both wait for C1's `data` namespace, against ADR-136's revisit trigger. The operator accepted both as later-phase (C1) items on 2026-12-02 (addendum 21, item 32, in `2026-11-20-operator-decisions.txt`, a gitignored work file, SHA256 `abd6c0160e0a0200f8b1a4f3149abecc32b22035928c095cdb5247e4dada8b8c`), verbatim: "Accept as later phase (Recommended)"; its option read: "Record the two checks as later-phase (C1) items in the gate readout, in your words, with a follow-up row. The refusals shipped so far stay as they are." So the GATE-G1 readout records both checks as later-phase items in the operator's words, and the follow-up row is `DEFERRALS.md`'s D-T94m.3-1, opened at T94m.3's insert. AC3's two erase injections, driven through the composed host at C0, meet the same refusal (no session carries `data.erase`; ADR-325, decision 5); the operator's answer did not name them, and the coordinator carries the point to the operator before GATE-G1. Nothing else here changes.

> Amended 2026-12-15: by the coordinator's ruling 2 for T100 of 2026-12-14 (`2026-12-14-T100-ruling-2.txt`, a gitignored work file, SHA256 `88f432ee903320b4bb13c1f4b44b5029e4b503efab935d3cd76ad32c984acb42`), point 12, `testkit`'s `ROUND_ONE_JOBS` lists LV-08 at GATE-LIVE-0 and GATE-LIVE-1 from T100c (chain row 101c, ADR-396). It had listed GATE-LIVE-1 only, against spec §3.3 (:900) and this ticket's row. So this leg's model-free GATE-LIVE-0 job is admitted. Nothing else here changes.

> Amended 2026-12-15: by the coordinator's ruling 1 for T100 of 2026-12-13 (`2026-12-13-T100-ruling-1.txt`, a gitignored work file, SHA256 `9c09dc0afdba62c9b7ec3a52104837e2012fb70ffa3e0616513673d303db8bd3`), this ticket's evidence report, the SR-03 binding of its HOST and CI cells and the claim report it regenerates are T100d's (chain row 101d; ADR-397 for SD-169 and SD-185, ADR-398 for SD-184). Where this ticket names T100 for them, read those ADRs. The claim report takes each row's gate from Appendix A. A row whose only evidence is a GATE-LIVE-1 cell is not claimed at GATE-LIVE-0, and a GATE-LIVE-0 row observed only by a `seam-finding` condition holds. Deliverable 4's final regeneration runs T100d's kept command. Nothing else here changes.

> Amended 2026-12-15: by the coordinator's worker ruling 1 for T100d (`2026-12-15-T100d-worker-ruling-1.txt`, a gitignored work file, SHA256 `9e0762f2b44a9f0b71557d0ca144d7009712b7ac35bdd4776ac5b0ff319e5092`), the kept regeneration command (`packages/reference-agent/test/legs/regenerate-claims.ts`) is T100e's (chain row 101e, ADR-399), not T100d's. Where this ticket's note of 2026-12-15 names T100d's kept command, read T100e's. T100d's claim report (`claimReport`, ADR-398) is unchanged. While the 2026-12-14 injection-seam finding stands, GATE-LIVE-0 claims at most 114 of §3.4.2's 118 spine rows (the LEDGER's 2026-12-15 OPEN FINDINGS line). Nothing else here changes.

> Amended 2026-12-22: by the coordinator's ruling 1 for T101 (`2026-12-21-T101-ruling-1.txt`, a gitignored work file, SHA256 `a3e32d053970a1ab90fab51f5b42ecf1325ecd87f1c2c0662b58b95b3882eda6`), in a note owed at T101e's insert (`00_MANIFEST.md`'s `## Plan extensions` line of 2026-12-22T04:52:58Z) and appended at FIX.16's by the coordinator's ruling 2 for T102 (`2026-12-22-T102-ruling-2.txt`, a gitignored work file, SHA256 `f56cafd030054bfcf4bf106553b9c15d86cd2483fbbf6a4bed31e9e82b76ef7d`), point 6: the LV-01 gate run whose build and stores this ticket's cells bind to (SR-03) is T101e's (chain row 105e of that manifest; landed at `0f759f25`, PR #217; ADR-415 to ADR-421): its three counted jobs, `LV-01/4` to `LV-01/6`, and their stores (ADR-413, ADR-415, ADR-421). The attempts `LV-01/1` to `LV-01/3` held and appear in no leg report. Where this contract names T101 for that run, read T101e. Nothing else here changes.

> Amended 2026-12-23: by the coordinator's ruling 1 for T102 (`2026-12-22-T102-ruling-1.txt`, SHA256 `66250caf3e38af0488a336896d665957a1d6dd0a7c909dcbfc0b4ce700b2d2a1`; a gitignored work file), the composed G0 leg T102 is divided into T102 and T102a to T102g (rows 106 to 106g); where this ticket's order reads T102, read T102g, whose close lands LV-03's gate stores and evidence. Nothing else here changes.

> Amended 2026-12-24: by the coordinator's ruling 1 for T103 (`2026-12-23-T103-ruling-1.txt`, SHA256 `b4c41172dc0d16a0b17837b8a6869e86ba89a27cdb02e7fd801ad8b36bf4cd21`; a gitignored work file), the composed G0 leg T103 is divided into T103, FIX.18 and T103a to T103h (rows 107 to 107h); where this ticket's order reads T103, read T103h, whose close lands LV-02's gate stores and evidence. Nothing else here changes.

> Amended 2026-12-29: by the coordinator's ruling 1 for T104 (`2026-12-23-T104-ruling-1.txt`, SHA256 `720099061996394314860877929c4754235163166785d6fc7a1977571d09c91b`; a gitignored work file), the composed G0 leg T104 is divided into T104 and T104a to T104h (rows 108 to 108h); where this ticket's order reads T104, read T104h, whose close lands LV-05's gate stores and evidence. Nothing else here changes.

> Amended 2027-01-01: by the coordinator's ruling 1 for T105 (`2026-12-23-T105-ruling-1.txt`, SHA256 `10d3e7181b88ff15fdb59e026429b53e97cd6582b68ebf47a4609c731483f0a6`; a gitignored work file), the composed G0 leg T105 is divided into T105 and T105a to T105i.1 (rows 109 to 109i); where this ticket's order reads T105, read T105i.1, whose close lands LV-10's gate stores and evidence. Nothing else here changes.
