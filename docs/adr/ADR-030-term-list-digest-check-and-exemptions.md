# ADR-030: The REQ-ARCH-1504 digest check and its exemption list

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T4
- **Requirement ids:** REQ-ARCH-1504 (shared decision SD-008)
- **Spec:** §13.7 REQ-ARCH-1504; Appendix B.4 (the three pre-Q-60 prefix locations); hand-off §4.5 item 4; Q-60, Q-74

## Context

No file committed after Q-60 may record an unkeyed digest or byte length of a term list. LV-11 must show, by location only, that no tracked file holds the current list's SHA-256 or a prefix of 8 or more hex characters of it, apart from four frozen records that stay until the publication-time purge decision. The check must never print or store the digest.

## Decision

`tooling/sweeps/term-digest.mjs`:
- **The check.** For each list SD-007 loads (ADR-029), its digest is computed in memory. Every candidate file is searched for that digest's first 8 hex characters, in either case. A match is extended as far as it agrees with the digest. The full digest in base64 (standard or URL-safe, unpadded) is searched for too.
- **Findings.** `REQ-ARCH-1504 term-list-digest` (64 hex characters, or the base64 form) or `term-list-digest-prefix` (8 to 63), with path, line and column. A term-bearing path is reported by its position. A 7-hex match is not a prefix under the rule and is not reported.
- **The exemptions** (`DIGEST_EXEMPTIONS`, frozen data, by path and line):

  | by | path | line | up to |
  |---|---|---|---|
  | path | `docs/research/A1_artifacts/local-input-hashes.txt` | 41 | 64 |
  | location | `docs/planning/DECISIONS.md` | 199 | 16 |
  | location | `docs/research/A1_inputs_and_obligations.md` | 81 | 16 |
  | location | `docs/planning/registers/observation-obligations.csv` | 25 | 16 |

  "Up to" is the longest match the record carries. A longer match at an exempt line, or the same text on another line, is still reported.
- **Where it runs.** As LV-11 `arch-1504.term-list-digest`, and inside the confidentiality sweep's pre-commit and pre-push runs.

## Consequences

- The four records are never edited (HUMAN-H11; Q-74 carries the purge decision to the first public release gate). They are append-only, so their line numbers hold. A line inserted above one would move it, and the check would then report it: it fails closed.
- At build time the four lines were re-confirmed by shape only: each carries a hex token of the recorded length, counted and never printed. No term list was opened.

## Alternatives considered

- Exempting the four files whole: a new digest written anywhere in DECISIONS would pass.
- Matching hex tokens only at token boundaries: the rule says "contains", and a prefix inside a longer hex run is still the prefix.

## Revisit trigger

The operator's publication-time purge decision (Q-74, HUMAN-H11), or a change to the term list's encoding or count rule.
