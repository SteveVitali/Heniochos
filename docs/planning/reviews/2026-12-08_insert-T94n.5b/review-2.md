REVIEW REVISE. There is no blocking finding. There are seven advisories, and each has its exact replacement below. The drafts are unchanged at 63e54fd2… (contract), 226fa6fb… (ledger lines) and a23d8fcc… (notes).

**Validator.** I ran it once, in tree mode, against the archive of 5fa90da2 with the round-2 drafts added. Each block was placed exactly once, and the row sits at manifest :224, after T94n.5a's :223. Fills: stamp 2026-12-08T01:51:38Z, `<base>` 5fa90da, `<rounds>` 2, `<chainTip>` as given. The drafts have no `<ruling>` placeholder. Result: exit 0, no violations, 86 warnings. These are the 85 in `accepted-warnings.txt` (4f56f1b4…) plus exactly `~ reqindex: ticket 095n_T94n.5b__credentialed-mcp-egress.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`. There is no `ledger` line and nothing else. The PHASE LOG line is 1,608 bytes as written and 1,632 filled (UTF-8, newline excluded), as notes.md claims.

**Checked and correct at 5fa90da2:**
- **Review 1's blocking fix:** the push is keyed on compiled egress, with AC5's no-grant leg and its mutant.
- **The origin:** every consult carries the start's origin (`run-broker.ts:535`), so none meets T94n.4c's check.
- **Grant isolation:** the tiers keep a server's grant out of `execGrants` (:341–350, :400–407), and literals admit no destination (`policy.ts:167–250`).
- **Versions:** `authority` 0.11.1 is a patch, and the gate passes it over a "none" size. `sdk` 0.16.0 is `signature-changed` on `ComposedRunRequest` only (API report :287–289), and its ranges hold.
- **Census:** no shipped cell configures an MCP server.
- **Landed assertions:** only `compile.test.ts:204–209` moves.
- **Anchors and records:** every other file:line holds, and D-T94-1 gets no repeated note.
- **Host safety:** correct, including `TESTS` after :253–255.
- **Size:** 453 / 951 / 1,268, checkpoint 159 / 334 / 445, stop past 614. The advisories add about 5 comment lines, so the whole stays about 1,270 at 2.8 times, under 1,750. If a move is ever needed, the smallest is still AC2's resume legs to T94n.7.

**Findings:**
1. **Advisory (AC6, draft :168).** AC6 names `credentialCensus` as the leak scan. It is REQ-SEC-447's census tracing bindings to grants (`composed-secret-use.test.ts:166–172`; `composed-broker.test.ts:267–268`), and it reads no value. The value scan is `composed-exec-credential.test.ts:66–75`: records, store files through `scanStoreFiles` (an empty scan counts as a leak), and the stub's bodies and heads. The property is stated correctly; only the tool is wrong. A worker who takes it literally leaves the leak check unasserted, so you may want to raise this to blocking. Replacement 4.
2. **Advisory (deliverable 3, draft :91).** The filter should be a membership test. A preset's routes are copied whole (`compile.ts:288–290`), and `compileBindings` rewrites only the routes a grant's destination matches (`secrets.ts:230–243`). A filter that only asks "does it carry a binding" would keep a preset route naming the model's or `exec`'s binding. `mint` reads the run-wide `bound` map (`client.ts:888–952`), so it would then hand the server that binding's placeholder. Replacement 1.
3. **Advisory (draft :92).** "T94n.4's credential mode decides it" holds only for a permit-verdict route. An ask-verdict bound route takes T94l.1's miss path instead (`broker.ts:559–568`, then `client.ts:305–365`). That path also carries the origin, records its decision and runs the check, and it injects only when the binding pairs (:568). Replacement 2.
4. **Advisory (draft :96).** The open's push must come after the `load`. The broker's `turn` op answers `config_invalid` "no such placement" for a placement it has not loaded (`broker.ts:937–950`), and the `exec` dispatch pushes after its load (:491–508). Replacement 3.
5. **Advisory (draft :100).** These stale comments are not named for rewording:
   - `run-broker.ts:16–24`: "no route: such a placement compiles no egress" and "No admission-time binding is compiled over it";
   - `run-broker.ts:195`: the `openPlacement` doc;
   - `run-broker.ts:400–401`: still describes two tiers;
   - `run-mcp.ts:7–8`: "the mint gives no route";
   - `composed-run.ts:842–843`: the endpoint that only "its exec placement's profile reaches".

   Replacement 5.
6. **Advisory (AC8, draft :195).** AC8 leaves out ADR-337's Revisit trigger: "T94n.5 gives an `mcp-stdio` placement egress, so its dispatch needs the same push" (ADR-337:123). Replacement 6.
7. **Advisory (records).** `ledger-lines.md` § 4 says "No other contract takes a note", but two contracts name T94n.5 for exactly this ticket's push and egress:
   - T94n.1a at :385 and :504 (no notes yet);
   - T94n.1 at :258 and :347. Its 2026-12-04 note already re-pointed this same list.

   Ruling 4 for T94n.5, point 5, says to re-point such references. Replacement 7 adds both notes and replacement 8 updates the Plan extensions list. T94m.2:46 quotes the operator's decision text and stays as it is. My validator run did not include these notes, but a note appended at a contract's end adds no warning.

```
C: «It keeps only the routes those bindings bind (design point 1), so a server whose bound preset has no grant reaches no upstream.» ⇒ «It keeps a route only when its `credential.binding` is the id of one of those bindings (design point 1), a membership test, never a test that some binding is present: a preset's route is copied whole (`compile.ts:288–290`) and `compileBindings` rewrites only the routes a grant's destination matches (`egress/src/secrets.ts:230–243`), so a route naming another placement's binding would otherwise survive and `mint` would give the server that binding's placeholder. So a server whose bound preset has no grant of its own reaches no upstream.»
C: «So the broker injects only past `checkSecretUse`.» ⇒ «So the broker injects only past `checkSecretUse`. A bound route whose loaded verdict is `ask` takes T94l.1's miss path instead (`egress/src/broker.ts:559–568`; `client.ts:305–365`), which carries the same origin, records its decision, runs the same check, and injects only when the permitted binding pairs with the route's.»
C: «**At its open,** `openPlacement` pushes the run's current turn for it» ⇒ «**At its open,** after its `load` (the broker's `turn` op refuses a placement it has not loaded, `egress/src/broker.ts:937–950`), `openPlacement` pushes the run's current turn for it»
C: «(`credentialCensus`, as `composed-secret-use.test.ts:172` and T94l.1's cases scan)» ⇒ «(as `composed-exec-credential.test.ts:66–75` scans: the records, the store's files through `scanStoreFiles`, a scan reading no file counting as a leak, and the stub's bodies and heads), and REQ-SEC-447's census traces each injected binding to its server's grant (`credentialCensus`, as `composed-secret-use.test.ts:166–172`)»
C: «`RunBroker`'s comments at :165–171 and :244–249 are reworded.» ⇒ «`RunBroker`'s comments at :16–24, :165–171, :195, :244–249 and :400–401, `run-mcp.ts`' header (:7–8) and the broker endpoint's comment (`composed-run.ts:842–843`) are reworded.»
C: «and meets ADR-321's Revisit trigger.» ⇒ «and meets ADR-321's Revisit trigger and ADR-337's (:123, an `mcp-stdio` placement's push).»
L: «No other contract takes a note at this insert:» ⇒ «### 4.7 T94n.1a's (`095n_T94n.1a__turn-pushes-and-unanswered-calls.md`), which carries no `> Amended` note yet\n\n```\n> Amended <date>: where this contract (:385, :504) gives T94n.5 an `mcp-stdio` placement's push once it gains egress, at each opening and on a resume at the kept turn's push, read T94n.5b, the run-time insert at chain row 95n of `00_MANIFEST.md` after T94n.5a (`095n_T94n.5b__credentialed-mcp-egress.md`), by the coordinator's ruling 4 for T94n.5 of 2026-12-07 (`2026-12-07-T94n.5-ruling-4.txt`, a gitignored work file, SHA256 `707dbb37f00f9e2a5e2a89a29d061fc05a1e89c4e94c5a362cf1f0d7df19da63`), point 5. Nothing else here changes.\n```\n\n### 4.8 T94n.1's (`095n_T94n.1__hand-over-and-rebuilds.md`), after its note of 2026-12-04\n\n```\n> Amended <date>: where this contract's list of the T94n split's other units (:258) and its ADR's consumers (:347) give T94n.5 an MCP placement's egress with its `turn` push, read T94n.5b, the run-time insert at chain row 95n of `00_MANIFEST.md` after T94n.5a (`095n_T94n.5b__credentialed-mcp-egress.md`), by the coordinator's ruling 4 for T94n.5 of 2026-12-07 (`2026-12-07-T94n.5-ruling-4.txt`, a gitignored work file, SHA256 `707dbb37f00f9e2a5e2a89a29d061fc05a1e89c4e94c5a362cf1f0d7df19da63`), point 5. Nothing else here changes.\n```\n\nNo other contract takes a note at this insert:»
L: «the contracts of T117, T94k.1, T94n.4a, T94m.2, T94l.1 and T94n.4c amendment notes» ⇒ «the contracts of T117, T94k.1, T94n.4a, T94m.2, T94l.1, T94n.4c, T94n.1a and T94n.1 amendment notes»
```

**Operator points:** none. No settled point was re-opened. One note for the coordinator: the drafter START's security list uses the same "`credentialCensus`" wording that finding 1 corrects.

**Writes:** I wrote only inside `/private/tmp/claude-501/s/415467495153/scratchpad/T94n.5b-review-2/`: the archive copy, the `mktemp` shim, the placement script, the validator report and three reference copies. That directory is now deleted, and I wrote nothing anywhere else.