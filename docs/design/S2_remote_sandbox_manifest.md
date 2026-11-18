# S2 — Remote sandbox backends and the workspace manifest

**Stream:** S · **Kind:** design
**Researched:** 2026-10-26
**Author:** S2 worker (wave 3, `synthesize-spec mode=run`, fresh context; Claude Opus 5.5 (1M) at XHigh per Q-38)
**Ledger rows covered:** S2
**Allocated REQ range:** REQ-SEC-500 … REQ-SEC-599
**Pins:**
- Code at A2 pins (shared partial clones, HEAD checked equal to the pin, working-tree reads only):
  - `openai/openai-agents-js@9687b544c8c873080e6ff7e7d294c0b353cd9ab6` (A2 PIN-016; clone `~/heniochos-audits/openai__openai-agents-js`): `packages/agents-core/src/sandbox/{manifest.ts,client.ts,session.ts,snapshot.ts,entries/types.ts}`; `packages/agents-extensions/src/sandbox/{e2b,daytona,modal,vercel,cloudflare}/sandbox.ts` (options, network, persistence and state ranges), `shared/sessionState.ts` (head). This closes the hosted-client gap the Q-33 completeness check listed for this unit.
  - `omnigent-ai/omnigent@efabd5cb28943e437d1e6fa4c192d6ecd6459ac1` (A2 manifest; clone `~/heniochos-audits/omnigent-ai__omnigent`): `omnigent/onboarding/sandboxes/types.py`.
- Published package artifacts (packed with `npm pack` into `~/heniochos-audits/_packages/S2/`, local `shasum` equal to the registry `dist.shasum`; type declarations, README and package metadata read, no bundled code opened):
  - `npm:e2b@2.56.0` `dist.shasum` `da1de84bd1d0d6d32ba2dafcc955d856e2e1d737` (also the spike's dependency; the newest release at least 7 days old at 2026-10-26).
  - `npm:@vercel/sandbox@3.9.0` `7bae66fb915502286ee867be0fa7fc88a81c30af`; `npm:modal@0.11.1` `143388f4116adb431ed800ccdc49146a33c0a03e`; `npm:microsandbox@0.7.11` `4bb4b6132253015178e451d79c7df84c84503d2b`; `npm:@cloudflare/sandbox@1.0.3` `86f18e19bffbf020c9c21f5827341a0c7a25addb`; `npm:@cloudflare/computer@0.7.0` `3524db3d6351ae067b23ec4ed4eedfe7b1b8e497`.
- Forge metadata and licence files (`api.github.com/repos/<o>/<r>` and raw files, 2026-10-26T04:11:23Z–04:21:37Z; HEADs by `git ls-remote … HEAD` at 2026-10-26T04:25:03Z, proposed as source rows, no clone made): `e2b-dev/E2B@a2b2caea4498766aee8fd33d3280b56744070e99`, `e2b-dev/runtime@1b46ac89015b27f866515150385e6b938c861b7a` (the former `e2b-dev/infra`, redirected), `daytonaio/daytona@ec4c21b2d597091ac09ecc278f3bcc172575a987` (archived), `daytona/clients@81c9f87b3233f050250a835b913ce828df9cb049`, `modal-labs/modal-client@4f6365df02a4a9548026eaa1113a878f276e84fd`, `vercel/sandbox@8910e6205b1c72e1ad6ebaa2ceae236a3aa4d87f`, `cloudflare/sandbox-sdk@75d47bad3d7f0713441d98c7a7a1d313df232148`, `cloudflare/computer@2b23503eac1f4efa8403908e472c472f747b61f7`, `superradcompany/microsandbox@d07acf76e7234fac17dc8e941188731b037ecbbd` (HEAD; the A2 discovery-lead pin PIN-078 is `59d14ba8eb92b24203a873b8c58a33e90d83fe18`, whose `LICENSE` was read), `docker/sbx-releases@2329d12106fee653c0890152947fdd827e00cfd0`.
- Web pages (single-point stamps in the findings; copies under `docs/planning/work/S2/pages/`, gitignored): E2B pricing and docs (sandbox, persistence, internet access, security); Daytona docs (network limits, isolation, persistence, billing, limits) and pricing; Modal docs (sandboxes, sandbox networking, sandbox snapshots) and pricing; Vercel Sandbox docs (overview, concepts, firewall, pricing); Cloudflare Sandboxes and Containers docs (concepts, security, lifetime, network, Durable Object container API, Containers pricing); microsandbox docs (networking, snapshots, host sockets); Docker Sandboxes docs (overview, architecture, default security posture).
- Local tool: Docker Sandboxes CLI plugin `docker sandbox` `v0.6.0` (commit `6e5a0050c0891d260905b7771493674060636b07`, from `docker sandbox version`), help text only; Docker Engine 29.1.3. Nothing was created with it (§2 F15).
- Spike: `docs/design/S2_artifacts/spike-e2b-lifecycle.md` (measurement sheet); code in `spikes/S2-e2b-lifecycle/` (exact-pinned `e2b@2.56.0`, lockfile kept).
- Accepted notes read at the anchors cited (no whole-note reads): S1, P6, P8, A2, S3, S4, H1, R3, W1, K3, K7, S6, U1, P7, P5, P4r1; A3 `parts.csv` and §5 seam seed. Registers: the 20 routed findings and three obligations in the dispatch (last row per id); the Q-33 completeness record.

**Confidence overall:** medium-high for E2B (code-level type declarations at the pinned SDK plus a live spike with 6 repetitions of every lifecycle and fence cell and identical mechanism outcomes in each); medium for Daytona, Modal, Vercel, Cloudflare, microsandbox and Docker Sandboxes, which rest on official documentation and published type declarations (vendor claims about isolation are not independently verifiable without accounts, which Q-17 rules out); medium for the design parts, which are derivations over these findings and the accepted contracts they refine; low for anything quantitative beyond one E2B account in one hour.

---

## 0. Scope, method and how to read this

- **Unit.** S2 answers three brief questions: how seven backends compare (§3), what workspace manifest covers local and remote backends uniformly (§5), and where the harness runs per deployment topology (§6). K7 made S2 the provisional owner of the whole `sandbox` contract (K7 §7.1, open question 9); this note **confirms** that ownership and specifies the contract (§4), with S1's local backends as one implementation family.
- **Parts owned**, each with the CONVENTIONS §3 body:
  1. **S2-A, the `sandbox` contract and the provider interface (§4):** `ExecHandle` refined, the `SandboxProvider` service-provider interface, the capability record and per-dimension probe, rendering S3's backend-neutral profile per backend, lifecycle, snapshots, write sets, `ComputeFence`, PTY and ports.
  2. **S2-B, the workspace manifest `heniochos/workspace-manifest@1` (§5):** entries, base, mounts, environment by name, secret-file exclusion, the worktree effect for `worker@1`.
  3. **S2-C, topology guidance (§6):** harness outside the sandbox as the rule, with the per-topology table and the answer to running Heniochos inside containers.
  - Cross-cutting sections: remote egress and custody (§7), remote compute fencing and scoped restore (§8, OBS-R3-002).
- **Method.** No subagent tool was available in this session, so each backend got one sequential read-only pass (CONVENTIONS §8.4, Q-32 addendum), with its comparison cells written to the WIP file before the next backend. Open-source SDKs were read through their published type declarations at exact versions rather than by cloning, because the disk is limited and the declarations are what an adapter compiles against. Closed products (Docker Sandboxes; Daytona's server since June 2026) are `docs-only`. Only E2B was exercised (Q-17, Q-24): four invocations, 27 sandboxes, USD 0.013 at list price.
- **Read windows (Q-30).** Pinned and package reads: 2026-10-26T03:58Z–04:25Z (WIP heartbeats in `docs/planning/work/S2/progress.md`). Web fetches carry single-point stamps. The spike ran 2026-10-26T04:04:50Z–04:15:28Z.
- **Confidentiality.** No proprietary prior-project material was used; every lesson cites a public source or a derivation written here.

## 1. Summary

1. **Comparison (brief question 1, §3).** Every remote backend gives each sandbox its own kernel or a user-space kernel: Firecracker microVMs (E2B, Vercel, Cloudflare Containers), gVisor or a VM (Modal), a container or a VM by class (Daytona), and a local libkrun or hypervisor microVM (microsandbox, Docker Sandboxes). They differ most where Heniochos is strict: **only Cloudflare Containers and Docker Sandboxes deny egress by default**; every domain allowlist matches the TLS server name (and plain-HTTP `Host`) rather than the request, and at least E2B's, Modal's and Vercel's leave DNS open in some configuration (measured on E2B: the resolver's whole address stays reachable on port 443). Snapshots come in four kinds (filesystem, full memory, directory, portable archive) with different restore semantics; no backend offers a persisted write log; no backend fences a previous client by generation.
2. **The `sandbox` contract (§4).** S2 confirms ownership of the whole contract. `ExecHandle` stays the authority-free execution seam; a backend implements `SandboxProvider` and declares a versioned capability record whose per-dimension enforcement the probe re-checks at admission, so S3's enforceability check can refuse unenforceable profiles. A provider default that is open is overridden at creation: an absent policy is deny on every backend, and an adapter that cannot read back the effective network policy refuses.
3. **The manifest (brief question 2, §5).** `heniochos/workspace-manifest@1` is a data-only, content-addressed document (base, root, entries, mounts by reference, environment by name, exclusions) that every backend materialises through the same effect; its digest is part of the plan. Secret files are excluded by default, credential-bearing mounts are refused (they go through a broker gateway), and the `worker@1` worktree is an ordinary manifest entry created by a recorded effect.
4. **Topology (brief question 3, §6).** The harness runs **outside** the sandbox in every topology Heniochos controls: the kernel, authority, ledger writer, broker and keystore form a trusted control plane, and the sandbox holds only workload processes. The only things placed inside a box are hosted participants (the whole foreign harness) and untrusted components, whose writes go through a writer proxy. Running Heniochos itself inside a container makes that container a control-plane host, not a sandbox; its sandboxed commands then need a VM or remote backend, or a named weaker mode.
5. **Remote egress (§7; S4 open question 9).** Measured on E2B: with the provider's egress set to deny-all, a relay carried over the harness's own command channel reached a host-side broker 36 of 36 times (median 91 ms per request inside the sandbox), so a remote placement reaches S4's broker without inbound connectivity and without a public endpoint. That is the default. Provider proxy hooks (SOCKS5 tunnelling, chained proxies, request forwarding) are alternatives only where the broker is publicly reachable; provider-only egress and provider-held credentials are named weaker modes.
6. **Fencing and restore (§8; OBS-R3-002).** Measured on E2B (6 of 6): a takeover finds the previous holder's sandbox by run metadata and stops its work by killing the sandbox, or kills its tagged processes in place, including an in-flight call. But connecting does not rotate the holder's access, so there is no generation fence. The sound remote fence is therefore "stop every workload process of the run's sandboxes and confirm". Scoped restore uses write sets from a live watch or a portable before/after digest listing.
7. **Spike.** create → exec → write events → pause and resume (live processes survive) → persistent snapshot (full and filesystem) → restore → delete → kill → verified teardown, all on E2B's free tier (Hobby, inferred from a refused 2 h timeout), 6 of 6. Cost USD 0.013024 at list price (free-tier credit; cash 0); nothing left on the account.

## 2. Evidence findings

Read window for pinned and package reads: 2026-10-26T03:58:00Z–04:25:03Z (heartbeats). Spike evidence: `docs/design/S2_artifacts/spike-e2b-lifecycle.md` (the sheet).

### F1 — E2B sandboxes are Firecracker microVMs with their own kernel, root inside the guest, 2 vCPU and 512 MiB by default, with a Hobby cap of one hour

**Claim:** E2B's security page says every sandbox is a Firecracker microVM that boots its own kernel; the spike's `base` sandboxes reported a `Linux 6.1.158+ x86_64` guest kernel on a macOS arm64 host, uid 1000 with passwordless `sudo`, PID 1 `systemd`, a `/dev/vda` virtio disk, 2 vCPU and 512 MiB (the pricing page says the default is 4 GiB); the SDK documents a maximum lifetime of 1 h on Hobby and 24 h on Pro.
**Status:** VERIFIED (the 512 MiB default CONTRADICTS the pricing page's "2 vCPUs and 4 GiB")
**Evidence class:** measured-spike; official-docs; inspected-code
**Evidence:** sheet §6.1 rows 1–2 (6/6); `https://docs.e2b.dev/security.md` (Retrieved 2026-10-26T04:21:59Z): "Every sandbox is a Firecracker microVM, not a container. Each one boots its own kernel"; `https://e2b.dev/pricing` (Retrieved 2026-10-26T04:00:16Z): "The default sandbox has 2 vCPUs and 4 GiB of RAM"; `npm:e2b@2.56.0:package/dist/index.d.ts#L9268-L9272` (`timeoutMs`: 24 h Pro, 1 h Hobby).
**Retrieved:** 2026-10-26T04:05:36Z–04:13:39Z (measurement); stamps above (pages)
**Counter-evidence:** a guest kernel and a virtio disk show a VM, not which hypervisor; "Firecracker" rests on E2B's documentation. The 512 MiB size may be specific to the `base` template.
**Implication for the spec:** E2B's isolation class is `microvm`. Root inside the guest is acceptable only because the guest kernel is not shared (§4.3). The adapter reads the actual size from the provider instead of assuming it, both for the probe and for metering (REQ-SEC-504, REQ-SEC-529).
**Outline delta:** EXTENDS OL-008 (a remote backend with a VM boundary measured).

### F2 — On E2B's free tier the whole lifecycle works: create, exec, pause and resume with live processes, persistent full and filesystem snapshots, restore, delete and kill, with sub-second control operations

**Claim:** In 6 of 6 repetitions, E2B created a sandbox (median 323 ms client-observed), ran commands (median 97 ms for `true`), paused it (median 183.5 ms) and resumed it by connect (median 209 ms) with a background process still running, took a persistent full snapshot (median 340 ms) from which a new sandbox started (median 314 ms) with the workspace and (3/3, pid-checked) the source's process, took a filesystem-only snapshot (median 238 ms, 3/3) whose restore cold-booted (median 1,454 ms) with files and no processes, deleted all 9 snapshots, and was torn down to an empty account.
**Status:** VERIFIED
**Evidence class:** measured-spike; inspected-code
**Evidence:** sheet §6.1 and §7; `npm:e2b@2.56.0:package/dist/index.d.ts#L9199-L9213` (pause `mode: 'full' | 'filesystem'`), `npm:e2b@2.56.0:package/dist/index.d.ts#L9464-L9480` (snapshot `mode`), `npm:e2b@2.56.0:package/dist/index.d.ts#L241-L241` (fork: checkpoint in place, then boot new sandboxes from it); `https://docs.e2b.dev/sandbox/persistence.md` (Retrieved 2026-10-26T04:21:51Z): "A paused sandbox is kept indefinitely with no automatic deletion".
**Retrieved:** 2026-10-26T04:05:36Z–04:15:28Z
**Counter-evidence:** one account, one region, one hour; latencies include home broadband; a paused sandbox is kept indefinitely, so a crash that leaves paused sandboxes leaves residue unless a sweep removes it.
**Implication for the spec:** This meets the unit's acceptance item. The capability record needs four snapshot kinds and distinct "pause" and "snapshot" verbs (REQ-SEC-514); the teardown sweep must include paused sandboxes (REQ-SEC-513).
**Outline delta:** CONFIRMS OL-008 at `live-executed` for one remote backend.

### F3 — OBS-R3-002 on E2B: a takeover finds the holder's sandbox by run metadata and stops its work by kill or tagged-process kill, but connecting does not rotate the holder's access, so there is no generation fence

**Claim:** In 6 of 6 repetitions, a second client found the holder's sandbox by metadata (`run`, `rep`, `fence`) and connected (median 175 ms); the access token it received equalled the holder's and the holder kept executing; the process list exposed each process's environment, so killing every process tagged `HENIOCHOS_FENCE=1` prevented a pending background write (6/6) and ended an in-flight foreground call, which returned to its waiting holder about 2 s later with exit −1 and never wrote its file (3/3); killing the sandbox took a median 181.5 ms, after which the holder's next call failed `SandboxNotRunningError`; the control-plane API at `e2b@2.56.0` has no operation that refuses an older client.
**Status:** VERIFIED
**Evidence class:** measured-spike; inspected-code
**Evidence:** sheet §6.2; `npm:e2b@2.56.0:package/dist/index.d.ts#L9376-L9381` (list filtered by metadata), `npm:e2b@2.56.0:package/dist/index.d.ts#L5578-L5610` (`commands.list` and `kill`), `npm:e2b@2.56.0:package/dist/index.d.ts#L5535-L5560` (`ProcessInfo.envs`), `npm:e2b@2.56.0:package/dist/index.d.ts#L9346-L9347` (connect only lengthens a running sandbox's timeout); the path list `npm:e2b@2.56.0:package/dist/index.d.ts#L14-L2022` (no generation, lease or epoch operation among the sandbox paths).
**Retrieved:** 2026-10-26T04:05:36Z–04:13:39Z
**Counter-evidence:** a workload that clears its environment or double-forks escapes a tag, so the tag-kill shows a mechanism, not a sound fence; the token comparison shows that the token is not rotated on connect, not whether E2B could revoke it by another route.
**Implication for the spec:** The remote `ComputeFence` stops every workload process of the run's sandboxes and confirms (REQ-SEC-511); tags locate sandboxes and help in-place cleanup but never stand in for the fence. §8 has the per-backend table.
**Outline delta:** EXTENDS OL-112 (compute fencing for remote executors).

### F4 — E2B offers a live filesystem watch that reported every touched path, and no persisted write log

**Claim:** A recursive `watchDir` on the workspace reported every path a mixed command touched (create, write, remove, rename, chmod, append: 7–9 events per run, all expected paths in 6 of 6); the stream lives only while the watcher's connection is open, and the API has no write-log or file-history operation.
**Status:** VERIFIED
**Evidence class:** measured-spike; inspected-code
**Evidence:** sheet §6.1 row "write log"; `npm:e2b@2.56.0:package/dist/index.d.ts#L4946-L4980` (event types), `npm:e2b@2.56.0:package/dist/index.d.ts#L5158-L5176` (`recursive`), `npm:e2b@2.56.0:package/dist/index.d.ts#L5365-L5367` (`watchDir`).
**Retrieved:** 2026-10-26T04:05:36Z–04:13:39Z
**Counter-evidence:** a small sequence only; loss under load, across disconnects and through mounted volumes was not tested.
**Implication for the spec:** A write set for scoped restore (R3 §4.7) comes from a live watch where the capability record declares one, otherwise from a portable before/after digest listing (REQ-SEC-515; F24).
**Outline delta:** none.

### F5 — E2B's own egress control is open by default and matches allowlisted names to their real destinations, but leaves DNS and the resolver's whole address open under a domain allowlist

**Claim:** With no network option a sandbox reached any host (6/6); with `allowOut: ['example.com']` and deny-all, example.com answered while other names and IP literals were cut at the TLS handshake (6/6); an allowlisted server name sent to a foreign IP (8.8.8.8, by SNI or by `Host`) was answered by the real example.com (6/6), so the destination is pinned by name; but DNS for arbitrary names resolved (NXDOMAIN in about 20 ms) and the resolver address 8.8.8.8 answered HTTPS (6/6) while 8.8.4.4 and 9.9.9.9 did not (3/3); a CIDR-only allowlist and deny-all both blocked DNS (3/3, 6/6). E2B's documentation states the resolver exception ("This covers all traffic to 8.8.8.8, not only DNS"), says domain filtering covers only port 80 (`Host`) and 443 (SNI), and documents a `dnsServers` option that `e2b@2.56.0` does not declare.
**Status:** VERIFIED
**Evidence class:** measured-spike; official-docs; inspected-code
**Evidence:** sheet §6.3; `https://docs.e2b.dev/network/internet-access.md` (Retrieved 2026-10-26T04:21:51Z), "Domain-based filtering" and "DNS when you filter by domain"; `npm:e2b@2.56.0:package/dist/index.d.ts#L8912-L8927` ("If `allowOut` is not specified, all outbound traffic is allowed"); `grep -c dnsServers` over that file printed 0 (local-measurement).
**Retrieved:** 2026-10-26T04:05:36Z–04:15:17Z (measurement); 2026-10-26T04:21:51Z (docs)
**Counter-evidence:** pinning was shown for one name and one foreign IP; UDP, IPv6 and non-HTTP ports were not probed.
**Implication for the spec:** A provider's domain allowlist is a host-level route control with a DNS channel attached. It can be layer 1 under a broker. Without a broker it is a named weaker mode with recorded residuals, never the default (REQ-SEC-508).
**Outline delta:** EXTENDS OL-031 (egress defaults of remote backends).

### F6 — E2B can tunnel all outbound TCP through a customer SOCKS5 proxy on the host side, fail closed, but only to an address reachable from its infrastructure, and it can inject headers it holds itself

**Claim:** `network.egressProxy` tunnels the sandbox's outbound TCP through a SOCKS5 proxy "on the host, after allowOut/denyOut filtering", so code in the sandbox "can neither see the proxy nor route around it", while UDP (DNS, QUIC) is not tunnelled. Egress fails closed when the proxy is unreachable. A proxy address that resolves into a private or internal range is rejected, and an update that omits the field stops the tunnelling. Separately, per-domain `rules` inject headers whose values the API receives ("secret resolution happens client-side before sending to the API"), and workload-identity tokens are resolved by the egress proxy.
**Status:** VERIFIED (code-level declarations and docs; the tunnel was not exercised)
**Evidence class:** inspected-code (published type declarations)
**Evidence:** `npm:e2b@2.56.0:package/dist/index.d.ts#L8850-L8873`, `npm:e2b@2.56.0:package/dist/index.d.ts#L8876-L8900`, `npm:e2b@2.56.0:package/dist/index.d.ts#L8975-L8997`, `npm:e2b@2.56.0:package/dist/index.d.ts#L9048-L9070` (an update without `egressProxy` "stops tunneling"); `npm:e2b@2.56.0:package/dist/index.d.ts#L2690-L2698` (header transform values travel to the API); `npm:e2b@2.56.0:package/dist/index.d.ts#L8939-L8960` (transform callbacks and workload identity).
**Retrieved:** 2026-10-26T04:00Z–04:05Z
**Counter-evidence:** the spike had no publicly reachable SOCKS5 proxy, so the fail-closed and no-bypass claims rest on the declarations.
**Implication for the spec:** For a self-host server with a public endpoint, the SOCKS5 hook is a usable transport to S4's broker. It is a `tunnel`-mode path (destination only, S4 §4.3), and every network update must repeat it (REQ-SEC-507). Header transforms move the secret to E2B, so they are the named custody mode `provider` (REQ-SEC-509).
**Outline delta:** EXTENDS S4 §4.4 with remote rows.

### F7 — Measured: a remote placement with provider egress at deny-all reached a host-side broker through a relay carried over the harness's own command channel, 36 of 36

**Claim:** With E2B egress at deny-all, a 66-line Python relay inside the sandbox accepted `curl -x http://127.0.0.1:3128` connections and carried their bytes over its own stdin and stdout, which the harness joined to a broker on the host's 127.0.0.1. Every request was answered by the host broker (36/36 over 6 repetitions), direct egress stayed blocked (6/6), the broker saw only non-credential header names, and the median request time inside the sandbox was 90.7 ms (IQR 81.2–137.1 ms, N = 30 after warm-ups).
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §6.4 and §7 (relay rows); relay source `spikes/S2-e2b-lifecycle/inputs/relay.py` (how to reproduce).
**Retrieved:** 2026-10-26T04:05:36Z–04:13:39Z
**Counter-evidence:** plain HTTP, one connection at a time, no throughput test; a production relay needs multiplexing, flow control, authentication of the relay process and TLS to upstreams. The relay rides the provider's command channel, so its availability is the control channel's.
**Implication for the spec:** The default remote egress path is the provider's deny-all as layer 1, with a Heniochos relay over the authenticated control channel to S4's broker as layer 2. It needs no inbound connectivity and no public broker endpoint, which fits local-first (Q-5) (REQ-SEC-506; §7).
**Outline delta:** EXTENDS S4 §4.4 (a remote row) and answers S4 open question 9.

### F8 — OBS-A2-004: the E2B account is on Hobby (a 2 h timeout is refused with "Timeout cannot be greater than 1 hours"); no documented API endpoint reports the plan or the remaining credit

**Claim:** `Sandbox.create` with a 2 h timeout was refused before any sandbox existed, with `400: Timeout cannot be greater than 1 hours`, which matches the documented Hobby limit. The OpenAPI paths in `e2b@2.56.0` include no billing, plan or credit operation, and `GET /teams` returns each team's API key, so it was not called.
**Status:** PARTIALLY VERIFIED (tier inferred; balance not observable through the API)
**Evidence class:** measured-spike; inspected-code; official-docs
**Evidence:** sheet §6.5; `https://e2b.dev/pricing` (Retrieved 2026-10-26T04:00:16Z): Hobby "Up to 1 hour per sandbox session", Pro "Up to 24 hours"; `npm:e2b@2.56.0:package/dist/index.d.ts#L991-L1032` (`/teams`), `npm:e2b@2.56.0:package/dist/index.d.ts#L2792-L2801` (`Team.apiKey`).
**Retrieved:** 2026-10-26T04:09:02Z (refusal); 2026-10-26T04:00:16Z (pricing)
**Counter-evidence:** a Pro team could carry a custom per-sandbox limit; the inference rests on the documented default.
**Implication for the spec:** None for the product. For the program: the tier part of OBS-A2-004 is satisfied by inference, and the credit balance stays open for the operator's dashboard (§11).
**Outline delta:** none.

### F9 — Daytona: container sandboxes by default and VM sandboxes for pause, fork and hot snapshots; tier-dependent egress defaults; an outbound proxy set only through environment variables; the server became private in June 2026

**Claim:** Daytona's isolation page distinguishes container sandboxes ("dedicated namespaces", code "runs as root inside the sandbox") from VM sandboxes ("its own kernel", which alone support pause and resume, fork and hot snapshots). Sandboxes persist by default (stop and start keep the filesystem; archive moves it to object storage). Egress is "restricted" on Tiers 1–2 with essential services reachable and open by default on Tiers 3–4, with `networkBlockAll`, a CIDR allowlist (IPv4, at most 10) or a domain allowlist (at most 100), which are mutually exclusive. The `outboundProxyUrl` works by setting `HTTP_PROXY` and `HTTPS_PROXY` inside the sandbox, so clients that ignore those variables bypass it unless a domain allowlist is also set. List prices are vCPU $0.0504/h, memory $0.0162/GiB-h and storage $0.000108/GiB-h, with $200 of free compute. The public repository is archived ("As of June 2026, Daytona's core development has moved to a private codebase", AGPL-3.0 at its last tag), and the SDKs are Apache-2.0 apart from the AGPL CLI.
**Status:** VERIFIED (docs-only for behaviour; licence files read)
**Evidence class:** official-docs; vendor-claim (pricing); official-docs (forge metadata and licence)
**Evidence:** `https://www.daytona.io/docs/en/isolation` (Retrieved 2026-10-26T04:10:57Z), runtime isolation table; `https://www.daytona.io/docs/en/persistence.md` (Retrieved 2026-10-26T04:11:15Z); `https://www.daytona.io/docs/en/network-limits` (Retrieved 2026-10-26T04:10:39Z), tier restrictions and "Outbound proxy" steps 1–3; `https://www.daytona.io/pricing` (Retrieved 2026-10-26T04:20:22Z); `https://api.github.com/repos/daytonaio/daytona` (`archived: true`, Retrieved 2026-10-26T04:11:23Z), its README and `https://raw.githubusercontent.com/daytonaio/daytona/v0.190.0/LICENSE` (GNU AGPL v3) and `https://raw.githubusercontent.com/daytona/clients/main/LICENSE` (Apache-2.0 except `cli/`), Retrieved 2026-10-26T04:11:42Z–04:11:46Z.
**Counter-evidence:** no account, so neither the container boundary nor the tier defaults were tested; the Agents JS Daytona adapter passes no network option at all (F16).
**Implication for the spec:** Daytona's isolation class depends on the sandbox class chosen, so the adapter must declare it per class and refuse an untrusted placement on a container class unless the profile allows shared-kernel isolation (REQ-SEC-504). Its outbound proxy is not an enforcement layer by itself (REQ-SEC-507). The server is closed source now, so Daytona is an API integration, not a self-host option.
**Outline delta:** CORRECTS the landscape's implied open-source status of Daytona (core private since June 2026).

### F10 — Modal: gVisor or a VM per sandbox, open egress by default, a block switch and CIDR and SNI domain allowlists in which Modal resolves the name itself, DNS open unless blocked, three snapshot kinds and tag-based listing

**Claim:** Modal sandboxes run under gVisor or, on request, a VM with its own Linux kernel. They "can make outbound connections to any public IP address" by default, with `block_network`, an `outbound_cidr_allowlist` (any protocol) and a beta `outbound_domain_allowlist`. The domain allowlist covers port-443 TLS only, matches the SNI, and "Modal resolves that hostname itself rather than trusting the destination IP"; domain fronting stays possible, and "DNS traffic is allowed without restriction except when all outbound traffic is blocked". Modal offers filesystem, directory and memory snapshots: memory snapshots are alpha, terminate the source and expire after 7 days, while the other two default to 30 days. The default lifetime is 5 minutes, extendable to 24 hours, with an idle timeout. Sandboxes carry up to 10 tags that `Sandbox.list` filters on, `terminate` sends SIGKILL (exit 137), and an experimental outbound policy replaces headers with secrets "resolved outside the Sandbox". Sandbox compute is billed at non-preemptible rates (CPU $0.00003942 per core-second, memory $0.00000667 per GiB-second).
**Status:** VERIFIED (docs and type declarations; not exercised)
**Evidence class:** official-docs; inspected-code (published type declarations); vendor-claim (pricing)
**Evidence:** `https://modal.com/docs/guide/sandboxes` (Retrieved 2026-10-26T04:12:46Z), *Runtimes*, *Timeouts*, tags and `terminate`; `https://modal.com/docs/guide/sandbox-networking` (Retrieved 2026-10-26T04:12:04Z), *Outbound access control*, *How domain filtering works* and the DNS warning; `https://modal.com/docs/guide/sandbox-snapshots` (Retrieved 2026-10-26T04:12:17Z), retention table and memory-snapshot *Limitations*; `npm:modal@0.11.1:package/dist/index.d.ts#L10040-L10090` (create parameters: `timeoutMs` default 5 min, `blockNetwork`, allowlists, `experimentalOutboundPolicy`, ports), `npm:modal@0.11.1:package/dist/index.d.ts#L10431-L10431` (`setTags`); `https://modal.com/pricing` (Retrieved 2026-10-26T04:13:00Z).
**Counter-evidence:** no account; gVisor is a user-space kernel, not a VM, and its syscall coverage was not read.
**Implication for the spec:** Modal's isolation class is `gvisor` by default and `microvm` with `runtime: 'vm'` (REQ-SEC-504). Its tags support kill-by-run (REQ-SEC-512). Its memory snapshot is a terminating checkpoint, so the capability record marks it `terminatesSource` (REQ-SEC-514).
**Outline delta:** none.

### F11 — Vercel Sandbox: Firecracker microVMs, persistent by default, an allow-all default firewall with deny-all (including DNS) and SNI-level user policies, credential transforms and request forwarding through a TLS-terminating proxy, and a 45-minute Hobby session

**Claim:** Each Vercel sandbox runs "in its own Firecracker microVM with a dedicated kernel", and its filesystem is snapshotted automatically on stop. The firewall has three modes: `allow-all` (the default), `deny-all` ("including DNS") and user-defined policies. User-defined policies match the SNI without terminating TLS, "a client inside the sandbox can send an allowlisted hostname as the SNI while sending a different hostname in the HTTP `Host` header", and an allowed address range "leaves DNS unrestricted". Rules on an allowed domain either inject credentials (`transform`) or forward requests to a URL you control (`forwardURL`, with an OIDC token), and only for those domains does a per-sandbox CA terminate TLS. Exposed ports are public URLs. The Hobby plan allows sessions of up to 45 minutes and 10 concurrent sandboxes, against 24 hours on Pro.
**Status:** VERIFIED (docs-only for behaviour; type declarations read)
**Evidence class:** official-docs; inspected-code; vendor-claim (pricing)
**Evidence:** `https://vercel.com/docs/sandbox/concepts` (Retrieved 2026-10-26T04:13:49Z), *Sandboxes vs containers*, *How sandboxes work*, *Network access*; `https://vercel.com/docs/sandbox/concepts/firewall` (Retrieved 2026-10-26T04:18:00Z), *Network policies*, *HTTP and HTTPS*, *Requests proxying*, *TLS termination*; `https://vercel.com/docs/sandbox/pricing` (Retrieved 2026-10-26T04:18:15Z); `npm:@vercel/sandbox@3.9.0:package/dist/network-policy.d.ts#L1-L80` (transformers, matchers, proxy-returned responses).
**Counter-evidence:** no account; "persistent by default" means a stopped sandbox keeps a filesystem snapshot that a later session resumes, which a Heniochos teardown must delete explicitly.
**Implication for the spec:** `forwardURL` is a provider hook that can route requests for chosen domains to S4's broker when the broker is publicly reachable (REQ-SEC-507). `transform` is the provider custody mode (REQ-SEC-509). Persistence by default means teardown must delete, not merely stop (REQ-SEC-513).
**Outline delta:** none.

### F12 — Cloudflare: a Linux sandbox is a container in a Firecracker microVM owned by one Durable Object, with outbound Internet off by default, egress through intercepts in the Worker, filesystem-only snapshots and bucket mounts that keep credentials outside

**Claim:** A Cloudflare Linux sandbox is a Durable Object that starts a container instance in a Firecracker microVM. `start()` throws while an instance is running, and the instance stops on an inactivity timeout of up to 6 hours, on `destroy()`, when its main process exits, or on a platform event. Containers start with `enableInternet: false`, and only requests that an outbound handler in the Worker intercepts leave. With Internet off, intercepted hostnames resolve to a placeholder address and every other lookup times out. `snapshotContainer()` (public beta) saves the writable root filesystem only, with no memory or processes, and handles expire 30 days after creation or last restore. `@cloudflare/sandbox` 1.0.3 mounts S3-compatible buckets and backs directories up to R2 through gateways that the container reaches through the outbound intercept, so it never holds the bucket credentials. Every process in the container has root's capabilities. The package is Apache-2.0, and the platform bills containers per 10 ms of activity.
**Status:** VERIFIED (docs and type declarations; not exercised)
**Evidence class:** official-docs; inspected-code; vendor-claim (pricing)
**Evidence:** `https://developers.cloudflare.com/sandbox/concepts/index.md` (Retrieved 2026-10-26T04:18:32Z), *How each environment isolates code*; `https://developers.cloudflare.com/sandbox/concepts/lifetime/index.md` (Retrieved 2026-10-26T04:18:31Z), *What stops an instance* and *Snapshots carry files to the next instance*; `https://developers.cloudflare.com/sandbox/concepts/security/index.md` (Retrieved 2026-10-26T04:18:30Z), *Everything in one sandbox is shared* and *Every opening is also a way out*; `https://developers.cloudflare.com/containers/api/durable-object-container/index.md` (Retrieved 2026-10-26T04:19:55Z), `start`, `snapshotContainer`, `destroy`, `interceptOutboundHttp`, `interceptOutboundHttps`; `npm:@cloudflare/sandbox@1.0.3:package/dist/index.d.mts#L95-L135` and `npm:@cloudflare/sandbox@1.0.3:package/dist/index.d.mts#L450-L500` (gateways reached through the intercept); `https://developers.cloudflare.com/containers/platform/pricing/index.md` (Retrieved 2026-10-26T04:20:10Z); `https://raw.githubusercontent.com/cloudflare/sandbox-sdk/main/packages/sandbox/LICENSE` (Apache-2.0, Retrieved 2026-10-26T04:11:46Z).
**Counter-evidence:** the controller must be a Cloudflare Worker, so this backend suits a Heniochos control plane deployed on Workers or driven through a Worker bridge (the Agents JS adapter's `workerUrl`, F16); no account to test it.
**Implication for the spec:** Cloudflare is the only remote backend audited whose default matches Q-41 (no egress until the controller grants it), and its intercepts are the broker pattern of S4 run inside the vendor's controller. The Durable Object gives a single owner per sandbox name, which serves as a control-plane fence (§8). The gateway pattern is the model for broker-mediated mounts in the manifest (REQ-SEC-520).
**Outline delta:** EXTENDS OL-008 (a deny-by-default remote backend exists).

### F13 — P7 open question 5: `@cloudflare/computer` 0.7.0 runs one workspace over four execution backends of different isolation: a container (experimental), a deprecated container variant, an emulated shell in a Dynamic Worker (experimental) and JavaScript in a fresh Dynamic Worker (stable)

**Claim:** `@cloudflare/computer` is "a SQLite-backed virtual filesystem with sync to a container-side daemon". Its `workspace.runtime.exec()` runs against a Container backend (full Linux userland, experimental), a deprecated legacy container backend, a Worker-shell backend (shell commands through `just-bash` in a Dynamic Worker, experimental, whose `curl` uses the isolate's `fetch` with egress governed by `globalOutbound`) or a Worker-JavaScript backend (ECMAScript modules in a fresh Dynamic Worker, the only stable one).
**Status:** VERIFIED (package README at the version)
**Evidence class:** official-docs (package docs)
**Evidence:** `npm:@cloudflare/computer@0.7.0:package/README.md#L14-L38` (status table), `npm:@cloudflare/computer@0.7.0:package/README.md#L176-L181` (`curl` on the isolate's `fetch`), `npm:@cloudflare/computer@0.7.0:package/README.md#L313-L325` (choosing a backend); `npm view @cloudflare/computer` (MIT; repository `cloudflare/computer`, HEAD `2b23503eac1f`, 2026-10-26T04:23:33Z).
**Retrieved:** 2026-10-26T04:23:33Z
**Counter-evidence:** the README is the vendor's description; no backend was run.
**Implication for the spec:** Heniochos tiers should not copy a vendor's "execution ladder". Each backend instead declares an isolation class. An emulated shell (`emulated`) or an isolate (`isolate`) can serve a tool that needs no operating system, but it never satisfies a grant that requires OS-level confinement of arbitrary binaries (REQ-SEC-504, REQ-SEC-532).
**Outline delta:** CONFIRMS P7 F6 (Tier 0 moved packages) and EXTENDS it with the backend list.

### F14 — microsandbox: an Apache-2.0 local microVM runtime (libkrun on KVM, Apple's hypervisor or Windows WHP) with public egress by default, host-side placeholder secrets, TLS interception, disk and full snapshots with fork, and detached sandboxes

**Claim:** The `microsandbox` npm package binds a native addon that "creates microVM-backed sandboxes from OCI images", requiring Linux with KVM, macOS on Apple Silicon or Windows 11 with WHP (preview). Sandboxes "can reach the public internet by default", while private networks, the host, loopback, link-local and cloud-metadata addresses are blocked. Network policies support default-deny with domain and CIDR rules, DNS filtering, TLS interception and published ports. Secrets "use placeholder substitution. The real value stays on the host and is substituted only for allowed network destinations". Snapshots are disk (files and owned volumes, restore boots a new VM) or full (disk, memory and processes), with fork and generations, and the cloud offering lacks full snapshots and fork. Detached sandboxes outlive the Node process. The licence is Apache-2.0.
**Status:** VERIFIED (package docs and docs site; not run: installing it would be new system software)
**Evidence class:** official-docs (package docs at the version; docs site); official-docs (licence at the A2 pin)
**Evidence:** `npm:microsandbox@0.7.11:package/README.md#L5-L31`, `npm:microsandbox@0.7.11:package/README.md#L227-L281` (network, DNS, ports, secrets), `npm:microsandbox@0.7.11:package/README.md#L136-L148` (fork, restore, generations); `https://docs.microsandbox.dev/networking/overview.md` (Retrieved 2026-10-26T04:20:45Z), *Defaults*; `https://docs.microsandbox.dev/sandboxes/snapshots.md` (Retrieved 2026-10-26T04:20:45Z), *Snapshot types*; `https://raw.githubusercontent.com/superradcompany/microsandbox/59d14ba8eb92b24203a873b8c58a33e90d83fe18/LICENSE` (Apache-2.0, Retrieved 2026-10-26T04:20:51Z).
**Counter-evidence:** a native addon in the harness process is what L1 rejects for enforcement (L1 REQ-PLAT-108). microsandbox also ships the `msb` executable, which an adapter would exec instead; this was not checked.
**Implication for the spec:** microsandbox is the candidate **local VM backend** that S3's fallback order calls C2 (S3 §4.8). It would be integrated as an executable behind the exec boundary, not as an in-process addon (REQ-SEC-531). Its host-side placeholder secrets duplicate S4's broker and are disabled in favour of it.
**Outline delta:** EXTENDS OL-124 (a microVM runtime as a native helper).

### F15 — Docker Sandboxes (`sbx`, proprietary): local microVMs with deny-by-default TCP, UDP off, DNS through a policy-enforcing resolver, sentinel credentials injected by a host-side proxy and a host-side MCP gateway; the plugin on this host is the older `docker sandbox` v0.6.0

**Claim:** Docker Sandboxes run agents in microVMs (local) or on Docker-managed cloud compute through the `sbx` CLI. By default "All outbound TCP traffic … is blocked unless an explicit rule allows the destination", outbound UDP is disabled, and "DNS queries use the sandbox's internal resolver, which enforces network policy". All outbound TCP goes through a host-side proxy that replaces a sentinel with the real credential after the request leaves the VM. MCP servers run behind a host-side gateway, the workspace is a filesystem passthrough at the same absolute path (or a private clone), and the agent has `sudo` and a private Docker engine inside the VM. The release repository's licence is "All rights reserved". The plugin installed here (`docker sandbox` v0.6.0) is a different, earlier surface: it runs only `claude` or `gemini`, with `--credentials host|sandbox|none` and an opt-in `--mount-docker-socket`.
**Status:** VERIFIED (docs-only; the local plugin was read through its help text and not exercised)
**Evidence class:** official-docs; local-measurement (CLI help)
**Evidence:** `https://docs.docker.com/ai/sandboxes/` (Retrieved 2026-10-26T04:21:16Z); `https://docs.docker.com/ai/sandboxes/architecture/` (Retrieved 2026-10-26T04:21:21Z), *Networking* and *Follow an authenticated request*; `https://docs.docker.com/ai/sandboxes/security/defaults/` (Retrieved 2026-10-26T04:21:27Z), *Network defaults* and *Credential defaults*; `https://raw.githubusercontent.com/docker/sbx-releases/main/LICENSE` (Retrieved 2026-10-26T04:21:37Z); `docker sandbox --help`, `docker sandbox run --help` and `docker sandbox version` at 2026-10-26T04:20:55Z–04:20:59Z.
**Counter-evidence:** not exercised: the installed plugin is the legacy surface, runs only two vendor agents and would pull agent images onto a disk with about 15 GiB free (the ledger's host caution); `sbx` would be new system software.
**Implication for the spec:** Docker Sandboxes already ship the Heniochos shape, with deny-by-default network, credentials injected outside and gateways on the host. As a closed product it is integrable only as an external executable for a hosted-participant placement, so no adapter is planned at C1 (REQ-SEC-533). It is the incumbent to name for the "enforced by default" claim (T8).
**Outline delta:** EXTENDS landscape §2 (Docker Sandboxes moved to `sbx` microVMs with host-side credential injection).

### F16 — The Agents JS hosted clients (the Q-33 gap): network controls are passed only for E2B and Vercel, persistence prefers native snapshots with a tar fallback, one client refuses cross-process resume, and Daytona's session state carries an `apiKey` field

**Claim:** In `agents-extensions/src/sandbox/*`, `allowInternetAccess` is plumbed only for E2B and `networkPolicy` only for Vercel; the Daytona, Modal and Cloudflare client options carry no network field. `persistWorkspace` uses the provider's native snapshot where possible (E2B, Vercel, Modal `snapshotFilesystem`) and falls back to a tar archive (Cloudflare, Daytona). The Cloudflare client sets `serializedSessionStateRequiresFreshCreation = true`, so only a same-process session can be reused. The Daytona session state type and its creation code include `apiKey`, and its serializer starts from the whole state.
**Status:** VERIFIED (code at pin; whether Daytona's `apiKey` survives serialization was not traced)
**Evidence class:** inspected-code
**Evidence:** `openai/openai-agents-js@9687b544c8c8:packages/agents-extensions/src/sandbox/e2b/sandbox.ts#L180-L206`; `openai/openai-agents-js@9687b544c8c8:packages/agents-extensions/src/sandbox/vercel/sandbox.ts#L1655-L1690`; `openai/openai-agents-js@9687b544c8c8:packages/agents-extensions/src/sandbox/daytona/sandbox.ts#L194-L232`; `openai/openai-agents-js@9687b544c8c8:packages/agents-extensions/src/sandbox/modal/sandbox.ts#L282-L308`, `openai/openai-agents-js@9687b544c8c8:packages/agents-extensions/src/sandbox/modal/sandbox.ts#L310-L330`; `openai/openai-agents-js@9687b544c8c8:packages/agents-extensions/src/sandbox/cloudflare/sandbox.ts#L130-L160` (options and state; no network field for those three); `openai/openai-agents-js@9687b544c8c8:packages/agents-extensions/src/sandbox/e2b/sandbox.ts#L419-L454`, `openai/openai-agents-js@9687b544c8c8:packages/agents-extensions/src/sandbox/vercel/sandbox.ts#L509-L548`, `openai/openai-agents-js@9687b544c8c8:packages/agents-extensions/src/sandbox/cloudflare/sandbox.ts#L644-L676` (persistence); `openai/openai-agents-js@9687b544c8c8:packages/agents-extensions/src/sandbox/cloudflare/sandbox.ts#L1117-L1118`; `openai/openai-agents-js@9687b544c8c8:packages/agents-extensions/src/sandbox/daytona/sandbox.ts#L1400-L1415` and `openai/openai-agents-js@9687b544c8c8:packages/agents-extensions/src/sandbox/daytona/sandbox.ts#L1429-L1433`; `openai/openai-agents-js@9687b544c8c8:packages/agents-extensions/src/sandbox/shared/sessionState.ts#L51-L72`.
**Retrieved:** 2026-10-26T04:06Z–04:09Z
**Counter-evidence:** provider SDK options can pass through `resources` or images; a user can still restrict networks at the provider account level (Daytona tiers).
**Implication for the spec:** A Heniochos backend may not drop a policy dimension the provider supports. It must apply every dimension or refuse (REQ-SEC-503). Session state persisted to the ledger names the provider and the sandbox id, never a provider credential (REQ-SEC-528).
**Outline delta:** CONFIRMS P6 F6 (isolation is whatever the backend gives) for the hosted clients.

### F17 — The Agents JS `Manifest` is the closest precedent for a workspace manifest: typed entries for files, local trees, git repositories and mounts, an environment with ephemeral and resolved values, users and path grants, and a trusted-instance rule for credential-bearing mounts

**Claim:** `ManifestInit` carries `version`, `root` (default `/workspace`), `entries`, `environment`, `users`, `groups`, `extraPathGrants` and `remoteMountCommandAllowlist`. Entry kinds are `dir`, `file`, `local_file`, `local_dir`, `git_repo` (`host`, `repo`, `ref`, `subpath`) and mounts. Typed mounts for S3, GCS, R2, Azure Blob, Box and S3 Files carry credential fields (`secretAccessKey`, `accountKey`, `accessToken`, …), and exposing a mount's credentials in the container must be acknowledged on a trusted `Manifest` instance, "not in a manifest init object". Environment entries may be `ephemeral` or resolved by a function. A `SandboxClient` declares a `backendId`, and its session methods are all optional.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/manifest.ts#L136-L148`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/manifest.ts#L181-L214` (constructor refuses credential-exposure keys in init objects), `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/manifest.ts#L36-L51` (environment entries); `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/entries/types.ts#L1-L37` and `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/entries/types.ts#L126-L150`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/entries/types.ts#L165-L185`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/entries/types.ts#L212-L227` (mounts and the `Entry` union); `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/session.ts#L188-L220` (optional session methods); `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/snapshot.ts#L3-L12`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/snapshot.ts#L28-L51` (`SnapshotSpec`, `RemoteSnapshotStore`).
**Retrieved:** 2026-10-26T04:06Z–04:24Z
**Counter-evidence:** the manifest has no content digest, no base-image or base-snapshot identity, no exclusion list for secret files in `local_dir`, and lets credentials sit in entries, which a data-only Heniochos document must not allow (K7 §5.4).
**Implication for the spec:** Heniochos adopts the entry vocabulary and the "trusted instance only" rule, and changes three things: the document is content-addressed with a base, credentials are never fields (mounts are broker references), and `local_dir` and `git_repo` copy minus a default secret-file exclusion (REQ-SEC-516 to REQ-SEC-520; §5).
**Outline delta:** CONFIRMS P6 F5 at code level.

### F18 — Omnigent's provider capability record lists lifecycle features (bootstrap, managed launch, port forward, resume, terminate, file copy, streaming exec, snapshot restore), not enforcement dimensions

**Claim:** `SandboxCapabilities` declares `cli_bootstrap`, `managed_launch`, `local_port_forward`, `resume_stopped`, `programmatic_terminate`, `file_copy`, `streaming_exec`, `foreground_exec`, `classifies_runner_by_agent` and `snapshot_restore`, "so callers can fail fast". No field states the isolation class, network enforcement or filesystem enforcement.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `omnigent-ai/omnigent@efabd5cb2894:omnigent/onboarding/sandboxes/types.py#L58-L88`; P8 F7 (the providers include E2B, Daytona, Modal and microsandbox).
**Retrieved:** 2026-10-26T04:22Z
**Counter-evidence:** the record is meant to drive onboarding, not policy.
**Implication for the spec:** The Heniochos capability record has two halves, lifecycle features and per-dimension enforcement, and only the second feeds S3's enforceability check (REQ-SEC-501; §4.4).
**Outline delta:** none.

### F19 — Derivation: across the seven backends, the isolation boundary is strong and roughly equal, while the defaults and the egress semantics are not, and no backend offers a generation fence or a persisted write log

**Claim:** The comparison (§3) yields five regularities: (1) every backend gives a sandbox its own kernel or a user-space kernel; (2) only Cloudflare Containers and Docker Sandboxes deny egress by default, so on the others the Heniochos adapter must set deny-all at creation; (3) every domain allowlist works on the TLS server name or the plain-HTTP `Host`, so it controls routes, not content, and three of them document or show an open DNS channel in some configuration (E2B measured, Modal and Vercel documented); (4) every provider that offers credential injection holds the secret itself; (5) fencing and restore must be built by Heniochos, because no backend refuses an older client and none keeps a write log.
**Status:** VERIFIED (as a derivation over F1–F16)
**Evidence class:** derivation
**Evidence:** (1) F1, F9, F10, F11, F12, F14, F15; (2) F5, F9, F10, F11, F12, F14, F15; (3) F5, F10, F11 and S1 F21's counter-evidence (an allowlist is a route, not a content control); (4) F6, F10, F11, F14 (E2B `rules`, Modal `experimentalOutboundPolicy`, Vercel `transform`, microsandbox `secretEnv`); (5) F3, F4, and §8's per-backend reading.
**Retrieved:** derivation written 2026-10-26T04:26Z–04:40Z (heartbeat window)
**Counter-evidence:** Daytona's Tier 1–2 restriction and Docker's and Cloudflare's defaults show that deny-by-default is offered commercially, so (2) is a choice, not a constraint; isolation strength between gVisor and a microVM differs in attack surface, which this unit did not assess.
**Implication for the spec:** The contract normalises defaults (absent means deny, REQ-SEC-502) and enforcement reporting (REQ-SEC-501, REQ-SEC-503) rather than isolation. Fencing (REQ-SEC-511) and write sets (REQ-SEC-515) are Heniochos functions over provider primitives.
**Outline delta:** CONFIRMS OL-110 (adapt engines, own the contracts).

### F20 — Derivation: one provider interface covers local and remote backends if it separates the execution seam (`ExecHandle`), the lifecycle SPI (`SandboxProvider`), the declared capability record and the per-dimension probe, and renders S3's backend-neutral profile per backend

**Claim:** The audited interfaces each cover part of what Heniochos needs. Agents JS has a client/session split with optional methods (F17). Omnigent has a lifecycle-feature record (F18), and S1 a local probe reporting `full`/`partial`/`none`. S3 compiles one backend-neutral profile and admits a run only when the probe reports every dimension it uses (S3 F17, §4.8). R3 needs a `ComputeFence` (R3 §5.8), W1 needs placements (W1 §5.5), and K3 needs `pty` declared (K3 open question 13). An interface that keeps the seam authority-free (P6 F37), puts lifecycle and fencing in a separate SPI, and makes capability claims checkable by a probe meets all of these with one shape, for local OS sandboxes, local VMs and remote providers alike.
**Status:** VERIFIED (as a derivation)
**Evidence class:** derivation
**Evidence:** F16–F18; P6 F5, F37; S1 F26, REQ-SEC-110; S3 F5, F17, §3.7, §4.8; R3 §5.5, §5.8; W1 §5.5; K3 F18 and open question 13; U1 §5.1 (`/compute` subpath: `ExecHandle`, `SandboxLauncher`, `ComputeFence`).
**Retrieved:** derivation written 2026-10-26T04:26Z–04:40Z
**Counter-evidence:** a lowest-common-denominator interface can hide useful provider features (E2B fork, Modal directory snapshots); the capability record exposes them as optional features rather than hiding them.
**Implication for the spec:** §4.2–§4.6 (REQ-SEC-500, REQ-SEC-501).
**Outline delta:** EXTENDS A3 F2 (the Compute seam) with the SPI.

### F21 — Derivation: a remote placement reaches the broker in one of three ways, and only the control-channel relay works for every topology without a public endpoint

**Claim:** A remote sandbox's traffic can reach S4's broker (a) through a relay carried over the harness's authenticated control channel (measured, F7), (b) through a provider hook that sends traffic to an address the operator runs (E2B SOCKS5 tunnel, Vercel `forwardURL`, Daytona `outboundProxyUrl`, Modal sidecar, Cloudflare intercepts, Docker's host proxy, microsandbox's outbound proxy), or (c) not at all, with only the provider's own allowlist. Way (a) needs only outbound connections from the harness, which is what a local-first CLI has (Q-5). Way (b) needs a broker endpoint reachable from the provider's infrastructure (E2B rejects private addresses, F6), which a self-host server can offer and a laptop cannot without a public relay. Way (c) leaves the residuals of F5. In (a) and in E2B's transparent tunnel the provider's deny-all is the kernel-hop layer; Daytona's proxy is set through environment variables only and is not a layer by itself (F9).
**Status:** VERIFIED (as a derivation over F5–F7, F9–F12, F14, F15)
**Evidence class:** derivation
**Evidence:** F5, F6, F7, F9, F10, F11, F12, F14, F15; S4 §4.3 (route, tunnel and inspect modes), §4.4 (two layers per OS), F22 (the endpoint is a descriptor or socket the workload cannot change).
**Retrieved:** derivation written 2026-10-26T04:26Z–04:40Z
**Counter-evidence:** the relay depends on the provider's command channel staying up; a dropped channel stops all egress, which is fail-closed, but long downloads then fail; the relay process runs inside the untrusted VM, so it is a transport, not an enforcement point: enforcement stays in the provider's deny-all and in the broker.
**Implication for the spec:** §7 (REQ-SEC-506 to REQ-SEC-508).
**Outline delta:** EXTENDS S4 §4.4.

### F22 — Derivation: because no backend refuses an older client, the remote compute fence is "stop every workload process of the run's sandboxes, then confirm", and a takeover never shares a live sandbox with the stale holder's processes

**Claim:** R3 requires the new holder to stop the old holder's executions before recovering in-doubt effects (R3 F6, §5.5). Ledger fencing already refuses the stale holder's new dispatch markers (R3 §5.4), so what remains are in-flight calls, which are processes in the run's sandboxes. Killing them all, without telling stale from fresh, is sound when a sandbox serves one run (§4.9 rule 1). On E2B this is a sandbox kill (F3), or a filesystem-mode pause that drops processes and keeps the disk (F2). Elsewhere it is Modal's `terminate` (F10), Daytona's or Vercel's stop (F9, F11), Cloudflare's `destroy` (F12) or microsandbox's stop (F14). A tag-kill is a cheaper in-place variant whose soundness depends on the workload not escaping the tag (F3). When a backend cannot confirm termination, R3's fallback applies: wait for the attempt's recorded deadline.
**Status:** VERIFIED (as a derivation; the E2B arm is measured)
**Evidence class:** derivation; measured-spike (E2B arm)
**Evidence:** F2, F3, F9–F12, F14; R3 F6, §5.4, §5.5, §5.8 (`ComputeFence.stop(previous, { runId })`); Cloudflare documents that "`destroy()` stops the instance at once" (F12).
**Retrieved:** derivation written 2026-10-26T04:26Z–04:40Z
**Counter-evidence:** a provider-side retry of an already-accepted request (an SDK retrying a 502) could start a process after the fence; the confirm step (re-list processes or state) bounds this to the confirm window, not to zero.
**Implication for the spec:** §8 (REQ-SEC-511, REQ-SEC-512); OBS-R3-002 is satisfied for E2B and read from documentation for the others.
**Outline delta:** EXTENDS OL-112.

### F23 — Derivation: the harness belongs outside the sandbox in every topology Heniochos controls, because everything the harness holds is authority, and the vendors that put compute in a box keep the loop, approvals and credentials outside

**Claim:** The harness holds the decision point, the ledger writer, the budget guard, the broker's control channel and the run's grant set. A process inside the sandbox can read and use everything there (Cloudflare's security page; S3 F15), so a harness inside the box would hand those to the workload. Every audited vendor that separates compute keeps approvals and the loop outside (P6 F37), and so do the containerised hosts that box a whole agent (Docker Sandboxes keeps credentials and MCP on the host, F15; Cloudflare keeps credentials in the Worker, F12). The only placement that puts a harness in a box is hosting a foreign harness, which Heniochos cannot split (H1 REQ-HST-110; P8 F7). There the box governs a participant whose own loop Heniochos does not trust.
**Status:** VERIFIED (as a derivation)
**Evidence class:** derivation
**Evidence:** F12, F15; P6 F37; S3 F15 (twelve effect paths); S4 §3.1 (no API returns a secret); H1 REQ-HST-110; W1 §5.5 (placements); K7 §4.4 (placement follows trust).
**Retrieved:** derivation written 2026-10-26T04:26Z–04:40Z
**Counter-evidence:** a harness inside a remote VM avoids a round trip per tool call (Codex's in-process sandbox, P6 F16), and an all-in-the-box design is simpler to deploy; the measured round trip (about 100 ms per exec on E2B, F2) is small next to model latency (S4 F11: 0.45–7.0 s to first text).
**Implication for the spec:** §6 (REQ-SEC-521 to REQ-SEC-524).
**Outline delta:** CONFIRMS A3 F2 and P6 F37.

### F24 — Derivation: a portable write set for scoped restore is a before/after digest listing of the workspace computed inside the sandbox, with a live watch as the cheaper variant where a backend offers one

**Claim:** R3 restricts restore to paths the run's effects touched (R3 §4.7, F12). Typed file tools already know their paths (K3 `fs.write` scopes), but a shell command does not. A backend can report a shell command's paths with a live watch (E2B, F4), or Heniochos can compute them anywhere by listing `(path, size, mode, sha256)` under the workspace roots before and after the call and diffing. The listing costs O(workspace) per mutating call, and the diff names created, modified, deleted and mode-changed paths exactly, renames as delete plus create. The listing runs through the same `ExecHandle`, so it needs nothing from the provider.
**Status:** VERIFIED (as a derivation; the watch arm is measured on E2B)
**Evidence class:** derivation; measured-spike (watch)
**Evidence:** F4; R3 §4.6, §4.7, F12; K3 §6 (`fs.write` requirement scopes; pre-image digests for `edit`).
**Retrieved:** derivation written 2026-10-26T04:26Z–04:40Z
**Counter-evidence:** a large workspace (a `node_modules` tree) makes the listing slow; excluding regenerable directories from restore scope (declared in the manifest) and the provider watch both reduce it; writes outside the workspace roots are not covered (the profile denies most of them, S3 §4.8).
**Implication for the spec:** §8.3 (REQ-SEC-515).
**Outline delta:** none.

### F25 — Derivation: the manifest must be a content-addressed data document whose materialisation is an effect, so that the same workspace can be reproduced on any backend and identified in the plan digest

**Claim:** K7 makes the workspace manifest digest part of the plan digest (K7 §4.3; U1 `PlanBinding.sandbox.workspaceManifest`), and it requires definitions to be data only, with no code and no secrets (K7 §5.4). S4 forbids workspace files as a credential source and lists the credential-file patterns (S4 §3.3, §6 row 3). R3 treats every world change as a decided, recorded effect (R3 §3.3). A manifest that only describes the desired workspace (base, entries, mounts by reference, environment names, exclusions), and whose materialisation is one recorded effect with per-entry digests, meets all four. It also gives every backend the same input: a local backend copies or bind-mounts, a remote backend uploads or clones.
**Status:** VERIFIED (as a derivation)
**Evidence class:** derivation
**Evidence:** F17; K7 §4.3 rule 1, §5.4; U1 §5.1 (`RunSettingsSpec.sandbox.workspace`) and §5.2 (`sandbox.workspaceManifest` in the plan binding); S4 §3.3 ("Never a source: workspace files"), §6 rows 3–4; R3 §3.3; W1 §5.6 (`worker@1` worktree from a recorded base commit, secret files never copied); P4r1 F17 (Kilo copies `.env` into worktrees).
**Retrieved:** derivation written 2026-10-26T04:26Z–04:40Z
**Counter-evidence:** a bind-mounted local workspace (Docker's passthrough, S1's local backends) changes under the run without a materialisation step; the manifest then records the mount and its digest at bind time only.
**Implication for the spec:** §5 (REQ-SEC-516 to REQ-SEC-520).
**Outline delta:** EXTENDS A3 `sandbox` part ("workspace manifest").

## 3. The backend comparison (brief question 1)

Each cell cites the finding that holds its sources and marks its evidence: **(m)** measured in the spike, **(c)** read in published type declarations or code at a pin, **(d)** docs-only (official documentation or the vendor's pricing page; vendor claims about isolation are marked as such in the finding). "Not read" means the pages read did not cover the point.

| Dimension | E2B | Daytona | Modal | Vercel Sandbox | Cloudflare Sandbox (Containers) | microsandbox | Docker Sandboxes (`sbx`) |
|---|---|---|---|---|---|---|---|
| **Isolation boundary** | Firecracker microVM, own kernel; root in guest via `sudo` (m, d) [F1] | container class (namespaces, root inside) or VM class (own kernel) (d) [F9] | gVisor by default; VM runtime on request (d) [F10] | Firecracker microVM, own kernel; root (d) [F11] | container inside a Firecracker microVM; processes have root's capabilities (d) [F12] | libkrun microVM on KVM, Apple hypervisor or WHP; local (d) [F14] | microVM per sandbox, local or Docker cloud; agent has `sudo` and a private Docker engine (d) [F15] |
| **Isolation class (§4.3)** | `microvm` | `container` or `microvm` by class | `gvisor` or `microvm` | `microvm` | `microvm` | `microvm` | `microvm` |
| **Egress default** | open (m, c) [F5] | open on Tiers 3–4; restricted with essential services on Tiers 1–2 (d) [F9] | open to public IPs (d) [F10] | `allow-all` (d) [F11] | **Internet off** (`enableInternet: false`) (d) [F12] | public Internet; private, host, loopback, link-local and metadata blocked (d) [F14] | **all TCP denied**, UDP off (d) [F15] |
| **Egress controls** | deny-all; IP/CIDR and domain allowlists (SNI on 443, `Host` on 80); allowlisted names pinned to their real destination (m); DNS and the resolver's address open under a domain list (m, d); SOCKS5 tunnel on the host, fail-closed (c) [F5, F6] | block-all, IPv4 CIDR list (≤ 10), domain list (≤ 100), mutually exclusive; outbound proxy through `HTTP_PROXY` only (d) [F9] | block, CIDR list, SNI domain list with Modal's own resolution; DNS open unless blocked; sidecar proxy (d, c) [F10] | `deny-all` incl. DNS; SNI domain lists (fronting possible); CIDR lists leave DNS open; `forwardURL` and `transform` with TLS termination (d, c) [F11] | intercepts in the controller Worker for hostnames, globs, IPs, CIDRs; other DNS lookups time out with Internet off (d) [F12] | default-deny policies with domain and CIDR rules, DNS filtering, TLS interception, outbound proxy (d) [F14] | host-side proxy enforcing allow rules; internal resolver enforces policy (d) [F15] |
| **Credentials** | header `rules` whose values E2B receives; workload-identity tokens (c) [F6] | credentials in the outbound proxy URL (d) [F9] | `experimentalOutboundPolicy` with secrets resolved outside (c) [F10] | `transform` injects credentials (d) [F11] | outbound handler in your Worker adds them (d) [F12] | `secretEnv` placeholder substituted on the host (d) [F14] | sentinel replaced by the host proxy (d) [F15] |
| **Snapshots** | pause/resume (memory or filesystem); persistent snapshots (full or filesystem); fork (m, c) [F2] | containers: stop/start, archive, cold snapshot; VMs: pause/resume, hot snapshot, fork (d) [F9] | filesystem (30 d), directory (30 d), memory (alpha, 7 d, terminates the source) (d) [F10] | filesystem snapshot on every stop (persistent default); explicit snapshots (d) [F11] | `snapshotContainer` filesystem only (beta, 30 d); directory backups to R2 (d, c) [F12] | disk and full snapshots, fork, generations (local) (d) [F14] | VM persists until `sbx rm`; no snapshot API in the pages read (d) [F15] |
| **Mounts** | team volumes at a path (c: `npm:e2b@2.56.0:package/dist/index.d.ts#L9314-L9321`) | volumes; external storage (d) [F9] | Volumes; cloud bucket mounts (c: `npm:modal@0.11.1:package/dist/index.d.ts#L10061-L10065`) | Drives (beta); FUSE object-store mounts (d) [F11] | S3/R2 mounts and backups through gateways, no credentials in the container (c) [F12] | named volumes, bind, tmpfs, disk images (d) [F14] | workspace passthrough at the same host path, or a private clone; shared skills store (d) [F15] |
| **Ports** | per-port sandbox URL (`getHost`); `allowPublicTraffic` (c: `npm:e2b@2.56.0:package/dist/index.d.ts#L8998-L9003`) | preview URLs with tokens or signed URLs; SSH; VPN (d) [F9 page index] | encrypted, H2 and unencrypted tunnels; inbound CIDR allowlist (not on unencrypted tunnels); connect tokens (d, c) [F10] | exposed ports are public URLs (d) [F11] | `getTcpPort` from the Durable Object; previews through the Worker (d) [F12] | published ports (d) [F14] | not read |
| **Lifecycle** | timeout ≤ 1 h Hobby / 24 h Pro; pause kept indefinitely; kill; list by metadata (m, c, d) [F1–F3] | persistent by default; auto-stop, archive, auto-delete, ephemeral (d) [F9] | 5 min default, ≤ 24 h; idle timeout; tags (≤ 10) and list; `terminate` = SIGKILL (d, c) [F10] | 5 min default timeout; session ≤ 45 min Hobby / 24 h Pro; tags; resume by name (d) [F11] | Durable Object owns the instance; inactivity ≤ 6 h; `destroy`; main-process exit stops it (d) [F12] | create, stop, restart; detached sandboxes outlive the Node process (d) [F14] | persists until `sbx rm`; stop and restart keep the VM (d) [F15] |
| **Takeover / kill-by-run (OBS-R3-002)** | list by metadata + kill, 6/6; tagged-process kill in place; no generation fence (m) [F3] | not read beyond lifecycle | list by tags + `terminate` (d) [F10] | tags + stop (d) [F11] | single Durable Object per name: `start()` throws when running; `destroy` (d) [F12] | by name + stop (d) [F14] | by name + `sbx rm` (d) [F15] |
| **Per-run write log** | none; live recursive `watchDir` reported every touched path (m) [F4] | not in the pages read | not in the pages read | not in the pages read | not in the pages read | not in the pages read | not in the pages read |
| **PTY** | `Pty` API (c: `npm:e2b@2.56.0:package/dist/index.d.ts#L5416-L5430`) | PTY sessions (d) [F9 page index] | `pty` option on the entrypoint (c: `npm:modal@0.11.1:package/dist/index.d.ts#L10066-L10068`) | `exec --interactive --tty` (d) [F11 concepts page] | terminal over a WebSocket (d) [F12 llms index] | SSH/SFTP (d) [F14] | interactive agent session (d) [F15] |
| **Cost (list)** | vCPU $0.000014/s; RAM $0.0000045/GiB-s; Hobby $100 one-time credit; Pro $150/month (d) [F1, F8] | vCPU $0.0504/h; memory $0.0162/GiB-h; storage $0.000108/GiB-h; $200 free compute (d) [F9] | sandbox CPU $0.00003942 per physical core-s; memory $0.00000667/GiB-s; Starter $30/month credit (d) [F10] | Active CPU $0.128/h; memory $0.0212/GB-h (Pro); Hobby quotas (d) [F11] | Workers Paid $5/month; CPU $0.000020/vCPU-s active; memory $0.0000025/GiB-s (d) [F12] | free (local resources) (d) [F14] | `sbx` and local compute free; cloud pay-as-you-go (d) [F15] |
| **Licence** | SDK MIT; `e2b-dev/E2B` and `e2b-dev/runtime` Apache-2.0 (self-host; no SOCKS5 tunnel there) (c, d) [F6] | server private since June 2026 (archived repo AGPL-3.0); SDKs Apache-2.0; CLI AGPL-3.0 (d) [F9] | SDK Apache-2.0; service proprietary (c) [F10] | SDK Apache-2.0; service proprietary (c) [F11] | `@cloudflare/sandbox` Apache-2.0; `@cloudflare/computer` MIT; platform proprietary (c) [F12, F13] | Apache-2.0 (runtime and SDK) (d) [F14] | proprietary ("All rights reserved"); CLI free incl. commercial use (d) [F15] |
| **Exercised here** | yes (Hobby; 27 sandboxes) | no (no account, Q-17) | no | no | no | no (new system software) | no (legacy plugin only; help read) |

**Reading the table.**
- The isolation row is nearly uniform. The variables that matter for Q-41 are the egress default, what a domain allowlist actually controls, and where credentials live.
- Two backends (Cloudflare, Docker) already implement S4's shape: deny by default, egress through a controller, credentials outside.
- The fence and write-log rows are the ones Heniochos builds itself (§8).
- Licence: E2B and microsandbox are the self-hostable open stacks. Daytona's server closed in June 2026. Docker Sandboxes is proprietary, so it can only be an external executable.

## 4. Part S2-A — the `sandbox` contract and the provider interface

### 4.1 Responsibility and boundary

- **Owns** (K7 §7.1 provisional ownership, **confirmed**; K7 open question 9):
  - the `ExecHandle` seam (exec, files, snapshot and restore, PTY and ports where declared, close), refining A3's seed;
  - the `SandboxProvider` service-provider interface every backend implements, local or remote;
  - the capability record and the per-dimension probe;
  - rendering of S3's backend-neutral `SandboxProfile` into backend controls (S1's per-OS renderers are the local implementations);
  - the lifecycle, snapshot kinds and write sets, and `ComputeFence` for sandboxes;
  - the `sandbox.*` ledger events and the conformance kit.
- **Does not own:**
  - grants, the compile step and the enforceability check (S3);
  - the broker, egress policy and custody (S4);
  - placements and the Spawner (W1);
  - the hosting ABI and participant launchers (H1);
  - the effect lifecycle, leases and recovery (R3);
  - the native helper's protocol (L1);
  - the Linux measurements (S1r1);
  - package boundaries (U1, which keeps `ExecHandle`, `SandboxLauncher` and `ComputeFence` in `contracts/compute`).
- **Boundary rule.**
  - The sandbox enforces only the profile it was given and decides nothing (P6 F37; P6 REQ-POS-623).
  - Every operation that changes the world arrives through `ExecHandle` after the decision point permitted it and the effect gate recorded the intent (K3 §4 boundary rule).
  - The provider SPI is for the control plane only. No handle to it is ever passed to a workload.

### 4.2 Alternatives considered

| Option | Precedent | Verdict |
|---|---|---|
| Use the Agents JS `SandboxClient`/`SandboxSession` as the contract | F16, F17; P6 F5 | **Shape adopted** (client/session split, serialisable state, typed snapshot specs); **not adopted as is**: every method is optional, so capabilities are discovered at run time, and network policy is dropped for three of five hosted clients (F16) |
| An operational capability record (lifecycle features only) | Omnigent (F18) | **Extended**: kept as the `features` half; an `enforcement` half per dimension is added and probed (F20) |
| A vendor execution ladder as the tier model | Cloudflare Think / `@cloudflare/computer` (F13; P7 F6) | **Rejected**: tiers come from the C0–C4 plan; isolation is a declared class per backend |
| Implement the Codex `exec-server` protocol as the Heniochos wire protocol | P6 F25, F36; P6 open question 2 | **Deferred to C2**, as H1 decided for vendor-hosted modes (H1 §3.2 row E): its schema was not read here and its stability is unknown; the Heniochos RPC keeps the same shape (process and filesystem calls over an outbound connection) so an adapter stays possible |
| Depend on Codex's Rust `linux-sandbox` and `network-proxy` crates | P6 open question 5 | **Reference designs only**: the local enforcement path is S1's (bubblewrap, seccomp, Seatbelt) behind L1's exec-boundary helper, and the broker is S4's Node process; Codex's crates are Apache-2.0 and may be read for design, never linked into the harness process (L1 REQ-PLAT-108) |
| Integrate srt as the local backend versus compiling over primitives (S3 §9.5, S1 open question 5) | S1 F1–F7; FND-S1-001 | **Either, behind the renderer**: srt is acceptable only as a renderer target that receives a complete profile with every field set (S3 §9.5), because its library defaults are open; the choice is the local backend's (X3 with L3), and the contract is indifferent |
| **Chosen:** `ExecHandle` (seam) + `SandboxProvider` (SPI) + capability record with a probed enforcement half + profile renderer + `ComputeFence` | F20 | **Adopted** |

### 4.3 Isolation classes and what each placement requires

| Class | Boundary | Examples | May host |
|---|---|---|---|
| `microvm` | own kernel, hypervisor | E2B, Vercel, Cloudflare, Docker Sandboxes, Daytona VM, Modal VM, microsandbox | everything, including hosted participants and untrusted components |
| `gvisor` | user-space kernel intercepting syscalls | Modal default | everything at C1; a placement may require `microvm` |
| `container` | shared host kernel, namespaces, cgroups | Daytona container class; a local Docker backend | only with P5 REQ-POS-522's lockdown (non-root, read-only root, all capabilities dropped, no network unless granted); never for a placement whose definition requires a VM |
| `os-sandbox` | the local kernel's own mechanisms (Seatbelt; bubblewrap, seccomp, Landlock) | S1's macOS and Linux backends | the C0 default for agent-spawned commands (Q-41); hosted participants per H1 F1 |
| `isolate` | V8 isolate with capability bindings | Cloudflare Dynamic Workers (F13; P7 F5) | code-mode cells and JavaScript tools; never an `exec` of arbitrary binaries |
| `emulated` | an interpreter that emulates a shell | `just-bash` (F13) | read-only shell-like tools; never counted as OS confinement |
| `none` | host process | Agents JS `unix_local` (P6 F6) | nothing; only through the per-call `sandbox.weaken{mode:'none'}` grant (Q-41, S3 §4.8) |

A placement declares a minimum class, and the provider's class must meet it. Otherwise the spawn or run is refused `placement_unavailable` (W1 §5.5), never downgraded (REQ-SEC-504).

### 4.4 The capability record and the per-dimension probe

```ts
// contracts/compute — data only; versioned; one per backend build, digest recorded at admission
interface SandboxCapabilities {
  schema: 'heniochos/sandbox-capabilities@1'
  backend: { id: BackendId; version: string; provider?: 'e2b' | 'daytona' | 'modal' | 'vercel' | 'cloudflare' | 'microsandbox' | string
             location: 'local' | 'remote'; licence: SpdxId | 'proprietary' }
  isolation: IsolationClass                                       // §4.3; per sandbox class where the provider has several
  enforcement: {                                                  // what the backend CLAIMS; the probe re-checks each at admission
    fsRead:  { roots: boolean; denyBelowRoot: boolean }           // S3 open question 12: can reads be denied below a readable root?
    fsWrite: { roots: boolean; protectedPaths: boolean }          // S1 REQ-SEC-104 (config, hooks, VCS) under writable roots
    net: { denyAll: boolean; brokerHop: 'loopback' | 'unix' | 'relay' | 'provider-tunnel' | 'none'
           providerAllowlist?: { domains: 'sni' | 'sni+host' | 'none'; destinationPinned: boolean; dnsOpenUnderDomainList: boolean } }
    proc: { killTree: boolean; noNewPrivs: boolean | 'n/a-vm' }
    env:  { allowlistOnly: boolean }                               // S1 REQ-SEC-108
  }
  features: {                                                     // the Omnigent-like half (F18): lifecycle, not authority
    snapshot: SnapshotKind[]                                      // §4.7
    pause: ('full' | 'filesystem')[]; fork: boolean
    writeSet: 'live-watch' | 'digest-diff'                        // §8.3; digest-diff is always available
    fence: 'kill-sandbox' | 'filesystem-pause' | 'stop' | 'destroy' | 'process-group'   // §8.1
    pty: boolean; ports: 'none' | 'authenticated-url' | 'public-url' | 'tcp-from-controller'
    mounts: ('volume' | 'bucket-gateway' | 'bind')[]; tags: { max: number; listable: boolean }
    lifetime: { maxMs?: number; idleMs?: number; survivesController: boolean }
  }
  custody: { providerHeldSecrets: boolean; providerCanSeeTraffic: 'none' | 'metadata' | 'plaintext-where-terminated' }
}
type IsolationClass = 'microvm' | 'gvisor' | 'container' | 'os-sandbox' | 'isolate' | 'emulated' | 'none'
type SnapshotKind = 'fs' | 'full' | 'dir' | 'archive'

interface ProbeReport {                                           // refines S1 REQ-SEC-110 (full/partial/none) to per dimension
  backend: BackendId; capabilitiesDigest: Digest; at: Instant
  dimensions: Record<'fsRead' | 'fsWrite' | 'net' | 'proc' | 'env' | 'pty' | 'snapshot' | 'fence', 'enforced' | 'partial' | 'none'>
  facts: Record<string, string>                                   // kernel, Landlock ABI, guest kernel, provider sandbox size …
  netEffective?: ProviderNetworkReadback                          // §4.5 rule 3: what the provider says it applied
}
```

**Rules.**
1. **Claims are checked.** The probe runs at admission under the run's real profile: a no-op under that profile (S1 REQ-SEC-110) plus one probe per dimension the profile uses (write outside the roots, a protected path, a denied read, direct egress, egress to a denied name, DNS). A dimension whose probe fails is reported `none`, whatever the record claims. S3's enforceability check uses the report, not the record (S3 REQ-SEC-216).
2. **Per dimension, not per backend.** A partial dimension refuses only the profiles that use it. An example is reads that cannot be denied below a readable root.
3. **Cost.** The probe adds about 1 s per remote sandbox (six commands at a median of 97 ms on E2B, F2) and about 10 ms locally (S1 F22).

### 4.5 Rendering the profile on a remote backend

S3 §4.8 compiles a backend-neutral `SandboxProfile` (read roots, write roots, network: none or the broker hop, process defaults) plus per-authorization extensions. A remote renderer maps it as follows:

| Profile dimension | Remote rendering | If the backend cannot render it |
|---|---|---|
| network `none` | provider deny-all at creation, before the first exec (E2B `denyOut: [0.0.0.0/0]`, Modal `blockNetwork`, Vercel `deny-all`, Cloudflare `enableInternet: false`, Daytona `networkBlockAll`) | refuse `unenforceable_bound` |
| network = broker hop | deny-all plus the relay over the control channel (§7.2); or a provider tunnel to a reachable broker endpoint (§7.3) | refuse |
| write roots | the VM boundary protects the host; inside the VM the workspace is writable and everything else is the provider's image. Protected paths under writable roots (S1 REQ-SEC-104) are re-created as read-only mounts or owned by root where the backend allows, otherwise reported `partial` | `partial` refuses profiles that rely on protected paths |
| read roots / forbids | the VM holds only what the manifest put there (§5). A read-forbid on a host path is enforced by construction, because the path is never materialised. A forbid on a materialised path needs a guest-side mechanism, otherwise `partial` | refuse the forbid pair (S3 `unenforceable_forbid`) |
| environment | the provider's per-command environment, from the allowlist only; never the harness's environment (S4 §6 row 2) | refuse |
| process | kill tree through the provider; the VM is the PID boundary | — |

**Rules.**
1. **Absent means deny everywhere.** A provider whose default is open (E2B, Modal, Vercel, Daytona Tier 3+, microsandbox) is created with its deny control set in the same creation call. A backend that can only apply policy after creation keeps the sandbox unusable (no exec) until the read-back confirms it (REQ-SEC-502).
2. **No silent no-op.** An adapter implements every policy dimension its provider supports or declares it `none`. A setter that would be a no-op is a refusal (FND-P7-006; S4 F7; P7 REQ-POS-811; REQ-SEC-503).
3. **Read back.** After applying network policy, the adapter reads the effective configuration back (E2B `getInfo` network fields, Modal sandbox info) and compares it with what it rendered. A mismatch is a refusal. This catches the E2B behaviour where an update that omits `egressProxy` silently stops tunnelling (F6).

### 4.6 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// contracts/compute — the seam (A3 seed refined; RPC-able: every call is a request/response or a stream, no shared memory)
interface ExecHandle {
  readonly placement: PlacementId; readonly capabilities: Digest; readonly probe: ProbeReport
  exec(cmd: Command, o: ExecOptions): Promise<ExecResult>                        // argv preferred; K3 §6.4
  start(cmd: Command, o: ExecOptions & { stdin?: boolean }): Promise<ProcHandle> // background; C1
  readFile(p: WorkspacePath, o?: { maxBytes?: number }): Promise<Bytes>
  writeFile(p: WorkspacePath, b: Bytes, o?: { mode?: number; expectPre?: Digest }): Promise<{ post: Digest }>
  list(p: WorkspacePath, o?: { recursive?: boolean; digests?: boolean }): AsyncIterable<FileEntry>   // also the digest-diff source (§8.3)
  snapshot(kind: SnapshotKind, o?: { name?: string }): Promise<SnapshotRef>      // kind must be in capabilities.features.snapshot
  pty?(o: PtyOptions): Promise<PtyHandle>                                        // only when the probe says pty: 'enforced'
  exposePort?(port: number, o: { auth: 'token' | 'none' }): Promise<PortEndpoint>  // a decided effect (§4.10 rule 4)
  close(): Promise<void>
}
interface ExecOptions { authorization: AuthorizationRef; env: Record<string, string>; cwd?: WorkspacePath
  timeoutMs: number; stop: 'hard' | 'cooperative'; signal?: AbortSignal; fence: Fence; writeSet?: 'watch' | 'diff' | 'none' }
interface ExecResult { exit: number | { signal: string } | 'killed'; stdout: Stream; stderr: Stream; writeSet?: WriteSet; ms: number }
interface WriteSet { method: 'live-watch' | 'digest-diff' | 'typed'; created: Path[]; modified: Path[]; deleted: Path[]; modeChanged: Path[] }

// contracts/compute — the provider SPI (control plane only)
interface SandboxProvider {
  readonly capabilities: SandboxCapabilities
  create(req: CreateRequest): Promise<SandboxSession | Refusal>                 // renders the profile; deny-all applied in the same call
  resume(ref: SessionRef, o: { fence: Fence }): Promise<SandboxSession | Refusal>
  list(by: { run?: RunId; placement?: PlacementId; principal?: PrincipalId }): AsyncIterable<SessionRef>   // tags or metadata (§8.1)
  fence: ComputeFence                                                            // R3 §5.8
  deleteSnapshot(ref: SnapshotRef): Promise<void>
}
interface CreateRequest {
  run: RunId; placement: PlacementId; principal: PrincipalId; fence: Fence
  profile: SandboxProfile                                                        // S3 §4.8: base + per-authorization extensions
  manifest: { ref: Digest; doc: WorkspaceManifest }                              // §5
  egress: EgressAttachment                                                       // §7: relay | provider-tunnel | provider-only (weaker) | none
  limits: { lifetimeMs: number; idleMs?: number; size?: { vcpu: number; memoryMiB: number } }
  tags: Record<string, string>                                                   // heniochos.run, .placement, .fence, .principal (REQ-SEC-512)
}
interface SandboxSession { ref: SessionRef; handle: ExecHandle; probe: ProbeReport
  pause(mode: 'full' | 'filesystem'): Promise<void>; kill(): Promise<void>; state(): Promise<'running' | 'paused' | 'stopped' | 'gone'> }
interface SessionRef { backend: BackendId; providerId: string; run: RunId; placement: PlacementId; fence: Fence; region?: string }   // never a provider credential (REQ-SEC-528)
interface ComputeFence { stop(previous: LeaseHolder, scope: { runId: RunId }): Promise<{ stopped: number; confirmed: boolean } | { unsupported: true }> }
interface SnapshotRef { backend: BackendId; kind: SnapshotKind; providerId: string; manifest: Digest; principal: PrincipalId
  erasureScope: ScopeId; expiresAt?: Instant; terminatesSource?: boolean }
```

**Standalone-adoption story (Q-20).** A hand-rolled loop that adopts only `@scope/sandbox` and one backend satellite:

```ts
import { createSandbox } from '@scope/sandbox'
import { e2b } from '@scope/sandbox-e2b'                       // vendor SDK as an optional peer (U1 P1)
const box = await createSandbox({ provider: e2b({ size: 'default' }), profile: { network: 'none', writeRoots: ['/workspace'] },
                                  manifest: './workspace.yaml' }, {})                   // no decide: every weakening is refused (Q-41)
const r = await box.exec({ argv: ['pnpm', 'test'] }, { timeoutMs: 120_000 })
await box.close()                                                                       // kill + verified sweep (REQ-SEC-513)
```

- **What it gets.** A probed capability report, deny-all egress applied at creation, the manifest materialised and recorded in the sink if one is passed, kill-on-close with a verified sweep, and a write set per call.
- **What it loses without other parts.** No grants (the profile is the adopter's), no broker (network `none`, or an egress attachment the adopter supplies), and no ledger fencing (`ComputeFence` still works on demand).
- **Conformance.** The `sandbox` kit (K7 S0–S4, S6) runs the spike's probe set against any backend: lifecycle, the per-dimension probes, the fence probe and the teardown sweep (REQ-SEC-530).

### 4.7 Snapshot kinds

| Kind | What it holds | Restore | Backends (§3) | Used for |
|---|---|---|---|---|
| `fs` | the writable root filesystem | a new sandbox boots from disk; processes restart | E2B, Daytona (cold), Modal, Vercel, Cloudflare, microsandbox (disk) | R3 per-call workspace snapshots (C1); worker base images; resume after takeover |
| `full` | disk plus memory and processes | resumes execution | E2B (pause or persistent), Daytona VM (hot), Modal (alpha; terminates the source), microsandbox (full) | warm forks (W1 forks of a prepared workspace); never a recovery primitive, because it resurrects the stale holder's in-flight processes |
| `dir` | one directory | mounted into a running sandbox | Modal; Cloudflare directory backups | manifest base layers |
| `archive` | a portable tar of the workspace roots | hydrated into any backend | all, through `ExecHandle` (the Agents JS fallback, F16) | cross-backend moves, local ↔ remote |

**Rules.**
1. A snapshot reference records its kind, the backend, the manifest digest, the principal and the erasure scope (R2, Q-48).
2. A restore happens only for the same principal and erasure scope. Captured content in a snapshot is erased with its scope: erasing a conversation deletes its provider snapshots (REQ-SEC-514).
3. A `full` snapshot taken or resumed after a takeover is refused for recovery, because it restores processes that the fence stopped (§8.1).

### 4.8 Data model and ledger events

All kinds are durable, family `sandbox` (U1 `contracts/compute` payloads), retention `audit`. Bodies carry ids, digests, counts and enforcement facts, never file contents, environment values or provider credentials.

| Kind | When | Body (abridged) |
|---|---|---|
| `sandbox.session.created` | after create and policy read-back | backend, providerId, placement, fence, isolation, capabilities digest, size, lifetime, egress attachment, tags |
| `sandbox.probe.recorded` | after the probe | per-dimension result, facts, `netEffective` digest |
| `sandbox.workspace.materialized` | after §5.4 | manifest digest, per-entry digests, excluded paths count |
| `sandbox.snapshot.taken` / `.deleted` | each | kind, providerId, manifest digest, expiresAt |
| `sandbox.session.paused` / `.resumed` | each | mode, fence |
| `sandbox.fence.applied` | takeover (R3 §5.3) | previous fence, method, stopped count, confirmed, duration |
| `sandbox.session.killed` | kill or teardown | reason: `run-closed`, `fence`, `cap`, `error` |
| `sandbox.residue.found` | teardown sweep finds survivors | providerIds, states (REQ-SEC-513) |
| `sandbox.port.exposed` | `exposePort` | port, auth, endpoint host (no token) |

Exec calls themselves are effects (R3) whose results carry the `WriteSet`. The sandbox adds no event per exec beyond the effect's own events. (REQ-SEC-527)

### 4.9 State transitions (one remote sandbox)

```mermaid
stateDiagram-v2
  [*] --> Creating: create(profile, manifest, egress, tags)
  Creating --> Refused: deny-all not applicable / read-back mismatch / class below placement minimum
  Creating --> Probing: provider sandbox exists, network read back = rendered
  Probing --> Refused: a dimension the profile uses is 'none' (kill + sweep)
  Probing --> Materializing: probe recorded
  Materializing --> Ready: manifest materialized (sandbox.workspace.materialized)
  Ready --> Ready: exec / start / files (effects, each with a write set)
  Ready --> Paused: pause(full | filesystem)
  Paused --> Ready: resume(fence) — 'full' only if no takeover happened since the pause
  Ready --> Fenced: ComputeFence.stop (takeover)
  Paused --> Fenced: ComputeFence.stop (takeover)
  Fenced --> Ready: new holder resumes from fs state (fence n+1)
  Fenced --> Killed: kill-sandbox fence
  Ready --> Killed: close / run end / cap / lifetime expiry
  Killed --> Swept: list by run tag = empty; snapshots deleted unless retained
  Refused --> Swept
  Swept --> [*]
```

**Rules.**
1. **One run, one sandbox.** A remote sandbox serves one run, or one child run for a non-shared placement. It is never reused across runs, principals or erasure scopes, except as a restore from a snapshot under the same principal and scope (REQ-SEC-505). Cloudflare's security page draws the same line ("The sandbox is therefore the smallest unit of trust", F12).
2. **Lifetime always set.** The provider-side lifetime is always set, to the run's lease horizon plus a margin (E2B kills at expiry even if the harness died, sheet §3). This bounds orphans without the harness.
3. **Teardown verified.** The sweep lists by the run tag in every state, including paused (F2), kills, re-lists until empty and deletes the run's snapshots unless policy retains them. Survivors are recorded as `sandbox.residue.found` and retried by the next sweep (REQ-SEC-513).
4. **Ports are effects.** Exposing a port is a decided effect, and endpoints default to authenticated. Vercel's exposed ports are public URLs (F11), so a backend with only public URLs refuses `auth: 'token'` and needs an explicit grant (REQ-SEC-526).

### 4.10 Producers and consumers

- **Producers:** backend satellites (`sandbox-local` for S1's renderers and L1's helper, `sandbox-e2b`, `sandbox-modal`, `sandbox-vercel`, `sandbox-daytona`, `sandbox-cloudflare` through a Worker bridge, `sandbox-microvm` for microsandbox at C2).
- **Consumers:**
  - `tools` uses every file and command tool through `ExecHandle` (K3);
  - `effects` uses write sets, snapshots and `ComputeFence` (R3);
  - `authority` uses the probe report for the enforceability check (S3);
  - `egress` receives the attachment and the relay endpoint (S4);
  - `subagents` places children (W1);
  - `hosting` uses `SandboxLauncher` for the participant box (H1);
  - `compose` records the backend and the manifest digest in the plan (K7);
  - `budget` takes sandbox seconds times size as usage (§4.13).

### 4.11 Failure and recovery

| Failure | Behaviour |
|---|---|
| Provider API unreachable at create | refuse `enforcement_unavailable` (cause `infrastructure`); retry policy is K1's |
| Control channel drops mid-call | the effect settles per R3 (in doubt for classes above `observe`); egress over the relay stops (fail-closed, F21); the session is resumed by `SessionRef` with the same fence, or fenced if the lease moved |
| Harness crash | the provider lifetime bounds the orphan; on restart the recovering holder lists by run tag and fences (§8.1) |
| Probe regression mid-run (a provider changes behaviour) | the next admission refuses; a running session's policy is read back on every `updateNetwork` |
| Snapshot expired (Modal 7 d memory, Cloudflare 30 d) | restore refused `snapshot_expired`; fall back to `archive` if recorded |
| Teardown leaves residue | `sandbox.residue.found`; next sweep; budget keeps charging until gone |

### 4.12 Authority and security obligations

1. No credential is ever sent into a remote sandbox: not in its environment, its files, its command lines or its mount configuration (S4 §6; CONVENTIONS §9.3 for the spike) (REQ-SEC-510).
2. Provider API credentials live in the broker process's custody like any `service-token` (S4 §3.3). The provider SDK runs in the control plane, and `SessionRef` never contains a credential (REQ-SEC-528; F16).
3. The sandbox's outputs (stdout, files, port responses) are untrusted content, captured through R2's redactor (S4 §6 row 17) and labelled by S5.
4. Every extension-started process runs under the run's compiled profile on whatever backend the run uses (S6 F1, REQ-SEC-300). On a remote backend that means inside the run's sandbox, never in the control plane.

### 4.13 Resource expectations

- **Remote per sandbox** (E2B, measured, provisional): create about 0.3 s; probe about 1 s; exec about 0.1 s per call; pause or snapshot about 0.2–0.35 s; filesystem restore about 1.5 s.
- **Cost per sandbox-hour at default size:** E2B 2 vCPU and 512 MiB, about USD 0.109; Daytona at equal size, about USD 0.109; Modal one physical core and 0.5 GiB, about USD 0.154 (non-preemptible); Cloudflare and Vercel charge active CPU only, plus provisioned memory (§3).
- **Metering.** The adapter meters `sandbox_seconds × size` at list price into `budget` (T3's usage vocabulary), with caps on concurrent sandboxes and lifetime (REQ-SEC-529).
- **Local:** S1's figures (about 10 ms per spawn on macOS).

### 4.14 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-S2-1 | On one remote backend, create → probe → materialise → exec → snapshot (`fs` and `full`) → restore → kill → verified empty sweep, N ≥ 3 | live-executed (met for E2B, sheet §6.1) | C1 |
| AC-S2-2 | A profile with network `none` on a provider whose default is open yields a sandbox where direct egress, DNS and the resolver address are all refused before the first workload exec | live-executed for direct egress and DNS (E2B deny-all, sheet §6.3); the resolver address under deny-all was not probed separately | C1 |
| AC-S2-3 | A backend fixture whose policy setter is a no-op, or whose read-back differs, is refused at admission | fixture-verified | C1 |
| AC-S2-4 | The kit's probe set reports per dimension and S3's enforceability check refuses a profile that uses a `none` dimension | fixture-verified | C0 (local), C1 (remote) |
| AC-S2-5 | `ExecHandle` runs over the RPC transport against a remote backend with only outbound connections from the harness | live-executed (met in spirit by the relay and control channel, sheet §6.4) | C1 |

### 4.15 Tier hypothesis, build round and theses

- **C0:** the contract (`ExecHandle`, capability record, probe, renderer interface, `ComputeFence`), S1's local backends and the conformance kit's local arm.
- **C1:** remote backends (E2B first, because it is open source, self-hostable and measured here), the relay, snapshots `fs` and `full`, write sets, and the remote fence.
- **C2:** the local VM backend (microsandbox behind the exec boundary; S3's fallback order), the Codex `exec-server` adapter, Cloudflare through a Worker bridge.
- **Build round:** after the C0 live core; the E2B adapter is the first remote round.
- **Theses:**
  - T2 **supports**: every backend can be forced to deny-by-default at creation, and the probe catches a provider that does not comply (F5, F19).
  - T7 **supports**: the provider SPI adopts standalone with one satellite (§4.6).
  - T9 **supports** for remote backends: the remote control plane is ordinary TypeScript over provider SDKs, with no native code; the VM boundary replaces the native helper.
  - T10 **supports**: a remote leg costs about a cent per run (sheet §9).

## 5. Part S2-B — the workspace manifest (brief question 2)

### 5.1 Responsibility and boundary

- **Owns:**
  - the `heniochos/workspace-manifest@1` document: the desired starting workspace of a placement, backend-neutral;
  - its validation, canonical digest and exclusion defaults;
  - the materialisation effect;
  - the worktree entry that W1's `worker@1` uses.
- **Does not own:**
  - the definition envelope and plan digest (K7);
  - content-addressed storage of blobs and archives (R2);
  - the credential-file pattern list (S4 §6 row 3, `heniochos/credential-files@1`, which the manifest imports);
  - merge-back of a child's changes (W1 `merge_agent_changes`, §6.2 of W1);
  - snapshots as stored objects (§4.7).
- **Where it sits.** `RunSettingsSpec.sandbox.workspace` (U1 §5.1) becomes `Ref<'workspace-manifest'>`, and the plan binding records its digest (`sandbox.workspaceManifest`, K7 §4.3, U1 §5.2). Changing any entry changes the plan digest.

### 5.2 Alternatives considered

| Option | Precedent | Verdict |
|---|---|---|
| Agents JS `Manifest` as is | F17 | **Entry vocabulary adopted**; credentials in typed mounts, the missing digest and base, and the missing exclusions are not |
| A container image as the only workspace description | Modal, E2B templates, Docker images (§3) | **Kept as `base`** only: an image does not describe per-run content and cannot exclude secret files from a source tree |
| Copy the host workspace wholesale (bind mount or full copy) | Docker's passthrough (F15); Kilo copies `.env` into worktrees (P4r1 F17) | **Bind kept for local backends**, with excluded paths compiled into read forbids; **wholesale copy rejected** for remote backends and worktrees |
| Ad hoc per-backend setup scripts | provider templates | **Rejected**: not data-only (K7 §5.4), so not identified in the plan |
| **Chosen:** a data-only, content-addressed manifest with a base, typed entries, mounts by reference, environment names, default exclusions, and one materialisation effect | F17, F25 | **Adopted** |

### 5.3 The document (`heniochos/workspace-manifest@1`)

```ts
// contracts/compute — data only (K7 §5.4): no code, no expressions, no secret values; canonical JSON, digested with R2's primitive
interface WorkspaceManifest {
  schema: 'heniochos/workspace-manifest@1'
  root?: AbsPath                                    // default: '/workspace' on remote backends; the run's workspace directory locally
  base?: { image?: ImageRef; snapshot?: SnapshotRef; template?: ProviderTemplateRef }   // at most one; backend-neutral refs
  entries: Record<RelPath, Entry>                   // relative to root; no '..', no absolute paths, no symlink escapes
  exclude?: Glob[]                                  // ADDED to the defaults (§5.5 rule 1); never removes one
  environment?: Record<EnvName, { value: string; description?: string }>   // non-secret literals only (S4 REQ-SEC-401 check)
  restoreScope?: { exclude: Glob[] }                // regenerable trees (node_modules, build outputs) left out of write sets and restore
  users?: { name: string; uid?: number; groups?: string[] }[]              // C1; backends that cannot honour them report 'partial'
}
type Entry =
  | { kind: 'dir'; mode?: number }
  | { kind: 'file'; content: { text: string } | { blob: BlobRef }; mode?: number }
  | { kind: 'local'; src: HostPathRef; select: 'git-tracked' | 'all'; readOnly?: boolean }   // Agents JS local_file / local_dir
  | { kind: 'git'; repo: RepoUrl; ref: CommitSha; subpath?: string; route?: RouteId }         // route: S4 broker route for private clones
  | { kind: 'worktree'; repo: HostPathRef; base: CommitSha; branch: string }                  // §5.6 (W1 worker@1)
  | { kind: 'archive'; ref: ArtifactRef }                                                     // an `archive` snapshot (§4.7)
  | { kind: 'mount'; ref: MountRef; readOnly: boolean }                                       // §5.5 rule 4
type MountRef = { kind: 'provider-volume'; name: string } | { kind: 'bucket-gateway'; route: RouteId; prefix: string }
```

**Standalone-adoption story.** A team without the kernel uses the manifest to make the same workspace on its laptop and on a remote backend:

```ts
import { loadManifest, materialize } from '@scope/sandbox/manifest'
const m = await loadManifest('./workspace.yaml')               // validates, applies default exclusions, returns { doc, digest }
await materialize(m, localBox.handle, { sink })                // copies or binds; records per-entry digests
await materialize(m, e2bBox.handle, { sink })                  // uploads; the same tree digest is expected (AC-S2-6)
```

### 5.4 Materialisation

- **One effect.** `workspace.materialize` is an effect of class `idempotent`, keyed by `(manifest digest, session ref)` (R3 §4.4). Its intent names the manifest digest. Its outcome records the per-entry digests, the tree digest and the count of excluded paths (`sandbox.workspace.materialized`, §4.8).
- **Per backend:**
  - **Local backends** (S1) may bind-mount a `local` entry instead of copying it. Excluded paths are then compiled into read forbids in the profile (S3 §4.8), so `cat .env` fails exactly as a typed `read` does (S4 §6 row 3). The tree digest is taken at bind time, and later host-side edits are outside the run's record (F25 counter-evidence).
  - **Remote backends** always copy: entries are uploaded through `ExecHandle.writeFile` or as one archive. `git` entries clone inside the sandbox through a broker route, so no token appears in the clone URL or in `.git/config` (Cloudflare's security page shows the failure, F12). An unreachable route refuses the entry.
- **Ordering.** Order is `base`, then `dir` and `file`, then `local`, `git`, `worktree` and `archive`, then `mount`. A failed entry aborts with the partial tree recorded, and the sandbox is killed rather than used half-materialised.

### 5.5 Rules

1. **Default exclusions.** Every `local`, `git`, `worktree` and `archive` copy applies `heniochos/credential-files@1` (S4 §6 row 3: `**/.env`, `**/.env.*`, `**/.npmrc`, `**/.pypirc`, `**/.netrc`, `**/.git-credentials`, `**/*.pem`, `**/id_*`) and `heniochos/credential-stores@1` for any host path. Definition and repository layers may add exclusions and never remove them (S3 §3.6 layering). Including an excluded file needs an operator-layer, per-path, recorded weaker mode `workspace.include` that the floor forbids for unattended runs (REQ-SEC-518).
2. **No secret values.** A field whose value matches a credential pattern or a registered fingerprint refuses the document (S4 REQ-SEC-401). Credential fields of the Agents JS typed mounts are not in the schema, so they are refused as unknown keys (REQ-SEC-520).
3. **Environment.** The manifest names only non-secret literals. Broker placeholders and route URLs are minted per placement by S4 (`PlacementCredentials.env`, S4 §3.5) at materialisation and never stored in the manifest.
4. **Mounts by reference.**
   - A `provider-volume` is authenticated by the control plane's provider credential, never by anything inside the sandbox.
   - A `bucket-gateway` mount goes to a broker route that holds the bucket credential and enforces the prefix. This is Cloudflare's gateway pattern (F12) with S4's broker as the gateway.
   - A mount whose daemon would need a credential inside the sandbox is refused (REQ-SEC-520; F17: Agents JS demands a trusted acknowledgement for the same case).
5. **Identity.** The manifest digest goes into the plan digest (K7 §4.3). The materialised tree digest goes into the run (§4.8), so two runs with equal plans and different source trees are distinguishable.

### 5.6 The worktree entry and `workspace.worktree.create` (W1 `worker@1`; FND-P4r1-004; W1 open question 7, first item)

- **Local.**
  1. `git worktree add --detach <path> <base>` checks out tracked files at the recorded base commit. Untracked and ignored files, which is where `.env` normally lives, are never copied, because git checks out only tracked content.
  2. Tracked paths that match the default exclusions are then removed and marked `skip-worktree`, so the child cannot read them and `merge_agent_changes` never proposes their deletion.
  3. Finally, the branch is created.
- **Remote.** `git archive <base>` (tracked content at the commit) minus the exclusions is uploaded as an `archive` entry, `git init` runs inside the sandbox, and the base commit is recorded. The child's changes come back as a patch against the base, through `merge_agent_changes` only (W1 §6.2).
- **The effect.** `workspace.worktree.create` is `idempotent`, keyed by `(parent run, child run, base)`. It records the base commit, the branch, the excluded-path count and the tree digest, and it is undone by `workspace.worktree.remove` (a compensation, R3 §4.5).
- **Refusals.** A dirty parent tree is not an input: only the base commit is. Uncommitted parent changes that the child needs are an explicit `archive` entry built from a recorded diff (REQ-SEC-519).

### 5.7 Data model, transitions, producers and consumers

```mermaid
stateDiagram-v2
  [*] --> Declared: load (YAML/JSON) or code builder
  Declared --> Refused: schema / secret-pattern / path-escape / unknown key
  Declared --> Validated: defaults applied, canonical digest computed
  Validated --> Materializing: workspace.materialize intent recorded
  Materializing --> Materialized: all entries ok, tree digest recorded
  Materializing --> Aborted: an entry failed (partial tree recorded; sandbox killed)
  Materialized --> [*]
```

- **Producers:**
  - K7 definitions (`RunSettings`) and the code-first builder, which compiles to the same document;
  - W1's Spawner, which writes `worker@1` manifests with a `worktree` entry;
  - E3's task adapters (benchmark task workspaces);
  - R4, which re-creates a run's workspace for fork and replay from the recorded manifest plus snapshot.
- **Consumers:** every `SandboxProvider`; the plan compiler (digest); R3 (`restoreScope`); S3, because exclusions become read forbids on bind-materialised backends.

### 5.8 Failure, security, resources, acceptance, tier

- **Failure.** Typed refusals: `manifest_invalid`, `secret_in_manifest`, `path_escape`, `entry_unreachable`, `route_unavailable`, `exclusion_conflict`. A partial materialisation is never used (§5.4).
- **Security.**
  - Default exclusions, no secret values and mounts by reference keep the S4 §6 rows 3, 4 and 12 closed on every backend.
  - The manifest is untrusted when it comes from a repository layer: it may narrow and exclude, never add host paths outside the workspace, which is S3's layering rule (REQ-SEC-517).
- **Resources.** Uploads are bounded by the workspace size. The tree digest is O(size), the same cost as the write-set listing (§8.3).
- **Acceptance:**

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-S2-6 | The same manifest materialised on the local backend and on E2B yields the same tree digest | live-executed | C1 |
| AC-S2-7 | A `.env` in a `local` source never appears in a copied workspace, and is unreadable (`EPERM`) in a bind-materialised one | fixture-verified (local, C0); live-executed (remote, C1) | C0 / C1 |
| AC-S2-8 | A `worktree` entry records its base commit; an untracked `.env` is absent, and a tracked `.env` is absent and `skip-worktree` | fixture-verified | C1 |
| AC-S2-9 | A manifest carrying a credential-shaped value or a typed-mount credential key is refused | fixture-verified | C0 |

- **Tier.** C0 for `dir`, `file` and `local` (bind and copy) with the exclusions, because the local backend needs them. C1 for `git`, `worktree`, `archive`, mounts, `users` and remote materialisation.
- **Theses:**
  - T2 **supports**: secret files are excluded by construction.
  - T3 **supports**: the workspace is part of the identified plan, so two runs differ by a digest when their workspaces differ.
  - T7 **supports**: the manifest adopts standalone.

## 6. Part S2-C — topology guidance: where the harness runs (brief question 3)

### 6.1 The rule

**Authority-bearing components never run inside a sandbox.** These are the decision point, the ledger store and writer, the budget guard, the broker and keystore, and the parent's Spawner. A harness instance may run inside a box only when it holds no ambient authority: a grant token instead of grants, a writer proxy instead of the store, broker placeholders instead of credentials. This is how W1's `sandbox` placement and H1's hosted participants already work (F23; W1 §5.3 item 6, §5.5; H1 REQ-HST-110). Everything else the workload runs (commands, MCP stdio servers, hooks, component hosts) runs inside the run's sandbox (S6 REQ-SEC-300).

```
 trusted control plane (host or server)                   sandbox (local OS sandbox, local VM or remote VM)
 ┌────────────────────────────────────────────┐          ┌────────────────────────────────────────────┐
 │ kernel / driver   DecisionPoint   Spawner  │  exec    │ workload processes: shell, tools' commands │
 │ ledger writer     budget guard    adapters │─────────▶│ MCP stdio servers, hooks, component hosts  │
 │ egress broker + keystore (child process)   │  RPC     │ (hosted participant: its whole harness)    │
 │ provider SDKs (sandbox-<backend>)          │◀─────────│ relay → broker (placeholders only)         │
 └────────────────────────────────────────────┘ outbound └────────────────────────────────────────────┘
```

### 6.2 Per deployment topology

| Topology | Harness (control plane) | Sandbox for agent-spawned commands | Egress path | Tier | Notes |
|---|---|---|---|---|---|
| **Local CLI, single user** (Q-5, Q-14) | the user's Node process plus the broker child | S1 local OS sandbox per command (Q-41); optionally a remote backend | kernel hop to the local broker (S4 §4.4); remote: relay (§7.2) | C0 (local), C1 (remote) | the default product shape |
| **Self-host server, team-local** (U4) | the server process on the server host | the local OS sandbox on the server host, or remote backends | local hop; remote: relay, or a provider tunnel to the server's public broker endpoint (§7.3) | C1 | the server's own secrets stay in its keystore (S4 §5.5) |
| **CI runner or other container host** (S1 open question 6) | the orchestrator inside the container, as a control-plane host | (a) a remote or VM backend, **preferred**; (b) S1's Linux backend at full strength when the deployer relaxes the outer container (`seccomp=unconfined`, `systempaths=unconfined`, S1 F23). That relaxation lowers the outer container's isolation from its host, which is the deployer's decision, while the inner sandbox probes as `enforced`; (c) the no-procfs variant only as a named weaker mode | as the chosen backend | C1 | never unsandboxed; (c) needs a grant and is recorded (REQ-SEC-522) |
| **Hosted participant** (H1, G1-4) | the adapter, decision point and broker outside; the participant's whole harness inside the box | local OS sandbox (H1 F1) or a remote VM | the participant's model traffic over the kernel hop or the relay to the broker | C1 | H1 open question 4: a remote VM gives address-scoped egress (provider deny-all plus relay) at about 0.1–0.25 s per request (F7, F2), small against model latency (S4 F11) |
| **Subagent, `sandbox` placement** (W1 §5.5) | the child's driver runs **inside** the child's box as a component host (`heniochos/component-host@1`, U1 §5.10), with a grant token, a writer proxy and broker placements; the parent's Spawner is the membrane | the same box: the child's commands share the child's profile | the child's own placements | C1 | the W1 open question 7 "child host" (§9.9) |
| **Subagent, `remote` placement** (W1 §5.5) | the child's driver stays in a control plane (the parent's, or another Heniochos server through U4); only its `ExecHandle` is remote | a remote sandbox, one per child run | relay | C2 (W1) | remote compute, not a remote harness; the session fence is §8 |
| **Vendor-hosted harness** (Managed Agents, OpenAI Agents API) | the vendor's | Heniochos as the vendor's compute worker | n/a | C2 (H1 §3.2 row E) | not first-class (H1 F16) |
| **Controller on an edge platform** (Workers + Containers) | a Worker / Durable Object | Cloudflare Containers | the Worker's intercepts | out of scope at C1 | SaaS and cloud templates are later (Q-5); the backend is reachable from a self-host control plane through a Worker bridge (F16) |

### 6.3 Why not inside, and what it costs

- **Against putting the harness inside** (F23):
  - the harness would expose the decision point and the grant set to the workload;
  - every credential it uses would sit in the box;
  - the ledger store would become writable by the workload (S3 invariant 2 puts the store outside every profile).
- **Cost of putting it outside:** one control-plane round trip per tool call. On E2B that is about 0.1 s per `exec` (F2) against 0.45–7 s per model call (S4 F11), so at most a few percent of a turn.
- **When it might be worth revisiting.** A tool-heavy loop with hundreds of tiny commands per turn would pay more. Such a loop can batch through a single `exec` of a script, which still runs under the profile.

## 7. Remote egress, credentials and the custody verify path (S4 open question 9; FND-S4-024)

### 7.1 Responsibility

S4 specifies the broker and two enforcement layers per OS (S4 §4.4). S2 supplies the remote rows: what plays the kernel hop on a remote backend, how traffic gets to the broker, what is reported to S3's enforceability check, and what happens to credentials.

### 7.2 The default: provider deny-all plus a relay over the control channel

| Layer | Remote rendering | Measured |
|---|---|---|
| 1 (the kernel hop's role) | the provider's deny-all, applied at creation and read back (§4.5); no resolver reachable | E2B deny-all: direct egress and DNS blocked, loopback works (sheet §6.3) |
| transport | a Heniochos relay inside the sandbox listens on loopback; its byte stream is carried over the provider's authenticated command channel (streamed stdin and stdout), which the control plane opened outbound; the control plane joins it to the placement's broker endpoint | 36/36 requests reached the host broker; 90.7 ms median inside the sandbox (F7) |
| 2 (the broker) | S4's broker, unchanged: route tokens authenticate the placement, route mode for model and preset routes, tunnel mode for host-only rules, resolution and address checks in the broker (S4 §4.3) | as S4 F11 and F12 |

**Rules.**
1. The relay is a **transport, not an enforcement point**: it runs inside the untrusted VM. Enforcement stays in the provider's deny-all and in the broker. A tampered relay can only fail to forward, because the broker still authenticates every request by route token, and direct egress stays blocked by layer 1 (REQ-SEC-506).
2. **Fail closed.** If the relay or the control channel stops, the sandbox has no network (S1 REQ-SEC-106 analogue).
3. **The production relay.** A versioned protocol (`heniochos/relay@1`) with multiplexed streams, flow control and per-stream limits. The relay ships as a digest-pinned static executable uploaded by the control plane (L1 REQ-PLAT-109 analogue), not as a script from the workspace.
4. **Enforcement report:** `net.brokerHop: 'relay'`; the S4 enforcement report lists route and tunnel as available and inspect at C1 (S4 §4.6).

### 7.3 Alternatives: provider hooks to a reachable broker endpoint

These are usable only when the broker has an endpoint reachable from the provider's infrastructure and authenticated per placement. A self-host server can offer one; a laptop cannot without a public relay.

| Provider hook | Layer it replaces | Mode at the broker | Caveats | Evidence |
|---|---|---|---|---|
| E2B `egressProxy` (SOCKS5, host-side, after allow/deny filtering) | transport; transparent for TCP | tunnel (destination only) unless the broker terminates TLS (`inspect`, C1) | UDP (DNS, QUIC) not tunnelled, so keep deny-all with the proxy; private addresses rejected; every network update must repeat it; not on the open-source runtime | F6 |
| Vercel `forwardURL` per allowed domain | transport for listed domains | route-like (requests arrive at your URL with an OIDC token) | only for domains on the allowlist; the rest must be denied; TLS terminated by Vercel's per-sandbox CA | F11 |
| Cloudflare intercepts | transport (the controller Worker) | route | the controller is a Worker; suits a Workers deployment or a bridge | F12 |
| Daytona `outboundProxyUrl` | none by itself (environment variables only) | — | clients ignoring `HTTP_PROXY` bypass it unless a domain allowlist is also set; report `partial` | F9 |
| Modal sidecar (`proxy_traffic_via_sidecar`, experimental) | transport for port 443 | depends on the sidecar | replaces the sandbox's own controls on 443 | F10 |
| microsandbox outbound proxy; Docker's host proxy | transport (local) | route or tunnel | local backends; the broker is on the same host | F14, F15 |

The SOCKS5 username and password (E2B), or any token a hook carries, is a `run-capability` (S4 §3.3). It may reach the provider, and it is revoked when the placement ends (REQ-SEC-507).

### 7.4 Provider-only egress: a named weaker mode

With a provider's allowlist and no broker, a placement can reach named hosts. But nothing can inject credentials, HTTP rules are not visible, and the residuals of F5, F10 and F11 apply (DNS open, the resolver's address open on E2B, domain fronting). This is the named weaker mode `egress.provider-only`:
- it is a `principal`-class grant, never for unattended runs, and refused for any placement with a credential binding;
- its run header records the enforcement level `provider` and the residual list;
- S3's enforceability check refuses every rule it cannot hold, for example GET-only on a destination (S4 §4.3 rule 4) (REQ-SEC-508).

### 7.5 Credentials and custody

1. **Nothing secret enters a remote sandbox** (REQ-SEC-510). Placements receive placeholders and route tokens only (S4 §3.4), exactly as locally. The spike sent no credential into any sandbox, and its 36 relayed requests carried only non-credential header names (sheet §6.4).
2. **Provider-held credentials are a custody change.** E2B `rules`, Vercel `transform`, Modal `experimentalOutboundPolicy` and Daytona proxy credentials all move the secret into the provider's custody (F6, F9–F11). This is the named mode `custody: 'provider'`:
   - the operator layer names it per secret;
   - it is recorded in the run header and on `secrets.*` events;
   - it is refused for `oauth-token-set`, `key-material` and `principal-credential` classes (S4 §3.3) (REQ-SEC-509).
3. **Provider API credentials** (the E2B key) are `service-token`s held by the broker process (S4 §3.3). The provider SDK in the control plane obtains them through a `brokered` handle, like model calls (S4 §3.8), so the orchestrator never holds them at rest. A standalone adopter may use the `direct` mode, recorded.

### 7.6 How sandbox and remote children reach the custody verify operation (FND-S4-024, S2 part)

- **`sandbox` placement (child driver inside a local box).** The child's authority instance never calls custody directly. It sends a `verify(grantToken)` control message to the parent's Spawner over the component-host channel. The Spawner, outside the box, calls the custody process (S4 §5.5) and returns a verdict. Root keys and the verify capability never enter the box. This is W1's membrane rule (W1 §5.3 item 8).
- **`remote` placement.** The child's driver stays in a control plane (§6.2), so its verification is local to that control plane. If the driver runs on another Heniochos server, `verify` travels over U4's authenticated engine channel to the parent's server, which calls its custody process. A remote sandbox never verifies tokens, because it holds no authority at all.
- **Requirement.** REQ-SEC-523.
- **Convergence.** The single verify path through the Spawner membrane is X3's to confirm, with the verify operation's place in the authority contract X1's, as FND-S4-024 routes it.

### 7.7 Events, failure and acceptance

- **Event.** `sandbox.egress.attached{mode: 'relay' | 'provider-tunnel' | 'provider-only' | 'none', enforcement, providerHook?}` is recorded with the session. Per-request records stay the broker's (S4 §4.7).
- **Failure.** Relay death means no network, and the tool call fails visibly. A provider tunnel that becomes unreachable fails closed (E2B, F6). A read-back mismatch refuses the session (§4.5).
- **Acceptance:**

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-S2-10 | A remote placement under provider deny-all reaches the broker through the relay, while direct egress and DNS fail | live-executed (E2B: sheet §6.3–§6.4) | C1 |
| AC-S2-11 | `egress.provider-only` is refused for a placement with a credential binding and for unattended runs, and when granted records its residuals | fixture-verified | C1 |
| AC-S2-12 | No secret value, and no provider credential, appears in a remote sandbox's environment, files or command lines (scan by keyed fingerprint) | live-executed (the spike by construction, sheet §12); kit fixture | C1 |

## 8. Remote compute fencing, snapshots and scoped restore (OBS-R3-002; R3 open question 3)

### 8.1 The remote `ComputeFence`

R3 §5.5 requires a takeover to stop the previous holder's executions before it recovers any in-doubt effect. No audited backend refuses an older client (F3, F19), so `ComputeFence.stop(previous, { runId })` on a remote backend proceeds as follows (F22):
1. **Find.** List every session tagged with the run id, in every state (running and paused), including child placements. Tags are applied at creation (REQ-SEC-512).
2. **Stop every workload process.** Use the strongest method the capability record declares:
   - `filesystem-pause` drops processes and keeps the disk (E2B pause with `mode: 'filesystem'`, read in the type declarations; this pause mode was not measured, sheet §8);
   - `stop` keeps the filesystem on persistent backends (Daytona, Vercel);
   - `kill-sandbox`, preceded by an `fs` snapshot when the workspace is needed and the backend can snapshot a running sandbox without carrying its processes into the restore (E2B `createSnapshot({ mode: 'filesystem' })`, measured 3/3);
   - `destroy` (Cloudflare).
   A `full` snapshot or a memory pause is never a fence, because resuming it resurrects the stale holder's in-flight processes (6/6 survived a full pause, sheet §6.1).
3. **Confirm.** Re-read the state (`paused`, `stopped`, `gone`), or the process list where the sandbox stays up, and record `sandbox.fence.applied{method, stopped, confirmed, ms}`.
4. **Resume under the new fence.** Either resume the filesystem state with the run's tags updated to fence n+1, or restore the `fs` snapshot into a new sandbox. The new holder then runs R3's recovery.
5. **If confirmation fails** (provider unreachable, state unknown), R3's rule applies: wait for the attempt's recorded deadline before probing or re-dispatching an at-most-once effect (R3 §5.5).

The in-place **tag-kill** (kill every process whose environment carries the old fence, 6/6 and 3/3 in-flight on E2B) is an optimisation for a sandbox whose memory state is worth keeping. It is recorded `confirmed: false`, because a workload can escape the tag (F3) (REQ-SEC-511).

### 8.2 Per-backend reading (OBS-R3-002)

| Backend | Generation refusal of an older client | Kill-by-run | Strongest stop that keeps the disk | Write log | Evidence |
|---|---|---|---|---|---|
| E2B | **none**: connect does not rotate access (m) | list by metadata + kill, 6/6 (m) | `filesystem` pause (c); `fs` snapshot then kill (m) | live `watchDir` only (m) | F2–F4 |
| Daytona | not documented in the pages read | not read (labels not read) | stop (persistent by default) (d) | not documented | F9 |
| Modal | not documented | list by tags + `terminate` (d) | `fs` snapshot then terminate (d) | not documented | F10 |
| Vercel | not documented | tags (beta) + stop (d) | stop (auto `fs` snapshot) (d) | not documented | F11 |
| Cloudflare | **single owner by construction**: one Durable Object per sandbox name; `start()` throws while running (d) | the owning Durable Object's `destroy` (d) | `snapshotContainer` then `destroy` (d) | not documented | F12 |
| microsandbox | not documented | by name + stop (d) | stop; disk snapshot (d) | not documented | F14 |
| Docker Sandboxes | not documented | by name + `sbx rm` (d) | stop (VM persists) (d) | not documented | F15 |

**Verdict.** Remote compute fencing is always the Heniochos algorithm of §8.1 over the provider's stop and list primitives. For Cloudflare, the Durable Object already serialises control, so the fence is the Durable Object's ownership plus `destroy`. A per-run write log is never provided by the backend, so Heniochos builds it (§8.3). Required evidence: per-backend reading at pinned docs or SDK code, plus one probe for the one backend with an account (E2B). Both are met, and OBS-R3-002 is **satisfied** (§11).

### 8.3 Write sets and scoped restore (R3 §4.7; FND-R3-012)

- **Write sets.** Every mutating `exec` may ask for a write set (`ExecOptions.writeSet`):
  - **`live-watch`** where the record declares it (E2B: a recursive watch opened before the call and closed after; every path seen, F4);
  - **`digest-diff`** everywhere: list `(path, size, mode, sha256)` under the workspace roots, minus `restoreScope.exclude`, before and after the call through the same `ExecHandle`, then diff (F24);
  - **`typed`** for the file tools, whose paths are known (K3 `fs.write` scopes and pre-image digests).
  The result is attached to the effect's outcome (`ExecResult.writeSet`) and recorded with it (REQ-SEC-515).
- **Snapshot before a mutating call.** With R3 §4.7 rule 1 (`snapshotBefore: 'mutating'`, C1), the backend takes an `fs` snapshot before the call: about 0.24–0.34 s on E2B (§7 of the sheet). On backends without one, it takes an `archive` of the restore scope.
- **Scoped restore** is an effect (R3 §4.7 rule 3). For each path in the write set: a created path is deleted; a modified, deleted or mode-changed path gets its pre-image back. The pre-image is read from a restore sandbox started from the snapshot (E2B: create from the snapshot id, about 1.4 s cold for `fs`) or from the archive, and written into the live sandbox. Nothing outside the write set is touched. That is exactly the property Gemini CLI's whole-project restore lacked (R3 F12).
- **Costs** (provisional, E2B): about 0.3 s per mutating call for the snapshot, plus 1.5 s and the transfer of the touched files per restore. Restore is opt-in at C1, as R3 places it.

### 8.4 Acceptance

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-S2-13 | A takeover during a slow remote call stops it before recovery: the stale call's write never lands (R3 AC-R3-11, remote arm) | live-executed for the E2B kill and tag-kill arms (sheet §6.2); the full R3 kit arm is L7's | C1 |
| AC-S2-14 | The fence never uses a `full` snapshot or memory pause; a fixture that offers only those reports `fence: unsupported`, and R3 waits for the deadline | fixture-verified | C1 |
| AC-S2-15 | Scoped restore after a shell command touches exactly the write set's paths; a user file created after the snapshot survives | fixture-verified (local), live-executed (remote) | C1 |

## 9. Answers to open questions routed to S2

### 9.1 S1 open question 6 (running Heniochos inside containers)
§6.2, row "CI runner or other container host". The orchestrator in a container is a control-plane host. Sandboxed commands use, in order of preference:
1. a remote or VM backend;
2. S1's Linux backend at full strength when the deployer relaxes the outer container, which lowers the outer container's isolation from its host, a deployment decision recorded as a run-header fact;
3. the no-procfs variant, only as a named weaker mode.
Never unsandboxed (REQ-SEC-522).

### 9.2 S3 open question 12 and §9.5 (the backend's side)
- **Profile input:** the base plus per-authorization extensions, rendered per backend (§4.5).
- **Per-dimension probe**, including `fsRead.denyBelowRoot`, which answers "whether reads can be denied below the read roots" (§4.4).
- **Policy files** join the protected-path probe through `fsWrite.protectedPaths`.
- **srt:** acceptable only as a renderer target that receives a complete profile with every field set; the choice stays with X3 and L3 (§4.2).

### 9.3 S4 open question 9 (remote sandboxes)
- **How a remote placement reaches the broker:** by default, the provider's deny-all plus the relay over the control channel (§7.2, measured). A provider tunnel to a reachable broker endpoint is an alternative (§7.3). Provider-only egress is a named weaker mode with its enforcement level reported (§7.4).
- **S2's parts of FND-P7-006, FND-H1-004 and FND-S3-005:** §10.

### 9.4 H1 open question 4 (address-scoped egress for C1 hosting)
Locally, a network namespace with a loopback-only route to the broker is S1r1's to measure. A remote VM is the alternative: provider deny-all plus the relay gives address-scoped egress with no host-kernel dependency, at about 0.1–0.25 s per request (F7, F2). For H1 F1's uid-and-Landlock launcher, a remote VM removes the port-only limitation, because the VM's only path out is the relay.

### 9.5 R3 open question 3 (sandbox capabilities effects rely on)
1. **Compute fencing per backend:** §8.1–§8.2. No backend has a generation that refuses older requests; kill-by-run exists on every backend read.
2. **A per-run write log:** §8.3. Built by Heniochos (live watch or digest-diff).
3. **Snapshot kinds usable before each mutating call:** `fs` (or `archive`) (§4.7, §8.3).

### 9.6 W1 open question 7
- **The worktree-creation effect:** `workspace.worktree.create` (§5.6), with a recorded base commit and no secret files copied, because git copies tracked content only and tracked matches of the default exclusions become `skip-worktree`.
- **The child host for `sandbox` placement:** a component-host process under the child's compiled profile, with a grant token, a writer proxy and broker placements (§6.2; §7.6).
- **Session fencing for `remote` placement:** the remote `ComputeFence` (§8.1) plus the child run's own ledger fence (R3 §5.3).

### 9.7 K3 open question 13 (sandbox capabilities)
1. **`pty`:** `ExecHandle` declares `pty` only when the probe confirms it. Locally that needs L1's helper (C1). Remote backends provide PTYs natively (E2B `Pty`, Daytona and Modal PTYs, Vercel `--tty`, Cloudflare terminals; §3).
2. **Tool presence:** the start-up probe records tool facts such as `rg` (§4.4 `facts`).
3. **Whether `fs.read` scopes are OS-enforceable per backend:**
   - macOS: yes, through Seatbelt read rules;
   - Linux: yes, through what bubblewrap binds;
   - remote: by construction, because only materialised paths exist; a forbid below a materialised root needs a guest mechanism and is otherwise `partial`.

### 9.8 K7 open question 9 (provisional owner of `sandbox`)
S2 **confirms** ownership of the whole `sandbox` contract (§4.1). S1's local backends are one implementation family under it, and S1r1 measures their Linux arm.

### 9.9 P6 open questions 2 and 5
- **Codex `exec-server` as a target:** not at C1. H1 deferred vendor-hosted modes to C2 (H1 §3.2 row E), and its schema was not read. The Heniochos RPC keeps a compatible shape (§4.2).
- **Codex's Rust components:** reference designs only (§4.2).

### 9.10 P7 open question 5 (`@cloudflare/computer` backends; tiers and the ladder)
- **What the backends isolate:** F13. A container (microVM), an emulated shell in a Dynamic Worker and JavaScript in a Dynamic Worker.
- **Whether tiers should mirror the ladder:** they do not. Isolation classes (§4.3) say what each backend confines.

### 9.11 A2 open question 7 (E2B plan and credit)
F8 and §11. The tier is Hobby (inferred). The credit balance is not exposed by the API and stays for the operator's dashboard.

### 9.12 Q-43 consequence (S3's fallback order, first step)
If `/usr/bin/sandbox-exec` disappears, macOS runs that need exec are refused until a remote backend is bound (S3 §4.8). With S2's contract that backend is any `SandboxProvider` with `microvm` isolation, compiled from the same profile. E2B is the measured candidate at C1, at about 0.1 s per command and a cent or so per run.

## 10. Routed findings: dispositions

Last row per id in `findings.csv` whose landing names S2 (20 rows). "Resolved here" means S2's part is resolved. The row is closed (`accept`) only where every other unit it names is accepted and that unit's note covers its part; otherwise it stays `defer`, with S2's part marked landed and the remaining parts routed onward to units not yet accepted. Superseding rows are in the closing section.

| # | Finding | Disposition | Where in this note | Proposed superseding row |
|---|---|---|---|---|
| 1 | FND-P5-008 (safety defaults differ across batteries libraries) | resolved here; closed | §4.3, §4.5 | `accept`; the local default-on part is the sandbox survey's REQ-SEC-100 |
| 2 | FND-P6-004 (outbound-connected execution RPC as the seam) | resolved here; closed | §4.6, §7.2 | `accept`; the hosting part is the participant-ABI note's (vendor modes at C2), the seed is the ontology note's |
| 3 | FND-P6-005 (credential mediation as the egress default for hosted participants) | resolved here; closed | §7.2, §7.5 | `accept`; the egress default is the credential and egress note's §3.7 |
| 4 | FND-P6-016 (Q-33 completeness gaps; S2 part: Agents JS `agents-extensions/src/sandbox/*`) | resolved here for S2's part; others remain | F16 | `defer`, S2 part landed; other landings kept |
| 5 | FND-P4r1-004 (worktree creation with no secret files copied) | resolved here; closed | §5.6 | `accept`; the subagent and authority parts had landed |
| 6 | FND-P7-006 (declared-but-unenforced controls; S2 part) | resolved here; closed | §4.5 rules 1–3 | `accept`; S4 part had landed |
| 7 | FND-P7-008 (Tier 0 moved to `@cloudflare/computer`) | resolved here for S2's part; landscape part routed | F13, §4.3, §9.10 | `defer` to X5 (the positioning readout, frozen, does not carry the change) |
| 8 | FND-S1-010 (Linux container spike) | resolved here for S2's part | §6.2, §9.1 | `defer`; S1r1 keeps the Linux measurements |
| 9 | FND-L1-019 (native helpers; S2 part: the helper on remote backends) | resolved here for S2's part | §4.5, §7.2 rule 3, §9.7 | `defer`; S1r1 and X3 keep theirs |
| 10 | FND-H1-001 (Linux uid drop plus Landlock launcher) | resolved here for S2's part | §6.2, §9.4 | `defer`; S1r1 keeps the Linux launcher |
| 11 | FND-H1-004 (credential mediation end to end) | resolved here; closed | §7.2, §7.5 | `accept`; S4 part had landed |
| 12 | FND-K3-018 (PTY depends on the sandbox's capability) | resolved here; closed | §4.6, §9.7 | `accept`; the tool-system part had landed |
| 13 | FND-S3-005 (profile input and per-dimension probe) | resolved here for S2's part | §4.4, §4.5 | `defer`; the local probe on a Linux kernel goes to S1r1 (the survey is closed) |
| 14 | FND-S3-017 (fallback order: remote backend C1, local VM C2) | resolved here for S2's part | §4.3, §9.12, F14 | `defer`; X4 places REQ-SEC-240 |
| 15 | FND-R3-006 (remote compute fencing) | resolved here for S2's part | §8.1–§8.2 | `defer`; S1r1 (local kill path) and L7 keep theirs |
| 16 | FND-R3-012 (snapshot kinds and write log) | resolved here for S2's part | §4.7, §8.3 | `defer`; H3 keeps the interactive leg |
| 17 | FND-S6-001 (extension processes under the run's profile; backends) | resolved here; closed | §4.12 item 4, §6.1 | `accept`; the supply-chain and survey parts had landed |
| 18 | FND-W1-013 (placements; child host, remote fence) | resolved here for S2's part | §4.3, §6.2, §7.6, §8.1 | `defer`; X3 keeps the tiers |
| 19 | FND-S4-005 (OBS-P7-004 readout: missing setter treated as no-op) | resolved here; closed | §4.5, F16 | `accept` |
| 20 | FND-S4-024 (how sandbox and remote children reach custody verify) | resolved here for S2's part | §7.6 | `defer`; X3 and X1 keep the convergence |

Counts: 20 resolved for S2's part. Of these, 9 are closed (`accept`) and 11 stay `defer` with the remaining parts routed onward (X5, S1r1, X3, X4, L7, H3, X1). None is out of scope.

## 11. Observation obligations

| Obligation | Status | Readout |
|---|---|---|
| OBS-R3-002 (remote fencing and per-run write log, per backend) | **satisfied** | §8.2. Every backend was read at pinned docs or SDK declarations, and E2B, the only backend with an account, was probed 6/6 (sheet §6.2). Results: no backend refuses an older client; kill-by-run exists everywhere it was read; no backend offers a persisted write log; E2B offers a live watch |
| OBS-A2-004 (E2B plan tier and remaining credit before S2's first paid leg) | **open**, re-owned to the coordinator | The tier is **Hobby**, inferred: a 2 h timeout was refused with `400: Timeout cannot be greater than 1 hours`, matching the documented Hobby limit (F8). The credit balance is not exposed by any documented API endpoint (`e2b@2.56.0` OpenAPI paths; `GET /teams` returns API keys and was not called). The leg ran within S2's allocation, counted at list price (USD 0.013024), as the dispatch allowed. The balance stays for the coordinator to fill from the operator's dashboard |
| OBS-P8-002 (Gemini CLI credential leg) | **open**, owner unchanged (S2 with H3) | Q-49 ruled that no Gemini credential is obtained, so the leg cannot run. It is not a sandbox question and stays open under its owners |

New obligations (proposed rows in the closing section):
- **OBS-S2-001.** Live conformance of a second remote backend: deny-all including DNS, name pinning under a domain allowlist, kill-by-run, snapshot kinds and teardown, on Modal, Vercel or Daytona. It needs an account (Q-17 approval); proposed §Q row 1.
- **OBS-S2-002.** E2B's SOCKS5 `egressProxy` tunnel against a broker endpoint reachable from E2B, on a self-host server: all TCP tunnelled, fail-closed, no bypass.
- **OBS-S2-003.** The E2B resolver address under pure deny-all, and `dnsServers: []` once the pinned SDK declares it.
- **OBS-S2-004.** The local VM backend: microsandbox through its executable, and Docker `sbx`, on this class of host. Both are new system software; proposed §Q row 1.

## 12. Theses and outline obligations

| Thesis | Mark | Evidence |
|---|---|---|
| T1 one logical ledger | **supports** | Sandbox lifecycle, probes, fences, materialisations and write sets are events and effect outcomes on the run's ledger (§4.8); remote runs leave the same record as local ones |
| T2 enforced safety by default | **supports** | Deny-by-default can be forced on every backend at creation and read back (F5, F19, §4.5); credentials never enter remote sandboxes (§7.5); measured on E2B |
| T3 harness as an experimental factor | **supports** | The workspace manifest and backend identity enter the plan digest (§5.5 rule 5), so backend and workspace are identified factors |
| T4 hosted participants | **supports** | A remote VM is a second box for hosted participants with address-scoped egress (§9.4) |
| T7 library of parts | **supports** | `sandbox` and the manifest adopt standalone with one satellite (§4.6, §5.3) |
| T8 integration as moat | **weakens** (positioning, not design) | Docker Sandboxes already ships deny-by-default microVMs with host-side credential injection and an MCP gateway (F15), and Cloudflare Containers deny egress by default (F12); "enforced by default" must name these incumbents per leg (G1-2) |
| T9 TS-first is viable for systems layers | **supports** for the remote control plane | Provider SDKs and the relay host side are TypeScript; the VM boundary replaces native enforcement code on remote backends |
| T10 a small live core is feasible first | **supports** | A remote leg costs about a cent per run (sheet §9) and needs no new system software |

- **OL-008 (sandboxing):** extended with remote backends, the provider contract and the manifest.
- **OL-031 (H2: enforced, default-on safety with acceptable UX):** confirmed for remote backends at about 0.1 s per command and 1 s of probing per sandbox.
- **OL-110 (non-goal: reimplementing microVMs; own the contracts and the ledger, adapt engines):** confirmed. Heniochos adapts provider VMs and owns the contract, the probe, the fence and the record.

## Question coverage

| # | Unit question, deliverable or acceptance item (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | How do E2B, Daytona, Modal, Vercel Sandbox, Cloudflare Sandbox, microsandbox and Docker Sandboxes compare on isolation, snapshots, mounts, ports, lifecycle, cost and licence? | §3 (one table, a source per cell), F1–F15, F19 | answered. Only E2B was measured; the other six rest on docs and type declarations, marked per cell |
| 2 | What workspace-manifest abstraction covers local and remote backends uniformly? | §5, F17, F25 | answered (schema, materialisation effect, exclusions, mounts by reference, worktree entry) |
| 3 | Should the harness run outside the sandbox or inside it, per deployment topology? | §6, F23 | answered: outside, with the per-topology table and the two "inside without authority" cases |
| D1 | Design note with the provider interface, manifest schema and topology guidance | §4, §5, §6 | delivered |
| D2 | Spike sheet for one or two backends | `docs/design/S2_artifacts/spike-e2b-lifecycle.md` | delivered for one backend (a second needs an account, Q-17) |
| A1 | The spike exercises create → exec → snapshot/teardown on at least one remote backend's free tier | sheet §6.1, §11; F2 | met (E2B Hobby, 6/6, full and filesystem snapshots, verified teardown) |
| — | S4 open question 9 (remote placements reaching the broker) | §7, F7, F21 | answered |
| — | S1 OQ 6; S3 OQ 12 and §9.5; H1 OQ 4; R3 OQ 3; W1 OQ 7; K3 OQ 13; K7 OQ 9; P6 OQs 2 and 5; P7 OQ 5; A2 OQ 7; Q-43 consequence | §9.1–§9.12 | answered |
| — | 20 routed findings | §10 | all resolved for S2's part; 9 closed, 11 deferred with S2's part landed |
| — | OBS-R3-002, OBS-A2-004, OBS-P8-002 | §11 | satisfied; open (tier inferred, balance for the coordinator); open (Q-49) |

## What I did not examine

- **Accounts other than E2B** (Daytona, Modal, Vercel, Cloudflare): no live probe. Disposition: observation obligation OBS-S2-001; proposed §Q row 1 (Q-17 approval for an account).
- **microsandbox and Docker `sbx` run locally**: installing either is new system software. The installed `docker sandbox` v0.6.0 plugin was read through its help only, because it runs only two vendor agents and would pull agent images onto a disk with about 15 GiB free. Disposition: OBS-S2-004; proposed §Q row 1.
- **E2B's SOCKS5 `egressProxy`**: no publicly reachable proxy was available. Disposition: OBS-S2-002 (L5).
- **Providers' server code**: `e2b-dev/runtime` (E2B's control plane, Apache-2.0), the microsandbox Rust runtime (about 1 GB repository), Cloudflare's `sandbox-sdk` repository and the Modal client repository were not cloned; their published SDK declarations were read instead. Disposition: out of scope (the adapter compiles against the SDK; isolation claims are vendor claims either way), and the HEAD pins are recorded for a later reader.
- **Codex `exec-server` protocol schema**: not read. Disposition: deferred to C2 with H1's vendor-hosted modes; the wire shape is kept compatible (§4.2).
- **Daytona labels and listing, Vercel snapshot retention, Modal sidecars, Cloudflare preview hostnames, Docker `sbx` ports**: pages not read. Disposition: deferred to the adapters' conformance kits (L7).
- **Whether the Agents JS Daytona serializer persists `apiKey`**: not traced (F16). Disposition: out of scope (a competitor detail); Heniochos's own rule is REQ-SEC-528.
- **gVisor versus microVM attack surface**: not assessed. Disposition: out of scope (isolation strength is the provider's claim; the contract classifies, X4 may set placement minimums).
- **Relay throughput, multiplexing and long sessions**: not measured. Disposition: deferred to X3 (the relay protocol ADR) and L7 (kit).
- **Billing granularity and any minimum charge on E2B**: not read. Disposition: out of scope (logged at list price per sandbox-second; the provider reported no cost to the client).

## Open questions

1. **Operator (proposed §Q row, non-blocking): accounts and local VM software for C1 conformance.** Should the program open one more remote-sandbox free-tier account (Modal, Vercel or Daytona) and allow installing a local microVM runtime (microsandbox or Docker `sbx`) for the C1 conformance legs (OBS-S2-001, OBS-S2-004)? Options: (a) no, keep them as obligations until X4 plans the C1 rounds (recommended: nothing in the specification blocks on them, and E2B covers the C1 remote path); (b) one account now; (c) both now. Blocks nothing now; blocks the `live-executed` layer of REQ-SEC-530 for those backends.
2. **X3: the relay.** Ratify `heniochos/relay@1` (multiplexed streams over the provider's command channel, a digest-pinned relay executable) as the default remote egress transport, and decide its implementation language (L1's exec-boundary rules) (F7, F21, §7.2).
3. **X3 and X1: the single verify path.** Confirm that sandbox and remote children verify `grant-token@1` only through the Spawner membrane (§7.6, FND-S4-024).
4. **X1: vocabulary.** Five additions:
   - `RunSettingsSpec.sandbox.workspace` becomes `Ref<'workspace-manifest'>`;
   - a capability kind (or a `net` scope) for port exposure (§4.9 rule 4; no such kind is in `heniochos/capability@2`);
   - the weaker modes `egress.provider-only`, `custody: 'provider'` and `workspace.include`;
   - `ExecOptions.fence` and `ExecResult.writeSet`;
   - the `sandbox.*` event family (§4.8), added under R2's taxonomy as a recorded deviation.
5. **X4: tiers and placement minimums.** Place the remote backend (C1), the local VM backend (C2) and the minimum isolation class per placement (§4.3; for example, whether hosted participants on remote backends may use `gvisor`).
6. **L7: conformance kit.** The kit's remote arm: the spike's probe set as fixtures plus one live leg per backend with an account, including R3's AC-R3-11 remote arm (§8.4).
7. **S5: exfiltration residuals.** Treat DNS, the provider resolver's address and domain fronting as named residual channels of `egress.provider-only` in the injection-defence analysis (F5, F10, F11).
8. **X5: landscape delta.** Three items: Daytona's server closed (F9); Docker Sandboxes moved to `sbx` microVMs with host-side credential injection (F15); Cloudflare's Tier 0 package and naming changes (FND-P7-008).

Proposed §Q row (non-blocking; for the coordinator to present or defer):

| Id | Question | Options | Recommendation | Blocks |
|---|---|---|---|---|
| Q-51 (proposed; the coordinator assigns the number) | Open one more remote-sandbox free-tier account (Modal, Vercel or Daytona) and allow installing a local microVM runtime (microsandbox or Docker `sbx`) for the C1 conformance legs? | (a) no, keep OBS-S2-001 and OBS-S2-004 as obligations until X4 plans the C1 rounds; (b) one account now; (c) an account and the local runtime now | (a): E2B covers the C1 remote path and nothing in the specification blocks on a second backend | nothing now; the `live-executed` layer of REQ-SEC-530 for other backends |

## Spec requirements emitted

All are proposed until synthesis dispositions them.

- REQ-SEC-500 — `sandbox` owns the `ExecHandle` seam: exec, background start, file read/write/list, snapshot, and PTY and port exposure where declared, as an RPC-able, authority-free contract that a remote backend can serve over connections the harness opens outbound; every backend implements the `SandboxProvider` SPI (create, resume, list by run, fence, delete snapshot) · fixture-verified · C0 (contract), C1 (remote) · F20, F7
- REQ-SEC-501 — Every backend declares a versioned capability record with an isolation class, a per-dimension enforcement half (filesystem read and write, network, process, environment) and a lifecycle-feature half, and a per-dimension probe re-checks each claim at admission under the run's real profile; S3's enforceability check uses the probe report, never the record · fixture-verified (local C0), live-executed (remote C1) · C0 · F18, F20
- REQ-SEC-502 — An absent network policy means deny on every backend: a provider whose default is open is created with its deny-all control in the creation call, and no workload command runs before the provider's effective policy has been read back and matches · live-executed (E2B) · C1 · F5, F19
- REQ-SEC-503 — No backend implements a policy setter as a silent no-op: an adapter applies every policy dimension its provider supports or declares that dimension `none`, and a read-back mismatch after any network update (including a dropped provider tunnel) refuses the session · fixture-verified · C1 · F6, F16
- REQ-SEC-504 — Backends are classified `microvm`, `gvisor`, `container`, `os-sandbox`, `isolate`, `emulated` or `none`; each placement declares a minimum class and a backend below it is refused `placement_unavailable`, never downgraded; `container`-class backends run non-root with a read-only root, all capabilities dropped and no network unless granted · fixture-verified · C1 · F1, F9, F10, F13
- REQ-SEC-505 — A remote sandbox serves exactly one run (or one child run of a non-shared placement) and is never reused across runs, principals or erasure scopes, except by restoring a snapshot under the same principal and scope · fixture-verified · C1 · F12, F22
- REQ-SEC-506 — The default remote egress path is the provider's deny-all as the kernel-hop layer plus a Heniochos relay carried over the harness's authenticated control channel to the placement's broker endpoint; the relay is a transport, not an enforcement point, ships as a digest-pinned executable uploaded by the control plane, and its loss leaves the sandbox with no network · live-executed (E2B relay, 36/36) · C1 · F7, F21
- REQ-SEC-507 — Provider egress hooks (SOCKS5 tunnels, forwarding URLs, chained proxies, sidecars, intercepts) are used only to reach an authenticated broker endpoint reachable from the provider; a hook that only sets proxy environment variables is not an enforcement layer and is reported `partial`; tokens a hook carries are run-capabilities revoked with the placement · fixture-verified · C1 · F6, F9, F11, F21
- REQ-SEC-508 — Provider-only egress (a provider allowlist without the broker) is the named weaker mode `egress.provider-only`: a principal-class grant, never for unattended runs, refused for placements with credential bindings, recorded with enforcement level `provider` and its residuals (open DNS, the resolver's address, domain fronting) · fixture-verified · C1 · F5, F10, F11
- REQ-SEC-509 — Credentials injected by a provider (header transforms, outbound policies, proxy credentials) are the named custody mode `custody: 'provider'`, named per secret in the operator layer, recorded in the run header and on secret-use events, and refused for OAuth token sets, key material and principal credentials · fixture-verified · C1 · F6, F10, F11
- REQ-SEC-510 — No secret value and no provider credential is ever placed in a remote sandbox's environment, files, command lines or mount configuration; remote placements hold only placeholders and route tokens · live-executed (spike by construction; kit scan) · C1 · F7, F23
- REQ-SEC-511 — The remote `ComputeFence` lists every session of the run in every state, stops every workload process by the strongest declared method (filesystem pause, stop, filesystem snapshot then kill, destroy), never by a memory snapshot or memory pause, confirms by re-reading state, and records the outcome; an in-place tag-kill is recorded unconfirmed; without confirmation R3 waits for the attempt deadline · live-executed (E2B kill and tag-kill arms) · C1 · F3, F22
- REQ-SEC-512 — Every remote sandbox is created with tags (run, placement, fence, principal) that its provider can list by, and with a provider-side lifetime bounded by the run's lease horizon plus a margin, so orphans die without the harness · live-executed (E2B) · C1 · F2, F3, F10
- REQ-SEC-513 — Teardown lists the run's sandboxes in every state (including paused and persistent-stopped ones), kills or deletes them, re-lists until empty, deletes the run's snapshots unless policy retains them, and records survivors as `sandbox.residue.found` for the next sweep · live-executed (E2B: 4/4 invocations empty) · C1 · F2, F11
- REQ-SEC-514 — Snapshots are typed `fs`, `full`, `dir` or `archive`; a snapshot reference records the kind, backend, manifest digest, principal, erasure scope and expiry; restores stay within the same principal and scope, erasing a scope deletes its snapshots, and a `full` snapshot is never used for recovery after a takeover · live-executed (E2B `fs`, `full`) · C1 · F2, F10, F12, F22
- REQ-SEC-515 — Every mutating exec can return a write set (created, modified, deleted, mode-changed paths) from a live watch where declared or from a before/after digest listing anywhere; scoped restore uses the write set and pre-images from an `fs` or `archive` snapshot and touches no other path · live-executed (watch, E2B), fixture-verified (diff, restore) · C1 · F4, F24
- REQ-SEC-516 — The workspace manifest `heniochos/workspace-manifest@1` is a data-only, content-addressed document (root, base, typed entries, mounts by reference, non-secret environment names, exclusions, restore scope) whose digest is part of the plan digest · fixture-verified · C0 · F17, F25
- REQ-SEC-517 — Materialising a manifest is one idempotent effect keyed by manifest digest and session, recording per-entry and tree digests; a partially materialised workspace is never used; manifests from definition or repository layers may only narrow and exclude · fixture-verified (local C0), live-executed (remote C1) · C0 · F25
- REQ-SEC-518 — Every copy into a workspace (local, git, worktree and archive entries) applies the credential-file and credential-store exclusions by default, and bind-materialised workspaces compile them into read forbids; including an excluded path needs the operator-layer weaker mode `workspace.include`, which the floor forbids for unattended runs · fixture-verified · C0 · F25
- REQ-SEC-519 — `workspace.worktree.create` checks out tracked content at a recorded base commit (never untracked or ignored files), removes tracked matches of the exclusions and marks them `skip-worktree`, records base, branch, excluded count and tree digest, and is compensated by `workspace.worktree.remove` · fixture-verified · C1 · F25
- REQ-SEC-520 — Manifest mounts are references to provider volumes or broker-gated bucket routes; a mount that would place a credential inside the sandbox, including a typed-mount credential field, refuses the manifest · fixture-verified · C1 · F12, F17
- REQ-SEC-521 — Authority-bearing components (decision point, ledger store and writer, budget guard, broker and keystore, the parent's Spawner) never run inside a sandbox; a harness instance runs inside a box only when it holds no ambient authority (a grant token, a writer proxy, broker placeholders), as for hosted participants and `sandbox`-placed children · fixture-verified · C0 · F23
- REQ-SEC-522 — When Heniochos itself runs in a container, the container is a control-plane host; sandboxed commands use a remote or VM backend, or the local backend at full strength when the deployer relaxes the outer container (recorded as a run-header fact), or the no-procfs variant only as a named weaker mode; never unsandboxed · fixture-verified · C1 · F23; S1 F23
- REQ-SEC-523 — A `remote` placement keeps the child's driver in a control plane, with only its `ExecHandle` remote; `sandbox` and remote children verify `grant-token@1` only through the Spawner membrane (component-host channel or engine channel), and no sandbox holds a verify capability or root key · fixture-verified · C1 (sandbox), C2 (remote) · F23
- REQ-SEC-524 — The child host for a `sandbox` placement is a component-host process started under the child's compiled profile, holding a grant token, a writer proxy and the child's broker placements; the child's commands run in the same box under the same profile · fixture-verified · C1 · F23
- REQ-SEC-525 — `ExecHandle` declares `pty` only when the probe confirms it: local backends through the native helper, remote backends through the provider's PTY · fixture-verified · C1 · F20; K3 F18
- REQ-SEC-526 — Exposing a sandbox port is a decided, recorded effect whose endpoint defaults to authenticated; a backend that offers only public URLs refuses `auth: 'token'` and needs an explicit grant · fixture-verified · C1 · F10, F11
- REQ-SEC-527 — Sandbox lifecycle facts (session created, probe recorded, workspace materialised, snapshot taken and deleted, paused and resumed, fence applied, killed, residue found, port exposed, egress attached) are durable `sandbox.*` events carrying ids, digests and enforcement facts, never file contents, environment values or credentials · fixture-verified · C1 · F20
- REQ-SEC-528 — Session references and any persisted session state name the backend, provider sandbox id, run, placement and fence, never a provider credential; provider API keys are broker-held service tokens used by the control plane · fixture-verified · C1 · F16
- REQ-SEC-529 — Each backend adapter meters sandbox seconds times size at list price into `budget` and enforces caps on concurrent sandboxes and lifetime; the adapter reads the size from the provider rather than assuming the documented default · live-executed (spike meter) · C1 · F1, F2
- REQ-SEC-530 — The `sandbox` conformance kit runs the lifecycle, per-dimension probe, egress, fence and teardown probes of the S2 spike as fixtures for every backend and as one live leg for each backend with an account · live-executed (E2B) · C1 · F2–F5, F7
- REQ-SEC-531 — The local VM backend (S3's fallback step 2) is a microVM runtime integrated as an external executable behind the exec boundary, never an in-process native addon; Codex's Rust sandbox and proxy crates are reference designs only; a Codex `exec-server` adapter is C2 · engineered · C2 · F14, F20
- REQ-SEC-532 — An `isolate` or `emulated` backend never satisfies a grant that requires OS-level confinement of arbitrary programs; it may serve tools that need no operating system · fixture-verified · C1 · F13
- REQ-SEC-533 — Closed sandbox products are integrated only as external executables or published APIs, vendor SDKs only as optional peers of satellite packages, and no AGPL code is copied · engineered · C1 · F9, F15

## Proposed register entries

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-S2-001,npm:e2b@2.56.0,E2B JavaScript SDK (type declarations and OpenAPI paths),E2B,2026-10-26T04:00:00Z,e2b@2.56.0 (dist.shasum da1de84bd1d0d6d32ba2dafcc955d856e2e1d737),inspected-code,"published type declarations only; bundled code not opened; also the spike's exact-pinned dependency"
SRC-S2-002,npm:@vercel/sandbox@3.9.0,Vercel Sandbox SDK (type declarations),Vercel,2026-10-26T04:19:28Z,@vercel/sandbox@3.9.0 (dist.shasum 7bae66fb915502286ee867be0fa7fc88a81c30af),inspected-code,network-policy.d.ts read; not exercised
SRC-S2-003,npm:modal@0.11.1,Modal SDK for JavaScript/TypeScript (type declarations),Modal Labs,2026-10-26T04:19:28Z,modal@0.11.1 (dist.shasum 143388f4116adb431ed800ccdc49146a33c0a03e),inspected-code,sandbox create parameters and methods read; not exercised
SRC-S2-004,npm:microsandbox@0.7.11,microsandbox TypeScript SDK (README and declarations),superradcompany,2026-10-26T04:19:28Z,microsandbox@0.7.11 (dist.shasum 4bb4b6132253015178e451d79c7df84c84503d2b),official-docs,package README at the version; native addon not run (new system software)
SRC-S2-005,npm:@cloudflare/sandbox@1.0.3,Cloudflare Sandbox SDK (type declarations),Cloudflare,2026-10-26T04:19:28Z,@cloudflare/sandbox@1.0.3 (dist.shasum 86f18e19bffbf020c9c21f5827341a0c7a25addb),inspected-code,S3Mount and DirectoryBackup declarations read; not exercised
SRC-S2-006,npm:@cloudflare/computer@0.7.0,Cloudflare Computer (README),Cloudflare,2026-10-26T04:23:33Z,@cloudflare/computer@0.7.0 (dist.shasum 3524db3d6351ae067b23ec4ed4eedfe7b1b8e497),official-docs,package README (backend status and choice); answers the durable-runtime audit's open question 5
SRC-S2-007,https://e2b.dev/pricing,E2B Pricing,E2B,2026-10-26T04:00:16Z,page as fetched,vendor-claim,"states a 4 GiB default that the spike measured as 512 MiB; plan limits"
SRC-S2-008,https://docs.e2b.dev/security.md,E2B security,E2B,2026-10-26T04:21:59Z,page as fetched,vendor-claim,Firecracker claim not independently verifiable
SRC-S2-009,https://docs.e2b.dev/network/internet-access.md,E2B internet access,E2B,2026-10-26T04:21:51Z,page as fetched,official-docs,"documents dnsServers, which e2b@2.56.0 does not declare"
SRC-S2-010,https://docs.e2b.dev/sandbox/persistence.md,E2B sandbox persistence,E2B,2026-10-26T04:21:51Z,page as fetched,official-docs,also read docs.e2b.dev/sandbox.md at the same stamp
SRC-S2-011,https://www.daytona.io/docs/en/network-limits,Daytona network limits (firewall),Daytona,2026-10-26T04:10:39Z,docs v0.226 as fetched,official-docs,docs-only (no account)
SRC-S2-012,https://www.daytona.io/docs/en/isolation,Daytona isolation,Daytona,2026-10-26T04:10:57Z,docs v0.226 as fetched,vendor-claim,docs-only
SRC-S2-013,https://www.daytona.io/docs/en/persistence.md,Daytona persistence,Daytona,2026-10-26T04:11:15Z,page as fetched,official-docs,docs-only
SRC-S2-014,https://www.daytona.io/pricing,Daytona pricing,Daytona,2026-10-26T04:20:22Z,page as fetched,vendor-claim,"also billing.md and limits.md at 2026-10-26T04:20:16Z"
SRC-S2-015,https://modal.com/docs/guide/sandboxes,Modal Sandboxes guide,Modal Labs,2026-10-26T04:12:46Z,page as fetched,official-docs,docs-only
SRC-S2-016,https://modal.com/docs/guide/sandbox-networking,Modal sandbox networking and security,Modal Labs,2026-10-26T04:12:04Z,page as fetched,official-docs,docs-only; domain allowlist is beta
SRC-S2-017,https://modal.com/docs/guide/sandbox-snapshots,Modal sandbox snapshots,Modal Labs,2026-10-26T04:12:17Z,page as fetched,official-docs,memory snapshots alpha
SRC-S2-018,https://modal.com/pricing,Modal pricing,Modal Labs,2026-10-26T04:13:00Z,page as fetched,vendor-claim,
SRC-S2-019,https://vercel.com/docs/sandbox/concepts,Understanding Sandboxes (Vercel),Vercel,2026-10-26T04:13:49Z,page last_updated 2026-08-25,official-docs,"also https://vercel.com/docs/vercel-sandbox at 2026-10-26T04:13:45Z"
SRC-S2-020,https://vercel.com/docs/sandbox/concepts/firewall,Vercel Sandbox firewall,Vercel,2026-10-26T04:18:00Z,page last_updated 2026-09-16,official-docs,docs-only
SRC-S2-021,https://vercel.com/docs/sandbox/pricing,Vercel Sandbox pricing and quotas,Vercel,2026-10-26T04:18:15Z,page last_updated 2026-09-10,vendor-claim,
SRC-S2-022,https://developers.cloudflare.com/sandbox/concepts/security/index.md,Sandbox security (Cloudflare),Cloudflare,2026-10-26T04:18:30Z,page last updated 2026-10-22,official-docs,"also concepts/index.md and concepts/lifetime/index.md at 2026-10-26T04:18:31Z-04:18:32Z"
SRC-S2-023,https://developers.cloudflare.com/containers/api/durable-object-container/index.md,Durable Object container API,Cloudflare,2026-10-26T04:19:55Z,page as fetched,official-docs,docs-only
SRC-S2-024,https://developers.cloudflare.com/containers/platform/pricing/index.md,Containers pricing,Cloudflare,2026-10-26T04:20:10Z,page last updated 2026-10-05,vendor-claim,
SRC-S2-025,https://docs.microsandbox.dev/networking/overview.md,microsandbox networking,superradcompany,2026-10-26T04:20:45Z,page as fetched,official-docs,"also sandboxes/snapshots.md at the same stamp"
SRC-S2-026,https://docs.docker.com/ai/sandboxes/architecture/,Docker Sandboxes architecture,Docker,2026-10-26T04:21:21Z,page as fetched,official-docs,"closed product (docs-only); also /ai/sandboxes/ at 04:21:16Z and /ai/sandboxes/security/defaults/ at 04:21:27Z"
SRC-S2-027,docker sandbox --help (local),Docker Sandboxes CLI plugin help,Docker,2026-10-26T04:20:55Z,github.com/docker/sandboxes/cli-plugin v0.6.0 6e5a0050c0891d260905b7771493674060636b07,local-measurement,"help text only; the legacy plugin differs from the current sbx CLI; nothing created"
SRC-S2-028,https://github.com/e2b-dev/E2B,E2B SDK monorepo (forge metadata),E2B,2026-10-26T04:25:03Z,e2b-dev/E2B@a2b2caea4498766aee8fd33d3280b56744070e99,official-docs,"HEAD at probe; licence Apache-2.0 per forge; not cloned (SDK read as the published package)"
SRC-S2-029,https://github.com/e2b-dev/runtime,E2B runtime (forge metadata),E2B,2026-10-26T04:25:03Z,e2b-dev/runtime@1b46ac89015b27f866515150385e6b938c861b7a,official-docs,"HEAD at probe; former e2b-dev/infra (redirect); Apache-2.0 per forge; not cloned"
SRC-S2-030,https://github.com/daytonaio/daytona,Daytona (archived public repository),Daytona,2026-10-26T04:25:03Z,daytonaio/daytona@ec4c21b2d597091ac09ecc278f3bcc172575a987,official-docs,"archived; README states core moved to a private codebase in June 2026; LICENSE at tag v0.190.0 is AGPL-3.0; not cloned"
SRC-S2-031,https://github.com/daytona/clients,Daytona SDKs and clients (forge metadata and LICENSE),Daytona,2026-10-26T04:25:03Z,daytona/clients@81c9f87b3233f050250a835b913ce828df9cb049,official-docs,"LICENSE read at main 2026-10-26T04:11:46Z: Apache-2.0 except cli/ (AGPL-3.0); not cloned"
SRC-S2-032,https://github.com/modal-labs/modal-client,Modal client libraries (forge metadata),Modal Labs,2026-10-26T04:25:03Z,modal-labs/modal-client@4f6365df02a4a9548026eaa1113a878f276e84fd,official-docs,"HEAD at probe; Apache-2.0 per forge; modal-labs/libmodal is archived; not cloned"
SRC-S2-033,https://github.com/vercel/sandbox,Vercel Sandbox SDK repository (forge metadata),Vercel,2026-10-26T04:25:03Z,vercel/sandbox@8910e6205b1c72e1ad6ebaa2ceae236a3aa4d87f,official-docs,HEAD at probe; Apache-2.0 per forge; not cloned
SRC-S2-034,https://github.com/cloudflare/sandbox-sdk,Cloudflare sandbox-sdk (forge metadata and package LICENSE),Cloudflare,2026-10-26T04:25:03Z,cloudflare/sandbox-sdk@75d47bad3d7f0713441d98c7a7a1d313df232148,official-docs,"forge reports NOASSERTION; packages/sandbox/LICENSE (main, 2026-10-26T04:11:46Z) is Apache-2.0; not cloned"
SRC-S2-035,https://github.com/cloudflare/computer,Cloudflare Computer repository (forge metadata),Cloudflare,2026-10-26T04:25:03Z,cloudflare/computer@2b23503eac1f4efa8403908e472c472f747b61f7,official-docs,HEAD at probe; MIT per npm; not cloned
SRC-S2-036,https://github.com/superradcompany/microsandbox,microsandbox repository (forge metadata and LICENSE),superradcompany,2026-10-26T04:25:03Z,superradcompany/microsandbox@d07acf76e7234fac17dc8e941188731b037ecbbd,official-docs,"HEAD at probe (A2 discovery-lead PIN-078 is 59d14ba8eb92b24203a873b8c58a33e90d83fe18, whose LICENSE Apache-2.0 was read); repository about 1 GB, not cloned"
SRC-S2-037,https://github.com/docker/sbx-releases,Docker Sandboxes releases (forge metadata and LICENSE),Docker,2026-10-26T04:25:03Z,docker/sbx-releases@2329d12106fee653c0890152947fdd827e00cfd0,official-docs,"LICENSE: all rights reserved (proprietary); latest release v0.49.2 (2026-10-21)"
SRC-S2-038,docs/design/S2_artifacts/spike-e2b-lifecycle.md,S2 E2B lifecycle spike sheet,Heniochos S2,2026-10-26T04:15:28Z,spikes/S2-e2b-lifecycle (run.mjs sha256 6724581bcb937b4958f48241ee7377a6b03a49a9fd564855f4da7432244ddbaf),measured-spike,"one account (Hobby), one region, one hour; mechanism outcomes identical across repetitions; latencies provisional"
```

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-S2-001,S2,major,"Every remote backend except Cloudflare Containers and Docker Sandboxes leaves egress open by default; the sandbox contract creates each sandbox with the provider's deny-all in the creation call and reads the effective policy back before the first workload command",open,"F5, F19 (E2B measured; others from official docs)","L7 (kit fixtures and live legs, REQ-SEC-502, REQ-SEC-503); X4 (tier of the remote path)",docs/design/S2_remote_sandbox_manifest.md#f5
FND-S2-002,S2,major,"Provider domain allowlists are TLS server-name and Host route controls with DNS attached: on E2B a domain allowlist leaves arbitrary DNS and the resolver's whole address (8.8.8.8 on TCP 443) reachable while names are pinned to their real destinations; Modal and Vercel document open DNS or domain fronting; provider-only egress is therefore a named weaker mode",open,"F5 (measured 6/6 and 3/3), F10, F11","S5 (residual exfiltration channels); S7 (granting egress.provider-only); L7 (REQ-SEC-508)",docs/design/S2_remote_sandbox_manifest.md#f5
FND-S2-003,S2,major,"No audited backend fences an older client by generation (on E2B connecting does not rotate the holder's access); the remote ComputeFence stops every workload process of the run's sandboxes by the strongest declared method and confirms, never using a memory snapshot or pause",open,"F3, F22 (E2B kill-by-run 6/6, tag-kill 6/6, in-flight call stopped 3/3)","L7 (the effect model's AC-R3-11 remote arm); X3 (ComputeFence placement, REQ-SEC-511)",docs/design/S2_remote_sandbox_manifest.md#f22
FND-S2-004,S2,major,"A remote placement under provider deny-all reached a host-side broker through a relay carried over the harness's own command channel (36/36; 90.7 ms median); this is the default remote egress transport and needs a versioned multiplexed protocol and a digest-pinned relay executable",open,"F7, F21","X3 (relay protocol and implementation ADR); L3 (relay packaging and digest pin); L7 (throughput and long-session fixtures)",docs/design/S2_remote_sandbox_manifest.md#f7
FND-S2-005,S2,minor,"Every provider that injects credentials (E2B rules, Vercel transform, Modal outbound policy, Daytona proxy URL) holds the secret itself; provider injection is the named custody mode provider, operator-named per secret and refused for token sets, key material and principal credentials",open,"F6, F10, F11, §7.5","X1 (weaker-mode and custody vocabulary); S7 (how the operator names it); L6 (custody policy for provider-held secrets)",docs/design/S2_remote_sandbox_manifest.md#75-credentials-and-custody
FND-S2-006,S2,minor,"Isolation is declared per backend as one of microvm, gvisor, container, os-sandbox, isolate, emulated or none, and each placement declares a minimum class; vendor execution ladders (Cloudflare's) are not Heniochos tiers",open,"F13, §4.3 (Cloudflare Computer backends; Modal runtimes; Daytona classes)","X1 (vocabulary); X4 (placement minimums per tier)",docs/design/S2_remote_sandbox_manifest.md#43-isolation-classes-and-what-each-placement-requires
FND-S2-007,S2,minor,"Daytona's core moved to a private codebase in June 2026; the public repository is archived (AGPL-3.0 at its last tag) and only the SDKs (Apache-2.0) and CLI (AGPL-3.0) stay public, so Daytona is an API integration, not a self-host option",open,F9 (archived README and LICENSE files read),X5 (landscape delta),docs/design/S2_remote_sandbox_manifest.md#f9
FND-S2-008,S2,minor,"Docker Sandboxes moved to the sbx CLI with local microVMs, deny-by-default TCP, policy-enforcing DNS, host-side sentinel credential injection and a host-side MCP gateway under a proprietary licence; it is the incumbent to name for enforced-by-default claims; the host's docker sandbox v0.6.0 plugin is the older surface",open,"F15 (docs-only; CLI help read)","X5 (landscape delta); O1 (positioning claims per leg, G1-2)",docs/design/S2_remote_sandbox_manifest.md#f15
FND-S2-009,S2,minor,"The Agents JS hosted sandbox clients plumb network policy only for E2B and Vercel (none for Daytona, Modal, Cloudflare), persist natively with a tar fallback, refuse cross-process resume for Cloudflare, and carry an apiKey field in Daytona session state",open,F16 (code at the A2 pin),"X5 (landscape delta for the vendor SDK); L7 (kit check that session state carries no credentials, REQ-SEC-528)",docs/design/S2_remote_sandbox_manifest.md#f16
FND-S2-010,S2,minor,"The workspace manifest heniochos/workspace-manifest@1 (base, typed entries, mounts by reference, non-secret environment names, default credential-file exclusions, restore scope) is content-addressed and in the plan digest; the run settings' workspace field should become a reference to it",open,"F17, F25, §5","X1 (RunSettingsSpec.sandbox.workspace type and the sandbox event family); L7 (manifest fixtures AC-S2-6 to AC-S2-9)",docs/design/S2_remote_sandbox_manifest.md#53-the-document-heniochosworkspace-manifest1
FND-S2-011,S2,note,"E2B documentation runs ahead of the pinned SDK (dnsServers documented, absent from e2b@2.56.0) and the pricing page's default size (4 GiB) differs from the measured base sandbox (512 MiB); adapters read sizes from the provider and re-check documented options against the pinned SDK",open,"F1, F5","L3 (dependency re-check triggers for provider SDKs); X5",docs/design/S2_remote_sandbox_manifest.md#f1
FND-S2-012,S2,minor,"The ExecHandle refinement adds start, list (with digests), writeFile pre-image checks, ExecOptions.fence and writeSet, and ExecResult.writeSet to the seam the SDK-package note placed in contracts/compute; the seam and the sandbox event family need one declaration site",open,"F20, §4.6","X1 (census of contracts/compute types)",docs/design/S2_remote_sandbox_manifest.md#46-interfaces-typescript-flavoured-pseudo-signatures-not-code
FND-S2-013,S2,minor,"Port exposure is a decided effect with authenticated endpoints by default, but heniochos/capability@2 has no kind for exposing a port (port appears only as a scope field of net.connect); Vercel exposes ports as public URLs",open,"F10, F11, §4.9 rule 4","X1 (capability vocabulary: port exposure); S7 (approval of a public endpoint)",docs/design/S2_remote_sandbox_manifest.md#49-state-transitions-one-remote-sandbox
FND-P5-008,P5,minor,"Safety defaults differ: Pydantic Coder runs unrestricted commands on whatever workspace is attached; Deep Agents default backend has no shell; MAF local shell needs approval and Docker shell is locked down",accept,"Resolved by S2 §4.3 and §4.5: every backend is created deny-by-default whatever the provider default, shared-kernel container backends carry the non-root, read-only-root, no-capabilities and no-network lockdown, and an unconfined host executor is isolation class none, reachable only through the per-call weaken grant; the local default-on posture is the sandbox survey's REQ-SEC-100 under Q-41","S1/S2 design; S2 part landed at S2 §4.3, §4.5 (REQ-SEC-502, REQ-SEC-504); S1 part landed at the sandbox survey REQ-SEC-100; REQ-POS-508, REQ-POS-522",docs/design/S2_remote_sandbox_manifest.md §4.3
FND-P6-004,P6,major,"Vendors converge on an outbound-connected execution RPC as the harness/compute seam with approvals outside both; ExecHandle should be RPC-able, capability-declaring and authority-free",accept,"Resolved by S2 §4.6 and §7.2: ExecHandle is an RPC-able, authority-free seam with a declared and probed capability record, and the measured relay serves a remote placement over connections the harness opens outbound; the hosting part is the participant-ABI note's (§3.2, vendor-hosted modes at C2) and the seam seed is the ontology note's","A3 seam; S2 part landed at S2 §4.6, §7.2 (REQ-SEC-500, REQ-SEC-501, REQ-SEC-506); H1 part landed at the participant-ABI note §3.2 (REQ-POS-604, REQ-POS-622, REQ-POS-623)",docs/design/S2_remote_sandbox_manifest.md §4.6
FND-P6-005,P6,major,"Credential mediation at an egress proxy is implemented by Codex (credential broker) and recommended by Anthropic (proxy pattern); make it the egress default for hosted participants",accept,"Resolved: the egress default is the credential and egress note's §3.7 egress-broker contract; S2 §7.2 and §7.5 carry it to remote placements (placeholders only, the broker reached through the relay, provider-held credentials a named custody mode)","S2 part landed at S2 §7.2, §7.5 (REQ-SEC-506, REQ-SEC-509, REQ-SEC-510); egress part landed at the credential and egress note §3.7 (REQ-POS-614)",docs/design/S2_remote_sandbox_manifest.md §7.5
FND-P6-016,P6,note,"Q-33 completeness check (fresh read-only reviewer): Agents JS 4 slices complete and 5 with gaps, Codex 3 and 6, Claude Agent SDK 5 and 4 (docs-only); no positioning gap; two not previously routed (Codex StateDbHandle state database to R1; Agents JS eval entry point to E1)",defer,"Partly resolved by W1 F2 (Codex child policy inheritance read at the pin) and by S2 F16: the Agents JS hosted sandbox clients read at the pin (network policy plumbed only for E2B and Vercel, native snapshots with a tar fallback, Cloudflare refuses cross-process resume, Daytona state carries an apiKey field); remaining: the other units' design-stage gaps","S1, H1, K2, K3, K5, R1, T1, E1 per docs/planning/reviews/Q33_completeness_check.md; S2 part landed at S2 F16; S6 part landed at S6 F1, F2, F11; K5 (Agents JS memory and skills capabilities; Claude Code skills and settings pages, routed by S6); W1 part landed at W1 F2 and §9.14",docs/design/W1_subagents.md#f2; docs/design/S2_remote_sandbox_manifest.md#f16
FND-P4r1-004,P4r1,major,Kilo Agent Manager is model-callable worktree fan-out on one shared backend; only sandbox policy propagates (single-use in-memory token); no budget; .env copied into worktrees; Task subagents attenuate by deny rules,accept,"Resolved: the subagent part landed with the subagent note (carved budgets, spawn and depth limits, durable derivation and grant-token@1, isolation beyond a shared backend); the authority and positioning parts had landed; S2 §5.6 supplies the remaining worktree-creation effect: tracked content at a recorded base commit, never untracked or ignored files, tracked matches of the credential-file exclusions removed and marked skip-worktree (REQ-SEC-518, REQ-SEC-519)","W1 part landed at W1 §4.2, §5.3, §5.5, §5.6, §8 (REQ-ORC-116, REQ-ORC-119, REQ-ORC-120 to REQ-ORC-125); S2 part landed at S2 §5.6 (worktree creation with no secret files copied, W1 open question 7) (REQ-POS-716; REQ-POS-717)",docs/design/S2_remote_sandbox_manifest.md §5.6; FND-W1-016
FND-P7-006,P7,major,Declared-but-unenforced controls: Think extension per-host network lists are declarations only (blog implies enforcement); AI SDK setNetworkPolicy is optional and a silent no-op when absent,accept,"S4 part resolved by S4 F7 and §4.1 (admission refuses egress grants the bound enforcer cannot hold, REQ-SEC-416); S2 part resolved by S2 §4.5 rules 1-3: a backend applies every policy dimension its provider supports or declares it none, a no-op setter is a refusal, and the effective network policy is read back before the first command (REQ-SEC-502, REQ-SEC-503)","S2 part landed at S2 §4.5; S4 part landed at S4 F7 and §4.1 (REQ-POS-811)",docs/design/S2_remote_sandbox_manifest.md §4.5
FND-P7-008,P7,minor,"Project Think blog's Tier 0 (@cloudflare/shell) is deprecated at the pin; Think's workspace is @cloudflare/computer (external repo); sub-agents renamed dynamic agents; fibers labelled legacy in favour of Tasks",defer,"S2 part resolved by S2 F13 and §4.3: @cloudflare/computer 0.7.0 runs one workspace over container, worker-shell and worker-javascript backends of different isolation, and Heniochos tiers do not mirror the vendor ladder; the positioning readout (frozen) does not carry the package and naming changes, so that part goes to the landscape delta","S2 part landed at S2 F13, §4.3, §9.10; X5 (landscape delta: Tier 0 package, dynamic agents and Tasks naming)",docs/design/S2_remote_sandbox_manifest.md#f13
FND-S1-010,S1,major,Linux container spike: no sandbox starts under Docker's default seccomp profile; strict bwrap/srt also need an unmasked /proc; Landlock ENOSYS on Docker Desktop's linuxkit kernel; enforcement then matches macOS,defer,"S2 part resolved by S2 §6.2 and §9.1: in a container host the orchestrator is a control plane; sandboxed commands use a remote or VM backend first, the Linux backend at full strength only when the deployer relaxes the outer container (a recorded run-header fact), and the no-procfs variant only as a named weaker mode; remaining: the Linux measurements","S2 part landed at S2 §6.2, §9.1 (REQ-SEC-522); S1r1 (REQ-SEC-101; REQ-SEC-103; REQ-SEC-110)",docs/design/S2_remote_sandbox_manifest.md §9.1
FND-L1-019,L1,major,Native helpers: std-first Rust executables behind an exec boundary (argv plus policy descriptor; self-restrict then execve; reserved exit status and typed refusal; versioned protocol; digest not overridable); PTY in the helper; no N-API addon for enforcement or PTY,defer,"S4 part resolved by S4 F22 and §4.4 (the Linux egress hop is the helper's inherited-descriptor relay under the exec-boundary contract; REQ-SEC-419); the authority part landed (only the pty scope field and the probe are authority's); S2 part resolved by S2 §4.5, §7.2 and §9.7: on remote microVM backends the VM boundary replaces the helper, PTYs are provider-native and declared only when probed, and the in-sandbox relay ships as a digest-pinned executable under the same rule (REQ-SEC-506, REQ-SEC-525); remaining: the helper on a real Linux kernel and the tool-system part, whose note never dispositions it (coordinator correction per FND-S4-021: closing as accept overreached)","S4 part landed at S4 §4.4 (REQ-SEC-419); S2 part landed at S2 §4.5, §7.2, §9.7; S1r1; X3 (the tool-system part, its note being closed: PTY in the helper) (REQ-PLAT-107; REQ-PLAT-108; REQ-PLAT-109; REQ-PLAT-110)",docs/design/S4_credentials_egress.md#f22; FND-S4-021; docs/design/S2_remote_sandbox_manifest.md §9.7
FND-H1-001,H1,major,"Hosted participants can be confined on Linux with uid drop plus a fail-closed Landlock launcher (fs, TCP connect to the broker only, scope); verified against a control",defer,"S2 part resolved by S2 §6.2 and §9.4: a remote microVM with provider deny-all and the relay is the alternative box for C1 hosting and gives address-scoped egress at about 0.1-0.25 s per request (F7); remaining: the Linux measurement of the local launcher","S1r1; S2 part landed at S2 §6.2, §9.4 (REQ-SEC-506, REQ-SEC-521); H1 (REQ-HST-110, REQ-HST-111)",docs/design/S2_remote_sandbox_manifest.md §9.4
FND-H1-004,H1,major,"Credential mediation works end to end: placeholder key in the participant, real key injected by the host egress broker; the participant probes fixed ambient token paths that the box makes unreachable",accept,"S4 part resolved by S4 §3.7 and §6 row 18 (the egress-broker contract; REQ-SEC-410, REQ-SEC-411); S2 part resolved by S2 §7.2 and §7.5: remote participant boxes receive placeholders only and reach the same broker through the relay, and provider-held credentials are the named custody mode provider, recorded and refused for token sets and key material (REQ-SEC-509, REQ-SEC-510)","S4 part landed at S4 §3.7; S2 part landed at S2 §7.2, §7.5 (REQ-HST-112, REQ-HST-113)",docs/design/S2_remote_sandbox_manifest.md §7.5
FND-K3-018,K3,info,"C0 shell is non-interactive through ExecHandle; PTY sessions are C1 and depend on the sandbox's PTY capability through L1's helper",accept,"Resolved by S2 §4.6 and §9.7: ExecHandle declares pty only when the probe confirms it; local PTYs need the native helper (C1) and remote backends provide them natively; the tool-system part (non-interactive C0 shell) landed in its note","K3 part landed at the tool-system note §6.4; S1/S2 part landed at S2 §4.6, §9.7 (REQ-KRN-430; REQ-SEC-525)",docs/design/S2_remote_sandbox_manifest.md §9.7
FND-S3-005,S3,major,"Declared-but-unenforced authority silently widens (Cloudflare extension network lists, srt absent fields, DeepSeek Harness ctx.get, open reads under opaque exec); Heniochos compiles grants into monitor table, sandbox profile and egress policy at once and refuses unenforceable combinations at admission",defer,"S4 part (egress policy) resolved by S4 §4.3-§4.4: absent fields deny; HTTP rules only where observable; unenforceable egress grants refused at admission (REQ-SEC-415 to REQ-SEC-417); S2 part resolved by S2 §4.4-§4.5: the profile input is the base plus per-authorization extensions rendered per backend, the probe reports per dimension (including reads below a readable root), and no setter is a silent no-op; remaining: the per-dimension probe measured on a Linux kernel (the sandbox survey is closed)","S3; S1r1 (the per-dimension probe on Linux); S2 part landed at S2 §4.4-§4.5 (profile input and per-dimension probe); S4 part landed at S4 §4.3-§4.4 (egress policy) (REQ-SEC-215, REQ-SEC-216)",docs/design/S2_remote_sandbox_manifest.md §4.4
FND-S3-017,S3,minor,"Grants compile to a backend-neutral profile and admit exec only when the probe reports every needed dimension, so losing sandbox-exec or lacking a Windows helper is a refusal; fallback order remote backend (C1), local VM (C2), per-call human-interactive weaken; discharges Q-43's fallback plan",defer,"S2 part resolved by S2 §4.3 and §9.12: the remote backend is any SandboxProvider of class microvm rendered from the same profile, with E2B measured as the C1 candidate; the local VM backend is a microVM runtime behind the exec boundary at C2 (F14, REQ-SEC-531); remaining: the tier placement","S2 part landed at S2 §4.3, §9.12 (REQ-SEC-531); S1 (probe); X4 (REQ-SEC-240)",docs/design/S2_remote_sandbox_manifest.md §9.12
FND-R3-006,R3,major,"Ledger fencing stops a stale writer's dispatch but not its in-flight call; without compute fencing a probe-based recovery double-applied a compensable effect in 5/5 runs; the new holder must stop the old holder's executions before recovery",defer,"S2 part resolved by S2 §8.1-§8.2: the remote ComputeFence stops every workload process of the run's sandboxes by the strongest declared method and confirms, never using a memory snapshot; on E2B kill-by-run and an in-place tag-kill each stopped an in-flight call (sheet §6.2); remaining: the local Linux kill path and the conformance kit's remote arm","S2 part landed at S2 §8.1-§8.2 (REQ-SEC-511, REQ-SEC-512); S1r1 (local kill path); L7",docs/design/S2_remote_sandbox_manifest.md §8.1
FND-R3-012,R3,minor,"OBS-P4r1-003: Gemini CLI v0.65.0 checkpoints only replace/write_file calls in AwaitingApproval on the interactive path (a2a: every edit request), never shell; shipped restore deleted a user's post-snapshot untracked file and reverted the user's edit in 5/5 runs; Heniochos restore must be scoped to paths the run touched",defer,"S2 part resolved by S2 §4.7 and §8.3: snapshot kinds fs, full, dir and archive, with fs or archive before each mutating call, and write sets from a live watch or a portable digest diff, so restore touches only the run's paths; remaining: the interactive Gemini leg","S2 part landed at S2 §4.7, §8.3 (snapshot kinds, write log) (REQ-SEC-514, REQ-SEC-515); H3 (interactive leg, OBS-P4r1-003)",docs/design/S2_remote_sandbox_manifest.md §8.3
FND-S6-001,S6,major,"Every extension system audited runs extension code with host authority, in process or as child processes outside its own sandbox (Claude Code hooks, monitors and MCP/LSP servers; Codex hooks via the login shell; goose stdio spawn; pi, OpenClaw, DeepSeek Harness, Kilo, Letta, Hermes in process); Heniochos runs every extension-started process under the run's compiled sandbox profile",accept,"Resolved: the supply-chain note specifies extension processes under the run's sandbox (REQ-SEC-300, REQ-SEC-301); S2 §4.12 item 4 and §6.1 hold it on every backend, local or remote (extension-started processes run inside the run's sandbox, never in the control plane); the local backends' wrapping is the sandbox survey's REQ-SEC-100","S6 part landed at the supply-chain note F1 (REQ-SEC-300, REQ-SEC-301); S1, S2 (backends) landed at S2 §4.12, §6.1 and the sandbox survey REQ-SEC-100",docs/design/S2_remote_sandbox_manifest.md §6.1
FND-W1-013,W1,minor,"Placement follows what must be isolated: shared-process (trusted; capability discipline), process, sandbox (untrusted components, quarantined, learner and hosted children), remote; non-shared placements need grant-token@1; unenforceable placement is refused, never downgraded",defer,"S2 part resolved by S2 §4.3, §6.2, §7.6 and §8.1: the sandbox child host is a component host under the child's compiled profile with a grant token, a writer proxy and broker placements; a remote placement keeps the child's driver in a control plane with only its ExecHandle remote, fenced by the remote ComputeFence; isolation classes make refused-never-downgraded checkable (REQ-SEC-504); remaining: the tiers","W1 §5.5 (REQ-ORC-116, REQ-ORC-117); S2 part landed at S2 §4.3, §6.2, §7.6, §8.1 (child host, remote fence); X3 (tiers)",docs/design/S2_remote_sandbox_manifest.md §6.2
FND-S4-005,S4,minor,"OBS-P7-004 readout: Think's per-host extension network list is still a declaration (any non-empty list inherits the Worker's network) at cloudflare/agents@321814b6c13f; at vercel/ai@20c4031d1fc5 just-bash omits setNetworkPolicy, Vercel delegates it to the hosted platform, and the contract still treats a missing setter as a no-op",accept,"Resolved by S2 §4.5 rules 1-3 and F16: no Heniochos backend treats a missing policy setter as a no-op; it applies every dimension its provider supports, reads the effective policy back, or declares the dimension none so admission refuses (REQ-SEC-416 holds on every backend; REQ-SEC-503)",S2 part landed at S2 §4.5 (REQ-SEC-416; REQ-SEC-503),docs/design/S2_remote_sandbox_manifest.md §4.5
FND-S4-024,S4,minor,"Routing and cross-note with the subagent note: S4 open question 10 and FND-S4-016's landing address the subagent unit, which is closed, asking that child authority instances verify grant-token@1 through the custody process (refining the authority note's §5.7); neither the subagent note (whose children verify the chain) nor S4 (whose custody process is unreachable from every placement) says how sandbox and remote children reach the custody verify operation",defer,"S2 part resolved by S2 §7.6: sandbox children send verify as a control message to the parent's Spawner, which calls custody outside the box; remote children's drivers stay in a control plane, and a driver on another server verifies over the engine channel; a remote sandbox never verifies tokens; remaining: the convergence of the verify path and the verify operation in the authority contract","X3 (the verify path for sandbox and remote children through the Spawner membrane); X1 (the verify operation in the authority contract); S2 part landed at S2 §7.6 (remote placements)","docs/design/S4_credentials_egress.md open question 10, §5.5; docs/design/W1_subagents.md §5.3, §5.5; docs/design/S2_remote_sandbox_manifest.md §7.6"
```

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-R3-002,"For each remote sandbox backend S2 evaluates, can a takeover fence the previous holder's session (a generation that refuses older requests, or kill-by-run), and does the backend expose a per-run write log for scoped restore?",S2,S2 start,"Per-backend API reading at pinned docs or SDK code, plus one probe per backend with an existing account (Q-17), recording fence and write-log support",REQ-RUN-333 (remote compute fencing); REQ-RUN-329 (scoped restore),docs/design/S2_remote_sandbox_manifest.md §8.2; docs/design/S2_artifacts/spike-e2b-lifecycle.md §6.2,satisfied
OBS-A2-004,What E2B plan tier and remaining credit does the operator account have before S2's first paid leg? (superseding row 2026-10-26: tier Hobby inferred from a refused 2 h timeout; no documented API endpoint exposes the credit balance),Coordinator (operator's E2B dashboard),Before the next E2B paid leg,Plan tier and credit balance recorded without secrets (console or API statement),E2B paid legs beyond free credit,docs/design/S2_remote_sandbox_manifest.md §11 and resource-log.csv,open
OBS-S2-001,"Do the documented egress, fence and snapshot semantics of a second remote backend (Modal, Vercel or Daytona) hold when probed: deny-all including DNS, name pinning under a domain allowlist, kill-by-run with confirmation, snapshot kinds and a verified empty teardown?",L7,When an account exists under Q-17 approval (proposed §Q row in the S2 note),"Measured spike with the S2 probe set (N >= 3 per cell) on the provider's free tier, cost at list price",REQ-SEC-530 live layer for that backend; REQ-SEC-502; REQ-SEC-511,docs/design/S2_remote_sandbox_manifest.md §3,open
OBS-S2-002,"Does E2B's SOCKS5 egressProxy tunnel every outbound TCP connection of a sandbox to a broker endpoint reachable from E2B, fail closed when the endpoint is down, and leave no path around it?",L5,When a self-host server with a public broker endpoint exists,"Measured probe: direct egress, tunnelled egress, endpoint down, and an update that omits egressProxy, recorded against the broker's log",REQ-SEC-507,docs/design/S2_remote_sandbox_manifest.md §7.3,open
OBS-S2-003,"Under E2B deny-all, is the resolver address (8.8.8.8) unreachable on every port, and does dnsServers: [] (documented, not in e2b@2.56.0) close DNS under a domain allowlist once the pinned SDK declares it?",L7,When the pinned E2B SDK declares dnsServers,Measured probe on the E2B free tier with the S2 egress cells,REQ-SEC-502; REQ-SEC-508,docs/design/S2_remote_sandbox_manifest.md F5,open
OBS-S2-004,"Can a local microVM runtime (microsandbox through its executable, or Docker sbx) serve as the local VM backend under the sandbox contract on macOS and Linux hosts: probe per dimension, deny-all egress with the broker hop, fs snapshot and fence?",L7,When installing the runtime is approved (proposed §Q row in the S2 note),"Measured spike on a host with the runtime installed, with every object it creates removed afterwards",REQ-SEC-531; S3 REQ-SEC-240 fallback step 2,docs/design/S2_remote_sandbox_manifest.md F14,open
```

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
S2,sandbox_usd,0.006295,USD,estimate,"E2B sandboxes (base, 2 vCPU 512 MiB) invocation 1: 9 sandboxes 208.1 sandbox-s at $0.000014/vCPU-s + $0.0000045/GiB-s (https://e2b.dev/pricing retrieved 2026-10-26T04:00:16Z); free-tier credit; cash 0",2026-10-26T04:09:04Z
S2,sandbox_usd,0.006142,USD,estimate,"E2B sandboxes invocation 2: 12 sandboxes 203.0 sandbox-s at list price (same page); free-tier credit; cash 0",2026-10-26T04:13:39Z
S2,sandbox_usd,0.000219,USD,estimate,"E2B sandboxes invocation 3 (egress only): 3 sandboxes 7.2 sandbox-s at list price (same page); free-tier credit; cash 0",2026-10-26T04:14:44Z
S2,sandbox_usd,0.000368,USD,estimate,"E2B sandboxes invocation 4 (egress only): 3 sandboxes 12.2 sandbox-s at list price (same page); free-tier credit; cash 0",2026-10-26T04:15:17Z
S2,elapsed_minutes,50,,actual,"S2 worker session 2026-10-26T03:55:06Z to the final check (WIP heartbeats), including the E2B spike (04:04:50Z-04:15:28Z)",2026-10-26T04:44:54Z
S2,inference_usd,,USD,not-measured,"S2 worker session; no paid model calls; host inference not metered; blank is unknown never zero",2026-10-26T04:44:54Z
```
