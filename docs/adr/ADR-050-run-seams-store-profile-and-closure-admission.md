# ADR-050: The Run-plane seams, StoreProfile admission, the operation lookup rule and the ClosureProfile evaluator

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T9
- **Requirement ids:** REQ-ARCH-800, REQ-ARCH-202, REQ-ARCH-905 (shared decision SD-031)
- **Spec:** §4.1 (responsibility paragraph; REQ-ARCH-202, -800, -905); §2.5 invariant 1, §2.6, §2.7, §2.9; X1 §3 (X1:123–170), §13.1 (X1:718–727); X3 §5.1 (X3:309–378), §5.2 (X3:379–427); U1 §3.5 and §5.5 (U1:333–355, :719); R2 §3.3 (R2:367–447); R3 §5.8 (R3:740–761)

## Context

The ledger, effects and kernel parts all need the Run plane's seams before any of them lands: the append and writer seams, the reader, the run lease, the store's capability profile, the operation receipts, and the closure admission computation. These all live in `contracts/run` (§4.1, U1 §3.5). The design notes give pseudo-signatures, some of them for interfaces with methods, which no JSON Schema can state. Their shapes also differ between notes (R2 and R3 predate X1's convergence). REQ-ARCH-905 needs an evaluator that two callers agree on, but §2.9 says exact serialized maxima wait for generated schemas (OBS-T3-002).

## Decision

- **Where things live.** `@heniochos/contracts/run` is a new export-map entry, built from `src/run/index.ts`. It holds the seams `EventSink`, `RunWriter extends EventSink`, `LedgerReader`, `RunLease` and `StoreProfile`. `StoreProfile` joins `seamTypeHomes` at `./run`.
- **Seams are TypeScript over schema-sourced records.** Each record a seam carries has one TypeBox source in `src/sources/run.ts`, with a committed schema and a derived type (ADR-023): `EventDraft`, `AppendReceipt`, `LeaseStatus`, `JournalLimits`, `StoreCapabilities`, `StoreDescriptor`, `FeatureRequirement`, `StoreAdmission`. The method interfaces are declared in `src/run/seams.ts` over those types and T2's `CallOptions` and `EventStream` only. This is AC1's reading: "one TypeBox source" holds for every shape a schema can state, and an interface's methods are not such a shape.
- **The seams, at C0.**
  - `EventSink.append(group, options)` appends one atomic commit group and resolves only once it is durable.
  - `RunWriter` adds `run`, `fence` (T3's `WriterFence`) and the committed `head`. An `EventSink` is not assignable to a `RunWriter`, and the writer is documented as never handed to an untrusted renderer.
  - `LedgerReader` gives the store `scope`, plus `head`, `events` (an `EventStream` over a position range and kinds) and `get`.
  - `RunLease` follows R3 §5.8, under T2's conventions. `renew` and `assertDispatchable` resolve a `LeaseStatus` (`held`, `expiring` or `lost`) rather than throwing, `onLost` returns its unsubscribe function, and renewal is never an event.
  - `StoreProfile` is X3's `describe()` and `admit()`, both synchronous. X3's `transact` belongs to T23's store adapter, so it is not here. A store that lacks a capability refuses with `{ kind: "refused", code: "store_capability_missing", missing }`, naming what is missing.
- **Operations (X1 §3).** The types are `OperationRef`, `RequestBinding`, `OperationReceipt` (X1's `AcceptedReceipt`), `ControlOutcome` and `OperationLookup`. A refusal is `definitive: true` with a fence. Absence is `{ kind: "not-found", definitive: false }`. A record past its receipt horizon is `receipt-expired` with `mayHaveExecuted: true`.
- **The lookup rule.** `resolveOperation(stored, { requestDigest?, disclosed, subject })` is a pure function, and it works in X1's order:
  1. **No durable record.** A lookup gets `not-found` (never definitive). Only then is the subject's state read for a submission: `new` when the subject is open, and `subject-terminal` when it is not.
  2. **Not disclosed.** A withheld record gets `not-visible`. Disclosure hides a record and never rewrites it.
  3. **Past the horizon.** A record past its receipt horizon stays `receipt-expired`, so the id never becomes new.
  4. **Another digest.** A request whose digest differs from the recorded one gets `conflict`, X1's `operation/payload_conflict`, carrying the recorded fence.
  5. **Otherwise.** The recorded outcome stands. An accepted request stays accepted whatever the subject's state, and a matching resubmission returns the receipt with `replayed: true`.
- **Closure (X1 §13.1, X3 §5.2).** `ClosureProfile` follows X1's shape. Each transition carries `maxEncodedBytes: SafeUInt | "unknown"`: a maximum no generated schema states yet is `unknown`, never a hand-fixed number. `ClosureDemand` follows X3's frontier and its transitions as `{ schema, multiplicity }`. `evaluateClosure(profile, store, demand)` returns `ClosureAdmission`: `fits`, with the protected events and bytes, or a refusal from `CLOSURE_REFUSAL_CODES`, located by `path`. It tests, in order:
  1. the frontier against the profile's caps;
  2. the profile's journal limits against the store's;
  3. each demanded transition against the profile's declared multiplicity. A transition listed twice counts at its summed multiplicity.
  4. a known maximum;
  5. each transition as one commit group within the limits;
  6. the transitions covering X3's `3 + 4·openEffects + 2·pendingApprovals + pendingInputs + 3·openChildren` events;
  7. the protected events and bytes;
  8. the residual entries (one per open effect or child) against the residual pages.

  Arithmetic uses `BigInt`, so no product loses precision. The function is the contract (gap MAP-F G-1); its call site is T64's.
- **Pure functions in `contracts`.** `resolveOperation` and `evaluateClosure` meet ADR-028. Each is total, synchronous and deterministic, and does no I/O; each test runs them from the build under T2's ambient denial. Each is a rule two implementations must agree on (U1 §3.5 item 3). Neither decides policy: the caps and reserves are profile data, and raising them is a principal action (X3 §5.2).

## Consequences

- T23 implements `StoreProfile` and the commit groups over these records, and T25 implements `RunWriter` and `RunLease`. T64 calls `evaluateClosure` at run admission. None of them declares a second shape (T6's census).
- Every closure with a demanded transition is refused until some generated schema states its serialized maximum. That is OBS-T3-002, which no round-1 ticket closes, and REQ-ARCH-906 (exact maxima from generated schemas) is round 2. The obligation is a `DEFERRALS.md` row, and the evaluator fixes no value.
- `ClosureProfile` omits X1's `protected.work: AccountRef`. `AccountRef` is T10's accounting type, and declaring it here would make a second declaration site. A handoff row lets the owner add `work` to the same schema id.
- The evaluator's formula is total over X3's demand shape. A C0 profile sets `maxOpenChildren` and `maxFrontierSlots` to what C0 admits. The child and wave profiles, their calibration and the falsification under crash and overload belong to the C1 slice and X4, not here.

## Alternatives considered

- **TypeBox `Type.Function` sources for the seam interfaces.** They serialise to no valid JSON Schema 2020-12, so the one validator engine would refuse them.
- **R3's `ComputeFence` and R2's head-as-a-number shapes.** X1 converged them (holder generation, `StopResult`; T3's `Head`), and X1 governs.
- **Folding the lookup rule into each store.** Two stores would then decide replay, conflict and disclosure differently, and REQ-ARCH-202 is the rule they must agree on.
- **Reading maxima from the kind table's `maxBodyBytes`.** A body is not an encoded event, and every value is `unknown` today (D-T5-4). It would fix nothing and conflate two measures.

## Revisit trigger

A generated schema states a serialized maximum, or REQ-ARCH-906 lands, and then the profile's maxima come from it. Other triggers: T10 lands `AccountRef`, and the protected work account joins the profile; T23 needs `transact` in `contracts`; a C1 profile needs a term X3's formula lacks.
