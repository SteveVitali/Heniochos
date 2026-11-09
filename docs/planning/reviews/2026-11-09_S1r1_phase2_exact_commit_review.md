S1R1-PHASE2-EXACT-COMMIT-REVIEW
Tally: 9 PASS / 0 PARTIAL / 0 FAIL

The binding prompt matched its SHA256 (`331b2a4f…7cea`) at 2026-11-09T20:24:54Z, and I read all 79 lines. The manifest is `S1r1-phase2-exact-commits.json` (now `b21450f9…`), and I treated it as claims only. Every claim I checked holds.

At the end (20:34:30Z) the state was unchanged:
- local `refs/heads/codex/spike-s1r1-linux` = W `7810ef45…`, W^ = C `5ecffe91…`, trees `0b5a243a…` / `e7a46a98…`;
- the remote branch is still absent;
- STOP-PAID is present at `bb0adeb6…`.

This is not unit acceptance and not push or run permission.

## 1. Commit structure: PASS
- **Parentage.** C's parent is the base `9c6e8d3eda1accea669571227af52ef44f6a2cfd`. The base is an ancestor of `origin/program/wave-1` `af83dc24…` (`merge-base --is-ancestor`). The local remote refs equal a fresh `ls-remote` (receipt N1).
- **C's changes.** `git diff --name-status base C` shows exactly `M admission.json` and `M supply.json`.
- **W's changes.** W's parent is C, and `diff C W` is exactly `A .github/workflows/s1r1-linux.yml`.
- **No other workflow.** W's tree has one `.github` path, that file. There is no `.github` in C or the base. There is also no `.gitattributes`, `.gitmodules`, `.lfsconfig` or symlink in C.
- **Unpushed commits.** `rev-list W --not --remotes=origin` gives exactly W and C.
- **Messages and author.**
  - The author and committer are `Steve Vitali <14stevevitali@gmail.com>`, the same identity as the base commits already on origin. C was committed at 20:20:32Z and W at 20:20:50Z.
  - Both messages describe the commits accurately and say "Nothing is pushed without explicit operator approval". Neither contains a `[skip ci]`-type token, so the push will trigger the workflow.
  - Nothing in them is sensitive or misleading.

## 2. C equals the reviewed source except for the gate edits: PASS
- **Checkpoint.** The frozen v9 checkpoint is `21f0ab17…`, and the snapshot's `checkpoint.json` is identical. All 369 snapshot files match it.
- **Tracked entries.** All 57 tracked checkpoint entries are in C: 30 spike files and 27 `docs/research/S1r1*` files, including the note (99,170 B, `e57c7593…`). 55 match byte for byte; only `admission.json` and `supply.json` differ.
- **Untracked entries.** The other 312 entries are untracked WIP under `docs/planning/work/`.
- **Nothing extra.** No spike file in C is missing from the checkpoint. The base matches all 57 entries.
- **`admission.json`** goes from 24,806 B (`2ffd54f9…`) to 24,634 B (`15c689bb…`). The line diff has exactly three hunks, with key order kept, a trailing LF and no CR:
  - line 3: `"authorized": false` → `true`;
  - line 389: `"supply.json": "4dee32b1…"` → `"f8365f69…"`;
  - lines 392–395: the two release items → `"unresolved": [],`.
- **`supply.json`** goes from 3,578 B to 3,577 B (`f8365f69…`), with one hunk: line 3, `"authorized": false` → `true`.
- **Supply hash.** `admission.sourceHashes["supply.json"]` equals SHA256 of C's `supply.json`.

## 3. The integrity chain: PASS (with one clarification about `GITHUB_SHA`)
- **Admission digest.** W line 23 `S1R1_ADMISSION_SHA256` = `15c689bb048e6ac08d3078807f4536265c57fce7e9f6a96ac66788b39796b007` = SHA256 of C's `admission.json`. This is checked against the raw bytes at `integrity.py:29–33`.
- **Governing set.**
  - `integrity.py:5` `GOVERNING_FILES` has 29 unique entries. It equals the `sourceHashes` key set, in the same order.
  - All 29 hashes match C's blobs, and they also match in W's tree.
  - The only spike file not governed is `admission.json`, which the digest binds instead. The check is at `integrity.py:37,40`.
- **Source commit.** W lines 29 (`ref:`), 49 and 74 (`S1R1_SOURCE_COMMIT=`) all equal C's full SHA.
- **How `prepare.py` binds the three identities:**
  - `S1R1_SOURCE_COMMIT` is the literal C in W. `S1R1_CHECKED_OUT_SHA` is `steps.reviewed_source.outputs.commit` (W line 40), the SHA that checkout actually checked out. The pinned `action.yml` declares that `commit` output (receipt N11).
  - `prepare.py:49–50` refuses with `reviewed_source_checkout_mismatch` (exit 97) unless the source commit is 40 characters long and equals the checked-out SHA. This runs in both the bootstrap and full stages.
  - Under `-euo pipefail` the step fails, so acquisition, full and session (which have no `if: always()`) are skipped.
  - **Clarification:** `GITHUB_SHA` (passed as `S1R1_COMMIT`, W line 48) is only recorded, as `workflowSha` in `baseline-inventory.json` (`prepare.py:37`), and that file is exported (manifest `fixedJSON`). It is never compared, and it cannot usefully be:
    - by design it is W, not C;
    - W cannot embed its own SHA;
    - a different workflow commit would control its own environment anyway.
  - So the chain refuses if the source commit and the checked-out SHA differ. It does not refuse on a `GITHUB_SHA` difference. What binds W is external: pushing exactly W, then checking after the run that `head_sha` and the exported `workflowSha` both equal W. The admission's own `commitBinding` says "both recorded", which is accurate.
  - The bytes that actually run are still fully bound by content: W's digest → C's `admission.json` → 29 hashes.
- **C is fetchable by SHA.** C is W's parent on the single pushed ref. The same checkout pin fetched a parent SHA successfully in the inventory precedent run 41803735747 (step 2 succeeded, receipt N13).

## 4. W workflow bytes: PASS
- **Diff from the draft.** The v9 draft is 6,031 B (`8cb96e1e…`, equal to the checkpoint entry). W's file is 6,133 B (`f3ab2d7d…`), with 118 lines in both. Only lines 23, 29, 49 and 74 differ, each with exactly the stated replacement. The byte arithmetic adds up: +54 + 3 × 16 = +102.
- **Kept lines.** The line-6 comment and the line-42 sentinel `test "$S1R1_ADMISSION_SHA256" != UNAPPROVED` are intact. The sentinel now passes.
- **Trigger.** `on: push: branches: [codex/spike-s1r1-linux]`. The job condition (line 19) is `github.event.created && !github.event.deleted && github.run_attempt == 1 && github.ref == 'refs/heads/codex/spike-s1r1-linux'`.
- **Job.**
  - one job: `runs-on: ubuntu-24.04`, `timeout-minutes: 30`;
  - `permissions: contents: read`;
  - concurrency group `s1r1-one-approved-run` with `cancel-in-progress: false`.
- **Action pins** (receipts N2 and N3). Both tags are lightweight, with no peeled entry:
  - `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1`, which equals tag v7.0.1 (and v7);
  - `actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9`, which equals tag v7.0.2 (and v7);
  - both `action.yml` files re-hash to the v8 receipts (`d59219cb…`, `c5979822…`).
- **Checkout settings.** `persist-credentials: false`, plus `fetch-depth: 1`, no tags, submodules or LFS, and no safe-directory setting.
- **Upload.** Only `spikes/S1r1-linux-enforcement/out/export/*.json`, with `retention-days: 7`, `overwrite: false` and no hidden files.
- **Nothing else.** No `secrets`, token or `id-token` reference, no matrix or strategy, no `continue-on-error`, and no other trigger.
- **Can a second paid job happen?** Not automatically:
  - Tags do not trigger, because only `branches` is filtered.
  - A later push to the branch gives `created` = false, so the job is skipped (a run record, 0 billed minutes).
  - A re-run of all or failed jobs gives `run_attempt` 2, so the job is skipped; `prepare.py:44` is a second guard.
  - A branch deletion is excluded by `!deleted`.
  - There is no `workflow_dispatch`, PR or schedule trigger, and pushes to other branches do not match.
  - The only path is a new push that creates the branch again, by deleting and re-creating it. That is a deliberate coordinator action that is not authorized.

## 5. Gate semantics: PASS
- **Refusals that now pass:**
  - `prepare.py:42` `not_authorized` and `:43` `unresolved_prerequisites`;
  - `acquire.py:310` `acquisition_not_authorized` (needs both flags) and `:311` `qualification_review_incomplete`;
  - `session.py:21` `stage_not_admitted`;
  - `run.mjs:33` `admission_incomplete`;
  - the W line-42 sentinel.
  - `derive_resolution` deep-copies the declaration (`integrity.py:67`), so the resolved admission carries both flags.
- **Typed refusals that remain on the runner:**
  - **Bootstrap and full:** architecture, attempt ≠ 1, branch mismatch, image-identity mode, source/checkout mismatch, profile, platform-surface mode.
  - **Platform record** (`platform_surface_unrecorded:*`): image env vars, runner workspace and worker, query failures, the 60 s hard `surface_deadline` (`surface.py:24–29,57–59`), and the record bounds.
  - **Executable set and digests:** exact executable set, `unrecorded:<name>`, source digests, dependency closure.
  - **Full stage only:** image or surface changed between stages, `platform_reverification_deadline`, `restricted_resolution_derivation`.
  - **Acquisition:**
    - `gpgv_unavailable` (`acquire.py:37–38`);
    - `openpgp_signature_not_valid_for_pinned_primary_key` (`:59–60`);
    - the signature-age floor (`:61–64`): created 2026-10-21T10:35:25Z, so it passes now;
    - `openpgp_archive_line_mismatch` (`:68`);
    - `release_age` (`:328–329`): `publishedAt` is 2026-10-21, so it passes;
    - `artifact_url`, `redirect_not_reviewed`, `download_bound`, `artifact_digest`, and the xz and tar refusals;
    - the 180 s deadline (`:191`).
  - **Session and `run.mjs`:** resolved-admission derivation, `node_identity` (v24.22.1 and `e32e2d16…`, `run.mjs:34`), `qualification_missing`, `platform_surface_unbound`, maps start, fixture root.
  - **Deadlines and later stages:** session 1,200 s + 10 s, then 98. Post-session drift or overrun gives 98. A finalize refusal gives 97.
- **No retry path.** The code has no retry: the `while True` loops are bounded parse and download loops with deadline checks. `run.mjs`'s `'retry'` is a broker oracle cell name, not a re-execution.
- **Branch.** `admission.branch` `refs/heads/codex/spike-s1r1-linux` equals W's `github.ref` condition and the trigger branch.
- **`providerIdentityResolved`** is still false, and no code reads it. It is informational, not a third gate.

## 6. Cost and budget: PASS
- **Current rates** (receipts N4 and N5):
  - Linux 2-core (x64) is USD 0.006 per minute, and each job is rounded up to the whole minute.
  - Shared artifact storage is USD 0.25 per GB-month, accrued hourly (GB-hours divided by hours in the month).
  - Failed minutes are charged, logs do not count toward storage, and deleting an artifact does not reduce storage already accrued.
- **Recomputed envelope.**
  - Compute: (30 + 5 + 1) × 0.006 = 0.216.
  - Storage, as modelled: 21 MiB (22,020,096 B) / 1e9 × 169/672 × 0.25 = 0.001384448.
  - Total: **USD 0.217384448**, which is USD 0.032615552 under the **USD 0.25** ceiling.
  - A strict 20 MiB × 168 h gives 0.21731072. The 21 MiB figure also covers zip overhead and the small refusal file beyond `finalize.py`'s 20,971,520 B cap.
- **Allocation.** The S1r1 allocation is USD 1. The only priced row is 0.0060023415 (`resource-log.csv` line 321), so USD **0.9939976585** remains, and 0.7439976585 after the reservation.
- **Caveats.**
  - The ceiling is a planning allowance, not a billing cap.
  - The 5-minute cancel grace after a timeout and the 1 minute for set-up and rounding are model allowances, not a documented provider bound. Set-up and failed minutes are billable.
  - The page now states included usage in USD. Under Q-26 the run is logged at list price regardless.

## 7. History and sensitivity: PASS
- **What the push transfers.** The only new objects are 2 commits, 6 trees and 3 blobs: the workflow `13ba4414…`, `admission.json` `ad267dd9…` and `supply.json` `4b7b0225…`.
- **Secret scan.** I grepped the full C and W patch with `log --format=fuller -p`, both messages and the 3 new blobs in full. There are 0 hits for:
  - AWS, `sk-`, `sk-ant-`, `gh*_`, `github_pat_`, Slack, `AIza`, `glpat-`, `npm_`, `hf_`, `e2b_` and `sk-or-` key patterns;
  - `PRIVATE KEY` blocks, JWTs and bearer tokens;
  - `secrets.` or `GITHUB_TOKEN` references, password or API-key assignments, `.env`, `local-only` and `/Users/`.
- **Keyring.** 21,011 B, `140f2ad5…`, git blob `bae91a9c…` (computed in memory; it equals the Q-44 pin). It is a KBXf header plus 8 OpenPGP blobs containing only packet tags 6, 14, 13, 2 and 12, with no secret-key packet (tags 5 or 7).
- **`.asc`.** 3,449 B, `458c81e9…`, equal to `supply.openpgp`. It is one clearsigned message: 34 lines of `hex64␠␠name`, including the pinned archive line, plus one signature block.
- **Exposure.** Pushing the ref exposes only history already on `origin/program/wave-1`, plus C and W.

## 8. Consistency with the packet and the rulings: PASS
- **Run definition.** The v9 packet plus the v8 §2 run definition it keeps match C/W exactly:
  - branch; one job; 30 minutes; attempt 1; concurrency;
  - `contents: read`; no secrets; `persist-credentials: false`;
  - `out/export/*.json`, at most 20 MiB, 7 days;
  - the action pins;
  - the stage order checkout → bootstrap → acquisition → full → session → post-session (`if: always()`) → finalize (always) → upload (always);
  - the ceiling and the modelled cost;
  - the 447/0/16 census (`run.mjs` and `manifest.json` are byte-identical to v9);
  - the refusals and the image-conditional statement (`integrity.py:76–77`, packet v9 §4);
  - no retry.
- **Q-44 2026-11-09 addendum scope.** C/W stay inside it:
  - the platform surface is recorded at run time;
  - only the Node archive is adopted (`6c172a9a…`);
  - OpenPGP runs through the image's `gpgv` against the pinned keyring and primary fingerprint;
  - the network host is `nodejs.org` only;
  - bwrap and srt remain policy refusals.
- **Notes for the approval text** (none is a C/W defect):
  - **(a) Branch and pusher.** Q-44's original interpretation names `spike/s1r1-linux`, pushed by the worker. The 2026-11-04 precedent used a `codex/` branch pushed by the coordinator. The approval should name `codex/spike-s1r1-linux` and the coordinator explicitly.
  - **(b) Scope beyond the inventory.** Phase 2 includes compiling `relay.c` with the platform `gcc` on the runner, and the Node GET. The inventory approval excluded compilation, so the phase-2 approval should state both.
  - **(c) Stale wording kept by the fill-in rules.** These do not change behaviour, and changing them would force a new C/W and another review:
    - W line 1 ("DRAFT ONLY. Not in .github. No push or run is authorized.") and lines 6–7;
    - `admission.unresolvedNote` ("The two remaining entries…");
    - the supply artifact `qualification` ("pending independent review");
    - `run.mjs:1` ("admission.json refuses execution").

## 9. Release readiness: PASS
Immediately before the push, the coordinator must recheck:
1. **Remote branch absent**, by `git ls-remote origin` and the `gh api` branch 404.
2. **Hashes:**
   - the local ref equals W `7810ef45…` with parent C `5ecffe91…`, trees `0b5a243a…` / `e7a46a98…`;
   - `admission.json` `15c689bb…`, `supply.json` `f8365f69…`, workflow `f3ab2d7d…`;
   - after a fresh `ls-remote`, `W --not --remotes=origin` is exactly W and C;
   - the worktree is clean.
3. **Actions enabled, with 0 runs** for `branch=codex/spike-s1r1-linux` (now: enabled, `allowed_actions` all, 0 runs, 1 run repo-wide).
4. **Price** refreshed by GET (0.006 per minute, 0.25 per GB-month).
5. **`node docs/planning/tools/budget-status.mjs --plan S1r1=0.25`** exits 0. I did not run it; its inputs show S1r1 at 0.0060023415 spent.
6. **Sweeps:**
   - `confidentiality-sweep.sh` (`--staged` or full), plus the full patch history, messages and ref name grepped against the term list;
   - `secrets-sweep.mjs` over the worktree.
   - I ran neither, because they read `local-only-docs/` and `.env`.
7. **STOP-PAID** present at `bb0adeb6…`, released for this one run only and restored afterwards.
8. **One push** that creates only `refs/heads/codex/spike-s1r1-linux` at W: no force, no tags, no other refs.
9. **After the push:**
   - exactly one run, with `head_sha` = W, `event` push and attempt 1;
   - no further push, no re-run, and no deleting or re-creating the branch;
   - the exported `baseline-inventory.json` has `workflowSha` = W and `sourceSha` = C;
   - compare the set-up log's image line with the recorded identity;
   - hash `artifact-hashes.json` externally;
   - log the actual list-price cost.

## Network receipts (shell GET only; stamps from `date -u`, 2026-11-09)

| ID | Stamp | Request | Result |
|---|---|---|---|
| N1 | 20:25:09Z | `git ls-remote origin` (https://github.com/SteveVitali/Heniochos.git) | output `5878d73c…`; no linux branch |
| N2 | 20:27:53Z | `git ls-remote https://github.com/actions/checkout 'refs/tags/v7*'` | `1490cac2…` |
| N3 | 20:27:53Z | `git ls-remote https://github.com/actions/upload-artifact 'refs/tags/v7*'` | `6a83fe3e…` |
| N4 | 20:30:09Z | `curl https://docs.github.com/en/billing/reference/actions-runner-pricing` | 170,415 B, `e73d3535…` |
| N5 | 20:30:15Z, again 20:30:22Z | `curl https://docs.github.com/en/billing/concepts/product-billing/github-actions` | 233,817 B, `e725ed38…` both times |
| N6 | 20:31:04Z | `gh api -X GET repos/SteveVitali/Heniochos/actions/permissions` | `0bffee97…` |
| N7 | 20:31:05Z | `…/actions/runs?branch=codex/spike-s1r1-linux&per_page=5` | 36 B, `a2790a38…`, `total_count` 0 |
| N8 | 20:31:05Z | `…/actions/runs?per_page=5` | 12,400 B, `6ca6b518…`, `total_count` 1 |
| N9 | 20:31:13Z | `repos/SteveVitali/Heniochos` | 5,656 B, `1e0b3167…`, private |
| N10 | 20:31:13Z | `…/branches/codex/spike-s1r1-linux` | 404, `ffe4ef36…` |
| N11 | 20:31:21Z | raw `actions/checkout/3d3c42e5…/action.yml` | 5,144 B, `d59219cb…` |
| N12 | 20:31:21Z | raw `actions/upload-artifact/cf430e03…/action.yml` | 3,603 B, `c5979822…` |
| N13 | 20:31:32Z | `…/actions/runs/41803735747/jobs` | 1,994 B, `d8f7371c…` |
| N14 | 20:34:30Z | `git ls-remote origin 'refs/heads/codex/*'` | `217ee2ee…`; inventory branch only |

## Conduct
- **No writes.** I wrote, created or deleted no file. All computation was in memory, with output only to stdout.
- **Git.** I used `rev-parse`, `log`, `cat-file`, `show`, `diff`, `ls-tree` and `ls-remote`, plus these read-only commands outside the listed set:
  - `for-each-ref`, `remote -v`, `merge-base --is-ancestor` and `rev-list` (including `--objects`);
  - `git status --porcelain`, once at the start. It printed nothing (clean), but it may refresh the worktree's index stat cache.
  - I used no checkout, fetch, commit, branch or other mutating command.
- **Two shell slips, both without effect:**
  - a mistyped redirect target (`/tmp/../dev/null`) failed to open, so that one `ls-remote` did not run and nothing was created;
  - one `shasum` of a nonexistent path.
- **Off-limits material.** I did not open `.env` or `local-only-docs/`. I ran no spike, oracle, workflow or node tool. There was no acquisition, install, Docker, agent, webfetch or web_search, and I asked the operator nothing.

## Overall answer
**Are C/W ready for operator approval? YES.** Nothing must change first. Before the push, the coordinator must complete the item-9 rechecks, including the confidentiality and secrets sweeps that I could not run. The approval text must state the item-8 notes: the branch and pusher, the runner-side compilation and the Node GET, and the stale draft comments. It must also include the post-run check that the run's `head_sha` and the exported `workflowSha` both equal W. This review is not unit acceptance and not push permission.

## Coordinator record — 2026-11-09T20:36:38Z

This copy reproduces the reviewer's final reply byte-exact above this heading. The original is at docs/planning/work/_coordinator/S1r1-phase2-exact-commit-review-verbatim-2026-11-09.md (SHA256 a6bc49357d978095627ea9919a735eaf310440077457ec53b817b254557dbe06, 19,693 bytes; launcher session record node 4804).

- **Reviewer.** Context e73170ef was a fresh subagent_general chain. All 62 of its assistant nodes carry claude-opus-5-5-xhigh. It was held without reads until the coordinator verified its runtime, then started at 2026-11-09T20:24:36Z.
- **What it reviewed.** Source commit C 5ecffe914a0278ead8be07bed40a8f545c7f6962 and workflow-only commit W 7810ef45aab1b34231d25ac99d7838b58dc8f35d, both local and unpushed.
- **Status.** The review is not unit acceptance and not push or run permission. The operator decides separately. STOP-PAID is unchanged.
