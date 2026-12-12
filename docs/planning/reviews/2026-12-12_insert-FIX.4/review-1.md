REVIEW REVISE

**Findings**

1. **BLOCKING: D-FIX.4-2 and Out of scope misread the eval-path effect and the seam.**
   - The evaluation's principal "reads them, `present: true` included" cannot happen at C0. The C0 identity authenticates only the owner's sessions (`authority/src/identity.ts:3–12`).
   - The real C0 effect is a denial. Every subject starts under the owner's session (`eval-path.ts:398–406`). After a scoring header commits (`eval-path.ts:381–389`, `scoring.ts:215–222`, ce:492), the owner is refused `forbidden` on the subject's items for read (kc:163) and export (kc:209), and on the export reservation (eg:139–147). Erase and policy are refused before ownership at C0 (eg:21–23).
   - The kernel seam is per item (`owner(ref)`, kc:96), and `sdk` binds it per scope (ce:887). So a per-item answer needs an `sdk` digest index, not a `kernel` change.
   - Out of scope's "every landed sdk and census case" holding one principal per scope is false for `eval-path.test.ts:137`.
   - Draft lines: C:176, C:415, L:81, N:100, N:40–41.
2. **BLOCKING: DEFERRALS id order.** D-FIX.4-2 would open at the insert and D-FIX.4-1 at the close. None of the 597 lines at 6daf681b has an id out of order, so this would be the first, and the file is append-only. Swap the ids in all three files with the command after the block.
3. **Advisory: the call's principal in `ending`.** Read it as `call.principal?.subject?.principal`. The three stub cases call the wrapped handler with `{}` (edt:506, :603, :880), and the draft says only those three stubs change.
4. **Advisory: T94l.1 anchor.** ":195" should be ":193" (C:67, C:337).
5. **Advisory: the no-indexed-run case.** Keep rd:294–295's landed answer with no path. The draft's C:160 moves it to `["selection"]`, while N § 2.3 already says "as rd:294–295 answers today".
6. **Advisory: no engine case fails M6 today.** Add a cross-principal leg to AC4 (X of principal-2, then `parkedBeside`, then principal-1 exports X's item). At 6daf681b it answers `disclosure_budget_exhausted`; with an open account on the later run it would deliver. The landed code therefore has a cross-principal export, and deliverable 2 closes it. About 15 raw lines.
7. **Advisory: AC3 should assert digest disjointness,** not only name it in the PR. Otherwise AC4's span leg could find a covering run.
8. **Advisory: design point 1's evidence.** Cite ledger.ts:1057–1065: a blob commits only with records that reference it. `ownContent` (:424–445, applied :1066–1090) shows only the converse.
9. **Advisory: wording.**
   - The insert note's "a third way runs share a scope" should read: the scoring run shares by conversation.
   - "Its close flips this row" should read "…where met".
   - N § 1.4's `keep` row: ce:613 retires directly, not through `unheld`. Harmless.
   - Add the creation-order anchors for `streams()` (sqlite.ts:453 `ORDER BY id`; memory.ts:128).
10. **Advisory, no replacement: AC7's reference-agent list.** It could add `entry`, `onboarding` and `operations`, which call content/export, though none of them plaintext.

```
C: «and a scoring run, which opens no account. In that case» ⇒ «and a scoring run, which opens no account, where its principal is the exporter's (where it is not, the kernel's owner check refuses `forbidden` first: D-FIX.4-2). In that case»
C: «:195, :197, :204, :300» ⇒ «:193, :197, :204, :300»
C: «(:195, :197, AC6 :204 and :300» ⇒ «(:193, :197, AC6 :204 and :300»
C: «The worker confirms that `reader.streams()` answers run streams in creation order.» ⇒ «The worker confirms that `reader.streams()` answers run streams in creation order (`packages/ledger/src/sqlite.ts:453`, `ORDER BY id`; `packages/ledger/src/memory.ts:128`, a map's insertion order).»
C: «references, or a scope with no indexed run: `forbidden`, "an export needs current read authority over every item", at `["selection"]` (`content.ts:209–212`'s reason; `run-disclosure.ts:295`'s answer);» ⇒ «references: `forbidden`, "an export needs current read authority over every item", at `["selection"]` (`content.ts:209–212`'s code, reason and path). A scope with no indexed run keeps `run-disclosure.ts:294–295`'s landed answer, the same code and reason with no path;»
C: «(`call.principal.subject.principal`, as `content.ts:162–163` reads it) beside the call's slot, and `take` passes it to the resolver. A call with no principal is refused.» ⇒ «(`call.principal?.subject?.principal`, as `content.ts:162–163` reads it, read optionally since the three stub cases call the wrapped handler with an empty call, `engine-disclosure.test.ts:506`, :603, :880) beside the call's slot, and `take` passes it to the resolver. A call with no principal is refused by the resolver, never by `ending` or `take`.»
C: «The PR names each item's digest and the runs whose records reference it.» ⇒ «The case asserts, and the PR names, each item's digest and the runs whose records reference it: A's own item in A's records only and B's own in B's only, so AC4's span leg has no covering run.»
C: «the ledger refuses a run's append whose keyed refs into its own scope its store does not hold (`ledger.ts:424–445`)» ⇒ «the ledger commits a blob only with a group whose records reference its digest (`ledger.ts:1057–1065`), and refuses a run's append whose keyed refs into its own scope its store does not hold (`ownContent`, :424–445, applied at :1066–1090)»
C: «every engine start and every landed `sdk` and census case. On the composed eval path a scoring run of the evaluation's principal shares its subject's scope. After its header commits, the subject's principal is refused its own items, and the evaluation's principal reads them (notes.md § 1.3, case 4). The right answer per item is the capturing run's principal. The kernel's owner seam answers synchronously per scope, so that needs a `kernel` change or a digest index.» ⇒ «every engine start, and every landed `sdk` and census case but the composed eval's (`eval-path.test.ts:137`, `principal-eval` beside the owner's `principal-1`). On the composed eval path a scoring run of the evaluation's principal (`eval-path.ts:381–389`) shares its subject's scope (`evals/src/scoring.ts:215–222`), and its header moves `owners` (`composed-engine.ts:492`). Where that principal is not the owner's, whose session starts every subject (`eval-path.ts:398–406`), the owner is then refused `forbidden` on its subject run's items for `content/read` and `content/export`, and on the export reservation (`engine-governance.ts:139–147`); erase and policy changes are refused at C0 before ownership (`engine-governance.ts:21–23`). No other principal reads those items at C0: C0's identity authenticates only the owner's sessions (`authority/src/identity.ts:3–12`), so the cross-principal read needs a second authenticated principal, a test's wrapped identity or C1 (notes.md § 1.3, case 4). The kernel's owner seam is synchronous and per item (`owner(ref)`, `kernel/src/content.ts:96`), and `sdk` binds it per scope (`composed-engine.ts:887`), so a per-item answer for a read or an export needs an `sdk` digest index, not a `kernel` change; the export reservation, the erase and a policy change are checked per scope (`engine-governance.ts:116–148`), so whose a two-principal scope is stays a ruling.»
C: «After its header commits, the subject's principal is refused its own items, for `content/read`, `content/export` and governance's `authorize`, and the evaluation's principal reads them.» ⇒ «Where that principal is not the owner's, once its header commits the owner is refused `forbidden` on its subject run's items for `content/read` and `content/export`, and on the export reservation; at C0 no other principal reads them, since only the owner's sessions authenticate.»
C: «a later insert, likely with a `kernel` change, or T101's configuration and order.» ⇒ «a later insert (an `sdk` digest index for reads and exports, with a ruling on whose a two-principal scope is for the per-scope checks), or T101's configuration (the evaluation's principal the owner's) and order.»
L: «finds a third way runs share a scope: the composed eval opens each scoring run, which opens no account, in its subject's conversation.» ⇒ «finds a landed path that puts two runs in one conversation outside the tests: the composed eval opens each scoring run, which opens no account, in its subject's conversation, under the evaluation's principal (D-FIX.4-2).»
L: «Its close flips this row.» ⇒ «Its close flips this row where met.»
L: «Where the two principals differ, once a scoring run's header commits the subject's principal is refused `forbidden` on its own run's items, for a read and an export, and on its scope's export reservation, erase and policy change, and the evaluation's principal reads those items, `present: true` included» ⇒ «Where the two principals differ, once a scoring run's header commits, the subject's principal (the owner's, whose auth session starts every subject, `packages/sdk/src/defaults/eval-path.ts`) is refused `forbidden` on its own run's items for a read and an export, and on its scope's export reservation; at C0 an erase and a policy change are refused before ownership, and no other principal reads those items, since C0's identity authenticates only the owner's sessions (`packages/authority/src/identity.ts`), so the cross-principal read follows only where a second principal authenticates»
L: «the right answer per item is the capturing run's principal, which the kernel's synchronous per-scope owner seam cannot give without a `kernel` change, and» ⇒ «for a read or an export the right answer per item is the capturing run's principal, which `sdk`'s per-scope binding of the kernel's synchronous per-item owner seam cannot give without a digest index; the export reservation, the erase and a policy change are checked per scope, so whose a two-principal scope is needs a ruling; and»
N: «the kernel's owner seam is synchronous and per scope (`owner(ref)`, `ce:887`; `kc:163`, :209), so resolving it per item needs a `kernel` change or a digest index (form (b))» ⇒ «the kernel's owner seam is synchronous and per item (`owner(ref)`, `kc:96`), bound per scope by `sdk` (`ce:887`), so resolving it per item needs an `sdk` digest index (form (b)), not a `kernel` change, while governance's checks are per scope by their request (`eg:116–148`)»
N: «and Pe reads them, `present: true` included (`engine-access.test.ts:275` reads `data`)» ⇒ «and Pe reads them only where a second principal authenticates: C0's identity authenticates only the owner's sessions (`authority/src/identity.ts:3–12`)»
N: «Pe passes, then R1 resolves V (no account): `disclosure_budget_exhausted`» ⇒ «where Pe authenticates (not at C0), it passes, then R1 resolves V (no account): `disclosure_budget_exhausted`»
N: «| `keep`'s exit retire | `ce:608–616` | the exiting run's scope's port, unless another driven run holds it | right by construction |» ⇒ «| `keep`'s exit retire | `ce:608–616` | the exiting run's scope's port, retired directly (`ce:613`), not through `unheld` | right in effect: one run is live at a time, and a later read opens the port again |»
C: «with the reason "an export needs current read authority over every item".» ⇒ «with the reason "an export needs current read authority over every item".\n  - **Another principal's item,** in a world of its own: run X of `principal-2` (`startComposedRun` over the engine's store with `spec.principal` set, `engine-access.test.ts:350–360`'s form), then a header-only `principal-1` run in X's conversation (`parkedBeside`), so the kernel's owner check passes. `principal-1`'s plaintext export of X's tool result is refused `forbidden`, with nothing recorded and X's account unchanged. At 4aed7068 it is charged to the header-only run (`disclosure_budget_exhausted`).»
C: «**M6, the principal check removed:** AC5's other-principal row.» ⇒ «**M6, the principal check removed:** AC5's other-principal row and AC4's other-principal leg;\n    - **M6b, the engine's resolver given the capturing run's principal for the caller's:** AC4's other-principal leg.»
C: «Neither leg records anything» ⇒ «No leg records anything»
```

**After the block, for finding 2** (only if the row opens at the insert), run in `docs/planning/work/BUILD/inserts/FIX.4/`: `sed -i '' -e 's/D-FIX\.4-1/D-FIX.4-@/g' -e 's/D-FIX\.4-2/D-FIX.4-1/g' -e 's/D-FIX\.4-@/D-FIX.4-2/g' 099a_FIX.4__disclosure-owner-index.md ledger-lines.md notes.md`

I applied all 22 replacements to copies: each old string matched exactly once, in order. The swap gives the `owners` row (ledger-lines:81) D-FIX.4-1 and the REC.2 row (:105) D-FIX.4-2.

**The four points**

1. **The eval path's `owners` reads: real.** They follow from landed code (eval-path.ts:381–389, :398–406; scoring.ts:215–222; eval-scorer.ts:293; ce:492, :505–509).
   - At C0 the effect is a denial only, and only where `config.principal` differs from the owner's.
   - FIX.4 could fix reads and exports with an `sdk` digest index, at extra state and budget. Leaving it out is reasonable.
   - I agree with a separate kind-F row whose latest point is T101, with the text corrected as in finding 1.
2. **The principal check: a landed invariant made explicit.** `owners` and `owning` come from one header (ce:492–497), and kc:209 and eg:143 pass only for the `owners` principal.
   - It is right: the reservation carries `s.owning.principal` (rd:193–194), and the account sits on the principal's partition (run-budget.ts:164–173).
   - It also closes a landed cross-principal export in a two-principal scope (finding 6).
3. **The two refusals: both registered and landed** for content/export, and neither is a fallback.
   - `forbidden` with kc:210's reason; `bounds_exceeded` at `["selection"]` (rd:286–288).
   - Nothing is reserved, because `take` runs first in `decide` (engine-content.ts:176–181).
4. **The resolution's cost: bounded.** Each export reads at most every run in the scope and each run's records: one subject plus at most 64 scoring attempts (scoring.ts:164), and no landed child or fork. It stops at the first covering run.
   - No watched or real-tree case reads it under load. T97c.1's census exports once, with A as k's only run (:269–289). headless-gate exports after one run. The composition census, krn-221 and containment make no plaintext export.
   - The cost is unmeasured; reading (3) of D-FIX.4-1 (D-FIX.4-2 after the swap) covers it.

**Records, size and validator**

- **Anchors:** every cited file:line holds at 6daf681b except T94l.1's (finding 4).
- **Records:** the chain row, the Plan extensions line, the 99a Sequence line, CURRENT STATE, ADR-386 (the next free number) and the REQ-DX-110/T94 index line are all right.
- **PHASE LOG line:** 1,456 bytes filled.
- **Size:** credible (268 raw, about 911). The ~305 stop catches a source rate above about 3.9×.
- **Host safety:** sound.
- **2fb3e4ef reading:** not checked, because my read rule excludes that commit. It is consistent with T97c.1.md:77.
- **Validator:** run once, with `<date>` 2026-12-12T07:59:16Z. Exit 0, no violations, 133 warnings:
  - the 131 accepted lines, all present;
  - the reqindex line for the insert;
  - `nextTicket 'FIX.4' is not the lowest chain row that has not landed ('T98a'…)`.
  - No other line.

**Operator points**

- May a scoring run under the evaluation's principal ("never the subject's", runner.ts:80) share its subject's erasure scope? This decides D-FIX.4-2's route. Setting T101's `config.principal` to the owner's goes against runner.ts:80, so that choice is the coordinator's or the operator's.

**Writes:** nothing outside my own directory, which I have deleted.