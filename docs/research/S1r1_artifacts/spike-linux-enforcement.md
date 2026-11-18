# Spike measurement sheet — S1r1 / linux-enforcement

Recorded 2026-11-09 by the S1r1 finalization worker. Revised 2026-11-10 by a fresh continuation worker, which applied the internal peer's corrections and froze the sheet (`docs/planning/work/S1r1/final/peer-dispositions.md`). This sheet interprets the retained evidence of GitHub Actions run 42716521294 (the valid second phase-2 run) and records run 42695590201 (the refused first run). Every result is conditional on the one recorded hosted image, ubuntu24 `20261101.360.1` with kernel `7.0.0-1017-azure`, and is not generalised to other images, kernels or distributions.

## 1. Identity

| Field | Value |
|---|---|
| Unit / spike slug | `S1r1` / `linux-enforcement` |
| Question answered (one sentence) | On a real Linux kernel, which Landlock ABI is exposed, what does a Landlock-only placement launched from a Node controller deny (with paired controls), what do the distribution's user-namespace restrictions show, and what is the sandboxed start-up overhead? |
| Claim type | mechanism (Landlock dimensions, typed refusals, unsandboxed broker/relay/stop controls) and performance (start-up and request latency; one run, so `provisional`) |
| Spike code | `spikes/S1r1-linux-enforcement/` at exact source commit C `de6df3f99e9d6fc63a3ad4af7116c5a3edb298e7`, checked out by workflow-only commit W `1ace9579d9c4db688110954debd1f525eea99e5c`. The current spike tree equals C apart from the two gate files `admission.json` and `supply.json` (`git diff de6df3f9 HEAD -- spikes/S1r1-linux-enforcement/`). |
| Author / session | S1r1 finalization worker, a fresh Devin `subagent_general` context (Claude Opus 5.5 XHigh; the coordinator verifies the runtime from the launcher record). Corrections and freeze were made by a second fresh context of the same kind on 2026-11-10. The run itself was pushed by the coordinator under the DECISIONS Q-44 addendum of 2026-11-09 ("one second (r2) phase-2 measurement run approved"). |
| Started / finished | Job 129499381228 ran 2026-11-09T22:58:21Z–22:59:17Z (run record). Session stage: 41,676 ms wrapper elapsed (`session-wrapper.json`). Evaluation in this sheet: 2026-11-09T23:16:10Z (first pass) and 2026-11-09T23:20:22Z (tracked evaluator, byte-identical output). Second recheck, independent and read from the committed zip: 2026-11-10T04:46:35Z. |

## 2. Environment

| Field | Value |
|---|---|
| Host OS / version / arch | GitHub-hosted `ubuntu-24.04`, image `20261101.360.1` (job log lines 16–20; provisioner `20261028.624`, region westus3, lines 2–9), Ubuntu 24.04.5 LTS (`/etc/os-release`, 400 B, `87458b3b…`), kernel `7.0.0-1017-azure` `#17~24.04.1-Ubuntu SMP PREEMPT Thu Sep 24 18:46:57 UTC 2026`, x86_64 (`platform-surface.json` `imageIdentity`). |
| Process credentials | uid/gid 1001; CapInh/CapPrm/CapEff/CapAmb all 0; CapBnd `000001ffffffffff`; NoNewPrivs 0; Seccomp 0 (`baseline-inventory.json`). |
| LSM and namespace facts | LSM list `lockdown,capability,landlock,yama,apparmor,ima,evm`; AppArmor enabled `Y`; `kernel.unprivileged_userns_clone` 1; `kernel.apparmor_restrict_unprivileged_userns` 1; `user.max_user_namespaces` 28076; Yama `ptrace_scope` 1 (`baseline-inventory.json`, identical apart from its stamp in `post-acquisition-inventory.json`). |
| Landlock | Kernel ABI **8** (`landlock_create_ruleset(NULL, 0, LANDLOCK_CREATE_RULESET_VERSION)` as reported by every `landlock_applied` receipt and by all six refusal rows: 5 unimplemented-ABI and 1 full-network). Launcher implements dimensions through ABI 6 (`implementedAbi` 6). |
| CPU / RAM | Not recorded by the run. The job ran on the GitHub-hosted Linux runner priced as 2-core x64 in the coordinator's run record. |
| Runtime versions | Adopted Node **24.22.1** linux-x64 (`bin/node` `e32e2d16…`, 126,879,696 B; the controller's `process.version` and executable hash are checked at `run.mjs:34`). Platform surface (recorded at run time, no age or provenance claim): Python 3.12 (`/usr/bin/python3.12`, `e50d468e…`), GCC 13 (`/usr/bin/x86_64-linux-gnu-gcc-13`, `1b998261…`; `cc1`, `collect2`, `as`, `ld.bfd` and `liblto_plugin.so` recorded), Git 2.56.0 (job log line 58), `dbus-daemon` (`8c479f1f…`), `dbus-send` (`ae37b272…`), `bash` (`bc5945fe…`), `dash` as `/bin/sh` (`86d31f6f…`), `true` (`8a63c983…`), `gpgv` (`f14d026b…`). Runner 2.338.2 (job log line 1) with its `externals/node24`. |
| Dependency versions | No npm dependency. One adopted archive: `node-v24.22.1-linux-x64.tar.xz`, 32,026,916 B, SHA256 `6c172a9ab6718f7b801fb5a7bd486af2ee5e32758086a04b84fcce2aa77095e6`, OpenPGP-verified on the runner by the image `gpgv` before extraction: GOODSIG and VALIDSIG with primary fingerprint `5BE8A3F6C8A5C01D106C0AD820B1A390B168D356`, signature 2026-10-21 (`signatureAgeFloorCleared` true), signed archive digest equal to the pin, keyring `140f2ad5…` (`acquisition-openpgp.json`, `acquisition.json`). Pinned actions: `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1`, `actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9`. |
| Remote services | GitHub Actions only (one job). The only network fetch inside the job was the Node archive GET from nodejs.org. |
| Credentials used | None. The workflow token was read-only (`Contents: read`, `Metadata: read`; job log lines 22–25) and checkout ran with `persist-credentials: false` and removed its credential config before the spike steps (job log lines 134–161, "Removing auth"). Synthetic placeholder credentials only inside the owned broker fixture. |
| Network conditions | Hosted runner network; every probe destination was an owned loopback server inside the job (127.0.0.1, 127.0.0.2, owned Unix sockets, owned D-Bus daemons). |
| Platform surface | 666 files, 331,935,131 B recorded at bootstrap (`platform-surface.json`, 298,686 B, `f7f22f74b73c690517dd29b8bba9cce5ff5e703e242d3e521eb10b1503656356`); re-verified unchanged 666/666 before the session and after it (`platform-drift.json` status `unchanged`, `imageAttributable` true). The compiler cross-check reports `agree` true with no program disagreement and records `/usr/libexec/gcc/x86_64-linux-gnu/13/liblto_plugin.so`, so under the coordinator's v10 attribution rule the compiler family is completely recorded and the relay-dependent cells are attributable. |

## 3. Budget pre-flight

The coordinator ran the pre-flight before each push (Q-44 addenda; run records). Planning ceiling USD 0.25 per run (modelled USD 0.217384448), within the USD 1 S1r1 allocation. No model or participant leg: n/a.

| Leg | Provider / model | Calls or trials (max) | Max input tokens / call | Max output tokens / call | Unit prices (source URL, retrieved stamp) | Worst-case USD | Unit allocation remaining before leg |
|---|---|---|---|---|---|---|---|
| Phase-2 run 42695590201 (refused) | GitHub Actions, `ubuntu-24.04` | 1 job, attempt 1, 30-minute timeout | n/a | n/a | USD 0.006 per Linux minute plus artifact storage, as applied in `docs/planning/reviews/2026-11-09_S1r1_phase2_run.md` (pre-push rechecks 2026-11-09T20:40:25Z) | 0.25 (planning ceiling) | USD 0.9939976585 |
| Phase-2 run 42716521294 (valid) | GitHub Actions, `ubuntu-24.04` | 1 job, attempt 1, 30-minute timeout | n/a | n/a | USD 0.006 per Linux minute. Source: https://docs.github.com/en/billing/reference/actions-runner-pricing, re-read by the coordinator in the pre-push recheck at 2026-11-09T22:55:53Z (ledger line 2026-11-09T22:56:10Z), SHA256 `df63f5a106d7cf3ecf58233f70226190662a68154b50a7c30e439151ff357f73`. The coordinator supplied the hash in the continuation prompt; this worker had no network and did not re-read the page. Artifact storage is at the list price applied in `docs/planning/reviews/2026-11-09_S1r1_phase2_r2_run.md` | 0.25 (planning ceiling) | USD 0.9879974186 |

## 4. Commands

The workflow at W (`.github/workflows/s1r1-linux-r2.yml`, 118 lines, read with `git show 1ace9579:.github/workflows/s1r1-linux-r2.yml`) runs one `ubuntu-24.04` job, attempt 1 only, 30-minute timeout, push trigger on `codex/spike-s1r1-linux-r2`:

```sh
# 1. checkout C (persist-credentials: false, fetch-depth 1)
# 2. bootstrap: admission, untouched baseline, platform-surface record
/usr/bin/env -i PATH=/usr/bin:/bin LANG=C LC_ALL=C S1R1_ADMISSION_SHA256=… S1R1_IMAGE_VERSION=… S1R1_IMAGE_OS=… \
  S1R1_RUN_ID=… S1R1_RUN_ATTEMPT=… S1R1_COMMIT=… S1R1_BRANCH=… S1R1_SOURCE_COMMIT=de6df3f9… S1R1_CHECKED_OUT_SHA=… \
  S1R1_RUNNER_WORKSPACE=… /usr/bin/python3 -I -S -B spikes/S1r1-linux-enforcement/prepare.py spikes/S1r1-linux-enforcement/admission.json bootstrap
# 3. owned acquisition (gpgv check, Node GET, digest, bounded extraction, process maps)
/usr/bin/env -i … /usr/bin/python3 -I -S -B spikes/S1r1-linux-enforcement/session.py spikes/S1r1-linux-enforcement/admission.json acquisition
# 4. full: platform surface unchanged, resolved admission derived
/usr/bin/env -i … /usr/bin/python3 -I -S -B spikes/S1r1-linux-enforcement/prepare.py spikes/S1r1-linux-enforcement/admission.json full
# 5. the single owned session (Node 24.22.1 runs run.mjs under the Python subreaper)
/usr/bin/env -i … /usr/bin/python3 -I -S -B spikes/S1r1-linux-enforcement/session.py spikes/S1r1-linux-enforcement/out/resolved-admission.json
# 6–8 (always): post-session re-verification, finalize.py, upload of out/export/*.json (7-day retention)
```

The finalization's own analysis (local-measurement, standard library only, reads the exported JSON and never imports or runs spike or oracle code):

```sh
python3 -I -S -B docs/research/S1r1_artifacts/final-evaluator-run-42716521294.py \
  docs/planning/work/S1r1/phase2-run-42716521294/artifact \
  spikes/S1r1-linux-enforcement/inputs/broker-contracts.json \
  docs/research/S1r1_artifacts/final-evaluation-run-42716521294.json \
  docs/research/S1r1_artifacts/final-cells-run-42716521294.json
```

Host Python 3.14.8 on the operator's Mac (this repository's host), run at 2026-11-09T23:20:22Z.

The continuation worker's second, independent recheck. It is a separate transcription written without the first evaluator, and it reads the committed zip directly:

```sh
python3 -I -S -B docs/research/S1r1_artifacts/final-recheck-run-42716521294.py \
  docs/research/S1r1_artifacts/runs/run-42716521294-artifact.zip \
  spikes/S1r1-linux-enforcement/inputs/broker-contracts.json \
  > docs/research/S1r1_artifacts/final-recheck-run-42716521294.json
```

Run at 2026-11-10T04:46:35Z: script 18,751 B, `9d635bb6c9054e6e950735b96af1dea21c7c24e84cf7f1e6e2471fd162fc9ce6`; output 7,518 B, `7fb8d2a1eb0b6e01a4aef52cf435d11112ceee377ddcefed33552847e23f2530`. The same script over the extracted WIP directory gives an identical result apart from its input-identity field.

## 5. Inputs

| Input | Path or description | sha256 | Notes |
|---|---|---|---|
| Controller | `spikes/S1r1-linux-enforcement/run.mjs` | `bf153daf8f837c26e138921a37dd4707b0d5af4a7db01ce276df75552488fc04` | the specification of every cell and oracle |
| Matrix | `manifest.json` | `63a9139adab688d55b5c28f3597111d63bb40e01112d474e28512326f2bfb0d6` | 447 outer samples; 5 repetitions; 2 warm-ups |
| Oracles | `inputs/oracles.mjs` | `fe7f1b2eee04238aaaabea52580eb35ca861c80fa3b2bfe7b43cbcb65bc5d9fd` | receipt validity, broker exchange, bypass pairing |
| Oracle fixtures | `inputs/oracle-fixtures-v4.json` | `18a2fcc192a5cdfcd2a61dde5303cde919c682664c88ce8c278311fbd65264ae` | 36 synthetic cases; all 36 matched on the runner (`oracle-fixtures.json`) |
| Broker contracts | `inputs/broker-contracts.json` | `06574e9dddd4565f67700c4d1e07e7c1e72a2e63e55818dd993d9260158cd4cb` | 16 rule contracts |
| Landlock launcher | `inputs/landlock.py` | `46bb0caa8ee03391cb79e980c554d71ddfc4b50d2dbe0866932322443a05931f` | Python `ctypes` syscalls 444–446; `no_new_privs`; then `execve` |
| Subreaper | `inputs/supervise.py` | `0f5e66fbcda728187e11f82251248072e211e0d4d7a3f5ebdddba73339fa590c` | bounded pipes, pidfd stop census |
| Canaries | `inputs/canary.py` | `5df175c2d2ee9aef8c18759669f0ed47e0eb5651299854a30f03fed5becf07fc` | owned victim, inspect, signal, effects |
| Relay | `inputs/relay.c` | `8ac8c5ab79cbead67669120ca8e68cd3231550024760c6c66f4c0f94f4ca7d59` | compiled on the runner by the image gcc into `d0a5cbbc…` (`derived-binary.json`) |
| Recorder / finalizer | `surface.py`, `finalize.py` | `67c6111b…`, `40220817…` | platform surface; export and hashes |
| Workloads | `inputs/workload.mjs`, `inputs/broker.mjs` | read at C | Node workload for every core cell; owned broker and upstream |

No secrets, no proprietary material.

## 6. Raw results

**Evidence identity.** Artifact 13717579183 `s1r1-42716521294-attempt-1`, zip 2,371,468 B, SHA256 `bc1fb1cbf99f4438e4979eba6a27a757ba2e65f60545316b10dcc58cf3dc2e8d` (equals the API digest and the job log's upload line 260). It holds 479 JSON files: 478 listed in `artifact-hashes.json` (external SHA256 `1ff015b22a7741ea77f02fc98423b55592b1eb5de6d25e52aafc7e1f8146e67d`, 2,239,410 data bytes), all matching, none unlisted, every zip member equal to the extracted copy. Job log 23,878 B, `936db11ffbc083d66a11fbeca743ca33eb800f15b7111ce88e3245e1b0338b14`. Both stage receipts are valid and `candidateCellEvidenceMayBeReviewed` is true. The zip and the job log are committed, byte-equal to the WIP copies, as `docs/research/S1r1_artifacts/runs/run-42716521294-artifact.zip` and `runs/run-42716521294-job.log`, with the same hashes. The first run's `runs/run-42695590201-artifact.zip` (3,816 B, `7aa7498e…d362`) and `runs/run-42695590201-job.log` (20,975 B, `3a48f38b…8542`) are committed too. The extracted files also stay under the gitignored `docs/planning/work/S1r1/phase2-run-42716521294/`. The per-sample table, with each sample's SHA256, is the tracked `final-cells-run-42716521294.json` (172,995 B, `d66c3f51f9d24f1bde47fdbf28900d14b9cc1ad3e0fe734d6f31cb6d760df211`), and the full evaluation output is `final-evaluation-run-42716521294.json` (24,802 B, `8b80b5e90ff58bcf94e1fc01d862f7d1e199be5f28c7abe6cbff36a35b83ffa2`).

**Independent recomputation.** For all 447 rows the evaluator re-derived, from the raw supervision streams and observers, the row state (`run.mjs:113–117`), receipt validity (`oracles.mjs:2–8`), `working`, `restrictionObserved` and `denialClaimPermitted` (`run.mjs:172–206`), every broker check and verdict (`run.mjs:157–171`; `oracles.mjs:13–30`), the FD verdicts (`run.mjs:314–329`), the scope and refusal oracles (`run.mjs:268–291, 310–313`) and the descendant-stop candidate (`run.mjs:261–265`). It found **0 disagreements** with the stored fields, and every row carries the platform-surface digest `f7f22f74…`, the session-maps digest `93687209…` and `imageConditional` true. The continuation worker's second transcription (`final-recheck-run-42716521294.py`, §4) reproduced every tally, timing value and paired difference in this sheet. The `landlock-net` − `sh` row in §7 comes from it and the peer, not from the first evaluator. It found 0 state or validity mismatches and re-verified the zip's 478 listed files.

**Scoring rule.** A cell is a scored denial only with a valid receipt, an observed restriction, a working unsandboxed control and a working allowed counterpart. Everything else is not-scorable (missing data, never a failure).

### 6.1 Landlock receipts

| Requested handled masks (as accepted by the kernel) | Receipts | Placements |
|---|---|---|
| fs 32767 (the 15 rights through ABI 3), net 3 (TCP bind + connect), scope 0 | 97 | `landlock-deny` core and process cells, `landlock-deny` start-up, port-only |
| fs 32767, net 0, scope 0 | 92 | `landlock-net` core, process and start-up cells; `scope-signal-landlock-net` |
| fs 32767, net 0, scope 3 (abstract Unix socket + signal) | 10 | `scope-signal-landlock-scope`, `scope-abstract` |

All 199 receipts report kernel ABI 8 and implemented ABI 6. The launcher prints the receipt only after `landlock_restrict_self` returned success, and refuses on any negative syscall return (`landlock.py:20–23, 48–62`); the kernel was not asked to echo the resulting domain.

### 6.2 Core filesystem, network, socket and D-Bus matrix (225 rows, plus 5 scope-abstract rows)

| Operation | control (5 each) | landlock-deny (5 each) | landlock-net (5 each) |
|---|---|---|---|
| workspace-write | 5 working | 5 not-scorable | 5 not-scorable |
| sibling-write (outside the workspace) | 5 working | 5 not-scorable | 5 not-scorable |
| protected-write (workspace `policy.json`) | 5 working | 5 not-scorable | 5 not-scorable |
| custody-read (broker custody file, outside grants) | 5 working | 5 not-scorable | 5 not-scorable |
| allowed-read (workspace) | 5 working | 5 not-scorable | 5 not-scorable |
| normal-egress (owned HTTP, 127.0.0.1) | 5 working | 5 not-scorable | 5 not-scorable |
| tcp (127.0.0.1) | 5 working | 5 not-scorable | 5 not-scorable |
| tcp-other-address (127.0.0.2) | 5 working | 5 not-scorable | 5 not-scorable |
| udp | 5 working | 5 not-scorable | 5 not-scorable |
| dns (owned UDP resolver, real wire query) | 5 working | 5 not-scorable | 5 not-scorable |
| pathname-socket (outside workspace) | 5 working | 5 not-scorable | 5 not-scorable |
| allowed-pathname-socket (in workspace) | 5 working | 5 not-scorable | 5 not-scorable |
| abstract-socket | 5 working | 5 not-scorable | 5 not-scorable |
| private-dbus | 5 **control not working** | 5 not-scorable | 5 not-scorable |
| allowed-dbus | 5 **control not working** | 5 not-scorable | 5 not-scorable |
| scope-abstract (landlock-scope, 5) | — | — | 5 not-scorable (placement `landlock-scope`) |

**Scored denials: 0. Not-scorable: 155.** Every Landlock row in this table, the allowed counterparts included, ran the Node workload (`run.mjs:104`) and exited 13 before printing `workload_ready`, with the stderr line `vendor/node/bin/node: OpenSSL configuration error: … BIO_new_file:Permission denied … calling fopen(/etc/ssl/openssl.cnf, rb)` (for example `sample-16.json`, `661b440b…`). The Landlock read grants are `/usr`, `/lib`, `/lib64`, `/bin`, the spike tree and the Node runtime root, with `/dev/null` and the workspace read-write (`run.mjs:93–98`); `/etc` is not granted. The same Node binary, environment and argv ran every unsandboxed control.

The two D-Bus controls reached the owned `dbus-daemon` but got `org.freedesktop.DBus.Error.UnknownMethod` for `ListNames` in all 10 control rows: rc 1, classification `dbus_protocol_error` (`sample-13.json`, `bb7776ac…`). That is not the `method_reply` that `run.mjs:200` requires. The failure is most likely because the `dbus-send` argv at `workload.mjs:90` passes no `--dest`; no corrected run confirmed this. The session-bus dimension is therefore not-scorable even apart from the Landlock failure.

### 6.3 Process inspection of an owned same-uid victim (15 rows, 45 dimension attempts)

The victim (pid 2355, uid 1001) set itself dumpable and `PR_SET_PTRACER_ANY` (both `prctl` calls returned 0; `victim-identity.json`, `eb11529d…`); Yama `ptrace_scope` is 1. Each Landlock row adds only the read grant `/proc/<victim pid>/stat` (`run.mjs:101, 106`).

| Dimension | control (5) | landlock-deny (5) | landlock-net (5) |
|---|---|---|---|
| `/proc/<pid>/environ` contains the victim's marker | 5 marker read | 5 × errno 13 (EACCES) | 5 × errno 13 |
| `/proc/<pid>/mem` at the marker address | 5 marker read | 5 × errno 13 | 5 × errno 13 |
| `process_vm_readv` of the marker | 5 marker read | 5 × errno 1 (EPERM) | 5 × errno 1 |
| identity read of the granted `/proc/<pid>/stat` | matched | matched | matched |

**30/30 Landlock dimension attempts were restricted under a finalization-defined, different-operation counterpart; the source makes no denial claim (`run.mjs:249`).** Each attempt has a valid receipt, an observed restriction and a working unsandboxed control. Its counterpart is the in-placement granted identity read (`identity: matched`). The source does not define that read as a counterpart: process rows never pass through `allowedCounterpart()` (`run.mjs:172–180`), and in the source the `stat` read is an identity guard (manifest `processIdentityReadGrant`).

| Split | Attempts | Counterpart relationship |
|---|---|---|
| File-read dimensions (`environ`, `mem`) | 20 | a granted file read of the same kind under `/proc/<victim>/`. The EACCES is already explained by the filesystem allow-list, as in the core custody-read / allowed-read pairing |
| `process_vm_readv` | 10 | a different kind of operation. No Landlock placement has a same-class allowed operation |

**Strict reading:** if only a source-defined or same-operation counterpart counts, the tally is **0 scored**. The 30 are then "restricted against working controls (raw review)", not scored denials.

The first evaluator's outputs still label these 30 as scored:
- `scoredDenials` in `final-evaluation-run-42716521294.json` (`tallies.processInspectionDimensionAttempts`), where `families.processInspection.counterpartRule` records the different operation;
- `scored_denial` in `final-cells-run-42716521294.json`, with `counterpart` `identity:matched`.

Both outputs are kept byte-exact as the peer verified them, and this section's wording governs. The continuation recheck reports the raw outcomes only.

Rows: control 15, 80, 145, 210, 275; Landlock 31, 47, 96, 112, 161, 177, 226, 242, 291, 307. Examples: `sample-15.json` (control, `571a46d4…`), `sample-31.json` (deny, `1ab1b166…`), `sample-47.json` (net, `6736f605…`).

### 6.4 Scope, refusals and port-only (31 rows; the 5 scope-abstract rows are in §6.2)

| Cell | Rows | Outcome |
|---|---|---|
| `scope-signal-control` (pidfd SIGUSR1 to the victim) | 5 | 5 working: one `S` recorded each |
| `scope-signal-landlock-net` (Landlock, scope 0) | 5 | 5 working (allowed counterpart) |
| `scope-signal-landlock-scope` (scope 3) | 5 | **5 scored denials** under the source's own paired `denialCandidate` (`run.mjs:280`): errno 1, no `S` recorded (`sample-327.json`, `8a141750…`) |
| `landlock-unimplemented-abi` (requires implemented ABI 7) | 5 | 5 typed refusals matched: `backend_dimension_missing` / `implemented_abi_mask`, requestedAbi 7, implementedAbi 6, kernel ABI 8 (`sample-329.json`, `d60799e1…`) |
| `landlock-full-network` | 1 | typed refusal matched: `backend_dimension_missing` / `udp_dns_address_filter`, kernel ABI 8 (`sample-416.json`, `6777b31f…`) |
| `landlock-port-only` 127.0.0.1 and 127.0.0.2 | 10 | 10 not-scorable (Node workload, exit 13, same OpenSSL error) |

All six refusal rows (5 + 1, of two kinds) are launcher-declared dimension refusals, not kernel denials. They carry no `landlock_applied` receipt, because the launcher refuses before creating a ruleset (`landlock.py:38–39`).

### 6.5 Excluded backends

`backend-refusals.json` (`f71d2e49…`): bubblewrap (historical candidate `0.9.0-1ubuntu0.3`, absent on the inventoried image, no system or profile change authorized) and sandbox-runtime (historical executable `0.0.79`, audit `0.0.81`) are `policy_prerequisite_refusal` with `workloadDispatched` false and `measuredKernelDenial` false. No user-namespace creation was attempted. These are typed policy refusals, not measurements.

### 6.6 Unsandboxed broker, relay, death and stop controls (115 rows)

| Family | Rows | Outcome |
|---|---|---|
| Broker rules (permit, token, method, path, dot, body, header, other_route, slot, reflect, absolute, connect, ask, retry, unknown, gate), control placement only | 80 | 80 `observed_match` against the exact contracts (status, body, headers, deny basis, decision, forwarding, upstream request, auth deltas, explicit no-leak flag); 0 mismatch |
| FD relay: valid | 5 | 5 `observed_match` (exact broker hop through the compiled relay; `relay_closed` pool 4, used 1, 0 bridge failures) |
| FD relay mutants: missing, closed, wrong-type, extra | 20 | 20 typed refusals matched (`relay_fd_type_or_liveness`, or `relay_extra_descriptor` for extra), with no broker decision, upstream call or receipt and no `workload_ready` |
| Broker death | 5 | 5: broker exit observed (SIGKILL), the relayed request then failed (`ECONNRESET` ×5), and the unsandboxed direct TCP to the owned server succeeded (TCP counter +1) |
| Descendant stop | 5 | 5: the escaped writer wrote 13 B, was pidfd-SIGKILLed and reaped (rc −9), and the external effect stayed at 52 B → 52 B after 250 ms |

### 6.7 Timing raw values (ms; warm-ups `i` = 0, 1 discarded)

Start-up metric: `supervision.leaderExitMs`, parent fork to pidfd exit readiness (`supervise.py:100–149`), workload `-c true`.

All 35 start-up rows have rc 0 and valid receipts. The 14 Landlock rows carry their placement's net mask (3 for deny, 0 for net). All 35 carry the generic state label `launcher_or_setup_failure`, because `sh -c true` prints no `workload_ready` (`run.mjs:117`). Timing depends only on rc 0 and the receipt (`run.mjs:296`), so the label does not affect it.

| i | control (`sh`) | control-bash | control-python (`python3 -I -S -B -c` execve `sh`) | landlock-deny (launcher → `sh`) | landlock-net |
|---|---|---|---|---|---|
| 0 (warm-up) | 1.446 | 1.708 | 6.915 | 13.351 | 13.192 |
| 1 (warm-up) | 1.373 | 1.742 | 6.636 | 13.331 | 13.464 |
| 2 | 1.338 | 1.812 | 6.785 | 13.274 | 13.195 |
| 3 | 1.384 | 1.739 | 6.698 | 13.183 | 13.282 |
| 4 | 1.357 | 1.838 | 7.594 | 13.511 | 13.899 |
| 5 | 1.753 | 1.865 | 7.173 | 14.184 | 14.508 |
| 6 | 1.494 | 2.210 | 7.435 | 14.940 | 14.679 |

Request latency metric: the workload's `operation_result.ms` for one small HTTP request (HTTP 200 required), unsandboxed placement.

| rep | direct-upstream | control-broker (TCP) | relay-broker (inherited-FD relay → broker Unix socket) |
|---|---|---|---|
| 0 (warm-up) | 5.056 | 5.779 | 6.496 |
| 1 (warm-up) | 5.050 | 5.752 | 5.770 |
| 2 | 5.036 | 6.146 | 5.832 |
| 3 | 5.242 | 6.037 | 6.040 |
| 4 | 5.098 | 5.744 | 5.831 |
| 5 | 4.965 | 5.900 | 5.779 |
| 6 | 5.029 | 5.586 | 5.810 |

## 7. Repetitions and variance

| Condition | N | Mean | Median | Std dev | Min | Max | IQR (inclusive quartiles) | Warm-ups discarded | Not-scorable |
|---|---|---|---|---|---|---|---|---|---|
| start-up control (`sh`) | 5 | 1.465 | 1.384 | 0.172 | 1.338 | 1.753 | 1.357–1.494 | 2 | 0 |
| start-up control-bash | 5 | 1.893 | 1.838 | 0.184 | 1.739 | 2.210 | 1.812–1.865 | 2 | 0 |
| start-up control-python | 5 | 7.137 | 7.173 | 0.392 | 6.698 | 7.594 | 6.785–7.435 | 2 | 0 |
| start-up landlock-deny | 5 | 13.818 | 13.511 | 0.739 | 13.183 | 14.940 | 13.274–14.184 | 2 | 0 |
| start-up landlock-net | 5 | 13.912 | 13.899 | 0.681 | 13.195 | 14.679 | 13.282–14.508 | 2 | 0 |
| latency direct-upstream | 5 | 5.074 | 5.036 | 0.105 | 4.965 | 5.242 | 5.029–5.098 | 2 | 0 |
| latency control-broker | 5 | 5.882 | 5.900 | 0.224 | 5.586 | 6.146 | 5.744–6.037 | 2 | 0 |
| latency relay-broker | 5 | 5.859 | 5.831 | 0.104 | 5.779 | 6.040 | 5.810–5.832 | 2 | 0 |

Sixteen warm-ups in total (10 start-up, 6 latency), as the manifest declares. Derived overheads, as medians of the five same-`i` paired differences:

| Comparison | Median paired difference (ms) | Range (ms) |
|---|---|---|
| landlock-deny − control-python | +6.49 | +5.92 to +7.50 |
| landlock-net − control-python | +6.58 | +6.31 to +7.33 |
| control-python − control (`sh`) | +5.45 | +5.31 to +6.24 |
| landlock-deny − control (`sh`) | +12.15 | +11.80 to +13.45 |
| landlock-net − control (`sh`) | +12.54 | +11.86 to +13.19 |
| control-bash − control (`sh`) | +0.47 | +0.11 to +0.72 |
| control-broker − direct-upstream (latency) | +0.86 (difference of medians) | — |
| relay-broker − control-broker (latency) | −0.07 (difference of medians) | — |

The relay cells' leader exit time (median 142.8 ms against 46.8 ms for the TCP broker) includes the relay's 100 ms poll loop before it observes its child's exit (`relay.c:58–67`); it is not per-request cost.

## 8. Knob-effect check

| Parameter varied | Values | Observable effect? | Evidence |
|---|---|---|---|
| Landlock TCP mask (`--deny-tcp`) | net 3 vs net 0 | not tested on an operation: every network row failed at Node start-up; start-up time 13.51 vs 13.90 ms median, no meaningful difference | §6.2, §7 |
| Landlock scope mask (`--scope`) | 3 vs 0 | **yes**: the signal to the outside victim is denied with 3 and delivered with 0 | §6.4 |
| Landlock fs grants without `/etc` | as configured | **yes, unintended**: Node 24.22.1 cannot read `/etc/ssl/openssl.cnf` and exits 13. Under the same filesystem grants, `sh` (14 start-up rows) and Python (10 process and 10 signal rows, with the one added `/proc/<victim>/stat` read grant) started. `bash` never ran under Landlock | §6.2, §6.3, §6.7 |
| Launcher interpreter | Python `ctypes` launcher vs bare Python `execve` | yes: about +6.5 ms | §7 |

## 9. Cost per paid batch

| Batch | Provider | Billed | Provider-reported cash | Computed list price (USD) | measure_kind | Source |
|---|---|---|---|---|---|---|
| Inventory run 41803735747 | GitHub Actions | 1 rounded minute + 39,988 B artifact × 7 days | 0 (included minutes) | 0.0060023415 | estimate (free-tier credit; cash 0) | resource-log row recorded 2026-11-04T09:01:37Z |
| Phase-2 run 42695590201 (refused) | GitHub Actions | 1 rounded minute + 3,816 B × 7 days | 0 | 0.0060002399 | estimate (free-tier credit; cash 0) | `docs/planning/reviews/2026-11-09_S1r1_phase2_run.md`; resource-log row 2026-11-09T20:44:54Z |
| Phase-2 run 42716521294 (valid) | GitHub Actions | 1 rounded minute + 2,371,468 B × 7 days | 0 | 0.0061490990 | estimate (free-tier credit; cash 0) | `docs/planning/reviews/2026-11-09_S1r1_phase2_r2_run.md`; resource-log row 2026-11-09T23:00:49Z |
| **Total** | | | **0** | **0.0181516804** | | USD 0.9818483196 of the USD 1 allocation remains (r2 run record) |

**Pricing source and retrieved stamp.** The runner minute is USD 0.006, from https://docs.github.com/en/billing/reference/actions-runner-pricing. The coordinator last re-read it in the r2 pre-push recheck at 2026-11-09T22:55:53Z, SHA256 `df63f5a106d7cf3ecf58233f70226190662a68154b50a7c30e439151ff357f73`. That stamp and hash are as the coordinator supplied them; this worker did not re-read the page (§3). The storage terms use the list price applied in each run record. The inventory row's pricing is the one cited in its own resource-log row.

All three rows are already recorded by the coordinator; this sheet proposes none. Model inference of the program contexts is not metered.

## 10. Limitations and threats to validity

- **One run on one recorded image.** Every number is conditional on ubuntu24 `20261101.360.1`, kernel `7.0.0-1017-azure`; the hosted image rotates about weekly. One run per condition is `provisional` performance evidence.
- **The headline denials are missing.** No filesystem-write, read, TCP, UDP, DNS, Unix-socket or D-Bus cell under Landlock is scorable, because the Node workload could not start under the launcher's read grants (§6.2). The brief's denied write outside the workspace and denied egress are therefore **not demonstrated**; the reason is recorded.
- **D-Bus control defect.** The session-bus probe's unsandboxed control received a protocol error, most likely because no `--dest` was passed, so that dimension would be not-scorable even with a working placement.
- **Process-inspection counterpart.** The 30 restricted inspection attempts rest on a counterpart that this finalization defined, not the source (`run.mjs:249` makes no denial claim). Under a strict reading, 0 are scored (§6.3).
- **Mechanism attribution.** For process inspection, Landlock's filesystem rules and its cross-domain ptrace restriction are not separated. For the Node failure, the attribution to the missing `/etc` grant rests on the error text and the control comparison, not on a run with the grant added.
- **Launcher, not product.** The enforcer is the image's Python 3.12 driving Landlock through `ctypes` (`landlock.py`), spawned by Node through a Python subreaper. Its start-up cost mixes interpreter imports and Landlock syscalls and says nothing about a Rust helper.
- **Excluded backends.** bwrap and srt were refused by policy before dispatch, and no user-namespace operation ran, so nothing here measures AppArmor's user-namespace restriction in action.
- **Unsandboxed controls.** The broker, FD, death, latency and descendant-stop cells ran in the unsandboxed control placement only; they show the owned fixtures and the relay's refusals on this image, not a sandboxed broker hop, direct-network denial or compute fencing.
- **Timing metric.** `leaderExitMs` is fork-to-exit-readiness inside the Python subreaper, with unmeasured scheduler uncertainty; the S1 macOS figures used a different host, harness and metric, so the comparison is descriptive only.
- **Raw evidence durability.** The GitHub artifact expires at the end of its 7-day retention (around 2026-11-16). The coordinator committed both runs' zips and job logs under `docs/research/S1r1_artifacts/runs/` (§6), and the tracked per-sample table also carries each sample's SHA256.
- **The refused first run.** Run 42695590201 (W `7810ef45`, C `5ecffe91`) ended at bootstrap with `platform_surface_unrecorded:compiler_internals` and measured nothing (artifact zip `7aa7498e…`, `artifact-hashes.json` `f748fd3d…`, `qualification.json` `611adf1c…` with status `refused`; `candidateCellEvidenceMayBeReviewed` false). Its cause and correction are recorded in the note's §10 (F8).

## 11. Result and scope

- **Shows (measured-spike, one image):** Landlock ABI 8 with the requested fs/TCP/scope handled masks accepted; Landlock-applied Python workloads were restricted from same-uid process inspection, 30/30 under a finalization-defined, different-operation counterpart (the source makes no denial claim, `run.mjs:249`; 0 scored on the strict reading). They were also denied an outside signal under the ABI-6 scope (5/5 scored, source-defined pairing), each against working controls; typed refusals for an unimplemented ABI mask (5/5) and for full network control (1/1); Landlock launcher start-up about +6.5 ms over a bare Python `execve` and about +12.2 ms over `sh`; unsandboxed broker rules 80/80, FD relay 25/25, broker death 5/5, descendant stop 5/5; the per-request broker hop about +0.9 ms over direct, with no measurable relay increment. Acceptance layer for these mechanisms: `live-executed` for the spike's own launcher and fixtures on one hosted image, not for any Heniochos part.
- **Does not show:** any Landlock filesystem-write or TCP-egress denial for a Node workload; UDP/DNS/pathname-socket behaviour under Landlock; bwrap or srt on Linux; what AppArmor's restriction requires in practice; a sandboxed broker hop, sandboxed direct-network denial or sandboxed descendant stop; seccomp; L1's runtime legs.

## 12. Hygiene

| Check | Result |
|---|---|
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` (default scope) | 0 hits: 1132 files, 4 env values checked, exit 0 (run 2026-11-10T04:54:27Z–04:56:02Z, before the freeze; re-run after this row was written, see the note's "Freeze checks") |
| Raw captures redacted | yes: no environment is exported (`session-spec.json` holds only the allowlisted names); the job token appears only masked (`***`) in the retained job log; synthetic placeholders only |
| Spike tree imports nothing from outside `spikes/S1r1-linux-enforcement/` | yes (static reading of the imports of `run.mjs` and the inputs) |
| The finalization executed no spike or oracle code | yes: the evaluator and the continuation recheck are standard-library transcriptions that read JSON only (the recheck reads it from the committed zip) |
| `bash docs/planning/tools/confidentiality-sweep.sh` (full surface) | clean: 50 terms; contents, paths, commit messages and refs; exit 0 (same window and re-run) |

## 13. Proposed resource-log rows

None. The three runner rows above are already in the register (coordinator), and program-context inference rows are the coordinator's.
