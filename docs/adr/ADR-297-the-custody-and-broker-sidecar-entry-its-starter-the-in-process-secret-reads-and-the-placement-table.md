# ADR-297: The custody and broker sidecar entry, its starter, the in-process secret reads and the placement table

- **Status:** Accepted
- **Date:** 2026-11-29
- **Ticket:** T94a
- **Requirement ids:** REQ-DX-110, as a part: the sidecar entry point, as `sdk` assembly code that adds no mechanism. The re-exports and default compositions are T94's part, and T94i closes the row (the later inserts' letters are those of the coordinator's ruling 0 for T94c (`docs/planning/work/_coordinator/2026-11-29-T94c-ruling-0.txt`, SHA256 40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8)). Composed here, not stamped: REQ-SEC-418 and REQ-SEC-521 (T59's rows), REQ-DX-120 (the entry sits outside `src/`) and REQ-SEC-437 (nothing on argv or in the environment).
- **Spec:** §12.6 (`sdk` re-exports and adds no mechanism), §3.2 (`LiveCoreComposition`'s `keystore` and `egress` fields), §2.4 (AdoptionGraph invariants 3 to 5), and §12.1 (sandbox on, deny-first). Anchors re-confirmed at build time: S4:314 and S4:315 (the broker reads secrets in its sidecar process and returns no value), S4:346 and S4:969 (environment import, the `env-import` source), S4:699–703 (a forked child whose IPC channel is its lifeline), S4:890 (the keystore is served by the same custody process), S3:543–550 (invariant 2), S2:1126 (REQ-SEC-521) and U1:1366 (REQ-DX-110).
- **Shared decision:** SD-182, the one custody and broker sidecar entry point. T94's contract held it. It lands here by the coordinator's ruling 1 for T94 of 2026-11-28 (`docs/planning/work/_coordinator/2026-11-28-T94-ruling-1.txt`, SHA256 a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0), as T94a's rulings 0, 1 and 2 settle it (`2026-11-28-T94a-ruling-0.txt`, SHA256 eef1caf8bac3439978887158fc990c164f93b7d48470f7e1270db33bc1758e13; `2026-11-28-T94a-ruling-1.txt`, SHA256 5566ed780b70f3f38b5fec6ef043d3663988bc93010bcc26a0d0222a822a042f; `2026-11-29-T94a-ruling-2.txt`, SHA256 1b53eab1ad2aa467e341724d3c40e4e1deaac27d1b5605212265335aee4fbad3).

## Context

T32 built keystore's custody module (`serveCustody`), and T59 and T60 built egress's broker module (`serveBroker`). Each was tested in a child of its own. S4 places both in one child of the orchestrator:
- the broker "is a component of the `egress` part's sidecar process" and "reads secrets from the `keystore` part … inside that process" (S4:314);
- "the keystore is served by the custody process (the same sidecar as the broker)" (S4:890);
- the broker is "a Node child process of the orchestrator, forked with an IPC channel that is also its lifeline", never in-process (S4:699–703; REQ-SEC-418).

T60 left the broker's secret source as an injected seam (`BrokerDeps.secrets`, egress's `SecretSource`), with the note that the keystore has no method returning a value to a caller (D-T59-5, 2026-11-17). So the sidecar needs a read inside its own process. S4 §3.3's third source, environment import at broker start, needs a holder in that process too.

The coordinator's ruling 1 for T94a's worker (`docs/planning/work/_coordinator/2026-11-29-T94a-worker-ruling-1.txt`, SHA256 a651e057c3b677e9fd24ddff3b1464279710ffa7db6b5e963bc8fc231cd65585) cut the contract's deliverable 4 and AC4, and the coordinator's ruling 0 for T94c (`docs/planning/work/_coordinator/2026-11-29-T94c-ruling-0.txt`, SHA256 40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8) places them in T94e (row 95e, spend and secrets), with D-T32-5 whole. So the custody report record, `secrets.bindings.bound` revision 2, is T94e's. Nothing here changes `contracts`, `egress` or `tooling/registry/kind-fields.json`.

## Decision

1. **One entry point,** `packages/sdk/child/sidecar.mjs`.
   - It sits outside `src/` and off the export map, and `package.json`'s `files` carries `child`, as egress's `child/broker-child.mjs` sits (REQ-DX-120).
   - It imports only `@heniochos/keystore` and `@heniochos/egress`, whose runtime is `node:` built-ins and TypeBox.
   - It serves `serveCustody(process)` and the broker module on the child's one IPC endpoint, its own `process`.
2. **The frame tags.**
   - Custody's frames carry `heniochos/keystore@1` and the broker's carry `heniochos/egress-broker@1`, and each module ignores the other's.
   - The entry's own intake frames carry `heniochos/custody-sidecar@1`, which neither module reads.
   - The entry hands only broker-tagged frames to the live broker module, through a view of the channel whose `message` listeners are the entry's; `send` and `disconnect` are the process's own.
3. **A fresh broker module per run, one at a time.** `serveBroker` serves one run's listener and refuses a second `start`. A client's `close()` sends `stop`, which ends the module, detaching its listener, while the channel and custody stand.
   - The entry serves a fresh module on the first broker request that arrives while no module is attached. So the module for the next run is served before its `start` frame is delivered, with no timing window, since a stopped module detaches synchronously before any later frame can arrive.
   - A broker answer frame with no module attached is dropped.
   - **For T94e and REC.2:** a sidecar serves one run's broker at a time, because a frame carries no run id. Concurrent runs on one sidecar would need a run id on every broker frame. S4:701's "one broker per orchestrator process" reads here as one sidecar child, serving its runs in turn.
4. **The lifeline.** When the channel goes, custody closes and zero-fills its KEK, the live broker module closes its listener and every connection, and the env-import holder zero-fills what it holds. The entry then exits with code 0. The tests show that killing the child leaves both ports refused, with no fallback.
5. **The starter,** `startCustodySidecar(options?)` in `src/defaults/sidecar.ts`, which is assembly code.
   - It forks the entry with an empty environment, no argument, no `execArgv`, `serialization: 'advanced'`, and the standard streams ignored beside the IPC channel, as `startEgressBroker` forks its child.
   - It sends each imported value in an intake frame, and resolves once the entry has acknowledged them all.
   - It resolves to `CustodySidecar { channel, pid, lost, stop }`:
     - `channel` is the one IPC endpoint both clients take, `createKeystore({ …, custody: "sidecar" }, { channel })` and `connectBroker(channel, start, deps)`;
     - `pid` is the child's pid, which the broker handle's `pid` reads too;
     - `lost` settles at the child's exit, by any cause;
     - `stop()` closes the channel from the orchestrator's side and settles at the exit.
   - An error on the channel after the child spawned is a send on a closed channel. Each port already fails that closed, so the starter drops it rather than let it end the orchestrator.
   - Custody's roots reach the child only in the keystore client's first frame. No root, configuration or secret is ever on argv or in the environment (REQ-SEC-437).
   - **For T94b:** the supervisor's custody port (D-T85-3) is built over `CustodySidecar`. The generation and token checks are the keystore port's `mac` over `channel`. `lost` and `stop` are the custody role's loss and drain.
6. **The broker's secret source, in the entry.** `serveBroker`'s `deps.secrets` is a composition of two `keystore` exports:
   - the env-import holder answers the names it holds;
   - custody's in-process read answers every other name.

   It adds no other rule. **When both hold a name, the holder answers.** The operator named that variable for import at this broker's start (S4:346). For REC.2, S4 is silent on precedence between sources.
7. **Custody's in-process read,** `custodySecretSource(server)` in `keystore`. This is the one export the coordinator's ruling 0 for T94a (point 3, as ruling 1 corrects it) admits for the read. It is additive, and the semver gate sizes `keystore` minor, so 0.2.0 moves to 0.2.1.
   - It answers only for a custody module this process serves. A server this process does not serve is refused `config_invalid` at construction.
   - It is not a custody request: the frame dispatcher still has no secret read, and `secret.read`, `secret.get` and their kin are refused `custody_op_unknown`.
   - Before the keystore client's first frame opens custody, it refuses `custody_locked`, which is the one code `bind` maps. Once custody closes, it refuses `custody_unavailable`.
   - It returns a fresh `Uint8Array` that the broker owns and zero-fills, and it zero-fills its own unwrapped copy.
   - It is structural over `contracts` types (`SecretRef`, with the custody literal `keystore` of `SECRET_CUSTODY_KINDS`), since `keystore` has no `egress` edge.
   - Custody's name grammar already admits every `SecretRef` name, so the grammar is unchanged (ruling 1, correction 1).
8. **The env-import holder,** `holdImportedSecrets(channel)` in `keystore` (T94a ruling 2).
   - It holds the values T94b takes through sandbox's `takeImportedSecrets` in the sidecar process only, under the secret-reference name grammar, at 1 to `MAX_SECRET_BYTES` bytes each. It zero-fills the bytes it was handed.
   - Each read hands back a fresh copy with custody `env-import`. When the channel goes it zero-fills what it holds, and then holds nothing more.
   - It is the one place the sidecar holds a value custody did not wrap: S4 §3.3's lower-assurance development source (S4:346, S4:969).
   - **On REQ-DX-110:** the holder is `keystore`'s, because `keystore` lists `env-import` as its own C0 custody provider (`CUSTODY_PROVIDERS`). `sdk`'s entry keeps only the wiring: the intake frame's tag, routing the starter's values into the holder, and the composed source.
   - **For REC.2:** S4:969 calls the source "`process.env` at broker start". At C0 the orchestrator takes the values and the starter hands them over in frames, so the sidecar never reads an environment, its own being empty.
9. **The in-child deps and their binders.**
   - `leases` and `estimate` stay unbound here, so until T94e binds them a metered model route fails closed `budget_unavailable`. T94e binds them to budget's `LeaseBroker` over the lease log the guard grants into.
   - `network`, `trust`, `own`, `wait` and `now` keep their production defaults.
   - `secrets` is decision 6's source.
   - Every client-side dep bound to a run is T94e's (D-T59-5's bindings half): `append`, `keyed`, `decider`, `renew`, `interrupt` and `content`. So are `compileBindings`, `bind`, `fingerprints`, `mint` and `revoke` on the composed run, every credential handle but the model route's (that one is T94b's), and the reflection revocation. The broker's restart on resume with `appended` is T94f's. The later inserts' letters here are those of T94c's ruling 0.
10. **The placement table,** `AUTHORITY_PLACEMENTS` in `src/defaults/placement.ts`, which is definition data. It has one row per component REQ-SEC-521 names, each with its implementation, its process and its basis:

    | component | process | basis |
    |---|---|---|
    | the decision point (`createAuthority`'s run authority) | orchestrator | REQ-SEC-521 |
    | the ledger store and writer | orchestrator | REQ-SEC-521; S3:543–550 |
    | the budget guard | orchestrator | REQ-SEC-521 |
    | the broker (`serveBroker` in the entry) | sidecar | REQ-SEC-521; S4:314; REQ-SEC-418 |
    | the keystore (`serveCustody` in the entry) | sidecar | REQ-SEC-521; S4:890; S3:543–550 |
    | the parent's Spawner: none at C0 (spawns are 0, and budget's guard refuses `spawn_refused`) | orchestrator | REQ-SEC-521 |

    The checks live in `sdk`'s tests, so `sdk` gains no checking code:
    - the rows are REQ-SEC-521's list, and none names a sandbox;
    - statically, the starter starts one process by a plain `fork` with the spawn-environment options, and neither file imports a sandbox (read from the syntax tree);
    - at run time, the child is the plain Node binary under the test process, with no sandbox launcher in its ancestry, and its pid answers both ports;
    - every profile `compileAuthority` compiles, one per `PLACEMENT_KINDS` kind, over the sidecar's own keystore and custody roots, has no denial missing by `custodyDenials`;
    - a keystore root inside a workload root is refused `custody_root_in_workload`.

    Three mutants fail the checks: a broker row in a sandbox, a profile missing a root's deny, and a starter launching through a wrapper. **For T94e:** its composed REQ-SEC-521 check re-checks the table over the running composition (D-T59-5).
11. **The custody report record is T94e's** (worker ruling 1, as T94c's ruling 0 amends it). That covers `secrets.bindings.bound` revision 2 as an additive `contracts` source registered last, its schema ref, egress's client seam, `bind`'s empty list when the report is given, `credentialCensus`'s reading of both revisions, the `kind-fields.json` versions and basis, and the SQLite record test, with D-T32-5 whole. The contract's reading of S4:1007, by the coordinator's ruling 1 for T94a (point 2), goes with it: every composed run states revision 2 at admission, with an empty `bindings` list when it binds no credential. It is recorded here for T94e and adds nothing to this ticket.
12. **The exports and their classes** (ADR-296 decision 3). `test/reexports.test.ts` holds them:
    - definition data: `AUTHORITY_PLACEMENTS` and the type `AuthorityPlacement`;
    - assembly code: `startCustodySidecar`, and the types `CustodySidecar`, `CustodySidecarOptions` and `SidecarChannel`.
13. **Versions.** `keystore` moves 0.2.0 to 0.2.1, and `sdk` 0.1.2 to 0.1.3. The semver gate sizes both minor (additive). `sdk`'s `keystore` range `^0.2.0` holds. Nothing else moves, and the lockfile is unchanged.

## Consequences

- One child holds custody and the broker for the composition's life, and a run's broker comes and goes inside it. Killing the child leaves the orchestrator with no custody and no network, never a fallback.
- No frame and no draft carries a secret value, and the keystore's dispatcher still refuses every raw secret request.
- T94b can bind the supervisor's custody port and `LiveCoreComposition`'s `keystore` and `egress` fields over `startCustodySidecar`. T94e can bind the broker's in-child and client-side deps and revision 2.
- The env-import holder keeps a value in the sidecar that custody did not wrap, for the sidecar's life. That is S4 §3.3's stated lower-assurance trade.
- **Observed, for REC.2:** a keystore port first called after the sidecar is already gone refuses `custody_unavailable` only at its `callTimeoutMs` (15 s by default), because it attaches to the channel on its first call. A port called before the loss refuses at once.

## Alternatives considered

- **One child per module** (custody in T32's child, the broker in T59's). S4:314 and S4:890 put both in one process, and the broker's read must stay inside it. The one-child check fails this form.
- **A custody frame that returns a secret value.** That breaks S4:315 and T32's raw-request refusals.
- **The env-import holder in `sdk`'s entry.** That puts a custody mechanism in `sdk` (REQ-DX-110), and ruling 2 moved it to `keystore`.
- **Serving a fresh broker module when the old one's `closed` settles.** That leaves a window, after the module's last frame is written, in which the next run's `start` is unheard and its `connectBroker` waits forever (`send` has no timeout). Serving the next module on the next broker request closes the window.
- **Changing `serveCustody`'s return type to carry the read.** That changes a public signature and sizes `keystore` major, so a separate export over the served module was chosen.

## Revisit trigger

- A requirement for concurrent runs on one sidecar (decision 3).
- REC.2's ruling on the holder's precedence (decision 6) or on S4:969's reading (decision 8).
- T94b, T94c or T94e needing a starter member or channel behaviour this ADR does not give.
- A C1 custody provider that holds provider keys beside `env-import`.
