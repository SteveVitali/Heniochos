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

## Q-19 — Spec shape ⚑

**Selected option** (received ≈ 2026-10-20T18:58Z). *"Full vision, tiered (Recommended)"*: "One spec covering the whole vision with a hard Core plus extension tiers and a staged build ladder. Build round 1 is a small live-verified core (real model + real sandbox + real ledger + one eval). The readiness gate blocks canonical status without that live plan."

**Interpretation and consequences.** Meta-plan §5 (tier hypotheses), X4 (tier ladder and live-core plan), O4 checklist item 3.

## Q-20 — SDK shape ⚑

**Context presented.** The July 2026 eleven-system source study found that no production harness imports a general-purpose agent framework.

**Selected option** (received ≈ 2026-10-20T19:00Z). *"Library of parts (Recommended)"*: "Each subsystem (ledger, sandbox, model adapter, eval/experiment plane, tracing, durable effects) works standalone. The opinionated kernel and the reference agent are optional compositions of those parts. A hand-rolled loop can still adopt the ledger, sandbox and evals."

**Interpretation and consequences.** K7 and U1 own the composition model and package graph. O4 checklist item 4 requires a standalone contract and adoption example per part.

## Q-21 — G1 positioning

Pending. P12 prepares a readout: verified overlap matrix, own/adapt/integrate refresh, and bounded recommendations on Q-1, Q-2, Q-4, Q-10, Q-12 and Q-13. No answer is pre-filled.

## Q-22 — G2 architecture and evaluation scope

Pending. X3 prepares a readout covering language/native helpers, durability engine, storage tiers, tier boundaries and evaluation scope.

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

## Q-26 — Free-credit accounting under the Q-17 cap

Pending. Proposed by A2 (note open question 1; CONVENTIONS §9.4): does consumption of free or prepaid provider credit (for example E2B Hobby's one-time $100 usage credit) count toward the ≈ $150 cap? Until answered, the applied protocol logs such use as `estimate` at list price with the note `free-tier credit; cash 0` and counts it against the unit allocation, the conservative reading. Non-blocking. No answer is pre-filled.

## Scope-exclusion contract

No exclusion is authorized. Mechanics: meta-plan §9.5.
