# FIX.0 — The secret sweep's history read, bounded

- **Sequence:** 95n of 148 (fix 0) · **Phase:** 1a · platform · **Kind:** ticket
- **Tag:** tooling fix
- **base_branch:** current checkout
- **Depends on:** T4, T94n.6
- **Run:** `implement-spec spec=docs/tickets/095n_FIX.0__secret-sweep-history-read.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (the records not counted, as in § Notes' estimate; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.0 is a tooling insert at chain row 95n, directly after T94n.6 and before T94n.6a (planned) and T95. It is not one of T94's run-time inserts: the coordinator routed it after T94n.6's landing, under the operator's delegation of 2026-12-08, in the form of DOC.0. It fixes T4's build secret scan (ADR-031), whose history read has outgrown a single git call. It changes how the history is read, never what is read or reported.

**What happened** (measured at T94n.6's close, be20d9a3):
- `historyBlobs` (`tooling/lib/git.mjs:159–186`) reads every object reachable from any ref in one `cat-file --batch` call, through `call` (:9–20), whose buffer is 1 GiB (:13).
- The reachable objects are 12,661 blobs (1,058,930,031 bytes), 7,492 trees (12,952,769 bytes) and 1,031 commits (836,893 bytes). With each object's header and separator, that one call prints 1,073,823,118 bytes, which is 81,294 past 1,073,741,824.
  - Node stops the child with ENOBUFS, and `run` returns status −1 (`tooling/lib/common.mjs:87–90`), so `call` throws.
  - The CLI then exits 2 with an `error:` line and no finding (`runCli`, `common.mjs:44–51`).
- LV-11's `scope-107.secret-scan` (`tooling/lv11/registry.mjs:115–121`) runs the same scan over the repository (`tooling/lv11/run.mjs:63–96`), so every later LV-11 run records it `error` (:113–116).
  - T94n.6's worker had run LV-11 on its change commit, and scope-107 passed there, just before its close commit crossed the limit.
- The large blobs are the spec program's history. `docs/planning/registers/findings.csv` has eleven revisions over 10 MB, the largest 25,728,138 bytes, and the X1 design witnesses run up to 21 MB. Every landed ticket adds a little.
- **The interim.** The coordinator's push step for T94n.6 ran a copy of the tip's `tooling/` whose history read is chunked, with nothing else changed. It was clean over 12,661 history blobs. That copy is the coordinator's alone, and it retires when this ticket lands.

**What this ticket does.**
- **Reads the history in batches bounded by bytes** (deliverable 1). It lists the blobs with their sizes first, then reads them in batches of at most 64 MiB of output, a sixteenth of the buffer, however long the history grows.
- **Scans batch by batch** (deliverable 2). The scan holds about one batch, not the whole history.
- **Keeps the result.** The same findings in the same order, the same `blobs` count, the same commit messages and refs, the missing-object refusal unfetched (deliverable 1's no-fetch guard: every git read in `git.mjs` first refuses a repository with a promisor remote), and the `--staged` mode, CLI lines and exit codes as landed.
- **Sizes the other git reads** (deliverable 5): none is near its buffer, and each stays as landed.

## Load (read these — do not re-read others)

- **This insert's drafter START** (a gitignored work file in the main checkout, /Users/stevenvitali/Heniochos): `docs/planning/work/_coordinator/2026-12-08-FIX.0-drafter-start.txt`, SHA256 `ec0151f620cb05b7f922829f5f1cc06bf693b5af2c7b6dbbe28cda0120607cfe`. It holds the measurement, the routing, the scope and the prices.
- **The drafter's notes:** `docs/planning/work/BUILD/inserts/FIX.0/notes.md` (gitignored): each design choice's evidence, each other read's size, and the size by file.
- **The ADRs** (committed): ADR-031 (the build secret scan; its text stays true as written, and this ticket adds no line to it), ADR-032 (the sweeps' commands and exit codes), ADR-002 (tooling outside the package graph and the census).
- **T4's contract** (committed): `docs/tickets/005_T4__confidentiality-and-secrets-checks.md`, deliverable 5 and AC6.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin): REQ-SCOPE-107 (:4790) and its Appendix A row (:7030).
- **Manifest:** `00_MANIFEST.md`: `§ Cross-cutting invariants`, `§ Operating rules`, and `§ Plan extensions` (this insert's line, T65a's and DOC.0's).
- **The style guide:** `docs/contributing/style.md` (AC7).
- **Code** (cited at be20d9a3, T94n.6's close; the worker re-confirms each anchor at the tree it starts from, which the insert commit leaves unchanged under `tooling/`):
  - **`tooling/lib/git.mjs`:** `ENV` (:7), `call` (:9–20, its buffer :13), `git` (:21), `candidatePaths` (:43–45), `commits` (:62–74), `refNames` (:77–78), `tagMessages` (:81–91), `stagedAdditions` (:130–150), `mergeResolution` (:153–157), `historyBlobs` (:159–186).
  - **`tooling/lib/common.mjs`:** `runCli` (:44–51), `run` (:87–90).
  - **`tooling/sweeps/secrets.mjs`:** the surfaces comment (:9–10), the exit codes (:15), `scanSecrets`' options (:55–61), the refs and history block (:141–154), `secretScanCheck` (:164–169), the CLI (:171–190) with its report line (:186–188).
  - **`tooling/sweeps/confidentiality.mjs`:** `sweepRepository`'s git reads (:117, :136–172).
  - **`tooling/sweeps/overlap.mjs`:** `scanTracked`'s `ls-files` (:187).
  - **`tooling/lv11/registry.mjs`** (:115–121) and **`tooling/lv11/run.mjs`** (:63–118).
  - **Tests:** `tooling/test/secrets.test.mjs` (all eight cases, :38–187: the history case :62–79, the details :113–118, the missing-object case :169–178); `tooling/test/repo.mjs` (`ISOLATED` :10–17, `childEnv` :19–24, `gitIn` :26–34, `repo` :37–47, `cli` :50–56); `tooling/test/helpers.mjs` (`tempDir` :15–19).
- **`DEFERRALS.md` rows** (each in full, at the tree the worker starts from): D-T4-1. For the boundary only: D-T4-3.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout; a living file, so it takes no pin): the sections for T4 ("Checks every ticket must pass") and T94n.6 (its second finding).

## In scope — deliverables

1. **The history read, bounded by bytes** (`tooling/lib/git.mjs`; ADR-031's history surface; REQ-SCOPE-107 as a part).
   - **The shape.** `historyBlobs` (:159–186) becomes a generator, `historyBlobBatches(root, batchBytes)`. It yields one array of `{ sha, body }` per batch, with the blobs in `rev-list --objects --all` order, as today. The name is the worker's; the run ledger and the PR body record it. `secrets.mjs` is its only caller at be20d9a3.
   - **Its three steps:**
     1. **The list.** `rev-list --objects --all` as landed (:161–164), then one `cat-file --batch-check` over the same ids.
        - A `missing` line throws `history object missing` before any body is read. No read fetches it (the no-fetch guard below).
        - Only `blob` entries are kept, each with its size. Trees, commits and tags are no longer read whole; the landed call read 13.8 MB of them and dropped them.
     2. **The batches.** In list order, each blob counts what `cat-file --batch` prints for it: its header `<sha> blob <size>` and newline, its body, and the trailing newline.
        - A batch closes before the blob that would take its total past the bound.
        - A blob larger than the bound is read alone.
        - The last batch is always read. No batch is empty, and no `cat-file --batch` runs when no blob is listed.
     3. **The reads.** There is one `cat-file --batch` per batch, its input that batch's ids only, through `call` with `encoding: "buffer"` as landed.
        - The parse walks the batch's own list, not the output. Each header must be the expected id, `blob` and size; each body must lie whole within the output and be followed by a newline; and the output must end at the last blob's newline.
        - Anything else throws, including a `missing` line for an object pruned between the two calls. So a short, long or misaligned read is never scanned.
   - **The bound.** `HISTORY_BATCH_BYTES` is 64 MiB, a sixteenth of `call`'s buffer. It is exported, with the buffer as a named constant beside it; `call`'s value does not change.
     - At be20d9a3 the bound gives 17 batches, the largest printing 67,101,175 bytes. The largest reachable blob is 25,728,138 bytes, so none is read alone today.
     - **The second argument can only lower the bound.** It must be an integer from 1 to `HISTORY_BATCH_BYTES`, and it defaults to `HISTORY_BATCH_BYTES`. Any other value throws `RangeError` before any git call, so no caller can bring a call back toward the buffer (§ Notes, design point 3).
     - A single blob larger than the buffer itself still fails closed, as landed (exit 2). None exists, and the largest is about a fortieth of the buffer. It is noted, not handled.
   - **The doc comment** states the bound, the order, and the missing-object rule.
   - **The no-fetch guard** (the coordinator's ruling 1 for FIX.0, point 4). The host's git is 2.39.3, which has no `GIT_NO_LAZY_FETCH` (git 2.44 added it), so at be20d9a3 a read in a partial clone fetches each missing object from the promisor remote: the history read's `rev-list --objects --all`, `mergeResolution`'s `show --cc`, `stagedAdditions`' `diff --cached` and `cat-file` all did in review 1's `file://` clone. Only a promisor remote can fetch. git 2.39.3 makes one from `extensions.partialClone`, from a true `remote.<name>.promisor` or from any `remote.<name>.partialclonefilter`, in every config scope, where `<name>` may hold dots or be empty, and from `remote.promisor` or `remote.partialclonefilter` with no name (a remote named `""`). Review 2 saw each start a lazy fetch there, and a clone holding only `remote.origin.partialclonefilter` fetch 6 of 6 blobs. So `call` (:9–20) first runs `git config --get-regexp '^(extensions\.partialclone|remote\.(.*\.)?(promisor|partialclonefilter))$'` through `run`, with `ENV` and `cwd: root`, the same environment and directory as the call (no caller passes `env` or `cwd` in `opts`):
     - exit 1 (no such key) lets the call go on;
     - exit 0 throws before the call (`a promisor remote could fetch a missing object`), whatever the value, so a `promisor = false` line is refused too, failing closed;
     - any other status throws (`git config failed`).
     - `ENV` drops `GIT_CONFIG`, which `git config` alone reads, as its only config file: with `GIT_CONFIG=/dev/null`, review 1's probe exited 1 on git 2.39.3 and the read fetched every blob. No other git command reads it, so nothing else changes.
     - Every git read in `git.mjs` goes through `call`, the sweeps' own `git()` reads included, so none can fetch on any git version, and `ENV` keeps `GIT_NO_LAZY_FETCH` for git 2.44 and later. The check is stateless: one short `git config` before each call (at be20d9a3 about 165 in the confidentiality sweep, one per merge commit among them, and about 22 in the secret scan).
     - In a repository with no promisor remote, every read, mode, line and exit code is as landed, and a missing object still fails at its read (a pruned blob: `rev-list` exits 128). In one with a promisor remote, the repository modes of both sweeps (pre-push and `--staged`) exit 2 with an `error:` line and no finding, the confidentiality sweep's `--stdin` and `--pack` modes read no git and run as landed, and `topLevel` falls back to the directory it was given, as outside a checkout.
     - The header comment (`git.mjs:1–2`) says so.
2. **The scan, batch by batch** (`tooling/sweeps/secrets.mjs:141–154`).
   - **The loop.** `scanSecrets` iterates the batches. It scans each blob as today (`scan(b.body.toString("utf8"), \`blob:${b.sha}\`)`, :150) and adds each batch's length to `blobs`. It keeps no batch after scanning it (§ Notes, design point 2).
   - **One option, `historyBatchBytes`,** passed to the read; absent, the read uses its default.
     - It is the scan's test seam, beside the landed `history` and `contracts` options (:59–60).
     - The CLI (:173–179) and `secretScanCheck` (:164–169) never pass it. So no command line, environment variable or registry entry reaches it, and the read refuses any value above the default.
   - **Unchanged:**
     - the surfaces and their order;
     - the findings, each with its rule, code and location, in the same order;
     - `blobs`: every blob reachable from any ref;
     - the commit messages and refs (`hasRefs` :141, `commits` :144–146);
     - the `--staged` mode, which reads no history (`history = !staged`, :59);
     - the CLI's lines (:180–188) and exit codes (:189);
     - `secretScanCheck`'s details: the credentials only, as `secrets.test.mjs:113–118` holds them.
   - **The header comment** (:9–10) gains one clause: the history is read in batches bounded by bytes.
3. **The cases** (a new `describe` block in `tooling/test/secrets.test.mjs`, and one line in `tooling/test/repo.mjs`).
   - **The fixture** (a helper in the test file; its name is the worker's) is built with `repo()` and `gitIn()`:
     - at least 12 small blobs over three commits, one of them empty, some deleted in a later commit so that they live only in history;
     - one blob larger than the cases' bound;
     - a fake credential from `fakeCredential` (T3's convention, made at run time) in a file of the oldest commit only, deleted in the next.
     - No blob is over 16 KiB, and nothing approaches a gigabyte.
   - **The expected list** is computed by each case itself: `rev-list --objects --all`, piped to `cat-file --batch-check` through `run` with `childEnv()`, and filtered to `blob`, in order.
   - **C1 — every reachable blob, read in byte-bounded batches** (AC1). With an injected bound of a few KiB:
     - there are at least three batches;
     - each batch's printed bytes are within the bound, or the batch is the oversized blob alone, read whole;
     - the ids, joined in order, equal the expected list: the same count, the same order, and no id twice;
     - each body's git blob hash (SHA-1 of `blob <length>\0` and the body) equals its id, so each body is whole and is its own;
     - with no bound argument, the same fixture reads as one batch with the same ids.
   - **C2 — the last batch scanned, with the same result at every bound** (AC2).
     - The case first asserts its precondition: at the injected bound, the credential's blob is in the last batch and in no earlier one.
     - `scanSecrets({ root, env: {}, historyBatchBytes: <the bound> })` returns `status: "findings"`, exactly the finding `credential.<pattern id> blob:<sha>:<line>` for that blob, and `blobs` equal to the expected list's length.
     - The same call without `historyBatchBytes` returns an equal result (`toEqual`: the status, the findings in order, the credentials and `blobs`).
     - The CLI on the fixture (`cli("tooling/sweeps/secrets.mjs", ["--root", root])`) exits 1 and prints the finding's line and `(pre-push; <n> history blobs)`, with n the expected count.
   - **C3 — a missing object refused, unfetched, on the host's git** (AC3).
     - **The partial clone.** A source repository built from the fixture, with `uploadpack.allowFilter` set in its own config, is cloned with `--filter=blob:none --no-checkout` over `file://` into a second temporary directory. The source stays in place, so a lazy fetch would succeed if one were tried.
     - **Its precondition:** the clone's blob count (`cat-file --batch-all-objects --batch-check`, through `childEnv()`) is below the source's (0 on git 2.39.3).
     - With a dummy term list made at run time in its own temporary directory (`CONF_TERMS` and `CONF_TERMS_FLOOR`, as `confidentiality.test.mjs` makes them), the secrets CLI, the secrets CLI with `--staged`, and the confidentiality CLI, each with `--root` the clone, exit 2, print `error: Error at `, and print no finding line.
     - Then the secrets CLI runs twice more on the clone, each exiting 2 with an `error:` line and no finding: once with `GIT_CONFIG: "/dev/null"` in its environment, and once after `config --unset remote.origin.promisor` in the clone (through `gitIn`), which leaves `remote.origin.partialclonefilter` its only promisor key.
     - After the five runs the clone's blob count still equals its precondition count, so nothing was fetched.
     - The landed pruned-blob case (`secrets.test.mjs:169–178`) passes unchanged.
     - **The only fallback:** if the host's git cannot make the clone (the clone fails, or the precondition fails), the worker records why in the run ledger and the PR, as a deviation, and the pruned-blob case stands alone. A run that fetches is a failure, never the fallback.
   - **C4 — the bound only lowers** (AC1).
     - Reading the fixture with `HISTORY_BATCH_BYTES + 1`, `0` or `1.5` throws `RangeError`.
     - `HISTORY_BATCH_BYTES` is at most a quarter of the buffer constant.
   - **C5 — the batch framing, on crafted output** (AC1). The batch parse is its own function, exported from `git.mjs` for this case alone (its name is the worker's). It takes a batch's list of ids and sizes and the output buffer, and runs no git.
     - An exact output holding an empty blob and a blob whose body is itself a header line returns every body whole, in order.
     - It throws for the output cut one byte short, one byte past the last newline, a body's trailing newline replaced by another byte, a `<id> missing` line, a header whose size is not the list's, and an empty output for a listed blob.
   - **`repo.mjs`.** `GIT_CONFIG_SYSTEM: "/dev/null"` joins `ISOLATED` (:10–17), beside `GIT_CONFIG_NOSYSTEM`. Every fixture git command then has both its global and its system file pointed away from the real home.
   - **The eight landed cases** (:38–187) pass unchanged.
4. **The mutants.** Each is applied by hand to `git.mjs`, alone, and run against its named case, then reverted; none is committed. The run ledger and the PR body record each mutant's diff and the failing case's output line.
   - **M1, the last batch dropped** (the trailing batch never read): fails C1 (the ids) and C2 (its precondition, or else the finding).
   - **M2, the bound ignored** (every blob in one batch, so one call): fails C1 (three batches).
   - **M3, a blob read twice** (each batch after the first starting at the previous batch's last blob): fails C1 (no id twice, and the count) and C2 (`blobs`).
   - **M4, the no-fetch guard skipped** (`call` without its `git config` check): on the host's git the history read fetches every blob of the clone, so the secrets CLI exits 1 with the credential's finding and the clone gains blobs; it fails C3. The run ledger records `git --version` beside it.
   - **M5, the probe's pattern narrowed to review 1's** (`'^(extensions\.partialclone|remote\..+\.promisor)$'`): C3's filter-only run fetches every blob and exits 1 with the credential's finding; it fails C3.
   - **M6, `GIT_CONFIG` kept in `ENV`:** C3's `GIT_CONFIG` run fetches every blob and exits 1 with the credential's finding; it fails C3.
   - **M7, the framing loosened to the landed loop's** (bodies clipped by `subarray`, no end check): fails C5.
5. **The other git reads, sized and left as landed** (AC6). Each is one call whose output grows with the history or the tree, or is fixed. None is within a factor of 4 of its buffer (256 MiB), so each stays as landed.

   | read | where | output at be20d9a3 | verdict |
   |---|---|---|---|
   | `rev-list --objects --all` | the read's list (`git.mjs:161`) | 1,495,582 bytes (21,184 lines) | stays |
   | `cat-file --batch-check` (new) | the read's list | 1,082,241 bytes | one call; about 51 bytes per object |
   | `log --all -z --format=%H %P%n%B` | `commits` (:62–74), both sweeps | at most about 0.97 MB (1,031 commits; bounded by their objects' 836,893 bytes plus each record's ids and separators) | stays |
   | `for-each-ref --format=%(refname)` | `refNames` (:77–78), the confidentiality sweep | about 330 refs, some 16 KB | stays |
   | `for-each-ref … refs/tags`, then `cat-file tag` per annotated tag | `tagMessages` (:81–91) | one tag object per call | stays |
   | `show --cc` per merge commit | `mergeResolution` (:153–157; confidentiality :143) | one merge's own resolution per call: the number of calls grows, not any one's output | stays |
   | `log --all -1 --format=%H -- local-only-docs` | confidentiality :160 | at most 41 bytes | stays |
   | `ls-files -z --cached --others --exclude-standard`; `ls-files -z --cached` | `candidatePaths` (:43–45); overlap :187 | about 267 KB (5,414 tracked paths); grows with the tree, not the history | stays |
   | `diff --cached …` | `stagedAdditions` (:130–150) | the staged change only | stays |
   | `for-each-ref --count=1`; `rev-parse --show-toplevel`; `ls-files -- local-only-docs` | both sweeps | fixed | stays |

   The worker re-measures the first three rows at the tree it starts from, read-only, and records each in the run ledger. A read within a factor of 4 of its buffer is a stop.
6. **Host safety.**
   - No network. The partial clone is over `file://`, between two temporary directories.
   - Per-test temporary roots (`tempDir`). Every git command a case runs itself goes through `gitIn` or `childEnv`, with `GIT_CONFIG_GLOBAL` and `GIT_CONFIG_SYSTEM` at `/dev/null` and `GIT_CONFIG_NOSYSTEM` set.
   - The code under test runs git with the test process's environment plus `GIT_NO_LAZY_FETCH`, as the landed cases do, and only reads.
   - No case passes the real repository as `root`, and no case writes outside its temporary roots.
   - The real-repository runs (AC5) are read-only: the sweep CLI, LV-11, and the `rev-list` and `cat-file --batch-check` measurements.
   - Fake credentials only, made at run time; no key, secret or credential in a body or a log.
7. **The records.**
   - **No ADR** (§ Notes, design point 5): ADR-031 gains no line, and the decision is recorded in this contract, the run ledger and the PR body.
   - **D-T4-1** takes a dated note at the close, with no flip: scope-107 passes on the real repository again, over n history blobs. The legs stay T106's and T121's.
   - No row is opened (§ Notes).
   - The run ledger and the PR record the other reads' sizes, the mutants, and the real-repository run with its count and its time.

## Out of scope

- **Anything the scan reads or reports:** its surfaces, T3's pattern set (ADR-027), the record rule, the findings' form (SD-173), the CLI's lines and exit codes, and LV-11's details for scope-107.
- **The other sweeps:** the confidentiality sweep, the overlap scan, and the digest and hosted-CI checks. Deliverable 5 sizes their reads and changes none of their code; deliverable 1's no-fetch guard covers their git reads. The git reads outside `git.mjs`, at `tooling/api/semver.mjs:401` and :406 and `tooling/scan/rules.mjs:209`, belong to no sweep and stay as landed, unguarded.
- **An incremental scan**, from a recorded clean point: it would change ADR-031's surfaces. It is recorded for REC.2 (§ Notes).
- **A blob larger than the buffer:** it fails closed as landed.
- **A path holding a newline:** `rev-list --objects` prints a name only up to its first newline (review 1 saw this on git 2.39.3), so the id line stays whole and the blob is read, as landed.
- **The coordinator's interim copy:** never committed; it retires at this ticket's landing.
- **The LV-11 legs** (D-T4-1; T106 and T121) and **operating rule 1's wording** (D-T4-3).
- **Product code:** nothing under `packages/` or `examples/`, no census entry, and no change to `sdk`'s `TESTS` list.

## Acceptance criteria

- [ ] AC1 — The bounded read (deliverable 1).
  - C1 passes: at least three batches at the injected bound, each within it or one oversized blob alone, read whole; the ids equal `cat-file --batch-check`'s blob list, in order, with no id twice; each body hashes to its id; with no bound argument, one batch with the same ids.
  - C4 passes: a bound above `HISTORY_BATCH_BYTES`, or not a positive integer, throws `RangeError`, and the default is at most a quarter of the buffer.
  - C5 passes: the batch parse returns an exact output's bodies whole, an empty blob's included, and throws on a short, long or misaligned output.
  - M2 fails C1, and M1 and M3 fail it too; M7 fails C5.

  *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The scan batch by batch, its result unchanged (deliverable 2).
  - C2 passes: the credential in a last-batch blob only is found by `scanSecrets` at the injected bound; the result equals the default bound's; `blobs` equals the blob list's length; and the CLI prints the finding and the count, exit 1.
  - M1 and M3 fail C2.
  - The eight landed cases of `secrets.test.mjs` pass unchanged, the history case (:62–79), the details (:113–118) and the `--staged` exit (:166) among them.

  *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A missing object refused, unfetched, on the host's git (deliverable 1's no-fetch guard).
  - C3 passes on the host's git: the partial clone's five runs (pre-push, `--staged`, the confidentiality sweep, pre-push with `GIT_CONFIG` set, and pre-push with only `remote.origin.partialclonefilter` left) each exit 2 with an `error:` line and no finding, and the clone gains no blob.
  - The landed pruned-blob case passes unchanged.
  - M4, M5 and M6 each fail C3.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The mutants (deliverable 4): M1 to M7 each fail their named cases, M4 to M6 on the host's git with its `git --version` recorded. The run ledger and the PR body record each diff and its failing output; none is committed. *(agentic · layer: engineered)*
- [ ] AC5 — The real repository, at the worker's gate.
  - `pnpm lv11` records `scope-107.secret-scan` `pass`.
  - The pre-push sweep (`node --env-file=/Users/stevenvitali/Heniochos/.env tooling/sweeps/secrets.mjs`, a sweep process) prints `secrets: clean (pre-push; <n> history blobs)`. Here n equals the blob count of `rev-list --objects --all` piped to `cat-file --batch-check` in the worktree, measured directly before or after it, with no commit between.
  - Its wall time (`/usr/bin/time -p`) is recorded in the run ledger and the PR, against § Notes' expectation.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The other reads (deliverable 5): each row of the table is named in the run ledger with its verdict, and the first three are re-measured at the start tree; none is changed. *(agentic · layer: engineered)*
- [ ] AC7 — The gate passes on the final tree, in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines, with `pnpm test:tooling`;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on `scope-104.overlap-scan` (`corpus-not-supplied`, expected in a build context), with `scope-107.secret-scan` passing (AC5);
  - `pnpm api` with no drift, and `pnpm semver` moving no package: `tooling/lib`, `tooling/sweeps` and `tooling/test` belong to no workspace package (ADR-002), so no report, version or range moves. `pnpm-lock.yaml` is unchanged;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged --json <scratch>` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The records (deliverable 7).
  - ADR-031 is unchanged, and no ADR is added.
  - D-T4-1 carries its dated note, with no flip.
  - No row is opened.
  - The run ledger records the other reads, the mutants, and the real-repository run.

  *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This id stays indexed to T4 in the manifest's generated index (role `a-ac`). FIX.0 stamps it as a part, naming what it holds: the build secret scan's history surface, read in batches bounded by bytes and scanned batch by batch, with the same result. T4 met the id at fixture layer (ADR-031), and its LV-11 leg stays D-T4-1's.

REQ-SCOPE-107

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **confidentiality:** the term list, `local-only-docs/` and `.env` are never opened. The sweeps and LV-11 read them only as the sweep processes (project rule 1).
- **secrets:** fake credentials only, made at run time by T3's convention. The scan's report still names each credential with `provided: yes|no` only.
- **live-first acceptance:** no LV cell is claimed from these cases; D-T4-1's legs stay T106's and T121's.
- **out of scope:** the confidentiality sweep never becomes a hosted-CI job, and this ticket adds no workflow.
- **library of parts:** `tooling` stays outside the package graph and the census (ADR-002). No package moves.
- **precedence and the settled-wording table.**
- The **public-API conventions** (T2) and the **graph rules** (T8): no public surface changes.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The design points, as chosen** (`notes.md` gives the evidence).
  1. **A batch bound by bytes, from each object's size** (deliverable 1).
     - `cat-file --batch-check` gives every size before any body is read. So each call's output is known before it is made, and the bound holds however large the history grows.
     - **Forms rejected:**
       - a fixed number of objects per batch: one batch of large blobs could still approach the buffer, so a count bounds nothing;
       - one long-lived `cat-file --batch` child read as a stream: memory stays bounded and there is one spawn, but it puts an asynchronous reader and a streaming parser in a synchronous module, which 17 calls do not need;
       - raising `call`'s buffer: it postpones the failure and raises the peak with the history;
       - reading only the blobs in one call: that prints 1,059,594,651 bytes at be20d9a3, within 1.3% of the buffer, and postpones the failure by days.
  2. **Scanning batch by batch** (deliverable 2).
     - **The peak memory.** The scan holds one batch at a time. That is at most 64 MiB of output, or one larger blob alone, and up to about twice that while `spawnSync` joins its chunks. Add the decoded text of the blob being scanned (at most twice its bytes; the largest reachable blob is 25,728,138) and the blob list (12,661 ids and sizes at be20d9a3, about 1 MB). That is about 200 to 250 MiB at worst, whatever the history's size.
     - **The alternative, holding every body,** keeps the history's whole output alive: 1.06 GB of buffers at be20d9a3, growing with every ticket.
     - **Why nothing needs them all at once.** Each blob's findings depend only on its own body. `report`'s dedupe key is the code, path and line (`secrets.mjs:82–88`), and each blob's path is its own id. The batches keep the list's order, so the findings come in the same order.
  3. **The injection** (deliverables 1 and 2). The bound reaches a case through an argument that can only lower it, and through one `scanSecrets` option.
     - It is not a public option a caller could misuse. `tooling/lib/git.mjs` is tooling-internal: not a package, with no API report. A value above the default throws, so the only effect a caller can have is more calls, never a call nearer the buffer.
     - **Why the scan takes it as an option:** the scan's landed test seams are its options (`history` and `contracts`, :59–60). The result is the same at every bound, which is what C2 proves. The CLI and LV-11's check never pass it.
     - **Forms rejected:** an environment variable, which any caller's environment could set; a mutable exported setting; and `vi.mock` of `git.mjs`, which no tooling test uses.
  4. **The evidence on the real repository** (AC5).
     - The CLI's report line carries the count, `(pre-push; <n> history blobs)`, and LV-11 records the check `pass`.
     - **Rejected:** adding `blobs` to scope-107's LV-11 details. It would change the check-result record's details and the landed assertion at `secrets.test.mjs:113–118`, and the CLI already carries the count.
     - **The expected time.** The bodies scanned are the same as the landed scan's, plus about 18 git calls in place of one. So scope-107 should take about as long as it did on T94n.6's change commit, inside that gate's whole LV-11 run of about 6.6 minutes (04:28:20Z to 04:34:56Z). The pre-push CLI is expected at about one to three minutes over be20d9a3's 1.06 GB. The worker records the measured time; over 10 minutes is reported to the coordinator in the run ledger and the PR, and is not a stop.
  5. **No ADR.** ADR-031 (T4) owns the build secret scan (SD-009). Its decision names the history surface ("every blob reachable from a ref", a missing object never fetched and failing closed) and never a single call, so every line of it stays true, and with the no-fetch guard its "Lazy fetching is off" holds on git 2.39.3 too. FIX.0 records no ADR, as T34a did, and ADR-031 gains no line: `check-history.sh` lets a landed ADR gain only a `Superseded by` line (BM-ADR-01). The decision is recorded in this contract, the run ledger, the PR body and the read's doc comment, and in the chain notes at the close.
  6. **The no-fetch guard** (deliverable 1). Only a promisor remote can fetch a missing object: `extensions.partialClone`, a true `remote.<name>.promisor` or any `remote.<name>.partialclonefilter`, in any config scope, with `<name>` holding dots, empty or absent (review 2, on git 2.39.3). git 2.39.3 has neither `GIT_NO_LAZY_FETCH` nor `--no-lazy-fetch`, so refusing such a repository, re-checked before every call, is the one form that covers every read, each `show --cc` and `diff --cached` included. `ENV` drops `GIT_CONFIG`, which would point the probe alone at another file.
     - **Rejected:** a `rev-list --objects --all --missing=print` pass first. It never fetches, but it proves completeness only at its moment, covers no read made before it, and adds a whole-history walk to the confidentiality sweep and to `--staged`. Also rejected: an empty `GIT_ALLOW_PROTOCOL`, under which the fetch still starts and fails only at its transport.
     - **Its cost:** a partial clone holding every object is refused too, failing closed. The build's repository has no promisor remote, as AC5's pass shows.
- **The rows.**
  - **D-T4-1** (kind V; the LV-11 CI legs of REQ-SCOPE-102, -103, -107 and REQ-ARCH-1504) takes the worker's dated note at the close, naming the helper and the bound: scope-107 passes on the real repository over n history blobs. The coordinator's note at the insert records the failure. A note, no flip.
  - **No row is opened.** Every behaviour has a case, and nothing is deferred. A single blob larger than the buffer fails closed and is not an obligation. The incremental scan is REC.2's reading, not an owed deliverable.
- **The requirement index** (form A, as T94a to T94n.6 use it). `00_MANIFEST.md`'s index is generated, and it keeps REQ-SCOPE-107 at T4. This ticket lists the id, so the validator's one `reqindex` warning falls on this file, and the coordinator records it in the accepted-warnings list.
- **The ids this ticket binds but does not stamp:** REQ-SCOPE-103 (T4's): the confidentiality sweep's reads are sized in deliverable 5 and left unchanged.
- **For REC.2:** FIX.0 is spec-implied under REQ-SCOPE-107 ("a secret-pattern scan runs locally and in CI"), an implementation detail. The full history read every push and every LV-11 run costs time that grows with the history. A scan from a recorded clean point would change ADR-031's surfaces, and that is REC.2's reading, not this ticket's.
- **Anchors to re-confirm at build time:**
  - the code lines in § Load, at the start tree;
  - that `historyBlobs` has no caller but `secrets.mjs` (`git grep historyBlobs`);
  - spec :4790 and :7030.
- **Hints from earlier gates** (not requirements):
  - **Vitest.** A vitest called directly needs `--testTimeout=120000 --hookTimeout=120000` (chain notes, T94e).
  - **Commands.** Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx`, a package-manager exec, `cd` in an env script, `..` in a redirect target, or a redirect into `/tmp`. Give every validator run `--json` into scratch (chain notes, T69, T89, T94g and T94g.1).
  - **Disk.** A final gate wants at least about 12 GiB free (chain notes, T61).
  - **The real-repository runs** read about 1.06 GB of history each. Run them once at the gate, not in a loop.
- **Size** (a case about 25 to 35 lines, a helper about 15; at the earlier prices, at 2.1 times and at 2.8 times, the rate the chain notes keep for code inserts).

  | deliverable | earlier prices | at 2.1 times | at 2.8 times |
  |---|---|---|---|
  | 1, the read (`git.mjs`): the two constants and the buffer's name 5, the list with `batch-check` and the missing throw 14, the batching 14, the batch reads with the framing check 16, the doc comments 6 | about 55 | about 116 | about 154 |
  | 1, the no-fetch guard (`git.mjs`): the check and its call 8, `ENV` without `GIT_CONFIG` 1, the header comment 2 | about 11 | about 23 | about 31 |
  | 2, the scan (`secrets.mjs`): the loop 5, the option 2, the comments 2 | about 9 | about 19 | about 25 |
  | 3a, the fixture and the expected list 14 | about 14 | about 29 | about 39 |
  | 3b, C1 32 and C2 22 | about 54 | about 113 | about 151 |
  | 3c, C3 47, C4 7, C5 15, `repo.mjs`' line 1 | about 70 | about 147 | about 196 |
  | 4, the mutants (by hand, none committed) and 5, the other reads (records only) | 0 | 0 | 0 |
  | **FIX.0** | **about 213** | **about 447** | **about 596** |

  The totals are the earlier-price total times each rate; the rounded rows sum to 447 at 2.1 times and 596 at 2.8 times. Point 4 of the coordinator's ruling 1 adds about 24 at the earlier prices (the guard 10; C3's precondition, term list and two more runs 14), about 67 at 2.8 times. Review 2 adds about 25 (the guard's `ENV` line 1; C3's two more runs 9; C5 15), about 70 at 2.8 times.

  - **By file,** at the earlier prices, 2.1 times and 2.8 times:
    - `tooling/lib/git.mjs`: 66, 139 and 185;
    - `tooling/sweeps/secrets.mjs`: 9, 19 and 25;
    - `tooling/test/secrets.test.mjs`: 137, 288 and 384;
    - `tooling/test/repo.mjs`: 1, 2 and 3.
  - Every figure is under the read budget of 1,750, and the 2.8-times total is under the budget of 1,000.
- **The worker's checkpoint.**
  - **What comes first:** the read and the scan with their cases. That is deliverable 1's read, deliverable 2, the fixture, C1 and C2: 55 + 9 + 14 + 54, about 132 at the earlier prices, about 370 at 2.8 times. It is green alone. Then the worker measures.
  - **The rest** is about 81 at the earlier prices: the no-fetch guard, C3, C4, C5 and `repo.mjs`' line, then the mutants by hand.
  - **The stop-past figure.** If the count is above about 1,085, the rest, run at the rate the work so far ran, would take the whole past the read budget. Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-deliverable breakdown. Here 1,085 is 1,750 × 132 / 213.
  - **There is no planned cut.**
- **Why this is an insert.** From T94n.6's close, the build's own secret sweep cannot read the history, so every push and every LV-11 run fails scope-107 at its read, and later gates would carry an expected red that hides a real failure. The fix is T4's code, small, and depends on no later ticket, so it lands next, before T94n.6a and T95.
- **Reviews.** Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
