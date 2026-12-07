# T94n.4 drafter notes

- **Written:** 2026-12-07T06:12:44Z, by the T94n.4 drafter (harness: claude-code/claude-opus-5-5/xhigh); revised over T94n.3's close by ruling 5 for T94n.4 (stamp taken during the revision: 2026-12-07T08:09:13Z).
- **Reading point:** 04c139b3c (T94n.3's close, PR #150), by ruling 5 for T94n.4, point 2, read one file at a time through `git show`, `ls-tree` and `grep`. The round-1 draft read 49c4040c2d1b70483b85db47327016295d0e9749 (T94n.2b's close, PR #149), with T94n.3 from its final drafts. Between the two, T94n.3 changed, of the files cited here, only `sdk`'s `composed-run.ts`, `run-broker.ts`, `composed-support.ts`, `recovery-support.ts`, `census-world.ts` (its `validationBudget` seam line) and `live-safety.test.ts`, and `package.json` (0.15.0), each re-anchored below (`ls-tree` blob ids compared). Every other cited file is byte-identical, so its anchors stand.
- **Rulings, each matched before it was read:**
  - START 791eb3b1…f715;
  - ruling 1 for T94n.4, 1290bcfd…66c1;
  - ruling 2 for T94n.4, 7cf9aca3…f3f8;
  - the operator's decisions, a95720ad…0101 (addenda 24 and 25);
  - the chain notes, 0534cd29…70fa, then 27976f18…be47 (its T94n.3 section);
  - ruling 3 for T94n.4, 564df9db…7fe7 (computed: ruling 5 names it without a hash), ruling 4, ef0febf6…fbfa, and ruling 5, 9b421c44…cdbf4;
  - review 1, 09e7171a…e297, and the drafts it left (contract 65f67ab3…d68a, ledger lines be2de700…c675, notes d883cc2f…2e22), each matched before this revision.
- **Earlier versions of this file:** ba55b90d… (the `contracts` stop) and 36dcf0ca…957f (the model route's authorization), each named in its DRAFT-BLOCKED return. Their findings for T94n.4a are carried in `ledger-lines.md` § 7 and in § 10 below.
- **Outputs:** the contract `095n_T94n.4__egress-security-forms.md`, `ledger-lines.md`, and this file.

## 1. The choices

1. **Scope.** Deliverable 1 of `plan.md` § 6 only (rulings 1 and 2 for T94n.4), with the operator's (a2) for the model route. The mint is T94n.4a's; items 2 and 3 are T94n.8's (`plan-r2.md` § 3).
2. **Two paths through one consult.** The broker consults once per permitted credentialed request, and the decider takes:
   - the `exec` path when the placement holds an origin;
   - the request path when it does not, which is the model placement (loaded with no origin, ADR-318 decision 1).
3. **The `exec` path decides `secret.use` only, not `net.connect` with it.** A permitted route may come from a preset rather than a grant:
   - compile copies a placement's preset routes (`authority/src/compile.ts:253–270`);
   - the stub preset's permitting route is granted only `secret.use` and the loopback literal (`sdk/test/broker-support.ts:88–91`).
   So a `net.connect` requirement would deny routes the loaded policy permits, T94j.1's reflection cases among them. The builder stays unexported inside `client.ts`: its ask is never rebuilt: `foldPresented` passes by an egress-origin ask whose decision's `kinds` hold no `net.connect` (deliverable 2), so `EGRESS_BUILD` and the census need no new entry.
4. **Consult only when an injection would follow.** A route whose binding is not held (revoked at its third reflection, ADR-318 decision 8) consults nothing, and `credentialPlan` refuses the placeholder as today. So the reflection cases' final refusals are unchanged.
5. **No new `egress` export, and no `contracts` interface change.**
   - `egress`: `EgressRequestFacts` gains `credential?`, and `SecretUseDeciderDeps` gains `request?`. Both printed changes size `signature-changed`, so 0.5.0, the coordinator's.
   - `authority`'s request members sit on `AuthorityDecisions`, which `authority` owns (`point.ts:92–109`), not on `contracts`' `DecisionPoint`. So no `contracts` interface changes; only additive bodies are added.
6. **The decision is made in the recorder's hook, not at the consult.**
   - Ruling 2 places it at the point, before the consult. The hook is the last `sdk` site before the request leaves: `start` is yielded before `gate.release()` (`model/client.ts:575–584`), and the recorder's `requested` runs `named` before its draft (`run-model.ts:274–306`).
   - The flow fact is bound there too, so the decision follows its fact. T94l.1 already commits flow facts from that hook.
7. **Single use, enforced twice.** `RunEgress`' table removes a decision on its first lookup, and `authority`'s `consume` marks the authorization used, so `verify` refuses a replayed reference.
8. **The landed assertions** change only by narrowing the decisions they read (§ 5): to `subject: "effect"`, or, for an egress-origin filter, by `kinds` or group. The alternative, a stream of their own for model-request decisions, would put part of a run's decisions off its own stream, against the manifest's one-ledger-identity invariant and the operator's answer ("Every model request gets a recorded decision, as ADR-240's predicate reads").

## 2. Design point 1: the consult's form (for the coordinator's ruling before review)

**The form:**
- **Where and when.** In `onRequest`, for `d.verdict === "permit"` on a route whose binding is set and held, the consult comes after `await ended` and the body (`broker.ts:569–573`), and before `credentialPlan` (:575) and the dial, after the lease gate (:585) on a metered route (contract deliverable 1).
- **What it sends.** The facts carry `credential: { binding, request: "sha256:<hex of body>" }`.
- **Its answers:**
  - a permit naming the same binding injects;
  - a deny is refused with its basis and counted (`refuse`, :502, through `counted`);
  - an `ask` gets `approval_required`;
  - no answer within 2,000 ms is `decider_unavailable` (`consult`, :371–377).

**The evidence:**
- Today only an ask consults (`broker.ts:541–566`), so a permitted route reaches `credentialPlan` with no check (ADR-326 decision 10).
- The facts' rule (:195) bars header values, bodies and paths. A digest is none of these.
- `consult`'s 2,000 ms bound is `BROKER_LIMITS.decideMs` (:74). It is ADR-318 decision 3's product deadline, which a composition cannot inject. The model path's consult does only a lookup, a `verify` and `checkSecretUse`; the check measured 10.5 to 59.6 ms (ADR-326). The deadline is unchanged; any change is the operator's.

**What it changes:**
- `egress`: `broker.ts` and `client.ts`, 0.4.2 → 0.5.0.
- `sdk`: the decider's deps only.

## 3. Design point 2: (a2)'s form (for the coordinator's ruling before review)

- **What the decision binds:**
  - the run (the authorization's `scope`, and `decision` naming its committed `authority.grants.bound`, as `point.ts:10–13` gives an effect's);
  - the model call's `call` and `attempt`, as its `model.call.requested` records them (`run-model.ts:274–306`; the kernel's call and attempt);
  - the body's `sha256` digest (`model/client.ts:153`, :237, the bytes sent at :258), held in memory only; the decision's record carries the stored body's keyed digest instead (review 2, finding 2; REQ-RUN-208);
  - the binding id;
  - the route's `secret.use` requirement (name, `[host:port]`, `header`), by its requirement digest.

  A request that is not the decided one is denied:
  - no kept decision for its digest;
  - a decision already used, in the table or by `consume`;
  - a moved generation (for example a grant revoked mid-run);
  - a passed expiry;
  - another binding;
  - a reference this point did not mint, whose `verify` fails.

  Each is denied with nothing injected.
- **Where and when it is decided, and the writer:**
  - It is decided in `composed-run.ts`' `named` hook (:678–681), after `named.bind` (:1574) has bound the request's flow fact.
  - `decisions.requests.decide` is the run's point, made once at admission (`run-decide.ts:97–140`).
  - The revision-2 record is appended on the run's own `LedgerWriter`, the one `handOver` binds (`writer: () => writer`, :726 for `runFlow`, :1226 for `runEgress`). So it lands under the run's lease, after the request's `flow.context.bound` and before its `model.call.requested`.
  - The model client's gate releases the request only after `start`'s record (`model/client.ts:575–584`; ADR-167), so the decision precedes the consult.
- **How the consult carries it, and how `verify` checks it:**
  - The broker sends the binding and the digest.
  - The orchestrator's decider (`connectBroker`, `client.ts:543–551`) calls `request`. That finds the kept `{ subject, authorization }` by digest and removes it, then runs `checkSecretUse`'s request form over the call's own `byCall` fact (`run-flow.ts:265`, :447, :501), with `verifyRequest`.
  - `verify` is pure (as `point.ts:398–415`). It checks that the point minted the reference, that its canonical form is the same, and the subject's `call`, `attempt`, digest and binding, the requirement digest, the generation, `expiresAt` (the context's instant plus `permitTtlMs`, as an effect's permit, `point.ts:332`) and not consumed.
  - On a permit, `consume` marks it used.
- **The record:**
  - **`heniochos/authority/decision-recorded@2`:**
    - revision 1's `effect` and `weakening` members, unchanged (`sources/authority.ts:628–698`), plus `model-request`, with `request: { call, attempt, digest }`, `binding`, `verdict`, `basis` and an optional `code`;
    - `kinds`, `requirementDigest`, the grant set's version and digest, `floorDigest`, `grantIds`, `ruleIds`, `monitorVersion`, `evaluatedAt` and `inputDigest`, so it recomputes (REQ-SEC-203), and its `grantIds` name the `secret.use` grant each injected credential traces to (REQ-SEC-447).
  - **`heniochos/authority/request-authorization@1`:** the authorization's body.
  - **Registration:** both are registered after `keystoreRecordSources` (`schemas.ts:219`, :286), as `call-requested@2` was (`sources/bodies.ts:546–557`). `kind-fields.json:7` reads `[1, 2]`.
  - **What a reader sees:**
    - `effects`' fold ignores a record with no effect scope (`fold.ts:80–83`).
    - `authority`'s census reads only `subject: "effect"` (`census.ts:34–37`).
    - The draft builder scopes only an effect subject (`point.ts:164–172`).
    - `composed-engine.ts:279–283` matches by approval id, which a model-request decision lacks.
    - `foldPresented` pairs an approval request with the decision before it in its group (`run-egress.ts:218–232`), and a model-request decision commits in a group of its own.
    - `continuation.ts:89`, `revalidate.ts:49` and `stage.ts:76` read by effect. The worker confirms each, and stops if one does not pass the record by.
    - inspect and REC.2 see the subject, call and attempt, digest, binding, verdict and basis, never a value.
- **The `authority` members and version moves:**
  - `AuthorityDecisions.requests` (`decide`, `verify`, `consume`, `drafts`);
  - `SecretUse` as a union with a request member;
  - `SecretUseDeps.verifyRequest?`.
  - All three are in `authority`'s API report, so 0.9.0 → 0.10.0, approved by the operator's answer.
  - `contracts` 0.35.4 → 0.35.5, `export-added`.
  - `egress` 0.5.0 (§ 2).
  - `sdk`'s ranges move; its version follows its API report, which these internal modules do not reach (`RunEgress`, `RunFlow`, `RunDecisions`, `RunBroker` and `runCalls` are absent from `sdk/api/`).
- **A retried or resumed model request:**
  - **A retry:** a stream makes one HTTP attempt (`model/client.ts:208`), and each attempt passes the recorder's `requested`, so a retry is decided under its own `attempt`. A later attempt with the same digest supersedes an unused earlier decision in the table.
  - **A resume:** the resumed run's point is made afresh over the reopened authority. A pre-stop authorization is not in its minted map and never verifies, and a resumed run's broker restarts with no placement (ADR-318 decision 5, after ADR-307 decision 13). Each resumed request is decided after `ledger.run.resumed` through the taken-over writer.
- **The census** (ADR-323 decision 8):
  - Every census run's model route is credentialed by the world's grant (`census-world.ts:533–535`), so each request is decided and recorded.
  - No consult happens: the broker stand-in listens on nothing, and the model's requests go to the scripted exchanges (`census-world.ts:6–11`).
  - `EgressBrokerHandle` is unchanged (`client.ts:357`), so the stand-in gains no member. No point stand-in exists: the run builds the real point; `createDecisionPoint` is a registered entry (`census.ts:148`).
  - No oracle reads decisions (`census.ts:101–123`), so the census passes with no entry added.

## 4. The security cases (START), each failing without its check

| START's case | Contract |
|---|---|
| no credential injected before `checkSecretUse` passes; a failed check denies with nothing injected | AC1 (deny, timeout; no-consult mutant), AC2 (failed check; skip-the-check mutant), AC6 (revoked grant) |
| the model route's check reads the request's own facts and authorization, no other request's | AC4 (undecided body, replay; `latest` and no-single-use mutants), AC5 (retry's own attempt; pre-stop authorization) |
| decision 1's grant (exact, run-scoped, unmatched default only) | not this ticket's: T94n.4a's |
| every other unmatched ask refused, a matched ask's mint unchanged | not this ticket's: T94n.4a's (this ticket touches no mint) |
| no key, secret or credential in a body, a record or a log | AC7 (the scan) |

The rules for resumed and killed cases:
- **AC5's resume** keeps the probe rule: a dispatched command precedes the kill, or the resumed run makes no command-path call.
- **The kernel window** is closed for the restore. One call per asking step; there are no asks here.
- **No test-only `modelPolicy`** on the resume.

## 5. The landed assertions that change (evidence)

The composed worlds grant the model route's key by default (`composed-support.ts:558–563`, :580–581, :605), so every composed run's model requests are decided and recorded.

| file:line | before | after | why |
|---|---|---|---|
| `composed-run.test.ts:115–116` | every decision's `producer.part` is `["authority"]` | the effect decisions' is `["authority"]` | the run's model requests add `model-request` decisions, also produced by `authority` |
| `composed-takeover-cases.test.ts:98` | no decision since `ledger.run.resumed` | no effect decision since then, and the resumed request's `model-request` permit asserted | the resumed run makes a model request before its refused command |
| `composed-restart.test.ts:73–76`, :85 | `decided` counts every decision in the hook's window, expected 1 | counts effect decisions, expected 1 | certain: the resumed request's `model-request` permit commits before `k.before` runs (2 unnarrowed) |
| `composed-materialize.test.ts:50` | every decision's verdicts are `["permit"]` | the effect decisions' | if a model request precedes the suspension (to confirm) |
| `eval-path.test.ts:148`, :157 | the first decision of the scoring run | its first effect decision | if the scoring run makes a credentialed model request (to confirm) |

Checked and unchanged, because each is scoped by group, effect, origin or approval:
- `composed-approvals.test.ts:34–38`;
- `composed-stages.test.ts:91–94`;
- `composed-restored-calls.test.ts:98–104`;
- `engine-held-answer.test.ts:766–778`;
- `composed-tools.test.ts:66–68`;
- `composed-mediator.test.ts:40`: the last decision before the ask's suspension is the effect's, since the turn's model request precedes it.

To confirm, because each filters by `origin === "egress"`, and a permitted credentialed request on the stub preset's route now adds an egress-origin `secret.use` decision (choice 3):
- `composed-secret-use.test.ts:144–146`;
- `composed-egress.test.ts:58–61`.

Each changes, if at all, only by reading the decision's `kinds` or group, its expected value unchanged.

T94n.3's cases, re-read at 04c139b3, are unchanged:
- `composed-stand-in-fence.test.ts:47` reads decisions by effect;
- `composed-sandbox-fingerprints`, `composed-refused-fingerprints` and `composed-validation-budget` read no decision;
- `tooling/test/sdk-composed-containment.test.mjs:660–666` reads the stale writers' answers. A model-request decision follows its request's flow fact in the same hook, so it adds no `ok` that the landed fact would not.
- The crash pickers key on other kinds: `recovery-support.ts:173–211`, `composed-restored-calls.test.ts:35`, `composed-resumed-turn.test.ts:95`, `engine-held-answer.test.ts:442`, :651 and :716, and `composed-mcp-reconnect.test.ts:78–84`. `evictedAfter` stops at the transport's `k.before` (`recovery-support.ts:90–96`), after the hook's record.

`composed-reflection.test.ts` asserts scrubbed and revocation records only. Its permitted requests now each record a decision, and its revoked binding consults nothing (choice 4).

## 6. Seams

**Beside T94n.2b** (its contract at 54cf09b4, worker ruling 3, its close at 49c4040):
- T94n.2b changed `effects` (0.6.0) and `sdk`'s `composed-run.ts`, `composed-resume.ts`, `composed-engine.ts` and `run-tools.ts`. It touches no `egress` or `authority`.
- This ticket touches `composed-run.ts`' recorder hook and its `runEgress` wiring only, not the reopen or the precondition reader.
- T94n.2b's egress case uses matched `egressAsk` grants and an asked route. The consult's credential mode never runs on an ask, and its tunnel never injects, so its two legs are unchanged.
- W2, reading (iii) and O1 stay T94n.2b's and T94n.3's; W1 (file writes unauthorized) does not meet this ticket.

**Beside T94n.3** (landed: PR #150, close 04c139b3, ADR-345; the chain notes' "Containment on the real backend (T94n.3)"):
- **What T94n.3 changed:**
  - `composed-run.ts`: the sandbox requests carry `broker.fingerprints`, :828–830 and :853; `ComposedRunSeams.validationBudget` is gone, :259;
  - `run-budget.ts`;
  - `run-broker.ts`: `RunBroker.fingerprints`, :130–131, and O1's shut before the close, :282–288;
  - test support (`composed-support.ts`' fence, `recovery-support.ts`' `env` and stand-in fence), `census-world.ts`' `seams` (:639–640, one line fewer) and `live-safety.test.ts`;
  - four `sdk` case files and `tooling/test/sdk-composed-containment.test.mjs`.
- **What this ticket adds there.** One internal `RunBroker` member (the model route's binding) beside `fingerprints`. It does not touch `census-world.ts`, `run-budget.ts` or the sandbox request.
- **`TESTS`.** Its new `sdk` files join after T94n.3's last entry, `"test/composed-validation-budget.test.ts"` (`live-safety.test.ts:242`).
- **O1's order** (`run-broker.ts:282–288`; the writer promise :210–216; `close` :540–543). No refused path of this ticket meets it.
  - **No path of this ticket closes the broker or abandons the run.** A refused consult refuses its one HTTP request through `refuse` (`broker.ts:502`). A refused request decision returns its refusal from the recorder's hook, so that call is not sent. The run goes on in both cases.
  - **Neither can come before the header commits.** The consult needs a request on a route `admit` built "after the header" (`run-broker.ts:140–145`). The request decision runs in the `named` hook on a model request, appending through the same header-bound writer as the landed flow fact (`composed-run.ts:726`).
  - **The consult's `egress.request.decided` group** waits on the writer promise as every client group does. At the run's close, `close` shuts before `broker.close()` (:540–542), so a consult in flight then meets the landed order unchanged.
- **D-T94n.3-1** (readings (1) to (7), reading (6) the success closure) does not meet this scope.
- **Fingerprints.** An egress body refused by fingerprint stays the broker's (T94n.3's § 7 note), apart from this consult.
- **`sdk`'s version** moves from T94n.3's 0.15.0 as the gate sizes it. At 04c139b3 its API reports name no `egress` or `authority` type, so 0.15.0 is expected to stand.

**Beside T94n.4a:** see `ledger-lines.md` § 7.
- Its registration comes after this ticket's `requestDecisionSources`.
- Its credential-free tunnel grant never meets the consult.

## 7. The rows, one by one

| row | at 04c139b3 | this insert | at T94n.4's close |
|---|---|---|---|
| D-T70-3 | OPEN; notes 2026-12-02 (coordinator, T94l.1) name the gap | coordinator's dated note naming T94n.4's check | a note that the check landed; the leg stays T104's (OPEN) |
| D-T94l.1-1 | OPEN; notes 2026-12-02, -03, -04 | coordinator's note: reading (5) is T94n.4's | a note that reading (5) ended; OPEN for REC.2 |
| D-T94-1 | OPEN; last notes 2026-12-07 (T94n.3's insert and close) | coordinator's note naming the items | a note naming what landed |
| D-T94j-2 | OPEN; reading (16) noted 2026-12-02 | none: T94n.4a's (ruling 1 for T94n.4, point 1) | none |
| D-T59-5 | OPEN; credential handle and REQ-SEC-521 to T94n.8; T94n.3's note of 2026-12-07 (the fingerprints' sandbox use met) | none (boundary) | none |
| D-T94n.2b-1 | OPEN (2026-12-04); O1 fixed by T94n.3 (2026-12-07) | none: reading (iii) and the asymmetry are T94n.4a's | none |
| D-T94n-1 | OPEN | none: no test-only `modelPolicy` on a resume | none |
| D-T94n.4-1 | — | none at insert | opened, kind D, REC.2 (`ledger-lines.md` § 5.2) |

The date rule: no flip is planned. Each close note needs a UTC date not already in its row, which the coordinator's notes at insert do not block for a note.

## 8. The size, by file

The contract's Notes table is the source. Earlier prices and 1.7 times:

| part | source | cases and support |
|---|---|---|
| `egress` | 71 / 121 | 180 / 306 |
| `contracts` (with `kind-fields.json`) | 60 / 102 | 30 / 51 |
| `authority` | 110 / 187 | 100 / 170 |
| `sdk` | 109 / 185 | 321 / 546 |
| versions, ranges, shared | 12 / 20 | — |
| **total** | | **993 / 1,688** |

**The checkpoint:**
- the `exec` check first: deliverables 1 and 2, the `exec` binding and AC6, about 307 / 522;
- the stop-past figure, about 541 (1,750 × 307 / 993);
- no planned cut, and the smallest candidate is AC5's resumed form, about 30 / 51, to T94n.7.

## 9. The PHASE LOG line, and the validator's dry run

- **The PHASE LOG `inserted` line** (`ledger-lines.md` § 3.2) is 1,718 bytes with its placeholders, and 1,741 filled: the date alone, a 7-character base, `stevenvitali/heniochos-spec1-t94n-3` and 2 rounds (UTF-8, newline excluded). That is under 2,048.
- **The round-1 run** (on 49c4040 with T94n.3's stub) gave 0 violations and 81 warnings, as § 6 of `ledger-lines.md` expected. Review 1's run on 99006e48 gave the same.
- **This revision's run:** once, in tree mode, after the last edit to the contract and the ledger lines. It used a fresh `git archive 04c139b3c` copy, holding:
  - this contract and its chain row after T94n.3's landed row;
  - the Plan extensions line;
  - `nextTicket` T94n.4 with `updatedAt`, and the PHASE LOG line;
  - the T104 and T94l.1 amendment notes;
  - the D-T70-3, D-T94l.1-1 and D-T94-1 notes;

  each placed once. Its result follows.
- **The result** (foreground, 2026-12-07T08:09:45Z to 08:11:24Z): exit 0 and 0 violations, with 80 warnings:
  - all 79 lines of `accepted-warnings.txt` (82ebabfe…), none of them absent;
  - this insert's `reqindex` line, as § 6 of `ledger-lines.md` gives it.

  There was no `nextTicket` line, since T94n.4 is the lowest unlanded row, and no other warning. The run used `TMPDIR` in scratch, a `mktemp` shim first on `PATH` and `--json` to a scratch path. The copy and the scratch directory were deleted afterwards. Only this section of this file changed after the run.

## 10. History: the two stops (kept for T94n.4a and the record)

- **Stop 1 (`contracts`).** Decision 1's mint has no matched ask grant to carve from (`decide.ts:214–217`). `grant-issued@1` and the v4 `issued` run member require the carve (`sources/authority.ts:1022`; `approval.ts:329–347`).
  - Ruled by ruling 1 for T94n.4: the mint goes to T94n.4a.
  - The operator answered the record form in addendum 24: an additive revision.
- **Stop 2 (the model route's authorization).**
  - Candidate (b) failed. Admission makes no decision (`run-broker.ts:337–420` at 49c4040, :344–427 at 04c139b3); an authorization exists only for a decided effect (`point.ts:324–341`, :398–415); `authorization()` binds `effect` (`sources/authority.ts:318–332`); and nothing decides a `model.call`.
  - The operator chose (a2) in addendum 25.
  - Ruling 2 for T94n.4 directed this draft.
