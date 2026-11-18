# ADR-175: Licence reviews for the AI SDK closure and the build tools, and the satellite's carried third-party notices

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T45
- **Requirement ids:** REQ-ARCH-1110, REQ-PLAT-201, REQ-PLAT-203, REQ-PLAT-204; D-T45-1, D-T16-7
- **Spec:** §13 (licence admission, notices, copied source); ADR-090 (classification and reviews), ADR-091 (notices and the copied-source ledger), ADR-173 decision 8; the operator's answers in commit 027bfd8 (LEDGER GATE DECISIONS and the DECISIONS Q-23 addendum, 2026-11-15T17:39:26Z)

## Context

ADR-173 left five runtime artifacts of the AI SDK closure held for a scoped human review, so `arch-1110.licence-admission` and T16's real-tree licence test were red, and D-T16-7 held five build-only tools. The operator answered both questions: "Approve all five (Recommended)" (the four Apache-2.0 packages with the full Apache text and their notices carried in the third-party notices, `json-schema` under the BSD-3-Clause branch) and "Approve these now too (Recommended)" (build-only scope, never distribution). T16's notice binding covers the project's LICENSE and NOTICE and each copied-source ledger entry's retained notice, verified on the extracted tarball; it has no separate route for a dependency's notice.

## Decision

1. **Ten review records**, one per artifact, written through `writeAudit` into `tooling/admission/audit/`. Each binds the subject digest `arch-1110` computes from the installed files, its scope, `allow`, the expression, the obligations the policy's table names for that expression, a rationale that begins "Agent-drafted from the operator's answer recorded in LEDGER GATE DECISIONS at 2026-11-15T17:39:26Z" and states the classifier's facts, and a review by "the project operator (Claude Code AskUserQuestion)" at that instant with `interactive: true`. No person is named.
2. **Expressions.** Apache-2.0 for `@ai-sdk/anthropic`, `@ai-sdk/provider` and `@workflow/serde`; Apache-2.0 AND ISC for `@ai-sdk/provider-utils`, because its bundled `src/to-json-schema/zod3-to-json-schema` subtree carries its own ISC licence file, which the classifier combines with the root's (the question did not name this; ISC is in the permissive set); BSD-3-Clause for `json-schema`. Build-only: MPL-2.0 for `lightningcss` and its binary, MIT for `@rolldown/binding-darwin-arm64` (its manifest; no licence file), and for `vite` and `vitest` the texts their single `LICENSE.md` carries (MIT AND ISC AND BSD-2-Clause; MIT AND ISC AND BSD-3-Clause).
3. **Carried notices.** `packages/model-aisdk/THIRD_PARTY_NOTICES` (a notice file by T16's naming rule, in the package's `files`) reproduces unchanged, each under a heading naming the package, version, repository and licence: the two short Apache-2.0 notices, `@workflow/serde`'s `LICENSE.md`, the ISC licence of the `provider-utils` subtree, `json-schema`'s licence file, and the project's pinned Apache-2.0 text. Five copied-source ledger entries name each upstream file by artifact and integrity, with the notices file as destination and shipped path, so `bindNotices` binds them to the satellite's tarball and `verifyBinding` checks them after extraction; `tooling/test/third-party-notices.test.mjs` packs the real package and holds every ledger entry's upstream file to the extracted notices. Turbo's tooling inputs gain `packages/*/THIRD_PARTY_NOTICES`.

## Consequences

- `arch-1110` has nothing held (53 allow, 0 review, 0 deny) and T16's real-tree licence test passes with no assertion changed; D-T45-1 and D-T16-7 are DONE.
- A change to an upstream file, or an upgrade of a reviewed package, changes its subject digest or the notice binding, so the review or the notices fail again until renewed: a new version needs a new review.

## Alternatives considered

- **A dependency-notice route in T16's binding:** a tooling change for one package, when the copied-source ledger already binds and verifies retained notices after extraction.
- **Apache-2.0 alone for `provider-utils`:** drops the ISC grant the artifact carries.

## Revisit trigger

An upgrade of any reviewed package; T16's binding gains a dependency-notice route; a second package carries third-party notices.
