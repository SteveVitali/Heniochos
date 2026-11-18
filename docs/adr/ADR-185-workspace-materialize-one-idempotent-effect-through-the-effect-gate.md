# ADR-185: workspace.materialize, one idempotent effect through the EffectGate seam

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T48
- **Requirement ids:** REQ-SEC-517, REQ-SEC-518 (shared decision SD-092; Amendment 1's INJ-02m condition)
- **Spec:** §7.1 (REQ-SEC-517); §3.4.2 (INJ-02m, `leg-amendments-r1.csv:23`); S2 §4.8 (S2:538, :544, the fact), §5.4 (S2:706–710, one effect, the order, a failed entry never used); ADR-153 and ADR-154 (the gate); ADR-127 and the plan derivation (`idempotent` with `natural` idempotency re-executes in doubt); ADR-160 (the durable cap); ADR-180 (the SD-189 seam); ADR-183 (agreement across parts with no edge)

## Context

REQ-SEC-517 makes materialisation one idempotent effect, keyed by the workspace manifest's digest and the sandbox session, that records per-entry and tree digests and never lets a partial workspace be used. The `EffectGate` seam is in `contracts/run` (packages/contracts/src/run/effects.ts:146), and `RunEnv.effects` carries it. `package-graph.csv` gives `sandbox`, `effects` and `authority` the one dependency `contracts` each. `tooling/graph/isolation.mjs` admits a dev edge only to `testkit` and under SD-080, so a `sandbox` devDependency on `effects` is `r0.edge-not-in-graph`. `testkit` has no gate fake. The dev-edge readings already differ across tickets (D-T28-3, ADR-145, ADR-152), and REC.2 is reconciling them.

## Decision

- **The effect.** `materializeWorkspace(request, deps)` proposes one effect through the injected gate's `run`. The tool is `workspace.materialize`, and the spec is `{ class: idempotent, idempotency: natural, boundary: workspace }`, so the recorded plan re-executes an attempt in doubt (`onDoubt: reexecute`) under the durable cap. The composer stores the intent as the proposal's arguments (`propose`) and the fact as the settled result (`result`). The sandbox stores no content and reads no ledger.
- **The key.** `materializationKey` is the canonical digest of the workspace manifest's digest and the sandbox session's identity: backend, provider, run and placement. The holder generation (`fence`) is left out, so a takeover of the same sandbox session keeps the key. The gate's own idempotency key stays `{ runId, effect }` (T9).
- **Never twice.** The composer's `prior(key)` answers from the run's records: the earlier effect under the key and its latest committed fact. Such an effect is never proposed again.
  - Settled `ok` with a fact under the key: the fact's body is served.
  - Not yet settled (intended, pending, permitted or dispatched): `recovery_required`, the gate's own code (T37), transient. Recovery decides by the recorded plan.
  - Settled any other way: `workspace_partial`, permanent.
- **Never partial.** Everything that can refuse runs before the proposal, so a refusal records nothing. That covers the floor's rule, the root (empty or absent; it must not overlap a source), a dry walk, and in bind mode the admitted profile's read forbids. The attempt then builds the tree in `<root>.materializing`. It checks the permit's cooperative and hard stops after every write. It records the `sandbox.workspace.materialized` fact through the `SandboxRecorder` (D-T46-7). Only then does it move the tree into place. A partial tree is therefore never at the root. `rematerialize` is the `RecoveryActions.execute` body: a fresh attempt from an empty staging directory, which replaces the root only once its own fact is recorded.
- **The kind.** `sandbox.workspace.materialized` is stated through `tooling/registry/kind-fields.json`: retention `audit` (S2:538), no content slots, C0, not an intent, and a derived `maxBodyBytes` of 19,425. Its body holds digests and counts only.
- **Tests across the missing edge: a stand-in of the seam type.** The sandbox suite drives a stand-in held to the `contracts/run` `EffectGate` type (`test/fakes.ts`, `standInGate`). Its durable log is intents with their recorded plans, markers and settles, and it outlives a process loss. A new stand-in over the same log is the resumed sandbox session. Its `recover` takes the in-doubt branch the real gate takes (T39, T40): re-execute under the durable cap, or settle `tool_error{crash_loop}` when no attempt is left. This follows T41's pattern for builders across a missing edge. The real gate and this effect first meet on the composed run (T94) and on LV-02 (T103, T121). No new edge kind is added.
- **The kill between the marker and the settle.** At the fixture layer it goes through the gate's own fold. The stand-in commits the marker, aborts the attempt's hard stop, and loses the process with nothing settled, so one file is in staging and the root is absent. The SD-189 seam (`injectExecFaults`) wraps exec calls, and the local copy makes none. INJ-02m's live kill on LV-02 is the leg harness's, a SIGKILL at the composed run's marker (T100, T103).

## Consequences

- The kernel (T64) supplies `prior`, `propose` and `result` from the run's records and content store. It binds the recorder, and it runs no command in a placement before `materializeWorkspace` has returned its body (D-T48-3).
- The stand-in can drift from T37's gate. The composed run and LV-02 close that risk, recorded as D-T48-2.
- Bind mode writes `dir` and `file` entries into the root and leaves `local` entries to the backend, which grants their sources under the read forbids (T61).

## Alternatives considered

- **A devDependency on `effects`.** This needs a new edge rule and a fourth dev-edge reading. Rejected.
- **A gate fake in `testkit`.** It would sit beside T18's fakes, but `testkit` would carry a second fold of T37's state machine, with a breaking `testkit` bump, for one consumer. Rejected for now, and worth revisiting if a second part needs it.
- **Keying by the full `SandboxSessionRef`.** A takeover would then mint a second effect for the same workspace. Rejected.
- **Materialising in place and marking the tree partial.** A crash leaves a partial tree at the root that a command could read. Rejected.

## Revisit trigger

- A second part needs a gate stand-in (move it into `testkit`).
- REC.2 settles the dev-edge rules.
- T64 binds materialisation with a different order.
- A remote backend serves the copy through `ExecHandle.writeFile`, when the SD-189 seam can reach the effect directly.
