# R1 — Run-ledger prior art and candidate event taxonomy

**Stream:** R · **Kind:** research
**Researched:** 2026-10-21
**Author:** R1 worker (wave 1, `synthesize-spec mode=run`, fresh context)
**Ledger rows covered:** R1
**Allocated REQ range:** REQ-RUN-100 … REQ-RUN-199
**Pins:**
- `temporalio/temporal@4fa3ed47e7d021f43bc68c608eb3ec0bf64f48b9` (A2 PIN-052; clone `~/heniochos-audits/temporalio__temporal`)
- `temporalio/sdk-typescript@dd05c44628df69585cca1f055135e6e4bf18b247` (A2 PIN-053; clone `~/heniochos-audits/temporalio__sdk-typescript`)
- `restatedev/restate@989a0ee25b1ccb82b608739190c200c751ccb9fc` (A2 PIN-054; clone `~/heniochos-audits/restatedev__restate`; forge licence NOASSERTION, boundary in §2.2.1)
- `restatedev/sdk-typescript@b1080a11984b35419e0e825a0e82bc17c656a22d` (A2 PIN-055; clone `~/heniochos-audits/restatedev__sdk-typescript`)
- `dbos-inc/dbos-transact-ts@69e4805fd8c8f246e6476e11e49e294056d07498` (A2 PIN-056; clone `~/heniochos-audits/dbos-inc__dbos-transact-ts`)
- `langchain-ai/langgraph@a24fc97778fca67cfac4cd3fc63e508ee1d29f59` (A2 PIN-031; clone `~/heniochos-audits/langchain-ai__langgraph`)
- `langchain-ai/langgraphjs@e0d15d6cab4a2356cffc3ad2aacbaabf63612c4c` (A2 PIN-032; clone `~/heniochos-audits/langchain-ai__langgraphjs`)
- `OpenHands/software-agent-sdk@0996c33916c2a977ea9fe38deee660ff0e1389f2` (A2 PIN-025; clone `~/heniochos-audits/OpenHands__software-agent-sdk`)
- `cloudflare/agents@fc7f59fb00e7ae0045086b094b94a22abc760206` (A2 PIN-020; clone `~/heniochos-audits/cloudflare__agents`)
- `vercel/workflow@d9bcbf62d39a61eac070ca67111b90c425e04d05` (A2 PIN-022; clone `~/heniochos-audits/vercel__workflow`)
- `langfuse/langfuse@6343bd819089b5fb34795e8e4bd0f095068d5385` (A2 PIN-057; clone `~/heniochos-audits/langfuse__langfuse`; forge licence NOASSERTION, boundary in §2.8.1)
- `earendil-works/pi@22dc6c26f3c530e11b8cc40443ecdce2b3c84116` (A2 PIN-005; clone `~/heniochos-audits/earendil-works__pi`)
- `openai/codex@c465563aa9626d99420062135b187d299f904f81` (A2 PIN-017; clone `~/heniochos-audits/openai__codex`)
- Prior program (context only, `prior-program`): HarnessHarness clone `local-only-docs/HarnessHarness` @ `7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec`, `crates/hh-ledger/src/` (lib.rs, event.rs, classes.rs, export.rs, retention.rs, effect.rs headers).
- `langchain-ai/deepagentsjs@3f2460333e24a1b15857c2e172c6c191cdbcc690` (A2 PIN-013; clone `~/heniochos-audits/langchain-ai__deepagentsjs`; used only for OBS-P5-002, §6).
- Web pages (single-point stamps in each finding; copies under `docs/planning/work/R1/fetched/`): the ten pages in the proposed sources rows SRC-R1-001 … SRC-R1-010.

**Confidence overall:** medium-high. Every system's record rests on code read at its A2 pin and every published limit on a fetched official page; the persistence slice was read to the §8.3 minimum for all ten systems, but no other slice, and nothing was built, run or measured, so the H1 verdict is a synthesis of prior art and Heniochos's own write-path cost and projection lag remain open (OBS-R1-001, OBS-R1-002).

## 0. Scope and method

- **Unit.** A survey of how ten systems record runs, across thirteen repositories (Temporal and Restate each have a server and a TypeScript SDK; LangGraph has Python and JS packages). §2 gives one persistence/events record per system, §3 the comparison table, §4 the analysis for landscape H1 and thesis T1, and §5 a candidate event taxonomy mapped to A3 parts. §6 reads out the five open observation obligations that name R1. Brief questions are answered in §1.
- **Slice scope.** This is a survey, not a nine-slice audit. For each system only the **persistence/events** slice is taken to the CONVENTIONS §8.3 minimum record. The other eight slices (loop, context/compaction, tools/ACI, permissions/sandbox, extension surface, observability/eval hooks except where they touch the run record, multi-agent, protocols) are **out of this unit's scope**, not `n/a`. Several of them were audited in accepted notes (P3 pi, P6 Codex, P7 Cloudflare and Vercel Workflow, P8 OpenHands SDK, P1r1 Mastra). Those notes served as a map only: every line cited here was re-read at the pin in this session.
- **Record per system.** Each subsection carries a table with nine rows: record types; storage format and path or table; ordering and sequence scheme; fencing / single writer; idempotency and dedup; resume, fork and replay; checkpoint before side effect; schema versioning; retention and size limits. A tenth row states what the design optimizes (ordering, fencing, replay, query, volume). Each subsection ends with its minutes and file-read count, derived from the heartbeats in `docs/planning/work/R1/progress.md`.
- **Method.** Static reading of the working trees at the A2 pins only. Nothing was built, installed or run, and no paid call was made. No clone was modified, moved, fetched or pulled, and no git history command was run. Q-32 addendum: this worker had only a sequential search helper, so each system got at least one read-only search pass whose prompt carried the standing rules (confidentiality, nothing cited that was not read, read-only, compact locators only). Every helper locator used was re-read directly before it was cited. Each system's section was written to disk and logged in the progress file before the next system was started.
- **Published limits.** Fetched from official docs with single-point Retrieved stamps; a copy of each page is saved under `docs/planning/work/R1/fetched/`.
- **Read windows (Q-30).** Pinned reads carry a heartbeat-bounded window per system (given in each subsection). Web fetches carry single-point stamps.
- **Precedence.** Tests > implementation > in-repo docs > website and blog (CONVENTIONS §8.2). Where docs and code disagree it is recorded as `CONTRADICTED`.
- **Prior program.** HarnessHarness `crates/hh-ledger` (the operator's own prior program, local-only for collaborators) was read for context and is cited only as `prior-program`. No load-bearing claim or requirement rests on it alone: each lesson it suggested is backed by public code or a written `derivation`.
- **Confidentiality.** No proprietary prior-project material was used.

## 1. Summary

1. **How the ten systems record runs (brief question 1, §2).**
   - The four durable-execution engines keep a per-run, densely ordered, append-only record under a writer fence: Temporal's branchable event history with a shard `range_id` fence and a task outbox (F1); Restate's command and notification journal under leader-epoch fencing (F4); DBOS's step-outcome rows under an `owner_xid` token (F6); Vercel Workflow's typed per-run event log with dense slots and a per-run spec version, whose in-band fence is implemented but not yet used by the runtime (F13).
   - LangGraph keeps parent-linked state snapshots plus per-task writes with no fence (F8). OpenHands keeps one JSON file per event in a parent-linked tree (F10); its Agent Server adds a lease-generation write fence (F26). Cloudflare spreads a run across purpose tables in one Durable Object SQLite database (F11). pi and Codex keep JSONL transcripts: pi as a typed tree with append-only context edits (F17), Codex as rollouts under a writer lock with an SQLite projection (F18).
   - Langfuse is not a run record at all: one wide, mostly immutable ClickHouse row per span, behind a raw S3 event store (F15).
2. **Published limits.** Temporal: 51,200 events or 50 MiB per history, hard; continue-as-new suggested at 4,096 events or 4 MiB (F2). Restate: completed journals kept 24 h by default; 32 MiB records (F5). Durable Objects: 10 GB per object, 2 MB per row (F12). Vercel World: 25,000 events, 10,000 steps, 2 GB per run (F14). Langfuse: 5 MB per request (Cloud), 4.5 MB in code, 1,000–20,000 requests per minute (F16). LangGraph full snapshots grow O(N²), and `DeltaChannel` saves 41× at 200 turns, not the landscape's 100× (F9).
3. **What each optimizes (brief question 2, §3).** The engines optimize ordering, fencing and replay. LangGraph optimizes resume and time travel, then volume. Cloudflare optimizes co-location and cost. The transcript tools optimize readability and branching. Langfuse optimizes query and volume through denormalized, immutable wide rows (F16).
4. **Landscape H1 and thesis T1 (§4): mixed.** The projection reading is supported. The engines converge on the journal shape (F20), and several systems already derive query stores from a source log (F3, F13, F15, F18). The strong single-store reading is contradicted: all seven runtime systems keep trace and search physically separate (F21), lifetimes and volumes differ (F22), and harness event streams drop approval facts (F19). The verdict (F24) restates T1 as one logical, immutable, fenced ledger with several derived physical projections, each with declared lag and loss.
5. **Taxonomy (brief question 3, §5).** Sixteen event families, owned by A3 parts and served by seven projections (replay state, transcript, span tree, audit index, eval rows, search row, live stream). The envelope has 23 fields, including dense sequence, writer fence, schema version, parent and causal links, correlation and idempotency keys, effect disposition, mediation, durability and retention class, and redaction labels (F25).
6. **Inherited obligations (§6).** OBS-P8-004 is answered (F26) and OBS-P5-002 is answered (F27, which corrects FND-P5-005 for langgraphjs). OBS-P7-001, OBS-P7-002 and OBS-P3-002 are partly read at the unchanged pins and stay open for their co-owners.
7. **Requirements.** REQ-RUN-100 … REQ-RUN-115 (16 proposed). No operator ruling is needed.

## 2. How each system records a run

Each subsection gives the persistence/events minimum record, then the findings that carry it. "Optimizes" names the property the physical layout serves first.

### 2.1 Temporal (server and TypeScript SDK)

Read window 2026-10-21T17:24:38Z–2026-10-21T17:26:53Z · 15 files read (10 server, 5 SDK) · 3 minutes · one helper search pass (server). Licence MIT for both repositories (A2 manifest).

| Property | Record |
|---|---|
| Record types | Workflow history events, written in batches ("history nodes"); a mutable-state row per execution; task rows (transfer, timer, visibility, replication, archival) as an outbox; a separate visibility row per execution |
| Storage | SQL or Cassandra. `history_node(shard_id, tree_id, branch_id, node_id, txn_id, prev_txn_id, data, data_encoding)` and `history_tree` for branch metadata; `executions(… next_event_id, last_write_version, data, state, db_record_version)` (F1) |
| Ordering | Dense per-execution event ids. `node_id` is the first event id of a batch and `next_event_id` is held in mutable state; the history count check computes `NextEventID − 1` (F1, F2) |
| Fencing | Per-shard `range_id`: every write transaction locks the shard row and fails with `ShardOwnershipLostError` if the range id moved (F1) |
| Idempotency | Request ids attached to the event they produced (`RequestIds` map with event type and id); activities are at-least-once and their idempotency is the user's (F1) |
| Resume / fork / replay | Replay re-executes workflow code against history and throws `DeterminismViolationError` on mismatch; `runReplayHistory` replays a stored history offline; reset forks a new history branch at a node id (F1) |
| Checkpoint before effect | Yes: an activity task is an outbox row keyed by the `ActivityTaskScheduled` event id, added to the same mutable-state update (F1) |
| Schema versioning | Code versioning in history through `patched(patchId)` markers; DB schema in versioned migration directories; blobs carry `data_encoding` (F1) |
| Retention and limits | 51,200 events or 50 MiB per execution history (force-terminate), warnings at 10,240 or 10 MiB, continue-as-new suggested at 4,096 events or 4 MiB, 2 MiB per event blob, 8 MiB mutable state; namespace retention drives archival and deletion after close (F2) |
| Optimizes | Ordering, fencing and deterministic replay per execution; query is delegated to a separate visibility store (F3) |

### F1 — Temporal records a run as a fenced, dense-sequenced, branchable event history plus a mutable-state snapshot and a transactional task outbox

**Claim:** A Temporal execution is an append-only history of batched events keyed by tree, branch and first event id, written under a shard range-id fence together with a mutable-state row whose task list acts as an outbox, and replay re-runs workflow code against that history with determinism checks and patch markers.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `temporalio/temporal@4fa3ed47e7d0:schema/postgresql/v12/temporal/schema.sql#L310-L332`: `history_node` primary key `(shard_id, tree_id, branch_id, node_id, txn_id)` with `prev_txn_id`, `data`, `data_encoding`; `history_tree` "stores branch metadata".
- `temporalio/temporal@4fa3ed47e7d0:schema/postgresql/v12/temporal/schema.sql#L21-L44`: `shards.range_id`; `executions.next_event_id`, `last_write_version`, `db_record_version`.
- `temporalio/temporal@4fa3ed47e7d0:common/persistence/sql/shard.go#L124-L149`: `lockShard` write-locks the shard row and returns `ShardOwnershipLostError` when `rangeID != oldRangeID`.
- `temporalio/temporal@4fa3ed47e7d0:service/history/workflow/transaction_impl.go#L316-L350`: non-first events are appended with `BranchToken`, `PrevTransactionID` and `TransactionID`.
- `temporalio/temporal@4fa3ed47e7d0:common/persistence/history_manager.go#L37-L56`: `ForkHistoryBranch` forks a new branch at `ForkNodeID` (> 1) with ancestor ranges.
- `temporalio/temporal@4fa3ed47e7d0:service/history/workflow/mutable_state_impl.go#L2581-L2598`: `AttachRequestID` records request id → `{EventType, EventId}`.
- `temporalio/temporal@4fa3ed47e7d0:service/history/workflow/task_generator.go#L552-L570`: `GenerateActivityTasks` adds an `ActivityTask` keyed by `ScheduledEventID` to the mutable state's tasks.
- `temporalio/sdk-typescript@dd05c44628df:packages/worker/src/worker.ts#L636-L647`: `runReplayHistory` replays a history and throws `DeterminismViolationError` "if the workflow code is not compatible with the history"; histories "do not contain a workflow id".
- `temporalio/sdk-typescript@dd05c44628df:packages/workflow/src/workflow.ts#L1297-L1316`: `patched(patchId)` returns whether the replayed history was produced by code with the same patch.
**Retrieved:** 2026-10-21T17:24:38Z–2026-10-21T17:26:53Z
**Counter-evidence:** The history is not the only durable state: mutable state, pending-activity maps and tasks are separate rows written in the same transaction, so "the history" alone does not reconstruct an execution's queues without replay. Searched the schema for other per-execution tables (`activity_info_maps`, `timer_info_maps`, `buffered_events` exist).
**Implication for the spec:** Heniochos's run stream needs a dense per-run sequence, a single-writer fence checked inside the append transaction, an outbox written atomically with the event that intends an effect, branch identity for forks, and a code-version marker that replay can read.
**Outline delta:** CONFIRMS landscape §3.2 gap 7 counter-evidence ("durable journals optimize for ordered, fenced appends and replay") — for Temporal at this pin.

### F2 — Temporal bounds each execution's history and pushes long runs into continue-as-new

**Claim:** Temporal force-terminates a running execution whose history exceeds 51,200 events or 50 MiB (warning at 10,240 events or 10 MiB), suggests continue-as-new from 4,096 events or 4 MiB, caps each event blob at 2 MiB and mutable state at 8 MiB, and documents continue-as-new (same workflow id, new run id, fresh history) as the remedy.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:**
- `temporalio/temporal@4fa3ed47e7d0:common/dynamicconfig/constants.go#L458-L483`: `limit.historySize.error` 50×1024×1024, `.warn` 10×1024×1024, `.suggestContinueAsNew` 4×1024×1024, `limit.historyCount.error` 50×1024, `.warn` 10×1024.
- `temporalio/temporal@4fa3ed47e7d0:common/dynamicconfig/constants.go#L524-L529`: `limit.historyCount.suggestContinueAsNew` 4×1024 ("in workflow task started event").
- `temporalio/temporal@4fa3ed47e7d0:common/dynamicconfig/constants.go#L414-L423`: `limit.blobSize.error` 2×1024×1024 "per event blob size limit".
- `temporalio/temporal@4fa3ed47e7d0:common/dynamicconfig/constants.go#L509-L518`: `limit.mutableStateSize.error` 8×1024×1024.
- `temporalio/temporal@4fa3ed47e7d0:service/history/workflow/context.go#L1481-L1499` and `temporalio/temporal@4fa3ed47e7d0:service/history/workflow/context.go#L1546-L1565`: over the error limit while running, the execution is force-terminated (`FailureReasonHistorySizeExceedsLimit`, `…HistoryCountExceedsLimit`); the count is `GetNextEventID() - 1`.
- `temporalio/sdk-typescript@dd05c44628df:packages/workflow/src/interfaces.ts#L100-L127`: `historyLength`, `historySize` and `continueAsNewSuggested` are exposed to workflow code.
- https://docs.temporal.io/workflow-execution/limits (fetched as `.md`): "the Workflow Execution's Event History is limited to 51,200 Events or 50 MB and will warn you after 10,240 Events or 10 MB"; pending activities, child workflows, signals and cancels default to 2,000 each.
- https://docs.temporal.io/workflow-execution/continue-as-new (fetched as `.md`): "The new Workflow Execution has the same Workflow Id, but a different Run Id, and starts its own Event History"; check "Continue-As-New Suggested … at spots … where you are ready to checkpoint your state".
**Retrieved:** code 2026-10-21T17:24:38Z–2026-10-21T17:26:53Z; limits page 2026-10-21T17:25:34Z; continue-as-new page 2026-10-21T17:25:38Z
**Counter-evidence:** The limits are dynamic config, so self-hosted operators can raise them; the defaults are "a precautionary measure" (docs), not a storage-engine ceiling.
**Implication for the spec:** A per-run ledger stream must have a declared length and size budget with warn and hard thresholds, an explicit rollover that links the successor run to its predecessor, and large payloads offloaded by reference so the per-event cap is not the binding limit.
**Outline delta:** EXTENDS landscape H1 ("write-path latency and volume") with a concrete per-run ceiling used by a mature engine.

### F3 — Temporal keeps search and listing in a separate visibility store fed asynchronously from the history transaction

**Claim:** Temporal answers list and search queries from a separate visibility schema (SQL or Elasticsearch) with one row per execution, populated by visibility tasks written to the outbox and versioned with `_version` to reject out-of-order upserts, so the history store is never the query store.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `temporalio/temporal@4fa3ed47e7d0:schema/postgresql/v12/visibility/schema.sql#L16-L37`: `executions_visibility` with `_version` "used to reject upserts which are out of order", `status`, `history_length`, `history_size_bytes`, `search_attributes`, `parent_run_id`, `root_run_id`.
- `temporalio/temporal@4fa3ed47e7d0:schema/postgresql/v12/temporal/schema.sql#L217-L223`: `visibility_tasks` in the main store.
- `temporalio/temporal@4fa3ed47e7d0:service/history/workflow/task_generator.go#L240-L262`: closing an execution enqueues `CloseExecutionVisibilityTask` and, with archival enabled, an `ArchiveExecutionTask` bounded by namespace retention.
- `temporalio/sdk-typescript@dd05c44628df:packages/workflow/src/event-groups.ts#L8-L28`: experimental Event Groups associate commands "(and the corresponding history events)" with a logical group "for UI/observability purposes".
**Retrieved:** 2026-10-21T17:24:38Z–2026-10-21T17:26:53Z
**Counter-evidence:** Event Groups move observability grouping *into* the durable history, which points toward one record serving both. The visibility row is a summary per execution, not a per-event span store, so Temporal does not show that a span tree needs its own store.
**Implication for the spec:** Treat search and listing as a projection with its own physical store, fed from an outbox in the append transaction and idempotent under reordering (a monotonic version per projected row).
**Outline delta:** CONFIRMS landscape §3.2 gap 7 ("a single logical record may still need several physical projections") — one source of truth, separate query store.

### 2.2 Restate (server and TypeScript SDK)

Read window 2026-10-21T17:27:36Z–2026-10-21T17:30:20Z · 15 files read (14 server, 1 SDK) · 3 minutes · one helper search pass (server).

#### 2.2.1 Licence boundary

The server is under the Business Source License 1.1 with an Additional Use Grant that forbids offering a "Public Restate Platform Service", converting to Apache 2.0 "4 years after release" (`restatedev/restate@989a0ee25b1c:LICENSE#L1-L10`, `restatedev/restate@989a0ee25b1c:LICENSE#L38-L40`). It is not OSI-licensed at the pin, so the spec copies nothing from it; design lessons below are stated as mechanisms. The TypeScript SDK is MIT (A2 manifest).

| Property | Record |
|---|---|
| Record types | Per-invocation journal of **commands** (Input, Output, state get/set/clear, promises, Sleep, Call, OneWayCall, SendSignal, Run, AttachInvocation, GetInvocationOutput, CompleteAwakeable) and **notifications** (completions per command type, signals); an invocation-status row; a dedup table; a replicated log (Bifrost) underneath (F4) |
| Storage | RocksDB partition store. Journal key `(partition_key, invocation_uuid, journal_index u32)` plus index keys completion id → command index and notification id → entry index (F4) |
| Ordering | Dense per-invocation `journal_index` equal to the journal's current length; a global log sequence number (`Lsn`) in Bifrost orders partition commands (F4) |
| Fencing | Leader epoch plus sequence number (`EpochSequenceNumber`): the partition processor rejects self proposals at or below the last stored epoch-sequence, and other producers by stored sequence numbers (F4) |
| Idempotency | Idempotency keys on invocations, retained 24 hours after completion by default; journal retention is capped by idempotency retention (F5) |
| Resume / fork / replay | Replay hands the journal back to the SDK, which takes recorded results instead of re-running `ctx.run`; "restart as new" copies a journal prefix up to an index into a new invocation id (completed invocations only) (F4) |
| Checkpoint before effect | A `Run` command (name, completion id) is journaled, then the action runs, then its completion is proposed; "No second action will be run while a previous run's result is not yet durable", so at most the latest action re-runs (F4) |
| Schema versioning | Journal entries carry a journal `version` (v1 and v2 tables coexist, with a migration lifecycle step); deployments are pinned per invocation (F4) |
| Retention and limits | Completed journals dropped after journal retention (default 24 h; 0 keeps status only); default record and message size limit 32 MiB; inactivity and abort timeouts (abort 10 min) (F5) |
| Optimizes | Ordering, fencing and replay per invocation on a replicated log; short-lived introspection by SQL over the journal itself; long-term traces go to an external OTLP endpoint (F5) |

### F4 — Restate journals each invocation as dense commands and notifications under leader-epoch fencing, with an intent entry before each side effect

**Claim:** Restate stores a per-invocation journal of typed commands and notifications at dense indices in a partitioned RocksDB store fed by a replicated log, fences stale leaders with epoch-sequence dedup, records a `Run` command before executing a side effect and its completion after it, and forks by copying a journal prefix into a new invocation.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs (SDK doc comment)
**Evidence:**
- `restatedev/restate@989a0ee25b1c:crates/partition-store/src/journal_table_v2/mod.rs#L38-L66`: `JournalKey(partition_key, invocation_uuid, journal_index: u32)` and the completion-id and notification-id index keys.
- `restatedev/restate@989a0ee25b1c:crates/worker/src/partition/state_machine/entries/mod.rs#L374-L400`: the new entry index must equal `journal_meta.length`; length and command count are incremented before `put_journal_entry`.
- `restatedev/restate@989a0ee25b1c:crates/types/src/journal_v2/command.rs#L50-L71`: the 20 command kinds; `restatedev/restate@989a0ee25b1c:crates/types/src/journal_v2/command.rs#L329-L334`: `RunCommand { completion_id, name }` with a result completion.
- `restatedev/restate@989a0ee25b1c:crates/types/src/journal_v2/mod.rs#L57-L63`: `EntryType = Command | Notification`.
- `restatedev/restate@989a0ee25b1c:crates/worker/src/partition/processor/dedup.rs#L57-L61` and `restatedev/restate@989a0ee25b1c:crates/worker/src/partition/processor/dedup.rs#L102-L140`: "The processor will reject self proposals < than this epoch"; duplicates are `last_esn >= esn` or `last_sn >= sn` per producer.
- `restatedev/restate@989a0ee25b1c:crates/types/src/identifiers.rs#L128-L140` (`LeaderEpoch`) and `restatedev/restate@989a0ee25b1c:crates/types/src/logs/mod.rs#L99-L103` (`Lsn(u64)`).
- `restatedev/restate@989a0ee25b1c:crates/worker/src/partition/state_machine/lifecycle/restart_as_new.rs#L44-L51` and `restatedev/restate@989a0ee25b1c:crates/worker/src/partition/state_machine/lifecycle/restart_as_new.rs#L121-L150`: restart-as-new copies entries `0..=copy_prefix_up_to_index_included` into a new invocation id and refuses an out-of-range index.
- `restatedev/sdk-typescript@b1080a11984b:packages/libs/restate-sdk/src/context.ts#L391-L406`: `ctx.run` results are "taken from the Restate journal" on replay; "a small window where an action may be re-run"; "No second action will be run while a previous run's result is not yet durable".
**Retrieved:** 2026-10-21T17:27:36Z–2026-10-21T17:30:20Z
**Counter-evidence:** The guarantee for `ctx.run` is at-least-once for the latest action, not exactly-once; external idempotency is still the caller's job. Restate's fork copies rather than branches, so a forked run does not share storage with its parent.
**Implication for the spec:** Record an effect intent before dispatch and its outcome after; never start a second effect while the previous outcome is not durable; fork by prefix with an explicit source link. The fence should be an epoch plus a per-writer sequence so stale writers' appends are rejected at apply time.
**Outline delta:** CONFIRMS landscape §3.2 gap 7 counter-evidence (journals optimize ordered, fenced appends and replay); EXTENDS OL-009 with the intent → outcome pair and the one-in-flight rule.

### F5 — Restate treats the journal as short-lived: it is dropped after a retention window and long-term traces leave through OTLP

**Claim:** Restate keeps a completed invocation's journal only for a journal retention period (default 24 hours, "for debugging and auditing"), exposes it while retained as a SQL table, and sends service traces to a separate OTLP endpoint, so the durable journal is not the long-term trace or audit store.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:**
- `restatedev/restate@989a0ee25b1c:crates/storage-api/src/invocation_status_table/mod.rs#L817-L821` (`JournalRetentionPolicy { Retain, Drop }`) and `restatedev/restate@989a0ee25b1c:crates/storage-api/src/invocation_status_table/mod.rs#L903-L915` (completion and journal expiry = completion time + retention duration).
- `restatedev/restate@989a0ee25b1c:crates/storage-query-datafusion/src/journal/schema.rs#L19-L41` and `restatedev/restate@989a0ee25b1c:crates/storage-query-datafusion/src/journal/schema.rs#L58-L67`: `sys_journal`, "one row per entry, ordered by `index`", with `entry_type`, `name`, `completed`, `invoked_id`, `raw`, `raw_length` and journal `version`.
- `restatedev/restate@989a0ee25b1c:crates/types/src/config/common.rs#L1467-L1477`: `tracing_endpoint` and a services-tracing override exported over OTLP gRPC with configurable sampling.
- `restatedev/restate@989a0ee25b1c:crates/types/src/config/networking.rs#L22-L23` (`DEFAULT_MESSAGE_SIZE_LIMIT` 32 MiB) and `restatedev/restate@989a0ee25b1c:crates/types/src/config/bifrost.rs#L119-L133` (record size limit defaults to it).
- https://docs.restate.dev/services/configuration (text copy saved): journal retention "How long Restate keeps invocation journals after completion for debugging and auditing … capped by the workflow retention or idempotency retention … If the journal retention is set to 0, you can see completion status but not journal entries. Default: 24 hours"; idempotency retention "Default: 24 hours"; abort timeout "Default : 10 minutes".
**Retrieved:** code 2026-10-21T17:27:36Z–2026-10-21T17:30:20Z; docs page 2026-10-21T17:29:01Z
**Counter-evidence:** Retention is configurable, and the docs suggest raising it "For workflows, AI agents, or any service where you need to inspect the execution history after completion", so the journal *can* serve as an audit record. Restate offers no published per-invocation entry-count ceiling comparable to Temporal's that I found (searched config for journal-length limits; only size and timeout limits exist).
**Implication for the spec:** Separate the *retention class* of a record from its *durability role*: the replay-critical prefix may be compacted after a run closes, while audit and eval families need their own, longer retention. A ledger that serves both must declare retention per event family.
**Outline delta:** CONTRADICTS (partially) landscape §5.5 H1 as phrased ("simultaneously the durable-execution journal, the trace … the audit log") — Restate splits by lifetime: journal short, traces exported.

### 2.3 DBOS Transact (TypeScript)

Read window 2026-10-21T17:30:24Z–2026-10-21T17:32:13Z · 7 files read · 2 minutes · one helper search pass. Licence MIT (A2 manifest).

| Property | Record |
|---|---|
| Record types | `workflow_status` (one row per workflow: status, name, inputs, executor, application version, recovery attempts, owner token, parent, fork origin, attributes); `operation_outputs` (one row per step or system call); `workflow_input` and `workflow_output` (split off for size); `notifications`, `workflow_events`, `workflow_events_history`, `streams` (F6) |
| Storage | Postgres system database, schema `dbos`, created by numbered migrations (F6) |
| Ordering | Per-workflow `function_id`, a counter in the workflow context incremented before each step's first await; primary key `(workflow_uuid, function_id)`. No global order (F6) |
| Fencing | `owner_xid` ownership token on `workflow_status`; each checkpoint write locks the row `FOR NO KEY UPDATE` and fails with `DBOSWorkflowConflictError` if another execution owns it (F6) |
| Idempotency | Workflow id is the idempotency key; `deduplication_id` for queues; a second insert of the same `(workflow_uuid, function_id)` is a conflict or `DBOSStepNondeterminismError` (F6) |
| Resume / fork / replay | Recovery re-runs the workflow with checkpointed inputs and returns stored step outputs; a recorded function name that differs from the expected one throws `DBOSUnexpectedStepError`; `forkWorkflow(id, startStep)` copies step outputs with `function_id < startStep` into a new workflow (F6) |
| Checkpoint before effect | No: a step's row is written once, after it finishes (output or error); steps "should be idempotent" because an interrupted step re-runs (F6) |
| Schema versioning | `application_version` on each workflow; recovery only re-enqueues workflows of the running version; patches recorded as `DBOS.patch…` step names (F6) |
| Retention and limits | `retention_timestamp` columns bound sweep rounds; no published per-workflow entry or size ceiling; 100 recovery attempts by default before `MAX_RECOVERY_ATTEMPTS_EXCEEDED` (dead-letter) (F7) |
| Optimizes | Simplicity and queryability: the checkpoint tables are ordinary Postgres tables that also serve step observability; write cost is one row per step (F7) |

### F6 — DBOS checkpoints step outcomes as Postgres rows keyed by a per-workflow counter, fenced by an ownership token, with no intent row before a step

**Claim:** DBOS records a workflow as one status row plus one `operation_outputs` row per step keyed by `(workflow_uuid, function_id)`, writes each row after the step completes under an `owner_xid` row-lock check, detects replay divergence by comparing the recorded function name, gates recovery by application version, and forks by copying the outputs below a start step.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:**
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:schemas/system_db_schema.ts#L3-L42`: `workflow_status` fields including `executor_id`, `application_version`, `recovery_attempts`, `deduplication_id`, `forked_from`, `owner_xid` ("Token of the execution that currently owns the workflow"), `parent_workflow_id`.
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:schemas/system_db_schema.ts#L74-L96`: `operation_outputs(workflow_uuid, function_id, output, error, child_workflow_id, function_name, started_at_epoch_ms, completed_at_epoch_ms, serialization, application_name "Denormalized … so step observability filters without a join", retention_timestamp)` and `streams` with `offset` and `function_id`.
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/context.ts#L132-L140`: `functionIDGetIncrementForCtx` returns `pctx.curWFFunctionId++`.
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/system_database.ts#L5124-L5135` and `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/system_database.ts#L5150-L5162`: owner check, then `INSERT … ON CONFLICT (workflow_uuid, function_id)`; a row with a different completion time or a unique violation is `DBOSStepNondeterminismError`.
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/system_database.ts#L5182-L5191`: `SELECT owner_xid … FOR NO KEY UPDATE`; mismatch throws `DBOSWorkflowConflictError`.
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/system_database.ts#L5230-L5246` and `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/error.ts#L106-L120`: a stored result with another function name throws `DBOSUnexpectedStepError` ("Check that your patches are backward compatible …").
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/dbos-executor.ts#L913-L934` (function id advanced "before any awaits"; an OTel span is started per step) and `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/dbos-executor.ts#L1096-L1116` (the outcome is recorded with start and end times after the step returns or exhausts retries).
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/system_database.ts#L1614-L1637`: recovery re-enqueues `PENDING` workflows `WHERE executor_id = $4 AND application_version = $5`.
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/system_database.ts#L2342-L2357` and `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/system_database.ts#L2521-L2532`: `forkWorkflow(workflowID, startStep)` copies `operation_outputs` rows `ON … oo.function_id < m.start_step`.
- https://docs.dbos.dev/architecture (text copy saved): "it checks before each step if that step's output is checkpointed … Steps should be idempotent … once a step completes and is checkpointed, it is never re-executed."
**Retrieved:** code 2026-10-21T17:30:24Z–2026-10-21T17:32:13Z; docs 2026-10-21T17:31:54Z
**Counter-evidence:** DBOS's own docs for its Go datasource describe committing application writes together with a completion row in one transaction, which closes the gap for database steps; for external API steps the gap remains. The ordering key is a local counter, so two branches of concurrent code inside one workflow depend on call order being deterministic.
**Implication for the spec:** A minimal durable-execution record is (run id, effect sequence, effect name, outcome, timings) plus a fence; adding an *intent* row before dispatch is what turns "re-run the interrupted step" into "know that an effect may have happened". Heniochos should record both and keep the name check as a replay guard.
**Outline delta:** EXTENDS OL-009 — the cheapest prior art omits the intent record; Heniochos's checkpoint-before-effect rule is a deliberate cost above DBOS.

### F7 — DBOS's checkpoint tables double as the observability store, and its stated cost model is one write per step

**Claim:** DBOS states that its only overhead is one database write per step plus two per workflow, recommends keeping step outputs small by storing large files in blob storage, and denormalizes the application name onto step rows so step observability queries the checkpoint table directly, while emitting OTel spans separately.
**Status:** VERIFIED (cost model is a vendor statement; table use is code)
**Evidence class:** official-docs; vendor-claim; inspected-code
**Evidence:**
- https://docs.dbos.dev/architecture (text copy saved): "one database write per step (to checkpoint the step's outcome) plus two additional database writes per workflow"; "a single Postgres database can sustain a throughput of >40K workflows or steps per second"; "store large files in cloud blob storage like S3 and have steps return pointers to those files".
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:schemas/system_db_schema.ts#L74-L96` (`application_name` denormalized for step observability).
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/sysdb_migrations/internal/migrations.ts#L947-L960`: `retention_timestamp` on `operation_outputs` is "Sweep order only: the payload sweep deletes by absence of a status row".
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/workflow.ts#L63`: `DEFAULT_MAX_RECOVERY_ATTEMPTS = 100`.
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/dbos-executor.ts#L913-L934`: `this.tracer.startSpan(stepFnName, …)` per step.
**Retrieved:** code 2026-10-21T17:30:24Z–2026-10-21T17:32:13Z; docs 2026-10-21T17:31:54Z
**Counter-evidence:** The >40K/s figure is a vendor benchmark not reproduced here. DBOS still emits OTel spans through a separate tracer rather than deriving them from the checkpoint rows, so even DBOS keeps two channels. The sweep routine itself was not found in the TypeScript tree at the pin (searched for `retention_timestamp` and `retention` uses), so retention policy is UNVERIFIED in code.
**Implication for the spec:** For durability plus basic step observability, one relational table can serve both, provided payloads are offloaded by reference. Span-level trace export remains a parallel projection.
**Outline delta:** CONFIRMS landscape H1 in its weak form (one record can serve durability and step-level query) and leaves the trace-store question open.

### 2.4 LangGraph (Python and JS checkpoints, `DeltaChannel`)

Read window 2026-10-21T17:32:50Z–2026-10-21T17:34:26Z · 8 files read (5 Python, 3 JS) · 2 minutes · one helper search pass (Python) plus direct reads (JS). Licence MIT for both (A2 manifest).

| Property | Record |
|---|---|
| Record types | **Checkpoint** (a state snapshot per superstep: format version, id, timestamp, channel values, channel versions, versions seen) with **metadata** (source `input`/`loop`/`update`/`fork`, step, parents, run id); **pending writes** per task (including error, scheduled, interrupt and resume markers); **channel blobs** stored per channel version (F8) |
| Storage | Pluggable savers. Postgres: `checkpoints(thread_id, checkpoint_ns, checkpoint_id, parent_checkpoint_id, checkpoint JSONB, metadata JSONB)`, `checkpoint_blobs(thread_id, checkpoint_ns, channel, version, blob)`, `checkpoint_writes(thread_id, checkpoint_ns, checkpoint_id, task_id, task_path, idx, channel, blob)` (F8) |
| Ordering | Checkpoint ids are uuid6, "unique and monotonically increasing"; a parent pointer per checkpoint; step number in metadata; writes ordered by task path, task id and index (F8) |
| Fencing | None in the checkpointer: checkpoint and write inserts are upserts on their primary keys, with no lease or writer token (F8) |
| Idempotency | Writes keyed `(…, task_id, idx)`; special writes use negative indices; on resume, writes of tasks that finished are reapplied instead of re-running them, and unfinished tasks re-run (F8) |
| Resume / fork / replay | Resume from the latest checkpoint of a thread; time travel and forking start from any `checkpoint_id`, producing checkpoints whose metadata source is `fork` or `update` with parent links; namespaces nest subgraphs (F8) |
| Checkpoint before effect | Configurable `durability`: `sync` persists before the next step, `async` (JS default) while it runs, `exit` only at exit or interrupt; node bodies themselves are not journaled, so side effects inside a node re-run if the node did not finish (F8) |
| Schema versioning | Checkpoint `v` (code writes 4; the Python base docstring still says "Currently `1`"); saver migrations table `checkpoint_migrations` (F8) |
| Retention and limits | No built-in per-thread cap; `delete_thread`, `delete_for_runs`, `prune`. Default full snapshots grow O(N²) with accumulating state; `DeltaChannel` (beta) stores per-step writes plus a snapshot every 1,000 updates or 5,000 supersteps by default (F9) |
| Optimizes | Resume and time travel over state snapshots, then volume (`DeltaChannel`); not ordering or fencing (F9) |

### F8 — LangGraph records a run as a parent-linked chain of state snapshots plus per-task pending writes, with no writer fence

**Claim:** A LangGraph thread is a chain of checkpoints (state snapshots with parent ids and a source of input, loop, update or fork) plus per-task writes keyed by task id and index, persisted by pluggable savers with upserts and no fencing, so resume reapplies finished tasks' writes and re-runs unfinished nodes, and durability timing is a per-run setting.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:**
- `langchain-ai/langgraph@a24fc97778fc:libs/checkpoint/langgraph/checkpoint/base/__init__.py#L39-L63`: `CheckpointMetadata.source` ∈ {`input`, `loop`, `update`, `fork`} ("`fork`: The checkpoint was created as a copy of another checkpoint"), `step`, `parents`, `run_id`.
- `langchain-ai/langgraph@a24fc97778fc:libs/checkpoint/langgraph/checkpoint/base/__init__.py#L93-L104`: `Checkpoint.v` "Currently `1`"; `id` "unique and monotonically increasing".
- `langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/pregel/_checkpoint.py#L40-L47`: `LATEST_VERSION = 4` used by `empty_checkpoint` (the docstring above is stale: CONTRADICTED in-repo docs vs code, code wins).
- `langchain-ai/langgraph@a24fc97778fc:libs/checkpoint/langgraph/checkpoint/base/__init__.py#L815-L824`: `WRITES_IDX_MAP = {ERROR: -1, SCHEDULED: -2, INTERRUPT: -3, RESUME: -4}`.
- `langchain-ai/langgraph@a24fc97778fc:libs/checkpoint-postgres/langgraph/checkpoint/postgres/base.py#L46-L79`: the three tables and their primary keys.
- `langchain-ai/langgraph@a24fc97778fc:libs/checkpoint-postgres/langgraph/checkpoint/postgres/base.py#L139-L163`: `ON CONFLICT … DO UPDATE` for checkpoints and writes, `DO NOTHING` for the insert variant; no owner or lease column.
- `langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/pregel/_loop.py#L822-L837`: writes "go back to the tasks that made them, instead of those tasks rerunning"; "Unfinished (failed or interrupted) tasks keep empty writes, so the runner re-executes them".
- `langchain-ai/langgraphjs@e0d15d6cab4a:libs/checkpoint/src/base.ts#L18-L46` (JS `Checkpoint`, "Currently 4") and `langchain-ai/langgraphjs@e0d15d6cab4a:libs/langgraph-core/src/pregel/types.ts#L349-L356` (`durability` `async` default, `sync`, `exit`).
- https://docs.langchain.com/oss/python/langgraph/checkpointers (text copy saved): `"sync"` "persists changes synchronously before the next step starts"; `"exit"` means "intermediate state is not saved, so you cannot recover from system failures".
**Retrieved:** code 2026-10-21T17:32:50Z–2026-10-21T17:34:26Z; docs 2026-10-21T17:33:23Z
**Counter-evidence:** The LangGraph Server (not in these repositories' open libraries as read) may serialize runs per thread with its own queueing; the checkpointer alone does not, so concurrency control sits outside the record. Searched the Postgres saver for lease, owner or version columns: none.
**Implication for the spec:** Snapshots plus per-task writes are a good *projection* for resume and time travel, but the durable record needs its own fence and effect records; a state-snapshot model cannot say whether an interrupted node's external call happened.
**Outline delta:** EXTENDS landscape §3.2 gap 7 — LangGraph optimizes snapshot resume and time travel, not fenced ordering; it is evidence for "projection", not for "journal".

### F9 — Full-snapshot checkpoints grow quadratically; `DeltaChannel` trades storage for replay depth, and the published saving is 41×, not 100×

**Claim:** LangGraph's default checkpoints store every channel's full value each superstep, which its authors measure as O(N²) growth (5.3 GB for a 200-turn coding agent), and the beta `DeltaChannel` stores a sentinel plus per-step writes with periodic snapshots, reducing that case to 129 MB (41×) at the cost of an ancestor walk on load.
**Status:** VERIFIED (mechanism in code; the measurement is the vendor's)
**Evidence class:** inspected-code; vendor-claim; official-docs
**Evidence:**
- `langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/channels/delta.py#L25-L64`: "stores only a sentinel in checkpoint blobs and reconstructs state by replaying ancestor writes through the reducer"; reducers must be "batching-invariant"; snapshot when updates reach `snapshot_frequency` (default 1000) or supersteps reach `DELTA_MAX_SUPERSTEPS_SINCE_SNAPSHOT` (default 5000).
- `langchain-ai/langgraph@a24fc97778fc:libs/checkpoint/langgraph/checkpoint/base/__init__.py#L64-L87`: `counters_since_delta_snapshot` metadata, marked beta.
- `langchain-ai/langgraph@a24fc97778fc:libs/checkpoint/langgraph/checkpoint/base/__init__.py#L355-L371` and `langchain-ai/langgraph@a24fc97778fc:libs/checkpoint/langgraph/checkpoint/base/__init__.py#L374-L396`: deleting runs or copying only the head checkpoint "will break reconstruction of any `DeltaChannel`".
- `langchain-ai/langgraphjs@e0d15d6cab4a:libs/langgraph-core/src/channels/delta.ts#L56-L69`: the same design in JS.
- https://www.langchain.com/blog/delta-channels-evolving-agent-runtime (Sydney Runkle, dated May 12, 2026; text copy saved): "For a coding agent running 200 turns, that's 5.3 GB. Delta channels bring it to 129 MB — a 41× reduction"; "The underlying growth is still quadratic … but the coefficient is ~1/K"; deepagents uses `snapshot_frequency` 50.
- https://docs.langchain.com/oss/python/langgraph/checkpointers: `DeltaChannel` "makes checkpoint blobs O(1) per step instead of O(N)".
**Retrieved:** code 2026-10-21T17:32:50Z–2026-10-21T17:34:26Z; blog 2026-10-21T17:33:23Z; docs 2026-10-21T17:33:23Z
**Counter-evidence:** The ratio "is still climbing" past 200 turns (blog), so 100× may be reached on longer runs; no source read states 100×. The delta design makes retention coupled: deleting an ancestor run breaks reconstruction.
**Implication for the spec:** An append-only event ledger is already the delta form: snapshots should be *derived* projections written at a declared cadence, never the source of truth. Pruning must respect snapshot anchors.
**Outline delta:** CORRECTS landscape §3.2 gap 7 counter-evidence ("`DeltaChannel` claims up to 100× less checkpoint storage") — the published figure read is 41× at 200 turns, asymptotically about K× for snapshot interval K.

### 2.5 OpenHands software-agent-sdk (event store)

Read window 2026-10-21T17:35:08Z–2026-10-21T17:36:27Z · 8 files read · 1 minute · one helper search pass (it returned no readable locators; direct reads used). Licence MIT (A2 manifest).

| Property | Record |
|---|---|
| Record types | Pydantic `Event` subclasses discriminated by kind (actions, observations, messages, condensations, errors, state updates, LLM completion logs, hook executions); a `base_state.json` snapshot of conversation state without events (F10) |
| Storage | `FileStore` (local, in-memory or remote): one JSON file per event, `events/event-{idx:05d}-{event_id}.json`, plus `base_state.json` (F10) |
| Ordering | Dense index assigned under the lock as the current length; the scan stops at the first gap and warns; events also carry `parent_id`, forming a tree whose active branch is `path_to_root(leaf)` (F10) |
| Fencing | In the SDK, a file lock (`.eventlog.lock`, 30 s timeout) around append, plus a length-marker file; documented as unreliable on NFS. The SDK exposes a write-guard hook, and the Agent Server installs a lease-generation guard that checks owner and generation under a lock before each write (F10, F26) |
| Idempotency | Append rejects a duplicate event id and an unknown parent; no external-effect keys (F10) |
| Resume / fork / replay | `ConversationState.create` resumes from `base_state.json` plus the event files; `navigate_to(event_id)` moves HEAD and appending after it creates a sibling branch; `fork(from_event_id)` deep-copies the branch into a new conversation id (F10) |
| Checkpoint before effect | Not a journal of intents: tool actions and observations are separate events, and the record does not claim effect atomicity (out of depth for this survey; P8 owns the loop) |
| Schema versioning | Discriminated `kind`; `extra="forbid"` with permanent deprecated-field handlers so "Old events should ALWAYS load without error" (in-repo policy) (F10) |
| Retention and limits | No cap found on event count or size in the store; secrets are encrypted with a cipher or redacted (and lost) in `base_state.json` (F10) |
| Optimizes | Simplicity, inspectability and branching for a single local writer; tracing goes to Laminar or OTLP separately (F10) |

### F10 — OpenHands persists a conversation as one JSON file per event in a parent-linked tree, under a file lock, with tracing exported separately

**Claim:** The OpenHands SDK writes each event as its own JSON file named by dense index and event id, assigns the index under a file lock with a length-marker check, links events by `parent_id` so HEAD can move and forks can copy a branch, keeps a separate state snapshot that redacts secrets without a cipher, and exports traces only through optional Laminar or OTLP configuration.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs (in-repo policy)
**Evidence:**
- `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/conversation/persistence_const.py#L4-L10`: `BASE_STATE = "base_state.json"`, `EVENTS_DIR = "events"`, `event-{idx:05d}-{event_id}.json`.
- `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/conversation/event_store.py#L22-L45`: lock file, 30 s timeout, length marker; "file locking via flock() does NOT work reliably on NFS mounts".
- `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/conversation/event_store.py#L188-L223` and `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/conversation/event_store.py#L225-L238`: `append` takes the lock, syncs from disk unless the marker matches, rejects duplicate ids and unknown parents, writes at `idx = self._length`.
- `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/conversation/event_store.py#L349-L358`: the index scan stops at the first gap with a warning.
- `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/conversation/event_store.py#L95-L130`: legacy events fall back to a linear chain; `path_to_root` yields the active branch.
- `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/event/base.py#L20-L40`: `Event` is frozen with `extra="forbid"`, fields `id`, `timestamp`, `source`, `parent_id` ("Events sharing a parent_id are sibling branches").
- `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/conversation/state.py#L430-L451`: `base_state.json` holds state "no events; events are file-backed"; without a cipher secrets "will be redacted and lost on restore".
- `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/conversation/impl/local_conversation.py#L814-L846` (`fork(from_event_id)` copies events "so the source remains immutable") and `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/conversation/impl/local_conversation.py#L959-L983` (`navigate_to` re-roots HEAD; "appending after navigating creates a sibling").
- `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/AGENTS.md#L69-L71` (docs at pin): "Old events should ALWAYS load without error"; deprecated-field handlers "are permanent".
- `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/observability/laminar.py#L17-L27`: observability is enabled by `LMNR_PROJECT_API_KEY` or OTLP endpoint variables.
**Retrieved:** 2026-10-21T17:35:08Z–2026-10-21T17:36:27Z
**Counter-evidence:** The event log is the conversation's source of truth for context (the agent's next context is the active branch), which supports one record serving replay and audit; the separate tracing channel is optional, not a second required store. One file per event will not scale to high-volume trace data. The SDK's own lock is not a fencing token (a paused holder that resumes after a timeout can still write), but the Agent Server closes that gap with a lease-generation write guard (F26).
**Implication for the spec:** Per-event immutability, parent links for branching, permanent backward-compatible decoding, secrets-never-in-the-record and an injectable write guard are worth adopting; a bare filesystem lock is not an acceptable fence for the Run plane.
**Outline delta:** CONFIRMS landscape gap 7 framing for coding harnesses: the transcript log and the trace export are separate channels even in a log-first design.

### 2.6 Cloudflare Agents (Durable Object SQLite, fibers, Tasks, Sessions)

Read window 2026-10-21T17:36:28Z–2026-10-21T17:37:59Z · 4 files read · 2 minutes · one helper search pass. Licence MIT (A2 manifest; P7 §2.1).

| Property | Record |
|---|---|
| Record types | Several purpose-specific tables in one SQLite database per agent: `cf_agents_runs` (fiber rows with a stashed snapshot), `cf_agents_fibers` (managed fiber ledger with idempotency key and status), `cf_agents_task_runs` and `cf_agents_task_steps` (Tasks: named steps of kind `do` or `sleep`), `cf_agents_session_messages`, `…_message_chunks`, `…_compactions` (Sessions), `cf_agents_workflows`, `cf_agent_tool_runs` (F11) |
| Storage | Durable Object SQLite, `WITHOUT ROWID` tables keyed by run, step or session (F11) |
| Ordering | Sessions carry `seq` and `parent_id` per message; Tasks steps are keyed by `(run_id, step_name)` (named, not sequenced); fibers have no event order (F11) |
| Fencing | Tasks writes are generation-fenced (`fencedWrite(runId, generation, …)` returns false when "another attempt superseded this one"); otherwise the platform's per-object execution model (not re-read here; P7) (F11) |
| Idempotency | `idempotency_key TEXT UNIQUE` on task runs and managed fibers; step results keyed by name (F11) |
| Resume / fork / replay | Fibers: row "registered in SQLite before execution", `ctx.stash()` checkpoints synchronously, `onFiberRecovered` receives the snapshot after eviction; Tasks replay completed named steps; Sessions are trees with compaction overlays (F11) |
| Checkpoint before effect | Fiber row before execution; stash is user-placed; the fiber row is deleted on completion, so it is not history (F11) |
| Schema versioning | Additive `CREATE TABLE IF NOT EXISTS` plus versioned comments (v3, v5, v8) and column back-fills (F11) |
| Retention and limits | Per object 10 GB storage (Workers Paid), 2 MB maximum string, BLOB or row, 100 columns per table, 100 KB SQL statement; writes fail at the storage limit. Each touched index row is billed as a row written, which shaped the Tasks schema (F12) |
| Optimizes | Co-location and cost: everything for one agent in one strongly consistent local database; observability is a non-durable diagnostics stream (F12) |

### F11 — Cloudflare Agents spreads a run across purpose-built SQLite tables in one Durable Object, with generation-fenced named steps and ephemeral fiber rows

**Claim:** Cloudflare Agents does not keep one run log: fibers, managed fibers, Tasks runs and named steps, Sessions messages and compactions, workflows and tool runs each have their own table in the agent's SQLite database, with Tasks writes fenced by a generation token, idempotency keys on runs, and fiber rows deleted when the fiber completes.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `cloudflare/agents@fc7f59fb00e7:packages/agents/src/index.ts#L1641-L1652`: "v3: durable fibers table for runFiber", `cf_agents_runs(id, name, snapshot, created_at, completed_at, outcome, error_message)`.
- `cloudflare/agents@fc7f59fb00e7:packages/agents/src/index.ts#L1673-L1688`: "v8: managed fiber job ledger for idempotent acceptance, inspection, cancellation, and terminal cleanup", `cf_agents_fibers(… idempotency_key TEXT UNIQUE, status, snapshot …)`.
- `cloudflare/agents@fc7f59fb00e7:packages/agents/src/index.ts#L392-L404`: `FiberContext.stash(data)` "Checkpoint data during execution. Synchronous SQLite write."
- `cloudflare/agents@fc7f59fb00e7:packages/agents/src/index.ts#L4066-L4077`: "registered in SQLite before execution … Row created in `cf_agents_runs` at start, deleted on completion".
- `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/store.ts#L46-L66`: `fencedWrite(runId, generation, …)` "Returns false when the fence rejected it because another attempt superseded this one."
- `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/store.ts#L96-L122` (`cf_agents_task_runs` with `idempotency_key TEXT UNIQUE`, `retain`, `attempt`, `generation`) and `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/store.ts#L133-L150` (`cf_agents_task_steps` keyed `(run_id, step_name)`, kind `do` or `sleep`).
- `cloudflare/agents@fc7f59fb00e7:packages/agents/src/sessions/core.ts#L146-L161` and `cloudflare/agents@fc7f59fb00e7:packages/agents/src/sessions/core.ts#L174-L186`: `cf_agents_session_messages(session_id, id, seq, parent_id, type, role, content, content_chunks, token_estimate, created_at, content_hash)` and `cf_agents_session_compactions(… from_message_id, to_message_id …)`.
**Retrieved:** 2026-10-21T17:36:28Z–2026-10-21T17:37:59Z
**Counter-evidence:** All of these tables live in one transactional database per agent, so a single atomic write can span them; the split is logical, not a split across stores. P7 (F1–F3) read the same mechanisms in more depth.
**Implication for the spec:** Co-locating several record families in one transactional store per run owner is a viable physical layout; the families can differ (named steps, message tree, fiber snapshots) without a single event table, provided one writer and one transaction cover them.
**Outline delta:** EXTENDS landscape §3.2 gap 7 — a "four stores" picture overstates it for Cloudflare: one store, several tables, no unified event stream.

### F12 — Durable Object storage limits and write billing push toward small rows and few indexes, and Cloudflare's observability stream is not persisted

**Claim:** A SQLite-backed Durable Object is capped at 10 GB with 2 MB per row, string or BLOB and 100 KB per SQL statement, Cloudflare bills each touched index as a row written (which led the Tasks store to omit an index), and agent observability events go to `diagnostics_channel`, silent unless something subscribes.
**Status:** VERIFIED
**Evidence class:** official-docs; inspected-code
**Evidence:**
- https://developers.cloudflare.com/durable-objects/platform/limits/ (fetched as `index.md`): "Storage per Durable Object | 10 GB"; "Maximum string, `BLOB` or table row size | 2 MB"; "Maximum number of columns per table | 100"; "Maximum SQL statement length | 100 KB"; at the storage limit "write operations … will fail".
- `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/store.ts#L123-L128`: "No (state, next_at) index: every claim, refresh, and settle rewrites next_at, and Cloudflare bills each touched index as a row written".
- `cloudflare/agents@fc7f59fb00e7:packages/agents/src/observability/index.ts#L35-L44`: the default implementation "Publishes events to diagnostics_channel. Events are silent unless a subscriber is registered or a Tail Worker is attached."
**Retrieved:** code 2026-10-21T17:36:28Z–2026-10-21T17:37:59Z; limits page 2026-10-21T17:37:13Z
**Counter-evidence:** The 2 MB row cap is on the SQLite backend; chunking tables (`…_message_chunks`) already work around it, so the cap shapes layout rather than forbidding large content. Index billing is stated in a code comment, not in a pricing page read here.
**Implication for the spec:** A per-run ledger hosted on an actor store must chunk or offload large payloads, keep indexes minimal on hot append paths, and treat trace export as a separate, possibly lossy stream unless it is persisted on purpose.
**Outline delta:** CONFIRMS landscape §3.2 gap 7 counter-evidence — the durable store and the observability stream are physically separate in Cloudflare's design.

### 2.7 Vercel Workflow (event log)

Read window 2026-10-21T17:38:15Z–2026-10-21T17:39:47Z · 9 files read (7 code, 2 in-repo docs) · 2 minutes · one helper search pass. Licence Apache-2.0 (A2 manifest).

| Property | Record |
|---|---|
| Record types | 18 event types: run lifecycle (`run_created`, `run_started`, `run_completed`, `run_failed`, `run_cancelled`), `attr_set`, step lifecycle (`step_created`, `step_started`, `step_completed`, `step_failed`, `step_retrying`), hook lifecycle (`hook_created`, `hook_received`, `hook_disposed`, `hook_conflict`), waits (`wait_created`, `wait_completed`) and a backend-only `noop` filler; entity tables for runs, steps, hooks, waits; invocation inputs and outcomes in their own table (F13) |
| Storage | Pluggable "Worlds": local JSON files per run, Postgres (`workflow_events` with CBOR payloads), and the hosted Vercel World (F13) |
| Ordering | Per-run dense slot ids (`evnt_` plus a zero-padded position) since spec version 6; a slot is allocated by the insert that occupies it, so failed writes leave no holes; a sealed log (spec 7) lets a backend pre-assign positions and fill a dead writer's slot with `noop` (F13) |
| Fencing | An in-band writer fence (`seq_in_band` with `expectedSeqInBand`, refused writes allocate nothing) is implemented by the local and Postgres Worlds, but "the runtime does not send the fence yet" (F13) |
| Idempotency | Unique `(run_id, correlation_id, event_type)` for `step_created`, `hook_created`, `wait_created`, `attr_set`; unique `(run_id, resume_id)` for `hook_received`; invocations keyed `(run_id, request_id)` with a payload fingerprint (F13) |
| Resume / fork / replay | Deterministic replay of workflow code over the log, matching by correlation id; `noop` skipped without advancing the deterministic clock; optional VM-memory snapshots are "an optimization, not a source of truth" (F13) |
| Checkpoint before effect | `step_created` and `step_started` precede the step body and `step_completed` follows it ("a normal step function execution produces three events") (F14) |
| Schema versioning | `specVersion` stamped on `run_created` and on each event; versions 1–8 gate reader contracts (event sourcing, CBOR, attributes, compression, slot identity, sealed log, hook force-claim); a run keeps its stamped version for life (F13) |
| Retention and limits | Vercel World: 25,000 events and 10,000 steps per run, 200 event creations per run per second, 50 MB payload, 2 GB entity storage per run, 240 s maximum replay duration; billed retention per plan (F14) |
| Optimizes | Replay and ordering per run, with explicit reader-contract versioning; volume is bounded per run; metrics ride on terminal events rather than a second store (F14) |

### F13 — Vercel Workflow event-sources each run into dense per-run slots with a per-run spec version, correlation-id dedup and an implemented but unused writer fence

**Claim:** Vercel Workflow persists every run as an ordered log of typed events whose ids are dense per-run slot positions, stamps a spec version on each run that gates reader contracts, deduplicates entity-creating events by `(run, correlation id, type)`, treats VM snapshots as a disposable optimization over the authoritative log, and ships an in-band writer fence in its local and Postgres Worlds that the runtime does not yet use.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs (in-repo docs)
**Evidence:**
- `vercel/workflow@d9bcbf62d39a:packages/world/src/events.ts#L18-L48`: the event type enum, including "Sealed-log filler (specVersion >= 7) … replay skips it".
- `vercel/workflow@d9bcbf62d39a:packages/world/src/events.ts#L207-L219`: `BaseEventSchema { eventType, correlationId?, specVersion? }`.
- `vercel/workflow@d9bcbf62d39a:packages/world-postgres/src/drizzle/schema.ts#L168-L196`: `workflow_events(id, type, correlation_id, created_at, run_id, payload_cbor, spec_version, resume_id, resume_payload_digest)`, primary key `(run_id, id)` ("Event ids are per-run slot positions").
- `vercel/workflow@d9bcbf62d39a:packages/world-postgres/src/drizzle/schema.ts#L197-L215`: no standalone `runId` index ("would cost a second write per event on the table's hottest path"); unique `(run_id, correlation_id, type)` for creation events.
- `vercel/workflow@d9bcbf62d39a:packages/world-postgres/src/drizzle/schema.ts#L221-L242`: `workflow_event_slots` — positions "allocated by the insert that occupies them … A counter here would instead burn a position per failed write"; `seq_in_band` is "The in-band writer fence".
- `vercel/workflow@d9bcbf62d39a:packages/world-postgres/src/drizzle/schema.ts#L344-L364`: invocation inputs and outcomes stored "separately from workflow events", keyed `(run_id, request_id)` with a fingerprint.
- `vercel/workflow@d9bcbf62d39a:packages/world-postgres/src/storage.ts#L289-L310`: a fenced create is accepted only when `expectedSeqInBand` equals the count; a refused write "fails as a whole and allocates nothing".
- `vercel/workflow@d9bcbf62d39a:packages/world/src/interfaces.ts#L609-L629`: `inBandFence` is "Optional: the runtime does not send the fence yet".
- `vercel/workflow@d9bcbf62d39a:packages/world/src/spec-version.ts#L36-L53`, `vercel/workflow@d9bcbf62d39a:packages/world/src/spec-version.ts#L55-L74` and `vercel/workflow@d9bcbf62d39a:packages/world/src/spec-version.ts#L118-L123`: slot ids "dense and contiguous from 1 within one run"; the sealed log and `noop`; "Bumping this does not touch runs already created: their stamped version is persisted".
- `vercel/workflow@d9bcbf62d39a:packages/core/src/events-consumer.ts#L674-L690`: `noop` is skipped and "the deterministic clock does not advance".
- `vercel/workflow@d9bcbf62d39a:docs/content/docs/v5/configuration/runtime-tuning.mdx#L236-L240` (docs at pin): snapshots "are an optimization, not a source of truth: the event log remains authoritative … Snapshots over 32 MB uncompressed are not saved".
**Retrieved:** 2026-10-21T17:38:15Z–2026-10-21T17:39:47Z
**Counter-evidence:** Because the runtime does not send the fence, concurrent orchestrators can still both append at this pin; P7 F30 recorded concurrent replays as tolerated rather than prevented, which this reading is consistent with (the fence exists, the runtime does not use it).
**Implication for the spec:** Adopt per-run dense positions allocated at commit, a per-run stamped schema version that gates reader contracts, correlation-keyed dedup for intent events, a typed filler for abandoned positions if positions are ever pre-assigned, and snapshots as disposable projections. The fence must be on by default, not optional.
**Outline delta:** EXTENDS landscape §3.2 gap 7 — a TypeScript durable runtime already treats its event log as authoritative and snapshots as projections, which is landscape H1's shape at the durability layer.

### F14 — Vercel's hosted World publishes hard per-run event and storage limits and carries latency metrics on terminal events rather than in a second store

**Claim:** The Vercel World limits each run to 25,000 events, 10,000 steps, 200 event creations per second, 50 MB per payload, 2 GB of entity storage and 240 s of replay, a normal step costs three events, and step latency telemetry rides on the step's terminal event so backends can emit metrics without extra log queries.
**Status:** VERIFIED
**Evidence class:** official-docs; inspected-code
**Evidence:**
- https://vercel.com/docs/workflows/pricing ("Last updated September 16, 2026"; text copy saved): "Events per run 25,000"; "Steps per run 10,000"; "Event creations per run per second 200"; "Max payload size 50 MB"; "Maximum total entity storage per run 2 GB"; "Max workflow replay duration 240s"; "a normal step function execution produces three events: `step_created`, `step_started`, and `step_completed`".
- `vercel/workflow@d9bcbf62d39a:docs/content/docs/v5/comparisons/workflow-sdk-vs-temporal.mdx#L35` (docs at pin): the same 10,000 steps, 50 MB and 2 GB figures beside Temporal's 51,200 events / 50 MB.
- `vercel/workflow@d9bcbf62d39a:packages/world/src/events.ts#L225-L230`: latency telemetry "carried on a step's terminal event so a backend can emit latency metrics without extra event-log queries … not required to persist them".
**Retrieved:** code 2026-10-21T17:38:15Z–2026-10-21T17:39:47Z; pricing page 2026-10-21T17:39:24Z
**Counter-evidence:** The in-repo comparison omits the 25,000-event limit, so in-repo docs understate the binding constraint (three events per step means about 8,300 plain steps before the event cap). The local and Postgres Worlds publish no such limits.
**Implication for the spec:** Per-run limits should be stated in events and bytes, not only in steps; metric fields that are cheap to compute at the append point can travel on the durable event as optional, non-persisted-by-requirement attributes.
**Outline delta:** EXTENDS landscape H1 risk ("volume") with a second mature engine's per-run ceiling, of the same order as Temporal's (F2).

### 2.8 Langfuse (observation model)

Read window 2026-10-21T17:40:23Z–2026-10-21T17:41:51Z · 12 files read · 3 minutes · one helper search pass.

#### 2.8.1 Licence boundary

The root licence is MIT Expat for everything outside `ee/`, `web/src/ee/` and `worker/src/ee/`, which fall under `ee/LICENSE` (`langfuse/langfuse@6343bd819089:LICENSE#L1-L7`). Everything cited below is outside those directories; the ingestion masking callback is labelled an EE feature in configuration and is cited only as a configuration surface.

| Property | Record |
|---|---|
| Record types | **Observations** typed `SPAN`, `EVENT`, `GENERATION`, `AGENT`, `TOOL`, `CHAIN`, `RETRIEVER`, `EVALUATOR`, `EMBEDDING`, `GUARDRAIL`; **scores** (linked to trace, observation, session or dataset run); dataset run items; in v4 one wide **event** row per span carrying trace-level attributes (user, session, tags) and experiment attributes (F15) |
| Storage | Raw ingestion events uploaded to an S3 bucket first; ClickHouse tables: legacy `observations` and `traces`, a staging table, `events_full` (wide), `events_core` (materialized view with input and output cut to 200 characters), `scores` (F15) |
| Ordering | No per-run sequence: `ORDER BY (project_id, toStartOfMinute(start_time), xxHash32(trace_id), span_id, start_time)`; the tree is `parent_span_id`; reads are by time window and filters (F15) |
| Fencing | None needed or present: tables are `ReplacingMergeTree(event_ts, is_deleted)`, last write by `event_ts` wins after merges (F15) |
| Idempotency | Dedup by row key at merge time (Replacing); immutable OTel spans let reads skip dedup (blog) (F16) |
| Resume / fork / replay | Not a durable-execution record: no resume; experiments re-run tasks and attach results as new traces and scores (F15) |
| Checkpoint before effect | Not applicable to an observability store (records arrive after the fact, batched by SDKs) |
| Schema versioning | Numbered ClickHouse migrations; ingestion version header for v4 real-time paths (blog; Observations API docs not fetched) (F16) |
| Retention and limits | Self-hosted ingestion body limit 4.5 MB in code; Cloud docs say 5 MB per request and per response and give per-organization rate limits (tracing 1,000 to 20,000 requests per minute); per-project `retentionDays`; staging rows expire after 48 h (F16) |
| Optimizes | Query and volume: wide denormalized rows, column filters, time-and-trace-hash ordering, sampling, full-text indexes; writes are batched and eventually consistent (F16) |

### F15 — Langfuse v4 stores every span as one wide, mostly immutable ClickHouse row ordered by time and trace hash, behind a raw S3 event store and a staging table

**Claim:** Langfuse's v4 model writes raw ingestion events to S3, stages observations in three-minute ClickHouse partitions, and materializes one wide row per span into `events_full` (with trace-level, experiment and source attributes denormalized), ordered by project, minute and trace hash rather than by any run sequence, plus a light `events_core` projection; scores stay in their own table.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `langfuse/langfuse@6343bd819089:packages/shared/src/domain/observations.ts#L9-L20`: the ten observation types.
- `langfuse/langfuse@6343bd819089:packages/shared/clickhouse/migrations/canonical/0002_observations.up.sql#L1-L40`: legacy `observations` with `trace_id`, `parent_observation_id`, usage and cost maps, `ReplacingMergeTree(event_ts, is_deleted)`.
- `langfuse/langfuse@6343bd819089:packages/shared/clickhouse/migrations/canonical/0039_create_events_full.up.sql#L1-L25`: `events_full(project_id, trace_id, span_id, parent_span_id, …, trace_name, user_id, session_id, tags, …)`.
- `langfuse/langfuse@6343bd819089:packages/shared/clickhouse/migrations/canonical/0039_create_events_full.up.sql#L68-L81`: experiment properties (`experiment_id`, `experiment_dataset_id`, `experiment_item_id`, `experiment_item_expected_output`, …) on the same row.
- `langfuse/langfuse@6343bd819089:packages/shared/clickhouse/migrations/canonical/0039_create_events_full.up.sql#L92-L98`: `blob_storage_file_path`, `event_bytes`, `event_ts`, `is_deleted`.
- `langfuse/langfuse@6343bd819089:packages/shared/clickhouse/migrations/canonical/0039_create_events_full.up.sql#L112-L118`: `ReplacingMergeTree(event_ts, is_deleted)`, `PARTITION BY toYYYYMM(start_time)`, `ORDER BY (project_id, toStartOfMinute(start_time), xxHash32(trace_id), span_id, start_time)`, `SAMPLE BY xxHash32(trace_id)`, 64 MiB granules "due to large rows".
- `langfuse/langfuse@6343bd819089:packages/shared/clickhouse/migrations/canonical/0041_create_events_core_mv.up.sql#L39-L40`: `events_core` keeps `leftUTF8(input, 200)` and `leftUTF8(output, 200)`.
- `langfuse/langfuse@6343bd819089:packages/shared/clickhouse/migrations/canonical/0038_create_observations_batch_staging.up.sql#L41-L50`: staging partitioned by 3-minute intervals of `s3_first_seen_timestamp`, TTL 48 hours.
- `langfuse/langfuse@6343bd819089:packages/shared/clickhouse/migrations/canonical/0003_scores.up.sql#L1-L22`: `scores(trace_id, observation_id, name, value, source, data_type, …)`.
- `langfuse/langfuse@6343bd819089:packages/shared/src/env.ts#L332-L333`: `LANGFUSE_S3_EVENT_UPLOAD_BUCKET` is required ("Langfuse requires a bucket name for S3 Event Uploads").
**Retrieved:** 2026-10-21T17:40:23Z–2026-10-21T17:41:51Z
**Counter-evidence:** Langfuse itself keeps a raw event store (S3) and derives query tables from it, which is landscape H1's "one log, several projections" shape inside a trace product; what it does not have is a per-run ordered, fenced log, because it does not need one. Experiment attributes on the span row show one record serving tracing and experiments at the query layer.
**Implication for the spec:** The trace and eval projection should be a wide, denormalized, append-mostly row per span, keyed for time-window and attribute filters, with large I/O by reference and a truncated listing projection; it should be derived from the ledger, not written by participants separately.
**Outline delta:** CONFIRMS landscape §3.2 gap 7 counter-evidence ("purpose-built trace stores optimize for immutable wide events"), and EXTENDS it: the trace store itself sits on a raw event store plus projections.

### F16 — Langfuse moved to immutability and denormalization because updates and joins did not scale, which is the strongest evidence that trace and journal layouts differ

**Claim:** Langfuse reports that upserts on ClickHouse (ReplacingMergeTree with read-time dedup), trace/observation joins and S3 diff-merging became the limiting cost at scale, and that it moved to immutable OTel spans, one denormalized table and trace ids as correlation identifiers, accepting a micro-batch propagation delay; its ingestion is batched and rate-limited per organization.
**Status:** VERIFIED (statements are the vendor's; the table design is in code)
**Evidence class:** vendor-claim; official-docs; inspected-code
**Evidence:**
- https://langfuse.com/blog/2026-03-10-simplify-langfuse-for-scale (text copy saved): "we are moving to an observation-centric data model based on a new, wide, and (mostly) immutable ClickHouse table. This eliminates joins and deduplication at read-time"; "Scanning billions of records to surface only the latest version of each row … consumed lots of CPU and memory"; "we used S3 as a raw event store. Each update contains only the diff"; "As OpenTelemetry spans are immutable, all observations ingested into Langfuse are immutable"; immutable batches "cut S3 costs by ~85% for some self-hosters"; "a micro-batch job that joins trace metadata onto observations every 3 minutes with a 5-minute delay"; traces move "From Entity to Correlation Identifier"; it cites "All you need is Wide Events".
- https://langfuse.com/faq/all/api-limits (text copy saved): "5MB per request and 5MB per response"; tracing bucket "1,000 req/min | 4,000 req/min | 20,000 req/min"; self-hosted "No hard limits".
- `langfuse/langfuse@6343bd819089:web/src/pages/api/public/ingestion.ts#L51-L57`: `bodyParser.sizeLimit: "4.5mb"` on the batched ingestion endpoint (code, self-hosted; differs from the Cloud page's 5 MB, which may reflect Cloud infrastructure: recorded, not resolved).
- `langfuse/langfuse@6343bd819089:packages/shared/prisma/schema.prisma#L154`: per-project `retentionDays`.
- `langfuse/langfuse@6343bd819089:packages/shared/src/env.ts#L770-L790`: an ingestion masking callback (EE) with fail-open default (`…FAIL_CLOSED` default `"false"`).
**Retrieved:** code 2026-10-21T17:40:23Z–2026-10-21T17:41:51Z; blog 2026-10-21T17:40:31Z; limits page 2026-10-21T17:42:04Z
**Counter-evidence:** The blog also notes ClickHouse has since added lightweight updates and faster `FINAL`, so part of the cost was engine-version specific; and Langfuse still allows a few updatable fields (bookmarks, public flag). Nothing in the blog says a durable journal *cannot* feed such a table; it says the *query* table must be wide and immutable.
**Implication for the spec:** Landscape H1 holds only in its projection form: the ledger must be immutable at the event level (no in-place updates of earlier events), carry the correlation attributes needed for denormalization (run, conversation, principal, experiment, case), and accept that the trace projection is eventually consistent and physically separate.
**Outline delta:** CONFIRMS landscape §3.2 gap 7 counter-evidence and EXTENDS landscape H1: "one logical ledger" must be append-only and immutable per event to be projectable into a wide-event store at all.

### 2.9 pi (JSONL session trees)

Read window 2026-10-21T17:42:56Z–2026-10-21T17:43:29Z, plus a confirming re-read of three regions (L91–L95, L174–L180, L209–L214) early in the Codex window, before 2026-10-21T17:45:16Z · 1 file read (six regions of `session-manager.ts`) · 1 minute · one helper search pass. Licence MIT (A2 manifest).

| Property | Record |
|---|---|
| Record types | A `session` header (version, id, timestamp, cwd, parent session) then entries: `message`, `thinking_level_change`, `model_change`, `usage`, `compaction` (summary, `firstKeptEntryId`, `tokensBefore`, optional system message), `branch_summary`, `custom` (extension state, not in context), `custom_message` (in context), `context_edit` (append-only replacement or omission of an earlier entry's content), `label`, `session_info` (F17) |
| Storage | One JSONL file per session, `<timestamp>_<sessionId>.jsonl` in the sessions directory (F17) |
| Ordering | File order plus `id`/`parentId` per entry; the leaf is the last appended entry; the active context is the root-to-leaf path (F17) |
| Fencing | None beyond exclusive create (`openSync(…, "wx")`) of a new file; later writes are unlocked `appendFileSync` (F17) |
| Idempotency | None for effects; ids are generated per entry (F17) |
| Resume / fork / replay | Resume by reading the file and rebuilding the projection from the leaf; branching appends a child of an earlier entry; `createBranchedSession(leafId)` writes a new file with only the root-to-leaf path and a `parentSession` link (F17) |
| Checkpoint before effect | Not a durable-execution journal: tool results are messages appended after the fact (out of depth for this survey; P3 owns the loop) |
| Schema versioning | `CURRENT_SESSION_VERSION = 3`; v1→v2 adds ids and parents, v2→v3 renames a role; migrations mutate entries and rewrite the whole file (F17) |
| Retention and limits | None in the format; compaction bounds model context, not the file (F17) |
| Optimizes | Human-readable, branchable transcripts for a single local writer; the projection (context) is rebuilt from an append-only tree (F17) |

### F17 — pi records a session as an append-only JSONL tree with typed entries, append-only context edits and whole-file migrations

**Claim:** pi appends typed entries with `id` and `parentId` to one JSONL file per session, rebuilds model context as a projection of the root-to-leaf path (applying append-only `context_edit` entries instead of rewriting earlier ones), forks by writing a new file with the selected path and a parent-session link, and migrates old versions by rewriting the file, with no write lock after the first exclusive create.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/session-manager.ts#L41-L62`: `CURRENT_SESSION_VERSION = 3`; `SessionHeader { type: "session", version?, id, timestamp, cwd, parentSession? }`; `SessionEntryBase { type, id, parentId, timestamp }`.
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/session-manager.ts#L91-L104`: `CompactionEntry { summary, firstKeptEntryId, tokensBefore, details?, usage?, fromHook?, systemMessage? }`.
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/session-manager.ts#L174-L194`: `ContextEditEntry` is an "Append-only change to one earlier entry's contribution to model context" (`null` omits the target); the eleven entry types of `SessionEntry`.
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/session-manager.ts#L209-L221`: `ProjectedSessionEntry` ties projected messages to the "Raw append-only entry that owns this projected contribution".
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/session-manager.ts#L1072-L1082`: new session files are `${fileTimestamp}_${sessionId}.jsonl`.
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/session-manager.ts#L1172-L1196`: the first flush opens with `"wx"` and writes buffered entries; later entries use `appendFileSync`; the leaf advances to the appended entry.
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/session-manager.ts#L287-L314` and `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/session-manager.ts#L337-L347`: v1→v2 assigns ids and a linear parent chain; migrations run when the header version is below current.
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/session-manager.ts#L1088-L1094` and `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/session-manager.ts#L1124-L1134`: a migrated file is rewritten with `openSync(…, "w")`.
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/session-manager.ts#L1627-L1636`: `createBranchedSession(leafId)` creates "a new session file containing only the path from root to the specified leaf".
**Retrieved:** 2026-10-21T17:42:56Z–2026-10-21T17:45:16Z (main reads to 17:43:29Z; confirming re-read before 17:45:16Z)
**Counter-evidence:** The whole-file rewrite on migration breaks strict append-only history at the storage level, and two pi processes on one session file would interleave appends without detection. These are acceptable for a local single-user tool, not for a shared ledger.
**Implication for the spec:** Adopt typed entries with parent links, append-only *edits* of projections (`context_edit`-style) instead of mutation, and compaction as an entry that names its boundary; reject in-place migration (version on read instead) and unfenced appends.
**Outline delta:** CONFIRMS landscape gap 7 framing for coding harnesses: the transcript is the only record and nothing in it serves durable execution or trace export.

### 2.10 Codex (rollout files)

Read window 2026-10-21T17:43:58Z–2026-10-21T17:45:16Z, plus a line-number re-check of `ordinal.rs` and `history/src/lib.rs` before 2026-10-21T17:47:43Z · 10 files read · 2 minutes · one helper search pass. Licence Apache-2.0 (A2 manifest).

| Property | Record |
|---|---|
| Record types | `RolloutLine { timestamp, ordinal?, item }` with `RolloutItem` ∈ {`SessionMeta`, `ResponseItem`, `InterAgentCommunication`(+metadata), `Compacted`, `TurnContext`, `TokenUsageRecord`, `WorldState`, `SecurityRiskScore`, `RetainedContext`, `EventMsg`, `RealtimeItem`} (F18) |
| Storage | One JSONL rollout per thread under the sessions directory, `rollout-<timestamp>-<conversation_id>.jsonl` (revert writes a new immutable file with a rollout id suffix), optional compression, archived directory; a SQLite state database with `threads`, `thread_turns`, `thread_items` (indexed by rollout ordinal) and a separate `logs` table (F18, F19) |
| Ordering | Optional per-line `ordinal` in paginated history mode; legacy rollouts rely on file order; the state DB pages by `rollout_ordinal` (F18) |
| Fencing | A per-thread writer lock file (`thread-writer-locks/<thread_id>.lock`, `try_lock`), refusing a second writer with "already has an active writer" (F18) |
| Idempotency | None for effects (F18) |
| Resume / fork / replay | Resume reads the rollout; forks record `forked_from_id` and `forked_from_ordinal_exclusive`; revert keeps the thread id and starts a new immutable rollout file (F18) |
| Checkpoint before effect | Not a durable-execution journal: begin events and approval requests are classed "Transient, non-durable" and not persisted (F19) |
| Schema versioning | Session metadata line; legacy vs paginated `ThreadHistoryMode` decides which events persist; state DB migrations directories (F18, F19) |
| Retention and limits | MCP results and command output truncated to 64 KiB for persistence; archived sessions directory (F19) |
| Optimizes | Resumable transcripts for one local writer, with an SQLite projection for listing and pagination; live UI events are a separate, mostly transient stream (F19) |

### F18 — Codex writes one immutable JSONL rollout per thread under a writer lock, with ordinals, fork provenance and an SQLite projection keyed by ordinal

**Claim:** Codex records a thread as JSONL `RolloutLine`s (timestamp, optional ordinal, typed item) in one rollout file guarded by a per-thread writer lock, records fork provenance as a source thread and exclusive ordinal, starts a new immutable file on revert, and projects turns and items into SQLite tables keyed by rollout ordinal for listing and paging.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `openai/codex@c465563aa962:codex-rs/history/src/lib.rs#L215-L231`: the `RolloutItem` variants.
- `openai/codex@c465563aa962:codex-rs/history/src/lib.rs#L369-L375`: `RolloutLine { timestamp, ordinal: Option<u64>, item }`.
- `openai/codex@c465563aa962:codex-rs/rollout/src/recorder.rs#L77-L108`: `RolloutRecorder` writes JSONL via a writer task; file names `rollout-<timestamp>-<conversation_id>.jsonl`; "revert keeps the thread ID stable while creating a new immutable rollout file"; `forked_from_id`, `forked_from_ordinal_exclusive`, `parent_thread_id`.
- `openai/codex@c465563aa962:codex-rs/rollout/src/writer_lock.rs#L43-L71`: `acquire` opens `thread-writer-locks/<thread_id>.lock` and `try_lock`s it, failing with "thread {thread_id} already has an active writer".
- `openai/codex@c465563aa962:codex-rs/rollout/src/ordinal.rs#L16-L20`: ordinal state is `Legacy` or `Paginated { next }`.
- `openai/codex@c465563aa962:codex-rs/state/thread_history_migrations/0001_thread_history.sql#L1-L29`: `thread_turns` and `thread_items` with `rollout_ordinal` and unique `(thread_id, rollout_ordinal)` page indexes.
- `openai/codex@c465563aa962:codex-rs/state/migrations/0001_threads.sql#L1-L19`: `threads(id, rollout_path, …, sandbox_policy, approval_mode, tokens_used, …)`.
**Retrieved:** 2026-10-21T17:43:58Z–2026-10-21T17:47:43Z
**Counter-evidence:** The lock is a local file lock, not a fencing token, and legacy rollouts carry no ordinals. P6 read the same rollout design for the harness-level slices.
**Implication for the spec:** The JSONL-plus-SQLite-index pattern is landscape H1 in miniature: an immutable append log as source, a rebuildable relational projection for query. Heniochos should keep ordinals mandatory (not optional) and fork provenance as (source run, exclusive position).
**Outline delta:** EXTENDS landscape §3.2 gap 7 — Codex already separates source log from query projection at desktop scale.

### F19 — Codex deliberately persists only part of its event stream: approvals, command begins, deltas and errors are transient

**Claim:** Codex's persistence policy keeps turn boundaries, token counts, completed items and executive markers (compaction, turn context, security risk scores) but classes approval requests, command begin and end events, output deltas, errors, warnings and guardian assessments as "Transient, non-durable events", and truncates persisted MCP and command outputs to 64 KiB; operational logs go to a separate SQLite `logs` table.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `openai/codex@c465563aa962:codex-rs/rollout/src/policy.rs#L16-L19`: `PERSISTED_MCP_RESULT_MAX_BYTES` and `PERSISTED_COMMAND_OUTPUT_MAX_BYTES` = 64 × 1024 with a truncation marker.
- `openai/codex@c465563aa962:codex-rs/rollout/src/policy.rs#L21-L50`: "Returns the authoritative durable representation of a rollout item"; "Persist Codex executive markers so we can analyze flows (e.g., compaction, API turns)".
- `openai/codex@c465563aa962:codex-rs/rollout/src/policy.rs#L127-L158`: persisted `EventMsg` kinds and legacy-only kinds.
- `openai/codex@c465563aa962:codex-rs/rollout/src/policy.rs#L160-L176` and `openai/codex@c465563aa962:codex-rs/rollout/src/policy.rs#L193-L200`: "Transient, non-durable events" include `Error`, `GuardianAssessment`, `ExecCommandEnd`, `ExecCommandBegin`, `ExecCommandOutputDelta`, `ExecApprovalRequest`, `RequestPermissions`, `ApplyPatchApprovalRequest`.
- `openai/codex@c465563aa962:codex-rs/state/migrations/0002_logs.sql#L1-L13`: a separate `logs(ts, level, target, message, …)` table.
**Retrieved:** 2026-10-21T17:43:58Z–2026-10-21T17:47:43Z
**Counter-evidence:** Completed command and tool results may still reach the rollout as completed items in paginated mode (`ItemCompleted` is filtered by its own function, not read here), so "not persisted" applies to the listed event kinds, not to all command evidence.
**Implication for the spec:** A harness's live event stream is not an audit record: approvals and decision requests must be durable ledger events with an explicit durability class, while deltas can be declared ephemeral. Hosted-participant adapters must not assume a foreign rollout contains approval facts.
**Outline delta:** EXTENDS landscape H4 (hosted participants) and OL-046: a hosted Codex participant's own record omits approval and permission facts, so Heniochos must record them itself.

## 3. Comparison table

One row per system; each cell is supported by the finding named in the last column. "Fence" means a token checked inside the write transaction that rejects a superseded writer; a lock that a paused holder can outlive is not a fence.

| System | Unit of record | Ordering | Fencing | Replay / fork | Query model | Volume and limits | Schema versioning | Optimizes | Findings |
|---|---|---|---|---|---|---|---|---|---|
| Temporal | Batched history events per execution, plus mutable-state row and task outbox | Dense event id per execution; branch and txn ids | Shard `range_id` checked in every write transaction | Deterministic re-execution with nondeterminism errors; reset forks a branch at a node | Separate visibility store (SQL or Elasticsearch), one summary row per execution, async from outbox | 51,200 events or 50 MiB per history (hard), CAN suggested at 4,096 or 4 MiB, 2 MiB per blob, 8 MiB mutable state | `patched()` markers in history; versioned DB migrations; blob encoding | Ordering, fencing, replay | F1–F3 |
| Restate | Journal of commands and notifications per invocation, on a replicated log | Dense journal index per invocation; global LSN | Leader epoch plus sequence number at apply time | SDK takes recorded results; restart-as-new copies a journal prefix | SQL introspection over retained journal; traces exported over OTLP | 32 MiB record or message; journal kept 24 h after completion by default | Journal version per entry; pinned deployment per invocation | Ordering, fencing, replay | F4–F5 |
| DBOS | One row per step outcome plus a workflow status row (Postgres) | Per-workflow `function_id` counter | `owner_xid` ownership token with row lock | Re-run with stored outputs; name mismatch error; fork copies outputs below a step | Plain SQL on the same tables; OTel spans emitted separately | One write per step plus two per workflow (vendor); 100 recovery attempts default | `application_version` gates recovery; patch markers | Simplicity, query | F6–F7 |
| LangGraph | State snapshot per superstep plus per-task pending writes | uuid6 checkpoint ids, parent pointer, step number | None in the checkpointer (upserts) | Resume from snapshot; time travel and fork from any checkpoint | Saver tables by thread and checkpoint | Full snapshots grow O(N²); `DeltaChannel` 41× at 200 turns (vendor) | Checkpoint `v` = 4; saver migrations | Resume, time travel, then volume | F8–F9 |
| OpenHands SDK | One JSON file per event plus a state snapshot | Dense index under a file lock; parent-linked tree | File lock in the SDK; lease-generation write guard in the Agent Server | Resume from files; navigate HEAD; fork copies a branch | None beyond the log; tracing to Laminar or OTLP | No cap found; 4 MiB socket frame cap (provisional) | Discriminated kinds; permanent backward-compatible decoding | Inspectability, branching | F10, F26 |
| Cloudflare Agents | Several purpose tables in one SQLite database per agent | Per-table (Sessions `seq`, named Tasks steps) | Generation token on Tasks writes; platform single instance | Fiber snapshot recovery; named-step replay; session trees | SQL in the object; observability events to `diagnostics_channel` (not persisted) | 10 GB per object, 2 MB per row, 100 KB per statement; index rows billed as writes | Additive tables with version comments | Co-location, cost | F11–F12 |
| Vercel Workflow | Typed event per state transition per run (18 types) | Dense per-run slots allocated at commit; sealed-log `noop` fillers | In-band fence implemented in Worlds, not yet sent by the runtime | Deterministic VM replay by correlation id; snapshots disposable | Entity tables per World; metrics on terminal events | 25,000 events, 10,000 steps, 50 MB payload, 2 GB per run, 240 s replay (Vercel World) | `specVersion` stamped per run (1–8) gating reader contracts | Ordering, replay, versioning | F13–F14 |
| Langfuse | One wide, mostly immutable row per span; scores separate | Time-and-trace-hash sort key; no run sequence | None (Replacing merges) | None (not a durable record) | Column filters over a denormalized table; truncated listing view; raw events in S3 | 4.5 MB body (code) / 5 MB (Cloud docs); 1,000–20,000 req/min per org | Numbered ClickHouse migrations | Query, volume | F15–F16 |
| pi | Typed JSONL entries per session file | File order plus id/parent tree | Exclusive create only | Rebuild projection from leaf; branch-to-new-file | None | None | Session version 3; whole-file rewrite on migration | Readability, branching | F17 |
| Codex | Typed JSONL rollout lines per thread | Optional ordinal; file order | Per-thread lock file | Resume from rollout; fork records source and exclusive ordinal | SQLite projection keyed by ordinal; separate logs table | 64 KiB cap on persisted tool and command output | History mode (legacy or paginated); state DB migrations | Resumable transcripts | F18–F19 |

## 4. What this implies for landscape H1 and thesis T1

Landscape H1 (§5.5) says one event-sourced run ledger can serve durability, tracing, audit, replay/fork and evals "without crippling any of them". Thesis T1 (research ledger §0) adds "possibly through several physical projections". The two readings need separate verdicts: a **strong** reading (one physical store answers all five uses) and a **projection** reading (one logical, append-only record is the source of truth, and each use reads a physical projection derived from it).

### 4.1 Evidence that supports landscape H1 (projection reading)

1. **Every durable-execution engine surveyed already treats an append-only, per-run, ordered log as authoritative** and derives state from it: Temporal history (F1), Restate journal (F4), Vercel event log with disposable snapshots (F13). DBOS's step-outcome table is the same idea in relational form (F6).
2. **Several systems already run "one log, several projections" internally.** Temporal feeds a separate visibility store from an outbox in the history transaction (F3). Codex projects its JSONL rollout into SQLite keyed by ordinal (F18). Langfuse lands raw events in S3 and derives its wide table and a truncated listing view from them (F15). Vercel treats VM snapshots as projections over the log (F13), and pi's context is an explicit projection of an append-only tree with append-only edits (F17).
3. **Observability is moving into durable records.** Temporal's experimental Event Groups tag history events for UI grouping (F3). Vercel carries latency telemetry on terminal step events (F14). DBOS denormalizes the application name onto step rows "so step observability filters without a join" (F7). Langfuse puts experiment and dataset-item attributes on the span row, so one row serves tracing and experiments (F15).
4. **The trace store's own lesson is immutability, which an event ledger already has.** Langfuse's cost came from *updates* and *joins*, and immutable OTel spans removed it (F16). An append-only ledger produces immutable events by construction.

### 4.2 Evidence that weakens landscape H1 (strong reading), given equal weight

1. **No surveyed system serves trace analytics from its durable journal.** Temporal answers search from a separate visibility store (F3); Restate exports traces over OTLP and keeps the journal only 24 hours by default (F5); DBOS emits OTel spans through a separate tracer (F7); OpenHands sends traces to Laminar or OTLP (F10); Cloudflare's observability events are a non-persisted diagnostics stream (F12); Codex writes operational logs to a separate table (F19). That is seven of seven runtime systems.
2. **The physical layouts are opposites.** Journals key by run and dense position and need a fence checked per append (F1, F4, F6, F13). Langfuse sorts by project, minute and trace hash, has no run sequence and no fence, and denormalizes per-trace attributes onto every row with a micro-batch delay (F15, F16). A table ordered one way cannot serve the other access pattern cheaply.
3. **Lifetimes differ.** Restate drops completed journals after 24 hours by default (F5); Cloudflare deletes fiber rows on completion (F11); LangGraph pruning must respect snapshot anchors (F9); Langfuse retains per project for long windows (F16). A record whose replay role ends at run close but whose audit and eval roles last months cannot have one retention policy.
4. **Volume ceilings are per run and tight.** Temporal hard-stops at 51,200 events or 50 MiB per history (F2), and Vercel at 25,000 events or 2 GB per run (F14). Token streams, deltas and verbose tool output cannot go into such a log inline; Codex truncates persisted output to 64 KiB and drops deltas (F19), and DBOS recommends returning pointers for large outputs (F7).
5. **Harness event streams are not audit records.** Codex classes approval requests, permission requests and command begins as transient (F19), and Cloudflare emits its events to nobody unless subscribed (F12). A ledger that "is" the trace would either persist all of that (volume) or lose audit facts (integrity).
6. **Full-snapshot checkpointing is a real cost.** LangGraph's own measurement is 5.3 GB for a 200-turn agent before `DeltaChannel` (F9).

### F20 — The durable half of landscape H1 is the industry's converged design: a per-run, dense, fenced, append-only log with intent and outcome records

**Claim:** Across Temporal, Restate, DBOS and Vercel Workflow, durable execution converges on a per-run append-only record with a dense position, a writer fence checked at append, an idempotency or correlation key per side effect, a durable record before dispatch (all except DBOS) and a recorded outcome after, and a code- or schema-version marker read by replay.
**Status:** VERIFIED (as a synthesis of F1, F4, F6, F13)
**Evidence class:** derivation
**Evidence:** Written argument. Dense position: Temporal event ids (F1), Restate `journal_index = length` (F4), DBOS `function_id++` (F6), Vercel slots "dense and contiguous from 1" (F13). Fence: `range_id` (F1), leader epoch plus sequence (F4), `owner_xid` (F6), `seq_in_band` (F13, implemented but unused). Intent before dispatch: `ActivityTask` outbox keyed by the scheduled event (F1), `Run` command before execution (F4), `step_created`/`step_started` before the body (F14); DBOS records only the outcome (F6). Version for replay: `patched()` (F1), journal version and pinned deployment (F4), `application_version` (F6), `specVersion` (F13). The systems that lack these properties (LangGraph, OpenHands, pi, Codex) are the ones that are *not* durable-execution engines and say so in their designs (no fence: F8, F17; a lock-only SDK whose server adds the fence: F10, F26; transient approvals: F19).
**Retrieved:** derivation written 2026-10-21T17:47:54Z over reads in 2026-10-21T17:24:38Z–2026-10-21T17:47:43Z
**Counter-evidence:** DBOS shows a viable engine with outcome-only records (F6), so the intent record is a choice with a write cost, not a necessity for resume. Cloudflare composes durability from several tables rather than one log (F11).
**Implication for the spec:** The ledger's durable core is not novel and should copy the converged shape; Heniochos's differentiation is in using the same record for audit and evals, not in the journal mechanics.
**Outline delta:** CONFIRMS OL-009 (include durable execution) with a concrete common shape.

### F21 — The strong reading of landscape H1 is contradicted: every runtime surveyed keeps trace and search physically separate from its durable record

**Claim:** None of the seven runtime systems serves span-level trace analytics from its durable record, and the one purpose-built trace store optimizes for a sort order, mutability model and denormalization that a per-run journal cannot provide, so "one physical store for all five uses" is contradicted while "one logical record with derived projections" is consistent with every system read.
**Status:** VERIFIED (as a synthesis of F3, F5, F7, F10, F12, F15, F16, F19)
**Evidence class:** derivation
**Evidence:** §4.2 items 1–2 list the separation per system with its finding. The access-pattern argument: a journal is read by run and position (resume, replay) and written under a per-run fence; a trace store is read by time window and attribute across runs (Langfuse `ORDER BY (project_id, toStartOfMinute(start_time), xxHash32(trace_id), …)`, F15) and written in batches with no fence. A single physical sort order serves one of the two scans cheaply, not both; the second needs a secondary index or a copy. Langfuse's report that joins and read-time dedup became the ceiling at scale (F16) shows the copy (denormalized wide rows) is the cheaper of the two at volume.
**Retrieved:** derivation written 2026-10-21T17:47:54Z over reads in 2026-10-21T17:24:38Z–2026-10-21T17:47:43Z
**Counter-evidence:** At desktop scale a single SQLite file can hold both the log and its query projection (Codex, F18; Cloudflare, F11), so the separation may be logical (tables) rather than separate engines for local use. The access-pattern argument is about cost, not possibility.
**Implication for the spec:** Specify the ledger as the only write path and every span, search and eval view as a rebuildable projection with its own physical layout, fed asynchronously from a durable cursor. Never let participants write to a trace store directly (A3 REQ-ARCH-120 is consistent).
**Outline delta:** CORRECTS landscape §5.5 H1 as phrased ("That ledger is simultaneously the durable-execution journal, the trace … the audit log, the replay/fork source and the eval/experiment substrate") — it holds only as "the source of" each, not "simultaneously" each.

### F22 — A single ledger needs per-family durability and retention classes, because the five uses have different lifetimes and volumes

**Claim:** Because replay-critical records expire or compact after a run closes (Restate 24 h, Cloudflare fiber rows deleted, LangGraph prune), audit and eval records must outlive them (Langfuse per-project retention), and high-volume deltas are dropped by harnesses (Codex), every event kind needs a declared durability class (durable or ephemeral) and a retention class, and per-run size budgets must count only durable inline bytes.
**Status:** VERIFIED (as a synthesis of F2, F5, F9, F11, F14, F16, F19)
**Evidence class:** derivation
**Evidence:** Lifetimes: F5 (journal retention default 24 hours, "you can see completion status but not journal entries" at 0), F11 (fiber row "deleted on completion"), F9 (`delete_for_runs` can break `DeltaChannel` reconstruction), F16 (`retentionDays` per project). Volume: F2 (51,200 events / 50 MiB), F14 (25,000 events / 2 GB, three events per step), F19 (deltas transient; outputs truncated at 64 KiB), F7 (store large files elsewhere, return pointers). Argument: if every streamed token delta were a durable event, a single long agent turn could approach a Temporal-sized ceiling on its own, while dropping deltas loses nothing an audit or replay needs once the completed message is recorded.
**Retrieved:** derivation written 2026-10-21T17:47:54Z over reads in 2026-10-21T17:24:38Z–2026-10-21T17:47:43Z
**Counter-evidence:** Separate retention classes complicate deletion and right-to-erasure; a run may be partly expired. Restate shows a simpler single journal-retention knob is usable in practice (F5).
**Implication for the spec:** Each event kind in the taxonomy (§5) carries `durability ∈ {durable, ephemeral}` and `retention ∈ {replay, audit, eval, debug}`; compaction of the replay prefix is itself a recorded event; approvals and decisions are never ephemeral.
**Outline delta:** EXTENDS OL-030 with per-family durability and retention classes as a precondition for landscape H1.

### F23 — Prior-program ledger lessons that survive public re-derivation: durability class per kind, loss-reporting export, fence token in the envelope

**Claim:** The operator's prior program stamped each durable event with a writer-lease generation, a dense per-run sequence and a declared durability class (durable or ephemeral, ephemeral never readable after the fact), and required every export lowering to report the fields it dropped; the first three are independently supported by public systems read here and the fourth by a written derivation, while its hash-chained tamper evidence has no public counterpart among the systems read.
**Status:** PARTIALLY VERIFIED (public corroboration for three of four lessons; hash chaining unsupported publicly here)
**Evidence class:** prior-program; inspected-code; derivation
**Evidence:**
- Prior program (context only): HarnessHarness `crates/hh-ledger/src/event.rs` envelope fields `seq` ("Dense per-run sequence"), `lease_generation` ("The fencing token"), `durability`, `schema_version`, `parent_event_id`, `causes`, `refs`, `surface_ids` ("Provider-native aliases — never join keys"), `prev_hash`/`hash`; `classes.rs` `Durability { Ledger, Ephemeral }`; `export.rs` lowering to a telemetry sink "cannot carry the hash chain … the loss report names `hash` and `prev_hash` among the drops".
- Public corroboration: fence tokens in the write path (F1 `range_id`, F4 leader epoch, F6 `owner_xid`, F11 generation, F13 `seq_in_band`); dense per-run sequence (F20); a durable-versus-transient split per event kind (F19, Codex policy "Transient, non-durable events"; F12 Cloudflare diagnostics stream).
- Derivation for loss reporting: a projection into a narrower schema (OTel span attributes, a wide row with truncated I/O as in Langfuse `events_core`, F15) necessarily drops fields; if the drop is silent, an eval or audit that reads the projection cannot tell "absent" from "not exported", which violates A3's rule that absence means *unknown* (REQ-ARCH-107). Each projection must therefore declare its dropped fields.
**Retrieved:** prior-program read 2026-10-21T17:24:06Z (orientation window 2026-10-21T17:23:13Z–2026-10-21T17:24:14Z); public findings as cited; derivation written 2026-10-21T17:47:54Z
**Counter-evidence:** None of the ten public systems hash-chains its events; tamper evidence may be better provided by the storage tier (object lock, signed exports) than by the envelope. The prior program stayed at a fixture-verified ceiling (landscape §3.4), so its design is unproven in production.
**Implication for the spec:** Keep the fence token, dense sequence, durability class and projection loss reports (each with a public or derived basis). Treat per-event hash chaining as an R2 option to be justified on its own, not as an inherited requirement.
**Outline delta:** EXTENDS Q-7 (selective concept port) with three concepts re-derived publicly and one left open.

### F24 — Verdict: H1 is supported in its projection form and contradicted in its single-store form; thesis T1 should be stated as "one logical, immutable, fenced ledger; several derived physical projections"

**Claim:** On the evidence of ten systems, a single append-only run ledger can be the source of truth for durability, tracing, audit, replay and evals only if trace, search and eval reads go to separately laid-out projections derived asynchronously, the ledger is immutable per event, event kinds declare durability and retention classes, and large or high-rate content is held by reference or as ephemeral stream data.
**Status:** PARTIALLY VERIFIED (mechanisms verified in prior art; Heniochos's own write-path cost and projection lag are unmeasured: OBS-R1-001, OBS-R1-002)
**Evidence class:** derivation
**Evidence:** F20 (journal convergence), F21 (physical separation everywhere), F22 (lifetimes and volume), F15–F16 (trace store layout and its reasons), F18 and F3 (log-plus-projection in production code).
**Retrieved:** derivation written 2026-10-21T17:47:54Z
**Counter-evidence:** §4.2 in full. The strongest single item is that no system read, including those with a durable log and a trace export, unifies them, so Heniochos would be first to make the ledger feed tracing and evals as a contract. That is a product bet, not a proven pattern (T8 risk).
**Implication for the spec:** R2 designs one envelope and one write path with mandatory projections (replay state, transcript, span tree, audit index, eval rows, search row) and states each projection's lag and loss; X3 judges T1 on R2's measurements, not on this survey.
**Outline delta:** CORRECTS landscape §5.5 H1 and EXTENDS OL-030 and OL-046 — "one record of a run" is achievable as one *logical* record; the four-stores problem (gap 7) becomes four projections of one record.

## 5. Candidate event taxonomy

A starting point for R2 (envelope), R3 (effects), R4 (replay), T1 (OTel mapping), T3 (budgets) and E5 (production-to-dataset). Vocabulary follows A3: kinds are `<part>.<noun>.<verb>` owned by one part (A3 §7.3, REQ-ARCH-121), entities nest conversation ⊃ run ⊃ turn ⊃ step, and every event carries a mediation value (REQ-ARCH-106). The **owning part** (the namespace) is distinct from the **producer** (who appended it), so a hosted adapter and the native kernel can both emit `ledger.step.*` events with different producers and mediation values.

### 5.1 Projections

| Id | Projection | Serves | Physical shape (from prior art) | Basis |
|---|---|---|---|---|
| P-replay | Run state fold: pending effects, timers, decisions, budget, active branch | durability, replay, fork | Per-run, ordered by position, read by run; snapshots at a declared cadence are disposable | F1, F4, F9, F13 |
| P-transcript | Model-context view of the active branch, with compaction and append-only edits applied | replay, harness context, human review | Per-run tree walk from leaf; truncated listing variant | F10, F17 |
| P-span | OTel GenAI span tree (run → turn → step → model call / tool / effect) | tracing, export | Wide, immutable span rows; batched export; eventually consistent | F15, F16, F21 |
| P-audit | Index of decisions, approvals, effects and their outcomes by principal, capability and resource | audit | Append-only index by principal and time; long retention | F19, F22 |
| P-eval | One wide row per trial, step or span with experiment, case and score attributes denormalized | evals, experiments, production-to-dataset | Wide row like Langfuse `events_full` experiment columns; scores as their own kind | F15, F16 |
| P-search | One summary row per run (status, totals, parent and root ids, search attributes) | listing, search, dashboards | Like Temporal `executions_visibility`, versioned upserts from an outbox | F3, F18 |
| P-live | Subscriber stream of every appended event plus ephemeral deltas | UI, streaming, hosted bridges | Not stored; at-most-once delivery | F12, F19 |

### 5.2 Event families

Uses: **D** durability, **T** tracing, **A** audit, **R** replay/fork, **E** evals. Durability class: **dur** (in the ledger) or **eph** (stream only). Retention class: replay, audit, eval or debug (F22).

| # | Family | Owning part (A3) | Example kinds | Uses | Class / retention | Projections | Prior-art basis |
|---|---|---|---|---|---|---|---|
| 1 | Run lifecycle | `ledger` | `ledger.run.created`, `.started`, `.idle`, `.suspended`, `.resumed`, `.completed`, `.failed`, `.cancelled`, `.budget_exhausted`, `.refused`, `.continued` (rollover to a successor run), `.forked` | D T A R E | dur / audit | all | Temporal close and CAN (F2, F3); Vercel `run_*` (F13); A3 run outcomes |
| 2 | Scope structure | `ledger` | `ledger.turn.opened`/`.closed`, `ledger.step.opened`/`.closed` | T R E | dur / eval | P-replay, P-span, P-eval, P-transcript | Temporal Event Groups (F3); Codex `TurnStarted`/`TurnComplete` persisted (F19) |
| 3 | Principal input and signals | `ledger` (input), `scheduler` (signals) | `ledger.input.received`, `ledger.input.steered`, `scheduler.signal.received` | D A R | dur / audit | P-replay, P-transcript, P-audit | Restate signals and awakeables (F4); Vercel `hook_received` with resume-id dedup (F13) |
| 4 | Model calls | `model` | `model.call.requested`, `model.call.completed` (response by reference, usage), `model.call.failed` | T R E (D if recorded responses are replayed) | dur / eval; token deltas eph | P-span, P-eval, P-transcript, P-replay | Langfuse `GENERATION` observations with usage and cost (F15); Codex `TokenUsageRecord` (F18); A3 open question 5 |
| 5 | Effects | `effects` | `effects.effect.intended` (idempotency key), `.decided` (link to decision), `.dispatched`, `.settled` (outcome), `.unknown`, `.compensated` | D A R E | dur / audit | P-replay, P-audit, P-span, P-eval | Restate `Run` command + completion (F4); Temporal scheduled → outbox → completed (F1); Vercel `step_created`/`started`/`completed`/`retrying` (F13, F14); DBOS outcome-only (F6) |
| 6 | Authority decisions | `authority` | `authority.decision.recorded` (`permit`/`deny`/`ask`), `authority.approval.requested`, `authority.approval.resolved` | D A R | dur / audit (never eph) | P-replay, P-audit, P-span | Codex treats approval requests as transient, which is the gap to close (F19) |
| 7 | Budget | `budget` | `budget.reservation.made`, `budget.usage.consumed`, `budget.limit.exhausted` | D A E | dur / audit | P-replay, P-audit, P-eval, P-search | Codex token counts persisted (F19); Langfuse usage and cost maps (F15) |
| 8 | Timers and waits | `scheduler` | `scheduler.timer.set`, `.fired`, `scheduler.wait.created`, `.completed` | D R | dur / replay | P-replay | Temporal timers; Restate `Sleep` (F4); Vercel `wait_*` (F13); Cloudflare `sleep` steps (F11) |
| 9 | Context and transcript | `context` | `context.message.appended`, `context.compaction.recorded` (boundary id, tokens before), `context.edit.recorded` (append-only replacement or omission) | R T E | dur / eval | P-transcript, P-replay, P-eval | pi `compaction` and `context_edit` (F17); Cloudflare compactions (F11); OpenHands condensation events (F10) |
| 10 | Artifacts and snapshots | `ledger` (artifact refs), `sandbox` (snapshots) | `ledger.artifact.stored` (hash, size, media type), `sandbox.snapshot.taken` | D R A E | dur / audit (blob retention separate) | P-replay, P-audit, P-eval | Temporal 2 MiB blob cap (F2); DBOS pointers for large outputs (F7); Langfuse `blob_storage_file_path` (F15) |
| 11 | Compute | `sandbox`, `egress` | `sandbox.exec.started`, `.completed` (exit, output ref), `egress.request.decided` | D A T | dur / audit; output deltas eph | P-audit, P-span, P-replay | Codex output truncation and transient begin/delta events (F19) |
| 12 | Coordination | `subagents`, `workflows` | `subagents.child.spawned` (child run id, attenuated budget), `.joined`; `workflows.node.started`/`.completed` | D T R E | dur / audit | P-replay, P-span, P-search | Temporal parent/root run ids (F3); DBOS `parent_workflow_id` (F6); Codex `parent_thread_id` (F18) |
| 13 | Hosted-participant facts | `hosting` | `hosting.handle.recorded` (foreign resume handle), `hosting.event.reported` (foreign event, `mediation = reported`) | T A R E | dur / audit | P-span, P-transcript, P-audit | Codex rollout as a foreign record that omits approvals (F18, F19); A3 F9 |
| 14 | Measurement | `evals`, `experiments` | `experiments.trial.started`/`.ended`, `evals.score.recorded` (or `not-scorable`), `evals.case.bound` | E A | dur / eval (appended by Measurement only) | P-eval, P-search | Langfuse `scores` and experiment columns (F15); A3 REQ-ARCH-116 |
| 15 | Ledger maintenance | `ledger` | `ledger.position.sealed` (filler for an abandoned pre-assigned position), `ledger.retention.applied`, `ledger.redaction.applied`, `ledger.projection.rebuilt` | A R | dur / audit | P-audit, P-replay | Vercel sealed-log `noop` (F13); Restate journal drop (F5); prior-program durable tier transitions (F23) |
| 16 | Stream deltas | owning part of the parent event | `model.call.delta`, `sandbox.exec.output_delta` | T (live only) | eph / none | P-live | Codex `ExecCommandOutputDelta` transient (F19); Cloudflare diagnostics stream (F12) |

### 5.3 Envelope fields

| Field | Req. | Meaning | Basis |
|---|---|---|---|
| `id` | yes | Unique event id | all systems |
| `runId` | yes | Owning run | all systems; A3 |
| `seq` | yes | Dense per-run position, allocated at commit, no holes from failed writes; the run's logical clock | F1, F4, F13 |
| `fence` | yes | Writer epoch or generation checked at append | F1, F4, F6, F11, F13, F23 |
| `kind` | yes | `<part>.<noun>.<verb>` | A3 REQ-ARCH-121 |
| `schemaVersion` | yes | Payload schema version of this kind; the run's stamped spec version is on `ledger.run.created` | F13, F10, F17 |
| `at` | yes | Wall-clock time at append (never used for replay ordering) | F13 (`noop` does not advance the deterministic clock) |
| `hlc` | no | Hybrid logical clock for cross-run ordering when runs on different writers interact | derivation (F23); unmeasured |
| `parentId` | yes | Branch-tree parent (previous event on the branch, or the fork point) | F10, F17, F8 |
| `causes[]` | no | Causal links, including cross-run (`runId`, `seq`) | F3, F6, F18 |
| `scope` | yes | `conversationId`, `turnId?`, `stepId?`, `effectId?`, `childRunId?` | A3 REQ-ARCH-108 |
| `correlationId` | for intents and completions | Matches a completion to its intent; unique with (`runId`, `kind`) for intent kinds | F4, F13 |
| `idempotencyKey` | for effect intents | Key the effect executor honours | F4, F5, F11, F13 |
| `disposition` | for effect kinds | `intended` / `decided` / `dispatched` / `settled` / `unknown` / `compensated` | F1, F4, F13; A3 effect lifecycle |
| `mediation` | yes | `mediated` / `reported` / `reconstructed` | A3 REQ-ARCH-106 |
| `producer` | yes | Part, component version, participant reference | F23; A3 |
| `durability` | yes (declared per kind) | `durable` / `ephemeral` | F19, F22, F23 |
| `retention` | yes (declared per kind) | `replay` / `audit` / `eval` / `debug` | F5, F22 |
| `labels` | no | Sensitivity and trust labels; redaction state (`clear` / `redacted` / `by-ref-encrypted`) | F10, F16 |
| `payload` or `ref` | yes | Inline payload under a declared cap, else a content-addressed artifact reference | F2, F7, F12, F19 |
| `resource`, `provenance`, `profile` | no (`unknown` when absent) | A3 cross-cutting attributes | A3 REQ-ARCH-107 |
| `correlate` | no | Denormalization keys for wide projections: principal, experiment, trial, case | F15, F16 |
| `telemetry` | no | Non-normative metrics computed at append (latencies) that projections may drop | F14 |

### F25 — A sixteen-family taxonomy covers durability, tracing, audit, replay and evals with one envelope, if durability and retention are declared per kind

**Claim:** The event kinds that the ten systems persist (or deliberately do not) fall into sixteen families that map onto A3 parts, and each of the five uses is served by at least three families and one projection, provided every kind declares its durability and retention class and effect kinds carry correlation, idempotency and disposition fields.
**Status:** UNVERIFIED (a design proposal assembled from verified prior art; not exercised)
**Evidence class:** derivation
**Evidence:** §5.2 rows cite the prior art per family. Coverage check by use: durability needs families 1, 3, 5, 6, 7, 8, 10, 11, 12 (all in P-replay); tracing needs 1, 2, 4, 5, 11, 12, 13 (P-span); audit needs 1, 3, 5, 6, 7, 10, 11, 15 (P-audit); replay and fork need 1–6, 8–10, 12, 15 (P-replay, P-transcript); evals need 1, 2, 4, 5, 7, 9, 14 (P-eval). Families 4 and 16 split model output into a durable completed record and an ephemeral delta stream, following F19 and F22.
**Retrieved:** derivation written 2026-10-21T17:50:07Z
**Counter-evidence:** Sixteen families may be too many for C0 (A3 F13, thesis T10); families 13–16 could start as C1. Model calls as effects (family 4 vs 5) is still A3 open question 5 and R3/R4's to settle; the taxonomy keeps them separate so either answer fits.
**Implication for the spec:** R2 starts from §5.2 and §5.3; unit T1 maps families 1, 2, 4, 5, 11, 12 to OTel GenAI spans; E5 reads P-eval; R3 owns family 5's lifecycle.
**Outline delta:** EXTENDS OL-030 and OL-046 with a concrete family list and projection map.

## 6. Inherited observation obligations

Five open rows in `observation-obligations.csv` name R1 with an earliest readout of "R1 start". Clones may not be moved, so each was re-read at its A2 pin (the "then-current pin" for this wave). Read window 2026-10-21T17:51:57Z–2026-10-21T17:53:56Z.

| Row | Question (abridged) | Readout at the A2 pin | Disposition |
|---|---|---|---|
| OBS-P8-004 | OpenHands Agent Server: how is `after_seq` assigned, does the lease generation fence event writes, does sub-agent spend roll up? | `after_seq` is a resume cursor over the durable event sequence; the lease generation does fence event writes (F26). Spend roll-up not read | Answered for R1's two questions; spend roll-up stays with P11 and T3 |
| OBS-P5-002 | Does LangGraph JS offer a delta channel, and has deepagentsjs adopted it since PIN-013? | Yes in `@langchain/langgraph` 1.5.1 at PIN-032; deepagentsjs at PIN-013 depends on `^1.4.10` and does not reference it (F27) | Answered; release status of 1.5.1 not checked (no registry fetch) |
| OBS-P7-002 | Has Vercel fixed the `CORRUPTED_EVENT_LOG` step-storm race; are serialized replays the default in any World? | The race-repro harness and its six scenarios are still in-repo (`AGENTS.md` L130–L180, docs at pin); the in-band fence exists in the local and Postgres Worlds but "the runtime does not send the fence yet" (F13) | Partially answered; stays open for R6 at the next pin |
| OBS-P7-001 | Do Cloudflare Tasks run on facets; has `AgentHarness` left `experimental/channels`? | Same pin as P7: `docs/agents/tasks.md` "Current limits" still says "no runs on routed sub-agents"; `experimental/channels/harness.ts` still present | Unchanged at this pin; stays open for H1 at the next pin |
| OBS-P3-002 | Has pi-durable left Experimental; do its storage paths implement atomic commit and `requestId` dedupe; has the crash-loop guard shipped? | README still says "**Experimental.**"; `requestId` handling appears in the memory, SQLite and JSONL stores (located by grep, not audited); `DEFAULT_RESTART_LIMIT = 5` in source | Partially answered; atomic-commit audit and the release check (`git show <tag>:…`, not permitted in this unit) deferred to R3 |

### F26 — The OpenHands Agent Server fences event writes with a lease generation and declares per-frame delivery classes (durable, delta, progress)

**Claim:** The Agent Server installs a write guard on the SDK event log that, under a lock, checks that the conversation lease is still held by this instance at the same generation before every write (raising `ConversationOwnershipLostError` otherwise), and its session socket protocol distinguishes durable frames (resumable through `after_seq`), droppable deltas and never-replayed progress frames, with a provisional 4 MiB frame cap.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `OpenHands/software-agent-sdk@0996c33916c2:openhands-agent-server/openhands/agent_server/conversation_lease.py#L101-L107`: the lease stores "a monotonically increasing generation, and an expiry timestamp so stale owners can be fenced off after a takeover".
- `OpenHands/software-agent-sdk@0996c33916c2:openhands-agent-server/openhands/agent_server/conversation_lease.py#L196-L201` and `OpenHands/software-agent-sdk@0996c33916c2:openhands-agent-server/openhands/agent_server/conversation_lease.py#L215-L231`: `guarded_write(generation)` holds the lock and asserts owner and generation, else `ConversationOwnershipLostError`.
- `OpenHands/software-agent-sdk@0996c33916c2:openhands-agent-server/openhands/agent_server/event_service.py#L478-L481` and `OpenHands/software-agent-sdk@0996c33916c2:openhands-agent-server/openhands/agent_server/event_service.py#L1337`: the guard is installed with `set_write_guard`, which the SDK applies around each event file write (`OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/conversation/event_store.py#L225-L232`).
- `OpenHands/software-agent-sdk@0996c33916c2:openhands-agent-server/openhands/agent_server/session_protocol.py#L10-L22`: "`Durable` survives a reconnect via `after_seq`"; "`Delta` may be dropped freely"; "Progress frames are never replayed".
- `OpenHands/software-agent-sdk@0996c33916c2:openhands-agent-server/openhands/agent_server/session_protocol.py#L32-L37`: `MAX_FRAME_BYTES` 4 MiB, marked "PROVISIONAL".
**Retrieved:** 2026-10-21T17:51:57Z–2026-10-21T17:53:56Z
**Counter-evidence:** The fence rests on a file lock and a lease file in the conversation directory; on shared storage without reliable locks (the SDK's own NFS caveat, F10) it is only as strong as the lock.
**Implication for the spec:** A lease generation checked inside the write path is the minimum acceptable fence even for file-backed stores, and the live stream should declare delivery classes that mirror the ledger's durability classes (F22).
**Outline delta:** EXTENDS OL-030 with a third public example of explicit durable-versus-droppable event classes (after Codex F19 and Cloudflare F12).

### F27 — LangGraph JS ships `DeltaChannel` at the pin, but deepagentsjs does not use it

**Claim:** At PIN-032 the JS package `@langchain/langgraph` (version 1.5.1 in `package.json`) exports `DeltaChannel`, while deepagentsjs at PIN-013 depends on `@langchain/langgraph ^1.4.10` and contains no reference to `DeltaChannel`.
**Status:** VERIFIED (code at pins; npm release of 1.5.1 not checked)
**Evidence class:** inspected-code; local-measurement
**Evidence:**
- `langchain-ai/langgraphjs@e0d15d6cab4a:libs/langgraph-core/package.json#L2-L3` (`@langchain/langgraph`, `1.5.1`) and `langchain-ai/langgraphjs@e0d15d6cab4a:libs/langgraph-core/src/channels/index.ts#L12` (`export { DeltaChannel }`).
- `langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/package.json#L49`: `"@langchain/langgraph": "^1.4.10"`.
- Local measurement: `grep -rn "DeltaChannel" --include=*.ts libs` in `~/heniochos-audits/langchain-ai__deepagentsjs` at `3f2460333e24` returned no matches.
**Retrieved:** 2026-10-21T17:51:57Z–2026-10-21T17:53:56Z
**Counter-evidence:** A caret range admits 1.5.x, so deepagentsjs could adopt `DeltaChannel` without a dependency change; the Python Deep Agents uses it by default per the LangChain blog (F9).
**Implication for the spec:** TypeScript adopters inherit full-snapshot checkpoint growth unless they opt in; Heniochos's ledger should not depend on a snapshot model in the first place (REQ-RUN-113).
**Outline delta:** CORRECTS FND-P5-005 ("DeltaChannel checkpointing is Python-only") for langgraphjs at PIN-032; CONFIRMS it for deepagentsjs at PIN-013.

## Question coverage

| # | Unit question or deliverable (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | How do Temporal, Restate, DBOS, LangGraph, OpenHands, Cloudflare, Vercel Workflow, Langfuse, pi and Codex record runs? | §2.1–§2.10 (F1–F19), §6 (F26, F27) | answered (persistence/events slice only, by design) |
| 2 | Which properties does each optimize (ordering, fencing, replay, query, volume), and what does that imply for landscape H1? | §2 "Optimizes" rows, §3, §4 (F20–F24) | answered |
| 3 | What candidate event taxonomy covers durability, tracing, audit, replay and evals? | §5 (F25) | answered (proposal; not exercised) |
| D | Survey note with a comparison table and a candidate taxonomy | §3, §5 | answered |
| A1 | Each system's model cites a source; limits quantified where published | §2 (every record row cites a finding; limits in F2, F5, F12, F14, F16; F9 for checkpoint growth) | answered; DBOS, LangGraph, OpenHands, pi and Codex publish no per-run ceiling found in the sources read |
| A2 | Counter-evidence to landscape H1 recorded with equal weight | §4.2 (six items), F21, F22, F24 counter-evidence | answered |
| OL-009 | Include durable execution | F20 (converged durable shape), REQ-RUN-100–103, 114 | answered (for R1's share; R2–R6 continue) |
| OL-030 | Landscape H1: one logical ledger serving durability, tracing, audit, replay and evals | F21, F22, F24; §5 | answered (verdict: mixed; projection reading supported) |
| OL-046 | Gap 7: one record of a run across durability, trace, eval and experiment | F24, F25; REQ-RUN-109–111 | answered (as one logical record with derived projections) |

## What I did not examine

- **Slices other than persistence/events** for all ten systems (loop, context, tools, permissions, extensions, observability beyond the run record, multi-agent, protocols): out of scope for this survey unit (§0). Several are covered by P3, P6, P7 and P8.
- **Temporal:** Cassandra persistence, multi-cluster replication and versioning, archival implementation, CHASM, TS SDK interceptors and OTel. Out of scope; engine adoption is R6's.
- **Restate:** Bifrost loglet sealing internals, partition-store snapshots, SDK-side journal-mismatch detection; no per-invocation journal-entry ceiling found in configuration and no limits page beyond the services configuration page. Deferred to R4 (replay) and R6 (adapter).
- **DBOS:** the retention sweep routine (not found in the TypeScript tree; UNVERIFIED, F7); Conductor. Deferred to R6.
- **LangGraph:** server-side run queueing (LangGraph Server or Platform, not in the libraries read), the SQLite, Redis and MongoDB savers, and the `get_delta_channel_history` saver implementations. Deferred to R4.
- **OpenHands:** Agent Server conversation store and webhooks beyond the lease and socket protocol; sub-agent spend roll-up (OBS-P8-004 third question). Deferred to P11 and T3.
- **Cloudflare:** the platform's single-instance and storage-durability guarantees (docs not re-read here; P7 read them); facets. Deferred to R6 and, for facets, unit H1 (OBS-P7-001).
- **Vercel Workflow:** the hosted Vercel World backend (closed, docs-only) and its sealed-log sequencer; whether the runtime will send the fence. Observation obligation OBS-R1-003 (proposed) with R6.
- **Langfuse:** `ee/` directories (licence boundary, not read), the ingestion worker paths (S3 upload, propagation micro-batch), the OTel endpoint's attribute mapping. Deferred to T1.
- **pi:** the `packages/durable` storage paths were located by grep only; atomic-commit audit and the release check of `DEFAULT_RESTART_LIMIT` (needs `git show <tag>:…`, which this unit may not run). Deferred to R3 (OBS-P3-002).
- **Codex:** the `ItemCompleted` persistence filter, rollout compression and the state-DB backfill. Deferred to unit H1 (participant ABI) and P6.
- **Measurements:** ledger append latency and bytes per event, projection lag and field loss, snapshot cadence versus resume time. Observation obligations OBS-R1-001, OBS-R1-002, OBS-R1-004 (proposed).
- **Registry and release checks:** npm release status of `@langchain/langgraph` 1.5.1, and shipped-versus-unreleased status of every cited line (all citations are at the A2 default-branch pins). Deferred to R6 for adopted engines.
- **Temporal Cloud and Restate Cloud** published limits (only open-source defaults and docs read). Deferred to R6.
- **Mastra evented persistence:** outside this brief's system list; P1r1 (FND-P1r1-001) covers it.

## Open questions

1. **HarnessHarness locator.** The coordinator asked for a local-only `prior-program` source row for `crates/hh-ledger`. The A1 superseding rows SRC-L0-003 to SRC-L0-005 describe HarnessHarness as public at `SteveVitali/HarnessHarness@7dbf63c`. If that holds for `crates/hh-ledger`, the row could cite the public locator. Resolver: **coordinator** (register hygiene; no operator ruling needed).
2. **Model calls as effects** (A3 open question 5). Families 4 and 5 are kept separate so either answer fits. Resolvers: **R3, R4**.
3. **Per-event hash chaining for tamper evidence.** It is a prior-program idea with no public counterpart among the ten systems (F23). Resolver: **R2**.
4. **C0 size of the taxonomy.** Can families 13–16 start at C1? Resolvers: **R2, X4**.
5. **Default per-run ceilings.** What event-count and inline-byte budgets should be the defaults (REQ-RUN-107), measured on agent runs rather than borrowed from Temporal or Vercel? Resolvers: **R2, T3** (OBS-R1-001).
6. **Retention classes versus deletion.** How do per-family retention classes interact with erasure requests when a run is partly expired (F22)? Resolver: **R2**, with any policy default escalated by X3 if it needs an operator choice.
7. **Langfuse body limit.** Which limit (4.5 MB in code, 5 MB on the Cloud page) binds a Heniochos OTel export to Langfuse Cloud? Resolver: **T1**.

No operator ruling is required. No new §Q row is proposed.

## Spec requirements emitted

- REQ-RUN-100 — The ledger assigns every durable event a dense, gap-free per-run position at commit, and a failed append allocates no position. · fixture-verified · C0 · F1, F4, F13, F20
- REQ-RUN-101 — Every append carries a writer fence (epoch or generation) that is checked atomically with position allocation. An append from a superseded writer is refused with a typed error and writes nothing. The fence is on by default. · fixture-verified · C0 · F1, F4, F6, F13, F20, F23, F26
- REQ-RUN-102 — An effect is dispatched only after its intent event (with idempotency key and correlation id) is durable, and its outcome is recorded as a separate event. On resume, an effect with a durable outcome is never re-dispatched. An effect with an intent but no outcome is surfaced as `unknown` to the effect policy rather than silently re-run. · fixture-verified · C0 · F1, F4, F6, F20
- REQ-RUN-103 — Intent kinds (effects, timers, waits, child spawns, attribute changes) are unique per (run, correlation id, kind), so concurrent or replayed appends of the same intent collapse to one event. · fixture-verified · C0 · F4, F13
- REQ-RUN-104 — Every event carries a per-kind schema version, and every run records the spec version it was created under on `ledger.run.created`. Readers decode every older version permanently, and stored events are never migrated in place. A reader that meets a newer version refuses with a typed error. · fixture-verified · C0 · F10, F13, F17
- REQ-RUN-105 — Committed ledger events are immutable. Corrections, redactions and context edits are new events that reference their target. · engineered · C0 · F16, F17, F21
- REQ-RUN-106 — Every event kind declares a durability class (`durable` or `ephemeral`) and a retention class (`replay`, `audit`, `eval` or `debug`) in the kind registry. Authority decisions, approvals and effect outcomes are `durable` with at least `audit` retention. · engineered · C0 · F5, F19, F22, F23, F26
- REQ-RUN-107 — Each run has declared event-count and inline-byte budgets with warn and hard thresholds. At the hard threshold the run either rolls over to a successor run linked by `ledger.run.continued` or ends with a typed outcome; it never silently truncates. · fixture-verified · C1 · F2, F14
- REQ-RUN-108 — Payloads above a declared inline cap are stored as content-addressed artifacts and referenced by hash. Any truncation for persistence is recorded with the original size and hash. · fixture-verified · C0 · F2, F7, F12, F19
- REQ-RUN-109 — The span, search, audit and eval projections are rebuilt from the ledger through a durable cursor or outbox, idempotent under redelivery and reordering. Participants and parts never write to a projection directly. · fixture-verified · C0 for replay-state, transcript and span projections; C1 for the others · F3, F15, F21, F24
- REQ-RUN-110 — Each projection declares its schema, its maximum lag and the envelope fields it drops. A dropped field reads as `unknown`, never as zero or false. · engineered · C1 · F21, F23
- REQ-RUN-111 — The envelope carries scope ids (conversation, turn, step, effect, child run) and optional correlation attributes (principal, experiment, trial, case). These are enough for a wide-row projection to answer per-user, per-conversation and per-experiment queries without joins. · engineered · C0 · F15, F16, F25
- REQ-RUN-112 — A fork creates a new run whose first event records the source run and the exclusive source position, and the source run is never modified. Branches within a run use `parentId`. · fixture-verified · C0 · F1, F4, F6, F8, F10, F17, F18
- REQ-RUN-113 — Snapshots and checkpoints are projections written at a declared cadence and are never the source of truth. Pruning or retention never removes an event that a retained snapshot or projection still depends on, and every removal is first recorded as `ledger.retention.applied`. · fixture-verified · C1 · F9, F13, F22, F27
- REQ-RUN-114 — On replay, each recorded intent's kind and name must match the next intent the code produces. A mismatch stops the run with a typed nondeterminism error. · fixture-verified · C0 · F1, F6
- REQ-RUN-115 — R2 adopts the §5 families, projections and envelope fields as its starting taxonomy and records each deviation with a reason. · engineered · C0 · F25

## Proposed register entries

**sources.csv**
```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-R1-001,https://docs.temporal.io/workflow-execution/limits,Workflow Execution limits,Temporal,2026-10-21T17:25:34Z,undated page (fetched as .md),official-docs,Open-source defaults; Temporal Cloud limits not read; code at PIN-052 outranks it and agrees
SRC-R1-002,https://docs.temporal.io/workflow-execution/continue-as-new,Continue-As-New,Temporal,2026-10-21T17:25:38Z,undated page (fetched as .md),official-docs,Concept page only; SDK-specific pages not read
SRC-R1-003,https://docs.restate.dev/services/configuration,Service Configuration (retention and timeouts),Restate,2026-10-21T17:29:01Z,undated page,official-docs,Retention and timeout sections read; no journal-length limit stated
SRC-R1-004,https://docs.dbos.dev/architecture,DBOS Architecture,DBOS,2026-10-21T17:31:54Z,undated page,official-docs,">40K workflows or steps per second is a vendor benchmark, not reproduced"
SRC-R1-005,https://www.langchain.com/blog/delta-channels-evolving-agent-runtime,Delta Channels: Evolving our Runtime for Long-Running Agents,LangChain (Sydney Runkle),2026-10-21T17:33:23Z,dated 2026-05-12,vendor-claim,Vendor measurement (5.3 GB to 129 MB at 200 turns); not reproduced
SRC-R1-006,https://docs.langchain.com/oss/python/langgraph/checkpointers,Checkpointers,LangChain,2026-10-21T17:33:23Z,undated page,official-docs,Durability modes and DeltaChannel sections read
SRC-R1-007,https://developers.cloudflare.com/durable-objects/platform/limits/,Durable Objects limits,Cloudflare,2026-10-21T17:37:13Z,undated page (fetched as index.md),official-docs,SQLite and key-value backend tables read; pricing page not read
SRC-R1-008,https://vercel.com/docs/workflows/pricing,Workflow Pricing and Limits,Vercel,2026-10-21T17:39:24Z,last updated 2026-09-16,official-docs,Hosted Vercel World only; local and Postgres Worlds publish no limits
SRC-R1-009,https://langfuse.com/blog/2026-03-10-simplify-langfuse-for-scale,Simplifying Langfuse for Scale,Langfuse,2026-10-21T17:40:31Z,blog slug dated 2026-03-10,vendor-claim,Vendor account of its own migration; cost figures not reproduced
SRC-R1-010,https://langfuse.com/faq/all/api-limits,What are the limits to the Langfuse API?,Langfuse,2026-10-21T17:42:04Z,undated page,official-docs,Cloud limits; code at PIN-057 sets 4.5 MB on the ingestion endpoint
SRC-R1-011,local-only-docs/HarnessHarness/crates/hh-ledger,HarnessHarness run-ledger crate (event envelope; durability classes; export lowerings; retention tiers),Operator prior program (local-only),2026-10-21T17:24:06Z,HarnessHarness@7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec,prior-program,Not visible to collaborators; re-derive load-bearing claims publicly
```

**findings.csv**
```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-R1-001,R1,major,"Landscape H1 holds in its projection form only: all seven runtime systems keep trace and search physically separate from their durable record; T1 should read 'one logical, immutable, fenced ledger; several derived physical projections'",open,"F21, F24; counter-evidence recorded with equal weight in §4.2",R2; T1; X3; landscape §5.5 addendum,docs/research/R1_ledger_prior_art.md
FND-R1-002,R1,minor,"Landscape §3.2 gap-7 counter-evidence 'DeltaChannel claims up to 100x' is not supported by the sources read: the published figure is 41x at 200 turns (asymptotically about Kx)",open,F9 (code mechanism plus vendor measurement),landscape §3.2 addendum,docs/research/R1_ledger_prior_art.md
FND-R1-003,R1,major,"A single ledger needs a declared durability class (durable or ephemeral) and retention class per event kind; journals expire after run close while audit and eval records must persist, and harnesses already drop deltas and approvals as transient",open,"F5, F19, F22, F26",R2; R3; T1,docs/research/R1_ledger_prior_art.md
FND-R1-004,R1,major,"Durable-execution prior art converges on a per-run dense position, a writer fence checked at append, intent-before-dispatch plus outcome-after records with idempotency or correlation keys, and a version marker read by replay",open,"F1, F4, F6, F13, F20",R2; R3; R4,docs/research/R1_ledger_prior_art.md
FND-R1-005,R1,minor,"Vercel Workflow's in-band writer fence is implemented in the local and Postgres Worlds but the runtime does not send it at PIN-022; the CORRUPTED_EVENT_LOG race harness is still in-repo",open,"F13; OBS-P7-002 partial readout",R6,docs/research/R1_ledger_prior_art.md
FND-R1-006,R1,minor,"Codex persists turn markers, token counts and completed items but treats approval requests, permission requests, command begins, deltas and errors as transient; a hosted Codex participant's own record cannot serve as an audit of approvals",open,F19,H1; H3; R2,docs/research/R1_ledger_prior_art.md
FND-R1-007,R1,minor,"FND-P5-005 ('DeltaChannel checkpointing is Python-only') is corrected for langgraphjs: @langchain/langgraph 1.5.1 at PIN-032 exports DeltaChannel; deepagentsjs at PIN-013 does not use it",open,F27; OBS-P5-002 readout,coordinator (FND-P5-005 annotation),docs/research/R1_ledger_prior_art.md
FND-R1-008,R1,info,"OBS-P8-004 readout: the OpenHands Agent Server fences event writes with a lease generation checked under a lock, and after_seq is a resume cursor over durable frames; sub-agent spend roll-up not read",open,F26,coordinator (OBS-P8-004 status); P11; T3,docs/research/R1_ledger_prior_art.md
FND-R1-009,R1,info,"LangGraph in-repo docs contradict code: the Python Checkpoint docstring says format v 'Currently 1' while the code writes LATEST_VERSION = 4",open,F8 (CONTRADICTED; code wins),R4 (docs-vs-code conformance),docs/research/R1_ledger_prior_art.md
FND-R1-010,R1,info,"Langfuse ingestion body limit differs between code (4.5 MB on /api/public/ingestion) and Cloud docs (5 MB per request)",open,F16,T1,docs/research/R1_ledger_prior_art.md
FND-R1-011,R1,minor,"Restate server is BSL 1.1 at PIN-054 (Additional Use Grant forbids a Public Restate Platform Service; Apache-2.0 after 4 years); the spec copies nothing from it",open,§2.2.1,R6,docs/research/R1_ledger_prior_art.md
FND-R1-012,R1,minor,"Two mature engines cap each run (Temporal 51,200 events or 50 MiB; Vercel World 25,000 events or 2 GB) and push long work into linked successor runs; Heniochos needs declared per-run budgets and an explicit rollover event",open,"F2, F14",R2; T3,docs/research/R1_ledger_prior_art.md
FND-R1-013,R1,info,"Candidate event taxonomy: sixteen families owned by A3 parts, seven projections and a 23-field envelope, proposed as R2's starting point",open,F25 (UNVERIFIED design proposal),R2; T1; E5,docs/research/R1_ledger_prior_art.md
```

**observation-obligations.csv**
```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-R1-001,"What append latency (p50 and p99) and bytes per event does the full §5.3 envelope cost versus a minimal envelope, on embedded SQLite and on Postgres, for a 200-step coding run with realistic payload sizes and artifact offload?",R2,R2 spike,"measured-spike sheet (N >= 5 per condition, warm-up discarded) under docs/research/R2_artifacts/",X3 thesis T1 verdict; REQ-RUN-107 defaults,R2 note,open
OBS-R1-002,"What lag and field loss does the ledger to OTel GenAI span projection show, and does any required GenAI attribute lack a ledger source?",T1,T1,"projection from a fixture run with a declared drop list; lag measured over N >= 5 runs",X3 thesis T1 verdict; REQ-RUN-109 and REQ-RUN-110,T1 note,open
OBS-R1-003,"Does the Vercel Workflow runtime send the in-band fence (expectedSeqInBand) at a later pin, and does the hosted Vercel World enforce it?",R6,R6 start,"code read of packages/world/src/interfaces.ts and packages/core at the then-current vercel/workflow pin; Vercel World docs",R6 engine-adapter decision,R6 note,open
OBS-R1-004,"For long runs, which snapshot cadence keeps resume time under a stated target while keeping projection storage linear in run length on the Heniochos ledger?",R4,R4 spike,"measured-spike sheet comparing full replay against snapshot cadences K in {10, 50, 1000} on a fixture run of at least 500 steps",REQ-RUN-113 cadence default,R4 note,open
```

Proposed status changes for inherited rows (coordinator applies; listed here, not as CSV, because the rows already exist): OBS-P8-004 → answered for the after_seq and fencing questions (F26), spend roll-up still open with P11. OBS-P5-002 → answered (F27). OBS-P7-002 → partial readout (F13), still open with R6. OBS-P7-001 → unchanged at the A2 pin, still open with H1. OBS-P3-002 → partial readout (§6), still open with R3.

**resource-log.csv**
```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
R1,elapsed_minutes,33,,actual,"R1 worker wall clock from brief read 2026-10-21T17:23:03Z to closing sections written 2026-10-21T17:56:32Z per docs/planning/work/R1/progress.md; system reads 17:24:38Z-17:47:43Z (Temporal 3, Restate 3, DBOS 2, LangGraph 2, OpenHands 1, Cloudflare 2, Vercel Workflow 2, Langfuse 3, pi 1, Codex 2 minutes; 89 file reads); inherited obligations 17:51:57Z-17:53:56Z; static reading only, 10 read-only helper search passes, 10 web fetches and 4 web searches, no builds or runs",2026-10-21T17:56:32Z
R1,inference_usd,,USD,not-measured,"R1 worker session and its read-only search helpers; no paid API calls; host inference not metered; blank is unknown never zero",2026-10-21T17:56:32Z
```
