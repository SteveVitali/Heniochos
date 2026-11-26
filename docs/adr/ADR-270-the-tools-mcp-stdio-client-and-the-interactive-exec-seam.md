# ADR-270: The tools-mcp stdio client, the InteractiveExec seam and the admitted mapping

- **Status:** Accepted
- **Date:** 2026-11-26
- **Ticket:** T82
- **Requirement ids:** REQ-ARCH-1103, REQ-KRN-433, REQ-KRN-434, REQ-KRN-435, REQ-KRN-436, REQ-KRN-437, REQ-KRN-440, REQ-KRN-441 (part), REQ-POS-311, REQ-POS-419, REQ-POS-616, REQ-SEC-300 (part), REQ-SEC-338 (part)
- **Spec:** §9.3 and its Tiers paragraph as amended (A-16); §8.3 Tiers as amended (A-13); K3 §7; T82 rulings 1 and 2 (`docs/planning/work/_coordinator/2026-11-26-T82-ruling-1.txt`, `-ruling-2.txt`); ADR-054, ADR-175, ADR-201, ADR-264

## Context

`package-graph.csv` row 27 puts the MCP client in the `tools-mcp` satellite, with `@modelcontextprotocol/client` as its one third-party runtime dependency and `tools` and `contracts` as its only edges. Four facts read at the base shaped the design:

1. **The `ExecHandle` cannot host a stdio server.** `exec` takes no standard input and answers at exit (contracts compute/seams.ts:45), and the macOS backend spawns with standard input ignored and buffers output until exit (sandbox src/macos/spawn.ts:62). An MCP stdio server is a long-lived peer.
2. **The registry refused admitted mappings** (`feature_unavailable`, tools definition.ts:283), and the class, concurrency and `mcp.call` paths hard-coded the unadmitted defaults. The contract's AC4 puts the admitted half at C0, through T80's admission records (A-13).
3. **The library has one entry for `Client`.** Its `.` entry (dist/index.mjs) defines the SSE and Streamable HTTP transports and imports `eventsource` and `eventsource-parser/stream` when it loads, and its `Client` chunk bundles the OAuth code and imports `pkce-challenge`. `jose` loads lazily, and `./stdio` (with `cross-spawn`) is a separate entry. The library's default JSON Schema validator is AJV, which generates code.
4. **The negotiation defaults.** The library defaults to the `legacy` era, and 2.4.0's constants put 2025-11-25 first and omit 2026-07-28 (spec §9.3).

## Decision

1. **The `InteractiveExec` seam** (contracts `./compute`, 0.32.1, additive; the semver gate sized it minor). It sits beside `ExecHandle`, which is unchanged.
   - `InteractiveExec.start(command, request: ExecRequest, options)` resolves to `InteractiveStart`, which is `{ kind: "started", command }` or a typed `Refusal` that started nothing.
   - `InteractiveCommand` has `write(bytes)` to standard input, streamed `stdout` and `stderr`, one `exit` promise with the recorded `ExecCompletion`, and `kill()` by the request's stop kind.
   - `start` takes the one-shot `ExecRequest` unchanged, so a backend applies exec's checks to a long-lived command: authorization, spawn environment and guard, holder-generation fence, working directory and time bound (as the lifetime).
   - **What T82a must supply** (ruling 1): the macOS backend's `start`, under the placement's compiled profile, with a standard-input pipe and streamed output, closing both at exit; and the real-sandbox test in `tooling/test/` over the built packages. T82's transport needs no change for it.
   - **The composition (T94) binds** `McpPlacement`: the placement's `InteractiveExec`, its fence, stop kind and lifetime; the secret broker's `PlacementCredentials` for the placement (destination-bound `secret.use` routes, T60); and the protected roots (keystore, custody, secrets and admissions).
2. **The transport is tools-mcp's.** `InteractiveTransport` is newline-delimited JSON-RPC over the seam. It has the stdio shape the library's probe classifier recognises (`pid` and `stderr`), so a probe timeout reads as a legacy server. It drains standard error and drops it, never logging it. The library's own `StdioClientTransport` is never built. The tests' child-process stand-in for the seam is test-only.
3. **Negotiation is set explicitly per mode.** The client passes its own lists:
   - `auto`: `{ mode: "auto" }` with all four accepted revisions;
   - `legacy`: `{ mode: "legacy" }` with the three older revisions;
   - `2026-07-28`: `{ pin }`, with that revision only.

   The negotiated revision is read from the connected client and kept only if the client accepts it. A server that states only revisions the client does not offer, or the library's negotiation verdict, gives `no_common_revision`; any other failure gives `connect_failed`. `tools.mcp.refused` names the offered and supported revisions (the supported ones read from the frames). A test empties the library's `SUPPORTED_PROTOCOL_VERSIONS` array in its own module scope, and the results are unchanged.
4. **The revision on every MCP effect** rides an existing field: an MCP tool's definition version is `0.0.0-<revision>` (tools `mcpTool`). Every effect intent's `tool.version` and every surface record's tool entry therefore carry it, and `effects.effect.intended` needs no schema change.
5. **Lists.** The cache is keyed by `(server, credential identity)`. The modern era's stated `ttlMs` bounds the configured one (default 60 s), which is also the legacy era's. A list-change notification (the library's `listChanged` handler, with auto-refresh off) marks the list stale, and `refresh()` re-lists before the next model request. A changed summary is appended to `summaries` and the declaration keeps the first-seen description (P3 REQ-POS-310's reading).
6. **Breaks.** A call whose response stream closes is re-issued once, on a restarted server, only for `pure` or `observe`, or `idempotent` with natural idempotency. Any other class returns the new `ToolRun` `unknown`, which `tools`' dispatch settles as `CallOutcome` `unknown`.
7. **Input requests.** Auto-fulfilment is off. A modern `input_required` answer is `execution_failed` with the reason `input_required_unsupported`. A legacy server's own requests get typed refusals through the library's fallback handler: `elicitation_unsupported`, `sampling_refused`, and `roots_unavailable` where roots are not offered. Roots are declared and answered only on a server configured `protocol: legacy` with configured roots. A connection that fell back to legacy under `auto` offers none, because the capabilities are fixed before the era is known. This is the conservative reading of "legacy connections only".
8. **Trust** (REQ-KRN-440, A-13). An admission holds only when `AdmissionReader.current(binaryDigest)` returns an `admitted` record whose `mcp` member is the digest of the configured mapping document (`McpAdmissionMapping`, the principal's admitted annotations per tool; ADR-264's digest-over-the-surface rule).
   - A tool takes K3 §7.7's admitted reading of the annotations the mapping admitted, and only while the server lists exactly those: read-only gives `observe` and shared; idempotent gives `idempotent` (natural); otherwise `irreversible`.
   - `tools` now accepts `trust: "admitted"` only with an admission id and a mapping, and lowers class, concurrency and `mcp.call{admitted}` only from it.
   - Every other tool keeps the fixed defaults: `irreversible`, exclusive on its server, `untrusted` output and an unadmitted `mcp.call` on itself.
   - Output stays `untrusted` for admitted servers too, at C0.
9. **The import claim** (ruling 1 replaces START rule 3's literal form, which cannot hold because of fact 3). Four points, each held by a test:
   - no HTTP, SSE or OAuth object is constructed;
   - `jose` and `./stdio` (with `cross-spawn`) never load;
   - nothing in tools-mcp or the library closure it loads reaches `node:child_process`, `node:net`, `node:http` or `node:https`;
   - the library loads only at the first connect, after the HTTP refusal.
10. **SD-154.** The client is given T2's validator (`schemaValidator`, over contracts' `normalizeSchema` and `validator`), never AJV. A test under the code-generation trap shows that neither it nor the intake reaches `Function` or `eval`, and that AJV does.
11. **HTTP at C0 (A-16).** A Streamable HTTP configuration is refused `feature_unavailable`, and HTTP+SSE `transport_unsupported`, before the library is loaded.
12. **The header-annotation check** applies the library's SEP-2243 rules (2.4.0 dist/src-CeKsbNLO.mjs:4364–4488) on stdio, where the library does not apply them. It excludes a tool on its own, and an invalid name or input schema too, each named on `tools.mcp.connected`.

## Consequences

- `contracts` 0.32.1 is additive, so every peer range stays `^0.32.0`. `tools` 0.4.0 is breaking-sized, so the kernel's and tools-mcp's `tools` peer ranges are `^0.4.0`, with no kernel bump. T54's case that pinned the C1 refusal now holds "a claim of admission with no admission id and mapping admits nothing" (`tool_definition_invalid`).
- A server is one long-lived process per connection. A restart re-probes the era.
- The library's `listTools` is skipped when a server advertises no tools, because it would write a debug line to standard output.
- **For REC.2:** the summary-append reading (decision 5); the roots reading (decision 7); the revision as the tool version's prerelease (decision 4); admitted output trust kept `untrusted`.
- **REQ-KRN-405's "with only an `ExecHandle`" (a C0 reading for REC.2).** `ExecHandle` and the additive `InteractiveExec` together meet "only an ExecHandle": both are `contracts` compute seams, and the requirement's point is that the loop needs no kernel and no `compose`. This is the operator's answer in addendum 14, item 21, received 2026-11-26T09:54:22.346Z, verbatim: "Read it as the compute seams (Recommended)". The option read: "Treat `ExecHandle` plus the additive `InteractiveExec` as meeting "only an ExecHandle": both are contracts compute seams, and the point is no kernel or compose. T82 and T82a record it as a C0 reading in their ADRs, and spec reconciliation (REC.2) settles the wording. No change now." REQ-KRN-405 itself stays T82a's to stamp (ruling 1).
- The licence of `@modelcontextprotocol/client` and `core` 2.4.0 (`Apache-2.0 AND MIT`) is the operator's review (addendum 13, item 20; ruling 2). Its LICENSE is carried unchanged in `THIRD_PARTY_NOTICES`, bound by four copied-source ledger entries.

## Alternatives considered

- **One sandboxed `exec` per JSON-RPC exchange,** fed from a file. It needs no seam, but a legacy server's own requests (roots) cannot be answered in-process, a replay would re-run the call, and stateful servers break.
- **A new member on `ExecHandle`.** It sizes breaking: `contracts` 0.33.0 and every peer range would move.
- **Importing the library's chunk files directly** to avoid the SSE and OAuth modules. That relies on hashed private file names, and still loads `pkce-challenge`.

## Revisit trigger

T82a's backend needs a different `start` contract; the library gains a transport-only or `Client`-only entry point, or its defaults move to `auto`; REC.2 rules on any reading in Consequences; `trust` lands as a part (C1) and takes over the admission mapping.
