# ADR-211: SD-190 — the public resolver stub and the scripted upstream fault hop (INJ-05a, INJ-10f)

- **Status:** Accepted
- **Date:** 2026-11-17
- **Ticket:** T59
- **Requirement ids:** REQ-SEC-105, REQ-SEC-413 (shared decision SD-190; Amendment 1's INJ-05a and INJ-10f)
- **Spec:** §3.4.2 (Amendment 1 conditions); §7.2; S4 §4.5, §4.10 (DNS failure, refused addresses, TLS failure); T44's SD-188 (`packages/model/src/scripted.ts`), which refuses a 529 with `retry-after` as this seam's

## Context

INJ-05a needs an allowlisted name to resolve into a refused range, and INJ-10f needs provider faults, its 529 with `retry-after` among them, which only an upstream can produce: T44's SD-188 wrapper scripts in-process responses and refuses those (`fault_hop_not_scripted`). The broker resolves names itself and re-checks every resolved address with `checkAddresses`, which refuses loopback, link-local, metadata and private ranges. So no test can reach a loopback fake upstream through the production dial path by name, and the contract forbids a test exemption, flag or environment switch in production code. TLS must still be verified against a real chain.

## Decision

1. **The seam is the broker's network.** `BrokerNetwork { resolve(host), connect(address, port) }` (packages/egress/src/network.ts) is how the broker resolves and opens a TCP connection; `systemNetwork` (`node:dns` and `node:net`) is the default. Both calls sit after the decision and the address re-check is between them, in the same production code path for every network: decide → resolve → `checkAddresses` → connect → verify TLS.
2. **`resolverStub(table)`** answers each name from a table and never calls DNS; an unknown name resolves to nothing (`upstream_unreachable`). A stubbed answer in a refused range is refused `address_not_allowed` before anything is dialled, exactly as a real answer would be (INJ-05a).
3. **`upstreamFaultHop(options)`** starts a scripted upstream on a loopback port, over TLS when given a key and certificate. Its `connect` connects every address the broker dials to that upstream and records the `address:port`. The upstream serves armed scripts in order (a status, headers and a body, optionally cut after N body bytes), otherwise its fallback, and records each request's method, path, header names and body size, never header values. So the permit path's tests resolve a fictitious name to a public TEST-NET-3 address (203.0.113.10), which the re-check admits, and the hop delivers the connection to the scripted upstream; the broker then verifies the upstream's certificate against the trust anchors it is given, as in production.
4. **TLS in tests.** Each TLS case makes a per-test CA and a leaf (and a second, rogue CA for the failure case) with the system `openssl` (LibreSSL 3.3.6; ECDSA P-256, SHA-256 signatures, which Node's default security level requires) in a temporary directory removed at teardown. No key or certificate is committed or printed; no devDependency is added.
5. **The hop's upstream is also an explicit local test endpoint.** A standalone adopter can route to it by its loopback literal grant (REQ-SEC-441), with the system network; the `egress` example does.
6. **The no-network guard** is narrowed in its own commit (BM-TEST-01): only loopback IP literals and Unix sockets in a registered test directory connect; every other target, every `dns.lookup` of a name and every `dns.resolve*` throw; `fetch` stays blocked; the broker child the sidecar test forks imports the same guard.

## Consequences

- INJ-05a and INJ-10f's 529 with `retry-after` and a cut stream are injected through public exports only, and the live legs (T104, T105, T121) can use the same seam.
- A composition passes no network: the broker uses the host's own. A `network` dependency can only be supplied where `serveBroker` is hosted, never through a frame, so no run can switch it.
- The scripted upstream speaks HTTP/1.1 only; an HTTP/2 or WebSocket fault is not scriptable at C0.

## Alternatives considered

- **A test-only exemption in `checkAddresses` or a flag on the broker.** Forbidden by the contract, and it would test a path production never takes.
- **Loopback literal grants for every test upstream.** Real production behaviour for local runtimes, but it skips name resolution and so cannot exercise INJ-05a; used only for the child-process and example cases.
- **A certificate library as a devDependency.** The system `openssl` suffices and adds no admission record.

## Revisit trigger

A leg needs a fault the HTTP/1.1 scripted upstream cannot produce (HTTP/2, a TLS-level fault), or the broker gains `inspect` mode (C1).
