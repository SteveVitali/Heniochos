# S1r1 phase-2 source revision v9 — completeness items from the v8 review

Recorded: 2026-11-09T19:59:25Z. READY FOR INDEPENDENT SOURCE REVIEW ONLY. This is not unit acceptance, not execution approval and not a push permission.

**Inputs.**
- The v9 direction (SHA256 `2104d1f7…`).
- The independent v8 review (verbatim SHA256 `43b4d743…`, 8 PASS / 1 PARTIAL / 0 FAIL), items 3, 6 and 9.

**Scope.** No acquisition and no network access in this turn. The v8 downloads were not reopened. No spike code ran, and nothing was installed or compiled. Both gates stay false and STOP-PAID is unchanged.

**Frozen state.** The v8 checkpoint `6c9107d2…` and every v8 and earlier file are unchanged. See §5 for one restored accidental append.

## 1. Executed Python files (review item 3a)

**The choice: add the three modules to the declared `stdlibModules`.** The alternative was to record the `sys.modules` file set at the acquisition after-extraction snapshot. The three are `encodings.idna`, `stringprep` and `unicodedata`.

**Why this option.**
- These files then sit in the single bootstrap record, which `derive_resolution` binds and every row carries.
- That record is re-verified twice: before the session (full stage) and after it (the new post-session stage).
- A file recorded only in the acquisition maps would be bound only through the acquisition-maps digest, and would not be drift-verified.

**Why nothing else is lazily loaded on the selected path.**
- *Synthetic standard-library test.* `docs/planning/work/S1r1/recovery/v9/lazy-import-test-v9.py` used host Python 3.14.8 with `-I -S -B`, no network and no spike code, at 2026-11-09T19:55:35Z. It imports the declared union, then exercises the governed stages' selected calls in memory:
  - TLS context creation and `ssl.SSLContext._encode_hostname`;
  - `str.encode('idna')`, as `socket.getaddrinfo` does for a string host;
  - `build_opener` with a redirect-refusing handler, and `HTTPSHandler.do_request_`;
  - `HTTPSConnection` construction;
  - `HTTPResponse.begin`/`read` over a fake socket, then `HTTPErrorProcessor`;
  - xz decode at the v7 memlimit, `zlib.crc32`, `hashlib.new('sha256')`;
  - `json` with indent, `datetime.fromisoformat`/`now`;
  - `ctypes.CDLL(None)`, tempfile name generation, `selectors.DefaultSelector`;
  - `shlex`, `shutil.which`, `platform`, `struct` and `pathlib`.
- *Results.*
  - **Without the trio,** the only modules loaded by those calls are `encodings.idna`, `stringprep` and `unicodedata`, all from `_encode_hostname`.
  - **With the trio** in the union, no module at all is newly loaded.
  - The outputs are `lazy-import-test-v9-without-trio.json` and `lazy-import-test-v9-with-trio.json`.
- *Reading the code.* The remaining stage code adds no imports at call time:
  - `supervise.py`, `landlock.py` and `canary.py`: ctypes, `os`, `signal`, `socket` on a Unix path, `select`, `json`;
  - `session.py`: `tempfile.mkdtemp`, `selectors`, `subprocess`;
  - `finalize.py`;
  - acquire's `subprocess.Popen` with `preexec_fn`, `lzma`, `zlib`, `hashlib`, `datetime` and `urllib.parse`.

  Each module they use is imported at module load and appears in the union.
- *Limit.* The test ran on the Mac's Python 3.14, not the runner's 3.12.3. Platform-specific branches were not exercised: macOS proxy lookup is imported at module load; Linux takes the environment-only path.

**Classification.** The spike's own modules are no longer "python" platform rows (`surface.record`, new `classify`). These are `prepare.py` as `__main__`, `integrity.py` and `surface.py`.
- They are recorded as family `governedSource` with class `adopted-governed-source`.
- Every record row now carries `class`: `platform`, `adopted-governed-source` or `adopted-node`.
- Maps rows under `vendor/` stay `adopted`.

**Git exec-path copy.** `<git --exec-path>/git` is recorded in the Git family when present (`execPathOptionalPrograms`). When it is absent, the record states `null`. Whether checkout's child Git processes re-exec through that copy or through `/usr/bin/git` (already recorded) is not established here; that is the stated limit.

**`Runner.Listener`.** It is recorded when found among the worker's ancestors: its executable, its maps, and any `ldd` closure through the ELF set. If it is not found, or its ancestry or maps are unreadable, the record states the limit (`listenerLimit`) and does not refuse. Its position in the process tree is not established by observed or inspected evidence, so making it mandatory would risk a refusal-only run.

## 2. Drift over the session window (review items 3b and 3c)

**The new stage `prepare.py <admission> post-session`** runs in workflow v9 after the session and before finalization, with `if: always()`. It does the following:
- verifies the admission digest and governing files, as every stage does;
- loads `out/platform-surface.json`;
- compares the image identity;
- runs `surface.verify_unchanged` within the hard 60 s deadline;
- writes `out/platform-drift.json`, which is new in manifest `fixedJSON` and so is exported.

**Outcomes.**

| Outcome | Exit | Effect |
|---|---|---|
| Unchanged | 0 | `summary.json` gains `platformDrift` and `imageAttributable: true` |
| Drift (a changed, missing or unreadable file, or a changed image identity) | 98 | `summary.json` gains `imageAttributable: false`, `incomplete: true` and `overallVerdict: incomplete_not_attributable_to_a_single_recorded_image`; the earlier verdict is kept in `overallVerdictBeforePlatformReverification` |
| Re-verification incomplete (deadline overrun, unreadable record or a malformed structure) | 98 | `summary.json` is annotated the same way |
| No record | 97 | `not_applicable_no_record` |

Sample rows and every other artifact are never touched. If there is no `summary.json`, the drift file still records the result.

**The label (3c).** `verify_unchanged` now returns `{changed, checked, total, deadlineExceeded}`.
- A deadline overrun stops verification and is reported as `deadlineExceeded`, never as a change.
- The full stage now reports `platform_reverification_deadline` instead of `platform_surface_changed_between_stages` for an overrun.
- Changed entries carry a reason: `digest_or_size`, `missing`, `unreadable` or `not_regular`.

## 3. Hard deadlines (review item 6)

`Recorder.remaining()` raises `surface_deadline` once the budget is spent.
- `query` runs every subprocess with `timeout = min(own timeout, remaining)` and maps a budget-caused timeout to `surface_deadline`. These are `gcc -###`, `-print-*`, `-M`, `git --exec-path` and every `ldd`.
- Hashing checks the budget per MiB, as do module imports and bundle walking.
- The deadline was lowered from 90 s to 60 s. That is still far above the expected few seconds, and it applies separately to each prepare stage and to each owned-stage maps snapshot.

**Worst case.** Three prepare stages at 60 s (bootstrap, full, post-session) + 192 s acquisition wrapper + 1,212 s session wrapper = **1,584 s (26.4 min)**. Each prepare stage adds sub-second undeadlined set-up: interpreter start, integrity hashing of the 29 governed files (about 0.3 MB) and the summary annotation. The job keeps its 30-minute hard cap, leaving 216 s for checkout, finalization and upload.

**Cost.** Unchanged, because the billed-minute model is unchanged: 36 × 0.006 + 22,020,096 / 1e9 × 169/672 × 0.25 = **USD 0.217384448**, against the USD 0.25 ceiling. That leaves USD 0.9939976585 remaining, USD 0.7439976585 after the reservation and USD 0.2560023415 cumulative.

## 4. Optional: the signature-age floor

`acquire.openpgp_verify` now also requires the VALIDSIG signature-creation timestamp to be at least 7 days old. The timestamp may be seconds since the epoch or ISO 8601 `yyyymmddThhmmss`; any other form is a typed refusal. Otherwise the refusal is `openpgp_signature_below_release_age_floor`. The pinned signature was created 2026-10-21T10:35:25Z, according to the v8 metadata parse.

The archive's own publication-age check is unchanged at `acquire.py:328` (`publishedAt`, seven days).

## 5. Bookkeeping and disclosure

**Changed** (v8 bytes held in `docs/planning/work/S1r1/recovery/v9/before/`):
- `surface.py`, `prepare.py`, `acquire.py` and `platform-surface-v8.json` (file name kept; `revision: v9`);
- `manifest.json` (schema v9, `platform-drift.json`, the 3 × 60 s arithmetic, the post-session text);
- `README.md` (v9 section appended);
- `admission.json` (schema v9; 6 of 29 `sourceHashes` changed).

**Unchanged.** `supply.json`, `integrity.py` (the governing tuple stays at 29), `session.py`, `run.mjs`, `finalize.py` and all inputs. The census stays 447/0/16/36/20, and no proposal field changes.

**Workflow.** The draft is `docs/planning/work/S1r1/recovery/v9/measurement-workflow-v9.draft.yml`. Because a new comment line was added at the top, the placeholder lines shift by one. `UNAPPROVED` is now at line 23, and `UNAPPROVED_SOURCE_COMMIT` at lines 29, 49 and 74. The line-42 sentinel stays as it is. W must locate placeholders by content and must not global-replace.

**Disclosure.** At 2026-11-09T19:54:28Z I mistakenly ran the v8 read-log helper. It appended 2 lines (559 bytes) to the frozen `v8/source-read-log-v8.jsonl`. I restored the file by truncating it to its frozen 18,607 bytes, and its SHA256 again equals the v8 checkpoint entry. All 342 v8 entries were re-verified with 0 mismatches. Only its modification time differs. The appended bytes are kept at `v9/v8-readlog-accidental-append-v9.txt`. A follow-up shell `mv` to `/dev/null` failed and had no effect.
