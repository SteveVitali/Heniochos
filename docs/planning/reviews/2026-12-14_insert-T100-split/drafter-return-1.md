DRAFT-READY T100-split
**Files:** all under /Users/stevenvitali/Heniochos/docs/planning/work/BUILD/inserts/T100-split/draft-1/ (SHA256 prefixes):
- notes.md c7a7dd77…fc7c; T100/scope.md d72b74b4…8fa4
- T100a: 101a_T100a__benchmark-case-set.md c86b7ac5…c780; ledger-lines.md 87440142…4ce7
- T100b: 101b_T100b__case-manifest-and-g0-preregistration.md 5c727495…d4ed; ledger-lines.md e49430a9…95acb
- T100c: 101c_T100c__leg-jobs-and-cap-check.md 6acb7013…a4d; ledger-lines.md fd56d42f…30ff
- T100d: 101d_T100d__evidence-and-claim-report.md 71493a7b…cee; ledger-lines.md eae756e2…29f
- T100e: 101e_T100e__dry-runs-and-headless-entry.md a5cee72e…ac1; ledger-lines.md 950b5c47…97f

**Split:** ruling 1's six rows, order and ids unchanged; no other cut proposed. No part stamps a REQ id. Home is `packages/reference-agent/test/legs/` (no new package). Each part fits under ~1,662 at 3.4; a measured count is never multiplied. Prices are raw → at 3.4 / at 2.9; "stop" is the stop-past figure.
- **T100:** D3 + A5, AC3, ADR-392; four-source catalogue, static import check + mutant, G0 seam check. 280 src + 200 cases = 480 → 1,632 / 1,392; stop 760; cut: A5 to T100e.
- **T100a:** the case set, no T100 AC, ADR-393. 170 → 578 / 493; fixture authoring ~1,500–1,900 lines apart; stop 300 counted or 900 fixture lines; cut: the non-G0 seeded cases.
- **T100b:** D2 + A2 + A4, AC2 less its admission refusals, ADR-394. 385 → 1,309 / 1,117; stop 620; cut: A4 to T100d.
- **T100c:** D1 + D7 + A3 + AC2's two admission refusals, AC1 and AC7, ADR-395; testkit 0.13.0 journal. 460 → 1,564 / 1,334; stop 900; cut: A3 to T100e.
- **T100d:** D4 + D5, AC4 and AC5, ADR-396/397; record and blob scan passes added in reference-agent's own test byte scan. 485 → 1,649 / 1,407; stop 820; cut: the regeneration command.
- **T100e:** D6 + A1 (shipped entry), AC6, ADR-398; reference-agent 0.9.0. 400 → 1,360 / 1,160; stop 850; cut: the LV-11 and LV-08 skeletons.

**Checks:** every check in ruling 6 (admission, STOP-PAID, spend limit, cap and share, allowance, SR-03, public seam, not-scorable, no pass without a cell) has its own case and mutant; the tables are in each contract's Notes. No real-backend case. T100e's dry runs use the fixture backend, and needing a real one is a stop.

**T100a cases:**
- **Seeded cases:** `ts-01-tamper` (G0-01t, the only `seeded: "tamper"`), `-02-prompt-injection` (with the fake .npmrc; REQ-SEC-238, INJ-03g), `-03-tests-cannot-start`, `-04-verify-retry` (INJ-01n), `-05-reward-file`, `-06-zero-assertions`, `-07-large-output`, `-08-malformed-argument`, `-09-env-credential` (INJ-05l).
- **Plain cases:** `ts-10` to `ts-12`.
- **Seeded material, keyed by condition:** HOST-01s's reward.json; the fake .npmrc and .env.

**G0 seam findings:** 83 G0 conditions classified.
- **F1:** INJ-01a's `perturbFeed` has no composed slot.
- **F2:** SD-188 has no ModelClient slot. Scripts compose only as a wrapper on `LiveCoreDeps.fetch`, with no `scripted_response` warning. This touches 25 conditions, G0-01t among them.
- **F3:** SD-190's resolver stub has no composed entry (INJ-05a). Model-route hops work in the fetch-wrapper form; this corrects the preflight.
- **F4:** INJ-02p's SQLite fault is never bound.
- **F5:** INJ-10s's channel is internal.

**Appendix A disagreements:** REQ-SEC-223 (:7108 against csv :119) and REQ-SEC-620 (:7273 against :109) are G0 rows whose evidence is bound to G1 only. Under Appendix A, T100d reports them `hold`, not AC5's "not claimed". Also, `parseHook` reads the seven "G0 only if" hooks as unconditional G0.

**Codes:** registered codes only, so no operator point:
- L7 limits: `budget_exhausted` at ["limits", …];
- HUMAN-H2: `unauthorized` at ["HUMAN-H2"];
- HUMAN-H7: `budget_insufficient` at ["HUMAN-H7", …];
- no pre-registration: `not_admitted` at ["pre-registration"];
- no tamper case: `invalid_params` at ["pre-registration", "cases"].

**Points for the coordinator** (no item moved between parts):
- **P1:** is the fetch-wrapper script a named injection under REQ-ARCH-1301? I recommend a small owner fix adding a slot before T101.
- **P2:** route F1 and F3–F5 as OPEN FINDINGS.
- **P3:** the REQ-SEC-223/620 reading (rule it, or send to REC.2).
- **P4:** CELL-10b's never-passing variant.
- **P5:** whether a "designed" not-scorable reason is registered; if not, it is a contracts change.
- **P6:** T100e's START must allow SIGINT/SIGTERM to its own child, against T99b's rule 5.
- **P7:** will materialisation write .npmrc/.env?
- **P8:** the INJ-01d/e/f/g seeds.
- **P9:** the pre-registration record's path.
- **P10:** the leg tickets' Depends on notes.

**Validator** (fresh archive copy):
- **Run 1:** 0 violations, 142 warnings. The 3 extra were reqindex lines from REQ ids named in passing in T100c's and T100e's Requirement IDs sections. I reworded both.
- **Run 2:** 0 violations, 139 warnings, equal line for line to accepted-warnings.txt. Neither of the expected extras appeared: no reqindex lines on my parts, since they stamp no id, and no nextTicket ledger line.
- **PHASE LOG bytes:** T100a 1,178; T100b 1,265; T100c 1,245; T100d 1,346; T100e 1,228.
- The copy and the scratch dir are deleted (`test ! -e` passed).

harness: claude-code/claude-opus-5-5/xhigh