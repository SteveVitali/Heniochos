REVIEW REVISE: 2 blocking, 7 advisory, no operator-only point. Every input re-hashed equal to the START's SHA256s. All reads were at 7e1c450 through `git show`, `ls-tree` and `grep`. Line refs are draft lines (C = contract, LL = ledger-lines.md) or `file:line` at 7e1c450.
1. **Blocking. Resume leaks the earlier leases' account reservations.**
   - C126 says the earlier module's leases are "closed and settled as above". But the child's lease log is in memory only (`lease.ts:90–93`), and the child exits when its channel goes (ADR-297 decision 4).
   - Meter reservations never expire (`types.ts:1406–1417`). The guard reconciles only `guard~` ids (`guard.ts:273, :887–892`), and lease reservations are `lease-…` (`lease.ts:287`).
   - **Replace C126's last sentence:** "After a takeover the earlier child and its log are gone (ADR-297 decision 4), so before its first renewal the composition settles each of the run's open `lease-` reservations, read from `meter.exposure` in the guard's form (`guard.ts:881–894`), with the run's accounted records as proof (`meter.ts:880–903`)."
   - **Add to C153:** ", and the earlier module's lease reservation is released on the meter".
2. **Blocking. The host-safety rule cannot be met.** C186 and AC8 (C272) require every dialling child to load a guard. The sidecar is the child that dials the upstream, it forks with no `execArgv` (ADR-297 decision 5), and C143 forbids a test hook.
   - **Append to C186:** "The sidecar child is the real entry under the spawn-environment options and loads no test guard; its only dial is the broker's, to the loaded route naming the loopback stub by IP literal (T94a's form, `095a_T94a…md:339`). Test files that reach the broker's listener load `test/loopback.ts`."
   - **AC8 reads:** "every dialling child but the sidecar loads its guard, and the sidecar dials only the loopback literal".
3. **Advisory. `renew` is narrower than ruled.** Ruling 0 for T94j, point 3, says "renewal over `LeaseBroker.grant` with the run's meter". C123 makes the export a sizer only, which leaves `sdk` to choose the lease id, `expiresAt`, `maxInFlight` and `expectedRevision` (`lease.ts:47–59, :114–118`). S4:471's "5 estimated calls" also needs a per-call estimate, which the `renew` ask does not carry (`client.ts:372–378`).
   - **C123 reads:** "one narrow additive async `budget` export, the guard's renewal: it sizes the lease from the guard's view by S4:471's rule, fills the grant request (lease id, expiry, in-flight cap, expected revision, retried on a revision conflict), and grants through a `LeaseBroker.grant`-shaped function with the run's meter, answering the lease id or null. The ADR names the per-call estimate and the expiry."
   - **C124 adds:** "The orchestrator answers a child's meter frame only for the grant it requested."
4. **Advisory. C125's "a held attempt's amount stays held" cannot hold as written.** `settle` releases a reservation's whole remainder and `hold` holds it whole (`meter.ts:880–915`). The guard's own reservation already carries a held call (`guard.ts:9–14`). **C125 reads:** "…settled on the meter with the run's accounted records as proof; the guard's own reservation carries each held call, and the ADR states that a lease holds up to its vector beside the guard's reservations until it closes."
5. **Advisory. Two races.**
   - The interrupt event names a turn and is posted asynchronously (`broker.ts:368`, `client.ts:385–392`). **C134 adds:** "The member takes the event's turn and is inert unless that turn is open; a stale-event case holds it inert."
   - `turn` is an IPC send that can race the model's TCP request (`client.ts:536–538`). **C129 adds:** "The composition awaits `turn`'s answer before the turn's first model request."
6. **Advisory. The child's imports.** C109 calls `budget` and `model` `sdk` "dependencies"; they are peer dependencies. **C109 reads:** "Both are `sdk` peers; each imports only `contracts` and `node:` built-ins, so the child's runtime stays `node:` and TypeBox (S4:700, Q-46; ADR-297 decision 1)." AC1 checks the import list.
7. **Advisory. Citations.**
   - C86 and C168 cite `keystore.ts:193` for `destroy`; it is at `:192`.
   - LL62's list of T94d lines naming T94m omits `:39` (ruling 0 for T94i: "T94m, the docs page and the closes") and `:361` ("T94e to T94m"). Add both.
8. **Advisory. The seam's conditional items.**
   - T94j's egress ask needs an `egress` builder export (ruling 1 for T94l, point 3). If it is taken to T94n, it brings a part-source change there.
   - C241, C373 and LL148 add a third T94j cut, the egress ask (about 255), and size T94i's eval path at about 1,005. T94j's § 8 (its L155) names only two cuts (about 310, then about 65) and puts the eval path at about 920. Cite the source, or use § 8's figures.
   - **LL137 reads:** "…firmly, `sdk` and `tooling/test/` only (ruling 0 for T94m, point 1). A conditional item brings the part change its own contract names, under that contract's stop rule, and T94n's seam deliverable lists it."
9. **Advisory. Feasibility.** The about-1,280 total arithmetic checks, but two figures are thin: nine composed cases at about 290 (about 32 lines each), and `sdk` src at about 150. At T94c's overrun of about 55%, the ticket lands near 1,980. The plan-check cut (the custody facts, about 390) still holds. **C411 adds:** "The plan check re-sizes the composed cases and `sdk` src first."

**Seam collisions (nothing fixed in those files):**
- T94l LL105's "producer `keystore`" has no `kind-fields.json` member. Owner is stated only where X1 names no part (`kind-fields.json:2`). T94m's C161 rightly omits it.
- These lines still put the docs page, the closes or the overflow in T94m; ruling 0's edit 3 covers them:
  - T94j LL151 and LL154–155;
  - T94l LL28, LL79 and LL102–116.

**Lines ruling 0 changes:**
- **Contract:**
  - C18: "proposes a split" becomes "ruling 0 for T94m split it".
  - C53: fill the ruling's path and SHA256 now, at revision, not at the insert commit.
  - C131: cite point 2.
  - C230 and C236: "proposed split" becomes "ruling 0 for T94m, point 1".
  - C353: add ruling 0 to the ruled list.
  - C361: "the point for the coordinator" becomes "ruled".
  - C374: delete.
  - C375: cite point 1.
  - C414: "proposes" becomes "ruling 0 split it".
- **Ledger lines:**
  - LL5: drop "if the coordinator declines".
  - LL10: drop the ruling placeholders.
  - LL27 and LL37: "ruling 0 for T94m (2026-11-30)".
  - LL82, LL94, LL102, LL110 and LL118: fill `2026-11-30-T94m-ruling-0.txt` and `6b6604302a80c6d2292e8313822b4fc41b7cbd824b3405ff2d2d41c76b516e2f`.
  - LL135: "as ruled".
  - LL137: firm scope, `sdk` and `tooling/test/` only.
  - LL152: carried by point 2.
  - LL159: cite edit 3.

**Validator.** The disk had 28 GiB free. I ran it on a copy of 7e1c450 with stub rows 95e to 95l and the insert applied, placeholders filled with ruling 0's file. Result: 0 violations and 62 warnings:
- the baseline's 52;
- eight stub reqindex lines (expected);
- T94m's reqindex line, byte-equal to LL §7;
- "nextTicket 'T94m' is not the lowest … ('T94d')", expected while T94d to T94l are unlanded.

The filled PHASE LOG line is 1,620 bytes.

**Operator-only points:** none.

**What I wrote.** Only the validator copy and two helper scripts, all inside `scratchpad/T94m-review-1/`, a directory I created and removed at 2026-11-30T13:17:21Z. Nothing else was written.