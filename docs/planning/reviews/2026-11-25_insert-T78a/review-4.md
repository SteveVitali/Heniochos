REVIEW REVISE

Validator: I built a `mktemp -d` copy from `git archive 4c97c94` (docs/build, docs/tickets, docs/adr and the spec), with TMPDIR and `--json` inside it, and applied the whole insert with stand-in stamps.
- Tree mode: baseline 0 violations and 17 warnings; with the insert 0 violations and 21 warnings. The only new lines are the four reqindex lines, byte-identical to ledger-lines §6 and in order. There is no nextTicket warning.
- History mode (`--staged`, on a scratch git repo inside the copy, hooks off): 0 violations, 0 warnings, 360 protected lines judged. So the §5a note passes the append-only rule.
- The PHASE LOG line is 1,580 bytes as drafted and 1,591 stamped. The copy is deleted.

Checked clean at 4c97c94:
- **T78's seam:** ADR-260 decision 2, kernel.ts:333–359 and :2325–2517, kernel resume.ts:63–70, resume-support.ts:28–124.
- **Engine:** engine.ts:67–74, :229–282 and :388–398; registry.ts:191–206 (both methods are already declared with `engine/not_found` and `engine/conflict`); sources/engine.ts:95–116 and :190–197.
- **Bodies:** bodies.ts:130–143, run.ts:555–616 and kind-fields.json (ruling 0 c holds).
- **Resumer:** effects resume.ts:624–683 and :899–917.
- **Store:** sqlite.ts:102–184, :686 and :743–776. The hook can hold the group open across the kill, and the settings are readable. The kill is host-safe.
- **Graph tooling:** graph.mjs, isolation.mjs, adoption-graph.test.mjs:126–148 and whole-tree.mjs. The graph file has no `plane` column; its `layer` column's Harness rows are as drafted.
- **Spec:** the four rows, spec:2959–2970, and CSV lines 19 and 26.
- **T78's records:** pr/T78.md:6–59, runs/T78.md:96, :129–149 and :233–235, BUILD_INDEX row 79, D-T78-1 to -4.
- **Later references:** T79:5, :29 and :41. No other contract, DEFERRALS row or marker names T78 for a moved item.
- **Unchanged and sound:** the split (nothing orphaned or claimed twice), the layers, the universal AC with the style clause, the budget (credible), the chain row, the notes, and CURRENT STATE (next T78a, chainTip t78).
- **Earlier reviews:** all 12, 9 and 5 findings are applied. The size restatement (about 600 to 740 with the margin) sits under the about 840 proceed line.

1. [blocking] The answer point's example fails on T41's real resumer. Its gate records `sandbox.fence.applied` on the run after the takeover and before the guard can park (effects gate.ts:1613–1617; sandbox macos/fence.ts:13–15, :33, :243). On T94's composed run, "the first record committed after the takeover's group" can be that fence record, so a resume that parks would get a receipt naming the takeover. The stand-in has no fence, so AC1's park case cannot catch this.
   - Draft :119: replace "for example the first record committed after the takeover's group or the exit, whichever comes first, so the receipt never depends on when the handler reads." with "so the receipt never depends on when the handler reads, and it holds on T41's real procedure, whose gate records `sandbox.fence.applied` on the run between the takeover and the guard's park (`effects/src/gate.ts:1613–1617`; `sandbox/src/macos/fence.ts:13–15`): for example the exit or the first record committed after the takeover's group other than the fence's, whichever comes first. The ADR marks it for re-confirmation on T94's composed run."
2. [blocking] The head test misclassifies `held`. A `held` refusal appends nothing, but it arrives while the live holder's appends move the head past `expectedHead` (effects resume.ts:590–592; T78's test "a second resumer is refused held while the first drives").
   - Draft :114: replace "the handler tells it apart by the run's head having moved past `expectedHead`, and the ADR states its class." with "the handler tells the two apart by the refusal's code, and by the run's head having moved past `expectedHead` only for a code that arises on both sides (`run_unknown` and a divergence: `kernel.ts:2346–2349`, :2407, :2414), since a `held` refusal comes while another holder's appends move the head. A resumer error after its takeover (`kernel.ts:2361–2363`; `effects/src/resume.ts:694–705`) is on the takeover's side. The ADR states each class."
   - AC1: add "A resume refused `held` while the holder appends is `refused-before-mutation` with the code `held`, and appends nothing."
3. [advisory] AC7's mapping gives no class for a `suspended` exit (kernel.ts:2340 and :2359 around the resumer, :2411 after the takeover). The coordinator's "an exit that appended nothing" reaches these.
   - Add to AC7's mapping: "a `suspended` exit (`kernel.ts:2340`, :2359, :2411), in the class the ADR states;".
4. [advisory] The answer point is implementable, but only by polling. The handle's `events(after)` is a finite read of committed events (kernel.ts:2470–2471; contracts run/seams.ts:67–75).
   - Add to Notes' hints: "The handle's `events(after)` reads only what is committed (`contracts/src/run/seams.ts:67–75`), so the handler polls it while it races the handle's `exit`."
5. [advisory] In ledger-lines §5a, runs/T78.md:233 lists the moved items and :234 the stamped ids.
   - Replace "those on lines 233–234" with "those on line 234".

Operator-only: none.

Writes: only the `mktemp -d` scratch copy, with a scratch git repo inside it for history mode, deleted afterwards. I wrote nothing else.