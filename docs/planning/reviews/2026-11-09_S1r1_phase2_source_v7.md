S1R1-V7-SOURCE-REVIEW
Tally: 5 PASS / 2 PARTIAL / 0 FAIL

This is a fresh, independent, read-only source review of the S1r1 v7 Linux preparation, as a delta against v6. It started at 2026-11-09T17:34:19Z; the last stamp is 2026-11-09T17:49:09Z. It reviews source preparation only. It does not accept the unit, approve execution or permit a push. Both admission gates stay false and STOP-PAID stays present.

**Binding**
- The review prompt has SHA256 `2883553298faa8469fe980221653cc4c2aa70fa23a2681d5804afca14f6ee96f` (79 lines, 8,898 bytes) and was read in full.
- The workspace is at HEAD `bf6920e0433f171aecc2a70ad9da14ed959ebc46` on `program/wave-1`.
- `git status` shows exactly the 9 permitted tracked files modified and the 3 new v7 artifacts untracked. `docs/planning/work/` is ignored.
- For all 9 changed files, the HEAD bytes equal the v6 snapshot bytes.

## 1. Identity and preservation: PASS

**Checkpoint**
- `phase2-source-checkpoint-v7.json` has SHA256 `80a87114…4f4e4a`.
- All 292 of 292 entries match on bytes and SHA256. Paths are unique, the file excludes itself, and `fileCount` is 292.
- The 292 entries are the 243 v6 paths, the frozen v6 checkpoint file and 48 v7 files: 45 WIP/raw files under `recovery/v7/` (17 raw captures, 9 `before/` copies, 19 others) and the 3 tracked artifacts.

**Receipts and frozen identities**
- All 9 external receipts match on bytes and SHA256.
- All 11 frozen identities match.
- The frozen v6 checkpoint matches (`5a10f354…`, 54,156 bytes), and so does the frozen v5 checkpoint (`1ad0c759…`, 30,967 bytes).

**Snapshots**
- v7 snapshot: 292 of 292 entries, no extras or missing files, and `checkpoint.json` is byte-identical to the checkpoint.
- v6 snapshot: 243 of 243 entries match the v6 checkpoint, and its `checkpoint.json` is exact.
- v5 snapshot: 137 of 137 entries, and its `checkpoint.json` is exact.
- Each of the 9 `v7/before/*` files equals the v6 snapshot bytes of its source file.

**Changed files**
- Exactly 9 live files differ from v6: the note, README, acquire, admission, integrity, manifest, prepare, session and supply. This equals `v6EntriesChangedInV7`.
- All other 234 v6 entries are byte-exact.
- The v5 entries that differ live are exactly those changed in v6 (canary, supervise, run) plus the 9 above.
- Every file under `docs/planning/work/S1r1/` (244) is covered by the v7 list, the frozen set, STOP-PAID or the checkpoint itself. No uncovered or modified earlier WIP or raw file exists.
- The note's v6 bytes (83,999) are an exact prefix of the v7 note (90,322 bytes).

**Governing hashes, gates and STOP-PAID**
- `GOVERNING_FILES` (`integrity.py:4`) has 25 entries, equal to the key set of admission `sourceHashes`. All 25 match.
- 7 of the 25 changed: README, acquire, integrity, manifest, prepare, session and supply.
- `admission.json` has SHA256 `ee7fbd63…6fd6745` (20,227 bytes) and `authorized: false`.
- Gates: `authorized`, `admissionAuthorized`, `supplyAuthorized`, `providerIdentityResolved` and `providerBaselineQualified` are all false. `supply.json` `authorized` is false, and the content-scope proposal `authorized` is false.
- STOP-PAID has SHA256 `bb0adeb6…`, 54 bytes, and reads "2026-11-01T23:07:39Z — no paid execution authorized".

**Read log**
- 64 rows. All 54 capture and non-spike local reads match their hashes.
- The 10 `spikes/` local-read rows match the v6 bytes, so they were read before editing.
- All 17 network rows record the exact request and rc 0.

## 2. The xz decode correction: PASS

I diffed `acquire.py` and `supply.json` against v6. The only removed safeguard text is the fixed `memlimit=67108864`. Everything else is additive or stricter.

I compared the new check against the primary xz file-format spec. GET receipts are in the network section. The v5.4.5 copy equals the worker capture, and master (v1.2.1) differs only in URLs and the RISC-V filter ID.

**Integers, `acquire.py:20–29`**
- At most 9 bytes, never past the field end, and the terminal byte may not be 0 except as the first byte.
- This is equivalent to the spec's §1.2 `decode()`.

**Stream header and footer, lines 42–44**
- Header: magic `FD 37 7A 58 5A 00`, flags byte 0 must be zero, check ID limited to {0, 1, 4, 10}, CRC32 over the flags (§2.1.1).
  - Reserved check IDs and the reserved high bits are refused, which is stricter than the spec's "SHOULD warn".
- Footer: `YZ`, flags equal to the header's, CRC32 over Backward Size plus flags (§2.1.2).
- Backward Size is computed as (stored + 1) × 4 and bounded at 64 KiB (line 46).
- Check sizes {0, 4, 8, 32} match §2.1.1.2.

**Index, lines 47–55**
- Indicator 0x00 and CRC32 (§4.1, §4.5). Count is greater than 0 and at most 1,024.
- Records (Unpadded Size, Uncompressed Size) per §4.3. Padding is 0–3 null bytes (§4.4).
- The declared uncompressed total must be at most `maxDecompressedBytes`.

**Block headers, lines 57–80**
- Size is (byte + 1) × 4, and 4 is refused, since that is the Index indicator (§3.1.1).
- Each header has a CRC32 (§3.1.7).
- `bflags & 0x3F == 0` means reserved bits 2–5 are zero and the filter-count field is 0, which encodes exactly one filter (§3.1.2).
- Optional Compressed Size must equal unpadded − header − check, and must be at least 1 (§3.1.3, §4.3.1). Optional Uncompressed Size must equal the Index record.
- Filter ID 0x21 with a one-byte property (§5.3.1). Header padding must be zero (§3.1.6).

**LZMA2 dictionary, lines 77–79**
- Reserved bits 6–7 must be zero and the raw value at most 40. The size is `(2|(v&1)) << (v/2+11)`, with 40 meaning UINT32_MAX. This exactly matches the spec's C code.
- −9 and −9e use raw value 28, which is 64 MiB, the maximum. The next grid value is 96 MiB, which is refused.

**Multi-block handling and layout**
- Offsets advance by the rounded Unpadded Size (§4.3.1 note), and the walk must end exactly at `index_at` (line 83).
- This refuses concatenated streams and Stream Padding (§2.2). The decoder already refused trailing data afterwards (`acquire.py:109`).
- Block Padding contents and the Check are left to liblzma, which validates them.

**The memlimit really decodes −9e and stays bounded**
- `xz.1` at `49053c0a` (lines 771 and 852) gives DecMem 65 MiB for −9 and −9e. liblzma 5.4.5 charges the dictionary plus fixed coder state (`lzma2_decoder.c:271–275`, `lz_decoder.c:301–304`), and the runner's library is `liblzma.so.5.4.5` (inventory).
- My own in-memory stdlib test (host Python 3.14.8) found these minimum memlimits:
  - preset 6: 8,454,776 bytes;
  - presets 9 and 9e: 67,175,032 bytes, which is the dictionary plus 66,168.
- Presets 9 and 9e fail at 67,108,864 and decode at 71,303,168.
- The declaration check `0 < max < memlimit ≤ max + 8 MiB` (line 34) bounds the limit at 68 MiB.

**Typed refusals and loosening**
- Every new refusal is a `Refusal` (a `RuntimeError` subclass) or is caught as `KeyError`, `OSError` or `LZMAError`, and exits 97 with a typed row (lines 276–280).
- Newly accepted inputs: only xz streams declaring a 64 MiB dictionary. No grid value lies between 64 and 96 MiB.
- Newly refused inputs: filter chains other than a single LZMA2, such as BCJ+LZMA2, which v6 would have decoded. This is stricter and declared.
- No other safeguard changed.

**Notes**
- **The binding bound is the memlimit, not the pre-scan.** For a crafted file, liblzma finds each next Block Header by decoding, not from the Index offsets the pre-scan walks, so the pre-scan is defence in depth plus a typed reason. The archive digest is pinned before unpacking, so crafting is outside the threat model.
- **The real archive's framing remains unobserved.** This is honestly declared (`realArchiveFilterFlagsObserved: false`; admission `unresolved[9]`).

## 3. Fail-closed hardening: PASS (minor notes)

**Typed-refusal paths**
- **`acquire.py`** adds `TypeError`, `AttributeError` and `IndexError` to its 97 handler, and reads `supply.json` through `integrity.bounded_json` with a dict-shape check (lines 221–223).
- **`prepare.py`** adds the same three classes to its integrity, component, derivation and record handlers (lines 20, 60, 67, 82). A top-level `refuse_malformed` handler (lines 94–102) overwrites `qualification.json` with a refusal and returns 97.
- Nothing converts a failure into success: every widened catch appends a failure or exits 97 or 98.
- **Minor:**
  - `prepare.py` does not catch `RuntimeError`. Under the runner's Python 3.12, `Path.resolve()` on a symlink loop raises `RuntimeError`, and deep JSON nesting raises `RecursionError`. These still exit 1, so the revision report's "nothing exits 1" is slightly overstated. The inputs are pathological and the result is still non-zero.
  - `session.py`'s top-level handler (lines 79–81) labels a late post-execution `TypeError`/`AttributeError` as `prerequisite_refusal` (97). It already did this for `OSError`/`RuntimeError`. `stop` is always a dict in practice, so this is labelling only.

**No-symlink and regular-file checks**
- `open_regular` (`integrity.py:6–13`) opens with `O_NOFOLLOW|O_NONBLOCK|O_CLOEXEC` and checks `S_ISREG` on the opened descriptor. That check is race-free for the final component and the file type, and a FIFO cannot block.
- `exact_path` (`is_symlink`, `resolve` equality) is path-based. A parent swap between the check and the open is possible, but this needs a concurrent same-user writer, and owned stop confirms no remaining processes.
- This is adequate for a consistency binding that the packet already says is not tamper-proof.
- `out/acquisition.json`, `supply.json`, the archive and `bin/node` all go through these checks.

**The member-digest refusal**
- `integrity.py:61`: `not isinstance(None, str)` is true, so `selected_node_digest_unbound` fires on None.
- Admission declares `executables.node.sha256: null` with an UNBOUND status, so derivation refuses today. This is intended and deliberately stricter than v6.

**Supervisor receipt**
- A non-dict JSON receipt now becomes `supervisor_protocol_failure` and returns 98 (`session.py:63–68`).
- `is True` on both stop records (`session.py:73–74`) is safe: `supervise.py:68` builds `confirmed` from an `and` chain of booleans, and both fallbacks set `False` (`supervise.py:171`, `session.py:57`). So validity is unchanged for every value the supervisor can produce.

**T7 chain and environment**
- The chain still holds: the W digest goes to `verified_declaration` (raw-byte digest before parsing), then to the 25 governing digests, then to `derive_resolution`. `prepare` saves the resolved admission only when there are no failures (line 90). The session re-derives it and compares (line 18), and `run.mjs:15–19` checks `S1R1_RESOLVED_ADMISSION_SHA256` against the file bytes.
- Environment propagation is unchanged: `session.py:26–29` has an empty diff, and `supervise.py`, `run.mjs` and the v6 workflow draft are hash-identical.

## 4. Grant wording, admission and manifest bookkeeping: PASS

**Grant wording against `run.mjs`**
- Line 221 passes `identityReadPath` only when the condition starts with `landlock`. Line 76 guards it to `owned-process-*`, exactly `/proc/${victimInfo.pid}/stat` and a positive safe integer PID. Line 81 appends `--ro`.
- Line 246 builds the signal argv directly with the same `--ro` grant for `landlock-net` and `landlock-scope`. The `control` condition gets no grant, and the guard does not apply.
- With `repetitions` 5 and `conditions` `[control, landlock-deny, landlock-net]`:
  - inspect cells: 2 × 5 = 10 samples, 30 dimension attempts;
  - signal cells: 2 × 5 = 10 samples;
  - total 20 samples carrying the grant.
- The signal grant pre-dates v6: the v5 snapshot's `run.mjs:242` has it, and the v5 review cites it at its line 103.
- `manifest.processIdentityReadGrant` and the README v7 text match exactly. The manifest diff otherwise changes only schema and status.

**Admission v7**
- The schema label changes, `executables` changes only for `node` (null digest plus status), and two `unresolved` items are appended. The first 9 are unchanged.
- **Minor:** `unresolved[6]` names only Ubuntu InRelease. The Node side of T2 is listed in the checkpoint `technicalBlockers` and in the content scope `notSufficientForRelease`, but not in admission. This does not affect fail-closed behaviour.
- Counts, cost envelope and register proposals are unchanged where claimed; see the counts section.

## 5. Unchanged-groups regression: PASS

These files are byte-identical to the v6 snapshot:
- `run.mjs` and `finalize.py`;
- all 11 `inputs/` files;
- `inventory.py`, `package.json` and `.gitignore`;
- `provider-baseline-v6.json` and `provider-observed-v5.json`;
- the v6 workflow draft and `current-register-proposals-v6.md` (by v6 checkpoint hash).

Of the v6 groups that passed, only two are touched:
- **Stop and supervision validity:** the `session.py` receipt-shape and `is True` changes reviewed above.
- **Finalization:** the new `xzDeclaredLayouts` field in `acquisition-bounds.json` is bounded. At most 1,024 records come to roughly 0.25 MiB, against `maxFileBytes` of 16,777,216 (manifest).

Workflow and cost, matrix, validity, mechanism and the broker logic are untouched.

## 6. The decision-options analysis: PARTIAL

**Primary-source rereads**

I checked 37 of roughly 55 new material claims, all by fresh GET or retained capture. Every one checked is accurate; any caveat is noted inline:

**Rotation**
1. `ubuntu24/20261101.360` was published 2026-11-02T13:32:48Z (target `add4380b`), and it is still the newest `ubuntu24` release in the top 30 at 17:40:49Z.
2. Its notes give kernel `7.0.0-1017-azure` and image `20261101.360.1`.
3. Cached Node.js went from `24.22.1` to `24.22.2`.
4. The only "Installed apt packages" change is brotli.
5. The tag list from 20260810 to 20261101 matches the doc.
6. No `20261025` tag exists.

**Runner-images README and image readme at `add4380b`**

7–9. README line 113 says weekly updates, line 105 describes the pre-release, and line 198 gives the 2–3-day deployment and the `Set up job` log.

10–12. The image readme gives Node 22.23.4 and 24.22.2 (lines 197–198), Python 3.12.3 (line 28) and Git 2.56.0 (line 80).

13. The toolset `node` entry is `22.*` and `24.*` (lines 28–35). It is sourced from the `actions/node-versions` manifest.

**Node signature and release keys**

14. The `.asc` is 3,449 bytes with SHA256 `458c81e9…`.
15. It contains the pinned line.
16. My in-memory packet parse (no verification): a v4 signature, class 0x01, public-key algorithm 22 (EdDSA), hash 8 (SHA-256), issuer fingerprint `5BE8A3F6C8A5C01D106C0AD820B1A390B168D356`, created 2026-10-21T10:35:25Z.

17–18. The Node README at `ce7aaf1c` documents `gpgv` at lines 96–115. The fingerprint appears at 781–782 in the "Primary GPG keys for Node.js Releasers" list and at 804 in a `recv-keys` command. The doc's "line 804" anchor is the weaker of the two.

19–21. release-keys HEAD is `481637f8`, `keys.list` line 28 has the fingerprint, and `gpg-only-active-keys/pubring.kbx` is 21,011 bytes, blob `bae91a9c…`.

**Node packaging and dist metadata**

22. `actions/node-versions` 24.22.1: `node-24.22.1-linux-x64.tar.gz`, 58,693,897 bytes, `sha256:13c8f138…`, published 2026-10-21T14:43:51Z.

23. 26.13.0 was published twice with different digests (`b1e22486…` on 10-29 and `a7511cc4…` on 11-02).

24. The noble-updates retained index has `gpgv 2.4.4-2ubuntu17.6`.

25. The dist index gives v24.22.2 as 2026-10-27 and not security. v24.22.1 is dated 2026-10-20 with `security: true`.

**PCRE2 and D-Bus applicability**

26. D-Bus `bus/selinux.c` sets `selinux_enabled` in pre-init (lines 243–252) and returns early `if (!selinux_enabled)` at line 271 and 10 later sites.
27. libselinux `is_selinux_enabled` needs `selinux_mnt && has_selinux_config`.
28. The inventory LSM list is `lockdown,capability,landlock,yama,apparmor,ima,evm`, with no selinux.
29. Only `/usr/bin/dbus-daemon` of the 9 rc-0 ldd roots lists `libpcre2-8.so.0`.
30. The checkout `git-command-manager.ts` grep count for "grep" is 0.
31. Git `grep.c` has the JIT probe at 285–289 and `pcre2_jit_compile` at 358.
32. The `.sig` is listed at 119 B in the v6 dist-index capture.

**Rulings and binding text**

33–37. These quotes are accurate:
- the Q-44 interpretation sentence;
- Q22-1's condition;
- line 49's cache-binary sentence;
- Q-47 as an early-adoption exception;
- Q22-2 keeping the floor fixed.

**Judgments**

**The binding-rule versus judgment table is mostly correct, with one material omission.**
- The "Supply qualification" row quotes line 49 from its second sentence. It omits the first: "The weekly hosted-runner image date identifies the environment; do not infer each executed component is younger than the floor from that bundle date alone."
- That is the binding text most directly about rotation, and it cuts both ways:
  - It supports A's "conditional on the recorded image".
  - It shows the binding author expected per-executed-component age qualification, against A's "no age claim for platform files".
- So per-file host qualification is not purely "interpretation". A is an operator-level scoping or relaxation of line 49 (and of Q-6's floor) for provider-preinstalled components. The conclusion that an operator ruling is needed stands, and is strengthened.

**No option is infeasible or mischaracterized under current rulings.**
- A, A2, B and C are fairly described, and the A2 trade-offs are accurate.
- C correctly defeats the Q-44 interpretation's intent.
- One possible strengthening of A, not a missing option: at run time, also record each executed host file's dpkg package and version against the retained authenticated indices. This would narrow, not close, the line-49 gap.

**B has no currently allowed resolver: correct.** Hosted images cannot be pinned or targeted. Pre-run receipts cannot describe the image that runs, and every route named needs new authority.

**Under A with S3 (or S1), the following still remains before technical admission:**
1. **Operator scope.** Authorize the Node-only read-only inspection, at most 33,000,000 bytes. Under S3, also the 21,011-byte keyring.
2. **The inspection itself.** Read the xz framing, the tar header manifest and the `bin/node` member digest and ELF data.
3. **A v8 source revision covering:**
   - **Platform-surface recording.** Replace the baseline gate at `prepare.py:46–60` and the records loop at 69–82.
   - **Items A's own list omits:**
     - Change the `prepare.py:40` `image_mismatch` comparison: `expectedImageVersion` is null.
     - Clear every admission `unresolved` entry, because `prepare.py:37`, `acquire.py:225` and `session.py:19` refuse while any remains.
     - Bind `executables.node.sha256`.
     - Revise the tar parser, which is very likely needed. This is inspected-code plus derivation, not observed:
       - Node's `tools/install.py` at `ce7aaf1c` (`try_symlink`, lines 31–36 and 106–112) creates symlinks for `bin/npm` and `bin/npx` (and corepack when enabled).
       - The recipe runs `tar -cf` with no `--format` (`node-Makefile:1340`).
       - The parser refuses any link entry at `acquire.py:156`, before member selection.
       - It probably also hits GNU magic at line 157 (unverified).
   - **S3 only:** an owned `gpgv --status-fd` step. It matches the archive line in gpgv's verified `--output` (not in the raw `.asc`) and requires the VALIDSIG primary-key fingerprint field to equal the pinned key.
4. **Coordinator dispositions** for T5 and T6.
5. **An independent v8 review**, then exact C/W, an exact-commit review, a fresh pricing and budget check, and the separate phase-2 run approval (Q-44 addendum).

**Would that run be bounded, useful and not refusal-only?** Yes, if the work above lands:
- one job, 30 minutes, attempt 1, modelled at USD 0.217 under the 0.25 ceiling and within 0.994 remaining;
- it would produce Landlock ABI and Landlock-only filesystem, TCP and scope denials with controls, and N ≥ 5 startup measurements, on one recorded image.

Residual risk: the harness has never executed, so the first execution is the paid run, and any bug ends in a typed refusal or invalid cells.

**S3's design is sound and correctly scoped.**
- The keyring bytes are new content scope, as the v7 proposal's `optionalKeyMaterialIfS3` says.
- `gpgv` presence is nominal but near-certain: the retained noble indices show `apt` Depends: `gpgv` (official metadata, not observed on the image). It must be recorded as platform surface.
- The trust anchor is GitHub TLS at a pinned commit. That corroborates nodejs.org rather than independently authenticating it, which the doc states.

## 7. Minimum operator decision: PARTIAL

The worker's "one ruling (A/A2/B/C) paired with S1/S2/S3", with the Node-only inspection as "a necessary but separate scope", does not by itself unblock A. The pause handoff (line 53) and the recovery no-acquisition boundary (around line 214) make the inspection an operator scope decision. Keeping it separate forces a second round trip.

One focused question is sufficient to unblock v8 preparation, though not execution. Its minimal content:
1. **The rotation ruling.**
   - Provider-preinstalled hosted-runner components are a declared platform surface: Python with its stdlib and modules, the compiler and headers, Git, the loader and libraries, D-Bus, shells, the action and runner runtime, and `gpgv` under S3.
   - The run records the image identity and each selected file's SHA256, and every result is conditional on that recorded image.
   - Line 49's per-artifact authenticated age, hash and provenance requirement, and the Q-6 floor, apply only to Heniochos-adopted artifacts, which today means only the Node archive.
2. **The authentication standard, as a sub-choice.** Under A only Node is adopted, so the Ubuntu side is moot. The choice is S3, which adds the keyring to the content authorization, or S1, recorded as a limitation.
3. **Within the A options, authorization of the Node-only read-only inspection.**
   - At most 33,000,000 bytes downloaded, at most 512 MiB decoded in memory and at most 20,000 entries.
   - No execution, no extraction to an executable location, no install.
   - Under S3, plus the 21,011-byte keyring.
   - The question should explain the original no-acquisition boundary.

A suggested option set is: A+S3 with inspection and keyring (recommended), A+S1 with inspection, A2, B and C.

These do not belong in the question:
- T5 and T6, which rest on judgment and are coordinator dispositions;
- the optional Ubuntu content batch, which is unneeded under A;
- phase-2 run approval, which comes later.

## Independently computed counts

- **Samples:** 240 + 80 + 5 + 35 + 1 + 25 + 5 + 10 + 21 + 25 = 447.
- **Warmups:** 2 × 5 + 2 × 3 = 16 (`run.mjs:268`, `278`). Nested srt commands: 0.
- **Oracle specifications:** 36 (15 nested-validity + 13 broker + 8 direct-bypass pairing), counted from `oracle-fixtures-v4.json`.
- **Grant samples:** 20.
- **Cost model:** (30 + 5 + 1) × 0.006 + 22,020,096 / 1e9 × 169/672 × 0.25 = USD 0.217384448.
- **Budget:** 1 − 0.0060023415 = 0.9939976585; after the reservation, 0.7439976585; inventory plus ceiling, 0.2560023415.
- **Content scope:** 33,000,000 + 119 + 21,011 = 33,021,130 bytes.
- **Checkpoint and changes:** 292 files (243 + 1 + 48), 9 receipts, 11 frozen identities, 25 governing hashes, 7 changed.

## Network receipts (plain GET; stamps are `date -u`)

| Stamp (2026-11-09) | Request | Result |
|---|---|---|
| 17:35:35Z | `curl https://tukaani.org/xz/xz-file-format.txt` | TLS error, 0 bytes (`e3b0c442…`) |
| 17:35:45Z | `curl https://raw.githubusercontent.com/tukaani-project/xz/master/doc/xz-file-format.txt` | 44,512 bytes, `acc324b9…`. Fetched again at 17:35:51Z for an in-memory diff (unhashed). |
| 17:35:46Z | `git ls-remote https://github.com/tukaani-project/xz` (master, v5.4.5) | master `941bde61…`, tag `9e483539…`, peeled `49053c0a…`. Output not hashed. |
| 17:35:51Z | `curl https://raw.githubusercontent.com/tukaani-project/xz/v5.4.5/doc/xz-file-format.txt` | `5bc5f117…`, equals capture |
| 17:40:48Z | `gh api -X GET 'repos/actions/runner-images/releases?per_page=30'` | Output discarded, unhashed |
| 17:40:49Z, 17:40:56Z | same request | 412,727 bytes, `526340ab…`. Differs from the worker's `0146ee84…` in mutable fields; the 20261101.360 body and stamp are identical. |
| 17:41:08Z | `git ls-remote https://github.com/actions/runner-images 'refs/tags/ubuntu24/*'` | 7,526 bytes, `c6d8ecd1…`, equals capture |
| 17:41:15Z–16Z | `curl https://raw.githubusercontent.com/actions/runner-images/add4380b0d6685806e9192c33c37359ee0aa4023/{README.md, images/ubuntu/Ubuntu2404-Readme.md, images/ubuntu/toolsets/toolset-2404.json}` | `7691efc4…`, `5993072a…`, `72d25917…`; all equal captures |
| 17:41:28Z | `curl https://nodejs.org/dist/v24.22.1/SHASUMS256.txt.asc` | 3,449 bytes, `458c81e9…`, equals capture |
| 17:41:36Z | `curl https://raw.githubusercontent.com/nodejs/node/ce7aaf1cee78b8cf0ce17364260535c418d3ed26/README.md` | 41,882 bytes, `66a4abdc…`, equals capture |
| 17:41:36Z | `git ls-remote https://github.com/nodejs/release-keys HEAD` | `481637f8…`, `a5441513…` |
| 17:41:37Z | `curl https://raw.githubusercontent.com/nodejs/release-keys/481637f813e912c4aa3622d7964ab426c97b8e8d/keys.list` | 1,189 bytes, `d1ed2bc5…`, equals capture |
| 17:41:51Z | `gh api -X GET 'repos/nodejs/release-keys/contents/gpg-only-active-keys?ref=481637f813e912c4aa3622d7964ab426c97b8e8d'` | 2,128 bytes, `821c1bff…`, equals capture |
| 17:41:52Z | `gh api -X GET 'repos/actions/node-versions/releases?per_page=15'` | 207,139 bytes, `9364513b…`. Mutable fields differ from `c609136f…`; the asset facts are identical. |
| 17:45:21Z | `curl https://raw.githubusercontent.com/nodejs/node/ce7aaf1cee78b8cf0ce17364260535c418d3ed26/tools/install.py` | 16,367 bytes, `84dd1a81…` |

## Source-read scope

**Read in full**
- the review prompt, the v7 preparation prompt and the worker final (`93619c29…`);
- the v7 decision options, revision report, source qualification, packet and content scope;
- the note's appended v7 bytes;
- `prepare.py`, `session.py`, `supply.json` and the S1r1 brief.

**Read in part**
- v6 review lines 1–200;
- the `acquire.py` diff plus lines 1–16 and 19–280;
- the full `integrity.py` diff;
- `run.mjs` lines 15–20, 74–82, 200–204, 219–223 and 244–248, plus loop greps;
- the `manifest.json`, `admission.json` and README diffs;
- `supervise.py` lines 60–71 and 155–172;
- `finalize.py` greps;
- the xz spec at lines 176–903, plus selected `xz.1`, `lzma2_decoder.c` and `lz_decoder.c` lines;
- DECISIONS: Q-6 row, Q-17, Q22-1, Q22-2, Q-26, Q-44 with its addendum, Q-46 and Q-47;
- the recovery prompt at lines 33, 49 and 145–215;
- pause handoff line 53;
- v6 raw captures: D-Bus SELinux, libselinux `enabled.c` and `regex.c`, git `grep.c`, `checkout-git-command-manager.ts` and `node-Makefile` lines 1318–1346;
- `active-closure-v6.json`, inventory greps, and the retained noble Packages (gpgv and apt stanzas, decoded in memory);
- the validation results and check outputs, read log, `fetch.py`, the derivation output, the coordinator verification and the worker-launch JSON.

**Verified by hash only**
- the v6 workflow draft and `current-register-proposals-v6.md`.

**Not read**
- `CONVENTIONS.md`;
- the Q-52/Q-53 addenda text;
- v6 review lines 201 onward and its tracked copy;
- the v6 follow-up prompt;
- `mutable-source-changes-v7.json`, `progress-v7.md`, and the v7 helper and validation scripts. I ran my own derivation instead.

I did not rerun the confidentiality or secrets sweeps, because both touch `local-only-docs/` or `.env`. Their v7 outputs read clean and 0 hits.

## Conduct

- Read-only throughout: no file was written, created or deleted. All computation was in memory.
- I did not open `.env` or anything under `local-only-docs/`.
- No spike or oracle code was executed or imported. There was no acquisition, install, compilation, Docker, git mutation, agent, webfetch or web_search.
- No partial-clone reads were needed. I asked the operator nothing.

## Overall answers

**(a) v7 source correctness.** Correct as preparation.
- The xz correction conforms to the specification and is bounded: −9e decodes at 68 MiB, and memory stays bounded by the memlimit.
- The hardening fails closed without masking failures.
- The grant wording and the bookkeeping are exact.
- Minor items, none load-bearing: `prepare.py` does not catch `RuntimeError`; the post-run 97 label; the missing Node T2 entry in admission `unresolved`; the README anchor.

**(b) Technical readiness for exact-commit preparation now.** No. It is blocked on the operator decision, then the Node-only inspection, then a reviewed v8 source revision. That revision needs platform-surface recording, the `prepare.py:40` and `unresolved` changes, member-digest binding, a likely tar-parser change for links and GNU/PAX headers, and under S3 the gpgv step. T5 and T6 also need coordinator dispositions. Building C and W now would produce a refusal-only run.

**(c) The minimum operator decision and the work remaining under each option.** The decision is one question with the content in item 7: A plus S3 or S1, with the Node-only inspection (and the keyring under S3) authorized inside the A options.
- **A:** the item 6 work, then an independent review, exact C/W, exact-commit review and a separate run approval. This yields a bounded, useful run on a recorded image.
- **A2:** no Node acquisition, parser change or inspection is needed, unless official correspondence is wanted. It needs an exact cached-version pin, which rotation can break (24.22.1 is already gone). The Node identity becomes the provider's build.
- **B:** nothing until new authority is granted (a non-rotating host, a plan or account change, or a verifier install).
- **C:** no spike work. OBS-S4-003 needs re-owning, and X4 inherits the measurement and the rotation question, against Q-44's intent.

**For the coordinator**
- Fix the decision-options and packet framing before presenting: add line 49's first sentence and bundle the inspection authorization into the question.
- Optionally record the S3 implementation details for v8.
- Both gates stay false and STOP-PAID stays present. This review grants no acceptance and no permission to push.

## Coordinator record — 2026-11-09T17:52:03Z

This copy reproduces the reviewer's final reply byte-exact above this heading. The original is at docs/planning/work/_coordinator/S1r1-v7-source-review-verbatim-2026-11-09.md (SHA256 8c7184db634b833ceaf10a120c30b573df2413f1c06f6ec24c0a88298cdaf524, 30,456 bytes; launcher session record node 2196).

- **Reviewer.** Context 659a74b7 was a fresh subagent_general chain. All 91 of its assistant nodes carry claude-opus-5-5-xhigh. It was held without reads until the coordinator verified its runtime, then started at 2026-11-09T17:34:03Z.
- **What it reviewed.** The frozen v7 checkpoint, SHA256 80a8711410725a5dcb853b19387e43a9eab088fd2e2231cb62cb6a0fda4f4e4a, written by verified worker cee9f09a (137 assistant nodes, all claude-opus-5-5-xhigh). The coordinator had already verified that checkpoint independently and snapshotted it at docs/planning/work/_coordinator/S1r1-phase2-source-v7-20261109/.
- **Status.** This is a source-preparation review, not unit acceptance, and no repair unit is opened. Both gates remain false and STOP-PAID is unchanged.
- **Next.** The reviewer's framing corrections for the operator decision, line 49's first sentence and bundling the inspection into the question, are applied in the coordinator's presentation, not by editing the frozen v7 artifacts.
