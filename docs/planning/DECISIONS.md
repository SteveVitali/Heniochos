# Operator decisions

This register records operator rulings separately from interpretation. The ledger's §Q indexes their status.

**Recording convention (per Q-16).** Answers given by selecting a presented option are recorded as the *selected option label and description as presented*; that text is agent-authored and the operator selected it. Free-text operator messages are *paraphrased*, not quoted. Times are UTC. `received ≈` is the clock read taken immediately after the answer arrived; `recorded_at` is the time of this file write.

- recorded_at: 2026-10-20T19:15:00Z (initial write with meta-plan v0.1)
- channel: the founding design session, via interactive question prompts and chat messages

---

## Q-1 to Q-15 — Scope defaults from the landscape survey (working hypotheses)

**Question as presented (second pass, received ≈ 2026-10-20T18:58Z).** "Our spec process treats hedged wording ('I think I agree') as not yet a decision. Should I record the §6 defaults for Q-1 to Q-15 as your ratified working decisions?" The question summarized all fifteen defaults.

**Earlier operator message (paraphrased).** The operator said they believed they agreed with the recommendations on the open questions, and asked to be consulted interactively, with recommendations, alternatives and context, on anything unclear.

**Selected option.** *"Yes, as hypotheses"*: "Record them as working hypotheses that the research may overturn, with a final confirmation at ratification. More flexible, but the research scope stays wider."

**Interpretation.**
- The defaults below are the program's working hypotheses, not ⚑ constraints.
- Units named in the ledger §Q test them.
- G1 (Q-21) and G2 (Q-22) re-present any that the evidence challenges.
- O5 (Q-23) asks for final confirmation of all fifteen.
- Overturning one needs evidence plus an operator ruling.

| ID | Working hypothesis |
|---|---|
| Q-1 | Primary persona: teams building agent products on an SDK; harness researchers/evaluators as the differentiating audience; a reference coding agent as dogfood |
| Q-2 | Framing: platform body + lab differentiator + hosted-participant class |
| Q-3 | TS-first; native helpers allowed by ADR; Python only at interop edges |
| Q-4 | Both SDK and product; the product uses only public SDK APIs |
| Q-5 | Local-first + self-host server in spec 1; cloud templates later; SaaS out of scope |
| Q-6 | Curated mature dependencies; licence allowlist; 7-day release-age floor |
| Q-7 | HarnessHarness is research input with selective concept port; no code port |
| Q-8 | Own durable-execution semantics on the ledger; engine adapters as extensions |
| Q-9 | Own ledger + local viewer; OTel GenAI export as a first-class sink |
| Q-10 | Host 1–2 foreign harnesses in v1 |
| Q-11 | Apache-2.0 |
| Q-12 | Reference agent covers coding + research in spec 1 |
| Q-13 | Visual builder later; agent definitions stay declarative |
| Q-14 | Single-user + team-local auth in spec 1 |
| Q-15 | Keep the name *Heniochos*; check npm/GitHub/trademark |

## Q-16 — Founding brief capture ⚑

**Question as presented.** The opening prompt names a proprietary project, but the meta-plan needs a committed brief to trace obligations against. How should it be captured?

**Selected option** (received ≈ 2026-10-20T18:58Z). *"Paraphrased brief only"*: "Commit a paraphrased requirements brief and keep no verbatim text in the repo. Simpler, but traceability to your exact words is weaker."

**Interpretation and consequences.**
- [docs/brief.md](../brief.md) is a faithful paraphrase, frozen.
- No verbatim operator text is committed anywhere, including this register (hence the recording convention above).
- Traceability runs to the paraphrase. Where exact wording matters, the coordinator asks the operator again rather than reconstructing it.

## Q-17 — Research spikes and spend ⚑

**Selected option** (received ≈ 2026-10-20T18:58Z). *"Spikes, $150 cap (Recommended)"*: "Throwaway spikes in a spikes/ dir excluded from the build. Total paid spend for the research program capped at about $150 and logged in a resource register. Anything above the cap, or any new account or paid plan, needs your approval first."

**Interpretation and consequences.**
- Meta-plan §6.4 allocates $90 to four units and keeps a $60 reserve.
- Paid legs also need the Q-24 credentials.
- The cap is total program spend, not monthly. Exceeding it, or opening any account or plan, is a new operator decision.

## Q-18 — Dispatch model ⚑

**Selected option** (received ≈ 2026-10-20T18:58Z). *"Parallel waves (Recommended)"*: "One coordinator dispatches all ready units in a wave to parallel fresh-context workers. Each worker writes only its own note and work files. Only the coordinator writes the ledger, registers and requirement-ID allocation. Independent citation spot-checks run before dependent waves start."

**Interpretation and consequences.**
- Meta-plan §9. Concurrency is capped at about 6–8 for review capacity.
- Unattended drivers are not used.

**Addendum 2026-10-20 — concurrency and fan-out after the host crash** (received ≈ 2026-10-20T21:25:53Z; recorded_at 2026-10-20T21:33:06Z).
- **Context.** The desktop host ran out of memory mid-wave-0 with 4 agent sessions live. The operator first agreed (paraphrased) that a 3–4 worker cap made sense, but asked whether workers should keep the ability to spawn subagents as they see fit, despite the risk.
- **Question as presented.** "Wave-1 concurrency and subagent fan-out. Evidence: the crash hit at 4 live sessions (~87% of a 4 GB renderer heap); 4 sessions ran fine today. Fan-out mainly protects worker context on multi-repo audits (P4: 4 repos, P8: 5, P10: 12+). Which setting?"
- **Selected option.** *"2 workers, free fan-out"*: "Best depth per unit with a smaller peak (about 7–9 sessions). The wave takes roughly twice as many rounds."
- **Interpretation.**
  - At most 2 unit workers are live at a time. Each may spawn read-only subagents as it sees fit.
  - The coordinator's independent spot-check runs in a freed worker slot, so at most 2 top-level subagents are live.
  - This supersedes "about 6–8" above, in meta-plan §9.2 and in RESUME.md.
- **Consequences.**
  - Wave 1 runs as rolling pairs.
  - A further crash triggers meta-plan §9.4 recovery. Workers append heartbeats to their WIP path to keep recovery cheap.

## Q-19 — Spec shape ⚑

**Selected option** (received ≈ 2026-10-20T18:58Z). *"Full vision, tiered (Recommended)"*: "One spec covering the whole vision with a hard Core plus extension tiers and a staged build ladder. Build round 1 is a small live-verified core (real model + real sandbox + real ledger + one eval). The readiness gate blocks canonical status without that live plan."

**Interpretation and consequences.** Meta-plan §5 (tier hypotheses), X4 (tier ladder and live-core plan), O4 checklist item 3.

## Q-20 — SDK shape ⚑

**Context presented.** The July 2026 eleven-system source study found that no production harness imports a general-purpose agent framework.

**Selected option** (received ≈ 2026-10-20T19:00Z). *"Library of parts (Recommended)"*: "Each subsystem (ledger, sandbox, model adapter, eval/experiment plane, tracing, durable effects) works standalone. The opinionated kernel and the reference agent are optional compositions of those parts. A hand-rolled loop can still adopt the ledger, sandbox and evals."

**Interpretation and consequences.** K7 and U1 own the composition model and package graph. O4 checklist item 4 requires a standalone contract and adoption example per part.

## Q-21 — G1 positioning

Pending. P12 prepares a readout: verified overlap matrix, own/adapt/integrate refresh, and bounded recommendations on Q-1, Q-2, Q-4, Q-10, Q-12 and Q-13. No answer is pre-filled.

**Kept gated** (received ≈ 2026-10-20T23:16:40Z; recorded_at 2026-10-20T23:17:14Z). Asked after P1 and P2 closed how to treat Q-21 to Q-23, the operator selected *"Keep them gated (Recommended)"*: "Each question is presented at its gate with its readout, per RESUME. Q-1 to Q-15 keep steering workers as hypotheses. No ledger change. P1/P2 evidence so far supports the hypotheses: Mastra has no shared run identity, sandboxing off by default, no factorial experiments." This applies to Q-22 and Q-23 as well. No provisional steer was given.

**G1 ruling** (received between 2026-10-21T22:04:22Z and 2026-10-21T22:09:35Z, in two prompts, with no clock read at receipt; recorded_at 2026-10-21T22:09:35Z). P12's readout (`docs/research/P12_positioning_and_g1_readout.md` §10) was presented as six bounded questions, with the coordinator's spot-check corrections (FND-P12-020). Each answer is the selected option text as presented (abridged only where a description was long; the full options are in P12 §10):
- **G1-1, persona (Q-1).** *"Parts adopters (sharpened)"*: "TypeScript teams building agent products or internal platforms who adopt Heniochos parts (sandbox, authority, budget, ledger, hosting, evals) with or without the kernel; researchers and evaluators as the differentiator; the reference coding agent as dogfood. Standalone adoption becomes the first acceptance test (U1, K7); every part needs its own docs and conformance kit."
- **G1-2, framing (Q-2).** *"Conjunction framing"*: "Keep the structure, but word the differentiator as the conjunction: a platform of parts whose differentiator is one record and enforced safety for every run, native or hosted, with a lab on that record. Hosted participants become 'governed hosting with declared fidelity'. Every novelty claim names its closest incumbent per leg and a falsification test; a live four-leg demo becomes T8's acceptance evidence."
- **G1-3, product and library (Q-4).** *"Both, public APIs only"*: "Both, with the product built only on public SDK APIs, plus two rules: product defaults (sandbox on, budgets on, deny-first) live in the reference-agent and sdk compositions, and any hook the product needs becomes a typed public seam with a dated deprecation policy. C0 still holds about 17 parts, so X4 must size each minimally."
- **G1-4, hosting priority (Q-10).** *"Two adapters + ACP client"*: "The two first-class adapters (Codex app-server, Claude Agent SDK) plus a generic ACP client in the same tier (C1). Every participant carries a declared fidelity record and runs inside a Heniochos sandbox by default. H1 builds three adapters and a conformance kit; the paid H1 spike ($25) covers only the two first-class participants."
- **G1-5, domain breadth (Q-12).** *"Coding C0, research C1"*: "Coding is the C0 reference domain; research ships in spec 1 as a second published composition at C1, reusing the same parts plus retrieval integrations under run-scoped credentials; E1 decides how research runs are scored."
- **G1-6, visual builder (Q-13).** *"Later; document is truth"*: "No builder in spec 1. Agent and workflow definitions are versioned, statically validated declarative documents; the code SDK compiles to the same document and an Agent Skill can author it, so a later editor edits data, not code (K7 owns the schema)."

**Interpretation.** Q-21 is decided. The six working hypotheses (Q-1, Q-2, Q-4, Q-10, Q-12, Q-13) are confirmed in the sharpened form above. They remain working hypotheses for final confirmation at O5 (Q-23), but later units design to these answers. P12's REQ-POS-1400 to REQ-POS-1407 and the P8/P10/P11 requirements on hosting fidelity, declarative definitions and standalone conformance are read in this light.

**Consequences.** K1, K7, H1, U1, U2 and O1 lose their Q-21 wait. H1's scope is three adapters (Codex app-server, Claude Agent SDK, a generic ACP client) with declared fidelity records. U2's C0 scope is coding; research is a C1 composition. K7 owns the declarative definition schema as the source of truth. The §Q decision cells of Q-1, Q-2, Q-4, Q-10, Q-12 and Q-13 are updated.

## Q-22 — G2 architecture and evaluation scope

Pending. X3 prepares a readout covering language/native helpers, durability engine, storage tiers, tier boundaries and evaluation scope.

**G2 ruling** (received in five interactive rounds, with no clock read at receipt; the coordinator clock reads taken immediately after each answered round are 2026-11-02T23:42:38Z, 23:46:20Z, 23:57:50Z and 2026-11-03T00:02:37Z; recorded_at 2026-11-03T00:03:12Z). The source was the accepted X3 readout as corrected by the accepted repair X3r1 §4 (`docs/design/X3r1_readout_repair.md`, which supersedes X3 §15). Each item was presented as a bounded question with its fixed rulings listed and not asked, any condition on unexecuted evidence stated before the question, withdrawn options labelled, a recommendation, and consequences. The coordinator applied the acceptance reviewer's presentation conditions:
- the full G1-2 text was quoted where an option was withheld on it;
- the egress-to-C1 move was shown as a not-offered design choice, not a ruling;
- the scope cost of Q22-4 D was disclosed;
- Q22-9 C's scope was clarified (the assumption-debt manager is not deferred);
- cross-item interactions were stated.

For Q22-1, Q22-3, Q22-4, Q22-5, Q22-6, Q22-7a and Q22-7b, the operator first answered with free text asking for the coordinator's recommendation and more information before choosing (paraphrased per Q-16). The coordinator gave a written explanation and recommendation for each, the second time with concrete examples, and re-asked with the options unchanged. Q22-2, Q22-8, Q22-9 and Q22-10 were answered on first presentation (Q22-8 to Q22-10 after a written recommendation). Each answer below is the selected option label and description as presented in the round that was answered, abridged only where long.
- **Q22-1, language and native helpers (Q-3).** *"A: TS + OS-edge helpers"*: "Recommended (conditional). TypeScript on Node LTS for every part; native code only as small ADR-admitted Rust executables behind the exec boundary where TS cannot enforce (Windows helper at C1; PTY only if node-pty fails review; optional remote relay). Never loaded in-process; non-sandbox adopters install no native code; about +0.8 ms per command." Condition carried: Linux enforcement from Node must be shown by X4's runner evidence, or A adds a Linux helper ADR.
- **Q22-2, release and dependency stance (Q-6).** *"A: Dependency-free core"*: "Core parts free of third-party runtime deps, except contracts carries TypeBox; curated, exact-pinned satellites under artifact-level policy (provenance or exact absence waiver; licence review incl. extras and native binaries)." The seven-day floor with the Q-47 exception stays fixed.
- **Q22-3, durable-execution posture (Q-8).** *"A: Own; adapters C2/C3"*: "Own durable semantics on the ledger; engines (Temporal, DBOS, Restate, Inngest...) only as optional driver adapters at C2 (driver mode) and C3 (effects-wave), permissive SDKs only, ledger always the record. C0/C1 carry no engine dependency." Condition carried: OBS-R6-002 must pass for an engine before its adapter ships.
- **Q22-4, trace and eval storage (Q-9).** *"A: Ledger + local viewer"*: "Own ledger (SQLite C0, Postgres C1); trace/search/eval as derived projections with declared lag and loss; a local viewer (time travel, replay/fork debugging, approvals, recovery controls); OTel GenAI export to external tools with content off by default." Condition carried: scale and macOS/Windows performance claims wait for OBS-R2-001/002.
- **Q22-5, transaction topology.** *"A: One store per scope"*: "Run, control and recovery records of a scope in one transactional database (SQLite at C0, Postgres at C1): approval use and dispatch commit atomically … heavy concurrency uses Postgres." Condition carried: the combined-transaction crash fixtures (OBS-S7-004) must pass on SQLite and Postgres; if they fail, the affected feature refuses and returns to the operator rather than leaving C0.
- **Q22-6, cross-custody content copy.** *"A: Fresh key + alias"*: "Each store re-encrypts under its own key with a signed link proving equality; independent security boundaries; deletion propagates to copies, and an offline copy can linger until it reconnects." Condition carried: until X4 selects a concrete construction (recorded by O1) and it passes the race/freeze/restore/alternate-wrap negatives, no content crosses custody (behaves as C).
- **Q22-7a, keystore package placement.** *"A: Own keystore package"*: "Separate <scope>/keystore package: a ledger-only adopter installs ledger + keystore without the authority policy engine."
- **Q22-7b, key-holding process.** *"A: Custody child process"*: "A separate small custody process holds secrets, master keys and other projects' keys; the run process holds only its own run's data key …" Condition carried: X4 must observe backup exclusion and zeroization on each supported platform (OBS-S4-004, OBS-L6-002).
- **Q22-8, tier ladder.** *"A: Converged ladder"*: "The converged ladder with fixed placements explicit: C1 adds REQ-SEC-111 Windows enforcement and Bun/Deno conformance; C1 remote sandbox is E2B only; workflows, local coordination, rewind/omit, trace export, web app and experiments at C1; scheduler, engine adapters, governed promotion and remote parentage at C2." The operator did not ask for the not-offered egress move.
- **Q22-9, evaluation scope.** *"A: Staged eval ladder"*: "C0: one eval path … C1: matched-budget experiments, holdout gate, case-level methods (descriptive until calibrated), Harbor import with Heniochos-hosted execution, research scorers. C2: production-to-dataset loop, governed document promotion. C3: code/package promotion, optimizers. No statistical reproduction claims in spec 1." Conditions carried: confirmatory statistics wait for OBS-X3-002; statistical canary rollback waits for X4 to admit a harm-monitor method (OBS-I1-002), so canaries halt only until then.
- **Q22-10, own/adapt/integrate.** *"A: Confirm stance"*: "Own: ledger, effect semantics, authority/keystore, policy, accounting, experiments, governance. Adapt: durable engines (C2, per Q22-3 A), OS sandbox backends (macOS sandbox-exec), E2B as the one remote backend, AI SDK providers. Integrate: OTel destinations, benchmarks, protocol peers, optimizers as proposers."

**Interpretation.** Q-22 is decided. Every item took the recommended option A, and each carries the conditions stated with it. Those conditions are open observations; they are not satisfied by this ruling.

The working hypotheses are confirmed as refined, and remain working hypotheses for final confirmation at O5 (Q-23):
- Q-3: TypeScript-first, with native code only as ADR-admitted exec-boundary helpers.
- Q-6: dependency-free core with curated satellites; the floor unchanged.
- Q-8: own durable semantics on the ledger; engine adapters optional at C2/C3.
- Q-9: own ledger plus projections, a local viewer, and OTel export as a derived sink.

Later units design to these answers:
- the single-store-per-scope transaction topology;
- fresh-key cross-custody copies, gated by an X4-selected construction;
- a separate `keystore` package with a custody child process;
- the converged tier ladder;
- the staged evaluation ladder;
- the confirmed own/adapt/integrate stance.

The Q-22-dependent rows and statements in X3 and X3r1 that read "recommended (Q22-x option A), pending operator" now resolve to option A, under the interpretation finding FND-X3r1-003. No paid execution, account, install, publication, implementation or Linux-workflow approval follows from this ruling. Q-23 remains pending at O5.

**Consequences.**
- X5 and the Q-22 leg of X4 and O1 lose their wait. X4 still depends on the runner-only Linux completion, whose inventory workflow remains unapproved.
- The §Q decision cells of Q-3, Q-6, Q-8, Q-9 and Q-22 are updated.
- recorded_at 2026-11-03T00:03:12Z.

## Q-23 — Canonical spec ratification

Pending. O5 presents it after the O4 readiness audit, together with final confirmation of Q-1 to Q-15. Ratification is never inferred from row completion.

## Q-24 — Spike credentials

Operator action, recorded 2026-10-20T19:37:27Z. Values are never written to any committed file; they live only in the gitignored repo-root `.env` (mode 600). The E2B CLI token is in `~/.e2b/config.json`.

| Credential | provided | Verified (2026-10-20) | Consequence |
|---|---|---|---|
| `ANTHROPIC_API_KEY` | yes | Model list 200; one 22-token generation 200 | Paid Anthropic legs available |
| `OPENAI_API_KEY` | yes | Model list 200, but generation returned 429 `credit_balance_exhausted` | **Paid OpenAI legs blocked** until the operator adds API credits (OBS-005) |
| `OPENROUTER_API_KEY` | yes | Key info 200: free tier, $0 credits, $50 key limit; a `:free` model generation returned 200 at $0 | Open-weight legs use `:free` models only; buying credits is a separate operator decision (Q-17 approval rule) |
| `E2B_API_KEY` | yes | Obtained by browser login with `e2b auth login` (CLI 2.21.2), default project. `GET /sandboxes` 200; SDK 2.55.0 sandbox create (~0.6 s) → command → file round-trip → kill (~1.4 s total) | Remote-sandbox legs available (free tier) |

Interpretation:
- Q-24 is answered for Anthropic, OpenRouter (free models) and E2B.
- The OpenAI leg stays an open observation obligation (OBS-005) until credits exist.
- Units affected: K4 (the OpenAI provider leg) and H1 (the Codex participant leg, if it uses an OpenAI API key).

**Addendum 2026-10-20T19:45:43Z — credits added (operator report, re-verified).** The operator reported adding OpenAI, Anthropic and OpenRouter credits. Re-verification:
- OpenAI `gpt-5-nano` generation: 200.
- Anthropic `claude-haiku-5-5` generation: 200.
- OpenRouter: `is_free_tier: false`, total credits $25, key limit $50; a paid-model generation returned 200 (API-reported cost ≈ $0.0000076).

All paid spike legs (K4, S2, H1, E3) are therefore unblocked, subject to the Q-17 cap and the coordinator's budget check. OBS-005 is satisfied.

## Q-25 — Confidentiality term-list extension

Pending. Proposed by A1 (note F15, open question 1): extend the gitignored `local-only-docs/confidentiality-terms.txt` with the reviewed variant-spelling and identifier patterns held in A1's gitignored WIP. Options to present: append the reviewed list (A1's recommendation) · the operator edits the list personally · keep a second gitignored list passed via `CONF_TERMS` · no change (rely on reading review). Until answered, coordinator acceptance sweeps run the WIP candidate list in addition (OBS-006). No answer is pre-filled.

**Ruling** (received ≈ 2026-10-20T21:25:53Z; recorded_at 2026-10-20T21:33:06Z).
- **Question as presented.** "Q-25 (from A1): extend the gitignored confidentiality term list? A1's 43 reviewed patterns catch 652 more lines of the withheld corpus, with 0 hits in this repo and 0 in the two public corpora."
- **Selected option.** *"Append A1's list"*: "Recommended (A1's recommendation). I append the 43 patterns, with comment lines stripped, to local-only-docs/confidentiality-terms.txt. Every existing sweep, including the AGENTS.md grep, picks them up with no command changes."
- **Applied 2026-10-20T21:30Z.**
  - The list now holds 50 patterns and no blank lines. Its SHA-256 prefix changed from `4aa559ccdab3f632` to `9d2b974644c5032c`; this is an expected difference for O4 check M3 (OBS-007).
  - The AGENTS.md grep and the full-surface sweep over tracked and untracked files are clean.
  - OBS-006 is satisfied.

## Q-26 — Free-credit accounting under the Q-17 cap

Pending. Proposed by A2 (note open question 1; CONVENTIONS §9.4): does consumption of free or prepaid provider credit (for example E2B Hobby's one-time $100 usage credit) count toward the ≈ $150 cap? Until answered, the applied protocol logs such use as `estimate` at list price with the note `free-tier credit; cash 0` and counts it against the unit allocation, the conservative reading. Non-blocking. No answer is pre-filled.

**Ruling** (received ≈ 2026-10-20T21:25:53Z; recorded_at 2026-10-20T21:33:06Z).
- **Question as presented.** "Q-26 (from A2): does free or prepaid provider credit (e.g. E2B Hobby's one-time $100) count toward the ~$150 Q-17 cap?"
- **Selected option.** *"Count at list price"*: "Recommended; this is the current protocol default. Credit use is logged at list price and charged to the unit's allocation. Conservative, and it costs little in practice: A2's sizing shows S2's $15 covers about 90 sandbox-hours."
- **Interpretation.** CONVENTIONS §9.4 stands as written. `budget-status.mjs` counts free-credit `estimate` rows against the unit and the cap.

## Q-27 — Third-party reports of closed-source internals

**Context (paraphrased).** The operator agreed to all of A1's proposed contract amendments except one: having P6 and P11 state that Claude Code internals reported from a source snapshot are inadmissible.

**Question as presented** (received ≈ 2026-10-20T21:25:53Z). "Claude Code internals reported by the eleven-system paper (arXiv 2609.00006). The landscape survey says the paper drew on a circulated source snapshot; P11 is to verify that. CONVENTIONS §4 (since seeding) and the new §8.6 already make snapshot-derived claims inadmissible, so dropping only the P6/P11 contract line would leave that rule in force. How should these claims be treated?"

**Selected option.** *"Admissible; corroborate if load-bearing"*: "Recommended. Cite them as `paper` evidence (the paper's findings) to shape hypotheses and designs. A C0 requirement or ADR that rests on them also needs public docs or our own black-box measurement (e.g. the H1 spike). Workers still never read snapshots or de-obfuscate bundles themselves. I amend §4 and §8.6 to match."

**Interpretation.**
- The rule covers any third-party publication's report of a closed-source product's internals. The question used Claude Code as its case.
- Heniochos workers stay `docs-only` for closed products.
- The P6 and P11 contracts are not amended on this point.

**Consequences.** CONVENTIONS §4 and §8.6 and meta-plan §6.3 are amended (recorded_at 2026-10-20T21:33:06Z). FND-A1-003 and FND-A2-006 are superseded as `adapt`.

## Q-28 — Pre-wave-1 program amendments

**Operator message (paraphrased, received ≈ 2026-10-20T21:25Z).** The operator agreed to all of A1's proposed contract amendments except the snapshot line (Q-27), and to the coordinator's proposed CONVENTIONS fixes:
- secrets wording;
- spike-tree write scope;
- a `derivation` evidence class;
- A4's note sections.

The operator asked that the remaining details be put to them interactively. Three questions followed (received ≈ 2026-10-20T21:29:21Z).

1. **Question as presented.** "Where should the program tools live? Today they sit in frozen note artifacts: A1's confidentiality-sweep.sh and A2's five tools (check-citations, clone-pins, secrets-sweep, budget-status, delta-check). CONVENTIONS §8–10 and my acceptance runs already depend on them."
   **Selected option.** *"Promote to planning/tools"*: "Recommended (A1 and A2 both asked). Copy them to docs/planning/tools/ as living, coordinator-owned tools, and point AGENTS.md, RESUME.md and CONVENTIONS §8–10 at the new paths. The artifact copies stay frozen as evidence. Later fixes need no note addendum."
2. **Question as presented.** "Evidence classes to add to CONVENTIONS §2 (approved fix; this settles the exact set). Current gaps: first-principles arguments (A1 F17); local scans and counts over program files, which A1 tagged 'measured' or 'program documents'; expert essays and encyclopedias, which A4 forced into 'official-docs'."
   **Selected option.** *"derivation + local + secondary"*: "Recommended. Add `derivation` (an argument written in the note, reviewable on its own terms; also the required class for withheld-inspired lessons, with no recorded origin), `local-measurement` (hashes, scans and counts over program or local files, with the command recorded) and `secondary` (expert essays, encyclopedias, third-party summaries; mechanism or discovery only, never sole support for C0)."
3. **Question as presented.** "A4's Episteme lessons (F15): add two required sections to every note before wave 1? (1) a question-coverage table (each unit question → section → answered / partial / not answered); (2) 'What I did not examine', each item with a disposition (deferred to a unit, out of scope, or an observation obligation). A blind coverage-matrix check would be added to the O4 checklist."
   **Selected option.** *"Adopt both + O4 check"*: "Recommended. Small cost per note. It makes my contract check mechanical, and it surfaces silent gaps before dependent waves rely on a note."

**Interpretation and consequences** (applied by recorded_at 2026-10-20T21:33:06Z).
- **units.json.**
  - **P11:** refresh cline (including the default auto-approve claim), mini-swe-agent, OpenHands app+SDK and goose's broker role.
  - **E3:** a mini-swe-agent control arm.
  - **P8:** a verdict on Zed's native agent.
  - **P10:** stance rows for DSPy, AutoGen/AG2, smolagents and Agno.
  - **L1:** current Node release lines, plus Bun ownership and licence risk.
  - **L3:** the licences flagged as unverified.
  - **R2 and T1:** retention, erasure and PII (OL-125).
  - **K4:** local model runtimes (OL-126).
  - **O5:** the deliverable wording now follows Q-16.
  - **L4:** AAIF governance (LB-20). A1 proposed A2 for this, but A2 was already closed.
- **CONVENTIONS.**
  - §2: three new evidence classes.
  - §5: secrets wording.
  - §6: Question coverage and What I did not examine sections.
  - §7 rule 5: spike trees.
  - §8.1: worktree wording.
  - §8–10: tool paths.
- **Tools.** Copied to `docs/planning/tools/`, unchanged except for their self-referencing paths. The originals stay frozen in the A1 and A2 artifacts.
- **Runbooks.** AGENTS.md, RESUME.md and the `plan.mjs brief` standing rules are updated.
- **Meta-plan.** §11 gains item 11, the blind coverage check.

## Q-29 — Landscape correction for Mastra (FND-P1-002)

**Ruling** (received ≈ 2026-10-20T23:16:40Z; recorded_at 2026-10-20T23:17:14Z).
- **Question as presented.** "Proposed Q-29 (FND-P1-002): landscape line 38 says Mastra has 'no coding-agent product, no OS sandbox kernel, no hosting of third-party harnesses', and the §4 matrix row matches. P1's F7 and F19 (both PASS in the spot-check) show Mastra Code, ACP/Claude/Cursor/OpenAI harness adapters and opt-in seatbelt/bwrap. The landscape is 'living, frozen at O1'. What should happen?"
- **Selected option.** *"Dated addendum now (Recommended)"*: "I append a dated addendum to the landscape correcting the Mastra bullet and matrix row, citing P1 F7/F19, and leave the original text in place. P3 to P12 workers then read the corrected picture when judging 'Outline delta'. FND-P1-002 closes as accepted."
- **Interpretation.** Landscape corrections from accepted notes are appended under a dated `## Addenda` section with a pointer in the header; the original text is not rewritten. Later corrections from P3 to P11 may follow the same pattern; the coordinator presents each one rather than applying it silently.
- **Consequences.** `docs/0_landscape_and_scope.md` gains the header pointer and the 2026-10-20 Mastra addendum (§1 finding 4 bullet; three §4 matrix cells). FND-P1-002 is superseded as `accept`.

## Q-30 — Retrieved stamps for pinned reads

**Ruling** (received ≈ 2026-10-20T23:16:40Z; recorded_at 2026-10-20T23:17:14Z).
- **Question as presented.** "Proposed Q-30: P1 recorded each finding's Retrieved as a read window taken from progress.md heartbeats (e.g. 'end of window 22:05:09Z to 22:08:40Z'). CONVENTIONS §2 asks for a date -u stamp at each read or fetch. For code at a fixed pin the content cannot change, but for web pages it can. Which rule should apply from now on?"
- **Selected option.** *"Windows for pinned reads (Recommended)"*: "Amend CONVENTIONS §2: a heartbeat-bounded window (start to end, both from date -u) is allowed for reads of pinned code and docs. Web fetches still need a single-point stamp. P1 conforms as written."
- **Consequences.** CONVENTIONS §2 is amended (Retrieved field note and change log). P1 needs no erratum for its code reads. One residual, recorded here rather than as an erratum: P1 F1 gives its web fetch of the Mastra licence page as a 12-second window (22:04:57Z–22:05:09Z), and SRC-P1-003/004 carry the window's end stamp.

## Q-31 — Landscape corrections from P3 and P4

**Ruling** (received ≈ 2026-10-20T23:59:25Z; recorded_at 2026-10-21T00:01:22Z).
- **Question as presented.** "Proposed Q-31: P3 and P4 found five more stale landscape claims. (1) The pi and OpenClaw rows say OpenClaw embeds pi: it internalized pi's runtime in 2026.5.22 (FND-P3-001; F17 PASS on substance). (2) 'pi refuses to own MCP': pi now ships pi-mcp (FND-P3-002; F10 PASS). (3) The pi durable-execution cell should be ◐ for the experimental pi-durable (FND-P3-003; F9 PASS). (4) Kilo sandbox overstated: off by default, reads unconfined, no Windows backend (FND-P4-002; F14 PASS). (5) opencode LSP feedback and nine-stage edit cascade: at the V2 pin LSP is a TODO and the cascade has 3 stages (FND-P4-003; not spot-checked). How should I handle them?"
- **Selected option.** *"Addenda for all five (Recommended)"*: "Same pattern as Q-29: one dated addendum per unit (P3, P4) under the landscape's Addenda section, original text kept, each citing its findings. Item 5 was not spot-checked, so its addendum says 'VERIFIED in the note'. All five findings close as accepted."
- **Consequences.** Two addenda appended to `docs/0_landscape_and_scope.md`. FND-P3-001 to FND-P3-003 and FND-P4-002 to FND-P4-003 are superseded as `accept`.

## Q-32 — P4 depth gap (FND-P4-013)

**Ruling** (received ≈ 2026-10-20T23:59:25Z; recorded_at 2026-10-21T00:01:22Z).
- **Question as presented.** "Proposed Q-32 (FND-P4-013): P4's claims held up (5 PASS, 2 PARTIAL, 0 FAIL), but the whole four-product unit took about 28 minutes against a cap of up to 5 hours per project. Gemini CLI's loop, tools and persistence were not read (persistence was labelled n/a), and Kilo's inherited V1 slices rest on the stale 2026-08 dossier. P1 to P3 also finished in about 23 to 25 minutes each. What should happen?"
- **Selected option.** *"Add P4r1 and tighten"*: "Also add a completion unit P4r1 (units.json and ledger, append-only) to audit Gemini CLI's loop, tools and persistence and Kilo's inherited slices at the pins. Costs one worker slot (likely 30 to 60 minutes) before or alongside the next pair." The tightening is the instruction from the recommended option: "one read-only subagent per product, every applicable slice examined or partial with the files not read, n/a only for slices that truly do not apply, and actual minutes per slice", for the remaining multi-product units (P5, P6, P8, P10).
- **Interpretation.**
  - P4r1 is a completion unit, not an accuracy repair: P4 stays accepted and frozen, and P4r1 states any change to P4's conclusions as proposed findings. It reuses the P4 pins and takes the next free POS block.
  - P12 depends on P4r1, so the G1 readout sees the completed audit.
  - The tightening is applied to RESUME (dispatch step 4) and CONVENTIONS §8.3 and §8.4, so it reaches every later audit, not only the four named units.
- **Consequences.** units.json gains P4r1 (depends on P4; requires Q-32; OL-001, OL-060) and P12's depends_on gains P4r1. The ledger gains the P4r1 row; OUTLINE_TRACE lists P4r1 under OL-001 and OL-060. FND-P4-013 is superseded as `adapt`.

**Addendum 2026-10-21 — how the per-project fan-out is staffed** (received ≈ 2026-10-21T01:31:31Z; recorded_at 2026-10-21T01:32:16Z).
- **Context.** Unit workers can read files, run commands and call one search helper at a time, but cannot launch their own sub-workers. Every wave-1 worker has had these same tools. So Q-32's "one read-only subagent per project" could only ever run as one sequential search pass per project, which is how P5 and P6 ran.
- **First-round answer (paraphrased).** The operator was unsure what the question meant, asked whether it arose because recursive subagents were no longer allowed, and asked whether the program could simply continue as it started.
- **Question as presented (confirmation).** "Confirm how multi-project units are staffed: one worker per unit, using its search helper once per project and saving each project's section to disk before the next (exactly how P1–P6 ran). This counts as meeting Q-32."
- **Selected option.** *"Continue as started"*: "Recommended, and what you asked. No structural change; I record it as the reading of Q-32."
- **Interpretation.**
  - Nothing about subagents was withdrawn; the Q-18 addendum's free read-only fan-out still stands.
  - A multi-project unit has one worker. It runs at least one read-only search pass per project, and writes that project's dossier section to disk before it starts the next.
  - This satisfies Q-32. P8 and P10 are not split into per-project units.
- **Consequences.** CONVENTIONS §8.4 and RESUME dispatch step 4 are reworded to match. There is no change to units.json.

## Q-33 — Audit effort standard and the P1–P6 shortfall

**Context presented.** CONVENTIONS §8.3–§8.4 (from A2) cap a slice at 30 minutes or about 25 file reads and a project at 5 hours, with no floor. The label `partial(timebox: …)` implies the box was spent. In P1–P6, though, 35 slices carry that label after 0.2 to 10 minutes each. 24 of them fall outside P4r1's scope: P1 4, P2 1, P3 4, P4-Qwen 2, P5 11, P6 2. Many `examined` slices also took under a minute (P1, P3, P5; P4 recorded no minutes). Spot-checks test accuracy, not completeness. They found 0 FAIL across P1–P6.

**First-round answers** (no clock read was taken at receipt; received before 2026-10-21T01:31:31Z).
- *Effort standard* (paraphrased). The operator was unsure. They suspected the current practice is fine and needs no change, and said otherwise to follow the recommendation.
- *Rectifying P1–P6* (paraphrased). The operator was unsure, and asked the coordinator to do whatever, on reflection, is most effective.
- *Order.* Selected *"Interleave"*: "Recommended. Each session pairs one completion unit with one new unit, starting with P4r1 + P7. New work keeps moving, and the standard is exercised on both kinds of unit at once. Never pairs two of P4r1, P8 and P10."

**Question as presented (confirmation, per meta-plan §9.6).** "Shall I adopt this: keep the A2 caps with no minimum (as we have been doing); relabel unfinished slices as 'partial (not read: …; handed to unit X)' unless the time actually ran out; and run a cheap check of P1–P6 (one read-only reviewer per note, verdicts only) so that completion units are added only where a gap matters for positioning? Completion units interleave with new units."

**Selected option** (received ≈ 2026-10-21T01:31:31Z; recorded_at 2026-10-21T01:32:16Z). *"Yes, check next session"*: "Recommended. I record the decision and the one-sentence format fix now and commit. The next session runs the P1–P6 check first (2 reviewers at a time), then adds any completion units, widens P4r1 if Qwen's 2 gaps matter, and dispatches P4r1 + P7."

**Interpretation.**
- **Effort standard.** The §8.4 time-boxes are caps, not targets, and there is no floor. A slice is done when every §8.3 question has its minimum record.
- **The label.** `partial(timebox: …)` is used only when the slice's box was actually spent, as shown by its minutes or file-read count. A slice stopped earlier is labelled `partial(not read: <files>; deferred to <unit>)`. Accepted notes are frozen and keep their labels; the completeness check reclassifies them by reference.
- **Completeness check, run before the next dispatch.** One fresh read-only reviewer per note for P1–P6, at most two at a time, returning verdicts only. Each reviewer reads the note, CONVENTIONS §8.3 and P12's unit questions. For every slice row it reports:
  1. whether the §8.3 minimum record is present, and which items are missing if not;
  2. for each partial slice or missing item, whether it is *positioning-relevant* (needed for P12/G1: the overlap matrix, the own/adapt/integrate stance, OL-001, OL-002 and OL-060 verdicts) or a *design-stage detail* already routed to an owning unit.
- **Rectification.**
  - Positioning-relevant gaps become append-only completion units `<ID>r1`, like P4r1. Each one is added to units.json and the ledger, and P12 depends on it.
  - P4r1, still open, is widened to Qwen Code's two partial slices if the check finds them positioning-relevant.
  - Design-stage gaps stay with their owning units. The coordinator records each one as a finding or observation obligation unless the note already did.
- **Order.** Each session runs one pair: one completion unit and one new unit, starting with P4r1 + P7. No session pairs two of P4r1, P8 and P10.

**Consequences.**
- CONVENTIONS §8.3 gains the label rule, and its change log is updated.
- RESUME dispatch step 4 restates the label rule.
- The ledger records the check as the first step of the next session.
- FND-P5-011 and FND-P6-015 are superseded as `adapt`, landing on this check.
- No unit status changes now.

## Q-34 — Helix handling under its source-available licence (FND-P8-007)

Pending (proposed by P8, open question 1; added 2026-10-21T15:51:35Z). Helix is source-available under a subscription agreement that forbids derivatives and competitive use (P8 F13). Proposed question: is Helix positioning-only, with nothing copied or closely paraphrased and Helix-inspired items (P8 §10 rows 8–10) admitted only as written re-derivations? Options as proposed: (a) yes, as written in P8; (b) exclude Helix-inspired items entirely; (c) seek a licence reading. Until it is answered, notes follow the reading P8 applied: positioning only, with written re-derivations.

**Ruling** (received ≈ 2026-10-21T16:15:31Z, the first clock read after receipt; recorded_at 2026-10-21T16:15:31Z).
- **Question as presented.** "Q-34: How should Helix be treated? Evidence (P8 F13, verified from the licence files at the pin): everything outside for-mac/ is under the 'Helix Subscription Service Agreement'. It forbids derivative works and use 'for the purpose of creating a product or service competitive with the Helix Platform'. It does not say whether reading the public source counts as use. P8 copied nothing, and three ideas it took from Helix (proxy-side metering with 'usage unknown', reserving a capacity slot atomically with dispatch, a configuration snapshot per model step) are written up as first-principles re-derivations."
- **Selected option.** *"Positioning-only, re-derive"*: "Recommended; this is P8's handling. Nothing is copied or closely paraphrased. The three items stay as written re-derivations. Helix is a competitor or a host target, never a dependency. Later units may still read Helix code for positioning."
- **Interpretation.**
  - Helix's stance (OL-002, OL-061) is compete, and possibly host; it is never an integration dependency.
  - No Heniochos artefact copies or closely paraphrases Helix code or text. A Helix-inspired mechanism enters a note or the spec only as a written `derivation` or with an independent public source, and cites Helix only for positioning.
  - Later units (P10, P12, H1, W3) may read Helix code for positioning under the same rule.
- **Consequences.** P8 §10 rows 8–10 stand as written. FND-P8-007 is superseded as `accept`. No CONVENTIONS change.

## Q-35 — Copying rule for copyleft code

Pending (proposed by P8, open question 2; added 2026-10-21T15:51:35Z). CONVENTIONS §8.6 forbids copying only from code outside an OSI licence. Zed's agent crates are GPL-3.0-or-later, and Heniochos's own licence is not yet fixed (Q-11, L4). Proposed question: should copyleft (GPL/AGPL) code get the same mechanisms-only, no-code, no-close-paraphrase rule as non-OSI code? Options as proposed: (a) yes, for all copyleft; (b) only until the Heniochos licence is fixed; (c) no, OSI is enough. Until it is answered, notes describe copyleft code by mechanism only.

**Ruling** (received ≈ 2026-10-21T16:15:31Z, the first clock read after receipt; recorded_at 2026-10-21T16:15:31Z).
- **Question as presented.** "Q-35: CONVENTIONS §8.6 forbids copying only from code outside an OSI licence. Copyleft code is OSI-approved, so it isn't covered. Evidence (P8 §7.1): 207 Zed crates are GPL-3.0-or-later, including every agent crate read, and only 36 are Apache-2.0. A P9 discovery lead (honcho) is AGPL-3.0. Q-11's working hypothesis is Apache-2.0 for Heniochos, and GPL code can't be copied into Apache-2.0 code. This question covers copying and close paraphrase only; whether Heniochos may depend on copyleft libraries stays with L3/Q-6." The coordinator recommended "All copyleft: mechanisms only".
- **Selected option.** *"OSI is enough"*: "No change: copying from any OSI-licensed code is allowed, subject to that licence's obligations. Risks an implementation agent porting GPL code into an Apache-2.0 codebase."
- **Interpretation.**
  - CONVENTIONS §8.6 stands as written: the spec copies nothing from code outside an OSI licence, and copyleft code is not singled out.
  - Anything copied from OSI-licensed code carries that licence's obligations. Because Q-11's working hypothesis is Apache-2.0, a copy from copyleft code would conflict with it. L3 (dependency and licence policy) and L4 (licence) therefore own the check, and the O6 hand-off restates "copying carries the source licence's obligations" with the licence policy that L3 and L4 make concrete (meta-plan §11 item 6).
  - The interim "mechanisms only" practice ends. P8 §7.1 stays frozen as written; it is stricter than this ruling requires.
- **Consequences.** No CONVENTIONS change. L3 and L4 carry the risk named in the selected option.

## Q-36 — Landscape corrections from P5 and P8

**Ruling** (received ≈ 2026-10-21T16:15:31Z, the first clock read after receipt; recorded_at 2026-10-21T16:15:31Z).
- **Question as presented.** "New Q-36: three corrections to the landscape survey are open and waiting for you (Q-29 practice). (1) FND-P8-015: the landscape says 'Canvas hosts rival harnesses'. In fact the OpenHands SDK's ACPAgent hosts them and Canvas only configures it (P8 F27; F21 was spot-checked). (2) FND-P8-007: the landscape lists Helix's licence as 'Other (commercial; language unverified)'. The language is now verified: source-available, no derivatives, no competitive use. (3) FND-P5-006: the Deep Agents row is stale; its todo/planning tool has been opt-in since 1.12.0 and its default base prompt is blank. P12 reads the landscape, so corrections made now reach the G1 readout."
- **Selected option.** *"Dated addendum now"*: "Recommended; same as Q-29 and Q-31. One dated addendum for all three, original text kept, with claims that weren't spot-checked marked as such. The three findings close as accepted."
- **Consequences.** One dated addendum appended to `docs/0_landscape_and_scope.md`. FND-P5-006, FND-P8-007 and FND-P8-015 are superseded as `accept`.

## Q-37 — Landscape corrections from P10 and R1

**Ruling** (received between 2026-10-21T18:02:05Z and 18:19:23Z, the clock reads on either side, with no read at receipt; recorded_at 2026-10-21T18:19:52Z).
- **Question as presented.** "Proposed Q-37 (from P10, plus one R1 item): should the landscape survey get another dated addendum, as with Q-29, Q-31 and Q-36? The corrections, with today's spot-check status: (a) LlamaIndex 'agent inbox, triggers' comes from a Feb 2026 vision essay and isn't shipped; LlamaIndex's focus has moved to LlamaParse. The inbox part (F20) passed; the LlamaParse part (F19) wasn't spot-checked. (b) Inkeep's licence 'Other' is actually ELv2 plus supplemental terms that ban use as an Agent Builder. Passed. (c) Botpress is listed as 'TS · MIT': the ADK repo has no source and no licence, and only the integrations repo is MIT. F26 passed; the no-source detail wasn't checked. (d) AutoGen is archived according to its own README, and AG2 is a separate project. Passed. (e) Flowise is archived. Passed. (f) MAF: still no TypeScript, but Go is now a sibling language. Passed. (g) The overlap matrix is missing Agno, whose AgentOS hosts Claude and Codex harnesses. Passed; vendor docs only. (h) From R1: the landscape's 'DeltaChannel claims up to 100x' should read 41x at 200 turns, per LangChain's own post. Passed, re-fetched live. P12 reads both the landscape and these notes."
- **Selected option.** *"Dated addendum now"*: "Recommended; same as Q-36. One dated addendum for (a)–(h), original text kept, with the spot-check status of each claim stated. FND-P10-007 and FND-R1-002 close as accepted."
- **Consequences.** One dated addendum appended to `docs/0_landscape_and_scope.md`. FND-P10-007 and FND-R1-002 are superseded as `accept`. FND-R1-001 (restating thesis T1 in its projection form) is not a landscape correction and stays open for R2 and X3.

## Q-38 — Model and reasoning effort for the program

**Ruling** (received between 2026-10-21T18:40:19Z and 18:48:29Z, the clock reads on either side, with no read at receipt; recorded_at 2026-10-21T18:49:22Z).
- **Context.** The coordinator explained that unit workers (`subagent_general`) inherit this session's model, Claude Opus 5.5 (1M) at XHigh, while most acceptance spot-checks had used `subagent_explore`, which the Devin docs say runs on a router-chosen default subagent model. The local session database and logs do not record which model a subagent used.
- **Questions as presented.** (1) "From now on, how should acceptance spot-checks run?" Options: XHigh through a read-only general subagent (recommended); a custom pinned profile; keep the router model. (2) "Should past acceptances be re-verified on XHigh?" Options: a targeted XHigh audit (recommended); a full XHigh re-check; positioning notes only; no re-verification.
- **Answers (free text, paraphrased per Q-16).** (1) Judging from the Devin UI, the operator saw no subagent running on a model other than Opus 5.5 1M XHigh, so no full re-verification is needed; continue where the program left off, using XHigh always. (2) Run a very cheap audit of one or two cases most likely to have had a weaker checker, and infer whether there is a systematic issue to address.
- **Interpretation.**
  - Every program context runs on Claude Opus 5.5 (1M) at XHigh: the coordinator, unit workers, spot-checkers, reviewers and the synthesis units. Spot-checkers are launched as `subagent_general` (which inherits the session's model) with a read-only instruction in the prompt, not as `subagent_explore`, so the model is guaranteed rather than inferred. The same applies to any later reviewer or audit subagent.
  - The audit re-checks two past spot-checks on XHigh: P3 (4 of 8 PARTIAL, the highest rate) and P7 (whose first checker hit a usage-quota error and was re-run). For each it re-checks every erratum written from that check and one claim that was PASSed. A systematic discrepancy would be brought back to the operator with options; isolated ones are recorded as findings.
- **Consequences.** RESUME "Accept and close" step 2 and the AGENTS.md operational notes name the spot-check profile. No unit status changes.

## Q-39 — Landscape qualifications from P11's full read of the eleven-system study

**Ruling** (received between 2026-10-21T19:27:19Z, the P11 worker's last heartbeat before its spot-check ran, and 19:35:33Z, the P11 closure stamp, with no clock read at receipt; recorded_at 2026-10-21T19:36:47Z).
- **Question as presented.** "Proposed Q-39 (from P11's full read of the eleven-system study, arXiv 2609.00006): should a dated landscape addendum qualify four statements that came from the paper? (a) 'Agent Skills lead MCP in adoption (9/11 vs 8/11)' is a one-system margin that rests on Pi (F5; the counts passed the spot-check). (b) 'Behavioural policy migrated from prompt prose into configuration' is real in direction but thin: the paper's flagship flag is retired in its own July snapshot, and the evidence is two vendors (F7; passed). (c) The paper's 'six of eleven ship ACP' counts Gemini CLI inconsistently (F2; passed). (d) Reword §3.2 gap 3: pattern-based blocking of injected context exists at paper level (Hermes); capability- or IFC-based blocking does not (F10; not spot-checked). These qualify wording; none changes direction."
- **Selected option.** *"Dated addendum now"*: "Recommended; same as Q-36 and Q-37. One dated addendum for (a)–(d), original text kept, with the spot-check status of each claim stated."
- **Consequences.** One dated addendum appended to `docs/0_landscape_and_scope.md`. FND-P11-005, FND-P11-007 and FND-P11-010 are superseded as `accept`.

## Q-40 — Reading Claw Code, a public reimplementation derived from the leaked Claude Code source

**Ruling** (received between 2026-10-21T19:27:19Z, the P11 worker's last heartbeat before its spot-check ran, and 19:35:33Z, the P11 closure stamp, with no clock read at receipt; recorded_at 2026-10-21T19:36:47Z).
- **Question as presented.** "Proposed Q-40: may workers read or audit 'Claw Code' (claw-code.codes)? The paper describes it as a 'self-described clean-room derivative' of the March 2026 Claude Code source exposure. Q-27 bars workers from reading leaked snapshots but admits third-party publications' reports of closed internals as paper evidence. P11 did not read Claw Code. Nothing in the program needs it: Claude Code is covered by its public docs, the paper's reports (admissible under Q-27), and H1's planned black-box runs." The coordinator recommended "No; treat as the snapshot".
- **Selected option.** *"Readable as public code"*: "Treat it as any public repository, with its claims about Claude Code counting as paper-level evidence that needs corroboration (Q-27). Highest exposure to leak-derived material."
- **Interpretation.**
  - Claw Code, and by the same reasoning any public reimplementation that describes itself as derived from a leak, may be read and audited like any public repository: pinned per CONVENTIONS §8.1, cited at the pin, licence boundary read per §8.6, and copying governed by Q-35.
  - Its code is evidence about Claw Code itself. Anything it says or implies about the closed product it imitates counts as `paper`-level evidence under Q-27: admissible, but a C0 requirement or ADR resting on it also needs public documentation or Heniochos's own black-box measurement.
  - The leaked snapshot itself, and any circulated copy of it, stays off-limits (Q-27 unchanged).
- **Consequences.** CONVENTIONS §4 and §8.6 each gain a sentence, with a change-log entry. Spot-check and worker prompts stop listing Claw Code as excluded.

## Q-41 — C0 local sandbox posture (from S1)

**Ruling** (received between 2026-10-21T21:53:30Z and 2026-10-21T21:57:26Z, with no clock read at receipt; recorded_at 2026-10-21T21:57:26Z).
- **Question as presented.** "Q-41 (from S1): should the C0 local sandbox be ON by default for every agent-spawned command, and FAIL CLOSED when it can't enforce? Evidence: S1 showed this works on macOS (about +10 ms per command) and on Linux hosts with unprivileged user namespaces. Claude Code and Kilo ship their sandboxes off by default, and Claude Code falls back to running unsandboxed. This decides REQ-SEC-100 and -101 and is the core of thesis T2."
- **Selected option.** *"On + fail-closed"*: "Recommended. Every command is sandboxed. If enforcement can't be established, the command is refused with a typed reason. Weaker modes exist only as named capabilities granted through authority and recorded on the run."
- **Interpretation.** The C0 `sandbox` part wraps every agent-spawned command by default on supported platforms; an unenforceable policy is a typed refusal, never a silent unsandboxed run. Weaker modes are named capabilities granted through `authority` and recorded on the run (S1 REQ-SEC-100, -101, -112).
- **Consequences.** S3 and S7 design to this posture; thesis T2 is tested against it; X4 places REQ-SEC-100 and -101 in C0.

## Q-42 — Windows at C0 (from S1)

**Ruling** (received between 2026-10-21T21:53:30Z and 2026-10-21T21:57:26Z, with no clock read at receipt; recorded_at 2026-10-21T21:57:26Z).
- **Question as presented.** "Q-42 (from S1): on Windows, enforcement needs a native helper plus either an elevated install or MXC (Windows 11 24H2+). There is no Windows host to verify on, and Q-19 requires every C0 requirement to be live-verified. How should Windows be handled at C0?"
- **Selected option.** *"Lower tier at C0"*: "Recommended. At C0, Windows refuses sandboxed execution with a typed reason unless a helper or MXC is present; full Windows enforcement is a C1 deliverable (REQ-SEC-111)."
- **Interpretation.** Windows is a declared lower tier in round 1: restricted execution is refused with a typed reason unless a helper or MXC is present. Windows enforcement is a C1 deliverable.
- **Consequences.** X4 places REQ-SEC-111 in C1; OBS-S1-002 stays open until a Windows 11 24H2+ machine is available.

## Q-43 — Deprecated macOS sandbox-exec (from S1)

**Ruling** (received between 2026-10-21T21:53:30Z and 2026-10-21T21:57:26Z, with no clock read at receipt; recorded_at 2026-10-21T21:57:26Z).
- **Question as presented.** "Q-43 (from S1): the macOS backend relies on Apple's /usr/bin/sandbox-exec, which Apple marks DEPRECATED but still ships (macOS 14.4 here). sandbox-runtime, Codex and Kilo all rely on it, and there is no supported replacement for sandboxing CLI child processes. Accept that dependency at C0?"
- **Selected option.** *"Accept with re-check"*: "Recommended. Depend on sandbox-exec at a fixed path, with a re-check at every macOS major release (OBS-S1-003) and an explicit fallback plan if Apple removes it."
- **Interpretation.** The C0 macOS backend uses `/usr/bin/sandbox-exec` at a fixed path. OBS-S1-003 becomes a recurring re-check at each macOS major release. S3 owns the fallback plan (for example a remote or VM sandbox through S2) if Apple removes it.
- **Consequences.** REQ-SEC-102 stands; X5 and later landscape deltas carry the macOS re-check.

## Q-44 — Covering the unmeasured Linux and Windows legs (from S1)

**Ruling** (received between 2026-10-21T21:53:30Z and 2026-10-21T21:57:26Z, with no clock read at receipt; recorded_at 2026-10-21T21:57:26Z).
- **Question as presented.** "Q-44 (from S1): two legs went unmeasured. (1) Linux sandboxed overhead and real Landlock: Docker Desktop's kernel has no Landlock, and the daemon dropped mid-run. (2) The whole Windows leg. They don't block drafting the spec, but they do block live verification of REQ-SEC-103 (the C0 Linux backend) and REQ-SEC-111. How should they be covered?"
- **Selected option.** *"Linux via CI runner"*: "Recommended. A small follow-up unit (S1r1) runs the Linux probes on a throwaway GitHub Actions ubuntu runner for this private repo: real kernel with Landlock, a few minutes logged at list price (Q-26), no new account. Windows stays an obligation until a Windows 11 24H2 machine is available."
- **Interpretation.** Completion unit S1r1 is added append-only: it depends on S1, requires Q-44, and has a $1 spike budget (a coordinator-approved reserve draw; runner minutes logged at list price under Q-26). Its workflow needs no secrets and runs only on a throwaway branch `spike/s1r1-linux` in this private repo, pushed by the S1r1 worker from its own git worktree; that branch never merges. X4 depends on S1r1 so the C0 Linux live path is measured before the live-core plan. Windows stays an observation obligation.
- **Consequences.** units.json gains S1r1 and X4's depends_on gains S1r1; the ledger gains the S1r1 row; OUTLINE_TRACE lists S1r1 under OL-031, OL-040, OL-083 and OL-121; WORK_UNITS.md is re-rendered.

**Addendum 2026-11-04 — one runner inventory run approved** (received in the same round as Q-54 and Q-55; clock read immediately after receipt 2026-11-04T08:55:30Z; recorded_at 2026-11-04T08:56:26Z).
- **Context.** The runner-only Linux completion prepared a two-phase plan. Phase 1 is a provider inventory; phase 2 is the measurement. The prior operator instruction was to ask before pushing any workflow file. The exact packet is `docs/planning/work/_coordinator/S1r1-inventory-approval.md` with `S1r1-inventory-exact-review.json` (independent exact-commit review 9 PASS / 0 PARTIAL / 0 FAIL, 2026-11-02).
- **Question as presented (abridged).** "Approve ONE workflow run? It pushes private branch codex/spike-s1r1-inventory at workflow commit eefb7dfb, which checks out source commit be5caae6. One Ubuntu 24.04 job, 5-minute timeout, attempt 1 only, at most 1 MiB of artifacts kept 7 days. Planning allowance USD 0.10 at list price (not a provider billing cap) within the USD 1 allocation. Inventory only: no package acquisition, compilation or sandbox probes. Before pushing I recheck pricing, the commits, the budget and the sweeps, release STOP-PAID for this run only, then restore it. No retry; phase 2 needs a separate approval."
- **Selected option.** *"Approve this one run (Recommended)"*: "Authorizes exactly this first push and run plus the inventory-only STOP-PAID release. I review the bounded artifact, record the actual list-price cost and restore the veto. Main and program/wave-1 receive no workflow."
- **Interpretation.** The coordinator may push exactly branch `codex/spike-s1r1-inventory` at W `eefb7dfb76ec61c06759ef8f2c7752bf5eb5e9cd` (checking out C `be5caae64037bbefdda68ce3fc298c7a1d927502`) once, after the pre-push rechecks pass. STOP-PAID is released for that inventory run only and restored afterwards. No rerun, retry, branch recreation, package acquisition, compilation, probe, phase-2 workflow or other paid execution is approved. If a recheck fails, nothing is pushed and the question returns to the operator.
- **Consequences.** The actual list-price cost is logged under S1r1. The artifact is reviewed before any phase-2 proposal. S1r1 stays in progress, and X4 keeps its dependency.

**Addendum 2026-11-09 — hosted-runner platform surface, OpenPGP for adopted Node, Node-only inspection** (two interactive rounds in the Devin session; launcher-record receipt 2026-11-09T18:11:21Z for the first round and 18:12:32Z for the second; recorded_at 2026-11-09T18:12:40Z).
- **Context.** Two independent read-only source reviews of the runner-only Linux preparation found no FAIL: v6 returned 6 PASS / 3 PARTIAL and v7 returned 5 PASS / 2 PARTIAL (docs/planning/reviews/2026-11-09_S1r1_phase2_source_v6.md and _v7.md). Both confirmed that the hosted ubuntu-24.04 image rotates about weekly; ubuntu24/20261101.360 already replaced the inventoried 20261026.354.1. A pre-run receipt therefore cannot qualify the preinstalled components of the image that will actually run. The binding supply note in the recovery prompt reads: "The weekly hosted-runner image date identifies the environment; do not infer each executed component is younger than the floor from that bundle date alone. Qualify every actually selected runtime/build/dependency artifact by its own authenticated age/hash/provenance, and distinguish an already-installed host from an adopted runtime archive or third-party base." Under it, no currently allowed resolver existed. Preparation had been no-acquisition throughout.
- **Question as presented (abridged).** "S1r1 (Linux runner leg) can't reach a useful run under current rules. Two independent reviews (6/3/0 and 5/2/0, no FAIL) confirm the GitHub ubuntu-24.04 image rotates weekly … So no receipt taken before a run can pre-qualify the preinstalled Python, compiler, Git, libraries or runner runtime that will actually execute. The binding supply rule asks for per-artifact authenticated age/hash/provenance plus the 7-day floor. Preparation has also been no-acquisition so far: nothing downloaded. Strict pre-qualification (B) has no route without new authority (a non-rotating host, a plan change or a verifier install); choose Other for it. Which scope should the next (v8) preparation use? This is NOT phase-2 run approval, which stays a separate question after review." Four options were offered: A with OpenPGP and the Node inspection; A with TLS and the Node inspection; A2, the runner's cached Node; and C, no Linux run.
- **First-round answer (free text, paraphrased per Q-16).** The operator was not sure offhand and asked for help understanding the trade-offs and for the coordinator's recommendation.
- **Explanation given.** The coordinator explained in writing, with concrete examples:
  - the purpose of the Linux leg (Q-44 and the Q22-1 condition);
  - the rotation problem;
  - A, a recorded "rented lab" platform surface with strict rules kept for what Heniochos brings in, and its two authentication variants;
  - A2's cached-Node rotation risk and its provider build;
  - C's cost to X4 and to Q-44's purpose;
  - B's need for new authority.

  It recommended A with OpenPGP and the Node inspection, and named A with TLS as a reasonable second choice. It then re-asked with the options unchanged.
- **Selected option.** *"A + OpenPGP, inspect Node"*: "Recommended. Preinstalled runner parts become a declared platform surface: the run records the image identity and each selected file's SHA256, and every result is conditional on that image. The floor and authentication apply only to what Heniochos adopts, the Node 24.22.1 archive, which gpgv on the runner verifies against a pinned Node release keyring. Authorizes one read-only download and inspection on this Mac: the Node archive (≤33,000,000 bytes, ≤512 MiB decoded in memory, ≤20,000 entries), plus the 21,011-byte public keyring and the 119-byte signature. No execution, executable extraction or install."
- **Interpretation.**
  - **Platform surface.** For S1r1's phase-2 measurement, the provider-preinstalled hosted-runner components form a declared platform surface:
    - Python with its standard library and modules;
    - the compiler toolchain and headers;
    - Git;
    - the loader and native libraries;
    - D-Bus and shells;
    - the checkout and upload action runtime and the runner runtime;
    - the image's `gpgv`.
  - **Recording.** The run records the image identity (ImageOS, ImageVersion, kernel, os-release) and the path, resolved path, bytes and SHA256 of each selected platform file at run time. Every result is explicitly conditional on that recorded image. Platform files carry no pre-run age, provenance or expected-digest claim. A family or file that cannot be recorded is a typed refusal. After the run, the coordinator compares the run's own set-up log image line with the recorded identity and preserves any disagreement.
  - **What the floor applies to.** The recovery prompt's per-artifact authenticated age/hash/provenance requirement and the Q-6 seven-day floor (with its Q-47 exception) apply to artifacts Heniochos adopts. For this run that is only the official Node 24.22.1 linux-x64 archive (SHA256 6c172a9ab6718f7b801fb5a7bd486af2ee5e32758086a04b84fcce2aa77095e6).
  - **How Node is authenticated.** OpenPGP:
    - before extraction, the run verifies Node's signed checksum file with the image's `gpgv`, recorded as platform surface;
    - the keyring is `gpg-only-active-keys/pubring.kbx` from nodejs/release-keys at 481637f813e912c4aa3622d7964ab426c97b8e8d (21,011 bytes, git blob bae91a9ce595d5775a2e2a998af04dee044c865d), pinned in source C;
    - the run requires a valid signature whose primary-key fingerprint is the pinned releaser key, and matches the archive line in gpgv's verified output.
  - **Ubuntu.** The Ubuntu-side authentication question is moot, because no Ubuntu package is adopted.
  - **Scope of the ruling.** It scopes the supply rule for this hosted-runner spike only. It does not change Q-6, Q-47 or Q22-2 for product dependencies. A later hosted-runner measurement (for example X4's) may cite it, but needs its own ruling if it differs.
  - **Content authorized.** One read-only acquisition on this Mac, by plain GET, into a new isolated S1r1 WIP directory:
    - the Node archive at https://nodejs.org/dist/v24.22.1/node-v24.22.1-linux-x64.tar.xz, at most 33,000,000 bytes. It must hash to the pinned digest, or work stops and returns to the coordinator. It may be decoded in memory up to 512 MiB and 20,000 entries, to read the xz framing, the tar header manifest, the `bin/node` member digest and the ELF metadata;
    - the 21,011-byte release keyring at the pinned commit;
    - the 119-byte https://nodejs.org/dist/v24.22.1/SHASUMS256.txt.sig.
  - **Limits on that content.** No execution, no extraction into an executable location, no install and no verifier installation. The optional broader Ubuntu and runner-archive content batch is not authorized; it is unneeded under A.
  - **Coordinator dispositions under this ruling.** T5 (action bundle and runner-runtime correspondence) becomes recorded platform surface. T6 (PCRE2 10.42-4ubuntu2.1 on the image) is a disclosed platform-surface advisory with its scoped applicability recorded (only dbus-daemon links it, behind a disabled SELinux path; checkout passes Git no grep pattern; partially verified). There is no adoption, no upgrade, no Q-47 exception and no safety claim.
  - **Still not approved.** No phase-2 run, push, paid execution, retry or other acquisition is approved. Phase 2 still needs a v8 source revision, an independent review that supports technical admission, the exact C/W construction in the authorized throwaway worktree, an exact-commit review and a separate focused operator approval.
- **Consequences.** S1r1 continues on its existing REQ-SEC-900–999 block with a v8 preparation that performs the authorized inspection and revises the source to this ruling. Its independent review follows. The ledger §Q Q-44 cell is updated. X4 keeps its dependency on S1r1. Q-17 spend is unchanged, because public downloads are free.

**Addendum 2026-11-09 — one phase-2 measurement run approved** (one interactive question in the Devin session; launcher-record receipt 2026-11-09T20:39:38Z, node 4841; recorded_at 2026-11-09T20:39:49Z).
- **Context.** The scope ruling above was followed by these reviews, all fresh, all verified claude-opus-5-5-xhigh, all with no FAIL:
  - v8 source review (8 PASS / 1 PARTIAL): supports technical admission;
  - v9 confirmation review (7 PASS / 0 / 0);
  - exact-commit review of source commit C 5ecffe914a0278ead8be07bed40a8f545c7f6962 and workflow-only commit W 7810ef45aab1b34231d25ac99d7838b58dc8f35d (9 PASS / 0 / 0; docs/planning/reviews/2026-11-09_S1r1_phase2_exact_commit_review.md).

  The packet is docs/planning/work/_coordinator/S1r1-phase2-approval.md, and the manifest is S1r1-phase2-exact-commits.json. The budget preflight with a USD 0.25 plan exits 0.
- **Question as presented (abridged).** "Approve ONE S1r1 phase-2 workflow run? It pushes private branch codex/spike-s1r1-linux at workflow commit W 7810ef45, which checks out the exact source commit C 5ecffe91 … one ubuntu-24.04 job, attempt 1 only, 30-minute timeout … Artifact: JSON only, at most 20 MiB, kept 7 days. Planning ceiling USD 0.25 (modelled USD 0.217) at list price, within the USD 0.994 remaining S1r1 allocation. This is not a billing cap, and failed or setup minutes still count … Before pushing I recheck the remote, the commits, Actions, prices, the budget and the sweeps, and release STOP-PAID for this run only. Afterwards I verify the artifact, restore STOP-PAID and log the cost. No retry."
- **Selected option.** *"Approve this one run"*: "Recommended. Authorizes exactly this one push of codex/spike-s1r1-linux at W (checking out C) by the coordinator, plus a STOP-PAID release scoped to this run. If any recheck fails, nothing is pushed and I come back to you. No rerun, retry, branch re-creation or other paid action."
- **What is authorized.** After every pre-push recheck passes, the coordinator may push exactly `refs/heads/codex/spike-s1r1-linux` at W 7810ef45aab1b34231d25ac99d7838b58dc8f35d, once, from the throwaway worktree, with no force, tags or other refs.
  - The workflow's own steps are inside the approval: the Node archive GET from nodejs.org, the gpgv verification, the compilation of relay.c with the image's gcc, and the Landlock-only matrix.
  - STOP-PAID is released for this one run only and restored immediately after the run finishes and its bounded artifact is retrieved.
- **What is not.** No rerun, retry, re-run of failed jobs, branch deletion or re-creation, second push, or other acquisition or paid action. If any recheck fails, nothing is pushed and the question returns to the operator.
- **Consequences.**
  - The actual list-price cost is logged under S1r1.
  - The coordinator verifies the run (one run, head_sha W, event push, attempt 1), the artifact hashes, the exported workflowSha and sourceSha, and the image line in the set-up log against the recorded identity.
  - Unit finalization, an internal peer, freeze, a fresh acceptance review and an exact-once register merge then precede closing S1r1. X4 keeps its dependency until then.

**Addendum 2026-11-09 — correct and re-ask after the refused run** (one interactive question in the Devin session; launcher-record receipt 2026-11-09T20:49:13Z, node 4971; recorded_at 2026-11-09T20:49:29Z).
- **Context.** The approved run, 42695590201 (docs/planning/reviews/2026-11-09_S1r1_phase2_run.md), ended in a typed bootstrap refusal, and nothing was measured. The platform-surface recorder could not find cc1/collect2 in the image gcc's `-###` dry-run output (`surface.py:183`). STOP-PAID was restored, there was no retry, and the list-price cost was USD 0.0060002399 (cash 0).
- **Selected option.** *"Correct, then re-ask a run"*: "Recommended. A fresh verified worker diagnoses the gcc parse from the retained job log, without executing anything. It fixes the recorder and statically re-checks the other first-run parsers, and an independent review follows. I then build new exact C/W on a NEW branch (codex/spike-s1r1-linux-r2; the first branch is never re-created) and come back with one focused approval question. A second run would again be one job, ≤USD 0.25, no retry."
- **Interpretation.**
  - S1r1 continues on its existing block with a preparation-only correction (v10). It is not a repair unit: the unit has not reached final acceptance.
  - Public GET reads are allowed as before. No acquisition beyond the content already retained, no local spike execution and no install.
  - The corrected source targets the new branch name `codex/spike-s1r1-linux-r2`. The first branch stays as it is and is never deleted, re-created or pushed again.
  - After an independent review and a new exact-commit review, the coordinator asks one focused approval question for one second run.
  - The 2026-11-09 platform-surface/OpenPGP scope ruling continues to govern.
- **Not approved.** No run, push or paid action is approved by this answer.

**Addendum 2026-11-09 — one second (r2) phase-2 measurement run approved** (one interactive question in the Devin session; launcher-record receipt 2026-11-09T22:55:28Z, node 6574; recorded_at 2026-11-09T22:55:33Z).
- **Context.** The v10 correction resolves cc1/collect2 deterministically and exports bounded refusal diagnostics.
  - The independent v10 review returned 8 PASS / 1 PARTIAL / 0 FAIL and found it ready for new exact commits. Its partial is adopted as a post-run attribution rule.
  - A fresh r2 exact-commit review of source de6df3f99e9d6fc63a3ad4af7116c5a3edb298e7 and workflow 1ace9579d9c4db688110954debd1f525eea99e5c returned 9 PASS / 0 / 0 (docs/planning/reviews/2026-11-09_S1r1_phase2_r2_exact_commit_review.md).
  - The packet is docs/planning/work/_coordinator/S1r1-phase2-r2-approval.md.
- **Question as presented (abridged).** "Approve ONE second S1r1 phase-2 run (r2)? … One push of a NEW private branch, codex/spike-s1r1-linux-r2, at workflow commit 1ace9579. It checks out exact source de6df3f9 … One ubuntu-24.04 job, attempt 1 only, 30-minute timeout … Cost: planning ceiling USD 0.25 (modelled 0.217), from USD 0.988 remaining … Same pre-push rechecks and scoped STOP-PAID release. No retry."
- **Selected option.** *"Approve this one run"*: "Recommended. Authorizes exactly one coordinator push of codex/spike-s1r1-linux-r2 at 1ace9579 (checking out de6df3f9), plus a STOP-PAID release scoped to that run. If any recheck fails, nothing is pushed. No rerun, retry, branch re-creation or other paid action."
- **What is authorized.** The coordinator may push exactly `refs/heads/codex/spike-s1r1-linux-r2` at 1ace9579d9c4db688110954debd1f525eea99e5c once, after every pre-push recheck passes. STOP-PAID is released for that run only and is restored right after the run completes and its artifact is retrieved.
- **What is not.** No rerun or retry, no deleting or re-creating either branch, no further push, and no other paid action. The post-run attribution rule from the v10 review applies.
- **Consequences.** The coordinator logs the actual list-price cost and verifies:
  - exactly one run, with head_sha 1ace9579, event push and attempt 1;
  - the artifact hashes;
  - the exported workflowSha and sourceSha;
  - the image line in the set-up log.

  Unit finalization, peer, freeze, a fresh acceptance review and an exact-once register merge then precede closing S1r1.

**Addendum 2026-11-10 — close S1r1 on the current evidence** (one interactive question in the Claude Code session; transcript receipt 2026-11-10T06:12:20Z; recorded_at 2026-11-10T06:13:39Z).
- **Context.**
  - The second run (42716521294) is valid. The finalization is frozen (checkpoint a2157fe4…).
  - A fresh, read-only, verified acceptance review returned 6 PASS / 2 PARTIAL / 0 FAIL, accept YES (docs/planning/reviews/2026-11-10_S1r1_acceptance_review.md).
  - The core Landlock filesystem and TCP denial cells were not scorable. Every Landlock cell running Node exited before its operation, because Node could not read /etc/ssl/openssl.cnf under the launcher's grants.
  - The reviewer's view was that a corrected third run would add measured cells but would not change X4's duties.
- **Question as presented (abridged).** "S1r1 (the Linux runner leg) is frozen, and a fresh acceptance review says accept (6 PASS / 2 PARTIAL / 0 FAIL). But its headline cells went unmeasured … So 0 of 155 filesystem/TCP denial cells could be scored. What it did measure on the recorded image … Close S1r1 now, or prepare a corrected third run first?" The two options were "Close now, gap to X4" (recommended) and "Prepare a corrected third run" on a new branch, through the same review, exact-commit and approval path, with a USD 0.25 ceiling.
- **Selected option.** *"Close now, gap to X4 (Recommended)"*: "I merge the proposals once and close S1r1. X4 gets the unmeasured Landlock cells (OBS-S1r1-001) and the Q22-1 condition; it must plan a Linux live leg or a Linux helper ADR. Why: the launcher was the image's Python, not a Heniochos helper, and the image rotates weekly. So even a clean third run can't meet Q22-1 or stand as C0 live evidence. The reviewer agrees it wouldn't change X4's duties. X4 starts next."
- **Interpretation.**
  - S1r1 closes on the evidence as it stands, after the exact-once register merge. No third run is prepared or approved, no branch is created, and STOP-PAID stays in place. The three consumed spike branches are never pushed or re-created.
  - X4 owns the unmeasured Landlock filesystem, TCP, socket and D-Bus cells for a Node workload (OBS-S1r1-001). That includes the lessons that a Node runtime's start-up reads must be granted and that the D-Bus control needs a destination.
  - X4 also owns the Q22-1 condition: "Linux enforcement from Node must be shown by X4's runner evidence, or A adds a Linux helper ADR". X4 either plans a Linux live leg or records a Linux helper ADR. Any runner execution X4 proposes needs its own scope and operator approval under Q-44.
  - The 2026-11-09 platform-surface ruling stays scoped to S1r1's runs. A later hosted-runner measurement may cite it, but needs its own ruling if it differs.
  - Windows is unchanged and stays an observation obligation.
- **Consequences.** The proposals are merged once, and the reviewer's errata are recorded as the coordinator qualification FND-S1r1-007. S1r1 is closed, X4 loses its S1r1 wait, and X4 becomes ready.

## Q-45 — Positioning corrections to the landscape from P12

**Ruling** (received between 2026-10-21T22:04:22Z and 2026-10-21T22:09:35Z, in two prompts, with no clock read at receipt; recorded_at 2026-10-21T22:09:35Z).
- **Question as presented.** "Proposed Q-45 (from P12 F19, reworded per its spot-check): one more dated landscape addendum? (a) The landscape's list of hosts is incomplete (Qwen Code, Letta Code, MAF and the AI SDK also host third-party harnesses), and hosting differentiates only when governed. (b) Default-on OS isolation is not Codex-only (Zed's terminal tool sandboxes by default at its probe pin, unreleased). (c) The §4 overlap matrix is superseded by P12's verified matrix (with Omnigent's host cell at ◐). (d) §4's 'not TS or closed SaaS' qualifier fails for Mastra. (e) §5.2 item 4, 'TypeScript lacks an open, complete option', holds only for the conjunction. Items (b)–(e) passed the spot-check; (a) is the corrected wording."
- **Selected option.** *"Dated addendum now"*: "Recommended; same as Q-36, Q-37 and Q-39. One dated addendum for (a)–(e), original text kept, with the spot-check status stated."
- **Consequences.** One dated addendum appended to `docs/0_landscape_and_scope.md`. FND-P12-019 is superseded as `accept`.

## Q-46 — Runtime support tiers (from L1)

**Ruling** (received between 2026-10-22T02:31:01Z and 2026-10-22T02:32:15Z, with no clock read at receipt; recorded_at 2026-10-22T02:32:15Z).
- **Question as presented.** "Q-46 (from L1): which JavaScript runtimes does Heniochos support, and at which tier? Evidence (L1, spot-checked): Node 22.8 ms vs Bun 4.9 ms vs Deno in between for a trivial start-up; node:sqlite is unflagged in Node 24.22 and 26.12 and commits about 2x faster than Bun's binding on macOS (Bun uses Apple's system SQLite); Bun has a built-in PTY and the smallest single binary, but its own compatibility page marks Node APIs Heniochos would rely on as partial; Node is Tier 1 on Windows."
- **Selected option.** *"Node LTS + portable core"*: "Recommended. Node LTS is the reference runtime (v26 from 2026-10-28; v24 as the floor until 2028-04-30). Core parts use only node: APIs. Bun and Deno get conformance runs at C1, with no C0 promise."
- **Interpretation.** Node LTS is the C0 reference runtime; core parts use only `node:` APIs so they stay portable; Bun and Deno conformance runs are C1. This refines Q-3 (TS-first) and feeds the X3 language/runtime ADR.
- **Consequences.** REQ-PLAT-100, -101 and -104 stand as proposed. L3, L5, L7 and U1 design to Node LTS. X3 records the runtime ADR with L1's refresh conditions.

## Q-47 — Security releases and the 7-day release-age floor (from L1)

**Ruling** (received between 2026-10-22T02:31:01Z and 2026-10-22T02:32:15Z, with no clock read at receipt; recorded_at 2026-10-22T02:32:15Z).
- **Question as presented.** "Q-47 (from L1): Q-6's working hypothesis is a 7-day release-age floor for dependencies. Applied as written, it held back Node v24.22.1 and v26.12.1, both security releases. pnpm and Bun can enforce such a floor, but neither does by default. Should security releases be exempt? (L3 owns the detailed policy once the direction is set.)"
- **Selected option.** *"Exempt after review"*: "Recommended. Releases flagged as security fixes (of the runtime, or of a dependency with a published advisory) may skip the floor after a recorded review: the advisory, the release notes and a checksum or provenance check, noted in the dependency record."
- **Interpretation.** Q-6's 7-day floor stands, with one exception: a release flagged as a security fix (runtime, or a dependency with a published advisory) may be adopted earlier after a recorded review of the advisory, the release notes and a checksum or provenance check. L3 turns this into the concrete dependency policy and its CI check. For this program's own spikes, the same exception applies.
- **Consequences.** REQ-PLAT-105 and -112 are worded with the exception; L3 owns the policy text.

## Q-48 — Default encryption of captured run content (from R2)

**Ruling** (received just before 2026-10-23T01:23:27Z, with no clock read at receipt; recorded_at 2026-10-23T01:23:27Z).
- **Question as presented.** "Q-48 (from R2): Should captured run content (prompts, tool inputs/outputs, model responses) be encrypted by default from C0, with per-conversation keys in a separate local keystore so deleting a conversation = destroying its key? R2 measured ~0.1 ms per commit; NIST SP 800-88r2 (citing ISO/IEC 27040) counts crypto-erase only for data never stored in plaintext, so plaintext written at C0 could never be crypto-erased later. Costs: losing the keystore loses the content; backups must handle it separately; plaintext export needs an explicit opt-in."
- **Selected option.** *"Yes, from C0"*: "R2's design as written (REQ-RUN-220). The C0 fixture must use a separate keystore with zeroization (the spot-check found the spike's erasure was logical only)."
- **Interpretation.** Captured content is encrypted under its erasure scope's data key from its first write at C0, and plaintext captured content is never stored; erasure is key destruction plus ciphertext deletion. Keys live in a keystore separate from the stores they protect, and the C0 erasure fixture destroys and zeroizes keys there rather than clearing a column in the measured store (FND-R2-025). Plaintext export is an explicit, recorded opt-in.
- **Consequences.** REQ-RUN-220 stands as adopted direction (still dispositioned at synthesis). S4 and L6 own key custody, backup treatment of the keystore and who may read content (with the authority note's F18: reading or exporting captured content is a principal's action decided by authority); L7 builds the erasure fixture; the legal sufficiency of crypto-erasure stays with L6 (R2 open question 2).

## Q-49 — Gemini credential for the remaining hosting legs (from H1)

**Ruling** (received just before 2026-10-23T01:23:27Z, with no clock read at receipt; recorded_at 2026-10-23T01:23:27Z).
- **Question as presented.** "Q-49 (from H1): Obtain a Gemini API credential (possibly a new Google account, so Q-17 approval) so the Gemini CLI hosting leg, an Antigravity session leg and R3's interactive Gemini checkpoint leg can run? None blocks a ready unit; they stay as observation obligations (S2, H3) otherwise."
- **Selected option.** *"No, keep as obligations"*: "H1's recommendation. Gemini is not a first-class participant under G1 (Q-10); revisit if a later unit needs it."
- **Interpretation.** No Gemini credential is obtained and no account is opened. The Gemini CLI part of the hosted-credential obligation, the Antigravity session leg and the interactive Gemini checkpoint leg stay open observation obligations under their current owners (S2 and H3); a later unit that needs them raises a new §Q row.
- **Consequences.** Q-24 is unchanged (Anthropic, OpenAI, OpenRouter, E2B). Gemini stays outside the C1 first-class hosting set fixed by Q-10.

## Q-50 — Build-round budget for C1 experiments (from E2)

**Ruling** (received just before 2026-10-23T01:23:27Z, with no clock read at receipt; recorded_at 2026-10-23T01:23:27Z).
- **Question as presented.** "Q-50 (from E2): Fund a build-round budget of about USD 1,000 (cheap-tier list prices, outside the Q-17 USD 150 research cap) for the C1 experiments E2 designed (the compaction comparison's pilot ~USD 39 and main run ~USD 394, plus the sized obligation designs, ~USD 540)? Nothing in the specification program spends it."
- **Selected option.** *"Defer to X4"*: "Decide when X4 plans the C1 live rounds; the spec records the designs and cost estimates now."
- **Interpretation.** No build-round budget is approved now. The specification records E2's experiment designs and cost estimates; X4, when it plans the live-verified core and the C1 rounds, presents the budget question again with its plan. The Q-17 research cap is unchanged and nothing in this program spends against the estimate.
- **Consequences.** X4 owns a follow-up budget question; E2's obligation designs stay open under their owners.

**Addendum 2026-11-10 — re-presented by X4: pilots only at C1** (one interactive round in the Claude Code session, together with the three new X4 rows below; transcript receipt 2026-11-10T14:29:40Z; recorded_at 2026-11-10T14:32:24Z).
- **Context.** The accepted tier ladder (X4) and its accepted readout repair (X4r1, review 5 PASS / 3 PARTIAL / 0 FAIL, docs/planning/reviews/2026-11-10_X4r1_acceptance.md) re-presented Q-50 as X4-Q4. Re-checked against E2, the C1 cost is about USD 947 expected: the S-d pilot (about 39), the S-d confirmatory run (about 394) and E2 §8's C1 obligation designs (about 514). Two §8 rows are not C1 experiments (OBS-S3-003 is round 1, funded by Q-57; OBS-K4-008 is C2).
- **Question as presented (abridged).** "X4-Q4, Q-50 re-presented: a build-round budget for E2's C1 experiments, outside the Q-17 research cap. It is about USD 947 expected at list prices, mostly cheap tier … Ceilings are higher (the S-d confirmatory run could reach about USD 2,184), so a cap means truncating at the cap. Money is released per experiment after its pilot, and only after round 1 exits. Round 2's other live cells are a separate, later budget question. Fund it?" Options: a cap of about USD 950 (recommended), a cap of about USD 200, pilots only at C1, or decide at round 2. Coordinator presentation conditions from the repair review were applied: expected cost against ceiling, the cap read as truncation, and the statement that it is outside the Q-17 cap.
- **Selected option.** *"Pilots only at C1"*: "Confirmatory experiments move to C2. T3's value claim stays untested longer."
- **Interpretation.**
  - At C1, build-round spend is authorized only for pilot runs of E2's experiments, outside the Q-17 research cap. That means the S-d compaction pilot (about USD 39 expected) and the pilot stages of E2 §8's C1 obligation designs where E2 defines one.
  - Every confirmatory run, including the S-d confirmatory run (about USD 394), moves to C2. No confirmatory or value claim for T3 is made at C1.
  - No dollar ceiling was fixed by this answer. O6 states the pilot budget figure from E2's pilot designs in round 2's funded scope, and presents it to the operator with the round-2 budget question. Spending waits for round-1 exit and that figure.
  - Q22-9 A's staged evaluation ladder is unchanged in kind. Its C1 matched-budget experiments run as pilots, with confirmatory statistics at C2 (OBS-X3-002 and OBS-E2-001/002 stay open).
- **Consequences.** REQ-EVAL-235, -236, -250 and -252 (the confirmatory parts) and T3's value readout move to C2. O1 and O6 record the pilot-only C1 scope. Q-51 was not re-presented, because E2B remains the only C1 remote backend. Nothing is spent in the specification program.

## Q-51 — A second remote-sandbox account and a local microVM runtime (from S2)

Pending. Proposed by S2 (`docs/design/S2_remote_sandbox_manifest.md`, Open questions, proposed §Q row), presented at the S2 checkpoint on 2026-10-26. Question: open one more remote-sandbox free-tier account (Modal, Vercel or Daytona) and allow installing a local microVM runtime (microsandbox or Docker `sbx`) on this host for the C1 conformance legs? Options as proposed: (a) no, keep OBS-S2-001 and OBS-S2-004 as obligations until X4 plans the C1 rounds; (b) one account now; (c) an account and the local runtime now. S2 recommends (a): E2B covers the C1 remote path and nothing in the specification blocks on a second backend; the acceptance spot-check confirmed that no C0 requirement needs either. A new account needs operator approval under Q-17. No answer is pre-filled.

**Ruling** (received just before 2026-10-26T17:43:52Z, through an interactive question, with no clock read at receipt; recorded_at 2026-10-26T17:45:00Z).
- **Selected option.** *"No, defer to X4"*: "Keep OBS-S2-001 and OBS-S2-004 as obligations until X4 plans the C1 rounds. E2B covers the remote path, and the spot-check confirmed no C0 requirement needs either."
- **Interpretation.** No second remote-sandbox account is opened and no local microVM runtime is installed. OBS-S2-001 and OBS-S2-004 stay open under their owners; X4 re-presents the question with its C1 live-round plan if a second backend is needed.
- **Consequences.** Q-17 is unchanged; REQ-SEC-530's live-executed layer for other backends waits for X4.

## Q-53 — Codex session operating mode (worker launcher, permissions, housekeeping)

**Ruling** (received just before 2026-10-26T17:43:52Z, through two interactive question rounds, with no clock read at receipt; recorded_at 2026-10-26T17:45:00Z). Codex facts checked first, shortly before the questions were asked: the Codex CLI on this Mac is `/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex` 0.163.0-alpha.11.2 (not on PATH); `~/.codex/config.toml` sets `model = "gpt-6-astra"` and `model_reasoning_effort = "xhigh"`; the `multi_agent` feature is stable and enabled; `codex exec` offers `-m`, `-c`, `-s read-only|workspace-write|danger-full-access`, `-C`, `--add-dir`, `--json` and `-o`.
- **Worker launcher — selected option.** *"Native sub-agents"*: "Use Codex's built-in multi_agent sub-agents from the coordinator session, like Devin's subagent_general. No nested sandbox problems. The coordinator first confirms each sub-agent gets a fresh context on gpt-6-astra xhigh; if not, it falls back to codex exec."
- **Permissions — selected option.** *"Full access, rules-bound"*: "Same as this Devin session: danger-full-access for the coordinator and workers, kept safe by the program rules (write-only paths, no commits, no secrets, Docker cleanup, budget pre-flights). Least friction; Docker spikes work."
- **OBS-A2-004 — selected option.** *"Re-own to X4, open"*: "S2 is done and no E2B paid leg is planned before the build rounds; move the obligation to X4, which plans the C1 live rounds, and keep it open."
- **Docker build cache — selected option.** *"Leave it"*: "Harmless; reclaim later yourself if disk gets tight. No program context ever runs a prune."
- **Helper scripts — selected option.** *"Promote to tools"*: "Copy them into docs/planning/tools/coordinator/ (tracked, with a short README and repo-relative paths), so any future session or machine has them; the hand-off prompt points there."
- **Interpretation.** Workers, spot-checkers and reviewers are Codex native sub-agents spawned by the coordinator, each a fresh context on gpt-6-astra at xhigh (Q-52), at most two live (Q-18); if a sub-agent cannot be confirmed to start with a fresh context on that model, the fallback is a separate `codex exec -m gpt-6-astra -c model_reasoning_effort="xhigh"` process with its prompt and log in the WIP path. The coordinator and workers run with full access (no Codex sandbox) and are bound by AGENTS.md and the program rules instead: workers write only their own paths and never commit or push; nothing prunes Docker; secrets never leave `.env`. OBS-A2-004 is re-owned to X4 and stays open. The BuildKit cache entry from E3 stays. The coordinator helpers are tracked tooling.
- **Consequences.** OBS-A2-004 gets a superseding row (owner X4). `docs/planning/tools/coordinator/` holds rows, order, csvcheck, landcheck, merge and regcheck with a README; AGENTS.md lists them. The hand-off record's final resume prompt (§10) reflects these rulings.

## Q-52 — Model for the Codex session (amends Q-38)

**Ruling** (received just before 2026-10-26T17:34:57Z, with no clock read at receipt; recorded_at 2026-10-26T17:36:00Z).
- **Context.** The program paused for a move from Devin Desktop to a fresh Codex session. Q-38 fixes Claude Opus 5.5 (1M) at XHigh for every program context, with workers launched as Devin `subagent_general`, which a Codex session cannot do literally. The hand-off record raised this as a required amendment.
- **Operator statement (paraphrased, per Q-16).** The program will use GPT-6 Astra at Extra High reasoning effort in place of Claude Opus 5.5 at XHigh.
- **Interpretation.** From the Codex session on, the coordinator, every worker, every spot-checker, reviewer and audit runs on GPT-6 Astra at Extra High. Everything else in Q-38 and Q-18 stands: each worker and each spot-checker is a separate fresh context on that model, at most two live; read-only subagents or processes get an explicit read-only instruction; no router-chosen or lower-tier model is used for program contexts. Units accepted before this ruling (on Opus 5.5) are not re-run; their spot-checks stand (Q-38's no-re-verification rule carries over).
- **Consequences.** AGENTS.md, RESUME.md and the ledger's model note name GPT-6 Astra Extra High. The Codex coordinator confirms with the operator, before its first dispatch, how fresh-context workers are launched in Codex (verified from Codex's own help, not assumed) and which sandbox, network and approval mode workers may use; dispatch lines record the model.

## Scope-exclusion contract

No exclusion is authorized. Mechanics: meta-plan §9.5.


## Q-52 / Q-53 — 2026-11-02 Devin handoff addendum

**Operator direction** (received in the current Codex chat before 2026-11-02T17:10:46Z; exact receipt clock was not captured; recorded_at 2026-11-02T17:10:46Z).
- **Statement, paraphrased under Q-16.** The operator anticipates a token limit and requests an exact resume prompt for a fresh Devin session using Claude Opus 5.5 at xhigh.
- **Effective boundary.** The next Devin coordinator uses Claude Opus 5.5 xhigh, returning to the Q-38 model/effort. Every fresh worker, spot-checker, reviewer and audit launched from that session uses the same model/effort in a separate fresh context. This supersedes the Astra-only and Codex-native-launcher clauses for that next Devin session; it does not retroactively change historical runtime metadata. Verify the actual Devin launcher and model before dispatch, without a router-selected or lower-tier substitution. Current Codex preparation remains on verified Astra xhigh. Full-access, rules-bound operation and the maximum of two live unit workers/reviewers remain.
- **Preserved authority.** Previously accepted units are not rerun merely because the model changes. The request does not approve the pending Linux workflow, paid execution, new accounts, publication, main-branch work or implementation. It is not an instruction to pause: projectStatus remains IN_PROGRESS and pauseRequested remains false. The scenario attempt encountered model capacity and is recorded abandoned, with a recoverable unaccepted draft and the same requirement allocation.
- **Handoff.** Read docs/planning/reviews/2026-11-02_devin_handoff.md and the accompanying exact resume prompt; revalidate live state before recovery.

**Devin session opening direction** (received at the opening of the Devin session, first log line 2026-11-02T17:11:05Z; exact receipt clock not captured; recorded_at 2026-11-02T17:33:55Z).
- **Statement, paraphrased under Q-16.** Resume on program/wave-1 following the exact resume prompt and handoff. Use Claude Opus 5.5 at xhigh for the coordinator and every fresh worker and reviewer; the transition is already authorized. The coordinator may judge that some kinds of sub-agent do not need xhigh effort and adjust, but every context stays on Claude Opus 5.5. Recover X2 on its existing block, preserving accepted work and pending approvals, and continue toward X3 and the Q-22 gate.
- **Launcher facts checked** (2026-11-02T17:29Z–17:31:58Z; record `docs/planning/work/_coordinator/X2-devin-launcher-probe.json`, gitignored). Devin's `run_subagent` takes a profile, not a model. `subagent_general` inherits the parent model. `subagent_explore` and custom profiles without a `model:` field use the router-selected default subagent model. A trivial read-only `subagent_general` probe's two assistant messages carry `generation_model: claude-opus-5-5-xhigh` in the launcher's session record, the same as the coordinator. The probe's own prompt names no model and shows a reasoning-effort value of 40, so that self-report is recorded but not relied on. Devin subagents cannot spawn subagents by default.
- **Interpretation.** Every program context in this session (worker, internal peer, spot-checker, reviewer, audit) is a fresh `subagent_general` context on inherited Claude Opus 5.5 XHigh. The coordinator does not lower effort for any type: the only way would be a custom profile whose `model:` resolves through a family alias or router, and that cannot be verified to stay on Opus 5.5. Workers cannot fan out themselves. The coordinator launches any read-only peer a worker requests as a separate fresh context and resumes the worker with its exact report. Historical Astra runtime metadata is unchanged.
- **Consequences.** No new approval of any kind: the Linux workflow, paid execution, accounts, publication and the Q-22/Q-23 gates stay as they were. projectStatus remains IN_PROGRESS and pauseRequested remains false.

## Q-52 / Q-53 — 2026-11-03 pause and next-session addendum

**Operator direction** (received in the Devin session just before 2026-11-03T00:52:48Z; exact receipt clock not captured; recorded_at 2026-11-03T00:52:48Z).
- **Statement, paraphrased under Q-16.** Wrap up whatever is in progress and come to a clean, robust pause. Then write exact resume prompts for a fresh Claude Code session and a fresh Codex session, drafted separately, carefully and rigorously, because the operator is not sure which tool will be used to resume.
- **Interpretation.** This is an operator-requested pause: projectStatus PAUSED and pauseRequested true.
  - The live risk-refresh worker could not be cancelled through a tool, so the coordinator let it reach its own Phase-1 stop before pausing. That stop is an unfrozen candidate with no peer run.
  - The candidate's exact bytes are archived, and the unit stays in progress for recovery on the same block.
  - No new work was started after the request.
  - Starting a fresh session with one of the saved prompts is the operator's instruction to resume. That coordinator sets projectStatus IN_PROGRESS and pauseRequested false.
- **Per-tool model clauses (coordinator-drafted; confirmed by the operator's use of the matching prompt).**
  - **Claude Code:** Claude Opus 5.5 at xhigh for the coordinator and every fresh worker, peer, spot-checker, reviewer and audit. This continues the Q-38 line and this session's direction. Each context's model and effort are verified from Claude Code's own transcript records.
  - **Codex:** Codex does not run Claude models, so GPT-6 Astra at xhigh applies under the standing Q-52/Q-53 rulings: native sub-agents, with `codex exec` as the fallback. Model and effort are verified from native runtime metadata.
  - A different model instruction from the operator at resume supersedes the matching clause, and is recorded as a further addendum before any dispatch.
  - Previously accepted units are never rerun merely because the model or tool changes.
- **Preserved authority.** No pending approval is answered by this direction: the Linux inventory workflow, paid execution, accounts, publication, main-branch work, decomposition and implementation all remain unapproved. Q-23 remains pending at O5.
- **Handoff.** docs/planning/reviews/2026-11-03_pause_handoff.md, with the two prompts 2026-11-03_claude_code_resume_prompt.txt and 2026-11-03_codex_resume_prompt.txt.

## Q-52 / Q-53 — 2026-11-04 Claude Code resume addendum

**Operator direction** (received at the opening of this Claude Code session; first transcript entry 2026-11-04T05:53:47Z; exact receipt clock not captured; recorded_at 2026-11-04T05:58:58Z).
- **Statement, paraphrased under Q-16.** Resume the program on program/wave-1 by following the saved Claude Code resume prompt in full and then its pause checkpoint; starting this session lifts the 2026-11-03 pause. Use Claude Opus 5.5 at xhigh for the coordinator and every fresh worker, peer and reviewer, verifying each context from Claude Code's transcript records. Revalidate live state before acting, recover the risk and landscape refresh on its existing REQ-ARCH-1100–1199 block, and continue through the program's actual gates.
- **Interpretation.** The pause is lifted: projectStatus IN_PROGRESS and pauseRequested false. The model instruction matches the Claude Code clause of the 2026-11-03 addendum, so no clause is superseded. Program contexts are Claude Code general-purpose subagents launched with explicit Opus model and xhigh effort; each is verified from its own subagent transcript (`message.model` claude-opus-5-5, `effort` xhigh on every assistant entry) before it is relied on, and a context that cannot be verified is not substituted but returned to the operator. The coordinator launches any read-only peer a worker requests, under the two-phase protocol already in the risk-refresh dispatch.
- **Preserved authority.** No pending approval is answered by this direction: the Linux inventory workflow, paid execution, accounts, installs, Docker repair or prune, publication, main-branch work, merges, decomposition and implementation all remain unapproved. Q-23 remains pending at O5. Earlier accepted units are not rerun because the tool changed.

## Q-54 — macOS evidence for the Q-43 re-check (from X5)

Pending. Proposed by X5 (`docs/research/X5_risks_landscape_delta.md`, Open questions 1, proposed §Q row X5-Q1), presented at the X5 acceptance on 2026-11-04. Question: how should evidence on current macOS releases be obtained before C0 claims macOS enforcement? S1 measured `sandbox-exec` only on macOS 14.4. macOS 15, 26 and 27 all shipped before that measurement and before the Q-43 ruling, and none has been probed; only point release 27.2 (2026-10-26) is newer than the ruling (acceptance qualification FND-X5-018). Options as proposed: (A, recommended) keep OBS-S1-003 open with X4 and name only probed releases in the C0 support statement; (B) approve a bounded way to obtain a current-macOS host now (a host upgrade, or hosted macOS runner minutes logged at list price under Q-26), so X4 can probe before C0 acceptance; (C, not offered: reopens Q-43) no re-check until Apple announces removal. No answer is pre-filled.

**Ruling** (received in one interactive round with Q-55 and the runner inventory question; clock read immediately after receipt 2026-11-04T08:55:30Z; recorded_at 2026-11-04T08:56:26Z).
- **Question as presented.** "Q-54 (from X5): Heniochos's C0 macOS sandbox relies on Apple's deprecated sandbox-exec, which S1 has measured working only on macOS 14.4 (this Mac). macOS 15, 26 and 27 had all shipped before that measurement and before the Q-43 'accept with re-check' ruling, and none has been probed. Only point release 27.2 (2026-10-26) is newer than the ruling. How should evidence for current macOS be obtained before C0 claims macOS enforcement?"
- **Selected option.** *"Keep C0 claim narrow (Recommended)"*: "The re-check obligation stays open with X4. C0's macOS support statement names only releases on which the S1 probes passed (today 14.4); any other major is a declared, unverified tier until probed. X4's live-core plan names the host it will use. No purchase, install or host change now."
- **Interpretation.** OBS-S1-003 stays open with X4. REQ-ARCH-1104 governs the C0 support statement: it names each macOS release on which the S1 probe set passed, and every unprobed major is a declared, unverified tier. No host upgrade, hosted macOS minutes, account or install is approved. Q-43 is unchanged.
- **Consequences.** X4 names the macOS host for the live core and keeps the claim narrow unless a later, separately approved probe runs. FND-X5-005 and its acceptance qualification carry the corrected chronology.

## Q-55 — An upstream OpenTelemetry GenAI cost attribute (from X5)

Pending. Proposed by X5 (Open questions 2, proposed §Q row X5-Q2; T1 OQ9), presented at the X5 acceptance on 2026-11-04. Question: should Heniochos propose a cost attribute to the OpenTelemetry GenAI conventions? The registry at `633cbb060b16` defines content-reference attributes but no cost attribute. Options as proposed: (A, recommended) no upstream proposal now, cost stays in a Heniochos namespace and O1 adopts upstream names if they land; (B) authorize one upstream issue or proposal, drafted by a later unit and reviewed by the operator before it is sent (an external publication); (C) drop cost from OTel export and keep it in the ledger only, which changes the accepted T1 mapping. No answer is pre-filled.

**Ruling** (received in the same round as Q-54; clock read immediately after receipt 2026-11-04T08:55:30Z; recorded_at 2026-11-04T08:56:26Z).
- **Question as presented.** "Q-55 (from X5): The OpenTelemetry GenAI conventions (pinned at 633cbb060b16) still define no cost attribute, though they now define content-reference attributes that the T1 mapping can adopt. Should Heniochos propose a cost attribute upstream? A proposal would be an external publication of program work."
- **Selected option.** *"No proposal now (Recommended)"*: "Cost stays in a Heniochos-namespaced attribute in the T1 mapping. O1 adopts upstream names if they land, under the re-pin rule (REQ-ARCH-1101/1102). Nothing is published."
- **Interpretation.** No upstream issue or proposal is drafted or sent. Cost export stays in a Heniochos namespace; content references use the pinned `gen_ai.*_ref` attributes where defined (REQ-ARCH-1102). O1 re-pins and adopts upstream cost names only if they land, recording the re-pin. T1 OQ9 is answered for spec 1.
- **Consequences.** No external publication. The accepted T1 export mapping keeps cost.

## Q-52 / Q-53 — 2026-11-04 pause and Codex next-session addendum

**Operator direction** (received in the Claude Code session while the coordinator was preparing the runner-only Linux completion recovery; exact receipt clock not captured; recorded_at 2026-11-04T09:08:05Z).
- **Statement, paraphrased under Q-16.** Wrap up the work in flight and pause the run safely. The program will resume in a completely fresh Codex agent session on GPT-6 Astra at Extra High effort, in place of Claude Opus 5.5 at xhigh. After pausing, give the exact bootstrap and resume prompt for that fresh Codex session, so that it picks up safely and robustly where this session left off.
- **Interpretation.** This is an operator-requested pause: projectStatus PAUSED and pauseRequested true.
  - No context was live when the request arrived, so nothing was cancelled.
  - The runner-only Linux completion recovery had been prepared but not launched. Its preparation is preserved, and it is dispatched by the next coordinator.
  - For the next session, the model is GPT-6 Astra at xhigh, under the standing Q-52/Q-53 Codex rulings: native sub-agents with `fork_turns=none`, `codex exec -m gpt-6-astra -c model_reasoning_effort="xhigh"` as the fallback, and each context verified from native runtime metadata. This supersedes the Claude Code clause of the 2026-11-04 resume addendum from the next session onward. Historical runtime metadata is unchanged.
  - Starting a fresh Codex session with the saved prompt is the operator's instruction to resume. That coordinator sets projectStatus IN_PROGRESS and pauseRequested false.
  - Previously accepted units are never rerun merely because the model or tool changes.
- **Preserved authority.** No pending approval is answered by this direction. Phase 2 of the runner-only Linux completion, any rerun, paid execution, accounts, installs, Docker repair or prune, publication, main-branch work, merges, decomposition and implementation all remain unapproved. Q-23 remains pending at O5.
- **Handoff.** docs/planning/reviews/2026-11-04_pause_handoff.md, with the prompt docs/planning/reviews/2026-11-04_codex_resume_prompt.txt.

## Q-52 / Q-53 — 2026-11-05 Codex resume and High default addendum

**Operator direction** (received in the opening Codex turn, native turn timestamp 2026-11-05T14:59:10.620Z; recorded_at 2026-11-05T15:06:39Z).
- **Statement, paraphrased under Q-16.** Resume from the exact 2026-11-04 prompt and checkpoint on program/wave-1, recover the runner-only Linux completion on its existing block as preparation only, and continue through the actual gates. The operator's later instruction in the same message changes GPT-6 Astra from Extra High to High and requests High as the default going forward, with higher efforts reserved, if used, for exceptional judgment tasks.
- **Interpretation.** Starting this session lifts the pause. GPT-6 Astra at explicit `high` is now the default for the coordinator and every fresh worker, peer, spot-checker, reviewer and audit. This supersedes the earlier `xhigh` mandate for new contexts, including the opening prompt's earlier wording; it does not rewrite historical metadata or rerun accepted work. No program-specific comparative evidence has been established to justify routine escalation. High applies to the upcoming Linux source-preparation worker and its independent source and exact-commit reviews.
- **Higher-effort policy.** The operator's tentative examples are not recorded as blanket permission for Extra High or Ultra. Any proposed exception needs a concrete reason and an explicit settled direction before launch; neither is used by default. This leaves the operator's requested discussion of exceptional uses open without delaying authorized High work.
- **Launcher and verification.** Native sub-agents use `fork_turns=none`, explicit model `gpt-6-astra` and effort `high`. The fallback is a fresh `codex exec` context with those explicit values. Each context must be independently verified from native runtime metadata for model, effort, danger-full-access and approval never; failure to verify stops dispatch and returns to the operator. At most two live unit workers/reviewers. Read-only peers receive explicit read-only/no-secrets instructions. Coordinator verification is retained under the coordinator WIP; config agrees and CLI is 0.164.0-alpha.11.1.
- **Preserved authority.** Separate phase-2 approval remains required for the runner-only Linux completion, after source and exact-commit review. No paid execution, retry, accounts, installs, Docker repair or prune, publication, main push or merge, decomposition or implementation is authorized. Q-23 remains pending.

## Q-52 / Q-53 — 2026-11-05 operator-requested pause

**Operator direction** (native receipt 2026-11-05T16:50:27.663Z; recorded_at 2026-11-05T17:03:54Z).
- **Statement, paraphrased under Q-16.** Finish the work currently in progress, then pause at a safe checkpoint.
- **Interpretation.** Complete only the active runner-only Linux preparation worker’s packet, static checks and freeze, then preserve/verify it and pause. Do not start the waiting independent reviewer or any new program work. The worker stopped at the v6 checkpoint; no context was cancelled, no final unit acceptance occurred, and projectStatus is PAUSED with pauseRequested true.
- **Model.** The explicit GPT-6 Astra High default from the earlier addendum remains in force for every fresh context. Native verification, fork_turns=none and all ownership/access limits remain. No Extra High or Ultra exception was used.
- **Preserved authority.** No content acquisition, verifier installation, paid execution, workflow push, retry, account, publication, main push/merge, decomposition or implementation is approved. The finite content-inspection proposal is unreviewed and unapproved. Phase 2 still needs technically admitted source, exact C/W review and its separate focused operator approval. No gate is answered by pausing; Q-23 remains pending.
- **Resume.** Resume only on explicit operator instruction. Read docs/planning/reviews/2026-11-05_pause_handoff.md; an optional fresh-Codex prompt is saved at docs/planning/reviews/2026-11-05_codex_resume_prompt.txt. The next technical step is independent review of frozen v6, not execution or immediate release-commit construction.

## Q-52 / Q-53 — 2026-11-09 Devin resume addendum (XHigh exception)

**Operator direction** (received at the opening of this Devin session, session record start 2026-11-09T16:21:51Z; exact receipt clock not captured; recorded_at 2026-11-09T16:29:54Z).
- **Statement, paraphrased under Q-16.** Resume as coordinator on program/wave-1; this lifts the 2026-11-05 pause. Use Claude Opus 5.5 at High for the coordinator and every fresh worker, internal peer, spot-checker, reviewer and audit, in place of the Astra High and Codex-launcher clauses of the 2026-11-05 prompt, for this session only, and record that before any dispatch. Use no XHigh unless the operator directs it for a named context. Launch program contexts only as `subagent_general`; verify every assistant node of every launched context in the launcher record against the coordinator's own slug, and stop and ask if that fails; record each verified launch in coordinator WIP. Peers go through the coordinator-mediated two-phase protocol. At most two live unit workers/reviewers. Read-only contexts get explicit no-write, no-secrets, no-execution instructions. The S1r1 network rule is met only by plain curl GET, gh api GET, git ls-remote or npm view through the shell, never by the model-mediated web tools. The immediate work is a fresh independent read-only v6 source review of S1r1, then handoff steps 4–7.
- **Verification result and question.** The launcher record shows the coordinator's own assistant nodes as `claude-opus-5-5-xhigh`, not a High slug, so inherited subagents would also run XHigh. Question as presented (2026-11-09T16:24:07Z): "My launcher record shows claude-opus-5-5-xhigh, not High, so subagents would inherit xhigh. How should I proceed?"
- **Selected option** (received 2026-11-09T16:25:50Z, launcher record node 80). *"Allow xhigh this session"*: "Explicit XHigh exception for this coordinator and the subagents it launches, recorded in the Q-52/Q-53 addendum."
- **Same round, operating environment.** *"I'll keep it off Heniochos"*: a separate disk-cleanup session on this Mac (not a program context) is kept away from `~/Heniochos`, including its gitignored WIP, snapshots, spikes and local-only material, from `~/heniochos-audits` and from the Devin session store. *"Yes, it stays idle"*: the earlier Devin coordinator session, which ran a read-only state check minutes before this session, will not write to the repository.
- **Interpretation.** For this Devin session only, the coordinator and every fresh worker, internal peer, spot-checker, reviewer and audit run on Claude Opus 5.5 XHigh, launcher slug `claude-opus-5-5-xhigh`, inherited through `subagent_general`. This is the operator's explicit XHigh exception, and it supersedes the High wording of this session's opening direction. A context whose assistant nodes do not all carry that slug is not relied on, and the coordinator returns to the operator. The trivial read-only probe `bd3a3544` was verified this way: a fresh chain whose two assistant nodes both read `claude-opus-5-5-xhigh`. Historical runtime metadata is unchanged, and accepted units are never rerun because the model or tool changed.
- **Preserved authority.** No phase-2 approval, paid execution, retry, content acquisition, verifier installation, account, Docker repair or prune, publication, main push or merge, decomposition or implementation is approved. The finite content-inspection proposal stays unreviewed and unapproved. Q-23 remains pending at O5.

## Q-52 / Q-53 — 2026-11-09 operator-requested pause

**Operator direction** (received in the Devin session after the S1r1 internal-peer return; exact receipt clock not captured; recorded_at 2026-11-09T23:50:29Z).
- **Statement, paraphrased under Q-16.** The session appears to have run out of tokens. Wrap up in-flight work in the coordinator and the subagents, reach a safe stopping point, and write a full context-bootstrap and resume prompt for a fresh Devin or Claude Code session. Also report what has been done and what remains.
- **Interpretation.** This is an operator-requested pause: projectStatus PAUSED and pauseRequested true.
  - No subagent was live. The finalization worker had stopped at PEER-READY, and the peer report is saved byte-exact.
  - The unfrozen draft is archived. The run evidence is committed.
  - The next session uses the model and effort the operator states at resume, verified from that tool's runtime record. If none is stated, it uses Claude Opus 5.5 High.
  - The XHigh exception applied to the 2026-11-09 Devin session only.
  - Starting a fresh session with the saved prompt is the instruction to resume.
- **Preserved authority.** No further run, push to a spike branch, branch re-creation, acquisition, install, account, publication, main push or merge, decomposition or implementation is approved. The close-or-third-run question for S1r1 is still to be presented. Q-23 remains pending at O5.
- **Handoff.** docs/planning/reviews/2026-11-09_pause_handoff.md, with the prompt docs/planning/reviews/2026-11-09_resume_prompt.txt.

## Q-52 / Q-53 — 2026-11-10 same-session resume

**Operator direction** (received in the same Devin session after the pause commit; exact receipt clock not captured; recorded_at 2026-11-10T04:35:25Z).
- **Statement, paraphrased under Q-16.** Resume after the interruption.
- **Interpretation.** The 2026-11-09 pause is lifted in the same Devin session (`free-servant`), so the session's recorded XHigh exception still applies: the coordinator and every fresh context run on `claude-opus-5-5-xhigh` and are verified node by node. The fresh-session resume prompt stays available for any later new session. projectStatus is IN_PROGRESS and pauseRequested is false.
- **Preserved authority.** No further run, branch push or re-creation, acquisition, install, account, publication, main push or merge, decomposition or implementation is approved. The close-or-third-run question for S1r1 is still to be presented. Q-23 remains pending.

## Q-52 / Q-53 — 2026-11-10 Claude Code resume addendum (xhigh)

**Operator direction** (received at the opening of this Claude Code session; transcript entry 2026-11-10T05:36:44Z; recorded_at 2026-11-10T05:42:34Z).
- **Statement, paraphrased under Q-16.** The operator pasted the saved 2026-11-09 resume prompt unchanged. It says to resume as coordinator on program/wave-1, which lifts the 2026-11-09 pause, and to use the model and effort stated at resume, else Claude Opus 5.5 High. The coordinator verifies its own model from this tool's runtime record and asks on a mismatch, then records the model here before any dispatch. Fresh contexts are hold-then-START general-purpose subagents with an explicit model and effort, at most two live. Peers are coordinator-mediated, and network for S1r1 goes through the shell only. The handoff's remaining work follows.
- **Verification result and question.** This session's transcript (`26b926d1…`) shows every assistant entry as `claude-opus-5-5` at effort `xhigh`. The operator had set `/effort` to xhigh immediately before the paste. Question as presented (abridged): "Your resume message names no model, so its default is Claude Opus 5.5 at High. But this session's transcript … shows model claude-opus-5-5 at effort xhigh … Which effort should the coordinator and every worker, peer and reviewer use?"
- **Selected option** (transcript receipt 2026-11-10T05:37:29Z). *"xhigh (Recommended)"*: "Treat your /effort xhigh as the stated choice. I record Opus 5.5 xhigh in the Q-52/Q-53 resume addendum and launch every subagent with model opus, effort xhigh, each verified from its transcript."
- **Interpretation.**
  - For this Claude Code session, the coordinator and every fresh worker, internal peer, spot-checker, reviewer and audit run on Claude Opus 5.5 at xhigh. This is the operator's explicit choice, and it supersedes the High default of the 2026-11-09 pause addendum for this session.
  - Program contexts are Claude Code `general-purpose` subagents launched with explicit model `opus` and effort `xhigh`, held until verified. Every assistant entry in `<session>/subagents/agent-<id>.jsonl` must read `message.model` `claude-opus-5-5` and effort `xhigh`, and its `.meta.json` must agree. A context that fails is not relied on, and the coordinator returns to the operator.
  - Workers and reviewers do not spawn agents or use WebFetch/WebSearch.
  - Historical metadata is unchanged, and accepted units are not rerun.
- **State found at resume.** The saved prompt predates later legitimate progress in the same Devin session (`free-servant`), all of it pushed:
  - its same-session resume (04:35:25Z);
  - the finalization continuation dispatch (04:38:31Z);
  - the freeze (05:01:41Z).

  That session then launched a fresh acceptance reviewer (`ca932d86`, START 05:04:12Z). It stopped at 05:11:18Z, when Devin reported its weekly usage quota exhausted. The reviewer produced no report and wrote nothing, and neither context has run since. This Claude Code session takes over as the one coordinator from the frozen checkpoint. The pause the prompt expected was already lifted, so no pause is lifted here. Under the one-coordinator rule (Q-18), the Devin session must not act as coordinator while this session coordinates.
- **Preserved authority.** No further run, push to or re-creation of a spike branch, acquisition, install, account, Docker repair or prune, publication, main push or merge, decomposition or implementation is approved. The close-or-third-run question for S1r1 is still to be presented. Q-23 remains pending at O5.


## Q-56 — Round-1 size: one spine-first round (from X4)

**Ruling** (one interactive round with Q-57, Q-58 and the Q-50 re-presentation; transcript receipt 2026-11-10T14:29:40Z; recorded_at 2026-11-10T14:32:24Z).
- **Source.** X4-Q1, as corrected by the accepted readout repair X4r1 §3.2, under the repair reviewer's mandatory conditions:
  - spine gate counts 118 / 44 / 5 / 11;
  - the smaller trim withdrawn because its membership is not established;
  - the parent's option B withdrawn as requiring Q-48 and Q-47 to be reopened.
- **Question as presented (abridged).** "Round 1 (C0) holds 920 requirements across 21 parts: about 60–85 build tickets (76 central). That is one decompose-spec round, but not small, so thesis T10 is marked weakened. Its first live gate closes 118 of the 178 \"spine\" requirements … How should the decomposition plan round 1?"
- **Selected option.** *"One spine-first round (Recommended)"*: "All 920 C0 requirements in one decompose round, built spine-first. Gate 0 closes 118 spine rows; the rest close at gate 1, on the Linux leg or not live. One planning pass; the risk is size. If decompose-spec finds overflow or more than about 85 tickets, it falls back to two rounds, a fallback recorded in advance."
- **Interpretation.**
  - Build round 1 keeps all 920 C0 requirements as placed by X4 and qualified by X4r1, decomposed in one round and built spine-first.
  - GATE-LIVE-0 closes 118 of the 178 spine rows. The seeded tamper case must be one of the gate's three cases. The other spine rows close at GATE-LIVE-1 (44), on the Linux leg only (5) or at no live gate (11).
  - The fallback recorded in advance is the two-round split (1a spine, 1b remainder). It applies if decompose-spec's critique finds overflow or more than about 85 tickets (OBS-X4-002).
  - T10 stays marked weakened.
- **Consequences.** O6's decomposition prompt carries the one-round shape, the corrected gate statement and the fallback. Nothing is decomposed or implemented in this program.

## Q-57 — Round-1 live-verification budget (from X4)

**Ruling** (re-asked alone after the first round returned no selection for it; transcript receipt 2026-11-10T14:31:10Z; recorded_at 2026-11-10T14:32:24Z).
- **Question as presented (abridged).** "Round-1 live budget, outside the Q-17 USD 150 research cap. Round 1's live legs need about 532 Claude Haiku 5.5 runs plus a few runner minutes: about USD 25 expected, and about USD 160.29 at the per-run ceilings with the Linux + Windows runner scope you just chose … Nothing is spent now; every paid job still waits for its own release. Your Linux + Windows choice is funded only under the first option. Fund it?"
- **Selected option.** *"Cap USD 162 (Recommended)"*: "Covers every composed live cell, including the repair's 12 new cells, and funds the Linux + Windows runner lines (USD 0.69). Headroom over the worst case is small, so any cell beyond the cap comes back to you."
- **Interpretation.**
  - **What the budget is.** A build-round-1 budget capped at USD 162 at list price, outside the Q-17 research cap. It covers the round-1 live legs: 532 Haiku 5.5 run-equivalents (about USD 24.71 expected, 159.60 at the ceilings) plus the Q-58 runner lines (USD 0.69 worst case).
  - **Conditions, written into the option** (X4r1 §3.3):
    - the money is released per gate, with GATE-LIVE-0's share first;
    - re-runs are manual, drawn from the allowance, and failed attempts count;
    - an external provider-side spend limit on the key and per-job runner timeouts are hard bounds, and without them the paid job is blocked;
    - L7's concurrency limits apply;
    - USD 0.30 per run is the envelope for full-case runs, replacing L7's per-trial call, token, step and wall-clock caps for those runs only, while L7's caps hold for smoke cells and its resource caps everywhere;
    - any cell beyond the cap returns to the operator.
  - **What it does not authorize.** Nothing is spent in the specification program, and no build is authorized. Each paid job still waits on its build-time release, and STOP-PAID stays in this program.
- **Consequences.** O6 records this as the funded HUMAN budget row for round 1. Round 2's non-experiment live cells are a separate later question (X4 §9; X4r1 §3.5).

## Q-58 — Round-1 Linux runner leg and Windows refusal check (from X4)

**Ruling** (same round as Q-56; transcript receipt 2026-11-10T14:29:40Z; recorded_at 2026-11-10T14:32:24Z).
- **Question as presented (abridged).** "Linux runner leg for round 1 (under Q-44, any runner leg needs its own scope approval) … up to three GitHub ubuntu-24.04 jobs, at most 30 minutes each (about USD 0.18 each), model-free and with no secrets. Results are conditional on the recorded image. Supply terms: preinstalled runner parts are recorded as platform surface; the Heniochos helper is built from round-1 source and hash-verified; Node comes from the official archive, verified by gpgv; other adopted artifacts meet the seven-day floor. Approval covers scope, caps and supply terms only. Every push is still asked separately, with exact commits, pre-push rechecks, a run-scoped STOP-PAID release and post-run checks, including workflowSha and sourceSha. It is funded only under the USD 162 round-1 budget. Which scope?"
- **Selected option.** *"Linux + Windows check (Recommended)"*: "Three Linux jobs plus up to three 5-minute Windows typed-refusal checks, USD 0.69 worst case. C0 can claim Linux if LV-12 passes, and the Q-42 Windows lower-tier statement gains refusal evidence."
- **Interpretation.**
  - **What is approved, for build round 1.** The scope, caps and supply terms of:
    - up to three GitHub-hosted ubuntu-24.04 jobs of at most 30 minutes that run the Linux helper matrix (LV-12), model-free and with no secrets;
    - up to three Windows jobs of at most 5 minutes for the typed-refusal check (LV-14).

    The worst case is USD 0.69 at list price, funded within Q-57.
  - **Supply terms.** This approval is the 2026-11-09 platform-surface ruling's "own ruling" for X4's leg, on the supply terms above.
  - **No push is authorized.** Each push is still asked as one focused question with its exact source and workflow commits and an independent exact-commit review. It then goes through the pre-push rechecks and a STOP-PAID release scoped to that one run. Post-run verification covers one run, the head SHA, event push, attempt 1, the artifact hashes, the exported workflowSha and sourceSha, and the set-up log's image line.
  - **Branches.** Each run uses a new throwaway branch, `codex/x4-lv12-<n>`, never merged, reused or re-created. The three consumed spike branches are never pushed or re-created.
  - **What it does not authorize.** No live-model Linux cell is approved.
- **Consequences.**
  - The Q22-1 condition is met at design level by the Linux helper ADR candidate, and in execution by LV-12 in build round 1.
  - C0 may claim Linux in the measured mode only if LV-12 passes.
  - The Q-42 Windows statement gains refusal evidence (OBS-X4-004); there is no Windows enforcement claim.
  - OBS-S1r1-001, OBS-S4-003, OBS-S1-001 and OBS-X4r1-001 stay open until then.
  - Nothing runs in this program.

## Q-59 — Bounded positioning reads before ratification (from O2)

**Ruling** (one interactive round with Q-60 and Q-61; transcript receipt 2026-11-10T20:07:49Z; recorded_at 2026-11-10T20:08:46Z).
- **Source.** O2-Q1, from the accepted O2 lens reviews (FND-O2-113; positioning lens L1).
- **Question as presented (abridged).** "Seven positioning obligations, plus one composition obligation, need fresh code reads at newer upstream versions … The review lenses had no network access to do them. Until they're done, the spec's re-check rule (REQ-POS-1402) can't be met … The reads would use shell GET only (gh api, curl, git ls-remote, npm view), with no paid spend. Add a bounded read-only reads unit now, running alongside O3, or skip the reads?"
- **Selected option.** *"Add a reads unit (Recommended)"*: "Append a small read-only unit, e.g. P12r1, that does the eight reads by shell GET with the usual peer and review. It runs alongside O3, and its results fold into the spec before O4/O5. O4 waits on it. No paid spend."
- **Interpretation.**
  - The completion unit **P12r1** is added append-only. It does the positioning and composition reads by shell GET only: OBS-P12-002, -P12-003, -P1-002, -P1r1-001, -P5-003, -P8-003, -P10-005 and OBS-K7-001.
  - It runs alongside O3, with at most two live workers or reviewers.
  - Its results are folded into the spec before O4 (by O3 if in time, otherwise as a dated revision before the readiness audit), and O4 depends on it.
  - No paid spend, account or install, and no model-mediated web tools.
- **Consequences.** units.json and the ledger gain P12r1, and O4's dependencies gain P12r1. REQ-POS-1402 is re-checked by the reads, not reworded as unmet.

## Q-60 — The committed term-list digest (from O2)

**Ruling** (same round; transcript receipt 2026-11-10T20:07:49Z; recorded_at 2026-11-10T20:08:46Z).
- **Source.** O2-Q5 (FND-O2-123; confidentiality lens L4).
- **Question as presented (abridged).** "docs/research/A1_artifacts/local-input-hashes.txt:41, committed in October, holds an unkeyed SHA-256 and byte length of the private confidentiality term list. Anyone holding candidate terms could confirm a guess offline. The repo is private, so nothing is exposed now. How should this be handled?"
- **Selected option.** *"Fix forward now (Recommended)"*: "O3 adds a spec rule: record only presence and term count for local-only files, never digests. The hash tool is fixed, and the line is superseded by a dated addendum. History is left alone; whether to purge it is decided at publication time."
- **Interpretation.**
  - O3 adds the spec rule (REQ-SCOPE-103/104 family): never commit an unkeyed digest or byte length of the term list; record presence and term count only.
  - The coordinator promotes a fixed copy of the tool to docs/planning/tools/hash-local-inputs.sh. It reports the term list as present with its term count, and the frozen A1 copy stays as history.
  - A dated addendum to A1 supersedes line 41.
  - No history rewrite is approved. A purge is a separate decision at publication time.

## Q-61 — Neutral wording of the confidentiality invariant on published surfaces (from O2)

**Ruling** (same round; transcript receipt 2026-11-10T20:07:49Z; recorded_at 2026-11-10T20:08:46Z).
- **Source.** O2-Q6 (FND-O2-126; confidentiality lens L7).
- **Question as presented (abridged).** "The spec's confidentiality invariant tells builders and tickets never to reference \"the proprietary prior project\". On published product surfaces (docs, READMEs, release notes), even that generic phrase could signal that one exists. Which wording should published surfaces use?"
- **Selected option.** *"Neutral on published (Recommended)"*: "Published surfaces use a neutral phrase (e.g. \"contains no third-party proprietary material\"). The generic wording stays only in internal hand-offs and build prompts. O3 applies this in §13.5, REQ-SCOPE-112 and OL-073."
- **Interpretation.** O3 applies the neutral phrase on every published-surface rule and keeps the generic wording for internal hand-offs and build prompts only. Nothing is published now.

## Q-62 — Landscape corrections: OpenCode 2.0 and a §3.3 wording restatement (from O2 and O3)

**Ruling** (transcript receipt 2026-11-10T22:43:36Z; recorded_at 2026-11-10T22:44:56Z).
- **Source.** O3 Appendix E.5 coordinator items: FND-A4-002 (minor) and FND-A1-010 with FND-O2-122 (minor, confidentiality lens L3).
- **Question as presented (abridged).** "Two corrections to the landscape survey (docs/0_landscape_and_scope.md, frozen at O1) are waiting on you, as with Q-29, Q-36 and Q-37. Should it get a dated addendum? (1) OpenCode 2.0 (FND-A4-002, minor): the §2.1 opencode row understates it. Per the vendor's announcement and release pages, fetched 2026-10-20, 2.0 replaces the server API outright, breaks 1.0 plugins, and ships the CLI's own code as an embeddable @opencode/sdk. This has not been re-read in code. (2) A §3.3 phrase (FND-A1-010 with FND-O2-122, minor, confidentiality): its wording matches withheld vocabulary. It is a resemblance, not a name, path or quote. O3 already rewrote the spec's copies."
- **Selected option.** *"Dated addendum now (Recommended)"*: "One dated addendum for both, same as Q-36 and Q-37; the original text is kept. The OpenCode item is marked as vendor-page evidence not re-read in code. The §3.3 phrase is restated in neutral wording without repeating it, and its line joins A1 line 41 on the publication-time purge list. Both findings close as accepted."
- **Interpretation.** The coordinator appends one dated addendum to the landscape. It keeps the original text and does not repeat the flagged wording. The three §3.3 lines the lens cited (172, 176, 177) are added to the publication-time purge decision that Q-60 opened for A1 line 41. The frozen carriers the lens named in A4 and I1 are listed for the same decision; no addendum is written to those accepted notes. FND-A4-002 and FND-A1-010 close as `accept` by coordinator rows appended after the O3 merge, so the prefix chain stays intact; FND-O2-122 is O3's to disposition. Nothing is published now.

## Q-52 / Q-53 — 2026-11-10 pause addendum

**Operator instruction** (received in this Claude Code session after the O3 acceptance review was launched; recorded_at 2026-11-10T23:30:31Z).
- **Instruction (paraphrased per Q-16).** Finish the work in flight; at a clean and safe pause point, pause and give an overview of what is done and what remains until the spec is decomposed into tickets ready for orchestrate-build.
- **Interpretation.** The work in flight was O3's acceptance review. O3 was accepted, merged exactly once and closed, with no subagent live, and the program is then PAUSED. No new unit was dispatched after the instruction.
  - Resume only on the operator's instruction, from a fresh session started with `docs/planning/reviews/2026-11-10_resume_prompt.txt`, after reading `docs/planning/reviews/2026-11-10_pause_handoff.md`.
  - The next model and effort are as the operator states at resume (default Claude Opus 5.5 High), verified from that tool's runtime record.
  - The program ends at O6's decomposition hand-off. Running decompose-spec, orchestrate-build or implement-spec needs the operator's separate authorization (AGENTS.md rule 6).

## Q-52 / Q-53 — 2026-11-10 in-session resume addendum

**Operator instruction** (transcript receipt 2026-11-10T23:37:40Z; recorded_at 2026-11-10T23:38:18Z).
- **Instruction (paraphrased per Q-16).** Resume here, in this same Claude Code session, instead of a fresh one.
- **Interpretation.** The pause recorded in the 2026-11-10 pause addendum is lifted in this session; the saved resume prompt is not needed.
  - The coordinator stays on Claude Opus 5.5 at xhigh. This session's transcript shows every assistant entry as `claude-opus-5-5` at `xhigh`.
  - Every fresh program context keeps launching as a Claude Code `general-purpose` subagent with explicit model `opus` and effort `xhigh`, held and verified before START, as in the 2026-11-10 Claude Code addendum.
  - The revalidation at resume found no difference from the handoff: HEAD equals origin at the pause commit, the tree is clean, plan check reports 0 violations, the freshness check passes, the register counts match, the budget is unchanged and the spec hash matches.
  - The handoff's remaining work applies unchanged.

## Q-63 — Round-1 live-verified core: the REQ-SCOPE-300 qualification (O1-Q1)

**Ruling** (O5 ratification batch; transcript receipt 2026-11-11T13:06:42Z; recorded_at 2026-11-11T13:11:24Z).
- **Question as presented (abridged).** "62 of round 1's 953 C0 requirements cannot be observed by any run; 244 more close by host or CI checks. The spec keeps them in C0, closing at their own layer and labelled not live-verified. Confirm this reading of Q-19's live-verified core?"
- **Selected option.** *"Confirm (Recommended)"*: "Keep the 62 in C0, closing at their own layer and listed as not live-verified. Consistent with Q-19 and Q-56."
- **Interpretation.** B.4 O1-Q1 option (A). Readiness item 3 stands as passed on this reading.

## Q-64 — Round-1 size against Q-56's 920 (O1-Q4)

**Ruling** (O5 ratification batch; transcript receipt 2026-11-11T13:06:42Z; recorded_at 2026-11-11T13:11:24Z).
- **Question as presented (abridged).** "Q-56 ruled one spine-first round of the 920 C0 requirements X4 placed; synthesis and revision added 33, so C0 is 953, with the gate split unchanged. Which size should round 1 have?"
- **Selected option.** *"Confirm 953 (Recommended)"*: "One round, slightly larger; the decomposition prompt states 953."
- **Interpretation.** B.4 O1-Q4 option (A).

## Q-65 — The round-1 size trigger (O2-Q4)

**Ruling** (O5 ratification batch; transcript receipt 2026-11-11T13:06:42Z; recorded_at 2026-11-11T13:11:24Z).
- **Question as presented (abridged).** "Q-56's fallback splits round 1 if decompose-spec finds more than about 85 tickets. X4's formula now estimates 87 · 78 · 60 (86 · 77 · 59 excluding three spec-process rows), so the conservative band exceeds 85 and the middle band does not. Should the split happen now?"
- **Selected option.** *"Keep one round (Recommended)"*: "Coordinator recommendation: Q-56's trigger is defined on decompose-spec's real count, so let that count decide; record that the restated rows co-locate with their twins."
- **Interpretation.** B.4 O2-Q4 option (B). Q-56's fallback stays armed on decompose-spec's own ticket count; 1a stays defined as the GATE-LIVE-0 closure if it fires.

## Q-66 — A Linux development loop for the helper (O2-Q7b)

**Ruling** (O5 ratification batch; transcript receipt 2026-11-11T13:06:42Z; recorded_at 2026-11-11T13:11:24Z).
- **Question as presented (abridged).** "Five round-1 spine rows depend on the Linux sandbox helper, testable only in up to three hosted-runner jobs (Q-58) with Docker held; they never block round-1 exit. Add a Linux development environment?"
- **Selected option.** *"No, keep 3 jobs (Recommended)"*: "If all three jobs fail, Linux stays an unclaimed tier and its rows carry to the next Linux leg."
- **Interpretation.** B.4 O2-Q7b option (A). Q-58 is unchanged.

## Q-67 — The C1 Harbor execution backend (O2-Q7a)

**Ruling** (O5 ratification batch; transcript receipt 2026-11-11T13:09:31Z; recorded_at 2026-11-11T13:11:24Z).
- **Question as presented (abridged).** "Harbor import with Heniochos-hosted execution is fixed at C1, but no C1 backend can run imported case images yet (Docker held; amd64-only images on an arm64 host; REQ-EVAL-317 needs a container environment). Which backend should C1 imported cases use?"
- **Selected option.** *"E2B templates (Recommended)"*: "Build E2B templates from the imported images, inside the one C1 remote backend (Q22-8 A), under the existing account. No Docker repair."
- **Interpretation.** B.4 O2-Q7a option (A). The Docker hold is unchanged. Each paid E2B leg still needs its own approval under Q-17 and the C1 cap.

## Q-68 — Final confirmation of the working hypotheses Q-1 to Q-15 and the thesis marks T1–T10

**Ruling** (O5 ratification batch; transcript receipt 2026-11-11T13:09:31Z; recorded_at 2026-11-11T13:11:24Z).
- **Question as presented (abridged).** "Final confirmation of Q-1 to Q-15 as they now stand in spec §16.2, with the T1–T10 marks (T8, T9 and T10 weakened). Confirm?"
- **Selected option.** *"Confirm all (Recommended)"*: "All fifteen confirmed as stated in §16.2, with the T1–T10 marks as recorded."
- **Interpretation.** Q-1 to Q-15 are final as stated in §16.2. Q-15 keeps OBS-L4-002 open (Q-74). This is the final-confirmation part of Q-23.

## Q-69 — The §1.5 landscape non-goals (FND-O4-008)

**Ruling** (O5 ratification batch; transcript receipt 2026-11-11T13:09:31Z; recorded_at 2026-11-11T13:11:24Z).
- **Question as presented (abridged).** "The spec's §1.5 discharges seven landscape non-goals as de-scopes (OL-050, OL-104, OL-106 to OL-110), each with REQ-POS-1403's re-check triggers; only two were ruled before (Q-5, Q-13). Confirm all seven?"
- **Selected option.** *"Confirm all (Recommended)"*: "All seven stand as non-goals of spec 1, each with its re-check trigger."
- **Interpretation.** The seven OL rows are de-scoped by operator ruling, as meta-plan §11 item 1 requires.

## Q-70 — Backing of the eight prior-program-derived requirements (OBS-004; FND-O4-011)

**Ruling** (O5 ratification batch; transcript receipt 2026-11-11T13:09:31Z; recorded_at 2026-11-11T13:11:24Z).
- **Question as presented (abridged).** "Eight requirements derived from the prior-program lessons note (REQ-SCOPE-300, -301, -302, -311, -315, -316, -317, -321) rest on prior-program pins plus an earlier ruling and first-principles arguments. How should their backing stand?"
- **Selected option.** *"Ruling + first principles (Recommended)"*: "Accept their existing operator-ruling and first-principles backing; no new reads, and the pins are not cited as public evidence."
- **Interpretation.** OBS-004 is satisfied for these rows by ruling and derivation; no prior-program pin is cited as public evidence.

## Q-71 — OBS-007, local inputs unchanged since the inventory

**Ruling** (O5 ratification batch; transcript receipt 2026-11-11T13:09:54Z; recorded_at 2026-11-11T13:11:24Z).
- **Question as presented (abridged).** "OBS-007 asks whether the local-only inputs are unchanged since the first inventory unit. The readiness audit verified that no load-bearing claim rests on local-only material. How should OBS-007 close?"
- **Selected option.** *"Close as moot (Recommended)"*: "Closed with no evidence claimed: no spec claim depends on those inputs. No local-only file is hashed again."
- **Interpretation.** OBS-007 is closed as moot by this ruling. No superseding register row is written, because the prefix rule would copy a digest prefix of the term list; this record and the ledger carry the closure.

## Q-72 — The dated landscape delta immediately before ratification (REQ-SCOPE-207; FND-O4-012)

**Ruling** (O5 ratification batch; transcript receipt 2026-11-11T13:09:54Z; recorded_at 2026-11-11T13:11:24Z).
- **Question as presented (abridged).** "REQ-SCOPE-207 asks for a dated landscape delta immediately before ratification; the spec's delta is O1's run of 2026-11-10. Re-run it now, by gh api GET and npm view only, dispositioning only new renames, archivals, licence changes and releases?"
- **Selected option.** *"Re-run now (Recommended)"*: "Run delta-check.mjs --standards before Q-23, disposition new changes, and record commit-count growth as no impact."
- **Interpretation.** The coordinator runs the delta before presenting Q-23 and records its stamp and dispositions.

## Q-73 — Landscape source lines for archived repositories and two brief details (FND-A2-002; FND-O4-015)

**Ruling** (O5 ratification batch; transcript receipt 2026-11-11T13:09:54Z; recorded_at 2026-11-11T13:11:24Z).
- **Question as presented (abridged).** "The frozen landscape's §8 source lines still name the archived pydantic-ai-harness and Strands TS repositories; the brief records two pre-planning details. How should they be handled?"
- **Selected option.** *"Addendum + historical (Recommended)"*: "One dated landscape addendum noting the new homes, original text kept (as Q-36, Q-37, Q-62); the two brief details are confirmed as historical."
- **Interpretation.** The coordinator writes the addendum; FND-A2-002 and FND-O4-015 close as accept.

## Q-74 — Carried release-gate obligations and the publication-time purge decision

**Ruling** (O5 ratification batch; transcript receipt 2026-11-11T13:09:54Z; recorded_at 2026-11-11T13:11:24Z).
- **Question as presented (abridged).** "OBS-L4-002 (trademark and common-law review), OBS-L4-003 (maintainer and security staffing), OBS-L6-003 (deployment legal scope) and the publication-time purge decision cannot be settled by research; the repository is private. How should they stand?"
- **Selected option.** *"Carry to release gate (Recommended)"*: "All four stay open, blocking only the first public release, not the build; O6 states them as release-gate HUMAN rows."
- **Interpretation.** Nothing is published. O6 states the four as HUMAN rows at the first public release gate.

## Q-23 — 2026-11-11 ratification ruling (addendum)

**Ruling** (O5 batch 4; transcript receipt 2026-11-11T14:20:08Z; recorded_at 2026-11-11T14:21:28Z). The original Q-23 entry above ("Pending…") is kept, per append-only history.
- **Question as presented (abridged).** "Ratify the canonical spec (docs/2_canonical_spec.md, SHA256 0bc8bee0…: 2,333 requirements, 953 in round 1's live core, readiness READY, delta re-run clean) with rulings Q-63–Q-74 as recorded? If ratified, the only further spec change is a ratification record: Status → canonical with the date and resolved Q ids; one rulings table that takes precedence over any 'pending operator' wording; and the B.4 rows marked as ruled. A fresh worker also closes or moves on the 217 register rows routed to O5, and a fresh reviewer checks that nothing beyond that record changed. Then O6 writes the decomposition hand-off. Running decompose-spec itself still needs your separate go-ahead."
- **Selected option.** *"Ratify (Recommended)"*: "The spec becomes canonical once the ratification record is applied and verified; the program proceeds to O6, the decomposition hand-off."
- **Interpretation.**
  - The ratified content is the spec at SHA256 `0bc8bee0e99b66b96c7e74c163a41f8ec77222a7cb03102b2239118aed071f7b`, together with rulings Q-63 to Q-74.
  - The coordinator has a fresh O5 worker apply only the ratification record:
    - the Status flip to canonical, with the date and the resolved Q ids;
    - one rulings table that takes precedence over any wording that calls these rows open or pending;
    - "ruled" marks on the Appendix B.4 rows;
    - the trace status of the seven non-goals de-scoped under Q-69.
  - The same worker dispositions the register rows routed to O5 against these rulings, or moves them on to O6, a build round or the release gate.
  - A fresh reviewer verifies that nothing else changed. The canonical spec identity is the post-record hash, which O6 pins.
  - Running decompose-spec, orchestrate-build or implement-spec still needs the operator's separate authorization (AGENTS.md rule 6).

## Q-23 — 2026-11-11 build authorization (addendum)

**Ruling** (transcript receipt 2026-11-11T19:01:26Z, the first stamp taken after the message arrived; recorded_at 2026-11-11T19:02:22Z). The program's last report gave the decompose-spec run line and said that running decompose-spec, orchestrate-build, implement-spec and build-memory init each needs the operator's separate authorization. The operator replied verbatim: "Ok, I authohrize all of this in advance. Proceed. At the end we should update the founding PR for the code repo and I'll review before we merge".

**Interpretation.**
- **What is authorized, in advance:**
  - running `decompose-spec` on the ratified spec (SHA256 `778aeb29d5bc3da29f19dc82ef2b729029a5a2edb463cf0d8b2b2490062ee972`) with the run line in `docs/decomposition-prompt.md` §1, including its `build-memory init`;
  - running `orchestrate-build` over the resulting tickets;
  - running `implement-spec` for each ticket in a fresh context.

  Building code needs the project's own dependency installs inside the build worktree, and those are part of this authorization.
- **The end of the build.** The build's results go to the founding PR (PR #1, `program/wave-1` against `main`), and its description is updated for the operator's review. Nothing is merged without the operator.
- **What still needs its own release** (the rulings set these conditions, and this message does not remove them):
  - each paid job's release under Q-57's USD 162 round-1 budget, per gate, with GATE-LIVE-0's share first, an external provider-side spend limit on the key and per-job timeouts;
  - each runner push under Q-58;
  - any account, purchase or publication;
  - Docker repair or prune;
  - any push other than to `program/wave-1`;
  - merging.
- **Runtime.** The coordinator and every fresh build context run on Claude Opus 5.5 at xhigh, held and verified as in this session.

## Q-23 — 2026-11-11 Amendment 1 (addendum)

**Recorded** 2026-11-11T23:33:17Z, by the coordinator. During the authorized round-1 decomposition, the operator answered 22 open questions plus 2 follow-up confirmations through Claude Code's AskUserQuestion. The answers are recorded verbatim in `docs/2_canonical_spec_artifacts/a1-operator-answers.md` (SHA256 `a5aea415b831779c4fcd7a0d0b1fbf44bbb5c8d681b5d2ec9fff7b6a45f0bf68`).

- **What the approved answers do.** Those that change the spec are written as **Amendment 1**, in `docs/2_canonical_spec_artifacts/a1-amendment-record.md` (100 entries). The spec is now SHA256 `0ed63488945c6c983ba83f90080bf4123497ba0ce2c38000fc2249c0dabbcc98`.
- **The review.** A fresh read-only reviewer accepted the amendment (6 PASS / 0 PARTIAL / 0 FAIL). Two clarifications it asked for are recorded in the record's addendum entries.
- **What is unchanged.** There are still 2,333 ids, C0 is still 953, and the spine split is still 118/44/5/11. No row changes tier.
- **What changes:**
  - path kinds 631/90/169/63;
  - GATE-LIVE-0's release grows to 90 run-equivalents within the unchanged USD 162 budget;
  - one new C0 package, `deployment`;
  - two reserved strings;
  - the leg-table amendment, which adds 0 runs.
- **Where the rest are recorded.** The answers that change no spec text are recorded in the build manifest's `## Decomposition decisions`.
- **What this authorizes.** No paid job, push or account. Those still need their own releases, per the Q-23 build-authorization addendum.

## Q-23 — 2026-11-12 Amendment 1 erratum (addendum)

**Recorded** 2026-11-12T01:56:46Z, by the coordinator.

- **Why.** Fresh contract reviews traced several defects to Amendment 1's leg table.
- **What changes.** An erratum applies the record entries X01–X11 in `a1-amendment-record.md`, which now has 114 entries. The spec is now SHA256 `134431b262833d70ee108ea6a8931792b4c15e53ccd96f0d32c1a9aab8228bfa`.
- **Operator approvals.** It includes two operator-approved items, A-20 and A-21, recorded verbatim in `a1-operator-answers.md` (SHA256 `0ef7cec2a0067623fbabea1e30bc4a8022823fac1ae227ee789c47bc66e2c6a0`).
- **Review.** A fresh reviewer accepted it (7 PASS / 0 PARTIAL / 0 FAIL).
- **What is unchanged.** Ids, C0, the spine split and the GATE-LIVE-0 claim are unchanged.

## Q-23 — 2026-11-12 pre-authorizations across the Amendment 1 erratum (addendum)

**Recorded** 2026-11-12T03:50:36Z, by the coordinator.

- **The question.** Both build-memory pre-authorization rows say they are voided by "any spec change other than Amendment 1". Those rows are the build authorization (2026-11-11T19:01:26Z) and the round-1b planning run (OQ-18, 2026-11-11T21:41:28Z), and the erratum (dac1548) is a spec change. A confirmation review noted that the coordinator had widened the rows' voided-by wording in place, without the operator's words. That edit was reverted, and the operator was asked.
- **Operator's answer** (Claude Code AskUserQuestion, 2026-11-12T03:10:59Z): "Yes, both stay (Recommended)". The option text read: "Record your words as a confirmation row in the build ledger: the erratum does not void either pre-authorization; any further spec change still does. The build proceeds."
- **Where it is recorded.** A `confirmation` row in `docs/build/LEDGER.md` GATE DECISIONS. Both rows' own wording is unchanged.
- **The decomposition is complete.** It has 148 chain rows. Its review record is `docs/planning/reviews/2026-11-12_decomposition/`.

## Q-23 — 2026-11-12 build rulings on T1: the lockfile sweep rule and the toolchain scope (addendum)

**Recorded** 2026-11-12T04:55:41Z, by the coordinator. The operator answered at 2026-11-12T04:54:39Z via Claude Code AskUserQuestion.

### 1. The confidentiality sweep in lockfiles

- **What happened.** The confidentiality sweep matched a term inside a computed integrity hash in a generated lockfile. That is a chance match, not a reference.
- **Operator's answer:** "Mask lockfile hashes (Recommended)" — option text: "I amend the sweep so that, in lockfiles only (pnpm-lock.yaml, package-lock.json, yarn.lock, Cargo.lock), a match lying entirely inside an integrity/checksum hash token is ignored; package names, URLs and every other file stay fully swept. Tested against a private dummy term list (I never open the real one). T1 drops its version override and keeps vitest's exact pin. Recorded in DECISIONS with a generic reason."
- **What changed.** `docs/planning/tools/confidentiality-sweep.sh` now masks integrity and checksum hash tokens before matching, in lockfiles only (`pnpm-lock.yaml`, `package-lock.json`, `npm-shrinkwrap.json`, `yarn.lock`, `Cargo.lock`). The masked forms are:
  - `sha1-`, `sha256-`, `sha384-` and `sha512-` base64 values;
  - quoted or `#`-prefixed hex digests of 40–128 characters.
- **What stays fully swept.** Package names, versions and URLs, every other file, and the path, commit-message, ref and staged-diff surfaces. The staged-diff surface now reports lockfile lines separately.
- **Testing.** The change was tested against a private dummy term list. On the real list, run as the sweep process only, the lockfile that had tripped the sweep is clean, and the old sweep still reports its one location.
- **Why the reason stays generic.** The record gives no reason that would narrow the matched term.
- **Forward.** The build's own REQ-SCOPE-103 check, when it lands, applies the same lockfile rule.

### 2. The toolchain scope (extends OQ-16 A)

- **Operator's answer:** "Yes, install both (Recommended)" — option text: "Add the official Node v26.13.0 archive (checksum-verified, past the release-age floor) and a pinned pnpm (from the npm registry under the floor) to T1's toolchain manifest, inside the worktree. Closes T1's REQ-PLAT-112 gap now instead of deferring it."
- **What changed.** T1's verified installer also installs the official Node v26.13.0 archive and a pinned pnpm, inside the build worktree. Each is checksum-verified and past the release-age floor; pnpm is verified against its registry-published integrity.

## Q-23 — 2026-11-12 the switch to the build's own confidentiality and secret checks (addendum)

**Recorded** 2026-11-12T14:26:40Z, by the coordinator. The operator answered via Claude Code AskUserQuestion.

- **The floor.** "50, the current count (Recommended)" — option text: "Adding terms is always fine; any loss below 50 makes every sweep fail closed until you raise or lower the floor." The build's confidentiality sweep (T4, ADR-029) now enforces a floor of 50: it fails closed if the term list loads fewer than 50 terms.
- **The switch-over.** "Shadow, then switch (Recommended)" — option text: "At the next boundary I run the new term sweep and the new secret scan for real (location-only output). If they agree with the interim sweeps, they become the binding pre-commit and pre-push checks, and I keep the interim sweeps as a second check before every push. The overlap scan against the corpus stays where ADR-032 puts it: on your local runner at GATE-LIVE-1."
- **The shadow run** was made at the T4 boundary, from the build worktree, with output filtered to locations and counts.
  - `tooling/sweeps/confidentiality.mjs` (floor 50) and `tooling/sweeps/secrets.mjs` both exited 0 against the real term list and `.env`, as the interim sweeps did.
  - A floor of 51 failed closed (setup error, exit 2).
- **What changed.** Manifest operating rule 1 already provides for this replacement, so the manifest is unchanged.
  - From T5 on, the binding checks before a commit and before a push are the ADR-032 commands.
  - The interim `docs/planning/tools/` sweeps remain a second check before every push.
  - Deferral D-T4-3 is closed at the first later-dated boundary.

## Q-23 — 2026-11-12 the 0.x reading of the `contracts` version check (addendum)

**Recorded** 2026-11-12T20:17:16Z, by the coordinator. The operator answered via Claude Code AskUserQuestion, at the T10 dispatch.

- **The question.** REQ-DX-108 says a part refuses an incompatible `contracts` major. The runtime check (`requireContractsMajor`, ADR-016) and the `^0` peer ranges key on the semver major, which stays 0 through 0.x, while ADR-040 makes the minor the breaking position in 0.x (deferral D-T6-2). T10 makes the first breaking `contracts` change, from 0.0.1 to 0.1.0.
- **The answer.** "Minor counts in 0.x (Recommended)" — option text: "Before 1.0, the minor number marks breaking changes, as npm's caret ranges and the build's own version rule already treat it. T10 writes an ADR, makes the version check compare 0.y, changes the peer ranges to `^0.1.0`, bumps `contracts` to 0.1.0 and lands the full scope. That closes the three deferral rows involved."
- **What changes.** Before 1.0, the minor is the compatibility unit for the runtime check and the `contracts` peer ranges. T10, the ticket that makes the bump, writes the ADR and implements this reading with the 0.1.0 bump. The spec text is unchanged: this settles what "major" means before 1.0.
- **The deferral rows.** D-T6-2, D-T3-4 and D-T9-6 were opened on 2026-11-12, so their status flips wait for a later-dated note, as the build records require.

## Q-23 — 2026-11-15 licence reviews for the AI SDK backend and the build-only tools (addendum)

**Recorded** 2026-11-15T17:39:26Z, by the coordinator. The operator answered via Claude Code AskUserQuestion, at the T45 block.

- **The runtime packages (D-T45-1).** Question: "T45 is blocked on five runtime packages that the AI SDK backend pulls in. The licence classifier holds them for a human review. Four declare Apache-2.0: `@ai-sdk/anthropic` 4.0.81 and `@ai-sdk/provider` 4.0.28 ship only the short Apache notice (© Vercel 2023); `@ai-sdk/provider-utils` 5.0.61 ships no licence file; `@workflow/serde` 4.1.0 ships a 3-line pointer to its repository's licence. `json-schema` 0.4.0 is the Dojo dual licence, AFL-2.1 OR BSD-3-Clause. Do you approve all five for runtime distribution: the four under Apache-2.0, with the full Apache text and their notices carried in our third-party notices, and json-schema under the BSD-3-Clause branch?" Answer: "Approve all five (Recommended)" — option text: "I record five licence reviews from your answer (Apache-2.0 for four, BSD-3-Clause for json-schema), labelled agent-drafted with your words verbatim. Then T45 resumes and closes."
- **The build-only packages (D-T16-7).** Question: "Separately, T16 found five build-only packages (used to build and test, never shipped) that need the same kind of review before GATE-LIVE-0: `lightningcss` and its darwin-arm64 binary (MPL-2.0), `@rolldown/binding-darwin-arm64` (no licence file), and `vite` and `vitest` (each ships one LICENSE.md concatenating its bundled dependencies' licences). Do you want to review these now as well?" Answer: "Approve these now too (Recommended)" — option text: "I record build-only reviews from your answer, scoped to build use and never to distribution, so GATE-LIVE-0 won't stop for them later."
- **What follows.**
  - The T45 worker writes one `heniochos/supply-chain/licence-review@1` record per package. Each has the classified subject's digest, its scope (runtime or build-only), decision `allow` with the stated SPDX expression, the obligations the classifier names, `review.interactive: true` and `reviewedAt` 2026-11-15T17:39:26Z. Each is labelled agent-drafted from these words and names no person.
  - The runtime licences are carried in the third-party notices.
