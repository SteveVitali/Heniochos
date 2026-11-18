# S1r1 v8 — read-only inspection of the Node 24.22.1 linux-x64 archive

Recorded: 2026-11-09T19:10:02Z. Preparation evidence only, authorized by DECISIONS Q-44 "Addendum 2026-11-09" (content authorized: one read-only acquisition on this Mac). Nothing from the archive was executed, extracted to disk or installed, no verifier was installed, and the spike's own parser was not run. Both authorization gates stay false and STOP-PAID is unchanged.

## 1. Acquisition (plain GET, exactly the three authorized files)

| Stamp (2026-11-09) | URL | Bytes | SHA256 | Check |
|---|---|---|---|---|
| 18:44:53Z | `https://nodejs.org/dist/v24.22.1/node-v24.22.1-linux-x64.tar.xz` (`--max-filesize 33000000`) | 32,026,916 | `6c172a9ab6718f7b801fb5a7bd486af2ee5e32758086a04b84fcce2aa77095e6` | equals the pinned digest |
| 18:44:53Z | `https://raw.githubusercontent.com/nodejs/release-keys/481637f813e912c4aa3622d7964ab426c97b8e8d/gpg-only-active-keys/pubring.kbx` | 21,011 | `140f2ad5260fd62773b6243ce8e1d3009645d558f121b8262c55e383dc285932` | git blob SHA1 `bae91a9ce595d5775a2e2a998af04dee044c865d`, as pinned |
| 18:44:53Z–18:44:54Z | `https://nodejs.org/dist/v24.22.1/SHASUMS256.txt.sig` | 119 | `4e8fc0160f74781e90e3faf3f8218a72f4cee84d3ac80b9b6d448cec5b8bb7ad` | size as listed |

- Each request was `curl -sS --fail --proto =https` with no redirect following and no credentials, returning HTTP 200 with rc 0.
- The bytes are kept unchanged in `docs/planning/work/S1r1/recovery/content-review-v8/raw/`, and the receipts are in `acquisition-receipts-v8.json` beside it.
- Because the archive hash matched, the inspection went ahead.

## 2. Method

`content-review-v8/inspect-node-v8.py` uses only the Python standard library and imports nothing from `spikes/`. It ran from 2026-11-09T18:47:23Z to 18:47:25Z and did the following:
- read the archive into memory and parsed the xz framing independently of the spike, following xz-file-format 1.1.0;
- decoded in memory with `lzma` at memlimit 71,303,168, within ≤ 512 MiB decoded and ≤ 20,000 entries;
- walked every raw 512-byte tar header;
- hashed the `bin/node` member in memory and parsed its ELF header, program headers and dynamic section as metadata only.

No member was written anywhere. The outputs are metadata only:
- `node-inspection-v8.json` (SHA256 `f7efb9cf…`);
- the full per-header manifest `node-tar-header-manifest-v8.json` (6,866 entries, SHA256 `4d0d5886…`).

## 3. xz framing

| Field | Observed |
|---|---|
| Stream header | magic `FD 37 7A 58 5A 00`, flags `00 04`, CRC32 valid |
| Check type | 4 = CRC64 |
| Stream footer | `YZ`, flags equal to the header's, CRC32 valid, Backward Size 16 |
| Index | indicator 0, one record (Unpadded Size 32,026,875; Uncompressed Size 207,052,800), 2 zero padding bytes, CRC32 valid |
| Blocks | one Block at offset 12. The header is 12 bytes, flags `0x00` (one filter, no Compressed or Uncompressed Size fields) and its CRC32 is valid. The single filter is ID `0x21` (LZMA2) with property byte `0x1c` = 28, a **64 MiB dictionary (67,108,864 bytes)**. Header padding is zero. |
| Layout | the Block walk ends exactly at the Index: a single stream with no stream padding |
| Decoding | 207,052,800 bytes, equal to the Index total; decoder at EOF with no unused data or trailing bytes |

**Against the v7 pre-scan, by reading `acquire.py`.** Every condition holds, so the v7 xz pre-scan accepts this stream and the 64 MiB + 4 MiB memlimit decodes it:
- check ID 4 is in {0, 1, 4, 10};
- Backward Size 16 ≤ 65,536;
- record count 1 ≤ 1,024;
- the header length is not 4;
- `bflags & 0x3F` = 0;
- the data size is 32,026,855, which is ≥ 1;
- filter `0x21` with property size 1;
- dictionary byte 28 ≤ 40, with no reserved bits set;
- 64 MiB ≤ `maxXzDictionaryBytes`;
- zero padding;
- the walk ends at the Index.

The decode run used this Mac's liblzma, not the runner's 5.4.5. The v7 review measured the decoder overhead at 66,168 bytes, against the 4 MiB allowance.

## 4. Tar header manifest

| Field | Observed |
|---|---|
| Headers | 6,866 in total: 5,888 real entries plus 978 GNU long-name headers |
| Type flags | `0` regular ×4,797; `5` directory ×1,088; `2` symbolic link ×3; `L` GNU long name ×978. No `1` (hard link), `x`/`g` (PAX), `K` (GNU long link), `S` (sparse) or special types |
| Magic | all 6,866 are GNU (`ustar␠␠\0`); none is POSIX `ustar\0` + `00` |
| GNU extension area (bytes 345–499) | all zero in every header, so there are no atime/ctime/offset/sparse fields |
| Numeric encodings | mode, uid, gid, size and mtime are NUL-terminated octal in all headers. The checksum is octal with a trailing space. devmajor/devminor are empty. There are no base-256 numbers. All checksums are valid |
| Long names | 978 `L` headers, each named `././@LongLink`, mode 0644, owner `root`/0, payload length = name + 1 (102–132 bytes). Each applies to the next header (927 regular files and 51 directories). The following header's name field equals the first 100 bytes of the long name in all 978 cases. No `L` follows another `L` |
| Links | `bin/npm → ../lib/node_modules/npm/bin/npm-cli.js`, `bin/npx → ../lib/node_modules/npm/bin/npx-cli.js`, `bin/corepack → ../lib/node_modules/corepack/dist/corepack.js`; all size 0, mode 0777 |
| Paths | all under `node-v24.22.1-linux-x64/`. No duplicates and no absolute or `..` path. The longest is 131 bytes, with 978 over 100 bytes and none over 512. All are ASCII. The sorted path-set SHA256 is `bfc3f1a458f48e578dcf1010f8ffa6528da12add71bf0c72d0e4eb4bc555f4a9` |
| Owners | real entries are uid/gid 1001 `iojs` |
| End | the end marker is at decoded offset 207,050,240, followed by 4 more zero blocks; 207,052,800 = 20,220 × 10,240 |
| Order | `node-v24.22.1-linux-x64/` (5), `…/bin/` (5), `…/bin/node` (0, header offset 1,024), `…/bin/npm` (2), `…/bin/npx` (2), … |

**Against the v7 tar parser, by reading `acquire.py` v7.** The v7 parser would have refused at the very first header:
- `acquire.py:157` requires POSIX `ustar\0`/`00`, and the first header carries GNU magic (`tar_format_not_reviewed`).
- Had the magic passed, `acquire.py:156` would have refused the `L` headers and the three links (`tar_extended_link_sparse_or_special_not_reviewed`).

The parser therefore had to change. The narrow change is described in `phase2-source-revision-v8-2026-11-09.md` §2.3.

## 5. `bin/node`

| Field | Observed |
|---|---|
| Member | `node-v24.22.1-linux-x64/bin/node`, type `0`, mode 0755, uid/gid 1001, mtime 1792521603 |
| Bytes | **126,879,696** |
| SHA256 | **`e32e2d16081cf644f88392934288086e7662529d0d43277c34f7aad2207cfafb`** |
| ELF | ELFCLASS64, little-endian, OS/ABI 3, ET_EXEC, EM_X86_64 |
| PT_INTERP | `/lib64/ld-linux-x86-64.so.2` |
| DT_NEEDED | `libdl.so.2`, `libstdc++.so.6`, `libm.so.6`, `libgcc_s.so.1`, `libpthread.so.0`, `libc.so.6`, `ld-linux-x86-64.so.2` |
| RUNPATH/RPATH | none |
| Version needs | highest GLIBC_2.28; GLIBCXX up to 3.4.21; CXXABI up to 1.3.11; GCC_3.4 |

These facts are metadata only, and nothing was executed. `libstdc++.so.6`, `libgcc_s.so.1`, `libdl.so.2` and `libpthread.so.0` are not among the inventory's 25 observed libraries. In v8 they are platform surface, recorded at run time from the session controller's own `/proc/self/maps`. Whether the image's glibc and libstdc++ satisfy these version needs is not observed. If the loader fails, the session refuses before any sample runs.

## 6. OpenPGP metadata (no verification)

`content-review-v8/openpgp-metadata-v8.py` parses metadata only and is not a verifier (output `openpgp-metadata-v8.json`, 2026-11-09):
- **Keyring.** It is a keybox with 9 blobs, 8 of them OpenPGP. The pinned fingerprint `5BE8A3F6C8A5C01D106C0AD820B1A390B168D356` is present as a **primary** v4 EdDSA (Ed25519) key. No user-ID text was recorded.
- **The clearsigned `.asc` captured in v7** (3,449 bytes, `458c81e9…`). It holds one signature packet: v4, class `0x01`, algorithm 22, SHA-256, issuer fingerprint = the pinned primary key, created 2026-10-21T10:35:25Z. The SHA-256 over the canonical cleartext plus the signature trailer begins `c6c0`, which equals the packet's left-16 field. The cleartext equals the v5 plain `SHASUMS256.txt` capture (3,171 bytes, `fdfbffc9…`), and the archive line occurs exactly once.
- **The detached `.sig`.** Class `0x00`, the same key and creation time. Its digest over the v5 plain capture begins `2312`, equal to its left-16 field.

A left-16 match checks the signed bytes; it does not authenticate them. Authentication happens on the runner, where the image `gpgv` verifies the pinned `.asc` against the pinned keyring before extraction. The Node README at `ce7aaf1c` lists this fingerprint under "Primary GPG keys for Node.js Releasers" at line 781; the entry spans lines 780–781.

## 7. What this does not establish

- The Node archive was not executed, and `bin/node` was not loaded.
- The image's glibc/libstdc++ compatibility, the runner's liblzma decode and the signature's validity under `gpgv` are all unobserved. Each is checked on the runner, where a failure is a typed refusal.
- The real archive's compatibility with the v8 parser is established only by reading the code against this manifest. The parser has never run.
