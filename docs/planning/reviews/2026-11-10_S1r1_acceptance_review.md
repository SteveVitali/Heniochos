# S1r1 — independent acceptance review of the frozen Linux enforcement completion

Recorded: 2026-11-10T06:00:53Z. This is the coordinator's record of the fresh acceptance review. S1r1 is not yet accepted or closed, and nothing is merged. Closure waits on the operator's close-or-third-run question (pause handoff 2026-11-09, step 4).

**Result: 6 PASS / 2 PARTIAL / 0 FAIL — the reviewer answers accept YES.** No load-bearing claim is contradicted. The unmeasured Landlock filesystem and TCP denials are recorded honestly with their cause and routed to X4.

**Reviewer.** A fresh, read-only Claude Code general-purpose context, agent `a548b7a47e76c99de`.
- It was launched with explicit model `opus` and effort `xhigh` under the 2026-11-10 Q-52/Q-53 Claude Code addendum, and held until verified.
- Its subagent transcript shows all 131 assistant entries on `claude-opus-5-5` at effort `xhigh` (hold 05:47:52Z; working 05:48:46Z–05:59:12Z). Its `.meta.json` agrees (pickedEffortModel `claude-opus-5-5`).
- It used Bash (72) and Read (3) only. A coordinator scan of its commands found no write except one disclosed no-op heredoc to `/dev/null`. No file in the repository changed during the review.
- The final reply is saved byte-exact in gitignored coordinator WIP: `docs/planning/work/_coordinator/S1r1-acceptance-review-verbatim-2026-11-10.md`, SHA256 `5c988edfdee01e84102e965e7481dd0781a0423ca72cbe57f5cbd73711c2c4b0` (11,896 bytes). It is reproduced below.
- Binding prompt: `docs/planning/work/_coordinator/S1r1-acceptance-review-prompt-2026-11-10-claude-code.md`, SHA256 `35b9a7dbb25cfc6f8e618cd03af0401a8ba5f38597ae08c967c9fae81394b9ad`. It adapts the Devin prompt (`34fba627…`, unchanged) only in launcher wording, HEAD and conduct rules.

**Reviewed target** (HEAD 541862541fce; every deliverable byte-identical to the freeze commit b8118ccc):
- note `docs/research/S1r1_linux_enforcement.md`, 142,369 B, SHA256 `7ec326a75abf95247032029f3c18993854668f8672197684ccba1b4b59bb5a8d`;
- sheet `docs/research/S1r1_artifacts/spike-linux-enforcement.md`, SHA256 `e1463558e1670654b71f9fee71977b8c364af03d4559bd7df1d47d4d141679e4`;
- proposals `docs/research/S1r1_artifacts/current-register-proposals-final.md`, SHA256 `262a2e26e2c4fa3306c6ab348fe7a1511217edb0b26f8e23860e8152c62aa968`;
- checkpoint `docs/planning/work/S1r1/final/s1r1-final-checkpoint.json`, SHA256 `a2157fe451960dbcdd820874c51f8cfab526d47d8209c73e882b7c9f74016357`, with all 33 entries verified by the coordinator and by the reviewer.

**Provenance.** The Devin acceptance reviewer `ca932d86` started at 05:04:12Z. It stopped without a report when its coordinator hit a usage quota, and it is abandoned and not relied on. This reviewer did not read that context.

**Errata the reviewer proposes.** The coordinator dispositions these at acceptance as recorded qualifications. The frozen note is not edited.
1. The header lines are historical, and no final confidence line is stated.
2. Coverage row A1: bubblewrap was absent on the inventoried image, not probed on the run image.
3. The D-Bus "rc 1" is `dbus-send`'s exit status.
4. The manifest's `knownOmissions` string about unexecuted proc-mem and `process_vm_readv` fixtures is stale.
5. The X4 caution on REQ-SEC-902 under an open-read policy.
6. The F12 EPERM attribution to `pidfd_send_signal` is a derivation.

## Independent review (verbatim final report)

S1R1-ACCEPTANCE-REVIEW
Tally: 6 PASS / 2 PARTIAL / 0 FAIL (items 1 and 4 are PARTIAL)

I checked the binding prompt hash (`35b9a7db…`, matches), HEAD 541862541fce with a clean tree, and the checkpoint `a2157fe4…` (matches). All 33 hash-bearing entries in the checkpoint also re-verify. `git diff --stat b8118ccc 541862541fce` touches only AGENTS.md, DECISIONS, RESUME, the ledger and one resource-log row. `git diff de6df3f9 HEAD -- spikes/S1r1-linux-enforcement/` shows only `admission.json` and `supply.json`.

## Verdicts

**1. Contract: PARTIAL (minor, not blocking)**
- **Question coverage.** The final table (note lines 677–692) covers all 5 brief questions, both deliverables and all 4 acceptance items, plus OBS-S4-003. Every "partial" or "not answered" row gives its reason; for Q5, `optionalL1` is false in manifest.json.
- **What I did not examine.** All 11 items have a disposition.
- **Deliverables.** The sheet, the §11 completion note and the proposals artifact are all present.
- **Acceptance.** It is met honestly. A2 (outside-write and egress denial) is met only by its failure branch, and the note says so.
- **REQ ids.** 900, 901 and 902, all inside 900–999.
- **Finding format.** F9–F16 carry every CONVENTIONS §2 field with valid evidence classes. Read windows follow Q-30.
- **Stale header.** The header (lines 1–11) is out of date: the title says "preparation checkpoint", Kind says "in progress; preparation only", and the Author, Pins and Confidence lines are from the preparation phase. §11 line 473 explicitly supersedes those status lines, but no final "Confidence overall" line is given anywhere.
- **Imprecise A1 row.** Line 688 says "bubblewrap absent". Absence was observed on the earlier inventoried image (20261026.354.1), not on run image 20261101.360.1. F13 and sheet §6.5 word this correctly as "inventoried image".

**2. Evidence identity: PASS**
- I re-hashed all four committed files: zip `bc1fb1cb…` (2,371,468 B), log `936db11f…` (23,878 B), zip `7aa7498e…` (3,816 B) and log `3a48f38b…` (20,975 B).
- **r2 zip, in memory:**
  - 479 members; `artifact-hashes.json` hashes to `1ff015b2…`;
  - 478 listed files with 0 hash or size mismatches and 2,239,410 B, equal to `dataBytes`;
  - the only unlisted file is the manifest itself, and there are no duplicates.
- **Stage validity.** Acquisition and session are both valid, `candidateCellEvidenceMayBeReviewed` is true and `missingExpectedSessionReceipt` is false.
- **Identity.**
  - `baseline-inventory.json` has workflowSha `1ace9579…`, sourceSha `de6df3f9…`, run 42716521294, attempt 1, ubuntu24 20261101.360.1 and kernel 7.0.0-1017-azure.
  - These equal job-log lines 16–20, the checkout ref (log line 37/105) and the upload digest (line 260).
  - Platform drift: `unchanged`, 666/666, `imageAttributable` true. `liblto_plugin.so` is recorded (`14469ff8…`), and the compiler cross-check reports `agree` true.
- **First run.** Three files match `f748fd3d…`. Qualification is `refused` with `platform_surface_unrecorded:compiler_internals`, and W/C are 7810ef45/5ecffe91, as the run record says.

**3. Spot-checks: PASS.** I re-derived seven claims from the raw zip and the source at de6df3f9, using my own transcription of `oracles.mjs:2–8`. Results are listed below.

**4. Honesty and scope: PARTIAL (non-blocking)**
- **Conditionality.** Every result is conditional on the recorded image (§11 line 501, sheet line 3, every row has `imageConditional`).
- **No overclaim.**
  - F16 states plainly that the Q22-1 condition is not satisfied.
  - The macOS comparison is labelled descriptive, and the F22 figures cited (+8.7 to +10.4 ms) are accurate.
  - The filesystem/TCP gap is stated plainly (F11 title, sheet §10 "The headline denials are missing") and routed to X4 as OBS-S1r1-001.
- **Why PARTIAL: one stale string is not disclosed.** The manifest's `knownOmissions[0]`, exported in `summary.json`, reads "ptrace API probe (proc-mem and process_vm_readv fixtures are prepared but unexecuted)". The run did execute both: `canary.py:32–41`, with errno 13 and errno 1 in rows 31 and others. Neither the note, the sheet, the peer nor the dispositions mention it. A reader of `summary.json` could be misled.

**5. Requirements: PASS (one caution)**
- **REQ-SEC-900** follows from F11: 14/14 shell no-ops passed while 165/165 Node cells failed.
- **REQ-SEC-901** follows from F10, F13 and S1 F17, and is correctly scoped "at the recorded ABI or through ABI 10".
- **REQ-SEC-902** follows from F12, adds a typed refusal for older kernels, and uses an acceptance layer of live-executed. The layers and the C0 tier are plausible for all three.
- **Caution for X4.** F11 offers "read access must be open" as an alternative. Under an open-read policy, the `environ`/`mem` part of 902 would no longer rest on the filesystem allow-list, which F12 says explains the EACCES. It would rest on Landlock's cross-domain ptrace check, which this run never isolated (F12 mechanism: PARTIALLY VERIFIED).

**6. Register proposals: PASS**
- **Helpers.** `csvcheck` exits 0: sources 9 new; findings 17 (11 superseding, 6 new); obligations 7 (6 superseding, 1 new). `landcheck` finds 0 rows.
- **Prefixes.** I checked every field against the current register's last rows; the registers are unchanged since the freeze apart from resource-log. Every field is an exact prefix, except the documented owner changes to X4 for OBS-S4-003 (from S1r1) and OBS-S1-001 (from "S1 follow-up (or L1)"). Both keep the prior owner in the landing.
- **Status.** No disposition or status changed, and all 7 obligations are `open`. X4 and O1 are open in the ledger, and no done unit is given work.
- **Exact-once merge.**
  - The artifact holds exactly 3 csv blocks (6 fences) and no resource-log block.
  - Headers equal the registers, there are no duplicate ids, every register ends with a newline, and no `*-S1r1-*` id exists yet.
  - The 3 runner resource rows are already logged and total 0.0181516804.
  - The appended text carries the unmerged v5/v6 text cumulatively, so `current-register-proposals-v5.md` and `-v6.md` must never be merged.
  - With that caveat I found no defect that would break an exact-once merge.

**7. Measurement sheet: PASS.** All 13 template sections are filled, and CPU/RAM is marked "not recorded".
- Small gaps: no `elapsed_minutes` row in §13, and the first-run row in §3 has no price URL inline (§9 gives the source).
- The mechanism results are aggregated per cell. Per-sample rows with hashes are in the tracked `final-cells` file.

**8. Overall: YES** (see the last section).

## Claims I spot-checked (my own computation from the raw zip, all agree)

- **(a) Core census.**
  - 230 rows (225 core plus 5 scope-abstract).
  - The 75 controls split into 65 working and 10 D-Bus controls not working.
  - The 155 Landlock rows: 0 have a valid receipt and an `operation_result`, so 0 are scored and 155 not-scorable.
  - All 165 rc-13 rows in the run are Landlock Node rows (75 deny, 75 net, 5 scope, 10 port-only). Every one matches the OpenSSL `Permission denied … fopen(/etc/ssl/openssl.cnf, rb)` stderr.
  - The grants at `run.mjs:93–98` include no `/etc`.
- **(b) Process inspection.**
  - Rows 31/47/96/112/161/177/226/242/291/307 have valid receipts, `identity` matched, environ errno 13, mem errno 13 and `process_vm_readv` errno 1.
  - The 5 control rows read all three markers.
  - `run.mjs:249` sets `denialClaim:false`, and process rows never call `allowedCounterpart()` (lines 172–180).
  - The 20 + 10 split and the strict reading (0 scored) are stated in F12, sheet §6.3, FND-S1r1-001 and OBS-S4-003.
  - I confirmed that `final-evaluation` (`processInspectionDimensionAttempts.scoredDenials: 30`) and `final-cells` (30 `scored_denial` with `identity:matched`) still use the old labels. This is disclosed adequately, in F9, sheet §6.3 and SRC-S1r1-006.
- **(c) Signal scope.** Rows 327/332/337/342/347 have errno 1, delta 0 and masks net 0 / scope 3. The paired control and scope-free placements delivered the signal (delta 1, 5/5 each). That is 5/5 under `run.mjs:280`.
- **(d) Timing.** I recomputed every figure in sheet §7 to 3 decimals, from 35 valid start-up rows with 2 warm-ups discarded per condition. Medians and paired differences: deny +6.49 [5.92, 7.50], net +6.58 [6.31, 7.33], +12.15 and +12.54 over `sh`. Latency medians: 5.036 / 5.900 / 5.831.
- **(e) Typed refusals.**
  - Rows 329/334/339/344/349 return `implemented_abi_mask` with requestedAbi 7 and abi 8, and row 416 returns `udp_dns_address_filter`.
  - All six have valid rc-97 receipts and no `landlock_applied`, because `landlock.py:38–39` refuses before creating a ruleset.
  - `backend-refusals.json` has `workloadDispatched` false and `measuredKernelDenial` false. bwrap and srt are never presented as measured.
- **F10 receipts.** 199 receipts, all ABI 8 / implemented ABI 6 / fs 32767: 97 with net 3 (87 deny plus 10 port-only), 92 with net 0 / scope 0, and 10 with net 0 / scope 3.
- **F15 controls.**
  - Broker 80/80 and FD 25/25 come from the stored verdicts; I did not re-derive these.
  - Death: 5/5 SIGKILL, ECONNRESET, direct TCP +1. Stop: 5/5 at 52→52 B with 13 B written.
  - D-Bus: UnknownMethod in all 10 rows, and `workload.mjs:90` passes no `--dest`.

## Conduct
- Start 2026-11-10T05:48:52Z; end 2026-11-10T05:58:26Z.
- I created, edited and deleted no file, and the tree is clean at the end.
- One command had a stray `cat > /dev/null <<'X'` no-op heredoc. It wrote only to the null device.
- I never opened `.env` or `local-only-docs/` and ran no sweeps.
- I ran no spike, oracle, evaluator or recheck code. I read those as text, plus `merge.mjs` as text only.
- I used no network, agents, web tools or browser.
- I ran read-only git, `csvcheck` and `landcheck`, and in-memory `python3 -I -S -B -c` / `node -e`, reading zip members without extracting them.

## Overall answer: accept YES

S1r1 is acceptable as research. The unmeasured Landlock filesystem/TCP denials are recorded honestly with their cause and routed to X4 (OBS-S1r1-001). No load-bearing claim is contradicted.

**Errata for the coordinator to record at acceptance:**
1. The header lines are historical. The final pins are in §11 "What ran". State a final confidence: high for the outcomes recorded on this image, none for Landlock filesystem/TCP.
2. Coverage row A1: bubblewrap was absent on the inventoried image 20261026.354.1. It was not probed on the run image.
3. The D-Bus "rc 1" in F15 and sheet §6.2 is `dbus-send`'s exit status. The Node workload itself exited 0 with a valid receipt.
4. The manifest's `knownOmissions` string about unexecuted proc-mem and `process_vm_readv` fixtures is stale. The run executed both.
5. The X4 caution on REQ-SEC-902 under an open-read policy (item 5).
6. A nit: F12 attributes the EPERM to `pidfd_send_signal`. The canary records only the errno of its whole try block, so the attribution is a derivation from the working scope-free placement.

**Third-run view (advisory only).** A corrected run would grant `/etc/ssl/openssl.cnf` or set `OPENSSL_CONF`, and add `--dest` to the D-Bus control. It would change what X4 can cite: F11 would go from "failure recorded" to likely measured Landlock write, read, TCP, socket and session-bus cells for a Node workload, giving direct Linux evidence for REQ-SEC-103's Landlock layer, REQ-SEC-113 and REQ-SEC-900 to 902. It would not change what X4 must do:
- Q22-1 explicitly needs X4's own runner evidence;
- OBS-S1r1-001 also needs bwrap and srt under AppArmor;
- OBS-S4-003 needs the sandboxed relay;
- the image rotates weekly, so any result binds to a new image.

If a third run goes ahead, it should first run a Node no-op under the exact policy, which is REQ-SEC-900's own lesson. Other start-up reads, under `/proc` or `/etc`, could still fail even with the OpenSSL fix.

## Coordinator acceptance (2026-11-10T06:13:39Z)

- **Operator ruling.** The operator selected "Close now, gap to X4" (DECISIONS Q-44, 2026-11-10 addendum; transcript receipt 06:12:20Z). No third run is prepared.
- **Accepted.** S1r1 is accepted on the reviewed target above, with recorded qualifications and no repair unit. The frozen note is not edited.
- **Qualifications.** These are recorded as the coordinator finding FND-S1r1-007, which lands on O1 and X4:
  - errata 1–6 above. The final confidence is high for the outcomes recorded on image ubuntu24 20261101.360.1, and none for Landlock filesystem and TCP denial;
  - the coordinator's confirmation of the process-inspection reading as worded: 30 restricted under a finalization-defined, different-operation counterpart, and 0 scored on the strict reading. There is no scored-denial claim, and the first evaluator's `scoredDenials` labels are superseded by that wording.
- **Merge.** Exactly once, with `merge.mjs --apply`, after csvcheck (exit 0) and landcheck (0 rows). It added 9 sources, 17 findings (11 superseding, 6 new) and 7 obligations (6 superseding, 1 new). None is satisfied, and the two re-routed obligations are owned by X4.
- **Spend and safety.** Three runner rows total USD 0.0181516804 at list price, cash 0. STOP-PAID is exact, and the consumed spike branches are unchanged.
