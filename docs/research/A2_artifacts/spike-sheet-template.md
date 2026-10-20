# Spike measurement sheet — <UNIT> / <slug>

<!-- Copy to docs/<research|design>/<UNIT>_artifacts/spike-<slug>.md. Fill every field; write
     "n/a (<reason>)" rather than deleting one. Never write a key, token or credential value:
     credentials appear only as names with provided: yes/no. -->

## 1. Identity

| Field | Value |
|---|---|
| Unit / spike slug | `<UNIT>` / `<slug>` |
| Question answered (one sentence) | |
| Claim type | mechanism \| performance \| cost \| fidelity  (performance from one unreplicated run is `provisional`, meta-plan §6.2) |
| Spike code | `spikes/<UNIT>-<slug>/` at commit `<git rev of the spike tree, or "uncommitted WIP">` |
| Author / session | |
| Started / finished | `<date -u +%FT%TZ>` / `<date -u +%FT%TZ>` |

## 2. Environment

| Field | Value |
|---|---|
| Host OS / version / arch | e.g. macOS 14.4 (23E214) arm64 — from `sw_vers`, `uname -m` |
| CPU / RAM | from `sysctl -n machdep.cpu.brand_string hw.memsize` or `/proc/cpuinfo`, `free -b` |
| Runtime versions | `node --version`, `bun --version`, `deno --version`, `python3 --version`, `docker version --format …` |
| Dependency versions | lockfile path + `shasum -a 256 <lockfile>`; list the packages under test with exact versions |
| Remote services | provider / endpoint / region / plan tier (e.g. E2B Hobby); model IDs **exactly as returned by the API** |
| Credentials used | names only, each `provided: yes/no` (Q-24) |
| Network conditions | e.g. home broadband; VPN on/off; proxy |

## 3. Budget pre-flight (paid legs only; skip with "n/a (local only)")

| Leg | Provider / model | Calls or trials (max) | Max input tokens / call | Max output tokens / call | Unit prices (source URL, retrieved stamp) | Worst-case USD | Unit allocation remaining before leg |
|---|---|---|---|---|---|---|---|
| L1 | | | | | | | |

Go/no-go rule: run the leg only if worst-case ≤ remaining unit allocation (allocation minus logged actual+estimate spend) and `node docs/research/A2_artifacts/tools/budget-status.mjs --plan <UNIT>=<worst-case USD>` exits 0. Otherwise stop and report a proposed reserve draw. Any new account, plan or purchase: stop and ask (Q-17).

Hard caps in the spike code: `max_tokens` per call, max calls/turns, wall-clock timeout, and a running cost meter that aborts at the leg's worst-case figure.

## 4. Commands

```sh
# exact commands, in order, from the repo root; secrets come only from the environment
node --env-file=.env spikes/<UNIT>-<slug>/run.mjs --reps 5 --out spikes/<UNIT>-<slug>/out/
```

## 5. Inputs

| Input | Path or description | sha256 | Notes |
|---|---|---|---|
| | `spikes/<UNIT>-<slug>/inputs/…` | | no secrets, no proprietary material |

## 6. Raw results

<!-- One row per repetition. Paste numbers as produced; summarize large raw files and record their
     sha256 (raw outputs stay in spikes/<UNIT>-<slug>/out/, which is gitignored). -->

| Rep | Condition / arm | Metric 1 (unit) | Metric 2 (unit) | Outcome (pass / fail / not-scorable) | Notes |
|---|---|---|---|---|---|
| 1 | | | | | |

Raw output files: `<path>` sha256 `<hash>` (size, line count).

## 7. Repetitions and variance

| Condition | N | Mean | Median | Std dev | Min | Max | 95 % CI or IQR | Not-scorable count |
|---|---|---|---|---|---|---|---|---|
| | | | | | | | | |

- Local timing measurements: N ≥ 5 per condition, warm-up runs discarded and counted.
- Paid model or participant legs: N ≥ 3 per cell where the allocation allows; otherwise label the cell `single-sample (provisional)`.
- `not-scorable` is missing data, not failure; report it separately and never fold it into a pass rate.

## 8. Knob-effect check

| Parameter varied | Values | Observable effect? (yes / no / not tested) | Evidence (rows) |
|---|---|---|---|
| | | | |

A parameter with no observable effect is reported as *inert*, not as a result.

## 9. Cost per paid batch

| Batch | Provider / model | Calls | Input tok | Cached-read tok | Output tok | Provider-reported cost | Computed cost (tokens × list price) | measure_kind | Pricing source + retrieved |
|---|---|---|---|---|---|---|---|---|---|
| | | | | | | | | actual \| estimate \| not-measured | |

Unknown cost is `not measured`, never 0. Free-tier or prepaid credit consumption is logged as `estimate` at list price with the note `free-tier credit; cash 0` and counts against the unit allocation (A2 §9.4).

## 10. Limitations and threats to validity

- Host and network specificity; cold vs warm caches; provider-side variance; model version drift; small N; anything not exercised.

## 11. Result and scope

- What the evidence shows, at what claim type and acceptance layer (`engineered`, `fixture-verified`, `live-executed`).
- What it does not show.

## 12. Hygiene

| Check | Result |
|---|---|
| `node --env-file=.env docs/research/A2_artifacts/tools/secrets-sweep.mjs` (default scope) | clean / hits (file and variable names only) |
| Raw captures redacted (Authorization, x-api-key, api-key, cookie headers; env dumps) | yes / n/a |
| Spike tree imports nothing from outside `spikes/<UNIT>-<slug>/` except declared deps | yes |

## 13. Proposed resource-log rows

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
<UNIT>,inference_usd,<amount or blank>,USD,<actual|estimate|not-measured>,<provider/model; calls; tokens; pricing URL>,<date -u +%FT%TZ>
<UNIT>,elapsed_minutes,<minutes>,,actual,<spike wall-clock incl. debugging>,<date -u +%FT%TZ>
```
