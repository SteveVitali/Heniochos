REVIEW REVISE: 3 blocking and 9 advisory findings, plus one point only the operator can decide. All 17 inputs re-hashed equal, and the commit inputs were read at 99fd78f.

1. **Blocking: form (a) cannot reopen the authority "from its committed records" alone.**
   - Evidence: `authority.grants.bound` v4 holds digests only (`admit.ts:264–305`; `GrantsBoundBodyV4`, `contracts/src/generated/types.ts:4501`). It has no grants, no forbids, and grant ids only for definition-request grants (`admissionOutcomes[].grant`). Grants also come from operator-policy, user-policy and preset (`policy.ts:539`), and `setDigest` covers every grant's id (`grants.ts:244–253`). `openGrantTable` is internal (`index.ts:166`) and always records version 1 with `deps.ids()` (`grants.ts:188–336`). No landed path reopens a `RunAuthority`: it is built only at `admit.ts:560–569`, and `census.recompute` builds none.
   - Change: replace L84–91 with: "**Form (a), by ruling 0:** one narrow, additive `authority` export reopens a run's `RunAuthority` and appends nothing. The bound record holds digests only, so the reopen re-resolves the run's admission inputs (its definition and repository layers, the operator layer through `readPolicyFiles`, the presets and the floor) with the same id source. It then folds the later grant records. It refuses, typed, unless the set's digest equals `grantSetDigest` and the policy, floor, preset, profile and egress digests equal the record's. Every admission's `deps.ids` is a deterministic source per run, so the ids replay. The reopen registers its table where `tableOf` finds it (`admit.ts:149–151`; `continuation.ts:753`), for T94j's stages. If it needs a `contracts` change, the stop rule fires. Form (b) is rejected (ruling 0, point 1)."
   - Tests (L94, L98): the equality case reads "the reopened set's digest equals `grantSetDigest`, with the admitted ids". Add "a policy file changed since the start is refused, with nothing appended". The mutant reads "a random id source fails the digest case".

2. **Blocking: ruling 0's point 6 is not yet in the text. The gap is real, and the narrowest form is in `sandbox`.**
   - Evidence: `attach` uses the passed reference's fence (`sandbox.ts:607`). But the backend's `resume` serves the stored reference (`backend.ts:869–887`), and both `stale_fence` (`:427–435`) and the registry's `starting` rows (`:499–504`, `:557–562`) use the stored fence.
   - So today a second takeover's stop filters on the resumed holder's generation (`macos/fence.ts:183–189`), finds nothing, and records `confirmed` with `stopped: 0` (`:231`).
   - There is no `sdk`-only form. Re-placing through `handle` mints a new provider id, and `materializationKey` covers backend, provider, run and placement (`materialize.ts:111–117`). notes.md § 3, item 6 misreads this.
   - Change L149 to: "**The holder generation** (ruling 0, point 6; REQ-POS-801, REQ-ARCH-209). The composition attaches the recorded reference at the taker's generation, `{ holder: holder.instance, generation: fence }` of the `ledger.run.resumed` record at the taken-over writer's head; the factory's seams carry no `resumed` body (`effects/src/resume.ts:116–120`). `sandbox`'s macOS `resume` re-stores the placement at a later generation and refuses an earlier one `stale_fence`, red first; no signature changes. Tests: a run resumed and then taken over again has its resumed commands stopped by the second fence; a command at the superseded generation is refused, with no process."
   - Knock-on edits:
     - L239–242: add "in `sandbox`, the macOS backend's `resume`, its tests and version".
     - L245: drop `sandbox` from the forbidden list.
     - AC3 takes both cases. AC13's `pnpm api` line adds `sandbox`.
     - L276: drop the holder generation and form (b) from the kind-D readings.
     - ledger-lines 5.4's last sentence becomes: "Read T94f's ADR for the resumed commands' holder generation, the taker's, so a second takeover's fence reaches them."
     - ledger-lines §§ 1, 2, 3 and 6.1 name the change.

3. **Blocking: the mediator and revalidator must exist for every run, not only at takeover.**
   - Evidence: L133 builds them only in the resume factory. But T94h lists approvals through "each run's T62 mediator" (D-T79-8), and T94j's waits use "revalidator as deliverable 3's" on fresh runs. T94h's `createRecoveryOperations` (`operations.ts:106–114`) serves parked runs that have no takeover.
   - Without the change, D-T62-4's construction clause would be claimed twice.
   - Change L133 to: "The run's `createApprovalMediator` and `createRevalidator` are built for every run (over the writer `opened` hands over on a fresh run, and the taken-over writer on a resume) by one builder the ADR names. T94h's recovery operations call that builder over a run not taken over."

4. **Advisory: a fresh run's holder generation has no named source.**
   - Evidence: the harnesses use a constant `{ holder: "h-1", generation: 1 }` (`coding-run.mjs:70`). The header records no holder. `RunLease` and `HeldLease` expose none (`seams.ts:119–131`; `lease.ts:94–101`). Only `RunLedger.open()` lists it (`ledger.ts:1722–1737`).
   - Add to L150: "read through `RunLedger.open()` once `opened` hands the writer over, and given alike to the handle, `CodingToolsConfig.fence` and `TestCommandDeps.fence`; a test holds the first takeover's stop at `stopped` ≥ 1."

5. **Advisory: the rebind list (L125–131) is incomplete, and the producer list misses T94g's producer.**
   - Add these bullets:
     - "the sandbox core's `authorizations`, the resumed point's `guard`" (T94c's guard answers `absent` until it is set; `sandbox.ts:439–447`);
     - "the materialise hook's `gate` and `context`" (`materialize.ts:73–89`, `:248`);
     - "the part sink, which the kernel hands only at admission (`wiring.ts:113–120`), so on a resume it is the composition's, over the taken-over writer".
   - L116 adds: "from the one `sdk` function the start uses, so a later insert's producer (T94g's `{ part: "trust" }`, D-T80-5) carries over".
   - ledger-lines L157's "no further producer work" is wrong for D-T80-5. Say T94g adds that producer through that function.

6. **Advisory: two D-row clauses are orphaned.**
   - D-T63-3's compensation routing, and its "compensates through it" check (`gate.ts:1390–1418`; `RecoveryActions.probe` and `compensation`, `contracts/src/run/effects.ts:141–143`).
     - L143 adds: "`probe` and `compensation` are absent at C0, so recovery surfaces; the ADR marks D-T63-3's compensation routing for REC.2".
     - 6.3 adds the same reading.
   - D-T78-4's executor clause ("the tools plane's executor on `Permit.effects`") is met by T94d's adapter, but no record names it (T94d's draft L91 treats D-T78-4 as boundary only).
     - L263 adds: "the tools plane's executor on `Permit.effects`, T94d's (its ADR)".

7. **Advisory: the lease rule needs a way to tell a recorded stop.**
   - Evidence: a recorded and an unrecorded driver stop give the same exit (`kernel.ts:2412–2428`).
   - L152 adds: "It reads the run's head: only a committed `ledger.run.suspended` naming the stop releases it."

8. **Advisory: ledger-lines 6.4's `[… | …]` alternation splits the DEFERRALS cell.**
   - Evidence: pasted verbatim, the validator read 2 violations (D-T79-6 and D-T79-8 "invalid (orphan) status 'D-T'").
   - Rewrite it to ruling 0 point 2's split, as one note per row with no `|`. For D-T79-8: "— <date> coordinator: by the coordinator's ruling 0 for T94f (…), this row's approval methods are split: T94h (95h) binds them over each run's T62 mediator and shows an empty listing; T94j (95j) adds listing and answering a pending approval. The row's other clauses stay T94h's."
   - D-T79-6 takes the same form. T94h holds the wrapper, `drop` and the credential on a listing; T94j holds the credential on an answer.

9. **Advisory: wording.** ledger-lines 6.3 L131 and § 8 L162 say "T94f's point". Change it to "T94d's decision point (over T94f's reopened authority on a resumed run)". The contract itself already reads T94d's point correctly (L19, L92, L119).

10. **Advisory: the input port is not an approval flow.**
    - Without `KernelDeps.inputs`, `send` and `cancel` are refused `seam_missing` (`kernel.ts:2487–2490`, `:2581–2587`). So T94g and T94h cannot send to or cancel a composed run until T94j lands.
    - The timer is not affected: it defaults to the host's (`:718`). The fail-closed seam holds: with no approval waits bound, an ask is denied (`:1840–1843`).
    - Point for you: keep the input port in T94j and have § 8's note for T94h's drafter say that refusal shows there, or move it to T94h.

11. **Advisory: by ruling 0 point 7, drop the T96 note.**
    - T96 names T94 only for SD-164 and "the `sdk` composition" (`097:26`, `:39`, `:81`), and names T57, T58 and T62 for approvals (`:40`).
    - Drop 5.2. Drop T96 from § 5's intro (L54), § 2 and § 3.

12. **Advisory: feasibility.**
    - Point 6 adds about 180: the backend change about 15, its tests about 50, `sdk` about 25, `sdk` tests about 30, and the real second-takeover case about 60. Finding 1's re-resolution adds about 60. That puts the centre at about 1,890, over the read budget of about 1,750, so the first plan-check cut is likely.
    - The cuts are sound in order, since T94j lands before T100 and T103. If the fence case goes, the real second-takeover case goes with it, and the `sandbox` tests stay.
    - T94j's firm figure of about 1,200 is credible, but it leaves out the D-T79-8/D-T79-6 answer case (about 70), so it is about 1,270. T94e's `renew`, `interrupt` and reflection points are still open. With T94e's two cuts and this ticket's first cut it is about 1,650. With the fence case too it is about 1,820, which triggers the T94k fallback.

**Routing (hunts 1 and 2).**
- Everything routed to T94f is held or routed by name, apart from findings 3, 5 and 6: every T94 ruling 1 row, T94c's committed items (L163–164, L214, L226, L248, L273, L322–323, L352), D-T89a-4, and the § 8 items from T94d and T94e.
- Nothing in T94g, T94h or T94i needs an ask answered. Only D-T79-8 and D-T79-6 touch approvals, and ruling 0 splits them.

**Lines ruling 0 changes.**
- Contract: L22, L24, L31, L75–76, L84–91, L96, L139, L145, L149, L165, L204–226, L238, L241, L245, L250, L263–267, L273, L276, L294–298, L306–308, L343–347, L370, L398, L434 and L465–483.
- ledger-lines:
  - L5, L18, L26 and L29;
  - L36: "to T94k at row 95k" becomes "to T94j", and "six rows" becomes "eight rows";
  - L54–56, L61, L67, L76, L81, L87, L93, L99, L109, L112, L119, L122–126 and L131–137;
  - L163, which takes the split;
  - L168: T94j's ask is now its own;
  - L169–174, which fold into T94j's note.

**Records.**
- Validator: I ran it on `git archive 99fd78f` with stub rows 95d and 95e and the insert filled in. It reported 0 violations and 53 warnings: the 51 baseline `reqindex` lines, T94f's own `reqindex` line, and `nextTicket 'T94f'` vs `'T94c'`. The T94f `reqindex` line matches the accepted-warning line exactly and is expected. The `nextTicket` warning is expected because T94c has not landed. The stubs caused none.
- The PHASE LOG line is 1,707 bytes filled as drafted, and about 1,804 with ruling 0's changes, under the 2 KiB limit. The chain row's place, the CURRENT STATE edit and the seventeen-row count are correct.

**Only the operator can decide:** if REQ-RUN-400 ("only from the ledger", spec:1620) is read strictly, finding 1's re-read policy inputs are not allowed. The bound record would then need a body revision that carries the grant set. That is a `contracts` move, so it needs the operator's answer, as addenda 18 and 19 did.

**Writes:** the only thing I wrote was the scratch copy for the validator, created with `mktemp -d` inside the scratchpad, as the START's exception allows. I deleted it afterwards.