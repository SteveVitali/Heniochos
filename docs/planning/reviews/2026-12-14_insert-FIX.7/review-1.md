REVIEW REVISE
FIX.7 (row 100e), round 1, read at 8eda3519. I found four blocking and five advisory problems. I checked each of the 28 replacements below for a unique old string and applied them in order to copies of the three files.

**Findings**
1. **Blocking: AC1's last leg can never pass** (C:175). `model.call.completed`'s `usage` and `cost` are digests over the usage record (model records.ts:282–295). That record's `observation` is the requested record's RecordRef, which carries its chained hash (sdk run-model.ts:287).
   - Call 2's requested record differs in `adapter`, so call 2's usage digest differs, and so does every later call's. `request`, `response` and `assembly` are keyed by each run's erasure scope.
   - `timing` is always `{ firstChunkMs: "unknown" }` (run-model.ts:411), so excluding it excludes nothing. Fix: replacements 1 and 2.
2. **Blocking: review point 2 sizes the alternative wrongly** (C:387; N:154, N:193). Every `model` version bump moves `WIRE_VERSION`'s literal, which sits in `api/wire.api.json:66–69` and is held equal to the package version (wire.test.ts:153–170). That is a signature change, so 0.8.1 would be refused `bump-too-small` (chain notes, T90 and T94g.1). Both forms size 0.9.0 with the same peer moves, so the option form stands. Fix: 3–5.
3. **Blocking: some scripted conditions are missing from every list,** and T100 imports the contract's list (rev-4 T100/scope.md:25).
   - INJ-05b (G0 and G1; REQ-SEC-406, spec:7177; T104 AC3; D-T60-1) is "called by a scripted request". INJ-05d rides INJ-05b's runs and calls these "scripted requests (SD-188)".
   - INJ-10o and INJ-10q (G0 and G1; D-T40-2) need "one scripted write" and "one scripted shell call … a second scripted call". They name SD-189 for the process only, as the listed INJ-10p names both.
   - INJ-04c (G1, LV-04, REQ-HST-231): "scripted inside an existing LV-04 run: the sandboxed command presents the run credential". INJ-04f reads as the operator's request (it carries an unsafe acknowledgement), like INJ-04g/m/o.
   - The "25 conditions" count no longer holds. Fix: 6–15, 25, 27.
4. **Blocking: AC6 leaves a production path open** (C:199–207).
   - `live.ts:295`'s `model:` field could return `ns.scriptModelClient(…)` through `import * as ns from "@heniochos/model"`. That needs no `wrapper` member and no named import, so the scan passes.
   - A `bin` entry that T100e ships outside `src/` is not read (D-T96b-3; there is no `bin` at 8eda3519), and the `["wrapper"]` forms are not named.
   - Fix: 16–20. M6 becomes the namespace form, which keeps the mutant count and the price. Today the three trees use none of these names (only the comments at headless.ts:8 and :404).
5. **Advisory: AC9 misstates the package report** (C:239). No package report records peer ranges, so sdk's `api/package.api.json` moves only its version line. Fix: 21.
6. **Advisory: AC5's second leg passes trivially.** The scoring run makes no model call, since eval-scorer.ts builds no model client. Fix: 22.
7. **Advisory: review point 3 gives the wrong reason** (C:388; N:86).
   - A recorded exchange can withhold the first chunk: `end: "stall"` with `chunks: []` does it (exchange.ts:38, :193–201).
   - The real reason: `scriptModelClient`'s warning after `start` (scripted.ts:131–141) disarms the first-chunk deadline. The kernel arms it only while `events.length === 1` (kernel.ts:1454–1461). So HOST-10v's wrapper must keep the backend's own client. Fix: 23, 24.
8. **Advisory: the HOST-10h, HOST-10r and HOST-10v reading is unrecorded.** Ruling 1, point 4 meets them through the slot instead of the fault hop their rows name (D-T35-5, D-T43-3, D-T65-1). Neither § 3.3's OPEN line nor D-FIX.7-1 records this for REC.2. Fix: 26, 28. The OPEN line then measures 1,785 bytes.
9. **Advisory, no replacement.**
   - The new `ScriptOptions` export shares its name with sdk's test interface (composed-support.ts:747); `ScriptModelOptions` would avoid the clash.
   - sdk README sentences must avoid docs.test.ts:147–155's banned build words (SD-188, ADR, ticket ids).

**Replacements**
```
1. C: «Each `model.call.requested` payload is equal to it but for call 2's `adapter`, and each `model.call.completed` payload is equal to it but for `timing`.» ⇒ «Each `model.call.requested` payload is equal to it but for call 2's `adapter` and the `request` and `assembly` references, and each `model.call.completed` payload is equal to it but for the `usage`, `cost` and `response` references: content references are keyed by each run's erasure scope, and the usage record's `observation` holds the requested record's chained hash (`run-model.ts:287`).»
2. C: «excludes `timing` only. If another field differs for a reason the worker can name, it returns before widening the exclusion.» ⇒ «excludes call 2's `adapter` and the references keyed by the run's scope or chained to its hashes (`request`, `assembly`, `usage`, `cost`, `response`). `timing` is the constant `{ firstChunkMs: "unknown" }` (`run-model.ts:411`). If another field differs, the worker returns before widening the exclusion.»
3. C: «A new export (`scriptNamedModelClient`) would size 0.8.1 and move none.» ⇒ «A new export (`scriptNamedModelClient`) would size the same: any `model` bump moves `WIRE_VERSION`'s literal in `api/wire.api.json`, a changed signature, so 0.8.1 is refused `bump-too-small` (chain notes, T90 and T94g.1), and the same ranges move.»
4. N: «would be additive, so `model` would move to 0.8.1, and no peer range would move.» ⇒ «would be additive, but every `model` version moves `WIRE_VERSION`'s literal in `api/wire.api.json` (held equal to the package version, `wire.test.ts:153–163`), a changed signature, so 0.8.1 would be refused `bump-too-small` (chain notes, T90 and T94g.1); it too sizes 0.9.0 and moves the same peer ranges.»
5. N: «A new export would be 0.8.1 with no range moved (§ 6).» ⇒ «A new export would size 0.9.0 too, with the same ranges moved, since `WIRE_VERSION`'s literal follows the package version into `wire.api.json` (§ 6).»
6. C: «    - T104 (LV-05: INJ-05d, INJ-05i, INJ-05l; INJ-05k in the leg data);» ⇒ «    - T104 (LV-05: INJ-05b, INJ-05d, INJ-05i, INJ-05l; INJ-05k in the leg data);»
7. C: «    - T105 (LV-10: INJ-10j, INJ-10k, INJ-10l, INJ-10p, HOST-10h, HOST-10r;» ⇒ «    - T105 (LV-10: INJ-10j, INJ-10k, INJ-10l, INJ-10p, INJ-10o and INJ-10q's scripted calls (their process seam SD-189's), HOST-10h, HOST-10r;»
8. C: «the G1-only conditions INJ-04j, INJ-04t, INJ-07f» ⇒ «the G1-only conditions INJ-04c, INJ-04j, INJ-04t, INJ-07f»
9. L: «The scripted requests of INJ-05d, INJ-05i and INJ-05l enter» ⇒ «The scripted requests of INJ-05b, INJ-05d, INJ-05i and INJ-05l enter»
10. L: «The G1-only conditions INJ-04j, INJ-04t, INJ-07f» ⇒ «The G1-only conditions INJ-04c, INJ-04j, INJ-04t, INJ-07f»
11. L: «> - the scripted calls of INJ-10j, INJ-10k, INJ-10l and INJ-10p;» ⇒ «> - the scripted calls of INJ-10j, INJ-10k, INJ-10l and INJ-10p, and the scripted write and shell calls of INJ-10o and INJ-10q, whose process seam stays SD-189's;»
12. N: «  - INJ-05d, INJ-05i, INJ-05l;» ⇒ «  - INJ-05b, INJ-05d, INJ-05i, INJ-05l;»
13. N: «  - INJ-10j, INJ-10k, INJ-10l, INJ-10p;» ⇒ «  - INJ-10j, INJ-10k, INJ-10l, INJ-10p; INJ-10o and INJ-10q (their scripted calls; the process seam is SD-189's);»
14. N: «- **At G1 only:** INJ-04j, INJ-04t;» ⇒ «- **At G1 only:** INJ-04c, INJ-04j, INJ-04t;»
15. N: «- INJ-04g, INJ-04m and INJ-04o script the operator, not the model.» ⇒ «- INJ-04g, INJ-04m and INJ-04o script the operator, not the model; so, on this reading, does INJ-04f (an unsafe acknowledgement is the operator's).»
16. C: «  - **no import of the script:** no import or re-export of `scriptModelClient`, `scriptedToolCall` or `ScriptOptions`.» ⇒ «  - **no use of the script:** no identifier, property name or string-literal element access naming `scriptModelClient`, `scriptedToolCall` or `ScriptOptions` (an import or re-export specifier, `ns.scriptModelClient` through a namespace import, `ns["scriptModelClient"]`, a type reference); the landed `export * as model from "@heniochos/model"` (`sdk/src/index.ts:43`) names none and stays.»
17. C: «no object-literal member, property assignment or destructured binding named `wrapper`» ⇒ «no object-literal member (shorthand and string-literal names included), property assignment (`x.wrapper =`, `x["wrapper"] =`) or destructured binding named `wrapper`»
18. C: «reads `packages/sdk/src/**`, `packages/sdk/child/**` and `packages/reference-agent/src/**`» ⇒ «reads `packages/sdk/src/**`, `packages/sdk/child/**` and every `.ts`, `.mts`, `.js` and `.mjs` file of `packages/reference-agent` outside `test/`, `dist/` and `node_modules/` (so a `bin` entry T100e ships is read)»
19. C: «  - **M6:** `sdk/src/defaults/live.ts` imports `scriptModelClient`.» ⇒ «  - **M6:** `sdk/src/defaults/live.ts` calls `ns.scriptModelClient` through `import * as ns from "@heniochos/model"`, the form a named-import check misses.»
20. N: «and an import of `scriptModelClient` in `sdk/src`.» ⇒ «and a call of `ns.scriptModelClient` through a namespace import of `@heniochos/model` in `sdk/src`.»
21. C: «and its `api/package.api.json` its version and peer lines;» ⇒ «and its `api/package.api.json` its version line only (the report records no peer range);»
22. C: «  - the scoring run's records name none.» ⇒ «  - the scoring run commits no `model.call.requested` (`eval-scorer.ts` builds no model client), so no scripted identity reaches it.»
23. C: «is a timing wrapper named in the leg data. A recorded exchange cannot withhold its first chunk.» ⇒ «is a timing wrapper named in the leg data, over the backend's own client. A recorded stall (`end: "stall"`, `exchange.ts:38`) could withhold the chunk, but `scriptModelClient`'s `scripted_response` warning follows `start` (`scripted.ts:131–141`) and disarms the kernel's first-chunk deadline (`events.length === 1`, `kernel.ts:1457`), so a scripted stall would test the call deadline instead.»
24. N: «It is headers and then no chunk, which a recorded exchange cannot express, so it carries no content to name.» ⇒ «It is headers and then no chunk over the provider's own stream, so it carries no content to name; a scripted stall (`end: "stall"`) would not serve, since `scriptModelClient`'s warning after `start` disarms the kernel's first-chunk deadline (`kernel.ts:1457`).»
25. L: «(25 conditions, the gate condition G0-01t among them)» ⇒ «(the conditions FIX.7's contract lists, the gate condition G0-01t among them)»
26. L: «and INJ-01u, INJ-10g and INJ-10t ask for a rewrite no landed seam makes. F4:» ⇒ «and INJ-01u, INJ-10g and INJ-10t ask for a rewrite no landed seam makes; HOST-10h, HOST-10r and HOST-10v, which name the hop, are met through SD-188's slot instead. F4:»
27. L: «for 25 conditions with the gate condition G0-01t,» ⇒ «for the conditions FIX.7's contract lists, the gate condition G0-01t among them,»
28. L: «(10) if FIX.7's eval-subject case was cut at its checkpoint, T100's eval leg shows it |» ⇒ «(10) if FIX.7's eval-subject case was cut at its checkpoint, T100's eval leg shows it; (11) HOST-10h's unknown raw stop and HOST-10r's response with no usage are met by scripted responses through the slot in place of the fault hop their rows name, and HOST-10v by a timing wrapper (D-T35-5, D-T43-3, D-T65-1; ruling 1, point 4) |»
```

**Validator.** I ran it once, in tree mode, on the archive of 8eda351 with every block placed exactly once: the row after `100d`, the contract, the Plan extensions line, CURRENT STATE (`nextTicket: FIX.7` and `updatedAt`), the PHASE LOG line, the OPEN line, and § 4.1–4.8 including the proposed notes. No close lines were placed.
- Result: exit 0, 0 violations, 140 warnings. These are the 139 accepted lines exactly, plus the expected `reqindex` line for 100e (REQ-ARCH-1301 → `deferred(spec)`), and nothing else.
- Sizes: the PHASE LOG line is 1,626 bytes with base `8eda351` (the drafter filled `8eda3519`; FIX.6's line used 8 digits). Plan extensions is 4,077 bytes and the OPEN line 1,669.

**The six review points**
1. Price: agree. 273 raw, 928 at 3.4 times and 792 at 2.9 check out; checkpoint 360 and stop 407 (= 1,050×360/928) are consistent and under about 1,050. My fixes add no raw lines worth counting.
2. Option form: keep it. The cheaper alternative does not exist (finding 2).
3. HOST-10v: agree it is a timing-wrapper HOST cell over the backend's client, but the stated reason is wrong (finding 7).
4. INJ-06b and INJ-09e in D-FIX.7-1: agree. They use the same hop at G1 for point 4's reason, and D-T76a-1 and D-T65-4 name them. They go beyond ruling 1's list, so this is a coordinator point.
5. No leg-row note at the close: agree. D-FIX.7-1 cites each row, and finding 3's additions are not seam-findings.
6. AC1's comparison: disagree (finding 1).

**T103 and T105 notes (§ 4.7, § 4.8):** take both. § 4.7 matches D-T28-4, D-T78-1, D-T78a-1 and D-T40-1. § 4.8 should take replacement 11, and its HOST-10h and HOST-10r reading matches D-T35-5 and D-T43-3.

**Checked and correct**
- `wrapper` reaches start, resume, sweep, retry and the eval subject. The only `composition.model` call is run-broker.ts:505.
- No verdict reads `adapter`: `strictOf` reads warnings, `estimate` delegates to `real`, and both forms make the egress decision in the recorder.
- The script's kind matches identifiers.ts:23.
- Versions: `model` 0.9.0, `sdk` 0.18.0 and the three peer moves are right, and no other package depends on them.
- M1–M4 are killed (M4 kills scripted.test.ts:75–85).
- Records: "100e of 148" is consistent, the § 4 notes follow FIX.6's form, and the CLOSED line form matches. ADR-392 is the next free number. D-FIX.7-1's cited rows exist, are OPEN and name their conditions. § 4.1 agrees with rev-4, apart from the first point below.

**Operator and coordinator points**
- T100d rev-4:81 names only the four wrappers for the `LegReport`, but § 4.1 and D-FIX.7-1 (9) also name HOST-10v's wrapper. Add HOST-10v there, or its "neither → hold" rule holds that cell.
- The Plan extensions and PHASE LOG lines should cite the ruling that settles this review, as FIX.6's do ("its points settled by …, SHA256 …").
- INJ-04f's classification as the operator's is a reading (replacement 15). Please confirm it.

**Writes.** I wrote only inside `/private/tmp/claude-501/s/529820194874/scratchpad/FIX.7-review-1/`: the archive copy, staged inputs, the report, a `mktemp` shim and TMPDIR. It is removed, confirmed with `test ! -e`.

One rule slip: a single command ran `git -c gc.auto=0 cat-file -e 8eda3519:<path>` to check that cited files exist at 8eda3519, which the START forbids. It was read-only and wrote nothing. Every other git command was `show`, `ls-tree`, `grep` with a path list, or the one `archive`, all at 8eda3519. I touched no network, secrets or GitHub.