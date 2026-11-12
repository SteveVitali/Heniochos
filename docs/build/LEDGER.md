# Build ledger — the machine-state file
<!-- archive pointer slot (fill only when head text is archived): Archived <what> → docs/build/reports/ledger-archive/<file>, sha256 <64 hex> -->

> **OPERATING MODE.** Fresh session: read this ledger, then `docs/tickets/00_MANIFEST.md`,
> then `docs/tickets/DEFERRALS.md`. Run the row named by `nextTicket` via `implement-spec`;
> a gate is a pause, not a block. Resume line:
> `implement-spec spec=docs/tickets/<nextTicket file> worktree=<buildWorktree> base_branch=<chainTip>`
> - **Orient (BM-ORIENT-01):** read `sed -n '1,/^## OPEN FINDINGS/p'` of this file, the RETURN PASS table, its last three PHASE LOG entries, and the next row's manifest line + contract header — never this file, DEFERRALS or BUILD_INDEX whole.
> - **Clock (BM-CLOCK-01):** every date you write is `date -u` at that moment.
> - **CI (BM-CI-01):** read the PR checks at every ticket boundary (`ci-boundary.sh --ledger <this file> --ticket <lastCompleted> --stack`); red, pending or unreadable → `blockedOn`; never stack on red.
> - **Records (BM-HIST-01):** protected regions only gain lines, at their ends; run `check-build-memory.sh . --staged` before every closeout commit.
> - **Harness (BM-HARNESS-01):** record `<harness>/<model-id>/<tier>` in `harness:` and every run-ledger header; a different harness or model is a switch — only at a boundary, on the operator's words.
> - **Digest (BM-DIGEST-01):** `digest.sh --write` at every pause, session end and usage-limit event (+ the project's cadence); stop and ask on red CI, a date not from the clock, tentative words, an unlisted production change, a second human deferral, a harness change or a usage limit — silence is never consent.

## CURRENT STATE

```
projectStatus:   IN_PROGRESS        # NOT_STARTED | IN_PROGRESS | BLOCKED | PAUSED | DONE
nextTicket:      T5
lastCompleted:   T4
blockedOn:       (nothing)          # REAL blocks only; a pending gate is a RETURN PASS row
pauseRequested:  false
returnPass:      HUMAN-H1             # comma-separated ticket ids only
manifest:        docs/tickets/00_MANIFEST.md
canonicalSpec:   docs/2_canonical_spec.md
memoryRoot:      docs/build
dispatchTarget:  subagent
buildWorktree:   /Users/stevenvitali/Heniochos-heniochos-spec1
buildBranchBase: stevenvitali/heniochos-spec1
pinnedBaseSha:   1ee692c49ccce03f8f766096aee49ff2664f5f79
chainTip:        stevenvitali/heniochos-spec1-t4
benchmarkSet:    NONE (no ticket carries a repeat-scored metric)
autonomy:        auto
mergePolicy:     OPERATOR           # NONE | OPERATOR | AUTO-BOTTOM-UP
round:           1
harness:         claude-code/claude-opus-5-5/xhigh
updatedAt:       2026-11-12T09:18:17Z
```

## OPEN FINDINGS

(none — carry cross-ticket findings here; not per-ticket blocks)

## GATE DECISIONS

<!-- Append rows at the END, newest last. date = `date -u +%FT%TZ` at receipt; answer = the operator's
     exact words in quotes + channel; consequence = the recorder's labelled reading; kind ∈ decision |
     pre-authorization | confirmation | waiver | correction. A decomposition never writes a decision row. -->
| date | ticket | gate | item | answer (verbatim) | consequence | kind |
|---|---|---|---|---|---|---|
| 2026-11-11T19:01:26Z | SETUP | build authorization (DECISIONS, Q-23 build-authorization addendum) | items: decompose-spec (seed, the hand-off run line); build-memory init; orchestrate-build over this chain; implement-spec for every implementation ticket of Round 1; at the end, update the founding PR #1 for the operator's review | "Ok, I authohrize all of this in advance. Proceed. At the end we should update the founding PR for the code repo and I'll review before we merge" (Claude Code session) | recorder's reading: covers running the named skills over this chain, including the build's own dependency installs inside the build worktree; it does NOT cover any gate disposition (GATE-G1, GATE-G2, GATE-ACCEPT stay the operator's), any paid job's release (Q-57, per gate, with a provider-side spend limit), any runner push (Q-58), any account, publication, Docker repair, merge, or push other than a fast-forward of program/wave-1; expires: GATE-ACCEPT; voided-by: the operator's revocation, or any spec change other than Amendment 1 (a1-amendment-record.md) | pre-authorization |
| 2026-11-11T21:41:28Z | T108 | OQ-18 (the 1b planning run) | item: decompose-spec mode=extend for Round 1b (the 14 skeletons T108–T121), run after the operator dispositions GATE-G1 | "Yes, covered (Recommended)" — option text: "Record a pre-authorization for the round-1b extend run; it runs after you disposition the first gate's readout. (The gate itself still pauses for your decision.)" (Claude Code session, AskUserQuestion) | recorder's reading: the extend run itself is pre-authorized; GATE-G1's disposition is not; expires: GATE-G2; voided-by: GATE-G1 dispositioned other than PASSED, the operator's revocation, or any spec change other than Amendment 1 | pre-authorization |
| 2026-11-12T03:10:59Z | SETUP | build authorization; OQ-18 (the 1b planning run) | items: the two pre-authorization rows above (2026-11-11T19:01:26Z and 2026-11-11T21:41:28Z) across the Amendment 1 erratum (dac1548; spec SHA256 134431b2…8bfa) | "Yes, both stay (Recommended)" — option text: "Record your words as a confirmation row in the build ledger: the erratum does not void either pre-authorization; any further spec change still does. The build proceeds." (Claude Code AskUserQuestion, 2026-11-12T03:10:59Z) | recorder's reading: both rows stay in force across the erratum (the corrections from the contract reviews, A-20 and A-21); their own voided-by wording is unchanged, and any further spec change still voids them | confirmation |
| 2026-11-12T04:54:39Z | T1 | T1 blocker: a confidentiality-sweep match inside a lockfile integrity hash | item: how the sweep treats lockfile hash tokens | "Mask lockfile hashes (Recommended)" — option text: "I amend the sweep so that, in lockfiles only (pnpm-lock.yaml, package-lock.json, yarn.lock, Cargo.lock), a match lying entirely inside an integrity/checksum hash token is ignored; package names, URLs and every other file stay fully swept. Tested against a private dummy term list (I never open the real one). T1 drops its version override and keeps vitest's exact pin. Recorded in DECISIONS with a generic reason." (Claude Code AskUserQuestion) | recorder's reading: the sweep masks integrity/checksum hash tokens in lockfiles only (DECISIONS Q-23 2026-11-12 T1 rulings addendum); T1 drops its dependency override | decision |
| 2026-11-12T04:54:39Z | T1 | T1 toolchain scope (extends OQ-16 A) | item: Node v26.13.0 and a pinned pnpm through the verified installer | "Yes, install both (Recommended)" — option text: "Add the official Node v26.13.0 archive (checksum-verified, past the release-age floor) and a pinned pnpm (from the npm registry under the floor) to T1's toolchain manifest, inside the worktree. Closes T1's REQ-PLAT-112 gap now instead of deferring it." (Claude Code AskUserQuestion) | recorder's reading: T1 adds both to its toolchain manifest, inside the worktree, checksum-verified and past the floor; no D-T1-4 deferral for them | decision |

## RETURN PASS

| ticket | gates | what the operator must do | re-run line |
|---|---|---|---|
| HUMAN-H1 | operator work, trigger SETUP (blocks nothing) | Record Q-57's round-1 funding and its conditions per the marker checklist (spec §3.8; DECISIONS Q-57); ticks come from the operator's words | n/a (operator work; no implement-spec run) |

## PHASE LOG — Round 1

<!-- The LAST region and the only append target: new entries go at EOF; a new round opens
     `## PHASE LOG — Round <n>`. One entry per event, <= 2 KiB, no markup before the kind:
     `<date -u +%F> — <ID> <kind> — branch · PR · base · summary · **Verify:** … · **Deferrals:** … · **Deviations:** … · chainTip → … · next → …`
     with optional `· ci: … · layer: … · harness: …`. kind ∈ done | blocked | inserted | split | gate |
     pause | round | correction | restored | repair | harness-switch | retroactive. A repair names its gap:
     `repair — close: <what> (<worker>, why)` / `repair — ci: #<n> read pass`; a second close repair in a
     round sets blockedOn. -->

- 2026-11-12 — ROUND1 round — Ledger created by decompose-spec from `docs/2_canonical_spec.md` (SHA256 134431b262833d70ee108ea6a8931792b4c15e53ccd96f0d32c1a9aab8228bfa, Amendment 1 with its erratum); 148 chain rows: 121 implementation tickets (107 in 1a through GATE-G1, 14 skeletons in 1b), 16 HUMAN, 2 GATE, 9 tail; tail=full; plan revisable at run time.
- 2026-11-12 — SETUP done — branch stevenvitali/heniochos-spec1 · PR none (local chain; rolls into #1) · base 1ee692c · worktree /Users/stevenvitali/Heniochos-heniochos-spec1 from the seed commit; autonomy=auto; dispatch subagent (Claude Code general-purpose, opus/xhigh, held and verified); docs-only baseline green; no benchmark set (no repeat-scored metric); HUMAN-H1 to RETURN PASS (blocks nothing) · **Verify:** check-build-memory exit 0 (plain and --planning); plan check 0 violations · **Deferrals:** none · **Deviations:** no per-ticket push or PR (operator: the founding PR #1 is reviewed at the end; program/wave-1 is fast-forwarded at ticket boundaries) · chainTip → stevenvitali/heniochos-spec1 · next → T1 · ci: none-declared (locally-green) · harness: claude-code/claude-opus-5-5/xhigh
- 2026-11-12 — T1 done — branch stevenvitali/heniochos-spec1-t1 · PR local (rolls into #1) · base 7a3dd1b · pnpm workspace with Turborepo and Vitest; the committed release-age floor and lifecycle scripts off; the package template (compiled JS plus .d.ts); the Node v24/v26 matrix; the verified installer for Node v24, Node v26, pnpm and Rust inside the worktree (OQ-16 A as extended by the 2026-11-12T04:54:39Z ruling); the import and API scanner over package-graph.csv; the pack-all and empty-cache install harness; the LV-11 entry point, registry and location-only check-result record; ADR-001 to ADR-011 · **Verify:** tooling 49/49 and template 2/2 on v24.22.2 and v26.13.0; pnpm lv11 6/6; harness 4/4 cells; build and typecheck green; 28 of 29 targeted mutants killed, the survivor covered; both sweeps clean · **Deferrals:** opened D-T1-1, D-T1-2, D-T1-3; closed none · **Deviations:** size about 1,140 code and config lines plus about 570 test lines against 1,050 (no split, the coordinator's direction); TypeScript 6.0.3 over 7.0.2 (ADR-001) · chainTip → stevenvitali/heniochos-spec1-t1 · next → T2 · ci: none-declared (locally-green) · layer: fixture-verified · harness: claude-code/claude-opus-5-5/xhigh
- 2026-11-12 — T2 done — branch stevenvitali/heniochos-spec1-t2 · PR local (rolls into #1) · base 3f6206f · @heniochos/contracts (typebox 1.4.4 its only runtime dependency, no import effects) with the public-API conventions: the error family and Refusal, the factory rule, signal cancellation, stream and handle rules, the diagnostics callback and once-per-process deprecation emitter, one grammar per identifier kind, adopter-schema normalisation to 2020-12, the one code-free validator engine, the I-JSON check and the contracts major; LV-11 checks dx-108.contracts-peers and dx-132.identifiers; the D-T1-5 fix (turbo cacheDir in the worktree); ADR-012 to ADR-021 · **Verify:** contracts 157/157, tooling 79/79 and template 2/2 on v24.22.2 and v26.13.0; pnpm lv11 8/8; pack harness --online 4/4; every non-equivalent targeted mutant killed; both sweeps clean · **Deferrals:** opened D-T2-1 to D-T2-7; closed none (D-T1-5 is fixed and verified, but its DONE flip is held: history mode reads a same-day status date on that row as undated; for the coordinator) · **Deviations:** event kinds take two or more segments (ADR-020, the reserved registries); draft-07 schemas refused, not translated (ADR-021); no absolute deadline in CallOptions until Instant exists (ADR-017) · chainTip → stevenvitali/heniochos-spec1-t2 · next → T3 · ci: none-declared (locally-green) · layer: fixture-verified · harness: claude-code/claude-opus-5-5/xhigh
- 2026-11-12 — T3 done — branch stevenvitali/heniochos-spec1-t3 · PR local (rolls into #1) · base bfe9fe2 · contracts schema pipeline (one TypeBox source per shape, committed 2020-12 files and compiler-derived public types, T2's four included; drift gate; closed-sum spelling lint), the bounded non-generating check over the one engine, canonicalize/digest/keyedDigest (RFC 8785 over I-JSON, unsafe integers and non-finite numbers refused), the X1 identity, ref and entity types at C0 with run class and the REQ-ARCH-218 namespaced pairs, the credential-pattern set with keyed-fingerprint matching and the fake-credential convention, the contracts subpath list and boundary check; six LV-11 checks; ADR-022 to ADR-028 · **Verify:** contracts 191/191, tooling 101/101 and template 2/2 on v24.22.2 and v26.13.0; pnpm lv11 14/14; pack harness --online 4/4; golden vectors computed outside Node reproduced; 13/13 targeted mutants killed; both sweeps clean · **Deferrals:** opened D-T3-1, D-T3-2, D-T3-3; closed none · **Deviations:** none from the contract (RFC 8785's 1E30 sample member dropped as REQ-DX-158 refuses it, ADR-025; format is an annotation in check, ADR-024) · chainTip → stevenvitali/heniochos-spec1-t3 · next → T4 · ci: none-declared (locally-green) · layer: fixture-verified · harness: claude-code/claude-opus-5-5/xhigh
- 2026-11-12 — T4 done — branch stevenvitali/heniochos-spec1-t4 · PR local (rolls into #1) · base c3f112f · the build's own confidentiality and secrets checks: the SD-007 term-list loading contract (CONF_TERMS, a required CONF_TERMS_FLOOR, in memory only, failing closed); one REQ-SCOPE-103 sweep (pre-commit and pre-push; contents, paths, tracked archive members, commit messages, merge commits incl. host-written, refs, tag messages, staged diff, stdin, npm pack output; locations only; the lockfile hash rule carried forward); the REQ-ARCH-1504 digest check with the SD-008 exemptions; the REQ-SCOPE-104 overlap scan (in-memory index, no network); the never-hosted check; the REQ-SCOPE-107 secret scan on T3's pattern set with the provided yes/no rule (SD-009); five LV-11 checks; ADR-029 to ADR-033 · **Verify:** tooling 148/148, contracts 191/191, template 2/2 on v24.22.2 and v26.13.0; pnpm lv11 19/19 with dummy inputs (16/19 without, the three input-reading checks failing closed by design); 28/28 targeted mutants killed; the new sweep as the sweep process on the primary checkout's list clean (50 terms), agreeing with the interim sweep; both interim sweeps clean · **Deferrals:** opened D-T4-1, D-T4-2, D-T4-3; closed none · **Deviations:** none from the contract (no hold status in the LV-11 record: missing operator inputs are coded setup findings, ADR-032) · chainTip → stevenvitali/heniochos-spec1-t4 · next → T5 · ci: none-declared (locally-green) · layer: fixture-verified · harness: claude-code/claude-opus-5-5/xhigh
