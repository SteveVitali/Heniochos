# FIX.4 — The plaintext export's capturing run

- **Sequence:** 99a of 148 (fix 4) · **Phase:** 1a · foundation · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** T98a, with the tickets that landed the code it changes: T94h, T94l, T94l.1, T94n.9 and T94n.9a
- **Run:** `implement-spec spec=docs/tickets/099a_FIX.4__disclosure-owner-index.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 600 changed lines excl. generated/fixtures (the coordinator's drafter START for this insert; ADRs and records not counted; read at up to 1.75 times its figure, about 1,050, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.4 is a fix at chain row 99a, directly after T98a and before T99. It is not one of T98's run-time inserts. T97c.1's C0 census observed a plaintext `content/export` of a completed run's results answered `success` with no item, `stopped: disclosure_budget_exhausted`, after a later start in the same conversation. The coordinator's read-only diagnosis found the cause in landed `sdk` code, and the coordinator's ruling 1 on the observation routed it here under the operator's delegation, in the form of FIX.0 to FIX.3. FIX.4 owns one row, **D-T97c.1-3** (kind F): the composed engine charges a plaintext export to the last run of the selection's erasure scope, not to the run that captured it.

**Before this ticket in the chain.** T98a has landed (PR #188, ADR-385; its change a0f3e94d, its close 834d2407), on T98's close (4aed7068, PR #187, ADR-384).
- **This contract's base.** It was drafted at T98's close (4aed7068), with T98a's reviewed draft as a stub, and is re-anchored at T98a's close (834d2407). T98a changed `examples/witnesses/`, `tooling/test/standalone-witnesses.test.mjs` with its fixture, `tooling/graph/example-run.mjs` and the records, and no package source, version, range or lockfile line. So every `sdk` file:line below, read at 4aed7068, stands unchanged at 834d2407.
- **The versions at the base:** `sdk` 0.17.4 (private; its parts as peer dependencies), `kernel` 0.13.0, `contracts` 0.35.8, `ledger` 0.18.0, `budget` 0.4.1, `testkit` 0.11.0, `reference-agent` 0.8.0, whose peer range on `sdk` is `^0.17.0` (`packages/reference-agent/package.json:33`).
- **The row:** D-T97c.1-3 is OPEN, opened by the coordinator at T98a's insert (6daf681b) at 2026-12-12T07:12:41Z, in the form of ruling 1 on the observation, point 3. Its verify clause is that point's, word for word.

**What happened** (read at 4aed7068, unchanged at 834d2407; re-confirm at the tree the worker starts from; the census is in notes.md § 1):

- **The owner index keeps one run per erasure scope.** `index` (`packages/sdk/src/defaults/composed-engine.ts:484–499`) runs once per run (:483, :485), from the start-up scan (:500–504) and on every run-stream commit (:505–509), and sets `owners` (:492) and `owning` (:493–497) for the run's erasure scope. The later run's entry replaces the earlier one. The hook's calls are not chained, so two runs may be indexed out of commit order.
- **The export charges that run.** A plaintext export's `take` resolves `i.owning(scope)` (`packages/sdk/src/defaults/run-disclosure.ts:292`), then takes that run's slot (:297), its held meter (:304) or its account rebuilt from the store (:336; `runAccount` :134–154). A `ContentRef` names no run (`packages/contracts/src/generated/types.ts:191–200`).
- **Runs share a scope.** A run's erasure scope is its conversation's, or its parent's or fork source's (`packages/ledger/src/ledger.ts:253`, :619–632, :1395–1398; REQ-RUN-221, REQ-RUN-487). Each engine `runs/start` mints its own conversation (`composed-engine.ts:775`). But `sdk`'s composed test support runs every run in one conversation (`packages/sdk/test/composed-support.ts:532`), and **the composed eval opens each scoring run in its subject's conversation** (`packages/evals/src/scoring.ts:194–222`; `packages/sdk/src/defaults/eval-scorer.ts:229–299`), under the evaluation's principal (`evals/src/runner.ts:80–81`).
- **So the export is charged to the scope's last run:**
  - when that run has an account, its account and slot are charged, silently. If it is driven outside the engine, its meter is rebuilt beside its own writer;
  - when that run's account never opened, the export answers `success` with no item, `stopped: disclosure_budget_exhausted`. This covers a start refused after its header and before `budget.open` (`composed-run.ts:2210–2223`; T97c.1's row 19, refused `feature_unavailable` at the broker's process-env grant) and a scoring run, which opens no account, where its principal is the exporter's (where it is not, the kernel's owner check refuses `forbidden` first: D-FIX.4-1). In that case `runAccount` rebuilds an empty stream (`run-disclosure.ts:147–148`), the meter refuses `account_not_open` (`packages/budget/src/meter.ts:970–974`), `open` answers `disclosure_budget_exhausted` (`run-disclosure.ts:344–346`), and the kernel answers it as a success receipt (`packages/kernel/src/content.ts:232–236`, :246–248).
- **ADR-363's premise** that a selection's erasure scope names one run, so that one account answers (decisions 5 and 7), does not hold.
- **At 2fb3e4ef** the same export delivered only because a later run, row 1's (n 65), ran in the same scope after row 19's start and had an open account. That export was charged to run 65 (notes.md § 3).

**The fix, in one line:**
- **The index keeps every run of a scope, in commit order.**
- **A plaintext export resolves the run that captured its selection:** the first of the scope's runs whose committed records reference every selected item, and of the call's own principal. A selection no one run captured, or an item no run of the scope references, is refused with a registered code before anything is reserved or recorded.
- **No check is relaxed and no fallback is added.** `owners`, the principal index, and the `kernel`, `contracts`, `ledger`, `evals` and `reference-agent` packages are unchanged.

## Load (read these — do not re-read others)

- **The rulings** (gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, under `docs/planning/work/`, cited by path and SHA256):
  - **This insert's drafter START,** `_coordinator/2026-12-12-FIX.4-drafter-start.txt`, SHA256 `c0480719ba509bf70a54da846d524a4cba34ce5da410571c275b4d8315eea43c`: the scope, the census, the forms, the tests, the host-safety rules.
  - **Ruling 1 on the disclosure observation,** `_coordinator/2026-12-12-disclosure-ruling-1.txt`, SHA256 `d5659c899747bfaf78e9c88ef973d502a59e75883cd8949976757a2a353a56a5`: the defect (point 1), the route (point 2) and the row (point 3).
  - **The read-only diagnosis,** `BUILD/returns/disclosure-diag-1.md`, SHA256 `5c088c7e3cf39f38c25d140b7c672ad00d194e43579351ca6fef7e0854d12af9`: an input, not a ruling.
  - **Review 1 of this insert,** `BUILD/inserts/FIX.4-review-1-return.md`, SHA256 `968a5a7c3d92ea3ab9f91492aecfd4872e2c12323d6bf98955c0a3599c0fa778`: REVIEW REVISE, read at T98a's insert.
  - **Ruling 1 for FIX.4,** `_coordinator/2026-12-12-FIX.4-ruling-1.txt`, SHA256 `bdf4d4828be61607bd2901d3dbae6caf956dc103e2cd21d88efef5c234efb34f`. It accepted review 1 in full, its 22 replacements and the id swap (point 1), and settled D-FIX.4-1 (point 2), the principal check (point 3), the two refusals (point 4), the resolution's cost (point 5), the size (point 6) and the re-anchor at T98a's close (point 7).
  - **Ruling 2 for FIX.4,** `_coordinator/2026-12-12-FIX.4-ruling-2.txt`, SHA256 `6babbe70a2dcf8910cf99501a9481a2b86a6258040212f09fbcaa5bbd4696fc4`: D-FIX.4-1's route, from the read-only diagnosis `BUILD/returns/eval-owner-diag-1.md`, SHA256 `745955777c5bdadfb31a26cede677ebd97a6c2a384d6cc310b4b59836dbdff9c` (an input). Round 1 runs the composed eval's scoring runs under the host identity's owner principal; T100 and T101 take amendment notes; REC.2 rules the two-principal form. It changes no AC, case, mutant or path of this ticket.
  - **Any later ruling or review,** with its path and SHA256, as the coordinator gives it at the insert.
- **The drafter's notes** (`docs/planning/reviews/<date>_insert-FIX.4/notes.md` once committed with the reviews):
  - § 1, the census;
  - § 2, the forms and their reasons;
  - § 3, the 2fb3e4ef settlement;
  - § 4, the consumers;
  - § 5, the tests and mutants;
  - § 6, the versions;
  - § 7, the size.
- **The ADRs** (committed; cited, never amended):
  - ADR-363, the disclosure gate over a plaintext export: decisions 1 (`take`), 5 (the owner index), 7 (the one-run bound), 9 (the per-run order and slot), 11 (the order of checks), and its revisit trigger;
  - ADR-364, the held run's export over its live meter: decision 3;
  - ADR-311, the composed engine over the real store: :36 ("each run its own conversation") and :53 (the `owner` index);
  - ADR-324 and ADR-325, the content release and governance (ADR-325 :34, the owner check);
  - ADR-326, T94l.1's;
  - ADR-305, each run's account and journal (decisions 1 to 3);
  - ADR-383, T97c.1's census: :47, row 26;
  - ADR-340 decision 11, a peer range moved only for a depended-on package's minor; a patch inside the range moves no range;
  - ADR-374, FIX.3's, for the form of a fix insert and `sdk`'s last patch;
  - ADR-385, T98a's.
- **The contracts** (committed):
  - FIX.3's, for the form;
  - T94n.9's (`docs/tickets/095n_T94n.9__disclosure-gate-and-plaintext-export.md`): :38, :77, :98, :147, :283–284, :333;
  - T94l.1's (`docs/tickets/095l_T94l.1__flow-facts-and-secret-use.md`): :193, :197, :204, :300, and its notes of 2026-12-03 (:488) and 2026-12-09 (:498).
- **Spec rows** (`docs/2_canonical_spec.md` at the manifest's Identity pin): REQ-DX-110 (:4472), REQ-SEC-716 (:1778), REQ-RUN-221 (:1505), REQ-RUN-487 (:1632) and REQ-PLAT-528 (:2566).
- **Manifest:** `00_MANIFEST.md`'s `§ Cross-cutting invariants`, `§ Operating rules` and `§ Plan extensions` (this insert's line).
- **The style guide:** `docs/contributing/style.md` (AC8).
- **Code** (read at 4aed7068, unchanged at 834d2407; re-confirm each at the tree the worker starts from):
  - **`sdk`'s `src/defaults/composed-engine.ts`:**
    - the imports :100;
    - `headerOf` :192;
    - the owner index :479–509: `owners` :481, `owning` :482, `indexed` :483, `index` :484–499, `runStreams` :500–501, the start-up scan :502–504, the commit hook :505–509;
    - `engineDisclosures`' inputs :510–533, `owning` :513;
    - `runs/list` :562–563;
    - `keep` :599–620;
    - `resumed` :626–629;
    - `launch` :748–792, its conversation :775;
    - `unheld` :842–849;
    - `engineRelease` :852–862;
    - `engineGovernance` :863–878, `owners` :868;
    - `contentMethods` :879–893, `owner` :887;
    - `content/export` wrapped by `disclosures.ending` :957.
  - **`sdk`'s `src/defaults/run-disclosure.ts`:**
    - the module doc :1–21;
    - `OwningRun` :49–54;
    - `DisclosureInputs` :61–73;
    - `EngineDisclosures` :77–102, `take` :79–82;
    - `Slot` :104–121;
    - `runAccount` :134–154;
    - `calls` :163;
    - the operation ref :194;
    - `take` :277–312;
    - `open` :313–376, `view` :344–346;
    - `erase` :383–389;
    - `resuming` :398;
    - `ending` :399–418.
  - **`sdk`'s `src/defaults/engine-content.ts`:** the adapter's `decide` :174–214, `take` first :176–181.
  - **`sdk`'s other files:**
    - `src/defaults/engine-governance.ts:116–148` (`authorize`; `owners` :143), :173, :250;
    - `src/defaults/eval-scorer.ts:229–299`;
    - `src/defaults/composed-run.ts:2199–2238` (`admitting`);
    - `src/defaults/run-budget.ts:164–223`;
    - `src/index.ts:73–80`;
    - `package.json` (0.17.4);
    - `api/package.api.json:4`.
  - **Read for the census only:**
    - `packages/kernel/src/content.ts:157–252` (the owner checks :163 and :209, the receipt :232–248);
    - `packages/ledger/src/content.ts:175–198` (`isArtifactRef`, `referencedDigests`, exported at `ledger/src/index.ts:235`);
    - `packages/ledger/src/ledger.ts:424–445` (`ownContent`), :470–471 (`linkOf`), :619–632 and :1395–1398;
    - `packages/ledger/src/governance.ts:676–684`;
    - `packages/budget/src/meter.ts:369`, :968–975;
    - `packages/evals/src/scoring.ts:194–222`, `runner.ts:80–81`.
  - **Tests:**
    - `sdk`'s `test/engine-disclosure.test.ts`:
      - its mocks :91–130;
      - `exportOf` :195;
      - `accountOf` :202;
      - `entries` :212;
      - `storeOf` :217;
      - `spillsOf` :232;
      - `spilled` :242–265;
      - `resultOf` :276;
      - `accountAfter` :277;
      - the stub cases :486–514, :575–612 and :857–890;
      - `refsIn` :643;
    - `sdk`'s `test/composed-support.ts`:
      - `composed` :411–500;
      - `requestOf` :518–570;
      - `SECRET_USE` :573;
      - `command` :579;
      - `HostOptions` :591–;
      - `depsOf` :648–720;
      - `eventsOf` :736;
      - `runScripted` :770–809;
    - `sdk`'s `test/engine-support.ts`: `engineWorld` :74–171, `recordsOf`, `terminalOf`, `exitOf` :228, `until`;
    - `sdk`'s `test/governance-support.ts`: `destination` :43, `received` :63, `streamOf` :66, `systemOf` :77, `disclosuresOf` :79;
    - `sdk`'s `test/erasure-support.ts:60–` (`parkedBeside`);
    - `sdk`'s `test/eval-path.test.ts:126–142`, for the scoring run's header;
    - `sdk`'s `test/engine-access.test.ts:343–363`, for another principal's run in the support's conversation;
    - `sdk`'s `test/live-safety.test.ts`, its `TESTS` list :182– (`engine-disclosure.test.ts` at :282);
    - `tooling/test/secret-census-run.test.mjs` (T97c.1's census): its row 19 :321–325, `resultsOf` :111–112, op-t97c1-1 :283–290.
- **`DEFERRALS.md` rows** (in full, at the tree the worker starts from): D-T97c.1-3, with the coordinator's insert note; D-T97c.1-2 and D-T70-1, read only.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout; a living file, cited by section; frozen at T98a's close as `_coordinator/2026-12-12-chain-notes-at-834d2407.md`, SHA256 `15e2c6f5eff3ad2ac9d502dd5cf14f9ca857eb220300f6635c787ea24927b4a9`): T94l.1, T94n.9, T94n.9a, FIX.3, T97c.1, T98 and "Records".

## In scope — deliverables

1. **The index keeps every run of a scope** (ADR-386 decision 1, refining ADR-363 decision 5 and ADR-311's index). In `composed-engine.ts`:
   - `owning` maps each erasure scope to the list of its runs (`OwningRun`, unchanged), in the order their headers committed;
   - a run enters its scope's list once, and its later commits never add it again;
   - the commit hook's `index` calls run in one serial order, so the list keeps commit order and the `indexed` guard holds;
   - the start-up scan keeps the store's order. The worker confirms that `reader.streams()` answers run streams in creation order (`packages/ledger/src/sqlite.ts:453`, `ORDER BY id`; `packages/ledger/src/memory.ts:128`, a map's insertion order). If it does not, the scan orders each scope's runs by a recorded field the worker names, and ADR-386 records it;
   - `owners` is unchanged: one principal per scope, the last written (§ Out of scope).
2. **The capturing run** (ADR-386 decisions 2 and 3, refining ADR-363 decisions 1, 7 and 11). A plaintext export's run is the first of the selection's scope's runs, in that order, whose committed records reference every selected item's digest:
   - **The resolver.** `DisclosureInputs.owning` (`run-disclosure.ts:64`) takes the selection and the call's principal and answers a `Result` of the `OwningRun`, awaited. The engine's input (:513) first awaits the index's pending work, so a run whose header committed before the call is listed. It then reads each listed run's committed records through the store's reader and collects their digests with `ledger`'s public `referencedDigests` (`ledger/src/content.ts:185`). It stops at the first run that covers the selection.
   - **The helper.** The rule is one internal helper, exported from `run-disclosure.ts` and not from `src/index.ts`. It takes the scope's runs, the selection, the principal and a reader of each run's referenced digests, so AC5 can test it alone.
   - **When no run captured the selection,** the answer is a registered code, and nothing is reserved, recorded or decrypted:
     - an item whose digest no record of the scope's runs references: `forbidden`, "an export needs current read authority over every item", at `["selection"]` (`content.ts:209–212`'s code, reason and path). A scope with no indexed run keeps `run-disclosure.ts:294–295`'s landed answer, the same code and reason with no path;
     - every item referenced, but by no one run: `bounds_exceeded` at `["selection"]`, its reason naming one run's items (ADR-363 decision 7's bound, now held inside a scope).
   - **The principal.** A capturing run whose principal is not the call's authenticated principal is refused `forbidden`, with the same reason. The registry's `ending` (:399–402) records the call's principal (`call.principal?.subject?.principal`, as `content.ts:162–163` reads it, read optionally since the three stub cases call the wrapped handler with an empty call, `engine-disclosure.test.ts:506`, :603, :880) beside the call's slot, and `take` passes it to the resolver. A call with no principal is refused by the resolver, never by `ending` or `take`. At 4aed7068 the charged run was always of the caller's principal, since `index` writes both maps from one header, so this keeps a landed invariant (notes.md § 2.4).
   - **`take`'s order** (:277–312): the call's record, as landed; the one-scope check, as landed (`bounds_exceeded`); an empty selection, `forbidden`, as landed; then the resolver; then the slot, the held check and the live meter of the resolved run, as landed. `open`, `revoke`, `erase`, `revokeAll`, `resuming` and `ending`'s end are unchanged.
   - **The docs.** The module doc (:1–21) and the docs of `OwningRun` and `DisclosureInputs` say the run is the capturing one. `packages/sdk/README.md`'s statements (:386, :546) stay true: "of one run … over that run's own account".
3. **The cases** (AC1 to AC5), in `packages/sdk/test/engine-disclosure.test.ts`, which is already in `live-safety.test.ts`' `TESTS` (:282). Its mocks pass through, so its helpers serve the new legs. If a mock gets in the way, the worker may put the legs in a new file under FIX.3's rule: a file that builds no host port and reads no host takes no `TESTS` entry. The PR names the choice.
4. **The three stubs** (AC6). `engine-disclosure.test.ts`' `owning` stubs (:487–491, :576–580, :858–862) take the new shape, an async `Result` naming the same run (`refs[0].erasureScope`). Every assertion of those cases is unchanged.
5. **The mutants** (AC6), run and not committed.
6. **Versions and the records** (§ Notes, "Versions" and "The records"):
   - `sdk` 0.17.4 → 0.17.5, a patch;
   - D-T97c.1-3's close note;
   - D-FIX.4-2 opened at the close (kind D, REC.2);
   - ADR-386.

## Out of scope

- **`owners`, the principal index** (`composed-engine.ts:481`, :492; read by `content/read` and `content/export`'s owner checks, `kernel/src/content.ts:163`, :209, and governance's `authorize`, `engine-governance.ts:143`). It stays last-write-wins, which is right wherever a scope holds one principal: every engine start, and every landed `sdk` and census case but the composed eval's (`eval-path.test.ts:137`, `principal-eval` beside the owner's `principal-1`). On the composed eval path a scoring run of the evaluation's principal (`eval-path.ts:381–389`) shares its subject's scope (`evals/src/scoring.ts:215–222`), and its header moves `owners` (`composed-engine.ts:492`). Where that principal is not the owner's, whose session starts every subject (`eval-path.ts:398–406`), the owner is then refused `forbidden` on its subject run's items for `content/read` and `content/export`, and on the export reservation (`engine-governance.ts:139–147`); erase and policy changes are refused at C0 before ownership (`engine-governance.ts:21–23`). No other principal reads those items at C0: C0's identity authenticates only the owner's sessions (`authority/src/identity.ts:3–12`), so the cross-principal read needs a second authenticated principal, a test's wrapped identity or C1 (notes.md § 1.3, case 4). The kernel's owner seam is synchronous and per item (`owner(ref)`, `kernel/src/content.ts:96`), and `sdk` binds it per scope (`composed-engine.ts:887`), so a per-item answer for a read or an export needs an `sdk` digest index, not a `kernel` change; the export reservation, the erase and a policy change are checked per scope (`engine-governance.ts:116–148`), so whose a two-principal scope is stays a ruling. First-write, or "any principal with a run in the scope", would each relax a check. This is D-FIX.4-1's, opened at the insert by ruling 1 for FIX.4 (point 2), its route the coordinator's before T101's START (ledger lines § 5.2). FIX.4's principal check (deliverable 2) means no export it resolves crosses principals meanwhile.
- **The `kernel`, `contracts`, `ledger`, `budget`, `evals` and `reference-agent` packages.** None changes. A run named in a `ContentRef` or in the request would be a `contracts` change, the operator's.
- **A selection over several runs' items.** It is still refused, now inside a scope too. ADR-363's revisit trigger, "a plaintext selection may span several runs", stands (D-FIX.4-2 reading (4)).
- **A digest index or a cache of the scan.** Each plaintext export reads its scope's runs' records until one covers the selection. The cost grows with the scope's records, and nothing measures it at C0 (D-FIX.4-2 reading (3)).
- **An item referenced only on a control or system stream, or captured and never recorded.** Such an item is refused `forbidden`, where 4aed7068 charged it to the scope's last run. The census found no landed path that exports one (D-FIX.4-2 reading (5)).
- **A run driven outside the engine.** Its export rebuilds its meter from the store, beside its own writer, as landed for any unheld run (ADR-363 decision 9 orders only the engine's own resumes). FIX.4 only stops a later run from being the one charged (D-FIX.4-2 reading (6)).
- **T97c.1's census, its file and every kit.** None changes. The census exports straight after run A, where A is the scope's only run, so its result is unchanged.
- **The broker-route OPEN FINDING of 2026-12-11.** It shares no file or seam and is the coordinator's ruling before T102 (ruling 1 on the observation, point 2).

## Acceptance criteria

- [ ] AC1 — A start refused after its header (deliverables 1 and 2), in `engine-disclosure.test.ts`, the legs D-T97c.1-3's verify names.
  - **The world.** An `engineWorld` with the fixture destination `dest-1` (`spilled`'s form, :242–265, its latch or `destination`, :43). Run A is started by `runScripted(e.k, n, …)`, in `composed-support.ts`' one conversation, with at least one shell call whose result is captured (`effects.effect.settled`'s `outcome.result.content`, as T97c.1's `resultsOf` reads it). A ends `ledger.run.completed`.
  - **The refused start.** Run R, in A's conversation, with the user layer's `secret.use` grant at `exposure: "process-env"` (T97c.1's row 19 form, `secret-census-run.test.mjs:321–325`, over `SECRET_USE`). Its exit carries `feature_unavailable`, its stream holds `ledger.run.created`, and `acct-<R>` holds no `budget.account.opened`.
  - **The export.** A plaintext `content/export` of A's tool results to `dest-1` answers `success` with `delivery: "plaintext"` and `items` equal to the selection's length, and the destination receives them. `acct-<A>` gains exactly one reserve and its release (`accountAfter`), and `acct-<R>` gains nothing.

  At 4aed7068 this leg answers `items: 0`, `stopped: "disclosure_budget_exhausted"`. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Header-only runs in the scope (deliverables 1 and 2), in AC1's form, with R replaced:
  - **the scoring run's form:** a header-only run of the same principal in A's conversation, by `parkedBeside` (`erasure-support.ts:60`);
  - **a child:** a header-only run whose header names A as its `parent` and another conversation, so its erasure scope is A's (REQ-RUN-221; `ledger.ts:619–632`). The case first asserts that the child's scope equals A's.

  In each, A's plaintext export delivers, on `acct-<A>`, and the other run's account gains nothing. If the ledger refuses the child's header there, the child form is dropped and the PR names the refusal; case (3) then stays a census reading (D-FIX.4-2 reading (7)). *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A later run's account untouched (deliverables 1 and 2), in AC1's world, with run B started after A in A's conversation and completed. A runs one command only it runs and one both run, and B runs that shared one and one only it runs (the worker picks the commands). The case asserts, and the PR names, each item's digest and the runs whose records reference it: A's own item in A's records only and B's own in B's only, so AC4's span leg has no covering run.
  - **A's export of its own item:** delivered, with one reserve and its release on `acct-<A>`, and `acct-<B>` unchanged.
  - **B's export of its own item:** delivered, on `acct-<B>`, and `acct-<A>` unchanged.
  - **The shared item** (one digest, since content is keyed per scope): delivered, on `acct-<A>`, the first run that captured it.

  At 4aed7068 each of these exports is charged to `acct-<B>`. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — No capturing run (deliverable 2), in AC3's world. No leg records anything: `disclosuresOf`, `systemOf`, `acct-<A>` and `acct-<B>` are unchanged, and the destination receives nothing.
  - **A selection of A's own item and B's own item:** refused `bounds_exceeded` at `["selection"]`.
  - **An item in A's scope whose digest no record references** (A's tool result with its digest replaced, the form of `engine-access.test.ts:277`): refused `forbidden`, with the reason "an export needs current read authority over every item".
  - **Another principal's item,** in a world of its own: run X of `principal-2` (`startComposedRun` over the engine's store with `spec.principal` set, `engine-access.test.ts:350–360`'s form), then a header-only `principal-1` run in X's conversation (`parkedBeside`), so the kernel's owner check passes. `principal-1`'s plaintext export of X's tool result is refused `forbidden`, with nothing recorded and X's account unchanged. At 4aed7068 it is charged to the header-only run (`disclosure_budget_exhausted`).

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The resolution helper (deliverable 2), over stub runs and a stub digest reader, in one table:
  - an unreferenced item, `forbidden`;
  - no run, `forbidden`;
  - a selection split across two runs, `bounds_exceeded`;
  - an item two runs reference, the first;
  - a covering run of another principal, `forbidden`, with nothing read past it;
  - the call with no principal, `forbidden`.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The stubs and the mutants.
  - **The three stubs** (deliverable 4) take the new shape. Every assertion of their cases (:486–514, :575–612, :857–890) is unchanged.
  - **The mutants,** each failing its named cases, none committed. The PR names each mutant, its diff and its failing cases:
    - **M1, the index reverted to the last write wins** (one run per scope, replaced at each header): AC1, AC2 and AC3's A and shared legs;
    - **M2, the resolution reverted to the scope's last run:** the same;
    - **M3, the scope's first run with no coverage check:** AC3's B leg and AC4's unreferenced leg;
    - **M4, "any" item for "every":** AC4's span leg;
    - **M5, a not-found answer falling back to the scope's last run:** AC4's unreferenced leg and AC5;
    - **M6, the principal check removed:** AC5's other-principal row and AC4's other-principal leg;
    - **M6b, the engine's resolver given the capturing run's principal for the caller's:** AC4's other-principal leg.

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — No other landed assertion changes, and no key, secret or credential.
  - **Every other landed assertion passes unchanged,** and the PR lists each file that reads the changed paths:
    - in `sdk`:
      - `test/engine-disclosure.test.ts`, its other cases (AC1 to AC7 of T94n.9 and T94n.9a: the two-scope `bounds_exceeded` at :382 uses two engine runs, so two scopes);
      - `test/engine-export.test.ts` (:80, the plaintext export of an engine run; :147–188, the 17 header-only runs, each in its own conversation, and a reference-only export);
      - `test/engine-erasure.test.ts` (:62–69, `parkedBeside` then a reference-only export);
      - `test/engine-access.test.ts` (:343–363, another principal's run, with no export);
      - `test/engine-governance.test.ts`;
      - `test/composed-secret-use.test.ts` (:309–330, `engineRelease` with no disclosure);
      - `test/eval-path.test.ts`;
      - `test/composed-engine.test.ts`;
      - every other `sdk` case;
    - `reference-agent`'s cases: `test/headless-gate.test.ts` (:92–126, a plaintext export after its one run) and `test/headless.test.ts`. Each engine start mints its own conversation;
    - the kits: T97c.1's census, `tooling/test/secret-census-run.test.mjs`, reading `secret-census: clean`, its op-t97c1-1 export delivered straight after run A; `tooling/test/sdk-composed-containment.test.mjs` (engine worlds, no export); and `tooling/test/sdk-composed-macos.test.mjs`.

    If another must change, the worker stops and returns.
  - **Secrets:** fake credentials only, and no credential value anywhere.
  - **Host safety:**
    - no network: the file imports `./no-network.js` first, as it does;
    - the landed fixture backend, with no real `sandbox-exec`;
    - per-test temporary roots, as `engineWorld` makes them;
    - nothing reads the real home;
    - no wall-clock sleep: every wait is `until`'s, `terminalOf`'s or `exitOf`'s.

  *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines, `pnpm test:tooling` with it;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 and krn-224 passing;
  - `pnpm api` drift and semver:
    - `sdk` 0.17.5, a patch: `index.api.json` unchanged, and `package.api.json` moved only on its version line;
    - every other package unmoved. If the gate sizes anything else, the worker stops and returns;
    - `pnpm-lock.yaml` does not move;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - the composition census passes, with no entry added (§ Notes, "The census and the kits");
  - krn-221's member kits pass unchanged;
  - both sweeps;
  - `check-build-memory.sh . --staged --json <scratch>` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-file breakdown. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — ADR owned: one (ADR-386). It records:
  1. the index's list per scope, in header-commit order, each run once, under one serial order, and the start-up order as confirmed;
  2. the capturing run: the first run whose committed records reference every selected digest, read through `referencedDigests`, with the forms not taken and why (notes.md § 2.2): a digest index at commit, the store's internal capture record, a run named in the request or the `ContentRef`, refusing any scope of two runs, first-write-wins, and any fallback;
  3. the answers when none is found, `forbidden` and `bounds_exceeded`, and the principal check, with the reason it keeps a landed invariant;
  4. the census (notes.md § 1): each reader, the run it must resolve and the one it resolved, with each effect, including the composed eval's scoring run;
  5. the 2fb3e4ef settlement (notes.md § 3): the cause is unchanged; that commit's delivery was charged to a later run (n 65), and run B's resume adds no index entry;
  6. what it leaves, each with its reason (§ Out of scope): `owners` as D-FIX.4-1's, and D-FIX.4-2's readings.

  It cites, never amends, ADR-363, ADR-364, ADR-311, ADR-305, ADR-324, ADR-325, ADR-326, ADR-340, ADR-374, ADR-383 and ADR-385, and names its consumers (§ Notes). It says that no `@heniochos` package has been published, so the fix lands at these pre-release versions. *(agentic · layer: engineered)*
- [ ] AC10 — The records (deliverable 6). At the close:
  - **D-T97c.1-3** takes FIX.4's close note, flipped DONE under the date rule where AC1 to AC3 are met. If the row already holds the close's UTC date, the note carries the close's full `date -u +%FT%TZ` stamp, which the history check admits (chain notes, "Records") (§ Notes, "The records").
  - **Opened:** D-FIX.4-2 (kind D, REC.2), with ADR-386's readings.

  *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-DX-110 stays indexed to its owner, T94, in the manifest's generated index. This ticket stamps it as a part, as ADR-363 and ADR-364 did, naming what it holds: the composed engine's plaintext export reserves its disclosure budgets on the account of the run that captured its selection, of the caller's principal, never on a later run's, in a scope several runs share; a selection no one run captured is refused before anything is reserved (ADR-386 decisions 1 to 3).

The owners' rows and the LV-01 leg (D-T70-1, T101) stay theirs.

REQ-DX-110

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:**
  - `sdk` owns the composed engine's index and its disclosure registry;
  - `ledger`'s public `referencedDigests` is used as exported, and no other part changes;
  - no new graph edge, no new public export, and no export's signature moves.
- **enforced safety by default.** Each check comes with the case that fails without it:
  - **an export is charged to the run that captured it:** AC1 to AC3, with M1 to M3;
  - **one run's items per selection:** AC4's span leg, with M4;
  - **no fallback when no run captured an item:** AC4's unreferenced leg and AC5, with M5;
  - **no export crosses principals:** AC4's other-principal leg and AC5, with M6 and M6b.
- **one ledger identity:** a refused export records nothing; a delivered export's reserve and release are on its own run's account, its provenance and decision as landed;
- **secrets:** fake credentials only;
- **live-first acceptance:** no LV cell is claimed;
- **reserved strings:** `forbidden`, `bounds_exceeded`, `disclosure_budget_exhausted`, `account_not_open`, `feature_unavailable` and the answer classes, exactly as landed;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The design points** (notes.md § 2 gives the evidence; the coordinator rules any other at the insert):
  1. **Why the records.** A `ContentRef` names no run, and a run's records reference what it captured: the ledger commits a blob only with a group whose records reference its digest (`ledger.ts:1057–1065`), and refuses a run's append whose keyed refs into its own scope its store does not hold (`ownContent`, :424–445, applied at :1066–1090). So the records name the capturing run exactly, with no new state and no new export (notes.md § 2.1).
  2. **Why the first.** Content is keyed per scope, so two runs that capture the same bytes reference one digest. The first such run is charged. A later run never moves an earlier capture's charge, which also makes the answer stable across a restart.
  3. **The principal check is in the resolver,** not in `take`. That keeps the three stub cases' calls (an empty call, :506, :603, :880) unchanged but for the stub. The principal is the authenticated call's, never a request field.
  4. **The serial index** is the worker's form: a promise chain or a queue. The resolver awaits it, as `take` awaits nothing at 4aed7068.
  5. **The scan's signal.** The worker passes the export call's signal to the record reads, so an aborted export stops reading.
- **The consumers** (notes.md § 4). FIX.4 makes these landed statements outdated. Each is recorded without an edit of a landed record:
  - **ADR-363:**
    - decision 1 (:29), `take`'s "the owner index's run for that scope";
    - decision 5 (:38), "The owner index keeps each erasure scope's run, principal and conversation";
    - decision 7 (:40), "A plaintext selection names one run's erasure scope, so one account answers";
    - decision 11 (:50), the one-run bound in the order of checks;
    - the stamp's "one-run refusals" (:6).

    After FIX.4, the run is the capturing run of the caller's principal, the index keeps each scope's runs, and the one-run bound holds by records. Recorded in ADR-386 and D-T97c.1-3's close note. Its revisit trigger (:71) stands (D-FIX.4-2 reading (4)).
  - **T94n.9's contract** (:38, :77, :98, :147, :283–284, :333) and **T94l.1's** (:193, :197, AC6 :204 and :300, moved to T94n.9 by its notes at :488 and :498): "the owning run" now reads as the capturing run. Recorded as ADR-363's are. ADR-326 makes no statement of the index.
  - **T97c.1's records:** its run ledger (`docs/build/runs/T97c.1.md:57`, :77), its PR body (`docs/build/pr/T97c.1.md:161`) and ADR-383 :47 (row 26). The observations stand. Their attribution to run B's resume is inaccurate: at the observed order the scope's last run was row 19's start, and at 2fb3e4ef it was row 1's run. Recorded in D-T97c.1-3's close note, citing ADR-386. The chain notes' T97c.1 entry is the coordinator's to update.
  - **ADR-364 decision 3** stays true for the resolved run. **ADR-311 :53** and **ADR-325 :34** are unchanged by FIX.4; their two-principal case is D-FIX.4-1's. **`packages/sdk/README.md`** :386 and :546 stay true.
  - **D-T97c.1-3's compensating control** ("T97c.1's census runs its export straight after its run, and no landed contract exports after another run's start in the same conversation") lapses at FIX.4's close, as its close note says.
- **The census and the kits.**
  - **The composition census** (ADR-323; `sdk`'s `test/census.ts`) stays passing, with no entry added. No shipped component and no `RunEnv` seam is new, and its run (`startCensusRun`) starts no engine plane.
  - **krn-221's member kits** run unchanged.
  - **T97c.1's census** (`tooling/test/secret-census-run.test.mjs`) reads `secret-census: clean` and delivers op-t97c1-1, unchanged.
  - **The real kits:** `sdk-composed-containment.test.mjs` starts engine worlds, so it runs the new index, but it makes no export. `sdk-composed-macos.test.mjs` starts no engine plane. Both pass unchanged.
  - **Landed assertions that read the changed paths:** AC7 lists them; each passes unchanged, and AC6 names the three stubs.
- **Versions** (notes.md § 6):
  - **`sdk` moves 0.17.4 → 0.17.5, a patch,** as FIX.3 moved it.
    - `run-disclosure.ts` and the index are internal. `src/index.ts` re-exports from `composed-engine.ts` and `engine-content.ts` only types that do not change (:73–80), and `api/index.api.json` names no `OwningRun`, `DisclosureInputs` or `EngineDisclosures`.
    - So `index.api.json` is unchanged, and `package.api.json` moves its version line (:4).
    - The gate fails only a recorded bump smaller than the one it sizes, so 0.17.5 passes.
  - **`reference-agent`'s peer range** `^0.17.0` (`package.json:33`) holds 0.17.5, so by ADR-340 decision 11's rule it does not move. Its `workspace:*` dev edge (:37) and the lockfile do not move. No other package depends on `sdk`.
  - `kernel` 0.13.0, `contracts` 0.35.8, `ledger` 0.18.0, `budget` 0.4.1, `testkit` 0.11.0 and every other package stay.
- **ADR owned:** ADR-386 (AC9). Its consumers are:
  - **T101** (D-T70-1): HOST-01b's plaintext export after each LV-01 run is charged to the subject run that captured it, including after the trial's scoring run, whose account never opens. Its principal is the owner's, the subject's, by configuration (ruling 2 for FIX.4), so the owner check passes;
  - **T107:** an erase racing an export reservation over the GATE-LIVE-0 LV-01 stores, whose scopes hold a subject and its scoring runs;
  - **T104 and T121** (D-T97c.1-1): LV-05 COMPOSED's export need no longer follow its run directly;
  - **T115** (D-T43-7, D-T70-5, D-T79-4): the HOST-04a and HOST-04u export steps;
  - **REC.2,** for D-FIX.4-2's readings.
- **The records.**
  - **At the insert,** the coordinator's note on D-T97c.1-3 (ledger lines § 5.1), a note and no flip, and D-FIX.4-1 (kind F) opened by ruling 1 for FIX.4, point 2 (ledger lines § 5.2). D-T97c.1-3 already holds 2026-12-12, so its note takes the insert's full `date -u +%FT%TZ` stamp.
  - **At the close** (ledger lines § 5.3). A flip needs a dated note whose date the row lacks or, on a day the row already names, a full `date -u +%FT%TZ` stamp it lacks (chain notes, "Records", as corrected 2026-12-11):
    - **D-T97c.1-3** flips DONE where met: AC1 shows a completed run's export delivered after a start refused after its header, and AC1 and AC3 show the reserve and release on the exporting run's own account, never a later run's. ADR-386 names what it leaves;
    - **D-FIX.4-2** (kind D, REC.2) opens with ADR-386's readings.
- **The ids this ticket binds but does not stamp:** REQ-SEC-716 (T43's; budgets reserved before preparing a disclosure, now on the capturing run's account), REQ-RUN-221 (T33's) and REQ-RUN-487 (T71's; the shared scopes the census reads), and REQ-PLAT-528 (T83's; the export reservation, unchanged and after `take`). The PR names them.
- **The spec.** REQ-SEC-716 asks that a disclosure's budgets be reserved before it is prepared, and names no account. ADR-305 and ADR-363 make it the run's own. REQ-RUN-221 and REQ-RUN-487 make the conversation, its children and its forks one erasure scope, which the census reads and FIX.4 serves. REQ-DX-110's part is the composed engine's. No spec change is needed, and no `contracts` type changes.
- **Ruled:**
  - **By ruling 1 on the observation:** the defect (point 1), the route (a fix insert at row 99a, committed on T98a's close, landing before T101, apart from the broker-route finding; point 2) and the row (point 3).
  - **By this insert's START:** the census, the forms, the tests, the versions, the host-safety rules and ADR-386.
  - **By ruling 1 for FIX.4** (`_coordinator/2026-12-12-FIX.4-ruling-1.txt`, SHA256 `bdf4d4828be61607bd2901d3dbae6caf956dc103e2cd21d88efef5c234efb34f`): review 1 accepted in full, with its replacements and the id swap (point 1); D-FIX.4-1 and its route (point 2); the principal check, with AC4's other-principal leg and M6b (point 3); the two refusals (point 4); the resolution's cost (point 5); the size (point 6); and the re-anchor at T98a's close (point 7). See § Notes, "Settled by ruling 1 for FIX.4".
  - **By the coordinator at the insert:** any later change to the above.
- **Points left to the worker,** each recorded in the ADR:
  - the helper's name and the serial index's form;
  - the start-up order, as confirmed (deliverable 1);
  - the cases' commands and items, and whether the legs sit in `engine-disclosure.test.ts` or a new file (deliverable 3);
  - the child form's fate (AC2).
- **Stop clauses** (each returns to the coordinator):
  - a landed assertion other than the three stubs would change (AC6, AC7);
  - a refusal's code or reason would change for a selection the landed cases make;
  - the `kernel`, `contracts`, `ledger`, `evals` or `reference-agent` would need a change, an `sdk` public export's signature would move, or `owners` would need to change;
  - the gate sizes a version other than `sdk`'s patch;
  - the records of a run do not reference an item it captured (AC1 or AC3 fails with the right run listed), which would undo design point 1;
  - any change outside `sdk`'s `src/defaults/composed-engine.ts`, `src/defaults/run-disclosure.ts`, `src/defaults/engine-content.ts` (a comment at most), `package.json`, `api/` reports and `test/`.
- **Anchors to re-confirm at build time:**
  - the code and test lines in § Load, read at 4aed7068 and unchanged at T98a's close (834d2407), against the tree the worker starts from (FIX.4's insert commit on T98a's close);
  - `sdk`'s version 0.17.4 and `reference-agent`'s `^0.17.0`;
  - spec :1505, :1632, :1778, :2566 and :4472.
- **Hints from earlier gates** (not requirements):
  - **Vitest.** A vitest called directly needs `--testTimeout=120000 --hookTimeout=120000` (chain notes, T94e).
  - **One broker at a time.** The sidecar serves one run's broker at a time (ADR-305 decision 13). A start outside the engine after another run waits for that run's exit (`exitOf`, `engine-support.ts:228`; worker ruling 3 for T94n.9). `runScripted` awaits its run's exit. Never sleep.
  - **The index after a direct start.** Runs started outside the engine are indexed by the commit hook (`engine-export.test.ts:177–184` waits for it). The resolver's await on the index's pending work (deliverable 2) makes that wait unneeded for an export.
  - **Commands.** Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx` (`npx --no-install` included), a package-manager exec, `cd` in an env script, `..` in a redirect target, or a redirect into `/tmp` (chain notes, T69). Give every validator run `--json` into scratch.
  - **ADRs.** BM-ADR-01 refuses any appended note on a landed ADR other than a "Superseded by" line (chain notes, T94n.4).
  - **Watched gates:** the composition census; krn-221.
- **Size.** Raw counts, priced at 3.4 times, with 2.9 beside it, source and cases apart (notes.md § 7). The 3.4-times price is the one the checkpoint and the stop use, against the read budget of about 1,050.

  | file | raw | at 3.4 times | at 2.9 times |
  |---|---|---|---|
  | `sdk`'s `src/defaults/composed-engine.ts`: the list per scope 4, the serial index 6, the resolver input and its record scan 14, comments 6 | 30 | 102 | 87 |
  | `sdk`'s `src/defaults/run-disclosure.ts`: the helper with its doc 28, `take` and `ending` 9, `DisclosureInputs` and type docs 5, the module doc 5 | 47 | 160 | 136 |
  | `sdk`'s `src/defaults/engine-content.ts`: a comment, if it moves | 1 | 3 | 3 |
  | `sdk`'s `package.json` | 1 | 3 | 3 |
  | **source** | **79** | **268** | **229** |
  | `sdk`'s `test/engine-disclosure.test.ts`: the three stubs 15, the shared-scope world 32, AC1 22, AC2 22, AC3 40, AC4 39 (its other-principal leg 15), AC5 26, headers 8 | 204 | 694 | 592 |
  | **FIX.4** | **283** | **962** | **821** |

  Reports and the lockfile are generated or unmoved, and the mutants are run, not committed.
  - **At the measured rates, by file class:**
    - **FIX.3's, the closest class** (a fix in `sdk`'s engine source with its cases in `sdk`'s engine tests): about 2.3 times (664 against 287 raw), which gives about 651;
    - **case-heavy work,** at 2.0 to 2.5 times for the cases with the source at T98's 2.8: about 629 to 731;
    - **T98's 2.8 overall:** about 792;
    - **T98a's 3.7,** whose class does not fit (mostly new example source, with cases run in a child harness): about 1,047, still under the read budget.
    - No rate puts FIX.4 past the read budget of about 1,050, so no cut is needed beyond the named one.
- **The worker's checkpoint.**
  - **What comes first:** the source, deliverables 1 and 2: `composed-engine.ts`, `run-disclosure.ts` and `engine-content.ts`. That is about 78 raw, about 265 at 3.4 times and about 226 at 2.9 times. Then the worker measures.
  - **The rest** is about 205 raw: the cases and the `package.json` line.
  - **The stop-past figure.** If the measured count is above about 289, the rest, run at the rate the work so far ran, would take the whole past the read budget. Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-file breakdown. Here 289 is 1,050 × 265 / 962, so the stop catches a source rate above about 3.7 times. The measured count is compared as it stands, never multiplied.
  - **The named cut.** On a PLAN-CHECK, AC2's child form and AC3's shared item move out first, about 18 raw (about 61 at 3.4 times). D-T97c.1-3's verify text is still met without them, and each becomes a D-FIX.4-2 reading.
  - **No split is planned:** the whole is about 962 at 3.4 times, under the read budget. On a PLAN-CHECK the coordinator rules any move; the worker does not take one alone.
- **Settled by ruling 1 for FIX.4** (the drafter's points; none is the worker's):
  1. **D-FIX.4-1, `owners` on the composed eval path** (point 2; § Out of scope; notes.md § 1.3, case 4). A scoring run of the evaluation's principal shares its subject's scope. Where that principal is not the owner's, once its header commits the owner is refused `forbidden` on its subject run's items for `content/read` and `content/export`, and on the export reservation. At C0 that is a denial only: no other principal reads them, since only the owner's sessions authenticate.
     - D-FIX.4-1 (kind F) opens at the insert with review 1's text, its route and verify set by ruling 2 for FIX.4: round 1 runs one principal per scope by configuration, and REC.2 rules the two-principal form (ledger lines § 5.2).
     - **Its route:** ruling 2 for FIX.4 (`_coordinator/2026-12-12-FIX.4-ruling-2.txt`, SHA256 `6babbe70a2dcf8910cf99501a9481a2b86a6258040212f09fbcaa5bbd4696fc4`), from a read-only diagnosis (`BUILD/returns/eval-owner-diag-1.md`, SHA256 `745955777c5bdadfb31a26cede677ebd97a6c2a384d6cc310b4b59836dbdff9c`, an input). At C0 the composed eval's scoring runs carry the host identity's owner principal, ADR-313 decision 5's C0 reading; no spec row requires the two to differ. T100 and T101 take amendment notes at this insert (ledger lines § 4), and T101's AC9 checks the configuration on fixtures. REC.2 rules whose a scope with two principals' runs is, with the per-item form (an `sdk` digest index for reads and exports) named.
     - FIX.4 builds nothing of it.
  2. **The principal check** (point 3; deliverable 2) is a landed invariant made explicit: `owners` and `owning` come from one header, so the charged run was always the caller's principal's. Form (a) alone would break that in a two-principal scope. AC4's other-principal leg and M6b are in.
  3. **The two refusals** (point 4; AC4: a span inside one scope, and an unreferenced item) are registered, landed answers for `content/export`, and not a fallback. They are named in ADR-386 and D-FIX.4-2. A scope with no indexed run keeps `run-disclosure.ts:294–295`'s landed answer, with no path.
  4. **The resolution's cost** (point 5) is bounded: at most every run of one scope, stopping at the first covering run. It stays unmeasured, and D-FIX.4-2's reading (3) carries it to REC.2.
  5. **The size** (point 6): about 283 raw with AC4's other-principal leg, priced above. The checkpoint stays after the source, and the named cut is unchanged.
  6. **The re-anchor** (point 7), confirmed at T98a's close (834d2407; notes.md § 10):
     - T98a changed no `sdk` file this contract anchors, and `sdk` is still 0.17.4;
     - D-T97c.1-3's committed verify clause is ruling 1 on the observation's point 3, word for word. So the close note's verify clause and AC10 stand as drafted.
- **Why this is an insert.** T97c.1's census observed the effect, and the coordinator's read-only diagnosis found it in landed `sdk` code, outside T97c.1's and T98's scopes. Ruling 1 on the observation routed it here, after T98a and before T99, committed on T98a's close, to land before T101. Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
