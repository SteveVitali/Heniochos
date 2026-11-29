REVIEW REVISE. All ten inputs matched their hashes; every repository read was at 747d98b.

1. **Blocking. Ruling 0 point 3's second half rests on a false premise.** At `custody.ts:183`, `NAME` is `/^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u`, and `_` is in its class. Every `SECRET_NAME_PATTERN` name (`vocabulary.ts:49`) matches it, `PROVIDER_API_KEY` included (tested with python). T32's own test already stores `provider-key` (`sidecar.test.ts:283`). No test can fail before a "widening" (BM-TEST-01). Change:
   - delete ":183), which admits no `_`" at :88;
   - :194–196 → "Custody's grammar already admits every `SecretRef` name (`custody.ts:183`; `vocabulary.ts:49`). No grammar change. A test puts and resolves `PROVIDER_API_KEY` through the sidecar.";
   - drop "and its/the name grammar" at :325, :337 and :453, and "custody's secret names admit `SecretRef`'s grammar" at ledger-lines :28;
   - the coordinator amends ruling 0 point 3.
2. **Blocking. The draft predates ruling 2.**
   - Fix :36 (add ruling 2, `38e8e59c…`, and ruling 0, `eef1caf8…`), :41 ("the census entries"), :44, :319–322 (drop krn-224's conversion; "AC5's digest half, REQ-KRN-231 whole, REQ-DX-330 as a part, SD-164's surface half"), :365 and :527 (the census is T94g's), and :374 (T94g also holds the census).
   - :444 → "krn-224's `sdk` reading is as T94 left it (pending; ruling 2)", with the same change in AC10 at :478.
   - In ledger-lines, rewrite :28's T94-landed sentence and :55's keep list to match ruling 2's "T94 KEEPS". Add to :57 T94b's implementation digests and SD-164's assembly half, to :58 T94c's instance producers (REQ-RUN-216), and to :62 T94g's census, mutants, list-against-census check, krn-224's conversion and the closing of REQ-DX-330. Cite ruling 2 in :55.
3. **Blocking. The entry hosts one broker for the child's life.** `serveBroker` serves one run's listener (`broker.ts:812–814`). A client's `close()` sends `stop`, which ends the module (`client.ts:696–701`; `broker.ts:1018–1063`), while custody lives on as the supervisor's role. The next run's, or a resumed run's, `connectBroker` would then wait forever: its `send` has no timeout (`client.ts:278–290`). Change :182 → "When its broker module closes while the channel stands, the entry serves a fresh `serveBroker` on that channel, one run's listener at a time (frames carry no run id). It exits only when the channel goes." Add to deliverable 2 and AC1: "two brokers connect in turn over the one child, with custody open and its pid unchanged". The ADR records the one-run-at-a-time limit for T94c and REC.2.
4. **Blocking. Orphans and double claims against T94b's draft.**
   - (a) T94b hands the imported secrets' values "to the broker's `env-import` custody in T94a's sidecar" (T94b :181, :296). It stops if T94a's starter gives no input for those values, no custody generation or no token check (:227). T94a has none of these, and its `deps.secrets` is custody's read only (S4:346, S4:969; `environment.ts:162–166`).
   - (b) T94a :242 says T94b re-checks the placement table, but T94b holds no such item.
   - (c) The reader imports `node:fs` under `src/defaults/` (the `fsCensus` form patches it, `fakes.ts:173–205`), but T94b's scan admits `node:fs` only in the host-port module (T94b :207).
   - (d) T94a :372 gives `brokeredHandle` and `admitCredentialHandle` to T94c, while T94b :194 proposes them for itself.
   - Change: the coordinator routes (a). Proposed: an env-import intake in deliverable 1. The starter passes the taken values to the entry in frames before the first `bind`, and the entry's `SecretSource` answers them with custody `env-import`. Add a matching allowance at :337–338.
   - :187 → "the starter returns the child, its pid, a loss signal and a stop. The generation and token check are the keystore port's `mac` (`sidecar.test.ts:414–418`), which T94b binds."
   - :242 → "T94c's composed REQ-SEC-521 check (D-T59-5) re-checks the table".
   - T94b :207 admits the reader's module. (d) is aligned once the coordinator rules it.
5. **Blocking (ruling 0 point 4).**
   - :297 adds "at `admit` (`admit.ts:398–402`), with an operator file present, as D-T64a-1's widening cell". The rule is at `policy.ts:760–772`; the cited :640–672 is the preset branch.
   - :162 and :356 → "T94a meets D-T64a-1's widening cell with a widening user-scope file (ruling 0). The workspace-or-project-layer clause (T64 AC8) and the rest stay T94c's."
   - :373 drops the widening cell. Add the same wording to AC9.
6. **Blocking (ruling 0 points 1 and 2).**
   - :272 and :373: "every composed run that binds a credential (ruling 0, point 1)".
   - :352: the split is ruling 0's.
   - :536 → "...is T94c's by the coordinator's ruling 0 for T94a (`2026-11-28-T94a-ruling-0.txt`, SHA256 `eef1caf8…`)".
   - :456 adds "and the reading that a run binding no credential states no custody report, for REC.2".
   - :533–535 cite ruling 0.
   - Fill ledger-lines :9 and :28 `<D-T32-5 ruling>` with ruling 0's citation.
7. **Advisory. The bound.** `bound.mjs:5, :208` counts 6 bytes per code point, so one 4,096-character root costs 24,576 B. Two roots plus revision 1's 50,926 B come to about 100 KB, and three roots cannot fit at any bindings cap. :252 → "at most two roots (keystore and custody, `custody.ts:106`), each path capped as the ADR names, with bounded evidence", before :255's lower-cap fallback.
8. **Advisory.**
   - :192: `bind` maps only `custody_locked` (`broker.ts:946–948`); say "refuses `custody_locked`".
   - :261: `SECRET_EVENT_SCHEMAS` is keyed by kind; say "a revision-2 schema ref beside it (the ADR names the form)". Also update the `kind-fields.json` basis ("is T94's").
   - :62 and :540: cite S4:315; S4:316 is blank.
   - :284: an absent operator file lifts the operator's ceiling on user grants (`policy.ts:763–766`). The reader's output names each absent layer, and the ADR records it.
9. **Advisory. Feasibility.** The draft's own per-file figures sum to about 1,325. Findings 3 and 4(a) add about 140, giving roughly 1,450–1,500, which holds only below a 20% overrun. The first cut (deliverable 4, about 300) would push T94c, at about 1,300, to about 1,600. Change :564 to "to T94c, or to an insert of its own, by ruling", and add a second cut: the placement checks that repeat T59's cases (about 120), moved to T94c's composed check.

**Spec fidelity.** REQ-DX-110, §12.6, REQ-SEC-418, REQ-SEC-521's six components, S4:314, S4:890, S4:1007 and S3:545 match the ACs. The rows' how-to-verify texts read correctly with ruling 0 and findings 1, 5 and 6 applied. Revision 2 is additive in T66's form, and `contracts` has no dependent at risk; no package depends on `egress` or `keystore` at 747d98b.

**Validator.** Tree mode, run on a copy of 747d98b with the drafts applied and placeholders stamped: 0 violations, 50 warnings against the base's 48.
- The new `reqindex` warning on 095a matches ledger-lines §7's accepted-warning line exactly.
- `LEDGER nextTicket 'T94a' is not the lowest chain row that has not landed ('T94')` arises only because T94 has not landed.
- The PHASE LOG line is 1,562 bytes stamped.

**Operator only.** Ruling 0 point 2 narrows S4:1007 ("so every run states the custody its content and credentials had") and D-T32-5's "every composed run": a run that binds no credential states nothing, though its content keys are in custody. The operator decides whether that narrowing is accepted, or whether the header-group form, a breaking `contracts` change, is wanted.

**Writes.** None in the repository. One `mktemp -d` directory under the scratchpad held the copies and reports, with TMPDIR and `--json` inside it, and is deleted.