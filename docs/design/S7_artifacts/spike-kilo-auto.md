# Spike measurement sheet — S7 / kilo-auto

## 1. Identity

| Field | Value |
|---|---|
| Unit / slug | S7 / kilo-auto |
| Question | Does Kilo v7.8.15 under --auto approve doom_loop after three repeated tool calls? |
| Claim type | mechanism; startup diagnostic only, behavior unobserved |
| Spike code | spikes/S7-kilo-auto/; uncommitted WIP, throwaway |
| Author | S7 native worker, GPT-6 Astra xhigh |
| Started / finished | 2026-10-26T20:24:14Z / 2026-10-26T20:24:14Z (source diagnostic) |

## 2. Environment

| Field | Value |
|---|---|
| Host | macOS14.4 (23E214), arm64 |
| CPU / RAM | Apple M3 Pro / 38,654,705,664 bytes |
| Runtimes | existing Bun1.4.3; Node v25.2.1 launcher |
| Test source | Kilo-Org/kilocode@5cc65d1212b00609f9bba7bd25780aa5e64f516d; external immutable A2 clone |
| Dependencies | None installed. Source clone had no node_modules; missing yargs stopped startup. Private package has no dependency graph or lockfile. |
| Remote services | None invoked. Registry metadata read only; no provider/model endpoint. |
| Credentials | none; provided no; child receives no ambient environment or .env |
| Network conditions | Application never reached provider startup. Registry metadata fetched over HTTPS; no behavior inference from network absence. |

## 3. Budget pre-flight

n/a (local diagnostic only). STOP-PAID, Docker hold and no runtime/model download remained in force. No provider cost or free-tier credits consumed; measured direct paid spend is $0 because there were zero calls, not an unknown price estimate.

## 4. Commands

From repository root:

```sh
node spikes/S7-kilo-auto/probe-source.mjs
```

Exact spawned command:

```text
/Users/stevenvitali/heniochos-audits/_tools/L1/bun-v1.4.3/bun-darwin-aarch64/bun
  --no-install --no-env-file
  --cwd /Users/stevenvitali/Heniochos/spikes/S7-kilo-auto/out/workspace
  /Users/stevenvitali/heniochos-audits/Kilo-Org__kilocode/packages/opencode/src/index.ts
  --version
```

Explicit child environment names: HOME, XDG_CONFIG_HOME, XDG_CACHE_HOME, XDG_DATA_HOME, TMPDIR, PATH, TERM, CI, DO_NOT_TRACK, DISABLE_TELEMETRY. HOME/XDG/TMP paths are owned out/ descendants; PATH is /usr/bin:/bin. No inherited secret values. Hard timeout15,000ms; max stdout/stderr buffer1MiB; nonpersistent child. No real program checkout was used as participant workspace.

Registry metadata GET: `https://registry.npmjs.org/%40kilocode%2Fcli-darwin-arm64`, retrieved 2026-10-26T20:32:32Z, selected version7.8.15. Full nonsecret selected metadata is retained in [kilo-artifact-metadata.json](kilo-artifact-metadata.json). No tarball fetched.

## 5. Inputs

| Input | Identity | sha256 / notes |
|---|---|---|
| Diagnostic entry | probe-source.mjs | 5661b0faec20fa7dd5a2f5180ac74889fa704c13ff7e6153e249b803c8c994f6 |
| Application source | A2 full SHA above | Exact source, no working-tree edits; no binary build |
| Isolated workspace | empty owned out/workspace | No fixture tools ran; no source/program task files copied |
| Selected metadata | kilo-artifact-metadata.json | 54a681e74676868cba32ac3cec7ca6913fb8c6f545609eb030a7ac16058cb815 |

## 6. Raw results

| Rep | Condition | Exit | Provider requests | Tool calls | Outcome |
|---|---|---|---|---|---|
| 1 | existing Bun, pinned source, no install, --version | 1 | 0 | 0 | not-scorable for required CLI behavior; diagnostic observed |

stdout was empty. Complete stderr:

```text
error: Cannot find package 'yargs' from '/Users/stevenvitali/heniochos-audits/Kilo-Org__kilocode/packages/opencode/src/index.ts'

Bun v1.4.3 (macOS arm64)
```

No timeout/error signal, process exited normally with status1. Raw JSON `spikes/S7-kilo-auto/out/source-result.json` sha256 `2b4abdda90b1d5fd7e17795434b9e7d0f51f55cb0b09591c2a636432be588f8a`; all material facts reproduced above so deleting out/ loses no cited evidence.

Required application artifact metadata:

| Field | Value |
|---|---|
| Name/version/platform | @kilocode/cli-darwin-arm64@7.8.15 / macOS arm64 |
| Published | 2026-10-19T23:43:32.837Z |
| Seven-day eligibility | 2026-10-26T23:43:32.837Z |
| Age at recorded GET | 593,339 whole seconds, below604,800 |
| dist.shasum | ffe5704a499b2af1837ace0ceb40b28a1c915849 |
| Unpacked size / files | 276,542,535 bytes / 409 |
| Download/install | none; no applicable security-fix exception identified |

The source path eagerly imports yargs, TUI and workspace packages and declares a large dependency graph/catalog. Existing Bun alone cannot resolve it. The coordinator explicitly limited this to a narrow diagnostic rather than a large installation to work around the artifact floor. A compiled artifact download was not admitted.

## 7. Repetitions and variance

One diagnostic; zero behavior trials; zero warmups. No timing/performance claim, no mean/variance/CI or pass rate. Behavioral not-scorable count1, distinct from a failing approval guard. N≥5 timing rule is not applicable.

## 8. Knob-effect check

`--auto` was not reached; no behavior variation tested. The knob is **unobserved**, not declared inert from static source.

## 9. Cost per paid batch

No paid batch, provider/model or tokens. Direct paid spend0USD, actual zero calls. Registry traffic is an ordinary metadata fetch; no account/purchase.

## 10. Limitations and threats to validity

Startup is not a tool-loop test. Exact application artifact was young, source dependencies absent; no patched/mocked implementation is substituted for the requested shipped CLI. P4/P4r1 source inference cannot satisfy OBS-P4r1-004. No installed binary/version execution or release conformance observed.

## 11. Result and scope

OBS-P4r1-004 stays **open**. Future X4 execution requires an admitted exact artifact after eligibility, isolated HOME/scratch repository, nonsecret loopback scripted provider, identical tool request repeated three times under --auto, and an observed permission ask/resolution. Suggested hard bounds: six provider requests, four tool calls,30s wall time, zero credentials, owned-process cleanup; report actual counts. The later worker must validate safe loopback-only startup/configuration and exact CLI protocol rather than assuming this outline is a runnable fixture. No later run was scheduled or authorized to widen the present session restrictions.

## 12. Hygiene

| Check | Result |
|---|---|
| Secret/term sweeps | Final S7 validation reports in progress.md; no credentials used |
| Raw redaction | n/a: no headers/environment values captured; explicit environment names only |
| Import boundary | Probe imports Node built-ins only; externally pinned source is the test subject, no product code imports spikes |
| Workspace / processes | Owned isolated out/ paths; child exited1; no background process or Docker action |
| Reproducibility | No lockfile because no dependency installation; runtime and source identities above |

## 13. Proposed resource-log rows

The primary note supplies S7's single elapsed-time row and0USD local-probe row; do not merge duplicate resource rows from this sheet.
