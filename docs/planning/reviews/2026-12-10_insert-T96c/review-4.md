REVIEW REVISE

The START hash and all 24 input hashes matched. I read only at 60189232 (and from the one archive of 60189232).

1. **BLOCKING: the stop rule's mechanism is wrong (contract :60, deliverable 1).** The draft says the interrupt alone means "no later `content` record of that export is written" and gives `outputComplete: false`. At 60189232, `interrupt: () => room?.(true)` (`src/headless-output.ts:394`) only ends a record that is waiting for queue room at that moment. `enqueue` sets `isIncomplete` only in that case (`:345–351`). Records queued while the queue has room are still written, as ruling 7 point 2 itself says. `end` builds `!isIncomplete` (`:402–417`). The result is that a stop with the queue not full writes the rest of the export and claims a complete output. The gate needs its own check of `Dispatch.stop` before each `content` record, and must pass the cut into `ended`'s completeness (`src/headless.ts:358–369`). The exit codes then come from the existing table (`headless-exit.ts:154–169`): 130 or 143 for a signal, 141 for a pipe, 8 for an expired wait. AC1 also needs the case where the queue has room, plus a mutant. Replacements 1–3.
2. **BLOCKING: wrong anchor (contract :61).** The sentence "Final JSON contains this envelope…" is at U2:405, not U2:403 (line 403 is the closing code fence). The contract's own :81 already cites :405. ADR-378 should cite :405 too. Replacement 4.
3. **BLOCKING: the leg records lack ruling 7's JSONL-only condition.**
   - Three places describe REQ-DX-316's HOST-04a row as "a non-TTY plaintext output request" and never say it must be `--format jsonl`: the T115 note (CL :72), the D-T96c-2 row (CL :123) and "For T115's drafter" (CL :149).
   - Under `--format json` (T96's default, and the form of U2:380's own example) the request makes no export and records no decision, so T115 could build a HOST-04a check that never reaches the gate.
   - Replacements 12–16.
4. **BLOCKING: wrong round count (CL :8).** CL :8 says "`<rounds>` is 3", but this is review 4, and both the START and notes §12 say 4. Replacement 10.
5. **Advisory: stale byte-count pointer (CL :57).** It points to notes §7, whose figure (1,264/1,285) is stale. §11's 1,360/1,381 is stale too. I measured the rev-2 PHASE LOG line at 1,441 bytes as written and 1,462 filled, which is under 2 KiB. Replacements 11 and 17.
6. **Advisory: `deliver` must copy each chunk (contract :58).** T70 runs `await deps.deliver(use.recipient, chunk); chunk.fill(0);` (`authority/src/release.ts:457–458`). A buffer that keeps a reference to the chunk ends up holding zeros. Replacement 5.
7. **Advisory: chunks can't be tied to an export.** `deliver(chunk)` names no export (`sdk/src/defaults/engine-content.ts:65`), and each engine has one destination. Concurrent embedded `runHeadless` calls, or another flow exporting to the same id, would mix chunks. Answers to check: `items` (`kernel/src/content.ts:246`) and `delivery` (`:232`), with the buffer's byte count compared against the references' `byteLength`. Replacement 6.
8. **Advisory: the byte scan's child form.** T96b's `child` (`test/headless-child.test.ts:45–90`) sets no `TMPDIR`, so the child's `os.tmpdir()` is the host's `/tmp`. That is outside the scanned roots, and the spool mutant would get past the scan there. This is a condition on the child form only; the choice of form stays the worker's under ruling 7 point 4. Replacement 8.
9. **Advisory: where the format comes from.** The gate should read `HeadlessInvocation.format` (`src/headless-request.ts:45`, read at `:255`; held in `src/headless.ts:500`). `started` (`:394–400`) does not take it today. `formatOf` is only the fallback for a refused read. Replacement 7.
10. **Advisory: the "preview" canary checks nothing as written.** None of the four scanned runs produces an approval preview. Replacement 9 names the run that does (the composed world's `ask` option, `test/composed-world.ts:43`, `:255–256`).

Checked and fine:
- Every reference-agent, U2 (except :403), spec, manifest, LEDGER and DEFERRALS anchor at 60189232.
- T96a's plaintext case runs under jsonl.
- Adding to `HEADLESS_FLOWS` breaks no assertion.
- `hello` is asserted only by its kind.
- The target recompute keeps the preflight and packed tests green.
- The price arithmetic.
- No D-T96c id exists yet.
- The T101 :79 and T115 :32 notes already route the legs to T96c.

```
C: «A stop that comes while the gate writes ends the writing: T96b's first stop interrupts a record waiting for the queue's room, which is then not written (`src/headless.ts:503`; `CliOutput.interrupt`, `src/headless-output.ts:240–241`, `:345–351`; ADR-377 decision 3), so no later `content` record of that export is written, and the result, where one is written, says `outputComplete: false`.» ⇒ «A stop that comes while the gate writes ends the writing by the gate's own check. T96b's first stop interrupts only a record waiting for the queue's room at that moment, which is then not written and marks the output incomplete (`src/headless.ts:503`; `CliOutput.interrupt`, `src/headless-output.ts:240–241`, `:394`, `:345–351`; ADR-377 decision 3), while a record queued with room free is still written (ruling 7 for the T96 split, point 2). So the gate reads `Dispatch.stop` before each `content` record and, once it is set, writes no later `content` record of that export, and the result, where one is written, says `outputComplete: false` whether or not a record was waiting, through `ended`'s completeness (`src/headless.ts:358–369`; `CliOutput.end` reads only the writer's own state, `src/headless-output.ts:402–417`). The exit is the table's, with no row added: 130 or 143 for a signal, 141 with no result for a broken pipe, 8 for an expired `--wait-ms`.»
C: «a stop while the gate writes leaves no later chunk of that export written;» ⇒ «a stop while the gate writes, with the queue's room free, leaves no later chunk of that export written and the result `outputComplete: false`;»
C: «one that writes a `stopped` export's bytes, and one that exports under `--format json`.» ⇒ «one that writes a `stopped` export's bytes, one that writes on after a stop, and one that exports under `--format json`.»
C: «U2:403: "Final JSON» ⇒ «U2:405: "Final JSON»
C: «Its `deliver` holds each chunk in the export's bounded buffer, writes nothing, and settles past the bound too» ⇒ «Its `deliver` copies each chunk into the export's bounded buffer (T70 zero-fills the chunk once `deliver` settles, `authority/src/release.ts:457–458`), writes nothing, and settles past the bound too»
C: «(a `deliver` that never settles holds its run's slot, T94n.9).» ⇒ «(a `deliver` that never settles holds its run's slot, T94n.9). `deliver` names no export, so the engine's gate exports one at a time: a chunk that comes with no gate export in flight is discarded, and the gate writes only for an answer whose `delivery` is `plaintext` and whose `items` (`kernel/src/content.ts:246`) counts the whole selection, with the buffer's bytes equal to the references' `byteLength`.»
C: «and `--format jsonl` (the JSON framing's rule below),» ⇒ «and `--format jsonl` (the JSON framing's rule below; read from `HeadlessInvocation.format`, `src/headless-request.ts:45`, `:255`, which `runHeadless` holds at `src/headless.ts:500` and `started`, `:394–400`, does not yet take; `formatOf` is only a refused read's fallback),»
C: «over the client's working and temporary paths (the world's home, the per-test temporary root and the workspace)» ⇒ «over the client's working and temporary paths (the world's home, the per-test temporary root and the workspace; a child's environment sets `TMPDIR`, `TMP` and `TEMP` under the per-test root, since T96b's `child` sets none, `test/headless-child.test.ts:45–90`, and its `os.tmpdir()` would be the host's, outside the scan)»
C: «(a completed run, a plaintext-gated run, a signalled run and a broken-pipe run,» ⇒ «(a completed run under the composed world's `ask` option, so its approval's preview is captured, `test/composed-world.ts:43`, `:255–256`, a plaintext-gated run, a signalled run and a broken-pipe run,»
CL: «- `<rounds>` is 3 (reviews 1, 2 and 3 of the T96 split, the third reading this contract's draft);» ⇒ «- `<rounds>` is 4 (reviews 1 to 4 of the T96 split, the third and fourth reading this contract's drafts, the fourth at its re-anchor on T96b's close);»
CL: «Its byte count (UTF-8, newline excluded, as written and filled) is in `notes.md` § 7.» ⇒ «Its byte count (UTF-8, newline excluded) is 1,441 bytes as written and 1,462 filled (a 10-character date, base `6018923`, `stevenvitali/heniochos-spec1-t96b` and round count 4), under 2 KiB, measured at review 4; it supersedes `notes.md` § 7's and § 11's figures.»
CL: «(a non-TTY plaintext output request through the headless client) goes through» ⇒ «(a non-TTY plaintext output request through the headless client under `--format jsonl`) goes through»
CL: «Its kind-V row is D-T96c-2 (expected, opened at its close).» ⇒ «Under `--format json`, T96's default, the request makes no export, records no decision and writes references only (the coordinator's ruling 7 for the T96 split, point 3, `2026-12-10-T96-split-ruling-7.txt`, SHA256 `2e8b8a27361ab779148efb4c9742dbc419a9f1d3cbdd8e9011cc5d98aa2cc950`). Its kind-V row is D-T96c-2 (expected, opened at its close).»
CL: «a non-TTY plaintext output request through the headless client writes plaintext only after» ⇒ «a non-TTY plaintext output request through the headless client under `--format jsonl` writes plaintext only after»
CL: «or when the export is refused. The evidence binds back to T96c's PR» ⇒ «or when the export is refused; under `--format json` it makes no export, records no decision and writes references only (ruling 7 for the T96 split, point 3). The evidence binds back to T96c's PR»
CL: «after the terminal record and before the client's drain. Its row is D-T96c-2.» ⇒ «after the terminal record and before the client's drain, under `--format jsonl` only: under `--format json`, T96's default and U2:380's own example, the request writes references only and records no decision (ruling 7 for the T96 split, point 3), so HOST-04a's request names `--format jsonl`. Its row is D-T96c-2.»
N: «It supersedes § 7's T96c figure.» ⇒ «It supersedes § 7's T96c figure. At rev-2 (review 4) it is 1,441 bytes as written and 1,462 filled.»
```
I applied all 17 replacements in order to copies of the rev-2 files, and each old string occurred exactly once.

**Validator** (tree mode, one run, archive of 601892321ae5, stamp 2026-12-10T23:07:35Z, fills 4, 6018923 and stevenvitali/heniochos-spec1-t96b):
- Exit 0, no violations, 126 warnings.
- 124 of them match `accepted-warnings.txt` exactly.
- The other two are the expected `reqindex` lines for 097c (REQ-DX-315 and REQ-DX-316).
- There is no `ledger` line and nothing else.
- Each block was placed exactly once.

**Operator points**
1. U2:380's own example, `--format json --content plaintext`, now gets references only under ruling 7. The contract's Load line (:48) still calls it "the plaintext invocation". Nothing records this reading for REC.2 (T96c opens no REC.2 row) or for T110's docs. Recommendation: add a kind-D row for REC.2, in the form of D-T96b-4, recording it against U2:380 and U2:405.
2. A refused export (and the JSON case) leaves a completed run exiting 0 with references only. The contract states the exit for the JSON case but not for a refusal. Recommendation: state "the run's own exit, with no row added" for a refusal as well.

**Writes:** nothing outside my directory, `/private/tmp/claude-501/s/529820194874/scratchpad/T96-split-review-4/`, which is now deleted.