REVIEW REVISE

No finding blocks the build. The three advisories below change only the wording of the contract draft; they change no size or version. Hunt items 1 to 12 hold at 8e6180f5. In particular:
- **Kernel form:** the receipt shape the draft gives matches what the kernel builds, including the parameter-schema digest it computes (`engine.ts:89, :142, :260–272`; `methods.ts:105–106, :207–213, :269–270`).
- **Fifth argument:** it reaches the ledger through the `admitting` wrap and `run-model.ts:227–228`'s spread. `kernel.ts:1078` and `assembly.ts:64–71` pass 4 arguments.
- **No stale commitment:** the kernel runs one operation at a time per key (`engine.ts:391–400`).
- **Census:** it goes through `startCensusRun` and stays at revision 1.
- **Landed tests:** no landed sdk test reuses a `runs/start` operation id after a restart, or depends on another method's receipt surviving one.
- **Dropped tags:** each one holds. The run ledgers for T94n.5 through T94n.6a and FIX.0 touch no `contracts` source, `ledger`, `kernel` or `composed-engine.ts`.
- **Versions:** `contracts` 0.35.6 and `ledger` 0.17.2 at base; `sdk` 0.16.1 unmoved.
- **Size:** 523 at the earlier prices, 1,464 at 2.8× (T94n.6a landed at 2.35×), checkpoint 359 (1,005), stop past about 1,201. No move is needed; it passes 1,750 only beyond about 3.35×.

1. **Advisory: `record` can accept a receipt that `load` would later skip.**
   - **Evidence:** `load` (C:86) gives no receipt when `operation.principal` differs from the body's `principal`. `record` (C:87) checks only revision 2 and that `submission` equals the receipt's.
   - **Effect:** such a run is answered `success`, but after a restart a retry reaches the handler and starts a second run (REQ-POS-306).
   - **Reachable?** Not today: the principal on `launch` (`composed-engine.ts:670`) and the kernel's `operation.principal` (`engine.ts:382–386`) come from the same client. AC2 (C:128) has no case for it.
   - **Fix:** `record` uses `load`'s skip test, so this case returns `outcome-unknown` with `receipt_unrecorded` (`engine.ts:273–280`).
2. **Advisory: the refusal form for a bad `submission` is not named (C:78).**
   - **Fix:** name it the way the bad-`causes` refusal is written (`ledger.ts:1447–1453`).
   - **Why it matters:** if the worker added a new refusal reason, it would change `contracts`' `AppendError` union (`run/vocabulary.ts:111–122`). That would size `contracts` `signature-changed` and hit the breaking-contracts stop.
3. **Advisory: say that `LiveRunLaunch` gains no member (C:91).**
   - **Evidence:** it is public (`sdk/api/index.api.json:622–634`) and is built at `composed-engine.ts:668`.
   - **Why it matters:** adding the request there would move `sdk`, which C:102 expects to stay unmoved.

```
C: «is refused with an `AppendError` before anything commits.» ⇒ «is refused before anything commits, as `causes` is (`ledger.ts:1447–1453`): `refused` at index 0 with reason `envelope_invalid`, detail code `submission_invalid` and path `["submission"]`. `APPEND_REFUSAL_REASONS` (`contracts/src/run/vocabulary.ts:111–122`) gains no reason, since one would change `contracts`' `AppendError`.»
C: «whose `submission` canonically equals the receipt's `operation` and `requestDigest`; otherwise it throws» ⇒ «whose `submission` canonically equals the receipt's `operation` and `requestDigest`, and whose header group `load` would rebuild a receipt from (each of `load`'s skip conditions above, checked by the one shared predicate); otherwise it throws»
C: «throws for a receipt whose run's header is revision 1 or names another operation or request;» ⇒ «throws for a receipt whose run's header is revision 1, names another operation or request, or is one `load` skips (another principal's operation, served by a stub `LedgerStreamReader`);»
C: «and passes `submission: { operation, request }` through `startRun`'s options.» ⇒ «and passes `submission: { operation, request }` through `startRun`'s options. `LiveRunLaunch` (public; `sdk/api/index.api.json:622–634`) gains no member, so `sdk`'s report stays unmoved.»
```

**Operator points:** none.

**Records:**
- Each block was placed exactly once: the chain row directly after T94n.6a's row 95n (manifest :227), the Plan extensions line, the CURRENT STATE change (`nextTicket` T94n.7, `updatedAt` from the clock), the PHASE LOG line, T95's amendment note, and the five DEFERRALS notes.
- The PHASE LOG line is 1,695 bytes filled (1,671 as drafted), under 2,048.
- The new file name appears in the manifest (2 places), DEFERRALS (5) and T95 (1). The old name appears nowhere.

**Validator:** `check-build-memory.sh` ran once, in tree mode with `--json` to a file in my directory, from 2026-12-08T09:04:13Z (exit 0). It found 0 violations and 90 warnings:
- all 89 lines of `accepted-warnings.txt` (SHA256 859c5bc6…), none missing;
- plus exactly `~ reqindex: ticket 095n_T94n.7__durable-run-receipt.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`;
- no `ledger` line and nothing else.

**Writes:** nothing outside `/private/tmp/claude-501/s/415467495153/scratchpad/T94n.7-review-2/`. Inside it were the archive copy, the placement script, the mktemp shim, scratch copies of the records and the validator report. The directory is now deleted. No git command was run beyond the allowed `show`, `ls-tree`, `grep` and the one `archive`.