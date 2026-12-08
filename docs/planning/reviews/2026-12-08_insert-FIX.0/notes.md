# FIX.0 — drafter's notes

Drafted 2026-12-08 (from 04:50:14Z), on T94n.6's close be20d9a3bc75706764d6d95d6be15067dc80f33b, under `docs/planning/work/_coordinator/2026-12-08-FIX.0-drafter-start.txt` (SHA256 ec0151f6…7cfe, verified before reading). The chain notes at be20d9a3 (`2026-12-07-chain-notes-at-be20d9a3.md`, SHA256 5b671654…383b) were re-hashed and matched before they were read. Harness: claude-code/claude-opus-5-5/xhigh.

## 1. The measurement

Read-only measurements of the primary repository (/Users/stevenvitali/Heniochos), each output written only to the drafter's scratch directory: `rev-list --objects --all`, `cat-file --batch-check` over its ids, `cat-file --batch-check --batch-all-objects`, and `count-objects -v`.

- **`rev-list --objects --all`:** 21,184 lines, 1,495,582 bytes.
- **`cat-file --batch-check` over those ids:** 1,082,241 bytes, giving:

  | type | count | bytes |
  |---|---|---|
  | blob | 12,661 | 1,058,930,031 |
  | tree | 7,492 | 12,952,769 |
  | commit | 1,031 | 836,893 |
  | tag | 0 | 0 |

- **What one `cat-file --batch` over every id prints:** each object's header (`<sha> <type> <size>\n`), its body and `\n`, which totals **1,073,823,118 bytes**. That is 81,294 past `call`'s 1,073,741,824 (`git.mjs:13`). The objects alone are 1,072,719,693 bytes, the chain notes' "about 1,072.7 MB of objects plus headers".
- **Blobs only, in one call:** 1,059,594,651 bytes, 98.7% of the buffer. Reading only the blobs is not a fix.
- **At a 64 MiB bound,** in `rev-list` order: 17 batches, the largest printing 67,101,175 bytes (bound 67,108,864). No blob is read alone. The largest blob is 25,728,138 bytes.
- **Where the size is.** Blobs over 10 MB number 16:

  | path | blobs | each | total |
  |---|---|---|---|
  | `docs/planning/registers/findings.csv` | 11 | 10.6 to 25.7 MB | 209.6 MB |
  | `docs/design/X1r5_artifacts/expanded-witnesses.json` | 1 | 21.3 MB | 21.3 MB |
  | `docs/design/X1r4_artifacts/expanded-witnesses.json` | 1 | 19.8 MB | 19.8 MB |
  | `docs/design/X1r4_artifacts/record-witnesses.json` | 1 | 16.5 MB | 16.5 MB |
  | `docs/design/X1r3_artifacts/record-witnesses.json` | 1 | 11.8 MB | 11.8 MB |
  | `docs/design/X1r5_artifacts/witness-change-map.json` | 1 | 11.0 MB | 11.0 MB |

- **All objects** (`--batch-all-objects`) are 12,841 blobs (1,067,087,261 bytes), 7,622 trees and 1,074 commits, so 180 blobs are unreachable from any ref. The scan's count is the reachable 12,661, which matches the coordinator's interim run. AC5's n is therefore compared with `rev-list --objects --all` piped to `cat-file --batch-check`, never with `--batch-all-objects`.
- **Store:** 23 packs, 50,663 KiB packed, plus 2,228 loose objects (43,728 KiB).
- **The failure's exact form.** `spawnSync` sets `error` (ENOBUFS) and kills the child. `run` returns status −1 (`common.mjs:88–89`), `call` throws `git cat-file failed` (:16–18), and `runCli` prints `error: Error at file:///…` and exits 2 (`common.mjs:44–51`). The CLI's `secrets: setup error (no pass)` line is printed only for `status: "setup"` (patterns not built, `secrets.mjs:63–70`), so the drafted lines say "exited 2 with no finding", not "setup error".
- **Only one caller.** `historyBlobs` is called only by `secrets.mjs:148` (`git grep historyBlobs` at be20d9a3). No test imports it, and the confidentiality sweep does not read history blobs (ADR-032 "Scope": historical file contents are outside the term sweep).

## 2. The choices

1. **A batch bound by bytes, from each object's size.**
   - One `cat-file --batch-check` gives every size first, so each batch's output is known before its call is made.
   - Batches are cut in `rev-list` order, each blob counting header + body + newline.
   - **Rejected:**
     - a count of objects per batch (it bounds nothing);
     - one streamed `--batch` child (an async reader and stream parser in a sync module, for 17 calls);
     - a larger buffer (postpones the failure and raises the peak);
     - blobs only in one call (98.7% of the buffer).
2. **The bound, 64 MiB.**
   - It is a sixteenth of the buffer: far from it, with few calls (17 at be20d9a3, each a short-lived `git` process).
   - 32 MiB would halve the batch memory for 34 calls; 128 MiB would mean 9 calls. Neither changes anything that matters.
   - A single blob larger than the buffer still fails closed (exit 2). None exists; the largest is 1/42 of it.
3. **Scan batch by batch** (the START's question).
   - **Peak.** About one batch (≤ 64 MiB), up to about twice that while `spawnSync` joins its chunks, possibly the previous batch until it is collected, the current blob's decoded text (≤ 2 × 25.7 MB), and the blob list (12,661 entries, about 1 MB). That is about 200 to 250 MiB at worst, independent of the history's size.
   - **Holding every body** keeps 1.06 GB of buffers at be20d9a3 and grows with every ticket. Off-heap buffers escape V8's heap limit but not the machine's memory: the T94n.6 gate ran with 3.56 GB of swap in use.
   - **Nothing needs all the bodies at once.** Each blob's findings depend on its own body. `report` dedupes on code, path and line, and the path is `blob:<sha>`. The order of findings is the list's order either way.
4. **The injection.**
   - The read takes an optional bound that can only be lowered: an integer from 1 to `HISTORY_BATCH_BYTES`, with `RangeError` otherwise. `scanSecrets` takes `historyBatchBytes` beside its landed test seams `history` and `contracts` (`secrets.mjs:59–60`; `contracts` is how the landed case at `secrets.test.mjs:161` injects an empty patterns directory).
   - **Why not a misusable public option.** `git.mjs` is tooling-internal, and a caller can only cause more calls. The CLI and LV-11's check never pass it.
   - **Rejected:** an environment variable (any caller's environment), a mutable export, and `vi.mock` (no tooling test uses it; `git grep vi.mock tooling/test` is empty at be20d9a3).
5. **The evidence.**
   - The CLI's `(pre-push; <n> history blobs)` and LV-11's `PASS scope-107.secret-scan`.
   - Adding `blobs` to scope-107's details was rejected: it would change the check-result record and the landed `toEqual` at `secrets.test.mjs:113–118`.
6. **Verifying each batch's framing.** The parse walks the batch's own list: each header must be the expected id, type and size, each body must lie whole within the output and be followed by a newline, and the output must end at the last blob's newline. A `missing` between the two calls, or any short, long or misaligned output, throws, so nothing short is scanned. This replaces the landed loop's implicit trust in the output's framing (review 1 added the body and end checks: header checks alone would scan a truncated last body).
7. **`GIT_CONFIG_SYSTEM`.** The START asks for both config files to be pointed away. The landed `ISOLATED` (`repo.mjs:10–17`) sets `GIT_CONFIG_GLOBAL=/dev/null` and `GIT_CONFIG_NOSYSTEM=1`, which is git's own switch for the system file. One line adds `GIT_CONFIG_SYSTEM=/dev/null` too. It touches every tooling test's fixture git and is harmless.
   - The code under test still runs git with the test process's environment (`git.mjs:7` captures `process.env` at import), so in-process reads see the real global config. That is read-only, as in every landed case.
8. **No ADR** (the coordinator's ruling 1 for FIX.0, point 2). ADR-031's text never names a single call, so it stays true, and FIX.0 records no ADR, as T34a did. `check-history.sh:558–567` allows only a `Superseded by ADR-NNN` line on a landed ADR (BM-ADR-01), and no landed ADR has gained another line. The decision is recorded in the contract, the run ledger, the PR body and the read's doc comment.
9. **Not taken:** `rev-list --no-object-names`. `rev-list --objects` prints a name only up to its first newline (review 1 saw this on git 2.39.3), so a path holding a newline leaves its id line whole and the blob is read; the flag would change nothing that matters.
10. **The no-fetch guard** (ruling 1, point 4, in review 1's form). git 2.39.3 has neither `GIT_NO_LAZY_FETCH` nor `--no-lazy-fetch`. In review 1's `file://` partial clone, with `GIT_NO_LAZY_FETCH=1` set, the landed `historyBlobs` fetched 5 of 5 blobs, `mergeResolution` 3 and `diff --cached` 1. So `call` first runs `git config --get-regexp` and refuses on exit 0. Review 2 widened the pattern to `'^(extensions\.partialclone|remote\.(.*\.)?(promisor|partialclonefilter))$'` and dropped `GIT_CONFIG` from `ENV`: on git 2.39.3 a clone holding only `remote.origin.partialclonefilter`, a remote with no or an empty name, and `GIT_CONFIG=/dev/null` each passed review 1's probe (exit 1) and could fetch, and the first and the last fetched every blob through the guarded `historyBlobs`. With it every helper refused the clone and no blob was fetched, while a normal repository and a pruned blob behaved as landed.
   - **Rejected:** a `rev-list --missing=print` pass, which holds only at its moment and adds a history walk to the confidentiality sweep and `--staged`; an empty `GIT_ALLOW_PROTOCOL`, under which the fetch still starts.

## 3. Each other read's size and verdict (at be20d9a3; buffer 1 GiB; a factor of 4 is 256 MiB)

| read | site | output | verdict |
|---|---|---|---|
| `rev-list --objects --all` | `git.mjs:161` | 1,495,582 B | stays (×718 under) |
| `cat-file --batch-check` (new) | the read | 1,082,241 B | one call (×992 under) |
| `log --all -z --format=%H %P%n%B` | `commits` :62–74 (both sweeps) | ≤ about 0.97 MB: the commit objects' 836,893 B is an upper bound on the bodies, plus ≤ 125 B of ids, parents and separators per record. Not run directly: `log` is outside the drafter's allowed commands | stays (×1,100 under) |
| `for-each-ref --format=%(refname)` | `refNames` :77–78 | about 330 refs (281 packed-refs lines, 51 loose), about 16 KB | stays |
| `for-each-ref … refs/tags`; `cat-file tag <sha>` | `tagMessages` :81–91 | no tag objects reachable; one tag per call | stays |
| `show --cc <merge>` | `mergeResolution` :153–157; confidentiality :143 | one merge's resolution per call; the call count grows, not any one output | stays |
| `log --all -1 --format=%H -- local-only-docs` | confidentiality :160 | ≤ 41 B (walks history; output fixed) | stays |
| `ls-files -z --cached --others --exclude-standard` | `candidatePaths` :43–45 | 266,984 B for 5,414 tracked paths (`ls-tree -r -z --name-only be20d9a3`), plus a few untracked | stays (grows with the tree) |
| `ls-files -z --cached` | overlap :187 | ≤ the above | stays |
| `diff --cached --name-only`; per-path `diff --cached` | `stagedAdditions` :130–150 | the staged change | stays |
| `for-each-ref --count=1`; `rev-parse --show-toplevel`; `ls-files -- local-only-docs` | both sweeps | fixed, tiny | stays |

`hosted-ci.mjs` and `term-digest.mjs` use only `candidatePaths` and `readCandidate`, and `terms.mjs` calls no git. `readCandidate` reads files from disk one at a time; the tracked bytes at be20d9a3 total 294,728,945.

## 4. The tests and mutants

| case | proves | fails under |
|---|---|---|
| C1 | ≥ 3 batches at a few KiB; each within the bound or one oversized blob alone; ids = batch-check's blob list in order, none twice; each body hashes to its id; the default bound gives one batch | M1 (ids short), M2 (one batch), M3 (an id twice, count over) |
| C2 | the last-batch credential found by `scanSecrets`; the result equals the default bound's; `blobs` = the list's length; CLI exit 1 with the line and the count | M1 (finding missing), M3 (`blobs` over) |
| C3 | partial clone (`--filter=blob:none --no-checkout`, `file://`, source kept), on the host's git: fewer blobs than the source at the start; the secrets CLI, the secrets CLI with `--staged`, the confidentiality CLI (dummy terms), the secrets CLI with `GIT_CONFIG=/dev/null`, and the secrets CLI after `remote.origin.promisor` is unset each exit 2 with an `error:` line and no finding; no blob gained; the landed pruned-blob case unchanged | M4 (the guard skipped: git 2.39.3 fetches every blob, the scan finds the credential and exits 1), M5 (review 1's narrower pattern: the filter-only run fetches), M6 (`GIT_CONFIG` kept: that run fetches) |
| C4 | `RangeError` above the default, at 0 and at 1.5; the default ≤ a quarter of the buffer | a bound that could be raised |
| C5 | the batch parse on crafted output: an exact one, with an empty blob and a body holding a header line, read whole; a short, long or misaligned one, a `missing` line, a wrong size or an empty output refused | M7 (the landed loop's framing: clipped bodies, no end check) |

The mutants are applied by hand, one at a time, against their named cases, and recorded; none is committed. M4 to M6 run on the host's git, its `git --version` recorded. That is the build's "a test that fails if it is removed", with no `vi.mock` seam added to tooling. No fixture is larger than about 16 KiB a blob.

## 5. LV-11 and the expected time

- **At T94n.6's gate,** LV-11 ran 04:28:20Z to 04:34:56Z (6 min 36 s), and scope-107 passed on the change commit over a history just under the limit. Its share is not broken out.
- FIX.0 scans the same bodies, with 18 git calls (17 batches and the batch-check) in place of one. So scope-107's time should be about the same.
- **The expectation for the pre-push CLI** is about one to three minutes over be20d9a3's 1.06 GB. That is T3's twelve-odd `gu` patterns over the decoded text, plus the pack reads. It is an estimate, unmeasured here: the drafter runs no code.
- The worker measures it with `/usr/bin/time -p`. Over 10 minutes is reported, not a stop.
- **The evidence** is the CLI line's n, equal to `rev-list --objects --all | cat-file --batch-check` blobs at that moment, and LV-11's `PASS`.

## 6. The records

- **The requirement index, form A.** REQ-SCOPE-107 is `| REQ-SCOPE-107 | T4 | a-ac |` (manifest :2573). FIX.0 lists it, so the validator's one `reqindex` warning falls on FIX.0's file (§ 7).
- **DEFERRALS.**
  - D-T4-1 (kind V; the LV-11 legs incl. REQ-SCOPE-107's) takes the coordinator's note at the insert and the worker's close note (ruling 1 for FIX.0, point 3).
  - D-T4-2 (the overlap scan) and D-T4-3 (rule 1's wording, PARTIAL) are not touched.
  - No row is opened.
- **The chain notes:** the closure line for T94n.6's second finding, and a FIX.0 section, are in `ledger-lines.md` § 9.

## 7. The validator

`check-build-memory.sh` ran once, in tree mode, in the foreground. It ran on a fresh `git archive be20d9a3…` copy under the scratch directory, with `TMPDIR` and `--json` in scratch and a `mktemp` shim first on PATH. The copy carried:
- the contract at `docs/tickets/`;
- the chain row directly after T94n.6's;
- the `## Plan extensions` line;
- the PHASE LOG line;
- CURRENT STATE `nextTicket: FIX.0` with `updatedAt`;
- both D-T4-1 notes.

Placeholders were filled with that moment's `date -u`, base be20d9a, chain tip t94n-6, 2 rounds, `historyBlobBatches` and 12661.

- **Result:** exit 0, **0 violations, 88 warnings**: the 87 lines of `BUILD/tools/accepted-warnings.txt`, all present, plus exactly one new line:
  `~ reqindex: ticket 095n_FIX.0__secret-sweep-history-read.md stamps REQ-SCOPE-107 but the manifest index assigns it to 'T4'`
- **No `ledger` line:** `nextTicket` FIX.0 is the lowest unlanded row.
- **Review 1 re-ran it** on the drafts as the coordinator's ruling 1 for FIX.0 has them, with the same result.
- The copy was deleted after the run.

## 8. The size

Earlier prices: a case about 25 to 35 lines, a helper about 15. Then 2.1 times and 2.8 times.

| file | deliverable | earlier | 2.1× | 2.8× |
|---|---|---|---|---|
| `tooling/lib/git.mjs` | 1: constants and buffer name 5, list and batch-check 14, batching 14, batch reads and framing check 16, doc comments 6; the no-fetch guard 11 | 66 | 139 | 185 |
| `tooling/sweeps/secrets.mjs` | 2: loop 5, option 2, comments 2 | 9 | 19 | 25 |
| `tooling/test/secrets.test.mjs` | 3: fixture and expected list 14, C1 32, C2 22, C3 47, C4 7, C5 15 | 137 | 288 | 384 |
| `tooling/test/repo.mjs` | 3: `GIT_CONFIG_SYSTEM` 1 | 1 | 2 | 3 |
| (records) | 4 mutants by hand, 5 other reads, 7 D-T4-1's note | 0 | 0 | 0 |
| **total** | | **213** | **447** | **596** |

The by-file rows round to 448 at 2.1× and 597 at 2.8×; the totals are 213 × 2.1 = 447.3 and 213 × 2.8 = 596.4. Point 4 of ruling 1 adds 24 (the guard 10; C3's precondition, term list and two more runs 14), about 67 at 2.8×. Review 2 adds 25 (the guard's `ENV` line 1; C3's two more runs 9; C5 15), about 70 at 2.8×.

- **The checkpoint:** deliverable 1's read, deliverable 2, the fixture, C1 and C2 = 132 earlier (about 277 at 2.1×, about 370 at 2.8×). The stop-past figure is 1,750 × 132 / 213 = about 1,085.
- **The rest:** the no-fetch guard, C3, C4, C5, `repo.mjs` and the mutants = 81 earlier (about 227 at 2.8×).
- **Against the budget:** at 2.8× the whole is about 596, under both the 1,000 budget and the 1,750 read. The checkpoint is 62% of the whole, so its stop-past figure sits far above anything the ticket can reach; it is a measurement point, not a likely stop.
- **Calibration.** The chain notes keep 2.8× for code inserts. This is a small tooling change with no composed cases, so 2.8× likely overprices it; the landed ratio will tell.

## 9. Points for the coordinator

1. **ADR-031** (the coordinator's ruling 1 for FIX.0, point 2): FIX.0 records no ADR, as T34a did, and ADR-031 stays true as written and gains no line.
2. **The failure's wording** (§ 1). The CLI printed an `error:` line, not `setup error (no pass)`; both exit 2. The drafted lines say "exited 2 with no finding".
3. **Reachable, not all, objects** (§ 1). n is 12,661 reachable blobs; `--batch-all-objects` gives 12,841.
4. **The D-T4-1 note at the insert** (`ledger-lines.md` § 7), taken by ruling 1 for FIX.0, point 3.
5. **`repo.mjs`' shared `ISOLATED` gains `GIT_CONFIG_SYSTEM`** (§ 2.7). It is one line, harmless, and touches every tooling test's fixture git. Drop it if you would rather leave the helper alone: `GIT_CONFIG_NOSYSTEM` already covers the system file.
6. **The host's git** is 2.39.3, which ignores `GIT_NO_LAZY_FETCH` (ruling 1, point 4). `call` refuses a repository with a promisor remote before any git read (§ 2.10), and C3 runs on the host's git and must pass; its fallback covers only a clone the host's git cannot make, never a fetch.
7. **Price.** 2.8× on a small tooling ticket likely overprices it, and the checkpoint's stop-past (about 1,085) is unreachable.
