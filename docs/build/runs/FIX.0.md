# Run ledger: FIX.0, the secret sweep's history read bounded

- **Spec:** `docs/tickets/095n_FIX.0__secret-sweep-history-read.md` (SHA256 `a5e75b95…7206`)
- **Base:** `stevenvitali/heniochos-spec1-t94n-6` at `1a29f1b8` (FIX.0's insert commit, on T94n.6's close `be20d9a3`)
- **Branch:** `stevenvitali/heniochos-spec1-fix-0` (created 2026-12-08T06:18:34Z)
- **Config:** implement-spec full (all phases on); autonomous; no subagents (worker prompt rule 7: the reviews use the on-disk fallback)
- **Harness:** claude-code/claude-opus-5-5/xhigh
- **Skills:** ca89962
- **Started:** 2026-12-08T06:18:34Z (branch creation)

## Inputs re-hashed
- START `2026-12-08-FIX.0-worker-start.txt` (`3a86b33e…b34d`), the worker prompt (`a65c9a4f…a209`), the chain notes (`5b671654…383b`) and the contract (`a5e75b95…7206`): each equal to its pin.
- The spec (`116c9cc4…fb36`) and `package-graph.csv` (`2213cb9f…474b`): equal.
- The drafter START (`ec0151f6…7cfe`) and rulings 1 to 3 for FIX.0 (`0d737119…ffb1`, `0dc04cb4…9f86`, `19b3bc7a…ba6d`): each equal to its pin, and each read. The drafter's notes (`d85869df…f57a`, final) read.

## Deferrals read
- Read first, as the run's rule. In scope: D-T4-1 (kind V, the LV-11 legs; it takes this ticket's dated close note, no flip). For the boundary only: D-T4-3 (operating rule 1's wording), untouched.
- No row is opened, and none is closed or flipped.

## Requirements
- **D1** the history read bounded by bytes in `tooling/lib/git.mjs`: the list (`rev-list --objects --all`, then one `cat-file --batch-check`; a `missing` line throws `history object missing`; blobs only, with sizes); batches in list order, each printing at most the bound (a larger blob alone; no empty batch; no read when nothing is listed); one `cat-file --batch` per batch with the framing check; `HISTORY_BATCH_BYTES` 64 MiB exported beside the buffer constant; the second argument lowering only (`RangeError` otherwise, before any git call); the doc comment. The no-fetch guard in `call`: `git config --get-regexp` with review 2's pattern through `run` with `ENV` and `cwd: root` before every call (exit 1 goes on, exit 0 refuses, any other status throws); `ENV` without `GIT_CONFIG`, keeping `GIT_NO_LAZY_FETCH`; the header comment.
- **D2** the scan batch by batch in `tooling/sweeps/secrets.mjs`, with the `historyBatchBytes` option, its result unchanged, and the header comment's clause.
- **D3** the fixture, C1 to C5 in `tooling/test/secrets.test.mjs`, and `repo.mjs`' one `GIT_CONFIG_SYSTEM` line; the eight landed cases unchanged.
- **D4** the mutants M1 to M7, by hand, none committed.
- **D5** the other git reads sized and left as landed (the first three re-measured).
- **D7** the records: D-T4-1's close note; no ADR; no row opened.
- **Stamped:** REQ-SCOPE-107, as a part. **Bound, not stamped:** REQ-SCOPE-103 (its reads sized, unchanged).

## Acceptance criteria
- AC1 the bounded read (fixture-verified); AC2 the scan batch by batch, its result unchanged (fixture-verified); AC3 a missing object refused, unfetched, on the host's git (fixture-verified); AC4 the mutants (engineered); AC5 the real repository at the gate (fixture-verified); AC6 the other reads (engineered); AC7 the gate (fixture-verified); AC8 the records (engineered); the universal phase-gate AC (engineered).

## Plan
- **Order** (the contract's checkpoint order): D1's read and D2 with the fixture, C1 and C2; then the guard, C3, C4, C5 and `repo.mjs`' line; then the mutants by hand, the other reads, the gate and the records.
- **Names (the points left to the worker):** the batch generator `historyBlobBatches(root, batchBytes)`; its list `historyBlobList` and its cutter `batchesOf` (module-internal); the exported batch parse `parseHistoryBatch(list, out)`; the guard `refusePromisor(root)` over the internal `PROMISOR_KEYS`; the buffer constant `CALL_BUFFER_BYTES`; the fixture `historyFixture()` with its expected list `blobList(root)`.
- **Size estimate at the planning step:** about 440 changed lines in formatted code (git.mjs about 130, secrets.mjs about 20, the test file about 290, repo.mjs 1), against the contract's 596 at 2.8 times and the 1,750 read: proceed.
- **BUILD_INDEX seq:** `95n.0a`. `95n` is T94n's and `95n.0` DOC.0's; the seq must be unique and fit the boundary regex `[0-9]+[a-z]?(\.[0-9]+[a-z]?)?`, and `95n.6a` stays free for T94n.6a.

## Test matrix
- **C1** (AC1): the fixture at a 2,048-byte bound: at least three batches; each batch's printed bytes within the bound or one oversized blob alone (and such a batch exists); the ids equal `blobList`, in order, no id twice; each body's git blob hash equals its id; with no bound, one batch with the same ids. Mutants M1, M2, M3.
- **C2** (AC2): the precondition (the credential's blob in the last batch only); `scanSecrets` at the bound finds exactly `credential.github-token blob:<sha>:1`, `blobs` the list's length; the default bound's result equal; the CLI exits 1 with the finding and `(pre-push; <n> history blobs)`. Mutants M1, M3.
- **C3** (AC3): a `file://` partial clone (`--filter=blob:none --no-checkout`, `uploadpack.allowFilter` on the source); its blob count below the source's; the secrets CLI, the secrets CLI with `--staged`, the confidentiality CLI (a dummy term list made at run time), the secrets CLI with `GIT_CONFIG=/dev/null`, and the secrets CLI after `remote.origin.promisor` is unset each exit 2 with `error: Error at ` and no finding line; the clone's blob count unchanged. Mutants M4, M5, M6. The landed pruned-blob case unchanged.
- **C4** (AC1): `HISTORY_BATCH_BYTES + 1`, `0` and `1.5` each throw `RangeError`; the default at most a quarter of the buffer.
- **C5** (AC1): the parse over crafted output: an exact output with an empty blob and a body that is itself a header line, read whole and in order; six broken outputs each throw. Mutant M7.

## Progress
- 2026-12-08T06:18:34Z: branch created at the base; inputs re-hashed equal; `git --version` 2.39.3 (Apple Git-146).
- 2026-12-08T06:20:24Z: AC6's first three reads re-measured at the start tree, read-only, into scratch (§ Other reads). The widened probe exits 1 in the worktree.
- 2026-12-08T06:20:37Z: baseline `secrets.test.mjs` and `confidentiality.test.mjs` pass at the base (32 of 32).
- **Built** D1, D2 and D3. A first run failed 8 of 13 cases on `Unknown encoding: buffer`: `spawnSync` encodes a string `input` with the call's `encoding`, so a batch's input is a `Buffer`, as the landed read had it. Then 13 of 13 passed (the eight landed cases unchanged and the five new).
- **Fixture shape** (a scratch replica with the credential replaced by plain text): 19 reachable blobs; at 2,048 bytes 4 batches of 1, 8, 6 and 4 blobs (the oversized blob first, alone); with no bound, 1 batch. A scratch probe of git 2.39.3's partial clone showed `remote.origin.promisor` and `remote.origin.partialclonefilter` and no `extensions.partialclone`, so unsetting the first leaves the filter key alone, as C3 requires.
- **Checkpoint (measured 2026-12-08T06:26:12Z): 331 changed lines** in formatted code (302 added, 29 removed), the whole change by then, the guard and C3 to C5 included. Of it, the checkpoint's set (D1's read, D2, the fixture, C1 and C2) measured about 247: the read 108, the scan 20, the fixture, its helpers and imports 82, C1 17 and C2 20. That is under the 1,085 stop, so the run went on.
- **The mutants, first pass** (2026-12-08T06:21Z to 06:28Z): each applied by hand to the staged `git.mjs`, its named case(s) run by a test-name filter, and the source restored by hand with `git diff --exit-code tooling/lib/git.mjs` exiting 0 (SHA256 `cd287eca…0f1a` before and after). Each failed its named case.
- **Guard cost:** 100 probes in the worktree took 1.33 s real (about 13 ms each, at load 45). The secret scan makes 22 git calls on the real repository (17 batches), so about 0.3 s more; the confidentiality sweep about 166 (158 merge commits), so about 2 s more.
- `eslint --max-warnings=0` and `prettier --check` over the four changed files: exit 0.
- **Self-review (2026-12-08T06:29Z, on-disk fallback):** every changed file re-read from disk in full. Fixed: two doc comments over 100 columns in `git.mjs` shortened; C3's clone run from its own temporary parent directory (`cwd: parent`), so the clone command reads no enclosing repository's config, with its environment named `cloneEnv` (no shadowing). `prettier --check` and `eslint --max-warnings=0` over the four files: exit 0.
- **The whole tooling suite** (`pnpm test:tooling`, 2026-12-08T06:30:26Z to 06:38:31Z, load 44 to 66, 17 GiB free): exit 0, 89 files and 691 tests (686 at the base plus the five new), in 479.2 s. `repo.mjs`' shared `ISOLATED` line broke no case.
- **The mutants, second pass** (from 2026-12-08T06:38:37Z), on the final source (§ Mutants): each fails its named case; the C3 replica re-run unmutated and under M4 to M6 gave the counts in § Mutants.
- 2026-12-08T06:43:06Z: the change commit `3995223e`, after both staged sweeps clean and the whole-tree format check and lint exit 0.
- 2026-12-08T06:43:11Z to 07:09:35Z: the final gate on `3995223e`'s tree, green (§ Evidence log).
- 2026-12-08T07:09:54Z: D-T4-1's note appended.
- 2026-12-08T07:12:23Z: the CI boundary read (`ci: none-declared (locally-green)`); the gap table, the evidence log and report, and the PR body written.

## Other reads (AC6)
Re-measured read-only at the start tree (`1a29f1b8`, every ref of the shared repository), 2026-12-08T06:20:23Z to 06:20:24Z, into scratch; the buffer is 1 GiB and a factor of 4 is 256 MiB. None is within that factor, so each stays as landed, and none is changed.

| read | where | output at the start tree | verdict |
|---|---|---|---|
| `rev-list --objects --all` | the history list (`historyBlobList`) | 1,496,747 bytes (21,201 lines) | stays |
| `cat-file --batch-check` (new) | the history list | 1,083,119 bytes: 12,669 blobs (1,060,980,306 bytes), 7,499 trees, 1,033 commits, no tag | one call |
| `log --all -z --format=%H %P%n%B` | `commits`, both sweeps | 555,390 bytes | stays |
| `for-each-ref --format=%(refname)` | `refNames`, the confidentiality sweep | about 330 refs, some 16 KB (the contract's figure) | stays |
| `for-each-ref … refs/tags`, then `cat-file tag` per annotated tag | `tagMessages` | one tag object per call | stays |
| `show --cc` per merge commit | `mergeResolution` (confidentiality) | one merge's resolution per call (158 merge commits reachable) | stays |
| `log --all -1 --format=%H -- local-only-docs` | confidentiality | at most 41 bytes | stays |
| `ls-files -z --cached --others --exclude-standard`; `ls-files -z --cached` | `candidatePaths`; overlap | about 267 KB; grows with the tree, not the history | stays |
| `diff --cached …` | `stagedAdditions` | the staged change only | stays |
| `for-each-ref --count=1`; `rev-parse --show-toplevel`; `ls-files -- local-only-docs` | both sweeps | fixed | stays |

- **The history read at the start tree:** one call would print 1,075,902,400 bytes (past the buffer by 2,160,576); at 64 MiB the read makes 17 batches, the largest printing 67,101,175 bytes; the largest blob is 25,728,138 bytes, so none is read alone.
- The git reads outside `git.mjs` (`tooling/api/semver.mjs` and `tooling/scan/rules.mjs`) belong to no sweep and stay as landed, unguarded (the contract's out of scope).

## Mutants
Each applied by exact text to the staged final `tooling/lib/git.mjs` (SHA256 `8db57549…e50c`), alone, on 2026-12-08 from 06:38:37Z; its named case(s) run with `vitest run --config tooling/vitest.config.mjs --testTimeout=120000 --hookTimeout=120000 test/secrets.test.mjs -t <filter>`; then restored by hand, `git diff --exit-code tooling/lib/git.mjs` exiting 0. None is committed. The host's git: `git version 2.39.3 (Apple Git-146)`.

| mutant | diff | named case(s) | failing output |
|---|---|---|---|
| M1, the last batch dropped | `batchesOf`: the trailing `if (batch.length) { batches.push(batch); }` removed | C1, C2 | C1: `expected [ …(15) ] to deeply equal [ …(19) ]` (the ids, :277); C2: `expected [ …(6) ] to include '<the credential's blob>'` (its precondition) |
| M2, the bound ignored | `historyBlobBatches`: `batchesOf(historyBlobList(root), batchBytes)` → `batchesOf(historyBlobList(root), Infinity)` | C1 | `expected 1 to be greater than or equal to 3` |
| M3, a blob read twice | `batchesOf`: `batch = []; total = 0;` → `batch = [batch.at(-1)]; total = printedBytes(batch[0]);` | C1, C2 | C1: `2 blobs, 3149 B: expected false to be true` (the per-batch bound: the carried oversized blob, ahead of the ids and no-id-twice assertions); C2: `expected 23 to be 19` (`blobs`, :294) |
| M4, the no-fetch guard skipped | `call`: `refusePromisor(root);` removed | C3 | `expected [ 1, false, true ] to deeply equal [ 2, true, false ]` at :318 (the pre-push run). The scratch replica: the clone's blobs 0 before, 19 after the first run (every blob fetched over `file://`), the secrets CLI exit 1 with a finding line |
| M5, review 1's pattern | `PROMISOR_KEYS` → `^(extensions\.partialclone\|remote\..+\.promisor)$` | C3 | `expected [ 1, false, true ] to deeply equal [ 2, true, false ]` at :324 (the filter-only run). The replica: the four earlier runs refused with 0 blobs; the filter-only run exit 1 with a finding, blobs 0 → 19 |
| M6, `GIT_CONFIG` kept in `ENV` | `delete ENV.GIT_CONFIG;` removed | C3 | `expected [ 1, false, true ] to deeply equal [ 2, true, false ]` at :322 (the `GIT_CONFIG=/dev/null` run). The replica: that run exit 1 with a finding, blobs 0 → 19 |
| M7, the landed loop's framing | `parseHistoryBatch`'s body → the landed loop (header split from the output, bodies clipped by `subarray`, no end check) | C5 | `cut one byte short: expected [Function] to throw an error` (:361) |

- **The replica** (`c3.mjs` in scratch): C3's fixture shape and five runs over a `file://` partial clone under the scratch directory, printing only exit statuses, two flags and blob counts. Unmutated, every run exits 2 with an `error:` line and no finding, and the clone keeps 0 of the source's 19 blobs. Under M4 the first run fetches all 19 and the `--staged` and confidentiality runs then exit 0.
- **A first pass** (06:21Z to 06:28Z, before two comment edits in `git.mjs` and one line added to C3) gave the same failures; the table is the second pass, on the final source and cases.

## Gap table
The contract re-read in full at 2026-12-08T06:39Z (SHA256 equal to its pin); its requirements and ACs equal the list above (no drift).

| item | required | achieved | status | evidence |
|---|---|---|---|---|
| D1 the read: the list | engineered | fixture-verified | met | `git.mjs` `historyBlobList`: `rev-list --objects --all`, one `cat-file --batch-check`, a `missing` line throwing `history object missing`, blobs only with sizes. C1's ids equal the expected list; the landed pruned-blob case (`rev-list` exits 128) passes unchanged. |
| D1 the batches | engineered | fixture-verified | met | `printedBytes` and `batchesOf`: list order, a batch closing before the blob that would pass the bound, a larger blob alone, the last batch always read, no empty batch, no read when nothing is listed. C1 (4 batches at 2,048 B, the oversized blob alone); M1, M2, M3. |
| D1 the reads and framing | engineered | fixture-verified | met | `historyBlobBatches`: one `cat-file --batch` per batch, its ids only, through `call` with `encoding: "buffer"`; `parseHistoryBatch` walks the batch's list (header id, `blob`, size; body whole and newline-terminated; output ending at the last newline). C1's body hashes; C5's six refusals; M7. |
| D1 the bound | engineered | fixture-verified | met | `CALL_BUFFER_BYTES` (1 GiB, `call`'s value unchanged) and `HISTORY_BATCH_BYTES` (64 MiB), both exported; the second argument an integer from 1 to the default, else `RangeError` before any git call. C4. |
| D1 the doc comments | engineered | engineered | met | `historyBlobBatches`' JSDoc (the bound, the order, the missing-object rule); `parseHistoryBatch`'s; the header comment (`git.mjs:1–3`) on the guard. |
| D1 the no-fetch guard | engineered | fixture-verified | met | `PROMISOR_KEYS` (review 2's pattern, exactly) and `refusePromisor`, run first in `call` through `run` with `ENV` and `cwd: root`: exit 1 goes on, 0 throws `a promisor remote could fetch a missing object`, any other status throws `git config failed`; `delete ENV.GIT_CONFIG`; `GIT_NO_LAZY_FETCH` kept. C3 on git 2.39.3; M4, M5, M6. |
| D2 the scan | engineered | fixture-verified | met | `secrets.mjs`: the loop over `historyBlobBatches(root, historyBatchBytes)`, `blobs += batch.length`, no batch kept; the `historyBatchBytes` option and its doc; the surfaces comment's clause. C2 (the same result at both bounds; CLI exit 1 with the line and the count); the eight landed cases unchanged (the history case, the details, the `--staged` exit). |
| D3 the cases | fixture-verified | fixture-verified | met | `secrets.test.mjs`' new block: `historyFixture` (19 blobs over three commits: 18 small, one empty, one 3,048 B over the bound; the credential in the oldest commit only; none over 16 KiB), `blobList` through `run` with `childEnv()`; C1 to C5, each passing; `repo.mjs`' one line. The whole tooling suite 691 of 691. |
| D4 the mutants | engineered | engineered | met | § Mutants: M1 to M7 each fail their named case(s), on git 2.39.3; diffs and failing lines recorded; none committed. |
| D5 the other reads | engineered | engineered | met | § Other reads: the first three re-measured at the start tree; none within a factor of 4 of its buffer; none changed. |
| D6 host safety | engineered | fixture-verified | met | No network: C3's clone is over `file://`, between two `tempDir` roots, run from its own parent (`cwd: parent`) with `childEnv()`; every git command a case runs itself goes through `gitIn`, `gitOut` (`run` with `childEnv()`) or `cloneEnv` (`childEnv`), with `GIT_CONFIG_GLOBAL` and now `GIT_CONFIG_SYSTEM` at `/dev/null`; no case passes the real repository as `root`; the credential is made at run time by `fakeCredential`. The real-repository runs (AC5) were read-only. |
| D7 the records | engineered | engineered | met | D-T4-1's dated note (2026-12-08T07:09:54Z), no flip; ADR-031 unchanged and no ADR added; no row opened, closed or flipped; this ledger's § Other reads, § Mutants and § Evidence log (the real-repository run, its count and its time). |
| AC1 | fixture-verified | fixture-verified | met | C1, C4, C5 pass; M1, M2, M3 fail C1; M7 fails C5. |
| AC2 | fixture-verified | fixture-verified | met | C2 passes; M1 and M3 fail it; the eight landed cases pass unchanged. |
| AC3 | fixture-verified | fixture-verified | met | C3 passes on the host's git 2.39.3 (the clone 0 blobs against the source's 19; five runs exit 2 with `error: Error at ` and no finding; 0 blobs after); the pruned-blob case unchanged; M4, M5, M6 each fail C3 and, in the replica, fetch all 19 blobs. No fallback taken. |
| AC4 | engineered | engineered | met | § Mutants. |
| AC5 | fixture-verified | fixture-verified | met | On `3995223e`: `pnpm lv11` records `scope-107.secret-scan` `pass`; the pre-push sweep prints `secrets: clean (pre-push; 12673 history blobs)`, exit 0, 8.41 s real; the direct count right after it, HEAD unchanged, 12,673. Under the Notes' one-to-three-minute expectation. |
| AC6 | engineered | engineered | met | § Other reads. |
| AC7 | fixture-verified | fixture-verified | met | § Evidence log: typecheck 48/48; the matrix 49/49 on v24.22.2 and v26.13.0 (tooling 691); format and whole-tree lint exit 0, no directive added; lv11 59/66, red only scope-104 `corpus-not-supplied`, scope-107 pass; api with no drift, semver 0 changes, no package, report or lockfile moved; registry and schemas no drift; both sweeps clean on the staged change; `check-build-memory.sh . --staged` before the close; the size with its breakdown in the PR body. |
| AC8 | engineered | engineered | met | As D7. |
| Universal phase-gate | engineered | engineered | met | every new behaviour with a case that fails without it (the mutants); REQ-SCOPE-107 stamped in the PR; no ADR, by ruling 1 for FIX.0; no deferral (none owed); BUILD_INDEX row and LEDGER advanced; dates from `date -u`; `ci: none-declared (locally-green)`; harness in the header; protected records appended only. |
| Cross-cutting invariants | engineered | engineered | met | Confidentiality: the term list, `local-only-docs/` and `.env` never opened; the sweeps and LV-11 read them only as their processes. Secrets: fake credentials only, made at run time; the scan's report names each credential with `provided: yes` or `no` only. Live-first: no LV cell claimed. Library of parts: `tooling` outside the package graph; no package moved. No public surface changed. |
| Out of scope | — | — | untouched | No change to the scan's surfaces, patterns, record rule, findings' form, CLI lines or exit codes, or LV-11's details; none to `confidentiality.mjs`, `overlap.mjs`, `term-digest.mjs`, `hosted-ci.mjs`, `tooling/lv11/**`, `tooling/api/**` or `tooling/scan/**`; no package, example, census entry, `TESTS` list, version, range, report or lockfile line; no ADR; no incremental scan. |
| Operating clauses | engineered | engineered | met | Clock rule, no living-record pins, append-only records, gate words verbatim, PR checks read (`ci: none-declared`), AC layers stated. |

## Evidence log
Each gate command ran once, through a scratch runner that read the free space before it (at least 5 GiB) and recorded `date -u`, `uptime`, `df -h /System/Volumes/Data` and the swap in use before and after it. Nothing was rerun, there was no disk wait, and no command was interrupted.
- **Before the change commit** (2026-12-08T06:40:02Z to 06:43:06Z): `pnpm format:check` exit 0; `TURBO_FORCE=true pnpm lint` exit 0 (49 of 49, none cached, 2m4.4s); the confidentiality sweep `--staged` (`confidentiality: clean (50 terms, floor 50; pre-commit)`) and the secrets sweep `--staged` (`secrets: clean (pre-commit)`). The change commit `3995223e` (2026-12-08T06:43:06Z), the four tooling files only.
- **The final gate on `3995223e`'s tree:**
  - `TURBO_FORCE=true pnpm typecheck`, 06:43:11Z to 06:45:20Z, load 46.4 to 72.6, 18 GiB free, swap 3.54 GB: exit 0, 48 of 48, none cached (2m8.7s).
  - `TURBO_FORCE=true pnpm test:matrix`, 06:45:27Z to 07:00:48Z, load 72.2 to 24.5 (76.6 at its peak reading), 18 to 16 GiB free, swap 3.54 to 4.92 GB: exit 0. v24.22.2 (floor) 49 of 49 in 8m5.9s; v26.13.0 (reference) 49 of 49 in 7m13.9s; none cached. Each line: tooling 691 (89 files), `sdk` 441 (117), `authority` 398, `contracts` 511, `kernel` 416, `ledger` 211, `effects` 173, `model` 90, `model-aisdk` 19. No failure, retry or signal line in the log.
    - The watched cases (v24, v26), all passing: `composed-secret-use.test.ts`' first case 4,149 and 4,430 ms; `composed-tools.test.ts` AC4's host-timer cases 6,666 and 6,913 ms, then 6,815 and 7,347 ms; `standalone.test.mjs`' cap case (ADR-344) 1,586 and 1,616 ms, its file 136.7 and 153.1 s; krn-221 116.6 and 134.3 s (ADR-267's trigger 600 s); the `effects` kit 15.2 and 15.3 s; the examples' index case 49.9 and 19.7 s and its R9 case 44.4 and 23.2 s; `sdk-composed-containment.test.mjs` 45.0 and 26.8 s.
    - The composition census 75.8 and 98.8 s (its real-tree cases 15.6, 15.3, 28.5 and 13.4 s, then 18.0, 17.5, 35.8 and 23.9 s, against ADR-327's 240 s); `sdk`'s census 35.3 and 13.1 s.
    - The kit children (v24 / v26, s): context shards 18.7/15.1, 10.9/11.4 and 11.5/8.7, its kit test 1.4/0.6; `ledger` 13.6/19.1; `effects` 15.2/15.3; `verify` 10.6/9.8; `documents-yaml` 8.8/9.8; `instructions` 4.6/4.0; `evals` 3.3/3.9; `tools-mcp` 1.9/1.5; `budget` 1.6/1.6; `tools` 1.5/1.8; `authority` 1.0/1.5; `keystore` 0.8/0.9; `model-aisdk` 0.8/1.1; `compose` 0.7/0.7; `deployment` 0.5/0.3; `strategies` 0.4/0.5; `sandbox` 0.3/0.2. No ADR-267 or ADR-271 trigger fired.
    - The whole-tree cases (ADR-214's list) as the PR body gives them, each within its bound; the list's four hooks print no time.
  - `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11`, 07:00:53Z to 07:08:04Z, load 23.0 to 6.5, 16 GiB free, swap 4.92 GB: exit 1, the expected red only. `lv11: 59/66 pass, 6 not-run`; `FAIL scope-104.overlap-scan` (`REQ-SCOPE-104 corpus-not-supplied`); `PASS scope-107.secret-scan`; `PASS plat-410.adoption-graph`; `PASS krn-224.composition-census` (`kernel` 10 mutants and 3 entries, `sdk` 45 and 42). Not-run: `dx-150`, `plat-207`, `plat-211`, `plat-212`, `plat-220`, `krn-221`.
  - `pnpm format:check` 07:08:28Z to 07:08:29Z, exit 0; `TURBO_FORCE=true pnpm lint` 07:08:29Z to 07:09:02Z, exit 0, 49 of 49, none cached.
  - `pnpm api` 07:09:02Z to 07:09:11Z: `api: wrote 82 file(s)`, the tree clean after it (only this ledger untracked). `pnpm semver`: `semver: pass (0 change(s) against HEAD)`. `pnpm registry:check`: `registry: no drift`. `pnpm schemas:check`: `schemas: no drift`. Load 9.9 to 8.2, 15 GiB free.
  - **AC5,** 07:09:27Z to 07:09:35Z, HEAD `3995223e` before and after, load 7.6 to 7.2, 15 GiB free, swap 4.91 GB: `node --env-file=<the primary checkout's .env> tooling/sweeps/secrets.mjs` from the worktree printed four credential lines (names with `provided: yes`) and `secrets: clean (pre-push; 12673 history blobs)`, exit 0; `/usr/bin/time -p`: real 8.41, user 6.80, sys 1.02. Then `rev-list --objects --all | cut -d' ' -f1 | cat-file --batch-check`, blobs counted: 12,673.
- **The close** (below): `ci-boundary.sh --no-wait`: `ci: none-declared (locally-green)`; the validator three ways and both staged sweeps before the close commit.

## Evidence report
- **AC1 to AC3** fixture-verified: C1 to C5 pass in the matrix on both Node lines and in the whole tooling suite; each named mutant fails its case (§ Mutants).
- **AC4** engineered: § Mutants, on `git version 2.39.3 (Apple Git-146)`.
- **AC5** fixture-verified: scope-107 passes in LV-11; the pre-push sweep is clean over 12,673 history blobs, equal to the direct count, in 8.41 s.
- **AC6** engineered: § Other reads.
- **AC7** fixture-verified: § Evidence log; 332 changed lines (303 added, 29 removed), about 0.33 times the budget, with the breakdown in the PR body.
- **AC8** engineered: D-T4-1's note; no ADR; no row.
- **Not claimed:** no LV cell (D-T4-1's legs stay T106's and T121's).
- **Not run:** `build-trace.py`, which reads session transcripts; this run reads no transcript but its own, as the START rules, and the previous docs ticket did not run it either.

ci: none-declared (locally-green)

- **Closed:** 2026-12-08T07:12:44Z
