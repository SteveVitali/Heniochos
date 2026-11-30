REVIEW REVISE. 4 blocking, 8 advisory, 3 collisions with T94c. Every input hash matched. I read ruling 0 as applied, and point 6 (`<taken>` filled at commit) needs no change beyond finding 6. Draft lines are `L` in 095d; `LL§` is ledger-lines. File:line evidence is at e8b5a63.
1. **Blocking: deliverable 4 sends the stop signal to the wrong `dispatch`, so AC4's "equal" has no mechanism.** D-T65-5 (DEFERRALS.md:326) passes `execute`'s stop to the effect gate's `dispatch` (effects/src/gate.ts:710). L140 passes it into `tools`' `dispatch` and so into the command (tools/src/dispatch.ts:231, :252). There the cooperative stop and the kernel's kill share one signal (kernel/src/wiring.ts:236–240), so the adapter cannot tell `cooperative` from `hard` (kernel.ts:1771–1777), and ruling 0 point 2 bars a second `kernel` member.
   - L140 becomes: "**The stop signal** (D-T65-5's clause). `execute`'s `options.signal` is passed to the effect gate's `dispatch` (`permit.effects.dispatch(ticket, preparation, { signal })`), so a stop before the marker commits none. It is not passed into the command, as T90b withholds it (`coding-run.mjs:382`): a call the kernel's kill ended settles `hard`, unacknowledged, and one that ended in the grace `cooperative`. The ADR states how the adapter tells them apart, and marks the settle-against-grace race for REC.2."
   - L144–145: the second case becomes "one that ends in the grace settles `cooperative`, and a stop before the marker commits none"; its mutant "withholds the signal from the gate's `dispatch`".
   - Stop-rule case after L214: "the adapter cannot settle with the stop the kernel applied, in every order, without a `kernel` change".
2. **Blocking: ruling 0 point 3 (D-T89a-4 moves to T94f) is not applied.**
   - Delete L23, L81, L219, L230, and the D-T89a-4 clauses in L293, L309, L356, L368 and L371. Drop REQ-KRN-628 from L50 and L364. Move D-T89a-4 to the boundary rows in L85.
   - L181–186 becomes "7. **Moved to T94f** by the coordinator's ruling 0 for T94d, point 3 (`_coordinator/2026-11-29-T94d-ruling-0.txt`, SHA256 95089638…), with AC7". L277: "AC7 — moved to T94f (ruling 0, point 3)". L189: "that deliverable 6 extends". L243: "and D-T89a-4's T94 half (ruling 0, point 3)".
   - LL§1: drop the last clause. LL§2: `<D-T89a-4 clause>` takes its first form. LL§3: "D-T89a-4 to T94f (ruling 0)". LL§6: unconditional, with ruling 0's path and SHA256. LL§8: T94f's note becomes firm.
   - LL§5.2 (T100): drop "and strong verification's binding (D-T89a-4)" and the whole "Deliverable 2's benchmark fixture …" sentence. T94f's insert notes T100.
3. **Blocking: points 1, 2, 4 and 5 are still written as conditional.**
   - Delete "if the coordinator rules it" (L27) and "if the move is ruled" (L85).
   - L205 becomes "in `kernel`, only the request-body capture member (ruling 0, point 2); no other `kernel` change".
   - L20 and L138 become "moved from T94f by ruling 0, point 4". L124: "(ruling 0, point 1)".
   - L151 becomes "By the coordinator's ruling 0 for T94d, point 2, narrowly:". L156 becomes "No other `kernel` change is allowed." L217 becomes "the capture member is not red first, or the request body needs another `kernel` change".
   - L225 and L292: drop the routed-on alternative. L365–370 become "Ruled by ruling 0 (path, SHA256)". Cite ruling 0 in L40 and L237.
   - LL§2: fill `<stop ruling>` and `<request-body ruling>` from ruling 0. LL§6: the stop-signal sentence becomes unconditional. LL§8: delete "if the coordinator rules the move".
4. **Blocking: LL§2's `<spill verdict>` cannot be filled.** The line is committed at the insert, before any gate has run. Replace it with: "the additive form is tried first, a patch of 0.35, with `effects` as the gate sizes it; if only a breaking form holds the worker stops for the operator (ruling 0, point 1; fallback T94g, before T101)". Add: "it changes only `contracts`' settled revision, `effects`' settle and one `kernel` member".
5. **Advisory: the spill revision.** The additive form does hold, and the stop at L126 is stated.
   - Evidence: an added schema, payload version or export each sizes minor (tooling/api/semver.mjs:188–191, :234–236, :266–269). `effects` sizes alone (effects/src/drafts.ts:26–43), and only `sdk` depends on it.
   - But L125 omits the registration order, and cites T94a's revision 2, which never landed (ADR-297 decision 11).
   - L125 becomes "in T66's form (`sources/bodies.ts:544–556`), registered after every other source in `schemaSources` (`schemas.ts:204–264`), T94c's included (ADR-184:19; ADR-210:28); every `contracts` peer range stays `^0.35.0`".
   - LL§8, T94e's note: "its revision 2 registers after T94d's".
6. **Advisory: the size.** The kept 1,445 is credible but tight: T94a ran 45% over. L398's "either passes about 1,700" is wrong. T94c's first cut gives about 1,705, its second about 1,555, and both about 1,815, so with both the spill cut is also needed (about 1,625).
   - Rewrite L395–398 to say so.
   - Drop deliverable 8's T94b bullet and AC8's T94b clause: the coordinator says T94b's plan check took none of its cuts.
   - L226 adds: "or, under the third cut, a dated note naming T94e's cells".
7. **Advisory: `identify`.** It is also called when a call is refused before `start`, when no request record exists (model/src/client.ts:478–479, :470, :400). The draft's own `content_missing` test takes that path.
   - L149 adds: "For a call refused before `start`, the ADR states what `identify` names, or the stop rule fires. The ADR states how the composition learns the committed refs (e.g. `RunWriter.head`, contracts/src/run/seams.ts:59–60, and the guard factory's sink) without an `sdk` ledger wrapper, which T94c's ADR rejects as mechanism."
   - L159 adds "its charge,".
   - Point 5's records: L225 adds "its note records that the T64-routed records never landed and T94d took `identify` whole". L306 adds that reading to the ADR.
8. **Advisory: the kernel member is the narrowest form.** Only `digest+artifact` sets `start.request.ref` (client.ts:561–577), and model's tests fake it (model/test/support.ts:114). It is red first at L163. L152 adds: "an object in `KernelDeps`, never `config`, which the bound plan supplies (ADR-193:15), so no plan digest moves".
9. **Advisory: two cells have no composed input.** The composition carries no sandbox settings layer (sandbox/src/sandbox.ts:303; authority/src/admit.ts:111–122), and the row's composed half is the policy layer (T64a contract :82).
   - Drop L171's `resolveSettings` half. Its scope is `repository`, not workspace, and T46's suite covers it.
   - L172 adds: "the ADR names where the permissive setting enters the run, or the stop rule fires". AC6 follows.
10. **Advisory: the `tools` filler's config.** L114 adds "the output knob, and `submit` from `validation.finalOutput` when declared (tools/src/coding.ts:66–69; output.ts:31–32); the fence is a fresh run's first holder generation".
11. **Advisory: citations.** L39 pins the operator-decisions file at `0672cee0…`. The file is append-only and has changed since, so cite addendum 19 instead of a hash. L165 ":158" becomes ":157".
12. **Advisory: the records.** The chain row and CURRENT STATE edit are correct, and the accepted-warning line matches the validator's output exactly.
    - PHASE LOG (LL§3): "Deferrals: none at insert" becomes "D-T94-1 takes the coordinator's note at insert". Add D-T65-5's stop signal to it.
    - LL§6 also names D-T65-5's output-check clause, which T94c's § 6 omits.
    - The PHASE LOG measured 1,625 bytes filled, about 1,735 with these additions, under 2,048.
    - Rows, met here and still open:
      - Met here: D-T68-5, D-T90b-5 and D-T44-8 whole; D-T64a-1's rest; D-T69-5's first-run clauses.
      - Stays open: D-T69-6, owner REC.2 and T105; D-T90a-2's `ResumeBinding.probes`, T94f; D-T65-5's input port, approvals and timer, T94f.
      - AC4 adds "the model's view agrees with the ledger".

**Collisions with T94c's draft:**
- T94c's stand-in list (095c L137–147) has no stand-in for the `tools` and `instructions` fillers. Its assembly needs one (sdk/src/defaults/assembly.ts:76–80; tools/src/coding.ts:279), and T94d L113 assumes it.
- T94c's L246 and L104 give D-T89a-4 to T94d. It is now T94f's.
- T94c's LL§8 note on T94b's AC6 is moot.

**Operator-only points:** none.

**Validator:** I ran it on a copy of e8b5a63 with stub 95c and the insert applied: 0 violations and 53 warnings, the baseline's 50 plus 3, each expected.
- T94d's `reqindex` warning, which the accepted-warning line covers.
- T94c's `reqindex` warning, from the stub.
- "nextTicket 'T94d' is not the lowest chain row that has not landed ('T94b')". This comes from T94b and T94c being unlanded.

**Writes:** only that one `mktemp -d` directory inside the scratchpad, holding the copy, TMPDIR and the JSON. I deleted it afterwards.