# @heniochos/verify

The verify part decides whether a run may complete. It binds a task contract immutably by version, runs the contract's validators under their own authority and placement, and answers each finish candidate through a completion gate whose decisions are values. A finish is never a completion until the contract's required predicate is demonstrated on the current snapshot. It is a standalone core package with `@heniochos/contracts` as its only dependency. It imports no kernel, and importing it has no side effect.

This package contains no third-party proprietary material.

## Task contracts, validators and the completion gate

- **The task contract's C0 slice.** `bindTaskContract` binds a `contracts` `TaskContract` by version and gives its identity, with typed `field_missing` and `field_invalid` issues for a contract it cannot bind. `C0_TASK_LIMITS` holds the C0 bounds: at most 128 requirements and 256 evidence references, and one required predicate.
- **Validators and scorers share one record.** Both emit `contracts`' `ScoreRecord` through `shareRecord`, under a scorer declaration, with their control contracts kept distinct. `checkValidator` admits a validator only with its pass rule and a block, retry or escalate policy for a failure and for a not-scorable result, and only as its requirement's exact oracle. `verdictOf` gives a requirement's verdict: `demonstrated`, `refuted`, or `unproven` with unsupported, inconclusive, not-scorable, not-run and instrument-error kept apart from behavioural failure. `handlingOf` applies the declared policy, and a step that did not run or an irreversible step that may have partly run always blocks.
- **The test-command validator.** `createTestCommand` runs one protected command as its own effect, through the injected effect gate, under the validator's own `DecisionContext` and its own `ExecHandle` placement, `TEST_COMMAND_PLACEMENT` (`sandboxed-exec`). Each attempt makes exactly one `exec` call. The predicate holds when the command exits 0 and its receipt, the last line of its output, reports at least the admitted number of executed assertions and no failure. A placement that does not sandbox runs nothing (`sandbox_unavailable`). `TEST_COMMAND_LIMITS` bounds each attempt's time and output.
- **The completion gate.** `createCompletionGate` implements `contracts`' `CompletionGate`. `beforeFinish` answers `allow` with a completion token, `retry`, `escalate`, `block` or `exhausted`, and `admit` refuses a token after the run's head or the workspace snapshot moved (`completion_stale`). A schema-valid result whose predicate fails is never repaired into a pass.

## Verdict records

Every decision carries its drafts, and the caller commits them before it acts, so a verdict is actionable only once it is durable. `VERDICT_KINDS` names the two kinds: `verify.requirement.verdict`, one validator's verdict with the shared record it rests on, and `verify.task.verdict`, the gate's whole decision. `requirementVerdictDraft` and `taskVerdictDraft` build them, and a token is recorded on `allow` only. With the run's head reader bound, an allow's token binds the head after the validation's own effect records.

## Finite, durable attempts and holds

- **Bounds.** Rounds, attempts and the verification deadline stop at their limits with a final block, and none is replenished. With the run's history bound, `foldAttempts` reads each count back from the run's committed records before every decision, so a restart continues the count and a vetoed allow spends its round. `VERIFICATION_LIMITS` holds the C0 maxima. Without history the gate is ephemeral.
- **Holds.** An attempt whose outcome is in doubt, a lost response or a cooperative stop nobody acknowledged, is held: `isHeld` reads it, the decision is an `escalate` with nothing to commit, and no new attempt or budget admission is made until an authoritative resolution ends it.
- **No critic satisfies a principal action.** The validator's gate seam can only run its own effects. While a subject effect waits for its principal's approval, the gate validates nothing and allows nothing.

## Strong verification: the protected oracle

A test command that declares its protected entries in `oracleFiles` is strong verification. `OracleFiles` names the case workspace's root once, as a resolved absolute path, and each entry, the oracle's code or one of its expectations, by workspace path and digest. The entries are part of the command's configuration, so they enter the oracle's identity that the task contract names exactly.

- **The protection seam.** A strong command takes the `protection` seam of `TestCommandDeps`, and is refused `seam_missing` without it. It answers a `ProtectionView`: a `PlacementView` of the subject's admission and one of the oracle's, each with its placement id, its admitted `SandboxProfile`, the `ProbeReport` its admission ran under that profile, and the backend's `SandboxCapabilities` record. The composition binds it from the two admissions.
- **The check, before every attempt.** The oracle's placement is the command's own handle, with an equal record, and the subject's is another. Each probe is for its own backend, record and profile, above level `none`, with writes enforced, and each record confines and claims protected write paths. Neither profile has an extension. Both deny writes to every entry's absolute path, and both hold the root as a writable subtree. Then each entry must list in the oracle's placement as a file, never a link, with its declared digest.
- **Refusal.** When the check fails, nothing runs and no budget is spent. The verdict is unproven, not run, with the code `oracle_unprotected` (a `ProtectionRefusal`), and the gate blocks `verification_unavailable`. A seam that throws, or answers no typed value, refuses the same way.
- **Tampered evidence.** A protected entry whose digest changed is never a pass. Found before dispatch, nothing runs and the code is `evidence_tampered`. Found when the entries are read again after a judged attempt settles, the result is not-scorable `evidence_tampered`, and under a retry policy the next round refuses before dispatch. Through the gate, a workspace that moved meanwhile reads `evidence_stale`. A held attempt stays held.
- **Custody of captured output.** A command that declares its `custody` scope keeps every output it captures keyed in that scope: content and label alike must be keyed content of the scope's store and erasure scope, or the result is not-scorable `scope_mismatch`. No captured byte enters a draft, a reason code, a refusal or a proposal, whatever is declared. `verify` reads no captured content itself; plaintext leaves the store only through an explicit release decision, outside this part.

## The oracle controls

`ORACLE_CONTROLS` holds what a harness stages to show the gate tells good from bad, and `checkControl` checks a run's decisions against one control by their own verdict drafts, naming the first expectation they miss. `controlVerdicts` reads those verdicts. The controls are `positive`, `negative`, `stale`, `semantic-output`, `finite-recovery`, `tampered-evidence` and `outside-the-executor`: tampered evidence is never demonstrated or allowed, and an oracle bound to the subject's placement is refused before dispatch.

## C0 limits

- One required predicate; multi-predicate admission is C1.
- Strong verification is opt-in: a command declares its protected entries, and the composition binds the protection seam.
- The C0 slice protects the oracle's code and expectations from the subject's writes. Controller and result-authority isolation, and the verification fabric beyond the test-command validator, are C1.
- The subject code a protected test runs can still write to the command's output, so a forged receipt line remains a residual.
- Custody is the run's erasure scope, held by the separately injected custody port. A per-verification erasure scope is not offered at C0.

## Adopting `verify` by hand

The smallest adopter is `test/adopter.ts`, shown below as it is. A hand-written loop, here testkit's bare loop with no kernel or composer, passes its finish through the completion gate before its terminal. It supplies the gate's ports: `run`, the test command as its one `validator`, `snapshot`, `head` and `history`. The test command takes its own `gate`, `context`, `exec`, `fence`, `budget`, `propose` and `capture`. The indexed example is planned: its row lists `sandbox-local`, the Linux sandbox satellite, which is not built yet.

```ts
// The verify part's smallest adopter (K6 §4.3, standalone adoption; spec §9.4): a hand-written loop,
// testkit's bare loop, with no kernel or composer, passes its finish through the completion gate
// before its terminal. When the model gives its final answer, the loop asks the gate about its finish
// candidate at its record's head. On an `allow` it presents the token to `admit` at the head the
// validation's own records left, and commits the drafts with its terminal; any other decision's drafts
// commit first, and the run fails. The validator runs under its own authority and placement (the
// stand-ins of `support.ts`, the `sandboxed-exec` path), never the loop's, and the gate reads its
// counters back from the record. The kit's S2 runs `adopt` on the bare loop.
import type { EventSeq } from "@heniochos/contracts";
import type { KitAdoption, LoopSeams } from "@heniochos/testkit";
import { createCompletionGate } from "@heniochos/verify";
import { RUN, candidate, receipt, taskOf, world } from "./support.js";

/** Attaches the gate to the bare loop's finish; the loop fails unless its finish was allowed and admitted. */
export function adopt(_seams: LoopSeams): KitAdoption {
  const w = world({ scripts: [{ code: 0, stdout: receipt(3, 0) }], durable: true });
  const head = async () => Math.max((await w.ledger.head(RUN)).seq, 1) as EventSeq;
  const gate = createCompletionGate(
    { task: taskOf(w.config) },
    { run: RUN, validator: w.command, snapshot: w.snapshot, head, history: w.ledger },
  );
  let admitted = false;
  return {
    attach: {
      afterModel: async (events) => {
        const calls = events.some((e) => e.type === "tool_call");
        if (events.at(-1)?.type !== "finish" || calls) {
          return;
        }
        const decision = await gate.beforeFinish(
          candidate({ reason: "answered", head: await head() }),
        );
        if (decision.kind !== "allow") {
          await w.facts.commit(decision);
          throw new Error(`the gate decided ${decision.kind}`);
        }
        const at = await gate.admit(decision.token, { head: await head() });
        await w.facts.commit(decision);
        admitted = at.ok && (await gate.state()).rounds === 1;
      },
      onEnd: async (result) => {
        if (result.outcome !== "completed" || !admitted) {
          throw new Error(`the loop ended ${result.outcome}, admitted ${String(admitted)}`);
        }
      },
    },
  };
}
```

## The conformance kit

`test/kit.ts` runs on testkit's stage runner over the bare loop, and `verify` owes S0 to S4 and the `sandboxed-exec` path. Construction is `createCompletionGate`; its configuration is the task contract and the gate's two bounds. S2 checks that the construction is a plain library and runs the adopter above. S3 runs every case by name, the strong-verification cases among them, over stand-ins of the effect gate, the placement and the two admissions' view, since `verify` has no other part's edge. S4 shows the contract and each bound taking effect. S6 is not applicable: the part has no real backend.

## Claims and their evidence layers

Each claim names the layer its evidence reached, in BM-STATUS-01's words. Nothing here is above `fixture-verified`, and every live leg is owed.

| claim | layer | evidence | the rest is owed to |
|---|---|---|---|
| The task contract binds by version, and validators and scorers share one record with distinct control contracts | fixture-verified | the kit's S3 cases and `test/package.test.ts` | LV-01 (T101, then T121) |
| The test command runs under its own authority and placement, one sandboxed command per decided effect | fixture-verified | the kit's `sandboxed-exec` path case | LV-01 (T101, then T121) |
| No finish completes without an allow over the current snapshot, and every decision's verdicts are committed first | fixture-verified | the kit's S3 cases and `tooling/test/completion-gate.test.mjs` | LV-01 (T101, then T121) |
| Rounds, attempts and the deadline are finite and durable across a restart or a veto | fixture-verified | the kit's S3 cases and S4 limits | LV-10 (T105) |
| An attempt in doubt is held until an authoritative resolution | fixture-verified | the kit's S3 cases and `tooling/test/verify-integrity.test.mjs` | LV-02 (T103) |
| No validator's outcome stands in for a principal's pending answer | fixture-verified | the kit's S3 cases | LV-04 (T115) |
| Strong verification refuses an unprotected oracle and never passes tampered evidence | fixture-verified | the kit's S3 cases, and `tooling/test/verify-protected.test.mjs` through the real macOS sandbox | LV-01's tamper case G0-01t (T101, then T121) |
| Captured verification output is sealed in its scope from its first write, read only with current scoped access, erased with its scope, and released as plaintext only by an explicit decision | fixture-verified | the kit's S3 cases and `tooling/test/verify-custody.test.mjs` over the SQLite store and the real keystore | LV-01's byte scan and HOST-01b (T101, then T121) |
| The oracle controls hold over their subjects | fixture-verified | the kit's S3 cases | LV-01 (T101, then T121) |
| This page and its adopter, as shown | fixture-verified | `test/docs.test.ts` | LV-11's CI-11a (T121) |
