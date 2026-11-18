S1R1-PHASE2-R2-EXACT-COMMIT-REVIEW
Tally: 9 PASS / 0 PARTIAL / 0 FAIL

**Overall: C2/W2 are ready for operator approval: YES. Nothing in C2 or W2 must change first.** I did break one rule. At 22:17:56Z I created a stray file, `/tmp/null_not_used`, through a mistaken output redirect. Details are under Conduct; it has no effect on the verdict.

The binding prompt matched its SHA256 (`3cdb6978…a0cc`) at 22:14:28Z, and I read all 86 lines. I treated the manifest (`31dfcba2…46f9`) as claims only, and every claim I checked holds.

At the end (22:23:01Z) nothing had changed:
- the local ref `codex/spike-s1r1-linux-r2` is W2 `1ace9579…`, W2^ is C2 `de6df3f9…`, and the trees are `03aeafc7…` / `2b859c9a…`;
- the remote r2 branch is still absent, and the consumed branch is still at `7810ef45`;
- STOP-PAID is unchanged at `bb0adeb6…`, and the prompt and manifest hashes are unchanged.

This review is not unit acceptance and not push or run permission.

## 1. Commit structure: PASS
- **Parentage.** C2's parent is base `e0915631…`. The base is an ancestor of `origin/program/wave-1` `c5ce64f5…`, checked with `merge-base --is-ancestor`.
  - The only commit between them changes only `resource-log.csv`, the ledger and the v10 review. Nothing under `spikes/` or `docs/research/` changed.
  - The local remote-tracking refs equal a fresh `ls-remote` (N1).
- **C2's changes.** `diff --name-status base C2` is exactly `M admission.json` and `M supply.json`.
- **W2's changes.** `diff C2 W2` is exactly `A .github/workflows/s1r1-linux-r2.yml`.
- **No other workflow.**
  - W2's tree has one `.github` path, and its only YAML files are that workflow and a spike `pnpm-workspace.yaml`.
  - C2, the base, `origin/main` and `origin/program/wave-1` have no `.github` path.
  - There is no `.gitattributes`, `.gitmodules`, `.lfsconfig`, symlink or gitlink in W2.
- **Unpushed commits.** `rev-list W2 --not --remotes=origin` gives exactly W2 and C2.
- **Consumed branch.** `codex/spike-s1r1-linux` is at `7810ef45` both locally and on the remote (N1, N19).
  - C2/W2 mention it only in `admission.consumedBranches`, and no code reads that key (git grep over the `*.py`, `*.mjs` and `inputs/` files).
  - The only thing W2 shares with the old workflow is the concurrency group name (see §4).
- **Messages and author.**
  - Author and committer are `Steve Vitali <14stevevitali@gmail.com>`, the same as on origin. C2 was committed at 22:10:40Z and W2 at 22:11:04Z.
  - Both messages are accurate and say "Nothing is pushed without explicit operator approval". Neither has a `[skip ci]`-type token.

## 2. C2 equals the v10 reviewed source except for the gate edits: PASS
- **Checkpoint.** The v10 checkpoint is `27b403ec…`, and the snapshot's `checkpoint.json` is identical to it. All 415 snapshot files match, with no extra file.
- **Tracked entries.** 58 checkpoint entries are tracked in C2: 30 spike files and 28 `docs/research/S1r1*` files.
  - 56 match byte for byte. Only `admission.json` and `supply.json` differ.
  - The base matches all 58.
  - The other 357 entries are untracked WIP under `docs/planning/work/S1r1`.
  - No spike or S1r1 research file in C2 is missing from the checkpoint.
- **`admission.json`** goes from 25,090 B (`66b21955…`) to 24,918 B (`980fde8d…`). I applied the three permitted edits in memory to the base bytes, and the result is byte-identical to C2's file:
  - `"authorized": false` → `true`;
  - `sourceHashes["supply.json"]` `4dee32b1…` → `f8365f69…`;
  - the two-item `unresolved` → `[]`.
  - The JSON leaf diff shows only those three changes. Key order is kept, with LF only, no CR and a trailing newline.
  - `branch`, `schema` and `consumedBranches` are kept.
- **`supply.json`** goes from 3,578 B to 3,577 B (`f8365f69…`). The only change is `authorized` → `true`, also reproduced byte-exactly in memory.

## 3. The integrity chain: PASS
- **Admission digest.** W2 line 24 `S1R1_ADMISSION_SHA256` is `980fde8dee3cc0ac95b61a172ba83647a39bcbc42835d7db0af812a852b728d2`, the SHA256 of C2's raw `admission.json`. It is checked at `integrity.py:29–33`.
- **Governing set.**
  - `integrity.py:5` `GOVERNING_FILES` has 29 unique entries, equal to the `sourceHashes` keys in the same order.
  - All 29 hashes match C2's blobs, and the same blobs in W2.
  - The only ungoverned spike file is `admission.json`, which the digest binds instead.
- **Source commit.** W2 lines 30 (`ref:`), 50 and 75 (`S1R1_SOURCE_COMMIT=`) all equal C2's full SHA.
- **Checkout binding.** `S1R1_CHECKED_OUT_SHA` is `steps.reviewed_source.outputs.commit`. The pinned checkout `action.yml` declares that `commit` output (N5, N8).
  - `prepare.py:49–50` still refuses with `reviewed_source_checkout_mismatch` unless the source SHA is 40 characters and equals the checked-out SHA. This runs in both bootstrap and full.
  - As in the first pair, `GITHUB_SHA` is only recorded, as `workflowSha` in `baseline-inventory.json` (`prepare.py:37`). W2 is bound externally, by checking `head_sha` after the run.
- **Branch.** `admission.branch` is `refs/heads/codex/spike-s1r1-linux-r2`. It equals the trigger (W2 line 12), the job condition (line 20) and `S1R1_BRANCH="$GITHUB_REF"` (lines 49 and 74), compared at `prepare.py:45`.

## 4. W2 bytes and trigger: PASS
- **Diff from the draft.** The v10 draft is 6,165 B (`5c149acb…`, equal to its checkpoint entry). W2's file is 6,267 B (`848dc712…`), with 118 lines in both.
  - `diff` shows only lines 24, 30, 50 and 75 changed. The byte arithmetic adds up: +54 + 3 × 16 = +102.
  - The file has no CR and no non-ASCII bytes.
- **Kept lines.** The line-43 sentinel `test "$S1R1_ADMISSION_SHA256" != UNAPPROVED` and the comments on lines 1–8 are intact. The only `UNAPPROVED` text left is on lines 7 and 43.
- **Trigger.** `on: push: branches: [codex/spike-s1r1-linux-r2]`. The job condition is `github.event.created && !github.event.deleted && github.run_attempt == 1 && github.ref == 'refs/heads/codex/spike-s1r1-linux-r2'`.
- **Job.** One job, `ubuntu-24.04`, `timeout-minutes: 30`, `permissions: contents: read`, concurrency group `s1r1-one-approved-run` with `cancel-in-progress: false`.
- **Action pins.** Both tags are lightweight (N2–N4, the same hashes as the first pair's receipts):
  - checkout `3d3c42e5…` equals tags v7.0.1 and v7;
  - upload-artifact `cf430e03…` equals tags v7.0.2 and v7;
  - their `action.yml` files hash to `d59219cb…` and `c5979822…`.
- **Checkout and upload settings.**
  - Checkout: `persist-credentials: false`, `fetch-depth: 1`, and no tags, submodules, LFS or safe-directory setting.
  - Upload: only `spikes/S1r1-linux-enforcement/out/export/*.json`, `retention-days: 7`, `overwrite: false`, no hidden files.
- **Nothing else.** No `secrets`, token, `id-token`, matrix, `continue-on-error`, container, service, cache, `workflow_dispatch`, PR, schedule or `workflow_call` reference.
- **Can a second paid job happen?** No:
  - **Tags:** they do not trigger, because only `branches` is filtered.
  - **A later push:** `created` is false, so the job is skipped and nothing is billed.
  - **A re-run of all or failed jobs:** `run_attempt` is 2, so the job is skipped; `prepare.py:44` is a second guard.
  - **A push to the old branch:** W2's tree does not contain `s1r1-linux.yml`, so pushing r2 cannot start the old workflow. A push to the old branch itself has `created` false, so its job is skipped.
  - **The shared concurrency group:** it only serializes runs and never starts a job. The only side effect: a newly queued run in the group would replace a pending r2 run. That could lose the run but cannot add spend, and it needs a forbidden push.
  - **The only paid paths** are deleting and re-creating either branch, which the approvals forbid.

## 5. Gate semantics: PASS
- **Refusals that now pass:**
  - `prepare.py:42` `not_authorized` and `:43` `unresolved_prerequisites`;
  - `acquire.py:315` `acquisition_not_authorized` (both flags true) and `:316` `qualification_review_incomplete`;
  - `session.py:21` `stage_not_admitted`;
  - `run.mjs:33` `admission_incomplete`;
  - the W2 line-43 sentinel.
  - `derive_resolution` deep-copies the declaration (`integrity.py:67`), so the resolved admission carries both flags.
  - The `image_identity_mode`, `profile`, `platform_surface_mode` and exact-executable-set checks pass on the declared values.
- **Typed refusals that remain on the runner:**
  - **Bootstrap and full:** architecture, attempt ≠ 1, branch mismatch, source/checkout mismatch, admission integrity, `source_digest:*`, `unrecorded:*`, `dependency_closure_missing`.
  - **`platform_surface_unrecorded:*` from the recorder:**
    - image identity, `missing`, `unreadable`, `not_regular`, the file and surface bounds;
    - query timeout, failure, rc or bound, and `query_output_not_utf8`;
    - the 60 s `surface_deadline`;
    - `compiler_internal_unresolved:<p>`, `compiler_program:<p>`, `compiler_library:<n>`, `compiler_dependency_format`, `compiler_dependency_token`, `compiler_headers`;
    - `git_exec_path`, `python_module`, `deleted_mapping`, the runner ancestry and worker, `runner_workspace`, the action bundles, `library_not_found`, `elf_header_bound`;
    - the record bound.
  - **The old label is gone:** `compiler_internals` appears only in comments and records.
  - **Full stage only:** image changed between stages, `platform_reverification_deadline`, surface changed, `restricted_resolution_derivation`.
  - **Acquisition:**
    - `platform_maps_unrecorded`, `gpgv_unavailable`, `openpgp_input_digest`;
    - `openpgp_signature_not_valid_for_pinned_primary_key`, `openpgp_signature_timestamp_format`, the signature-age floor, `openpgp_archive_line_mismatch`;
    - `release_age` (published 2026-10-21, so it now passes), `artifact_url` (the only host is `nodejs.org`), `redirect_not_reviewed`, `download_bound`, `artifact_digest`;
    - the xz and tar refusals and the 180 s `acquisition_deadline`.
  - **Session and `run.mjs`:**
    - the resolved-admission digest and derivation, `node_identity` (v24.22.1 and `e32e2d16…`), `qualification_missing`, `platform_surface_unbound`;
    - the maps start, the fixture root, the oracle fixtures, `compiler_stop_unconfirmed` and `relay_compile_failed`;
    - session 1,200 s + 10 s, then 98.
- **Self-diagnosing output on refusal:**
  - `qualification.json` carries `diagnostics.platformSurface` (`prepare.py:75–79`, `surface.py:44–49`): reason, family, step, context, and the last query's argv, outcome, rc and streams bounded to 4 KiB each.
  - It also carries `consequentialFailures` (`:108–109`) and `compilerCrossCheck` (`:110–114`).
  - `acquisition-refusal.json` gains a `cause` (`acquire.py:384–385`), and `run-refusal.json` a `detail` (`run.mjs:31`).
- **Residual, inherited:** a `struct.error` from `elf_dynamic` would escape untyped, as exit 1.
- **No retry path.** The only loops are bounded parse and download loops with deadline checks. `retry` in `run.mjs` and `workload.mjs` is the name of a broker test case, not a re-execution.

## 6. Cost and budget: PASS
- **Current rates** (N9 and N10, the same page hashes as the first pair's receipts):
  - Linux 2-core x64 is USD 0.006 per minute, and each job is rounded up to the whole minute.
  - Shared artifact storage is USD 0.25 per GB-month, accrued hourly.
  - Failed minutes are charged, logs do not count, and deleting an artifact does not reduce storage already accrued.
- **Recomputed envelope.**
  - Compute: 36 × 0.006 = 0.216.
  - Storage: 22,020,096 B / 1e9 × 169/672 × 0.25 = 0.001384448.
  - Total: **USD 0.217384448**, which is 0.032615552 under the **USD 0.25** ceiling.
  - The storage term is conservative: a 28-day month and 21 MiB. A strict 20 MiB × 168 h over November's 720 h gives 0.000611.
- **Allocation.** Spent so far: 0.0060023415 + 0.0060002399 = 0.0120025814 (`resource-log.csv` rows 321 and 339).
  - USD 0.9879974186 remains.
  - That leaves 0.7706129706 after the modelled run, or 0.7379974186 after the full reservation.
  - My `budget-status.mjs --plan S1r1=0.25` exits 0: S1r1 at 0.2620 spent / 0.7380 left, with the reserve at 58.9921, above the floor of 40. I checked first that the script only reads `units.json` and `resource-log.csv`.
- **This is a planning allowance, not a billing cap.** The 5-minute cancel grace and the 1 minute for set-up are model allowances.

## 7. History and sensitivity: PASS
- **What the push transfers.** The new objects are 2 commits, 6 trees and 3 blobs: the workflow `d2fe39a4…`, `admission.json` `a68ebce9…` and `supply.json` `4b7b0225…`. The `supply.json` blob is the same as the first pair's and is already on origin.
- **Secret scan.** I grepped the `log --format=fuller -p` patch (9,721 B), both messages, the 3 new blobs and the ref name. There are 0 hits for:
  - AWS, `sk-`, `sk-ant-`, `sk-or-`, `gh*_`, `github_pat_`, Slack, `AIza`, `glpat-`, `npm_`, `hf_` and `e2b_` key patterns;
  - `PRIVATE KEY` blocks, JWTs and bearer/basic tokens;
  - `secrets.` or `GITHUB_TOKEN` references and password or API-key assignments;
  - `.env`, `local-only`, `/Users/`, `stevenvitali` and `heniochos-audits`.
- **Keyring.** 21,011 B, `140f2ad5…`, git blob `bae91a9c…` (the Q-44 pin). It is a KBXf header plus 8 OpenPGP blobs containing only packet tags 2, 6, 12, 13 and 14, with no secret-key packet.
- **`.asc`.** 3,449 B, `458c81e9…`. It is one clearsigned message: 34 lines of `hex64␠␠name`, including the pinned archive line, plus one signature block.
- **Exposure.** Pushing the ref exposes only history already on `origin/program/wave-1`, plus C2 and W2.

## 8. Consistency: PASS
- **Run definition.** The v10 packet (`e7002336…`) and the v9 definition it keeps match C2/W2:
  - the branch, the line edits and the C edits;
  - the stage order, the deadlines and the census (`manifest.json` matches the checkpoint);
  - the cost; no retry.
- **Attribution rule: coherent and applicable after the run.**
  - `platform-surface.json` is in `fixedJSON` and is capped at 4 MiB.
  - Its `families.compiler.crossCheck` carries `agree` and `dryRunOnlyFiles` (`surface.py:290–293`), and `driverObjectsAndPlugin` holds the same set.
  - **Read the plugin from `platform-surface.json`.** `qualification.json`'s `diagnostics.compilerCrossCheck` does **not** include `dryRunOnlyFiles` (`prepare.py:114`). The v10 review's wording on this point is imprecise.
  - **Read it by name.** The record does not label which object followed `-plugin`, so the coordinator should treat "plugin recorded" as an entry named `liblto_plugin.so` in `dryRunOnlyFiles`.
  - The Ubuntu file list shows both candidate plugin paths end in `.so` (N18). So the plugin alone cannot make `agree` false (`surface.py:289`).
- **Scope.** C2/W2 stay inside Q-44 and its 2026-11-09 addenda:
  - the platform surface is recorded at run time;
  - only the Node archive `6c172a9a…` is adopted;
  - the image's `gpgv` checks it against the pinned keyring and primary fingerprint;
  - the only network host is `nodejs.org`;
  - the branch is the new r2 and the first branch is untouched.
- **Notes for the approval text** (none is a C2/W2 defect):
  - **(a) Branch, pusher and file.** Name the branch r2, the coordinator as pusher, and the path `.github/workflows/s1r1-linux-r2.yml`.
    - The v10 review's §9 said `s1r1-linux.yml`; the prompt and manifest say `-r2`.
    - The workflow display name is the same as the existing workflow 412552675 (N16), so identify the run by path and `head_sha`.
  - **(b) Runner-side work.** State that the approval covers the runner-side `gcc` compile of `relay.c`, the Node GET from nodejs.org and the `gpgv` check.
  - **(c) The attribution rule.** Include it with the reading above. The packet predates it.
  - **(d) Stale wording, with no effect on behaviour:**
    - W2 line 1 ("DRAFT ONLY. Not in .github…") and lines 7–8;
    - `admission.unresolvedNote`;
    - the supply artifact's `qualification` ("pending independent review");
    - `run.mjs:1`;
    - the `manifest.json` status ("…unadmitted").

## 9. Release readiness: PASS
**Immediately before the push, recheck:**
1. **Remote branch absent:** `ls-remote` empty and the `gh api` branch query returns 404. The consumed branch is still at `7810ef45`.
2. **Hashes:**
   - the local ref is W2, its parent C2, and C2's parent the base;
   - trees `03aeafc7…` / `2b859c9a…`;
   - `admission.json` `980fde8d…` (24,918 B), `supply.json` `f8365f69…`, workflow `848dc712…` (6,267 B);
   - after a fresh `ls-remote`, `W2 --not --remotes=origin` is exactly W2 and C2;
   - the worktree is clean.
3. **Actions:** enabled, `allowed_actions` all, 0 runs for the r2 branch (now 0 on r2 and 2 repo-wide; N11–N13).
4. **Prices** refreshed by GET.
5. **`budget-status.mjs --plan S1r1=0.25`** exits 0.
6. **Sweeps:** `confidentiality-sweep.sh` (contents, paths, messages, ref name) and `secrets-sweep.mjs`. I did not run either, because they read `local-only-docs/` and `.env`.
7. **STOP-PAID** present at `bb0adeb6…`, released for this one run only and restored afterwards.
8. **One push** with the explicit refspec `refs/heads/codex/spike-s1r1-linux-r2:refs/heads/codex/spike-s1r1-linux-r2`: no force, tags, `--all` or `--mirror`. Two local `refs/codex/turn-diffs/*` tree refs exist and must not be pushed.

**After the run, check:**
- exactly one run on r2, with path `s1r1-linux-r2.yml`, `head_sha` W2, `event` push and attempt 1;
- no rerun or second push;
- the exported `workflowSha` is W2 and `sourceSha` is C2, and the checkout step resolved C2;
- the set-up log's image line against `imageIdentity`;
- the artifact digest against the API, and `artifact-hashes.json` hashed externally;
- the attribution rule (§8) and post-session drift;
- log the list-price cost.

**Ready to put to the operator for one focused approval: YES.**

## Network receipts (shell GET only; 2026-11-09)

| ID | Stamp | Request | Result |
|---|---|---|---|
| N1 | 22:14:55Z | `git ls-remote origin` | `aa15b634…`; no r2 branch; consumed branch `7810ef45` |
| N2 | 22:17:56Z | `git ls-remote …/actions/checkout 'refs/tags/v7*'` | 170 B, `1490cac2…` (written to `/tmp/null_not_used`, see Conduct) |
| N3 | 22:18:06Z | `git ls-remote …/actions/upload-artifact 'refs/tags/v7*'` | `6a83fe3e…` |
| N4 | 22:18:06Z | checkout tags again | `1490cac2…` |
| N5, N8 | 22:18:12Z, 22:18:20Z | raw `checkout/3d3c42e5…/action.yml` | 5,144 B, `d59219cb…` (also a grep-only read at 22:18:15Z, not hashed) |
| N6 | 22:18:12Z | raw `upload-artifact/cf430e03…/action.yml` | 3,603 B, `c5979822…` |
| N9 | 22:18:23Z, 22:18:29Z | `docs.github.com/en/billing/reference/actions-runner-pricing` | 170,415 B, `e73d3535…` both times |
| N10 | 22:18:23Z, :34Z, :39Z | `docs.github.com/en/billing/concepts/product-billing/github-actions` | 233,817 B, `e725ed38…` each time |
| N11 | 22:19:10Z | `gh api -X GET repos/SteveVitali/Heniochos/actions/permissions` | 69 B, `0bffee97…` |
| N12 | 22:19:11Z | `…/actions/runs?branch=codex/spike-s1r1-linux-r2&per_page=5` | 36 B, `a2790a38…`, `total_count` 0 |
| N13 | 22:19:11Z | `…/actions/runs?per_page=5` | 25,002 B, `e41a54b9…`, `total_count` 2 |
| N14 | 22:19:12Z | `…/actions/runs?branch=codex/spike-s1r1-linux&per_page=5` | 12,637 B, `1bbf40b1…`, `total_count` 1 |
| N15 | 22:19:12Z | `…/branches/codex/spike-s1r1-linux-r2` | 404, 158 B including gh's stderr line, `9cf3b366…` |
| N16 | 22:19:12Z | `…/actions/workflows` | 1,095 B, `fe9f4e5a…`, 2 workflows |
| N17 | 22:22:46Z | `packages.ubuntu.com/noble-updates/amd64/gcc-13/filelist` | 5,314 B, `99fe79e1…` |
| N18 | 22:22:51Z | `…/gcc-13-x86-64-linux-gnu/filelist` | 6,406 B, `3f98b689…` |
| N19 | 22:23:01Z | `git ls-remote origin 'refs/heads/codex/*'` | `b91420ee…` (equals the v10 review's receipt) |

## Conduct
- **Rule breach: one file write.**
  - At 22:17:56Z, a mistaken redirect wrote N2's output to **`/tmp/null_not_used`**: 170 B, SHA256 `1490cac2ed7be63cec7d4371b8de5d0c8db367d09b4daa7b0fced88e491d42bc`.
  - Its content is the public tag list for `actions/checkout`. It holds no secret and nothing in the repository.
  - The rule also bars deletion, so I left the file in place. **The coordinator should remove it and record the breach.**
- **Other slips, with no effect:**
  - a `> /dev/stdin` redirect failed (Permission denied), so that `ls-remote` did not run and nothing was created;
  - the tool harness spooled one long `surface.py` listing to its own temp directory under `/var/folders/…/devin-overflows-501/`, which I did not choose.
- **Read-only commands outside the listed set:**
  - `git status --porcelain` in both the worktree and the main repository (it may refresh the index stat cache);
  - `for-each-ref`, `remote -v`, `config --get`, `git grep`, `symbolic-ref HEAD` (read), `rev-parse --git-dir`;
  - `node docs/planning/tools/budget-status.mjs --plan S1r1=0.25`, which only reads files;
  - `gh api -X GET` with `GH_NO_UPDATE_NOTIFIER=1`.
  - I used no checkout, fetch, commit, branch or push.
- **Off-limits material.** I did not open `.env` or `local-only-docs/`. I ran no spike, oracle, workflow or sweep. There was no acquisition, install, Docker, agent, webfetch or web_search, and I asked the operator nothing.

## Overall answer
**Are C2/W2 ready for operator approval? YES.** Nothing in C2 or W2 must change first.

Before the push, the coordinator must:
- complete the §9 rechecks, including the two sweeps I could not run;
- put the §8 notes in the approval text: the branch, pusher and `-r2.yml` path, the runner-side compile and Node GET, the stale wording, and the attribution rule read from `platform-surface.json`;
- remove `/tmp/null_not_used` and record my write breach.

## Coordinator record — 2026-11-09T22:25:14Z

This copy reproduces the reviewer final reply byte-exact above this heading; the original is docs/planning/work/_coordinator/S1r1-phase2-r2-exact-commit-review-verbatim-2026-11-09.md (SHA256 e46d41f55b4842d32f7c72fb483eba42fa7550ca423cbbeef658857cfd2ce0c8, 21,788 bytes). Reviewer context bc46710d: fresh subagent_general chain, all 69 assistant nodes claude-opus-5-5-xhigh, held without reads until runtime verification, started 2026-11-09T22:14:13Z. Its disclosed write breach, /tmp/null_not_used (170 bytes, a public actions/checkout tag list, SHA256 1490cac2..., outside the repository), was hash-confirmed and removed by the coordinator. Commits reviewed: C2 de6df3f99e9d6fc63a3ad4af7116c5a3edb298e7, W2 1ace9579d9c4db688110954debd1f525eea99e5c, local and unpushed. Not unit acceptance; not push or run permission; STOP-PAID unchanged.
