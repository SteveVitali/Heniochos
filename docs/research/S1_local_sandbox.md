# S1 — Local OS sandbox survey and spike

**Stream:** S · **Kind:** research
**Researched:** 2026-10-21
**Author:** S1 worker (fresh context, `synthesize-spec mode=run`; cancelled after the skeleton) and S1 recovery worker (fresh context, completed the unit)
**Ledger rows covered:** S1
**Allocated REQ range:** REQ-SEC-100 … REQ-SEC-199
**Pins:**
- `anthropics/sandbox-runtime@c40cf14a65d025e3cd27f071f13a73c12b3b1f92` (A2 PIN-058, `code-audit`; clone `~/heniochos-audits/anthropics__sandbox-runtime`). The pin is tag `v0.0.81` (`git describe --tags`).
- `openai/codex@c465563aa9626d99420062135b187d299f904f81` (A2 PIN-017, `code-audit`; clone `~/heniochos-audits/openai__codex`). Not a release ancestor; contained in prerelease `rust-v0.164.0-alpha.8` (P6 §3.1).
- `Kilo-Org/kilocode@5cc65d1212b00609f9bba7bd25780aa5e64f516d` (A2 PIN-008, `code-audit`; clone `~/heniochos-audits/Kilo-Org__kilocode`). The pin is tag `v7.8.15` (P4 §3.1).
- `containers/bubblewrap@1fb0aa26d3eb66254f7742e704add7f82f41a582` (A2 PIN-059, `code-audit`; clone `~/heniochos-audits/containers__bubblewrap`).
- `QwenLM/qwen-code@82bd240ad0d31fd1d3a83dd803625118019ba35d` (A2 PIN-009, `code-audit`; clone `~/heniochos-audits/QwenLM__qwen-code`), read for OBS-P4-004 only.
- `anthropics/claude-code@5a2676e1079cd6222a6afe85bb5fc8fab2aaece3` (A2 PIN-019, `docs-only`; no clone): official documentation pages only.
- Packages (spike only, installed with `--ignore-scripts`): `@anthropic-ai/sandbox-runtime@0.0.79` (`dist.shasum` 89b8735f51ad38791cb1a2913b616745dc5c04dc; older than the audit pin because 0.0.81 was inside the 7-day window), `@pondwader/socks5-server@1.0.10` (79097a2615105951d0716c05fd6d8e322ceff318), `commander@12.1.0` (01423b36f501259fdaac4d0e4d60c96c991585d3), `node-forge@1.4.0` (1c7b7d8bdc2d078739f58287d589d903a11b2fc2), `zod@3.25.76` (26841c3f6fd22a6a2760e7ccb719179768471e34). Container image `node:24-bookworm-slim` (local image id sha256 a5f4366e834695d5f363b920c104953a535d3a9864d1bdf74566a0ebe01daee5).
- Web pages and local documents (single-point Retrieved stamps in each finding; copies under `docs/planning/work/S1/pages/`): learn.chatgpt.com Codex sandboxing and Windows sandbox pages; kilo.ai/cli; code.claude.com sandboxing page; docs.kernel.org Landlock and seccomp pages; learn.microsoft.com AppContainer, restricted-token and job-object pages; nodejs.org `child_process` page; local `sandbox-exec(1)` and `sandbox_init(3)` man pages on macOS 14.4.

**Confidence overall:** medium — mechanisms rest on code read at the pins and on a local spike that met the acceptance on macOS and in a Linux container; Linux sandboxed overhead, Landlock and the whole Windows leg are unmeasured, and the Windows findings rest on code and docs only.

## 0. Scope and method

- **Unit.** S1 answers four questions: how the named local sandboxes work and what each enforces; the macOS, Linux and Windows constraints and the network-policy proxy designs; whether a TS-first stack can give default-on enforcement through srt-like orchestration or needs a native helper (Q-3, thesis T9); and what enforcement overhead and UX look like in a local spike.
- **Projects.** `anthropics/sandbox-runtime` (srt), the Codex sandbox, Kilo's `/sandbox`, bubblewrap, Qwen Code's bwrap/Landlock path (OBS-P4-004), Claude Code (docs-only), and the kernel and vendor mechanisms (Landlock, seccomp, Seatbelt/`sandbox-exec`, Windows AppContainer, restricted tokens and job objects).
- **Method.** Static reading at the A2 pins, permissions/sandbox slice to the CONVENTIONS §8.3 minimum record within the §8.4 caps. Slices outside the sandbox scope of a project already audited by P4/P4r1/P6 are carried by reference with 0 minutes. One read-only search pass per project (code-search helper, standing rules passed), followed by direct reads; each project's section was written to disk before the next started (Q-32 addendum). Pinned reads use `git -C <clone> show`/working-tree reads at HEAD only; no fetch, pull or checkout.
- **Spike.** `spikes/S1-os-enforcement/` (throwaway, $0, local only). macOS host leg (Seatbelt via `sandbox-exec` and srt) and a Linux leg in a local Docker container (bubblewrap, seccomp, Landlock where the container permits). Results are in the sheet, `docs/research/S1_artifacts/spike-os-enforcement.md`; this note cites the sheet.
- **Minutes and reads.** Per-slice minutes come from `docs/planning/work/S1/progress.md` heartbeats and appear in each slice table. Reads: srt 21, Codex 17, Kilo 10, bubblewrap 8, Qwen 9, plus 12 web/local documents; one code-search pass per project. The recovery worker re-read every cited source; nothing from the cancelled worker's reads is cited unless re-read.

## 1. Answers in brief

1. **How the sandboxes work.** Every audited local sandbox is a per-OS enforcer behind one policy: macOS uses a generated deny-default Seatbelt profile run through `/usr/bin/sandbox-exec` (srt, Codex, Kilo); Linux uses a bubblewrap mount view (read-only root, writable workspace binds, protected paths re-bound read-only) in fresh namespaces plus a small default-allow seccomp deny-list (srt, Codex, Kilo, Qwen); Windows uses native helpers with a separate account and WFP (srt), or MXC / elevated sandbox users / restricted tokens (Codex). Reads are open by default everywhere except where a deny-list is configured; writes are allow-listed; network is either off or routed through a host proxy (F1–F16).
2. **Constraints.** `sandbox-exec` is documented as deprecated but ships and enforces on macOS 14.4 (F19). Linux enforcement needs capability-bearing unprivileged user namespaces, which Docker's default profile and some distributions withhold; strict bubblewrap also needs an unmasked `/proc`; Landlock coverage depends on kernel ABI and filters ports, not hosts (F14, F17, F23). Windows strong isolation needs elevation or Windows 11 24H2+ MXC (F10, F20). The egress designs converge: the kernel admits only a proxy hop and a host-side proxy holds destination policy (F21).
3. **TS-first verdict (Q-3, T9).** macOS: srt-like TypeScript orchestration gives default-on enforcement with no Heniochos-shipped native code. Linux: a native helper is required (bubblewrap plus a small seccomp/Landlock loader), because Node cannot apply kernel restrictions to a child (F25). Windows: a native helper plus elevation or MXC is required, so Windows is a lower tier. Q-3 holds for the control plane and is revised for Linux/Windows enforcement; T9 is **weakened** (F26).
4. **Spike.** On macOS, Seatbelt and srt 0.0.79 denied a write outside the workspace and network egress (and a proxy-bypass attempt), at about +9–10 ms median start-up per spawn (N = 20 × 2). In a Linux container, bubblewrap and srt enforced the same denials once user namespaces were permitted; Docker's default profile prevents any sandbox from starting; Landlock was unavailable on the Docker Desktop kernel; Linux overhead was not measured (F22–F24).

## 2. Anthropic sandbox-runtime (srt)

**Dossier header.** Apache-2.0 (A2 manifest PIN-058). Pin = tag `v0.0.81` = latest release at the probe. Static reading only; nothing in the clone was built or run (the spike installs the published `@anthropic-ai/sandbox-runtime` tarball separately, §11). Orientation: TypeScript library and CLI (`src/`, 29,908 lines under `src/sandbox/`), plus three vendored native components: a C seccomp loader (`vendor/seccomp-src/`), a Rust Windows helper (`vendor/srt-win-src/`, toolchain pinned in `rust-toolchain.toml`) and a JVM proxy agent. Read window for every srt finding: 2026-10-21T18:55:33Z–2026-10-21T18:58:46Z (recovery worker; the cancelled worker's 18:25–18:27 reads were redone, not reused).

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| permissions/sandbox | examined | TS orchestration over OS sandboxes: generated Seatbelt profile (macOS), bubblewrap + seccomp helper (Linux), Rust helper with a dedicated account (Windows); all egress through host proxies | F1–F7 | read allow-all; write deny-all except allow-list, default write paths and mandatory denies; network deny-all when `allowedDomains` is set (CLI default), open when a library caller omits it; Unix sockets blocked | `sandbox` · integrate as the first local backend; `egress` · steal proxy + decider; `authority` · steal the ask-callback seam | 3 (recovery) + 2 (cancelled worker) |
| observability/eval hooks | examined (violation reporting only) | macOS taps the unified log via a per-command tag; Linux reports via an optional seccomp user-notification observer; proxy denials go to an in-memory violation store | F4 | log monitor off unless enabled | `trace` · steal per-command attribution tag | incl. above |
| loop | n/a(sandbox library; no agent loop) | | | | | 0 |
| context/compaction | n/a(no model context) | | | | | 0 |
| tools/ACI | n/a(no tool registry; wraps one command string) | | | | | 0 |
| persistence/events | n/a(no run record; violations held in memory per process) | | | | | 0 |
| extension surface | n/a(no plug-in surface beyond `filterRequest` and the ask callback, recorded under F7) | | | | | 0 |
| multi-agent | n/a(single process tree per wrap) | | | | | 0 |
| protocols | n/a(no agent protocol; the decider protocol v1 is recorded under F7) | | | | | 0 |

File reads: 21 (one code-search pass, then direct reads).

### F1 — srt enforces with a different OS primitive per platform, orchestrated from TypeScript

**Claim:** On macOS srt runs the command as `env … /usr/bin/sandbox-exec -p <generated SBPL profile> <shell> -c <command>` with a `(deny default)` profile; on Linux it builds a bubblewrap argv (`--new-session --die-with-parent`, `--ro-bind / /` then `--bind` per write root, `--unshare-net`, `--unshare-pid`, `--unshare-user`, fresh `--proc`) and prefixes a bundled seccomp loader; on Windows it shells out to a bundled Rust `srt-win.exe` that launches the command as a dedicated `srt-sandbox` account under a write-restricted token inside a job object.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/macos-sandbox-utils.ts#L1589-L1602` (the `env … /usr/bin/sandbox-exec -p profile shell -c command` argv); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/macos-sandbox-utils.ts#L1081-L1094` (`(version 1)`, `(deny default (with message logTag))`, process-exec/fork allowed); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/linux-sandbox-utils.ts#L3611-L3611` (`--new-session --die-with-parent`); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/linux-sandbox-utils.ts#L2433-L2436` and `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/linux-sandbox-utils.ts#L2500-L2501` (read-only root, writable binds); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/linux-sandbox-utils.ts#L3696-L3699` (`--unshare-net`); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/linux-sandbox-utils.ts#L3800-L3810` and `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/linux-sandbox-utils.ts#L3823-L3840` (`--dev /dev`, `--unshare-pid`, `--unshare-user`, `--proc /proc` unless `enableWeakerNestedSandbox`); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/windows-sandbox-utils.ts#L36-L53` (Rust helper, account, WFP, two-hop launch); README docs at pin `anthropics/sandbox-runtime@c40cf14a65d0:README.md#L766-L770` (broker → `CreateProcessWithLogonW` runner → restricted token in a job object, fresh environment).
**Retrieved:** 2026-10-21T18:55:33Z–2026-10-21T18:58:46Z
**Counter-evidence:** none found after reading the three platform wrappers; the README's Architecture tree is stale (lists `utils/settings.ts`, `utils/exec.ts`, absent at the pin), which does not affect the mechanism.
**Implication for the spec:** the `sandbox` part's local backend is three different enforcers behind one policy shape; the policy model must be expressible in SBPL, bubblewrap mounts and Windows ACL/WFP terms alike (deny-wins for writes, allow-wins for reads, path-literal vs glob).
**Outline delta:** CONFIRMS OL-040 (default-on OS-enforced isolation for local runs is buildable on all three OSes) — and EXTENDS it: Windows needs a provisioned account and an elevated install.

### F2 — srt defaults: reads open, writes closed, network closed only when the allow-list is present

**Claim:** srt's filesystem default is read-anywhere (deny-then-allow) and write-nowhere (allow-only, plus fixed default write paths and mandatory write denies), and its network is restricted only when `network.allowedDomains` is defined: the CLI's built-in config sets it to `[]` (deny-all), but a library caller that omits it gets `(allow network*)` on macOS and no network namespace on Linux.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/sandbox-manager.ts#L2626-L2643` (`hasNetworkConfig` = `allowedDomains !== undefined`; `needsNetworkRestriction = hasNetworkConfig`); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/macos-sandbox-utils.ts#L1255-L1258` (`if (!needsNetworkRestriction) (allow network*)`); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/linux-sandbox-utils.ts#L3583-L3592` (no restriction of any kind → the command is returned unwrapped); `anthropics/sandbox-runtime@c40cf14a65d0:src/cli.ts#L63-L77` (CLI default config: `allowedDomains: []`, `allowWrite: []`); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/macos-sandbox-utils.ts#L979-L987` (no write config → `(allow file-write*)`); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/sandbox-utils.ts#L585-L604` (default write paths: `/dev/stdout`…, `/tmp/claude`, `/private/tmp/claude`, `~/.npm/_logs`, `~/.claude/debug`); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/sandbox-utils.ts#L21-L31` and `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/macos-sandbox-utils.ts#L103-L136` (mandatory write denies: shell rc files, `.gitconfig`, `.mcp.json`, `.git/hooks`, `.git/config` unless `allowGitConfig`); README docs at pin `anthropics/sandbox-runtime@c40cf14a65d0:README.md#L1104-L1117` (read deny-then-allow, write allow-only, opposite precedence).
**Retrieved:** 2026-10-21T18:55:33Z–2026-10-21T18:58:46Z
**Counter-evidence:** the README says "all network access is denied by default" (`anthropics/sandbox-runtime@c40cf14a65d0:README.md#L454-L458`); that holds for the CLI and for any config carrying the key, not for a library config without it. Not a contradiction of behaviour, a scope difference in the claim.
**Implication for the spec:** a Heniochos local backend must make "network denied" the value of an absent field, never a consequence of a present one, and must make "unwrapped" impossible when no rule is configured (fail closed, not pass-through).
**Outline delta:** EXTENDS OL-031 — "default-on" must be a property of the type's defaults, not of the CLI's sample config.

### F3 — srt routes all egress through host-side HTTP and SOCKS5 proxies; the kernel only allows the proxy hop

**Claim:** On macOS the Seatbelt profile allows outbound only to `localhost:<httpProxyPort>` and `localhost:<socksProxyPort>` (plus Unix-socket paths on an allow-list); on Linux the network namespace is removed and the proxies are reached through Unix sockets bind-mounted into the sandbox and relayed by `socat`; the proxy decides each `host:port` by deniedDomains → allowedDomains → `strictAllowlist` → per-command list → ask callback → deny, after canonicalising the host and before dialling a resolved address it re-checks against loopback, link-local, metadata and host-own addresses.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/macos-sandbox-utils.ts#L1285-L1315` and `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/macos-sandbox-utils.ts#L1317-L1343` (Unix-socket allow-list, proxy-port-only outbound); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/linux-sandbox-utils.ts#L3700-L3724` (bind the bridge sockets into the namespace); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/sandbox-manager.ts#L762-L792` and `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/sandbox-manager.ts#L793-L829` (filter order, ask callback, only `true` allows); README docs at pin `anthropics/sandbox-runtime@c40cf14a65d0:README.md#L1048-L1062` (proxy architecture per OS) and `anthropics/sandbox-runtime@c40cf14a65d0:README.md#L464-L468` (resolved-address check).
**Retrieved:** 2026-10-21T18:55:33Z–2026-10-21T18:58:46Z
**Counter-evidence:** the proxy filters by name and port only and does not inspect traffic unless TLS termination is on; the README itself warns that broad allow entries (`github.com`) permit exfiltration and that domain fronting may bypass it (`anthropics/sandbox-runtime@c40cf14a65d0:README.md#L1267-L1273`).
**Implication for the spec:** egress enforcement is two layers: the kernel admits only the proxy hop (default deny), and the proxy holds the per-destination policy. Heniochos's `egress` part owns the second layer and must log each decision as a ledger event.
**Outline delta:** EXTENDS OL-008 with the two-layer egress design.

### F4 — srt's documented bypass paths and escape-hatch knobs

**Claim:** srt documents that its isolation is weakened or removed by `allowUnixSockets` naming a powerful socket (e.g. `docker.sock`), `allowAllUnixSockets` (disables the Linux seccomp filter), `enableWeakerNestedSandbox` (no fresh `/proc` inside unprivileged Docker), `enableWeakerNetworkIsolation` (macOS `trustd` exfiltration channel), `allowAppleEvents` (launched apps run outside the sandbox), a copy installed inside a writable project, and inherited Unix-socket fds; the Linux seccomp filter is default-allow and denies only `socket(AF_UNIX)`, `socket(AF_VSOCK)` and the `io_uring` calls (plus namespace-creation calls in a second filter).
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** README docs at pin `anthropics/sandbox-runtime@c40cf14a65d0:README.md#L1275-L1280` (socket, filesystem, install-location, nested-sandbox, trustd and Apple-events limits); `anthropics/sandbox-runtime@c40cf14a65d0:README.md#L1192-L1214` (two-stage seccomp, nested PID namespace, inherited-fd limit); `anthropics/sandbox-runtime@c40cf14a65d0:README.md#L711-L717` (namespace-creation filter, `--disable-userns` fallback); `anthropics/sandbox-runtime@c40cf14a65d0:vendor/seccomp-src/seccomp-unix-block.c#L165-L170` (`seccomp_init(SCMP_ACT_ALLOW)`), `anthropics/sandbox-runtime@c40cf14a65d0:vendor/seccomp-src/seccomp-unix-block.c#L205-L230` and `anthropics/sandbox-runtime@c40cf14a65d0:vendor/seccomp-src/seccomp-unix-block.c#L232-L249` (AF_UNIX, AF_VSOCK, io_uring rules); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/linux-sandbox-utils.ts#L3615-L3642` (no helper for the arch → Unix-socket blocking silently disabled with a debug warning); Windows residuals (anonymous-token and derived-token connects not fenced, SMB/WSL, system DNS) at `anthropics/sandbox-runtime@c40cf14a65d0:README.md#L1006-L1010`.
**Retrieved:** 2026-10-21T18:55:33Z–2026-10-21T18:58:46Z
**Counter-evidence:** none found; the escape hatches are off by default.
**Implication for the spec:** every weakening knob must be a typed, named capability that only `authority` can grant and that is recorded on the run; a missing helper must fail closed (srt degrades with a warning on Linux).
**Outline delta:** EXTENDS OL-031 (H2) — "enforced" needs a degradation policy, not only a mechanism.

### F5 — srt keeps secrets out of the sandbox by deny or by sentinel masking substituted at the proxy

**Claim:** srt's `credentials` config either denies a credential (file unreadable, env var unset via `env -u` / `bwrap --unsetenv`) or masks it (the sandbox sees a per-session sentinel and the host proxy substitutes the real value on egress to `injectHosts`); whole-file masking works only on Linux and degrades to deny on macOS and Windows; otherwise the child inherits the parent environment on macOS and Linux.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/sandbox-config.ts#L151-L161` (deny / mask modes; file masking Linux-only); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/macos-sandbox-utils.ts#L1578-L1602` (`env -u` for denied vars, sentinel assignments, then proxy vars; the rest of `process.env` is inherited); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/linux-sandbox-utils.ts#L3662-L3676` (`--unsetenv` / `--setenv`); README docs at pin `anthropics/sandbox-runtime@c40cf14a65d0:README.md#L766-L768` (Windows child gets a fresh environment with only `PATH` and proxy variables).
**Retrieved:** 2026-10-21T18:55:33Z–2026-10-21T18:58:46Z
**Counter-evidence:** masking substitutes only on terminated TLS (`tlsTerminate`) and named hosts; an un-terminated tunnel carries the sentinel, which is safe-by-failure.
**Implication for the spec:** the `egress` part's credential injection should follow the sentinel-substitution pattern, and the local backend should default to an environment allow-list (Windows srt behaviour), not inheritance (macOS/Linux srt behaviour).
**Outline delta:** EXTENDS OL-040 — secret handling is part of local isolation, not only of remote sandboxes.

### F6 — srt is TypeScript-first but every platform leg depends on native code it does not write in TypeScript

**Claim:** srt's enforcement on each OS rests on a native component: macOS uses the OS-shipped `/usr/bin/sandbox-exec` (no native code shipped by srt); Linux needs external `bwrap` and `socat` binaries plus a bundled static C `apply-seccomp` loader and pre-built BPF filters (x64 and arm64 only); Windows needs a bundled Rust `srt-win.exe` and a one-time elevated install (one UAC prompt) that provisions a local account, a group and machine-wide WFP filters.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** README docs at pin `anthropics/sandbox-runtime@c40cf14a65d0:README.md#L676-L700` (platform dependencies: none on macOS, `bubblewrap` + `socat` + `ripgrep` on Linux, bundled `srt-win.exe` on Windows); `anthropics/sandbox-runtime@c40cf14a65d0:README.md#L744-L758` (elevated `windows-install`, account, group, WFP); `anthropics/sandbox-runtime@c40cf14a65d0:README.md#L1194-L1218` (static `apply-seccomp`, pre-built filters, x64/arm64 only); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/windows-sandbox-utils.ts#L36-L46` ("a Rust helper"); `anthropics/sandbox-runtime@c40cf14a65d0:src/sandbox/sandbox-manager.ts#L1175-L1195` (`initialize()` throws when dependencies are missing).
**Retrieved:** 2026-10-21T18:55:33Z–2026-10-21T18:58:46Z
**Counter-evidence:** on macOS srt ships no native code at all, so a TypeScript-only package can enforce there today, subject to `sandbox-exec`'s deprecated status (F19).
**Implication for the spec:** a TS-first `sandbox` part orchestrates; it does not itself enforce. The spec should name the native pieces per OS as integrated dependencies (ADR-level), with provenance pinning for bundled binaries (`trust`).
**Outline delta:** CORRECTS OL-121 (T9) in scope — TS-first is viable for the orchestration layer of sandboxing, not for the enforcement layer; see §12.

### F7 — srt's proxy can run alone with an external decider process (decider protocol v1)

**Claim:** `srt-proxy` runs srt's HTTP proxy with no sandboxed child, receives its listening socket, decider channel, lifeline and CA as inherited file descriptors, and forwards a request only when a separate decider process allows it; the proxy holds no policy of its own.
**Status:** VERIFIED
**Evidence class:** official-docs
**Evidence:** docs at pin `anthropics/sandbox-runtime@c40cf14a65d0:docs/srt-proxy.md#L1-L40` (purpose, fd-passing command line, decider protocol version 1, plaintext header-set off by default).
**Retrieved:** 2026-10-21T18:55:33Z–2026-10-21T18:58:46Z
**Counter-evidence:** the decider protocol's message schema (L41–L329) was not read in this unit; see "What I did not examine".
**Implication for the spec:** the `egress` proxy should hold no policy and ask the `authority` part's `DecisionPoint` per connection or request; this is the same seam the A3 ontology proposes and it already exists in shipped code.
**Outline delta:** EXTENDS OL-124 (integrate with native helpers where TypeScript cannot enforce) with a process boundary that keeps policy in TypeScript.

## 3. Codex sandbox (Seatbelt; bubblewrap + seccomp; Windows restricted token, elevated and MXC)

**Dossier header.** Apache-2.0 (PIN-017). The pin is not a release ancestor (P6 §3.1); claims below are "at pin". Static reading only. P6 F15–F17 already cover Codex's policy triple, the backend selection and the credential broker; this section re-reads what P6 deferred to S1 (`seccomp.rs` and `bwrap.rs` line by line, the Windows backends and their default enablement, P6 open question 4) and does not restate the rest. Read window: 2026-10-21T18:58:46Z–2026-10-21T19:02:25Z; web fetches stamped per finding and saved under `docs/planning/work/S1/pages/`.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| permissions/sandbox | examined | Native Rust enforcers per OS behind one permission profile: Seatbelt from a fixed path; bubblewrap view plus in-process seccomp; Windows MXC, elevated (sandbox users + firewall) or unelevated (restricted token); a local proxy with domain policy, a decider hook and OTel decision events | F8–F11; P6 F15–F17 | `workspace-write` + `on-request` (docs); network off; Windows CLI sandbox off unless `windows.sandbox` is set | `sandbox` · steal the Linux seccomp modes and the fail-closed rules; `egress` · steal decider hook semantics and decision events; `authority` · integrate (Codex as hosted participant via `external-sandbox`, P6) | 4 |
| other slices | n/a(audited by P6 at the same pin; carried by reference, 0 minutes) | | P6 §3 | | | 0 |

File reads: 17 (one code-search pass, then direct reads).

### F8 — Codex's macOS backend is a generated Seatbelt profile from `/usr/bin/sandbox-exec` that fails closed when a proxy is configured but unusable

**Claim:** Codex runs Seatbelt only from the fixed path `/usr/bin/sandbox-exec` with a `(deny default)` base profile, and its network section allows only `localhost:<port>` for each configured proxy port when a proxy or managed network is in force, emits no network allowance at all when a proxy is configured but no loopback endpoint can be inferred, and allows all outbound only when the policy enables network and no proxy is configured.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `openai/codex@c465563aa962:codex-rs/sandboxing/src/seatbelt.rs#L58-L62` (fixed path, tamper rationale); `openai/codex@c465563aa962:codex-rs/sandboxing/src/seatbelt_base_policy.sbpl#L1-L13` (`(deny default)`, process-exec/fork, same-sandbox signals); `openai/codex@c465563aa962:codex-rs/sandboxing/src/seatbelt.rs#L319-L354` and `openai/codex@c465563aa962:codex-rs/sandboxing/src/seatbelt.rs#L356-L378` (restricted network policy, proxy ports, "Fail closed" branches, full network only without proxy); `openai/codex@c465563aa962:codex-rs/sandboxing/src/seatbelt_network_policy.sbpl#L1-L31` (AF_SYSTEM sockets, `trustd`/`ocspd`/DNS mach services when network is on).
**Retrieved:** 2026-10-21T18:58:46Z–2026-10-21T19:02:25Z
**Counter-evidence:** none found; P6 F16 reached the same reading at the same pin.
**Implication for the spec:** a configured-but-unusable egress path must yield no network, never full network.
**Outline delta:** CONFIRMS OL-040.

### F9 — Codex's Linux backend: bubblewrap builds the filesystem view, then the helper installs seccomp in-process; legacy Landlock is rejected for filesystem-restricted policies

**Claim:** Codex's Linux helper prefers a system `bwrap` outside the cwd (else a bundled copy), runs it with `--new-session --die-with-parent`, a read-only root, writable roots bound in and `.git`/`gitdir:`/`.codex` re-bound read-only, `--unshare-user --unshare-pid --unshare-ipc`, `--unshare-net` when network is restricted (with a TCP→UDS→TCP bridge in managed-proxy mode) and a fresh `/proc`; it then sets `PR_SET_NO_NEW_PRIVS` and a default-allow seccomp filter with three modes: `Restricted` (denies `connect`, `bind`, `listen`, `accept*`, `send*`, `recvmmsg`, `get/setsockopt` and every non-`AF_UNIX` `socket`, plus `ptrace` and `process_vm_*`), `ProxyRouted` (IP sockets allowed inside the empty namespace, standalone `AF_UNIX` denied unless granted) and `VmSocketRestricted` (`AF_VSOCK` denied when the filesystem is restricted but network is not), with `io_uring` denied in every mode; legacy Landlock is refused for filesystem-restricted policies because it "cannot isolate app-server Unix sockets".
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `openai/codex@c465563aa962:codex-rs/linux-sandbox/src/bwrap.rs#L333-L372` (argv order and namespace flags); `openai/codex@c465563aa962:codex-rs/linux-sandbox/src/seccomp.rs#L45-L76` and `openai/codex@c465563aa962:codex-rs/linux-sandbox/src/seccomp.rs#L78-L99` (no_new_privs only when seccomp or legacy Landlock is used, because setuid `bwrap` deployments need it off; legacy Landlock refuses restricted reads); `openai/codex@c465563aa962:codex-rs/linux-sandbox/src/seccomp.rs#L181-L201`, `openai/codex@c465563aa962:codex-rs/linux-sandbox/src/seccomp.rs#L203-L234`, `openai/codex@c465563aa962:codex-rs/linux-sandbox/src/seccomp.rs#L235-L271` and `openai/codex@c465563aa962:codex-rs/linux-sandbox/src/seccomp.rs#L272-L302` (the three modes and the EPERM default-allow filter; x86_64 and aarch64 only); README docs at pin `openai/codex@c465563aa962:codex-rs/linux-sandbox/README.md#L16-L49` (bwrap resolution, WSL1 rejected, Landlock rejected) and `openai/codex@c465563aa962:codex-rs/linux-sandbox/README.md#L53-L68` and `openai/codex@c465563aa962:codex-rs/linux-sandbox/README.md#L88-L102` (ro root, binds, protected subpaths, proxy bridge, `/proc` fallback).
**Retrieved:** 2026-10-21T18:58:46Z–2026-10-21T19:02:25Z
**Counter-evidence:** none in code; note that the inherited-PID-namespace option (`openai/codex@c465563aa962:codex-rs/linux-sandbox/README.md#L108-L120`) lets sandboxed commands signal same-UID processes, a documented trusted-provisioning trade-off.
**Implication for the spec:** two independent Linux enforcers converge on the same composition (bubblewrap mount view + network namespace + a small default-allow seccomp deny-list that always includes `io_uring` and `AF_VSOCK`); Heniochos should specify that composition, not Landlock alone, as the Linux default.
**Outline delta:** CORRECTS the brief's framing "Landlock + seccomp" for Codex: at the pin Landlock is a rejected legacy path and bubblewrap carries the filesystem policy.

### F10 — Codex's Windows sandbox: MXC, elevated or unelevated; in the CLI it is off unless `windows.sandbox` is set

**Claim:** Codex has three Windows implementations: `mxc` (recommended; Microsoft's `BaseContainerRunner`, no admin setup, no extra accounts, Windows 11 24H2/25H2 builds with MXC capabilities), `elevated` (admin-approved setup creating dedicated lower-privilege sandbox users, ACL boundaries and Windows Firewall rules that block non-loopback traffic for the offline identity) and `unelevated` (a restricted token derived from the current user with `DISABLE_MAX_PRIVILEGE | LUA_TOKEN | WRITE_RESTRICTED`, ACL boundaries and environment-level offline controls, weaker network isolation, no denied-read paths); at the pin, with no `windows.sandbox` mode configured, the effective backend is `SandboxType::None`, because the old feature flags are `Removed` (default false) and `prefer_mxc` is default-off and under development.
**Status:** PARTIALLY VERIFIED
**Evidence class:** inspected-code
**Evidence:** `openai/codex@c465563aa962:codex-rs/sandboxing/src/manager.rs#L50-L64` (`get_platform_sandbox`: Windows only when enabled, else `None`); `openai/codex@c465563aa962:codex-rs/core/src/config/windows_sandbox_config.rs#L86-L106` and `openai/codex@c465563aa962:codex-rs/core/src/config/windows_sandbox_config.rs#L107-L126` (no configured mode and feature level `Disabled` → `SandboxType::None`); `openai/codex@c465563aa962:codex-rs/features/src/lib.rs#L1413-L1436` (`experimental_windows_sandbox` and `elevated_windows_sandbox` `Removed`, `prefer_mxc` `UnderDevelopment`, all default false); `openai/codex@c465563aa962:codex-rs/windows-sandbox-rs/src/token.rs#L499-L514` (restricted-token flags); `openai/codex@c465563aa962:codex-rs/windows-sandbox-rs/src/setup_provisioning/firewall.rs#L35-L46` (offline-identity firewall rules); README docs at pin `openai/codex@c465563aa962:codex-rs/mxc-sandbox/README.md#L1-L38` (MXC: no ACL edits, no users, no elevation; kill-on-close job; loopback-only managed network; strict selection, no fallback). Official docs: `https://learn.chatgpt.com/docs/windows/windows-sandbox.md` (Retrieved 2026-10-21T19:02:25Z; undated page; saved as `docs/planning/work/S1/pages/codex-windows-sandbox.md`) lines 37–41 (three implementations), 57–67 (desktop app prefers MXC for consumer accounts), 87 (Windows 11 24H2 build 26100.9278, 25H2 build 26200.9278), 115–119 (elevated vs unelevated).
**Retrieved:** 2026-10-21T18:58:46Z–2026-10-21T19:02:25Z
**Counter-evidence:** the docs show a desktop-app "Windows sandbox setup prompt" and say the default permissions mode "applies sandboxing automatically" (`https://learn.chatgpt.com/docs/sandboxing.md`, Retrieved 2026-10-21T19:02:16Z, lines 43–54). Whether the CLI's onboarding forces `windows.sandbox` to be set before the first sandboxed command was not traced (`cli/src/sandbox_setup.rs` not read), hence PARTIALLY VERIFIED.
**Implication for the spec:** on Windows, default-on enforcement is either a new OS container primitive on recent builds (MXC) or an elevated, account-provisioning install; the spec must declare Windows a lower tier with a typed "unavailable" refusal, not a silent `None`.
**Outline delta:** answers P6 open question 4 (Codex Windows default) as "off in the CLI at the pin unless configured; MXC preferred by the desktop app"; EXTENDS OL-040.

### F11 — Codex's network proxy: deny-until-allow-listed domain policy, a decider hook that can only lift allow-list misses, and one OTel event per decision

**Claim:** `codex-network-proxy` runs an HTTP proxy (`127.0.0.1:3128`) and a SOCKS5 proxy (`127.0.0.1:8081`) that block every request until an allow-list exists (a global `*` is rejected), reject local/private destinations (including hostnames that resolve to them) unless an IP literal is allow-listed, offer a `limited` mode that admits only `GET`/`HEAD`/`OPTIONS` (MITM required for HTTPS), expose a `NetworkPolicyDecider` hook that may override only allow-list misses (explicit denies win), and emit `codex.network_proxy.policy_decision` events with `allow`/`deny`/`ask`, source and reason.
**Status:** VERIFIED
**Evidence class:** official-docs
**Evidence:** README docs at pin `openai/codex@c465563aa962:codex-rs/network-proxy/README.md#L1-L39` and `openai/codex@c465563aa962:codex-rs/network-proxy/README.md#L45-L67` (listeners, modes, private-range rule, allow-list required, global `*` rejected); `openai/codex@c465563aa962:codex-rs/network-proxy/README.md#L143-L145` (limited mode); `openai/codex@c465563aa962:codex-rs/network-proxy/README.md#L150-L189` (library API, decider hook, deny-wins rule); `openai/codex@c465563aa962:codex-rs/network-proxy/README.md#L191-L219` (OTel decision event fields).
**Retrieved:** 2026-10-21T18:58:46Z–2026-10-21T19:02:25Z
**Counter-evidence:** read as in-repo docs, not as `policy.rs`/`network_policy.rs` code; the credential-broker substitution path is P6 F17's and S2's.
**Implication for the spec:** the `egress` part's decision record should carry decision, source (baseline / mode guard / decider) and reason, and a decider may widen only what the baseline left undecided.
**Outline delta:** EXTENDS OL-008 with the decision-source vocabulary.

## 4. Kilo `/sandbox`

**Dossier header.** MIT (PIN-008). Pin = tag `v7.8.15`, the latest release at the probe (P4 §3.1). Static reading only. P4 F14–F16 audited this sandbox at the same pin (P4's Kilo minutes were `n/r`); this section re-reads the enforcement files and the docs page, uses P4 only as a map and adds what S1 needs: the native dependencies, the reuse of srt's seccomp helper and the egress-proxy design. Read window: 2026-10-21T19:02:25Z–2026-10-21T19:04:47Z.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| permissions/sandbox | examined | Opt-in TypeScript (Effect) sandbox that generates SBPL or a bubblewrap argv per tool call, fails closed when it cannot enforce, confines writes and network but not reads, and egresses only through an authenticated SNI-checked proxy; Windows unsupported | F12, F13; P4 F14–F16 | `sandbox.enabled` false; when on, network `deny`, reads open | `sandbox` · steal fail-closed refusal and digest-pinned helper; avoid opt-in and unconfined reads; `egress` · steal SNI-matched exact-host allow-list; `authority` · steal "project config can only tighten" and interactive-only escalation | 2 |
| other slices | n/a(audited by P4 at the same pin; carried by reference, 0 minutes) | | P4 §3 | | | 0 |

File reads: 10 (one code-search pass, then direct reads), plus one web fetch.

### F12 — Kilo's sandbox is TypeScript orchestration over `sandbox-exec` and bubblewrap, borrows srt's seccomp helper, and refuses to run when it cannot enforce

**Claim:** Kilo selects Seatbelt on macOS, bubblewrap on Linux and an "unavailable" backend elsewhere (Windows included), and any tool call under an enabled policy whose backend is unavailable fails with a `PermissionDenied` error; the macOS profile is generated SBPL for `/usr/bin/sandbox-exec` with `(allow file-read*)` and a write allow-list minus deny paths and denied names (`.git`); the Linux argv is `--unshare-user --disable-userns --unshare-pid` (+ `--unshare-net` unless network is `allow`) `--die-with-parent --new-session --ro-bind / / --dev /dev`, writable binds, read-only binds over protected paths and `--proc /proc`, with the bwrap binary taken from `/usr/bin/bwrap` or a bundled copy whose SHA-256 must match a build-time digest, setuid/setgid binaries refused and each candidate probed before use; in proxy mode Linux adds a relay worker and srt's prebuilt `apply-seccomp` binary resolved from the `@anthropic-ai/sandbox-runtime` package.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/backend.ts#L32-L50` (platform selection, `unavailable` on win32); `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/backend.ts#L63-L84` (fail with `PermissionDenied` when unsupported); `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/seatbelt.ts#L34-L73` (SBPL assembly, reads allowed, `sandbox-exec -p … -D…`); `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/seatbelt-network.ts#L4-L21` (allow / proxy-port-only / deny outbound); `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/bubblewrap.ts#L37-L44` (seccomp helper resolved from `@anthropic-ai/sandbox-runtime`'s `vendor/seccomp/<arch>/apply-seccomp`); `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/bubblewrap.ts#L163-L193` and `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/bubblewrap.ts#L195-L214` (argv; `--cap-add cap_sys_admin` in proxy mode; throws when proxy dependencies are missing); `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/bubblewrap.ts#L224-L235` (absolute path, no setuid/setgid, SHA-256 check) and `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/bubblewrap.ts#L273-L297` (system then bundled candidate, probe); docs at pin `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-docs/pages/getting-started/settings/sandboxing.md#L8-L14` (disabled by default, reads not restricted, Windows unavailable, no silent fallback) and `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-docs/pages/getting-started/settings/sandboxing.md#L190-L198` (platform table). The product page says "Use /sandbox to confine agent tool execution … writes stay inside the workspace, .git remains read-only, and optional network deny blocks unapproved hosts" (`https://kilo.ai/cli`, Retrieved 2026-10-21T19:04:47Z, undated page, vendor-claim; saved as `docs/planning/work/S1/pages/kilo-cli.txt` lines 31–33).
**Retrieved:** 2026-10-21T19:02:25Z–2026-10-21T19:04:47Z
**Counter-evidence:** the child environment is the launch environment minus a configured deny-list (`Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/backend.ts#L54-L61`), so inherited provider keys reach sandboxed commands (P4 F14 made the same derivation); the docs concede the sandbox "is a write boundary, not a privacy boundary" (`Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-docs/pages/getting-started/settings/sandboxing.md#L127-L129`).
**Implication for the spec:** a third TypeScript product reached the same per-OS split and reused srt's native seccomp helper rather than writing its own, which is evidence that the native enforcement pieces are shareable components a TS-first stack can integrate; Kilo's digest check and setuid refusal are the provenance discipline Heniochos should apply to any bundled helper.
**Outline delta:** CONFIRMS OL-124 (integrate native helpers where TypeScript cannot enforce); CONTRADICTS nothing; EXTENDS OL-040 with fail-closed refusal as a product behaviour.

### F13 — Kilo's egress is an authenticated, exact-host, SNI-checked proxy whose allow-list only global config can extend

**Claim:** with destinations configured, Kilo keeps direct sockets blocked and exposes a per-session proxy that requires a random Basic token (407 otherwise), admits only exact `host:port` entries (no wildcards, IP literals, private addresses or implicit subdomains), requires the HTTPS ClientHello SNI to match the CONNECT host before tunnelling, resolves DNS outside the sandbox and refuses any non-public result; project config may only tighten (enable, deny) and never add destinations or writable paths; subagents inherit the intersection; leaving the sandbox for a mutating git command needs a one-shot interactive approval that auto-approve and bash allow rules cannot give.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/proxy.ts#L93-L127` (token, 407, 403 on non-allowed authority, ClientHello gate); `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/destination.ts#L54-L76` (public unicast only, every resolved address checked); docs at pin `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-docs/pages/getting-started/settings/sandboxing.md#L41-L50` (defaults, project config can only tighten), `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-docs/pages/getting-started/settings/sandboxing.md#L152-L157` (exact hosts, SNI, egress route is not DLP) and `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-docs/pages/getting-started/settings/sandboxing.md#L160-L186` (escalation, intersection inheritance).
**Retrieved:** 2026-10-21T19:02:25Z–2026-10-21T19:04:47Z
**Counter-evidence:** the docs state that after the SNI check the tunnel is opaque and the service may honour another `Host` header (`sandboxing.md#L157`), so the allow-list is a route, not a content control.
**Implication for the spec:** destination grants should come only from the user/operator layer, never from repository-controlled config; Heniochos should adopt "repo config may tighten, never widen" as an `authority` invariant.
**Outline delta:** EXTENDS OL-031 (H2) with the tighten-only configuration rule.

## 5. bubblewrap

**Dossier header.** The forge reports `NOASSERTION` (PIN-059); the files at the pin are LGPL: `LICENSE` and `COPYING` carry the GNU LGPL 2.1 text, `bubblewrap.c` carries `SPDX-License-Identifier: LGPL-2.0-or-later`, and NEWS for 0.12.0 says the licence moved from "LGPL 2.0 (or later) to LGPL 2.1 (or later)". Licence boundary: Heniochos would invoke `bwrap` as an external executable and copy no code from it. Pin = `v0.13.1-1-g1fb0aa2` (one commit after the latest release, 0.13.1, 2026-10-14). Static reading only; the spike runs Debian's packaged `bwrap` (§11). Read window: 2026-10-21T19:04:47Z–2026-10-21T19:06:27Z.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| permissions/sandbox | examined | A namespace-and-mount construction tool, not a policy: the caller's argv defines the security model; unprivileged user namespaces only (setuid support removed in 0.12.0); seccomp is caller-supplied BPF via fd; network isolation is a loopback-only namespace, with no filtering | F14 | nothing is shared unless asked: empty tmpfs root, no network filtering, no seccomp unless passed | `sandbox` · integrate as the Linux mount/namespace enforcer (as srt, Codex and Kilo do) | 2 |
| loop, context/compaction, tools/ACI, persistence/events, extension surface, observability/eval hooks, multi-agent, protocols | n/a(OS utility; not an agent) | | | | | 0 |

File reads: 8 (one code-search pass, then direct reads).

### F14 — bubblewrap provides mount, user, PID, IPC, network and UTS namespaces plus caller-supplied seccomp, and leaves the security model to whoever builds its argv

**Claim:** bubblewrap always creates a new mount namespace on an invisible tmpfs root and lets the caller bind host paths read-only or read-write; it can unshare user, IPC, PID (with a reaping PID 1), network (loopback only) and UTS namespaces, applies seccomp BPF programs the caller passes by file descriptor, always sets `PR_SET_NO_NEW_PRIVS`, offers `--disable-userns` to stop nested user namespaces, needs `--new-session` (or a TIOCSTI seccomp rule) to block CVE-2017-5226, works only through unprivileged user namespaces since 0.12.0 removed setuid builds, and its README states that "the level of protection … is entirely determined by the arguments passed to bubblewrap".
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** docs at pin `containers/bubblewrap@1fb0aa26d3eb:README.md#L12-L22` (user namespaces; setuid mode removed); `containers/bubblewrap@1fb0aa26d3eb:README.md#L41-L60` (not a ready-made sandbox; the argv builder owns the security model); `containers/bubblewrap@1fb0aa26d3eb:README.md#L126-L152` (namespaces and seccomp); `containers/bubblewrap@1fb0aa26d3eb:README.md#L154-L181` (limitations: `--new-session` for CVE-2017-5226, anything mounted in can escalate, e.g. a D-Bus socket); code `containers/bubblewrap@1fb0aa26d3eb:bubblewrap.c#L268-L286` (seccomp programs applied with `PR_SET_SECCOMP`; dies if unsupported); `containers/bubblewrap@1fb0aa26d3eb:bubblewrap.c#L2384-L2420` (`--seccomp` / `--add-seccomp-fd` take fds); `containers/bubblewrap@1fb0aa26d3eb:bubblewrap.c#L2927-L2929` (`PR_SET_NO_NEW_PRIVS` unconditionally); `containers/bubblewrap@1fb0aa26d3eb:bubblewrap.c#L1929-L1936` (`--disable-userns`, `--assert-userns-disabled`); `containers/bubblewrap@1fb0aa26d3eb:NEWS.md#L88-L99` (0.12.0: `--not-a-security-boundary`, LGPL 2.1+, setuid support removed).
**Retrieved:** 2026-10-21T19:04:47Z–2026-10-21T19:06:27Z
**Counter-evidence:** distribution policy can disable or de-capability unprivileged user namespaces (srt documents Ubuntu 24.04+'s `apparmor_restrict_unprivileged_userns`, `anthropics/sandbox-runtime@c40cf14a65d0:README.md#L701-L707`; Codex documents an Ubuntu 25.04 AppArmor profile step in its docs, `https://learn.chatgpt.com/docs/sandboxing.md` line 97, Retrieved 2026-10-21T19:02:16Z), and inside Docker's default seccomp profile namespace creation is refused (measured in §11).
**Implication for the spec:** the Linux backend's policy compiler is Heniochos's own code and is where correctness lives (srt's 3,937-line `linux-sandbox-utils.ts` shows the size of that job); the spec must name the host prerequisites (unprivileged user namespaces with capabilities, bubblewrap ≥ the version whose flags it uses) and refuse to run when they are missing.
**Outline delta:** EXTENDS OL-040 — Linux default-on isolation depends on a host setting outside Heniochos's control.

## 6. Qwen Code tool-execution sandbox (OBS-P4-004 readout)

**Dossier header.** Apache-2.0 (PIN-009). Read only for the open part of OBS-P4-004 ("what do Qwen's … bwrap/Landlock argv actually define … workspace-write reach?"); P4 and P4r1 own every other Qwen slice. Static reading. Read window: 2026-10-21T19:06:27Z–2026-10-21T19:08:04Z.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| permissions/sandbox (execution-sandbox argv only) | examined | Opt-in, Linux-only shell sandbox: bubblewrap preferred (full enforcement), a bundled C Landlock runner as fallback (partial: no network, no masks); workspace-write reach = workspace + a fresh per-command scratch dir (+ `/dev/null` under Landlock) | F15 | off unless `tools.executionSandbox` is configured; `auto` backend | `sandbox` · steal the capability probe and "enforcement: full / partial" label; avoid a bwrap argv without `--new-session` | 2 |
| other slices | n/a(owned by P4/P4r1; OBS-P4-004's other parts discharged by P4r1) | | | | | 0 |

File reads: 9 (one code-search pass, then direct reads).

### F15 — Qwen's workspace-write reach is the workspace plus a per-command scratch directory; bubblewrap enforces fully, its Landlock fallback only partially

**Claim:** Qwen's tool-execution sandbox is admitted only when `shellExecutionSandbox` is configured (Linux only; not with MCP, extensions, LSP, SDK/ACP or legacy sandbox settings), probes `bwrap` first and falls back to a bundled C `qwen-landlock-run` (x64/arm64) only when network is `open`; the bwrap argv is `--ro-bind / / --unshare-pid --proc /proc --dev /dev --die-with-parent --bind <scratch> <scratch>` plus `--bind <workspace> <workspace>` under `workspace-write`, `--tmpfs` over masked directories inside the workspace and `--unshare-net` when network is `closed`, with no `--new-session`, no explicit `--unshare-user` and no seccomp; the Landlock runner requires ABI ≥ 3, handles filesystem rights up to ABI 5, grants read/execute on `/` and full rights on `/dev/null`, the scratch dir and (under `workspace-write`) the workspace, sets `PR_SET_NO_NEW_PRIVS` and calls `landlock_restrict_self`, and is labelled `enforcement: partial`; the scratch dir is a fresh `mkdtemp` under `os.tmpdir()` that must not overlap the workspace or protected roots, exported as `TMPDIR`/`TMP`/`TEMP`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/sandbox/runtime-shell-policy.ts#L32-L54` and `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/sandbox/runtime-shell-policy.ts#L55-L77` (admission: off when no policy; incompatible features refused); `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/sandbox/runtime-shell-policy.ts#L154-L185` and `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/sandbox/runtime-shell-policy.ts#L186-L195` (bwrap probe, `enforcement: 'full'`) and `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/sandbox/runtime-shell-policy.ts#L197-L221` (Landlock only with network open; probe failure is an error, not a silent fallback to none); `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/sandbox/bwrap-execution.ts#L73-L97` (argv); `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/sandbox/landlock-execution.ts#L104-L107` (Landlock refuses `network: closed` and masks) and `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/sandbox/landlock-execution.ts#L136-L147` (runner argv); `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/sandbox/landlock-runner-path.ts#L25-L45` (bundled `vendor/landlock-run/<arch>-linux/qwen-landlock-run`); `QwenLM/qwen-code@82bd240ad0d3:packages/core/vendor/landlock-run/src/qwen-landlock-run.c#L184-L215` and `QwenLM/qwen-code@82bd240ad0d3:packages/core/vendor/landlock-run/src/qwen-landlock-run.c#L217-L232` (ABI ≥ 3, handled mask, read-only and read-write rules, no_new_privs, restrict_self); `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/sandbox/sandbox-execution.ts#L141-L171` (protected roots: installation, state, `/proc`, `/dev`, `/sys`, `/etc`, `/usr`, `/bin`, `/sbin`, `/lib`, `/lib64`, and the home directory check) and `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/sandbox/sandbox-execution.ts#L209-L236` (scratch dir and `TMPDIR`).
**Retrieved:** 2026-10-21T19:06:27Z–2026-10-21T19:08:04Z
**Counter-evidence:** whether the relay process detaches the controlling terminal (which would make `--new-session` unnecessary against TIOCSTI) was not traced beyond `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/sandbox/bwrap-relay.ts#L79-L87` (spawns `bwrap` with inherited stdio); the child environment drops only Qwen-internal secret names (`QwenLM/qwen-code@82bd240ad0d3:packages/core/src/sandbox/sandbox-execution.ts#L185-L187`).
**Implication for the spec:** Landlock alone cannot carry a network-closed policy at Qwen's ABI floor (ABI 3), so a Landlock-only Linux backend is a declared partial tier; a probe that runs `true` under the real policy before the first command and labels enforcement `full`/`partial` is a pattern worth stealing.
**Outline delta:** discharges the open bwrap/Landlock part of OBS-P4-004 (proposed closure in §Proposed register entries); EXTENDS OL-040.

## 7. Claude Code (docs-only)

**Dossier header.** Closed source (PIN-019, `docs-only`); official documentation only, no bundled code read. P6 F-row on Claude's SDK sandbox (P6 §4) read the same product's SDK option; this section reads the CLI sandboxing page because the CLI's defaults differ. Fetch: `https://code.claude.com/docs/en/sandboxing.md` (the `docs.claude.com/en/docs/claude-code/sandboxing.md` URL redirects there), Retrieved 2026-10-21T19:08:43Z, undated page, saved as `docs/planning/work/S1/pages/claude-code-sandboxing.md`.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| permissions/sandbox | examined (docs-only) | srt-based Bash sandbox, off by default, fail-open by default when it cannot start, auto-allows sandboxed commands, with an unsandboxed-retry escape hatch and admin-required strict mode | F16 | `sandbox.enabled` false; `failIfUnavailable` false (CLI); reads and env inherited; network via empty allow-list proxy | `authority` · steal "auto-allow inside the boundary, prompt outside it" and "admin-required mode ignores repo loosening"; avoid off-by-default and fail-open defaults | 1 |
| other slices | n/a(docs-only product; harness slices owned by P6/H1) | | | | | 0 |

### F16 — Claude Code's CLI sandbox is srt, off by default, and runs commands unsandboxed when it cannot start unless `failIfUnavailable` is set

**Claim:** Claude Code documents an OS-enforced sandbox around Bash/PowerShell/Monitor commands built on `@anthropic-ai/sandbox-runtime`, available on macOS, Linux and WSL2 (native Windows runs commands unsandboxed); it is off by default, writes are limited to the working directory, a per-user temp directory and added directories minus protected configuration paths, reads cover "most of the machine, including credential files such as `~/.ssh`", environment variables are inherited "including any secrets", network goes through a proxy whose allowed domains start empty; when the sandbox cannot start Claude Code by default runs commands without sandboxing unless `sandbox.failIfUnavailable` is `true`; sandboxed commands are auto-approved, while `excludedCommands` and a model-requested `dangerouslyDisableSandbox` retry run outside it unless `allowUnsandboxedCommands` is `false`, which also makes the sandbox "admin-required" so repository settings cannot loosen it.
**Status:** VERIFIED
**Evidence class:** official-docs
**Evidence:** `https://code.claude.com/docs/en/sandboxing.md` (Retrieved 2026-10-21T19:08:43Z): lines 9–13 (scope, platforms, native Windows unsandboxed), 25–36 (off by default; defaults table; built on srt), 40–51 (what runs outside), 98–100 (fail-open default; `failIfUnavailable`), 104–109 (probe: `touch ~/sandbox-probe` fails with `Operation not permitted` on macOS or `Read-only file system` on Linux), 174–176 (auto-allow mode), 208–232 (unsandboxed retry, strict mode, admin-required), 534–541 (protected paths, including `.claude/hooks`, `.mcp.json`, shell rc files and bare-repo files).
**Retrieved:** 2026-10-21T19:08:43Z
**Counter-evidence:** P6 reports that the Agent SDK's `sandbox` option defaults `failIfUnavailable` to true when enabled (P6 §4 F-row on the Claude Agent SDK, citing the SDK type declarations); the CLI page above says the CLI default is the opposite. Both can hold (different surfaces); no contradiction within one surface was found.
**Implication for the spec:** a shipping product built on srt chose off-by-default and fail-open for UX reasons; Heniochos's H2 claim ("enforced, default-on safety with acceptable UX") must therefore show that default-on plus fail-closed is tolerable, which is what the spike's UX notes address (§11).
**Outline delta:** CONTRADICTS nothing in the outline; EXTENDS OL-031 — the market reference point for default-on is negative (both Claude Code and Kilo ship off by default; Codex ships on by default on macOS and Linux).

## 8. Kernel and vendor mechanisms

All pages below were fetched with `curl` and saved (HTML plus extracted text) under `docs/planning/work/S1/pages/`; line numbers refer to the extracted `.txt` files.

### F17 — Landlock is unprivileged self-restriction with per-ABI coverage; its network rules filter TCP/UDP ports, not hosts

**Claim:** Landlock lets any process, unprivileged included, restrict itself and its future children with a stackable LSM ruleset applied via `landlock_restrict_self`; filesystem rights exist since Linux 5.13 (ABI 1), with refer (ABI 2), truncate (ABI 3), TCP bind/connect by port (ABI 4), device ioctl (ABI 5), abstract-Unix-socket and signal scoping (ABI 6), audit logging flags (ABI 7), all-thread enforcement (ABI 8), pathname Unix sockets (ABI 9) and UDP (ABI 10) added later; the kernel documents a best-effort pattern that drops rights the running ABI lacks, and Landlock must be built in (`CONFIG_SECURITY_LANDLOCK=y`) and enabled at boot.
**Status:** VERIFIED
**Evidence class:** official-docs
**Evidence:** `https://docs.kernel.org/userspace-api/landlock.html` (page dated "August 2026"; extracted `landlock.txt` lines 56–110 for scope, unprivileged self-restriction and "Network rules (since ABI v4 for TCP and v10 for UDP)"; lines 2225–2330 for the per-ABI limitations list; lines 2390–2400 for "first introduced in Linux 5.13" and build/boot configuration).
**Retrieved:** 2026-10-21T19:09:27Z
**Counter-evidence:** none on the mechanism; Codex rejects Landlock for filesystem-restricted policies because it "cannot isolate app-server Unix sockets" (F9), which the ABI 9 pathname-socket right postdates; Qwen requires ABI ≥ 3 and cannot enforce `network: closed` with it (F15).
**Implication for the spec:** Landlock can carry a write allow-list and (ABI ≥ 4) a port allow-list, never a domain allow-list, so the egress proxy is needed on Linux whichever filesystem enforcer is used; because the rules are installed by the confined process on itself, a TypeScript parent needs a native pre-exec helper to apply them to a child (F25).
**Outline delta:** EXTENDS OL-040 — Linux enforcement quality varies with kernel ABI; the spec must record the negotiated ABI per run.

### F18 — seccomp filters syscalls by number and register arguments only and "isn't a sandbox"

**Claim:** seccomp-BPF filters evaluate the syscall number and raw arguments, cannot dereference pointers (so cannot match paths or socket addresses), are inherited by children across fork/exec, require `PR_SET_NO_NEW_PRIVS` or `CAP_SYS_ADMIN` in the namespace, and the kernel documentation states that "System call filtering isn't a sandbox … It is meant to be a tool for sandbox developers to use".
**Status:** VERIFIED
**Evidence class:** official-docs
**Evidence:** `https://docs.kernel.org/userspace-api/seccomp_filter.html` (extracted `seccomp_filter.txt` lines 60–145: introduction, TOCTOU and pointer rule, "What it isn't", inheritance and the no_new_privs requirement).
**Retrieved:** 2026-10-21T19:09:27Z
**Counter-evidence:** none; srt, Codex and Kilo each use seccomp only for a narrow deny-list (socket families, `io_uring`, namespace calls, `ptrace`) on top of namespaces (F4, F9, F12).
**Implication for the spec:** the Linux backend composes namespaces (or Landlock) for paths and network reach with a small seccomp deny-list for the bypass syscalls; seccomp is never specified as the filesystem or network boundary.
**Outline delta:** CONFIRMS OL-008.

### F19 — macOS documents `sandbox-exec` and `sandbox_init` as deprecated, yet ships and honours them on macOS 14.4

**Claim:** the macOS 14.4 (23E214) man pages mark `sandbox-exec(1)` "DEPRECATED" (pointing developers to the App Sandbox) and mark `sandbox_init(3)` and its named profiles deprecated, while `/usr/bin/sandbox-exec` is present on the host (binary dated 2024-02-28) and enforces generated SBPL profiles in the spike (§11); srt, Codex and Kilo all depend on it.
**Status:** VERIFIED
**Evidence class:** local-measurement
**Evidence:** `MANPAGER=cat man sandbox-exec | col -b` (34 lines; NAME "execute within a sandbox (DEPRECATED)"; DESCRIPTION "The sandbox-exec command is DEPRECATED. Developers who wish to sandbox an app should instead adopt the App Sandbox feature"; footer "March 9, 2017") and `man 3 sandbox_init` (lines 4 and 16, "DEPRECATED"), saved as `docs/planning/work/S1/pages/sandbox-exec.man.txt` and `sandbox_init.man.txt`; `ls -la /usr/bin/sandbox-exec` (118,944 bytes, root:wheel, Feb 28 2024); `sw_vers` (14.4, 23E214); enforcement measured in `docs/research/S1_artifacts/spike-os-enforcement.md` §6.
**Retrieved:** 2026-10-21T19:10:15Z
**Counter-evidence:** whether Apple's App Sandbox can confine arbitrary unsigned child commands of a CLI was not examined (no Apple App Sandbox page fetched); the deprecation notice has stood since 2017 without removal, which is evidence of tolerance, not of a commitment.
**Implication for the spec:** the macOS backend rests on a deprecated but shipped interface; the spec needs a re-check trigger per macOS major release and a typed refusal if `/usr/bin/sandbox-exec` disappears.
**Outline delta:** EXTENDS OL-040 with a platform-risk caveat; see open question 3.

### F20 — Windows offers AppContainers, restricted tokens and job objects as process-isolation primitives, each a Win32 API

**Claim:** Microsoft documents AppContainer isolation as credential, file/registry and network isolation with capability grants; restricted tokens (from `CreateRestrictedToken`) remove privileges, mark SIDs deny-only and add restricting SIDs so every access passes two access checks, can be created for a child by an ordinary application, and should run on a separate desktop; job objects manage process groups as a unit (limits, terminate-all), with breakaway flags and nesting since Windows 8.
**Status:** VERIFIED
**Evidence class:** official-docs
**Evidence:** `https://learn.microsoft.com/en-us/windows/win32/secauthz/appcontainer-isolation` (extracted lines 33–42); `https://learn.microsoft.com/en-us/windows/win32/secauthz/restricted-tokens` (extracted lines 33–78); `https://learn.microsoft.com/en-us/windows/win32/procthread/job-objects` (extracted lines 35–66).
**Retrieved:** 2026-10-21T19:09:27Z
**Counter-evidence:** none on the primitives; the shipped agent sandboxes show their limits in practice: srt rejected AppContainer-only isolation in favour of a separate account plus WFP and documents token-swap egress residuals (F1, F4); Codex's `unelevated` restricted-token mode has "weaker network isolation" and no denied-read paths, and its preferred `mxc` backend needs Windows 11 24H2/25H2 builds (F10).
**Implication for the spec:** Windows needs a native helper (Win32 token, ACL, job and filtering-platform calls), and the strong variants need either an elevated install or a recent OS container primitive; Windows is a lower tier at C0.
**Outline delta:** EXTENDS OL-040 — Windows default-on enforcement is not achievable without elevation or MXC.

## 9. Enforcement matrix

"Default" is the shipped default of the product or primitive; "—" means the mechanism does not address that column. Cells marked *(not read)* were outside this unit's reads. Evidence column names findings in this note.

| Mechanism (project · OS) | Filesystem read | Filesystem write | Network | Sockets / IPC | Process | Platform requirements | Default | Bypass paths / escape hatches | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| srt · macOS (generated SBPL via `/usr/bin/sandbox-exec`) | allow-all; deny-list with allow carve-outs (allow wins) | allow-list + fixed default paths; mandatory denies (shell rc, `.git/hooks`, `.git/config`, `.mcp.json`, IDE dirs); move/unlink blocking; deny wins | kernel admits only `localhost:<proxy ports>`; proxy decides per host:port | Unix sockets denied unless path allow-listed; fixed mach-lookup list; AF_SYSTEM only | exec/fork allowed; signals and process-info same-sandbox only | macOS; OS-shipped, deprecated `sandbox-exec` | CLI: network deny-all, no writes; library: network **open** if `allowedDomains` absent | `allowUnixSockets` (e.g. `docker.sock`), `allowLocalBinding`, `enableWeakerNetworkIsolation` (`trustd`), `allowAppleEvents` (apps launch unsandboxed), domain fronting, broad allow entries | F1–F5, F22 |
| srt · Linux (bubblewrap + bundled `apply-seccomp` + `socat`) | allow-all; denies as tmpfs / `/dev/null` binds | `--ro-bind / /` + writable binds; mandatory denies as read-only binds; ancestor pins | network namespace removed; proxies reached over bind-mounted Unix sockets via `socat` | seccomp denies `socket(AF_UNIX)`, `socket(AF_VSOCK)`, `io_uring_*`; second filter denies user/mount-namespace creation, `mount`, `pivot_root` | PID namespace + nested PID namespace under the helper; user namespace | Linux; capability-bearing unprivileged user namespaces; bwrap ≥ 0.4 (0.5 for some denies); `socat`; x64/arm64 helper | as above | `allowAllUnixSockets` (seccomp off), `enableWeakerNestedSandbox` (no fresh `/proc`), inherited Unix fds / `SCM_RIGHTS`; missing helper → warning, not refusal | F1–F5, F23 |
| srt · Windows (bundled Rust `srt-win.exe`) | ACL grants; optional profile-read grant except credential stores | write-restricted token + additive ACEs on `allowWrite` roots | WFP `ALE_AUTH_CONNECT` block for the `srt-sandbox` SID except loopback proxy port range | *(not read)* | separate local account; two-hop launch; job object | elevated one-time install (UAC): account, group, machine-wide WFP | as above | anonymous-token and derived-token sockets not fenced; SMB and WSL traffic; system DNS; Schannel clients fail | F1, F4, F6 |
| Codex · macOS (generated SBPL, fixed path) | per permission profile *(read rules not read)* | writable roots per profile (P6 F15) | proxy ports only when proxy/managed network is on; none when configured but unusable; full only if enabled and no proxy | Unix sockets per policy | exec/fork; same-sandbox signals | macOS | `workspace-write` + `on-request`; network off | `danger-full-access`; approval escalation | F8; P6 F15–F16 |
| Codex · Linux (bubblewrap + in-process seccomp) | `--ro-bind / /` (or `:minimal` platform defaults) | writable binds; `.git`, `gitdir:`, `.codex` re-bound read-only; specificity-ordered split policy | `--unshare-net` (or TCP→UDS→TCP proxy bridge); seccomp `Restricted` denies `connect`, `bind`, `send*` and non-AF_UNIX sockets | AF_VSOCK denied; standalone AF_UNIX denied in proxy mode; `io_uring` always denied; `--unshare-ipc` | `ptrace`, `process_vm_*` denied; PID and user namespaces | Linux/WSL2; system or bundled bwrap; x86_64/aarch64; WSL1 refused | as above | inherited-PID-namespace startup option (trusted provisioning only); legacy Landlock refused | F9 |
| Codex · Windows (`mxc` / `elevated` / `unelevated`) | MXC: profile deny paths need `PSE_SUPPORT_FS_DENY`; elevated: ACLs; unelevated: ACLs, no deny-read | ACL boundaries; restricted token (unelevated) | MXC: loopback only; elevated: firewall rules for offline identity; unelevated: environment-level controls (weaker) | *(not read)* | MXC kill-on-close job; sandbox users (elevated) | MXC: Windows 11 24H2/25H2 builds; elevated: admin setup | CLI: **none** unless `windows.sandbox` set; desktop app prefers MXC | unelevated mode's weak network isolation | F10 |
| Kilo · macOS (generated SBPL) | allow-all | allow-list minus deny paths and `.git` names; Kilo config read-only | `allow` / `deny` / proxy-port-only | *(not read)* | — | macOS | sandbox **off**; when on, network deny | one-shot interactive escalation (mutating git); env inherited minus deny-list | F12, F13 |
| Kilo · Linux (bubblewrap; srt's `apply-seccomp` in proxy mode) | allow-all | `--ro-bind / /` + binds; protected read-only binds | `--unshare-net`; proxy via relay worker | srt helper blocks AF_UNIX in proxy mode | `--disable-userns`, `--unshare-pid`, `--new-session` | `/usr/bin/bwrap` or digest-pinned bundled copy; setuid refused | as above | as above | F12, F13 |
| Qwen · Linux, bubblewrap backend | allow-all | workspace + per-command scratch; tmpfs masks inside workspace | `--unshare-net` when `closed` | none (no seccomp) | `--unshare-pid`; no `--new-session` | Linux; bwrap | off unless configured | — | F15 |
| Qwen · Linux, Landlock backend (`qwen-landlock-run`) | allow-all (read/execute on `/`) | workspace + scratch + `/dev/null` | **not enforced** (refuses `closed`) | — | `no_new_privs` | ABI ≥ 3; x64/arm64 | off; `enforcement: partial` | — | F15 |
| Claude Code (srt) · macOS, Linux, WSL2 | "most of the machine", incl. `~/.ssh` | cwd + temp + added dirs; protected config paths | proxy; allowed domains start empty | per srt | — | native Windows unsandboxed | **off**; **fail-open** unless `failIfUnavailable` | `excludedCommands`, `dangerouslyDisableSandbox` retry, `!` commands, file/web tools, hooks and MCP outside | F16 |
| bubblewrap (primitive) | whatever is bound | read-only / read-write binds on an empty tmpfs root | `--unshare-net` (loopback only; no filtering) | caller-supplied seccomp; `--unshare-ipc` | PID ns + reaper; `--new-session`; `--die-with-parent`; `--disable-userns`; always `no_new_privs` | unprivileged user namespaces (setuid builds removed in 0.12.0) | nothing until the caller asks | anything mounted in (D-Bus, `docker.sock`); missing `--new-session` (TIOCSTI) | F14, F23 |
| Landlock (primitive) | handled read rights | handled write rights (refer ABI 2, truncate ABI 3) | TCP ports (ABI 4), UDP (ABI 10); **no host names** | abstract Unix (ABI 6), pathname Unix (ABI 9) | signal scoping (ABI 6) | Linux ≥ 5.13 built with Landlock and enabled; self-applied before exec | n/a | rights the running ABI lacks are unenforced (best-effort) | F17, F23 |
| seccomp-BPF (primitive) | — | — | syscall/argument level only | socket-family filters | syscall deny-list; inherited by children | `no_new_privs` or `CAP_SYS_ADMIN` | n/a | "isn't a sandbox"; cannot read paths or addresses | F18 |
| Seatbelt / `sandbox-exec` (primitive) | SBPL path filters | SBPL path filters | SBPL `remote ip "localhost:N"` filters | mach-lookup, Unix-socket path filters | process-exec / fork / signal filters | macOS; deprecated since 2017 man page, still shipped | n/a | — | F19, F22 |
| AppContainer / restricted token / job object (Windows primitives) | ACL + capabilities | ACL; write-restricted tokens | AppContainer network capabilities | *(not read)* | job objects: group limits and kill | Win32 APIs; separate desktop advised | n/a | token impersonation paths (srt residuals) | F20 |

## 10. Network-policy proxy designs

| Aspect | srt (also Claude Code) | Codex `codex-network-proxy` | Kilo |
|---|---|---|---|
| Kernel hop | macOS: SBPL allows only `localhost:<port>`; Linux: no network namespace, Unix sockets bind-mounted and relayed by `socat`; Windows: WFP permit for loopback proxy range | macOS: SBPL proxy ports; Linux: `--unshare-net` + TCP→UDS→TCP bridge, seccomp allows IP sockets only inside the empty namespace | macOS: SBPL proxy port; Linux: network namespace + Unix relay + srt's seccomp helper |
| Where the proxy runs | in the calling Node process (event loop), or standalone `srt-proxy` | separate Rust component (library or binary) | in the Kilo process |
| Protocols | HTTP(S) proxy + SOCKS5 (arbitrary TCP, SSH via `GIT_SSH_COMMAND`) | HTTP + SOCKS5 (TCP, optional UDP) | HTTP and HTTPS CONNECT only; SSH, raw TCP, UDP, SOCKS blocked |
| Matching | deniedDomains → allowedDomains (wildcards, optional port) → `strictAllowlist` → per-command list → ask callback | deny > allow; scoped wildcards; global `*` rejected; nothing allowed until an allow entry exists | exact `host:port` only; no wildcards, IP literals or private addresses; only global config may add |
| Address checks | canonicalise host; resolve once and refuse loopback, link-local, metadata, host-own and denied ranges; dial the checked address | local/private refused (also via DNS) unless an IP literal is allow-listed | resolve outside the sandbox; any non-public result refuses; dial the validated address |
| TLS | optional termination (`tlsTerminate`) enabling `filterRequest`, header edits and credential substitution | MITM in `limited` mode or with hooks; `limited` = GET/HEAD/OPTIONS | no termination; ClientHello SNI must equal the CONNECT host |
| Authentication of the client | per-session proxy token in proxy URLs | *(not read)* | per-session random Basic token (407 otherwise) |
| Decision hook | ask callback; external decider process over fds (`srt-proxy`, protocol v1) | `NetworkPolicyDecider`, may only lift allow-list misses | none (static config) |
| Credentials | deny or sentinel mask substituted on egress to `injectHosts` | credential broker (P6 F17) | none; inherited env reaches the sandbox |
| Telemetry | violation store; model-facing deny reasons | OTel `codex.network_proxy.policy_decision` (decision, source, reason) | errors to the tool caller |
| Evidence | F3, F5, F7 | F11 | F13 |

### F21 — Three independent products converge on one egress design: the kernel admits only a proxy hop, and a host-side proxy holds the per-destination policy

**Claim:** srt, Codex and Kilo each restrict sandboxed processes at the OS layer to a loopback proxy port (macOS) or to an empty network namespace with a relayed Unix socket (Linux), and put destination policy (name/port matching, resolved-address checks, optional TLS inspection, credential substitution) in a proxy outside the sandbox; they differ in protocol breadth (srt and Codex add SOCKS5; Kilo allows HTTP(S) only), in matching strictness (Kilo exact hosts with SNI check; srt and Codex wildcards) and in whether a policy hook can widen access (srt ask callback and external decider; Codex decider for misses only; Kilo none).
**Status:** VERIFIED
**Evidence class:** derivation
**Evidence:** comparison of F3 (srt code), F11 (Codex in-repo docs), F13 (Kilo code and docs), F7 (srt decider docs); the spike confirms the two-layer behaviour for srt: a direct `curl --noproxy "*"` to an allow-listed host is refused by the kernel while the proxied request succeeds (`docs/research/S1_artifacts/spike-os-enforcement.md` §6.1 row `srt-allow`, §6.3).
**Retrieved:** 2026-10-21T19:38:49Z
**Counter-evidence:** a domain allow-list is a route, not a content control: srt and Kilo both document that an allowed service can receive arbitrary data (`anthropics/sandbox-runtime@c40cf14a65d0:README.md#L1265-L1273`; `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-docs/pages/getting-started/settings/sandboxing.md#L156-L158`); system resolvers can leak DNS (srt Windows residual, F4).
**Implication for the spec:** `egress` is a standalone part with a kernel-facing contract (one loopback port or one Unix socket) and a policy-facing contract (per-request decision delegated to `authority`); exact-host + SNI matching should be the default, wildcards an explicit grant, and every decision a ledger event carrying decision, source and reason.
**Outline delta:** EXTENDS OL-008 and A3's `egress` part (C1 hypothesis) — a minimal egress proxy is needed at C0 for default-on network denial with any allow-list at all.

## 11. Spike results

Measurement sheet: `docs/research/S1_artifacts/spike-os-enforcement.md` (how to reproduce: `spikes/S1-os-enforcement/`). Host macOS 14.4 arm64 (M3 Pro), Node v25.2.1; Linux leg in `node:24-bookworm-slim` containers on Docker 29.1.3 (`6.12.54-linuxkit`), as an unprivileged user.

### F22 — On macOS a Node process can drive Seatbelt (directly or through srt) to deny writes outside the workspace and network egress, for about 9–10 ms of added start-up

**Claim:** under a hand-written deny-default SBPL profile and under srt 0.0.79, a write to a sibling of the workspace fails with `Operation not permitted` and no file appears, egress fails (`Could not resolve host` for direct sockets; `CONNECT tunnel failed, response 403` through srt's proxy for a host not on the list), workspace writes and allow-listed egress succeed, and a direct connection that bypasses srt's proxy is refused even for an allow-listed host; median start-up of `true` rises from 2.1–2.3 ms (`sh`) to 10.8–12.1 ms under Seatbelt (+8.7/+9.8 ms) and from 1.4–1.9 ms (`bash`) to 11.2–12.4 ms under srt (+9.7/+10.4 ms), plus 2.2–2.5 ms for srt to build the wrapped command (two batches, N = 20 each, 3 warm-ups discarded per condition).
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** `docs/research/S1_artifacts/spike-os-enforcement.md` §6.1 (outcomes), §6.4 (per-repetition timings), §7 (summary statistics and derived overhead).
**Retrieved:** 2026-10-21T19:25:13Z
**Counter-evidence:** a trivial command only; batch 1 shows host-noise tails (max 25.7 ms under srt); not exercised: reads, Unix sockets, long-running or heavy workloads; one host and OS version.
**Implication for the spec:** on macOS, default-on OS enforcement costs roughly 10 ms per spawned command, which is negligible against model-call latency; the acceptance test for the local backend should be exactly these four probes plus the bypass probe.
**Outline delta:** CONFIRMS OL-031 (H2) and OL-040 for macOS at `live-executed` (local); the brief's acceptance (denied write outside the workspace, denied egress) is met on macOS by two mechanisms.

### F23 — In a Linux container, bubblewrap and srt enforce the same denials only when the container permits unprivileged user namespaces; strict mode also needs an unmasked `/proc`; Landlock was unavailable

**Claim:** under Docker's default seccomp profile no sandbox starts (`bwrap: No permissions to create new namespace…`; srt fails the same way after a clean `checkDependencies()`); with `seccomp=unconfined` user namespaces work but a fresh procfs mount is refused (`Can't mount proc on /newroot/proc: Operation not permitted`), so only the no-procfs variants (bubblewrap with `--bind /proc /proc`, srt with `enableWeakerNestedSandbox`) run, and they deny the outside write (`Read-only file system`) and egress (DNS failure direct; 403 through srt's proxy); with `seccomp=unconfined` and `systempaths=unconfined` strict bubblewrap and strict srt also enforce, and srt's allow-listed egress succeeds while direct egress is refused; Landlock syscalls return `ENOSYS` in every profile on this kernel; Linux start-up overhead under a working sandbox was not measured because the run did not complete.
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** `docs/research/S1_artifacts/spike-os-enforcement.md` §6.2 (measurement run, `docker-default` and `seccomp-unconfined`), §6.3 (smoke 2, `seccomp-systempaths-unconfined` and `srt-weak-allow`), §6.5 and §7 (Linux baselines; sandboxed timings `not measured`), §10 (Docker daemon lost mid-run; Landlock `ENOSYS`).
**Retrieved:** 2026-10-21T19:35:01Z
**Counter-evidence:** a Linux workstation is not a Docker container: srt and Codex document host-level blockers of a different kind (Ubuntu 24.04+ AppArmor userns restriction, F14 counter-evidence); the strict-mode outcomes rest on a single smoke run; no native Linux host was available.
**Implication for the spec:** the Linux backend must probe its prerequisites (user namespace creation, procfs mount, seccomp, Landlock ABI) at start-up, refuse with a typed reason that names the real cause (bubblewrap's message blames the kernel when Docker's seccomp profile is the cause), and offer only explicitly-labelled weaker modes; running Heniochos inside containers (CI, remote runners) needs either a relaxed container profile or a different backend (S2).
**Outline delta:** EXTENDS OL-040 — Linux default-on isolation is environment-dependent; CORRECTS any assumption that the Linux leg "just works" in containers.

### F24 — An in-process egress proxy makes the orchestrator's event loop part of the sandbox's network path

**Claim:** srt's HTTP/SOCKS proxies run on the event loop of the Node process that calls `SandboxManager`; when the spike first used `spawnSync`, every proxied request (allow-listed or not) timed out (`curl: (28) Connection timed out after 8006 milliseconds`), and switching to asynchronous `spawn` restored the expected 403/200 outcomes.
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** `docs/research/S1_artifacts/spike-os-enforcement.md` §10 ("Event-loop observation"); WIP heartbeat at 2026-10-21T19:15:33Z in `docs/planning/work/S1/progress.md`.
**Retrieved:** 2026-10-21T19:15:33Z
**Counter-evidence:** srt also ships a standalone `srt-proxy` with an external decider (F7), which removes this coupling; Codex's proxy is a separate Rust component (F11).
**Implication for the spec:** the `egress` proxy should run outside the orchestrator's event loop (worker thread, child process or native sidecar) so that a blocking call, a long synchronous computation or a crash in the harness cannot stall or silently open the sandbox's network path; this is a TS-first design obligation, not a reason for native code.
**Outline delta:** EXTENDS OL-031 (UX) with a liveness requirement.

## 12. TS-first verdict (Q-3, thesis T9)

### F25 — A Node/TypeScript process cannot itself apply kernel restrictions to a child: it can only exec a native enforcer

**Claim:** Node's `child_process.spawn` options are `cwd`, `env` (default `process.env`), `argv0`, `stdio`, `detached`, `uid`, `gid`, `serialization`, `shell`, `windowsVerbatimArguments`, `windowsHide`, `signal`, `timeout` and `killSignal`, with no hook that runs code in the child between fork and exec and no option for namespaces, seccomp, Landlock, Seatbelt profiles, restricted tokens or job objects; since Landlock and seccomp are applied by the confined process to itself (F17, F18) and Windows isolation is Win32 token/ACL/job/WFP calls (F20), a TypeScript orchestrator must exec an OS-shipped or bundled native program (or load a native addon) to enforce.
**Status:** VERIFIED
**Evidence class:** derivation
**Evidence:** `https://nodejs.org/api/child_process.md` (Retrieved 2026-10-21T19:38:59Z; saved as `docs/planning/work/S1/pages/node-child_process.md`, lines 646 and 695–725: the `spawn` options list) combined with F17, F18 and F20; every audited TS product does exactly this: srt execs `sandbox-exec`, `bwrap`, `socat`, `apply-seccomp` and `srt-win.exe` (F6), Kilo execs `sandbox-exec`, `bwrap` and srt's `apply-seccomp` (F12), Qwen execs `bwrap` or its C Landlock runner (F15).
**Retrieved:** 2026-10-21T19:38:59Z
**Counter-evidence:** Node's own permission model (`--permission`) restricts only the Node process and is not an OS boundary for arbitrary child commands (not fetched in this unit; recorded as a derivation gap, not relied on); a native N-API addon could call the syscalls in-process, which is still native code.
**Implication for the spec:** the question is not "native helper or not" but "which native pieces, shipped how": OS-shipped (macOS `sandbox-exec`), distribution-shipped (`bwrap`, `socat`), or Heniochos-bundled and digest-pinned (seccomp/Landlock helper, Windows helper).
**Outline delta:** EXTENDS OL-124 (integrate native sandbox helpers where TypeScript cannot enforce) with the reason.

### F26 — Verdict: srt-like TypeScript orchestration gives default-on enforcement on macOS with no Heniochos-shipped native code, needs integrated native helpers on Linux, and needs a native helper plus elevation or a recent OS primitive on Windows

**Claim:** per OS: **macOS** — supported without a Heniochos-shipped native helper: TypeScript generates SBPL and execs the OS-shipped `/usr/bin/sandbox-exec`, measured to deny writes and egress at about 10 ms per spawn (F1, F8, F12, F22), with a deprecation risk (F19); **Linux** — a native helper is required: enforcement rests on `bwrap` (distribution or digest-pinned bundled binary) plus a small native seccomp (and optionally Landlock) loader, because Node cannot install filters in a child (F25); TypeScript owns policy compilation, argv construction, the egress proxy and the decision point; default-on depends on host prerequisites outside Heniochos's control and must fail closed when they are missing (F9, F12, F14, F15, F23); **Windows** — a native helper is required (Rust in both srt and Codex) and strong isolation needs either an elevated, account-provisioning install (srt; Codex `elevated`) or MXC on Windows 11 24H2/25H2 builds (Codex), so default-on is not achievable for every Windows user at C0 (F6, F10, F20); not measured in the spike.
**Status:** PARTIALLY VERIFIED
**Evidence class:** derivation
**Evidence:** F1, F6, F8–F10, F12, F14, F15, F19, F20, F22, F23, F25 (code, docs and spike rows cited there).
**Retrieved:** 2026-10-21T19:38:59Z
**Counter-evidence:** Linux overhead under a working sandbox and the whole Windows leg are unmeasured; Landlock was not exercised; the macOS verdict rests on an interface Apple calls deprecated.
**Implication for the spec:** Q-3's TS-first posture holds for the orchestration layer of `sandbox`, `egress` and `authority` and for macOS enforcement; it is revised for Linux and Windows enforcement to "TS orchestration over integrated native helpers", which is what OL-124 already anticipates. Thesis T9 is **weakened** (not refuted): TS-first is viable for the systems layer's control plane, not for its enforcement plane on Linux and Windows.
**Outline delta:** CORRECTS OL-083 / OL-121 — Q-3 confirmed with a revision (native helpers per OS); T9 marked weakened; CONFIRMS OL-124.

| OS | Native helper required? | Enforcer(s) | Who ships it | Default-on feasible at C0? | Evidence |
|---|---|---|---|---|---|
| macOS | No Heniochos-shipped helper | `/usr/bin/sandbox-exec` + generated SBPL; egress proxy | Apple (deprecated interface) | Yes (measured) | F19, F22 |
| Linux | Yes | `bwrap` + small seccomp loader (+ Landlock runner where ABI allows); egress proxy over a Unix socket | distribution package, or bundled with digest pin; Heniochos-built helper | Yes on hosts with unprivileged user namespaces; fail closed elsewhere (containers, restricted distributions) | F9, F12, F15, F23, F25 |
| Windows | Yes | token/ACL/job/WFP helper (srt-style) or MXC (Codex-style) | Heniochos-built or integrated third-party helper | No for all users: elevation or Windows 11 24H2+ MXC needed; lower tier | F6, F10, F20 |

## 13. Steal / avoid / integrate, mapped to A3 parts

| A3 part | Steal | Avoid | Integrate | Source findings |
|---|---|---|---|---|
| `sandbox` (Compute, C0 local) | Per-OS enforcer behind one policy shape (deny wins for writes, allow wins for reads); fixed-path `sandbox-exec`; Linux composition of bubblewrap view + network namespace + small default-allow seccomp deny-list that always includes `io_uring` and `AF_VSOCK` (and user-namespace creation); mandatory write denies on agent-config and VCS-hook paths; start-up capability probe that runs a no-op under the real policy and labels enforcement `full`/`partial`; fail-closed refusal with a typed reason | Off-by-default (Claude Code, Kilo); fail-open when dependencies are missing (Claude Code CLI); "no rule configured ⇒ command returned unwrapped" (srt Linux); reads unconfined by default without saying so; bwrap argv without `--new-session`; a missing seccomp helper degrading to a warning | srt as the first macOS/Linux backend candidate (Apache-2.0, TS, already reused by Kilo and Claude Code), or its native pieces (`apply-seccomp`) under Heniochos's own policy compiler; `bwrap` as an external executable (LGPL; no code copied) | F1, F2, F4, F6, F9, F12, F14–F16, F22, F23 |
| `egress` (Compute) | Kernel admits only the proxy hop; exact `host:port` + SNI match as the default; resolved-address re-check before dialling; sentinel credential masking substituted at the proxy for named hosts; deny-reason strings the model can read | Proxy on the orchestrator's event loop; wildcard allow-lists as the default; treating an allow-list as data-loss prevention | srt's standalone `srt-proxy` with an external decider (fd-passed, protocol v1) as an out-of-process egress component | F3, F5, F7, F11, F13, F21, F24 |
| `authority` (Authority) | One decision point consulted by the proxy per destination (srt decider; Codex decider may lift only allow-list misses, explicit denies win); "repository config may tighten, never widen"; escalation outside the sandbox needs an explicit interactive approval that auto-approve cannot give; admin-required mode that ignores repo loosening; auto-allow inside the boundary, prompt outside it | Model-requested unsandboxed retries enabled by default (`dangerouslyDisableSandbox`) | Hosted participants (Codex, Claude Code) keep their own sandboxes, recorded as delegated (P6) | F7, F11, F13, F16 |
| `trust` (Authority) | Digest-pinned bundled helper binaries; refuse setuid/setgid helpers; resolve system binaries by absolute path only | Installing the enforcer inside a writable workspace (srt documents the rewrite risk) | Provenance rows for every bundled native helper | F4, F12 |
| `trace` / `ledger` (Measurement, Run) | One event per egress decision with decision, source and reason (Codex OTel event); per-command attribution tag for violations (srt log tag) | — | — | F4, F11 |
| `budget` | — | — | Sandbox start-up cost (~10 ms per spawn on macOS) is small enough not to need budgeting | F22 |

## 14. Discovered projects (OL-013)

Time spent: about 5 minutes (HEAD and repository metadata only). Self-descriptions are `vendor-claim` (GitHub repository description via `https://api.github.com/repos/<owner>/<repo>`, Retrieved 2026-10-21T19:41:32Z; HEAD via `git ls-remote https://github.com/<owner>/<repo> HEAD` at the same stamp).

| Repo @ HEAD | Reported licence | Role (vendor-claim) | Suggested owner |
|---|---|---|---|
| `Zouuup/landrun@ec104f6edc1e` | MIT | "Run any Linux process in a secure, unprivileged sandbox using Landlock" — a Landlock-only CLI, candidate reference for a Landlock runner | S1 follow-up / P12 |
| `google/nsjail@4ff54a6e0d5b` | Apache-2.0 | "process isolation tool that utilizes Linux namespaces, cgroups, rlimits and seccomp-bpf syscall filters" — alternative Linux enforcer with resource limits | P12 (S2 if remote runners) |
| `google/minijail@8787d1a4fdd7` | BSD-3-Clause | "sandboxing and containment tool used in ChromeOS and Android" — alternative Linux enforcer and library | P12 |
| `netblue30/firejail@485875883c75` | GPL-2.0 | "Linux namespaces and seccomp-bpf sandbox" — setuid desktop sandbox; the bubblewrap README contrasts the two designs | P12 (licence boundary: GPL) |
| `flatpak/xdg-dbus-proxy@72b40c8f6d9d` | LGPL-2.1 | (no description) — named by the bubblewrap README as the filter for D-Bus sockets bound into a sandbox | S1 follow-up (IPC filtering) |
| `containers/crun@76b24f4ebc61` | GPL-2.0 | "A fast and lightweight fully featured OCI runtime and C library for running containers" — container-runtime alternative for Linux runners | S2 |
| Microsoft MXC (`BaseContainerRunner`) | not probed (no public repo located) | Windows process-container primitive targeted by Codex (F10) | S1 follow-up / Windows tier |

## Question coverage

| # | Unit question (abridged) | Answered in | Status: answered / partial / not answered |
|---|---|---|---|
| 1 | How do srt, the Codex sandbox (Seatbelt / Landlock+seccomp / Windows MXC), Kilo's `/sandbox`, bubblewrap and Landlock work, and what does each enforce (filesystem, network, sockets, process)? | §2–§6, §8, §9 (F1–F15, F17, F18) | answered. Codex's Linux path is bubblewrap + seccomp with Landlock rejected (F9); Windows internals of srt and Codex read at the token/firewall/MXC level only (F1, F10) |
| 2 | macOS (`sandbox-exec` status), Linux and Windows constraints; network-policy proxy designs | §8 (F17–F20), §10 (F21), F14, F23 | answered (macOS deprecation measured locally; Linux container constraints measured; Windows from docs and code only) |
| 3 | Can a TS-first stack provide default-on enforcement via srt-like orchestration, or is a native helper required (Q-3)? | §12 (F25, F26) | answered per OS: macOS no Heniochos-shipped helper; Linux and Windows native helpers required. PARTIALLY VERIFIED because Linux overhead and the Windows leg are unmeasured |
| 4 | Enforcement overhead and UX in a local spike | §11 (F22–F24); sheet | partial: macOS overhead and UX measured (N = 20 × 2 batches); Linux enforcement measured, Linux sandboxed overhead not measured (Docker daemon lost mid-run); Windows not measured |
| — | Carried obligations: OBS-P4-004 (Qwen bwrap/Landlock argv) | §6 (F15) | answered; proposed for closure |
| — | P6 open question 4 (Codex Windows default) and 5 (Codex Rust components as dependencies or references) | F10; §13 | answered: off in the CLI unless configured, MXC preferred by the desktop app; Codex's Rust components are reference designs for S1, with any integration decision left to S2/S4 |

## What I did not examine

- **srt decider protocol v1 schema** (`docs/srt-proxy.md` L41–L329). Disposition: observation obligation OBS-S1-004 (owner S4).
- **srt proxy and TLS code** (`http-proxy.ts`, `socks-proxy.ts`, `request-filter.ts`, `tls-terminate-proxy.ts`, credential substitution files); the filter order was read in `sandbox-manager.ts` and the rest from the README. Disposition: deferred to S4.
- **srt Windows helper source** (`vendor/srt-win-src/`, Rust) and `windows-sandbox-utils.ts` beyond its header. Disposition: observation obligation OBS-S1-002 (Windows tier).
- **srt macOS read-rule generation, Linux violation monitor, test suite.** Disposition: out of scope (static reading of the write/network/socket paths answers the unit questions).
- **Codex**: macOS read-side SBPL (`seatbelt_read_only_platform_defaults.sbpl`), `windows-sandbox-rs` ACL/elevated-setup/desktop code, `cli/src/sandbox_setup.rs` (whether CLI onboarding forces a Windows mode), `network-proxy` policy code, `mxc-sandbox/src/native.rs`. Disposition: CLI onboarding deferred to H1; proxy code to S4; Windows internals to OBS-S1-002.
- **Kilo**: `kilo-sandbox-network-relay.ts`, the mutation worker and the escalation code in `policy.ts` (docs and P4 used instead). Disposition: deferred to S7 (approval UX) and S3.
- **Qwen**: anything beyond the OBS-P4-004 argv question (relay internals, stdin bridge, file worker). Disposition: out of scope (owned by P4/P4r1).
- **Claude Code**: the settings reference, the "hosts outside your allowed domains" behaviour and the sandbox-environments page. Disposition: deferred to H1 and S7.
- **Landlock in practice**: not exercised (Docker Desktop kernel returns `ENOSYS`). Disposition: observation obligation OBS-S1-001.
- **Linux sandboxed start-up overhead** and strict-mode re-run at N ≥ 5. Disposition: observation obligation OBS-S1-001.
- **Windows leg** (srt-win, Codex MXC/elevated) and Microsoft MXC documentation. Disposition: observation obligation OBS-S1-002.
- **Apple App Sandbox** as a successor to `sandbox-exec` for CLI children. Disposition: observation obligation OBS-S1-003.
- **Node's `--permission` model** (not fetched). Disposition: deferred to L1 (TS runtime and toolchain spike).
- **Spike scope**: denied reads, Unix-socket blocking, violation monitoring, TLS termination and credential masking, real workloads. Disposition: credential paths deferred to S4; the rest to OBS-S1-001's re-run.
- **Discovered projects** (§14): metadata only. Disposition: deferred to P12.

## Open questions

1. **Default-on posture (operator; proposed §Q row, id to be assigned).** Should the C0 local sandbox be on by default for every agent-spawned command and fail closed when it cannot enforce (S1 shows this is feasible on macOS and on Linux hosts with unprivileged user namespaces, at about 10 ms per spawn on macOS), unlike Claude Code and Kilo, which ship it off (and Claude Code fail-open)? Options as proposed: (a) on + fail-closed, with named, recorded weaker modes; (b) on + fail-open with a visible warning; (c) off by default. Blocks REQ-SEC-100 and REQ-SEC-101.
2. **Windows tier at C0 (operator; proposed §Q row).** Accept Windows as a declared lower tier at C0 (restricted execution refused unless a native helper is installed or MXC is available), with Windows enforcement at C1? Options: (a) yes; (b) require a Windows backend at C0 (needs a Windows host and an elevated-install or MXC design); (c) drop Windows from local sandboxing. Blocks REQ-SEC-111.
3. **Deprecated macOS interface (operator; proposed §Q row).** Accept a C0 dependency on Apple's deprecated `/usr/bin/sandbox-exec` (as srt, Codex and Kilo do), with a re-check trigger at each macOS major release (OBS-S1-003)? Options: (a) accept with trigger; (b) require an alternative before C0. Blocks REQ-SEC-102.
4. **Hosts for the unmeasured legs (operator; proposed §Q row).** Provide or approve a native Linux host with a Landlock-enabled kernel and a Windows 11 24H2+ machine (local, $0) for OBS-S1-001/-002, or leave them as observation obligations to be read out later? Non-blocking for the spec draft; blocks `live-executed` acceptance of REQ-SEC-103 and REQ-SEC-111.
5. **Integrate srt or build over the primitives?** Adopt `@anthropic-ai/sandbox-runtime` as the first local backend dependency (Apache-2.0, TS, reused by Kilo and Claude Code), or build Heniochos's own policy compiler over `sandbox-exec`/`bwrap` and integrate only srt's native seccomp helper? Resolver: S3/S4 design and synthesis (not an operator decision now).
6. **Running Heniochos inside containers** (CI, remote runners): relaxed container profile (`seccomp=unconfined`, `systempaths=unconfined`), weaker no-procfs mode, or a different backend? Resolver: S2.

## Spec requirements emitted

- REQ-SEC-100 — The local `sandbox` backend applies to every agent-spawned command by default on macOS and Linux, and an absent policy field means deny (no network, writes only to the workspace and a per-run temp directory); "no rule configured" never yields an unwrapped command · live-executed · C0 · F2, F16, F22
- REQ-SEC-101 — When configured enforcement cannot be established (missing helper, no user namespaces, no procfs mount, unsupported OS), the backend refuses the command with a typed reason naming the failed prerequisite; weaker modes exist only as named capabilities granted by `authority` and recorded on the run · live-executed · C0 · F4, F10, F12, F15, F16, F23
- REQ-SEC-102 — The macOS backend runs commands under `/usr/bin/sandbox-exec` (fixed path) with a generated deny-default profile whose outbound network rule admits only the egress proxy port and whose Unix-socket rules admit only granted paths · live-executed · C0 · F1, F8, F19, F22
- REQ-SEC-103 — The Linux backend builds a bubblewrap view (read-only root, writable workspace binds, protected paths re-bound read-only) in new user, PID, IPC and network namespaces with `--new-session` and `--die-with-parent`, plus a default-allow seccomp deny-list covering `io_uring`, `AF_VSOCK` and user/mount-namespace creation; Landlock, where present, is an additional layer whose ABI is recorded · fixture-verified · C0 · F9, F12, F14, F17, F18, F23
- REQ-SEC-104 — Inside writable roots the sandbox denies writes to harness configuration, agent instruction/hook/MCP configuration, shell start-up files and VCS hooks/config, so a sandboxed command cannot widen authority for a later session · live-executed · C0 · F2, F12, F16
- REQ-SEC-105 — Network egress from the sandbox reaches only one host-side proxy, which decides each destination deny-over-allow with exact `host:port` (and SNI for TLS) matching by default, re-checks resolved addresses against loopback, link-local, metadata and configured private ranges, and records every decision (decision, source, reason) as a ledger event · live-executed · C0 · F3, F11, F13, F21, F22
- REQ-SEC-106 — The egress proxy runs outside the orchestrator's event loop (worker, child process or sidecar), and if it is unavailable the sandbox has no network rather than direct network · fixture-verified · C0 · F8, F24
- REQ-SEC-107 — Destination grants, writable-path grants and weakening knobs are accepted only from user or operator scopes; repository-controlled configuration may tighten policy but never widen it · fixture-verified · C0 · F13, F16
- REQ-SEC-108 — Sandboxed commands receive an explicit environment allow-list rather than the parent environment; declared credentials are denied (C0) or masked with per-session sentinels that the egress proxy substitutes only for named hosts (C1) · live-executed · C0 (deny) / C1 (mask) · F5, F12, F16, F25
- REQ-SEC-109 — Every bundled native helper (seccomp/Landlock loader, Windows helper, bundled bubblewrap) is digest-pinned, resolved by absolute path, refused if setuid/setgid, and installed outside any writable root · fixture-verified · C0 · F4, F6, F12
- REQ-SEC-110 — At start-up the backend runs a capability probe (a no-op under the real policy) and records the enforcement level (`full` / `partial` / `none`) and platform facts (OS version, kernel, Landlock ABI, bubblewrap version) on the run · live-executed · C0 · F15, F17, F23
- REQ-SEC-111 — Windows is a declared lower tier: without an installed native helper (account/WFP install) or MXC on a supported build, restricted execution is refused with a typed reason; Windows enforcement is a C1 deliverable · engineered · C1 · F6, F10, F20, F26
- REQ-SEC-112 — Running a command outside the sandbox requires an explicit one-shot approval through the `authority` decision point that auto-approval rules cannot grant, and the run records it · fixture-verified · C0 · F13, F16
- REQ-SEC-113 — The local backend's acceptance suite runs the five S1 probes (write inside, write outside, proxied egress denied, proxied egress allowed, direct egress bypass denied) on every supported OS and reports per-spawn start-up overhead against the S1 macOS reference (about 10 ms median) · live-executed · C0 · F22, F23

## Proposed register entries

Repository pins used here are existing A2 manifest rows (PIN-058, PIN-017, PIN-008, PIN-059, PIN-009, PIN-019); no superseding pin rows are proposed.

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-S1-001,https://learn.chatgpt.com/docs/sandboxing.md,Codex docs: Sandbox,OpenAI,2026-10-21T19:02:16Z,undated page (copy: docs/planning/work/S1/pages/codex-sandboxing.md),official-docs,"Markdown export of the docs page; product docs, not code"
SRC-S1-002,https://learn.chatgpt.com/docs/windows/windows-sandbox.md,Codex docs: Windows sandbox,OpenAI,2026-10-21T19:02:25Z,undated page (copy: docs/planning/work/S1/pages/codex-windows-sandbox.md),official-docs,"MXC build numbers and desktop-app defaults are vendor statements"
SRC-S1-003,https://kilo.ai/cli,Kilo CLI product page,Kilo Code,2026-10-21T19:04:47Z,undated page (copy: docs/planning/work/S1/pages/kilo-cli.txt),vendor-claim,"Marketing page; used only for the /sandbox description"
SRC-S1-004,https://code.claude.com/docs/en/sandboxing.md,Claude Code docs: Configure the sandboxed Bash tool,Anthropic,2026-10-21T19:08:43Z,undated page (copy: docs/planning/work/S1/pages/claude-code-sandboxing.md),official-docs,"docs-only product (PIN-019); docs.claude.com URL redirects here"
SRC-S1-005,https://docs.kernel.org/userspace-api/landlock.html,Landlock: unprivileged access control,Linux kernel documentation,2026-10-21T19:09:27Z,"page dated August 2026",official-docs,"Latest-kernel docs; ABI-to-kernel-version mapping beyond 5.13 not recorded"
SRC-S1-006,https://docs.kernel.org/userspace-api/seccomp_filter.html,Seccomp BPF (SECure COMPuting with filters),Linux kernel documentation,2026-10-21T19:09:27Z,undated (latest docs),official-docs,
SRC-S1-007,https://learn.microsoft.com/en-us/windows/win32/secauthz/appcontainer-isolation,AppContainer isolation,Microsoft,2026-10-21T19:09:27Z,undated page,official-docs,"Overview page only"
SRC-S1-008,https://learn.microsoft.com/en-us/windows/win32/secauthz/restricted-tokens,Restricted Tokens,Microsoft,2026-10-21T19:09:27Z,undated page,official-docs,
SRC-S1-009,https://learn.microsoft.com/en-us/windows/win32/procthread/job-objects,Job Objects,Microsoft,2026-10-21T19:09:27Z,undated page,official-docs,
SRC-S1-010,man sandbox-exec(1) and man 3 sandbox_init on macOS 14.4 (23E214),sandbox-exec and sandbox_init man pages,Apple (local system),2026-10-21T19:10:15Z,"man page footer March 9, 2017; /usr/bin/sandbox-exec 118944 bytes dated 2024-02-28",local-measurement,"Copies: docs/planning/work/S1/pages/sandbox-exec.man.txt and sandbox_init.man.txt"
SRC-S1-011,https://nodejs.org/api/child_process.md,Node.js docs: Child process,OpenJS Foundation,2026-10-21T19:38:59Z,latest docs (copy: docs/planning/work/S1/pages/node-child_process.md),official-docs,"Used for the spawn options list (absence of a pre-exec hook)"
SRC-S1-012,npm:@anthropic-ai/sandbox-runtime@0.0.79,Anthropic Sandbox Runtime package artifact (spike dependency),Anthropic (npm),2026-10-21T19:13:01Z,@anthropic-ai/sandbox-runtime@0.0.79 shasum 89b8735f51ad38791cb1a2913b616745dc5c04dc,measured-spike,"Published 2026-10-07; older than the audit pin v0.0.81 (PIN-058); run, not read"
SRC-S1-013,npm:@pondwader/socks5-server@1.0.10,SOCKS5 server package (transitive spike dependency),npm,2026-10-21T19:13:01Z,@pondwader/socks5-server@1.0.10 shasum 79097a2615105951d0716c05fd6d8e322ceff318,measured-spike,"Transitive; not read"
SRC-S1-014,npm:commander@12.1.0,commander package (transitive spike dependency),npm,2026-10-21T19:13:01Z,commander@12.1.0 shasum 01423b36f501259fdaac4d0e4d60c96c991585d3,measured-spike,"Transitive; not read"
SRC-S1-015,npm:node-forge@1.4.0,node-forge package (transitive spike dependency),npm,2026-10-21T19:13:01Z,node-forge@1.4.0 shasum 1c7b7d8bdc2d078739f58287d589d903a11b2fc2,measured-spike,"Transitive; not read"
SRC-S1-016,npm:zod@3.25.76,zod package (transitive spike dependency),npm,2026-10-21T19:13:01Z,zod@3.25.76 shasum 26841c3f6fd22a6a2760e7ccb719179768471e34,measured-spike,"Transitive; not read"
SRC-S1-017,docker image node:24-bookworm-slim,Node 24 Debian bookworm slim container image (Linux spike leg),Docker Official Images,2026-10-21T19:25:29Z,image id sha256:a5f4366e834695d5f363b920c104953a535d3a9864d1bdf74566a0ebe01daee5 (arm64; created 2026-10-14),measured-spike,"Already present locally; packages installed in-container by apt at run time (versions in the sheet)"
SRC-S1-018,docs/research/S1_artifacts/spike-os-enforcement.md,S1 spike measurement sheet (os-enforcement),Heniochos S1,2026-10-21T19:36:47Z,spikes/S1-os-enforcement uncommitted WIP (run.mjs sha256 7298f43d09bb2beff376ba61740d39ce8639d33ffcd255d23175404a0e42985b),measured-spike,"macOS host only plus Linux container; Linux sandboxed timings and Windows not measured"
SRC-S1-019,https://api.github.com/repos/<owner>/<repo> and git ls-remote HEAD for six discovered repositories,Forge metadata for discovered projects (§14),GitHub,2026-10-21T19:41:32Z,"HEADs: Zouuup/landrun@ec104f6edc1e, google/nsjail@4ff54a6e0d5b, google/minijail@8787d1a4fdd7, netblue30/firejail@485875883c75, flatpak/xdg-dbus-proxy@72b40c8f6d9d, containers/crun@76b24f4ebc61",official-docs,"Metadata only; descriptions are vendor-claim; not pinned in the A2 manifest"
```

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-S1-001,S1,major,"srt library leaves network unrestricted when network.allowedDomains is absent and returns the command unwrapped when no rule is configured; only its CLI sample config is deny-all",open,"Default-on must be the value of an absent field, not of a present one (F2)",S3; S4 (REQ-SEC-100; REQ-SEC-101),docs/research/S1_local_sandbox.md#F2
FND-S1-002,S1,major,"TS-first verdict: srt-like TypeScript orchestration enforces default-on on macOS with no Heniochos-shipped native code; Linux needs bwrap plus a small native seccomp/Landlock loader; Windows needs a native helper plus elevation or MXC. Q-3 confirmed with revision; T9 weakened",open,"Node cannot apply kernel restrictions to a child; every audited TS product execs native enforcers (F6; F25; F26)",OUTLINE_TRACE OL-083; OL-121; OL-124; O1 ADR on language posture (REQ-SEC-103; REQ-SEC-109; REQ-SEC-111),docs/research/S1_local_sandbox.md#F26
FND-S1-003,S1,minor,"Codex Windows sandbox is off in the CLI at the pin unless windows.sandbox is configured; MXC preferred by the desktop app (answers P6 open question 4)",open,"Feature flags removed/default-off; prepare_windows_sandbox_config yields SandboxType::None (F10)",H1; S1 Windows tier (REQ-SEC-111),docs/research/S1_local_sandbox.md#F10
FND-S1-004,S1,minor,"Codex's Linux filesystem sandbox is bubblewrap; Landlock is a legacy path rejected for filesystem-restricted policies (corrects the brief's 'Landlock + seccomp' framing)",open,"linux-sandbox README and seccomp.rs at the pin (F9)",S1 note only; O1 wording,docs/research/S1_local_sandbox.md#F9
FND-S1-005,S1,minor,"OBS-P4-004 readout: Qwen workspace-write reach = workspace + per-command scratch dir (+ /dev/null under Landlock); bwrap full, Landlock partial (no network, no masks); no --new-session in the bwrap argv",open,"Discharges the open part of OBS-P4-004 (F15)",observation-obligations OBS-P4-004 (close),docs/research/S1_local_sandbox.md#F15
FND-S1-006,S1,major,"Claude Code's CLI sandbox (srt) is off by default and fail-open when it cannot start unless failIfUnavailable is set; Kilo also ships off by default",open,"Market reference for H2 default-on is negative; Heniochos must justify default-on plus fail-closed UX (F16; F12)",S7; operator §Q (default-on posture) (REQ-SEC-100; REQ-SEC-101),docs/research/S1_local_sandbox.md#F16
FND-S1-007,S1,major,"macOS sandbox-exec and sandbox_init are documented as deprecated (man page 2017) yet shipped and enforced on macOS 14.4; srt, Codex and Kilo all depend on it",open,"Platform risk for the C0 macOS backend (F19)",X5 risk register; operator §Q (deprecated interface) (REQ-SEC-102),docs/research/S1_local_sandbox.md#F19
FND-S1-008,S1,major,"srt, Codex and Kilo converge on kernel-admits-only-the-proxy-hop plus host-side destination policy; a minimal egress proxy is needed at C0 for default-on network denial with any allow-list",open,"A3 places egress at C1; default-on with allow-lists needs it at C0 (F21)",S4; A3 parts.csv egress tier (REQ-SEC-105; REQ-SEC-106),docs/research/S1_local_sandbox.md#F21
FND-S1-009,S1,minor,"macOS spike: Seatbelt and srt 0.0.79 deny an outside write and egress (and a proxy-bypass attempt) at about +9-10 ms median start-up per spawn (N=20 x 2)",open,"Acceptance met on macOS; overhead negligible against model latency (F22)",S1 acceptance; REQ-SEC-113,docs/research/S1_artifacts/spike-os-enforcement.md
FND-S1-010,S1,major,"Linux container spike: no sandbox starts under Docker's default seccomp profile; strict bwrap/srt also need an unmasked /proc; Landlock ENOSYS on Docker Desktop's linuxkit kernel; enforcement then matches macOS",open,"Linux default-on is environment-dependent; containers (CI, remote runners) need a relaxed profile or another backend (F23)",S2; S1 follow-up (REQ-SEC-101; REQ-SEC-103; REQ-SEC-110),docs/research/S1_local_sandbox.md#F23
FND-S1-011,S1,minor,"srt's in-process proxy shares the caller's event loop: a synchronous spawn stalled every proxied request in the spike",open,"Egress must run outside the orchestrator's event loop (F24)",S4 (REQ-SEC-106),docs/research/S1_local_sandbox.md#F24
FND-S1-012,S1,minor,"Spike gaps: Linux sandboxed start-up overhead not measured (Docker daemon became unreachable mid-run at 19:35Z; harness hang undiagnosed); Windows leg and Landlock not exercised",open,"Recorded honestly as not measured; readout via OBS-S1-001 and OBS-S1-002",S1 follow-up,docs/research/S1_artifacts/spike-os-enforcement.md
```

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-S1-001,"What is Linux sandboxed start-up overhead (bwrap strict, srt strict, Landlock deny-net at ABI >= 4) on a native Linux host, and do the strict-mode denials reproduce at N >= 5?",S1 follow-up (or L1),When a native Linux host or Landlock-enabled VM is available (operator §Q),"Re-run spikes/S1-os-enforcement --leg linux-inner (harness amended to call cleanupAfterCommand and not wait on grandchild pipes) with N>=5 per condition; sheet addendum",live-executed acceptance of REQ-SEC-103 and REQ-SEC-113 on Linux,S1 sheet addendum,open
OBS-S1-002,"Does default-on Windows enforcement work in practice (srt-win account+WFP install; Codex MXC on Windows 11 24H2/25H2; Codex elevated), and at what overhead and UX cost?",S1 follow-up (Windows tier),When a Windows 11 24H2+ host is available (operator §Q),"Windows leg of the spike: denied outside write and denied egress under at least one helper; install/UAC UX notes; srt-win source read",REQ-SEC-111 acceptance,S1 addendum or Windows-tier unit,open
OBS-S1-003,"Is /usr/bin/sandbox-exec still present and enforcing in each new macOS major release, and is Apple's App Sandbox usable for CLI child processes?",X5,Each macOS major release; X5 refresh,"man page and binary check plus the four S1 probes on the new release; App Sandbox docs read",REQ-SEC-102,X5 delta,open
OBS-S1-004,"What does srt's decider protocol v1 (docs/srt-proxy.md L41-L329) define, and can Heniochos's authority DecisionPoint serve as the decider?",S4,S4 start,"Read docs/srt-proxy.md L41-L329 at the then-current srt pin; map messages to DecisionPoint",REQ-SEC-105 design,S4 note,open
OBS-P4-004,"What do Qwen's bwrap/Landlock argv actually define (workspace-write reach)? (superseding row: discharged by S1 F15)",S1,2026-10-21,"S1 F15: bwrap argv and Landlock runner read at PIN-009",none,docs/research/S1_local_sandbox.md#F15,closed (proposed)
```

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
S1,elapsed_minutes,56,,actual,"Both S1 worker windows: cancelled worker 2026-10-21T18:22:48Z-~18:28Z (about 5 min, cancelled) + recovery worker 2026-10-21T18:55:33Z-2026-10-21T19:46:47Z (heartbeats in docs/planning/work/S1/progress.md); includes 24 min spike wall-clock",2026-10-21T19:46:47Z
S1,inference_usd,,USD,not-measured,"Model usage of both S1 worker contexts is not metered in this session; blank is unknown, never zero",2026-10-21T19:46:47Z
S1,sandbox_usd,0,USD,actual,"S1 spike os-enforcement: local only (macOS host + local Docker), no model calls and no paid services; cost 0 local",2026-10-21T19:36:47Z
```
