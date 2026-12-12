# The T97 split, revision 2: the drafter's notes

This revision covers the four run-time inserts T97a, T97b, T97c and T97c.1. Draft 1 covered three (T97a, T97b and T97c); revision 2 splits T97c in two and carries review 1's replacements (§ 10). It was drafted at 810591cb (T96c's close) while T97 builds, under the coordinator's drafter START, `docs/planning/work/_coordinator/2026-12-11-T97-split-drafter-start.txt` (SHA256 `20a87cf7d071b248da5dec960a597926c2a61a44b78cb20b09888115226f8db1`). It carries out ruling 1 for T97, `2026-12-11-T97-ruling-1.txt` (SHA256 `230fea0675d2a33fd63c2a912570dd5fe7be7c04770586a249e19416d7a8887f`), and reads T97's plan check, `BUILD/returns/T97-plan-check-1.md` (SHA256 `014ca97f8a9ac731fa4574462ea4cae60229d7a76c28450ae7bb69b1bdbb2edf`), as an input. Every landed anchor is at 810591cb. Each T97 name is cited as T97's, to be confirmed at its close.

The files:
- `T97a/098a_T97a__s1-probes-and-nft5.md` and `T97a/ledger-lines.md`;
- `T97b/098b_T97b__broker-probe-set.md` and `T97b/ledger-lines.md`;
- `T97c/098c_T97c__census-scanner.md` and `T97c/ledger-lines.md`;
- `T97c.1/098c_T97c.1__census-run.md` and `T97c.1/ledger-lines.md`.

## 1. The choices

1. **Every real-backend case goes in the one file.** T97a, T97b and T97c.1 put their real `sandbox-exec` cases in `tooling/test/sdk-composed-containment.test.mjs`, each in its own `describe`, reusing its harness. `real` passes only `host.programs` and a fixed `edit` (:224–244), so it gains additive options for the stub's grants and preset and the host's `unmatched` default, as `composed-egress.test.ts:70–83` and :93 pass them; no landed case's call or assertion changes.
   - **Why:** ADR-345 decision 1 says every real case is in that one file, and T94n.8, T94o, FIX.1 and FIX.2 added theirs there. A second file in its form would need the new ADR to amend decision 1. It is the alternative, if the coordinator prefers to keep the file's time down.
   - **The file's load:** 16 cases at 810591cb, each bound at 120 s. The split adds about 3 (T97a, with the record checks), 3 (T97b) and 1 to 2 (T97c.1); T97c adds none.
2. **T97a's probes run through the whole composed path.** Each probe is a scripted `shell` call in a composed run on the composition's own per-run real sandbox, with the broker in the path (probes 3 and 4). The sandbox kit's S6 scenarios run the same five at the backend's level, with a scenario-owned scripted proxy. A part's kit imports no kernel, so the S6 scenarios cannot reuse the composed ones.
3. **NFT-5's record is in T72's form.** The script `packages/sdk/test/nft5.ts` exports `runNft5`. Its committed report, `docs/build/reports/T97a-nft5-macos.json`, holds T20's record with load and swap, the S1 F22 reference, and medians stated, with no verdict. Its checks are a short real-backend run and a read of the committed report, each checking shape and N only. T99 judges the target. The record's durability is `{ store: "fence-registry", mode: "fsync" }`: each `exec` on the macOS handle appends three fsync'd fence-registry rows (`macos/backend.ts:683–701`; `macos/fence.ts:84–93`), and `timing.ts:229` keeps `none` for work that writes nothing durable.
4. **T97b's probes have two homes.**
   - **`sdk`'s suite** holds the broker's probes. F11 measured that Seatbelt adds nothing per request, and T94j.1's `CALLER` is the landed precedent for a loopback stand-in.
   - **The real-backend file** holds the three probes the OS decides (keystore read, direct connect, broker death's direct leg).
   - **The plan check's alternative** (all 14 as a sandboxed curl) is a point below.
5. **T97c's scanner is tooling and imports no package test tree.** It reaches `contracts` and `ledger/sqlite` through their built entries, as `tooling/sweeps/secrets.mjs` does, and rebuilds T94n.6a's two record passes in its form. T97c.1's run test may import `sdk`'s test support, as the real-backend file does.
6. **T97c and T97c.1 join no LV-11 entry.** Their cases run in `pnpm test:tooling`. `scope-107.secret-scan` is the build's tracked-file scan, a different subject, and it stays unchanged.
7. **Checkpoints sit after each insert's security core,** so the cut that follows is the least coupled part:
   - T97a: after the five probes, with the S6 hook as its cut;
   - T97b: after the request-shape probes, with the overhead (and, if needed, the OS probes) as its cut;
   - T97c: after the byte and file passes, with the store passes and the command as its cut;
   - T97c.1: after the fixture-backend run, with the OS rows as its cut.
8. **Leg rows.** Each insert opens its own kind-V row at its close (ruling 1, point 4): D-T97a-1 (LV-03), D-T97b-1 (HOST-05c) and D-T97c.1-1 (LV-05). T97c opens none. T97c.1 also opens D-T97c.1-2 (kind D, for REC.2; ruling 1 for the T97 split, point 4).

## 2. The moved items

| item | source | insert |
|---|---|---|
| Deliverable 1, the five S1 probes through the composed build | T97's contract (D1); ruling 1, point 1 | T97a |
| Deliverable 1, the start-up overhead N ≥ 20 on T20's record, and NFT-5's record for T99 | T97's contract (D1); plan check (measurement plan); ruling 1, point 1 | T97a |
| AC1 | T97's contract; ruling 1, point 1 | T97a |
| AC5's row for REQ-SEC-113 (LV-03; T102, T121) | T97's contract (AC5); ruling 1, points 1 and 4 | T97a (D-T97a-1) |
| D-T46-8's S6 hook (S6 on LV-03 through S1's probes) | D-T46-8; plan check (owed rows); ruling 1, points 1 and 6 | T97a (the hook); T102 (the run on LV-03) |
| Deliverable 2, the broker probe set REQ-SEC-446 lists | T97's contract (D2); ruling 1, point 1 | T97b |
| Deliverable 2, per-request overhead N ≥ 5 | T97's contract (D2); plan check (measurement plan); ruling 1, point 1 | T97b |
| AC2 | T97's contract; ruling 1, point 1 | T97b |
| AC5's HOST-05c row for REQ-SEC-446 (T104, T121) | T97's contract (AC5); ruling 1, points 1 and 4 | T97b (D-T97b-1) |
| D-T94m-1's reading 7, met by the gate-refusal probe (a note, no flip) | ruling 1, point 6; plan check (owed rows) | T97b |
| Deliverable 3's scanner and its seeded leaks | T97's contract (D3); ruling 1, point 1; ruling 1 for the T97 split, point 3 | T97c |
| AC3's seeded-leak clause, Host at the scanner only | T97's contract; ruling 1, point 1; ruling 1 for the T97 split, points 3 and 6 | T97c |
| Deliverable 3's C0 run on the composed build, with the OS rows | T97's contract (D3); ruling 1, point 1; ruling 2 for the T97 split, point 2 | T97c.1 |
| AC3's census clauses | T97's contract; ruling 1, point 1; ruling 2 for the T97 split, point 2 | T97c.1 |
| AC6, the SD-103 ADR with the C0 path subset (gap MAP-MC G8) | T97's contract (AC6); plan check (R5); ruling 1, point 5; ruling 2 for the T97 split, point 2 | T97c.1 (ADR-383) |
| AC5's row for REQ-SEC-445 (LV-05; T104, T121) | T97's contract (AC5); ruling 1, points 1 and 4 | T97c.1 (D-T97c.1-1) |
| The REC.2 row with the census's three readings | ruling 1 for the T97 split, point 4 | T97c.1 (D-T97c.1-2) |
| `<D-T97 row>`'s flip | ruling 1, point 4; ruling 2 for the T97 split, point 2 | T97c.1 (a met-in-part note at T97a's, T97b's and T97c's closes) |
| S4 §6 by tier (C0, residual, C1) | plan check | T97c.1 (re-checked against S4:1068–1117) |

No item moves back to T97. Revision 2 divides draft 1's T97c items between T97c and T97c.1 by ruling 1 for the T97 split, point 3 (§ 10). § 5 names each point and its ruling.

## 3. What each insert needs, to confirm at its re-anchor

**T97a, from T97's close:**
1. T97's `packages/sandbox/test/kit.ts`: adopts over `@heniochos/sandbox/macos`, declares `backend`, has S3 with the 18 `LOCAL_CASES` and S4's knobs `run` and `policy`.
2. T97's `kit.test.ts`: S4 passed and S6 not-run (R3).
3. ADR-379's number, and R2's choice: (a) egress 0.6.1 with `requireSeams`, or (b) the kit-side wrapper.
4. `<D-T97 row>`'s id (D-T97-1 expected) and its T97a items' wording.
5. T97's met-in-part note on D-T46-8, naming T97a for the S6 hook.
6. That T97 added no real-backend case (its plan check), so the file's harness lines hold or move by a known offset.
7. The gate's figures: the tooling count (712 at the base), LV-11 (59/66), krn-221's time with its two new kit children (ruling 1, point 10).
8. T97's measured rate, to re-price at 3.4 times or above.
9. That T97's close sets `nextTicket` to T98 (ruling 1, point 9).

**T97b, from T97a's close (and T97's):**
1. T97a's `describe` and its route hand-off (allowlist names or argv; ADR-380).
2. T97a's report form (`T97a-nft5-macos.json`), which T97b's overhead report copies.
3. Egress's version and the `client.ts` lines after R2 (`connectBroker`, `startEgressBroker`), and that every composed caller passes both seams.
4. D-T97a-1's id, and `<D-T97 row>`'s T97a note.
5. The real-backend file's case count and time.
6. T97a's measured rate.

**T97c, from T97b's close (and T97a's):**
1. `<D-T97 row>` with its two met-in-part notes.
2. The gate's figures (the tooling count).
3. T97a's and T97b's measured rates, against T97c's checkpoint.

**T97c.1, from T97c's close (and T97a's and T97b's):**
1. T97b's keystore-read form (census row 5) and T97a's route hand-off.
2. T97c's scanner, its command and its census file's shape (ADR-382).
3. `<D-T97 row>` with its three met-in-part notes, and that its UTC dates allow the flip on T97c.1's close date.
4. The ids D-T97a-1 and D-T97b-1.
5. The real-backend file's case count and time.
6. The earlier inserts' measured case rates, against T97c.1's checkpoint and the cut named before its insert (ruling 1 for the T97 split, point 8).
7. Whether a C0 span exporter has landed (row 16); none at 810591cb by a name search.

## 4. The contracts that name T97, and their notes at each insert

At 810591cb `T97` is named by:
- the manifest and `DEFERRALS.md`;
- the landed contracts of T45, T46, T47, T59, T60, T61, T82a, T94, T94a, T94b, T94c, T94e, T94f, T94j, T94j.1, T94l.1, T94m, T94m.2, FIX.1, FIX.2, T94n.1a, T94n.3, T94n.8a, T94o.1, T96a, T96b and T96c;
- T97's own contract;
- the unlanded contracts of T99 and T104.

The landed ones name T97 as the owner of the kits or the probes, and the DEFERRALS rows route their items. T97's close records the split for them (ADR-379; `<D-T97 row>`), so none takes a note.

| insert | contracts noted | why |
|---|---|---|
| T97a | T97's | the split, naming all four inserts and their items, in T96's split-note form |
| T97a | T99's | it depends on T97a; NFT-5 comes from T97a's record |
| T97a | T102's | REQ-SEC-113's leg row; the S6 hook; it does not name T97 itself, but holds the leg |
| T97b | T104's | HOST-05c's fixture form and reading 7 |
| T97c | none | T104's SD-103 note waits for T97c.1, which owns SD-103 (ruling 2 for the T97 split, point 2) |
| T97c.1 | T104's | SD-103 is T97c.1's (its :22, :33, :64; ADR-383); the scanner is T97c's (ADR-382); REQ-SEC-445's leg row |

T121 is a 28-line skeleton, so its drafter takes each insert's § 7 notes. REC.2 takes notes too (reading 7; D-T97c.1-2; the route reading if the coordinator opens a row).

## 5. Points for the coordinator, and their rulings

Each point was ruled by the coordinator's ruling 1 for the T97 split (`2026-12-11-T97-split-ruling-1.txt`, SHA256 `493ec3f8600b332f5534fe01b21533cf6617f1396a94193e34e5d85f7ec26579`), point for point; each **Ruled** line was added in revision 2.

1. **The route hand-off: a finding.** At 810591cb the composed build gives a sandboxed command on the real backend no proxy address or route:
   - the macOS backend passes only the allowlist and `credentials.env` (`packages/sandbox/src/macos/environment.ts:75–86`);
   - `mint`'s `env` is empty at C0;
   - a name search for `_PROXY`, `proxyEnv` and `brokerUrl` in `packages/*/src` finds nothing;
   - `exportCredential` (`packages/egress/src/secrets.ts:478–505`), egress's C0 form that gives a base-URL-honouring command its placeholder and base URL as two variables, has no caller outside egress's tests.
   
   So T97a's probes 3 and 4, and T97b's and T97c.1's real rows, hand the route to the command at the case's wrap (test-only). The LV-03 model-driven probes (T102) and any real command's egress meet the same gap.
   - **Recommendation:** record it at T97a's insert, as an OPEN FINDING or a kind-D row for REC.2. The alternative is leaving it to ADR-380 alone.
   - **Ruled** (point 1): a LEDGER OPEN FINDING at T97a's insert, with T102's and T104's notes; the probes hand the route over at the case's wrap. The fix is the coordinator's, before T102, with `exportCredential` as the ready block (ruling 2 for the T97 split, point 3).
2. **T97b's split of its probes.** The plan check proposed all 14 probes as a sandboxed curl in the real-backend file.
   - **Recommendation:** keep this draft's split. The broker's probes go in `sdk`'s suite: faster, the `ask` continuation through T94j.1's world, and no extra real-backend time. Only the three probes the OS decides go in the real file.
   - **The alternative** adds about 11 real-backend cases' time and routes `ask` through the real file's world.
   - **Ruled** (point 2): this draft's split, kept.
3. **T97c's seam** (§ 6).
   - **Recommendation:** (b), split at T97c's insert: half 1 as T97c, half 2 as a further insert at row 98c in T95a.1's form, before T98. The whole is priced past the limit at 3.4 times, and its checkpoint is expected to stop.
   - **The alternative** (a) inserts the whole and lets the checkpoint stop it; it costs one stop and one re-draft of half 2's lines.
   - Either way, nothing moves past T97c's row or into T98.
   - **Ruled** (point 3): (b), made now. T97c (98c, ADR-382) is the scanner; T97c.1 (98c after T97c, in T95a.1's form, ADR-383 owning SD-103) is the census run. Each has its own contract, checkpoint and stop-past figure (§ 6, § 10).
4. **D-T97c-2 (now D-T97c.1-2).** Open a kind-D row for REC.2 with the census's three readings (§ 1; T97c.1's notes)?
   - **Recommendation:** yes. "Every secret class bound" cannot hold literally at C0 (`egress/src/secrets.ts:170`). Row 6's keychain probe is held by the profile for host safety. Row 16 may have no C0 surface.
   - **Ruled** (point 4): yes, opened at T97c.1's close as D-T97c.1-2 (or its next id), with the three readings.
5. **D-T46-8 at T97a's close.** Ruling 1, point 6 keeps the row OPEN for S6's run on LV-03 (T102), and this draft follows it.
   - **Alternative:** flip it at T97a's close and carry S6's run on LV-03 in D-T97a-1's closure (which this draft already names). That would tidy the owner cell, which still reads T97.
   - **Recommendation:** keep it OPEN, as ruled.
   - **Ruled** (point 5): it stays OPEN.
6. **Host's sink in AC3.** "A seeded leak into each sink kind is found" is met at the scanner (T97c's deliverable 2), Host included. No C0 path reaches Host (rows 18 and 25 are C1). A reviewer may read AC3 as needing a Host path; ADR-383 records that it does not.
   - **Ruled** (point 6): Host is seeded at the scanner only, and the census ADR (ADR-383) records that no C0 path reaches Host.
7. **The cuts at the checkpoints.**
   - T97a's named cut is the S6 hook, to T97b. It would land ahead of T97b's probes and add about 374 at 3.4 times to T97b, whose margin is about 113. That would then call for T97b's own cut.
   - **Recommendation:** if T97a stops, rule the S6 hook into a further insert before T97c, or into T97c's half 1. Do not move it into T97b.
   - **Ruled** (point 7): a further insert before T97c, or T97c (draft 1's half 1); never T97b. T97b's own cut now names T97c.1 or a further insert before T97c (§ 10).

## 6. The size by file per insert, and the checkpoints

These are raw estimates by file, priced at 3.4 times with 2.9 times beside it, source and cases apart. Each budget is 950 lines, read at up to 1.75 times (about 1,660). No measured count is ever multiplied; each contract's Notes say so.

**T97a** (plan check: 330 raw)

| file | kind | raw | 3.4 times | 2.9 times |
|---|---|---|---|---|
| real-backend file, the five probes and the route hand-off | cases | 180 | 612 | 522 |
| real-backend file, the record's two checks | cases | 30 | 102 | 87 |
| `packages/sdk/test/nft5.ts` | support | 80 | 272 | 232 |
| `packages/sandbox/test/macos/live.ts` | cases | 80 | 272 | 232 |
| `packages/sandbox/test/kit.ts` (T97's) | kit source | 5 | 17 | 15 |
| `packages/sandbox/test/kit.test.ts` (T97's) | cases | 25 | 85 | 73 |
| **total** | | **400** | **1,360** | **1,160** |

- **Checkpoint:** after the five probes, about 180 raw, a share of 0.45; stop past about 750 measured. Cut: the S6 hook (about 110 raw), to a further insert before T97c or to T97c (ruling 1 for the T97 split, point 7).
- **At T96c's measured rates** (cases about 10 times), the cases alone would pass the limit. The checkpoint is the guard.

**T97b** (plan check: 410 raw)

| file | kind | raw | 3.4 times | 2.9 times |
|---|---|---|---|---|
| `packages/sdk/test/probe-support.ts` | support | 60 | 204 | 174 |
| `packages/sdk/test/broker-probes.test.ts`, the 12 probes | cases | 230 | 782 | 667 |
| the same file, the two record checks | cases | 15 | 51 | 44 |
| real-backend file, the three OS probes | cases | 90 | 306 | 261 |
| `packages/sdk/test/broker-overhead.ts` | support | 60 | 204 | 174 |
| **total** | | **455** | **1,547** | **1,320** |

- **Checkpoint:** after the request-shape probes, about 290 raw, a share of 0.64; stop past about 1,060 measured. Cut: the overhead (about 75 raw), and if needed the OS probes (about 90 raw), to T97c.1 or a further insert before T97c.

**T97c, the census scanner, and T97c.1, the census run** (plan check: 510 raw for the census; past the limit whole, about 560 raw, about 1,904 at 3.4 times and 1,624 at 2.9; split by ruling 1 for the T97 split, point 3)

| file | insert | kind | raw | 3.4 times | 2.9 times |
|---|---|---|---|---|---|
| `tooling/scan/secret-census.mjs` | T97c | tooling source | 130 | 442 | 377 |
| `tooling/test/secret-census.test.mjs` | T97c | cases | 110 | 374 | 319 |
| **T97c** | | | **240** | **816** | **696** |
| `tooling/test/secret-census-run.test.mjs` | T97c.1 | cases | 220 | 748 | 638 |
| real-backend file, rows 3 to 7 and 14 | T97c.1 | cases | 100 | 340 | 290 |
| **T97c.1** | | | **320** | **1,088** | **928** |

- **T97c** is about 844 under about 1,660 at 3.4 times. At T96c's measured rates (source about 1.8 times, cases about 10) it is about 1,334, and passes the limit only once its cases land above about 13 times their raw lines.
  - **Checkpoint:** after the byte and file passes, test-bound (about 90 raw of source and 70 of cases, about 160 raw, about 544 at 3.4 times), a share of about 0.67; stop past about 1,660 × 0.67, about 1,110 measured.
  - **Cut:** the store passes and the command with their cases (about 80 raw, about 272 at 3.4 times), to T97c.1, by the coordinator.
- **T97c.1** is about 572 under about 1,660 at 3.4 times. It is all cases; at T96c's case rate (about 10 times) it would be about 3,200, and it passes the limit once its cases land above about 5.2 times. So the re-anchor at T97c's close reads the earlier inserts' measured case rate, and names the cut before the insert if it is near T96c's (ruling 1 for the T97 split, point 8).
  - **Checkpoint:** after the fixture-backend run, test-bound (about 220 raw, about 748 at 3.4 times), a share of about 0.69; stop past about 1,660 × 0.69, about 1,140 measured.
  - **Cut:** the OS rows on the real backend (about 100 raw, about 340 at 3.4 times), where the coordinator rules, never into T98.
- **The seam** is draft 1's: T97c takes deliverables 1 and 2 (the scanner and its seeded leaks) with AC1, AC2 and AC3's seeded-leak clause, and a met-in-part note; T97c.1 takes the C0 run, the OS rows, the path subset and the records, with the census ACs, AC6's ADR (SD-103), D-T97c.1-1, D-T97c.1-2 and the flip (ruling 2 for the T97 split, point 2).

## 7. NFT-5's record

- **Where:** `docs/build/reports/T97a-nft5-macos.json`, written by `node packages/sdk/test/nft5.ts --out <absolute path>` on the named Mac, and committed with T97a's PR.
- **Form:** T72's report form, `{ recordedAt, load: { start, end }, swap: { start, end }, record, reference, medians }`, in which:
  - **`record`** is T20's `testkit.timing-record` (SD-049): two conditions (`plain`, `sandboxed`), each `collection: "isolated"` with 3 warm-ups apart and N ≥ 20 samples, `basis` `monotonic-real`, durability `{ store: "fence-registry", mode: "fsync" }` (§ 1, choice 3), admitted by `checkTimingClaim`;
  - **`reference`** names S1 F22 (about 10 ms; +8.7 and +9.8 ms) and NFT-5's target row (spec :4873);
  - **`medians`** states each condition's median and their difference.
- **No verdict.** T99 judges NFT-5 (p50 ≤ 15 ms, p99 ≤ 40 ms). Its verdict states the record's qualification: the measured path's fsync'd fence-registry appends, and S1's reference timed bare `sandbox-exec` against the same command, round-robin (ruling 2 for the T97 split, point 4; T99's note at T97a's insert).
- **No duration asserted.** The checks read shape and N only.
- **T97b's overhead record** takes the same form at `docs/build/reports/T97b-broker-overhead-macos.json` (N ≥ 5, 20 taken), with S4 F11 as its reference.

## 8. The validator, and the PHASE LOG lines' byte counts

**The run (revision 2).** One run, in tree mode, in the foreground, from 2026-12-11T01:43:55Z to 01:44:33Z, with `--now` 2026-12-11T01:43:50Z from the clock.
- **The copy:** a fresh `git archive 810591cbb3f4fd37a8666b57f22e3039c836f8fe` in the scratch directory, with `TMPDIR` in scratch, a `mktemp` shim first on `PATH` and `--json` to a scratch path. The copy was deleted after the run.
- **Placed:**
  - the four chain rows after row `98`, in order: `98a`, `98b`, `98c` (T97c), then `98c` (T97c.1);
  - the four contracts;
  - T97a's insert lines only: its Plan extensions line at the manifest's end (the section closes the file), the CURRENT STATE edit (`nextTicket: T97a`, `updatedAt`), its PHASE LOG line at the LEDGER's end, the OPEN FINDING after the last line of `## OPEN FINDINGS`, and the four amendment notes (T97's, T99's, T102's and T104's).
- **Filled:**
  - `<chainTip>` as `stevenvitali/heniochos-spec1-t96c`;
  - `<base>` as `810591cb`;
  - `<date>` as 2026-12-11T01:43:50Z, or its date, by each record's form;
  - `<rounds>` as 1;
  - `<D-T97 row>` as D-T97-1.
- **Not placed:** T97a's DEFERRALS note at the insert, since `<D-T97 row>` does not exist at 810591cb (T97 opens it at its close); the other inserts' lines; every close-time line.

**The result:** no violations, 131 warnings. 126 are the accepted list's lines (`BUILD/tools/accepted-warnings.txt`, 126 lines), each present. The other five are the expected ones:
- `~ ledger: LEDGER nextTicket 'T97a' is not the lowest chain row that has not landed ('T97'; …)`;
- `~ reqindex: ticket 098a_T97a__s1-probes-and-nft5.md stamps REQ-SEC-113 but the manifest index assigns it to 'T97'`;
- `~ reqindex: ticket 098b_T97b__broker-probe-set.md stamps REQ-SEC-446 but the manifest index assigns it to 'T97'`;
- `~ reqindex: ticket 098c_T97c.1__census-run.md stamps REQ-SEC-445 but the manifest index assigns it to 'T97'`;
- `~ reqindex: ticket 098c_T97c__census-scanner.md stamps REQ-SEC-445 but the manifest index assigns it to 'T97'`.

No other warning appeared. After the run, the two census contracts took body-wording edits only: the host-safety list and "with literal imports" restored to revision 1's words, two security-case rows of the drafter's own dropped from T97c.1, and one grammar fix in T97c. No heading, field, row or placed line changed. (Draft 1's run, at 2026-12-11T01:09:05Z, placed draft 1's three inserts and gave 130 warnings: the 126, its `nextTicket 'T97c'` line and three reqindex lines.)

**The PHASE LOG `inserted` lines,** in UTF-8 bytes with the newline excluded, all under 2 KiB:

| line | as written | filled (10-character date, 7-character base, the predecessor's branch, one-digit rounds, D-T97-1) | in the validator's fill |
|---|---|---|---|
| T97a's | 1,433 | 1,445 | 1,447 |
| T97b's | 1,431 | 1,444 | 1,445 |
| T97c's | 1,273 | 1,286 | 1,287 |
| T97c.1's | 1,313 | 1,326 | 1,327 |

T97a's line was 1,403 written (1,416 filled) after review 1's replacements; revision 2 adds "four" and "and ruling 1 for the T97 split".

## 9. What is left

Nothing in this revision. The coordinator still has to:
- confirm the ADR numbers (ADR-380 to ADR-383) and the row ids at each insert;
- rule the two cut targets this revision maps (§ 10, points for the coordinator);
- re-anchor each contract at its predecessor's close, with T97c.1's cut named before its insert if the measured case rate is near T96c's (ruling 1 for the T97 split, point 8);
- re-anchor T97a, then have revision 2 reviewed in fresh contexts (ruling 2 for the T97 split, point 7).

## 10. Revision 2: the changes

Revision 2 was made under the coordinator's revision START 1 for the T97 split (`2026-12-11-T97-split-revision-1-start.txt`, SHA256 `38c93496b29db99c43ed0071077cac0fac0b52e5dead7f73c0a02f44effc22fc`), from a copy of revision 1 (review 1's 37 replacements, accepted by ruling 2 for the T97 split, point 1). Review 1 is `BUILD/inserts/T97a/review-1.md` (SHA256 `e77564127996ba81420c196fe3561a1adc4fd6c0355d103dffb66459a1afacd4`); ruling 2 for the T97 split is `2026-12-11-T97-split-ruling-2.txt` (SHA256 `8ed4e5c4c7e5725f7f5f18e4cc28c227131c21fadf554c01a833507189b1d382`).

**The split of T97c** (ruling 1 for the T97 split, point 3; ruling 2 for the T97 split, point 2; review 1, "The seam"):
1. **`T97c/098c_T97c__census-scanner.md`** replaces `T97c/098c_T97c__secret-path-census.md`. It takes:
   - deliverables 1 and 2 (the scanner and its seeded leaks), AC1, AC2 and AC3's seeded-leak clause (its AC2), Host seeded at the scanner only (ruling 1 for the T97 split, point 6);
   - ADR-382, citing SD-103 and not owning it;
   - a met-in-part note on `<D-T97 row>`, and no row;
   - consumers T97c.1, T104 and T121; "Next: T97c.1, then T98";
   - its own checkpoint, re-based on its whole (about 240 raw): stop past about 1,110 (§ 6).
   - Its Depends on drops T96c and T94n.3, which serve only the C0 run (review 1, "The seam").
2. **`T97c.1/098c_T97c.1__census-run.md`** is new, in T95a.1's form (Sequence 98c, branch `stevenvitali/heniochos-spec1-t97c-1`, rows `D-T97c.1-`). It takes:
   - the C0 run over rows 1 to 17, 19, 21, 24 and 26 to 28, with residuals 11, 13 and 15 and C1 rows 18, 20, 22, 23 and 25 out of scope;
   - the OS rows on the real backend, and the path subset by tier;
   - ADR-383, owning SD-103 (T97's AC6, its AC4), recording that no C0 path reaches Host;
   - `<D-T97 row>`'s flip, D-T97c.1-1 (REQ-SEC-445's LV-05 leg) and D-T97c.1-2 (REC.2, the three readings; ruling 1 for the T97 split, point 4);
   - its reqindex warning, "Next: T98", and its own checkpoint at about 1,140 (§ 6).
3. **The ledger lines.** `T97c/ledger-lines.md` is rewritten for the scanner: no amendment note, a met-in-part close note, no row. `T97c.1/ledger-lines.md` is new. T104's SD-103 note moves to it, citing ADR-383 and T104's :22, :33 and :64 (review 1, "The seam"), with the flip and the two rows.

**The changes outside T97c,** carrying the split through (revision START 1, task 2):
- **T97a's and T97b's contracts:**
  - the Goal reads "four run-time inserts", and names the split (ruling 1 for the T97 split, point 3);
  - the Load cites rulings 1 and 2 for the T97 split, which now bind these contracts (route finding, cuts, re-pricing; review 1's replacements, NFT-5's qualification);
  - Out of scope reads "T97c's and T97c.1's";
  - the ADR consumers and the Notes' consumer lists name T97c.1 for the route hand-off and the keystore-read form, the census run's users of them; T97a's ADR-380 also names T104, which takes the route finding's note at T97a's insert (ruling 1 for the T97 split, point 1);
  - T97a's cut reads "Never into T97b (ruling 1 for the T97 split, point 7)", in place of the drafter's notes;
  - T97b's cut targets read T97c.1 or a further insert before T97c, in place of "T97c's second half or an insert before T97c" (draft 1's half 2 is T97c.1; T97c is T97a's ruled target);
  - "Why this is an insert" names the census's division.
- **T97a's and T97b's ledger lines:**
  - the chain rows, Plan extensions lines, PHASE LOG lines and `<D-T97 row>` insert notes read "four run-time inserts" and cite ruling 1 for the T97 split; T97a's Plan extensions line also cites ruling 2 for the T97 split;
  - T97's note reads "split five ways" (T97 and its four inserts; review 1's replacement already named T97c.1's items);
  - T97a's § 4 reads "T104's later notes come at T97b's and T97c.1's inserts; T97c's insert takes none" (review 1, "The seam");
  - the § 7 drafter headings and notes name T97c.1 where the route hand-off and the keystore-read form are reused;
  - T97b's checkpoint-cut note takes the same targets as its contract.
- **T99's note at T97a's insert** gains ruling 2 for the T97 split, point 4's sentence: NFT-5's record names its durability (the fence registry's fsync'd appends), and S1's reference timed bare `sandbox-exec` round-robin, so T99 reads the comparison as qualified by both and states that qualification in its verdict. T97a's § 7 note for T99's drafter says the same.
- **This file:**
  - the title, the file list, choices 1, 6, 7 and 8, the moved-items table, § 3 (T97c and T97c.1 apart), § 4's table and § 6's tables follow the split;
  - § 5 records each point's ruling (ruling 1 for the T97 split, points 1 to 7);
  - § 7's record now reads durability `{ store: "fence-registry", mode: "fsync" }`, which review 1's NFT-5 durability finding fixed in the contract and choice 3 but not here, and adds T99's qualification;
  - § 8 and § 9 are this revision's.

**Points for the coordinator** (none blocks the revision):
1. **T97b's cut target.** No ruling names it. This revision maps draft 1's "T97c's second half" to T97c.1, whose margin at 3.4 times is about 572 against the cut's about 561 (the overhead and the OS probes), or a further insert before T97c.
2. **T97c's cut** (the store passes and the command, about 272) is named to T97c.1, whose margin it would thin to about 300. A further insert is the alternative.
3. **T97c.1 is all cases.** At T96c's case rate (about 10 times) it prices at about 3,200, so its re-anchor will likely name the OS rows as a cut before the insert (ruling 1 for the T97 split, point 8).
4. **Two reqindex lines for REQ-SEC-445,** one per half; both are expected, and each half's § 6 adds its own accepted-warnings line.

## 11. Revision 3: T97a re-anchored at T97's close (84c5065b)

Revision 3 was made under the coordinator's revision START 2 for the T97 split (`2026-12-11-T97-split-revision-2-start.txt`, SHA256 `ae1f5384c8cb9c73c08897c717b6191fab18ce7f642e9e712bcea98374782669`), in place, on the coordinator's byte-for-byte copy of revision 2.
- **What T97 landed:** change 1990fd34, close 84c5065b. Its return is `BUILD/returns/T97.md` (SHA256 `e54aec1b…`), and the chain notes frozen at its close are `_coordinator/2026-12-11-chain-notes-at-84c5065b.md` (SHA256 `cd2ad79d…`).
- **What was read:** everything at 84c5065b, with `git diff 810591cb 84c5065b` for T97's change.
- **What changed:** only T97a's two files and this section. T97b, T97c and T97c.1 are unchanged, and their points are below.

### 11.1 T97 as built, against what T97a assumed

1. **The sandbox kit** (ADR-379 decision 12; `packages/sandbox/test/kit.ts:38–183`) is as assumed: S2's adoption runs on the real `sandbox-exec`, S3 has `SANDBOX_CASES` and the 18 `LOCAL_CASES` (:180), S4 has `run` and `policy` (:151–165), and S6 is not-run. There are two differences:
   - **No `backend` on the kit.** Draft 1 said T97's kit declares `backend`; it does not. The part's backend is `STAGE_TABLE`'s (`packages/testkit/src/conformance.ts:75`), which makes S6 required (`packages/testkit/src/kit.ts:692–694`). This is a name change only.
   - **The no-network guard.** At T97, `kit.ts:1` and `kit.test.ts:1` load `macos/no-network.ts` first, so `net.connect`, `http.request`, `https.request`, `tls.connect`, `dns.resolve` and `fetch` throw in the kit's process (:17–30). `SANDBOX_LIVE`'s scripted proxy may listen on loopback but never dials, so probe 4's 200 is the proxy's own scripted answer. This is substantive (S1 in § 11.4).
2. **`requireSeams`** (decision 10; `egress/src/client.ts:518`, :989). T97a starts no egress client of its own. Its proxied probes go through the composition's broker, whose caller `src/defaults/run-broker.ts` passes both seams (decision 10's list). No change.
3. **D-T97-1** (opened 2026-12-11T03:18:12Z) routes T97a's items as T97a holds them: deliverable 1 (the five probes, start-up overhead at N ≥ 20, NFT-5's record), AC1, the S6 hook, and REQ-SEC-113's LV-03 row. No change.
4. **D-T46-8's T97 note** (2026-12-11T03:18:12Z) reads met in part: the S6 hook goes to T97a, S6's run stays T102's, and the row stays OPEN. T97a's close note follows it. The only change is the full stamp.
5. **ADR-379's decisions 7, 12 and 13** are as assumed. ADR-380 is the next number at 84c5065b.
6. **Anchors.** T97's change moved no anchor T97a cites except in `egress/src/client.ts`: one line at :33, six at :508–518 and two at :988–989. So `mint`'s returned credentials, :932–948 at 810591cb, are now :938–954, in the OPEN FINDING and T104's note. T97 changed no `tooling/`, `sdk`, `testkit`, sandbox `src` or macOS test-support file, so every other anchor holds.

### 11.2 The S6 hook's run in CI

- **krn-221 never runs S1's probes.**
  - `tooling/kits/standalone.mjs:270` calls `runStandalone` with no `live`.
  - The runner reads S6 as `blocked`, `live-leg-not-run`, whenever `options.live` is absent, whatever the kit's `live` (`packages/testkit/src/kit.ts:766–767`).
  - Its child does load `live.ts` with the kit, so S2's module-load probe reads `live.ts`'s imports (`standalone.mjs:248–256`).
- **`kit.test.ts`'s landed case passes no `live`** (:18–25), and S6 stays not-run (:63).
- **T97a's own new case passes a `LiveLeg`.**
  - S6 then runs `SANDBOX_LIVE` (`kit.ts:768–776`) on the real `sandbox-exec`, in the sandbox package's suite, at every gate, on both Node lines.
  - `runStandalone` runs every stage, so the case also runs S2–S4 again. `kit.test.ts` took 4.4 s on each line at T97's gate.
- **So the gate runs the probes, through T97a's case.** The contract now states:
  - the gate (deliverable 3);
  - the host safety: AC4 names `SANDBOX_LIVE` under that case among the real-backend cases, and the proxy never dials;
  - the time on the watched list (AC7).

### 11.3 The re-pricing

Each class is priced at its own measured rate (ruling 1 for the T97 split, point 8):
- **The S6 hook** is priced at T97's sandbox kit: 239 lines measured against about 100 raw, about 2.4 times (`docs/build/runs/T97.md`). T97 as a whole measured 841 against about 383 raw, about 2.2 times.
- **The probe cases and the NFT-5 record** are priced at T96c's cases and their support: 890 measured against the 90 priced, about 9.9 times (the chain notes, T96c).

| class | files | raw | 3.4 times | 2.9 times | rate | at that rate |
|---|---|---|---|---|---|---|
| the probe cases | the real-backend file, the five probes and the route hand-off | 180 | 612 | 522 | 9.9 | 1,782 |
| the NFT-5 record | `nft5.ts` 80, the record's two checks 30 | 110 | 374 | 319 | 9.9 | 1,089 |
| the S6 hook | `live.ts` 80, `kit.ts` 5, `kit.test.ts` 25 | 110 | 374 | 319 | 2.4 | 264 |
| **T97a** | | **400** | **1,360** | **1,160** | | **3,135** |

- **Checkpoint:** after the five probes. Their share is about 0.57 at the measured rates, so the stop-past figure is about 945 (about 750 at 3.4 times before). The named cut is now deliverables 2 and 3 (about 1,353 at the measured rates); the S6 hook alone (about 264) no longer brings the rest under the limit.
- **`live.ts` priced as cases** (it writes five new scenarios) would add about 600.

### 11.4 Every change, by file and line (revision 3's lines)

The kinds are A (anchor), N (name), R (record) and S (substantive). The totals are 19 A, 4 N, 22 R and 4 S.

**The substantive changes:**
- **S1:** the S6 proxy answers from its script and never dials, because T97's kit loads the no-network guard (contract :77, :79).
- **S2:** `kit.test.ts`'s live-leg case is a gate-run real-backend case. The contract says so in deliverable 3 (:82), AC4's host-safety list (:122) and AC7's watched times (:127).
- **S3:** `live.ts` imports public entry points and Node built-ins only, since krn-221's child loads it (:83, :121).
- **S4:** the re-pricing at measured rates. It changes:
  - the size table and its bullets (:221–238);
  - the checkpoint's share and its stop-past figure, about 945 (:240);
  - its named cut, now deliverables 2 and 3 (:241);
  - the size clauses of the Plan extensions line (ledger :36) and the PHASE LOG line (ledger :53);
  - the coordinator's note (ledger :148).

**`T97a/098a_T97a__s1-probes-and-nft5.md`:**
- :20 N, T97 as built (ADR-379 decisions 7, 10 and 12).
- :30 R, D-T97-1 in place of the placeholder.
- :43 N, ADR-379's decisions 7, 12 and 13 named.
- :48 A, the code cited at 84c5065b.
- :49 R, D-T97-1.
- :50 A, REQ-SEC-113's index line at 84c5065b.
- :64 A, the route anchors at 84c5065b.
- :76 A, `kit.ts:27`'s support imports.
- :77, :79 S1.
- :81 N, the kit's `live` and no `backend` (`STAGE_TABLE`, `conformance.ts:75`; `kit.ts:692–694`).
- :82 A, `kit.test.ts:17–65` and :63, testkit's `kit.ts:766–776`; with S2.
- :83 A, `standalone.mjs:270` and :248–256; with S3.
- :85 R, D-T97-1.
- :121 S3.
- :122 S2.
- :124 R, D-T97-1.
- :127 S2.
- :128 N, ADR-380 as the next number.
- :164 A, "at 84c5065b".
- :173 A, `runStandalone` :684 and the backend :692–694.
- :178–182 A, T97's files by line.
- :209 R, split ruling 1's points.
- :216 R, the re-anchor.
- :220 R, the watched times at T97's gate.
- :221–241 S4.
- :245 R, the re-anchor.

**`T97a/ledger-lines.md`:**
- :5 R, the re-anchor.
- :7 R, the placeholders left.
- :11–16 R, the date rule's rows (D-T97-1 and D-T46-8 hold 2026-12-11, so every note on them takes the full stamp), `<close date>`, and the filled values: base `84c5065`, chain tip `t97`, D-T97-1 and 2 rounds.
- :21–22 R, the split rulings cited.
- :27 A, rows 98 and 99 at 84c5065b.
- :36 R, the Plan extensions line (84c5065b, D-T97-1, 2 rounds); with S4.
- :50 R, the PHASE LOG line's place (after T97's `done` line, :414).
- :53 R, the PHASE LOG line filled; with S4.
- :60, :66, :72, :78 A, the four contracts' last notes at 84c5065b (unchanged by T97).
- :63 R, D-T97-1 in T97's note.
- :81 A, `client.ts:938–954` in T104's note.
- :90, :104 R, the D-T97-1 headings.
- :96 R, the full stamp on the insert note.
- :118 R, the full stamp on D-T46-8's close note.
- :122 A, no `D-T97a-` id at 84c5065b.
- :140–147 R, confirmed at T97's close.
- :148 R, re-priced, with the cut named before the insert; with S4.
- :149 A, the OPEN FINDING's place (line 76 at 84c5065b).
- :152 A, `client.ts:938–954` in the OPEN FINDING.
- :166 A, "At 84c5065b".

### 11.5 Points for the coordinator

1. **T97a passes the read limit at the measured rates.** It prices at about 3,135, and the five probes alone at about 1,782. By ruling 1 for the T97 split, point 8, the cut is named before the insert. The options:
   - **(a)** Deliverables 2 and 3 (about 1,353 at the measured rates) go to a further insert before T97c (T97a.1, at row 98a in T95a.1's form, before T97b). Point 7 allows this, since it is not T97b. T97a keeps the probes.
   - **(b)** As (a), and the probes are also divided: probes 1, 2 and 5 (no broker) and probes 3 and 4 (the broker, with the route hand-off).
   
   **Recommendation:** (a), with T97a's checkpoint re-based after probes 1, 2 and 5. The 9.9-times rate is T96c's, whose cases outgrew their count. The probes reuse a landed harness, so their measured rate may sit nearer T97's 2.2, and the checkpoint will measure it.
2. **The live-leg case** runs the whole kit again at every gate, about 4.4 s more on each line on top of S6's five probes, under the D-T61-1 intermittent loopback deny with ADR-258's retry.
3. **`<rounds>` is filled as 2;** a third review changes it.

### 11.6 Points for the later inserts (no edits made)

- **T97b:**
  - `requireSeams` (`client.ts:518`, :989): every probe that starts a client or a standalone broker, the gate-refusal and broker-death probes among them, passes `append` and `keyed`, or meets `seam_missing` at `["deps", name]` before any frame or fork.
  - Its `client.ts` anchors move: `createEgressDecider` :128 → :129, `connectBroker` :508 → :512, `startEgressBroker` :978 → :984 (contract :172).
  - Its "after R2" hedges are settled: option (a), `egress` 0.6.1 (contract :211, ledger :121).
  - `<D-T97 row>` is D-T97-1, which holds 2026-12-11, so its notes on that date take the full stamp.
  - ADR-379 names T97b as a consumer, beside `BROKER_CASES`.
- **T97c:**
  - D-T97-1 and ADR-379 decision 13 route all of deliverable 3 (the census, AC3, AC6 and REQ-SEC-445's LV-05 row) to "T97c (98c)", and D-T97-1 notes that it may split again. T97c's met-in-part note reads that routing as ruling 1 for the T97 split, point 3, divides it.
  - ADR-379 names the egress kit's `SECRET_CASES` as the census's fixture-layer neighbours.
- **T97c.1:**
  - D-T97-1's closure says "the last of the three to land flips this row"; T97c.1, the fourth, is the last.
  - Its flip needs a UTC date not already in the row, which holds 2026-12-11 now and gains each insert's date. If T97c.1 closes on such a date, the coordinator flips it later.
  - The real-backend file is unchanged at 84c5065b (16 cases, 27.7 and 27.6 s at T97's gate).

### 11.7 The validator and the PHASE LOG line

- **The run:** one run, in tree mode, in the foreground, 2026-12-11T03:37:57Z to 03:38:36Z, with `--now` 2026-12-11T03:37:45Z. It ran against a fresh `git archive 84c5065b…` in scratch, which was deleted after.
- **Placed:**
  - the four rows after `98`: `98a`, `98b`, `98c` (T97c), then `98c` (T97c.1);
  - the four contracts;
  - T97a's insert lines only: the Plan extensions line, the CURRENT STATE edit (`nextTicket: T97a`), the PHASE LOG line after T97's `done` line, the OPEN FINDING after line 76, the four amendment notes, and D-T97-1's insert note with the full stamp.
- **The result:** no violations and 130 warnings: all 126 accepted lines, plus the four reqindex lines (T97a REQ-SEC-113, T97b REQ-SEC-446, T97c and T97c.1 REQ-SEC-445). There was no `nextTicket` line and no other warning.
- **The PHASE LOG `inserted` line:** 1,470 bytes as written and 1,474 filled (a 10-character date), under 2 KiB.

## 12. T97b re-anchored at T97a's close (264fc1ee)

This section was made under the coordinator's revision START 3 for the T97 split (`2026-12-11-T97-split-revision-3-start.txt`, SHA256 `9f25955f3ace4030fc4c1f7b255512c44b47c516825b3903fd5f24451bb4e1cd`). The work was done in place, on the coordinator's copy of `final/T97b/` and `final/notes.md`, frozen in `BUILD/inserts/T97b/base/`: the contract `3afe30ee…`, its ledger lines `5c2157e6…` and these notes `a1efaae3…`.
- **What T97a landed:** PR #183, change 46dd6858 and close 264fc1ee, on its insert 2550a37b. Its return is `BUILD/returns/T97a.md` (SHA256 `1c2a8551…`). The chain notes frozen at its close are `_coordinator/2026-12-11-chain-notes-at-264fc1ee.md` (SHA256 `a1e11b32…`), including "Records" and its dated correction.
- **What was read:** everything at 264fc1ee, with `git diff 2550a37b 264fc1ee` for T97a's change and `git diff 810591cb 264fc1ee` for T97's and T97a's changes together. Rulings 3 and 4 for the split, review 2 and `apply-review-2.py` were also read, each re-hashed first.
- **What changed:** only T97b's two files and this section. T97c and T97c.1 are not in this directory; each re-anchors at its predecessor's close, and their points are in § 12.5.

### 12.1 T97 and T97a as built, against what T97b assumed

1. **T97's surface** (§ 11.6's points, now applied). T97a changed no `src` (its diff touches tests, the report and records only), so each holds at 264fc1ee:
   - `requireSeams` at `client.ts:518` and :989, before any frame or fork;
   - the anchors `createEgressDecider` :129, `connectBroker` :512 and `startEgressBroker` :984;
   - option (a) and `egress` 0.6.1;
   - ADR-379's Consumers line, which names T97b beside `BROKER_CASES` and says its gate-refusal and broker-death probes start a client that `requireSeams` guards.
2. **T97a's `describe`, `real`'s options and the route hand-off** are as T97b assumed, now named:
   - the `describe` :1309–1428;
   - `real` :236, with `env`, `grants`, `unmatched`, `presets` and `route`;
   - `wrapped`'s `o.route` :171, and `handOver` :1245–1265.

   The hand-off is allowlist names, not argv (ADR-380 decision 2). T97b's OS probes take a new `describe` beside T97a's.
3. **The retry** is T97a's `retried` loop (:1270–1274): only exit 7 retries, up to 3 attempts, each logged. ADR-380 decision 1 wraps each curl that reaches the broker (probes 4 and 3) and keeps probes 2 and 5 to one strict try. T97b now says the same (S1).
4. **Difference: `nc -z` prints nothing.** `nc -z` without `-v` prints nothing on a refused connect (`docs/build/runs/T97a.md`, its progress at 04:23Z). Curl without `-v` prints only `Couldn't connect to server` (ADR-380, Alternatives).
   - T97b's direct connect read `/usr/bin/nc -z`'s `Operation not permitted`. It now runs `nc -v -z -w 5` or `curl -v`.
   - Broker death's two curls now take `-v`, and the leg through the broker reads `Connection refused` (S2).
5. **Difference: the record's durability.** T97b said durability `none`. `timing.ts:229` keeps `none` for work that writes nothing durable, and T97a's record names its path's writes (ADR-380 decision 3; T97a's contract, "never `none`").
   - A composed route request records its decision and the `secret.use` permit before it (the real-backend file, :1391–1402).
   - So T97b's record names that store and its mode, and the worker records them in ADR-381 (S3).
6. **The report form** is T97a's: `{ recordedAt, load, swap, record, reference, medians }` (`nft5.ts:210–237`).
   - T97a's `reference` is `{ finding, target, form }`. T97b's states F11 (`finding`) and F11's form beside its own (`form`).
   - No spec row sets a per-request figure: REQ-SEC-446 (spec :2175) asks only for the overhead against S4's reference, and NFT-1 to NFT-6 name none. So the record names no target. Its checks read T97a's keys (S3).
7. **D-T97a-1** is the id T97b expected. It is the newest kind-V leg row, so D-T97b-1 now takes its form (D-T96c-1's before).
8. **The real-backend file:**
   - 20 cases, 16 before T97a;
   - 32.9 and 30.5 s on v24 and v26 at T97a's gate;
   - its harness at :135–323 (:123–291 at 810591cb), and T97a's block at :1236–1495.
9. **ADR-381** is the next number: no ADR-381 exists at 264fc1ee, and T97's note of T97a's insert (line 101) names it.
10. **T97a took no cut.** It measured 787, with its checkpoint at 203 against about 750 (ADR-380 decision 6). So T97b's sentence on T97a's cut is settled.
11. **REQ-SEC-446's index line** is :2781 at 264fc1ee (:2780 at 810591cb). T97a's chain row, inserted above the index, moved it by one line.

### 12.2 The re-pricing

| class | files | raw | 3.4 times | 2.9 times | rate | at that rate |
|---|---|---|---|---|---|---|
| support | `probe-support.ts` | 60 | 204 | 174 | 2.4 (comparable landed, ruling 3, point 2) | 144 |
| `sdk`-suite cases | the 12 request-shape probes | 230 | 782 | 667 | 2.4 (the same) | 552 |
| report checks | the overhead record's two checks | 15 | 51 | 44 | 2.27 (T97a's record checks, 68 against 30) | 34 |
| real-backend probe cases | the three OS probes | 90 | 306 | 261 | 1.28 (T97a's deliverable 1, 231 against 180) | 115 |
| script | `broker-overhead.ts` | 60 | 204 | 174 | 2.96 (T97a's `nft5.ts`, 237 against 80) | 178 |
| **T97b** | | **455** | **1,547** | **1,320** | | **1,023** |

- **The checkpoint** stays after the request-shape probes, 290 raw: 986 at 3.4 times and 696 at the measured rates. Its share is 0.64 at 3.4 times and 0.68 at the measured rates. The stop-past figure is the lower, 1,660 × 0.64, about 1,060, unchanged; at 0.68 it would be about 1,130.
- **The named cut** is unchanged: deliverable 3 (75 raw, 255 at 3.4 times, 212 at the measured rates), and with it if needed deliverable 2 (90 raw, 306 and 115). Its targets are T97c.1 or a further insert before T97c (split ruling 1, point 7).
- **No cut is named before the insert.** With support at the measured rates (322), the cases pass the limit only above about 4.0 times their raw lines, and T97a's case classes measured 1.28 and 2.27. T96c's rate (9.9 times for cases, 1.8 for support) gives about 3,533, the risk the checkpoint guards.

### 12.3 Every change, by file and line (rev-1's lines)

The kinds are A (anchor), N (name), R (record or price) and S (substantive). The totals are 11 A, 18 N, 24 R and 3 S.

**The substantive changes** (a substantive change calls one fresh review):
- **S1, the retry and the order, in T97a's form.**
  - Every positive sandboxed connect to the broker takes T97a's `retried` loop, each attempt logged.
  - Every negative check is one strict try: the keystore reads, the direct connect, and both legs of broker death.
  - Each working control runs first.
  - Contract :93, :94, and AC2 :133.
- **S2, the OS probes' argv, as T97a's evidence gives it.**
  - The direct connect runs `nc -v -z -w 5` or `curl -v`, not `nc -z`.
  - Broker death's curls take `-v`, and the leg through the broker reads `Connection refused`.
  - Contract :96 and :97.
- **S3, the overhead record in T97a's form.**
  - `qualification.durability` names the route path's store and mode, never `none`.
  - The report has T97a's keys, with `reference` stating F11's form beside the record's own and naming no target.
  - The checks read those keys, and no verdict.
  - Contract :101–111, AC3 :134, and the worker's point :226.

**`T97b/098b_T97b__broker-probe-set.md`:**
- :23 N, T97 as built (ADR-379 decisions 5 and 10; `egress` 0.6.1).
- :24 N, T97a as built (ADR-380 decisions 1 to 4).
- :35 R, D-T97-1 in place of the placeholder, with T97a's met-in-part note.
- :48 R, ruling 3 for the split added to Load (the cut sentence and the price cite it).
- :51–52 N, ADR-379's decisions 5, 10 and 13, and ADR-380's decisions 1 to 4.
- :62 A, the code cited at 264fc1ee.
- :63 R, D-T97-1 and D-T97a-1.
- :64 A, REQ-SEC-446's index line :2781.
- :72 N, the seams: `requireSeams` on every probe that starts a client or a standalone broker (`client.ts:512`, :518, :984, :989). The code enforces it, so it is counted as a name.
- :91 A, the new `describe` beside T97a's (:1309–1428).
- :92 N, T97a's form: `real` :236 and its options, `o.route` :171, `handOver` :1245–1265, the allowlist names, `upstream` :1279–1296. The route fix is the coordinator's ruling before T102, by the OPEN FINDING, not T104's.
- :93 and :94 S1.
- :96 and :97 S2.
- :99 N, the script in `nft5.ts`' form (`nft5.ts:11–33`).
- :100 N, the conditions on `monotonicClock`, one after the other; `durability none` moves to :101.
- :101–111 S3.
- :113 R, D-T97-1's note after T97a's.
- :115 R, D-T97b-1 in D-T97a-1's form; no `D-T97b-` id at 264fc1ee.
- :133 S1.
- :134 S3.
- :140 and :142 R, D-T97-1 and D-T97b-1.
- :144 N, ADR-381 confirmed.
- :180 A, the builds-on list at 264fc1ee.
- :187 A, `client.ts` :129, :512, :518, :984, :989.
- :188 A, `timing.ts` :229–230, :262, :291, :399; `nft5.ts` :144, :210–237.
- :189–191 A, the real-backend file: 20 cases and their time, the harness and T97a's anchors.
- :226 S3.
- :227–232 N, "Confirmed at T97a's close" in place of the hedges.
- :237–239 N, three hints from T97a's gate: the `secret.use` permit, the empty argv element, and the first broker connect denied.
- :240–259 R, the price: the measured-rate column and rates, and no cut before the insert.
- :261 and :262 R, the checkpoint's share and stop-past figure (unchanged, about 1,060).
- :263 N, the cut at the measured rates, and T97a took no cut.
- :267 N, re-anchored at 264fc1ee.

**`T97b/ledger-lines.md`:**
- :3 N, T97a's insert named as a form.
- :5 R, the re-anchor at 264fc1ee under revision START 3.
- :7 R, "the placeholders left".
- :11–13 R, the date rule (ruling 4, point 1) and its rows. D-T97-1 holds 2026-12-11; D-T94m-1 holds only 2026-12-02 and 2026-12-09. `<close date>`'s forms.
- :15–16 R, the values filled at this re-anchor.
- :21–25 R, rulings 1 to 4 for the split, with their SHA256s.
- :29 A, the rows' lines at 264fc1ee (249, 250).
- :35 A, the Plan extensions line placed after T97a's.
- :38 R, the Plan extensions line, filled:
  - D-T97-1, 2 rounds, rulings 2 and 4, and the re-anchor at 264fc1ee;
  - T97a's retry and report form;
  - the price at the measured rates (ruling 3).
- :52 A, the PHASE LOG line after T97a's `done` line (:417).
- :55 R, the PHASE LOG line, filled: `264fc1e`, 2 rounds, D-T97-1, D-T97b-1, the chain tip and the price.
- :58 R, its byte count in § 12.6.
- :62 A, T104's last note (:98).
- :65 N, D-T97b-1 named in T104's note.
- :68 N, T97's note (:101) names ADR-381; T121 has no notes.
- :74, :88 R, D-T97-1's headings.
- :77 R, the insert note's path in backticks, as T97a's committed note has it.
- :80 R, the insert note after T97a's close note (line 587), with the full stamp.
- :94 R, the close note's date rule.
- :102–103 R, D-T94m-1's note placement (line 524).
- :106 N, D-T97b-1 in D-T97a-1's form (line 588); no `D-T97b-` id at 264fc1ee.
- :118 R, 127 accepted lines.
- :122 and :124–131 N, "Confirmed at T97a's close", the re-price, and T97a took no cut.
- :136 N, T97c.1's real rows take T97a's retry.

### 12.4 Points for the coordinator

1. **One fresh review.** S1 to S3 are substantive, so this re-anchor calls one fresh review. S1 and S3 carry out revision START 3 (items 1 and 2). S2, and S3's durability, follow from T97a's evidence (§ 12.1, items 4 and 5).
2. **Broker death's leg through the broker.** It is a negative check, so it gets one strict try.
   - Its expected answer is curl's exit 7 with `Connection refused`. That is the same exit as the host's intermittent loopback denial, which prints `Operation not permitted` (ADR-258).
   - In T97a's three gate runs, the denial hit the run's first broker connect (probe 4). The second, probe 3, connected at once on both matrix lines.
   - Under one strict try, a denial there fails the case and never passes it.
   - **Recommendation:** keep one strict try, and run that leg after the run's positive broker connect. If it proves intermittent at the gate, rule a retry keyed on the denial's own line only.
3. **`o.route` after the sidecar's death.** `o.route` reads each dispatch's minted credentials (`environment.credentials`, :171). `handOver` returns no names when no route was minted (:1246–1249).
   - After the case kills its sidecar, a later dispatch may mint no route, or be refused before its exec.
   - Review 3 settled the form in the contract: the kill falls inside the leg's own dispatch, after its mint and before its command (deliverables 1 and 2, broker death). Reusing an earlier route through `o.allow` cannot work, because a later dispatch's `load` is refused `egress_unavailable` before its command runs (`run-broker.ts:560–563`).
4. **The route hand-off.** T97b says the fix is the coordinator's ruling before T102, by the OPEN FINDING. It never says T104 owns it. The LEDGER finding (line 77) already names T97b's real-backend cases.
5. **`<rounds>`** is filled as 2. The coordinator corrects it if a review of this re-anchor runs.
6. **D-T97b-1's opening** is dated by the close's UTC date, since the row is new. D-T94m-1's note takes its UTC date unless the row then holds it.

### 12.5 Points for T97c and T97c.1 (no edits made)

- **T97c:**
  - **The S6 hook will not reach T97c.** T97a took no cut, so the hook, one of the targets ruling 1 for the split allowed T97c, is moot.
  - **REQ-SEC-445's index line** is :2780 at 264fc1ee (:2779 at 810591cb).
  - **D-T97-1** holds 2026-12-11 under four notes once T97b's insert note lands. T97c's met-in-part note on that date takes the full stamp.
  - **The prices:** T97a's classes measured about 1.28 (real-backend probe cases), 2.96 (script) and 2.27 (report checks), about 2.0 in all.
- **T97c.1:**
  - **The real-backend file.** At 264fc1ee it holds 20 cases, and T97b adds three. Its harness is :135–323 (:123–291 at 810591cb). T97a's block is :1236–1428 and its record's `describe` :1445–1495. The file ran in 32.9 and 30.5 s at T97a's gate.
  - **T97a's surface.** Its OS rows reuse `real`'s additive options, `o.route` (:171) through `handOver` (:1245), and `upstream` (:1279).
  - **The retry.** Every positive broker connect takes `retried` (:1270), and every negative check one strict try. T97a's chain notes name T97c.1's real rows for this loop.
  - **The commands.** `nc -z` needs `-v`, and curl needs `-v`, to print `Operation not permitted`. An empty argv element (`-d ''`) kept a scripted call from running.
  - **The ids.** D-T97a-1 is confirmed. T97c.1's flip of D-T97-1 under ruling 4, point 1 is already in `final/` (`b4a7cccc…`).
  - **REQ-SEC-445's index line** is :2780.
  - **The price.** Its cases pass the limit only above about 5.2 times, and T97a's case classes measured 1.28 and 2.27.
  - **The route fix** is the coordinator's ruling before T102 (the OPEN FINDING, line 77), which T97c.1's wording already follows.
  - **The broker-death point.** § 12.4, point 3 may apply to any of its rows that kill the sidecar.

### 12.6 The validator and the PHASE LOG line

- **The run:** one run, in tree mode and in the foreground, from 2026-12-11T05:20:04Z to 05:20:43Z, with `--now` 2026-12-11T05:19:59Z.
  - It ran against a fresh `git archive 264fc1ee…` in scratch, which was deleted after.
  - TMPDIR was the scratch directory, with a `mktemp` shim first on PATH and `--json` written in scratch.
- **Placed:**
  - the three rows after `98a`: `98b`, `98c` (T97c), then `98c` (T97c.1);
  - the three contracts: rev-1's T97b, and `final/`'s T97c and T97c.1;
  - T97b's insert lines only: the Plan extensions line, the CURRENT STATE edit (`nextTicket: T97b`, `updatedAt`), the PHASE LOG line after T97a's `done` line, T104's note, and D-T97-1's insert note with the full stamp.
- **The result:** exit 0, no violations, and 130 warnings. They are all 127 accepted lines, plus three reqindex lines: T97b REQ-SEC-446, and T97c and T97c.1 REQ-SEC-445. There was no `nextTicket` line and no other warning.
- **The PHASE LOG `inserted` line:** 1,564 bytes as written and 1,568 filled (a 10-character date), under 2 KiB.
- **After the run,** one anchor was corrected in the contract (:92) and in § 12: `handOver` ends at :1265, not :1266. The change is one character outside every placed block. It moves no line and no placeholder, so the run was not repeated.

## 13. T97c re-anchored at T97b's close (81ac8372)

This section was made under the coordinator's revision START 4 for the T97 split (`2026-12-11-T97-split-revision-4-start.txt`, SHA256 `c35a1cbb9ab71152743c9683354673e86d7c1e8750de73f2089a860cc2ed4d80`). The work was done in place, on the coordinator's copy of `BUILD/inserts/T97a/final/T97c/` and `BUILD/inserts/T97b/final/notes.md`, frozen in `BUILD/inserts/T97c/base/`: the contract `5314046a…`, its ledger lines `58399827…` and these notes `b1359642…`.
- **What T97b landed:** PR #184 on its insert a454e835, with commits 845f35f1, c0622c3f and b0e51d3e and its close 81ac8372.
  - Its return is `BUILD/returns/T97b.md` (SHA256 `c5894cc2…`).
  - Its rulings are rulings 1 and 2 for T97b (`ac4e7804…`, `2077e0b5…`), with ruling 5 for the split and review 3 before its insert.
  - The chain notes frozen at its close are `_coordinator/2026-12-11-chain-notes-at-81ac8372.md` (SHA256 `ca8b9f89…`).
- **What was read:** every input above, each re-hashed first; everything at 81ac8372; `git diff 810591cb 81ac8372` for T97's, T97a's and T97b's changes together. After the validator run, every SHA in the ledger lines was re-hashed against its file, each cited ruling point re-read, and two figures corrected (§ 13.6).
- **What changed:** only T97c's two files and this section. T97c.1 is not in this directory. It re-anchors at T97c's close, and its points are in § 13.5.

### 13.1 T97, T97a and T97b as built, against what T97c assumed

1. **None of T97c's code surface moved.** Since 810591cb, no change touched `contracts`, `ledger`, `packages/sdk/test/scan-support.ts`, `tooling/sweeps/`, `tooling/lv11/`, `tooling/vitest.config.mjs`, the spec or S4 (`git diff 810591cb 81ac8372 --stat` over those paths is empty). Every anchor in the contract's "What this ticket builds on" holds as drafted, re-checked at 81ac8372: `credentials.ts` :28, :109, :123–124, :136 and :218; `scan.ts` :46 and :53; `scan-support.ts` :33, :52, :55, :66 and :73; `secrets.mjs` :67–76; `registry.mjs` :116; spec :2174, :7216 and :2127; S4 §6 :1068–1117.
2. **Two anchors moved, both from the inserts' records and tests:**
   - AC3's example of a tooling file loading a built package entry is `sdk-composed-containment.test.mjs:88–91` (:76–79 at 810591cb). T97a's imports moved it.
   - REQ-SEC-445's index line is :2781 (:2779 at 810591cb). The 98a and 98b rows moved it.
3. **D-T97-1** routes T97c's items as T97c holds them. Its notes on 2026-12-11 are T97's opening, the coordinator's at T97a's and T97b's inserts, and T97a's and T97b's met-in-part notes. Every note on it on that date takes the full stamp (ruling 4, point 1).
4. **ADR-379's routing.** Decision 13 and the Consumers line route all of deliverable 3 to "T97c (98c)": the census, AC3, AC6 with SD-103's ADR, and REQ-SEC-445's leg row. Ruling 3 for the split, point 7 asks T97c's met-in-part note to read that routing as ruling 1 for the split, point 3, divides it. The close note now does (ledger lines :96).
5. **ADR-382** is the next number: ADR-380 is T97a's and ADR-381 is T97b's. T97's note of T97a's insert (line 101) names it.
6. **The gate's tooling count:** `pnpm test:tooling` ran 719 cases at T97b's gate.
7. **No difference forces a change.** T97c assumed nothing else from T97, T97a or T97b. Their surfaces (the kits, the S1 probes, NFT-5's record, the broker probes and the overhead record) are out of scope here.

### 13.2 The re-pricing

| class | file | raw | 3.4 times | 2.9 times | rate | at that rate |
|---|---|---|---|---|---|---|
| a standalone module with its command | `tooling/scan/secret-census.mjs` | 130 | 442 | 377 | 2.96 (T97a's `nft5.ts`, 237 against 80) | 385 |
| a new case file | `tooling/test/secret-census.test.mjs` | 110 | 374 | 319 | 2.27 (T97a's record checks, 68 against 30) | 250 |
| **T97c** | | **240** | **816** | **696** | | **635** |

- **The case rate** is the high end of the T97 inserts' case classes. T97b measured its `sdk`-suite cases at 1.63 (376 against 230) and its real-backend probes at 2.12 (191 against 90); T97a measured its real-backend probes at 1.28. T97b's overhead file, a timed record run that replaced its script, measured 3.15 (236 against 75), near the scanner's rate. T94n.6a's byte scans measured 2.35 (ruling 3, point 2).
- **The scanner** at T97b's support rate, 3.95 (`probe-support.ts`, 237 against 60), would take the whole to about 764.
- **The checkpoint** stays after the byte and file passes, 160 raw: 544 at 3.4 times and 425 at the measured rates. That is a share of 0.67 at either rate, so the stop-past figure stays about 1,110.
- **The named cut is unchanged:** the store passes and the command with their cases, 80 raw (272 at 3.4 times, 209 at the measured rates), to T97c.1.
- **No cut is named before the insert.** With its source at 385, the ticket passes about 1,660 only once its cases land above about 11.6 times (13 before). T96c's rates give about 1,334.

### 13.3 Every change, by file and line (rev-1's lines)

The kinds are A (anchor), N (name), R (record or price) and S (substantive). The totals, one per bullet, are 7 A, 12 N, 20 R and 0 S.

**`T97c/098c_T97c__census-scanner.md`:**
- :26 N, T97, T97a and T97b as built (ADR-379 to ADR-381): none changed a file this ticket builds on, and only AC3's example moved.
- :39 R, D-T97-1 in place of the placeholder, with T97a's and T97b's met-in-part notes.
- :52 N, ADR-379 decision 13's routing, which split ruling 1, point 3, divides.
- :56 A, the code cited at 81ac8372.
- :57 R, D-T97-1.
- :58 A, REQ-SEC-445's index line :2781.
- :82 R, D-T97-1's note after T97b's.
- :92 R, D-T97-1's flip.
- :93 N, T97b's overhead record named among its items.
- :114 A, AC3's example at `sdk-composed-containment.test.mjs:88–91`.
- :116 R, D-T97-1.
- :118 N, ADR-382 confirmed.
- :152 A, the builds-on list at 81ac8372, unchanged since 810591cb.
- :159 N, 719 tooling cases at T97b's gate.
- :181 N, "Confirmed at T97b's close" in place of the hedge.
- :182–184 N, a hint from T97b's gate: a mutant is killed only on its own assertion, and its build is checked first.
- :185–197 R, the price: the measured-rate column, the rates and the T96c threshold, about 11.6 times.
- :199–200 R, the checkpoint and the cut at the measured rates. The figures are unchanged: about 1,110, and about 80 raw.
- :204 N, re-anchored at 81ac8372.

**`T97c/ledger-lines.md`:**
- :3 N, T97a's and T97b's committed inserts named as forms.
- :7 R, the re-anchor at 81ac8372 under revision START 4.
- :10 R, "the placeholders left".
- :14–17 R:
  - the date rule (ruling 4, point 1);
  - D-T97-1's five notes on 2026-12-11, so every note takes the full stamp;
  - `<close date>` as the full stamp;
  - `<sha>` defined.
- :19–24 R, the values filled at this re-anchor.
- :29 and :31–33 R, ruling 1's pricing point named; rulings 3 and 4 for the split cited, and any review of this re-anchor.
- :37 A, rows 250 and 251 at 81ac8372.
- :43 A, the Plan extensions line placed after T97b's line of 2026-12-11T05:45:32Z.
- :46 R, the Plan extensions line, filled:
  - reviewed, and re-anchored at 81ac8372;
  - the price at the measured rates;
  - D-T97-1 and 2 rounds;
  - "Next: T97c, then T97c.1, then T98", in T97a's and T97b's form.
- :60 A, the PHASE LOG line after T97b's `done` line (:419).
- :63 R, the PHASE LOG line, filled: `81ac837`, the price, D-T97-1, the chain tip and 2 rounds.
- :66 R, its byte count in § 13.6.
- :71–73 N, T97's note (line 101) names ADR-382 and ADR-383; T104's last note is line 100; T121 has no notes.
- :79 and :93 R, D-T97-1's headings.
- :85 R, the insert note after T97b's close note (line 587), with the full stamp.
- :96 R, the close note: D-T97-1's routing read as split ruling 1, point 3, divides it (ruling 3, point 7), and "Change commit <sha> … PR: stacked", as T97a's and T97b's close notes carry it.
- :99 R, the close note's date rule.
- :109 R, 128 accepted lines.
- :113 and :115–119 N, "Confirmed at T97b's close" and the re-price.
- :124 N, the pointer to § 13.5 for T97c.1's drafter.

### 13.4 Points for the coordinator

1. **No substantive change,** so this re-anchor calls no fresh review by the START's rule. `<rounds>` is filled as 2.
2. **ADR-379's routing.** Decision 13 and the Consumers line give "T97c" all of deliverable 3: AC6, SD-103's ADR and REQ-SEC-445's leg row included. T97c's close note now reads that routing as divided (ruling 3, point 7). ADR-382's accounting (AC6) should say the same, so that a reader of ADR-379 finds the split. The contract already asks for "the cut's accounting for this ticket's items", so no edit is made.
3. **The scanner's rate.** It is priced at T97a's script (2.96), the closest standalone module with a command. At T97b's support rate (3.95) the whole is about 764. Both are far under the limit.
4. **The D-T97-1 row** will hold six notes on 2026-12-11 after this insert. Its later notes on that date take the full stamp, and so does T97c.1's flip (ruling 4, point 1).

### 13.5 Points for T97c.1 (no edits made)

1. **The keystore-read form** (ADR-381 decision 2), for census row 5:
   - after a workspace read, `/bin/cat` of `<home>/.heniochos/keys/keys.db` and of the `kek-file` KEK `<home>/.heniochos/custody/root/kek-<epoch>.key`, each found under the world's home;
   - each prints `cat: <path>: Operation not permitted`.
   
   ADR-381's Consumers line names T97c.1 for it. T97c.1's "T97b's keystore-read form" is now this, and its "(each confirmed at its close)" hedges are settled.
2. **Broker death's form** (ADR-381 decision 3; ruling 5 for the split, point 6). After the sidecar dies, every later dispatch is refused `egress_unavailable` at `load` (`run-broker.ts:560–563`). So any T97c.1 row that kills the sidecar kills it inside its own dispatch, after the mint:
   - the real-backend file's `wrapped` awaits `o.before(command, request)` (:174) before `t.exec`;
   - `real` binds `given.before(k, command, request)` (:247);
   - the hook kills `k.brokers.at(-1).pid` and awaits its death.

   The run then ends `failed` (`tools.dispatch_threw`). Rows 7 and 14 read the sidecar's environment and argv and need no kill. A row that kills the sidecar takes this form.
3. **D-T97b-2** (kind D, owner REC.2) is the absolute-form reading, and the file's last row at 81ac8372 (line 590).
   - T97c.1's D-T97c.1-1 and D-T97c.1-2 go after it. No `D-T97c.1-` id exists at 81ac8372.
   - The newest forms are D-T97b-1 and D-T97a-1 for its kind-V row (it names D-T96c-1's), and D-T97b-2 for its kind-D row (it names D-T96c-3's).
   - REC.2 now also holds D-T97b-2 beside D-T94m-1. T97c.1's REC.2 row stays separate.
4. **The real-backend file** holds 23 cases at 81ac8372 (16 at 810591cb; T97a added 4 and T97b 3). It ran in 38.0 and 43.6 s at T97b's gate, under a start load of 14.7 (32.9 and 30.5 s at T97a's; the chain notes :4223). Its landmarks:
   - the harness :135–330: `wrapped` :166, with `o.route` :172 and `o.before` :174; `real` :239; `scan` :322;
   - `handOver` :1252 and `retried` :1277;
   - T97a's `describe` :1316–1435, T97b's block :1437–1616 (its `describe` :1481), and NFT-5's checks :1633–1683.

   T97c.1's "(its harness at :123–291 at 810591cb)" and "T97a's and T97b's `describe`s (each confirmed at its close)" re-anchor to these.
5. **The forms T97b confirmed.** Every positive broker connect takes `retried`, and every negative check is one strict try; exit 7 alone never passes a through-broker refusal. `nc -v -z -w 5` prints `nc: connectx … failed: Operation not permitted`, and `curl -v` prints `* Immediate connect fail … Operation not permitted` (ADR-381 decisions 2 and 3; the file's :1602–1603 for exit 7).
6. **Its anchors.** REQ-SEC-445's index line is :2781. D-T97a-1 and D-T97b-1 are the ids its Load expects.
7. **Its price.** T97b's case classes measured 1.63 (`sdk`-suite) and 2.12 (real-backend); T97a's 1.28 and 2.27. T97c.1's 320 raw are about 730 at 2.27 times, and pass the limit only above about 5.2 times (its own size table).
8. **Mutants.** A mutant is killed only on its case's own assertion, never on a host loopback denial (ruling 5, point 3). A package mutant's `dist` must be rebuilt and checked before its run is read (T97b's chain notes).

### 13.6 The validator and the PHASE LOG line

- **The run:** one run, in tree mode and in the foreground, from 2026-12-11T07:10:20Z to 07:11:03Z, with `--now` 2026-12-11T07:10:15Z.
  - It ran against a fresh `git archive 81ac8372…` in scratch, which was deleted after.
  - TMPDIR was the scratch directory, with a `mktemp` shim first on PATH and `--json` written in scratch.
- **Placed:**
  - the two rows after `98b`: `98c` (T97c), then `98c` (T97c.1);
  - the two contracts: rev-1's T97c, and `BUILD/inserts/T97a/final/`'s T97c.1 (`b4a7cccc…`);
  - T97c's insert lines only: the Plan extensions line, the CURRENT STATE edit (`nextTicket: T97c`, `updatedAt`), the PHASE LOG line after T97b's `done` line, and D-T97-1's insert note with the full stamp.
- **The result:** exit 0, no violations, and 130 warnings. They are all 128 accepted lines, plus two reqindex lines, for T97c and T97c.1 (REQ-SEC-445). There was no `nextTicket` line and no other warning.
- **The PHASE LOG `inserted` line:** 1,305 bytes as written and 1,309 filled (a 10-character date), under 2 KiB.
- **After the run,** two figures were corrected. Neither is in a placed ledger block. In the placed contract, each changes words inside one Notes bullet and adds no line, heading or requirement id, so the run was not repeated (the START allows one run):
  - T97b's real-backend rate is about 2.12 (191 against about 90, its contract's size table), not 1.82. The contract (:195) and §§ 13.2 and 13.5 now say so, and name T97b's overhead file at about 3.15.
  - The three tickets' totals are cited to the chain notes at 81ac8372 (:4168, :4191, :4212), not to their run ledgers (contract :193).

## 14. T97c.1 re-anchored at T97c's close (4fe871ea)

This section was made under the coordinator's revision START 5 for the T97 split (`2026-12-11-T97-split-revision-5-start.txt`, SHA256 `41bf657c3137e97c6a8d3f41b70d3d0b8f6c5d5bfbbb31fb58adb0a5cf027a1d`). The work was done in place, on the coordinator's copies of `BUILD/inserts/T97a/final/T97c.1/` and `BUILD/inserts/T97c/final/notes.md`, frozen in `BUILD/inserts/T97c.1/base/`: the contract `b4a7cccc…`, its ledger lines `1e9c8519…` and these notes `a412bb6b…`.
- **What T97c landed:** PR #185 on its insert 5ffaae53, with change 48f00e71 and close 4fe871ea.
  - Its return is `BUILD/returns/T97c.md` (SHA256 `5e2f44b8…`).
  - The chain notes frozen at its close are `_coordinator/2026-12-11-chain-notes-at-4fe871ea.md` (SHA256 `12439c31…`). Their T97c section's "Facts for later units" name the census run's form.
- **What was read:** every input the START names, each re-hashed first. At 4fe871ea:
  - ADR-382 in full, the scanner and its cases, ADR-379 to ADR-381 where they bear on this ticket, and the real-backend file;
  - D-T97-1, D-T97a-1, D-T97b-1 and D-T97b-2;
  - the manifest's rows and sections, the LEDGER, and T97's and T104's notes.
- **The diffs:** `git diff 5ffaae53 4fe871ea` (T97c's change, two tooling files and records), and `git diff 810591cb 4fe871ea` over every path T97c.1 cites.
- **What changed:** only T97c.1's two files and this section.

### 14.1 T97, T97a, T97b and T97c as built, against what T97c.1 assumed

1. **The scanner as built** (ADR-382; `tooling/scan/secret-census.mjs`). T97c.1's deliverable 1 now names each part of the interface:
   - **The command:** `node tooling/scan/secret-census.mjs --census <file>`, at :414–435, with exits 0, 1 and 2 (`EXIT` :412). The secrets go on the child's standard input only.
     - ADR-382's Consequences and the chain notes' "Facts for later units" name the command for T97c.1. `scanCensus` (:304), with `loadParts` (:69), is the in-process form that T97c's own cases use. The contract takes the command, as both name it.
   - **The census file:** `{ version: 1, sinks }`. Each sink is `{ kind, row, location, control }` with one of `bytes`, `file` or `store`, and a store also takes `blob`.
   - **Each sink's `row`** must be one that `PATH_ROWS` (:30–59) maps to its kind (`sink-row`). Every sink T97c.1 names fits:
     - among the C0 rows: Ctx, rows 1, 3, 4, 8 to 13, 21 and 28; Tool, rows 3 to 7 and 9 to 11; Env, rows 2, 5, 19 and 27; Log, rows 8, 14 and 15;
     - Exp, rows 24 (the keystore backup) and 26 (the content export), and 16 if any; Ldg, rows 1, 3, 4, 9, 11 to 13, 17, 21 and 27.
     
     Argv reaches Log only, as row 14. Row 22 reaches none, and Host only rows 18 and 25, both C1.
   - **The positive controls.** A missed `control` or `blob` fails the report. T94n.6a's controls fit a world's store: the principal for its files and records, and `SHELL_DESCRIPTION` for its blobs (`scan-support.ts` :50, :70–71).
   - **The secrets:** `{ canaries: { text, keys }, registered: { key, fingerprints } }`. A text canary that holds a character JSON escapes is `canary-invalid`.
   - **Host** is seeded at the scanner only, as a row-18 fixture file (decision 8), as T97c.1 assumed.
2. **A difference: the pattern pass** (ADR-382 decision 3). T97c.1 assumed a scanner for the bound secret values. As built, the scanner also runs T3's credential patterns over every read, so any credential-shaped value in a sink is a find, bound or not, and the report reads `findings`.
   - Rows 11 and 13, both residuals (a newly minted secret, a pasted key), are exercised. A step whose value survives its C0 control would therefore read as a find, against AC1's "no secret value".
   - The contract now states the fact (Notes :181) and leaves the scripted steps with the worker. It does not decide how a residual's find is read (§ 14.4, point 2).
3. **T97b's forms, carried into T97c.1 where they govern a row:**
   - **Row 5's read** (ADR-381 decision 2), as deliverable 2 now spells it.
   - **The reads:** each denial is read from the child's own output, working control first. Every positive connect to the broker takes `retried` (:1277–1281), and every negative check is one strict try.
   - **Broker death** (decision 3; ruling 5, point 6). No T97c.1 row kills the sidecar. The design point says how one would: after the sidecar dies, every later dispatch is refused `egress_unavailable` (`run-broker.ts:560–563`), so the kill happens inside the row's own dispatch, after the mint, through `o.before` (:174) and `given.before` (:247), or the transport hook `before` in `sdk`'s suite.
4. **The real-backend file** holds 23 cases (16 at 810591cb). It ran in 34.9 and 33.1 s at T97c's gate.
   - Its harness is at :135–330 (:123–291 at 810591cb).
   - T97a's `describe` is at :1316–1435, T97b's block at :1437–1616 (its `describe` at :1481), and NFT-5's `describe` at :1633–1683.
5. **Anchors.** No package or support file T97c.1 cites changed since 810591cb (`git diff 810591cb 4fe871ea --stat` over those paths is empty). Every line holds, re-checked at 4fe871ea:
   - `vocabulary.ts:43` and `credentials.ts:218`;
   - `scan-support.ts` :21, :33, :50, :73 and :180; `composed-support.ts` :78, :411 and :770; `broker-support.ts` :50, :66 and :144;
   - `sdk`'s `index.ts` :40–42, :72 and :80; `secrets.ts:170`; `sweeps/secrets.mjs:67–76`;
   - the spec at :2174, :7216 and :2127; S4 at :1437 and §6; `live-legs.csv` line 6 and `leg-amendments-r1.csv` line 63.

   Three anchors moved:
   - AC2's containment example is now :88–91 (it was :76–79).
   - REQ-SEC-445's index line is now :2782 (it was :2779).
   - The harness, given above.
   
   Row 16's name search found no span exporter in `packages/*/src` at 4fe871ea either.
6. **The records:**
   - ADR-383 is the next number. ADR-382 is T97c's, and T97's note at line 101 names ADR-383.
   - D-T97-1 holds seven notes on 2026-12-11 at 4fe871ea, so its insert note and its flip take full stamps.
   - The last row is D-T97b-2 (line 590), and no `D-T97c.1-` id exists.
   - T104's last note is T97b's insert note (line 100). Its SD-103 lines are :22, :33 and :64.
   - T97c's gate ran 725 tooling cases.
7. **The route hand-off's fix** stays the coordinator's ruling before T102, the OPEN FINDING (LEDGER line 77). T97c.1's Out of scope names no other owner.

### 14.2 The re-pricing

| class | file | raw | 3.4 times | 2.9 times | rate | at that rate |
|---|---|---|---|---|---|---|
| a case-heavy insert's new case file | `secret-census-run.test.mjs` | 220 | 748 | 638 | 2.2 (T97b; T97a 2.0) | 484 |
| real-backend probe cases | the containment file, rows 3 to 7 and 14 | 100 | 340 | 290 | 2.12 (T97b's, 191 against 90) | 212 |
| **T97c.1** | | **320** | **1,088** | **928** | | **696** |

- **T97c's case file** measured about 3.6 times (397 against 110), and its module about 3.35 (435 against 130); the ticket as a whole measured about 3.5.
  - With the fixture-backend file at 3.6, the total is about 1,006.
  - With both files at 3.6, it is about 1,155.
- **The limit.** Every fitting rate is under about 1,660. The ticket passes only above about 5.2 times, so no cut is named before the insert.
- **The checkpoint** stays after deliverable 1. Its share is about 0.69 at 3.4 and 2.9 times, and 0.70 at the measured rates, so the stop-past stays about 1,140. The named cut stays the OS rows, about 100 raw.

### 14.3 Every change, by file and line (rev-1's lines)

The kinds are A (anchor), N (name), R (record or price) and S (substantive). Counting one per bullet, the totals are 12 A, 20 N, 25 R and 0 S.

**`T97c.1/098c_T97c.1__census-run.md`** (7 A, 14 N, 10 R):
- :24 N, T97a and T97b as built: the hand-off with its retry; the keystore read and broker death on the real backend.
- :25 N, T97c as built: the scanner and its command.
- :42 R, D-T97-1 with three met-in-part notes.
- :55–56 N, rulings 4 and 5 for the split in Load.
- :62 A, the code cited at 4fe871ea.
- :63 R, the rows: D-T97-1 and D-T97b-2 named; "expected ids" removed.
- :64 A, REQ-SEC-445's index line :2782.
- :70–75 N, the scanner as built: the command with the secrets on standard input, the census file, each sink's `row` against `PATH_ROWS`, the controls and the secrets (§ 14.1, point 1).
- :92–96 N, deliverable 2's forms: `handOver` :1252, the reads, the retry, and the sinks with their rows.
- :99 N, row 5 in T97b's form (ADR-381 decision 2).
- :108 N, Host as a row-18 fixture file (ADR-382 decision 8).
- :109 A, row 16's search repeated at 4fe871ea.
- :111 R, D-T97-1's flip with the full stamp (ruling 4, point 1).
- :112 R, D-T97c.1-1's id confirmed.
- :113 R, D-T97c.1-2 beside D-T97b-2.
- :118 N, T97b's overhead record.
- :134 A, AC2's example at :88–91.
- :137 R, AC3's date.
- :139 N, ADR-383 confirmed.
- :146 R, D-T97-1's flip (AC4).
- :149 R, D-T97c.1-1 (AC5).
- :180 N, the broker-death design point (ruling 5, point 6).
- :181 N, the pattern-pass design point (§ 14.1, point 2).
- :182 A, the builds-on list at 4fe871ea.
- :191–194 A, the real-backend file re-anchored.
- :195 A, T97c's scanner and its lines.
- :221 N, "Confirmed at T97c's close", with the gate's figures.
- :222–224 N, a hint: a mutant is killed only on its case's own assertion.
- :225–237 R, the price at the measured rates.
- :239 R, the checkpoint's shares.
- :244 N, re-anchored at 4fe871ea.

**`T97c.1/ledger-lines.md`** (5 A, 6 N, 15 R):
- :3 N, T97a's, T97b's and T97c's inserts named as forms.
- :7–11 R, the history with the re-anchor; the flip of D-T97-1.
- :13 R, "the placeholders left".
- :17–22 R, the date rule's rows: D-T97-1's seven notes; the new rows open with the full stamp; `<close date>` is the full stamp.
- :24–29 R, the values filled: `4fe871e`, the chain tip, D-T97-1 and 2 rounds.
- :34 R, ruling 1's pricing point.
- :36–38 R, rulings 4 and 5 for the split, and any review of this re-anchor.
- :42 A, rows 251 and 252.
- :48 A, after T97c's Plan extensions line of 2026-12-11T07:16:11Z.
- :51 R, the Plan extensions line, filled: D-T97-1, 2 rounds, re-anchored at 4fe871ea, the command with its secrets on standard input, the measured price, and "Next: T97c.1, then T98".
- :65 A, after T97c's `done` line (:421).
- :68 R, the PHASE LOG line, filled.
- :71 R, its byte count in § 14.6.
- :75 A, T104's last note at line 100.
- :78 N, T104's note: its lines at 4fe871ea and the command's form.
- :81–83 N, T97's note (line 101) with ADR-383; T121 has no notes.
- :89 and :105 R, D-T97-1's headings.
- :95 R, the insert note after T97c's close note (line 587), with the full stamp.
- :103 R, the flip's date rule: the full stamp.
- :117 A, D-T97b-2 is the last row (:590); no `D-T97c.1-` id; the forms of D-T97a-1 and D-T97b-1.
- :125 R, D-T97c.1-2 beside D-T97b-2.
- :137 R, 129 accepted lines.
- :141–148 N, "Confirmed at T97c's close".
- :149 R, no cut before the insert, at the measured prices.
- :153 N, the command's form for T104 and T121.
- :157 N, D-T97c.1-2 beside D-T97b-2.

### 14.4 Points for the coordinator

1. **No substantive change,** so this re-anchor calls no review by the START's rule; `<rounds>` is filled as 2. Two changes come nearest to substantive:
   - **The command** (deliverable 1). The contract names T97c's command, with the census on disk and the secrets on standard input. ADR-382's Consequences and the chain notes name that form for T97c.1. The contract had said only "T97c's scanner and its command".
   - **T97b's forms** (deliverable 2 and row 5). The START carries these. They change no row's outcome, and no row kills the sidecar.
2. **The pattern pass against the residual rows** (§ 14.1, point 2). This is a difference from what T97c.1 assumed. Rows 11 and 13 are exercised, and any credential-shaped value their steps leave in a sink reads as `findings`.
   - **(a), recommended:** leave it with the worker. The scripted steps are its, and a C0 redactor that scrubs the value keeps the run clean. If one does not, the worker returns, and the coordinator rules then.
   - **(b):** rule now how a residual's find is read, for example by a separate census of the residual rows' sinks whose find is expected and recorded in ADR-383.
3. **Key canaries.** ADR-382 searches a key canary in four forms (raw, hex, base64 and base64url). `kekOf`'s keys could also go to the scanner that way. The contract keeps T94n.6a's `scanKeys` for key material, unchanged.
4. **`<file>`** in T104's note and in § 7 is the command's literal syntax, not a placeholder. Nothing should fill it.
5. **D-T97-1** will hold eight notes on 2026-12-11 after this insert. Its flip takes the close's full stamp.

### 14.5 Points for later units

- **T104 and T121:** they run the scanner's command with the secrets on a pipe, and with each sink's `row` one that `PATH_ROWS` maps to its kind. A child environment is Env, row 2 or 19; argv is Log, row 14. Each sink needs its control.
- **REC.2:** it holds two rows from T97's inserts, D-T97b-2 and D-T97c.1-2.

### 14.6 The validator and the PHASE LOG line

- **The run:** one run, in tree mode and in the foreground, from 2026-12-11T08:20:24Z to 08:21:01Z, with `--now` 2026-12-11T08:20:18Z.
  - It ran against a fresh `git archive 4fe871ea…` in scratch, which was deleted after.
  - TMPDIR was the scratch directory, with the `mktemp` shim first on PATH and `--json` written in scratch.
- **Placed:**
  - the second `98c` row, after T97c's;
  - rev-1's contract;
  - T97c.1's insert lines only: the Plan extensions line, the CURRENT STATE edit (`nextTicket: T97c.1`, `updatedAt`), the PHASE LOG line after T97c's `done` line, T104's note, and D-T97-1's insert note with the full stamp.
- **The result:** exit 0, no violations, and 130 warnings: the 129 accepted lines plus one reqindex line (T97c.1, REQ-SEC-445). There was no `nextTicket` line and no other warning.
- **The PHASE LOG `inserted` line:** 1,353 bytes as written and 1,357 filled (a 10-character date), under 2 KiB.
- **After the run,** one sentence of the contract (Notes :181) was reworded so that it adds no obligation to ADR-383. It changes no line, heading or requirement id, so the run was not repeated (the START allows one run).

## 15. Ruling 6 for the T97 split (the coordinator, after the re-anchor)

- **The question:** § 14's point 2, the pattern pass against residual rows 11 and 13.
- **The ruling** (`_coordinator/2026-12-11-T97-split-ruling-6.txt`): rows 11 and 13 leave the C0 census, which reads clean, and run in a residual census of their own. It has a known-format and an unknown-format value per row, each a text canary; its finds are pinned and recorded as residuals; and a known-format value in a sink a landed redactor covers is a stop.
- **The edits** (`apply-ruling-6.py`): deliverable 1's C0 paths and its new residual-census bullet; deliverable 3's residuals line; AC1's second and third bullets; the Notes' pattern-pass bullet; one size bullet; and the two size sentences in the ledger lines (about 360 raw, about 784 at the measured rates). No review: the rounds stay 2.
