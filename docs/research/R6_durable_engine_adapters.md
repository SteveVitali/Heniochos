# R6 — Durable-engine adapter evaluation

**Stream:** R · **Kind:** research
**Researched:** 2026-10-26
**Author:** R6 worker (wave 3, `synthesize-spec mode=run`, fresh context)
**Ledger rows covered:** R6
**Allocated REQ range:** REQ-RUN-500 … REQ-RUN-599
**Pins:**
- Manifest pins (shared partial clones under `~/heniochos-audits/`, each verified clean and detached at its pin before reading):
  - `temporalio/temporal@4fa3ed47e7d021f43bc68c608eb3ec0bf64f48b9` (A2 PIN-052; clone `temporalio__temporal`)
  - `temporalio/sdk-typescript@dd05c44628df69585cca1f055135e6e4bf18b247` (A2 PIN-053; clone `temporalio__sdk-typescript`; release tag `v1.24.0` compared with `git show`)
  - `dbos-inc/dbos-transact-ts@69e4805fd8c8f246e6476e11e49e294056d07498` (A2 PIN-056; clone `dbos-inc__dbos-transact-ts`; tag `v5.3` compared)
  - `restatedev/restate@989a0ee25b1ccb82b608739190c200c751ccb9fc` (A2 PIN-054; clone `restatedev__restate`; forge licence NOASSERTION, boundary in F8)
  - `restatedev/sdk-typescript@b1080a11984b35419e0e825a0e82bc17c656a22d` (A2 PIN-055; clone `restatedev__sdk-typescript`; tag `v1.17.4` compared)
  - `vercel/workflow@d9bcbf62d39a61eac070ca67111b90c425e04d05` (A2 PIN-022; clone `vercel__workflow`)
  - `cloudflare/agents@fc7f59fb00e7ae0045086b094b94a22abc760206` (A2 PIN-020; clone `cloudflare__agents`)
  - `mastra-ai/mastra@bb9afad45846a9c128af08aa01f712619f44359f` (A2 PIN-001; clone `mastra-ai__mastra`; P1r1 follow-ups only, F28)
- New pins (proposed sources rows):
  - `inngest/inngest@3624c37d5285805d2a95efd0715e8913d5f81ae8` (SRC-R6-001; new partial clone `inngest__inngest`, not checked out; files read with `git show`)
  - `inngest/inngest-js@4c4e4e432efc8daa70d3411d8b4226dc9ddf2bf4` (SRC-R6-002; new partial clone `inngest__inngest-js`, detached at the pin)
  - `vercel/workflow@9d0f748a1cccf67b275ad5b902123d6ca714c2c9` (SRC-R6-003; objects fetched into the shared clone with `--filter=blob:none`; HEAD left at PIN-022)
- Package metadata (registry document only, nothing downloaded): `@dbos-inc/dbos-enterprise@5.3.0`, `dist.shasum` `540fa24767fe0e4736ba3f08337058aafa1f45fb` (SRC-R6-009).
- Web pages: fifteen official pages, each with its single-point stamp in the finding that cites it (SRC-R6-004 … SRC-R6-018).
- No standards pins are relied on.
**Confidence overall:** medium-high. Licence boundaries and the delivery, fencing, versioning and encryption mechanisms rest on licence files and code at the pins (closed parts: official docs only). The adapter contract is a derivation from those facts and from accepted designs, and it has not been built or run under any engine, so its costs and its conformance are unmeasured (OBS-R6-002). Three licence texts inside dependencies were not read (OBS-R6-003).

## 0. Scope, method and how to read this

- **Unit.** R6 evaluates six durable-execution engines as Heniochos adapter targets and designs the adapter contract. The engines are Temporal, DBOS Transact, Restate, Inngest, Vercel Workflow, and Cloudflare Workflows with the Agents SDK.
  - Brief question 1 (licence, embedding, effect-semantics mapping, operational burden) is answered per engine in §2 and side by side in §3.
  - Brief question 2 (does Q-8 hold, and which adapters go in which tier) is answered in §4.
  - The design of the `engine-adapters` part is §5. Routed findings, obligations and routed questions are §6–§8.
- **Method.** Static reading only: nothing was built, installed or run, and no account or paid call was used.
  - **One read-only pass per engine, in sequence.** This session has no general subagents, only a sequential search helper. Temporal, DBOS, Restate and Inngest each got one search-helper pass, carrying the standing rules: read-only, compact locators, no git history commands. The DBOS and Restate passes returned nothing, so their locators came from direct greps. Vercel Workflow and Cloudflare were read directly, because P7 and R1 had mapped both trees. Every cited line was read directly in this session.
  - **Writing order.** Each engine's section was written to disk and logged in `docs/planning/work/R6/progress.md` before the next started. Per-engine minutes come from those heartbeats.
  - **Licence files.** Licence claims cite the licence files at the pin, not forge metadata.
  - **New pins.** Inngest's two repositories were not in the manifest: their HEADs were taken with `git ls-remote` and cloned partially. The server clone was left unchecked-out to spare disk, because its tree carries `vendor/` and `ui/`.
  - **Vercel's later HEAD.** It was fetched as objects for the two obligations and read with `git show`. A blob comparison (`git rev-parse <sha>:<path>`) showed that the files cited at PIN-022 are unchanged there.
- **Docs-only parts.** Cloudflare Workflows' engine, the hosted Vercel World backend, DBOS Conductor, and Temporal Cloud and Restate Cloud are closed or hosted (CONVENTIONS §8.6). Only their official docs and open-source clients were read, and nothing was inferred beyond them.
- **Box use (Q-33).** No engine pass approached the 30-minute orientation box or the 5-hour project box; the actual minutes are in each dossier header. This is a survey and design unit, not a nine-slice audit. Per engine, only what the brief asks was read (licence, embedding, effect semantics, operations), and the other slices are out of scope rather than `n/a`.
- **Read windows (Q-30).** Pinned reads carry heartbeat-bounded windows; web fetches carry single-point stamps.
- **Precedence.** Tests > implementation > in-repo docs > website docs (CONVENTIONS §8.2). One disagreement is recorded as CONTRADICTED: the Agents SDK's Workflows limits against Cloudflare's limits page (F20).
- **Accepted notes read at anchors.** R1 (F1–F7, F11–F14, F20, §2.2.1, §6, "What I did not examine"); R3 (F1–F10, §3.1–§3.6, §4, §5, open questions); P7 (F1–F2, F14, F24–F32, §5.1, §6–§8, open questions); R2 (§3.1–§3.5, §5, §7); R4 (F1, §3.3–§3.4, §5.2–§5.5, "What I did not examine", open questions); S4 (§5); U1 (§3.3–§3.4, §5.9, §7.2, `packages.csv`); K1 (§5.1–§5.2); P1r1 (header, F6, §6, closing sections); P5 (F5); P12 (§6 durable-execution row, §7.1, for FND-P7-010); H1 (F17–F18 headings, for FND-P7-010). Program files: the brief, AGENTS.md, CONVENTIONS.md in full; meta-plan §5 and §8; DECISIONS (Q-1 to Q-15 table, Q-20, Q-34, Q-35, Q-46, Q-47, Q-48); OUTLINE_TRACE rows OL-009, OL-025, OL-088, OL-110.
- **Confidentiality.** No proprietary prior-project material was read or used; `local-only-docs/` was used only by the sweeps. Every lesson rests on the public sources cited or on the written derivations (F22–F27).

## 1. Summary

1. **Licences (brief question 1; §3.1).**
   - MIT or Apache-2.0 end to end in the licence files read: Temporal (MIT, F1), Vercel Workflow (Apache-2.0, F16), and DBOS's library (MIT).
   - Non-OSI parts:
     - DBOS's operations plane: Conductor, under the "DBOS Conductor Software License", and proprietary when self-hosted (F5).
     - Restate's server: BSL 1.1, with a grant that permits self-hosted production use and forbids a public Restate platform service (F8).
     - Inngest's server: SSPL 1.0 with a delayed Apache-2.0 grant (F12).
     - Cloudflare Workflows: hosted, with no source (F20).
   - Every engine's SDK is OSI-licensed: MIT for Temporal, DBOS, Restate and the Agents SDK; Apache-2.0 for Inngest and Vercel.
2. **Embedding and operations (§3.1, F24).**
   - Temporal: a multi-service server plus an in-process worker with a native Rust addon (F2).
   - DBOS: a library over Postgres (F6).
   - Restate and Inngest: one-binary servers that call the application (F9, F13).
   - Vercel Workflow: a library and a World behind a compiler transform (F17).
   - Cloudflare: hosted only (F20).
   - None fits the local-first C0 tier. On the self-host server tier, DBOS adds the least and Temporal the most.
3. **Effect semantics (§3.2, F26, F27).**
   - Every engine re-runs an interrupted step, so none gives at-most-once delivery by itself.
   - Three have no pre-dispatch record the application can see (DBOS, Inngest, Cloudflare per its docs).
   - One does not send the fence it implements (Vercel, F18).
   - Compute fencing is cooperative at best.
   - Version pinning ranges from immutable deployments (Restate) to none (Inngest).
   - Encryption ranges from per-run keys (hosted Vercel only) to a static key (Inngest).
   - The mapping that works for all six: the `EffectGate` inside the engine step, with effect outcomes as values, so that engine re-runs re-enter Heniochos's recovery (F26), plus the run lease per engine step (F27).
4. **Q-8 verdict (brief question 2; §4, F25).** **Confirmed and sharpened.**
   - Heniochos keeps its own durable semantics on the ledger.
   - An adapter makes an engine a *driver* that invokes, retries, wakes and places Heniochos work, and the engine never holds content, authority or the record (F22).
   - **Tiers:** none at C0–C1. At C2, the SPI and kit plus Temporal and DBOS. At C3, Vercel Workflow, Restate, Inngest and the effects mode. At C4, Cloudflare as a deployment target.
5. **Design (§5).**
   - The driver mode: one engine workflow per run calling `advance` and returning `wait`, `continue`, `dispatch`, `terminal`, `held` or `refused`.
   - An optional effects mode (one engine step per dispatch wave).
   - `EngineCapabilities` and identifiers-only payload schemas.
   - Two new kinds (`engine.binding.bound`, `.released`).
   - Eleven acceptance criteria, including R3's crash matrix under each engine and a canary scan of engine storage.
6. **Routed findings and obligations (§6, §7).**
   - All five routed findings are resolved for R6's part: two close as `accept`, two stay open for O1 or for A1's unconfirmed coverage, and one is deferred to R5 for its scheduler part.
   - OBS-P7-002 and OBS-R1-003 are satisfied at `vercel/workflow@9d0f748a1ccc`: there is no fix in evidence, no default serialisation, and no fence sent.
   - Three new obligations: X5, L7 and L3.
7. **Outputs.**
   - Findings F1–F28.
   - REQ-RUN-500 … REQ-RUN-521 (22 ids).
   - Open questions: 9. **No operator ruling is required**; Q-8's confirmation goes to G2 (Q-22) through X3.

## 2. Engine dossiers

Each dossier gives a header table (pins, licence boundary, embedding model, release against pin, read window and minutes), a table mapping Heniochos's rules onto the engine, and the findings that carry both. In the mapping tables, "Fit" grades how directly the engine carries the rule; "Adapter obligation" is what the design in §5 must add.

### 2.1 Temporal

| Field | Value |
|---|---|
| Repos and pins | `temporalio/temporal@4fa3ed47e7d0` (A2 PIN-052, server) and `temporalio/sdk-typescript@dd05c44628df` (A2 PIN-053, TypeScript SDK); clones in `~/heniochos-audits/`, HEAD at the pins |
| Licence boundary | MIT for both repositories, read from the licence files at the pins (F1). The worker's Rust core is a git submodule (`temporalio/sdk-rust` at commit `212e81500665`) that the partial clone does not check out, so its licence file was not read |
| Embedding model | **Server plus in-process worker.** A Temporal Service (Go; frontend, history, matching and worker services) with a SQL or Cassandra store; the application runs a long-lived worker process that polls task queues. The worker loads a native Rust addon; the client is plain JavaScript over gRPC (F2) |
| Latest release vs pin | Server pin is on `main` after `v1.32.1`; SDK pin is on `main` after `v1.24.0`. The SDK constructs cited below are present at tag `v1.24.0` (checked with `git show v1.24.0:<path>`); server lines are cited at the pin only |
| Built or run | No. Static reading and two documentation fetches |
| Read window · reads · minutes | 2026-10-26T05:43:09Z–05:45:48Z · 21 file reads or targeted greps, one read-only search pass (SDK) · 4 minutes (05:43:09Z–05:47:03Z, reading and writing the section) |

**Mapping of Heniochos semantics onto Temporal.** "D" is the driver mode and "E" the effects mode of the adapter contract (§5.1).

| Heniochos rule | Temporal mechanism | Fit | Adapter obligation |
|---|---|---|---|
| A run, one writer (R2 §3.3, R3 §5) | One workflow execution per `workflowId`; history appends fenced by the shard `range_id` (R1 F1) | good | `workflowId` = Heniochos `runId`; the ledger lease is still taken by the step that writes (F27) |
| Intent before dispatch (R3 CG-1, CG-2) | `ActivityTaskScheduled` in history plus a transfer task (R1 F1); a *started* record when a worker polls the task, kept transient in mutable state for activities with a retry policy (F3) | good | Heniochos's intent and marker are written to the ledger inside the activity; Temporal's records corroborate but never replace them |
| `pure` | Workflow code or inside a step | n/a | nothing |
| `observe`, `idempotent` (at-least-once, effectively once) | Activities retry by default (`maximumAttempts` unlimited) | good | E: pass the ledger-derived key as an argument; Temporal hands activities no idempotency key, only `activityId` and `attempt` (F3) |
| `compensable`, `irreversible` (at-most-once) | `maximumAttempts: 1` is available; a timeout reports `SCHEDULE_TO_START` (never delivered) or `START_TO_CLOSE` / `HEARTBEAT` (delivered) (F3) | good | E: the gate inside the activity turns any re-entry into Heniochos recovery (probe, compensate or `unknown`); a budget of 1 is defence in depth (F26) |
| Leases, compute fencing (R3 §5.2, §5.5) | Heartbeats; cancellation reaches only heartbeating activities, with reason `TIMED_OUT` or `NOT_FOUND` (F3) | partial | the activity's heartbeat timer also renews the run lease; `cancellationSignal` feeds `DispatchPermit.signal`; an activity cut off from the server never learns, so recovery waits for the recorded deadline (R3 §5.5) |
| Replay and versioning (R4 §3.4, §5.2) | Deterministic replay in a `node:vm` context with `Date`, timers and `Math.random` replaced; `patched()` / `deprecatePatch()`; worker deployments `PINNED` or `AUTO_UPGRADE` (F2, F4) | good | D: the workflow function is a small adapter-owned loop, so Temporal versioning covers only the adapter; Heniochos's own code check (R4 §3.4) governs the kernel |
| Payload encryption (Q-48, S4 §5) | `PayloadCodec` on client and worker; failure messages and stack traces are plain unless `encodeCommonAttributes` is set (F4) | partial | no captured content in any payload; failures carry typed codes and ledger references only (§5.8) |
| Timers, signals (R5, S3 approvals) | Durable timers (`sleep`), signals and updates | good | D: a signal is a wake-up naming `(runId, seq)`, never the fact itself |

### F1 — Temporal's server and TypeScript SDK are MIT at their pins, with no source-available boundary in the files read

**Claim:** Both repositories carry an MIT licence file at the pin (server: Temporal Technologies 2025 and Uber Technologies 2020; SDK: Temporal Technologies 2021–2025), and the SDK's native bridge package also declares MIT; no non-OSI boundary appeared in the licence files found at depth four.
**Status:** VERIFIED (the Rust core submodule's licence is UNVERIFIED: not checked out)
**Evidence class:** inspected-code
**Evidence:**
- `temporalio/temporal@4fa3ed47e7d0:LICENSE#L1-L22`: "The MIT License", copyright Temporal Technologies Inc. (2025) and Uber Technologies, Inc. (2020).
- `temporalio/sdk-typescript@dd05c44628df:LICENSE#L1-L21`: "The MIT License", copyright Temporal Technologies Inc. 2021–2025.
- `temporalio/sdk-typescript@dd05c44628df:packages/core-bridge/package.json#L22-L22` (`"license": "MIT"`) and `temporalio/sdk-typescript@dd05c44628df:packages/core-bridge/Cargo.toml#L38-L46` (the bridge builds `temporalio-sdk-core`, `temporalio-client` and `temporalio-common` from `./sdk-core`, a submodule of `temporalio/sdk-rust` per `.gitmodules`).
- Local measurement: `find temporalio__temporal temporalio__sdk-typescript -maxdepth 4 -iname 'LICENSE*' -o -iname 'COPYING*' -o -iname 'NOTICE*'` found only MIT files (the two roots, `schema/sqlite/LICENSE`, `temporaltest/LICENSE`, `common/testing/protoassert/LICENSE`, `packages/create-project/LICENSE.md`); `schema/sqlite/LICENSE` adds a Datadog 2021 copyright line.
**Retrieved:** 2026-10-26T05:43:09Z–05:45:48Z
**Counter-evidence:** The licence of the Rust core that the published `@temporalio/core-bridge` binary contains was not read at its submodule commit; the A2 manifest reports MIT for both repositories, which is forge metadata, not a licence-file read. Temporal Cloud's terms are a separate commercial agreement and were not read (not needed for self-hosting).
**Implication for the spec:** A Temporal adapter satellite can depend on the SDK under MIT (compatible with an Apache-2.0 Heniochos, Q-11) and may copy with attribution; L3 must still read the `sdk-rust` licence at the commit the published bridge was built from before admitting the dependency (open question 3).
**Outline delta:** CONFIRMS OL-110 (adapt engines; the most widely used engine is permissively licensed end to end in the files read).

### F2 — Temporal embeds as a server plus a long-lived worker process whose workflow code runs in a deterministic `node:vm` sandbox, and the worker needs a native Rust addon

**Claim:** A Temporal deployment is a Temporal Service (four Go services) with its own database, which the docs say must be secured like a database and not exposed to the Internet. Application code runs in a worker process that loads `@temporalio/core-bridge`, a Neon (N-API 6) addon shipped as prebuilt `index.node` files for five targets. Workflow code runs inside a `vm` context where `Date`, `Date.now`, `setTimeout` and `Math.random` are replaced by deterministic versions, and `WeakRef` and `FinalizationRegistry` throw.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:**
- `temporalio/sdk-typescript@dd05c44628df:packages/core-bridge/Cargo.toml#L22-L30` (`neon` with `napi-6`); `temporalio/sdk-typescript@dd05c44628df:packages/core-bridge/common.js#L11-L20` (tested targets: x86_64 and aarch64 macOS, x86_64 and aarch64 Linux GNU, two Windows x86_64 ABIs) and `temporalio/sdk-typescript@dd05c44628df:packages/core-bridge/common.js#L44-L51` (loads `releases/<target>/index.node`, else `PrebuildError`); `temporalio/sdk-typescript@dd05c44628df:packages/worker/package.json#L24-L24` (the worker depends on the bridge). The client does not: `temporalio/sdk-typescript@dd05c44628df:packages/client/package.json#L17-L24`.
- `temporalio/sdk-typescript@dd05c44628df:packages/worker/src/workflow/reusable-vm.ts#L137-L147` (`vm.createContext` and scripts run with an isolate execution timeout); `temporalio/sdk-typescript@dd05c44628df:packages/workflow/src/global-overrides.ts#L18-L44` (`WeakRef` and `FinalizationRegistry` throw `DeterminismViolationError`; `Date` and `Date.now` return the activator's time); `temporalio/sdk-typescript@dd05c44628df:packages/workflow/src/global-overrides.ts#L51-L53` (`setTimeout` becomes a durable `sleep`); `temporalio/sdk-typescript@dd05c44628df:packages/workflow/src/global-overrides.ts#L107-L108` (`Math.random = currentRandom`).
- `temporalio/temporal@4fa3ed47e7d0:schema/` holds `cassandra`, `mysql`, `postgresql`, `sqlite` and `elasticsearch` schema trees; `service/` holds `frontend`, `history`, `matching` and `worker` (local measurement: `ls`).
- https://docs.temporal.io/self-hosted-guide/deployment (fetched 2026-10-26T05:44:42Z): "the Temporal Service is a critical control and persistence component and should be secured similarly to a database"; the Docker Compose path "includes a PostgreSQL database, an Elasticsearch instance"; with the server image "you have to manually manage schema updates"; binaries deploy "two Go binaries", the server and the UI server; a development server is provided by the CLI.
**Retrieved:** code 2026-10-26T05:43:09Z–05:45:48Z; web 2026-10-26T05:44:42Z
**Counter-evidence:** A development server (the CLI, with SQLite) makes local use a single command, and Temporal Cloud removes self-hosting altogether; the burden is for production self-hosting. The native addon has no Linux musl or Windows ARM target in the list read, but that list is "tested compile targets", not a support statement.
**Implication for the spec:** A Temporal adapter is a satellite with a native dependency and a separately operated service, so it cannot be C0 or part of the local-first default (Q-5, Q-46: core parts use only `node:` APIs), and its workflow function must be deterministic under Temporal's sandbox, which argues for a thin adapter-owned driver loop rather than running the kernel as workflow code (§5.2).
**Outline delta:** EXTENDS OL-110 with the operational price of the most capable engine.

### F3 — Temporal separates "never delivered" from "delivered, may have run", retries activities without limit by default, and cancels only heartbeating activities

**Claim:** When a worker polls an activity task, the history service records the start (as an event for activities without a retry policy, and as transient mutable state with a start time for those with one); on timeout it computes whether the attempt had started, and the workflow sees a `TimeoutFailure` of type `SCHEDULE_TO_START`, `START_TO_CLOSE`, `SCHEDULE_TO_CLOSE` or `HEARTBEAT`. `RetryPolicy.maximumAttempts` defaults to unlimited. An activity learns of cancellation, including a server-side timeout (`TIMED_OUT`) or a closed workflow (`NOT_FOUND`), only if it heartbeats. Activity code sees `activityId` and `attempt`, not an idempotency key.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `temporalio/temporal@4fa3ed47e7d0:service/history/workflow/mutable_state_impl.go#L4544-L4583`: without a retry policy an `ActivityTaskStarted` event is added at once; with one, "we might need to retry, so do not append started event just yet", and `StartedEventId = TransientEventID` and `StartedTime` are set in mutable state.
- `temporalio/temporal@4fa3ed47e7d0:service/history/timer_queue_active_task_executor.go#L307-L324`: a fired timeout builds a `TimeoutFailure` of the timer's type, computes `activityAttemptStarted` from the started id, and reports `SCHEDULE_TO_CLOSE` when retries ran out by time "for historical reasons".
- `temporalio/sdk-typescript@dd05c44628df:packages/common/src/failure.ts#L9-L14` (the four timeout types); `temporalio/sdk-typescript@dd05c44628df:packages/common/src/retry-policy.ts#L25-L32` ("A value of 0 or Infinity means unlimited retries. @default Infinity").
- `temporalio/sdk-typescript@dd05c44628df:packages/activity/src/index.ts#L23-L42`: "Activities can only receive Cancellation if they emit heartbeats or are Local Activities"; server timeouts give `TIMED_OUT`, a closed workflow `NOT_FOUND`.
- `temporalio/sdk-typescript@dd05c44628df:packages/activity/src/index.ts#L172-L198`: `Info` carries `taskToken`, `activityId`, `activityType` and `attempt` ("Starts at 1 and increments for every retry").
- Release check: the `maximumAttempts`, timeout-type, cancellation and `attempt` lines are present at tag `v1.24.0` (`git show v1.24.0:<path>`).
**Retrieved:** 2026-10-26T05:43:09Z–05:45:48Z
**Counter-evidence:** The started record marks delivery to a worker, not the moment the external call begins; a worker can crash between poll and call, so Temporal's "started" over-reports doubt exactly as R2's folded marker would (R3 F1). With retries exhausted by time, the reported type collapses to `SCHEDULE_TO_CLOSE`, which loses the started distinction in the failure the workflow sees (the server still knows it).
**Implication for the spec:** Temporal can carry R3's at-most-once classes only if the Heniochos marker is written inside the activity, immediately before the call: a Temporal retry then re-enters the gate, which follows the recorded plan instead of calling again, so the retry budget governs only infrastructure failures (a budget of 1 for at-most-once classes is defence in depth, F26). Temporal's timeout type is corroborating evidence (`SCHEDULE_TO_START` proves no delivery), never the authority. The adapter must heartbeat to receive cancellation and must forward the ledger-derived key itself (REQ-RUN-505, REQ-RUN-506).
**Outline delta:** EXTENDS R3 open question 11 (the engine's own intent record exists, but it marks delivery, not dispatch).

### F4 — Temporal versions workflow code by patch markers and worker deployments, and its payload codec leaves failure text in plaintext unless configured

**Claim:** The versioning docs require deterministic workflow code and offer two methods: patching (`patched()` writes a marker into history and replay fails when the code does not produce it; `deprecatePatch()` bridges removal) and Worker Versioning, whose deployment options pin a workflow to a build (`PINNED`) or move it to the latest version at the next task (`AUTO_UPGRADE`). A `PayloadCodec` between the wire and the payload converter is where encryption goes; the default failure converter leaves messages and stack traces in plain text unless `encodeCommonAttributes` is set.
**Status:** VERIFIED
**Evidence class:** official-docs; inspected-code
**Evidence:**
- https://docs.temporal.io/develop/typescript/versioning.md (fetched 2026-10-26T05:44:56Z): "Common causes include adding, removing, or reordering `await` calls on Command-producing APIs"; "Using `patched` inserts a marker into the Event History … it will fail the Workflow task when the Workflow code doesn't produce the same patch marker"; deprecated patches add a marker that "won't cause a replay failure"; Worker Versioning lets you "pin your Workflows to specific revisions, avoiding the need for patching"; the pre-2025 experimental Worker Versioning "was scheduled for removal from Temporal Server in March 2026".
- `temporalio/sdk-typescript@dd05c44628df:packages/common/src/worker-deployments.ts#L20-L31` (`PINNED`, `AUTO_UPGRADE`) and `temporalio/sdk-typescript@dd05c44628df:packages/worker/src/worker-options.ts#L706-L735` (`WorkerDeploymentOptions { version, useWorkerVersioning, defaultVersioningBehavior }`).
- `temporalio/sdk-typescript@dd05c44628df:packages/common/src/converter/payload-codec.ts#L4-L23` ("Common transformations are encryption and compression"); `temporalio/sdk-typescript@dd05c44628df:packages/common/src/converter/failure-converter.ts#L128-L150` ("By default, it will leave error messages and stack traces as plain text").
**Retrieved:** code 2026-10-26T05:43:09Z–05:45:48Z; web 2026-10-26T05:44:56Z
**Counter-evidence:** none found for the plaintext default after reading the failure converter's options; R2 F18 had already recorded the same default from the docs side.
**Implication for the spec:** Temporal's `PINNED` behaviour corresponds to R4's pinned resume, and its replay test to R4's verify mode; Heniochos should not duplicate either inside the engine, which is why the driver's workflow code must stay tiny and stable. For Q-48 the adapter must put no captured content in payloads or failures at all, so that neither the codec nor the failure converter is a confidentiality boundary Heniochos relies on (REQ-RUN-503, REQ-RUN-510). This answers the part of R4's "What I did not examine" that concerns Temporal's versioning documentation.
**Outline delta:** CONFIRMS R4 F1 (engines pin runs to code) with Temporal's current docs.

### 2.2 DBOS Transact

| Field | Value |
|---|---|
| Repo and pin | `dbos-inc/dbos-transact-ts@69e4805fd8c8` (A2 PIN-056); clone `~/heniochos-audits/dbos-inc__dbos-transact-ts`, HEAD at the pin |
| Licence boundary | MIT for the repository and all twelve packages in it (F5). **Boundary:** the Conductor client is a separate package, `@dbos-inc/dbos-enterprise`, under the "DBOS Conductor Software License", and self-hosted Conductor is proprietary and needs a licence key (F5) |
| Embedding model | **Library in process plus Postgres.** The workflow engine is the application's own process; its only infrastructure is a Postgres "system database". No SQLite store exists in `src/` (F6) |
| Latest release vs pin | Pin is on `main` after `v5.3`; every cited source file is identical at tag `v5.3` (`git rev-parse` of the blob at both), so the cited lines are shipped |
| Built or run | No |
| Read window · reads · minutes | 2026-10-26T05:47:03Z–05:48:47Z · 14 file reads or greps (one read-only search pass, which returned nothing, then direct greps), 4 web fetches · 3 minutes (05:47:03Z–05:49:41Z, reading and writing) |

**Mapping of Heniochos semantics onto DBOS.**

| Heniochos rule | DBOS mechanism | Fit | Adapter obligation |
|---|---|---|---|
| A run, one writer | One workflow per `workflowID` (the idempotency key); checkpoint writes fenced by `owner_xid` (R1 F6) | good | `workflowID` = `runId` |
| Intent before dispatch | **None**: a step's row is written once, after it finishes (R1 F6) | weak | the Heniochos intent and marker are the only pre-dispatch record; they are written inside the step |
| `observe`, `idempotent` | Steps are not retried unless `retriesAllowed` (default false; then 3 attempts); an interrupted step re-runs on recovery (F7) | good | E: forward the ledger key; retries cover infrastructure failures only (F26) |
| `compensable`, `irreversible` | Default step config (no retries); but recovery re-runs an interrupted step regardless (F7) | partial | the re-run enters the gate, finds the marker and follows the recorded plan (probe, compensate or `unknown`) instead of calling again |
| Leases, compute fencing | No lease: a dead executor's workflows are recovered when a process with the same executor ID restarts, or by Conductor (F6); step timeouts and cancellation are signals, and "the attempt's code is not forcibly terminated" (F7) | weak | the ledger lease and R3's deadline wait are the only cross-process protection; `cancelSignal` and `timeoutSignal` feed `DispatchPermit.signal` |
| Replay and versioning | Re-execution against stored step outputs keyed by a call counter, no sandbox; `applicationVersion` gates recovery; `DBOS.patch()` only with `enablePatching` (F7; R1 F6) | partial | D: the driver workflow must be deterministic by construction (it calls one step per iteration) |
| Payload encryption | Pluggable `DBOSSerializer`, async so it can encrypt (F7); Conductor receives workflow inputs and outputs unless metadata-only mode, which needs a paid plan (F5) | partial | no captured content in DBOS inputs or outputs, whatever the serializer (§5.8) |
| Timers, signals | `DBOS.sleep` and `send`/`recv` stored in Postgres (README) | good | D: wake-ups only |

### F5 — DBOS Transact is MIT, but distributed recovery, retention and the dashboard sit behind a separately licensed Conductor package and a proprietary self-hosted Conductor

**Claim:** Every licence statement in the repository is MIT (the root `LICENSE` and the twelve `packages/*/package.json` files). Core loads Conductor support from an optional peer, `@dbos-inc/dbos-enterprise`, whose registry metadata declares the "DBOS Conductor Software License". DBOS's docs say self-hosted Conductor "is released under a proprietary license and requires a license key", that "Commercial or production use of DBOS Conductor or the DBOS Console requires a paid license key", that Conductor provides the high-availability recovery, retention policies and dashboards, and that metadata-only mode (no inputs or outputs sent) needs a paid plan.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs; vendor-claim (plan names)
**Evidence:**
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:LICENSE#L1-L21` ("MIT License", "Copyright (c) 2023 DBOS, Inc."); `dbos-inc/dbos-transact-ts@69e4805fd8c8:package.json#L5-L5` (`"license": "MIT"`); local measurement `grep -rn '"license"' packages/*/package.json` → MIT in all twelve.
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:package.json#L107-L121` (runtime dependencies `commander`, `pg`, `serialize-error`, `superjson`, `yaml`; optional peer `@dbos-inc/dbos-enterprise`); `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/enterprise.ts#L1-L19` (what core uses from the enterprise package: the Conductor connection, whose `stop()` gives "a retention round in flight a bounded chance to finish") and `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/enterprise.ts#L36-L42` ("Connecting to DBOS Conductor requires @dbos-inc/dbos-enterprise").
- https://registry.npmjs.org/@dbos-inc/dbos-enterprise/latest (fetched 2026-10-26T05:48:36Z): version 5.3.0, `dist.shasum` `540fa24767fe0e4736ba3f08337058aafa1f45fb`, `"license": "DBOS Conductor Software License (https://www.dbos.dev/conductor-license)"`, repository `dbos-inc/dbos-enterprise-ts`.
- https://docs.dbos.dev/conductor/self-hosting/hosting-conductor (fetched 2026-10-26T05:48:13Z): "Self-hosted Conductor is released under a proprietary license and requires a license key"; the Compose file comment "Commercial or production use of DBOS Conductor or the DBOS Console requires a paid license key"; a self-hosted deployment is Conductor, the Console and a separate Postgres.
- https://docs.dbos.dev/conductor/overview (fetched 2026-10-26T05:48:05Z): Conductor provides "High availability … recovers the workflow to another healthy executor", "Managed Retention Policies" and dashboards; "Metadata-Only mode requires at least a DBOS Teams plan"; Conductor "is not part of your workflows orchestration path".
**Retrieved:** code 2026-10-26T05:47:03Z–05:48:47Z; web stamps as given
**Counter-evidence:** The licence text at `https://www.dbos.dev/conductor-license` was not fetched, so its exact terms are UNVERIFIED; only the registry field and the docs' wording were read. Conductor is outside the orchestration path, so an MIT-only deployment still runs workflows; what it loses is cross-executor failover and managed retention (F6).
**Implication for the spec:** A DBOS adapter may depend only on `@dbos-inc/dbos-sdk` (MIT) and must not require or wrap `@dbos-inc/dbos-enterprise` (Q-34/Q-35 boundary: nothing copied from non-OSI code); cross-executor takeover must come from Heniochos's own lease (R3 §5.3), not from Conductor. This answers R1's deferral of "the retention sweep routine … Conductor": the round is driven through the Conductor connection, not from the MIT tree.
**Outline delta:** CORRECTS the A2 manifest's licence reading for DBOS as a whole (MIT for the library; the operations plane is proprietary).

### F6 — DBOS embeds as a library over Postgres only, and without Conductor a crashed executor's workflows wait for a process with the same executor ID

**Claim:** DBOS's README describes "lightweight durable workflows built on top of Postgres" with "no infrastructure except Postgres"; the source has no SQLite store. At launch an executor without Conductor recovers the pending workflows tagged with its own executor ID (default `local`), and the docs say that in a distributed setting "when an application with an executor ID restarts, it only recovers pending workflows assigned to that executor ID", while Conductor "signals another executor to recover" an unhealthy one's workflows.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:**
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:README.md#L19-L22` (docs at pin: "built on top of Postgres"; "connect it to a Postgres database"); local measurement `grep -rli sqlite src` → no file.
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/dbos.ts#L545-L556` (executor ID from `DBOS__VMID`, else `'local'`, or the configured `executorID`; `applicationVersion`, or `'PATCHING_ENABLED'` when patching is on); `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/dbos-executor.ts#L385-L392` (without a Conductor connection, `recoverPendingWorkflows([this.executorID])` at launch).
- https://docs.dbos.dev/production/workflow-recovery (fetched 2026-10-26T05:47:59Z): single server: a restart "recovers all workflows that were executing before the restart"; distributed without Conductor: assign each executor an ID, and a restart "only recovers pending workflows assigned to that executor ID"; with Conductor, recovery "is automatic".
**Retrieved:** code 2026-10-26T05:47:03Z–05:48:47Z; web 2026-10-26T05:47:59Z
**Counter-evidence:** Recovery can also be driven programmatically (`recoverPendingWorkflows(executorIDs)` takes a list, `src/dbos-executor.ts` L1257), so an operator or a Heniochos supervisor could recover a dead executor's IDs without Conductor; the docs do not present that as the supported path.
**Implication for the spec:** DBOS is the lightest engine to run beside Heniochos's server tier, which is already Postgres (R2 §5.2), but it adds nothing on the local SQLite tier (C0) and gives no automatic failover in the MIT build. A DBOS adapter must pair DBOS recovery with Heniochos's lease takeover, so that a run whose executor died can be taken over by another process under a raised fence (REQ-RUN-507).
**Outline delta:** EXTENDS OL-110 (DBOS's operational floor is one Postgres database).

### F7 — DBOS steps are outcome-only, unretried by default, re-run after a crash, and stopped only cooperatively; payloads pass through a pluggable serializer

**Claim:** `StepConfig` defaults to no retries (`retriesAllowed` false; when true, 3 attempts with backoff). Before running a step the executor returns a stored result if one exists (raising `DBOSUnexpectedStepError` on a name mismatch), so a step interrupted by a crash, having no row, runs again on recovery. A step timeout or a workflow cancellation fires an `AbortSignal`, but "the attempt's code is not forcibly terminated: code that does not observe the signal keeps running in the background and its result is discarded". Persisted values go through `DBOSSerializer`, whose methods may be asynchronous "so async-only libraries can be used to encrypt/decrypt persisted values". `DBOS.patch()` works only with `enablePatching`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/step.ts#L7-L25` (defaults; timeout and cancel signals; no forced termination).
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/dbos-executor.ts#L944-L961` (stored result returned, name mismatch error, default `maxAttempts` 3, cancellation watch) and `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/dbos-executor.ts#L968-L1007` (an attempt raced against its timeout; "A timed-out attempt is abandoned").
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/serialization.ts#L8-L26` (`DBOSSerializer`, async allowed for encryption).
- `dbos-inc/dbos-transact-ts@69e4805fd8c8:src/dbos.ts#L2179-L2200` (`patch()` must be called from a workflow and requires `enablePatching`; the patch is checked in the system database).
- R1 F6 (no intent row before a step; `owner_xid` fence; recovery gated by `application_version`).
**Retrieved:** 2026-10-26T05:47:03Z–05:48:47Z
**Counter-evidence:** DBOS's datasource packages can commit an application's database writes together with the step's completion row (R1 F6 counter-evidence), which makes database-only steps exactly-once; Heniochos effects are mostly external calls, where the gap remains.
**Implication for the spec:** Under DBOS the Heniochos dispatch marker is the only pre-dispatch record, so the gate must run inside the step, where a recovery re-run meets the marker and follows the recorded plan (F26); leaving `retriesAllowed` off for at-most-once classes is defence in depth. Because DBOS cannot stop a superseded attempt, R3's deadline wait (§5.5) applies to every at-most-once recovery that crosses processes (REQ-RUN-505, REQ-RUN-508).
**Outline delta:** CONFIRMS R3 F1 and R3 §3.2 (outcome-only records cannot separate "never ran" from "may have run") at DBOS's shipped release.

### 2.3 Restate

| Field | Value |
|---|---|
| Repos and pins | `restatedev/restate@989a0ee25b1c` (A2 PIN-054, server) and `restatedev/sdk-typescript@b1080a11984b` (A2 PIN-055, TypeScript SDK); clones in `~/heniochos-audits/`, HEAD at the pins |
| Licence boundary | **Server: Business Source License 1.1**, not an open-source licence, with an Additional Use Grant and a per-version change to Apache-2.0 after four years (F8). **SDK: MIT** in the root licence file and all nine packages; it embeds a WebAssembly build of the `restate-sdk-shared-core` crate 8.1.0, whose licence file was not read (F8) |
| Embedding model | **Server that pushes to service endpoints.** `restate-server` is "a single self-contained binary" with an embedded store; application handlers are served from an HTTP/2 (or HTTP/1.1, Lambda, fetch) endpoint that the server calls, after the deployment is registered (F9) |
| Latest release vs pin | Server pin is after `v1.8.0`; its `LICENSE` blob is identical at `v1.8.0`. SDK pin is the `v1.17.4` release line: every cited SDK file is identical at tag `v1.17.4` |
| Built or run | No |
| Read window · reads · minutes | 2026-10-26T05:49:41Z–05:51:37Z · 13 file reads or greps (one read-only search pass, which returned nothing, then direct greps), 2 web fetches · 2 minutes (05:49:41Z–05:51:37Z, reading and writing) |

**Mapping of Heniochos semantics onto Restate.**

| Heniochos rule | Restate mechanism | Fit | Adapter obligation |
|---|---|---|---|
| A run, one writer | One invocation (or a workflow keyed by id); leader-epoch fencing of the partition processor (R1 F4); an invocation id "constant across retries and suspensions" (F10) | good | invocation idempotency key or workflow key = `runId` |
| Intent before dispatch | A `Run` command is journaled before the action, and "no second action will be run while a previous run's result is not yet durable" (R1 F4; F10) | good | the Heniochos marker still goes inside the `ctx.run` closure, because Restate's intent says "run requested", not "external call started" |
| `observe`, `idempotent` | `ctx.run` retries with a policy; "a small window where an action may be re-run" (F10) | good | forward the ledger key |
| `compensable`, `irreversible` | `maxRetryAttempts` bounds retries of *errors* (then `TerminalError`), but a lost attempt replays and re-runs the closure whose result was not yet durable (F10) | partial | the re-run enters the gate, finds the marker and follows the recorded plan |
| Leases, compute fencing | `attemptCompletedSignal` is aborted when an attempt ends; the `ctx.run` closure itself receives no signal; inactivity and abort timeouts (abort 10 min) end attempts server-side (F10; R1 F5) | partial | feed `attemptCompletedSignal` into `DispatchPermit.signal`; deadline wait for cross-process recovery |
| Replay and versioning | Immutable deployments: retries always go to the deployment an invocation started on; SDK-side journal-mismatch detection with `onJournalMismatchErrors: retry \| pause \| fail` (experimental); pause and resume on a new deployment (F11) | good | D: the driver handler is tiny and stable; R4's pinned plan digest still governs the kernel |
| Payload encryption | Per-call `serde` on `ctx.run` (F10); completed journals kept 24 h by default (R1 F5) | partial | no captured content in journal entries (§5.8) |
| Timers, signals | Durable sleep, awakeables, workflow promises (R1 F4 command kinds) | good | D: wake-ups only |

### F8 — Restate's server is BSL 1.1 with a grant that permits self-hosted production use and forbids a public platform service; the TypeScript SDK is MIT

**Claim:** At the pin the server's `LICENSE` is the Business Source License 1.1 ("not an Open Source license"). Its Additional Use Grant permits use except "for a Public Restate Platform Service", defined as a managed service letting third parties register "their own service deployments and invoke them"; it explicitly permits any production deployment invoking the licensee's own services, internal managed platforms, and a public workflow platform whose users do not "directly use the Restate APIs". Each version converts to Apache-2.0 four years after its first public distribution. The SDK's root licence and all nine `packages/libs/*` packages are MIT; the SDK's state machine is a WebAssembly build of the `restate-sdk-shared-core` crate.
**Status:** VERIFIED (the shared-core crate's licence is UNVERIFIED: not in the repository)
**Evidence class:** inspected-code
**Evidence:**
- `restatedev/restate@989a0ee25b1c:LICENSE#L1-L40` (parameters, the Additional Use Grant with its permitted and forbidden scenarios, "Change Date: 4 years after release", "Change License: Apache License, Version 2.0"); `restatedev/restate@989a0ee25b1c:LICENSE#L42-L46` ("not an Open Source license"); `restatedev/restate@989a0ee25b1c:LICENSE#L57-L76` (copy, modify and non-production use granted; production use only under the grant; the change applies per version).
- `restatedev/sdk-typescript@b1080a11984b:LICENSE#L1-L21` (MIT, Restate Software, Inc., Restate GmbH); local measurement `grep -n '"license"' packages/libs/*/package.json` → MIT for all nine.
- `restatedev/sdk-typescript@b1080a11984b:sdk-shared-core-wasm-bindings/Cargo.toml#L1-L13` (a `cdylib` depending on `restate-sdk-shared-core = 8.1.0` with `wasm-bindgen`).
- R1 §2.2.1 read the same server licence lines at the same pin.
**Retrieved:** 2026-10-26T05:49:41Z–05:51:37Z
**Counter-evidence:** The grant's "publicly exposed workflow platform … abstraction layer" clause makes even a public Heniochos service on Restate arguable rather than forbidden, but a grant's reading is legal interpretation, which belongs to L3 and L4, not to this note. Restate Cloud's terms were not read.
**Implication for the spec:** A Restate adapter may depend on the MIT SDK only; Heniochos never bundles, redistributes or copies the server (CONVENTIONS §8.6; Q-34, Q-35), and the adapter's documentation must state that the user runs a BSL-licensed server under its grant. The adapter therefore cannot be a default or first-party tier member of an Apache-2.0 distribution (§4). This disposes FND-R1-011 (§6).
**Outline delta:** CONFIRMS R1 §2.2.1 and EXTENDS it with the grant's permitted scenarios.

### F9 — Restate embeds as one self-contained server binary that calls registered service endpoints, with a bundled UI and opt-out download telemetry

**Claim:** Restate's install page describes "a single self-contained binary. No external dependencies needed", with a bundled UI on port 9070, a CLI and `restatectl` for clusters, and states that the server "collects anonymized telemetry about versions and uptime via Scarf", disabled with `DO_NOT_TRACK=1`. Handlers are served by the application as an HTTP/2 or HTTP/1.1 endpoint, a Lambda handler or a fetch handler, which Restate invokes after `restate deployments register`.
**Status:** VERIFIED
**Evidence class:** official-docs; inspected-code
**Evidence:**
- https://docs.restate.dev/installation.md (fetched 2026-10-26T05:50:39Z): the quoted sentences; Docker ports 8080 (ingress), 9070 (admin and UI) and 9071; `restate deployments register localhost:9080`; "Remove the `restate-data` directory to wipe all invocations, state, registered services".
- `restatedev/sdk-typescript@b1080a11984b:packages/libs/restate-sdk/src/node.ts#L57-L70` (`http2.createServer(createEndpointHandler(…))` or `http.createServer(…)`); `restatedev/sdk-typescript@b1080a11984b:packages/libs/restate-sdk/src/node.ts#L96-L96` (`serve({ port, … })`); `restatedev/sdk-typescript@b1080a11984b:packages/libs/restate-sdk/src/endpoint.ts#L100-L135` (HTTP/2, HTTP/1.1 and secure-server handlers).
- R1 F4, F5 (RocksDB partition store over a replicated log; journals retained 24 h after completion by default).
**Retrieved:** code 2026-10-26T05:49:41Z–05:51:37Z; web 2026-10-26T05:50:39Z
**Counter-evidence:** "No external dependencies" holds for a single node; cluster mode adds `restatectl` operations and replicated-log configuration that were not read. The push model means the application must expose an endpoint reachable from the server, which a local CLI process normally does not do.
**Implication for the spec:** Restate's operational floor (one binary) is the lowest of the server-based engines, but its push model inverts Heniochos's local-first shape (the CLI drives runs; nothing listens), so a Restate adapter fits the self-host server tier only. A self-host deployment guide must set `DO_NOT_TRACK=1` by default if Heniochos documents Restate at all (L5).
**Outline delta:** EXTENDS OL-110 (operational burden per engine).

### F10 — Restate's `ctx.run` journals before running, bounds error retries, may re-run the last action after a failure, and signals only attempt completion

**Claim:** The SDK documents `ctx.run` failure semantics: a persisted result is taken from the journal; "there is a small window where an action may be re-run"; "no second action will be run while a previous run's result is not yet durable". `RunOptions` carries `serde`, `maxRetryAttempts` (including the first attempt; on giving up `ctx.run` throws `TerminalError`), `maxRetryDuration` and interval settings. The request exposes an invocation id "unique across invocations, but constant across retries and suspensions", the submission's `idempotencyKey`, and an `attemptCompletedSignal` aborted when the attempt completes; the `RunAction` type takes no arguments, so a closure receives no abort signal of its own.
**Status:** VERIFIED
**Evidence class:** inspected-code (SDK doc comments and types)
**Evidence:**
- `restatedev/sdk-typescript@b1080a11984b:packages/libs/restate-sdk/src/context.ts#L390-L406` (failure semantics).
- `restatedev/sdk-typescript@b1080a11984b:packages/libs/restate-sdk/src/context.ts#L221-L242` (`RunAction<T> = (() => Promise<T>) | (() => T)`; `RunOptions` with `serde`, `maxRetryAttempts`, `maxRetryDuration`).
- `restatedev/sdk-typescript@b1080a11984b:packages/libs/restate-sdk/src/context.ts#L62-L66` (invocation id), `restatedev/sdk-typescript@b1080a11984b:packages/libs/restate-sdk/src/context.ts#L97-L100` (`idempotencyKey`) and `restatedev/sdk-typescript@b1080a11984b:packages/libs/restate-sdk/src/context.ts#L118-L123` (`attemptCompletedSignal`).
**Retrieved:** 2026-10-26T05:49:41Z–05:51:37Z
**Counter-evidence:** The behaviour behind these comments lives in the shared-core crate, which was not read; the doc comments are the SDK's own statement of contract, cited as such. Whether the server waits for the `Run` command to be durable before the SDK starts the closure was not checked in code.
**Implication for the spec:** Restate's journal gives a real intent record, but `maxRetryAttempts: 1` does not make an action at-most-once, because recovery replays and re-runs the closure whose result was lost; at-most-once again needs the Heniochos marker inside the closure and the gate's in-doubt plan (REQ-RUN-505). The adapter wires `attemptCompletedSignal` into the permit's signal (REQ-RUN-508).
**Outline delta:** CONFIRMS R1 F4 counter-evidence ("at-least-once for the latest action").

### F11 — Restate versions by immutable deployments and detects journal mismatches in the SDK, with an option to pause instead of retry

**Claim:** Restate's versioning docs say retries are always sent to the deployment an invocation started on, so "no version compatibility logic is needed"; long-running handlers keep old deployments alive; journal compatibility is checked during replay and a mismatch is error RT0016; the recommended fix for in-flight invocations is to pause them and resume on a new deployment. The SDK exposes `onJournalMismatchErrors: "retry" | "pause" | "fail"` (experimental; default `retry`), backed by the WebAssembly state machine's `WasmJournalMismatchBehavior`.
**Status:** VERIFIED (docs and SDK types); the detection algorithm in the shared core is not read
**Evidence class:** official-docs; inspected-code
**Evidence:**
- https://docs.restate.dev/operate/versioning (fetched 2026-10-26T05:50:27Z): "Restate then makes sure that requests start and end on the same version, by sending any retry attempts always to the same endpoint"; "Avoid long-running handlers (days or months) - otherwise you need to keep old deployments around"; "Restate performs journal compatibility checks during replay to prevent corruption" (RT0016); unsafe changes include "Reordering Restate SDK operations" and "Adding or removing SDK operations"; "Pause invocations and resume on a new deployment … is the recommended approach".
- `restatedev/sdk-typescript@b1080a11984b:packages/libs/restate-sdk/src/types/rpc.ts#L616-L629` (`onJournalMismatchErrors`, experimental, requires a supporting server) and `restatedev/sdk-typescript@b1080a11984b:packages/libs/restate-sdk/src/endpoint/handlers/vm/sdk_shared_core_wasm_bindings.d.ts#L123-L134` (`WasmJournalMismatchBehavior { Retry, Pause, … }`).
**Retrieved:** code 2026-10-26T05:49:41Z–05:51:37Z; web 2026-10-26T05:50:27Z
**Counter-evidence:** Pinning to an immutable deployment conflicts with agent runs that wait days for an approval: the docs themselves advise against long-running handlers, which is a reason to keep the handler a short driver step that ends at every wait (§5.2).
**Implication for the spec:** Restate's deployment pinning corresponds to R4's pinned resume, and "pause on mismatch" to R4's `parked` state; a Restate adapter should set `pause` so a mismatch parks the driver rather than burning retries, and must end its handler at every Heniochos wait (approval, timer) instead of holding an invocation open for days. This answers R4's deferral of Restate's versioning documentation and locates (without reading) its SDK-side journal-mismatch detection.
**Outline delta:** CONFIRMS R4 F1 with Restate's current docs.

### 2.4 Inngest

| Field | Value |
|---|---|
| Repos and pins (new, not in the A2 manifest) | `inngest/inngest@3624c37d5285805d2a95efd0715e8913d5f81ae8` (server; default-branch HEAD by `git ls-remote` at 2026-10-26T05:51:37Z, commit 2026-10-23; latest tag `v1.49.0`), clone `~/heniochos-audits/inngest__inngest`, partial and **not checked out** (the tree carries `vendor/` and `ui/`; files read one at a time with `git show <sha>:<path>`); `inngest/inngest-js@4c4e4e432efc8daa70d3411d8b4226dc9ddf2bf4` (SDK; HEAD at the same probe, the release commit "Release @latest (#1824)", package `inngest` 4.26.0), clone `~/heniochos-audits/inngest__inngest-js`, partial and detached at the pin. Proposed rows SRC-R6-001 and SRC-R6-002 |
| Licence boundary | **Server: Server Side Public License 1.0** (not OSI-approved) with an irrevocable Apache-2.0 grant effective on the third anniversary of each release (F12). **SDK: Apache-2.0** for every package except an ISC ESLint plugin (F12) |
| Embedding model | **Server that calls the application.** One binary (`inngest start`, "[Beta] Run Inngest as a single-node service") runs the event API, runner, queue, executor and state store; the application serves its functions over HTTP, or opens an outbound WebSocket with `connect` (F13) |
| Latest release vs pin | SDK pin is its release commit; server pin is on `main` after `v1.49.0` (only the licence file is cited from it) |
| Built or run | No |
| Read window · reads · minutes | 2026-10-26T05:51:37Z–05:53:49Z · 2 `git ls-remote`, 2 partial clones, 12 file reads or greps, one read-only search pass (SDK), 3 web fetches · 4 minutes (05:51:37Z–05:55:19Z, including two clones; reading and writing) |

**Mapping of Heniochos semantics onto Inngest.**

| Heniochos rule | Inngest mechanism | Fit | Adapter obligation |
|---|---|---|---|
| A run, one writer | A function run per triggering event; `idempotency` is an expression over event data; `singleton` and concurrency keys limit parallel runs (F14) | partial | `idempotency: 'event.data.runId'`; a singleton key per run |
| Intent before dispatch | **None in the SDK model**: the server's state store keeps step outputs and errors; the docs tell users to make a side-effecting step idempotent "because a refund can succeed before Inngest saves the step result and retries the step" (F14) | weak | the Heniochos marker is the only pre-dispatch record |
| `observe`, `idempotent` | Step retries are per function (0–20, default 3), with `NonRetriableError` to stop (F14) | good | forward the ledger key |
| `compensable`, `irreversible` | The same at-least-once step; no per-step retry budget | partial | the gate inside `step.run` turns a re-run into the recorded plan (F26) |
| Leases, compute fencing | Server-side flow control (concurrency, singleton, `cancelOn`); no step abort signal in the paths read | weak | ledger lease plus R3's deadline wait |
| Replay and versioning | Replay with memoized results matched by **step ID** plus an occurrence counter; **no pinning**: "When a run resumes, Inngest uses the current code" (F15) | weak | Heniochos's own pinned check (R4 §3.4) is the only code guard; the driver's step IDs must be stable |
| Payload encryption | Optional encryption middleware (libsodium secretbox) over step outputs, function output and one event field, under one static key plus fallbacks (F15) | weak for Q-48 | no captured content in any Inngest payload (§5.8); a static key cannot give per-scope crypto-erasure |
| Timers, signals | `step.sleep`, `step.waitForEvent` with match expressions, `cancelOn` (F13) | good | D: events carry `(runId, seq)` wake-ups only |

### F12 — Inngest's server is SSPL 1.0 with a delayed Apache-2.0 grant, and its TypeScript SDK is Apache-2.0

**Claim:** At the server pin `LICENSE.md` is the "Server Side Public License, Version 1.0" headed "Apache 2.0 Future License"; SSPL section 13 requires anyone who makes "the functionality of the Program or a modified version available to third parties as a service" to release the "Service Source Code" of all programs used to offer it; a closing grant makes each release available under Apache-2.0 "on the third anniversary of the date we make the Software available". Every `inngest-js` package licence file is the Apache License 2.0, and the `inngest` package declares `Apache-2.0`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `inngest/inngest@3624c37d5285:LICENSE.md#L1-L6` (SSPL v1.0, "Apache 2.0 Future License", Copyright 2022 Inngest, Inc.); `inngest/inngest@3624c37d5285:LICENSE.md#L480-L492` (section 13, offering the Program as a service); `inngest/inngest@3624c37d5285:LICENSE.md#L561-L567` (the future Apache-2.0 grant).
- `inngest/inngest-js@4c4e4e432efc:packages/inngest/LICENSE.md#L1-L3` ("Apache License, Version 2.0, January 2004"); `inngest/inngest-js@4c4e4e432efc:packages/inngest/package.json#L299-L299` (`"license": "Apache-2.0"`); local measurement: the first line of all nine `packages/*/LICENSE.md` files is the Apache header, and `grep '"license"' packages/*/package.json` gives Apache-2.0 for every package except `eslint-plugin` (ISC).
**Retrieved:** 2026-10-26T05:51:37Z–05:53:49Z
**Counter-evidence:** SSPL section 13 binds only those who offer the program's functionality to third parties as a service; a team running Inngest for itself is not obviously within it, and the three-year grant means old releases become Apache-2.0. Both readings are legal interpretation for L3 and L4.
**Implication for the spec:** An Inngest adapter may depend on the Apache-2.0 SDK, which is the most permissive engine SDK for an Apache-2.0 Heniochos (no attribution conflict). The server is non-OSI and carries a copyleft-for-services clause, so Heniochos never bundles or documents it as a default, and a Heniochos self-host server that embedded Inngest and served third parties would need L4's review first (open question 3).
**Outline delta:** EXTENDS OL-110 and the A2 catalogue with Inngest's licence boundary (not previously read).

### F13 — Inngest embeds as a single server binary with an in-memory Redis and SQLite by default, which calls the application over HTTP or receives an outbound WebSocket

**Claim:** The self-hosting docs describe an event API, event stream, runner, queue, executor, a "State store (database)" holding "initial triggering event(s), step output and step errors", a history database, APIs and a dashboard, all shipped in one CLI binary; `inngest start` by default uses "an in-memory Redis server for the queue and state store" with periodic snapshots to SQLite, accepts external Redis and Postgres, and serves the Connect gateway for `connect` workers on port 8289. The SDK registers each function with a runtime of type `"http"` (served endpoint) or `"ws"` (Connect).
**Status:** VERIFIED
**Evidence class:** official-docs; inspected-code
**Evidence:**
- https://www.inngest.com/docs/self-hosting (fetched 2026-10-26T05:53:18Z): the component list; "The Inngest CLI is a single binary that includes all Inngest services"; `inngest start` "[Beta] Run Inngest as a single-node service"; defaults (in-memory Redis with snapshots, SQLite at `./.inngest/main.db`); `--redis-uri`, `--postgres-uri`; event and signing keys; "Inngest's support team does not guarantee direct support for self-hosted instances".
- `inngest/inngest-js@4c4e4e432efc:packages/inngest/src/components/InngestFunction.ts#L149-L167` and `inngest/inngest-js@4c4e4e432efc:packages/inngest/src/components/InngestFunction.ts#L171-L195` (function configuration sent to the server: step runtime `type: isConnect ? "ws" : "http"` with the step URL; `retries`, `cancelOn`, `idempotency`, concurrency, `singleton`, timeouts).
- https://www.inngest.com/docs/learn/how-functions-are-executed (fetched 2026-10-26T05:53:34Z): "Inngest stores run state outside your function"; checkpointing is "the default in TypeScript SDK v4"; "In standard orchestration, each step runs in a separate request to your app".
**Retrieved:** code 2026-10-26T05:51:37Z–05:53:49Z; web stamps as given
**Counter-evidence:** The single-node mode is labelled beta, and production self-hosting with external Redis and Postgres was not read beyond the flags. The Connect mode removes the need for an inbound endpoint, which softens the push model for a local process.
**Implication for the spec:** Inngest holds every step output in its own state store, so any content a step returns lives outside Heniochos's keystore and erasure scopes; with Connect, a local Heniochos process can be a worker, but the server is still a second stateful service. Inngest suits teams that already run it; it is not a self-host default (Q-5).
**Outline delta:** EXTENDS OL-110 (operational burden per engine).

### F14 — Inngest steps are at-least-once with no pre-dispatch record and a per-function retry budget

**Claim:** `retries` is "the maximum number of retries for all steps across this function", from 0 to 20, default 3; `NonRetriableError` stops retries; `idempotency` is an expression over event data. The execution docs say a completed step "doesn't run again once it succeeds", but tell users to make a refund step idempotent "because a refund can succeed before Inngest saves the step result and retries the step"; code outside a step "can run again each time the handler replays".
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:**
- `inngest/inngest-js@4c4e4e432efc:packages/inngest/src/components/InngestFunction.ts#L671-L697` (retries 0–20, "Defaults to `3`"); `inngest/inngest-js@4c4e4e432efc:packages/inngest/src/components/InngestFunction.ts#L489-L493` (`idempotency` "using event data"); `inngest/inngest-js@4c4e4e432efc:packages/inngest/src/components/NonRetriableError.ts#L10-L16`.
- https://www.inngest.com/docs/learn/how-functions-are-executed (fetched 2026-10-26T05:53:34Z): the quoted sentences.
**Retrieved:** code 2026-10-26T05:51:37Z–05:53:49Z; web 2026-10-26T05:53:34Z
**Counter-evidence:** The server's executor and state-store code was not read, so whether it records a "step started" fact internally is UNVERIFIED; the claim is about what the SDK contract and docs expose.
**Implication for the spec:** Inngest behaves like DBOS for R3's purposes: outcome-only from the application's view, so at-most-once effects need the Heniochos marker inside `step.run`. Because retries are per function rather than per step, the adapter cannot give classes different budgets, which is acceptable only because the gate, not the engine's budget, decides re-dispatch (F26).
**Outline delta:** CONFIRMS R3 F1 for a fourth engine.

### F15 — Inngest re-runs resumed runs on the current code and matches steps by ID, and its encryption middleware uses one static key

**Claim:** The versioning docs say "When a run resumes, Inngest uses the current code and reuses results from completed steps whose IDs still match"; reordered steps return saved results by ID with at most an "order warning", and a renamed step re-runs, which "can repeat a payment, email, or resource creation". The encryption middleware encrypts step outputs, the function's return value, a top-level event field (default `encrypted`) and `step.invoke` input with libsodium `crypto_secretbox` under a key derived from a configured string, with fallback keys for rotation.
**Status:** VERIFIED
**Evidence class:** official-docs; inspected-code
**Evidence:**
- https://www.inngest.com/docs/learn/versioning (fetched 2026-10-26T05:53:40Z): the quoted sentences and the change table; "You do not need version markers for compatible changes".
- `inngest/inngest-js@4c4e4e432efc:packages/middleware-encryption/src/middleware.ts#L8-L24` (`key`, `fallbackDecryptionKeys`); `inngest/inngest-js@4c4e4e432efc:packages/middleware-encryption/src/middleware.ts#L281-L313` (function output and step output encrypted before they are sent to the server); `inngest/inngest-js@4c4e4e432efc:packages/middleware-encryption/src/middleware.ts#L193-L196` (event data decrypted on input; step data not decrypted there "because we don't 'enter' the function once per step"); `inngest/inngest-js@4c4e4e432efc:packages/middleware-encryption/src/strategies/libSodium.ts#L38-L50` (`crypto_generichash` key derivation, random nonce, `crypto_secretbox_easy`).
**Retrieved:** code 2026-10-26T05:51:37Z–05:53:49Z; web 2026-10-26T05:53:40Z
**Counter-evidence:** A custom `encryptionService` can replace the default, so per-scope keys are possible in principle; nothing in the middleware passes a run or conversation identity to the service, so the adopter would have to recover it from the value.
**Implication for the spec:** Inngest does not pin a run to its code, so a Heniochos adapter must enforce R4's pinned resume itself, before the driver step advances the kernel (REQ-RUN-511). One application-wide key cannot give Q-48's per-scope crypto-erasure, which is a second reason the adapter keeps captured content out of Inngest entirely.
**Outline delta:** CONTRADICTS (for Inngest) R4 F1's "every durable engine read pins a run to the code it started on": Inngest, not among the engines R4 relied on, does not.

### 2.5 Vercel Workflow

| Field | Value |
|---|---|
| Repo and pins | `vercel/workflow@d9bcbf62d39a` (A2 PIN-022; the clone's HEAD, release commit of `workflow@5.2.3`, P7 §4.1) and, for the two obligations, `vercel/workflow@9d0f748a1cccf67b275ad5b902123d6ca714c2c9` (default-branch HEAD by `git ls-remote` at 2026-10-26T05:55:19Z, commit 2026-10-23, 12 commits after PIN-022), fetched into the shared clone as objects with `--filter=blob:none`; HEAD not moved; files read with `git show <sha>:<path>`. Proposed row SRC-R6-003 |
| Licence boundary | Apache-2.0: root `LICENSE.md` (`docs/LICENSE.md` is a symlink to it) and every `license` field in `packages/*/package.json` (28 of 29 package directories declare one; none declares anything else). The hosted Vercel World backend is a closed service: docs-only (F16) |
| Embedding model | **Library plus a pluggable World, behind a compiler transform.** Workflow and step functions are marked with `"use workflow"` / `"use step"` and split into bundles by an SWC plugin and framework integrations; the World is the filesystem (development), Postgres (self-host) or the hosted Vercel World (F17) |
| Latest release vs pin | PIN-022 is the `workflow@5.2.3` release commit. Between PIN-022 and `9d0f748a1ccc`, `AGENTS.md`, `packages/world/src/interfaces.ts`, `LICENSE.md`, `packages/world-postgres/src/storage.ts`, `packages/world-vercel/src/events-v4.ts` and `packages/core/src/runtime/step-executor.ts` are byte-identical (`git rev-parse <sha>:<path>`), so lines cited at the pin hold at the later commit |
| Built or run | No. The optional local storm run of OBS-P7-002 is not authorised for this unit and was not run |
| Read window · reads · minutes | 2026-10-26T05:55:19Z–05:57:49Z · 1 `git ls-remote`, 1 object fetch, 22 file reads, greps or blob comparisons (no search pass: P7 and R1 had mapped the tree; every locator read directly), 1 web fetch · 4 minutes (05:55:19Z–05:58:55Z, reading and writing) |

**Mapping of Heniochos semantics onto Vercel Workflow.**

| Heniochos rule | Vercel Workflow mechanism | Fit | Adapter obligation |
|---|---|---|---|
| A run, one writer | One run per `start()`; dense per-run slots; the in-band writer fence is implemented by all three Worlds but **not sent by the runtime** (F18; R1 F13); concurrent replays are tolerated, and serialised replays are opt-in on the Vercel World only (F19) | weak | the ledger lease and fence are the only single-writer guarantee |
| Intent before dispatch | `step_created`, `step_started` (with an owner and a lease for inline steps) before the body, `step_completed` after (R1 F14; F19) | good | the Heniochos marker still goes inside the step |
| `observe`, `idempotent` | Steps are at-least-once, up to `maxRetries + 1` attempts (default 3 retries); no idempotency key handed to step code (P7 F27) | good | forward the ledger key |
| `compensable`, `irreversible` | The same at-least-once step; `FatalError` stops retries (P7 F27) | partial | the gate inside the step turns a re-run into the recorded plan (F26) |
| Leases, compute fencing | Inline-step ownership lease on `step_started`; world-local now releases a dead process's inline steps on restart (F19); no compute fencing read | weak | ledger lease plus R3's deadline wait |
| Replay and versioning | Deterministic `node:vm` replay keyed by draw order; spec versions 1–8 stamped per run; deployment affinity on Vercel (P7 F26, F29; F18) | partial | D: the driver workflow is adapter-owned and compiled once; R4's pinned check governs the kernel |
| Payload encryption | AES-256-GCM per run when the World provides `getEncryptionKeyForRun()`; only `world-vercel` implements it, so the local and Postgres Worlds store payloads in plaintext (F17) | weak for self-host | no captured content in any payload (§5.8) |
| Timers, signals | `sleep()` waits and hooks with deterministic tokens (P7 F28) | good | D: hooks carry `(runId, seq)` wake-ups only |

### F16 — Vercel Workflow is Apache-2.0 throughout the repository; only the hosted World's backend is closed

**Claim:** The root licence file (to which `docs/LICENSE.md` links) is the Apache License 2.0, and every package that declares a licence declares `Apache-2.0`; the production backend reached by `@workflow/world-vercel` is a hosted Vercel service whose code is not in the repository.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `vercel/workflow@d9bcbf62d39a:LICENSE.md#L1-L3` ("Apache License, Version 2.0, January 2004"; `docs/LICENSE.md` is a symbolic link to `../LICENSE.md`); the root file is byte-identical at `9d0f748a1ccc`.
- Local measurement: `grep -c '"license": "Apache-2.0"' packages/*/package.json` → 28 files with one match; `grep -n '"license"' packages/*/package.json | grep -v Apache` → nothing.
- P7 §4.1 (the World backend for `world-vercel` is hosted; docs-only).
**Retrieved:** 2026-10-26T05:55:19Z–05:57:49Z
**Counter-evidence:** The hosted service's terms of use and pricing apply to the Vercel World (R1 F14), but they govern use of the service, not the code.
**Implication for the spec:** Vercel Workflow is the only engine read whose runtime and every World client are under the same licence Q-11 assumes for Heniochos, so an adapter may depend on it and copy from it with Apache-2.0's notice obligations (Q-35).
**Outline delta:** CONFIRMS P7 §4.1 and the A2 manifest at both commits.

### F17 — Vercel Workflow embeds through a compiler transform and a World, and only the hosted World encrypts payloads

**Claim:** Workflows consist of `"use workflow"` orchestrators in a sandboxed VM and `"use step"` functions with full Node.js, split into bundles by compiler transformations; files must carry the directives to be processed. Encryption is "automatic end-to-end encryption of all user data before writing it to the event log" when a World provides `getEncryptionKeyForRun()`, with AES-256-GCM and a per-run key, but among the World packages only `world-vercel` implements that method. The Vercel World's published docs also state that a library "such as a durable agent harness" may consume its own queue prefix on the same World.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs (docs at pin and the published page)
**Evidence:**
- `vercel/workflow@d9bcbf62d39a:AGENTS.md#L27-L34` (two function kinds; "compiler transformations to split workflow files into separate bundles") and `vercel/workflow@d9bcbf62d39a:AGENTS.md#L346-L351` ("Workflow files must contain `"use workflow"` or `"use step"` directives to be processed"; SWC plugin cache), docs at pin.
- `vercel/workflow@d9bcbf62d39a:docs/content/docs/v5/how-it-works/encryption.mdx#L17-L19` and `vercel/workflow@d9bcbf62d39a:docs/content/docs/v5/how-it-works/encryption.mdx#L43-L55` (docs at pin: opt-in per World; "Each workflow run is encrypted with its own unique key"; AES-256-GCM with a random 12-byte nonce).
- Local measurement: `grep -rln getEncryptionKeyForRun packages/world-local/src packages/world-postgres/src packages/world-vercel/src` → only `world-vercel` files.
- https://useworkflow.dev/worlds/vercel (fetched 2026-10-26T05:57:14Z; page `lastUpdated: 2026-10-23`): "For self-hosted deployments, use the Postgres World"; the World derives "that deployment's encryption keys"; "A library that consumes messages of its own on the same World, such as a durable agent harness, uses its own queue prefix and subscribes its own route".
**Retrieved:** code 2026-10-26T05:55:19Z–05:57:49Z; web 2026-10-26T05:57:14Z
**Counter-evidence:** A self-hosting user can write a World wrapper that supplies `getEncryptionKeyForRun()` (the docs give the shape), so plaintext is the default of the shipped self-host Worlds, not a limit of the engine. Whether the runtime can run without the compiler (calling the step machinery directly) was not examined.
**Implication for the spec:** A Vercel Workflow adapter must ship its driver as a compiled workflow bundle and so imposes a build step on adopters, unlike the other SDKs, which are plain imports. On the self-host Worlds every payload is plaintext unless the adopter adds a key provider, so the adapter's "no captured content in payloads" rule (REQ-RUN-503) is the only thing that keeps Q-48 intact there. The queue-prefix provision suggests a lighter adapter that uses the World's queue as a wake-up transport without the compiler; that is left for the adapter's owner (open question 5).
**Outline delta:** EXTENDS P7 F31 (World integration point) with the encryption gap of the self-host Worlds.

### F18 — OBS-R1-003 readout: at `9d0f748a1ccc` the runtime still sends no in-band fence; the hosted World's client declares that the backend enforces it on sealed-log runs, and the published docs are silent

**Claim:** `packages/world/src/interfaces.ts` is byte-identical at PIN-022 and `9d0f748a1ccc` and still says the in-band fence is "Optional: the runtime does not send the fence yet". No file under `packages/core/src` references the fence at PIN-022, and none of the five core runtime files changed since then references it at `9d0f748a1ccc`. All three World clients declare `inBandFence: true`; `world-vercel`'s declaration says "The backend fences in-band writes on every sealed-log run (spec >= 7 …): a stale one is refused with 412 `in-band-superseded` … On an older run an in-band write is a 400 `in-band-fence-unsupported`, never an unfenced write". The Vercel World's published page does not mention the fence.
**Status:** VERIFIED for the runtime half; the hosted-backend half is a vendor statement in an open-source client, UNVERIFIED against the closed backend (docs-only rule)
**Evidence class:** inspected-code; local-measurement; official-docs
**Evidence:**
- `vercel/workflow@d9bcbf62d39a:packages/world/src/interfaces.ts#L609-L629` and `vercel/workflow@d9bcbf62d39a:packages/world/src/interfaces.ts#L630-L644` (the capability contract: per-run in-band count, fenced creates with `expectedSeqInBand`, `InBandSupersededError` (412) that writes nothing, unfenced out-of-band creates); identical at `9d0f748a1ccc`.
- Local measurement: at PIN-022 (working tree) `grep -rln 'expectedSeqInBand\|inBandFence\|seqInBand' packages` lists World, World-test and error packages and no `packages/core` file; at `9d0f748a1ccc`, `git show <sha>:<file> | grep -c` over the five changed core files (`runtime.ts`, `runtime/suspension-handler.ts`, `workflow.ts`, `runtime/quickjs-runtime.ts`, `runtime/quickjs-entrypoint.ts`) gives 0 for each.
- `vercel/workflow@d9bcbf62d39a:packages/world-vercel/src/index.ts#L72-L82` (the declaration quoted above); `vercel/workflow@d9bcbf62d39a:packages/world-postgres/src/index.ts#L91-L92` and `vercel/workflow@d9bcbf62d39a:packages/world-local/src/index.ts#L143-L146` (the self-host Worlds declare it); R1 F13 (`world-postgres/src/storage.ts` checks `expectedSeqInBand` and allocates nothing on refusal; that file is identical at `9d0f748a1ccc`).
- https://useworkflow.dev/worlds/vercel (fetched 2026-10-26T05:57:14Z): no occurrence of "fence" or "in-band" (searched the saved copy).
**Retrieved:** code 2026-10-26T05:55:19Z–05:57:49Z; web 2026-10-26T05:57:14Z
**Counter-evidence:** Core files unchanged since PIN-022 were checked only at PIN-022 (identical blobs, so the result carries over); a fence send added in a file outside `packages/core` would be missed, but the runtime is `@workflow/core`. The backend statement is credible (the client maps the refusal codes in `world-vercel/src/in-band-fence.test.ts`), but nothing about the closed backend can be read.
**Implication for the spec:** Heniochos cannot rely on Vercel Workflow for single-writer safety: even where a World enforces the fence, the runtime does not ask for it. A Vercel adapter must take the Heniochos run lease inside every step that writes to the ledger (REQ-RUN-507). This satisfies OBS-R1-003 at this commit; the re-check moves to the new obligation OBS-R6-001.
**Outline delta:** CONFIRMS R1 F13 at a later commit.

### F19 — OBS-P7-002 readout: the maintainers still report the `step-storm` corruption on world-postgres, and no World serialises a run's replays by default

**Claim:** At `9d0f748a1ccc` the `AGENTS.md` "Event log race repro" section is byte-identical to PIN-022: on `main` three 14-run passes against world-postgres "failed 8 of their 18 `step-storm` attempts with `CORRUPTED_EVENT_LOG`", the local runner "is the fast signal while a fix is in flight", and "neither World has world-vercel's per-run replay serialization, which is itself opt-in there behind `WORKFLOW_SEQUENTIAL_REPLAYS`". The `maxConcurrency` capability says the core runtime "does not yet take any fast path from this capability alone"; world-vercel declares it and neither self-host World does. The published Vercel World page says sequential replays are "off by default; without it, the runtime relies on idempotency and the event log to tolerate concurrent flow invocations of the same run". A commit after PIN-022 makes world-local release a dead process's inline-owned steps on restart (`step_retrying`) instead of waiting out their lease.
**Status:** VERIFIED (as the maintainers' own statement at the later commit; the failure rate is not measured here)
**Evidence class:** official-docs (docs at pin); inspected-code
**Evidence:**
- `vercel/workflow@d9bcbf62d39a:AGENTS.md#L130-L135` (the harness and its scenarios), `vercel/workflow@d9bcbf62d39a:AGENTS.md#L193-L198` (the 8-of-18 result; "while a fix is in flight") and `vercel/workflow@d9bcbf62d39a:AGENTS.md#L264-L271` (no per-run replay serialisation in the self-host Worlds; opt-in on world-vercel); identical at `9d0f748a1ccc`.
- `vercel/workflow@d9bcbf62d39a:packages/world/src/interfaces.ts#L593-L607` (the `maxConcurrency` capability and the runtime taking no fast path); `vercel/workflow@d9bcbf62d39a:packages/world-vercel/src/index.ts#L65-L68` (declared by world-vercel); local measurement: `grep -n maxConcurrency packages/world-postgres/src/index.ts packages/world-local/src/index.ts` → nothing.
- https://useworkflow.dev/worlds/vercel (fetched 2026-10-26T05:57:14Z): the `WORKFLOW_SEQUENTIAL_REPLAYS` section quoted above.
- `vercel/workflow@9d0f748a1ccc:packages/world-local/src/orphaned-steps.ts#L30-L40` (a step that runs inline "records its queue message on `step_started` (`ownerMessageId`), and until a lease expires, core defers to that owner"; after a restart the step is handed back with `step_retrying`); the commit list since PIN-022 (`git log d9bcbf62d39a..9d0f748a1ccc`) has no subject naming the event-log race.
**Retrieved:** code 2026-10-26T05:55:19Z–05:57:49Z; web 2026-10-26T05:57:14Z
**Counter-evidence:** A code fix could land without an `AGENTS.md` edit, and commit subjects are not proof of absence; only the storm run would show it, and that run is not authorised here. The Vercel lane in CI is the maintainers' gate and was reported clean at small scale (P7 F30 counter-evidence).
**Implication for the spec:** Vercel Workflow remains unsuitable as a substrate that Heniochos trusts for ordering or single-writer safety; as an adapter target it is acceptable only because the adapter keeps every fact in the Heniochos ledger under the Heniochos fence and treats the engine as a wake-up and retry driver (§5). This satisfies OBS-P7-002 at this commit and answers P7 open question 4 (§8); the re-check moves to OBS-R6-001.
**Outline delta:** CONFIRMS P7 F30 at a later commit.

### 2.6 Cloudflare Workflows and the Agents SDK

| Field | Value |
|---|---|
| Repo and pin | `cloudflare/agents@fc7f59fb00e7` (A2 PIN-020; release commit of `agents@0.29.0`, P7 Pins); clone `~/heniochos-audits/cloudflare__agents`, HEAD at the pin. The Workflows engine is a closed Cloudflare service: **docs-only** (CONVENTIONS §8.6) |
| Licence boundary | Agents SDK: MIT (F20). Cloudflare Workflows: a hosted product with no source licence; its runtime module `cloudflare:workers` comes from the platform. The local-development emulation in Cloudflare's tooling repositories was not read |
| Embedding model | **Hosted only.** A Workflow is a Worker script (`WorkflowEntrypoint`) deployed to a Cloudflare account; the Agents SDK's `AgentWorkflow` subclasses it and talks to an Agent (a Durable Object) by RPC (F20). The Agents SDK's own step engine, Tasks (P7 F2), is MIT but runs only inside a Durable Object (P7 F14) |
| Latest release vs pin | The pin is the `agents@0.29.0` release commit; web pages carry their own "Last updated" dates |
| Built or run | No; no account used |
| Read window · reads · minutes | 2026-10-26T05:58:55Z–06:00:03Z · 9 file reads or greps in the Agents SDK (no search pass: P7 mapped the tree), 3 web fetches · 2 minutes (05:58:55Z–06:00:52Z, reading and writing) |

**Mapping of Heniochos semantics onto Cloudflare Workflows** (docs) **and Agents Tasks** (code, P7 F2).

| Heniochos rule | Cloudflare mechanism | Fit | Adapter obligation |
|---|---|---|---|
| A run, one writer | One Workflow instance per unique instance id (no reuse); Tasks: one Durable Object per agent, generation-fenced attempts (F21; P7 F2) | good | instance id = `runId` |
| Intent before dispatch | Workflows: not documented; the docs warn a step may be retried "if the destination service dies in the middle of the request but still commits it, or if the Workflows Engine restarts" (F21). Tasks: a `running` step row before the body and `step.interrupted` after eviction (P7 F2) | weak (Workflows); good (Tasks) | the Heniochos marker inside `step.do` |
| `observe`, `idempotent` | `step.do` retries by default (limit 5, exponential, 10-minute timeout) (F21) | good | forward the ledger key (Tasks hands `${runId}:${name}`) |
| `compensable`, `irreversible` | `NonRetryableError`; rollback handlers run in reverse step-start order when the instance fails (F21) | partial | the gate inside the step; Heniochos compensation stays a decided effect (R3 §4.5), not an engine rollback |
| Leases, compute fencing | Platform-managed; not documented beyond hibernation and restart | unknown | ledger lease plus deadline wait |
| Replay and versioning | Step names are the cache key; control flow must depend only on payload or step results (F21) | partial | the driver's step names come from ledger positions |
| Payload encryption | No customer-key payload codec in the pages read; completed instance state retained 3 days (Free) or 30 days (Paid) (F21) | unknown | no captured content in any step result (§5.8) |
| Timers, signals | `step.sleep` up to a year, `step.waitForEvent`; `AgentWorkflow.waitForApproval` waits on an `approval` event (F20) | good | D: events carry `(runId, seq)` wake-ups only |

### F20 — Cloudflare Workflows is a hosted, closed engine reached through `cloudflare:workers`; the Agents SDK that wraps it is MIT, and its in-repo limits disagree with the product's limits page

**Claim:** The Agents SDK is MIT. Its `AgentWorkflow` extends `WorkflowEntrypoint` from the platform module `cloudflare:workers`, wraps the step object with durable report methods that run as named `step.do` calls, and implements approvals as `step.waitForEvent` on an `approval` event. Workflows is deployed to Cloudflare's platform ("Workflows are Worker scripts" and "cannot be deployed to Workers for Platforms namespaces"). The Agents SDK's own Workflows page lists "at most 1,024 steps", "Maximum 10MB state per workflow" and "up to 30 minutes per step", while the Workflows limits page gives 1,024 steps on Workers Free and 10,000 by default on Workers Paid (configurable to 25,000), 100 MB or 1 GB of state per instance, a 1 MiB step result, and unlimited wall-clock time per step with CPU time capped at 30 s by default.
**Status:** VERIFIED (Agents SDK code and both docs); the in-repo limits are CONTRADICTED by the product page
**Evidence class:** inspected-code; official-docs
**Evidence:**
- `cloudflare/agents@fc7f59fb00e7:LICENSE#L1-L3` ("MIT License Copyright (c) 2025 Cloudflare, Inc.").
- `cloudflare/agents@fc7f59fb00e7:packages/agents/src/workflows.ts#L36-L41` (imports from `cloudflare:workers`) and `cloudflare/agents@fc7f59fb00e7:packages/agents/src/workflows.ts#L79-L84` (`AgentWorkflow … extends WorkflowEntrypoint`); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/workflows.ts#L333-L351` (wrapped step methods "are idempotent and won't repeat on retry", each a `step.do` named `__agent_<op>_<counter>`); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/workflows.ts#L541-L558` (`waitForApproval` → `step.waitForEvent`).
- `cloudflare/agents@fc7f59fb00e7:docs/agents/workflows.md#L534-L549` (docs at pin: the `cf_agents_workflows` tracking table; "Workflow params and output are not stored by default") and `cloudflare/agents@fc7f59fb00e7:docs/agents/workflows.md#L879-L885` (docs at pin: the limits quoted above).
- https://developers.cloudflare.com/workflows/reference/limits/index.md (fetched 2026-10-26T05:59:46Z; "Last updated Sep 21, 2026"): the limits table quoted above; "Retention limit for completed Workflow instance state: 3 days" (Free) and "30 days" (Paid); "Workflows are Worker scripts, and share the same per invocation CPU limits".
**Retrieved:** code 2026-10-26T05:58:55Z–06:00:03Z; web 2026-10-26T05:59:46Z
**Counter-evidence:** The in-repo figures match the Free plan's step count and may predate the Paid plan's increases, so the disagreement is likely staleness rather than two behaviours; the product page is the source for its own limits.
**Implication for the spec:** A Cloudflare engine adapter can exist only as a deployment target on Cloudflare's platform, never as a self-hostable engine (Q-5), and every limit it relies on must come from the product's limits page, not the Agents SDK's docs. The engine's 3- or 30-day retention of instance state is one more reason it must never be the record of a run (Q-8).
**Outline delta:** EXTENDS P7 F14 (Cloudflare adapter optional) with the hosted-only boundary of Workflows.

### F21 — Cloudflare Workflows steps are at-least-once with five default retries, cached by step name, and compensable through rollback handlers

**Claim:** The "Rules of Workflows" page says steps "should (ideally) be idempotent" because a step may be retried, including when "the destination service dies in the middle of the request but still commits it, or if the Workflows Engine restarts"; that workflows "may hibernate and lose all in-memory state"; that step names "act as the 'cache key'" and must be deterministic; and that instance ids are unique and never reused. The retry page gives the default step configuration (`retries.limit` 5, `delay` 10 s, exponential backoff, `timeout` "10 minutes"), `NonRetryableError`, and rollback handlers that run "in reverse `step-start` order" when the instance fails.
**Status:** VERIFIED (docs; closed engine)
**Evidence class:** official-docs
**Evidence:**
- https://developers.cloudflare.com/workflows/build/rules-of-workflows/index.md (fetched 2026-10-26T05:59:21Z; "Last updated Oct 15, 2026"): the quoted sentences; "Do not do too much CPU-intensive work inside a single step - sometimes the engine may have to restart, and it will start over from the beginning of that step"; "Keep non-stream step return values under 1 MiB".
- https://developers.cloudflare.com/workflows/build/sleeping-and-retrying/index.md (fetched 2026-10-26T05:59:36Z; "Last updated Sep 24, 2026"): `defaultConfig` with `limit: 5`, `delay: 10000`, `backoff: "exponential"`, `timeout: "10 minutes"`; rollback handlers and `rollbackConfig`.
- P7 F2 (Agents Tasks, MIT: generation-fenced attempts, stable key `${runId}:${name}`, `step.interrupted`).
**Retrieved:** web stamps as given
**Counter-evidence:** Docs describe intent, not the engine's internals, which cannot be read; whether the engine records a "step started" fact before the callback runs is not documented in the pages read.
**Implication for the spec:** Cloudflare Workflows gives R3 at-least-once delivery and a saga hook, but no documented pre-dispatch record, so at-most-once again needs the Heniochos marker inside `step.do`. Its rollback handlers must not replace Heniochos compensation, which is a decided, recorded effect (R3 §4.5): an adapter that used engine rollback would move an authority decision out of the ledger.
**Outline delta:** CONFIRMS R3 F3 (engines retry steps at least once; Cloudflare's default is five retries).

## 3. The licence / semantics / operations matrix

Each cell cites the finding that carries it. "Apache-2.0 embedding" asks whether an Apache-2.0 Heniochos adapter package may depend on the engine's client code and ask users to run the engine (Q-11, Q-35, CONVENTIONS §8.6); it is not a legal opinion (L3, L4 own that).

### 3.1 Licence and embedding

| Engine | Runtime or server licence (file read at the pin) | SDK licence | Apache-2.0 embedding | Embedding model | Operational floor for a self-hosting user |
|---|---|---|---|---|---|
| Temporal | MIT (F1) | MIT; worker bundles a Rust core from a submodule whose licence was not read (F1) | **yes** (copying allowed with MIT notice) | Go service plus long-lived in-process worker; native N-API addon in the worker (F2) | Temporal Service (four services in one or more binaries) + Postgres/MySQL/Cassandra (SQLite for development) + optional Elasticsearch + UI server; schema migrations by hand; "secured similarly to a database" (F2) |
| DBOS Transact | MIT (F5) | MIT; Conductor client `@dbos-inc/dbos-enterprise` under the "DBOS Conductor Software License"; self-hosted Conductor proprietary with a licence key (F5) | **yes for the library**; Conductor excluded | Library in the application process (F6) | One Postgres database; without Conductor, cross-executor recovery is manual or by executor-ID restart (F6) |
| Restate | **BSL 1.1**, grant forbids a "Public Restate Platform Service", Apache-2.0 four years after each release (F8) | MIT; WebAssembly shared core of unread licence (F8) | **SDK only**; never bundle or copy the server | Server that calls registered HTTP/2, HTTP/1.1, Lambda or fetch endpoints (F9) | One self-contained binary with embedded storage and UI; cluster mode adds `restatectl`; opt-out download telemetry (F9) |
| Inngest | **SSPL 1.0**, Apache-2.0 three years after each release (F12) | Apache-2.0 (F12) | **SDK only**; never bundle or document the server as a default | Server that calls HTTP endpoints, or receives outbound `connect` WebSockets (F13) | One binary (`inngest start`, beta single node) with in-memory Redis and SQLite by default, or external Redis + Postgres; event and signing keys (F13) |
| Vercel Workflow | Apache-2.0 throughout the repository; hosted World backend closed (F16) | Apache-2.0 (F16) | **yes** (copying allowed with Apache notice) | Library plus World behind an SWC compiler transform and framework integration (F17) | Postgres World (Postgres + embedded Graphile workers) or filesystem World for development; a build step for every adopter (F17) |
| Cloudflare Workflows (+ Agents SDK) | Hosted service, no source (docs-only); Agents SDK MIT (F20) | Agents SDK MIT; `cloudflare:workers` is a platform module (F20) | **only as a deployment target**; nothing to embed | Hosted only: a Worker script on a Cloudflare account (F20) | A Cloudflare account (Workers Paid for production limits); no self-hosting (F20) |

### 3.2 Effect semantics (R3 §4.3 delivery table, R3 §5 leases, R4 §3.4 and §5.2, Q-48)

| Engine | Pre-dispatch record of its own | Crash delivery of a step | Per-step retry control | Single-writer fence | Compute fencing reach | Version pinning | Payload encryption |
|---|---|---|---|---|---|---|---|
| Temporal | `ActivityTaskScheduled` + a started record at poll, so timeouts distinguish never-delivered from delivered (F3) | at-least-once | per activity, default unlimited (F3) | shard `range_id` on history (R1 F1) | heartbeating activities only (F3) | patches; worker deployments `PINNED` / `AUTO_UPGRADE` (F4) | `PayloadCodec`; failure text plain by default (F4) |
| DBOS | none (outcome-only rows, R1 F6) | re-run on recovery (F7) | per step, default none (F7) | `owner_xid` row token (R1 F6) | signals only; code not terminated (F7) | `applicationVersion`; `patch()` opt-in (F7) | pluggable async serializer; Conductor sees data unless metadata-only (paid) (F5, F7) |
| Restate | `Run` command journaled before the action (R1 F4; F10) | the latest action may re-run (F10) | per `ctx.run` for errors; crash replays re-run regardless (F10) | leader epoch + sequence (R1 F4) | `attemptCompletedSignal`; the closure gets no signal (F10) | immutable deployments; mismatch → retry, pause or fail (F11) | per-call `serde` (F10) |
| Inngest | none exposed (F14) | at-least-once (F14) | per function only, default 3 (F14) | flow control (singleton, concurrency); none read in code | none read | **none**: resumes on the current code, matched by step ID (F15) | middleware, one static key, libsodium (F15) |
| Vercel Workflow | `step_created`, `step_started` with an inline-ownership lease (R1 F14; F19) | at-least-once, up to 4 attempts by default (P7 F27) | per step (`maxRetries`) (P7 F27) | implemented in every World, **not sent by the runtime** (F18) | none read | spec version per run; deployment affinity on Vercel (P7 F29; F18) | per-run AES-256-GCM, but only the hosted World supplies keys (F17) |
| Cloudflare Workflows | not documented (F21) | at-least-once, 5 retries by default (F21) | per step (F21) | platform-managed (not documented) | not documented | step names as cache keys (F21) | not documented in the pages read |

### 3.3 Findings across engines

### F22 — Derivation: no engine's journal can be the record of a Heniochos run, so the ledger stays authoritative and an engine carries only identifiers and positions

**Claim:** Each engine's journal differs from Heniochos's ledger on a property the ledger's guarantees depend on, so a run whose facts lived in both would diverge or lose data; an adapter is safe only if the engine holds nothing the ledger does not, namely run ids, ledger positions, digests, wait descriptors and typed codes.
**Status:** VERIFIED (as a derivation over the cited findings)
**Evidence class:** derivation
**Evidence:** Written argument, property by property.
1. *Retention.* Restate drops completed journals after 24 hours by default (R1 F5); Cloudflare keeps completed instance state 3 or 30 days (F20); the ledger's retention is per kind and audit-grade (R2 §7.3). A fact held only by the engine would expire under someone else's policy.
2. *Limits.* Temporal force-terminates at 51,200 events (R1 F2), the Vercel World caps runs at 25,000 events (R1 F14), Cloudflare at 10,000 steps by default with 1 MiB per step result (F20). Agent runs with long tool outputs would hit them if content travelled through the engine.
3. *Content and keys.* Engines store step outputs (Inngest's state store, F13; DBOS rows, R1 F6; Restate's journal, R1 F5); their encryption is a static key (F15), per run but only on a hosted World (F17), optional (F4, F7) or undocumented (Cloudflare). Q-48 requires per-scope keys in a separate keystore with crypto-erasure (S4 §5.2–§5.3), which none of them offers.
4. *Single writer.* One engine does not send its fence (F18) and tolerates concurrent replays (F19); others fence only their own history (R1 F1, F4, F6). The ledger fence is the only one that guards Heniochos facts.
5. *Versioning.* Inngest does not pin runs to code (F15) while R4 resumes pinned by default (R4 §3.4).
6. *Intent.* Half the engines have no pre-dispatch record (DBOS, Inngest, Cloudflare per its docs; F7, F14, F21), which R3 needs for at-most-once classes (R3 F1).
The converse holds: if the engine carries only identifiers and positions, every one of these differences becomes harmless, because the ledger holds every fact, retention and key, and the engine's job reduces to invoking, retrying, waking and placing work. Pydantic AI's durability seam already moves models across the engine boundary "only as id strings" (P5 F5), and Mastra's evented engine shows what happens otherwise: a transport message as the only holder of a fact (P1r1 F5, REQ-POS-900).
**Retrieved:** derivation written 2026-10-26T06:05:42Z over reads in 2026-10-26T05:38:12Z–06:05:42Z
**Counter-evidence:** Engine-native observability (Temporal's UI, DBOS's tables, Inngest's dashboard) is a reason teams adopt engines, and an identifiers-only payload makes those views uninformative; the effects mode (§5.3) recovers per-wave visibility without moving content.
**Implication for the spec:** REQ-RUN-500, REQ-RUN-502, REQ-RUN-503, REQ-RUN-512. The design in §5 is the consequence.
**Outline delta:** CONFIRMS OL-110 and Q-8 (own the record; adapt engines) with the mechanism that makes adaptation safe.

### F23 — Derivation: three of the six engines put a non-OSI licence somewhere an adapter would touch, so only MIT and Apache-2.0 engines can be first-party defaults

**Claim:** Temporal (MIT), Vercel Workflow (Apache-2.0) and DBOS's library (MIT) are licence-compatible with an Apache-2.0 Heniochos for dependency and copying; Restate's server (BSL 1.1), Inngest's server (SSPL 1.0), DBOS's operations plane (proprietary Conductor) and Cloudflare Workflows (hosted, no source) are not OSI-licensed, so adapters for them may depend only on the engine's OSI SDK, may copy nothing from the non-OSI parts, and cannot be part of a default composition.
**Status:** VERIFIED (licence files read at the pins, except the three items in OBS-R6-003)
**Evidence class:** derivation; inspected-code (via F1, F5, F8, F12, F16, F20)
**Evidence:** F1, F5, F8, F12, F16, F20; CONVENTIONS §8.6 ("The spec copies nothing from code outside an OSI licence"); Q-35 (copying from OSI code carries that licence's obligations); Q-34 (a source-available competitor is positioning-only); Q-6 (licence allowlist, L3). Argument: a default composition that needs a BSL or SSPL server makes every Heniochos user a licensee of that server, and SSPL section 13 reaches "all programs that you use to make the Program … available as a service" (F12), which an Apache-2.0 project cannot impose by default.
**Retrieved:** 2026-10-26T05:43:09Z–06:05:42Z (union of the licence reads)
**Counter-evidence:** BSL and SSPL releases convert to Apache-2.0 after four and three years (F8, F12), and Restate's grant explicitly permits self-hosted production use, so for many users these servers are usable today; the restriction here is about Heniochos's defaults and copying, not about users' choices.
**Implication for the spec:** REQ-RUN-517, REQ-RUN-518. First-party adapters: Temporal, DBOS (library only), Vercel Workflow. Restate and Inngest adapters are optional extensions with a stated server licence. Cloudflare is a deployment target.
**Outline delta:** EXTENDS OL-110 and Q-11 (the Apache-2.0 hypothesis constrains which engines can be defaults).

### F24 — Derivation: no engine serves the local-first default, and the self-host burden ranks DBOS lowest and Temporal highest

**Claim:** Measured against Q-5 (a local-first CLI and SDK, then a self-host server), no engine fits the C0 local tier: every one needs a second stateful service or a cloud account, except Vercel Workflow's filesystem World, which is a development World behind a compiler step. On the C1 self-host server tier (Postgres, R2 §5.2), the additional burden ranks: DBOS (the same Postgres; no new service) < Restate (one binary) ≈ Inngest (one binary, beta single node, Redis for scale) < Vercel Workflow Postgres World (the same Postgres, but a compiler step for adopters) < Temporal (a multi-service cluster with its own database and optional Elasticsearch). Cloudflare is not self-hostable.
**Status:** VERIFIED (as a derivation over the operational findings); burdens are not measured
**Evidence class:** derivation
**Evidence:** F2, F6, F9, F13, F17, F20; R2 §5.2 (local tier SQLite through `node:sqlite`; server tier Postgres); Q-5; Q-46 (core parts use only `node:` APIs, so a native addon such as Temporal's belongs in a satellite, U1 P1, P7).
**Retrieved:** derivation written 2026-10-26T06:05:42Z
**Counter-evidence:** Teams that already run Temporal or Inngest bear no new burden at all, and for them an adapter removes the burden of running Heniochos's own waker; the ranking matters for teams starting from Heniochos.
**Implication for the spec:** Heniochos's own durable semantics (R2–R5) are what make local-first possible; engine adapters start at C2 (REQ-RUN-501, REQ-RUN-518). DBOS is the natural first adapter for the self-host server because it adds no service.
**Outline delta:** CONFIRMS Q-5 and the meta-plan row 36 hypothesis (adapters at C2).

## 4. The Q-8 verdict and tier placement

### F25 — Derivation: the Q-8 hypothesis holds, refined: Heniochos owns the durable semantics on its ledger, and an engine adapter is a driver that invokes, retries, wakes and places Heniochos work, never the record or the effect journal

**Claim:** Q-8's working hypothesis ("own durable-execution semantics on the ledger; engine adapters as extensions") is supported by the six engines read, in a sharper form: (1) the record, the fence, the effect lifecycle, recovery and the resume code check stay Heniochos's (R2–R4); (2) an adapter makes an engine the *driver* of a run, supplying durable invocation, retries of infrastructure failures, timers, signals and worker placement; (3) an engine never holds captured content or authority; (4) no adapter is needed or allowed in C0 or C1; (5) the non-goal OL-110 is kept by not building what engines are for (a distributed task queue, worker fleets, cross-region replication, an engine UI), while the per-run durable core Heniochos owns is the one R1 F20 shows every engine converged on.
**Status:** VERIFIED (as a derivation); the adapter contract is designed, not built
**Evidence class:** derivation
**Evidence:**
- *Against delegating the semantics.* No engine offers at-most-once delivery on a crash: all six re-run an interrupted step (F3, F7, F10, F14, P7 F27, F21). Three have no pre-dispatch record visible to the application (F7, F14, F21). Fences differ or are unused (F18), compute fencing is cooperative at best (F3, F7, F10), version pinning ranges from immutable deployments (F11) to none (F15), and encryption from per-run keys to none (F4, F15, F17). Semantics delegated to "the engine" would therefore differ per engine, which contradicts R3's single delivery table (R3 §4.3) and R4's pinned resume (R4 §3.4).
- *For adapters as extensions.* One mapping works for every engine read (F26): the gate inside the step plus the ledger lease turns each engine's at-least-once step into R3's per-class delivery, so an adapter needs no engine-specific effect semantics, only a small capability record (REQ-RUN-509).
- *For own semantics being feasible.* The durable core is already designed and fixture-verified without an engine (R3 F4: 465 of 465 crash-matrix runs; R2 F2: fenced compare-and-set append), and R1 F20 shows it is the converged shape, not an invention.
- *Licence and operations.* Half the engines' servers or operations planes are outside OSI licences (F23) and none serves the local-first tier (F24), so Q-11 and Q-5 both exclude an engine from the core.
- *Precedent.* Pydantic AI treats a durable engine as one innermost capability over a declarative spec (P5 F5); Mastra's Inngest adapter keeps retries in its own loop and runs each attempt as a non-retriable step (F28); both put the framework's semantics above the engine.
**Retrieved:** derivation written 2026-10-26T06:05:42Z–06:07:03Z over the reads of §2
**Counter-evidence:** Owning the semantics costs Heniochos a scheduler (R5) and a lease and recovery design (R3) that a Temporal-first design would get from Temporal, and teams on Temporal may see the double record (ledger plus engine history) as overhead. The driver mode answers the first for teams that want an engine, but the second remains: one extra lease event per engine step (§5.10).
**Implication for the spec:** The verdict is **Q-8 confirmed, with the five refinements above**, for G2 (Q-22, X3) and O5. REQ-RUN-500 to REQ-RUN-518.
**Outline delta:** CONFIRMS OL-088 (Q-8 tested: confirmed and sharpened), OL-009 and OL-110.

### 4.1 Tier placement

| Tier | What | Why | Conditions |
|---|---|---|---|
| C0, C1 | **No engine adapter.** Durable execution is Heniochos's own (ledger, effects, recovery; R5's waker from C1 or C2 per X4) | F24 (no engine serves local-first), F25 | — |
| C2 | The `engine-adapters` SPI (`DurableRuntime`, `EngineAdapter`, capabilities), the adapter conformance kit (§5.11), and two first-party driver adapters: **`engine-temporal`** and **`engine-dbos`** | MIT end to end in the files read (F1, F5); the most widely used engine and the one that adds no service to the Postgres server tier (F24) | Temporal: L3 admits the native `@temporalio/core-bridge` addon in a satellite and reads the `sdk-rust` licence (OBS-R6-003). DBOS: library only, never `@dbos-inc/dbos-enterprise` (F5) |
| C3 | **`engine-vercel-workflow`** (first-party, optional); **`engine-restate`** and **`engine-inngest`** (extensions depending on the OSI SDK only, server licence stated); the **effects mode** (§5.3) for any adapter | Vercel: Apache-2.0 but a compiler step, plaintext self-host Worlds, no fence sent, opt-in replay serialisation (F17–F19). Restate, Inngest: non-OSI servers (F8, F12) | Vercel: OBS-R6-001 re-check before promotion. Restate, Inngest: L4 reads the BSL grant and SSPL §13 (open question 3) |
| C4 | **Cloudflare Workflows** as a deployment target with the cloud templates (meta-plan row 41), not an engine adapter | Hosted only, closed, account-bound (F20); Q-5 puts cloud templates later | Uses Agents Tasks or Workflows only through the same driver contract |

### 4.2 Answers to brief question 2 in one paragraph

The hypothesis holds. Heniochos should keep its own durable semantics on the ledger (record, fence, lease, effect lifecycle, recovery, code check), because the engines disagree on every one of them and none serves the local-first default; adapters belong outside the core as drivers that supply invocation, retries, timers, signals and placement, with no captured content in any engine payload. Tiering: none at C0–C1; SPI, kit, Temporal and DBOS at C2; Vercel Workflow, Restate, Inngest and the effects mode at C3; Cloudflare as a C4 deployment target.

## 5. Design: the engine-adapter contract (`engine-adapters`)

This section designs the A3 part `engine-adapters` (U1 `packages.csv`: package `engine-<name>`, kind extension, tier C2, implementation edges to `effects` and `contracts`, the engine SDK as a third-party dependency). U1 named R3 as the provisional owner and R6 as the evidence; X1 and X3 settle the owner (open question 2).

### 5.1 Responsibility, boundary and the two modes

- **Owns.**
  - The adapter SPI: `EngineAdapter`, the `DurableRuntime` seam it drives, `EngineCapabilities`, and the closed payload schemas that cross into an engine (§5.4).
  - The driver loop each adapter runs inside its engine, and the optional effects mode.
  - Two ledger kinds, `engine.binding.bound` and `engine.binding.released`, and the `via` extension on `ledger.run.resumed` (§5.7).
  - The adapter conformance kit (§5.11).
- **Does not own.** The ledger, its fence and the run lease (R2, R3 §5; U1 §5.9 puts `Ledger.acquire` and `RunLease` in `ledger`); the effect lifecycle, recovery plans and probes (R3); the resume procedure and code check (R4 §3.3, §3.4); Heniochos's own waker and timer table (R5); key custody (S4 §5); dependency admission and licence policy (L3, L4); deployment topologies (L5); the engines themselves (OL-110).
- **Boundary rule.**
  - The ledger is the only record of a run.
  - An engine receives only run ids, ledger positions, digests, wait descriptors and typed codes.
  - Every external action runs through the `EffectGate` inside the engine step that performs it.
  - Every engine step that writes to the ledger holds the run lease while it writes.
- **Mode D, driver (default, C2).** One engine workflow per Heniochos run. Its function is an adapter-owned loop that calls one engine step, `advance`, per iteration. Each `advance` takes the lease, runs R4's resume procedure when needed and then the kernel (or a hand-rolled loop) until a wait, a terminal state or a time slice. It then releases the lease and returns a small `AdvanceResult`, which the loop turns into an engine sleep, an engine wait for a signal, another `advance`, or completion.
- **Mode E, effects (optional, C3).** As D, except that `advance` stops after committing a wave's decide groups (R3 CG-1). It returns the wave's effect ordinals, and the loop runs each wave as a separate engine step, `dispatchWave`, possibly on a different task queue or worker pool. That step takes the lease, runs the gate's dispatch, call and settle for each effect, and releases the lease. The engine then shows one step per wave and can route waves to dedicated workers. The semantics do not change.

### 5.2 Alternatives considered

| Option | Precedent | Verdict | Reason |
|---|---|---|---|
| Engine journal as the record; the ledger as a projection of engine history | Temporal history, Restate journal, DBOS rows (R1 F1, F4, F6) | **Rejected** | F22: retention, limits, keys, fences and pinning differ per engine; R2 §3.2 and R3 §3.2 already rejected it for the core |
| The kernel as engine workflow code (each model call and tool call an activity, the loop in the workflow function) | `WorkflowAgent` (P7 F24); Temporal's deterministic sandbox (F2) | **Rejected** | Workflow code may do no I/O (F2) while the kernel folds the ledger; every kernel change would need engine versioning (F4, F11); long handlers pin old deployments (F11); the approval path would leave the ledger (P7 F24) |
| One engine step per effect, each writing its own marker and settle in parallel | Engine-native fan-out | **Rejected** | Parallel steps on different workers would be concurrent ledger writers under one fence (R2 single writer); a wave per step keeps K3's batch inside one lease holder |
| A separate engine step for the dispatch marker, then the call as another step | R3 open question 11's first option | **Rejected** | The window between the marker step and the call step is the same window as inside one step; it adds an engine round trip and history events and buys nothing (F26) |
| The engine's own intent record instead of the Heniochos marker | R3 open question 11's second option; Temporal's started record (F3) | **Rejected as authority; kept as corroboration** | Three engines have none (F7, F14, F21); Temporal's marks delivery to a worker, not the start of the call (F3) |
| Engine rollback handlers or sagas for compensation | Cloudflare rollback (F21) | **Rejected** | Compensation is a decided, recorded effect (R3 §4.5); an engine rollback moves an authority decision out of the ledger |
| Declarative engine spec plus an operation backend, one engine per run, models by id | Pydantic AI (P5 F5) | **Adopted in spirit** | The `EngineCapabilities` record and the identifiers-only payload rule are its Heniochos form |
| Framework-owned retries, each engine attempt non-retriable | Mastra's Inngest adapter (F28) | **Adopted** | Effect outcomes are values (K1 REQ-KRN-117), so engine retries cover infrastructure failures only (F26) |
| **Chosen:** driver mode by default, effects mode optional, gate inside the step, lease per step, identifiers-only payloads | F22–F27 | **Adopted** | §5.3–§5.13 |

### 5.3 The driver loop and the effects mode

The driver loop, written once per adapter in the engine's own idiom:

```ts
// engine-side function (Temporal workflow, DBOS workflow, Restate handler, Inngest function, Vercel "use workflow", Cloudflare WorkflowEntrypoint)
async function heniochosRun(input: { runId: RunId }): Promise<{ runId: RunId; head: Seq; outcome: TerminalKind }> {
  let wake: WakeReason = { kind: 'start' }
  for (let n = 0; ; n++) {
    const r = await engine.step(`advance:${n}`, () => runtime.advance({ runId: input.runId, wake, engineStep: engine.stepRef() }))
    switch (r.kind) {
      case 'terminal': return { runId: input.runId, head: r.head, outcome: r.outcome }
      case 'continue': wake = { kind: 'slice' }; break
      case 'wait':     wake = await engine.waitFor(r.signal, r.until); break   // engine sleep or signal wait; the signal carries { after: Seq } only
      case 'dispatch': await engine.step(`wave:${r.head}`, () => runtime.dispatchWave({ runId: input.runId, wave: r.wave, engineStep: engine.stepRef() }), { queue: r.queue }); wake = { kind: 'wave_done' }; break   // mode E
      case 'held':     throw engine.retryable(r.retryAfterMs)                  // a live lease holder: let the engine back off
      case 'refused':  return { runId: input.runId, head: r.head, outcome: 'refused' }
    }
    if (engine.historyNearLimit()) return engine.continueAsNew({ runId: input.runId })   // REQ-RUN-515
  }
}
```

- **Step names come from the loop counter**, so they are stable on replay. The step names are positions in the driver, not effect identities: what the step does is decided inside `advance` from the ledger fold, so a renamed or re-ordered driver never re-runs an effect. Inngest and Cloudflare (step names as cache keys, F15, F21), Temporal (command order, F4) and Vercel (draw order, P7 F26) all accept this shape.
- **Waits end the step.** An approval wait, a timer or an idle run returns `wait`, so no engine handler stays open for days (Restate's advice, F11), and the engine's durable timer or signal wait carries the run instead.
- **Wake-ups are positions, not facts.** An approval answer or a follow-up message is committed to the ledger through Heniochos's own channel first (S3 approvals, U4 inputs). Only then is the engine signalled with `{ runId, after: seq }`. A lost signal costs latency, not data: a reconciliation sweep re-wakes runs whose ledger head is ahead of the last position their engine reported (REQ-RUN-512).
- **The effects mode** changes only where the wave runs. `advance` commits the wave's decide groups and returns `dispatch`, and `dispatchWave` performs CG-2 to CG-4 for that wave under the lease. A crash between the two leaves the wave `permitted` without markers, which R3 B1b already makes a safe dispatch (R3 F10).

### 5.4 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// contracts/run — types only (U1 P2). Vocabulary id recorded per run: 'heniochos/engine-binding@1'.
type EngineId = 'temporal' | 'dbos' | 'restate' | 'inngest' | 'vercel-workflow' | 'cloudflare-workflows' | `_${string}`
interface EngineStepRef { engine: EngineId; workflowRef: string; stepName: string; attempt: number }   // surface identifiers, never keys
type WakeReason =
  | { kind: 'start' } | { kind: 'slice' } | { kind: 'wave_done' }
  | { kind: 'signal'; after: Seq } | { kind: 'timer'; deadline: Instant } | { kind: 'sweep'; after: Seq }
type WaitSignal = { kind: 'input' | 'approval' | 'child' | 'any' }
type AdvanceResult =
  | { kind: 'wait'; head: Seq; until?: Instant; signal?: WaitSignal }
  | { kind: 'continue'; head: Seq }
  | { kind: 'dispatch'; head: Seq; wave: EffectOrdinal[]; queue?: string }        // mode E only
  | { kind: 'terminal'; head: Seq; outcome: TerminalKind }                        // K1 §6 terminal kinds, code only
  | { kind: 'held'; retryAfterMs: number }                                        // a live holder owns the lease (R3 §5.3)
  | { kind: 'refused'; head: Seq; reason: 'resume_code_mismatch' | 'schema_version_unsupported' | 'history_unavailable' | 'parked' | 'closed' }   // R4 §3.3 step 1
interface EngineCapabilities {                     // declared per adapter, recorded on engine.binding.bound, checked by the kit
  intentRecord: 'dispatch' | 'delivery' | 'none'          // Restate F10 | Temporal F3 | DBOS F7, Inngest F14, Cloudflare F21
  crashDelivery: 'at-least-once'                          // every engine read (F25)
  retryScope: 'step' | 'function'                         // Inngest is 'function' (F14)
  stepCancellation: 'heartbeat' | 'attempt-signal' | 'cancel-signal' | 'none'   // F3 | F10 | F7 | others
  versionPinning: 'deployment' | 'build' | 'app-version' | 'none'              // F11 | F4 | F7 | F15
  singleWriter: 'history-fenced' | 'tolerated' | 'platform'                    // F18, F19 for Vercel
  payloadCodec: 'per-run-key' | 'static-key' | 'pluggable' | 'none'
  limits: { maxEventsPerExecution?: number; maxStepResultBytes?: number; completedRetention?: Duration }
  licence: { sdk: SpdxId; server: SpdxId | 'BUSL-1.1' | 'SSPL-1.0' | 'proprietary' | 'hosted' }   // F1, F5, F8, F12, F16, F20
  selfHostable: boolean
}

// engine-adapters — the seam the adapter drives (implemented by Heniochos parts, injected, U1 P4)
interface DurableRuntime {
  advance(i: { runId: RunId; wake: WakeReason; engineStep: EngineStepRef }, o?: { sliceMs?: number; signal?: AbortSignal }): Promise<AdvanceResult>
  dispatchWave(i: { runId: RunId; wave: EffectOrdinal[]; engineStep: EngineStepRef }, o?: { signal?: AbortSignal }): Promise<{ head: Seq }>
  pending(q: { bound: EngineId; since: Instant }): AsyncIterable<{ runId: RunId; after: Seq }>   // the reconciliation sweep's source (P-search)
}
declare function createDurableRuntime(deps: {
  ledger: Ledger; effects: (w: RunWriter, lease: RunLease) => EffectGate; drive: RunDriver   // RunDriver: the kernel, or a hand-rolled loop's step
  computeFence?: ComputeFence; holder: (s: EngineStepRef) => LeaseHolder; leaseMs?: number
}): DurableRuntime
interface RunDriver { step(run: RunState, gate: EffectGate, o: { until: Instant; signal: AbortSignal }): Promise<'wait' | 'continue' | 'terminal' | { dispatch: EffectOrdinal[] }> }

// @scope/engine-<name> — one package per engine (U1 P1, P7: the vendor SDK is an optional peer)
interface EngineAdapter {
  readonly id: EngineId; readonly capabilities: EngineCapabilities
  attach(run: RunId, o?: { mode?: 'driver' | 'effects'; queue?: string }): Promise<EngineBinding>   // idempotent: the engine workflow id is derived from runId
  wake(run: RunId, after: Seq): Promise<void>                       // at-least-once; the payload is { runId, after }
  cancelStep?(prev: EngineStepRef): Promise<'cancelled' | 'unsupported' | 'unreachable'>   // compute-fencing aid (§5.6)
  detach(run: RunId, reason: 'migrate' | 'closed'): Promise<void>  // ends the engine workflow; records engine.binding.released
  worker(runtime: DurableRuntime, o?: { queues?: string[] }): EngineWorker   // registers the driver loop and steps with the engine
  driverDefinition(): unknown                                       // the engine-native workflow, so an existing app can call it as a child
}
interface EngineBinding { engine: EngineId; adapter: { package: string; version: SemVer }; workflowRef: string; mode: 'driver' | 'effects'; capabilities: Digest }
type EngineAdapterError =
  | { code: 'engine-adapters/payload_refused'; field: string; bytes: number }    // §5.8 rule 1
  | { code: 'engine-adapters/vendor_sdk_missing'; peer: string }                 // U1 P7
  | { code: 'engine-adapters/binding_conflict'; current: EngineBinding }        // REQ-RUN-514
  | { code: 'engine-adapters/capability_unsupported'; capability: keyof EngineCapabilities }
declare function createTemporalAdapter(config: { namespace: string; taskQueue: string }, deps: { client: unknown; workerModule: unknown }): EngineAdapter   // illustrative
```

**Standalone-adoption story 1 (a hand-rolled loop that adopts `ledger`, `effects` and one engine adapter, without the kernel or R5's scheduler).**

```ts
const ledger = await openLedger({ store: postgresStore({ url }) })                    // R2 server tier
const runtime = createDurableRuntime({
  ledger, effects: (writer, lease) => createEffectGate({ writer, reader: ledger.reader(), lease }),
  drive: { step: async (run, fx, { until }) => myLoopStep(run, fx, until) },          // the team's own loop iteration over the ledger fold
  holder: (s) => ({ host: os.hostname(), pid: process.pid, processStart, instance: `${s.engine}:${s.workflowRef}:${s.attempt}` }),
})
const temporal = createTemporalAdapter({ namespace: 'default', taskQueue: 'agents' }, { client, workerModule })
await temporal.worker(runtime).run()                                               // the team's existing Temporal worker process
const run = await ledger.createRun({ /* header, R2 §3.4 */ })
await temporal.attach(run.runId)                                                   // Temporal now wakes, retries and places the loop
```

- **What the loop gets:** durable wake-ups after crashes and timers, worker placement and the engine's operational tooling, while its record, fence, effect delivery and recovery stay Heniochos's. Its effects keep R3's per-class guarantees, and its engine history holds only identifiers.
- **What it loses** compared with R5's scheduler: one more service to run (F24).

**Standalone-adoption story 2 (a Heniochos run inside an existing engine application).** A Temporal or DBOS application calls `adapter.driverDefinition()` as a child workflow (`executeChild`, `DBOS.startWorkflow`), so an agent run becomes one durable child of the team's own workflow. It still keeps its own ledger, fence and recovery.

### 5.5 Effect delivery under an engine (FND-R3-003, R3 open question 11)

### F26 — Derivation: running the gate inside the engine step turns every engine's at-least-once step into R3's per-class delivery, provided effect outcomes return as values

**Claim:** If every external action runs through the `EffectGate` inside the engine step that performs it, with the dispatch marker committed before the call, and the gate returns effect outcomes as values rather than throwing them, then any re-execution of that step by any engine re-enters the gate. The gate then sees its own records: a settle (served), a marker without a settle (in doubt: R3's recorded plan, so re-execute for `observe` and `idempotent`, probe, compensate or `unknown` for at-most-once classes), or neither (dispatch attempt 1). Engine retries therefore never re-dispatch an at-most-once effect without evidence, whatever the engine's retry budget, and they are needed only for infrastructure failures (lease held, ledger unavailable), which re-enter the same way.
**Status:** VERIFIED as a derivation; the gate's behaviour on re-entry is R3's fixture-verified recovery (R3 F4); an engine-level run of it is AC-R6-1 (not run)
**Evidence class:** derivation; inspected-code (precedent)
**Evidence:**
- R3 §3.3, §4.2, §6.2 (CG-2 before the call; per-class doubt actions; recovery as the first thing after any start) and R3 F4 (the crash matrix, 465 of 465 runs).
- Every engine re-runs an interrupted step: F3, F7, F10, F14, P7 F27, F21. The docs of three tell users to make steps idempotent for this reason (DBOS architecture page via R1 F6; Inngest, F14; Cloudflare, F21).
- K1 REQ-KRN-117 (tool errors are results the model sees, not retries) and R3 §4.3 rule 5 (no retry of a settled `tool_error` by default).
- Precedent: Mastra's Inngest adapter runs "each attempt [as] its own step.run() that fails as NonRetriableError, so Inngest never retries step code; this loop owns the retries" (F28).
- Argument against a separate marker step: a marker committed in step A and a call made in step B leave the same "marker durable, call maybe started" window as a marker and call in one step, so the extra step adds an engine round trip and history events and buys nothing. The marker's position after every wait (R3 F1) is kept because the wave is dispatched only after its waits end inside `advance` or `dispatchWave`.
**Retrieved:** derivation written 2026-10-26T06:07:03Z over reads in 2026-10-26T05:38:12Z–06:07:03Z
**Counter-evidence:** A tool implementation that throws instead of returning an outcome would hand failures to the engine's retry policy, and a retry would then re-enter the gate correctly but count against the engine budget; the gate must catch and convert, which is R3's `settle` contract. An engine that re-runs a step *concurrently* with a still-live attempt (Vercel's concurrent replays, F19) is covered not by this argument but by the lease (F27).
**Implication for the spec:** REQ-RUN-504, REQ-RUN-505, REQ-RUN-506. Adapters may still set a retry budget of 1 for at-most-once waves as defence in depth.
**Outline delta:** EXTENDS R3 open question 11 (answer: neither a marker step nor the engine's intent record; the Heniochos marker inside the step) and FND-R3-003 (engine mapping).

**The engine mapping of R3's delivery table** (FND-R3-003, R6 part):

| Class (R3 §4.2) | Delivery promised | Under every engine | Engine-specific note |
|---|---|---|---|
| `pure` | recompute; observation once | inside `advance`; no engine construct | — |
| `observe` | at-least-once execution; exactly-once observation | gate inside the step; a re-run re-executes as attempt n + 1 and the settle is served after it commits | engine retry budget is irrelevant to correctness |
| `idempotent` | at-least-once dispatch; effectively-once world change | gate inside the step; the ledger key is forwarded (REQ-RUN-506) | no engine hands a key to step code except Cloudflare Tasks (`${runId}:${name}`, P7 F2); never use engine step ids as keys |
| `compensable` | at-most-once; confirm or compensate on doubt | gate inside the step; a re-run finds the marker and probes or compensates as a new decided effect | never an engine rollback handler (F21); Temporal's `SCHEDULE_TO_START` can corroborate "never delivered" (F3) |
| `irreversible` | at-most-once; confirm on doubt | as `compensable`, without compensation; `unknown` surfaced | the same |
| Model calls (R3 F15, R4 RM1–RM3) | served once recorded; a cut-off call re-sent by the retry policy | inside `advance`; a re-run of `advance` reconstructs the cut-off call (R4 §3.3 step 6) | — |

### 5.6 Leases, fences and compute fencing under an engine

### F27 — Derivation: an engine step must take the Heniochos run lease for as long as it writes, because engines either do not fence or fence only their own history, and compute fencing must fall back to recorded deadlines where an engine cannot stop a stale attempt

**Claim:** Each engine step that writes to the ledger acquires the run lease (R3 §5.2) at its start and releases it at its end. A step that finds a live holder returns `held`, and the engine retries it with backoff. A step that takes over an expired lease first stops the previous attempt through the engine where the adapter's capability allows: a heartbeat cancellation (Temporal), the attempt signal (Restate) or the cancel signal (DBOS, same process). Otherwise it waits for the deadlines recorded on in-flight at-most-once markers before recovering them (R3 §5.5). No engine fence substitutes for the ledger fence.
**Status:** VERIFIED as a derivation over code-read engine mechanisms; not exercised under an engine
**Evidence class:** derivation
**Evidence:** Vercel's runtime sends no fence and tolerates concurrent replays (F18, F19); Temporal's `range_id`, Restate's epoch and DBOS's `owner_xid` fence the engine's own history, not Heniochos's store (R1 F1, F4, F6); cancellation reaches only heartbeating Temporal activities (F3), Restate attempts through a signal the closure does not receive (F10), DBOS steps through signals without termination (F7), and nothing documented for Inngest or Cloudflare. R3 F6 measured what happens without compute fencing: a probe-based recovery applied a compensable effect twice in 5 of 5 runs. R3 §5.3 records every takeover as `ledger.run.resumed { reason }`, and a clean step end is the `released` reason, so a handoff between engine steps costs one event and no wait.
**Retrieved:** derivation written 2026-10-26T06:07:03Z
**Counter-evidence:** Holding the lease per step adds an event per engine step (§5.10). R4's crash-loop guard counts `ledger.run.resumed` events since the last progress fact (R4 §3.3 step 4), so a run woken repeatedly by signals that change nothing (a poll that finds an approval still pending) would be parked after five wakes unless handoffs are excluded; that needs a ruling (open question 1).
**Implication for the spec:** REQ-RUN-507, REQ-RUN-508, REQ-RUN-514, REQ-RUN-521. The lease's holder identity carries the engine step reference so that a takeover can name what it fenced.
**Outline delta:** EXTENDS R3 §5 (leases) to engine-driven runs.

- **Lease length.** `leaseMs` stays R3's (30 s locally; the server's from L5 and U4). The timer heartbeat runs inside the step, and on Temporal the same timer also sends the activity heartbeat, so a lost server connection shows up as a cancellation (`TIMED_OUT`, F3) at about the same time as a lost lease.
- **Double drivers.** A run bound to an engine is skipped by R5's waker (REQ-RUN-514). If both run anyway, the fence lets one write and the other gets `held`.

### 5.7 Data model and ledger events

| Kind | Owner | When | Key payload | Group | Durability / retention | Tier |
|---|---|---|---|---|---|---|
| `engine.binding.bound` | engine-adapters | `attach`, and on rollover to a new engine execution | `EngineBinding` (engine, adapter package and version, `workflowRef`, mode, capabilities digest), `previous?: workflowRef` on rollover | own group, under the lease | dur / audit | C2 |
| `engine.binding.released` | engine-adapters | `detach`, run close, or the adapter observing that the engine terminated the workflow | `workflowRef`, `reason: 'migrate' \| 'closed' \| 'engine_terminated'` | own group | dur / audit | C2 |
| `ledger.run.resumed` (R3 §5.3, R4 §3.3), extended | ledger (field owned by engine-adapters) | each engine step's lease acquisition | adds `via: EngineStepRef`; `reason: 'released'` for a clean handoff | R3's | as R3 | C2 |

- **Nothing else is mirrored.** Engine history events (scheduled, started, completed) are not copied into the ledger. The binding is enough to correlate a run with its engine execution, and T1 can link engine spans through it.
- **Payload schemas** (`heniochos/engine-binding@1`). `AdvanceInput`, `AdvanceResult`, the wake signal `{ runId, after }` and the driver's return value are closed TypeBox schemas in `contracts/run`, each with a byte cap (proposal: 4 KiB). They carry no `ArtifactRef` and no free text.

### 5.8 Authority and security obligations (Q-48, S4 §5)

1. **No captured content in an engine.** Inputs, outputs, signals, events, failures, search attributes, memos and logs written through the adapter contain only the closed schemas of §5.7. The adapter validates them and refuses anything else with `payload_refused`, failing closed. Engine encryption is therefore never a confidentiality boundary Heniochos relies on, whether it is Temporal's codec with plaintext failures (F4), DBOS's serializer and Conductor (F5, F7), Inngest's static key (F15), Vercel's plaintext self-host Worlds (F17) or Cloudflare's undocumented storage (F20). The keys of S4 §5.2 never reach an engine process unless it is also the scope's content writer, and the content writer is always the step's Heniochos code, never engine code.
2. **Typed failures only.** A failure that crosses into the engine is an `EngineAdapterError` or a Heniochos error code with a ledger position, never a tool's or model's message text (REQ-RUN-510).
3. **Engine operators are not principals.** Signals and events are wake-ups. Inputs, approvals and cancellations enter through Heniochos channels and `DecisionPoint` (S3), so an engine UI user who sends a signal can only wake a run. A Temporal reset, a DBOS fork, Restate restart-as-new, an Inngest replay or a Cloudflare restart re-runs driver steps that fold the same ledger. They neither rewind nor fork a Heniochos run, because forks are R4 M3 new runs (REQ-RUN-513).
4. **Engine credentials are secrets.** mTLS keys, API keys, signing keys and database URLs for engines are S4 secret records reached through the broker (S4 §3), never placed in a model's context or an engine payload.
5. **No engine compensation.** An adapter never registers engine rollback handlers for Heniochos effects (F21).
6. **Telemetry defaults.** Heniochos-documented deployments turn off engine telemetry that reports usage externally (Restate's Scarf telemetry, F9) (REQ-RUN-519).

### 5.9 State transitions

One run under an engine:

```mermaid
stateDiagram-v2
  [*] --> unbound: ledger.createRun
  unbound --> bound: attach (engine.binding.bound)
  bound --> stepping: wake / start
  stepping --> waiting: advance -> wait (lease released)
  waiting --> stepping: engine timer or signal {after}, or sweep
  stepping --> stepping: advance -> continue | wave done
  stepping --> held_retry: advance -> held (live lease)
  held_retry --> stepping: engine backoff
  stepping --> terminal: advance -> terminal | refused
  bound --> detached: detach (engine.binding.released)
  waiting --> detached: detach (migrate to R5's waker)
  detached --> bound: attach (another engine or adapter)
  terminal --> [*]
```

One engine step:

```mermaid
stateDiagram-v2
  [*] --> acquiring: step starts (engine attempt k)
  acquiring --> held: live holder -> return held
  acquiring --> fencing: took over an expired lease
  acquiring --> working: released lease or fresh run
  fencing --> working: cancelStep ok, or recorded deadlines passed
  working --> working: R4 resume (if resumed), R3 recovery, kernel slice
  working --> releasing: wait | continue | terminal | dispatch
  working --> lost: lease lost -> hard stop (R3 §5.4)
  releasing --> [*]: return AdvanceResult
  lost --> [*]: throw retryable (engine retries; the next attempt re-enters)
  held --> [*]
```

### 5.10 Resource expectations

- **Ledger.** One `ledger.run.resumed` per engine step (about R2 F11's event sizes) plus a lease compare-and-set at acquisition and release. Lease renewals are not events (R3 §5.2). The binding costs one event per attach or rollover.
- **Engine.** The adapter adds one step per `advance`, plus one per wave in mode E. On Temporal each activity adds history events (scheduled; started, transient with retries, F3; completed), plus workflow-task events. Against the 51,200-event limit with continue-as-new suggested from 4,096 events (R1 F2), a driver should roll over every few hundred advances. On the Vercel World a step costs three events of a 25,000-event budget (R1 F14), and Cloudflare allows 10,000 steps by default (F20). These are derivations; per-advance cost is OBS-R6-002.
- **Latency.** One lease round trip per step (sub-millisecond to a few milliseconds on R2's measured tiers, R2 F4) plus the engine's step dispatch. Engine dispatch latency was not measured.

### 5.11 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-R6-1 | R3's crash matrix (93 executable cells) run through each adapter's driver on the engine's local or development server, killing the worker at each boundary, reaches the same states, attempts and world counts as R3's fixture | fixture-verified | C2 (Temporal, DBOS); C3 (others) |
| AC-R6-2 | A concurrent-resume storm in which the engine delivers `advance` for one run to four workers at once leaves one settle per effect, dense positions and fence-consistent events (R3 AC-R3-12 under an engine) | fixture-verified | C2 |
| AC-R6-3 | A canary scan after a run whose tools return known canary strings finds none of them in the engine's stored state: Temporal history export, DBOS system tables, Restate `sys_journal`, the Inngest state store, Vercel World events | fixture-verified | C2 (per adapter) |
| AC-R6-4 | Dropping every engine wake signal for a run delays it by at most one sweep interval and loses no input | fixture-verified | C2 |
| AC-R6-5 | An engine-side reset, fork or restart of the driver (Temporal reset, DBOS fork, Restate restart-as-new) changes no ledger fact and re-dispatches no effect without evidence | fixture-verified | C2 |
| AC-R6-6 | Resuming a pinned run on changed kernel code under each engine, Inngest included, ends with `refused/resume_code_mismatch` and appends nothing (R4 §3.3 step 1) | fixture-verified | C2 |
| AC-R6-7 | Two `advance` attempts racing for one run produce one `held` and no duplicate append; a holder blocked past its lease is taken over and its next marker append is refused `superseded` | fixture-verified | C2 |
| AC-R6-8 | Each adapter's declared `EngineCapabilities` values are checked by kit probes (for example, cancellation reaches a heartbeating step on Temporal; no cancellation reaches an Inngest step) | fixture-verified | C2 |
| AC-R6-9 | The dependency closure of each first-party adapter contains only L3-admitted OSI licences; `@dbos-inc/dbos-enterprise` and any engine server are absent | engineered (CI check) | C2 |
| AC-R6-10 | Standalone stories 1 and 2 (§5.4) compile and run against the Temporal development server and against DBOS with Postgres | live-executed | C2 |
| AC-R6-11 | A run driven by an engine for 1,000 advances rolls its engine execution over before the engine's limit, with one `engine.binding.bound { previous }` per rollover and no new Heniochos run | fixture-verified | C2 |

### 5.12 Producers and consumers

- **Producers.** Adapters write `engine.binding.*` and the `via` field. The `DurableRuntime` (kernel, effects, ledger) writes every other kind exactly as without an engine.
- **Consumers.** R4's resume reads the binding to know whether a run has a driver. R5's waker skips bound runs. U4's server routes wakes to `adapter.wake`. T1 links engine spans through the binding. L5 documents the topologies. X2's scenario S-a (crash with irreversible effects) can be walked with an engine in place.

### 5.13 Failure and recovery

| Failure | What happens | Recovery |
|---|---|---|
| Worker crash in `advance` or `dispatchWave` | Engine retries the step (at-least-once) | The next attempt takes the lease (expired, or dead holder on the same host), runs R4 §3.3 and R3 §6.2; at-most-once in-doubt effects follow their plans |
| Engine double delivery or concurrent replay (F19) | Two attempts race | One holds the lease, the other returns `held`; the fence refuses any stale append |
| Engine unavailable | Runs stop advancing; the ledger is intact | `detach` (or an operator) moves runs to R5's waker; the binding release prevents two drivers |
| Engine drops history (retention, F20; Restate 24 h, R1 F5) | Nothing Heniochos needs is lost | The sweep re-attaches by run id (attach is idempotent) |
| Wake lost | Run waits | Sweep |
| A payload would carry content | `payload_refused` | A bug: fail the step as non-retryable and surface it; never weaken the guard |
| Kernel code changed under a pinned run | `advance` returns `refused` | R4's re-plan fork (R4 §3.4) |
| Engine limit approached | — | Continue-as-new or rollover (REQ-RUN-515) |
| Lease lost mid-step | R3 §5.4 hard stop | The engine retries; the next attempt re-enters |

### 5.14 Tier hypothesis, build round and theses

- **Tier.** §4.1: nothing at C0 or C1. At C2, the SPI, the kit, `engine-temporal` and `engine-dbos`. At C3, `engine-vercel-workflow`, `engine-restate`, `engine-inngest` and mode E. At C4, the Cloudflare deployment target.
- **Build round.** Adapters come after the self-host server tier (U4, `ledger-postgres`) and R5's waker exist, because they are an alternative to that waker and are tested against the same conformance kit. X4 places the round.
- **Theses.**
  - **T1 (one logical ledger): supports.** Engines become drivers over one record instead of second records (F22).
  - **T7 (library of parts): supports.** An adapter is an extension satellite with two standalone stories (§5.4).
  - **T8 (integration as moat): supports.** Teams keep the engine they run (F24 counter-evidence).
  - **T2 (enforced safety by default): supports.** There is no content and no authority in any engine (§5.8).
  - **T10 (a small live core first): supports.** No engine is in C0.
  - **T9 (TS-first is viable for systems layers): mixed.** DBOS, Vercel Workflow and the Inngest SDK are TypeScript engines, which supports it. Temporal's TypeScript worker depends on a native Rust core and Restate's SDK on a WebAssembly core (F2, F8), so the most mature engines' TypeScript surfaces are not pure TypeScript, which weakens it.

## 6. Routed findings: dispositions

Each row was read in full as its latest `findings.csv` row (`grep '^<id>,' … | tail -1`). The superseding rows are in "Proposed register entries".

| Finding | Disposition | Where in this note | Proposed superseding row |
|---|---|---|---|
| FND-P7-010 (OL-060 verdicts; R6 part: "Vercel Workflow = optional engine adapter + steal design") | **resolved here (R6 part); row stays open.** Verdict kept and sharpened: an optional first-party driver adapter at C3, conditional on OBS-R6-001. The other landings are accepted units: P12 (§6 durable-execution row; §7.1) and H1 (F18, HarnessV1 rejected as a dependency, interop export later) cover their parts; A1's part was not confirmed, because `docs/research/A1_artifacts/named-project-coverage.csv` has no Cloudflare or Vercel row (grep) | §2.5 (F16–F19), §4.1 | disposition `open`; landing keeps "A1 named-project coverage; P12; H1" and adds "R6 part landed at R6 §4.1 (Vercel Workflow: optional C3 driver adapter)" |
| FND-P1r1-004 (evented duplicate-delivery fence; R6 part: scheduler and engine adapters) | **resolved here (engine-adapters part); scheduler part routed onward to R5.** The engine-adapter part is REQ-RUN-504, -506 and -507: keys from ledger identity, not transport or engine step ids, and the lease and fence refuse unfenced concurrent writers. R3's part is covered by R3 F5, §4.4 and §5.3–§5.4 (read). The waker for self-hosted runs is R5's | §5.5, §5.6 | disposition `defer`; landing "R5 (scheduler part: dedupe from ledger identity and refusal of unfenced multi-worker waking); R6 engine-adapters part landed at R6 §5.5–§5.6 (REQ-RUN-504, -506, -507); R3 part covered at R3 F5, §4.4, §5.3–§5.4; REQ-POS-903" |
| FND-R1-005 (Vercel in-band fence not sent at PIN-022; race harness in repo) | **resolved here.** At `vercel/workflow@9d0f748a1ccc` the runtime still sends no fence and the race section is unchanged; the adapter never relies on it | §2.5 (F18, F19), §5.6 (REQ-RUN-507) | disposition `accept`; landing "R6 part landed at R6 §2.5 F18–F19 and §5.6 (REQ-RUN-507); re-check OBS-R6-001 (X5)" |
| FND-R1-011 (Restate server BSL 1.1; the spec copies nothing) | **resolved here.** The licence was re-read at the pin with its grant scenarios; the adapter depends on the MIT SDK only, the server is never bundled or copied, and the tier is C3 | §2.3 (F8), §4.1, REQ-RUN-517 | disposition `accept`; landing "R6 part landed at R6 §2.3 F8 and §4.1 (C3 extension, SDK-only; REQ-RUN-517); grant reading for L4 (R6 open question 3)" |
| FND-R3-003 (delivery per class; R6 part: the engine mapping) | **resolved here (R6 part); row stays open** for O1's spec text (O1 not yet run) | §5.5 (F26 and the mapping table) | disposition `open`; landing "O1 (spec text); R6 engine mapping landed at R6 §5.5 (F26; REQ-RUN-504, -505)" |

Counts: resolved here 5 (two closed as `accept`, two with the row kept `open`, and one deferred with its remaining part routed onward to R5); out of scope 0.

## 7. Observation obligations: readout

| Obligation | Question (abridged) | Readout at `vercel/workflow@9d0f748a1ccc` | Status |
|---|---|---|---|
| OBS-P7-002 (owner R6) | Has the `CORRUPTED_EVENT_LOG` step-storm race on world-postgres been fixed, and are per-run serialised replays the default in any World? | (1) **No evidence of a fix.** The maintainers' `AGENTS.md` race section is byte-identical to PIN-022 and still reports 8 of 18 `step-storm` attempts corrupted on world-postgres "while a fix is in flight"; no commit since PIN-022 names the race. (2) **No World serialises by default.** The `maxConcurrency` capability is declared only by world-vercel; the core runtime "does not yet take any fast path" from it; the published Vercel World page says `WORKFLOW_SEQUENTIAL_REPLAYS` is "off by default" (F19). The optional storm run was not authorised and not run | **satisfied** (both parts answered by the required code and docs reading); the follow-up re-check is OBS-R6-001 (X5) |
| OBS-R1-003 (owner R6) | Does the runtime send `expectedSeqInBand` at a later pin, and does the hosted Vercel World enforce it? | (1) **No.** `interfaces.ts` is byte-identical and still says "the runtime does not send the fence yet"; no core file references the fence at either commit. (2) **Docs only.** The open-source world-vercel client declares `inBandFence: true` and states that the backend fences sealed-log runs (spec ≥ 7) with 412 `in-band-superseded`; the published Vercel World page does not mention the fence; the backend itself is closed (F18) | **satisfied**; re-check in OBS-R6-001 |

New obligations (rows in "Proposed register entries"):
- **OBS-R6-001 (owner X5).** At the X5 delta pin of `vercel/workflow`, does the runtime send the in-band fence? Are per-run serialised replays the default in any World? Has the `step-storm` section of `AGENTS.md` changed? A local storm run is optional and needs authorisation. This blocks promoting `engine-vercel-workflow` from C3 to C2.
- **OBS-R6-002 (owner L7).** Measure per-`advance` overhead: ledger events and bytes, engine history events, and added latency. Run AC-R6-1 and AC-R6-3 for the Temporal and DBOS adapters on the Temporal development server and on DBOS with Postgres. This blocks the C2 adapters' acceptance layer and REQ-RUN-515's rollover thresholds.
- **OBS-R6-003 (owner L3).** Read three licence texts before admitting the adapters' dependencies: `temporalio/sdk-rust` at the submodule commit inside the published `@temporalio/core-bridge`; the `restate-sdk-shared-core` 8.1.0 crate; and the "DBOS Conductor Software License" text, to confirm that the MIT DBOS SDK does not pull it in. This blocks AC-R6-9.

## 8. Answers to open questions addressed to R6

### F28 — P1r1 follow-ups: Mastra's Redis and Valkey transports lease with a TTL key and keep a bounded, approximate stream history; Mastra's Inngest adapter owns its retries and its Temporal adapter is experimental

**Claim:** At PIN-001:
- `RedisStreamsPubSub` and `ValkeyStreamsPubSub` implement `LeaseProvider`. `acquireLease` is an atomic `SET NX PX` that refreshes the TTL for the same owner, which is a time lease with no monotonic generation.
- The Redis transport trims each stream approximately with `MAXLEN ~` 10,000 by default, applies an idle TTL, and `trimTopic` deletes one run's entries with `XDEL` after paging `XRANGE`.
- Mastra's Inngest execution engine runs each attempt as a `step.run()` that fails as `NonRetriableError`, "so Inngest never retries step code; this loop owns the retries", and returns a failed result instead of rethrowing.
- `@mastra/temporal` is "Experimental … not ready for production use yet".
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs (README at pin)
**Evidence:**
- `mastra-ai/mastra@bb9afad45846:pubsub/redis-streams/src/index.ts#L212-L212` (`implements LeaseProvider`); `mastra-ai/mastra@bb9afad45846:pubsub/redis-streams/src/index.ts#L998-L1003` (`SET NX PX`; "Idempotent for the same owner"); `mastra-ai/mastra@bb9afad45846:pubsub/valkey-streams/src/index.ts#L163-L163` and `mastra-ai/mastra@bb9afad45846:pubsub/valkey-streams/src/index.ts#L814-L814` (the same for Valkey).
- `mastra-ai/mastra@bb9afad45846:pubsub/redis-streams/src/index.ts#L133-L138` (`maxStreamLength`, "MAXLEN ~ N … Defaults to 10_000") and `mastra-ai/mastra@bb9afad45846:pubsub/redis-streams/src/index.ts#L943-L952` (`trimTopic` deletes a run's entries by `XDEL`).
- `mastra-ai/mastra@bb9afad45846:workflows/inngest/src/execution-engine.ts#L118-L123` and `mastra-ai/mastra@bb9afad45846:workflows/inngest/src/execution-engine.ts#L138-L152` (the retry loop owned by Mastra); `mastra-ai/mastra@bb9afad45846:workflows/temporal/README.md#L3-L5` (docs at pin).
**Retrieved:** 2026-10-26T06:00:52Z–06:01:52Z
**Counter-evidence:** The Redis lease's TTL is renewed by its holder (P1r1 F6: renewal at TTL/3), which narrows the window, but a holder paused past its TTL can still act; it is Kleppmann's case (R3 F6 via A4 F18). The stream history is trimmed opportunistically, so its depth is not a contract.
**Implication for the spec:** These are the answers to P1r1's routed items. A retaining transport gives Mastra at most a bounded, approximate, best-effort per-run message history, not a replayable record, which confirms P1r1 F1 and REQ-POS-900's "transport messages are wake-ups only". A TTL lease without a generation is not a fence, which is why REQ-RUN-507 uses the ledger fence. Framework-owned retries are the precedent for F26.
**Outline delta:** EXTENDS P1r1 F6 (the Redis and Valkey transports do implement leasing, without a fence token).

### 8.1 Questions and deferrals from accepted notes

| Source | Question or deferral (abridged) | Answer |
|---|---|---|
| R3 open question 11 | Map effects onto engine steps by §4.3's table: does an at-most-once effect need a marker step or the engine's own intent record? | **Neither:** the Heniochos marker inside the step that makes the call, with outcomes as values, so engine re-runs re-enter the gate (F26, §5.5). The engine's record corroborates only (Temporal `SCHEDULE_TO_START`, F3) |
| P7 open question 4 | Is Vercel Workflow robust enough under concurrent resumes to be an engine-adapter target? | **As a driver, yes; as a source of single-writer safety, no.** The race is still reported, serialisation is opt-in, and the fence is not sent (F18, F19). The adapter is acceptable only because the ledger lease and fence guard every write (F27), so it is placed at C3 with OBS-R6-001 |
| P1r1 open question 1 | Does a retaining transport give Mastra a de facto per-run message history? | Bounded and approximate only (`MAXLEN ~` 10,000, idle TTL, `trimTopic` by run); not a replayable record (F28) |
| P1r1 "What I did not examine" | The Inngest engine (`workflows/inngest`); Redis and Valkey leasing | Read in part: framework-owned retries; TTL leases without generation (F28) |
| R4 "What I did not examine" | Temporal's and Restate's replay and versioning documentation; Restate's SDK-side journal-mismatch detection | Temporal: patches, deployments `PINNED` / `AUTO_UPGRADE` (F4). Restate: immutable deployments, RT0016, pause-and-resume, `onJournalMismatchErrors` in the SDK over the WebAssembly core (F11). The detection algorithm lives in the shared-core crate, not read |
| R1 "What I did not examine" | Temporal versioning (R6) | F4 |
| R1 | Restate SDK-side journal-mismatch detection (R4, R6) | F11 (located, not read) |
| R1 | DBOS's retention sweep routine; Conductor | The retention round runs through the Conductor connection of the proprietary enterprise package; nothing in the MIT tree performs it (F5) |
| R1 | Cloudflare's single-instance and storage-durability guarantees | Not documented in the Workflows pages read; the instance id is unique and never reused (F21). Durable Object guarantees were not re-read (What I did not examine) |
| R1 | The hosted Vercel World and whether the runtime will send the fence | F18 (OBS-R1-003) |
| R1 | Registry and release checks for adopted engines | Release relationships are in each dossier header; cited SDK constructs are present at the latest release tags of Temporal (`v1.24.0`), DBOS (`v5.3`) and Restate (`v1.17.4`); Inngest-js and Vercel pins are release commits |
| R1 | Temporal Cloud and Restate Cloud published limits | Not read: self-hosting is what the brief asks, and the C2 adapters target self-hosted engines (What I did not examine) |
| P12 §6 | Other R6 candidates (Absurd, pgtask, Resonate, Golem, Prefect, the MAF Durable Task extension, LangGraph JS as an engine) | Not examined; deferred to X5's landscape delta. Each would be judged by the same capability record (REQ-RUN-509) |

## Question coverage

| # | Unit question, deliverable or item (abridged) | Answered in | Status |
|---|---|---|---|
| Q1 | For Temporal, DBOS, Restate, Inngest, Vercel Workflow and Cloudflare: licence compatibility with Apache-2.0 embedding, embedding model, effect-semantics mapping, operational burden | §2.1–§2.6 (F1–F21), §3.1–§3.2 | answered |
| Q2 | Does the Q-8 hypothesis hold; which adapters belong to which tier? | §4 (F25), §4.1 | answered: confirmed and sharpened; tiers C2/C3/C4 |
| D | Evaluation note with a licence / semantics / ops matrix and a Q-8 verdict | §3, §4 | answered |
| A | Licence claims cite primary licence files at a pin | F1, F5, F8, F12, F16, F20 (licence files at the pins); F5 also cites registry metadata and docs for the closed Conductor | answered, with three dependency licence texts not read (OBS-R6-003) |
| OL-009 | Include durable execution | F25, §5 | answered (adapters as drivers over R2–R4's own semantics) |
| OL-025, OL-088 | Q-8 tested; confirmed or revised | F25 | answered: confirmed, five refinements; final confirmation at G2 / O5 |
| OL-110 | Non-goal: reimplementing durable engines; own the contracts and the ledger, adapt engines | F25 (refinement 5), §5.1 | answered |
| R | Routed findings FND-P7-010, FND-P1r1-004, FND-R1-005, FND-R1-011, FND-R3-003 | §6 | answered (five dispositions) |
| O | Obligations OBS-P7-002, OBS-R1-003 | §7 (F18, F19) | answered: both satisfied; follow-up OBS-R6-001 |
| RQ | Questions addressed to R6: R3 open question 11; P7 open question 4; P1r1 open question 1; deferrals from R1, R4 and P1r1 | §8 (F26, F28, F4, F11, F5) | answered, except Temporal Cloud and Restate Cloud limits and Cloudflare's Durable Object guarantees (not read; What I did not examine) |

## What I did not examine

- **Temporal.**
  - The Rust core (`temporalio/sdk-rust`, a submodule not checked out): its licence and its local timeout enforcement. Disposition: observation obligation OBS-R6-003 (licence; L3); the code is out of scope (the adapter treats Temporal's cancellation reach as declared, AC-R6-8).
  - Whether the server refuses a stale attempt's late completion. Disposition: out of scope, because the ledger fence, not Temporal's, guards Heniochos facts (F27).
  - Temporal Cloud's terms and limits. Disposition: out of scope (self-hosting is the brief's question).
  - The CLI development server's code. Disposition: deferred to L7, which uses it as a fixture (AC-R6-1).
- **DBOS.**
  - The Conductor licence text and the enterprise package's code. Disposition: OBS-R6-003 for the text; the code is proprietary and is not read under CONVENTIONS §8.6.
  - DBOS Cloud. Disposition: out of scope (hosted).
- **Restate.**
  - The `restate-sdk-shared-core` crate: the journal-mismatch algorithm and its licence. Disposition: OBS-R6-003 (licence); the algorithm is out of scope (the adapter relies on the documented `onJournalMismatchErrors` behaviour, F11).
  - Whether the server makes the `Run` command durable before the closure starts (F10 counter-evidence). Disposition: out of scope (the Heniochos marker makes it irrelevant, F26).
  - Cluster mode and Restate Cloud. Disposition: out of scope.
- **Inngest.**
  - The server's executor and state-store code; whether cancellation or `cancelOn` reaches a running step; the idempotency window; checkpointing internals; the `connect` protocol. Disposition: deferred to the C3 adapter's build and to L7's kit probes (AC-R6-8). The server is SSPL and was read only for its licence.
- **Vercel Workflow.**
  - Running without the compiler, and the queue-prefix adapter path (F17). Disposition: open question 5 (X3).
  - The QuickJS runtime and the hosted backend. Disposition: the hosted backend is docs-only; QuickJS is out of scope (the driver's history is small).
  - The local storm run. Disposition: not authorised here; observation obligation OBS-R6-001 (X5).
- **Cloudflare.**
  - The Workflows engine (closed) and its local emulation in Cloudflare's developer tooling. Disposition: docs-only by rule; the emulation is deferred to X4, should a C4 deployment target be planned.
  - Durable Object single-instance and durability guarantees (R1's deferral). Disposition: out of scope for the C4 target (P7 read them; the driver contract does not rely on them).
  - Payload encryption for Workflows. Disposition: out of scope (identifiers-only payloads, §5.8).
- **Other engines named as R6 candidates** (P12 §6; P5 F5): Absurd, pgtask, Resonate, Golem, Prefect, the MAF Durable Task extension, AWS Lambda durable functions and LangGraph JS as an engine. Disposition: deferred to X5 (landscape delta), using the capability record (REQ-RUN-509).
- **Mastra's Temporal and Inngest adapters** beyond the files cited in F28. Disposition: out of scope (prior art only).
- **Any measurement:** per-advance cost, engine dispatch latency, and the crash matrix under an engine. Disposition: observation obligation OBS-R6-002 (L7).
- **Server-side release checks.** The Temporal server lines are cited at the pin only, not at `v1.32.1`. Disposition: out of scope (they describe long-standing behaviour that the adapter treats as corroboration only).

## Open questions

No operator ruling is required, and no §Q row is proposed: Q-8's confirmation is part of the G2 readout (Q-22) that X3 prepares, and licence policy is L3's and L4's. Every question below names a unit that has not been accepted.

1. **X3 (with R4's accepted crash-loop guard): engine handoffs.** Should an engine step's lease acquisition after a clean release (`ledger.run.resumed { reason: 'released', via }`) be excluded from R4 §3.3 step 4's `resumesWithoutProgress`, so that wakes which change nothing do not park a run (REQ-RUN-521, F27)? R6 proposes yes: count only `lease_expired`, `holder_dead` and engine-retry acquisitions.
2. **X1 and X3: vocabulary and ownership.**
   - Register `engine.binding.bound`, `engine.binding.released`, the `via` field on `ledger.run.resumed` and `heniochos/engine-binding@1` (§5.7).
   - Place `EngineCapabilities`, `AdvanceResult` and the payload schemas in `contracts/run`.
   - Settle the `engine-adapters` part owner: U1 lists R3 (accepted) as provisional.
   - Confirm that T1's spans link to engine spans through the binding.
3. **L3 and L4: licence and dependency policy for adapters.**
   - Admitting the native `@temporalio/core-bridge` addon in a satellite (Q-46 constrains core parts only; U1 P1 and P7).
   - SDK-only adapters for engines whose servers are BSL 1.1 (Restate) or SSPL 1.0 (Inngest), and whether Heniochos documentation may describe running those servers.
   - The readings of Restate's Additional Use Grant and SSPL section 13 for a Heniochos self-host server that serves a team.
   - Run OBS-R6-003.
4. **R5: the waker and the sweep.**
   - R5's scheduler skips runs with an active `engine.binding.bound` (REQ-RUN-514).
   - It shares the reconciliation sweep's source (`DurableRuntime.pending`, REQ-RUN-512).
   - It owns FND-P1r1-004's scheduler part: dedupe from ledger identity, and no unfenced multi-worker waking.
5. **X3 (with the C3 adapter's owner): a lighter Vercel adapter.** Can a Heniochos driver consume its own queue prefix on a Vercel World, as the World's docs allow for "a durable agent harness" (F17), and so avoid the compiler step?
6. **X4: tiers and round.** Confirm §4.1: nothing at C0–C1; the SPI, kit, Temporal and DBOS at C2; Vercel Workflow, Restate, Inngest and the effects mode at C3; Cloudflare at C4. Place the adapters' build round after the self-host server and R5's waker.
7. **L5: deployment.**
   - Topologies with Temporal or DBOS beside the self-host server.
   - Engine credentials as S4 broker secrets.
   - Disabled engine telemetry by default (Restate's Scarf telemetry, REQ-RUN-519).
8. **W2: workflows.** Do W2's workflow graphs on the ledger run under an engine through the same driver contract (a graph step as an `advance` slice), or need a mapping of their own?
9. **X5: further candidates.** Screen Absurd, pgtask, Resonate, Golem, Prefect, the MAF Durable Task extension and LangGraph JS against `EngineCapabilities` (REQ-RUN-509), and run OBS-R6-001.

## Spec requirements emitted

Proposed, within REQ-RUN-500 … REQ-RUN-599. The ids used are 500–521 (22); 522–599 are unused.

- REQ-RUN-500 — Under any durable engine the ledger remains the only record of a run: no adapter makes an engine's journal, history or state store authoritative for a Heniochos fact, and losing an engine's state loses no fact. · engineered · C2 · F22, F25
- REQ-RUN-501 — Engine adapters are extension packages `engine-<name>` whose only Heniochos implementation edges are `effects` and `contracts` and whose engine SDK is an optional peer; no C0 or C1 package imports an engine SDK. · engineered (U1 graph check) · C2 · F23, F24, F25
- REQ-RUN-502 — An adapter's default mode is the driver mode: one engine workflow per run whose steps call `DurableRuntime.advance` and whose payloads carry only run ids, ledger positions, digests, wait descriptors and typed codes. · fixture-verified · C2 · F22, F26
- REQ-RUN-503 — Engine payloads (inputs, outputs, signals, events, failures, search attributes, memos) never carry captured content or credentials: the adapter validates each against a closed schema and a byte cap and refuses others with `engine-adapters/payload_refused`, failing closed. · fixture-verified (AC-R6-3) · C2 · F4, F5, F7, F15, F17, F22; Q-48
- REQ-RUN-504 — Every external action under an engine runs through the `EffectGate` inside the engine step that performs it, with the dispatch marker committed before the call; effect outcomes return as values, and engine retries cover only infrastructure failures and re-enter the gate. · fixture-verified (AC-R6-1) · C2 · F3, F7, F10, F14, F21, F26, F28
- REQ-RUN-505 — Under any engine an at-most-once effect is re-dispatched only on evidence, by the plan recorded on its intent (R3 §4.2); an engine's own delivery evidence may corroborate "never delivered" but never replaces the ledger marker. · fixture-verified · C2 · F3, F26
- REQ-RUN-506 — Adapters forward the ledger-derived idempotency key to keyed effects; engine identifiers (activity ids, step names, correlation ids, attempt numbers) are surface fields, never keys. · engineered · C2 · F3, F10, F14, F26
- REQ-RUN-507 — Each engine step that writes to the ledger holds the run lease for its duration and releases it at its end; a step that finds a live holder returns `held` and is retried by the engine with backoff; no engine fence substitutes for the ledger fence. · fixture-verified (AC-R6-2, AC-R6-7) · C2 · F18, F19, F27, F28
- REQ-RUN-508 — After taking over an expired lease, an adapter stops the previous attempt through the engine where its capability record declares a cancellation path, and otherwise waits for the deadlines recorded on in-flight at-most-once markers before any probe or re-dispatch (R3 §5.5). · fixture-verified · C2 · F3, F7, F10, F27
- REQ-RUN-509 — Each adapter declares an `EngineCapabilities` record (pre-dispatch record, crash delivery, retry scope, step cancellation, version pinning, single-writer model, payload codec, limits, licences, self-hostability), recorded by digest on `engine.binding.bound` and checked by the adapter kit. · fixture-verified (AC-R6-8) · C2 · F1–F21
- REQ-RUN-510 — Failures that cross into an engine carry only `EngineAdapterError` codes or Heniochos error codes with a ledger position, never a tool's or model's message text or stack trace. · fixture-verified · C2 · F4, F22
- REQ-RUN-511 — The driver's engine code (workflow function, step names) is owned and versioned by the adapter and stays replay-compatible across the adapter's minor versions; resuming a run on different kernel code is decided inside `advance` by R4's code check, for every engine, including engines that do not pin runs to code. · fixture-verified (AC-R6-6) · C2 · F4, F11, F15
- REQ-RUN-512 — An external input or approval answer is committed to the ledger through Heniochos's own channel before any engine wake is sent; engine signals and events carry `{ runId, after }` only, and a reconciliation sweep re-wakes runs whose ledger head is ahead of the position last reported to their engine. · fixture-verified (AC-R6-4) · C2 · F22, F28
- REQ-RUN-513 — Adapters never use engine-native reset, rewind, fork, restart-from-step or rollback features to change a Heniochos run; an engine-side reset re-runs driver steps that fold the same ledger, forks are R4 new runs, and compensation is a decided effect. · fixture-verified (AC-R6-5) · C2 · F21, F22
- REQ-RUN-514 — A run has at most one waker: binding it to an engine records `engine.binding.bound`, Heniochos's own scheduler skips bound runs, and detaching records `engine.binding.released` before another driver may adopt the run; the fence remains the safety net. · fixture-verified · C2 · F27
- REQ-RUN-515 — Adapters roll their engine execution over (continue-as-new or equivalent) before the engine's per-execution event or step limit, recording the successor on `engine.binding.bound { previous }` without creating a new Heniochos run. · fixture-verified (AC-R6-11) · C2 · F20, F22; R1 F2, F14
- REQ-RUN-516 — The adapter conformance kit runs R3's crash matrix, the concurrent-resume storm, the payload canary scan, the lost-wake, reset, code-mismatch, lease-race, capability and rollover checks (AC-R6-1 … AC-R6-8, AC-R6-11) against each adapter on the engine's local or development server. · fixture-verified · C2 · F26, F27
- REQ-RUN-517 — A first-party adapter's dependency closure holds only OSI-licensed packages admitted by L3; an adapter for an engine whose server or operations plane is BSL, SSPL or proprietary depends only on the engine's OSI SDK, never bundles or redistributes the server, states the server's licence in its documentation, and copies nothing from non-OSI code. · engineered (AC-R6-9) · C2 · F1, F5, F8, F12, F16, F20, F23
- REQ-RUN-518 — No engine adapter is part of C0 or C1; the SPI, the kit and the Temporal and DBOS driver adapters are C2; the Vercel Workflow, Restate and Inngest adapters and the effects mode are C3; Cloudflare Workflows is a C4 deployment target. · engineered (X4) · C2–C4 · F23, F24, F25
- REQ-RUN-519 — Heniochos-documented deployments that include an engine disable the engine's external usage telemetry by default. · engineered · C2 · F9
- REQ-RUN-520 — In the optional effects mode an adapter runs each dispatch wave as one engine step under the run lease, after `advance` has committed the wave's decide groups, so that waves can be routed to dedicated workers without changing R3's commit groups. · fixture-verified · C3 · F26, F27
- REQ-RUN-521 — An engine step's lease acquisition after a clean release is recorded on `ledger.run.resumed` with reason `released` and the engine step reference, and does not count toward the crash-loop guard; expiries, dead holders and engine retries do (pending X3's ruling, open question 1). · fixture-verified · C2 · F27

## Proposed register entries

The coordinator merges these; this worker edited no register.

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-R6-001,https://github.com/inngest/inngest/tree/3624c37d5285805d2a95efd0715e8913d5f81ae8,inngest/inngest (Inngest server) at default-branch HEAD,Inngest (GitHub),2026-10-26T05:51:37Z,inngest/inngest@3624c37d5285805d2a95efd0715e8913d5f81ae8,inspected-code,"New pin (repo not in the A2 manifest): HEAD by git ls-remote at 2026-10-26T05:51:37Z, commit 2026-10-23, after tag v1.49.0; partial clone ~/heniochos-audits/inngest__inngest left unchecked-out (vendor/ and ui/ in tree); only LICENSE.md read (git show)"
SRC-R6-002,https://github.com/inngest/inngest-js/tree/4c4e4e432efc8daa70d3411d8b4226dc9ddf2bf4,inngest/inngest-js (Inngest TypeScript SDK) release commit,Inngest (GitHub),2026-10-26T05:51:37Z,inngest/inngest-js@4c4e4e432efc8daa70d3411d8b4226dc9ddf2bf4,inspected-code,"New pin (repo not in the A2 manifest): HEAD by git ls-remote at 2026-10-26T05:51:37Z = release commit 'Release @latest (#1824)' (package inngest 4.26.0); partial clone ~/heniochos-audits/inngest__inngest-js detached at the pin; licence files, InngestFunction.ts, NonRetriableError.ts and middleware-encryption read"
SRC-R6-003,https://github.com/vercel/workflow/tree/9d0f748a1cccf67b275ad5b902123d6ca714c2c9,vercel/workflow at default-branch HEAD (obligation re-read),Vercel (GitHub),2026-10-26T05:55:19Z,vercel/workflow@9d0f748a1cccf67b275ad5b902123d6ca714c2c9,inspected-code,"Later commit than A2 PIN-022 (12 commits after it) for OBS-P7-002 and OBS-R1-003; objects fetched into the shared partial clone with --filter=blob:none, HEAD left at PIN-022; files read with git show; AGENTS.md, packages/world/src/interfaces.ts and LICENSE.md byte-identical to PIN-022"
SRC-R6-004,https://docs.temporal.io/self-hosted-guide/deployment,Deploying a Temporal Service,Temporal Technologies,2026-10-26T05:44:42Z,page as fetched (no version shown),official-docs,"Operational guidance for self-hosting; Temporal Cloud not covered"
SRC-R6-005,https://docs.temporal.io/develop/typescript/versioning.md,Versioning (TypeScript SDK),Temporal Technologies,2026-10-26T05:44:56Z,page as fetched (no version shown),official-docs,"Patching and Worker Versioning docs; answers R4's deferral of Temporal's versioning documentation"
SRC-R6-006,https://docs.dbos.dev/production/workflow-recovery,Workflow Recovery,"DBOS, Inc.",2026-10-26T05:47:59Z,page as fetched (copyright 2026),official-docs,"A first URL (/production/self-hosting/workflow-recovery) returned 404"
SRC-R6-007,https://docs.dbos.dev/conductor/overview,DBOS Conductor Overview,"DBOS, Inc.",2026-10-26T05:48:05Z,page as fetched,official-docs,"Plan names (Teams) are vendor-claim; Conductor code not read (proprietary)"
SRC-R6-008,https://docs.dbos.dev/conductor/self-hosting/hosting-conductor,Self-Hosting Guide (Conductor),"DBOS, Inc.",2026-10-26T05:48:13Z,page as fetched,official-docs,"States that self-hosted Conductor is proprietary and needs a licence key; the licence text itself was not fetched (OBS-R6-003)"
SRC-R6-009,https://registry.npmjs.org/@dbos-inc/dbos-enterprise/latest,npm registry document for @dbos-inc/dbos-enterprise,npm,2026-10-26T05:48:36Z,@dbos-inc/dbos-enterprise@5.3.0 (dist.shasum 540fa24767fe0e4736ba3f08337058aafa1f45fb),official-docs,"Registry metadata only (licence field: DBOS Conductor Software License); package not downloaded"
SRC-R6-010,https://docs.restate.dev/operate/versioning,Versioning,Restate,2026-10-26T05:50:27Z,page as fetched,official-docs,"Deployment pinning and journal-mismatch handling; the shared-core detection algorithm not read"
SRC-R6-011,https://docs.restate.dev/installation.md,Installation,Restate,2026-10-26T05:50:39Z,page as fetched,official-docs,"Single-node install; cluster operations beyond restatectl not read"
SRC-R6-012,https://www.inngest.com/docs/self-hosting,Self-hosting,Inngest,2026-10-26T05:53:18Z,page as fetched,official-docs,"inngest start is labelled beta single-node; production topologies beyond flags not read"
SRC-R6-013,https://www.inngest.com/docs/learn/how-functions-are-executed,Durable Workflows (how functions are executed),Inngest,2026-10-26T05:53:34Z,page as fetched,official-docs,"Execution model and idempotency advice; server internals not read"
SRC-R6-014,https://www.inngest.com/docs/learn/versioning,Versioning,Inngest,2026-10-26T05:53:40Z,page as fetched,official-docs,"States that resumed runs use the current code"
SRC-R6-015,https://useworkflow.dev/worlds/vercel,Vercel World,Vercel,2026-10-26T05:57:14Z,page lastUpdated 2026-10-23,official-docs,"Published form of docs/content/worlds/v5/vercel.mdx; hosted backend closed (docs-only)"
SRC-R6-016,https://developers.cloudflare.com/workflows/build/rules-of-workflows/index.md,Rules of Workflows,Cloudflare,2026-10-26T05:59:21Z,page Last updated Oct 15 2026,official-docs,"Closed engine: docs-only"
SRC-R6-017,https://developers.cloudflare.com/workflows/build/sleeping-and-retrying/index.md,Sleeping and retrying,Cloudflare,2026-10-26T05:59:36Z,page Last updated Sep 24 2026,official-docs,"Closed engine: docs-only"
SRC-R6-018,https://developers.cloudflare.com/workflows/reference/limits/index.md,Limits (Workflows),Cloudflare,2026-10-26T05:59:46Z,page Last updated Sep 21 2026,official-docs,"Contradicts the limits listed in cloudflare/agents docs/agents/workflows.md at PIN-020 (F20)"
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-R6-001,R6,major,"Licence matrix at the pins: Temporal server and SDK MIT; DBOS library MIT but Conductor (HA recovery, retention, dashboard) proprietary; Restate server BSL 1.1 (SDK MIT); Inngest server SSPL 1.0 with a 3-year Apache-2.0 grant (SDK Apache-2.0); Vercel Workflow Apache-2.0 (hosted World closed); Cloudflare Workflows hosted and closed (Agents SDK MIT)",open,"F1, F5, F8, F12, F16, F20 (licence files read at the pins); F23 (derivation)","L3 (dependency admission, OBS-R6-003); L4 (BSL grant and SSPL section 13 readings); X3 (G2 readout)",docs/research/R6_durable_engine_adapters.md#31-licence-and-embedding
FND-R6-002,R6,major,"Q-8 confirmed and sharpened: Heniochos owns the record, fence, lease, effect lifecycle, recovery and code check; an engine adapter is a driver (invocation, infrastructure retries, timers, signals, placement) that never holds captured content, authority or the record; no adapter at C0 or C1",open,"F25 (derivation over F1-F24, R3 F4, R1 F20, P5 F5, F28)","X3 (G2 readout, Q-22); O5 (final confirmation of Q-8)",docs/research/R6_durable_engine_adapters.md#4-the-q-8-verdict-and-tier-placement
FND-R6-003,R6,major,"No engine journal can be the record of a Heniochos run (retention, limits, keys, fences, pinning and intent records differ); engine payloads carry only run ids, ledger positions, digests, wait descriptors and typed codes",open,"F22 (derivation); REQ-RUN-500, -502, -503, -510, -512","X3; O1 (spec text)",docs/research/R6_durable_engine_adapters.md#33-findings-across-engines
FND-R6-004,R6,major,"Gate inside the engine step with the marker before the call and outcomes returned as values turns every engine's at-least-once step into R3's per-class delivery; engine retries cover infrastructure failures only; neither a separate marker step nor the engine's intent record is needed (answers R3 open question 11)",open,"F26 (derivation; precedent F28; R3 F4)","L7 (adapter kit, AC-R6-1); O1",docs/research/R6_durable_engine_adapters.md#55-effect-delivery-under-an-engine-fnd-r3-003-r3-open-question-11
FND-R6-005,R6,major,"Each engine step that writes to the ledger holds the run lease; a live holder yields held and engine backoff; compute fencing uses engine cancellation where declared, else recorded deadlines; engine handoffs would trip R4's crash-loop guard unless excluded",open,"F27 (derivation over F3, F7, F10, F18, F19, R3 F6); REQ-RUN-507, -508, -514, -521","X3 (ruling on the R4 crash-loop guard, R6 open question 1); L7 (AC-R6-2, AC-R6-7); R5 (waker skips bound runs)",docs/research/R6_durable_engine_adapters.md#56-leases-fences-and-compute-fencing-under-an-engine
FND-R6-006,R6,major,"Tier placement: none at C0-C1; engine-adapters SPI, kit, Temporal and DBOS driver adapters at C2; Vercel Workflow, Restate, Inngest and the effects mode at C3; Cloudflare Workflows as a C4 deployment target",open,"F23, F24, F25; REQ-RUN-518","X4 (tier ladder and build round)",docs/research/R6_durable_engine_adapters.md#41-tier-placement
FND-R6-007,R6,minor,"DBOS without Conductor recovers only the restarting executor's own pending workflows; Conductor (proprietary, licence key) supplies cross-executor recovery and retention; Conductor receives inputs and outputs unless metadata-only mode (paid)",open,"F5, F6 (code and docs at the pin)","L3 (exclude @dbos-inc/dbos-enterprise); L5 (DBOS topology beside the server tier)",docs/research/R6_durable_engine_adapters.md#22-dbos-transact
FND-R6-008,R6,minor,"Inngest resumes in-flight runs on the current code, matching steps by ID (no version pinning), retries per function rather than per step, and encrypts with one static key; adapters must enforce R4's pinned check themselves",open,"F14, F15 (SDK code and docs)","L7 (AC-R6-6, AC-R6-8); X5",docs/research/R6_durable_engine_adapters.md#24-inngest
FND-R6-009,R6,minor,"Vercel Workflow at 9d0f748a1ccc: the runtime still sends no in-band fence, the step-storm CORRUPTED_EVENT_LOG section is unchanged, serialised replays are opt-in on the Vercel World only, adopters need the compiler, and the self-host Worlds store payloads in plaintext",open,"F17, F18, F19 (code and docs at PIN-022 and 9d0f748a1ccc)","X5 (OBS-R6-001); X4 (C3 placement)",docs/research/R6_durable_engine_adapters.md#25-vercel-workflow
FND-R6-010,R6,minor,"The Temporal TypeScript worker loads a native Neon addon built from the temporalio/sdk-rust submodule, whose licence was not read; it can live only in a satellite (Q-46 binds core parts)",open,"F1, F2","L3 (admission; OBS-R6-003)",docs/research/R6_durable_engine_adapters.md#21-temporal
FND-R6-011,R6,minor,"Restate is one self-contained server binary that pushes to registered endpoints and sends anonymized usage telemetry unless DO_NOT_TRACK=1; it fits only the self-host server tier",open,"F9 (docs and SDK code)","L5 (topology and telemetry default, REQ-RUN-519)",docs/research/R6_durable_engine_adapters.md#23-restate
FND-R6-012,R6,minor,"Cloudflare Workflows is hosted-only and closed; steps are at-least-once with 5 default retries and rollback handlers; the Agents SDK's in-repo Workflows limits contradict Cloudflare's limits page",open,"F20, F21 (Agents SDK code and docs; product docs)","X4 (C4 deployment target); X5",docs/research/R6_durable_engine_adapters.md#26-cloudflare-workflows-and-the-agents-sdk
FND-R6-013,R6,note,"Mastra's Redis and Valkey transports lease with SET NX PX (no generation) and keep only a bounded approximate stream history (MAXLEN ~ 10000, idle TTL, trimTopic by run); Mastra's Inngest adapter owns its retries with non-retriable attempts (answers P1r1 open question 1 and its R6 deferrals)",open,"F28 (code at PIN-001)","R5 (waker lease design)",docs/research/R6_durable_engine_adapters.md#8-answers-to-open-questions-addressed-to-r6
FND-R6-014,R6,minor,"engine-adapters data model: engine.binding.bound and engine.binding.released kinds, a via field on ledger.run.resumed, schema id heniochos/engine-binding@1, and closed payload schemas in contracts/run",open,"§5.7 design; REQ-RUN-509, -514, -515","X1 (vocabulary and owner); X3",docs/research/R6_durable_engine_adapters.md#57-data-model-and-ledger-events
FND-R6-015,R6,note,"Further engine candidates named by P12 and P5 (Absurd, pgtask, Resonate, Golem, Prefect, MAF Durable Task, LangGraph JS) were not examined",open,"Scope: the brief names six engines","X5 (screen against EngineCapabilities)",docs/research/R6_durable_engine_adapters.md#what-i-did-not-examine
FND-P7-010,P7,info,"OL-060 verdicts: Cloudflare Agents/Think = compete + integrate selectively; Cloudflare harness capabilities = steal design; AI SDK = integrate; HarnessV1 = integrate + compete; WorkflowAgent = steal design; Vercel Workflow = optional engine adapter + steal design",open,"Resolved by R6 §4.1 for R6's part: Vercel Workflow is an optional first-party driver adapter at C3, conditional on OBS-R6-001 (F17-F19); P12 §6/§7.1 and H1 F18 cover their parts; A1's part not confirmed (no Cloudflare or Vercel row in A1_artifacts/named-project-coverage.csv)","A1 named-project coverage; P12; H1; R6 part landed at R6 §4.1 (Vercel Workflow: optional C3 driver adapter)",docs/research/R6_durable_engine_adapters.md#6-routed-findings-dispositions
FND-P1r1-004,P1r1,minor,"Evented duplicate-delivery fence is keyed by transport event id and best-effort (Noop lease provider or lease backend error runs the step unfenced); delivery-attempt budget (3) is process-local",defer,"Resolved by R6 §5.5-§5.6 for the engine-adapters part: keys from ledger identity (REQ-RUN-506), the gate inside the step (REQ-RUN-504) and the run lease per engine step with the ledger fence (REQ-RUN-507); R3's part is covered at R3 F5, §4.4, §5.3-§5.4; the scheduler part is R5's","R5 (scheduler part: dedupe from ledger identity and refusal of unfenced multi-worker waking); R6 engine-adapters part landed at R6 §5.5-§5.6 (REQ-RUN-504, -506, -507); R3 part covered at R3 F5, §4.4, §5.3-§5.4; REQ-POS-903",docs/research/R6_durable_engine_adapters.md#6-routed-findings-dispositions
FND-R1-005,R1,minor,"Vercel Workflow's in-band writer fence is implemented in the local and Postgres Worlds but the runtime does not send it at PIN-022; the CORRUPTED_EVENT_LOG race harness is still in-repo",accept,"Resolved by R6 §2.5 F18-F19: at vercel/workflow@9d0f748a1ccc the runtime still sends no fence and the race section is unchanged; the adapter design makes the Heniochos lease and fence the only single-writer guarantee (REQ-RUN-507)","R6 part landed at R6 §2.5 (F18, F19) and §5.6 (REQ-RUN-507); re-check OBS-R6-001 (X5)",docs/research/R6_durable_engine_adapters.md#25-vercel-workflow
FND-R1-011,R1,minor,"Restate server is BSL 1.1 at PIN-054 (Additional Use Grant forbids a Public Restate Platform Service; Apache-2.0 after 4 years); the spec copies nothing from it",accept,"Resolved by R6 §2.3 F8: the licence file re-read at the pin with the grant's permitted and forbidden scenarios; the adapter depends only on the MIT SDK, never bundles or copies the server, and sits at C3 (REQ-RUN-517, -518)","R6 part landed at R6 §2.3 F8 and §4.1 (C3 extension, SDK-only; REQ-RUN-517); grant reading for L4 (R6 open question 3)",docs/research/R6_durable_engine_adapters.md#23-restate
FND-R3-003,R3,major,"Delivery per class: pure recomputed; observe and idempotent at-least-once with an effectively-once world change and exactly-once observation; compensable and irreversible at-most-once, re-dispatched only on evidence; no exactly-once execution claim",open,"Resolved by R6 §5.5 for R6's part (engine mapping): the gate inside the engine step with outcomes as values carries every class's delivery under all six engines (F26; REQ-RUN-504, -505); O1's spec text pending","O1 (spec text); R6 engine mapping landed at R6 §5.5 (F26; REQ-RUN-504, -505)",docs/research/R6_durable_engine_adapters.md#55-effect-delivery-under-an-engine-fnd-r3-003-r3-open-question-11
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-P7-002,"Has Vercel Workflow fixed the CORRUPTED_EVENT_LOG step-storm race on world-postgres, and are per-run serialised replays the default in any World? (superseding row 2026-10-26: satisfied at R6 at vercel/workflow@9d0f748a1ccc: AGENTS.md race section byte-identical to PIN-022 and still reporting 8 of 18 step-storm attempts corrupted with a fix in flight; maxConcurrency declared only by world-vercel and unused by the core runtime; WORKFLOW_SEQUENTIAL_REPLAYS off by default per the Vercel World page; storm run not authorised and not run)",R6,R6 start,AGENTS.md event-log race section and packages/world/src/interfaces.ts capabilities at the then-current vercel/workflow pin; optional local storm run,R6 engine-adapter decision,"R6 §7 and F19; follow-up OBS-R6-001 (X5)",satisfied
OBS-R1-003,"Does the Vercel Workflow runtime send the in-band fence (expectedSeqInBand) at a later pin, and does the hosted Vercel World enforce it? (superseding row 2026-10-26: satisfied at R6 at vercel/workflow@9d0f748a1ccc: the runtime sends no fence (interfaces.ts unchanged; no packages/core file references it); the open-source world-vercel client declares that the backend fences sealed-log runs with 412 in-band-superseded; the Vercel World docs are silent; the backend is closed)",R6,R6 start,code read of packages/world/src/interfaces.ts and packages/core at the then-current vercel/workflow pin; Vercel World docs,R6 engine-adapter decision,"R6 §7 and F18; follow-up OBS-R6-001 (X5)",satisfied
OBS-R6-001,"At the X5 delta pin of vercel/workflow: does the runtime send the in-band fence, are per-run serialised replays the default in any World, and has the AGENTS.md step-storm CORRUPTED_EVENT_LOG section changed?",X5,X5 start,"git ls-remote HEAD; git show of packages/world/src/interfaces.ts, AGENTS.md (Event log race repro) and the packages/core files that create events; the Vercel World docs page; optional local storm run only with authorisation",Promotion of engine-vercel-workflow from C3 to C2 (REQ-RUN-518),"X5 landscape delta; X4 tier ladder",open
OBS-R6-002,"What does an engine driver cost per advance (ledger events and bytes, engine history events, added latency), and do the Temporal and DBOS adapters pass R3's crash matrix and the payload canary scan through the driver?",L7,"L7 start (kit design); measurement in the C2 build round","Spike or fixture sheet on the Temporal development server and on DBOS with Postgres: per-advance counts and latency (N >= 5), AC-R6-1 and AC-R6-3 results",Acceptance layer of REQ-RUN-516; rollover thresholds of REQ-RUN-515,"L7; X4",open
OBS-R6-003,"Do the licences inside the adapters' dependencies admit them: temporalio/sdk-rust at the submodule commit built into the published @temporalio/core-bridge, the restate-sdk-shared-core 8.1.0 crate, and the DBOS Conductor Software License (confirming the MIT DBOS SDK does not pull it in)?",L3,L3 start,"Licence files at the exact commits or crate versions; the licence text at https://www.dbos.dev/conductor-license; the published package's dependency list",AC-R6-9; admission of engine-temporal and engine-restate dependencies,"L3; L4",open
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
R6,elapsed_minutes,38,,actual,"R6 worker wall clock from brief read 2026-10-26T05:38:12Z to final checks 2026-10-26T06:16:21Z per docs/planning/work/R6/progress.md: accepted-note anchors 05:38-05:43Z; six engine passes 05:43-06:01Z (Temporal 4, DBOS 3, Restate 2, Inngest 4, Vercel Workflow 4, Cloudflare 2 minutes); Mastra follow-ups 06:01-06:02Z; synthesis and design 06:02-06:12Z; closing sections and checks to the end; no subagents (sequential search-helper passes only)",2026-10-26T06:16:21Z
R6,inference_usd,,USD,not-measured,"R6 worker session; no paid API calls; host model inference not metered; blank is unknown, never zero",2026-10-26T06:16:21Z
```
