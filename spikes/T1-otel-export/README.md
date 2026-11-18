# spikes/T1-otel-export — THROWAWAY

> **Throwaway spike.** Not product code. Nothing outside this directory may import, require,
> reference in a build config, or copy code from it. It may be deleted at any time without loss:
> the durable result is the measurement sheet `docs/design/T1_artifacts/spike-otel-export.md`.

- **Owning unit:** `T1` (`docs/design/T1_otel_mapping.md`)
- **Question:** Does a ledger run in R2's envelope project to OTel GenAI spans at the pinned semconv revision
  (`open-telemetry/semantic-conventions-genai@547934afa90a`, schema URL `https://opentelemetry.io/schemas/gen-ai-dev/1.42.0-dev`)
  and export cleanly, as a nested agent → tool → model trace, into a local backend; with what lag, field loss,
  re-export behaviour and erasure fan-out?
- **Budget:** local only, $0. No paid legs, no model calls.
- **Credentials (names only):** none.

## Layout

```
spikes/T1-otel-export/
  README.md          this file
  package.json       "private": true, "@spike/t1-otel-export", exact-pinned OTel JS packages, no workspaces
  package-lock.json  lockfile (installed with npm install --before=2026-10-16T00:00:00Z, 7-day floor)
  run.mjs            Phoenix leg, phases A–G; writes out/results.json and side files
  run-jaeger.mjs     generic OTLP backend leg (Jaeger v2, in-memory); writes out/jaeger-results.json
  lib/ledger-fixture.mjs  synthetic conversation in R2's logical envelope (no real model calls)
  lib/content-store.mjs   stand-in for R2's content store: AES-256-GCM per conversation scope, keyed digests, key destruction
  lib/project.mjs         the P-span projection (ledger events → span records + loss report), deterministic ids
  lib/export.mjs          span records → ReadableSpan / ReadableLogRecord → stock OTLP/HTTP protobuf exporters
  inputs/            none (the fixture is generated from a fixed PRNG seed)
  out/               raw outputs (gitignored)
```

## Run

```sh
# from the repo root; Docker Desktop running
cd spikes/T1-otel-export && npm ci --ignore-scripts && cd -
docker run -d --name t1-phoenix -p 127.0.0.1:6006:6006 -p 127.0.0.1:4317:4317 \
  arizephoenix/phoenix@sha256:fa28e9cd96dd554a63ff9bf55ca40799d470ec75bdd7dd85a2dee97b9e8c704c   # 20.22.0
node spikes/T1-otel-export/run.mjs --reps 7
docker rm -f t1-phoenix
docker run -d --name t1-jaeger -p 127.0.0.1:4318:4318 -p 127.0.0.1:16686:16686 \
  jaegertracing/jaeger@sha256:836b967b5abcf1f7758066aa6b348619267a2f1459f72d472840570f9bd88a17   # 2.22.0
node spikes/T1-otel-export/run-jaeger.mjs --reps 5
docker rm -f -v t1-jaeger
```

Run one backend at a time. The fake marker `HENIOCHOS_FAKE_SECRET_<digits>` in the fixture exists only to exercise the
redactor rule; it is not a credential format.
