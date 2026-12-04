# ADR-338: Custody's loss fails closed at the custody start's ports

- **Status:** Accepted
- **Date:** 2026-12-04
- **Ticket:** T94n.1b
- **Requirement ids:** REQ-DX-110, as a part: the custody start's ports failing closed at custody's loss, as `sdk` assembly code adding no mechanism and no export. Bound here but not stamped: REQ-PLAT-310 (T85's; its legs stay D-T85-2's).
- **Spec:** spec:4472 (§12.6), :4679 (§13.4, REQ-PLAT-310, L5:488). Builds on ADR-279 (the gate's reading of a rejected call as a loss), ADR-297 (the sidecar, its Consequences observation), ADR-299 (decisions 2 and 5), ADR-311 (decisions 4 and 8) and ADR-329 (the recorder over every port a custody start hands out), and rewrites none of them.

## Context

REQ-PLAT-310 has custody's loss fail closed. The custody diagnosis (`docs/planning/work/BUILD/returns/custody-diagnosis.md` in the main checkout, SHA256 `cd3c1679693b963de068385a24efa23c87a4bb8cc80dd2beeff38c5ab500b1f7`; its START `docs/planning/work/_coordinator/2026-12-03-custody-diagnosis-start.txt`, SHA256 `34558d3591c1bac8cb383ee240168ed0a9cea1c45e340a6226470465f32991b5`) found two holes in the composed host's custody start, both in `sdk`, at 31389276 (T94n.1a's close):

1. **A port dropped its keys only on the channel's `disconnect` or on `close`** (`keystore.ts:289–305`, :666–678; `ipc.ts:177–194`), while the supervisor enters `degraded` on the child's `exit` (`sidecar.ts:93–94`; `supervisor.ts:246–255`, :341). Node does not order the two events.
   - When `exit` came first, a scoped port answered a sealed read `ok` from the key pair it held after the deployment read `degraded`. The store's provider does not ask the supervisor (`live.ts:216`), and a scoped port opens from a held key without calling custody (`keystore.ts:365–394`, :460–478).
   - When `disconnect` came first, a port first called after the loss sent on a closed channel and waited out its 15 s bound, since a port attaches to the channel on its first send (`ipc.ts:190–194`; ADR-297, Consequences; D-T94a-1 reading 6).
   - The watched case `engine-access.test.ts` failed four times on this race (T94j, T94k.1, T94k.2 and T94n).
2. **A loss the gate marks severed nothing.** The gate marks custody lost when its `call` or `verify` rejects (`supervisor.ts:277–283`, :293–301), for example at the call's 15 s bound while the child lives but does not answer. The child stayed connected, so every port that held a key kept answering sealed reads and seals, and a port could release new keys once the child answered again.

The exposure: sealed content read and written from held keys after the deployment reports custody lost, on the store's path, the governance provider's and the engine plane's.

The coordinator's rulings for T94n.1b shaped the contract:

- ruling 1 (`docs/planning/work/_coordinator/2026-12-03-T94n.1b-ruling-1.txt`, SHA256 `f3fc34bafc9bce10479975cf95e9768c22ec8b8f76602fdb9a30c27c77d4e29b`) ruled the form, `sdk` only; the late reply's zero-fill kept in `sdk`; form (ii) not taken; the insert notes on D-T85-2 and D-T94a-1; and the engine plane's custody start after `recover` routed to this ticket's REC.2 row;
- ruling 2 (`2026-12-03-T94n.1b-ruling-2.txt`, SHA256 `ed99e7fd56467538bde49d66af802972193b066ba81fcb738dbd8109ebb36db5`) applied review 1, with the start's own port's check and its mutant, and accepted the size;
- ruling 3 (`2026-12-04-T94n.1b-ruling-3.txt`, SHA256 `6a2d32bbed2c7595bf67abce4e02129115b8c75d5391b57e7824a46f59597a16`) re-cited the contract at T94n.1a's close and bound the kernel finding's window;
- ruling 4 (`2026-12-04-T94n.1b-ruling-4.txt`, SHA256 `adbe1d70bd6efb3f69c018eed506031105da0c696729651c13716caef36fcad6`) applied the final review's six advisory points, among them that this ADR names ADR-299 decision 2's `keystore()` port and ADR-311 decision 4's scope ports as reaching the channel through the start's view.

## Decision

1. **One view of the sidecar's channel per custody start** (`custodyChannel` and `CustodyChannelView`, `sdk/src/defaults/roles.ts:168–240` at this ticket's close). It is a module export of `roles.ts`, not of `sdk`'s index, as `lease-frames.ts`'s `bindLeaseChannel` is, so `sdk`'s API report does not move.
   - Each start makes one view (`roles.ts:320`). Both of the start's `createKeystore` calls take it in place of `sidecar.channel`: the start's own port (:323–326) and every scoped port (:351–356).
   - The view is a `CustodyChannel`. Its `send` and its `message` subscriptions are the child's own, and its `disconnect` listeners are its own set.
   - It is severed by the first of the child's `exit`, the child's `disconnect`, or `sever()` (decision 3). Severing runs each `disconnect` listener once, so every port's transport runs `gone`: it settles each pending call `custody_unavailable` and runs `dropAll`, which zero-fills every key pair the port holds (`ipc.ts:177–185`; `keystore.ts:289–295`). A second sever does nothing.
2. **After the sever.**
   - `send` throws `custody_unavailable`. A port first called after the loss refuses at once, in the transport's own catch (`ipc.ts:207–211`), and no frame leaves. This answers ADR-297's Consequences observation and D-T94a-1 reading 6 for the composition's ports. A port over a bare channel, `keystore`'s own transport, keeps the 15 s window (for REC.2).
   - A listener added after the sever is not attached to the child, and a `disconnect` listener added then is never run.
   - A `heniochos/keystore@1` frame (`KEYSTORE_CHANNEL`) that still arrives has its `result`'s `dek` and `mac` bytes zero-filled. It reaches no port. This restates `keystore`'s `scrub` (`ipc.ts:51–58`), which `keystore`'s index does not export (ruling 1, point 2). The sever is the first point at which such a reply can still arrive, from a live child.
3. **The sever on a rejected `call` or `verify`** (`severing`, `roles.ts:242–250`; the connection's `call` and `verify`, :384–385). Each severs the start's view in its rejection's own handler and then rejects as before.
   - Every loss the supervisor records is covered. `lose` is called only from `launch`'s `onLost` (`supervisor.ts:341`, the child's `exit`, decision 1) and from the gate's two `catch` blocks (:281, :299), which run only on a rejection of the connection's `call` or `verify` (this decision).
   - A `disconnect` without `exit` is not recorded by the supervisor, and the view severs on it anyway.
   - A refusal that `mint` returns as a value is not a loss, as the gate reads it, and severs nothing.
   - A rejection on a connection the supervisor has already replaced severs that stale start's view, which changes nothing live.
   - A failed `recover` marks custody lost without `lose` (`supervisor.ts:467`), after the old start's `stop` closed its ports; the failed start hands out no port, so the store's provider finds none and refuses `keystore_unavailable` (`ledger/src/content.ts:308–313`).
4. **The order: every held key is zero-filled before `degraded`.**
   - On `exit`, `sidecar.ts` subscribed `lost`'s resolver at the fork (:93–94), before the view's own subscription. So the view's sever runs in the same `exit` emit, after `lost` resolves and before its reaction, the supervisor's `lose`, runs as a microtask.
   - On `disconnect` first, the sever runs before `exit` is emitted at all.
   - On a loss the gate marks, the sever runs in the rejection's handler, before the gate's `await` resumes and calls `lose`.
   - S4 and L5 state that the loss fails closed, and are silent on the order between a key's zero-fill and the state the deployment reports. This is the order held here (for REC.2).
5. **The forms not taken.**
   - **`keystore`'s own `once("exit")`** in `ipc.ts:190–193`. It would change `keystore`'s printed `CustodyChannel` (`keystore/api/index.api.json:95–105`), additively, and move `keystore`'s version; the view needs neither. A keystore port over a bare channel keeps the window (for REC.2).
   - **The diagnosis's form (ii),** gating the store's provider (`live.ts:216`) on the supervisor's state with a stand-in refusing `custody_unavailable`. It would gate the store's provider alone, on a state entered after the loss, zero no key, and need a stand-in `Keystore`. The view fails closed at the start itself, so every port of it refuses, whichever provider handed it out: the store's (`live.ts:216`), governance's (`engine-governance.ts:160`), the engine plane's captured start (`composed-engine.ts:145`, :634), and the eval path's (`eval-path.ts:224–228`). The store's reads refuse `custody_unavailable`, the code the landed cases expect.
   - **Exporting `scrub` from `keystore`** (an additive 0.2.3). It would move a second package for a few lines (ruling 1, point 2).
6. **Readings of earlier ADRs, corrected here without rewriting them.**
   - **ADR-299 decision 5** reads "A lost child's port refuses `custody_unavailable` itself (ADR-297, Consequences), so capture fails closed." That held only for a port that had attached before the loss, and only once `disconnect` arrived; a port holding keys answered from them after `exit` first, and after a loss the gate marks. It holds now for every port of the start, from the first of the three causes.
   - **ADR-311 decision 8's REQ-PLAT-310 sentence** reads "sealed reads go through custody, which refuses `custody_unavailable`." A scoped port opens from a held key without calling custody, so it did not hold for a port with keys. It holds now, because the sever zero-fills those keys and every later call refuses.
   - **ADR-299 decision 2's `keystore()` port** (the start's own port, `CustodyStart.keystore`) and **ADR-311 decision 4's scope ports** (`CustodyStart.scoped`) now reach the child's channel through the start's view. `custodyPort`'s signature, ADR-329's recorder wrapping, the start's custody report before ready and the `stop` order are unchanged. The broker client and the lease frames keep the child's own channel (`live.ts:289–291`).
7. **The watched case** (`engine-access.test.ts:135–162`). It asserts that the test process has exactly one child, the sidecar, before it kills it, and waits until `status()` reads `degraded` with `roles.custody` `lost`. Its other expectations are unchanged. Once `exit` or `disconnect` has arrived, whichever comes first, every port of the start is severed, so its reads refuse at once: the case took 31,205 ms before the change and 1,290 ms after, and nothing asserts a time. Every other landed loss case passes with its assertions unchanged.
8. **The cases.**
   - **The view** (`test/custody-view.test.ts`), over an in-process fake child, for `exit` alone and `disconnect` alone: the held key pair zero-filled; the next `open` and `seal` and a call in flight refused; a port first called after the loss refused at once with no frame sent; a late `keys` reply's bytes zero-filled. Red first with the ports over the fake child itself. Its three mutants (no `exit` subscription, a `send` that does not refuse, no late zero-fill) each fail it.
   - **A loss the gate marks** (`test/custody-gate-loss.test.ts`), over T94h's engine world with T94a's sidecar child: after a run's terminal and its tail, the test stops its own sidecar (`SIGSTOP`) and the gate's `call`, or `verify` of a token minted before the stop, is refused at the call's real 15 s bound. The deployment reads `degraded` with the child alive; the direct read refuses, the engine's read presents nothing, a start is refused; after `SIGCONT` the gate, both reads and the start's own port's `custody()` still refuse; after `recover()` the read answers `ok`. Red first on the base's build. Its four mutants (`call` not severing, `verify` not severing, a scoped port and the start's own port over the child's own channel) each fail it. No case stops, kills or resumes a run.
9. **The census and the versions.** No census run starts the custody role: the census world's custody is its own stand-in (`census-world.ts:218–245`, its `keystore` field :617), and its one composition is never started (:430–445). So the view and the sever never run there, no cell gains a component, no `RunEnv` seam, stand-in member or registered entry is added, and `test/census.ts` passes unchanged. `sdk` stays 0.14.0: the semver gate reads no change, and its API report does not move. No other package moves, no range changes, and `pnpm-lock.yaml` does not change.

## Consequences

- After custody is lost, by any cause the supervisor records and in either order of the child's events, no sealed read or seal through any port of the start answers `ok`, every held key pair is zero-filled before the deployment reads `degraded`, no new key is released, and a reply still arriving has its key bytes zero-filled.
- A port first called after the loss refuses at once instead of at its 15 s bound, so the watched case no longer races.
- **For REC.2** (D-T94n.1b-1):
  - a broker client connected before a loss the gate marks keeps its run's egress over the live child until the run ends or the child exits, since egress listens only for `exit` and `disconnect` (`egress/src/client.ts:598–600`). That is egress's channel, not sealed content;
  - `recover` after a loss the gate marks stops the old start, whose `sidecar.stop()` waits on the old child's `exit` (`roles.ts:373–383`; `sidecar.ts:105–110`), which a hung child never gives;
  - the MAC key copies kept by design are not reached by the sever: the engine's request key (ADR-311 decision 2) and the broker's keyed-digest key (`run-broker.ts:349–360`);
  - the engine plane keeps the custody start bound at the engine role's start (`live.ts:218–223`; ADR-311 decision 1), so after a custody `recover` governance's provider and `retire` reach the old start, governance refuses `custody_unavailable` until the engine restarts, and a read's port on the restarted start is not retired. That is a liveness and key-retention seam, not a fail-open (ruling 1, point 5);
  - the order of decision 4 and the bare-channel window of decision 2, where S4 and L5 are silent.

## Alternatives considered

- **`keystore`'s own `exit` subscription.** Rejected by ruling 1: it moves `keystore` and its printed type for what `sdk` binds alone (decision 5).
- **Form (ii), the store's provider gated on the supervisor's state.** Rejected by ruling 1: it covers one provider, after the state change, and zero-fills nothing (decision 5).
- **Exporting `keystore`'s `scrub`.** Rejected by ruling 1, point 2: a second package moves for a few lines.
- **Fake timers for the gate's bound.** Not taken: the composed cases run the call's real 15 s bound, so no `src` member or option is added and the child's IPC and `until`'s turns run as they do in use.

## Revisit trigger

- REC.2 rules the readings in D-T94n.1b-1.
- `keystore`'s transport takes the child's `exit` itself, so the view's `exit` subscription duplicates it.
- The supervisor gains a path to `lose` other than `onLost` and the gate's two `catch` blocks, or the gate reads a returned refusal as a loss.
- T104's or T121's LV-05 loss branch on the composed host shows a port answering after custody's loss.
