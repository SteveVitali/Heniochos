# T94n.9: the drafter's notes

Drafted by a fresh Claude Code general-purpose subagent (claude-opus-5-5, xhigh), under the coordinator's START `docs/planning/work/_coordinator/2026-12-07-T94n.9-drafter-start.txt` (SHA256 `c6b32dd481a361dd85176f21360c747bf340529baeb97bc2b4af0caeea0cd203`, re-hashed equal). Scoped decompose-spec mode=extend, Phase 3 only. Revised by the same drafter at T94n.8a's close (c70423f1) under ruling 3 for T94n.9, from review 1's applied snapshot (`r1-applied/`).

## 0. Inputs, re-hashed equal before reading

### 0.1 Round 1 (at 2e4fed3d)

- **Repository:** read with `git show`, `ls-tree` and `grep` at 2e4fed3d only, plus T94l.1's contract at 3f69db62 by `show`.
- **Work files,** each re-hashed equal to the START's pin:
  - `plan-r2.md` 3df3e0fe…745f67b and `plan.md` daa4aeda…7b37;
  - ruling 2 for the T94n split c0dbbf83…ba46c;
  - T94l.1's worker ruling 1 86c7400f…c0eb1;
  - T94m's worker ruling 1 364473e1…87ef6;
  - ruling 2 for T94n.8 8d81f5fa…e33a;
  - T94m's round-3 draft c6d62f3a…aa4;
  - the operator's decisions 5d44199c…7797, searched only;
  - the chain notes at aed11b1d 1f390ba4…c8a1.
- **The stubs** for T94n.6a to T94n.8a, each re-hashed equal then; all have since landed.
- **T94l.1's worker ruling 1** (86c7400f…) is the Load-pin ruling, and not the gate's. The gate's cut is worker ruling 2 for T94l.1 (833c8560…cb4c), cited here as the committed rows cite it; its file was not opened.

### 0.2 The revision (at c70423f1)

- **Ruling 3 for T94n.9,** `_coordinator/2026-12-09-T94n.9-ruling-3.txt`, 99a9b03c…6fc5, re-hashed equal before reading.
- **Its inputs,** each re-hashed equal:
  - ruling 2 for T94n.9 af1f1245…5458;
  - review 1 a822bd4b…e8c6;
  - ruling 1 for T94n.9 adc80109…3104, hashed for its citation;
  - the chain notes 60667f4b…d283 (T94n.6 to T94n.8a, FIX.0 to FIX.2 among them, and "Records");
  - the coordinator's landing note for T94n.8a 1367259d…e121;
  - ruling 1 for T94n.9a 15feb64b…7148, point 5 and its size only.
- **The working files,** equal to ruling 2's `r1-applied/` pins (contract c53a6053…866a, ledger lines 32b9ae5e…3887, notes 1f3be691…1be5) before any edit.
- **Repository:** read with `git show`, `ls-tree` and `grep` at c70423f1 only, one file at a time, plus one `archive` for the validator.

## 1. The choices

1. **Split.** The unit was about 1,060 at the earlier prices, or about 2,968 at 2.8 times, at round 1. That is `plan-r2.md`'s 670, plus T94n's cut 2 (the resumed lease gate, about 290 by T94n's notes), re-priced by file. It is split at the engine's content plane against the run plane (§ 6; ruling 1 for T94n.9):
   - **T94n.9:** about 534 at round 1; about 569, or about 1,593 at 2.8 times, at this revision (§ 8);
   - **T94n.9a:** about 526 at round 1 (§ 11.6), with `drain`'s revokes added at this revision (§ 11.9).
2. **Slug** `disclosure-gate-and-plaintext-export`: the held orchestrator left with the split.
3. **One gate per export, over the owning run's own account,** with its meter rebuilt from the store (design point 1(a)).
4. **A held run's plaintext export stays refused `plaintext_unavailable` in T94n.9.** Its own meter moves to T94n.9a. This is T94l.1's round-1 alternative, "Otherwise … refused with a typed code".
5. **Governance's content-bearing export is kept refused** on the composed engine (form (a), ruled).
6. **The per-run order** between a rebuilt meter and a resume is added here. Without it, either one's account append can go stale. The parked cancel needs no slot (§ 3, item 1(f)).
7. **The callers of `revoke` and `erase` are named** (the call's abort and governance's erase here, the engine's `drain` at T94n.9a), since no C0 path called T70's `revoke`.
8. **At this revision:** above ruling 2's 1,600, so `drain`'s revokes moved to T94n.9a; the model client's hang is left to T94o, opened as D-T94n.9-1 at the insert (§ 13).

## 2. The obligations routed here, and where each went

| obligation | source | where it went |
|---|---|---|
| the disclosure gate and the plaintext export, replacing `plaintext_unavailable` | T94l.1's contract at 3f69db62, deliverable 5 and AC6; its note of 2026-12-03 (:488); `plan-r2.md` § 3; D-T70-8's notes of 2026-12-02 and 2026-12-03; D-T94l-1's of 2026-12-03; T95's note of 2026-12-03 (:128); chain notes, T94l and T94l.1 | **T94n.9**, less the held run's own meter |
| a held run's own meter (no second meter on a live account) | T94l.1's deliverable 5, its meter bullets; T94l's review 2, finding 3, as it cites it | **T94n.9a**; T94n.9 refuses the held run's plaintext export |
| `releases` its authority on the secret-use check | `plan-r2.md` § 3; ADR-326; D-T94l.1-1 reading (4) and its note of 2026-12-03; `run-flow.ts:579`, :602 | **T94n.9a** |
| the gate's request key, budgets, operation and settlement (REC.2 readings) | D-T94l.1-1's note of 2026-12-03; T94l.1's deliverable 5 | **T94n.9**: ADR-363, D-T94n.9-2 |
| the held-orchestrator case (REQ-OBS-319's event-loop clause) | worker ruling 1 for T94m, point 1; ADR-328 decision 12; T94m's round-3 draft, deliverable 6 (:155); D-T43-4's notes of 2026-12-02 and 2026-12-03; T94m's note of 2026-12-02 (:372) | **T94n.9a** |
| the lease gate on a resumed run, with T94m.2's host-stop lease (ADR-331 decision 13), the pinned lease-id copy, its pin and the fail-closed case | T94n's contract :40, :399, :519–524, :653–654 (ruling 3 for T94n, point 1); ADR-335 :29, :35, :46–48, :60; ADR-342 :117, :155; ADR-362's consumer line (:10); D-T59-5's notes of 2026-12-03 to 2026-12-09; T94f :784; T94m :376; T94m.2 :354; T97 :97; T104 :86; T94n.1 to T94n.3, where they name T94n.9 for it | **T94n.9a** |
| D-T94n-1 reading (10): the test-only `modelPolicy` on a resume | D-T94n-1; T94n's chain-notes section; T94n.1a :165 | **T94n.9a**; the START's binding rule says none on a resume |
| the no-close mutant killed again once a resumed renewal can precede `finish` | chain notes, T94n ("Landed facts") | **T94n.9a** |
| `drain`'s revokes, its order, the drain leg and D1 | review 1's advisory (ruling 2 for T94n.9, point 3); ruling 2, point 4; ruling 3, point 5 | **T94n.9a**, its deliverable 5, kept (§ 11.9) |
| the model client's `request_not_stored` hang | ADR-362's finding and Revisit trigger; the landing note for T94n.8a, point 3; ruling 3 for T94n.9, point 6 | **T94o**, as D-T94n.9-1, opened at T94n.9's insert (ledger lines § 5.2) |
| D-T70-8's flip | D-T70-8's note of 2026-12-04 ("at whose close it flips") | **T94n.9** (AC10) |
| D-T79-8's flip (all clauses met at T94l, held back by the date rule only) | D-T79-8's note of 2026-12-02 | **T94n.9** (ruling 1 for T94n.9, point 5) |
| D-T43-7, the HOST leg of REQ-SEC-716 | D-T43-7 (its leg needs the composed binding) | **T94n.9**: a close note |
| a read through custody records no custody fact, the plaintext export among them | T94m.1's contract :99 | **T94n.9**: the rebuilt meter's `scopeKeys` passes through the recorder |
| T94n.7's and T94n.7a's "For T94n.9's drafter" notes | their insert ledger lines (a start retried across a restart, and a resume inside a tool batch) | T94n.9a's held-orchestrator case |
| T94n.8's and T94n.8a's notes | their ledger lines and ADR-362 (the resumed lease gate meets only brokered routes) | T94n.9a |
| the eval path's oracle mapping | ruling 2 for T94n.8, point 3 | T94o, not here |

## 3. The design points, with evidence (at c70423f1)

1. **The disclosure gate.**
   - **The gate's API** (`budget/src/lease.ts:458–549`): `reserve` maps any meter refusal to `disclosure_budget_exhausted`, and `prepare` and `handoff` refuse `disclosure_unreserved` (:475–545). `handoff`'s `send` runs inside one `ordered` step, after the `stopped` check, and is not awaited there (:528–545); `prepare` ignores `stopped` (:516). `stopped` is permanent per gate, so one gate per export keeps one revoke from stopping others.
   - **The account** (ADR-305 decisions 1 to 3; `run-budget.ts:162–223`) is `acct-<run>` on the principal's accounting partition, and a second journal's commit makes the live one stale. The engine's other holders are `StartedRun`'s fields (`composed-run.ts:411–421`); none is a meter, so a held run's own meter needs a new member (T94n.9a).
   - **The meter** refuses a non-positive or unbudgeted amount (`meter.ts:701–738`). The account's dimensions are `model_calls` and three token dimensions (`run-budget.ts:78–97`). So a disclosure's resource must be one of those; (c) picks `total_tokens` at the bytes, with ADR-148's assumption as `run-budget.ts`' own `ONE_BYTE` cites it (:295–299). Its `settle` releases a held reservation with proof at or below the run's accounted cursor (:880–904).
   - **The rebuilt meter's allocation** is folded from the opened record (`meter.ts:369`), and a taken `open` binds the committer only (`run-budget.ts:276–280`). Its key is the run scope's MAC key at `CONTENT_EPOCH` (`run-broker.ts:405–417`; `composed-run.ts:1803`, :2132).
   - **The kernel** passes `options` to `decrypt` only (`content.ts:136–154`), so the call's abort reaches the channel there. `open` takes no options (`content.ts:73–80`).
   - **No caller of T70's `revoke`** exists in `sdk` or `ledger` `src` at c70423f1. The two `.revoke(` calls in `sdk`'s `src` (`run-broker.ts:576`, :623) are the broker's placement revokes. Governance's `erase` wrapper (`engine-governance.ts:196–203`) runs inside `retiring`, so inside `serially` (:174–186), and T70's `decrypt` step retires through `serially` too (`engine-content.ts:152–158`). So the hook awaits outside both. The engine's `drain` is `composed-engine.ts:915–935`.
   - **The callers of `content/export`:** `exportOf` refuses an unconfigured destination and any item the principal does not own (`content.ts:204–213`). The owner index holds only runs' erasure scopes (`composed-engine.ts:450–472`), so every exportable item is a run's.
   - **(e) Governance.** `engine-governance.ts:167` passes T70's `covers` to `exportRuns`, which reads each item's plaintext into the bundle once `covers` passes (`governance.ts:921–955`). Before T94n.9 no plaintext decision exists, so the check always refuses. After it, a decision to `dest-1` covers its items for 5 minutes (`EXPORT_TTL_MS`), so a host's `exportRuns` naming route `content.export` and recipient `dest-1` would pass. Form (a) keeps it refused (ruled).
   - **(f) The per-run order.** `resumed` claims a slot and takes the account from history (`composed-engine.ts:556–581`; `composed-resume.ts:286–291`) before `keep` holds the handle (:533–550). So a rebuilt meter's export of an unheld run can interleave with a resume's admission.
     - **Found at the re-anchor: the parked cancel** (`cancelled`, :583–593) also builds over the taken history (`cancelRun`, `composed-resume.ts:104–123`). It closes the run with no recovery (`composed-run.ts:1943–1983`).
     - Only recovery's guard admits (:1809–1823), and only admission calls the account's `open`, which binds the committer (:1796–1807). The leases are ended only when admitted (:1837–1842), and only recovery holds a reservation (`effects/src/gate.ts:1731–1743`).
     - So a parked cancel appends nothing on the account and needs no slot. The contract states it (deliverable 1, settled fact 8) and makes the contrary a stop clause.
   - **T94n.8a's forms that meet these points (ADR-362):**
     - a test command in doubt at a takeover is held by the gate, so AC7's command is one whose result is recorded before its stop;
     - a `direct` run takes no lease gate, which is T94n.9a's;
     - `ModelRoute.credentials` is a `CredentialHandle`, which no export path reads.
   - **FIX.1's and FIX.2's forms (ADR-360, ADR-361)** meet nothing here. The export's destination is the host's adapter, `governance-support.ts`' `destination` (:43–61) in the cases, which writes with node's `appendFileSync`, not `sandbox`'s handle.
2. **`plaintext_unavailable`.** `git grep` at c70423f1 finds the string only at `engine-content.ts:57` (the const `PLAINTEXT_UNAVAILABLE`, used at :175) and `engine-export.test.ts:81` among `packages` and `tooling`. The const is not in `sdk/src/index.ts`, so narrowing it moves no API.
3. **The held-orchestrator case** is § 11.5's.
4. **Versions.** No exported type changes: `run-disclosure.ts` and the `run-budget.ts` helper are internal, and `ReleaseInputs` and `GovernanceInputs` are internal. So `pnpm semver` should size a patch: `sdk` 0.17.0 → 0.17.1, from T94n.8a's close. No `contracts` change, and `model` is not touched (the hang is T94o's).

## 4. The re-points (plan-r2 § 6), confirmed at c70423f1

- **Already made, each by a coordinator note of 2026-12-03, and repeated by none:**
  - D-T70-8's T94l.1 note; D-T94l-1's T94l.1 note; D-T94l.1-1's readings (4) and (8); D-T43-4's T94m note;
  - D-T94-1, whose T94n insert note of 2026-12-03 names T94n.9;
  - T95's export note (:128); T94l.1's AC6 (:488).
- **Not made at c70423f1:** T94m's held-orchestrator note of 2026-12-02 (:372) still reads "Moved to T94o", and only its lease-gate note (:376) reads T94n.9. With the split both are T94n.9a's, so that re-point is T94n.9a's insert's (§ 11.7).
- **ADR-326, ADR-328 and ADR-362** are frozen; ADR-363 records the moves (contract AC9).
- **Made here:** D-T43-4, D-T59-5, D-T94n-1 and D-T94l.1-1, each re-pointed to T94n.9a at the insert (ledger lines § 5.1).

## 5. The census

- Census runs are run-plane only (`startCensusRun`; ADR-323). The engine plane's `contentMethods`, the release and the gate are not in them, so neither item binds on a census run, and the world and expectations do not change.
- `census.mjs:200–205` checks a call site for each registered entry (`REGISTERED`, `sdk/test/census.ts:133`). T94n.9 registers nothing, as T94l registered no engine-plane part (ADR-325 decision 8; ruling 2 for T94n.9, point 3).
- The census took 26.0 and 47.3 s of its 180 s bound at T94n.8a's gate, and 143.9 s under load at FIX.1's.

## 6. The split, and the seams weighed (round 1's figures)

| seam | T94n.9 at 2.8× | T94n.9a at 2.8× | verdict |
|---|---|---|---|
| (A) the plan's own cut: the held orchestrator to T94o | about 2,730 (with the resumed lease gate) | — | T94o is about 2,560 already (START); not available |
| (B) the disclosure item whole / the resumed lease gate with the held orchestrator | about 1,820 (with the held run's meter and `releases`) | about 1,072 | T94n.9 is over 1,500 |
| (C) as (B), less the held run's own meter (to T94n.9a) | about 1,658 (with `releases`) | about 1,310 | T94n.9 is still over 1,500 |
| **(D) the engine content plane / the run plane:** the held run's own meter and `releases` with the leases and the held orchestrator | **about 1,495** | **about 1,473** | **taken** (ruling 1 for T94n.9) |
| (E) as (D), with AC5 also moved | about 1,366 | about 1,602 | T94n.9a is over 1,500 |

- **Why (D) is the weakest seam.** Every check between a caller and plaintext, and its code, is in T94n.9: the adapter, the gate, the barrier's callers, the one-run and held-run refusals, the per-run order and governance's form. What T94n.9a takes reaches into a run's own objects: the live meter through a `StartedRun` member; `releases` in `run-flow.ts`; the lease log in `run-leases.ts`, `lease-frames.ts`, `run-broker.ts`, `child/sidecar.mjs` and `composed-resume.ts`; and the held orchestrator over the same lease world. The two parts share only `composed-engine.ts`, the held run's member beside `keep` against T94n.9's release inputs.
- **At this revision** `drain`'s revokes cross the seam too, with their leg: they act on the engine's registry and the run host alike (§ 11.9).
- **The interims fail closed.** A held run's plaintext export is refused before anything is recorded. `releases` stays `covers: () => false`, which denies the flow predicate whenever `exports` is non-empty (`secret.ts:100–107`). The resumed lease gate's interim is ADR-328 decision 9, under which nothing is released or under-charged. The held orchestrator's interim is T43's `lease.test.ts` and D-T43-4. `drain`'s interim is `drain` as landed: it stops the runs, and an export in flight runs to its end under its own decision.

## 7. The rows, row by row (each confirmed at c70423f1 with every dated note)

| row | state at c70423f1, latest notes | at T94n.9's insert | at T94n.9's close |
|---|---|---|---|
| D-T70-8 | OPEN; 2026-12-04 T94n.1: rebind met, "Stays OPEN for T94n.9's disclosure clause, at whose close it flips" | nothing | **flips DONE** (disclosure clause met) |
| D-T43-4 | OPEN; 2026-12-03 coordinator: held orchestrator → T94n.9 | note: → T94n.9a | nothing (T94n.9a's close notes it) |
| D-T94l-1 | OPEN; 2026-12-03 coordinator: interim until T94n.9 | nothing | note: reading (2) narrows; ends at T94n.9a |
| D-T94l.1-1 | OPEN; 2026-12-03 coordinator: readings (4) and (8) → T94n.9; latest 2026-12-07 T94n.4c on reading (5) | note: `releases` → T94n.9a | note: the gate's readings → D-T94n.9-2 |
| D-T94-1 | OPEN; latest T94n.8a's close note (2026-12-09) | the insert note | the part's note |
| D-T59-5 | OPEN; 2026-12-08 coordinator (T94n.8's insert) and 2026-12-09 T94n.8a: "Stays OPEN for T94n.9 and T97" | note: resumed lease gate → T94n.9a | nothing |
| D-T94n-1 | OPEN; reading (10) routed to T94n.9; latest 2026-12-04 T94n.2b on reading (7) | note: reading (10) → T94n.9a | nothing |
| D-T79-8 | OPEN; 2026-12-02 T94l: every clause met, not flipped for the date rule | nothing | **flips DONE** (ruling 1 for T94n.9, point 5) |
| D-T43-7 | OPEN, no notes | nothing | note: the composed binding landed |
| D-T94n.9-1 | new | **opened** (kind F, T94o: the model client's hang) | nothing |
| D-T94n.9-2 | new | nothing | **opened** (kind D, REC.2) |
| D-T94m-1 | OPEN; opened 2026-12-02 | nothing | nothing (its readings are T94m's; T94n.9a may note reading (1) on a resumed run) |
| D-T70-1, D-T70-5, D-T79-4 | OPEN (live legs) | nothing | nothing; the "For T101's and T115's drafters" note covers them |

- **The ids.** Rows a coordinator opens at an insert take the insert's id (D-T94m.2-1, D-T94m.3-1 and D-T94n.2a-1, each "opened at …'s insert"). So the hang's row is D-T94n.9-1, and the close's REC.2 row moves to D-T94n.9-2.

## 8. T94n.9's size by file, and its checkpoint

The contract's Notes give the table. The re-price, from review 1's applied text (ruling 2 for T94n.9, point 4; ruling 3, point 5), at the earlier prices:

| item review 1 added | `src` | cases |
|---|---|---|
| the end on every path, `settle` with its proof and own operation; the `content/export` handler's wrap | 9 + 6 | — |
| the erase hook awaited outside `retiring` and `serially`; the registry's erase awaiting T70's revokes | 2 + 2 | — |
| the held check's exit await for a terminal-committed held run | 3 | — |
| `drain`'s order (start the revokes, stop the runs, await both with the live answers) | 6 | — |
| the internal gate leg over a stub T70 channel and stub meter | — | 25 |
| the erase leg's order and report; R1's revocation assertion; the drain leg's answer | — | 6 + 2 + 3 |
| AC2's freed slot and S2 (this revision's) | — | 4 |
| **added** | **28** | **40** |

- **Before the move:** 534 + 68 = about 602, or about 1,264 at 2.1 times and about 1,686 at 2.8 times, above ruling 2's 1,600.
- **The move** of `drain`'s revokes to T94n.9a: `revokeAll` (2), `drain`'s revoke (round 1's 4) and its order (6), and the drain leg (round 1's 18, plus 3). That is about 33, or about 69 at 2.1 times and about 92 at 2.8 times.
- **The model client's hang,** had it been taken: about 6 in `model/src/client.ts`, a case of about 20 and 2 shared lines, so about 28 (about 78 at 2.8 times). It is not taken, since the whole was above 1,600 without it and before the move (ruling 3, point 6).

| file | earlier | 2.1× | 2.8× |
|---|---|---|---|
| `run-disclosure.ts` (new) | 87 | 183 | 244 |
| `run-budget.ts` (the helper) | 14 | 29 | 39 |
| `engine-content.ts` | 23 | 48 | 64 |
| `composed-engine.ts` | 24 | 50 | 67 |
| `engine-governance.ts` | 8 | 17 | 22 |
| `engine-disclosure.test.ts` with its support | 395 | 830 | 1,106 |
| `engine-export.test.ts` (the landed assertion) | 10 | 21 | 28 |
| version, `TESTS`, shared | 8 | 17 | 22 |
| **T94n.9** | **569** | **1,195** | **1,593** |

- **By deliverable:** 1 is 101 (283 at 2.8 times); 2 and 3 are 55 (154); 4 and 5 are 405 (1,134); 6 is 8 (22).
- **The checkpoint:** the `src` first, 156 (328 at 2.1 times, 437 at 2.8 times). The stop-past figure is 480 (1,750 × 156 / 569). The smallest move is AC5, 46 (129 at 2.8 times).
- **The headroom** under 1,750 at 2.8 times is about 157 (about 56 at the earlier prices). The whole passes 1,750 only past about 3.08 times. The last priced inserts landed at 1.49 to 2.35 times.

## 9. Points for the coordinator

1. **The parked cancel** (§ 3, item 1(f)) was not in round 1's per-run order. At c70423f1 it appends nothing on the account, so it takes no slot. The contract says so, with a stop clause if the worker finds otherwise. If the coordinator prefers it in the order regardless, it costs about 3 in `src` and an 18-line leg with its mutant (about 58 at 2.8 times, inside the headroom).
2. **D-T94n.9-1's id.** It follows the insert-opened rows' form, so the close's REC.2 row is D-T94n.9-2. If the coordinator prefers to name the hang's row after its finding (D-T94n.8a-2), the REC.2 row returns to D-T94n.9-1, and its mentions in all three files change with it.
3. **S2,** a new source mutant on AC2's exhausted leg, covers the slot freed on a refused reservation. No round-1 or review-1 case did.
4. **`Depends on`** lists FIX.0, as T94n.6a's and T94n.7's contracts do; T94n.8's and T94n.8a's omit it.
5. **T94o's relief.** T94n.9's headroom is about 157 at 2.8 times, so it takes neither the notice (about 252) nor the trust binding (about 350). T94n.9a's is its drafter's (ruling 1 for T94n.9a: about 1,425 with `drain`'s revokes, so about 325 left).
6. **Versions:** `sdk` 0.17.0 → 0.17.1, a patch, re-confirmed from T94n.8a's close; nothing else moves; no `contracts` change.

## 10. The validator dry run, and the lengths

- **The PHASE LOG line** (ledger lines § 3.2) is 1,776 bytes with the placeholders as written, and 1,800 filled (UTF-8, newline excluded), under the 2 KiB bound.
- **The validator,** once, in tree mode, on a fresh `git archive` of c70423f11095184930309f9568ad23b9758a98ab under the scratch directory, with TMPDIR, a `mktemp` shim first on `PATH`, and `--json` into scratch.
  - **Placed:** the chain row directly after T94n.8a's `95n` row; the contract; the Plan extensions line at the section's end; the CURRENT STATE edit (`nextTicket: T94n.9`, `updatedAt`); the PHASE LOG line; T95's note; the five DEFERRALS notes; and D-T94n.9-1 after D-T94n.8a-1. The fills used the clock's time (2026-12-09T02:09:31Z), `c70423f`, the T94n.8a branch and 2 rounds.
  - **Result:** exit 0, no violations, 106 warnings. They are the 105 lines of `BUILD/tools/accepted-warnings.txt`, each seen, plus this insert's own `reqindex` line, and nothing else.
  - The copy was then deleted.

## 11. T94n.9a, for a fresh drafter

### 11.1 Its scope and moved items

- **ID and file:** ID T94n.9a, at chain row `95n` directly after T94n.9's row and before row 96 (T95).
  - Its file is `095n_T94n.9a__resumed-lease-gate-and-held-runs.md`, its branch `stevenvitali/heniochos-spec1-t94n-9a`, and its ADR ADR-364 (T94o ADR-365, T94o.1 ADR-366).
  - It depends on T94 to T94n.9 and is committed on T94n.9's close.
  - It is the forty-fifth of T94's run-time inserts; then T94o.
- **Moved items:**
  1. **A held run's own meter for its plaintext export** (T94l.1's deliverable 5, its held-run bullet). The gate reserves on the run's live meter, reached through an internal `StartedRun` member kept by the engine beside its approvals and fence (`composed-engine.ts:533–550`). It replaces T94n.9's `plaintext_unavailable` refusal, and the code and `PLAINTEXT_UNAVAILABLE` go.
  2. **`releases` on the secret-use check** (`run-flow.ts:579`, :602): T70's release authority for a run the engine starts or resumes, and `covers: () => false` outside the engine.
  3. **The lease gate on a resumed run** (T94n's cut 2; ADR-328 decisions 8 and 9; ADR-335 decisions 10 and 13). An earlier child's lease reservations are settled from `meter.exposure` at the restart, and an `exec` reservation is consumed, not released (chain notes, T94m). It meets only brokered routes (ADR-362 decision 3). It goes with:
     - T94m.2's host-stop lease (ADR-331 decision 13);
     - T94n's ruling 2 point 2: the pinned lease-id copy, its pin on the real lease child, and the fail-closed case for an unmatched reservation or lease.
  4. **D-T94n-1 reading (10).** Ruled out by the START's binding rule: no test-only `modelPolicy` on a resume.
  5. **The held-orchestrator case** (worker ruling 1 for T94m, point 1; ADR-328 decision 12; T94m's round-3 draft, deliverable 6, :155).
  6. **`drain`'s revokes** (§ 11.9), moved at T94n.9's revision: its deliverable 5, kept.
- **Its rows and notes:**
  - D-T43-4 notes its composed case and stays OPEN for its LV-05 leg;
  - D-T59-5 notes the resumed lease gate and stays OPEN for T97;
  - D-T94n-1 notes reading (10) ruled out;
  - D-T94l-1 notes reading (2) ended;
  - D-T94l.1-1 notes reading (4)'s `releases`;
  - D-T94n.9-2 notes reading (6)'s `drain` and reading (8) ended;
  - D-T94m-1 may note reading (1) on a resumed run;
  - D-T94-1;
  - one REC.2 row.

### 11.2 Its anchors (at c70423f1; re-confirm at its start tree, T94n.9's close)

- **`sdk/src/defaults/`:**
  - `run-leases.ts` (227 lines): `RunLeases` :40, `close(suspended)` :53, `runLeases` :74, `closeOne` :103, `settle` :117;
  - `lease-frames.ts` (148): `LeaseFrames` :21, `bindLeaseChannel` :55, `leaseFrames` :64;
  - `run-broker.ts` (748), the lease binding; `composed-resume.ts` (347): `connectRunBroker` :215, `takenAccount` :286;
  - `composed-run.ts`: `BuildOptions.modelPolicy` :371 and its pass at :526; `StartedRun` :411–421;
  - `composed-engine.ts`: `keep` :533–550, `resumed` :556–581, `drain` :915–935;
  - `run-flow.ts`: the check's `releases` :579, :602; `packages/sdk/child/sidecar.mjs` (121).
- **`budget`:**
  - `lease.ts`: `createLeaseBroker`; `createDisclosureGate` :458–549;
  - `meter.ts`: `AccountMeter` :195–221;
  - `test/lease.test.ts` (T43's form: a worker-thread broker settling from the lease log while the orchestrator blocks in `Atomics.wait`) and `test/fixtures/broker.worker.mjs`.
- **`authority/src/release.ts`:** `covers` :498–510. **`authority/src/secret.ts`:** the flow predicate (`isCovered` :100–107).
- **`sdk` tests:**
  - `lease-support.ts` (186): `overHttp` :32, `modelStub` :56, `stubModelPolicy` :78, `leaseWorld` :98, `startLeased` :119, `accountOf` :133, `reservationOf` :156, `estimateOf` :159, `leasesOf` :174;
  - `composed-lease.test.ts` (630): the broker-gone case :215–244;
  - `recovery-support.ts`: `resumedBy` :117, `crashedAt` :174, `holding` :209, the lapse form;
  - `sidecar.test.ts:92–97` (`execArgv: []`); `live-safety.test.ts` `TESTS`.
- **T94n.9's** `run-disclosure.ts`: the registry and the per-run order. Its adapter's held check is the line T94n.9a removes.

### 11.3 Design point: the held run's own meter (proposed, for the coordinator's ruling before T94n.9a's START)

- `StartedRun` gains an internal `budget?: () => { meter: AccountMeter; account: AccountRef } | undefined`, set by `startRun` and `resumeRun` from `runBudget`'s result, and kept by `keep` in a map as `fencesOf` is.
- T94n.9's adapter, for a selection naming a held run, builds the gate over that meter. It never builds a second one.
- The reservation is made and released through the live meter's own journal, so the run's next append is not stale.
- **Its case** (about 46, with a no-stale-append leg of about 15): AC2's held-run leg turned into a delivered export, then the run completes. Its mutant: a rebuilt meter on a held run, which fails the run on a stale append.
- **The per-run order** with `resumed` stays T94n.9's.

### 11.4 Design point: `releases` (proposed)

- `buildRun` takes the engine's `EngineRelease.authority` as an internal input for a run the engine starts or resumes; `startComposedRun` outside the engine keeps `covers: () => false`.
- **Its case** (about 46) shows REQ-SEC-712's distinctness. A host configures an export destination whose id equals the secret-use route's `host:port` (`ID` admits `.` and `:`, `engine-content.ts:55`). A current plaintext `content/export` decision to it covers its item for route `content.export` only. The run's secret-use check, with the test-only flow probe's `exports` naming that item, is still denied `export_undecided`.
- **Its source mutant:** `covers` ignoring the route (in `authority`, uncommitted), under which the check permits.
- **Relaxation, named:** the flow predicate passes when T70 covers every captured item for the route's recipient and route; no C0 path makes such a decision, and the production `exports` is empty, so nothing reachable changes.

### 11.5 Design point: the held-orchestrator case (proposed)

- **Its form against T43's.** T43 (`budget/test/lease.test.ts`) grants a lease, hands the lease log to a worker-thread broker, and blocks the orchestrator's thread in `Atomics.wait` while the broker settles one attempt partially and holds the other. The rebuilt broker then reads both from the log.
- **On the composed build** the lease log is the sidecar child's (ADR-328 decision 1), so the child is the independent settler. In `composed-lease.test.ts`' world:
  - the real sidecar child, its broker's listener, and the loopback model stub served off the held thread, in a worker or a separate process;
  - a model call through the broker whose response the stub completes while the test process's main thread is blocked in `Atomics.wait` (bounded, woken by the stub's completion through a `SharedArrayBuffer`).
- **Once the loop turns,** the call's decided record names its lease and amount, and the attempt's settlement is in the child. This is REQ-OBS-319's "independent of orchestrator event-loop progress" on the composed build, at fixture layer.
- **Its stop point and probe state.** No stop or kill: the run completes after the block. If the drafter adds a kill, a dispatched command with its probe recorded comes first (ADR-337 decision 6), and one call per asking step (ADR-340 decision 10). A test command in doubt at a takeover is held by T94n.8a's gate (ADR-362).
- **What stays on D-T43-4:** the LV-05 leg with INJ-05m, the engine process stopped while the upstream response completes, and the settlement read back after the stop (T104, T121).
- **A fresh start only.** No test-only `modelPolicy` on a resume (reading (10)). A forked child runs with `execArgv: []`, so it reaches only the stub its start's `modelPolicy` names.

### 11.6 Versions, census, size and checkpoint (round 1's, before § 11.9)

- **Versions:** `sdk` 0.17.1 → 0.17.2 expected, a patch, since `StartedRun`, `BuildOptions` and `buildRun`'s inputs are internal. If the resumed lease gate exports a member, its size is the coordinator's. No `contracts` or `budget` change expected; a `budget` change would be the coordinator's.
- **Census:** the census world's broker stand-in answers lease frames as today (ADR-323 decision 8, amended by ADR-331 for `turn`). A resumed census run is none, so no change is expected. Any change to `census-world.ts` is the coordinator's.
- **Size,** at the earlier prices, then 2.1 and 2.8 times (round 1):

  | item | earlier | 2.1× | 2.8× |
  |---|---|---|---|
  | the lease gate on a resumed run, with the host-stop lease and the pinned lease id (T94n's figure) | 290 | 609 | 812 |
  | the held-orchestrator case (`plan-r2.md`) | 85 | 179 | 238 |
  | a held run's own meter: `src` 24, case 46, leg 15 | 85 | 179 | 238 |
  | `releases`: `src` 12, case 46 | 58 | 122 | 162 |
  | version, `TESTS`, shared | 8 | 17 | 22 |
  | **T94n.9a** | **526** | **1,105** | **1,473** |

- **`drain`'s revokes** add about 33 at T94n.9's prices (§ 8), or about 92 at 2.8 times. Ruling 1 for T94n.9a sized its deliverable 5 itself: about 455 without it and about 509 with it at its drafter's prices (1,274 and 1,425 at 2.8 times). Its drafter's revision prices it.
- **The checkpoint** (round 1): the resumed lease gate's `src` first, about 120 at the earlier prices (336 at 2.8 times), stopping past about 399. Ruling 1 for T94n.9a gives its own checkpoint.
- **T94n's lease figure** (290) was priced at 1.7 times in T94n's notes against a first-plan base. Its drafter re-prices it by file, and if the part passes about 1,500 at 2.8 times, the held-orchestrator case is the cut.

### 11.7 Records at T94n.9a's insert

- **Amendment notes:**
  - T94m's contract: its held-orchestrator note of 2026-12-02 (:372) and its lease-gate note of 2026-12-03 (:376) → T94n.9a;
  - T94n's contract (:40, :399, :519–524, :653–654) → T94n.9a;
  - T94m.2's (:354), T94f's (:784), T97's (:97) and T104's (`108_T104__lv-05-broker-only-model-route.md`, :86) → T94n.9a;
  - T94l.1's AC6 note (:488), for the held run's meter and `releases` → T94n.9a;
  - T94n.1, T94n.1a, T94n.2, T94n.2a, T94n.2b and T94n.3 name T94n.9 for the resumed lease gate; the Plan extensions line's blanket clause may serve for these, as T94n.8's did.
- **ADR-362's consumer line** names T94n.9 for the resumed lease gate; T94n.9's ADR-363 records that it is T94n.9a's, and BM-ADR-01 leaves ADR-362 unamended.
- **Rows:** D-T43-4, D-T59-5, D-T94n-1 and D-T94l.1-1 already name T94n.9a (T94n.9's insert notes), so its insert notes only D-T94-1.

### 11.8 Its seams with T94n.9

- **`run-disclosure.ts`:** T94n.9a adds the held branch, over the live meter, to T94n.9's registry, and `revokeAll()` (§ 11.9); the per-run order with `resumed` stays as T94n.9 left it.
- **`engine-content.ts`:** T94n.9a removes T94n.9's held-run refusal.
- **`composed-engine.ts`:** `keep` keeps the new `StartedRun` member beside T94n.9's release inputs, and `drain` gains its revokes.
- **The accounting stream:** a restart's lease settlement reads `disclosure-<decision>` reservations as not a lease's (ledger lines § 7, "For T94n.9a's drafter").

### 11.9 `drain`'s revokes, moved here at T94n.9's revision

- **Why.** T94n.9's re-price from review 1's applied text came to about 602 at its prices, or about 1,686 at 2.8 times, above ruling 2's 1,600 (§ 8). Ruling 2 for T94n.9, point 4, under ruling 3, point 5, moved the drain leg and D1 here. T94n.9a's deliverable 5 (ruling 1 for T94n.9a, point 5) is kept.
- **What moves** (review 1's form, applied in T94n.9's round 1):
  - **`revokeAll()`** on T94n.9's registry: every live disclosure stopped (each gate's `revoke`, then T70's `revoke(decision)`).
  - **`drain`'s order** (`composed-engine.ts:915–935`): start `revokeAll()` without waiting, stop the runs, then await those revokes and each live export's answer with the runs' exits, under the same deadline. A revoke queued behind a slow handoff must not hold the runs' stop past the deadline.
  - **The drain leg,** in T94n.9's `engine-disclosure.test.ts` AC3 form: `drain` while item 1's delivery is held by the latched destination. Once released, the export answers `accepted` with `items: 1` and `stopped: authority_revoked`, its provenance holds item 1, and `drain` resolves after that answer.
  - **D1,** `drain`'s revokes dropped, fails the leg: item 2 delivered.
- **Its interim until T94n.9a lands:** `drain` as landed stops the runs. An export in flight runs to its end under its own decision and every check of its channel. `revoke` has only the call's abort as a caller.
- **Its price at T94n.9's prices:** `revokeAll` 2, `drain`'s revoke 4 and its order 6, and the leg 21: about 33, or about 92 at 2.8 times.

## 12. Host safety of this draft

- **Commands:** no build, test, install or network. Python was run as `python3 -I -B`. The one code run per round was `check-build-memory.sh`, once, in the foreground, on an archive copy under the scratch directory, with TMPDIR and a `mktemp` shim there, and `--json` into scratch.
- **Reads:** at the revision, only c70423f1, through `git show`, `ls-tree` and `grep`, one file at a time, and one `archive`. No other git command, no other commit, and nothing in the build worktree or `/Users/stevenvitali/Heniochos-heniochos-spec1`.
- **Writes:** only this output directory's three working files and the START's scratch directory, recreated at the revision and deleted at its end.
- **Not opened:** `.env`, `local-only-docs/` and the term list. No `tasks` directory, and no other insert's working files.

## 13. The revision at T94n.8a's close: what the re-anchor changed

- **Stub tags dropped.** Every [T94n.6] to [T94n.8a] tag is gone, each claim confirmed by the landed code, the chain notes or ADR-362. `sdk` is 0.17.0 with its peers (`authority` `^0.13.0`, `ledger` `^0.18.0`, `contracts` `^0.35.0`, `model` `^0.8.0`). `TESTS` ends at `test/composed-held-attempt.test.ts` (:280).
- **Anchors moved:**
  - `composed-engine.ts`, by 8 to 22 lines: `claim` :430, `keep` :533, `resumed` :556, `engineRelease` :769, `contentMethods` :795, `drain` :915;
  - `run-broker.ts`' key, :378 → :405;
  - `composed-run.ts`: `budget.open` :1738/:2056 → :1803/:2132, and `StartedRun` → :411;
  - `run-flow.ts`' `releases`, :562/:585 → :579/:602;
  - `release.ts` by 1 to 3 lines;
  - `kernel`'s `handOff` and `useOf` by 1;
  - `run-budget.ts`' ranges by 1.

  `engine-content.ts`, `engine-governance.ts`, `lease.ts`, `meter.ts`, `governance.ts`' cited lines and the spec's are unchanged.
- **Defects found:**
  1. `exportRuns` spans `governance.ts:901–990`, not :901–960 (review 1's range).
  2. The Notes' list of source mutants lacked R1 and D1, which review 1 added to AC3.
  3. The parked cancel was missing from the per-run order's analysis (§ 3, item 1(f)). It needs no slot; it is stated, with a stop clause.
  4. T94n.8a's held attempt makes a test command in doubt at a takeover close the turn with no model call. So AC7's dispatched command must be one not in doubt, or its "first account append" is never made. It is stated in AC7 and the binding rules.
  5. No case covered the slot freed on a refused reservation. AC2's second export and S2 now do.
  6. ADR-362's consumer line names T94n.9 for the resumed lease gate. It is recorded in AC9's header as T94n.9a's.
- **Filled and renumbered:**
  - `<design ruling>` is filled with ruling 1 for T94n.9.
  - ADR-361 → ADR-363, ADR-362 (T94n.9a's) → ADR-364, and the REC.2 row → D-T94n.9-2.
  - `Depends on` gains FIX.0, FIX.1 and FIX.2; the ordinal, forty-fourth, stands.
