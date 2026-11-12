# Operator answers to the decomposition's open questions (verbatim; channel: Claude Code AskUserQuestion)

Recorded by the coordinator at 2026-11-11T20:25:52Z (the first stamp after receipt). The question texts are as presented in the session; the plan's full option analysis is `plan/open-questions.md`.

| item | first affected | question (as presented, abridged) | answer (verbatim) |
|---|---|---|---|
| OQ-16 | T1 | Node v24 and a Rust toolchain; the operator-supplied term count and corpus path | "Install in worktree (Recommended)" — option text: "Node 24 and Rust count as the build's own declared toolchain: installed inside the build worktree from official, checksum-verified archives under the 7-day floor. You supply the term count and corpus path through the environment when T2 runs; no digest is ever recorded (Q-60)." |
| OQ-06 | T11 | The round-1 home of `evaluate(evidence, policy)` | "Private build tooling (Recommended)" — option text: "Repository tooling under the platform chain, outside the product package graph and census; round-2 `trust` later adopts it as the one verifier. No spec change." |
| OQ-07 | T11 | Register or refuse the three unregistered round-1 writes | First answer: "i'm not sure about this one, help me decide best path and why". After the coordinator's explanation: "Yes, register #2 only (Recommended)" — option text: "One small registry amendment (an id and version for the existing not-scorable vocabulary); no new event family in the round-1 ledger, no invented spellings." The confirmed reading: #1 supply-chain decisions persist as committed, content-addressed audit files from the build tooling, with confidential attachments refused at C0; #3 operator-layer settings are recorded through the existing admission records, and mid-run changes are refused. |
| OQ-17 | T13 | DCO sign-off on agent-authored commits | "Defer to release gate (Recommended)" — option text: "DCO becomes a HUMAN row at the first public release gate; round 1 does not enforce it on the chain's history." |
| OQ-02 | T94–T101, T109–T115 | The recall residual (150 rows) | "Mixed (Recommended)" — option text: "Amend the leg tables now with no-extra-run scripted injections for the 16 first-gate spine rows and every other row such an injection can define; decide the remainder at round-1 exit (per-leg waivers or holds). No added spend." |
| OQ-12 | T39 | The C0 slice of long-HITL | "Refuse and display (Recommended)" — option text: "No long-HITL profile at C0: it refuses with a typed reason and shows the earliest bound; counters survive restart and no default is relaxed." |
| OQ-01 | T39 | GATE-LIVE-0 release 6 runs short | First answer: "it sounds like we should fund the 6 runs if that's what's required to rectify the issue but i'm not sure i understand the issue". After the coordinator's explanation: "Yes, move 6 freed runs (Recommended)" — option text: "The first gate's release becomes 90 runs, funded from the 48 already-reserved spare LV-04 runs (about $0.28 expected, $1.80 worst case); total spend stays inside $162; 42 spare runs remain for later residual cells." |
| OQ-15 | T12, T21, T108 | Three C0 slice boundaries | First answer: "again i'm not really sure but you should amend if that's the best outcome in your critical judgement". The coordinator drafted the text (agent-drafted: "(1) REQ-PLAT-302's C0 slice is SQLite-serialized writes from several local processes plus independent homes; the serving daemon is C1. (2) REQ-DX-513/REQ-SEC-308's C0 slice is refusal-only: an install step is refused with a typed reason, never executed. (3) REQ-DX-610's C0 walk documents no pre-start preview; the preview arrives with its surface."). The operator confirmed that exact text: "Confirm, amend all three (Recommended)". |
| OQ-17 (consequence) | T13 | REQ-PLAT-601 under the deferred DCO | "Re-home to release group (Recommended)" — option text: "Amend REQ-PLAT-601 into the release group: it closes at the first public release gate, reported 'release-gate', and never blocks round-1 exit." |

Recorded at 2026-11-11T21:02:18Z.

## Batches 3–5 (received after the plan's first revision; the ticket ids in the question texts are the revised plan's)

| item | answer (verbatim) |
|---|---|
| OQ-03 | "Accept all five (Recommended)" — option text: "1-2 met as extra checks; 3 amend the A-AC to hooks+config; 4 amend the design to refuse; 5 move the preflight/floor clause to a later slice (the row stays in round 1). Three small spec amendments, approved by you." |
| OQ-04 | "Minimal mode (Recommended)" — option text: "Amend the spec to add a minimal round-1 design: write tools are removed by effect class, and shell runs under a read-only-workspace sandbox profile. The row and its first-gate test stay." Coordinator note: applied as an in-place amendment of REQ-POS-1306 (no new id), so round 1 stays at 953 rows (Q-64). |
| OQ-05 | "New kernel-free package (Recommended)" — option text: "Add a small round-1 package row to the package graph by amendment (re-checked acyclic and tier-ordered); its limits at round 1 are run and maintenance only. No reading of the contracts wording needed." |
| OQ-20 | "Move clause to later slice (Recommended)" — option text: "Amend the four rows so their reasoning clauses are 'later' (round 2); the rows stay in round 1 and close on their other clauses; the first gate keeps its spine count." |
| OQ-08 | "Instructions loader (Recommended)" — option text: "Amend the spec to name the round-1 instructions loader as the writer (the spec already says these rules 'ship with the skills and MCP loaders'); admissions live in the run store's authority stream, tools-mcp reads them through a contracts seam, and a revoke is a configuration change recorded at the next admission." |
| OQ-09 | "Mint in-run, refuse import (Recommended)" — option text: "Standing grants are minted and recorded in the minting run's authority stream; another run trying to import one is refused with 'standing-import-unavailable' (which the spec permits). Cross-run import arrives in round 2." |
| OQ-10 | "Build it, no consumer (Recommended)" — option text: "Build the keys, derivation, mac/verify and fail-closed outage in round 1 with no token consumer; that one approvals cell is recorded unscorable." |
| OQ-11 | "Adopt the proposal (Recommended)" — option text: "Amend the spec to adopt the design note's preset: a routine permit over the tools part's read-only command forms. The comparison arm runs as planned." |
| OQ-13 | "npm only; code host refuses (Recommended)" — option text: "Amend the spec to enumerate 'registry-readonly' as the npm registry (read-only GETs, credential-minting paths excluded), the round-1 need; 'code-host-readonly' refuses at round 1 with a typed reason (its rows decided at exit)." |
| OQ-14 | "Refuse HTTP, clauses to round 2 (Recommended)" — option text: "Round 1 refuses HTTP MCP servers with a typed reason (fail-closed); the HTTP clauses of those rows become 'later' slices by amendment; the rows stay in round 1." |
| OQ-19 | "Amend #1, confirm #2-3 (Recommended)" — option text: "Write #1's TTL-to-deadline mapping into the spec (it is the substance of that row); #2 and #3 are confirmed as read and recorded as ADRs by their tickets." |
| OQ-21 | "The composition reads (Recommended)" — option text: "The sdk and reference-agent compositions read the files, parse JSON (or YAML through the injected parser where present) and pass policy data to the authority factory. No spec change." |
| OQ-22 | "Record 'refusal unverified' (Recommended)" — option text: "A start failure is recorded as 'refusal unverified'; Windows stays a declared lower tier; no extra jobs." |
| OQ-18 | "Yes, covered (Recommended)" — option text: "Record a pre-authorization for the round-1b extend run; it runs after you disposition the first gate's readout. (The gate itself still pauses for your decision.)" |

Ticket-id note: the first-batch texts used the first plan's ids. OQ-16's "when T2 runs" now refers to the revised plan's confidentiality-sweep ticket (T4 in tickets.csv c8e66e03…). Recorded at 2026-11-11T21:41:28Z.

## Amendment 1 confirmations (received after the amendment worker froze its first version)

| item | answer (verbatim) |
|---|---|
| REQ-DX-332 hosted-writes clause | "Move clause to round 2 (Recommended)" — option text: "Amend the row so its hosted-writes clause is a 'later' slice (round 2, where hosted surfaces exist); the row stays in round 1 and the first gate claims all 118 spine rows." |
| Names chosen by the amendment worker | "Confirm both (Recommended)" — option text: "Record `deployment` (platform part, standalone, contracts-only) and `outcome.not-scorable-reason@1` as approved; the owning tickets' ADRs record them." |

Recorded at 2026-11-11T23:09:54Z.

## Amendment 1 erratum: operator answers (received after the contract reviews)

| item | answer (verbatim) |
|---|---|
| At-each-spawn clauses of REQ-KRN-112 and REQ-POS-1115 | "Move to round 2 (Recommended)" — option text: "Amend both rows so their at-each-spawn clauses are 'later' slices arriving with children (REQ-KRN-115, round 2); the rows stay in round 1 and close on their other clauses. Same pattern you approved for the reasoning and HTTP clauses." |
| REQ-KRN-228 `toPlan()` "always succeeds" vs REQ-SEC-401 | "Amend to state it (Recommended)" — option text: "Add a short clause to REQ-KRN-228: it always succeeds for any expressible plan, except that a credential-pattern value is refused under REQ-SEC-401. Removes the contradiction for implementers." |

Recorded at 2026-11-12T01:42:38Z.
