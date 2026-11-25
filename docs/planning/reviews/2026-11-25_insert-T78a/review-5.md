REVIEW REVISE

Validator: I archived docs/build, tickets, adr and the spec with its artifacts from `git archive 4c97c94` into a `mktemp -d` copy, applied the whole insert with stand-in stamps, and ran with TMPDIR and `--json` inside it. The copy is deleted. Tree mode gives 0 violations and 17 warnings at baseline, and 0 and 21 with the insert. The four added lines match ledger-lines §6 byte for byte, in order, and no other line changed. The PHASE LOG line is 1,580 B as drafted and 1,591 stamped, under 2,048. I did not re-run history mode.

Review 4: findings 1, 2, 3 and 5 are met in substance. The example and the head test are gone. The fence, `held`, both-sides and `suspended` evidence are Notes facts with correct cites. AC1 has the `held` case, and §5a reads line 234. Finding 4 is carried over, but now prescribes a mechanism (finding 7).

1. [blocking] The class at draft :119 cites `kernel.ts:2361–2363`. That line returns every resumer error, including errors before the takeover that append nothing: `not_parked` (effects resume.ts:913), `run_unknown` (:521, :596, :902), `chain_broken` (:536) and a failed acquire's `ledger_unavailable` (:597). So `not_parked` sits in two classes. Following the cite, a worker answers a pre-takeover `chain_broken` as "never refused-before-mutation, naming the takeover", when no takeover exists.
   - :118: after "(`kernel.ts:2338–2351`)," add "a resumer error before its takeover (`effects/src/resume.ts:512–602`, :899–916, returned at `kernel.ts:2361–2363`),".
   - :119: change "(`kernel.ts:2361–2363`, :2387–2414)" to "(from `effects/src/resume.ts:633–769` through `kernel.ts:2361–2363`, or `kernel.ts:2387–2414`)".
   - Notes :345: after "(`kernel.ts:2346–2349`)" add "and in the resumer before its takeover (`effects/src/resume.ts:521`, :596, :902)".
2. [blocking] The re-confirmation on T94 is recorded only in the ADR. T94's contract predates this insert and does not load the ADR, and the done-when cells of D-T77-4 and D-T78-4 do not name it (DEFERRALS.md:389, :395).
   - AC6 :261: add to the D-T77-4 note "It also owes T94 the re-confirmation of the ADR's class mapping (deliverable 1) on the composed run, over the real resumer and gate, with `sandbox.fence.applied` between the takeover and the guard's park."
3. [advisory] An `awaiting_decision` exit after the takeover (`kernel.ts:2416–2421`) has no class. It is reachable on the stand-in through `pending` (resume-support.ts:34, :144).
   - Add to :121 and to AC7 after :274: "an `awaiting_decision` exit after the takeover (`kernel.ts:2416–2421`): never `refused-before-mutation`, its answer naming the takeover;".
4. [advisory] `seam_missing` (`kernel.ts:2333–2336`) appends nothing, but it falls outside the cited :2338–2351 and is not a `RESUME_REFUSALS` value.
   - :118: add "`seam_missing` (`kernel.ts:2333–2336`), as `refused-before-mutation` or `unavailable` as the ADR states,".
5. [advisory] The list at :118 leaves out `parked`, `history_unavailable`, `schema_version_unsupported` and `resume_code_mismatch` (resume.ts:546–570). AC2 :223 and AC7 :271 put them in that class.
   - :118: after "`closed` (…)," add "every other `RESUME_REFUSALS` value (`vocabulary.ts:246–253`),".
   - Notes, after :348: add "The resumer's `onRefusal: \"close\"` path appends a takeover and a terminal (`effects/src/resume.ts:617–645`), but the kernel's `ResumeRequest` has no `onRefusal` (`kernel/src/resume.ts:38–43`), so no `closed` answer reaches the handler at C0."
6. [advisory] An unpark is the first record of its takeover group (ledger.ts:1435–1447). A refusal, a suspension, an awaiting exit or a park can follow it, so both the unpark class and the after-takeover class apply.
   - :117: add "; once that group commits, the answer is never `refused-before-mutation`, and the ADR states which record it names when a refusal, a suspension or a park follows".
7. [advisory] Notes :347 still prescribes a mechanism: "so the handler polls it while it races the handle's `exit`".
   - Replace with "so a reader sees a record only once it commits, and sees later records only by reading again."

Operator-only: none.

Writes: only the `mktemp -d` scratch copies under /var/folders, made on two runs because my first warning parse was wrong. Both were deleted, and the deletion was checked. I wrote nothing else.