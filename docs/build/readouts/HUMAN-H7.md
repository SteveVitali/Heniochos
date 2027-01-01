# HUMAN-H7 readout
Status: PENDING

> An operator or authorized human record supplies the decision; an agent must not sign or assume silence is
> approval.

## Criterion (verbatim)
From `docs/tickets/103_HUMAN-H7__any-cell-beyond-the-cap.md`, its exit criterion: "Every instance raised up to GATE-G2 has the operator's recorded answer, or the readout records at GATE-G2 that none was raised. A declined instance withholds its claim: the row is reported from the runs that did happen and is never passed on a run that did not ([REQ-ARCH-1212](../../2_canonical_spec.md#req-req-arch-1212))."

## Evidence (per item: source, `date -u` of the read, layer reached)
- Instance 1, LV-01's re-run beyond its allowance: three cases at K = 3, nine runs, about USD 0.03 expected and USD 2.70 at the ceilings. The allowance released with HUMAN-H3 (nine runs for LV-01) is drawn whole by LV-01/2, LV-01/3 and LV-01/6 — `docs/build/reports/leg-jobs-journal.json` — read 2027-01-01T04:20:58Z — layer: human-completed (the release alone; no run has been made)

## Signature
Instance 1. Operator decision (verbatim, received 2027-01-01T04:18:09Z via Claude Code AskUserQuestion): "Release 9 more runs (Recommended)" — to the question "I left something out when I asked about re-running LV-01 (three short paid tasks, three runs each), so I need to ask again. You had released 9 re-runs for LV-01, and the earlier attempts have already used all 9. Repeating it now means releasing 9 more runs beyond that allowance. Expected cost is about USD 0.03, and the cap is USD 2.70. It fits in this gate's budget: USD 25.23 of the 27.00 is left, and LV-10 needs at most 9.90 of it. The reason for the repeat is that the next two tickets (T106 and T107) check the exact version LV-01 ran on, which is now many fixes old. Do you release these 9 extra runs?" Its option text: "One more pass of LV-01's three tasks, after the LV-10 jobs. I'd record this as your explicit release beyond the allowance and raise the LV-01 limit in the test code from 9 to 18 runs. I'd still ask you before it starts."
GATE DECISIONS row: 2027-01-01T04:18:09Z | HUMAN-H7
Recorded by claude-code/claude-opus-5-6/xhigh, which does not sign. The row stays open for later instances until GATE-G2.
