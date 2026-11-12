# Decomposition Phase 4: adversarial review of the round-1 split (fresh, read-only)

You are a fresh, independent, read-only reviewer for the Heniochos build decomposition (`decompose-spec` seed mode, round 1, authorized by the operator in the Q-23 2026-11-11 build-authorization addendum). You are a Claude Code `general-purpose` subagent launched by the coordinator with explicit model `opus` and effort `xhigh`, and your runtime is verified from your own transcript. You wrote none of the plan.

The partition is the ceiling on the whole build, and the context that authored it is a biased reviewer of it. Your job is the skill's Phase-4 critique: **find what is wrong with the split before 115 contracts are written against it.** Argue each judgment from what is on disk, never from the plan's own claims.

## Rules (strictly read-only)

- **No writes.**
  - Create, edit or delete no file anywhere, including `/tmp`: no Write, Edit or NotebookEdit tool, no shell redirection into a file, no `tee`, `mkdir`, `touch`, `mv`, `cp` or `rm`.
  - No state-changing `git` command.
  - Compute only in memory (`node -e`, or `python3 -I -S -B -c`).
- **Scripts.** Run no generator. You may run a plan check script only after reading it and confirming that it writes nothing. Your own re-derivation is the evidence.
- **Off-limits.**
  - Never open `.env`, `local-only-docs/` or a term list.
  - Never run a sweep, `hash-local-inputs.sh` or a skill script that writes.
  - Do not read agent transcripts.
- **Tools.** No network. No Agent tool, WebFetch, WebSearch, browser tools or AskUserQuestion.
- **Context.** If your context runs low, return `CONTEXT-LOW` with what you have verified. Record `date -u +%FT%TZ` at start and end.

## Inputs

**The rules**
- `/Users/stevenvitali/agent-skills/skills/decompose-spec/SKILL.md`, in full: the objective and Phase 4;
- `/Users/stevenvitali/agent-skills/skills/build-memory/layout.md`: the ticket, marker and tail rules;
- the hand-off `docs/decomposition-prompt.md`, in full.

**The spec** (`docs/2_canonical_spec.md`, SHA256 `778aeb29d5bc3da29f19dc82ef2b729029a5a2edb463cf0d8b2b2490062ee972`): §0.1–§0.3, §2, §3 in full, and any row by its anchor.

**The plan** (frozen) in `docs/planning/work/DECOMP/plan/`:
- `tickets.csv` (SHA256 21ffd1a2d498fba525051053416ba36ccb6249f88f8f0a6dd72124e256a469f2);
- `req-index.csv` (SHA256 d8a7719665d5a717243a3a1279935fd08da80fa7f0cdc9a0df9ed1052fdae3ef);
- `plan.md` (SHA256 b957eda836736bb87389bb0878c686cd42710ddbbaef4367e1ca0c9cc621dd15);
- `shared-decisions.csv`, `gaps.md`, `open-questions.md`, `checks.txt`, `ticket-briefs/`, and the scripts in `gen/`.

**The maps** the plan was cut from: `docs/planning/work/DECOMP/maps/MAP-*.md`. Also `docs/planning/work/DECOMP/appendixA-rows.txt` and `docs/2_canonical_spec_artifacts/package-graph.csv`.

## Hunt for (PASS, PARTIAL or FAIL each, with evidence)

1. **Fragmented decisions.** Any two tickets that secretly share an implicit decision (a name, a schema, a helper, an error type, a pattern) that `shared-decisions.csv` does not give one earlier owner. Look especially at:
   - the contracts and sdk conventions (MAP-MS MS-1 to MS-3 against MAP-F F-1 to F-3);
   - `heniochos/outcome@1`;
   - the credential-pattern set;
   - `UsageRecord` and `CostRecord`;
   - the guard semantics split between budget and kernel;
   - the evidence-report format;
   - the custody and broker process topology.
2. **Overflow risk.** Any ticket whose working set (its REQ rows' text, the parts and code it must read, its tests and fixtures, and the implement-spec self-review, gap and verify passes) will not fit one fresh subagent context with headroom.
   - Sample at least 20 tickets, including all 25 at or above 1,200 lines.
   - Look for rows the plan merged into a ticket that the maps sized without them (MAP-F routes 38 rows out, MAP-PLAT 44).
3. **Orphan seams.** An integration point that no ticket owns because a cut created it, for example:
   - the injection seam;
   - the ledger invariant checker and byte scan;
   - the header-group append (REQ-KRN-207, REQ-RUN-202);
   - the reconstructed model record (MAP-RUN G-2);
   - the ledger-backed accounting journal adapter.
4. **Coverage and scope.**
   - Re-derive `req-index.csv`'s coverage yourself: 953 C0 ids each to exactly one implementation ticket, 40 to `deferred(spec)`, and the rest to their round.
   - Spot-check at least 40 assignments against the row's own text and part.
   - Confirm that no C1-or-later slice is scheduled, and nothing in the hand-off §4.10 out-of-scope list.
5. **Ordering and the pre-G0 closure.**
   - Re-derive the DAG yourself: confirm it is acyclic, with every edge backward.
   - Recompute the GATE-LIVE-0 closure from the G0 legs' needs (MAP-LEGS §3) over the ticket DAG. Confirm the plan's 93 tickets plus 8 legs, and that nothing needed by a G0 leg sits after `GATE-G1`.
   - Check the fallback reading: 1a is the full closure (Q-65; REQ-ARCH-1201), and the 14 skeletons after `GATE-G1` are only work no G0 leg needs.
6. **Over-factoring.** Trivially small adjacent tickets that share context and should merge to reclaim fixed cost. Name each pair, with the lines and rows.
7. **Markers and tail.**
   - The HUMAN rows match hand-off §6 and §7.5, each with an owner, trigger and withheld claims.
   - Each GATE criterion is quoted verbatim from the spec, with correct line numbers, and is never pre-answered.
   - The tail rows and their dependencies match `templates/tail/`, and the `tail=full` line is verbatim.
8. **Gap classification.**
   - Read every class-2 item ("implementation choice inside the spec"). Flag any where a requirement's meaning depends on the choice; that would be invented design disguised as an implementation choice and must become an operator question.
   - Read every class-1 item ("settled"). Confirm the cited ruling or row really settles it.
   - Judge whether each open question's options and recommendation are fair, and whether each option is checked against its rulings.
9. **Leg tickets.**
   - Each leg ticket owns its leg's rows and evidence.
   - Each names its injections and seeded conditions (REQ-ARCH-1301).
   - The recall-residual rows are recorded as unscorable, never passed.
   - Paid legs are `operator-gated`, and depend on their HUMAN rows.

## Return

Your final message is your report.
- Begin with the line `PLAN-REVIEW`, and put the tally on the next line.
- Then give, in order:
  - numbered verdicts with evidence;
  - **a numbered list of concrete revisions**, each naming the tickets, rows or decisions it changes and why;
  - the counts you re-derived;
  - your conduct;
  - the overall answer: **plan acceptable as frozen YES or NO**, with qualifications.

Never soften a real defect.
