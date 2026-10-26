# L3 local measurement — schema-validator

**Measured:** 2026-10-26T18:09:21Z · **Sheet written:** 2026-10-26T18:16:54Z
**Host:** macOS 14.4, Darwin 23.4.0, arm64. **Runtime:** Node v25.2.1. No Linux or Windows run. This is a disposable design fixture, not product code.
**Budget:** local-only USD 0; STOP-PAID respected; no account, provider, Docker or credential used. Network use was public package/source download only. No list-price inference use.

**Exact command:** `node spikes/L3-schema-validator/run.mjs`. The runner reads its fixed JSON input and writes ignored `out/result.json`; it executes none of the shell corpus. Packages were fetched from public registry metadata, verified against `dist.shasum`, and unpacked without install scripts. The schema runner launches four child Node processes with an explicit environment allowlist (`PATH` only), 15-second timeout, and one path uses `--disallow-code-generation-from-strings`.
**Raw evidence preserved:** `schema-validator-results.json`, sha256 `0133b0c30eef1b21a996a50157ec09a9ee691ff75397529a32fd3c2c57503b6b`; expected corpus `schema-validator-cases.json`; runner sha256 `0d176e0d90ee12bbc4893a23ac5931575a8d55e91880a0a5e364bec4a7bb45ce`. Evidence remains after deletion of the spike.

## Inputs, pins and licences

| Package | Version | Publication | Unpacked bytes | dist.shasum | Licence text read |
|---|---|---|---:|---|---|
| typebox | 1.3.37 | 2026-10-12T15:05:47.198Z | 1562999 | `7006dc1bb4113c93d51d85689bf9054139c3033f` | MIT; primary package licence |

TypeBox 1.3.37 was retained deliberately from U1, not upgraded to a newer 1.4 line. Its package has no runtime dependencies. Six crafted schemas cover ordinary validation, a code-like property name, code-like regex and pattern-property text, a `__proto__` property, and a local reference; every case supplies one valid and one invalid value.

## Results and repetitions

| Mode | Correct good/bad pairs | Function constructor calls | Generated source chars across validators | Median ms/check over all 30 samples |
|---|---:|---:|---:|---:|
| jit | 6/6 | 7 | 1455 | 0.000080 |
| fallback | 6/6 | 1 | 1455 | 0.002118 |
| direct | 6/6 | 0 | 0 | 0.002212 |
| direct-deny-codegen | 6/6 | 0 | 0 | 0.002309 |

Per schema and mode: N=5 timed samples, each 100 valid + 100 invalid checks, after one 200-check warm-up discarded. Raw JSON preserves all 120 samples; each measured good/bad pair was correct and the sentinel remained zero. These microtimings are one-host provisional observations, not limits or general throughput claims.

**Knob-effect check:** ordinary `Compile` uses JIT; `Settings.Set({useAcceleration:false})` switches evaluation to the interpreter but still builds source and performs one environment Function probe; direct `Check(schema,value)` invokes neither `Build` nor `Environment.Evaluate`. The direct path also succeeds with dynamic code generation disabled by Node. Thus a fallback configuration is insufficient for the stronger no-generation rule, while the direct path answers it for this pin.

**Source paths read (published package, lines checked):** `build/compile/compile.mjs` and `validator.mjs`; `build/schema/build.mjs`; `build/system/environment/evaluate.mjs`; `build/schema/check.mjs`; `build/schema/engine/{schema,_refine,format,pattern,_regexp,_stack}.mjs`. Direct checking still runs regexes and may call installed format/refinement functions; no-codegen is not a denial-of-service or arbitrary-JavaScript-object guarantee.

**Decision:** untrusted schemas enter as size/depth-bounded plain JSON, reject TypeBox executable extensions such as `~refine` and non-JSON values, use an immutable trusted format registry and local-only reference map, then direct `typebox/schema.Check`. Run adversarial validation in a terminable worker with explicit budget; never call `Compile`, `Build`, `Code`, `Parse` or custom callbacks on that path. TypeBox remains replaceable behind the schema seam.

**Limits:** no complete JSON Schema conformance suite or adversarial regex complexity campaign; no claim that six cases prove absence of all injection bugs. L7 must add denied compiler spies, randomized schemas, timeout/size fixtures, and supported-platform coverage. The direct path was tested without `eval`-generation permission, not inside a full product sandbox.

## Hygiene and retention

No provider keys, environment dump, captured user content or proprietary material are present. The corpus is synthetic. Dependency tarballs and unpacked packages remain ignored WIP; scripts contain no product imports. Final term, confidentiality, secrets and citation checks are recorded in the note and progress log. Resource accounting: paid spike spend = USD 0; inference accounting for the design session is not measured.
