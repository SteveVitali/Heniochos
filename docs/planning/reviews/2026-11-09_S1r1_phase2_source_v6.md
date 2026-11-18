S1R1-V6-SOURCE-REVIEW
Tally: 6 PASS / 3 PARTIAL / 0 FAIL

Fresh, independent, read-only source review of the S1r1 v6 Linux preparation. Started 2026-11-09T16:35:46Z; last stamp 2026-11-09T16:50:55Z. This is a source-preparation review only. It does not accept the unit, approve execution or permit any push. Both admission gates stay false and STOP-PAID stays present.

**Binding and checkpoint identity (verified independently, 2026-11-09T16:36:12Z–16:36:35Z)**
- Review prompt SHA256 `0d6872819e1f90790bf769ab305be4e9279ca21c50fe25b74c97c533149f7009`, read in full. The saved draft (`713588f8…`), the pause handoff (`21a0de10…`, read in full first) and the worker final (`19ca3aa9…`) all match their bound hashes.
- The workspace is at HEAD `fb1dc3af99b561a0d885f1e74adc7bea2956c3ac` on `program/wave-1`.
- The checkpoint `docs/planning/work/S1r1/recovery/v6/phase2-source-checkpoint-v6.json` has SHA256 `5a10f354dff5e4820ffa8662c7017b9587bc96edde1073c7e2187e64b288c05e`.
  - 243 of 243 entries match on bytes and SHA256. Paths are unique, the checkpoint excludes itself, and `fileCount` is 243.
  - All 11 frozen identities match, all 4 external receipts match, and the frozen v5 checkpoint (`1ad0c759…`, 30967 bytes) matches.
- Snapshots:
  - The v6 coordinator snapshot has 243 of 243 entries, no extras, and its `checkpoint.json` is byte-identical to the checkpoint.
  - The v5 snapshot has 137 of 137 entries, no extras, and its manifest copy is exact. Exactly 10 permitted live files differ from v5: the note, README, acquire, admission, canary, supervise, manifest, prepare, run and session. Their earlier bytes are preserved in that snapshot.
- Gates and sentinels:
  - `authorized`, `admissionAuthorized`, `supplyAuthorized`, `providerIdentityResolved` and `providerBaselineQualified` are all false.
  - `admission.json` SHA256 is `8f7692f370e662d9d9884b8eb2ed4c937dceb665a73d6e8d5ff68ea2105d21c3` (19598 bytes), and its own `authorized` flag is false.
  - `supply.json` `authorized` is false; `provider-baseline-v6.json` `qualified` is false.
  - STOP-PAID (`bb0adeb6…`) reads "2026-11-01T23:07:39Z — no paid execution authorized".
- Governing source hashes:
  - The `GOVERNING_FILES` tuple in `integrity.py:4` has exactly 25 entries, equal to the set of admission `sourceHashes`, and all 25 match the files.
  - The tracked spike tree has 26 files: the 25 plus `admission.json` itself.
  - The 25 split as 23 carried from v5 plus `integrity.py` and `provider-baseline-v6.json`, which is consistent with the corrected v5 count of 23.

## Verdicts by group

**1. Provider identity provenance — PARTIAL**

Both strings trace to primary records:
- `inventory-run-41803735747/run.log:16–20` gives "Runner Image / Image: ubuntu-24.04 / Version: 20261025.353.1".
- `artifact/inventory.json` `identity.S1R1_IMAGE_VERSION` gives `20261026.354.1`, with kernel `7.0.0-1017-azure`.
- `inventory-incomplete.json` gives `metadata_command_incomplete`, which is honest incomplete evidence. The strict ldd rule stays frozen in `inventory.py:143`; the new source runs no ldd.
- The pinned image readme capture (`image-readme.md:10–11,26,28,198`) gives kernel `7.0.0-1017-azure`, image `20261026.354.1`, Node `22.23.4`, Python `3.12.3` and cached Node `24.22.1`.

The source treats the provider honestly:
- `prepare.py:45–61` drops the historical string equality and requires a source-bound baseline: 8 families, exact facts, per-file bytes and SHA256, a publication age of at least 7 days, and receipts.
- Because the baseline is empty and unqualified (`provider-baseline-v6.json`), preparation refuses.

The gap is that the T1 resolver statement misses image drift:
- `api.github.com/repos/actions/runner-images/releases` (stamp below) shows `ubuntu24/20261101.360`, published 2026-11-02T13:32:48Z, after `20261026.354`.
- The baseline demands exact equality of kernel, imageVersion and component bytes (`prepare.py:50–59`). Existing receipts describe a superseded image. So packet §4 T1 ("Existing trusted provider/runtime receipts can qualify exact new baseline", `phase2-approval-packet-v6.md:35`) cannot produce a baseline for the image that would actually run.
- Weekly rotation is not discussed anywhere in the packet, the qualification report, the content-scope proposal, the baseline file or the note (grep returned nothing).
- The packet does correctly concede that the `actionRuntime` and `checkoutGit` families can only be checked after they have already executed (`source-qualification-v6.md:11`), and that bootstrap integrity is "not boot attestation".

**2. Active supply closure and non-adoption — PARTIAL**

What I verified as correct:
- 23 of the 25 observed libraries appear in the ldd outputs of the 9 active roots (all rc 0); bz2 and md do not, which is correctly not read as "inactive".
- The checkout lock has 586 non-root and 24 non-dev entries; the upload lock has 696 and 148. No non-dev entry has `hasInstallScript`.
- Tree blobs: `dist/index.js` is `06ae5d22…` (1,452,503 bytes); `dist/upload/index.js` is `7b3f92ae…` (4,452,820 bytes).
- The Git PPA `Packages.xz` hash (`c5b707a3…`, 3780 bytes) appears in its InRelease. Git `1:2.56.0-0ppa1~ubuntu24.04.2` is 7,773,244 bytes, `8681013502…`, and depends on PCRE2.
- `io.which('git', true)` is at `checkout-git-command-manager.ts:676`; the REST fallback is at `git-source-provider.ts:78–93`.
- Both CVE pages match the stated descriptions and say noble is fixed in `.2`. `libselinux regex.c` has no DFA or JIT call; `git grep.c:289` does JIT-compile.
- There is no sysctl, AppArmor or profile mutation, and no global fallback.
- The verifier-discovery result is reproduced (see the T2 resolver below).

**New material defect, not found by v6 or by the v5 review.**
- **Defect:** `acquire.py:24` decodes xz with `memlimit=67108864` (64 MiB). The pinned Node release recipe sets `XZ_COMPRESSION ?= 9e` (`node-Makefile:1058`; recipe at lines 1340–1344, `tar -cf` then `xz -c -f -$(XZ_COMPRESSION)`). The `-9`/`-9e` presets use a 64 MiB dictionary, which needs more than 64 MiB to decode.
- **In-memory check:** with this host's Python `lzma`, a preset-6 stream decodes, while preset-9 and 9|EXTREME streams raise "Memory usage limit exceeded" at that exact memlimit.
- **Consequence:** if the published `.tar.xz` was built with the default preset, acquisition fails at the first decode, independently of the link and GNU/PAX concern. The archive is unread, so this is derived from the recipe, not observed.
- **Missing from scope:** T4 (`source-qualification-v6.md:40–42`) and the minimum inspection (`additional-content-scope-v6.json` "needed": header/member/link/ELF) leave out the xz stream and block filter flags (the dictionary size). A grep of every v6 and v5-review document for memlimit, dictionary or 9e returns nothing.
- **Why PARTIAL, not FAIL:** compatibility is explicitly declared unresolved (admission `unresolved[3]`, supply `candidate-pending-review`). It must still be corrected before any final candidate.

**Inconsistent authentication standard.**
- Ubuntu and PPA metadata are held to OpenPGP: "TLS and matching hashes are not OpenPGP authentication".
- The Node pin rests only on a TLS-fetched `SHASUMS256.txt`, which I re-fetched and found byte-identical to the capture. No `.asc`/`.sig` verification is considered anywhere, and T2 names only Ubuntu and PPA.
- The binding text says "authenticated" without naming a mechanism (`recovery-dispatch-prompt-2026-11-05.md:49,161`). One standard needs a ruling and consistent application.

**Basis of T5 and T6.**
- T1, T3 and T2 rest on binding text: line 49 reads "Qualify every actually selected runtime/build/dependency artifact by its own authenticated age/hash/provenance", and line 161 asks for authenticated archive metadata.
- T5 (runner bundle and actual runtime) extends that by reviewer or worker judgment. The binding action requirement is full commit pins (line 33), which is met. The operator also approved the inventory run with this same platform-runtime class.
- T6 (PCRE2) has no binding rule requiring an installed host library to be free of advisories. Q-47 (`DECISIONS.md:466–472`) governs early adoption of security releases, and no adoption is proposed. Observed `.1` is well past the 7-day floor. Successor `.2` clears the floor at 2026-11-10T19:10:27.796Z, but adopting it would need an install, which is not authorized.

**3. Workflow authority and bounded cost — PASS**
- Trigger and job (`measurement-workflow-v6.draft.yml`):
  - Branch-creation push, not deleted, `run_attempt == 1` and exact ref (line 15).
  - One `ubuntu-24.04` job, 30 minutes, `permissions: contents: read`, and a concurrency group with no cancellation.
- Action pins, checked live with `git ls-remote`:
  - checkout `3d3c42e5…` is v7.0.1 and v7.
  - upload `cf430e03…` is v7.0.2 and v7.
  - Fresh copies of both pinned `action.yml` files are byte-identical to the captures, and both declare `node24`.
  - Checkout outputs `commit`. Checkout `post: dist/index.js` also executes, a platform phase that T5 covers.
- Checkout settings: `persist-credentials` false, exact `ref`, depth 1, no tags, submodules or LFS, `set-safe-directory` false.
- Environment and placeholders:
  - All four admitted invocations use `env -i`, `/usr/bin/python3 -I -S -B`.
  - The `UNAPPROVED` digest placeholder is at line 19, tested at line 38, and also fails the 64-hex check in `integrity.py:16`.
  - The source-commit placeholders at lines 25, 45 and 69 make the 40-character check fail at `prepare.py:43`.
- Upload: only `out/export/*.json`, 7 days, compression 0, no overwrite, no hidden files.
- No unknown action or runtime is silently admitted (T5 stays open).
- Cost: see the recomputation below.

**4. Revised finite matrix and omitted backends — PASS**
- I counted the loops in `run.mjs:202–323` independently against `manifest.json`: 447 outer samples, 0 nested, 16 discarded warmups (see the counts section).
- Excluded backends carry `policy_prerequisite_refusal` and `measuredKernelDenial: false`. `run.mjs:201` writes `kernelDenialObserved: false` and `workloadDispatched: false`.
- The adapter does not claim complete C0 isolation. Its `landlockImplementation.notImplemented` list (ABI5 IOCTL_DEV, ABI9 pathname-UNIX, ABI10 UDP) matches the kernel documentation capture.
- OBS-S4-003 (control-only broker, FD, death and latency cells) and OBS-L1-001, K7-004, S6-002 and W1-001 stay open.

**5. Validity and controls — PASS**
- The state classifier (`run.mjs:92`) and `receiptValidity` (`oracles.mjs:2–8`) keep stop, timeout, overflow and launcher failures apart from observed operations.
- `denialClaimPermitted` requires a valid receipt, an observed restriction, a working unsandboxed control and a working allowed counterpart (`run.mjs:146–166`).
- The process oracle keeps `denialClaim: false`.
- The 36 authored oracle specifications (`oracle-fixtures-v4.json`: 15 nested-validity, 13 broker, 8 bypass-pairing) remain unexecuted.

**6. Mechanism dimensions — PASS**
- `landlock.py:24,38–53`:
  - The ABI query uses syscalls 444/445/446.
  - The filesystem mask is `(1<<15)-1`, the ABI3 rights; file rules are masked to EXECUTE, WRITE, READ and TRUNCATE.
  - The network mask is 3 and the scope mask is 3; the struct sizes are 8, 16 and 24.
  - Missing ABI refuses before exec. Requests for implemented ABI 7 and for full network refuse as declared launcher limits.
- The kernel documentation capture confirms the API facts relied on: TCP since ABI4, scope since ABI6, RESOLVE_UNIX since ABI9, UDP since ABI10, and ptrace scoping by domain.
- Mechanism notes, none of which overclaims:
  - Without RESOLVE_UNIX, pathname sockets and the D-Bus bus stay reachable under the Landlock placements.
  - Environment and memory outcomes cannot separate a filesystem-rule denial from the ptrace hook; only `process_vm_readv` exercises the hook.

**7. Broker and descriptor lifecycle, owned stop — PASS**
- These files are unchanged since v5 except the `supervise.py:80` allowlist: broker, oracles, relay, workload, the broker contracts (16) and the stop logic.
- Checked:
  - FD mutation reasons map to `relay.c:42,46`.
  - Pidfd incarnation binding is at `supervise.py:15–70`.
  - The escaped writer has a 13-byte handshake.
  - Broker-death synchronisation is at `run.mjs:306–323`.
  - Unsandboxed controls are labelled as such.
- Remote fencing and accounting remain `engineered_unexecuted`.

**8. Finalization and resource census — PASS**
- `finalize.py` uses post-stop wrapper and supervision receipts, no-follow regular-file reads with inode and stability checks, and fixed names only. It excludes its own hash manifest and writes a refusal record when incomplete.
- Name census: 33 fixed plus 447 samples gives 480 names, within the 1,024-file limit.
- Time: the worst case is about 9,854 seconds against a 1,200-second session cap (see the counts section). Missingness is honest and nothing reruns.

**9. History, routing and admission readiness — PARTIAL**
- Note and proposals:
  - The live note is a byte-prefix extension of v5 (81,899 to 83,999 bytes; §6 sits at lines 246–254).
  - I compared all 10 finding and 5 obligation proposals with the v5 proposals and with the current register last rows.
  - Immutable fields are exact. Only rationale, landing and evidence (findings) and landing (obligations) change, each as a prefix extension. Dispositions and statuses (open) and owners (S1r1, X4) are unchanged.
- Registers: 3449 findings, 871 obligations, 1427 sources and 103 dispatch rows. No accepted owner gets new work, no observation is marked satisfied and no requirement is emitted.
- Read log: 143 rows. 132 capture hashes match, and the 3 rows without captures are the zero-byte 25-second advisory timeouts.
- Admission readiness stays blocked (see (b) and (c)).

## Operator-named emphases

**(i) `integrity.py` and its callers — PASS.**
- What the helper checks (`integrity.py:14–27`): the 64-hex expected digest, that `admission.json` is not a symlink, a bounded raw read with digest equality before parsing the JSON, exact key-set equality, and for each of the 25 files no symlink, a `resolve()` identity and a digest match.
- Callers: `prepare.py:16–21`, `session.py:9–18` and `acquire.py:150–152`.
- `finalize.py` does not call it and needs no digest, since it only copies post-stop. The controller checks the resolved digest instead (`run.mjs:17–19`).
- What the chain does and does not do:
  - It is a real consistency binding, W digest to admission to 25 files, and catches a wrong C or a mis-built tree. It is not tamper-proof, because the verifier runs before it verifies itself. The packet discloses this.
- Minor hardening, all of which fails closed today:
  - Uncaught TypeError, AttributeError and IndexError paths exit 1 rather than 97.
  - `out/acquisition.json` is not checked for symlinks.
  - `selected.sha256` may be None (line 42), so the `bin/node` member digest is bound only through the archive digest plus extraction.

**(ii) Environment propagation — PASS.**
- `S1R1_ADMISSION_SHA256` crosses every `env -i` boundary (workflow lines 41, 55, 65 and 79; session line 29 to acquisition), and the supervisor allowlist admits it (`supervise.py:80`).
- `S1R1_RESOLVED_ADMISSION_SHA256` goes to the controller only (`session.py:28`, `run.mjs:18–19`). Workloads receive no digest.
- `S1R1_CHECKED_OUT_SHA` goes to bootstrap and full only.
- Final W must replace the three C placeholders and the one digest placeholder consistently.

**(iii) Derived admission — PASS.**
- The resolved admission is a deep copy of the verified declaration plus: the node path and hash from fixed paths, after checking the receipt shape, size, archive digest against the hash-bound `supply.json` and the member hash; `runtimeRoot` and PATH derived from ROOT; and an integrity record.
- It is saved only when there are no failures (`prepare.py:90`). The session re-derives it and compares the full JSON (line 18).
- Unbound inputs:
  - `out/qualification.json` is a gate only (`run.mjs:35`).
  - `acquisitionSHA256` is a recorded digest of a mutable file.
  - Nothing else unbound enters.

**(iv) Process prerequisite — PASS.**
- The grant is exactly `/proc/${victimInfo.pid}/stat`, guarded by `id.startsWith('owned-process-')` and a safe-PID check (`run.mjs:76,81,221`). It covers 10 samples and 30 attempts.
- `canary.py:30–31` records the identity error, errno and `attempted: false` per dimension; lines 32–42 record attempted, result and errno.
- Wording note: the signal cells (`run.mjs:246`, 10 samples) keep the same pre-existing grant. The revision report §21 discloses this, but `manifest.processIdentityReadGrant` and the README describe it more narrowly.
- If a procfs inode is re-instantiated, the result would surface as an identity failure, not as a denial.

**(v) Provider baseline — PARTIAL.** As a fail-closed placeholder it is correct. As a resolver design it fails under weekly image drift, and it verifies the action-runtime and Git families only after they have executed (group 1).

**(vi) Source qualification — PARTIAL.** Every claim I sampled was accurate. It omits the xz memlimit issue and image drift, and it applies authentication unevenly between Node and Ubuntu (group 2).

## Independently computed counts and cost
- **Samples:** 240 + 80 + 5 + 35 + 1 + 25 + 5 + 10 + 21 + 25 = 447.
- **Warmups:** 2×5 + 2×3 = 16. Nested srt commands: 0.
- **Oracle specifications:** 36 (15 + 13 + 8).
- **Time:** 447×20 = 8,940 s of cell maxima, 447×2 = 894 s cleanup, plus 20 s compiler, giving 9,854 s.
- **Content proposal:** 33,000,000 + 1,452,503 + 4,452,820 + 228,071,396 + 54,818,178 (28 Ubuntu files) = 321,794,897 bytes.
- **Cost model:**
  - Runner: (30 + 5 + 1) × 0.006 = USD 0.216.
  - Storage: 22,020,096 / 1e9 × 169/672 × 0.25 = USD 0.001384448.
  - Model total USD 0.217384448 against the USD 0.25 planning ceiling.
- **Budget:** 1 − 0.0060023415 = 0.9939976585. After the reservation, 0.7439976585 remains. Inventory plus ceiling is 0.2560023415.
- **Rates rechecked 2026-11-09:** unchanged at USD 0.006/min (Linux 2-core x64, per-job rounding) and USD 0.25/GB-month shared storage. This is a planning allowance, not a provider billing cap.

## Overall answers
- **(a) Source correctness:** correct as preparation. The v5 FAIL is fixed narrowly and T7 is real and non-vacuous. One new material T4 source defect, the xz memlimit, must be corrected.
- **(b) Ready for exact-commit preparation:** no. Building C and W or getting operator approval cannot fix the gaps that remain.
- **(c) Blockers and permissible resolvers:**
  - **T4.** Needs a Node-only read-only content inspection of at most 33,000,000 bytes, which is new scope. It must also cover the xz filter and dictionary, the tar format and link entries, and the `bin/node` digest and ELF data, followed by a reviewed decoder and parser change. The same inspection would also enable the runner's cached Node 24.22.1 option the recovery prompt contemplates (line 49).
  - **T1 and T3.** Binding. No currently allowed resolver can produce authenticated per-file correspondence for the image that will actually run.
  - **T2.** Resolvable by a ruling on the authentication standard, applied to Node and Ubuntu alike, or by a coordinator-supplied existing verifier plus an authenticated key.
  - **T5 and T6.** Their basis is judgment, not a binding rule. A recorded coordinator ruling or disposition could resolve them.
  - **T7.** Done; awaits final C and W.
  - **Bounded run now:** no bounded useful run can be proposed without expanding preparation. Any run now would be refusal-only, and I do not recommend one.
  - **Minimum scope decision:** (1) a ruling on how already-installed hosted-runner components are qualified under weekly image rotation, which is gating; plus (2) the Node-only inspection, which is necessary but not sufficient.

## Source-read scope
- **Read in full:** all 26 spike files, the workflow draft, the packet, the revision report, the qualification report, the content-scope proposal, the validation results, the v6 follow-up direction, the worker final, the v5 review, and note §6.
- **Read in part:** the brief; the recovery prompt (lines 49, 145–175 and grep hits); `DECISIONS.md` Q-44 (with its addendum) and Q-47; the inventory log and JSON; and these raw captures: Makefile, install.py, checkout sources, both locks and trees, the readme, both CVE pages, the D-Bus and SELinux files, git grep, the Git PPA files and the Landlock documentation.
- **Original anchors reread (at least 20% of the 10 incoming findings):** FND-S1-010 (`S1_local_sandbox.md:382,397,400,493`) and FND-S4-009 / OBS-S4-003 (register contracts).

## Network receipts (GET only, no tools that relay page content through a model)
SHA256 values for `ls-remote` output and the pricing/API responses are over the shell-held body with trailing newlines stripped. The raw-file fetches are exact.

| Stamp (UTC) | Request | SHA256 | What it showed |
|---|---|---|---|
| 2026-11-09T16:42:06Z | `git ls-remote` checkout `refs/tags/v7*` | `d8a224c0…` | v7.0.1 = `3d3c42e5…` |
| 2026-11-09T16:42:06Z | `git ls-remote` upload-artifact `refs/tags/v7*` | `edcc891b…` | v7.0.2 = `cf430e03…` |
| 2026-11-09T16:42:20Z | checkout `action.yml` at pin | `d59219cb…` | matches capture |
| 2026-11-09T16:42:21Z | upload `action.yml` at pin | `c5979822…` | matches capture |
| 2026-11-09T16:42:26Z | `https://nodejs.org/dist/v24.22.1/SHASUMS256.txt` | `fdfbffc9…` | matches capture |
| 2026-11-09T16:47:02Z | docs.github runner pricing | `b807d204…` | rates as above |
| 2026-11-09T16:47:03Z | docs.github Actions billing | `58c704d8…` | rates as above |
| 2026-11-09T16:47:33Z | Node Makefile at `ce7aaf1c` | `8d90c42e…` | matches capture |
| 2026-11-09T16:47:34Z | `git ls-remote` nodejs/node `v24.22.1*` | `0fb476de…` | peeled tag = `ce7aaf1c` |
| 2026-11-09T16:48:42Z | `api.github.com/repos/actions/runner-images/releases?per_page=30` | `705b7afd…` | `ubuntu24/20261101.360` is newer than the inventory image |

## Conduct
- No file was created, edited or deleted. I did not open `.env` or `local-only-docs/`.
- No spike or oracle code was executed or imported. Nothing was acquired, installed or compiled. No Docker, Git mutation, commit, push, branch, workflow, agent or paid call.
- Computation was in memory only, using only the Python standard library, including the `lzma` memlimit test.
- Bounded read-only verifier discovery: `type -a` for gpg, gpgv, gpg2, gpgv2, sq, sqv, rnp and rnpkeys; the `/opt/homebrew/opt`, `/usr/local/opt` and `/Applications/GPG*` paths; `mdfind -name gpgv` and `-name sqv`; and the Python `gnupg` and `pgpy` modules. Nothing was found. This does not prove no verifier exists anywhere.
- Listing `/opt/homebrew` paths surfaced that repository's unrelated AGENTS rules. I ignored them, as nothing was edited.
- No operator questions were asked.

## Coordinator verification — 2026-11-09T16:56:10Z

This copy reproduces the reviewer's final reply byte-exact above this heading. The original is retained at docs/planning/work/_coordinator/S1r1-v6-source-review-verbatim-2026-11-09.md (SHA256 9de87d06f7b324e8bd784b6e0b79acf1438f2e3a21c90004f5a297bfcdce71d9, 23,042 bytes, taken from the Devin session record node 1348). Reviewer context 4facac81 was a fresh subagent_general chain whose 82 assistant nodes all carry claude-opus-5-5-xhigh. It was held without reads until the coordinator verified its runtime, then started at 2026-11-09T16:35:46Z.

The coordinator re-checked the two new load-bearing claims against primary sources:
- **xz decode limit.** spikes/S1r1-linux-enforcement/acquire.py line 24 sets memlimit=67108864, and supply.json selects node-v24.22.1-linux-x64.tar.xz. The retained pinned Node Makefile (raw/node-Makefile line 1058) defaults XZ_COMPRESSION to 9e, and line 1344 applies it to the binary tarball. A Python standard-library test on synthetic data shows that preset 6 decodes at that memlimit, while presets 9 and 9e raise "Memory usage limit exceeded". Confirmed. The actual archive's filter flags remain unobserved.
- **Image rotation.** At 2026-11-09T16:54:16Z, gh api GET repos/actions/runner-images/releases lists ubuntu24/20261101.360, published 2026-11-02T13:32:48Z. That is newer than the inventory's 20261026.354. Confirmed.

This is a source-preparation review, not unit acceptance. It is not a final-acceptance failure, and no repair unit is opened. Both gates remain false and STOP-PAID is unchanged.
