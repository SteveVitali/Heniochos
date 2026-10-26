# S4 — Credential mediation, secrets and egress policy

**Stream:** S · **Kind:** design
**Researched:** 2026-10-26
**Author:** S4 worker (wave 3, `synthesize-spec mode=run`, fresh context; Claude Opus 5.5 (1M) at XHigh per Q-38)
**Ledger rows covered:** S4
**Allocated REQ range:** REQ-SEC-400 … REQ-SEC-499
**Pins:**
- Code and docs at A2 pins (shared partial clones, HEAD checked equal to the pin, working-tree reads only):
  - `anthropics/sandbox-runtime@c40cf14a65d025e3cd27f071f13a73c12b3b1f92` (A2 PIN-058, tag `v0.0.81`; clone `~/heniochos-audits/anthropics__sandbox-runtime`): `docs/srt-proxy.md` (whole file), `src/sandbox/credential-sentinel.ts`, `src/sandbox/body-substitution.ts` (head).
  - `openai/codex@c465563aa9626d99420062135b187d299f904f81` (A2 PIN-017; clone `~/heniochos-audits/openai__codex`): `codex-rs/network-proxy/src/credential_broker.rs` (head), `credential_broker/replacement.rs` (head), `credential_broker/destination.rs`.
  - `modelcontextprotocol/modelcontextprotocol@5f5440bb26a62e2cf3440b92da5a667efa03b267` (A2 PIN-086, `spec-pin`, tag `2026-07-28`, the pinned MCP revision; clone `~/heniochos-audits/modelcontextprotocol__modelcontextprotocol`): `docs/specification/2026-07-28/basic/authorization/` (index, security considerations, discovery, client registration) and `changelog.mdx`.
- New pins read for observation obligations (objects fetched into the existing partial clones with `git -c gc.auto=0 fetch --filter=blob:none origin <sha>`; no clone was moved; files read one at a time with `git -c gc.auto=0 show <sha>:<path>`; HEADs from `git ls-remote … HEAD` at 2026-10-26T02:53:33Z):
  - `anthropics/sandbox-runtime@98a4016d27609ed34dd1fb43d23ed6efb6eeeb77` (default-branch HEAD, committed 2026-10-25T22:32:22Z, 4 commits after the A2 pin, no release after `v0.0.81`): `docs/srt-proxy.md` is byte-identical to the A2 pin (`diff` of the two `git show` outputs), so this note cites it at the A2 pin.
  - `cloudflare/agents@321814b6c13f72cff82161e7eb20312574ac9b7a` (HEAD, committed 2026-10-23T15:44:48Z): `packages/think/src/extensions/types.ts`, `packages/think/src/extensions/manager.ts`.
  - `vercel/ai@20c4031d1fc59aab54b67c16679e3981374690ab` (HEAD, committed 2026-10-25T19:34:15Z): `packages/sandbox-just-bash/src/just-bash-network-sandbox-session.ts`, `packages/sandbox-vercel/src/vercel-network-sandbox-session.ts`, `packages/sandbox-vercel/src/vercel-network-policy-manager.ts`, `packages/harness/src/v1/harness-v1-network-sandbox-session.ts`.
- Web pages and local documents (single-point stamps in the findings; copies under `docs/planning/work/S4/pages/`, gitignored): Apple developer documentation `kSecAttrAccessibleWhenUnlockedThisDeviceOnly` and `kSecUseDataProtectionKeychain` (Markdown exports), Apple TN3137 "On Mac keychain APIs and implementations"; freedesktop.org Secret Service API draft (index, chapters 1 and 10); Microsoft Learn `CredWriteW` and `CryptProtectData`; sqlite.org `pragma.html` (secure_delete) and `wal.html`; the local `security(1)` manual page on macOS 14.4.
- Standards: MCP row of `docs/research/A2_artifacts/standards-pins.csv` (revision `2026-07-28`, final).
- Accepted notes read at the anchors cited (no whole-note reads): S1, S3, H1 (and its spike sheet), K3, K4, R2, U4, L1, P2, P6, P7, P9, P10; A3 `parts.csv`. Registers: the 20 open findings whose landing names S4 and the four obligations in the dispatch (last row per id).
- Spike: `docs/design/S4_artifacts/spike-egress-broker.md` (measurement sheet); code in `spikes/S4-egress-broker/` (node: built-ins only, no dependencies, no lockfile).

**Confidence overall:** medium-high for the mechanisms (they rest on code read at pins, on the pinned MCP specification and on a local spike whose probe outcomes were identical in three batches); medium for the custody design (the key-encryption-key ratchet and the per-OS custody providers are derivations from official documentation, with the macOS keychain probed only through a throwaway file keychain); low for anything quantitative beyond one macOS host, because Linux, Windows, TLS paths and real participants were not exercised here and no provider call was made.

---

## 0. Scope, method and how to read this

- **Unit.** S4 answers two questions (brief): how secrets are brokered so they never enter model context, and how egress policy is expressed, enforced and audited on the ledger. It owns three parts, each a section below with the CONVENTIONS §3 body:
  1. **S4-A, the secret broker (§3):** secret classes and sources, the placeholder convention and injection rules, MCP OAuth 2.1 and delegated user credentials, the egress-broker contract for hosted participants (H1 open question 3), `CredentialHandle` for native model calls (K4 open question 7).
  2. **S4-B, the egress policy and proxy (§4):** the policy model `heniochos/egress-policy@1` (deny by default, destination rules, method and path rules, three connection modes), the two-layer enforcement per OS, process placement outside the orchestrator's event loop, the decision flow with `DecisionPoint` (OBS-S1-004), and the audit events.
  3. **S4-C, key custody (§5):** the key hierarchy for captured-content keys (Q-48), erasure by key destruction with zeroization, the keystore's backup treatment, the per-run root key for `heniochos/grant-token@1` (S3 F8) and the server secret U4 defines.
- **Also delivered.** The secret path inventory that proves the unit's acceptance criterion (§6), gateway credential custody (§7), answers to questions routed here (§8), dispositions of the 20 routed findings (§9), obligation readouts (§10) and theses (§11).
- **Not S4's.** Who may read captured content (a principal action; S3 F18, U4 §6.5); the legal sufficiency of crypto-erasure (L6, Q-48); identity, accounts and recovery (L6); extension trust admission (S6); sandbox backends and probes (S1, S2, S1r1); approval channels and UX (S7); injection detection and information-flow labels (S5); the budget meter and estimator (T3, K1); the event envelope and store (R2).
- **Decisions in force.** Q-41 (C0 sandbox on and fail-closed, weaker modes only as named, authority-granted, recorded capabilities); Q-48 (captured content encrypted from its first write under per-scope keys in a separate keystore; erasure by key destruction with zeroization; plaintext export an explicit recorded opt-in; S4 owns key custody and keystore backup); Q-42, Q-43, Q-44 (Windows lower tier at C0; macOS `sandbox-exec` accepted with re-check; Linux measured by S1r1); Q-10 and Q-21 G1-4 (Codex app-server, Claude Agent SDK and a generic ACP client at C1, sandboxed by default); Q-5 and Q-14 (local-first, self-host server, single user plus team-local auth); Q-20 and Q-21 G1-3 (library of parts; product on public APIs; deny-first defaults live in compositions); Q-3 and Q-46 (TS-first on Node LTS; core on `node:` APIs; native helpers by ADR); Q-6 and Q-47 (dependency posture); Q-17 and Q-24 (no paid allocation for S4: no provider call was made).
- **Method.** Design synthesis over the accepted notes at their anchors; primary reads that the accepted notes deferred to S4 (srt's decider protocol and credential substitution, Codex's credential broker, the MCP authorization specification at the pinned revision, OS keychain documentation); two obligation re-reads at new HEADs; and one local spike (macOS, $0). No subagent tool was offered in this session, so every read is this worker's own; the read log with stamps is `docs/planning/work/S4/progress.md` (Q-30 windows below are bounded by its heartbeats).
- **Read windows (heartbeat-bounded, Q-30).** The "first read window" (accepted notes, registers, DECISIONS): 2026-10-26T02:49:56Z–02:55:46Z. MCP specification at the pin: 02:52:58Z–02:53:33Z. srt `docs/srt-proxy.md` at the pin and at HEAD: 02:53:33Z–02:54:33Z. New-HEAD obligation reads (Cloudflare, AI SDK): 02:54:33Z–02:55:34Z. srt and Codex code at pins: 02:55:46Z–02:58:18Z. Local `security(1)` page: 02:58:18Z–02:58:37Z. Web fetches carry single-point stamps; spike measurements carry batch stamps; derivations name the heartbeat window in which they were written.
- **Confidentiality.** No proprietary prior-project material was used. Every lesson rests on the public sources cited or on a derivation written out here.

## 1. Summary

1. **Secrets never enter model context because no process that touches context ever holds them (brief question 1; §3, §5, §6).**
   - **One custody process.** Long-lived secrets (provider API keys, service tokens, OAuth refresh and access tokens) and every key-encryption key live only in a separate **broker process** (the egress sidecar, a Node child process using `node:` APIs only) and its keystore. The orchestrator, which runs the loop, the tools, admitted in-process code and the ledger writer, holds none of them. It holds only the data key of the conversation scope it is writing (§5.2), which protects nothing its own run cannot already read.
   - **Placeholders, not secrets.** Every consumer that needs a credential (the native model client, the MCP HTTP client, a sandboxed command, an MCP stdio server, a hosted participant) receives a **placeholder** (`heniochos-ph-` plus at least 128 random bits, one per run, placement and secret) and a **route** to the broker. The broker substitutes the real value only into the one header slot of the one route the `secret.use{name, destination}` grant binds, strips every other credential header, refuses a placeholder found anywhere else (body, query, another header, another route), and scrubs the real value from responses (F3–F5, F12).
   - **Short-lived and scoped where the protocol allows.** MCP HTTP servers use OAuth 2.1 with PKCE, resource indicators and issuer checks, run by the broker as the OAuth client; tokens are keyed by issuer and canonical resource and never leave the broker (F8, F9). Delegated user credentials (Onyx's pattern) are recorded on the ledger by scope and issuer, never by value (§3.6).
   - **OS keyring as custody, not as boundary.** By default the keystore's key-encryption key sits in a 0600 file excluded from backups. On macOS it can sit in the login keychain instead, through the OS-shipped `security` tool, when the operator prefers at-rest protection and accepts that keychain backups are escrow. Secret Service, DPAPI and KMS come at C1. None of these is a boundary against same-user processes; the sandbox profile is the boundary (F13, F14, §5.6).
2. **Egress policy is a compiled, deny-by-default destination table enforced in two layers and audited per request (brief question 2; §4).**
   - **Expression.** `heniochos/egress-policy@1` is the S3 compile artifact (S3 §4.8) refined: destination rules (exact `host:port` by default, explicit wildcards, IP literals only when granted), three connection modes (`route`: client speaks plain HTTP to the broker, broker speaks TLS upstream; `tunnel`: CONNECT with the server name pinned; `inspect`: TLS terminated by a per-run CA, C1), per-destination method and path rules (only in `route` and `inspect`), credential bindings, resolved-address refusal, and presets (`heniochos/egress-preset/*@1`) such as read-only package registries. An absent field compiles to deny; there is no wildcard-everything value.
   - **Enforcement.** The kernel admits only the broker hop (S1 F21; macOS profile rule, Linux network namespace plus a bind-mounted Unix socket); the broker holds the per-destination policy. The broker runs **outside the orchestrator's event loop** and its budget gate works from a **lease**, because the spike measured that an in-process broker and a per-call gate each stalled 15 of 30 sandboxed requests by up to about 210 ms when the orchestrator's loop was blocked, while a lease-gated child-process broker stalled none (F10). The hop costs 0.4–3.6 ms median per request on the spike host (F11).
   - **Decisions.** Compiled hits are decided in the broker; misses and `ask` destinations go to `DecisionPoint` as `net.connect` requirements. An `ask` is **refused and recorded** (with the approval id), never held open, because approvals take minutes and srt's decider protocol gives a verdict 5 seconds (F1, F2). After the principal answers, the grant is minted, the policy recompiled and pushed, and the tool retries.
   - **Audit.** Every request yields `egress.request.decided` (metadata: rule id, verdict, basis, method, status, byte counts, placement, origin effect, policy version; request targets of non-matching requests only as keyed digests), misses yield S3's `authority.decision.recorded{kind:'net.connect'}` before anything is dialled, and policy loads, credential uses, reflections scrubbed and broker lifecycle are recorded (§4.7).
3. **Key custody (Q-48; §5).** A three-level hierarchy: per-device key-encryption key (KEK, by epoch) → per-scope data and MAC keys (wrapped) → content. Erasure destroys the scope's wrapped key (SQLite `secure_delete` plus checkpoint) **and rotates the KEK**, re-wrapping live scope keys and destroying the old KEK, so every earlier copy of the keystore file (backups, snapshots, SSD remnants) becomes undecryptable once the KEK it needs is gone (F15, F16). The keystore is therefore backed up as a file freely; what must never be backed up is the KEK, and a principal recovery key is the explicit, recorded escrow option, with erasure pending until escrowed copies are rotated (§5.4). The per-run root key for `grant-token@1` and U4's server secret are derived from purpose-tagged masters in the same keystore, are never escrowed, and are rotated to revoke (F21).
4. **The acceptance criterion (§6).** A 28-row inventory of every path by which a secret could reach model context, a tool result, a child environment, a log, an export, the ledger or a hosted participant, each with its control and test. No design path places a raw long-lived secret in context or the ledger. One path reaches a child's environment, and only under a named, principal-granted weaker mode (`secret.use{exposure:'process-env'}` for tools that cannot use a route) whose outputs the broker scrubs before capture. `direct` model credentials exist only for standalone adopters without the broker, recorded per call. Secrets a user pastes, or that a permitted call newly mints, are user content defended in depth and recorded as residuals.
5. **Outputs.** 22 findings (F1–F22); REQ-SEC-400 … REQ-SEC-447 (48 ids); 20 routed findings resolved here for S4's part (7 proposed `accept`, 13 kept `open` for co-owners); OBS-S1-004 and OBS-P7-004 satisfied; OBS-K4-007 kept open, re-owned to T3, with gateway credential custody designed and its question sharpened; OBS-H1-005 kept open under L7 with the refusal contract designed; four new obligations (OBS-S4-001 … OBS-S4-004). No operator ruling is required.

## 2. Evidence findings

Findings that rest on accepted notes cite the finding that read the code or ran the measurement. Findings that rest on this unit's reads cite pinned lines, the fetched pages or the spike sheet.

### F1 — srt's decider protocol v1 is a strict, framed request/verdict exchange in which the proxy holds no policy, refuses opaque tunnels, takes credentials only from verdicts and fails closed after 5 seconds

**Claim:** `srt-proxy` receives its listener, decider stream, lifeline and TLS CA as inherited descriptors; after a version-1 hello in which the decider supplies allowed and denied host lists, it sends one `req` frame per request (method, canonical host and port, Host header, server name inside a terminated tunnel, path and query as spelled, headers) and forwards only on an `allow` verdict, which may remove and set headers and may place a credential only through `cred`/`credential` (all client credential headers are stripped first); `deny` and `need_body` are the other verdicts; a missing verdict after 5 s is 503, a protocol violation or decider death kills the link and the proxy; proxy-only mode refuses every CONNECT that it cannot TLS-terminate, pins Host and server name to the CONNECT target, refuses unusual spellings rather than normalizing them, and dials nothing before a verdict, after dropping loopback, link-local, metadata, own and private addresses.
**Status:** VERIFIED
**Evidence class:** official-docs (docs at pin)
**Evidence:** `anthropics/sandbox-runtime@c40cf14a65d0:docs/srt-proxy.md#L1-L11` (no policy of its own); `anthropics/sandbox-runtime@c40cf14a65d0:docs/srt-proxy.md#L13-L31` (descriptors; `--plaintext-header-set` off by default; loopback-only `--listen`); `anthropics/sandbox-runtime@c40cf14a65d0:docs/srt-proxy.md#L56-L65` (serves only after the hello; exits with lifeline or decider; `TRACE` refused because the echo would return a decider-supplied credential); `anthropics/sandbox-runtime@c40cf14a65d0:docs/srt-proxy.md#L67-L87` (framing, strict reading) and `anthropics/sandbox-runtime@c40cf14a65d0:docs/srt-proxy.md#L89-L112` (hello lists; CONNECT outside the lists refused without asking); `anthropics/sandbox-runtime@c40cf14a65d0:docs/srt-proxy.md#L114-L132` (the `req` frame) and `anthropics/sandbox-runtime@c40cf14a65d0:docs/srt-proxy.md#L134-L156` (plaintext header sets refused; paths as spelled, dot segments the decider's problem); `anthropics/sandbox-runtime@c40cf14a65d0:docs/srt-proxy.md#L158-L193` (verdicts; credential stripping and placement); `anthropics/sandbox-runtime@c40cf14a65d0:docs/srt-proxy.md#L212-L228` (5 s timer; fail closed); `anthropics/sandbox-runtime@c40cf14a65d0:docs/srt-proxy.md#L230-L252` (refusal codes); `anthropics/sandbox-runtime@c40cf14a65d0:docs/srt-proxy.md#L254-L285` (security model); the file is byte-identical at `anthropics/sandbox-runtime@98a4016d2760` (HEAD at 2026-10-26T02:53:33Z).
**Retrieved:** 2026-10-26T02:53:33Z–2026-10-26T02:54:33Z
**Counter-evidence:** this is in-repo documentation; `decider-client.ts` and `proxy-only.ts` were not read, so the behaviour is as documented, not as traced. The protocol has no "hold while a human decides" verdict: any decision that takes longer than 5 s is a 503.
**Implication for the spec:** the decider seam exists in shipped code and can carry Heniochos's decisions (F2); the 5 s rule fixes S3's open question about `ask` at the proxy (refuse and record, §4.5); srt's refusal of opaque tunnels shows the strong mode (every request inspected) needs a per-run CA, which is why `inspect` is a separate, later mode here (§4.3).
**Outline delta:** EXTENDS OL-008 with a concrete, versioned decision seam between proxy and policy (discharges OBS-S1-004's reading).

### F2 — Derivation: `DecisionPoint` can serve as srt's decider only through an adapter that pairs it with the secret broker, answers within the deadline and never holds an `ask`

**Claim:** srt's decider messages map onto S3's seam without changing either: the hello lists are the compiled egress policy's permitted and denied destinations; each `req` becomes `decide(ProposedEffect{origin:'egress', requires:[net.connect{host, port, protocol, sni, method, path}]})`; `permit` becomes `allow` with the credential (if a `secret.use` grant binds one to that destination) supplied by the secret broker, never by the monitor; `deny` becomes `deny` with the basis as reason; `ask` becomes an immediate `deny` (status 403, reason `approval_required` plus the approval id) because the verdict deadline is 5 s; `need_body` is never sent at C0.
**Status:** VERIFIED (as a derivation over F1 and S3 §3.3, §3.9, §4.3 row 5, §4.4, §4.9)
**Evidence class:** derivation
**Evidence:** (1) S3's `net.connect` scope is `host, port, protocol, sni?, origin` and the proxy "asks the monitor on a compiled-table miss" (S3 §3.3 row 6; §4.3 row 5); srt's `req` carries exactly host, port, server name, method, path and headers (F1, L114-L156). (2) `decide` is pure and total with no I/O (S3 §4.4, REQ-SEC-203), so it answers in well under srt's 5 s; an approval needs a human (S3 §4.7), so it cannot. (3) S3 forbids the monitor from seeing keys (S3 F18 counter-evidence: "this note only requires that the monitor never sees keys"), while srt places credentials through the verdict (F1, L175-L180); the adapter must therefore join the monitor's verdict with the broker's credential. (4) `need_body` would make the decision depend on captured content; S3 keeps body-level rules for S5 at C2 (S3 F11, F16).
**Retrieved:** derivation written 2026-10-26T03:13:48Z–03:17:54Z (heartbeat window)
**Counter-evidence:** srt's decider sees request headers, which can carry content; a Heniochos adapter must hand the monitor only the normalized requirement, not the header map. srt's proxy is an optional integration: Heniochos's own broker (§4) implements the same contract natively, so srt-proxy is one admissible backend, not a dependency.
**Implication for the spec:** `EgressDecider` adapter (§4.6) with a 2 s internal deadline below srt's 5 s; REQ-SEC-421, REQ-SEC-422.
**Outline delta:** EXTENDS OL-008 (one decision point for egress, as S3 required).

### F3 — srt substitutes masked credentials in every request header and in request bodies for each credential's own inject hosts, gating per credential so that one credential's sentinel cannot be laundered through another's host

**Claim:** srt replaces a masked credential with a per-session sentinel `fake_value_<uuid4>` (padded to the real value's length when longer), keeps the sentinel↔value map only in process memory, scans every header value (not a fixed set) and streams request bodies for sentinels, and substitutes a sentinel only when the destination matches that credential's `injectHosts`; a missed sentinel fails safe (the fake reaches the API).
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/credential-sentinel.ts#L1-L39` (sentinel form, length matching, memory-only map); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/credential-sentinel.ts#L51-L62` (per-credential host gating against laundering); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/credential-sentinel.ts#L199-L228` and `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/credential-sentinel.ts#L230-L246` (every header value scanned); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/body-substitution.ts#L1-L16` (streaming body substitution; fail-safe direction); S1 F5 (deny or mask modes; masking substitutes only on terminated TLS).
**Retrieved:** 2026-10-26T02:55:46Z–2026-10-26T02:58:18Z
**Counter-evidence:** none on the mechanism; the TLS-termination prerequisite (S1 F5) means substitution happens only for hosts srt terminates.
**Implication for the spec:** steal the per-credential destination gating and the memory-only map; do not steal "any header" and body substitution (F4).
**Outline delta:** EXTENDS OL-008 (credential handling at the proxy).

### F4 — Derivation: substituting a placeholder anywhere but one bound header slot turns an allowlisted write API into a channel that stores the real secret at the destination and can return it to model context

**Claim:** if the broker replaces a placeholder found in a request body or a free header with the real secret, a workload (or an injected model) that writes the placeholder into a field the destination stores (an issue body, a comment, a gist, a log message) causes the destination to store the real secret, and a later read of that resource (a permitted GET, or a tool result) returns it into the run's context, the ledger's captured content and any export; binding substitution to one header slot per route, refusing misplaced placeholders and scrubbing the real value from responses closes that path.
**Status:** VERIFIED (derivation; the controls measured in the spike)
**Evidence class:** derivation; measured-spike
**Evidence:** derivation: (1) a destination API that accepts writes stores request bodies by design; (2) srt substitutes in bodies and in every header for the credential's inject hosts (F3), and a GitHub-style token's inject hosts are exactly the API that stores issue and comment bodies; (3) the read-back path is ordinary (S3 F16: allowlisted destinations are attacker-readable); (4) a header slot such as `x-api-key` or `authorization` is consumed by the destination's authentication layer and is not stored as user content by conforming APIs; (5) servers that reflect credentials exist (srt refuses `TRACE` because its echo would return a decider-supplied credential, F1). Measured: placeholder in the body, in a second header, or on a route that binds no credential was refused (`placeholder_misplaced`) and nothing reached the upstream; a deliberately reflecting upstream had the value replaced by `[heniochos:scrubbed]` in header and body; 0 occurrences of the throwaway value in 9 output files and 26 captured workload outputs per batch (sheet §6.1, §6.4 secret scan; three batches).
**Retrieved:** derivation written 2026-10-26T03:13:48Z–03:17:54Z; measurement 2026-10-26T03:08:45Z–03:09:45Z
**Counter-evidence:** some clients send the credential in a body or query by protocol (OAuth token endpoints take `client_secret` in a form body; some APIs take a key in the query string). Those are broker-originated requests (the broker is the OAuth client, §3.6) or require an `inspect`-mode rule naming the field, recorded as a weaker binding. Response scrubbing cannot catch a reflected secret that the destination transformed (base64, hashed, truncated).
**Implication for the spec:** REQ-SEC-404, REQ-SEC-405, REQ-SEC-406.
**Outline delta:** EXTENDS OL-008 and OL-031 (credential injection must not create a reflection channel).

### F5 — Codex's credential broker gives each child process dummy values bound to destinations with scheme, port and path prefix, requires interception to inject over HTTPS, and lets the host choose to warn, strip or reject when real credentials remain in a child's environment

**Claim:** Codex's network proxy keeps per-credential records with the environment variable, real value, dummy value and host bindings; a destination binding matches scheme, port and host (exact or wildcard) and a path prefix that must be safe for authorization, and HTTPS injection requires the proxy's interception for that destination; the broker can `Warn`, `Deny` (remove the variables) or `Error` (reject the command environment) when recognized credentials are left unmasked.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `openai/codex@c465563aa962:codex-rs/network-proxy/src/credential_broker.rs#L43-L57` (marker keys; `CredentialMaskingFailureMode` `Warn`/`Deny`/`Error`); `openai/codex@c465563aa962:codex-rs/network-proxy/src/credential_broker.rs#L83-L95` (`CredentialRecord`: host bindings, real and dummy values); `openai/codex@c465563aa962:codex-rs/network-proxy/src/credential_broker/destination.rs#L118-L137` (host and port matching; `requires_mitm` for HTTPS) and `openai/codex@c465563aa962:codex-rs/network-proxy/src/credential_broker/destination.rs#L139-L162` (path-prefix matching behind `is_safe_for_authorization`); P6 F17 (child-scoped dummy credentials for OpenAI and GitHub).
**Retrieved:** 2026-10-26T02:55:46Z–2026-10-26T02:58:18Z
**Counter-evidence:** the substitution site (header versus body) was not traced in `replacement.rs` beyond its head, which rewrites dummies in child environments; whether Codex substitutes in bodies is unverified.
**Implication for the spec:** destination binding with path prefix, interception as the precondition for HTTPS injection, and a typed reaction to leftover real credentials (Heniochos chooses `Error` at C0: refuse the spawn) are adopted (REQ-SEC-403, REQ-SEC-409).
**Outline delta:** CONFIRMS P6 F17 at code level; EXTENDS OL-008.

### F6 — Every audited host that keeps credentials out of a hosted or sandboxed agent converges on the same shape (placeholder inside, real value injected at an egress point outside), and the one meta-harness that does otherwise exports secrets into the participants

**Claim:** H1 measured placeholder-plus-broker for hosted Claude Code and Codex (227 Claude calls with the placeholder replaced at the broker; Codex holding only the placeholder; ambient token paths probed but unreachable); Anthropic's deployment guidance recommends a proxy outside the agent's boundary that injects credentials; Cloudflare's `ContainerEgress` strips and re-signs requests from a placeholder host; the AI SDK's `HarnessV1RequestTransformation` requires that the sandbox process receive "only a non-secret placeholder" and that implementations overwrite matching headers after the request leaves the sandbox; Letta Code instead exports its vault secrets to the harnesses it launches.
**Status:** VERIFIED
**Evidence class:** measured-spike (via H1); inspected-code (via notes, and read at the new AI SDK pin); official-docs (via P6)
**Evidence:** H1 F4 and FND-H1-004 (sheet §6.4, §6.5); H1 sheet §8 row "Placeholder key string" (two placeholder strings, neither key-shaped by the sweep's pattern, both accepted by Claude Code 2.1.301 and `claude-agent-acp`); P6 F33 (`https://code.claude.com/docs/en/agent-sdk/secure-deployment.md`, the proxy pattern); P7 F10 (`ContainerEgress`; Internet beyond the egress routes on by default); `vercel/ai@20c4031d1fc5:packages/harness/src/v1/harness-v1-network-sandbox-session.ts#L202-L224` (placeholder rule; host, path, method, query and header match); P9 F21 and FND-P9-013 (Letta exports vault secrets).
**Retrieved:** 2026-10-26T02:54:33Z–2026-10-26T02:55:34Z (new-pin read); accepted-note anchors 2026-10-26T02:49:56Z–02:55:46Z
**Counter-evidence:** H1 notes that the participant's token paths were absent, so the test shows they are probed, not that a present token would be ignored (H1 F4 counter-evidence); OpenHands documents that a subscription login outranks a supplied key (P8 F28 via H1 F4). Both make "ambient credentials absent by construction" the requirement, not "unreadable".
**Implication for the spec:** the egress-broker contract (§3.7) and REQ-SEC-410 to REQ-SEC-414; Letta's export is the posture avoided (REQ-SEC-412).
**Outline delta:** CONFIRMS OL-033 (credentials shared through the box, not handed over).

### F7 — OBS-P7-004 readout: at the current HEADs, Think's per-host extension network list is still a declaration that any non-empty value turns into the Worker's full network, just-bash omits `setNetworkPolicy`, and only the Vercel backend implements it, by delegating to the hosted platform; the interface still treats a missing setter as a no-op

**Claim:** at `cloudflare/agents@321814b6c13f` the extension permission comment still says per-host filtering "is not yet enforced" and the manager sets `globalOutbound` to `undefined` (inherit the parent Worker's network) for any non-empty `network` list; at `vercel/ai@20c4031d1fc5` the just-bash network session states that network policy "is not implementable locally" and omits the setter, the Vercel session implements it through a policy manager that composes access policy, request transformations and forwarding into one platform `sandbox.update()`, reading an absent current policy as `allow-all`, and the `HarnessV1NetworkSandboxSession` contract still documents a missing implementation as a no-op.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `cloudflare/agents@321814b6c13f:packages/think/src/extensions/types.ts#L55-L65` (unchanged from the A2 pin by `diff`); `cloudflare/agents@321814b6c13f:packages/think/src/extensions/manager.ts#L206-L216` (`globalOutbound: permissions.network?.length ? undefined : null`); `vercel/ai@20c4031d1fc5:packages/sandbox-just-bash/src/just-bash-network-sandbox-session.ts#L13-L23`; `vercel/ai@20c4031d1fc5:packages/sandbox-vercel/src/vercel-network-sandbox-session.ts#L88-L102`; `vercel/ai@20c4031d1fc5:packages/sandbox-vercel/src/vercel-network-policy-manager.ts#L46-L82` and `vercel/ai@20c4031d1fc5:packages/sandbox-vercel/src/vercel-network-policy-manager.ts#L176-L180` (absent policy read as `allow-all`); `vercel/ai@20c4031d1fc5:packages/harness/src/v1/harness-v1-network-sandbox-session.ts#L99-L107` (optional; "a missing implementation is a no-op"); `vercel/ai@20c4031d1fc5:packages/harness/src/v1/harness-v1-network-sandbox-session.ts#L156-L185` (policy union).
**Retrieved:** 2026-10-26T02:54:33Z–2026-10-26T02:55:34Z
**Counter-evidence:** the Vercel platform's enforcement is a hosted service (docs-only, not read); the manager's own refusal on unattributable request transformations (L61-L71) shows care about not silently dropping credentials, which is the opposite of a silent widening.
**Implication for the spec:** P7's finding stands at the new pins; Heniochos's egress part must refuse, at admission, any destination grant its bound enforcer cannot hold (REQ-SEC-416, with S3 REQ-SEC-216), and must treat an absent policy as deny (REQ-SEC-415).
**Outline delta:** CONFIRMS P7 F5 and F19 at newer pins (declared versus enforced network policy).

### F8 — MCP `2026-07-28` authorization makes the client an OAuth 2.1 public or confidential client with PKCE, resource indicators, issuer validation and issuer-keyed credentials, and tells stdio servers to take credentials from the environment

**Claim:** for HTTP transports the client MUST use PKCE with `S256` and MUST refuse an authorization server whose metadata lacks `code_challenge_methods_supported`; MUST send the RFC 8707 `resource` parameter (the server's canonical URI) in authorization and token requests; MUST validate that fetched authorization-server metadata names the issuer it was fetched for, and MUST validate a present `iss` in the authorization response against the recorded issuer (RFC 9207) before redeeming the code; MUST key persisted client credentials by issuer and re-register when the authorization server changes; MUST send access tokens only in the `Authorization: Bearer` header and never in the query string, and MUST NOT send a server tokens not issued by that server's authorization server; servers MUST validate the token's audience and MUST NOT pass tokens through; short-lived access tokens are recommended and public clients' refresh tokens MUST be rotated; stdio implementations SHOULD NOT follow the specification and instead retrieve credentials from the environment.
**Status:** VERIFIED
**Evidence class:** specification
**Evidence:** `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/authorization/index.mdx#L16-L24` (stdio from the environment); `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/authorization/index.mdx#L62-L80` (OAuth 2.1, Protected Resource Metadata, discovery); `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/authorization/index.mdx#L190-L213` (issuer recorded with the PKCE verifier; `iss` validation table); `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/authorization/index.mdx#L215-L252` (resource parameter, canonical URI); `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/authorization/index.mdx#L254-L279` (bearer header on every request; never in the query string) and `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/authorization/index.mdx#L281-L297` (audience validation; no foreign tokens; no passthrough); `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/authorization/index.mdx#L299-L313` (refresh tokens confidential in transit and storage); `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/authorization/security-considerations.mdx#L14-L34` (audience binding; token theft; short-lived tokens; refresh rotation) and `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/authorization/security-considerations.mdx#L36-L61` (HTTPS; PKCE `S256`; refusal when `code_challenge_methods_supported` is absent); `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/authorization/authorization-server-discovery.mdx#L27-L35` (separate state per authorization server); `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/authorization/authorization-server-discovery.mdx#L94-L94` (issuer identity check on metadata); `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/authorization/client-registration.mdx#L181-L202` (credentials keyed by issuer; re-register); `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/changelog.mdx#L37-L48` (changes 7–9 in this revision). All at tag `2026-07-28`, the A2 pin.
**Retrieved:** 2026-10-26T02:52:58Z–2026-10-26T02:53:33Z
**Counter-evidence:** authorization is OPTIONAL for MCP implementations (L18); many servers use static bearer tokens or API keys instead, which the broker treats as `service-token` secrets bound to the server's origin (§3.3). K3 F13 records that the official TypeScript SDK line that supports `2026-07-28` is `@modelcontextprotocol/client` 2.x; whether its OAuth helper can be pointed at a broker-held token store was not read.
**Implication for the spec:** the broker is the MCP OAuth client (§3.6); REQ-SEC-425 to REQ-SEC-428.
**Outline delta:** EXTENDS OL-008 (MCP credentials) and K3 §7.3's "keyed by issuer" rule with the full client obligations.

### F9 — Derivation: because the MCP client lives in the orchestrator, OAuth tokens stay out of it only if the broker runs the OAuth flow, stores the token set and injects on a route bound to the server's canonical URI and recorded issuer

**Claim:** K3 runs the MCP client in the host process and reaches Streamable HTTP servers through the egress proxy; if the client's own OAuth helper performed the flow, the access and refresh tokens would sit in the orchestrator's heap, which admitted in-process code can read; making the broker the OAuth client (it fetches protected-resource and authorization-server metadata, performs PKCE and the browser hand-off through `principal.ask`, validates issuer and `iss`, and redeems the code) keeps the tokens in the custody process, and the MCP client then holds a placeholder and a route whose binding is `(canonical resource URI, issuer, scope set, principal)`.
**Status:** VERIFIED (as a derivation over F8, K3 §7.3, §7.9, §7.11 and S3 F15 path 7)
**Evidence class:** derivation
**Evidence:** K3 §7.3 ("Streamable HTTP servers are reached through the egress proxy … credentials are injected by S4 outside the model context, keyed by issuer"); K3 §7.9 (`auth?: { credential: CredentialRef; issuer?: string }`, "S4 resolves; never inline"); K3 §7.11 (OAuth hand-off is `principal.ask` through S7; "a token never enters the model context, the ledger, a span or a definition"); F8 (client obligations). The derivation: the token is a bearer credential (F8, L262-L271); whoever holds it can call the server; the orchestrator runs admitted in-process code (S3 F15 counter-evidence: "anything not on the list … has no way out of the process … holds only for trusted in-process code"); so the token must not be in that process.
**Retrieved:** derivation written 2026-10-26T03:13:48Z–03:17:54Z
**Counter-evidence:** a broker-run flow cannot follow server-specific OAuth extensions it does not implement (the `ext-auth` repository lists optional extensions; F8 L415-L424); those servers fall back to a `service-token` binding or are refused with a typed reason. Refresh in the broker means a long-lived refresh token in the keystore, which is the custody S4 owns anyway.
**Implication for the spec:** §3.6; REQ-SEC-425, REQ-SEC-426.
**Outline delta:** EXTENDS OL-008.

### F10 — Measured: an in-process broker and a per-call budget gate both tie sandboxed egress to the orchestrator's event loop, while a child-process broker with a lease-based gate does not

**Claim:** with the orchestrator's event loop blocked 200 ms of every 250 ms, sandboxed requests through an in-process broker stalled in 15 of 30 cases (maximum 209.6 and 205.6 ms in two batches) and through a child-process broker whose gate asked the orchestrator on every call in 15 of 30 cases (maximum 204.3 and 210.4 ms), while a child-process broker whose gate drew on a pre-granted lease stalled in none (maximum 6.3 and 2.8 ms); unblocked, the three arms differed by at most a few tenths of a millisecond to about three milliseconds in medians, within host noise.
**Status:** VERIFIED (N = 30 per condition, two paced batches; a third, unpaced batch is uninformative for stalls by construction)
**Evidence class:** measured-spike
**Evidence:** `docs/design/S4_artifacts/spike-egress-broker.md` §6.4 (conditions L5, L6, L8 against L3, L4, L7) and §7 (stall counts); S1 F24 (the original `spawnSync` stall in srt's in-process proxy).
**Retrieved:** 2026-10-26T03:08:45Z (batch 1), 2026-10-26T03:09:21Z (batch 2), 2026-10-26T03:09:40Z (batch 3)
**Counter-evidence:** the block is synthetic (`Atomics.wait`), one host; a lease lets the broker spend up to the lease size after the orchestrator decided to stop, so the lease bounds overshoot by the lease (here 50 calls; the design caps it by cost, §3.7).
**Implication for the spec:** the broker is a separate process and its gate works from a lease the orchestrator renews asynchronously (REQ-SEC-418, REQ-SEC-413).
**Outline delta:** CONFIRMS S1 F24 by measurement and EXTENDS it to the budget gate.

### F11 — Measured: the broker hop adds 0.4–3.6 ms median per request on the spike host, and the Seatbelt profile adds nothing measurable per request

**Claim:** median added latency of a route request through the child-process broker over a direct request to the same mock upstream was +0.39 ms unpaced and +0.55 and +3.62 ms in two paced batches (fresh TCP connection per request, about 110-byte bodies), and sandboxing the workload changed the route median by −0.02 to +0.01 ms.
**Status:** VERIFIED (N = 30 per condition, three batches; the spread between paced batches is reported, not averaged)
**Evidence class:** measured-spike
**Evidence:** sheet §6.4 (L1 against L2 and L3, batches 1–3) and §7; K4 §3.16 (time to first text 0.45–7.0 s across providers) for scale.
**Retrieved:** 2026-10-26T03:08:45Z–03:09:45Z
**Counter-evidence:** no TLS on either hop, tiny bodies and no streaming; the broker buffers whole responses to scrub them, which adds time to first byte for streamed model responses (not measured); batch 1's broker-hop medians were 2.5 times batch 2's under identical settings (host scheduling of an idle process is the likely cause, untested).
**Implication for the spec:** routing native model calls through the broker costs well under 1 % of a model call, so the default composition routes them (§3.8); streaming scrub must be incremental (REQ-SEC-406).
**Outline delta:** EXTENDS OL-031 (the UX cost of mediated credentials is negligible).

### F12 — Measured: the broker's mechanisms hold under the macOS sandbox and fail closed

**Claim:** under a deny-default Seatbelt profile that admits only the broker's port, a Node workload holding a placeholder could not read the keystore file (`EPERM`) or connect directly to the upstream or to an external address (`EPERM`), obtained 200 with the real key injected through the broker, was refused for an unknown route token (407), a wrong method, a path outside the route, a dot segment, a misplaced placeholder (body, second header, other route) and a foreign value in the credential slot (403 with typed reasons), got deny-by-default for absolute-form and CONNECT requests, got `approval_required` for an `ask` route and 200 on retry after the approval minted a grant and the broker loaded policy v2, got a provider-shaped refusal from the pre-call gate after its 3-call budget, and after the broker was killed got `ECONNREFUSED` through the broker and `EPERM` directly; every decision produced a metadata-only record; the throwaway value appeared in no output.
**Status:** VERIFIED (identical outcomes in 3 of 3 batches)
**Evidence class:** measured-spike
**Evidence:** sheet §6.1 (probe table), §6.3 (gate), decision counts and secret scan.
**Retrieved:** 2026-10-26T03:08:45Z–03:09:45Z
**Counter-evidence:** a cooperative workload, plain HTTP to the upstream, macOS only; S1 F4's bypass list (Unix sockets, Apple Events, `trustd`) was not attempted; the records are a JSONL stand-in, not ledger appends.
**Implication for the spec:** the broker's conformance probes (REQ-SEC-446) are exactly these, run on every supported OS.
**Outline delta:** CONFIRMS OL-031 (default-on, fail-closed mediation is cheap and workable) for macOS at fixture level.

### F13 — macOS: the `security` tool targets the file-based keychain, whose items it creates are readable by any later `security` invocation without a prompt; the data protection keychain needs signed entitlements; a keychain file is a backed-up file; inside a deny-default profile the throwaway item was unreadable

**Claim:** Apple states that the `security` tool is "primarily focused on the file-based keychain", that data protection keychain access groups come from code-signing entitlements authorized by a provisioning profile (an app-like bundle), that `ThisDeviceOnly` items "do not migrate to a new device", and that from macOS 26.4 a file-based keychain may reference a protected entropy file under `/var/db/SystemKeys` that backups must include; the local manual page says the application that creates an item is trusted to read it without warning; in the spike, an item created with `security` in a throwaway keychain file was read back outside the sandbox with exit 0 and no prompt, and was not found (exit 44) inside the generated deny-default profile.
**Status:** VERIFIED
**Evidence class:** official-docs; measured-spike
**Evidence:** `https://developer.apple.com/documentation/technotes/tn3137-on-mac-keychains.md` (Retrieved 2026-10-26T02:59:44Z; page revision history ends "2026-09-24 Added the Backing up a file-based keychain section"): file-based versus data protection keychain, entitlements and provisioning profile, "The keychain support in the `security` command-line tool is primarily focused on the file-based keychain", protected entropy files; `https://developer.apple.com/documentation/security/ksecusedataprotectionkeychain.md` (Retrieved 2026-10-26T02:59:44Z); `https://developer.apple.com/documentation/security/ksecattraccessiblewhenunlockedthisdeviceonly.md` (Retrieved 2026-10-26T02:59:37Z): "Items with this attribute *do not* migrate to a new device"; local `security(1)` manual page on macOS 14.4 (`MANPAGER=cat man security`, read in the window 2026-10-26T02:58:18Z–02:58:37Z): "By default, the application which creates an item is trusted to access its data without warning", `-w` "Put at end of command to be prompted (recommended)", `-i` interactive mode reading commands from stdin; sheet §6.2 (outside exit 0, value matched; inside exit 44, not found; search list unchanged).
**Retrieved:** 2026-10-26T02:58:18Z–02:58:37Z (manual page); 2026-10-26T02:59:37Z and 02:59:44Z (Apple pages); 2026-10-26T03:08:45Z–03:09:45Z (spike)
**Counter-evidence:** which mach service or right the inside read lacked was not determined (a pre-check that also allowed `com.apple.SecurityServer` was still unreadable), so the profile property to assert is "the keychain is unreadable", tested by a probe, not a named rule; the login keychain and the data protection keychain were not probed.
**Implication for the spec:** the macOS keychain is admissible as custody for the KEK (it protects at rest under the login password and keeps the KEK out of the keystore file) but it is not escrow-free (it is a backed-up file) and not a boundary against same-user processes (any `security` invocation reads it); the sandbox probe must test keychain unreachability (REQ-SEC-438, REQ-SEC-446); keychain writes go through `security -i` on stdin, never argv (REQ-SEC-437).
**Outline delta:** EXTENDS OL-008 (keyring custody needs a sandbox-side probe).

### F14 — Linux and Windows: the Secret Service API mandates no access control and moves secrets over the session bus; Windows credentials and DPAPI blobs are bound to the user's logon, not to an application

**Claim:** the freedesktop Secret Service draft lets client applications store and retrieve secrets from a service in the user's login session, treats lookup attributes as non-secret, and "does not mandate any form of access control"; Windows `CredWrite` associates a credential with the logon session of the current token, and `CryptProtectData` lets typically only a user with the same logon credential decrypt, usually on the same computer, with roaming profiles as an exception and `CRYPTPROTECT_LOCAL_MACHINE` widening it to any user of the machine.
**Status:** VERIFIED
**Evidence class:** specification (draft); official-docs
**Evidence:** `https://specifications.freedesktop.org/secret-service/latest/` (Retrieved 2026-10-26T03:00:02Z; "Secret Service 0.2 DRAFT", publication date shown 2026-10-19); `https://specifications.freedesktop.org/secret-service/latest/ch01.html` and `https://specifications.freedesktop.org/secret-service/latest/ch10.html` (Retrieved 2026-10-26T03:00:13Z): service in the login session, attributes not secret, no mandated access control; `https://learn.microsoft.com/en-us/windows/win32/api/wincred/nf-wincred-credwritew` and `https://learn.microsoft.com/en-us/windows/win32/api/dpapi/nf-dpapi-cryptprotectdata` (Retrieved 2026-10-26T03:00:28Z).
**Retrieved:** 2026-10-26T03:00:02Z (Secret Service index), 2026-10-26T03:00:13Z (chapters 1 and 10), 2026-10-26T03:00:28Z (both Microsoft pages); single-point fetch stamps
**Counter-evidence:** desktop implementations (GNOME Keyring, KWallet) may add per-application prompts; none was read. A sandboxed child that runs as a separate account (srt's Windows helper, S1 F1) cannot use the user's DPAPI or credential set at all, which is the strongest of the three platforms' sandbox-side properties.
**Implication for the spec:** a Linux sandbox profile must never expose the session bus (path socket or abstract socket) to a workload; DPAPI and the credential set are C1 custody providers through the Windows helper (Q-42), with the separate-account sandbox as the boundary (REQ-SEC-438, REQ-SEC-439).
**Outline delta:** EXTENDS OL-008.

### F15 — SQLite overwrites deleted content only when `secure_delete` is on (off by default), leaves traces in FTS shadow tables, and in WAL mode keeps changes in a separate file until checkpoint

**Claim:** "When secure_delete is on, SQLite overwrites deleted content with zeros"; the default is normally off; "fast" leaves forensic traces on freelist pages; FTS shadow tables may keep traces; in WAL mode "the original content is preserved in the database file and the changes are appended into a separate WAL file" until checkpointing moves them back.
**Status:** VERIFIED
**Evidence class:** official-docs
**Evidence:** `https://www.sqlite.org/pragma.html#pragma_secure_delete` (Retrieved 2026-10-26T03:00:35Z); `https://www.sqlite.org/wal.html` (Retrieved 2026-10-26T03:00:43Z), sections 2 and 2.1.
**Retrieved:** 2026-10-26T03:00:35Z (pragma page), 2026-10-26T03:00:43Z (WAL page); single-point fetch stamps
**Counter-evidence:** none on SQLite; zeroing a page in a file says nothing about physical storage (copy-on-write file systems, SSD wear levelling, snapshots and backups keep older blocks), which NIST's "all copies" condition (R2 F13, SP 800-88r2 §3.2.3) does not excuse.
**Implication for the spec:** the keystore file opens with `secure_delete=ON`, no FTS, and truncating checkpoints after a destroy; and because no file operation can prove physical erasure, erasure also rotates the KEK (F16; REQ-SEC-430, REQ-SEC-431).
**Outline delta:** EXTENDS OL-125 (zeroization in practice).

### F16 — Derivation: crypto-erasure survives copies of the keystore file only if destroying a scope key also retires the key-encryption key that wrapped it, so the design ratchets the KEK on every erasure and forbids escrow of the KEK

**Claim:** if scope keys are wrapped under a KEK and an erasure deletes only the wrapped scope key, any earlier copy of the keystore file (a backup, a snapshot, an unzeroed block) plus the still-living KEK recovers the scope key; if instead every erasure re-wraps all live scope keys under a fresh KEK and destroys the old one, then every copy made before the erasure needs a KEK that no longer exists anywhere, provided the KEK was never itself copied; so the keystore file may be backed up freely, and what must not be backed up or synchronized is the KEK.
**Status:** VERIFIED (as a derivation over R2 F13, F15 and F13)
**Evidence class:** derivation
**Evidence:** (1) NIST SP 800-88r2 §3.2.2–§3.2.3 as quoted in R2 F13: crypto-erase sanitizes the keys; it "should not be trusted on ISM that have been backed up or escrowed unless … the keys were stored and managed"; "all copies of the target cryptographic keys must be able to be sanitized". (2) The wrapped scope key is a copy of the scope key in usable form for anyone holding the KEK. (3) After rotation the old KEK's only instance is destroyed (zeroized in memory; deleted from the keychain or KEK file); copies of the keystore file contain only ciphertext under it. (4) Re-wrapping costs one AES key-wrap per live scope (microseconds each), so a keystore with 10⁴ conversations rotates in well under a second; erasures can be batched per maintenance window when that matters. (5) The KEK's custody must therefore exclude backup and synchronization: a 0600 file excluded from backups, or a keychain item that is not synchronized; F13 shows the macOS file-based keychain is itself a backed-up file, so on macOS the KEK file outside the keychain plus backup exclusion is the stronger default, and the keychain is the at-rest protection choice when the operator accepts that its backups are escrow.
**Retrieved:** derivation written 2026-10-26T03:13:48Z–03:17:54Z
**Counter-evidence:** a principal who wants restorable backups across devices needs escrow (a recovery key), which by NIST's caveat makes erasure untrusted until the escrowed copies are rotated; the design therefore records escrow as an explicit opt-in and records erasures as `pending` until escrowed epochs expire (§5.4). An attacker who copied the KEK while it was live (same-user process, memory dump) defeats any scheme; that is outside the local single-user boundary (S3 F18, U4 §6.6).
**Implication for the spec:** §5.3–§5.4; REQ-SEC-429 to REQ-SEC-433.
**Outline delta:** EXTENDS OL-125 and R2 §4.4 (the backup treatment R2 left to S4).

### F17 — Derivation: only a separate custody process keeps secrets and key-encryption keys out of reach of admitted in-process code; the run's own scope data key adds nothing to what that code already sees

**Claim:** code admitted into the orchestrator's process can read anything in that process's memory; the run's plaintext content passes through that process anyway (prompts, tool results, model responses), and the current conversation's data key decrypts only content of the same conversation, which the run's history projection loads into context; long-lived provider secrets, OAuth tokens, other scopes' keys, the KEK and the token masters would add new reach; so they live only in the broker process, and moving the content encryptor itself into a separate writer process buys protection only for other scopes, which the custody split already gives.
**Status:** VERIFIED (as a derivation over R2 §3.9, §4.4–§4.5, S3 F15, F18 and K4 §3.15)
**Evidence class:** derivation
**Evidence:** R2 §4.5 (content decrypted only in the reading process; keys never in the ledger store, events, exports or logs); R2 §4.4 (scope keys in a keystore outside every sandbox profile); S3 F15 counter-evidence (in-process code is trusted by construction); K4 §3.15 (credentials reach adapters only as a handle at dispatch). The argument is the claim's own chain.
**Retrieved:** derivation written 2026-10-26T03:13:48Z–03:17:54Z
**Counter-evidence:** semi-trusted code admitted in-process at C1 (S6's question) could still exfiltrate the current run's plaintext over the orchestrator's own network, which is not sandboxed; the remedy is a `component-host` placement for such code (K7 §4.4), not an out-of-process encryptor. The orchestrator also holds route tokens and placeholders, which are run-scoped and revoked at run end.
**Implication for the spec:** answers the relayed supply-chain question (a): no separate writer process at C0; revisit only if S6 admits semi-trusted in-process code (§8.8; REQ-SEC-402, REQ-SEC-434).
**Outline delta:** EXTENDS OL-125 and OL-031.

### F18 — Environments: the audited sandboxes either inherit the parent environment, scrub it with a name-pattern denylist, or read credentials from the working directory's `.env`; only an allowlist with recorded names is safe by default

**Claim:** srt passes the parent environment to sandboxed children on macOS and Linux except for configured credentials (a fresh environment only on Windows); Kilo passes the launch environment minus a configured deny-list, so inherited provider keys reach sandboxed commands; DeepSeek Harness scrubs names matching `/KEY|PASSWORD|SECRET|TOKEN/i` and falls back to the invocation directory's `.env` for credentials; Claude Code's sandbox inherits environment variables "including any secrets".
**Status:** VERIFIED (by the cited findings)
**Evidence class:** inspected-code (via notes); official-docs (via S1)
**Evidence:** S1 F5 (srt inheritance), S1 F12 counter-evidence (Kilo deny-list), S1 F16 (Claude Code "including any secrets"), P2 F9 and FND-P2-013 (DSH denylist and cwd `.env` fallback).
**Retrieved:** 2026-10-26T02:49:56Z–02:55:46Z (accepted-note anchors)
**Counter-evidence:** an allowlist can break tools that need variables nobody anticipated; the cost is a typed, recorded refusal or an explicit addition, not a silent leak.
**Implication for the spec:** REQ-SEC-408, REQ-SEC-409 (allowlist; no workspace credential files; refuse a spawn whose environment still carries a recognized secret).
**Outline delta:** CONFIRMS S1 REQ-SEC-108 and P2 REQ-POS-211.

### F19 — Delegated, narrowly scoped, short-lived user credentials exist in a retrieval MCP server today, and the run must present the principal's credential, not a platform key

**Claim:** Onyx's MCP server recommends a `read:search`-scoped token, supports OAuth with PKCE S256 and exact redirect matching, grants only `read:search` with the user's document permissions, and issues 15-minute access tokens with 30-day refresh grants and reuse detection (documentation at the pin).
**Status:** PARTIALLY VERIFIED (by P10 F27; documentation only, server code not read)
**Evidence class:** official-docs (via P10)
**Evidence:** P10 F27 and FND-P10-011.
**Retrieved:** 2026-10-26T02:49:56Z–02:55:46Z (accepted-note anchor)
**Counter-evidence:** P10 did not read the token handling code; enforcement is Onyx's documented claim.
**Implication for the spec:** OAuth token sets are keyed by principal as well as issuer and resource, the granted scope (never the token) is recorded on the ledger, and a run can use only its own principal's token set (REQ-SEC-427).
**Outline delta:** CONFIRMS P10 REQ-POS-1209.

### F20 — Derivation: a gateway is one more route whose credential is the gateway's own key; Heniochos never holds or forwards the gateway's upstream keys, and gateway virtual keys are scoped, revocable credentials of the `service-token` class

**Claim:** K4 treats gateways as endpoints (`class: 'gateway'`) whose base URL is egress-checked and whose upstream provider keys "never pass through Heniochos" (K4 §3.15, §5 rule 5); for custody this means the gateway credential (a LiteLLM or agentgateway virtual key, an OpenRouter key) is a secret like any provider key, bound by `secret.use` to the gateway's origin and injected by the broker on the gateway route; the gateway's retries, fallbacks and routed upstream are model-plane facts (K4 REQ-KRN-321) and do not change custody.
**Status:** VERIFIED (as a derivation over K4 F14, §3.15, §5)
**Evidence class:** derivation
**Evidence:** K4 §3.15, §5 rules 1–5, F14 (virtual keys, budgets and spend tracking documented for LiteLLM and agentgateway; no gateway run).
**Retrieved:** 2026-10-26T02:49:56Z–02:55:46Z (accepted-note anchors)
**Counter-evidence:** a self-hosted gateway on the same machine holds the upstream keys in its own process and configuration, outside Heniochos's custody; that is the operator's choice and is recorded as `custody: 'external-gateway'`. Whether each gateway's virtual keys can be scoped per run (short-lived) is unverified (OBS-K4-007, sharpened in §10).
**Implication for the spec:** §7; REQ-SEC-444.
**Outline delta:** EXTENDS K4 §5 (gateway credential custody).

### F21 — Derivation: the per-run root key for `grant-token@1`, U4's server secret and every other MAC root are purpose-tagged masters in the keystore from which per-run keys are derived; none is escrowed, and rotating a master revokes everything derived from it

**Claim:** S3 makes `grant-token@1` a macaroon-style chained MAC under a per-run root key held in S4's keystore, never the source of truth (the ledger is), re-derivable after a restart; U4 makes session tokens HMACs keyed from a 256-bit server secret, rotated to revoke, and stores device tokens as SHA-256 digests; both needs are met by purpose-tagged masters (`grant-token`, `server-session`) held wrapped under the KEK, from which keys are derived with HKDF (per run for grant tokens, per generation for sessions), which survive a restart without storing per-run keys, and which are never escrowed because losing one costs only a re-issue (tokens re-derive from the ledger; users log in again).
**Status:** VERIFIED (as a derivation over S3 F8, §5.7, §5.9 and U4 §6.2–§6.3)
**Evidence class:** derivation
**Evidence:** S3 F8 (chained MAC, root key in S4's keystore, ledger as truth), S3 §5.7 and §5.9 (re-derive on token loss; replayed tokens refused once used); U4 §6.2 (server secret generated at first start, 0600 beside the keystore; HMAC session tokens; rotation revokes; device tokens stored as digests) and §6.3 (device token rotation cannot widen scopes).
**Retrieved:** 2026-10-26T02:49:56Z–02:55:46Z (accepted-note anchors); derivation written 2026-10-26T03:13:48Z–03:17:54Z
**Counter-evidence:** deriving all runs' keys from one master means a leaked master forges tokens for any run until rotation; per-run random keys stored wrapped avoid that at the cost of keystore growth. The verification also checks the ledger's derivation record (S3 §5.7), so a forged token for a derivation that does not exist is still refused.
**Implication for the spec:** §5.5; REQ-SEC-435, REQ-SEC-436.
**Outline delta:** EXTENDS S3 F8 and U4 §6.2 (custody of their roots).

### F22 — Derivation: native helpers keep the exec-boundary contract when they also carry egress, provided the egress endpoint they expose to the workload is a descriptor or socket the helper receives, never a configuration the workload can change

**Claim:** L1's helper contract (argv plus an inherited policy descriptor; self-restrict, then `execve`; reserved exit status with a typed reason; versioned protocol; digest not overridable) covers the Linux egress hop if the helper binds the broker's Unix socket into the workload's network namespace from a descriptor it inherits and refuses to start when the socket is absent; the egress broker itself stays a long-lived Node process, because L1 reserves native code for what TypeScript cannot do and the broker's work (HTTP parsing, matching, injection, records) is ordinary `node:http` work.
**Status:** VERIFIED (as a derivation over L1 F19, S1 F3, F21, F25 and the spike)
**Evidence class:** derivation
**Evidence:** L1 F19 ("long-lived native components (the egress proxy) are separate sidecars over a socket with a versioned protocol"); S1 F3 (Linux: no network namespace, proxies reached through bind-mounted Unix sockets relayed by `socat`); S1 F25 (Node cannot apply restrictions to a child); the spike's broker is about 180 lines of `node:http` (sheet §5).
**Retrieved:** 2026-10-26T02:49:56Z–02:55:46Z (accepted-note anchors); derivation written 2026-10-26T03:13:48Z–03:17:54Z
**Counter-evidence:** L1 allowed the egress proxy to be a native sidecar; a Rust broker would remove the Node runtime from the custody process (smaller attack surface, no JIT) at the cost of a second language for policy matching. This note proposes Node for C0 and leaves a native broker as an X3 ADR option.
**Implication for the spec:** REQ-SEC-419; FND-L1-019's S4 part (§9).
**Outline delta:** CONFIRMS OL-124.

## 3. Part S4-A — the secret broker (`secrets`): credential mediation

### 3.1 Responsibility and boundary

- **Owns.**
  - The closed set of secret classes, how secrets enter Heniochos (sources) and where they live while a run uses them (the broker process).
  - Placeholders and route tokens: minting, scoping, revocation.
  - Credential bindings: the compiled form of S3's `secret.use{name, destination}` grant (S3 §3.3 row 11), and injection on the bound route only.
  - Reflection scrubbing of responses, and the output scan for the one weaker exposure mode.
  - The OAuth 2.1 client role for MCP HTTP servers and delegated user credentials.
  - The egress-broker contract for hosted participants (H1 open question 3) and `CredentialHandle` for native model calls (K4 open question 7).
  - Secret-use records on the ledger (names, never values).
- **Does not own.** Who may use a secret (S3 grants `secret.use`; the floor forbids it without a destination binding, S3 REQ-SEC-211); destination matching and connection handling (S4-B, §4); key-encryption keys and the keystore file (S4-C, §5); budget numbers and the estimator (T3, K1 guard, K4 `estimate`); identity and recovery (L6); extension admission (S6).
- **Placement.** The broker is a component of the `egress` part's sidecar process (the "broker process"). It reads secrets from the `keystore` part (§5) or an OS custody provider inside that process. The orchestrator talks to it over a control channel (an IPC channel to a forked child at C0; a Unix socket in a 0700 directory when the orchestrator is a server) and never receives a secret value back.
- **Boundary rule.** No API of the broker returns a secret value to its caller. The only ways a value leaves the broker are (1) into the bound header slot of an upstream request over verified TLS (or a declared loopback local endpoint), and (2) for the named weaker mode `exposure: 'process-env'` only, into the environment of one sandboxed placement (§3.6.4).

### 3.2 Alternatives considered

| Option | Precedent | Verdict |
|---|---|---|
| Pass the parent environment to children | srt on macOS and Linux; Claude Code's sandbox ("including any secrets") (S1 F5, F16) | **Rejected.** Every sandboxed command then holds the keys (F18). |
| Scrub the environment with a name-pattern denylist | DeepSeek Harness `/KEY\|PASSWORD\|SECRET\|TOKEN/i`; Kilo's configured deny-list (P2 F9; S1 F12) | **Rejected.** A denylist misses names it does not anticipate (F18). |
| Read credentials from the working directory's `.env` | DeepSeek Harness fallback (P2 F9) | **Rejected.** The workspace is attacker-writable (S3 §3.6 repository layer). |
| Inject in the orchestrator's process at dispatch (`CredentialHandle` that resolves to bytes) | K4 §3.3 `CallOptions.credentials`, REQ-KRN-316 as written | **Kept only as the named `direct` mode** for standalone adopters of the model part without a broker (§3.8); not the composition default, because admitted in-process code could read the bytes (F17). |
| Substitute a sentinel wherever it appears (all headers, bodies) | srt (F3) | **Rejected** for bodies and free headers (F4); per-credential destination gating **adopted** (F3). |
| Dummy values bound to destinations with path prefixes, injected through interception | Codex credential broker (F5) | **Adopted** for the binding shape; HTTPS interception (TLS termination) is the `inspect` mode at C1 (§4.3). |
| Request transformations configured on a hosted sandbox platform | AI SDK `HarnessV1RequestTransformation`, Vercel backend (F6, F7) | **Shape adopted** (host, path, method, query and header match; placeholder inside); a platform service is one possible backend at S2's tier, never a silent no-op (F7). |
| A vault or cloud KMS as the only store | operator KMS on the server tier (R2 §4.4) | **Deferred to C1** as a custody provider; C0 is local-first (Q-5). |
| Export secrets to hosted participants | Letta Code (P9 F21) | **Rejected** (F6). |
| **Chosen:** a separate broker process holds secrets; consumers get placeholders and routes; injection only into one bound header slot per route over verified TLS; the broker is the OAuth client; responses are scrubbed | F3–F9, F12, F17 | **Adopted.** |

### 3.3 Secret classes, sources and custody

| Class | Examples | Custody at rest | Who uses the value | Lifetime and scope | Tier |
|---|---|---|---|---|---|
| `provider-key` | model provider API keys; a gateway's virtual key (§7) | keystore (wrapped under the KEK, §5) or an OS custody provider reference | the broker only, on routes whose binding names it | long-lived; operator or user scope | C0 |
| `service-token` | code-host personal access tokens, registry tokens, static bearer keys of MCP HTTP servers | as `provider-key` | the broker only | long-lived; bound to one origin (and path prefix) | C0 (routes), C1 (`inspect` destinations) |
| `oauth-token-set` | MCP OAuth access and refresh tokens, client registrations, delegated user credentials (F19) | keystore, keyed by `(principal, issuer, client id, canonical resource)` | the broker only | access token short-lived; refresh token rotated (F8) | C1 (with S7's OAuth hand-off) |
| `run-capability` | route tokens, placeholders, `grant-token@1` tokens (S3 §5.7) | memory only (orchestrator and broker); placeholders and route tokens may appear in a sandboxed placement's environment | the placement that received it | one run, one placement; revoked when the placement ends or the run closes | C0 (routes), C1 (grant tokens) |
| `key-material` | KEK, scope data and MAC keys, token masters, the server secret (§5) | keystore and KEK custody (§5) | keystore process; the orchestrator holds only the current scope's data key | per §5 | C0 |
| `principal-credential` | U4 device tokens, passwords | U4 stores device tokens only as SHA-256 digests (U4 §6.2); passwords and recovery are L6's | the server's authentication path | per L6 | C1 |

**Sources (how a secret enters).**
1. `heniochos secrets set <name>` reads the value from a terminal prompt or stdin, never from argv, and writes it to the keystore (§5). This is the default for users.
2. An OS custody reference (`keychain:<service>/<account>` on macOS through `/usr/bin/security` at a fixed path, read inside the broker process; Secret Service and Windows providers at C1, §5.6).
3. **Environment import at broker start** (developer convenience): the operator names variables (`HENIOCHOS_IMPORT_SECRETS=ANTHROPIC_API_KEY,…`); the broker reads them once, the orchestrator deletes them from its own `process.env` before it spawns anything, and the run header records `custody: 'env-import'` as a lower-assurance source.
4. The broker's OAuth client (§3.6).

**Never a source:** workspace files (`.env`, `.npmrc` with tokens, `.git-credentials`), definitions, policy documents (they name secrets, never carry values; K7 §5.4 data-only), repository configuration, model output, tool output, MCP server metadata.

**Names.** A `SecretName` is a closed identifier (`[a-z0-9][a-z0-9-]{0,62}` with an optional `/`-separated namespace). It is structural, appears in grants, routes, events and definitions, and reveals nothing about the value.

### 3.4 Placeholders and the injection rules

**Placeholder convention.** A placeholder is `heniochos-ph-` followed by 26 base32 characters (130 random bits), minted per `(run, placement, secret)`. It deliberately matches no provider's key syntax, so the capture-time redactor (R2 REQ-RUN-226) and the secrets sweep classify it as a placeholder, not a credential. H1 found Claude Code 2.1.301 and `claude-agent-acp` accepted placeholders that match no key pattern (F6). Where a client validates key syntax, the adapter declares a **shaped placeholder** in its fidelity record (srt's JWT-shaped fakes are the precedent, F3): it keeps the syntax, embeds at least 128 random bits and the marker wherever the syntax allows, and must not match any real-credential pattern the redactor knows. A placeholder is a `run-capability`: useless without the broker and the placement's route token, and void once the placement is revoked.

**Injection rules** (applied by the broker to every request on a route; measured in the spike, F12):
1. **Strip.** Remove every credential-bearing header the client sent (`authorization`, `proxy-authorization`, `x-api-key`, `api-key`, `cookie`, plus any header a route preset declares as credential-bearing) before anything else, as srt-proxy does (F1).
2. **Inject only into the bound slot.** If the route has a binding and the client presented this placement's placeholder in the binding's slot, set the slot to the real value (with the declared scheme, for example `Bearer`). Nothing else is substituted anywhere.
3. **Refuse a misplaced placeholder.** A placement placeholder found in the body, the query, the path, another header, or on a route whose binding names a different secret or none, refuses the request with `placeholder_misplaced` and forwards nothing (F4).
4. **Refuse a foreign credential.** A value in the slot that is not the placement's placeholder refuses with `credential_slot_mismatch`: a workload that holds a credential of its own is a defect to surface, not to forward (F5's `Error` mode).
5. **Scrub the response.** Replace every occurrence of the injected value in response headers and body with `[heniochos:scrubbed]` before the client sees it, streaming with a hold-back of `length − 1` bytes across chunk boundaries so streamed model responses keep flowing, and record the count (F4).
6. **Verified TLS upstream.** Inject only when the broker's upstream connection is TLS with certificate and server-name verification against the binding's host, or a declared loopback local endpoint (§3.8); otherwise refuse `plaintext_injection_refused` (srt-proxy refuses header sets on plain HTTP by default, F1).
7. **Never in a tunnel.** In `tunnel` mode the broker cannot see requests, so it cannot inject; a binding whose destination is reachable only through a tunnel is `unenforceable_bound` at admission (S3 REQ-SEC-216) and refused.
8. **Per-secret, per-destination.** A binding is `(secret, origin, port, path prefix, methods, slot)`; a placeholder for secret A presented on secret B's route is rule 3, so one credential cannot be laundered through another's destination (F3).

### 3.5 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// contracts — types only; no type here can hold a secret value
type SecretName = string & { readonly __brand: 'SecretName' }          // closed identifier (§3.3)
type SecretClass = 'provider-key' | 'service-token' | 'oauth-token-set' | 'run-capability'
interface SecretRef { name: SecretName; class: SecretClass }           // what definitions, policies and grants carry
type HeaderSlot = { header: 'authorization' | 'x-api-key' | 'api-key' | `x-${string}`; scheme?: 'bearer' | 'basic' | 'raw' }
interface CredentialBinding {                                          // compiled from secret.use{name, destination} (S3 §3.3 row 11)
  id: BindingId; grant: GrantId; secret: SecretName
  destination: { origin: `https://${string}` | `http://127.0.0.1:${number}`; pathPrefix: string; methods: HttpMethod[] }
  slot: HeaderSlot
  exposure: 'route' | 'process-env'                                    // 'process-env' is the named weaker mode (§3.6.4)
}
interface PlacementCredentials {                                       // handed to whoever launches the placement; run-capabilities only
  placement: PlacementId; run: RunId; origin?: EffectOrdinal
  routeToken: RunCapability                                            // authenticates the placement to the broker (407 otherwise)
  routes: Record<RouteId, { baseUrl: string; placeholderHeaders: Record<string, RunCapability> }>
  env: Record<string, string>                                          // proxy URLs and placeholders only; names recorded
  expiresAt: Instant
}
type CredentialHandle =                                                // K4 CallOptions.credentials (answers K4 open question 7)
  | { kind: 'brokered'; route: RouteId; baseUrl: string; headers: Record<string, RunCapability> }   // composition default
  | { kind: 'direct'; source: SecretSource; mode: 'standalone' }       // named weaker mode, recorded on every call (§3.8)

// <scope>/egress — the broker side (runs in the broker process)
interface SecretBroker {
  bind(run: RunId, b: { bindings: CredentialBinding[]; policy: EgressPolicyRef }): Promise<BindReceipt | Refusal>
       // resolves every bound secret now: a missing or locked secret refuses admission ('secret_unavailable' | 'custody_locked')
  mintPlacement(run: RunId, req: PlacementRequest): Promise<PlacementCredentials | Refusal>
  revokePlacement(run: RunId, placement: PlacementId, cause: 'settled' | 'run-closed' | 'revoked'): Promise<void>
  fingerprint(run: RunId): FingerprintKey                              // per-run HMAC key: lets the spawner test env values for
                                                                       // equality with bound secrets without holding them (§3.4 rule 4; REQ-SEC-409)
  oauth: McpOAuthClient                                                // §3.6
  scan(run: RunId, placement: PlacementId, chunk: Uint8Array): Promise<{ text: Uint8Array; scrubbed: number }>
                                                                       // only for 'process-env' placements (§3.6.4)
  closeRun(run: RunId): Promise<void>                                  // revokes everything; zeroizes per-run buffers
}
interface SecretSource { kind: CustodyKind; resolve(name: SecretName): Promise<SecretBuffer | Refusal> }   // broker-internal
type SecretBuffer = never                                              // not representable outside the broker; Buffers only, zeroized on close

// standalone entry point
declare function startEgressBroker(cfg: {
  keystore: KeystoreRef | SecretSource[]; policy: EgressPolicy | EgressPolicyRef
  sink?: EventSink; decide?: DecisionPoint; guard?: BudgetLeaseSource; listen?: 'loopback' | { unixSocket: string }
}): Promise<EgressBrokerHandle | Refusal>                             // spawns the broker as a child process; never in-process (REQ-SEC-418)
```

**Standalone-adoption story (Q-20).** A team that adopts only `@scope/egress` (no kernel, no ledger, no `authority`):

```ts
const broker = await startEgressBroker({ keystore: fileKeystore('~/.myapp/keys'), policy: await loadEgressPolicy('./egress.yaml'),
                                          sink: jsonlSink('./egress-audit.jsonl') })        // decide absent ⇒ compiled table only, misses deny
const p = await broker.mintPlacement('run-1', { placement: 'agent', routes: ['anthropic'] })
spawnUnderAnySandbox('my-agent', { env: { PATH: '/usr/bin:/bin', ...p.env }, networkOnly: broker.endpoint })
```

- **What it gets.** The agent process holds a placeholder and a base URL; the real key stays in the broker; every request is decided deny-by-default against the policy file, method- and path-checked, scrubbed and recorded in the sink. A hand-rolled loop can point its own model client at `p.routes.anthropic.baseUrl`.
- **What it loses without other parts.** No `DecisionPoint`, so misses deny and `ask` never resolves (it behaves as deny); no budget guard, so the pre-call gate has no lease source and is off unless `guard` is passed; no sandbox, so nothing stops the agent from opening a direct socket unless the adopter's own sandbox admits only `broker.endpoint` (the broker's conformance probe reports `enforcement: 'none'` for the network dimension in that case).
- **Conformance.** The kit runs exactly this loop with the spike's probe set (§3.15 AC-S4-1 to AC-S4-6, and §4.13).

### 3.6 MCP OAuth 2.1, delegated user credentials and stdio servers

#### 3.6.1 The broker as the MCP OAuth client (F8, F9)

For a configured Streamable HTTP server (K3 §7.9 `transport: { kind: 'http'; url; auth?: { credential; issuer? } }`):
1. **Discovery.** On a 401 carrying `resource_metadata`, or by the well-known URIs, the broker fetches the protected-resource metadata and selects an authorization server from `authorization_servers`. It fetches that server's metadata and **refuses** it unless its `issuer` equals the issuer the URL was built from, and unless `code_challenge_methods_supported` is present and includes `S256` (F8).
2. **Issuer pinning.** The first authorization records `(server canonical URI, issuer)` on the ledger (`secrets.oauth.authorized`). For an admitted server (S6, C1) the admission record carries the expected issuer. A later protected-resource document that lists a different issuer is refused (`issuer_changed`) and needs a principal's re-authorization and, for an admitted server, re-admission. Client credentials are keyed by issuer and re-registered when it changes (F8, changes 7–9).
3. **Authorization.** PKCE `S256`; `state`; the RFC 8707 `resource` parameter set to the server's canonical URI on both the authorization and token requests; scopes from the 401 challenge, else `scopes_supported`. The browser hand-off is a `principal.ask` through S7's channel (K3 §7.11). An unattended run cannot authorize and refuses with `oauth_requires_principal`.
4. **Response validation.** Before redeeming the code, the broker applies the RFC 9207 table: a present `iss` is compared with the recorded issuer by simple string comparison, with no normalization; with `authorization_response_iss_parameter_supported: true`, an absent `iss` is rejected (F8).
5. **Token custody and use.** Access and refresh tokens go to the keystore under `oauth-token-set`, keyed by `(principal, issuer, client id, canonical resource)`. The MCP client in the orchestrator receives a `brokered` route to the server's canonical origin with a placeholder in `authorization`. The broker injects `Authorization: Bearer <token>` only on that route and never in a query string. It refreshes before expiry, rotating refresh tokens as the server requires. On `insufficient_scope` it raises a step-up `principal.ask` with the union of previous and challenged scopes, bounded to 3 attempts per operation (F8).
6. **What the ledger sees.** Issuer, canonical resource, granted scope strings, expiry, principal and the binding id. Never a token, code, verifier or client secret.

#### 3.6.2 TLS server-name and issuer checks for admitted HTTP MCP servers (relayed supply-chain question b)

- **TLS.** The broker's upstream connection to an MCP server verifies the certificate chain against the system trust store and the server name against the configured host. There is no `rejectUnauthorized: false`, no IP-literal server unless configured as such, and, at C1, an optional SPKI pin from the S6 admission record. A certificate or name failure is `tls_verification_failed`, recorded, with no retry over plaintext.
- **Origins.** Injection happens only on the exact canonical origin. The broker does not follow redirects on MCP routes: a 3xx goes back to the client, and a follow-up to another origin arrives as a new request with no binding, so it carries no token.
- **Issuers.** As in §3.6.1 steps 1, 2 and 4. The protected-resource metadata, the authorization-server metadata and the token endpoint are broker-only destinations: they never appear in a sandboxed placement's policy.

#### 3.6.3 Delegated user credentials (F19)

Retrieval and SaaS servers that apply the user's own permissions (Onyx's `read:search` pattern) are authorized under the **run's principal**. A run can use only token sets whose `principal` equals its own (S3 F18: principal actions are not run capabilities, and a run never holds another principal's credential). Each use records the binding id and the scope set, so "which delegated scopes did this run exercise" is a ledger query (P10 REQ-POS-1209).

#### 3.6.4 MCP stdio servers and other tools that need a credential in their environment

The MCP specification tells stdio servers to take credentials from the environment (F8). Many stdio servers and CLIs then call a remote API directly with that value.
- **Preferred (C0).** If the tool honours a base-URL or proxy setting for its API (for example an `*_API_URL` or `*_BASE_URL` variable), it gets a placeholder and a broker route. This is ordinary injection.
- **C1 (`inspect`).** If it does not, the destination can be served in `inspect` mode: TLS terminated by a per-run CA that the placement trusts through its CA variables. The placeholder then works on an ordinary HTTPS URL.
- **Otherwise: the named weaker mode `exposure: 'process-env'`.** The real value is placed in that one sandboxed placement's environment.
  - It needs a `secret.use` grant with `exposure: 'process-env'`, of approval class `principal`. An automated reviewer cannot answer it, and unattended runs refuse it (S3 §4.7).
  - The placement's egress is limited to the binding's destination in `tunnel` mode, so the process can send the value only to where it belongs.
  - Every output of that placement (stdout and stderr for an MCP stdio server, its tool results) passes `SecretBroker.scan` before it reaches the orchestrator's capture path or the model. The scan scrubs the value and records `secrets.reflection.scrubbed`.
  - The run records `secrets.exposure.granted` (name, placement, grant, never the value).

  This is the one path by which a raw long-lived secret reaches a child process. It never reaches model context or the ledger, because the scan runs before capture (§6 row 19).

### 3.7 The egress-broker contract for hosted participants (answers H1 open question 3)

| Element | Contract |
|---|---|
| Launch envelope (credential part) | Isolated HOME and participant configuration directory per run; environment allowlist; the placeholder in the provider's variable (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, …); the provider base URL set to the broker route (`ANTHROPIC_BASE_URL`, a `CODEX_HOME` custom provider, …); known ambient credential locations as forbids, with absence by construction the target (S3 REQ-SEC-232; H1 REQ-HST-112, REQ-HST-113). The broker's own log is the source of `credentialSource: 'egress-injected'` on the run. |
| Ambient-credential list | `heniochos/ambient-credentials@1`: a data document of known per-participant token and config paths (H1's measured entries: Claude Code's `~/.claude/remote/.oauth_token` and `.session_ingress_token`, parent `.claude/` trees and enclosing repositories; Codex's `auth.json` under `CODEX_HOME`). It is compiled into the `hosted-participant` profile's read forbids and into the probe. H1 and H3 add entries; each has a source and a stamp. |
| Per-provider route presets | `heniochos/egress-preset/anthropic-messages@1`: origin `https://api.anthropic.com`; `POST /v1/messages`, `POST /v1/messages/count_tokens`, `GET /v1/models`; query keys `beta` only (H1 sheet §6.4 saw `?beta=true`); slot `x-api-key`. `heniochos/egress-preset/openai-responses@1`: origin `https://api.openai.com`; `POST /v1/responses`, `GET /v1/models`; slot `authorization` (bearer). Other paths are `path_not_allowed`. Each preset is a versioned data document with a digest recorded in `egress.policy.loaded`. |
| Pre-call estimate | On each metered request the broker parses the body with the dialect adapter's `estimate()` (K4 REQ-KRN-308): input tokens with method and error bound, plus the declared `max_tokens` (or the model's output cap from the capability record when the request omits it), priced at the highest reachable tier. |
| Pre-call gate | Lease-based (F10). The orchestrator's execution guard (K1 §5.3) grants the broker a **cost lease** (USD and calls) per participant, sized by default to the smaller of 10 % of the remaining budget and 5 estimated calls. Each call reserves its estimate against the lease, and the actual usage settles it. The broker requests a renewal at low water, in the background. When the lease cannot cover the estimate and no renewal arrives within 2 s, the call is refused. Overshoot is therefore bounded by one lease, which is recorded (`budget.lease.granted`, `budget.lease.settled`; the T3 vocabulary). |
| Provider-shaped refusal | Anthropic dialect: HTTP 403 `{"type":"error","error":{"type":"permission_error","message":"heniochos: <reason>"}}`. OpenAI dialect: HTTP 403 `{"error":{"type":"permission_error","code":"heniochos_<reason>","message":"…"}}`. Both carry the header `heniochos-refusal: <reason>`, where reason is `budget_exhausted`, `budget_unavailable`, `path_not_allowed` and so on. The status is 403 because the refusal is a host authorization decision; whether each participant treats it as final is OBS-H1-005's measurement. |
| Retry-loop guard | The broker counts refusals per participant and turn. On the third refusal of the same reason within one turn, it asks the host to interrupt the turn (H1 §4.5 path 2) and records `egress.participant.refusal_loop`. |
| Partial-call accounting | The broker parses usage from the response stream as it passes (for example `message_start` input usage and `message_delta` output usage in the Anthropic dialect). An aborted or cut call is recorded as `partial` with the known fields, and unknown fields are charged at the reservation, never 0 (H1 REQ-HST-131; K4 REQ-KRN-309). |
| Usage channel | One `UsageRecord{channel: 'egress', provenance: 'measured', accumulation: 'per-call'}` per call, in `model.call.*` events produced by `egress` (H1 §3.5 family 4 row). When the egress and participant channels disagree, the egress record governs budgets (H1 REQ-HST-130). |
| What the participant sees | A placeholder, a base URL and provider-shaped errors. Never the key, never a Heniochos-internal reason beyond the `heniochos-refusal` token. |

### 3.8 Native model calls and `CredentialHandle` (answers K4 open question 7)

- **Composition default: `brokered`.** The kernel's own model calls and tool-made calls use a `brokered` handle. The model part's injected `fetch` targets the broker route (K4 `CallOptions.fetch`), the request carries the placeholder in the dialect's slot, and the broker injects the key. The orchestrator therefore holds no provider key (F17). The cost is one loopback hop, 0.4–3.6 ms median in the spike against 0.45–7.0 s time to first text (F11). REQ-KRN-316 holds unchanged: the adapter still receives only a handle at dispatch.
- **Standalone: `direct`.** An application that adopts only the `model` part can pass a `direct` handle whose `SecretSource` resolves bytes at dispatch in its own process. Every call then records `credentialMode: 'direct'` on `model.call.requested`. In the reference-agent and sdk compositions, `direct` is refused unless the operator layer names it (`credentials.direct`, recorded), because those compositions load third-party in-process code.
- **Every `baseUrl` is a destination.** Provider, gateway and local endpoints (K4 `EndpointConfig.class`) compile into route rules. Local runtimes (`local:ollama@127.0.0.1:11434`) are loopback destinations, which the resolved-address rule refuses (F1) unless the endpoint configuration compiles into an explicit `IpLiteral` route at admission (REQ-SEC-441). A local endpoint that needs no credential still goes through the broker, so the call is recorded and metered the same way.
- **Gateways.** §7.

### 3.9 Data model and ledger events

All kinds below are durable, retention class `audit`, owned by `egress` (proposed as a new family to R2's taxonomy through X1, since R2 is accepted; REQ-RUN-115 deviation). Bodies carry names, ids, digests and counts. **No secret value, placeholder, route token, OAuth code, token or verifier ever appears in an event** (measured: 0 placeholders and 0 route tokens in 299 decision records per batch, sheet §6.1).

| Kind | When | Key payload | Commit group | Tier |
|---|---|---|---|---|
| `secrets.bindings.bound` | run admission, after `authority.grants.bound` | binding ids, secret names, destinations (origin, path prefix, methods), slots, exposure, custody kind per secret (`keystore`, `macos-keychain`, `env-import`, …), resolution outcome | header group (with S3's) | C0 |
| `secrets.placement.minted` / `.revoked` | a placement starts / settles / the run closes | placement id, origin effect, secret names, route ids, expiry; revocation cause | with the effect's `dispatched` / `settled` group | C0 |
| `secrets.exposure.granted` | the `process-env` weaker mode is used | placement, secret name, grant id, approval id | before the placement's spawn | C0 |
| `secrets.reflection.scrubbed` | a response or a scanned output contained an injected value | placement, binding id, count, location class (`response-header`, `response-body`, `process-output`) | next group | C0 |
| `secrets.oauth.authorized` / `.refreshed` / `.revoked` / `.refused` | OAuth flow outcomes | principal, issuer, canonical resource, scopes, expiry, refusal reason (`issuer_changed`, `pkce_unsupported`, `iss_mismatch`, …) | own group | C1 |
| `model.call.*` (H1 §3.5 family 4, producer `egress`) | each brokered model call of a hosted participant | provider, model, usage with provenance, cost, latency, status, `partial` | per call | C1 |
| `budget.lease.granted` / `.settled` | the guard leases budget to the broker | participant, lease size (USD, calls), settled usage | own group | C1 |

### 3.10 State transitions (one placement's credentials)

```mermaid
stateDiagram-v2
  [*] --> requested: mintPlacement(run, req)
  requested --> refused: binding unresolved / custody locked / exposure not granted
  requested --> minted: route token + placeholders issued (secrets.placement.minted)
  minted --> active: placement process started under its profile
  active --> active: request on bound route → inject in slot (rules 1–8)
  active --> active: misplaced placeholder / slot mismatch → refuse (recorded)
  active --> scrubbing: response contains injected value
  scrubbing --> active: scrubbed (secrets.reflection.scrubbed)
  active --> revoked: effect settled / run closed / grant revoked / broker restart with run closed
  minted --> revoked: placement never started (deadline)
  revoked --> [*]: tokens void; per-run buffers zeroized
  refused --> [*]
```

### 3.11 Producers and consumers

| Direction | Part · unit | What |
|---|---|---|
| consumes | `authority` · S3 | `secret.use{name, destination, exposure}` grants and the compiled egress policy (S3 §4.8) |
| consumes | `keystore` · S4-C | secret values, OAuth token sets, custody providers |
| consumes | `budget` · K1, T3 | cost leases (`ExecutionGuard`), `estimate()` via K4 |
| consumes | S7 | the OAuth browser hand-off and step-up as `principal.ask` |
| produces | `model` · K4 | `CredentialHandle` (`brokered` routes) |
| produces | `tools` · K3 | MCP HTTP routes with placeholders; stdio and command placements' environments |
| produces | `hosting` · H1 | the credential part of the launch envelope, per-provider routes, per-call usage, the pre-call gate |
| produces | `ledger` · R2 | the kinds in §3.9 |
| produces | `trace` · T1 | span attributes from the records (names and counts only) |

### 3.12 Failure and recovery

- **Secret missing or custody locked at admission.** `bind` resolves every bound secret before the run starts. A failure refuses admission with `refused/enforcement_unavailable`, cause `secret_unavailable` or `custody_locked`, naming the secret (never the value). A locked macOS keychain prompts through the OS once, in interactive runs only.
- **Broker crash.** Sandboxed placements lose all network (the kernel admits only the broker hop) and model calls fail with the typed transport error `egress_unavailable` (K4 class `transport`), so nothing falls back to direct (measured, F12). The orchestrator restarts the broker within a restart budget (default 3 per run) and re-binds from its own copy of the run-capabilities (placeholders and route tokens are not secrets and survive in the orchestrator), so running placements resume without re-minting. Budget exhausted: the run ends `failed/_egress_unavailable` with cause `infrastructure`.
- **Orchestrator crash.** The broker exits when its lifeline (the IPC channel) closes, after zeroizing its per-run buffers. Values held as JavaScript strings cannot be zeroized; the broker therefore holds secrets only in `Buffer`s it fills with zeros on close, and treats any remaining heap copy as residual risk.
- **OAuth refresh failure.** An interactive run gets a re-authorization `principal.ask`. Unattended, the tool call fails with `tool_error/execution_failed`, reason `oauth_reauthorization_required`.
- **Reflection detected.** The response is scrubbed, recorded and delivered. Three reflections on one binding within a run revoke the binding (`authority.grant.revoked{cause:'reflection'}`, proposed basis) because the destination demonstrably echoes credentials.

### 3.13 Authority and security obligations

1. No secret value crosses the broker's API boundary except into a bound header slot over verified TLS (or a declared loopback endpoint), or into one `process-env` placement with output scanning (§3.1 boundary rule).
2. `secret.use` without a destination binding is refused by the floor (S3 REQ-SEC-211); `exposure: 'process-env'` is class `principal`, one-shot by default, never in unattended runs.
3. Secret values are never passed as command-line arguments anywhere in Heniochos (argv is readable by same-user processes); keychain writes go through `security -i` on stdin (F13).
4. The broker process, its keystore and its control socket are outside every compiled sandbox profile (S3 §3.5 invariant 2).
5. Placeholders and route tokens are revoked when their placement settles; a stale placeholder is a 407 or `placeholder_misplaced`, never a forwarded request.
6. A run uses only its own principal's OAuth token sets (§3.6.3).

### 3.14 Resource expectations

- One broker process per orchestrator process (serving every run of that orchestrator with per-run tables and listeners). Its resident size is that of a small Node HTTP server; it was not measured here (OBS-S4-002).
- Per request: 0.4–3.6 ms median added latency at fixture scale (F11); body scanning for misplaced placeholders is linear in body size, bounded by the route's body cap (default 32 MiB, srt-proxy's figure, F1).
- Per run: a few events per placement and one per egress request (§3.9, §4.7).

### 3.15 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-S4-1 | Under the default sandbox on macOS and Linux, a placement holding only a placeholder obtains a 200 from a mock upstream that checks the real key, cannot read the keystore or KEK file, and cannot open any direct connection (the spike's probes, F12) | fixture-verified (macOS measured); live-executed (Linux, with S1r1) | C0 |
| AC-S4-2 | Each injection rule has a fixture: strip; slot-only injection; misplaced placeholder in body, query, another header and another route; foreign slot value; reflected value scrubbed in headers, in a body and across a streamed chunk boundary | fixture-verified | C0 |
| AC-S4-3 | A secret-scan census over every event, artifact, export and log of a fixture run with every secret class bound finds 0 occurrences of any secret value, placeholder or route token in events, and 0 secret values anywhere | fixture-verified | C0 |
| AC-S4-4 | An MCP HTTP fixture server with a fixture authorization server: the broker refuses metadata whose issuer differs, metadata without `S256`, a response whose `iss` differs, and a changed issuer after first authorization; the token never appears in the orchestrator's heap snapshot or in any record | fixture-verified | C1 |
| AC-S4-5 | A hosted participant (each first-class adapter) completes the toy task with `credentialSource: 'egress-injected'` from the broker log, and with the gate set below the next call's estimate receives the provider-shaped refusal; the participant's reaction is recorded (OBS-H1-005) | live-executed | C1 (build round 2) |
| AC-S4-6 | A `process-env` placement's stdout containing the exposed value reaches the orchestrator scrubbed, and the run records the exposure grant and the scrub | fixture-verified | C0 |

### 3.16 Tier hypothesis, build round and theses

- **C0 (round 1).** The broker process; `provider-key` and `service-token` classes on `route` mode; placeholders and injection rules; the `brokered` `CredentialHandle` for native model calls; environment allowlists and fingerprint checks; the `process-env` weaker mode with scanning; the records.
- **C1.** OAuth 2.1 for MCP and delegated credentials (with S7's hand-off); hosted-participant routes, gate leases and partial metering (round 2, with H1); `inspect` mode injection; shaped placeholders per adapter.
- **Theses.**
  - T2 (enforced safety by default) **supports**: mediation needs no cooperation from the workload and costs little (F11, F12).
  - T4 (hosted participants) **supports**: one contract serves native, tool and hosted calls (F6).
  - T7 (library of parts) **supports**: the broker adopts standalone (§3.5).
  - T9 (TS-first systems layer) **supports** for this layer: the broker is `node:http` code (F22).

## 4. Part S4-B — the egress policy and proxy (`egress`)

### 4.1 Responsibility and boundary

- **Owns.**
  - The compiled egress policy `heniochos/egress-policy@1`, the artifact S3 §3.7 calls `EgressPolicy`, whose shape S3 left to S4.
  - The egress presets.
  - The broker's proxy: per-run listeners, the three connection modes, the resolved-address checks.
  - Per-request decisions on compiled rules, and the decider adapter that sends misses and `ask` rules to `DecisionPoint`.
  - The audit records, the egress half of the enforceability report, the Linux socket-relay contract with the native helper, and the egress conformance probes.
- **Does not own.**
  - Grants, forbids and the decision algorithm (S3).
  - The kernel layer that admits only the broker hop (S1 and S2 backends, REQ-SEC-102, REQ-SEC-103).
  - Approval channels (S7).
  - Content-level inspection of bodies (S5, C2).
  - The budget's numbers (T3, K1).
- **Boundary rule.** The broker decides only on what it can observe in the request's mode (§4.3). A rule it cannot observe is refused at admission, never silently weakened (F7; S3 REQ-SEC-216).

### 4.2 Alternatives considered

| Option | Precedent | Verdict |
|---|---|---|
| A proxy on the orchestrator's event loop | srt's library mode, Kilo (S1 §10) | **Rejected.** Measured stalls (F10; S1 F24). |
| A per-call budget check from the proxy to the orchestrator | the obvious wiring of H1's gate (H1 §4.5) | **Rejected.** The same stalls (F10). A lease is used instead. |
| srt's standalone `srt-proxy` with an external decider | srt (F1) | **Admissible backend.** Heniochos's `EgressDecider` speaks decider protocol v1 (F2). The default remains Heniochos's own broker, because route mode, slot-bound injection (srt substitutes in bodies, F3) and lease gating are not in srt-proxy. srt-proxy's TLS-terminating proxy-only mode is a candidate implementation of `inspect` at C1 (an L3 and X3 choice). |
| Codex's Rust `network-proxy` | Codex (S1 F11; F5) | **Reference design.** Decision sources, the rule that a decider can lift only allowlist misses, and the credential-binding shape are adopted; the binary is not a dependency. |
| Kilo's exact-host, server-name-checked proxy whose allowlist only global config can extend | Kilo (S1 F13) | **Semantics adopted**: exact host by default, server name equal to the CONNECT host, repository layers only tighten. |
| A platform policy setter, or an all-or-nothing outbound switch | AI SDK `setNetworkPolicy` (optional, no-op when absent); Cloudflare `globalOutbound` (F7) | **Rejected** as an enforcement point unless it reports what it enforces; a missing setter is a refusal (REQ-SEC-416). |
| Port rules (Landlock), or DNS-based filtering | S1 F17; H1 F1 counter-evidence (UDP/DNS open under Landlock) | **Insufficient.** Ports cannot name hosts, and DNS answers do not bind connections. The sandbox has no DNS; the broker resolves. |
| **Chosen:** kernel admits only the broker hop; a child-process broker holds a compiled deny-by-default table with three modes; misses go to `DecisionPoint`; every request is recorded | F1, F2, F10–F12; S1 F21 | **Adopted.** |

### 4.3 The policy model (`heniochos/egress-policy@1`)

```ts
// The compiled artifact (S3 §3.7 CompiledAuthority.egressPolicy). Data only; content-addressed; one per placement per grant-set version.
interface EgressPolicy {
  schema: 'heniochos/egress-policy@1'
  run: RunId; placement: PlacementId | 'base'; grantSet: Digest; version: number
  default: 'deny'                                       // the only value: an absent rule is a refusal (REQ-SEC-415)
  destinations: DestinationRule[]                       // forward-proxy side: CONNECT and absolute-form requests
  routes: RouteRule[]                                   // reverse-proxy side: base-URL routes
  addresses: { refuse: CidrSet; literals: IpLiteralGrant[] }   // refuse: loopback, link-local, cloud metadata, RFC 1918,
                                                        // CGNAT 100.64/10, ULA fc00::/7, this host's addresses; literals only by grant
  extensions: { origin: EffectOrdinal; rules: (DestinationRule | RouteRule)[] }[]   // per-authorization (S3 §4.8)
  presets: { id: PresetId; digest: Digest }[]
  limits: { bodyBytes: number; headBytes: number; tunnels: number }
}
interface HostMatch { host: ExactHost | `*.${string}` | IpLiteral; port: number }   // S3 HostPortSet forms; no global '*'
interface DestinationRule {
  id: RuleId; from: { grant?: GrantId; forbid?: RuleId; preset?: PresetId }
  match: HostMatch & { protocol: 'https' | 'http' | 'tcp' }
  verdict: 'permit' | 'ask' | 'deny'
  mode: 'tunnel' | 'inspect'                            // inspect: C1
  http?: HttpRules                                      // inspect only
  credential?: BindingId                                // inspect only (§3.4 rule 7)
}
interface RouteRule {
  id: RouteId; from: { grant: GrantId; preset?: PresetId }
  upstream: { origin: string; serverName: string; pathPrefix: string; tls: 'verify' | 'loopback-plain' }
  verdict: 'permit' | 'ask'
  http: HttpRules
  credential?: BindingId
  meter?: { dialect: Dialect; participant?: ParticipantId }    // model routes: estimate, lease gate, usage (§3.7)
}
interface HttpRules {
  methods: HttpMethod[]                                 // closed; TRACE, TRACK and CONNECT are never allowed
  paths: { exact?: string[]; prefix?: string[] }        // matched as spelled; '%', '..', '//', '\' refused, never normalized (F1)
  query: 'none' | { keys: string[] }                    // allowed keys; values are content
  bodyBytes?: number
}
```

**The three modes.**

| Mode | What the client does | What the broker sees | What it can enforce | What it cannot | Tier |
|---|---|---|---|---|---|
| `route` | Uses a base URL `http://<broker>/r/<route token>/<route id>` (or a Unix socket path) instead of the service's URL. Every model SDK and most package managers take one. | The whole HTTP request, in plaintext on the local hop; the broker opens verified TLS upstream | Destination, methods, paths, query keys, body size; credential injection; metering and gate; response scrub | Anything inside a request body beyond size and placeholder scan (S5, C2) | C0 |
| `tunnel` | Uses `HTTPS_PROXY`; CONNECT `host:443` | Host, port, and the TLS ClientHello server name, which must equal the CONNECT host (Kilo, S1 F13) | Destination only | Methods, paths, credentials (§3.4 rule 7) | C0 |
| `inspect` | Uses `HTTPS_PROXY` and trusts a per-run CA (`NODE_EXTRA_CA_CERTS`, `SSL_CERT_FILE`, `REQUESTS_CA_BUNDLE`, `GIT_SSL_CAINFO`, …) | Everything, as in `route` | As `route` | As `route`; it breaks clients that pin certificates or ignore CA variables | C1 |

**Matching rules.**
1. **Hosts.** Exact `host:port` by default. `*.domain` must be written explicitly; it matches subdomains, not the apex, and needs at least two labels. IP literals match only when an `IpLiteralGrant` names them. There is no global `*` (Codex rejects one, S1 F11). Hosts are canonical: lower-case, no trailing dot, ASCII only. Non-ASCII hosts are refused, not converted (srt-proxy, F1).
2. **Combination.** Deny > ask > permit, independent of rule order (S3 REQ-SEC-210).
3. **Addresses.** The broker resolves names itself; the sandbox has no resolver. If **any** resolved address falls in `addresses.refuse`, the request is refused (Kilo's rule, S1 F13, stricter than dropping bad addresses), unless a literal grant names the address. The broker dials the address it checked. This defends against DNS rebinding toward loopback and metadata services.
4. **HTTP rules exist only where visible.** A rule with methods, paths or a credential on a destination that the placement can reach only by `tunnel` is `unenforceable_bound` at admission (S3 §4.8 table), not a tunnel that ignores the rule.
5. **Redirects** are never followed by the broker on routes. The client follows them, and each hop is a new request decided on its own (K3 §6 `web_fetch`: "Redirects are re-checked per hop").
6. **Other protocols.** No UDP and no DNS from the sandbox. Raw TCP (SSH remotes, database ports) goes through a SOCKS5 listener with `protocol: 'tcp'` rules at C1 (srt and Codex both offer one, S1 §10); at C0 it is refused. WebSocket upgrades on a route only where the rule declares them (C1).

**Presets** (versioned data documents with digests, referenced from `heniochos/policy@1` `presets:`, S3 §3.6):
- `heniochos/egress-preset/none@1` is the default. It permits nothing.
- `heniochos/egress-preset/model-provider/<dialect>@1` holds the provider routes of §3.7.
- `heniochos/egress-preset/registry-readonly@1` covers the npm and PyPI registries. It is a **route** preset (methods GET and HEAD only, so a workload cannot publish), and it applies when the package manager is configured with the route's base URL. Where a tool can only use `HTTPS_PROXY`, the same preset falls back to a **tunnel** rule without method rules, recorded as `methods: 'unenforced'`. A policy that *requires* GET-only for that destination is then refused at admission. Which managers honour a route base URL for every request, including tarball and redirect URLs, is unmeasured (OBS-S4-001).
- `heniochos/egress-preset/code-host-readonly@1` allows GET and HEAD to the code host's API and archive origins. It is the per-destination method and path rule S3 F16 asked for, because code hosts are attacker-readable. Pushes stay forbidden by the floor (S3 REQ-SEC-211).

**Layering** is S3's (§3.6). Operator and user layers may add destination and route grants. Definition and repository layers may only add forbids and narrowings (fewer methods, fewer paths, `none` query). A widening in those layers rejects the layer (S1 REQ-SEC-107; S3 REQ-SEC-208).

**Scope refinement proposed for `net.connect` and `secret.use`** (S3 is frozen; X1 syncs the vocabulary):
- `net.connect` gains optional `mode`, `methods` (a subset order), `paths` (exact ⊂ prefix ⊂ shorter prefix), and `query` (a key subset).
- `secret.use` gains `exposure: 'route' | 'process-env'` (default `'route'`; `'process-env'` is a named weaker mode of class `principal`).
- Containment stays decidable, and attenuation is narrowing on each field.

An example policy fragment (user layer):

```yaml
schema: heniochos/policy@1
presets: [heniochos/egress-preset/model-provider/anthropic-messages@1, heniochos/egress-preset/registry-readonly@1]
grants:
  - { kind: net.connect, scope: { host: api.example-saas.com, port: 443, protocol: https, mode: route,
                                  methods: [GET], paths: { prefix: ["/v2/reports/"] }, query: { keys: [page] } }, mode: permit }
  - { kind: secret.use,  scope: { name: example-saas-token, destination: [ "api.example-saas.com:443" ], exposure: route }, mode: permit }
  - { kind: net.connect, scope: { host: docs.example.org, port: 443, protocol: https, mode: tunnel }, mode: ask, approvalClass: routine }
forbid:
  - { kind: net.connect, scope: { host: "*.pastebin-like.example", port: 443 } }
```

### 4.4 Enforcement: two layers per OS, and where the broker runs

| OS | Layer 1: the kernel admits only the broker hop | Layer 2: the broker's listener | Tier |
|---|---|---|---|
| macOS | The generated profile's only outbound rule is `(remote ip "localhost:<broker port>")` (S1 REQ-SEC-102). No resolver services, keychain services or other mach services that reach the network (F13; probe) | A loopback TCP port per run. Any same-user process can connect to it, so route tokens authenticate placements (407 otherwise, F12) | C0 (measured, F12) |
| Linux | A network namespace with loopback only (S1 REQ-SEC-103). The native helper receives the broker's Unix socket as an inherited descriptor, relays it to a loopback port inside the namespace, then restricts itself and `execve`s (L1 REQ-PLAT-108; F22). No session bus, no other sockets | A Unix socket in a 0700 directory per run, plus route tokens | C0 (S1r1 measures the backend; the relay is unmeasured, OBS-S4-003) |
| Windows | A WFP permit for the loopback broker port for the sandbox identity only (S1 F1; srt's pattern), through the C1 helper | Loopback port plus route tokens | C1 (Q-42) |
| Hosted participant box (H1's Landlock launcher) | TCP connect only to the broker's port (H1 F1). Landlock filters ports, not addresses, and leaves UDP open, so a network namespace is preferred where available (H1 open question 4, S1r1 and S2) | As the OS row | C1 |

**Where the broker runs.**
- The broker is a Node child process of the orchestrator, forked with an IPC channel that is also its lifeline. It uses only `node:` built-ins (Q-46) and is never run in-process (REQ-SEC-418).
- There is one broker per orchestrator process. W1's child processes reach their parent's broker with their own placements and tokens.
- Its budget gate draws on leases (§3.7). Its control traffic is records and misses, both asynchronous with respect to forwarding compiled hits.
- If the broker is unavailable, sandboxed processes have no network at all. There is no fallback to direct network (measured, F12; S1 REQ-SEC-106).

**Enforceability report.**
- The broker reports per mode what it enforces (§4.3 table). S3's enforceability check uses that report, together with the backend's probe, to refuse combinations nothing can hold. Examples: a GET-only rule on a tunnel-only destination, and injection on a non-TLS upstream.
- The report and the probe outcome are recorded in `authority.grants.bound.enforcement.egressDigest` (S3 §3.9).

### 4.5 The decision flow, and srt's decider protocol mapped onto `DecisionPoint` (OBS-S1-004)

1. **Authenticate the placement.** A route request carries a route token in its path; a forward-proxy request carries `Proxy-Authorization` with the placement's token (srt and Kilo per-session tokens, S1 §10). A missing or unknown token is a 407 `proxy_auth_required`.
2. **Parse and canonicalize.** Unusual spellings are refused (`path_refused`, `misdirected` when Host or the server name does not name the target, `bad_request`), never normalized (F1).
3. **Match the placement's compiled rules.** The placement's rules are the base policy plus the extensions for its origin effect.
   - **`deny`:** 403 with the basis; recorded.
   - **`permit`:** apply HTTP rules, credential binding and gate (§3.4, §3.7), resolve, check addresses, dial, verify TLS, forward, scrub, record.
   - **compiled `ask`, or no rule (a miss):** call `EgressDecider.decide`, which runs `DecisionPoint.decide(ProposedEffect{origin:'egress', requires:[net.connect{…}]})` in the orchestrator under a 2 s deadline.
     - `permit` (possible when grants changed after the last compile): proceed as `permit`.
     - `deny`: 403 with the basis.
     - `ask`: S3 creates the durable pending approval (S3 §4.7), and the broker answers 403 `approval_required` with header `heniochos-approval: <approval id>`. **The connection is never held.** The tool's command fails visibly. After the answer, `authority` mints the grant, recompiles, and pushes policy version n+1 (`egress.policy.loaded`). The model or the tool retries (measured: 403 then 200 after the approval, F12).
     - No verdict in time: 503 `decider_unavailable`; fail closed.
4. **Durability.** A miss's `authority.decision.recorded{kind:'net.connect', origin}` is committed in the orchestrator's group before the verdict returns to the broker (S3 §4.10 "egress miss"). A compiled hit is decided in the broker and its `egress.request.decided` record is appended asynchronously, in batches of at most 100 ms or with the next commit group. If the orchestrator crashes, unappended hit records are lost and the resumed run records `egress.journal.gap{fromSeq, toSeq, brokerCounter}`. Every forwarded request still traces to a grant recorded in the run header, so S3's census (REQ-SEC-202) stays sound at grant granularity, and only per-request observations are missing.

| srt decider protocol v1 (F1) | Heniochos (`EgressDecider` over `DecisionPoint` and `SecretBroker`) |
|---|---|
| proxy `hello{proto:1}` → decider `hello{allowedDomains, deniedDomains}` | the compiled policy's permitted and denied destinations for the placement (permit and deny rules only; `ask` hosts go in neither list, so they reach the decider) |
| `req{id, method, host, port, hostHeader, sni, path, query, headers}` | `ProposedEffect{origin:'egress', requires:[net.connect{host, port, protocol, sni, method, path, query keys}]}`; header values are not passed to the monitor (content) |
| `verdict allow` (with `setHeaders`, `removeHeaders`) | `permit`; header removal per §3.4 rule 1 |
| `verdict allow` with `cred` and `credential` | `permit` plus a `secret.use` binding for the destination; the **broker** supplies the value, never the monitor (S3 F18) |
| `verdict deny{status, reason}` | `deny{basis}` → 403 with the basis as reason; and `ask` → 403 `approval_required` (no hold) |
| `verdict need_body{max}` | not used at C0 (decisions are over metadata; body rules are S5's, C2) |
| 5 s verdict timer → 503 | the adapter's own 2 s deadline → `deny{basis:'decider_unavailable'}` (fail closed) |
| protocol violation or decider death → link killed, proxy exits | broker restart under the restart budget (§4.10) |
| proxy-only mode refuses opaque tunnels | Heniochos allows `tunnel` mode for host-only rules (C0) and uses `inspect` where HTTP rules or injection are needed (C1) |

**Verdict on OBS-S1-004.** Yes. `DecisionPoint` can serve as srt's decider through this adapter, unchanged on either side, with two adapter duties: pair the verdict with the broker's credential, and turn `ask` into an immediate refusal with an approval id.

### 4.6 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// <scope>/egress
interface EgressBrokerHandle {
  readonly endpoint: { kind: 'loopback'; port: number } | { kind: 'unix'; path: string }   // what the sandbox profile admits
  readonly enforcement: EgressEnforcementReport                     // per mode: what is enforceable (§4.3); recorded at admission
  load(policy: EgressPolicy): Promise<{ version: number; digest: Digest } | Refusal>   // per placement; monotone versions
  secrets: SecretBroker                                             // §3.5
  records(): AsyncIterable<EgressRecord>                            // drained by the orchestrator into commit groups
  close(): Promise<void>
}
interface EgressDecider {                                           // the adapter of §4.5; also speaks srt decider protocol v1
  decide(req: EgressRequestFacts, deadlineMs: number): Promise<
    { verdict: 'permit'; grantIds: GrantId[]; binding?: BindingId }
  | { verdict: 'deny'; basis: EgressBasis }
  | { verdict: 'ask'; approvalId: ApprovalId }>                     // the broker answers 403 approval_required; never holds
}
interface EgressRequestFacts { placement: PlacementId; origin?: EffectOrdinal; mode: 'route' | 'tunnel' | 'inspect'
  host: string; port: number; protocol: 'https' | 'http' | 'tcp'; sni?: string; method?: HttpMethod; path?: string; queryKeys?: string[] }
type EgressBasis = 'grant' | 'host_not_allowed' | 'method_not_allowed' | 'path_not_allowed' | 'path_refused' | 'query_not_allowed'
  | 'placeholder_misplaced' | 'credential_slot_mismatch' | 'approval_required' | 'default_deny' | 'forbid' | 'floor'
  | 'proxy_auth_required' | 'address_not_allowed' | 'misdirected' | 'tls_verification_failed' | 'plaintext_injection_refused'
  | 'body_too_large' | 'budget_exhausted' | 'budget_unavailable' | 'decider_unavailable' | 'upstream_unreachable'   // closed at @1
interface EgressEnforcementReport { modes: Record<'route' | 'tunnel' | 'inspect', { available: boolean; methods: boolean;
  paths: boolean; injection: boolean; serverNamePinned: boolean }>; kernelHop: ProbeResult /* from S1/S2 */ }
```

**Standalone-adoption stories.**
1. **With any sandbox.** `startEgressBroker` (§3.5), plus the adopter's own sandbox admitting only `endpoint`.
2. **With srt.** Run `srt-proxy --decider-fd …` with Heniochos's `EgressDecider` as the decider process: srt's TLS-terminating proxy, Heniochos's policy and records (F2).
3. **Inside Heniochos.** `authority.compile().egressPolicy` → `broker.load()`, and the `sandbox` part admits `endpoint` (S3 §3.8).

### 4.7 Data model and ledger events (how egress is audited on the ledger)

| Kind | When | Key payload (metadata; `ref` = keyed-digest content reference) | Commit group | Tier |
|---|---|---|---|---|
| `egress.policy.loaded` | each load (admission, recompile after a grant change) | placement, version, `grantSetDigest`, `egressPolicyDigest`, preset ids and digests, enforcement report digest | with the grant change that caused it | C0 |
| `egress.request.decided` | every request or tunnel the broker handles | placement, origin effect, mode, rule id (or none), verdict, basis (closed `EgressBasis`), method, status, request and response byte counts, duration, binding id, scrub count, policy version, approval id; **target**: for a matched rule, the rule's host is structural and suffices; for an unmatched request, the requested host, path and query are attacker-chosen content and are stored only as `targetRef` (keyed digest under the conversation scope's MAC key, R2 REQ-RUN-208) | batched (≤ 100 ms or the next group); misses also produce S3's decision record first | C0 |
| `authority.decision.recorded` (S3) | a miss or a compiled `ask` | S3 §3.9 payload with kind `net.connect`, `origin` the effect whose process connected | before the verdict returns | C0 |
| `egress.broker.lifecycle` | started, ready, restarted, stopped, crashed | broker version, implementation digest, restart count | own group | C0 |
| `egress.journal.gap` | resume after an orchestrator crash | sequence range of the broker's counter not appended | first group after resume | C0 |
| `egress.participant.refusal_loop` | the third same-reason refusal in a turn | participant, reason, count | own group | C1 |

- **Ledger census.** Every `effects.effect.dispatched` and every forwarded request traces to a grant in a committed group (S3 AC-S3-6). The egress half: for each `egress.request.decided{verdict:'permit'}`, its rule's grant id is in `authority.grants.bound` or a later `authority.grant.issued`; for each miss, an S3 decision record precedes it.
- **Projections.** The local viewer shows denials per run with basis. P-audit (C1) answers "which destinations did runs of principal P reach, with which bindings" from metadata alone.
- **Volume.** One record per request: about 280 bytes each in the spike's JSONL stand-in (sheet §6: 299 records in about 83 KB per batch). K1's per-step event budget is unaffected for runs whose sandboxed processes make few requests; a package install making hundreds of requests yields hundreds of records (R2 REQ-RUN-248's per-run budgets apply).

### 4.8 State transitions (one request)

```mermaid
stateDiagram-v2
  [*] --> authenticating: connection on the run's listener
  authenticating --> refused: no or unknown route token (407)
  authenticating --> parsing
  parsing --> refused: unusual spelling / Host or server name mismatch / over limits
  parsing --> matching
  matching --> refused: deny rule / floor / forbid
  matching --> deciding: compiled ask / no rule (miss)
  deciding --> refused: deny / no verdict in 2 s (fail closed)
  deciding --> refused_pending: ask → 403 approval_required (approval id); approval stays pending in authority
  deciding --> checking: permit (grant changed since compile)
  matching --> checking: permit
  checking --> refused: method / path / query / placeholder / slot / gate refusal
  checking --> dialling: resolve; every address outside refused ranges
  dialling --> refused: address_not_allowed / tls_verification_failed / upstream_unreachable
  dialling --> forwarding: verified upstream; credential injected in the bound slot
  forwarding --> recorded: response scrubbed and returned
  refused --> recorded
  refused_pending --> recorded
  recorded --> [*]: egress.request.decided appended (batched)
```

### 4.9 Producers and consumers

| Direction | Part · unit | What |
|---|---|---|
| consumes | `authority` · S3 | `CompiledAuthority.egressPolicy` per placement; `DecisionPoint` for misses; enforceability check |
| consumes | `sandbox` · S1, S2, S1r1 | the kernel hop (profile rule, namespace relay); probe results |
| consumes | native helper · L1 | the inherited-descriptor relay on Linux (REQ-PLAT-108) |
| consumes | `budget` · K1, T3 | leases for metered routes |
| produces | `ledger` · R2 | §4.7 kinds |
| produces | `tools` · K3 | the transport for `web_fetch` (C1), MCP HTTP servers, sandboxed commands' network |
| produces | `hosting` · H1 | the participant's only network |
| produces | `trace` · T1 | egress spans derived from records (metadata only) |
| peers | S7 | renders `approval_required` refusals and the approval that follows |

### 4.10 Failure and recovery

- **Broker unavailable, or a policy load refused.** No network for the run's sandboxed placements, and model routes fail with `egress_unavailable`. There is a restart budget (default 3); when it is spent, the run ends `failed/_egress_unavailable` (infrastructure).
- **Decider deadline missed.** Deny with basis `decider_unavailable`. Repeated misses during an orchestrator stall show up as recorded denials, never as forwarding.
- **Policy version race.** The broker applies versions monotonically, and a request is decided under the version current when its matching starts. A permit minted after a refusal takes effect on the client's retry.
- **DNS failure or all addresses refused.** `upstream_unreachable` or `address_not_allowed`, recorded with the canonical host by reference.
- **TLS failure upstream.** `tls_verification_failed`. There is never a downgrade to plaintext and never a retry without verification.
- **Resume after an orchestrator crash.** The broker was stopped by the lost lifeline. The resumed run restarts it, reloads the current policy version and the placements (run-capabilities survive in the orchestrator's state, which is rebuilt from the ledger), and records `egress.journal.gap`.

### 4.11 Authority and security obligations

1. The kernel admits only the broker hop for every placement; an absent egress policy means no network (S1 REQ-SEC-100; REQ-SEC-415).
2. The broker holds no policy of its own: every rule comes from the compiled grant set, every miss goes to `DecisionPoint`, and decisions record their grant ids.
3. Repository and definition layers can only tighten egress (S1 REQ-SEC-107).
4. The broker's listener, control socket and keystore are outside every profile; the probe tests that a placement cannot reach them except through its own route token.
5. Header values and bodies never reach the monitor, and request targets of unmatched requests reach the ledger only by keyed reference.

### 4.12 Resource expectations

- **Measured (F10, F11).** 0.4–3.6 ms median added per request on the spike host. No stalls under orchestrator blocking with the lease gate. Each per-call gate round trip costs about 0.01–0.2 ms extra unblocked.
- **Unmeasured.**
  - TLS on the upstream hop (one handshake per new upstream connection; keep-alive pools amortize it).
  - Streaming scrub overhead.
  - The broker's resident size.
  - Linux relay overhead.

  Their observation obligations are OBS-S4-002 and OBS-S4-003.

### 4.13 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-S4-7 | A run with no egress grants has no network: the probe's direct and proxied attempts fail, and the broker records `host_not_allowed` or `default_deny` for each proxied attempt | fixture-verified; live-executed (macOS, Linux) | C0 |
| AC-S4-8 | Rule semantics fixtures: exact host vs explicit wildcard; IP literal only with a grant; no global `*`; non-ASCII host refused; a hostname resolving to a loopback, link-local, metadata or private address refused; tunnel with a server name different from the CONNECT host refused (`misdirected`); method, path, query and dot-segment rules on routes | fixture-verified | C0 |
| AC-S4-9 | A policy with a GET-only rule for a destination the placement can reach only by tunnel is refused at admission with `unenforceable_bound`; a repository layer adding a destination rejects that layer | fixture-verified | C0 |
| AC-S4-10 | A miss produces S3's `authority.decision.recorded` committed before the broker's verdict; a compiled `ask` yields 403 `approval_required` with the approval id, and after the approval and a policy push the retry succeeds (F12) | fixture-verified | C0 |
| AC-S4-11 | With the orchestrator's event loop blocked 200 ms of every 250 ms, sandboxed requests through the broker show no stall attributable to the orchestrator (p95 within 10 ms of the unblocked condition), and the broker never forwards on a missing verdict (F10) | fixture-verified | C0 |
| AC-S4-12 | Killing the broker leaves the placement with no network (proxied attempts refused, direct attempts `EPERM` or equivalent), and the run records the crash and the restart | fixture-verified; live-executed | C0 |
| AC-S4-13 | srt-proxy, run with Heniochos's `EgressDecider` over decider protocol v1, forwards an allowed request with a broker-supplied credential and refuses an `ask` destination within its 5 s timer | fixture-verified | C1 |

### 4.14 Tier hypothesis, build round and theses

- **C0 (round 1).** This moves A3's `egress` part from C1 to a **minimal C0** (S1 F21; FND-S1-008), whose X4 sizing is:
  - the broker process with `route` and `tunnel` modes;
  - the compiled policy and the provider and registry presets;
  - misses through `DecisionPoint`, and the records;
  - the macOS and Linux kernel hops (with S1 and S1r1).
- **C1.** `inspect` mode with a per-run CA, SOCKS5 for raw TCP, WebSocket routes, Windows, srt-proxy as an alternative backend, and the P-audit projection over egress.
- **Theses.**
  - T2 **supports**: deny by default, enforced in the kernel and the broker, cheap and fail-closed.
  - T1 **supports**: one record per decision, joined to grants.
  - T10 **supports**: the C0 broker is small, about 180 lines of `node:http` in the spike.

## 5. Part S4-C — key custody (`keystore`): content keys, root keys, server secrets and backup (Q-48)

### 5.1 Responsibility and boundary

- **Owns.**
  - The key hierarchy and the custody providers that hold its root.
  - The keystore file and its zeroization discipline.
  - The scope-key lifecycle, including destruction and the key-encryption-key (KEK) ratchet that makes destruction survive copies.
  - The keystore's backup treatment and the explicit escrow option.
  - The purpose-tagged masters behind `grant-token@1` (S3 F8) and U4's session tokens, offered as MAC operations rather than as keys.
  - The custody records.
  - It refines R2's `Keystore` seam (R2 §4.3), which R2 left to S4 and L6 beyond the seam.
- **Does not own.** Content encryption and keyed digests (R2: AES-256-GCM, `hmac-sha256` under the scope's MAC key, REQ-RUN-208, REQ-RUN-220); erasure scopes and their fan-out (R2 §4.4, §7.4; E5 for datasets); who may read content (S3 F18, U4 §6.5, L6); the legal sufficiency of crypto-erasure (L6, Q-48).
- **Placement.** In compositions the keystore is served by the custody process (the same sidecar as the broker, §3.1). Standalone ledger adopters may run it in-process with file custody; that is recorded as `custody: 'in-process'`.

### 5.2 The key hierarchy

```text
custody root (per device or server)     KEK_e  — 256-bit, epoch e; held by one custody provider (§5.6); never written to the keystore file
  ├─ wraps → scope key SK_s              one per erasure scope (conversation; dataset and export at C1, R2 §4.4)
  │            └─ HKDF → DEK_s (AES-256-GCM, content)  and  MAC_s (HMAC-SHA-256, keyed digests)   — R2 §4.4 ("derived from one scope key")
  ├─ wraps → principal key PK_p (C1)     wraps the scope keys of the conversations principal p owns (R2 §4.4); erasing p destroys PK_p
  ├─ wraps → secret records              provider keys, service tokens, OAuth token sets (§3.3)
  └─ wraps → masters                     M_grant (grant-token@1 roots), M_session (U4 server secret), one each, by generation
```

- **Wrapping.** AES-256 key wrap, or AES-256-GCM with the row id, class and epoch as associated data, so that a wrapped key cannot be moved to another row or scope.
- **The keystore file.** A separate SQLite file (`keys.db`) in a 0700 directory, outside every sandbox profile (S3 §3.5 invariant 2). It is opened with `secure_delete=ON`, WAL with a `wal_checkpoint(TRUNCATE)` after every destroy and every ratchet, and no FTS tables (F15). Rows hold `(id, class, scope or name, epoch, wrapped bytes, state, created)`; a header row holds the current epoch.
- **Who holds what at run time.**
  - The custody process holds the KEK and unwraps on demand.
  - The orchestrator's content writer receives `DEK_s` and `MAC_s` for the one scope it is writing, as `Buffer`s it zero-fills when the run closes or the scope is destroyed (F17).
  - No other process receives key bytes.

### 5.3 Erasure by key destruction with zeroization, and the KEK ratchet

`destroy(scope, by)` runs in five steps. Steps 1 and 2 take effect at once; the ratchet completes the erasure.

1. **Refuse while live.** Erasing a scope with a live run fails with `scope_in_use`; the principal stops the runs first, which keeps an open writer from holding the key.
2. **Delete and zero.** Delete the `SK_s` row under `secure_delete`, commit, checkpoint with truncation, and zero-fill every cached `DEK_s` or `MAC_s` buffer. Reads of the scope then return `erased` (R2 `ContentResult`). Append `keystore.scope.destroyed` to the system stream, alongside R2's `ledger.erasure.applied`.
3. **Ratchet the KEK** (F16):
   1. Generate `KEK_{e+1}` and store it in custody as *pending*.
   2. Re-wrap every live row under it in one transaction, and set the header epoch to `e+1`.
   3. Delete `KEK_e` from custody (keychain delete, or overwrite and unlink of the KEK file with a directory `fsync`).
   4. Zero-fill its buffer.
   5. Append `keystore.kek.rotated{from: e, to: e+1, cause: 'erasure', liveKeys}`.

   Every earlier copy of `keys.db` now needs a KEK that exists nowhere, so the destroyed `SK_s` is unrecoverable from backups, snapshots or unzeroed blocks.
4. **Delete ciphertext** opportunistically (R2 §7.4).
5. **Complete.** `ledger.erasure.applied` gains `state: 'complete'` once step 3 has run and no escrowed epoch older than the erasure remains reachable (§5.4). Until then the state is `applied`.

- **Batching.** Erasures may queue and share one ratchet (a maintenance job, R2's `ledger gc` style); the logical effect (step 2) is never delayed.
- **Crash safety.** The ratchet is recoverable at every point:
  - after step 3.1, both KEKs exist and the rows say `e`, so the ratchet is retried;
  - after step 3.2, the rows say `e+1` and `KEK_e` is deleted on recovery;
  - the header epoch decides.
- **Cost.** One wrap per live row plus one rewrite transaction. For 10⁴ scopes this is estimated at tens of milliseconds (unmeasured; OBS-S4-004).

### 5.4 Backup treatment of the keystore (Q-48: S4 owns it)

| What | Backed up? | Why | Consequence |
|---|---|---|---|
| Ledger store | yes, freely | content is ciphertext; erased scopes stay erased (R2 §4.4) | none |
| `keys.db` | yes, freely | after a ratchet, a copy is useless for scopes destroyed since the copy was taken (§5.3); for live scopes it restores content **only with the KEK** | restoring content needs the KEK or the recovery key |
| KEK (`kek-file` custody) | **no** (excluded from backups by default) | a backed-up KEK is escrow, and NIST does not trust crypto-erasure on escrowed media whose keys are uncontrolled (R2 F13) | disk loss without escrow loses content, which Q-48 accepted ("losing the keystore loses the content") |
| KEK in the macOS login keychain (`macos-keychain` custody) | yes, implicitly: the keychain is a file in backups (F13) | at-rest protection under the login password | recorded as `escrow: 'os-backup'`; erasure is `complete` only after the backup retention window the operator declares |
| Masters and the server secret | **never** | losing them costs only a re-issue: tokens re-derive from the ledger (S3 §5.9) and users log in again (U4 §6.2) | regenerated after a restore; recorded |
| OAuth token sets, provider keys | inside `keys.db`, wrapped | restored with the KEK | without the KEK the principal re-enters keys and re-authorizes |

**Backup profiles**, chosen at keystore initialization and recorded on every run header (`keystore.custody`):
1. `no-escrow` (C0 default). The KEK never leaves the device. Erasure is complete at the ratchet.
2. `recovery-key` (explicit opt-in, recorded). A 256-bit recovery key, shown once to the principal as a printable code, wraps each KEK epoch. The escrow blob `wrap_RK(KEK_e)` is stored inside `keys.db`, so keystore backups become restorable with the code.
   - Old backups keep old escrow blobs, so an erasure is `complete` only when every backup older than it has expired under the declared retention, or the principal has rotated the recovery key (a new code; the old one discarded) and attested it.
   - Until then `ledger.erasure.applied` records `state: 'applied', escrowPending: true`.
3. `os-backup` (as above, for keychain custody).
4. `kms` (C1, server tier). The KEK is a KMS key version. The ratchet creates a new version and schedules the old one for destruction under the KMS's own policy (not read here; L5 and L6).

### 5.5 Masters: the per-run root key for `grant-token@1` and the server secret (F21)

- **`grant-token@1` roots.** `RK_run = HKDF-SHA-256(M_grant, salt = runId, info = "heniochos/grant-token@1/root/" ‖ generation)`. The root key **never leaves the custody process**. The custody process exposes `mac('grant-token', run, data)` to mint and `verify('grant-token', run, token)` to verify; a holder attenuates by chaining HMACs over the signature it holds (the macaroon property, S3 F8), which needs no root key. So a W1 child process's own authority instance (S3 §5.7) verifies a presented token by calling the custody process's `verify` over the control channel, and never holds the root itself. Verification also checks the ledger's derivation record, revocations and use counts (S3 REQ-SEC-229). Rotating `M_grant` (a new generation) voids every outstanding token, which re-derive from the ledger.
- **Server secret (U4 §6.2).** `M_session`, 256-bit, is stored wrapped in `keys.db` instead of as a plaintext 0600 file beside it. Session-token keys are `HKDF(M_session, info = "heniochos/server-session/" ‖ generation)`. Rotating to a new generation revokes every session token (U4's rule). Verification is a MAC call to the custody process, about one IPC round trip per request (sub-millisecond in the spike's per-call gate, F10).
- **Device tokens** (U4 §6.3) are stored as SHA-256 digests in L6's identity store. They are verifiers, not secrets, and need integrity, not custody. S4 requires only constant-time comparison, which U4 already specifies.
- **Per-run fingerprint keys** (REQ-SEC-409) are random per run, given to the orchestrator, and never stored. They allow equality tests of candidate values against bound secrets without revealing the secrets.

### 5.6 Custody providers per OS

| Provider | Holds | Reached how (core on `node:` APIs, Q-46) | Boundary against same-user processes | Escrow | Tier |
|---|---|---|---|---|---|
| `kek-file` | KEK | `node:fs`; 0600 file in a 0700 custody directory outside every profile; excluded from backups | none (S3 F18; U4 §6.6) | none | C0 default (all OSes) |
| `macos-keychain` | KEK; optional references for provider keys | `/usr/bin/security` at a fixed path (like `sandbox-exec`, Q-43's pattern); writes through `security -i` on stdin, reads through a pipe; file-based keychain only (the data protection keychain needs signed entitlements, F13) | none: an item the tool creates is readable by any later `security` invocation (F13) | `os-backup` | C0 (macOS) |
| `secret-service` | KEK | D-Bus, through `secret-tool` (a distribution package) or a native helper by ADR | none mandated by the specification (F14) | depends on the implementation | C1 |
| `windows-dpapi` | KEK | the Windows native helper (Q-42) | user logon; the sandbox runs as a separate account (S1 F1) | roaming profiles (F14) | C1 |
| `kms` | KEK (server) | the KMS API through an egress route | IAM | KMS key-version policy | C1 (server) |
| `env-import` | provider keys only, never the KEK | `process.env` at broker start, then removed from the orchestrator's environment (§3.3) | none | n/a | C0 (development) |

Whatever the provider, the boundary against agent workloads is the sandbox profile: the custody directory, the keystore and the keychain services are unreachable from every placement, which the probes assert (F12, F13; REQ-SEC-438). OS custody adds protection at rest (against theft of the disk or a backup), not against same-user processes.

### 5.7 Interfaces (refining R2 §4.3)

```ts
interface Keystore {                                        // served by the custody process; in-process only for standalone ledger adopters
  scopeKeys(scope: ErasureScope, writer: WriterId): Promise<{ dek: KeyBuffer; mac: KeyBuffer; epoch: number } | { destroyed: Instant }>
  destroy(scope: ErasureScope, by: PrincipalId): Promise<{ state: 'applied'; ratchet: 'done' | 'queued'; escrowPending: boolean }>
  ratchet(cause: 'erasure' | 'scheduled' | 'manual'): Promise<{ from: number; to: number; liveKeys: number }>
  mac(purpose: 'grant-token' | 'server-session', subject: RunId | Generation, data: Uint8Array): Promise<Mac>
  verify(purpose: 'grant-token' | 'server-session', subject: RunId | Generation, data: Uint8Array, mac: Mac): Promise<boolean>
  rotateMaster(purpose: 'grant-token' | 'server-session'): Promise<Generation>
  secrets: {                                                // used by the broker in the same process; no method returns a value to a caller
    put(name: SecretName, value: ReadableStream): Promise<void>   // from a TTY prompt or stdin, never argv
    has(name: SecretName): Promise<boolean>; remove(name: SecretName): Promise<void>
  }
  backup: { profile: 'no-escrow' | 'recovery-key' | 'os-backup' | 'kms'
            exportFile(dest: Path): Promise<{ epoch: number }>; restore(file: Path, recovery?: RecoveryCode): Promise<{ epoch: number }> }
  custody(): CustodyReport                                  // provider per key class, escrow, epochs; recorded per run
}
type KeyBuffer = Uint8Array & { readonly __zeroizeOnClose: true }   // the holder zero-fills it; never serialized
```

**Standalone adoption.** A hand-rolled loop that adopts only the `ledger` part (R2 §3.4) passes `createKeystore({ dir: '~/.myapp/keys', custody: 'kek-file' })`. It gets per-conversation encryption, keyed digests, `destroy` with the ratchet and the backup profiles, all in its own process, recorded as `in-process`.

### 5.8 Data model and ledger events (system stream, R2 REQ-RUN-214)

| Kind | When | Payload |
|---|---|---|
| `keystore.initialized` | first start, or restore into a new keystore | custody providers per class, backup profile, epoch 0 |
| `keystore.scope.destroyed` | `destroy` step 2 | scope, epoch, `by` |
| `keystore.kek.rotated` | every ratchet | from, to, cause, live-key count |
| `keystore.master.rotated` | `rotateMaster` | purpose, new generation |
| `keystore.backup.exported` / `keystore.restore.applied` | backup export, restore | profile, epoch, destination class (never a path inside the user's private tree), masters regenerated |
| R2's `ledger.erasure.applied` (extended) | erasure | adds `state: 'applied' \| 'complete'`, `escrowPending`, `kekEpoch` |

Run headers carry `keystore.custody` (provider per key class, escrow profile, current epoch) inside S4's `secrets.bindings.bound` (§3.9), so every run states the custody its content and credentials had.

### 5.9 State transitions (one scope key)

```mermaid
stateDiagram-v2
  [*] --> active: first write in scope (SK_s created, wrapped under KEK_e)
  active --> active: KEK ratchet (re-wrapped under KEK_e+1)
  active --> refused: destroy while a run in the scope is live (scope_in_use)
  refused --> active
  active --> destroyed: destroy (row deleted under secure_delete; buffers zeroed; reads → erased)
  destroyed --> ratcheted: KEK ratchet done (old KEK deleted from custody)
  ratcheted --> complete: no escrowed epoch older than the erasure reachable
  ratcheted --> escrow_pending: recovery-key or os-backup profile
  escrow_pending --> complete: backups older than the erasure expired, or recovery key rotated and attested
  complete --> [*]
```

### 5.10 Failure and recovery

- **KEK lost** (disk loss under `no-escrow`, or a deleted custody item). The keystore cannot unwrap anything. Content reads return `missing` with a keystore warning (R2 §4.5 distinguishes `missing` from `erased`), and new runs refuse (`custody_unavailable`) until the principal initializes a new keystore or restores with a recovery key. This is Q-48's stated cost.
- **Keystore file corrupt.** Restore from a backup with the current KEK. Scopes destroyed after that backup stay destroyed, because their epoch's KEK is gone.
- **Ratchet interrupted.** Recovery by header epoch (§5.3).
- **Keychain locked or unavailable.** `custody_locked` refusal in unattended runs; an OS prompt in interactive ones.

### 5.11 Authority and security obligations

1. The KEK, the masters and every wrapped key never enter the ledger store, events, exports, logs, spans, sandbox-readable paths or the orchestrator's process. The scope data and MAC keys enter only the content writer of their scope.
2. Destroying a scope deletes under `secure_delete`, checkpoints with truncation, zero-fills held buffers and ratchets the KEK. "Erased" is never a flag in a measured store (FND-R2-025 via Q-48).
3. Escrow exists only as a recorded profile, and an erasure under escrow is reported `applied` with `escrowPending` until it can honestly be `complete`.
4. Masters and the server secret are never escrowed or exported.
5. Reading content is a principal action decided by `authority` (S3 F18). The keystore releases a scope's keys for reading only to a reader the authority decision names; the monitor never sees keys.

### 5.12 Resource expectations

- One wrap per new scope.
- One unwrap per scope opened (cached for the run).
- One ratchet per erasure batch: N wraps plus one transaction, estimated at milliseconds to tens of milliseconds for 10³–10⁴ live keys.
- A MAC IPC per verified server request.

None of these is measured here: OBS-S4-004 measures the erasure fixture with L7.

### 5.13 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-S4-14 | Erasure fixture (with L7's, Q-48): after `destroy` and the ratchet, a copy of `keys.db` taken before the erasure, together with every KEK still in custody, cannot decrypt the destroyed scope; it still decrypts live scopes with the current KEK; the chain still verifies (R2 AC-R2-9) | fixture-verified | C0 |
| AC-S4-15 | A byte scan of `keys.db`, its WAL and its shm after `destroy` and checkpoint finds no copy of the destroyed wrapped key; the KEK file of the old epoch is gone | fixture-verified | C0 |
| AC-S4-16 | Under `recovery-key`, a pre-erasure backup restores the destroyed scope (demonstrating why the erasure reports `escrowPending`), and after recovery-key rotation the old code no longer opens the new keystore | fixture-verified | C1 |
| AC-S4-17 | A `grant-token@1` minted for run R verifies only through the custody process, fails after `rotateMaster('grant-token')`, and is refused once its use is recorded; no process other than the custody process ever holds `RK_R` (heap-snapshot check of the orchestrator and a child in the fixture) | fixture-verified | C1 |
| AC-S4-18 | Every run header records the custody providers, the backup profile and the epoch | fixture-verified | C0 |

### 5.14 Tier hypothesis, build round and theses

- **C0 (round 1).** The hierarchy with `kek-file` (all OSes) and `macos-keychain`; `destroy` with the ratchet; `no-escrow` and `os-backup`; the server-secret master (needed when U4's loopback server ships, C1, but cheap to place at C0); the records.
- **C1.** `recovery-key`, `secret-service`, `windows-dpapi`, `kms`, principal keys, dataset and export scopes (with E5), and the `grant-token@1` master (with W1).
- **Theses.**
  - T1 **supports**: erasure leaves the chain intact (R2).
  - T2 **supports**: custody separated from every workload.
  - T10 **neutral**: one more small file and process role at C0.

## 6. The secret path inventory (the unit's acceptance criterion)

**Criterion.** "No design path places a raw long-lived secret in context or the ledger." The inventory lists every way a secret could reach one of seven sinks:
- **Ctx**: model context;
- **Tool**: a tool result;
- **Env**: a child environment;
- **Log**: logs, crash reports or argv;
- **Exp**: exports and spans;
- **Ldg**: the ledger, its events and captured content;
- **Host**: a hosted participant.

Each row names the control and how it is tested. "Secret" means a value of class `provider-key`, `service-token`, `oauth-token-set` or `key-material` (§3.3). Run-capabilities (placeholders, route tokens) are not long-lived and are listed only where their leak matters.

| # | Path (source → sink) | Sinks | Control | Test |
|---|---|---|---|---|
| 1 | Broker-held secret → the native model call's request → the provider echoes it in an error body (some APIs quote part of a wrong key) → `ModelError.body` → captured content | Ctx, Ldg | The orchestrator never holds the key (`brokered` handle, §3.8); the broker scrubs the injected value from every response, error responses included (§3.4 rule 5) | AC-S4-2 (reflection fixture, measured F12) |
| 2 | Secret in the orchestrator's environment → inherited by a spawned command, MCP stdio server or participant | Env | Environment allowlist, never inheritance (REQ-SEC-408); imported variables deleted from the orchestrator's environment after broker start (§3.3); spawn refused when any allowlisted value equals a bound secret by keyed fingerprint or matches a credential pattern (REQ-SEC-409) | AC-S4-3; spike environment names (sheet §6.1) |
| 3 | Secret in a workspace file (`.env`, `.npmrc`, `.git-credentials`) → read by a tool or a sandboxed command → tool result | Tool, Ctx, Ldg | Heniochos never uses workspace files as a credential source (§3.3). The default preset forbids `fs.read` of the `heniochos/credential-files@1` workspace patterns (`**/.env`, `**/.env.*`, `**/.npmrc`, `**/.pypirc`, `**/.netrc`, `**/.git-credentials`, `**/*.pem`, `**/id_*`), enforced by the profile so that `cat .env` fails as the typed `read` does (S3 F5). The capture-time redactor (R2 REQ-RUN-226) with credential patterns and keyed fingerprints is defence in depth. `heniochos secrets import .env` moves values into the keystore | fixture: `cat .env` in a sandboxed command fails; typed `read` denied with basis `forbid` |
| 4 | Credential stores outside the workspace (`~/.ssh`, `~/.aws`, `~/.config/gh`, `~/.docker/config.json`, keychain files, participant token files) → sandboxed command → tool result | Tool, Ctx, Ldg | `heniochos/credential-stores@1` (the list S3 §8 asks S4 for: `~/.ssh/**`, `~/.aws/**`, `~/.gnupg/**`, `~/.config/gcloud/**`, `~/.azure/**`, `~/.kube/config`, `~/.docker/config.json`, `~/.npmrc`, `~/.pypirc`, `~/.netrc`, `~/.git-credentials`, `~/.config/gh/**`, `~/Library/Keychains/**`, `~/.local/share/keyrings/**`, `~/.password-store/**`, `~/.claude/**`, `~/.codex/**`, and the Heniochos custody, keystore and secrets directories) compiled into every profile's read forbids | probe: reads `EPERM`; spike keystore read `EPERM` (F12) |
| 5 | Keystore file or KEK file → sandboxed command | Tool, Env | Both are outside every profile (S3 §3.5 invariant 2) and read-denied | measured `EPERM` (F12) |
| 6 | OS keychain → sandboxed command running `security`, or the session bus on Linux | Tool | Profiles allow no keychain services, no session bus and no abstract or path Unix sockets beyond granted ones (REQ-SEC-438); Windows sandboxes run as a separate account (F14) | measured unreadable on macOS (F13); Linux and Windows probes (OBS-S4-003, OBS-S1-002) |
| 7 | Broker process memory or environment → sandboxed process | Tool | No secret in the broker's argv or environment (it reads its keystore); the deny-default profile grants no `process-info` or debugging rights over other processes on macOS; a PID namespace and S1's seccomp denials (`ptrace`, `process_vm_*`) on Linux (S1 F9) | probe (unmeasured here: OBS-S4-003) |
| 8 | Placeholder or route token → model context or logs → used elsewhere | Ctx, Log | Harmless without the broker; revoked when the placement settles; refused on another route or placement; never in events (measured 0 in 299 records per batch) | F12; AC-S4-3 |
| 9 | Placeholder written into a body or a free header to an allowlisted API that stores it (an issue, a comment) → secret substituted → stored → read back into context | Ctx, Tool, Ldg | No substitution outside the bound slot; misplaced placeholders refused before forwarding (§3.4 rules 2–3; F4) | measured (F12) |
| 10 | An upstream reflects the injected credential (headers, body, a 4xx message) | Tool, Ctx | Response scrub, streaming with hold-back; recorded; three reflections revoke the binding (§3.12) | measured (F12); AC-S4-2 |
| 11 | A permitted call returns a newly minted secret (an endpoint that creates a token or key) → tool result | Tool, Ctx, Ldg | Route presets exclude credential-minting paths by default. The capture-time redactor's credential patterns apply. **Residual:** an unknown format created by a permitted call is user content of the run, outside brokered custody | fixture for the preset exclusion; residual recorded |
| 12 | A secret value in a definition, policy, profile or plan document | Ctx, Ldg | Documents carry `SecretRef` names only (K7 §5.4 data-only). The compiler refuses a field whose value matches a credential pattern or a registered fingerprint (REQ-SEC-401) | compile fixture |
| 13 | The user pastes a key into the conversation or a tool argument | Ctx, Ldg | Not a brokered path. The input redactor runs on principal input before capture, with credential patterns and fingerprints, and offers `heniochos secrets set`. **Residual:** unknown formats, and the provider has already received what the user sent | fixture for patterns; residual recorded |
| 14 | A secret in argv (`curl -H …`, `security add-generic-password -w …`) → visible to same-user `ps`, shell history, logs | Log | No Heniochos component passes a secret in argv; keychain writes use `security -i` on stdin (F13); an agent command can only carry a placeholder, because no placement holds a real value except row 19's | code audit rule; F13 |
| 15 | Broker logs, Node diagnostic reports, heap snapshots or core dumps | Log | The broker logs header names, never values; it starts with diagnostic reports and heap-snapshot signals off; the Linux helper sets `RLIMIT_CORE` to 0 where it launches; secrets live only in zero-filled `Buffer`s. **Residual:** OS-level crash reporters and swap | config fixture; residual recorded |
| 16 | Span or OTel export | Exp | Spans derive from records (names, counts); content export is off by default (R2 REQ-RUN-227); header values never enter spans (T1) | AC-S4-3 |
| 17 | Ledger events and captured content | Ldg | Events carry names, ids, digests and counts (§3.9, §4.7); captured content passes the capture-time redactor and, for `process-env` placements, the broker scan (§3.6.4) before it is written | measured 0 values, 0 placeholders and 0 tokens in records (F12); AC-S4-3 |
| 18 | Hosted participant → its environment, ambient token files, its own login | Host, Env | A placeholder and a broker base URL only; isolated HOME and configuration; ambient-credential forbids with absence as the target; vendor logins refused (H1 F4; S3 REQ-SEC-232; REQ-SEC-410) | H1 measured 227 calls with the placeholder replaced (F6); AC-S4-5 |
| 19 | An MCP stdio server or CLI that must hold the value in its environment | Env (by grant) | The `process-env` weaker mode only: a `principal`-class grant, never unattended; egress limited to the binding's destination by tunnel; all of the placement's output scanned and scrubbed by the broker before capture or context; recorded (§3.6.4) | AC-S4-6 |
| 20 | MCP OAuth tokens, codes, verifiers → the orchestrator's MCP client, or the ledger | Ctx, Ldg | The broker is the OAuth client; tokens stay in the keystore; the client holds a placeholder; the ledger holds issuer, resource and scopes only (§3.6) | AC-S4-4 |
| 21 | The kernel's own model calls | Ctx, Ldg | `brokered` handle; adapters receive handles only (K4 REQ-KRN-316); `direct` refused in compositions unless the operator names it, and recorded (§3.8) | AC-S4-3 |
| 22 | A gateway's upstream provider keys | — | Heniochos holds only the gateway credential, in the broker; upstream keys never pass through Heniochos (§7) | by construction |
| 23 | Server-side secrets (U4): the server secret, session and device tokens | Ldg, Log | The server secret is `M_session` in the keystore, never a plaintext file; device tokens stored as digests (U4); run credentials never carry principal actions (U4 §3.10) | AC-S4-17 analogue for sessions |
| 24 | Keystore backups and exports | Exp | Wrapped keys only; the KEK is never exported under `no-escrow`; escrow profiles are recorded and keep erasures `escrowPending` (§5.4) | AC-S4-14, AC-S4-16 |
| 25 | A W1 child process or remote run | Env, Host | Its own placements and placeholders, never its parent's secrets; `grant-token@1` verification through custody, so root keys never leave (§5.5) | AC-S4-17 |
| 26 | Datasets and content-bearing exports built from runs (E5) | Exp | They copy captured content that was already scrubbed at capture; content-bearing exports are recorded decisions with plaintext an explicit opt-in (S3 REQ-SEC-241; Q-48) | inherits rows 13 and 17 |
| 27 | Fork, replay or resume of a run | Env, Ldg | Recorded placeholders and tokens are void in a new or resumed run; the broker re-binds from the run's state and the keystore; replay serves recorded responses that were already scrubbed | resume fixture |
| 28 | Approval previews (S3 §4.7) | Ctx (principal's view) | A preview shows arguments the model proposed, which can hold only placeholders | by construction |

**Verdict.** No design path places a raw long-lived secret in model context or the ledger.
- **Rows 1–12, 14–18 and 20–28** are closed by construction or by a tested control.
- **Rows 11 and 13** are user content that the run did not obtain from custody: a secret the user pastes, or one a permitted call newly creates. They are defended in depth and recorded as residuals.
- **Row 19** is the one path to a child's environment. It is a named, principal-granted weaker mode whose outputs are scrubbed before they reach context or the ledger.
- **Row 15** names residuals outside Heniochos's process control: OS crash reporters and swap.

## 7. Gateways: credential custody (OBS-K4-007)

- **Custody.** A gateway (LiteLLM, agentgateway, Portkey's gateway, OpenRouter) is a route whose upstream is the gateway's origin. Its credential is a secret of class `provider-key` (or `service-token` for scoped virtual keys), bound by `secret.use` to that origin and injected by the broker like any provider key (F20; K4 §5 rule 5).
  - **Hosted gateways.** Heniochos never holds or forwards the gateway's upstream provider keys.
  - **Self-hosted gateways on the same machine.** The gateway's own process holds the upstream keys, outside Heniochos's custody. This is recorded per run as `custody: 'external-gateway'` with the gateway's endpoint id, so that "Heniochos held no provider key for this run" is a checkable statement.
- **Scope of gateway credentials.** Where a gateway issues virtual keys with budgets and expiry (LiteLLM and agentgateway document virtual keys, K4 F14), the preferred binding is a **per-run or per-principal virtual key**, so that a leaked gateway credential is bounded by the gateway's own limits. These are defence in depth only: Heniochos's lease gate and ledger stay authoritative (K4 REQ-KRN-322).
- **Retries, fallbacks and routed upstream.** These are model-plane facts recorded by K4 (REQ-KRN-317, REQ-KRN-321). The broker contributes the measured per-call usage on the gateway route. Gateway-reported cost stays `reported`, channel `gateway`.
- **OBS-K4-007** (a measured spike per gateway) is not run here: it needs gateway images and, for cost and fallback cells, provider calls, and S4 has no paid allocation. It stays **open** under its owner ("S4 with T3"). Its question is **sharpened** to add the custody facts: whether each gateway can issue a per-run virtual key with a spend cap and expiry from its admin API; whether it ever returns an upstream key in an error or log line; and whether its "disable retries and fallbacks" settings can be set per request. Its readout is moved to the C1 gateway work (unchanged earliest readout), and its landing adds this note's §7.

## 8. Answers to questions routed to S4

### 8.1 S3 open question 5 (egress and secrets)

| Sub-question | Answer | Where |
|---|---|---|
| How the proxy behaves on an `ask` destination | It refuses at once with 403 `approval_required` and the approval id, while S3 keeps the approval pending as a durable effect state. It never holds a connection. After the answer, the grant is minted, the policy is recompiled and pushed, and the caller retries. | §4.5; REQ-SEC-420 |
| Mapping of srt's decider protocol onto `decide` | Table in §4.5. `DecisionPoint` serves as the decider through `EgressDecider`, which pairs verdicts with broker-supplied credentials and turns `ask` into a refusal. | §4.5; F1, F2 |
| Per-destination method and path rules for allowlisted registries | `HttpRules` (methods, exact or prefix paths matched as spelled, query keys) apply in `route` and `inspect` modes. The read-only registry and code-host presets use them. A rule on a tunnel-only destination is refused at admission. | §4.3; REQ-SEC-417, REQ-SEC-442, REQ-SEC-443 |
| `secret.use` destination binding | `CredentialBinding` = (secret, origin, port, path prefix, methods, header slot, exposure), compiled from the grant. Injection happens only in that slot on that route; a misplaced placeholder is refused. | §3.4, §3.5; REQ-SEC-403 to REQ-SEC-405 |
| Custody of the per-run root key for `grant-token@1` | HKDF from a purpose-tagged master in the keystore. MAC and verify happen inside the custody process; the root key never leaves it. Rotation revokes everything derived from the master. | §5.5; REQ-SEC-435, REQ-SEC-436 |

### 8.2 S3 §9.7 and OBS-S1-004 (srt's decider protocol)

Read in full at the current HEAD, which is byte-identical to the A2 pin. The mapping is in §4.5 and the obligation is satisfied (§10).

### 8.3 S1 open question 5 and L1 open question 5 (integrate srt, or build over primitives; Rust helpers or srt's C `apply-seccomp`): the egress half

- **Egress.** Heniochos runs its own broker, because route mode, slot-bound injection and leases are not in srt. srt-proxy is an admissible alternative backend, and the candidate for `inspect` mode at C1 (§4.2).
- **The Linux kernel hop.** It needs only the helper's inherited-descriptor relay (F22), which any helper meeting REQ-PLAT-108 provides. Whether seccomp comes from srt's C loader or a Rust helper does not change egress. S4 has no objection to srt's loader if it is digest-pinned (S1 REQ-SEC-109).
- **The choice** stays with X3 and L3 (S3 §9.5).

### 8.4 H1 open question 3 (the egress-broker contract)

§3.7 covers each element H1 asked for:
- the placeholder convention;
- the pre-call estimate (input from the body through K4's `estimate`, plus `max_tokens` or the model cap);
- the provider-shaped refusal (403 plus `heniochos-refusal`);
- partial-call accounting (stream usage parse; `partial`; unknown fields at the reservation);
- per-provider allowlisted paths (route presets).

T3 owns the usage records' schema (H1's resolver note); the lease vocabulary is proposed to T3.

### 8.5 K4 open question 7 (credentials and egress for endpoints)

- **`CredentialHandle` shape:** `brokered` by default, `direct` only standalone and recorded (§3.8).
- **Egress checks for every `baseUrl`:** local endpoints are explicit loopback route grants (§3.8; REQ-SEC-441).
- **Gateway credential custody:** §7.

### 8.6 R2 open question 9 (content reads and key custody): the custody half

- **Custody:** §5.
- **Who may read:** stays with S3 F18, U4 §6.5 and L6. The keystore releases a scope's keys for reading only to the reader an authority decision names (§5.11 item 5).
- **The backup treatment R2 left open:** §5.4.

### 8.7 U4 §6.2–§6.3 (server secret, session tokens, device tokens)

- **The server secret** becomes the `M_session` master in the keystore, not a plaintext file. Session keys are derived per generation, and rotation revokes, as U4 specified (§5.5).
- **Device tokens** stay digests in L6's identity store.

### 8.8 The supply-chain trust unit's questions (relayed by the coordinator)

- **(a) Should captured-content encryption move into a separate writer process?** **Not at C0** (F17).
  - Keys that would add reach live only in the custody process: the KEK, other scopes' keys, secrets and masters.
  - The run process holds only its own scope's data key, which protects nothing the run cannot already read in plaintext.
  - The residual risk is semi-trusted in-process code exfiltrating the current run's plaintext. A separate encryptor would not stop that; a `component-host` placement for such code does (K7 §4.4).
  - Revisit if trust admission lets semi-trusted code run in-process. That condition is routed to X3 (open question 2).
- **(b) TLS server-name and OAuth issuer checks the egress proxy applies to admitted HTTP MCP servers.** §3.6.2:
  - verified TLS with the configured server name, and an optional SPKI pin from the admission record at C1;
  - injection only on the exact canonical origin, with no redirect following;
  - metadata issuer identity, `iss` validation, PKCE `S256` presence, and issuer pinning against the admission record, refusing `issuer_changed`.
- **(c) `secret.use` destination binding for extension-requested secrets.**
  - Extensions (tool packages, components, MCP servers) may only **request** `secret.use{name, destination}` in their manifests. These are definition-layer requests; user and operator layers grant them (S3 §3.6).
  - The requested destination must be one of the extension's admitted endpoints. A destination outside its admission record is refused with `destination_not_admitted`.
  - The extension never receives the value. In-process code gets a `brokered` handle for its HTTP calls; a component host or a sandboxed extension gets a placement.
  - Two extensions asking for the same secret with different destinations need two grants. A binding is never shared across destinations.
  - **Residual:** in-process extension code runs in the orchestrator's process, which is not network-sandboxed, so it could send data elsewhere. It cannot send the *secret*, which it never holds (row 21 of §6 is unaffected); placement of untrusted extensions is the supply-chain unit's and X3's question.

## 9. Routed findings: dispositions

All 20 are **resolved here** for S4's part; none is routed onward or out of scope.

The proposed disposition follows the register's practice for shared rows (U4's FND-S3-018 superseding row):
- `accept` when every other unit named in the landing is accepted, so the row can close;
- `open`, with S4's part marked landed, when an unaccepted co-owner still owes its part, so the coordinator can close the row when that unit lands.

The superseding rows are in §Proposed register entries.

| Finding | Disposition | Where in this note | Proposed superseding row |
|---|---|---|---|
| FND-P2-003 (reads and network in the default vocabulary) | resolved here | §4.3 (deny by default), §6 rows 3–4 (credential-store and workspace credential-file read forbids) | `accept`; landing keeps S1, marks S4 part landed |
| FND-P2-013 (child environments allowlisted; no cwd `.env`) | resolved here | §3.3, §6 rows 2–3; REQ-SEC-408, REQ-SEC-409 | `accept` |
| FND-P7-006 (declared-but-unenforced network controls) | resolved here (S4 part; OBS-P7-004 readout) | F7, §4.1, §4.4; REQ-SEC-416 | `open` (S2's part remains) |
| FND-P7-009 (default policy and telemetry postures) | resolved here (S4 part: REQ-POS-812) | §3.7, §4.4 (participant network only through egress routes; credentials never in participant compute) | `accept` (S3 and T1 accepted) |
| FND-P9-013 (Letta exports vault secrets) | resolved here | F6, §3.7; REQ-SEC-412 | `accept` (H1 accepted) |
| FND-P10-011 (delegated, scoped, short-lived credentials over MCP) | resolved here (S4 part) | F19, §3.6.3; REQ-SEC-427 | `open` (S7's OAuth hand-off remains) |
| FND-S1-001 (srt leaves the network open when the field is absent) | resolved here (S4 part) | §4.3 `default: 'deny'`; REQ-SEC-415 | `accept` (S3 accepted) |
| FND-S1-008 (a minimal egress proxy at C0) | resolved here (S4 part) | §4.4, §4.14 | `open` (the A3 `parts.csv` tier change goes to X3 and X4) |
| FND-S1-011 (the in-process proxy stalls on the event loop) | resolved here | F10, §4.4; REQ-SEC-418 | `accept` |
| FND-L1-019 (native helpers behind an exec boundary) | resolved here (S4 part) | F22, §4.4; REQ-SEC-419 | `accept` (S3 and K3 accepted) |
| FND-R2-013 (crypto-erasure preconditions) | resolved here (S4 part: keystore) | §5.2–§5.4; F15, F16 | `open` (L6 and E5 parts remain) |
| FND-H1-004 (credential mediation end to end) | resolved here (S4 part) | §3.7, §6 row 18 | `open` (S2's part remains) |
| FND-H1-005 (usage on two channels with provenance) | resolved here (S4 part) | §3.7 (egress channel, partial metering); REQ-SEC-414 | `open` (T3's part remains) |
| FND-H1-015 (hosted Codex governable through box, broker and approvals) | resolved here (S4 part) | §3.7, §4.7 (routes, placeholder `authorization`, recorded denials of participant fetches) | `open` (S7 and H3 parts remain) |
| FND-H1-022 (the broker as the pre-call budget point) | resolved here (S4 part) | §3.7 (lease gate, refusal, refusal-loop guard); REQ-SEC-413 | `open` (T3's part remains) |
| FND-S3-005 (declared-but-unenforced authority) | resolved here (S4 part: egress policy) | §4.3, §4.4; REQ-SEC-415 to REQ-SEC-417 | `open` (S2's per-dimension probe part remains) |
| FND-S3-008 (attenuable bearer tokens; root-key custody) | resolved here (S4 part) | §5.5; REQ-SEC-435, REQ-SEC-436 | `open` (W1's part remains) |
| FND-S3-013 (hosted black boxes through box, broker, permissions, kill) | resolved here (S4 part: the broker) | §3.7 | `open` (H3 and S7 parts remain) |
| FND-S3-016 (bounded impact at C0; per-destination rules) | resolved here (S4 part) | §4.3 presets; REQ-SEC-442, REQ-SEC-443 | `open` (S5, K6 and X2 parts remain) |
| FND-S3-018 (content reads; S4's part is key custody) | resolved here (S4 part) | §5; REQ-SEC-429 to REQ-SEC-434 | `open` (L6's part remains) |

Counts: 7 proposed `accept`, 13 kept `open` with S4's part landed; 0 routed onward; 0 out of scope.

## 10. Observation obligations

| Obligation | Readout | Status |
|---|---|---|
| OBS-S1-004 (srt decider protocol v1; can `DecisionPoint` be the decider?) | `docs/srt-proxy.md` read in full (L1–L329) at the then-current pin `anthropics/sandbox-runtime@98a4016d2760` (byte-identical to the A2 pin); every message mapped to `DecisionPoint` (§4.5 table). Yes, through the `EgressDecider` adapter (F1, F2) | **satisfied** |
| OBS-P7-004 (Think per-host network enforcement; any AI SDK backend implementing `setNetworkPolicy`) | At `cloudflare/agents@321814b6c13f`: not enforced (a non-empty list inherits the Worker's network). At `vercel/ai@20c4031d1fc5`: just-bash omits the setter; the Vercel backend implements it by delegating to the hosted platform, which was not read; the contract still documents a missing setter as a no-op (F7). New pins recorded as SRC-S4-001 and SRC-S4-002 | **satisfied** |
| OBS-K4-007 (gateway cost, retry and fallback disablement, routed-upstream reporting) | Not run: it needs gateway images and paid calls, and S4 has no allocation. Gateway credential custody is designed (§7). Question sharpened with three custody facts. Re-owned from "S4 with T3" to "T3 (with L7 for the conformance fixtures)", because S4 closes with this note and T3 owns cost and budgets for the C1 gateway work | **open** (re-owned; sharpened) |
| OBS-H1-005 (adapters under granular approvals, steer, resume, compact; participants' reaction to the pre-call gate's refusal) | S4 designed the gate side (§3.7): the lease, the 403 provider-shaped refusal with `heniochos-refusal`, and the refusal-loop guard (interrupt after the third same-reason refusal in a turn). The required evidence is unchanged, plus the refusal contract to assert. It stays under L7 | **open** |
| **New** OBS-S4-001 | Do npm, pnpm, pip and git honour a route base URL for every request they make (metadata, tarballs, redirects), and which requests leave the route? | open |
| **New** OBS-S4-002 | The broker's resident size, upstream TLS cost and streaming-scrub latency for SSE model responses | open |
| **New** OBS-S4-003 | The Linux egress hop (the helper's descriptor relay; session-bus, Unix-socket and process-inspection probes) | open |
| **New** OBS-S4-004 | Keystore erasure fixture timing and ratchet cost at 10³–10⁴ live keys; byte scan of `keys.db`, WAL and shm after destroy | open |

## 11. Theses and outline obligations

| Thesis | Verdict | Evidence |
|---|---|---|
| T1 one logical ledger | **supports** | Every egress decision, credential use, custody change and erasure is a ledger fact joined to grants (§3.9, §4.7, §5.8); erasure leaves the chain intact (R2 F13, §5.3) |
| T2 enforced safety by default | **supports** | Deny-by-default egress in kernel and broker, credentials the workload never holds, fail-closed on broker death, and costs of 0.4–3.6 ms per request (F10–F12) |
| T4 hosted participants | **supports** | One broker contract for native, tool and hosted calls; H1's measured mediation is now specified (§3.7) |
| T7 library of parts | **supports** | `egress` and `keystore` adopt standalone (§3.5, §4.6, §5.7), including with srt-proxy as the proxy |
| T8 integration as moat | **supports (weakly)** | Declared-but-unenforced egress persists in two incumbents at current HEADs (F7); Letta exports secrets (F6) |
| T9 TS-first systems layers | **supports** for egress and custody | The broker is `node:http` code; only the Linux and Windows kernel hops need the native helper already planned (F22) |
| T10 small live core first | **supports** | The C0 broker is small (spike, about 180 lines), and the keystore adds one file and one process role |
| T3, T5, T6 | not touched | — |

| Outline obligation | How this note discharges S4's share |
|---|---|
| OL-008 (include sandboxing) | The egress and credential halves of sandboxing: the policy model, two-layer enforcement, credential mediation, custody, and the path inventory (§3–§6). Partial for the program: backends are S1, S2 and S1r1's |
| OL-031 (H2: enforced, default-on safety in a TS-first stack with acceptable UX) | Default-on egress denial with any allowlist is feasible at C0 with a Node child-process broker, at negligible latency and with no event-loop coupling (F10, F11). UX of `approval_required` refusals and OAuth hand-offs goes to S7 |

## Question coverage

| # | Unit question, deliverable or obligation (abridged) | Answered in | Status |
|---|---|---|---|
| Q1 | How are secrets brokered so they never enter model context (proxies, scoped tokens, MCP OAuth 2.1, keyring)? | §1 item 1; §3 (broker, placeholders, injection rules, OAuth, hosted contract, model handles); §5.6 (keyring); §6 | answered. Proxies and placeholders are measured on macOS (F12); scoped short-lived tokens through OAuth and gateway virtual keys are designed (§3.6, §7); keyring custody per OS is from official docs, with macOS probed (F13) |
| Q2 | How is egress policy expressed and enforced (deny-by-default presets, domain allowlists, proxy), and how is it audited on the ledger? | §4.3 (policy model, modes, presets), §4.4 (two layers per OS), §4.5 (decision flow), §4.7 (ledger events and census) | answered. macOS measured; the Linux relay and Windows are designed, not measured (OBS-S4-003, Q-42) |
| D1 | Design note with a secret-broker contract and an egress policy model | §3.5, §3.7 (broker contract); §4.3, §4.6 (policy model and interfaces) | delivered |
| A1 | No design path places a raw long-lived secret in context or the ledger | §6 (28-row inventory with controls and tests) | met. One named weaker mode reaches a child's environment (row 19) under output scanning; two user-content residuals are recorded (rows 11, 13) |
| K1 | Key custody for captured content (Q-48): per-scope keys in a separate keystore, erasure by key destruction with zeroization, keystore backup | §5.2–§5.4, §5.10–§5.13 | answered at design and fixture-criterion level; timing unmeasured (OBS-S4-004); legal sufficiency stays with L6 |
| K2 | Custody of the per-run root key for `grant-token@1`, and of U4's server secret and device tokens | §5.5 | answered |
| P1 | C0 posture: Q-41 with network denied by default; a minimal egress proxy at C0, outside the orchestrator's event loop | §4.4, §4.14; F10, F11 | answered (measured on macOS: no stall with a lease-gated child-process broker; 0.4–3.6 ms per request) |
| O1 | OBS-S1-004 | §4.5, §10; F1, F2 | satisfied |
| O2 | OBS-P7-004 | §10; F7 | satisfied |
| O3 | OBS-K4-007 (design gateway credential custody; leave the measurement open) | §7, §10 | custody designed; obligation open, re-owned to T3 and sharpened |
| O4 | OBS-H1-005 (design the gate's typed refusal and what a participant sees) | §3.7, §10 | designed; obligation open under L7 |
| R1 | The 20 routed findings | §9 | all dispositioned (7 `accept`, 13 `open` with S4's part landed) |
| R2 | Relayed supply-chain questions (a) to (c) | §8.8 | answered |
| R3 | Open questions addressed to S4 (S3 OQ5, S1 OQ5, L1 OQ5, H1 OQ3, K4 OQ7, R2 OQ9, U4 §6.2–§6.3) | §8.1–§8.7 | answered |
| OL | OL-008, OL-031 | §11 | S4's share discharged |

## What I did not examine

1. **srt's proxy code** (`decider-client.ts`, `proxy-only.ts`, `tls-terminate-proxy.ts`, `request-filter.ts`, `resolved-address-guard.ts`). The decider protocol was read in the in-repo documentation only (F1). Disposition: **deferred to X3 with L3**, if srt-proxy is considered as the `inspect` backend (§4.2).
2. **Codex's substitution site and policy code** (`credential_broker/replacement.rs` beyond its head, `network_policy.rs`, `mitm.rs`). Disposition: **out of scope** (Codex is a reference design here, not a dependency; F5 rests on the binding and destination code read).
3. **Linux and Windows spike legs** (the helper relay, session-bus, Unix-socket and process-inspection probes). Disposition: **observation obligations** OBS-S4-003 (Linux, S1r1) and OBS-S1-002 (Windows, unchanged).
4. **TLS upstream, streaming scrub, broker resident size.** Disposition: **observation obligation** OBS-S4-002.
5. **Package managers and git through route mode** (npm, pnpm, pip tarball and redirect behaviour). Disposition: **observation obligation** OBS-S4-001.
6. **Participants' reaction to the gate's refusal.** No participant ran here. Disposition: **observation obligation** OBS-H1-005 (L7; required evidence sharpened).
7. **Gateways** (LiteLLM, agentgateway, Portkey): no image run, no paid call. Disposition: **observation obligation** OBS-K4-007 (re-owned to T3, sharpened).
8. **The login keychain, the data protection keychain, and which mach service a keychain read needs** inside the profile. Only a throwaway file keychain was probed. Disposition: **deferred to L7**: the sandbox conformance probe asserts unreadability (REQ-SEC-438); naming the service is unnecessary.
9. **Desktop Secret Service implementations** (GNOME Keyring and KWallet per-application prompts) and the `secret-tool` CLI. Disposition: **deferred to X3** (the C1 Linux custody provider ADR).
10. **KMS APIs and key-version destruction semantics** for the server tier. Disposition: **deferred to L5 and L6**.
11. **Platform backup-exclusion mechanisms** (for example Time Machine exclusion of the KEK file). Disposition: **deferred to L5**. REQ-SEC-432 needs one per OS, and none was verified here.
12. **MCP authorization extensions** (`ext-auth`), Client ID Metadata Documents in depth, and the OAuth 2.1 draft and RFC texts. These were read only through the MCP specification's normative text. Disposition: **out of scope** (the specification's MUSTs suffice for the client role); X5 re-checks at the next standards delta.
13. **Whether `@modelcontextprotocol/client` 2.x lets OAuth be delegated to an external token holder.** Disposition: **deferred to L3** (dependency review for K3's MCP client).
14. **Node's `--permission` model** as an in-process restriction on admitted extension code. Disposition: **deferred to X3**, with the supply-chain unit's in-process placement question (open question 2).
15. **Real providers over TLS.** No provider call was made (S4 has no paid allocation, Q-17). Disposition: **out of scope** for this unit; L7 and the live core (X4) exercise brokered model calls.

## Open questions

No operator ruling is required, and no §Q row is proposed. Each question names its resolver.

1. **X1: vocabulary sync.**
   - `net.connect` scope gains `mode`, `methods`, `paths` and `query`; `secret.use` gains `exposure` (§4.3).
   - The `EgressBasis` vocabulary is closed at `@1` (§4.6).
   - New event families `egress.*`, `secrets.*` and `keystore.*`, plus the extension to R2's `ledger.erasure.applied` (§3.9, §4.7, §5.8), go in R2's deviation record (REQ-RUN-115). S3, K3 and R2 are frozen.
2. **X3: parts and ADRs.**
   - Move A3's `egress` part to a minimal C0 (FND-S1-008).
   - Add a `keystore` part, standalone-required, because the ledger needs it without the broker (§5.1).
   - Record the broker-in-Node versus native-broker ADR option (F22), and srt-proxy as an `inspect` backend (with L3).
   - Keep "no separate content-writer process at C0" as an architecture rule, with its revisit condition: semi-trusted code admitted in-process. That answers the supply-chain unit's question (a) (§8.8).
3. **X4: C0 sizing.**
   - Size the C0 broker: route and tunnel modes, provider and registry presets, misses through `DecisionPoint`.
   - Size the keystore: `kek-file` and `macos-keychain`, the ratchet, `no-escrow` and `os-backup`.
   - Decide whether the `server-session` master is placed at C0 or with U4's C1 loopback server.
4. **S7: presentation.**
   - How an `approval_required` egress refusal is shown and retried.
   - The OAuth browser hand-off and step-up as `principal.ask`.
   - How a `process-env` exposure approval is presented, and whether new destinations ask by default (S3 §8 already proposes `ask` for interactive runs).
5. **T3: budgets.**
   - Adopt `budget.lease.granted` and `.settled`, and the default lease size (the smaller of 10 % of remaining budget and 5 estimated calls).
   - Choose the estimator the broker calls (K4 `estimate`).
   - Take ownership of OBS-K4-007 for the C1 gateway work.
6. **L6: erasure under escrow and keystore recovery.**
   - Whether `escrowPending` erasures meet the deployments' erasure duties, and which backup retention windows count as "expired".
   - Recovery-key UX and attestation.
   - The KMS profile on the team server.
7. **L7: conformance.**
   - The broker, egress and keystore kits (AC-S4-1 to AC-S4-18).
   - The secret-path census (REQ-SEC-445).
   - OBS-H1-005, OBS-S4-001, OBS-S4-002 and OBS-S4-004.
8. **S1r1: the Linux egress hop** (OBS-S4-003): the helper's descriptor relay and the session-bus, socket and process-inspection probes on a real kernel.
9. **S2: remote sandboxes.**
   - How a remote placement reaches the broker (a tunnel back to the host, or the provider's own egress controls with a reported enforcement level).
   - S2's parts of FND-P7-006, FND-H1-004 and FND-S3-005.
10. **W1: child processes.** Child runs get their own placements, and their authority instances verify `grant-token@1` through the custody process (§5.5), which refines S3 §5.7.
11. **H3: participant governance.**
    - Maintain `heniochos/ambient-credentials@1` per participant.
    - Annotate runs whose participant entered a refusal loop or reflected credentials.
12. **S5: content-level egress rules** at C2 (srt's `need_body`, F1). Whether response scrubbing interacts with injection detection on tool outputs.
13. **L5: deployment.**
    - KEK-file placement and backup exclusion per OS.
    - The custody process's lifecycle on the server tier.
    - Distribution of the per-run CA for `inspect` mode (C1).
14. **E5: dataset scopes.** Datasets re-encrypt under their own scope keys within the same KEK hierarchy, so the ratchet and backup profiles apply to them unchanged (R2 open question 10).

## Spec requirements emitted

Proposed, within REQ-SEC-400 … REQ-SEC-499. 48 ids are used (REQ-SEC-400 … REQ-SEC-447); REQ-SEC-448 … REQ-SEC-499 are unused.

**Secret broker (§3)**
- REQ-SEC-400 — Long-lived secrets (provider keys, service tokens, OAuth token sets) are held at run time only by a separate broker process. The orchestrator, tools, sandboxed processes, MCP servers and hosted participants receive placeholders and broker routes, and no broker API returns a secret value. · fixture-verified (C0); live-executed (live core) · C0 · F6, F12, F17
- REQ-SEC-401 — Secret classes are closed. Definitions, policies, profiles and plans carry only `SecretRef` names, and compilation refuses a field whose value matches a credential pattern or a registered secret's keyed fingerprint. · fixture-verified · C0 · F4, F17
- REQ-SEC-402 — The orchestrator process holds no long-lived secret, KEK, master or other scope's key. Its content writer receives only the data and MAC keys of the scope it writes, as buffers zero-filled on close. · fixture-verified · C0 · F17
- REQ-SEC-403 — A `secret.use{name, destination}` grant compiles into a credential binding `(secret, origin, port, path prefix, methods, header slot, exposure)`. A secret without a destination binding is refused, and one binding never spans two destinations. · fixture-verified · C0 · F3, F5
- REQ-SEC-404 — Placeholders are `heniochos-ph-` plus at least 128 random bits, minted per (run, placement, secret). They match no provider key syntax, are void when their placement settles and never appear in events. A shaped placeholder exists only where an adapter's fidelity record declares that its client validates key syntax. · fixture-verified · C0 · F4, F6
- REQ-SEC-405 — On every route the broker strips all client credential headers. It injects the real value only into the binding's slot, and only when the client presented that placement's placeholder there. It refuses a placeholder found in a body, query, path, other header or other route (`placeholder_misplaced`), and refuses any other value in the slot (`credential_slot_mismatch`). · fixture-verified (measured) · C0 · F4, F12
- REQ-SEC-406 — The broker replaces every occurrence of an injected value in response headers and bodies, streaming with a hold-back across chunk boundaries, and records the count. It revokes the binding after three reflections in a run. · fixture-verified · C0 · F4, F11
- REQ-SEC-407 — Injection happens only over an upstream TLS connection verified against the binding's host, or to a declared loopback local endpoint. It never happens on a plaintext upstream or in `tunnel` mode, and a binding whose destination the placement can reach only by tunnel is refused at admission (`unenforceable_bound`). · fixture-verified · C0 · F1, F5
- REQ-SEC-408 — Every spawned placement receives an explicit environment allowlist whose names are recorded, never the parent's environment or a pattern-scrubbed copy. Variables imported as secrets are removed from the orchestrator's environment before anything is spawned. · live-executed · C0 · F18
- REQ-SEC-409 — The spawner refuses a placement whose allowlisted environment holds a value that equals a bound secret (by the broker's per-run keyed fingerprint) or matches a credential pattern, unless that secret has a `process-env` exposure grant for that placement. Workspace files are never a credential source. · fixture-verified · C0 · F5, F18
- REQ-SEC-410 — Hosted participants launch with:
  - a placeholder in the provider variable;
  - a broker route as the provider base URL;
  - an isolated HOME and configuration;
  - the `heniochos/ambient-credentials@1` locations forbidden and absent by construction.

  `credentialSource: 'egress-injected'` is taken from the broker's log. · live-executed · C1 · F6
- REQ-SEC-411 — Model-provider routes are versioned presets that list exact methods, paths, query keys and the credential slot per provider. Any other request is refused with its basis. · fixture-verified · C0 (native routes) / C1 (hosted) · F6
- REQ-SEC-412 — No component exports a secret value to a hosted participant, child harness, MCP server or command by environment, file or argument, except through the `process-env` weaker mode:
  - class `principal`, never unattended;
  - its placement limited to the binding's destination;
  - its every output scanned and scrubbed by the broker before capture or model context.

  · fixture-verified · C0 · F6
- REQ-SEC-413 — The pre-call budget gate for broker-carried model traffic draws on a cost lease that the execution guard renews asynchronously.
  - A call the lease cannot cover after a 2 s renewal wait is refused with a provider-shaped 403 carrying `heniochos-refusal`.
  - Refusals are counted per participant and turn, and the third same-reason refusal in a turn interrupts the turn.
  - Overshoot is bounded by one lease and recorded.

  · fixture-verified (measured); live-executed (OBS-H1-005) · C0 (native routes) / C1 (hosted) · F10, F12
- REQ-SEC-414 — The broker meters every brokered model call from the response stream as it passes. It records an aborted or cut call as `partial` with the usage known so far, charges unknown fields at the reservation, and emits one `egress`-channel `UsageRecord` per call. · fixture-verified · C1 · F6 (H1 F5)
- REQ-SEC-440 — Model clients in the reference-agent and sdk compositions use `brokered` credential handles. A `direct` handle is available only to standalone adopters or when the operator layer names it, and every call records its credential mode. · fixture-verified · C0 · F11, F17
- REQ-SEC-441 — Every model endpoint's base URL (provider, gateway, local) is an egress destination. Local runtimes are reached only through explicit loopback route grants compiled from their endpoint configuration. · fixture-verified · C0 · F1
- REQ-SEC-447 — Credential use is recorded by name and binding (`secrets.bindings.bound`, `.placement.minted` and `.revoked`, `.exposure.granted`, `.reflection.scrubbed`, `.oauth.*`). The census checks that every injected credential traces to a `secret.use` grant. · fixture-verified · C0 · F12

**MCP OAuth and delegated credentials (§3.6)**
- REQ-SEC-425 — For MCP Streamable HTTP servers the broker is the OAuth 2.1 client. It:
  - discovers and validates protected-resource and authorization-server metadata (issuer identity; `code_challenge_methods_supported` including `S256`, else refusal);
  - uses PKCE and `state`, and sends the RFC 8707 resource parameter;
  - validates `iss` per RFC 9207 before redeeming the code;
  - keys credentials by issuer, and holds every token, code and verifier.

  The MCP client holds a placeholder. · fixture-verified · C1 · F8, F9
- REQ-SEC-426 — An MCP route injects `Authorization: Bearer` only on the server's exact canonical origin, over TLS verified against the configured server name (optionally SPKI-pinned from the admission record). It follows no redirects and never sends tokens in a query string. It refuses with `issuer_changed` when the protected-resource metadata names an issuer other than the recorded or admitted one. · fixture-verified · C1 · F8, F9
- REQ-SEC-427 — OAuth token sets are keyed by (principal, issuer, client id, canonical resource), and a run uses only its own principal's token sets. The ledger records issuer, resource, granted scopes and expiry, never a token. · fixture-verified · C1 · F19, F8
- REQ-SEC-428 — An MCP stdio server or CLI that needs a credential gets a placeholder and a broker route when it honours a base-URL setting. Otherwise it gets an `inspect`-mode destination at C1, and the real value only under REQ-SEC-412's weaker mode. · fixture-verified · C0 · F8

**Egress policy and proxy (§4)**
- REQ-SEC-415 — An absent egress policy, rule or field compiles to deny. The policy has no allow-all value and no global wildcard, and a run with no egress grants has no network. · fixture-verified; live-executed · C0 · F7
- REQ-SEC-416 — Admission refuses, with a typed issue, any destination grant, HTTP rule or credential binding that the bound egress enforcer cannot hold in the placement's reachable mode, including platform setters that are absent or all-or-nothing. Nothing degrades to a silent no-op. · fixture-verified · C0 · F7
- REQ-SEC-417 — `heniochos/egress-policy@1` rules:
  - match exact `host:port` by default, with explicit `*.domain` wildcards and IP literals only by grant;
  - accept canonical ASCII hosts only, and combine deny over ask over permit independent of order.

  The broker resolves names itself and refuses a host any of whose addresses is loopback, link-local, metadata, private, CGNAT, ULA or the host's own. HTTP rules (methods, paths as spelled, query keys) apply only in `route` and `inspect` modes, and `tunnel` mode pins the TLS server name to the CONNECT host. · fixture-verified · C0 · F1
- REQ-SEC-418 — The egress broker runs as a separate process (a child process of the orchestrator at C0), never on the orchestrator's event loop. When it is unavailable, placements have no network and model routes fail with a typed transport error, with no fallback to direct network. · fixture-verified (measured) · C0 · F10
- REQ-SEC-419 — On Linux the broker's Unix socket reaches the workload's network namespace only through the native helper's inherited-descriptor relay, under the exec-boundary contract (REQ-PLAT-108). The broker itself is a Node process using `node:` APIs only; a native broker is an ADR option. · fixture-verified (with S1r1) · C0 · F22
- REQ-SEC-420 — A compiled `ask` destination, or a miss that `DecisionPoint` answers `ask`, is refused at once with 403 `approval_required` and the approval id, never held open. After the approval, the minted grant is recompiled into a new policy version, pushed to the broker and recorded before a retry can succeed. · fixture-verified (measured) · C0 · F1, F2, F12
- REQ-SEC-421 — Misses go to `DecisionPoint` as `ProposedEffect{origin:'egress', requires:[net.connect{…}]}` through the `EgressDecider` adapter. The adapter passes only normalized requirement fields (no header values, no bodies), pairs a permit with the broker's credential, and records S3's decision before the verdict returns. · fixture-verified · C0 · F2
- REQ-SEC-422 — The `EgressDecider` answers within 2 s or denies (`decider_unavailable`). It speaks srt's decider protocol v1, so srt-proxy can serve as an alternative proxy backend. · fixture-verified · C1 (srt-proxy backend) · F1, F2
- REQ-SEC-423 — Every request the broker handles yields `egress.request.decided`, carrying placement, origin effect, mode, rule, verdict, a closed basis, method, status, sizes, duration, binding, scrub count, policy version and approval id. Unmatched targets appear only as keyed digests. Policy loads, broker lifecycle and journal gaps are recorded. No event carries a secret value, placeholder or route token. · fixture-verified (measured) · C0 · F12
- REQ-SEC-424 — Each placement has its own route token (407 without it), so every egress request is attributed to a placement and an origin effect. Per-authorization extensions apply only to the placement of the effect that was authorized. · fixture-verified (measured) · C0 · F12
- REQ-SEC-442 — Egress presets are versioned data documents with digests (`none`, model-provider routes, `registry-readonly`, `code-host-readonly`), and repository and definition layers may only narrow them. A preset rule that requires HTTP rules is refused for a destination reachable only by tunnel. · fixture-verified · C0 · F1, F7
- REQ-SEC-443 — The C0 default preset permits package registries and code hosts only read-only (GET and HEAD), where they are reachable by route, and every route preset excludes credential-minting paths. · fixture-verified · C0 · F4, F12

**Key custody (§5)**
- REQ-SEC-429 — Captured-content keys form the hierarchy: KEK (by epoch, in custody) → wrapped scope keys → HKDF-derived data and MAC keys. Secrets and masters are also wrapped under the KEK. The KEK is never written to the keystore file, the ledger store, events, exports, logs or sandbox-readable paths. · fixture-verified · C0 · F16
- REQ-SEC-430 — The keystore file opens with `secure_delete=ON`, WAL with a truncating checkpoint after every destroy and ratchet, and no FTS tables. Destroying a scope deletes its wrapped key, checkpoints, and zero-fills every held copy of its derived keys. · fixture-verified · C0 · F15
- REQ-SEC-431 — Every erasure, or erasure batch, ratchets the KEK: live rows are re-wrapped under a new epoch, and the old KEK is deleted from custody and zero-filled. The ratchet recovers from a crash by the header epoch. A pre-erasure copy of the keystore file then cannot decrypt the destroyed scope. · fixture-verified · C0 · F15, F16
- REQ-SEC-432 — The keystore's backup profile is recorded:
  - `no-escrow` by default, with the KEK excluded from backups;
  - `os-backup` for keychain custody;
  - `recovery-key` and `kms` as explicit opt-ins.

  Under any escrow, `ledger.erasure.applied` stays `applied` with `escrowPending` until escrowed epochs older than the erasure have expired, or the recovery key has been rotated and attested. · fixture-verified · C0 (no-escrow, os-backup) / C1 (recovery-key, kms) · F16
- REQ-SEC-433 — Custody providers are `kek-file` and `macos-keychain` (through `/usr/bin/security` at a fixed path) at C0, and `secret-service`, `windows-dpapi` and `kms` at C1. Each run records the provider per key class, the escrow profile and the epoch. · fixture-verified · C0 / C1 · F13, F14, F16
- REQ-SEC-434 — Captured-content encryption stays in the orchestrator's content writer at C0, holding only the current scope's keys. The KEK, other scopes' keys, secrets and masters live in the custody process. Moving the encryptor out of process is reconsidered only if semi-trusted code is admitted in-process. · engineered · C0 · F17
- REQ-SEC-435 — MAC roots are purpose-tagged masters in the keystore (`grant-token`, `server-session`), from which per-run `grant-token@1` roots and per-generation session keys are HKDF-derived. Masters are never escrowed or exported, and rotating one revokes everything derived from it. · fixture-verified · C0 (server-session) / C1 (grant-token) · F21
- REQ-SEC-436 — Minting and verifying `grant-token@1` and session tokens are MAC operations of the custody process. No other process (orchestrator, child run, server router) ever holds a root or session key. Verification also checks the ledger's derivation, revocation and use records. · fixture-verified · C1 · F21
- REQ-SEC-437 — No Heniochos component passes a secret value as a command-line argument. Keychain writes go through `security -i` on standard input, and secrets enter through a terminal prompt or stdin. · fixture-verified (code check) · C0 · F13
- REQ-SEC-438 — Every compiled sandbox profile denies the custody directory, the keystore, keychain services (macOS), the session bus and unapproved Unix sockets (Linux), and access to other processes' memory and environment. The sandbox probe asserts each as unreachable. · live-executed (macOS measured for keystore and keychain) · C0 · F13, F14
- REQ-SEC-439 — On Windows, custody uses DPAPI or the credential set through the native helper, and the sandbox's separate account is the boundary that keeps workloads from the user's credentials. · engineered · C1 · F14

**Cross-cutting (§6, §7)**
- REQ-SEC-444 — A gateway credential is a broker-held secret bound to the gateway's origin. Heniochos never holds or forwards a gateway's upstream keys, prefers per-run or per-principal virtual keys where the gateway issues them, and records `custody: 'external-gateway'` when the gateway's keys live outside its custody. · engineered · C1 · F20
- REQ-SEC-445 — The secret path inventory (§6) is a conformance census. A fixture run with every secret class bound and every path exercised finds no secret value in context, tool results, events, captured content, exports or logs, and every residual path is recorded as such. · fixture-verified · C0 · F4, F17
- REQ-SEC-446 — The broker's conformance probes run on every supported OS and report per-request overhead against this note's macOS reference. They cover keystore read, direct connect, proxied allow, unknown token, method, path, dot segment, misplaced placeholder, slot mismatch, reflection, absolute-form and CONNECT deny, `ask` then retry, gate refusal and broker death. · live-executed (macOS measured) · C0 · F12

## Proposed register entries

The A2 manifest already pins the three repositories read at their A2 pins (PIN-058 srt, PIN-017 Codex, PIN-086 MCP specification), so they are not re-proposed. The three new pins read for observation obligations are SRC-S4-001 to SRC-S4-003; run `check-citations` with `--allow` for each until they are merged.

**sources.csv**

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-S4-001,https://github.com/cloudflare/agents,cloudflare/agents (Think extensions) at default-branch HEAD for OBS-P7-004,Cloudflare,2026-10-26T02:53:33Z,cloudflare/agents@321814b6c13f72cff82161e7eb20312574ac9b7a,inspected-code,New pin for the OBS-P7-004 re-read (A2 pin is PIN-020 fc7f59fb00e7); HEAD from git ls-remote; object fetched into the existing partial clone with HEAD unchanged; only packages/think/src/extensions/types.ts and manager.ts read
SRC-S4-002,https://github.com/vercel/ai,vercel/ai (sandbox backends and HarnessV1 network session) at default-branch HEAD for OBS-P7-004,Vercel,2026-10-26T02:53:33Z,vercel/ai@20c4031d1fc59aab54b67c16679e3981374690ab,inspected-code,"New pin for the OBS-P7-004 re-read (A2 pin is PIN-021 bc1a2e9879ce); four files read (sandbox-just-bash and sandbox-vercel network sessions, the Vercel policy manager, harness-v1-network-sandbox-session.ts); the hosted Vercel platform that enforces policy was not read"
SRC-S4-003,https://github.com/anthropics/sandbox-runtime,anthropics/sandbox-runtime at default-branch HEAD (decider protocol v1 for OBS-S1-004),Anthropic,2026-10-26T02:53:33Z,anthropics/sandbox-runtime@98a4016d27609ed34dd1fb43d23ed6efb6eeeb77,official-docs,"The then-current pin OBS-S1-004 asks for (A2 pin PIN-058 c40cf14a65d0, tag v0.0.81; 4 commits later, no newer release); docs/srt-proxy.md is byte-identical to the A2 pin by diff, so the note cites it at the A2 pin; docs only, decider-client.ts and proxy-only.ts not read"
SRC-S4-004,https://developer.apple.com/documentation/security/ksecattraccessiblewhenunlockedthisdeviceonly.md,kSecAttrAccessibleWhenUnlockedThisDeviceOnly,Apple,2026-10-26T02:59:37Z,undated Markdown export (copy: docs/planning/work/S4/pages/apple-ksecattraccessiblewhenunlockedthisdeviceonly.md),official-docs,"Symbol page; applies to the data protection keychain, which a Node process cannot use without signed entitlements (TN3137)"
SRC-S4-005,https://developer.apple.com/documentation/security/ksecusedataprotectionkeychain.md,kSecUseDataProtectionKeychain,Apple,2026-10-26T02:59:44Z,undated Markdown export (copy: docs/planning/work/S4/pages/apple-ksecusedataprotectionkeychain.md),official-docs,Symbol page only
SRC-S4-006,https://developer.apple.com/documentation/technotes/tn3137-on-mac-keychains.md,TN3137: On Mac keychain APIs and implementations,Apple,2026-10-26T02:59:44Z,revision history to 2026-09-24 (copy: docs/planning/work/S4/pages/apple-tn3137.md),official-docs,Technote; protected entropy file details are explicitly not API
SRC-S4-007,https://specifications.freedesktop.org/secret-service/latest/,Secret Service API Draft (index),freedesktop.org,2026-10-26T03:00:02Z,Secret Service 0.2 DRAFT; publication date shown 2026-10-19 (copy: docs/planning/work/S4/pages/freedesktop-secret-service.html),specification,"Draft specification; implementations (GNOME Keyring, KWallet) not read"
SRC-S4-008,https://specifications.freedesktop.org/secret-service/latest/ch01.html,"Secret Service API Draft, chapter 1 Introduction",freedesktop.org,2026-10-26T03:00:13Z,Secret Service 0.2 DRAFT (copy: docs/planning/work/S4/pages/freedesktop-ss-ch01.txt),specification,Draft
SRC-S4-009,https://specifications.freedesktop.org/secret-service/latest/ch10.html,"Secret Service API Draft, chapter 10 What's not included in the API",freedesktop.org,2026-10-26T03:00:13Z,Secret Service 0.2 DRAFT (copy: docs/planning/work/S4/pages/freedesktop-ss-ch10.txt),specification,Draft; the access-control statement is marked TODO-complete in the source
SRC-S4-010,https://learn.microsoft.com/en-us/windows/win32/api/wincred/nf-wincred-credwritew,CredWriteW function (wincred.h),Microsoft,2026-10-26T03:00:28Z,undated page (copy: docs/planning/work/S4/pages/ms-credwritew.txt),official-docs,API reference only; nothing run on Windows (Q-42)
SRC-S4-011,https://learn.microsoft.com/en-us/windows/win32/api/dpapi/nf-dpapi-cryptprotectdata,CryptProtectData function (dpapi.h),Microsoft,2026-10-26T03:00:28Z,undated page (copy: docs/planning/work/S4/pages/ms-cryptprotectdata.txt),official-docs,API reference only; nothing run on Windows (Q-42)
SRC-S4-012,https://www.sqlite.org/pragma.html#pragma_secure_delete,SQLite PRAGMA statements: secure_delete,SQLite,2026-10-26T03:00:35Z,current page (copy: docs/planning/work/S4/pages/sqlite-pragma.html),official-docs,Logical zeroing in the database file only; says nothing about physical media or copies
SRC-S4-013,https://www.sqlite.org/wal.html,Write-Ahead Logging,SQLite,2026-10-26T03:00:43Z,current page (copy: docs/planning/work/S4/pages/sqlite-wal.txt),official-docs,Sections 2 and 2.1 used
SRC-S4-014,man security (macOS 14.4 23E214; /usr/bin/security),security(1) manual page,Apple (local manual page),2026-10-26T02:58:37Z,macOS 14.4 (23E214),official-docs,"Local manual page read with MANPAGER=cat; extracted text kept outside the repository (/tmp, deleted)"
SRC-S4-015,docs/design/S4_artifacts/spike-egress-broker.md,S4 spike sheet: child-process egress broker with placeholder injection under macOS sandbox-exec,Heniochos S4,2026-10-26T03:09:45Z,spikes/S4-egress-broker/ (node: built-ins only; uncommitted WIP at measurement),measured-spike,"One macOS 14.4 arm64 host, Node v25.2.1 (not an LTS line); loopback mock upstream over plain HTTP; no TLS, Linux or Windows; three batches"
```

**findings.csv** (FND-S4-001 … FND-S4-020 new; then the 20 superseding rows of §9, claims copied verbatim from the latest rows)

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-S4-001,S4,major,srt's decider protocol v1 (framed req/verdict; proxy holds no policy; credential only via verdict; 5 s fail-closed timer; opaque tunnels refused) maps onto DecisionPoint through an adapter that pairs verdicts with broker credentials and turns ask into an immediate refusal,open,"F1, F2 (docs at pin, identical at srt HEAD 98a4016d2760; derivation); OBS-S1-004 readout","X1 (net.connect scope fields); L7 (AC-S4-13) (REQ-SEC-420, REQ-SEC-421, REQ-SEC-422)",docs/design/S4_credentials_egress.md#f1
FND-S4-002,S4,major,"Substituting a placeholder anywhere but one bound header slot (bodies, free headers, other routes) turns an allowlisted write API into a channel that stores the real secret where it can be read back into context; inject only in the bound slot, refuse misplaced placeholders, scrub responses",open,"F3 (srt substitutes in every header and in bodies), F4 (derivation; measured in the S4 spike: misplaced placeholders refused, reflections scrubbed, 0 leaks)","L7 (REQ-SEC-404, REQ-SEC-405, REQ-SEC-406)",docs/design/S4_credentials_egress.md#f4
FND-S4-003,S4,minor,"Codex's credential broker binds dummy values to destinations with scheme, port and path prefix, needs interception to inject over HTTPS, and offers Warn/Deny/Error for real credentials left in a child environment",open,F5 (code at pin),"L7 (REQ-SEC-403, REQ-SEC-409)",docs/design/S4_credentials_egress.md#f5
FND-S4-004,S4,minor,"Hosts that keep credentials out of agents converge on placeholder inside and injection at an egress point outside (H1 measured, Anthropic guidance, Cloudflare ContainerEgress, AI SDK request transformations at HEAD); Letta Code instead exports vault secrets to the harnesses it launches",open,F6,"H3 (ambient-credential list); L7 (REQ-SEC-410, REQ-SEC-411, REQ-SEC-412)",docs/design/S4_credentials_egress.md#f6
FND-S4-005,S4,minor,"OBS-P7-004 readout: Think's per-host extension network list is still a declaration (any non-empty list inherits the Worker's network) at cloudflare/agents@321814b6c13f; at vercel/ai@20c4031d1fc5 just-bash omits setNetworkPolicy, Vercel delegates it to the hosted platform, and the contract still treats a missing setter as a no-op",open,F7 (code at new pins),S2 (REQ-SEC-416),docs/design/S4_credentials_egress.md#f7
FND-S4-006,S4,major,"MCP 2026-07-28 makes the client an OAuth 2.1 client with PKCE S256 (refuse without code_challenge_methods_supported), RFC 8707 resource, issuer identity and RFC 9207 iss checks and issuer-keyed credentials; since the MCP client runs in the orchestrator, the broker must be the OAuth client and inject on a route bound to canonical resource and issuer",open,"F8 (specification at the A2 pin), F9 (derivation)",S7 (OAuth hand-off as principal.ask); L3 (MCP client library); L7 (REQ-SEC-425 to REQ-SEC-428),docs/design/S4_credentials_egress.md#f8
FND-S4-007,S4,major,Measured: an in-process broker and a per-call budget gate each stalled 15/30 sandboxed requests (up to about 210 ms) while the orchestrator event loop was blocked; a child-process broker with a lease-based gate stalled none,open,"F10 (S4 spike sheet §6.4, two paced batches, N = 30 per condition)","T3 (lease vocabulary and sizing); L7 (REQ-SEC-413, REQ-SEC-418)",docs/design/S4_credentials_egress.md#f10
FND-S4-008,S4,minor,"Measured: the broker hop adds 0.4-3.6 ms median per request on the spike host and the Seatbelt profile adds nothing measurable per request, so routing native model calls through the broker costs well under 1 % of a model call",open,"F11 (S4 spike sheet §6.4, §7; three batches)",X4; L7 (REQ-SEC-440),docs/design/S4_credentials_egress.md#f11
FND-S4-009,S4,major,"Measured on macOS: a sandboxed workload holding only a placeholder got the real key injected, could not read the keystore or connect directly, and every rule (token, method, path, dot segment, placeholder placement, slot, reflection, forward and CONNECT deny, ask then retry, gate refusal, broker death) behaved as designed in 3 of 3 batches with 0 leaks",open,F12 (S4 spike sheet §6.1-§6.3),S1r1 (Linux re-run); L7 (REQ-SEC-446),docs/design/S4_credentials_egress.md#f12
FND-S4-010,S4,minor,"macOS keychain custody through /usr/bin/security reaches only the file-based keychain, whose items the tool reads back without a prompt and which is itself a backed-up file; the data protection keychain needs signed entitlements; inside a deny-default profile the throwaway item was unreadable",open,"F13 (Apple TN3137 and symbol pages, security(1) manual page, S4 spike sheet §6.2)","X3; L7 (REQ-SEC-433, REQ-SEC-437, REQ-SEC-438)",docs/design/S4_credentials_egress.md#f13
FND-S4-011,S4,minor,"The Secret Service API mandates no access control and moves secrets over the session bus; Windows credentials and DPAPI blobs are bound to the user logon, so a separate-account sandbox is the strongest platform boundary",open,F14 (freedesktop draft; Microsoft Learn),"S1r1 (session-bus probe); X3 (REQ-SEC-438, REQ-SEC-439)",docs/design/S4_credentials_egress.md#f14
FND-S4-012,S4,major,"Crypto-erasure survives copies of the keystore file only if each erasure also retires the KEK that wrapped the destroyed key; S4 ratchets the KEK on every erasure, deletes under SQLite secure_delete with truncating checkpoints, never escrows the KEK by default and records escrow profiles as escrowPending",open,"F15 (SQLite docs), F16 (derivation over NIST SP 800-88r2 as quoted in R2 F13)",L6 (legal sufficiency; retention windows); L7 (erasure fixture) (REQ-SEC-429 to REQ-SEC-433),docs/design/S4_credentials_egress.md#f16
FND-S4-013,S4,major,"Only a separate custody process keeps secrets, KEKs and other scopes keys out of reach of admitted in-process code; the run process holding its own scope data key adds nothing it cannot already read, so no separate content-writer process is needed at C0",open,F17 (derivation); answers the supply-chain unit question (a),"X3 (revisit if semi-trusted code is admitted in-process) (REQ-SEC-402, REQ-SEC-434)",docs/design/S4_credentials_egress.md#f17
FND-S4-014,S4,minor,"Audited sandboxes inherit the parent environment, scrub it by name pattern, or read the working directory .env; only an allowlist with recorded names and a spawn-time fingerprint check is safe by default",open,"F18 (S1 F5, F12, F16; P2 F9)","L7 (REQ-SEC-408, REQ-SEC-409)",docs/design/S4_credentials_egress.md#f18
FND-S4-015,S4,minor,"A gateway is a route whose credential is the gateway's own key held by the broker; Heniochos never holds or forwards the gateway's upstream keys and prefers per-run or per-principal virtual keys; OBS-K4-007 stays open, re-owned to T3 and sharpened with custody facts",open,F20 (derivation over K4 F14 and §5),T3 (OBS-K4-007) (REQ-SEC-444),docs/design/S4_credentials_egress.md §7
FND-S4-016,S4,major,"The grant-token@1 per-run root and the server session key derive by HKDF from purpose-tagged keystore masters; minting and verification are MAC operations inside the custody process, so no child run, orchestrator or server router ever holds a root; masters are never escrowed and rotation revokes",open,"F21 (derivation over S3 F8, §5.7 and U4 §6.2)","W1 (verification through custody, refining S3 §5.7); L6 (server identity) (REQ-SEC-435, REQ-SEC-436)",docs/design/S4_credentials_egress.md#f21
FND-S4-017,S4,minor,"The Linux egress hop fits the native helper exec-boundary contract as an inherited-descriptor relay of the broker Unix socket; the broker itself stays a node: process, with a native broker as an ADR option",open,"F22 (derivation over L1 F19 and S1 F3, F25)",S1r1 (OBS-S4-003); X3 (REQ-SEC-419),docs/design/S4_credentials_egress.md#f22
FND-S4-018,S4,major,"Secret path inventory: of 28 enumerated paths to model context, tool results, child environments, logs, exports, the ledger and hosted participants, none places a raw long-lived secret in context or the ledger; one named principal-granted weaker mode reaches a child environment under output scanning, and user-pasted or newly minted secrets are recorded residuals",open,S4 §6 (derivation over F3-F18 and the spike),L7 (census); X2 (scenario S-e) (REQ-SEC-445),docs/design/S4_credentials_egress.md §6
FND-S4-019,S4,major,"A3's egress part should move from C1 to a minimal C0 (broker, route and tunnel modes, presets, misses through DecisionPoint), and a keystore part should be added, standalone-required because the ledger needs it without the broker",open,"S4 §4.14, §5.1 (S1 F21; FND-S1-008; R2 §4.3 Keystore seam)","X3; X4 (REQ-SEC-400, REQ-SEC-429)",docs/design/S4_credentials_egress.md §4.14
FND-S4-020,S4,minor,"Vocabulary: net.connect gains mode, methods, paths and query; secret.use gains exposure; EgressBasis is closed at @1; new event families egress.*, secrets.* and keystore.* and an extended ledger.erasure.applied need R2 deviation records",open,"S4 §3.9, §4.3, §4.6, §4.7, §5.8","X1 (REQ-SEC-417, REQ-SEC-423)",docs/design/S4_credentials_egress.md §4.3
FND-P2-003,P2,major,Default sandbox vocabulary must cover reads and network; DSH confines file writes only,accept,"Resolved by S4 §4.3 and §6 rows 3-4: egress compiles to deny by default (REQ-SEC-415, REQ-SEC-417) and credential stores and workspace credential files are read-forbidden in every profile; S1 part landed in S1 (REQ-SEC-100, REQ-SEC-105)",S1; S4 part landed at S4 §4.3 and §6 rows 3-4 (REQ-POS-209),docs/design/S4_credentials_egress.md §9
FND-P2-013,P2,minor,Child environments must be allowlisted; DSH uses a name-pattern denylist and reads cwd .env credentials,accept,"Resolved by S4 §3.3 and §6 rows 2-3: explicit environment allowlists with recorded names, imported secrets removed from the orchestrator environment, spawn refused on secret-carrying values, workspace files never a credential source (REQ-SEC-408, REQ-SEC-409)",S4 landed at S4 §3.3 and §6 rows 2-3 (REQ-POS-211),docs/design/S4_credentials_egress.md §9
FND-P7-006,P7,major,Declared-but-unenforced controls: Think extension per-host network lists are declarations only (blog implies enforcement); AI SDK setNetworkPolicy is optional and a silent no-op when absent,open,S4 part resolved by S4 F7 (OBS-P7-004 readout at cloudflare/agents@321814b6c13f and vercel/ai@20c4031d1fc5: still unenforced or optional) and §4.1: admission refuses egress grants the bound enforcer cannot hold (REQ-SEC-416); S2 part remains,S2; S4 part landed at S4 F7 and §4.1 (REQ-POS-811),docs/design/S4_credentials_egress.md#f7
FND-P7-009,P7,minor,Default policy and telemetry postures differ: AI SDK OPA adapter allows on no matching rule and records inputs/outputs by default; Cloudflare keeps trace content off by default; container Internet on by default,accept,"Resolved for S4 by S4 §3.7 and §4.4: participant network only through credential-injecting egress routes, deny by default; credentials never in participant compute (REQ-POS-812); S3 and T1 parts landed in their notes","S3, S4 part landed at S4 §3.7 and §4.4 (REQ-POS-812), T1 (REQ-POS-806, REQ-POS-818)",docs/design/S4_credentials_egress.md §9
FND-P9-013,P9,info,"Letta Code is also a meta-harness: it launches Claude Code, Codex app-server and opencode as external coding agents and exports vault secrets to them",accept,Resolved for S4 by S4 F6 and §3.7: no secret is exported to hosted participants or child harnesses except the recorded process-env weaker mode with output scanning (REQ-SEC-412); H1 part landed in H1,H1; S4 part landed at S4 §3.7 (REQ-SEC-412),docs/design/S4_credentials_egress.md#f6
FND-P10-011,P10,minor,"Onyx exposes its index via MCP with delegated, read:search-scoped, short-lived user credentials (documentation)",open,"S4 part resolved by S4 §3.6.3 and F19: OAuth token sets keyed by principal, issuer, client and resource; a run uses only its principal token sets; scopes recorded, never tokens (REQ-SEC-427); S7 part (OAuth hand-off UX) remains",S7; S4 part landed at S4 §3.6.3 (REQ-POS-1209),docs/design/S4_credentials_egress.md#f19
FND-S1-001,S1,major,srt library leaves network unrestricted when network.allowedDomains is absent and returns the command unwrapped when no rule is configured; only its CLI sample config is deny-all,accept,Resolved for S4 by S4 §4.3: the compiled egress policy has default deny as its only value and no allow-all or global wildcard (REQ-SEC-415); S3 part landed in S3 (REQ-SEC-215),S3; S4 part landed at S4 §4.3 (REQ-SEC-100; REQ-SEC-101; REQ-SEC-415),docs/design/S4_credentials_egress.md §4.3
FND-S1-008,S1,major,"srt, Codex and Kilo converge on kernel-admits-only-the-proxy-hop plus host-side destination policy; a minimal egress proxy is needed at C0 for default-on network denial with any allow-list",open,S4 part resolved by S4 §4.4 and §4.14: a minimal child-process egress broker at C0 (route and tunnel modes; misses through DecisionPoint) behind a kernel that admits only the broker hop; measured on macOS (S4 F10-F12); the A3 parts.csv egress tier change goes to X3 and X4,S4 part landed at S4 §4.4 and §4.14; X3 and X4 (A3 parts.csv egress tier) (REQ-SEC-105; REQ-SEC-106),docs/design/S4_credentials_egress.md#f12
FND-S1-011,S1,minor,srt's in-process proxy shares the caller's event loop: a synchronous spawn stalled every proxied request in the spike,accept,Resolved by S4 F10 and §4.4: measured stalls of an in-process broker and of a per-call gate (15/30 requests up to about 210 ms with a blocked orchestrator loop) against none for a lease-gated child-process broker; REQ-SEC-418 and REQ-SEC-413,S4 landed at S4 §4.4 (REQ-SEC-106; REQ-SEC-418),docs/design/S4_credentials_egress.md#f10
FND-L1-019,L1,major,Native helpers: std-first Rust executables behind an exec boundary (argv plus policy descriptor; self-restrict then execve; reserved exit status and typed refusal; versioned protocol; digest not overridable); PTY in the helper; no N-API addon for enforcement or PTY,accept,Resolved for S4 by S4 F22 and §4.4: the Linux egress hop is the native helper inherited-descriptor relay under the exec-boundary contract; the broker stays a node: process (REQ-SEC-419); S3 and K3 parts landed in their notes,S3; S4 part landed at S4 §4.4 (REQ-SEC-419); K3 (REQ-PLAT-107; REQ-PLAT-108; REQ-PLAT-109; REQ-PLAT-110),docs/design/S4_credentials_egress.md#f22
FND-R2-013,R2,major,"Crypto-erasure is compatible with an append-only, hash-chained ledger only if captured content never enters the chained record, is encrypted from its first write under a per-scope key and is referenced by a keyed digest (NIST SP 800-88r2 §3.2.2 pre-condition); measured on SQLite and Postgres: all content reads erased, chain and metadata projections intact",open,"S4 part (keystore) resolved by S4 §5.2-§5.4: KEK hierarchy, secure_delete and truncating checkpoints, KEK ratchet on every erasure, recorded backup profiles with escrowPending (REQ-SEC-429 to REQ-SEC-433); L6 and E5 parts remain",L6 (legal sufficiency; retention defaults); S4 part landed at S4 §5 (keystore); E5 (dataset scopes); T1 (export),docs/design/S4_credentials_egress.md#f16
FND-H1-004,H1,major,"Credential mediation works end to end: placeholder key in the participant, real key injected by the host egress broker; the participant probes fixed ambient token paths that the box makes unreachable",open,"S4 part resolved by S4 §3.7 and §6 row 18: the egress-broker contract (placeholder, broker base URL, ambient-credential forbids, credentialSource from the broker log; REQ-SEC-410, REQ-SEC-411); S2 part remains","S4 part landed at S4 §3.7; S2 (REQ-HST-112, REQ-HST-113)",docs/design/S4_credentials_egress.md §3.7
FND-H1-005,H1,major,Participant-reported usage equals the broker's list-price meter on completed turns (Claude SDK 48/48) but ACP reports zero for cancelled and compaction turns; usage needs two channels with provenance,open,"S4 part resolved by S4 §3.7: one egress-channel UsageRecord per brokered call, partial metering of aborted calls, unknown fields at the reservation (REQ-SEC-414); T3 part remains","T3; S4 part landed at S4 §3.7 (REQ-HST-130, REQ-HST-131)",docs/design/S4_credentials_egress.md §3.7
FND-H1-015,H1,major,"Hosted Codex app-server is governable through the box, broker and approval server requests only under approvalPolicy untrusted (on-request under an external sandbox asks nothing); decline blocks 3/3; turn/interrupt ends the turn in 15-19 ms but leaves an approved running command alive 3/3; tokens-only usage equals the broker in 21/22 runs (one post-interrupt report missed the crossing call); Codex reads AGENTS.md up to the enclosing .git unless stopped",open,S4 part resolved by S4 §3.7 and §4.7: Codex model traffic through a broker route with the placeholder in authorization; the participant own outbound fetches are refused and recorded; S7 and H3 parts remain,"S7; S3; S4 part landed at S4 §3.7 and §4.7; H3 (REQ-HST-114, REQ-HST-124, REQ-HST-125, REQ-HST-137, REQ-HST-138)",docs/design/S4_credentials_egress.md §3.7
FND-H1-022,H1,major,Derivation: the egress broker is the only point where a host can enforce a pre-call budget on a black box; pre-call budget policies are admissible only for broker-carried traffic,open,"S4 part resolved by S4 §3.7: lease-based pre-call gate at the broker, provider-shaped 403 refusal with heniochos-refusal, refusal-loop guard (REQ-SEC-413); T3 part remains","T3; S4 part landed at S4 §3.7 (REQ-SEC-413); K1 (REQ-HST-132, REQ-HST-136)",docs/design/S4_credentials_egress.md#f10
FND-S3-005,S3,major,"Declared-but-unenforced authority silently widens (Cloudflare extension network lists, srt absent fields, DeepSeek Harness ctx.get, open reads under opaque exec); Heniochos compiles grants into monitor table, sandbox profile and egress policy at once and refuses unenforceable combinations at admission",open,S4 part (egress policy) resolved by S4 §4.3-§4.4: absent fields deny; HTTP rules only where observable; unenforceable egress grants refused at admission (REQ-SEC-415 to REQ-SEC-417); S2 part remains,"S3; S1, S2 (profile input and per-dimension probe); S4 part landed at S4 §4.3-§4.4 (egress policy) (REQ-SEC-215, REQ-SEC-216)",docs/design/S4_credentials_egress.md §4.3
FND-S3-008,S3,minor,"Attenuable bearer tokens (macaroon-style chained MACs with caveats) are needed only where authority crosses a process (C1); in-process grants stay a per-run table; the ledger, not the token, is the source of truth",open,"S4 part (root key custody) resolved by S4 §5.5: per-run grant-token@1 roots HKDF-derived from a keystore master, minted and verified only inside the custody process, never escrowed (REQ-SEC-435, REQ-SEC-436); W1 part remains",S3; W1; S4 part landed at S4 §5.5 (root key custody) (REQ-SEC-229),docs/design/S4_credentials_egress.md#f21
FND-S3-013,S3,major,"Hosted black boxes are governed only through the box, the egress broker, mapped permission requests and the interrupt-and-kill path; admission checks policy against the fidelity record and refuses pre-execution rules nothing can enforce; observed downgrades revoke decision-point-dependent grants",open,"S4 part (the egress broker) resolved by S4 §3.7: placeholder credentials, per-provider routes, lease gate, provider-shaped refusal and per-call usage for hosted participants; H3 and S7 parts remain","H1, H3 (mappings, annotations); S7; S4 part landed at S4 §3.7 (REQ-SEC-230 to REQ-SEC-237)",docs/design/S4_credentials_egress.md §3.7
FND-S3-016,S3,major,"At C0 authority promises bounded impact, not injection resistance: egress denied by default, confined writes, the floor and principal-only boundary crossings; text-to-text attacks, exfiltration to allowlisted destinations and malicious code for later execution remain outside the bound",open,"S4 part (per-destination rules) resolved by S4 §4.3: method, path and query rules on route destinations; read-only registry and code-host presets; credential-minting paths excluded (REQ-SEC-442, REQ-SEC-443); S5, K6 and X2 parts remain",S5 (C2); S4 part landed at S4 §4.3 (per-destination rules); K6; X2 scenario S-e (REQ-SEC-238),docs/design/S4_credentials_egress.md §4.3
FND-S3-018,S3,minor,"Reading or exporting captured content is a principal action decided under a principal subject, never held by runs; content-bearing exports are recorded decisions at C0, non-owner reads at C1 in P-audit; answers R2 open question 9's authority half",open,"S4 part (key custody) resolved by S4 §5: KEK hierarchy, custody process, ratchet and backup profiles; the keystore releases a scope key for reading only to the reader an authority decision names (REQ-SEC-429 to REQ-SEC-434); L6 part remains","L6, U4 part landed at U4 §6.5 (C1 reads); S4 part landed at S4 §5 (key custody); R2 (P-audit) (REQ-SEC-209, REQ-SEC-241)",docs/design/S4_credentials_egress.md §5
```

**observation-obligations.csv** (two satisfied, two superseding open rows, four new)

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-S1-004,"What does srt's decider protocol v1 (docs/srt-proxy.md L41-L329) define, and can Heniochos's authority DecisionPoint serve as the decider?",S4,S4 start,Read docs/srt-proxy.md L41-L329 at the then-current srt pin; map messages to DecisionPoint,REQ-SEC-105 design,"S4 note §4.5 and §10; F1, F2 (docs/srt-proxy.md read in full at anthropics/sandbox-runtime@98a4016d2760, byte-identical to the A2 pin; DecisionPoint serves as the decider through the EgressDecider adapter)",satisfied
OBS-P7-004,"Does Think enforce per-host network permissions for extensions, and does any AI SDK sandbox backend implement setNetworkPolicy?",S4,S4 start,Re-read packages/think/src/extensions/types.ts and the sandbox-vercel / sandbox-just-bash implementations at then-current pins,S4 egress design,S4 note F7 and §10 (re-read at cloudflare/agents@321814b6c13f and vercel/ai@20c4031d1fc5: Think per-host lists still unenforced; just-bash omits setNetworkPolicy; Vercel delegates to its platform; missing setter still a no-op),satisfied
OBS-K4-007,"Do LiteLLM, agentgateway and Portkey's gateway expose per-response cost, allow retries and fallbacks to be disabled per request, and report the routed upstream, as their docs say; can each issue a per-run virtual key with a spend cap and expiry from its admin API; and does any return an upstream key in an error or log line?",T3 (with L7 for the conformance fixtures),C1 gateway work,"measured-spike per gateway (local Docker) on text, tool, 429 injection; licence files read at a pinned commit",REQ-KRN-321; REQ-KRN-322,"K4 note §5; S4 note §7 (gateway credential custody); re-owned at S4 from ""S4 with T3"" to T3 because S4 closes with its note and has no paid allocation, and T3 owns cost and budgets for the C1 gateway work",open
OBS-H1-005,"How do the first-class adapters behave under Codex granular approvals, turn/steer, thread/resume and thread/compact/start, and how does each participant react when the egress broker's pre-call gate refuses a call (typed failure, retry loop, silent stop)?",L7 (conformance kit; gate contract landed at S4 §3.7),Build round 2,"Live runs N>=3 per first-class adapter on the H1 toy task with the gate set below the next call estimate; transcripts and egress logs; assert the S4 §3.7 refusal contract (403 provider-shaped body, heniochos-refusal header) and record whether the refusal-loop guard (interrupt after the third same-reason refusal in a turn) fires",REQ-HST-125 and REQ-HST-132 acceptance,docs/design/L7_*.md,open
OBS-S4-001,"Do npm, pnpm, pip and git honour a broker route base URL for every request they make (metadata, tarballs, redirects), and which requests leave the route for a tunnel?",L7 (with U2 for the reference agent),Build round 1 (C0 live core),Fixture runs of install and clone commands through route and tunnel modes on macOS and Linux; broker records listing every request by mode; N>=3 per manager,REQ-SEC-442 and REQ-SEC-443 live acceptance (read-only registry preset),docs/design/L7_test_strategy_ci.md,open
OBS-S4-002,"What are the egress broker's resident size, upstream TLS handshake cost and streaming-scrub latency for SSE model responses?",L7 (performance regression benchmark),Build round 1,Local benchmark with a TLS mock upstream streaming SSE; N>=5 per condition with warm-ups discarded; RSS sampled,REQ-SEC-406 and REQ-SEC-440 non-functional targets,docs/design/L7_test_strategy_ci.md,open
OBS-S4-003,"On a Linux kernel with user namespaces, does the native helper's inherited-descriptor relay carry the broker hop with no direct network, and are the session bus, other Unix sockets and other processes' memory and environment unreachable from the placement?",S1r1,S1r1 run,"The S4 spike probe set ported to the Linux backend on S1r1 runner; probe outcomes and per-request overhead, N>=5 per condition",REQ-SEC-419 and REQ-SEC-438 live acceptance on Linux,docs/research/S1r1_linux_enforcement.md,open
OBS-S4-004,"How long do keystore destroy and the KEK ratchet take at 10^3 to 10^4 live keys, and does a byte scan of keys.db, its WAL and shm after destroy and checkpoint find any copy of the destroyed wrapped key?","L7 (erasure fixture, Q-48)",Build round 1,Erasure fixture timings N>=5 per size; byte scans; pre-erasure keystore copy decryption attempt,"REQ-SEC-430 and REQ-SEC-431 acceptance; AC-S4-14, AC-S4-15",docs/design/L7_test_strategy_ci.md,open
```

**resource-log.csv**

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
S4,elapsed_minutes,49,,actual,"S4 worker wall clock from the first heartbeat (2026-10-26T02:49:56Z) to the last check (2026-10-26T03:38:42Z), from docs/planning/work/S4/progress.md; includes the local spike (three batches, $0)",2026-10-26T03:38:42Z
S4,inference_usd,,USD,not-measured,"No model or provider call in S4: the spike used a local mock upstream only; S4 has no paid allocation (Q-17)",2026-10-26T03:38:42Z
```
