REVIEW REVISE
I re-hashed all inputs before reading; every hash matched. Anchors were read at 92d070a5 and bd0d688a. Settled points are carried as ruled. Findings:
1. **BLOCKING. T94n.5b's canaries are undefined (C:147).** `credentialCensus` takes grant ids, bindings and decided bodies and returns record findings only. It reads no key's value (`egress/src/secrets.ts:507–531`). The leg's real canaries are `TOOL_KEY`, which it injects and the stub sees once (`broker-support.ts:20`), and `KEY` (`composed-support.ts:78`, :426). The wording at C:144 is generalised to match (replacements 1 and 3).
2. **BLOCKING. The appended scans' key canaries never reach a store file that is scanned (C:122, C:145).**
   - In T94n.4a's case, `TOOL_KEY` is imported but never injected: the case asserts no credential is consulted (`composed-default-ask.test.ts:194–199`).
   - `KEY` stays in custody on every world that answers model calls from recorded replies: requests carry the minted placeholder (`composed-broker.test.ts:144–150`).
   - Both keys go from plaintext to sealed only in the keystore's `keys.db` (`deployment/src/layout.ts:80`; `keystore/src/custody.ts:367`, :451). No pass reads that file, so the "every store file" check leaves out the one file where these canaries are really present.
   - Route tokens are no fix: the compute records may hold them (`contracts/src/sources/compute.ts:5–6`).
   - Fix: add `keys.db` to the file pass and say where each key is present (replacements 2 and 4).
3. **BLOCKING. AC2's other-run mutant cannot fail (C:190).** The two runs have the same shape, so the other run's strict entries match the first's in call, attempt, position and state. A mutant that reads the other stream passes. Fix: the second run makes one more model call, and the entries must equal the first run's own `model.call.requested` records (replacement 5).
4. **Advisory. The census record wording (C:96, C:274).** The census record holds `limits.maxOutputTokens` and omits only `cache` (`census-world.ts:98–102`). The conclusion stands, since `checkRequest` reads `cache` unconditionally (replacements 6 and 7).
5. **Advisory. The record pass reads only `attrs` and `body` (C:123).** `events` also has `causes` and `evidence` TEXT columns (`sqlite.ts:254–256`) (replacement 8).
6. **Advisory. D-T53-3's closure says "compiled, revealed and committed" (L:83).** No `sdk`, `context` or `kernel` source calls `revealInstruction` at 92d070a5, and nested `AGENTS.md` files render at compile (`composed-instructions.test.ts:69`, :111). The note should say "revealed" reads as rendered (replacement 9).
7. **Advisory. The notes' § 6 table** repeats findings 1 and 2 (replacements 10 and 11).

Checked clean:
- the `checkNeeds` value rules;
- the getter after `capabilities` at :788;
- the hard-coded-strict mutant in the checkpoint;
- the narrowing reading `consistent`;
- the `request_not_stored` stop;
- `usageLines`;
- the seam with T94n.6;
- `ASSEMBLY` and `asyncExports`;
- `sdk` 0.16.0 → 0.16.1 (`export-added`);
- the census with no entry;
- frontmatter point 5;
- ADR-302 decision 7 and its Revisit trigger;
- the ADR-355 header form;
- the chain row and the Plan extensions line (thirty-ninth; next T94n.7);
- the T95 and T100 notes;
- every DEFERRALS row and note, and the date rule;
- CURRENT STATE;
- host safety;
- the size (1,173 at 2.8 times, checkpoint 540, stop 806). Findings 2 and 3 add only a few lines, so no move is needed.

The PHASE LOG line is 1,702 bytes filled (1,679 raw), under 2,048.

The validator ran once over `git archive bd0d688a`, with each block placed exactly once and the run stamped 2026-12-07T23:47:05Z. It exited 0 with 0 violations and 89 warnings: all 84 accepted lines were seen, plus exactly the 5 expected. Those are the ledger line (`nextTicket` T94n.6a vs T94n.5) and the reqindex lines for T94n.5a, T94n.5b, T94n.6 and T94n.6a; the last matches L § 6. No other warning appeared.
```
C: «Each takes that case's own fake keys as canaries, with its world's principal» ⇒ «Each takes as canaries the fake keys its world imports (`KEY`, `composed-support.ts:78`, :426, in every world; `TOOL_KEY`, `broker-support.ts:20`, in `brokerWorld`'s, :34–42), with its world's principal»
C: «It adds the record and blob passes to its file scan (:200–211), with `TOOL_KEY` as canary.» ⇒ «It adds the record and blob passes, and `keys.db`, to its file scan (:200–211). Neither key leaves custody there: no credential is consulted (:194–199), and a replay world's model requests carry the minted placeholder (`composed-broker.test.ts:144–150`), so `keys.db` is where each is really present.»
C: «Its canaries are the keys its AC6's `credentialCensus` reads.» ⇒ «`TOOL_KEY` is the key its leg injects, which the stub sees once. `credentialCensus` reads no key's value (`egress/src/secrets.ts:507–531`), so it names no canary.»
C: «as T94n.4's scan does (`composed-exec-credential.test.ts:65–76`);» ⇒ «as T94n.4's scan does (`composed-exec-credential.test.ts:65–76`), and the keystore's `keys.db` with its journal files (`deployment/src/layout.ts:80`; `keystore/src/custody.ts:367`), the one store file the imported keys reach, sealed;»
C: «Its strict entries name only its own calls.» ⇒ «Its strict entries name only its own calls: the second run makes one more model call than the first, and the entries equal the first run's own `model.call.requested` records in number, call, attempt and position.»
C: «The composed and census records omit them (`composed-support.ts:109–112`; `census-world.ts:98–102`)» ⇒ «The composed record omits both (`composed-support.ts:109–112`) and the census record `cache` (`census-world.ts:98–102`)»
C: «which the composed and census records omit, so it would throw» ⇒ «and the composed record omits both and the census record `cache`, so it would throw»
C: «each `events` row's `attrs` and `body` (`sqlite.ts:256`)» ⇒ «each `events` row's text columns, `causes`, `evidence`, `attrs` and `body` among them (`sqlite.ts:254–256`)»
L: «after the set is compiled, rendered and committed,» ⇒ «after the set is compiled, rendered into the requests and committed (no `sdk` path calls `revealInstruction` at 92d070a5, so the closure's "revealed" reads as rendered, and the close note says so),»
N: «`TOOL_KEY` as canary, `principal-1`» ⇒ «`TOOL_KEY` and `KEY` as canaries, with `keys.db` scanned (neither leaves custody there), `principal-1`»
N: «the keys its `credentialCensus` reads as canaries» ⇒ «`KEY` and the injected `TOOL_KEY` as canaries (`credentialCensus` reads no value)»
```
I test-applied the block in order to copies in my directory: each old string occurred exactly once and all 11 applied. My directory is now deleted.
Operator points: none.
Writes: nothing was written outside my directory. The validator ran with TMPDIR and the `mktemp` shim inside it.