# ADR-319: The composed run's instruction set

- **Status:** Accepted
- **Date:** 2026-12-02
- **Ticket:** T94k
- **Requirement ids:** REQ-DX-110, as a part: the composed run's instruction set, as `sdk` assembly code adding no mechanism. Bound here but not stamped (each owned by its landed ticket): REQ-RUN-216 and REQ-RUN-219 (T21); REQ-KRN-701, REQ-KRN-705 and REQ-KRN-719 (T53); REQ-KRN-501 (T66); REQ-POS-204; REQ-SEC-328.
- **Spec:** K5 §3.2–§3.4 (selection, binding, resume), K2 §3.6 (the P-transcript) and K2:1379 (the context tier), R2:977 (a blob's commit with its group), S6:1009 (repository instructions untrusted). Closes ADR-310 Part 3, item 17. Amends ADR-301 decision 8 and ADR-196 (as ADR-310 decisions 11 and 13 amend it). Builds on ADR-296 decisions 3 and 4, ADR-299 decisions 6 and 12, ADR-301 decisions 4 and 12, ADR-305 decisions 9 and 10, ADR-307 decisions 1, 3 to 5, ADR-311 decisions 5, 12 and 13, and ADR-313.

## Context

T94g.1 built the instruction compile in the composed run's `createRun` wrap and met a stop-rule item: `instruction.discovered` references only the stored set, so the store never commits a bound file's path, scope base, body or label, and the first request after a bound `AGENTS.md` ended `content_missing` (ADR-310 Part 3, item 17). Two further points went with it: a declared workspace was materialised at the first command, after any compile at the header, and an absent placement root is refused `root_ambiguous`.

Its items came here as follows. Every path is under `docs/planning/work/_coordinator/` in the main checkout.
- Cut 4 and the finding, by the coordinator's worker rulings 1 and 2 for T94g.1 (`2026-12-01-T94g.1-worker-ruling-1.txt`, SHA256 `a0d3d091c124d5f913a5421619067ee696340038ad8e5c33f844a962b3cacf1c`, point 2; `2026-12-01-T94g.1-worker-ruling-2.txt`, SHA256 `e53e38b479665f4b49ecb7e09e6dbad190cdd092dba82aab5fb8332ab400a97c`, points 1, 2 and 5).
- The split of T94k's first draft, by the coordinator's rulings 2 and 3 for T94k (`2026-12-02-T94k-ruling-2.txt`, SHA256 `16e673ac06e7ce93aaa69396f8dabe6a63d20eea0a116b589800c4d784089434`; `2026-12-02-T94k-ruling-3.txt`, SHA256 `2822158e6cda4870018e916bfcb96fe5ea6acc2318b945368c9cbdcf72417a86`).
- Form (a), the pre-1.0 majors of `ledger`, `instructions` and `sdk`, and a refusal in the wrap suspending the run, by ruling 4 for T94k (`2026-12-02-T94k-ruling-4.txt`, SHA256 `a8864125b2d5c9f734dc1623a586eb4b5d76e7848acf42e0af37ba0e37164104`), points 1 and 3.
- The order with one `context` fold rule, and the census on to T94k.3, by ruling 5 for T94k (`2026-12-02-T94k-ruling-5.txt`, SHA256 `7665b5f4111a390eee221a686100295edbcef1444326f5415d09da59e88e5691`), points 1 and 2, applying review 1 (`docs/planning/work/BUILD/inserts/T94k/review-1.md`, SHA256 `77b0f934952c08e133e3a2e7ff5858cd613f95114a0df0dbb8149fd377d0cba0`).

No stop rule fired, and the size checkpoint before deliverable 3's order read 981 changed lines.

## Decision

1. **The host files reader** (`sdk/src/defaults/host.ts`). `HostReaders` and `CompositionHost` each gain `instructionFiles`. In production it is `instructions`' `nodeFiles`, which reads with no link followed; it is read only when called (ADR-299 decision 6). `sdk` imports `nodeFiles` from `instructions` and no file-system module for it, and T94b's source scan holds. In tests, `world` injects `filesUnder(root)`: `nodeFiles` behind a guard that refuses `path_escape` any root whose resolved path lies outside the world's resolved temporary root, and any list or read below one. The scan's `READERS` holds seven readers, and a port built with all but `instructionFiles` fails it.

2. **The compile's site and order, at a start** (`composed-run.ts`, the `createRun` wrap and `instructionSet`). After the header, `broker.admit` and `budget.open` (ADR-305 decision 9), the wrap runs, in order:
   1. **The hand-over.** It calls the run's `opened` with the header's writer, so the run's gate, recorder, contexts and generation exist (ADR-307 decision 5). **The guard:** `opened` returns at once when the run's writer is already the writer it is given, so `ledgerOf`'s later call with the same writer does nothing. A throw from the hand-over is caught and returned as the wrap's refusal, typed (a `RefusedError`'s own, else `not_admitted` at `["opened"]`): a throw from `createRun` would suspend the run `ledger_unavailable` and settle the header as uncommitted (`kernel.ts`, `drive`).
   2. **A declared workspace's materialisation** (decision 6).
   3. **The compile:** `compileRunSet` (`sdk/src/defaults/run-instructions.ts`), `compileInstructions` over the placement's workspace roots, under the opaque ids `root-1`, `root-2`, … in order. Its `files` is `host.instructionFiles()`, and its `content` port is the handed writer's `content.capture` (with the declared option, decision 5) and the store's reader. The selection's `generation` is the run's current one (`runContext`'s, read after the hand-over, so its writer member is the lease's fence). Its `workspace` is not given, so the set records `unknown`: the composed run makes no workspace trust decision at C0, and REQ-SEC-328 holds a repository source untrusted whatever the decision (REC.2).
   4. **The record:** the compile's drafts, `instruction.discovered` alone, appended through the handed writer with `tryAppend`, before the kernel's loop and so before any model request. The writer attributes it to the producer the header names for the `instructions` instance (ADR-301 decision 4). The holder takes the bound set (decision 4).

   **Each step's refusal** returns from the wrap, so the kernel suspends the run `recording-degraded` before its loop, with the refusal as its exit's error, and no model call is made (ADR-305 decision 10): a refused hand-over; a refused materialisation (its refusal, the floor's case among them); a refused compile (`root_ambiguous`, `bounds_exceeded`, `path_ambiguous`, `source_changed`, a capture's refusal); a refused append (the `AppendError`'s refusal detail, else its code at `["instructions"]`). A refusal before step 1 (the broker's or the account's) leaves the hand-over to nothing, as it did.

3. **The compile site's channel input** (`RunSetChannels`: the selection's `versions` and the deps' `channels`). It is one optional input of `compileRunSet`, empty here: the composed run binds no version at T94k. T94k.2's skills catalogue joins the compile through it (`catalogueChannel`, `SKILL_CATALOGUE_REQUEST`), so `instruction.discovered` binds the catalogue's version.

4. **The set holder** (`setHolder`, `InstructionSetHolder`), the plan's `instructions` filler. `buildRun` builds it before the assembly and gives it to `definitionComponents` as `instructions`.
   - It carries `BoundInstructions`' five members as getters over the bound set; read before the set is bound, each throws a `RangeError`. It has one method, `current()`, which answers the bound set or undefined, and a `fold` getter: the rebind's `InstructionFold`, none at a start.
   - **The read.** The context plane's `instructions` input reads `instructionsFromAssembly(assembly)[0].current()?.set`: the call goes through compose's guard on the filler (`compose/src/assemble.ts`, `slot` and `invoke`), so compose counts it. A getter would count no call (`intercept`), which T94k.3's census needs.
   - **Against ADR-296 decision 4** ("the instruction set, which the host compiles before assembly"): the filler is no longer a set compiled before the assembly but the run's holder of one, bound in the wrap after the header (or at a resume, before the assembly). The plan identity is unchanged: `definitionComponents` takes the holder as it took a plain `BoundInstructions`, and no plan digest moves. `DefinitionFillers` is unchanged, since `test/program.ts` and `digests.test.ts` build the filler as a plain set; the run reads the method through the `sdk`-local `InstructionSetHolder`, which is not exported.
   - `ComposedRunSeams.fillers` and its stand-in are removed.

5. **The finding's form, (a)** (D-T94g.1-1).
   - **`ledger`:** `CaptureOptions.children`, an optional list of `ArtifactRef`s. Each must be content this writer staged or confirmed, or a blob the store's committed set holds; any other is refused `content_child_unresolved` at `["children", <index>]`, and nothing is staged. The children are passed to the writer's staging as digests, so `blobs` sends each with the first group whose records reference the capture, as a request manifest's chunks are sent. Bytes captured again while still staged take the union of both captures' children. No reader, record or commit rule changes: a child is sent with its parent or was confirmed, and a refused group confirms neither (REQ-RUN-219).
   - **`instructions`:** `ContentPort.capture` declares the option (`CallOptions & { children? }`). `compileInstructions` captures the stored set last, as it did, naming as its children every ref the set holds: each item's path, scope base, targets and body, and its label. Nothing else in the compile, its records or `resumeInstructions` changes.
   - **`sdk`** passes the option to the handed writer's `content.capture`. A content port that drops it fails deliverable 1's first case: the bound file's path, base and body read `missing` from the store, so the context tier's read is refused `content_missing` (`context`'s `readTexts`) and the run ends `failed/internal` before any request (`composed-children-mutant.test.ts`).

6. **The order: materialise, then compile** (amends ADR-301 decision 8; takes, for the instruction set's sake, the alternative ADR-310 did not take, "materialising before the first request").
   - When the request declares a workspace (`ComposedRunRequest.workspace`; T94i's eval subjects declare one, ADR-313), the wrap awaits `ready()`, the memoised materialisation the kernel's hook and the placement handle call, so neither runs it again. The compile then reads the tree the run's commands see, in one walk.
   - **Its records.** Inside the wrap the kernel holds no writer yet, so its part sink refuses `header_order`. While the wrap awaits the materialisation, the sandbox's records (the probe, the placement's reference and the materialised fact) go through the handed writer, as they do in the completion section (`run-records.ts`, `RunRecordRoute.completing`).
   - **What moves:** a declared workspace's placement opens and materialises at the header, so a run that never commands still materialises; its effect is the run's first, so a later call's gate ordinal is one higher than the plane's own count (`composed-stages.test.ts`'s intents); a refused materialisation, the floor's protected `AGENTS.md` among them (D-T94d-1), suspends the run at the header with no command and no model call, where it failed the run at the first command. The order reaches nested files only: a root `AGENTS.md` is floor-protected.
   - A run with no declared workspace is unchanged: its placement root is compiled as it stands, and its materialisation stays at the first command.

7. **The `context` fold rule** (amends ADR-196, as ADR-310 decisions 11 and 13 amend it). An effect whose settle names the workspace materialisation leaves no item in the P-transcript, nested or not: a settle whose `outcome.tool` is `workspace.materialize` removes the place its effect's dispatch took, if any, and adds nothing.
   - The settle names its own tool (the gate refuses one naming another), so the rule reads only a record `TRANSCRIPT` already folds. It adds no source and no `TranscriptView` member.
   - `context` has no `sandbox` edge, so the id is `sandbox`'s reserved string (`MATERIALIZE_TOOL`), written in `context` as a constant. An `sdk` case holds the two equal by behaviour: the settle the composed run records names `MATERIALIZE_TOOL`, and its first request carries no materialisation; with the rule unmatched (`composed-fold-mutant.test.ts`), it carries the `WorkspaceMaterializedBody` as the user's text.
   - **Its reach.** Before this ticket the materialisation always ran nested in a command's dispatch, which the fold already gave no place, so no lineage recorded before it folds differently. `TRANSCRIPT`'s `schemaVersion` stays 2, and every existing `context` case passes unchanged.
   - **Its version.** It changes no exported type, so `context` is 0.7.1, a patch, and `kernel`'s and `sdk`'s `^0.7.0` hold.

8. **A missing workspace root.** `nodeFiles` resolves each root to an existing directory and refuses an absent one `root_ambiguous`, which `compileInstructions` returns. So a run whose placement root is absent at the compile (an undeclared workspace, or one whose materialisation made nothing) is suspended `recording-degraded` at the header with that refusal as its exit's error, no `instruction.discovered` and no model call. A declared workspace's root exists once materialised. **For REC.2, with D-T94e-1:** such a run cannot be resumed (decision 9), so it stays suspended at its last record; ending it `refused` instead needs the kernel.

9. **The rebind on a resume** (`rebindRunSet`). A resume calls neither `opened` nor `createRun`, and `resumeRun`, T94h's handlers and its sweep all reach `buildRun` with a `resumption`. Given one, `buildRun` calls `resumeInstructions(reader, run, { content, roots })` after the placement root's check and before the plan's bind and the assembly:
   - its content port reads through the store's reader; its capture refuses `feature_unavailable`, since a resume captures nothing;
   - its roots are the placement's workspace roots under the start's ids, their paths as given, never resolved, so nothing is read from the host (REC.2: a later selection resolves them through the files reader);
   - the holder takes the rebound set and the fold, which T94k.2's skills resume reads the bound catalogue version from.
   - **Why not the resumer port's `finish`:** it runs after the takeover, and the assembly's filler and the context plane need the set before the kernel is built.
   - **The answers.** A refusal returns from `buildRun`, so `resumeRun` closes the broker and returns before any takeover, appending nothing, with the head unchanged: `instruction_not_bound` (a lineage with no `instruction.discovered`, a run suspended at the header before its compile committed), `required_instruction_unavailable` and `digest_mismatch`. `resumeComposedRun` answers it typed; T94h's handler answers it as the handle's `resume_refused` exit, and the sweep counts it refused by its code. For REC.2: such a run stays suspended at its last record.

10. **The versions, as the gate sized them** (`pnpm semver`: pass, five changes):
    - `ledger` 0.17.0 (`CaptureOptions` `signature-changed`, a pre-1.0 major) and `instructions` 0.3.0 (`ContentPort` `signature-changed`), both approved for START by ruling 4 for T94k, point 1. `sdk`, the one ranged dependent of each, moves to `^0.17.0` and `^0.3.0`; `budget` and `effects` hold `ledger` as `workspace:*`.
    - `context` 0.7.1 (no exported type changes).
    - `sdk` 0.10.0 (`ComposedRunSeams`, `HostReaders` and `CompositionHost` `signature-changed`), approved by the same point. No new `sdk` export; ADR-296 decision 3's table is unchanged.
    - `contracts` does not change, and the lockfile is unchanged.

11. **ADR-310 Part 3, item 17 is closed** here: decision 5 is the finding's fix, decision 6 its first further point and decision 8 its second.

## Consequences

- Every composed run commits its instruction set before its first request, and each bound file's path, scope base, body and label are committed facts, so a request is rebuilt from the ledger alone (REQ-POS-204) and a resume reads its set from the store alone.
- A bound file changed after the start never reaches the run; it would reach a later run's compile.
- The hand-over now runs inside the wrap for every start, before the compile; its order relative to the broker's admission and the account is as before.
- A declared workspace materialises at the header, at the cost of moving the materialisation's effect ahead of every call and suspending a refused one at the header.
- T94k.2 joins the compile through decision 3's input and reads the committed set and the rebind's fold; T94l reads the bound items' labels; T94k.3's census counts the holder's call; T94n's byte scan (D-T53-3) has committed instruction content to scan.

### Points for REC.2 (where the spec, K2 or K5 is silent)
- The set's `workspace` is `unknown`: the composed run makes no workspace trust decision at C0 (decision 2).
- A refusal in the wrap suspends the run, and its resume is refused `instruction_not_bound` (decisions 8 and 9; D-T94e-1).
- The rebind's roots are given paths, unresolved (decision 9).
- Bytes recaptured after their capture committed do not send the later capture's children: the parent is confirmed, and its children were sent with it when it first committed (decision 5).
- The materialisation's settle is excluded from the P-transcript by tool id, a reserved string `context` holds without a `sandbox` edge (decision 7).

## Alternatives considered

- **(b) An additive `contracts` revision, `instruction.discovered@2`, naming each item's refs in its body.** Not taken: `@1`'s `maxBodyBytes` is 59,062 under the stores' 65,536-byte record limit, `loaded` holds up to 80 entries, and a content ref is about 800 B at the schema's bounds (from `instruction.revealed`'s 1,180 B and `instruction.suppressed`'s 337 B), so even one ref per entry does not fit one record. A new per-item kind changes X1's canonical registry, a spec artifact and the operator's.
- **(c) An `sdk`-only form,** serving the staged bytes from memory or rebuilding refs from a request manifest. Not taken: either leaves a model-visible input outside the ledger (REQ-POS-204) or puts content mechanism in `sdk` (REQ-DX-110).
- **An undeclared option,** passing `children` through `ContentPort.capture` without declaring it. Not taken: a port that ignores it commits nothing and fails later `content_missing`.
- **Compiling a declared workspace's files from its manifest** (`file` entries' text, `local` entries' sources). Not taken: it needs a view over `sandbox`'s walk with its exclusions and `select`, as a `sandbox` major or `sdk` mechanism, and reads the files twice.
- **A `TranscriptView` member, or an `sdk` filter over the lineage,** to keep the materialisation out of the request. Not taken: a member sizes `signature-changed` (`context` 0.8.0); a filter, or an id passed in from `sdk`, would have to reach `TRANSCRIPT`, the resumer's projection, `inspect` and `context`'s own oracles and prefix check, or they would hold an item no request held.
- **The compile at `opened`.** Not taken: `ledgerOf` calls `opened` synchronously and swallows its fault, so a refused compile could not suspend the run.
- **Getters for the run's read** (T94g.1's reference patch). Not taken: compose counts no getter, and T94k.3's census needs a counted call.
- **The rebind in the resumer port's `finish`.** Not taken: it runs after the takeover, after the kernel is built.

## Revisit trigger

- A composed run binds a workspace trust decision, or REC.2 rules on any point above.
- T94k.2's catalogue cannot join the compile through decision 3's input.
- A materialisation runs at the top level other than in the wrap, or a second effect needs excluding from the P-transcript by tool id.
- A run's placement root needs creating by the composition rather than by its host or its materialisation.
