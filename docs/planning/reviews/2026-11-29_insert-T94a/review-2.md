REVIEW REVISE. START and all eleven inputs matched their hashes. Every repository read was `git show`, `ls-tree` or `grep` at e97e058; since 747d98b, T94 changed no cited file outside `sdk`, `tooling/api/report.mjs` and one kernel test.
1. **Blocking: the no-network guard.** T94 landed `packages/sdk/test/no-network.ts`, which makes `http`/`https` `request`/`get`, `net.connect`/`createConnection` and `tls.connect` throw unconditionally, loopback included (:15–27). Draft :339 ("use sdk's guard") therefore breaks deliverable 2's brokered request and the kill case, whose refused-connection checks connect over loopback (`egress/test/sidecar.test.ts:119, :132–137`). AC1 also forks the real entry through the starter (empty env, no `execArgv`), and that entry cannot load a test guard. So ":339 every child… that dials" and AC6 :476 cannot be met. Fix: R1, R2.
2. **Blocking: `egress` will size major, and the draft forbids what follows from it.** The gate compares declarations only. Any change to a declaration's text is `signature-changed`, which is major (`tooling/api/semver.mjs:175–181`), and `BrokerClientDeps` is printed whole (`egress/api/index.api.json:77–95`). So a report seam on `BrokerClientDeps` or `EgressBrokerHandle` takes `egress` from 0.3.0 to 0.4.0 (V7). `sdk` is its only dependent, so its `^0.3.0` peer range has to move. Draft :282 calls the seam "additive" and :372 lists "`sdk`'s dependencies" as unchanged, so the stop rule would fire on a planned bump. Fix: R3, R4.
3. **Advisory: registration order.** T66 kept `contracts` additive by registering revision 2 after every other source, "so no earlier type's printed form changes" (`contracts/src/sources/bodies.ts:544–556`; `schemas.ts:204–264`). Fix: R5. Leaving the schema-ref form to the ADR is fine: `SECRET_EVENT_SCHEMAS` is keyed by kind (`records.ts:42–59`), and T66's ref was a separate export (`context/src/requests.ts:40`).
4. **Advisory: T94's names are now landed.** Fix: R6–R10.
   - :26 still says T94 is being built.
   - :44 says ADR-296 names "what T94a must supply first"; its decision 10 names what the inserts take.
   - :47 says "if T94 added one"; T94 did.
   - :362 says "if T94's export check holds a list". It does: `test/reexports.test.ts:121–165, :195–206` holds decision 3's table exactly.
   - :158 cites `takeImportedSecrets` at :161–175; it is at :162–180, as :211 says.
   - Nothing T94a claims is already in `sdk` at e97e058, and D-T94-1 routes T94a's items exactly as the draft does.
5. **Advisory: the env-import intake and REQ-DX-110.** The custody read went to `keystore` because `sdk` adds no mechanism. The intake's own frame tag, value store and zero-fill still sit in `sdk`'s entry, and `keystore` already lists `env-import` as a C0 secret provider (`config.ts:21–37`). The ADR should record this for REC.2 (R11), unless the coordinator rules the holder into `keystore`.
6. **Advisory: size.** The per-file figures sum to about 1,500, not 1,450 (355+100+60+135+850). With finding 1's loopback guard (about 40) the centre is about 1,540. The 1,750 reading covers that only up to about a 14% overrun, against 17–90% on recent tickets, so the budget is credible only with the cuts. Both cuts are sound: deliverable 4 is separable from 1–3 and 5, and cut 2's cases repeat T59's. Fix: R12, R13.
7. **Advisory: smaller points.** Fix: R14, R15, L1, L2.
   - :280's basis should read "bindings at least 1" as revision 1's.
   - Deliverable 6 never states "no OS keychain". C0 admits only `kek-file` (`keystore/src/config.ts:21–37`).
   - In ledger-lines, `<T94-ADR>` is ADR-296 and `<T94-lines>` is 1,213, from T94's PHASE LOG line.

**Zero-binding record (hunt item 2).** The change from refusal to acceptance is not sized at all, because the gate reads declarations only. It applies only when the report is given, so callers without the report see no change. No landed test or caller asserts that `bind([])` is refused: the only `bind` calls are `egress/test/secret-cases.ts:206` and `fixtures/orchestrator.child.mjs:78`, and :351–358 tests the cap at compile time. Revision 2 is additive under the gate: `export-added`, `payload-version-added` and `schema-added` are minor (`semver.mjs:188–192, :234–236, :266–270`), and revision 1 stays byte-identical. The registry accepts versions `[1, 2]`: `applyKindFields` reads each `<name>.<v>.json` and takes the larger bound (`generate.mjs:249–264`), as it does for `model.call.requested` (`kind-fields.json:86`), and the ledger checks `kind.versions` (`append.ts:455–460`).

**Hunt items 1 and 4.** Review 1's items 1–9 and ruling 1's points are all resolved in the text:
- no grammar change (:209);
- revision 2 with `minItems: 0` on every composed run (:267–270, :296, AC8);
- one broker at a time (:195–197, :243, AC1);
- the intake (:210–215, AC3);
- the cuts (:610–611).

No "binds a credential" wording remains. Host safety holds apart from findings 1 and 7: each test kills only its own children, by pid (:342), and every root is a per-test temp directory (:318, :340).

**Collision with T94b (not mine to fix).** T94b's AC1 import scan admits a `node:` built-in only "in the host port module" (T94b draft :327). T94a's starter imports `node:child_process` (:199) and its reader imports `node:fs` (:300), both under `src/defaults/`. If "the assembly's modules" reach either one, that scan has to admit both. T94b's host-safety scan (:255–260) already admits the reader and does not ban `node:child_process`.

**Records.**
- Chain row 95a goes after row 95 and before row 96.
- The CURRENT STATE edit changes only `nextTicket` (T95 to T94a) and `updatedAt`.
- The PHASE LOG line is 1,694 B filled (under 2 KiB), on T94's close, with chainTip `stevenvitali/heniochos-spec1-t94`.
- T94's amendment note matches ADR-296 and D-T94-1 and cites both T94 rulings.
- The five later-contract notes cover every contract from row 96 on that names SD-182 or SD-200 (grep at e97e058).
- The accepted-warning line matches the validator's output.
- Validator, tree mode, on an e97e058 archive with every block applied: 0 violations and 49 warnings, which are the 48 accepted lines plus the new reqindex line. The `nextTicket` warning is gone.

Operator-only points: none. Writes: none in the repository, the drafts or the scratchpad root. One `mktemp -d` directory under the scratchpad held the archive and both reports, with TMPDIR and `--json` inside it; it is now deleted. Python ran only as `python3 -I -B`.
```
R1 «Every test file, and every child a test forks that dials, loads a no-network guard first. Use sdk's guard if T94 landed one; otherwise this ticket adds one in egress's form (`egress/test/no-network.ts:1–8`).» ⇒ «Every new test file loads a no-network guard first. T94's guard (`packages/sdk/test/no-network.ts`) refuses every connection, loopback included, so the files whose tests connect to the broker's listener load a second guard this ticket adds in egress's form, which admits loopback IP literals only (`egress/test/no-network.ts:1–8`). The sidecar child is the real entry under the spawn-environment options and loads no test guard; its only dial is the broker's, to a loaded route that names the loopback stub by IP literal.»
R2 «  - Every root is temporary, and every dialling child loads the no-network guard.» ⇒ «  - Every root is temporary, every new test file loads a no-network guard, and the sidecar's only dial is to the loopback stub its loaded route names.»
R3 «`bind` records revision 2 when its client is given the report through one additive seam; the ADR names the seam.» ⇒ «`bind` records revision 2 when its client is given the report through one seam the ADR names. The gate sizes a new member of `BrokerClientDeps` or `EgressBrokerHandle` `signature-changed` (`tooling/api/semver.mjs:175–181`), so `egress` likely moves 0.3.0 to 0.4.0, and `sdk`'s `egress` peer range follows.»
R4 «     - `sdk`'s dependencies;» ⇒ «     - `sdk`'s dependency edges; its `egress` and `keystore` peer ranges follow the versions the gate sizes;»
R5 «- **Semver.** The likely verdict is additive, as T66's 0.29.2 was,» ⇒ «- **Semver.** Both new sources are registered after every other source in `schemaSources` (`contracts/src/schemas.ts:204–264`), as T66's revision 2 is, so no earlier type's printed form changes (`sources/bodies.ts:544–556`). The likely verdict is additive, as T66's 0.29.2 was,»
R6 «This ticket was inserted at run time after T94, which is being built as this contract is written. Its code citations are at 747d98b, T93b's close; T94's names are cited from the descriptions in T94's rulings 1 and 2, not from landed code.» ⇒ «This ticket was inserted at run time on T94's close (e97e058). Its code citations were drafted at 747d98b, T93b's close, and hold at e97e058, where T94 changed no cited file outside `sdk`; T94's names are ADR-296's.»
R7 «  - T94's ADR for SD-164's surface half. It names the `sdk` re-export surface, the default compositions' assembly and what T94a must supply first, and classes each `sdk` export for its AC1;» ⇒ «  - ADR-296, T94's ADR for SD-164's surface half: decision 1's namespaces, decision 3's export classes and decision 10, what the inserts take from T94's surface;»
R8 «  - sdk's test conventions after T94: a no-network module, if T94 added one;» ⇒ «  - sdk's test conventions after T94: `test/no-network.ts`, which every new sdk test file imports first and which refuses every connection, loopback included;»
R9 «Each new `sdk` export is classed for T94's AC1 in the form T94's ADR names. If T94's export check holds a list, this ticket adds its exports to it.» ⇒ «Each new `sdk` export is classed in ADR-296 decision 3's table: the starter and the reader, with their types, as assembly code, and the placement table as definition data. T94's no-mechanism check holds that table exactly (`test/reexports.test.ts:121–165, :195–206`), so this ticket adds its exports to the `DATA` and `ASSEMBLY` sets, and its ADR lists them.»
R10 «`takeImportedSecrets` (:161–175)» ⇒ «`takeImportedSecrets` (:162–180)»
R11 «and its lower-assurance reading (S4:346, S4:969);» ⇒ «its lower-assurance reading (S4:346, S4:969), and why it adds no mechanism to `sdk` (REQ-DX-110) beside `keystore`'s `env-import` provider (`config.ts:21–37`), for REC.2;»
R12 «This contract's figures give about 1,300 to 1,600 changed lines raw, with a centre near 1,450.» ⇒ «This contract's figures give about 1,350 to 1,700 changed lines raw, with a centre near 1,540, the loopback guard (deliverable 6, about 40) included.»
R13 «That covers the centre only below an overrun of about 20%.» ⇒ «That covers the centre only below an overrun of about 14%, so the first cut is likely.»
R14 «and its report in place of "the custody report (S4:1007) is T94's (D-T32-5)".» ⇒ «and its report in place of "the custody report (S4:1007) is T94's (D-T32-5)", and to read "bindings at least 1" as revision 1's.»
R15 «**No real home, environment or policy files.**» ⇒ «**No real home, environment, policy files or OS keychain.** Custody's provider is `kek-file`, the only one C0 admits (`keystore/src/config.ts:21–37`).»
L:L1 «<T94-ADR> names the seam» ⇒ «ADR-296 names the seam»
L:L2 «about <T94-lines> lines» ⇒ «about 1,213 lines»
```