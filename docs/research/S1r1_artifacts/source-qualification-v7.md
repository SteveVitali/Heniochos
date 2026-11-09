# S1r1 v7 selected-source qualification

Recorded: 2026-11-09T17:21:39Z. Preparation only. This report supersedes `source-qualification-v6.md` only where it says so; every v6 statement not mentioned here stands, with its v6 evidence. V7 primary captures and receipts are in `docs/planning/work/S1r1/recovery/v7/source-read-log-v7.jsonl` and `raw/`. The rotation, authentication and T5/T6 analyses are in `phase2-decision-options-v7.md`. Nothing was executed, acquired, installed or compiled.

## T4 — Node archive decoding: the xz decode limit (corrected in source)

**The v6 defect.** v6 `acquire.py` line 24 decoded xz with `memlimit=67108864`. The pinned Node recipe sets `XZ_COMPRESSION ?= 9e` (`node-Makefile` line 1058) and applies it at line 1344 (`xz -c -f -$(XZ_COMPRESSION) $(BINARYNAME).tar > $(BINARYNAME).tar.xz`, after `tar -cf` at line 1340; v6 capture, SHA256 `8d90c42e…`).

The xz 5.4.5 manual (`tukaani-project/xz@49053c0a` `src/xz/xz.1`, GET 2026-11-09T17:10:53Z, SHA256 `b8611c70…`) gives the following for `-9` and `-9e`:
- DictSize 64 MiB and DecMem 65 MiB (lines 771 and 852).
- "The exact decompressor memory usage is slightly more than the LZMA2 dictionary size" (lines 807–812).

liblzma 5.4.5 charges the dictionary plus the fixed coder state (`lzma2_decoder.c` lines 271–275; `lz_decoder.c` lines 301–304). The runner's observed `liblzma.so.5` resolves to `liblzma.so.5.4.5` (inventory), consistent with noble's `5.6.1+really5.4.5`.

**Derivation** (`derive-xz-v7.py`, Python standard library only, on synthetic in-memory data; output `derive-xz-v7.out.json`, 2026-11-09T17:12:08Z–17:12:15Z, host Python 3.14.8):
- At the v6 limit, presets 0–8 decode, while 9 and 9e raise `LZMAError`.
- The smallest decoding memlimit for every preset was the dictionary plus 66,168 bytes on this host's liblzma.
- All presets decode at the v7 limit of 71,303,168 bytes (64 MiB + 4 MiB).
- The runner's liblzma version differs from the host's, so the 4 MiB allowance is about 63 times the measured overhead. It is a bounded margin, not a measured runner figure.

**V7 source correction** (`acquire.py`, `supply.json`). Before any decoder exists, `xz_declared_layout` reads only the fixed xz framing, as specified by `xz-file-format.txt` Version 1.1.0 (2022-12-11) at the same pin (SHA256 `5bc5f117…`) (lines 328–430, 490–612, 639–750 and 837–880):
- The stream header and footer: magic, flags, check type and CRC32, and footer flags equal to header flags.
- Backward Size, bounded by `maxXzIndexBytes` 65,536.
- The Index: indicator, CRC32, records, zero padding, and a record count of at most `maxXzBlocks` 1,024. That covers 512 MiB at xz's minimum default multi-threaded block size of 1 MiB (xz.1 lines 892–898).
- Every Block Header: CRC32, reserved bits, exactly one filter, minimal multibyte integers, optional size fields matching the Index, filter ID `0x21` (LZMA2) with a one-byte property, the dictionary encoding (reserved bits and values ≤ 40), and zero header padding.

It refuses:
- any dictionary above `maxXzDictionaryBytes` 67,108,864, which is the `-9`/`-9e` dictionary;
- any declared uncompressed total above `maxDecompressedBytes`;
- any layout other than one single stream (no concatenation and no stream padding), consistent with the existing trailing-data refusal.

The decoder memlimit comes from `xzDecoderMemlimitBytes` 71,303,168. A declaration outside `maximum < memlimit ≤ maximum + 8 MiB` refuses. The memlimit remains a second guard for every Block.

Every other parser safeguard is unchanged:
- strict ustar with no PAX, GNU, sparse, link or special entries;
- base256 refusal, checksum, traversal, duplicates and padding checks;
- the member, extracted, decoded and download bounds;
- the 180-second deadline;
- selection of `bin/node` after header validation.

The layout is recorded in `acquisition-bounds.json` as `xzDeclaredLayouts`.

**Still unobserved.** The real archive's stream and block filter flags (dictionary size, block count, check type), its tar header format and link entries, and the `bin/node` digest and ELF data. The archive is unread. The xz correction removes a refusal that the recipe predicts; it does not establish compatibility. The v6 link/PAX/GNU concern stands. The member digest is now a declared requirement: `integrity.derive_resolution` refuses `selected_node_digest_unbound` while admission `executables.node.sha256` is null.

## T1, T3, T5 — weekly image rotation (new)

The review's group-1 gap is confirmed from primary metadata:
- `ubuntu24/20261101.360` was published 2026-11-02T13:32:48Z, and its notes change cached Node 24.22.1 to 24.22.2.
- The runner-images README says updates deploy weekly over 2–3 days, and that a build's image is identified only in its own set-up log (lines 105, 113 and 198).

The effect is that a pre-run, source-bound baseline (`prepare.py:46–60`) cannot be bound to the image that will run. See the decision options §1–§3. The v6 baseline design remains in source as a fail-closed placeholder. V7 implements no rotation option, because the choice depends on how a binding rule is read and needs an operator ruling.

## T2 — authentication standard (analysis; no change)

The inconsistency between OpenPGP for Ubuntu/PPA metadata and TLS for Node's `SHASUMS256.txt` is documented in decision options §4. That section gives the GET-only OpenPGP route for Node:
- `SHASUMS256.txt.asc`, whose packet declares fingerprint `5BE8A3F6C8A5C01D106C0AD820B1A390B168D356` (parsed, not verified);
- that fingerprint listed in the README at `ce7aaf1c` (line 804) and in `nodejs/release-keys@481637f8` `keys.list` (line 28);
- the 21,011-byte active-keys keyring, as metadata only.

No verifier was found locally under the bounded discovery, which is not proof of absence everywhere. Nothing was installed and no signature was verified.

## T6 — PCRE2 scoped applicability (added)

See decision options §5 for the table labelled by evidence class:
- Only `dbus-daemon` links PCRE2 among the nine active roots, and its libselinux path is gated by SELinux enablement, which is absent from the LSM list.
- The pinned checkout's Git command set passes no grep pattern, so Git's PCRE2 compile and JIT path in `grep.c` is not reached on the inspected path.
- CVE-2026-89157 is 32-bit only, and CVE-2026-86145 is in `pcre2_dfa_match`, which the inspected callers do not call.

This is PARTIALLY VERIFIED applicability, not a security disposition. There is no upgrade and no Q-47 exception.

## Supply-date note

The Node dist index (GET 2026-11-09T17:09:47Z) dates v24.22.1 as 2026-10-20, flagged security. The clearsigned checksum file's signature was created 2026-10-21T10:35:25Z. `supply.json` keeps `publishedAt` 2026-10-21T00:00:00Z from the v5 release-page reading. Using the later of the two dates is the conservative choice for the age floor, which both clear. The field is unchanged.
