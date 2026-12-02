# ADR-326: The composed run's flow facts and secret use

- **Status:** Accepted
- **Date:** 2026-12-02
- **Ticket:** T94l.1
- **Requirement ids:** REQ-DX-110, as a part: the composed run's flow facts and the secret-use check on the decider's path, as `sdk` assembly code adding no mechanism (T94o closes it). Bound, not stamped: REQ-SEC-702, -704, -705, -707 and -712 (T70's); REQ-SEC-447 (T60's). REQ-SEC-716, -711, REQ-DX-214 and REQ-RUN-227 move with the gate.
- **Spec:** S5 §4.1 to §4.3 and §5.4; S4 §4.5; spec §12.6. Builds on ADR-240 (T70), ADR-210 and ADR-212 (T59, T60), ADR-305, ADR-307, ADR-309, ADR-310, ADR-311, ADR-318, ADR-319, ADR-322 to ADR-325.

## Context

D-T70-8 owes the composition's bindings of T70's flow facts and secret-use check. They came here by rulings 0 to 3 for T94l and rulings 0 to 2 for T94l.1 (the contract's Load gives each path and SHA256). Worker rulings 1 to 3 for T94l.1 settle a Load pin, the cuts, and the census timing.

Worker ruling 2 took both conditional cuts on measured figures. **The rebind moves to T94n.1, and the disclosure gate with the plaintext export to T94o.** So this record does not amend ADR-324 decision 2: T94l's refusal `plaintext_unavailable` stays until T94o.

## Decision

1. **The binder** (`sdk/src/defaults/run-flow.ts`, `runFlow`). Each composed run, fresh or resumed, gets one `createFlowFacts`, built in `buildRun`:
   - `sink` appends through the handed writer, or a takeover's, under producer `authority`;
   - `labels` seals each label as captured content through the run's content writer. **Only a sealed label names its sources' provenance, so the label's capture names each provenance ref as its child** (ADR-319's `CaptureOptions.children`). Without that the store never commits the provenance and reads it back `missing`;
   - `generations.current()` is the run's decision context's tuple. `edge(source)` is the source's own tuple at the current store epoch and the identity's generations (`session`, `principalPolicy`). It never takes the run's `grants` or `writer`, so stage B's mint stales nothing. It is `erased` once the provenance's erasure scope and epoch are erased in the store's system index, folded again before each secret-use check. At C0 the epoch and the identity's generations do not move within a run, and a freeze moves no edge (for REC.2).
2. **The hook.** The recorder's `requested` checks that the request body is stored, then awaits `RunContextPlane.bind(call, attempt, body)`, then drafts `model.call.requested`. `bind` holds the chunks as before and covers the request once per call and attempt; `invariant` only holds them. A refusal is the request's, so the kernel ends the run `model.record_refused` with nothing sent. A request with no held chunks is refused `request_unassembled`; an unsealed label `label_unsealed`.
3. **Once per ref and chunk** (worker ruling 2, point 2; the contract says once per `ref`). A segment's `ref` is not unique: in the reference run the six tool declarations share the surface event's ref, and the system and framework texts share the plan's. A ref's rendering also changes after a redaction. Keyed by the ref alone, all but one of those segments go uncovered, and the redaction case of `composed-context.test.ts` ends the run, because the ledger refuses a record naming the redacted content (`ref_unresolved`, detail `content_unresolved`).
4. **The content and provenance.** A fact binds the segment's own ref when that is keyed content, else its chunk's bytes captured once. Its provenance is a sealed record of the run, the segment's source and its tier, captured once per distinct value. Every root's readers are `unknown`, since C0 has no reader policy (for REC.2).
5. **The source table.** Each row S5 does not state is marked for REC.2 (R).

   | segment source | bound as |
   |---|---|
   | `principal`, trust `endorsed`; any other trust | `principal`; `principal-quote` |
   | `tool` | `builtin-tool`, trusted only where the segment is `endorsed` (R: a segment does not name its tool's provider) |
   | `instructions`, a bound file | by its committed label, read through the run's own reader: `endorsed` or `untrusted` binds `repository` (R for `endorsed`: the less trusted reading, accepted by worker ruling 3); missing, unreadable, outside S5's levels, or a ref that not exactly one item names binds `unknown` |
   | `instructions`, the skills index | `unknown`: it has no committed label (R) |
   | `context`, purpose `skill_loaded` | `external` (ADR-322 decision 10's untrusted delivery) |
   | `context`, purpose `_mcp_summary`; `deployment_facts`; any other | `mcp-tool`; `host-tool` trusted (R); `unknown` (R) |
   | `plan`, `framework`, `notice` | `package-tool` trusted (R) |
   | `runtime`; `verify`; `participant` | `host-tool` trusted (R); `builtin-tool` untrusted (R); `external` (R) |
   | `model` | `model-output`, derived from its own call's context fact |
   | `compaction` | `compaction`, derived from the latest context fact |

6. **The context fact** joins a request's facts with the run's previous context fact as `prior`, over the request's stored body. Past `FLOW_LIMITS.inputs`, the facts compose through `retained-state` derivations over that body, dropping none. The run's latest context fact is the one the last covered request made.
7. **A resumed run binds afresh** (cut 1's interim). Its first request has no `prior`, and a `model` or `compaction` segment recorded before `ledger.run.resumed` is an `unknown` root with `unknown` readers. No resume is refused for it. **The lost prior chain is T94n.1's to rebind.** `resumeRun` does not forward the test probe, so the case reads the records and sealed labels alone.
8. **Two `egress` functions and a type** (0.4.2, each `export-added`): `createSecretUseDecider`, `secretUseEffect` and `SecretUseDeciderDeps`. `EgressDeciderDeps`, `createEgressDecider` and `egressEffect` print as before. The miss's binding and its `secret.use` scope are read once, before the decision. The scope goes into the stored arguments and the requirements, so an ask rebuilt from its preview carries it. A permit returns that binding only after the injected check passes. A scope that cannot be read and a failed check each deny `default_deny`; a throwing check denies `decider_unavailable`. A miss naming no binding decides as before. `EGRESS_BUILD` names both functions.
9. **The check's inputs.** `RunBroker.secretUse`, internal, answers a bound secret's name with the miss's `host:port` and exposure `header`. `verify` is the run's point's. The request fact is an `arguments` derivation from the latest context fact over the miss's stored arguments. `route.recipient` is the destination. `exports` is empty, no signal source feeds it, and `releases` covers nothing on any run: with no plaintext export until T94o, an engine run has no decision to read (for REC.2).
   - **A missing grant denies or asks.** At C0 a binding exists only where a grant compiled it, so the case revokes the grant mid-run (worker ruling 2, point 5).
   - **A failed check denies the miss.** Its predicates and code show in process (`RunFlow.checked`), beside the permit's committed `authority.decision.recorded` and the broker's `egress.request.decided` (`deny`, `default_deny`). No registered kind carries them (for REC.2).
   - **Its time.** The decider's whole answer, check included, took 10.5 to 59.6 ms over seven composed misses at load 12, against the broker's 2,000 ms.
10. **Only the decider's path is checked.** A credentialed route whose loaded rule permits, the model route among them, injects with no decider and no check, as before (`egress/src/presets.ts:42, :63`; `broker.ts:541, :563–565, :574–580`). REC.2, and D-T70-3's LV-05 leg; the coordinator routes the `egress` change.
11. **Grants.** `sdk` holds none. The cases' grants are test-only policy under `test/`. With no policy file a run is refused at admission (`config_invalid`: the model route has no credential), with nothing admitted, bound, minted or sent (worker ruling 2, point 4).
12. **The test seam.** `FlowProbe`, on the internal `BuildOptions`, replaces the label store, the generations reader, the label read, the check's request fact or its exports, and is told the run's flow. Nothing exports it, and no public or host input sets it.
13. **The census.** `createSecretUseDecider` and `secretUseEffect` replace the old pair among the registered entries, and `createFlowFacts` and `checkSecretUse` join. One cell's 13 runs in the gate's child, five pairs of two, at load 23 to 34: median 2,464 ms without the hook and 3,127 ms with it, the largest with it 6,758 ms. The hook costs about 0.66 s a cell at the median; ADR-327 raises the census's caps on the operator's answer. The reference run's first request commits 9 `flow.label.bound` and 1 `flow.context.bound`, each its own group with one label capture.

## Consequences

- Every composed model request is covered on the ledger before it is sent, so coverage is read from the record alone.
- T94m's refusal count meets the new denies. T94n.1 rebinds the facts. T94o replaces the plaintext refusal and gives `releases` its authority.
- The recorder's `requested` is awaited whole before the kernel pulls again (`kernel.ts:1443`), so a stop or an eviction during it waits for that request's flow commits, as it does for any kernel append, and no flow record follows a suspension.
- Each fact is its own commit group, so a long history's first request after a restart commits once per held segment.

## Alternatives considered

- **Keyed by the ref alone,** as the contract reads: it leaves segments uncovered (decision 3).
- **Withholding the binding on a failed check:** the stripped request would still reach the upstream (ruling 1 for T94l.1, point 1).
- **One commit group for a request's new segments:** `createFlowFacts` commits one group per fact, so it needs an `authority` change.
- **The label as the file's entry on the bound set, unread:** the contract names the committed label.

## Revisit trigger

T94n.1 binds the rebind; T94o binds the disclosure gate; `egress` checks a permitting credentialed route; a registered kind for a check's failed predicates; or a census cell whose 13 runs pass about 6 s at the median with the hook and not without it.
