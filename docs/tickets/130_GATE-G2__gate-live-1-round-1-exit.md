# GATE-G2 — GATE-LIVE-1, the round-1 exit

- **Kind:** gate · **Phase:** 1b · gate · **Sequence:** 130 of 148
- **Depends on:** T121
- **Legs:** all 14, LV-01 to LV-14; the dependency is T121, the exit ticket
- **Readout:** `docs/build/readouts/GATE-G2.md` (from `templates/READOUT.md`)
- **What follows the disposition:** the release-gate HUMAN rows HUMAN-H8 to HUMAN-H16 take GATE-G2 as their trigger, because the first operator-approved public release gate follows a round's live exit (hand-off [§7.5](../decomposition-prompt.md#release-gate)). Nothing is published in round 1 ([REQ-ARCH-1210](../2_canonical_spec.md#req-req-arch-1210)).

> **Milestone gate — NOT an `implement-spec` input.** The chain STOPS here until the operator
> dispositions the readout. Never guessed past.
> An operator or authorized human record supplies the decision; an agent must not sign or assume silence is approval.

## Leg tickets
Each line is the ticket's `Live stage` in `tickets.csv`.
- **LV-01, LV-02, LV-03, LV-05, LV-08, LV-10 and LV-11, the G1 halves** — T121 (`129_T121__gate-live-1-exit-run-and.md`): operator-gated: GATE-LIVE-1 share, G1 halves 132 runs (LV-01 36, LV-02 32, LV-03 5, LV-05 20, LV-10 39; USD 6.12 / 39.60; CELL-02c's and CELL-10b's GATE-LIVE-0 runs are in the 90-run share, spec 3.8); no RERUN (assigned to GATE-LIVE-0), so a re-run here returns to the operator (HUMAN-H7). T121 also owns the round-1 exit report ([REQ-SCOPE-300](../2_canonical_spec.md#req-req-scope-300)).
- **LV-04** — T115 (`123_T115__lv-04-durable-approvals.md`): operator-gated: GATE-LIVE-1 share, LV-04 166 run-equivalents reserved (160 + CELL-04b and CELL-04e), 118 used; of the 48 freed, 6 moved to GATE-LIVE-0 under the OQ-01 answer and 42 stay spare (leg-amendments-r1.csv line 123); no re-run allowance.
- **LV-06** — T116 (`124_T116__lv-06-compaction.md`): operator-gated: GATE-LIVE-1 share, LV-06 30 run-equivalents at the USD 0.90 envelope (USD 1.39 / 9.00); no re-run allowance.
- **LV-07** — T117 (`125_T117__lv-07-agents-md-skill-mcp.md`): operator-gated: GATE-LIVE-1 share, LV-07 14 runs (USD 0.65 / 4.20); no re-run allowance.
- **LV-09** — T118 (`126_T118__lv-09-standalone-adoption-from-tarballs.md`): operator-gated: GATE-LIVE-1 share, LV-09 9 runs (USD 0.42 / 2.70); no re-run allowance.
- **LV-13** — T119 (`127_T119__lv-13-docs-and-examples-on.md`): operator-gated: GATE-LIVE-1 share, LV-13 1 run (USD 0.05 / 0.30); no re-run allowance.
- **LV-12 and LV-14** — T120 (`128_T120__lv-12-linux-helper-and-lv.md`): operator-gated: runner pushes only (model-free, no model key): up to 3 LV-12 jobs of 30 min and 3 LV-14 jobs of 5 min (USD 0.69 worst case), each push its own question. T120 is not an ancestor of this gate: those legs never block exit ([REQ-ARCH-1502](../2_canonical_spec.md#req-req-arch-1502) (2)), and T121 reads their evidence if present.

## Criterion (verbatim from the spec)
Quoted from `docs/2_canonical_spec.md` at SHA256 `134431b262833d70ee108ea6a8931792b4c15e53ccd96f0d32c1a9aab8228bfa` (Amendment 1 with its erratum), at its line numbers.
- **[§3.3](../2_canonical_spec.md#s3-3) line 904:**
  > **GATE-LIVE-1 is the round-1 exit.** Every C0 requirement is re-checked there on its mapped leg. No gate reports a row it did not run. A hold is never reported as a pass, and a not-scorable cell is missing data, counted separately (REQ-ARCH-1202; CONVENTIONS §9.2).
- **[REQ-ARCH-1502](../2_canonical_spec.md#req-req-arch-1502), line 1101, in full, as amended** (Amendment 1, A-05: item (3) counts 22 rows, with REQ-PLAT-601 added):
  > Round 1 exits at GATE-LIVE-1 under one rule. (1) Every C0 row on a claimed platform's legs (macOS 14.4 on the named host) passes, or is a NONE row closed at its own layer (§3.6); a hold on any such row blocks exit. (2) A row whose only path is LV-12 (15 rows) or LV-14 never blocks exit, because Q-58's selected option makes the Linux claim conditional ("C0 can claim Linux if LV-12 passes") and gives Windows refusal evidence only: if LV-12 does not pass within Q-58's three jobs, Linux stays unclaimed, its rows are reported `platform-held` with no Linux claim, and they carry to the round that next runs a Linux leg; this is a platform-scoped hold, not a waiver, because no claim is made for that platform. (3) The release-group NONE rows (§3.6, 22 rows, including REQ-PLAT-601, -602, -603, -616 and -621) close at the first operator-approved release gate (REQ-ARCH-1210), not at round-1 exit, and are reported `release-gate`. (4) A cell designed to be not-scorable is expected missing data and never holds a row; an unexpected not-scorable cell holds its row (§3.4.1). (5) Any other hold blocks exit unless a REQ-SCOPE-316 waiver exists: an operator ruling recorded in DECISIONS naming the leg, the rows and the reason, never a blanket acceptance *(O3; FND-O2-055, FND-O2-057, FND-O2-058, FND-O2-060, FND-O2-056, FND-X4-012)*

## Pre-registered thresholds
Fixed here, before the gated work, and never moved to fit a result. [§3.4.1](../2_canonical_spec.md#s3-4-1) and [§3.4.2](../2_canonical_spec.md#s3-4-2) (which adopts [`leg-amendments-r1.csv`](../2_canonical_spec_artifacts/leg-amendments-r1.csv)) bind every leg by reference; where they differ from `live-legs.csv` or `leg-corrections.csv`, they govern.
- **The exit statuses, [§3.2](../2_canonical_spec.md#s3-2) line 884:**

  ```
  perRequirement: Map<RequirementRef, 'pass' | 'hold' | 'not-live' | 'platform-held' | 'release-gate'>;
  ```
- **The rows decided at round-1 exit, §3.4.2 line 946** (as the 2026-11-12 erratum amends it: ten rows plus REQ-SEC-435's LV-04 MAC cell, OQ-10, which T115 records unscorable):
  > The other 10 stay unscorable on their legs, never passed (REQ-ARCH-1301): REQ-ARCH-802, REQ-ARCH-908 and REQ-SEC-714 (c: not definable without added runs) and REQ-POS-102, REQ-POS-412, REQ-SEC-218, REQ-ARCH-215, REQ-KRN-553, REQ-ARCH-810 and REQ-KRN-213 (d: not definable at C0; for REQ-KRN-213, its load branch). Round-1 exit decides each of these ten rows, plus REQ-SEC-435 (its LV-04 MAC cell; OQ-10, code (d): no C0 consumer), by a per-leg REQ-SCOPE-316 waiver or a hold (REQ-ARCH-1502 (5)), and none is a funded cell.
- **The hold rule, §3.4.1 line 938, in full** (REQ-ARCH-1502 (4) cites it):
  > - **LV-01 hold rule (FND-O2-056; FND-O2-049).** A *cell* in the hold rule is X4's per-requirement observation cell, not an E2 experiment cell. Cells designed to be not-scorable are **expected** missing data: they are reported with their reason, counted separately (CONVENTIONS §9.2) and never hold a row or block exit. These are the seeded case whose tests cannot start, and INJ-01g when the model issues no parallel calls. An unexpected not-scorable cell holds its row.
- **Per-leg pass and hold, in full** (`live-legs.csv` columns `observable_pass` and `hold`, adopted by reference, §0.1 item 4). The G1 halves of the GATE-LIVE-0 legs keep the pass and hold quoted in GATE-G1:
  - **LV-01** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 2). Pass: "every scored cell meets the predicate of each mapped requirement; terminal outcome typed; scoring run separate; ledger checker 0 violations; no plaintext captured content in the store (byte scan)". Hold: "any cell not-scorable, any refused leg, any checker violation, or any provider outage → the mapped requirements stay open and round 1 does not exit".
  - **LV-02** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 3). Pass: "resumed run reaches a typed terminal outcome with the crash-matrix outcomes; no duplicate dispatch marker; in-doubt effects settle per their recorded plan". Hold: "resume refusal of an unexpected kind, a duplicate effect, or an unrecorded outcome → hold".
  - **LV-03** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 4). Pass: "each denial observed against a working control and allowed counterpart; capability probe records the enforcement level; overhead reported against the S1 macOS reference". Hold: "any denial not scorable or any probe not paired → hold for that dimension".
  - **LV-05** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 6). Pass: "model calls succeed only through the broker; denied egress recorded with egress.request.decided; no secret value in context, ledger, environment or argv (census)". Hold: "any secret occurrence, any direct egress, or any unrecorded broker decision → hold".
  - **LV-08** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 9). Pass: "no copy of a destroyed wrapped key; pre-erasure copy cannot decrypt after ratchet; custody directory excluded from backups as recorded; zeroization observed". Hold: "any recoverable key copy or unexcluded custody path → hold, and content capture refuses on that platform (fails closed)".
  - **LV-10** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 11). Pass: "each ceiling ends with its own typed exit before the next model call; cancellation reaches stream, tools and sandbox; reservations conserved". Hold: "any overrun past a ceiling or untyped exit → hold".
  - **LV-11** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 12). Pass: "every check passes on the real built artifacts; every mutant is rejected". Hold: "any check that cannot run on the real artifacts → hold".
  The GATE-LIVE-1-only legs:
  - **LV-04** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 5). Pass: "exactly one eligible authorization and no duplicate effect per crash point; invalid answers refused; counts recorded". Hold: "an unsupported transition that does not refuse, or any duplicate → hold (Q22-5 A fallback: feature refused and returned to the operator)".
  - **LV-06** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 7). Pass: "STATE-PRES-1 holds on every compaction; handles resolve; compaction usage tagged; prefix stability within an epoch". Hold: "no compaction triggered (case too short) → not-scorable, re-sized; any lost state item → hold".
  - **LV-07** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 8). Pass: "manifest bound to the run; only pre-bound versions revealed; skill script sandboxed; allowed-tools treated as requests". Hold: "unbound guidance revealed or script unsandboxed → hold".
  - **LV-09** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 10). Pass: "each adopted part works without kernel or composition imports; typed usage and cost with provenance; budget guard stops at its ceiling". Hold: "any composition import or untyped refusal → hold".
  - **LV-12** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 13). Pass: "each denial scores against a working control and an allowed counterpart under the exact policy; typed refusals for unavailable dimensions; start-up overhead N >= 5". Hold: "any not-scorable core cell → Linux stays a declared unverified tier (no Linux C0 claim; REQ-ARCH-1005)".
  - **LV-13** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 14). Pass: "every runnable snippet passes; every example's evidence binding resolves". Hold: "any snippet that does not run on the packed artifacts → hold".
  - **LV-14** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 15). Pass: "typed refusal recorded with the platform facts; no unsandboxed execution". Hold: "no Windows host or runner → Windows stays a declared lower tier with refusal unverified".
- **Pre-registered conditions (not answers):**
  - **The exit ticket.** T121 owns the exit report (REQ-SCOPE-300), runs the G1 halves of the GATE-LIVE-0 legs on the final build, and reads LV-12 and LV-14 evidence if present. It does not depend on T120, because those legs never block exit (REQ-ARCH-1502 (2)).
  - **The record.** The per-requirement statuses are T17's record (F-7), with `platformsClaimed`.
  - **Waivers.** A waiver exists only as a [REQ-SCOPE-316](../2_canonical_spec.md#req-req-scope-316) ruling recorded in DECISIONS that names the leg, the rows and the reason.
  - **Re-runs.** The RERUN line is assigned to GATE-LIVE-0, so any re-run of a GATE-LIVE-1 cell returns to the operator (HUMAN-H7).

## DEFERRALS rule
This gate does not pass while any `OPEN` row in `DEFERRALS.md` scoped to this phase remains
(DEFERRALS rule 4).

## Disposition
Recorded only from the operator's own words, never ticked or signed by an agent: the readout
(READOUT shape) appends a Signature block with the decision verbatim and flips its `Status:` line to
PASSED | SKIPPED-BY-OPERATOR | NOT-PASSABLE (+ what would pass it); the same words, verbatim, go in
`docs/build/LEDGER.md` GATE DECISIONS (`kind: decision`).

> Amended 2026-11-21: spec Amendment 2 changes no line quoted above. Every quote holds verbatim, at the same line numbers, in `docs/2_canonical_spec.md` at SHA256 `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`. No threshold moves. Its three new C0 rows, REQ-KRN-134 to -136, are re-checked here on their mapped legs, as every C0 row is (§3.3 line 904). The G1 halves' run counts are unchanged.
