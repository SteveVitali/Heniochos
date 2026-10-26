# U4 — Server API and remote control plane

**Stream:** U · **Kind:** design
**Researched:** 2026-10-26
**Author:** U4 worker (fresh context, wave 3, `synthesize-spec mode=run`; Claude Opus 5.5 (1M) at XHigh per Q-38)
**Ledger rows covered:** U4
**Allocated REQ range:** REQ-DX-200 … REQ-DX-299
**Pins:**
- Code and docs read at A2 pins (clones under `~/heniochos-audits/<owner>__<repo>`, each HEAD checked against the manifest before reading; no clone was moved): `openai/codex@c465563aa9626d99420062135b187d299f904f81` (PIN-017), `openclaw/openclaw@0f46faecf63c927841e84177f09527f27ced5f51` (PIN-006), `QwenLM/qwen-code@82bd240ad0d31fd1d3a83dd803625118019ba35d` (PIN-009, through P4 and P4r1 only), `modelcontextprotocol/modelcontextprotocol@5f5440bb26a62e2cf3440b92da5a667efa03b267` (PIN-086, tag `2026-07-28`), `ag-ui-protocol/ag-ui@195215c274fe3940a3e2ea737ee635561e37e6e2` (PIN-070; the clone was missing and was created by `clone-pins.sh --repo ag-ui-protocol/ag-ui` at the manifest pin).
- Release commits read one file at a time with `git -c gc.auto=0 -C <clone> show <sha>:<path>` for the standards re-check (objects fetched with `--filter=blob:none`; new `SRC-U4-nnn` rows): `openai/codex@6aaac694803004a63c6f393d153c96d22521a6b9` (tag `rust-v0.164.0`), `openai/codex@83086188ae0614bd882818ff1aa23f3194962012` (tag `rust-v0.163.0`, already fetched by H1), `openclaw/openclaw@157d8c2bc3ea2fa183afdc11088e69690bf8e64e` (tag `v2026.10.7`), `QwenLM/qwen-code@b475278c4a300acebe6cfc990a9e1b1d18819bfc` (tag `v0.26.1`).
- Standards: MCP `2026-07-28` (`modelcontextprotocol/modelcontextprotocol@5f5440bb26a6`, tag `2026-07-28`); ACP v1 `schema-v1.26.0` and v2 draft `schema-v2.0.0-alpha.9` (through H1; not re-read); A2A `v1.0.1` (`a2aproject/A2A@3303592588e3`, not read: owned by W4 and H2); AG-UI `1.0` (`ag-ui-protocol/ag-ui@195215c274fe:spec/1.0/schema.json`); OTel GenAI (through T1). Rows of `docs/research/A2_artifacts/standards-pins.csv` used: MCP, ACP, A2A, AG-UI, Codex app-server.
- Packages: `npm:@modelcontextprotocol/sdk@1.32.2` (`dist.shasum` `6ede940e436998cc20a70092f0af875735bc78f8`; packed into `~/heniochos-audits/_packages/U4/`, only `dist/esm/types.js` read), `npm:pg@8.23.1` (`dist.shasum` `e4848051a04aa2f968fd5671d075f89e5e7918b9`; spike only, installed with `npm install --before=2026-10-19T00:00:00Z`).
- Runtimes (spike): Node `v26.12.0` and `v24.22.0` darwin-arm64 from L1's verified tarballs in `~/heniochos-audits/_tools/L1/` (sha256 `2a154d4a5458930e0a2d6a1ecf64eddf5a2b3e1c13636b609c2ecb042e8c4553` and `6a9724d9b50a5f22b4816cded441b5a8d9ddae546191a5e5b7efa5a5e2ee26d5`, both matching nodejs.org `SHASUMS256.txt` copies there); bundled SQLite 3.54.0 and 3.53.4. PostgreSQL 16.4 in the pre-existing local image `postgres:16.4-alpine` (image id `5660c2cbfea5`, not created or removed by this unit), Docker Engine 29.1.3.
- Web pages fetched (single-point stamps in the findings): JSON-RPC 2.0 specification; WHATWG HTML §9.2 Server-sent events; WHATWG WebSockets; SQLite `pragma.html`; PostgreSQL 16 `sql-notify.html` and `sql-listen.html`; OpenAPI Specification 3.1.0.
- Measurement: `docs/design/U4_artifacts/spike-live-delivery.md` (spike tree `spikes/U4-live-delivery/`).
- Accepted notes read at the anchors the brief names (read log in `docs/planning/work/U4/progress.md`): K1, R2, P6, P3, H1, U1, S3, T1, P4, P4r1, P1, the Q-33 completeness record; `docs/planning/DECISIONS.md` Q-1–Q-15, Q-17, Q-20, Q-21, Q-41, Q-46–Q-48; `docs/1_meta_plan.md` §8.

**Confidence overall:** medium. The protocol shape rests on code and specifications read at pins (Codex, OpenClaw, MCP, AG-UI) and on accepted notes that read Qwen and opencode; the live-delivery figures are measured (N = 5 per condition) but on one macOS laptop with Postgres inside Docker Desktop, which inflates network round trips; nothing about the server itself has been built, and the identity model it assumes is L6's to decide.

---

## 0. Scope, method and how to read this

- **Unit.** U4 designs the self-host server's API and remote control plane (brief question 1) and multi-client attach, detach and authentication (question 2, with L6). It discharges three outline obligations: OL-053 (protocol version negotiation, applied to the engine protocol and as a shared record for every adapter), OL-120 (one schema source per contract, applied to the wire), and OL-123 (one engine behind every surface). It owns the `server` composition (U1 layer 4, C1) and the engine protocol that the `server`, the CLI/TUI (U2), the web app (U3) and the ACP agent (H2) all speak.
- **Parts designed (meta-plan §8 depth).** U4-A the engine protocol and its API surface (§3); U4-B transports and the transport matrix (§4); U4-C sessions, multi-client attach/detach and resume (§5); U4-D authentication and authority at the server boundary (§6); U4-E schema-first generation and the drift check (§7). §8 is protocol version negotiation and the standards re-check; §9 the routed findings; §10 the observation obligations; §11 theses and outline obligations.
- **Not U4's.** Identity, accounts and the trust model behind a principal (L6); deployment topologies and the object store (L5); key custody (S4); approval channels, modes and UX (S7); the UI protocol and the web client (U3); the ACP agent and MCP server (H2); A2A (W4, H2); triggers and fleets (W3); the ledger store adapters (R2, accepted); the authority engine (S3, accepted). Each is named where U4's contracts touch it.
- **Method.** Design synthesis over the accepted notes at their anchors, plus primary reads where those notes left U4's questions open: the Codex app-server transport and WebSocket authentication code, the OpenClaw Gateway protocol documents and scope code, the MCP `2026-07-28` transport and versioning chapters, the AG-UI 1.0 schema header, and six web specifications. The standards re-check ran `delta-check.mjs --standards` at the start (§8.3). One local spike ($0) measured cross-process live delivery for OBS-R2-003 (§10, F11, F12). No subagent tool was available in this context, so reads were sequential, logged with stamps in `docs/planning/work/U4/progress.md`.
- **Read windows (Q-30).** Accepted notes and program files: 2026-10-26T02:01:28Z–02:04:38Z (heartbeats). Pinned code and docs: 2026-10-26T02:11:07Z–02:19:02Z (heartbeats). Web fetches carry single-point stamps. Spike runs carry the stamps in the sheet.
- **Vocabulary.** A3's glossary: *run* ⊃ *turn* ⊃ *step*, *conversation*, *participant*, *principal*, *execution envelope*. New here: **engine** (the in-process object that owns runs on one host and that every surface drives), **engine protocol** (`heniochos/engine@1`, its wire form), **client session** (one authenticated principal and client on one connection), **driver** (the process holding a run's writer fence, R2 §3.3), **observer** (a session subscribed to a run without driving it), **cursor** (`{ store, run, seq }`).
- **Confidentiality.** No proprietary prior-project material was used. Lessons rest on the public sources cited or on derivations written out here.

## 1. Summary

1. **One engine behind every surface (brief Q1; OL-123; §3).** The self-host server is the `server` composition implementing one `Engine` interface whose wire form is `heniochos/engine@1`, a JSON-RPC 2.0 protocol declared once in a new `contracts/engine` subpath. The CLI/TUI, the web app, the ACP agent and third-party clients are all clients of it, in process or across a transport (F13).
   - **Surface:** runs (start, send, cancel, close, get, list, events, subscribe, watch), approvals (list, watch, answer), content (read, export), definitions (validate, put, get, list, tag), server (discover, participants, notification sinks). Each method names its principal action, its HTTP route, its tier and its stability in one registry (§3.4).
   - **From Codex** (F1, F2): threads/turns/items as runs/turns/steps, per-turn options, loopback by default, refusal to bind beyond loopback without authentication, hashed tokens and a bounded per-connection queue. **Not from Codex:** its build-as-version and its approvals as server-initiated requests held on one connection (F14).
   - **From OpenClaw** (F3, F4): min/max negotiation, advertised features and policy, TypeBox generation with a check step, the three-way control outcome, device tokens. **Done differently:** resume from a ledger cursor instead of resubscribe-and-snapshot, and scope documentation generated from the registry, because OpenClaw's hand-written list still under-lists its code at `v2026.10.7`.
   - Every mutating call carries an `operationId` and returns `accepted`, `refused` or (client-side) `unknown` (F16).
2. **Transports (§4).** In process (C0); stdio NDJSON, Unix socket, WebSocket and HTTP + SSE (C1), all carrying identical messages; ACP, MCP, A2A and AG-UI are adapter faces, not engine transports. The matrix compares framing, authentication, multi-client support, resume, backpressure, local or remote reach, browser reach and tier. The HTTP binding and its OpenAPI 3.1 document are generated from the registry (F9). Browser constraints shape authentication and resume: no custom headers on WebSocket or `EventSource`, cookies always sent, and `Last-Event-ID` on reconnect (F7).
3. **Multi-client attach/detach (brief Q2; §5).** Runs are independent of sessions: detaching never cancels; one driver (the fence holder) and many observers; inputs from several controllers are serialized with operation ids.
   - A cursor `{ store, run, seq }` lets a client resume from the ledger with no gap or duplicate. Resync happens only for four typed reasons, adapted from Qwen's contract (F5, F15).
   - Bounded queues shed deltas first, then evict losslessly.
   - Approvals are resources: the first valid answer wins and later ones get `already_resolved`. S7 owns policies beyond first-responder.
   - The local tier is one engine process owning the SQLite store; the team tier is Postgres with `NOTIFY` plus per-run cursors.
4. **Authentication (brief Q2, with L6; §6).** Consistent with Q-14:
   - The OS user is the principal in process, over stdio and over a 0600 Unix socket.
   - Loopback TCP still needs a credential: a 0600 server secret with HMAC-signed, rotation-revocable tokens (F10).
   - Team-local mode has server-held accounts, operator pairing codes and per-device tokens that can never be widened.
   - Remote access needs TLS or a declared trusted proxy and is never the default.
   - Browsers use a same-origin cookie with a mandatory Origin allowlist.
   - **Scopes are S3's principal actions**, extended for runs and definitions, and are decided by authority on every call (F18 for content reads and Q-48 plaintext exports).
5. **Schema-first (acceptance; OL-120; §7).** One TypeBox registry generates and commits six artefacts: the JSON Schema 2020-12 bundle, OpenAPI 3.1, the TypeScript client, the router table, the reference docs (including scopes) and a transcript skeleton. Four CI gates guard them: drift (regenerate, then fail on any diff), compatibility against the last released bundle, coverage, and transcripts (F9, F4).
6. **Negotiation (OL-053; §8).** The engine protocol follows the CONVENTIONS §10 rule:
   - preferred is the current revision; accepted are every minor of the current major plus the previous major for six months;
   - detection is by `session/hello` min/max or a per-request header;
   - the typed refusal is −32010 carrying `requested` and `supported`;
   - the negotiated revision is recorded on `server.session.opened`, on the run's origin and on each input.
   Every adapter records one `NegotiatedProtocol` shape. The standards re-check at 2026-10-26T02:01:55Z dispositioned 14 deltas: no pinned revision moved, MCP SDK 1.32.2 still lacks `2026-07-28`, and Codex `rust-v0.164.0` still has no version.
7. **Spike and obligations (§10).** **OBS-R2-003 is satisfied.** Committed-to-delivered latency on this macOS host, N = 5:
   - Postgres `NOTIFY` plus a per-run cursor read: p50 0.82 ms, p99 4.5 ms (0.55 ms and 2.7 ms with four writers);
   - SQLite `data_version` polling: p50 0.68 ms, p99 1.36 ms at a 1 ms poll;
   - in-process callback: p50 0.05 ms;
   - every event was delivered once and in order (F11). `fs.watch` is not a usable wake-up on macOS (F12).
   Two new obligations go to L7: native-Linux fan-out, and browser reconnect.
8. **Outputs.** Findings F1–F19; REQ-DX-200 … REQ-DX-270 (49 ids); 14 new register findings and 8 superseding rows; 3 obligation rows; 14 sources; 13 open questions to named units. No operator ruling is needed.

## 2. Evidence findings

Read windows as in §0. Claims about Qwen Code, opencode and VoltAgent are cited through the accepted notes that read them at their pins; claims about Codex, OpenClaw, MCP and AG-UI cite lines read by this unit.

### F1 — The Codex app-server still carries no protocol version at `rust-v0.164.0`; its contract is the build, its approvals are server-initiated requests held on one connection

**Claim:** At the newest Codex release, `rust-v0.164.0`, `InitializeParams` holds `clientInfo { name, title, version }` and optional capabilities, and `InitializeResponse` holds `userAgent`, `codexHome`, `platformFamily` and `platformOs`, with no protocol-version field, as at the P6 pin and at `rust-v0.163.0` (H1 F14); the app-server's model is threads ⊃ turns ⊃ items over JSON-RPC 2.0 on stdio, an experimental WebSocket or a Unix socket, with every gated action sent to the client as a server-initiated JSON-RPC request (P6 F12–F14).
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `openai/codex@6aaac6948030:codex-rs/app-server-protocol/src/protocol/v1.rs#L29-L33` (`InitializeParams`), `openai/codex@6aaac6948030:codex-rs/app-server-protocol/src/protocol/v1.rs#L74-L84` (`InitializeResponse`); P6 F12, F13, F14 and H1 F14 (`docs/research/P6_vendor_harness_sdks.md`, `docs/design/H1_participant_abi.md`) for the method set, the item model and the approval requests at the earlier pins.
**Retrieved:** 2026-10-26T02:13:18Z–02:19:02Z (release reads); accepted notes 2026-10-26T02:01:28Z–02:04:38Z
**Counter-evidence:** Qwen's daemon drives the same app-server per turn and holds each approval request's JSON-RPC id open until a person answers (P4r1 F20), which works for one connection; it says nothing about several.
**Implication for the spec:** The engine protocol carries an explicit, negotiated revision (§8), unlike the Codex build-as-version; the thread/turn/item shape is kept as run/turn/step with ledger positions; approvals are *not* server-initiated requests (F14).
**Outline delta:** EXTENDS A2 standards row *Codex app-server protocol* (still no version at `rust-v0.164.0`).

### F2 — Codex's WebSocket listener, at the A2 pin and at `rust-v0.163.0`, refuses an unauthenticated non-loopback bind, rejects any request carrying `Origin`, offers a hashed capability token or a signed bearer token, and disconnects a slow connection when its 128-message queue fills

**Claim:** `start_websocket_acceptor` returns an error "refusing to start non-loopback websocket listener … without auth; configure `--ws-auth capability-token` or `--ws-auth signed-bearer-token`"; a middleware answers 403 to any request that has an `Origin` header; the upgrade handler calls `authorize_upgrade` before accepting; the auth crate offers a capability token held as a SHA-256 digest and an HS-signed JWT bearer with optional issuer, audience and clock skew, and its default policy "permits unauthenticated connections; each listener decides whether that policy is allowed for its bind address"; each connection's outbound channel holds 128 messages and a connection that may be disconnected is dropped when it fills ("disconnecting slow connection after outbound queue filled"); overload errors use `-32001`.
**Status:** VERIFIED; CONTRADICTS the docs-based reading in P6 F12 ("non-loopback listeners accept unauthenticated connections by default during rollout") for the code at the same pin
**Evidence class:** inspected-code
**Evidence:** `openai/codex@c465563aa962:codex-rs/app-server-transport/src/transport/websocket.rs#L98-L112` (Origin rejection), `openai/codex@c465563aa962:codex-rs/app-server-transport/src/transport/websocket.rs#L114-L127` (`authorize_upgrade`), `openai/codex@c465563aa962:codex-rs/app-server-transport/src/transport/websocket.rs#L159-L173` (refusal), `openai/codex@c465563aa962:codex-rs/app-server-transport/src/transport/websocket.rs#L78-L84` (loopback banner: "use SSH port-forwarding for remote access"); `openai/codex@c465563aa962:codex-rs/websocket-auth/src/lib.rs#L8-L8` (constant-time comparison imported), `openai/codex@c465563aa962:codex-rs/websocket-auth/src/lib.rs#L30-L65` and `openai/codex@c465563aa962:codex-rs/websocket-auth/src/lib.rs#L91-L96`; `openai/codex@c465563aa962:codex-rs/app-server-transport/src/transport/mod.rs#L24-L24` (`CHANNEL_CAPACITY = 128`); `openai/codex@c465563aa962:codex-rs/app-server/src/transport.rs#L141-L179` (slow-connection disconnect); `openai/codex@c465563aa962:codex-rs/app-server/src/error_code.rs#L7-L7`; `openai/codex@c465563aa962:codex-rs/app-server-transport/src/connection_auth.rs#L1-L13` (a connection is bound to the auth owner generation that established it). Shipped: the Origin check and the refusal message are at `openai/codex@83086188ae06:codex-rs/app-server-transport/src/transport/websocket.rs#L93-L93` and `openai/codex@83086188ae06:codex-rs/app-server-transport/src/transport/websocket.rs#L139-L139` (`rust-v0.163.0`).
**Retrieved:** 2026-10-26T02:12:37Z–02:13:18Z
**Counter-evidence:** P6 read the product docs page, which may describe an older rollout state; code outranks docs (CONVENTIONS §8.2). Rejecting every `Origin` header makes the listener unreachable from browsers by design, which is a choice for a local helper, not a model for a web-facing server.
**Implication for the spec:** Adopt loopback by default, refusal to bind beyond loopback without authentication, hashed token storage with constant-time comparison, and a bounded per-connection queue that sheds a slow consumer; replace "reject every Origin" with an Origin allowlist so the web app can connect (§6.4).
**Outline delta:** CORRECTS P6 F12 (WebSocket default at the pin); routed for the record to H1's downstream owner (X1) as a note, since H1's Codex adapter uses stdio and is unaffected.

### F3 — The OpenClaw Gateway protocol v4 negotiates a min/max range, advertises methods, events, capabilities and buffer policy in `hello-ok`, generates its schemas from TypeBox with a check step, and resumes by resubscribing to a snapshot rather than replaying from a cursor

**Claim:** Clients send `minProtocol`/`maxProtocol` and must include the current protocol (v4), with an N-1 window for nodes; `hello-ok` must carry `server`, `features { methods, events }`, `snapshot`, `auth { role, scopes }` and `policy { maxPayload, maxBufferedBytes, tickIntervalMs }`; feature gates live in capabilities ("Method presence alone is insufficient"); schemas and models are generated from TypeBox with `pnpm protocol:gen` and checked with `pnpm protocol:check`, and a generated `protocol.schema.json` ships in the package; frames are `req`/`res`/`event` with an optional `seq`, and "an outer event sequence gap means a client may have lost part of that baseline: retire the connection and reconnect", after which "reconnects require a new subscription and snapshot"; boundary-crossing local operations return `OWNER_UNAVAILABLE`, `OWNER_REFUSED` or `OUTCOME_UNKNOWN` and are never auto-replayed (P3 F23).
**Status:** VERIFIED (docs at pin; version constants in code)
**Evidence class:** official-docs (docs at pin), inspected-code
**Evidence:** `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/versioning.md#L15-L32`, `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/versioning.md#L41-L58` (reference-client constants: 1 s initial and 30 s maximum reconnect backoff), `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/versioning.md#L60-L71`, `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/versioning.md#L83-L84`, `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/versioning.md#L109-L123`; `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/handshake.md#L16-L30`, `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/handshake.md#L32-L65` and `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/handshake.md#L83-L112`; `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/transport.md#L14-L28`, `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/transport.md#L35-L63` (64 KiB pre-auth frames, 128 pre-auth connections per address, `permessage-deflate` above 1 KiB), `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/transport.md#L98-L113`, `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/transport.md#L125-L134`; `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/rpc-bootstrap-and-events.md#L123-L127`; `openclaw/openclaw@0f46faecf63c:packages/gateway-protocol/src/version.ts#L1-L8`; authentication: `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/auth.md#L18-L42` (shared secret, `trusted-proxy` and Tailscale identity modes, device tokens carrying the approved scopes), `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/auth.md#L77-L94` (device-token rotation and revocation that cannot widen scopes), `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/auth.md#L117-L150` (device identity, pairing approval, loopback-centred auto-approval; same-host LAN connects treated as remote). Unchanged at the newest release: `openclaw/openclaw@157d8c2bc3ea:packages/gateway-protocol/src/version.ts#L1-L8` (`v2026.10.7`).
**Retrieved:** 2026-10-26T02:11:50Z–02:12:37Z, auth.md L77–L94 and AGENTS.md L20 at 2026-10-26T02:29:34Z; release read 2026-10-26T02:13:18Z–02:13:54Z
**Counter-evidence:** Snapshot-and-resubscribe is simpler than cursor replay when the server's history is a bounded in-memory view; OpenClaw's transcripts are durable in SQLite (P3 F29), so the choice is about the live view, not about lacking history.
**Implication for the spec:** Take min/max negotiation, the advertised feature and policy record, TypeBox generation with a check step, and the three-way control outcome. Do better on resume: Heniochos's ledger is durable and densely positioned, so a client resumes from its cursor without a snapshot (F15).
**Outline delta:** CONFIRMS P3 F22 at the release; EXTENDS it with the resume semantics.

### F4 — OpenClaw's hand-written scope list still under-lists the code at its newest release: the docs call eight scopes "the full closed set" and the code defines ten

**Claim:** At the A2 pin and at `v2026.10.7` the handshake document lists `operator.read`, `.write`, `.admin`, `.approvals`, `.questions`, `.pairing`, `.talk` and `.talk.secrets` as "the full closed set", while `src/gateway/operator-scopes.ts` also defines `operator.sessions.read` and `operator.sessions.write` in its known-scope array, so a protocol whose schemas are generated still let a hand-maintained list drift.
**Status:** CONTRADICTED (docs against code, at both commits)
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:** `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/handshake.md#L365-L374` against `openclaw/openclaw@0f46faecf63c:src/gateway/operator-scopes.ts#L1-L23`; `openclaw/openclaw@157d8c2bc3ea:docs/gateway/protocol/handshake.md#L331-L340` against `openclaw/openclaw@157d8c2bc3ea:src/gateway/operator-scopes.ts#L1-L23`.
**Retrieved:** 2026-10-26T02:11:50Z–02:12:37Z (pin); 2026-10-26T02:13:18Z–02:13:54Z (release)
**Counter-evidence:** The session scopes may be intentionally undocumented (internal); nothing in the code read marks them so.
**Implication for the spec:** Every closed vocabulary on the wire (methods, events, error codes, scopes) is declared once in the schema registry, and its documentation is generated from it and checked for drift (§7; resolves FND-P3-008).
**Outline delta:** CONFIRMS P3 F22's CONTRADICTED status at the newest release.

### F5 — Qwen's daemon contract is the most complete client event contract read: a capabilities document with `protocolVersions`, feature tags, an epoch-paired cursor and four typed resync reasons, unchanged at `v0.26.1`

**Claim:** `GET /capabilities` returns `protocolVersions { current: "v1", supported: ["v1"] }` and feature tags that clients must gate on; every SSE frame is `{ id, v, type, data, originatorClientId?, _meta? }` over a closed vocabulary; clients resume with `Last-Event-ID` plus `X-Qwen-Event-Epoch`; `state_resync_required` carries one of `ring_evicted`, `epoch_reset`, `seeded_replay_not_in_ring` or `replay_budget_exceeded`; control frames (`slow_client_warning`, `client_evicted`, `replay_complete`, heartbeats) carry no id (P4r1 F19); the bus behind it is a bounded per-session replay ring (P4 F18); authentication is loopback-trusting by default and pending approvals are resolved across clients by `first-responder`, `designated`, `consensus` or `local-only` policies with a timeout outcome (P4 F19); "workspace trust is not an ACL" (P4r1 F19). At `v0.26.1` the protocol document still shows `current: "v1"`, `supported: ["v1"]`, and the event schema still names the four reasons.
**Status:** VERIFIED (through the accepted notes; release re-read by grep)
**Evidence class:** official-docs (docs at pin)
**Evidence:** P4r1 F19 and F21, P4 F18 and F19 (`docs/research/P4r1_gemini_kilo_completion.md`, `docs/research/P4_opencode_kilo_qwen_gemini.md`); `QwenLM/qwen-code@b475278c4a30:docs/developers/qwen-serve-protocol.md#L1364-L1368` and `QwenLM/qwen-code@b475278c4a30:docs/developers/daemon/09-event-schema.md#L54-L57` (`v0.26.1`).
**Retrieved:** 2026-10-26T02:13:18Z–02:13:54Z (release); accepted notes 2026-10-26T02:01:28Z–02:04:38Z
**Counter-evidence:** With one supported version, the negotiation rule has never been exercised (P4r1 F19 counter-evidence). The ring-based design needs resync reasons because its history is bounded; a ledger-backed stream needs fewer (F15).
**Implication for the spec:** Adopt the envelope shape, feature tags, the epoch idea (as a store id in the cursor), typed resync reasons with a defined frame order, id-less control frames and server timestamps (§5.3; resolves the U4 part of FND-P4r1-007). Reject the loopback-trusting default (F10).
**Outline delta:** EXTENDS P4r1 F19 (unchanged at the newest release).

### F6 — MCP `2026-07-28` removed protocol sessions, the standalone GET stream and `Last-Event-ID` resumability from Streamable HTTP, forbids server requests on SSE, and carries the protocol version on every request

**Claim:** The revision's Streamable HTTP has one POST endpoint, answers each request with JSON or a request-scoped SSE stream, embeds server-to-client interactions in results (MRTR) and "MUST NOT send independent JSON-RPC requests" on a stream, delivers long-lived notifications on a `subscriptions/listen` response stream, states "Resumable SSE streams via `Last-Event-ID` are not supported", tells a server receiving `Mcp-Session-Id` to ignore it, requires `Origin` validation (403 when invalid) and recommends binding to 127.0.0.1; every request declares its version in `_meta` and, on HTTP, in `MCP-Protocol-Version`, and an unsupported version gets `UnsupportedProtocolVersionError` (`-32022`) listing `supported`; stdio messages are newline-delimited with no embedded newlines.
**Status:** VERIFIED
**Evidence class:** specification
**Evidence:** `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/transports/streamable-http.mdx#L14-L42`, `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/transports/streamable-http.mdx#L54-L68`, `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/transports/streamable-http.mdx#L107-L134`, `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/transports/streamable-http.mdx#L136-L157`, `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/transports/streamable-http.mdx#L250-L269`, `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/transports/streamable-http.mdx#L670-L687`; `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/versioning.mdx#L41-L78`; `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/transports/stdio.mdx#L13-L20`.
**Retrieved:** 2026-10-26T02:11:07Z–02:11:50Z
**Counter-evidence:** MCP is a tool protocol whose requests are short; dropping transport-level resume suits it. A run stream is long-lived and must survive reconnects, which is why the engine protocol needs application-level resume (F15) rather than borrowing MCP's choice. The pinned TypeScript SDK `1.32.2` still does not list `2026-07-28` in `SUPPORTED_PROTOCOL_VERSIONS` (§8.3).
**Implication for the spec:** The engine protocol's HTTP binding takes MCP's per-request version header, Origin rule and loopback default, sends no server-initiated requests (approvals become resources, F14), and implements resume itself from ledger cursors.
**Outline delta:** EXTENDS OL-053 (a second negotiation pattern beside handshake min/max: per-request declaration).

### F7 — Browsers cannot attach headers to a WebSocket or an `EventSource`; both send cookies, and `EventSource` reconnects on its own with `Last-Event-ID`

**Claim:** The WebSocket constructor takes only a URL and sub-protocols and the opening handshake runs with credentials mode "include" (cookies are sent, no `Authorization` header can be added); `EventSource` takes only a URL and `withCredentials`, reconnects after a delay when the connection drops, and on reconnect sets `Last-Event-ID` to the last `id:` field it saw; the HTML standard warns that per-server connection limits bite when several pages each open an `EventSource` to one host.
**Status:** VERIFIED
**Evidence class:** specification
**Evidence:** `https://websockets.spec.whatwg.org/` (Living Standard, "Last Updated 19 October 2026"), §2.2 step 2 (credentials mode "include") and §3.1 (`constructor(USVString url, optional (DOMString or sequence<DOMString>) protocols = [])`); `https://html.spec.whatwg.org/multipage/server-sent-events.html` (Living Standard, "Last Updated 22 October 2026"), §9.2.2 (`EventSourceInit { withCredentials }`), §9.2.3 "reestablish the connection" step 5.3 (sets `Last-Event-ID`), §9.2.4, §9.2.7 (per-server connection limitation).
**Retrieved:** 2026-10-26T02:14:09Z (SSE); 2026-10-26T02:21:53Z (WebSockets, re-fetched for a single-point stamp; sha256 `99189ca79b8ee71523527de66f6b2719b36347e8f3e02f16656019b1294958b3`)
**Counter-evidence:** A `fetch()`-based SSE reader can set headers, at the cost of re-implementing reconnect; HTTP/2 lifts the per-host connection limit.
**Implication for the spec:** Browser sessions authenticate with a same-origin, `HttpOnly` session cookie plus a mandatory Origin allowlist (cookies make cross-site WebSocket and SSE requests carry credentials), or with a short-lived single-use stream ticket; one multiplexed event stream per browser client; the SSE `id:` carries the engine cursor so native reconnect resumes without client code (§4, §6.4).
**Outline delta:** EXTENDS landscape §3.1 (engine/UI split) with the browser constraints a self-host server must meet.

### F8 — JSON-RPC 2.0 is transport-agnostic, reserves −32000…−32099 for implementation-defined server errors, and makes notifications unconfirmable

**Claim:** The specification defines request, response, notification and batch objects independently of transport; a notification has no id, "the Server MUST NOT reply to a Notification", so "the Client would not be aware of any errors"; error codes −32768…−32000 are reserved, with −32000…−32099 "reserved for implementation-defined server-errors".
**Status:** VERIFIED
**Evidence class:** specification
**Evidence:** `https://www.jsonrpc.org/specification` (Updated 2013-01-04), §1, §4, §4.1, §5.1 and its error table, §6.
**Retrieved:** 2026-10-26T02:14:04Z
**Counter-evidence:** Codex omits the `"jsonrpc"` member (P6 F12); a strict 2.0 peer may reject such frames.
**Implication for the spec:** Every control operation is a request with a typed response (never a notification); server-to-client traffic is notifications only; Heniochos error codes sit in −32000…−32099 with a stable string code in `data` (§3.5); the `"jsonrpc": "2.0"` member is always sent and tolerated when absent on input.
**Outline delta:** none.

### F9 — Schema-first protocols with a drift gate already exist in three of the systems read, and OpenAPI 3.1's schema object is a superset of JSON Schema 2020-12

**Claim:** MCP keeps `schema/<version>/schema.ts` as the source of truth, generates JSON Schema and the schema reference page from it, and its `check:schema` regenerates with `--check` and compares the generated page with `cmp`; OpenClaw generates TypeBox schemas and models (`protocol:gen`, `protocol:gen:swift`) and checks them (`protocol:check`); Codex generates TypeScript and JSON Schema per build (P6 F12); U1 already fixes TypeBox in `contracts` as the one source, with JSON Schema 2020-12 committed and CI failing on any regeneration diff (U1 §4.3 C2, REQ-DX-122); OpenAPI 3.1's Schema Object "is a superset of the JSON Schema Specification Draft 2020-12", so an HTTP binding's OpenAPI document can reference the same generated schemas.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin), specification
**Evidence:** `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:package.json#L25-L37`; `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/versioning.md#L29-L32`; P6 F12; U1 §4.3 C2 and §5.11 (`docs/design/U1_sdk_packages.md`); `https://spec.openapis.org/oas/v3.1.0.html` §4.4 (Data Types) and §4.8.24 (Schema Object).
**Retrieved:** 2026-10-26T02:11:07Z–02:11:50Z (MCP), 2026-10-26T02:11:50Z–02:12:37Z (OpenClaw); 2026-10-26T02:18:06Z (OAS 3.1.0, sha256 `156788f23f0e3be376b9635f70451535e4280c3227747dbdd1dd6a0e50f61f1b`)
**Counter-evidence:** None of the three generates its *clients' method tables* and *scope documentation* from the same registry that drives its server router, which is the drift F4 shows.
**Implication for the spec:** One method registry in `contracts/engine` drives the server router, the generated clients, the JSON Schema bundle, the OpenAPI document of the HTTP binding, and the generated method, event, error and scope reference; CI regenerates all of them and fails on any diff (§7).
**Outline delta:** EXTENDS OL-120 to the wire (methods, scopes and docs, not only schemas).

### F10 — The two local daemons read take opposite defaults on loopback: opencode generates a persisted credential and revocable signed tokens; Qwen trusts loopback with full operator authority

**Claim:** opencode binds `127.0.0.1` by default, persists a 256-bit random password in a 0600 file, issues HMAC-signed session tokens keyed from it (rotation revokes all) and offers remote access only by an opt-in tunnel (P4 F10); Qwen's daemon, on its loopback default with no token, gives the primary listener "full operator API authority", generates a bearer only for non-loopback binds, refuses browser `Origin` requests by default and refuses `--allow-origin '*'` without a token (P4 F19), and its documentation warns that a daemon token reads every registered workspace (P4r1 F19); Qwen's A2A inbound compares SHA-256-hashed per-caller secrets in constant time (P4r1 F21).
**Status:** VERIFIED (through the accepted notes)
**Evidence class:** inspected-code, official-docs (through P4 and P4r1)
**Evidence:** P4 F10, F19; P4r1 F19, F21.
**Retrieved:** accepted notes 2026-10-26T02:01:28Z–02:04:38Z
**Counter-evidence:** On a single-user machine any process running as the user can read a 0600 credential file, so a loopback credential protects against other users and browsers, not against the user's own processes (S3 F18 counter-evidence makes the same point for the ledger file).
**Implication for the spec:** A credential is required even on loopback (opencode's default, as P4 F19's implication recommends); credentials are stored hashed and compared in constant time; signed session tokens are derived from a server secret so rotation revokes them; every session is bound to a principal and every method to a principal action, so a token is never whole-server authority (§6).
**Outline delta:** CONFIRMS P4 F10 and F19 implications for U4.

### F11 — Measured: cross-process live delivery is sub-millisecond at p50 on both tiers; Postgres `LISTEN/NOTIFY` plus a cursor read reaches p99 of a few milliseconds, and SQLite `data_version` polling costs about half its poll period

**Claim:** On an Apple M3 Pro laptop (macOS 14.4, Node v26.12.0) with Postgres 16.4 in Docker Desktop, the committed-to-delivered latency of a three-event commit group, from the writer's acknowledged `COMMIT` to the moment a second process holds the group's rows after its cursor read, was (pooled over 5 replicates of 200 groups each, warm-up discarded): Postgres `NOTIFY` wake-up plus a per-run cursor read p50 0.82 ms, p99 4.5 ms (per-replicate p99 2.2–9.7 ms) at a paced rate, p50 0.35 ms, p99 2.2 ms back-to-back, and p50 0.55 ms, p99 2.7 ms with four concurrent writers on four runs and one consumer; the notification itself arrived a median 33 µs after the writer's acknowledgement, so the cursor read through Docker Desktop's port forward dominated; SQLite `PRAGMA data_version` polled by a second process gave p50 0.68 ms, p99 1.36 ms at a 1 ms poll (1.26 ms effective), 3.1 ms and 6.3 ms at 5 ms, and 14.0 ms and 26.7 ms at 25 ms, with the consumer using 1.4 %, 1.2 % and 0.6 % of one core; an in-process commit callback took p50 0.05 ms, p99 0.19 ms. Every event of every replicate was delivered exactly once and in order per run (0 missing, 0 duplicate, 0 out of order). The Node v24.22.0 floor run is in the sheet (§10).
**Status:** VERIFIED (N = 5 per condition, one host)
**Evidence class:** measured-spike; official-docs
**Evidence:** `docs/design/U4_artifacts/spike-live-delivery.md` §6–§7 (conditions `pg-notify`, `pg-notify-burst`, `pg-notify-4w`, `sqlite-poll-1ms`, `-5ms`, `-25ms`, `sqlite-inproc`); `https://www.postgresql.org/docs/16/sql-notify.html` (fetched 2026-10-26T02:14:29Z): notifications from a transaction "are not delivered until and unless the transaction is committed", are delivered "in the order in which the transactions committed", and the payload should carry "the key of the record"; `https://www.postgresql.org/docs/16/sql-listen.html` (2026-10-26T02:14:30Z): "A session's listen registrations are automatically cleared when the session ends"; `https://www.sqlite.org/pragma.html` (2026-10-26T02:14:23Z), `PRAGMA data_version`: values from one connection "will be different if changes were committed to the database by any other connection in the interim", including connections in other processes.
**Retrieved:** measurement 2026-10-26T02:11:07Z–02:17:13Z (v26.12.0); docs as stated
**Counter-evidence:** Docker Desktop on macOS routes every client round trip through a VM port forward (a `SELECT 1` baseline of p50 246 µs, p99 912 µs in the same run), and the paced cursor reads were slower than back-to-back ones, consistent with idle wake-up costs; a native Linux Postgres would likely be faster, which this host cannot show. One of 1,000 paced Postgres groups was delivered before the writer saw its acknowledgement (a 1-in-1,000 negative latency, possible because the server sends the notification and the acknowledgement at commit). The rate is one writer per run, one consumer; tens of subscribers per run were not measured.
**Implication for the spec:** REQ-RUN-241's mechanism is affirmed with figures: C1 cross-process delivery on Postgres is `NOTIFY` wake-up plus a per-run cursor read; on the local SQLite tier a second process polls `data_version` at 1–5 ms, or, better, every live subscriber is served by the one engine process that writes (in-process callback), which is why the local server is single-process (§5.6). OBS-R2-003 is satisfied (§10).
**Outline delta:** EXTENDS OL-119 (durable before visible) with measured cross-process latency.

### F12 — `fs.watch` on the WAL file is not a reliable wake-up on macOS: two thirds of changes were found by the safety poll, and median latency stayed near half the safety interval

**Claim:** With `fs.watch` on the `-wal` file and a 50 ms safety poll, 324 of 1,000 changes were detected by a watch event and 676 by the poll, and committed-to-delivered latency was p50 21.3 ms, p99 49.6 ms, so the watch neither caught most commits nor beat a 25 ms poll.
**Status:** VERIFIED (N = 5, macOS 14.4 only)
**Evidence class:** measured-spike
**Evidence:** `docs/design/U4_artifacts/spike-live-delivery.md` §6–§7, condition `sqlite-watch+50ms`.
**Retrieved:** measurement 2026-10-26T02:11:07Z–02:17:13Z
**Counter-evidence:** Linux `inotify` was not measured; it may behave differently.
**Implication for the spec:** The local tier does not rely on file-system notifications for liveness: same-process subscribers get commit callbacks and other local processes poll `data_version` (REQ-DX-246).
**Outline delta:** none.

### F13 — Derivation: "one engine behind every surface" is satisfiable because every surface needs the same five seams the accepted notes already define, so the engine protocol is their wire form, not a new model

**Claim:** A surface (CLI/TUI, web app, ACP agent, server API, notification sink) needs to (1) start and control runs, (2) read and follow their events, (3) answer approvals, (4) read and export content, and (5) manage definitions; each maps onto an accepted seam: `RunHandle` (K1 §3.3: `send`, `cancel`, `events(fromSeq)`, `done`), `LedgerReader` (R2 §3.3: `run`, `events`, `subscribe`, `content`, `runs`), `DecisionPoint.answer` (S3 §4.9), the content-read authority rule (S3 F18) and K7's document loader (U1 §3.6 `documents`); so an `Engine` interface that composes them, plus a transport-neutral message schema, lets every surface be a client of one engine, in process or across a process boundary.
**Status:** VERIFIED (as a derivation over the cited sections)
**Evidence class:** derivation
**Evidence:** The argument: (a) K1's `RunHandle` is already transport-shaped (an operation id on `send`, a position cursor on `events`, a typed terminal promise). (b) R2 makes every visible fact a committed `(runId, seq)` event and keeps captured content behind `ArtifactRef`s, so a remote reader needs no other state. (c) S3 puts approval answers behind one method that "only the approval channel holds", which is what a surface is. (d) OpenClaw's lesson that the reusable asset is the protocol (P3 F33) and pi's that products fall back to process plus protocol (P3 F35, lesson 4) argue for the wire form; Q-20's library of parts argues that the protocol must never be the *only* route, hence the in-process transport. (e) Qwen's daemon already fronts an ACP child with its own HTTP/SSE API (P4 F18), the shape H2 and U4 need on one engine.
**Retrieved:** derivation written 2026-10-26T02:19:02Z–02:21:53Z over notes read 02:01:28Z–02:04:38Z
**Counter-evidence:** A single engine protocol risks becoming the god-package U1 F4 warns about; the mitigation is that `contracts/engine` holds only messages and the `Engine` interface, and every behaviour stays in the parts it composes.
**Implication for the spec:** §3: `Engine` in `contracts/engine`, implemented by the `server` composition (and by a thin in-process engine for the CLI), with five transports (§4); U2, U3 and H2 consume it (OL-123).
**Outline delta:** answers OL-123.

### F14 — Derivation: approvals must be durable resources answered by a request, never server-initiated JSON-RPC requests, because a pending approval outlives its connection and may have several eligible answerers

**Claim:** A pending approval is a durable effect state that survives a driver stop until its deadline (K1 §6.3 row 21 and its conflict note; S3 §4.7 items 5–6); several surfaces may watch one run and be eligible to answer (P4 F19's mediator); HTTP bindings cannot carry server-initiated requests (F6); and a JSON-RPC server request belongs to one connection and dies with it (Codex and Qwen hold the id open on that connection, F1, P4r1 F20). So approvals are listed and pushed as resources, and answered by `approval/answer` carrying S3's `bindingDigest`; the first valid answer recorded by the decision point wins and every later one receives the recorded resolution.
**Status:** VERIFIED (as a derivation)
**Evidence class:** derivation
**Evidence:** K1 §6.3 row 21; S3 §4.7 items 1–6 and §4.9 (`answer(id, a)`, `ApprovalAnswer.bindingDigest`); P4 F19; F1, F6.
**Retrieved:** derivation written 2026-10-26T02:19:02Z–02:21:53Z
**Counter-evidence:** Server-initiated requests give a stdio client a natural blocking prompt; the engine protocol keeps that ergonomic in the generated client (an `approvals()` async iterator), not on the wire.
**Implication for the spec:** §3.3 approvals; S7 owns policies beyond first-responder (open question 2).
**Outline delta:** EXTENDS OL-053's scope note: approvals are part of the engine protocol, not of a transport.

### F15 — Derivation: because the ledger is a dense, durable, per-run log, it is the replay buffer; a client resumes from `{ store, run, seq }` and needs resync only when the store changed, the history is gone, or the replay exceeds its budget

**Claim:** R2 makes a run's events dense and gap-free, visible only after commit, and readable after any position (R2 §3.3 `events(runId, { after })`, §3.5 ordering rules); ephemeral deltas are tagged with the committed position they follow; so a reconnecting client that sends its last cursor receives exactly the committed suffix, and lost deltas are superseded by the committed events that close them. Qwen's four resync reasons (F5) reduce to: the cursor names another store (Qwen's `epoch_reset`; a restored or moved store), the run's history is no longer readable (retention expiry or a pruned prefix, R2 §7.3), the suffix exceeds the replay budget (Qwen's `replay_budget_exceeded`), and, for cross-run streams, a projection was rebuilt. VoltAgent's resumable streaming, by contrast, re-attaches a client to an in-flight response held in a separate cache and resumes no run (P1 F26).
**Status:** VERIFIED (as a derivation)
**Evidence class:** derivation
**Evidence:** R2 §3.3, §3.5, §6.2, §7.3; P4r1 F19; P1 F26; F11 (the per-run cursor read delivered every event once and in order under four concurrent writers).
**Retrieved:** derivation written 2026-10-26T02:19:02Z–02:21:53Z
**Counter-evidence:** Replaying from the ledger costs a read per reconnect; R2 F10 measured a 20-event tail read at 78 µs (SQLite) and 285 µs (Postgres), so the cost is small at run scale.
**Implication for the spec:** §5.3 cursor and resync rules; no separate stream cache (resolves FND-P1-008 for U4).
**Outline delta:** CONFIRMS P1 F26's implication.

### F16 — Derivation: every boundary-crossing control operation needs a client-chosen operation id and a three-way outcome, because a lost response cannot be told apart from a lost request

**Claim:** Over a network a client that sends `run/send` and loses the connection does not know whether the input was committed; K1 already gives `RunHandle.send` an `operationId` (K1 §3.3) and R2 makes a retried append idempotent by `commitId` (R2 §3.8, REQ-RUN-217); OpenClaw distinguishes refused-before-mutation from outcome-unknown and never auto-replays (P3 F23, F3). So every mutating method carries an `operationId`, the engine records it on the event it causes and answers a retry with the original receipt, and the client library reports `unknown` (never a guessed success) when it could not obtain either.
**Status:** VERIFIED (as a derivation)
**Evidence class:** derivation
**Evidence:** K1 §3.3; R2 §3.8, REQ-RUN-217; P3 F23; F3.
**Retrieved:** derivation written 2026-10-26T02:19:02Z–02:21:53Z
**Counter-evidence:** Deduplication needs the operation ids to be durable for the retry window; recording them on the ledger event that the operation produced makes that free for run inputs, but costs an index for operations that produce no event (refusals), which are safe to repeat anyway.
**Implication for the spec:** §3.4 and REQ-DX-214, REQ-DX-215.
**Outline delta:** EXTENDS P3 REQ-POS-316 to the engine protocol.

### F17 — AG-UI 1.0 is a frozen JSON Schema 2020-12 event contract with a producer-declared `protocolVersion` on `RUN_STARTED` and interrupts that end a run and resume as a new run

**Claim:** `spec/1.0/schema.json` declares `$schema` 2020-12 and `$id` `https://ag-ui.com/spec/1.0/schema.json`, makes every event normative ("there is no optional tier"), puts `protocolVersion` on `RUN_STARTED` as "the protocol version this producer speaks … which is what makes the pair a negotiation", and models a paused run as `RUN_FINISHED` with an interrupt outcome, resumed by "starting a new run whose resume entries answer these interrupts".
**Status:** VERIFIED
**Evidence class:** specification
**Evidence:** `ag-ui-protocol/ag-ui@195215c274fe:spec/1.0/schema.json#L1-L12`, `ag-ui-protocol/ag-ui@195215c274fe:spec/1.0/schema.json#L537-L556`, `ag-ui-protocol/ag-ui@195215c274fe:spec/1.0/schema.json#L908-L911`.
**Retrieved:** 2026-10-26T02:14:37Z–02:19:02Z
**Counter-evidence:** AG-UI's "resume is a new run" conflicts with Heniochos's approvals, which keep the run open in `awaiting_decision` (K1 §7.2); an AG-UI projection must map an approval wait onto an interrupt outcome without closing the Heniochos run. Whether `@ag-ui/core 1.0.3` validates against this file was not checked.
**Implication for the spec:** AG-UI is an *event projection* adapter over the engine stream (owned with U3), emitting `protocolVersion: "1.0"` and treating 1.1 as a draft behind negotiation (standards row); it is not the engine protocol, because it cannot carry ledger positions, approvals as resources or definitions.
**Outline delta:** EXTENDS OL-053 (AG-UI 1.0's version declaration read at the pin).

### F18 — Derivation: the server's content reads and exports keep Q-48's guarantees only if decryption happens in the engine process under the reader's decision and plaintext leaves only on an authenticated read or a recorded plaintext export

**Claim:** Q-48 makes captured content ciphertext under per-scope keys in a separate keystore from its first write, with plaintext export an explicit recorded opt-in; S3 F18 makes reading or exporting content a principal action (owner reads undecided at C0, non-owner reads decided and recorded at C1, every content-bearing export recorded); R2 §4.5 decrypts "only in the reading process, under the reader's authority". A server that returned ciphertext plus keys, cached plaintext, or let a run's credential read content would break one of these, so `content/read` decrypts in the engine, answers only an authenticated session after the decision, streams without persisting plaintext, and `content/export` defaults to no content, requires `plaintext: true` for plaintext and records the decision and destination (R2 §7.4 provenance index).
**Status:** VERIFIED (as a derivation)
**Evidence class:** derivation
**Evidence:** DECISIONS Q-48 interpretation; S3 F18, §9.3, REQ-SEC-209, REQ-SEC-241; R2 §4.5, §7.1 item 3, §7.4.
**Retrieved:** derivation written 2026-10-26T02:29:34Z–02:31:29Z over notes read 02:01:28Z–02:04:38Z
**Counter-evidence:** TLS protects content in transit to remote clients, but a loopback client receives plaintext over an unencrypted local socket; that is within S3 F18's C0 boundary (the OS user is the owner), not beyond it.
**Implication for the spec:** §3.10, §6.5; REQ-DX-213, REQ-DX-214; resolves the U4 part of FND-S3-018.
**Outline delta:** EXTENDS OL-125 to the server's read path.

### F19 — Derivation: OL-128's server parts follow from accepted rules: definitions must be content-addressed and immutable by digest, and an outbound notification is an external action whose intent commits first

**Claim:** G1-6 makes versioned declarative documents the source of truth and a run's plan is identified by digest (R2 REQ-RUN-202 `definitionDigest`), so a server that let a named definition change under a running reference would break replay; R2 REQ-RUN-204 lists "notification" among the external actions whose preceding events must be durable first; OL-128 asks for an outbound notification sink for approvals and run state and for content-addressed definitions (FND-P12-018). Hence `definitions/put` stores a document under its `sha256` JCS digest and never mutates it, names are compare-and-set pointers, and the sink commits `server.notification.intended` before delivery and sends content-free payloads (ids, kinds, links) signed with a per-sink HMAC key, retried with an idempotency key.
**Status:** VERIFIED (as a derivation)
**Evidence class:** derivation
**Evidence:** DECISIONS Q-21 G1-6; R2 REQ-RUN-202, REQ-RUN-204, REQ-RUN-208; FND-P12-018 (register row, citing P12 F18); S3 F18 (content-free payloads keep content inside the erasure domain).
**Retrieved:** derivation written 2026-10-26T02:29:34Z–02:31:29Z
**Counter-evidence:** Content-free notifications are less useful to a chat channel that wants the approval preview inline; including it would be a content-bearing export, which S3 F18 makes a recorded decision, so a sink may opt in per destination through an export profile (C1).
**Implication for the spec:** §3.3 definitions and sinks, §3.6 notification kinds; REQ-DX-216, REQ-DX-270; resolves the U4 part of FND-P12-018.
**Outline delta:** EXTENDS OL-128 (the server's share).

## 3. Part U4-A — the engine protocol (one schema-defined protocol behind every surface)

### 3.1 Responsibility and boundary

- **Owns.** The `Engine` interface and the engine protocol `heniochos/engine@1`: its method registry, message and frame schemas, error codes, feature tags and revision rule; the `server` composition (U1 layer 4, C1) that implements the engine over the parts and binds it to transports (§4); the generated clients and documentation (§7).
- **Does not own.** What a run does (K1 kernel, H1 hosted participants), the record (R2), decisions (S3, with S7 for approval channels and UX), definitions' schema (K7), identity (L6), deployment (L5), the UI protocol (U3), ACP and MCP faces (H2), A2A (W4, H2).
- **Boundary rule.** The engine adds no state of its own that a run depends on. Everything a client can observe is a committed ledger event, a projection row, a content read or a server fact recorded in the system stream (R2 §3.1, §3.5). The engine adds sessions, subscriptions and routing, all reconstructible after a restart from cursors held by the clients (F15).
- **One engine behind every surface (OL-123).** The CLI/TUI (U2), the web app (U3), the ACP agent (H2), notification sinks and third-party clients are all clients of `Engine`: in process (the CLI embedding the engine), over a local transport (stdio, Unix socket), or over the network (WebSocket, HTTP + SSE). The ACP agent is an adapter that maps ACP sessions onto engine runs; it does not reach parts directly (F13).

### 3.2 Alternatives considered

| Option | Precedent (source) | Verdict |
|---|---|---|
| (A) Resource-oriented HTTP API only (REST, OpenAPI), with an SSE event feed | opencode's `HttpApi` with 144 operations and `/api/event` (P4 F10) | **Kept as one binding, rejected as the model.** A REST-only model needs a second, ad-hoc push channel and a second description of the same operations. The HTTP binding is generated from the same registry (§4.3). |
| (B) Adopt the Codex app-server protocol's shape (threads, turns, items; server-initiated approval requests) | P6 F12–F14; F1 | **Rejected.** No protocol version; approvals bound to one connection (F14); items have no ledger position, so no resume cursor. Its overrides-per-turn and steering are kept as `runs/send` options. |
| (C) ACP as the engine protocol | Qwen's daemon speaks ACP to its child and its own HTTP/SSE to clients (P4 F18); H1 §4.3 | **Rejected as the engine protocol; kept as an adapter (H2).** ACP's `session/prompt` carries no ledger cursor, definitions, content reads, multi-client attach or approvals as resources, and v2 is still a draft (H1 F12). |
| (D) AG-UI as the engine protocol | F17 | **Rejected; kept as an event projection (U3 with U4).** It has no positions, no approval resources and no definitions, and models an approval wait as a finished run. |
| (E) MCP as the control plane | F6 | **Rejected.** A tool protocol whose `2026-07-28` revision removed resumable streams; H2 exposes Heniochos *as* an MCP server, which is a different job. |
| (F) gRPC or Connect with protobuf | — (derivation) | **Rejected.** A second schema language beside TypeBox breaks the one-source rule (OL-120, U1 C2); browsers need a proxy or a Connect runtime; new runtime dependencies (Q-6). |
| (G) GraphQL with subscriptions | — (derivation) | **Rejected.** A query engine in the server's trust boundary and a second schema language, for a surface whose reads are already projections. |
| (H) **Chosen:** JSON-RPC 2.0 over five transports, one TypeBox method registry in `contracts/engine`, application-level resume from ledger cursors, approvals as resources | F3, F5, F6, F8, F9, F13–F16 | **Adopted.** JSON-RPC is transport-agnostic (F8) and is already what MCP, ACP, Codex and K3's component host use (U1 §5.10), so one parser serves them all. |

### 3.3 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// @scope/contracts/engine — types and TypeBox schemas only (U1 §3.5 admission rule: process-boundary messages
// used by the server and by clients that do not depend on each other). Behaviour lives in `server` and the parts.
type EngineProtocolId = 'heniochos/engine'
interface EngineRevision { major: 1; minor: number }            // wire text '1.<minor>'; minor = additive feature level
type FeatureTag = `${string}/${string}@${number}`              // 'runs/fork@1', 'content/export@1'; '_acme/…' for extensions
type StoreId = string                                          // UUIDv7 minted when a ledger store is created (§3.5; routed to L5/X1)
interface Cursor { store: StoreId; run: RunId; seq: Seq }       // R2 identity plus the store it came from
type OperationId = string                                       // client-chosen UUIDv7, idempotency key of a mutating call (F16)

interface Engine {                                              // the in-process form; the wire form is the registry (§3.4)
  readonly info: ServerInfo
  open(h: ClientHello, o?: CallOptions): Promise<Session | EngineRefusal>   // authentication and negotiation (§6, §8)
}
interface Session extends Closable {                            // one principal, one client, one negotiated revision
  readonly id: SessionId; readonly principal: PrincipalRef; readonly revision: EngineRevision
  readonly features: ReadonlySet<FeatureTag>
  readonly runs: RunsApi; readonly approvals: ApprovalsApi; readonly content: ContentApi
  readonly definitions: DefinitionsApi; readonly server: ServerApi
}

interface RunsApi {
  start(r: StartRun, o?: CallOptions): Promise<ControlOutcome<{ runId: RunId; header: Cursor }>>   // resolves after the header commit
  send(r: { runId: RunId; input: PrincipalInput; whenBusy?: 'steer' | 'follow_up'; operationId: OperationId }, o?: CallOptions): Promise<ControlOutcome<Receipt>>
  cancel(r: { runId: RunId; reason: string; operationId: OperationId }, o?: CallOptions): Promise<ControlOutcome<Receipt>>
  close(r: { runId: RunId; operationId: OperationId }, o?: CallOptions): Promise<ControlOutcome<Receipt>>   // idle → completed/closed_idle
  get(r: { runId: RunId }, o?: CallOptions): Promise<RunInfo | EngineRefusal>                   // R2 RunInfo + P-search row
  list(q: RunQuery & { page?: PageToken; limit?: number }, o?: CallOptions): Promise<Page<RunSummary>>
  events(r: { runId: RunId; after?: Seq; until?: Seq; kinds?: EventKind[]; limit?: number }, o?: CallOptions): Promise<Page<WireEvent>>
  subscribe(r: { from: Cursor | { run: RunId; seq: 0 }; deltas?: boolean; kinds?: EventKind[] }, o?: CallOptions): AsyncIterable<StreamFrame>
  watch(q: RunQuery & { since?: Record<RunId, Seq> }, o?: CallOptions): AsyncIterable<RunChange>   // cross-run heads (R2 F17)
}
interface StartRun {
  definition: { digest: Digest } | { name: string } | { inline: DefinitionDocumentJson }   // K7 document; inline is put first (§3.3 definitions)
  task: InlineContent | { ref: ArtifactRef }                     // content enters the content store under the run's scope (R2 §4)
  settings?: RunSettingsPatch                                    // U1 §5.1; recorded in the plan digest
  participant?: AdapterId                                        // hosted (H1) or 'native'
  conversation?: ConversationId; correlate?: RunHeader['correlate']; operationId: OperationId
}
interface Receipt { cursor: Cursor; operationId: OperationId }  // the committed event the operation produced
type ControlOutcome<T> =
  | { outcome: 'accepted'; value: T; replayed: boolean }        // replayed: the same operationId was already committed (F16)
  | { outcome: 'refused'; refusal: EngineRefusal }              // nothing was mutated (OpenClaw's mutationAccepted: false, F3)
  | { outcome: 'unknown'; operationId: OperationId }            // produced only by the client library after a transport failure;
                                                                // retrying with the same operationId is safe
type EngineRefusal = Refusal & {                                // U1 §4.4 Refusal plus the engine's codes (§3.5)
  code: `engine/${string}` | `${PartId}/${string}`; decision?: EventRef; retryAfterMs?: number }

type StreamFrame =
  | { t: 'event'; cursor: Cursor; event: WireEvent }            // committed only; content by ArtifactRef only (R2 D7)
  | { t: 'delta'; after: Cursor; n: number; kind: EphemeralKind; body: JsonObject }   // never stored (R2 §3.5); droppable
  | { t: 'replay_complete'; cursor: Cursor }                    // the ledger replay caught up; live from here
  | { t: 'resync'; reason: ResyncReason; lastDelivered?: Cursor; earliestAvailable?: Cursor }
  | { t: 'slow'; queued: { frames: number; bytes: number }; limit: { frames: number; bytes: number } }
  | { t: 'evicted'; resumeFrom: Cursor; reason: 'queue_overflow' | 'auth_changed' | 'server_shutdown' | 'superseded_session' }
  | { t: 'heartbeat'; at: Instant }
  | { t: 'end'; cursor: Cursor; terminal: TerminalOutcome }    // the run's terminal event was delivered; the stream closes
type ResyncReason = 'store_changed' | 'history_unavailable' | 'replay_budget_exceeded' | 'projection_rebuilt'
type WireEvent = Omit<LedgerEvent, 'content'>                  // R2 §3.3 logical envelope, including `hash` for client-side verify
interface RunChange { cursor: Cursor; status: RunStatus; terminal?: TerminalOutcome['kind']; summary: RunSummary }

interface ApprovalsApi {                                        // approvals are resources (F14)
  list(q: { runId?: RunId; state?: 'pending' | 'resolved'; page?: PageToken }, o?: CallOptions): Promise<Page<ApprovalView>>
  watch(q: { runIds?: RunId[] }, o?: CallOptions): AsyncIterable<ApprovalChange>
  answer(a: { approvalId: ApprovalId; bindingDigest: Digest; approve: boolean; scope: 'once' | 'run' | 'standing';
              pattern?: Scope; operationId: OperationId }, o?: CallOptions)
    : Promise<ControlOutcome<{ decision: EventRef }> | { outcome: 'already_resolved'; resolution: ApprovalResolution }>
}
interface ApprovalView {                                        // a projection of authority.approval.* (S3 §4.10) plus eligibility
  approvalId: ApprovalId; run: RunId; effect: EffectOrdinal; approvalClass: ApprovalClass; deadline: Instant
  requires: CapabilityRequirement[]; preview: ArtifactRef; bindingDigest: Digest
  state: 'pending' | { resolved: ApprovalResolution }; eligible: boolean   // can *this* session's principal answer approve?
}

interface ContentApi {                                          // principal actions (S3 F18; Q-48)
  read(r: { runId: RunId; ref: ArtifactRef; purpose: 'display' | 'review' | 'replay' | 'eval' }, o?: CallOptions): Promise<ContentRead>
  export(r: { scope: { runIds: RunId[] } | { conversation: ConversationId }; profile: ExportProfileRef; plaintext: boolean;
              destination: ExportDestination; operationId: OperationId }, o?: CallOptions): Promise<ControlOutcome<ExportReceipt>>
}
type ContentRead =
  | { state: 'ok'; mediaType: string; size: number; body: { inline: Base64 } | { stream: ContentStreamTicket } }   // large: §4.3 GET
  | { state: 'erased' | 'redacted' | 'expired' | 'missing'; by?: EventRef; replacement?: ArtifactRef }            // R2 §4.3
  | { state: 'denied'; decision: EventRef }                                                                       // recorded (P-audit)

interface DefinitionsApi {                                      // G1-6: versioned declarative documents are the source of truth
  validate(d: { document: DefinitionDocumentJson | DocumentBytes }, o?: CallOptions): Promise<{ issues: Issue[]; digest?: Digest }>
  put(d: { document: DefinitionDocumentJson | DocumentBytes; operationId: OperationId }, o?: CallOptions)
    : Promise<ControlOutcome<{ digest: Digest; kind: DocKind; apiVersion: string }>>    // content-addressed, immutable
  get(r: { digest: Digest }, o?: CallOptions): Promise<DefinitionDocumentJson | EngineRefusal>
  list(q: { kind?: DocKind; name?: string; page?: PageToken }, o?: CallOptions): Promise<Page<DefinitionSummary>>
  tag(r: { name: string; digest: Digest; expected?: Digest | null; operationId: OperationId }, o?: CallOptions)
    : Promise<ControlOutcome<{ name: string; digest: Digest }>>  // a mutable name → digest pointer, compare-and-set
}

interface ServerApi {
  discover(o?: CallOptions): Promise<ServerInfo>                // also answered before authentication, without limits or features
  participants(o?: CallOptions): Promise<ParticipantCatalog>    // native + H1 adapters with fidelity digests (H1 §5.1)
  sinks: NotificationSinksApi                                   // outbound notifications (§3.6; FND-P12-018)
}
interface ServerInfo {
  server: { name: string; version: SemVer; store: StoreId; tier: 'local' | 'team' }
  protocol: { id: EngineProtocolId; current: EngineRevision; supported: EngineRevision[] }   // preferred + accepted (§8)
  features: FeatureTag[]                                        // clients gate on features, never on versions alone (F3, F5)
  limits: { maxFrameBytes: number; maxInlineContentBytes: number; queue: { frames: number; bytes: number };
            maxSubscriptionsPerSession: number; heartbeatMs: number; replayBudgetEvents: number }
  auth: AuthMethod[]                                            // §6
}
```

**The generated client's convenience layer (not on the wire).** `session.runs.start(…)` then `for await (const f of session.runs.subscribe(…))`; `session.approvals.pending()` as an `AsyncIterable<ApprovalView>` that gives a stdio or TUI client the blocking prompt that Codex's server requests give (F14 counter-evidence); automatic resubscription from the last cursor after a reconnect; `unknown` outcomes surfaced, never retried silently except with the same `operationId`.

### 3.4 The method registry and the wire

One registry in `contracts/engine` declares each method once; every artefact in §7 is generated from it.

```ts
declare function defineMethod<P, R>(m: {
  name: `${'session' | 'server' | 'runs' | 'stream' | 'approvals' | 'content' | 'definitions' | 'sinks'}/${string}`
  params: TSchema; result: TSchema; errors: EngineErrorCode[]
  action: PrincipalAction | 'none'                               // §6.5: the authority check the router performs
  mutating: boolean                                              // mutating ⇒ params carry operationId (F16)
  stream?: { frame: TSchema }                                    // subscription methods
  http: { method: 'GET' | 'POST'; path: string } | 'rpc-only'    // HTTP binding route (§4.3)
  since: `1.${number}`; feature?: FeatureTag; stability: 'stable' | 'experimental'; tier: 'C0' | 'C1' | 'C2'
}): MethodSpec<P, R>
```

| Method | Mutating | Principal action (§6.5) | HTTP binding | Tier (of the method in process; every wire binding is C1) |
|---|---|---|---|---|
| `session/hello` | no | none (authenticates) | implicit in every request (headers) | C1 (C0 in process) |
| `server/discover` | no | none | `GET /v1/server` | C0 |
| `runs/start` | yes | `run.start` | `POST /v1/runs` | C0 |
| `runs/send`, `runs/cancel`, `runs/close` | yes | `run.control` | `POST /v1/runs/{id}/inputs`, `…/cancel`, `…/close` | C0 |
| `runs/get`, `runs/list`, `runs/events` | no | `run.observe` | `GET /v1/runs/{id}`, `GET /v1/runs`, `GET /v1/runs/{id}/events` | C0 |
| `runs/subscribe` | no | `run.observe` | `GET /v1/streams?runs=…` (SSE) | C0 (in process), C1 (wire) |
| `runs/watch` | no | `run.observe` (filtered per run) | `GET /v1/streams?watch=…` (SSE) | C1 |
| `stream/unsubscribe` | no | none | close the SSE response | C1 |
| `approvals/list`, `approvals/watch` | no | `run.observe` | `GET /v1/approvals`, SSE | C0 / C1 |
| `approvals/answer` | yes | `approval.answer` (S3) | `POST /v1/approvals/{id}/answer` | C0 |
| `content/read` | no | `content.read` (S3; decided for non-owners at C1) | `GET /v1/runs/{id}/content/{digest}` | C0 |
| `content/export` | yes | `content.export` (S3; always a recorded decision) | `POST /v1/exports` | C0 (no content) / C1 (profiles) |
| `definitions/validate`, `get`, `list` | no | `definition.read` | `POST /v1/definitions:validate`, `GET …` | C0 |
| `definitions/put`, `definitions/tag` | yes | `definition.write` | `POST /v1/definitions`, `PUT /v1/definition-tags/{name}` | C0 |
| `server/participants` | no | `run.observe` | `GET /v1/participants` | C1 |
| `sinks/put`, `sinks/list`, `sinks/delete`, `sinks/test` | yes / no | `server.admin` or the sink owner | `…/v1/sinks` | C1 |

**Wire rules.** JSON-RPC 2.0 objects with `"jsonrpc": "2.0"` always sent and tolerated when absent (F8); no batches (subscriptions and idempotency are per request, and MCP `2026-07-28` also sends one message per POST, F6); requests from client to server, notifications from server to client (`stream/frame { subscription, frame }`), never server-initiated requests (F14); method names `<resource>/<verb>`; params by name only; every JSON value I-JSON (U1 C10), `Seq` a number below 2^53 (R2 D12).

### 3.5 Errors and refusals

Protocol-level failures are JSON-RPC errors; domain outcomes are typed values (U1 C4: expected failures are values of the operation's own type).

| JSON-RPC code | `data.code` | Meaning | Retry |
|---|---|---|---|
| −32700, −32600, −32601, −32602 | `engine/parse`, `engine/invalid_request`, `engine/method_not_found`, `engine/invalid_params` | JSON-RPC's own (F8) | no |
| −32010 | `engine/protocol_unsupported` | no overlap of revisions; `data: { requested, supported }` (§8) | after downgrade |
| −32011 | `engine/not_authenticated` | no or invalid credential | after re-authentication |
| −32012 | `engine/forbidden` | the principal action was denied; `data.decision` is the recorded `EventRef` | no |
| −32013 | `engine/not_found` | run, approval, definition or content ref unknown *to this principal* (no existence oracle) | no |
| −32014 | `engine/conflict` | compare-and-set lost (definition tag, expected head) | after re-read |
| −32015 | `engine/overloaded` | admission or queue limit; `data.retryAfterMs` (Codex uses −32001 for the same, F2) | yes |
| −32016 | `engine/payload_too_large` | above `limits.maxFrameBytes` or `maxInlineContentBytes` | with a content upload |
| −32017 | `engine/feature_unavailable` | the method or field needs a feature this session did not negotiate | no |

Run-level refusals (`refused/denied`, `refused/definition_invalid`, `refused/enforcement_unavailable`, …) arrive as `ControlOutcome.refused` carrying K1's `RefusalReason` (K1 §6.1) or K7's `Issue[]`; they are not JSON-RPC errors, because the operation was understood and refused by the engine's own rules.

### 3.6 Data model and ledger events

The engine writes through the same `RunWriter` and system stream as every other producer (R2 §3.3, §3.7). Nothing it adds is captured content.

| Kind | Stream | When | Payload (metadata only) | Status |
|---|---|---|---|---|
| `ledger.run.created` + optional `origin` | run header (R2 REQ-RUN-202) | `runs/start` | `origin: { surface: 'cli' \| 'web' \| 'acp' \| 'server' \| 'sdk'; protocol?: { id, revision }; client?: { name, version }; session?: SessionId }` | **additive field on a ledger kind**: routed to X1 (vocabulary convergence) as a schema minor |
| `ledger.input.received` + optional `via` | run | `runs/send` | `operationId` (already K1's), `via: { session, revision }` | additive field: X1 |
| `authority.approval.resolved` + `decider.session` | run | `approvals/answer` | the answering session and principal (S3 already records the decider) | additive field: X1 |
| `server.session.opened` / `.closed` | system stream (R2 §3.5) | after authentication / on close | `session`, `principal`, `client`, `transport`, `negotiated: { protocol, revision, features digest }`, `authMethod`, `peer: 'process' \| 'loopback' \| 'lan' \| 'remote'`, close `reason` | new, owner `server`, retention `audit`, C1 |
| `server.notification.intended` / `.delivered` / `.failed` | system stream | outbound sink delivery (REQ-RUN-204: a notification is an external action, so the intent commits first) | `sink`, `subject: { run?, approval? }`, `eventType`, `attempt`, `status` | new, owner `server`, C1 |
| `authority.decision.recorded` (principal subject) | system stream | non-owner `content/read` at C1, every content-bearing `content/export`, `definition.write` on a team server | S3's payload with `subject: { principal }` | S3's kind; P-audit indexes it (R2 §6.3) |

Subscriptions, queues and session state are memory only; they are rebuilt from clients' cursors after a restart (§5).

### 3.7 State transitions

```mermaid
stateDiagram-v2
  [*] --> sent: client sends request with operationId
  sent --> accepted: engine commits the event the operation produces (receipt = its cursor)
  sent --> refused: authority, admission or validation refuses before any mutation
  sent --> unknown: transport fails before a response (client-side only)
  unknown --> accepted: retry with the same operationId → replayed = true, original receipt
  unknown --> refused: retry is refused (for example the run has ended)
  accepted --> [*]
  refused --> [*]
```

```mermaid
stateDiagram-v2
  [*] --> pending: authority.approval.requested committed (S3 §4.10)
  pending --> resolved: first valid approvals/answer recorded (bindingDigest matches, principal eligible)
  pending --> expired: deadline → typed deny (decider 'deadline', K1 §6.3 row 21)
  pending --> invalidated: resume unattended or without a channel → typed deny (S3 §4.7 item 6)
  resolved --> resolved: later answers receive already_resolved with the recorded resolution
  resolved --> [*]
  expired --> [*]
  invalidated --> [*]
```

### 3.8 Producers and consumers

| Consumer | Uses | Transport | Owner |
|---|---|---|---|
| CLI/TUI (reference agent) | the whole API; approvals as prompts | in process (C0); Unix socket or stdio to a local server (C1) | U2 |
| Web app | runs, streams, approvals, content reads, definitions | same-origin WebSocket or HTTP + SSE (C1) | U3 |
| ACP agent (Heniochos as an ACP agent) | `runs/start` per ACP session, `runs/send` per prompt, `runs/subscribe` mapped to `session/update`, `approvals/*` mapped to `session/request_permission` | in process or stdio | H2 |
| Notification sinks | `run.*` terminal and `awaiting_*` changes, `approval.requested` | outbound HTTPS (C1) | U4 (sink), S7 (what to notify) |
| Triggers (webhook, schedule) | `runs/start` with a definition tag | in process | W3, R5 |
| Conformance kit | recorded transcripts replayed against a server | every transport | L7 |
| Third-party clients | the generated JSON Schema bundle and OpenAPI document | any | adopters |

The engine consumes: `kernel` and `hosting` (participants), `compose` and `documents` (definitions and plans), `ledger` and its stores (R2), `authority` (S3), the content store and keystore seam (R2 §4, S4), `identity` (L6, C1).

### 3.9 Failure and recovery

| Failure | Behaviour |
|---|---|
| Client disconnects mid-stream | Subscriptions end; runs are unaffected (a detach never cancels a run). The client resubscribes from its last cursor (§5.3). |
| Response to a mutating call lost | The client library reports `unknown`; a retry with the same `operationId` returns the original receipt with `replayed: true` (F16). |
| Engine process crash | Runs driven by it become `suspended` (K1 §6.2); a restarted engine resumes them under R4's policy; clients reconnect and resubscribe; nothing is lost that was committed. |
| Ledger unavailable | Mutating calls are `refused` with `engine/overloaded` or a driver stop; reads fail with the same code; no partial state is visible (R2 §3.8). |
| Slow consumer | `slow` frame at 75 % of the queue budget, then `evicted { resumeFrom }` and the subscription is dropped; deltas are shed before events (§5.4). |
| Store replaced (restore, tier move) | A cursor naming another `store` gets `resync { reason: 'store_changed' }`; the client re-lists (§5.3). |
| Authentication revoked mid-session | Codex binds a connection to its auth generation and invalidates queued work when it changes (F2); the engine does the same: `evicted { reason: 'auth_changed' }`, then `engine/not_authenticated`. |
| Two sessions answer one approval | The decision point records the first valid answer; the second receives `already_resolved` (F14). |
| A definition tag moved concurrently | `engine/conflict`; runs started by digest are unaffected because a digest is immutable. |

### 3.10 Authority and security obligations

- Every method names its principal action, and the router asks `authority` before acting (§6.5); a session holds no ambient authority and a token never proves live authority (S3 §4.7 item 3 re-validates; F10).
- Runs never hold principal actions (S3 REQ-SEC-209): the engine refuses any `runs/*`, `content/*` or `approvals/*` call made with a credential minted for a run or a participant.
- Content is decrypted only in the engine process, under the reading principal's decision (R2 §4.5; S3 F18); plaintext leaves only through `content/read` responses on an authenticated session or a `content/export` with `plaintext: true`, which is a recorded `content.export` decision and a provenance entry (Q-48; R2 §7.4).
- Server-driven runs get the same sandbox posture as local runs: on by default and fail-closed (Q-41); a weaker mode is a named capability granted through authority, never a server flag.
- Errors and frames never carry captured content (U1 C4); `WireEvent` bodies are metadata by construction (R2 REQ-RUN-210).

### 3.11 Resource expectations

- **Delivery latency** (F11): in-process subscribers p50 0.05 ms; cross-process on Postgres p50 0.35–0.82 ms, p99 2.2–4.5 ms on this host; SQLite second-process polling at 1 ms p50 0.68 ms, p99 1.36 ms. Network hops to remote clients add their own round trip (not measured; OBS-U4-001).
- **Replay on reconnect:** a 20-event tail read took 78 µs on SQLite and 285 µs on Postgres, and a full 2,412-event run replay 14.6 ms and 20.5 ms (R2 F10).
- **Memory per subscription:** bounded by the queue budget (proposal: 1,000 frames or 4 MiB, whichever comes first; advertised in `limits.queue`).
- **CPU:** a polling local consumer costs about 1 % of a core at 1–5 ms (F11); notification-driven delivery costs nothing when idle.

### 3.12 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-U4-A1 | The CLI (in process), a stdio client and a WebSocket client run the same recorded scenario (start, stream, approve, cancel) against one engine and see identical `WireEvent` sequences and outcomes | fixture-verified | C0 (in process) / C1 (wire) |
| AC-U4-A2 | A mutating call retried with the same `operationId` after a forced connection drop returns `replayed: true` and the original receipt, and the ledger holds exactly one event for it | fixture-verified | C1 |
| AC-U4-A3 | Every method in the registry declares a principal action, and a fixture calling each method with a session lacking that action receives `engine/forbidden` with a recorded decision | fixture-verified | C1 |
| AC-U4-A4 | No `WireEvent`, error message or frame in the conformance corpus contains a planted content marker (content only through `content/read`) | fixture-verified | C0 |
| AC-U4-A5 | Two sessions answering one approval: the first valid answer is recorded, the second receives `already_resolved` with the same resolution | fixture-verified | C1 |

### 3.13 Tier hypothesis, build round and theses

- **C0:** `contracts/engine` (types, registry, schemas), the in-process engine the CLI uses, `server/discover`, runs, approvals, content reads, definitions, the drift check (§7).
- **C1:** the `server` composition with stdio, Unix-socket, WebSocket and HTTP + SSE bindings, team-local authentication (§6), notification sinks, `runs/watch`, P-audit-recorded reads.
- **C2:** multi-process servers that route control to the fence holder, run fork over the wire (with R4), offline-then-sync (§5.7).
- **Build round:** the in-process engine and the schema registry land with the reference agent in round 1, so the CLI is the engine's first client; the wire bindings follow in the first C1 round.
- **Theses:** T7 library of parts **supports** (the server is a composition; protocol-only adoption is possible, §3.14); T1 one logical ledger **supports** (the API exposes the ledger, resume is the ledger cursor, F15); T8 integration as moat **weakens slightly** (protocol fronts with negotiation and resume exist elsewhere: OpenClaw, Qwen, Codex; F1–F5; §11.1).

### 3.14 Standalone-adoption story

1. **The server without the reference agent.** A team runs `server` with its own definitions and hosted participants (H1 adapters) and drives it from its own UI through the generated TypeScript client or any JSON-RPC client generated from the published JSON Schema bundle. It never imports `reference-agent`; the kernel is loaded only if a definition names a native participant.
2. **The protocol without the server.** A platform that already runs its own harness on Heniochos parts (a hand-rolled loop on `ledger`, `authority`, `budget`; U1 §7.5) implements `heniochos/engine@1` itself and passes the published conformance kit (L7). The Heniochos web app and CLI then work against it unchanged. The minimum it must serve is `server/discover`, `runs/start|send|cancel|get|events|subscribe`, `approvals/list|answer` and `content/read`, with cursors over its own R2-conformant store.
3. **In process, no network.** An application embeds the engine:

```ts
const engine = createEngine({ tier: 'local' }, { ledger, keystore, authority, participants: { native: kernelParticipant, codex: codexAdapter }, documents })
const s = unwrapSession(await engine.open({ client: { name: 'my-app', version: '1.0.0' }, protocol: { min: '1.0', max: '1.0' }, auth: { kind: 'process' } }))
const { value } = await s.runs.start({ definition: { name: 'triage@stable' }, task: { inline: utf8b64(text), mediaType: 'text/plain' }, operationId: uuidv7() })
for await (const f of s.runs.subscribe({ from: { run: value.runId, seq: 0 } })) { if (f.t === 'end') break; render(f) }
```

## 4. Part U4-B — transports and the transport matrix

### 4.1 Responsibility and boundary

Bind the one engine protocol to the transports its clients need, with the same messages on each, so that a transport is an adapter and never an owner (OpenClaw's repository rule says "Transports may need different adapters, never competing owners", `openclaw/openclaw@0f46faecf63c:AGENTS.md#L20-L20`, docs at pin). The bindings live in `server` (and its satellites where a third-party library is needed); the in-process binding lives in `contracts/engine` as types plus a tiny in-memory pair in `server`.

**Dependencies (Q-6, Q-46, Q-47).** The stdio, Unix-socket and HTTP + SSE bindings need only `node:net`, `node:http`, `node:https` and `node:tls`. A WebSocket *server* is not assumed to be available from `node:` built-ins (Node's global `WebSocket` is a client; a server API was not looked for), so the WebSocket binding lives in a satellite, `server-ws`, whose library L3 admits under the 7-day floor and the security-release exception (Q-6, Q-47), exact-pinned. The `server` composition itself then carries no transport library (U1 R6 applies to core parts; keeping the composition free of one makes the WebSocket binding optional).

### 4.2 The transport matrix

| Transport | Framing | Authentication | Multi-client | Resume after disconnect | Backpressure | Local / remote | Browser | Tier |
|---|---|---|---|---|---|---|---|---|
| **In process** | none: `Engine` calls; streams are `AsyncIterable` (U1 C7) | the embedding process is the principal (`auth: { kind: 'process' }`), bound to the OS user | one per call site; any number of sessions in one process | the caller re-calls `subscribe(from: cursor)` | pull (U1 C7: producers do not buffer ahead of the consumer) | local | no | **C0** |
| **stdio JSON-RPC** | newline-delimited JSON-RPC 2.0, one message per line, no embedded newlines, logs to stderr only (MCP's stdio rule, F6) | the parent that spawned the server is the principal (`process`); no credential on the wire | no: one client per child process | the client respawns or reconnects to a long-lived server and resubscribes from its cursor; runs driven by a child that exits are `suspended` (driver stop `host_shutdown`, K1 §6.2) and resumable by another engine | pipe flow control plus the per-session queue (§5.4) | local | no | **C1** |
| **Unix domain socket JSON-RPC** | as stdio, over a stream socket at `~/.heniochos/run/engine.sock`, mode 0600, in a 0700 directory | the socket's and its directory's file permissions bound it to the OS user (recorded as `peer: 'process'`); no peer-credential check is assumed, because none was verified in Node's `net` API; a local credential (§6.2) is still required by default | yes: CLI, TUI and the web app's backend share one local engine | resubscribe from cursor; the engine outlives its clients | per-session queue | local | no | **C1** |
| **WebSocket JSON-RPC** | one JSON-RPC message per text frame; `permessage-deflate` optional above 1 KiB (OpenClaw's measured threshold, F3 transport doc); 64 KiB cap before authentication, `limits.maxFrameBytes` after (OpenClaw's pre-auth cap, F3) | non-browser: `Authorization: Bearer` on the upgrade; browser: same-origin session cookie plus an Origin allowlist checked at upgrade (browsers cannot set headers and do send cookies, F7) | yes | `session/hello` then `runs/subscribe { from: cursor }`; the server replays the committed suffix from the ledger, then `replay_complete` (§5.3) | per-session queue; `slow` at 75 %, `evicted { resumeFrom }` on overflow (Codex disconnects a slow connection at 128 queued messages, F2; Qwen warns at 75 %, F5); heartbeat frames | loopback by default; remote only with TLS (`wss`) or a declared trusted proxy (§6.3) | yes (same origin) | **C1** |
| **HTTP + SSE** (request/response POST plus one multiplexed SSE stream; MCP's Streamable HTTP shape, F6) | requests: one JSON-RPC object per `POST /v1/rpc`, or the REST-style routes of §3.4, JSON responses; events: `text/event-stream` on `GET /v1/streams`, one frame per SSE event with `id:` = the cursor and `event:` = the frame type; `X-Accel-Buffering: no`; comment-line keep-alives (F6) | `Authorization: Bearer` (non-browser); same-origin session cookie plus Origin allowlist and a required custom request header on POST (browser); a short-lived single-use stream ticket in the query is the fallback for cross-origin `EventSource` (F7) | yes; one stream per client multiplexes many runs (the HTML standard's per-server connection warning, F7) | native: `EventSource` sends `Last-Event-ID` = the last cursor on reconnect (F7), and the server resumes from it; a multiplexed stream's id carries a compact map of per-run cursors | per-stream queue as WebSocket; HTTP/2 flow control where available | loopback by default; remote with TLS | yes (`EventSource` or `fetch`) | **C1** |
| *Adapter faces (not engine transports)* | ACP over stdio (H2); MCP server (H2); A2A JSON-RPC (W4/H2); AG-UI 1.0 event projection over SSE (U3, F17) | each protocol's own, mapped onto an engine session | per protocol | per protocol, backed by the engine cursor | per protocol | per protocol | AG-UI yes | C1–C2 (owners decide) |

**Rejected transports.** gRPC and Connect (a second schema language and a browser proxy, §3.2 F); long polling (SSE covers the browser case with native resume, F7); raw TCP with a custom framing (no advantage over WebSocket, and no browser path). An outbound-connected execution worker (the harness/compute seam of P6 F37) is a sandbox transport for S2, not a control-plane transport.

### 4.3 The HTTP binding is generated, not written

Each registry entry declares its route (§3.4). The build emits an OpenAPI 3.1 document whose schema objects reference the same generated JSON Schema 2020-12 files, which OpenAPI 3.1 allows because its Schema Object is a superset of 2020-12 (F9). `POST /v1/rpc` accepts any registry method as a JSON-RPC object, so a client may use JSON-RPC over HTTP without the REST routes; both paths call the same handler. Every HTTP request carries `Heniochos-Protocol: 1.<minor>` (MCP's per-request version header, F6); a request without it is treated as the server's lowest supported revision and answered with that revision in the response header.

**Large content.** `content/read` returns bytes inline up to `limits.maxInlineContentBytes` (proposal 256 KiB) and otherwise a `ContentStreamTicket` for `GET /v1/runs/{id}/content/{digest}` with `Range` support; on the server tier the handler streams from the object store for blobs above R2's threshold (OBS-R2-004, owned by L5 with U4: U4's design needs only that the handler can stream either `bytea` or an object, which both tiers allow).

### 4.4 Failure and recovery per transport

- **stdio:** a broken pipe ends the session; the engine child exits after draining commits, so every run it drove is `suspended` with a recorded driver stop (K1 §6.2) and the next engine to open the store resumes it under R4's policy.
- **WebSocket:** a close without a `stream/frame { t: 'end' }` means "resubscribe from the last cursor"; the client library backs off from 1 s to 30 s (OpenClaw's reference client defaults, F3), and never replays mutating requests whose outcome it does not know except with their original `operationId`.
- **SSE:** the browser reconnects by itself (F7); the server answers a `Last-Event-ID` whose store differs from its own with `resync { reason: 'store_changed' }` and closes the stream with HTTP 204 if the run no longer exists for this principal (the HTML standard's "stop reconnecting" signal, F7).

### 4.5 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-U4-B1 | One recorded transcript passes on all four wire transports and in process with identical results (L7's conformance kit) | fixture-verified | C1 |
| AC-U4-B2 | A browser fixture (headless) reconnects an `EventSource` after a forced drop and receives every committed event exactly once, using only `Last-Event-ID` | fixture-verified | C1 |
| AC-U4-B3 | A WebSocket upgrade with a foreign `Origin` is refused with 403 before any frame is read; a non-loopback listener without TLS or a declared proxy refuses to start | fixture-verified | C1 |

## 5. Part U4-C — sessions, multi-client attach/detach and resume

### 5.1 Responsibility and boundary

U4-C defines what a client session is, how clients attach to and detach from runs, how a reconnecting client resumes, how the server sheds load, and how several clients that watch one run share its inputs and its approvals. It does not define who a principal is (L6) or which approval policies beyond first-responder exist (S7).

### 5.2 Sessions, drivers and observers

- **A run is independent of every session.** It is a ledger object (R2); its *driver* is the engine process that holds its writer fence (R2 §3.3 `RunWriter`). Clients are *observers* that subscribe and *controllers* that send inputs, cancel or answer approvals, subject to authority. Detaching never cancels a run; an idle run needs no client at all (K1 §7.2: "An `idle` run needs no live driver").
- **Attach** = `runs/subscribe { from }` (observe) plus the right to call `runs/send`, `runs/cancel` and `approvals/answer` (control), each a separate principal action (§6.5). There is no exclusive "attach lock": inputs from several controllers are serialized by the driver in commit order, each with its own `operationId`, and K1's `whenBusy` rules decide steer versus follow-up (K1 §5.10, §6.3 row 34).
- **Presence.** The engine knows which sessions are subscribed to a run and whether each is interactive. It exposes a count to authorized observers and provides the "live interactive surface for this run" fact that S3's `human-interactive` approval class needs (S3 §4.7 item 1: "attests as live for this run"; attestation strength is S7's).

```mermaid
stateDiagram-v2
  [*] --> connecting: transport opened
  connecting --> negotiating: session/hello (or first HTTP request)
  negotiating --> refused: no revision overlap (engine/protocol_unsupported) or authentication failed
  negotiating --> active: principal bound, revision and features fixed, server.session.opened committed
  active --> active: subscribe / unsubscribe / requests
  active --> slow: queue above 75 % of budget (slow frame)
  slow --> active: queue drained
  slow --> evicted: queue overflow → evicted { resumeFrom } per subscription
  evicted --> active: client resubscribes from resumeFrom
  active --> draining: client close, server shutdown, credential revoked
  draining --> closed: server.session.closed committed
  refused --> [*]
  closed --> [*]
```

### 5.3 Cursors, replay and resync (resolves FND-P1-008 and the U4 part of FND-P4r1-007)

- **The cursor** is `{ store, run, seq }`. `store` plays the role of Qwen's event epoch (F5): a cursor minted by another store (a restored backup, a moved tier, a different server) is never mistaken for a caught-up one.
- **Resume** = `runs/subscribe { from: cursor }`. The engine reads `events(run, { after: seq })` from the ledger and sends them as `event` frames, then `replay_complete`, then live frames. Live frames are published only after commit (R2 §3.5), so replay and live join without a gap or a duplicate: the engine switches from reading to publishing at the head it last read, and suppresses any live frame at or below it.
- **Deltas** are tagged with the committed cursor they follow and an ordinal `n` within it. They are never replayed: after a reconnect the committed events that closed them (for example `model.call.completed`) supersede them, so a client that missed deltas loses only intermediate text (P1 F26: VoltAgent needs a separate stream cache because it has no ledger; Heniochos does not).
- **Resync** happens only for the reasons in `ResyncReason`, each with a defined position in the stream:

| Reason | When | Frame position | Client action |
|---|---|---|---|
| `store_changed` | the cursor's `store` differs from the server's | first frame, before any replay | re-list runs, restart from `seq: 0` of the runs it still sees |
| `history_unavailable` | the run expired or its prefix was pruned (R2 §7.3) | first frame, with `earliestAvailable` | fetch a snapshot projection (`runs/get`) and continue from `earliestAvailable` |
| `replay_budget_exceeded` | the suffix exceeds `limits.replayBudgetEvents` | after the replayed prefix, before `replay_complete` | page the rest with `runs/events` (Qwen's rule, F5) |
| `projection_rebuilt` | a cross-run `runs/watch` projection was rebuilt (R2 §6.2) | first frame | re-list |

- **Cross-run streams** (`runs/watch`, `approvals/watch`) keep per-run cursors, never a store-wide sequence (R2 F17). A reconnecting client sends `since: { runId: seq }` for the runs it tracks; the engine registers the subscription first and then returns a snapshot to reconcile (OpenClaw's order, F3), so no change falls between them.

### 5.4 Backpressure and load shedding

- Each session has a bounded outbound queue (proposal: 1,000 frames or 4 MiB, advertised in `limits.queue`). At 75 % the engine sends a `slow` frame (Qwen's threshold, F5); on overflow it first drops queued deltas (counting them), then evicts the subscription with `evicted { resumeFrom }` (Codex evicts the whole connection at 128 messages, F2). Eviction is lossless because the client resumes from the ledger.
- Pull transports (in process, stdio) apply backpressure by not reading ahead (U1 C7).
- Pre-authentication limits: 64 KiB frames and a per-address connection budget before authentication (OpenClaw's defaults, F3), a connect deadline, and rate limits on failed authentication.
- `engine/overloaded` with `retryAfterMs` when admission of new runs would exceed the deployment's run limits.

### 5.5 Approvals with several clients (with S7)

- Every pending approval is listed and pushed to every session subscribed to its run or to `approvals/watch`. `eligible` says whether this session's principal could approve under S3's approval classes; any eligible principal may deny (S3 §4.7 item 1).
- The first `approvals/answer` whose `bindingDigest` matches and whose principal is eligible is recorded by the decision point; later answers receive `already_resolved` with the recorded resolution (F14). This is Qwen's `first-responder` policy (F5); `designated` (only the run's principal), `consensus` and `local-only` are S7 decisions (open question 2), configured in `authority` and the approval channel, not in the engine, which only forwards answers to `DecisionPoint.answer` (S3 §4.9).
- Deadlines and resume follow S3 §4.7 items 5–6: an unanswered approval survives client disconnects and driver stops until its deadline; when a run resumes with no eligible session attached and no notification sink able to reach an approver, it becomes a typed deny (`decider: 'resume-invalidated'`).

### 5.6 The local server and the team server (resolves the U4 part of FND-R2-009 and FND-R2-017)

- **Local tier (single user, SQLite).** One engine process per Heniochos home owns the store and every run in it, so every writer is that process (SQLite allows one writer at a time; four local writers gained no throughput and paid tens of milliseconds at p99, R2 F9, whose counter-evidence notes that one process holding one connection avoids the busy-wait tail). The CLI, the TUI and the web app's backend attach to it over the Unix socket. Live delivery inside it is the in-process commit callback (F11: p50 0.05 ms). A second process that opens the same store read-only (for example `ledger verify`) polls `data_version` at 1–5 ms (F11); `fs.watch` is not used (F12).
- **Team tier (Postgres).** Engine processes share a Postgres store, each driving the runs whose fence it holds (R2 §5.2: "many writers, one per run"). At C1 a team server runs one engine process; the other processes on the store are R2's projector workers (P-audit, P-eval, P-span), export jobs and a standby engine, and they are what cross-process delivery serves at C1. Cross-process live delivery is a `NOTIFY` carrying `<run>:<seq>` inside the append transaction plus a per-run cursor read by every process that has subscribers or a projection cursor for that run (F11: p50 0.35–0.82 ms, p99 2.2–4.5 ms on this host; every event once and in order under four concurrent writers). At C2 several engine processes serve clients, and a control request for a run whose fence another process holds is forwarded to that process (OpenClaw's local-state-owner routing is the same idea, F3).
- **Choosing.** `tier: 'local'` refuses non-loopback listeners unless a trusted proxy is declared and refuses principals other than the owner; `tier: 'team'` requires Postgres (R2 REQ-RUN-245) and the team-local identity of §6.3.

### 5.7 Offline-then-sync (scenario S-h, with L5; answers the U4 part of R2 open question 8)

A laptop run stays owned by the laptop's fence (R2 §5.4). Proposed methods behind a feature tag `sync/runs@1` (C2): `sync/offer { run, head: { seq, hash } }` → the server answers with the `seq` it already holds; `sync/push { run, after, events, blobs }` appends a `(runId, seq)` suffix after checking head-hash continuity; the server holds a read-only mirror (no fence) until an explicit `runs/takeover` (R2 `takeover`), which the laptop's engine must have released or which an operator forces. Content moves only when the export profile includes it and is re-encrypted under the target keystore (R2 §5.4). L5 decides topology and whether C2 needs it at all.

### 5.8 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-U4-C1 | Kill and restart a client's transport at 20 random points during a run; after each reconnect from its last cursor the client holds every committed event exactly once in order, and the run's outcome is unchanged | fixture-verified | C1 |
| AC-U4-C2 | A cursor from another store gets `store_changed` before any replayed event; a cursor before a pruned prefix gets `history_unavailable` with `earliestAvailable` | fixture-verified | C1 |
| AC-U4-C3 | A consumer that stops reading is sent `slow`, then `evicted { resumeFrom }`, and on resubscribing loses no committed event; the engine's memory stays within the advertised queue budget | fixture-verified | C1 |
| AC-U4-C4 | Cross-process live delivery on the team tier meets p50 ≤ 2 ms and p99 ≤ 10 ms from commit to delivery on L7's reference host (this host measured p50 0.82 ms, p99 4.5 ms, F11) | live-executed | C1 |

## 6. Part U4-D — authentication and authority at the server boundary (with L6)

### 6.1 Responsibility and boundary

U4-D fixes the mechanisms the server needs to authenticate a client and bind it to a principal, consistent with Q-14 (single user plus team-local authentication in spec 1) and Q-5 (no SaaS). L6 owns the identity model (accounts, roles, recovery, external identity providers, legal duties); this part proposes mechanisms and records what L6 must decide (open question 1). Every authenticated session is then subject to S3's authority for each principal action.

### 6.2 Local single-user mode (C0 in process; C1 on loopback)

- **In process and stdio:** the principal is the OS user that runs the process; no credential crosses a wire.
- **Unix socket:** mode 0600 in a 0700 directory under the Heniochos home, so only the owning OS user can connect; the engine still requires the local credential below, because a peer-credential check is not assumed to be available from `node:` APIs (L5 may add one through a native helper under ADR).
- **Loopback TCP (WebSocket, HTTP):** bound to 127.0.0.1 by default (MCP SHOULD, F6; Codex, F2; opencode, F10); a 256-bit random server secret generated at first start and persisted with mode 0600 beside the keystore (opencode's default, F10); clients present a session token derived from it; **no unauthenticated loopback mode by default**, because a token-less loopback daemon gives every local process and every DNS-rebinding page operator authority (P4 F19 counter-evidence; MCP's DNS-rebinding warning, F6). An explicit `auth: none` exists only for the in-process and stdio transports.
- **Tokens:** HMAC-SHA-256-signed session tokens `{ principal, client, scopes, issuedAt, expiresAt, generation }` keyed from the server secret, so rotating the secret revokes every token (opencode, F10); long-lived tokens (device tokens, §6.3) are stored as SHA-256 digests and compared in constant time (Codex's capability token, F2; Qwen's A2A grants, F10).

### 6.3 Team-local mode (C1; L6 confirms)

- **Principals** are accounts held by the server itself (no external identity provider required in spec 1, Q-14). An operator creates the first account at install; further principals join by a one-time pairing code issued by an operator (OpenClaw's pairing approval with device tokens, F3).
- **Devices.** Each client installation gets a device token bound to `{ principal, device, scopes }`, rotatable and revocable, with rotation unable to widen scopes (OpenClaw's `device.token.rotate` rules, F3 auth doc). Challenge-signed device keys (OpenClaw's `connect.challenge` nonce signed by a device key, F3) are a C2 option that L6 may pull forward.
- **Remote access** requires TLS on the listener or an explicitly declared trusted reverse proxy or tunnel that terminates TLS and forwards the client identity (OpenClaw's `trusted-proxy` and Tailscale modes, F3 auth doc); the server refuses to start a non-loopback listener otherwise (Codex refuses an unauthenticated non-loopback bind, F2). Remote access is opt-in and never the default (opencode's opt-in tunnel, F10).

### 6.4 Browsers (the web app, U3)

- The web app is served by the server from its own origin. It authenticates with a login that sets an `HttpOnly`, `Secure` (except on loopback), `SameSite=Strict` session cookie; WebSocket upgrades and SSE requests carry that cookie, since browsers cannot attach headers to either (F7).
- Because cookies are sent cross-site, **every** WebSocket upgrade and SSE or POST request is checked against an Origin allowlist (the server's own origin plus configured ones) and refused with 403 otherwise (MCP MUST, F6; Codex rejects every Origin, F2, which is the degenerate allowlist). State-changing POSTs also require a custom header (`Heniochos-Protocol`), which a cross-site form cannot send.
- `--allow-origin '*'` is refused at start, as Qwen refuses it without a token (F10).
- A cross-origin `EventSource` that cannot use the cookie uses a short-lived, single-use stream ticket minted by an authenticated POST (F7).

### 6.5 Scopes are principal actions, generated from the schema (resolves FND-P3-008)

- The server has no scope vocabulary of its own. A session's token carries a **cap** on S3's principal-action vocabulary (`heniochos/principal-action@1`: `content.read`, `content.export`, `approval.answer`, `policy.write`, `grant.revoke`; S3 F18), extended with the actions the engine needs: `run.start`, `run.observe`, `run.control`, `definition.read`, `definition.write`, `server.admin`. The extension is a proposal to L6 and X1 (S3 is frozen; open question 3).
- The method registry names each method's action (§3.4), and the router asks `authority.decide` with a principal subject before running it; the token's cap only narrows what the session may ask for. A token is never live authority (S3 §4.7 item 3; Qwen's "trust is not an ACL", F5).
- **Default policy (proposal for L6):** a run's owner (`RunHeader.principal`) holds every run action and `content.read` for it; other principals get nothing on another's runs unless a grant names them; every non-owner `content.read` and every content-bearing `content.export` is a recorded decision in P-audit (S3 REQ-SEC-241; FND-S3-018); plaintext export also needs `plaintext: true` in the call (Q-48).
- **Generated documentation.** The scope and action reference, like the method, event and error references, is generated from the registry and checked for drift (§7), so the defect of F4 (eight scopes documented as "the full closed set" against ten in code, still at OpenClaw's newest release) cannot recur.

```mermaid
sequenceDiagram
  participant B as Browser (U3 web app)
  participant S as server (engine)
  participant A as authority (S3)
  participant L as ledger (R2)
  B->>S: POST /v1/login (credential) — Origin checked
  S-->>B: Set-Cookie: session (HttpOnly, SameSite=Strict)
  B->>S: WebSocket upgrade with cookie — Origin checked
  S->>S: session/hello: negotiate revision, bind principal
  S->>L: append system stream server.session.opened
  B->>S: content/read { runId, ref }
  S->>A: decide(content.read, subject: principal, run)
  alt owner (C0/C1) or granted
    A-->>S: permit (non-owner: authority.decision.recorded in P-audit)
    S-->>B: { state: 'ok', body }
  else denied
    A-->>S: deny (recorded)
    S-->>B: { state: 'denied', decision }
  end
```

### 6.6 Failure, security and resource notes

- **Credential theft on the host:** a 0600 secret protects against other users and browsers, not against the user's own processes (F10 counter-evidence); that is the same boundary S3 F18 accepts for the local ledger file.
- **Revocation** takes effect on the next request and evicts live subscriptions (`evicted { reason: 'auth_changed' }`), as Codex invalidates a connection when its auth owner generation changes (F2).
- **Audit:** `server.session.opened` / `.closed` record the method of authentication, the peer class and the negotiated revision in the system stream (§3.6), at retention class `audit`.
- **Cost:** HMAC verification per request and a constant-time digest comparison per device token are negligible next to a ledger read.

### 6.7 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-U4-D1 | A loopback listener rejects a request without a valid token; rotating the server secret makes every previously issued session token fail | fixture-verified | C1 |
| AC-U4-D2 | A non-owner `content/read` on a team server produces an `authority.decision.recorded` with a principal subject in the system stream before any byte is returned; a denied read returns `denied` with that decision | fixture-verified | C1 |
| AC-U4-D3 | A `content/export` with `plaintext: true` is refused unless the principal holds `content.export`, and when permitted is recorded with its destination in the provenance index | fixture-verified | C0 (recorded decision) / C1 |
| AC-U4-D4 | No route answers without a principal action check: a static check over the registry fails the build if a method has no `action` (other than `session/hello` and `server/discover`) | fixture-verified | C0 |

## 7. Part U4-E — schema-first generation and the drift check (OL-120)

### 7.1 Responsibility and boundary

The brief's acceptance item is "Schema-first: one schema source generates clients (CC7-style drift check)": generated clients, schemas and documentation are regenerated in CI and any difference fails the build. U4-E applies U1's rule (U1 §4.3 C2, §5.11; REQ-DX-122, REQ-DX-123) to the wire. L7 runs the gates; L4 chooses the tooling.

### 7.2 The one source and what is generated from it

- **Source:** the TypeBox values in `contracts/engine` (U1 C2), comprising the method registry (§3.4), the frame union, the error table, the feature tags and the principal-action extension. TypeScript types are derived with `Static`; nothing is written twice.
- **Generated and committed:**
  1. JSON Schema 2020-12 files per message under `contracts/schemas/engine/` plus one bundle `heniochos-engine.1.schema.json` with `$id` `heniochos/engine@1` (OpenClaw ships `protocol.schema.json` the same way, F3);
  2. the OpenAPI 3.1 document of the HTTP binding, referencing those schemas (F9);
  3. the TypeScript client package (`@scope/engine-client`): method stubs, the stream reader, reconnect and `operationId` handling, generated from the registry;
  4. the server router table (method → handler, action, feature, stability);
  5. reference documentation: methods, frames, errors, feature tags and the scope/action table (F4);
  6. a conformance transcript corpus skeleton (one recorded exchange per method) for L7's kit.
- **Not generated:** handlers, which are hand-written behind the generated router and checked by the conformance transcripts.

### 7.3 The gates

1. **Drift (the acceptance item).** CI regenerates 1–6 from the source and runs `git diff --exit-code` over the generated paths; any difference fails the build. MCP's `check:schema` does exactly this for its schema, comparing regenerated output with the committed copy (`--check`, `cmp`; F9).
2. **Compatibility.** CI compares the generated bundle with the last released bundle of the same major: a removed method, frame type, field or vocabulary value, a narrowed type, or a changed `action` requires a new major and fails otherwise; an added optional field, method or feature tag requires a minor (U1 V2, V5, V9 applied to the wire).
3. **Coverage.** Every registry method has an action (AC-U4-D4), a conformance transcript and a documentation entry; every frame type and error code is documented; the census of U1 §5.11 fails if a `contracts/engine` name is declared again elsewhere (REQ-DX-123).
4. **Transcripts.** L7 replays the corpus against the server on every transport (AC-U4-B1).

### 7.4 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-U4-E1 | Editing one TypeBox field in `contracts/engine` without regenerating fails CI on the drift gate; regenerating updates the JSON Schema bundle, the OpenAPI document, the client and the docs in one commit | fixture-verified | C0 |
| AC-U4-E2 | Removing a method or a field from the bundle without a major version bump fails the compatibility gate | fixture-verified | C0 |
| AC-U4-E3 | A client generated by a third-party JSON Schema code generator from the published bundle completes the conformance transcript for `runs/start`, `runs/subscribe` and `approvals/answer` | live-executed | C1 |

### 7.5 Tier, round and theses

C0 (the gates run from the first commit of `contracts/engine`), round 1. T7 library of parts **supports** (the protocol is adoptable without the server, §3.14 item 2); T10 small live core **supports** (the C0 slice is the in-process engine plus the registry and gates; the wire is C1).

## 8. Protocol version negotiation (OL-053) and the standards re-check

### 8.1 The engine protocol's negotiation rule (CONVENTIONS §10)

| Element | Rule |
|---|---|
| Identity | `heniochos/engine@<major>`; revision text `<major>.<minor>`; minors are additive and also announced as feature tags |
| Preferred revision | the server's `current` (at first release `1.0`) |
| Accepted older revisions | every minor of the current major, and the previous major for at least the deprecation window of U1 V4 (six months) after a new major ships; listed in `server/discover`'s `protocol.supported` (Qwen's `current`/`supported`, F5) |
| Peer detection | WebSocket, stdio, Unix socket: the client's first request `session/hello { protocol: { min, max }, client, features }` (OpenClaw's min/max, F3); HTTP: the `Heniochos-Protocol` header on every request (MCP's per-request declaration, F6); in process: the `contracts/engine` version the caller was compiled against |
| Selection | the highest revision both sides support; features = the intersection of the client's requested tags and the server's offered tags; clients gate behaviour on features, not on revision numbers (F3, F5) |
| Typed refusal | JSON-RPC error −32010 `engine/protocol_unsupported` with `data: { requested, supported }` (MCP's `UnsupportedProtocolVersionError` carries the same pair, F6), and an HTTP 400 on the HTTP binding |
| Recorded in the ledger | `server.session.opened.negotiated` in the system stream; `ledger.run.created.origin.protocol` for runs started through the protocol; `ledger.input.received.via.revision` for each input (§3.6) |
| Drafts | experimental methods and fields exist only behind an `experimental` feature tag the client must request (Codex's `experimentalApi` capability, F1; U1 V3) |

### 8.2 One negotiation record for every protocol adapter

Each adapter that speaks an external protocol records the same shape, so the ledger can answer "which revision did this run speak, with whom":

```ts
interface NegotiatedProtocol {                       // contracts/harness (H1's ForeignHandle.negotiated is an instance)
  protocol: 'heniochos/engine' | 'mcp' | 'acp' | 'a2a' | 'ag-ui' | 'codex-app-server' | `_${string}`
  preferred: string; accepted: string[]              // this side's rule
  selected: string | null; peer: { name?: string; version?: string }
  detectedBy: 'handshake' | 'per-request' | 'discover' | 'build-string' | 'declared'
  refusal?: { code: string; requested: string; supported: string[] }
  flags: string[]                                    // draft revisions behind a feature flag (CONVENTIONS §10)
}
```

| Protocol (OL-053) | Pinned revision (standards row) | Shipped SDK at the re-check | Owner of the adapter | U4's part |
|---|---|---|---|---|
| Heniochos engine protocol | `heniochos/engine@1` (this note) | `@scope/engine-client` (generated) | U4 | §8.1 |
| MCP | `2026-07-28` (`modelcontextprotocol/modelcontextprotocol@5f5440bb26a6`) | `@modelcontextprotocol/sdk@1.32.2` still lists only up to `2025-11-25` in `SUPPORTED_PROTOCOL_VERSIONS` (`npm:@modelcontextprotocol/sdk@1.32.2:package/dist/esm/types.js#L2-L4`); `@modelcontextprotocol/core` moved 2.3.1 → 2.4.0 | K3 (client), H2 (server) | none beyond the record shape |
| ACP | v1 `schema-v1.26.0`; v2 draft `schema-v2.0.0-alpha.9` | `@agentclientprotocol/sdk` 2.0.0 → 2.0.2 (patch); still no non-alpha v2 tag | H1 (client), H2 (agent) | H2's agent maps ACP sessions onto engine runs (§3.8) |
| A2A | `v1.0.1` (`a2aproject/A2A@3303592588e3`) | `@a2a-js/sdk` 1.3.0 (unchanged); Qwen's v1.0 server checks no request-side version (P4r1 F21) | W4, H2 | none; A2A inbound would call `runs/start` |
| AG-UI | `1.0` (`ag-ui-protocol/ag-ui@195215c274fe:spec/1.0/schema.json`) | `@ag-ui/core` 1.0.3 (unchanged) | U3 with U4 | the AG-UI projection emits `protocolVersion: "1.0"` on `RUN_STARTED` and refuses or flags 1.1 (F17) |
| AGENTS.md, Agent Skills | unversioned living specs | n/a | K5 | none |
| OTel GenAI | `semantic-conventions-genai@547934afa90a` | `@opentelemetry/semantic-conventions` 1.43.0 (unchanged) | T1 | none |
| Codex app-server | build string (`userAgent`); no version field at `rust-v0.164.0` (F1) | `@openai/codex` 0.164.0 release exists | H1 | none |

### 8.3 Standards re-check (CONVENTIONS §10 scheduled trigger: U4 owns a protocol)

`node docs/planning/tools/delta-check.mjs --standards` ran at **2026-10-26T02:01:55Z** (finished 02:04:24Z, exit 0; output kept at `docs/planning/work/U4/delta-check-standards.txt`) and was compared with `docs/research/A2_artifacts/standards-baseline.txt` (2026-10-20T20:45:31Z). Every delta that bears on U4:

| Item | Baseline → now | Changelog or file read | Disposition |
|---|---|---|---|
| MCP spec repo | AHEAD 346 → 348; releases unchanged (`2026-07-28` newest); `schema/draft` last commit unchanged (`271ecc9accaf`) | releases probe | **no impact** |
| `@modelcontextprotocol/sdk` | 1.32.1 → 1.32.2 | `dist/esm/types.js` L2–L4: `LATEST_PROTOCOL_VERSION = '2025-11-25'`; `2026-07-28` still absent | **no impact** (re-check trigger "an SDK release whose SUPPORTED_PROTOCOL_VERSIONS adds 2026-07-28" not met) |
| `@modelcontextprotocol/core` | 2.3.1 → 2.4.0 | not read (K3 and H2 own MCP; U4 does not depend on it) | **no impact** for U4; noted for K3's downstream owner (X5) |
| ACP spec repo | AHEAD 27 → 63; releases unchanged; no non-alpha v2 tag | releases probe | **no impact** |
| `@agentclientprotocol/sdk` | 2.0.0 → 2.0.2 | not read (patch; trigger is a major) | **no impact** |
| A2A | unchanged (AHEAD 89, `v1.0.1`, spec last commit `cfc9d34bc41e`) | — | **no impact** |
| AG-UI spec | AHEAD 6 → 93; `spec/1.0` last commit unchanged (`751904a1022f`); spec dirs unchanged; package release tags moved (`release/2026-10-21`) | `spec/1.0/schema.json` read at the pin (F17) | **no impact** on the 1.0 pin; the 87 commits are outside `spec/1.0` (by the probe's last-commit field) |
| OTel GenAI | AHEAD none → 2; `docs/gen-ai` last commit `f49da2205692` → `9ffc7e00c639` (2026-10-21) | not read (T1 noted two commits past the pin touching no spans) | **no impact** for U4 |
| `open-telemetry/semantic-conventions`, Agent Skills, AGENTS.md, Open Agent Spec, A2UI | AHEAD 123 → 126; unchanged; unchanged; unchanged; AHEAD 1 → 49 | — | **no impact** for U4 (A2UI is U3's) |
| Codex (product protocol U4 builds on) | release `rust-v0.163.0` → `rust-v0.164.0` | `v1.rs` at `6aaac6948030`: no version field (F1) | **new finding** (F1, FND-U4-003: still no version) |
| OpenClaw | release `v2026.10.5` → `v2026.10.7` | `version.ts` v4 unchanged; scope docs still under-list (F3, F4) | **new finding** (F4; carried in the superseding FND-P3-008 row) |
| Qwen Code | release → `v0.26.1` | `protocolVersions` still `v1` only; resync reasons unchanged (F5) | **no impact** (addendum-level confirmation only) |
| opencode, Kilo, others | releases moved | not read | **out of scope** for U4 (no claim here depends on them beyond P4 F10 at its pin) |

The delta count bearing on U4 is 14 items, of which 2 are new findings, 11 no impact and 1 out of scope; none is an addendum to an accepted note.

## 9. Routed findings: dispositions

The eight open or deferred register rows whose landing names U4 (last row per id in `docs/planning/registers/findings.csv`, read 2026-10-26T02:01:59Z–02:04:38Z). For shared rows only U4's part is addressed and every other landing is kept; the superseding rows are in the closing section.

| Finding | Subject (abridged) | Disposition | Where | Proposed superseding row |
|---|---|---|---|---|
| FND-P1-008 | VoltAgent resumable streaming resumes a view, not a run | **resolved here** | §5.3; F15 | `accept`; landing keeps REQ-POS-119 and marks U4 landed |
| FND-P3-008 | OpenClaw documents 8 of its 10 scopes; generate scope docs from code | **resolved here** | §6.5, §7.2; F4 (still contradicted at `v2026.10.7`) | `accept`; landing keeps REQ-POS-319 |
| FND-P5-012 | Q-33 completeness rows (U4's part only) | **resolved here** (nothing owed) | this section: `grep -c U4 docs/planning/reviews/Q33_completeness_check.md` returns 0 (local-measurement, 2026-10-26T02:04:38Z), so the record routes no gap to U4 | stays `defer` for the other units; U4 part marked landed |
| FND-P4r1-007 | Qwen daemon event contract and A2A inbound (U4's part only) | **resolved here** for U4 | §5.3, §8.1; F5 | stays `open` for R2's, H2's and L2's parts (A2A inbound stays with H2 and L2) |
| FND-P12-018 | OL-128: accessibility, notification sink, content-addressed definitions (U4's part only) | **resolved here** for U4 | §3.3, §3.6; F19 | stays `open` for U2, U3, U5, S7, S6, K4, R2; accessibility of surfaces stays with U2 and U3 |
| FND-R2-009 | SQLite is single-writer; Postgres scales with writers | **resolved here** for U4 | §5.6 | stays `open` for L5 |
| FND-R2-017 | Per-run cursors; `NOTIFY` only on commit | **resolved here** for U4 | §5.3, §5.6; F11 | stays `open` for T1 and E5 |
| FND-S3-018 | Content reads and exports are principal actions (U4's part: the server's C1 reads) | **resolved here** for U4 | §3.10, §6.5; F18 | stays `open` for L6, S4 and R2 |

No row is routed onward or out of scope.

## 10. Observation obligations

| Obligation | Required evidence | What U4 obtained | Status |
|---|---|---|---|
| **OBS-R2-003** — cross-process live-delivery latency (Postgres `NOTIFY` wake-up plus cursor read; SQLite `data_version` polling by a second local process), p50 and p99 | measured-spike sheet, N ≥ 5, committed-to-delivered latency | `docs/design/U4_artifacts/spike-live-delivery.md`: N = 5 replicates of 200 commit groups per condition after one discarded warm-up, committed-to-delivered latency on Node v26.12.0 and v24.22.0. **Postgres** `NOTIFY` + cursor read: p50 **0.82 ms**, p99 **4.5 ms** (paced); p50 0.35 ms, p99 2.2 ms (back-to-back); p50 0.55 ms, p99 2.7 ms (four writers); v24: p50 0.77 ms, p99 2.6 ms. **SQLite** `data_version` polling by a second process: p50 **0.68 ms**, p99 **1.36 ms** at 1 ms; p50 3.1 ms, p99 6.3 ms at 5 ms; p50 14.0 ms, p99 26.7 ms at 25 ms; v24 at 1 ms: p50 0.66 ms, p99 1.30 ms. In-process callback p50 0.05 ms, p99 0.19 ms. Every event delivered exactly once in order (F11) | **satisfied** (superseding row below). It unblocks REQ-RUN-241 at C1 as far as the mechanism and its order of magnitude go; native-Linux and many-subscriber figures are a new obligation |
| OBS-R2-004 — blob threshold between `bytea` and the object store (owner L5, with U4) | measured-spike sheet against a local S3-compatible store | not taken over. U4's design needs only that `content/read` can stream either `bytea` or an object with `Range` (§4.3) and that inline content stops at `limits.maxInlineContentBytes` (proposal 256 KiB, independent of the storage threshold) | stays `open` under L5 (no row proposed) |
| **OBS-U4-001** (new) — end-to-end commit-to-client latency and fan-out cost over WebSocket and SSE with 1, 10 and 100 subscribers per run, on a native Linux Postgres server tier, against REQ-DX-237 | measured benchmark, N ≥ 5 per condition, Linux host, native Postgres | — | open (owner L7, with L5) |
| **OBS-U4-002** (new) — browser reconnect: does an `EventSource` with `Last-Event-ID` and a WebSocket resubscribe, under a cookie session and an Origin allowlist, deliver every committed event exactly once on current Chromium, Firefox and WebKit? | fixture run in headless browsers, N ≥ 5 forced drops per engine | — | open (owner L7, with U3) |

## 11. Theses and outline obligations

### 11.1 Theses touched

| Thesis | Verdict from U4 | Why |
|---|---|---|
| T1 one logical ledger | **supports** | The control plane needs no state of its own: every observable fact is a committed event, resume is the ledger cursor (F15), and the measured per-run-cursor delivery was exact under concurrent writers (F11) |
| T2 enforced safety by default | **supports** | Server-driven runs inherit sandbox-on, fail-closed (Q-41); the server binds loopback, requires a credential even there, checks Origin and refuses unauthenticated non-loopback listeners (§6) |
| T4 hosted participants | **neutral** | Hosted participants are reachable through the same `runs/start` (`participant: AdapterId`); nothing here tests their fidelity (H1) |
| T7 library of parts | **supports** | The server is a composition; the protocol is adoptable without the server and the server without the reference agent (§3.14) |
| T8 integration as moat | **weakens slightly** | Protocol fronts with negotiation and resume already exist (OpenClaw, Qwen, Codex; F1–F5); U4's difference is only that resume and audit come from one ledger |
| T9 TS-first for systems layers | **supports for the control plane** | `node:sqlite`, `pg` and Node's timers deliver sub-millisecond p50 cross-process on Node v24 and v26 (F11); no native helper needed |
| T10 small live core first | **supports** | C0 needs only the in-process engine, the registry and the drift gate; every wire binding is C1 (§3.13) |

### 11.2 Outline obligations

| OL | Obligation | Where | Status |
|---|---|---|---|
| OL-053 | Protocol support with version negotiation | §8.1 (engine protocol rule), §8.2 (one record for every adapter; pinned revisions and SDK status), §8.3 (re-check) | answered for U4's protocol; the other protocols' adapters stay with K3, H1, H2, W4, U3, K5, T1, which use the §8.2 record |
| OL-120 | One schema source per contract; generated artefacts; drift fails the build | §7 (registry, six generated artefacts, four gates) | answered for the wire |
| OL-123 | One engine behind every surface | §3.1, §3.8, F13 | answered; U2, U3 and H2 consume the contract (open questions 6–8) |
| OL-128 (U4 share, via FND-P12-018) | notification sink, content-addressed definitions | §3.3, §3.6, F19 | answered for U4's share |

## Question coverage

| # | Unit question, deliverable or acceptance item (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | What does the self-host server API look like (JSON-RPC over stdio/WebSocket, HTTP+SSE), informed by the Codex app-server and the OpenClaw gateway? | §3 (engine protocol, API surface, registry, errors, events), §4 (transports), §8 (negotiation); F1–F9, F13, F14, F16 | answered |
| 2 | How do multi-client attach/detach and authentication work (with L6)? | §5 (sessions, drivers and observers, cursors, resync, backpressure, approvals with several clients, local versus team tier), §6 (local, team-local, remote, browser, scopes as principal actions); F2, F3, F5, F7, F10, F14, F15, F18 | answered as mechanisms; the identity model is L6's (open question 1) |
| D1 | Design note with an API surface sketch | §3.3 (interfaces), §3.4 (method registry and HTTP routes), §3.5 (errors), §3.6 (ledger events) | answered |
| D2 | Transport matrix | §4.2 (in process, stdio, Unix socket, WebSocket, HTTP + SSE, adapter faces) × (framing, auth, multi-client, resume, backpressure, local/remote, browser, tier) | answered |
| A1 | Schema-first: one schema source generates clients, with a drift check ("CC7-style drift check") | §7 (one TypeBox registry; generated JSON Schema bundle, OpenAPI, client, router, docs; drift, compatibility, coverage and transcript gates); F9, F4 | answered (gates designed; nothing built) |
| OL-053 | Protocol version negotiation | §8.1, §8.2 | answered for the engine protocol and the shared record |
| OL-120 | One schema source per contract; drift fails the build | §7 | answered |
| OL-123 | One engine behind every surface | §3.1, §3.8; F13 | answered; consumers routed (open questions 6–8) |
| SR | Standards re-check (CONVENTIONS §10 scheduled trigger) | §8.3 (run stamp 2026-10-26T02:01:55Z; 14 deltas dispositioned) | answered |
| RF | Eight routed findings | §9 | answered (8 resolved for U4's part) |
| OBS | OBS-R2-003 | §10; sheet | satisfied |

## What I did not examine

- **Codex app-server's multi-connection semantics** (whether two connections can share a thread) and its exec-server schema: not read; nothing here depends on them. Out of scope (H1 owns the adapter; the engine does not imitate Codex's connection model).
- **Qwen's route and bus implementations** behind the documented event contract, opencode's server code, and VoltAgent's streams were cited through P4, P4r1 and P1 at their pins, not re-read. Out of scope (accepted audits).
- **A2A `v1.0.1` specification content**, **ACP v2** beyond H1's reading, `@modelcontextprotocol/core@2.4.0` and `@agentclientprotocol/sdk@2.0.2`: not read. Deferred to H2 and W4 (A2A, ACP agent) and to X5 (SDK deltas).
- **Whether `@ag-ui/core@1.0.3` validates against `spec/1.0/schema.json`**, and AG-UI's draft 1.1: not checked. Deferred to U3.
- **OpenRPC** as a published description of the JSON-RPC methods: not evaluated (no specification read). Deferred to L4 (tooling), with L7.
- **TLS, certificates, reverse-proxy configuration, HTTP/2 and HTTP/3**: not designed beyond "TLS or a declared trusted proxy for non-loopback". Deferred to L5.
- **Windows local transport** (named pipes or loopback instead of a Unix socket): not designed. Deferred to L5, under Q-42's lower Windows tier.
- **Linux and native Postgres latency**, end-to-end latency to remote clients, and fan-out to many subscribers: not measured on this macOS host. Observation obligation OBS-U4-001 (L7, with L5).
- **Browser behaviour** (EventSource reconnect, cookie and Origin handling in real engines): specified from the standards, not run. Observation obligation OBS-U4-002 (L7, with U3).
- **Linux `inotify`** as a wake-up for the local tier: not measured, and not needed by the design (§5.6). Out of scope.
- **Load and abuse testing** (connection floods, slow-loris, oversized frames): only the limits are specified. Deferred to L7.
- **Bun and Deno** for the server: not run (C1 conformance per Q-46). Deferred to L7.
- **Legal duties around authentication logs** (`server.session.*` retention): not examined. Deferred to L6 (with R2's retention classes).
- **Codex's product docs page** was not re-fetched to see whether it still describes unauthenticated non-loopback WebSocket listeners; F2 rests on code at the pin and the release. Out of scope (code outranks docs).

## Open questions

No operator decision is needed; no §Q row is proposed. Each question names its resolving unit (accepted units are routed to their downstream owners).

1. **L6 — the team-local identity model.** Accounts held by the server, operator-issued pairing codes, per-device tokens bound to principal and scopes (§6.3), session lifetimes, recovery, whether challenge-signed device keys come at C1, and the default grant policy for non-owners (§6.5). Also the retention and legal treatment of `server.session.*` audit facts.
2. **S7 — approval mediation with several clients.** Policies beyond first-responder (`designated`, quorum, local-only; Qwen's set, F5), the timeout outcome per policy, the `human-interactive` attestation fed by the engine's presence fact (§5.2), and what an approval notification may contain (F19).
3. **L6 and X1 — principal-action vocabulary.** Extend S3's `heniochos/principal-action@1` with `run.start`, `run.observe`, `run.control`, `definition.read`, `definition.write`, `server.admin` (§6.5).
4. **X1 — additive fields and new kinds.** `ledger.run.created.origin`, `ledger.input.received.via`, `authority.approval.resolved.decider.session` (schema minors on R2- and S3-owned kinds), and the `server.session.*` and `server.notification.*` kinds (§3.6).
5. **L5 with X1 — store identity.** A `StoreId` (UUIDv7) minted when a ledger store is created and exposed by `LedgerReader`, so cursors can detect a different store; whether a tier move keeps it (U4 assumes it does not, so cursors from the old store resync with `store_changed`).
6. **U3 — the web app's transport and the AG-UI projection.** WebSocket or HTTP + SSE (both are offered), whether U3 consumes the engine protocol directly or through the AG-UI 1.0 projection (F17), and accessibility of the surfaces (FND-P12-018's remaining part).
7. **H2 — the ACP agent as an engine adapter.** Mapping ACP sessions onto runs, `session/update` onto `stream/frame`, and `session/request_permission` onto `approvals/*`; whether H2's MCP server exposes engine methods as tools.
8. **U2 — the CLI/TUI as the first engine client.** In process at C0, over the Unix socket to a local server at C1; the `heniochos serve` command surface and its `--tier local|team` switch.
9. **L5 — deployment.** Topologies, TLS and trusted-proxy configuration, the Windows local transport, multi-process team servers that route control to the fence holder (C2), and offline-then-sync (§5.7, R2 open question 8).
10. **L7 — gates and fixtures.** The conformance transcripts on every transport, the drift, compatibility and coverage gates (§7.3), the browser fixture (OBS-U4-002) and the native-Linux benchmark (OBS-U4-001).
11. **W3 (with R5) — inbound triggers.** Webhooks and schedules that start runs through `runs/start` with a definition tag, and how an inbound webhook authenticates.
12. **L4 — tooling.** The generator for the TypeScript client and OpenAPI document, and whether to also publish an OpenRPC document.
13. **X1 — FND-U4-002.** Annotate P6 F12's WebSocket default (code at the same pin refuses an unauthenticated non-loopback bind, F2).

## Spec requirements emitted

Proposed, within REQ-DX-200 … REQ-DX-299. Ids used: 200–208, 210–216, 220–226, 230–238, 240–246, 250–254, 260–263, 270 (49 in all); the gaps are deliberate (protocol 200–208, approvals and content 210–216, transports 220–226, sessions 230–238, authentication 240–246, schema-first 250–254, negotiation 260–263, notifications 270).

**Engine protocol (U4-A)**
- REQ-DX-200 — One engine protocol, `heniochos/engine@1` (JSON-RPC 2.0), declared in `contracts/engine`, is the only control-plane contract; the CLI/TUI, the web app, the ACP agent and the server API are clients of one `Engine` interface, in process or over a transport, and none reaches parts directly. · fixture-verified (AC-U4-A1) · C0 (in process) / C1 (wire) · F13
- REQ-DX-201 — Engine methods are named `<resource>/<verb>`, take parameters by name, flow client to server as requests; server-to-client traffic is notifications only (no server-initiated requests, no batches); `"jsonrpc": "2.0"` is always sent and tolerated when absent. · engineered · C1 · F6, F8, F14
- REQ-DX-202 — The API surface comprises `runs/start|send|cancel|close|get|list|events|subscribe|watch`, `approvals/list|watch|answer`, `content/read|export`, `definitions/validate|put|get|list|tag`, `server/discover|participants` and `sinks/*`; a protocol-only implementation is conformant when it serves `server/discover`, `runs/start|send|cancel|get|events|subscribe`, `approvals/list|answer` and `content/read`. · fixture-verified · C0 / C1 · F13
- REQ-DX-203 — `runs/start` accepts a definition by digest, by tag name or inline (stored first), and responds only after the run's header group is committed, returning the header cursor. · fixture-verified · C0 · F13, F19
- REQ-DX-204 — Every mutating method carries a client-chosen `operationId`; the engine records it on the event the operation produces and answers a retry with the original receipt and `replayed: true`; the generated client reports `unknown` after a transport failure and retries only with the same `operationId`. · fixture-verified (AC-U4-A2) · C1 · F16
- REQ-DX-205 — Control outcomes are three-way: `accepted` with a receipt naming the committed cursor, `refused` before any mutation with a typed refusal, and `unknown` (client side only); no client auto-replays an unknown outcome with a new id. · fixture-verified · C1 · F3, F16
- REQ-DX-206 — Protocol failures are JSON-RPC errors in −32000…−32099 with a stable `data.code` from the engine error table; run-level refusals (K1 `RefusalReason`, K7 `Issue[]`) are typed values in the response. · engineered · C1 · F8
- REQ-DX-207 — A run, approval, definition or content reference that exists but is not visible to the session's principal is reported as `engine/not_found`. · fixture-verified · C1 · F10
- REQ-DX-208 — Stream frames are `event` (committed only, content by `ArtifactRef` only), `delta` (ephemeral, tagged with the cursor it follows), `replay_complete`, `resync`, `slow`, `evicted`, `heartbeat` and `end`; no frame, event body or error carries captured content. · fixture-verified (AC-U4-A4) · C0 · F15, F18

**Approvals, content and definitions**
- REQ-DX-210 — Approvals are resources: listed, pushed to every subscribed session with an `eligible` flag for its principal, and answered by `approvals/answer` carrying S3's `bindingDigest`; the engine never sends an approval as a server-initiated request. · fixture-verified · C0 / C1 · F14
- REQ-DX-211 — The first valid answer recorded by the decision point resolves an approval; every later answer receives `already_resolved` with the recorded resolution; `authority.approval.resolved` records the answering session. · fixture-verified (AC-U4-A5) · C1 · F14
- REQ-DX-212 — A pending approval survives client disconnects and driver stops until its deadline; when its run resumes with no eligible session attached and no sink able to reach an approver, it resolves as S3's typed deny. · fixture-verified · C1 · F14
- REQ-DX-213 — `content/read` is a principal action: an owner reads without a per-read decision, a non-owner read on a team server is decided and recorded in P-audit before any byte is returned, a denied read returns `denied` with the decision, and `erased`, `redacted`, `expired` and `missing` states pass through; decryption happens only in the engine process and plaintext is never persisted by the server. · fixture-verified (AC-U4-D2) · C0 / C1 · F18
- REQ-DX-214 — `content/export` is always a recorded `content.export` decision, includes no content by default, exports plaintext only with an explicit `plaintext: true`, and is recorded with its destination in the provenance index. · fixture-verified (AC-U4-D3) · C0 (recorded decision) / C1 (profiles) · F18
- REQ-DX-215 — Content larger than `limits.maxInlineContentBytes` is served by a ticketed `GET` with `Range` support from either store tier. · engineered · C1 · F18
- REQ-DX-216 — Definitions are stored under their `sha256` JCS digest and never mutated; names are pointers changed only by compare-and-set; runs record the digest they used. · fixture-verified · C0 · F19

**Transports (U4-B)**
- REQ-DX-220 — The engine is reachable in process (C0) and over stdio NDJSON, a Unix socket, WebSocket and HTTP + SSE (C1) with identical messages; one recorded transcript passes on all of them. · fixture-verified (AC-U4-B1) · C0 / C1 · F6, F7, F8
- REQ-DX-221 — The HTTP binding and its OpenAPI 3.1 document are generated from the method registry; `POST /v1/rpc` accepts any registry method; every HTTP request carries `Heniochos-Protocol`. · fixture-verified · C1 · F6, F9
- REQ-DX-222 — SSE event ids carry the engine cursor so that a native `EventSource` reconnect resumes without client code; one multiplexed stream serves all of a client's runs; streams send comment keep-alives and `X-Accel-Buffering: no`. · fixture-verified (AC-U4-B2) · C1 · F6, F7
- REQ-DX-223 — Listeners bind to loopback by default; a non-loopback listener refuses to start without authentication and without TLS or a declared trusted proxy. · fixture-verified (AC-U4-B3) · C1 · F2, F6, F10
- REQ-DX-224 — Every WebSocket upgrade, SSE request and POST is checked against an Origin allowlist and refused with 403 otherwise; a wildcard origin is refused at start; state-changing POSTs require the `Heniochos-Protocol` header. · fixture-verified (AC-U4-B3) · C1 · F2, F6, F7
- REQ-DX-225 — Before authentication the server caps frames at 64 KiB, bounds connections per address, enforces a connect deadline and rate-limits failed authentication. · fixture-verified · C1 · F3
- REQ-DX-226 — The stdio, Unix-socket and HTTP + SSE bindings use only `node:` built-ins; the WebSocket server binding lives in a satellite whose library is exact-pinned and admitted under the dependency policy (Q-6, Q-47), so the `server` composition carries no transport library. · engineered · C1 · F8, F9

**Sessions, attach and resume (U4-C)**
- REQ-DX-230 — Runs are independent of sessions: detaching never cancels a run; inputs from several controllers are serialized by the driver in commit order, each with its `operationId`, under K1's steer and follow-up rules. · fixture-verified · C1 · F15
- REQ-DX-231 — A cursor is `{ store, run, seq }`; resuming from a cursor replays the committed suffix from the ledger, then `replay_complete`, then live frames, with no gap and no duplicate. · fixture-verified (AC-U4-C1) · C1 · F11, F15
- REQ-DX-232 — A stream resyncs only with `store_changed`, `history_unavailable`, `replay_budget_exceeded` or `projection_rebuilt`, each at its defined frame position. · fixture-verified (AC-U4-C2) · C1 · F5, F15
- REQ-DX-233 — Cross-run streams keep per-run cursors and register the subscription before returning the reconciling snapshot. · fixture-verified · C1 · F3, F11
- REQ-DX-234 — Each session has a bounded outbound queue advertised in `limits.queue`; at 75 % the engine sends `slow`, on overflow it drops deltas first and then evicts the subscription with `resumeFrom`, and a resubscription loses no committed event. · fixture-verified (AC-U4-C3) · C1 · F2, F5
- REQ-DX-235 — Streams send heartbeats at `limits.heartbeatMs`; the generated client reconnects with backoff from 1 s to 30 s. · engineered · C1 · F3
- REQ-DX-236 — On the local tier one engine process owns the SQLite store and every writer; local clients attach over the Unix socket; live delivery is the in-process commit callback; a second process that reads the store polls `PRAGMA data_version` at 1–5 ms; file-system notifications are not used for liveness. · fixture-verified · C1 · F11, F12
- REQ-DX-237 — On the team tier the append transaction issues `NOTIFY` with `<run>:<seq>` and subscribers' engines read per-run cursors on notification; commit-to-delivered latency meets p50 ≤ 2 ms and p99 ≤ 10 ms on L7's reference host. · live-executed (AC-U4-C4) · C1 · F11
- REQ-DX-238 — Offline-then-sync runs through `sync/offer` and `sync/push` behind `sync/runs@1`, checks head-hash continuity, keeps a read-only mirror and changes the writer only by an explicit takeover. · engineered · C2 · F15

**Authentication and authority (U4-D)**
- REQ-DX-240 — The in-process, stdio and Unix-socket transports take the OS user as principal (the socket at mode 0600 in a 0700 directory); loopback TCP and the Unix socket also require the local credential by default. · fixture-verified (AC-U4-D1) · C1 · F2, F10
- REQ-DX-241 — The server secret is 256 random bits stored with mode 0600; session tokens are HMAC-signed from it, so rotation revokes them all; long-lived tokens are stored as SHA-256 digests and compared in constant time. · fixture-verified (AC-U4-D1) · C1 · F2, F10
- REQ-DX-242 — Team-local mode holds its own accounts, admits principals by operator-issued pairing codes and issues per-device tokens bound to principal and scopes that can be rotated and revoked but never widened (subject to L6). · fixture-verified · C1 · F3, F10
- REQ-DX-243 — Browser sessions use a same-origin `HttpOnly`, `SameSite=Strict` cookie (and `Secure` beyond loopback); a cross-origin `EventSource` uses a short-lived single-use stream ticket. · fixture-verified · C1 · F7
- REQ-DX-244 — Every registry method declares its principal action; the router asks `authority` with a principal subject before running it; a token's scopes only cap what a session may request; the build fails if a method other than `session/hello` and `server/discover` lacks an action. · fixture-verified (AC-U4-A3, AC-U4-D4) · C0 / C1 · F4, F10
- REQ-DX-245 — Revoking a credential fails its next request and evicts its live subscriptions with `auth_changed`. · fixture-verified · C1 · F2
- REQ-DX-246 — The server records `server.session.opened` and `.closed` in the system stream with the authentication method, peer class and negotiated revision, at retention class `audit`. · fixture-verified · C1 · F3, F6

**Schema-first generation (U4-E)**
- REQ-DX-250 — The method registry, frames, errors, feature tags and principal-action extension have one TypeBox source in `contracts/engine`, from which the JSON Schema 2020-12 bundle, the OpenAPI 3.1 document, the TypeScript client, the router table, the reference documentation (methods, frames, errors, feature tags, scopes) and the transcript skeleton are generated and committed. · fixture-verified (AC-U4-E1) · C0 · F4, F9
- REQ-DX-251 — CI regenerates every artefact of REQ-DX-250 and fails the build on any difference from the committed copies. · fixture-verified (AC-U4-E1) · C0 · F9
- REQ-DX-252 — CI compares the generated bundle with the last released bundle of the same major and fails when a removal, narrowing or changed principal action is not accompanied by a major version. · fixture-verified (AC-U4-E2) · C0 · F9
- REQ-DX-253 — Every registry method has a principal action, a conformance transcript and a documentation entry, and every frame type and error code is documented, checked in CI. · fixture-verified · C0 · F4, F9
- REQ-DX-254 — A client generated by a third-party JSON Schema code generator from the published bundle completes the core conformance transcript. · live-executed (AC-U4-E3) · C1 · F9

**Negotiation (OL-053)**
- REQ-DX-260 — The engine protocol prefers its current revision, accepts every minor of the current major and the previous major for at least six months after a new major, detects the peer by `session/hello { protocol: { min, max } }` or the per-request `Heniochos-Protocol` header, gates behaviour on negotiated feature tags, puts experimental surface behind a requested tag, and refuses with −32010 `engine/protocol_unsupported` carrying `requested` and `supported`. · fixture-verified · C1 · F3, F5, F6
- REQ-DX-261 — The negotiated revision is recorded on `server.session.opened`, on `ledger.run.created.origin` for runs started through the protocol, and on `ledger.input.received.via` for each input. · fixture-verified · C1 · F3, F6
- REQ-DX-262 — Every protocol adapter records a `NegotiatedProtocol` (protocol, preferred, accepted, selected, peer, detection method, refusal, flags) on the ledger. · engineered · C1 · F1, F17
- REQ-DX-263 — The AG-UI projection emits `protocolVersion: "1.0"` on `RUN_STARTED`, keeps AG-UI 1.1 behind negotiation and a flag, and maps an approval wait to an interrupt outcome without closing the Heniochos run. · fixture-verified · C1 · F17

**Notifications (OL-128 share)**
- REQ-DX-270 — The outbound notification sink commits `server.notification.intended` before each delivery, sends content-free payloads (ids, kinds, links) signed with a per-sink HMAC key, retries with an idempotency key, and delivers only to sinks registered by a principal allowed to observe the run. · fixture-verified · C1 · F19

## Proposed register entries

CSV fragments for the coordinator to merge; header rows match the register files.

**sources.csv**

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-U4-001,https://github.com/openai/codex/tree/6aaac694803004a63c6f393d153c96d22521a6b9,Codex at release rust-v0.164.0 (app-server protocol v1.rs),OpenAI,2026-10-26T02:13:18Z,openai/codex@6aaac694803004a63c6f393d153c96d22521a6b9,inspected-code,"New commit beyond the A2 pin (PIN-017): the newest release at the standards re-check; fetched as an object into the shared partial clone, one file read (codex-rs/app-server-protocol/src/protocol/v1.rs)"
SRC-U4-002,https://github.com/openclaw/openclaw/tree/157d8c2bc3ea2fa183afdc11088e69690bf8e64e,OpenClaw at release v2026.10.7 (gateway protocol version and scopes),OpenClaw Foundation,2026-10-26T02:13:18Z,openclaw/openclaw@157d8c2bc3ea2fa183afdc11088e69690bf8e64e,inspected-code,"New commit beyond the A2 pin (PIN-006): newest release at the re-check; three files read (version.ts, operator-scopes.ts, docs/gateway/protocol/handshake.md)"
SRC-U4-003,https://github.com/QwenLM/qwen-code/tree/b475278c4a300acebe6cfc990a9e1b1d18819bfc,Qwen Code at release v0.26.1 (daemon protocol docs),QwenLM,2026-10-26T02:13:18Z,QwenLM/qwen-code@b475278c4a300acebe6cfc990a9e1b1d18819bfc,official-docs,"New commit beyond the A2 pin (PIN-009): newest release at the re-check; two docs files grepped (qwen-serve-protocol.md, daemon/09-event-schema.md), not read in full"
SRC-U4-004,https://www.jsonrpc.org/specification,JSON-RPC 2.0 Specification,JSON-RPC Working Group,2026-10-26T02:14:04Z,page updated 2013-01-04,specification,Read §1–§6 and the error table
SRC-U4-005,https://html.spec.whatwg.org/multipage/server-sent-events.html,HTML Living Standard §9.2 Server-sent events,WHATWG,2026-10-26T02:14:09Z,Living Standard last updated 22 October 2026,specification,"Living standard, not a fixed revision; read §9.2.2–§9.2.4 and §9.2.7"
SRC-U4-006,https://websockets.spec.whatwg.org/,WebSockets Living Standard,WHATWG,2026-10-26T02:21:53Z,Living Standard last updated 19 October 2026; sha256 99189ca79b8ee71523527de66f6b2719b36347e8f3e02f16656019b1294958b3,specification,"Living standard; read §2.2 and §3.1 only; an earlier fetch at about 02:14Z was not stamped, so the curl re-fetch is the cited one"
SRC-U4-007,https://www.sqlite.org/pragma.html,SQLite PRAGMA statements (data_version),SQLite,2026-10-26T02:14:23Z,sha256 af75d7d7ab00c29e6eea98618cb1259a3919c308af60a6173215bf9798706034,official-docs,Unversioned page; only the data_version section read
SRC-U4-008,https://www.postgresql.org/docs/16/sql-notify.html,PostgreSQL 16 NOTIFY,PostgreSQL Global Development Group,2026-10-26T02:14:29Z,sha256 6b96dc90dae87a7b4d806028631b0680fc8181d15d676c2d36c4c9ce0314faf0,official-docs,"Version 16 docs; the spike ran 16.4"
SRC-U4-009,https://www.postgresql.org/docs/16/sql-listen.html,PostgreSQL 16 LISTEN,PostgreSQL Global Development Group,2026-10-26T02:14:30Z,sha256 6f96e451f062af54a282b8716eaad84176c721c1e11f6858620e630319e0ce55,official-docs,Version 16 docs
SRC-U4-010,https://spec.openapis.org/oas/v3.1.0.html,OpenAPI Specification 3.1.0,OpenAPI Initiative,2026-10-26T02:18:06Z,3.1.0; sha256 156788f23f0e3be376b9635f70451535e4280c3227747dbdd1dd6a0e50f61f1b,specification,Only §4.4 and §4.8.24 (Schema Object) read
SRC-U4-011,npm:@modelcontextprotocol/sdk@1.32.2,MCP TypeScript SDK 1.32.2 (protocol version constants),Model Context Protocol,2026-10-26T02:18:06Z,@modelcontextprotocol/sdk@1.32.2 dist.shasum 6ede940e436998cc20a70092f0af875735bc78f8,inspected-code,"Only dist/esm/types.js L1–L6 read; packed outside the repository"
SRC-U4-012,npm:pg@8.23.1,node-postgres client (spike dependency),node-postgres,2026-10-26T02:09:24Z,pg@8.23.1 dist.shasum e4848051a04aa2f968fd5671d075f89e5e7918b9,official-docs,"Spike dependency only (installed with npm install --before=2026-10-19T00:00:00Z); only lib/connection.js line 44 (setNoDelay) read"
SRC-U4-013,docs/planning/work/U4/delta-check-standards.txt,delta-check --standards output for U4's re-check,Heniochos program (local),2026-10-26T02:04:24Z,run 2026-10-26T02:01:55Z against docs/research/A2_artifacts/repo-pins.csv,local-measurement,"Compared with docs/research/A2_artifacts/standards-baseline.txt (2026-10-20T20:45:31Z); WIP file, not frozen"
SRC-U4-014,docs/design/U4_artifacts/spike-live-delivery.md,U4 live-delivery spike measurement sheet,Heniochos program (local),2026-10-26T02:24:14Z,spike tree spikes/U4-live-delivery/ (uncommitted WIP),measured-spike,"One macOS laptop; Postgres 16.4 in Docker Desktop; N = 5 per condition"
```

**findings.csv** (new rows, then the superseding rows for §9)

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-U4-001,U4,major,"One engine protocol heniochos/engine@1 (JSON-RPC 2.0) in a new contracts/engine subpath is the only control-plane contract; CLI/TUI, web app, ACP agent and server API are clients of one Engine interface (OL-123)",open,"F13 (derivation over K1 RunHandle, R2 LedgerReader, S3 DecisionPoint.answer, K7 documents); adds a contracts subpath beyond U1 §3.5",X1 (contracts subpath list); U2; U3; H2; REQ-DX-200 to REQ-DX-208,docs/design/U4_server_api.md §3
FND-U4-002,U4,minor,"Codex's WebSocket listener at the A2 pin and at rust-v0.163.0 refuses an unauthenticated non-loopback bind, rejects any Origin header and disconnects a slow connection at 128 queued messages; P6 F12's docs-based reading (unauthenticated by default) is contradicted by code",open,F2 (code outranks docs),X1 (annotation on P6 F12); U4 §6 adopts the defaults,docs/design/U4_server_api.md#f2
FND-U4-003,U4,note,"Codex app-server still carries no protocol version at rust-v0.164.0 (InitializeResponse: userAgent, codexHome, platformFamily, platformOs)",accept,F1; confirms H1 F14 at the newest release,U4 §8.2; standards row Codex app-server,docs/design/U4_server_api.md#f1
FND-U4-004,U4,minor,"Measured cross-process live delivery: Postgres NOTIFY + per-run cursor read p50 0.82 ms p99 4.5 ms (paced), 0.55/2.7 ms with four writers; SQLite data_version polling p50 0.68 ms p99 1.36 ms at 1 ms; every event once and in order",accept,"F11; satisfies OBS-R2-003 (N = 5, one macOS host, Postgres in Docker Desktop)",REQ-RUN-241; REQ-DX-236; REQ-DX-237; OBS-U4-001 (L7),docs/design/U4_artifacts/spike-live-delivery.md
FND-U4-005,U4,note,"fs.watch on the SQLite WAL file is not a reliable wake-up on macOS (324 of 1,000 changes caught; p50 21 ms with a 50 ms safety poll)",accept,F12,U4 §5.6; REQ-DX-236,docs/design/U4_artifacts/spike-live-delivery.md
FND-U4-006,U4,major,"Approvals are durable resources listed and pushed to every subscribed session and answered by approvals/answer with S3's bindingDigest (first valid answer wins); never server-initiated JSON-RPC requests",open,"F14 (pending approvals outlive connections; several eligible answerers; HTTP cannot carry server requests)",S7 (mediation policies); U3; H2; U2; REQ-DX-210 to REQ-DX-212,docs/design/U4_server_api.md §3.3 and §5.5
FND-U4-007,U4,minor,"Server scopes are principal actions: S3's heniochos/principal-action@1 extended with run.start, run.observe, run.control, definition.read, definition.write, server.admin; tokens only cap",open,§6.5; F4; F10,L6; X1; REQ-DX-244,docs/design/U4_server_api.md §6.5
FND-U4-008,U4,minor,"Additive fields on accepted notes' kinds (ledger.run.created.origin, ledger.input.received.via, authority.approval.resolved.decider.session) and new server.session.* and server.notification.* system-stream kinds",open,§3.6; schema minors per U1 V5,X1; REQ-DX-246; REQ-DX-261; REQ-DX-270,docs/design/U4_server_api.md §3.6
FND-U4-009,U4,minor,"Cursors need a store identity: a StoreId (UUIDv7) minted at ledger-store creation and exposed by LedgerReader, so a cursor from another store resyncs with store_changed",open,F15; F5 (Qwen epoch),L5; X1; REQ-DX-231; REQ-DX-232,docs/design/U4_server_api.md §5.3
FND-U4-010,U4,minor,"Every mutating engine method carries a client-chosen operationId and returns a three-way outcome (accepted with receipt, refused before mutation, unknown client-side)",accept,F16 (K1 operationId; R2 commitId; P3 F23),U4 §3.3; REQ-DX-204; REQ-DX-205,docs/design/U4_server_api.md#f16
FND-U4-011,U4,note,"MCP 2026-07-28 removed protocol sessions, the GET stream and Last-Event-ID resumability and forbids server requests on SSE; long-lived run streams must resume at the application level",accept,F6,U4 §4 and §5.3; K3 and H2 for MCP itself,docs/design/U4_server_api.md#f6
FND-U4-012,U4,note,"AG-UI 1.0 declares protocolVersion on RUN_STARTED and models a pause as RUN_FINISHED with interrupts resumed by a new run; a projection must map approval waits without closing the Heniochos run",open,F17,U3; REQ-DX-263,docs/design/U4_server_api.md#f17
FND-U4-013,U4,note,"Standards re-check for U4 at 2026-10-26T02:01:55Z: 14 deltas bearing on U4 dispositioned (2 new findings, 11 no impact, 1 out of scope); no pinned revision changed; MCP SDK 1.32.2 still lacks 2026-07-28",accept,§8.3,X5; O1 (front-matter record),docs/design/U4_server_api.md §8.3
FND-U4-014,U4,minor,"OL-128 server share: definitions content-addressed and immutable with compare-and-set name pointers; an outbound content-free, HMAC-signed notification sink whose intent commits before delivery",open,F19,S7 (what to notify); REQ-DX-216; REQ-DX-270,docs/design/U4_server_api.md#f19
FND-P1-008,P1,minor,"VoltAgent resumable streaming resumes a client's view of an in-flight SSE response only; not run durability",accept,"Resolved by U4 §5.3: clients reattach by run id and the ledger cursor {store, run, seq}; the ledger is the replay buffer and no stream cache is used (U4 F15)","U4 part landed at U4 §5.3; REQ-POS-119",docs/design/U4_server_api.md §5.3
FND-P3-008,P3,minor,"OpenClaw docs list 8 operator scopes as the full closed set; code defines 10 (operator.sessions.read/write); generate scope docs from code",accept,"Resolved by U4 §6.5 and §7.2: server scopes are principal actions declared once in the contracts/engine registry and their reference docs are generated and drift-checked; re-verified still contradicted at OpenClaw v2026.10.7 (U4 F4)","U4 part landed at U4 §6.5, §7.2 (REQ-POS-319; REQ-DX-244, REQ-DX-250)",docs/design/U4_server_api.md#f4
FND-P5-012,P5,note,"Q-33 completeness check (fresh read-only reviewer): Pydantic AI Harness 1 slice complete and 8 with gaps, Deep Agents JS 3 and 6, MAF Harness 3 and 6; no positioning gap; the Python/JS parity table meets the brief",defer,"U4 part resolved by U4 §9: the Q-33 record has no row naming U4 (grep count 0), so U4 owes nothing; the other units' parts are unchanged","K1, K2, K3, R1, R3, S1, S6, S7, T1, E1, E3, H2, P10 per docs/planning/reviews/Q33_completeness_check.md; U4 part landed at U4 §9 (no U4 gap)",docs/planning/reviews/Q33_completeness_check.md; docs/design/U4_server_api.md §9
FND-P4r1-007,P4r1,minor,"Qwen daemon event contract (versioned capabilities, typed envelope, epoch cursors, four resync reasons) and A2A v1.0 inbound (per-caller hashed grants; no streaming/push) read; OBS-P4-004 discharged except bwrap/Landlock argv",open,"U4 part resolved by U4 §5.3 and §8.1 (F5): versioned envelope, feature tags, a store-id cursor in the epoch's role, typed resync reasons with frame positions and id-less control frames adopted; the A2A inbound part stays with H2 and L2","U4 part landed at U4 §5.3, §8.1; R2; H2; L2 (REQ-POS-718; REQ-POS-719)",docs/research/P4r1_gemini_kilo_completion.md#F19; docs/design/U4_server_api.md §5.3
FND-P12-018,P12,minor,"OL-128: add accessibility of surfaces, an outbound notification sink for approvals and run state, and content-addressed prompts, skills, profiles and definitions; voice/realtime agents, chat-channel adapters, dedicated multimodal products and a hosted public registry are non-goals for spec 1; media by reference",open,"U4 part resolved by U4 §3.3 and §3.6 (F19): content-addressed definitions with compare-and-set name pointers and an outbound content-free notification sink committed before delivery; accessibility of surfaces stays with U2 and U3","U2; U3; U4 part landed at U4 §3.3, §3.6; U5; S7; S6; K4; R2; REQ-POS-1404 to REQ-POS-1407",docs/research/P12_positioning_and_g1_readout.md F18; docs/design/U4_server_api.md#f19
FND-R2-009,R2,minor,"SQLite is a single-writer store: four local writers gained no throughput and paid 35-57 ms at p99; Postgres reached 3.0x one writer's throughput with four",open,"U4 part resolved by U4 §5.6: the local server is one engine process that owns every writer on SQLite and local clients attach over a Unix socket; team mode requires Postgres; the L5 part (deployment) remains","L5; U4 part landed at U4 §5.6",docs/design/R2_artifacts/spike-ledger-store-bench.md; docs/design/U4_server_api.md §5.6
FND-R2-017,R2,minor,"The ledger orders only within a run; cross-run consumers keep per-run cursors because a store-wide sequence skips events under concurrent commits; Postgres NOTIFY delivers only on commit and fits durable before visible",open,"U4 part resolved by U4 §5.3, §5.6 and F11: cross-run streams keep per-run cursors; NOTIFY wake-up plus per-run cursor read measured, every event once and in order under four concurrent writers","U4 part landed at U4 §5.3, §5.6; T1; E5",docs/design/R2_ledger_design.md; docs/design/U4_artifacts/spike-live-delivery.md
FND-S3-018,S3,minor,"Reading or exporting captured content is a principal action decided under a principal subject, never held by runs; content-bearing exports are recorded decisions at C0, non-owner reads at C1 in P-audit; answers R2 open question 9's authority half",open,"U4 part (the server's C1 reads) resolved by U4 §3.10, §6.5 and F18: content/read is a principal action decided and recorded in P-audit for non-owners on a team server; exports are recorded decisions; plaintext export only with explicit opt-in (Q-48)","L6, U4 part landed at U4 §6.5 (C1 reads); S4 (key custody); R2 (P-audit) (REQ-SEC-209, REQ-SEC-241)",docs/design/S3_authority_capabilities.md#f18; docs/design/U4_server_api.md §6.5
```

**observation-obligations.csv**

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-R2-003,"What is the cross-process live-delivery latency (Postgres NOTIFY wake-up plus cursor read; SQLite data_version polling by a second local process), p50 and p99?",U4,U4 spike,"measured-spike sheet, N >= 5, committed-to-delivered latency",REQ-RUN-241 at C1,"U4 note §10; docs/design/U4_artifacts/spike-live-delivery.md (Postgres p50 0.82 ms, p99 4.5 ms; SQLite 1 ms poll p50 0.68 ms, p99 1.36 ms)",satisfied
OBS-U4-001,"What is the end-to-end commit-to-client latency and fan-out cost over WebSocket and SSE with 1, 10 and 100 subscribers per run on a native Linux Postgres server tier, and does it meet REQ-DX-237?",L7,L7 benchmark (first C1 round),"measured benchmark, N >= 5 per condition, Linux host, native Postgres",REQ-DX-237 at C1,L7 note,open
OBS-U4-002,"Does browser reconnect (EventSource Last-Event-ID and WebSocket resubscribe, under a cookie session and an Origin allowlist) deliver every committed event exactly once on current Chromium, Firefox and WebKit?",L7,L7 browser fixture (first C1 round),"fixture run in headless browsers, N >= 5 forced drops per engine",REQ-DX-222 at C1,L7 note,open
```

**resource-log.csv**

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
U4,elapsed_minutes,36,,actual,"U4 worker wall-clock from start (2026-10-26T02:01:22Z) to the final checks, including the 13-minute local spike",2026-10-26T02:37:27Z
```
