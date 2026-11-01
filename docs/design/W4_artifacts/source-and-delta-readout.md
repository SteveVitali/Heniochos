# W4 source and standards readout

**Written:** 2026-11-01T22:29:19Z
**Method:** source-only primary reads and metadata comparison; no executable conformance.

## Source reads

| Source | Exact read boundary | Retrieval |
|---|---|---|
| A2A docs/specification.md at v1.0.1 | §§3.1.1–3.1.2, 3.1.5–3.1.6, 3.2.2–3.2.6, 3.3.1, 3.4.1–3.4.2, 3.5.2–3.7, 7, 11.7 | 2026-11-01T21:03:24Z |
| A2A specification/a2a.proto at v1.0.1 | lines 140–330, 340–410, 714–762 | 2026-11-01T21:03:25Z |
| Claude Code agent teams official docs | task claims; mailbox architecture; permissions; limitations; docs-only | 2026-11-01T21:04:11Z |
| Accepted W1/W2/H2/L6/S7/T3/H3 | exact anchors listed in note findings and WIP read log; T3 §4.4 targeted final read | 2026-11-01T21:02:28Z–2026-11-01T21:04:11Z; T3 §4.4 2026-11-01T22:28:27Z |

Primary A2A pin: `a2aproject/A2A@3303592588e388e62e0f69f701af531d2f4e3991`. Manifest clone absent; HTTPS retrieval into W4 WIP only. No shared clone edited or moved. No new pin or SDK adoption. Raw text remains recoverable from the exact public pin; deleting WIP loses no conclusion.

| Exact downloaded file | SHA-256 | Lines |
|---|---|---|
| a2a-specification.md | 627ccfe6ffb1be2c56811c3dcc18780deb419f41cdc98248095c939b2d9dc9cb | 3610 |
| a2a.proto | e195bf96ab630c69797851970203e1b2b6b19528f2e9803b7d904b91a5104016 | 811 |

## Scheduled delta comparison

Command: `node docs/planning/tools/delta-check.mjs --repo a2aproject/A2A --standards`; run began 2026-11-01T21:03:17Z, result read by 2026-11-01T21:04:05Z. Baseline: `docs/research/A2_artifacts/standards-baseline.txt` (2026-10-20T20:45:31Z). Seven changed rows in this bounded probe set; not a complete re-audit of every standard.

| Probe | Baseline | W4 observation | Disposition |
|---|---|---|---|
| a2aproject/A2A | 3303592588e3; spec-pin; AHEAD 89 | 3303592588e3; spec-pin; AHEAD 92 | No impact on retained release pin; latest three commit messages inspected as governance/link documentation, not protocol changes; broader unreleased review to X5. |
| ACP releases (newest 3) | v1.12.0, schema-v1.26.0, schema-v2.0.0-alpha.9(pre) | v1.15.0, schema-v1.29.0, schema-v2.0.0-alpha.12(pre) | New finding FND-W4-008; X5 reads changelog and evaluates implications. Metadata only; no compatibility claim. |
| OTel GenAI docs/gen-ai last commit | f49da2205692 2026-10-17T19:12:30Z | 244465e94b9d 2026-10-31T23:42:46Z | New finding FND-W4-008; X5 reads changelog and evaluates implications. Metadata only; no compatibility claim. |
| npm @modelcontextprotocol/sdk latest | 1.32.1 | 1.32.2 | New finding FND-W4-008; X5 reads changelog and evaluates implications. Metadata only; no compatibility claim. |
| npm @modelcontextprotocol/core latest | 2.3.1 | 2.4.0 | New finding FND-W4-008; X5 reads changelog and evaluates implications. Metadata only; no compatibility claim. |
| npm @agentclientprotocol/sdk latest | 2.0.0 | 2.2.0 | New finding FND-W4-008; X5 reads changelog and evaluates implications. Metadata only; no compatibility claim. |
| npm @opentelemetry/semantic-conventions latest | 1.43.0 | 1.44.0 | New finding FND-W4-008; X5 reads changelog and evaluates implications. Metadata only; no compatibility claim. |

All other rows returned by this bounded probe were unchanged against the dated baseline (MCP release/draft, ACP non-alpha v2 absence, AG-UI, Agent Skills, AGENTS.md, A2A release/spec commit, Open Agent Spec and unchanged SDK rows). This does not imply fresh semantic verification. A2A release metadata was fetched at 2026-11-01T21:04:36Z: v1.0.1 published 2026-05-28; release body lists HTTP media type, transcoding-error and TaskStatus fixes. Compare metadata fetched 2026-11-01T21:04:28Z reported 92 commits ahead. No release change; spec-directory latest commit remains the baseline unreleased cfc9d34bc41e. No source from that unreleased commit is used as normative behavior.

Exact pin has generic/default return timing and generic/REST interrupted-stream wording differences (main note §6.4). Profile explicitly sets nonblocking mode and treats interrupted EOF as nonterminal, pending exact fixtures. This is an open convergence gate, not a claim the peer behaves a particular way.

## Final routing readout

Command: `node docs/planning/tools/coordinator/rows.mjs W4`; final read at 2026-11-01T22:28:27Z returned empty open/defer findings, owned obligations and landing/blocking obligations. No inherited row superseded or satisfied. W1 question13 and H2 boundary disposition appear in main note §11.

## Resource boundary

Paid experimental execution: USD 0 (no provider/model/peer trial calls, installations or runtime fixtures). Native worker inference cost is not measured, not zero; its usage/billing is unavailable to this unit. Active elapsed minutes not measured: an observed inactivity/wall-clock gap between roughly 21:09Z and 22:21Z was reported by the coordinator; cause was not diagnosed; no wall interval is presented as active work. Heartbeats remain append-only in W4 WIP.
