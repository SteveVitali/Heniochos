# spikes/S4-egress-broker — THROWAWAY

> **Throwaway spike.** Not product code. Nothing outside this directory may import, require,
> reference in a build config, or copy code from it. It may be deleted at any time without loss:
> the durable result is the measurement sheet
> `docs/design/S4_artifacts/spike-egress-broker.md`.

- **Owning unit:** `S4` (`docs/design/S4_credentials_egress.md`)
- **Question:** Can a minimal egress broker that runs outside the orchestrator's event loop (a child process) inject a credential that a macOS-sandboxed workload never holds, enforce a deny-by-default allowlist with method and path rules and a pre-call gate, record a metadata-only decision for every request, and what does it add per request?
- **Budget:** local only, $0. No provider calls, no network beyond 127.0.0.1 (one control probe sends a connect attempt to the never-routed TEST-NET-1 address 192.0.2.1).
- **Credentials (names only):** none. The only "secret" is a random throwaway value generated at run time, written to a 0600 file outside the sandbox's read set, never printed, never in argv or env, overwritten and deleted at the end. The keychain probe uses a throwaway keychain file created and deleted by the run (the user's login keychain and search list are not modified; the run checks the search list before and after).
- **Dependencies:** none (node: built-ins only), so there is no lockfile.

## Layout

```
spikes/S4-egress-broker/
  README.md          this file
  package.json       "private": true, no dependencies
  run.mjs            orchestrator: keystore file, mock upstream, broker (child process or in-process),
                     sandbox profiles, probes, latency conditions, secret scan, cleanup
  inputs/upstream.mjs  mock model provider on 127.0.0.1 (checks x-api-key; /v1/reflect reflects it on purpose)
  inputs/proxy.mjs     the minimal egress broker (route mode, forward-proxy deny, gate, decision records)
  inputs/child.mjs     the workload (sandboxed, or unsandboxed as the control)
  out/               raw outputs (gitignored): results.json, decisions.jsonl, generated profiles
```

## Run

```sh
# from the repo root; macOS only (uses /usr/bin/sandbox-exec and /usr/bin/security)
node spikes/S4-egress-broker/run.mjs --reps 30 --warmup 5 --gap-ms 25
```

## Rules

1. No real credentials; no provider calls; the throwaway value never leaves the keystore file, the broker's memory and the mock upstream's memory.
2. The sandboxed workload gets an explicit environment allowlist (placeholder, route token, ports, paths).
3. Before anything from `out/` is summarised into `_artifacts/`, the run scans every output file and every captured workload output for the throwaway value (reported as counts only).
4. The owning worker writes only this tree, its note, its `_artifacts/` and its WIP path.
