# ADR-090: Licence classification records and the classifier (SD-014)

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T16
- **Requirement ids:** REQ-ARCH-1110, REQ-PLAT-200, REQ-PLAT-201, REQ-PLAT-202
- **Spec:** §13.2 and §15.2; L3 §3 Part A (L3:172–233) and L3:472–474; X5:1212; ADR-079 (placement), ADR-083 (audit files)

## Context

SD-014 owns the `LicenceSubject` and `LicenceDecision` records, which T45, T82 and T112 consume. Licence admission must read the artifact's own licence files over its exact file set and scope. It must never classify from a forge-reported identifier or a badge, and it must record any disagreement. Only reviewed MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause and ISC terms are admitted automatically. Other OSI terms go to a scoped review and are not banned. SPDX branch choices are recorded, and unknown or contradictory terms block automatic admission. L3 §3.2 sketches the records. No licence-list dependency may be added: the admission tooling is dependency-free (ADR-079).

## Decision

- **Placement.** `tooling/admission/licence.mjs`, pure and dependency-free, beside T14's and T15's admission modules. The rules are `rules.licence` in the trusted distribution policy, and `TRUSTED_POLICY_DIGEST` is re-pinned. One trust anchor covers age, supply, install and licence rules, so a package cannot select its own licence policy.
- **Records.** These are registered schemas in `schemas.mjs`, persistable as audit files (ADR-083), with the payload mapping `supply_chain.licence.classified` → decision and `supply_chain.review.recorded` → review:
  - `licence-subject@1`: identity (name, version, artifact digest, target), scope (L3's six), `fileSetDigest` over every file's path and SHA-256, the manifest's `declaredExpression`, any `forgeExpression`, `observedTerms` (each licence file's path, digest, recognised terms or the reason it has none), `notices` and `bundledSubjects`;
  - `licence-decision@1`: subject digest, policy digest, verdict `allow` | `review` | `deny`, code (`licence/allowed`, `licence/review_required`, `licence/denied`, `licence/reviewed`), concluded expression, `branchChoices`, combined `obligations`, `disagreements`, `reasons`, evidence references, reviewer and artifact scope;
  - `licence-review@1`: the scoped human decision. It binds the subject's digest and scope, gives allow or deny, the accepted expression and obligations, a rationale and an interactive human review. A change in bytes, file set or scope invalidates it. It answers a `review` verdict only and never overrides a denial.
- **Text identification.** A licence file's terms come from its text alone:
  - each recognised text has fingerprint phrases, exclusions (BSD-2 against BSD-3, GPL against LGPL and AGPL) and a word bound;
  - a text that matches no fingerprint is `licence-text-unknown`, and one that matches two is `licence-text-ambiguous`, which covers a file that concatenates several licences;
  - a match that exceeds its word bound or carries a custom-term marker (for example "commons clause" or "production use") is `licence-text-modified`.

  The recognised set is the permissive five; MPL-2.0, the GPL, LGPL and AGPL families; and three non-OSI texts (BUSL-1.1, SSPL-1.0, Elastic-2.0). No scanner is claimed infallible (L3 §3.3). Anything unrecognised is held for review, never admitted.
- **Classification.**
  - The root licence files decide. A declared expression only joins several root grants (it must name exactly their families) or chooses among them.
  - For `OR`, the classifier selects the offered branch first in `branchPreference` (Apache-2.0 first, the project's own licence) and records the expression, the selection and the files that offer it. For `AND`, every term's obligations combine.
  - A licence in a subtree combines with the root's terms.
  - No root licence file (a badge or declaration only) is `licence-file-missing`. Several root grants that no declared expression joins are `licence-terms-contradictory`.
  - A known non-OSI term is `deny` (`licence-not-osi`), including inside a contradictory set. Any other non-permissive term is `review` (`licence-osi-review`), so other OSI licences are never denied.
- **Disagreements.** A manifest or forge identifier that differs from the files' conclusion is recorded as `{ source, reported, concluded }` and never changes the verdict.
- **The LV-11 check `arch-1110.licence-admission`.** It classifies every packed artifact (scope `runtime`) and every installed closure artifact (scope `runtime` when its categories include runtime, else `build-only`), reading the installed tree that pnpm extracted from the published tarball.
  - Fails: a packed or runtime artifact that is not admitted, or any denial.
  - Not-run, `licence-review-pending`: a build-only artifact held for a review that no committed `licence-review@1` answers. The held artifacts are listed in the details. A build context cannot supply a human review, and a not-run gate is never a pass (T6).
  - Closure artifacts for other targets are not installed on the host and are counted as `notInstalled`. Their per-target classification is T112's release collection.

## Consequences

- The worktree's closure holds five build-only artifacts for review today: `lightningcss` and its darwin-arm64 binary (MPL-2.0), `@rolldown/binding-darwin-arm64` (no licence file), and `vite` and `vitest` (each has one LICENSE.md that concatenates its bundled dependencies' licences). The check stays not-run until the operator records a scoped review for each, before GATE-LIVE-0 (D-T16-7).
- **Sketch deviations.** The concluded choice lives in the decision (`expression`, `branchChoices`) rather than in L3's `LicenceSubject.selectedExpression`: the subject records observations and the decision records choices. The subject adds `forgeExpression` and `notices`. Each observed term records why it is unrecognised. `bundledSubjects` stays empty at C0, because no Heniochos artifact bundles another package.
- Identification is bounded to the texts the policy lists. A new licence in the closure is held for review until its text is added to the policy, which re-pins the trusted digest.

## Alternatives considered

- **An SPDX licence-list scanner dependency.** It would break the dependency-free admission tooling, and its guesses could self-approve (L3 §3.3).
- **Classifying by the manifest's `license` field.** That is still a declaration, not the grant.
- **Failing LV-11 on build-only review holds.** It would turn every build context red on a decision only a human can make, with no defect to fix. A not-run with the held list keeps the gate closed without hiding them.
- **Auto-admitting any OSI licence for build-only tools.** REQ-PLAT-201 allows only the reviewed five automatically.

## Revisit trigger

A new licence text appears in the closure, an operator review changes the preference order, or T112's per-target collection needs bundled subjects.
