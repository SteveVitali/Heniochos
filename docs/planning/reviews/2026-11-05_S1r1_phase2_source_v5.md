Independent S1r1 v5 source review completed 2026-11-05T16:08:55Z.

**Result: 5 PASS / 3 PARTIAL / 1 FAIL.** The source contains one confirmed measurement-design defect. The candidate is not technically ready for exact-commit release preparation. This is source review only: no unit acceptance, execution approval, push approval, or observation satisfaction.

Reviewed checkpoint: `/Users/stevenvitali/Heniochos/docs/planning/work/S1r1/recovery/phase2-source-checkpoint-v5.json`, SHA256 `1ad0c759b673dcb19e5d30964429548460da141c0f3e28efd7a006ff37ad1cb7`. I independently matched all 137 entries and all 11 frozen identities. Both authorization gates remain false, `providerIdentityResolved=false`, and STOP-PAID remains.

1. **PARTIAL — Provider identity provenance.**

   I traced both conflicting image strings through the preserved run log, inventory, and exact inventory source/workflow commits, rather than accepting the packet’s summary.

   Inventory C is `be5caae64037bbefdda68ce3fc298c7a1d927502`; W is `eefb7dfb76ec61c06759ef8f2c7752bf5eb5e9cd`. C’s `inventory.py:88` copies the supplied environment identity; W’s `.github/workflows/s1r1-inventory.yml:42` supplies `ImageVersion`. Preserved `run.log:18–20` reports setup image **20261025.353.1**, while `inventory.identity.S1R1_IMAGE_VERSION` is **20261026.354.1**. Neither string is established as the admitted identity.

   The inventory is usable partial evidence: run 41803735747, attempt 1, 2026-11-04T08:59:22Z–08:59:36Z, exit 97; uid/gid 1001, CapEff 0, Ubuntu 24.04.5, kernel 7.0.0-1017-azure/x86_64, Landlock LSM present, ABI unmeasured, user namespace and AppArmor settings each 1. I counted 15 files, 25 libraries, 48 commands, 8 compiler-internal observations, 27 package versions and 6 tree records.

   The zero gcc/cpp selections do not establish complete compiler coverage. The recorded compiler lookup identifies `/usr/libexec/gcc/x86_64-linux-gnu/13/{cc1,collect2}`, but the inventory selectors at `inventory.py:101–103,125–127` exclude that root. The six “complete” trees are complete only for their selectors. Missing package and ldd outcomes remain visible; the new source does not turn arbitrary ldd return code 1 into success.

   `/Users/stevenvitali/Heniochos/spikes/S1r1-linux-enforcement/prepare.py:34–41` currently compares the observed environment with a configured image value and compares two configured expectations. It does not authenticate a second runtime setup channel. The packet expressly discloses this limitation, so this is honest incomplete admission work, not another source FAIL.

   Required resolution: preserve the conflict and settle a reviewed future identity/component binding. Public release labels alone cannot prove which image ran. A justified new baseline could be reviewed without rewriting the historical contradiction; Q-44 does not itself demand that two historical strings become identical.

2. **PARTIAL — Active supply closure and non-adoption.**

   The source accurately distinguishes observed hashes, publication metadata, index digest chains, signature authentication and installed-member correspondence. The last two remain missing.

   I independently checked all 27 observed Ubuntu package/version entries against the retained publication records and exact index stanzas, including archive filename, SHA256 and size. The three compressed-index hashes/sizes match the corresponding InRelease text. This is a digest chain, **not verified OpenPGP provenance**. The minimum recorded publication age is approximately 23.708565 days at the packet’s qualification time.

   The selected execution closure extends beyond the eight top-level executable keys in `prepare.py:38`: Python interpreter, standard library and native modules/decoder; loader and native libraries; GCC, cc1, collect2, assembler/linker, headers/crt/libgcc; D-Bus executables and dependencies; shells, `/usr/bin/env` and true; acquired Node and its native dependencies; the compiled relay; checkout/upload action code and dependencies; actual runner runtime; and Git selected by checkout through PATH. The inventory’s 25-library list neither establishes nor exhausts that closure. Inactive dpkg-deb/ldd/npm/srt paths should not be misrepresented as active acquisition requirements.

   Node 24.22.1 is the sole proposed acquired artifact. The published digest matches the declaration:
   `6c172a9ab6718f7b801fb5a7bd486af2ee5e32758086a04b84fcce2aa77095e6`.
   Its October 21 publication clears seven days; that does not establish archive compatibility or native correspondence.

   Public source inspection is presently allowed. I resolved Node v24.22.1 to peeled commit `ce7aaf1cee78b8cf0ce17364260535c418d3ed26` and read its Makefile and `tools/install.py`. The binary-tar recipe installs the distribution and uses `tar -cf`; the install source creates npm command symlinks when enabled. This creates a concrete compatibility concern because `/Users/stevenvitali/Heniochos/spikes/S1r1-linux-enforcement/acquire.py:87–89` rejects links and unsupported formats across the archive before member selection. It does **not** prove the bytes of the unread release archive. “We select only bin/node” is insufficient to dismiss this concern.

   I also read pinned checkout and upload source/package metadata. Checkout’s `src/git-command-manager.ts` resolves Git using `io.which('git', true)`. Action manifest `node24` declarations and runner build-source `NODE24_VERSION=24.22.1` remain intent/build evidence, not installed-runtime proof. Further pinned source and package-lock auditing is authorized now; executable bundle/archive acquisition is not.

   Bubblewrap 0.9.0-1ubuntu0.3 is excluded, with its security-fix revert retained. No profile/sysctl/AppArmor changes or global fallback are introduced. AppArmor restriction 1 alone does not establish universal refusal: permission also depends on profile/path/capability context.

   Observed PCRE2 10.42-4ubuntu2.1 remains an unresolved security-disposition item on the selected dependency path. The .2 security successor’s publication is 2026-11-03T19:10:27.796012Z, below the floor. Its changelog date does not substitute for publication age. Public caller/pattern-input and advisory inspection can proceed now. Neither exploitability nor safety is established merely by these synthetic probes; no silent update or Q-47 exception is justified.

3. **PASS — Workflow authority and bounded-cost design, with declared release placeholders.**

   `/Users/stevenvitali/Heniochos/docs/planning/work/S1r1/recovery/measurement-workflow-v5.draft.yml:5–17` selects the exact proposed branch, branch-created push, nondeleted ref and attempt 1; one ubuntu-24.04 job has a 30-minute limit and concurrency cancellation disabled. Exact C remains a placeholder. Checkout and upload use full commit pins. Checkout disables credential persistence, tags, submodules and LFS; contents permission is read only.

   Workflow child environments use `env -i`; tested workloads do not inherit action endpoints/tokens. GitHub-managed checkout/upload networking remains a separately acknowledged platform surface. Upload is limited to finalized export JSON, retention seven days, compression zero and no overwrite.

   The source-digest value at draft line 19 is presently a sentinel checked at line 38, not a digest verification mechanism. T7 explicitly says so. This PASS applies to the draft’s bounded scheduling, environment and custody controls; it does not approve that unresolved release mechanism.

   I independently recalculated:

   - Runner allowance: `(30 + 5 + 1) × USD0.006 = USD0.216`.
   - Storage allowance: `22,020,096 / 1,000,000,000 × 169 / (28 × 24) × USD0.25 = USD0.001384448`.
   - Combined modelled allowance: **USD0.217384448**.
   - Proposed phase-2 planning ceiling: **USD0.25**.
   - USD1 allocation less inventory USD0.0060023415: **USD0.9939976585**.
   - After reserving USD0.25: **USD0.7439976585**.
   - Inventory plus proposed ceiling: **USD0.2560023415**.

   These are planning amounts, not a provider-enforced billing cap. Fresh pricing, budget and required sweeps remain prerequisites before any later approved push. No duplicate inventory, peer or worker inference charge is warranted by this review.

4. **PASS — Finite matrix, repetitions and omitted backends.**

   Independent loop census:

   | Family | Outer samples |
   |---|---:|
   | Core 16 × 3 placements × 5 | 240 |
   | Broker 16 × 5, controls | 80 |
   | Descendant stop, controls | 5 |
   | Startup 5 × (2 warmups + 5 retained) | 35 |
   | Full-network declared refusal | 1 |
   | FD 5 × 5, controls | 25 |
   | Broker death, controls | 5 |
   | Two-address/same-port 2 × 5 | 10 |
   | Request latency 3 × 7, controls | 21 |
   | Scope/dimension 5 × 5 | 25 |
   | **Total** | **447** |

   There are **0 nested srt commands** and **16 discarded warmups**. The single refusal is not a timing estimate. The process defect in item 6 reduces actual dimension coverage even though the scheduled outer count remains correct.

   Bwrap/srt exclusions are declared policy/prerequisite refusals before dispatch, not measured kernel denials. Landlock FS/TCP/scope preparation does not establish complete C0 isolation. The historical srt executable/audit version distinction remains preserved.

   OBS-S4-003 stays open: the broker, relay/FD, death and latency work is control-only; sandboxed broker hop and direct-denial evidence is omitted. L1 Linux runtime/database/PTY/packaging/helper rankings remain wholly unmeasured. K7/W1 product-host and S6 adversarial-cache observations are not supplied by this probe. Original requirements, evidence and readout gates remain intact.

5. **PASS — Validity, positives and outcome qualification.**

   `/Users/stevenvitali/Heniochos/spikes/S1r1-linux-enforcement/run.mjs:142–175` retains same-operation unsandboxed positives, allowed counterparts and explicit result checks. A launcher failure, bad receipt, timeout, capture overflow, failed stop or missing positive does not become a scored denial. The outcome logic requires the relevant owned response, byte/count/content or errno evidence rather than accepting an arbitrary nonzero result.

   The process oracle explicitly sets `denialClaim:false`; the item 6 defect therefore loses measurement coverage rather than fabricating a valid denial.

   I read all **36 authored oracle specifications**—15 nested validity, 13 broker and 8 bypass—without importing or executing them. They remain source-preparation inputs, not fixture-verified evidence. Historical inactive srt cases remain preserved.

6. **FAIL — Owned-process identity prerequisite prevents the selected Landlock dimensions from running.**

   Exact defect:

   - `/Users/stevenvitali/Heniochos/spikes/S1r1-linux-enforcement/run.mjs:217` schedules `canary.py inspect` in control, landlock-deny and landlock-net placements.
   - `run.mjs:65–70,77` grants read/execute roots `/usr`, `/lib`, `/lib64`, `/bin`, HERE and runtimeRoot, plus the declared writable roots. It grants no read access to `/proc/<owned-victim-pid>/stat`.
   - `/Users/stevenvitali/Heniochos/spikes/S1r1-linux-enforcement/inputs/canary.py:6–7,26–31` first **opens and reads** that proc file to verify incarnation. On OSError it emits `identity:'absent_or_mismatch'` and exits before the environment, memory and `process_vm_readv` attempts at lines 32–41.

   Consequently, assuming the Landlock launcher otherwise succeeds, **ten Landlock samples skip thirty intended process-dimension attempts**. This is a static source-contract defect, not merely missing Linux execution. Kernel documentation’s distinction matters: an `open` for reading is governed by READ_FILE; this is not an unrestricted stat(2) metadata operation.

   The adjacent signal design already supplies the narrow prerequisite correctly at `run.mjs:242`, using `--ro /proc/${victimInfo.pid}/stat`.

   **Minimum correction:** grant read access to that exact owned-victim identity file for the process-inspect Landlock invocation; retain incarnation/pidfd ownership and avoid a broad `/proc` grant. Preserve separate identity/setup failure versus per-dimension attempted/result/errno evidence and same-operation positives. Update affected source hashes and checkpoint and review the new revision. This correction is authorized preparation and requires no spike execution.

   The other mechanism distinctions are sound as source: `inputs/landlock.py:24–62` explicitly queries ABI and requests selected FS/TCP/scope masks; missing requested support refuses. The implemented mask is not all rights of the highest supported kernel ABI. TCP port policy is not address identity, UDP/DNS coverage or complete Unix-socket isolation. Direct ptrace and full seccomp coverage remain omitted; no complete-isolation result is claimed.

7. **PASS — Broker, FD lifecycle and owned stop design.**

   `/Users/stevenvitali/Heniochos/spikes/S1r1-linux-enforcement/inputs/oracles.mjs:13–28` requires explicit `leakedSyntheticMarker===false` and the specified retained fields/counters; missingness is not a clean result. Request, response, headers/trailers, CONNECT and counter contracts remain explicit.

   I independently checked the 16 response-body byte counts. The permit body `{"ping":"owned"}` is 16 bytes with SHA256 `6978233ffcec98e45802084805acb85c0c170d022047a60f00396f0321ac83a0`; CONNECT is 95 bytes. The control remains labelled as such.

   `run.mjs:284–297`, `inputs/supervise.py:94–120` and `inputs/relay.c:40–46` retain a working permit path and missing/closed/wrong-type/extra-FD cases, exact injection receipt and socket/extra-descriptor checks. These are control-only and cannot satisfy the omitted sandboxed broker-hop observation.

   `inputs/supervise.py:15–70` tracks owned ancestry/incarnation and pidfds, separates signalling from exit/reaping, and conservatively treats unknown stop state. The escaped-writer path has a positive first-write handshake plus outside before/after size evidence; the payload is 13 bytes. Broker-death synchronization waits for the actual death/release handshake, with control direct access explicitly expected. Remote fencing, generation identity and accounting completion are not inferred.

8. **PASS — Finalization, resource census and incomplete outcomes.**

   `/Users/stevenvitali/Heniochos/spikes/S1r1-linux-enforcement/finalize.py:19–57` requires authoritative wrapper stop/final receipts before copying; missing/invalid stages do not become reviewable measurement evidence. It uses fixed names plus bounded sample names, no-follow opens, regular-file/size/inode checks, post-stop hashes and manifest self-exclusion. Failed/setup samples and discarded warmups remain retained.

   Independent artifact-name census: **33 fixed JSON names + 447 sample names = 480 data filenames**, with the hash manifest additional; a failure-only finalization-refusal receipt is another possible name. Not all names necessarily exist in a run. The 1,024-file and aggregate 20 MiB limits bound the export; overrun is refusal/incomplete evidence, not silent valid truncation.

   Independent time census: `447 × 20 = 8,940` seconds of cell maxima, `447 × 2 = 894` seconds cleanup, plus 20 seconds compiler = **9,854 aggregate seconds**, exceeding the 1,200-second session cap. The 1,170-second launch cutoff, acquisition deadline and wrapper grace/cleanup do not make all worst-case cells fit. The packet correctly promises honest missingness and no automatic rerun. The 1 MiB fixture-disk stop threshold is an observed threshold, not a filesystem quota.

9. **PARTIAL — History and routing pass; technical admission and release binding remain incomplete.**

   I verified all **52 archived recovery originals** against the preservation manifest. Exactly seven permitted mutable originals changed: the research note, spike README, admission.json, manifest.json, prepare.py, run.mjs and supply.json. The other 45 remain unchanged. Historical WIP, inventory, revisions and oracle inputs remain frozen.

   All **24 admission source hashes** match. I compared the current-only 10 finding and 5 obligation proposals with the recovery snapshots and then-current register last rows. Immutable fields match; prior rationale/evidence/landing prefixes are preserved; no observation becomes satisfied or terminal; no accepted owner receives new work. The full historical note must not be merged wholesale.

   Sampling exceeds the requested threshold: I reviewed all **three current S1r1 material findings** and reread original S1/S4 measurement and owner-contract anchors, including H1, S3 and R3, plus relevant L1/L6/L7 and routing material. This does not recertify historical benchmark results.

   T7 is source design that can and should be completed now. The coordinator’s proposed construction is sufficient in principle: W supplies the exact SHA256 of admission.json; preparation verifies that digest before trusting the declaration; admission sourceHashes binds the remaining reviewed source set; W pins C and verifies the checkout receipt. Review must ensure that the bound file set includes all governing helpers/declarations and that generated resolved-admission data is derived and checked by those bound sources.

   **Authority remains distinct from integrity.** A matching digest or future `authorized=true` candidate records reviewed bytes/intent; it does not authorize a push. External approval must bind exact C/W after the candidate’s technical choices and authorization semantics are settled. W cannot contain its own commit hash; the external record supplies that binding. Any postapproval source, gate, hash or workflow change requires a new candidate/review/approval. The present gates stay false.

The actionable disposition is:

| Item | Binding requirement versus implementation choice | Permissible next resolution |
|---|---|---|
| Process-inspect defect | Actual selected-measurement contract defect | Correct narrow identity-file access and outcome distinction now; review new checkpoint. |
| T1 identity | Recovery requires honest provider provenance and adequate future binding; Q-44 does not prescribe a particular two-string scheme | Inspect available provider receipts and design sufficient future binding now. Preserve historical conflict. Do not silently select a label or require a paid rerun by default. |
| T2 Ubuntu authentication | Authenticated artifact provenance is required by the chosen supply strategy; SHA/TLS alone is insufficient | An already installed, reviewed verifier with independently authenticated key material may be used within permitted read-only scope. Absence on the checked PATH is not proof that every permitted avenue is unavailable. Installation remains outside scope. |
| T3 selected execution closure | Binding supply scope includes actually used provider/build/native dependencies; package age alone is insufficient | Complete public metadata/source/owner analysis now and inspect already retained trusted member receipts. Missing actual-byte correspondence cannot be populated by inference. New archive/member acquisition or provider execution requires separately scoped authority. |
| T4 Node compatibility | Exact acquired artifact must satisfy the parser/native qualification chosen by the source | Continue pinned build-recipe inspection now. Exact archive/member evidence still needs trusted existing receipts or separately authorized bounded content acquisition; source recipe alone does not establish actual tar bytes. |
| T5 action/runtime closure | Actual executing action/runtime provenance is required; manifest labels are insufficient | Complete pinned public source and lock/dependency audit now. Do not describe all action inspection as forbidden. Actual bundle/runtime/native correspondence remains a separate missing evidence item. |
| T6 PCRE2 | Binding security/age review; Q-47 permits a documented exception path, not an automatic upgrade or waiver | Inspect public caller, pattern-input and advisory sources now. Then record scoped applicability and, only if needed, a concrete Q-47 decision supported by the candidate artifact’s evidence. |
| T7 release binding | Exact approved C/W and no postapproval edits are binding; the digest mechanism is a source-design choice | Implement and independently review the admission-digest/source-hash chain now. Keep release authority external and present gates false. |

**Overall answers:**  
(a) Source correctness is **FAIL pending the process-inspect correction**, with the other incomplete gates honestly disclosed.  
(b) Technical readiness for exact-commit release preparation is **NO**. Ordinary creation of C/W or operator approval would not cure the missing evidence.  
(c) Finish all authorized source corrections and public-source qualification first. Only then identify the remaining exact evidence gap.

If trusted existing receipts cannot close the residual content gaps, the minimum concrete new scope would be **bounded read-only qualification of named, pinned Node/Ubuntu/action-runtime content**, including digest/signature verification and member/native comparison, without execution, installation, system changes or a paid runner. A verifier installation, if actually necessary after checking permitted existing options, would require its own explicit scope. No broad waiver, additional paid inventory run or paid refusal-only proposal follows from this review.

Primary-source rereads included the following. These are retrieval receipts, not execution evidence:

- Kernel Landlock documentation, retrieved 2026-11-05T15:54:20Z: [kernel userspace API](https://docs.kernel.org/userspace-api/landlock.html), 190,932 bytes, SHA256 `53138f46deaea001289f20983b7e7e2cf8faf5b7c6063fcbbfeb070a44dba5c0`.
- GitHub [runner pricing](https://docs.github.com/en/billing/reference/actions-runner-pricing), [billing/storage](https://docs.github.com/en/billing/concepts/product-billing/github-actions), and [cancellation](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-cancellation), retrieved 15:54:20Z; respective SHA256 values `37800c5a8a2db997f7643d8c164caeb0d709e1fe6db3960bc587c54259991122`, `b62f42929eb9d4482b51f18267f7a6dc519a9e935b1d22299634671f763b582c`, `848236837ad823e765c42fc96c967210fc42e7a1544a584dfaf00ab0abf764d1`.
- GitHub [workflow events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), retrieved 16:08:55Z, 1,076,040 bytes, SHA256 `4377c57ee1ecf26a17e8073c43c9e40d8540a999075dd139806051aeb32cf78d`.
- Node [release](https://nodejs.org/en/blog/release/v24.22.1), retrieved 15:58:25Z, SHA256 `7fcc0b20f3fc269194c26d31ab02837993220d8d5e28a574f4fbb3479c768d8c`; [checksums](https://nodejs.org/dist/v24.22.1/SHASUMS256.txt), retrieved 15:54:20Z, SHA256 `fdfbffc969c0f604beff0124d409b33a43b53f5c681d6220f80023e0d6df9dc4`.
- Exact Node [Makefile](https://raw.githubusercontent.com/nodejs/node/ce7aaf1cee78b8cf0ce17364260535c418d3ed26/Makefile) and [install source](https://raw.githubusercontent.com/nodejs/node/ce7aaf1cee78b8cf0ce17364260535c418d3ed26/tools/install.py), retrieved 16:01:48Z; respective SHA256 values `8d90c42e994f6f624f75a0a30104200e79ec3af773d21e8690ec18151662b2e4`, `84dd1a81d14a32fdc2436add4d5a8a30538a93a0dc62fa79920b0ff8d6419696`.
- Pinned checkout/upload action manifests and package/source files, and exact runner `d1eb12d4b115c301201de27d667284e1a80f2ab5` externals source, retrieved 15:54:20Z and 15:58:25Z. Checkout Git-manager SHA256 `39ba33fed160031cca20f6481fc25e65803cbf4c0a711ce9604ac0d139e3e7e0`; runner externals SHA256 `47799959381d07ec421b5804241d45f09cd9f8b7db6a54a8cc5ddb1dc45bac2d`.
- Ubuntu [user-namespace/AppArmor explanation](https://ubuntu.com/blog/ubuntu-23-10-restricted-unprivileged-user-namespaces), [bubblewrap changelog](https://changelogs.ubuntu.com/changelogs/pool/main/b/bubblewrap/bubblewrap_0.9.0-1ubuntu0.3/changelog), [PCRE2 changelog](https://changelogs.ubuntu.com/changelogs/pool/main/p/pcre2/pcre2_10.42-4ubuntu2.2/changelog), retrieved 15:54:20Z–15:54:21Z; SHA256 values `a520517b59bad47ba24790f698dffe0f25029cb65a566fe7072bdbbab5cfe282`, `af9fb84c101e6ee23140a932f7b77b3f24a5e6ac5fbfda11a69e55f63f423467`, `9222344b91ca3c841cef86e8d9edd4579ac616ab9779e4ef8a29dab50861ad8f`.
- [PCRE2 successor publication record](https://api.launchpad.net/1.0/ubuntu/+archive/primary/+binarypub/252977134), retrieved 15:58:25Z, SHA256 `df6a532b3bc64b0b839890eca1a1df9d9c69400a00f625143b10c2785adb02ad`.

Conduct: strictly read-only. I read governing contracts, the complete current packet, called source helpers/declarations, original sampled evidence, preserved artifacts and primary public source/metadata. I performed in-memory hashes/counts/JSON and Python AST inspection. I did not write files, inspect secrets/private corpus, import or execute the spike/oracles, acquire archives/binaries, install, compile, use Docker, launch agents, mutate Git, create branches, commit, push or run a workflow.

## Coordinator count qualification — 2026-11-05T16:26:03Z

The exact frozen v5 admission.json contains **23** sourceHashes entries, all independently rehashed against the frozen coordinator snapshot and matching. The reviewer’s section 9 count of 24 is an arithmetic/reporting error; the worker’s original 23-file label was correct. This does not alter the 137-file checkpoint, 11 frozen identities, confirmed process-inspect defect or non-admission disposition. The original reviewer response remains byte-exact in docs/planning/work/_coordinator/S1r1-v5-source-review-verbatim.md, SHA256 44771fcbd7523c80e19dc707557b4a366694562961493347d24804fb87f541ec. The new revision must recompute its own source count after changes.
