# ADR-174: The offline plan's C0 slice: admitted snapshots and an inference-only transport

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T45
- **Requirement ids:** REQ-PLAT-317, REQ-PLAT-318 (NONE (later): fixture-verified in round 1)
- **Spec:** §13.4 "Offline profile" (REQ-PLAT-317, L5:495; REQ-PLAT-318, L5:496); §6.1 "Local runtimes"; L5 §6 (Part L5-D, AC-D1); ADR-147–150 (T35's bound snapshots)

## Context

The offline plan rules are C0 spine rows whose C0 slice is an unexercised path; the packaged offline profile is C1. L5 §6 sketches an `OfflineSnapshot` record and a `SnapshotDistribution` with capture, import and bind; its C0 acceptance (AC-D1) is fixture-level: tampered or unknown data, no external network, no fetch or probe, no cloud fallback, a hand-rolled loop on a local test endpoint. T35's `bindSnapshots` already binds frozen copies of the price table and capability records by digest.

## Decision

1. **Where.** `bindOfflinePlan` and `offlineTransport` live in `@heniochos/model` (0.4.0), since any backend's adopter binds an offline plan, not only the AI SDK one. No `contracts` schema is added: the plan is an in-process value at C0, and its snapshots enter `compose.plan.bound` by the digests T35 records.
2. **Binding.** The plan binds the admitted snapshots through `bindSnapshots` and refuses them unless their digests equal the admitted ones (`snapshot_digest_mismatch`), with the endpoint's origin and the dialect's inference path, the adapter's identity (implementation digest required), the serving software's identity or `unknown`, the model, and the provenance as given. It adds no fact and marks nothing verified, so an unpriced model stays `unpriced` and an unstated capability stays unknown.
3. **Offline execution.** `offlineTransport` passes only a POST to the plan's origin and inference path and refuses, before it leaves, anything else, recording method, origin and path: another origin (a cloud fallback, a download), or another path at the endpoint (a catalogue or probe path). The client's own gate already holds each stream to one attempt at its endpoint.
4. **Naming.** The serving identity is `OfflineServing` because the glossary lint bans the bare word for an exported name.

## Consequences

- The C0 slice is fixture-verified through the kit's offline cases; the rows go live in the round that ships the offline profile, which the DEFERRALS record carries.
- The snapshot capture and import flow, publisher trust and model-file digests are the C1 profile's.

## Alternatives considered

- **A `contracts` record for the snapshot (`heniochos/model-snapshot@1`) now:** a breaking `contracts` bump across every package for a value no C0 record carries.
- **Origin-only filtering:** would let a discovery probe at the endpoint through, which L5 forbids after offline binding.

## Revisit trigger

The C1 offline profile lands; a record of the plan has to be persisted; a local endpoint's dialect has a different inference path.
