# FIX.0 — The secret sweep's history read, bounded

- **Spec:** `docs/tickets/095n_FIX.0__secret-sweep-history-read.md` (SHA256 `a5e75b95b9d03cfad9294bc0febacb4fb8ad59f024f1747bf9ecedfe1b5e7206`).
- **Branch:** `stevenvitali/heniochos-spec1-fix-0`, base `stevenvitali/heniochos-spec1-t94n-6` at `1a29f1b8` (FIX.0's insert, on T94n.6's close be20d9a3). PR stacked (opened by the coordinator at landing).
- **Commits:**
  - `3995223e`: the change;
  - then the close (`docs(build): close FIX.0`), with D-T4-1's note and the build records.
- **ADR:** none (ruling 1 for FIX.0, point 2). ADR-031 owns the build secret scan and stays true as written; it gains no line, and no ADR is added. The decision is recorded in the contract, this body, the run ledger and the read's doc comment.
- **Requirement ids:**
  - **REQ-SCOPE-107,** stamped as a part: the build secret scan's history surface, read in batches bounded by bytes and scanned batch by batch, with the same result. T4 met the id at fixture layer (ADR-031); its LV-11 leg stays D-T4-1's (T106 and T121).
  - **Bound, not stamped:** REQ-SCOPE-103 (T4's): the confidentiality sweep's git reads are sized here and left unchanged; the no-fetch guard in `call` covers them.

## Summary

At T94n.6's close the reachable history printed 1,073,823,118 bytes through one `cat-file --batch` call, past `call`'s 1 GiB buffer, so the secret sweep and LV-11's `scope-107.secret-scan` exited 2 at the read with no finding. This change:
- **reads the history in batches bounded by bytes.** `historyBlobBatches(root, batchBytes)` in `tooling/lib/git.mjs` lists the reachable blobs with their sizes by one `cat-file --batch-check` (a `missing` line throws `history object missing` before any body is read), cuts them in `rev-list --objects --all` order into batches printing at most `HISTORY_BATCH_BYTES` (64 MiB, a sixteenth of the buffer; a larger blob alone), and reads each with one `cat-file --batch`. `parseHistoryBatch` reads each output against the batch's own list: each header the expected id, `blob` and size, each body whole and followed by a newline, and the output ending at the last blob's newline; anything else throws, so a short, long or misaligned read is never scanned.
- **lets the bound only fall.** The second argument must be an integer from 1 to `HISTORY_BATCH_BYTES`, else a `RangeError` before any git call. `scanSecrets`' one new option, `historyBatchBytes`, passes it through as a test seam beside `history` and `contracts`; the CLI and LV-11's check never pass it.
- **scans batch by batch.** The scan holds about one batch at a time, not the history: the same findings in the same order, the same `blobs`, commit messages and refs, the `--staged` mode, CLI lines and exit codes.
- **refuses any repository that could fetch.** The host's git is 2.39.3, which ignores `GIT_NO_LAZY_FETCH` (git 2.44 added it). `call` now first runs `git config --get-regexp '^(extensions\.partialclone|remote\.(.*\.)?(promisor|partialclonefilter))$'` through `run`, with `ENV` and `cwd: root`: exit 1 goes on, exit 0 throws (`a promisor remote could fetch a missing object`) whatever the value, any other status throws (`git config failed`). `ENV` drops `GIT_CONFIG`, which `git config` alone reads, and keeps `GIT_NO_LAZY_FETCH` for later versions. Every git read in `git.mjs`, the sweeps' own `git()` reads included, goes through `call`.
- **`repo.mjs`:** `GIT_CONFIG_SYSTEM: "/dev/null"` joins `ISOLATED` beside `GIT_CONFIG_NOSYSTEM`.

No package, report, version, range or `pnpm-lock.yaml` line moves: `tooling/` belongs to no workspace package (ADR-002).

## The rulings

Each is a gitignored work file in `docs/planning/work/_coordinator/`, re-hashed at the start, each equal to its pin: ruling 1 for FIX.0 (`0d737119…ffb1`: no ADR, D-T4-1's two notes, the no-fetch guarantee on git 2.39.3), ruling 2 (`0dc04cb4…9f86`: the guard in `call`, the framing check, C3 on the host's git) and ruling 3 (`19b3bc7a…ba6d`: review 2's widened pattern, `GIT_CONFIG` dropped from `ENV`, C5 and the mutants M5 to M7); the drafter START (`ec0151f6…7cfe`).

## What changed

- **`tooling/lib/git.mjs`:** the header comment; `ENV` without `GIT_CONFIG`; `CALL_BUFFER_BYTES` (1 GiB, `call`'s value unchanged) and `HISTORY_BATCH_BYTES` (64 MiB), both exported; `PROMISOR_KEYS` and `refusePromisor`, run first in `call`; `historyBlobs` replaced by `historyBlobList`, `printedBytes`, `batchesOf` (internal), `parseHistoryBatch` (exported for C5 alone) and the generator `historyBlobBatches`.
- **`tooling/sweeps/secrets.mjs`:** the surfaces comment's clause; `scanSecrets`' `historyBatchBytes` option and its doc; the history loop batch by batch.
- **`tooling/test/secrets.test.mjs`:** a new `describe` block after the eight landed cases (which pass unchanged): the fixture `historyFixture`, its expected list `blobList` and the helpers `gitOut`, `storedBlobs`, `printed` and `blobId`; C1 to C5.
- **`tooling/test/repo.mjs`:** one line, `GIT_CONFIG_SYSTEM: "/dev/null"`.

## Acceptance criteria

| AC | layer | evidence |
|---|---|---|
| AC1 the bounded read | fixture-verified | C1: the fixture's 19 blobs at a 2,048-byte bound read in 4 batches (1, 8, 6 and 4 blobs), each within the bound or the 3,048-byte blob alone; the ids equal `cat-file --batch-check`'s blob list, in order, no id twice; each body's git blob hash equals its id; with no bound, one batch with the same ids. C4: `HISTORY_BATCH_BYTES + 1`, `0` and `1.5` each throw `RangeError`; the default is a sixteenth of the buffer. C5: an exact output (an empty blob, a body that is itself a header line, a last blob) parses whole and in order; six broken outputs each throw `history batch misread`. M1, M2 and M3 fail C1; M7 fails C5. |
| AC2 the scan batch by batch, its result unchanged | fixture-verified | C2: its precondition (the credential's blob in the last batch only); `scanSecrets` at the bound finds exactly `credential.github-token blob:<sha>:1`, with `blobs` 19; the default bound's result is equal (`toEqual`); the CLI exits 1 with the finding's line and `(pre-push; 19 history blobs)`. M1 and M3 fail C2. The eight landed cases pass unchanged. |
| AC3 a missing object refused, unfetched, on the host's git | fixture-verified | C3 on `git version 2.39.3 (Apple Git-146)`: a `file://` partial clone (`--filter=blob:none --no-checkout`) holds 0 blobs against the source's 19; the five runs (pre-push, `--staged`, the confidentiality sweep with a dummy term list, pre-push with `GIT_CONFIG=/dev/null`, and pre-push with only `remote.origin.partialclonefilter` left) each exit 2 with `error: Error at ` and no finding; the clone still holds 0 blobs. The landed pruned-blob case passes unchanged. M4, M5 and M6 each fail C3. No fallback was taken. |
| AC4 the mutants | engineered | § Mutants |
| AC5 the real repository | fixture-verified | On the change commit (`3995223e`): `pnpm lv11` records `scope-107.secret-scan` `pass`; the pre-push sweep prints `secrets: clean (pre-push; 12673 history blobs)`, exit 0, in 8.41 s real (`/usr/bin/time -p`: user 6.80, sys 1.02); the direct count (`rev-list --objects --all` through `cat-file --batch-check`, blobs) is 12,673, run right after it with HEAD unchanged. |
| AC6 the other reads | engineered | § Other reads |
| AC7 the gate | fixture-verified | § Verification |
| AC8 the records | engineered | § Records |

## Mutants

Each was applied by exact text to the final `tooling/lib/git.mjs` (SHA256 `8db57549…e50c`), alone, its named cases run by a test-name filter (`vitest run --config tooling/vitest.config.mjs test/secrets.test.mjs -t <filter>`), and the file restored, `git diff --exit-code tooling/lib/git.mjs` exiting 0. None is committed. The host's git: `git version 2.39.3 (Apple Git-146)`.

| Mutant | Diff | Fails |
|---|---|---|
| M1, the last batch dropped | `batchesOf`'s trailing `if (batch.length) { batches.push(batch); }` removed | C1: `expected [ …(15) ] to deeply equal [ …(19) ]` (the ids); C2: `expected [ …(6) ] to include '<the credential's blob>'` (its precondition) |
| M2, the bound ignored | `batchesOf(historyBlobList(root), batchBytes)` → `batchesOf(historyBlobList(root), Infinity)` | C1: `expected 1 to be greater than or equal to 3` |
| M3, a blob read twice | `batch = []; total = 0;` → `batch = [batch.at(-1)]; total = printedBytes(batch[0]);` | C1: `2 blobs, 3149 B: expected false to be true` (the per-batch bound); C2: `expected 23 to be 19` (`blobs`) |
| M4, the no-fetch guard skipped | `call`'s `refusePromisor(root);` removed | C3 at its pre-push run: `expected [ 1, false, true ] to deeply equal [ 2, true, false ]`. In a scratch replica the run fetched all 19 blobs over `file://` and printed the credential's finding |
| M5, review 1's pattern | `PROMISOR_KEYS` → `^(extensions\.partialclone\|remote\..+\.promisor)$` | C3 at its filter-only run: `expected [ 1, false, true ] to deeply equal [ 2, true, false ]`. The replica: the first four runs refused with 0 blobs, the filter-only run fetched 19 |
| M6, `GIT_CONFIG` kept in `ENV` | `delete ENV.GIT_CONFIG;` removed | C3 at its `GIT_CONFIG=/dev/null` run: `expected [ 1, false, true ] to deeply equal [ 2, true, false ]`. The replica: that run fetched 19 |
| M7, the landed loop's framing | `parseHistoryBatch`'s body → the landed loop (headers split from the output, bodies clipped by `subarray`, no end check) | C5: `cut one byte short: expected [Function] to throw an error` |

## Other reads

Re-measured read-only at the start tree (`1a29f1b8`, every ref of the shared repository). The buffer is 1 GiB, and a factor of 4 is 256 MiB; none is within it, so none changed.
- `rev-list --objects --all`: 1,496,747 bytes (21,201 lines). Stays.
- `cat-file --batch-check` (new): 1,083,119 bytes (12,669 blobs of 1,060,980,306 bytes, 7,499 trees, 1,033 commits, no tag). One call.
- `log --all -z --format=%H %P%n%B` (`commits`): 555,390 bytes. Stays.
- The rest of the contract's table (`refNames`, `tagMessages`, `mergeResolution` per merge commit, the `local-only-docs` log, `candidatePaths` and the overlap's `ls-files`, `stagedAdditions`, and the fixed reads): each one call, fixed or growing with the tree or one merge, as the contract sizes them. Each stays.
- **The history read at the start tree:** one call would have printed 1,075,902,400 bytes, past the buffer by 2,160,576. At 64 MiB the read makes 17 batches, the largest printing 67,101,175 bytes. The largest blob is 25,728,138 bytes, so none is read alone.

## Records

- **D-T4-1** takes FIX.0's dated note (2026-12-08T07:09:54Z), with no flip: the read is bounded, and `scope-107.secret-scan` passes on the real repository at this gate, the pre-push sweep clean over 12,673 history blobs. Its legs stay T106's and T121's.
- **No ADR:** ADR-031 is unchanged, and no ADR is added (ruling 1 for FIX.0).
- **No row** is opened, closed or flipped.
- The run ledger (`docs/build/runs/FIX.0.md`) records the other reads, the mutants and the real-repository run with its count and time.

## Verification

**The final gate was green on the change commit's tree** (`3995223e`), 2026-12-08T06:43:11Z to 07:09:35Z, at load about 5 to 77 with 15 to 18 GiB free and 3.5 to 4.9 GB of swap in use. Nothing was rerun, and there was no disk wait.
- **`TURBO_FORCE=true pnpm typecheck`** (06:43:11Z to 06:45:20Z): exit 0, 48 of 48, none cached.
- **`TURBO_FORCE=true pnpm test:matrix`** (06:45:27Z to 07:00:48Z): exit 0.
  - Both Node lines passed 49 of 49 tasks, none cached: v24.22.2 (floor) in 8m5.9s and v26.13.0 (reference) in 7m13.9s, at load 24 to 77.
  - On each line: tooling 691 (89 files; 686 at the base and the five new), `sdk` 441 (117 files), `authority` 398, `contracts` 511, `kernel` 416, `ledger` 211, `effects` 173, `model` 90 and `model-aisdk` 19. `secrets.test.mjs` (13) took 6.3 s and 5.6 s.
  - **The watched cases,** each passing with no rerun and no signal death: `composed-secret-use.test.ts`' first case 4,149 and 4,430 ms; `composed-tools.test.ts` AC4's two host-timer cases 6,666 and 6,913 ms, then 6,815 and 7,347 ms; `standalone.test.mjs`' cap case (ADR-344) 1,586 and 1,616 ms, the file (17) 136.7 s and 153.1 s; krn-221 116.6 s and 134.3 s against ADR-267's 600 s; the `effects` kit 15.2 s and 15.3 s; `ledger`'s kit 13.6 s and 19.1 s; the context kit's shards 18.7, 10.9 and 11.5 s, then 15.1, 11.4 and 8.7 s; `sdk-composed-containment.test.mjs` (8) 45.0 s and 26.8 s; the examples' two whole-tree cases (the index runs the keystore example) 49.9 and 44.4 s, then 19.7 and 23.2 s.
  - **The census** passes unchanged, with no entry: the composition census 75.8 s and 98.8 s (its four real-tree cases 15.6, 15.3, 28.5 and 13.4 s, then 18.0, 17.5, 35.8 and 23.9 s), and `sdk`'s census 35.3 s and 13.1 s, all under ADR-327's bounds (child 180 s, the real-tree cases 240 s). They ran longer than at T94n.6's gate (krn-221 72.5 s and 60.7 s, the census 22.0 s and 25.6 s) under a load of about 70 against T94n.6's 4 to 12. No ADR-267 or ADR-271 trigger fired.
  - **The whole-tree cases** (ADR-214's list), v24 then v26: schema pipeline 36.6/38.8, 78.4/72.4, 29.0/31.5, 13.1/20.2 and 13.3/19.5 s; schema naming 5.5/7.8, 32.9/33.0, 10.3/11.2, 5.9/7.5, 51.0/55.5, 20.5/17.2 and 7.9/11.2 s; the API reports 51.6/66.8 s; generated-artifact drift 95.9/45.8 s; the declaration census 32.1/2.9 s and the contracts entry rule 48.7/22.1 s; deprecations 58.9/43.3 s; the standalone set 7.4/6.1 s; the adoption graph 57.8/20.0 s. Each is within its bound (600 s; krn-221 900 s; the census cases 240 s).
- **`pnpm lv11`** (07:00:53Z to 07:08:04Z): exit 1, the expected red only. 59/66 pass, with 6 not-run: `dx-150`, `plat-207`, `plat-211`, `plat-212`, `plat-220`, and `krn-221`, which the matrix runs. The one red is `scope-104.overlap-scan` (`corpus-not-supplied`, expected). **`scope-107.secret-scan` passed** (AC5). `plat-410` passed. `krn-224` passed: `kernel` with 10 mutants and 3 entries, `sdk` with 45 mutants and 42 entries, as at T94n.6's close.
- **AC5's pre-push sweep** (07:09:27Z to 07:09:35Z): `secrets: clean (pre-push; 12673 history blobs)`, exit 0, 8.41 s real; the direct count 12,673. The contract's Notes expected one to three minutes; it took less.
- **`pnpm format:check`** (07:08:28Z to 07:08:29Z): exit 0. **`TURBO_FORCE=true pnpm lint`** (07:08:29Z to 07:09:02Z): exit 0, 49 of 49, none cached. Both also passed before the change commit, on the same tree.
- **`pnpm api`:** 82 reports written, none changed (the tree clean after it). **`pnpm semver`:** pass, 0 changes. **`registry:check` and `schemas:check`:** no drift. No package, version, range, report or `pnpm-lock.yaml` line moved.
- **Before the change commit:** the whole tooling suite (691 of 691, 479 s) on the final source; the four files formatted and linted; the confidentiality sweep (50 terms at floor 50) and the secrets sweep clean on the staged change. `check-build-memory.sh . --staged` before the close. **`ci:`** none-declared (locally-green).

## Size

**332 changed lines** in the change commit (303 added, 29 removed; formatted): code, tests and the test helper's line. The records are not counted.

**Against the budget:** 1,000, read at up to 1.75 times (about 1,750): about 0.33 times the budget. **Against the prices:** about 0.56 times the 2.8-times price (596), about 0.74 times the 2.1-times price (447), and about 1.56 times the earlier price (213). The checkpoint measured 331 at 2026-12-08T06:26:12Z (its set, the read, the scan, the fixture, C1 and C2, about 247) against the 1,085 stop, so there was no PLAN-CHECK.

**By deliverable:**
- **D1** 129, in `tooling/lib/git.mjs`: the read (its list, `printedBytes`, `batchesOf`, `parseHistoryBatch`, `historyBlobBatches` and their comments) about 100; the guard, `ENV`'s `GIT_CONFIG` line and the header comment about 23; the buffer and bound constants 6.
- **D2** 20, in `tooling/sweeps/secrets.mjs`: the loop, the option and its doc, and the header clause.
- **D3** 183: in `secrets.test.mjs` the imports 13, the fixture and its helpers 70, C1 17, C2 18, C3 26, C4 8, C5 28 and the `describe` 2; `repo.mjs` 1.
- **D4 to D7:** no committed lines (the mutants are not committed; the records are not counted).

## Lint and format exceptions

None: no directive, `prettier-ignore` or `@ts-expect-error` was added.

## Known limits, for the reviewer

- **A blob larger than the 1 GiB buffer** still fails closed (exit 2), as landed. None exists; the largest is about 25.7 MB.
- **The guard refuses, failing closed,** any repository with a promisor key, `promisor = false` included: both sweeps' repository modes exit 2 there with an `error:` line, and `topLevel` falls back to its directory. The confidentiality sweep's `--stdin` and `--pack` modes read no git and run as landed.
- **The guard costs one `git config` per call:** about 13 ms each at load 45 (100 probes in 1.33 s), so about 0.3 s more for the secret scan's 22 calls and about 2 s for the confidentiality sweep's 166.
- **The git reads outside `git.mjs`** (`tooling/api/semver.mjs` and `tooling/scan/rules.mjs`) belong to no sweep and stay unguarded, as the contract scopes them.
- **On git 2.44 and later,** `GIT_NO_LAZY_FETCH`, kept in `ENV`, also holds; C3 and M4 to M6 ran on the host's git 2.39.3 only.
- **An incremental scan** from a recorded clean point stays out of scope (it would change ADR-031's surfaces), as the contract's Notes record for REC.2. No row is opened.
- **No LV cell is claimed:** D-T4-1's legs stay T106's and T121's.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
