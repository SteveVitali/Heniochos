REVIEW REVISE

**Findings** (all evidence is at 84c5065b unless a reviewed file is named; every replacement is in the block below)

1. **Blocking: ruling 3, point 4 is not carried out.** T97a's deliverable 3 and AC3 never give the S6 live-leg scenarios ADR-258's retry form.
   - In probes 3 and 4 the sandboxed connect to the scripted proxy is a positive loopback connect. The host can intermittently deny one (D-T61-1; `packages/sandbox/test/macos/cases.ts:253–269`).
   - Without the retry, the live-leg case that runs at every gate fails intermittently.
   - Deliverable 1's retry bullet (contract :65) covers only the composed probes. It also leaves probe 3 unclear: its connect to the broker is positive, but its 403 is a negative read.
   - Replacements: A1 (advisory clarification), A2 and A4.
2. **Blocking: the contract contradicts itself.** Deliverable 3 has `live.ts` use T61's support and `cases.ts`'s `sh`, which are relative test imports (contract :76). But the krn-221 bullet (:83) and AC4 (:121) say `live.ts` imports only public entry points and Node built-ins. The worker cannot do both.
   - S3's premise is wrong. krn-221's S1 accepts relative imports that stay inside the kit's directory (`tooling/kits/standalone.mjs:129–135`, :421), and the kit itself imports `./cases.js`, `./fakes.js` and `./macos/support.js` (`packages/sandbox/test/kit.ts:24–27`).
   - A3 and A5 keep S3's aim, which is passing krn-221's S1 and S2.
3. **Advisory.** `real()` calls `composed(label)` with no `env` (containment test :218). Probe 4's credentialed route needs the sidecar to import the tool key (`brokerWorld` does this, `broker-support.ts:39`; `stubGrants` names `TOOL_KEY_NAME`, :88–91). Replacement A6.
4. **Advisory: T97c.1's flip fallback is stricter than the validator.** It leaves D-T97-1 OPEN when the close falls on a date the row already holds (T97c.1 AC3, :126; DL §5.3 lead).
   - `check-history.sh:414–416`, :433 and :437–438 admit a same-day flip that carries a full `%FT%TZ` stamp the row lacks.
   - The DL header already defines `<close date>` that way (DL :19).
   - Replacements D1 and DL1. See coordinator point 3 before applying them.
5. **Advisory.** In T97a's DL §5.1 D-T97-1 note, the split ruling-1 path is not in backticks (AL :93). T97c's and T97c.1's notes put it in backticks. Replacement AL1.
6. **Advisory.** The T97 amendment note (AL §4.1) gives ADR-380, ADR-382 and ADR-383 but not T97b's ADR-381. Replacement AL2.
7. **Advisory (T97b, for consistency).** "T97c is the target ruled for T97a's cut (ruling 1 for the T97 split, point 7)" misreads split ruling 1, point 7: that point gives two targets and leaves the choice to a later ruling. The sentence is also stale against ruling 3, point 3. It appears at T97b contract :235 and BL :126. Replacements B1 and BL1.

**Replacements** (in order; each old string was checked to occur exactly once, applied in sequence)
```
A: «   - **ADR-258's retry:** only a positive loopback connect retries, up to 3 immediate attempts, each logged. Every negative check is one strict try.» ⇒ «   - **ADR-258's retry:** only a positive loopback connect retries, up to 3 immediate attempts, each logged, passing on the first that connects (`packages/sandbox/test/macos/cases.ts:253–269`). In probes 3 and 4 that is curl's connect to the broker: a failed connect retries, never an answer the broker gives. Every negative check (probe 2, probe 3's 403 and its listener's count, probe 5) is one strict try.»
A: «     - probe 5: straight to the upstream's port, denied, and the upstream sees nothing.» ⇒ «     - probe 5: straight to the upstream's port, denied, and the upstream sees nothing.\n   - **ADR-258's retry** (ruling 3 for the T97 split, point 4; D-T61-1): each scenario's sandboxed connect to the scripted proxy (probes 3 and 4) is a positive loopback connect, so it takes up to 3 immediate attempts, each logged, passing on the first that connects, as `ac1.network-broker-port-only` does (`macos/cases.ts:253–269`). The proxy's answer, probe 5's bypass and every other negative check are one strict try.»
A: «so `live.ts` imports only public entry points and Node built-ins, as the kit's header requires (`kit.ts:11–12`), and passes S2's module-load probe (`standalone.mjs:248–256`).» ⇒ «so `live.ts` passes S1 as the kit does: its package imports name public entry points only, its relative imports (T61's support, `cases.ts`'s `sh`) stay inside `packages/sandbox/test` (`standalone.mjs:129–144`; the kit's own `kit.ts:24–27`), and its other imports are Node built-ins; it also passes S2's module-load probe (`standalone.mjs:248–256`).»
A: «  - under a live leg, S6 runs each scenario and each passes on the named Mac;» ⇒ «  - under a live leg, S6 runs each scenario and each passes on the named Mac, each positive loopback connect in ADR-258's retry form and every negative check one strict try;»
A: «  - **Imports:** literal only; `live.ts` imports public entry points and Node built-ins only (deliverable 3).» ⇒ «  - **Imports:** literal only; `live.ts`'s package imports are public entry points only, its relative imports stay inside `packages/sandbox/test`, and its other imports are Node built-ins (deliverable 3; krn-221's S1, `standalone.mjs:129–144`).»
A: «passed as `composed-egress.test.ts:70–83` and :93 pass them;» ⇒ «passed as `composed-egress.test.ts:70–83` and :93 pass them, and one for the world's imported tool key, which `real`'s `composed(label)` (:218) omits and probe 4's credentialed route needs (`composed`'s `env`, as `brokerWorld` passes it, `broker-support.ts:39`);»
AL: «ruling 1 for the T97 split (docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-1.txt, SHA256» ⇒ «ruling 1 for the T97 split (`docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-1.txt`, SHA256»
AL: «takes deliverable 2, AC2 and AC5's HOST-05c row for REQ-SEC-446;» ⇒ «takes deliverable 2, AC2 and AC5's HOST-05c row for REQ-SEC-446 (ADR-381);»
B: «T97c is the target ruled for T97a's cut (ruling 1 for the T97 split, point 7).» ⇒ «T97a's own cut, if taken, goes to a further insert before T97c, or its S6 hook alone into T97c, never into T97b (ruling 1 for the T97 split, point 7; ruling 3 for the T97 split, point 3).»
BL: «T97c is the target ruled for T97a's cut (ruling 1 for the T97 split, point 7).» ⇒ «T97a's own cut, if taken, goes to a further insert before T97c, or its S6 hook alone into T97c, never into T97b (ruling 1 for the T97 split, point 7; ruling 3 for the T97 split, point 3).»
D: «  - `<D-T97 row>` flipped under the date rule with its accounting, or its full-stamp note with the row left for the coordinator's flip;» ⇒ «  - `<D-T97 row>` flipped under the date rule with its accounting, dated the close's UTC date, or its full stamp where the row already holds that date;»
DL: «A flip needs a dated note whose date is not already in the row. If `<D-T97 row>` already holds the close's UTC date, its note carries the full stamp, says every moved item has landed, and leaves the row OPEN for the coordinator to flip on a later date; its first sentence then reads instead: "the row stays OPEN for the coordinator's flip, since it already holds this date." Where it flips, its status cell takes the form D-T96-1's flip took.» ⇒ «A flip needs a dated note with a date the row lacks or, on a day the row already names, a full `date -u +%FT%TZ` stamp it lacks (BM-DEFER-01; `check-history.sh` admits that same-day flip). So `<close date>` is the close's UTC date, or its full stamp where `<D-T97 row>` already holds that date, and the row flips at this close either way. Its status cell takes the form D-T96-1's flip took.»
```

**The seam (T97c / T97c.1)**
- Every census item of T97's deliverable 3, AC3, AC6 and AC5's REQ-SEC-445 row sits in exactly one half:
  - **T97c (ADR-382):** the scanner and the seeded leaks.
  - **T97c.1 (ADR-383, SD-103):** the C0 run, the OS rows (3, 4, 5, 7 and 14, with 6 from the profile), the path subset by tier, the residuals 11, 13 and 15, D-T97c.1-1, D-T97c.1-2 (REC.2, kind D) and the D-T97-1 flip.
- Host is seeded at the scanner only.
- Tiering matches S4 §6 (:1068–1117): 23 C0 rows, each covered once. C1 is rows 18, 20, 22, 23 and 25.
- Prices and stop-past figures check out:
  - T97c: 240 raw, 816 at 3.4×, 696 at 2.9×; checkpoint share 0.67, about 1,110.
  - T97c.1: 320 raw, 1,088 at 3.4×, 928 at 2.9×; checkpoint share 0.69, about 1,140.
- T97c's anchors at 84c5065b are correct. The only seam defect is the flip text (finding 4).

**Coordinator points**
1. **Validator.** One foreground run in tree mode on a `git archive 84c5065b…` copy, with `--now` 2026-12-11T03:53:13Z. Everything the start asked for was placed and filled (`<rounds>`=2, `<base>`=84c5065, `<chainTip>`=…-t97, D-T97-1).
   - Result: exit 0, 0 violations, 130 warnings. Those are all 126 accepted lines plus 4 reqindex lines (T97a REQ-SEC-113, T97b REQ-SEC-446, T97c and T97c.1 REQ-SEC-445).
   - No nextTicket line and no other warning.
   - The PHASE LOG line filled is 1,483 bytes, under 2,048. The Plan extensions line reads "Next: T97a, then T97b, T97c and T97c.1, then T98".
2. **Rates and arithmetic.** I found no evidence against ruling 3's rates; T97's 841 against about 383 raw, and its sandbox kit's 239, match `runs/T97.md`. The arithmetic is correct:
   - T97a: 400 raw, which gives 1,360, 1,160 and 960. The checkpoint share is 0.45, so the stop-past figure is about 750. The cut is 220 raw (748 at 3.4×, 528 at 2.4×). T96c's rate gives 3,135 in all and 1,782 for the probes.
   - T97b: 455 raw, 1,547 and 1,320; checkpoint share 0.64, about 1,060.
3. **Your own record disagrees with the validator.** The chain notes' Records line ("A row opened and closed on the same UTC date cannot flip") contradicts `check-history.sh`. If you keep the stricter rule, drop finding 4.
4. **If you hold S3 literally instead of applying finding 2,** remove the T61-support sentence from deliverable 3 and re-price `live.ts`, because it would then have to build its own world, backend and placement.
5. **Non-blocking notes:**
   - `notes.md` §11.3 and §11.5 still carry rev-3's 9.9× checkpoint (945) and its cut. Ruling 3 records the change, so I propose no N: edit.
   - The Plan extensions line cites ruling 2 but not ruling 3, which re-priced T97a. Adding it is optional.
   - D-T97a-1 opens with a UTC date where D-T96c-1 used a full stamp. The validator admits both.
6. **Everything else on the hunt list holds:**
   - every T97a anchor;
   - T97's surface (ADR-379 decisions 7, 12 and 13; `/var/empty`; `STAGE_TABLE`; `standalone.mjs:270`; testkit's S6);
   - the amendment-note lines (T97 :99, T99 :76, T102 :75, T104 :96);
   - the OPEN FINDING at `client.ts:938–954`, placed after LEDGER line 76;
   - ADR-380 to ADR-383;
   - the watched times (containment 27.7 and 27.6 s; `kit.test.ts` 4.4 s).

**Operator points:** none.

**Writes:** only inside `/private/tmp/claude-501/s/529820194874/scratchpad/T97-split-review-2/`:
- the archive copy and its TMPDIR;
- the mktemp shim and the placement script;
- the validator output;
- copies of the reviewed files, used to check that each replacement's old string is unique.

The directory has been deleted. Nothing was written anywhere else. The git commands were the allowed reads at 84c5065b, plus the one archive.