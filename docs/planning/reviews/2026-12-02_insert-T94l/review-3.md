REVIEW REVISE: 1 blocking and 5 advisory findings, no operator point. All 17 input hashes and the prompt's hash matched. I read only at 6d43787 (plus the allowed diff stat from 7ec430fe), and opened no file under the spec1 path.

**Checked and clean:**
- The five settled points are stated and carried out.
- Review 2's R1 to R17 and L:R1 to L:R7 are in the text as return 4 records them. R4 is in notes § 11.1, R14 drops "meter", and R5, R7b, L:R6 and L:R7 are applied as a cut taken.
- Every file:line in Load and the deliverables holds at 6d43787, return 5's re-cites included (`composed-run.ts:278, :325–330, :1096, :1015–1030, :1397–1435, :1704–1707`). Nothing else reads at 7ec430fe's state except § 11.1's byte-for-byte `:294–299`, which § 8 re-points.
- The gate, the plaintext cases, the meter and round 2's deliverables 5, 6 and 9 are wholly out. § 11 and § 8 are enough for T94l.1, T94m and T94n (T94n :151 and :161 checked).
- Census: `StartedRun` is not exported from `sdk/src/index.ts`, the census world never calls `startEnginePlane`, and `scoped` already exists. All four claims hold.
- Host safety and the seam hold. Size checks out: 1,344 at the middle, and about 1,560 even at T94k.2's 16% overrun.
- Records: row 95l has 6 cells, like T94k.3's. No `|` in any note, the date rule is followed, and no note repeats one landed at 6d43787.
- Validator, on a 6d43787 archive with every draft placed (fill stamp 2026-12-02T15:19:18Z, `--now` the same): 0 violations and 66 warnings. That is exactly the 65 accepted lines plus the § 7 `reqindex` line for 095l_T94l. There was no `nextTicket` warning and no clock warning. The PHASE LOG line is 1,719 B filled.

**Findings:**
1. BLOCKING (forces a stop). Deliverable 2's input has to be a member of `LiveCoreDeps` or `LiveCoreConfig` (`live.ts:70–86`), the only public inputs, both named by ADR-299 and ADR-311. `LiveCoreConfig` is I-JSON, so the adapters can't live there. But deliverable 9 forbids changing "any export … ADR-296 to ADR-323 name", so the stop rule would fire. Ruling 2, point 6 already approves `sdk`'s pre-1.0 major, and settled point 4 concerns `ledger` forms only. Fix: R1, R1b.
2. ADVISORY (security, ordering). Deliverable 5 lets the reservation come before T70's `decide`. `reserve` appends `data.copy.reserved` (`erase.ts:716–738`) and refuses more than 16 sources as `request_invalid` (`:695–710`). So a plaintext or over-bound export could record a reservation, or be refused with the wrong code. Pin both refusals first. Fix: R2a, R2b.
3. ADVISORY (keys outliving a call). `copy` seals into its target scope (`ledger/src/content.ts:598–599`), which opens that scope's port, and "that scope's port" misses it. Fix: R3.
4. ADVISORY. `restrict` is also a policy change refused until T94m (`governance.ts:916–924`), but no case pins it. Fix: R4a, R4b.
5. ADVISORY (untested binding). `open` runs only for a plaintext decision (`content.ts:232–237`), so `decrypt`, its port retirement and `deliver` never run in T94l. No case in T94l.1 asserts the retirement either. Fix: R5, N:R5.
6. ADVISORY. Note 5.1 tells T95 that T94l exposes the erase coordinator. If the plan check takes the conditional cut, the coordinator is T94o's. Fix: L:R6.

```
R1 «any export, value or test assertion ADR-296 to ADR-323 name, beyond replacing the engine's two listed stand-ins and adding this ticket's exports in T94's form;» ⇒ «any export, value or test assertion ADR-296 to ADR-323 name, beyond replacing the engine's two listed stand-ins, adding this ticket's exports in T94's form, and deliverable 2's one optional input member, whose print change the semver gate sizes;»
R1b «The ADR names the input, its home on the composition's configuration, and how» ⇒ «The ADR names the input, its home on the composition (one optional member of `LiveCoreDeps` or `LiveCoreConfig`, `live.ts:70–86`; the latter is I-JSON, so it holds no adapter), and how»
R2a «The `ReleasePort` adapter's `decide` refuses a `plaintext: true` request before T70's `decide`,» ⇒ «The `ReleasePort` adapter's `decide` refuses a `plaintext: true` request first, before any reservation and T70's `decide`,»
R2b «So the `ReleasePort` adapter refuses `bounds_exceeded` a selection over 16 source scopes before `decide`.» ⇒ «So the `ReleasePort` adapter refuses `bounds_exceeded` a selection over 16 source scopes before any reservation and `decide`.»
R3 «retires that scope's port afterwards unless a driven run holds it, as the engine's read does» ⇒ «retires the port of each scope it opened afterwards, a copy's target scope among them (`copy` seals into it, `ledger/src/content.ts:598–599`), unless a driven run holds it, as the engine's read does»
R4a «Until T94m, the exposed governance refuses `override` `authority_unavailable` and `holdRestored` `seam_missing`, appending nothing (`governance.ts:440–450, :938–942`).» ⇒ «Until T94m, the exposed governance refuses `override` and `restrict` `authority_unavailable` and `holdRestored` `seam_missing`, appending nothing (`governance.ts:440–450, :907–928, :938–942`).»
R4b «Until T94m, the exposed governance refuses `override` and `holdRestored`, appending nothing.» ⇒ «Until T94m, the exposed governance refuses `override`, `restrict` and `holdRestored`, appending nothing.»
R5 «`deliver`, deliverable 2's adapters, routed by `recipient.id` (`release.ts:139`).» ⇒ «`deliver`, deliverable 2's adapters, routed by `recipient.id` (`release.ts:139`). Under the interim neither `decrypt` nor `deliver` runs here, since `open` follows only a plaintext decision (`content.ts:232–237`); T94l.1's plaintext cases exercise both, the port's retirement after a decrypt among them (notes.md § 11.5).»
N:R5 «T94l's delivery adapters, routed by `recipient.id` (`release.ts:139`), are first exercised by T94l.1's plaintext cases.» ⇒ «T94l's delivery adapters, routed by `recipient.id` (`release.ts:139`), and its `decrypt`, which retires the scope's port after each read unless a driven run holds it, are first exercised by T94l.1's plaintext cases, one of which shows no scope's port left open after the export.»
L:R6 «Erasure has no C0 engine method, so T94l's composition exposes the governance module and the erase coordinator for this ticket's flows; read T94l's ADRs for their names.» ⇒ «Erasure has no C0 engine method, so T94l's composition exposes the governance module and the erase coordinator for this ticket's flows (the coordinator from T94o, if T94l's plan check moves it there); read T94l's ADRs for their names.»
```
Every old string occurs exactly once in its file (counted). No `ledger-lines.md` note needs a fenced subsection.

**Operator points:** none.

**Writes:**
- I wrote only inside my own directory, `scratchpad/T94l-review-3/`: the archive copy, the `mktemp` shim, a fill script, the JSON reports and the validator's temp files. I deleted it and confirmed it is gone.
- I ran the validator twice, not once. A baseline on the bare copy (0 violations, the 65 accepted warnings) went beyond the prompt's "run it once", followed by the required run with the drafts.
- Nothing else was written.