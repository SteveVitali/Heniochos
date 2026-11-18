# ADR-182: The egress presets, their recorded data, and narrow-only layering

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T47
- **Requirement ids:** REQ-SEC-411, REQ-SEC-442, REQ-SEC-443 (shared decisions SD-099, SD-094)
- **Spec:** §7.2 and its Tiers paragraph with Amendment 1 (A-15, E016 and D01; operator, OQ-13); S4 §3.7 (S4:469), §4.3 (presets and layering); `leg-amendments-r1.csv` INJ-05i, INJ-05k, HOST-05j

## Context

REQ-SEC-442 makes the presets versioned data documents with digests: `none`, the model-provider routes, `registry-readonly` and `code-host-readonly`. Repository and definition layers may only narrow them. Amendment 1 (A-15, D01) fixes the C0 reading. `registry-readonly` is the npm registry only, read-only GET and HEAD requests, with its credential-minting paths excluded. `code-host-readonly` refuses at C0 with a typed reason. The build's data-provenance rule (T35) says every preset value cites a recorded program source by file:line, and is never filled from memory or the web. No recorded source enumerates npm's credential-minting paths.

## Decision

- **Documents.** `EGRESS_PRESETS` holds three frozen documents (`heniochos/egress-preset@1` records). Each is version 1, and its digest is computed from its body. `presetDocument(id, digest?)` serves them, refuses an unknown id (`preset_unknown`), and refuses a recorded digest that differs (`digest_mismatch`).
  - `heniochos/egress-preset/none@1` has no rules.
  - `heniochos/egress-preset/model-provider/anthropic-messages@1` holds S4:469's route, accepted by the coordinator at START as a recorded program source outside the Load list, as K2:280 was at T35:
    - origin `https://api.anthropic.com`;
    - `POST /v1/messages` and `POST /v1/messages/count_tokens`, and `GET /v1/models`, as two HTTP rule entries so that each method has only its own paths;
    - query key `beta` only (H1 sheet §6.4 saw `?beta=true`);
    - credential slot `x-api-key`.

    The id is S4 §4.3's family spelling (`model-provider/<dialect>`, with K4's `anthropic-messages` dialect), as S4 §4.3's own policy example writes it. S4:469 shortens it to `heniochos/egress-preset/anthropic-messages@1`.
  - `heniochos/egress-preset/registry-readonly@1` is one route to `https://registry.npmjs.org` (`docs/research/L1_ts_runtime_toolchain.md:477`, SRC-L1-033), with methods GET and HEAD, query `none` and no credential. Its paths are the package read forms the program's sources record, as templates:

    | Template | Recorded at |
    |---|---|
    | `/{name}` | `docs/research/L1_ts_runtime_toolchain.md:477` (`/turbo`) |
    | `/{name}/-/{file}` | `docs/design/L3_dependency_policy.md:531` (`/yaml/-/yaml-2.9.1.tgz`) |
    | `/@{scope}%2F{name}` | `docs/design/H3_participant_governance.md:138` |
    | `/@{scope}%2F{name}/{version}` | `docs/design/H3_participant_governance.md:138` (and `:734`) |
    | `/@{scope}/{name}/-/{file}` | `docs/design/H3_artifacts/qwen-registry-metadata.json:102` |

    **The credential-minting exclusion is structural.** Every path outside these forms is refused `path_not_allowed`, or `path_refused` for an unusual spelling. That includes the registry's own endpoints under `/-/` (for example `/-/v1/search`, recorded at `docs/research/L4_artifacts/namespace-searches.json:19`) and whichever paths mint credentials. So no credential-minting path is named from memory, and none is permitted.
  - `heniochos/egress-preset/code-host-readonly@1` is not served. `presetDocument` refuses it with `feature_unavailable` (the code part of the reserved `engine/*` error T31 uses for a C1 feature, permanent), whose reason says that its rows are decided at round-1 exit (REQ-ARCH-1502 (5)).
- **Layering (SD-094).** `narrowPreset(preset, layers)` takes `repository` and `definition` layers only, and rejects other scopes with `layer_unknown`, because operator and user layers grant through `policy@1` (T49). Per rule id, a layer may:
  - drop the rule (`null`);
  - lower its verdict (a destination to `ask` or `deny`, a route to `ask`);
  - keep fewer HTTP rules: methods a subset, each exact path admitted by an outer path form, each prefix under an outer prefix, each template one of the outer templates, query keys a subset, and a body bound no larger.

  Adding a rule, raising a verdict or adding anything widens and rejects the layer (`widening_layer`); any other member is `config_invalid`. Every layer is checked against the base document, so the result is the same in any layer order. When two layers narrow one rule's HTTP rules, the one within the other is kept, and two incomparable ones are `config_invalid`. The result is a new document whose `narrowedFrom` names the digest it narrowed.
- **Tunnel-only destinations (HOST-05j).** A preset route needs HTTP rules. On a destination the placement reaches only by tunnel, `checkEnforceability` raises `unenforceable_bound`, and admission refuses (ADR-181).

## Consequences

- REQ-SEC-443's code-host clause is not passed by the refusal. It is decided at round-1 exit by a REQ-SCOPE-316 waiver or a hold (REQ-ARCH-1502 (5)), as D-T47-4 records.
- Whether npm clients send only these forms through a route base URL, including scoped metadata and redirects, is unmeasured (OBS-S4-001). INJ-05i at T104 and T121 runs a real credential-minting GET and a POST on the live route.
- Two read forms are not admitted, because no recorded source shows them:
  - unscoped version metadata (`/{name}/{version}`);
  - the `%40`-encoded scope spelling.
- `authority`'s `policy@1` admits preset ids of the form `heniochos/preset/<name>@<n>`, not `heniochos/egress-preset/...`. T49's compile reconciles the two spellings when it expands presets into a policy (D-T47-3).

## Alternatives considered

- **Permit GET and HEAD under the prefix `/`, except a list of minting paths.** This needs the unrecorded paths, and admits any path the list misses. Rejected.
- **A `/-/` prefix exclusion.** It assumes where npm keeps its minting endpoints, which is unrecorded. Rejected; the read forms exclude `/-/` anyway.
- **Applying layers in order.** A later layer would be judged against an earlier layer's result, so the outcome would depend on order (SD-094). Rejected.

## Revisit trigger

- The live INJ-05i or OBS-S4-001 run shows a read form npm clients need, or a permitted path that mints a credential.
- The round-1 exit decision on the code-host rows.
- A further provider or gateway preset (REQ-SEC-411's C1 slice).
