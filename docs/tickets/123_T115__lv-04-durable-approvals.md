# T115 — LV-04 durable approvals

- **Sequence:** 123 of 148 · **Phase:** 1b · legs · **Kind:** skeleton
- **base_branch:** current checkout
- **Depends on:** HUMAN-H1, T100, HUMAN-H2, GATE-G1, T110, HUMAN-H4
- **Gate status:** none
- **Live stage:** operator-gated: GATE-LIVE-1 share, LV-04 166 run-equivalents reserved (160 + CELL-04b and CELL-04e), 118 used; of the 48 freed, 6 moved to GATE-LIVE-0 under the OQ-01 answer and 42 stay spare (leg-amendments-r1.csv line 123); no re-run allowance
- **Size budget:** 1100 changed lines excl. generated/fixtures (the plan's value; the extend round re-checks it)

> Skeleton only — the body is written after **GATE-G1**. Do not implement this file until
> then; it carries no run line. The round-1b `decompose-spec mode=extend` run writes the body
> after the operator dispositions GATE-G1's readout (pre-authorized under OQ-18).

## Scope (one line)
crashes at answer commit, issuance, consumption and dispatch on SQLite, answer races, OBS-S3-003 approval-rate cells (12 cases x K3 x 2), INJ-04f typed refusal in both branches

## Spec §§
- [§3.3](../2_canonical_spec.md#s3-3) — The spine and the two live gates (SR-02)
- [§3.4](../2_canonical_spec.md#s3-4) — Live legs (X4 §5.1 as corrected by X4r1 §4)
- [§3.4.1](../2_canonical_spec.md#s3-4-1) — O3 amendments to the adopted leg tables
- [§3.8](../2_canonical_spec.md#s3-8) — Round-1 budget (Q-57; outside the Q-17 research cap)
- [§3.4.2](../2_canonical_spec.md#s3-4-2) — OQ-02 amendments to the leg tables (added by Amendment 1; it adopts [`leg-amendments-r1.csv`](../2_canonical_spec_artifacts/leg-amendments-r1.csv) by reference beside §3.4.1). As the 2026-11-12 erratum amends it, round-1 exit decides ten rows plus REQ-SEC-435's LV-04 MAC cell (OQ-10). On this leg that is REQ-SEC-714, REQ-POS-412 and REQ-SEC-218 among the ten, and REQ-SEC-435's MAC cell (T50 builds the row with no C0 consumer): each recorded unscorable on LV-04, never passed
- Leg table: LV-04, [`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 5, adopted by reference (§0.1 item 4)

## REQ coverage
None: `req-index.csv` indexes no requirement id to T115. As a leg ticket it produces the live evidence for the rows its leg observes, each owned by its part ticket (hand-off [§5.5](../decomposition-prompt.md#row-mapping)).

> Amended 2026-12-02: by the coordinator, from T94j.1's close (PR #132; ADR-318 decision 4; D-T94j-2's reading 16). At C0, stage B mints a grant only out of a matched `ask` grant (`packages/authority/src/continuation.ts:736–746`), and a `net.connect` grant names its origin effect (`packages/authority/src/scopes.ts:688–694`), so no host policy can hold one ahead of a run. An egress ask from the unmatched default is therefore refused `mint_without_ask`: it fails closed, and a human's approval mints nothing. So LV-04's egress approval legs cannot pass until an `authority` change settles whether stage B may mint from such an ask, and with what scope. The coordinator routes that change to an insert before this ticket, reviewed as a security change, and puts it to the operator if it widens what an approval grants.

> Amended 2026-12-07: where the note of 2026-12-02 above says LV-04's egress approval legs cannot pass until an `authority` change settles whether stage B may mint from an egress ask from the unmatched default, and with what scope, read T94n.4a, the run-time insert at chain row 95n of `00_MANIFEST.md` after T94n.4 (`095n_T94n.4a__egress-approval-mint.md`), by the operator's answers to items 30 and 36 (`2026-11-20-operator-decisions.txt`, a gitignored work file, SHA256 `5d44199c215bf30650b34b3b2e0c6f8639338f9c714596ba3538859905537797`, addenda 21 and 24) and the coordinator's ruling 1 for T94n.4 (`2026-12-04-T94n.4-ruling-1.txt`, SHA256 `1290bcfd95fd7bc333079cf1ab7277f333c662e1aab3712c74cb00743d4c66c1`), point 1. From its landing, a `run` answer to such an ask mints one `net.connect` grant of exactly the approved connection, scoped to the run and ending with it, recorded as `authority.grant.issued` revision 2 with `basis: default-ask`; the run's later commands reach that host, port and protocol with no re-ask, and every other unmatched ask, and a `standing` answer, stays refused `mint_without_ask`. The mint covers only an ask the broker recorded as a tunnel on the run's `exec` placement, its record committed when stage B runs: a route-mode ask, or one from an MCP server's placement, stays refused `mint_without_ask` (the coordinator's ruling 3 for T94n.4a, `2026-12-07-T94n.4a-ruling-3.txt`, SHA256 `070189f7940ac0811dbea4cd1f198a6e72ad746f063098f0556ea266478868d0`), so each egress leg asks through a tunnel and answers after the broker's record of its ask is committed (T94n.4a's REC.2 row, readings 8 to 10). On a resume, an approval issued on the resumed run carries over, a grant issued before the stop is not reloaded, and a matched ask is asked again (T94n.4a's REC.2 row). The v4 `lookup`, `continue` and `consume` answer `unsupported-revision` for its issuance, so the mediator's history shows its answer with no `issued` item (T94n.4a's REC.2 row, reading 5). LV-04's egress approval legs read that path live. Nothing else here changes.
