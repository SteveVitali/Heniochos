# T94n.4c: drafter's notes

Drafted 2026-12-07 (Phase 3 of a scoped decompose-spec mode=extend) from the START `docs/planning/work/_coordinator/2026-12-07-T94n.4c-drafter-start.txt` (SHA256 `f3b105e0217f9531ff85a5f95a46927efa1dd07f86a6cadc711e2940f7905d38`, verified). Every repository file was read at 848e39a5 (T94n.4b's close, PR #153) with `git show`, `ls-tree` or `grep`. Each work file was re-hashed before it was read, and each matched:
- worker ruling 1 for T94n.4b: `96d102c8…48e5`;
- T94n.4b's plan check: `72f3fbf7…fed1`; its done return: `fb0d74e1…44cb`;
- T94n.4b's final notes: `46729e95…2dbf`; its final ledger lines: `572ef915…f41e`;
- the operator's decisions: `5d44199c…7797`;
- the chain notes' frozen copy: `9eca251c…98ae`;
- `accepted-warnings.txt` (82 lines): `3e864a13…a21fb`.

Revised 2026-12-07 by the coordinator's ruling 2 for T94n.4c (`2026-12-07-T94n.4c-ruling-2.txt`, SHA256 `56f90961f741bfc604e4ddbcb8408cbd2b67aa6208af088043858fee2abdd6cf`, verified) from `r1-applied/`, whose three files matched the ruling's hashes. The revision read review 1 (`review-1.md`, `db7568ea…4e8b`, verified) in full, and ruling 1 for T94n.4c (`2fe0f327862ba94166425ee1c7caa56dd91fd5c98f5d2cbea2b2e0ceeae3e931`, verified against the review's prefix), which the applied text cites. § 10 maps each point of ruling 2 to the edit that carries it out.

From T94n.7's round-1 drafts I read only the contract's scope and § 4 of its notes. I read none of DOC.0's files. The rulings for T94n.4, T94n.4a, T94n.4b and T94n.5 are cited by the hashes T94n.4b's committed contract and the manifest's T94n.4b Plan extensions line (:3231) give them. I did not open those rulings.

## 1. The form

- **Numbering.** The contract keeps T94n.4b's deliverable and AC numbers, so D-T94n.4b-1's items (1) to (5), T94n.4b's amendment note and every reviewer can map clause to clause:
  - Deliverables 1 and 2 are T94n.4b's landed forms and decision, read only and held by AC1. They state the landed API this ticket wires.
  - Deliverables 3 to 8 are the moved scope.
  - AC2 to AC7 are moved whole. AC8 is the gate in this ticket's scope, and AC9 is its ADR.
- **Cite, don't copy.** The moved clauses are carried in T94n.4b's words where they still hold, re-anchored at 848e39a5. Where the landed code departs from them, the contract says so (§ 3 here, and its Notes).
- **Header and sections.** These follow T94n.4b's committed contract:
  - `Sequence: 95n of 148`;
  - **Depends on:** T94 to T94n.4b plus DOC.0;
  - the size budget clause verbatim;
  - ACs tagged with their layers, the universal phase-gate AC and the style-gate clause (AC8).

## 2. Choices

1. **`RunEgressInputs`' new members are required, inside `use`** (ruling 2 for T94n.4c, point 2, which prefers required members when no landed call site changes).
   - `use` (`run-egress.ts:76–77`) keeps `secretUse` and `check`, and replaces `request` with three required members: the run's request decisions, `modelRoute` and `RunFlow`'s request check.
   - `use` itself stays optional, as landed. Without it the decider already denies every credentialed consult `default_deny` (:193–195), and `RunEgress.request` refuses.
   - The landed call sites are exactly three (`git grep runEgress` at 848e39a5):
     - `composed-run.ts:1220–1240`, this ticket's own edit;
     - `run-egress.test.ts:24–45`, which passes no `use`, so it is unchanged;
     - `run-egress.test.ts:109`, inside the stand-in's case (:103–143), which is replaced.

     So no landed call site changes, and the first draft's 3-line call change is gone.
   - AC5's case built without `use` shows the deny.
2. **`exact` from the consult.** The request check takes `binding` and `digest` from the consult's `facts.credential`, and only `call`, `attempt` and `requirement` from the kept subject. `generation` and `at` are `contextOf(run)`'s at the consult. This carries ruling 4 for T94n.4 onto the landed `RequestExact`, whose `subject.requirement` is the requirement object, normalized by `verify`.
3. **The route's secret** comes from `RunBroker.secretUse(binding, facts)`, the consult's own, never from the kept requirement. So `checkSecretUse`'s `contains(subject.requirement, wanted)` compares the decision's requirement with the consult's route.
4. **The table is keyed by the plain digest,** and an entry is removed before any wait. A concurrent duplicate finds nothing. A later attempt of the call retires every unused earlier attempt's authorization through `consume`, whatever its digest, so the earlier one never verifies. The retiring runs when the later attempt is decided, permitted or denied. This is AC5's same-digest and other-digest cases (the latter killed by the same-digest-only mutant), and readings 2 and 11.
5. **Three new readings:**
   - (10) the authorization's lifetime: `expiresAt` is `evaluatedAt` plus `stepMs`, read at the host clock at the consult;
   - (11) one decision per attempt, from T94n.4b's self-review finding 2;
   - (12) the request check's `refresh()` before currency (review 1, A1).

   With T94n.4b's nine readings, they go in the REC.2 row this ticket opens at its close.

   Reading 12 stays a reading (ruling 2, point 3) because no case shows the refresh cheaply. The landed integrity cases reach the predicate only through the `generations` probe (`composed-secret-use.test.ts:202–210`), which bypasses the fold. No `sdk` unit fixture erases a scope under a bound request fact: the only `sdk` test that names an erasure is `engine-export.test.ts`, at the engine layer.
6. **`BROKER_VERSION`** stays the worker's to decide, as ADR-349 decision 8 gives it. It moves only if the handshake compares the decider's answer's form, and the run ledger names the call and the reason (ruling 1 for T94n.4c, point 2.9).
7. **No contract, authority or run-decide edit.** The pass-through has landed. A `contracts` need is a stop; an `authority` need is a design point.

## 3. Where the landed code departs from T94n.4b's reviewed text

| # | reviewed text | landed at 848e39a5 | effect here |
|---|---|---|---|
| 1 | the request decision as the reviewed deliverable 2 described it | `decide` is synchronous, and its deny carries `code` (`point.ts:665–716`, :698). The subject is `RequestSubject` (:102–109), with both the plain `digest` and the stored `body`. A permit mints into `requestMinted` by call and attempt (:685–696). A fault is a `monitor-fault` deny (:700–712). | The hook calls `decide` without `await` and reads `verdict`. A deny's `code` is the hook's refusal detail. |
| 2 | `RequestExact` with the requirement's digest | `RequestExact.subject.requirement` is the requirement itself (:111–115). `verify` normalizes it and compares the digest (:720, :729). | The request check passes the kept subject's `requirement`. |
| 3 | `verify` over canonical text | It holds by identity (`mintedFor`, :719): only the very object minted verifies, so a content-equal authorization from another point fails (`request.test.ts:158–189`). | Another run's and pre-stop authorizations fail by construction. AC4 and AC5 show it on the composed run. |
| 4 | `drafts(decision, subject, context)` | It reads only what the point recorded when it made the decision, and ignores its `subject` and `context` (:745–779). | The hook passes them as the type requires. Nothing it passes changes the record. |
| 5 | a second decision of one call and attempt (not addressed) | It replaces the earlier authorization (T94n.4b's PR body, § Known limits; run ledger, § Self-review, finding 2). | The hook decides each attempt once. Reading 11. |
| 6 | the forms' exports | `RequestAuthorization` from `@heniochos/contracts/authority` (`authority/index.ts:205`). The four request types from `@heniochos/authority` (`index.ts:268–271`). The admission row (`admissions.json:348`) already names `egress`. | `egress` imports `RequestAuthorization` as it imports `Authorization`. |
| 7 | "`run-decide.ts` gains `requests`" | It has landed (`run-decide.ts:55–56`, :156–161; `composed-run.ts:1305`). `decide` refuses `not_admitted` before admission, and `verify` and `consume` answer `false` before the point is built. | `run-decide.ts` is not edited, and its 5 lines and `composed-run.ts`' 1 line leave the price. |
| 8 | `sdk`'s ranges `^0.10.0` and `^0.6.0` | `^0.10.0` on `authority` has landed (`package.json:33`); `egress` stays at `^0.5.0` (:41). | Only the `egress` range moves. |
| 9 | `named.bind` at :1576 | It is at :1577, since T94n.4b's one line comes first, at :1305. | It is re-anchored. Every other `sdk` anchor reads as at 4507151d. |
| 10 | `SecretUseDeps` (not addressed) | `verify` stays required beside the optional `verifyRequest` (`secret.ts:53–59`). | The request check passes both. |

## 4. The seams

- **T94n.4b's landed code and run ledger** (§ Worker ruling 1 for T94n.4b, § Self-review, § Gate). What it left to this ticket:
  - finding 2, the re-decision. It is carried as reading 11.
  - finding 3: the minted map lives as long as the run's point. The table dies with the run. No reading is needed, since both live in memory and neither crosses a stop.
  - the REC.2 row, which was not opened (its return, point 3). This ticket opens it.
  - D-T94-1's missing close note (its return, point 2). The coordinator's insert note covers it.

  T94n.4b's gate figures, read as the watched bounds:
  - the composed-secret-use first case: 1,229 and 1,113 ms against 2 s;
  - `composed-lease:158`: 2,442 and 2,362 ms;
  - krn-221: 77.3 and 69.3 s.
- **DOC.0.** Its only relation here is its place. The PR body and the ADR link none of its files.
- **T94n.5** (its drafts assume T94n.4b whole):
  - It moves its row to after T94n.4c's, its base to T94n.4c's close, and its ordinal to the thirty-fifth.
  - Its **Depends on** gains DOC.0 and T94n.4c.
  - The `egress` 0.6.0 and the `sdk` `egress` range it reads become `[T94n.4c]`.
  - `authority` 0.10.0, `contracts` 0.35.6 and `requestDecisionSources`' place stay `[T94n.4b]`.
  - `ledger-lines.md` § 7 has the rest.
- **T94n.6:**
  - Its ordinal becomes the thirty-sixth, and its **Depends on** gains DOC.0 and T94n.4c.
  - The hook's plain digest, its decision and record, and `named.bind`'s line (:1577) become T94n.4c's.
  - The keyed-digest record form stays T94n.4b's.
- **T94n.7:**
  - Its ordinal becomes the thirty-seventh, and its **Depends on** gains DOC.0 and T94n.4c.
  - Its REC.2 boundary row becomes T94n.4c's (D-T94n.4c-1 expected).
  - The possible AC4 cut comes from T94n.4c.
  - Its § 4 claim about T94n.4b's edits is corrected: those three ranges are unchanged, and T94n.4c narrows three other lines.

## 5. Row-by-row binding

| row or id | what binds here | what this ticket does | where |
|---|---|---|---|
| D-T94n.4b-1 (1) | `egress`' own check, 0.6.0, the stub's call site | lands it | deliverables 3 and 6; AC2 |
| D-T94n.4b-1 (2) | the hook, `modelRoute()`, the table ("superseding and retiring an earlier attempt": every unused earlier attempt of the call, whatever its digest), the request check, `CheckedUse`'s union, the stand-in's removal, the `egress` range | lands it | deliverables 4 and 7; AC3 to AC5 |
| D-T94n.4b-1 (3) | the cases with their mutants, AC4's guarded post | lands them | deliverable 5; AC2 to AC6 |
| D-T94n.4b-1 (4) | three landed assertions narrowed | lands them | deliverable 6; AC7 |
| D-T94n.4b-1 (5) | the `TESTS` entries | lands them | deliverable 8 |
| D-T94n.4b-1 readings | (1) to (9) | carries them with (10) to (12) into the new REC.2 row | Notes, "The readings" |
| D-T94n.4b-1 status | kind H, OPEN | flips at close with a full timestamp, its evidence naming item (2)'s table as retiring a call's earlier attempts whatever their digest; if the validator refuses, the worker stops and the coordinator flips it | Notes, "The rows"; `ledger-lines.md` § 5.3 |
| D-T70-3 | REQ-SEC-712's model-route part | fixture-verified here; the LV-05 leg stays T104's; a note, staying OPEN | AC3, AC4; § 5.1 |
| D-T94l.1-1 reading (5) | the model half of the injection's check | ends here; the row stays OPEN for REC.2 | AC3, AC5 |
| D-T94n.4-1 reading (7) | the listed stand-in | ends with its removal, with no permit path through an absent member; the row stays OPEN | AC5 |
| D-T94-1 | REQ-DX-110's part | stamped as a part; a note at insert and at close | § Requirement IDs |
| D-T59-5 | the credential handle, REQ-SEC-521 | boundary only: T94n.8's | Out of scope |
| D-T94n-1 reading (10) | no test-only `modelPolicy` on a resume | kept in AC4 | AC4; deliverable 8 |
| D-T94n.2a-1 | one call per asking step; the mid-batch stop | kept in AC4; the stop stays T94n.7's | AC4 |
| D-T94n.4a-1 reading (2) | the not-reloaded case | boundary only: T94n.7's; it meets AC4's resume rule | Notes, the checkpoint |
| REQ-SEC-712 | the secret-use route's check on the model route | bound (T70's) | AC3 to AC5 |
| REQ-SEC-202, REQ-SEC-203 | decisions recorded and recomputable | bound (T55's); `recompute` passes by (reading 5) | AC3; AC1 |
| REQ-SEC-421, REQ-SEC-447 | the deciding point and its records | bound (T59's, T60's) | AC3 |
| REQ-RUN-208 | the keyed digest in the record | bound (T33's) | deliverable 4 |
| REQ-DX-113 | the entry rule's second user | bound (T6's): `egress` becomes the real user | deliverable 3 |
| REQ-DX-110 | the composition's part | stamped as a part (form A) | the one reqindex warning |

## 6. The size, by file (re-priced for ruling 2 for T94n.4c)

| file or area | earlier prices | 2.1 times | 2.8 times |
|---|---|---|---|
| `egress/src/client.ts`: the answer's type and its import, 4; the comparison, 2 | 6 | 13 | 17 |
| `egress/README.md` | 2 | 4 | 6 |
| `egress/test/secret-use.test.ts`: the stub's call site 3, AC2's leg 20, its mutant 15 | 38 | 80 | 106 |
| `sdk/src/defaults/run-model.ts`: `named` passing the plain digest | 5 | 11 | 14 |
| `sdk/src/defaults/composed-run.ts`: the hook, the late bind of `egress`, `use`'s three members in place of the stand-in, its import removed | 14 | 29 | 39 |
| `sdk/src/defaults/run-egress.ts`: the table and request dependency 40, retiring a call's earlier attempts 4, the stand-in and `use.request` removed 10 | 54 | 113 | 151 |
| `sdk/src/defaults/run-flow.ts`: the request check over `byCall`, after `refresh()`, and `CheckedUse`'s union | 25 | 53 | 70 |
| `sdk/src/defaults/run-broker.ts`: `modelRoute()` in place of `modelBinding()` | 6 | 13 | 17 |
| `sdk` composed cases: AC3's two 92 and three mutants 54, AC4 46, AC6's scans 8 | 200 | 420 | 560 |
| `sdk` unit cases: AC5's 45 in place of the stand-in's 41, its other-digest leg 8 and its case without `use` 10, its three mutants 22 (the stand-in restored and no removal 15, same-digest-only 7), review 1's 25 and 20 | 171 | 359 | 479 |
| `sdk` landed assertions 12 (no landed `runEgress` call changes) | 12 | 25 | 34 |
| versions and ranges 2, `TESTS` 3, shared lines 2 | 7 | 15 | 20 |
| **total** | **540** | **1,134** | **1,512** |

By deliverable: 3 is 46; 4 is 104; 5 is 371; 6 is 12; 7 and 8 are 7. Each row is rounded on its own, so a multiplied column's rows sum to within a line of its total (1,135 and 1,513).

By package, at the three prices:
- `egress`: `src/` and `README.md` 8, 17 and 22; its cases 38, 80 and 106;
- `sdk`: `src/defaults/` 104, 218 and 291; its cases and support 383, 804 and 1,072;
- versions, ranges, `TESTS` and shared lines: 7, 15 and 20.

Against T94n.4b's remainder price of 518:
- less what T94n.4b landed of it: `run-decide.ts` 5, `composed-run.ts` 1, and three of the five version and range lines;
- plus `egress/README.md` 2;
- plus review 1's two fixes: B1's retiring 4, its other-digest leg 8 and its mutant 7 (19, beside the review's "about 15", for the source lines); B2's case without `use` 10;
- the landed `runEgress` call's 3 lines, in the first draft, are gone: no landed call changes.

That is 514 in the first draft, and 540 now.

## 7. The checkpoint and the smallest move

- **Checkpoint:** the binding and its unit layer, about 335. That is:
  - deliverables 3, 4 and 6: 46, 104 and 12;
  - AC5's unit cases: 45 + 41 + 8 + 10 = 104;
  - their three mutants: 22;
  - review 1's two cases: 45;
  - the versions: 2.
- **Its figures:** about 704 at 2.1 times and about 938 at 2.8 times.
  - The stop is past about 1,086 (= 1,750 × 335 / 540).
  - It comes at about 62 % of the whole because `egress`' answer cannot coexist with the stand-in, and the hook's records force deliverable 6.
  - A split there leaves the model route checked.
- **The rest** is about 205, as before: AC3's composed cases and mutants (146), AC4 (46), AC6's scans (8), `TESTS` (3) and shared lines (2).
- **The middle at 2.8 times** is about 1,512, under 1,750 by about 238, so the result is DRAFT-READY. The whole passes 1,750 only past about 3.2 times.
- **The smallest move:** AC4's resumed form, to T94n.7. It is about 46 (about 97 at 2.1 times and about 129 at 2.8 times). The whole would then be about 494, or about 1,383 at 2.8 times. The coordinator rules it.

## 8. The first draft's points, as ruled (ruling 1 for T94n.4c, point 2)

1. **D-T94-1's note** is in this insert's notes (accepted).
2. **The REC.2 row** opens at this ticket's close, with readings 1 to 12 now (accepted; reading 12 is ruling 2's, point 3).
3. **D-T94n.4b-1 flips at the close** in DEFERRALS' form, with a full timestamp the row does not carry. If the validator refuses it, the worker stops and returns, and the coordinator flips it (point 2.3).
4. **The amendment notes,** on T94n.4b's contract and the correcting ones on T104's (:90) and T94l.1's (:492), are accepted in the appended form. T94n.4's (:387) chains through T94n.4b's.
5. **`RequestAuthorization`'s admission row** already lists `egress`. The ADR names it, and nothing changes (point 2.5; contract AC9).
6. **The late checkpoint** is accepted. Re-priced, it is about 62 % (§ 7).
7. **The `RunEgressInputs` members** went to review. Ruling 2, point 2 settles them: required inside `use` (§ 2, item 1).
8. **The ADR number:** ADR-351 (ruling 1 for T94n.4c, point 2.8; DOC.0 takes ADR-350).
9. **`BROKER_VERSION`** is the worker's call. Its run ledger names the call and the reason (point 2.9).
10. **T94n.7's round-1 notes, § 4:** the correction goes to T94n.7's revision (point 2.10). `ledger-lines.md` § 7 carries it.
11. **The reviewer model** in the PHASE LOG line is claude-opus-5-5 at xhigh, Claude Code (point 2.11; review 1's replacement 19).
12. **The `nextTicket` warning,** expected at the first run, did not appear there or at review 1's run. With the row directly after T94n.4b's, T94n.4c is the next unlanded row.

## 9. The PHASE LOG line, and the validator

- **The `inserted` line's byte count** (UTF-8, newline excluded), after this revision:
  - 1,720 with the placeholders as written;
  - 1,744 filled as the validator places it: `2026-12-07`, `848e39a`, `stevenvitali/heniochos-spec1-t94n-4b` and `2`;
  - 1,759 with a 51-character chain tip.

  Every form is under 2,048.
- **The first draft's run** (2026-12-07T18:30:30Z) passed: exit 0, 0 violations, 83 warnings, the 82 accepted plus this ticket's `reqindex` line. Review 1's run (2026-12-07T18:44:05Z) agreed.
- **This revision's run.** It is once, after the last edit to these files (ruling 2, point 6), in tree mode on a fresh `git archive 848e39a5` copy in scratch.
  - The setup is the same: TMPDIR and a `mktemp` shim in scratch, `--json` into scratch, and the row directly after T94n.4b's landed `95n` row.
  - Every draft and line is placed once, with the placeholders filled as above.
  - No file is edited after the run, so its result is given in the drafter's return, not here.

## 10. Ruling 2 for T94n.4c, point by point

1. **B1, a call's earlier attempts retired whatever their digest.** Review 1's replacements 1 to 6 stand. Carried further:
   - the contract:
     - deliverable 4's table: the retiring runs when the later attempt is decided, permitted or denied;
     - deliverable 5's new bullet, with the case and its mutant;
     - AC9's list;
     - the invariants' replay line, naming the other-digest case and its mutant;
     - Notes' security cases;
     - readings 2 and 11;
     - the rows at the close;
     - the size;
   - `ledger-lines.md`:
     - the Plan extensions and PHASE LOG lines;
     - D-T94n.4b-1's insert note, which names item (2)'s rule and this ruling;
     - § 5.3's flip evidence;
     - the REC.2 row's readings (2) and (11);
     - T94o's note;
   - here: § 2, item 4, and § 5.

   The case is AC5's other-digest leg. Attempt 1 of a call is permitted with one body and attempt 2 with another; the earlier body's consult is denied, and the later body's is permitted once. The same-digest-only mutant fails it. Priced at 8 + 7, with 4 source lines.
2. **B2, no permit through an absent member.** Every member the request check reads is required, inside `use` (§ 2, item 1), and no landed call site changes. This is the form the ruling prefers.
   - Contract: deliverable 4's new "What `runEgress` reads" bullet and the sentence after the check; deliverable 5's bullet; deliverable 6, where the landed call is unchanged; AC5; the invariants; Notes' security cases; the points left to the worker.
   - The case: AC5's case built without `use`. `RunEgress.request` refuses and keeps nothing, and a no-origin credential consult is denied `default_deny`. Priced at 10.
3. **A1 to A8** stand as applied. For A1, the refresh is reading 12 (§ 2, item 5): no case shows it cheaply.
4. **The place** is unchanged. `<base>` (DOC.0's close) and `<chainTip>` stay placeholders, and the ADR is ADR-351 everywhere: the contract's AC9 and Notes, and `ledger-lines.md`'s § 5.3 and § 7.
5. **The re-price** is § 6 and § 7: 540, 1,134 and 1,512, with the checkpoint at 335 (938 at 2.8 times) and the stop past about 1,086. It is under 1,750, so the result is DRAFT-READY.
6. **The validator:** § 9.
7. **The rules.** Only these three working files and my scratch directory were written. `round-1/` was only listed, and `r1-applied/`'s files only hashed; the working files, equal to them by hash, are what I read and edited. No `tasks` directory or scratchpad root was listed.

## 11. Review 2's re-price

Review 2 adds AC5's denied-attempt leg (5) and failed-append leg (6) and three mutants (21: retiring only on a permit, keeping a permit before its append, building `request` without `use`), all in the unit layer that comes first. The whole is about 572 at the earlier prices, 1,201 at 2.1 times and 1,602 at 2.8 times (deliverable 5 about 403; `sdk`'s cases and support 415, 872 and 1,162). The checkpoint is about 367 (771 and 1,028), about 64 % of the whole, stopping past about 1,123 (= 1,750 × 367 / 572); the whole passes 1,750 only past about 3.1 times, and the smallest move leaves about 526 (1,473 at 2.8 times). These figures replace § 6's and § 7's.
