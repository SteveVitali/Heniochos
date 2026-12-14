DRAFT-READY FIX.6
- **Files** in /Users/stevenvitali/Heniochos/docs/planning/work/BUILD/inserts/FIX.6/:
  - `100d_FIX.6__flow-context-fan-in.md` 8932fc428772f7bc287ae801f044123aa3fca2bfde5e376d92abfaa8ccc4cf99
  - `ledger-lines.md` 1a12e7d8590f4b7f5fb4381d4aef36246b4084c8c9e2b36fb01c0cdac2803a8c
  - `notes.md` eaf4647d028567d87aa0b7c6bccd8bf28d47fa5ffcae889a49175d6596ac734d
- **Form:** option A, changing only `run-flow.ts`. "Already joined" means: by object identity, the fact is a segment of an earlier covered request whose context committed in this run flow. The set is marked only after the commit, so a refused request marks nothing.
  - Redaction and compaction produce new facts, which are joined.
  - A request with nothing new (a retry) names its first fact again, because the schema requires at least one input (`minItems` 1). An empty `inputs` would still commit, since the ledger doesn't validate payloads against the schema; AC5 (direct drive) guards it.
  - A resumed run's first request re-joins everything once. The set is in-process state, and the rebind already re-commits every flow record.
  - The `retained-state` composition is kept when the new facts pass 32.
  - Options B and C, and the A variants not taken, are in notes.md § 2.3.
- **Consumers:** the rebind (reads inputs and prior generically), `checkSecretUse` (label and currency), `capturingRun` (digests) and both censuses all read the same as before. LV-01 must read the context's label or follow `prior`; T101's note and D-T70-2's close note say so. Nothing is blocked.
- **Cases:** AC1 (41 requests: no `retained-state`, flat groups and inputs per step), AC2 (`fullJoin`, the label computed both ways), AC3 redaction, AC4 resume, AC5 (empty and refused requests), and mutants M1–M6.
  - The landed `:218` `[32, 8]` does NOT change: before and after are both `[32, 8]`, because its 40 facts are new to the run. Only `:126` changes (AC6).
  - The label check passes at 5108afc2 by design; each case fails at 5108afc2 on its input-count leg.
- **Evidence:** `COMMAND` with only `T99A_NFT1_OUT` changed, after a forced build, using T99a's pmset rules.
  - Reported, not asserted: the fit, records and groups per step, p50/p99 and warm-up RSS.
  - Neither record holds stream bytes, so they come from AC1's printed per-step flow bytes.
  - Stop if the k² term is above half of T99a's.
  - FIX.6 does not rebuild the NFT-1 lines (`SOURCES.nft1` points at T99a's path); T106's LV-11 run does, with REC.2 as the fallback (D-FIX.6-1 reading 10).
- **Leak:** confirmed that the maps are never deleted, but both lifetimes are designed (ADR-325, ADR-311) and no suite has `--expose-gc` or `WeakRef`. Not fixed; routed to REC.2 (D-FIX.6-1 reading 5). The resident-set growth comes from the test keeping its six worlds alive to the end of the case (`support.ts:62–69`).
- **Outdated statements:**
  - ADR-326 decision 6: superseded by ADR-391, with no line added to ADR-326.
  - ADR-389:42 and T99a's records: ADR-391 plus the D-T99-1 note and the CLOSED line.
  - D-T70-2: a close note.
  - T99b's records: conditional, ledger-lines § 8.1.
  - Chain notes: yours to update.
- **Versions:** `sdk` 0.17.5 → 0.17.6, a patch. Only `package.json:3` and `package.api.json:4` name 0.17.5; `index.api.json` doesn't move; `reference-agent`'s `^0.17.0` holds it. Still to confirm by `pnpm api`/`pnpm semver` at the gate.
- **Size:** 254 raw lines: 796 at 3.4, 684 at 2.9, 467–588 at measured rates. Checkpoint at 374 (stop past about 493); the named cut is AC3 plus the move of `redactFirst`.
- **Points for you:**
  1. `:218` is unchanged, against ruling 1 point 5's expectation.
  2. REQ-ARCH-909 and REQ-SEC-704 are stamped as parts (two reqindex warnings).
  3. The OPEN FINDINGS line is drafted in ledger-lines § 3.3, for T99b's insert.
  4. Notes are drafted for T100, T101, T106, T121, GATE-G1 and REC.2.
  5. The close lines use extra placeholders: `<change>`, `<fit>`, `<records>`, `<groups>`.
  6. `accepted-warnings.txt` now has 137 lines, not 136; line 137 is T99b's, which doesn't fire at 5108afc2.
- **Validator** (tree mode, run once): 0 violations, 139 warnings.
  - 136 match the accepted list. The others are my 2 reqindex lines and 1 ledger warning (`nextTicket` T100, not FIX.6), because the CURRENT STATE edit was excluded as instructed.
  - T99b's row isn't in the archive, so mine was placed after 100b. `<date>`, `<base>`, `<chainTip>` and `<rounds>` were filled with sample values for the run.
  - The copy was deleted and the scratch dir confirmed gone (`test ! -e`).
- **PHASE LOG line:** 1,733 bytes.
- harness: claude-code/claude-opus-5-5/xhigh