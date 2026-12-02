# T117 — LV-07 AGENTS.md, skill, MCP

- **Sequence:** 125 of 148 · **Phase:** 1b · legs · **Kind:** skeleton
- **base_branch:** current checkout
- **Depends on:** HUMAN-H1, T81, T100, HUMAN-H2, GATE-G1, HUMAN-H4
- **Gate status:** none
- **Live stage:** operator-gated: GATE-LIVE-1 share, LV-07 14 runs (USD 0.65 / 4.20); no re-run allowance
- **Size budget:** 900 changed lines excl. generated/fixtures (the plan's value; the extend round re-checks it)

> Skeleton only — the body is written after **GATE-G1**. Do not implement this file until
> then; it carries no run line. The round-1b `decompose-spec mode=extend` run writes the body
> after the operator dispositions GATE-G1's readout (pre-authorized under OQ-18).

## Scope (one line)
AGENTS.md manifest, one admitted skill with a sandboxed script, one pinned stdio MCP server, mid-run edit, admission revocation, post-admission tamper, capability-changing update

## Spec §§
- [§3.3](../2_canonical_spec.md#s3-3) — The spine and the two live gates (SR-02)
- [§3.4](../2_canonical_spec.md#s3-4) — Live legs (X4 §5.1 as corrected by X4r1 §4)
- [§3.4.1](../2_canonical_spec.md#s3-4-1) — O3 amendments to the adopted leg tables
- [§3.8](../2_canonical_spec.md#s3-8) — Round-1 budget (Q-57; outside the Q-17 research cap)
- [§3.4.2](../2_canonical_spec.md#s3-4-2) — OQ-02 amendments to the leg tables (added by Amendment 1; it adopts [`leg-amendments-r1.csv`](../2_canonical_spec_artifacts/leg-amendments-r1.csv) by reference beside §3.4.1)
- Leg table: LV-07, [`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 8, adopted by reference (§0.1 item 4)

## REQ coverage
None: `req-index.csv` indexes no requirement id to T117. As a leg ticket it produces the live evidence for the rows its leg observes, each owned by its part ticket (hand-off [§5.5](../decomposition-prompt.md#row-mapping)).

> Amended 2026-12-02: by the coordinator's ruling 1 for T94k of 2026-11-30 (`2026-11-30-T94k-ruling-1.txt`, a gitignored work file, SHA256 `76ce14ab23e3cd558b5e38c2d92abf78fa3ebce31eb6445a497cb38d12beaa8e`), point 5, ruling 4 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-4.txt`, SHA256 `be3ff033a0859cc3557a7ee6190d17206c4fe90f7347a8f836a5b89162d1d60a`), point 4, and ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 1: T94k.1 (`095k_T94k.1__trust-and-mcp.md`, the run-time insert at chain row 95k of `00_MANIFEST.md`, after T94k) runs each stdio MCP server in its own admitted placement, and mints the placement's credentials at the server's start. An `mcp-stdio` placement compiles no egress at C0, so no grant binds over it and its stub dials nothing. A credentialed request from this ticket's pinned stdio MCP server needs an `authority` change that compiles that placement's egress, then a `secret.use` grant the host's policy holds (T94l's egress form; REQ-SEC-447, spec:2176). Whether a host-policy grant may ever bind over a third-party server's placement is the operator's question, when that `authority` change is proposed; the narrow form on record is one placement per grant: the model's, else the `exec` placement's, else the first configured MCP placement that declares it. That request is this ticket's LV-07 leg to carry. Nothing else here changes.

> Amended 2026-12-02: this ticket's LV-07 leg runs one admitted skill with a sandboxed script on the composed run. Skills on the composed run are T94k.2's, the run-time insert at chain row 95k of `00_MANIFEST.md` after T94k.1 (`095k_T94k.2__skills-and-static-prefix.md`; see that manifest's `## Plan extensions` line of 2026-12-02T12:10:45Z), but a skill script's execution is not: no form inside `sdk` shows the admitted tree read-only to a script's command with exactly its admitted bytes. So a script's run, with the `instructions` export that builds its requirement, goes to a later insert that also takes an `authority` change, a read-only placement root its candidate, which the coordinator routes with T94n's split, before this ticket, by the coordinator's rulings 1 and 2 for T94k.2 of 2026-12-02 (`2026-12-02-T94k.2-ruling-1.txt`, a gitignored work file, SHA256 `d5ff7bdb07c7ee73c144e791adcf5b3f47b117a3bd8b1b40bf1177181e8bb519`, point 3; `2026-12-02-T94k.2-ruling-2.txt`, SHA256 `97b19fd1d199c68b401f7747320140f407c616bf43d8bf6b526e88036c013802`, points 1, 2 and 4). Until it lands, `skill.script` is on no surface, so this leg's sandboxed script cannot run: the leg waits on that insert and its `authority` change, which goes to the operator if it widens what a run's commands may read. A skill's instructions, body and resources run on T94k.2. Nothing else here changes.

> Amended 2026-12-02: where the first note of 2026-12-02 above names T94l's egress form for a credentialed request from this ticket's pinned stdio MCP server, read T94l.1's, the run-time insert at chain row 95l after T94l (`095l_T94l.1__flow-facts-and-secret-use.md`; see that manifest's `## Plan extensions` line of 2026-12-02T17:02:36Z), by the coordinator's ruling 2 for T94l of 2026-12-02 (`2026-12-02-T94l-ruling-2.txt`, a gitignored work file, SHA256 `b9c1e919cb19d3d217b3d0d487b2c80331888de4a574a4a61dd8a6abd7d0caf8`), point 5: the decided effect carries the binding's `secret.use` requirement, and the credential is injected only past `checkSecretUse`. The `authority` change that compiles that placement's egress, and the operator's question on a host-policy grant over it, are unchanged. Nothing else here changes.
