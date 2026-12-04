# T94n.1b — drafter's notes

Drafted 2026-12-03T20:16:34Z by T94n.1b's drafter (scoped decompose-spec mode=extend, Phase 3; harness claude-code/claude-opus-5-5/xhigh). Every code citation is at ff102b53, read with `git show`. Every `src` file cited is byte-identical at cadf25dc (checked file by file for `live.ts`, `roles.ts`, `sidecar.ts`, `custody-recorder.ts`, `composed-engine.ts`, `engine-governance.ts`, `supervisor.ts`, `keystore.ts`, `ipc.ts`, `ledger/src/content.ts`, `kernel/src/content.ts` and the five `package.json` files; of the tests, only `composed-support.ts` and `live-safety.test.ts` differ).

## 1. The choices

1. **Hole 1: the diagnosis's form (i), in `sdk`.** Each custody start makes one view of its sidecar's channel, and both `createKeystore` calls in `roles.ts` (:232–235, :261–264) take it in place of `sidecar.channel`. The view:
   - forwards `send` and the `message` subscriptions to the child;
   - keeps the `disconnect` listeners in its own set;
   - is severed by the first of the child's `exit` (`once`), the child's `disconnect`, and deliverable 2's sever. The sever runs every kept listener once (each port's `gone`), then:
     - makes `send` throw;
     - makes `on` attach nothing;
     - adds one `message` listener that zero-fills `result.dek` and `result.mac` of any `KEYSTORE_CHANNEL` frame.

   A draft shape for the worker (not binding):

   ```ts
   function severable(child: SidecarChannel) {
     const gone = new Set<() => void>(); let severed = false;
     const late = (m: unknown) => { /* KEYSTORE_CHANNEL frame: zero-fill result.dek / result.mac */ };
     const sever = () => {
       if (severed) return; severed = true;
       child.off("disconnect", sever); child.on("message", late);
       for (const l of [...gone]) l(); gone.clear();
     };
     child.once("exit", sever); child.on("disconnect", sever);
     return { channel: { send, on, off } as CustodyChannel, sever };
   }
   ```
2. **Hole 2: item (iii), as a sever on a rejected `call` or `verify`.** The connection's `call` and `verify` (`roles.ts:293–294`) become `p.catch((e) => { sever(); throw e; })` over the current `mint` and `verify`. The gate calls `lose` only in the `catch` of those two awaits (`supervisor.ts:277–283`, :293–301). So the sever, which is the rejection's own reaction, runs before `lose`.
3. **Form (iv), the watched case.**
   - At :143, `expect(children()).toHaveLength(1)` before the kill.
   - At :145, wait on `status().roles.custody === "lost"` (with `state` `degraded`).
   - No time assertion.
4. **Not taken:**
   - **(ii)** at `live.ts:216`. It gates only the store's provider, and it reads the supervisor's state, which is set after the sever. It zero-fills nothing. It needs a stand-in `Keystore`. It leaves governance's provider (`engine-governance.ts:160`) and the engine plane's captured start (`composed-engine.ts:145`, :634) as they are. It is offered as optional defense in depth (point 3).
   - **`keystore`'s own `once("exit")`** (`ipc.ts:190–193`). It moves `keystore`'s printed `CustodyChannel` (`api/index.api.json:95–105`) and its version, and it would not close hole 2, which still needs the sever.
   - **The supervisor's `lose` reaching the role.** It would change `deployment` (a new member or a callback on `CustodyConnection`), and the gate already tells the role through the rejection.
5. **The gate's handle in the composed cases.** An optional `create` pass-through in `engineWorld` (`engine-support.ts:72–83`, :118–126) to `composed`'s existing `create` (`composed-support.ts:347`). The case wraps `createLiveCoreComposition` to keep the start's gate. This avoids `composed-support.ts`, which T94n.1 and T94n.1a both change.
6. **The bound for hole 2's cases.** The real 15 s call bound (`keystore.ts:301`), or a fake `setTimeout` inside the case only. It is left to the worker to choose and record, and no `src` option is added. Two cases at about 16 s each stay well inside the 120 s test timeout (`tooling/bin/turbo.mjs:93`).

## 2. The form's evidence (ff102b53)

- **The order.**
  - `sidecar.ts:93–94` registers `child.once("exit", resolve)` at the fork. The view registers its own `once("exit")` later, so it runs in the same emit.
  - `lose` is the reaction to `sidecar.lost` (`roles.ts:281` → `supervisor.ts:341`), so it runs in a microtask after the emit. So `dropAll` (`keystore.ts:289–295`) runs before `enter("degraded")` (`supervisor.ts:252–253`).
  - On the disconnect-first order, the sever runs on `disconnect`, before `exit`.
- **Why a thrown `send`.**
  - Node's `ChildProcess.send` on a closed channel emits `error` instead of throwing (`sidecar.ts:95–101` drops those errors once the child has spawned). So `channelTransport`'s catch (`ipc.ts:207–211`) never runs, and a new port waits out the 15 s timer (`ipc.ts:197–200`). That is ADR-297's Consequences observation (:101) and D-T94a-1 reading 6, and it fits the 30.7 to 31.6 s passing times in `pr/T94k.2.md:118` and `pr/T94l.md:115`.
  - The view's thrown `send` makes that catch settle `custody_unavailable` at once.
- **Why the late-reply zero-fill.**
  - `gone` removes the transport's `message` listener (`ipc.ts:179`). Pending requests are settled without being marked `abandoned` (:181–183).
  - So after a gate-marked sever, a live child's reply carrying `dek` and `mac` would not be zero-filled. `ipc.ts`'s module doc (:6–8) promises that a client zero-fills a reply that arrives after it stopped waiting.
  - `scrub` is a module export of `ipc.ts` (:51–58), but `keystore`'s index exports only `CustodyChannel`, `CustodyServer`, `KEYSTORE_CHANNEL` and `serveCustody` from it (`index.ts:45`).
- **Every port of a start shares the view.**
  - The start's own port (:232–235) and each scoped port (:261–264) both take `sidecar.channel` today, and a mutant that leaves either on the raw channel fails deliverable 2's cases: a scoped port's at the direct read, the start's own at its `custody()` after `SIGCONT`.
  - The recorder spreads the port (`custody-recorder.ts:238`), and the mocked `createKeystore` in `custody-recorder.test.ts` passes `deps` through. The view needs no change to either.
- **The precedent for a module export used by a unit case:**
  - `lease-frames.ts:55` `bindLeaseChannel`, imported by `composed-lease.test.ts:19` from `../src/defaults/lease-frames.js`;
  - `sdk`'s `exports` map holds only `.` and `./package.json` (`package.json`), so the API report does not move.
- **The census.**
  - `census-world.ts:218–245` is a custody stand-in, and :617 is a stand-in `keystore` field.
  - :430–445 builds a composition that is never started. So `custodyPort` never runs in a census run.

## 3. The seams

- **T94n.1 and T94n.1a** (frozen round-3 contracts, hashes as in the contract's Load).
  - Neither touches `live.ts`, `roles.ts`, `sidecar.ts`, `custody-recorder.ts` or the custody path.
  - T94n.1a changes `composed-support.ts` (T94n.1's round-4 contract does not), and both change the `TESTS` list. This insert avoids the first and appends to the second after their entries.
  - T94n.1's note that its kill cases should not share the watched case's timing is answered: the watched case no longer races.
- **Readings for the REC.2 row the worker opens** (D-T94n.1b-1 expected):
  - a broker client connected before a gate-marked loss keeps serving its run over the live child (`live.ts:289–291`; `egress/src/client.ts:598–600`);
  - `recover` after a gate-marked loss waits on the old child's `exit` (`roles.ts:282–292`, `sidecar.ts:105–110`);
  - the MAC copies are kept by design and the sever does not reach them: the engine's request key (ADR-311 decision 2) and the run broker's keyed-digest key (`run-broker.ts:343–354`);
  - D-T94a-1 reading 6 stands for a port over a bare channel;
  - form (ii) and `keystore`'s `exit` subscription are not taken.
- **A pre-existing seam, offered to the coordinator (point 5).** The engine plane keeps the custody start bound at the engine role's start (`live.ts:218–223`). After a custody `recover`, governance's provider (`engine-governance.ts:160`) and the read's `retire` (`composed-engine.ts:615`) reach the old, severed start. So governance refuses `custody_unavailable` until the engine restarts, and a read's port on the new start is not retired. That is liveness and key retention, not a fail-open.

## 4. The binding table

| id | owner (index) | here | how |
|---|---|---|---|
| REQ-DX-110 | T94 (impl), spec:4472, index spec:5173 | stamped as a part | form A; the one `reqindex` warning on this file; closes stay T94o's (D-T94-1) |
| REQ-PLAT-310 | T85 (impl), spec:4679, index spec:6388 | bound, not stamped | custody loss fails closed; the fixture evidence for the composed host; legs stay D-T85-2's (T104, T121) |
| REQ-SEC-434, REQ-ARCH-930 | T32 (impl) | read, not bound | keys only in custody, and the content writer holding the current scope's keys; unchanged, the fix only drops held keys sooner |
| REQ-PLAT-513 | T50 (impl) | read, not bound | the fail-closed verification outage; `verify`'s behaviour at the gate is unchanged |
| REQ-SEC-418 | T59 (impl) | read, not bound | the broker on a lost child; egress's channel unchanged (a REC.2 reading) |

## 5. The size by file (earlier prices / at 1.7 times, at the band's middle)

| file | earlier | 1.7 times |
|---|---|---|
| `sdk/src/defaults/roles.ts`: the view 28, the late reply's zero-fill 5, the two `createKeystore` calls and the subscriptions 4, the sever on a rejection 5, `call` and `verify` 2 | 44 | 75 |
| the new case file(s): the fake child and fake custody 20, the unit case 46, its three mutants 45, the composed case with its two variants 58, its three mutants 45 | 214 | 364 |
| `sdk/test/engine-support.ts`: the `create` pass-through | 4 | 7 |
| `sdk/test/engine-access.test.ts`: the watched case | 6 | 10 |
| `sdk/test/live-safety.test.ts`: the `TESTS` entries | 2 | 3 |
| **total** | **270** | **459** |

- **By deliverable:** 1 is 148 / 252; 2 is 114 / 194; 3 is 6 / 10; 4 to 6 are 2 / 3.
- **Against the START's expectation** (about 200 / 340): the extra is the six mutant runs (90) and the fake child (20).
- **The read budget is about 700** (400 × 1.75), and the middle at 1.7 times is about 459. So this is no stop.
- **The checkpoint** comes after deliverable 1, at about 148 / 252. The worker stops past about 384 (700 × 148 / 270) and returns PLAN-CHECK. There is no conditional cut: deliverable 2 needs deliverable 1's view.

## 6. Points for the coordinator

1. No `keystore`, `deployment` or `ledger` change, so none of their versions moves. `sdk` is sized by the gate from T94n.1a's close, and its API report is unchanged.
2. The late reply's zero-fill restates `keystore`'s `scrub` in `sdk`. The alternative is a `keystore` index export of `scrub` (additive, 0.2.3), which the contract does not take.
3. Form (ii) is not taken. The coordinator may add it as defense in depth, at about 10 `src` lines plus a stand-in. The contract's stop rule would then need its ruling.
4. Notes at insert on D-T85-2 and D-T94a-1 as well as D-T94-1 (ledger-lines § 6). The close notes record the evidence. If the coordinator prefers close-only notes for the first two, drop § 6's second and third blocks.
5. The engine plane's custody start after a `recover` (section 3) is a pre-existing seam. It is out of scope here; ruling 1 for this insert, point 5, makes it a D-T94n.1b-1 reading.
6. The Plan extensions line counts T94n.1b as the twenty-sixth of T94's run-time inserts. That assumes T94n.1 and T94n.1a are the twenty-fourth and twenty-fifth.

## 7. Revision at T94n.1a's close (ruling 3 for T94n.1b), 2026-12-04T04:26:23Z

Re-read at 31389276, T94n.1a's close (PR #145), under the coordinator's ruling 3 for this insert (`docs/planning/work/_coordinator/2026-12-04-T94n.1b-ruling-3.txt`, SHA256 6a2d32bbed2c7595bf67abce4e02129115b8c75d5391b57e7824a46f59597a16), with rulings 1 and 2. Sections 1 to 6 stand, except as corrected here. Each correction is dated 2026-12-04T04:26:23Z.

- **Corrected: the reading point** (the header and § 2's title). Every citation is now at 31389276.
  - **Byte-identical at ff102b53 and 31389276** (by `git ls-tree`): `sdk`'s `live.ts`, `roles.ts`, `sidecar.ts`, `custody-recorder.ts`, `composed-engine.ts`, `engine-governance.ts`, `eval-path.ts`, `lease-frames.ts`, `index.ts`, `child/sidecar.mjs` and its API report; `deployment`'s `supervisor.ts`; `keystore`'s `keystore.ts`, `ipc.ts`, `index.ts`, `config.ts` and API report; `ledger`'s `content.ts` and `ledger.ts`; `kernel`'s `content.ts`, `engine.ts` and `kernel.ts`; `egress`'s `client.ts`; and the tests `engine-access`, `live-support`, `engine-support`, `live-fields`, `live-start`, `composed-engine`, `engine-governance`, `composed-broker`, `composed-lease`, `custody-recorder`, `census`, `census-world`, `sdk`'s and `keystore`'s `sidecar` and `deployment`'s `supervisor`. So every line cited in them holds.
  - **Changed:** `composed-support.ts` and `live-safety.test.ts` (re-cited below), `run-broker.ts` (below), and `sdk`'s and `kernel`'s `package.json`. `sdk` stays 0.14.0, with its `context` range at `^0.8.0`. `keystore` 0.2.2, `deployment` 0.1.0, `ledger` 0.17.2 and `egress` 0.4.2, and `sdk`'s ranges on them, are unchanged.
- **Corrected: § 1, item 5.**
  - `composed`'s `create` option is `composed-support.ts:399`, passed at :448 (was :347).
  - Only T94n.1a changed that file, with its refusing program (`REFUSED` :65–69; `refusing` and `tunnel` :322–366; ADR-337 decision 4).
  - This insert's cases use `composed` with `create` only. They use neither the refusing program nor `backend`'s programs, and the file stays unchanged.
- **Corrected: § 2.** T94b's scan header is `live-safety.test.ts:1–31`. The precedent lines `lease-frames.ts:55` and `composed-lease.test.ts:19` hold.
- **Corrected: § 3, the seams.** The two inserts' frozen contracts are no longer pinned; the seams are the landed code and ADR-336 and ADR-337.
  - Neither insert changed `roles.ts`, `live.ts` or any file this insert changes, except the `TESTS` list.
  - That list is `live-safety.test.ts:182–225`. T94n.1's entries are at :217–221 and T94n.1a's at :222–224, the last being `composed-resumed-turn.test.ts`. This insert's entries follow :224, under their own comment.
  - T94n.1 changed the kill support in `recovery-support.ts` (ADR-336 decision 1). No case here uses it.
  - § 3's sentence on T94n.1's draft note about kill-case timing is withdrawn: the seam is the landed code.
  - **Readings:** the run broker's keyed-digest key copy is `run-broker.ts:349–360` (was :343–354; T94n.1a's `exec` push moved it).
- **Corrected: § 5, the size.** Its table shows round 1's figures. Review 1 added the start's own port's check and its mutant (ruling 2). At 31389276 nothing re-prices, since no priced item touches a file T94n.1 or T94n.1a changed except the two `TESTS` entries.
  - **By deliverable** (earlier / 1.7 times): 1 is 148 / 252; 2 is 133 / 226; 3 is 6 / 10; 4 to 6 are 2 / 3. The total is about 289 / 491.
  - **By file:** `roles.ts` 44 / 75; the new case files 233 / 396; `engine-support.ts` 4 / 7; the watched case and the `TESTS` entries 8 / 14.
  - **At the last six landed ratios** (1.03 to 1.85 times the earlier prices): about 298 to 535, under the read budget of about 700.
  - **The checkpoint** stays after deliverable 1, at 148 / 252, stopping past about 358 (700 × 148 / 289).
- **Corrected: § 6.** Ruling 1 settled points 1 to 6, and ruling 2 the size.
- **Corrected: § 4.** D-T94n.1-1 (T94n.1's readings) and D-T94m.2-1 (DONE at 31389276) do not meet this scope and take no note. D-T85-2 and D-T94a-1 read at 31389276 as at ff102b53.
- **Added: the recent passes.** The watched case passed in T94n.1's gate (`docs/build/runs/T94n.1.md:135`, :139; 31.06 s and 31.20 s) and in T94n.1a's (`docs/build/runs/T94n.1a.md:158`; 30.90 s and 31.46 s). Those times fit the two 15 s bounds of new ports. They are cited only as passes, and deliverables 1 and 2 are red first on their own terms.
- **Added: the kernel finding's window** (ruling 3, point 6). No case of this insert stops or kills a run.
  - Deliverable 1's fake child drives none.
  - Deliverable 2's `SIGSTOP` and deliverable 3's `SIGKILL` reach only the custody sidecar, after the run's terminal record (deliverable 2's also after its tail).
  - No case resumes a run, so ADR-337 decision 6's `sandbox.probe_none` lesson does not arise.
  - The landed `composed-lease.test.ts:209–238` kills the sidecar inside a run's second model request and is unchanged.
- **Corrected: the ledger records** (`ledger-lines.md`).
  - The CURRENT STATE edit is `updatedAt` only (`nextTicket` reads T94n.1b at `LEDGER.md:19`).
  - The PHASE LOG line carries base 3138927 and chainTip `stevenvitali/heniochos-spec1-t94n-1a`. It is 1,794 bytes with its newline, with `<date>` and `<rounds>` as written.
  - The accepted-warnings file holds 76 lines, and this chain row clears its last two.
  - The D-T94-1 note names ruling 3 and the window, in T94n.1a's insert-note form.
