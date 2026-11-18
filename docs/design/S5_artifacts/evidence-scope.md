# S5 evidence scope

Recorded at 2026-10-27T00:58:57Z from the worker's date-command heartbeat. This sheet records reading scope, not a reproduced attack result. The main note contains the bounded claims and exact code citations. No source code or paper text is copied into an implementation.

## Primary papers actually read

All four versioned HTML sources were refetched at 2026-10-27T00:36:07Z using `date -u +%FT%TZ`; earlier Python-clock fetch metadata in WIP is superseded. Public source caches remain in the worker WIP, not this artifact. Progent's raw HTML changed on refetch at the same version, so no byte-identity claim is made for its two fetches. Versioned research scope, rather than web-wrapper equality, anchors the claims.

| Source version | Read scope supporting the note | Deliberately not claimed |
|---|---|---|
| CaMeL 2503.18813v2 | §§5.1–5.4,6.3–6.5,7,9–10; Appendices D/E; Appendix F table 10; Appendix I from PDF pages 124–125 because HTML omitted code | Full interpreter proof, replicated benchmark, current upstream behavior, all attack transcripts |
| Fides 2505.23643v2 | §§4–5,7–8; Appendix A semantics/lemma; B/C policy details; D policy text and per-model Tables 4–8; E cost analysis | Deployment theorem, all prompts/traces executed, policy-scoped count equal to full population |
| Progent 2504.11703v3 | §3.2 and §§4.2–8.2; Appendices C–F policy/adaptive/integration material | Audited implementation, universally sound policy generation, exhaustive adaptive adversary |
| Design patterns 2506.08837v3 | §3.1 mechanisms, §4.10 coding case, conclusion and Appendix A | Cross-domain empirical utility or formal proof for unrestricted coding agents |

The CaMeL PDF was read through extracted PDF text, not visually verified by screenshot. Detailed dispositions of unread portions are in the note's closing section. Parent navigation was useful but did not substitute for the worker's own source reads.

## Exact-pin implementation scope

Every non-HEAD blob was read individually with `git -c gc.auto=0 -C <clone> show <full-sha>:<path>`. No tree-wide non-HEAD grep/log-p, checkout, build, dependency install or HEAD move occurred. The new CaMeL clone was prepared by the coordinator as a source-only historical paper-pin clone. None of these narrow screens is represented as a complete vertical-slice implementation audit.

| Repository / full pin | Worker reads | Read-window evidence / limits |
|---|---|---|
| openai/codex c465563aa9626d99420062135b187d299f904f81 | `codex-rs/execpolicy/src/decision.rs` whole; `policy.rs`265–288/397–409 | 2026-10-27T00:34:32Z–00:37:27Z; two files; policy ordering/selection only, not full mediation |
| anthropics/sandbox-runtime c40cf14a65d025e3cd27f071f13a73c12b3b1f92 | `docs/srt-proxy.md`158–193/212–228/254–285 | Same bounded window; one documentation file, no proxy implementation/runtime |
| promptfoo/promptfoo 3d6cdf20755e9058ef8625c5ca31989bfe51e79c | `src/redteam/providers/crescendo/index.ts`124–188/377–402/582–620 | Same bounded window; one file; round/backtrack accounting only, not suite/scorer validation |
| google-research/camel-prompt-injection 45b656a0aaf688626955b12823ec0bd6af9f7df7 | Full `security_policy.py`; `capabilities/__init__.py`; `capabilities/utils.py`; `pipeline_elements/security_policies/{agentdojo_security_policies,banking,slack,travel,workspace}.py` | Initial reads 2026-10-27T00:36:27Z–00:40:27Z; helper reread before 00:57:05Z; eight files; no interpreter/runtime dependency correctness or current-release claim |

The original first read log at 00:37:27Z summarized most reads; 00:40:27Z is the retained date-command upper bound for the initial policy reading window. Later source rereads do not imply a version change. No license-dependent code reuse is proposed: all interfaces and invariants in the note are new design proposals, and any future dependency admission belongs to X3 under normal license/release review.

## Assumption and evidence distinctions

| Claim category | What this unit supplies | Required next evidence |
|---|---|---|
| Formal scope | Primary paper assumptions and exclusions read; no transferred theorem | Exact selected semantics and TCB mapping before any C2 formal claim |
| Historical code behavior | Branch/condition reads and comment disagreement, qualified by outer policy guard | Relevant tests and complete execution path before a runtime claim |
| Published attack/utility outcomes | Source-specific counts and policy scope; not Heniochos observations | Independent owned fixtures, scoped population and controlled experiment |
| Heniochos C0/C1 blocking | Engineered reference-monitor/disclosure examples and failure ordering | Forced calls plus independently observed sink/effect controls and live path |
| C2 usefulness | Conservative rules, finite partitioning, open utility gate | Powered paired utility/attack study with complete cost and missingness |
| Structural document checks | Required local commands recorded in validation sheet | Coordinator review; no self-acceptance |

Accepted notes are derivation inputs: S3 authority; S4 broker; K2 provenance; K3 tool schema; S6 code/text trust; S7/L6 principal/current-disclosure/custody; W1 typed join; I1 invariants; E2 statistics; E5 dataset/suite identity; K6 verifier; H3 fidelity. The source-read heartbeat lists exact read anchors. Current E5/K6 qualifications are preserved. No other note was changed.
