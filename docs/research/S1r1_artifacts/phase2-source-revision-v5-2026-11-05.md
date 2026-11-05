# S1r1 inventory evidence and v5 measurement source revision

Recorded: 2026-11-05T15:28:04Z. Worker `01a1ac41-8a27-7121-9894-c3f2bef5bb65`, GPT-6 Astra High; coordinator-verified runtime. **Source preparation only; not execution-ready or accepted.** Both admission gates are false and STOP-PAID remains. This document preserves v2–v4 reviews and does not replace their frozen identities.

## 1. Evidence actually available

Run41803735747 attempt1 is provider inventory, not an enforcement experiment. The durable exact copy is `inventory-run-41803735747-v5.json`, SHA256 `3eaac7db82def11f05d6b855fa8394c8ae7b623560b87ed183fa51b93aaf1b03`,39380bytes. It reports kernel7.0.0-1017-azure/x86_64, uid/gid1001, CapEff0, userns_clone1, AppArmor restriction1, Landlock in LSM list, and no probes or adopted artifacts. Exit97 retained partial facts: missing queried bwrap/socat/rg packages/paths and nine ldd rc1 cases on non-dynamic roles. There is no measured Landlock ABI, denied workload or overhead.

`provider-setup-receipt-v5.txt` preserves exact selected setup-log lines. Setup identifies image20261025.353.1; captured ImageVersion is20261026.354.1. The full original log SHA256 is `056a795ed2aba55146c064b3c4850f6b797091143651df29562de26c57e982e0`. Frozen source copies the supplied environment and the workflow passes ImageVersion; no hardcoded expected value explains the conflict. Neither identity is admitted. The coordinator's dated inventory-record addendum preserves the contradiction.

`provider-observed-v5.json` carries all observed file/library hashes,27 installed package/version observations,8 compiler objects and6 selector-bounded package trees. The six complete labels do not mean a complete compiler: gcc-13/cpp-13 select zero files and the lookup filter omits /usr/libexec cc1/collect2. Python stdlib/extension/decoder identities, exact package owners for many libraries and authenticated installed-member correspondence remain missing.

Evidence class: measured-spike for run facts; inspected-code for selector/identity interpretation; local-measurement for copies/hashes. No earlier frozen S1/S4 measurement is changed.

## 2. Selected scope and negative dispositions

V5 selects only `control`, `landlock-deny`, `landlock-net`, plus explicitly named ABI6 scope/dimension probes. bwrap and sandbox-runtime are **policy/prerequisite-refused before workload dispatch**, not observed kernel denials. The AppArmor sysctl alone does not prove that every namespace operation would fail: permission depends on active profile and executable path. The current plan neither installs profiles nor disables restrictions. Private extraction would not automatically grant a vendor-path binary permission.

The previously selected bwrap0.9.0-1ubuntu0.3 is not acquired/adopted; its security-fix revert is not waived. No substitute version is silently chosen. Absent socat/ripgrep and the npm srt closure are unnecessary for selected cells and removed from acquisition. Historical executable srt0.0.79 versus audit0.0.81 remains explicit; neither is newly tested. Only the exact Node24.22.1 archive remains a prospective adopted artifact, still unqualified for member/layout/native closure.

OBS-S4-003 stays open. The16 broker rules are retained as unsandboxed controls only: permit, token, method, path, dot, body, header, other_route, slot, reflect, absolute, CONNECT, ask/retry, unknown/gate. Direct relay FD positive/negative cases, broker-death and request latency likewise remain unsandboxed. There is no sandboxed broker hop or direct-network-denial result. Same-uid synthetic session-bus/pathname/abstract-socket and owned process-memory/environment probes remain selected for the Landlock path, each with a positive control and raw errno/content/observer evidence. Direct ptrace, srt process probes, full seccomp composition and all production conformance remain omitted.

Landlock FS/TCP/scope masks are unchanged source from v4: filesystem throughABI3, TCP sinceABI4, signal/abstract-socket scope sinceABI6; this is not complete ABI6 coverage and does not implement all current kernel rights. TCP-port grants do not establish destination identity, UDP/DNS isolation or general Unix-socket isolation. Unsupported requested dimensions return typed refusal without executing the workload. Neither LSM presence nor new kernel documentation supplies the observed ABI; the future run must record it.

## 3. Finite census and resources

| Family | Outer samples |
|---|---:|
|16 core dimensions ×3 placements ×5 repetitions |240|
|16 broker rules ×5 control repetitions |80|
|Unsandboxed descendant-stop controls |5|
|Five startup conditions ×(2 warmups+5 measured) |35|
|Landlock full-network refusal |1|
|Five inherited-FD controls/mutants ×5 (unsandboxed) |25|
|Broker death ×5 (unsandboxed) |5|
|Two addresses on same TCP port ×5 |10|
|Three request-latency controls ×7 |21|
|Five scope/dimension cases ×5 |25|
|**Total** |**447**|

There are no nested srt commands. Startup10 plus request6 gives16 discarded warmups. Mechanism N=5 except the single declared full-network refusal; that cell is not an overhead estimate. The36 frozen v4 oracle specifications remain authored inputs; syntax parsing is not fixture execution.447×20=8940seconds aggregate child deadlines plus894seconds possible cleanup and20seconds compiler allowance exceed the1200-second session cap. The1170-second launch cutoff produces explicit incomplete evidence; it is not permission to rerun. One30-minute workflow job, attempt1 only, retains at most20MiB of raw JSON for7days;21MiB storage allowance includes container overhead. Private fixture1MiB is an observed stop threshold, not a quota. Acquisition maximum33,000,000bytes, independently supervised180seconds; existing300,000,000 extracted-byte and512MiB decoded-stream bounds remain caps, not expected use.

## 4. Source changes and validity

Mutable source changes: run.mjs removes bwrap dispatch and all srt execution/mutation loops; manifest.json binds447 selected samples and explicit exclusions; supply.json selects only Node and nodejs.org; admission.json adds observed hashes as unqualified and a hard unresolved-provider-identity gate; prepare.py requires the exact selected executable set and reconciled provider identity. All changed hashes appear in the v5 checkpoint and its before/after manifest. Historical inventory.py and v3/v4 oracle inputs remain byte-exact.

The inventory ldd rule is not copied: phase2 checks exact admitted file hashes and does not run ldd against every object. The observed rc1 roles are explicitly annotated rather than recast as a successful dynamic scan. Any future dynamic-object check must require rc0; a separately authenticated script/relocatable/archive/linker-script role is content evidence, never permission to ignore arbitrary ldd failures. No inventory rerun is proposed.

Owned wrappers, bounded captures, raw counter pairing and final post-stop hashing remain inherited source mechanisms, not new runtime evidence. Every candidate still requires valid acquisition/session receipts, working controls, individual validity and independent raw review. Stop acknowledgement, observed process exit, external effects and unknown accounting are separate. Production generation fencing/accounting are still unexecuted contracts.

## 5. Technical prerequisites and release gates

The detailed approval packet records each unresolved technical prerequisite and its resolver. Some cannot close under the present no-acquisition/no-execution boundary: installed compiler/stdlib/decoder bytes are absent; archive/bundle member correspondence requires actual content; mutable provider identity has conflicting receipts. **Do not approve a paid job guaranteed to refuse on these unresolved prerequisites.** Current metadata improvements are not an execution recommendation.

The ordinary release gates are separate: fresh independent source review, coordinator C/W construction and exact-commit review, immediate budget/pricing/sweeps, explicit operator workflow-push approval, scoped STOP-PAID release. Their absence does not explain away technical gaps. No unit or observation is accepted; REQ-SEC-900–999 remains reserved with no new requirement emitted.

## 6. Metadata and peer disposition completion

Recorded: 2026-11-05T15:38:39Z. `metadata-peer-dispositions-v5.md` preserves the exact peer report by hash/reference, all27 version ages and the non-authenticated index checks; PCRE2 security applicability joins the explicit prerequisites. The approval packet T1–T7 distinguishes technical evidence from ordinary release controls, and its §5 prohibits post-approval gate edits. Proposed phase2 ceilingUSD0.25 plus already-recorded inventoryUSD0.0060023415 totalsUSD0.2560023415 withinUSD1; this is not an execution recommendation or duplicate cost row.
