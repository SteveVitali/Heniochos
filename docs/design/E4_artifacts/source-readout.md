# E4 bounded source readout

Recorded from exact source reads, not execution of the inspected code. First source-read window: **2026-10-27T00:29:58Z–2026-10-27T00:35:25Z**. Initial file equality measurement: **2026-10-27T00:35:25Z**. The reproducible verification command below regenerates the CSV with its own per-file `date -u` measurement stamps. No repository checkout moved, inspected upstream code ran, dependency installed, model API was called or Docker operation occurred; the local comparison script did run.

## OpenEnv — OBS-E1-001

Manifest pin: `huggingface/OpenEnv@c696fe24f754d40dfed5f93a0c3c0fbd53d08c6c`. Then-latest release: v0.10.0, `huggingface/OpenEnv@21fbb0ecb2a3e74110b59cf38a1b195decc75c88`. Clone: `/Users/stevenvitali/heniochos-audits/huggingface__OpenEnv`. The forge redirects to openenv/OpenEnv; the manifest identity is retained.

Every one of these grader files was read in full at **both** exact pins, by the worker (not merely delegated):

| Path under src/openenv/validation/graders/ | Complete read range |
|---|---|
| `__init__.py` | 1–174 |
| `runtime/__init__.py` | 1–11 |
| `runtime/basic.py` | 1–226 |
| `runtime/network.py` | 1–132 |
| `static/__init__.py` | 1–5 |
| `static/manifest.py` | 1–72 |

Additional worker reads at both pins: `src/openenv/validation/runner.py` 89–97 and 399–421; `tests/test_validation/test_runtime_execution.py` 440–478; RFC008 1–6, 87–108, 168–205 and 328–350. The file comparison hashes entire bytes for these extra files, which is **not** a claim that their full contents were read.

Exact behavior anchors:

- Built-in registry: `huggingface/OpenEnv@c696fe24f754:src/openenv/validation/runner.py#L89-L97` and `huggingface/OpenEnv@21fbb0ecb2a3:src/openenv/validation/runner.py#L89-L97`.
- Missing semantic/runtime checks return SKIP with an unimplemented reason: `huggingface/OpenEnv@c696fe24f754:src/openenv/validation/runner.py#L399-L421` and `huggingface/OpenEnv@21fbb0ecb2a3:src/openenv/validation/runner.py#L399-L421`.
- A source test expects semantic.oracle_max SKIP: `huggingface/OpenEnv@c696fe24f754:tests/test_validation/test_runtime_execution.py#L462-L468` and `huggingface/OpenEnv@21fbb0ecb2a3:tests/test_validation/test_runtime_execution.py#L462-L468`. Tests were read, never run.
- RFC remains In Review: `huggingface/OpenEnv@c696fe24f754:rfcs/008-environment-auto-validation.md#L1-L6` and `huggingface/OpenEnv@21fbb0ecb2a3:rfcs/008-environment-auto-validation.md#L1-L6`.
- Intended oracle/floor/judge and containment checks: `huggingface/OpenEnv@21fbb0ecb2a3:rfcs/008-environment-auto-validation.md#L168-L205`; intended canaries/leakage: `huggingface/OpenEnv@21fbb0ecb2a3:rfcs/008-environment-auto-validation.md#L328-L350`. These are docs at pin, not shipped checks.
- Static manifest grader validates configured bounds, not observed semantic performance: `huggingface/OpenEnv@21fbb0ecb2a3:src/openenv/validation/graders/static/manifest.py#L26-L48`.
- Reset reward None is expressly allowed: `huggingface/OpenEnv@21fbb0ecb2a3:src/openenv/validation/graders/runtime/basic.py#L79-L110`.

Answer to the original question: the requested built-in semantic graders have **not shipped in this inspected tree/release**; therefore their RFC behavior is not demonstrated. Third-party loaders exist but were not an inventory of all external graders. The original required evidence is source read plus RFC status, now complete; the proposed satisfied status makes no execution claim.

Forge metadata calls, independently read by the worker:

| Command | `date -u` stamp | Relevant result |
|---|---|---|
| `gh api repos/huggingface/OpenEnv/releases/latest` | 2026-10-27T00:35:02Z | v0.10.0; published 2026-10-22T06:11:33Z; draft false; prerelease false; release URL https://github.com/openenv/OpenEnv/releases/tag/v0.10.0 |
| `gh api repos/huggingface/OpenEnv/git/ref/tags/v0.10.0` | 2026-10-27T00:35:03Z | annotated tag object ca60088cab4b122405d88aba343b709ae4ac72a0 |
| `gh api repos/huggingface/OpenEnv/git/tags/ca60088cab4b122405d88aba343b709ae4ac72a0` | 2026-10-27T00:35:04Z | peeled commit 21fbb0ecb2a3e74110b59cf38a1b195decc75c88 |

Read pattern, once per file and exact pin:

```sh
git -c gc.auto=0 -C /Users/stevenvitali/heniochos-audits/huggingface__OpenEnv show <full-sha>:<one-path>
```

Reproducible local hash/line comparison command (no inspected code executes):

```sh
python3 docs/design/E4_artifacts/compare-sources.py
```

The script invokes exact one-file `git show` calls with `gc.auto=0`, computes Git blob identity plus SHA-256 and writes LF CSV. [source-file-comparison.csv](source-file-comparison.csv) records nine identical file pairs. This is `local-measurement`, not runtime validation or performance evidence. No tree-wide grep or log-p on a non-HEAD commit was used.

## RewardKit — OBS-E1-004

Required manifest pin: `harbor-framework/harbor@96ff9c6db90cc015f0fc0987d896670c9c5f1fad`; clone `/Users/stevenvitali/heniochos-audits/harbor-framework__harbor`. Worker read **reward.py 1–415 and runner.py 1–813 in full** within 2026-10-27T00:29:58Z–2026-10-27T00:32:18Z; a truncated output's runner.py 360–470 range was explicitly reread. Same exact-file `git -c gc.auto=0 -C <clone> show <full-sha>:<path>` pattern; no runtime.

| Exact source anchor | Static conclusion |
|---|---|
| `harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/reward.py#L99-L118` | One run is returned unchanged; otherwise criteria align by zip; only error-free samples vote; ascending index `(len-1)//2` is lower median and descending high=True gives upper median; with zero votes the first sample is retained; raw samples and scale-dependent agreement are recorded. |
| `harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/reward.py#L339-L364` | Runs judge.samples in parallel; criteria take ordinary/lower median, guard high=True; usage merged across runs. |
| `harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/reward.py#L372-L384` | Penalizing nonerrored positive guard caps score at zero; an errored guard does not trigger this numeric penalty. |
| `harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/reward.py#L68-L96` | Numeric aggregate itself does not exclude error outcomes; empty list gives zero; required/all/any/other policies differ. |
| `harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/runner.py#L119-L145` and `harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/runner.py#L146-L169` | Environment can override judge/model/reasoning effort, so requested config alone is incomplete identity. |
| `harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/runner.py#L610-L640` and `harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/runner.py#L641-L652` | Nested group aggregation and four-decimal rounding are additional effective score semantics. |
| `harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/runner.py#L678-L683` | Runner writes reward/details. This is source behavior, not a witnessed fresh result. |
| `harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/runner.py#L686-L708` | Multiple unisolated writable agent judges are refused unless yolo; this check is not proof of process containment. |
| `harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/runner.py#L711-L744` | Default concurrency is programmatic 8, LLM 8, agent 2, subject to caller configuration. No throughput inferred. |

The source-read question is answered; no judge calibration, error frequency, guard adequacy, isolation or performance was observed. The design preserves legacy behavior as reported evidence and explicitly chooses stronger required-error handling for new Heniochos validation.

## Canonicalization and signatures

- RFC 8785 text, https://www.rfc-editor.org/rfc/rfc8785.txt, fetched **2026-10-27T00:33:33Z**; read §§3.1–3.2 for input restrictions, recursive UTF-16 key ordering, unchanged strings and ordered arrays. This is a normative specification, not a cryptographic implementation audit.
- DSSE GitHub master metadata read **2026-10-27T00:33:33Z**, exact commit `secure-systems-lab/dsse@b531b787bb3e5f0c3e1c19cee84da1c5d569b061`. Exact raw `protocol.md` and `envelope.md` fetched/read **2026-10-27T00:33:45Z**. Protocol version 1.0.2 (May 10 2024); typed PAE, keyid hint and external algorithm/trust policy. No package installed, clone created, key generated or signature executed.

## Accepted contract and qualification reads

Local design material is **derivation**, never prior-program or a new measurement. Source-read log in `docs/planning/work/E4/progress.md` records actual bounded windows. Read anchors: E2 §§3.3–3.4/4.5/5/6; R2 §§3.3/4/7.1–7.6; L6 §§5.1/6.3–6.5; R3 §§4.1–4.4; R4 §§5.2–5.4/6.2; I1 §§3.6–3.7; T3 §§3.2–3.4/4.5; K6 §§4.1/4.6/5.1–5.3; E5 §§4/5.1–5.3/6.1–6.3; E3 §§4.3–4.10/6.3–6.5; S1 §§9/12; L3 §4.3; relevant S6 trust/age paragraphs; L4 §4; H3 §§5.1/5.3; L7 §§1/3.1–3.3/4.2–4.3. Later exact rereads of E5 §5.5, S7 §5.6 and E3 F13 are bounded by **2026-10-27T00:35:25Z–2026-10-27T00:54:58Z**. Other late contract anchors are logged by 2026-10-27T00:57:05Z. Truncated outputs were not treated as evidence for hidden text.

All ten dispatch incoming findings and three observation rows were read in full, and current FND-E5-009/010/011 plus FND-K6-007/008/009 read alongside the frozen notes. The exact claimed predecessor empirical facts remain attributed to their accepted notes, with their original limitations. No E4 rerun upgrades them.

## Live cache gate unchanged

OBS-R4-001 remains open. Its original question, owner, earliest readout, required evidence and blocks are copied verbatim in the proposed register row. The negative OpenEnv source result and RewardKit static read cannot answer a live provider cache/cost question. STOP-PAID remains effective.
