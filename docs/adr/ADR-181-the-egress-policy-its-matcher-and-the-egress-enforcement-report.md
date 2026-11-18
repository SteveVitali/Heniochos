# ADR-181: The egress policy, its matcher and the egress enforcement report

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T47
- **Requirement ids:** REQ-SEC-415, REQ-SEC-416, REQ-SEC-417, REQ-SEC-441 (shared decision SD-099)
- **Spec:** §7.2 (REQ-SEC-415, -416, -417, -441); S4 §4.3 (the policy model, S4:606), §4.4 (the enforceability report), §4.6 (`EgressBasis`, `EgressEnforcementReport`), §3.8 (S4:482, endpoints); S3 §4.8 (the issue codes)

## Context

T47 owns SD-099: `heniochos/egress-policy@1`, its matcher, `egress.basis@1` on every decision, and the egress half of the enforceability report. Its consumers are T49 (`authority`'s compile and the authority half of the report), T55 (`decide`), T59 (the broker) and T60 (the secret broker). `authority` depends on `contracts` only and cannot import `egress`, yet T49's compile produces the policy and reads the report. S4 §4.3 sketches the policy as TypeScript pseudo-signatures, so a few choices were open.

## Decision

- **The records live in `contracts`** as TypeBox sources with committed schemas (ADR-050), the way T31 placed the shared identity types (ADR-136): `EgressPolicy`, `EgressDestinationRule`, `EgressRouteRule`, `EgressHttpRules` and `EgressPreset` in `./authority`, beside `SandboxProfile`, and `EgressEnforcementReport` in `./compute`, beside the sandbox capability record. Each has an admission record (users `authority`, `egress`). The change only adds exports and schemas, so `contracts` moves 0.25.0 → 0.25.1 and no peer range moves.
- **Deny by default (REQ-SEC-415).** `default` has the one value `deny`. The host pattern admits an exact canonical name, an explicit `*.domain` of two or more labels, or an IP literal, never `*`. The method set is closed (GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS), so TRACE, TRACK and CONNECT cannot be spelled. In the matcher an absent policy, route, verdict, upstream, HTTP rule list, method list or query member reads as its deny value. `networkMode` is `none` unless a rule permits or asks.
- **Hosts (REQ-SEC-417).** Requests and rules are canonical or refused, never converted: lower-case LDH labels with no trailing dot (so non-ASCII is refused), a dotted-quad IPv4 address without leading zeros, or a bracketed IPv6 literal in RFC 5952 form. Containment is ADR-129's, held equal to `contains` by ADR-183. An IP literal matches only when `addresses.literals` names it, and `checkPolicy` refuses an IP-literal rule without its literal grant.
- **Combination.** `decide` collects the addressed route and every destination rule whose host holds the target. A deny binds in every mode. A permit or ask reaches a tunnel only from a tunnel rule with no HTTP rules or credential. Deny wins over ask, and ask over permit; the reported rule is the least id of the winning verdict, so the decision is the same in any order. On a route, the HTTP check (path spelling, then path, method and query key) runs after the deny and before the ask, so a request the route can never permit is refused with its exact basis and never becomes an approval. A tunnel's TLS server name must equal its CONNECT host, or the request is `misdirected`.
- **Basis.** `EGRESS_BASES` is the registered `egress.basis@1` domain (S4:750–763), and a test holds it equal to the registry. A non-canonical host, or an IP literal without its literal grant, is `host_not_allowed`. A miss is `default_deny`, a deny rule `forbid`, an ask `approval_required`, and a permit `grant`.
- **Resolved addresses.** `checkAddresses` is the broker's rule (T59 resolves and dials). A host is refused `address_not_allowed`, with its class, when any of its addresses is in one of REQ-SEC-417's classes, unless a literal grant names that address. Classes are checked most specific first, and an IPv4-mapped IPv6 address is classed by its IPv4 address:
  - `metadata`: 169.254.169.254 and 100.100.100.200, the cloud IMDS addresses recorded at `docs/research/P12r1_artifacts/captures/OM-raw-head-omnigent_inner_datamodel.py.out:779–780`;
  - `loopback`: 127/8 and ::1;
  - `link-local`: 169.254/16 and fe80::/10;
  - `private`: RFC 1918's 10/8, 172.16/12 and 192.168/16;
  - `cgnat`: 100.64/10;
  - `ula`: fc00::/7;
  - `own`: 0/8 and `::` (this host), plus the host's interface addresses, which the broker passes in.

  S4:616–617 names the classes and gives CGNAT and ULA literally. The rest are the cited standards' ranges.
- **Policy data rules** (`checkPolicy`, `policy_invalid` with the path):
  - HTTP rules and credentials only on routes and `inspect` rules, never on a `tunnel` rule;
  - unique rule ids;
  - rule paths spelled as the broker matches them;
  - a route verifies TLS upstream, or is a plain route to a loopback IP literal.
- **Paths.** Paths are matched as spelled. `.` and `..` segments, `//`, `\`, controls, `?`, `#` and any `%` are refused `path_refused`. The one exception is `%2F`, which only a path template may admit; a prefix matches at a segment boundary. A template (`/{name}/-/{file}`) has one placeholder per path piece, matching `[A-Za-z0-9][A-Za-z0-9._~-]*`, so a placeholder never holds `%`, `/`, `.` or `..`.
- **Endpoints (REQ-SEC-441).** `compileEndpoint` compiles every model base URL into a route. A provider or a gateway goes over verified TLS under its dialect's route preset, with a base path prefixing each preset path. A local endpoint gets a plain loopback route, and its literal grant only with its explicit grant, so without that grant the address rule refuses it (S4:482). A route names its own upstream, so its IP-literal origin needs no separate literal grant to match; an address in a refused class is reachable only through the address rule's literal grant.
- **Enforceability (REQ-SEC-416).** `EgressEnforcementReport` states `setter` (`broker-hop`, `absent` or `all-or-nothing`) and, per mode, `available`, `methods`, `paths`, `query`, `injection` and `serverNamePinned`. `checkEnforceability` raises one typed issue per permit or ask rule the enforcer cannot hold in the placement's reachable mode, using S3 §4.8's codes:
  - `backend_dimension_missing`: a mode the enforcer lacks, or an absent setter;
  - `unenforceable_bound`: HTTP rules or a credential on a destination reachable only by tunnel, rules the mode cannot hold, an unpinnable server name, raw TCP at C0, or an all-or-nothing setter.

  `admitEgress` refuses any issue with `enforcement_unavailable` and carries the issues, so nothing degrades to a no-op. A policy with no grants needs no enforcer.

## Consequences

- T49's compile emits `EgressPolicy` (a `contracts` type) and reads `EgressEnforcementReport`. It cannot call `egress`'s functions, so it receives the egress issues through an injected seam from the composition (D-T47-3).
- T59's broker loads a policy that passed `checkPolicy`, calls `decide` and `checkAddresses`, and records each decision's basis on `egress.request.decided`.
- Deviations from S4 §4.3's sketch, for REC.2:
  - `addresses.refuse` is not policy data: the refused classes are fixed matcher rules, so no policy can drop one;
  - `RouteRule.http` is a list, one entry per method set, so a route can state each method's exact paths, as REQ-SEC-411 requires;
  - a route's server name is its origin's host, not a separate field, and `pathPrefix` is folded into the compiled paths;
  - `run`, `limits` and `extensions` are not at @1; their owners add them (T59; REQ-SEC-424's per-authorization extensions);
  - the report adds `query`, and leaves the kernel-hop probe to the sandbox's own record (T46).
- Only IPv4 metadata addresses are recorded. An IPv6 metadata address inside fc00::/7 is still refused as `ula`.

## Alternatives considered

- **The records in `egress` only.** `authority` could not type its compile output, and T49 would have had to move them into `contracts` later as a parallel schema. Rejected.
- **The refused CIDR set as policy data** (S4's `addresses.refuse`). An empty or shortened list would widen the policy. Rejected.
- **Normalizing paths or hosts before matching.** F1 refuses unusual spellings rather than normalizing them. Rejected.

## Revisit trigger

- T59's broker or the LV-05 legs (T104, T121) observe a request form the matcher misjudges.
- A recorded source gives further metadata addresses, IPv6 ones among them.
- T49 needs the issue type in `contracts`.
