REVIEW REVISE: T99a (row 100b) and T99b (row 100c), draft 1, round 1. There are 8 blocking and 7 advisory findings. I tested all 24 replacements on a copy of the drafts: each old string occurs once and they apply in order.

**Findings** (file:line at 697a65ea; "A:n" and "B:n" are contract draft lines)

**Blocking**

1. **(A) NFT-1 cannot reach 200 steps.**
   - The world's default clock is `steppedClock()`, one second per read (`reference-agent/test/support.ts:78–81`, :184). `composedWorld` replaces it only through `o.clock` (`composed-world.ts:427`).
   - The guard checks `turn_wall_ms` (30 minutes) on that clock (`budget/src/guard.ts:533–552`; `profiles.ts:33`). That limit is spent after about 1,800 reads, which an R2-shaped run (2,412 events) passes before step 200.
   - The route at A:51 also leaves several things unnamed: the override field `set` (`contracts/src/sources/compose.ts:214–217`), `output.schemas` (`composed-world.ts:261–264`), `check: true` (`composed-world.ts:41`), and a tool form whose exit counts as data. Replacement 1.
2. **(A) NFT-1's statistic is not stated.** X3:625 says: "report per-run p50/p99 then median [min–max] across runs". A:54 assumes T72's pooled form, and T72's judge takes a percentile over pooled samples (`ledger/test/nft2.ts`, `judgeNft2`). Replacement 2.
3. **(A) The broker batch case depends on timing.**
   - The batch flushes at 32 or on a real 100 ms `setTimeout` (`egress/src/broker.ts:316–330`), and the requests run in-process (`egress/test/broker.test.ts:2–4`).
   - So "groups of 32 and the rest" (A:61) depends on host load, the cap-removed mutant is not reliably killed, and the tail needs a 100 ms wall-clock wait.
   - The broker has a `flush` op (:1039–1041) that drives the tail without waiting. Replacement 5.
4. **(A) The census misses the presentation buffer.** It holds 4 MiB per export (`reference-agent/src/presentation.ts:21`, :51–63). Past that the buffer is dropped whole and the gate answers `presentation/bound-exceeded` (`headless-gate.ts:31`). A landed case covers it: `headless-gate.test.ts:371` (expect at :379). Replacement 9.
5. **(A) The census misses the sandbox one-shot output cap, which may be a landed defect.**
   - `OUTPUT_LIMIT` is 8 MiB per stream (`sandbox/src/macos/spawn.ts:21–22`). Bytes past it are dropped (:137–158), and `sizes` never leaves the function.
   - Neither `SandboxedOutcome` (:42–50) nor the completion (`backend.ts:718`) carries a truncation field. Only the kept length marks the cut.
   - No test references `OUTPUT_LIMIT`. Under A:139's own rule, this is a stop unless the coordinator rules it a reading. Replacements 9 and 12; operator point 1.
6. **(A, B) The "Miss holds" mutant survives a record that meets its target.**
   - If the committed record is met, a builder that writes `met` without calling `judgeNft` passes A:116's check.
   - B:102 relies on `checkNftReport` checking the figures, which is unconfirmed.
   - Each needs a record built inside the case, past the targets. That tests verdict logic on synthetic data, not a measured figure. Replacements 6 and 20.
7. **(B) X3's reading is not supported.**
   - B:48's "a fresh state root" per sample times first-run creation: the custody root and the store are created (`sdk/src/defaults/roles.ts:313–338`). X3:627 is "ledger opened, keystore unlocked".
   - Reusing the root is safe: leases are per run, and the start begins no run (`ledger/src/lease.ts`).
   - B:48 also does not say which figure the sample is. T20's iteration holds only `{iteration, phase, ms}`, and `checkTimingClaim` refuses other fields. Replacement 14.
8. **(A, B) "An upper bound" is stated wrongly** (A:140; B:52, :54, :105).
   - The vitest worker runs the fixture backend and transport, not the production adapter, and RSS is read only at the step marks, so a peak between marks is missed.
   - X3 §9: "Measured numbers are quoted only inside the envelope that measured them." Replacements 11, 17, 18 and 21.

**Advisory**

9. **(B) The per-role ready instants have no handle during the start.**
   - The supervisor sets `roles[role] = "ready"` and emits no event (`deployment/src/supervisor.ts:339–340`).
   - `health()` exists only after the start answers (`reference-agent/src/engine.ts:323–333`).
   - The `createComposition` binding (`engine.ts:301`) lets the fixture capture the composition. Replacement 13.
10. **(B) The cold-cache line's class should be `blocked`, not `unavailable`.** A purge forbidden by rule 5 is a missing authority. T17's classes are "a missing prerequisite or authority, a missing resource, or a deliberate skip" (`testkit/src/evidence.ts:38–39`). Replacements 15 and 22–24.
11. **(A, B) The Node line.** X3:625 and :627 name Node 26 LTS. Replacements 3 and 16; operator point 2.
12. **(A) The durability mutant has no configuration route.**
    - The sdk opens the store with `{scope, path}` only (`sdk/src/defaults/roles.ts:403`).
    - `"process"` needs `deployment.processDurability` (`ledger/src/sqlite.ts:105–108`). Without it the store refuses to open, so the case fails at start, not on its own assertion. Replacement 7.
13. **(A) Readings the census should name.**
    - A heartbeat past the stream cap is dropped unrecorded (`kernel/src/streams.ts:104–107`).
    - Three cited cases each overflow once, at a configured cap:
      - INJ-01r at `queue: 6` (`c0-runs.test.ts:254`);
      - steering at 1 (`control.test.ts:940`);
      - the receipt horizon at 2 (`engine.test.ts:259`).
    - X3:630's "N ≥ 5 … and queue age" is met only by the new cases.
    - The census frame is unstated. Replacements 8, 10 and 12.
14. **(A)** "nothing else is read" (A:58) cannot be observed by a case. Replacement 4.
15. **(B)** "no signal" (B:72) leaves a hung fixture unbounded. Rule 5 allows a signal to a child the case started, and T95c bounds its child that way (`packed.test.ts:148–149`). Replacement 19.

**The records checked out.**
- **Chain rows and lines:** both chain rows, both Plan extensions lines and both CURRENT STATE edits are right.
- **PHASE LOG:** filled with the START's values, the lines are 1,415 and 1,327 bytes. Filling `<rounds>` as "1 round", the precedent's form, adds 6 bytes to each. Both stay under 2,048.
- **Amendment notes:** T100 gets both, T101 T99b's, T102 T99a's, T106 both and T121 both.
- **D-T99-5:** the flip matches D-T98-4's form, with a full `%FT%TZ` stamp on a same-day flip.
- **New rows:** D-T99a-1 and D-T99b-1 are kind D, owned by REC.2, and fall in id order after D-T99-1 to D-T99-5.
- **ADRs:** 389 and 390.
- **Size arithmetic:**
  - T99a: 1,071, 914 and 693; checkpoint 544; stop 698 = 1,225 − 527.
  - T99b: 884; checkpoint 629; stop 970 = 1,225 − 255.
  - The replacements add about 20 raw lines (the built-record cases and the composition capture), inside both stops.
- **Citations:** every other file:line I checked holds.

```
1 A: «If no test-tree path raises them, stop and return (§ Notes, "Open at the re-anchor").» ⇒ «Its run settings name `default@1` with `set` overrides for `steps` and `model_calls` (`packages/contracts/src/sources/compose.ts:214–217`; `packages/sdk/src/defaults/coding.ts:48–52`, :206), and the world's `output` gives `schemas` beside `definitions` (`composed-world.ts:261–264`). The world is opened `check: true` (`composed-world.ts:41`), so verify's test command exists, and each tool call is `shell` in `packages/reference-agent/test/diff-view.test.ts:28`'s argv form (`/bin/sh -c …`), whose exit the fixture exec answers as data (`packages/tools/src/shell.ts:7`). The world runs on the host clock through its `clock` option (`composed-world.ts:253–254`, :427), `{ now: () => Date.now() }`, as the product does: on the default stepped clock (`test/support.ts:78–81`, :184; a second a read) the run's `turn_wall_ms` (30 minutes, about 1,800 reads) passes before step 200 (`packages/budget/src/profiles.ts:33`; `packages/budget/src/guard.ts:533–552`). Each world is drained by a deadline read from that clock, never `LATER`. If no test-tree path raises the ceilings, stop and return (§ Notes, "Open at the re-anchor").»
2 A: «`workload.parameters` `{ steps: 200, runs: 5, warmupRuns: 1 }`).» ⇒ «`workload.parameters` `{ steps: 200, runs: 5, warmupRuns: 1 }`). The statistic is X3 §9's (:625): each measured run's p50 and p99 over its 199 samples, then their median [min–max] across the 5 runs, the line judged on those medians; a percentile over the pooled samples is not it. If T99's `judgeNft` judges NFT-1 on pooled samples, stop and return (§ Notes, "Open at the re-anchor").»
3 A: «`COMMAND` holds the one line that runs it alone; suite runs show it skipped.» ⇒ «`COMMAND` holds the one line that runs it alone, on the toolchain's Node 26 line (X3 §9's envelope; `timingHost().node` records it); suite runs show it skipped.»
4 A: «and nothing else is read; `limit` 1024 answers a page, the control.» ⇒ «and no page is answered; `limit` 1024 answers a page, the control.»
5 A: «33 to 37 observations flush at the cap of 32 (`packages/egress/src/broker.ts:75–78`, :319–328) as groups of 32 and the rest, with contiguous sequence numbers and no `egress.journal.gap`; nothing is dropped.» ⇒ «under vitest's fake timers for `setTimeout` and `clearTimeout` only, so the 100 ms timer (`packages/egress/src/broker.ts:328`) never fires inside the case, 33 to 37 observations and then the broker's `flush` op (:1039–1041) arrive as one frame of 32 and one of the rest (:75–78, :316–330), with contiguous sequence numbers and no `egress.journal.gap`; nothing is dropped. On real timers the grouping follows the host's load and the tail waits 100 ms; if fake timers cannot drive the case's requests, stop and return.»
6 A: «| Miss holds | `judgeNft` on the committed record (T99's seeded regression is T99's) | a builder writing `met` without `judgeNft`: the report case fails on the verdict |» ⇒ «| Miss holds | the builder over a record built in the case, whose runs' samples pass NFT-1's targets, writes the line held; over the committed record, what `judgeNft` judges | a builder writing `met` without `judgeNft`: the built-record case fails on the verdict |»
7 A: «| Store | the settings read | a world opened `durability: "process"`: the settings check fails |» ⇒ «| Store | the settings read | `sdk/src/defaults/roles.ts:403` mutated to open the store `durability: "process"` with `deployment: { processDurability: true }` (`ledger/src/sqlite.ts:105–108`), so it opens: the settings check fails |»
8 A: «| `slow`, then `evicted` with `resumeFrom` | `kernel/test/c0-runs.test.ts:254` (INJ-01r) |» ⇒ «| `slow`, then `evicted` with `resumeFrom`; a heartbeat past the cap is dropped unrecorded (:104–107), D-T99a-1's reading | `kernel/test/c0-runs.test.ts:254` (INJ-01r, at `queue: 6`) |»
9 A: «| pull back-pressure | no case; D-T99a-1's reading |» ⇒ «| pull back-pressure | no case; D-T99a-1's reading |\n  | presentation buffer 4 MiB per export (`reference-agent/src/presentation.ts:21`, :51–63) | the buffer zero-filled and dropped whole; the gate answers `presentation/bound-exceeded` (`reference-agent/src/headless-gate.ts:31`) | `reference-agent/test/headless-gate.test.ts:371` (at a configured limit) |\n  | sandbox one-shot output 8 MiB per stream (`sandbox/src/macos/spawn.ts:21–22`, :137–158) | the rest dropped; the kept stream's length, exactly 8 MiB, is its only mark (no truncation field in `SandboxedOutcome`, :42–50) | no case; the coordinator's ruling at the insert: D-T99a-1's reading, or a landed-part finding routed to a fix |»
10 A: «commit green and return TICKET-BLOCKED T99a with the evidence, never a workaround.» ⇒ «commit green and return TICKET-BLOCKED T99a with the evidence, never a workaround. A landed case cited at a configured cap with one overflow (INJ-01r at 6, steering at 1, the receipt horizon at 2, the presentation buffer) keeps its count, and X3's queue age is not recorded at C0: both are D-T99a-1's readings. Per-item size bounds (`ledger/src/waits.ts:58`, the MCP frame, the input and test-command output limits) and the file tools' listing caps, which state what they cut (`tools/src/files.ts:29`, :348), are not queues or pages.»
11 A: «which holds the test runner, so it is an upper bound on the kernel process. T99b builds NFT-4's 200-step line from it (`met` only if the bound is under 300 MiB; otherwise held, qualified).» ⇒ «read at the step marks: it holds the test runner but runs the fixture backend and transport, not the production adapter, and misses a peak between marks, so it is not an upper bound on the kernel process. T99b builds NFT-4's 200-step line from it, quoted only inside this envelope (`met` only under 300 MiB; otherwise held).»
12 AL: «bounds by back-pressure, with no case | Neither refuses nor drops past its bound; each defers or holds. A case for the pipe needs the real backend |» ⇒ «bounds by back-pressure, with no case; the kernel stream drops a heartbeat past its cap unrecorded (`packages/kernel/src/streams.ts:104–107`); cited landed cases overflow once at a configured cap, and X3's queue age is not recorded at C0; and, as the coordinator rules, the sandbox's one-shot output keeps 8 MiB a stream with its length its only mark (`spawn.ts:21–22`) | Each is a reading the build took at C0, for REC.2 to rule; a case for the pipe or the output cap needs the real backend |»
13 B: «read on each event-loop turn, with no timer.» ⇒ «read on each event-loop turn by `setImmediate`, never a timer, from the composition the fixture captures through `createReferenceEngine`'s `createComposition` binding (`packages/reference-agent/src/engine.ts:301`) wrapping `createLiveCoreComposition` unchanged: the supervisor emits no event (`packages/deployment/src/supervisor.ts:306–343`), and `health()` exists only once the start has answered.»
14 B: «each a fresh process on a fresh state root; the samples on T20's record (`sampleTiming`'s form, basis `monotonic-real`), condition `nft3.warm`,» ⇒ «each a fresh process on one state root per condition, created by the first warm-up start, so each measured start opens the existing ledger and unlocks the existing keystore (X3 §9, :627: "ledger opened, keystore unlocked"); each sample is the fixture's own `performance.now()` at the engine's ready, entered as a T20 iteration (basis `monotonic-real`; the test's spawn-to-line time goes in the report beside the record, never in it), condition `nft3.warm`,»
15 B: «Its line is not-run `unavailable`, reason» ⇒ «Its line is not-run `blocked` (a missing authority, not a missing resource; `packages/testkit/src/evidence.ts:38`), reason»
16 B: «`COMMAND` runs it alone.» ⇒ «`COMMAND` runs it alone, on the toolchain's Node 26 line, as T99a's does.»
17 B: «(an upper bound; met only under 300 MiB, else held)» ⇒ «(quoted only inside T99a's envelope, ADR-389, never as an upper bound; met only under 300 MiB, else held)»
18 B: «the 200-step line's upper bound.» ⇒ «the 200-step line's envelope.»
19 B: «no signal (the fixture exits on its stdin line)» ⇒ «no signal but a bound's `SIGKILL` to a fixture that has not exited by it, which fails the case (`packed.test.ts:148–149`'s form); the fixture exits on its stdin line»
20 B: «| Miss holds | `judgeNft` decides each line | a builder writing `met` for an RSS over its limit: `checkNftReport` refuses it |» ⇒ «| Miss holds | the builder over memory samples built in the case past each role's limit writes the lines held | a builder writing `met` for an RSS over its limit: the built-sample case fails on the verdict |»
21 B: «is T99a's worker RSS (ADR-389), an upper bound that includes the test runner: met only if under 300 MiB, else held, qualified.» ⇒ «is T99a's worker RSS (ADR-389), read at the step marks in the vitest worker over the fixture backend and transport: not an upper bound, it is quoted only inside that envelope (X3 §9), met only if under 300 MiB, else held.»
22 B: «(not-run `unavailable` and D-T99b-1, or another the coordinator rules)» ⇒ «(not-run `blocked` and D-T99b-1, or another the coordinator rules)»
23 BL: «the cold-cache condition not-run `unavailable`, D-T99b-1)» ⇒ «the cold-cache condition not-run `blocked`, D-T99b-1)»
24 BL: «the cold line not-run `unavailable` in docs/build/reports/T99b-nft-macos.json» ⇒ «the cold line not-run `blocked` in docs/build/reports/T99b-nft-macos.json»
```

**The ten drafter points**
1. **NFT-1 under vitest, gated:** agreed. `composed-world.ts` imports `.js` siblings that plain node cannot resolve, and ADR-381's gated form is the precedent (`broker-overhead.test.ts:36`, :156).
2. **No real sandbox-exec:** agreed.
   - NFT-1 excludes tool time, and the world's backend is the fixture's (`composed-world.ts:33`, :297).
   - The packed start forks only the sidecar (`packed.test.ts:224`), and the helper is only read by `checkHelper` and `macosFacts` (`backend.ts:417–418`).
3. **The ceilings route:** right in kind but incomplete (finding 1).
4. **NFT-4's 200-step line:** moving the data is fine, but "upper bound" is wrong (finding 8).
5. **Cold cache not-run:** not-run is right, but the class should be `blocked` (finding 10). D-T99b-1 as kind D, owned by REC.2, is fine.
6. **Back-pressure and the sweep as readings:** agreed.
   - X3:630 itself accepts back-pressure for the export queue.
   - The sweep defers without loss but discards its report (`composed-engine.ts:744–756`).
   - Add the heartbeat drop and, if the coordinator so rules, the output cap (findings 13 and 5).
7. **The broker batch flushes at its cap:** agreed, but the case needs fake timers (finding 3). S3's :665 shows a lost append, not an overflow.
8. **Plan-check corrections:** confirmed.
   - The receipt horizon and the headless bounds were missed by the plan check.
   - For the live-run slot, :133 is the case title and :142 its expect, so both cite it.
   - The census still misses the presentation buffer and the sandbox output cap (findings 4 and 5).
9. **N ≥ 5 for NFT-6:** an acceptable reading for the new cases. The cited cases overflow once at a configured cap, and queue age is not recorded; both belong in D-T99a-1 (finding 13).
10. **No row for the Linux lines:** agreed. LV-12 owns them (START point 7).

**Operator points**
1. **The sandbox output cap (finding 5):** the coordinator rules it either a D-T99a-1 reading or a landed `sandbox` defect routed to a fix insert. If the fix gives `ExecCompletion` a truncation field, that is a `contracts` change, which is the operator's call.
2. **The Node line of committed NFT records:** X3's envelope is Node 26 LTS, but T72's, T97a's and T97b's committed records ran on 24.22.2 (see each report's `host.node`). The coordinator should rule whether verdicts are quoted on 24 or rerun on 26. T99 is still being built, so its worker should hear this, and finding 2 about `judgeNft`'s NFT-1 statistic, before its close.

**Writes:** none outside my own directory. I copied the drafts and `accepted-warnings.txt` there only to compute over them. The directory is deleted, and `test ! -e` confirmed it. I used git only for `show`, `ls-tree`, `grep` and the one `archive` at 697a65ea. I ran no tests, `pnpm` scripts, installs or builds.

**Validator:** run once in tree mode, exit 0, 0 violations and 136 warnings.
- **Warnings:**
  - the 132 accepted lines, exactly;
  - the 3 insert `reqindex` lines (REQ-ARCH-909 and -911 on 100b, -910 on 100c), byte-identical to the drafts' accepted-warning lines;
  - the 1 `ledger` line: `nextTicket` 'T99b' is not the lowest unlanded row, 'T99'.

  There is no other warning.
- **Placed in the archive copy, each block once (checked by count):**
  - both chain rows after row 100;
  - both contracts;
  - both Plan extensions lines;
  - both PHASE LOG lines at the log's end;
  - T99b's CURRENT STATE edit;
  - the 8 amendment notes.
- **Fill:** `<date>` 2026-12-12T20:53:12Z, or 2026-12-12 where `%F`; `<rounds>` 1; `<base>` 697a65e; `<chainTip>` stevenvitali/heniochos-spec1-fix-4.
- **Not placed:** the two insert-time notes for D-T99-5, because that row does not exist at 697a65ea.