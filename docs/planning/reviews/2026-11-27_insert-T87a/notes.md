# T87a insert — the drafter's notes (revision 1)

Revised 2026-11-27T08:21:27Z by the T87a insert drafter (Claude Code, claude-opus-5-5, xhigh), under T87a ruling 1. Every source was read at 1d72fd4 (T87's close) through `git show` or `git archive` into the scratch directory. The build worktree was never touched. Every line cited below is at 1d72fd4.

## Inputs checked

- `2026-11-27-T87a-ruling-1.txt`: `9688c7b1…02c47e319`, matched.
- `review-1.md`: `59e24871…4ac6e732d`, matched.
- `2026-11-27-T87a-ruling-0.txt` (`18cf49d2…a8e818`) was read too, since the review and ruling 1 apply it.
- The earlier inputs (START, T87 ruling 1, the plan check) are unchanged from revision 0.

## Finding 1 (the moved head): evidence

1. **What head does the token bind?** The candidate's. `beforeFinish` mints the allow's token as `mint(candidate.head, target.snapshot)` (`packages/verify/src/gate.ts:184`). `mint` digests `{run, task, head, snapshot}` (:117–122). `FinishCandidate.head` is "the run's committed head when it proposed the finish" (`contracts/src/harness/seams.ts:124–130`).
2. **Does `admit` compare it exactly?** Yes. `if (current?.head !== token.head) return err(refusal("completion_stale", …, ["head"]))` (`gate.ts:222–224`). T87's case holds it: `admit(token, { head: HEAD + 1 })` is `completion_stale head` (`test/cases.ts:507`, :529).
3. **Do the test command's effect records land in the subject run?** Yes, on the composed path D-T87-1 names, "runs … through the run's effect gate":
   - The validator runs its command through `deps.gate.run(...)` (`test-command.ts:361–366`), after `deps.budget.admit` (:344).
   - The run's effect gate is `RunEnv.effects`, which `Permit.effects` hands on (`kernel/src/wiring.ts:85–97`). It is T37's `createEffectGate`, which requires the run's `writer` (`effects/src/gate.ts:162–175`, :260–261) and commits each group through it (`commit`, :343–352).
   - Its kinds take only `run` and `recovery` streams (`contracts/src/generated/registry.ts`, the `effects.effect.*` rows). A recovery stream is bound to its subject's exact terminal (`ledger.ts:640–656`), so before the terminal the intent (with the decision's drafts), the marker and the settle all commit on the subject run.
   - T87's own tests could not see this. Their `standInGate` writes nothing to a ledger (`test/support.ts:207–255`).
4. **So, would `admit` refuse every `allow` `completion_stale`?** Yes. That is every `allow` of a task with a required validator, when the kernel passes the run's committed head as `current`, which ADR-282 decision 2 and the seam's comment ask for ("refusing it when the head … moved since"). The unverified allow (`gate.ts:165–169`) runs no validator and is unaffected.

## Finding 1: the options

- **(a) Kernel-side, no change to `verify`. Not workable.**
  - The kernel cannot supply an effect gate whose records avoid the subject run. The `effects` kinds take only `run` and `recovery`, as above. The kernel has no `effects` edge to build one (graph row 33). A run per validation is REQ-KRN-622's linked runs, which are C1.
  - The only kernel-only reading is a record classifier: pass `admit` the token's head when every record after it is the gate's own. That means the validation effect's groups, found by `verify`'s tool id `verify.test-command` across a no-edge boundary, plus their authority and budget drafts.
  - That moves the gate's staleness rule into the kernel. It hands `admit` a head that is not the current head the seam documents. A misclassified subject write would be admitted.
- **(b) A narrow change in `verify`'s gate. Preferred, and the contract is written for it.**
  - No option the seam already has carries a head: `CallOptions` is `{signal, timeoutMs}` (`contracts/src/cancellation.ts:10–14`), and `FinishCandidate` is read before the round. So the reader goes in `verify`'s own construction input, not the `contracts` seam:
    - `gate.ts:50–57`, `CompletionGateDeps`: add an optional `head?: (options?: CallOptions) => Promise<EventSeq>`, the run's committed head.
    - `gate.ts:182–186`, the pass branch: mint over the head read after `validate` returns (:176), not `candidate.head`. Without the reader, `candidate.head`, as today.
    - `gate.ts:1–12`: the header comment's token sentence.
  - Unchanged: `admit` (:201–233), the snapshot rule, the rounds, the reasons, the other values, and the verdict's target head (:171–175).
  - A new case in `VERIFY_CASES`. The kernel supplies the reader through its `deps.completion` factory (deliverable 6).
  - Semver: `CompletionGateDeps` is exported (`src/index.ts:19–24`), so its new member is `signature-changed`, major (`tooling/api/semver.mjs:168–181`). That takes `verify` from 0.1.0 to 0.2.0, with no dependents. `contracts` does not move.
  - The amending ADR is T87a's. It amends ADR-282 decision 7 ("a token over the run, the contract's identity, the candidate's head and that snapshot"), and D-T87-4's reading "the token's fence is the candidate's head under the caller's writer CAS" gets a note.
  - ADR-282's revisit trigger ("T87a's kernel binding needs any member the seam lacks") does not fire. `contracts`' `CompletionToken` comment ("the candidate's head", `seams.ts:131–135`) stays as landed, marked for REC.2.
- **(c) A new seam member. Rejected.** Examples are a frontier on `allow` or on `admit`'s `current`.
  - It changes an exported `contracts` type, which is `signature-changed`, major: `contracts` goes from 0.32.5 to 0.33.0.
  - All 20 packages' `^0.32.0` peer ranges would move, with `CONTRACTS_MAJOR` and the reference-part literal (chain notes, "Checks").
  - It fires ADR-282's revisit trigger.
- **What changes if the coordinator rules otherwise.**
  - Under (a): deliverable 3 goes. Deliverable 6 gains the classifier, AC4's token-head clause changes, and the T89 note and §2/§3 of `ledger-lines.md` lose the head sentence.
  - Under (c): deliverable 3 becomes a `contracts` change, with every peer range moving, which ruling 0 and the stop rule currently forbid.
  - The placeholder `<finding-1 ruling>` is in the contract's Load and deliverable 3, in ledger-lines §2, §3, §5a and §5c, and it is filled with the ruling's name.

## Review 1: dispositions

| # | Disposition | Where, and the adjustment |
|---|---|---|
| 1 | **adjusted**, after the evidence above | Deliverable 3 (new) and deliverable 6's terminal-admission bullets, in the review's words, fitted to T87's API: the kernel calls `admit(token, { head })` under `ctl.serial` immediately before the terminal group (ADR-282 decision 2), and the token's head is the head after the gate's own records, by option (b). "Asks the gate again" now reads as "no `completed`; the allow's drafts commit first, as a `retry`'s do; a later finish asks the gate again", because ADR-282 says "refuses completion on any refusal". AC4: "a head that moved after the token". |
| 2 | **applied** | AC9, "both parts (T87's gate side, whose leg row T87 does not open, and this ticket's kernel side)" for -612, -613, -617 and REQ-SCOPE-311; deliverable 11; ledger-lines §2 and §5a. D-T87-1 at 1d72fd4 confirms that T87 opened rows for the five ids only. |
| 3 | **applied, adjusted** | The fold's-form text is ruling 0 point 2's. The stop list and AC8 carry the `verify/src` line, adjusted by ruling 1: "but the `drafts` filled with the builders' output and deliverable 3's head reader", since ADR-282 decision 2 has the gate fill `drafts`. AC10 has the escalate and INJ-10j items, the latter citing SR-11 and ADR-225:32, as ruling 1 adds. |
| 4 | **applied** | Deliverable 5's "Where the tests run"; deliverable 7's "refused `closed` by the memory store (testkit's fake refuses nothing after a terminal)"; deliverable 8 is in `tooling/test/`; AC2 and AC3 are split between `tooling/test/` and the kernel suite. All four cited lines hold at 1d72fd4: `fakes.ts:181–230`, `support.ts:278–279` and `:302`, `package.json:36–41`. |
| 5 | **adjusted** | `FinishCandidate` at 1d72fd4 is `{run, reason, result?, head}`, with no budget or seam member. So the per-run seams (the head reader; the validators' `ExecHandle`, effect gate and decision inputs as `Permit` carries them, `wiring.ts:91–97`) go through `deps.completion`, typed as a factory as `GuardFactory` is (`kernel.ts:280–289`). That is deliverable 6. |
| 6 | **applied** | Deliverable 6, "On the `finishTurn` seam's `end`", in the review's words; AC4. |
| 7 | **applied** | Deliverable 4, "Delivery", in the review's words, plus a test that holds the rebuilt records equal to the decision's `feedback`. |
| 8 | **applied** | AC10: "a decision settled after a cancellation is not committed (K6:269's partial verdicts read as those already committed; for REC.2)". |
| 9 | **applied, recomputed** | At 1d72fd4, D-T75a-1 already holds 2026-11-27 (T87's note), and D-T87-3 was opened 2026-11-27. Deliverable 11 reads: "a later UTC date than any date the row already holds (D-T75a-1's T87 note of 2026-11-27 included, and a coordinator note's `<date>` if one is added)". Ledger-lines §6 says the same. |
| 10 | **applied** | Deliverable 8 is the shared kernel-run harness (about 150), with the seam check at about 100. The cut list saves about 100 for the seam check, since the harness stays, and moves REQ-POS-110's stamp and AC9 row with deliverable 7. Size is recomputed below. |
| 11 | **applied** | T87's own note now routes D-T75a-1, so §6 drafts no required coordinator note. The optional one is in `DEFERRALS.md:89`'s form, "OPEN — `<date>` coordinator (…): …". |

The review's "Checked and clean" advisory on S6 is taken: INV-K2-1's recorded `manifestDigest` (`block.ts:245–265`), and the unwired `ledger.code_differs`, are in deliverable 9 and AC10.

## Other changes from T87's landed code

- **Names.** The seam's real names (ADR-282 decision 1) replace every name written against T87 ruling 1's description. The refusal codes are `token_invalid` and `completion_stale`. The kit-ready cases are `VERIFY_CASES` (14) over `test/support.ts`.
- **The gate fills `drafts`.** ADR-282 decision 2 and ruling 1's clarification of ruling 0 point 3 put the builders' output in the decision values. The kernel commits `drafts` as given and needs no builder seam, so the kernel-declared recorder interface of revision 0 is gone.
- **Commit groups.** These follow ADR-282 decision 2: `allow`, `block` and `exhausted` in the terminal's group, `retry` and `escalate` first. Revision 0 had only `allow` in the terminal's group.
- **`exhausted`** carries its own `budget_exhausted` outcome (seams.ts:181–186), so revision 0's stop case on the ceiling's source becomes "an `exhausted` arrives without its ceiling's outcome".
- **INJ-10j.** It is the coordinator's reading, per ruling 1, in deliverable 6, AC9's REQ-SCOPE-311 row and AC10, with a dated note for T105 (ledger-lines §5d).
- **Records.**
  - T87a closes D-T87-3 and notes D-T87-4 at its close (deliverable 11).
  - The PHASE LOG line has base 1d72fd4.
  - CURRENT STATE moves `nextTicket` from T88 to T87a.
  - The plan-extensions line names T87's landing (PR #106, about 2,680 lines).

## The five questions

Revision 0's answers stand, with these updates at 1d72fd4.

1. **The two kinds.** They are unstated (`registry.ts:550`, :552). Bounded bodies and `kind-fields.json` entries are as before. `verify`'s gate fills `drafts` with them, and the kernel's writer attributes each draft to producer `verify` once `{part: "verify"}` joins `KERNEL_PRODUCERS` (`ledger.ts:583–592`, :676–690). The drafts go in `STATED_DRAFTS` (`drafts.fixture.ts:36`).
2. **Commit first.** This follows ADR-282 decision 2: the terminal's group for `allow`, `block` and `exhausted`, first for `retry` and `escalate`. The terminal-run refusal is already enforced (`after_terminal`, store `closed`, `acquire` `closed`, ADR-260) and is held by test, the `closed` clauses over the memory store in `tooling/test/`.
3. **The kernel binding.** `deps.completion` is a per-run factory typed through `contracts/harness`, with no `verify` edge. `verify` joins `KERNEL_PRODUCERS`. Validators are admitted only with the gate bound (`admission.ts:148–150`). `beforeFinish` runs at `finish` and the `finishTurn` end, and `admit` runs before the terminal. The summary is unchanged (`control.ts:89–101`).
4. **Offline scores.** Over T86's `createMeasurement` into a separate run, keyed by the judged run and step, with no kernel sampling seam. The scoring-run shape is T91's (SD-161), and REQ-POS-110 is stamped whole (ruling 0 point 4).
5. **D-T75a-1.** S6 is filled from `verify.requirement.verdict` (K2:912). `@1` is kept as additive (ruling 0 point 2). Every digest shifts through `unfilled`, the battery check is converted in its own commit, and INV-K2-1's recorded digest is noted.

## Size

- The plan check's figures are about 790.
- This contract adds up to about 630:
  - the builders and `drafts` (85);
  - the head reader and its case (45);
  - the admission (35);
  - the `finishTurn` path (55);
  - the gate-fault, escalate and `admit`-refusal branches (60);
  - the kernel-run harness (150);
  - the seam check (100);
  - the memory-store clauses (40);
  - the battery and fold test (40);
  - the mutants and the scan (20).
- That gives about 790 to 1,420 raw. T87 itself ran about 46% over its cut plan (about 1,840 to about 2,680).
- The proposal is a budget of **1,000**, read at 1.75 times, about 1,750. The cut order is ruling 0's: the seam check (saving about 100, since the harness stays), then the S6 fold, then deliverable 7 to T91 with REQ-POS-110's stamp and its AC9 row.

## Validator runs

All three are on fresh `git archive 1d72fd4` copies under the scratch directory, with `TMPDIR` and `--json` inside each:
- **The base tree:** `✓ no violations (31 warning(s))`, exactly the accepted 31.
- **The base plus every draft:** the contract, the chain row, the plan-extensions line, the PHASE LOG line, the CURRENT STATE edit, and the notes for T87, T88, T89 and T105. Sample fills were `<date>`, a 25-byte ruling name and a 93-byte review text. The result is `✓ no violations (38 warning(s))`, byte-identical by `diff` to the 31 accepted lines plus the 7 drafted. There is no `ledger` warning. The filled PHASE LOG entry is 1,935 bytes.
- **The same, plus the optional D-T75a-1 note:** `✓ no violations (38 warning(s))`, identical.

The copies and the scratch directory were deleted afterwards.

## Points for the coordinator

1. **Rule on finding 1.** The drafts are written for (b), with `<finding-1 ruling>` to fill.
2. **The allow refused at `admit`.** Its `drafts` commit first, as a `retry`'s do, so that the verdict is durable and the strategy's validations come from records. ADR-282 decision 2 names the terminal's group for `allow` but says nothing of a refused one. This is marked for REC.2.
3. **The optional D-T75a-1 note.** T87's note already routes the row, so the coordinator's note is optional.
