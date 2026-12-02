# ADR-318: The broker's run-time gates on the composed run

- **Status:** Accepted
- **Date:** 2026-12-02
- **Ticket:** T94j.1
- **Requirement ids:** REQ-DX-110, as a part: the broker's run-time gates on the composed run, as `sdk` assembly code that adds no mechanism. Bound, not stamped: REQ-SEC-420, -421, -423, -424 (T59); REQ-SEC-406, -447 (T60).
- **Spec:** S4 §4.5 (the decider and its deadline), S4:537 (a reflection's revocation, "proposed basis"), REQ-SEC-413 (the refusal count). Builds on ADR-210 decisions 4 and 5, ADR-212, ADR-213, ADR-296 decision 3, ADR-297 decisions 3 and 9, ADR-301 decisions 5, 8 and 10, ADR-302 decision 1, ADR-303 decisions 1, 2 and 5, ADR-304 decision 10, ADR-305 decisions 8 to 10, 13 and 14, ADR-307 decisions 5, 13 and 14, ADR-311 decisions 4, 11 and 12, ADR-316 and ADR-317.

## Context

T94e connects each composed run's own broker before its compile and loads, binds and mints only the model placement (ADR-305). The client it connects has no decider, so it answers every miss `default_deny`, and no tool dispatch loads or mints. T94j landed the approval flows (ADR-316, ADR-317), where stage B runs only from the approval waits' revalidator, for a waited tool call. This ticket binds the broker's run-time gates over them.

Its items came here as follows:
- deliverables 1 to 4 and strong verification, by the coordinator's worker ruling 1 for T94j (`docs/planning/work/_coordinator/2026-12-01-T94j-worker-ruling-1.txt`, SHA256 `205f27ad6e03c9bb4666887f6406d12f6ed10ea678d2f04c0fa8c533d8e7a5ac`), point 1;
- the restart's broker half and the third-refusal cases, by its worker ruling 2 for T94j (`2026-12-01-T94j-worker-ruling-2.txt`, SHA256 `1eb736d8d27585d5a0dfbb54efdf77b5ecdaa81baa65595a0ffdf31c97bbab39`), points 1 and 2, with ruling 0 for T94j.1 (`2026-12-01-T94j.1-ruling-0.txt`, SHA256 `f018e53ddb059c9d2e5ac9cf4ab61140d589163dd736e4f67591246e229ecb36`), points 1 to 3;
- the egress ask's one `egress` export, by ruling 2 for T94j (`2026-11-30-T94j-ruling-2.txt`, SHA256 `a6aadbebdbb53be30fba54da770f9847f7b9b8539008d3f38f1ecc08f1fe69f6`), point 1;
- this ticket's own call of stage B, by ruling 1 for T94j.1 (`2026-12-01-T94j.1-ruling-1.txt`, SHA256 `cdff32dae27df30e5417b11c2c0516890ce593b30b2a29baff2b307dc329e269`), point 2;
- strong verification's move to T94o, by ruling 2 for T94j.1 (`2026-12-02-T94j.1-ruling-2.txt`, SHA256 `dee61d4b13ebef5214f59108fce1d7987747cf8f82f7f4f8db91545b1ade0789`), point 4;
- GO with no cut, by worker ruling 1 for T94j.1 (`2026-12-02-T94j.1-worker-ruling-1.txt`, SHA256 `ae4cddba0b0bf6fea4eba6282065d90a1e8ed34c3fe864c510b63ae18997ad6d`).

Every path above is under `docs/planning/work/_coordinator/` in the main checkout.

## Decision

1. **The decider on every composed run** (`sdk/src/defaults/run-egress.ts`, `runEgress`; D-T59-5's decider clause; REQ-SEC-421). `createEgressDecider` is built over:
   - **`point`:** `runDecisions`' `point`, whose wrapping `decide` captures an asked effect's requirements (ADR-316 decision 2). It is not the gate's point, whose maps by ordinal hold the tool calls' decisions and latest authorizations (ADR-316 decision 6). A second thin wrap keeps the context each decision was made under, keyed by the effect object.
   - **`context`:** `runContext`'s run-only form, on the host clock (ADR-307 decision 14). A miss's `evaluatedAt` is the host's instant at the call.
   - **`content`:** the run's content port, its writer's `content.capture` in the run's erasure scope (ADR-311 decision 4).
   - **`record`:** `decisions.drafts(decision, effect, context)` with the kept context, each draft scoped to the origin's gate ordinal, as the gate scopes its own. They are appended on the run's writer, and the verdict returns only after the append. A decision that drafts nothing throws, and the decider answers `decider_unavailable`.
   - **`binding`:** in route mode, the credential binding of the placement's loaded route to the destination, from the policy this run's broker last loaded for that placement (T60's pairing). Tunnel mode injects nothing, so it has none.
   - **The late binding.** The client reads `deps.decider` at each miss (`egress/src/client.ts:425–431`). `connectRunBroker` passes a getter over a slot, and `RunBroker.decide` fills it in `buildRun` (`composed-run.ts:846`). A miss before that is answered `default_deny`, as by a client with none. `buildRun` serves a start and a resume alike, so the resumed run's restarted connection is bound too (decision 7).
   - **The origin rule** is `createEgressDecider`'s: a miss with no origin is denied before the point is asked (`client.ts:129–131`). The model placement is loaded with none and stays as T94e leaves it. A tool placement is loaded with its dispatch's gate ordinal (decision 5).
   - **The effects fold:** a decision or request scoped to an effect after that effect's marker leaves its state unchanged (`effects/src/fold.ts:64–113, :127–130`). The T94j suites pass unchanged.
2. **The egress builder and the index's egress step** (deliverable 2).
   - **The export.** `egress` exports `egressEffect(origin, args, value)` (`client.ts:107`). It builds the decider's effect from its origin, the stored arguments' reference and their parsed value, whose scope names the origin's ordinal. The requirement's scope names the origin itself. It stores nothing, and `createEgressDecider` now calls it.
     - Its print is fixed: a later insert extends it with a second export, never by changing this one.
     - The mediation constant stays unexported (`egress/test/effect-builder.test.ts`).
     - It sizes `export-added`, a patch before 1.0 (ADR-304 decision 10's reading), so `egress` is 0.4.1 and `sdk`'s `^0.4.0` holds.
     - `sdk` holds the builder as one value beside the decider it is built with (`EGRESS_BUILD`), and the rebuild calls that value.
   - **The index.** `presentedAt` answers an ordinal's latest proposing step. That is an egress ask once its request is recorded, ahead of the tools plane's own entry, else the plane's, else the resume fold's (`composed-run.ts:1231`).
   - **The resume fold** (`foldPresented`, moved from `buildRun` into `run-egress.ts` unchanged for a tool's ask) reads each request with the origin of the decision committed just before it in its group. An `egress` one is rebuilt through the builder from the request's `preview`, the miss's stored arguments, with the `argsDigest` the ask recorded. In record order, the latest step wins.
   - **The C0 limits, which fail closed** (ruling 2 for T94j, point 1). They are readings for REC.2:
     - a second egress ask on one origin before the first is issued makes the first's stage B refuse `binding_changed`;
     - a re-dispatch of the origin tool effect after its command asked is refused `binding_mismatch`.
3. **Stage B for an egress approval, and the push.**
   - **This ticket's own `continue`.** The kernel waits only on a proposed call's ask, so T94j's B site, the waits' revalidator, is never reached for an egress ask, whose call has already dispatched. So `runEgress` watches each recorded egress ask on the store's commit notifications for the run's stream (T94h's wake, `nextCommit`).
     - On its approved resolution it calls `RunUse.issue(approval, false)`. That is `issue`'s form over the resolution's issuance key, without keeping the key by ordinal, since no tool use follows.
     - It calls the run's one continuation, so B seals against `RunAuthority.bound` (F5, ADR-317 decision 3).
     - A `continue` already committed is answered as committed. A watcher whose run ends with its approval unresolved stays registered only until the run's next commit; for REC.2.
   - **The push.** After B, `RunBroker.push` recompiles the run's authority and the `exec` placement's bindings (decision 6). If the version rose, it pushes it with `load` under the origin of the dispatch that holds the placement, keeping its token.
     - `load` records `egress.policy.loaded` before it pushes.
     - With no dispatch holding the placement, the next dispatch's `load` carries the version.
     - `extend` is not used: with a `revoke` at each settle, an extension would reach only a retry inside the asking dispatch, which `load` reaches too.
   - **The retry.** Compile writes B's grant as a tunnel destination with no origin (`authority/src/compile.ts:204–231`), and leaves the matched ask grant's tunnel rule in place, since it does not carve. The broker's matcher ranks ask above permit, so the retry is still sent to the decider. The point now permits on B's grant, at the pushed version's grant set (`sdk/test/composed-egress.test.ts`).
     - A retry between B's commit and the push is permitted the same way, before any new version is recorded.
     - Both are for REC.2: REQ-SEC-420's "only on the recorded version" holds for the broker's own rules, not for a destination the point decides.
   - **No approval route.** With no channel, `record` has the run's revalidator settle the approval's typed system denial after the request commits and before the verdict returns, as for a tool's ask (ADR-316 decision 4). No gate answer follows: the origin's effect has dispatched. The broker still answers 403 `approval_required` with the id of an approval already denied on the record. This is for REC.2.
   - **The production margin** (worker ruling 1 for T94j.1, point 3). The decide path, with the request's commit and the no-route denial, must finish inside the broker's 2 s decider deadline (`egress/src/broker.ts:371–377`), which a composition cannot inject: the sidecar entry is T94m's. Measured at 15 to 18 ms at load about 4.4, with the case asserting the decider's own 403 and under 2 s. Past the deadline the broker answers `decider_unavailable` while the request is still committed. This is for REC.2.
4. **What stage B needs, found here** (fails closed; for REC.2 and the coordinator).
   - A `run` or `standing` answer mints only carved out of a matched `ask` grant (`authority/src/continuation.ts:736–746`), and an egress ask offers no `once` scope.
   - A `net.connect` grant's scope names its origin effect (`authority/src/scopes.ts:688–694`), so no host policy can hold an `ask` grant for an egress miss in advance.
   - So an egress ask from the unmatched default is refused `mint_without_ask` at B, and the retry is asked again.
   - The cases use an origin-scoped `ask` grant in the user layer, as test-only policy (`sdk/test/broker-support.ts`, `egressAsk`).
5. **`load`, `mint` and `revoke` at each dispatch** (deliverable 3; D-T59-5's `mint` and `revoke` clauses; REQ-SEC-424, REQ-SEC-447).
   - **The discriminator.** `runsInPlacement` (`run-tools.ts:241`) is a definition declaring `execution.placement` `sandboxed-exec`: every built-in but `submit`. A nested call is excluded: it runs under its parent's credentials and origin, since a placement holds one loaded origin. So are an MCP call (`mcp-stdio`, `mcp-http`; T94k's) and the materialisation's host-side copy.
   - **The sites:**
     - the tools plane's adapter, for each call it takes (`run-tools.ts:498`);
     - the validator's test command, in `validatorGate`, around `attempt` inside the gate's `run` (`composed-run.ts:642`).
   - **The order at a dispatch,** against T94j's adapter, unchanged:
     1. the decide path begins the call's effect, with the gate's ordinal (ADR-316 decision 1);
     2. the adapter continues it;
     3. the gate's `dispatch`, with stage C's drafts and the marker in one group for an approved call;
     4. `load` of the placement's current compiled version under that ordinal, then `mint`;
     5. the command or commands, each carrying its effect's latest authorization (ADR-316 decision 6) and the minted `PlacementCredentials` as its credential environment;
     6. the settle;
     7. `revoke(placement, "settled", effect)`.
     Credentials are minted only after a marker, never for a use the re-check or stage C refuses. A failed `load` or `mint` revokes anything loaded, runs no command, and settles the effect `tool_error`/`sandbox_refused` with the refusal's reason as its message.
   - **After a crash** between `mint` and `revoke`, `secrets.placement.minted` stands with no revocation. The placeholders and token die with the broker, and a resumed run's broker restarts with no placement (ADR-307 decision 13). This is for REC.2.
   - **The call's number** is the effect's gate ordinal from the dispatch's own ticket, or the validator's `permit.effect`, never the tools plane's counter.
   - **`expiresAt`** is the call's own timeout from the dispatch, or `MINT_TTL_MS` for the validator's command, which states none.
   - **How a command presents its credentials at C0.** `mint`'s `env` is empty (`client.ts:749`), so the credential environment adds no variable. The command presents a route's placeholder only as the minted `routes` give it. No `exportCredential` request is made, because no command declares a base-URL setting at C0. The cases' stand-in command reads the minted `routes` from the request its backend receives. This is for REC.2.
6. **The tool placement's bindings at admission** (`run-broker.ts:301`). Each `secret.use` grant's binding is compiled over the placement whose routes declare its destination: the model placement's, else the run's `exec` placement's compiled egress. Both are bound in the one `secrets.bindings.bound`. A grant neither declares stays `secret_unbound`; T94e's case passes unchanged. The `exec` placement's grants are compiled again at each dispatch's `load` over the current version.
   - **The run's broker endpoint** (found here). Authority refuses a placement with egress rules when no broker endpoint is configured (`unenforceable_bound`), and each run's broker listens afresh, so no host can name it.
     - `buildRun` adds the run's own listener (`RunBroker.endpoint`) to its admission's `AuthorityConfig.broker`, after the host's (`composed-run.ts:543`).
     - A run whose `exec` placement has no egress rule compiles as before.
7. **The restart** (deliverable 5; ADR-307 decisions 5, 13 and 14). The decider and the per-dispatch wrapper are built in `buildRun`, over the writer `handOver` binds, so a takeover carries them, as it carries T94j's waits and continuation (ADR-316 decision 7).
   - A run evicted before any placement is resumed in T94f's form. A miss on its restarted broker commits its decision through the taken-over writer before the 403, and a binding on the start's connection only fails that case.
   - The resumed run's test command loads, mints and revokes on the restarted broker, since ADR-288's rule binds a tool call, not the validator.
   - A resumed tool call's dispatch is T94n's on D-T94j-1 (ruling 2 for T94j.1, point 3), with F6.
8. **The reflection's record** (deliverable 4; D-T59-5's reflection clause; REQ-SEC-406, REQ-SEC-447).
   - The broker revokes the run's binding at its third reflection, and the client records `secrets.reflection.scrubbed` with `bindingRevoked: true`; REQ-SEC-447's `secrets.*` kinds are the revocation's record, with no `contracts` change (ruling 0 for T94j, point 5).
   - A revoked binding injects nothing, so the next request presenting its placeholder is refused `placeholder_misplaced`.
   - The count is the run's binding's, so it survives `mint` and `revoke`, and three reflections over two dispatches revoke it.
   - D-T59-5's note of 2026-11-17, `authority.grant.revoked{cause:'reflection'}`, is read this way for REC.2.
9. **The refusal count** (deliverable 6; ruling 0 for T94m, point 2; worker ruling 2 for T94j, point 2).
   - The broker counts refusals of every reason per placement and turn (`broker.ts:357–370`). With a `load` and a `revoke` at each dispatch, a tool placement's count spans one dispatch, not the turn: `revoke` deletes the placement, and `load` re-creates it empty. So T94m's `turn` is pushed after each dispatch's `load`. This is for REC.2 (REQ-SEC-413).
   - No case here reaches a third same-reason refusal. The nearest, which T94m's worker re-runs once `interrupt` is bound, are:
     - `composed-egress.test.ts`, "denies the retry when B's grant is revoked before the push": two `approval_required` in one dispatch;
     - its asked case: one `approval_required`, then one `misdirected` after the retry's tunnel closes without a ClientHello;
     - `composed-reflection.test.ts`'s single dispatch: one `placeholder_misplaced`.
   - The model placement is loaded once per run and never revoked, so its count spans the run.
10. **Strong verification** moved to T94o at this insert, by ruling 2 for T94j.1, point 4, with its AC, its `tooling/test/` case, the oracle placement and its ADR. The verifier's guard is recorded once, by ADR-316 decision 8.
11. **Versions.** `egress` 0.4.1 (`export-added`). `sdk` stays 0.9.0: its API report did not change, since every new member is on an internal module.

## Consequences

- Every composed run's misses are decided and recorded before any dial, and every `exec` dispatch carries credentials minted for it after its marker and revoked at its settle.
- T94k's MCP placement takes this `mint` at its server's start, and its calls skip the wrapper by the discriminator.
- T94l's `checkSecretUse` sits on this decider and extends its builder.
- T94m binds its lease gate into this connection, and re-runs the refusal cases.
- T94n shows the resumed egress approval and a resumed tool call's dispatch.
- The test support gained an opt-in loopback broker hop on its fixture backend, as the macOS backend's record states (`macos/backend.ts:119`): testkit's fake states none, which authority refuses for any `net.*` grant.

## Alternatives

- **Passing the approval's request into `proposed`.** This changes `ContinuationDeps`', `ApprovalMediatorDeps`' and `resumeApprovals`' printed signatures, a breaking `authority` form. It was rejected by ruling 2 for T94j.
- **`load` and `mint` before the gate's `dispatch`,** with a `revoke` on every refused dispatch. This mints for uses stage C may refuse, and changes T94j's adapter. It was rejected (the contract's seam 2).
- **Calling `continue` at the answer's commit for every approval.** This is the form ADR-317 decision 2 rejects for a tool's call; here it is taken only where no call waits.

## Revisit trigger

- REC.2 rules on the readings marked above.
- T94m binds the lease gate or the turn push.
- An `authority` revision carves a minted grant out of its ask grant's compiled rule, or lets a host grant `net.connect` without naming an origin.
