# ADR-153: The `EffectGate` API, its commit groups, refusals, fold and `EffectOutcome`

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T37
- **Requirement ids:** REQ-ARCH-103, REQ-POS-505, REQ-POS-806, REQ-POS-808, REQ-RUN-102, REQ-RUN-300, REQ-RUN-301, REQ-RUN-302, REQ-RUN-303, REQ-RUN-305, REQ-RUN-328, REQ-RUN-332, REQ-RUN-334, REQ-RUN-355, REQ-RUN-356 (shared decision SD-068; hand-offs D-T28-1, D-T12-4)
- **Spec:** §5.2; §2.5 invariants 1–2; §2.7; §2.8; §2.10 ADR-06; R3 §3.3–§3.7 (R3:327–582), §4.3 rule 4 (R3:631), §5.4, §5.7, §6.1; R3:1083–1139; ADR-103, ADR-111, ADR-118, ADR-127, ADR-128

## Context

R3 §3.4 sketches the gate in TypeScript pseudo-signatures. Building it over the landed seams forces choices the sketch does not make:
- `RunEnv` (T12) needs the seam in `contracts`.
- The decision record is `authority`'s (`authority.decision.recorded`, a v4 overlay body whose fields wait on D-T11-5), and ADR-103 lets a producer append only its own kinds.
- A producer cannot name a sibling record of its own group by `RecordRef`, because the hash is assigned at append.
- `EventDraft` carries no mediation evidence (ADR-057).
- The `RunWriter` seam has no content capture.
- `recover` is T39's.

## Decision

1. **The seam.** It lives in `contracts/run` (`src/run/effects.ts`) and `RunEnv` gains `effects?: EffectGate`.
   - `begin(proposal, context, { immediate? })`, `dispatch(ticket, preparation?)`, `settle(effect, outcome)`, `resolve(effect, resolution)`, `run(proposal, context, exec)`, `view(effect)` and `stopped`. Each call returns a `Result`, refused with a typed code.
   - `recover` is left to T39, and `accept` and `inputRequired` are C1.
   - `settle`, `resolve` and `view` take the ordinal, so recovery can act on an effect an earlier writer began. `dispatch` takes the ticket, and the gate trusts only its own state behind it.
   - The records have TypeBox sources in `src/sources/effects.ts`: `EffectProposal`, `EffectTicket`, `EffectView`, `EffectOutcome`, `EffectResolution`, and the four C0 bodies `heniochos/effect-{intended,dispatched,settled,resolved}@1` (flat ids, as every `./run` id is). `DispatchPermit`, `EffectPreparation`, `EffectRecheck` and `DecisionDrafts` are TypeScript over them.
2. **The decision.** The gate is constructed with the one `DecisionPoint` and with `decisionDrafts`, the authority side's drafts of each decision; `seam_missing` refuses it without either.
   - `begin` calls `decide` with the `ProposedEffect` it builds around the ordinal it assigns. It commits CG-1 as `[intended, …decision drafts]`, and each draft is validated against its own kind owner's producer (ADR-103).
   - The drafts must include `authority.decision.recorded`, and for an `ask` also `authority.approval.requested`. Every draft must be an `authority` kind; otherwise the gate refuses `decision_drafts_invalid`.
   - A deny appends the settle `{ kind: 'denied' }` to the group. A decision point that throws or never answers writes nothing and dispatches nothing.
3. **Markers (CG-2).**
   - An immediate permit (`run`, or `begin({ immediate: true })`) of `pure`, `observe` or `idempotent` without a precondition folds attempt 1's marker into CG-1, when `foldMarkers` is on (the default).
   - Every other marker is its own commit. Before it are, in order: the recheck of an approved call, the durable attempt cap (T28's `admitAttempt`), the stage-C hook (ADR-154), the run's cancellation (`abandoned{cancelled}`), and for `compensable` and `irreversible` `lease.assertDispatchable(leaseMs / 3)` (`lease_low`).
   - The marker is `{ correlationId: e<n>.a<k>, attempt, fence, round: 0, deadline, precondition?, preimage? }`.
   - A precondition-mode `idempotent` effect needs its read (`precondition_required`).
   - An edit's pre-image is a `ContentRef` the composer captured through the run's content writer (T33). It is not R3's `ContentInput`, because the `RunWriter` seam captures nothing.
4. **CG-6.** `run` defers a permitted `pure` call's group while it computes, then commits `[intended, decision, marker, settle]` as one group. Any `begin` meanwhile first commits the deferred CG-1, so a spanning `pure` call records its intent first, and its settle follows as its own group.
5. **Unique slots (REQ-RUN-356).** The intent, settle and resolve kinds and the marker kind are stated as intent kinds. ADR-111's intent index, (kind, `correlationId`) on the run's stream, is the store's unique effect slot on memory and SQLite: `e<n>` for intents, settles and resolves, and `e<n>.a<k>` for markers. The round is 0 at C0, and the C1 round-keyed index is a store migration. The gate refuses a second settle or resolve itself, and the store refuses a racing one.
6. **The fold.** `foldEvent` and `stateOf` derive one record per effect from committed facts only.
   - The states are `resolved`/`unresolved` from the resolve, and `settled_denied`, `abandoned`, `settled_unknown` or `settled` from the settle.
   - A marker without a settle is `dispatched` only while this process holds the attempt's permit and drives the run. Otherwise it is `in_doubt`.
   - Otherwise the state is `pending_approval` (an approval request in the group) or `permitted`.
   - `viewOf`'s outcome is the settle's, or `{ kind: 'unknown', reason: <state> }` until a settle commits (REQ-RUN-102, REQ-RUN-303).
   - `dispatch` refuses a settled effect (`effect_settled`), an in-doubt one (`effect_in_doubt`) and one an earlier writer began (`recovery_required`). Those effects are T39's procedure, under T63's resume-time authority.
7. **`EffectOutcome`.** It takes K3's `CallOutcome` members `ok`, `tool_error`, `timeout` and `cancelled` unchanged, and adds:
   - `denied { tool }`, linked to its decision by the effect's ordinal in the same group. It carries no `RecordRef`, which a producer cannot know for a record of its own group;
   - `unknown { tool, reason }`;
   - `abandoned { tool, reason: cancelled | approval_expired | recheck_denied | run_ended }`.
   A settle records `mediation`. It is `reconstructed` when the settled attempt's marker fence is below the writer's fence (a settle written by recovery about an earlier writer's attempt), and `mediated` otherwise.
8. **The re-check (REQ-POS-806).** An `ask` ticket is dispatched only with `EffectRecheck`: the authorization and the input as presented now. The gate refuses, writing nothing, on any of:
   - a digest other than the intent's and the authorization's (`digest_mismatch`);
   - an input that fails the tool's schema under `check` (`input_invalid`);
   - an authorization that does not bind the effect (`authorization_mismatch`).
   It then calls `revalidate(…, 'dispatch')`. Anything but a permit, including a backend with no matching rule, settles `abandoned{recheck_denied}` and refuses `recheck_denied`.
9. **Lease loss (REQ-RUN-332).** `lease.onLost` stops the gate as `superseded` or `ledger_unavailable`. Each live permit's `signal` aborts, then its `kill` signal after `graceMs` (default 2 s). Every later call is refused with the typed stop, so nothing more is appended; the ledger also refuses the writer's appends.
10. **No opt-out (REQ-RUN-300 over REQ-POS-808, SR-11).** The configuration is closed: `leaseMs`, `graceMs`, `foldMarkers`, `maxAttempts` and `onUnknown`. No setting, flag or member runs a tool outside the journal, and a permit exists only after its marker. The one exception is CG-6's `pure` call, which changes nothing outside the run.

## Consequences

- **Design-governs records (SR-11; hand-off §5.6), each kept with both ids:**
  - REQ-POS-808's per-tool journal opt-out (a superseded A-AC clause) is superseded by REQ-RUN-300. Every call that passes intake is an effect, and the gate has no opt-out.
  - REQ-POS-505's clause that default resume refuses to cross unresolved effects is superseded by REQ-RUN-315's `surface` default (R3:631). The resumed gate answers the effect `unknown` and the run continues, with no marker and no re-dispatch outside T39's procedure. The superseded clause is not stricter on a safety point, so SR-11's exception does not apply: both paths prevent re-dispatch without evidence and authority.
- `contracts` goes 0.17.0 → 0.18.0: new `./run` types and a changed `RunEnv` are breaking in 0.x (ADR-052). Every peer range moves to `^0.18.0`.
- `authority.decision.recorded`'s fields stay D-T11-5's. The gate's tests state fixture fields for that one kind (D-T37-1), as T23 did for `kernel.strategy.bound`.
- **For T55.** `Authorization.decision` is a `RecordRef` that a decision point cannot know when its record commits in CG-1 with the intent. T55 settles how the permit names its decision.
- Permits carry no `progress()`: heartbeats are the tool's (R3 §5.6), and durable checkpoints are C2. The `kill` signal is added for REQ-RUN-332's hard stop.

## Alternatives considered

- **The gate writing the decision record itself.** That would put an `authority` body under `effects`' producer, against ADR-103 and the v4 body's ownership.
- **A separate unique-slot index in `ledger`.** A new SQLite migration step and memory index would duplicate ADR-111's mechanism, which names this use.
- **`settle` keyed by ticket.** Recovery would have to rebuild tickets for effects it never began.
- **Folding markers for every class.** R3 §3.2 rejects it: for at-most-once classes a folded marker turns a safe re-dispatch into `unknown`.

## Revisit trigger

- T39 adds `recover` and needs the gate's internals.
- T55 wires `Authorization` checks into dispatch, or settles the decision `RecordRef`.
- D-T11-5's owner states `authority.decision.recorded`.
- The C1 slice adds `accepted`, `input_required` or the round-keyed index.
