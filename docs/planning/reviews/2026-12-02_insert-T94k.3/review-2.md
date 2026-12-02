REVIEW REVISE: T94k.3 review round 2 (final). I re-hashed every input before reading it, and all matched (the START, 15 listed work files, the accepted-warnings list, and 5 committed records). I read a94a4c9 only, one file at a time.

**Findings** (B = blocking, A = advisory):
1. B: **Ruling 2, point 1 is not in the text** (settled point 2). Draft :132 ends "every other member refuses `egress_unavailable`". It drops "wherever its type allows" and the no-op stand-in for a member with no result type (`state`, `flush`, `close`, `endpoint`, `enforcement`, `pid`; `client.ts:238–282`). Notes "Ruled" (:312) also leaves out point 1: where the forwarders live, with no exported signature changed, and the size. R1, R2.
2. B: **A forwarder's binding can count as a call, and can bind twice.**
   - `intercept` counts every method call on a guarded filler or an instrumented seam (`intercept.ts:31–37`; `assemble.ts:229`; `census.ts:189–201`).
   - So a bind made through compose's assembly or a given seam counts as that row's or seam's call. The base run's counts are the only evidence that the five seams are bound (draft :109), and the `coding-tools` and `tests-pass` rows have no other evidence either.
   - compose takes the fillers from `subject.components` (`census.ts:251`), not from the fixture. A forwarder shared across a cell's runs therefore binds 13 times.
   - Fix: R3, R4.
3. A: **The custody port's stand-in is not explicit** (hunt 5). `scopeKeys` must give raw MAC bytes (`run-broker.ts:279–290`), which the test keystore's non-extractable keys cannot (`ledger/src/test-keystore.ts:6, :46–50`). R5.
4. A: **The reading point is stale in two places.** Goal :26 and the Plan extensions line both say "re-cited at 3470521". R6, L:R7.
5. A: **Load's run ledgers stop at T94k.1.** Yet Size uses T94k.2's 1,718 against 1,475, and T94k.2's gate timed the composition census file at 3.1/2.2 s (`runs/T94k.2.md:114`). R8, R9.
6. A: **The late member's type is inconsistent.** :40 calls it a `KernelDeps` member; ADR-320 decision 1, draft :116 and `wiring.ts:156–166` make it a `KernelAdmission` member. R10.

**Hunt answers** (everything else is clean):
- **Reading point:** every file:line is right at a94a4c9, return 3's re-cites included. `compose`, `tooling/` and `kernel/test/census.ts` are unchanged since dc38632, and every other cited file since 3470521. ADR-322's forms are named as it gives them.
- **Reach:** 4 cells (7, 6, 6 and 6 slots), 5 seams, 49 runs and 45 mutants. `sink` rejects and `spawn` is unbound. The late member is bound at `composed-run.ts:646–647`, connects nothing (:1133–1135), and admits only on steps, model calls and input tokens (:1216–1218).
- **The two counted `current()` calls** are the admission and each request (`run-context.ts:315, :411`, both via :278). With finding 2's rule, a count above zero is enough. The bypass mutant at :887 bypasses both reads, and `instructions.bind` (:1486) never passes the guard, so the row still reads `unexercised`.
- **Entries and kinds:** the nine new entries are confirmed, import and call site each, and no entry `sdk` reaches is left unregistered. No shipped cell holds a skill, `tools-mcp`, trust, content-release or governance kind.
- **Forwarders:** the permit carries the given seams (`kernel.ts:1909–1918`) and the plane refuses without them (`run-tools.ts:716`), so the base counts are real. The seam mutants fail by compose's form (`census.ts:238–242, :294`). The version step (0.12.1 or 0.13.0) is stated.
- **The cap:** 6 s per cell, 49 runs timed as full runs. The 60 s child cap and the describe's 60 s are the binding bounds. At 16% over, the middle lands near 1,700. The two cuts (about 92) absorb an overrun up to about 25%.
- **krn-224, REQ-DX-330, the seam, host safety:** krn-224's conversion follows R12 in deliverable 2 and AC2. REQ-DX-330's close at fixture is honest (spec:4119; its LV-11 leg is D-T94-3's). Nothing is a `compose`, `kernel`, `contracts` or tooling-runner change in disguise. Host safety is stated.
- **Records:**
  - The chain row lands after :201, and the index lines move to :693 and :820. The Plan extensions line is 3,207 B filled, the PHASE LOG line 1,688 B, and CURRENT STATE goes from T95 to T94k.3.
  - No committed line at a94a4c9 names a wrong census home.
  - § 8 misses nothing. T94m's custody recorder wraps no member a census run calls.

**Validator:** one run, 13:48:50–13:49:24Z, on a fresh `git archive a94a4c9` with the contract and §§ 1–4 applied (stamp 2026-12-02T13:48:43Z, rounds "two").
- Exit 0, 0 violations, 65 warnings.
- The warnings are the 63 accepted lines plus the two `reqindex` lines, byte-equal to § 7. There is no `nextTicket` warning, and the JSON report agrees.
- All 17 temp files stayed in my TMPDIR.
```
R1 «and every other member refuses `egress_unavailable`)» ⇒ «and every other member refuses `egress_unavailable` wherever its type allows, while a member with no result type is a no-op stand-in that records nothing, as the coordinator's ruling 2 for T94k.3, point 1, reads it)»
R2 «by ruling 2 for T94k.3 (§ Load): the pre-review revision at T94k.2's close, a94a4c9,» ⇒ «by ruling 2 for T94k.3 (§ Load): point 1, where the forwarders live left to the worker with no exported signature changed, the broker stand-in's other members refusing `egress_unavailable` wherever their type allows with a no-op stand-in for a member with no result type, and the size; then the pre-review revision at T94k.2's close, a94a4c9,»
R3 «An unbound forwarder throws, and no filler is built twice.» ⇒ «The option binds each forwarder through the world's own handle on it, never through compose's assembly or an instrumented seam, so no binding counts as a call on an instance or a seam. Each census run's world holds its own forwarders, which compose takes through the subject's `components`, read after that run's `fixture()` (`census.ts:235, :251`), and each binds once: a second binding throws. An unbound forwarder throws, and no filler is built twice.»
R4 «with no census-only copy of `buildRun` and no filler built twice.» ⇒ «with no census-only copy of `buildRun`, no filler built twice, and each forwarder bound once through the world's own handle, so no binding counts as a call.»
R5 «(the keystore port and `EgressBrokerHandle`'s 14 members» ⇒ «(the keystore port, `CustodyKeystore`, its own stand-in, since `scopeKeys` must give raw MAC bytes (`run-broker.ts:279–290`), which the test keystore's non-extractable keys cannot; and `EgressBrokerHandle`'s 14 members»
R6 «This contract adapts that section, re-cited at 3470521,» ⇒ «This contract adapts that section, re-cited at a94a4c9,»
L:R7 «adapted and re-cited at 3470521.» ⇒ «adapted and re-cited at a94a4c9.»
R8 «`docs/build/runs/T94i.md`, `T94k.md` and `T94k.1.md`» ⇒ «`docs/build/runs/T94i.md`, `T94k.md`, `T94k.1.md` and `T94k.2.md`»
R9 «took 2.3 to 30 s at recent gates with the kernel's census alone (the run ledgers of T94i, T94k and T94k.1)» ⇒ «took 2.2 to 30 s at recent gates with the kernel's census alone (the run ledgers of T94i, T94k, T94k.1 and T94k.2)»
R10 «The late member is a `KernelDeps` member, not a `RunEnv` seam» ⇒ «The late member is a `KernelAdmission` member (ADR-320 decision 1), not a `RunEnv` seam»
```
Each old string occurs exactly once in its file. L:R7 leaves the Plan extensions line's length unchanged, and no ledger-lines note needs a fenced subsection.

**Operator points:** none.

**Writes:** only my own directory `/private/tmp/claude-501/-Users-stevenvitali-Heniochos/4a8458b2-ffe3-4b5d-8922-5b9ce31e1298/scratchpad/t94k3-review2/`, which held the archive copy, the apply script, the `mktemp` shim and the report. I deleted it at 13:49:37Z. I wrote nothing else, ran no tests or builds, and changed no git state.