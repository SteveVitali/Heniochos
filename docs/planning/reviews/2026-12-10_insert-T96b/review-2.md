REVIEW REVISE

Findings
1. **Blocking (liveness, cannot be built as written).** T96a deliverable 3, the Observation bullet, says the loop is "woken by an optional `runs/subscribe`", and AC4 and INJ-01r need the client to act as a slow subscriber. At f735cecf the reference engine gives the client no way to read frames:
   - `ReferenceConnection` is only `{ client, close }` (`reference-agent/src/engine.ts:82–86`).
   - `referenceOf` (`:193–236`) passes on only the engine, the scope and `connect`.
   - `runs/subscribe` answers only `{ subscription }` (`sdk/src/defaults/composed-engine.ts:976–983`). Frames come only from the plane's `frames(subscription)` (`:151`, `:998`).
   - `runs/events` is a plain page read (`contracts/src/sources/engine.ts:193–196`). Without frames, the loop could only wait on a timer or a poll.

   Two further facts are unstated. The queue is fixed at 256 frames, with `slow` at 128 (`createStreams({}, …)` at `:894`; `kernel/src/streams.ts:36`, `:99–121`). No `delta` producer exists. The replacement adds a `frames` reader in `src/engine.ts` and folds it into part 3's price. If the coordinator prices it separately instead: about +10 raw, T96a about 1,537 at 2.9 times, stop-past about 1,433.
2. **Blocking (record stated wrongly).** T96a's ledger-lines, line 9, fills `<base>` as `f735cecf`. Split ruling 3, point 3, says seven characters; T96b's ledger-lines already do this. The notes' § 7 byte counts follow from this:
   - T96a's PHASE LOG line becomes 1,545 bytes filled with `f735cec` (1,525 as written).
   - T96b's becomes 1,501 bytes (1,480 as written).
   - Both are under 2,048.
3. **Advisory.** T96b deliverable 4, the gate (contract line 67), lists `plaintext_unavailable`. That code is no longer answered anywhere (T94n.9a); only the stale declaration in T95a's `call-map.ts:105` still names it. The codes the export path actually gives are:
   - `export_unconfigured` (kernel `content.ts:205`);
   - `forbidden` (`:210`);
   - `bounds_exceeded` (sdk `engine-content.ts:185`);
   - `generation_stale` (authority `release.ts:342`);
   - `authority_revoked` (`:203`).

   Two hints from T94n.9 (chain notes :3696, :3698) are also missing, and they bear on whether the gate's success case can be built:
   - a selection holding the plan document in the shared `plans` scope is refused `forbidden`;
   - a `deliver` that never settles holds the run's slot.
4. **Advisory.** § 5.3 of both ledger-lines files says "the form D-T95-1's flip took". D-T95-1 has never flipped and is still OPEN at f735cecf. The form quoted is D-T94-1's (DEFERRALS:502).
5. **Advisory.** T96a contract, line 18, says "ADR-375's consequences hand … the start's class". That item comes from ADR-375's rejected option (:62), not from its Consequences (:53–56).
6. **Advisory.** In T96b's ledger-lines, the insert note on D-T74-2 lacks the closing "Stays OPEN." that the D-T62-2 and D-T93a-2 notes carry.

What holds:
- **Review 1's replacements.** All 41 hold: 34 verbatim; #1, #8, #13, #27 and #29 restructured with their content kept; #35 now matches five times, which is fine; #38 and #41 are in notes.md.
- **The revision's two extra fixes are correct:** `runHeadless` at `(:141)`, and `definitionEntry` at `:42–52`.
- **The rest of the revision checks out:**
  - the entry reads the command line through `readInvocation`;
  - the new AC1 case is present;
  - ADR-376 and ADR-377 each amend ADR-375.
- **No stale wording.** No pre-landing phrase remains. Every "expected" refers to the insert's own close.
- **The split covers D-T96-1 completely.** T96 changed only `reference-agent` files (ls-tree comparison of f915b5aa against f735cecf), so every "as at f915b5aa" anchor holds.
- **Sizes:**
  - T96a: 520 raw, 1,144 at 2.2 and 1,508 at 2.9; checkpoint 870; stop-past 1,462.
  - T96b: 675 raw, 1,485 at 2.2 and 1,958 at 2.9; checkpoint 972; stop-past 1,114; margin 142.
  - The tables sum correctly, and both contracts say a measured count is never multiplied by a factor.

Replacements
```
A: «a `slow`, `evicted` or `resync` frame (`RESYNC_REASONS`, `:107–112`) makes the client resume from its last cursor or write a `resync` record, never assume continuity.» ⇒ «a `slow`, `evicted` or `resync` frame (`RESYNC_REASONS`, `:107–112`) makes the client resume from its last cursor or write a `resync` record, never assume continuity. The entry's `ReferenceEngine` gives no frame stream at f735cecf: its connection is `{ client, close }` (`src/engine.ts:82–86`, built by `referenceOf`, `:193–236`), `runs/subscribe` answers only `{ subscription }`, and its frames are read through the plane's `frames(subscription)` (`sdk/src/defaults/composed-engine.ts:151`, `:976–983`, `:998`), which `referenceOf` does not pass on. So this ticket adds a `frames(subscription)` reader to `ReferenceConnection` in `src/engine.ts` (an export change `pnpm api` sizes, priced within part 3's observation loop), and the loop's wake-up is that reader, never a timer or a poll. The engine's queue is fixed (`createStreams({}, …)`, `composed-engine.ts:894`: 256 undelivered frames, `slow` at 128, then `evicted` with `resumeFrom`; `kernel/src/streams.ts:36`, `:99–121`), so INJ-01r's case leaves more than 256 frames undelivered; and the composed engine has no `delta` producer, so the delta cases feed the writer fixture frames.»
A: «ADR-375's consequences hand this ticket three items: a throwing reader's exit 2, `run inspect`'s narrowing of `CliResult.view`, and, with T95b's `onboard`, the start's class.» ⇒ «ADR-375 hands this ticket three items: from its consequences, a throwing reader's exit 2 and `run inspect`'s narrowing of `CliResult.view`; from its rejected option (an `outcome-unknown` start is 8, never 3), with T95b's `onboard`, the start's class.»
AL: «T96's close, `f735cecf`;» ⇒ «T96's close, in the 7-character form the earlier `inserted` lines take, `f735cec`;»
AL: «the form D-T95-1's flip took» ⇒ «the form D-T94-1's flip took»
B: «Its `deliver` fills T96a's bounded presentation cache and writes nothing.» ⇒ «Its `deliver` fills T96a's bounded presentation cache, writes nothing, and settles past the bound too (a `deliver` that never settles holds its run's slot, T94n.9).»
B: «with `plaintext: true` (`contracts/src/sources/engine.ts:237–245`).» ⇒ «with `plaintext: true` (`contracts/src/sources/engine.ts:237–245`). The selection leaves out the plan document a composed run's records name in the shared `plans` scope, which no principal owns: the kernel refuses a selection holding it `forbidden` (`kernel/src/content.ts:209–212`; T94n.9).»
B: «(`export_unconfigured`, `plaintext_unavailable`, `bounds_exceeded`, `authority_revoked`)» ⇒ «(at f735cecf `export_unconfigured`, `forbidden`, `bounds_exceeded`, `generation_stale` or `authority_revoked`; `plaintext_unavailable`, which T95a's `EXPORT` declaration still lists, `src/call-map.ts:96–110`, is no longer answered, T94n.9a)»
BL: «the form D-T95-1's flip took» ⇒ «the form D-T94-1's flip took»
BL: «5df3a53a7eca422de3c9918538b167a69e605648fb8e7aa8789279a1d3d5d4e5). The row stays T115's, at GATE-LIVE-1.» ⇒ «5df3a53a7eca422de3c9918538b167a69e605648fb8e7aa8789279a1d3d5d4e5). The row stays T115's, at GATE-LIVE-1. Stays OPEN.»
N: «1,546 filled (`<date>` 2026-12-10, `<base>` `f735cecf`» ⇒ «1,545 filled (`<date>` 2026-12-10, `<base>` `f735cec`»
N: «1,502 filled (`<base>` eight characters» ⇒ «1,501 filled (`<base>` seven characters»
```
A script confirmed that each old string occurs exactly once in its file, with the replacements applied in order.

**Operator points:** none. Finding 1's pricing (inside part 3, or as its own line) is the coordinator's choice.

**Validator:**
- **Setup.** One run, in the foreground, in tree mode, on a fresh `git archive` of f735cecf5d644b3c4a186e6e0272f548e53acedc. TMPDIR and the `mktemp` shim were inside my directory, and `--json` pointed there.
- **Placed in the copy, each exactly once (checked by count):**
  - row 97a after row 97, then 97b;
  - both contracts;
  - T96a's Plan extensions line;
  - `nextTicket: T96a` and `updatedAt`;
  - the PHASE LOG line, 1,545 bytes;
  - the notes on T96, T100 and T101;
  - the D-T96-1 and D-T93a-2 notes, each with the full stamp.
- **Fills:** `2026-12-10T13:14:03Z` from `date -u`, 2 rounds, `f735cec`, `stevenvitali/heniochos-spec1-t96`.
- **Result:** exit 0, no violations, 126 warnings. Those are the 120 lines of `accepted-warnings.txt` (none missing or extra) plus the six expected reqindex lines (T96a: -318, -333; T96b: -315, -316, -320, -321). There was no `ledger` line and no other warning.

**Writes:** nothing outside `/private/tmp/claude-501/s/529820194874/scratchpad/T96-split-review-2/`, which is now deleted.

**Reads:**
- One read outside the named inputs: a grep for "flip took" in `BUILD/inserts/T95c/final/ledger-lines.md` and `BUILD/inserts/FIX.3/final/ledger-lines.md`, with no match.
- Every other read was of the hashed inputs or of commits, using the allowed forms. f915b5aa was used only in the ls-tree comparison.