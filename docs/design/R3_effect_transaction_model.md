# R3 — Effect and transaction model

**Stream:** R · **Kind:** design
**Researched:** 2026-10-22
**Author:** R3 worker (wave 3, `synthesize-spec mode=run`, fresh context)
**Ledger rows covered:** R3
**Allocated REQ range:** REQ-RUN-300 … REQ-RUN-399
**Pins:**
- Code read at A2 pins (shared clones; HEAD checked against the pin before citing):
  - `cloudflare/agents@fc7f59fb00e7ae0045086b094b94a22abc760206` (PIN-020; clone `~/heniochos-audits/cloudflare__agents`, HEAD at the pin): `packages/agents/src/tasks/engine-port.ts`, `packages/agents/src/tasks/tasks.ts`.
  - `temporalio/sdk-typescript@dd05c44628df69585cca1f055135e6e4bf18b247` (PIN-053; clone `~/heniochos-audits/temporalio__sdk-typescript`, created in this session with `clone-pins.sh`): `packages/common/src/activity-options.ts`, `packages/activity/src/index.ts`.
  - `google-gemini/gemini-cli@b041de0171144b3dc7d31822196bc21761817ad0` (PIN-010; clone `~/heniochos-audits/google-gemini__gemini-cli`, created in this session with `clone-pins.sh`): working-tree search for checkpoint callers only.
- Commits read beyond a pin (fetched into the shared clones as objects with `--filter=blob:none`; HEAD not moved; files read one at a time with `git -c gc.auto=0 show <sha>:<path>`):
  - `earendil-works/pi@936e5f40aede9327b9142b63506ed2b68bc6b4ac` (default-branch HEAD, unchanged at `git ls-remote` 2026-10-22T23:48:46Z; already registered as SRC-K3-003; the clone's HEAD stays at PIN-005 `22dc6c26f3c5`): `packages/durable/README.md`, `packages/durable/src/storage/sqlite/{storage,migrations,cloudflare}.ts`, `packages/durable/src/storage/{jsonl/storage,memory,indexeddb}.ts`, `packages/chord/src/sqlite/node.ts`, `packages/durable/src/session/session.ts`, `packages/durable/src/harness/{submissions,tool,agent,scheduler}.ts`.
  - `earendil-works/pi@4a080252f06caf63a525d7873c5d94d3c23887e0` (tag `v1.4.0`, released 2026-10-21T22:29:13Z, an ancestor of the HEAD above; new row SRC-R3-001): `packages/durable/README.md`, `packages/durable/src/harness/{agent,scheduler}.ts`.
  - `google-gemini/gemini-cli@6006c14a4decfe4b891c6263ad6ad5992e404b5b` (tag `v0.65.0`, the latest release at `git ls-remote` 2026-10-22T23:51:23Z; new row SRC-R3-002): `packages/cli/src/ui/hooks/useGeminiStream.ts`, `packages/core/src/services/gitService.ts`, `packages/core/src/utils/checkpointUtils.ts`, `packages/core/src/tools/tool-names.ts`, `packages/core/src/tools/definitions/base-declarations.ts`, `packages/a2a-server/src/agent/task.ts`.
  - `google-gemini/gemini-cli@4a0749aceac5643e6f85a36d7420314d85e13b52` (tag `v0.64.0`; new row SRC-R3-003): blob ids of the checkpoint files compared with `v0.65.0` and the pin (`git rev-parse <sha>:<path>`), and the hook filter read.
- Published package exercised by the spike (installed under the spike tree with `npm install --ignore-scripts --before=2026-10-15T00:00:00Z`, so every package is past the 7-day floor): `@google/gemini-cli-core@0.64.0` (npm `dist.shasum` `aa14effb17d2f289f11b9fd4fdc74322652a7aca`, published 2026-10-13T20:40:56Z; new row SRC-R3-004).
- Runtime for the spike: Node `v26.12.0` (R2's verified install under `~/heniochos-audits/_tools/R2/`, bundling SQLite 3.54.0); git 2.43.0.
- Web page fetched (copy and sha256 under `docs/planning/work/R3/fetch/`): Microsoft Learn, "Compensating Transaction pattern" (`ms.date` 2026-04-16), 2026-10-22T23:55:53Z.
- Measurement: `docs/design/R3_artifacts/spike-effect-recovery.md` (spike tree `spikes/R3-effect-recovery/`).
- Accepted notes read at the anchors cited (no whole-note reads): K3 (F1–F8, F14–F16, F19, §3–§4, §6.1–§6.2, §7.5–§7.7, §8, §9.4, open questions, REQ list), R2 (header, F1–F3, F11–F13, §3, §4, §6–§8, open questions, REQ list), R1 (F1–F7, F11, F13, F20–F26, §5, §6, REQ list), K1 (F7–F9, §3, §4.3–§4.4, §5.5–§5.10, §6, §7.1–§7.3, open questions, REQ list), H1 (F6, F7, F15, F25, §3.3–§3.9, §8, open questions, REQ list), K2 (§6), A3 (§5.2 seams, glossary, open question 5), A4 (F18, §2.1 rows, REQ-SCOPE list), P1 (REQ-POS-107, -108, -118), P1r1 (REQ-POS-901 – -903), P2 (F25, REQ-POS-223), P3 (F4, F9, REQ-POS-304 – -309), P4 (F3), P4r1 (F7, REQ-POS-707), P6 (REQ-POS-603), P7 (F2–F4, F26–F32, REQ-POS-800 – -821). Registers: `observation-obligations.csv` (last row per id for OBS-P3-002 and OBS-P4r1-003).
- Program files: `docs/1_meta_plan.md` §4, §5, §8; `docs/research/CONVENTIONS.md`; `docs/research-ledger.md` (current state, §0, unit status, §Q rows Q-48 and Q-49); `docs/planning/DECISIONS.md` (Q-8, Q-41, Q-46, Q-47); `docs/OUTLINE_TRACE.md` rows OL-009, OL-055, OL-112, OL-119; `docs/planning/units.json` (R3, R4, R5, R6, S3, X1–X5 rows).

**Confidence overall:** medium-high for the lifecycle, the commit-group rules and the crash-boundary outcomes, which rest on converged prior art read in code (pi-durable, Cloudflare Tasks, Temporal, Vercel Workflow via P7) and on a local crash-injection fixture that executed every boundary × class cell of the table with N = 5 per cell (`docs/design/R3_artifacts/spike-effect-recovery.md`); medium for the lease and heartbeat defaults, which are a derivation exercised only on one Linux VM and one host; low for anything about remote executors, remote sandboxes and multi-host leases, which nothing here ran. No paid call was made and no model was run.

---

## 0. Scope, method and how to read this

- **Unit.** R3 designs the A3 part `effects` (`docs/design/A3_artifacts/parts.csv` row `effects`; A3 §5.2 seam `EffectGate`): how a proposed tool call becomes a recorded, recoverable effect. It answers three brief questions: the lifecycle and the effect classes (§3, §4), idempotency keys, leases and fencing, heartbeats and checkpoint-before-side-effect (§4.4, §5), and delivery semantics and compensation (§4.2, §4.5). Its acceptance item, "a crash at every lifecycle boundary has a specified outcome", is §6: an exhaustive boundary × class table (also machine-readable as `docs/design/R3_artifacts/crash-matrix.csv`) that the spike executed as its oracle, plus failure walkthroughs.
- **Inputs it settles.** K3's vocabulary `heniochos/effect-class@1` and its open question 1 (accept the five classes; delivery per class; whether `dispatched` needs its own commit; sub-states for MCP tasks and multi round-trip requests; automatic use of edit pre-images); R2's open question 3 (the dispatch commit and how `unknown` is derived); A3 open question 5 and R1 open question 2 (model calls as effects, R3's half); K1 §6.3 row 27 (the effect policy at resume). §8 lists each answer.
- **Not R3's.** Snapshot cadence, fork and replay semantics beyond the per-effect replay rule, and time travel (R4); durable timers and wake-ups for idle runs (R5); durable-engine adapters (R6); the authority model, the policy language, grants and the approval channel (S3, S7); sandbox kill mechanics and remote sandbox sessions (S1, S2); credentials (S4); subagent spawn and budget carving (W1); the ledger envelope, store and commit mechanics (R2, accepted); the tool registry, the call pipeline and the MCP client (K3, accepted); the loop, guards and terminal outcomes (K1, accepted).
- **S3.** S3 ran concurrently when this unit started and was accepted during it (ledger, 2026-10-22T23:55:50Z). Per the dispatch it was not read, so the authority side of each rule is routed through open questions to S7 (policy defaults) and X3 (reconciliation with S3's accepted design).
- **Method.** Design synthesis over accepted notes, plus primary reads the accepted notes left open: pi-durable's storage and recovery paths at the current default-branch HEAD and at release `v1.4.0` (OBS-P3-002); Cloudflare Tasks' claim and refresh code and Temporal's activity heartbeat contract (lease and heartbeat prior art); Gemini CLI's checkpoint filter, snapshot and restore at release `v0.65.0` (OBS-P4r1-003); one official page on compensating transactions. One local, model-free spike (CONVENTIONS §9): a crash-injection fixture over `node:sqlite` that kills the process at each lifecycle boundary for each class variant and checks the recovered ledger and the simulated external world against the table, plus fence, lease and concurrent-resume checks, plus a leg that drives Gemini CLI's shipped `GitService` to answer the restore question. No subagent fan-out was used; every read is this worker's own. The read log with stamps is `docs/planning/work/R3/progress.md`.
- **Vocabulary.** A3's glossary (an **effect** is an attempted action whose outcome the ledger alone does not determine) and K1's and K3's terms (*directive*, *call*, `CallOutcome`). Five R3 terms: an effect is **in doubt** when its dispatch marker is durable and its outcome is not; a **dispatch marker** is the durable `effects.effect.dispatched` record written immediately before the external action; **delivery** is how many times the external action may run (at-least-once, at-most-once); a **probe** is a declared, observe-class query that tells whether an in-doubt effect applied; **compute fencing** is stopping a superseded writer's in-flight executions, as opposed to *ledger fencing*, which only refuses its appends.
- **Reading order.** §1 answers the brief in brief. §2 carries findings F1–F16. §3–§7 are the design (lifecycle and gate; classes and delivery; leases, fencing and heartbeats; crash recovery with the boundary table; hosted participants). §8 answers routed questions, §9 dispositions the observation obligations, §10 marks the theses. Closing sections follow CONVENTIONS §6.
- **Confidentiality.** No proprietary prior-project material was read or used; `local-only-docs/` holds only the term list in this VM and was used only by the sweeps. The delivery-semantics lesson the landscape states generically (OL-112) is supported here by public code, one official page and written derivations.

## 1. Summary

1. **Lifecycle and classes (brief question 1; §3, §4).**
   - An effect moves *intended* (committed with its decision) → *dispatched* (a durable marker per attempt, under the current fence) → *settled*. Two C1 states sit between: *accepted* (a durable remote handle) and *awaiting input*. An `unknown` settle is later *resolved*.
   - In the brief's terms, *intent* is `effects.effect.intended`, *prepared* is the preparation recorded on the dispatch marker, *commit* is the external action, which the marker gates, and *observed* is `effects.effect.settled`.
   - Six kinds, owned by `effects`; four of them are C0.
   - K3's five classes are accepted unchanged (`pure`, `observe`, `idempotent`, `compensable`, `irreversible`). `observe` stays separate from `pure`, because a read needs a record before it runs and must be served, not recomputed, on replay (F2).
   - **The dispatch marker is its own commit exactly for `compensable`, `irreversible` and preparation-carrying `idempotent` effects.** That answers R2's open question 3. It may fold into the decide group for the rest, so R2's measured shape stands for most calls. Only a marker written after every wait separates "never started" from "may have started" (F1). It costs about 0.25 ms per effect (F13).
2. **Keys, leases, heartbeats, checkpoint-before-side-effect (brief question 2; §4.4, §5).**
   - **Keys.** The idempotency key is `sha256(JCS({ runId, effect }))` (R2's default): stable across attempts, writers and recoveries, bound to the recorded argument digest, and handed to the executor (F5).
   - **Lease and heartbeat.** A run lease (fence, holder, store-clock expiry) is renewed by a **timer heartbeat** every `leaseMs / 3`, so long tools and approval waits never outlive it. Takeover is allowed on expiry, release, a dead same-host holder (no wait) or operator force, and a lost lease is a hard stop (F7).
   - **Compute fencing.** On takeover the new holder stops the old holder's executions before recovering anything. Ledger fencing alone let a probe-based recovery apply a compensable effect twice in 5 of 5 runs (F6).
   - **Checkpoint before side effect** is CG-1 plus CG-2: intent, permit and, where it matters, the marker are durable before the external action. **Durable before visible** is CG-4: no consumer sees an outcome before its settle commits (F16).
3. **Delivery and compensation (brief question 3; §4.2–§4.6).**
   - **Delivery.** `pure` is recomputed. `observe` and `idempotent` are **at-least-once with an effectively-once world change** (natural repeat, key deduplication or a recorded precondition) and exactly-once observation. `compensable` and `irreversible` are **at-most-once**: re-dispatched only on evidence (a determinate probe under compute fencing), otherwise confirmed by probe, principal or compensation, or surfaced as a typed `unknown` with a repeat flag to authority. Heniochos never claims exactly-once execution (F3, F9).
   - **Compensation** is an ordinary, decided, `idempotent`, absence-safe effect, run in reverse order as a saga with an `unresolved` terminal, automatically only for in-doubt recovery or an opt-in cancel (F8). Edit pre-images are captured but never applied automatically.
4. **Acceptance: a crash at every boundary has a specified outcome (§6).**
   - Eleven boundaries × nine class variants make 99 cells (`docs/design/R3_artifacts/crash-matrix.csv`). 93 are executable; 6 are n/a by rule.
   - **A local fixture killed the process with SIGKILL at each boundary and recovered: 465 of 465 runs (N = 5 per cell, 600 kills) reached the specified state, attempt count, world state and exactly-once visibility.** It also killed six rule-breaking mutants (F4).
   - The outcomes that stay `unknown` are confined to `irreversible` effects without a probe (and capped probes). A capped compensation ends `unresolved`.
5. **Obligations.**
   - **OBS-P3-002 is satisfied.** pi-durable is still Experimental. Its commits are atomic per store. Its `requestId` dedupe holds under its single-owner rule, with no cross-process fence. The crash-loop guard shipped in `v1.4.0` (F11).
   - **OBS-P4r1-003 is answered for restore and re-owned to H3 for the model-driven leg.** Gemini CLI `v0.65.0` checkpoints only `replace` and `write_file` calls that reach the approval prompt (interactive path) and never shell. Its shipped restore deleted a user's post-snapshot file and reverted the user's own edit in 5 of 5 runs (F12).
   - Five new obligations.
6. **Outputs.**
   - Findings: 16 (F1–F16).
   - Requirements: REQ-RUN-300 … REQ-RUN-360, 45 ids in deliberate groups.
   - Spike: `spikes/R3-effect-recovery/` with sheet `docs/design/R3_artifacts/spike-effect-recovery.md`.
   - Open questions: 14, each addressed to a unit that has not been accepted. **No operator ruling is required, and no §Q row is proposed.**

## 2. Evidence findings

Findings that rest on accepted notes cite the finding that read the code. Findings that rest on this unit's own reads cite the pinned lines. Retrieved windows are bracketed by WIP heartbeats (Q-30).

### F1 — A durable record before dispatch is the converged shape, but only a marker written after every wait separates "never started" from "may have started"; pi-durable writes exactly that marker

**Claim:** pi-durable commits a tool's intent (phase `execute`, with the final arguments and replay policy) in its own commit immediately before running it. A call cut off by a restart is `abandoned` ("was not started") only if it never reached that phase, and `interrupted` ("may have partially run") otherwise. The engines R1 read all record an intent before dispatch except DBOS, whose outcome-only rows cannot make that distinction. R2's single pre-dispatch group puts the marker next to the decision, so a crash during an approval wait, a queue wait or a preparation would read as "may have started".
**Status:** VERIFIED (pi code; engines via R1); the consequence for Heniochos is a derivation exercised by the spike
**Evidence class:** inspected-code; derivation; measured-spike
**Evidence:**
- `earendil-works/pi@936e5f40aede:packages/durable/src/harness/tool.ts#L168-L178` (commit of the `execute` checkpoint, then `run`); `earendil-works/pi@936e5f40aede:packages/durable/src/harness/tool.ts#L180-L198` (recovery after intent: re-run only if both policies say `safe`, else `interrupted`); `earendil-works/pi@936e5f40aede:packages/durable/src/harness/tool.ts#L200-L210` (`interrupted` when the checkpoint phase is `execute`, `abandoned` "was not started" otherwise).
- R1 F20 (intent before dispatch in Temporal, Restate and Vercel Workflow; DBOS records only the outcome) and R1 F6 (DBOS: "no intent row before a step"; steps "should be idempotent").
- R2 §3.5 (one pre-dispatch group `[intended, decision, dispatched]`; "R3 may split `dispatched` into its own group").
- Waits that sit between decision and dispatch: approvals are durable effect states (K1 F9, §5.10); calls queue in batches under `maxParallelCalls` (K3 §4.6); an edit's pre-image read is a preparation (K3 §6.2).
- Spike: the B1b row (permitted, no marker) dispatched attempt 1 in 45 of 45 runs. Mutant M7, which drops the marker for irreversible effects, was killed by 20 cells; at B4 it applied the effect twice (sheet §6.2).
**Retrieved:** pi 2026-10-22T23:48:39Z–23:50:41Z; notes 2026-10-22T23:38:54Z–23:43:40Z; spike 2026-10-23T00:14:40Z–00:15:50Z
**Counter-evidence:** DBOS shows that a usable engine can omit the intent record when steps are idempotent (R1 F6). For re-executable classes Heniochos agrees, and folds the marker. The extra commit is measured as small (F13).
**Implication for the spec:** CG-2 (§3.3); REQ-RUN-301, REQ-RUN-307, REQ-RUN-309.
**Outline delta:** EXTENDS OL-009 and OL-112 (checkpoint before side effect gets a placement rule per class).

### F2 — K3's five classes each name a distinct recovery action, and `observe` cannot fold into `pure`

**Claim:** The five classes of `heniochos/effect-class@1` each map to exactly one in-doubt action (recompute, re-execute, re-execute with a mode, probe or compensate, surface). `observe` differs from `pure` in two ways that recovery and replay depend on: it needs a record before it runs, because a read can be an emission that P-audit records, and its result must be served on replay rather than recomputed. K3's fallback (fold `observe` into `pure` plus a replay flag) would keep the second difference and lose the first.
**Status:** VERIFIED (inputs); the classification argument is a derivation
**Evidence class:** derivation; specification (via K3); paper (via P2)
**Evidence:** K3 F2 and §3.4 (the five classes, the caution order, `irreversible` as the default; "R3 may still fold `observe` into `pure`"); K3 F1 (MCP separates `readOnlyHint` from `idempotentHint`, both untrusted); P2 F25 (Cordis paper: boundary-crossing emissions need withholding or compensation); R2 §6.3 (P-audit records "what content was read"); spike sheet §6.1 (each variant recovers by the path its row specifies; the spike does not test the audit argument).
**Retrieved:** 2026-10-22T23:38:54Z–23:43:40Z
**Counter-evidence:** A world with no external reads (pure computation over the workspace only) would make `observe` and `pure` behave alike for audit. Heniochos's `web_fetch` and MCP reads are not such a world.
**Implication for the spec:** §4.1 and §4.2; REQ-RUN-310, REQ-RUN-311.
**Outline delta:** CONFIRMS K3 F2's vocabulary; EXTENDS meta-plan §5 row 2 (classes now carry delivery and recovery semantics).

### F3 — Delivery per class: at-most-once needs the separate marker, evidence-based re-dispatch and compute fencing; at-least-once with a declared mode gives an effectively-once world change; observation is exactly once

**Claim:**
- For `compensable` and `irreversible` effects, at-most-once application holds if three things hold: a marker under the current fence precedes each attempt, a further attempt is made only on evidence that the previous one did not apply, and the previous holder's executions are stopped first.
- For `observe` and `idempotent` effects, re-executing an in-doubt attempt changes the world at most once, given the declared mode (natural, key, precondition).
- Every consumer sees exactly one recorded outcome, because the settle is durable before anything sees it.
**Status:** VERIFIED (by the spike, for the simulated targets); the conditions are a derivation
**Evidence class:** derivation; measured-spike
**Evidence:**
- Derivation: an attempt that may have applied, followed by another attempt, can apply twice unless the target deduplicates (key), the operation converges (natural, precondition), or evidence shows the first did not apply. Evidence is sound only if the first attempt cannot land later (F6).
- Spike, every crash boundary, N = 5 (sheet §6.1): `Ik` charged once at B4 although re-executed; `Ip` ended `post` once (`alreadyApplied`); `X` applied 0 times at B2 and B3 and once at B4, never re-dispatched; `Cp` and `Xp` applied exactly once whether the crash came before or after the action.
- Engines retry steps at least once with bounded attempts (Cloudflare Tasks, P7 F2; Vercel Workflow, P7 F27), which is the at-least-once half.
**Retrieved:** spike 2026-10-23T00:14:40Z–00:18:33Z; notes 2026-10-22T23:42:58Z
**Counter-evidence:** The simulated targets are atomic. A real target can half-apply an operation, which no delivery rule can repair. R3's answer is that such effects are `irreversible` and surface `unknown` (sheet §10).
**Implication for the spec:** §4.2 and §4.3; REQ-RUN-312 to REQ-RUN-316.
**Outline delta:** EXTENDS OL-112 (delivery semantics per class, with the conditions that make each hold).

### F4 — The crash matrix holds: 93 executable boundary × class cells, N = 5, 465 of 465 runs, and the oracle kills six rule-breaking mutants

**Claim:** A fixture implementing R3's rules over `node:sqlite` (WAL, `synchronous=FULL`, fenced compare-and-set commits) was run as follows: kill the process with SIGKILL at each of eleven lifecycle boundaries, for each of nine class variants, then recover in a fresh process. Every executable cell reached the state, attempt count and simulated-world state that `crash-matrix.csv` specifies, with exactly one visible outcome, dense positions and fence-consistent events. The six mutants that each break one rule were each detected by at least 3 cells.
**Status:** VERIFIED (mechanism, fixture level)
**Evidence class:** measured-spike
**Evidence:**
- Sheet §6.1: 465 of 465 runs passed; 600 injected crashes, all observed as SIGKILL; 1,110 driver processes.
- Sheet §6.2: M1 (irreversible re-executed) 3 cells; M3 (key per attempt) 15; M4 (visible before settle) 32; M6 (compensation skipped) 5; M7 (no marker) 20; M8 (attempt cap in memory) 5.
- Raw files: `out/matrix-2026-10-23T00:14:40Z.jsonl` (sha256 `0d4d6152…`) and `out/mutants-2026-10-23T00:15:50Z.jsonl` (sha256 `f0025cb1…`). Oracle `crash-matrix.csv` sha256 `82b45274…`.
**Retrieved:** 2026-10-23T00:14:40Z–00:17:14Z
**Counter-evidence:** The fixture is a compact implementation with simulated targets, one call effect per run and no concurrency inside a batch (sheet §10). It shows that the rules are consistent and executable, not that the product will implement them. AC-R3-1 turns the matrix into a conformance kit for the real part.
**Implication for the spec:** §6.3; REQ-RUN-340 to REQ-RUN-343; AC-R3-1 to AC-R3-3.
**Outline delta:** EXTENDS OL-009 (durable execution gets an executable acceptance table).

### F5 — Idempotency keys must come from ledger identity, stay stable across attempts, writers and recoveries, and be bound to the recorded arguments

**Claim:**
- R2's default key, `sha256(JCS({ runId, effect }))`, has every property recovery needs: it is deterministic from the fold, the same for every attempt and every writer, and different for every effect.
- Cloudflare hands a stable `<runId>:<stepName>` key to every attempt. Vercel Workflow hands step code no key. Stripe returns the saved response for a repeated key and errors when the parameters differ.
- A key derived per attempt defeats deduplication.
**Status:** VERIFIED
**Evidence class:** inspected-code (via notes); official-docs (via A4); measured-spike
**Evidence:**
- R2 §3.5 (the default key, "the same across attempts and replays").
- `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/engine-port.ts#L176-L176` (`` stepIdempotencyKey: (name) => `${runId}:${name}` ``, re-read here; P7 F2) and P7 F27 (no step-level key handed to user code).
- A4 F18 (Stripe, SRC-A4-041: retries "return the saved response"; reused keys with different parameters error).
- Spike: in every `Ik` row the target deduplicated the re-executed attempt (keyed effects = 1, sheet §6.1). Mutant M3 (key per attempt) was killed by 15 cells. The `B8/Ik` row resolved a live `unknown` by same-key re-execution with one charge.
**Retrieved:** notes 2026-10-22T23:40:36Z–23:42:58Z; spike 2026-10-23T00:14:40Z–00:15:50Z
**Counter-evidence:** A predictable key (from a run id seen in logs) could collide with another client of the same target account. Run ids are UUIDv7 with 74 random bits, and targets scope keys per account, so the risk is low. The key is an identifier, not a secret (§3.10 rule 4).
**Implication for the spec:** §4.4; REQ-RUN-320, REQ-RUN-321, REQ-RUN-308, REQ-RUN-317.
**Outline delta:** CONFIRMS A4 REQ-SCOPE-307 (keys from ledger identity) with the ordinal as its "(global step, call id)".

### F6 — Ledger fencing stops a stale writer's dispatch but not its in-flight call: probe-based recovery of an at-most-once effect double-applied in 5 of 5 runs without compute fencing, and applied once with it

**Claim:**
- In the spike, a writer that stalled past its 600 ms lease, between its decision and its marker, was refused `superseded` at its marker append and never dispatched (15 of 15).
- A writer that stalled inside the external call was handled two ways:
  - When the new holder killed it (compute fencing), every class applied at most once.
  - When it did not, a compensable effect with a probe was applied twice in 5 of 5 runs: the probe saw nothing, recovery re-dispatched, then the stale call landed. A keyed effect was protected by the target's deduplication. An irreversible effect stayed `unknown`, while the stale call still landed afterwards.
**Status:** VERIFIED
**Evidence class:** measured-spike; official-docs (via A4); inspected-code (via notes)
**Evidence:** Sheet §6.3 rows F1, F2-fenced and F2-unfenced (N = 5 each), raw file `out/fence-2026-10-23T00:17:14Z.jsonl` (sha256 `27338046…`); A4 F18 (Kleppmann, SRC-A4-040: "a paused client whose lease expired can still write"; storage must reject older fencing tokens); R1 F26 (the OpenHands Agent Server fences event writes by lease generation); P7 F30 (Vercel Workflow's concurrent replays corrupted logs in the maintainers' harness).
**Retrieved:** 2026-10-23T00:17:14Z–00:18:28Z
**Counter-evidence:** On one host, S1's `--die-with-parent` (K3 §4.7) often kills a crashed writer's children already, so the duplicate needs a *paused* rather than a dead writer (a blocked event loop, a suspended VM). That is exactly the case leases exist for.
**Implication for the spec:** §5.5; REQ-RUN-333, REQ-RUN-314; AC-R3-4, AC-R3-11.
**Outline delta:** EXTENDS OL-112 ("lease fencing" covers the executor, not only the store).

### F7 — Lease and heartbeat prior art: Temporal detects worker failure only by timeouts and asks long activities to heartbeat; Cloudflare sizes a claim to the step timeout plus slack; a short lease with a timer heartbeat and a dead-holder fast path takes over in about one lease

**Claim:**
- Temporal's `startToCloseTimeout` documentation says the server "doesn't detect Worker process failures directly" and that long activities "must specify `heartbeatTimeout` and call … heartbeat periodically". Heartbeat details seed the next attempt "as a periodic checkpoint mechanism", and cancellation reaches only heartbeating activities.
- Cloudflare Tasks writes a generation-fenced claim deadline of step timeout plus 30 s of slack, and refreshes it per step so that "no policy-respecting step can outlive the claim".
- In the spike, a 600 ms lease renewed every 200 ms by a timer was taken over 537–575 ms after the recoverer started, which it did as the holder began to stall. A SIGKILLed holder on the same host was taken over at once. A live holder was not taken over.
**Status:** VERIFIED (code and docs at pins; spike for the derived design)
**Evidence class:** inspected-code; official-docs (in-repo doc comments); measured-spike; derivation
**Evidence:**
- `temporalio/sdk-typescript@dd05c44628df:packages/common/src/activity-options.ts#L99-L103` (`heartbeatTimeout`) and `temporalio/sdk-typescript@dd05c44628df:packages/common/src/activity-options.ts#L110-L122` (failure detection by timeout; long activities must heartbeat).
- `temporalio/sdk-typescript@dd05c44628df:packages/activity/src/index.ts#L20-L42` (cancellation only for heartbeating activities, including on heartbeat timeout) and `temporalio/sdk-typescript@dd05c44628df:packages/activity/src/index.ts#L396-L410` (heartbeat details as a checkpoint; throttled to 80 % of the timeout).
- `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/engine-port.ts#L26-L33` (refresh sized to half the slack) and `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/engine-port.ts#L146-L157` (fenced claim refresh); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/tasks.ts#L112-L120` (5-minute step timeout, 30 s slack, "the durable recovery backstop") and `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/tasks.ts#L268-L270`.
- A4 F18 (timer-driven heartbeats, lost lease as a hard stop).
- Spike sheet §6.3 (F1, F3) and §7.
**Retrieved:** code 2026-10-22T23:50:41Z–23:51:17Z; spike 2026-10-23T00:17:14Z–00:18:28Z
**Counter-evidence:** Temporal's heartbeats are called by activity code, not by a timer, and serve failure detection of the activity, not writer ownership. Cloudflare's per-step refresh avoids timer writes entirely. A timer heartbeat costs one store write per run every `leaseMs / 3`, and a long blocking CPU loop in the run's process loses the lease, which is the intended effect.
**Implication for the spec:** §5.2 and §5.3; REQ-RUN-330 to REQ-RUN-336.
**Outline delta:** CONFIRMS OL-112's "heartbeats" with timer-driven renewal and a measured takeover latency.

### F8 — Compensation is an ordinary, decided, idempotent effect that can fail and may not restore the original state

**Claim:** Microsoft's Compensating Transaction pattern page says:
- compensating transactions "can fail", so the system "should record progress" and design each step "as an idempotent command";
- compensation "doesn't necessarily return the system data to its state at the start of the original operation";
- high-impact decisions should include a human;
- retries come first and compensation is a last resort;
- "manual intervention is the only way to recover from a failed step" in some cases.

The Cordis paper makes inverses an author obligation that the runtime does not verify.
**Status:** VERIFIED
**Evidence class:** official-docs; paper (via P2); measured-spike
**Evidence:**
- https://learn.microsoft.com/en-us/azure/architecture/patterns/compensating-transaction (fetched as Markdown 2026-10-22T23:55:53Z, `ms.date` 2026-04-16; copy and sha256 `3965daf0…` under `docs/planning/work/R3/fetch/`): saved-copy L74 (a human decides high-impact undo), L84 (record progress; idempotent steps), L86 (manual intervention), L94 (compensating transactions don't always work), L98–L100 (keep the information needed; correlate and audit; not necessarily the start state), L116 and L136 (retry first; compensation as a last resort).
- P2 F25 (arXiv:2608.25512: an inverse "is an obligation on the component author rather than a property the runtime verifies").
- Spike: `C` rows ended `resolved:compensated` with the resource removed in every compensating cell. The B6 row re-ran an interrupted compensation. The B7 row ended `unresolved` after three cut-off compensation attempts. Mutant M6 (compensation skipped) was killed by 5 cells.
**Retrieved:** web 2026-10-22T23:55:53Z; spike 2026-10-23T00:14:40Z–00:15:50Z
**Counter-evidence:** A saga with reverse-order compensation is the common pattern, but the page notes that "the compensating transaction steps don't always reverse the original operation in the exact opposite order". Heniochos's reverse settle order is a default, not a law.
**Implication for the spec:** §4.5; REQ-RUN-325, REQ-RUN-326, REQ-RUN-328.
**Outline delta:** EXTENDS meta-plan §5 row 2 ("compensation expressed" as a decided saga of ordinary effects).

### F9 — Probes resolve at-most-once doubt with evidence; they are sound only under compute fencing; an indeterminate probe falls back

**Claim:** A declared, observe-class probe settles an in-doubt `compensable` or `irreversible` effect without guessing. *Applied* settles it with the probe's evidence and no re-dispatch. *Not applied* allows exactly one further attempt. *Indeterminate* (the probe capped) falls back to compensation or `unknown`. MCP Tasks' `tasks/get` is the protocol form of a probe by durable handle.
**Status:** VERIFIED (spike, simulated targets); the contract is a derivation
**Evidence class:** measured-spike; specification (via K3); derivation
**Evidence:** sheet §6.1 (`Cp` and `Xp` rows: B2 and B3 → one re-dispatch; B4 → no re-dispatch; B7 → fallback); sheet §6.3 (F2-unfenced `Cp`: a probe taken while the stale call was still pending answered "not applied", and the effect was applied twice); K3 F14 (clients persist task ids so polling resumes after a crash) and REQ-KRN-439.
**Retrieved:** 2026-10-23T00:14:40Z–00:18:28Z
**Counter-evidence:** Few C0 tools have a natural probe. `shell` has none in general, which is why it surfaces `unknown`. A probe that reads eventually-consistent state can answer "not applied" too early, so a probe declares whether it is read-your-writes (§4.6).
**Implication for the spec:** §4.6; REQ-RUN-327, REQ-RUN-314.
**Outline delta:** EXTENDS OL-112 ("at-most-once with confirmation" gets its confirmation mechanism).

### F10 — Approval waits and permitted-but-undispatched effects never started, so a crash there is a safe dispatch after re-checking the decision

**Claim:**
- With the marker separated, an effect whose decision is `ask` or `permit` and that has no marker has not touched the world. On resume, a pending approval stays pending until its deadline, and a permitted effect is re-checked against its recorded argument digest, then dispatched as attempt 1.
- K1 already resolved the conflict between "pending approvals survive process loss" (P7 REQ-POS-805) and "unanswered requests are rejected on resume" (P5 REQ-POS-520): an approval survives until its deadline.
**Status:** VERIFIED (spike); the inputs are accepted notes
**Evidence class:** measured-spike; inspected-code (via notes)
**Evidence:** sheet §6.1 rows B1a (45 of 45: pending after recovery, world untouched, one dispatch after approval) and B1b (45 of 45: one dispatch); K1 F9, §5.10 and §6.3 row 21; P7 F4 (Cloudflare durable-pause approvals; pending recorded before execute) and REQ-POS-805, REQ-POS-806 (re-evaluate policy and refuse a changed digest before executing an approved call); P6 REQ-POS-603 (decisions keyed by a canonical fingerprint; policy re-evaluated on resume).
**Retrieved:** notes 2026-10-22T23:41:13Z–23:42:58Z; spike 2026-10-23T00:14:40Z
**Counter-evidence:** Re-checking a decision on resume can deny something a human approved before the crash, if policy changed in between. That is the intended fail-closed direction, and the effect then settles `abandoned{recheck_denied}`, never silently dropped.
**Implication for the spec:** §6.2 step 4; REQ-RUN-307, REQ-RUN-308.
**Outline delta:** CONFIRMS K1 §6.3 row 21 for effects.

### F11 — OBS-P3-002 readout: pi-durable is still Experimental; its commits are atomic per store; `requestId` dedupe holds only under its single-owner rule; the crash-loop guard shipped in `v1.4.0`

**Claim:** At default-branch HEAD `936e5f40aede` and release `v1.4.0`:
- the README still opens "**Experimental.**";
- the SQLite store commits every write and the sequence advance inside one `BEGIN IMMEDIATE … COMMIT` and adopts the batch in memory only after `COMMIT` returns, under `synchronous = NORMAL`;
- the JSONL store appends its sidecars and then a main-file marker that makes the batch count, flushed only with opt-in `fsync`;
- the memory store applies synchronously, the IndexedDB store commits in one `readwrite` transaction, and the Cloudflare adapter reuses the SQLite store class;
- a submission with an existing `requestId` returns the original, through a check inside the session's single mutation line, on a non-unique index, with "no cross-process locking";
- the scheduler counts every cut-off `running` task in its open commit and parks it at `restartLimit` (`DEFAULT_RESTART_LIMIT = 5`), and that code is present at the `v1.4.0` tag.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs (README at the commit); local-measurement (tag check)
**Evidence:**
- Status and rules: `earendil-works/pi@936e5f40aede:packages/durable/README.md#L3-L3` (Experimental); `earendil-works/pi@936e5f40aede:packages/durable/README.md#L129-L134` (`requestId`); `earendil-works/pi@936e5f40aede:packages/durable/README.md#L758-L758` (SQLite WAL with `synchronous = NORMAL`: "the newest may be lost on power or host failure"); `earendil-works/pi@936e5f40aede:packages/durable/README.md#L783-L783` ("One process owns a storage at a time; there is no cross-process locking"); `earendil-works/pi@936e5f40aede:packages/durable/README.md#L816-L816` ("commits are atomic … resubmitting with the same `requestId` finds a submission that was already admitted").
- Atomic commit: `earendil-works/pi@936e5f40aede:packages/durable/src/storage/sqlite/storage.ts#L187-L212` (one transaction; `adopt(seq)` after `COMMIT`); `earendil-works/pi@936e5f40aede:packages/chord/src/sqlite/node.ts#L139-L158` (`BEGIN IMMEDIATE`, `COMMIT`, `ROLLBACK`); `earendil-works/pi@936e5f40aede:packages/chord/src/sqlite/node.ts#L189-L191` (WAL, `synchronous = NORMAL`); `earendil-works/pi@936e5f40aede:packages/durable/src/storage/jsonl/storage.ts#L278-L308` (sidecars, optional flush, then the marker; "The marker is appended: the batch is durable"); `earendil-works/pi@936e5f40aede:packages/durable/src/storage/memory.ts#L263-L267`; `earendil-works/pi@936e5f40aede:packages/durable/src/storage/indexeddb.ts#L420-L441` (one `readwrite` transaction over every store, then `adopt`); `earendil-works/pi@936e5f40aede:packages/durable/src/storage/sqlite/cloudflare.ts#L10-L14` (the Durable Object adapter opens the same `SqliteStorage`).
- Dedupe: `earendil-works/pi@936e5f40aede:packages/durable/src/harness/submissions.ts#L201-L217` (existing `requestId` returns the original submission); `earendil-works/pi@936e5f40aede:packages/durable/src/storage/sqlite/storage.ts#L515-L526` (lookup); `earendil-works/pi@936e5f40aede:packages/durable/src/storage/sqlite/migrations.ts#L56-L63` (non-unique `(conversation_id, request_id)` index); `earendil-works/pi@936e5f40aede:packages/durable/src/session/session.ts#L100-L107` ("one mutation line"; "Only committed state is observable"); `earendil-works/pi@936e5f40aede:packages/durable/src/session/session.ts#L847-L852` (the line is a promise chain in one process).
- Crash-loop guard: `earendil-works/pi@936e5f40aede:packages/durable/src/harness/scheduler.ts#L377-L407`; at the tag, `earendil-works/pi@4a080252f06c:packages/durable/src/harness/agent.ts#L56-L61` (`DEFAULT_RESTART_LIMIT = 5`), `earendil-works/pi@4a080252f06c:packages/durable/src/harness/scheduler.ts#L374-L398` (counting and parking) and `earendil-works/pi@4a080252f06c:packages/durable/README.md#L216-L216` (crash loops).
- Local measurement: `git ls-remote origin HEAD 'refs/tags/v1.*'` (HEAD `936e5f40aede`, newest tag `v1.4.0` = `4a080252f06c`); `git merge-base --is-ancestor v1.4.0 936e5f40aede` (true).
**Retrieved:** 2026-10-22T23:48:39Z–23:50:41Z and 2026-10-23T00:23:04Z–00:24:31Z
**Counter-evidence:** pi documents the single-owner rule, so the absence of a fence is a stated limit, not a defect. P3 F9 read the README alone for atomicity and dedupe; this read confirms both in code. Only commit and admission paths were read in each store, not their recovery scans.
**Implication for the spec:** pi-durable remains a precedent, not a dependency (P3 §5). It confirms commit-before-show (F16) and per-store atomicity. Its missing fence and NORMAL durability are exactly what R2 and R3 add. P3 REQ-POS-305 to -308 are carried by REQ-RUN-304, REQ-RUN-341 and AC-R3-1.
**Outline delta:** CONFIRMS P3 F9 (atomicity and dedupe now in code); CORRECTS P3 F9's "crash-loop guard unreleased at the pin" (it shipped in `v1.4.0`).

### F12 — OBS-P4r1-003 readout: Gemini CLI checkpoints only edit calls that reach the approval prompt and never shell commands, and its restore deletes the user's untracked files created after the snapshot and reverts the user's own edits

**Claim:**
- At release `v0.65.0`, the interactive CLI snapshots only calls whose tool is in `EDIT_TOOL_NAMES` (`replace`, `write_file`) and whose status is `AwaitingApproval`, from a fire-and-forget effect hook. The a2a server snapshots every edit-tool request before scheduling. Neither path ever snapshots a shell command.
- The shipped `restoreProjectFromSnapshot` runs `git restore --source <hash> .` and then `git clean -f -d` over the whole project.
- Driven directly (package `0.64.0`, whose checkpoint files are byte-identical at `v0.65.0` and the pin), the restore deleted a file the user created after the snapshot and reverted the user's edit to a tracked file in 5 of 5 runs. It kept gitignored files and files that predate the snapshot.
**Status:** VERIFIED (restore: measured; coverage: code at the release tag; the interactive end-to-end leg was not run)
**Evidence class:** inspected-code; measured-spike; local-measurement
**Evidence:**
- `google-gemini/gemini-cli@6006c14a4dec:packages/cli/src/ui/hooks/useGeminiStream.ts#L2378-L2387` (the filter: `EDIT_TOOL_NAMES` and `AwaitingApproval`) and `google-gemini/gemini-cli@6006c14a4dec:packages/cli/src/ui/hooks/useGeminiStream.ts#L2397-L2428` (the snapshot call; the save runs as a floating promise).
- `google-gemini/gemini-cli@6006c14a4dec:packages/core/src/tools/tool-names.ts#L167-L167` and `google-gemini/gemini-cli@6006c14a4dec:packages/core/src/tools/definitions/base-declarations.ts#L61-L65` (`write_file`, `replace`).
- `google-gemini/gemini-cli@6006c14a4dec:packages/a2a-server/src/agent/task.ts#L753-L769` (a2a: every edit-tool request, before scheduling).
- `google-gemini/gemini-cli@6006c14a4dec:packages/core/src/services/gitService.ts#L198-L234` (`git add .` snapshot; restore then clean).
- `google-gemini/gemini-cli@6006c14a4dec:packages/core/src/utils/checkpointUtils.ts#L84-L112`.
- Local measurement: `git rev-parse <tag>:<path>` gives identical blob ids for `gitService.ts`, `checkpointUtils.ts`, `tool-names.ts` and `restore.ts` at `v0.64.0` (`4a0749aceac5`), `v0.65.0` and the pin; the only callers of `processRestorableToolCalls` in the pinned tree are the CLI hook and the a2a server (`grep -rn` over `packages` at the pin).
- Spike sheet §6.5 (N = 5), raw file `out/gemini-2026-10-23T00:18:31Z.jsonl` (sha256 `fcbe3d3f…`).
**Retrieved:** code 2026-10-22T23:51:17Z–23:52:54Z and 2026-10-23T00:25:22Z–00:25:37Z; spike 2026-10-23T00:18:31Z
**Counter-evidence:** The restore removing post-snapshot untracked files is documented in the code ("Removes any untracked files that were introduced post snapshot"), so it is a design choice, not a bug. With an auto-edit policy the interactive path's skip is a derivation from the filter. The model-driven leg the obligation asks for was not run (no Gemini credential; Q-49 pending).
**Implication for the spec:** §4.7: snapshots before every mutating call whoever approved it; restore scoped to the paths the run touched; restore is itself a decided effect. REQ-RUN-329.
**Outline delta:** CONFIRMS P4r1 F7 at the release tag and measures its counter-evidence; EXTENDS REQ-POS-707 with the scoped-restore rule.

### F13 — The separate dispatch-marker commit costs about 0.25 ms per at-most-once effect on the SQLite tier

**Claim:** Over five repetitions of 200 effects each, after a discarded warm-up, making the marker its own commit raised pre-dispatch latency from 408 µs to 661 µs at p50 (means of per-repetition medians), and the whole effect from 769 µs to 968 µs. That is about a quarter of a millisecond, one to several orders of magnitude below shell and network tool latencies (milliseconds to minutes).
**Status:** VERIFIED (provisional: one Linux VM)
**Evidence class:** measured-spike
**Evidence:** sheet §6.4 and §7; raw file `out/cost-2026-10-23T00:18:28Z.jsonl` (sha256 `025c30d7…`); consistent with R2 F4's 0.63 ms p50 per commit group on the same VM class.
**Retrieved:** 2026-10-23T00:18:28Z
**Counter-evidence:** p99 roughly doubled with the extra commit (1.8 ms → 2.9 ms means), dominated by `fdatasync` variance; macOS with `fullfsync` (R2 F21) will be slower (OBS-R3-001).
**Implication for the spec:** CG-2 is affordable; folding for re-executable classes is an optimisation, not a requirement. REQ-RUN-301.
**Outline delta:** none (sizes OL-112's cost).

### F14 — Hosted participants' effects can only be recorded and fenced through the box, not delivered with guarantees

**Claim:** A hosted participant dispatches its own tools, so Heniochos gets reported intents and results, gates only the requests the participant routes to it, and cannot pass keys, write markers or guarantee at-most-once delivery. H1 measured two consequences:
- Codex leaves an approved command running after `turn/interrupt`, so a host interrupt is not evidence that effects stopped.
- Effects inside a budget-crossing response had already run before the overshoot was known.
**Status:** VERIFIED (by the cited findings); the effect-model consequence is a derivation
**Evidence class:** measured-spike (via H1); derivation
**Evidence:** H1 F15 (b) (an approved `sleep 30 && touch slept.txt` kept running and wrote its marker, 3/3) and REQ-HST-137; H1 F6 (the crossing response's `Edit` was approved and executed before its usage was known, 9/9); H1 §3.5 rules 1–3 (reported versus mediated); A3 REQ-ARCH-106.
**Retrieved:** 2026-10-22T23:41:30Z
**Counter-evidence:** A participant that routes every tool call through a permission request (Codex under `untrusted`, H1 F15 (a)) gives Heniochos a decision per call, which is close to a native intent. It still does not give a marker or a key.
**Implication for the spec:** §7; REQ-RUN-350, REQ-RUN-351.
**Outline delta:** EXTENDS OL-033 (hosted black boxes share the ledger, but not delivery guarantees).

### F15 — Model calls recover as `observe`, unless the request enables provider-executed tools above `observe`

**Claim:**
- A model call changes no state outside the provider's billing, so re-calling after a crash mid-stream is safe and K1's `retry_step` already does it under budget, with replay serving recorded responses.
- A request that enables provider-executed tools (K3 records them as reported effects that "already ran at the provider") inherits the highest class among them. Re-calling a request whose provider-side tool can act externally could repeat that action.
**Status:** UNVERIFIED for provider behaviour (no provider-side action tool was exercised); the rule is a derivation
**Evidence class:** derivation
**Evidence:** K3 §4.3 stage 0 and §6.5 (provider-executed tools are recorded only; they already ran); K1 §5.7 (`retry_step`, budget-charged) and REQ-KRN-118; P7 F3 and REQ-POS-807 (a completed model step is never re-called; an interrupted stream continues or retries under budget); A4 REQ-SCOPE-319 (replay substitutes recorded outputs).
**Retrieved:** 2026-10-22T23:40:05Z–23:42:58Z
**Counter-evidence:** Most provider-executed tools today are searches and sandboxed code interpreters (`observe` or `pure`), for which the exception never fires. If no C0 surface enables an action-class provider tool, the rule costs nothing at C0.
**Implication for the spec:** §8.3; REQ-RUN-318; open question 9 (X3).
**Outline delta:** EXTENDS A3 open question 5 (R3's half answered).

### F16 — Durable before visible holds for effects only if the settle precedes every consumer that can act; pi-durable publishes only committed state, and the spike's "visible before settle" mutant was killed by 32 cells

**Claim:**
- A crash between the external action and its settle must leave no consumer holding the outcome.
- In pi-durable, "Only committed state is observable", and storage adopts a batch only after its commit returns.
- In the spike, no B4 run had a visible outcome before recovery (45 of 45), every run ended with exactly one visible outcome per effect, and the mutant that published before the settle was detected by 32 cells.
**Status:** VERIFIED
**Evidence class:** inspected-code; measured-spike
**Evidence:** `earendil-works/pi@936e5f40aede:packages/durable/src/session/session.ts#L100-L107` and `earendil-works/pi@936e5f40aede:packages/durable/src/session/session.ts#L690-L705` (adoption only after the storage commit); `earendil-works/pi@936e5f40aede:packages/durable/src/storage/sqlite/storage.ts#L187-L212`; R2 §3.5 (ordering rules: visible only after commit) and F12 (no reference to uncommitted blobs); K2 §6.4 H3 (handles printed only after commit); sheet §6.1 and §6.2 (M4).
**Retrieved:** pi 2026-10-22T23:48:39Z–23:50:41Z; spike 2026-10-23T00:14:40Z–00:15:50Z
**Counter-evidence:** Streaming UIs show tool output as it arrives. That is allowed only as ephemeral deltas marked non-authoritative (R2 REQ-RUN-241), which a crash may discard; the model never sees them.
**Implication for the spec:** CG-4; REQ-RUN-303; AC-R3-5.
**Outline delta:** CONFIRMS OL-119 for effects, with the consumer list it must cover.

---

## 3. Part R3-A — the effect lifecycle and the `EffectGate` (`effects`)

### 3.1 Responsibility and boundary

- **Owns.**
  - The effect lifecycle: its states, transitions and the six `effects.effect.*` kinds with their payloads (§3.6).
  - The commit-group rules around each external action (CG-1 … CG-6, §3.3), which refine R2 §3.5's per-tool-call groups.
  - The idempotency-key derivation and its binding to the recorded arguments (§4.4).
  - The recovery planner: the per-class plan recorded on every intent, in-doubt resolution, the `unknown` policy and the attempt cap (§4, §6).
  - The dispatch-time checks (lease, fence, cancellation) and compute fencing on takeover (§5).
  - Compensation orchestration as a saga of ordinary effects (§4.5) and probes (§4.6).
  - The `EffectGate` seam (refining A3 §5.2) and the effects conformance kit, whose core is the crash matrix (`docs/design/R3_artifacts/crash-matrix.csv`).
- **Does not own.**
  - Deciding: `DecisionPoint`, grants, policy, approvals and their channel (S3, S7).
  - Executing: tools (K3) through `ExecHandle` (S1, S2), and the kill itself.
  - The event store, the fence mechanism and the commit transaction (R2). R3 specifies the lease *semantics* that R2's run row carries (§5).
  - What a tool declares: K3's `EffectSpec`. R3 consumes it and proposes four additions (`probe`, the `key` and `snapshot` sources for compensation, `absenceSafe`; §8.1).
  - Terminal outcomes, guards and retry of model calls (K1); timers that wake idle runs (R5); fork, replay and snapshots (R4).
- **Boundary rule.** Nothing reaches the world unless its intent and its permit are durable (K1 INV-2) and, for at-most-once classes, its dispatch marker is durable under the current fence. Nothing about an effect's outcome is visible before its settle is durable. The effects part never re-dispatches an effect whose class forbids it. It re-executes only in-doubt effects of re-executable classes, which is recovery of one attempt, not a retry of a failure the model should see (K1 REQ-KRN-117 leaves side-effect retries to R3; §4.3 rule 5).

### 3.2 Alternatives considered

| Option | Precedent (source) | Verdict |
|---|---|---|
| Outcome-only records, written after the step | DBOS (R1 F6: "no intent row before a step"; steps "should be idempotent") | **Rejected.** Without a record before dispatch, recovery cannot tell "may have run" from "never ran" (F1). |
| One pre-dispatch group `[intended, decision, dispatched]` for every class | R2 §3.5 (the measured per-call shape) | **Kept for re-executable classes** (`pure`, `observe`, `idempotent` without preparation). **Rejected for `compensable` and `irreversible`:** in that group `dispatched` only means "decided", so a crash during an approval wait, a queue wait or a preparation would read as "may have run" and turn a safe re-dispatch into an `unknown` (F1, F3). |
| A separate dispatch commit for every class | pi-durable records its `execute` intent in a commit immediately before running the tool (F1) | **Rejected as universal.** It buys nothing where re-execution is safe and costs one commit per call (F13). |
| Two-phase commit with the external system | — | **Rejected.** Tools and APIs do not take part in 2PC. What targets offer is idempotency keys (A4 F18, Stripe), durable handles (K3 F14, MCP Tasks) and lookups, which §4.4–§4.6 use. |
| Withholding emissions until commit (output commit) | Cordis paper scope statement (P2 F25) | **Adopted in its degenerate form.** The decide group and the marker are durable before any emission, and Heniochos never rolls committed facts back, so there is nothing further to withhold. A C1 outbox for message-like effects makes them `idempotent` with a key (§4.3 rule 6). |
| An engine's journal (Temporal, Restate, DBOS, Vercel Workflow) as the effect runtime | R1 F20; P7 F32; Q-8 | **Rejected for the core** (Q-8). Engines are R6 adapters, and §4.3's delivery table is what they map onto. |
| Matching recorded effects by name (Cloudflare) or by call order (Workflow) | P7 F2, F26 | **Neither alone.** Effects take run-local ordinals from the fold (R2 F15), and replay matches `(ordinal, toolId, argsDigest)` (K1 REQ-KRN-109; K3 §8.4 rule 7). |
| **Chosen:** CG-1 decide group, dispatch marker (its own commit for at-most-once classes), optional durable handle, settle, resolve; a class-driven recovery plan recorded on the intent; leases with timer heartbeats and compute fencing | F1–F16 | **Adopted.** |

### 3.3 The lifecycle: states and commit groups

The brief's vocabulary maps onto the lifecycle as follows. *Intent* is `effects.effect.intended`, committed with its decision. *Prepared* is the state after preparation (a precondition read, a captured pre-image, the lease and cancellation checks), whose results are recorded on the dispatch marker. *Commit* is the external action, which may start only after the marker is durable. *Observed* is `effects.effect.settled`, and, for an `unknown` settle, `effects.effect.resolved`.

| State (derived by fold) | Entered by | Durable evidence | Leaves to |
|---|---|---|---|
| `intended` (transient) | CG-1 | `effects.effect.intended` + `authority.decision.recorded` | `pending_approval`, `permitted`, or `settled{denied}` in the same group |
| `pending_approval` | decision `ask` | `authority.approval.requested` (S3/S7) | `permitted` (permit), `settled{denied}` (deny or deadline default, K1 §5.8), `settled{abandoned}` (run ended) |
| `permitted` | decision `permit` | the decision, no marker | `dispatched` (CG-2), `settled{abandoned}` (cancel before dispatch, recheck denied) |
| `dispatched(n)` | CG-2 | `effects.effect.dispatched{attempt n, fence}` | `accepted(n)`, `awaiting_input(n)`, `settled`; after a crash: **in doubt** (§6) |
| `accepted(n)` (C1) | CG-3 | `effects.effect.accepted{handle}` | polled to `settled`; a forgotten handle falls back to in doubt |
| `awaiting_input(n, r)` (C1) | `effects.effect.input_required` | the input request (content) | `dispatched(n)` round r+1, or `settled` |
| `settled` | CG-4 | `effects.effect.settled{attempt, outcome}` | terminal, except outcome `unknown` |
| `settled{unknown}` | CG-4 after doubt, or a live unacknowledged cooperative stop (K3 §4.7 rule 3) | `outcome: 'unknown'` with a reason | `resolved` (CG-5), or stays unresolved and is listed at run close |
| `resolved` | CG-5 | `effects.effect.resolved{resolution, by}` | terminal |

**Commit-group rules.**
- **CG-1 (decide).** `effects.effect.intended` and `authority.decision.recorded` commit together, before any dispatch (K1 INV-2). An `ask` adds `authority.approval.requested`, and a `deny` adds `effects.effect.settled{denied}`, in the same group. A parallel batch's decide groups may be one commit.
- **CG-2 (dispatch marker).** `effects.effect.dispatched{attempt, fence, precondition?, preimageRef?, deadline}` is durable before the external action starts.
  - For `compensable` and `irreversible` it is **its own commit**, appended after every wait (approval, queue slot, preparation) and only after the lease and cancellation re-checks of §5.4 and §5.7.
  - For `pure`, `observe` and `idempotent` effects that need no preparation, it **may fold into CG-1** when the decision is an immediate permit and no wait intervenes. An `idempotent` effect with a precondition always has its own marker, because the precondition read is a preparation between the two commits.
  - A batch's markers may be one commit per wave (K3 §4.6 batches); a crash after it puts every call of the wave in doubt.
- **CG-3 (durable handle, C1).** A remote handle (an MCP task id, a remote job id) commits as `effects.effect.accepted` before anything polls it or shows the call as running (K3 F14: clients persist task ids).
- **CG-4 (settle).** `effects.effect.settled` commits before the outcome is visible to anything that can act on it: the next model request, the strategy, a parent run, the approval surface, or a subscriber. It may join the next pre-action group (R2 §3.5). Ephemeral progress deltas are exempt and non-authoritative (§3.6).
- **CG-5 (resolve).** `effects.effect.resolved` commits before the resolution is shown.
- **CG-6 (pure fold).** A `pure` effect that completes before any other effect is intended may commit CG-1, CG-2 and CG-4 as one group: nothing outside the run changed, so a crash before the group loses nothing. A `pure` effect that spans other effects (the code-mode `exec`, whose nested effects reference its ordinal, K3 §8.4) records CG-1 first.

**Answer to R2 open question 3 (first half).** `dispatched` needs its own durable commit before dispatch exactly for the at-most-once classes (`compensable`, `irreversible`) and for preparation-carrying `idempotent` effects. For the others, R2's single pre-dispatch group stands. The rule is about recovery, not cost: a separate marker is the only record that separates "never started" from "may have started" (F1), and only at-most-once classes recover differently in the two cases.

### 3.4 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// contracts — types only. Vocabulary ids recorded per run: 'heniochos/effect-class@1' (K3), 'heniochos/effect-lifecycle@1' (R3).
type EffectOrdinal = number                      // run-local, from the fold (R2 F15); text form `${runId}/e${n}`
type Attempt = number                            // 1-based, durable: the count of dispatch markers for the effect
type IdempotencyKey = `sha256:${string}`         // §4.4
type DeliveryMode = 'recompute' | 'at-least-once' | 'at-most-once'
type DoubtAction = 'recompute' | 'reexecute' | 'reexecute_keyed' | 'reexecute_precondition' | 'poll' | 'probe' | 'compensate' | 'surface'
type UnknownPolicy = 'surface' | 'ask' | 'fail'  // §4.3 rule 4

interface RecoveryPlan {                         // derived at intent time, recorded on the intent, never recomputed on resume
  delivery: DeliveryMode
  onDoubt: DoubtAction                           // the first applicable action of §4.2
  fallback?: 'compensate' | 'surface'            // when a probe is indeterminate
  onUnknown: UnknownPolicy                       // from the run's EffectPolicy by boundary
  maxAttempts: number                            // default 3 (§6.3 B7)
}

interface EffectIntent {                         // body of effects.effect.intended (K3 §9.4 fields plus R3's)
  tool: { id: ToolId; version: SemVer; surfaceName: string }; providerCallId?: string   // surface field, never a join key
  argsRef: ArtifactRef; argsDigest: ContentDigest                // the authoritative arguments (K3 AC-K3-6)
  effectClass: EffectClass; idempotency: 'natural' | 'precondition' | 'key' | 'none'
  boundary: 'none' | 'workspace' | 'host' | 'external'
  compensation?: { tool: ToolId; from: 'preimage' | 'result' | 'key' | 'snapshot'; absenceSafe: boolean }   // 'snapshot' is C1 (§4.7)
  probe?: { tool: ToolId; by: 'key' | 'handle' | 'args'; consistency: 'read-your-writes' | 'eventual' }
  key: IdempotencyKey; recovery: RecoveryPlan
  requiresDigest: Digest; timeoutMs: number; stop: 'hard' | 'cooperative'     // K3 §4.7
  parentEffect?: EffectOrdinal; nestedOrdinal?: number                         // code mode (K3 §8.4)
  compensates?: EffectOrdinal; probes?: EffectOrdinal                          // helper effects (§4.5, §4.6)
  repeatOf?: EffectOrdinal                                                     // the unresolved unknown this call repeats (§4.3 rule 4)
  directive: DirectiveRef                                                      // K1 §7.1 (R2 REQ-RUN-212)
}
type EffectOutcome =
  | CallOutcome                                                                // K3 §4.4: denied, ok, tool_error, timeout, cancelled, unknown
  | { kind: 'abandoned'; reason: 'cancelled' | 'approval_expired' | 'recheck_denied' | 'run_ended' }   // R3: never dispatched
interface Resolution {
  resolution: 'applied' | 'not_applied' | 'compensated' | 'unresolved'
  by: 'probe' | 'late_result' | 'reexecution' | 'principal' | 'compensation' | 'run_close'
  evidence?: EventRef; result?: ArtifactRef
}

interface EffectGate {                           // refines A3 §5.2 `EffectGate { begin, settle }`
  begin(i: EffectIntent, d: DecisionRecord): Promise<EffectTicket>          // CG-1 → { effect, key, plan, folded }
  dispatch(t: EffectTicket, p?: Preparation): Promise<DispatchPermit>       // CG-2; refuses 'superseded' | 'cancelled' | 'lease_low'
  accept(t: EffectTicket, h: { handleRef: ArtifactRef; probe: 'mcp.tasks' | `_${string}`; ttlMs?: number }): Promise<void>   // CG-3 (C1)
  inputRequired(t: EffectTicket, r: { round: number; requestRef: ArtifactRef }): Promise<void>                              // C1
  settle(t: EffectTicket, o: EffectOutcome): Promise<SettleReceipt>         // CG-4; exactly one per effect
  resolve(e: EffectOrdinal, r: Resolution): Promise<void>                   // CG-5; only after a settled unknown
  recover(o?: { dryRun?: boolean }): Promise<RecoveryReport>                // after takeover (§6.2)
  run<T>(i: EffectIntent, d: DecisionRecord, exec: (p: DispatchPermit) => Promise<T>): Promise<EffectOutcome>   // begin + dispatch + settle
}
interface DispatchPermit {
  effect: EffectOrdinal; attempt: Attempt; key: IdempotencyKey; fence: Fence
  deadline: Instant; signal: AbortSignal                                     // aborted on cancel or lease loss (§5.4)
  precondition?: { pre: Digest; post?: Digest }                              // recorded, never recomputed on re-execution
  progress(p: { note?: string }): void                                       // ephemeral heartbeat (§5.6)
}
interface Preparation { precondition?: { pre: Digest; post?: Digest }; preimage?: ContentInput; compensationInputs?: ContentInput }
interface RecoveryReport {
  actions: { effect: EffectOrdinal; boundary: BoundaryId; action: DoubtAction | 'dispatch' | 'none' | 'pending'; attempt?: Attempt }[]
  unresolved: EffectOrdinal[]
}
interface EffectPolicy {                         // per run; recorded in the plan bindings (R2 §3.5)
  onUnknown: Record<'none' | 'workspace' | 'host' | 'external', UnknownPolicy>   // default 'surface' everywhere
  maxAttempts: number                            // default 3
  foldMarkers: boolean                           // default true (CG-2)
  compensateOnCancel: 'never' | 'turn' | 'run'   // default 'never' (§4.5)
}
declare function createEffectGate(o: { writer: RunWriter; reader: LedgerReader; lease: RunLease;
  decide?: DecisionPoint; policy?: Partial<EffectPolicy>; clock?: MonotonicClock }): EffectGate
```

### 3.5 Standalone-adoption story (a hand-rolled loop that adopts only `ledger` and `effects`)

```ts
const ledger = await openLedger({ store: sqliteStore({ path: '~/.heniochos/ledger.db' }) })
const { writer, lease } = await ledger.acquire(runId, { leaseMs: 30_000 })      // §5.2: creates or takes over the run
const fx = createEffectGate({ writer, reader: ledger.reader(), lease, policy: { onUnknown: { external: 'ask' } } })
await fx.recover()                                   // first thing after any start: settle or re-run what a crash left in doubt
const out = await fx.run(
  { tool: { id: '_acme.email.send', version: '1.0.0', surfaceName: 'send_email' }, argsRef, argsDigest,
    effectClass: 'idempotent', idempotency: 'key', boundary: 'external', /* … */ },   // the provider deduplicates by key
  { verdict: 'permit', by: '_acme.policy' },        // the loop's own decision, recorded as authority.decision.recorded
  (p) => sendEmail(args, { idempotencyKey: p.key, signal: p.signal }))
// out is a typed EffectOutcome. After a crash, fx.recover() re-sends with the same key and the provider returns the saved
// response. Declared 'irreversible' (a provider without trusted deduplication), the same call would settle 'unknown' instead.
```

- **What the loop gets** with no kernel, tools or authority part: durable intents and markers, idempotency keys from ledger identity, typed `unknown` instead of silent duplicates, crash recovery by class, a lease with a timer heartbeat and a fence against a second process, and the conformance kit's crash matrix (AC-R3-2).
- **What it loses:** enforced authority (its own decision is recorded but not mediated), the call pipeline's typed classes (it declares the class itself), and budgets.
- **Without a ledger** the gate cannot exist: durability is the point. A loop that wants only the vocabulary imports the types from `contracts`.

### 3.6 Data model and ledger events

| Kind | Owner | When | Key payload | Group | Durability / retention | Tier |
|---|---|---|---|---|---|---|
| `effects.effect.intended` | effects | a validated, admitted call (K3 §4.3 stage 7) | `EffectIntent` (§3.4); `argsRef` content | CG-1 | dur / audit | C0 |
| `effects.effect.dispatched` | effects | immediately before each attempt's external action | `attempt`, `fence`, `precondition?`, `preimageRef?` (content), `deadline`, `round?` | CG-2 | dur / audit | C0 |
| `effects.effect.accepted` | effects | a durable remote handle exists | `attempt`, `handleRef` (content: task ids may be bearer tokens, K3 F14), `probe`, `ttlMs?` | CG-3 | dur / replay | C1 |
| `effects.effect.input_required` | effects | a multi round-trip or task input request (K3 §7.6) | `attempt`, `round`, `requestRef` (content) | own group, before routing to the principal | dur / audit | C1 |
| `effects.effect.settled` | effects | the outcome is known, or recovery declares doubt | `attempt`, `outcome` (§3.4), `resultRef?`, `spill?`, `stop?`, `alreadyApplied?`, `via?: 'probe' \| 'handle'`, `reason?` | CG-4 | dur / audit | C0 |
| `effects.effect.resolved` | effects | an `unknown` settle is resolved, or listed unresolved at run close | `Resolution` (§3.4) | CG-5 | dur / audit | C0 |

- **Envelope use (R2 §3.5).** `scope.effect` is the ordinal. `correlationId` is the text form of the ordinal, so R2's partial unique index enforces one intent per effect (R1 REQ-RUN-103). `idempotencyKey` is set on the intent. `disposition` takes `intended`, `dispatched`, `accepted`, `settled`, `unknown` or `resolved`. A settle written by recovery about an earlier attempt carries `mediation: 'reconstructed'`.
- **Uniqueness (store conformance, with R2 REQ-RUN-207).** One `dispatched` per (run, effect, attempt), one `settled` per (run, effect) and one `resolved` per (run, effect), as partial unique indexes. The spike enforced exactly these (sheet §2).
- **Content.** Arguments, results, pre-images, remote handles, probe evidence and input requests are captured content by reference (R2 D7, REQ-RUN-210). `argsDigest` is a keyed content digest, compared only within the run's erasure scope (R2 F13).
- **Volume.** A folded re-executable call is R2's measured two groups and five events (R2 F11). An at-most-once call adds one group and one event. A recovered attempt adds a marker and a settle. Probes and compensations are ordinary effects.
- **What is not an event.** Lease renewals (§5.2) and progress heartbeats (§5.6) are not appended. Progress may be published as an ephemeral delta on P-live, tagged with the last committed position (R2 REQ-RUN-241), and is never authoritative.

### 3.7 State transitions (one effect)

```mermaid
stateDiagram-v2
  [*] --> intended: CG-1 intended + decision
  intended --> settled_denied: deny (same group)
  intended --> pending_approval: ask
  intended --> permitted: permit
  pending_approval --> permitted: approval permit (re-checked, bound to argsDigest)
  pending_approval --> settled_denied: deny / deadline default
  pending_approval --> abandoned: run ended
  permitted --> abandoned: cancel before dispatch / recheck denied
  permitted --> dispatched: CG-2 marker (lease, fence, cancel re-checked)
  intended --> dispatched: folded marker (re-executable classes, immediate permit)
  dispatched --> accepted: CG-3 durable handle (C1)
  dispatched --> awaiting_input: input_required (C1)
  awaiting_input --> dispatched: input supplied (next round)
  accepted --> settled: polled terminal state
  dispatched --> settled: outcome known (CG-4)
  dispatched --> in_doubt: crash or lost lease (derived at resume)
  accepted --> in_doubt: handle forgotten by the target
  in_doubt --> dispatched: re-execute / probe not applied (attempt n+1, cap)
  in_doubt --> settled: recompute / probe applied / poll
  in_doubt --> settled_unknown: no safe action, or compensation needed
  dispatched --> settled_unknown: live cooperative stop not acknowledged
  settled_unknown --> resolved: probe / late result / re-execution / principal / compensation
  settled_unknown --> unresolved: run close
  settled --> [*]
  settled_denied --> [*]
  abandoned --> [*]
  resolved --> [*]
  unresolved --> [*]
```

### 3.8 Producers and consumers

| Direction | Part (A3 id) · owner | What crosses |
|---|---|---|
| `effects` consumes | `ledger` · R2 | `RunWriter.append` (fenced, atomic), `LedgerReader` fold, the run lease (§5) |
| | `tools` · K3 | the effect spec per call (class, idempotency, compensation, probe, boundary), `CallOutcome`, placement-derived stop kind |
| | `authority` · S3/S7 | decisions, approval state, a `recheck` on resume (§6.2 step 4), decisions for probes and compensations |
| | `sandbox` · S1/S2 | the process-group or session kill used by compute fencing (§5.5) |
| | `kernel` · K1 | the `dispatch`, `invoke` and `exec_code` directives; cancellation state at each wave |
| Consumers of `effects` | `kernel` · K1 | `EffectOutcome` per call; the in-doubt list at resume (K1 §6.3 row 27); `abandoned` |
| | `context` · K2 | model-visible renderings of `unknown`, `abandoned` and rollbacks; rewind receipts list settled effects (K2 §6.6 E3) |
| | `authority` · S3 | `repeatOf` on a proposal that repeats an unresolved unknown (§4.3 rule 4) |
| | R4 | the per-class replay rule (§4.2) and the recorded recovery plans |
| | `trace`, `evals`, `experiments` · T1, E1, E2 | effect spans with attempts and dispositions; unresolved effects as not-scorable causes (`failed/unresolved_effects` is `infrastructure`, K1 §6.1) |
| | `hosting` · H1 | the vocabulary and `unknown` derivation for reported effects (§7) |
| | `engine-adapters` · R6 | the delivery table (§4.3) as the mapping target |

### 3.9 Failure and recovery

Recovery is §6 in full: the derivation of `unknown`, the ordered recovery procedure, the boundary × class table and the walkthroughs. Two failure classes belong to the gate itself:
- **Seam faults.** A gate call that throws, or an executor that never resolves, is bounded by the permit's deadline and signal. A gate fault is K1's `failed/seam_fault` with seam `effects` (K1 REQ-KRN-123).
- **Store errors.** An append refused `superseded` or `unavailable` stops the writer (§5.4). The effect is left exactly as the last durable group describes it, which is always one of the table's boundaries.

### 3.10 Authority and security obligations

1. **Every dispatch is permitted.** That includes recovery re-dispatches, probes and compensations, which are effects and pass `DecisionPoint` (S3 may pre-authorize declared probes and compensations of admitted tools).
2. **Recovery uses the recorded arguments.** A re-dispatch presents the intent's `argsRef` and is refused if its digest differs (P7 REQ-POS-806). Decisions are re-checked on resume, and an approval binds to the arguments' digest (P6 REQ-POS-603).
3. **Recovery never widens authority.** It uses the recorded requirements and never adds a capability. A probe is `observe` and needs only what the tool's probe declares.
4. **Idempotency keys are identifiers, not secrets.** They derive from ledger identity (§4.4), so a tool must never treat a key as an authorization token. Remote handles, which may be bearer tokens (K3 F14), are captured content.
5. **Unknowns stay explicit.** An unresolved `unknown` is never coerced to success or failure (OL-118). It is listed at run close and in P-audit, and a repeat of it is flagged to authority (`repeatOf`).
6. **Compute fencing kills only the run's own executions** (§5.5): the run's sandbox process group or remote session, never anything else on the host.

### 3.11 Resource expectations

- **Commits.** One extra commit per at-most-once effect: pre-dispatch latency 0.66 ms against 0.41 ms at p50 (means of five per-repetition medians) on this VM's SQLite tier, about 0.25 ms (F13), set against tool latencies of milliseconds to minutes. Re-executable calls keep R2's measured two groups.
- **Recovery.** A fold of the run (R2 F10: 15–20 ms for a 200-step run) plus one action per in-doubt effect. In the spike the whole recovering process, Node start-up included, took 63 ms on average (51–96 ms over 465 runs; sheet §7).
- **Lease.** One conditional `UPDATE` per run every `leaseMs / 3` (default 10 s); no events.

### 3.12 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-R3-1 | Crash matrix: for every executable cell of `crash-matrix.csv` (93 of 99; 6 are n/a by rule), killing the process with SIGKILL at the boundary and recovering yields the row's final state, attempt count, world state and exactly one visible outcome, on every store adapter. The spike is the seed (F4). | fixture-verified | C0 (C1 rows: B3h, input rounds) |
| AC-R3-2 | The same matrix passes for a hand-rolled loop that adopts only `ledger` and `effects` (§3.5), with no kernel or `tools` installed. | fixture-verified | C0 |
| AC-R3-3 | Oracle strength: each named mutant of the kit (irreversible re-executed; key per attempt; visible before settle; compensation skipped; no dispatch marker; attempt cap in memory) is killed by at least one cell (F4). | fixture-verified | C0 |
| AC-R3-4 | At-most-once: across all crash injections and the concurrent-resume storm, no `compensable` or `irreversible` effect is applied twice when compute fencing is on (F6). | fixture-verified | C0 |
| AC-R3-5 | Durable before visible: after a crash between the external action and the settle, no model request, subscriber or parent has seen the outcome; after recovery each outcome is visible exactly once (F16). | fixture-verified | C0 |
| AC-R3-6 | A pending approval survives a crash, resumes as `awaiting_decision`, and its permit leads to exactly one dispatch with the recorded arguments. | fixture-verified | C0 |
| AC-R3-7 | Live: the C0 reference-agent leg kills the harness process with SIGKILL during a sandboxed `shell` call and during an `edit`, resumes, and records `unknown` for the shell and `ok{alreadyApplied}` or a fresh apply for the edit, with typed outcomes on the ledger (X4 places it in the live plan). | live-executed | C0 |
| AC-R3-8 | The effects part's docs page and the §3.5 adoption example are published with the part. | public | C0 |

### 3.13 Tier hypothesis, build round and theses

- **C0 (build round 1):** the lifecycle and kinds except `accepted` and `input_required`; CG-1, CG-2, CG-4, CG-5, CG-6; recovery for all five classes with `surface` as the default unknown policy; keys; the run lease with timer heartbeat, dead-holder fast path and local compute fencing; the attempt cap; the crash-matrix kit.
- **C1:** `accepted` and polling (MCP Tasks, K3 §7.6), input rounds, probes, compensation sagas and `compensateOnCancel`, `ask` and `fail` unknown policies wired to S7, per-call workspace snapshots (§4.7), remote-sandbox compute fencing (S2), the server-tier lease on the database clock.
- **C2:** durable progress checkpoints for resumable effects (§5.6).
- **Theses:** see §10.

---

## 4. Part R3-B — effect classes, delivery semantics, idempotency keys, compensation and probes

### 4.1 The vocabulary: K3's five classes are accepted

`heniochos/effect-class@1` (`pure`, `observe`, `idempotent`, `compensable`, `irreversible`) is accepted as K3 defined it (K3 §3.4), with its order of caution, its ceiling rule for per-call classifiers and its `irreversible` default for unknown or foreign tools (F2). `observe` is not folded into `pure`, for two reasons:
1. **Records before dispatch.** A `pure` effect needs no record before it runs (CG-6), because nothing outside the run changes. An `observe` effect does: a read can be an emission (a GET to an attacker-chosen URL carries data out; P2 F25's emission vocabulary), and P-audit records reads (R2 §6.3). Folding the two would either let reads run unrecorded or force a pre-dispatch commit on every pure computation.
2. **Replay.** `pure` may be recomputed on replay; `observe` must be served, because the world may have changed (K3 F2). R4 consumes this split.

Timeouts do not separate them: neither settles a live cooperative stop as `unknown` (K3 §4.7 rule 3). K3's fallback mapping (`observe` → `pure` plus a replay flag) would keep reason 2 and lose reason 1.

Two refinements, both inside K3's contract:
- **`idempotent` requires a mode.** A tool of class `idempotent` must declare `idempotency` as `natural`, `precondition` or `key`, never `none`; the registry refuses the combination (§8.1). A tool whose repeat-safety rests on nothing is `compensable` or `irreversible`.
- **A key on a riskier class is defence in depth.** A `compensable` or `irreversible` tool may still receive and forward the effect's key (for example to an unadmitted MCP server that claims `idempotentHint`). Recovery never relies on it: the class, not the key, decides delivery.

### 4.2 The class table (what R3 does with each class)

| Class | Delivery | Idempotency modes | Dispatch marker | Doubt action (first applicable) | Replay rule (R4) | `unknown` arises | Typical tools |
|---|---|---|---|---|---|---|---|
| `pure` | recompute; observation exactly once | — | may fold into CG-1; CG-6 may fold everything | recompute | recompute or serve; both must agree | never | `submit`, JSON transforms, the code-mode `exec` body |
| `observe` | at-least-once execution; exactly-once observation | — | may fold | re-execute (attempt n+1) | serve the recorded result | never | `read`, `glob`, `grep`, `web_fetch` (GET), admitted read-only MCP tools, probes |
| `idempotent` | at-least-once dispatch; effectively-once world change | `natural`, `key`, `precondition` (required) | may fold, except `precondition` (preparation between the commits) | re-execute with the same arguments, the same key, or the recorded precondition | serve | only from a live unacknowledged cooperative stop; resolved by same-key re-execution (§6.3 B8) | `write`, `edit`, `apply_patch` (precondition); keyed HTTP APIs; admitted `idempotentHint` MCP tools (natural); compensations |
| `compensable` | at-most-once dispatch; on doubt, confirm or compensate | `none` (a key may be forwarded, not relied on) | own commit | probe if declared → compensate if absence-safe and drawn from a pre-image, a key or a snapshot → surface | serve | doubt after a crash or lease loss; a live unacknowledged stop | package tools with a declared undo tool; create-with-client-token APIs |
| `irreversible` | at-most-once dispatch; on doubt, confirm | `none` (a key may be forwarded, not relied on) | own commit | probe if declared → surface | serve | doubt after a crash or lease loss; a live unacknowledged stop | `shell` by default, browser actions, unadmitted MCP tools, `spawn` |

**The planner** derives one `RecoveryPlan` per intent, deterministically, and records it on the intent, so a resume acts on the plan the effect was dispatched under rather than on today's tool definition (K3 §3.9). The order:
1. A durable handle is recorded → **poll** it, never re-call (any class; K3 REQ-KRN-439).
2. `pure` → **recompute**.
3. `observe`, `idempotent` → **re-execute** as attempt n+1, with the same key or the recorded precondition.
4. `compensable` or `irreversible` with a declared probe → **probe**. *Applied:* settle with the probe's evidence. *Not applied:* dispatch attempt n+1, which is still at most one application because the probe showed attempt n did not apply and compute fencing guarantees it cannot apply later (F6). *Indeterminate* (the probe itself hit the cap): go to step 5.
5. `compensable` whose compensation is absence-safe and draws from a pre-image, the key or a snapshot → settle `unknown`, run the compensation as a new decided effect, resolve `compensated`.
6. Otherwise → settle `unknown` and apply the run's `onUnknown` policy (§4.3 rule 4).

**Answer to K3 open question 1 (delivery per class).** It is the "Delivery" column, with the rules below.

### 4.3 Delivery semantics

1. **At-least-once, effectively once (`observe`, `idempotent`).** An attempt may run more than once across crashes. The world changes at most once because of the declared mode (a natural repeat, the target deduplicating by key, or the recorded precondition). The model and every other consumer see exactly one recorded outcome, because the settle is durable before anything sees it (CG-4, F16).
2. **At-most-once (`compensable`, `irreversible`).** The dispatch marker is committed under the current fence before each attempt. No attempt n+1 is made without evidence that attempt n did not apply, and compute fencing (§5.5) ensures that an older attempt cannot apply after the evidence was taken.
3. **Confirmation.** Doubt about an at-most-once effect is resolved only by evidence (a probe, a durable handle, a late result, a principal's attestation) or by compensation, never by assumption.
4. **The `unknown` policy.**
   - `surface` (the default at C0, every boundary): the call is answered with a typed `unknown` result. For example: "`send_email` was dispatched before a restart and may or may not have run; check before repeating it." The run continues. A later proposal with the same tool and argument digest carries `repeatOf` to `DecisionPoint`, and S3 decides its default (R3 proposes `ask` for `compensable` and `irreversible`; open question 1).
   - `ask` (C1, through S7): the principal attests "applied" or "not applied", which resolves the effect `by: 'principal'`.
   - `fail`: the run ends `failed/unresolved_effects` with cause `infrastructure` (K1 §6.1).
   - Deployments set the policy per boundary. An unattended run with external effects would set `external: 'ask'` or `'fail'`.
5. **Retries of failures.** The effects part does not retry a settled `tool_error` by default; the model sees it (K1 REQ-KRN-117). A tool may declare `retry: { maxAttempts, on: ToolErrorClass[] }` for re-executable classes only (C1). Each retry is a new attempt with a new marker and the same key. Engines retry steps at least once by default (Cloudflare 5 attempts, Vercel Workflow up to 4; P7 F2, F27), and Heniochos limits that to classes where a repeat is safe.
6. **Outbox (C1).** An emission to a target that deduplicates by key (a webhook receiver, a queue) is declared `idempotent` with `key`, and at-least-once delivery with the key gives exactly-once processing at that target. A target that does not deduplicate stays at-most-once.
7. **No exactly-once execution claim.** Heniochos promises at-most-once application, or an effectively-once world change, plus exactly-once observation. It never promises that an external action ran exactly once (A4 REQ-SCOPE-319's reconstruction rule applied to effects).

### 4.4 Idempotency keys

- **Derivation.** `key = sha256(JCS({ runId, effect }))`, written `sha256:<hex>`, which is R2 §3.5's default (F5). The key is:
  - stable across attempts (the attempt number is not an input);
  - stable across writers and takeovers (the fence is not an input);
  - deterministic from the fold (the ordinal is assigned from folded state);
  - unique per effect, within and across runs (the run id is a UUIDv7).

  A fork is a new run, so its new effects get new keys, while effects inherited from the parent's prefix are served and never re-executed (R4 confirms; open question 5).
- **Binding.** The key is bound to the intent's `argsDigest`. A dispatch whose arguments differ is refused, which is Stripe's rule that reusing a key with different parameters is an error (A4 F18).
- **Delivery to the target.** The permit carries the key. A tool with `idempotency: 'key'` must forward it, as an `Idempotency-Key` header or the API's own field, or for MCP only through an admitted server's mapping (K3 §7.7; S6).
- **Model re-proposals are new effects.** A re-proposal gets a new ordinal and a new key. That is why recovery re-executes an in-doubt `idempotent` effect itself, under its own key, rather than handing it to the model (§6.3 B8), and why a repeat of an unresolved `unknown` is flagged (`repeatOf`).
- **Not the submission key.** Run-input idempotency (operation ids, K1 REQ-KRN-121; P3 REQ-POS-306) is K1's and is separate.
- **Evidence.** Cloudflare hands `<runId>:<stepName>` to every attempt (P7 F2); Vercel Workflow hands step code no key (P7 F27); the spike's mutant that made keys per attempt was killed by 15 cells (F4).

### 4.5 Compensation

- **Declaration** (on the tool, K3 `EffectSpec` plus R3's fields, §8.1): `compensation: { tool, from: 'preimage' | 'result' | 'key' | 'snapshot', absenceSafe }`. `absenceSafe` means that compensating an effect that never applied is a no-op.
- **A compensation is an ordinary effect.** It has an intent with `compensates: e`, a decision by `DecisionPoint`, a marker and a settle. It must be `idempotent`, because recovery must be able to re-execute it; the registry refuses a non-idempotent tool as an automatic compensation (F8).
- **When it runs automatically.**
  - In-doubt recovery of a `compensable` effect (§4.2 step 5).
  - `compensateOnCancel` (opt-in, default `never`): on cancel, compensable effects of the scope (`turn` or `run`) are compensated in reverse settle order, child runs bottom-up (K1 §5.10, REQ-POS-322).

  Never otherwise: a settled `ok` effect is what the agent meant to do. Compensation is application-specific, may not restore the original state, and high-impact undo is a principal's decision (F8).
- **`from: 'result'`** cannot compensate an in-doubt effect, which has no result, so such tools recover as `irreversible` (§4.2 step 6).
- **Saga outcome.** A compensation that hits the attempt cap leaves the original `resolved{unresolved, by: 'compensation'}` and surfaces it, with the failure recorded (F8: "manual intervention is the only way").
- **Edits' pre-images (K3 open question 1, last sub-item).** Not used automatically. `edit`, `write` and `apply_patch` are `idempotent` with `precondition`, so an in-doubt edit converges by re-execution (`alreadyApplied` or a fresh apply). The pre-image captured on the marker serves a principal's undo, a K2 rewind that restores the workspace (R4, S2), and `compensateOnCancel`.

### 4.6 Probes

- **Declaration:** `probe: { tool, by: 'key' | 'handle' | 'args', consistency }`. The probe tool is `observe` and returns `applied`, `not_applied` or `indeterminate`, plus the result when applied.
- **Execution.** A probe is a helper effect (`probes: e`), decided and re-executable, under the attempt cap. A capped probe is `indeterminate`.
- **Consistency.** A probe declares `consistency: 'read-your-writes' | 'eventual'`. An eventual probe's "not applied" counts as `indeterminate`, because a write may not be visible yet.
- **Soundness needs compute fencing.** "Not applied" is true only if no older attempt can still apply. The spike's unfenced arm applied a compensable effect twice in every repetition: the probe saw nothing, recovery re-dispatched, and the superseded writer's slow call then landed (F6).
- **Examples.** A payment API's lookup by idempotency key; "does a message with client token T exist?"; for workspace effects, the sandbox's write log (S1/S2 capability, open question 3).

### 4.7 Workspace snapshots and scoped restore (C1; P4r1 REQ-POS-707 and OBS-P4r1-003)

- **What a snapshot buys.** A per-call workspace snapshot taken at preparation turns an effect whose boundary is `workspace` into a compensable one (`from: 'snapshot'`). `shell` without network can then be undone; `shell` with network (boundary `external`) stays `irreversible`, because the emission has already left.
- **Rules.**
  1. With `snapshotBefore: 'mutating'`, a snapshot precedes every call whose class is above `observe`, whoever approved it. Gemini CLI's interactive path checkpoints only edit calls that reached the approval prompt and never shell commands (F12).
  2. Restore is **scoped to the paths the run's effects touched**: the `fs.write` requirement scopes, plus the sandbox's write log for `shell` where the backend provides one. It never cleans the whole workspace: Gemini CLI's whole-project `git restore` plus `git clean -f -d` deleted a file the user created after the snapshot and reverted the user's own edit, in 5 of 5 runs (F12).
  3. A restore is itself an effect: decided, recorded and idempotent.
- **Tier.** C1, because it needs S2's snapshot kinds and S1/S2's write log. C0 has pre-images for the typed file tools only.

---

## 5. Part R3-C — leases, fencing, heartbeats and takeover

### 5.1 Responsibility and boundary

R2 owns the fence (the writer epoch checked by the commit's compare-and-set) and `takeover(runId, expected)`, and leaves "when" to R3, R4 and R5 (R2 §3.3). R3 specifies the **lease** that decides when a takeover is allowed, the **heartbeat** that keeps it, what a writer does when it loses it, and **compute fencing**, without which ledger fencing does not protect at-most-once effects (F6). R4 owns what a resumed run does after the effects are recovered. R5 owns waking runs that no process is driving.

### 5.2 The run lease and its timer heartbeat

- **Lease record** (on R2's `runs` row): `fence`, `holder: { host, pid, processStart, instance }` and `expiresAt`, as a store-clock instant (the database server's clock on the server tier, so client clock skew cannot extend a lease).
- **Acquire.** Creating a run takes fence 1 and a lease. Resuming takes it over (§5.3).
- **Heartbeat.** A timer in the holder's process renews the lease every `leaseMs / 3` with `UPDATE runs SET expires = now + leaseMs WHERE run = ? AND fence = ?`. It is independent of loop iterations, so a 30-minute command or an hours-long approval wait never outlives the lease while the process is alive (A4 F18). A renewal is not an event.
- **Defaults:** `leaseMs` 30 s and renewal every 10 s on the local tier. The server tier's defaults come with L5 and U4.
- **Why a timer and not a lease sized to the longest effect.** Cloudflare sizes each claim to the step timeout plus 30 s of slack and refreshes it per step, so "no policy-respecting step can outlive the claim" (F7). That works when steps have short declared timeouts, but Heniochos tools may run for 30 minutes (K3 §6.4) and approvals for hours, and a lease that long would delay every crash recovery by as much. Temporal's server, for its part, detects a dead worker only through timeouts and asks long activities to heartbeat (F7). A short lease with a timer heartbeat, plus the dead-holder fast path (§5.3), gives fast takeover without capping effect duration. The spike took over an expired 600 ms lease after 537–575 ms (F7).

### 5.3 Takeover

A recovering process may take a run over when one of these holds:
1. the lease has expired (store clock);
2. the holder released it (a clean stop);
3. the holder is a dead process on the same host: the pid is gone, or it belongs to a process with a different start time (the **dead-holder fast path**, so a crashed local CLI resumes at once rather than after `leaseMs`);
4. an operator forces it (recorded with the operator's identity).

The takeover is R2's compare-and-set raising the fence (`fence := expected + 1`). It is recorded as `ledger.run.resumed{fence, previousFence, reason: 'lease_expired' | 'released' | 'holder_dead' | 'operator'}`. Two racing recoverers serialize on the compare-and-set: one wins, and the other sees a live holder and waits, or exits `held`. In the spike's storm of four simultaneous recoverers there were four sequential takeovers per run (one `holder_dead`, then three `released`), exactly one settle per effect, and no duplicate application (F6, sheet §6.3).

### 5.4 A lost lease is a hard stop

A holder that loses its lease stops. "Lost" means a renewal or an append refused because the fence was raised, or renewals failing (store unreachable) for longer than `leaseMs`. The stop proceeds in order:
1. No new dispatch marker is attempted. Every marker append is fence-checked anyway, so a stale writer cannot start an effect after a takeover: the spike's stalled writer was refused at its marker in 15 of 15 runs (F6).
2. In-flight effects get their permit's signal aborted (cooperative), then a hard kill through the sandbox after `graceMs` (K1 §5.10).
3. The driver stops as `superseded` or `ledger_unavailable` (K1 REQ-KRN-131) and appends nothing more.

**Pre-dispatch lease check.** Before committing a marker for an at-most-once effect, the writer renews first if less than `leaseMs / 3` of its lease remains. A writer that cannot renew does not dispatch. This narrows the window in which a takeover could land between the marker and the call; the fence on the marker append, not this check, is the guarantee.

### 5.5 Compute fencing

**Ledger fencing stops a stale writer's appends, not its in-flight calls** (F6; Kleppmann's point that storage must reject a stale token, via A4 F18). On takeover, before recovering any in-doubt effect, the new holder stops the previous holder's executions:
- **Same host:** kill the previous holder's process tree, or the run's sandbox process group or cgroup (S1). Its children die with it, because S1 launches commands with `--die-with-parent` (K3 §4.7).
- **Remote sandbox or executor (C1):** fence the session. The session accepts a generation, refuses requests from an older one, and stops their running work (open question 3, S2).
- **Hosted participants:** kill the participant's process tree through the box (H1 REQ-HST-137), §7.

Without it, a probe-based recovery is unsound. In the spike's unfenced arm, a compensable effect was applied twice in 5 of 5 runs: the probe saw nothing, recovery re-dispatched, then the stale call landed. With compute fencing it was applied once in 5 of 5 (F6). Keyed `idempotent` effects survive the race through the target's deduplication. An `irreversible` effect without a probe stays `unknown` either way, but the stale call may still land after recovery has recorded `unknown`, which compute fencing prevents.

When compute fencing cannot be applied (a remote target with no session fence, a holder on another host that cannot be reached), the recovering writer must **wait for the previous attempt's deadline**, recorded on the marker, before probing or re-dispatching an at-most-once effect. Re-executable classes may proceed at once.

### 5.6 Effect progress heartbeats and deadlines

- **Deadlines are recorded.** Each marker records the attempt's `deadline` (dispatch time plus the tool's clamped timeout, K3 §4.7). An approval request records `requestedAt` and its deadline (K1 §5.8). On resume, deadlines are compared against the clock, so expiry is enforced even when no process was alive at the time (K1 §6.3 row 21). At C0, live deadlines are in-process timers. At C1, R5's durable timer table wakes idle runs whose deadlines pass (P7 REQ-POS-804).
- **Progress heartbeats** (`permit.progress()`) are ephemeral. They reset only the tool's own inactivity timeout (`idleMs`, K3 §4.7 rule 5), never K1's no-progress guard, and are published on P-live at most.
- **Durable progress checkpoints (C2).** Temporal lets an activity's last heartbeat details seed its next attempt "as a periodic checkpoint mechanism" (F7). A resumable `idempotent` effect, such as a long download or a multi-file migration, could record `effects.effect.checkpointed{attempt, detailsRef}` and receive it on re-execution. This is deferred to C2 because no C0 tool needs it.

### 5.7 Cancellation is re-checked at each wave

Before committing each wave's dispatch markers (a K3 batch, or a single call), the effects part re-reads the run's cancellation and interrupt state: the fold plus the pending interrupt queue (K1 §5.10). If a cancel is pending, the wave's effects settle `abandoned{reason: 'cancelled'}` without dispatch. In-flight effects follow K1's propagation (cooperative, then hard), and an unacknowledged cooperative stop of a class above `observe` settles `unknown` (K3 §4.7 rule 3). That is OL-112's "cancellation re-checked at each wave" at effect granularity.

### 5.8 Interfaces

```ts
// ledger store (R2) carries the record; R3 specifies the semantics
interface LeaseHolder { host: string; pid: number; processStart: Instant; instance: string }
interface RunLease {
  readonly fence: Fence; readonly expiresAt: Instant
  renew(): Promise<'renewed' | { lost: 'superseded' | 'unavailable' }>   // conditional on fence; not an event
  release(): Promise<void>                                                 // clean stop: lets the next process take over at once
  onLost(cb: (why: 'superseded' | 'unavailable') => void): void            // drives §5.4
  assertDispatchable(minRemainingMs: number): Promise<void>                // §5.4 pre-dispatch check
}
interface Ledger {                                       // R2 §3.3, extended
  acquire(runId: RunId, o: { leaseMs: number; holder: LeaseHolder; header?: RunHeader; force?: OperatorRef }):
    Promise<{ writer: RunWriter; lease: RunLease; resumed?: { previousFence: Fence; reason: TakeoverReason; previous: LeaseHolder } }
          | { held: LeaseHolder; expiresAt: Instant }>
}
type TakeoverReason = 'lease_expired' | 'released' | 'holder_dead' | 'operator'
interface ComputeFence {                                 // provided by sandbox (S1/S2) and hosting (H1)
  stop(previous: LeaseHolder, scope: { runId: RunId }): Promise<{ stopped: number } | { unsupported: true }>
}
```

### 5.9 Failure, acceptance and tier

- **Failure.** Clock jumps on a single host only shorten or lengthen the wait for an expired lease; correctness rests on the fence, never on time. A holder paused past its lease that resumes with no takeover having happened simply renews and continues: expiry permits a takeover, it does not revoke the lease.
- **Acceptance.**

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-R3-9 | A holder whose event loop is blocked past its lease is taken over, and its next marker append is refused `superseded` with no external action (spike F1). | fixture-verified | C0 |
| AC-R3-10 | A holder that died on the same host is taken over without waiting for its lease, and a live holder is not (spike F3). | fixture-verified | C0 |
| AC-R3-11 | With compute fencing on, a writer superseded during a slow call never applies it after the takeover; with it off, the kit reports the duplicate (spike F2). | fixture-verified | C0 (local); C1 (remote sandboxes, S2) |
| AC-R3-12 | Concurrent-resume storm: four recoverers started at once leave one settle per effect, dense positions, fence-consistent events and no duplicate application (P7 REQ-POS-821; spike F4). | fixture-verified | C0 |

- **Tier.** C0: the lease, timer heartbeat, takeover reasons, dead-holder fast path, local compute fencing, pre-dispatch lease check and per-wave cancellation re-check. C1: the database-clock lease on the server tier, remote compute fencing and R5's durable timers for idle-run deadlines. C2: durable progress checkpoints.

---

## 6. Part R3-D — crash recovery: the boundary × class table and failure walkthroughs

### 6.1 How `unknown` is derived (R2 open question 3, second half)

- **In doubt.** An effect is in doubt when the fold shows a dispatch marker for attempt n and no settle, and no live holder is executing attempt n: the run was taken over, so the current fence is above the marker's.
- **No marker means not started.** An intent whose decision is a permit and that has no marker was never started. It is never `unknown`; this is what separate markers buy. An effect with no intent does not exist: the proposing model step is durable, and the strategy re-decides from it (§6.3 B0).
- **`unknown` is appended, not inferred.** Recovery applies the effect's recorded plan (§4.2). It appends `effects.effect.settled{outcome: 'unknown', reason, mediation: 'reconstructed'}` only when the plan has no action that yields a definite outcome (step 6), or before a compensation (step 5). Re-execution, recompute, polling and a determinate probe settle the effect with a definite outcome instead.
- **Live `unknown`** comes from K3's rules: a cooperative stop not acknowledged within `graceMs` for a class above `observe` (K3 §4.7 rule 3), a broken MCP response stream for a call that is not re-issuable (K3 §7.5 rule 3), or a task the server no longer knows (K3 REQ-KRN-439).
- **At run close**, the closing group lists what is left, before the terminal event: `effects.effect.settled{unknown, reason: 'run_closed'}` for effects still dispatched (for example an MCP task whose cooperative cancel never finished, K3 §7.6 rule 6), and `effects.effect.resolved{unresolved, by: 'run_close'}` for `unknown` effects nobody resolved. Absence of an outcome is therefore never what a reader has to interpret.

### 6.2 The recovery procedure (after any start of a run that has events)

1. **Acquire.** Take over (§5.3) and record `ledger.run.resumed`.
2. **Fence compute** (§5.5), or wait out the recorded deadlines of in-flight at-most-once attempts where compute fencing is unsupported.
3. **Fold** the run into the effect table, ordered by ordinal. Nested code-mode effects are recovered before their cell is replayed (K3 §8.4 rule 7), and helper effects with their originals.
4. **Act per effect state:**

   | State found | Action |
   |---|---|
   | `pending_approval` | Leave pending. An expired deadline applies the decision point's typed default, deny (K1 §5.8, §6.3 row 21). |
   | `permitted`, no marker | Re-check: `DecisionPoint` re-evaluates against the recorded argument digest (P7 REQ-POS-806; S3 owns `recheck`). Then dispatch attempt 1, or settle `abandoned{recheck_denied}`. |
   | `accepted` | Poll the handle. A handle the target forgot puts the effect in doubt. |
   | `awaiting_input` (C1) | Re-route the recorded input request to the principal. |
   | In doubt | The recorded plan (§4.2), under the durable attempt cap. |
   | `settled{unknown}`, unresolved | `idempotent`: same-key re-execution, then `resolved{applied}`. `compensable`: compensation. With a probe: the probe. Otherwise leave it; it is surfaced. |

5. **Report** to the kernel (K1 §3.8, §6.3 row 27). The strategy refolds and continues, and outcomes reach the model in its next request, never earlier.
6. **Crash loops.** An effect whose attempts or recovery actions were cut off `maxAttempts` times settles typed (§6.3 B7) instead of crashing the process again. Parking a whole task that crashes its process repeatedly (P3 REQ-POS-307) is the run-level analogue and belongs to R4.

### 6.3 The table: a crash at every lifecycle boundary, for every class

The exhaustive form is `docs/design/R3_artifacts/crash-matrix.csv`: 99 rows, each with ledger evidence, recovery action, external re-run, final state, attempts, world expectation and what the model sees. It is the spike's oracle; the spike ran the 93 executable rows N = 5 times each, and all 465 runs passed (F4). The compact view:

Variants: `P` pure · `O` observe · `In` idempotent/natural · `Ik` idempotent/key · `Ip` idempotent/precondition · `C` compensable (absence-safe compensation, no probe) · `Cp` compensable with probe · `X` irreversible, no probe · `Xp` irreversible with probe.

| Boundary (ledger evidence) | P | O | In | Ik | Ip | C | Cp | X | Xp |
|---|---|---|---|---|---|---|---|---|---|
| **B0** before CG-1 (none; the model step is durable) | normal path | normal | normal | normal | normal | normal | normal | normal | normal |
| **B1a** `ask` pending | stays pending | pending | pending | pending | pending | pending | pending | pending | pending |
| **B1b** permit, no marker | dispatch #1 ¹ | dispatch #1 ¹ | dispatch #1 ¹ | dispatch #1 ¹ | dispatch #1 | dispatch #1 | dispatch #1 | dispatch #1 | dispatch #1 |
| **B2** marker, not started | recompute → ok | re-execute #2 → ok | re-execute #2 → ok | same key #2 → ok | precondition #2 → ok | unknown → compensate → compensated | probe: not applied → #2 → ok | **unknown** (0 applied) | probe: not applied → #2 → ok |
| **B3** in flight | as B2 | as B2 | as B2 | as B2 | as B2 | as B2 | as B2 | as B2 | as B2 |
| **B3h** durable handle | n/a | poll → ok | poll | poll | n/a | poll | poll | poll | poll |
| **B4** applied, not settled | recompute → ok | re-execute #2 → ok | re-execute #2 → ok (repeat) | same key #2 → ok (deduplicated) | precondition #2 → ok (`alreadyApplied`) | unknown → compensate → compensated | probe: applied → ok | **unknown** (1 applied) | probe: applied → ok |
| **B5** settled, not visible | none | none | none | none | none | none | none | none | none |
| **B6** recovery action cut off | #3 → ok | #3 → ok | #3 → ok | same key #3 → ok | #3 → ok (`alreadyApplied`) | compensation re-run → compensated | probe re-run → ok | n/a | probe re-run → ok |
| **B7** cut off 3 times | `tool_error` (crash loop) | `tool_error` | `tool_error` | `tool_error` | `tool_error` | compensation capped → **unresolved** | probe capped → compensate → compensated | n/a | probe capped → **unknown** |
| **B8** `unknown` settled, unresolved | n/a | n/a | same args #2 → resolved applied | same key #2 → resolved applied | precondition #2 → resolved applied | compensate → compensated | probe → resolved applied | **unknown** (surfaced) | probe → resolved applied |

¹ Reachable only when the marker is not folded into CG-1 (CG-2). With folding, a crash after CG-1 is B2.

Reading the table:
- **B2, B3 and B4 have identical ledger evidence.** They differ only in the world, which is why their outcomes are class rules, not guesses. Only `X` without a probe ends `unknown`, and only `X`, `C` and capped compensations or probes need the principal or the model (the bold cells).
- **No cell re-dispatches an at-most-once effect without evidence**, and no cell shows an outcome before its settle (F4, F16).
- **A crash inside any commit** is rolled back by the store (R2 F2), so it is the boundary before that commit.
- **The n/a cells** are n/a by rule: a pure computation and a sandboxed edit have no remote handle; `X` takes no recovery action to interrupt; `pure` and `observe` never settle `unknown`.

### 6.4 Lease and fence boundaries (any class)

| # | Situation | What happens | Evidence |
|---|---|---|---|
| L1 | Writer superseded after CG-1, before its marker (stalled past its lease) | Its marker append is refused `superseded`; it never dispatches; the new holder finds B1b and dispatches attempt 1 | spike F1, 15/15 |
| L2 | Writer superseded after its marker, during the call | The new holder fences compute, then treats the effect as B2–B4; the old writer's settle, if any, is refused | spike F2 (fenced arm), 15/15 |
| L3 | Store unreachable for longer than the lease | The holder stops dispatching, stops in-flight calls, and stops as `ledger_unavailable`; the next holder finds B1b–B4 | §5.4; R2 §3.8 |
| L4 | Several recoverers at once | The compare-and-set serializes them; one settle per effect | spike F4, 15/15 |
| L5 | Takeover without compute fencing on a remote target | Re-executable classes proceed; at-most-once effects wait for the recorded deadline before probing or re-dispatching | §5.5; the unfenced arm's duplicate (F6) is what the wait prevents |

### 6.5 Failure walkthroughs

1. **S-a: `shell` runs `git push` (irreversible, boundary external), and the process is SIGKILLed while it runs.**
   - Before the crash, CG-1 (intent with `recovery.onDoubt: 'surface'`, decision permit) and CG-2 (marker, attempt 1) are durable.
   - The resume takes over (`holder_dead`, no wait) and kills the run's sandbox process group; S1's `--die-with-parent` has usually done that already. The effect is in doubt (B3 or B4), so recovery settles it `unknown` (reconstructed).
   - The model's next request carries the typed result "`git push` was dispatched before a restart and may or may not have run; verify before repeating it". The model runs `git status` or `git log origin/main` (`observe`) and decides.
   - If it proposes the same push again, the proposal carries `repeatOf: e17` to `DecisionPoint`, and S3's default (proposed `ask`) applies.
   - At run close, if nothing resolved it, `effects.effect.resolved{unresolved, by: 'run_close'}` is recorded. P-audit and the trial record show it, and E1 treats the run per its cause.
2. **An `edit` crashes after the write and before the settle (B4).**
   - The marker recorded `pre` and `post` from the preparation read.
   - The resume re-executes attempt 2. The tool reads the file: its digest equals the recorded `post`, so the result is `ok{alreadyApplied}`. If something else changed the file in between, the digest is neither, and the result is `tool_error/precondition_failed`, telling the model to re-read the file (K3 §6.2).
   - The pre-image stays available for an explicit undo (§4.5).
3. **A keyed payment-like API (Ik) charged before the crash (B4).**
   - The resume re-executes attempt 2 with the same key, and the provider returns the saved response: one charge.
   - If the model had instead been told "unknown" and re-proposed, the new effect would carry a new key and charge twice. That is why recovery, not the model, completes in-doubt keyed effects (§4.4).
4. **An MCP task (C1) is accepted, then the host restarts.**
   - CG-3 recorded the task id as content. The resume polls `tasks/get` and never re-calls `tools/call` (K3 REQ-KRN-439).
   - If the server answers that it does not know the task (`-32602`, expired), the effect falls back to its class: `irreversible` → `unknown`; keyed `idempotent` → same-key re-execution (§8.1 notes this refinement of K3's rule).
5. **A compensable `create_calendar_event` (compensation `delete_by_client_token`, absence-safe) crashes after dispatch, then the recovery itself crashes during the compensation (B4, then B6).**
   - The first resume settles the original `unknown`, intends and dispatches the compensation (a decided, `idempotent` effect), and is killed.
   - The second resume finds the compensation in doubt, re-executes it (the delete is absence-safe), and resolves the original `compensated`.
   - The model sees "interrupted and rolled back; re-issue if still needed". After three cut-off compensation attempts it would see "rollback could not be confirmed" (B7), with the effect `unresolved`.
6. **An approval waits overnight and the laptop reboots (B1a).**
   - The pending approval with its authoritative arguments survives (K1 §5.10; P7 REQ-POS-805). The resume finds `pending_approval` and the run is `awaiting_decision`.
   - In the morning the principal approves from the web surface (U3). The permit is bound to the argument digest, the decision is re-checked, and the dispatch is attempt 1.
   - If the deadline had passed, resume applies the typed default deny, and the call is answered `denied` (K1 §6.3 row 21).
7. **A cancel arrives between two waves of a batch (§5.7).**
   - Wave 1's calls are dispatched and settle normally.
   - Before wave 2's markers, the re-check sees the cancel, so wave 2's calls settle `abandoned{cancelled}` with no external action.
   - With `compensateOnCancel: 'turn'`, wave 1's compensable effects are compensated in reverse settle order.
8. **A laptop sleeps mid-run and a second process resumes the run (L1, L2).**
   - The sleeping process's lease expires, and the second process takes over (`lease_expired`), kills the first process's sandbox children, and recovers.
   - When the laptop wakes, the first process's next append is refused `superseded`. It aborts its in-flight calls and stops, having dispatched nothing after the takeover.
9. **Hosted Codex leaves an approved command running when the host crashes:** §7.

### 6.6 What the spike shows, and what it does not

It shows the table holds under real process kills for a faithful, compact implementation of the rules: 465 of 465 runs, six mutants killed, the fence and compute-fencing behaviour above, and a separate marker that costs about 0.25 ms (sheet §6–§7). It does not show real tools, real remote targets, a real kernel, remote compute fencing, macOS, or power loss (sheet §10). AC-R3-1 makes the matrix a conformance kit that runs against every store adapter and against the real `effects` part, and AC-R3-7 adds the live leg.

---

## 7. Part R3-E — hosted participants and reported effects

A hosted participant dispatches its own tools. Heniochos sees them as reported facts and gates only the permission requests the participant routes to `DecisionPoint` (H1 §3.5 rules 1–3; A3 REQ-ARCH-106: reported facts never count as gated effects). What R3's model can and cannot give such a run:

| Element | Native run | Hosted run |
|---|---|---|
| Intent | `effects.effect.intended`, mediated, before dispatch | `effects.effect.intended`, **reported**, from the participant's tool start (SDK `tool_use`, Codex `item/started`, ACP `tool_call`; H1 §3.5); class labelled with `heniochos/effect-class@1` by the adapter (K3 §3.8) |
| Decision | always, before dispatch | only when the participant asks (H1 REQ-HST-120); a read the participant runs without asking has no decision |
| Dispatch marker, idempotency key, probe | yes | **no**: the dispatch instant is the participant's, and no key reaches the tool |
| Settle | mediated, CG-4 | reported, on the participant's tool result; a reported fact never overwrites a mediated one (H1 §3.5 rule 2) |
| Delivery | per class (§4.3) | **whatever the participant does**; Heniochos claims none |
| Crash of the participant or the host | §6 | a reported intent without a settle is settled `unknown` (reconstructed, `reason: 'participant_crashed'`) at resume or run close; the participant's own resume may run the tool again, which is recorded as a new reported effect |
| Compute fencing | §5.5 | kill the participant's process tree through the box on takeover and after an interrupt (H1 REQ-HST-104, REQ-HST-137) |

Two measured behaviours from H1 fix how such effects settle:
- **Codex leaves an approved command running after `turn/interrupt`** (H1 F15). The adapter waits for `turn/completed`, then the box kills the remaining processes and records how many it stopped (REQ-HST-137). A reported effect whose process the box killed settles `cancelled{stop: 'hard'}` with `mediation: 'mediated'`. One the host cannot attribute to a killed process settles `unknown`. A participant's acknowledgement of the interrupt is never taken as evidence that its effects stopped.
- **Turn-boundary overshoot** (H1 F6). Effects that the participant dispatched inside the response that crossed a budget had already been approved and executed. They settle normally as reported effects. The budget-aware decision point denies every later request (H1 §3.9 rule 6), and nothing is compensated automatically.

Thesis T4's equivalence is therefore weaker for effects than for budgets or policy: a black box offers no keys, no markers and no at-most-once guarantee. The fidelity record (H1 §5.1) should state that, and H3 grades it (open question 6).

---

## 8. Answers to questions routed to R3

### 8.1 K3 open question 1 (effect classes), sub-item by sub-item

1. **Accept the five classes or fold `observe` into `pure`?** Accept the five (§4.1, F2).
2. **Delivery semantics per class:** §4.2 and §4.3.
3. **Does `dispatched` need its own commit?** Yes, for `compensable`, `irreversible` and preparation-carrying `idempotent` effects; it may fold for the rest (§3.3 CG-2, F1, F13).
4. **Effect sub-states for MCP tasks and multi round-trip requests:**
   - A task-backed call moves `dispatched` → `accepted` (the generic `effects.effect.accepted` carries the task id as content), then to `settled` on the task's terminal state. K3's `tools.task.status` keeps the per-status changes after creation.
   - A multi round-trip request moves `dispatched` → `awaiting_input(round r)` through `effects.effect.input_required`, then back to `dispatched` with `round: r + 1` (a new JSON-RPC request under the same attempt), or to `settled`.
   - K3 §7.6 rule 2 records the task id on `tools.task.status{working}`; R3 proposes that this creation record move to `effects.effect.accepted` (X1 reconciles; open question 7).
5. **Is the edit pre-image compensation used automatically?** No (§4.5).

Proposed additions to K3's `EffectSpec` and registry rules (K3 is accepted; U1 owns the SDK schema and X1 the cross-note reconciliation; open question 7):
- `probe: { tool, by }`;
- `compensation.from` gains `'key'` and `'snapshot'`, and `compensation.absenceSafe` is added;
- the registry refuses `class: 'idempotent'` with `idempotency: 'none'`, and an automatic compensation tool that is not `idempotent`;
- an edit's `pre` and `post` digests are recorded on the dispatch marker (the preparation read happens after the decision), not on the intent as K3 §6.2 says;
- a task the server no longer knows, for an `idempotent` call with a key, is re-executed under the same key instead of settling `unknown` (a refinement of K3 REQ-KRN-439, which settles `unknown` for every class above `observe`).

### 8.2 R2 open question 3 (the dispatch commit and the derivation of `unknown`)

The first half is §3.3: a separate marker for at-most-once classes and preparation-carrying `idempotent` effects. The second half is §6.1: `unknown` is appended by recovery when the recorded plan has no action that yields a definite outcome, never inferred from absence. R3 also asks R2's store, through L7's conformance suite and U1's store API (R2 is accepted; open question 8), for:
- the lease fields on the run row (§5.2);
- partial unique indexes for one `dispatched` per (run, effect, attempt), one `settled` per (run, effect) and one `resolved` per (run, effect) (§3.6).

### 8.3 Model calls as effects (A3 open question 5 and R1 open question 2, R3's half)

Model calls are **not** recorded as `effects.effect.*` events. `model.call.requested` already commits before dispatch and `model.call.completed` or `.failed` after it (R2 §3.5), so a second record would duplicate them. Their recovery follows the **`observe` class**: a crash between request and completion re-calls under K1's `retry_step`, charged to the budget (K1 REQ-KRN-118). That is safe because a model call changes no state outside the provider's billing, and replay always serves recorded responses (K1 §3.8; P7 REQ-POS-807; A4 REQ-SCOPE-319).

**One exception (F15).** A request that enables provider-executed tools whose class is above `observe` (a provider-side MCP connector, or a provider-executed action tool) makes the model call itself an effect of the highest such class. A crash mid-stream must then not re-call automatically; the step settles as unknown and K1 surfaces it. R3 proposes that `model.call.requested` record this "effect ceiling", computed from the surface's provider tools (K3 §6.5), and that K1's recovery consult it. K1 and K4 are accepted, so X3 rules on it (open question 9). R4 owns the rest of the question (replay of recorded responses).

### 8.4 K1 §6.3 row 27 (the effect policy at resume) and P3 REQ-POS-305 (the two-key replay rule)

The row's "replay only if both keys are `safe`" (pi's rule: re-run only if both the stored and the current replay policy say `safe`; F1) becomes:
- **Re-execute only if** the recorded plan says so **and** the current registry still has the tool at a class at or below `idempotent`. If the current definition is more cautious, recovery uses the more cautious class. If the tool is gone, nothing can re-execute, and the effect settles `unknown` (class above `observe`) or `tool_error/provider_unavailable` (otherwise).
- **"interrupted"** is the model-facing rendering of `unknown`, and **"abandoned"** that of `abandoned` (never started).
- **`failed/unresolved_effects`** is the outcome when the run's `onUnknown` is `fail`.

### 8.5 K2 (handles and rewinds)

- **Spill handles are bound in CG-4.** K2's H2 and H3 hold for effects: the spill blob and its binding are in the settle group, so a handle is printed only after commit. After a crash at B4, a re-executed attempt binds a fresh spill at its own settle, and the unprinted ordinal of the lost attempt may be reused, which K2 §6.4 already allows.
- **Rewind receipts** (K2 §6.6 E3) list settled effects. R3 adds that `unknown` and unresolved effects are listed as "may have been applied".

### 8.6 Other inputs that named R3

- **P4r1 REQ-POS-707** (snapshot before every mutating call, scoped restore): adopted as C1 in §4.7, with the scope rule sharpened by F12.
- **P2 REQ-POS-223** (the boundary vocabulary): the intent's `boundary` decides the `onUnknown` policy and whether a snapshot can make an effect compensable (§4.3, §4.7).
- **P3 REQ-POS-305 to -308:**
  - REQ-POS-305 is §8.4.
  - REQ-POS-306 (submission keys) is K1's.
  - REQ-POS-307 (crash-loop parking) is applied per effect here (§6.3 B7) and per task by R4.
  - REQ-POS-308 (a storage conformance suite) is R2 REQ-RUN-207 plus R3's crash matrix (AC-R3-1).
- **P7 REQ-POS-800 to -803, -805, -806, -821:** each is carried by a requirement below (REQ-RUN-300 to -341).
  - REQ-POS-800's "explicit, stable name" is the ordinal plus the tool id and argument digest (§3.2).
  - REQ-POS-808 (tools are durable by default; an opt-out is recorded) holds with no opt-out at C0: every call is an effect, and `pure` calls take the one-group path (CG-6).
- **A4 REQ-SCOPE-307 and -322:** keys derive from (run, effect ordinal), the ledger-assigned form of (run, global step, call id); provider call ids are never keys (R2 F15). Unknown risk is `irreversible` (K3 §3.4 rule 2). Timer heartbeats, the lost-lease hard stop, and cancellation re-read per wave are §5.2, §5.4 and §5.7.

---

## 9. Observation obligations: readout

Last row per id read from `docs/planning/registers/observation-obligations.csv`. Superseding rows are in the closing section.

| Obligation | Required evidence (register) | What R3 obtained | Disposition |
|---|---|---|---|
| OBS-P3-002 (pi-durable status; atomic commit and `requestId` dedupe in the storage paths; crash-loop guard released?) | Re-read of `packages/durable/src/storage/*` and the harness scheduler at the then-current pin; `git show <release tag>:packages/durable/src/harness/agent.ts` for `DEFAULT_RESTART_LIMIT` | At HEAD `936e5f40aede` (unchanged at 2026-10-22T23:48:46Z) and release `v1.4.0`: README still "**Experimental.**"; the commit paths of all five store adapters (SQLite, Cloudflare Durable Object SQLite, JSONL, IndexedDB, memory) read; `requestId` admission and its index read; the scheduler's restart counting read; `DEFAULT_RESTART_LIMIT = 5` present at `v1.4.0` (F11) | **Satisfied** (superseding row). Atomic commit: yes, per store (SQLite one transaction; JSONL a commit marker after its sidecars, durable across power loss only with opt-in fsync; memory synchronous). `requestId` dedupe: yes, but only under the documented single-owner rule (a check on one in-process mutation line, non-unique index, no cross-process locking). The crash-loop guard shipped in `v1.4.0`. |
| OBS-P4r1-003 (does Gemini CLI checkpointing miss policy-approved edits and all shell commands; does restore's `git clean -fd` delete user-created files?) | Spike sheet: gemini-cli at a release tag with checkpointing on; auto-edit policy; edit, shell and a user-created file; `/restore` | Restore half **measured** on the shipped `@google/gemini-cli-core@0.64.0` `GitService` (files byte-identical at `v0.65.0` and the pin): the user's file created after the snapshot was deleted and the user's edit reverted, 5/5. Coverage half read at release `v0.65.0`: the interactive CLI checkpoints only `replace` and `write_file` calls in `AwaitingApproval`; the a2a server checkpoints every edit request; neither path ever checkpoints shell (F12). The end-to-end leg with a model and an auto-edit policy was **not run** (no Gemini credential; Q-49 pending) | **Re-owned to H3** (still `open`): the remaining required evidence is the interactive leg, which needs a model; H3 governs Gemini-class black boxes and can run it when a credential or a recorded-model driver exists. The restore question is answered here (superseding row). |

---

## 10. Theses touched

| Thesis | Verdict from R3 | Why |
|---|---|---|
| T1 one logical ledger | **supports** | Effects, decisions, attempts, handles and resolutions live on the run's one fenced stream; recovery is a fold of it; the spike's 465 recoveries read nothing else (F4) |
| T2 enforced safety by default | **supports** | Every dispatch, including recovery re-dispatches, probes and compensations, passes the decision point. A stale writer cannot dispatch (F6). `unknown` is explicit and a repeat of it is flagged. Compute fencing closes the gap that ledger fencing leaves |
| T4 hosted participants | **weakens (equivalence for effects)** | A black box gives no keys, no markers and no at-most-once delivery; Heniochos can only gate requests, record reported effects and fence compute through the box (§7; H1 F6, F15) |
| T7 library of parts | **supports** | `effects` adopts with `ledger` alone (§3.5); the spike's gate runs with nothing else, and the crash matrix is a portable conformance kit (AC-R3-2) |
| T9 TS-first for systems layers | **supports for this layer** | The gate, lease, heartbeat and crash recovery run on `node:sqlite` and `node:` APIs with no native helper; S1's and L1's reasons for the overall "weakened" mark are untouched |
| T10 small live core first | **supports, conditionally** | C0 needs four kinds, the lease and the `surface` policy; probes, compensation sagas, task handles, input rounds and snapshots are C1 (§3.13) |
| T8 integration as moat | **neutral** | The mechanics converge with the engines (R1 F20); what is new is that one record carries decisions, delivery, doubt and hosted mediation together, which no incumbent read shows but which is not proven valuable here |
| T3, T5, T6 | not touched | — |

---

## Question coverage

| # | Unit question, deliverable or acceptance item (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | How does intent → prepared → commit → observed apply to tool effects, and which effect classes exist? | §3.3 (states, commit groups, the brief's vocabulary mapped), §3.6–§3.7, §4.1–§4.2; F1, F2 | answered (five classes: K3's vocabulary accepted unchanged) |
| 2 | How do idempotency keys, leases and fencing, timer heartbeats and checkpoint-before-side-effect work? | §4.4 (keys), §5 (lease, timer heartbeat, takeover, lost-lease hard stop, compute fencing, deadlines, per-wave cancellation), §3.3 CG-1 and CG-2 (checkpoint before side effect); F5–F7, F13 | answered (single host measured; remote compute fencing designed, not run) |
| 3 | Delivery semantics per class (at-least-once with idempotency, at-most-once with confirmation), and how is compensation expressed? | §4.2–§4.3 (delivery), §4.5 (compensation as a saga of decided effects), §4.6 (probes as confirmation), §4.7 (snapshots, C1); F3, F8, F9 | answered |
| D | Design note with the effect lifecycle, class table and failure walkthroughs | §3.3 and §3.7 (lifecycle), §4.2 (class table), §6.5 (nine walkthroughs) | delivered |
| A | A crash at every lifecycle boundary has a specified outcome | §6.1–§6.4; `docs/design/R3_artifacts/crash-matrix.csv` (99 cells); spike: 465/465 runs, six mutants killed (F4) | answered (fixture level; AC-R3-7 carries the live leg) |
| OL-009 | Include durable execution | §3–§6 (R3's share: effects, recovery, leases) | answered for R3's share (R4–R6 continue) |
| OL-055 | Prior-program lessons applied (delivery semantics among them) | §4.3, §4.4, §5 (each generic lesson re-derived from public code, one official page or a written derivation; F5–F8) | answered for delivery semantics |
| OL-112 | Delivery semantics: lease fencing, heartbeats, idempotency keys, checkpoint before side effect, cancellation re-checked at each wave | §4.3, §4.4, §5.2–§5.7; F3, F5–F7 | answered |
| OL-119 | Durable before visible | §3.3 CG-4, CG-5; F16 | answered for effects |
| K3 OQ1 | Classes; delivery per class; dispatch commit; MCP task and multi round-trip sub-states; automatic pre-image use | §8.1 | answered |
| R2 OQ3 | Does `dispatched` need its own commit; how is `unknown` derived | §3.3, §6.1, §8.2 | answered |
| A3 OQ5 / R1 OQ2 | Model calls as effects (R3's half) | §8.3; F15 | answered for R3 (R4 owns replay) |
| K1 §6.3 row 27 | The effect policy at resume | §8.4 | answered |
| OBS-P3-002, OBS-P4r1-003 | Observation obligations owned | §9; F11, F12 | one satisfied; one answered for restore and re-owned to H3 for the model-driven leg |

## What I did not examine

- **S3's accepted note** (`docs/design/S3_authority_capabilities.md`). It was concurrent at dispatch and accepted during this unit; the dispatch said not to read it. The authority-side assumptions (decisions for probes and compensations, `recheck`, `repeatOf`) are routed to S7 and to X3, which reconciles them with S3's design (open questions 1, 9).
- **Real tools and real targets.** No real API with idempotency keys, no real probe, no real MCP server and no real kernel was exercised; the world was simulated with atomic local operations. Disposition: observation obligation **OBS-R3-004** (which C0/C1 targets honour keys and offer probes; S6) and AC-R3-7 (live leg; X4).
- **Half-applied external operations.** A target that can partly apply an operation was not modelled. Out of scope: the class rule (`irreversible` → `unknown`) covers it without measurement.
- **Remote executors and remote sandboxes** (session fencing, kill-by-run). Disposition: **OBS-R3-002** (S2).
- **macOS, Windows, power loss and OS crashes.** Linux process kills only; durability across power loss rests on SQLite's documented `synchronous=FULL` behaviour (R2 F3, F21). Disposition: **OBS-R3-001** (L7, macOS with `fullfsync`); power loss deferred to L7 as R2 deferred it.
- **Several in-doubt effects at once.** Batch waves with one marker commit, and code-mode cells whose nested effects are recovered before the cell replays, were designed (§3.3, §6.2 step 3) but not exercised (one call effect per run). Disposition: **OBS-R3-005** (L7 kit extension).
- **Gemini CLI's interactive checkpoint path.** It was not executed with a model and an auto-edit policy (no Gemini credential; Q-49 pending). Disposition: OBS-P4r1-003 re-owned to H3.
- **pi-durable's recovery scans** and its harness beyond tools, submissions and scheduler opening. Out of scope: OBS-P3-002 asked about commit, dedupe and the restart limit only.
- **Temporal's server-side activity retry and timeout implementation**, Restate's and DBOS's recovery code, Vercel Workflow's step executor. Read only through R1 and P7, or not at all, for this unit. Deferred to R6 (engine adapters), which maps them onto §4.3.
- **MCP Tasks behaviour against a live server** (`accepted`, polling after a restart, a forgotten task). Designed from K3 F14 only. Deferred to L7 (K3 AC fixtures run against `@modelcontextprotocol/ext-tasks`).
- **Approvals across surfaces and principal attestation of `unknown`.** Designed, not exercised beyond a recorded resolution in the spike. Deferred to S7.

## Open questions

No operator ruling is required, and no §Q row is proposed. Every question names a unit that has not been accepted.

1. **S7 (with X3 against S3's accepted design): authority defaults for recovery.**
   - The default decision for a proposal carrying `repeatOf` an unresolved `unknown`: R3 proposes `ask` for `compensable` and `irreversible`.
   - Pre-authorization presets for declared probes and compensations of admitted tools.
   - A `recheck` on resume that re-evaluates a recorded decision against the recorded argument digest, including how an approval binds to that digest across a restart.
   - The capability scopes of probe and compensation tools.
2. **S7: the `unknown` channel.**
   - The `ask` policy: the principal attests "applied", "not applied" or "leave unknown", with a deadline and a typed default.
   - Whether unattended runs should default `external: 'ask'` or `'fail'` instead of R3's C0 default `surface`.
3. **S2 (with S1r1 for the local Linux kill path): sandbox capabilities effects rely on.**
   - Compute fencing per backend: a session generation that refuses older requests, and kill-by-run (OBS-R3-002).
   - A per-run write log, for scoped restore (§4.7) and workspace probes (§4.6).
   - Snapshot kinds usable before each mutating call.
4. **R5: durable timers.** Approval and attempt deadlines for runs no process is driving, the lease of background runs, and the single wake derived from the earliest deadline (P7 REQ-POS-804).
5. **R4: replay and fork.**
   - Confirm that a fork's new effects get new keys and inherited effects are served.
   - Consume the per-class replay rule (§4.2).
   - Own task-level crash-loop parking (P3 REQ-POS-307).
   - Order recovery before a code-mode cell's replay (§6.2 step 3).
   - Decide how a fork placed after an in-doubt effect treats that effect.
6. **H3: hosted effects.**
   - Grade "no keys, no markers, no at-most-once" in the fidelity record (§7).
   - Attribute killed processes to reported effects.
   - Run OBS-P4r1-003's interactive leg.
7. **X1 (with U1 for the schema): reconcile K3's vocabulary with R3's** (§8.1):
   - the creation record of a task-backed call (`tools.task.status{working}` → `effects.effect.accepted`);
   - precondition digests on the marker rather than the intent;
   - the `EffectSpec` additions (`probe`; `compensation.from: 'key' | 'snapshot'`; `absenceSafe`);
   - the two registry rules;
   - `abandoned` in the outcome union;
   - the REQ-KRN-439 refinement for keyed `idempotent` calls.
8. **L7 (with U1): conformance.**
   - The store additions (lease fields on the run row; partial unique indexes for `dispatched`, `settled`, `resolved`).
   - The crash matrix, mutants and fence tests as the published effects conformance kit (AC-R3-1 to AC-R3-4, AC-R3-9 to AC-R3-12).
   - The macOS run (OBS-R3-001) and the batch and code-mode extensions (OBS-R3-005).
9. **X3: cross-note rulings.**
   - The model-call effect ceiling (§8.3; K1 and K4 are accepted).
   - Which package implements the run lease: the `ledger` store, which holds the record, or `effects`, which holds the semantics.
   - Reconciling R3's authority-side assumptions with S3's accepted design.
10. **X4: the live plan and the C0 trim.** Place AC-R3-7 (a SIGKILL during a sandboxed `shell` and during an `edit`, then resume) in round 1's live plan, and confirm the C0 subset (§3.13).
11. **R6: engine adapters.** Map Heniochos effects onto engine steps by §4.3's delivery table: an at-most-once effect needs a marker step, or the engine's own intent record, before the activity runs.
12. **W1: subagent spawns.**
    - `spawn` is `irreversible`, but it has a natural probe: "does a child run with this parent and effect ordinal exist?", answerable from the ledger.
    - Confirm that probe, and bottom-up compensation of children under `compensateOnCancel`.
13. **E2: trials.** How unresolved effects (cause `infrastructure`) and recovery attempts (a cost line) enter trial records and comparisons.
14. **T1: spans.** How attempts, dispositions and the in-doubt window of an effect map onto `execute_tool` spans and their status.

## Spec requirements emitted

Proposed, within REQ-RUN-300 … REQ-RUN-399. The ids used are 300–318, 320–321, 325–329, 330–337, 340–344, 350–351, 355–357 and 360, 45 in all; the gaps are deliberate (lifecycle 300–309, classes and delivery 310–318, keys 320–321, compensation and probes 325–329, leases 330–337, recovery 340–344, hosted 350–351, data model 355–357, docs 360), and 319, 322–324, 338–339, 345–349, 352–354, 358–359 and 361–399 are unused.

**Lifecycle and the gate (§3)**
- REQ-RUN-300 — Every tool call that passes intake is an effect with a run-local ordinal, and its `effects.effect.intended` commits together with its decision before any external action; a deny settles the effect in the same group. · fixture-verified · C0 · F1
- REQ-RUN-301 — A dispatch marker `effects.effect.dispatched{attempt, fence}` is durable before each attempt's external action. For `compensable` and `irreversible` effects, and for `idempotent` effects with a precondition, it is its own commit, appended after every wait and after the lease and cancellation re-checks; for other effects it may fold into the decide group on an immediate permit. · fixture-verified · C0 · F1, F3, F13
- REQ-RUN-302 — The effect lifecycle is recorded by six `effects` kinds (`intended`, `dispatched`, `accepted`, `input_required`, `settled`, `resolved`), with at most one `dispatched` per (run, effect, attempt) and at most one `settled` and one `resolved` per (run, effect). `accepted` and `input_required` are C1. · fixture-verified · C0 (two kinds C1) · F4
- REQ-RUN-303 — An effect's outcome becomes visible to any consumer that can act on it (the next model request, the strategy, a parent run, the approval surface, a subscriber) only after its settle commits; progress deltas are ephemeral and non-authoritative. · fixture-verified · C0 · F16
- REQ-RUN-304 — Every intent records a recovery plan (delivery, doubt action, unknown policy, attempt cap) derived deterministically from the class, idempotency mode, probe, compensation and boundary. Resume acts on the recorded plan, made more cautious by the current definition when its class rose, and never re-executes a tool the registry no longer has. · fixture-verified · C0 · F2, F3, F11
- REQ-RUN-305 — A `pure` effect that completes before any other effect is intended may commit its intent, decision and settle as one group; a `pure` effect that spans other effects records its intent first. · fixture-verified · C0 · F2
- REQ-RUN-306 — The `EffectGate` exposes `begin`, `dispatch`, `settle`, `resolve`, `recover` and a `run` convenience (`accept` and `inputRequired` at C1). A hand-rolled loop that adopts only `ledger` and `effects` gets durable intents and markers, keys, typed unknowns, class-driven recovery and the run lease. · fixture-verified · C0 · F4
- REQ-RUN-307 — Pending approvals and permitted effects without a marker count as never started. On resume, an expired approval takes the decision point's typed default deny, and a permitted effect is re-checked against its recorded argument digest and then dispatched as attempt 1 or settled `abandoned`. · fixture-verified · C0 · F10
- REQ-RUN-308 — Every recovery or retry dispatch presents the intent's recorded arguments and is refused if their digest differs; a precondition-idempotent re-execution uses the precondition recorded on the first marker, never one recomputed from the current state. · fixture-verified · C0 · F5, F10
- REQ-RUN-309 — An effect that was never dispatched, because of a cancel, an expired approval, a denied re-check or the run's end, settles `abandoned` with its reason. The model sees `abandoned` as "not started" and `unknown` as "may or may not have run". · fixture-verified · C0 · F1

**Classes and delivery (§4)**
- REQ-RUN-310 — The effects part adopts `heniochos/effect-class@1` unchanged (`pure`, `observe`, `idempotent`, `compensable`, `irreversible`), recorded per run, and keeps `observe` distinct from `pure`. · engineered · C0 · F2
- REQ-RUN-311 — A tool of class `idempotent` declares `natural`, `precondition` or `key` as its idempotency mode, and the registry refuses `none`. A `compensable` or `irreversible` tool may forward the effect's key, but recovery never relies on it. · fixture-verified · C0 · F2, F5
- REQ-RUN-312 — Delivery per class: `pure` is recomputed; `observe` is executed at least once and observed exactly once; `idempotent` is dispatched at least once with at most one change to the world; `compensable` and `irreversible` are dispatched at most once. No part claims exactly-once execution of an external action. · fixture-verified · C0 · F3
- REQ-RUN-313 — In-doubt recovery follows the recorded plan in this order: poll a durable handle; recompute a `pure` effect; re-execute an `observe` or `idempotent` effect as attempt n+1 with the same key or recorded precondition; probe a `compensable` or `irreversible` effect that declares a probe; compensate a `compensable` effect whose compensation is absence-safe; otherwise settle `unknown`. · fixture-verified · C0 (probes and compensation C1) · F3, F4, F9
- REQ-RUN-314 — A `compensable` or `irreversible` effect is dispatched again only on evidence that its previous attempt did not apply (a determinate, read-your-writes probe taken after compute fencing), never because of an assumption or a timeout alone. · fixture-verified · C0 · F3, F6, F9
- REQ-RUN-315 — Each run has an `unknown` policy per boundary: `surface` (default), `ask` (the principal attests; C1) or `fail` (`failed/unresolved_effects`). A later proposal whose tool and argument digest match an unresolved `unknown` effect carries `repeatOf` to the decision point. · fixture-verified · C0 (`ask` C1) · F3
- REQ-RUN-316 — The effects part does not retry a settled tool error unless the tool declares a retry policy; declared retries are allowed only for re-executable classes, each as a new attempt with a new marker and the same key. · fixture-verified · C1 · F3
- REQ-RUN-317 — An `idempotent` effect whose cooperative stop was not acknowledged is resolved by re-execution under its own key or recorded precondition, not handed to the model. · fixture-verified · C0 · F5
- REQ-RUN-318 — Model calls are recorded only in the `model` family and recover as `observe`. A request that enables provider-executed tools above `observe` records that effect ceiling, and a crash mid-stream does not re-call it automatically. · engineered · C0 · F15

**Idempotency keys (§4.4)**
- REQ-RUN-320 — The default idempotency key is `sha256(JCS({ runId, effect }))`. It is identical across attempts, writers, takeovers and recoveries, bound to the intent's argument digest, carried in the dispatch permit, and forwarded to the target by tools whose idempotency mode is `key`. · fixture-verified · C0 · F5
- REQ-RUN-321 — Provider call ids, attempt numbers and fences never enter an idempotency key; a fork's new effects get new keys, and effects inherited from the parent's prefix are served from the record, never re-executed. · fixture-verified · C0 (forks C1) · F5

**Compensation, probes and snapshots (§4.5–§4.7)**
- REQ-RUN-325 — A compensation is an ordinary effect (an intent with `compensates`, a decision, a marker and a settle) whose tool is `idempotent` and declared absence-safe. It runs automatically only for in-doubt recovery and under an opt-in `compensateOnCancel` (reverse settle order, children bottom-up). · fixture-verified · C1 · F8
- REQ-RUN-326 — A compensation that reaches the attempt cap resolves its original effect `unresolved`, surfaced and recorded; a compensation that needs the original's result cannot run for an in-doubt effect, which then recovers as `irreversible`. · fixture-verified · C1 · F8
- REQ-RUN-327 — A probe is a declared `observe` tool that answers `applied`, `not_applied` or `indeterminate` and declares its consistency. It runs as a decided helper effect under the attempt cap, and an indeterminate or eventually consistent "not applied" falls back to compensation or `unknown`. · fixture-verified · C1 · F9
- REQ-RUN-328 — Edit pre-images are captured on the dispatch marker as content and are used only for an explicit undo, a workspace-restoring rewind or opt-in cancel compensation, never automatically for a settled edit. · fixture-verified · C0 (capture), C1 (use) · F8
- REQ-RUN-329 — With per-call workspace snapshots enabled (C1), every call above `observe` is preceded by a snapshot whoever approved it, which makes workspace-bounded effects compensable. A restore is a decided, recorded, idempotent effect scoped to the paths the run's effects touched, and never deletes files the run did not create. · fixture-verified · C1 · F12

**Leases, fencing and heartbeats (§5)**
- REQ-RUN-330 — Each run has a lease (fence, holder host, pid, process start time and instance, expiry on the store's clock) renewed by a timer every `leaseMs / 3` (defaults 30 s and 10 s on the local tier), independent of loop iterations. Renewals are not ledger events. · fixture-verified · C0 · F7
- REQ-RUN-331 — A run may be taken over only when its lease expired, its holder released it, its holder is a dead process on the same host, or an operator forces it. The takeover raises the fence by compare-and-set and records `ledger.run.resumed` with the reason. · fixture-verified · C0 · F7
- REQ-RUN-332 — A writer that loses its lease stops: it commits no new dispatch marker, aborts in-flight attempts cooperatively and then hard, stops driving with `superseded` or `ledger_unavailable`, and appends nothing more. · fixture-verified · C0 · F6, F7
- REQ-RUN-333 — Before recovering any in-doubt effect after a takeover, the new holder stops the previous holder's executions: its process tree or the run's sandbox process group on the same host, or a fenced session on remote backends (C1). Where that is impossible, at-most-once effects wait for the attempt deadline recorded on the marker before any probe or re-dispatch. · fixture-verified · C0 (local), C1 (remote) · F6
- REQ-RUN-334 — Before committing a marker for an at-most-once effect, a writer with less than a third of its lease left renews first, and does not dispatch if it cannot. · fixture-verified · C0 · F7
- REQ-RUN-335 — Cancellation and interrupt state is re-read before each wave of dispatch markers, and a pending cancel settles the wave's effects `abandoned{cancelled}` with no external action. · fixture-verified · C0 · F3
- REQ-RUN-336 — Attempt deadlines and approval deadlines are recorded as instants and enforced at resume by comparison. Progress heartbeats are ephemeral and reset only the tool's own inactivity timeout. · fixture-verified · C0 · F7
- REQ-RUN-337 — Resumable `idempotent` effects may record durable progress checkpoints that their next attempt receives. · engineered · C2 · F7

**Recovery (§6)**
- REQ-RUN-340 — Resume follows one procedure: acquire the run, fence compute, fold, act per effect state, then report to the kernel. `unknown` is appended by recovery only when the recorded plan has no action that yields a definite outcome, and is never inferred from an absent event. · fixture-verified · C0 · F4
- REQ-RUN-341 — The attempt cap (default 3) counts durable dispatch markers. An effect or recovery action cut off that many times settles typed: `tool_error{resource_limit, crash_loop}` for re-executable classes, otherwise `unknown` or `unresolved`. · fixture-verified · C0 · F4, F11
- REQ-RUN-342 — At run close, every effect still dispatched settles `unknown` with reason `run_closed`, and every unresolved `unknown` is resolved `unresolved` with `by: 'run_close'`, in the closing group before the terminal event. · fixture-verified · C0 · F4
- REQ-RUN-343 — The effects conformance kit runs the crash matrix (every executable boundary × class cell, with SIGKILL at the boundary), its mutants and the lease, fence and concurrent-resume tests against every store adapter and against a hand-rolled adoption of `ledger` and `effects`. · fixture-verified · C0 · F4, F6
- REQ-RUN-344 — C0 live acceptance for effects: the reference agent's live leg is killed with SIGKILL during a sandboxed `shell` call and during an `edit`, resumes, and records the typed outcomes the crash matrix specifies. · live-executed · C0 · F4

**Hosted participants (§7)**
- REQ-RUN-350 — A hosted participant's tool calls are recorded as reported intents and settles labelled with the effect-class vocabulary, with no claimed marker, key or delivery guarantee. A reported intent with no settle at resume or close settles `unknown` with reason `participant_crashed`. · fixture-verified · C1 · F14
- REQ-RUN-351 — After an interrupt or a takeover of a hosted run, a reported effect whose process the box killed settles `cancelled{stop: 'hard'}` as mediated, other in-flight effects settle `unknown`, and a participant's interrupt acknowledgement is never taken as evidence that its effects stopped. · live-executed · C1 · F14

**Data model (§3.6)**
- REQ-RUN-355 — Effect payloads carry captured content (arguments, results, pre-images, remote handles, probe evidence, input requests) by reference, argument digests are keyed content digests, and settles written by recovery carry `mediation: 'reconstructed'`. · fixture-verified · C0 · F16
- REQ-RUN-356 — The ledger store keeps the run lease on the run row and enforces partial unique indexes on `dispatched` (run, effect, attempt), `settled` (run, effect) and `resolved` (run, effect). · fixture-verified · C0 · F4
- REQ-RUN-357 — A remote handle is recorded durably (`effects.effect.accepted`) before it is polled or shown. Resume polls it and never re-calls, and a handle the target no longer knows sends the effect to its class's recovery, so a keyed `idempotent` call is re-executed under its key. · fixture-verified · C1 · F3, F9

**Documentation**
- REQ-RUN-360 — The `effects` part publishes its docs page, the hand-rolled adoption example (§3.5), the class and delivery table and the crash matrix with the part. · public · C0 · F4

## Proposed register entries

CSV fragments for the coordinator to merge. Header rows match the register files.

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-R3-001,https://github.com/earendil-works/pi/tree/4a080252f06caf63a525d7873c5d94d3c23887e0,earendil-works/pi tag v1.4.0 (OBS-P3-002 release check),Earendil Works (GitHub),2026-10-22T23:50:41Z,earendil-works/pi@4a080252f06caf63a525d7873c5d94d3c23887e0,inspected-code,"Release v1.4.0 (2026-10-21T22:29:13Z), an ancestor of default-branch HEAD 936e5f40aede (SRC-K3-003); read: packages/durable/src/harness/{agent,scheduler}.ts and packages/durable/README.md; fetched as objects into the shared clone, HEAD left at PIN-005"
SRC-R3-002,https://github.com/google-gemini/gemini-cli/tree/6006c14a4decfe4b891c6263ad6ad5992e404b5b,google-gemini/gemini-cli tag v0.65.0 (OBS-P4r1-003),Google (GitHub),2026-10-22T23:52:54Z,google-gemini/gemini-cli@6006c14a4decfe4b891c6263ad6ad5992e404b5b,inspected-code,"Latest release at git ls-remote 2026-10-22T23:51:23Z; used for shipped-behaviour claims on checkpointing only (PIN-010 is unreleased main); files read: cli useGeminiStream.ts, core services/gitService.ts, utils/checkpointUtils.ts, tools/tool-names.ts, tools/definitions/base-declarations.ts, a2a-server agent/task.ts; fetched as objects, HEAD left at PIN-010"
SRC-R3-003,https://github.com/google-gemini/gemini-cli/tree/4a0749aceac5643e6f85a36d7420314d85e13b52,google-gemini/gemini-cli tag v0.64.0,Google (GitHub),2026-10-22T23:52:54Z,google-gemini/gemini-cli@4a0749aceac5643e6f85a36d7420314d85e13b52,local-measurement,"git rev-parse blob ids of gitService.ts, checkpointUtils.ts, tool-names.ts and restore.ts identical at v0.64.0, v0.65.0 and PIN-010; hook filter lines read; justifies driving the floor-clean 0.64.0 package"
SRC-R3-004,npm:@google/gemini-cli-core@0.64.0,@google/gemini-cli-core,Google (npm),2026-10-23T00:13:30Z,dist.shasum aa14effb17d2f289f11b9fd4fdc74322652a7aca (published 2026-10-13T20:40:56Z),measured-spike,"Installed under spikes/R3-effect-recovery with --ignore-scripts and --before=2026-10-15T00:00:00Z (453 packages; lockfile sha256 66abb99ca8d3d1565e88d70155249e1a64c36d672f5a1477a9faac67c6f793ed, moved unchanged to the gitignored docs/planning/work/R3/spike-locks/ because a base64 integrity string trips the confidentiality sweep; node_modules removed after the run); dist/src/services/gitService.js driven directly, no model"
SRC-R3-005,https://learn.microsoft.com/en-us/azure/architecture/patterns/compensating-transaction,Compensating Transaction pattern,Microsoft Learn (Azure Architecture Center),2026-10-22T23:55:53Z,ms.date 2026-04-16; fetched as Markdown; sha256 3965daf050da2fcebe601a30cc8586c35d3098eb4b1a18b7ee0ab54deed27f1b,official-docs,"Vendor architecture guidance; mechanism only; copy and hash under docs/planning/work/R3/fetch/"
SRC-R3-006,docs/design/R3_artifacts/spike-effect-recovery.md,R3 spike effect-recovery measurement sheet,Heniochos R3,2026-10-23T00:18:33Z,spikes/R3-effect-recovery (uncommitted WIP); oracle crash-matrix.csv sha256 82b4527414717e707aaf582c1547fb341d6d5b745eacdb9503025a499a8ecf5e,measured-spike,"One Linux VM (4 vCPU, ext4); simulated atomic targets; single host; process kills only; N=5 per cell"
SRC-R3-007,git ls-remote https://github.com/earendil-works/pi.git and https://github.com/google-gemini/gemini-cli.git,Default-branch HEAD and release tags (pi; gemini-cli),GitHub (forge metadata),2026-10-22T23:51:23Z,pi HEAD 936e5f40aede and tag v1.4.0 4a080252f06c; gemini-cli tags v0.64.0 4a0749aceac5 and v0.65.0 6006c14a4dec,official-docs,"pi probed 2026-10-22T23:48:46Z, gemini-cli 2026-10-22T23:51:23Z; tags only, no release notes read"
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-R3-001,R3,major,"Effect lifecycle: intended (with its decision) -> dispatched (durable marker per attempt under the current fence) -> settled, with accepted and input_required at C1 and resolved after an unknown settle; the marker is its own commit for compensable, irreversible and precondition-carrying idempotent effects and may fold into the decide group otherwise (answers R2 OQ3)",open,"F1 (pi-durable intent phase; engines via R1 F20; DBOS counter-example); spike B1b rows and mutant M7","U1 (EffectGate API); L7 (kit); R2 store via REQ-RUN-356",docs/design/R3_effect_transaction_model.md#33-the-lifecycle-states-and-commit-groups
FND-R3-002,R3,major,"heniochos/effect-class@1 accepted unchanged (five classes); observe stays distinct from pure (record before dispatch; served on replay); idempotent requires a mode",open,"F2 (derivation over K3 F1, F2; P2 F25)","X1 (vocabulary); R4 (replay rule per class)",docs/design/R3_effect_transaction_model.md#41-the-vocabulary-k3s-five-classes-are-accepted
FND-R3-003,R3,major,"Delivery per class: pure recomputed; observe and idempotent at-least-once with an effectively-once world change and exactly-once observation; compensable and irreversible at-most-once, re-dispatched only on evidence; no exactly-once execution claim",open,"F3 (derivation; spike world counters for every class)","O1 (spec text); R6 (engine mapping)",docs/design/R3_effect_transaction_model.md#43-delivery-semantics
FND-R3-004,R3,major,"Crash matrix: 99 boundary x class cells (93 executable) recover to specified outcomes; spike 465/465 runs at N=5 with 600 SIGKILLs; six rule-breaking mutants killed",open,"F4 (measured-spike)","L7 (effects conformance kit, REQ-RUN-343); X2 (scenario S-a)",docs/design/R3_artifacts/spike-effect-recovery.md
FND-R3-005,R3,major,"Idempotency key = sha256(JCS({runId, effect})), stable across attempts, writers and recoveries, bound to the recorded argument digest and forwarded by keyed tools; recovery, not the model, completes in-doubt keyed effects",open,"F5 (R2 default; Cloudflare stepIdempotencyKey; Stripe via A4 F18; mutant M3)","U1; S6 (key forwarding through admitted MCP mappings)",docs/design/R3_effect_transaction_model.md#44-idempotency-keys
FND-R3-006,R3,major,"Ledger fencing stops a stale writer's dispatch but not its in-flight call; without compute fencing a probe-based recovery double-applied a compensable effect in 5/5 runs; the new holder must stop the old holder's executions before recovery",open,"F6 (spike F1, F2 arms)","S2 (remote session fencing); S1r1 (local kill path); L7",docs/design/R3_effect_transaction_model.md#55-compute-fencing
FND-R3-007,R3,major,"Run lease with a timer heartbeat (leaseMs/3), takeover on expiry, release, dead same-host holder or operator force; a lost lease is a hard stop; measured takeover 537-575 ms for a 600 ms lease and immediate for a dead holder",open,"F7 (Temporal heartbeat contract; Cloudflare claim sizing; spike F1, F3, F4)","R2 store (via REQ-RUN-356); X3 (lease ownership); R5 (timers)",docs/design/R3_effect_transaction_model.md#52-the-run-lease-and-its-timer-heartbeat
FND-R3-008,R3,major,"Compensation is an ordinary decided, idempotent, absence-safe effect run as a saga with an unresolved terminal, automatically only for in-doubt recovery or opt-in cancel; edit pre-images are captured but never applied automatically",open,"F8 (MS Learn compensating transaction; P2 F25; spike C rows, mutant M6)","S7 (cancel and undo UX); W1 (children bottom-up)",docs/design/R3_effect_transaction_model.md#45-compensation
FND-R3-009,R3,minor,"Probes (declared observe tools answering applied / not_applied / indeterminate, with declared consistency) confirm in-doubt at-most-once effects; sound only under compute fencing",open,"F9 (spike Cp, Xp rows; unfenced arm)","X1 (EffectSpec probe field); S6 (admitted probes)",docs/design/R3_effect_transaction_model.md#46-probes
FND-R3-010,R3,minor,"Pending approvals and permitted effects without a marker are never-started: resume keeps the approval until its deadline and re-checks a permitted effect against its recorded argument digest before dispatch",open,"F10 (K1 F9; P7 REQ-POS-805/806; P6 REQ-POS-603; spike B1a/B1b 90/90)","S7 (recheck and approval binding)",docs/design/R3_effect_transaction_model.md#62-the-recovery-procedure-after-any-start-of-a-run-that-has-events
FND-R3-011,R3,note,"OBS-P3-002: pi-durable still Experimental; commits atomic per store (SQLite one transaction, JSONL marker after sidecars with opt-in fsync, IndexedDB one transaction, memory synchronous); requestId dedupe holds only under its single-owner rule (no cross-process fence); crash-loop guard shipped in v1.4.0",open,"F11 (code at 936e5f40aede and v1.4.0); corrects P3 F9 'unreleased at pin'","P3 annotation (coordinator); R4 (task-level parking)",docs/design/R3_effect_transaction_model.md#f11--obs-p3-002-readout-pi-durable-is-still-experimental-its-commits-are-atomic-per-store-requestid-dedupe-holds-only-under-its-single-owner-rule-the-crash-loop-guard-shipped-in-v140
FND-R3-012,R3,minor,"OBS-P4r1-003: Gemini CLI v0.65.0 checkpoints only replace/write_file calls in AwaitingApproval on the interactive path (a2a: every edit request), never shell; shipped restore deleted a user's post-snapshot untracked file and reverted the user's edit in 5/5 runs; Heniochos restore must be scoped to paths the run touched",open,"F12 (code at release tag; spike on @google/gemini-cli-core 0.64.0)","S2 (snapshot kinds, write log); H3 (interactive leg, OBS-P4r1-003)",docs/design/R3_effect_transaction_model.md#47-workspace-snapshots-and-scoped-restore-c1-p4r1-req-pos-707-and-obs-p4r1-003
FND-R3-013,R3,note,"The separate dispatch-marker commit costs about 0.25 ms per at-most-once effect at p50 on SQLite FULL (408 -> 661 us pre-dispatch, means of per-rep medians, N=5)",open,"F13 (measured-spike, provisional)","X3 (non-functional targets); L7 (benchmark)",docs/design/R3_artifacts/spike-effect-recovery.md
FND-R3-014,R3,minor,"Hosted participants' effects are reported only: no marker, key or delivery guarantee; Heniochos gates permission requests, fences compute through the box and settles in-flight effects cancelled{hard} or unknown after interrupts; T4 equivalence weakened for effects",open,"F14 (H1 F6, F15; derivation)","H3 (fidelity grade); L7 (hosting kit)",docs/design/R3_effect_transaction_model.md#7-part-r3-e--hosted-participants-and-reported-effects
FND-R3-015,R3,minor,"Model calls are not effects.effect.* records and recover as observe, except a request enabling provider-executed tools above observe, which records an effect ceiling and is not re-called after a crash mid-stream",open,"F15 (derivation; K3 §6.5, K1 §5.7, P7 REQ-POS-807)","X3 (ruling on K1/K4); R4 (replay)",docs/design/R3_effect_transaction_model.md#83-model-calls-as-effects-a3-open-question-5-and-r1-open-question-2-r3s-half
FND-R3-016,R3,minor,"Durable before visible for effects: no consumer that can act (model request, strategy, parent, approval surface, subscriber) sees an outcome before its settle commits; deltas are non-authoritative",open,"F16 (pi session code; spike M4 killed by 32 cells; B4 45/45 invisible)","L7 (kit); U3 (approval and live surfaces)",docs/design/R3_effect_transaction_model.md#f16--durable-before-visible-holds-for-effects-only-if-the-settle-precedes-every-consumer-that-can-act-pi-durable-publishes-only-committed-state-and-the-spikes-visible-before-settle-mutant-was-killed-by-32-cells
FND-R3-017,R3,note,"R3 decisions that amend proposals in frozen notes: K3 §6.2 precondition digests move from the intent to the dispatch marker; K3 §7.6 task creation record moves to effects.effect.accepted; K3 REQ-KRN-439 refined for keyed idempotent calls; K3 EffectSpec gains probe, compensation.from key|snapshot and absenceSafe, plus two registry rules; K3 CallOutcome gains abandoned; R2 §3.5 per-call groups split for at-most-once classes; K1 INV-2 allows the pure one-group fold (CG-6)",open,"§8.1, §8.2, §3.3","X1 (reconciliation); U1 (schemas); coordinator (annotations on K1, K3, R2)",docs/design/R3_effect_transaction_model.md#8-answers-to-questions-routed-to-r3
FND-R3-018,R3,note,"S3 (authority) was accepted during R3 and, per the dispatch, not read: R3's authority-side assumptions (decisions for probes and compensations, recheck on resume, repeatOf default ask) need reconciliation with S3's accepted design",open,"Process: dispatch instruction; S3 done at 2026-10-22T23:55:50Z","X3 (reconciliation); S7 (policy defaults)",docs/design/R3_effect_transaction_model.md#open-questions
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-P3-002,"Has pi-durable left Experimental status, and do its storage code paths implement spec invariant 1 (atomic commit) and requestId dedupe; has the crash-loop guard shipped in a release? (superseding row 2026-10-23: readout at R3)",R3,R3 start,Re-read of packages/durable/src/storage/* and harness scheduler at the then-current pin; git show <release tag>:packages/durable/src/harness/agent.ts for DEFAULT_RESTART_LIMIT,R1/R3 design wording for REQ-POS-305 to REQ-POS-308 (not blocking),"Satisfied at R3 (2026-10-23, F11): at default-branch HEAD 936e5f40aede (unchanged at git ls-remote 2026-10-22T23:48:46Z) and release v1.4.0 (4a080252f06c): README still Experimental; commit paths of all five stores read (SQLite one BEGIN IMMEDIATE transaction with adoption after COMMIT, synchronous=NORMAL; JSONL a main-file marker after its sidecars, flushed only with opt-in fsync; IndexedDB one readwrite transaction; Cloudflare reuses the SQLite store; memory synchronous): atomic commit yes; requestId dedupe yes but only as a check on the single in-process mutation line with a non-unique index and no cross-process locking; crash-loop guard (DEFAULT_RESTART_LIMIT = 5, scheduler counts and parks) present at tag v1.4.0, so shipped; R3 wording in REQ-RUN-304 and REQ-RUN-341",satisfied
OBS-P4r1-003,"Does Gemini CLI checkpointing, with checkpointing on and an auto-edit approval policy, skip edits approved by policy and every shell command in a model-driven interactive session? (superseding row 2026-10-23: restore half answered at R3; re-owned from 'R3 (local spike; $0)' to H3, which owns governing Gemini-class black boxes)",H3,"When a Gemini credential exists (Q-49) or a recorded-model driver for the interactive CLI is available","Spike sheet: gemini-cli at a release tag, interactive, checkpointing on, auto-edit policy, one model-proposed edit and one shell command; checkpoint directory listing; /restore",none (R3 §4.7 rules rest on code at the release tag and the measured restore),"Re-owned at R3 (2026-10-23, F12): restore half measured on the shipped @google/gemini-cli-core 0.64.0 GitService (files byte-identical at v0.65.0 and PIN-010): a file the user created after the snapshot was deleted and the user's edit to a tracked file reverted in 5/5 runs, gitignored and pre-snapshot files kept; coverage half read at release v0.65.0: the interactive CLI checkpoints only replace and write_file calls in AwaitingApproval (a2a server: every edit request), never shell; the model-driven leg was not run (no Gemini credential, Q-49 pending); H3 owns the remaining leg as part of governing Gemini-class black boxes",open
OBS-R3-001,"Does the effects crash matrix (REQ-RUN-343) pass on macOS with SQLite fullfsync=ON, and what does the separate dispatch marker cost there?",L7,L7 conformance-kit build (build round 1),"Kit run on macOS arm64, every executable cell N>=5, plus the cost leg N>=5 with warm-up discarded; pragmas recorded",REQ-RUN-343 on macOS; F13 per-OS cost,L7 note,open
OBS-R3-002,"For each remote sandbox backend S2 evaluates, can a takeover fence the previous holder's session (a generation that refuses older requests, or kill-by-run), and does the backend expose a per-run write log for scoped restore?",S2,S2 start,"Per-backend API reading at pinned docs or SDK code, plus one probe per backend with an existing account (Q-17), recording fence and write-log support",REQ-RUN-333 (remote compute fencing); REQ-RUN-329 (scoped restore),S2 note,open
OBS-R3-003,"Does the C0 live leg survive SIGKILL during a sandboxed shell call and during an edit, resuming with the typed outcomes the crash matrix specifies?",X4 (live plan) with L7,Build round 1 live verification,"Live run with a real model, the default-on sandbox and the SQLite ledger: kill -9 at B3 of a shell call and at B4 of an edit; ledger events and the model-visible outcome recorded",REQ-RUN-344 (AC-R3-7),X4 live-core plan,open
OBS-R3-004,"Which C0 and C1 tool targets honour forwarded idempotency keys or offer a probe (common MCP servers, git hosts, package registries, HTTP APIs the reference agent calls), so their tools can be declared idempotent{key} or carry a probe?",S6 (admission mappings),S6 start,"Per-target documentation or code read at a pin, recorded as an admission-mapping table (key field, probe call, consistency)",REQ-RUN-311 and REQ-RUN-327 coverage in practice,S6 note,open
OBS-R3-005,"Do batch waves (one marker commit for several calls) and code-mode cells (nested effects recovered before the cell replays) recover per the crash matrix when several effects are in doubt at once?",L7,L7 conformance-kit build,"Kit extension: crash after a wave's marker commit with three calls of mixed classes; crash inside a code-mode cell after its second nested call; N>=5 each",REQ-RUN-301 waves; K3 REQ-KRN-444 with R3 recovery,L7 note,open
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
R3,elapsed_minutes,64,,actual,"R3 worker wall clock from brief read 2026-10-22T23:38:54Z to final checks 2026-10-23T00:43:18Z per docs/planning/work/R3/progress.md: accepted-note anchors 23:38-23:44Z, code reads at four repositories 23:48-23:53Z and 00:23-00:26Z, one web fetch 23:55Z, spike build and runs 23:58Z-00:18Z (written in parallel with the note), note sections to the end, then proofreading and closing checks (lockfile moved out of the committable spike path); no subagents",2026-10-23T00:43:18Z
R3,inference_usd,,USD,not-measured,"R3 worker session; no paid API calls; host model inference not metered; blank is unknown, never zero",2026-10-23T00:43:18Z
R3,other_usd,0,USD,actual,"R3 spike effect-recovery: local only (Linux VM); node:sqlite, one npm package tree installed past the floor; no paid calls or services; cost 0 local",2026-10-23T00:18:33Z
```
