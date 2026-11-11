# O5 — ratification packet

Recorded: 2026-11-11T10:04:32Z. Readiness is **READY** after O4 and O4r1 (docs/planning/reviews/2026-11-11_O4_acceptance.md and 2026-11-11_O4r1_acceptance.md). The spec under ratification is `docs/2_canonical_spec.md`, SHA256 `0bc8bee0e99b66b96c7e74c163a41f8ec77222a7cb03102b2239118aed071f7b`. Answers are recorded per Q-16 (selected option text or paraphrase). Any answer that opens new work starts a new round before canonical status.

The decisions below are needed before the canonical spec can be ratified (Q-23). For each one: the question, its options, the fixed rulings each option was checked against (FND-O4-013), and the coordinator's recommendation. Nothing is pre-answered.

## A. Round-1 shape

1. **O1-Q1 — the REQ-SCOPE-300 qualification of Q-19's live-verified core.**
   - **The situation.** 62 of the 953 C0 rows cannot be observed by any run: spec statements, code properties, unexercised refusal paths and release-gate items. A further 244 close by host or CI checks.
   - **Options.**
     - (A) Confirm the reading. *Checked against Q-19 and Q-56:* consistent.
     - (B) Move the 62 out of C0. *Checked against Q-56:* round-1 counts change, so X4r1's option scripts need a re-run.
     - (C) Require a composed live observation for every C0 row. *Checked against Q-19:* not achievable as worded, and it reopens O4 item 3.
   - **Recommendation:** (A).
2. **O1-Q4 — round 1's size against Q-56's 920.**
   - **Options.**
     - (A) Confirm 953.
     - (B) Move the 19 re-placed rows on, leaving 934.
     - (C) Also move the five Linux-helper rows, leaving 929. Not recommended.
   - *Checked against Q-56 (one spine-first round) and REQ-ARCH-1502:* (B) agrees with the release-gate placement.
   - **Recommendation:** (A).
3. **O2-Q4 — the round-1 size trigger.**
   - **The situation.** X4's method gives 87 · 78 · 60 (spec-process rows counted) or 86 · 77 · 59 (excluded). The conservative band exceeds "about 85" either way.
   - **Options.**
     - (A) Treat the trigger as fired now, and plan two rounds, with 1a as the GATE-LIVE-0 closure.
     - (B) Keep one spine-first round, and let decompose-spec's own ticket count decide.
   - *Checked against Q-56:* the trigger fires on decompose-spec's count, so (B) is Q-56 as written. (A) pre-empts that count.
   - **Recommendation:** (B). The middle band (77–78) is under 85, and the trigger is defined on the real count.
4. **O2-Q7b — a Linux development loop for the helper.**
   - **Options.**
     - (A) No: keep Q-58's three runner jobs.
     - (B) Yes: a HUMAN-row Linux development environment.
   - *Checked against Q-58 and the Docker hold:* (A) is consistent. (B) needs a host the operator names.
   - **Recommendation:** (A). The five rows are conditional on a Linux claim and never block round-1 exit.

## B. C1 and scope

5. **O2-Q7a — the C1 Harbor execution backend.**
   - **Options.**
     - (A) E2B templates built from the imported images, inside the one C1 remote backend, under the existing account.
     - (B) Docker repair, or a post-approval container class.
     - (C) Neither yet: the pilot moves to C2.
   - *Checked against Q22-8 A, Q22-9 A, the Docker hold and Q-50 (pilots only at C1):* (A) is consistent. (B) is the explicit authority the Docker hold needs. (C) is consistent but delays the Harbor pilot.
   - **Recommendation:** (A).
6. **Q-1 to Q-15 — final confirmation (§16.2), with the T1–T10 marks (§16.1).**
   - **The situation.** All fifteen are marked ready. Q-3 is ready with T9 weakened, and Q-15 with the trademark review (OBS-L4-002) still open.
   - **Options:** confirm all, or confirm with named exceptions.
   - **Recommendation:** confirm all.
7. **FND-O4-008 — the §1.5 non-goals.**
   - **The situation.** Seven landscape non-goals are discharged as de-scopes: OL-050, OL-104 and OL-106 to OL-110. Only SaaS (Q-5) and the visual builder (Q-13) were ruled by you.
   - **Options:** confirm them as de-scopes with REQ-POS-1403's re-check triggers, or reopen named ones.
   - **Recommendation:** confirm.
8. **FND-O4-011 / OBS-004 — the prior-program pins behind eight A4-derived rows** (REQ-SCOPE-300, -301, -302, -311, -315, -316, -317 and -321).
   - **Options.**
     - (A) Confirm the pins' public status.
     - (B) Accept the existing ruling plus first-principles backing.
   - **Recommendation:** (B). It needs no new reads.

## C. Coordinator actions needing your yes or no

9. **OBS-007 — local inputs unchanged since A1.**
   - **Situation.** O4 verified that no load-bearing spec claim rests on `local-only-docs/` (item 9), so a change to those inputs cannot change any spec claim. The term list still reads 50 terms in the sweeps.
   - **Options.**
     - (A) Close as moot, for that reason.
     - (B) Allow the coordinator one local hash comparison, recording only "unchanged: yes/no". No digest is committed.
     - (C) Carry the obligation to O6.
   - **Recommendation:** (A).

10. **FND-O4-012 / REQ-SCOPE-207 — the dated landscape delta immediately before ratification.**
    - **Options.**
      - (A) Re-run `delta-check.mjs --standards`, using `gh api` GET and `npm view` only. Disposition only new renames, archivals, licence changes and releases since O1's run of 2026-11-10; record commit-count growth as no impact.
      - (B) Rest on O1's delta of 2026-11-10.
    - **Recommendation:** (A).
11. **Landscape addendum (FND-A2-002) and two brief details (FND-O4-015).**
    - **Situation.** The frozen landscape's §8 source lines still name the archived `pydantic-ai-harness` and Strands TS repositories. P5 and P10 audited their new homes, and Q-37 already corrected LlamaIndex. The brief also records two pre-planning details: the first pass's review in Zed, and the more capable second-pass model.
    - **Options.**
      - (A) Add one dated addendum noting the new homes, as with Q-36, Q-37 and Q-62, and confirm the two brief details as historical.
      - (B) Leave the landscape as is.
    - **Recommendation:** (A).
12. **Carried obligations and the purge decision.**
    - **The items.**
      - OBS-L4-002: trademark and common-law review of the name;
      - OBS-L4-003: maintainer and security staffing;
      - OBS-L6-003: deployment legal scope;
      - the publication-time purge decision (Q-60, Q-62, FND-O4-014; B.4 lists the locations).
    - **Options.**
      - (A) Carry all four as open. They block only the first public release, not the build, and O6 states them as release-gate HUMAN rows.
      - (B) Answer any of them now.
    - **Recommendation:** (A). The repository is private and nothing is published.

## D. Ratification

13. **Q-23 — ratify `docs/2_canonical_spec.md` as canonical**, with the answers above recorded.
    - **Options.**
      - (A) Ratify.
      - (B) Ratify after named changes, which opens a new round.
      - (C) Not yet.
    - **Recommendation:** (A), if the earlier answers open no new work.
