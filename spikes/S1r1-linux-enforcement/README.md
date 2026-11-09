# S1r1 Linux enforcement — THROWAWAY, PREPARATION DRAFT

Owning unit: S1r1. No product imports, workspace membership, production reuse, account, model call or real credential. Deleting this tree must lose no accepted evidence. No Linux execution or dependency acquisition has been authorized.

Question: reproduce S1's **executed** sandbox-runtime **0.0.79** experiment on a real Linux kernel, quantify bounded startup, exercise Landlock's declared dimensions, and port S4's broker matrix with owned synthetic controls. The static S1 audit of0.0.81 is not the executable identity.

The run plan and workflow **draft** are in `docs/planning/work/S1r1/`. `admission.json` deliberately denies execution while supply qualification and exact-workflow approval remain incomplete. `STOP-PAID` is a local coordinator veto checked immediately before any push; the gitignored file cannot revoke a remote checkout. Only the coordinator may prepare the throwaway branch; the worker never commits/pushes. The initial run has no optional L1 legs and no distribution restriction changes.

Future reviewed runner entry: exact admitted Node executable, `run.mjs --admission <reviewed-json>`. Setup source is `prepare.py`; it performs inventory/qualification only and contains no package installer or downloader. The separate180-second acquisition stage uses its own owned supervisor and strict raw-ustar extraction proposal; actual archive compatibility and closure still require review. there is no fallback to PATH, cache, global npm, weak bwrap, host sysctl changes or unsandboxed execution.

Credential names: none. `.env` is never read. Workload environment is constructed explicitly. Placeholder strings and owned canaries are not secrets. Raw records are bounded under `out/`; no environment dumps, runner endpoints or Actions token enter records.

Budget proposal: phase1 inventory only is one5-minute Ubuntu job/attempt, ≤1MiB retained7days, with a proposed USD0.10 planning ceiling, subject to separate approval covering5minutes plus5minutes cancellation plus rounding/margin. Future measurement is separately gated; the combined envelope isUSD0.40 using60 billed minutes and ≤21MiB retained7days. These are conservative approval allowances, not hard provider billing guarantees. No run is approved; no rerun or matrix expansion. Pricing and local STOP-PAID must be checked immediately before any approved push.

Static syntax/schema checks on this Mac are preparation only. They do not exercise Linux, native helpers, broker HTTP or downloaded code. All native mechanisms remain unexecuted until the exact runner workflow passes the coordinator/operator gates.

Revision3 source scope:893 finite outer samples, including25 explicit Landlock scope/refusal cells, with2 srt startup sessions each containing2warmups/5measurements. Phase2 remains unexecuted and not ready for admission. srt environment, /proc/mem and process_vm_readv cells are explicitly omitted; no direct ptrace or full REQ-SEC-103 claim. All candidate cell evidence requires final acquisition/session validity from the post-stop finalizer as well as its own paired controls.

Revision4 retains893 outer/154 nested samples and adds explicit-false broker cleanliness, exact bounded CONNECT checks and a distinct admitted HTTP proxy-hop counterpart for raw TCP bypass. The active36 authored oracle specifications are inputs/oracle-fixtures-v4.json; v3 data remain frozen. All specifications remain unexecuted.

## Recovery v5 — 2026-11-05T15:19:14Z

Preparation only, not executable admission. The active finite matrix now has447 outer samples, no nested srt commands and16 discarded warmups. It selects only unsandboxed controls and Landlock-only placements. Bubblewrap, socat, ripgrep, sandbox-runtime0.0.79 and its npm closure are not acquired or executed. The preserved0.0.79 executable identity is not replaced by audit0.0.81. Backend refusals are policy/prerequisite outcomes, never measured kernel denials. Broker/relay controls are explicitly unsandboxed; OBS-S4-003 stays open. No restriction/profile/sysctl change, retry or optional L1 leg is proposed.

Observed inventory closure is in provider-observed-v5.json. It cannot qualify installed bytes against an archive, omitted compiler/decoder closure or contradictory image identities. Both admission/supply gates remain false. The approval-packet draft in the recovery WIP enumerates technical blockers separately from operator release gates; do not run a paid job while they remain.

## Recovery v6 — 2026-11-05T16:45:04Z

Current source review only. The exact owned victim `/proc/PID/stat` read grant was added to the two Landlock process-inspect placements (landlock-deny and landlock-net, 10 samples, 30 dimension attempts); the two Landlock signal placements (landlock-net and landlock-scope, 10 samples) keep the same pre-existing grant, so 20 samples carry it (wording corrected in v7; see below). Identity failure and individual attempted/result/errno fields remain distinct. No process operation was run. The active census stays447 outer,0 nested and16 discarded warmups.

The workflow now carries `S1R1_ADMISSION_SHA256` through all four admitted stage invocations. `integrity.py` verifies admission bytes before parsing, verifies the exact governing source set, and derives resolved admission only from the one selected Node archive/member receipt at fixed paths. The session rederives and compares it, and passes its exact digest to the controller. This is integrity, not execution authority. Both authorized flags remain false. The source-bound new provider baseline is unqualified and empty; a future reviewed component manifest, authenticated provenance, actual-byte correspondence and at least seven-day component publication ages remain required. The historical image conflict remains unaltered.

The current v6 packet, qualification report and finite content-inspection proposal supersede only preparation guidance, never frozen v5 evidence. Proposed phase2 ceilingUSD0.25; conservative modelUSD0.217384448 (decimalGB), cumulative inventory plus ceilingUSD0.2560023415. No paid job is recommended until technical gaps are resolved.

## Recovery v7 — 2026-11-09T17:16:29Z

Source corrections from the independent v6 review only; still not executable admission. Both authorized flags stay false, nothing was executed or acquired, and the census stays 447 outer, 0 nested and 16 discarded warmups.

- **xz decoding.** `acquire.py` no longer decodes with a fixed 64 MiB memlimit, which cannot decode the `-9`/`-9e` presets that the pinned Node recipe defaults to. Before any decoder exists it reads the fixed xz framing (stream header and footer, Index, every Block Header, each with its CRC32) and refuses unless the file is one single stream whose Blocks each declare exactly one LZMA2 filter with a dictionary of at most 64 MiB. The decoder memlimit is that maximum plus a 4 MiB allowance (`supply.json`). The real archive's filter flags remain unobserved.
- **Process grant, exactly as implemented.** `landlock.py --ro /proc/<owned-victim-pid>/stat` is passed in 20 Landlock samples: the process-inspect cells (landlock-deny and landlock-net, 10 samples, 30 dimension attempts), guarded at `run.mjs:76`, and the signal cells (landlock-net and landlock-scope, 10 samples), whose argv is built directly at `run.mjs:246` without that guard. No other PID or `/proc` path is granted; control placements get no Landlock grant.
- **Fail-closed hardening.** TypeError, AttributeError and IndexError paths in acquisition, preparation, integrity and the stage wrapper now end in typed refusals (exit 97). Every integrity input, including `out/acquisition.json`, is opened without following a final symlink, without blocking on a FIFO, and must be a regular file at its exact resolved path. A missing `bin/node` member digest in the declaration now refuses (`selected_node_digest_unbound`).

The image-rotation, authentication-standard and PCRE2 analyses are preparation reports in the v7 WIP and `docs/research/S1r1_artifacts/`; no option is implemented here.
