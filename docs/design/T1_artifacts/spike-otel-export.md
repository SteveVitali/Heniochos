# Spike measurement sheet — T1 / otel-export

## 1. Identity

| Field | Value |
|---|---|
| Unit / spike slug | `T1` / `otel-export` |
| Question answered (one sentence) | Does a run in R2's ledger envelope project to OTel GenAI spans at the pinned semconv revision and export unchanged, as a nested agent → tool → model trace, into a local backend, and with what lag, field loss, re-export behaviour, evaluation-event support and erasure fan-out? |
| Claim type | mechanism and fidelity (lag figures are `performance`, local, one host; provisional outside this host) |
| Spike code | `spikes/T1-otel-export/` (uncommitted WIP; the coordinator decides at acceptance) |
| Author / session | T1 worker (wave 3, fresh context, `synthesize-spec mode=run`) |
| Started / finished | 2026-10-23T01:34:38Z (package install) / 2026-10-23T01:47:58Z (last leg); canonical Phoenix run 2026-10-23T01:45:24Z–01:45:46Z; Jaeger run 2026-10-23T01:47:54Z–01:47:58Z |

## 2. Environment

| Field | Value |
|---|---|
| Host OS / version / arch | macOS 14.4 (23E214) arm64 (`sw_vers`, `uname -m`) |
| CPU / RAM | Apple M3 Pro / 38,654,705,664 bytes (`sysctl -n machdep.cpu.brand_string hw.memsize`) |
| Runtime versions | Node `v25.2.1` (Homebrew; the host's only Node; Q-46's reference line is Node LTS, see §10); Docker Desktop engine 29.1.3 (16 GB to Docker) |
| Dependency versions | `spikes/T1-otel-export/package-lock.json` sha256 `f05e8d7573368ce9eef007817f77c86f87d234f9c973b19f26c47eddb6e86e97`, installed with `npm install --before=2026-10-16T00:00:00Z --ignore-scripts` (every package past the 7-day floor). Twelve packages, with npm `dist.shasum` and publish time: `@opentelemetry/api@1.9.1` c1b0346de336ba55af2d5a7970882037baedec05 (2026-03-25); `@opentelemetry/api-logs@0.223.0` 12819b6542fbde1a394a592214b62990a3ad1615; `@opentelemetry/core@2.12.0` b44e9806111f066a2df578e37fc88ef46ccdfe20; `@opentelemetry/exporter-logs-otlp-proto@0.223.0` 0f04fc2a7683304c7b11278ed13d66838e7a6217; `@opentelemetry/exporter-trace-otlp-proto@0.223.0` d1abf16dd5ee681b98d14e4133354f6ed56ecba8; `@opentelemetry/otlp-exporter-base@0.223.0` f5cc497a241f4eb2c9deefc0adb93439db3ee16a; `@opentelemetry/otlp-transformer@0.223.0` 2320f3d75efd8370b0fbead3db514792d6bd7852; `@opentelemetry/resources@2.12.0` 3a0fceb16c44d4d024f25f3f76eb773a7df67847; `@opentelemetry/sdk-logs@0.223.0` 6c9b42a3a2ee1f8bf34605ef516a77c1aa640035; `@opentelemetry/sdk-metrics@2.12.0` 8117b1434dcae34a1fd98b5befdea9b19d0fac20; `@opentelemetry/sdk-trace@2.12.0` 1fb0b9bd64e547df9561f3a229d7a93f245eeccd; `@opentelemetry/semantic-conventions@1.43.0` f3f467e36c27332f0e735ec86cdcd78dd6f27865 (2026-07-09). All 0.223.0 / 2.12.0 packages were published 2026-10-06. |
| Backends (local Docker) | **Arize Phoenix 20.22.0**, `arizephoenix/phoenix@sha256:fa28e9cd96dd554a63ff9bf55ca40799d470ec75bdd7dd85a2dee97b9e8c704c` (arm64 manifest `sha256:673600b0549773dad00fa1bea281ee9a71ba5e77063bcb5be13d8a2ba1528cfc`, published to Docker Hub 2026-10-15T07:07Z; release `arize-phoenix-v20.22.0` 2026-10-15T07:02:33Z), SQLite storage inside the container, no volume; image bundles `arize_phoenix` 20.22.0, `openinference_semantic_conventions` 0.1.41, `opentelemetry_semantic_conventions` 0.66b0. **Jaeger 2.22.0**, `jaegertracing/jaeger@sha256:836b967b5abcf1f7758066aa6b348619267a2f1459f72d472840570f9bd88a17` (created 2026-10-06T14:49Z), in-memory storage; this image was already on the host and was not pulled by this unit. |
| Remote services | none |
| Credentials used | none |
| Network conditions | loopback only (127.0.0.1); no egress used by the measurements |

## 3. Budget pre-flight

n/a (local only, $0; no model calls, no paid service).

## 4. Commands

```sh
# from the repo root
cd spikes/T1-otel-export && npm install --before=2026-10-16T00:00:00Z --ignore-scripts --no-audit --no-fund && cd -
docker pull arizephoenix/phoenix@sha256:fa28e9cd96dd554a63ff9bf55ca40799d470ec75bdd7dd85a2dee97b9e8c704c          # 2026-10-23T01:26:35Z-01:26:51Z
docker run -d --name t1-phoenix -p 127.0.0.1:6006:6006 -p 127.0.0.1:4317:4317 arizephoenix/phoenix@sha256:fa28e9cd96dd554a63ff9bf55ca40799d470ec75bdd7dd85a2dee97b9e8c704c   # healthy after ~13 s
curl -s http://127.0.0.1:6006/openapi.json -o spikes/T1-otel-export/out/phoenix-openapi.json
node spikes/T1-otel-export/run.mjs --reps 7          # canonical run 2026-10-23T01:45:24Z-01:45:46Z
docker rm -f t1-phoenix && docker rmi arizephoenix/phoenix@sha256:fa28e9cd96dd554a63ff9bf55ca40799d470ec75bdd7dd85a2dee97b9e8c704c
docker run -d --name t1-jaeger -p 127.0.0.1:4318:4318 -p 127.0.0.1:16686:16686 jaegertracing/jaeger@sha256:836b967b5abcf1f7758066aa6b348619267a2f1459f72d472840570f9bd88a17
node spikes/T1-otel-export/run-jaeger.mjs --reps 5   # 2026-10-23T01:47:54Z-01:47:58Z
docker rm -f -v t1-jaeger
```

A first Phoenix run at 2026-10-23T01:44:30Z–01:44:53Z is **superseded**: its projector never set `gen_ai.response.finish_reasons` on the root span, and its parent-id comparison was inert (wrong field name). Both were fixed and the whole run repeated; only the canonical run is reported. Its figures were of the same order.

## 5. Inputs

| Input | Path or description | sha256 | Notes |
|---|---|---|---|
| Synthetic conversation | generated per rep by `lib/ledger-fixture.mjs` from a fixed PRNG seed (20261023 for `run.mjs`, 777 for `run-jaeger.mjs`), fresh UUIDv7 run and conversation ids per rep | n/a (generated) | R2 logical envelope (§3.3, §3.5). Per conversation: a 73-event coding run, a 23-event child run (spawned by a `task` tool), a 4-event scorer run; 100 events, 22 spans. Contents: 8 model calls (main, compaction, subcall), 1 overloaded retry, 7 tool effects (1 denied by authority, 1 approved after an `ask`, 1 MCP tool, 1 code-mode tool with a nested subcall, 1 `task` tool spawning the child run), 1 compaction, 1 score. Captured content encrypted per conversation scope (AES-256-GCM, keyed `hmac-sha256` digests); structural plan and tool definitions plain `sha256`. Two body fields are T1 proposals not in K4's payload: `model.call.requested.params` and `model.call.completed.timing` (and `endpoint.host`/`port`). A fake marker `HENIOCHOS_FAKE_SECRET_<digits>` in the user input exercises the redactor; it is not a credential format. |

## 6. Raw results

### 6.1 Phase A — nesting in Phoenix (profile `none`)

Trace `1976539723b7202a32e3f15806b1ef57`: 21 spans exported, 21 returned by `GET /v1/projects/t1-genai/spans`, 0 orphans, visible 227.5 ms after the export call started (first export of the run, cold). The tree as Phoenix returned it (`span_kind` is Phoenix's own classification):

```
[AGENT] invoke_agent reference-coding         usage in 25,300 / out 1,140; heniochos.cost.usd 0.018484
  [UNKNOWN] turn 1
    [LLM] chat claude-haiku-5-5               purpose main
    [TOOL] execute_tool bash
    [LLM] chat claude-haiku-5-5               purpose main
    [TOOL] execute_tool docs__search          (MCP: mcp.method.name, mcp.protocol.version, mcp.session.id)
    [TOOL] execute_tool bash                  status ERROR, error.type denied
    [TOOL] execute_tool edit
      [UNKNOWN] approval                      (ask → allow_once, 2.5–4 s wait)
    [UNKNOWN] compaction summarize#1
      [LLM] chat claude-haiku-5-5             purpose compaction
    [LLM] chat claude-haiku-5-5               purpose main
    [TOOL] execute_tool run_code
      [LLM] chat claude-haiku-5-5             purpose subcall          ← agent → tool → model
    [TOOL] execute_tool task
      [AGENT] invoke_agent test-runner        (child run, same trace)
        [UNKNOWN] turn 1
          [LLM] chat claude-haiku-5-5         ← agent → tool → agent → model
          [TOOL] execute_tool bash
          [LLM] chat claude-haiku-5-5
    [LLM] chat claude-haiku-5-5               purpose main; 1 failed attempt + retry as span events
```

Phoenix classified `invoke_agent` → AGENT, `chat` → LLM, `execute_tool` → TOOL; `turn`, `compaction` and `approval` (no `gen_ai.operation.name`) → UNKNOWN. The scorer run is its own trace (`e77bda016518b0b0ac81dde5ca24e079`) whose root carries a span link to the coding run's root.

### 6.2 Phase B — batch export, lag and fidelity (N = 7 per profile after one discarded warm-up)

| Rep | Profile | Spans | Events | Projection ms | OTLP bytes | Export ms | Visible ms (from export start) | Parent ids matched | Missing / changed attribute keys | Secret marker in backend |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 (warm-up) | none | 22 | 100 | — | 20,452 | — | 156.1 | 21/21 | 0 / 0 | no |
| 1–7 | none | 22 | 100 | 0.157–0.527 | 20,452 | 5.0–11.9 | 154.2, 155.2, 150.3, 158.0, 160.6, 152.1, 155.9 | 21/21 each | 0 / 0 each | no |
| 0 (warm-up) | inline | 22 | 100 | — | 26,286 | — | 136.0 | 21/21 | 0 / 0 | no |
| 1–7 | inline | 22 | 100 | 0.535–1.446 | 26,286 | 3.6–9.8 | 154.9, 158.3, 125.7, 154.0, 164.1, 161.2, 161.0 | 21/21 each | 0 / 0 each | no |

Per-rep values are in `out/results.json` (`phases.B_none.reps`, `phases.B_inline.reps`). Profile `inline` exported 1,887 bytes of captured content per conversation after one redaction. In both profiles Phoenix stored every sent attribute unchanged and added its own OpenInference keys (`openinference.span.kind`, `session.id` from `gen_ai.conversation.id`, `llm.token_count.*`, `llm.model_name`, `llm.provider`, `llm.finish_reason`, `llm.invocation_parameters`, `tool.name`, and in `inline` `llm.input_messages.*`, `llm.tools.*`, `tool.parameters.*`).

### 6.3 Phase C — incremental export (each span sent alone, in end-time order, children before parents)

105 spans (5 reps × 21, warm-up discarded): every span became visible (0 not visible); per-span visible latency median 109.5 ms; per-span export call median 6.4 ms. Phoenix accepted children before their parents and resolved the tree once the parents arrived.

### 6.4 Phase D — version skew on the cache-write attribute

| Arm | Inference spans carrying `gen_ai.usage.cache_write.input_tokens` | …of which Phoenix derived `llm.token_count.prompt_details.cache_write` |
|---|---|---|
| pinned name only | 1 | 0 |
| pinned name + alias `gen_ai.usage.cache_creation.input_tokens` | 1 | 1 |

### 6.5 Phase E — re-export with the same deterministic ids (Phoenix)

The 21 spans of one trace were exported, then re-exported with one attribute changed on every span. Phoenix still held 21 spans, all with the **first** written values (`heniochos.export.profile`: 19 spans without the key, 2 with `none`; none with `reexport-2`).

### 6.6 Phase F — evaluation results

One `gen_ai.evaluation.result` log record (OTLP/HTTP protobuf to `/v1/logs`): export result code 1, "Method Not Allowed" (Phoenix 20.22.0 serves no logs endpoint; `POST /v1/logs` probe returned HTTP 405). The same result attached as a span event on the evaluated run's root span arrived intact: name `gen_ai.evaluation.result`, `gen_ai.evaluation.name` `tests_pass`, `gen_ai.evaluation.score.value` 1, `gen_ai.evaluation.score.label` `pass`, plus `heniochos.evaluation.*`.

### 6.7 Phase G — content export, crypto-erasure and erasure fan-out (Phoenix)

| Step | Result |
|---|---|
| Content-bearing export (`inline`, structural on, one redactor) | 2 traces (coding run with child; scorer run), 22 spans, 40 content attributes stored by Phoenix; 1 redaction; the fake marker absent from every stored attribute |
| Destroy the conversation scope's keys in the keystore | 0.379 ms |
| Re-project the same runs (`inline`) | 0 content attributes; 33 content reads returned `erased` (loss report) |
| Re-project (`refs`) | 30 `heniochos.content.*.ref` attributes (keyed digests, now unresolvable) |
| Fan-out `DELETE /v1/traces/{otel trace id}` for both recorded trace ids | HTTP 204 and 204 (5.2 ms, 8.5 ms) |
| Spans of both traces after deletion | 0 |

### 6.8 Jaeger leg — the same projection, unchanged, into a generic OTLP backend

| Rep | Spans | Received | Export ms | Visible ms | Parent (CHILD_OF) matched | Span events received | Scorer link as FOLLOWS_FROM |
|---|---|---|---|---|---|---|---|
| 0 (warm-up) | 21 | 21 | 28.5 | 149.3 | 21 | 20 | 1 |
| 1 | 21 | 21 | 7.2 | 147.0 | 21 | 20 | 1 |
| 2 | 21 | 21 | 10.4 | 128.6 | 21 | 20 | 1 |
| 3 | 21 | 21 | 7.7 | 155.7 | 21 | 20 | 1 |
| 4 | 21 | 21 | 6.0 | 179.9 | 21 | 20 | 1 |
| 5 | 21 | 21 | 6.1 | 157.6 | 21 | 20 | 1 |

Re-export of the same 21 spans: Jaeger then returned 42 spans with 21 distinct span ids (duplicates). `DELETE /api/traces/{id}`: HTTP 404 (no delete endpoint).

Raw output files (gitignored, `spikes/T1-otel-export/out/`): `results.json` sha256 `7e7d9b8e82ab9ad428ad68141c861d2fd18dda37e11eddb6283171e2c9290342` (13,508 B); `run.log` sha256 `b944785d053487018dfabd30453f31ad8b581bafb1caa3f8a6cd760c995f5ff7` (25 lines); `phaseA-spans-oi.json` sha256 `f12aacdecf2b2f8a1ec5f15b8363029647bc5b84a4722cec4676c7ea91545583`; `phaseB-none-loss.json` sha256 `993f6d1cc9a68f58c2e027b808287155d44210733aee8d378b61862cb996d56c`; `phaseB-inline-loss.json` sha256 `4cf7f5e061279bc270bd74221e835e8975b356949f57761debbd0d4cb895e2f5`; `phaseB-none-compare.json` sha256 `d9827351ab615ea16847b001e3385a585cfe73ad21c0aded5e1d235fd7394707`; `phaseB-inline-compare.json` sha256 `703ec6c6f682271a31a4b72957535dd3d29ccbb55cb24a1f567b1dcd0365a544`; `jaeger-results.json` sha256 `a89042f4736555589c20112003a38df29e915cd1fcb6a203f5edd0c4decdfd66`; `phoenix-openapi.json` (Phoenix REST API description as served).

### 6.9 Declared drop list (loss report, profile `none`, one conversation)

| Ledger field | Count | Reason |
|---|---|---|
| `ledger.input.received.input`, `model.call.requested.request.ref`, `model.call.completed.response`, `effects.effect.intended.argsRef`, `effects.effect.settled.resultRef`, `sandbox.exec.completed.commandRef` / `outputRef`, `model.call.failed.error.body`, `context.compaction.recorded.replacement`, `authority.approval.requested.preview`, `evals.score.recorded.reason` | 1, 8, 8, 7, 6, 2 / 2, 1, 1, 1, 1 | content excluded by profile |
| `model.call.requested.estimate` | 8 | no destination (budget estimate; `heniochos.*` candidate) |
| `model.call.requested.profile` | 8 | no destination (digest stays in the ledger) |
| `model.call.completed.reasoning` | 8 | no destination (block count only; continuation data is content) |
| `compose.plan.bound.bindings` | 2 | no destination (binding digests stay in the ledger) |
| `ledger.run.created.effectiveEnvelope` | 3 | no destination (`heniochos.*` candidate) |
| `subagents.child.spawned.carve` | 1 | no destination (`heniochos.*` candidate) |
| `budget.reservation.made`, `budget.usage.consumed` (whole kinds) | 9, 8 | aggregated into `heniochos.cost.usd` |

Semconv attributes left unset, by span type (profile `none`): **required — none missing.** Recommended/conditional without a ledger source in K4's payload: `gen_ai.request.top_p`, `gen_ai.request.stop_sequences`, `gen_ai.request.reasoning.level` (8/8 inference spans each); `gen_ai.request.temperature`, `gen_ai.request.stream`, `gen_ai.response.time_to_first_chunk`, `server.address`/`server.port` were filled only from the T1-proposed fields. Opt-in content attributes are unset by design in `none`.

## 7. Repetitions and variance

| Condition | N | Mean | Median | Std dev | Min | Max | Not-scorable count |
|---|---|---|---|---|---|---|---|
| Projection, profile none (ms per conversation, 100 events) | 7 | 0.355 | 0.379 | 0.144 | 0.157 | 0.527 | 0 |
| Projection, profile inline (ms) | 7 | 1.094 | 1.233 | 0.308 | 0.535 | 1.446 | 0 |
| OTLP export call, none (ms) | 7 | 7.466 | 6.710 | 2.237 | 5.006 | 11.879 | 0 |
| OTLP export call, inline (ms) | 7 | 5.745 | 5.200 | 2.083 | 3.562 | 9.811 | 0 |
| Visible in Phoenix after export start, none (ms) | 7 | 155.177 | 155.151 | 3.465 | 150.280 | 160.580 | 0 |
| Visible in Phoenix after export start, inline (ms) | 7 | 154.171 | 158.308 | 13.059 | 125.689 | 164.054 | 0 |
| Per-span incremental visible latency, Phoenix (ms) | 105 | 109.787 | 109.502 | 27.571 | 74.263 | 340.568 | 0 |
| Per-span export call (ms) | 105 | 6.606 | 6.395 | 2.766 | 3.201 | 19.668 | 0 |
| Visible in Jaeger after export start, none (ms) | 5 | 153.780 | 155.747 | 18.567 | 128.649 | 179.917 | 0 |

Visibility latency is measured by polling the backend's query API every 20 ms, so it includes up to one poll interval plus the query time; it is dominated by the backend's ingestion path, not by the projection (two to three orders of magnitude larger).

## 8. Knob-effect check

| Parameter varied | Values | Observable effect? | Evidence |
|---|---|---|---|
| Content profile | `none` / `inline` (+ structural, redactor) / `refs` | yes: OTLP bytes 20,452 → 26,286; content attributes 0 → 40 in backend; refs 30 | §6.2, §6.7 |
| Redactor rule | on (inline) | yes: 1 replacement per conversation, marker never in backend | §6.2, §6.7 |
| Compat alias for cache writes | off / on | yes: Phoenix-derived cache-write count 0 → 1 | §6.4 |
| Export granularity | whole run / per span | yes: visible latency 155 ms per run vs 110 ms per span | §6.2, §6.3 |
| `turnSpans` | on only | not tested (always on) | — |

## 9. Cost per paid batch

n/a: no paid calls. Cost 0 local.

## 10. Limitations and threats to validity

- One host (macOS arm64, Docker Desktop VM), loopback only; backend latencies are local and single-tenant.
- Node v25.2.1 (Homebrew) was used because it is the host's only Node; Q-46's reference is Node LTS. The projection uses only `node:crypto` and the OTel packages, so no runtime-specific behaviour is expected, but none was measured on v24/v26.
- The workload is synthetic (one conversation shape, 100 events); real kernel runs were not projected. Model and tool timings are generated, not observed.
- Phoenix stores spans in SQLite inside the container; Phoenix's Postgres mode, retention policies and authentication were not exercised.
- Langfuse was **not run** (§11). Its behaviour is read from code at its pin, not measured.
- Phase E tested one re-export per backend; a re-export after a partial batch, or an update via a different endpoint, was not tested.
- The erasure fan-out deleted traces from a single-node Phoenix; whether deletion reaches Phoenix's database files, backups or WAL was not examined.
- Hosted-participant runs, experiment controller runs, workflows, plan spans and memory or retrieval operations were not in the fixture.
- Projection timing is wall-clock per conversation on a warm process; it excludes reading the ledger store (R2 measured reads separately).
- The spike's projector set the span status description equal to `error.type` on failed tool spans; the core convention calls that duplication "NOT RECOMMENDED", so the design (note §3.5) leaves the description empty. Nothing measured depends on it.

## 11. Result and scope

- **Shows (fixture-verified, local):** R2-shaped ledger events project to OTel GenAI spans at the pinned revision with exact parent ids, deterministic trace and span ids, no attribute loss in transport and no required GenAI attribute missing; the trace nests agent → tool → model (code-mode subcall) and agent → tool → agent → model (subagent through a `task` tool) in Phoenix, which classifies the spans as AGENT, TOOL and LLM from `gen_ai.*` alone; the same projection exports unchanged to Jaeger; content export is opt-in, redacted before export, and erasable in the ledger by key destruction, with exported copies deleted by deterministic trace id where the backend can delete.
- **Shows backend differences the design must absorb:** Phoenix rejects OTLP logs (405) so evaluation results need a span-event path; Phoenix keeps the first write of a span id while Jaeger duplicates; Jaeger has no delete; Phoenix reads the pre-rename cache-write attribute.
- **Does not show:** Langfuse ingestion (not run: the host disk was 97 % full with about 13–14 GiB free and Docker Desktop's disk image does not shrink when images are removed; the newest Langfuse image past the 7-day floor, 4.59.0 of 2026-10-14, is seven releases behind the pinned code; and its compose stack needs five more images, one of which, the S3 store, is published only as a floating `latest`). It is carried as observation obligation OBS-T1-001 (L7). Nor does it show behaviour under load, real runs, or deletion durability inside a backend.

## 12. Hygiene

| Check | Result |
|---|---|
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` over the spike tree, sheet and note | 0 hits over 11 files; default scope 281 files, 0 hits (2026-10-23T02:09:26Z) |
| Raw captures redacted | n/a: no credentials, no HTTP headers captured; the fake marker never reached a backend |
| Spike tree imports nothing from outside `spikes/T1-otel-export/` except declared deps | yes |
| Containers, images and volumes created by this unit removed | yes: `t1-phoenix` container and the Phoenix image removed at 2026-10-23T01:46:46Z; `t1-jaeger` container and its anonymous volume removed after the Jaeger leg; the Jaeger image was pre-existing and kept; `docker volume ls` count back to its starting value (63); no Langfuse images pulled |
| Throwaway tools outside the repo | `~/heniochos-audits/_tools/T1/` holds `pull.log` and two Phoenix source files copied out of the image for reading (`phoenix-src/conversion.py` sha256 `9de1ed0d0ef42c04f4e14ea778e4da31fcc19b322a914a57f93a1a0e64e93832`, `phoenix-src/otel.py` sha256 `29785361d5f9393927c7b223792f74a3b1d257c0c20c0eea3881566b2699a4bf`) |
| Host disk | `df -h ~`: 16 GiB free before the pull, 15 GiB after it, 13–14 GiB during and after the legs (to 01:48Z). At 2026-10-23T02:10Z the host had **3.7 GiB free**, and `docker system df` failed with an input/output error on a containerd blob. T1's own footprint then was about 90 MB (spike tree 29 MB, core semconv partial clone 15 MB, tools 44 KB), and no T1 container or image remained. The cause was not investigated, and T1 ran no Docker command after 01:48Z apart from that read-only `docker system df` |

## 13. Proposed resource-log rows

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
T1,other_usd,0,USD,actual,"T1 spike otel-export: local Docker only (Phoenix 20.22.0 pulled and removed; pre-existing Jaeger 2.22.0); npm packages; no paid calls or services; cost 0 local",2026-10-23T01:48:34Z
```
