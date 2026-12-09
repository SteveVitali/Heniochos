# FIX.2 — The handle's opens and git's config

- **Spec:** `docs/tickets/095n_FIX.2__handle-opens-and-git-config.md` (SHA256 `00702d6d4b86ad2afa99ef00c2853a61a88da05a1ffdda09c7dd7253eb3c99ad`).
- **Branch:** `stevenvitali/heniochos-spec1-fix-2`, base `stevenvitali/heniochos-spec1-fix-1` at `bce0d5be` (FIX.2's insert, on FIX.1's close b147a4ab). PR stacked (opened by the coordinator at landing).
- **Commits:**
  - the change, `b0e796d0eab8a4c1abd2f8f7ec0476c0847f9eba` (`fix(authority,sandbox,instructions): FIX.2, handle opens and git config`);
  - then the close (`docs(build): close FIX.2`): the run ledger, this body, DEFERRALS, BUILD_INDEX and LEDGER.
- **ADR:** ADR-361 (`authority`, `sandbox`, `instructions`, and `tooling`'s no-Harness-store gate).
- **A security fix** the coordinator routed from FIX.1's rows D-FIX.1-3 to D-FIX.1-5 (rulings 5 and 6 for FIX.1; ruling 1 for FIX.2). No `@heniochos` package has been published, so the fix lands at the pre-release versions below; `SECURITY.md`'s advisory practice is for published versions. This body names the defect in general terms; the contract states the mechanism (ruling 1 for FIX.2, point 3).
- **Requirement ids:**
  - **Stamped as parts** (each stays indexed to its owner): **REQ-SEC-100** (T61's; the handle's host-side reads and writes act only at the path the decision read, so a link the box makes never carries one outside the workspace and its preset), **REQ-SEC-104** (T61's; the protected paths' host-side write denial holding against a parent directory swapped for a link after the decision), **REQ-SEC-211** (T30's; the floor's `git` rule denying a push or a history rewrite through an alias from every command-line and environment source, and through a program a config value names), **REQ-SEC-214** (T29's; the floor matching literal words extracted from config values, as from opaque scripts; forbid rules' reading and the parser version unchanged), **REQ-SEC-500** (T46's; the macOS handle's read, write, list and snapshot acting link-free on regular files, and answering a moved pre-image as the seam's other implementation does), **REQ-KRN-428** (T69's; a write whose file moved between the tools' read and the handle's write refused as a precondition failure on the real backend) and **REQ-KRN-703** (T53's; `instructions`' port refusing, on darwin, a read through a directory swapped for a link after its listing).
  - **Read only:** REQ-SEC-213 (the exec grammar), REQ-SEC-203 (the recomputation, through `DECIDE_VERSION`'s move), REQ-KRN-427 (the built-in tools over the `ExecHandle`) and REQ-KRN-702 (scope selection).

## Summary

- **The floor reads an alias from every command-line and environment source** (`authority`, `src/floor.ts`): `-c` and `--config-env` in either form, `GIT_CONFIG_KEY_<n>` and `GIT_CONFIG_PARAMETERS`, and denies it under the first active of `floor/git-push` and `floor/history-rewrite`.
- **It reads values and later `git` words as scripts:** each assignment's value, each word after a `git` word (whole and past its first `=`), every `ext::` text with git's `%` escapes, and a value's `!` snippet, in turn to the literal depth limit, failing closed `limit` past it. Config read from a file, programs found on a path, and hooks stay the sandbox's.
- **`DECIDE_VERSION`** moves to `heniochos/authority-decide@4` (`src/point.ts`).
- **The macOS handle's opens are link-free and non-blocking** (`sandbox`, `src/macos/backend.ts`): every open takes darwin's `O_NOFOLLOW_ANY` with `O_NONBLOCK` and acts only on a regular file; `writeFile` with `expectPre` reads the pre-image through its own descriptor (one `O_RDWR` open, positional reads, `ftruncate`, positional writes) and answers a moved pre-image `pre_image_mismatch`; `list` and `snapshot` walk link-free through one private generator.
- **`instructions`' Node file port** reads with darwin's `O_NOFOLLOW_ANY` and, on every platform, `O_NONBLOCK` (`src/files.ts`), through two opens chosen by platform.
- **The no-Harness-store gate** (`tooling/graph/harness-store.mjs`) reads an underscored `O_` name, as `O_NOFOLLOW_ANY`, by its name like any other; the write flags fail as before (worker ruling 2).

## The rulings

Each is a gitignored work file in `docs/planning/work/_coordinator/`, re-hashed at the start and again before the ADR, each equal to its pin: rulings 1 to 5 for FIX.2 (`0cab5cb9…5219`, `4bbb418e…0bf2`, `7f69f742…0591`, `4d92ca55…7e69`, `d789591f…866f`), rulings 5 and 6 for FIX.1 (`702ae1b9…097b`, `b893c752…6abc`) **worker ruling 1 for FIX.2** (`2026-12-08-FIX.2-worker-ruling-1.txt`, `fad84e9c05f5632a14d3caf7003a6b0e0dc8f15aed39527de8e1c7f0ea5151e1`) and **worker ruling 2 for FIX.2** (`2026-12-08-FIX.2-worker-ruling-2.txt`, `fe514ffd54e0204c025298bb43276efe900c29a79a1d85a6a5efc5dfa3258546`); § Deviations. ADR-361's Context names each with its full SHA256. The contract's ledger lines (`BUILD/inserts/FIX.2/final/ledger-lines.md`, `e72dd61e…2b92286`) give the close's DEFERRALS text, with the worker ruling's two replacements.

## Deviations

- **AC9's write leg, by worker ruling 1 for FIX.2.** The contract has the model's `write` of `d/new.txt` through the box's link pair settle as the tool error `sandbox_refused` naming `entry_unreachable`. On the landed composition the tools' `write` reads the file's pre-image through the handle before it dispatches (`sdk`'s `builtinPrecondition` over `tools`' `prepareMutation`), the handle refuses that read `entry_unreachable`, and the effect settles `abandoned` `cancelled`, never sent (ADR-342 decision 1's refused read, marked there for REC.2). No `write` or `edit` reaches the handle's `writeFile` through the pair. The case asserts that form and the model's answer `{"kind":"abandoned","reason":"cancelled","tool":"write"}`; every other AC9 assertion holds as the contract gives it, and the handle's `writeFile` through a link stays shown host-side by AC4 and AC5. ADR-361 records it; D-FIX.2-1's reading (5) and D-FIX.1-4's flip take the ruling's replacement text.
- **Two tooling files, by worker ruling 2 for FIX.2.** Deliverable 10's darwin constant `O_NOFOLLOW_ANY` failed T78a's no-Harness-store gate: `tooling/graph/harness-store.mjs` `isReadOnly` (ADR-261) read an open's flags as read-only only when each `|`-joined name matched `/^O_[A-Z]+$/u`, so the contract's own form read as a write (`harness-store.write` at `instructions`' `src/files.ts`, in `adoption-graph.test.mjs`' two tree cases and krn-221's `instructions` S0, on both lines of the first full gate). The ruling takes `/^O_[A-Z]+(?:_[A-Z]+)*$/u`: underscored segments admitted, the five write flags (`O_WRONLY`, `O_RDWR`, `O_CREAT`, `O_TRUNC`, `O_APPEND`) refused by name as before, so every Node write flag still fails and the gate stays a check by name. `tooling/test/adoption-graph.test.mjs` gains one case, and `instructions`' read takes two opens chosen by platform, each naming its flags. ADR-361 decision 12 records it as refining ADR-261's read-only reading. `tooling` is private, so no version moves.

## What changed

- **`authority`** (0.12.0 → 0.13.0):
  - `src/floor.ts`: `ASSIGNED`, `CONFIG_KEY`, `CONFIG_PARAMETERS`; `isGit`, `aliasKey`; `gitSubcommand` reads `--config-env` in both forms; `gitRule(run, rules, aliased)` denies an alias under the first active rule; `envAlias`; `valuesOf`; `commandFloor`, the in-turn reading with its `!` copies and its limits; `execFloor` and `matchFloor`'s pattern path through it; the header.
  - `src/point.ts`: `DECIDE_VERSION` `heniochos/authority-decide@4`, its doc comment naming FIX.2's reading.
  - `package.json` 0.13.0, `api/index.api.json` and `api/package.api.json` regenerated.
  - Tests: `test/git-config.test.ts` (AC1 to AC3), new; `test/operations.test.ts:272` (a landed assertion, below).
- **`sandbox`** (0.8.0, unmoved):
  - `src/macos/backend.ts`: `O_NOFOLLOW_ANY` (its source named), `openFree`, `codeOf`, `openFile`, `readAt`, `writeAt`; `WalkOptions`, `Walked`, `walkFree`; `readFile`, `writeFile`, `list` and `snapshot` on them; the header. `lstatSync` leaves the module's imports.
  - Tests: `test/macos/handle-opens.test.ts` (AC4 to AC7), new; `test/macos/surface.test.ts:62–83` (a landed assertion, below).
- **`instructions`** (0.3.1 → 0.3.2): `src/files.ts`, `read`'s two opens by platform and the module constant, the header and `nodeFiles`' doc comment; `package.json`, `api/index.api.json` (`nodeFiles`' doc hash) and `api/package.api.json`; `test/read-link.test.ts` (AC10), new.
- **`sdk`:** `package.json`'s `@heniochos/authority` peer range `^0.12.0` → `^0.13.0` only; `test/handle-pre-image.test.ts` (AC8), new, and its `TESTS` entry in `test/live-safety.test.ts` (additive).
- **`tooling/test/sdk-composed-containment.test.mjs`:** AC9's case appended (n=96); the imports gain `readlinkSync` and `composed-support.ts`' `resultsOf` (additive).
- **`tooling/graph/harness-store.mjs`** (worker ruling 2): `isReadOnly`'s name pattern `/^O_[A-Z]+$/u` → `/^O_[A-Z]+(?:_[A-Z]+)*$/u`, one line. **`tooling/test/adoption-graph.test.mjs`:** one additive case, two legs: an open naming `constants.O_RDONLY | constants.O_NONBLOCK | O_NOFOLLOW_ANY` passes, and the same with `constants.O_RDWR` joined fails `harness-store.write`.
- **ADR-361** and its index row.

## Acceptance criteria

| AC | layer | evidence |
|---|---|---|
| AC1 every alias source | fixture-verified | `git-config.test.ts`, AC1's four cases: `--config-env` in both forms and its section's fold, `GIT_CONFIG_KEY_0` behind a leading assignment, `env` and `export`, `GIT_CONFIG_PARAMETERS` and its `env` form, and the `sh -c` form each `floor/git-push/literal`; under a lift of `floor/git-push` alone `floor/history-rewrite/literal`, under both `none`; the controls and the four vectors left to the sandbox `none`; FIX.1's inline `-c` alias unchanged |
| AC2 values read as scripts | fixture-verified | AC2's seven cases: the thirteen value, word and `ext::` vectors, the two read-in-turn vectors and the two `!` snippets `floor/git-push/literal`; the rewrite under the lift; the landed denial; the five permits and `make A=b=c=d=e`; the accepted false denials; the three pattern runs; a `-c` value nested past `LITERAL_LIMITS.maxDepth` `floor/git-push/limit` with the deny views untruncated |
| AC3 the decision and its version | fixture-verified | AC3's case: `deny`, basis `floor`, `ruleIds ["floor/git-push"]` for both commands; `permit` for `git status`; `operations.test.ts:272` reads `@4` |
| AC4 the link the decision did not see | fixture-verified | `handle-opens.test.ts`: `readFile`, `writeFile` and both `expectPre` writes through the pair `entry_unreachable` at `["path"]`, no file made outside and the outside file's bytes kept; `list` ends at its first step; the flag's control under the checkout and the case's root |
| AC5 the pre-image, regular files and the code | fixture-verified | 64 → 5 and 5 → 64 bytes rewritten exactly; a wrong or absent pre-image `pre_image_mismatch` at `["expectPre"]`, nothing written or made; a directory and a FIFO `entry_unreachable` for every act, the FIFO's own descriptor finding no byte; a 0444 file with `expectPre` `entry_unreachable` before the compare; FIX.1's and `cases.ts`' handle cases unchanged |
| AC6 the walk | fixture-verified | a listing paced to its swap ends `entry_unreachable` with no outside entry; a link entry `{ path, kind: "symlink" }` alone; a file root and an absent root `entry_unreachable`; an ordinary listing equal to the landed walk's facts and digests |
| AC7 the guards | fixture-verified | the source guard over the module up to the provider's `create`, failing with `snapshot`'s landed walk put back; `surface.test.ts`' refusal-code case with the new pattern, set and spelled check |
| AC8 the tools' write | fixture-verified | `handle-pre-image.test.ts`: a moved pre-image `precondition_failed`, "src/a.txt changed between its read and the write; nothing was written", the file holding the case's bytes; the control writes the model's bytes with the handle's post-image; `live-safety.test.ts` passes with the entry |
| AC9 the real case | fixture-verified | § Real cases (with § Deviations) |
| AC10 `instructions`' port | fixture-verified | `read-link.test.ts`: the paced race `source_changed` with no outside byte (darwin); the control's inside bytes and a leaf link `source_changed`; a FIFO at a listed name `source_changed` without waiting; the port's read passes the no-Harness-store gate (`adoption-graph.test.mjs`' tree cases and new case, krn-221's `instructions` S0; worker ruling 2) |
| AC11 the mutants | fixture-verified | § Mutants |
| AC12 two landed assertions, one entry, no key | fixture-verified | § Landed tests; fake markers only |
| AC13 the gate | fixture-verified | § Verification |
| AC14 ADR-361 | engineered | its thirteen decisions as AC14 lists them, the deviation, the cites and the consumers, and the pre-release sentence |
| AC15 the records | engineered | § Deferrals |

## Mutants

Each was applied by exact text through a scratch runner, its package rebuilt where the case reads the build, run by a test-name filter against its named cases only, then restored (`cmp` equal to the saved copy) and rebuilt. None is committed.

| Mutant | Diff | Fails |
|---|---|---|
| M1a, `--config-env` not read | `floor.ts`: `(w === "-c" \|\| w === "--config-env")` → `w === "-c"`; the `--config-env=` test made `false` | AC1's three `--config-env` rows; the `--config-env` pattern run |
| M1b, the environment's entries not read | `envAlias` answers `false` first | AC1's six `GIT_CONFIG_KEY_0` and `GIT_CONFIG_PARAMETERS` rows |
| M1c, the alias's rule at `floor/git-push` alone | `(alias \|\| GIT_REWRITE.commands.includes(sub)` → `(GIT_REWRITE.commands.includes(sub)` | AC1's two lift rows (`none`) |
| M2a, values not read | `valuesOf` returns first | AC2's thirteen vectors, the rewrite under the lift, the three false-denial rows and the `env` pattern run; the landed-denied row passes |
| M2b, only assignments read | the later-word test and the `ext::` loop dropped | AC2's nine `-c`, `ext::`, `--upload-pack` and `foreach` rows |
| M2d, `ext::` only at a word's start, no escapes | the `ext::` loop → `if (/^ext::/iu.test(w)) read(w.slice(5))` | the `remote.z.url`, `insteadOf` and `git% push%` rows |
| M2c, a value's truncation ignored | `st.truncated = l.truncated;` dropped | the depth-limit case (`none`) |
| M2e, one level only | `level = next` → `level = []` | the two read-in-turn rows; `make A=b=c=d=e=f` (`none`) |
| M2f, a leading `!` kept | the `!` copy never pushed | the two `credential.helper` rows |
| M3, `@3` kept | `point.ts`: `@4` → `@3` | `operations.test.ts:272` |
| M4a, `readFile` with `O_NOFOLLOW` | `readFile`'s open `O_RDONLY \| O_NOFOLLOW` by path | AC4's `readFile` leg (answers `read`) |
| M4b, `writeFile` with `O_NOFOLLOW` | the no-`expectPre` open `O_WRONLY \| O_CREAT \| O_TRUNC \| O_NOFOLLOW` | AC4's `new.txt` leg (`written` outside) |
| M5a, the pre-image read by path | `existsSync` and `readFileSync` compared before the open | AC4's wrong-digest leg (`pre_image_mismatch`); AC7's guard (`readFileSync(`, `existsSync(`) |
| M5b, the `expectPre` open creating | `O_RDWR` → `O_RDWR \| O_CREAT` | AC5's absent leg (a file made) |
| M5c, no truncation | `ftruncateSync(f.fd, 0)` dropped | AC5's exact-bytes leg (`shortLLL…`) |
| M5d, the regular-file check dropped | `s.isFile()` → `s.isFile() \|\| s.isDirectory() \|\| s.isFIFO()` | AC5's directory and FIFO legs (`EISDIR` thrown) |
| M6, the code left `digest_mismatch` | `"pre_image_mismatch"` → `"digest_mismatch"` | AC5's wrong-digest leg; `surface.test.ts`' guard (`digest_mismatch`); AC8's moved pre-image (not `precondition_failed`) |
| M7a, `list`'s landed walk | `readdirSync`, `lstatSync` and `readFileSync` by path | AC4's `list` leg (no refusal), AC6's paced swap (resolves) and link entry (size and mode) |
| M7b, `snapshot`'s landed walk | the landed walk put back | AC7's guard (`readFileSync(`, `existsSync(`, `lstatSync(`) |
| M8, the guard's landed pattern | `surface.test.ts`: `\(\s*"` → `\("` | the guard's `reused` check (`pre_image_mismatch` unspelled) |
| M9, the port's read with `O_NOFOLLOW` | the darwin open's `O_NOFOLLOW_ANY` → `constants.O_NOFOLLOW` | AC10's race leg (`ok`) |
| M10, `O_NONBLOCK` dropped from the port's read | the darwin open's `O_RDONLY \| O_NONBLOCK \| O_NOFOLLOW_ANY` → `O_RDONLY \| O_NOFOLLOW_ANY` | AC10's FIFO leg, at the 120 s test timeout; its `afterEach` released the waiting open |
| M11, the gate's landed name pattern (worker ruling 2) | `harness-store.mjs`: `/^O_[A-Z]+(?:_[A-Z]+)*$/u` → `/^O_[A-Z]+$/u` | `adoption-graph.test.mjs`' new case, its first leg (`harness-store.write packages/instructions/src/index.ts:4`) |

## Real cases

On real `/usr/bin/sandbox-exec`, in ADR-345 decision 1's harness. Each denial is the OS profile's or the handle's own; no process of a case outlives it, and no case's command died by a signal.

- **AC9, the composed run's own links (n=96):** the outside tree (`real/deep/` and `real/made/secret.txt` with a fake marker) is made host-side before the run, and `/bin/ln` is among the run's programs. The model's two `shell` calls make the link pair (each `[exit code 0]`; `d` reads `lk/../made`). Its `read` of `d/secret.txt` settles `sandbox_refused`, its text `entry_unreachable: no readable file is at that path`. Its `write` of `d/new.txt` settles `abandoned` `cancelled`, never sent, and the model is answered `{"kind":"abandoned","reason":"cancelled","tool":"write"}` (§ Deviations). No record, stored content or model request holds the marker; `made` lists `secret.txt` alone, with its bytes; the control's `write` of `src/ok.txt` lands. Three process groups (two shells, the verification), on the default envelope: the one refused tool error is the `read`'s.
- **Against the base's handle** (built in place, then restored and rebuilt), the same run answers the `read` and the `write` `ok`, so the case tells the two handles apart.

**Each real case's time:** § Verification.

## Landed tests

Two landed assertions change, each as the contract gives it, plus two additive changes:
- `packages/authority/test/operations.test.ts:272`: `expect(DECIDE_VERSION).toBe("heniochos/authority-decide@3");` → `expect(DECIDE_VERSION).toBe("heniochos/authority-decide@4");`.
- `packages/sandbox/test/macos/surface.test.ts:62–83`: `const reused = new Set(["digest_mismatch", "not_found"]);` → `const reused = new Set(["not_found", "pre_image_mismatch"]);`; `/refus(?:e|al)\("([a-z_]+)"/gu` → `/refus(?:e|al)\(\s*"([a-z_]+)"/gu`; and each `reused` code asserted to be spelled by some macOS source. The case's title stands.
- **Additive:** `sdk`'s `TESTS` list (`test/live-safety.test.ts`) gains `test/handle-pre-image.test.ts` after `test/composed-strong-recovery.test.ts`.
- **Additive, by worker ruling 2:** `tooling/test/adoption-graph.test.mjs` gains one case after "passes instructions' read-only file access …"; no landed assertion in it changes.

Every other landed assertion passes unchanged.

## Host safety

No provider call and no network beyond each test's loopback: each new file loads its part's guard first (`./no-network.js`; the real harness's `no-network.ts`). Real `/usr/bin/sandbox-exec` only in AC9, in `sdk-composed-containment.test.mjs`, and the existing real files as the gate runs them, under ADR-345 decision 1's rules. The handle's host-side cases and AC8 start no `sandbox-exec`. Links are made with `symlinkSync` (and, in AC9, by the box's `/bin/ln`) and FIFOs with `/usr/bin/mkfifo`, with no shell, each under the case's own temporary root; each FIFO is released by its case's cleanup. The floor's cases are data: no `git` command runs. Fake markers only; no keychain and no home directory read.

## Deferrals

- **D-FIX.1-3** flips DONE: AC1 and AC2, ADR-361 naming each vector left to the sandbox.
- **D-FIX.1-4** flips DONE: AC4 to AC7 and AC9, its flip carrying worker ruling 1's text for the real case.
- **D-FIX.1-5** flips DONE: AC5 and AC8.
- **D-FIX.1-1** takes no close note (its reading 9 is REC.2's, by the insert note and ADR-361 decision 13).
- **Opened:** D-FIX.2-1 (kind D, REC.2; readings 1 to 13, reading 5 in worker ruling 1's text) and D-FIX.2-2 (kind H, T108; a later backend keeps ADR-361's reading), with the ledger lines' text.

## Versions

- **`@heniochos/authority` 0.12.0 → 0.13.0:** `pnpm semver` reads `major signature-changed` on `DECIDE_VERSION`'s literal (`api/index.api.json`), 0.x's breaking position; its other exports keep their signatures.
- **`@heniochos/instructions` 0.3.1 → 0.3.2:** `pnpm semver` reads `patch doc-changed` on `nodeFiles`; the recorded bump is not smaller, so it passes. `sdk`'s `^0.3.0` holds it.
- **`@heniochos/sdk` 0.16.1, unmoved:** its `@heniochos/authority` peer range `^0.12.0` → `^0.13.0`; its report does not move (ADR-340 decision 11's rule).
- **`@heniochos/sandbox` 0.8.0, unmoved** (`MACOS_BACKEND_VERSION` "0.8.0"): the flag and the walk are module-private, and `pre_image_mismatch` takes no `SANDBOX_REFUSALS` entry.
- `tools` 0.4.2, `testkit` 0.10.0, `contracts` 0.35.8 and every other package are unmoved, and `pnpm-lock.yaml` does not move.

## Verification

The gate ran whole on the staged change that `b0e796d0` commits (run 3), every command green. Each command's output, with `date -u`, the load, the free space and the swap before and after, is summarised in the run ledger's § Evidence log. The load stayed low (one-minute 3.8 to 12.1); free space 34 to 56 GiB, so there was no disk wait; swap 6,410 to 6,458 MB used of 7,168.

**Earlier starts:** run 1 stopped at its typecheck (`git-config.test.ts:218`, a cast `exactOptionalPropertyTypes` refuses), with two more errors in new tests found before the restart (`handle-pre-image.test.ts:57`, the scope literal; `handle-opens.test.ts:104`, `prefer-template`), each fixed in the test. Run 2's matrix failed three `tooling` cases on both lines, all one finding (§ Deviations, worker ruling 2); it was stopped as `lv11` began. Each fix was followed by the whole gate from its start.

| command | result |
|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 48 of 48 |
| `TURBO_FORCE=true pnpm test:matrix` | v24.22.2 (floor) 49 of 49, 4 m 36.5 s; v26.13.0 (reference) 49 of 49, 4 m 42.5 s. Each line: tooling 699 of 699 (2 new: AC9 and the gate's case), `sdk` 476 (2 new), `contracts` 513, `kernel` 416, `authority` 416 (12 new), `ledger` 217, `effects` 179, `sandbox` 178 (9 new), `context` 130, `instructions` 66 (3 new) |
| `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` | exit 1: 59/66 pass, 6 not-run; the one red is `scope-104.overlap-scan` `corpus-not-supplied` (expected, ADR-033); `scope-107`, `plat-410` (the adoption graph) and `krn-224` pass; its `plat-100.node-lines` ran the matrix on both lines and passed |
| `pnpm format:check`; `TURBO_FORCE=true pnpm lint` | clean; 49 of 49 |
| `pnpm api`, then `git diff --exit-code` | 82 files, no drift |
| `pnpm semver`; `pnpm registry:check`; `pnpm schemas:check` | pass (2 changes: `authority` required major, recorded major; `instructions` required patch, recorded minor); no drift; no drift |

**Watched times** (v24 / v26):

| case | v24 | v26 | bound |
|---|---|---|---|
| `composed-secret-use.test.ts`, first case | 1,287 ms | 1,108 ms | its 2 s decider answer, met (the case passes) |
| the egress suite (the decide path) | 86 of 86 | 86 of 86 | no case past the reporter's slow mark |
| `composed-lease.test.ts`, "charges the account once" | 2,546 ms | 3,181 ms | |
| `composed-tools.test.ts`, AC4's host-timer cases | 6,378 and 6,690 ms | 6,321 and 6,576 ms | 30 s (ADR-341) |
| `standalone.test.mjs`, its injected-cap case | 1,600 ms | 1,596 ms | |
| `composed-skills-direct.test.ts` (two cases) | 2,072 ms | 2,001 ms | |
| `ledger`'s `kit.test.ts`; `append.test.ts` (its :94 case within) | 16.3 s; 9.1 s | 15.4 s; 6.8 s | |
| krn-221 | 86.5 s | 84.8 s | 600 s (ADR-267) |
| context kit shards | 12.9, 8.1, 6.2 s | 9.5, 5.6, 5.6 s | 200 s |
| `effects` kit; `sandbox` kit; `authority` kit | 10.8 s; 142 ms; 632 ms | 11.8 s; 162 ms; 386 ms | |
| `sdk-composed-containment.test.mjs` | 30.1 s, 15 of 15 | 28.7 s, 15 of 15 | no signal death |

- **This ticket's real case** (v24 / v26): AC9 1,896 / 1,507 ms. FIX.1's AC7 2,140 / 1,564 ms and T94n.8's tightened leg 1,536 ms (v24); the file's other cases are in the run ledger.
- **The census** (ADR-327, unchanged, no entry added): `composition-census.test.mjs` took 34.9 s and 32.0 s. Its three real-tree cases took 8.8, 8.2 and 8.8 s on v24, then 7.7, 5.6 and 7.0 s on v26, and its not-run case 7.5 and 10.1 s, each under the 180 s child bound and the cases' 240 s bound. `sdk`'s `census.test.ts` took 8.4 s and 7.7 s.
- **Triggers:** no kit child is over 200 s, and no ADR-267 or ADR-271 trigger fires.
- **Sweeps** (staged, before the change commit): `tooling/sweeps/confidentiality.mjs --staged` clean (50 terms, floor 50); `tooling/sweeps/secrets.mjs --staged` clean; `docs/planning/tools/confidentiality-sweep.sh --staged` clean.
- **CI:** none is declared for this repository (`ci: none-declared (locally-green)`).

## Size

**1,363 changed lines** in the change commit (formatted; the ADR, its index row, the regenerated API reports and the records not counted): `src` 494, the gate 2, tests 861, `package.json` 6.

**Against the budget:** 1,000, read at up to 1.75 times (about 1,750), so about 0.78 times the read budget. **Against the prices** (about 619 at the earlier prices, about 1,733 at 2.8 times): about 2.20 times the earlier prices and 0.79 times the 2.8-times figure.

The checkpoint measured 489 in `src` after deliverables 1 to 7 and 10 and `DECIDE_VERSION`'s literal, under the stop-past figure of about 546 (494 at the close, after worker ruling 2's two opens).

**By deliverable:**
- **D1 and D2** the floor, 170 (`floor.ts`);
- **D3** the decide version, 8: `point.ts` 6, `operations.test.ts:272` 2;
- **D4 to D7** the handle, 298 (`backend.ts`);
- **D8** the cases, 650: `git-config.test.ts` 246, `handle-opens.test.ts` 250, `handle-pre-image.test.ts` 142, `surface.test.ts` 10, the `TESTS` entry 2;
- **D9** the real case, 76 (`sdk-composed-containment.test.mjs`);
- **D10** `instructions`' port, 128: `files.ts` 20, `read-link.test.ts` 108;
- **Worker ruling 2** the gate, 27: `harness-store.mjs` 2, `adoption-graph.test.mjs` 25;
- **D11** the versions, 6 (the three `package.json` lines).

## Lint and format exceptions

None: no `eslint-disable` directive, no `prettier-ignore` comment and no `@ts-expect-error` is added.

## Known limits, for the reviewer

- **The accepted false denials** (D-FIX.2-1, reading 2): a message or value that literally names a push or a rewrite is denied under a named rule, and a value nested past the depth limit fails closed `limit`.
- **The vectors left to the sandbox** (reading 1): config read from a file, programs found on a path, hooks, a run-time-computed command and a shell's brace expansion (reading 13).
- **A call through a link the handle refuses is a permit at the decision** (reading 5): a `read` settles with the handle's `entry_unreachable`; a `write` or `edit` settles `abandoned` `cancelled`, never sent (ADR-342 decision 1; worker ruling 1).
- **The walk's gaps** (reading 7): a link entry is listed by path and kind alone (G1), and a directory swapped for a link between the walk's opens can show its link names (G2).
- **`instructions`' port** (reading 12): another platform keeps `O_NOFOLLOW` and its race, and the listing reads names and kinds by path.
- **No LV cell is claimed:** the LV-03 legs stay T102's and T121's.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
