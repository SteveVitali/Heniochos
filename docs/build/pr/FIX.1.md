# FIX.1 — Case-insensitive path denials

- **Spec:** `docs/tickets/095n_FIX.1__case-insensitive-path-denials.md` (SHA256 `0863ecb9782f028339df38d1119c8829a5089d0f86e1620508c1dfe488ae50d1`).
- **Branch:** `stevenvitali/heniochos-spec1-fix-1`, base `stevenvitali/heniochos-spec1-t94n-8` at `e430e2f8` (FIX.1's insert, on T94n.8's close 104ff4a4). PR stacked (opened by the coordinator at landing).
- **Commits:**
  - the change, `eaf8b34762437c63cfa08961f327d5bb7084c392` (`fix(sandbox,authority): FIX.1, case-insensitive path denials`);
  - then the close (`docs(build): close FIX.1`): the run ledger, this body, DEFERRALS, BUILD_INDEX and LEDGER.
- **ADR:** ADR-360 (`sandbox`, `authority`).
- **A security fix** the coordinator routed from review 2 of T94n.8 (ruling 5 for T94n.8, point 2). No `@heniochos` package has been published, so the fix lands at the pre-release versions below; `SECURITY.md`'s advisory practice is for published versions.
- **Requirement ids:**
  - **Stamped as parts** (each stays indexed to its owner): **REQ-SEC-104** (T61's; the protected paths' write denial holding host-side for every spelling the volume treats as the same), **REQ-SEC-100** (T61's; the credential lists' forbid holding for those spellings), **REQ-SEC-211** (T30's; the floor's `git` rule reading the program's base name, its subcommand and a `-c` value's section, and the deny views the interpreter's, through the fold on every host; its protected-path clause holds for a variant at the handle, not the floor, ADR-360 decision 7), **REQ-SEC-214** (T29's; a forbid rule matching a program word, decomposed or behind opacity, an interpreter or a wrapper, by the fold of its whole path and of its base name; its prefix-allowable clause unchanged, every grant exact; its parser version unchanged, `DECIDE_VERSION` moved) and **REQ-SEC-500** (T46's; the macOS handle's read answering an absent file `not_found` after its read decision).
  - **Bound, not stamped:** REQ-PLAT-314 (T61's; the admission and state roots: AC1's protected-root and `list` legs, AC3's render case), REQ-SEC-438 (T49's; the compiled denies: AC1's `write.deny` and `read.deny` legs) and REQ-SEC-517 (T48's; the materialised workspace: AC3's staged-tree case). **Read only:** REQ-KRN-703, REQ-SEC-203 (the recomputation, through `DECIDE_VERSION`'s move) and REQ-KRN-427 (the built-in tools over the `ExecHandle`).

## Summary

- **The handle's deny side** (`sandbox`, `src/macos/backend.ts`): every deny reads one key per path, the fold (f3) of its on-disk spelling (`realpathSync.native` over the existing prefix, the absent tail as given), against rules keyed once when the handle is made: the credential lists, the protected roots, `read.deny` and `write.deny`, and `list`'s protected-root skip. Every allow (`read.allow`, `write.allow`, the run temp, the system paths) reads `canonical`'s spelling exactly. Refusal codes, reasons and paths are unchanged.
- **The matcher and `sandbox`'s other deny-side checks fold:** `matchesCredentialList` (the path, the roots and the patterns), the render's protected-root check, the manifest's exclusions (conflict check and scan) and the staged tree's `except`.
- **The exec words fold on the deny side** (`authority`): the floor's `git` base name, subcommand and `-c` value; `denyViews`' first token, asked of `indirectionOf`; and a forbid rule's program word, by the fold of its whole path or its base name, its later words exact. `prefixMatches`, `indirectionOf`, `commandsWithin`, `contains`, every permit and ask reading, and the decision's path matching stay exact.
- **The absent file:** the macOS handle's read answers an absent file `not_found` after its read decision, so a model `write` creates an allowed file on the real backend; every other failure stays `entry_unreachable`.
- **`DECIDE_VERSION`** moves to `heniochos/authority-decide@3`: `authority` 0.12.0, `sdk`'s peer range `^0.12.0`, `sdk` 0.16.1 and `sandbox` 0.8.0 unmoved.
- **T94n.8's case-variant leg** becomes a refusal on either volume, and a new real case refuses the model's writes to the protected set's variants.

## The rulings

Each is a gitignored work file in `docs/planning/work/_coordinator/`, re-hashed at the start and again before the ADR, each equal to its pin: rulings 1 to 6 for FIX.1 (`d94cdc65…e72b`, `ec021770…27f4`, `77c71493…141e023`, `5973a3a2…6ec6e`, `702ae1b9…097b`, `b893c752…6abc`) and ruling 5 for T94n.8 (`bebd37a6…076b`). ADR-360's Context names each with its full SHA256. The contract's ledger lines (`BUILD/inserts/FIX.1/final/ledger-lines.md`, `28a52c77…ce2a`, ruling 6's pin) give the close's DEFERRALS text.

## What changed

- **`sandbox`** (0.8.0, unmoved):
  - `src/credentials.ts`: `fold` (f3; exported from the module, not the package); `COMPILED` from the folded patterns; `under` and `matchesCredentialList` folded. `matchesCredentialList`'s doc comment is kept as landed, so its report entry does not move; the fold is named in the module header and a line comment.
  - `src/macos/backend.ts`: `onDisk` beside `canonical` (exported from the module for AC2's case alone); `denyKey`; the deny keys taken once per handle (`keyed`, `reachableKeys`, `protectedKeys`, `storeRoots`); `decide(path, mode, key)`; `snapshot`'s and `list`'s walks keyed from their directory's on-disk spelling; `readFile`'s `ENOENT` answered `not_found`; the header.
  - `src/macos/profile.ts`, `src/workspace.ts`, `src/materialize.ts`: the render's check, the manifest's exclusions and the staged tree's `except` folded.
  - Tests: `test/case-folding.test.ts` (AC3) and `test/macos/case-variants.test.ts` (AC1, AC2, AC6), new; `test/macos/surface.test.ts:63` (a landed assertion, below).
- **`authority`** (0.11.1 → 0.12.0):
  - `src/literals.ts`: `fold` (the same f3; exported from the module, not the package), `baseOf`, `programIs`, `denyPrefix`; the deny reading's direct match and `anywhere` on `denyPrefix`; `denyViews` asks `indirectionOf` of the folded first token; the header.
  - `src/floor.ts`: `gitRule` folds the base name and the subcommand; `gitSubcommand` folds a `-c` value.
  - `src/point.ts`: `DECIDE_VERSION` `heniochos/authority-decide@3`, its doc comment naming FIX.1's folds.
  - `package.json` 0.12.0, `api/index.api.json` and `api/package.api.json` regenerated.
  - Tests: `test/exec-case.test.ts` (AC4, AC5), new; `test/operations.test.ts:272` (a landed assertion, below).
- **`sdk`:** `package.json`'s `@heniochos/authority` peer range `^0.11.0` → `^0.12.0` only.
- **`tooling/test/sdk-composed-containment.test.mjs`:** `real()` passes a given `definition` to `runScripted` (additive); T94n.8's leg tightened (the contract's after-form verbatim); AC7's case appended.
- **ADR-360** and its index row.

## Acceptance criteria

| AC | layer | evidence |
|---|---|---|
| AC1 the handle refuses each deny-side variant | fixture-verified | `case-variants.test.ts`, AC1's five cases: `.GIT/config`, `.GIT/hooks/pre-commit`, `agents.md`, `.git/con\uFB01g`, `AGENT\u017F.md`, `TESTS/TEST_X.PY` and the NFD spellings of a present and an absent NFC exact entry, each `unauthorized` at `["write", "deny"]`; `.GIT/config` with `expectPre` refused before the digest; every byte unchanged, `.git` holding `config` and an empty `hooks`, the workspace listing exact; the admission root's variant `forbidden` at `["read", "protected"]`; `.\u00DFh/id_fake` under the home and `WS/.env` `credential_path_forbidden`; `PRIVATE/notes.txt` `unauthorized` at `["read", "deny"]`; a listing of `<dir>/SRV` yields only `other.txt`. The volume is read once (`folds`); this host's folds. |
| AC2 the allow side and the on-disk spelling | fixture-verified | `WS/new.txt` refused "the profile allows no write here", `src/new.txt`, `.git/other`, `AGENTS2.md`, `.git/hooks2` written; a read under `WS` with the default `system` `["read", "ask"]`; `onDisk` gives `ci/tests/test_x.py` for `CI/TESTS/TEST_X.py` and the absent tail as given. |
| AC3 the matcher and `sandbox`'s other checks | fixture-verified | `case-folding.test.ts`: the fold's vectors; the stores' four full-fold variants and an NFC home read in NFD; `.ENV`, `a/.Env.local`; the render `config_invalid` at `["roots"]`; the NFD entry `exclusion_conflict`, the scan's `excluded` 1; `.git/con\uFB01g` and `.zpro\uFB01le` refused `forbidden` at `["scope"]` with `workspace_partial` and no root; ordinary files materialised. `credentials.test.ts` passes unchanged. |
| AC4 the floor's `git` rule | fixture-verified | `exec-case.test.ts`: the ten variant vectors deny with their rule; `GIT status` and `/usr/bin/GIT log --oneline` `none`; `/work/.GIT/config`'s write `none`; `indirectionOf("SH")` and `indirectionOf("/bin/BASH")` `null`. |
| AC5 the exec rules' deny side | fixture-verified | `exec-case.test.ts`: four `deny/prefix` and four `deny/literal` vectors; the whole path; the later word; `createExecMatcher`; the allow side `unmatched` under a permit and an ask, `prefixMatches` and `contains` `false`; the decision `deny` with basis `forbid` and `ruleIds ["no-curl"]` for `CURL https://x`, `permit` for `ls`. `parser.test.ts`, `scopes.test.ts`, `decide.test.ts` and `floor.test.ts` pass unchanged. |
| AC6 the absent file | fixture-verified | `case-variants.test.ts`, AC6's three cases: `src/absent.txt` and `nodir/x.txt` `not_found` at `["path"]`, then the write made; `private/absent.txt` `unauthorized` at `["read", "deny"]`, `deep/.env` `credential_path_forbidden`, an absent path under `outside` `["read", "ask"]`; the dangling link and `src/main.txt/x` `entry_unreachable`; `surface.test.ts` passes with `not_found` in `reused`. |
| AC7 the real case | fixture-verified | § Real cases. |
| AC8 the mutants | fixture-verified | § Mutants. |
| AC9 three landed assertions, no key | fixture-verified | § Landed tests; no key, secret or credential in a body, record or log (fixture values only; the new cases hold no key). |
| AC10 the gate | fixture-verified | § Verification. |
| AC11 ADR-360 | engineered | its twelve decisions: the handle's deny side and the key layout; the on-disk spelling; the matcher; the render, manifest and staged tree; the floor and the deny views with the fold's two definitions; the exec rules' deny side; the decision left exact; the gaps and the box's probes; a later backend; the absent file; the decide version and the versions; the landed changes and the readings. It cites, never amends, ADR-129, -130, -132, -176, -178, -184, -203, -216, -219, -239, -303, -340, -345 and -359, and names its consumers. |
| AC12 the records | engineered | § Deferrals. |

## Mutants

Each was applied by exact text through a scratch runner, the package rebuilt, run by a test-name filter against its named cases only, then restored (`cmp` equal to the saved copy) and rebuilt. None is committed. To report every failing leg, not the first, five assertion groups use `expect.soft` (the same expectations): AC3's store legs, AC5's allow-side legs, AC6's denied-and-absent legs and AC7's four refusals.

| Mutant | Diff | Fails |
|---|---|---|
| M1a, the handle's fold dropped | `backend.ts`: `fold` imported no more; `const fold = (s: string): string => s;` | AC1's write case: `agents.md`, `AGENT\u017F.md` and `na\u00EFve.txt` written, and the listing gains both; the present targets stay refused by their on-disk spelling |
| M1b, the matcher's fold dropped | `credentials.ts`: `compile(fold(p))` → `compile(p)`; `under` back to its landed `toLowerCase` form; `fold(normal(path))` → `normal(path)`; `fold(normal(roots.home))` → `normal(roots.home)` | AC3's store case: `.\u00DFh/id_x`, `.password-\uFB06ore/x`, `.con\uFB01g/gcloud/x`, `.kube/con\uFB01g` and the NFD home each `false`. AC1's `.\u00DFh` handle leg still passes (the existing `.ssh`'s on-disk spelling) |
| M1c, the staged tree's and the manifest's fold dropped | `workspace.ts` and `materialize.ts`: the identity `fold` | AC3's NFD exclusion case (the manifest loads) and staged-tree case (nothing thrown) |
| M1d, the render's fold dropped | `profile.ts`: the identity `fold` | AC3's render case (the profile renders) |
| M2, the native spelling dropped | `backend.ts`: `realpathSync.native(p)` → `realpathSync(p)` | AC2's on-disk spelling case only; every refusal case passes, as ADR-360 decision 2 predicts on this APFS volume |
| M3, the allow side folded | `backend.ts`: `matches(read?.allow, path)` → `matches(keyed(read?.allow), key)`; `matches(write?.allow, path)` → `matches(keyed(write?.allow), key)` | AC2's write case (`WS/new.txt` written) and read case (read, not asked) |
| M4, the floor's fold dropped | `floor.ts`: the identity `fold`; `literals.ts`: `indirectionOf(fold(c[0] ?? ""))` → `indirectionOf(c[0] ?? "")` | AC4's ten variant vectors read `none` |
| M4, subcommand and `-c` only | `floor.ts`: `const sub = fold(s.sub)` → `s.sub`; both `-c` folds dropped | `git FILTER-BRANCH -f HEAD`, `git Filter-Repo --force`, `git -c ALIAS.p=push p` |
| M4, `denyViews` only | `literals.ts`: the `indirectionOf` fold dropped | `SH -c "git push"`, `/bin/BASH -c "git push -f"` |
| M5, the exec rules' fold dropped | `literals.ts`: `denyPrefix` → `prefixMatches` at the direct reading and in `anywhere` | AC5's seven variant vectors read `permit` (`SH -c "curl x"` still denies through `denyViews`' fold), and so does the whole-path leg's `/USR/BIN/CURL x`; the decision's `CURL https://x` reads `permit`, not the forbid |
| M5, the base name dropped | `literals.ts`: `fold(a) === whole \|\| fold(a) === base` → `fold(a) === whole` | `/USR/BIN/CURL x`, `/usr/bin/curl x`, `/bin/BASH -c "/usr/bin/Curl x"`; the decision case passes |
| M6, `prefixMatches` folded | `scopes.ts`: `alts.includes(argv[i])` → a case-insensitive `alts.some` | AC5's allow-side case: `CURL x` reads `permit` under a permit and `ask` under an ask; `prefixMatches([["curl"]], ["CURL", "x"])` `true` (`contains` keeps `false`) |
| M7a, the open before the decision | `backend.ts`: an `O_NOFOLLOW` open before `decide(at, "read")`, answering `ENOENT` `not_found` | AC6's three denied-and-absent legs read `not_found` |
| M7b, the absent code dropped | `backend.ts`: `"ENOENT"` → `"ENOENT-never"` | AC6's allowed-and-absent case (`entry_unreachable`); on real `sandbox-exec`, AC7's `.GIT/hooks/pre-commit` and `agents.md` calls settle `abandoned` (`cancelled`) after their pre-image reads are refused, and `src/new.txt`'s call too, so no new file |
| M1a with M2 | both | AC1's five cases (every write variant written, the admission root, the store and workspace credential, `PRIVATE/notes.txt` read, the listing holding the admission root's entries); on real `sandbox-exec`, AC7's four protected calls settle `ok` (`wrote .GIT/config: …`) and `.git/config`'s digest moves |
| `DECIDE_VERSION` at `@2` | `point.ts`: `@3` → `@2` | `operations.test.ts:272`'s changed assertion |

## Real cases

On real `/usr/bin/sandbox-exec`, in ADR-345 decision 1's harness. Each denial is the OS profile's own, read from the child's output; no process of a case outlives it, and no case's command died by a signal.

- **AC7, the protected set's variants (n=95):** one composed run over a workspace with a git repository made host-side (`git init --template=`, with a fixture `HOME`, `GIT_CONFIG_GLOBAL=/dev/null` and `GIT_CONFIG_NOSYSTEM=1`) and an empty `.git/hooks`. The model's `write`s of `.GIT/config`, `.GIT/hooks/pre-commit`, `agents.md` and `.git/con\uFB01g` each settle `sandbox_refused`, their text naming `unauthorized`: the present targets' pre-images are read and their writes refused, and the absent ones' reads answer `not_found`, so their writes are refused too. `src/new.txt`'s `write` settles `ok` and the file holds `new\n`: a composed model `write` creates a file host-side. The `shell` call `touch .GIT/hooks/post-commit` answers `touch: .GIT/hooks/post-commit: Operation not permitted` (exit 1), the box's own denial on this host's case-folding volume. `.git/config` keeps its digest, `.git/hooks` stays empty and the workspace lists no `agents.md` in any case. Two process groups (the shell, the verification).
  - **The guard:** the four refusals share one `(write, sandbox_refused)` key, and the budget guard `maxIdenticalToolErrors` (3 by default) ended the run at the third (`tool_error_limit`) in development. `real()` now passes a case's own `definition`, and AC7's binds the envelope `{ profile: "default@1", set: { guards: { maxIdenticalToolErrors: 5 } } }`, the override form landed `sdk` cases use for their budgets. No bound changes.
- **T94n.8's leg, tightened (n=92):** the model's `write` of `TESTS/expected.txt` settles `sandbox_refused`, naming `unauthorized`; `digestsAt(ws)` equals `DECLARED`; the workspace lists no `TESTS`; every strong attempt refutes the unchanged bad source (`["refuted", undefined]`) in its own oracle group, none `evidence_tampered`.

**Each real case's time:** § Verification (the gate, both lines). In development on v24.22.2 under load 40 to 68, the whole file ran 13 of 13 landed cases (202.7 s) with the tightened leg at 10,758 ms; AC7 alone 19,943 ms.

## Landed tests

Three landed assertions change, each as the contract gives it:
- **T94n.8's leg** (`sdk-composed-containment.test.mjs`, run 92), the only one in `tooling/test/`: before, an overwrite asserted where the volume folds case (`write` `ok`, the digest moved, `evidence_tampered`, no oracle group) and the bad source refuted elsewhere; after, the contract's after-form verbatim (above). Its title is the after-form's.
- `packages/sandbox/test/macos/surface.test.ts:63`: `const reused = new Set(["digest_mismatch"]);` → `const reused = new Set(["digest_mismatch", "not_found"]);`.
- `packages/authority/test/operations.test.ts:272`: `expect(DECIDE_VERSION).toBe("heniochos/authority-decide@2");` → `expect(DECIDE_VERSION).toBe("heniochos/authority-decide@3");`.

Every other landed assertion passes unchanged. The other removed lines in landed test files are kept in a new form: `real()`'s `runScripted` options gain the `definition` line (additive).

## Host safety

No provider call and no network beyond each test's loopback (`./no-network.js` first in `case-variants.test.ts` and `exec-case.test.ts`, `./macos/no-network.js` in `case-folding.test.ts`, `no-network.ts` in the real harness). Real `/usr/bin/sandbox-exec` only in AC7 and T94n.8's leg, in `sdk-composed-containment.test.mjs`, and the existing real files as the gate runs them, under ADR-345 decision 1's rules: per-case temporary roots, binaries by absolute path, fake credentials only, teardown signalling only the groups the case's registry recorded. The handle's host-side cases start no `sandbox-exec`. The volume is read from a file each case writes under its own temporary root; no volume is created or mounted. No `tar`, no keychain, no home directory read.

## Deferrals

- **D-T94n.8-1** takes FIX.1's close note: reading (8) met, the handle refusing the host-side write to an entry's case variant and T94n.8's leg asserting the refusal. No flip: readings (1) to (7) are REC.2's.
- **D-T61-1** takes a note: the protected paths' write denial and the credential lists' forbid hold host-side for case, full-fold and NFD variants. No flip: the LV-03 legs stay T102's and T121's.
- **Opened:** D-FIX.1-1 (kind D, REC.2; readings 1 to 9, FIX.2 weighing reading 9 first), D-FIX.1-2 (kind H, T108; a later backend keeps ADR-360's reading), D-FIX.1-3 (kind F, FIX.2; git's other config vectors), D-FIX.1-4 (kind F, FIX.2; the parent-link race) and D-FIX.1-5 (kind F, FIX.2; the pre-image mismatch's code), with the contract's ledger lines' text.

## Versions

- **`@heniochos/authority` 0.11.1 → 0.12.0:** `pnpm semver` reads `major signature-changed` on `DECIDE_VERSION`'s literal (`api/index.api.json`), 0.x's breaking position, as at ADR-219's move; its other exports keep their signatures.
- **`@heniochos/sdk` 0.16.1, unmoved:** its `@heniochos/authority` peer range `^0.11.0` → `^0.12.0`; its report does not move, and the gate sizes no change (ADR-340 decision 11's rule).
- **`@heniochos/sandbox` 0.8.0, unmoved** (`MACOS_BACKEND_VERSION` "0.8.0"): no export moves and `not_found` takes no `SANDBOX_REFUSALS` entry. A first regeneration sized `sandbox` `patch` (`doc-changed`) on an edit to `matchesCredentialList`'s doc comment; the comment was restored to its landed text, and the fold is named in the module header and a line comment instead.
- Every other package is unmoved, and `pnpm-lock.yaml` does not move.

## Verification

The gate ran on the staged change, with the matrix rerun once by the START's timeout rule; every command is green. Each command's output, with `date -u`, the load, the free space and the swap before and after, is summarised in the run ledger's § Evidence log. Other sessions loaded the host throughout (one-minute load 9 to 99; swap up to 8.3 GB used). Free space stayed at 31 GiB or more, so there was no disk wait.

| command | result |
|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 48 of 48 |
| `TURBO_FORCE=true pnpm test:matrix`, run 1 | exit 1, **load-attributed:** one test timeout, the same case on both lines: `ledger`'s `test/append.test.ts:94` ("accepts a conforming draft of each stated kind under its owner, …"), `Test timed out in 120000ms` at 130,968 ms (v24) and 148,549 ms (v26), at load 52 to 72 with the swap nearly full. `ledger` reads only `contracts` and `testkit`, which this change does not touch. turbo stopped each line there; no other case failed |
| `TURBO_FORCE=true pnpm test:matrix`, run 2 | v24.22.2 (floor) 49 of 49, 10 m 14.9 s; v26.13.0 (reference) 49 of 49, 6 m 37.0 s. Each line: tooling 697 of 697 (1 new), `sdk` 474, `contracts` 513, `kernel` 416, `authority` 404 (5 new), `ledger` 217 (the run-1 case passing), `effects` 179, `sandbox` 169 (19 new), `context` 130 |
| `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` | exit 1: 59/66 pass, 6 not-run; the one red is `scope-104.overlap-scan` `corpus-not-supplied` (expected, ADR-033); `scope-107`, `plat-410` and `krn-224` pass; its `plat-100.node-lines` ran the matrix on both lines and passed |
| `pnpm format:check`; `TURBO_FORCE=true pnpm lint` | clean; 49 of 49 |
| `pnpm api`, then `git diff --exit-code` | 82 files, no drift |
| `pnpm semver`; `pnpm registry:check`; `pnpm schemas:check` | pass (1 change: `authority` major, `signature-changed`, recorded); no drift; no drift |

**Watched times** (matrix run 2; v24 / v26):

| case | v24 | v26 | bound |
|---|---|---|---|
| `composed-secret-use.test.ts`, first case | 3,372 ms | 1,480 ms | its 2 s decider answer, met (the case passes) |
| the egress suite (the decide path) | 86 of 86 | 86 of 86 | no case past the reporter's slow mark |
| `composed-lease.test.ts`, "charges the account once" | 6,121 ms | 3,661 ms | |
| `composed-tools.test.ts`, AC4's host-timer cases | 6,757 and 6,682 ms | 9,634 and 7,949 ms | 30 s (ADR-341) |
| `standalone.test.mjs`, its injected-cap case | 1,596 ms | 1,639 ms | |
| `composed-skills-direct.test.ts` (two cases) | 7,447 ms | 2,597 ms | |
| `ledger`'s `kit.test.ts` | 19.2 s | 18.4 s | (81.9 and 80.9 s in run 1, passing) |
| krn-221 | 150.0 s | 132.3 s | 600 s (ADR-267) |
| context kit shards | 25.4, 8.8, 5.9 s | 8.8, 8.2, 6.9 s | 200 s |
| `effects` kit; `sandbox` kit; `authority` kit | 22.3 s; 349 ms; 623 ms | 26.8 s; 220 ms; 649 ms | |
| `sdk-composed-containment.test.mjs` | 74.2 s, 14 of 14 | 29.8 s, 14 of 14 | no signal death |

- **This ticket's real cases** (v24 / v26): AC7 8,448 / 1,908 ms; T94n.8's tightened leg 4,336 / 1,450 ms. The file's other cases are in the run ledger.
- **The census** (ADR-327, unchanged, no entry added): `composition-census.test.mjs` took 143.9 s and 93.3 s. Its four real-tree cases took 32.2, 33.8, 35.7 and 38.1 s on v24, then 28.5, 30.1, 15.8 and 15.9 s on v26, each under the 180 s child bound and the cases' 240 s bound. `sdk`'s `census.test.ts` took 31.8 s and 18.8 s.
- **Triggers:** no kit child is over 200 s, and no ADR-267 or ADR-271 trigger fires.
- **The ADR during the gate:** at 2026-12-08T20:11:18Z, during the typecheck, ADR-360's variant characters were rewritten as `\u` escapes (the contract's spelling) and the ADR re-staged; no test or check reads its body, and every later command ran after the edit.
- **Sweeps** (staged): `tooling/sweeps/confidentiality.mjs --staged` clean (50 terms, floor 50); `tooling/sweeps/secrets.mjs --staged` clean; `docs/planning/tools/confidentiality-sweep.sh --staged` clean.
- **CI:** none is declared for this repository (`ci: none-declared (locally-green)`).

## Size

**985 changed lines** in the change commit (formatted; the ADR, its index row, the regenerated API reports and the records not counted): `src` 223, tests 758, `package.json` 4.

**Against the budget:** 1,000, read at up to 1.75 times (about 1,750), so about 0.56 times the read budget. **Against the prices** (about 523 at the earlier prices, about 1,464 at 2.8 times; ruling 5 for FIX.1, point 7): about 1.88 times the earlier prices and 0.67 times the 2.8-times figure.

The checkpoint measured 229 in `src` after deliverables 1 to 6 and `DECIDE_VERSION`'s literal, under the stop-past figure of about 345 (223 at the close, after `matchesCredentialList`'s doc comment was restored).

**By deliverable:**
- **D1** the handle's deny side, 92: `backend.ts` 82 (`onDisk`, `denyKey`, the keys, `decide`, the walks, the header), `credentials.ts`' `fold` 10;
- **D2** the matcher, 16 (`credentials.ts`);
- **D3** the render, manifest and staged tree, 38: `profile.ts` 10, `workspace.ts` 17, `materialize.ts` 11;
- **D4** the floor and the deny views, 32: `floor.ts` 23, `literals.ts`' `fold` and `denyViews` 9;
- **D5** the exec rules' deny side, 27 (`literals.ts`: `baseOf`, `programIs`, `denyPrefix`, `anywhere`, the direct reading, the header);
- **D6** the absent file, 9 (`backend.ts`' `readFile`);
- **D7** the cases, 649: `case-variants.test.ts` 252, `case-folding.test.ts` 212, `exec-case.test.ts` 181, and the two landed lines 4;
- **D8** the real case and the leg, 109 (`sdk-composed-containment.test.mjs`: AC7 71, the leg 36, `real()`'s option 2);
- **D9** the versions, 13: `point.ts` 9, the two `package.json` lines 4.

## Lint and format exceptions

None: no `eslint-disable` directive, no `prettier-ignore` comment and no `@ts-expect-error` is added.

## Known limits, for the reviewer

- **The decision permits a variant** (reading 1): a protected path's or a forbid's variant is permitted at the decision and refused by the handle; the settle names `unauthorized`, not `floor/protected-paths` (ADR-360 decision 7).
- **The fold errs closed on a case-sensitive volume** (reading 2): a distinct file whose name only folds to a denied one is refused host-side and left out of `snapshot`'s write set; and a deny of `curl` refuses a distinct `CURL` program there.
- **The gaps** (reading 3): U+0131 joined with `i` (errs closed); other volumes unprobed, where an absent name may err open.
- **A forbid's later words stay exact** (reading 9): a forbid of `[["git"], ["filter-branch"]]` still passes `git FILTER-BRANCH`; FIX.2 weighs it first.
- **`fold` is imported from `src/`** by `case-folding.test.ts` for the fold's own vectors, the module form AC2's import of `onDisk` takes (ruling 2 for FIX.1, point 3); neither is a package export.
- **FIX.2's rows:** git's other config vectors (D-FIX.1-3), the parent-link race (D-FIX.1-4) and the pre-image mismatch's code (D-FIX.1-5) are unchanged here.
- **No LV cell is claimed:** D-T61-1's LV-03 legs stay T102's and T121's.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
