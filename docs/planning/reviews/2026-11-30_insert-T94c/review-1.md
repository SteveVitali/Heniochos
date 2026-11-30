REVIEW REVISE. 7 blocking and 11 advisory findings. The validator is clean. Every input re-hashed equal. Read at 7671cd4; T94b's draft (15:51) for seams only.
1. [B] Ruling 0 points 1 and 6 change § 5.3. T94b's draft already uses the new letters (draft :154–157, :267–269), so 5.3's last sentence would map T94d to T94f. Delete § 5.3 and § 8's "The re-lettering" bullet. In § 2 write "T94's, T94a's, T95's, T97's, T98's and T100's contracts carry dated notes", and in § 3 write "six contracts carry notes".
2. [B] § 6 on D-T94-1 (DEFERRALS:502). T94b's close notes will use the new letters, so scope the remap. Replace "about 3,200 changed lines raw" with "about 3,600 changed lines raw with T94a's deliverable 4". Replace "**Re-lettered:** what this row names T94d, T94e, T94f and T94g is now" with "**Re-lettered:** in the row's text as T94 opened it, T94a to T94g (rows 95a to 95g) read T94a to T94i (rows 95a to 95i), and T94d, T94e, T94f and T94g there are now". After that sentence, add "Notes written after the ruling, T94b's among them, use the new letters."
3. [B] Admission ordering. `deps.header` and `deps.append` carry no run id (`admit.ts:92–97`; `GrantsBoundBodyV4` has no run member). `openGrantTable` awaits the bound record (`grants.ts:320`), but the kernel commits the header only after its seam answers (`kernel.ts:777, :1025, :1050–1051`). At L155 write "The composition builds `createAuthority(config, deps)` for each run's admission, because neither `deps.header` nor `deps.append` carries a run id (`admit.ts:92–97`):". After L158 add: "The seam answers `admitted` from inside `deps.header`, and `RunAuthority` is taken when `recorded` settles it (`grants.ts:320`; `kernel.ts:777, :1050–1051`). `env.decide`, like `env.exec`, is given at start (`kernel.ts:241, :863`) and defers to deliverable 5's point. The ADR states the order, and a test holds that admission answers within one bounded wait."
4. [B, coordinator] Selection. With no `RunAdmission.selection`, `resolvePolicy` gets no presets (`admit.ts:383, :398–402`). So neither the confined preset nor `READONLY_COMMAND_RULES` (`coding.ts:45, :54–59`) reaches the run. Then L182's floor test and the test command's permit (L172, L226) cannot hold, and the stop rule at L260 says only "to admit". Recommend this L127: "- the decision contexts and the long-HITL check: T94f (D-T56-5). This ticket passes `RunAdmission.selection` as the definition's `mode`, D-T56-5's selection clause moved here by ruling: `CODING_MODE` names no approval wait, so `selectMode` needs no `hitl` (`presets.ts:348–367`);". The alternative is a stop rule reading "…to admit the reference agent, or to permit its test command or apply its command rules".
5. [B] Two stand-ins are not routed. Add to L123–130: "- the request's admission bound and the tariff (`KernelDeps.bound`, `tariff`, `kernel.ts:343–347`): T94e, with spend. default@1 enforces `cost_usd` (`budget/src/profiles.ts:32`), so a run with no tariff is refused at start (`kernel.ts:871–874, :961`). The tests bind `kernel-run.mjs:112–125`'s conservative bound and a fixture tariff." The coordinator confirms the insert.
6. [B] L268 keeps two met rows OPEN with no holder. D-T49-4 (:246) has its T61 and T64a halves met, and no other owner. D-T46-7's how-to-verify (:233) is exactly L200–201, and D-T64a-1 (:317) says its D-T46-7 cells "close with that row". Replace L268 with: "D-T49-4 and D-T46-7 are flipped DONE under the date rule, or carry their met-not-flipped note, with D-T64a-1's cells marked D-T46-7. D-T87a-6, D-T89-5, D-T90a-2 and D-T61-4 each take a dated note naming the clause met here and the rest's insert (T94f; T94f; T94d and T94f; T94e and T94f), and stay OPEN;". Make the same change in AC11.
7. [B] Two how-to-verify clauses have no test (D-T87a-6 :453; D-T89-5 :463). Add to L223–228 and to AC7: "- while the completion section is open, the validator's sandbox facts reach the subject run through the handed writer, and the part sink receives none; - with the gate's `clock` not the run's, a mutant fails the case that reads the attempt's instant."
8. [A] Other lines ruling 0 changes:
   - L46: name `docs/planning/work/_coordinator/2026-11-29-T94c-ruling-0.txt` (SHA256 40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8) and addendum 19, item 27 (SHA256 0672cee08eb9e7f3284943f951fb38f0c8dc2d25f9e27bdae3b783555159584a).
   - L104: write "The operator's answer authorizes it (addendum 19, item 27; ruling 0, point 2). If the gate sizes it otherwise, the worker stops."
   - L257: write "the D-T94-4 form sizes otherwise than deliverable 1 says;".
   - L309: write "as the operator's answer authorized".
   - L142: append "red first at T94's close (ruling 0, point 3)".
   - L16, L175, L275, L454, L468, L473: cite ruling 0.
   - Ledger lines: drop L5's conditional, fill `<cut ruling>`, fix `<contracts move>` and drop (a′).
9. [A] D-T94-4 form (a) checks out.
   - There are 22 `^0.34.0` peer ranges in `packages/*/package.json`, `CONTRACTS_MAJOR` at `contracts/src/factory.ts:89`, and the reference literal at `contracts/test/fixtures/reference-part.ts:81`; none is in the lockfile. At L104 write "all 22 peer ranges". At L243 add "`CONTRACTS_MAJOR` (`src/factory.ts:89`) and the reference literal (`test/fixtures/reference-part.ts:81`)".
   - No plan digest moves. slot-contract@1 sits in no other schema (only `schemas/slot-contract.1.json` and `package.api.json:408`). `heniochos/plan@1` holds slot keys only, and resolve reads only kind, removability, cardinality and order (`resolve.ts:146, :211, :221, :247–251`). T93b's peer-range move bumped no dependent version (e42b895).
10. [A] T97's note at 7671cd4 (:79) still says "T94a also adds `secrets.bindings.bound` revision 2". Add to § 5.5: "Revision 2 of `secrets.bindings.bound`, which the note of 2026-11-29 above reads as T94a's, is T94e's; read T94e's ADR."
11. [A] Overlap with T94b. T94b's draft :365 already shows every custody target `unreachable` on real `sandbox-exec`, and D-T49-4's T61 half is met. At L172 replace "every custody target is reported `unreachable` (D-T49-4's T61 half)" with "the grants record binds the probe report T94b's AC5 shows with every custody target `unreachable`".
12. [A] Deliverable 6, the recorder: add "The core's `admit`, which records the admission fact (`sandbox.ts:358`), runs once the header commits, since the part sink appends only after it (`wiring.ts:118`). Authority's admission probes the provider directly (`authority/src/enforce.ts:63–67`)."
13. [A] Deliverable 4: add "`deps.store` and `deps.ids` (required, `admit.ts:183–185`). `deps.identity` is the host's `LocalIdentity`, so `policyDigests` names the operator layer, D-T31-4's form (`admit.ts:436–442`; `grant-cases.ts:228–233`), or it is listed as a stand-in with its insert."
14. [A] REQ-RUN-216 (spec:1501) also names the producer's version. At L140 write `{ part, instance, version }` with the instance's `identity.version`, or have the ADR mark it for REC.2.
15. [A] Cut 2 sends the point to T94f, after T94d. But T94d's D-T64a-1 policy-denied cell and T94e's decider both need it (ledger lines § 8). At L468 write "to T94d, with D-T87a-6's real-authority clause". Add a better first cut: "the real-`sandbox-exec` case (deliverable 4's last test, deliverable 8, AC4's second clause, AC8) to T94d, which builds the real-backend harness".
16. [A] The budget is credible only with a cut ready.
   - The 1,500 centre counts the real case at its own stated floor (180, against T89a's 623).
   - Findings 3 to 5 add more; my centre is about 1,700 to 1,850 against 1,750.
   - Keep that cut ready for the plan check.
17. [A] T94a's "one-run-at-a-time limit, for T94c" (:197, :492) is not routed. Add to deliverable 2: "The three runs use the one sidecar in turn, as T94a's ADR's limit requires; the ADR records it." Note T94e's per-run broker for it in § 5.2.
18. [A] Small fixes:
   - § 1: "before row 95d" becomes "before row 96".
   - § 5.2: "Where this contract names" becomes "Where the text above this note names".
   - § 5.1: "the note above" becomes "the note of 2026-11-29 above".
   - Deliverable 7's inputs: add `limits` (`completion.ts:34`).
   - The draft names no plan for the contract's deliverable 4 base after T94c. Tell T94e's drafter that its "peer ranges stay `^0.34.0`" reads `^0.35.0`.

**Validator.** A scratch copy of 7671cd4 with a stub row 95b (T94b's current draft and its § 1 row) and every block applied gives no violations and 52 warnings. That is 49 at baseline plus three, all expected:
- the 95c reqindex line, which matches § 7;
- the 95b reqindex line, from the stub;
- the nextTicket line, because T94a and T94b have not landed.

The PHASE LOG line is 1,964 B as written, 1,987 B filled (1,989 B with "three" rounds).

**Operator-only:** none. One borderline point: slot-contract@1 is edited in place. T93b put that kind of edit to the operator, but this one is optional, and no record carries the schema.

**Writes:** I made one `mktemp -d` subdirectory under the scratchpad for the validator copy, then deleted it. Nothing else was written.