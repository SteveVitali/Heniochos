# S1r1 phase-2 source revision v8

Recorded: 2026-11-09T19:10:51Z. READY FOR INDEPENDENT SOURCE REVIEW ONLY. This is not unit acceptance, not execution approval and not a push permission.

**Inputs**
- The ruling: DECISIONS Q-44 "Addendum 2026-11-09".
- The v8 direction (SHA256 `dd176f36…`).
- The independent v7 review (verbatim SHA256 `8c7184db…`, 5 PASS / 2 PARTIAL / 0 FAIL).

**Worker.** A fresh Devin `subagent_general` context. It recovered the v8 turn after an interruption, and its runtime was verified by the coordinator.

**Preserved.** The v7 checkpoint `80a87114…`, its coordinator snapshot and every v7, v6 and earlier WIP or raw file are unchanged. The partial WIP left by the cancelled context was kept and appended to.

**Done.** The authorized acquisition and in-memory inspection (`node-inspection-v8.md`), and source authoring.

**Not done.** Nothing was executed on this Mac apart from the inspection's and the checks' standard-library code. No spike code ran, and nothing was installed or compiled. Both gates stay false and STOP-PAID is unchanged.

## 1. Direction items

| # | Item | v8 result |
|---|---|---|
| 1 | Platform-surface recording | Done (§2.1). The pre-run baseline gate and the expected-digest records loop are gone, and the image identity is recorded, not compared. The fixed families and paths are in the new `platform-surface-v8.json`, recorded by the new helper `surface.py`. Owned-stage maps are recorded, and rows and the summary carry the digest |
| 2 | Admission `unresolved` | 9 of 11 cleared, each with its basis in `resolvedInV8`. 2 remain (coordinator final review with operator push approval; exact C/W), so every stage still refuses |
| 3 | `bin/node` digest | `executables.node.sha256` = `e32e2d16…cfafb` (126,879,696 bytes); the archive digest stays pinned |
| 4 | Tar parser | Changed narrowly, because the archive has GNU headers, GNU long names and three symlinks (§2.3) |
| 5 | OpenPGP step | Added (§2.2). Owned `gpgv` with a four-variable environment and `--status-fd`; keyring pinned in source; VALIDSIG primary fingerprint pinned; archive line matched in gpgv's verified output. The keyring and `.asc` are in the spike tree, and both sweeps stayed clean |
| 6 | Workflow draft v8 | Written. Explicit stage names and `S1R1_RUNNER_WORKSPACE` on the bootstrap step; the source-commit and admission-digest placeholders are kept |
| 7 | Minor items | `RuntimeError`/`RecursionError` are typed in `prepare.py`. The post-execution label is fixed in `session.py`. The Node T2 entry is recorded as `nodeAuthentication` in admission and manifest and as `openpgp` in supply. The Node README fingerprint anchor is line 781 (§4) |
| 8 | T5/T6 dispositions | Recorded in admission `platformDispositions` and in the packet |
| 9 | Bookkeeping | 29 governed files (4 added); `sourceHashes` recomputed; reports, packet, validation and checkpoint written |

## 2. Source changes, each explained

### 2.1 Platform surface (`prepare.py`, new `surface.py`, new `platform-surface-v8.json`, `run.mjs`, `acquire.py`, `integrity.py`)

**Removed.** The v7 gate at `prepare.py:46–60` (a source-bound `provider-baseline-v6.json` with expected facts, per-file bytes and a seven-day age), the records loop at 69–82 (expected digests and `publishedAt` for platform executables and the 25 libraries) and the `image_mismatch` comparison at line 40.

- **Bootstrap stage.** `prepare.py` runs `surface.record`, which writes `out/platform-surface.json`:
  - the image identity: `ImageOS` and `ImageVersion` from the workflow, kernel release, version and machine, and the `/etc/os-release` bytes and text;
  - for each declared family, every selected file's path, resolved path, bytes, SHA256 and mode:
    - **Python.** `/usr/bin/python3`. The recorder imports the union of stdlib modules the governed Python files import, then records the file and cached bytecode of every loaded module and every file mapped by that interpreter. Every Python stage and child runs the same `python3 -I -S -B`.
    - **Compiler.** `gcc -###` with the session's exact flags gives cc1, collect2, as, the `-plugin` and start files without running them. `-print-prog-name` gives as and ld, resolved on `/usr/bin:/bin` as the inventory observed (`as`, `ld` bare). `-print-file-name` gives libgcc.a, libgcc_s.so, libc.so and libc_nonshared.a. `gcc -M` gives every header of `inputs/relay.c`.
    - **Git.** `/usr/bin/git` plus `git-remote-https` from `git --exec-path`.
    - **D-Bus, shells and `gpgv`.** By fixed path.
    - **Loader.** `ld-linux` and `ldd`, plus the `ldd` closure of every recorded ELF executable or shared object.
    - **Runner runtime.** The nearest ancestor whose `/proc/<pid>/exe` is `Runner.Worker`, its `<root>/externals/node24/bin/node` and every file it maps.
    - **Action runtime.** Every file of the checkout and upload-artifact bundles at `<work>/_actions/actions/<repo>/<pinned sha>`.

  The runner layout is from actions/runner v2.338.2 (`d1eb12d4`): `ActionManager.cs:1193`, `HostContext.cs:377–433`, `Constants.cs:285–295` and `NodeScriptActionHandler.cs:129`. Step processes are started by `DefaultStepHost` through `ProcessInvoker` (`StepHost.cs:81–104`).
- **Refusals and bounds.** Any declared family or file that cannot be recorded raises `Unrecorded`, and `prepare.py` refuses (exit 97, `platform_surface_unrecorded:<reason>`). The bounds are 90 s, 6,000 files, 256 MiB per file, 1.5 GiB in total and a 4 MiB record.
- **Full stage.** It re-hashes every recorded file and compares the image identity. Any change refuses (`platform_surface_changed_between_stages`, `platform_image_changed_between_stages`).
- **Platform executables.** These are `python`, `compiler`, `dbusDaemon`, `dbusSend`, `bash`, `sh`, `true` and the new `gpgv`. They become `class: platform-surface` records with the inventory digest kept only as history, and `qualification.json` lists their recorded digests. The adopted `node` keeps its exact resolution.
- **Owned-stage maps.**
  - `acquire.py` snapshots `/proc/self/maps` after imports and after extraction (`acquisition-maps.json`).
  - `run.mjs` does so at session start, before any sample, and at the end, before the summary (`session-maps-*.json`).
  - Each mapped regular file is hashed and classed `adopted` (under `vendor/`) or `platform`. `/dev`, memfd and SysV mappings are listed, not hashed.
  - A deleted regular mapping is unrecorded. In the session, a failure at the start refuses (97) and a failure at the end ends incomplete (98).
- **Binding.** `integrity.derive_resolution` adds `platformSurface` to the resolved admission: the record digest, image identity, kernel, the acquisition-maps digest and the conditional statement. `run.mjs` refuses unless both digests are present. Every row carries `platformSurfaceSHA256`, `sessionMapsStartSHA256` and `imageConditional: true`, and `summary.platformSurface` adds the end-maps digest.
- **What is never done.** Platform files are never compared with a pre-run value, and no age or provenance is claimed for them. The coordinator's post-run set-up-log comparison is documented in the packet.

### 2.2 OpenPGP (`acquire.py`, `supply.json`, `integrity.py`, two new pinned inputs)

**The pinned inputs.**
- The keyring is `inputs/node-release-keys-481637f8.kbx` (21,011 bytes, `140f2ad5…`, the authorized bytes).
- The signed object is the clearsigned `inputs/node-v24.22.1-SHASUMS256.txt.asc` (3,449 bytes, `458c81e9…`). The v7 capture was reconfirmed by the v7 reviewer's fresh GET.

**Why the clearsigned `.asc`.** `gpgv --output` emits the verified cleartext, so the archive line is matched in what gpgv verified, as the direction requires. The alternatives were weaker:
- The detached `.sig` would also need a pinned plain `SHASUMS256.txt`, and the line would be matched in the raw signed text.
- A run-time fetch adds `nodejs.org` egress and an unpinned input.

The `.sig` was fetched as authorized and is used as a cross-check: its left-16 field matches the v5 plain capture.

**The new step `openpgp_verify` runs in the owned acquisition stage before any download or extraction.**
- It re-checks both pinned digests from `supply.json`.
- It requires `/usr/bin/gpgv` to be a regular executable; otherwise it refuses with `gpgv_unavailable`.
- It runs `gpgv --homedir <vendor>/gnupg-home --status-fd 1 --keyring <kbx> --output <vendor>/openpgp-verified.txt <asc>`:
  - with only PATH, HOME, LANG and LC_ALL, the env -i equivalent;
  - in a new session, with RLIMIT_FSIZE at 64 KiB and core 0, a timeout of 10 s, then the owned stop.
- It requires all of the following:
  - rc 0;
  - exactly one GOODSIG and one VALIDSIG;
  - VALIDSIG field 10 (the primary-key fingerprint) equal to `5BE8A3F6C8A5C01D106C0AD820B1A390B168D356`;
  - none of BADSIG, ERRSIG, EXPSIG, EXPKEYSIG, REVKEYSIG, NO_PUBKEY, NODATA, BADARMOR or FAILURE;
  - exactly one line in the verified output naming the archive, equal to `<pinned digest>  node-v24.22.1-linux-x64.tar.xz`.
- Any failure refuses (`openpgp_signature_not_valid_for_pinned_primary_key` or `openpgp_archive_line_mismatch`).
- The result is saved in `acquisition-openpgp.json` and in the acquisition receipt, and `derive_resolution` refuses (`acquisition_openpgp`) unless the receipt binds the verified result, fingerprint, signed digest, keyring and signed file.
- `gpgv` is recorded as platform surface.

**Sweeps.** Both sweeps stayed clean with the keyring and `.asc` in the tree (confidentiality: clean, 50 terms; secrets: 0 hits), so neither is held in WIP.

### 2.3 Tar parser (`acquire.py`, `supply.json`)

The real archive (inspection §4) required three changes. Each is the narrowest one that accepts exactly what was observed:
- **GNU magic** `ustar␠␠\0` is accepted beside POSIX `ustar\0`/`00`, only if the GNU extension area (bytes 345–499) is all zero. For GNU headers the prefix field is not used.
- **GNU long names (`L`)** are accepted under these conditions:
  - only with GNU magic and a name field of exactly `././@LongLink`;
  - size 2–513 bytes (`maxGnuLongNameBytes`), counted in the declared-payload bound;
  - zero padding and a NUL-terminated payload;
  - not directly after another `L`, and never dangling at the end of the archive;
  - the following header's name field must equal the long name's first 100 bytes.

  The long name then goes through the unchanged traversal, length (≤ 512), duplicate and prefix checks. It is never written anywhere.
- **Symbolic links (`2`)** are skipped and recorded, never materialised:
  - they need size 0 and a non-empty target;
  - they still go through the traversal, duplicate and prefix checks;
  - a link that would be selected refuses (`archive_link_not_selectable`);
  - up to 64 are recorded with their targets in `acquisition-bounds.json`, with `linksMaterialised: 0`.

  A selected directory also refuses (`selected_member_not_regular`).

**Unchanged.**
- Hard links, PAX `x`/`g`, GNU `K`, sparse and special types still refuse, as do base-256 numbers.
- The checksum, member bound (6,866 ≤ 20,000), decoded bound (207,052,800 ≤ 512 MiB), extracted bound, xz pre-scan, memlimit, trailing-data, end-marker and padding checks, and the 180 s deadline.
- `bin/node` remains the only extracted file, as a regular file with a SHA256.

`derive_resolution` still requires the extracted set to be exactly `{node/bin/node}`.

### 2.4 Minor items

- **`prepare.py`.** `MALFORMED` now includes `RuntimeError` and `RecursionError` (a subclass, named for clarity) at every handler, including `refuse_malformed`. `acquire.py` and `session.py` already caught `RuntimeError`, which covers `RecursionError`.
- **`session.py`.**
  - Once the supervisor has started, a wrapper exception is written as `stage_wrapper_failure` with `afterSupervisorStart: true` and exit 98 (invalid stage), no longer as `prerequisite_refusal` 97.
  - Before that point the behaviour is unchanged.
- **The Node T2 entry.** It is recorded consistently in three places: admission `nodeAuthentication`, manifest `nodeAuthentication` and supply `openpgp`. Node is authenticated by OpenPGP on the runner, and the Ubuntu side is moot.
- **The README anchor** (§4).

### 2.5 Declarations

- **`admission.json` (v8).**
  - `expectedImageVersion` is replaced in place by `imageIdentity: record-at-run-time`.
  - Platform executables are reclassified, and `gpgv` is added.
  - `libraries` is renamed `historicalInventoryLibraries`, unchanged, and is no longer read.
  - `providerBaseline` is `{mode: record-at-run-time, declaration, record}`.
  - It gains `nodeAuthentication`, `platformDispositions`, `resolvedInV8` and `unresolvedNote`.
  - `sourceHashes` holds 29 entries.
  - `authorized` stays false, and `providerIdentityResolved` stays false.
- **`supply.json` (v8).** It gains `openpgp`, `maxGnuLongNameBytes` and `maxSkippedLinkRecords`. The `archiveFormat`, `xzFormat`, `hostQualification` and artifact qualification texts are updated. `authorized` stays false.
- **`manifest.json` (v8).**
  - Five fixed JSON artifacts are added, so finalization exports them.
  - It gains `platformSurface` and `nodeAuthentication`.
  - The timeout arithmetic adds 2 × 90 s of prepare stages, for a worst case of 1,584 s of owned and prepare time inside 30 minutes.
  - The census is unchanged.
- **`README.md`.** A dated v8 section is appended.
- **`integrity.py`.** `GOVERNING_FILES` grows from 25 to 29 entries:
  - `inputs/node-release-keys-481637f8.kbx`;
  - `inputs/node-v24.22.1-SHASUMS256.txt.asc`;
  - `platform-surface-v8.json`;
  - `surface.py`.

  The tuple equals the key set of `sourceHashes`.

`finalize.py`, `inventory.py`, `package.json`, `.gitignore`, every other `inputs/` file, `provider-baseline-v6.json` (kept as an unread historical placeholder) and `provider-observed-v5.json` are byte-identical to v7.

## 3. Counts, cost and workflow

**Census.** 447 outer samples, 0 nested srt commands, 16 discarded warmups, 36 unexecuted oracle specifications and 20 grant samples, all unchanged.

**Workflow** (`docs/planning/work/S1r1/recovery/v8/measurement-workflow-v8.draft.yml`):
- one job, 30 minutes, attempt 1, ≤ 20 MiB JSON and 7-day retention, all unchanged;
- branch `codex/spike-s1r1-linux`;
- the `UNAPPROVED` placeholders are kept.

**Deadlines.** Two 90 s prepare stages, 192 s of acquisition wrapper and 1,212 s of session wrapper add up to 1,584 s (26.4 min). That leaves 3.6 minutes for checkout, finalization and upload. The 30-minute timeout stays the hard bound.

**Cost.** Unchanged, because the billed-minute model is unchanged: USD 0.217384448 modelled against the USD 0.25 ceiling, USD 0.9939976585 remaining, USD 0.7439976585 after the reservation and USD 0.2560023415 cumulative. Public downloads are free under Q-17.

**Findings and obligations.** All 10 findings and 5 obligations stay as in `current-register-proposals-v6.md`, and no proposal field changes in v8. No REQ is emitted and no observation is satisfied.

## 4. Correction carried from the v7 review

The v7 decision options and source qualification anchored the release-key fingerprint at Node README line 804, a `recv-keys` command. In the capture at `ce7aaf1c` (SHA256 `66a4abdc…`), the fingerprint appears in "Primary GPG keys for Node.js Releasers" at **line 781**; the entry, with its name line, spans 780–781.

The v8 direction asks for lines 781–782. Line 781 is the fingerprint line, while line 782 begins the next releaser's entry. v8 cites line 781 and reports the difference rather than adopting a range the source does not support.

## 5. Remaining technical blockers

No technical blocker that source preparation can resolve remains. These residual first-execution risks would each end in a typed refusal, not a false result:
- `gpgv` present on the image (nominal; not inventoried);
- the runner layout assumptions: `Runner.Worker` ancestry, `_actions/<owner>/<repo>/<sha>` and `externals/node24`, taken from source code at v2.338.2, not observed;
- `ldd` resolving every recorded ELF;
- `gcc -###`, `-print-file-name` and `-M` behaving as on the inventory image;
- the image's glibc and libstdc++ satisfying Node's version needs;
- the never-executed harness itself.

The release items are:
- the coordinator's exact C/W construction, including clearing the two remaining `unresolved` entries and setting `authorized`;
- the exact-commit review;
- fresh pricing, budget and sweeps;
- the operator's separate run approval.
