# P12r1 — proposed spec corrections (for O3's fold phase before its acceptance, or a dated pre-O4 revision)

**Base text (Phase 3, rebased).** O3's frozen spec, the uncommitted working-tree `docs/2_canonical_spec.md` with SHA256 `db637c219579b9fbb6088a7934d49e2bdef4e5778fdda507aad671adbc6225c6` (9,324 lines), read at 2026-11-10T22:16:42Z.
- **Snapshot.** A byte-identical snapshot is in WIP at `docs/planning/work/P12r1/tmp/spec-o3frozen-db637c21.md`.
- **Line numbers.** Every line number below is a line of that file. Each quoted "current" text was verified present at that line (§ at the end).
- **Earlier bases.** Phase 1 used blob `3eb53097d2a5` at `5cd0d37`; Phase 2 used working-tree snapshot `1196bf20…`. Both are superseded here.
- **Evidence and ownership.** Each item rests on a finding in `docs/research/P12r1_positioning_reads.md`. Nothing here edits the spec: O3 owns it.

**Rules applied.**
- **Q-59.** REQ-POS-1402 is re-checked by these reads, not reworded as unmet. Its re-check was executed within Q-59's eight reads, and the P12 §5 overlap matrix was not re-derived.
- **Unchanged.** Requirement texts and the Disposition-column vocabulary are unchanged.
- **Table cells.** Every replacement for a pipe-table cell is a single line, with no bullets or line breaks.

---

## SC-1 — §1.3 table, row "L1 one data model", column "O1 pre-drafting check" (L351; anchor `#s1-3`)

**Current:**
> No closed leg found. Qwen Code's managed-agent journal with its Hosted Harness is the nearest movement. Mastra 1.82.0 adds trace-query filters and experiment ids, not a shared run identity (standards-delta.csv rows OD-001 and OD-110)

**Proposed (one cell):**
> No closed leg at release-note depth (O1 delta, 2026-11-10: Mastra 1.82.0 adds trace-query filters and experiment ids, not a shared run identity; standards-delta.csv rows OD-001 and OD-110) or in code at current pins (P12r1, 2026-11-10). Mastra 1.82.0 leaves the scorer, experiment-result and workflow-snapshot schemas unchanged; its only schema additions are non-identity columns (`modelList` on agent versions; `expiresAt` and `metadata` on background tasks) and nullable native span fields (P12r1 F4). Cloudflare Agents adds no eval surface (F7). Qwen Code's managed-agent journal and Hosted Harness belong to Qwen's own server under its Java control plane, and its Claude Code and Codex adapters are byte-identical to the P4r1 pin (F6).

## SC-2a — §1.3 table, row "L2 safety by default", column "Closest incumbent coverage" (L352): qualifier swap only

**Current fragment:**
> Zed's terminal tool (unreleased at its probe pin, Q-45 b)

**Proposed fragment:**
> Zed's terminal tool (present and on for all users in release v1.27.0; Q-45 b; P12r1 F16)

Apply this as a swap of the fragment only. It keeps O3's Docker Sandboxes text. Releases v1.25 and v1.26 were not checked.

## SC-2b — §1.3 table, row "L2 safety by default", column "O1 pre-drafting check" (L352)

**Current:**
> Mastra's local-sandbox changes are roots and timeouts, not default-on enforcement

**Proposed (one cell):**
> No closed leg: Mastra's `MastraFactory` now installs a `LocalFactorySandbox` under `mastra dev` when Platform credentials are set, which runs sessions on the host with `LocalSandbox` isolation `none` (P12r1 F4), and Omnigent v0.21.0's default OS sandbox still shares the host network (P12r1 F5).

## SC-3a — §1.3 table, row "L4 governed hosting", column "Closest incumbent coverage" (L354)

**Current:**
> Largely ships: Omnigent. Partial with permission relay: Qwen Code. Partial without governance: Mastra, OpenHands, DSH, goose, Letta Code, Cloudflare, AI SDK, MAF, Agno, Helix

**Proposed (one cell):**
> Largely ships: Omnigent. Partial with permission relay: Qwen Code. Partial without governance: Mastra, OpenHands, DSH, goose, Letta Code, Cloudflare, AI SDK, MAF, Agno, Helix, Multica, orca. Watch item: onecli (hosted agents in container sandboxes behind a policy gateway; P12r1 F14)

## SC-3b — §1.3 table, row "L4 governed hosting", column "O1 pre-drafting check" (L354)

**Current:**
> No closed leg. Code at the new pins was not read, so OBS-P12-003 stays open with O2's positioning lens

**Proposed (one cell):**
> No closed leg in code at current pins (P12r1, 2026-11-10; OBS-P12-003 satisfied): Omnigent v0.21.0 keeps turn state in runner memory and fails an interrupted turn instead of resuming it (F5); Qwen Code's hosted-program adapters are unchanged since P4r1 (F6); the AI SDK's `HarnessAgent` defaults hosted harnesses to `allow-all` (F8); Mastra's ACP host still answers with the first offered option (F9); Multica runs hosted CLIs in bypass modes by default (F14).

## SC-13 — §1.3 table, header row, fourth column (L349)

**Current fragment:**
> O1 pre-drafting check (2026-11-10, release-note depth)

**Proposed fragment:**
> Pre-drafting checks (2026-11-10: O1 at release-note depth; P12r1 in code at current pins)

## SC-11 — §1.3, "Unscreened competitor" paragraph (L367)

**Current:**
> **Unscreened competitor (O3; FND-O2-118).** Multica is a hosting competitor that has not been screened (FND-P12-016); P12r1's screen covers it (OBS-P12-002).

**Proposed:**
> **Screened competitors (P12r1, 2026-11-10; FND-O2-118).** Multica and orca host third-party coding CLIs without governance. Multica runs them unattended, with Claude Code in `bypassPermissions` and Codex in `danger-full-access` by default and no sandbox guarantee, and its licence adds hosted-service conditions to Apache-2.0. onecli runs hosted agents in container sandboxes behind a policy gateway, which makes it a watch item for L2 and L4, not a closed leg (P12r1 F14; OBS-P12-002 satisfied).

## SC-4 — Appendix H, "O1 currency check (2026-11-10)", closing sentence (L9236; anchor `#appx-h`)

**Current:**
> Code at the new pins was not read; that check is routed to O2's positioning lens (OBS-P12-003, OBS-P1-002, OBS-P5-003, OBS-P10-005).

**Proposed:**
> P12r1 read code at current pins on 2026-11-10 (Q-59): OBS-P12-003, OBS-P1-002, OBS-P1r1-001, OBS-P5-003, OBS-P8-003 and OBS-P10-005 are satisfied, and none changes a verdict in H.1 or H.2. Zed v1.27.0 and HEAD have no ACP agent server for the native agent, and external ACP agents launch with no confinement applied by Zed (P12r1 F10, F11).

## SC-5 — Appendix H, "Notes on H.1" paragraph (L9258): one sentence appended (the H.1 table stays a verbatim copy of P12 §7.1)

**Proposed appended sentence:**
> The Zed row was re-read by P12r1 at v1.27.0 and at HEAD `3def8bad0b62` (2026-11-10), and its verdict stands (P12r1 F10, F11). The agent terminal sandbox that P8 F44 read at an unreleased probe commit is present and on for all users in release v1.27.0 (P12r1 F16).

## SC-6 — Appendix G.2, rows for the eight obligations (L8993 and L9000–L9006; anchor `#appx-g`)

Each row's "Owner after O1" cell currently names "O2 (positioning lens …)". Proposed replacement (one cell each):

| Row (line) | Proposed "Owner after O1" cell |
|---|---|
| OBS-K7-001 (L8993) | P12r1: satisfied 2026-11-10 (P12r1 F15; Langflow read at v1.13.1) |
| OBS-P1-002 (L9000) | P12r1: satisfied 2026-11-10; one disposition per audited P1 finding (P12r1 F9; `P12r1_artifacts/p1-finding-dispositions.csv`) |
| OBS-P10-005 (L9001) | P12r1: satisfied 2026-11-10; one disposition per P10 §6/§7.1 row (P12r1 F12; `P12r1_artifacts/p10-row-dispositions.csv`) |
| OBS-P12-002 (L9002) | P12r1: satisfied 2026-11-10; eleven screen-depth reads (P12r1 F14; `P12r1_artifacts/p12-002-screens.csv`) |
| OBS-P12-003 (L9003) | P12r1: satisfied 2026-11-10; code at current pins, no closed leg (P12r1 F4–F8); REQ-POS-1402's re-check executed within Q-59's eight reads, the P12 §5 overlap matrix not re-derived |
| OBS-P1r1-001 (L9004) | P12r1: satisfied 2026-11-10; line-level re-read at `@mastra/core@1.82.0` (P12r1 F1–F3) |
| OBS-P5-003 (L9005) | P12r1: satisfied 2026-11-10; one disposition per P5 finding (P12r1 F13; `P12r1_artifacts/p5-finding-dispositions.csv`) |
| OBS-P8-003 (L9006) | P12r1: satisfied 2026-11-10; tag- and HEAD-level search and confinement re-read (P12r1 F10, F11) |

**OBS-P5-003 row (L9005), "O1 action" cell.** Keep O1's record and append a note.

**Current fragment:**
> deepagentsjs @langchain/quickjs@0.6.6

**Proposed fragment:**
> deepagentsjs @langchain/quickjs@0.6.6 (note, P12r1: that tag belongs to a different package in the deepagentsjs monorepo; the deepagentsjs package releases current at P12r1's read are deepagents@1.16.4 and deepagents-acp@0.1.41, both published after the O1 run)

## SC-7 — §15.1, "Positioning." paragraph, last sentence (L4835)

**Current:**
> The screens of the "screen later" leads remain open (OBS-P12-002).

**Proposed:**
> P12r1 screened the "screen later" leads and onecli (OBS-P12-002 satisfied), and none closes a leg. Multica and orca host third-party CLIs without governance. onecli is a governed-hosting watch item (P12r1 F14).

## SC-8 — §15.2 risk register, row R-02, last column (L4844)

**Current:**
> O1 delta (2026-11-10, release-note depth): no closed leg among the five closest incumbents; code at new pins not read (OBS-P12-003 open)

**Proposed (one cell):**
> O1 delta (2026-11-10, release-note depth) and P12r1 code reads at current pins (2026-11-10): no closed leg among the five closest incumbents (OBS-P12-003 satisfied); watch items Omnigent (persisted turn state plus default isolation would contest L4 with L1 and L2; P12r1 F5) and onecli (P12r1 F14); re-check at each build round's release-fact reads (proposed OBS-P12r1-002; Zed, OBS-P12r1-003).

## SC-9 — Appendix G.1, row FND-X5-008 (L8966)

**Current (resolution cell):**
> no closed leg at release-note depth for the five closest incumbents at the O1 delta; code at new pins not read (OBS-P12-003 open)

**Proposed (one cell):**
> no closed leg at release-note depth for the five closest incumbents at the O1 delta, nor in code at current pins (P12r1 F4–F8; OBS-P12-003 satisfied)

## SC-10 — withdrawn

The REQ-POS-1402 row (L414) keeps its Disposition cell `adopted`. Its re-check is recorded in SC-3b, SC-6 (OBS-P12-003 row) and SC-12 (L347).

## SC-12 — O3's deferral rows and sentences that name P12r1 (they go stale once the corrections are folded)

| Locator (line) | Covered by P12r1? | Proposed text |
|---|---|---|
| §1.3 paragraph, sentence "Its results are folded into this section before O4, and REQ-POS-1402 is re-checked by those reads, not reworded (O3; FND-O2-113 deferred to P12r1)." (L347) | yes | Replace with: "P12r1 satisfied all eight on 2026-11-10, and its results are folded into this section; REQ-POS-1402's re-check was executed within those eight reads, not reworded, and the P12 §5 overlap matrix was not re-derived (O3; FND-O2-113)." |
| Appendix H, sentence "Their currency re-check at newer pins is P12r1's (Q-59), whose results are folded before O4." (L9268) | yes | Replace with: "P12r1 re-checked their currency in code at newer pins on 2026-11-10 (Q-59): no verdict changes (P12r1 F4–F8)." |
| FND-O2-113 defer row (L7896), reason cell | yes, within Q-59's scope | Append: "; P12r1 executed the eight reads on 2026-11-10 (all satisfied); the P12 §5 overlap matrix was not re-derived" |
| The eight obligation defer rows OBS-K7-001 … OBS-P8-003 (L8168–L8175), reason cells | yes | Append to each: "; satisfied by P12r1 on 2026-11-10 (P12r1 §2)" |
| FND-X5-008 (L8158 and L9211), reason cells | yes | Append: "; no closed leg in code at current pins either (P12r1 F4–F8)" |
| FND-X5-011 (L8161 and L9214), reason cells | yes, for the screen-later leads and onecli | Append: "; the eleven leads screened (P12r1 F14)" |
| OBS-K7-001 (L9219), reason cell | yes | Append: "; satisfied by P12r1 (F15)" |
| FND-P12-012 (L8017), reason cell | partly: the five closest incumbents and the screen-later rows were re-checked, and the full P12 §5 matrix (31 rows) was not | Append: "; P12r1 re-checked the five closest incumbents and the screen-later rows; the rest of the P12 §5 matrix is not re-derived" |
| FND-P12-013 (L8018), reason cell | partly: no TypeScript incumbent read closes the conjunction (F4–F8), and the LB-08 wording was not re-checked | Append: "; no TS incumbent read closes the conjunction (P12r1 F4–F8); the wording stays with the pre-O4 revision" |
| FND-A4-002 (L7927; L9218), FND-P12-009 (L8015), FND-X5-001 (L8153; L9208), FND-X5-016 (L8164; L9217), reason cells | no: outside P12r1's dispatch, which named eight obligations and the listed claims | Append: "; not in P12r1's dispatch (Q-59 named eight obligations); stays with the pre-O4 dated revision or the coordinator" |

---

## Confirmed without change (no correction proposed)

- **Hosting:** REQ-POS-117 and REQ-POS-120 (P12r1 F4, F8, F9).
- **Run ledger:** REQ-POS-900 to REQ-POS-903 (P12r1 F1–F3).
- **The conjunction:** REQ-POS-1400, with the §1.3 cells corrected as above (P12r1 F4–F8, F14).
- **REQ-POS-1402:** re-check executed within Q-59's eight reads; the P12 §5 overlap matrix was not re-derived. No text change.
- **Zed host verdict:** the H.1 Zed row and P8 F48 (P12r1 F10, F11).
- **Framework stances:** the H.2 stances from P10 §6 and §7.1 (P12r1 F12), and REQ-POS-500 to REQ-POS-522 at stance level (P12r1 F13).
- **Builder wording:** REQ-POS-1206 and REQ-POS-1214 (P12r1 F15).

## Locator verification

Every quoted "current" text and fragment above (SC-1, SC-2a, SC-2b, SC-3a, SC-3b, SC-13, SC-11, SC-4, SC-6 fragment, SC-7, SC-8, SC-9, and the two SC-12 sentences) was checked as a substring of the db637c21 snapshot at the stated line, by `docs/planning/work/P12r1/tools/scverify.py`.
