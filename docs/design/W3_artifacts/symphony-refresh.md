# W3 — Symphony targeted current-source refresh

This is a static refresh supporting W3 F1/F2, not a full vertical-slice audit, release-binary test or after-wave-3 observation closure. OBS-P8-005 remains **open** at its original **After wave 3** readout.

## Identity and independently executed probes

- Existing A2/P8 pin: `openai/symphony@be10a1b79df723d6d7612b5651c8522704dafb2e`.
- Clone: `/Users/stevenvitali/heniochos-audits/openai__symphony`.
- `git ls-remote https://github.com/openai/symphony.git HEAD refs/heads/main`, stamp **2026-11-01T20:58:44Z**, independently returned that full SHA for HEAD and main.
- `node docs/planning/tools/delta-check.mjs --repo openai/symphony`, stamp **2026-11-01T20:58:57Z**, saved in `symphony-delta.txt`; result `none` for the manifest delta set (reported name/archive/license/release/ahead checks). No new pin was needed. This does not check unknown third-party implementations.
- Pinned read window **2026-11-01T20:58:57Z–2026-11-01T21:00:35Z**, bounded by actual WIP date-u heartbeats.

Partial-clone reads were one file at a time with:

```sh
git -c gc.auto=0 -C /Users/stevenvitali/heniochos-audits/openai__symphony show be10a1b79df723d6d7612b5651c8522704dafb2e:SPEC.md
git -c gc.auto=0 -C /Users/stevenvitali/heniochos-audits/openai__symphony show be10a1b79df723d6d7612b5651c8522704dafb2e:elixir/lib/symphony_elixir/orchestrator.ex
git -c gc.auto=0 -C /Users/stevenvitali/heniochos-audits/openai__symphony show be10a1b79df723d6d7612b5651c8522704dafb2e:elixir/lib/symphony_elixir/agent_runner.ex
git -c gc.auto=0 -C /Users/stevenvitali/heniochos-audits/openai__symphony show be10a1b79df723d6d7612b5651c8522704dafb2e:elixir/lib/symphony_elixir/codex/app_server.ex
```

Outputs were saved only in W3 WIP for selective numbered/range reads. No historical tree-wide grep/log, clone HEAD movement, install, build, tests, model call or external mutation occurred. No exact artifact/runtime footprint or timing benchmark is claimed.

## Readout

| Original question | Exact read scope | Observation and limit |
|---|---|---|
| Has SPEC left Draft v1? | SPEC lines 1–45 (§1 and header), full §18 | Header remains Draft v1; language-neutral intent does not imply a mature persisted implementation |
| Retry queue and session metadata persisted? | Full SPEC §14.3 (1690–1704) and §18 (2204–2251); orchestrator State/init 24–79 and retry scheduling 1034–1088 | Spec explicitly describes in-memory restart and retains persistence TODO; inspected retry path stores timer/token/metadata in state and schedules process messages. Not a full negative audit of every extension |
| Non-Codex runner? | Full SPEC §10 (950–1178); AgentRunner 1–22/82–119 and AppServer initialization 275–296 | Spec targets Codex app-server; inspected runner directly calls AppServer. Does not prove no compatible shim or third-party implementation exists |
| Recipe authority/configuration? | SPEC §5.1–5.2, §5.3.4, §5.4, §6.1–6.2 | Versioned template/config and shell-hook contract read; W3 retains bounded data recipe but independently derives its authority separation |
| Scheduling/reconciliation/workspace pattern? | SPEC §8.2–8.5 and §9; orchestrator 421–441 | Eligibility, slots, retry and terminal/nonactive reconciliation specified; W3 replaces volatile execution identity and immediate terminal cleanup with its durable gates |

This scope has one project and targeted code/spec paths. Other vertical slices, tests, adapters, dashboard and release artifacts were **not read** for W3 and remain outside this targeted refresh; no label claims a complete code audit. P8's original exclusions and inherited observation gate remain visible in W3 §§2/9 and What I did not examine. Current accepted Heniochos contracts supply the proposal; their earlier runtime measurements are not new W3 measurements.

## Other source fetches and design evidence

At **2026-11-01T20:59:55Z**, one web fetch batch read the official GitHub webhook-validation, issues REST and pull-requests REST pages named in SRC-W3-002–004. Each source is docs-only and mutable at its fetch stamp. The pages support bounded surface selection and signature handling, not a positive claim of mutation idempotency, transactional issue revisions or provider-side fencing. W3's exact operations remain engineered and live-gated.

No Helix implementation was read/copied in this refresh; P8's positioning context stays under Q-34. No new multi-project implementation audit was performed. OpenHands automation/cloud-agent sources remain discovery leads rather than inherited proof.

## Resource and interruption limits

No paid calls, hosted participants, live tracker/forge writes, accounts, installs or Docker operations ran. Incremental paid API spend for this unit is 0 USD; research-worker inference cost is not measured. An observed inactivity/wall-clock gap was reported by the coordinator; cause not diagnosed; the retained-context heartbeat at **2026-11-01T22:22:48Z** confirms continuation with no pending tool. No active duration is inferred from the inactive interval, and no source was re-read solely because wall time advanced.

Recorded at: 2026-11-01T22:27:26Z (date -u at artifact write).
