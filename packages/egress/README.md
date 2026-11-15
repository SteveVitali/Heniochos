# @heniochos/egress

The egress part, its minimal C0 policy: what a run's sandboxed processes and model calls may reach,
as data, and the matcher that decides each request. The broker that enforces it, resolves names and
records `egress.request.decided` is a later slice (T59). Its one dependency is `@heniochos/contracts`.

This package contains no third-party proprietary material.

## The policy and the matcher

`heniochos/egress-policy@1` (`EgressPolicy` in `@heniochos/contracts/authority`) is one placement's
compiled rule table, deny by default: `default` has the one value `deny`, and an absent policy, rule or
field is its deny value. A host is matched as exact `host:port`; a `*.domain` wildcard (two or more
labels) holds every depth below its domain but never the domain itself; an IP literal matches only
when the policy's literal grants name it. Hosts are canonical ASCII or refused, never converted.

- `decide(policy, request)` combines every matching rule as deny over ask over permit, in any order.
  On a route it checks the HTTP rules (methods, paths as spelled, query keys); on a tunnel it pins the
  TLS server name to the CONNECT host. HTTP rules and credentials on a tunnel rule are refused as
  policy data by `checkPolicy`.
- Every decision carries its `egress.basis@1` value (`EGRESS_BASES`, the registered domain).
- `checkAddresses(policy, addresses, own)` is the broker's resolved-address rule: a host is refused
  `address_not_allowed` when any of its addresses is loopback, link-local, metadata, private, CGNAT,
  ULA or the host's own, unless a literal grant names that address.
- `networkMode(policy)` is `none` for a policy with no permit or ask rule: no egress grants, no network.
- `canonicalHost`, `ruleHost` and `hostWithin` agree with `authority`'s `contains` on testkit's shared
  `HOST_VECTORS`.

## Presets

`EGRESS_PRESETS` holds the versioned preset documents, each with its digest (`presetDocument(id,
digest)` checks a recorded one):
- `heniochos/egress-preset/none@1` permits nothing.
- `heniochos/egress-preset/model-provider/anthropic-messages@1`: `https://api.anthropic.com`, `POST
  /v1/messages`, `POST /v1/messages/count_tokens` and `GET /v1/models`, query key `beta`, credential
  slot `x-api-key`. Any other request is refused with its basis.
- `heniochos/egress-preset/registry-readonly@1`: the npm registry only, GET and HEAD on the package read
  forms (metadata and tarballs), no query and no credential. Every other path, its credential-minting
  paths among them, is refused.
- `heniochos/egress-preset/code-host-readonly@1` refuses at C0 with `feature_unavailable`; its rows are
  decided at round-1 exit.

`narrowPreset(preset, layers)` applies repository and definition layers, which may only drop a rule,
lower its verdict, or keep fewer methods, paths and query keys, by scope and never by order. A widening
rejects the layer with `widening_layer`.

## Endpoints and enforceability

`compileEndpoint(endpoint, grant)` compiles a model endpoint's base URL into a route: a provider or a
gateway over verified TLS under its dialect's route preset, and a local endpoint as a plain loopback
route that is reachable only with its explicit loopback grant.

`checkEnforceability(policy, report, reach)` reads the bound enforcer's `EgressEnforcementReport`
(`@heniochos/contracts/compute`) and the modes by which the placement reaches each destination. A rule
the enforcer cannot hold is a typed issue, `unenforceable_bound` or `backend_dimension_missing`: HTTP
rules on a destination reachable only by tunnel, a credential it cannot inject, a mode it lacks, a
server name it cannot pin, raw TCP at C0, or an absent or all-or-nothing platform setter.
`admitEgress` refuses any issue with `enforcement_unavailable`; nothing degrades to a silent no-op.
