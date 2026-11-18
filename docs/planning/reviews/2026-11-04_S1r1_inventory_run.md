# Runner-only Linux completion — phase-1 inventory run record

Recorded: 2026-11-04T09:02:12Z by the coordinator. This record is **not an acceptance**. S1r1 stays in progress, and phase 2 (measurement) needs a separate reviewed proposal and a separate operator approval.

## Authority

The operator approved exactly one inventory run on 2026-11-04 (receipt clock 08:55:30Z). The ruling is recorded in DECISIONS as the Q-44 addendum of 2026-11-04, and the packet it approved is the one prepared on 2026-11-02 (independent exact-commit review 9 PASS / 0 PARTIAL / 0 FAIL). The coordinator re-ran every pre-push check:
- the remote branch was absent at 08:59:11Z;
- C, W and the two file hashes matched the reviewed manifest, the worktree was clean, and the tree held only the one workflow;
- Actions were enabled with 0 prior runs;
- list pricing was unchanged at USD 0.006 per minute for Linux 2-core x64, rounded up per job (official runner-pricing page fetched 08:58:29Z);
- the budget preflight with `--plan S1r1=0.10` exited 0;
- the two unpushed commits' patches, messages and ref name had 0 term matches;
- the worktree secrets sweep found 0 hits.

STOP-PAID was released for this run only at 08:59:11Z and restored at 09:00:44Z.

## Run

| Item | Value |
|---|---|
| Branch / W / C | `codex/spike-s1r1-inventory` / `eefb7dfb76ec61c06759ef8f2c7752bf5eb5e9cd` / `be5caae64037bbefdda68ce3fc298c7a1d927502` |
| Pushed / run created | 2026-11-04T08:59:13Z / 08:59:18Z |
| Job | run 41803735747, attempt 1, 08:59:22Z–08:59:36Z; conclusion `failure` (the inventory step exited 97) |
| Artifact | `s1r1-inventory-41803735747-attempt-1`, 39,988 bytes, digest `sha256:58263eeebd4df2e16856be19d1c33349f4dba4535cf558ca99fa9e872459b760`, expires 2026-11-11T08:59:31Z |
| Retained files | `inventory.json` (39,380 bytes; SHA256 `3eaac7db82def11f05d6b855fa8394c8ae7b623560b87ed183fa51b93aaf1b03`; it matches `inventory-hash.json`) and `inventory-incomplete.json` |
| Retry | none; no second run was triggered |

**What exit 97 means here.** The script ran to completion. Its summary line reports 15 files, 25 libraries, 48 commands, 0 adopted artifacts and 0 probes. It then persisted a typed incomplete inventory (`metadata_command_incomplete`), with the partial facts retained. There are two causes:
1. `dpkg-query` returned 1 because **bubblewrap, socat and ripgrep are not installed** on the image, and `/usr/bin/bwrap`, `socat` and `rg` are absent.
2. `ldd` returned 1 ("not a dynamic executable") on 9 static objects and linker scripts. That is expected tool behaviour, but the script's strict rule counts it as incomplete.

## Observed provider identity (inventory facts, not qualification)

- **Image:** `20261026.354.1` (ubuntu24), Ubuntu 24.04.5 LTS. This matches the preparation's expected image lead.
- **Kernel and process:** `7.0.0-1017-azure`, x86_64. The job ran as uid/gid 1001 with effective capabilities 0, NoNewPrivs 0 and Seccomp 0.
- **Kernel settings:**
  - LSM list: `lockdown,capability,landlock,yama,apparmor,ima,evm`;
  - `unprivileged_userns_clone=1`, but `apparmor_restrict_unprivileged_userns=1`;
  - `max_user_namespaces=28076`;
  - Yama `ptrace_scope=1`.
- **Package trees:** all six header and compiler package trees are complete, with installed-manifest digests recorded.

**Bearing for phase 2 (to be reviewed, not concluded here).** Landlock is present in the LSM list. However, the Ubuntu AppArmor restriction on unprivileged user namespaces is on, and bubblewrap is not preinstalled. Any phase-2 design that needs bwrap therefore needs either a reviewed package-acquisition transaction or a design that does not use it. That is precisely why the plan made phase 2 a separate approval.

## Cost

The timing API reports 0 billable ms (included minutes) and a run duration of 19,000 ms. Under the Q-26 list-price rule, the logged cost is 1 rounded minute × USD 0.006, plus the artifact at USD 0.25 per GB-month for 7 days: **USD 0.0060023415 estimate** (cash 0). This is within the USD 0.10 planning allowance and the USD 1 unit allocation. The recorded program subtotal is now USD 0.7044183637 of 150, and the reserve remains USD 58.9920819778 above the 40 floor.

## Not authorized and not done

No rerun or retry, no branch deletion or recreation, no package acquisition, compilation or sandbox probe, and no phase-2 workflow. The throwaway remote branch stays in place and never merges. The raw log and artifact copies are kept in the gitignored S1r1 WIP, and the coordinator run record is `work/_coordinator/S1r1-inventory-run-record.json`.

## Addendum 2026-11-05 — conflicting provider image identities

Recorded: 2026-11-05T15:17:00Z. Source re-reading during the preparation recovery found a discrepancy in the preserved evidence. This qualifies the single image-version statement in Observed provider identity above; original evidence remains unchanged.

- The setup log, `work/S1r1/inventory-run-41803735747/run.log` lines 18–20, reports image version **20261025.353.1** and the runner-images release **ubuntu24/20261025.353**. Log SHA256 remains `056a795ed2aba55146c064b3c4850f6b797091143651df29562de26c57e982e0`.
- The retained `artifact/inventory.json` reports `identity.S1R1_IMAGE_VERSION` **20261026.354.1**. Its SHA256 remains `3eaac7db82def11f05d6b855fa8394c8ae7b623560b87ed183fa51b93aaf1b03`.
- Independently reread at exact W `eefb7dfb76ec61c06759ef8f2c7752bf5eb5e9cd`, workflow line 42 passes the runner's `ImageVersion` environment value. At exact C `be5caae64037bbefdda68ce3fc298c7a1d927502`, inventory source line 88 copies that environment value. Neither location hardcodes the captured image version. The two observations therefore conflict; matching the preparation's expected lead does not resolve their provenance.

**Consequence.** Exact provider image identity is unresolved. Preserve both observations, qualify individual component evidence separately, and do not claim either image has been authenticated or admitted. This addendum authorizes no rerun or phase-2 execution and does not satisfy any observation. The worker and its independent read-only supply peer found the conflict; the coordinator independently checked the hashes, exact-commit source and quoted log lines before recording it.

**Compiler coverage qualification** (recorded 2026-11-05T15:22:36Z). A further independent source and artifact read shows that the six package-tree `complete` labels are relative only to the inventory selector. `gcc-13` and `cpp-13` each selected **zero files**. The gcc lookup commands returned `/usr/libexec/gcc/x86_64-linux-gnu/13/cc1` and `collect2`, but inventory.py lines 101–103 excluded `/usr/libexec/`; the package selector at lines 125–127 also excludes that prefix. Those executables and their dynamic-library closure were not hashed. The earlier six-tree statement therefore does not establish complete compiler/header/toolchain provenance. The inventory source remains frozen; no rerun is authorized, and phase-2 preparation retains this missing evidence explicitly.
