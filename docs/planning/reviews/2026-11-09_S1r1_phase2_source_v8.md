S1R1-V8-SOURCE-REVIEW
Tally: 8 PASS / 1 PARTIAL / 0 FAIL (items 1, 2, 4, 5, 6, 7, 8 and 9 PASS; item 3 PARTIAL)

I verified the binding prompt at 2026-11-09T19:24:12Z: SHA256 `c0a37b33…5aba`, 81 lines, read in full. The workspace stayed clean at `c1f7ac6a6ec50f908281869d97b50e45af5b284e` from start to end (19:45:08Z). The checkpoint is still `6c9107d2…`. This is not unit acceptance and not execution approval. Both gates stay false and STOP-PAID stays present.

## 1. Identity and preservation: PASS

**Checkpoint entries**
- All 342 entries re-hashed with 0 mismatches and 0 missing. All 342 paths are unique.
- No file under `docs/planning/work/S1r1/` or `spikes/S1r1-linux-enforcement/` is left uncovered; the checkpoint excludes only itself.
- Composition: the 292 v7 paths, plus 50 new files:
  - the v7 checkpoint file;
  - 4 new spike files;
  - 3 tracked v8 artifacts;
  - 9 content-review files (3 of them raw);
  - 33 v8 WIP files.

**Bound identities**
- All 15 external receipts match by bytes and SHA256.
- All 11 frozen identities match.
- The v7 (`80a87114…`, 66,480 B), v6 (`5a10f354…`) and v5 (`1ad0c759…`) checkpoints match.
- The binding prompt, the direction and the rules prompt match.
- STOP-PAID is present with `bb0adeb6…`.

**Snapshots**
- The v7 snapshot's `checkpoint.json` is byte-identical to the v7 checkpoint. All 292 snapshot files match the v7 hashes.
- The v8 snapshot's `checkpoint.json` is byte-identical to the v8 checkpoint. All 342 snapshot files match.

**Governing set**
- `integrity.py:5` `GOVERNING_FILES` has 29 entries and equals the key set of `admission.sourceHashes`.
- All 29 hashes match the files.
- The spike tree is the 29 governed files plus `admission.json` (24,806 B, `880202b8…`, as the checkpoint states).
- Gates: `admission.authorized`, `supply.authorized` and `providerIdentityResolved` are all false.

**Changes from v7**
- Exactly 10 v7 entries changed, all permitted: the live note, plus 9 spike files (8 governed files and `admission.json`).
- The note's v7 bytes (90,322) are an exact prefix of v8 (97,205). The README's v7 bytes (8,099) are an exact prefix (10,877).
- The `v8/before/` copies equal the v7 bytes.
- No v7-or-earlier WIP or raw file changed.
- The registers changed only by coordinator rows (dispatch, resource-log and ledger); `findings.csv` and `observation-obligations.csv` are untouched.

**The three downloads match their pins**
- Archive: 32,026,916 B, `6c172a9a…95e6`, equal to the pin.
- Keyring: 21,011 B, `140f2ad5…`, git blob `bae91a9ce595d5775a2e2a998af04dee044c865d`. It is byte-identical to `inputs/node-release-keys-481637f8.kbx`.
- Signature: 119 B, `4e8fc016…`.
- The spike `.asc` (3,449 B, `458c81e9…`) is byte-identical to the v7 GET capture `v7/raw/node-v24.22.1-SHASUMS256.txt.asc` (v7 read log line 34, 17:09:47Z). So it is not a new acquisition.

## 2. Inspection facts, re-derived in memory: PASS

I decoded the archive in memory at 19:30:55Z with Python `lzma`, memlimit 71,303,168. Nothing was written or executed.

**xz framing**
- Stream: magic correct; flags `0004` (check 4 = CRC64); header and footer CRC32 correct; `YZ` present.
- Index: backward size 16; 1 record (unpadded 32,026,875, uncompressed 207,052,800); 2 zero padding bytes; CRC correct.
- Block: one Block with a 12-byte header, flags `0x00` (one filter, no size fields).
  - Filter 0x21 (LZMA2), property size 1, dictionary byte 28, so the dictionary is 67,108,864 bytes (64 MiB). Header padding is zero.
  - The block walk ends exactly at the Index (32,026,888).
- Decode: exactly 207,052,800 bytes, EOF reached, 0 unused bytes.
- The v7 pre-scan conditions (`acquire.py:83–132`) all hold for this layout.

**tar census**
- 6,866 headers, all with GNU magic `ustar␠␠\0`:
  - 4,797 type `0`, 1,088 type `5`, 3 type `2` and 978 type `L`;
  - 0 PAX, 0 hard links, 0 `K`.
- Header encoding:
  - 0 checksum errors;
  - 0 base-256 fields;
  - all numeric fields are octal;
  - bytes 345–499 are zero in every GNU header;
  - no name field has non-NUL bytes after its NUL;
  - no directory has a non-zero size;
  - link-name tails are clean.
- Long names: payloads are 102–132 B, all NUL-terminated. The longest path is 131 B. Every following header's name field equals the first 100 bytes of the long name (0 mismatches).
- The three symlinks, each with size 0:
  - `bin/npm` → `../lib/node_modules/npm/bin/npm-cli.js`;
  - `bin/npx` → `../lib/node_modules/npm/bin/npx-cli.js`;
  - `bin/corepack` → `../lib/node_modules/corepack/dist/corepack.js`.
- Paths: 5,888 real entries, all under `node-v24.22.1-linux-x64/`, with no absolute path, no `..`, no `./` and no duplicates. My path-set SHA256 (`bfc3f1a4…`) equals the worker's.
- End of archive: the end marker is at 207,050,240, followed by 2,560 zero bytes (5 blocks).
- Declared payload is 201,864,481 B including the long-name payloads (201,757,420 B without them, which is the worker's figure).

**`bin/node` and ELF facts**
- The member is header #3, type `0`, mode 0755, 126,879,696 B, SHA256 `e32e2d16081cf644f88392934288086e7662529d0d43277c34f7aad2207cfafb`.
- ELF64 little-endian, OSABI 3, `ET_EXEC`, `EM_X86_64`.
- `PT_INTERP` is `/lib64/ld-linux-x86-64.so.2`.
- `DT_NEEDED`: libdl.so.2, libstdc++.so.6, libm.so.6, libgcc_s.so.1, libpthread.so.0, libc.so.6 and ld-linux-x86-64.so.2.
- No RPATH or RUNPATH.
- Highest symbol versions needed: GLIBC_2.28, GLIBCXX_3.4.21, CXXABI_1.3.11 and GCC_3.4.
- The worker's facts all match. Its claim that v7 refuses at the first header (`before/acquire.py:157`, GNU magic, after type `5` passes line 156) is correct.

## 3. Ruling conformance and platform-surface recording: PARTIAL

**What conforms (all ruling points)**
- **Pre-run gate removed.**
  - The pre-run baseline gate, the expected-digest loop and `image_mismatch` are gone.
  - `prepare.py:46` refuses unless `imageIdentity == 'record-at-run-time'` and no `expectedImageVersion` key exists.
  - No code reads `provider-baseline-v6.json`, `inventoryObserved*` or `historicalInventoryLibraries` (grep). `publishedAt` is read only for the adopted Node (`acquire.py:324`).
- **What the bootstrap records** (`surface.record`, `surface.py:118–206`):
  - the image identity: ImageOS and ImageVersion via `S1R1_IMAGE_*`, uname release, version and machine, and the `/etc/os-release` digest and text;
  - each file's resolved path, path list, bytes, SHA256 and mode, hashed through `O_NOFOLLOW` on the resolved path, with a size-change check (`surface.py:18–41`).
- **Families recorded:**
  - **Python:** the interpreter, the files and cached bytecode of the loaded modules, and the interpreter's own maps.
  - **Compiler:** `gcc -###`, which yields cc1, collect2, as, the `-plugin` and start files; `-print-prog-name` for as and ld; `-print-file-name` for 4 library files; `-M` for the headers, with the session's exact flags (compared with `run.mjs:211`).
  - **Git:** `git` plus `git-remote-https`.
  - **D-Bus, shells and gpgv.**
  - **Loader:** the loader, `ldd`, and the `ldd` closure of every dynamic ELF.
  - **Runner runtime:** the `Runner.Worker` ancestor, `externals/node24/bin/node` and the worker's maps.
  - **Action bundles:** both bundles under `<work>/_actions/<owner>/<repo>/<sha>`.
- **Runner layout and executables cross-checked**
  - The layout claims hold in the runner v2.338.2 captures:
    - `HostContext.cs:377–395`: Root is Bin's parent; Externals is Root/`externals`;
    - `HostContext.cs:403–407`: Actions is Work/`_actions`;
    - `Constants.cs:285–290`;
    - `ActionManager.cs:1193`;
    - `NodeScriptActionHandler.cs:129`.
  - My fresh GETs: both pinned actions declare `using: node24`, so `node24` is the right runtime.
  - Every executable that `run.mjs` launches is declared: `E.python`, `node`, `compiler`, `dbusDaemon`, `dbusSend`, `true`, `bash` and `sh`, plus `/bin/sh` via `execve`.
  - Every stdlib module imported by the governed Python files is in `stdlibModules`.
- **Owned-stage maps.**
  - `acquire.py:312–317,319,363,365` takes the after-imports and after-extraction snapshots.
  - `run.mjs:47–61,350` takes the session start and end snapshots.
  - Mapped files are classed adopted or platform. `/dev`, memfd and SysV mappings are listed, not hashed. A deleted regular-file mapping is unrecorded.
- **Typed refusals.**
  - `Unrecorded` is a `RuntimeError`, so `prepare.py:70–71` turns it into exit 97.
  - In acquisition, `Refusal('platform_maps_unrecorded:…')` exits 97.
  - In the session, a start failure exits 97 (`run.mjs:61`) and an end failure exits 98 as incomplete.
- **Digest carried.**
  - Every row carries `platformSurfaceSHA256`, `sessionMapsStartSHA256` and `imageConditional:true` (`run.mjs:120`; all `save(sample-…)` rows come from `operation()`).
  - The summary carries the full `platformSurface` block (`run.mjs:354`), and `incomplete.json` carries the digest (`run.mjs:355`).
  - `integrity.py:70–77` binds the record and maps digests into the resolved admission, and `run.mjs:38–39` refuses if they are unbound.
- **Exported.** `manifest.artifacts.fixedJSON` adds all 5 new files, so `finalize.py` exports them.
- **Post-run comparison specified.** The set-up-log comparison is in packet §2, `platform-surface-v8.json` `postRunComparison` and `manifest.platformSurface`.

**Why PARTIAL (no contradicted load-bearing claim)**
- **(a) Executed Python files that are not recorded.**
  - The Python family records only modules loaded in the bootstrap recorder (`surface.py:130–139`).
  - In the acquisition stage, the HTTPS GET calls `ssl.SSLContext._encode_hostname`, which runs `hostname.encode('idna')`. That lazily imports `encodings.idna`, `stringprep` and `unicodedata`.
  - My standard-library test (`python3 -I -S -B`, no network) shows:
    - after importing the full declared module union: `encodings.idna` and `stringprep` are not loaded;
    - after `_encode_hostname('nodejs.org')`: all three are loaded.
  - Their `.py`/`.pyc` files are read, not mapped, so no maps snapshot captures them.
  - Smaller gaps:
    - `Runner.Listener` and any `/usr/lib/git-core/git` re-exec during checkout are not recorded;
    - the spike's own Python files land unclassified in the "python" platform rows.
  - **Fix:** add `encodings.idna`, `stringprep` and `unicodedata` to `stdlibModules`, or record `sys.modules` files at the after-extraction snapshot.
- **(b) Drift coverage.** `verify_unchanged` (`prepare.py:69`, `surface.py:207–214`) catches changes only in the window from bootstrap to the full stage, across acquisition.
  - No false failure is apparent: nothing recorded is rewritten in that window, and `-###` writes no output.
  - It does not cover the roughly 20-minute session, where Python children, gcc, D-Bus and the shells actually run. The session end maps cover only the controller's mapped files.
  - **Fix:** re-verify after the session (for example a post-session `verify_unchanged` step), or state the limit in the packet.
- **(c) Labelling.** A deadline overrun inside `verify_unchanged` is reported as `platform_surface_changed_between_stages`. It is still a typed refusal.

## 4. OpenPGP step: PASS

**The invocation** (`acquire.py:29–67`)
- It runs before any download (`acquire.py:321`, before line 322).
- It first re-hashes the keyring and `.asc` against `supply.openpgp` (line 34).
- The command is `gpgv --homedir <fresh 0700 vendor dir> --status-fd 1 --keyring <absolute pinned kbx> --output <vendor file> <pinned .asc>`:
  - The env is an exact four-variable dict, which is the `env -i` equivalent through `execve`.
  - It runs in a new session, with `RLIMIT_FSIZE` 64 KiB, core 0, a 10 s timeout and an owned stop.
- A missing or non-executable gpgv gives `gpgv_unavailable`. The bootstrap also refuses first, through `missing:gpgv`.

**Acceptance (line 59)**
- rc 0, no bad keyword, exactly one VALIDSIG and exactly one GOODSIG.
- `valid[0][11]` (the VALIDSIG primary-key field after `[GNUPG:]` and the keyword) equals the pinned fingerprint `5BE8A3F6C8A5C01D106C0AD820B1A390B168D356`.
- Then exactly one line in the verified output ends with `␠␠node-v24.22.1-linux-x64.tar.xz` and equals `<pinned digest>␠␠<name>` (lines 61–64).

**No bypass found**
- Unpinned keyring: none. `--keyring` is given, so the default `trustedkeys` is not used, and the homedir is empty.
- Status-line injection: none. Signed text goes to `--output`, not the status fd, and gpgv escapes status fields.
- GOODSIG alone is not accepted: VALIDSIG plus the primary field are required.
- Subkey versus primary: the primary field is checked. The pinned key's only subkey is ECDH (algorithm 18), so it cannot sign.
- Race: none that matters. Both inputs are pinned and governed. The verified digest equals the pinned digest, the download hash is checked before unpack (line 338), and `integrity.py:55–58` re-binds the archive and the receipt.
- Verification before use is sufficient, because the signed object is pinned.

**Packet-only corroboration (not a cryptographic verification)**
- The keybox has 8 OpenPGP blobs. `5BE8A3F6…` is computed as a v4 primary (tag 6) EdDSA (algorithm 22) key created 2025-06-28T18:56:28Z.
- Its self-signatures are two 0x13 certifications and one 0x18 binding: no key-expiry subpacket and no revocation.
- The `.asc` is one clearsigned block (`Hash: SHA256`) with one v4 signature: class 0x01, algorithm 22, hash 8, issuer fingerprint the pinned key, issuer key ID `20B1A390B168D356`, created 2026-10-21T10:35:25Z. The left-16 quick check (`c6c0`) matches.
- The `.asc` contains exactly one archive line, with the pinned digest.
- The `.sig` is class 0x00 with the same issuer and time. Its left-16 (`2312`) matches over the 2026-11-05 plain capture `recovery/raw/node-shasums.txt` (`fdfbffc9…`), which equals the clear text.
- The Node README at `ce7aaf1c` (lines 113–116) documents exactly this pattern: `gpgv --keyring=<kbx> --output SHASUMS256.txt < SHASUMS256.txt.asc`.

## 5. Tar parser and acquisition: PASS

**Diff of `acquire.py`**
- The only removed lines are the import line, the old kind/magic/prefix checks (v7:156–159) and the `records`/bounds lines, each superseded.
- Every earlier safeguard remains:
  - the checksum, member bound and octal fields;
  - the traversal, length, duplicate and prefix checks;
  - the extraction and decompression bounds;
  - the xz pre-scan, memlimit, trailing-data, end-marker and padding checks;
  - the 180 s deadline and the `exact {node/bin/node}` check in `integrity.py:54`.

**New acceptance** (lines 209–256), checked against my census
- Kinds `0`, NUL, `5`, `2` and `L` only.
- GNU magic only with bytes 345–499 zero (all 6,866 pass). For GNU headers the prefix field is ignored.
- `L` entries:
  - need GNU magic and a name of exactly `././@LongLink` (all pass);
  - must not follow another `L` and must not dangle;
  - size 2–513, within `maxGnuLongNameBytes` (observed 102–132);
  - NUL-terminated, with a clean tail;
  - the next header must match the first 100 bytes (0 mismatches).
- Symlinks need size 0 and a non-empty target (all 3 pass), go through the path checks, and are skipped and recorded. A selected link refuses. No link is ever created.
- `bin/node` is selected as type `0` with mode 0755 and is written to `vendor/node/bin/node`.
- Bounds: 6,866 ≤ 20,000 members and 207,052,800 ≤ 536,870,912 decoded bytes.

**Newly accepted dangerous input:** none found. Crafted input is out of scope anyway, because the digest is pinned before unpack.

**Wording nit:** "base-256 refuses" holds only for the parsed fields (size, mode, checksum). uid, gid and mtime are not parsed.

## 6. Admission, integrity and workflow: PASS (with one correction)

**Admission**
- The 11 v7 `unresolved` entries map exactly: 9 now appear verbatim in `resolvedInV8`, each with a basis that matches the ruling, the inspection or a coordinator disposition. The 2 release items remain.
- Those 2 still force refusal at `prepare.py:42`, `acquire.py:307`, `session.py:21` and `run.mjs:33`.
- The member digest is bound (`admission.json:16`) and enforced (`integrity.py:64–66`; `run.mjs:34`).

**T7 chain (29 governed files)**
- The W digest is checked against the raw `admission.json` bytes (`integrity.py:28–33`).
- The 29 governing digests are checked (line 40); they include `supply.json`, the keyring, the `.asc`, `surface.py` and the declaration.
- `derive_resolution` binds the OpenPGP receipt, the platform record and the maps (lines 56–77).
- The session re-derives and compares (`session.py:20`), and `run.mjs:17–19` checks `S1R1_RESOLVED_ADMISSION_SHA256`.

**Environment across every `env -i` boundary**
- `S1R1_RUNNER_WORKSPACE` reaches only the bootstrap (workflow line 49), which is the only stage that uses it.
- The acquisition env is a subset of the supervisor's allowed names (`supervise.py:80–81`), and gpgv gets 4 variables.

**Workflow draft v8**
- One push-created branch (`codex/spike-s1r1-linux`, `if: github.event.created && !deleted && run_attempt == 1 && ref`).
- One `ubuntu-24.04` job, 30 minutes, `contents: read`, `concurrency` without cancel.
- Both actions pinned by 40-hex SHA. Checkout uses `persist-credentials: false`.
- Upload is `out/export/*.json` only, with `retention-days: 7`. The ≤ 20 MiB limit is enforced in `finalize.py` by `maxArtifactBytes` 20,971,520.
- Placeholders are kept: `UNAPPROVED` at line 22 and `UNAPPROVED_SOURCE_COMMIT` at lines 28, 48 and 73.
- Diff from v6: only comments, step names and the new `RUNNER_WORKSPACE` line.

**Deadlines**
- 90 + 90 + (180+10+2) + (1200+10+2) = 1,584 s is the right sum of the declared deadlines.
- **Correction:** the 90 s surface deadline is soft. `Recorder.tick` runs only inside `file()` (`surface.py:16–17,20,36`), so a subprocess query can overrun it by up to its own timeout (20 s at most). The strict worst case is therefore about 1,604 s (26.7 min), plus small undeadlined setup.
- That is still inside the 1,800 s hard job cap, and the cost is unaffected.

**Cost**
- 36 × 0.006 = 0.216.
- Storage: 22,020,096 B / 1e9 × 169/672 × 0.25 = 0.001384448.
- Total USD 0.217384448, under the 0.25 ceiling.
- Remaining 0.9939976585; after the reservation 0.7439976585; cumulative 0.2560023415. The only S1r1 spend row is 0.0060023415.
- Rates re-read by GET: Linux 2-core x64 USD 0.006 per minute; shared storage USD 0.25 per GB-month with GB-hour accrual.

## 7. Unchanged-groups regression: PASS

**Byte-identical to v7:** `finalize.py`, `inventory.py`, `package.json`, `.gitignore`, both provider files and all 11 existing `inputs/` files (diff stat shows only the 2 new inputs), plus `current-register-proposals-v6.md`.

**`run.mjs` diff:** four hunks only:
- the fs imports;
- the platform binding and `mapsRecord` block (lines 37–61);
- the row fields (line 120);
- the end maps, summary and incomplete fields (lines 350–355).

No matrix, loop, validity, broker or stop logic changed. The manifest diff touches no count field, and `oracle-fixtures-v4` is frozen. So the census stays 447/0/16/36/20, with sample families summing to 447. `fixedJSON` has 38 names + 447 samples = 485 ≤ 1,024.

**Other touched parts reviewed:**
- `session.py`: only the 98 label;
- `integrity.py`: the tuple, OpenPGP and platform bindings;
- `prepare.py`: fully re-read.

## 8. Minor items and dispositions: PASS

- **`RuntimeError`/`RecursionError`.** Both are in `prepare.py:7`, used at every handler. `acquire.py` and `session.py` already caught `RuntimeError`.
- **The 98 label.** `session.py:6,43,82–86`: after the supervisor starts, a wrapper failure is written as `stage_wrapper_failure` and exits 98; before that it stays 97.
- **Node T2.** Recorded consistently in admission `nodeAuthentication`, manifest `nodeAuthentication` and supply `openpgp`.
- **README anchor.** By fresh GET (41,882 B, `66a4abdc…`): line 780 is the releaser's name, line 781 holds the fingerprint and line 782 starts the next releaser. The worker is right. The direction's 781–782 (and the v7 review's) is off by one.
- **T5/T6.** Both match the ruling's wording (`admission.platformDispositions`, packet §3).
- **Findings and obligations.** They stay current-only, with prefixes preserved and none satisfied:
  - the proposals file is unchanged;
  - the CSV checks show 0 new rows;
  - the note's F6 and F7 claim no satisfaction.

## 9. Admission readiness: PASS

**Ready for C/W?** Yes. The candidate is technically ready for exact C/W construction and an exact-commit review. Assuming the image behaves as documented, the run is:
- **bounded:** a 30-minute hard cap, internal deadlines and about USD 0.217 modelled;
- **useful:** Landlock ABI; Landlock-only filesystem, TCP and scope denials with controls; N = 5 start-up runs per condition; all on one recorded image;
- **not refusal-only.**

No source defect must be fixed first.

**Residual first-run risks that end in a typed refusal (97) or an invalid stage (98)**
- gpgv absent;
- the runner layout: the `Runner.Worker` ancestor, `externals/node24` and `_actions` paths, and whether `RUNNER_WORKSPACE` is an ancestor of the resolved root;
- `gcc` or `ldd` query behaviour;
- a deleted or unreadable mapping (for example a libffi temp-file trampoline);
- the record exceeding 4 MiB or 6,000 files;
- a gpgv status variant;
- a glibc or libstdc++ mismatch (very unlikely: 2.28 and 3.4.21 needed, and noble is newer), which would surface as a 98;
- in-run artifact budget pressure, since the record counts toward run.mjs's 16 MiB;
- the never-executed harness itself.

**Residual risks that could give silently incomplete or stale records (low likelihood; measurement verdicts are unaffected)**
- item 3(a): executed files that are not recorded;
- item 3(b): drift during the session;
- the set-up-log check depends on the coordinator doing it.

**Optional hardening:** check the VALIDSIG timestamp against the 7-day floor. The signature was created 2026-10-21T10:35Z.

**What C/W must fill in**
- **In C:**
  - set `admission.authorized` to true and `unresolved` to `[]`;
  - set `supply.authorized` to true;
  - recompute `sourceHashes["supply.json"]`, and the hash of any other governed file that is touched;
  - compute the admission digest (SHA256 of C's `admission.json` bytes).
- **In W:**
  - W must be a descendant of C, so that C can be fetched by SHA;
  - put the workflow under `.github/workflows/`;
  - replace only the line-22 value `UNAPPROVED` with that digest. Keep the line-41 sentinel `!= UNAPPROVED` as it is, and never global-replace: `UNAPPROVED` is a substring of `UNAPPROVED_SOURCE_COMMIT` and also appears in the line-5 comment;
  - replace the three `UNAPPROVED_SOURCE_COMMIT` occurrences (lines 28, 48 and 73) with C's 40-hex SHA.
- **Branch and push:** one push that creates `refs/heads/codex/spike-s1r1-linux`, which must not already exist. It equals admission `branch`.

## Network receipts (plain GET; stamps from `date -u`)

| Stamp (2026-11-09) | Request | Result |
|---|---|---|
| 19:32:54Z | `curl https://docs.github.com/en/billing/reference/actions-runner-pricing` | Pipe failed because of my shell quoting (curl 23). Output discarded, not hashed |
| 19:33:00Z | same URL | 170,415 B, `15e6e0b4…`; Linux 2-core x64 USD 0.006 |
| 19:33:06Z | `curl https://docs.github.com/en/billing/concepts/product-billing/github-actions` | 233,817 B, `41641635…`; storage USD 0.25 per GB-month |
| 19:33:12Z | `curl https://raw.githubusercontent.com/nodejs/node/ce7aaf1cee78b8cf0ce17364260535c418d3ed26/README.md` | 41,882 B, `66a4abdc…`, equals the capture |
| 19:33:20Z | `curl …/actions/checkout/3d3c42e5aac5ba805825da76410c181273ba90b1/action.yml` | 5,144 B, `d59219cb…`; `using: node24` |
| 19:33:20Z | `curl …/actions/upload-artifact/cf430e030ddbb5b0abf93d22962f4752f3646cd9/action.yml` | 3,603 B, `c5979822…`; `using: 'node24'` |
| 19:42:22Z | `curl …/actions/runner/d1eb12d4…/src/Runner.Common/HostContext.cs` | `a42a36a5…`, equals the capture |
| 19:42:22Z | `git ls-remote https://github.com/actions/runner 'refs/tags/v2.338.*'` | `cb665368…`, equals the capture |
| 19:42:29Z | `git ls-remote https://github.com/actions/runner-images 'refs/tags/ubuntu24/*'` | `c6d8ecd1…`; newest tag is still `ubuntu24/20261101.360` |
| 19:42:29Z | `git ls-remote https://github.com/actions/runner 'refs/tags/v2.3*'` | newest is v2.338.2; output not hashed |

## Source-read scope

**Read in full**
- the review prompt, the direction, the fresh-worker prompt and the worker final;
- Q-44 with both addenda, Q-17, Q-26 and Q-47;
- `surface.py`, `platform-surface-v8.json`, `prepare.py`, `session.py`, `integrity.py`, `acquire.py` (lines 1–375), `admission.json`, `supply.json` and `finalize.py`;
- the workflow draft v8, the packet v8, the note's v8 section, the README v8 diff and the revision report v8 (lines 1–189);
- `source-qualification-v8.md`.

**Read in part**
- the v7 review, lines 100–387;
- `run.mjs`: lines 1–40, the full diff and greps;
- `manifest.json`: the diff and selected keys;
- `supervise.py`, lines 74–84;
- the inspection and OpenPGP metadata JSON;
- the validation results and check outputs;
- the read log and acquisition receipts;
- the runner captures (selected lines);
- `v7/before/acquire.py`, lines 150–160;
- DECISIONS Q-6 row, Q22-1 and Q22-2;
- the recovery prompt, lines 23–45 and 155–175;
- the ledger and register diffs.

**Not read:** `CONVENTIONS.md`, the S1r1 brief, the v6 review, `inspect-node-v8.py` (beyond its path-set line) and the worker's helper scripts.

**Sweeps:** I did not re-run the confidentiality or secrets sweeps, because they touch `local-only-docs/` and `.env`. Their recorded outputs read clean (50 terms) and 0 hits.

## Conduct

- Read-only throughout: no file was written, created or deleted. All computation was in memory, with output only to stdout.
- The only code run besides parsing was one standard-library `ssl`/`importlib` test on synthetic data, with no network.
- I did not open `.env` or `local-only-docs/`.
- No spike or oracle code was executed or imported. There was no acquisition, install, compilation, Docker, git mutation or agent.
- No webfetch or web_search was used, and no partial-clone reads were needed. I asked the operator nothing.

## Overall answers

**(a) Source correctness:** correct and conforming to the 2026-11-09 Q-44 addendum.
- The inspection facts, the OpenPGP design, the narrowed parser, the admission and T7 bindings and the workflow are all verified.
- The platform-surface record is sound but slightly incomplete: lazily loaded stdlib modules are not recorded and there is no drift check over the session. These are completeness limits, not errors.
- The 1,584 s worst case is nominal; strictly it is about 1,604 s, still inside 30 minutes.

**(b) Technically ready for exact C/W construction now:** YES, on these conditions:
- C changes only the gate flags, the empty `unresolved` list and the recomputed hashes and digest;
- W is a descendant of C with the exact placeholder replacements in item 9;
- the exact-commit review, fresh pricing, budget and sweeps, and a separate operator run approval follow.

**(c) Defects that must be corrected first:** none. Optional, but cheapest to do before C:
- add `encodings.idna`, `stringprep` and `unicodedata` to the recorded Python modules;
- add a post-session `verify_unchanged`, or disclose the session-window limit;
- correct the worst case to about 1,604 s.

The residual risks are those in item 9. This review grants no acceptance and no permission to push. Both gates stay false and STOP-PAID stays present.

## Coordinator record — 2026-11-09T19:47:54Z

This copy reproduces the reviewer's final reply byte-exact above this heading. The original is at docs/planning/work/_coordinator/S1r1-v8-source-review-verbatim-2026-11-09.md (SHA256 43b4d743c1bd8a8c0de693d6e8de7bdb67e8fb15c9b9729af928f1b0dc98b6b8, 27,656 bytes; launcher session record node 4212).

- **Reviewer.** Context 8654171d was a fresh subagent_general chain. All 82 of its assistant nodes carry claude-opus-5-5-xhigh. It was held without reads until the coordinator verified its runtime, then started at 2026-11-09T19:23:56Z.
- **What it reviewed.** The frozen v8 checkpoint, SHA256 6c9107d26b259b5134dbb15ac8e39c66175a19b4398bc2df3333d1b4ee5b00c7, written by fresh worker 5d991d38 (98 assistant nodes, all claude-opus-5-5-xhigh), with the tracked v8 changes at c1f7ac6a6ec50f908281869d97b50e45af5b284e.
- **Disposition.** The review supports technical admission. Before constructing C, the coordinator directs a narrow v9 completeness revision of three items: record the lazily loaded idna/stringprep/unicodedata modules, re-verify the platform surface after the session or disclose the limit, and correct the worst-case figure to about 1,604 s. The ruling asks for every selected platform file, and no post-approval edit is allowed. A confirmation review of that delta follows.
- **Status.** This is a source-preparation review, not unit acceptance. Both gates remain false and STOP-PAID is unchanged.
