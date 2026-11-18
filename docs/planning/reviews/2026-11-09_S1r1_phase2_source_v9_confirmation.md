S1R1-V9-CONFIRMATION-REVIEW
Tally: 7 PASS / 0 PARTIAL / 0 FAIL

v9 closes all of v8's item-3 partial and the optional items without breaking anything v8 passed. It is ready for exact C/W construction. This is not unit acceptance or push permission; both gates are false and STOP-PAID is present.

The prompt file matched its SHA256 (`3ed15fb9…332c`, 46 lines) at 2026-11-09T20:10:00Z and I read it in full. The workspace stayed clean at `9c6e8d3eda1accea669571227af52ef44f6a2cfd` from 20:10:00Z to 20:17:37Z, and the checkpoint stayed at `21f0ab17…`. These inputs all matched their stated SHA256: the v8 review verbatim (`43b4d743…`), the v9 direction (`2104d1f7…`) and the worker final (`0b4f3de3…`).

## 1. Identity and preservation: PASS

**Checkpoint and receipts**
- All 369 entries re-hash with 0 mismatches. Every path is unique, and nothing under `docs/planning/work/S1r1/` or the spike tree is uncovered.
- The 369 are the 342 v8 paths, the v8 checkpoint file, 25 v9 WIP files and the new tracked revision report.
- All 18 external receipts match: the 15 from v8 plus 3 new ones (the v8 review, the v9 direction and the v8 snapshot `checkpoint.json`).
- The 11 frozen identities match and equal v8's set.
- The v8, v7, v6 and v5 checkpoints match (`6c9107d2…`/80,849 B, `80a87114…`, `5a10f354…`, `1ad0c759…`), as do the 3 content captures and STOP-PAID (`bb0adeb6…`).

**Snapshots**
- In both snapshots, `checkpoint.json` is byte-identical to its checkpoint.
- The v9 snapshot's 369 files and the v8 snapshot's 342 files all match.

**Changes from v8**
- Exactly 8 v8 entries changed, all permitted: the note, plus 7 spike files (`README.md`, `acquire.py`, `manifest.json`, `platform-surface-v8.json`, `prepare.py`, `surface.py` and `admission.json`).
- The note's v8 bytes (97,205) are an exact prefix of v9 (99,170). The README's v8 bytes (10,877) are an exact prefix of v9 (12,592).
- All 7 `v9/before/` copies equal the v8 snapshot bytes.
- `admission.json` differs from v8 only in `schema` and 6 `sourceHashes`. It is 24,806 B, `2ffd54f99a09…`.

**Governing set and gates**
- The 29-entry tuple in `integrity.py:5` equals the `sourceHashes` keys, and all 29 hashes match.
- `integrity.py`, `session.py`, `run.mjs`, `finalize.py`, `supply.json` and all inputs keep their v8 hashes.
- All gates are false: `admission.authorized`, `supply.authorized` and `providerIdentityResolved`. The 2 release items remain.

**The read-log incident**
- `v8/source-read-log-v8.jsonl` is 18,607 B. It equals both the v8 checkpoint entry and the v8 snapshot copy.
- `v9/v8-readlog-accidental-append-v9.txt` is exactly 559 B: two JSONL records stamped 2026-11-09T19:54:28Z, logging the v9 direction and the v8 review with their correct hashes.
- That is exactly what the v8 helper writes. `v8/logread.py` only appends to its fixed `LOG`, so it could not have touched any other file.
- The v9 read log re-records the same two reads at 19:55:04Z with the v9 helper, whose `LOG` is the v9 file.
- Nothing else frozen changed. The only residue is the v8 read log's modification time. The bytes alone cannot prove what was truncated, but every check is consistent with the report.

## 2. Item 3a, executed Python files: PASS

**The lazy imports are now recorded and re-checked**
- `encodings.idna`, `stringprep` and `unicodedata` are added to `stdlibModules` in `platform-surface-v8.json`.
- The bootstrap imports them (`surface.py:152–153`), so their `__file__` and `__cached__` become rows in `out/platform-surface.json`. If Ubuntu builds `unicodedata` into the interpreter, it is covered by the interpreter's own row.
- That is the one record that `derive_resolution` binds and that every row carries. It is re-verified at the full stage and again post-session.

**The "nothing else loads lazily" claim is credible.** The worker's synthetic test (Mac Python 3.14.8, `-I -S -B`) agrees with my own v8 test. Reading the code paths for the runner's 3.12:
- **HTTPS:** `urllib.request` and `http.client` import `ssl`, `email.parser` and `email.message` at import time. Header parsing and fixed-length reads add nothing at call time, which the fake-socket step confirms.
- **`ssl`:** only `_encode_hostname` loads the IDNA codec.
- **`socket`:** the DNS lookup is C code.
- **The rest:** `json`, `hashlib`, `lzma`, `zlib`, `datetime.fromisoformat`, `subprocess` (`_posixsubprocess` and `selectors` load at import), `tempfile.mkdtemp`, `shutil.which`, `platform.machine`/`release`, `ctypes.CDLL(None)` and the spike's own module loading all add no Python module at call time.
- **`tarfile`:** not used (`acquire.py` imports no `tarfile`).
- **Encodings:** with `LC_ALL=C`, UTF-8 mode is on, so `encodings.utf_8` loads at startup and is recorded. `ascii`, `latin-1` and `iso-8859-1` use built-in fast paths.

**Where the runner's Python 3.12 differs from this Mac's 3.14 (darwin)**
- The macOS-only `_scproxy` import does not apply on Linux.
- Linux uses Ubuntu's OpenSSL 3.0 and glibc's dynamically loaded NSS host-lookup modules. The NSS modules are C libraries, captured only by the acquisition `after-extraction` maps (bound by digest, but not drift-checked).
- 3.13 and 3.14 defer some stdlib imports. That only means 3.12 records more at import time, not less.

**Three minor notes**
- **The new ISO-timestamp branch.** If gpgv ever reports the signature time in ISO form, `datetime.strptime` (`acquire.py:62`) lazily loads `_strptime`, `calendar` and `locale`, which are not recorded. gpgv reports epoch seconds by default, so this branch is not expected to run.
- **A wording nit, moderate confidence.** `lazyImportNote` credits `socket.getaddrinfo` with the IDNA load too. For an ASCII host, CPython takes a fast path that skips the codec. This is harmless because the three modules are declared either way.
- **Self-check.** Option (a) is not self-checking at run time: a module missed by the analysis would go unrecorded silently. This is acceptable given the evidence, and the direction allowed it.

**Classification of spike files**
- `classify` (`surface.py:15–20`) labels files under `vendor/` as adopted-node and other spike-tree files as adopted-governed-source; everything else is platform.
- The bootstrap's own modules (`__main__` `prepare.py`, `integrity.py` and `surface.py`) go to family `governedSource` (`surface.py:157–166`), and every row now carries a `class`.
- Maps rows under `vendor/` stay `adopted`.
- This is correct: governed Heniochos source is neither provider platform nor the adopted Node archive.

**Optional Git copy and `Runner.Listener`**
- The exec-path `git` copy is recorded when it exists. Absence means nothing can run from that path, so no executed file goes unrecorded.
- `Runner.Listener` is recorded when it is found above the worker; otherwise `listenerLimit` is stated (`surface.py:215–225`). The `runnerRuntime` family itself stays mandatory (`runner_worker` refuses if the worker is not found).
- This is consistent with "each selected platform file": these two are conditionally selected, and absence is recorded in the run's own record.
- Refusing instead would make the run depend on a process-tree assumption that is not evidenced, with no gain in measurement validity.
- One edge: an oversized listener maps file (> 4 MiB) still refuses, because only `OSError` is caught. That ends in a typed refusal.

## 3. Item 3b, post-session drift: PASS

**Placement and environment**
- The new step at workflow lines 87–97 has `if: always()` and runs after the session and before finalization and upload, both of which keep `if: always()`.
- It passes `S1R1_ADMISSION_SHA256`, `S1R1_IMAGE_VERSION` and `S1R1_IMAGE_OS`, which is everything `post_session` reads; the kernel comes from `os.uname()`. So there is no false `imageChanged`.

**Behaviour** (`prepare.py:28,107–146`)
- It verifies admission integrity, then re-hashes the record within a fresh hard 60 s budget and always writes `platform-drift.json`. That file is exported: `fixedJSON` now has 39 names, plus 447 samples = 486 ≤ 1,024.
- On `unchanged`: `summary.json` gets `platformDrift` and `imageAttributable: true`, exit 0.
- On drift, an image change, a deadline overrun or a malformed input:
  - `summary.json` gets `imageAttributable: false`, `incomplete: true` and the not-attributable verdict;
  - the prior verdict is kept in `overallVerdictBeforePlatformReverification`;
  - the step exits 98.
- Sample rows are never touched.

**Labels**
- `verify_unchanged` (`surface.py:243–254`) returns the deadline overrun separately; it is never reported as a change.
- The full stage reports `platform_reverification_deadline` (`prepare.py:72`). The post-session stage reports `reverification_incomplete`.

**Can drift go unreported?** Not for recorded files. Packet line 41 rules that results are attributable only when post-session reports `unchanged`, which also covers a missing drift file. Residual gaps:
- **Files seen only in owned-stage maps** (for example the NSS host-lookup libraries) are recorded but not drift-checked. The session's start and end maps are not compared in-run; the coordinator can compare them offline.
- **Integrity failure post-session.** If the post-session integrity check itself fails, which needs governed files to change mid-run:
  - it exits 97 with no drift file, which still counts as not attributable;
  - it overwrites the full stage's `qualification.json` (`prepare.py:21–25`), a small loss of evidence.
- **Summary annotation failure.** If annotating `summary.json` fails, the step exits 98 but `platform-drift.json` still says `imageAttributable: true`. The 98 itself is conservative.
- **Optional hardening.** Post-session does not compare `recordSHA256` with the `platformSurfaceSHA256` bound in the rows. The value is exported, so the coordinator can compare offline.

**Can a clean run be marked as drifted?** I found no path:
- recorded files (stdlib, toolchain, closures, worker and listener maps, action bundles, governed source, `/etc/os-release`) are not written during the job;
- `-B` prevents `.pyc` writes;
- the post-steps of the actions run after this step.

## 4. Item 3c and deadlines: PASS

**The 60 s budget is hard**
- `Recorder.remaining()` raises `surface_deadline` (`surface.py:24–29`).
- `query()` runs every subprocess with `min(own timeout, remaining)` (`surface.py:54–63`): `gcc -###`, `-print-*` and `-M`, `git --exec-path`, and every `ldd`. `grep` finds no other `subprocess` call.
- The budget is also checked per MiB of hashing, per module import and per bundle entry.
- The only overshoot is one in-flight read or import, plus `subprocess.run`'s kill-and-wait.

**Worst case**
- 3 × 60 + (180+10+2) + (1200+10+2) = 1,584 s.
- Undeadlined extras are sub-second: interpreter start-up, about 0.3 MB of governed-file hashing, about 160 MB of hashing in the full stage's derivation, and the summary rewrite.
- That leaves about 216 s of the 1,800 s job for set-up, checkout, finalization and upload.

**Cost**
- 36 × 0.006 + 22,020,096/1e9 × 169/672 × 0.25 = USD 0.217384448, under the 0.25 ceiling.
- Remaining after the inventory spend: 0.9939976585. After the 0.25 reservation: 0.7439976585.
- I last re-read the rates by GET at 19:33Z in the v8 review. They must be refreshed before any push.

## 5. Item 4, signature age: PASS

- `acquire.py:61–64` reads VALIDSIG field `[4]`, the signature timestamp.
  - Epoch form goes through `int()`.
  - ISO form `%Y%m%dT%H%M%S` (UTC) goes through `strptime`. My in-memory check of the ISO form gives 1,792,578,925, which is 2026-10-21T10:35:25Z.
- If the signature is under 7 days old, it refuses with `openpgp_signature_below_release_age_floor`. A malformed timestamp raises `ValueError`, which ends in a typed 97.
- The floor cleared at 2026-10-28T10:35:25Z, so any future run passes.
- The archive's `publishedAt` 7-day check is intact at `acquire.py:328–329`.
- The receipt records `signatureAgeFloorCleared`.

## 6. Regression: PASS

- **OpenPGP acceptance:** the v8 condition at `acquire.py:59` is unchanged; v9 only adds the age check after it.
- **Tar parser:** the `acquire.py` diff touches only `openpgp_verify`.
- **T7 chain:** `integrity.py`, `session.py` and `run.mjs` are byte-identical to v8.
- **Environment propagation:** unchanged, plus the new step's three variables.
- **Census:** `run.mjs` is unchanged and so are the manifest counts, so it stays 447/0/16/36/20.
- **Workflow:** the v8→v9 diff is exactly one comment line plus the new step. The trigger, job, timeout, permissions, pins, credentials setting, retention and placeholders are otherwise unchanged.
- **Checks:** citations 0/0, csvcheck 0 new, landcheck 0, confidentiality clean, secrets 0 hits. No register rows changed.

## 7. C/W fill-in map: PASS

In the v9 draft:
- line 23 is `S1R1_ADMISSION_SHA256: UNAPPROVED`;
- line 42 is the sentinel `test … != UNAPPROVED`;
- lines 29, 49 and 74 hold `UNAPPROVED_SOURCE_COMMIT`;
- line 6 is a comment that contains both tokens;
- the new post-session step needs no placeholder.

## Overall answers

**(a) v9 source correctness: correct.**
- The three lazily loaded modules are recorded in the bound, twice-verified record.
- Spike files are no longer classed as platform. The listener and Git-copy handling is conditional and disclosed.
- Post-session drift detection is bounded, exported and non-destructive. The deadline is hard, and the worst case (1,584 s) and cost (USD 0.217384448) hold.
- The signature-age floor is correct.
- The remaining notes are minor and non-blocking:
  - the ISO-branch `_strptime` load;
  - the `getaddrinfo` wording;
  - maps-only files are not drift-checked;
  - a failed post-session integrity check overwrites `qualification.json`;
  - a summary-annotation failure leaves the drift file saying attributable;
  - the optional record-digest cross-check.
- The frozen read-log incident was fully restored.

**(b) Technically ready for exact C/W construction now: YES.**

**(c) Exact C/W fill-in instructions**
- **C (source commit, from the v9 tree):**
  1. In `admission.json`, set `"authorized": true` and `"unresolved": []`.
  2. In `supply.json`, set `"authorized": true`.
  3. Recompute `admission.sourceHashes["supply.json"]`. Touch no other governed file; if one is touched, recompute its hash as well.
  4. The admission digest is the SHA256 of C's `admission.json` bytes.
- **W (workflow-only commit, a descendant of C so the checkout can fetch C by SHA):**
  1. Put the v9 draft under `.github/workflows/`.
  2. Replace by content, never globally:
     - the line-23 value `UNAPPROVED` becomes the admission digest;
     - the line-42 sentinel `!= UNAPPROVED` stays as it is;
     - the three `UNAPPROVED_SOURCE_COMMIT` occurrences (lines 29, 49 and 74) become C's 40-hex SHA.
  3. Editing header comments shifts line numbers, which is another reason to locate placeholders by content.
- **Push:** a single push that creates `refs/heads/codex/spike-s1r1-linux`, which must not already exist; that ref equals admission `branch`.
- **Before any push:** the exact-commit review, fresh pricing, `budget-status`, both sweeps, and the operator's separate approval with STOP-PAID released for that run only.

**Network:** none this turn; the v8-review receipts stand. All computation was in memory and read-only. No `.env` or `local-only-docs/`, no spike or oracle execution, no acquisition, git mutation, agents or web tools, and no operator questions.

## Coordinator record — 2026-11-09T20:22:08Z

This copy reproduces the reviewer's final reply byte-exact above this heading. The original is at docs/planning/work/_coordinator/S1r1-v9-confirmation-review-verbatim-2026-11-09.md (SHA256 6a6f7864664b76bdbecb1964fb934e9eadb67aa188ac8a20fd7d8879557074c0, 15,484 bytes; launcher session record node 4491).

- **Reviewer.** Context 8654171d, the same verified v8 reviewer, resumed for this delta confirmation. Its 22 new assistant nodes all carry claude-opus-5-5-xhigh.
- **Outcome.** It confirmed the frozen v9 checkpoint 21f0ab17aaf7479b46c42efbdd01f907ae52b7b1ee3feba3c2cc26c8bdcef276 and found it technically ready for exact C/W construction.
- **C/W built.** The coordinator then built, locally only, source commit C 5ecffe914a0278ead8be07bed40a8f545c7f6962 and workflow-only commit W 7810ef45aab1b34231d25ac99d7838b58dc8f35d in the authorized throwaway worktree, on branch codex/spike-s1r1-linux. The manifest is at docs/planning/work/_coordinator/S1r1-phase2-exact-commits.json. Nothing is pushed.
- **Status.** This is not unit acceptance. STOP-PAID is unchanged.
