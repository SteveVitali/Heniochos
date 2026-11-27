# T89a insert — the drafter's notes (revision 1)

Revised 2026-11-27 by the T89a insert drafter (Claude Code, claude-opus-5-5, xhigh), under T89a ruling 1.
- Every source was read at 1500871 (T89's close, PR #109) through `git show` and `git archive`.
- The build worktree was never read, and no git command ran in it.
- Nothing was written to the scratchpad root. No redirect target held `..`.

Revision 0 read at 61cd8e8. Its reasoning stands where nothing below replaces it.

## Inputs checked

- `2026-11-27-T89a-ruling-1.txt`: `768b3f67…66bef8548`, matched.
- `2026-11-27-T89a-ruling-0.txt`: `9fe40695…daadea8ad250`, matched.
- `review-1.md`: `bd0bdfdc…4cbbb4cd9a57`, matched.
- The earlier inputs (START, T89 ruling 1 and the plan check) are unchanged from revision 0.
- What changed between 61cd8e8 and 1500871 (`git diff --stat`): only `packages/verify/`, `tooling/test/`, `docs/adr/ADR-285…`, the build records and `DEFERRALS.md` (D-T89-1 to -8). So revision 0's cites outside `verify` hold unchanged.

## Ruling 0, applied

| point | where in the contract |
|---|---|
| 1, custody | Deliverable 2, "The C0 reading", quotes the spec's row: "separate custody" is the injected port, and "current scoped access" is the run's erasure scope. It cites "a second staging per run writer, or a scoped `ContentInput`", and AC9 adds the per-verification scope for REC.2. |
| 2, opt-in | Deliverable 1's Identity sentence. Deliverable 9's binding row names T94 (the seam) and T100 (the fixture's entries), beside D-T87a-6 and D-T89-5. AC9 records it. |
| 3, leg rows | AC8 has three rows: REQ-KRN-628 with both parts, naming what each holds; REQ-KRN-632 with T89a's part only, beside D-T89-4; REQ-KRN-629 whole. |
| 4, the code | `oracle_unprotected` is definitive throughout, as a part-local code beside T87's. The reserved-strings invariant names it. |
| 5, erasure | The real keystore with T83's eraser is the case. A fallback to `testKeystore` needs an OPEN FINDING line, a D-T89a row to LV-08's ticket (T107) and a statement at the top of the return (deliverable 4, AC3, and cut 1 "by coordinator ruling only"). |
| 6, notes | T90's note is dropped and T90 is listed in `ledger-lines.md` §5c. D-T79-4's note is kept (§6). |

## Review 1: dispositions

| # | disposition | where, and the adjustment |
|---|---|---|
| 1 | **adjusted** | Deliverable 5, AC4, AC5 and AC7, in the review's words: each new id gets a `SUBJECTS` entry over `world` (`integrity.ts:326–332`), `WorldOptions` (`support.ts:317–336`) is extended additively, and `package.test.ts`'s invariant (:114–131) names all seven ids. The review says "these are the only edits to T89's files". That conflicts with two other edits it needs: the invariant lives in `package.test.ts`, T87's file as T89 amended it, and the cases list must join `VERIFY_CASES` (`cases.ts:816`), as `INTEGRITY_CASES` did. So deliverable 5 and AC7 name all four edits. |
| 2 | **applied** | Deliverable 1's tamper bullets, AC1 and the tampered-evidence control use the review's text: "before dispatch `evidence_tampered`; during the attempt `evidence_tampered` or `evidence_stale`, never demonstrated or allowed"; a held attempt stays held (ADR-285 decision 3); the gate's stale reading is unchanged (`gate.ts:265–279`). The post-settle check runs only after `observe`'s held reading (`test-command.ts:311–347`). |
| 3 | **applied** | Deliverable 4's Erasure, AC3's last bullet, and cut 1 marked "by coordinator ruling only, with the same OPEN FINDING line and D-T89a row". |
| 4 | **applied** | The binding row (deliverable 9; AC8's last sentence), D-T89-8's met-not-flipped note (deliverable 9), AC8's rows, Notes' consumers "T94 and T100", AC9's opt-in item, `oracle_unprotected` definitive in deliverable 1 and the invariants, "T89a ruling 0, point 1" in deliverable 2, and the `ledger` change in parentheses. |
| 5 | **applied, option 1** | Evidence and cost are below. Deliverable 3 has the subject run's harness and the recorded edit. AC2's first bullet reads "refused and recorded … its settle records the sandbox's refusal", for both the handle's write and the in-box command. |
| 6 | **applied** | `ledger-lines.md`: 5b (T90) is dropped and T90 moved to §5c; the plan-extensions line says "T91 … by a dated note"; the PHASE LOG line says "T89's and T91's contracts carry notes" and "a binding row for T94 and T100"; 5a's leg-row clause is concrete; §6 names D-T89-8. |
| 7 | **applied** | Every `verify` cite is re-pinned to 1500871, with the review's lines, which I re-confirmed. ADR-285's names are used throughout: `checkControl`, `controlVerdicts`, `OracleControl`, `INTEGRITY_CASES`, `construct`, `kit`, `foldAttempts`, `VerificationHistory`, `VerificationState`, `CompletionGateDeps {run, validator, snapshot, head, history, clock}`, `JudgedValidation \| HeldValidation`, and `handlingOf`'s `unrepeatable`. `verify-world.mjs` is a form to follow in deliverable 3. The stale "while T89 was building" and "not visible" lines are gone. |
| 8 | **applied** | Deliverable 2, "The scoped reader", in the review's words. |
| 9 | **applied** | Deliverable 1: <ul><li>entries are `WorkspacePath`s (`compute.ts:28–35`) under one declared absolute root (`hostPath`, :243–245), and the root joined to the entry is matched textually on canonical forms against absolute profile rules (`custody.ts:217–218`);</li><li>`list` must report `kind: "file"`, never a `symlink` (`FileEntrySchema`, :181–190);</li><li>no `extensions` (`profile.ts:130–137`);</li><li>the view supplies the capabilities record, which `SandboxAdmission` carries only as a digest (`sandbox.ts:120`);</li><li>"execution interference" is read at C0 as distinct admitted placements.</li></ul> AC9 records each. |
| 10 | **applied** | `ledger-lines.md` §5c: T87 (:44, :88) and T87a (:181, :324, :484, :492) do name T89 for the moved items, and they need no note because they have landed. |
| 11 | **applied** | Below, and in the contract's Notes, "Size". |

## Finding 5: why option 1

The first option costs about 25–35 lines on top of a harness deliverable 4 needs anyway, well under the ruling's 80.
- **The form exists.** Effects' hand-rolled adoption over `ledger` is the shape: `packages/effects/test/hand-rolled.ts:71` (`PRODUCERS`), `:73–111` (`loopOver`, `createEffectGate` over the writer, reader and lease) and `:114–121` (`startLoop`, `createLedger` and `createRun`).
- **The pieces are built.** The deps are `{writer, reader, lease, decide, decisionDrafts}` (`effects/src/gate.ts:162–180`). testkit exports `createFakeDecisionPoint`, and the ledger exports `createMemoryStore` and `testKeystore` (`ledger/src/index.ts:232`).
- **Deliverable 4 already needs it.** Its committed-output path goes through a real effect gate's settle over the run's writer. So one helper of about 50–80 lines serves both deliverables, on the memory store with `testKeystore` for deliverable 3 and on SQLite with the real keystore for deliverable 4.
- **The edit itself is small.** It is two `gate.run` calls, the handle's `writeFile` and an in-box command, each settling `tool_error`, as `verify`'s own attempt settles a refusal `sandbox_refused` (`test-command.ts:284–293`). Reading the two settles back adds about 25–35 lines.
- **The decision point permits the edit,** so the refusal the settle records is the sandbox's (`backend.ts:344–346`).

## Size (finding 11)

The new estimate is about 1,700 raw, up to about 2,240, and the proposed budget is **1,250**, read at 1.75 times as about 2,190. The figures are also in the contract's Notes.

**Scaled from the plan check.** T89 ran about 59% over its plan check: about 1,330 to about 2,110 (`docs/build/pr/T89.md:103–108`). Applied to the plan check's 1,080, that gives about 1,720.

**Bottom up**, about 1,710:

| part | lines | of which |
|---|---|---|
| `verify` `src` | about 270 | deliverable 1 about 180, deliverable 2 about 40, the two controls about 50 |
| `verify` tests | about 330 | the protected cases about 290; `SUBJECTS`, `WorldOptions` and the invariant about 40 |
| `tooling/test/` | about 680 | deliverable 3 about 300, deliverable 4 about 300, the shared harness about 80 |
| the docs page | about 400 | the README about 290 and its test about 110 |
| support | about 30 | |

The docs page covers four tickets. For comparison, strategies' page covers one: 137 lines and a 78-line test.

**The upper end.** The contract's own range was about 1,080 to 1,410; at T89's rate, 1,410 becomes about 2,240.

**The budget.** 1,250, read at about 2,190, covers the central estimate. The upper end is over it, so the cut order is:
1. by coordinator ruling only, the erasure clause over `testKeystore`, with the line and the row;
2. the kit cases folded;
3. the docs page compacted.

Never cut AC2's real cases (the recorded edit among them), AC3's custody clauses, deliverable 1, the two controls or the docs page.

## Validator runs

Each run was on a fresh `git archive 1500871` copy under the scratch directory, with `TMPDIR` and `--json` inside it.
- **The base tree:** `✓ no violations (38 warning(s))`, byte-identical by `diff` to `accepted-warnings.txt`.
- **The base plus every draft:**
  - the drafts: the contract; the chain row; the plan-extensions line; the PHASE LOG line; the CURRENT STATE edit (`nextTicket` T90 → T89a); the notes for T89 and T91; and D-T79-4's note;
  - the fills: the date or timestamp for `<date>`, and a 93-byte review text;
  - the result: `✓ no violations (41 warning(s))`, byte-identical by `diff` to the 38 accepted lines plus the 3 drafted. There is no `ledger` warning.
- **History mode (`--staged`),** with the base committed in the copy and the drafts staged: `✓ no violations (0 warning(s); 5 record date(s), 537 changed protected line(s) judged)`.
- **The PHASE LOG entry** is 1,854 bytes with its placeholders, and 1,923 bytes filled.

The copies and the scratch directory were deleted afterwards.

## Points left for the coordinator

1. **Two finding-1 edits the review left out.** Its "only edits to T89's files" omits two edits that finding 1 itself needs: the invariant in `package.test.ts`, and `VERIFY_CASES`' new list. The contract names both (deliverable 5, AC7).
2. **The ADR number.** `ADR-286` is written as expected. The worker confirms it is the next free number.
