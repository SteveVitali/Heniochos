# S1r1 phase-2 source revision v10 — correct the first-run refusal and harden the other first-run parsers

Recorded: 2026-11-09T21:33:30Z. READY FOR INDEPENDENT SOURCE REVIEW ONLY. This is not unit acceptance, not a final-acceptance repair, not execution approval and not a push permission.

**Inputs.**
- The v10 direction (SHA256 `1ca198c1…`) and the fresh-worker prompt (`a33ce011…`), which binds the v8 fresh-worker rules (`1745d852…`) and the v7 rules.
- DECISIONS Q-44, addendum 2026-11-09 "correct and re-ask after the refused run".
- The run record `docs/planning/reviews/2026-11-09_S1r1_phase2_run.md`, the retained job log (`3a48f38b…`) and the exported artifact under `docs/planning/work/S1r1/phase2-run-42695590201/` (read-only).
- The frozen v9 checkpoint `21f0ab17…`.

**Worker.** A fresh Devin `subagent_general` context, started after an operator-side interruption cancelled the earlier v10 worker. I kept its partial WIP (2 heartbeats, 19 read-log rows, 11 GET captures) and re-verified its diagnosis instead of relying on it. The coordinator verifies my runtime from the launcher record.

**Scope.** Public GET reads of documentation and source only, all saved under `docs/planning/work/S1r1/recovery/v10/raw/` with stamps and SHA256 in `source-read-log-v10.jsonl`. No spike code ran anywhere, nothing was installed or compiled, and the retained v8 content captures were not reopened. Both gates stay false and STOP-PAID is unchanged.

## 1. Diagnosis of the refusal (direction item 1)

**Finding.** The v9 recorder parsed `gcc <flags> -### inputs/relay.c` and kept only the lines that start with ` "` (v9 `surface.py:174`, held in `v10/before/surface.py`). GCC 13.3.0 prints a driver argument without quotes when it contains only alphanumerics and `./-_`. The image's `cc1` and `collect2` paths contain nothing else, so every command line began with a bare path and was skipped. No program was parsed, and `{'cc1','collect2'} <= set()` raised `compiler_internals` at v9 `surface.py:183`.

**Status:** PARTIALLY VERIFIED.
- The mechanism is VERIFIED. It comes from GCC's own documentation and source at the release tag, and a synthetic reproduction confirms it.
- That the image's stderr had exactly this form is inferred, not observed. The run did not export the dry-run bytes.

**Evidence class:** official-docs + inspected-code + measured-spike (run label and timing; inventory-observed paths) + derivation (synthetic reproduction).

**Evidence.**
- *GCC documentation.* `gcc/doc/invoke.texi` lines 2017–2020 at `releases/gcc-13.3.0` (peeled `b71f1de6e9cf7181a288c0f39f9b1ef6580cf5c8`) reads: "`-###` Like `-v` except the commands are not executed and arguments are quoted unless they contain only alphanumeric characters or `./-_`."
- *GCC source.* `gcc/gcc.cc` lines 3309–3334 at the same commit (the `verbose_only_flag` branch). Each command is printed as a sequence of ` arg` items. An argument is wrapped in `"…"` (with `\` before `"`, `\` and `$`) only when it holds a character outside `[A-Za-z0-9_/.-]`. Everything goes to `stderr`.
- *The image's paths.* The retained inventory run 41803735747 (`docs/research/S1r1_artifacts/inventory-run-41803735747-v5.json`, `3eaac7db…`) was taken on image 20261026.354.1 with `gcc (Ubuntu 13.3.0-6ubuntu2~24.04.1) 13.3.0`. Commands 7–8 printed `/usr/libexec/gcc/x86_64-linux-gnu/13/cc1` and `…/collect2`, and commands 9–10 printed the bare `as` and `ld`. None of these contains a character that GCC quotes.
- *The run image.* The pinned 20261101.360 readme (`v7/raw/image-readme-20261101.360.md`) lists GNU C++ 13.3.0 and the `gcc` package 4:13.2.0-7ubuntu1, Ubuntu's gcc-defaults. On the inventoried image, `/usr/bin/gcc` resolved to `x86_64-linux-gnu-gcc-13`.
- *Synthetic reproduction.* `v10/parser-format-test-v10.py` (16/16) applies a Python transcription of `gcc.cc` 3309–3334 to argv lists modelled on those paths. On the documented format the verbatim v9 filter yields **0** programs, which reproduces the refusal. On an all-quoted format it yields `cc1`, `as` and `collect2`, so v9 accepted only the older form.

**Alternatives eliminated** (from the code order and the exact refusal label; the job log shows `prepare.py bootstrap` started at 20:43:05.0745Z and the refusal line at 20:43:05.2049Z):

| Hypothesis | Label it would have produced | Verdict |
|---|---|---|
| `query()` non-zero exit or output over 256 KiB | `query_rc_or_bound:gcc -std=c11` | not observed |
| process start failure | `query_failed:gcc` | not observed |
| timeout or budget | `surface_deadline` or `query_timeout:gcc`; a 20 s wait does not fit inside about 130 ms | not observed |
| non-UTF-8 output | `platform_surface_unrecorded:UnicodeDecodeError` | not observed |
| wrong stream | the same label, but `gcc.cc` prints `-###` to `stderr`, which v9 read (`stream='stderr'`) | refuted by inspected code |
| `SAFE_ENV` (`PATH=/usr/bin:/bin`, `LANG=C`) | GCC finds `cc1` and `collect2` through its own prefixes, not `PATH`; inventory commands 7–8 ran with the same `PATH` and `LANG` | not causal |
| `-o out/relay-dry-run` | `-###` runs nothing, and `out/` exists anyway (`prepare.py:5` creates it) | not causal |
| `-###` line format | exactly `compiler_internals` | **supported** |

**Also shown by the refusal point.** Every step before the compiler parse passed on 20261101.360.1:
- the image identity variables and `/etc/os-release`;
- the Python executable and the import of all 29 declared standard-library modules;
- the hashing of every loaded module file;
- the strict `/proc/self/maps` record;
- the `/usr/bin/gcc` record;
- the `-###` query itself.

This is a derivation from the code order (v9 `surface.py` lines 143–171) and the label. It is not a separate observation.

**Counter-evidence and limits.**
- Ubuntu's Debian patch set for gcc-13 was not inspected.
- The exact Ubuntu revision on 20261101.360.1 was not observed.
- The v10 correction does not depend on either point: it no longer relies on the dry-run format (§2).

## 2. Format-independent compiler record (direction item 2)

**Primary resolution** (`surface.py` 221–261; the declaration's `families.compiler`):
- **Internal programs.** `internalPrograms` `cc1` and `collect2` come from `gcc -print-prog-name=<p>`.
  - That option runs the driver's own `find_a_program` (`gcc.cc` 8669–8670 and 3073–3092), which `execute()` also uses to locate the programs it runs (`gcc.cc` 3275).
  - GCC prints the bare name when its search fails, so a non-absolute or multi-line answer is the typed refusal `compiler_internal_unresolved:<p>`. An internal program is never looked up on `PATH`.
  - The inventory observed the absolute answers.
- **`as` and `ld`.** These keep `-print-prog-name`, with a bare name resolved on `/usr/bin:/bin`, as before. A relative path with a `/` refuses.
- **Library and start files.** These come from `-print-file-name` (`find_file`: the absolute name, or the bare name when the file is not found, as inventory command 12 shows for `include-fixed`). A non-absolute answer refuses as `compiler_library:<name>`.
  - The new `startFiles` declares both the PIE and non-PIE variants: `Scrt1.o`, `crt1.o`, `crti.o`, `crtbeginS.o`, `crtbegin.o`, `crtendS.o`, `crtend.o` and `crtn.o`.
  - All eight are in the Ubuntu noble `libc6-dev` and `libgcc-13-dev` file lists (GET 21:23:10Z–21:23:11Z). The inventory saw both packages installed, and its commands 13–14 and 18–20 resolved the non-PIE names.
  - The dry run shows which variant the link actually uses.
- **Headers.** These come from `gcc <flags> -M`, with continuation lines joined (`cppopts.texi` 79–105). The first token must end in `:`. A token that is relative or holds a `\` or `$` (make escaping) is the typed refusal `compiler_dependency_token`, so no path is ever guessed. `relay.c` includes only `<…>` system headers.

**Cross-check only.** The `-###` dry run is parsed in both documented forms: every line that starts with a space, through `shlex`, which accepts bare and double-quoted, backslash-escaped arguments.
- Its programs, start files and `-plugin` are still recorded and hashed. The LTO plugin path comes only from here: GCC looks it up with read permission, which `-print-prog-name`'s executable lookup would not reproduce.
- `families.compiler.crossCheck` records:
  - `commandLines` and `unparsedLines`;
  - the dry-run programs;
  - `programDisagreements`, where `cc1`, `as` or `collect2` is missing from the dry run or resolves to another file than the primary;
  - `unexpectedPrograms`;
  - `startFilesUnusedByDryRun` (informational);
  - `dryRunObjectsOutsideDeterministicSet`;
  - `dryRunOnlyFiles` (the plugin is expected here);
  - `agree`.
- A disagreement is recorded, never hidden, and does not refuse.
- A program that the dry run says the driver will run, and that cannot be resolved at all, still refuses as `compiler_program:<name>`.
- `prepare.py` copies a summary of the cross-check into `qualification.json` `diagnostics.compilerCrossCheck`.

**Budget.** The record adds 2 `-print-prog-name` and 8 `-print-file-name` queries, inside the same hard 60 s bootstrap deadline. The v9 bootstrap reached the compiler step about 95 ms after its first timestamp.

## 3. Self-diagnosing refusals (direction item 3)

**What `qualification.json` gains.** It is already in manifest `fixedJSON` and was exported by the run. On a bootstrap refusal it now carries `diagnostics.platformSurface` (`surface.Recorder.diagnostic`, attached by the `record()` wrapper at `surface.py` 181–189). The diagnostic gives:
- `reason` and `exceptionType`;
- the failing `family` and `step`, set by `Recorder.at` before every family and query;
- `context`: for example the non-absolute answer printed, the odd `-M` tokens, the workspace and root, or the walked process ancestry as pid, exe basename and ppid;
- `lastQuery`: the argv, outcome, exit status and timeout of the last subprocess, with at most 4 KiB of each of stdout and stderr. A stream that fits is kept whole; a longer one keeps its first 1 KiB and last 3 KiB, so the `collect2` line at the end of a dry run survives. Each stream also carries its full byte count and SHA256;
- the number of files recorded before the failure, the elapsed time and the deadline.

`diagnostics.consequentialFailures` lists the `unrecorded:*` and `dependency_closure_missing` entries that only follow from the missing record. For a failure outside `record()`, a minimal diagnostic names the exception type and the stage.

**Other refusal files** (no new exported name, so the manifest's artifact plan is byte-identical to v9's):
- `acquisition-refusal.json` gains a bounded `cause`: the type and at most 512 characters of the immediate cause. One example is the maps snapshot's `Unrecorded` path.
- `run-refusal.json` may gain a bounded `detail`; the session-start maps refusal passes the error message.

**Nothing secret can appear.**
- *No secrets in the job.* The workflow has `permissions: contents: read` and references no secret. Checkout runs with `persist-credentials: false`, and the job log shows it removing its credential config and `includeIf` entries before the first spike step (job log lines 134–161).
- *Minimal environment.* Each spike step starts under `env -i` with only `PATH`, `LANG`, `LC_ALL` and non-secret `S1R1_*` values. Every query runs with the fixed `SAFE_ENV`.
- *No environment captured.* No diagnostic code reads an environment; the static check `item3_no_environment_in_diagnostic` confirms it. Only the fixed `SAFE_ENV` names are stated.
- *Defence in depth.* A stream that matches a credential-like pattern (`gh?_…`, `github_pat_…`, `authorization: basic|bearer`) is withheld entirely, keeping only its byte count and SHA256.

## 4. The other first-run parsers (direction item 4)

| Parser | Real output format, with evidence | Action |
|---|---|---|
| `ldd` (`surface.py` 108–121) | glibc 2.39 `elf/ldd.bash.in` (`bminor/glibc` `ef321e23…`, GET 21:21:19Z): `rtld --verify` 0 or 2 traces, and 1 prints "not a dynamic executable" with exit 1. Inventory commands 28–47 hold the real tab-indented `name => /path (0x…)`, `/lib64/ld-linux-x86-64.so.2 (0x…)` and path-less vdso lines; non-dynamic files gave exit 1. ldd only ever receives ELF files with `PT_DYNAMIC`. | **Justified**, unchanged. "not found" refuses. Step context was added. |
| `git --exec-path` | git v2.56.0 `git.c` line 182 (`a0189536…`): with no value, `puts(git_exec_path())`, one line; `Documentation/git.adoc`. The job log shows `/usr/bin/git` 2.56.0 fetching over HTTPS, so `git-remote-https` ran. | **Corrected:** the answer must be one absolute existing directory, otherwise `git_exec_path`. |
| `gcc -print-file-name` | `invoke.texi` 19909–19913; `gcc.cc` `find_file` (the absolute path, or the name unchanged); inventory commands 11–20. | **Justified.** The check is now `isabs` plus single-line. The start files were added (§2). |
| `gcc -M` | `cppopts.texi` 79–105: one make rule, `\`-newline continuations, target `<base>.o:`. | **Corrected:** the format and tokens are checked strictly (§2). |
| `Runner.Worker` and listener ancestry | `proc_pid_stat(5)` (man7, man-pages 6.19 capture): field 2 is the parenthesised comm, possibly with spaces or `)`, so ppid is the second field after the last `) `. The synthetic test covers a comm with `) ` inside. The worker name and layout rest on actions/runner v2.338.2 source (v8 captures). | **Justified.** The walked chain is now recorded in the diagnostic. The layout itself stays a residual risk. |
| `/proc/<pid>/maps` (`surface.py` `maps`, `run.mjs` `mapsRecord`) | `proc_pid_maps(5)`: `address perms offset dev inode pathname`; a pathname may hold spaces; pseudo-paths are `[…]`; deleted files get ` (deleted)`. The synthetic test covers a space in a path, `/memfd:… (deleted)` and `[heap]`. | **Justified**, unchanged. The `run.mjs` refusal now carries a detail. |
| gpgv status and timestamps (`acquire.py` 29–76) | GnuPG 2.4.4 `doc/DETAILS` (`a43271cc…`): the VALIDSIG field order, with `[11]` the primary fingerprint; "`*-TIMESTAMP` may either be a number of seconds since Epoch or an ISO 8601 string … the letter 'T'". `g10/gpgv.c` lines 80–85 and 266–272: `--keyring`, `--output`, `--status-fd`, and keybox resources (default `trustedkeys.kbx`). | **Corrected:** a timestamp in neither form is now the typed refusal `openpgp_signature_timestamp_format`, instead of a bare `ValueError`. |
| os-release and image identity | Run-observed: `baseline-inventory.json` shows `imageVersion` 20261101.360.1 and `imageOS` ubuntu24, the kernel and the os-release text. These steps passed in the run (§1). | **Justified**, unchanged. A missing variable now names which one. |

## 5. New branch (direction item 5)

- Admission `branch` is `refs/heads/codex/spike-s1r1-linux-r2`.
- The new `consumedBranches` records the first branch as consumed. It is never re-created or pushed again.
- Workflow draft v10: `on: push: branches: [codex/spike-s1r1-linux-r2]`, and the job condition `github.ref == 'refs/heads/codex/spike-s1r1-linux-r2'`.
- `prepare.py` still compares `S1R1_BRANCH` (`$GITHUB_REF`) with admission `branch`.
- The old branch name survives only in `consumedBranches` and in history text. The static check `item5_old_branch_only_in_consumedBranches_or_history` enforces this.

## 6. Workflow draft v10, deadlines and cost (direction item 6)

**The draft.** `docs/planning/work/S1r1/recovery/v10/measurement-workflow-v10.draft.yml`. Apart from one new comment line and the branch it equals the v9 draft; the static check `item6_workflow_steps_unchanged_from_v9` confirms this.

**Placeholders.**
- `UNAPPROVED` sits at line 24.
- The sentinel `!= UNAPPROVED` is at line 43.
- `UNAPPROVED_SOURCE_COMMIT` is at lines 30, 50 and 75.
- Line 7 is a comment. Never global-replace.

**Deadlines.**
- One job, attempt 1, `timeout-minutes: 30`, JSON-only artifacts of at most 20 MiB kept 7 days.
- The surface deadline stays a hard 60 s per prepare stage. The worst case is unchanged: 3 × 60 + 192 + 1,212 = **1,584 s (26.4 min)**, leaving 216 s for checkout, finalization and upload.

**Cost.**
- The model is unchanged: 36 × 0.006 + 22,020,096 / 1e9 × 169/672 × 0.25 = **USD 0.217384448**, against the **USD 0.25** planning ceiling.
- S1r1 has spent USD 0.0120025814: the inventory's USD 0.0060023415 plus the first run's USD 0.0060002399.
- That leaves **USD 0.9879974186**. After the reservation it is USD 0.7379974186, and the cumulative total including the reservation is USD 0.2620025814.
- `node docs/planning/tools/budget-status.mjs --plan S1r1=0.25` exits 0 (S1r1 0.2620 spent or planned, 0.7380 left; reserve 58.9921 against the 40 floor). Its output is in `v10/check-budget.txt`.
- The rates must be refreshed before any approved push.

## 7. Bookkeeping

**Changed.** The v9 bytes are held in `docs/planning/work/S1r1/recovery/v10/before/`.
- `surface.py`.
- `prepare.py`.
- `acquire.py`.
- `run.mjs`: two lines, with the line count unchanged so every `run.mjs:NN` citation still holds.
- `platform-surface-v8.json`: the file name is kept; `revision` is v10.
- `manifest.json`: schema v10, the status, `refusalDiagnostics`, `compilerResolution` and the worst-case note. The `artifacts` block is unchanged.
- `README.md`: a v10 section appended, with the v9 bytes kept as an exact prefix.
- `admission.json`: schema v10, the branch and `consumedBranches`; 7 of 29 `sourceHashes` changed (README, acquire, manifest, platform-surface, prepare, run.mjs and surface).

**Unchanged.** `integrity.py` (the governing tuple stays at 29), `supply.json`, `session.py`, `finalize.py`, `inventory.py` and all inputs. The census stays 447/0/16/36/20. No register-proposal field changes: the run result satisfies no observation.

**Checks.** Static validation `v10/validation-results-v10.json`, and the synthetic parser test `v10/parser-format-test-v10.json`. The citation, CSV, landing, confidentiality and secrets results are in `v10/check-*.txt`.

## 8. Residual first-run risks (each ends in a typed refusal 97 or an invalid stage 98, now with diagnostics)

**After the compiler step.** The v9 run never reached these, so they remain unexercised:
- `-M` and the start-file answers on this image;
- Git's exec-path helper;
- `gpgv` presence;
- the `Runner.Worker` ancestry and the `externals/node24` and `_actions` layout;
- the `ldd` closure of every ELF;
- the record bounds (4 MiB, 6,000 files).

**Later stages:**
- the acquisition's gpgv status variants and the signed-archive line;
- deleted or unreadable mappings in the owned stages;
- glibc and libstdc++ for Node;
- in-run artifact pressure;
- the never-executed acquisition, session and broker harness itself.

**Cross-check.** A cross-check disagreement does not refuse. It must be read in the exported record.

There is no technical blocker that source preparation can resolve. The release items are unchanged: the independent review, the coordinator's exact C/W construction on the new branch, the exact-commit review, fresh pricing, budget and sweeps, and the operator's separate approval.
