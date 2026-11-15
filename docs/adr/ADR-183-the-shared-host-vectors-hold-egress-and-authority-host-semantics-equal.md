# ADR-183: The shared host vectors hold egress and authority host semantics equal

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T47
- **Requirement ids:** REQ-SEC-417 (shared decisions SD-099, SD-104; closes D-T29-6)
- **Spec:** §7.2 (REQ-SEC-417); ADR-129 (T29's host semantics); ADR-045 and ADR-048 (`testkit` as every part's devDependency; the dev edges that are not graph edges)

## Context

D-T29-6 asks that T47's egress host check agree with ADR-129. A wildcard holds every depth below its domain but never the domain itself, an IP literal is never under a wildcard, and the port must be equal. The check holds either by calling `contains` or by a test that holds the two equal over a shared vector set. `package-graph.csv` gives `egress` and `authority` the one dependency `contracts` each. So `egress` cannot call `contains` at run time. A devDependency from `egress` on `authority` is not a graph edge either: `tooling/graph/isolation.mjs` refuses it as `r0.edge-not-in-graph` (REQ-DX-102) unless an ADR adds a named rule, and the dev-edge readings already differ across tickets (D-T28-3, ADR-145, ADR-152 under SD-080).

## Decision

- **The vector set lives in `testkit`.** `HOST_VECTORS` is a frozen list of `HostVector { grant, request, within }`, over canonical concrete requests. `testkit` is a devDependency of every part (ADR-045), so both suites import it with no new edge kind:
  - `authority`'s scope suite runs `contains(net.fetch[grant], net.fetch[request]) === within`;
  - `egress`'s host suite runs `hostWithin(grant, request, literals) === within`, where an IP-literal grant brings its own literal grant ("only by grant").
- **The vectors cover the three rules.** Wildcards at one and two levels; the apex; the label boundary (`evilexample.com`); a suffix that is not the domain; an IP literal and an IPv6 literal under a wildcard; a wildcard of another domain; exact hosts with a subdomain and with another port; a single-label host; IPv4 and IPv6 literals by their own grant; and one IP literal against another.
- **Version.** `testkit` moves 0.3.0 → 0.4.0. `KIT_VERSION` moves with it, so the bump sizes as breaking, as every `testkit` bump does.
- **What is not shared.** `contains` normalizes a grant's spelling (upper case, a non-canonical IPv6 literal) before comparing. `egress` refuses a non-canonical request host and never converts it, and also requires a wildcard's domain to have two labels (S4 §4.3 rule 1). The vectors hold only canonical spellings, where the two must agree. Resolved-address re-checks are not host containment; they stay the broker's (T59).

## Consequences

- A change to either side's host rule that breaks agreement fails one of the two suites.
- `egress` keeps its own small host parser, including RFC 5952's form. This duplicates `authority`'s normalizer but applies the stricter refusal rule.

## Alternatives considered

- **A devDependency from `egress` on `authority`.** This needs a new edge kind in the graph gate and an ADR naming it, and it adds a fourth reading to the dev-edge rules REC.2 is already reconciling. Rejected.
- **A JSON fixture in one package that the other suite reads by path.** That is an undeclared cross-package file dependency, which the graph gate cannot see. Rejected.
- **Moving the host rule into `contracts`.** `contracts` would then hold a public matching function that only two parts use, and contracts would take a breaking bump. Rejected.

## Revisit trigger

- `authority` or `egress` changes its host grammar.
- The graph gains an `egress` → `authority` edge.
- REC.2 settles the dev-edge rules differently.
