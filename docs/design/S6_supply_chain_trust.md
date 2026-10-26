# S6 — Extension supply-chain trust

**Stream:** S · **Kind:** design
**Researched:** 2026-10-26
**Author:** S6 worker (wave 3, `synthesize-spec mode=run`, fresh context; Opus 5.5 XHigh per Q-38)
**Ledger rows covered:** S6
**Allocated REQ range:** REQ-SEC-300 … REQ-SEC-399
**Pins:**
- Code and docs at A2 manifest pins (shared partial clones, HEAD checked equal to the pin before reading; working-tree reads only):
  - `aaif-goose/goose@9920efa16d078777a4d9715b2f00d8800a4da188` (A2 PIN-030; `~/heniochos-audits/aaif-goose__goose`): extension malware check, stdio extension spawn, extension environment deny-list, allowlist guide, `AGENTS.md`.
  - `earendil-works/pi@22dc6c26f3c530e11b8cc40443ecdce2b3c84116` (A2 PIN-005; `~/heniochos-audits/earendil-works__pi`): project trust code and security and packages docs.
  - `openai/codex@c465563aa9626d99420062135b187d299f904f81` (A2 PIN-017; `~/heniochos-audits/openai__codex`): hook command runner, plugin hook trust and plugin fingerprint.
  - `QwenLM/qwen-code@82bd240ad0d31fd1d3a83dd803625118019ba35d` (A2 PIN-009; `~/heniochos-audits/QwenLM__qwen-code`): extension manager install path and npm downloader.
  - `langchain-ai/deepagentsjs@3f2460333e24a1b15857c2e172c6c191cdbcc690` (A2 PIN-013), `microsoft/agent-framework@08851e69d722b0e0961c08eecf8575db995f0172` (A2 PIN-015) and `pydantic/pydantic-ai@1935d2890277761d3d406c44ba4b2e8da808b23f` (A2 PIN-011; the in-repo Pydantic AI Harness docs): skills loaders (targeted reads for the Q-33 rows routed to S6).
  - `agentskills/agentskills@69ef37e9424c0a7ea9dd2293b559e43ec8176379` (A2 PIN-072, spec-pin; cloned by `clone-pins.sh --repo agentskills/agentskills` during this unit): `docs/specification.mdx`.
- New pins proposed by this unit (default-branch HEAD at the probe instant; `SRC-S6-001` … `SRC-S6-005`; clones created `--filter=blob:none --no-checkout`, then detached at the SHA):
  - `modelcontextprotocol/registry@e47b29ec6091a4b05969d9f755a024529ee2b5b3` (HEAD at 2026-10-26T02:08:05Z; latest tag `v1.8.4`; `~/heniochos-audits/modelcontextprotocol__registry`).
  - `modelcontextprotocol/servers@ef9808f71090d0db3eda99e2af2ba78f1086f4fb` (HEAD at 2026-10-26T02:10:27Z; `~/heniochos-audits/modelcontextprotocol__servers`).
  - `github/github-mcp-server@f38526264abb14961b32cea386e38ec6d3cf674f` (HEAD at 2026-10-26T02:10:27Z; `~/heniochos-audits/github__github-mcp-server`).
  - `endojs/endo@ebc7904d87b130922a6ead072075420d507843e4` (HEAD at 2026-10-26T02:17:14Z; `~/heniochos-audits/endojs__endo`).
  - `LavaMoat/LavaMoat@8abaa9ba4b44277824797da88255bf24f06654f8` (HEAD at 2026-10-26T02:17:14Z; `~/heniochos-audits/LavaMoat__LavaMoat`).
- Specifications and official docs fetched (single-point stamps; `SRC-S6-006` … `SRC-S6-022`; the spike sheet is `SRC-S6-023`): Claude Code plugin docs (marketplaces, marketplace reference, plugin security); npm docs (provenance statements, ECDSA registry signatures, `npm publish` v11); SLSA v1.1 levels and v1.2 "Verifying artifacts"; TUF specification 1.0.37; Sigstore overview; OSV `POST /v1/query`; OpenSSF malicious-packages README; Node.js v26.12.1 `vm` docs; TC39 Compartments proposal README; GitHub REST pull-request endpoints; git-push manual (2.55/2.56); IETF `draft-ietf-httpapi-idempotency-key-header-08`.
- Standards rows used: MCP `2026-07-28` (`modelcontextprotocol/modelcontextprotocol@5f5440bb26a6`, via K3 F15) and Agent Skills (`agentskills/agentskills@69ef37e9424c`) from `docs/research/A2_artifacts/standards-pins.csv`.
- Packages (spike `spikes/S6-npm-provenance/`, registry `dist.shasum` in hex): `@modelcontextprotocol/client@2.3.1` 3220735690d1f1609f77dfff8b969714c1da9dc7; `@modelcontextprotocol/server-filesystem@1.0.0` af4d1b4851ffe0c394c6e1ac5135f2b4c3318508; `@modelcontextprotocol/ext-tasks@0.2.2` cd0af32a65236a99c437953d88ec9f437f5a29b7; `typebox@1.4.2` 9c4ac1372ef8d21d345c6bd42d4ca22ba8d91940; `yaml@2.9.1` c16233fb31944e705cfefaff38795587f57588ce; `@cedar-policy/cedar-wasm@4.13.0` ad216e17a4a23888ff7912784b26c5018000206d; `quickjs-emscripten@0.32.0` cd115a3a77ef66cae1ef91f72949766fffec58b8; `@anthropic-ai/sandbox-runtime@0.0.80` 690915b769e9869fb105d7cca9741b47435e0358; `zod@4.6.7` e806cf64a7f4e37635ce9f2f52c04c3766f75e5b.
- Accepted notes read at the anchors the dispatch named (no whole-note reads): S3, K7, K3, U1, R3, L1, H1, P2, P3, P4, P4r1, P6, P9; the Q-33 completeness record. Registers: the 11 routed findings and OBS-R3-004 (last row per id).

**Confidence overall:** medium-high for the trust model's shape, which rests on code read at pins for five incumbents' trust mechanisms, on two specifications' threat models (SLSA, TUF) and on a local measurement of npm signature and provenance coverage; medium for the admission-mapping table, which rests on documentation and code reads but on no live call against any target; low for anything about update cadence or consent fatigue, which nothing here measured.

---

## 0. Scope, method and how to read this

- **Unit.** S6 designs the A3 part `trust` (Authority plane; `docs/design/A3_artifacts/parts.csv` row `trust`: standalone-proposed, depends on `contracts` and `authority`, tier C1, package `<scope>/trust`; U1 `packages.csv` row `trust`). It owns five things, each a part section:
  1. **S6-A, the trust model and the admission record (§3):** principals, sources, artifact identity, verification evidence, the `heniochos/admission@1` record that in-process placement references, trust domains for component hosts, and the admission store.
  2. **S6-B, the install and update flow (§4):** the state machine discover → resolve → pin → verify → consent → admit → load → update and re-consent → revoke or quarantine, with the Q-47 exception for security releases.
  3. **S6-C, the four extension kinds (§5):** plugins, MCP servers, skills and packages, in one matrix of identity and pin, verification, placement, authority, audit record, update and revocation.
  4. **S6-D, MCP server admission (§6):** the admission record for MCP servers, the annotation-to-effect-class mapping it unlocks, admitted probes and forwarded idempotency keys, and the admission-mapping table that discharges OBS-R3-004.
  5. **S6-E, project trust and the seam to L3 (§7).**

  Also delivered: self-modification through admitted package versions (§8), the Hardened JavaScript assessment (§9), routed-finding dispositions (§10), the obligation readout (§11), theses and outline obligations (§12).
- **Not S6's.** The capability vocabulary and the monitor (S3, accepted); the placement classes and the plan (K7, accepted); the MCP client (K3, accepted); package boundaries and versioning (U1, accepted); the effect lifecycle (R3, accepted); distribution channels and whether a registry is needed (U5); the dependency, licence and CI policy for Heniochos's own dependencies (L3); skill semantics and memory (K5); the promotion pipeline (I1); consent and approval UX (S7); credential custody and the egress proxy (S4); injection defence (S5). Each is named where S6 touches it.
- **Decisions in force.** Q-6 and Q-47 (curated dependencies, licence allowlist, 7-day release-age floor, security releases exempt after a recorded review); Q-41 (C0 sandbox on and fail-closed; weaker modes only as named, granted, recorded capabilities); Q-20 and Q-21 G1-3 and G1-6 (library of parts; product on public APIs with deny-first defaults in compositions; declarative definitions are the source of truth); Q-34 and Q-35 (Helix positioning-only; copying from OSI code carries its licence); Q-27 and Q-40 (closed products docs-only); Q-46 (Node LTS, core on `node:` APIs; native helpers by ADR); Q-48 (captured content encrypted under per-scope keys in a separate keystore); Q-17 (S6 has no paid allocation).
- **Method.** Design synthesis over the accepted notes at their anchors; primary reads of the trust mechanisms the accepted notes did not cover (goose's malware check and allowlist, pi's project trust, Codex's plugin hook trust and hook runner, Qwen Code's extension installer, three skills loaders); official docs for Claude Code plugins (closed source, docs-only), npm provenance and registry signatures, SLSA, Sigstore, TUF and OSV; the MCP Registry, the MCP reference servers and GitHub's MCP server at new pins; Hardened JavaScript (SES, LavaMoat, TC39, Node `vm`). One local, $0 spike (`spikes/S6-npm-provenance/`, sheet `docs/design/S6_artifacts/spike-npm-provenance.md`). No subagent tool was offered in this session, so every read is this worker's own. The read log with stamps is `docs/planning/work/S6/progress.md`.
- **Vocabulary.** An **extension** is any third-party artifact that changes what a Heniochos run can execute or what enters its context: a *package* (npm code providing components), an *MCP server*, a *skill* (Agent Skills directory) or a *plugin* (a bundle of the other three plus hooks and definitions). An **artifact digest** is the content digest of what is executed or loaded. An **admission** is a recorded principal decision that a given artifact digest may be placed, with a given scope and authority request. **Trust** in this note means admission, never authority: an admitted extension still holds no grant (S3 §3.6, K7 §5.4 rule 4).
- **Confidentiality.** No proprietary prior-project material was used. Every lesson is supported by a cited public source or a written derivation.

## 1. Summary

1. **Brief question 1 — pinning, verification, sandboxing and audit (§3–§6).**
   - **Pinning is by content digest, never by name, range, tag or path.** Every extension is identified by the digest of what runs: the registry tarball integrity for packages, the bundle tree digest for skills and plugins, the binary or package digest for stdio MCP servers, and the URL origin plus OAuth issuer for HTTP MCP servers (F2, F6). Version ranges, `@latest`, git tags and directory paths are resolution inputs that the resolver turns into a digest before anything else happens.
   - **Verification has four layers; integrity is mandatory for every artifact and a registry signature wherever the registry offers one.** (a) Integrity: the fetched bytes match the pinned digest, re-checked at load (verify at use). (b) Registry signature, where the registry offers one (npm signs `name@version:integrity`); a missing or invalid one refuses. (c) Provenance (SLSA provenance through Sigstore) where present, checked against *expectations* fixed at first admission (expected source repository and builder); a later version that drops provenance or names another source is a re-consent event. (d) A malware-feed check (OSV `MAL-*`), recorded. The spike found registry signatures on 122 of 122 locked packages but provenance on only 19 of 122 (7 of 9 top-level), and showed that `npm audit signatures` does not notice a changed installed file while a load-time tree digest does, at about 70 ms for 41 MB (F7, F8).
   - **Placement follows trust, and extension code never runs outside the sandbox.** Every audited system runs extension code with the host's authority, either in process or as child processes outside its own sandbox; Claude Code's documentation says plugin hooks, monitors and MCP and LSP servers run outside its sandbox (F1). Heniochos keeps K7's rule: `in-process` only for first-party code and for third-party code admitted at an exact digest; every other executing extension runs as a `component-host` or `sandboxed-exec` placement, or as an MCP stdio server, under a profile compiled from the run's grants (S3 §4.8). Hardened JavaScript compartments do not add a placement class (F12, §9).
   - **Audit is on the ledger.** A `trust.*` namespace records verification, consent, admission, load-time verification, revocation and quarantine; every run's `compose.plan.bound` names the admissions its in-process components rely on (§3.8).
2. **Brief question 2 — project trust and L3 (§7).** Project trust is not a boolean per directory. pi gates *loading* of repository resources by a path-keyed decision that later content changes do not reopen, and says project trust is not a security boundary (F4). Heniochos splits it into three rules: (a) repository layers only tighten authority, sandbox and budget, always, whatever trust says (S3 §3.6; H1 F3); (b) repository-supplied *executable or code-bearing* resources (extensions, MCP server configurations, hooks, skills with scripts, package declarations) are admitted per content digest, so a `git pull` that changes them reopens consent; (c) repository *instructions and context* are untrusted input under S5, never a trust decision. **The L3 seam** is one verification engine and one evidence record shared by L3's CI checks for Heniochos's own dependencies and S6's run-time admissions; the policies differ (L3 decides the licence allowlist and the floor for Heniochos's distribution; operators decide them for their extensions). L3 has not run, so the seam is defined here and its policy questions are routed (§7.4; open question 4).
3. **The admission record (K7 open question 11, U1 open question 8; §3.4).** `heniochos/admission@1` is a content-addressed record naming the subject (kind, coordinates, artifact digest), placement, scope (machine, user, workspace, definition), the capability summary digest over every executable surface, the authority the extension *requests* (never grants), MCP tool mappings, verification evidence, provenance expectations, the deciding principal and approval class, and a status (`active`, `superseded`, `revoked`, `quarantined`). In-process placement references it by id; the compiler refuses a missing, non-active or digest-mismatched record (K7 REQ-KRN-216).
4. **Trust domains (K7 open question 11; §3.5).** A trust domain is one admitted artifact digest (with its own installed dependency closure) under one compiled grant profile. Two different packages never share a component-host process, because code in one process can tamper with anything else in it. An operator may declare a wider domain (several artifacts from one verified publisher), recorded as such.
5. **MCP server admission (K3 open question 9; §6).** The record keys a stdio server by its configured id plus package and binary digests, and an HTTP server by its configured id plus URL origin, TLS server name and OAuth issuer. MCP annotations are author claims, so admission maps them to effect classes only through the record, per tool, with a ceiling the record states; it also maps idempotency (mode and key field), probes (tool, matching rule, consistency) and extra capability kinds. OBS-R3-004 is **satisfied** by an admission-mapping table for the C0 and C1 targets (MCP reference servers, GitHub's MCP server and REST API, git remotes, the npm registry, keyed HTTP APIs), read at pins or in docs; no C0 target forwards an idempotency key, every documented probe against a hosted service is `eventual`, and only probes against local targets are read-your-writes, by derivation (§6.5).
6. **Self-modification (§8).** A learned or agent-written change to harness code is a candidate package version: it is built, verified and admitted like any other package by a principal, takes effect only in a new run, and is never loaded into the run that wrote it (P9 F16, F30; K7 §5.4 rule 5). The promotion gates are I1's.
7. **Q-47 for extensions (§4.4).** Extension updates obey the 7-day floor. A release flagged as a security fix may be admitted earlier after a recorded review (the advisory, the release notes, and a checksum or provenance check against the record's expectations); the review is a principal action, and any change to the capability summary still needs re-consent.
8. **Q-48 for extensions (§3.9).** Extensions get no keystore access. Out-of-process placements get no keystore path and no key material (S3 invariant 2). In-process admitted code is part of the run's trusted computing base and can in principle read process memory, so in-process admission of third-party code is an operator-scope decision that says so, and the record cannot widen it.
9. **Outputs.** 20 findings (F1–F20); REQ-SEC-300 … REQ-SEC-343 (44 ids); 11 routed findings dispositioned, with S6's part resolved in all 11 (7 superseding rows close the finding, 4 stay deferred for other units' parts; two route items onward to K5); OBS-R3-004 satisfied; two new obligations; 23 new sources (five new repository pins); one spike. No operator ruling is required; one posture default (the malware-feed outage rule) is stated with its alternative for S7 (§4.3).

---

## 2. Evidence findings

Findings that rest on accepted notes cite the finding that read the code or ran the measurement. Findings that rest on this unit's reads cite pinned lines, fetched pages or the spike sheet. Retrieved windows for pinned reads are bracketed by heartbeats in `docs/planning/work/S6/progress.md` (Q-30); web fetches carry their own stamps.

### F1 — Every extension system audited runs extension code with the host's authority, and even products with a sandbox run extension processes outside it

**Claim:** Extension code runs either in the host process or as child processes that the host's sandbox does not cover: Claude Code documents that plugin hooks, monitors and MCP and LSP servers run outside its sandbox; Codex spawns hook commands through the user's login shell with no sandbox wrapping in its hooks crate; goose spawns stdio extensions directly unless a container is configured; and pi, OpenClaw, DeepSeek Harness, Kilo, Letta and Hermes load extension code in process.
**Status:** VERIFIED
**Evidence class:** official-docs; inspected-code; local-measurement
**Evidence:**
- Claude Code (docs-only, Q-27): https://code.claude.com/docs/en/plugins/security.md: "A Claude Code plugin you install can execute arbitrary code on your machine with your user privileges"; "Claude Code's permission rules and sandbox cover the tool calls Claude makes, not the code a plugin runs by itself"; "Claude Code runs hooks, monitors, MCP servers, LSP servers, and the processes a mod starts outside the sandbox"; auto-update "can change on disk" the files you reviewed.
- Codex: `openai/codex@c465563aa962:codex-rs/hooks/src/engine/command_runner.rs#L242-L251` (the hook command is built and spawned) and `openai/codex@c465563aa962:codex-rs/hooks/src/engine/command_runner.rs#L406-L424` (the default program is the user's shell with `-lc`). `grep -rn -i sandbox codex-rs/hooks/src` at the pin printed nothing (local-measurement; closes P6 F22's open counter-evidence for the hooks crate).
- goose: `aaif-goose/goose@9920efa16d07:crates/goose/src/agents/extension_manager/stdio.rs#L14-L38` (the stdio command is spawned directly, or through `docker exec` when a container is configured).
- In-process loaders: P3 F13 (pi), P3 F27 (OpenClaw: "treated as trusted code"), P2 F13 and F15 (DeepSeek Harness; its `node:vm` runner "is not a security boundary"), P4r1 F16 (Kilo), P9 F16 (Letta mods), P9 F9 (Hermes: plugins and skill scripts in the host process).
**Retrieved:** 2026-10-26T02:07:57Z (Claude Code page); pinned reads 2026-10-26T02:05:51Z–02:07:19Z; notes 2026-10-26T02:01:27Z–02:05:35Z
**Counter-evidence:** goose's container option and Codex's sandbox for model tool calls show that both products *can* confine processes; they do not apply it to extension processes by default. A sandbox wrapper for Codex hooks outside `codex-rs/hooks/src` was not searched for.
**Implication for the spec:** The boundary for extension code is placement, not the extension's good behaviour. Every process an extension starts (hooks, MCP stdio servers, LSP servers, skill scripts, component hosts) runs under the run's sandbox with a profile compiled from the run's grants (S3 §4.8, per placement), and in-process placement is reserved for admitted code (§3, §5). REQ-SEC-300, REQ-SEC-301.
**Outline delta:** EXTENDS OL-008 (sandboxing covers extension-started processes, not only model tool calls); CONFIRMS K7 F8.

### F2 — Content-pinned trust ships only in pieces; most incumbents pin by name, version range, tag or directory, which lets the executed code change without a decision

**Claim:** Codex re-hashes a plugin bundle before every hook execution and refuses when it differs from the approved hash; Claude Code refuses an archive whose sha256 differs from its pin and refuses a commit other than the one its community catalog pins; Gemini CLI re-asks when a repository agent file's hash changes. Elsewhere identity is a name: pi pins npm versions and git tags (tags can move), Kilo resolves bare plugin names to `@latest`, and Qwen Code's npm installer resolves `latest` when no version is given and never checks the tarball against the packument's digest.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:**
- Codex: `openai/codex@c465563aa962:codex-rs/hooks/src/engine/command_runner.rs#L221-L240` (trust verified before each run; failure is `trust_error`); `openai/codex@c465563aa962:codex-rs/hooks/src/engine/plugin_trust.rs#L28-L49` and `openai/codex@c465563aa962:codex-rs/hooks/src/engine/plugin_trust.rs#L51-L69` ("plugin contents changed; hook approval required"); `openai/codex@c465563aa962:codex-rs/hooks/src/engine/plugin_fingerprint.rs#L1-L5` and `openai/codex@c465563aa962:codex-rs/hooks/src/engine/plugin_fingerprint.rs#L37-L47` (a sha256 tree hash that skips `__pycache__`, `.venv`, `*.pyc` and `*.egg-info`: "This detects source changes, not tampering inside those runtime artifacts").
- Claude Code: https://code.claude.com/docs/en/plugins/marketplace-reference.md (plugin `sha` "a full 40-character lowercase commit SHA"; archive `sha256`: "Claude Code refuses a download that doesn't match"; npm source "unpacked without running install scripts"); https://code.claude.com/docs/en/plugins/security.md ("Where the `claude-community` catalog pins a plugin to a commit SHA … Claude Code refuses to install a different commit").
- Gemini CLI: P4 F26 (re-acknowledgement on content-hash change).
- pi: `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/packages.md#L31-L38` (docs at pin: "Versioned npm specifications are pinned. Git tags and commits are also pinned").
- Kilo: P4r1 F16 (`@latest`).
- Qwen Code: `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/extension/npm.ts#L555-L572` (no version or `latest` → the `latest` dist-tag); `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/extension/npm.ts#L581-L611` (download and extract; no digest comparison); the `shasum` field is declared at `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/extension/npm.ts#L29-L39` and a grep of the file finds no other use.
**Retrieved:** 2026-10-26T02:07:39Z (marketplace reference); 2026-10-26T02:07:57Z (security page); pinned reads 2026-10-26T02:06:36Z–02:07:19Z and 02:12:32Z–02:13:07Z
**Counter-evidence:** TLS to the registry protects Qwen's download in transit, so the missing digest check matters only for a compromised registry, mirror or proxy, which is exactly what npm's registry signatures target (F7). Codex's exclusions are deliberate trade-offs for Python virtual environments.
**Implication for the spec:** Every admission names an artifact digest, and every load recomputes the digest of what is about to run and compares it with the admitted one (verify at use). Names, ranges, tags and paths are resolution inputs only. A tree digest has no exclusion list; generated artifacts are part of what runs. REQ-SEC-302, REQ-SEC-303, REQ-SEC-311.
**Outline delta:** EXTENDS OL-008 (supply-chain identity is content, not name).

### F3 — Consent that does not cover every executable surface can be bypassed by an update; the safer installers diff a rendered summary or re-hash the whole bundle

**Claim:** Gemini CLI's consent text lists that hooks exist but not their commands, so an update that changes only hook commands installs without a prompt, and repository hooks are warned about once and then trusted; Claude Code's install pane "shows that a hook exists but not what it runs", and background auto-update changes reviewed files; Qwen Code passes the previous and new configuration, commands, skills, subagents and workflows to its consent prompt, refuses a stable-id change and refuses installs from an untrusted folder; Codex re-asks on any content change.
**Status:** VERIFIED (Gemini by P4r1; Qwen and Codex by this unit's reads); Claude Code docs-only
**Evidence class:** inspected-code; official-docs
**Evidence:**
- Gemini CLI: P4r1 F8 (warn-then-trust keyed by `name:command`) and F9 (diff-based consent without hook commands).
- Claude Code: https://code.claude.com/docs/en/plugins/security.md ("The **Will install** section shows that a hook exists but not what it runs"; auto-update "so the files you reviewed can change on disk").
- Qwen Code: `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/extension/extensionManager.ts#L2621-L2649` (consent receives previous and new config, commands, skills, subagents, workflows); `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/extension/extensionManager.ts#L2652-L2656` ("changed its stable id during update" is refused); `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/extension/extensionManager.ts#L2367-L2371` ("Could not install extension from untrusted folder").
- Codex: F2 evidence.
**Retrieved:** 2026-10-26T02:07:57Z (Claude Code); pinned reads 2026-10-26T02:12:32Z–02:13:07Z; notes 2026-10-26T02:04:33Z
**Counter-evidence:** Qwen's consent diff was read in the installer, not in the prompt renderer, so whether hook commands appear in the rendered text was not verified. Re-prompting on every byte change creates consent fatigue; nothing here measured it (S7, E2).
**Implication for the spec:** Admission computes a *capability summary*: a canonical list of every executable surface (each command's argv, each hook's event and argv, each MCP launch command or URL, each `bin` entry, the digest of each skill script, each component kind and its requested placement, and the authority the extension requests). Its digest is part of the record. Any change to it is a re-consent; a change to the artifact digest with an unchanged summary is a lighter, still recorded, update decision. There is no background auto-update. REQ-SEC-304, REQ-SEC-318.
**Outline delta:** EXTENDS OL-008; CONFIRMS P4r1 REQ-POS-709 and REQ-POS-710.

### F4 — Project trust in the incumbents is a directory-keyed boolean that gates loading, not actions, and later content changes inherit it

**Claim:** pi asks for a project-trust decision when trust-requiring resources exist (`.pi/settings.json`, `.pi/mcp.json`, extensions, skills, prompts, system-prompt files, project `.agents/skills`), resolves it from a command-line override, then from any extension that handles the `project_trust` event, then from the nearest saved decision for the directory or an ancestor, then from a default of `ask`, and stores decisions keyed by canonical path. It loads context files regardless and states that project trust does not limit what tool calls can do. Because the key is a path, resources added to a trusted directory later (by a `git pull`, for example) load without a new decision.
**Status:** VERIFIED (mechanism); the "later content inherits" consequence is a derivation from the keying
**Evidence class:** inspected-code; official-docs (docs at pin); derivation
**Evidence:**
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/security.md#L25-L33` (not a complete startup boundary; does not limit tool calls); `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/security.md#L35-L57` (protected resources; context files load regardless); `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/security.md#L59-L82` (decision order; print, JSON and RPC modes load only under `defaultProjectTrust: "always"`).
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/project-trust.ts#L47-L71` (override, then an extension's decision with optional `remember`) and `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/project-trust.ts#L73-L97` (saved decision, default, prompt; no UI means not trusted).
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/trust-manager.ts#L30-L59` (resource list; nearest-ancestor lookup); `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/trust-manager.ts#L67-L97` ("Trust parent folder"); `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/trust-manager.ts#L210-L246` (store keyed by canonical path, values true, false or null).
- Others: Gemini CLI folder trust is on by default and project hooks are warned about once (P4r1 F8); hosted Claude Code in H1's spike let a hostile workspace narrow but not widen authority (H1 F3); Qwen refuses installs from an untrusted folder (F3).
**Retrieved:** pinned reads 2026-10-26T02:06:36Z–02:06:59Z; notes 2026-10-26T02:04:33Z–02:05:35Z
**Counter-evidence:** pi's design is explicit that project trust is not a security boundary and that isolation must come from the OS or a VM; it does not claim more than it does. The derivation was not tested by running pi.
**Implication for the spec:** Heniochos does not offer a directory-wide "trust this project" switch that widens anything. Repository layers only tighten (S3 §3.6, always); repository-supplied code and executables are admitted by content digest, so changed content reopens consent; repository instructions are untrusted input (S5). A decision that applies to a directory names the content digest of the trust-requiring set it covered. §7; REQ-SEC-325 to REQ-SEC-328.
**Outline delta:** EXTENDS OL-008 (project trust model); CONFIRMS P3 REQ-POS-323.

### F5 — goose's OSV malware check blocks known-malicious packages for `npx` and `uvx` extensions, but fails open on every error and checks only the first package token

**Claim:** Before spawning a stdio extension, goose infers the ecosystem from the command (`npx` → npm, `uvx` → PyPI; anything else is skipped), takes the first positional package token, queries OSV, and refuses when any advisory id starts with `MAL-`. A request failure, an HTTP error or an unparsable response fails open; a token without a version is checked by name only. goose also drops 31 dangerous environment keys from extension configurations, and an optional allowlist fetched from a URL limits installation to exact command strings, with no restriction when the variable is unset.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs (docs at pin and web)
**Evidence:**
- `aaif-goose/goose@9920efa16d07:crates/goose/src/agents/extension_manager/stdio.rs#L14-L21` (the check precedes the spawn).
- `aaif-goose/goose@9920efa16d07:crates/goose/src/agents/extension_malware_check.rs#L44-L72` (ecosystem inference; unknown commands skipped "fail open"); `aaif-goose/goose@9920efa16d07:crates/goose/src/agents/extension_malware_check.rs#L31-L41` (version `None` checks by name only); `aaif-goose/goose@9920efa16d07:crates/goose/src/agents/extension_malware_check.rs#L420-L442` (request, HTTP and JSON errors return `Ok`, "failing open"); `aaif-goose/goose@9920efa16d07:crates/goose/src/agents/extension_malware_check.rs#L444-L473` (only `MAL-` ids block); `aaif-goose/goose@9920efa16d07:crates/goose/src/agents/extension_malware_check.rs#L856-L867` (test "should fail-open on HTTP errors").
- `aaif-goose/goose@9920efa16d07:crates/goose/src/agents/extension.rs#L91-L128` (deny-list including `PATH`, `LD_PRELOAD`, `DYLD_INSERT_LIBRARIES`, `NODE_OPTIONS`) and `aaif-goose/goose@9920efa16d07:crates/goose/src/agents/extension.rs#L130-L143` (disallowed keys skipped with a warning).
- `aaif-goose/goose@9920efa16d07:documentation/docs/guides/allowlist.md#L13-L17` and `aaif-goose/goose@9920efa16d07:documentation/docs/guides/allowlist.md#L62-L64` (docs at pin: exact command match; unset means unrestricted).
- OSV query semantics: https://google.github.io/osv.dev/post-v1-query/ (package by name and ecosystem or purl, optional version, paginated). `MAL-` records come from the OpenSSF malicious-packages repository, "consumable via the Open Source Vulnerability (OSV) format", whose scope includes typosquatting, account takeover and dependency confusion (https://github.com/ossf/malicious-packages).
**Retrieved:** pinned reads 2026-10-26T02:05:51Z–02:06:36Z; 2026-10-26T02:09:45Z (OSV docs); 2026-10-26T02:09:50Z (OpenSSF README)
**Counter-evidence:** The OpenSSF README says false positives may exist and their handling is "TBC". A malware feed only knows reported packages; a fresh malicious release is unknown until reported, which is the window the 7-day floor (Q-6) covers.
**Implication for the spec:** The malware feed is one recorded verification input among four (F7), queried with the *resolved* name, version and digest of every artifact in the closure, not a token parsed from a command. An outage is a typed outcome with a stated policy, not silent success (§4.3). The environment rule stays S1's allowlist (REQ-SEC-108), which is stronger than a deny-list. REQ-SEC-309, REQ-SEC-310.
**Outline delta:** EXTENDS OL-008 (the "goose OSV checks" named in the brief question, read at its pin).

### F6 — The MCP Registry authenticates namespaces, not code: package entries pin versions, remote URLs are not verified, and scanning is delegated

**Claim:** The official MCP Registry is in preview. It authenticates the publisher's control of a namespace (GitHub account or organisation ownership, a DNS TXT record or an HTTP well-known file), checks a package's ownership marker (`mcpName` in `package.json` for npm, an `mcp-name:` README token for PyPI, NuGet and crates.io, an image annotation for OCI), and keeps each published version's metadata immutable. It records npm and PyPI packages by version, OCI images by tag or digest, and MCPB artifacts with a `fileSha256` that the registry itself does not validate. It does not verify that the publisher controls a remote server's URL, and it delegates security scanning to package registries and downstream aggregators. Hosts are expected to consume downstream registries, and goose is retiring its own server directory in favour of the registry.
**Status:** VERIFIED
**Evidence class:** official-docs (docs at pin)
**Evidence:**
- `modelcontextprotocol/registry@e47b29ec6091:docs/modelcontextprotocol-io/about.mdx#L6-L8` (preview); `modelcontextprotocol/registry@e47b29ec6091:docs/modelcontextprotocol-io/about.mdx#L64-L66` (host applications consume other registries); `modelcontextprotocol/registry@e47b29ec6091:docs/modelcontextprotocol-io/about.mdx#L68-L83` (namespace authentication; scanning delegated).
- `modelcontextprotocol/registry@e47b29ec6091:docs/modelcontextprotocol-io/authentication.mdx#L10-L19` (GitHub- or domain-based namespaces).
- `modelcontextprotocol/registry@e47b29ec6091:docs/modelcontextprotocol-io/package-types.mdx#L40-L50` (npm `mcpName`); `modelcontextprotocol/registry@e47b29ec6091:docs/modelcontextprotocol-io/package-types.mdx#L215-L223` (OCI tag "can also be specified as a digest"); `modelcontextprotocol/registry@e47b29ec6091:docs/modelcontextprotocol-io/package-types.mdx#L251-L261` (MCPB `fileSha256`: "The MCP Registry does not validate this hash; however, MCP clients **do** validate the hash").
- `modelcontextprotocol/registry@e47b29ec6091:docs/modelcontextprotocol-io/remote-servers.mdx#L32-L41` ("It does **not** verify that you control the remote URL").
- `modelcontextprotocol/registry@e47b29ec6091:docs/modelcontextprotocol-io/faq.mdx#L37-L39` ("Once published, version metadata is immutable").
- `aaif-goose/goose@9920efa16d07:AGENTS.md#L21-L24` (docs at pin: directory retired in favour of the registry).
**Retrieved:** pinned reads 2026-10-26T02:08:12Z–02:08:46Z; goose 2026-10-26T02:05:51Z–02:06:36Z
**Counter-evidence:** The registry is a preview whose rules may change before general availability; enhanced validation is proposed in its design docs (not read).
**Implication for the spec:** A registry name is discovery metadata and a *claimed publisher*, recorded as evidence. It is never the admission identity. Admission resolves a version to an artifact digest itself, and for an HTTP server keys identity on the URL origin, the TLS server name and the OAuth issuer (K3 §7.3), because nothing upstream binds the name to the URL. The C1 `trust` part reads the registry's OpenAPI shape as one discovery source among several (U5 decides which). §6.2; REQ-SEC-319.
**Outline delta:** EXTENDS OL-008; new standards-adjacent source for X5 (the registry is not pinned in `standards-pins.csv`).

### F7 — Registry signatures prove what the registry published; provenance proves where and how it was built; neither proves safety, and provenance is useful only against expectations fixed in advance

**Claim:** npm signs `name@version:integrity` with ECDSA keys published at `/-/npm/v1/keys`, which protects against a tampering mirror or proxy. npm provenance adds a provenance attestation (source repository and build instructions, through Sigstore and a public transparency log) and a publish attestation, requires a supported cloud CI, and "does not guarantee the package has no malicious code". SLSA's verification procedure maps builder identities to trusted levels, checks the attestation's subject digest, and then compares the provenance against *expectations* (builder, canonical source repository, `buildType`, `externalParameters`), which may be formed on first use, defined by the producer or defined in source; SLSA Build L3 does not cover a compromised build platform, and SLSA does not cover typosquatting. Sigstore verification checks that the certificate's identity matches an expected identity and that the signing event is in the log.
**Status:** VERIFIED
**Evidence class:** official-docs; specification
**Evidence:** https://docs.npmjs.com/about-registry-signatures (signature over `${package.name}@${package.version}:${package.dist.integrity}`; keys endpoint; purpose against "an attacker controlling a registry mirror or proxy"; "PGP-based registry signatures were deprecated on **April 25th 2023** and replaced by ECDSA registry signatures"); https://docs.npmjs.com/generating-provenance-statements (two attestation types; Sigstore; "Provenance limitations"; `npm audit signatures`); https://slsa.dev/spec/v1.2/verifying-artifacts (status Approved; steps 1–2; "Forming Expectations"; threats E, F, G, I and the typosquatting gap); https://slsa.dev/spec/v1.1/levels (the page states v1.2 is current; Build L1–L3 definitions); https://docs.sigstore.dev/about/overview/ ("verify the identity in the certificate matches an expected identity … and verify proof of inclusion in Rekor").
**Retrieved:** 2026-10-26T02:09:04Z (registry signatures); 2026-10-26T02:08:51Z (provenance); 2026-10-26T02:09:22Z (SLSA v1.2 verifying); 2026-10-26T02:09:18Z (SLSA v1.1 levels); 2026-10-26T02:09:42Z (Sigstore)
**Counter-evidence:** Trust on first use cannot catch a package that was malicious from its first admitted version; it catches *changes*. Provenance from a hosted CI proves the build ran there, not that the maintainer's account or workflow was not compromised.
**Implication for the spec:** The admission record stores *expectations* when an artifact is first admitted with provenance: the source repository, the builder identity and the publisher identity. Every update is checked against them; a missing attestation where one existed, or a different source or builder, is a re-consent event that names the change (a *provenance downgrade*). Admission never treats provenance or a signature as a statement that code is safe. REQ-SEC-305 to REQ-SEC-307.
**Outline delta:** EXTENDS OL-008 (the brief's "provenance/signing" made concrete).

### F8 — In a measured sample, registry signatures covered every locked package but provenance covered 16 %, and `npm audit signatures` did not notice a changed installed file that a load-time tree digest caught in about 70 ms

**Claim:** For nine candidate packages and their transitive closure (122 locked packages, each at least 7 days old), `npm audit signatures` verified 122 registry signatures and 19 provenance attestations (7 of the 9 top-level packages; `yaml` and `quickjs-emscripten` had none), taking a median 878 ms over five runs. After one installed file of `yaml` was changed, `npm audit signatures` still reported every signature verified, while a sha256 tree digest of the package directory changed; digesting all nine installed directories (2,917 files, 41 MB) took a median 69 ms.
**Status:** VERIFIED (measured, one host, N = 5; provisional for timings)
**Evidence class:** measured-spike
**Evidence:** `docs/design/S6_artifacts/spike-npm-provenance.md` §6.1–§6.5 and §7 (raw output `spikes/S6-npm-provenance/out/result.json`, sha256 af038fb6ffe0ef0dfe28da44c351d97b47a42bd952121f78e445275c72f046a4).
**Retrieved:** 2026-10-26T02:15:03Z–02:15:46Z (measurement)
**Counter-evidence:** The sample is chosen, not random, and small; the provenance share describes it, not npm (npm's own documentation example shows 74 of 1,267). Timings include registry round trips. The tamper probe changed a documentation file, not executable code; the conclusion for executable files follows from what the signature covers (F7), not from a separate test.
**Implication for the spec:** At C1 the default verification bar is integrity plus registry signature for every artifact in the closure, provenance where present (checked against expectations, F7), and a malware-feed result; provenance cannot be mandatory for every transitive package without excluding ordinary dependencies, but an operator may require it per scope. Signature checks verify the *registry's* statement; they do not verify the installed tree, so every load of an admitted package recomputes its tree digest. REQ-SEC-303, REQ-SEC-305, REQ-SEC-311.
**Outline delta:** EXTENDS OL-008 (measured coverage and cost).

### F9 — TUF names the update-system attacks a client must survive, and says explicitly that it does not bootstrap trust for arbitrary installation

**Claim:** The TUF specification (1.0.37) requires protection against arbitrary installation, endless data, extraneous dependencies, fast-forward, indefinite freeze, malicious mirrors, mix-and-match, rollback, key compromise below a threshold and wrong-software installation; it lists as a non-goal "a means to bootstrap security so that arbitrary installation of new software is secure".
**Status:** VERIFIED
**Evidence class:** specification
**Evidence:** https://theupdateframework.github.io/specification/latest/ (version 1.0.37, last modified 8 October 2026): §1.4 non-goals; §1.5.2 goals against specific attacks; §1.5.3 PKI goals (revocable keys; no external PKI).
**Retrieved:** 2026-10-26T02:09:32Z
**Counter-evidence:** TUF assumes a repository with signed metadata roles; Heniochos consumes registries it does not operate (npm, git hosts, the MCP Registry), none of which serves TUF metadata to it.
**Implication for the spec:** Heniochos does not run a TUF repository in spec 1 (a hosted public registry is a non-goal, FND-P12-018). It applies TUF's attack list to its own admission store and update flow: an update to a lower version than the admitted one is a rollback that needs an operator decision; a revocation feed older than its stated maximum age is *stale* and recorded (freeze); an admission refers to one resolved closure, never a mix of resolutions (mix-and-match); and the resolver fetches only the declared closure (extraneous dependencies). A team registry, if U5 decides one is needed at C2, is the place to adopt TUF. REQ-SEC-317, REQ-SEC-320.
**Outline delta:** EXTENDS OL-008.

### F10 — Agent Skills carry no version, digest or signature and may bundle executable scripts; loaders read them as trusted

**Claim:** The Agent Skills specification defines a directory with a required `SKILL.md` (frontmatter `name` and `description`; optional `license`, `compatibility`, free-form `metadata`, and an experimental `allowed-tools` list of tools "pre-approved to run"), and an optional `scripts/` directory of "executable code that agents can run". It defines no version, digest or signature field. Deep Agents JS's loader parses `allowed-tools` with no integrity or trust check; Microsoft Agent Framework's skills module says "Only use skills from trusted sources"; the Pydantic AI Harness `Skills` capability turns a selected `SKILL.md` body into model instructions, does not run bundled scripts itself, and tells users to "Load libraries only from sources you trust"; pi gates project skills behind project trust.
**Status:** VERIFIED
**Evidence class:** specification; inspected-code; official-docs (docs at pin)
**Evidence:** `agentskills/agentskills@69ef37e9424c:docs/specification.mdx#L23-L32` (frontmatter table); `agentskills/agentskills@69ef37e9424c:docs/specification.mdx#L147-L173` (`metadata` and `allowed-tools`); `agentskills/agentskills@69ef37e9424c:docs/specification.mdx#L191-L198` (`scripts/`); `langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/skills/loader.ts#L250-L262` (frontmatter mapped, `allowedTools` kept; a grep of the loader for hash, trust and signature found none); `microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_skills.py#L40-L42` (code docstring); `pydantic/pydantic-ai@1935d2890277:docs/harness/skills.md#L140-L151` and `pydantic/pydantic-ai@1935d2890277:docs/harness/skills.md#L234-L247` (docs at pin: catalog options "are not filesystem permissions or an access-control boundary"; bundled `scripts/` are not executed by `Skills`, but a model with shell tools can run them); `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/security.md#L35-L45` (project skills are protected resources).
**Retrieved:** pinned reads 2026-10-26T02:10:00Z–02:10:24Z (spec), 02:13:07Z–02:13:38Z (loaders), 2026-10-26T02:26:23Z–02:35:31Z (Pydantic AI Harness docs, read after a first pass missed them), 02:06:36Z–02:06:59Z (pi)
**Counter-evidence:** The specification calls itself small on purpose and leaves security to clients; its `metadata.version` example is a convention, not a field.
**Implication for the spec:** A skill is admitted as a content-addressed directory: its identity is the tree digest; its body enters context as untrusted third-party text with provenance (K3 §7.7 rule 3 applied to skills; S5); its scripts run only as `sandboxed-exec` effects decided per call (K7 REQ-KRN-211); and `allowed-tools` is a request that `authority` may turn into `ask` grants, never a grant (A2 standards rule; S3 §3.6). K5 owns loading semantics. REQ-SEC-321, REQ-SEC-322.
**Outline delta:** EXTENDS OL-008; feeds K5's per-field conformance acceptance.

### F11 — Claude Code's marketplace model separates a catalog from plugin sources and pins sources by commit or archive digest, but runs plugin processes unsandboxed and auto-updates them

**Claim (docs-only, Q-27):** A marketplace is a repository with `.claude-plugin/marketplace.json` listing plugin entries, each with a source: a relative path, a GitHub or git repository with optional `ref` and full `sha`, a git subdirectory, an npm package fetched "without running install scripts", a zip archive with an optional `sha256` that refuses mismatches, or a `command` that Claude Code runs at install, update and once per session to produce the plugin directory. Official marketplace names are reserved for repositories under `github.com/anthropics/`, look-alike and non-ASCII names are refused, and the community catalog's commit pins are enforced. Hooks, monitors and MCP and LSP servers run outside the sandbox, and auto-update replaces reviewed files.
**Status:** PARTIALLY VERIFIED (vendor documentation; no black-box run)
**Evidence class:** official-docs
**Evidence:** https://code.claude.com/docs/en/plugin-marketplaces ("Choose a plugin source"; the `command` and `archive` types); https://code.claude.com/docs/en/plugins/marketplace-reference.md ("Plugin sources" table; `ref` and `sha`; npm and archive rules; "command plugin source"; "Reserved names"); https://code.claude.com/docs/en/plugins/security.md (marketplace tiers; community SHA pins; what runs outside the sandbox).
**Retrieved:** 2026-10-26T02:07:27Z; 2026-10-26T02:07:39Z; 2026-10-26T02:07:57Z
**Counter-evidence:** Closed source: behaviour beyond the documentation (for example whether the details pane hashes hook commands, or whether project-scope enablement re-asks collaborators) is unknown.
**Implication for the spec:** A *source* in Heniochos is a catalog plus per-entry digest pins; catalogs are added by a principal and listed in operator policy (allowlist or denylist); names that imitate a reserved first-party namespace are refused; a source type that runs a command to produce an extension is not offered (it would be unadmitted code run at install), and there is no background auto-update (F3). U5 owns catalog formats and distribution; S6 owns what a catalog entry must pin. REQ-SEC-308, REQ-SEC-312, REQ-SEC-313.
**Outline delta:** EXTENDS OL-008; input to U5.

### F12 — Hardened JavaScript compartments confine authority inside one agent but cannot protect availability or memory and do not stop stack observation; they are defence in depth, not a placement class

**Claim:** SES's own security claims say a compartment after `lockdown` starts with one mutable object, cannot modify shared primordials, cannot perform I/O and cannot measure time, but can run indefinitely, allocate arbitrarily, detect endianness and, on some engines, observe stack contents; its lockdown documentation adds that compartments share one thread and heap, so availability and memory exhaustion are "not threats a `Compartment` can mitigate" and need "a separate worker or process". LavaMoat applies SES compartments per package with a policy file and disables install scripts by default. Node documents its `vm` module as "not a security mechanism". The TC39 Compartments proposal is at Stage 1.
**Status:** VERIFIED
**Evidence class:** official-docs (docs at pin and web); specification
**Evidence:** `endojs/endo@ebc7904d87b1:packages/ses/README.md#L697-L711` and `endojs/endo@ebc7904d87b1:packages/ses/README.md#L713-L739` (claims and caveats); `endojs/endo@ebc7904d87b1:packages/ses/README.md#L9-L30` (compartments, POLA; used by Agoric and MetaMask against supply-chain attacks); `endojs/endo@ebc7904d87b1:docs/lockdown.md#L1272-L1311` (Limitations: availability, memory exhaustion); `LavaMoat/LavaMoat@8abaa9ba4b44:README.md#L27-L44` (allow-scripts; per-package platform API policy through SES); https://nodejs.org/api/vm.html (v26.12.1: "The node:vm module is not a security mechanism. Do not use it to run untrusted code."); https://github.com/tc39/proposal-compartments ("**Stage**: 1"); P2 F15 (DeepSeek Harness's `vm` runner is "not a security boundary").
**Retrieved:** pinned reads 2026-10-26T02:17:37Z–02:20:10Z; 2026-10-26T02:18:08Z (Node docs); 2026-10-26T02:18:27Z (TC39)
**Counter-evidence:** LavaMoat shows that per-package least authority in one process is practical for real applications, and it does reduce what a malicious dependency can reach; the cost is a lockdown that breaks code which mutates primordials (not measured here) and a policy file per application.
**Implication for the spec:** No compartment placement class at C0–C2: a component that is not trusted enough for `in-process` goes to `component-host`, whose process boundary handles availability and memory and whose sandbox handles I/O. A C2+ option may run *admitted* in-process packages under SES with per-package endowments as defence in depth inside the trusted computing base, recorded on the plan and never counted as a sandbox. Answers S3 open question 6 and U1 open question 8 (§9). REQ-SEC-329.
**Outline delta:** CONFIRMS K7 F8 and U1 §5.7 (no placement class at C0–C1); EXTENDS them to C2.

### F13 — Derivation: in-process placement needs a record that binds an exact artifact digest, a scope and a revocable status, and the record must sit outside the plan digest

**Claim:** K7's rule (in-process only for code admitted at an exact `implDigest`) needs a record the compiler can check without network access at plan time: it must name the artifact digest the plan's `implDigest` must equal, the placement and scope it was admitted for, and a status that revocation changes. It must stay outside the plan digest, because re-admitting or revoking the same code changes authority, not the experimental factor.
**Status:** VERIFIED (as a derivation over K7 §4.3 rules 1 and 3, §4.4, §4.9, REQ-KRN-216; U1 §3.7; R2 artifact hashing as used by K7)
**Evidence class:** derivation
**Evidence:**
1. The plan digest already changes with code (`implDigest`, K7 §4.3 rule 1), so the experiment factor is identified by code.
2. Admission answers a different question: whether that code may join the run's trusted computing base. Two runs of the same code, one before and one after a revocation, are the same factor but have different authority, so the admission must not enter the digest; it is recorded beside it in `compose.plan.bound`.
3. The compiler must refuse without network access (fail closed, Q-41's posture applied to placement; K7 §4.4 rule). So the record lives in a local admission store and carries everything the check needs: subject digest, placement, scope, status.
4. U1 §3.7 fixes the digest notation: `sha512:<hex>` re-encoded from the registry integrity for registry packages, `sha256:<hex>` for local packs. The record uses the same notation, and an artifact may carry both (registry integrity and installed tree digest, F8).
**Retrieved:** derivation written 2026-10-26T02:21:10Z–02:26:23Z (heartbeat window)
**Counter-evidence:** A record that lives only on one machine does not travel with a definition; a team needs records shared through U5 or the server (U4), signed by the operator. That is C2 and outside this note's C1 scope.
**Implication for the spec:** §3.4 (`heniochos/admission@1`); REQ-SEC-314, REQ-SEC-315, REQ-SEC-342.
**Outline delta:** EXTENDS K7 §4.4 (answers its open question 11, first half).

### F14 — Derivation: a component-host trust domain is one admitted artifact digest under one compiled grant profile, because anything sharing a process shares a trusted computing base

**Claim:** Code in one OS process can read and modify anything else in that process (F12 for JavaScript; K7 F8). If two third-party packages share a component host, each becomes part of the other's trusted computing base, and the grants of either reach the other. The smallest safe grouping is therefore one artifact digest (with the dependency closure it installed, which runs in its process anyway) under one compiled profile; the largest is whatever an operator explicitly declares.
**Status:** VERIFIED (as a derivation over K7 §4.4, §4.7, §4.10; S3 §4.8 per-placement profiles; F12)
**Evidence class:** derivation
**Evidence:** K7 §4.4 (one long-lived host "per trust domain per run"); K7 §4.7 (one spawn per trust domain, about 0.5 ms raw spawn plus about 10 ms of macOS sandbox start-up); S3 §4.8 (profiles compiled per placement, each with only the grants its effects need); F12 (no in-process boundary between packages).
**Retrieved:** derivation written 2026-10-26T02:21:10Z–02:26:23Z (heartbeat window)
**Counter-evidence:** Per-package hosts multiply spawns and serialisation; a composition with many small third-party components pays about 10 ms each at start-up on macOS, which K7 already accepts as cheap. Components that must exchange in-memory state at high frequency would prefer one process; they can be admitted as one plugin artifact (one digest) or grouped by an operator declaration.
**Implication for the spec:** §3.5; REQ-SEC-316.
**Outline delta:** EXTENDS K7 §4.4 (answers its open question 11, second half).

### F15 — Derivation from pinned servers: MCP annotations are author claims that differ in meaning from Heniochos's effect classes, so admission maps them per tool rather than reading them

**Claim:** The MCP reference servers annotate carefully but in MCP's terms, not Heniochos's: the filesystem server marks `write_file` idempotent and destructive and `edit_file` not idempotent; the git server marks `git_add` and `git_reset` idempotent and `git_commit`, `git_create_branch` and `git_checkout` not; the memory server marks `create_entities` not idempotent although its description says existing names are skipped; the fetch server marks `fetch` read-only, idempotent and open-world. GitHub's MCP server sets only `readOnlyHint: false` on `create_pull_request`, `create_or_update_file` and `push_files`. None of these servers accepts an idempotency key. An "idempotent" MCP hint does not say which Heniochos idempotency mode (natural, key or precondition) applies, and "read-only" with open world is an emission channel (R3 §4.1).
**Status:** VERIFIED (annotations as read); the mapping consequence is a derivation
**Evidence class:** inspected-code; official-docs (docs at pin); derivation
**Evidence:** `modelcontextprotocol/servers@ef9808f71090:src/filesystem/README.md#L205-L223`; `modelcontextprotocol/servers@ef9808f71090:src/git/tests/snapshots/list_tools.json#L116-L143` and `modelcontextprotocol/servers@ef9808f71090:src/git/tests/snapshots/list_tools.json#L144-L175` (test snapshot: `git_commit` and `git_add` annotations; the full list was dumped with `node -e` over the file); `modelcontextprotocol/servers@ef9808f71090:src/fetch/src/mcp_server_fetch/server.py#L440-L452`; `modelcontextprotocol/servers@ef9808f71090:src/memory/index.ts#L780-L800`; `github/github-mcp-server@f38526264abb:pkg/github/pullrequests.go#L700-L711`; `github/github-mcp-server@f38526264abb:pkg/github/repositories.go#L450-L462`; `github/github-mcp-server@f38526264abb:pkg/github/repositories.go#L1641-L1648`; K3 F15 (annotations are untrusted unless the server is trusted).
**Retrieved:** pinned reads 2026-10-26T02:10:34Z–02:11:33Z
**Counter-evidence:** For the reference servers the annotations look accurate; mapping per tool costs reviewer time that trusting hints would save. A per-tool mapping must be refreshed when the server's tool list changes (K3 §7.4 list digest).
**Implication for the spec:** The admission record carries, per tool, an effect-class ceiling, an idempotency mode and key field, a probe, any extra capability kinds and an output-trust level; annotations are inputs to the reviewer's default proposal and never applied automatically; a tool not in the record falls back to K3's unadmitted row; a changed list digest suspends the mappings until re-consent. §6.3; REQ-SEC-330 to REQ-SEC-334.
**Outline delta:** EXTENDS K3 §7.7 (answers its open question 9).

### F16 — The C0 and C1 targets offer preconditions and natural idempotency more often than keys, and only one documented probe is read-your-writes

**Claim:** GitHub's REST endpoint for creating pull requests documents no idempotency key and answers `422` on validation failure; listing pull requests filters by `head` and `base`, which makes an argument-based probe, with consistency undocumented. GitHub's MCP server requires the current blob SHA to update a file (a precondition) and exposes `list_pull_requests` with a `head` filter. `git push --force-with-lease=<ref>:<expect>` updates a ref only if it still points at the expected commit (or does not exist when `<expect>` is empty), `--atomic` updates all refs or none, and a ref already at the pushed commit is reported as up to date. An npm `name@version` "can never be used again" and a repeated publish fails. The IETF Idempotency-Key draft (-08, October 2026) defines the header as a String, makes the resource define uniqueness and expiry, answers a key reused with a different payload with `422` and a concurrent duplicate with `409`.
**Status:** VERIFIED
**Evidence class:** official-docs; inspected-code; specification
**Evidence:** https://docs.github.com/en/rest/pulls/pulls?apiVersion=2022-11-28 ("List pull requests" `head` and `base` parameters; "Create a pull request" status codes 201, 403, 422; a search of the page for "idempot" found nothing); `github/github-mcp-server@f38526264abb:pkg/github/repositories.go#L450-L462` ("SHA MUST be provided for existing file updates"); `github/github-mcp-server@f38526264abb:pkg/github/pullrequests.go#L1549-L1556` and `github/github-mcp-server@f38526264abb:pkg/github/pullrequests.go#L1579-L1584` (`head` filter; read-only list tool); https://git-scm.com/docs/git-push (`--atomic`; `--force-with-lease` forms, with the explicit `<refname>:<expect>` form the only non-experimental one; `=` "for a ref that was up to date"); https://docs.npmjs.com/cli/v11/commands/npm-publish ("The publish will fail if the package name and version combination already exists"); https://datatracker.ietf.org/doc/html/draft-ietf-httpapi-idempotency-key-header (draft -08, published 22 October 2026, expires 25 April 2027; §2.1, §2.2, §2.3, §2.6, §2.7); A4 F18 via R3 F5 (Stripe returns the saved response for a repeated key).
**Retrieved:** 2026-10-26T02:11:41Z (GitHub REST); 2026-10-26T02:11:52Z (git-push); 2026-10-26T02:12:25Z (npm publish); 2026-10-26T02:12:12Z (IETF draft); pinned reads 2026-10-26T02:10:34Z–02:11:33Z
**Counter-evidence:** Documentation was read; no target was called, so consistency claims rest on what the docs say or do not say. A probe that lists pull requests may page or lag on a busy repository.
**Implication for the spec:** The admission-mapping table (§6.5) records, per target operation, the key field (none for every C0 target read), the probe call and its matching rule, and consistency (`eventual` wherever the documentation is silent, so R3 counts a "not applied" answer as indeterminate, R3 §4.6). Keys are forwarded only where a target documents them, and the record carries the target's key expiry where it states one. OBS-R3-004 is satisfied (§11). REQ-SEC-333, REQ-SEC-334.
**Outline delta:** EXTENDS OL-112 (at-most-once with confirmation gets real targets).

### F17 — Derivation: a learned change to harness code is safe to execute only as a separately built, verified and admitted package version loaded by a later run

**Claim:** The unsafe self-modification path is code written by an agent and loaded into the process that holds its authority (Letta mods, Hermes plugin and skill scripts). The safe path is the one already required of all third-party code: a new artifact with its own digest, verified, admitted by a principal for a scope, and loaded at the next run boundary, never by the run that authored it.
**Status:** VERIFIED (as a derivation over P9 F16, F29, F30; K7 §5.4 rule 5, §5.13, REQ-KRN-217; S3 F15 path 11)
**Evidence class:** derivation
**Evidence:**
1. P9 F16: Letta mods are agent-editable TypeScript imported into the harness process on reload. P9 F9: Hermes runs plugins and skill scripts in-process with full privileges.
2. P9 F30: the safe target is a declarative, validated artifact effective from the next run; harness code changes go through `trust` as new package versions.
3. K7 §5.4 rule 5 and REQ-KRN-217: model-authored components are never in-process and never take effect in the run that authored them.
4. S3 F15 path 11: a write to learned state is a `state.write` effect under authority. A package version is not learned *state*; it is code, so writing it is an `fs.write` inside the workspace, and admitting it is a principal action no run can hold (S3 F18).
5. Therefore the authoring run can produce a candidate artifact, but only a principal (or I1's governed pipeline acting under a principal's standing decision) can admit it, and only a new run loads it.
**Retrieved:** derivation written 2026-10-26T02:21:10Z–02:26:23Z (heartbeat window); notes 2026-10-26T02:04:50Z
**Counter-evidence:** Letta's thesis is that recoverability replaces API stability for agent-written code (P9 F16), which buys speed; Heniochos gives that up for learned code in exchange for a reviewable boundary. I1 may decide that some promotions need no human, but cannot make admission a run capability.
**Implication for the spec:** §8; REQ-SEC-335 to REQ-SEC-337.
**Outline delta:** CONFIRMS OL-045 (governed self-improvement) at the code boundary.

### F18 — Derivation: Q-47's exception carries over to extension updates as a recorded principal review, and it never bypasses re-consent

**Claim:** Q-47 lets a release flagged as a security fix skip the 7-day floor "after a recorded review: the advisory, the release notes and a checksum or provenance check, noted in the dependency record". For an extension, the dependency record is the admission record, the review is a principal action, the provenance check is the expectations check of F7, and a capability-summary change still needs re-consent, because a security release can also widen what runs.
**Status:** VERIFIED (as a derivation over DECISIONS Q-6, Q-47; L1 F1, F16; F3, F7)
**Evidence class:** derivation
**Evidence:** Q-47 text (DECISIONS); L1 F1 (the floor held back two Node security releases) and F16 (floor enforcement must be configured); F3 (summary changes are where updates hide new behaviour); F7 (expectations).
**Retrieved:** derivation written 2026-10-26T02:21:10Z–02:26:23Z (heartbeat window)
**Counter-evidence:** An attacker who controls a maintainer account can publish a "security release" to skip the floor. The exception therefore requires a published advisory from a source other than the release itself (an OSV or GHSA record), and an unchanged provenance expectation.
**Implication for the spec:** §4.4; REQ-SEC-323, REQ-SEC-324.
**Outline delta:** CONFIRMS Q-47; EXTENDS it from dependencies to extensions.

### F19 — Derivation: extensions get no keystore access; out of process this is structural, in process it is a stated property of the admission

**Claim:** Q-48 puts captured-content keys in a keystore separate from the stores they protect. S3's architectural invariant 2 keeps the keystore outside every compiled sandbox profile, and K7 §4.10 gives component hosts no credentials. So every out-of-process extension has no path to keys. In-process code shares the run process, where the ledger writer must hold data keys to encrypt captured content from its first write, so an admitted in-process package could read them; no in-process mechanism prevents that (F12).
**Status:** VERIFIED (as a derivation over DECISIONS Q-48; S3 §3.5 invariant 2, F18; K7 §4.10; F12)
**Evidence class:** derivation
**Evidence:** Q-48 interpretation (encrypt from first write; separate keystore; zeroization); S3 §3.5 invariant 2 ("the ledger store, the keystore and every policy file are outside every compiled sandbox profile") and F18 (reading content is a principal action); K7 §4.10 (component hosts get an environment allowlist and no credentials); F12 (no boundary inside one agent).
**Retrieved:** derivation written 2026-10-26T02:21:10Z–02:26:23Z (heartbeat window); notes 2026-10-26T02:02:12Z
**Counter-evidence:** Moving encryption into a separate writer process would remove keys from the run process altogether; that is a topology decision for S4, L6 and X3, not S6's.
**Implication for the spec:** Out-of-process placements: no keystore path, no key material over any protocol, and no `secret.use` without S4's destination binding. In-process third-party admission is an operator-scope decision whose record states that the package joins the trusted computing base, including access to in-memory keys; user-scope admissions cannot place third-party code in process. §3.9; REQ-SEC-338, REQ-SEC-339.
**Outline delta:** EXTENDS OL-125 (who can reach captured content: not extensions).

### F20 — Derivation: one verification engine and one evidence record serve both L3's dependency policy and S6's run-time admission; only the policies differ

**Claim:** L3's question for Heniochos's own dependencies (lockfiles, the floor, provenance, licences, enforced in CI) and S6's question for extensions (pins, verification, admission, enforced at run admission) check the same facts about the same kinds of artifact: integrity, registry signature, provenance against expectations, malware advisories, release age and licence. Building two checkers would let them disagree. They differ in who decides policy (the project for its distribution; the operator for their extensions) and when the check runs (CI and release; install, update and load).
**Status:** VERIFIED (as a derivation over L1 F16, REQ-PLAT-105, REQ-PLAT-107, REQ-PLAT-109, REQ-PLAT-112; Q-6; Q-35; F5, F7, F8)
**Evidence class:** derivation
**Evidence:** L1 F16 and REQ-PLAT-105 (floor committed in workspace config, exceptions through a reviewed exclude list); REQ-PLAT-107 and REQ-PLAT-109 (native helper digests recorded as provenance and verified before first use); REQ-PLAT-112 (runtime archives checksum-verified); Q-35 (copying carries the source licence's obligations; L3 and L4 own the check); U1 §3.3 P9 (no install-time code in Heniochos packages).
**Retrieved:** derivation written 2026-10-26T02:21:10Z–02:26:23Z (heartbeat window); notes 2026-10-26T02:05:08Z
**Counter-evidence:** CI runs with network and time; run admission may be offline and latency-sensitive. The shared engine therefore separates evidence *collection* (networked, cached) from evidence *evaluation* (pure, offline), which L3 may implement as a CI action over the same evaluator.
**Implication for the spec:** §7.4 defines `VerificationEvidence` and `TrustPolicy` once; L3 writes the policy for Heniochos's distribution, operators write theirs for extensions, and native helpers (REQ-PLAT-107) are admitted through the same record as first-party artifacts. REQ-SEC-340, REQ-SEC-341.
**Outline delta:** EXTENDS OL-025 and OL-086 (L3's outline ids) with the seam; L3 owns the policy.

## 3. Part S6-A — the trust model: principals, sources, trust domains and the admission record

### 3.1 Responsibility and boundary

`trust` decides **whether a given artifact may be placed, where, for whom and on whose decision**, records that decision, and checks it every time the artifact is loaded. It does not decide **what the artifact may do**: that is `authority`'s, at run admission and per effect (S3), and an admission only carries the authority the artifact *requests*. It does not run code: placement and sandboxing are `compose` and `sandbox` (K7, S1, S2). It does not distribute: catalogs, publishing and registries are U5's; S6 says what a catalog entry must pin. It does not set the dependency policy for Heniochos itself: L3 does, over the same verification engine (§7.4).

The threat model has four adversaries, each named so a requirement can say which one it stops:
- **A1, a malicious or compromised publisher** (account takeover, malicious maintainer, typosquat; OpenSSF malicious-packages scope, F5). Stopped by consent over a full capability summary (F3), the floor (Q-6), the malware feed (F5) and placement under the sandbox (F1); provenance expectations catch a *change* of source or builder (F7).
- **A2, a tampering registry, mirror, proxy or local disk.** Stopped by digest pins, registry signatures where offered, and verify-at-load (F2, F7, F8).
- **A3, a hostile repository** (a cloned project that ships extensions, MCP configurations, hooks or instructions). Stopped by project trust per content digest and tighten-only repository layers (F4, §7).
- **A4, the agent itself** (a model that installs, writes or reloads code). Stopped by making admission a principal action no run can hold and by the next-run rule (F17; S3 F18).

Out of scope: a malicious first-party release (L3, L4 and release engineering), side channels inside one process (F12), and a compromised local user account (R2 §7.6 threat model).

### 3.2 Alternatives considered

| Option | Seen in | Verdict | Why |
|---|---|---|---|
| Trust by directory (`trust this folder`) | pi (F4), Gemini CLI folder trust (P4r1 F8) | **rejected** as a widening switch; kept as a scope for digest-keyed decisions | A path decision silently covers later content; pi itself says it is not a boundary |
| Trust by name or version range, auto-update | Kilo `@latest` (P4r1 F16), Qwen default `latest` (F2), Claude Code auto-update (F3) | **rejected** | Executed code changes with no decision |
| Content-hash approval, re-asked on change | Codex hook trust (F2), Gemini agent files (P4 F26), Claude community SHA pins (F11) | **adopted**, generalised to every executable surface and every kind | The only shipped mechanism that binds a decision to what runs |
| Diff-based consent over a rendered summary | Gemini (P4r1 F9), Qwen (F3) | **adopted with a stricter summary** | Gemini's summary omits hook commands; the summary must be complete |
| Malware-feed blocking | goose OSV (F5) | **adopted as one recorded input**, fail-closed at admission | goose fails open and parses tokens from commands |
| Publisher signing with long-lived keys (PGP-style) | npm's PGP registry signatures, deprecated in 2023 (F7) | **rejected** | Key management and revocation are the hard part (Sigstore overview, F7); npm moved to registry ECDSA signatures plus Sigstore provenance |
| Sigstore/SLSA provenance, mandatory for everything | — | **rejected as a universal bar**; required per scope by operator choice | 16 % coverage in the sample (F8) |
| TUF-backed Heniochos registry | TUF (F9) | **deferred to U5 (C2)** | Hosted public registry is a non-goal; TUF's attack list applies to the local store now |
| In-process trust with language isolation (vm, Proxy, SES) | DeepSeek Harness vm (P2 F15), LavaMoat (F12) | **rejected as a placement class**; SES optional as C2+ defence in depth | No protection of availability or memory; same agent (F12) |
| Allowlist of commands fetched from a URL | goose `GOOSE_ALLOWLIST` (F5) | **adopted in substance** as operator policy over sources and digests, not command strings | Exact command strings miss version changes behind the same command |

### 3.3 Principals, sources and artifacts

**Principals who can admit** (S3's layering, applied to admission; F19 for the in-process rule):

| Scope | Who decides | May admit | May not |
|---|---|---|---|
| `machine` | operator | any kind and placement, including third-party `in-process`; may pre-admit for unattended runs | lift the floor of S3 by admission (admission is not authority) |
| `user` | the principal | packages for `component-host`, MCP servers, skills, plugins whose members fit these rules | third-party `in-process` placement |
| `workspace` | the principal, for one canonical path and one content digest of that workspace's trust-requiring resources (§7) | the repository-supplied extensions listed in that digest | anything not in the digest; any widening |
| `definition` | the principal or operator, for one definition digest | the artifacts a definition references, for runs of that definition only | anything else |

A run is never a principal: it cannot admit, revoke or edit records (S3 F18; REQ-SEC-337).

**Sources.** A source is where an artifact is resolved from: a package registry (npm), a git host, a catalog (a marketplace-style list of entries, F11), the MCP Registry or a downstream aggregator (F6), or a local path. Operator policy lists permitted sources per scope; an artifact resolves only from the source its record names, never through a fallback mirror (P2 F13). Source and catalog names are claims and are recorded as such (F6).

**Artifact identity per kind** (the subject of a record):

| Kind | Coordinates (resolution input) | Artifact digest (identity) | Load-time check |
|---|---|---|---|
| package | registry, name, resolved version | registry integrity (`sha512:<hex>`, U1 §3.7) **and** installed tree digest of the package and its installed closure (`sha256:<hex>`) | tree digest (F8) |
| MCP server, stdio | configured id; package coordinates or binary path | package digests as above, plus `binaryDigest` of the executable that is spawned (K3 §7.9) | binary digest before spawn (K3 §7.10 `refused`) |
| MCP server, HTTP | configured id; URL | identity tuple: URL origin, TLS server name, OAuth issuer (no code digest exists) | origin and issuer at connect; certificate per S4's egress rules |
| skill | source and path | tree digest of the skill directory (`SKILL.md` plus every file) | tree digest at load |
| plugin | catalog entry | tree digest of the plugin bundle plus each member's own digest | each member's own check |

### 3.4 The admission record `heniochos/admission@1` (answers K7 open question 11, first half, and U1 open question 8, second item)

```ts
// contracts/authority (types only). Digest notation as U1 §3.7; canonical JSON and the digest primitive are R2's.
interface AdmissionRecord {
  schema: 'heniochos/admission@1'
  id: AdmissionId                              // = digest(canonical(record minus id, status, statusHistory))
  subject: AdmissionSubject
  placement: 'in-process' | 'component-host' | 'sandboxed-exec' | 'mcp-stdio' | 'mcp-http'   // K7 §4.4 plus K3 §7.3
  scope: { level: 'machine' | 'user' | 'workspace' | 'definition'
           workspace?: { canonicalPath: string; trustSetDigest: Digest }    // §7.2
           definition?: Digest
           expiresAt?: Instant }
  capabilitySummary: { digest: Digest; surfaces: ExecutableSurface[] }      // F3; every executable surface
  requests: GrantRequest[]                     // S3 §3.7 shape; a request, never a grant (K7 §5.4 rule 4)
  mcp?: McpAdmission                           // §6.3, MCP servers only
  members?: AdmissionId[]                      // plugins only (§5)
  evidence: VerificationEvidence[]             // §7.4; integrity, signature, provenance, malware feed, release age, review
  expectations?: ProvenanceExpectations        // F7; fixed at first admission, carried forward by updates
  tcb?: { inProcess: true; keys: 'in-memory-reachable' }   // required when placement = 'in-process' and subject is third-party (F19)
  decidedBy: { principal: PrincipalId; scope: AdmissionScopeLevel; approvalClass: 'principal' | 'human-interactive'
               decision: EventRef }            // the trust.admission.recorded event
  supersedes?: AdmissionId                     // the previous version's record (updates)
  status: 'active' | 'superseded' | 'revoked' | 'quarantined'
  statusHistory: { status: AdmissionStatus; at: Instant; cause: RevocationCause | 'update'; by: PrincipalId | 'feed' }[]
}
interface AdmissionSubject {
  kind: 'package' | 'mcp-server' | 'skill' | 'plugin'
  coordinates: { source: SourceRef; name: string; version?: string; ref?: string; url?: string }
  artifactDigest: Digest                       // tree digest (package, skill, plugin) or binary digest (stdio)
  registryIntegrity?: Digest                   // registry-published integrity, when one exists
  identity?: { origin: string; tlsServerName: string; issuer?: string }   // HTTP MCP servers
  firstParty: boolean                          // true only for artifacts in a Heniochos release manifest (§7.4)
  publishedAt?: Instant                        // drives the floor (§4.4)
  claimedPublisher?: string                    // registry namespace or catalog owner (F6), evidence only
}
type ExecutableSurface =
  | { kind: 'component'; componentKind: ComponentKind; slot: SlotKeyRef; placement: Placement }
  | { kind: 'command'; role: 'mcp-stdio' | 'lsp' | 'hook' | 'bin' | 'tool'; argv: string[]; event?: string }
  | { kind: 'script'; path: string; digest: Digest }                // skill or plugin scripts
  | { kind: 'remote'; role: 'mcp-http'; url: string }
  | { kind: 'instructions'; path: string; digest: Digest }          // context-bearing text (skills, plugin agents)
interface ProvenanceExpectations { sourceRepository?: string; builderId?: string; publisherIdentity?: string
                                   formedAt: Instant; model: 'tofu' | 'operator' }   // SLSA's forming models (F7)
type RevocationCause = 'principal' | 'malware_advisory' | 'provenance_downgrade' | 'digest_mismatch'
                     | 'expired' | 'superseded' | 'operator_policy'
```

**Rules.**
1. **Content-addressed and append-only.** The id is the digest of the decision's content, so the same decision has the same id on any machine. Status changes append to `statusHistory`; nothing is rewritten. The store keeps every record (a revoked record explains past runs).
2. **What in-process placement checks** (K7 REQ-KRN-216, made concrete). For each `in-process` instance whose package is not first-party, the compiler requires a record with `status: 'active'`, `placement: 'in-process'`, the instance's `implDigest` equal to `subject.registryIntegrity` (registry packages, U1 §3.7) or to `subject.artifactDigest` (locally packed builds), a scope that covers the run (machine; or the run's definition digest; workspace scope never allows in-process), an unexpired `scope.expiresAt`, and `tcb` present. Any failure is a typed compile issue (`trust/not_admitted`, `trust/digest_mismatch`, `trust/revoked`, `trust/scope`), never a silent move to another placement. At assembly, before the module is imported, `verifyLoad` compares the installed tree with `subject.artifactDigest` (F8: the registry integrity says what was published, the tree digest says what is on disk).
3. **Outside the plan digest.** The plan carries `admission?: AdmissionId` on each component instance as a binding fact excluded from the plan digest (F13); `compose.plan.bound` lists the admission ids so a run's record names the decisions it relied on.
4. **Requests, not grants.** `requests` uses S3's `GrantRequest` shape and flows into `RunAdmission.requested` at run admission like a definition's requests: filtered by operator and user layers, turned into `ask` grants interactively, refused or dropped unattended (S3 §3.6). An admission can never satisfy the floor or a forbid.
5. **Where it lives.** The admission store sits in the operator or user configuration directory, outside every compiled sandbox profile and every repository (S3 §3.5 invariant 2 extended to the admission store), written only through `trust`'s principal-action API.
6. **First-party records.** A Heniochos release ships a signed manifest of its packages' digests (L3 and L4 own the signing); `trust` treats an artifact whose digest is in an installed release manifest as first-party, so the load-time check covers first-party code too, and native helpers keep L1's own digest check (REQ-PLAT-109).

### 3.5 Trust domains for component hosts (answers K7 open question 11, second half)

- **Definition.** A trust domain is the pair (artifact digest, compiled profile digest). One component-host process serves one trust domain per run (F14).
- **Consequences.** Two different packages never share a host; the same package used in two slots with the same compiled profile shares one; the same package under two different grant profiles gets two hosts, because a profile is per process (S3 §4.8).
- **Operator-declared domains.** An operator may group several artifacts into one domain (for example the members of one plugin, or several packages from one verified publisher) by a machine-scope record whose subject is the group; the group is recorded on `compose.component.placed`.
- **Unadmitted components.** Each unadmitted package gets its own domain, so an unadmitted component can never share memory with an admitted one.

### 3.6 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// <scope>/trust — standalone part; depends on contracts only (A3 parts.csv lists authority as a seam it uses, not an import).
declare function createTrust(
  cfg: { store: AdmissionStoreRef; policy: TrustPolicy; releaseManifests?: ReleaseManifestRef[] },
  deps: { sink?: EventSink; collectors?: EvidenceCollector[]; clock?: MonotonicClock; approvals?: ApprovalChannel }
): Trust | Refusal                                             // a missing store or invalid policy refuses (K7 REQ-KRN-201)

interface Trust {
  // pure, offline checks (used by compose at compile, by loaders at load, by a hand-rolled loop directly)
  checkPlacement(i: { kind: ComponentKind; implDigest: Digest; placement: Placement; run: RunScope }): Admitted | TrustIssue
  verifyLoad(a: { admission: AdmissionId; installedPath: string }): Promise<LoadVerified | TrustIssue>   // recomputes the tree digest
  mcpMapping(server: McpServerConfig, listDigest: Digest): McpAdmission | undefined                    // §6.3; undefined = unadmitted
  domainOf(i: { implDigest: Digest; profile: Digest }): TrustDomainId                                  // §3.5

  // flow operations (§4); each returns a proposal that a principal decides through the approval channel
  resolve(req: InstallRequest): Promise<Resolution | TrustIssue>         // coordinates → digests; no code runs
  verify(r: Resolution): Promise<VerificationReport>                     // evidence collection then pure evaluation (§7.4)
  propose(r: VerificationReport, scope: AdmissionScope): AdmissionProposal   // includes the capability summary and its diff
  admit(p: AdmissionProposal, decision: PrincipalDecision): Promise<AdmissionRecord | TrustIssue>   // principal action
  revoke(id: AdmissionId, cause: RevocationCause, by: PrincipalDecision | FeedSignal): Promise<void>
  quarantine(id: AdmissionId, cause: RevocationCause, by: PrincipalDecision | FeedSignal): Promise<void>
  list(filter?: { kind?: ExtensionKind; status?: AdmissionStatus }): AdmissionRecord[]
}
type TrustIssue = Refusal & { code: 'trust/not_admitted' | 'trust/digest_mismatch' | 'trust/revoked' | 'trust/scope'
  | 'trust/feed_unavailable' | 'trust/floor' | 'trust/provenance_downgrade' | 'trust/signature_invalid'
  | 'trust/source_not_permitted' | 'trust/rollback' | 'trust/install_script' | 'trust/summary_changed' }
```

### 3.7 Standalone-adoption story (Q-20)

A team that adopts only `trust`, with no kernel, `compose` or ledger store, gets three things in about 30 lines:
- **Gate its own plugin loader.** Before `import()`-ing a third-party module, it calls `checkPlacement` and `verifyLoad`; a revoked or changed package refuses with a typed issue (U1 §7.3's `verifyAdmission` example is this call).
- **Admit MCP servers for any MCP client.** It calls `mcpMapping(server, listDigest)` to obtain per-tool classes, idempotency and probes for its own scheduler, or `undefined` to apply its conservative defaults.
- **Run the same supply-chain checks in CI.** It calls `resolve` and `verify` over its lockfile and fails the build on a `TrustIssue` (the L3 seam, §7.4).

With an in-memory sink it still gets events; with no approval channel, `admit` requires a `PrincipalDecision` produced by the application itself (for example a CLI confirmation), recorded as such.

### 3.8 Data model and ledger events (`trust.*`, R1 family 6, Authority)

| Event | When | Body (structural; captured content by reference) | Durability and retention |
|---|---|---|---|
| `trust.verification.performed` | after `verify` | subject digests; evidence summary (kinds, results, collector versions, feed age); no package content | durable; audit |
| `trust.admission.proposed` | a proposal is shown | proposal digest; capability-summary digest and diff digest; approval class | durable; audit |
| `trust.admission.recorded` | `admit` | the record (it contains no captured content) | durable; audit (append-only) |
| `trust.admission.status` | revoke, quarantine, supersede, expire | id, new status, cause, by | durable; audit |
| `trust.load.verified` / `trust.load.refused` | each load of an admitted artifact in a run | admission id, recomputed digest, result, issue code | durable; audit |
| `trust.workspace.evaluated` | each run start in a workspace (§7.3) | canonical path, trust-set digest, members by path and digest, decision | durable; audit |
| `compose.plan.bound` (K7, extended) | run start | adds `admissions: AdmissionId[]` for in-process instances and `domains` for component hosts | K7's |

Admission events are written to the principal's own ledger stream (not a run's), because no run causes them; load events belong to the run that loaded. R2 owns the stream layout (open question 3).

### 3.9 Keystore and credentials (Q-48 consequence; F19)

- **Out of process** (component hosts, MCP stdio servers, sandboxed hooks and scripts): no keystore path in any compiled profile (S3 invariant 2), no key or credential over the host protocol or MCP (K7 §4.10), an explicit environment allowlist (S1 REQ-SEC-108), and secrets only through S4's destination-bound `secret.use`.
- **In process** (third-party, admitted): the record's `tcb` field states that the package joins the run's trusted computing base, including in-memory data keys; only operator scope may create such a record (REQ-SEC-339). A user who wants a third-party component without that exposure uses `component-host`.
- **Reading captured content** stays a principal action that no extension or run can hold (S3 F18).

### 3.10 Producers and consumers

Producers: `trust` (records, events, mappings); S7 (consent and approval channel, presentation); U5 (catalogs and sources); L3 and L4 (release manifests, policy for Heniochos's own artifacts); evidence collectors (registry, provenance, malware feed). Consumers: `compose` (placement check at compile and assembly, K7 §4.4); the MCP client (`mcpToolbox` `trust` seam, K3 §7.9); the skills and instructions loader (K5); `authority` (requests flow into run admission, S3 §3.7); R3 (admitted probes and keys through K3's `EffectSpec`); I1 (candidate packages from learning runs); H3 (annotations for hosted participants' own plugins, which `trust` does not admit, §5); audit projections and the web app (U3).

### 3.11 Failure and recovery

| Failure | Behaviour |
|---|---|
| Admission store missing or unreadable at compile | Every third-party in-process placement refuses (`trust/not_admitted`); first-party and out-of-process placements proceed; recorded |
| Digest mismatch at load (disk changed after admission) | `trust.load.refused{digest_mismatch}`; the component is not loaded; a non-removable slot ends the run with a typed outcome (K7 §4.6 `RunFailed`) |
| Record revoked while a run is live | In-process: the run is told at its next step boundary and ends with a typed terminal outcome whose cause names the revocation (outcome name: K1 and X1); out of process: the host is stopped through the box's kill path and in-flight effects become `unknown` (R3 §4.3) |
| Malware feed unavailable | §4.3 policy (fail closed at admission; cached within maximum age at run admission) |
| Store corrupted (record id does not match content) | The record is treated as absent and the corruption recorded; restoring from backup re-verifies every id |
| Crash during `admit` | The record is written in one transaction with its event; a half-written proposal has no effect, and the proposal can be re-shown |

### 3.12 Authority and security obligations

- `trust` holds no grants and grants nothing; admissions are requests (rule 4).
- Admitting, revoking and quarantining are principal actions (`trust.admit`, `trust.revoke`, `trust.quarantine`) proposed for S3's `heniochos/principal-action@1` vocabulary (routed to X1); no run holds them, and a run's attempt to write the store is an `fs.write` the floor already forbids for configuration paths (S3 §3.5 floor).
- Evidence evaluation is pure and deterministic: given the same evidence and policy it gives the same verdict, so P-audit can recompute a past admission decision (S3 REQ-SEC-203's discipline).
- Nothing an extension says about itself (manifest permissions, `allowed-tools`, MCP annotations, catalog descriptions) is applied without a principal's decision; all of it is recorded as claims.

### 3.13 Resource expectations

- Load-time verification: one tree digest per admitted artifact per run start, about 70 ms median for 41 MB across nine packages on one macOS host (F8); a cache keyed by (path, inode, mtime, size) may skip re-hashing within one process lifetime, never across runs.
- Admission-time verification: `npm audit signatures` took about 0.9 s for 122 packages (F8); provenance and malware-feed queries add one request per artifact, cached by digest.
- Component hosts: one sandboxed spawn per trust domain per run (K7 §4.7).

### 3.14 Acceptance criteria

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-S6-A1 | A third-party component placed `in-process` without a record, with a record for a different digest, with a revoked record, or with a workspace-scoped record is refused with the matching `trust/*` issue, and with a matching active machine-scope record it loads and `compose.plan.bound` names the record | fixture-verified | C0 (operator-file records) |
| AC-S6-A2 | Changing one byte of an admitted package's installed tree (a documentation file) makes the next load refuse with `digest_mismatch` | fixture-verified | C0 |
| AC-S6-A3 | Two different admitted packages in `component-host` placement run in two processes; the same package in two slots with the same profile runs in one | fixture-verified | C1 |
| AC-S6-A4 | A run that proposes an `fs.write` to the admission store or calls an admission API is denied and recorded; no record changes | fixture-verified | C1 |
| AC-S6-A5 | Recomputing a recorded admission verdict from its stored evidence and policy gives the same verdict | fixture-verified | C1 |
| AC-S6-A6 | Standalone: a 30-line loader with no kernel or `compose` gates `import()` on `checkPlacement` and `verifyLoad` and refuses a changed package | fixture-verified (kit S0–S4) | C1 |

### 3.15 Tier hypothesis, build round and theses

- **C0 (build round 1):** the record schema in `contracts`; operator-written record files; the compile-time placement check and the load-time digest check for in-process third-party code; `trust.load.*` events; extension processes under the sandbox (already K3 and K7 at C0); skills' digests recorded (P12 REQ-POS-1406's C0 clause).
- **C1:** the `trust` package: the admission store, the flow of §4, evidence collectors, MCP mappings (§6), workspace admissions (§7), revocation and quarantine, the shared verification engine.
- **C2:** plugin bundles as composite admissions (§5), team-shared records signed by an operator (with U4 and U5), optional SES defence in depth for admitted in-process code (§9), learning-run candidates through I1 (§8).
- **Theses.** T2 **supports** (placement by trust with fail-closed refusal and no unsandboxed extension process is a default-on safety property incumbents lack, F1); T7 **supports** (`trust` adopts standalone as a loader gate, an MCP mapping source and a CI check, §3.7); T3 **supports** (admission stays outside the plan digest, so authority changes do not perturb factor identity, F13).

## 4. Part S6-B — the install and update flow (state machine)

### 4.1 Responsibility and boundary

The flow turns a request ("add this MCP server", "install this package", "use this skill", "update everything") into recorded admissions, and keeps them true over time. It owns the order of steps and what each step must establish; S7 owns how consent is presented, U5 owns where artifacts come from, and `compose`, K3 and K5 own loading.

**Who can start it.** A principal through a surface (CLI, web app, server API), or an operator policy file. Never a run: a model tool that installs is not offered, a definition cannot cause an install (K7 §5.4 rule 1), and a run that writes an extension declaration into the workspace has written a file, not admitted anything (F17; REQ-SEC-313).

### 4.2 State machine (one admission subject)

```mermaid
stateDiagram-v2
  [*] --> Discovered: principal names coordinates, catalog entry or registry name
  Discovered --> Resolved: resolve version/ref → artifact digests and closure (no code runs)
  Discovered --> Rejected: source not permitted / name imitates a reserved namespace
  Resolved --> Pinned: fetch into the content-addressed extension store; install scripts disabled; digests recomputed
  Resolved --> Rejected: younger than the 7-day floor (no security exception) / lower than an admitted version (rollback)
  Pinned --> Verified: integrity ✓, registry signature ✓ where offered, provenance vs expectations, malware feed clear
  Pinned --> Rejected: digest mismatch / invalid signature / MAL advisory / feed unavailable (fail-closed policy)
  Verified --> AwaitingConsent: proposal = capability summary + diff + evidence + requested authority
  AwaitingConsent --> Admitted: principal approves at the required scope and approval class
  AwaitingConsent --> Rejected: principal declines / deadline passes
  Admitted --> Loaded: a run's compile/assembly checks the record; load-time digest verified
  Loaded --> Admitted: run ends (record unchanged)
  Admitted --> UpdatePending: newer version resolved (manual or scheduled check; never auto-applied)
  UpdatePending --> Resolved: re-enter the flow for the new version
  Admitted --> Superseded: the new version's record is admitted (supersedes points back)
  Admitted --> Revoked: principal / operator policy / malware advisory / expiry
  Admitted --> Quarantined: malware advisory or digest tamper found; files kept for forensics
  Revoked --> [*]
  Quarantined --> [*]: only an operator may clear (new admission of a new decision)
  Superseded --> [*]
  Rejected --> [*]
```

**Step obligations.**
1. **Resolve.** Turn coordinates into a closure of exact artifacts with digests, from the permitted source only (no fallback mirror, P2 F13). For npm packages: the lockfile's resolved versions and integrities. For git sources: a full commit SHA (a tag or branch is resolved once, then the SHA is the pin, F11). For HTTP MCP servers: the identity tuple (§3.3). No code runs.
2. **Pin.** Fetch into a content-addressed extension store outside every workspace, with install scripts disabled for every package in the closure (U1 §3.3 P9 applied to extensions; LavaMoat and Kilo disable them by default, F12, P4r1 F16; Claude Code never runs them for npm sources, F11). A package that needs a build or native step is refused with `trust/install_script` unless that step is admitted separately as a `sandboxed-exec` command in the capability summary. Recompute the integrity and the installed tree digest.
3. **Verify.** Collect evidence (networked, cached by digest) and evaluate it (pure, offline; §7.4): integrity; registry signature where the registry offers signatures (npm always does, F8), where a missing or invalid signature refuses; provenance where present, checked against the expectations (first admission: proposed as new expectations; update: compared, F7); malware feed over every artifact in the closure (F5); release age against the floor (§4.4).
4. **Consent.** Show the capability summary (every executable surface, F3), its diff from the superseded record, the evidence, any provenance downgrade, and the requested authority. The approval class is `principal` for user and workspace scope and `human-interactive` for any in-process placement or any provenance downgrade (S3 approval classes; F19).
5. **Admit.** Write the record and its event in one transaction.
6. **Load.** At each run's compile and assembly: `checkPlacement` (offline), then `verifyLoad` before the first byte of the artifact is executed or loaded into context.
7. **Update.** A newer version enters at Resolve. If the capability summary and expectations are unchanged, consent may be a lighter update decision at the same approval class; if either changed, full re-consent with the diff. A run in progress keeps its plan (K7 REQ-KRN-218), so an update takes effect at the next run.
8. **Revoke or quarantine.** §3.11 describes the effect on live runs.

### 4.3 The malware feed and its outage rule

- **At admission and update** the feed is queried for every artifact in the resolved closure by name, version and, where the feed accepts it, package URL (F5). A `MAL-*` hit rejects; a non-malware vulnerability advisory is evidence shown at consent, not a rejection (L3 may set a severity policy for Heniochos's own distribution).
- **Outage at admission:** the default is fail-closed (`trust/feed_unavailable`), because admission is a deliberate, retryable act and goose's fail-open default is the gap F5 found. An operator may set `feed: 'advisory'` per scope, which records the outage as evidence.
- **At run admission** previously admitted artifacts are re-checked against a cached feed snapshot with a maximum age (default 24 hours, a knob). A hit revokes or quarantines (cause `malware_advisory`). A snapshot older than the maximum age is recorded as `stale` (TUF's freeze attack, F9): interactive runs show it; unattended runs proceed for already-admitted artifacts unless the operator sets `staleFeed: 'refuse'`. This trades availability for detection latency, a posture default within Q-41's spirit (no silent pass: the staleness is recorded), which S7 may present differently (open question 6).

### 4.4 The release-age floor and the Q-47 exception for extension updates

- **The floor.** An artifact whose publish time is less than 7 days before the admission is rejected (`trust/floor`), for first admissions and updates alike; the publish time is evidence in the record (Q-6; L1 F16 showed the floor must be configured, not assumed). The floor applies to every artifact in the closure, as pnpm and Bun do for transitive dependencies (L1 F16).
- **The exception (Q-47).** A release flagged as a security fix may be admitted inside the floor after a recorded review, which is a principal action of class `human-interactive` and records: (a) an advisory id from a source other than the release itself (an OSV or GHSA record naming the fixed version); (b) the release notes reference; (c) the integrity and registry-signature check, and the provenance check against the *unchanged* expectations. If the expectations changed (another source repository or builder), the exception does not apply, because that is the signature of an account takeover (F18 counter-evidence). If the capability summary changed, re-consent is required as for any update.
- **Who sees it.** The exception and its review are recorded on the record (`evidence` kind `floor-exception`) and on `trust.admission.recorded`, so L3's dependency records and S6's admissions share one shape for the same exception (§7.4).

### 4.5 Failure and recovery

- A fetch that fails mid-closure leaves no record; the store keeps only fully verified closures (mix-and-match, F9).
- A principal who declines leaves a `Rejected` record of the proposal, so the same artifact is not re-proposed silently by a scheduled update check.
- If the extension store is deleted, every admitted artifact fails its load-time check; re-fetching the same digests restores them without re-consent, because the decision was about the digest.

### 4.6 Acceptance criteria

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-S6-B1 | Installing a fixture package with a `postinstall` script runs no script and is refused with `trust/install_script` unless the step is admitted as a sandboxed command | fixture-verified | C0 (scripts never run) / C1 (refusal path) |
| AC-S6-B2 | A fixture registry that serves a tarball whose integrity differs from the lockfile, or a version whose registry signature is invalid, is rejected before consent | fixture-verified | C1 |
| AC-S6-B3 | An update whose only change is a hook command re-asks with that command in the diff; an update that drops a previously present provenance attestation re-asks at `human-interactive` naming the downgrade | fixture-verified | C1 |
| AC-S6-B4 | A version published 3 days earlier is rejected; the same version with a recorded security review (independent advisory id, unchanged expectations) is admitted; with a changed source repository it is rejected | fixture-verified | C1 |
| AC-S6-B5 | With the malware feed unreachable, admission fails closed by default and succeeds with `advisory` recorded under that policy; at run admission a stale snapshot is recorded | fixture-verified | C1 |
| AC-S6-B6 | Live: one real admission of the reference agent's chosen MCP server package from the public npm registry records integrity, registry signature, provenance (or its absence) and the feed result | live-executed | C1 (build round 2) |

## 5. Part S6-C — the four extension kinds (matrix)

### 5.1 Responsibility and boundary

This section is the unit's acceptance criterion: each of the four kinds the brief names, across the same seven properties. A **package** is npm code that provides components (slot fillers, tool groups, validators, strategies) to `compose`. An **MCP server** is a tool provider reached over MCP (K3 §7). A **skill** is an Agent Skills directory (F10; K5 owns its semantics). A **plugin** is a bundle that groups members of the other kinds plus hooks and definitions, as Codex and Claude Code plugins do (P6 F22; F11). Hooks and referenced executables are not a fifth kind: they are members of a plugin or argv data in a definition (K7 §5.4 rule 3), and the matrix covers them under plugins.

### 5.2 The matrix

| Property | Package | MCP server | Skill | Plugin |
|---|---|---|---|---|
| **Identity and pin** | registry integrity plus installed tree digest of the package and its closure; resolved from one permitted source; never a range or `@latest` at load (F2) | stdio: configured id plus package digests plus spawned `binaryDigest`; HTTP: configured id plus URL origin, TLS server name and OAuth issuer (F6; §6.2) | tree digest of the directory (`SKILL.md` and every file); the spec has no version field, so the digest is the version (F10) | tree digest of the bundle plus each member's own record (composite) |
| **Verification** | integrity (mandatory), registry signature (mandatory where offered), provenance against expectations (where present; operator may require), malware feed over the closure, release-age floor (F7, F8, F5, §4.4) | as package for the stdio package; binary digest before every spawn (K3 §7.10); HTTP: TLS and issuer at connect, no code verification possible | integrity of the tree; if published as a package, the package checks apply; scripts' digests in the summary | each member verified by its kind; the bundle tree digest covers files no member claims |
| **Placement and sandbox** | first-party: `in-process`; third-party admitted at machine scope with `tcb`: `in-process`; otherwise `component-host` per trust domain (§3.5), under a profile compiled from the run's grants (S3 §4.8) | stdio: `mcp-stdio` process under the sandbox with no network or workspace write unless granted (K3 §7.3, REQ-KRN-441); HTTP: through the egress proxy | body: context only, as untrusted third-party text with provenance; `scripts/`: `sandboxed-exec` effects decided per call (K7 REQ-KRN-211) | members placed by their own kind; hooks are `sandboxed-exec` effects; LSP servers are `component-host`-style processes under the sandbox; never a process outside the sandbox (F1) |
| **Authority** | `requests` in the record flow into run admission; nothing is granted by admission; tool calls go through the monitor (S3) | `mcp.call` plus kinds the record maps per tool (§6.3); annotations never widen (K3 §7.7 rule 1) | `allowed-tools` is a request that may become `ask` grants; scripts need `exec` grants like any command (F10) | the union of members' requests, each attributed to its member; a plugin cannot request on a member's behalf more than the member's own record |
| **Audit record** | `trust.verification.performed`, `.admission.recorded`, `.load.verified`/`.refused`; `compose.plan.bound` lists in-process admissions; component events carry the instance id (K7 REQ-KRN-232) | the same plus K3's `tools.mcp.connected` with `listDigest`; mapping suspension recorded (§6.4) | the same; the skill's digest recorded on every run that loads it (P12 REQ-POS-1406, C0 clause) | the same per member, plus the bundle record |
| **Update and re-consent** | new version re-enters the flow; capability-summary or expectations change → re-consent with diff; otherwise a recorded update decision; floor and Q-47 exception apply (§4.4) | as package for stdio; for HTTP, a change of origin or issuer is a new subject (unadmitted until admitted); a changed `tools/list` digest suspends mappings (§6.4) | any byte change is a new digest; a body-only change is an update decision; a script change is a summary change (re-consent) | any member change or member set change is a summary change (re-consent) |
| **Revocation and quarantine** | new runs refuse; live in-process runs end at the next step boundary; component hosts stopped; quarantine blocks the digest (§3.11) | tools absent from new runs; live server process stopped; in-flight effects `unknown` (R3) | not loaded by new runs; a loaded body cannot be removed from a live context, so a revocation for malicious content ends the run (whether a rewind can remove it is R4's) | cascades to every member admitted through the bundle |
| **Tier** | C0 (in-process check, load digest); C1 (full flow) | C0 (unadmitted defaults, K3); C1 (admission and mappings) | C0 (digest recorded, scripts sandboxed); C1 (admission) | C2 (with U5) |

### 5.3 What `trust` does not admit

- **A hosted participant's own extensions** (for example Claude Code plugins inside a hosted Claude Code run) run inside the participant, outside Heniochos's decision point; the box bounds them and H3 annotates the run (S3 §6.3 last row; H1 §3.9 rule 7). `trust` records which participant-side extension settings the adapter passed (H1 REQ-HST-122's settings isolation), but does not pretend to admit them.
- **Model-provider-side tools** are authorised with the model route (S3 §4.3).
- **Definitions, profiles and prompts** are data, safe to load (K7 §5.13); they are content-addressed (P12 REQ-POS-1406) and selected by digest, but they need no admission because loading executes nothing. A definition that *references* an executable makes that executable part of its own run's effects (K7 REQ-KRN-211), and a definition that references a component can only select admitted components (K7 REQ-KRN-210).

### 5.4 Acceptance criteria

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-S6-C1 | One fixture per kind (package, stdio MCP server, HTTP MCP server, skill with a script, plugin bundling a hook and a skill) passes the flow and appears in the matrix's audit events; changing one executable surface of each re-asks | fixture-verified | C1 (plugin C2) |
| AC-S6-C2 | A skill script, a plugin hook and an MCP stdio server each run under the sandbox with the run's compiled profile; a write outside the workspace from each is denied by the profile | fixture-verified; live-executed (macOS and Linux) | C0 (MCP stdio, skill script) / C1 (hooks) |
| AC-S6-C3 | A skill's `allowed-tools` naming `Bash` produces no grant; the run's first `exec` still asks or is denied per policy | fixture-verified | C0 |

## 6. Part S6-D — MCP server admission and the admission-mapping table

### 6.1 Responsibility and boundary

This part answers K3 open question 9 (the MCP server admission record and the annotation-to-class mapping), the "admitted probes" half of FND-R3-009, the key-forwarding item U1 routed from FND-R3-005, and OBS-R3-004. K3 keeps the client, negotiation, listing and calling (K3 §7); R3 keeps the effect classes, delivery and recovery (R3 §4); S3 keeps the decision. S6 supplies the record those parts consult.

### 6.2 Server identity in the record

| Transport | Subject key | Changes that make the server *unadmitted* again |
|---|---|---|
| stdio | configured server id (the namespace, K3 §7.7 rule 2) + package coordinates and digests + `binaryDigest` of the spawned executable (K3 §7.9) | any digest change; a different command or argv (the capability summary includes the launch argv) |
| Streamable HTTP | configured server id + URL origin + TLS server name + OAuth issuer (K3 §7.3: credentials keyed by issuer) | a different origin, server name or issuer; the registry name never substitutes for these (F6) |

An admitted HTTP server is still reached only through the egress proxy with S4-injected credentials (K3 §7.3); admission adds trust in its *metadata*, not a network grant.

### 6.3 The per-tool mapping (the annotation-to-effect-class mapping the record unlocks)

```ts
interface McpAdmission {
  listDigest: Digest                         // K3 §7.4: the tools/list digest the mappings were reviewed against
  revision?: string                          // negotiated revision at review (K3 §7.2); informational
  tools: Record<string /* tool name */, McpToolMapping>
  defaultForUnlisted: 'unadmitted'           // closed: a tool not listed gets K3's unadmitted row
}
interface McpToolMapping {
  effectClass: EffectClass                   // a ceiling: K3's per-call classifier may only make it riskier
  idempotency?: { mode: 'natural' | 'precondition' | 'key'
                  key?: { carrier: 'argument' | 'header'; field: string; format: 'string'; expiresAfter?: Duration }
                  precondition?: { argument: string; meaning: string } }   // R3 §4.1: no 'idempotent' without a mode
  probe?: { tool: string; by: 'key' | 'handle' | 'args'; match: ProbeMatch; consistency: 'read-your-writes' | 'eventual' }
  requires?: CapabilityRequirementTemplate[] // extra kinds beyond mcp.call, scopes derived from validated args (S3 §3.4)
  concurrency: 'shared' | 'exclusive'        // K3 §7.7
  outputTrust: 'trusted' | 'untrusted'       // default untrusted when openWorldHint is true or absent (K3 §7.7)
  proposedFrom: { annotations: McpAnnotations; description?: Digest }   // what the reviewer saw; evidence only
}
type ProbeMatch = { compare: JsonPointer[]; applied: 'all-equal' | 'exists'; notApplied: 'absent' | 'differs' }
```

**Rules.**
1. **Annotations propose; the record decides.** When a principal reviews a server, `trust` proposes each mapping from the annotations using K3's admitted row (`readOnlyHint` → `observe`; else `idempotentHint` → `idempotent`; else `irreversible`; `destructiveHint: false` alone lowers nothing) and shows the tool's description and schema. The principal confirms or changes each row. Only the record is applied (F15; K3 §7.7 rule 1; P3 REQ-POS-311).
2. **`idempotent` needs a mode.** An `idempotentHint` proposal is shown with no mode selected; the principal must pick `natural`, `precondition` or `key` with its field, or lower the class (R3 §4.1's registry rule applied to MCP). Evidence that hints and behaviour differ: the memory server's `create_entities` is annotated not idempotent but documents that existing names are skipped, which is natural idempotency (`modelcontextprotocol/servers@ef9808f71090:src/memory/index.ts#L780-L800`).
3. **Open world means emission.** A read-only tool with `openWorldHint` true or absent (the fetch server's `fetch`, F15) maps to `observe` with `outputTrust: 'untrusted'`, and its egress is still governed by the server process's network grant (K3 §7.3).
4. **A ceiling, never a floor.** The mapped class is the least cautious class a call can get; K3's per-call classifier and R3's unknown-class rule may still make a call riskier.
5. **Extra requirements are templates over validated arguments.** For example a GitHub server's write tools map `net.connect`-free per-call requirements (the server's egress is a process grant) but may add a `_github.repo{owner, repo}` extension kind for policy, which S3 denies unless a grant names it (S3 §3.7 extension kinds).

### 6.4 List changes

The mappings were reviewed against one `tools/list` digest. When K3 records a different `listDigest` (K3 §7.4), `trust` suspends the mappings: every tool falls back to the unadmitted row (`irreversible`, exclusive, `untrusted`), and the next interactive session shows a re-consent with the tool diff (added, removed, changed schema or annotations). Unattended runs proceed with the unadmitted row and record the suspension. A list that varies by credential (K3 §7.4: cache key includes credential identity) is reviewed per credential identity.

### 6.5 The admission-mapping table (OBS-R3-004)

Proposed mappings for the C0 and C1 targets, from documentation or code read at a pin (F15, F16). "Proposed" means the default a reviewer would be shown; each still needs a principal's admission. Consistency is `eventual` wherever the source is silent, which R3 treats as indeterminate on "not applied" (R3 §4.6).

| Target and operation | Proposed class | Idempotency (mode; key field) | Probe (tool or call; by; match) | Consistency | Source |
|---|---|---|---|---|---|
| MCP filesystem server `write_file` | `idempotent` | natural (same path and content leave the same state); no key | `read_text_file`; args; content equals | read-your-writes (local file, same server process; derivation) | `modelcontextprotocol/servers@ef9808f71090:src/filesystem/README.md#L205-L223` |
| MCP filesystem server `create_directory` | `idempotent` | natural; no key | `get_file_info`; args; exists | read-your-writes (derivation) | same |
| MCP filesystem server `edit_file`, `move_file` | `irreversible` | none ("can fail or double-apply"; "deletes source file") | `read_text_file` / `get_file_info`; args; post-state check | read-your-writes (derivation) | same |
| MCP git server `git_add` | `idempotent` | natural; no key | `git_status`; args | read-your-writes (local repository; derivation) | `modelcontextprotocol/servers@ef9808f71090:src/git/tests/snapshots/list_tools.json#L116-L143` and `modelcontextprotocol/servers@ef9808f71090:src/git/tests/snapshots/list_tools.json#L144-L175` |
| MCP git server `git_commit` | `irreversible` | none (annotated not idempotent; each call adds a commit) | `git_log`; args (message and parent at head); exists | read-your-writes (derivation) | same |
| MCP fetch server `fetch` | `observe`, output `untrusted` | — | — | — | `modelcontextprotocol/servers@ef9808f71090:src/fetch/src/mcp_server_fetch/server.py#L440-L452` |
| MCP memory server `create_entities` | `idempotent` (reviewer overrides the hint, rule 2) | natural (existing names skipped, per its description); no key | `read_graph`; args; entity names exist | read-your-writes (local store; derivation) | `modelcontextprotocol/servers@ef9808f71090:src/memory/index.ts#L780-L800` |
| GitHub MCP server `create_or_update_file` | `idempotent` | precondition: `sha` argument (the current blob SHA; "SHA MUST be provided for existing file updates") | `get_file_contents`; args (path, ref); blob SHA equals the expected result | eventual (undocumented) | `github/github-mcp-server@f38526264abb:pkg/github/repositories.go#L450-L462` |
| GitHub MCP server `create_pull_request` | `irreversible` | none (no key parameter; annotation sets only `readOnlyHint: false`) | `list_pull_requests`; args (`head`, `base`, state open); exists | eventual (undocumented) | `github/github-mcp-server@f38526264abb:pkg/github/pullrequests.go#L700-L711`; `github/github-mcp-server@f38526264abb:pkg/github/pullrequests.go#L1549-L1556` |
| GitHub MCP server `push_files` | `irreversible` | none | none read (surface `unknown` on doubt) | — | `github/github-mcp-server@f38526264abb:pkg/github/repositories.go#L1641-L1648` |
| GitHub REST `POST /repos/{o}/{r}/pulls` (through an HTTP tool or CLI) | `irreversible` | none (no idempotency key documented) | `GET /repos/{o}/{r}/pulls?head=…&base=…`; args; exists | eventual (undocumented) | https://docs.github.com/en/rest/pulls/pulls?apiVersion=2022-11-28 |
| git remote, `git push --force-with-lease=<ref>:<expect> <remote> <sha>:<ref>` (floor-forbidden by default, S3 `floor@1`; operator lift only) | `idempotent` | precondition: the expected remote ref value (`<expect>`; empty means "must not exist"); a repeated push of the same SHA reports the ref as up to date (natural) | `git ls-remote <remote> <ref>`; args; SHA equals | eventual for hosted remotes (undocumented) | https://git-scm.com/docs/git-push |
| npm registry `npm publish` | `irreversible` (a repeat fails rather than returning the first result) | none; `name@version` can never be reused | `npm view <name>@<version> dist.shasum`; args; equals the local tarball's shasum, absent means not applied | eventual (undocumented registry caching) | https://docs.npmjs.com/cli/v11/commands/npm-publish |
| npm registry reads (`npm view`, installs into the sandbox) | `observe` | — | — | — | same; R3 §4.2 |
| Keyed HTTP APIs (any API that documents `Idempotency-Key`) | `idempotent` | key: header `Idempotency-Key`, String, value = the R3 key; the API's published key expiry recorded and required to exceed the recovery horizon | optional, per API | per API | https://datatracker.ietf.org/doc/html/draft-ietf-httpapi-idempotency-key-header; A4 F18 via R3 F5 (Stripe) |
| Model provider APIs | `observe` (R3 F15) | — | — | — | R3 F15 |

**Readout.** No C0 target read forwards an idempotency key; recovery for the reference agent's external writes rests on preconditions (GitHub file updates, leased git pushes), natural idempotency (local file and git staging operations) and argument-based probes. Every documented probe against a hosted service is `eventual`, so a "not applied" answer there falls back to compensation or `unknown` (R3 §4.2 step 4). Keys matter for C1 HTTP integrations that document them.

### 6.6 Forwarded idempotency keys and admitted probes

- **Keys.** A tool forwards R3's key (`idempotencyKey(runId, effect)`, U1 §5.9) only when its mapping names a key carrier and field; for MCP the field is a tool argument the record names (the client sets it from the permit, never the model), or an HTTP header for HTTP servers that document one. A key on a riskier class is defence in depth and never changes delivery (R3 §4.1). A key the target expires sooner than the recovery horizon makes the mapping invalid at review.
- **Probes.** A probe tool must itself be mapped in the same record as `observe`; its call is a helper effect (R3 §4.6) decided by the monitor like any call; its matching rule is evaluated by Heniochos from the probe's validated result, never by asking the model; `eventual` turns "not applied" into `indeterminate`. A probe is admitted only for a server whose subject key is unchanged (§6.2) and whose list digest matches (§6.4).

### 6.7 Interfaces and the K3 seam

`mcpToolbox(servers, { trust })` (K3 §7.9) calls `trust.mcpMapping(server, listDigest)` after listing. A result fills each `ToolDefinition`'s `effect`, `execution` and output trust from the mapping and adds the mapped requirement templates; `undefined` leaves K3's unadmitted row. The mapping's `probe` and `idempotency` fill K3's `EffectSpec` additions (U1 §5.9: `probe?: { tool; by; consistency }`, `idempotency`).

### 6.8 Failure, acceptance and tier

- **Failure.** A probe tool missing from the list, a mapping naming a tool absent from the list, or a key field absent from the tool's input schema invalidates that tool's mapping (unadmitted row) and records why.

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-S6-D1 | An admitted fixture server whose tool is annotated `idempotentHint: true` gets `idempotent` only with a mode chosen in the record; without one the proposal cannot be admitted | fixture-verified | C1 |
| AC-S6-D2 | Changing the fixture server's `tools/list` suspends its mappings (tools become `irreversible`, exclusive, untrusted) until re-consent | fixture-verified | C1 |
| AC-S6-D3 | A crash after dispatching a mapped `create_pull_request`-shaped fixture call resumes by calling the mapped probe; an `eventual` probe answering "not applied" settles `unknown` rather than re-dispatching | fixture-verified | C1 |
| AC-S6-D4 | A keyed fixture HTTP API receives the R3 key in `Idempotency-Key`; a re-dispatch after a crash sends the same key and the fixture applies once | fixture-verified | C1 |
| AC-S6-D5 | A stdio server whose binary digest changed is spawned as unadmitted (K3 defaults), not with its old mappings | fixture-verified | C1 |

**Tier.** C0: K3's unadmitted defaults only (no admitted servers). C1: the record, mappings, keys and probes.

## 7. Part S6-E — project trust and the seam to L3

### 7.1 Responsibility and boundary

Project trust answers one question: what may a repository (a working directory the principal opened, possibly cloned from a stranger) cause a run to execute or load? It does not answer what the run may *do*; that is authority, where repository layers already only tighten (S3 §3.6; K7 REQ-KRN-212). It does not judge instructions; repository text is untrusted input whatever the decision (S5; F4).

### 7.2 The three rules

1. **Tighten-only, always.** A repository's policy, sandbox, budget and definition layers may narrow and never widen, whether or not the workspace is trusted (S3 §3.6; H1 F3 measured the same property in hosted Claude Code). There is no "trust this project" switch that widens anything (contrast pi's and Gemini CLI's folder trust, F4).
2. **Code-bearing resources are admitted per content digest.** The *trust-requiring set* of a workspace is every repository-supplied resource that would make a run execute or load code: extension and plugin declarations, MCP server configurations, hook declarations, skills that contain scripts, package declarations, and foreign configuration files that K5 decides to import (for example a repository's MCP server list in another harness's format). `trust` computes a digest over the canonical set (paths and file digests). A workspace admission names the canonical path *and* that digest, and admits each member through the normal flow at `workspace` scope. When the set's digest changes (a `git pull` adds an MCP server or changes a hook), the new or changed members are unadmitted until the principal decides again; unchanged members keep their records. Members without scripts and without executable content (a skill that is only text) still have their digest recorded, and their text enters context as untrusted input.
3. **Instructions are never trusted by this decision.** `AGENTS.md`, skill bodies and other context files load as untrusted third-party text with provenance and trust labels (S3 REQ-SEC-239), admitted or not.

| Situation | Interactive run | Unattended run |
|---|---|---|
| Trust-requiring set empty | proceeds | proceeds |
| Set present, no workspace admission | members are inert (not executed or loaded); a proposal is shown once per set digest | members are inert; the run proceeds and records `trust.workspace.evaluated{decision:'skipped'}` with the set digest; no prompt, no auto-trust |
| Set present and admitted at this digest | admitted members load (each with its load-time check) | the same |
| Set digest changed since admission | changed or new members inert until re-consent; unchanged members load | changed or new members inert and recorded |
| Operator pre-admitted the workspace set at machine scope by digest | loads | loads (the only unattended path; there is no `defaultProjectTrust: "always"` equivalent, F4) |

Workspace scope never allows third-party `in-process` placement (§3.3); a repository-supplied package becomes a `component-host` component at most.

### 7.3 Data, events and failure

- `trust.workspace.evaluated{canonicalPath, setDigest, members[], decision: 'admitted' | 'partial' | 'skipped'}` per run start (durable, audit); members are recorded by path and digest, not content.
- The canonical path is resolved through symlinks (pi canonicalises paths too, F4); a workspace reached through two paths has one decision.
- A set that cannot be read (permissions, size cap) is treated as present and unadmitted, and recorded.

### 7.4 The seam to L3 (dependency, licence and supply-chain policy for Heniochos's own dependencies)

L3 has not run, so S6 defines the seam and routes the policy (open question 4). The seam is one engine with two policy owners (F20):

```ts
// contracts/authority (types only); the evaluator is a pure function in trust, reusable by L3's CI action
interface VerificationEvidence {
  subject: { kind: ExtensionKind | 'dependency' | 'native-helper'; name: string; version?: string; digest: Digest }
  kind: 'integrity' | 'registry-signature' | 'provenance' | 'malware-feed' | 'vulnerability-feed'
      | 'release-age' | 'licence' | 'floor-exception' | 'review'
  result: 'pass' | 'fail' | 'absent' | 'stale' | 'unavailable'
  detail: Record<string, string | number | boolean>   // e.g. builderId, sourceRepository, feed snapshot age, advisory ids, SPDX id
  collector: { name: string; version: string }
  collectedAt: Instant
}
interface TrustPolicy {                                // written by L3 for Heniochos's distribution; by operators for extensions
  sources: SourceRule[]                                // permitted registries, git hosts, catalogs per scope; no fallback
  floorDays: number                                    // 7 (Q-6); exceptions only by recorded review (Q-47)
  requireProvenance: Scope[] | 'none'                  // default 'none' for transitive packages (F8)
  malwareFeed: { required: boolean; onOutage: 'fail' | 'advisory'; maxAgeHours: number }
  licences?: { allow?: SpdxExpression[]; deny?: SpdxExpression[] }   // L3's allowlist for the distribution; operator's own for extensions
  installScripts: 'never' | 'admitted-only'
}
declare function evaluate(e: VerificationEvidence[], p: TrustPolicy): { verdict: 'admit' | 'consent' | 'reject'; reasons: TrustIssue[] }
```

| Concern | Heniochos's own dependencies (L3) | Extensions (S6) |
|---|---|---|
| Who writes policy | the project (L3; CI-enforced) | the operator and the principal |
| When it runs | lockfile change, CI, release (REQ-PLAT-105, REQ-PLAT-112) | admission, update, run admission, load |
| Floor and Q-47 exception | pnpm `minimumReleaseAge` plus a reviewed exclude list (L1 F16); exception record of the same shape | `trust/floor` plus the `floor-exception` evidence (§4.4) |
| Provenance | L3 decides whether to require it for direct dependencies | operator choice per scope; expectations always kept (F7) |
| Licences | L3's allowlist governs what Heniochos *distributes* (Q-6, Q-35) | recorded as evidence; an operator may deny licences; Heniochos does not impose its distribution allowlist on a user's extensions, because it does not distribute them |
| Install scripts | none in Heniochos packages (U1 §3.3 P9) | never for extensions unless a step is admitted (§4.2 step 2) |
| Native helpers | digest recorded and verified before first use (REQ-PLAT-107, REQ-PLAT-109) | listed in the release manifest as first-party (§3.4 rule 6) |

### 7.5 Acceptance criteria

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-S6-E1 | A fixture repository that adds an MCP server configuration after its workspace was admitted makes that server inert in the next run, interactive and unattended, with `trust.workspace.evaluated{decision:'partial'}` | fixture-verified | C1 |
| AC-S6-E2 | An unattended run in an unadmitted workspace with a hook declaration runs without executing the hook and records the skip; no prompt is raised | fixture-verified | C0 (inert) / C1 (record) |
| AC-S6-E3 | A repository policy layer that adds a grant is rejected whole whatever the workspace admission says (S3 `widening_layer`) | fixture-verified | C0 |
| AC-S6-E4 | L3's CI check and S6's admission give the same verdict for the same evidence and policy (one evaluator, two callers) | fixture-verified | C1 |

## 8. Part S6-F — self-modification: learned harness changes reach execution only as admitted package versions

### 8.1 Responsibility and boundary

S6 owns the last step of any change to harness *code*: the gate between a candidate artifact and execution. I1 owns the pipeline that decides whether a candidate is worth promoting (proposal, counterexamples, matched-budget evaluation, holdout, canary); K5 and I1 own learned *declarative* artifacts (skills, memory, definitions), which take effect from the next run without admission because loading them executes nothing (K7 §5.13; P9 F30).

### 8.2 The route (F17)

```mermaid
stateDiagram-v2
  [*] --> Authored: a learning or coding run writes package source in its workspace (fs.write under its grants)
  Authored --> Built: a separate build step (a sandboxed-exec effect, or CI) packs it → artifact digest
  Built --> Verified: §4 verification; expectations: builder = the build step, source = the authoring run's commit
  Verified --> Candidate: record proposed with provenance {authorRun, baseVersion, inputsDigest}
  Candidate --> Evaluated: I1's gates (experiments against the incumbent; holdout) — I1's contract
  Evaluated --> Admitted: a principal admits (or I1 under a principal's standing, recorded decision); never the authoring run
  Admitted --> Loaded: a NEW run compiles a plan with the new implDigest
  Candidate --> Rejected
  Evaluated --> Rejected
  Loaded --> [*]
```

**Rules.**
1. **Never in the authoring run, never hot-reloaded.** A run's plan is fixed (K7 REQ-KRN-218); no part of Heniochos imports code into a running participant after compile, so there is no `/reload` path (contrast Letta mods, P9 F16).
2. **Out of process by default.** An agent-authored package is admitted for `component-host` placement; `in-process` requires an operator-scope record like any third-party package (F19), and K7 REQ-KRN-217 already forbids model-authored components in process in the run that authored them.
3. **Provenance names the author.** The record's evidence carries the authoring run id, the base package version and the digest of the inputs the run saw (P9 F29's provenance control), so a later audit can trace a regression to the learning run.
4. **Admission is a principal action** (REQ-SEC-337). I1 may automate the evaluation, but the admission it performs is under a principal's standing decision recorded as such, with the same approval class rules (§4.2 step 4).

### 8.3 Acceptance criteria

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-S6-F1 | A run that writes a new component package into its workspace and then proposes to load it gets no new component in its own plan; a later run loads it only after an admission record exists for its digest | fixture-verified | C0 (no in-run load) / C2 (candidate flow) |
| AC-S6-F2 | A candidate record names the authoring run, base version and inputs digest, and is refused if the run itself attempts to write the admission store | fixture-verified | C2 |

## 9. Hardened JavaScript compartments: assessment

**Question (S3 open question 6, U1 open question 8, FND-S3-021).** Should Hardened JavaScript compartments become a placement class between `in-process` and `component-host` for semi-trusted components?

**Answer: no placement class at C0–C2; an optional C2+ defence-in-depth mode inside `in-process` for admitted packages.** The reasons (F12):
1. **A placement class must state an isolation claim** (K7 §4.4's column). SES's own claims cover authority and intrinsics, not availability, memory or (on JavaScriptCore) stack contents, and its documentation says those need "a separate worker or process" (`endojs/endo@ebc7904d87b1:docs/lockdown.md#L1272-L1311`). A semi-trusted component that can loop forever or exhaust memory stops the run; the `component-host` process boundary handles both, at about 10 ms per domain on macOS (K7 §4.7).
2. **It would not reduce the admission burden.** A component in a compartment still runs inside the trusted computing base's process; the endowments a host grants it are capabilities the host must reason about (SES "Endowment Protection", `endojs/endo@ebc7904d87b1:packages/ses/README.md#L768-L776` read as part of the claims section). Admission would still be required for safety, so the class would add a mode without removing a decision.
3. **Compatibility and maturity.** The TC39 proposal is Stage 1 (F12), so the mechanism is a shim (`ses`) whose `lockdown` freezes shared intrinsics for the whole realm; Node's own `vm` is "not a security mechanism". Freezing intrinsics in the run's process affects every first-party part as well, which the U1 package conventions did not assume.
4. **Where it does help.** LavaMoat shows per-package least authority (no ambient `process`, `fs` or network unless a policy grants them) for real JavaScript applications (`LavaMoat/LavaMoat@8abaa9ba4b44:README.md#L35-L44`). For an operator who admits third-party code in process anyway, wrapping it in a per-package compartment narrows what an admitted but buggy or later-compromised package can reach. That is defence in depth *inside* the TCB, recorded on the plan (`compose.component.placed{hardened: true}`) and never counted as a sandbox or as a reason to admit.

**Consequences.** `Placement` keeps its four values (U1 §5.7 adds none); if C2 adopts the hardened mode it is a flag on `in-process`, an additive minor change; its compatibility cost and policy-generation workflow need an L7 measurement before X4 places it (open question 8). REQ-SEC-329.

## 10. Routed findings: dispositions

The 11 open or deferred findings whose last row names S6 (read with `grep '^<id>,' docs/planning/registers/findings.csv | tail -1`). Rule applied: where S6's part is resolved and any other unit's part is either landed or tracked by its own row or obligation, the superseding row is `accept` (or `adapt` where S6 changes the remedy) with every other landing kept; where the row is a multi-unit checklist whose other parts are still open and tracked only by this row, it stays `defer` with S6's part marked landed. The CSV rows are in "Proposed register entries".

| Finding | S6's part | Disposition | Where in this note | Proposed superseding row |
|---|---|---|---|---|
| FND-P2-004 (plugin supply chain) | in-process plugins with host authority; mirror fallback; no signing; model-driven install | resolved here (remedy adapted: a model-initiated install is not an escalation a run can be granted, it is a principal action no run holds) | §3.3 sources, §3.4 rule 2, §4.1, §4.2 steps 1–3; F1, F2, F7 | `adapt`; landing keeps U5 (distribution channels) |
| FND-P3-011 (default authority postures to avoid) | trusted in-process plugins | resolved here | §3.4 rule 2, §5.2 placement row; F1 | `accept`; landing keeps S1 and S3 (landed) |
| FND-P5-012 (Q-33 completeness, P5 rows) | trust model of Pydantic AI, Deep Agents and MAF extensions | resolved here: the Deep Agents JS, MAF and Pydantic AI Harness skills loaders were read at their pins (none verifies integrity or provenance; MAF and Pydantic tell users to load only trusted sources; none runs bundled scripts itself, though Pydantic notes a model with shell tools can); install-time execution does not arise because none installs skills; Deep Agents Python not read (deferred to K5 with skills semantics) | F10; What I did not examine | `defer`; S6 part landed; the other units' parts unchanged |
| FND-P6-016 (Q-33 completeness, P6 rows) | Codex hook execution isolation; Agents JS sandbox memory and skills capabilities; Claude plugins, skills and settings pages | Codex hook isolation and Claude plugin pages resolved here; Agents JS memory and skills capabilities and Claude skills and settings pages routed onward to K5 (skills and memory semantics) | F1, F2, F11 | `defer`; S6 part landed; new K5 items added; the other units' parts unchanged |
| FND-P4r1-009 (Gemini hook auto-trust; hook-only updates skip re-consent; Kilo `@latest`) | all three behaviours | resolved here | §4.2 step 7, §7.2 rule 2; F2, F3 | `accept`; landing keeps K5 (REQ-POS-711 hook-name compatibility map) |
| FND-P9-004 (agent-writable harness code hot-reloaded in process) | the route for harness code changes | resolved here | §8; F17 | `accept`; landing keeps K7 (landed) and names I1 for the pipeline |
| FND-P12-018 (OL-128 multi-item row) | content-addressed skills; hosted public registry a non-goal | resolved here for S6's part (skills admitted and recorded by digest; no registry assumed; a team registry is U5's question) | §3.3, §5.2, §5.3; F9 | `defer`; S6 part landed; U2, U3, U4, U5, S7, K4, R2 parts unchanged |
| FND-K7-008 (placement follows trust; admission records) | admission record format; trust domains | resolved here | §3.4, §3.5; F13, F14 | `accept`; landing keeps K7, K3 (answered at K3 §9.2) and L7 (OBS-K7-004) |
| FND-K3-015 (MCP metadata is third-party input) | the admission record | resolved here | §6.2–§6.4; F15 | `accept`; landing keeps K3 and S5 |
| FND-S3-021 (Hardened JS compartments, remaining part) | the compartments assessment | resolved here (no placement class; optional C2+ defence in depth) | §9; F12 | `defer`; S6 part landed; H3 (fidelity-record mappings) unchanged |
| FND-R3-009 (admitted probes) | admitted probes | resolved here | §6.3, §6.6; F16 | `accept`; landing keeps X1 (U1 §5.9 already carries the `EffectSpec.probe` field) |

Counts: 11 dispositioned; S6's part resolved in all 11 (two with items routed onward to K5); 7 superseding rows close the finding (6 `accept`, 1 `adapt`), 4 stay `defer` for other units' parts. FND-R3-005 (already `accept`, U1) named S6 for key forwarding through admitted MCP mappings; that is designed in §6.6 and needs no new row.

## 11. Observation obligations: readout

| Obligation | Owner | Readout | Status |
|---|---|---|---|
| OBS-R3-004 (which C0 and C1 targets honour forwarded idempotency keys or offer a probe) | S6 (admission mappings) | The admission-mapping table of §6.5 records, per target operation, the key field, the probe call and matching rule, and consistency, from code read at pins (MCP reference servers, GitHub's MCP server) and documentation (GitHub REST, git-push, npm publish, the IETF Idempotency-Key draft, Stripe through A4). Result: no C0 target forwards a key; preconditions and natural idempotency cover the reference agent's writes; documented probes against hosted services are `eventual`. | **satisfied** (superseding row below) |
| OBS-S6-001 (new) | L7, with U2 | Do the probes the table marks `eventual` (GitHub `list_pull_requests` by head, `get_file_contents` blob SHA, `git ls-remote` against a hosted remote, `npm view` after publish) return a just-written object immediately? A read-your-writes result would let R3 trust "not applied" from them. | open |
| OBS-S6-002 (new) | L7 | What does load-time tree digesting cost on Linux and on a cold cache for the reference agent's admitted packages, and is a per-process cache keyed by inode and mtime sound under the sandbox's write rules? (F8 measured macOS, warm, nine packages.) | open |

## 12. Theses and outline obligations

| Thesis | Verdict | Evidence |
|---|---|---|
| T2 enforced safety by default | **supports** | Placement by admission with fail-closed refusal, no extension process outside the sandbox, digest pins verified at load, and tighten-only repositories remove the four default postures the audits found (F1–F4). Not live-verified; the C1 fixtures and AC-S6-B6 are the test. |
| T7 library of parts | **supports** | `trust` adopts standalone as a loader gate, an MCP mapping source and a CI check (§3.7); the shared evaluator serves L3 and S6 (F20). |
| T3 harness as an experimental factor | **supports (weak)** | Admission stays outside the plan digest, so an authority change does not alter factor identity, while code identity (`implDigest`) does (F13). |
| T8 integration as moat | **weakens (weak)** | Integrating third-party MCP servers and skills costs a per-tool review (F15) and per-digest consent; the default unadmitted posture keeps integration possible but less capable until reviewed. |
| T1, T4–T6, T9, T10 | not touched | — |

**Outline obligation OL-008 ("Include sandboxing").** S6's share is discharged: every process an extension starts runs under the sandbox (F1, REQ-SEC-300), in-process extension code requires admission at an exact digest (REQ-SEC-301), and language-level isolation is never counted (F12, REQ-SEC-329). The other OL-008 units (S1, S2, S3, S4, S7) keep their shares.

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | How are plugins, MCP servers, skills and packages pinned, verified (provenance and signing), sandboxed and audited? | §1 item 1; §3.3, §3.4; §4.2; §5.2 (the matrix); §6; F1–F3, F5–F8, F10, F11 | answered |
| 2 | What project-trust model applies (cf. pi project trust, goose OSV checks), and how does it interact with L3? | §7.1–§7.3 (project trust; pi read at its pin, F4); §4.3 and F5 (goose OSV read at its pin); §7.4 and F20 (the L3 seam) | answered (L3's policy content is L3's; the seam is defined here and the policy questions routed, open question 4) |
| D1 | Deliverable: design note with a trust model and an install and update flow | §3 (trust model), §4 (flow and state machine) | answered |
| A1 | Acceptance: covers all four extension kinds explicitly | §5.2 (one matrix, four kinds, seven properties), §5.4 AC-S6-C1 | answered |
| X1 | Admission record format that in-process placement references (exact `implDigest`, scope, revocation) | §3.4 | answered |
| X2 | What a trust domain is when grouping component hosts | §3.5; F14 | answered |
| X3 | MCP server admission record (configured identity, binary digest, issuer) and the annotation-to-effect-class mapping | §6.2–§6.4; F15 | answered |
| X4 | Hardened JavaScript compartments as a placement class | §9; F12 | answered (no class at C0–C2) |
| X5 | Admitted probes and forwarded idempotency keys | §6.5, §6.6; F16 | answered |
| X6 | Self-modification only through admitted package versions in a new run | §8; F17 | answered (pipeline is I1's) |
| X7 | Q-47 for extension updates | §4.4; F18 | answered |
| X8 | Q-48: extensions and the keystore | §3.9; F19 | answered |
| X9 | OBS-R3-004 | §6.5, §11 | answered (satisfied) |
| X10 | OL-008 (S6's share of "include sandboxing") | §12 | answered |

## What I did not examine

- **Claude Code beyond its public documentation** (closed source; Q-27, Q-40). Whether its install pane hashes hook commands, and how project-scope enablement behaves for collaborators, were not checked. Disposition: out of scope (docs-only rule); a black-box check, if wanted, belongs to H3.
- **Live calls to any admission-mapping target.** No probe was run against GitHub, a hosted git remote or the npm registry, so every `eventual` label is a reading of silent documentation. Disposition: observation obligation OBS-S6-001 (proposed row).
- **Load-time digest cost on Linux and with a cold cache.** Disposition: observation obligation OBS-S6-002 (proposed row).
- **Sigstore bundle and attestation contents** (certificate identity fields, Rekor inclusion proofs) beyond what `npm audit signatures` reports, and pnpm's equivalent signature verification. Disposition: deferred to L3 (CI policy) and to the C1 implementation of the evidence collector.
- **Non-npm artifact provenance**: PyPI attestations, OCI image signatures and the MCPB bundle format, which MCP servers also use (F6). Disposition: deferred to U5 (distribution channels) and L3.
- **The MCP Registry's design documents and API** (`docs/design/*`, OpenAPI). Only the publishing and trust docs were read. Disposition: deferred to U5.
- **Whether `min-release-age` in `.npmrc` is enforced by npm 11.21** (the spike had no violating candidate). Disposition: deferred to L3, which owns floor enforcement (L1 F16 measured pnpm and Bun).
- **Consent fatigue** from re-asking on every summary change. Disposition: deferred to S7, with E2 for measurement.
- **Q-33 rows naming S6 that were not read:** OpenAI Agents JS sandbox `memory` and `skills` capabilities, Claude Code skills and settings pages, and Deep Agents Python skills. Disposition: deferred to K5 (skills and memory semantics); recorded in the FND-P5-012 and FND-P6-016 superseding rows. The P1 rows (Mastra plugin loader, VoltAgent middleware) belong to FND-P1-011, whose last row does not route them to S6; disposition: out of scope for this unit (not routed); K5 and U5 hold them per the Q-33 record.
- **SES lockdown's compatibility cost** with Heniochos's own packages. Disposition: deferred to L7 (open question 8) before X4 places the C2 hardened mode.
- **U4's concurrent work** (server API) was not read, per the dispatch. Disposition: open question 12 addresses U4 without reading its files.

## Open questions

No operator ruling is required, and no §Q row is proposed. Each question names a unit that has not been accepted.

1. **X1: vocabulary sync.** (a) Add `trust.admit`, `trust.revoke` and `trust.quarantine` to S3's C1 `heniochos/principal-action@1` (§3.12). (b) Add `admission?: AdmissionId` to K7's `ComponentInstance`, excluded from the plan digest, and `admissions` and `domains` to `compose.plan.bound` (§3.4 rule 3). (c) Replace K3's `trust?: TrustRecords` seam in `mcpToolbox` with `Trust.mcpMapping` (§6.7). (d) Name the terminal outcome and cause for a run ended by a revocation (§3.11; K1 is accepted, so X1 records it).
2. **U5: distribution.** Catalog formats and source types (§3.3; F11), whether a team registry is needed and, if so, TUF-backed (F9), plugin bundle format for composite admissions (§5, C2), team-shared and operator-signed admission records (§3.15 C2), and non-npm provenance (PyPI, OCI, MCPB).
3. **R2: events and stores.** Accept the `trust.*` kinds of §3.8 with audit retention; say where principal-caused events (admission, revocation) live, since no run causes them; say whether the admission store is its own store or a projection of those events.
4. **L3: dependency policy over the shared engine.** (a) Adopt `VerificationEvidence`, `TrustPolicy` and the pure `evaluate` of §7.4 for Heniochos's own dependencies, as a CI check. (b) Say whether direct dependencies must carry provenance. (c) Keep the licence allowlist scoped to what Heniochos distributes (§7.4 table). (d) Give the Q-47 exception record for dependencies the same shape as `floor-exception` evidence. (e) With L4, define the signed release manifest that marks first-party artifacts (§3.4 rule 6). (f) Verify npm's `min-release-age` enforcement or require pnpm for extension installs.
5. **S4, with L6 and X3: keys and remote identity.** (a) Whether captured-content encryption moves into a separate writer process, which would take data keys out of the run process and out of reach of in-process admitted code (F19 counter-evidence). (b) The TLS server-name and OAuth issuer checks the egress proxy applies to admitted HTTP MCP servers (§6.2). (c) `secret.use` destination binding for extension-requested secrets.
6. **S7: consent presentation.** The capability-summary diff view, approval classes for admission (`principal`, `human-interactive` for in-process and provenance downgrades, §4.2 step 4), how a stale malware-feed snapshot is shown (§4.3), and, with E2, whether per-change re-consent causes fatigue.
7. **K5: skills and instructions.** Load skills through `trust` (digest, admission, untrusted-text provenance); state per-field Agent Skills conformance with `allowed-tools` as a request (F10); decide which foreign configuration files are imported, since each import joins the workspace trust set (§7.2); publish the hook-name compatibility map (P4r1 REQ-POS-711); read the Q-33 items routed from FND-P6-016 and FND-P5-012 (Agents JS memory and skills capabilities, Claude Code skills and settings pages, Deep Agents Python skills).
8. **L7: fixtures and measurements.** Build the AC-S6-* fixtures; run OBS-S6-001 and OBS-S6-002; measure SES lockdown's compatibility with Heniochos packages before X4 places the C2 hardened mode (§9).
9. **I1: candidate packages.** Adopt §8's route; define a principal's standing decision under which the pipeline may admit a candidate, and record the authoring run, base version and inputs digest as admission evidence.
10. **H3: participant-side extensions.** Record which participant-side extension settings an adapter passed and annotate runs whose participants loaded their own plugins, which `trust` does not admit (§5.3).
11. **X2: scenarios.** Walk an extension supply-chain scenario next to S-e: a previously admitted MCP server publishes an update that adds a hook and drops provenance; the walk must reach re-consent or rejection through §4.
12. **U4 (running concurrently; files not read): server surface.** Expose the `trust` principal actions (admit, revoke, quarantine, list) on the server API under L6 identities, with the same approval classes, and never as run-callable endpoints.
13. **X4: tiers.** Confirm the C0 slice (record schema, operator-file records, compile-time and load-time checks, inert unadmitted workspace resources) and the C1 `trust` package (meta-plan §5 row 21).
14. **X5: standards rows.** Consider tracking the MCP Registry `server.json` schema and the IETF Idempotency-Key draft in `standards-pins.csv`, since admission and key forwarding depend on them.

## Spec requirements emitted

Proposed, within REQ-SEC-300 … REQ-SEC-399. 44 ids are used (REQ-SEC-300 … REQ-SEC-343); REQ-SEC-344 … REQ-SEC-399 are unused.

**Placement and identity (§3, §5)**
- REQ-SEC-300 — Every process an extension starts (MCP stdio servers, LSP servers, hooks, skill scripts, component hosts) runs under the run's sandbox with a profile compiled per placement from the run's grants; no extension-started process runs outside the sandbox, and a profile the backend cannot enforce refuses the process with a typed reason. · fixture-verified; live-executed (macOS, Linux) · C0 (MCP stdio, skill scripts) / C1 (hooks, LSP, component hosts) · F1
- REQ-SEC-301 — `in-process` placement is allowed only for first-party artifacts and for third-party artifacts with an active admission record whose artifact digest equals the installed digest, whose placement is `in-process`, whose scope covers the run and which carries the `tcb` statement; any other case is a typed compile refusal (`trust/not_admitted`, `trust/digest_mismatch`, `trust/revoked`, `trust/scope`), never a silent move. · fixture-verified (AC-S6-A1) · C0 · F1, F13
- REQ-SEC-302 — Every extension is identified by content digest: registry integrity plus installed tree digest for packages, tree digest for skills and plugins, binary and package digests for stdio MCP servers, and origin, TLS server name and OAuth issuer for HTTP MCP servers. Version ranges, `@latest`, tags, branches and paths are resolution inputs only, resolved to digests before verification. · fixture-verified · C1 (C0 for in-process packages) · F2, F6
- REQ-SEC-303 — Every load of an admitted artifact recomputes its installed tree digest with no exclusion list and compares it with the admitted digest before any byte is executed or loaded into context; a mismatch refuses the load and records `trust.load.refused{digest_mismatch}`. · fixture-verified (AC-S6-A2) · C0 (in-process) / C1 (all kinds) · F2, F8
- REQ-SEC-316 — A component-host trust domain is one artifact digest under one compiled profile digest per run; different artifacts never share a host process, and wider domains exist only as operator-scope records, recorded on `compose.component.placed`. · fixture-verified (AC-S6-A3) · C1 · F14

**Verification and the flow (§4)**
- REQ-SEC-304 — Admission computes a capability summary listing every executable surface (component kinds and placements, every command's argv, hook events and argv, MCP launch commands and URLs, `bin` entries, script digests, context-bearing files, requested authority); its digest is in the record, any change requires re-consent showing the diff, and nothing updates in the background. · fixture-verified (AC-S6-B3) · C1 · F3
- REQ-SEC-305 — Verification records four kinds of evidence: integrity (mandatory), registry signature (mandatory wherever the registry offers signatures; missing or invalid refuses), provenance where present, and a malware-feed result; none of them is presented as a statement that the code is safe. · fixture-verified (AC-S6-B2) · C1 · F7, F8
- REQ-SEC-306 — The first admission of an artifact with provenance fixes expectations (source repository, builder identity, publisher identity); every later version is checked against them, and a missing attestation where one existed or a different source or builder is a provenance downgrade that requires `human-interactive` re-consent naming the change. · fixture-verified (AC-S6-B3) · C1 · F7
- REQ-SEC-307 — Provenance is not required for every transitive package by default; operator policy may require it per scope or kind, and the requirement is evaluated like any other policy rule. · fixture-verified · C1 · F8
- REQ-SEC-308 — Installing an extension never runs install-time scripts for any package in its closure; a package that needs a build or native step is refused with `trust/install_script` unless the step is admitted as a `sandboxed-exec` command listed in the capability summary. · fixture-verified (AC-S6-B1) · C0 (scripts never run) / C1 (refusal path) · F11 (U1 §3.3 P9; P4r1 F16)
- REQ-SEC-309 — The malware feed is queried at admission and update for every artifact in the resolved closure by name, version and package URL, and at run admission from a cached snapshot with a maximum age; a `MAL-*` hit rejects, revokes or quarantines with cause `malware_advisory`. · fixture-verified · C1 · F5
- REQ-SEC-310 — A malware-feed outage at admission fails closed (`trust/feed_unavailable`) unless operator policy sets `advisory`, which records the outage; at run admission a snapshot older than its maximum age is recorded `stale`, shown in interactive runs, and refuses unattended runs only when the operator sets `staleFeed: 'refuse'`. · fixture-verified (AC-S6-B5) · C1 · F5, F9
- REQ-SEC-311 — An admission record carries both the registry-published integrity and the installed tree digest; registry-signature checks verify the registry's statement and are never treated as verifying the installed tree. · fixture-verified · C1 · F8
- REQ-SEC-312 — Artifacts resolve only from sources that operator policy permits for the scope and only from the source the record names, with no fallback mirror; catalog entries pin full commit SHAs or artifact digests; a catalog or namespace name that imitates a reserved first-party name is refused. · fixture-verified · C1 · F11 (P2 F13)
- REQ-SEC-313 — No source type runs code to produce an extension, and no run can cause an installation: a definition cannot (K7), a model tool for installing is not offered, and a file a run writes into the workspace is inert until a principal admits it. · fixture-verified · C0 (invariant) · F11, F17 (P2 F13)
- REQ-SEC-317 — An update to a version lower than the admitted one is a rollback refused without an operator decision; an admission covers exactly one fully verified resolved closure, and the resolver fetches only the declared closure. · fixture-verified · C1 · F9
- REQ-SEC-318 — An update re-enters the flow; with an unchanged capability summary and unchanged expectations it is a recorded update decision at the same approval class, otherwise a full re-consent with the diff; a run in progress keeps its plan and the update takes effect at the next run. · fixture-verified · C1 · F3
- REQ-SEC-323 — The 7-day release-age floor applies to every artifact in an extension's closure at first admission and at update; a release flagged as a security fix may be admitted earlier only after a `human-interactive` review that records an advisory id from a source other than the release, the release notes, and integrity, signature and provenance checks against unchanged expectations. · fixture-verified (AC-S6-B4) · C1 · F18
- REQ-SEC-324 — The security-release exception never applies when provenance expectations changed and never bypasses re-consent when the capability summary changed. · fixture-verified (AC-S6-B4) · C1 · F18

**The admission record and its store (§3.4, §3.8)**
- REQ-SEC-314 — Admissions are `heniochos/admission@1` records: content-addressed (subject, placement, scope, capability summary, requests, MCP mappings, members, evidence, expectations, `tcb`, decider, supersedes), with an append-only status history (`active`, `superseded`, `revoked`, `quarantined`); the store lives outside every compiled sandbox profile and every repository. · fixture-verified · C0 (schema, operator files) / C1 (store) · F13
- REQ-SEC-315 — Admission scope is `machine` (operator), `user`, `workspace` (canonical path plus trust-set digest) or `definition` (definition digest); only machine scope may place third-party code in process; workspace scope never may; no scope grants authority, and an admission's requests flow into run admission like a definition's requests. · fixture-verified · C1 · F13, F19
- REQ-SEC-319 — Registry, catalog and namespace names (including MCP Registry server names) are recorded as claimed-publisher evidence and are never an admission identity. · fixture-verified · C1 · F6
- REQ-SEC-320 — Revocation makes new runs refuse the artifact; a live run that loaded it in process ends at its next step boundary with a typed terminal outcome naming the revocation; out-of-process hosts are stopped through the box's kill path with in-flight effects settled `unknown`; quarantine additionally blocks re-admission of the digest without an operator and keeps the files for inspection. · fixture-verified · C1 · F9
- REQ-SEC-337 — Admitting, revoking and quarantining are principal actions that no run can hold; a run's attempt to write the admission store or call an admission operation is denied and recorded. · fixture-verified (AC-S6-A4) · C1 · F17 (S3 F18)
- REQ-SEC-342 — `trust` records `trust.verification.performed`, `.admission.proposed`, `.admission.recorded`, `.admission.status`, `.load.verified`, `.load.refused` and `.workspace.evaluated` with audit retention and structural bodies only; `compose.plan.bound` lists the admission ids of in-process instances and the trust domains of component hosts, outside the plan digest. · fixture-verified · C0 (load events) / C1 (all) · F13

**Kinds (§5)**
- REQ-SEC-321 — A skill is admitted and recorded as a content-addressed directory; its body enters context only as untrusted third-party text with provenance, and its scripts run only as `sandboxed-exec` effects decided per call. · fixture-verified (AC-S6-C2) · C0 (digest recorded, scripts sandboxed) / C1 (admission) · F10
- REQ-SEC-322 — Permissions an extension declares about itself (`allowed-tools`, manifest permissions, MCP annotations, catalog descriptions) are requests or claims, never grants, and are recorded as such. · fixture-verified (AC-S6-C3) · C0 · F10, F15
- REQ-SEC-343 — A plugin is admitted as a composite record over its bundle digest and its members' own records; each member is placed and verified by its kind; a change to any member or to the member set is a capability-summary change; revoking the plugin revokes every member admitted through it. · fixture-verified · C2 · F3, F11

**Project trust (§7)**
- REQ-SEC-325 — There is no workspace-wide trust switch that widens authority, sandbox or budget; a workspace decision names the canonical path and the digest of the workspace's trust-requiring set and covers only that set. · fixture-verified (AC-S6-E3) · C1 · F4
- REQ-SEC-326 — Repository-supplied code-bearing resources (extension and plugin declarations, MCP server configurations, hooks, skills with scripts, package declarations, imported foreign configurations) load only when admitted at workspace or higher scope by digest; otherwise they are inert, and a change of the set's digest makes new or changed members inert until a new decision. · fixture-verified (AC-S6-E1) · C0 (inert) / C1 (admission) · F4
- REQ-SEC-327 — Unattended runs never trust a workspace by default; they skip unadmitted repository resources and record the skip, and an operator-scope pre-admission by digest is the only unattended path. · fixture-verified (AC-S6-E2) · C1 · F4
- REQ-SEC-328 — Repository instructions and context files load as untrusted input with provenance whatever the workspace decision. · fixture-verified · C0 · F4

**Language-level isolation (§9)**
- REQ-SEC-329 — No compartment or language-level placement class exists; `vm` realms, proxies and Hardened JavaScript compartments never count as a sandbox; a later hardened mode for admitted in-process packages is a recorded flag on `in-process`, not a reason to admit. · engineered (rule); fixture-verified · C0 (rule) / C2 (optional mode) · F12

**MCP server admission (§6)**
- REQ-SEC-330 — An MCP server admission is keyed by the configured id plus package and binary digests (stdio) or plus URL origin, TLS server name and OAuth issuer (HTTP); any change to the key makes the server unadmitted. · fixture-verified (AC-S6-D5) · C1 · F6, F15
- REQ-SEC-331 — An admitted server's tools get effect class (as a ceiling), idempotency mode and key field, probe, extra requirement templates, concurrency and output trust only from the record's per-tool mapping; annotations are shown as proposals and never applied; `idempotent` requires a chosen mode; an unlisted tool gets the unadmitted row. · fixture-verified (AC-S6-D1) · C1 · F15
- REQ-SEC-332 — A `tools/list` digest different from the reviewed one suspends the server's mappings (every tool falls back to the unadmitted row) until re-consent showing the tool diff; unattended runs proceed on the unadmitted row and record the suspension. · fixture-verified (AC-S6-D2) · C1 · F15
- REQ-SEC-333 — A tool forwards R3's idempotency key only where its mapping names a documented key carrier and field; the client sets the value from the permit, never the model; a target key expiry shorter than the recovery horizon invalidates the mapping. · fixture-verified (AC-S6-D4) · C1 · F16
- REQ-SEC-334 — An admitted probe is itself mapped `observe` in the same record, is decided like any call, is matched by Heniochos from its validated result, and when declared `eventual` turns "not applied" into `indeterminate`. · fixture-verified (AC-S6-D3) · C1 · F16

**Self-modification (§8)**
- REQ-SEC-335 — Learned or agent-written harness code reaches execution only as a separately built, verified and admitted package version loaded by a new run; nothing is imported into a running participant after compile. · fixture-verified (AC-S6-F1) · C0 (no in-run load) / C2 (candidate flow) · F17
- REQ-SEC-336 — A candidate package record carries the authoring run, base version and inputs digest; it is admitted only by a principal or by I1 acting under a recorded standing principal decision, and agent-authored packages default to `component-host` placement. · fixture-verified (AC-S6-F2) · C2 · F17

**Keys (§3.9)**
- REQ-SEC-338 — Out-of-process extensions receive no keystore path in any profile, no key material over any protocol and an explicit environment allowlist; secrets reach them only through destination-bound `secret.use`. · fixture-verified · C0 (MCP stdio) / C1 (all) · F19
- REQ-SEC-339 — Third-party in-process admission is machine-scope only, and its record states that the package joins the run's trusted computing base including in-memory data keys; user-scope records cannot place third-party code in process. · fixture-verified · C1 · F19

**The L3 seam and standalone adoption (§3.7, §7.4)**
- REQ-SEC-340 — One verification engine serves L3's checks of Heniochos's own dependencies and S6's admissions: evidence collection (networked, cached by digest) is separate from evaluation, which is a pure, deterministic function of evidence and policy, so recorded verdicts can be recomputed. · fixture-verified (AC-S6-A5, AC-S6-E4) · C1 · F20
- REQ-SEC-341 — `trust` depends on `contracts` only and adopts standalone: a hand-rolled loader can gate `import()` on `checkPlacement` and `verifyLoad`, any MCP client can obtain mappings from `mcpMapping`, and a CI job can run `resolve`, `verify` and `evaluate` over a lockfile, each with typed `trust/*` issues. · fixture-verified (AC-S6-A6; kit S0–S4) · C1 · F20

## Proposed register entries

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-S6-001,https://github.com/modelcontextprotocol/registry/tree/e47b29ec6091a4b05969d9f755a024529ee2b5b3,MCP Registry repository (docs/modelcontextprotocol-io),Model Context Protocol (GitHub),2026-10-26T02:08:46Z,modelcontextprotocol/registry@e47b29ec6091a4b05969d9f755a024529ee2b5b3,official-docs,"New pin (not in the A2 manifest): default-branch HEAD at 2026-10-26T02:08:05Z; latest tag v1.8.4; only about.mdx, faq.mdx, package-types.mdx, authentication.mdx (L1-L20 and grep) and remote-servers.mdx read; registry is in preview; design docs and OpenAPI not read"
SRC-S6-002,https://github.com/modelcontextprotocol/servers/tree/ef9808f71090d0db3eda99e2af2ba78f1086f4fb,MCP reference servers,Model Context Protocol (GitHub),2026-10-26T02:11:33Z,modelcontextprotocol/servers@ef9808f71090d0db3eda99e2af2ba78f1086f4fb,inspected-code,"New pin (not in the A2 manifest): HEAD at 2026-10-26T02:10:27Z (v2.1.0 release merge); only tool annotations of filesystem (README), git (test snapshot), fetch and memory (one tool each) read; licence in transition MIT to Apache-2.0"
SRC-S6-003,https://github.com/github/github-mcp-server/tree/f38526264abb14961b32cea386e38ec6d3cf674f,GitHub MCP server,GitHub,2026-10-26T02:11:33Z,github/github-mcp-server@f38526264abb14961b32cea386e38ec6d3cf674f,inspected-code,"New pin (not in the A2 manifest): HEAD at 2026-10-26T02:10:27Z; MIT; only create_pull_request, list_pull_requests, create_or_update_file and push_files tool declarations read"
SRC-S6-004,https://github.com/endojs/endo/tree/ebc7904d87b130922a6ead072075420d507843e4,Endo monorepo (SES / Hardened JavaScript),Endo (GitHub),2026-10-26T02:20:10Z,endojs/endo@ebc7904d87b130922a6ead072075420d507843e4,official-docs,"New pin (not in the A2 manifest): HEAD at 2026-10-26T02:17:14Z; Apache-2.0; packages/ses/README.md (L1-L80, L697-L776) and docs/lockdown.md Limitations (L1272-L1311) read; no code read or run"
SRC-S6-005,https://github.com/LavaMoat/LavaMoat/tree/8abaa9ba4b44277824797da88255bf24f06654f8,LavaMoat,Consensys (GitHub),2026-10-26T02:20:10Z,LavaMoat/LavaMoat@8abaa9ba4b44277824797da88255bf24f06654f8,official-docs,"New pin (not in the A2 manifest): HEAD at 2026-10-26T02:17:14Z; MIT; README.md L1-L70 only; policy docs and runtime code not read"
SRC-S6-006,https://code.claude.com/docs/en/plugin-marketplaces,Claude Code docs: Create a marketplace,Anthropic,2026-10-26T02:07:27Z,undated web page,official-docs,"Closed product, docs-only (Q-27); plugin source types read; not black-box tested"
SRC-S6-007,https://code.claude.com/docs/en/plugins/marketplace-reference.md,Claude Code docs: Marketplace reference,Anthropic,2026-10-26T02:07:39Z,undated web page (mentions Claude Code v2.1.296 checks),official-docs,"Closed product, docs-only; plugin sources (ref and sha; npm without install scripts; archive sha256; command source) and reserved names read"
SRC-S6-008,https://code.claude.com/docs/en/plugins/security.md,Claude Code docs: Plugin security and trust,Anthropic,2026-10-26T02:07:57Z,undated web page,official-docs,"Closed product, docs-only; states plugins run arbitrary code with user privileges and that hooks, monitors, MCP and LSP servers run outside the sandbox; not black-box tested"
SRC-S6-009,https://docs.npmjs.com/generating-provenance-statements,npm Docs: Generating provenance statements,npm (GitHub),2026-10-26T02:08:51Z,"page last edited May 4, 2026",official-docs,"Provenance and publish attestations, Sigstore, limitations and npm audit signatures sections read"
SRC-S6-010,https://docs.npmjs.com/about-registry-signatures,npm Docs: About ECDSA registry signatures,npm (GitHub),2026-10-26T02:09:04Z,"page last edited April 9, 2024",official-docs,"Signature payload name@version:integrity and keys endpoint read"
SRC-S6-011,https://docs.npmjs.com/cli/v11/commands/npm-publish,npm Docs: npm-publish (CLI v11),npm (GitHub),2026-10-26T02:12:25Z,npm CLI 11.21.1 docs,official-docs,"Only the version-immutability statement read"
SRC-S6-012,https://slsa.dev/spec/v1.2/verifying-artifacts,SLSA v1.2 Build: Verifying artifacts,OpenSSF SLSA,2026-10-26T02:09:22Z,SLSA v1.2 (status Approved),specification,"How to verify, Forming Expectations and part of Architecture options read"
SRC-S6-013,https://slsa.dev/spec/v1.1/levels,SLSA v1.1 Security levels,OpenSSF SLSA,2026-10-26T02:09:18Z,SLSA v1.1 (page marked Retired; v1.2 current),specification,"Build L0-L3 definitions read; superseded by v1.2 structure"
SRC-S6-014,https://theupdateframework.github.io/specification/latest/,The Update Framework Specification,TUF project (CNCF),2026-10-26T02:09:32Z,"version 1.0.37, last modified 8 October 2026",specification,"Sections 1.4-1.5.3 (non-goals, goals, attacks, PKI goals) read; client workflow and formats not read"
SRC-S6-015,https://docs.sigstore.dev/about/overview/,Sigstore Overview,Sigstore (OpenSSF),2026-10-26T02:09:42Z,undated web page,official-docs,"How Sigstore works (Fulcio, Rekor, verification steps) read"
SRC-S6-016,https://google.github.io/osv.dev/post-v1-query/,OSV API: POST /v1/query,OSV (Google),2026-10-26T02:09:45Z,undated web page,official-docs,"Parameters, version rules and sample read"
SRC-S6-017,https://github.com/ossf/malicious-packages,OpenSSF malicious-packages README,OpenSSF (GitHub),2026-10-26T02:09:50Z,README at default branch (14870 commits at fetch),official-docs,"Scope, definition and false-positive sections read; data not queried"
SRC-S6-018,https://nodejs.org/api/vm.html,Node.js v26.12.1 documentation: VM,OpenJS Foundation,2026-10-26T02:18:08Z,Node.js v26.12.1 docs,official-docs,"Only the security statement at the top of the page read (curl + text extraction)"
SRC-S6-019,https://github.com/tc39/proposal-compartments,TC39 Compartments proposal README,TC39 (GitHub),2026-10-26T02:18:27Z,README at default branch,specification,"Stage line and charter sentence read"
SRC-S6-020,https://docs.github.com/en/rest/pulls/pulls?apiVersion=2022-11-28,GitHub REST API endpoints for pull requests,GitHub,2026-10-26T02:11:41Z,REST API version 2022-11-28 page (headers mention 2026-03-10),official-docs,"List and create sections read; no idempotency text found by search; consistency not documented; no call made"
SRC-S6-021,https://git-scm.com/docs/git-push,git-push manual,Git project,2026-10-26T02:11:52Z,"git-push last updated in 2.55.0 (2.56.0 no changes)",official-docs,"--atomic, --force-with-lease and output flags read"
SRC-S6-022,https://datatracker.ietf.org/doc/html/draft-ietf-httpapi-idempotency-key-header,The Idempotency-Key HTTP Header Field,IETF httpapi WG (Internet-Draft),2026-10-26T02:12:12Z,"draft-ietf-httpapi-idempotency-key-header-08 (published 22 October 2026, expires 25 April 2027)",specification,"Internet-Draft, not an RFC; sections 2.1-2.7 read"
SRC-S6-023,docs/design/S6_artifacts/spike-npm-provenance.md,S6 spike: npm registry-signature and provenance coverage and verification cost,Heniochos S6,2026-10-26T02:15:46Z,"spikes/S6-npm-provenance (package-lock sha256 76df1777a20f2d23d3c192d319047cb22ae385dda1673f930374220d2b0a1035; out/result.json sha256 af038fb6ffe0ef0dfe28da44c351d97b47a42bd952121f78e445275c72f046a4)",measured-spike,"One macOS host, Node v25.2.1 and npm 11.21.0, N=5; 9 chosen top-level packages and 122 locked packages; tamper probe on a documentation file only"
```

### findings.csv

New findings:

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-S6-001,S6,major,"Every extension system audited runs extension code with host authority, in process or as child processes outside its own sandbox (Claude Code hooks, monitors and MCP/LSP servers; Codex hooks via the login shell; goose stdio spawn; pi, OpenClaw, DeepSeek Harness, Kilo, Letta, Hermes in process); Heniochos runs every extension-started process under the run's compiled sandbox profile",open,"F1 (Claude Code security docs; codex hooks command_runner.rs; goose stdio.rs; P2, P3, P4r1, P9)","S6 (REQ-SEC-300, REQ-SEC-301); S1, S2 (backends)",docs/design/S6_supply_chain_trust.md#f1
FND-S6-002,S6,major,"Content-pinned trust ships only in pieces (Codex re-hashes plugin bundles before each hook run; Claude Code sha and archive sha256 pins; Gemini agent-file hashes) while pi, Kilo and Qwen pin by name, tag or latest and Qwen never checks the packument shasum; Heniochos identifies every extension by content digest and re-verifies at load",open,"F2 (codex plugin_trust.rs and plugin_fingerprint.rs; Claude Code marketplace reference; qwen npm.ts; pi packages.md; P4r1 F16)","S6 (REQ-SEC-302, REQ-SEC-303, REQ-SEC-311)",docs/design/S6_supply_chain_trust.md#f2
FND-S6-003,S6,major,"Consent that does not cover every executable surface can be bypassed by an update (Gemini omits hook commands; Claude Code shows that a hook exists, not what it runs, and auto-updates); Heniochos re-consents on any change to a capability summary of every executable surface and never auto-updates",open,"F3 (P4r1 F8, F9; Claude Code security docs; qwen extensionManager.ts consent and stable-id checks; codex plugin trust)","S6 (REQ-SEC-304, REQ-SEC-318); S7 (presentation)",docs/design/S6_supply_chain_trust.md#f3
FND-S6-004,S6,major,"pi project trust is a directory-keyed boolean that gates loading of repository resources, not actions, and later content inherits it; Heniochos has no widening trust switch, admits repository code-bearing resources per content digest and treats repository instructions as untrusted input",open,"F4 (pi security.md, project-trust.ts, trust-manager.ts at pin; P4r1 F8; H1 F3)","S6 (REQ-SEC-325 to REQ-SEC-328); S5 (instructions as untrusted input); K5 (foreign config imports)",docs/design/S6_supply_chain_trust.md#f4
FND-S6-005,S6,minor,"goose's OSV check blocks MAL- advisories only for npx and uvx commands, by first package token, and fails open on request, HTTP and parse errors; Heniochos queries the feed over the resolved closure and fails closed at admission by default",open,"F5 (goose extension_malware_check.rs, stdio.rs, extension.rs, allowlist guide; OSV and OpenSSF docs)","S6 (REQ-SEC-309, REQ-SEC-310); S7 (stale-feed presentation)",docs/design/S6_supply_chain_trust.md#f5
FND-S6-006,S6,minor,"The MCP Registry (preview) authenticates namespaces, not code: npm and PyPI entries pin versions, MCPB hashes are not validated by the registry, remote URLs are not verified and scanning is delegated; registry names are claimed-publisher evidence, never admission identity",open,F6 (modelcontextprotocol/registry docs at new pin e47b29ec6091; goose AGENTS.md),"S6 (REQ-SEC-319, REQ-SEC-330); U5 (discovery sources); X5 (registry schema tracking)",docs/design/S6_supply_chain_trust.md#f6
FND-S6-007,S6,major,"Registry signatures prove what the registry published and provenance proves where code was built, neither proves safety, and provenance is useful only against expectations; Heniochos fixes provenance expectations at first admission and treats a downgrade as human-interactive re-consent",open,"F7 (npm registry-signature and provenance docs; SLSA v1.2 verifying artifacts; Sigstore overview)","S6 (REQ-SEC-305 to REQ-SEC-307); L3 (same evidence for own dependencies)",docs/design/S6_supply_chain_trust.md#f7
FND-S6-008,S6,major,"Measured: registry signatures on 122 of 122 locked packages but provenance on 19 of 122 (7 of 9 top-level); npm audit signatures (median 878 ms) did not detect a changed installed file that a load-time tree digest (median 69 ms for 41 MB) detected",open,F8 (spike npm-provenance; N=5; one macOS host),"S6 (REQ-SEC-303, REQ-SEC-305, REQ-SEC-307, REQ-SEC-311); L7 (OBS-S6-002)",docs/design/S6_artifacts/spike-npm-provenance.md
FND-S6-009,S6,minor,"TUF's attack list (rollback, freeze, mix-and-match, extraneous dependencies) applies to Heniochos's local admission store and update flow; a TUF repository is U5's question for a team registry at C2",open,F9 (TUF specification 1.0.37),"S6 (REQ-SEC-317, REQ-SEC-320); U5",docs/design/S6_supply_chain_trust.md#f9
FND-S6-010,S6,minor,"Agent Skills define no version, digest or signature and allow executable scripts; Deep Agents JS, MAF and Pydantic AI Harness loaders verify nothing; Heniochos admits skills as content-addressed directories, loads bodies as untrusted text and runs scripts only as sandboxed effects",open,F10 (agentskills spec at pin; deepagentsjs loader; MAF _skills.py; pydantic-ai harness skills docs; pi security.md),"S6 (REQ-SEC-321, REQ-SEC-322); K5 (skill semantics, per-field conformance)",docs/design/S6_supply_chain_trust.md#f10
FND-S6-011,S6,minor,"Claude Code's marketplace model separates catalogs from sha-pinned plugin sources and refuses look-alike official names, but runs plugin processes unsandboxed and auto-updates; Heniochos keeps catalogs with digest pins and reserved-name checks, offers no command source and no background update",open,F11 (Claude Code marketplace and security docs; docs-only),"S6 (REQ-SEC-308, REQ-SEC-312, REQ-SEC-313); U5 (catalog formats)",docs/design/S6_supply_chain_trust.md#f11
FND-S6-012,S6,major,"Hardened JavaScript compartments confine authority but cannot protect availability or memory inside one agent (SES's own documentation), Node vm is not a security mechanism and TC39 Compartments is Stage 1; no compartment placement class at C0-C2, optional C2+ hardened mode for admitted in-process code",open,"F12 (endo ses README and lockdown.md; LavaMoat README; Node vm docs; TC39 proposal; P2 F15)","S6 (REQ-SEC-329); L7 (lockdown compatibility measurement); X4",docs/design/S6_supply_chain_trust.md#f12
FND-S6-013,S6,major,"In-process placement references heniochos/admission@1: a content-addressed record of subject digest, placement, scope, capability summary, requests, evidence, expectations, tcb statement, decider and append-only status, kept outside the plan digest and outside every sandbox profile",open,F13 (derivation over K7 §4.3-§4.4 and U1 §3.7),"S6 (REQ-SEC-314, REQ-SEC-315, REQ-SEC-342); X1 (ComponentInstance.admission; principal-action vocabulary); R2 (events)",docs/design/S6_supply_chain_trust.md#f13
FND-S6-014,S6,minor,"A component-host trust domain is one artifact digest under one compiled profile per run; different artifacts never share a host process; wider domains only by operator-scope record",open,F14 (derivation over K7 §4.4 and §4.7; S3 §4.8; F12),S6 (REQ-SEC-316); K7 host protocol consumers,docs/design/S6_supply_chain_trust.md#f14
FND-S6-015,S6,minor,"MCP annotations are author claims in MCP's terms (reference servers and GitHub's server read at pins); admission maps each tool's effect-class ceiling, idempotency mode and key, probe, extra kinds and output trust explicitly, and a changed tools/list suspends the mappings",open,"F15 (modelcontextprotocol/servers and github/github-mcp-server at new pins; K3 F15)","S6 (REQ-SEC-330 to REQ-SEC-332); K3 consumers via mcpToolbox",docs/design/S6_supply_chain_trust.md#f15
FND-S6-016,S6,minor,"Admission-mapping table for C0 and C1 targets: no C0 target forwards an idempotency key; GitHub file updates and leased git pushes offer preconditions; documented probes against hosted services are eventual; keyed HTTP APIs follow the IETF Idempotency-Key draft",open,"F16 (GitHub REST docs; github-mcp-server; git-push; npm publish; IETF draft -08; A4 F18 via R3 F5)","S6 (REQ-SEC-333, REQ-SEC-334); R3 consumers; L7 (OBS-S6-001)",docs/design/S6_supply_chain_trust.md#65-the-admission-mapping-table-obs-r3-004
FND-S6-017,S6,major,"Learned or agent-written harness code reaches execution only as a separately built, verified and principal-admitted package version loaded by a new run; never hot-reloaded and never loaded by the authoring run",open,"F17 (derivation over P9 F16, F29, F30; K7 §5.4 rule 5; S3 F15, F18)","S6 (REQ-SEC-335 to REQ-SEC-337); I1 (pipeline)",docs/design/S6_supply_chain_trust.md#f17
FND-S6-018,S6,minor,"Q-47 for extensions: the 7-day floor applies to every artifact in an extension's closure; a security release may skip it only after a human-interactive review with an independent advisory, release notes and checks against unchanged provenance expectations, and never without re-consent on a summary change",open,"F18 (derivation over Q-6, Q-47, L1 F1, F16)","S6 (REQ-SEC-323, REQ-SEC-324); L3 (same exception shape for dependencies)",docs/design/S6_supply_chain_trust.md#f18
FND-S6-019,S6,minor,"Q-48 for extensions: out-of-process extensions get no keystore path or key material; third-party in-process admission is machine-scope only and states that the package joins the trusted computing base including in-memory data keys",open,"F19 (derivation over Q-48, S3 invariant 2 and F18, K7 §4.10, F12)","S6 (REQ-SEC-338, REQ-SEC-339); S4, L6, X3 (whether encryption moves to a separate writer process)",docs/design/S6_supply_chain_trust.md#f19
FND-S6-020,S6,minor,"One verification engine serves L3's checks of Heniochos's own dependencies and S6's admissions: networked evidence collection separate from a pure evaluator over evidence and policy; L3 owns the distribution policy, operators the extension policy",open,F20 (derivation over L1 F16 and REQ-PLAT-105/107/109/112; Q-6; Q-35),"S6 (REQ-SEC-340, REQ-SEC-341); L3 (policy, CI check); L4 (release manifest signing)",docs/design/S6_supply_chain_trust.md#f20
```

Superseding rows for the routed findings (§10):

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-P2-004,P2,major,"Plugin supply chain: in-process plugins with host authority, default mirror fallback, no signing, model-driven install after one approval",adapt,"Resolved by S6 §3.3, §3.4 rule 2 and §4.1-§4.2: in-process only at an exact admitted digest; resolution only from permitted sources with no fallback mirror; integrity, registry signatures, provenance against expectations and a malware feed recorded as trust.* evidence; adapted: a model-initiated install is not an escalation a run can be granted but a principal action no run holds (REQ-POS-213's escalation wording)","S6 part landed at S6 §3.3, §3.4, §4.1-§4.2 (REQ-SEC-301, REQ-SEC-305, REQ-SEC-312, REQ-SEC-313, REQ-SEC-337); U5 (distribution channels) (REQ-POS-212, REQ-POS-213)",docs/design/S6_supply_chain_trust.md §10
FND-P3-011,P3,major,"Default authority postures to avoid: pi has no permission system or sandbox; OpenClaw sandbox off by default and host exec security=full ask=off; both load trusted in-process plugins",accept,"Resolved by S6 §3.4 rule 2 and §5.2: trusted in-process plugins are replaced by machine-scope admission at an exact digest with load-time verification, and every extension-started process runs under the sandbox; the sandbox and authority postures landed with S1 and S3","S1; S3; S6 part landed at S6 §3.4 and §5.2 (REQ-SEC-300, REQ-SEC-301) (REQ-POS-323)",docs/design/S6_supply_chain_trust.md §10
FND-P5-012,P5,note,"Q-33 completeness check (fresh read-only reviewer): Pydantic AI Harness 1 slice complete and 8 with gaps, Deep Agents JS 3 and 6, MAF Harness 3 and 6; no positioning gap; the Python/JS parity table meets the brief",defer,"Partly resolved by S6 F10: the S6 rows (trust model of Pydantic, Deep Agents and MAF extensions) read at pins: Deep Agents JS, MAF and Pydantic AI Harness skills loaders verify no integrity or provenance and run no bundled scripts themselves; Deep Agents Python skills deferred to K5; remaining: the other units' design-stage gaps","K1, K2, K3, R1, R3, S1, S7, T1, E1, E3, H2, U4, P10 per docs/planning/reviews/Q33_completeness_check.md; S6 part landed at S6 F10; K5 (Deep Agents Python skills, routed by S6)",docs/design/S6_supply_chain_trust.md §10
FND-P6-016,P6,note,"Q-33 completeness check (fresh read-only reviewer): Agents JS 4 slices complete and 5 with gaps, Codex 3 and 6, Claude Agent SDK 5 and 4 (docs-only); no positioning gap; two not previously routed (Codex StateDbHandle state database to R1; Agents JS eval entry point to E1)",defer,"Partly resolved by S6 F1, F2 and F11: Codex hook execution isolation read at pin (hooks spawned through the login shell, no sandbox in the hooks crate; content re-hashed before each run) and Claude Code plugin pages read (docs-only); routed onward to K5: Agents JS sandbox memory and skills capabilities and Claude Code skills and settings pages; remaining: the other units' design-stage gaps","S1, S2, H1, K2, K3, K5, R1, T1, E1, W1 per docs/planning/reviews/Q33_completeness_check.md; S6 part landed at S6 F1, F2, F11; K5 (Agents JS memory and skills capabilities; Claude Code skills and settings pages, routed by S6)",docs/design/S6_supply_chain_trust.md §10
FND-P4r1-009,P4r1,minor,"Repository hooks in Gemini CLI are warned once then auto-trusted; extension updates that change only hook commands skip re-consent; Kilo resolves unpinned plugins to @latest",accept,"Resolved by S6 §4.2 and §7.2: repository hooks are inert until admitted per content digest (no warn-then-trust); the capability summary includes every hook command so a hook-only update re-asks; every extension is pinned by digest, never @latest","S6 part landed at S6 §4.2 and §7.2 (REQ-SEC-302, REQ-SEC-304, REQ-SEC-326) (REQ-POS-709; REQ-POS-710); K5 (REQ-POS-711 hook-name compatibility map)",docs/design/S6_supply_chain_trust.md §10
FND-P9-004,P9,major,Agent-writable harness code hot-reloaded in-process (Letta mods) is the unsafe self-modification target; harness changes must be trust-admitted package versions loaded by a new run,accept,"Resolved by S6 §8: candidate package versions are built, verified and admitted by a principal (or I1 under a recorded standing decision), default to component-host placement and load only in a new run; no import into a running participant","S6 part landed at S6 §8 (REQ-SEC-335, REQ-SEC-336, REQ-SEC-337); K7 (REQ-POS-1107); I1 (promotion pipeline)",docs/design/S6_supply_chain_trust.md §10
FND-P12-018,P12,minor,"OL-128: add accessibility of surfaces, an outbound notification sink for approvals and run state, and content-addressed prompts, skills, profiles and definitions; voice/realtime agents, chat-channel adapters, dedicated multimodal products and a hosted public registry are non-goals for spec 1; media by reference",defer,"Partly resolved by S6 §3.3, §5.2 and §5.3: skills are admitted and recorded by content digest and S6 assumes no hosted registry (a team registry is U5's question); remaining: the other units' items","U2; U3; U4; U5; S7; K4; R2; REQ-POS-1404 to REQ-POS-1407; S6 part landed at S6 §3.3, §5.2, §5.3 (REQ-SEC-302, REQ-SEC-321)",docs/design/S6_supply_chain_trust.md §10
FND-K7-008,K7,major,"Placement follows trust: in-process only for first-party or trust-admitted code at an exact digest; everything else that executes runs out of process under the sandbox",accept,"Resolved by S6 §3.4 and §3.5: the admission record in-process placement references (exact artifact digest, scope, revocable status, tcb statement) and trust domains (one artifact digest under one compiled profile per run)","K7 §4.4; S6 part landed at S6 §3.4 and §3.5 (REQ-SEC-301, REQ-SEC-314, REQ-SEC-316); K3 (open question 6, answered at K3 §9.2) and L7 (OBS-K7-004); REQ-KRN-216; REQ-KRN-217",docs/design/S6_supply_chain_trust.md §10
FND-K3-015,K3,minor,"MCP metadata is third-party input: unadmitted servers' annotations are ignored (irreversible, exclusive, untrusted), names are namespaced by configured id, invalid header tools excluded",accept,"Resolved by S6 §6.2-§6.4: the MCP admission record keys servers by configured id plus digests (stdio) or origin, TLS name and issuer (HTTP) and maps each tool explicitly; annotations are proposals only; a changed tools/list suspends mappings","K3; S6 part landed at S6 §6.2-§6.4 (REQ-SEC-330 to REQ-SEC-332); S5 (REQ-KRN-440, REQ-KRN-441)",docs/design/S6_supply_chain_trust.md §10
FND-S3-021,S3,note,"S3 open questions addressed to units already closed when S3 returned: Hardened JavaScript compartments (to the composition unit with S6), request mappings in fidelity records and outcome annotations (to the participant-ABI unit with H3), the capability@2 vocabulary sync (to the tool-system unit with X1) and passing decision context and the Authorization through the kernel (to the loop unit)",defer,"Partly resolved by U1 and S6: S6 §9 assesses compartments (no placement class at C0-C2; optional C2+ hardened mode for admitted in-process code, never a sandbox); remaining: fidelity-record mappings (H3)","S6 part landed at S6 §9 (REQ-SEC-329); H3 (fidelity-record mappings); U1 part landed at U1 §5.7",docs/design/S6_supply_chain_trust.md §9
FND-R3-009,R3,minor,"Probes (declared observe tools answering applied / not_applied / indeterminate, with declared consistency) confirm in-doubt at-most-once effects; sound only under compute fencing",accept,"Resolved by S6 §6.3 and §6.6: admitted probes are mapped observe tools in the same record, decided like any call, matched by Heniochos from validated results, eventual probes turn not_applied into indeterminate; admission-mapping table in §6.5","X1 (EffectSpec probe field; U1 §5.9 already carries it); S6 part landed at S6 §6.3, §6.5, §6.6 (REQ-SEC-331, REQ-SEC-334)",docs/design/S6_supply_chain_trust.md §10
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-R3-004,"Which C0 and C1 tool targets honour forwarded idempotency keys or offer a probe (common MCP servers, git hosts, package registries, HTTP APIs the reference agent calls), so their tools can be declared idempotent{key} or carry a probe?",S6 (admission mappings),S6 start,"Per-target documentation or code read at a pin, recorded as an admission-mapping table (key field, probe call, consistency)",REQ-RUN-311 and REQ-RUN-327 coverage in practice,"docs/design/S6_supply_chain_trust.md §6.5 and §11: admission-mapping table for the MCP reference servers and GitHub's MCP server (code at new pins), GitHub REST, git-push, npm publish and the IETF Idempotency-Key draft (docs); no C0 target forwards a key; preconditions and natural idempotency cover the reference agent's writes; hosted-service probes are eventual (live consistency carried by OBS-S6-001)",satisfied
OBS-S6-001,"Do the probes S6 marks eventual (GitHub list_pull_requests by head, get_file_contents blob SHA, git ls-remote against a hosted remote, npm view after publish) return a just-written object immediately, so R3 could trust their not_applied answers?",L7 (with U2),C1 build round with the first live GitHub or npm write integration,"Live create-then-probe runs against a throwaway repository (and, only with operator approval under Q-17, a throwaway npm scope), N>=5 per target, recording time to visibility",REQ-SEC-334 consistency labels; R3 REQ-RUN-327 coverage,L7 fixture sheet,open
OBS-S6-002,"What does load-time tree digesting cost on Linux and with a cold cache for the reference agent's admitted packages, and is a per-process cache keyed by inode, mtime and size sound under the sandbox's write rules?",L7,C1 (trust package implementation),"Local measurement N>=5 per condition on macOS and on a Linux runner (S1r1-style), warm and cold cache, plus a fixture that modifies a cached file under the sandbox's writable roots",REQ-SEC-303 overhead budget,L7 fixture sheet,open
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
S6,elapsed_minutes,42,,actual,"S6 worker wall-clock from 2026-10-26T02:01:27Z to 2026-10-26T02:43:16Z (WIP heartbeats), including the npm-provenance spike (about 3 minutes of runs)",2026-10-26T02:43:16Z
S6,inference_usd,,USD,not-measured,"S6 worker session; host model inference not metered; blank is unknown, never zero; no paid API calls; the spike read the public npm registry only",2026-10-26T02:43:16Z
```
