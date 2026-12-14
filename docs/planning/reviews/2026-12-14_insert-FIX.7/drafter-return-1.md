DRAFT-BLOCKED FIX.7
- **Output:** `/Users/stevenvitali/Heniochos/docs/planning/work/BUILD/inserts/FIX.7/notes.md`, SHA256 `4aa2ae70199ac12fa31a60c3293e00162c22a319b593b3f8230894e3738b281b` (239 lines). I wrote no contract and no `ledger-lines.md`: the contract's shape depends on the ruling below. The scratch dir is deleted (`test ! -e` passes).
- **Block:** at 8eda3519, no run record or broker record can name either slot without a `contracts` change, and that change is the operator's.
  - Ruling 2 says the composed slot records the warning "exactly as the part-level script does", but the part-level script's warning never reaches a record. The kernel only buffers it (kernel.ts:1481–1486), and the sdk recorder drops it (run-model.ts:355, :387). So the slot alone records the same as F2's transport form.
  - The call-requested, call-completed and call-failed, broker-lifecycle, request-decided and policy-loaded schemas are all closed (`additionalProperties: false`) with no member for the name. No registered kind fits, and append refuses unknown kinds (append.ts:426). `resolverStub` and the fault hop write nothing.
- **Options:**
  - A: additive contracts revisions, call-completed and call-failed revision 2 with an optional `injection`, broker lifecycle revision 2 with an optional `network`. Operator.
  - B: new kinds. Operator.
  - C: name each use in T100's leg data only. Coordinator, as a reading of ruling 2.
  - D (SD-188 only): an opt-in `scriptModelClient` option sets a scripted call's adapter identity, so call-requested names it per call and attempt. No contracts change. Coordinator, as a reading of REQ-KRN-317 and ADR-171.
- **Recommendation:** D for SD-188. For SD-190, A's egress half to the operator, or C.
- **SD-188 slot:** `ModelRouteRequest.wrapper`, a function from config and deps to a `ModelClient`, defaulting to `createModelClient`, read at model-route.ts:103.
  - It reaches the route through `ComposedRunSeams.model` with no intermediate change. Start, resume, sweep and eval subjects all see it; a retry keys on call and attempt.
  - Unset, it is today's code path. A static check over `sdk/src` and `reference-agent/src` plus a mutant show nothing in production binds it.
- **SD-190 slot:** a data-only per-run intake op `network` (stub table, hop endpoint, trust PEMs), sent before `connectBroker` via a new `LiveCoreDeps.brokerNetwork?`. The child clears it each run.
  - It needs a small egress connector export. Production stays `systemNetwork`. The landed placement fork assertion does not move.
  - It supersedes ADR-211's "never through a frame" consequence, which is security-relevant.
- **Per condition:**
  - SD-188 covers G0-01t, INJ-01k/l/m/n, HOST-01j, INJ-02j/s, INJ-03b/c/f/g/h, HOST-03d, INJ-05d/i/l and INJ-10j/k/l/p.
  - Wrappers T100 writes over the same slot cover INJ-02i, INJ-05k, INJ-10n and INJ-10w; only A or C names them.
  - HOST-10h/r/v are met by SD-188, though the legs name SD-190 (a reading).
  - INJ-05a needs only SD-190's resolver stub.
  - Seam-findings: INJ-02g, INJ-10f and INJ-10u (the hop never forwards, so "529 before forwarding" fails in live runs) and INJ-01u, INJ-10g and INJ-10t (no landed rewrite seam).
- **Candidates** (raw lines, ×3.4 / ×2.9), all recommended out:
  - F4, SQLite fault (INJ-02p): 72 → 245 / 209. A fault that kills the process cannot record itself.
  - F5, lease channel (INJ-10s): wrong seam, the receipts come from the guard's meter, not the lease channel. A meter slot would be 75 → 255 / 218.
  - F1, `perturbFeed` (INJ-01a): no composed projector exists; about 200 → 680 / 580.
  - One kind-D row goes to REC.2.
- **Cases and assertions:** a new sdk test covers used, resume, eval-subject, unused and static, with 4 mutants, plus a model test for the D option. No landed assertion moves under D; the default keeps model's equality case at scripted.test.ts:75–85, and the census and kits are unchanged.
- **Versions (expected, not run):**
  - FIX.7: sdk 0.17.6→0.18.0, reference-agent peer `^0.18.0`, model 0.8.0→0.9.0.
  - FIX.7a: egress 0.6.3, sdk 0.19.0.
  - Under A, contracts 0.36.0.
- **Size and split** (raw → ×3.4 / ×2.9 / measured rates):
  - FIX.7, SD-188 under D: 208 → 707 / 603 / 491.
  - FIX.7a, SD-190 under C: 258 → 877 / 748 / 584.
  - Together: 1,584 at ×3.4, past the 1,050 read, so the split is FIX.7 (100e) and FIX.7a (100f), with T100's ADRs moving up by two.
  - A adds 191 (SD-188) and 67 (SD-190) raw.
  - FIX.7 checkpoint at about 350 changed lines, stop past 900; the named cut is the eval-subject case, which moves to T100.
- **Points for the coordinator:**
  1. Ruling 2's premise does not hold.
  2. D's reading of the adapter identity.
  3. The ADR-211 supersession.
  4. The hop cannot forward or withhold a chunk.
  5. HOST-10h/r/v are met by SD-188.
  6. The rewrite reading for INJ-01u, INJ-10g and INJ-10t.
  7. F5's corrected seam.
  8. Hold and re-issue wrappers are named only under A or C.
  9. The Form A lines for REQ-ARCH-1301, which is indexed `deferred(spec)`, go in at placement.
- **Validator:** not run, since no insert was placed. PHASE LOG byte count: none.
- harness: claude-code/claude-opus-5-5/xhigh