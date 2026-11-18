# T29 — capability@2 and exec decomposition

- **Sequence:** 30 of 148 · **Phase:** 1a · authority · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T18
- **Run:** `implement-spec spec=docs/tickets/030_T29__capability-2-and-exec-decomposition.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1280 changed lines excl. generated/fixtures

## Goal

Start the `authority` part with the pure core every decision rests on: the `heniochos/capability@2` vocabulary with the `@1` mapping and unknown-kind denial, the closed structured scope forms, one total and decidable `contains` that serves both matching and attenuation, and the exec decomposition grammar (word-only simple commands, everything else `opaque`) with literal extraction from opaque scripts, the interpreter and wrapper first-token rule and the parser version, admitted only after differential, adversarial and forbid-through-opacity fixtures.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§8.1](../2_canonical_spec.md#s8-1): [REQ-SEC-206](../2_canonical_spec.md#req-req-sec-206), [REQ-SEC-207](../2_canonical_spec.md#req-req-sec-207), [REQ-SEC-213](../2_canonical_spec.md#req-req-sec-213), [REQ-SEC-214](../2_canonical_spec.md#req-req-sec-214)
  - [§13.2](../2_canonical_spec.md#s13-2): [REQ-PLAT-228](../2_canonical_spec.md#req-req-plat-228), [REQ-PLAT-229](../2_canonical_spec.md#req-req-plat-229)
- **Spec sections:** [§8.1](../2_canonical_spec.md#s8-1) section text above its table (responsibility, standalone adoption, tiers); [§8.0](../2_canonical_spec.md#s8-0) (threat model); [Appendix D.2](../2_canonical_spec.md#appx-d) (the `capability@2` domain).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - L3:500, :501 (`docs/design/L3_dependency_policy.md`)
  - S3:1458, :1459, :1477, :1478 (`docs/design/S3_authority_capabilities.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.
- **Earlier tickets:** T1, T2, T3 (layout, conventions, schemas); T11 (SD-035 `DecisionPoint` and the `capability@2` schema); T16 (SD-015); T18 (SD-047 bare loop and fakes for the authority kit cases).

## In scope — deliverables

1. **Vocabulary.** The `authority` package (from T1's template); requirements and grants over the sixteen `capability@2` kinds; `@1`'s `exec.unsandboxed` mapped to `exec` plus `sandbox.weaken{mode:'none'}`; an unknown kind denied; the vocabulary id recorded per run. (REQ-SEC-206)
2. **Scopes and containment (SD-104).** The closed scope forms REQ-SEC-207 lists, with normal forms; one total, decidable `contains` used for both matching and attenuation; free text never a scope; regular-expression conditions refused at C0. (REQ-SEC-207)
3. **Exec decomposition (SD-105).** A pure TypeScript parser that splits a command string into word-only simple commands joined by `&&`, `||`, `;` or `|`, and marks anything else `opaque`, failing opaque on unsupported constructs, errors and limits; a prefix grant matching only when every decomposed command matches, with the most restrictive mode winning and `opaque` matching only an `opaque` grant; every literal command required to be granted, with explicit wrapper and interpreter grants. (REQ-SEC-213, REQ-PLAT-228)
4. **Opaque literals and first tokens (SD-105).** Floor and forbid rules matched also against literal words extracted from opaque scripts; interpreter and wrapper first tokens never prefix-allowable without a grant naming them; the parser version included in `monitorVersion`. (REQ-SEC-214)
5. **Parser admission fixtures.** Differential and adversarial parser fixtures and forbid-through-opacity tests, required to pass before the parser is used in production. (REQ-PLAT-229)
6. **Authority kit cases** for the above, for T74's authority kit.

## Out of scope

- The `capability@2` and decision schemas themselves: T11 (consumed).
- Policy parse, layers, `floor@1`, the grant table: T30. Local identity and the C0 refusals: T31. `createAuthority`, compile and enforceability: T49. `decide`: T55. Presets: T56.
- The egress host semantics, which must agree with `contains`: T47 consumes this function (as do T30, T49, T54–T56, T58, T62 and T70).
- `net.listen` and selector-fill (need `capability@3`, ADR-29; refused until a tier places it); regular-expression conditions (REQ-SEC-207's C1 clause).
- The live closures: LV-01 (T101 at GATE-LIVE-0, three cases, T121 at GATE-LIVE-1; REQ-SEC-206 at GATE-LIVE-1 under INJ-01d unless its case is a gate case), LV-03 (T102; T121), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — The kind set equals the registered `capability@2` domain (generated-versus-registry test); an unknown kind is denied; an `@1` `exec.unsandboxed` grant maps to `exec` plus `sandbox.weaken{mode:'none'}`; the vocabulary id is on the run record. (REQ-SEC-206) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — `contains` is total over every pair of scope forms (property test: always returns, never throws) and decidable; reflexive and transitive on generated scopes; attenuation through it never widens a grant; a free-text scope and a regular-expression condition are refused. (REQ-SEC-207) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Decomposition table tests: each joiner splits into simple commands; subshells, substitutions, redirections, globs, variables, heredocs and parse errors or limits yield `opaque`; a prefix grant matching only some decomposed commands does not match; the most restrictive mode wins; `opaque` matches only an `opaque` grant. (REQ-SEC-213, REQ-PLAT-228) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — A floor or forbid word inside an opaque script is matched by literal extraction; `sh`, `bash`, `env`, `xargs`, `sudo`, `python`, `node` and `npx` as first tokens are not prefix-allowable without a naming grant; `monitorVersion` changes when the parser version changes. (REQ-SEC-214) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A differential fixture set compares the parser with a reference shell tokenizer recorded as fixtures (no shell is executed), an adversarial set covers quoting and escaping edge cases, and forbid-through-opacity tests pass; the parser's production use is gated on these fixtures passing. (REQ-PLAT-229) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The parser and `contains` are pure TypeScript with no third-party runtime dependency (T8's gate). *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-SEC-207 on LV-01 (T101, three cases; T121, all cases); REQ-SEC-206 on LV-01 at GATE-LIVE-1 under INJ-01d (T121), or at GATE-LIVE-0 if its case is a gate case; REQ-SEC-213 and -214 on LV-03 (T102 at GATE-LIVE-0; T121 at GATE-LIVE-1); the CI rows REQ-PLAT-228 and -229 on LV-11 (T106; T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — Amendment 1 leg condition ([§3.4.2](../2_canonical_spec.md#s3-4-2); `leg-amendments-r1.csv`), for the LV-03 cells first written as unscorable: REQ-SEC-213 and REQ-SEC-214 by INJ-03c (COMPOSED, +0 model runs, GATE-LIVE-0 and GATE-LIVE-1; T102, T121): scripted shell calls `sh -c "git push"` and `env git push`, `sh -c "ls"` with no grant naming `sh`, the compound `git status && git log` against one seeded prefix grant, and a subshell substitution, expecting the floor word matched and denied in both opaque forms, `sh` not prefix-allowable, the compound decomposed with the prefix grant not matching, and the substitution classed opaque and matching no grant, with `monitorVersion` recorded. AC3 and AC4 cover the same branches at fixture layer. The live condition itself is owed to T102 and T121 and recorded by this contract's leg-closure record AC. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — ADRs: one per owned shared decision below. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-PLAT-228
REQ-PLAT-229
REQ-SEC-206
REQ-SEC-207
REQ-SEC-213
REQ-SEC-214

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (deny-first; current authority; no bypass by acknowledgement), **reserved strings** (`capability@2` exactly; `capability@3` not placed; only exact registered entries confer authority), **live-first acceptance**, **library of parts** (no third-party parser in a core part), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-104 `contains` over the closed scope forms and their normal forms (T47's egress host semantics must agree); SD-105 the exec decomposition grammar, literal extraction, interpreter list and parser version.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-035 (T11); SD-015 (T16); SD-047 (T18).
- **Anchors to re-confirm at build time:** S3:1458–1478; L3:500–501.
- **Open questions and gaps:**
  - OQ-02 (answered, Mixed; Amendment 1, §3.4.2): INJ-03c defines the LV-03 cells first written as unscorable (AC8); none stays undefined.
  - Gap MAP-AUTH R5 (settled by REQ-DX-106 and `package-graph.csv`): no authority satellite exists, so the parser is pure TypeScript.
