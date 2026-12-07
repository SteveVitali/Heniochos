# T94n.4b: drafter notes

Drafted from T94n.4's committed contract and its landed code at dd1f59e1 (T94n.4's close, PR #151), with T94n.4a's frozen final drafts as its stub (`BUILD/inserts/T94n.4a/final/`: the contract `af3e54bf2c72091de2ff044d13c7c2cd3708e97a0ea3b345d6607747f9930111`, `ledger-lines.md` `47b9e944ce4a5527fd196fc1699d43a268e7f4a1b01fea27f2bfbd21e81941ec`, `notes.md` `e408e425642a400352b68ad27e626638d290bec92c661c32a444cc3e8345faa1`; committed at 703807b0). Every repository read was `git show dd1f59e1:<path>`, `ls-tree` or `grep` at dd1f59e1. Every work file was re-hashed before it was read, and each matched its START hash (the T94n.4a final files and ruling 6 for T94n.4a matched the coordinator's note).

**Revised at T94n.4a's close** (rulings 2 and 3 for T94n.4b, `77aac22c…4c89` and `93f6e193…acdbc`, each re-hashed and matching). Review 1's 22 replacements were applied by the coordinator (`r1-applied/`: contract `dfdcc080…9b50`, ledger-lines `f7318075…7347532`, notes `008219f9…84f3d5`, each re-hashed and equal to the drafts before this revision). This revision re-anchors over T94n.4a's landed code at 4507151d (close, PR #152; change bccc6ad7 on its insert 703807b0): every repository read in it was `git show 4507151d:<path>`, `ls-tree` or `grep` at 4507151d (with `show` at dd1f59e1 to compare a file). Review 1 (`8bc6aaa0…9c37`), ruling 1 for T94n.4b (`a691a3a5…34fd`), worker ruling 1 for T94n.4a (`4dbb69e1…1a90`) and `plan-r2.md` (`3df3e0fe…67b`) were re-hashed before reading, and each matched. No [T94n.4a] mark remains: each such claim was read at 4507151d. Of the files this draft cites, T94n.4a changed only `contracts`' `src/sources/authority.ts` (appended), `src/schemas.ts` and `api/admissions.json`, `authority`'s `src/kinds.ts`, `src/continuation.ts`, `src/grants.ts` and `src/admit.ts`, `kind-fields.json` line 8, and `sdk`'s `test/live-safety.test.ts`, `test/engine-held-answer.test.ts` (a case inserted at :694–807), `test/broker-support.ts` and `test/composed-egress.test.ts` (one comment line each), and the records `00_MANIFEST.md` (its row :218 and Plan extensions line :3229), `LEDGER.md` and `DEFERRALS.md` (D-T94-1's insert note, D-T94j-2's and D-T94n.2b-1's notes, and D-T94n.4a-1); § 4, § 5 and § 7 give the new anchors. Every other cited code anchor reads the same at both commits.

## 1. The choices

1. **The scope is worker ruling 1 for T94n.4's point 3, whole,** plus the stand-in's removal (point 5) and the five dropped readings. Nothing of (a2) is re-opened: the record form, the hook's place, the writer, single use, the retry and the resume are ruling 3's design point 2 as T94n.4's contract gave them, and review 1's fixes are ruling 4's.
2. **The request authorization's second user is `egress`** (contract deliverable 3; § 6 below gives the finding). The decider permits a model-route consult only when the `request` answer's authorization binds the consult's own `credential.binding` and `credential.request`. This is the one departure from T94n.4's reviewed form, and it is the coordinator's point 1.
3. **`decision-recorded@2` is made current** in T94n.4a's landed revision table (`kinds.ts:101–103`, read at :119–123). T94n.4's text had it not current and passing by the prior-revision branches; both hold, but the table exists now and `kind-fields.json` registers `[1, 2]`, so "current" is the honest reading of REQ-ARCH-815. Point 2.
4. **The request judgment is a new internal entry in `decide.ts`,** not `decideEffect`. `decideEffect` would apply the budget step (`decide.ts:326–331`), so a run whose budget is spent would have its model requests denied in the hook before the lease gate refuses them. That would move `composed-interrupt.test.ts`' re-issues off `budget_exhausted`. T94n.4's text already said "the run's current grant view, floor and forbids", so the entry takes exactly the floor, the forbids and the match (`judge`/`combine`, :195–261).
5. **The request decision never asks, recorded as basis `no-approver`.** It reuses `evaluate`'s own rule for an ask no approver can answer (:382–388), so no new basis or code is reserved. A model request is a `model` family record (REQ-RUN-318), not a gate effect, so it has no approval continuation.
6. **`RunBroker.modelBinding()` goes, replaced by `modelRoute()`.** The hook needs the requirement (the secret's name and the route's upstream host and port), which `modelBinding()` does not give. The request check takes its binding from the consult, so it needs no `RunBroker` binding source; it compares the consult's placement with `modelRoute()`'s, which fails closed.
7. **`runEgress` owns the request dependency.** `RunEgressInputs.use.request` (`run-egress.ts:76–77`, :195) is removed with the stand-in, so nothing outside `runEgress` can answer the decider's `request`. This is the structural half of "no path that permits a model-route consult unchecked".
8. **A superseded authorization is retired through `consume`,** so the point itself refuses it, not only the table.
9. **The ACs are renumbered for this ticket** (T94n.4's AC3 → AC1; new AC2, `egress`; AC4 → AC3; AC5 → AC4; new AC5, the stand-in's removal; AC7's model part → AC6; AC8's changes → AC7; AC9 → AC8; AC10 → AC9). The amendment note on T94n.4's contract gives the map.
10. **No mutant runs against the resumed case** (deliverable 8). Its upstream is the real preset's, and a broken check there would dial it from the sidecar child, where the test's loopback guard does not reach. Each mutant that would permit there is killed on AC3's loopback route.

## 2. The seams beside T94n.4's landed code (re-anchored at dd1f59e1; each the same at 4507151d but the `TESTS` row)

| T94n.4's reviewed anchor (at 04c139b3) | landed at dd1f59e1 | used here for |
|---|---|---|
| `EgressRequestFacts` :196–204 | :197–207, `credential?` at :205–206 | the consult's binding and digest |
| the body read :569–573, `credentialPlan` :575, the lease gate :585 | the lease gate :581–584, `unused` :586–591, the credential consult :593–605, `credentialPlan` :606 | where the request check answers |
| `SecretUseDeciderDeps` :173–193 | :173–204, `request` :198–203 | deliverable 3's answer type |
| `createSecretUseDecider` :228–285 | the credential consult :234–286 | deliverable 3's comparison |
| `run-egress.ts` `foldPresented` :218–232 | :233–300, pass-by :263–267 | a reader that passes the record by |
| — | `modelRouteStandIn` :88–99; `RunEgressInputs.use` :76–77; the decider's deps :187–196 | removed |
| `RunBroker.fingerprints` :130–131 | :131; `modelBinding` :132–133, :452–454 | replaced by `modelRoute()` |
| `composed-run.ts` the hook :664–682, :1574; `runEgress` :1220–1239 | `named` :664–667, the hook :678–681, `named.bind` :1576; `runEgress` :1220–1240, the stand-in :1237–1238, import :174 | the hook's decision; the stand-in's removal |
| `run-flow.ts` `byCall` :265, :447, :501; `check` :512–540 | the same | the request check |
| `run-decide.ts` `RunDecisions` :43–56, `runDecisions` :97–140 | :43–55, :97–155 | `decisions.requests` |
| `live-safety.test.ts` T94n.3's last at :242 | T94n.4's last at :244 (`composed-exec-credential.test.ts`); at 4507151d, T94n.4a's comment and entry follow it (:245–246) | `TESTS` |

`authority`, `contracts`, `model` and `effects` did not move in T94n.4, so their anchors are T94n.4's own, re-read here (`point.ts:92–109`, :164–171, :399–415, :594; `secret.ts:20–96`; `census.ts:34–38`, :127–133; `stage.ts:381–393`; `fold.ts:80–93`; `model/client.ts:152–153`, :575–584). Of these, T94n.4a moved `kinds.ts` and `continuation.ts`, whose anchors § 4 gives at 4507151d.

T94n.4's new test files: `egress/test/credential-consult.test.ts` (AC1, 5 cases), `egress/test/secret-use.test.ts`' credential-mode block (:184–260), `sdk/test/composed-exec-credential.test.ts`, and `sdk/test/run-egress.test.ts`' pass-by (:67–101) and stand-in (:103–143) cases. The stand-in's case is replaced here; the others stand, with the one stub call-site change at `secret-use.test.ts:221–224`.

## 3. Where the landed code departs from T94n.4's reviewed text

1. **The interim stand-in and `RunBroker.modelBinding()`** (worker ruling 1, point 5; ADR-346 decision 5). Not in the reviewed text. Removed here.
2. **The request dependency is an input.** The reviewed text kept the table and the check inside `RunEgress`. The landed `runEgress` takes `use.request` from its caller (`run-egress.ts:76–77`, :195), which `composed-run.ts:1238` fills with the stand-in. Deliverable 4 removes the input and builds the dependency inside `runEgress`.
3. **The consult sits after the lease gate** (review 1's fix, ruling 4), so the reviewed anchors moved (§ 2). No behaviour departs.
4. **The checkpoint was not green alone.** T94n.4's checkpoint (the `exec` check) failed `composed-lease`' five cases, because the consult reached the model route before any `request` was bound (worker ruling 1, point 1). This draft's checkpoint is the part layer only, which no `sdk` code reads, so the stand-in keeps the model route answered until the binding replaces it in one step.
5. **No landed assertion changed in T94n.4** (its AC8): the stand-in records nothing. Deliverable 6's three expected changes are re-read here at the same lines.

## 4. The seams beside T94n.4a's landed code (4507151d)

Each read at T94n.4a's close (PR #152; ADR-348), against its final drafts' § 7, "For T94n.4b's drafter", which it matches:

| seam | landed at 4507151d | this draft |
|---|---|---|
| registration | `GrantIssuedV2Schema` and `grantIssuedRevisionSources` (`sources/authority.ts:1065–1088`), then `issuedRevisionSources`, after `keystoreRecordSources`, in `SchemaSources` (`schemas.ts:221–223`) and `schemaSources` (:290–292), imported at :15 and :22 | `requestDecisionSources` after both, in both places |
| `api/admissions.json` | `GrantIssuedV2` :200 and `IssuedR2` :239, each with its revision 1's users and use, in name order | `DecisionRecordedV2` after `DecisionRecorded` (:118) with its users and use; `RequestAuthorization` in name order (§ 6) |
| `contracts` | 0.35.4 → 0.35.5, `export-added` | 0.35.5 → 0.35.6, `export-added` |
| `authority` | 0.9.0 → 0.9.1, a patch, its API report unchanged but for the version (ADR-348 decision 9) | 0.9.1 → 0.10.0; `sdk`'s range `^0.10.0` |
| `egress`, `sdk` | 0.5.0 and 0.15.0, unchanged with their ranges | 0.6.0; `sdk` 0.15.0 as the gate sizes it, ranges `^0.10.0` and `^0.6.0` |
| `TESTS` | `"test/composed-default-ask.test.ts"` at `live-safety.test.ts:246`, under its comment :245 | after it, under a T94n.4b comment |
| `kind-fields.json` | line 8 (`authority.grant.issued` `[1, 2]`, its basis naming revision 2); line 7 `[1]` | line 7 (`authority.decision.recorded` `[1, 2]`), its basis extended in line 8's form |
| `currentRevision` | `GRANT_ISSUED_V2` (`kinds.ts:91–100`) in the internal `REVISIONS` table (:101–103), read at :119–123; `grantIssuedV2Draft` :289–295 | the table gains `decision-recorded@2` (point 2); the draft builder takes `grantIssuedV2Draft`'s form |
| `foldRun` | :317–373: prior revision :319–325; decisions with `subject: "effect"` and an approval only (:333), keeping an ask's origin, basis and grant ids (:336–343) | passed by on `subject` |
| the broker-record fold | :363–372: `egress.request.decided` at its committed schema (`EGRESS_DECIDED_SCHEMA` :107–110), with `verdict: "ask"` and an approval only | another kind; the model route's broker records are passed by too (no ask) |
| `foldJournal` | :374–405, over the authority journal (:416–419); no `key`, nothing (:376–379); `revised` for `grant-issued@2` (:394–396) | never reads the run's stream, where the record lands |
| stage B's coverage | `covered` :520–551, over `asks` and `brokered` only | never met: a model request has no approval |
| the ceiling | `admit.ts` `check` :632–680: decision 1's own grant judged with the ceiling (:652–659, :672), kept for the run (:616–617, :660–666, :678–680); a revocation never refused (:634–637) | never met: a request decision changes no grant (contract deliverable 2) |
| `grants.ts` | `mintDefault` :507 (decision 1's mint) | never reached |
| the stand-in | neither read nor changed | removed |
| the ADR | ADR-348 | ADR-349 |

**Others named here:**
- **D-T94n.4a-1** (`DEFERRALS.md:540` at 4507151d), 12 readings. Where this draft meets it: reading (2), the not-reloaded case owed to T94n.7, beside this draft's reading 6 and AC4's resumed case (the checkpoint's cut candidate, to T94n.7); reading (4), the broker matching decision 1's grant with no consult and no decision record, is on the `exec` placement only, never the model route; reading (12), the ceiling, is never met. No note is added to it.
- **T94n.4a's landed text against its final drafts:** the ceiling's fix (worker ruling 1 for T94n.4a; ADR-348 decision 4) and the not-reloaded case's cut to T94n.7 (ADR-348 decision 10). Neither moves a seam above.
- **The final drafts' four changes** (the coordinator's note; ruling 6 for T94n.4a): the decisions pin `5d44199c…7797`, the retry under the same approval id, the reviews path's date form, and the checkpoint's two cut candidates. None moves a seam above. This draft takes the reviews path's date form, and cites the decisions file at `5d44199c…7797` too.

## 5. The readers of a `model-request` record (evidence)

| reader | at 4507151d | why it passes the record by |
|---|---|---|
| `continuation.ts` `foldRun` | prior revision :319–325; decision :333 | revision 2 current (point 2): `subject !== "effect"` at :333. Were it not current: no `approval`, so nothing is marked prior |
| T94n.4a's broker-record fold | :363–372, `egress.request.decided` asks only | another kind |
| T94n.4a's `foldJournal` | :374–405, over the authority journal (:416–419) | never reads the run's stream; and no `key` (:376–379) |
| T94n.4a's stage B coverage | `covered` :520–551 | reads `asks` and `brokered` only, which the record never enters |
| `kinds.ts` `checkAuthorityBody` | :195–251 | its bases are `authority.basis@1` values (`no-approver` among them); the kind's `slots` are empty (:159–163) |
| T94n.4a's ceiling (`admit.ts`) | `check` :632–680 | judges grant-set changes only; the request decision makes none |
| `stage.ts` `fold` (unchanged by T94n.4a) | :381–390, :393 | as `foldRun`, and no `operation` |
| `mediator.ts` | :202–206 | reads requests and resolutions only |
| `revalidate.ts` | :49, :118–122 | names the kind only as a reason's schema |
| `census.ts` | `isDecision` :34–38; `recompute` :131 | `subject: "effect"` only |
| `effects/src/fold.ts` | :81–84 | no effect scope |
| `effects/src/gate.ts` | :489–501 | only the gate's own decide group; the hook appends on the run's writer |
| `sdk` `foldPresented` | :251–255 | no effect scope |
| `composed-engine.ts` | :279–286 | matches by approval id; none |
| `testkit/src/authorization.ts` | :167 | the stand-in point's own schemas; it never drafts revision 2 |
| `ledger/src/append.ts` | :455–460 | refuses an unregistered version, hence `kind-fields.json:7` |

**The landed assertions, re-confirmed at 4507151d** (contract deliverable 6). Deliverable 6's three expected changes and the call-site change read the same lines, in files T94n.4a did not change. Of the files it did change:
- `engine-held-answer.test.ts`: T94n.4a's asymmetry case is inserted at :694–807, so T94n.4's `mine` sequence (by effect or placement) moved from :766–779 to :880–893. The asymmetry case reads decisions after its takeover by `origin: "egress"` (:797–801), and otherwise the authority journal (:782–792) and `egress.request.decided` asks (:802–806). Its world is `brokerWorld`'s (`composed-support.ts`' `SECRET_USE` grant for the model route, :605), so its resumed run's model requests are permitted in the hook and sent by its scripted transport (`k.script`, :730 and :761), never posted on a model route.
- `composed-default-ask.test.ts` (new): `egressDecisions` reads by `origin: "egress"` (:141–147, at :196–199); its AC7 scan reads `egress.request.decided`'s `binding` (:208–210) and the tool key's value, which no `model-request` record holds; its other reads are of the authority journal (:185–191, :249–255).
- `composed-egress.test.ts` and `broker-support.ts`: one comment line each (:6 and :96); `composed-egress.test.ts:58–61` is unchanged.
- `authority/test/default-ask.test.ts` (new) builds no model request; its one decision mention (:269) is an issuance fixture's reference.

## 6. The finding: the request authorization under the entry rule (REQ-DX-113)

- **The rule.** "A type or schema enters `contracts` only if two packages without a dependency between them both use it in a seam, a ledger payload, a document or a process-boundary message" (spec :4473, REQ-DX-113, T6's). `tooling/api/census.mjs` `checkEntryRule` (:91–139, the findings at :128–131) finds `admission-one-user` or `admission-users-dependent` otherwise. It runs in LV-11 (`tooling/lv11/registry.mjs:172`) and in `pnpm test:tooling` (`tooling/test/census.test.mjs:174`), both in the gate.
- **The gap in T94n.4's text.** `request-authorization@1` is minted and verified by `authority`, and held between them by `sdk`'s table. It is never recorded, and it never crosses the broker channel (T94n.4's own note for T94n.8). `sdk` depends on `authority` (`package-graph.csv` row 52), so with those two users alone the row is red. T94n.4's text did not name an admission row. T94n.4a's revision rows take their revision 1's users, but `RequestAuthorization` has no revision 1, and borrowing `Authorization`'s users (`authority`, `sandbox`, `kernel`, `admissions.json:33`) would be false.
- **The drafted answer.** `egress`' decider, the model route's enforcement point, receives the authorization in its `request` answer and permits only when its `binding` and `request.digest` are the consult's own. `egress` and `authority` depend only on `contracts` (rows 19 and 20), so the row `["authority", "egress", "sdk"]`, `seam`, passes. This mirrors `Authorization`, which reaches the sandbox core's enforcement point. The comparison is defense in depth (`verify` binds the same facts), and AC2 shows it with a mutant. The cost is `egress` 0.6.0 (`signature-changed` on `SecretUseDeciderDeps` alone), the coordinator's to approve as ruling 3 for T94n.4 approved 0.5.0, and about 44 lines at the earlier prices.
- **The alternative.** `RequestAuthorization` is `authority`'s own exported type, and `contracts` adds only `decision-recorded@2`. `egress` does not move, and the whole is about 788 (about 1,655 at 2.1 times). It departs from (a2)'s "an additive `contracts` body plus `decision-recorded@2`", so it is the operator's.
- **Not taken:** recording the authorization in `decision-recorded@2` to make `trace` a user. Its digest is the plain `sha256`, which a record may not hold (REQ-RUN-208, spec :1493).

## 7. The rows, one by one

| row or record | at 4507151d | at this insert (coordinator) | at T94n.4b's close (worker) |
|---|---|---|---|
| D-T70-3 | OPEN; notes of 2026-12-02 (×2) and 2026-12-07 (×2): the `exec` route checked, the model route owed to T94n.4b | note: the model route's check is T94n.4b's | note: the model route checked; the leg stays T104's |
| D-T94l.1-1 | OPEN; reading (5) ended for the `exec` placement (2026-12-07 T94n.4) | note: reading (5)'s model half is T94n.4b's | note: reading (5) ended; stays OPEN for REC.2 |
| D-T94-1 | OPEN; T94n.4 landed and moved, and T94n.4a inserted (both 2026-12-07; its last note is T94n.4a's insert note) | note: T94n.4b inserted, its REQ-DX-110 part | note: what landed; the closes stay T94o's |
| D-T94n.4-1 | OPEN, opened 2026-12-07; reading (7), the stand-in "until T94n.4b" | note: reading (7) ends with T94n.4b | note: reading (7) ended; stays OPEN for REC.2 |
| D-T94n.4b-1 | — | none opened at the insert | opened, kind D, REC.2: the nine readings |
| D-T59-5 | OPEN (T94n.8's handle) | none | none |
| D-T94n-1, D-T94n.2a-1 | OPEN (the resume's rules) | none; kept by AC4 | none |
| D-T94j-2, D-T94n.2b-1, D-T94n.4a-1 | T94n.4a's notes and its REC.2 row (`DEFERRALS.md:540`, 12 readings; reading (2) owed to T94n.7) | none | none |
| T94n.4's contract | no note | the moved clauses to T94n.4b | — |
| T104's contract | :88 (2026-12-07) reads T94n.4 for the model route's check | corrected to T94n.4b | — |
| T94l.1's contract | :490 (2026-12-07) reads T94n.4 "with the model route's request-bound authorization" | corrected: T94n.4 for the `exec` check, T94n.4b for the model route | — |
| T94n.4a's contract | :77, "T94n.4b's revision 2 follows this ticket" | holds; no note | — |

Each note repeats no landed note: the T94n.4 notes of 2026-12-07 on D-T70-3, D-T94l.1-1 and D-T94-1 name T94n.4b as owed, T94n.4a's insert note on D-T94-1 does not name T94n.4b, and this insert's notes name its file and the ruling that placed it. D-T70-3, D-T94l.1-1 and D-T94n.4-1 read the same at 4507151d as at dd1f59e1.

## 8. Size by file

At the earlier prices (an `sdk` case about 46, a part's case about 40, a mutant about 15 to 20; removed lines counted), at 1.7 times and at 2.1 times:

| file group | earlier | 1.7× | 2.1× |
|---|---|---|---|
| `contracts` sources, admissions, `kind-fields.json` | 62 | 105 | 130 |
| `contracts` cases | 30 | 51 | 63 |
| `authority` `src/` (`point.ts` 60, `decide.ts` 15, `kinds.ts` 10, `secret.ts` 20, `index.ts` 5) | 110 | 187 | 231 |
| `authority` cases | 125 | 213 | 263 |
| `egress` `src/` | 6 | 10 | 13 |
| `egress` cases | 38 | 65 | 80 |
| `sdk` `src/defaults/` | 106 | 180 | 223 |
| `sdk` cases and support (AC3 to AC6, review 1's two, deliverable 6) | 358 | 609 | 752 |
| versions, ranges, `TESTS`, shared lines | 10 | 17 | 21 |
| **total** | **845** | **1,437** | **1,775** |

- **At the landed rates** (re-priced at T94n.4a's close, ruling 3 for T94n.4b, point 3). T94n.4a landed at about 1.54 times the price of what it kept (1,300 against about 846 after its cut; `docs/build/pr/T94n.4a.md` § Size), and T94n.4 at about 2.1. The earlier prices are unchanged: T94n.4a's landing moves no line of this draft's pricing, since the revision table and the registration slot it leaves are priced as additions here (`kinds.ts` 10, registration 7). The whole is about 1,301 at 1.54 times, about 1,437 at 1.7 and about 1,775 at 2.1.
- **The checkpoint:** `contracts` and `authority` with their cases, about 327 (about 504 at 1.54 times, about 556 at 1.7 and about 687 at 2.1). The stop-past figure is 1,750 × 327 / 845, about 677. At 1.54 or 1.7 times the checkpoint measures under it and the work goes on; at 2.1 times it measures past it, so the PLAN-CHECK comes at the checkpoint, where AC4's resumed case is the candidate, as ruling 1 for T94n.4b (point 6) gives it.
- **At 2.1 times the middle passes 1,750 by about 25.** The smallest move that leaves the model route checked is AC4's resumed case (about 46; about 97 at 2.1 times), to T94n.7: the whole would be about 799, about 1,678 at 2.1 times. With the alternative to point 1 (no `egress` move), the whole is about 788, about 1,655 at 2.1 times, with no move.
- **Against T94n.4's own pricing of this scope** (about 660): the stand-in's removal and its replacing case (about 100, removed lines included), AC1's never-ask leg and readers' case (about 45), and `egress`' check (about 44).

## 9. The PHASE LOG line, and the validator

- **The PHASE LOG line** (`ledger-lines.md` § 3.2) is 1,706 bytes as written (UTF-8, newline excluded). Filled with a 10-character date, the base `4507151`, `stevenvitali/heniochos-spec1-t94n-4a` and a one-digit round count, it is 1,730 bytes, under 2 KiB. The Plan extensions line is 3,836 bytes as written.
- **The validator's run at T94n.4a's close** (ruling 3 for T94n.4b, point 4; 2026-12-07T16:46:54Z to 16:47:34Z, run once after the last edit to the placed drafts, tree mode, TMPDIR and a `mktemp` shim in scratch, `--json` into scratch). The copy was a fresh `git archive 4507151d`, with this draft's chain row after T94n.4a's (:218 → :219, T95 at :220), its contract, the Plan extensions line after T94n.4a's (the section's end), the CURRENT STATE edit (`nextTicket` T95 → T94n.4b, `updatedAt`), the PHASE LOG line, the three amendment notes and the four DEFERRALS notes, each placed once, the placeholders filled (`<ruling>` as ruling 1 for T94n.4b). Result: exit 0, no violations, 82 warnings. Against `accepted-warnings.txt` (81 lines, SHA256 `b1b1e594…dbc8`), every accepted line was seen, and one is new, as expected: this ticket's `reqindex` line (§ 6 of `ledger-lines.md`). No `nextTicket` line, and no other. The copy and the scratch directory were deleted.
- **Round 1's dry run** (2026-12-07T15:27:33Z to 15:28:09Z, on a dd1f59e1 copy with T94n.4a's final row and contract as the stub): exit 0, no violations, 83 warnings, the two new ones this ticket's `reqindex` line and the `nextTicket` line that T94n.4a's close removed.
