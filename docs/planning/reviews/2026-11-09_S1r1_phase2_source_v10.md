S1R1-V10-SOURCE-REVIEW
Tally: 8 PASS / 1 PARTIAL / 0 FAIL (items 1, 2, 4, 5, 6, 7, 8 and 9 PASS; item 3 PARTIAL)

Review window: 2026-11-09T21:44:31Z to 22:06:07Z. The binding prompt hashes to `352de472…007b` and was read in full. The workspace is program/wave-1 at `e0915631a69969dde786397992b43c55deabd473`, clean at the start and the end. The checkpoint is `27b403ec7560a86e2eff01b3d506504d988eb4ef83c524d9148c199922e97762` (104,978 B), unchanged at the end. This is not unit acceptance, not run approval and not push permission.

## 1. Identity and preservation: PASS

**Every bound identity matches its recorded bytes and SHA256:**
- all 415 checkpoint entries (415 unique paths);
- all 29 external receipts;
- all 11 frozen identities;
- the frozen v9 (`21f0ab17…`), v8 (`6c9107d2…`), v7 (`80a87114…`), v6 (`5a10f354…`) and v5 (`1ad0c759…`) checkpoints;
- the direction (`1ca198c1…`) and the fresh-worker prompt (`a33ce011…`);
- the 3 bound rule files, the 3 content-review captures and the 6 run captures.

**Snapshots.**
- v10 (`_coordinator/S1r1-phase2-source-v10-20261109/`): `checkpoint.json` is byte-equal to the checkpoint, all 415 entries match, and the snapshot holds no extra file.
- v9 (`…-v9-20261109/`): all 369 entries match the v9 checkpoint, and its `checkpoint.json` is byte-equal to the v9 checkpoint.

**Only permitted files changed from v9.** Exactly 9 of the 369 v9 paths changed: the live note plus `README.md`, `acquire.py`, `admission.json`, `manifest.json`, `platform-surface-v8.json`, `prepare.py`, `run.mjs` and `surface.py`. All of these are inside the worker's permitted write set.
- The 46 new paths are v10 WIP, the new v10 revision report and the frozen v9 checkpoint file.
- The `v10/before/` copies equal the v9 snapshot and the blobs at `9a22459`.
- The v9 `surface.py`, `prepare.py` and `run.mjs` equal the blobs in run C `5ecffe91`, so the reviewed "before" code is exactly the code that ran.
- The tracked diff `9a22459..e0915631` is those 9 files, the revision report, and coordinator rows only (dispatch.csv, resource-log.csv, ledger).

**Exact prefixes.**
- The note's v9 bytes (99,170 B, equal to the note at `af83dc2` and `9a22459`) are an exact prefix of the current 104,618 B.
- The README's v9 bytes (12,592 B) are an exact prefix of 15,305 B.

**Governing hashes.**
- The 29 `sourceHashes` keys equal `integrity.py:5` `GOVERNING_FILES`, in the same order, and all 29 match the files.
- `admission.json` is 25,090 B, SHA256 `66b219559ebb…`, as the checkpoint states.
- 7 governed hashes changed.

**Gates and STOP-PAID.**
- `admission.authorized`, `supply.authorized` and `providerIdentityResolved` are all false.
- `unresolved` still holds the two release items.
- STOP-PAID is 54 B, `bb0adeb6…`, reading "2026-11-01T23:07:39Z — no paid execution authorized".

**Run captures.**
- `job.log` is 20,975 B, `3a48f38b…`.
- `artifact.zip` is `7aa7498e…`, which equals the upload digest in the job log (line 225).
- The 4 extracted files equal the zip members and the entries in `artifact-hashes.json`.

**No v9 or earlier WIP changed.** Every file under `docs/planning/work/S1r1/` is bound by the v10 list, the receipts or the frozen checkpoints, and all of them match. The only files outside the list are the 6 run captures, which `runCaptures` binds.

## 2. The diagnosis: PASS (re-derived independently)

**The code that ran** (v9 `surface.py`, identical to C):
- line 171 runs `gcc <flags> -### relay.c -o out/relay-dry-run` and reads `stream='stderr'`;
- line 174 skips every line that does not start with ` "`;
- line 183 raises `compiler_internals` unless both `cc1` and `collect2` were parsed.

**What the exact label rules out** (`job.log:181`, `platform_surface_unrecorded:compiler_internals`). Each alternative would have produced a different label:
- a non-zero exit or output over 256 KiB (`query_rc_or_bound:gcc -std=c11`);
- a process start failure (`query_failed`);
- a timeout (`query_timeout` or `surface_deadline`);
- non-UTF-8 output (`…:UnicodeDecodeError`);
- an unbalanced quote (`…:ValueError`);
- a quoted line whose program could not be found (`compiler_program`).

So the query returned normally and the loop finished without `cc1` or `collect2`.

**Timing.**
- The step group starts at 20:43:05.0745Z, the facts stamp is 05.1098Z and the refusal is printed at 05.2049Z. That is about 95 ms from the facts stamp to the refusal.
- Every earlier step passed on 20261101.360.1. That is a derivation from the code order and the label, not a separate observation.

**GCC 13.3.0.** My re-GETs at the tag `b71f1de6` are byte-identical to the worker's captures.
- `invoke.texi` 2017–2020 says arguments are "quoted unless they contain only alphanumeric characters or `./-_`". `-v` prints "on standard error output" (2014), and `-###` is "like `-v`".
- `gcc.cc` 3309–3334 starts every argument with a space, wraps it in `"…"` only when it holds a character outside `[A-Za-z0-9_/.-]`, and writes to `stderr`.
- The inventory (commands 7–8) shows `/usr/libexec/gcc/x86_64-linux-gnu/13/cc1` and `…/collect2`. Every command line therefore starts with ` /usr/libexec…` or ` as`, the filter keeps nothing, and the program set is empty.
- My own in-memory transcription of that rule, on realistic cc1, as and collect2 lines, gives 0 programs under the v9 filter.

**Competing causes ruled out:**
- *Wrong stream.* Refuted by the source and the documentation.
- *`SAFE_ENV`.* Not causal: `find_a_program` searches GCC's own prefixes, and inventory commands 7–8 ran under the same `PATH` and `LANG`.
- *The `-o` directory.* Not causal: `-###` runs nothing.
- *Flags without a link step.* There is no `-c` or `-E`, so the full pipeline would print.
- *A missing source file.* That gives rc 1, a different label.
- *`/usr/bin/gcc` not being GNU gcc.* This is the one alternative the worker did not list, and it would give the same label: clang quotes everything, so v9 would have parsed `clang` and `ld`. It is ruled out by documents: the image readme lists the `gcc` 4:13.2.0-7ubuntu1 package and GNU C 13.3.0, and the inventory's `gcc --version` showed Ubuntu 13.3.0 on the previous image.

**Ubuntu packaging (new, from public packaging source).** Ubuntu does not change the quoting.
- The noble-updates head of `gcc-13` is 13.3.0-6ubuntu2~24.04.1, the same version the inventory saw.
- Its `git-updates.diff` is `b71f1de6..cc2c50b1949` and does not touch `gcc/gcc.cc`.
- Seven Debian patches touch `gcc.cc`: `gcc-distro-specs`, `gcc-as-needed`, `gcc-as-needed-gold`, `gcc-ice-dump`, `gcc-ice-apport`, `cross-install-location` and `gcc-search-prefixed-as-ld`. None of their hunks touch the `-v`/`-###` printing block. The `gcc-ice-dump` hunk inside `execute()` is the ICE-repro condition only.
- I scanned 57 of the 133 patches: every `gcc-*`, `pr*` and `cross-*` patch plus other driver candidates.

**Evidence class:** measured-spike (label, timing, inventory paths) + official-docs + inspected-code (upstream source and Ubuntu packaging) + derivation (synthetic reproduction).

**Remaining uncertainty.** The image's dry-run bytes were never exported, and the exact gcc-13 revision on 20261101.360.1 was not observed. The worker's "PARTIALLY VERIFIED" status is honest. The Ubuntu-patch limit it disclosed is now closed by my reads.

## 3. The compiler correction: PARTIAL

**`-print-prog-name`** (`surface.py:231–245`).
- `cc1` and `collect2` must come back as one absolute line, otherwise `compiler_internal_unresolved`. There is no `PATH` fallback.
- `gcc.cc` 8669–8670 (`find_a_program`, then `printf`) is the same lookup `execute()` uses (3275). The recorder and `run.mjs` both run `/usr/bin/gcc` with no `-B`, `GCC_EXEC_PREFIX` or `COMPILER_PATH`, so they get the same answer.
- The Debian prefixed-as/ld patch changes `file_at_path` for both paths alike.
- `as` and `ld` keep a bare name resolved on `/usr/bin:/bin`, matching the driver's `execvp` and collect2's `cpath`-then-`PATH` search. A relative path containing `/` refuses.
- `run.mjs`'s `PATH` puts `vendor/node/bin` first, but that directory holds only `node`: `supply` extracts only `node/bin/node`, and the archive's `bin/` has `node`, `npm`, `npx` and `corepack` (`node-inspection-v8.json`). So nothing shadows `as` or `ld`.

**`-print-file-name`** (lines 247–253). The answer must be absolute and one line.
- All 8 PIE and non-PIE start files appear in the Ubuntu noble `libc6-dev` and `libgcc-13-dev` file lists.
- Inventory commands 13–20 returned absolute paths.

**`-M`** (lines 254–261). The first token must end in `:`, and any relative or escaped token refuses.
- My synthetic wrapped rule passes, and a make-escaped space refuses.
- `relay.c` defines `_GNU_SOURCE` and includes only `<…>` headers.

**The `-###` cross-check** (lines 262–293). I built synthetic lines from GCC's own rule.
- Both quoting forms parse, with exact argv round-trip on the cc1, as and collect2 lines.
- Spaces, `"`, `\`, empty arguments, `=`, `#`, `~`, `!`, backticks, `*` and tabs all round-trip.
- **One divergence:** GCC writes `$` as `\$`, and POSIX `shlex` keeps that backslash inside double quotes. No argument in this compile contains `$`. A `$` in a program path would refuse as `missing:`, and one in an object path would be skipped, so nothing is ever silently mis-recorded. This is cosmetic.

**Recording a disagreement without refusing.** For programs this is acceptable: `cc1`, `collect2`, `as` and `ld` each have a primary record that refuses on failure, and the dry-run programs are hashed too.
- **The gap:** `liblto_plugin.so`, which `ld` loads during `run.mjs`'s link, is recorded **only** from the dry run's `-plugin` token (lines 278–281; `gcc.cc` 9084–9090, an `exec_prefixes` and `R_OK` lookup).
- If the cross-check sees no collect2 line (`commandLines` 0 or unparsed lines), the plugin and its `ldd` closure go unrecorded. `agree` becomes false and the run continues.
- In that branch the code departs from Q-44: "a family or file that cannot be recorded is a typed refusal". It is not hidden: collect2 appears in `programDisagreements`, `dryRunOnlyFiles` is empty, and both are exported in `diagnostics.compilerCrossCheck` and `platform-surface.json`.
- On the verified format the plugin is recorded, which is why this is PARTIAL and not FAIL.

**What else the compile uses.**
- Everything gcc runs or reads during the compile (gcc, cc1, as, collect2, ld, the headers, the start files, `libgcc.a`, the `libgcc_s.so` and `libc.so` linker scripts and `libc_nonshared.a`) has a primary record.
- `libc.so.6` and `ld-linux` are recorded through the loader and `ldd` closures.
- `libgcc_s.so.1` is recorded only incidentally, through other closures (for example the runner's node24). That scope is unchanged since v8.
- `lto-wrapper` does not run, because there are no LTO objects.

**Flags.** `run.mjs:211` uses `-std=c11 -O2 -Wall -Wextra` on the same `relay.c`, the same flags as the recorder's declaration. The differences are only the `-o` target, cwd, the `PATH` prefix, `HOME` and `TMPDIR`. None of them changes which programs, headers or libraries are selected.

## 4. Self-diagnosing refusals: PASS

**Stream bounds** (`surface.py:19–29`).
- Each stream keeps at most 4 KiB: the whole stream, or its first 1 KiB and last 3 KiB, plus the full byte count and SHA256.
- My synthetic 10 KB stream keeps its trailing collect2 line. The worst-case JSON is about 22 KB per stream, so `qualification.json` stays under about 100 KB.
- A stream matching `gh[opsur]_…`, `github_pat_…` or `authorization: basic|bearer` is withheld entirely.

**Diagnostic fields** (lines 44–49). The reason (≤512 chars), the family and step, the context and `lastQuery` (argv, outcome, rc, bounded streams, timeout).
- Context entries are bounded: printed answers ≤512 chars, ≤16 `-M` tokens, ≤8 unparsed lines of ≤256 chars, the ancestry as pid, exe basename and ppid.
- `prepare.py:75–79` and `:107–117` export `diagnostics.platformSurface`, `consequentialFailures` and `compilerCrossCheck`.
- `acquire.py:384–385` adds a cause of ≤512 chars. `run.mjs:31,61` adds a detail of ≤512 chars, and the other `refuse()` output is unchanged.

**No environment capture.** Every query runs with `env=dict(SAFE_ENV)` (line 86). The only declared values that can appear are the names of missing image-identity keys (line 195) and the `S1R1_RUNNER_WORKSPACE` path (line 336).
- That path is a non-secret single value. It makes the report's "no diagnostic code reads an environment" slightly overstated, but nothing dumps an environment.
- The job has no secrets, and checkout removed its credentials before the spike steps (`job.log` 135–161).

**Export.** All three refusal files are existing `fixedJSON` names; the artifacts block is unchanged, at 39 names. 39 + 447 = 486 files, within the 1,024 limit.
- `finalize.py` is unchanged (`40220817…`) and runs under `always()`.
- Run 1 measured this path: it exported `qualification.json` after its bootstrap refusal.
- The bounds hold: 16 MiB per file and 20 MiB minus the 256 KiB hash reserve in total.

**Residual, inherited from v8.** A non-MALFORMED exception, for example `struct.error` from `elf_dynamic` on a truncated ELF, escapes `prepare.py` untyped (exit 1, a traceback in the job log).

## 5. The other first-run parsers: PASS

| Parser | Judgement |
|---|---|
| `ldd` | **Justified.** glibc 2.39 `ldd.bash.in` 159–188 and inventory commands 28–47. Only `PT_DYNAMIC` ELFs are queried, "not found" refuses, and vdso and static-pie lines are skipped. |
| `git --exec-path` | **Tightened** (line 302). git v2.56.0 `git.c` 178–183 `puts()` one line; the job log shows git 2.56.0. |
| `-print-file-name` | **Tightened** and justified (§3). |
| `-M` | **Corrected** (§3). |
| `Runner.Worker` and listener | **Justified.** `proc_pid_stat(5)` comm parse; the walked chain is now in the diagnostic. Resolved paths tolerate a `bin.<ver>` symlink layout. |
| `/proc/self/maps` and stat | **Justified.** The strict maps parse of Python already passed on the real image in run 1 (v9 line 163 precedes line 171). |
| gpgv status and VALIDSIG | **Tightened.** GnuPG 2.4.4 `DETAILS` 487–523: `[4]` is sig-timestamp and `[11]` the primary fingerprint, and the ISO form is detected by `T`. |
| os-release and image identity | **Justified.** Passed on the real image in run 1. |

No parser is likely to fail. The least-evidenced remaining steps are the runner layout (`externals/node24`, `_actions`) and the never-run acquisition and session. They are self-diagnosing: the bootstrap ones in full, and the later stages through the reason plus a bounded cause or detail, and `acquisition-openpgp.json`.

## 6. Branch and workflow: PASS

**Branch.**
- `admission.json:4` is `refs/heads/codex/spike-s1r1-linux-r2`, and `consumedBranches` (lines 5–7) records the first branch.
- The trigger is on draft line 12 and the job condition on line 20.
- `prepare.py:45` compares `S1R1_BRANCH`, which W lines 49 and 74 pass, in both bootstrap and full.
- `session.py`, `run.mjs` and `acquire.py` bind no branch.

**Draft against v9.** The only changes are the new comment on line 2, the trigger and the condition. The placeholders are intact: `UNAPPROVED` on line 24, the sentinel on line 43, `UNAPPROVED_SOURCE_COMMIT` on lines 30, 50 and 75, and line 7 is a comment. The draft is 118 lines, 6,165 B.

**Remote** (git ls-remote): the r2 branch does not exist, and the consumed branch is still at `7810ef45`.

**Deadlines:** 3 × 60 + 192 + 1,212 = 1,584 s, leaving 216 s of the 30 minutes. The 10 added queries fit inside the same hard 60 s budget.

**Cost** (recomputed): 36 × 0.006 + 22,020,096/1e9 × 169/672 × 0.25 = USD 0.217384448, under the USD 0.25 ceiling.
- Spent: 0.0060023415 + 0.0060002399 = USD 0.0120025814 (resource-log rows 321 and 339).
- Remaining USD 0.9879974186; USD 0.7379974186 after the reservation.
- My `budget-status --plan S1r1=0.25` run exits 0.

## 7. Regression: PASS

**Unchanged by hash:** `integrity.py`, `session.py`, `finalize.py`, `inventory.py`, `supply.json`, `package.json`, `provider-*.json` and every file under `inputs/`.

**Touched files, reviewed:**
- `acquire.py`: two hunks only (lines 62–67 and 383–385). The OpenPGP acceptance of valid forms, xz and tar are untouched.
- `run.mjs`: lines 31 and 61 only, still 364 lines. Only literal-string callers, and the output is identical when no detail is passed. The matrix, validity, broker, stop and census logic is untouched.
- `surface.py`: `maps`, `maps_record`, `walk_bundle`, `elf_dynamic`, `Recorder.file` and `verify_unchanged` are unchanged. The other families gain only `at()`/context and the git exec-path check. `post_session` and drift are unchanged.
- `manifest.json`: only the schema, the status and three notes changed. The census stays 447/0/16/36/20.
- Workflow steps: identical.

**Integrity chain:** run 1 measured that it passes on the runner. There was no `not_authorized`, `branch_mismatch`, `reviewed_source_checkout_mismatch` or `source_digest` refusal.

The three changed Python files parse under the 3.12 grammar (`ast` only).

## 8. Records: PASS

**F8** honestly records the refusal as the first execution's result, with nothing measured, and keeps the status split: the refusal and the mechanism VERIFIED, the image's output format inferred.

**Registers and observations.**
- The proposals stay at `current-register-proposals-v6.md`, unchanged (`d832fc1a…`).
- No findings or obligations rows changed; csvcheck finds 0 new rows.
- No observation is satisfied and no REQ is emitted.

**Read-log correction.** Row 86 (21:40:16Z) is appended, not edited, and it is accurate:
- rows 84–85 record only the identity hashes of `session.py` and `supply.json`, and those hashes match the current files;
- neither file is cited for content anywhere in v10.

**Coordinator-side discrepancy (minor).** The ledger line at 21:09:12Z and the fresh-worker prompt (line 19) say "7 GET captures". There were 11: read-log rows 9–19. The worker's count of 11 is correct.

## 9. Readiness for new exact C/W: PASS — YES

There is no defect that must be fixed first.

**Residual first-run risks.** Every one of these could stop the second run before any measurement, and each ends in a typed 97/98 refusal:
- **bootstrap:** the new `-print-*` and `-M` answers; `git-remote-https`; `gpgv`, D-Bus and the shells; the `Runner.Worker` ancestry and the `node24` and `_actions` layout; the `ldd` closure; the record bounds;
- **acquisition:** the gpgv status variants and the signature-age floor; the nodejs.org download, digest, xz and tar; the strict maps snapshots; the 180 s deadline;
- **full stage:** re-verification and the resolution;
- **session before any cell:** the Node identity, the maps start, the fixture root, the oracle-fixture check and the relay compile.

**Lower-probability issues outside that list:**
- the untyped `struct.error` (§4), inherited from v8;
- the plugin gap when the cross-check fails (§3).

**Would r2 be bounded, useful and not refusal-only?** Yes, assuming the image behaves as documented. It is one job, attempt 1, at most 30 minutes, at most 20 MiB of artifacts, and about USD 0.217 modelled. The compiler step is now independent of the display format, and any refusal is now self-diagnosing.

**C fill-in.** C's parent must be a commit whose spike tree equals `e0915631`'s. C changes only two files:
- `admission.json`:
  - set `"authorized": false` to true;
  - replace the two-item `unresolved` block with `"unresolved": []`;
  - set `sourceHashes["supply.json"]` from `4dee32b1…` to `f8365f697dbb91773bfea3cf86104334cfba012a229f1caa48fc6b11344d8969`;
  - keep the branch, schema and `consumedBranches`.
- `supply.json`: set `"authorized"` to true. Expected: 3,577 B, `f8365f69…`.

The expected C admission is 24,918 B, SHA256 `980fde8dee3cc0ac95b61a172ba83647a39bcbc42835d7db0af812a852b728d2`. I computed it in memory with run 1's exact edit pattern, which reproduces run 1's `15c689bb…` byte-exactly on the v9 bytes. The coordinator must recompute it from the actual C bytes.

**W fill-in.** W is a child of C that adds only `.github/workflows/s1r1-linux.yml`, equal to the v10 draft with these edits:
- line 24: `UNAPPROVED` becomes the C admission digest;
- lines 30, 50 and 75: `UNAPPROVED_SOURCE_COMMIT` becomes C's 40-hex SHA;
- keep the line-43 sentinel and the line-7 comment, and never global-replace.

The result is 6,267 B and 118 lines, and only lines 7 and 43 still contain `UNAPPROVED`. One push then creates `refs/heads/codex/spike-s1r1-linux-r2`, after fresh pricing, budget and sweeps, the exact-commit review and the operator's approval.

## Network receipts (shell GET only; stamps from `date -u`, 2026-11-09; SHA256 of the response)

**Re-checks of the worker's captures**

| Stamp | Request | Bytes | SHA256 |
|---|---|---|---|
| 21:46:41Z | `git ls-remote https://github.com/gcc-mirror/gcc 'refs/tags/releases/gcc-13.3.0*'` | — | `58b3c6f849cd2b2e7250798891df2052d6f3450170bd5c723659a75455db3105` (= capture; peeled `b71f1de6`) |
| 21:46:45Z | `curl https://raw.githubusercontent.com/gcc-mirror/gcc/b71f1de6e9cf7181a288c0f39f9b1ef6580cf5c8/gcc/gcc.cc` | — | `c260c6321fb3852df326618d18642a3c795a8886c285db71acde6a97fd031b0a` (= capture) |
| 21:46:45Z | `curl …/b71f1de6…/gcc/doc/invoke.texi` | — | `3ab161e45b6ebbed8e2f60b40669f9cef134e92d7306400eae2ffd36dc9ef875` (= capture) |

**Ubuntu packaging and remote state**

| Stamp | Request | Bytes | SHA256 |
|---|---|---|---|
| 21:55:32Z | `curl 'https://git.launchpad.net/ubuntu/+source/gcc-13/plain/debian/changelog?h=ubuntu/noble-updates'` | — | not hashed: truncated by my local pipe (curl rc 23), unused |
| 21:55:33Z | `git ls-remote https://git.launchpad.net/ubuntu/+source/gcc-13 'refs/heads/ubuntu/noble*'` | — | not hashed; noble `d0dc8f92…`, noble-updates/-security/-proposed/-devel `f461761292bd7511cea2252c70e45f43fb6b22ca` |
| 21:55:42Z | `curl '…/gcc-13/plain/debian/changelog?id=f461761292bd7511cea2252c70e45f43fb6b22ca'` | 796,565 | `7701d2b1283fbf968f79e54de0e5f3522b736f3687ea4eb8496b1ff52b4a76e0` |
| 21:55:57Z | `git ls-remote https://github.com/gcc-mirror/gcc 'refs/tags/releases/gcc-13.4.0*'` | — | `0ec7b900dc918a2818a3f134aadeedb2cd2cafb8a484eb43931a4ab8680993cb` (unused) |
| 21:55:57Z | `curl '…/gcc-13/tree/debian/patches?id=f461…'` | 81,855 | `f94a5afad0b47930a1d6a63b97f660df9d9bd6ab9e196143fc3a355e01ef4e31` (133 patch names) |
| 21:56:15Z | `…/plain/debian/patches/git-updates.diff?id=f461…` | 464,763 | `d4ff0b3be1a4630f8e2ee8d1c631bc7fe1272dc71a9a4816fc044fa96e063eb4` |
| 22:03:22Z | `git ls-remote origin 'refs/heads/codex/*'` (github.com/SteveVitali/Heniochos) | — | `b91420ee193c10e6831405f2e366b3b99b09188d91d2e30e8c5be50af8b8a58b` (inventory branch, linux branch at `7810ef45`; no r2) |

**Individual Debian patches.** Each URL is `https://git.launchpad.net/ubuntu/+source/gcc-13/plain/debian/patches/<name>?id=f461761292bd7511cea2252c70e45f43fb6b22ca`.

| Stamp | Patch | Bytes | SHA256 |
|---|---|---|---|
| 21:56:05Z | gcc-verbose-lto-link | 358 | `357e6581ae291ee102bbcaa4dd9df10e86f89e424d1e5be210b621183d2745fa` |
| 21:56:06Z | gcc-search-prefixed-as-ld | 1,366 | `7ec5fb60d1e42c346a2381f10c7ce561a9ccb2ec74e45807c83328f4f81a4090` |
| 21:56:29Z | gcc-distro-specs | 17,113 | `22e7b3c4e7a3437c456bae439501f97c560460b46670700d9e09aafa032ef072` |
| 21:56:30Z | gcc-driver-extra-langs | 1,111 | `ac5a6a7bf051708f917c59d9736b83cc65740168bc240147f94af67d13ad272d` |
| 21:56:31Z | gcc-multiarch | 11,141 | `18022b0748f43bf018eea1916b4f11bca68daad7ce8ecf076e4e103a1acba0e8` |
| 21:56:31Z | gcc-multilib-multiarch | 5,721 | `b5d6ba4e2831fd8f4614381ef1da42e38fb3744e0e3782d5c1e650b192ab4837` |
| 21:56:32Z | gcc-as-needed | 11,789 | `f2145cce7b9633be112cb7961f92c85434cf7cca28a93cc9ce4b038ff1c0bbc4` |
| 21:56:33Z | gcc-as-needed-gold | 4,492 | `8bb7658a5fef8d262535b4507295bfd9f62fa973a27ec08e2a8be6650ae0d70d` |
| 21:56:33Z | gcc-hash-style-gnu | 5,837 | `b994015da754fdc89c4654181d4ba26fa4d63cf89ae1d0b0b2322cd6eeee0aa0` |
| 21:56:34Z | gcc-ice-dump | 3,388 | `530cdb9a70740c8c3d6029ece09205cd92b6dab3676530cbd4dfbd1b57587e36` |
| 21:56:34Z | gcc-ice-apport | 1,177 | `89c0a21abc34c5f320a32cc0f07ecc46a6d9ebb9e0656e560b103530f594a841` |
| 21:56:35Z | gcc-textdomain | 2,712 | `85f819e014b708635e695002fb323da73ea72996de8e4c4fa3fc308e3e6300dd` |
| 21:56:35Z | gcc-foffload-default | 4,196 | `e1bd3bfe68414470018d4f24ec0d0af3bab685901b103b70cd40490e874d7aaf` |
| 21:56:36Z | gcc-force-cross-layout | 2,090 | `2d71d1b68a28e5980cfb55a49aab1321dac31756dcfa2c95438c306b3f140aac` |
| 21:56:36Z | gcc-target-include-asm | 791 | `d5162f826158aee096e1f699e6cce6a8adf74291cf28c5dfe038dae5d16da849` |
| 21:56:37Z | gcc-auto-build | 592 | `183ec477fec9aa8a96d655e1b19d9842b3fdc3640b4c29528466772ca0f635a3` |
| 21:56:38Z | gcc-gfdl-build | 1,741 | `6a9344c1498dfa2cdb47e02bac1991e2e120d277ceddd06c6da62a371354df8a` |
| 21:56:38Z | gcc-vhdl | 605 | `af8f5448ab8487d6596b10211f073cd56412db49f293e8a3ebf76cf184939ff5` |
| 21:56:39Z | ignore-pie-specs-when-not-enabled | 1,585 | `0b0f6143314c43c42bf0393932dd969d747c539be5f4045247e7e7d9c492553e` |
| 21:56:40Z | pr99832-distro | 1,366 | `3c6f7a52bacdedb4c235d3f56761fecabd47afa050e792fbb205d29bf0c2e69f` |
| 21:56:40Z | canonical-cpppath | 768 | `4bf530e452c8d13c6199cb191d0ce94f3ae44f2b28cbaf06c0739812c4528bb4` |
| 21:56:41Z | cross-fixes | 1,758 | `55bfa5116e4e4aaf0f19cd2ccc39a0e2651dd188d3aa4163520fdd6f09388226` |
| 21:56:42Z | cross-install-location | 22,890 | `9e943d2ea5dbabe60ee30a3cd08384874ce7c933ed233018871dbb568275eeb3` |
| 21:56:42Z | cross-biarch | 4,537 | `4539a027bc28dea101f968f4260d55f596ac86f35e19f43d99090d09b3e8cb37` |
| 21:56:43Z | cross-no-locale-include | 580 | `f0fcb28e5324f14e2ebf68a5e0e750e79158f559cf4735c0df599d1b8acf2187` |
| 21:56:43Z | note-gnu-stack | 3,266 | `8339552b0d1ffee7e60f330ac7aff380cd1615de4b549bd2d3f1949e3164ba9b` |
| 21:56:44Z | ada-gcc-name | 10,800 | `fe7721c2677380a2f9c3aee86d930f78e8101fbaadccc35843fb218649dc3e1e` |
| 21:56:45Z | ada-verbose | 2,233 | `08d15a9726f9f4d2edaaf4ed1466869b513d93da763d8bdd2d13a7fd6ee31c3f` |
| 21:56:45Z | rust-enabled | 744 | `3587254473e9f0b3191cc8ca66fcb546f61735cef968d5003b4623ddbdbf8360` |
| 21:56:46Z | dwarf5-revert-default | 886 | `99d69adaed301f2e745eebce16e5c5ec996a963ba14142dff56bd05debc83814` |
| 21:56:56Z | pr100067-revert | 5,506 | `d7c086be304a34adc0fc375a108f9eec48ca03ffa730cbe4dac0c435bcc5aeae` |
| 21:56:57Z | pr104290-followup | 478 | `7f5f7923ba318ed6d519d2a46ad0e4f48d164aaca6595edf3f78db2f5ac85fd9` |
| 21:56:57Z | pr107475 | 370 | `b4cc88cc20723ca6b6a1b0fdeb9708c5bc5a838f450b7dd3f2583452dc3a0bd6` |
| 21:56:58Z | pr110934 | 3,661 | `632225848c2a95180b6caccf8ef2865a4457a09b5147810758ffa2a4e9c90105` |
| 21:56:58Z | pr113030 | 2,117 | `e05596d8340161aac67919d3585d81261c3808b50aa7ce35497a18616c504199` |
| 21:56:59Z | pr11897 | 2,212 | `c0d6b4ea127e970b3f6771ca260ffe6376c50931dbbe63e48fa33501816b69a5` |
| 21:56:59Z | pr39491 | 3,067 | `063b444c5934839c567ca5c6bed3b4f261fb0b1032493de41a26d60e4da90387` |
| 21:57:00Z | pr66368 | 875 | `bd13defa60e4720dc4af31f6e754809b0fddf4cc715ac52d0af4390860d37872` |
| 21:57:01Z | pr67590 | 1,197 | `fbabda522ec79a5c479ccd6c609897545cd9fbf26c48174fab525102837a1cee` |
| 21:57:01Z | pr67899 | 941 | `dc101ca9dcffb64760e4eaf3f17f031d8f68a38ac42c770ef696c7ed179c1b98` |
| 21:57:02Z | pr79724-revert | 722 | `579eb20f3962ce2d0994cf995e4ed4857af269e5293855575e42e22f2adfded2` |
| 21:57:02Z | pr81829 | 8,647 | `b7aeb12d9fe1f4707b322c04acc7495f45b53aeecc84e2164df7d53729a739a0` |
| 21:57:03Z | pr87808 | 1,684 | `fce0bbfd3154f16c28f957a46fb71c59321e64f0ce19c5d1c61e3c771b5d1506` |
| 21:57:03Z | pr88552 | 1,418 | `a143fb39e76dae769cd65ab63ab9ce5a17b0775916ed62da54653ca639291fc7` |
| 21:57:04Z | pr94253 | 2,042 | `90eb3d06db3abb4e1e40f20b4cdf88ca71ad72f6ecdae8bbb2fd42a8fb8b99ff` |
| 21:57:04Z | config-ml | 1,667 | `243bcbf1148ebc5ec860bbea0dec588fffab35692a0700723becc58e7e89f729` |
| 21:57:05Z | bootstrap-no-unneeded-libs | 1,234 | `992812bf94a94fcf122b099ca5c88d3a130d0acf10906be35ab1fa0d78288609` |
| 21:57:05Z | skip-bootstrap-multilib | 844 | `3f77d1bb0f40f9cb7afcfa15449992753d8801e6c3c538f7526177c2482cb3c7` |
| 21:57:06Z | hurd-changes | 649 | `468a5006bb9c09228a5b3cf8f6f27f26ed9ed5bf8c05062b905582276a5a7da2` |
| 21:57:07Z | sys-auxv-header | 1,117 | `bb2b1210ff1bb8d73988bd657ed4121ac4335d1e433fb1dd4416deb8a90a6615` |
| 21:57:07Z | toplevel-add-gprofng | 31,074 | `999132b3927bf84f6f066dfa7c38ca2b4fa466d11622d69edebd982241af45b1` |

Repeat GETs returned identical hashes: the seven `gcc.cc`-touching patches again at 22:04:44Z–22:04:49Z, for hunk-range inspection, and `gcc-ice-dump` again at 22:05:03Z (3,388 B, `530cdb9a…`).

## Conduct

**Read-only throughout.**
- I wrote, created and deleted no file. All tests ran on synthetic in-memory data through Python standard-library stdin scripts, and they transcribed the parse rules rather than importing spike code.
- The tool harness spools long command output to its own temp directory outside the repository; I did not choose or use those files.

**Never touched:**
- `.env` and `local-only-docs/`. I did not run the confidentiality or secrets sweeps, because both read those paths.
- Spike, oracle or worker test code: none was executed or imported. Parsing was `ast` only.
- Installs, compilation, Docker, workflows and agents.

**Read-only commands I did run:**
- `node docs/planning/tools/budget-status.mjs --plan S1r1=0.25`, after confirming by grep that it writes nothing and does not read `.env`;
- git `rev-parse`, `log`, `diff`, `show`, `ls-tree`, `cat-file`, `branch` and `ls-remote` only. The main repository is a full clone, and no partial-clone read was needed.

**Network:** shell GET only, as listed above. No webfetch or web_search was used, and I asked the operator nothing.

## Overall answers

**(a) Source correctness.** The v10 source is correct for its purpose.
- The diagnosis is independently re-derived and now also closed on the Ubuntu side.
- The compiler record no longer depends on the display format. `-print-prog-name`, `-print-file-name` and `-M` match GCC's documented and implemented behaviour, and the same flags and lookups as `run.mjs`.
- The diagnostics are bounded, use only existing export names and capture no environment.
- The parser hardening is sound, the branch is retargeted everywhere it binds behaviour, and nothing previously passed has regressed.

**(b) Ready for new exact C/W: YES.**

**(c) Defects and residual risks.** No defect must be fixed first.
- **PARTIAL (item 3).** When the cross-check fails, the LTO plugin that `ld` loads goes unrecorded without a typed refusal. This conflicts with Q-44's typed-refusal rule in that branch. Two remedies, neither blocking:
  - Recommended for the r2 packet: if `crossCheck.agree` is false and `dryRunOnlyFiles` contains no `-plugin` object, treat the compiler family as incompletely recorded and the relay-dependent cells as not attributable.
  - Optional, for any later version: refuse when the dry run yields no collect2 line or no plugin.
- **Minor:**
  - the `shlex` `\$` divergence (§3);
  - the overstated "reads no environment" wording (§4);
  - the inherited untyped `struct.error` (§4);
  - the coordinator's "7 GET captures" undercount, which an appended ledger line could correct.
- **Residual first-run risks:** those listed in item 9. All of them precede measurement and all are typed and now self-diagnosing.

This review is not unit acceptance and not push permission. Both gates are false and STOP-PAID is exact.

## Coordinator record — 2026-11-09T22:10:27Z

This copy reproduces the reviewer final reply byte-exact above this heading; the original is docs/planning/work/_coordinator/S1r1-v10-source-review-verbatim-2026-11-09.md (SHA256 2038f861cc83e54e086a4d4e2c8019dcd59f9bcc099480976799fcadb9de9a34, 31,726 bytes). Reviewer context 96cdd8cd: fresh subagent_general chain, all 109 assistant nodes claude-opus-5-5-xhigh, held without reads until runtime verification, started 2026-11-09T21:44:15Z. Disposition of the item-3 partial (non-blocking per the review): adopted as a post-run attribution rule in the r2 packet. If the compiler cross-check reports agree=false and no -plugin object was recorded, the compiler family counts as incompletely recorded and every relay-dependent cell (broker, FD, death and latency) is not attributable. Correction to the 21:09:12Z ledger line: the interrupted v10 turn left more than 7 GET captures, as the checkpoint lists. Source-preparation review only; not unit acceptance; STOP-PAID unchanged.
