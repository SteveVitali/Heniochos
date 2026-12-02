# ADR-321: The composed run's trust and MCP

- **Status:** Accepted
- **Date:** 2026-12-02
- **Ticket:** T94k.1
- **Requirement ids:** REQ-DX-110, as a part: the composed run's trust and MCP bindings, as `sdk` assembly code adding no mechanism. Bound, not stamped (each owned by its landed ticket): REQ-KRN-433, -434, -436, -437, -440 and -441 (T82); REQ-SEC-313, -314, -322 and -326 (T80); REQ-SEC-300 and -338 (T82, T82a); REQ-SEC-447 (T60).
- **Spec:** S6 §3.4 and §3.8 (admission, the store, revoke as configuration); K3 §7 (`mcpToolbox`, the admitted mapping, a broken stream's reissue). Builds on ADR-264 (the trust rules, the journal's writer, what T94 binds), ADR-270 and ADR-272 (the `tools-mcp` client and the core's `interactive`), ADR-299 decision 6, ADR-301 decisions 5, 8 and 10, ADR-302 decisions 1 and 2, ADR-305 decisions 8 to 10, ADR-307 decisions 1, 4 and 5, ADR-310 decisions 1, 2, 11 and 13, ADR-316 decision 6, ADR-318 decisions 5 to 7, ADR-319 decisions 2, 6, 7 and 9, and ADR-320 (the kernel's late admission). Amends ADR-307 (the recorded session a resume attaches).

## Context

D-T80-5 and D-T82-4 hand `sdk` the composition's bindings of T80's trust rules and T82's MCP client. T94k.1 takes D-T80-5 less two clauses: its load-facts clause is T94k.2's, and `resolvePlan`'s `binding.trust` is T94o's (cut 5). It takes D-T82-4 less its refresh clause, which is T94k.2's (cut 6). The resumed run's reconnection is T94n's (cut 4).

These items came here by these rulings, each under `docs/planning/work/_coordinator/` in the main checkout:
- the coordinator's ruling 1 for T94 (`2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), as ruling 0 for T94c re-letters it (`2026-11-29-T94c-ruling-0.txt`, SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`);
- rulings 0, 1 and 2 for T94g (`2026-11-30-T94g-ruling-0.txt`, SHA256 `fef3839aaa7fd67e725062f36e25b4b716e9a4eddd7e7c843cdfd3ffeb05b964`; `-1.txt`, SHA256 `7a07f7130e786c0367a4edf12aebe4ba91626cc3c85648a97da371a202562df8`; `-2.txt`, SHA256 `a2e46b2db5806f3020e09968237a522db094b107e3d9aa05b94176e032c79893`);
- rulings 0 and 1 for T94k (`2026-11-30-T94k-ruling-0.txt`, SHA256 `50958313bd1815db557035aecb3f35ac7a02166ccad3ff0cc924b0843f34d250`; `-1.txt`, SHA256 `76ce14ab23e3cd558b5e38c2d92abf78fa3ebce31eb6445a497cb38d12beaa8e`);
- ruling 2 for T94k (`2026-12-02-T94k-ruling-2.txt`, SHA256 `16e673ac06e7ce93aaa69396f8dabe6a63d20eea0a116b589800c4d784089434`) and ruling 3 for T94k (`2026-12-02-T94k-ruling-3.txt`, SHA256 `2822158e6cda4870018e916bfcb96fe5ea6acc2318b945368c9cbdcf72417a86`);
- rulings 3 to 6 for T94k.1 (`2026-12-02-T94k.1-ruling-3.txt`, SHA256 `f080c6d1c551936c25f6975a3b98bc86c312300a1aaa1a732c16ecfec6008872`; `-4.txt`, SHA256 `be3ff033a0859cc3557a7ee6190d17206c4fe90f7347a8f836a5b89162d1d60a`; `-5.txt`, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`; `-6.txt`, SHA256 `b5c2eef5b5b4dc6290fef0511108ce94a918a77ecc9f4851cd725da0bf2191f4`);
- the coordinator's worker ruling 1 for T94k.1 (`2026-12-02-T94k.1-worker-ruling-1.txt`, SHA256 `acb22bde20baf79439ae88b5312b97fc8505806c2db519f54e21f389464b1666`).

No stop rule fired.

## Decision

### Trust (deliverable 2)

1. **The journal and its producer** (`sdk/src/defaults/run-trust.ts`, `runTrust`). The admission facts commit through `ledger`'s `scopeJournal` over the scope's ledger. The writer context's one producer is `{ part: "trust" }` (ADR-264's A-13). They go to the principal's authority stream (`admissionStream`), never the run's.
   - `{ part: "trust" }` also joins `buildRun`'s `extra` (`composed-run.ts`), part-only. `headerProducers` orders it on the header and on a takeover alike (ADR-307 decision 4), so the run's own `trust.*` facts (T94k.2's load facts) append on its stream, and a takeover carries the producer.

2. **The configured admissions, and their order.** The input is `ComposedRunRequest.trust.admissions`. Each is an `ExtensionRef` and the principal's decision, less its identity and scope (`ConfiguredAdmission`).
   - **When:** at each fresh build, before the kernel starts. A resume calls no admission.
   - **The order:** the stream is folded (`readAdmissions`). Each configured extension is identified (`identify`) and admitted (`admit`), and committed (`commitAdmission`) when its id is not on the stream yet. Then `reconcileAdmissions` records `revoked` for every active or superseded admission the configuration no longer lists.
   - **A request with no `trust`** reconciles nothing: it does not carry the principal's configuration. Only a configuration naming none (`admissions: []`) revokes every active one.
   - **A configured extension that cannot be identified or admitted** refuses the start, typed, at `["trust", "admissions", i, …]`, with nothing recorded.
   - **A record already on the stream, under any status, is not committed again.** An admission's id is the address of its content, and the fold refuses a second record under one id, so an identical decision revoked earlier stays revoked (REC.2).

3. **The reader.** `admissionReader(journal, principal)` over the same journal is `tools-mcp`'s `McpClientDeps.admissions` (decision 9). It is read fresh on each call, so an admission revoked at a start is served no more.

4. **The resolver** (`sdk/src/defaults/host.ts`). `CompositionHost.extensions(root)` returns `instructions`' `ExtensionResolver`. It reads through the host port's instruction files reader (ADR-299 decision 6; ADR-319 decision 1), so it adds no host reader, and T94b's scans hold unchanged.
   - **Its root** is `<layout.root>/extensions` (`extensionsRoot`): the installation's directory, beside `trust/`, never inside a protected root.
   - **At C0 only a `path` input resolves,** to the directory its plain segments name under the root. A stdio server's executable is that tree's `bin/<last segment>`. Every other form needs a registry the C0 host has none of, so it is refused `feature_unavailable` (REC.2).

5. **The install check** (`run-tools.ts`, `surfaceOf`). Every surface the plane compiles is checked with `offersInstall` over its surface names. Here that is the first surface, which holds the MCP servers' tools.
   - **The outcome of a non-empty answer** (REQ-SEC-313): each named tool is left off the surface. The registry is rebuilt without it and the surface recompiled, so no install tool is ever offered, and the run proceeds.
   - Each later surface is T94k.2's to check, with cut 6.

6. **The store's check** (`run-admission.ts`). `checkAdmissionStore(layout.trust, …)` runs in the pre-header seam, inside authority's header callback.
   - **What it checks against:** the placement's workspace roots, and every profile authority probed. Authority probes every compiled placement's profile before the header (`authority/src/admit.ts:6`), and the seam's probe wrapper keeps each one.
   - **A store inside one** answers `refused/definition_invalid` with `admission_store_exposed`, and the header promise is rejected. It needs no `RunAuthority.compile()`, so the check has one place and one cause.
   - `runAdmission`'s other callers, the eval scorer among them, pass no store and are unchanged.

7. **Moved:** the load-facts clause goes with the skills loader to T94k.2; the plan's trust binding goes to T94o (cut 5).

### MCP (deliverable 5)

8. **The placement** (`run-mcp.ts`, `mcpPlacements`). The input is `ComposedRunRequest.mcp.servers` (`McpServerConfig[]`; no shipped cell has one).
   - **Its own placement.** Each configured server runs in its own `mcp-stdio` placement, `mcp-<server id>`. `runAdmission` admits it after the `exec` one (`RunAdmissionInputs.others`), as the first placement it admits beside that one.
   - **Its profile.** Its root is the server's `cwd`, and it keeps the workspace's read forbids. It compiles no egress (`authority/src/compile.ts:194`), so its network is `none`.
   - **The broker's endpoint** joins `AuthorityConfig.broker` as T94j.1 placed it (ADR-318 decision 6), and reaches only the `exec` placement's profile.

9. **The start: one decided effect** (`runMcp`, `start`). In the kernel's late admission (ADR-320), each server, in order:
   1. **The effect.** Its start goes through the run's effect gate (`gate.run`), as the materialise hook's and the validator's effects do (ADR-301 decisions 8 and 10).
      - Tool `mcp.server.start`, version `1.0.0`. Spec `irreversible`, idempotency `none`, boundary `host`. Origin `kernel`.
      - Arguments: the server's id and argv, captured as content.
      - One `exec` requirement over the server's argv and directory, `network: "none"`.
      - The run's decision point decides it, so a host whose policy does not grant the server's program denies the start.
   2. **The credentials.** After the marker, `RunBroker.openPlacement` `load`s the placement's current compiled version and `mint`s it, under the start's effect (ADR-318's order). It gives no route.
   3. **The connection.** `mcpToolbox([server], deps)` runs with that server's own `McpPlacement`.
      - `exec` is `startOnce`, over the sandbox core's `SandboxHandle.interactive` on the placement's admitted handle (`placementHandle`; ADR-272). It stamps the start effect's latest authorization (`latestAuthorization`; ADR-316 decision 6) and refuses any second start.
      - `credentials` is the minted `PlacementCredentials`. `fence` is the run's holder generation. `stop` is `hard`.
      - `lifetimeMs` is the envelope's `run_wall_ms`, else one day (REC.2).
      - `protectedRoots` are the keystore, custody, secrets and admission roots.
   4. **The settle.** The effect settles `ok` naming the server's id only: content `{"server":"<id>"}`, with no tool list, path, argv or environment (worker ruling 1, point 3). Otherwise it settles a typed `tool_error` (`sandbox_refused` or `provider_unavailable`) whose message names the server and the refusal's code.

10. **The client's other deps.**
    - `admissions`: decision 3's reader.
    - `content`: the run's content writer.
    - `record`: the run's handed writer, attributed to `tools` (already in `extra`).
    - One `createListCache()` per run, shared by every connection.
    - The run's clock.

11. **Required and optional servers.**
    - **A required server's refusal,** or a start the gate did not permit, makes the late admission answer `refused/unsupported_requirement` with that refusal at `["mcp", "servers", i, …]` (REQ-KRN-434). The kernel ends the run with no model call (ADR-320).
    - **An optional server's refusal** drops it, and the run proceeds (`client.ts:567–590`).
    - **Either way, the refused server's placement is revoked at once** (cause `settled`), and the connections already made close at the run's revoke point (decision 13).

12. **The plane's late sources** (`run-tools.ts`). The plane compiled its surface once, so `ComposedToolPlane` gains `extend(sources)`. It rebuilds the registry from its sources and the connected servers' `source()`s, and recompiles the surface (with decision 5's check). `surface` becomes a getter over the current one.
    - **Before the first request.** The late admission extends the plane once the servers connect. `runContextPlane` reads the plane's current surface (ADR-310 decision 2), so `surfaced` records the surface with the servers' tools at the first request.
    - **Its failure.** A surface that cannot compile refuses the run `unsupported_requirement` (a duplicate tool id, for one).
    - **Each MCP call** runs through its server's connection's `execute` (`ToolPlaneInputs.mcp`), beside the built-ins' executor. Its intent carries the registry definition's version (`0.0.0-<revision>`).
    - **A read-only or plan run keeps no MCP tool:** the kernel fixed its set before the servers connected (ADR-320, for REC.2).

13. **The credentials' close: `revoke` before the run's terminal.** `closingWith` runs after the terminal commits, and a closed stream refuses the group. So a revoke there goes `unrecorded`.
    - **The point** (`composed-run.ts`, `closingBefore`) is the writer the `createRun` wrap returns. On a run with servers it is a proxy over the header's writer, and the wrap's hand-over takes it too, so ADR-319 decision 2's identity guard keeps `ledgerOf`'s later `opened` a no-op.
    - **What it does.** The kernel appends every terminal group through that writer (`assembly.ts:64–79`; `kernel.ts:2205`, `:2599`). Before forwarding the first group holding a `TERMINAL_KINDS` kind or `ledger.run.suspended`, it calls `RunMcp.close`. That closes the connections and revokes each placement still minted (cause `run-closed`), through the broker's own writer, under each start's effect.
    - **`closingWith` closes the servers again** with every exit, once: a suspended run's before its lease is released, and any other before the broker closes. It revokes only what the writer did not.
    - **The worker never takes an unrecorded revoke as done.** With the writer blind to the terminal, the revoke goes only to `closingWith` and is never recorded (`composed-revoke-mutant.test.ts`).
    - **A deviation from the named form** (worker ruling 1, point 6, "the suspended run's revoke in `closingWith`"). A suspended run's revoke runs in the writer, ahead of the `ledger.run.suspended` record, not after it. A revoke appended after the suspension becomes the run's head. T94f's lease rule (`releaseRecordedStop`) then reads no recorded stop and keeps the lease, so the resume is refused `held`, as this ticket's resume case first ran. `closingWith` keeps its close before the lease's release, as the backstop.
    - **For REC.2:** a suspension whose stream takes no append (`recording-degraded`, `superseded`) records no revoke at all.

14. **`RunBroker`'s MCP form** (`run-broker.ts`): `openPlacement(id, effect)` and `closePlacement(id, cause, effect)`.
    - **No credentialed route.** No admission-time binding is compiled over an `mcp-stdio` placement: T94j.1's bindings stay over the model and `exec` placements (ADR-318 decision 6). Since the placement declares no route, its `mint` gives none, and no `secret.use` grant binds over it. A credentialed MCP route needs `authority` to compile an `mcp-stdio` placement's egress, which this ticket does not change (T117's LV-07 leg).
    - **None per call.** T94j.1's per-dispatch wrapper keys on `runsInPlacement` (a definition declaring `sandboxed-exec`), and an MCP definition declares no placement. So an MCP call's dispatch neither loads, mints nor revokes its server's placement, which keeps its start's credentials until the close.

15. **A broken stream's reissue.** It restarts the server through the same `exec` inside the call (`client.ts:461–468`), a start no gate decided. `startOnce` refuses it `unauthorized`, so `open()` throws `McpStartRefused` and the call answers `remote_protocol_error`. No start's authorization covers a restart inside a call (ruling 5 for T94k.1, point 4). A gated restart is for REC.2.

16. **The fail-closed resume, until T94n's reconnection** (ruling 5 for T94k.1, point 5).
    - **A required server.** On a resume whose configuration names one, `buildRun` returns `unsupported_requirement` at `["mcp", "servers", i]`. It does so beside T94k's rebind (ADR-319 decision 9), before the plan's bind, the assembly and the writer's hand-over, in the form a resume's refusals take. Nothing is appended.
    - **Only optional servers.** A resume naming only optional servers proceeds without them. After the takeover, the resumer port's `finish` calls the client's own `connectServer` once per server, with no placement. The client records `tools.mcp.refused{seam_missing}` on the run's stream for each, so no `contracts` change is needed.

17. **The recorded session a resume attaches** (amends ADR-307; worker ruling 1, point 4). `recordedRun` took the run's last `sandbox.session.created`, which on a run with a server is the server's placement's.
    - **The fix.** Given the `exec` placement's id, which `resumeComposedRun` passes, it keeps that placement's session only. A resume never attaches the server's session as the `exec` placement's.
    - **The case.** Without the fix, the resumed run's validator command was refused `not_admitted` and the run failed `verification_unavailable`. With it, the `exec` placement is placed afresh, and the run completes.
    - **What stays T94n's.** Re-attaching the `exec` placement's own recorded session (a run evicted after a placement) still needs a reference that names its run (D-T94f-2).

### Stand-ins and seams filled, and what is left

- **Filled:** the `trust` producer in `extra` (ADR-307 decision 4); the late admission (ADR-320) in `runAdmission`'s seam; `RunAdmissionInputs.others`, `store` and `late`; `RunBroker`'s MCP form; `ComposedToolPlane.extend` and its MCP executor; `CompositionHost.extensions`.
- **Left:**
  - T94k.2: the skills loader with D-T80-5's load-facts clause; the static prefix in the same late admission; the refresh before each request, with each later surface's install check (cut 6).
  - T94n: the resumed run's reconnection (cut 4), re-attaching a recorded placement (D-T94f-2).
  - T94o: the plan's trust binding (cut 5).
  - T94k.3: the census (krn-224 reads `sdk` pending).

## Consequences

- A configured stdio server starts only in its own admitted placement, under a decided authorization. Its credentials are minted at its start and revoked before the run's terminal, never per call, and it is never restarted inside a call.
- A required server's failure refuses the run, and a resume naming one fails closed.
- A dropped admission is revoked at the next start.
- `sdk` is 0.11.0 (`signature-changed`: `ComposedRunRequest`, `ComposedToolPlane`, `CompositionHost`), and it peers `kernel ^0.11.0`. No new `sdk` export: the inputs are inline types.
- No `contracts`, `authority`, `egress`, `tools-mcp`, `instructions`, `ledger` or `context` source changed.

### Points for REC.2 (where S6, K3 or K1 is silent)
- **The start's settle reaches the first request** as the user's text, an unpaired tool chunk (ADR-310 decisions 11 and 13). ADR-319 decision 7's `context` rule, which excludes the materialisation by tool id, is the form a later insert could extend to `mcp.server.start`.
- **A revoked admission cannot be admitted again with identical content** (decision 2).
- **Only a `path` input resolves at C0** (decision 4).
- **A server's lifetime** is the run's wall clock, else a day (decision 9).
- **A suspension the store does not record** revokes nothing on the record (decision 13).
- **A gated restart inside a call** (decision 15).
- **A read-only or plan run keeps no MCP tool,** and the late admission's answer is unrecorded (ADR-320).

## Alternatives considered

- **One `McpPlacement` for every server through one `mcpToolbox(servers, deps)`.** Not taken: the client hands one `deps` to every server (`client.ts:567–590`), so one placement would serve all (review 1 for T94k, finding 1).
- **Revoke in `closingWith`.** Not taken: the terminal has committed by then, so the revoke goes unrecorded (decision 13; the mutant).
- **Revoke after the suspension record, then release.** Not taken: it hides the recorded stop from the lease rule (decision 13).
- **Refusing the run on an install-named tool.** Not taken: leaving the tool off satisfies REQ-SEC-313 without failing a server whose other tools are sound.
- **A new `HostReaders` member for the resolver.** Not taken: the instruction files reader already reads an installed tree with no link followed, and a new reader would change T94b's scans.
- **`tools.mcp.refused` drafted in `sdk` for an optional server on a resume.** Not taken: the client's own refusal path records it with the code it names.

## Revisit trigger

- T94n binds the resumed run's reconnection, or a recorded placement's re-attachment.
- `authority` compiles an `mcp-stdio` placement's egress, so an MCP route could be credentialed.
- REC.2 rules on any point above, or on the start's settle in the P-transcript.
- A configured extension needs a resolution form other than `path`.
