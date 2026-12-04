REVIEW CLEAN: nothing blocking. I found six advisory precision fixes, given below as replacements safe to apply word for word. The START's hash and all 14 input hashes matched.

**Findings** (all advisory):
1. **A1, a wrong line.** Deliverable 2 cites `recover()` "as `live-start.test.ts:107`", but :107 is a blank line at 31389276. The call is at :108.
2. **A2, an inconsistent cite.** Load and deliverable 1 cite `custody-recorder.test.ts:56–64`, deliverable 2 cites :56–65. The `vi.mock` of `roles.js` spans :56–65.
3. **A3, Load's chain-notes list** omits T94n.1 and T94n.1a. T94n.1a's "Landed facts" names T94n.1b directly (its `TESTS` entries follow T94n.1a's, and `roles.ts` and `live.ts` are unchanged). T94n.1's gives the kernel window's lines (`kernel.ts:1738–1740` to :2179–2181).
4. **A4, deliverable 2:** "custody answers again" reads as an assertion nothing in the case can make. With `roles.custody` `lost`, the gate refuses without calling custody (`supervisor.ts:256–257`, :273–276), and every port of the start is severed.
5. **A5, deliverable 1's red-first:** the view maker does not exist before the change, so a literal red-first run is only an import failure. The diagnosis's "red today" form builds the ports over the fake child itself, as `roles.ts:234` and :263 pass the raw channel today.
6. **A6, AC7:** two more ADR lines stop being literal once both calls take the view. ADR-299:34 (decision 2) puts `keystore()` "over the current `CustodySidecar.channel`", and ADR-311:31 (decision 4) puts the scope ports "over the same channel". The ADR should name them beside the two corrections.

**What holds** (each at 31389276):
- **Hole 1 (security):** `lost`'s resolver (`sidecar.ts:94`) and the view's `exit` listener run in one synchronous emit. `lose` runs a microtask later (`roles.ts:281`, `supervisor.ts:341`). So `dropAll` (`keystore.ts:289–295`) runs before `degraded` in either event order. No await falls between :229 and :232, so the view exists before the child can emit anything.
- **Every provider takes the view.** The only `createKeystore` calls in `sdk/src` are `roles.ts:232` and :261.
  - The start's own port reaches `keystore()` (`live.ts:280–282`), the run broker (`run-broker.ts:257`, :349), the engine's request key (`composed-engine.ts:288`) and governance's restore (`engine-governance.ts:152`).
  - Scoped ports reach the store (`live.ts:216`), governance (`engine-governance.ts:160`), the eval path (`eval-path.ts:228`) and the engine's `retire`.
  - The recorder spreads the port (`custody-recorder.ts:238`). Egress and the lease frames (`live.ts:289–291`) hold no keystore port. None escapes.
- **New ports after the sever** refuse `custody_unavailable` at once, with no frame sent: the thrown `send` lands in the transport's catch (`ipc.ts:207–211`).
- **Hole 2 (security):** `lose` is called only at `supervisor.ts:281` and :299, each after the connection's rejection (so after the sever), and at :341 on the child's `exit`. Line :467 marks custody lost without `lose`, after `stop` closed the ports, and the failed start fills no slot.
  - With the child alive, no held key survives, a pending release settles refused, and no port keeps a listener. A late `keys` frame reaches only the view's zero-fill.
- **Recovery:** each start makes a fresh view. Old ports are closed and cleared (`roles.ts:282–292`), and the old start's own port answers `keystore_closed`. The engine plane's captured old start makes ports only over the old, severed view, so they refuse (the liveness reading routed to D-T94n.1b-1). Leases and writers live per child (`keystore/src/custody.ts:492`, :706), so the read after `recover()` can answer `ok`.
- **The cases:** each mutant fails a case that otherwise passes. The four no-sever and raw-channel mutants fail at deliverable 2's reads or at the start's own `custody()` after SIGCONT; no-exit, send and late-reply fail deliverable 1. The SIGCONT cleanup is registered after `compose`'s drain, so it runs first (`live-support.ts:46–53`, :185–190). No case stops or kills a run, and none resumes one.
- **Landed loss cases, before equals after:**
  - `engine-access` :147–155 (only :143 and :145 change);
  - `live-start` :80–118, `composed-engine` :116–127, `engine-governance` :116–125 (still either code);
  - `composed-broker` :342–360, `composed-lease` :209–238;
  - `custody-recorder` (its mock passes `deps` through);
  - keystore's `sidecar.test.ts` :408–478 and deployment's `supervisor.test.ts` :135–221.
- **The seam:** `sdk` only. `sdk/src/index.ts:102` exports only the types `LiveEngine` and `LiveStore` from `roles.ts`, and the package exports only `.`, so the API report holds. `composed-support.ts` is used only through `create` (:399, :448), and the `TESTS` entries follow :224.
- **Every other cite** holds: file:lines, ADR lines, the spec rows and pin, the run and PR cites, and the versions with `sdk`'s ranges on them.
- **The records** hold. The three notes are new, and D-T94n.1b-1 is kind D for REC.2, with the liveness seam. The chain row goes after `00_MANIFEST.md:211`, and the Plan extensions line after :3215 (the twenty-sixth, before T94n.2, which it names as the next planned insert). The PHASE LOG line goes after `LEDGER.md:343` (1,791 B filled; base 3138927; chainTip t94n-1a), and the CURRENT STATE edit is `updatedAt` only. Every review-1 finding is carried out.
- **Host safety, census and size** hold. The census never starts custody (`census-world.ts:218–245`, :430–445, :617). The size checks out: 148 + 133 + 6 + 2 = 289; at 1.7 times, 491; the stop is past 358 (700 × 148 / 289). That is credible: the last two inserts landed at 1.03 times.
- **Validator:** I ran it once, in the foreground, on a fresh 31389276 archive with every block placed exactly once (stamped 2026-12-04T04:40:30Z, `<rounds>` as 2). It took 33 s and gave 0 violations and 75 warnings: the 74 accepted lines plus the new `reqindex` line, which matches `ledger-lines.md` §7 byte for byte. The two `nextTicket` lines cleared, and there was nothing else.

Replacements, all in the contract draft, in file order:
```
A2a «`custody-recorder.test.ts:56–64`, which mocks» ⇒ «`custody-recorder.test.ts:56–65`, which mocks»
A3 «T94m.1 and T94n, and "Records"» ⇒ «T94m.1, T94n, T94n.1 and T94n.1a, and "Records"»
A2b «(`custody-recorder.test.ts:56–64` mocks it)» ⇒ «(`custody-recorder.test.ts:56–65` mocks it)»
A5 «**The case** (`sdk`, over a fake child, red first).» ⇒ «**The case** (`sdk`, over a fake child, red first: before the change its ports take the fake child itself, as `roles.ts:234` and :263 pass `sidecar.channel` today).»
A4 «The test sends `SIGCONT`, and custody answers again.» ⇒ «The test sends `SIGCONT` and clears its flag, so the child could answer again; the gate still refuses without calling it.»
A1 «(as `live-start.test.ts:107`)» ⇒ «(as `live-start.test.ts:108`)»
A6 «the correction of ADR-299 decision 5's reading and ADR-311 decision 8's REQ-PLAT-310 sentence, each named, without rewriting either;» ⇒ «the correction of ADR-299 decision 5's reading and ADR-311 decision 8's REQ-PLAT-310 sentence, and that ADR-299 decision 2's `keystore()` port and ADR-311 decision 4's scope ports now reach the channel through the start's view, each named, without rewriting any;»
```
**Operator points:** none.

**Writes:** only the validator exception, in my own directory `scratchpad/T94n.1b-review-2/`: the archive copy, a placement script, the `mktemp` shim, its tmp, the JSON report and the output captures. I deleted the directory afterwards. I also read `BUILD/tools/accepted-warnings.txt` to compare the warnings. I ran no git command other than `show`, `ls-tree`, `grep` and the one `archive`.