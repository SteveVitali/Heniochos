# Devin handoff — Heniochos specification program

Recorded: 2026-11-02T17:14:53Z. This is a recovery checkpoint, not acceptance of the unfinished scenario note and not an operator-requested pause. The operator asked for an exact prompt for a fresh Devin session using **Claude Opus 5.5 xhigh**. See the dated Q-52/Q-53 addendum in DECISIONS. Current Codex preparation used verified Astra xhigh; historical metadata is not rewritten.

## 1. Authority and current branch

Repository `/Users/stevenvitali/Heniochos`, branch **program/wave-1**, private PR1 against main: https://github.com/SteveVitali/Heniochos/pull/1. The last pushed commit before this handoff record is `06e25d403ee5645e6bca87cdaa4d8b496c7a5f51` (scenario dispatch). The handoff's own commit follows it. Verify actual HEAD/origin when resuming; later legitimate progress takes precedence over this snapshot. Never reset to this checkpoint or repeat already accepted closures.

The coordinator may commit/push incrementally to program/wave-1 after required checks. Never push to main, merge, publish, buy/open accounts, run product implementation/decomposition, print secrets or perform Docker pruning/system changes. The repo is pre-spec. One coordinator writes shared state. Maximum two live unit workers/reviewers, with read-only fan-out permitted. Workers write only their own note, artifacts, WIP and authorized spike paths; never commit/push. Full access stays rules-bound. All future Devin program contexts must be fresh Claude Opus 5.5 xhigh contexts; verify actual model/effort/launcher, do not substitute a router model. Earlier accepted Astra/Opus work stands.

The one-time October26 initial two-untracked-path check and recovery pair are long completed. Do not rerun them. The expected untracked path at THIS checkpoint is only `docs/design/X2_scenario_walks.md`; the handoff commits tracked state separately and preserves this partial draft locally. Gitignored WIP, .env, private terms and audit clones survive on this Mac but do not travel with Git. Never run the cloud bootstrap here.

## 2. State to verify

- 89 units: **78 done, 9 open, 2 in-progress** (S1r1 and X2).
- CURRENT STATE: IN_PROGRESS, pauseRequested false, lastCompleted X1, nextUnit X2; no new pause was requested.
- X2's native attempt is **abandoned after a model-capacity error**, not review-failed or accepted. No unit worker or reviewer is live. Its source-navigation peer completed, read-only.
- S1r1 retains its dispatched register row but is idle under STOP-PAID awaiting specific workflow authorization. Do not treat that row as a live worker or start a duplicate.
- `plan.mjs ready` may show no unit: X2 is already in-progress and must be recovered under meta-plan9.4, not allocated as a brand-new ready unit.
- Q22 remains pending after independently accepted X3; Q23 remains pending at O5. The separate Linux workflow approval has no answer. No other new permission is needed to recover ordinary design work.
- Recorded paid program subtotal **USD0.6984160222 /150**, reserve **USD58.9920819778** above the40 floor. Native inference is unknown/unmetered, never zero. X2 ran no paid tests.
- Expected register row counts after interruption accounting: sources1258, findings2434, observations732, resources291, dispatch97. These are historical row counts, not unique-current IDs.

Run `node docs/planning/tools/plan.mjs check`, the build-memory planning check, `plan.mjs ready`, `coordinator/regcheck.mjs` and `budget-status.mjs`. Inspect actual state and resolve discrepancies without erasing newer work. Verify the private term file exists with at least50 nonempty lines and .env has the four expected key names (ANTHROPIC_API_KEY, OPENAI_API_KEY, OPENROUTER_API_KEY, E2B_API_KEY); report names/counts only. Docker work remains held after the previous daemon HTTP500; no repair/install/prune is authorized.

## 3. Accepted ontology chain — finished, do not redo

All six units are accepted and their closure commits pushed:

| Unit | Closure commit | Historical independent tally |
|---|---|---|
| X1r5 | db98dfb | 9 PASS /0 PARTIAL /0 FAIL |
| X1r4 | 7a9eb41 | 7/0/2, qualified by accepted successor |
| X1r3 | dbf8d3b | 7/0/2, qualified by accepted successor |
| X1r2 | 63e907e | 6/0/3, qualified by accepted successor |
| X1r1 | dc0b63c | 4/0/5, qualified by accepted successor |
| X1 | 3e9d07e | 4/0/5, qualified by accepted successor |

Read `docs/planning/reviews/2026-11-02_X1r5_acceptance.md` fully. It binds the final independent review and all five original failure histories. Primary `docs/design/X1r5_identifier_domain_conformance.md` SHA256 `d273d0edfebf1af8a0ae0bb4f0dd32be7e7e522b4251a37c376899c59cc5b5a5`; final manifest SHA256 `691baf4bfdefe97d825dc6cdc0178f9366205c3205f3889eee12c2d5f2d8306d`.

The exact effective normative body is `docs/design/X1r4_artifacts/approval-contract.md`, SHA256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`, schema `heniochos/approval-continuation@4`, feature `approvals/continuation@4`. Its standing-import amendment, ten existing-event overlays, two refusal-value refinements and MR26r4 control. The fifth repair corrects source scalar domains and dependent finite examples, not a normative v5. Use its source-valid RunId/StoreId/OperationId expansions and latest qualifications.

Finite evidence:47 identities=17positive+30negative;147constructors;80source projections;18content commitments;15request commitments;3effect keys;226expanded negative mutations. These are design-data checks, not generated-schema, authentication, journal, concurrency, target or public proof. All37 historical crash expectations remain unexecuted, as do explicitly absent branches. Original and repaired notes remain immutable.

Latest six qualification datasets in X1r5_artifacts comprise437rows,21changed clauses and416exact predecessors. The coordinator checked all437 current register rows exact and all507 frozen chain paths unchanged at10:36:25Z (`work/_coordinator/accepted-ontology-chain-check.json`). Every original reviewer's inference is recorded once. Only the original identifier-convention finding and bounded responsibility-plane observation closed;77 other inherited observations and all other unfinished duties remain active.

**Historical exception:** original X1 observation CSV says314 responsibility rows (294+20), while its frozen JSON still says294. Effective later qualifications consistently say314 and preserve bounded provenance. Do not fix the old bytes, claim all historical mirrors match, or infer a fresh all-314 semantic audit. Final review explicitly preserves this exception.

The parent merge helper initially stopped before mutation because it wrongly required a primary-note citation for every first-repair qualification. Exact verification showed341 per-finding artifact links and4 primary links; the coordinator guard was corrected to validate those actual frozen paths/anchors. No source note changed. Details: `work/_coordinator/X1-acceptance-guard-correction.md`. All six acceptance intents exist and succeeded: **never rerun those one-shot acceptance/preparation helpers**.

## 4. Recover X2, same requirement range

Unit: Cross-system scenario walks. Primary `docs/design/X2_scenario_walks.md`; allocation **REQ-ARCH-800–899**; WIP `docs/planning/work/X2/`. Failed worker `01a19bd7-6384-75f1-9d1f-c1cd5741f643`; last durable source-read heartbeat10:52:39Z. It errored with “Selected model is at capacity. Please try a different model.” This was not a failed acceptance review; do not create X2r1 for it.

At checkpoint the primary has **310 lines**, SHA256 `a615e53e953f652dd27dcec31cbc0dc21d80a2fb88a4fd395e22a1765baca218`. It contains the common foundation and **S-a through S-f** only. S-g through S-l, closing sections, final proposal mirrors/identity artifacts, complete source-read index, final internal peer, freeze and independent acceptance remain unfinished. No X2 proposals were merged, no requirement accepted, no final manifest exists. Do not commit it as a completed return or infer acceptance from its VERIFIED design labels.

Exact interrupted bytes are archived at `docs/planning/work/_coordinator/X2-interrupted-20261102T170810Z` with `work/_coordinator/X2-interruption-checkpoint.json`. This is a preservation checkpoint, not a final-return manifest. Old WIP/prompt/runtime are historical recovery aids. A fresh worker must reread every source it cites and may revise/continue the unaccepted draft without modifying any accepted ancestor.

Read these local recovery inputs:

- `docs/planning/briefs/X2.md` (regenerate after the recovery dispatch row).
- `docs/planning/work/X2/dispatch-prompt.md` and archived version: full scope, twelve scenarios, qualified precedence, write boundaries and freeze requirements. Replace its active Astra/native-launch wording with the authorized Devin/Claude recovery wording, preserving the original in the checkpoint.
- Own WIP `routed-at-dispatch.txt`, `findings-at-dispatch.json`, `observation-obligations-at-dispatch.json`, `addressed-open-questions.md`:35 findings, one referenced open observation (OBS-S7-004; owners X3/X4), six predecessor question groups. Refresh from live registers if anything advanced.
- `progress.md`, `source-read-log.json`, `brief-snapshot.md`, STOP-PAID; source ranges are navigation, not inherited proof for a new context.
- Coordinator `X2-root-readlog.md`, `X2-ancestor-baseline.json` (507 exact frozen paths), `X2-launch-wrapper.txt`, `X2-spotcheck-prompt.md` (preparation only).
- Read-only source-navigation peer `01a19bd8-6848-7960-9fb5-ff24fe29c5f6` completed10:44:50.687Z. Exact public launch arguments: `work/_coordinator/X2-source-map-launch.json`; runtime: `X2-source-map-runtime.json`; full final answer: `X2-source-map-final.md` SHA256 `a35f6c52af8c63961e5cfd47486b1e735383d89264d2cb35b95af3a86dcb1280`. It is bounded source navigation, not acceptance. Worker did not finish integrating it; reread cited sources. The source peer read actual released Harbor task files and identified a mutable ubuntu tag rather than an exact image closure; it also found no dedicated accepted automatic test-generation-to-trusted-oracle API and no established Langfuse evaluation-result export mapping. Preserve these gaps honestly.

**Pending root feedback to resolve before freeze:**
1. Approval A spine/c4 must say positive-answer presence consumption **when required**, retaining `not-required` versus `consumed` from canonical v4:36–39/96. Do not imply every approval consumes presence.
2. S-f f6 has child2 recognized20, held20, then “late charge30.” Explicitly distinguish an additional independently identified/validated incremental30 (uses20 held +10 reservation excess) from a corrected final total30 for the same charge (delta10). Distinguish reservation excess from a resulting account deficit: the current A100 example need not become negative. T3:251–268 and X1:339–418 control corrections/nonoverlap. Check the entire balance trace.
3. Preserve Q48 explicit recorded plaintext-export opt-in wherever read/export/decrypt/handoff appears; inspect the actual source fields and recipient binding rather than relying on shorthand. This is a further review focus, not a proven acceptance defect.

Both interrupted-worker and completed-navigation-peer inference UUIDs were already appended once to resource-log at interruption. New recovery worker/peer/reviewer contexts need their own separate unknown-cost rows; do not duplicate those two.

Recovery procedure: prove no old writer is live; preserve old WIP; append a new X2 dispatch row on the **same800–899 block** with actual fresh worker ID, model, stamps and paths. Keep the ledger in-progress. Regenerate the brief and prepare the fresh bounded prompt with current rows/questions and all twelve original scenarios. Do not call `allocate_unit.py X2`, which intentionally rejects an existing dispatch; use deliberate recovery. Verify the Devin fresh-context launcher/model with a trivial read-only probe before the first recovery launch. New native-runtime metadata must not overwrite the historical Astra runtime without preserving it. All worker writes remain scoped; no runtime/install/Docker/paid leg is authorized.

Complete all twelve exact scenarios from the brief: irreversible effect; fork/replay; hosted Claude; all-three-model compaction experiment; injected fetch plus extension update; exhausted fan-out; live schema migration; offline sync; OTel→Langfuse redaction; tampered/generated tests with protected oracle; failed holdout/canary; actual Harbor task against two harness variants. Each needs normal/adverse transitions, actor/current authority, public producer/consumer seam, receipt/commit, budgets/content/unknown effects and exact terminal/held/routed-gap outcome. Paper walks do not satisfy execution observations.

Before returning, require final source-read index, exact peer prompt/targets/runtime/full report, complete coverage/routing/REQ/proposal checks, required closing sections, sweeps and final own-file manifest (primary/artifacts/WIP, manifest excluded from itself). Preserve all ancestors. Root then freezes/snapshots exact return and launches a **separate fresh read-only Claude Opus5.5 xhigh acceptance review**: nine substantive groups and at least20percent of material findings, primary sources reread, figures recomputed where applicable, original duties retained. FAIL opens a genuine repair unit; capacity failure alone does not.

## 5. Next sequence and invariant checks

After accepted X2, regenerate X3's current routed findings/obligations/questions; its existing coordinator draft is preparatory only. Before the interruption X3 preview had469 findings,96 observations and51 question groups; these MUST refresh after scenario acceptance. Dispatch X3 on the next actually free ARCH100-block (expected900–999 only if no repair takes it). Its converged architecture and independently accepted readout trigger Q22. X4/X5/O1 wait for that answer; X4 additionally depends on S1r1. Do not infer Q22 from permission to resume or change models. Continue independent ready work while a gate waits; ratification remains Q23 at O5, then O6. No product implementation follows.

Maintain current canary decisions before every forward, always-valid harm monitoring, fresh concurrent K≥2 for settled performance rollback, and separate deterministic safety suspension. Context C0 replace/refresh versus C1 rewind/omit remains precise: full settled-suffix receipt/later-input removal only for rewind; omit preserves complete closed items and fact-derived state. Keep attempt/aggregate/account-fee identities and unknown amounts distinct, C1 local coordination versus C2 remote parentage, actual OSI licence obligations, four browser actions and gated selector credentials, immutable standing origin versus receiving holder/current dual guard/finite expiry, and unsupported finite-use import refusal. All fresh public/runtime/crypto/storage gates stay open.

## 6. Linux completion — no workflow approval

S1r1 is idle and unaccepted. Q44 requires the GitHub Ubuntu runner. No workflow was pushed or run; no acquisition/compile/sandbox probe is authorized. The operator has not answered the specific inventory approval and the handoff request is not that answer. Do not reask while independent convergence can proceed.

Prepared inventory-only worktree `/Users/stevenvitali/heniochos-worktrees/s1r1-inventory`, private branch `codex/spike-s1r1-inventory`; exact source C=`be5caae64037bbefdda68ce3fc298c7a1d927502`, workflow W=`eefb7dfb76ec61c06759ef8f2c7752bf5eb5e9cd`. Proposal is one attempt, one five-minute Ubuntu24.04 job, at most1MiB artifact/seven-day retention, USD0.10 planning allowance including setup/cancellation, inventory only. Read `work/_coordinator/S1r1-inventory-approval.md` and exact-review manifest. Remote branch absence/Actions-zero/pricing were historical checks; recheck if explicit approval later arrives, then exact C/W, budget/sweeps and controlled STOP-PAID release. No automatic retry or phase2 follows.

Inventory preparation independent review9/0/0; original3/3/3 preserved. Phase2 v4 source-only checkpoint at commit `ca2204d` has7PASS/2PARTIAL/0FAIL, but is **unexecuted and unadmitted**. Report `docs/planning/reviews/2026-11-02_S1r1_phase2_source_review_v4.md`. Source/current runner identity, complete admitted closure and actual runtime evidence remain missing. Earlier failing v2/v3 reports and all actual review scopes remain history. Never mark the unit or observations satisfied from source preparation.

## 7. Tooling and final cautions

Official model-neutral helpers live in `docs/planning/tools/coordinator/`; read its README. Gitignored `_coordinator` scripts are convenience tools requiring inspection, not standing authority. Several assert Astra/native-Codex metadata, are restricted to specific repair IDs or are one-shot. In Devin use the official acceptance steps and adapt only future-context verification to actual Claude runtime; do not remove safeguards, forge metadata or alter historical reviews to make a script pass. Do not rerun successful snapshot/acceptance helpers or frozen worker builders. `units.json` uses one-space indentation and no EOF newline; render WORK_UNITS after changes.

All stamps use actual `date -u +%FT%TZ`. Close sequentially, one closure line naming only that closed unit; other done IDs in any new changelog line can trigger V14, even inside finding IDs. Use subjects in dispatch/ruling lines. Run plan/freshness/register checks after closure, secrets/citation/landing checks at acceptance, staged full-surface confidentiality before every commit. Preserve line endings and intentional Markdown hard breaks. No term/credential values in output.

Audit clones are partial: non-HEAD reads use `git -c gc.auto=0 -C <clone> show <full-sha>:<path>` one file at a time. Never off-HEAD tree-wide grep/log-p, move shared HEAD or edit a clone. Exact pins need source rows and citation checks. All peer citations must be reread by the worker relying on them.

This handoff itself does not authorize a pause, new spend or an architectural decision. Revalidate newer live state before acting, recover the unfinished scenario unit, and continue through the existing gates.
