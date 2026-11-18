# X3r1 — Repair of the architecture-gate readout against fixed rulings, and completion of the convergence records

**Stream:** X · **Kind:** review (append-only repair of the frozen, unaccepted X3 return)  
**Researched:** 2026-11-02  
**Author:** fresh-context Devin subagent_general worker for X3r1 (Claude Opus 5.5 XHigh, launched by the program coordinator; runtime verification is the coordinator's)  
**Ledger rows covered:** X3r1  
**Allocated REQ range:** REQ-ARCH-1000 … REQ-ARCH-1099  
**Pins:** Local frozen parent `docs/design/X3_architecture_and_g2_readout.md` SHA-256 `bf10987d4f1d1b5ef3843bf6cd8c14e3ae3635ad9d0702d797ea9cb6a4091670` and its manifest `docs/design/X3_artifacts/final-manifest.json` SHA-256 `c05f9e15fe97c5320d0d07d10e7deae25b567459befb3cfe08661e40dd4743a0` (62 paths, verified unchanged); every other local program file read is pinned by SHA-256 in the proposed `sources.csv` rows and in `docs/planning/work/X3r1/source-read-log.md`. No external repository, specification, package or web page was read; no new external pin is proposed.  
**Confidence overall:** high for the mechanical results (option-by-ruling sweep, row scans, exact-prefix qualification rows, parent byte-identity); medium for the corrected options and qualifications, which are derivations over operator rulings and accepted notes read here; no runtime, fixture, live or public evidence exists or is claimed.

## 1. Scope, acceptance boundary and merge order

<a id="x3r1-scope"></a>
**What this note does.** It repairs the frozen X3 return (`docs/design/X3_architecture_and_g2_readout.md`) after its independent acceptance review ([failure record](../planning/reviews/2026-11-02_X3_acceptance_readout_failure.md), recorded 2026-11-02T20:44:41Z). It covers the seven required repairs and the six optional items listed there:
- It sweeps every Q-22 option mechanically against every applicable fixed operator ruling, read in full (§3), and supplies a complete corrected G2 readout that supersedes the parent's §15 (§4).
- It removes the remaining pending-clause residuals and fixes one interpretation for the parent's landing phrase "on the X3-selected bindings" (§5).
- It completes the contradiction register (§6) and the ADR register (§7).
- It records precise hygiene qualifications (§8), completes two half-rulings, two label-only observation contributions and the compressed question-map row (§9), and carries the six optional items (§10).
- Its coordinator-only qualification rows and their preservation report are described in §11.

The exact precedence map over the parent is in §2. Parent content that the map does not name stands as frozen.

**What it does not do.**
- It edits no parent path. All 62 manifest paths and the manifest itself were byte-identical at every check (§11; `X3r1_artifacts/preservation-report.json`).
- It does not re-score the parent. The parent's initial verdict, **5 PASS / 5 PARTIAL / 2 FAIL**, is retained.
- It writes no product code, runs no spike, Docker, network, install or hosted call, makes no paid call (STOP-PAID is active in this WIP), and opens nothing.
- It satisfies no observation obligation. Every execution, Linux-workflow, paid, Q-22 and Q-23 gate stays open.
- The runner-only Linux completion (S1r1) remains preparation only: READY_FOR_INVENTORY_REVIEW, no runner has run, and its inventory workflow has no operator approval ([S1r1:13–14](../research/S1r1_linux_enforcement.md)).
- It does not answer, pre-fill or infer Q-22. It names no accepted unit as a work-bearer.

**Merge order (qualified acceptance).** If this repair is independently accepted, the coordinator:
1. accepts X3r1 and merges this note's own proposed rows;
2. accepts the parent as qualified by X3r1 and merges the parent's proposed rows verbatim;
3. appends the coordinator-only qualification rows in `X3r1_artifacts/parent-qualification-findings.csv` (23 rows) and `X3r1_artifacts/parent-qualification-observations.csv` (3 rows) after the parent's rows.

No parent proposal merges before qualified acceptance. Q-22 is presented only after both acceptances, using §4 of this note.

**Design depth.** X3r1 owns no product part or integration contract. It is a review repair, so meta-plan §8's per-part items (interfaces, state machines, resources and so on) apply only where this note changes a parent part. That happens in one place: the §5.2 standalone-adoption story (§10 item 2). Acceptance layer of everything here: **engineered**. The mechanical checks are `local-measurement` over program files.

## 2. Precedence map over the frozen parent

<a id="x3r1-precedence"></a>
Each row below names a parent location (`X3:<line>` = line in the frozen parent note) and what X3r1 does to it. **Supersedes** means the parent text is replaced for every downstream use by the X3r1 location named. **Qualifies** means the parent text stands except for the stated correction. **Stands** means it is reviewed and unchanged. Everything in the parent that no row names stands as frozen.

| # | Parent location | Parent statement or row (abridged) | X3r1 action | Where |
|---|---|---|---|---|
| P1 | §15, X3:1485–1542 | the whole G2 operator readout Q22-1 … Q22-10 | **supersedes** | §4 |
| P2 | §15 intro X3:1488; Q22-8 X3:1532 | "options vary only unfixed boundaries" | **supersedes** (with P1) | §3, §4 |
| P3 | F12 claim X3:1476; FND-X3-010 | "offers only options that vary unfixed boundaries" | **qualifies**: clause contradicted (Q22-1 B against Q-42; Q22-3 B and Q22-4 C against G1-2; §3) | §3, F1, F2; qualification row FND-X3-010 |
| P4 | §17 item 1 X3:1559 | "B and C now vary only unfixed boundaries" | **qualifies**: the historical disposition record stands; its claim is corrected by §3–§4 | §3 |
| P5 | Question coverage A2 X3:1611 | "met after the peer-driven corrections" | **qualifies**: not met by the parent (Q22-1 B contradicts Q-42); met only through §4 after independent acceptance | §4, closing |
| P6 | §1 X3:20 | fixed-ruling list "Q-42 Windows lower tier at C0" | **qualifies**: Q-42 restated in full (§3 ruling index) | §3.1 |
| P7 | §2.1 X3:79–88; §15 Q22-8 | ladder rounds 1–4 | **qualifies**: fixed placements made explicit (REQ-SEC-111 and Bun/Deno conformance in C1; Linux C0 claim after runner evidence; one remote backend) | §4 Q22-8 |
| P8 | §15 Q22-5 X3:1517 | C0 fallback covers contention only | **supersedes** (with P1): composite crash-atomicity failure path added | §4 Q22-5; §10 item 3 |
| P9 | §7 intro X3:548; closing X3:594; F4 X3:1378–1387; FND-X3-004 | "lists every cross-note conflict surfaced by the routed rows" | **qualifies**: six routed conflict rows indexed CR-42 … CR-47; completeness bounded by the §6 scan | §6, F4; qualification row FND-X3-004 |
| P10 | §7 CR-07 X3:558 | "keystore master with custody-process MAC verify" ruled | **qualifies**: custody-process clause pending Q22-7b | §5 |
| P11 | §7 CR-18 X3:569 | "Open question 2 records it" | **qualifies**: it is open question 6 (X3:1638) | §6 |
| P12 | REQ-ARCH-907 X3:1653; coverage A1 X3:1610 | "CR-01…CR-40" | **qualifies**: CR-01 … CR-41 (X3) plus CR-42 … CR-47 (X3r1); REQ-ARCH-1000 | §6 |
| P13 | REQ-ARCH-915 X3:1661 | readout presented after acceptance | **qualifies**: the readout presented is X3r1 §4; REQ-ARCH-1001 | §4 |
| P14 | §6 intro X3:473 | "Every ADR keeps its refresh conditions" | **supersedes**: only ADR-01–05 and ADR-33 had an explicit *Refresh:* clause; ADR-14 and ADR-32 had informal X5-refresh statements | §7, F5 |
| P15 | ADR-01 … ADR-35 X3:475–543 | decisions | **qualifies** each with alternatives, sources, evidence class and refresh condition, or a carried pointer | §7 |
| P16 | ADR-22 item 1 X3:517; FND-I1-014 (a); FND-S7-011; FND-I2-007 | forward-move authority | **qualifies**: I2 qualification item 1 restated in full | §10 item 1; qualification rows FND-I1-014, FND-S7-011, FND-I2-007 |
| P17 | §5.2 X3:379–425 | no standalone-adoption story | **qualifies**: story supplied | §10 item 2 |
| P18 | §4.2 run row X3:221 | "ledger `RunWriter`" as semantic owner | **qualifies**: fenced writer, not semantic owner | §10 item 4 |
| P19 | approval-contract:338 duty | receiving-run header storage "remains X3/X4" | **qualifies**: bound to the transaction domain; REQ-ARCH-1008 | §10 item 5 |
| P20 | §2 X3:29, X3:42 | C1 deadline waker in the `scheduler` package | **qualifies**: package boundary left to X4 per R5:412 | §10 item 6 |
| P21 | §8 X3:599 | citation "X2:145–704" | **qualifies**: the twelve gap-record lines actually read | §8 |
| P22 | REQ-ARCH-930 X3:1676 | source finding F2 | **qualifies**: F1 and ADR-09 / Q22-7 | §8 |
| P23 | F8 X3:1429; FND-X3-008 | Status VERIFIED | **qualifies**: PARTIALLY VERIFIED | §8; qualification row FND-X3-008 |
| P24 | F11 X3:1468; FND-X3-011 | Retrieved 2026-11-02T20:24:00Z | **qualifies**: stamp postdates freeze; count reproduced | §8; qualification row FND-X3-011 |
| P25 | F4 X3:1384; F12 X3:1480 | windows ending 2026-11-02T19:36:10Z | **qualifies**: end stamp in no log; logged bounds given | §8 |
| P26 | §13 row 51 X3:1336 | twelve note groups as one "answered (design)" | **supersedes**: 35 per-question rows | §9.3 |
| P27 | rows FND-S4-023, FND-X1-001, FND-W1-010, OBS-S4-002, FND-U6r2-002, FND-U1-011, FND-R6-019, FND-E3-012, FND-L7-008 | Q-22-dependent choice stated without the pending clause | **qualifies** | §5; qualification rows |
| P28 | rows FND-W1-018, FND-S4-024, FND-U4-016, FND-U1-007, FND-U1-015, FND-U4-002 | conflicts ruled only in their rows | **qualifies** (index; W1-018 aligned with S6; U1-007 pointer) | §6; qualification rows |
| P29 | rows FND-S2-015, FND-I1-015, OBS-W3-002, OBS-L6-002 | half-rulings and label-only contributions | **qualifies** | §9; qualification rows |
| P30 | landing phrase "on the X3-selected bindings" in 448 of 495 parent finding rows; "on the selected bindings" in FND-X3-005 | — | **qualifies** by one interpretation finding, FND-X3r1-003, which also maps the parent §15 anchors and option letters to X3r1 §4, gives the general rule for Q-22-varied tier placements, and reads "after independent X3 acceptance" (294 rows) as after X3r1 and qualified-X3 acceptance | §5.2, §4 |
| P31 | open-question and *What I did not examine* numbering X3:1621–1642 | out of order (cosmetic) | **stands** (noted) | — |
| P32 | NFT-3 row X3:627 "one sandboxed `true` ~11–13 ms" | the reviewer's reading of the S1 sheet: "Seatbelt total time is 10.8–12.1 ms" (failure record line 126) | **stands**, with the reviewer's figure recorded; the S1 sheet was not re-read here | *What I did not examine* |
| P33 | context row X3:53; ADR-28 X3:529 | "C1 rewind/omit" without a Q-22 clause | **qualifies**: the Q22-8 A placement, recommended, pending operator (Q22-8 B moves it to C2) | §5.1; §7 row 28; qualification row FND-U6r2-002 |
| P34 | X3:29 (shared `engine-adapters` package); CR-12 X3:563 | the shared package stated as an X3 change | **qualifies**: it exists in spec 1 unless the Q22-3 answer is C | §5.1; qualification rows FND-U1-011, FND-R6-019 |

## 3. Option-by-ruling sweep of every Q-22 option

<a id="x3r1-sweep"></a>
### 3.1 Method and ruling index

Each fixed ruling below was read in full in this context: DECISIONS 1–124, 313–325 and 369–493, and approval-contract 305–354 and 460–489. Each of the 31 parent options (Q22-1 … Q22-10, with 7a and 7b) was then checked against each ruling. So were the two new X3r1 options, Q22-3 D and Q22-4 D. They take new letters so that no parent option letter changes meaning. The check records one verdict per cell. One standard applies to every option: **✗** only where the option, as worded, cannot be carried out without violating the ruling's selected text. Narrowing or enlarging a catalogue target or tier hypothesis is **c**, with the narrowing disclosed in the option text. The meta-plan calls its catalogue rows "a research-and-design target, not a decision" whose "Tiers are hypotheses that X4 finalizes" ([meta-plan:109](../1_meta_plan.md)). Q-19's interpretation points to "Meta-plan §5 (tier hypotheses)" (DECISIONS:89), and Q-22 itself covers the "durability engine" and evaluation scope (DECISIONS:119).
- **✓** compatible;
- **c** compatible only under a stated condition, now written into the option text of §4;
- **✗** contradicts the ruling's selected text as worded, so the option is withdrawn as "requires reopening …; not asked here";
- **·** the ruling's selected text does not constrain the option's subject.

The data (`gen/sweep-data.mjs`) and generator (`gen/sweep.mjs`) are in the WIP. The generator writes [`X3r1_artifacts/g2-option-ruling-sweep.csv`](X3r1_artifacts/g2-option-ruling-sweep.csv): 33 options × 22 rulings = 726 rows, each with the DECISIONS lines read and a reason. It also checks mechanically that every withdrawn option carries an ✗ verdict and that every applicable ruling is named in the §4 item's *Fixed* line.

| Code | Ruling (selected text, paraphrased per Q-16) | Lines read |
|---|---|---|
| Q-16 | answers recorded as the selected option label and description as presented; no verbatim operator text | DECISIONS:5, 49–54 |
| Q-17 | research spend capped at about USD 150; any new account or paid plan needs operator approval | DECISIONS:58–63 |
| Q-19 | one spec covering the whole vision with a hard Core plus extension tiers; round 1 a small live-verified core (real model, real sandbox, real ledger, one eval) | DECISIONS:87–89 |
| Q-20 | library of parts: ledger, sandbox, model adapter, eval/experiment plane, tracing and durable effects each work standalone; kernel and reference agent are optional compositions | DECISIONS:95–97 |
| G1-1 | parts adopters; standalone adoption is the first acceptance test; every part has its own docs and conformance kit | DECISIONS:106, 113 |
| G1-2 | a platform of parts whose differentiator is one record and enforced safety for every run, native or hosted, with a lab on that record | DECISIONS:107, 113 |
| G1-3 | both product and library; the product uses only public SDK APIs; product defaults live in compositions; "C0 still holds about 17 parts, so X4 must size each minimally" | DECISIONS:108, 113 |
| G1-4 | two first-class adapters plus a generic ACP client at C1; every participant has a declared fidelity record and runs inside a Heniochos sandbox by default | DECISIONS:109, 113 |
| G1-5 | coding is the C0 reference domain; research is a second composition at C1 | DECISIONS:110, 113 |
| G1-6 | no visual builder in spec 1; definitions are versioned declarative documents | DECISIONS:111, 113 |
| Q-35 | copying from OSI-licensed code is allowed subject to that licence's obligations | DECISIONS:319–324 |
| Q-41 | the C0 sandbox wraps every agent-spawned command and fails closed with a typed reason; weaker modes exist only as named capabilities granted through authority | DECISIONS:373–375 |
| **Q-42 (in full)** | Windows enforcement needs a native helper plus an elevated install or MXC (Windows 11 24H2+). At C0, Windows refuses sandboxed execution with a typed reason unless a helper or MXC is present; **full Windows enforcement is a C1 deliverable (REQ-SEC-111)**. X4 places REQ-SEC-111 in C1, and OBS-S1-002 stays open until a Windows 11 24H2+ machine is available. | DECISIONS:380–383 |
| Q-43 | the macOS backend uses `/usr/bin/sandbox-exec` at a fixed path, re-checked at every macOS major release, with an explicit fallback plan | DECISIONS:389–391 |
| Q-44 | the Linux legs run on the runner-only completion (S1r1); X4 depends on it so the C0 Linux live path is measured before the live-core plan; Windows stays an observation obligation | DECISIONS:397–399 |
| Q-46 | Node LTS is the reference runtime; core parts use only `node:` APIs; Bun and Deno get conformance runs at C1, with no C0 promise | DECISIONS:412–414 |
| Q-47 | Q-6's seven-day release-age floor stands; a release flagged as a security fix may skip it only after a recorded review | DECISIONS:420–422 (Q-6: 34) |
| Q-48 | captured content is encrypted under its scope key from its first write at C0 and never stored in plaintext; a separate keystore with destruction and zeroization in the C0 fixture; plaintext export is an explicit opt-in | DECISIONS:428–430 |
| Q-49 | no Gemini credential; Gemini is not a first-class participant | DECISIONS:436–438 |
| Q-50 | no build-round budget now; X4 presents the budget question with its C1 plan | DECISIONS:444–446 |
| Q-51 | no second remote-sandbox account and no local microVM runtime; X4 re-presents if a second backend is needed | DECISIONS:453–455 |
| AC-483 | "C0 round 1 basic durable approval; C1 round 2 external mediation/reviewer/once-egress only after original gates" | approval-contract.md:483 |

Three rulings constrain no architecture option: Q-18 (dispatch, DECISIONS:67–83), Q-45 (landscape addendum, :404–406), and Q-52/Q-53 with the 2026-11-02 addendum (program model and operating mode, :459–474 and 483–493). Q-16 and Q-17 apply uniformly. They are stated once in the readout preface (§4) and checked per option where an option implies an account or a hosted service.

### 3.2 Matrix

| Option (status) | Q-16 | Q-17 | Q-19 | Q-20 | G1-1 | G1-2 | G1-3 | G1-4 | G1-5 | G1-6 | Q-35 | Q-41 | Q-42 | Q-43 | Q-44 | Q-46 | Q-47 | Q-48 | Q-49 | Q-50 | Q-51 | AC-483 |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Q22-1A (offered, conditions written in) | ✓ | · | ✓ | ✓ | ✓ | · | · | ✓ | · | · | · | ✓ | ✓ | ✓ | c | c | c | · | · | · | · | · |
| Q22-1B(parent) (withdrawn) | ✓ | · | · | · | · | · | · | c | · | · | · | ✓ | ✗ | ✓ | c | ✓ | · | · | · | · | · | · |
| Q22-1C (offered, conditions written in) | ✓ | · | ✓ | c | c | · | · | ✓ | · | · | · | c | ✓ | c | c | c | c | · | · | · | · | · |
| Q22-2A (offered) | ✓ | · | · | ✓ | ✓ | · | · | · | · | · | ✓ | · | · | · | · | ✓ | ✓ | · | · | · | · | · |
| Q22-2B (offered, conditions written in) | ✓ | · | · | ✓ | ✓ | · | · | · | · | · | ✓ | · | · | · | · | c | ✓ | · | · | · | · | · |
| Q22-2C (offered, conditions written in) | ✓ | · | · | ✓ | · | · | · | · | · | · | c | · | · | · | · | c | c | · | · | · | · | · |
| Q22-3A (offered, conditions written in) | ✓ | ✓ | ✓ | ✓ | · | ✓ | · | · | · | · | · | · | · | · | · | · | c | ✓ | · | · | · | · |
| Q22-3B(parent) (withdrawn) | ✓ | c | · | c | · | ✗ | · | · | · | · | · | · | · | · | · | · | c | c | · | · | · | · |
| Q22-3C (offered, conditions written in) | ✓ | · | c | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · |
| Q22-3D (new (X3r1)) | ✓ | c | ✓ | c | · | ✓ | · | · | · | · | · | · | · | · | · | · | c | ✓ | · | · | · | · |
| Q22-4A (offered, conditions written in) | ✓ | · | ✓ | ✓ | · | ✓ | · | · | · | · | · | · | · | · | · | ✓ | c | ✓ | · | · | · | · |
| Q22-4B (offered-reworded) | ✓ | c | · | · | · | c | · | · | · | · | · | · | · | · | · | · | c | c | · | · | · | · |
| Q22-4C(parent) (withdrawn) | ✓ | c | · | · | · | ✗ | · | · | · | · | · | · | · | · | · | · | · | c | · | · | · | · |
| Q22-4D (new (X3r1)) | ✓ | c | c | ✓ | · | ✓ | · | · | · | · | · | · | · | · | · | · | c | c | · | · | · | · |
| Q22-5A (offered, conditions written in) | ✓ | · | ✓ | · | c | · | · | · | · | · | · | · | · | · | · | ✓ | · | ✓ | · | · | · | ✓ |
| Q22-5B (offered, conditions written in) | ✓ | · | ✓ | · | ✓ | · | · | · | · | · | · | · | · | · | · | · | · | ✓ | · | · | · | c |
| Q22-6A (offered) | ✓ | · | ✓ | · | · | · | · | · | · | · | · | · | · | · | · | · | · | ✓ | · | · | · | · |
| Q22-6B (offered) | ✓ | · | ✓ | · | · | · | · | · | · | · | · | · | · | · | · | · | · | ✓ | · | · | · | · |
| Q22-6C (offered, conditions written in) | ✓ | · | c | · | · | · | · | · | · | · | · | · | · | · | · | · | · | ✓ | · | · | · | · |
| Q22-7aA (offered) | ✓ | · | · | ✓ | ✓ | · | · | · | · | · | · | · | · | · | · | · | · | ✓ | · | · | · | · |
| Q22-7aB (offered, conditions written in) | ✓ | · | · | c | c | · | · | · | · | · | · | · | · | · | · | · | · | ✓ | · | · | · | · |
| Q22-7bA (offered) | ✓ | · | · | · | · | · | · | · | · | · | · | · | · | · | · | ✓ | · | ✓ | · | · | · | · |
| Q22-7bB (offered, conditions written in) | ✓ | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | c | · | · | · | · |
| Q22-7bC (offered, conditions written in) | ✓ | · | · | · | · | · | · | · | · | · | · | · | · | · | · | c | · | c | · | · | · | · |
| Q22-8A (offered, conditions written in) | ✓ | · | ✓ | · | · | · | c | ✓ | ✓ | ✓ | · | ✓ | c | ✓ | c | c | · | ✓ | · | c | c | ✓ |
| Q22-8B (offered, conditions written in) | ✓ | · | ✓ | · | · | · | c | ✓ | c | ✓ | · | ✓ | c | ✓ | c | c | · | ✓ | · | c | c | ✓ |
| Q22-8C (offered, conditions written in) | ✓ | · | c | · | · | · | c | ✓ | ✓ | ✓ | · | ✓ | c | ✓ | c | c | c | c | · | c | c | ✓ |
| Q22-9A (offered, conditions written in) | ✓ | · | ✓ | · | · | ✓ | · | · | ✓ | · | · | · | · | · | · | · | · | ✓ | · | c | · | · |
| Q22-9B (offered, conditions written in) | ✓ | · | c | · | · | ✓ | c | · | ✓ | · | · | · | · | · | · | · | · | ✓ | · | c | · | · |
| Q22-9C (offered, conditions written in) | ✓ | · | c | · | · | ✓ | · | · | ✓ | · | · | · | · | · | · | · | · | · | · | c | · | · |
| Q22-10A (offered, conditions written in) | ✓ | · | · | ✓ | · | ✓ | ✓ | ✓ | · | · | ✓ | ✓ | · | ✓ | · | · | c | · | ✓ | · | c | · |
| Q22-10B (offered, conditions written in) | ✓ | · | · | ✓ | · | ✓ | ✓ | ✓ | · | · | ✓ | ✓ | · | ✓ | · | · | ✓ | · | ✓ | · | c | · |
| Q22-10C (offered, conditions written in) | ✓ | c | · | ✓ | · | c | · | c | · | · | · | · | · | ✓ | · | · | ✓ | · | ✓ | · | c | · |

Verdict totals over 726 cells: ✓ 140, c 79, ✗ 3, · 504.

<a id="x3r1-withdrawn"></a>
### 3.3 Options that contradict a fixed ruling as worded

| Option (parent wording) | Ruling | Why it contradicts | Disposition in §4 |
|---|---|---|---|
| Q22-1 B: "TypeScript only, no native helpers (Windows enforcement stays refused indefinitely; PTY via script-style fallback)" | Q-42 | Q-42's question records that Windows enforcement "needs a native helper" (DECISIONS:380). Its selected text makes "full Windows enforcement … a C1 deliverable (REQ-SEC-111)" (:381), and X4 places it in C1 (:383). With no native helpers, REQ-SEC-111 can never be delivered. | withdrawn: requires reopening Q-42; not asked here |
| Q22-3 B: "Adopt one durable engine as the execution substrate from C1, with the ledger as a projection" | Q-21 G1-2 | G1-2's differentiator is "one record and enforced safety for every run" (:107). Under this option an engine journal is the run record and the ledger a projection of it. Accepted R6 §5.2 rejected "Engine journal as the record; the ledger as a projection of engine history" ([R6:666](../research/R6_durable_engine_adapters.md)), as did R2 §3.2 ([R2:363](R2_ledger_design.md)). Its Q-20 cell is **c**, not ✗: Q-20's "standalone" means adoptable without the kernel and other parts, and the option's engine dependence is disclosed. | withdrawn: requires reopening Q-21 G1-2; a compatible new option D (one engine as the default workflow driver at C1, ledger the sole record) is offered |
| Q22-4 C: "An external tracing platform as the trace store of record" | Q-21 G1-2 | It creates a second record outside Heniochos (:107). Accepted T1 §3.2 rejected "Store traces in an OTel backend as the system of record" ([T1:398](T1_otel_mapping.md)). | withdrawn: requires reopening Q-21 G1-2; a compatible new option D (external destinations as the only trace UI, ledger the sole record) is offered |

The other 28 parent options are compatible as worded or under a stated condition. Two corrections from the internal peer pass (§14):
- **Q22-3 C and Q22-9 C are reinstated.** The phase-1 candidate had withdrawn them against Q-19, which over-read the ruling (§3.5).
- **Q22-4 B is compatible with G1-2 only as a derived projection of the ledger.** §4 makes that explicit, as the parent's own recommendation text ("never a second record") already implied.

### 3.4 Applicable rulings missing from the parent's *Fixed* lines

| Item | Applicable rulings (sweep; Q-16/Q-17 stated in the preface) | Named in the parent *Fixed* line | Applicable but missing from the parent *Fixed* line |
|---|---|---|---|
| Q22-1 | Q-19, Q-20, G1-1, G1-4, Q-41, Q-42, Q-43, Q-44, Q-46, Q-47 | Q-46, Q-41, Q-42 | **Q-19, Q-20, G1-1, G1-4, Q-43, Q-44, Q-47** |
| Q22-2 | Q-20, G1-1, Q-35, Q-46, Q-47 | Q-47, Q-35 | **Q-20, G1-1, Q-46** |
| Q22-3 | Q-19, Q-20, G1-2, Q-47, Q-48 | Q-19, Q-20 | **G1-2, Q-47, Q-48** |
| Q22-4 | Q-19, Q-20, G1-2, Q-46, Q-47, Q-48 | Q-48, Q-19 | **Q-20, G1-2, Q-46, Q-47** |
| Q22-5 | Q-19, G1-1, Q-46, Q-48, AC-483 | Q-48, AC-483 | **Q-19, G1-1, Q-46** |
| Q22-6 | Q-19, Q-48 | Q-48 | **Q-19** |
| Q22-7 | Q-20, G1-1, Q-48, Q-46 | Q-48 | **Q-20, G1-1, Q-46** |
| Q22-8 | Q-19, G1-3, G1-4, G1-5, G1-6, Q-41, Q-42, Q-43, Q-44, Q-46, Q-48, Q-50, Q-51, AC-483, Q-47 | Q-19, Q-21, G1-4, G1-5, Q-41, Q-42, Q-48, AC-483 | **G1-3, G1-6, Q-43, Q-44, Q-46, Q-50, Q-51, Q-47** |
| Q22-9 | Q-19, G1-2, G1-5, Q-48, Q-50, G1-3 | Q-19, Q-21, G1-5, Q-50 | **G1-2, Q-48, G1-3** |
| Q22-10 | Q-20, G1-2, G1-3, G1-4, Q-35, Q-41, Q-43, Q-47, Q-49, Q-51 | Q-20, Q-21, Q-41 | **Q-35, Q-43, Q-47, Q-49, Q-51** |

The reviewer named Q-46 in Q22-2, Q-44/Q-46/Q-51 in Q22-8, Q-43/Q-51 in Q22-10 and the full Q-42 text in Q22-1 (and Q22-8). The sweep reproduces all of them and finds the rest. In the parent's Q22-1 and Q22-8 *Fixed* lines, Q-42 appears only as its C0 clause. §4 lists every applicable ruling with its DECISIONS line.

### 3.5 Q22-9 option C, and every scope-narrowing option, against Q-19

As the reviewer asked (failure record line 161), Q22-9 C is **qualified**, not withdrawn.
- Q-19 fixes "One spec covering the whole vision with a hard Core plus extension tiers and a staged build ladder", with a small live-verified round 1 (DECISIONS:87). It does not fix the catalogue's contents or tiers. Its interpretation points to the meta-plan's tier hypotheses (:89). The catalogue's rows are "a research-and-design target, not a decision", and their tiers "are hypotheses that X4 finalizes" (meta-plan:109). The catalogue itself shows that "C4 / non-goal for spec 1" is a possible outcome (meta-plan:156).
- Deferring governed promotion and the production-to-dataset loop beyond spec 1 therefore **narrows** the whole-vision scope. It drops catalogue rows 31–32 (C2; meta-plan:146–147) from spec 1. It does not contradict Q-19's selected text.
- The option is offered, and it states that narrowing in its text.

The same standard applies to every option that narrows or enlarges scope. All are **c**:

| Option | What it narrows or enlarges | Disclosed in §4 |
|---|---|---|
| Q22-3 C "No engine adapters in spec 1" | catalogue row 36 (durable-engine adapters, C2; meta-plan:151); Q-8's working hypothesis "engine adapters as extensions" (DECISIONS:36), which G2 may re-present (:23); Q-19's whole-vision scope | yes |
| Q22-9 C | catalogue rows 31–32; Q-19's whole-vision scope | yes |
| Q22-6 C "No content crosses custody in spec 1" | the content-sync and cross-scope-fork capabilities of the offline-then-sync and fork targets, which stay specified as metadata-only, with typed refusals | yes |
| Q22-4 D (new) | catalogue row 16's local trace viewer (C1; meta-plan:131) and Q-9's working hypothesis "local viewer" (DECISIONS:37) | yes |
| Q22-9 B | enlarges the "small live-verified core (… one eval)" (DECISIONS:87) and works against G1-3's minimal sizing (:108) | yes |
| Q22-8 C | enlarges C0 with export and viewer, against the same two rulings | yes |

The phase-1 C3 variants (driver mode at C3; promotion and loop at C3) are dropped. They were tier shifts that X4 finalizes anyway, so they added no decision value.

## 4. Corrected G2 operator readout (Q-22), superseding the parent's §15

<a id="x3r1-g2-readout"></a>
**How to use this readout.** The coordinator presents Q-22 **only after X3r1 and the qualified parent are both independently accepted**. This section neither asks nor answers it, and no answer is inferred from resume, full access or silence.

**Structure of each item.** Each item lists, in order:
- its **fixed** rulings with the DECISIONS lines read (§3.1);
- any **condition** on unexecuted evidence, stated before the question;
- the question;
- bounded, mutually meaningful options;
- the options that would contradict a fixed ruling, labelled "requires reopening …; not asked here";
- a recommendation, benefits and costs, dated evidence, omissions, what happens if the evidence fails, and downstream gates.

Every option text is written so it can be recorded "as presented" under Q-16 (DECISIONS:5). Under Q-17 (DECISIONS:58–63), nothing here authorizes spend, accounts, purchases, installs, publication or implementation. Naming, licence and governance (Q-11, Q-15) wait for O5. Downstream lines name only X4, X5 and O1.

**Letter map from the parent's §15.** Parent option letters keep their meaning here. The parent's Q22-1 B, Q22-3 B and Q22-4 C are withdrawn. Q22-3 D and Q22-4 D are new X3r1 options. All other options are the parent's, with wording conditions from the sweep written in; Q22-4 B is reworded to make its projection status explicit. Rows anchored to `#q22-1` … `#q22-10` or `#g2-readout` in the parent resolve here, to `#x3r1-q22-1` … `#x3r1-q22-10` and `#x3r1-g2-readout` (FND-X3r1-003). The parent rows' "Q-22 is presented only after independent X3 acceptance" means after X3r1 *and* the qualified parent are both independently accepted.

**Evidence dates.** The evidence dates and the five-line context in the parent's §15 (X3:1490–1492) stand. Additional dates for this readout:
- DECISIONS: Q-16/Q-17/Q-19/Q-20, 2026-10-20; Q-35, 2026-10-21T16:15Z; Q-21 G1 answers, 2026-10-21T22:04–22:09Z; Q-41–Q-44, 2026-10-21T21:53–21:57Z; Q-46/Q-47, 2026-10-22T02:31–02:32Z; Q-48–Q-50, recorded 2026-10-23T01:23Z; Q-51, recorded 2026-10-26T17:45Z.
- S1r1 status, 2026-11-02 (preparation only).
- I2 qualification, recorded 2026-10-27T02:28:51Z.
- The owner-note alternative tables cited below come from accepted, frozen notes read here between 2026-11-02T20:55:45Z and 21:00:42Z.

<a id="x3r1-q22-1"></a>
### Q22-1 — Language and native helpers (Q-3 working hypothesis)

*Fixed (not asked):*
- **Q-42 in full** (DECISIONS:380–383). Windows enforcement needs a native helper plus an elevated install or MXC. At C0, Windows refuses sandboxed execution with a typed reason unless a helper or MXC is present. **Full Windows enforcement is a C1 deliverable (REQ-SEC-111)** that X4 places in C1, and OBS-S1-002 stays open until a Windows 11 24H2+ machine exists.
- Q-46 (:412–414): Node LTS reference runtime; core parts use only `node:` APIs; Bun/Deno conformance at C1.
- Q-41 (:373–375): sandbox on and fail-closed; weaker modes only as named capabilities.
- Q-43 (:389–391): macOS `/usr/bin/sandbox-exec` at a fixed path, with a re-check at each major release.
- Q-44 (:397–399): the Linux legs come from the runner-only completion, and X4 depends on it.
- Q-47 (:420–422): the seven-day floor with the reviewed security exception, for helper toolchains and crates.
- Q-19 (:87): C0 has a real sandbox.
- Q-20 (:95) and G1-1 (:106): helper-bearing parts stay standalone, each with its own kit.
- G1-4 (:109): C1 participants run inside a Heniochos sandbox by default, on Windows too.

*Condition, stated before the question:* Linux enforcement from Node is unmeasured. The runner-only completion is READY_FOR_INVENTORY_REVIEW and no runner has run ([S1r1:13–14](../research/S1r1_linux_enforcement.md)); its inventory workflow has no operator approval. No Windows host exists. The recommendation holds only if that Linux evidence, executed under X4, shows that bubblewrap/Landlock can be driven from Node with typed refusal. Otherwise, option A gains a Linux helper ADR.

*Question:* Which native-code posture should the TypeScript-first stack take?

*Options:*
- **A.** TypeScript on Node LTS for every part. Native code enters only as ADR-admitted, std-first Rust executables behind the exec boundary, where TypeScript cannot enforce: the Windows enforcement helper that Q-42's C1 deliverable needs; a PTY helper only if `node-pty` fails review; and an optional digest-pinned remote relay executable. Helpers ship as satellites, never loaded in-process by a core part. Python only at interop edges.
- **B.** *Withdrawn: requires reopening Q-42; not asked here.* The parent's "TypeScript only, no native helpers (Windows enforcement stays refused indefinitely)" would make REQ-SEC-111 undeliverable (§3.3).
- **C.** TypeScript parts plus one separately admitted native sandbox/broker service. OS enforcement, including the Windows helper role at C1, and egress proxying run in one native process behind a versioned protocol. Core parts are unchanged and `node:`-only. The macOS backend inside the service still uses `/usr/bin/sandbox-exec` at its fixed path. When the service is absent, sandboxed execution refuses with a typed reason. Every standalone sandbox adopter installs the service.

*Requires reopening, not asked here:* a Rust or Go core for ledger, sandbox or broker parts (Q-46); TypeScript-only with no Windows enforcement (Q-42).

*Recommendation:* **A**, under the condition above.

*Benefits and costs:*
- A: one language; native code only at named OS boundaries; review cost per helper; the helper boundary adds +0.77 ms median per exec (L1, 2026-10-21, as quoted in X3:1497).
- C: one enforcement service to review, at the cost of a second toolchain, a long-lived privileged native process, its own protocol versioning, and a mandatory native install for every standalone sandbox adopter.

*Evidence:* DECISIONS Q-41–Q-44 (2026-10-21) and Q-46/Q-47 (2026-10-22); S1r1:13–14 (2026-11-02); the parent's Q22-1 evidence (L1 and S1 sheets of 2026-10-21; not re-read here).

*Omissions:* no Linux or Windows enforcement measurement.

*If evidence fails:* under A, add one helper per failing platform by ADR; reconsider C only if helpers multiply beyond OS boundaries.

*Downstream:* X4 (helper admissions; REQ-SEC-111 placement in C1; runtime refresh checks); X5 (refresh); O1 (ADR-02).

<a id="x3r1-q22-2"></a>
### Q22-2 — Release and dependency stance (Q-6)

*Fixed (not asked):*
- Q-47 (DECISIONS:420–422, with Q-6's floor at :34): the seven-day release-age floor with the reviewed security-release exception.
- Q-35 (:319–324): copying from OSI-licensed code is allowed, subject to that licence's obligations.
- Q-46 (:412): core parts use only `node:` APIs.
- Q-20 (:95) and G1-1 (:106): standalone adoption is the first acceptance test.

*Condition:* none. The recommendation rests on no unexecuted evidence; the missing advisory/age refresh is disclosed under omissions.

*Question:* How much third-party code may core parts carry?

*Options:*
- **A.** Dependency-free core parts, with the accepted exception that `contracts` carries TypeBox as its one runtime dependency ([U1:405](U1_sdk_packages.md); core part packages otherwise "stay free of third-party runtime dependencies", [U1:266](U1_sdk_packages.md)). Plus curated, exact-pinned satellites under artifact-level policy: expected provenance or an exact absence waiver, and licence review including extras and native binaries.
- **B.** The same floor, but a broader approved dependency list inside core parts (for example a schema library and a policy engine). Each added dependency must itself use only `node:` APIs and standard globals, with no in-process native addon.
- **C.** Vendor critical dependencies into the repository. Vendored snapshots must themselves clear the seven-day floor, or pass a recorded security review, and they carry their source licence's obligations. Vendored code in a core part is held to `node:`-only APIs, as in B.

*Requires reopening, not asked here:* dropping or shortening the floor (Q-47); a core dependency that needs non-`node:` runtime APIs or an in-process native addon (Q-46).

*Recommendation:* **A**.

*Benefits and costs* (the parent's, unchanged): A keeps parts independently adoptable and auditable, at the cost of more satellites and owned small components. B couples every adopter to more third-party release cadence. C moves update and licence obligations into Heniochos.

*Evidence:* Q-47 (2026-10-22); Q-35 (2026-10-21); U1:266 and U1:405 (accepted); the parent's Q22-2 evidence.

*Omissions:* no advisory or age refresh was run.

*If evidence fails:* a satellite that fails provenance or licence gates is replaced or owned.

*Downstream:* X4 (dependency-policy CI); X5 (refresh); O1 (ADR-04).

<a id="x3r1-q22-3"></a>
### Q22-3 — Durable-execution posture (Q-8)

*Fixed (not asked):*
- Q-19 (DECISIONS:87): a real ledger at C0, and one spec covering the whole vision with extension tiers.
- Q-20 (:95): the ledger and durable effects each work standalone, meaning adoptable without the kernel and other parts.
- G1-2 (:107): one record, with a lab on that record.
- Q-47 (:420–421): engine SDKs fall under the floor.
- Q-48 (:428–429): no plaintext captured content in engine payloads.
- Q-17 (:58–63): no engine service account without approval.

*Context (tier hypotheses, not fixed):* the catalogue places durable-engine adapters at C2 (row 36, [meta-plan:151](../1_meta_plan.md)). Catalogue rows are "a research-and-design target, not a decision", with tiers "that X4 finalizes" (meta-plan:109; Q-19's interpretation, DECISIONS:89). Q-8 ("Own durable-execution semantics on the ledger; engine adapters as extensions", DECISIONS:36) is a working hypothesis that this item re-presents (DECISIONS:23, :119).

*Condition, stated before the question:* no engine adapter has run. OBS-R6-002 (driver cost and a crash-matrix pass with target-enforced fencing) must pass for an engine before any adapter for it ships.

*Question:* When and how do third-party durable engines enter?

*Options:*
- **A.** Own durable semantics on the ledger: record, fence, lease, effect lifecycle, recovery and code check. Engines only as optional driver adapters, at C2 (driver mode) and C3 (effects-wave mode). Permissively licensed SDKs only; BSL/SSPL servers only as operator-run integrations after deployment review. Engine payloads carry only ids, positions, digests and wait descriptors.
- **B.** *Withdrawn: requires reopening Q-21 G1-2; not asked here.* The parent's "Adopt one durable engine as the execution substrate from C1, with the ledger as a projection" makes an engine journal the run record (§3.3).
- **C** (the parent's option, reinstated). No engine adapters in spec 1. *Disclosure:* this narrows the whole-vision scope Q-19 fixes. It drops catalogue row 36 (durable-engine adapters) from spec 1 and changes Q-8's "engine adapters as extensions" hypothesis. Durable execution stays owned on the ledger.
- **D** (new, X3r1). As A, but one durable-engine adapter in driver mode becomes the default driver of the workflow composition from C1. The ledger stays the sole run record. Ledger, effects and workflows stay usable without an engine. X4 selects the engine only after OBS-R6-002 passes for it, and this program opens no engine account.

*Requires reopening, not asked here:* an engine as the execution substrate with the ledger as a projection (parent B; Q-21 G1-2). Accepted [R6:666](../research/R6_durable_engine_adapters.md) and [R2:363](R2_ledger_design.md) rejected the same shape.

*Recommendation:* **A**, under the condition above.

*Benefits and costs:*
- A keeps one record and owned fencing and authority while leaving room for engines (the parent's text).
- C is the simplest, but it drops a stated integration (the parent's text) and Q-8's adapter clause.
- D gains mature workflow scheduling at C1, at the cost of an engine dependency in the C1 workflow composition, an earlier OBS-R6-002 gate and engine-specific operations.
- Under every option, cooperative cancel never counts as a fence (ADR-08).

*Evidence:* R6 §5.2 ([R6:662–675](../research/R6_durable_engine_adapters.md)) and R2 §3.2 ([R2:353–366](R2_ledger_design.md)), both accepted; meta-plan:109, 151; the parent's Q22-3 evidence (routed R6 and R3 rows at 2026-11-02T19:05Z; R2 sheet, 2026-10-22).

*Omissions:* no adapter was run.

*If evidence fails:* adapters stay quarantined or unsupported, and A degrades toward C. Under D, the C1 workflow composition falls back to the owned driver.

*Downstream:* X4 (C1/C2 plans; OBS-R6-002); X5 (licence refresh); O1 (ADR-07; the shared engine-adapters package exists only if the answer is not C).

<a id="x3r1-q22-4"></a>
### Q22-4 — Trace and evaluation storage posture (Q-9)

*Fixed (not asked):*
- Q-48 (DECISIONS:428–430): first-write encryption, a separate keystore, and plaintext export only as an explicit opt-in.
- Q-19 (:87): a real ledger at C0.
- G1-2 (:107): one record, with a lab on that record.
- Q-20 (:95): tracing and the eval plane work standalone.
- Q-46 (:412): `node:sqlite` at C0.
- Q-47 (:420–421): the OTel exporter falls under the floor.
- Q-17 (:58–63): no hosted service without approval.

*Condition, stated before the question:* any performance claim at scale, or on macOS or Windows, rests on the unexecuted OBS-R2-001 (ledger scale) and OBS-R2-002 (macOS/Windows commit cost).

*Context (tier hypotheses, not fixed):* the catalogue places OTel GenAI export and the local trace viewer at C1 (row 16, meta-plan:131). Q-9 ("Own ledger + local viewer; OTel GenAI export as a first-class sink", DECISIONS:37) is the working hypothesis this item re-presents.

*Question:* Where do trace and evaluation reads live, and who provides the trace UI?

*Options:*
- **A.** Own ledger: SQLite at C0 and Postgres at C1; encrypted blobs inline at C0, with an object-store threshold at C1 set by measurement. Trace, search and eval are derived projections with declared lag and loss. A local viewer. OTel GenAI export as a first-class derived sink, with content off by default.
- **B** (wording corrected). As A, plus from C1 a purpose-built analytical store as the primary query store for trace and eval reads. It is populated only as a derived projection of the ledger, with declared lag and loss, and is never a second record. It holds encrypted content or references only and receives erasure fan-out.
- **C.** *Withdrawn: requires reopening Q-21 G1-2; not asked here.* The parent's "An external tracing platform as the trace store of record" is a second record (§3.3). Accepted [T1:398](T1_otel_mapping.md) rejected the same shape.
- **D** (new, X3r1). As A, but with no Heniochos local trace viewer. Operator-chosen external OTel GenAI destinations are the only trace UI, while the ledger stays the sole record and evals read ledger projections. Export carries metadata and references only, with content off by default, a per-selection disclosure decision for inline content, and erasure residuals recorded per destination. *Disclosure:* this narrows catalogue row 16 (local trace viewer, C1; [meta-plan:131](../1_meta_plan.md)) and Q-9's "local viewer" hypothesis (DECISIONS:37).

*Recommendation:* **A**, under the condition above. B remains a later projection option.

*Benefits and costs:*
- A gives one record for durability, audit, replay and evals, with measured append of about 0.6 ms / 1.4 ms p50 on SQLite / Postgres (R2, 2026-10-22, as quoted in X3:1512).
- D removes the local viewer's design and build cost, at the cost of trace inspection that depends on external destinations whose raw-batch erasure may leave residuals (ADR-17). Content-bearing debugging then needs explicit export decisions.
- B optimizes analytics, at the cost of another projection write path, another erasure fan-out target and one more component. R2 recorded a columnar engine only as a candidate for "the C2 analytical tier through an adapter" ([R2:708](R2_ledger_design.md)).

*Evidence:* [R2:699–708](R2_ledger_design.md) and [T1:392–404](T1_otel_mapping.md), both accepted; meta-plan:131; the parent's Q22-4 evidence.

*Omissions:* no million-event store was measured; macOS and Windows are unmeasured.

*If evidence fails:* add snapshot and projection tiers, or move heavy analytics to a later projection.

*Downstream:* X4 (OBS-R2-001, 002 and 004); X5 (exporter refresh); O1 (ADR-05).

<a id="x3r1-q22-5"></a>
### Q22-5 — Authority, operation and accounting transaction topology

*Fixed (not asked):*
- The accepted v4 invariant: C consumes the once entitlement "in the same durable boundary as the current decision, use receipt and dispatch marker" ([approval-contract:313](X1r4_artifacts/approval-contract.md)). There is one committed use and marker per (qualified effect, attempt, round) (:315). Every new C is current, and its standing guards serialize with C (:328, :340). An unsupported atomic primitive gets a typed admission refusal (:467).
- approval-contract:483: "C0 round 1 basic durable approval; C1 round 2 external mediation/reviewer/once-egress only after original gates".
- Q-48 (DECISIONS:428–429): keys live in a separate keystore (D2).
- Q-19 (:87): a real ledger.
- G1-1 (:106): authority is among the parts adopters take standalone, and an embedder supplies the authority journal (approval-contract:477).
- Q-46 (:412): `node:sqlite`.

*Condition, stated before the question:* the composite transaction is unexecuted; only single-stream mechanisms were measured (R2, 2026-10-22). A is recommended only if the composite-transaction crash fixtures (OBS-S7-004; SP-2) pass on SQLite and Postgres.

*Question:* Where does the authority journal live relative to the run store of a StoreScope?

*Options:*
- **A.** Co-locate all run, control and recovery streams of a StoreScope in one transactional store: one SQLite database at C0, one Postgres database at C1. A standalone authority adopter supplies the journal inside the StoreProfile store of its StoreScope.
- **B.** A separate authority store. C's use receipt and once consumption still commit in the run store, and a cross-store serialization primitive must be designed and proved; the parent gives one example in X3:1517. A cross-store read is not serialization. If B is chosen for C0, the primitive must be fixture-verified before C0 round 1 can claim basic durable approval.

*Requires reopening, not asked here:* deferring durable approvals out of C0 (approval-contract:483).

*Recommendation:* **A**, under the condition above.

*C0 fallback (corrected):*
1. If a composite group misses NFT-1 under contention, keep A with one writer process per SQLite store; there is no separate authority store at C0.
2. If a composite crash fixture fails atomicity, the affected feature is refused with a typed admission refusal (:467), and C0 round 1 cannot claim basic durable approval until X4 restructures the group into one SQLite transaction and the fixture passes. Approval-contract:483 fixes that placement, so a design that cannot pass returns to the operator; it is not moved out of C0.
3. B is a C0 remedy only if its primitive passes the same fixtures.

*Benefits and costs:*
- A makes every v4 crash-matrix row a single-transaction case. But all writers of a StoreScope serialize on SQLite (p99 54.9 ms with four concurrent writers, R2 VM, 2026-10-22, as quoted in X3:1517), so multi-writer deployments need Postgres. A standalone authority adopter needs a StoreProfile store.
- B allows independent scaling and custody of authority, at the cost of the serialization primitive and a second crash matrix.

*Evidence:* approval-contract:313–340, 467, 477, 483 and 487 (read here); the parent's Q22-5 evidence (R2 sheet, 2026-10-22).

*Omissions:* the composite transaction is unexecuted. Whether SQLite commits atomically across attached databases in WAL mode was not checked; this matters only for B at C0.

*If evidence fails:* use the C0 fallback above; B at C1, with its own matrix.

*Downstream:* X4 (crash matrix; header-group storage under REQ-ARCH-1008); O1 (ADR-06).

<a id="x3r1-q22-6"></a>
### Q22-6 — Cross-custody content copy (X1 open question 1)

*Fixed (not asked):*
- Q-48 (DECISIONS:428–430): first-write encryption, a separate keystore, key destruction and zeroization, and plaintext export only as an explicit opt-in.
- Immutable event hashes are never rewritten, and "there is no third option that silently swaps a keyed digest" ([X1:454](X1_ontology_convergence.md)).
- Q-19 (:87): one spec covering the whole vision.

*Context (not fixed):* offline-then-sync and fork are catalogued targets whose content legs this item decides.

*Condition, stated before the question:* no cryptographic construction or library has been selected or tested. X1 assigned the concrete binding to X3 (X1:454), and the parent re-routed that selection to X4. Until a construction is selected and passes race, freeze, restore and alternate-wrap negatives, the system behaves as C.

*Question:* How may captured content cross custody (store or erasure scope)?

*Options:*
- **A.** A fresh target key plus an authenticated alias/equality manifest (X1's general candidate, X1:454).
- **B.** Authorized rewrap of the same scope key within one declared erasure domain shared by source and destination (X1's legitimate alternative, X1:454).
- **C.** No content crosses custody in spec 1: metadata-only sync, and no cross-scope forks or content-bearing dataset copies across stores. This narrows the content-sync and cross-scope-fork capabilities but removes no catalogued target, so it is compatible with Q-19.

*Requires reopening, not asked here:* any option that rewrites original event hashes or keeps plaintext copies (Q-48; X1:454).

*Recommendation:* **A**, under the condition above: X4 selects a concrete construction, O1 records it, and the construction passes the negatives. Until then the system behaves as C.

*Benefits and costs* (the parent's, unchanged): under A, erasure must propagate to every registered copy, leaving residuals at offline copies. Under B, one destruction covers all copies only when no alternate wrapper exists ([X1:458](X1_ontology_convergence.md)), but B widens the blast radius of a custody compromise. C is the safest and simplest, but blocks team content sync and cross-scope forks.

*Evidence:* X1:454–458 and X1 XR-12 ([X1:661](X1_ontology_convergence.md)), accepted 2026-11-02; the parent's Q22-6 evidence.

*Omissions:* no construction has been selected or tested.

*If evidence fails:* stay on C for spec 1.

*Downstream:* X4 (construction selection; copy and erasure fixtures); O1 (ADR-10).

<a id="x3r1-q22-7"></a>
### Q22-7 — Custody and keystore placement (two independent sub-choices)

*Fixed (not asked):*
- Q-48 (DECISIONS:428–430): a separate keystore, with zeroization in the C0 fixture; plaintext export only as an explicit opt-in.
- The keystore is a separate logical seam, and its "exact package export is a Q-22/X3 graph choice with the independent adoption/import test as invariant" ([X1:477](X1_ontology_convergence.md)).
- Q-20 (:95) and G1-1 (:106): standalone adoption, each part with its own kit.
- Q-46 (:412): core parts use only `node:` APIs.

*Condition for 7b, stated before the question:* backup exclusion and zeroization are unobserved on every platform. 7b-A is recommended only if X4 observes both on each supported platform (OBS-S4-004, OBS-L6-002).

**Q22-7a — package placement.**

*Question:* Is the keystore its own package or a subpath of `authority`?

*Options:*
- **A.** Its own package `<scope>/keystore`, with port types in `contracts/authority`.
- **B.** A subpath of `authority`. A ledger adopter that needs custody then installs the `authority` package, and X1:477's independent adoption/import test still applies.

*Condition:* none.

*Recommendation:* **A**: the ledger adopts custody without loading authority's policy code.

*Benefits and costs:* A adds one package identity and its kit. B saves a package, at the cost of coupling every custody adopter to the `authority` install.

**Q22-7b — process placement.**

*Question:* Which process holds the keys?

*Options:*
- **A.** A separate custody child process holds secrets, KEKs and the other scopes' keys; the run process holds only its own scope data key. The C0 backend is a dedicated protected key database, excluded from ledger and blob backups, with a KEK ratchet. It is not the macOS file-based login keychain.
- **B.** In-process custody. Keystore storage stays separate from the stores it protects, and the C0 fixture zeroizes there. Every scope key becomes reachable by admitted in-process code.
- **C.** Platform keystores only (the macOS data-protection keychain, the Linux kernel keyring, Windows DPAPI), with no Heniochos key database. Each platform backend must show destroy-and-zeroize for the C0 erasure fixture, or refuse content capture. Platform access needs native code outside the `node:`-only core, as a satellite or a helper. That helper is not in Q22-1 A's helper list, so under Q22-1 A it would need a new helper ADR.

*Recommendation:* **A**, under the condition above.

*Dependent rulings:* the following hold as written only under 7b-A; §5 records each:
- parent CR-07's "custody-process MAC verify";
- FND-S4-023;
- the custody-process clauses of FND-S4-013, FND-S4-016, FND-S4-022 and FND-L6-003, which already carry the parent's Q22-7 pending clause;
- the verify-path location in FND-S4-024;
- OBS-S4-002's "custody/broker process".

*Benefits and costs* (the parent's, unchanged): 7b-A keeps keys out of reach of admitted in-process code, at the cost of a child process and IPC MAC calls. 7b-B is simpler but exposes all scope keys to the run process. 7b-C depends on platform semantics that the S4 audit found uneven.

*Evidence:* X1:477 (read here); the parent's Q22-7 evidence.

*Omissions:* backup exclusion and zeroization are unobserved everywhere.

*If evidence fails:* a platform backend refuses content capture (fails closed) rather than storing plaintext.

*Downstream:* X4 (keystore fixtures); O1 (ADR-09).

<a id="x3r1-q22-8"></a>
### Q22-8 — Tier ladder boundaries

*Fixed placements (not options):*
- Q-19 (DECISIONS:87): C0 is a small live-verified core (real model, sandbox, ledger, one eval) in one spec covering the whole vision.
- Q-41 (:373–375): sandbox on and fail-closed at C0.
- **Q-42 in full** (:380–383). Windows enforcement needs a native helper plus an elevated install or MXC (Windows 11 24H2+). At C0, Windows refuses sandboxed execution with a typed reason unless a helper or MXC is present. **Full Windows enforcement is a C1 deliverable (REQ-SEC-111)** that X4 places in C1, and OBS-S1-002 stays open until a Windows 11 24H2+ machine exists.
- Q-43 (:389–391): macOS `sandbox-exec` at C0, with a re-check at each major release.
- Q-44 (:397–399): the Linux C0 backend is live-verified only after the runner-only completion.
- Q-46 (:412): Bun/Deno conformance in C1, with no C0 promise.
- Q-47 (:420–421): every exporter or component placed in C0 clears the floor.
- Q-48 (:428–430): encryption and the separate keystore from C0.
- G1-4 (:109): hosting in C1 (Codex app-server, Claude Agent SDK and a generic ACP client, sandboxed by default).
- G1-5 (:110): coding at C0; the research composition at C1.
- G1-6 (:111): no builder.
- G1-3 (:108): "C0 still holds about 17 parts, so X4 must size each minimally."
- approval-contract:483: basic durable approval in C0 round 1; external mediation, reviewer and once-egress in C1 round 2, only after their original gates.
- Q-50 (:444–446): X4 presents the build-round budget question with its C1 plan.
- Q-51 (:453–455): no second remote-sandbox account or local microVM runtime unless X4 re-presents the question.

*Condition, stated before the question:* X4 has not sized any part. The ladder is a hypothesis, and every exit-evidence row in X3:85–88 is unexecuted.

*Question:* Which features sit in rounds 1–4?

*Options:*
- **A.** The ladder of the parent's §2.1 (X3:83–88), with the fixed placements above made explicit. C1 additionally lists REQ-SEC-111 Windows enforcement and the Bun/Deno conformance runs. The C1 remote sandbox is E2B only.
- **B.** A with a smaller round 2: workflows, local fleet/coordination and rewind/omit move from C1 to C2. X4 first checks that the C1 research composition (G1-5) needs none of them; any it needs stays in C1.
- **C.** A with trace OTel export and the local viewer advanced into C0. At C0, export carries metadata and references only, content is off by default, and inline content needs a per-selection disclosure decision. The exporter must clear the floor for C0, and X4 must still live-verify the larger core.

*Requires reopening, or a new operator decision; not asked here:*
- moving the keystore, encrypted capture or durable approvals out of C0 (Q-48, approval-contract:483, Q-19);
- moving hosting into C0 (G1-4);
- moving REQ-SEC-111 out of C1 (Q-42);
- Bun/Deno promises at C0 (Q-46);
- claiming the Linux C0 backend before runner evidence (Q-44);
- a second remote backend or a local microVM at C1 (Q-51: a new decision that X4 presents);
- moving minimal egress to C1, which would leave C0 without allow-listed egress and interacts with Q-41 (not offered).

*Recommendation:* **A**.

*Benefits and costs* (the parent's, unchanged): A meets Q-19 with the parts that Q-41 and Q-48 require. B shrinks round 2 but delays the coordination story. C front-loads observability work into round 1.

*Evidence:* meta-plan §5 ([meta-plan:107–158](../1_meta_plan.md), 2026-10-20); DECISIONS as cited; X3:79–88 (read here).

*Omissions:* X4 has not sized any part.

*If evidence fails:* X4 may move individual non-fixed features within A, with recorded reasons.

*Downstream:* X4 (tier ladder; live-core plan; the Q-50 budget question); O1.

<a id="x3r1-q22-9"></a>
### Q22-9 — Evaluation scope

*Fixed (not asked):*
- Q-19 (DECISIONS:87): one eval in the small live C0, and one spec covering the whole vision with extension tiers.
- G1-2 (:107): the lab runs on the one record.
- G1-3 (:108): "C0 still holds about 17 parts, so X4 must size each minimally."
- G1-5 (:110): the research composition at C1.
- Q-50 (:444–446): the build-round budget is deferred to X4.
- Q-48 (:428–430): production-derived dataset content stays encrypted captured content.

*Context (tier hypotheses, not fixed):* the catalogue places experiments at C1, bundles at C1, the production-to-dataset loop at C2, governed promotion at C2 and optimizers at C3 (meta-plan:132–133, 146–147, 155). These are targets with tiers "that X4 finalizes" (meta-plan:109); "evaluation scope" is in Q-22 (DECISIONS:119).

*Condition, stated before the question:*
- Confirmatory statistics rest on the unexecuted OBS-X3-002 calibration.
- Canary statistical rollback rests on X4 admitting a harm-monitor method (OBS-I1-002). No unit has admitted one, and I2 qualification item 2 keeps that method qualification open ([I2 qualification:10](../planning/reviews/2026-10-27_I2_acceptance_qualification.md)).

*Question:* Which evaluation capabilities land in which tier?

*Options:*
- **A** (the parent's A, unchanged; X3:1537):
  - C0: one eval path (dataset, scorer and one benchmark task runner, with separate scoring runs).
  - C1: experiments with matched all-in budgets, the holdout gate, ADR-21's case-level methods (descriptive until calibrated), Harbor import with Heniochos-hosted execution, and research scorers.
  - C2: the production-to-dataset loop and governed document promotion.
  - C3: code and package promotion, and optimizers.
  - Statistical reproduction claims are unsupported in spec 1.
- **B.** As A, but experiments and statistics advance to C0. *Disclosure:* this enlarges the small live core beyond one eval and works against G1-3's minimal C0 sizing. The round-1 live plan would also depend on the build-round budget decision that X4 must present first (Q-50).
- **C** (the parent's option, reinstated). Governed promotion and the production-to-dataset loop are deferred beyond spec 1. *Disclosure:* this narrows the whole-vision scope Q-19 fixes. It drops catalogue rows 31–32 (C2; meta-plan:146–147) from spec 1 (§3.5).

*Recommendation:* **A**. Confirmatory statistics are conditional on OBS-X3-002; canary statistical rollback is conditional on X4 admitting a harm-monitor method (OBS-I1-002).

*Benefits and costs:*
- A delivers the lab on the one record while keeping round 1 small.
- B front-loads paid experiment cost into the live core.
- C narrows T3's improvement story (the parent's text) and Q-19's whole-vision scope.

*Evidence:* meta-plan:107–158; the I2 qualification (2026-10-27; read here); I1 §6.8 ([I1:825–834](I1_promotion_pipeline.md), accepted); the parent's Q22-9 evidence.

*Omissions:* no experiment has run.

*If evidence fails:* confirmatory claims stay descriptive; canaries stay halt-only (the suspension lane), with no statistical rollback.

*Downstream:* X4 (C1/C2 plans; Q-50); O1.

<a id="x3r1-q22-10"></a>
### Q22-10 — Own / adapt / integrate stance

*Fixed (not asked):*
- Q-20 (DECISIONS:95).
- G1-2 (:107): one record and enforced safety for every run.
- G1-3 (:108): the product uses public APIs only.
- G1-4 (:109): governed hosting; every participant runs inside a Heniochos sandbox by default.
- Q-41 (:373–375).
- Q-43 (:389–391): dependence on `/usr/bin/sandbox-exec` is accepted, with a re-check.
- Q-35 (:319–324): copying carries the source licence's obligations.
- Q-47 (:420–421): adapted SDKs fall under the floor.
- Q-49 (:436–438): Gemini is not first-class.
- Q-51 (:453–455): one remote backend until X4 re-presents.

*Condition:* none beyond the missing landscape delta (see omissions).

*Question:* What does Heniochos own, adapt and integrate?

*Options:*
- **A.** Confirm P12's stance with X3's refinements (X3 §10.2).
  - Own: the ledger, effect semantics, authority/keystore, policy, accounting, experiments and governance.
  - Adapt: engines; OS sandbox backends (macOS `sandbox-exec` at its fixed path); E2B as the one remote backend; AI SDK providers.
  - Integrate: OTel destinations, benchmarks, protocol peers, and optimizers as proposers.
- **B.** As A, but model access is owned outright, with no AI SDK dependency.
- **C.** As A, but remote sandboxes are integrated only: no Heniochos-owned remote policy or relay. A provider backend counts as a Heniochos sandbox only when it is admitted with its declared isolation and egress class, and any policy the provider cannot enforce is refused with a typed reason. The S2 probe found DNS and the resolver reachable under a domain allowlist (2026-10-26, as quoted in X3:1542), so on that backend a domain-allowlist egress policy is refused or declared weaker.

*Requires reopening, or a new operator decision; not asked here:*
- surrendering the local sandbox policy to an external runtime as policy owner (Q-41);
- Gemini as a first-class participant (Q-49);
- a second remote-provider account (Q-51; X4 would present it).

*Recommendation:* **A**.

*Benefits and costs* (the parent's, unchanged): A keeps safety-bearing decisions owned while reusing mature transports. B adds provider maintenance with no safety gain. C accepts provider egress semantics that the S2 probe found leaky.

*Evidence:* the parent's Q22-10 evidence (P12, 2026-10-21; S2 sheet, 2026-10-26; not re-read here); DECISIONS as cited.

*Omissions:* no fresh landscape delta.

*If evidence fails:* an AI SDK major release that fails the kit triggers ADR-33's exit path (refresh conditions at [K4:885–891](K4_model_plane.md)).

*Downstream:* X5 (refresh); O1.

## 5. Pending Q-22 clauses: residuals and the "X3-selected bindings" interpretation

<a id="x3r1-pending"></a>
### 5.1 Residual rows and statements presenting a pending choice as selected

**Method.** The phase-1 scan (`tools/pendscan.mjs`) used markers for Q22-5, Q22-6 and Q22-7 only, and missed a Q22-8 residual (peer issue 3). The phase-2 scan, `tools/pendscan2.mjs`, uses markers for every feature each Q22 item varies:
- Q22-1: native helpers, the PTY helper and the relay executable;
- Q22-2: dependency-free core and vendoring;
- Q22-3: engine adapters and driver or effects-wave mode;
- Q22-4: the local viewer, OTel export, an analytical store and the object-store threshold;
- Q22-5 to Q22-7: as before;
- Q22-8: rewind/omit, and workflows, fleet or coordination at C1, plus viewer or export at C0;
- Q22-9: experiments at C1, statistics, governed promotion at C2 and the production loop;
- Q22-10: the AI SDK and provider controls.

It reads the "X3 contribution" segment of every parent row (581 rows: 484 findings, 97 observations). A row is flagged only if its landing has no covering "Q-22-dependent (Q22-x)" clause and the segment has no inline "pending operator". Of 11 flags, a manual read found 9 residuals and 2 false positives. The phase-1 inline-clause case, FND-P3-006, is now excluded mechanically.

| Row | Item | Marker | Verdict | Qualification |
|---|---|---|---|---|
| FND-S4-023 | Q22-7b | "derive inside the custody process … verified by IPC MAC" | **residual** | The S4 design holds: the server secret is a purpose-tagged keystore master and the router holds no session key. The custody-process and IPC-MAC clauses hold as written only under Q22-7b option A, which is recommended, pending operator. |
| FND-X1-001 | Q22-5 | "AuthorityJournal in one StoreProfile transaction domain" | **residual** | That is Q22-5 option A, which is recommended, pending operator. Under B, C still commits in the run store with a cross-store serialization primitive. |
| OBS-S4-002 | Q22-7b | "custody/broker process" | **residual** | The broker is a child process under ADR-26 regardless of Q-22. A custody process exists only under 7b-A. |
| FND-W1-010 | Q22-6 | "the selected copy contract (ADR-10)" | **residual** (its clause names Q22-8) | This means the construction chosen under Q22-6 and selected and fixture-verified by X4. Until then, cross-scope children refuse. |
| FND-U6r2-002 | Q22-8 | "rewind/omit (C1)" | **residual** (no clause) | Rewind/omit at C1 is the Q22-8 A placement. Option B moves it to C2. |
| FND-U1-011 | Q22-3 | "engine-adapters shared package" | **residual** (its clause names Q22-7) | The shared package exists in spec 1 unless the answer is Q22-3 C (no engine adapters in spec 1). |
| FND-R6-019 | Q22-3 | "shared package `<scope>/engine-adapters`" | **residual** (its clause names Q22-7) | As for FND-U1-011. |
| FND-E3-012 | Q22-9 | "datasets/production loop belong to E5 C2 controllers" | **residual** (its clause names Q22-7/Q22-8) | The production loop at C2 is Q22-9 A. Option C defers it beyond spec 1. |
| FND-L7-008 | Q22-9 | "C1 … statistics fixtures, C2 … governed … promotion, C3 …" | **residual** (its clause names Q22-8) | These promotion and statistics tiers are Q22-9 A. B and C change them. |
| FND-X2-005 | — | "same transaction as the S4 broker forwarding marker" | false positive | The marker atomicity is topology-independent: the forwarding marker commits with C before dial ([approval-contract:479](X1r4_artifacts/approval-contract.md)), and C commits in the run store under both Q22-5 options. |
| FND-U2-006 | — | "durable engine approvals" | false positive | This is the Heniochos Engine protocol, not a third-party durable engine. |

**Prose statements.** Prose cannot carry a row, so three statements are recorded in the precedence map:
- CR-07 (X3:558) carries FND-S4-023's Q22-7b qualification (P10).
- The context row at X3:53 and ADR-28 at X3:529 place "C1 rewind/omit" without a Q22-8 clause (P33). Nineteen rows are bound to ADR-28, and the general rule of FND-X3r1-003 covers them.
- The shared `engine-adapters` package at X3:29 and CR-12 (X3:563) depends on Q22-3 C (P34).

Other custody-process rows already carry the parent's Q22-7 clause.

<a id="x3r1-interpretation"></a>
### 5.2 "On the X3-selected bindings": one interpretation, not 448 qualification rows

The parent's generated landings say "X4 — original independent fixture/live/public evidence … on the X3-selected bindings" in **448 of 495** finding rows, and FND-X3-005 says "on the selected bindings". Read literally, this suggests X3 selected bindings that in fact depend on pending Q-22 answers.

**Choice: one explicit interpretation finding, FND-X3r1-003, routed to the live owners O1 and X4 and entered in the precedence map as P30.**

The finding fixes the reading:
- **Bindings.** "X3-selected bindings" means the bindings X3 *recommends*, as qualified by X3r1. Where a binding depends on a Q-22 decision, it means the option the operator selects at G2. Recommended option A is not a selection, and no binding is selected by X3 or X3r1 before the operator answers.
- **General rule.** Any tier placement or feature stated in a parent row that some Q-22 option varies is "recommended (option A), pending operator", whether or not the row carries a clause.
- **Anchors and letters.** Parent anchors `#q22-1` … `#q22-10` and `#g2-readout` resolve to X3r1 §4 (`#x3r1-q22-1` … `#x3r1-q22-10`, `#x3r1-g2-readout`). Seven parent rows are anchored there without other X3r1 qualification: FND-X3-002 (#q22-5), FND-T1-018 (#q22-4), FND-R6-001, FND-R6-002 and FND-L4-004 (#q22-3), FND-L4-001 and FND-X1-002 (#g2-readout). Parent option letters keep their meaning (§4 letter map). Parent Q22-1 B, Q22-3 B and Q22-4 C are withdrawn, and Q22-3 D and Q22-4 D are new.
- **Timing.** "Q-22 is presented only after independent X3 acceptance", which appears in 294 parent rows (X3r1 count; the peer counted 293), means after X3r1 *and* the qualified parent are both independently accepted.
- **After the answer.** O1 records which option each Q-22-dependent binding follows, and X4 executes against those.

**Why one finding instead of per-row qualifications.** The phrase is identical in all 448 generated landings, and so is its correction. The same holds for the anchor, letter and timing readings. Per-row rows would append the same clause 448 times, multiplying merge volume and the risk of a prefix or quoting defect, while adding no information that the single interpretation lacks. The finding is dispatchable through `rows.mjs`, because its landing names O1 and X4 and its disposition is open. Rows whose own ruling text states a pending choice as made are different. Each of the nine in §5.1 gets its own qualification row.

## 6. Contradiction-register addendum

<a id="x3r1-contradictions"></a>
**Completeness basis.** Two read-only scans compare the parent's proposed finding rows against the FND ids cited in parent §7 (X3:545–594). Slash groups such as "FND-R3-018/020" are expanded.
- `tools/crossnote.mjs` covers claims containing "cross-note". Of 22 such rows, four are unindexed: FND-U1-015, FND-U4-016, FND-W1-018 and FND-S4-024. Two are false misses: FND-X3-004 is the register finding itself, and FND-R3-020 is covered by CR-09's "FND-R3-018/020".
- `tools/conflictscan.mjs` widens the match to "conflict" and "contradict". It adds FND-U1-007 (multiply declared types, three conflicts) and FND-U4-002 (an accepted research reading contradicted by code). It also finds FND-R2-021 and FND-W1-015, which are excluded with reasons: R2-021 is a thesis verdict against the landscape's strong reading, and W1-015 concerns external comparator defaults. Neither is a conflict between accepted notes.

Completeness is therefore claimed over the parent's proposed rows, not over unread note bodies. That is the same boundary the parent stated at X3:594. The parent's counts for CR-01 to CR-41 reproduce: 41 rows, of which 22 are X3 rulings, 17 R, one open and one O1 (local count, 2026-11-02T21:00:42Z).

| ID | Conflict (sources) | Status | Ruling and affected contracts |
|---|---|---|---|
| CR-42 | W1's open question 17 treats in-realm compartments as an open placement question. The supply-chain note's §9 (REQ-SEC-329) already rules out a compartment placement class at C0–C2 and keeps an optional C2+ hardened mode — FND-W1-018. The parent row's X3 clause "optional hardened mode is not offered in spec 1" **narrowed** S6 §9. | **R (aligned with S6 §9)** | Compartments are not a placement at C0–C2. An optional C2+ defence-in-depth mode inside `in-process`, for admitted packages, stays available. It is a plan flag (`compose.component.placed{hardened: true}`), never counted as a sandbox or as a reason to admit, and X4 places it only after the compatibility-cost and policy-generation measurement that [S6:871](S6_supply_chain_trust.md) requires ([S6:865–871](S6_supply_chain_trust.md)). **Re-route:** S6:871 assigned that measurement to the accepted test-strategy unit, which can take no new work, so the measurement moves to X4. The X3 clause is withdrawn. Affected: none changed (ADR-23 stands; FND-W1-018's X3 contribution is qualified). |
| CR-43 | Children verify grant-token@1 (W1 §5.3/§5.5), while S4's custody process is unreachable from every placement (S4 open question 10) — FND-S4-024 | **X3 (confirming the X1r1 qualification recorded in the row)** | There is a single verify path, through the Spawner membrane. Sandbox children verify over Spawner IPC. A remote child's driver verifies in its control plane, or forwards over the authenticated Engine to parent custody. A remote workload never verifies. Affected: W1 child verify, S4 §5.5 and open question 10, and the verify operation in the authority contract. The verify location is a custody process only under Q22-7b option A (recommended, pending operator). |
| CR-44 | U4's approval rules (first valid answer resolves; later answers get `already_resolved`; a binding-digest mismatch rejects only that answer) vs the authority note's §4.11 diagram (mismatch is pending → denied), its §4.9 (only the approval channel holds the answer handle) and the absence of a multi-answer rule — FND-U4-016 | **X3 row ruling; v4 check routed to O1** | The ruling is consistent with X1 XR-06 (private answer port, public typed submissions, current revalidation after the answer; [X1:655](X1_ontology_convergence.md)) and with the v4 answer results ([approval-contract:84–85](X1r4_artifacts/approval-contract.md): `already-resolved` for a later answer, `submission-refused` for a refused submission). The first valid committed answer resolves ([approval-contract:487](X1r4_artifacts/approval-contract.md), summarizing S7:291–317). The v4 file references `SubmissionRefusal` without defining a binding-digest-mismatch reason, and its `binding-mismatch` (approval-contract:289) is a C-stage use refusal. Whether the §4.11 pending → denied edge is superseded is therefore checked by O1 against the v4 contract. Affected: the authority note's §4.11 state diagram and §4.9 answer-handle rule. |
| CR-45 | 14 type names declared in more than one note, three in conflict (UsageRecord H1/K4, Mediation H1 vs A3/R2, Cell E2/K3) — FND-U1-007 | **R (X1 XR-13, XR-04, XR-19), bound by X3 §3** | **Pointer correction.** The parent row cites "XR-13/XR-04/XR-18". The Cell conflict is closed by XR-19, which namespaces CodeCell and ExperimentCell with "no false schema merge" ([X1:668](X1_ontology_convergence.md)). XR-18 concerns verification contracts ([X1:667](X1_ontology_convergence.md)). "Refinements merged" covers only the eight refinements. UsageRecord, Mediation and CodeCell keep their own domain or refinement, per the X1r1 qualification in the row. `contracts` is the only declaration site. Affected: none changed beyond the pointer. |
| CR-46 | U1 adds two parts (strategies, documents) beyond the A3 part map and changes 16 or more pseudo-signatures in frozen notes — FND-U1-015 | **R (X1 ownership map; the X1r1 deviation record cited in the row), bound by X3 §2** | For part identity, the 40-part X1 map supersedes A3 `parts.csv` and the composition note's part-ownership table. The frozen sketches are read through U1 §5.13 and the deviations recorded in the row. Affected: none changed by X3 or X3r1. |
| CR-47 | P6 F12's docs-based reading (Codex listener unauthenticated by default) vs U4's code reading (it refuses an unauthenticated non-loopback bind and rejects Origin-bearing requests) — FND-U4-002 | **R (CONVENTIONS §8.2 precedence: implementation outranks docs)** | U4's code reading supersedes P6 F12's reading, and X3 ADR-31 binds the listener rule. Affected: P6 F12's statement is read as superseded; no Heniochos contract changes. |

**Pointer and range corrections.**
- **CR-18 pointer.** CR-18 (X3:569) says "Open question 2 records it". The item is open question **6** (X3:1638).
- **CR range.** REQ-ARCH-907 (X3:1653) and Question coverage A1 (X3:1610) say "CR-01…CR-40" and omit CR-41, the trigger-(e) alignment. The parent's register runs from CR-01 to CR-41. With this addendum, CR-01 … CR-47 hold together; REQ-ARCH-1000 states the corrected range.

**Completeness claims corrected.** X3:548 ("The register lists every cross-note conflict surfaced by the routed rows…"), F4 (X3:1380) and FND-X3-004 are qualified. Six routed conflict rows were ruled only in their own register rows and are now indexed here. W1-018's ruling narrowed an accepted contract and is now aligned with it. Completeness holds over the scanned rows only.

## 7. ADR-register addendum

<a id="x3r1-adr"></a>
The parent's §6 introduction says "Every ADR keeps its refresh conditions" (X3:473). A scan of X3:475–543 finds an explicit *Refresh:* clause only in ADR-01, 02, 03, 04, 05 and 33. ADR-14 (X3:501) and ADR-32 (X3:537) carry informal X5-refresh statements. Most ADRs name no alternatives with sources and no evidence class. That sentence is superseded by this table, which gives every ADR one of two treatments:
- **Carried**: an exact pointer to the accepted owning anchor that already records the alternatives, read here.
- **X3/Q-22**: alternatives with sources, an evidence class and a refresh condition.

The parent's decisions themselves are unchanged unless a row says otherwise. Evidence class `derivation` means a Heniochos design argument, not prior-program evidence. Owner notes' own classes are carried, not re-audited.

| ADR | Treatment | Alternatives (with sources) | Evidence class | Refresh condition |
|---|---|---|---|---|
| 01 Library of parts, standalone set | X3 | Three candidate sets: Q-20's six named subsystems only (DECISIONS:95); those plus G1-1's named parts and X1's keystore, documents and strategies, the chosen 13 (DECISIONS:106; X3:29); or all 40 parts standalone-required, rejected because several are standalone-proposed in the X1 map (X3:29) | operator-statement + derivation | parent's: X4 cannot build an isolated adopter, so the part drops to standalone-proposed; also the Q22-7a answer (package only) |
| 02 Runtime, language, helpers | Q-22 (Q22-1) | §4 Q22-1 options A and C, with B withdrawn (Q-42); a native core excluded (Q-46, DECISIONS:412) | measured-spike (L1, per parent) + derivation | the runtime note's refresh conditions (a)–(g), which Q-46 asks X3 to record (DECISIONS:414; [L1:349](../research/L1_ts_runtime_toolchain.md)): (a) a new Node LTS line or v24's end of life; (b) `node:sqlite` or Node SEA reaching Stability 2 or changing API; (c) Bun bundling its own SQLite on macOS, or its compatibility page marking `child_process`, `async_hooks` and `diagnostics_channel` fully implemented; (d) a change in Bun's ownership, licence or governance; (e) Linux or Windows measurements contradicting the macOS ranking; (f) a smaller or already-audited Zig, C or third-party enforcer; (g) a change in how the release-age floor is enforced. Plus the parent's three, the runner-only Linux result and a Windows 11 24H2 host (OBS-S1-002) |
| 03 Packaging and schema conventions | carried | U1 §3.2 A–F ([U1:257–266](U1_sdk_packages.md)): one package, one per part, merged packages, per-plane contracts, a separate compose-types package; F (parts plus satellites) chosen; TypeBox vs Standard Schema/zod (U1 F2–F3, U1:89, U1:108) | per U1 (inspected-code of published packages) | parent's (TypeBox major or maintenance change; Standard Schema 2.0; module-format changes) |
| 04 Dependency, release, licence | Q-22 (Q22-2) plus carried L3 ADRs | §4 Q22-2 A–C; L3 §3.1 ([L3:178](L3_dependency_policy.md)): repository badge only, an unrestricted OSI list, or a blanket copyleft ban (rejected) vs reviewed permissive auto-accept (chosen) | derivation; L3's classes carried | parent's (advisories; new majors of pinned satellites; licence changes, X5) |
| 05 Ledger storage tiers, projections | Q-22 (Q22-4) | §4 Q22-4 A, B and D, with C withdrawn; R2 §3.2 and §5.3 ([R2:357–365](R2_ledger_design.md), [R2:703–708](R2_ledger_design.md)) | measured-spike (R2) + derivation | parent's (OBS-R2-001, 002, 004), plus an analytical-tier need (R2:708) |
| 06 Transaction topology, authority serialization | Q-22 (Q22-5) | §4 Q22-5 A–B; approval-contract:487 (an all-in-one physical transaction allowed; a second competing semantic contract and a generic optional grant rejected) | derivation + measured-spike (single-stream mechanisms) | composite crash fixtures (OBS-S7-004, SP-2); NFT-1 composite-group cost; any backend lacking a capability (typed refusal) |
| 07 Durable-execution posture | Q-22 (Q22-3) | §4 Q22-3 A, C and D, with the parent's B withdrawn; R6 §5.2 ([R6:666–674](../research/R6_durable_engine_adapters.md)) | derivation over R6 (whose own class is inspected-code) | OBS-R6-002; an engine licence or SDK change (X5); an engine offering a target-enforced fence |
| 08 Stop evidence, compute fencing | carried | X1 XR-10 ([X1:659](X1_ontology_convergence.md)): R3's scalar stop and S2's kill/pause fence sketch vs observed scoped holder/target evidence, never deadline-as-stop | derivation (X1 ruling) | a backend or engine adding a target-enforced stop primitive; an X4 fixture in which a stale holder's exec lands after a claimed fence |
| 09 Custody, keystore, writer placement | Q-22 (Q22-7) | §4 Q22-7a A–B and 7b A–C; S4 §3.2 ([S4:321–330](S4_credentials_egress.md)): parent environment, denylist scrub, `.env`, direct injection (kept only as `direct` mode), KMS-only (deferred to C1) vs a separate broker process (chosen) | derivation; S4's classes carried | OBS-S4-004 and OBS-L6-002; changes to platform keystore semantics; admitting semi-trusted in-process code |
| 10 Cross-custody copy | Q-22 (Q22-6) | §4 Q22-6 A–C; X1 XR-12 ([X1:661](X1_ontology_convergence.md)); X1:454 (no third option) | derivation | X4's construction choice and fixture outcome; a cryptographic review of the chosen construction |
| 11 Closure and capacity admission | X3 | X3:383: nominal numbers (rejected by X1 §6), unbounded best effort (rejected, G-f), precomputed worst case (chosen) | derivation + local-measurement (no byte column) | generated schemas exist (OBS-T3-002); the S7 pending-count reconciliation; an X4 overflow observation |
| 12 Store-migration writer-version gate | carried (resume part) + X3 | R4 §3.2 ([R4:257–258](R4_recovery_fork_replay.md)): resume on installed code (rejected) vs plan digest only (the default, not the only path; escape by replay-checked resume or re-plan fork). The SQLite fence-and-drain and Postgres expand-only split is X3's, from walk S-g | derivation | an X4 migration fixture with live runs failing; a store feature change in SQLite or Postgres |
| 13 Public Engine, registry, surfaces | carried | X1 XR-22 ([X1:671](X1_ontology_convergence.md)); U4 §3.2 options A–H ([U4:293–300](U4_server_api.md)): REST-only, Codex app-server shape, ACP, AG-UI, MCP, gRPC and GraphQL vs JSON-RPC 2.0 with one TypeBox registry (chosen) | derivation (U4's sources carried) | a seam the registry cannot express (X4); a transport or protocol revision (X5) |
| 14 Protocol profiles, negotiation | carried | the CONVENTIONS §10 negotiation rule ([CONVENTIONS:270–276](../research/CONVENTIONS.md)): preferred, accepted, detection and typed refusal vs echoing the peer or a fixed single revision | specification (standards pins, carried) + derivation | the CONVENTIONS §10 scheduled and event-driven re-check triggers (CONVENTIONS:277–279) |
| 15 Governed hosting, reply barrier | carried | H1 §3.2 (A)–(F) ([H1:346–351](H1_participant_abi.md)); H3 §3.1 ([H3:150](H3_participant_governance.md)): trust a vendor mode, require H for every rule, policy after transcript (rejected) vs per-requirement admission (chosen) | derivation (H1/H3 classes carried) | a first-class participant changes its permission protocol (X5); ACP v2 leaves draft |
| 16 Accounting, matched budgets | carried | X1 XR-13 ([X1:662](X1_ontology_convergence.md)); T3 §3.1 ([T3:115](T3_accounting_budgets.md)): adapter-default zeros and one undifferentiated USD total (rejected) | derivation | a provider changes usage semantics (X5); an X4 conservation fixture fails |
| 17 Export, disclosure, destinations | carried | T1 §3.2 ([T1:396–404](T1_otel_mapping.md)): live instrumentation as the source, an OTel backend as system of record and content inline by default (all rejected) vs P-span projection (chosen) | derivation (T1's classes carried) | an OTel GenAI semconv revision (X5); a change in a destination's erasure capability |
| 18 Supply chain, promotion admission | carried | X1 XR-08 and XR-09 ([X1:657–658](X1_ontology_convergence.md)); S6 §8.2 rules 1–4 ([S6:849–852](S6_supply_chain_trust.md)) | derivation | an S6 evaluator or registry provenance-policy change (X5); qualified by FND-I1-015's completion (§9) |
| 19 Injection defence, flow barriers | carried | S5 §4.1 ([S5:122–124](S5_injection_ifc.md)): delimiters and classifiers as auxiliary only; Fides's whole-context join as the initial C2 rule; CaMeL as the alternative behind a soundness gate; S4 §4.2 egress alternatives ([S4:597–604](S4_credentials_egress.md)) | derivation | OBS-S5-003 flow-engine selection; a measured defence result |
| 20 Evaluation integrity, environments | carried | E3 §3.2 ([E3:288–292](E3_benchmark_interop.md)); E4 §3.1 ([E4:106–113](E4_bundles_integrity.md)) | derivation (E3/E4 classes carried) | a Harbor `schema_version` change (X5); image-platform availability |
| 21 Experiment statistics | X3 | ADR-21 itself (X3:515): trial-level Wilson (only for declared independent units), stratified trial-label permutation (anti-conservative, FND-E2-003) and case-level sign-flip/permutation with case-cluster bootstrap (recommended, not admitted) | derivation + measured-spike (E2 simulation as recorded in FND-E2-003) | OBS-X3-002 calibration; a sequential method admitted |
| 22 Governed improvement, canaries | carried + qualified | I1 §6.8 ([I1:829–834](I1_promotion_pipeline.md)); I2 qualification items 1–5 ([I2 qualification:9–13](../planning/reviews/2026-10-27_I2_acceptance_qualification.md)). Item 1 is restated in full in §10 and in the FND-I1-014, FND-S7-011 and FND-I2-007 qualification rows | derivation | OBS-I1-002 harm-monitor admission and calibration; OBS-I1-001; the AC-I1-D3 reconciliation (O1/X4) |
| 23 Coordination, children, placements | carried + aligned | X1 XR-20 ([X1:669](X1_ontology_convergence.md)); S6 §9 ([S6:865–871](S6_supply_chain_trust.md)), with the optional C2+ hardened mode retained (CR-42) | derivation | the S6:871 measurement, executed under X4; an A2A or remote-parentage revision (X5) |
| 24 Scheduling, clocks | carried + qualified | X1 XR-21 ([X1:670](X1_ontology_convergence.md)); R5 §2.1 ([R5:133–138](R5_scheduling_triggers.md)): process-local cron, tracker as record, queue message as authority (rejected); package boundary per [R5:412](R5_scheduling_triggers.md) (§10 item 6) | derivation | X4's package-boundary decision for the C1 deadline service; a long-HITL profile fixture |
| 25 Offline-then-sync | X3 | the Q22-6 options; R4 §4.2 fork options ([R4:483–486](R4_recovery_fork_replay.md)) | derivation | the Q22-6 answer; X4 sync fixtures |
| 26 Sandbox, egress, credentials | fixed (Q-41, Q-42, Q-43) + carried | S4 §3.2 and §4.2 ([S4:321–330](S4_credentials_egress.md), [S4:597–604](S4_credentials_egress.md)); §4 Q22-10 C | operator-statement + measured-spike (S1/S2, per parent) + derivation | each macOS major (OBS-S1-003); the runner-only Linux result; a Windows host (OBS-S1-002); a change in provider egress semantics (X5) |
| 27 Python interop | carried | L2 §3.1 ([L2:104](L2_python_interop.md)): embedded Python parsers and a copied ecosystem runtime (rejected) vs narrow TypeScript codecs (chosen) | derivation | OBS-I2-001 and OBS-L2-001; an upstream format revision (X5) |
| 28 Context, instruction, verification | carried | X1 XR-16, XR-17, XR-18 ([X1:665–667](X1_ontology_convergence.md)). C1 rewind/omit is the Q22-8 A placement, recommended, pending operator (§5.1) | derivation | an X4 fixture outcome; a public case the binding cannot express; the Q22-8 answer |
| 29 Capability vocabulary | carried | X1 XR-07 ([X1:656](X1_ontology_convergence.md)) | derivation | a capability@3 revision; the selector-fill extension fixture (Q22-8) |
| 30 Operations, sweeps, notifications | carried | X1 XR-21 ([X1:670](X1_ontology_convergence.md)) | derivation | X4 sweep-fixture outcomes |
| 31 Local listener, browser session | X3 | ADR-31 itself (X3:535): a loopback-HTTP exception (kept as a candidate for X4 negatives) vs same-origin HTTPS (chosen); the code reading of FND-U4-002 (CR-47) | derivation + inspected-code (U4, carried) | X4 loopback negatives; browser cookie and Origin policy changes (X5) |
| 32 Distribution, release actions | carried | U5 §3.1 ([U5:121](U5_distribution.md)): a hosted global registry (prohibited non-goal) vs versioned JSON documents (chosen); L3 §3.1 (L3:178) | derivation | dated registry-policy refresh (X5); signing-policy ratification (O5) |
| 33 Model plane | carried | K4 §7.1 ([K4:871–891](K4_model_plane.md)): AI SDK provider layer vs pi-ai vs an own layer | per K4 | K4's six refresh conditions ([K4:885–891](K4_model_plane.md)) |
| 34 Verification, test strategy | carried | L7 §3.1 ([L7:91](L7_test_strategy_ci.md)): a Boolean JUnit-style result and an unstructured narrative (insufficient) vs a typed evidence manifest (chosen) | derivation | a testkit schema revision; X4 cell gaps |
| 35 Identity, sessions, presence | carried | L6 §3.1 ([L6:159](L6_identity_auth.md)): global run-id lookup, one shared team key, an enterprise directory (rejected) vs local opaque ids with replaceable bindings (chosen) | derivation; Q-14 is a working hypothesis | the Q-14 confirmation at O5; presence-verifier admission per platform (X4) |

## 8. Hygiene qualifications: stamps, citations, traces and status

<a id="x3r1-hygiene"></a>
| Item | Parent text | Defect (evidence) | Precise qualification |
|---|---|---|---|
| H1 F11 stamp | "**Retrieved:** 2026-11-02T20:24:00Z (final count after the peer-driven class split)" (X3:1468) | It is later than `frozen_at` 2026-11-02T20:23:50Z in the parent manifest and than the last heartbeat, 20:23:41Z. It appears in no parent log (grep of `docs/planning/work/X3/progress.md` and `source-read-log.md`). | The stamp was not taken from `date -u` at the measurement. X3r1 re-ran F11's exact command, read-only, at **2026-11-02T21:00:42Z**: `node -e 'const m=require("./docs/planning/work/X3/gen/obs-map.json"); …'`. It reproduced D-GEN 22, D-PAID 33, D-LINUX 4 and D-LINUX-HOST 4, so F11's claim stands with this stamp. Qualification row: FND-X3-011. |
| H2 F4 window | "2026-11-02T19:16:30Z–2026-11-02T19:36:10Z" (X3:1384) | 19:36:10Z is in no log; the nearest logged heartbeat is 19:36:06Z (parent `progress.md`). The post-peer reads behind CR-18 (L7:186–189) and CR-41 (I1 684–700, 754–762, 1036) are logged in the window 2026-11-02T20:08:08Z–20:12:00Z (parent `source-read-log.md`:40–41). | The window that the logs support for F4's reads is **2026-11-02T19:16:30Z–2026-11-02T20:12:00Z**. F4's claim is further qualified for completeness in §6. |
| H3 F12 window | "2026-11-02T19:05:47Z–2026-11-02T19:36:10Z" (X3:1480) | 19:36:10Z is in no log. §15, which F12 describes, was rewritten in phase 2 (parent `progress.md`, 20:18:58Z). | The logs support only the bounds **2026-11-02T19:05:47Z** (first logged read) **to 2026-11-02T20:23:41Z** (last pre-freeze log entry). F12's claim is superseded in substance by §3–§4 (P3). |
| H4 X2 citation | "([X2:145–704](X2_scenario_walks.md); acceptance G1–G9)" (X3:599) | The range spans unread lines. F5 lists the lines actually read (X3:1395). | Read as the twelve gap-record lines that the parent's F5 lists as read (X2:145, 192, 246, 293, 350, 411, 461, 510, 555, 605, 656 and 704), plus the X2 acceptance qualifications. X3r1 did not re-read X2, so it cannot say whether anything rests on the lines between them. |
| H5 REQ-ARCH-930 trace | "Keys live in a separate keystore package and custody process … (subject to Q22-7) · fixture-verified · C0 · F2" (X3:1676) | F2 (X3:1354–1363) covers transaction atomicity and never discusses the keystore. | The source trace is **F1** (keystore package identity, recommended Q22-7a option A, pending operator) together with **ADR-09 / Q22-7b** (custody process). The requirement text is unchanged and still "subject to Q22-7". |
| H6 F8 status | "**Status:** VERIFIED (derivation)" (X3:1429) | F8's own counter-evidence says "Linux enforcement from Node is unmeasured" (X3:1433), and the runner-only completion has not run ([S1r1:13–14](../research/S1r1_linux_enforcement.md)). | Status **PARTIALLY VERIFIED**. The TypeScript-first posture survives the evidence read, but Linux enforcement from Node is unmeasured and no Windows host exists. Qualification row: FND-X3-008. |

## 9. Half-rulings, label-only observation contributions and the question map

<a id="x3r1-rows"></a>
### 9.1 Half-rulings completed

- **FND-S2-015.** The parent row rules only the first conflict, that the remote child driver stays in the control plane. The second conflict appears only in CR-13 (X3:564). It concerns a stale remote holder that committed its dispatch marker and stalled before its exec, which can land that exec after recovery in the same unrotated sandbox.
  - *Completion:* CR-13's ruling is carried into the row. The stale holder's in-flight exec is handled by the remote ComputeFence (ADR-08: kill-by-sandbox; connect-without-rotation is never a fence; only observed scoped holder or target evidence proves stop; X1 XR-10).
  - *Not ruled:* neither X3 nor X3r1 rules whether recovery may then resume in the same sandbox (S2 §8.1 step 4), or needs a new sandbox or a target-enforced session generation fence.
  - *Routing:* X4 fixtures a stalled pre-fence holder; O1 reconciles §8.1 step 4 with ADR-08.
- **FND-I1-015.** The parent ruling covers active admission at resolve time for every placement and admission revalidation on resume. It omits the operator-scope record that the claim names.
  - *Completion:* in-process placement of promoted code also requires the operator-scope record of the supply-chain note's §8.2 rule 2 ("`in-process` requires an operator-scope record like any third-party package", [S6:850](S6_supply_chain_trust.md)). Agent-authored packages are admitted for `component-host` placement by default. REQ-ARCH-1007.

### 9.2 Observation contributions stated or re-routed

- **OBS-W3-002**, "X3 (contract oracle)". X3's share is stated as the contract that the independent oracle checks:
  1. exact unit dimensions, conserved atomic cursor and reservation transfer, held exposure and the all-in-flight bound (X1 XR-13, [X1:662](X1_ontology_convergence.md); parent CR-16, ADR-16);
  2. the usage cursor and the account delta committing together in one StoreScope transaction (ADR-06; topology per Q22-5, recommended option A, pending operator);
  3. local fleet and coordination at C1 with a conserved carve (ADR-23; X1 XR-20);
  4. a current-generation recheck at forwarding (parent §13 row 37).

  Building the independent exact oracle over FT-1 … FT-12 remains X4's fixture work. X3r1 did not read W3's FT table.
- **OBS-L6-002**, "X3 lifecycle/copy transaction/custody". X3's share is stated as converged content, with one re-route:
  - *Lifecycle* follows CR-04 and the §4.2 order:
    1. the freeze epoch commits in D1 and is mirrored to D2 before acknowledgement;
    2. new reads, starts, resumes, copies and key grants are rejected;
    3. holders and copy reservations are quiesced, with StopEvidence, and the phase stays blocked while any is unresolved;
    4. keys are destroyed in D2;
    5. a receipt is written in D1;
    6. metadata-only cleanup follows, and `ErasureStatus` reports finality and escrow.
  - *Custody* follows ADR-09 (recommended Q22-7 option A, pending operator).
  - *The copy transaction was not converged by X3.* The concrete cross-custody copy construction and its copy-reservation-versus-freeze fixtures are **re-routed to X4** (Q22-6; ADR-10), with O1 recording the selection.

<a id="x3r1-qmap"></a>
### 9.3 Parent §13 row 51 split into per-question rows

Parent row 51 (X3:1336) compresses twelve note groups into one "answered (design) with Q-22 items for copy/custody". The source questions are the parent WIP copy `docs/planning/work/X3/addressed-open-questions.md`, lines 222–321, read in full. Each row's resolution is the parent's own mapping in row 51 and the ADRs named there, all read here. Statuses below are honest per question:
- **answered (design)**: the parent states the ruling at the engineered layer.
- **partial**: part is ruled and the rest is named.
- **routed**: the parent states no answer and names an owner.
- **not answered**: the item is open.

This split supersedes row 51's single status.

| Note · OQ | Question (abridged) | Parent resolution | Status |
|---|---|---|---|
| U2 · 1 | C0 engine factory; ratify resume/unpark/diff/presentation methods and lineage projections | ADR-13 (`createEngine` in the optional kernel at C0; missing seams disable flows) | partial: factory placement answered; the individual methods are not ratified (O1, finite registry per X1 XR-22) |
| U2 · 2 | U4 C0 "no content" vs explicit `presentation@1` | CR-20 (R, X1 XR-31); ADR-13 | answered (design) |
| U2 · 3 | TaskContractRef/stopOn binding, A3 overlay, precise strategy/validator signatures | CR-08; ADR-28 | partial: binding and overlay answered; signatures not given (O1) |
| U2 · 4 | ACP cancellation/session continuity, v1 structured errors, idle sessions, in-process vs C2 wire fork, permission presence | ADR-14, ADR-15 (fork only at head), ADR-35 | partial: fork placement and presence rule only; cancellation, errors and idle sessions not ruled (X4/O1) |
| U2 · 9 | long-wait clock/budget profiles and scheduling authority; C0/C1/C2 boundaries | ADR-24; CR-35 | partial: profiles answered (design); the C1 deadline-service package boundary stays with X4 (§10 item 6) |
| U3 · 1 | finite public method/action/projection registry, receipt listing and fencing, generation metadata | ADR-13 | partial: rule answered; enumeration O1 |
| U3 · 2 | qualify U4's version table with AG-UI newer-minor rules; test the pipeline | ADR-14 | partial: version rule answered (design); pipeline test X4 |
| U3 · 3 | select and admit preview/authenticator/surface profiles; browser session policy; loopback exception | ADR-31, ADR-35 | partial: browser profile answered; profile admission not done (X4); loopback stays an X4 candidate |
| U3 · 5 | A2UI later release slice | ADR-14 (disabled until a renderer is admitted) | partial: deferred until renderer evidence (X4/X5) |
| U3 · 6 | trace-to-dataset selected-copy/consent/lineage; C2 wire experiment control and fork | ADR-17; ADR-10; row 51 ("C2 … kept") | partial: C2 hypotheses kept; copy semantics depend on Q22-6 (pending) and X4's construction |
| U5 · 1 | distribution/trust Engine operations; supersession vs immutable run/resume bindings | ADR-18; X1 XR-09 | partial: supersession rule answered; operation enumeration O1 |
| U5 · 2 | final signing policy and release manifest; first-party vs third-party age | ADR-32; ADR-04 | partial: waiver kept distinct from the age exception; signing policy ratified at O5 |
| U5 · 4 | admit optional TUF and importer profiles after fixtures | ADR-32 (optional TUF for C2 team mirrors) | routed: admission after fixtures (X4) |
| U6 · 1 | census aliases, satellites, Engine additions, facet placement in one export map | parent §5.3; ADR-34 | partial: census contract answered; export map O1 |
| U6r1 · 1 | public export and package placement for Keystore and operation/reconciliation streams | §4.2; keystore package recommended (Q22-7a) | partial: Q-22 pending |
| U6r2 · 1 | public export for C0 replace/refresh, C1 edit receipts, browser mapping, selector-only filling | ADR-28; ADR-29 (selector-fill gated, Q22-8) | partial: selector-fill gated; schemas O1 |
| L2 · 1 | bridge operation/attempt/generation/hop schema, loss receipts, post-terminal stream | ADR-27 (`pybridge@1`) | partial: protocol answered; names and schema O1 |
| L2 · 2 | which Python implementation and port closure satisfies OBS-I2-001 | ADR-27 (data/proposal interchange only until OBS-I2-001 and OBS-L2-001 pass) | routed: X4 |
| L2 · 4 | size optional C2 OAS subset, thin client, legacy A2A | ADR-27 (optional C2) | routed: sizing X4 |
| L2 · 5 | incorporate the Q-3 wording | Q22-1 (§4) | answered (presented; pending operator) |
| L3 · 1 | ratify parser satellite, QuickJS, Tasks poller, Cedar C1, MCP negotiation, OTel 2.x; dependency-free core | ADR-04 | partial: carried as candidates; Q22-2 pending; ratification O5 |
| L4 · 1 | trust-root freshness, signature bytes, waiver identities; generator dialect | ADR-18; ADR-32 | partial: evaluator and waiver distinction answered; signature bytes and dialect not specified (O1) |
| L4 · 2 | X4 scheduling; OBS-R6-003 deployment/G2 readout with X3/X4 | Q22-3 (§4) for the G2 share | partial: G2 share presented; scheduling X4 |
| L5 · 1 | cross-custody content-identity contract | ADR-10; Q22-6 | partial: Q-22 pending; construction X4 |
| L5 · 2 | FND-S4-023 server-secret conflict and tier | CR-07 | partial: answered (design) apart from the custody-process clauses, which are pending under Q22-7b (§5) |
| L5 · 3 | StoreDescriptor/StoreId and deployment facts; trust stream; admission representation | parent §5.1; CR-37 | answered (design) |
| L5 · 4 | measure a durable object backend and threshold | ADR-05 (threshold by measurement, OBS-R2-004) | routed: X4 |
| L6 · 1 | tenant/StoreId-qualified refs, principal action vocabulary, copy-generation transactions, stream schemas | ADR-35; §4.2; ADR-10 | partial: copy transactions depend on Q22-6; schemas O1 |
| L6 · 2 | ratify sole custody mint/verify with protected roots and the C1 server placement, or an alternative ADR; content-writer isolation | ADR-09 | partial: Q-22 pending (Q22-7b); no separate content writer at C0 |
| L6 · 3 | select and admit preview/authenticator/surface profiles | ADR-35 (admission rule only) | not answered: selection and admission routed to X4 |
| L6 · 4 | optional OAuth AS binding; modern/legacy peers; ACP distribution/Registry | ADR-14; ADR-35 | partial: AS binding not chosen; peers X4 |
| L6 · 5 | frozen-scope cancellation, metadata-only closure, idempotent custody receipts, cross-store copy reservation | CR-04; parent §5.2; ADR-10 | partial: order and closure answered; copy reservation depends on Q22-6 |
| L6 · 6 | independently erasable first-write subkeys, or the bounded partial-redaction claim | ADR-09 | answered (design) |
| L7 · 1 | public schema/binder gates for C0 security slices and related contracts | parent §5.3 binder gates | partial: gates named; exact schemas O1/X4 |
| L7 · 2 | OBS-K1-007 literal equal live accounting | CR-18 (open) | not answered: open for X4 and the coordinator |

Tally of the 35 rows: answered (design) 4; partial 25; routed 4; not answered 2. U2 · 9, U3 · 2 and U3 · 5 were moved from answered to partial after the internal peer pass.

## 10. The six optional items, each carried as a qualification

<a id="x3r1-optional"></a>
1. **ADR-22 item 1: deadline and no retroactive authorization** (X3:517; FND-I1-014 (a)). The parent lists "channel, incumbent, candidate, assignment, fractions and evidence contract". I2 qualification item 1 ([I2 qualification:9](../planning/reviews/2026-10-27_I2_acceptance_qualification.md)) requires all of the following:
   - before initial canary exposure **and every subsequent forward traffic change**, a current principal decision or applicable standing decision covering the exact channel, incumbent `p0`, candidate `p1`, assignment rule, finite fractions or schedule, **deadline**, and guard or evidence contract;
   - current authority and exact artifact identities revalidated before every channel write, with each use recorded;
   - "**Final S7 approval cannot retroactively authorize canary exposure**";
   - expired, revoked or changed coverage **holds the next move**.

   ADR-22 and FND-I1-014's part (a) are qualified to that full text (REQ-ARCH-1009). The parent's rollback clause (item 4), trigger (e) and the non-admission of the harm monitor stand.

2. **Standalone-adoption story for ClosureProfile admission** (parent §5.2, X3:379–425). A hand-rolled loop that wants bounded parallel tool calls or durable pending approvals proceeds as follows:
   - It builds its own `ClosureDemand` (frontier counts plus one transition entry per schema, each with `maxEncodedBytes`).
   - It obtains the backend's declared `StoreCapabilities` (parent §5.1) and a `ClosureProfile` (X1 §13.1).
   - Before it admits the batch, it calls the pure `ClosureAdmission.evaluate(profile, store, demand)` (X3:390–391).
   - It needs no kernel, workflow engine, composer or server.
   - Missing `maxEncodedBytes`, or a demand over the protected reserve, yields `{kind:'refused'}`. That is the supported outcome: the loop then runs sequentially or refuses the feature.
   - An adopter without the ledger supplies a declared capability object, and its admission is only as strong as that declaration. It cannot claim the reference composition's protected-reserve guarantee.

   This changes no interface and no package placement.

3. **Q22-5 C0 fallback and a composite crash-atomicity failure** (X3:1517). The fallback is corrected in §4 Q22-5:
   - A contention failure keeps A, with one writer process per SQLite store.
   - A crash-atomicity failure makes the affected feature a typed admission refusal ([approval-contract:467](X1r4_artifacts/approval-contract.md)). C0 round 1 then cannot claim basic durable approval until X4 restructures the group into one SQLite transaction and the fixture passes.
   - Because [approval-contract:483](X1r4_artifacts/approval-contract.md) fixes that placement, a design that cannot pass returns to the operator rather than leaving C0.

4. **Run row: semantic owner vs writer** (X3:221 against X3:311). In the §4.2 run row, "ledger `RunWriter`" is the **fenced writer** through which producing parts append: the kernel or workflow driver, the effects gate, model, context, budget and sandbox. It is not the semantic owner. Run-stream event semantics belong to those producing parts, as §5.1 says ("it does not own event semantics (the producing parts do)") and as the event registry's `semantic_owner` column records (the column list is quoted in F3, X3:1371). The column heading "Semantic owner (producing components)" should be read that way for the run row.

5. **Approval-contract:338 duty bound.** [approval-contract:338](X1r4_artifacts/approval-contract.md) leaves "actual authenticated/atomic header storage" of the receiving-run `authority.grants.bound` header group to X3/X4. X3r1 binds it at the engineered layer:
   - The header group commits **once, as one transaction group in the receiving run's StoreScope**, before that run's first effect intent and before any C.
   - Under Q22-5 option A (recommended, pending operator), that is the co-located store's transaction.
   - Under option B, it commits in the run store, and its grant-set digest and authenticated user-policy digest are inputs that C's cross-store serialization primitive must check.
   - The authority part authenticates the user-policy digest at admission. A backend that cannot commit the group atomically refuses receiving-run standing import with the contract's typed refusal (`standing-import-unavailable`, approval-contract:342).
   - Fixture execution is X4's (REQ-ARCH-1008).

6. **Scheduler package placement against R5:412** (X3:29, X3:42). R5 places "a C1 narrow deadline service … in the resident server composition over public wait APIs, subject to X4 confirming its package boundary", and leaves "U1's full `scheduler` package … proposed C2" ([R5:412](R5_scheduling_triggers.md)). The parent's "the scheduler package starts at C1 with the narrow deadline waker" is therefore qualified:
   - The C1 deadline service's package boundary is X4's to confirm. It may live in the resident server composition, over public wait APIs, without a `scheduler` package at C1.
   - The full `scheduler` package stays C2.
   - The parent's C0 change stands: no C0 scheduler package, with the C0 wait record in `ledger` and manual resume through the Engine.

## 11. Coordinator-only qualification rows and the preservation report

<a id="x3r1-qualification"></a>
**Files.** The rows below are **not** in this note's Proposed register entries. Each extends a parent proposed row that has not merged yet; merged before the parent row, it would be overwritten by the later verbatim parent merge.
- [`X3r1_artifacts/parent-qualification-findings.csv`](X3r1_artifacts/parent-qualification-findings.csv), 23 rows: FND-X3-010, X3-004, X3-008, X3-011, S4-023, X1-001, W1-010, W1-018, S2-015, I1-015, I1-014, U1-007, U4-016, S4-024, U1-015, U6r2-002, U1-011, R6-019, E3-012, L7-008, S7-011, I2-007 and U4-002.
- [`X3r1_artifacts/parent-qualification-observations.csv`](X3r1_artifacts/parent-qualification-observations.csv), 3 rows: OBS-S4-002, W3-002 and L6-002.
- The headers equal the register headers exactly.

The coordinator appends them only **after** the parent's proposed rows merge verbatim (§1 merge order).

**Construction.** `docs/planning/work/X3r1/gen/qual.mjs` reads the frozen parent read-only: its note CSV blocks, plus its `X3_artifacts/findings.csv` mirror for the FND-X3 rows. For each row it keeps every parent field byte-for-byte as a prefix and appends:
- for findings, a rationale clause beginning "X3r1 qualification (2026-11-02; append-only repair of the X3 readout; engineered design only; no execution; nothing satisfied):", a landing clause beginning "X3r1 qualification:", and an evidence pointer to this note's anchor;
- for observations, one landing clause and the anchor.

**Preservation checks.** Recorded in [`X3r1_artifacts/preservation-report.json`](X3r1_artifacts/preservation-report.json), counted by class there; all pass with 0 failures:
- the claim or question is verbatim;
- `finding_id`, `unit_id`, `severity` and `disposition` are unchanged, and the disposition is open or defer;
- rationale, landing and evidence are exact prefix extensions;
- the observation's `question`, `owner`, `earliest_readout`, `required_evidence`, `blocks` and `status` (open) are unchanged;
- no appended text contains an embedded newline;
- no appended work assignment (`<unit> —`) names an accepted unit (checked against the ledger's done set);
- no appended landing claims satisfaction (checked on all 26 rows);
- each parent note row equals its `X3_artifacts` mirror, where one exists;
- headers and column counts equal the registers;
- all 62 frozen parent paths are byte-identical, and the manifest SHA-256 is `c05f9e15fe97c5320d0d07d10e7deae25b567459befb3cfe08661e40dd4743a0`.

**What the rows do not do.**
- They satisfy no observation.
- They keep every execution, Linux-workflow, paid, Q-22 and Q-23 gate open.
- They assign no work to an accepted unit.
- They re-own nothing: X3 is not re-added as an owner.

Statements in parent prose that have no row of their own are carried by the precedence map (§2) and by this note's own findings (§12, FND-X3r1-001 … 009). These are the §6 introduction, CR-07, CR-18, the §13 row 51, Question coverage A1/A2 and the REQ-ARCH-907/915/930 texts.

## 12. Findings

<a id="f1"></a>
### F1 — Parent Q22-1 option B contradicts Q-42, so the parent's "options vary only unfixed boundaries" claim fails

**Claim:** Q-42's selected text makes full Windows enforcement a C1 deliverable (REQ-SEC-111), and its question records that this enforcement needs a native helper. The parent's Q22-1 option B ("TypeScript only, no native helpers (Windows enforcement stays refused indefinitely)") therefore contradicts a fixed ruling, and F12, FND-X3-010, the §15 introduction, Q22-8, §17 item 1 and Question coverage A2 overstate the readout.  
**Status:** VERIFIED (derivation over texts read in full)  
**Evidence class:** derivation  
**Evidence:** DECISIONS:380–383 (the Q-42 question, selected option, interpretation and consequence "X4 places REQ-SEC-111 in C1"); X3:1497 (the Q22-1 *Fixed* line truncates Q-42 to "Windows refuses at C0 without a helper or MXC"; option B as quoted); X3:477 (ADR-02 lists the "Windows enforcement helper (C1, Q-42)"); the repeated claims at X3:1476, 1488, 1532, 1559 and 1611; the failure record's coordinator confirmation (lines 16–17).  
**Retrieved:** 2026-11-02T20:46:43Z–2026-11-02T20:55:45Z  
**Counter-evidence:** none found. Q-42 contains no clause that leaves Windows enforcement optional, and an indefinite refusal is not "a C1 deliverable".  
**Implication for the spec:** option B is withdrawn as "requires reopening Q-42; not asked here", and Q-42 is restated in full in Q22-1 and Q22-8 (§4). REQ-ARCH-1001 makes §4 the readout that is presented.  
**Outline delta:** CORRECTS the X3 readout against OL-077 (bounded questions that never pre-fill and never offer an option a fixed ruling excludes).

<a id="f2"></a>
### F2 — A mechanical sweep of 33 options against 22 fixed rulings finds two more parent options that contradict a ruling as worded, and omissions in every parent *Fixed* line

**Claim:** Besides Q22-1 B, two parent options contradict a fixed ruling as worded: Q22-3 B (engine journal as the record) and Q22-4 C (external trace store of record), both against Q-21 G1-2. Seventy-nine cells are compatible only under a condition now written into the option text. Among them are the disclosed Q-19 whole-vision narrowings of Q22-3 C, Q22-6 C and Q22-9 C, which stay offered, and the C0 enlargements of Q22-8 C and Q22-9 B. Every one of the ten parent *Fixed* lines omits at least one applicable ruling.  
**Status:** VERIFIED (local measurement over the encoded verdicts; each verdict is a derivation reviewable in the CSV)  
**Evidence class:** local-measurement + derivation  
**Evidence:** exact command `node docs/planning/work/X3r1/gen/sweep.mjs <stamp> docs/planning/work/X3r1/sections/04-readout.md`, run from the repository root. Its last run, stamped 2026-11-02T22:05:48Z, reports 0 errors, and every §4 *Fixed* line contains every applicable ruling. Output: [`g2-option-ruling-sweep.csv`](X3r1_artifacts/g2-option-ruling-sweep.csv), 726 rows. Texts read: DECISIONS 1–124, 313–325 and 369–493; approval-contract 305–354 and 460–489; meta-plan 107–161 (including :109); parent X3:1485–1543; and accepted owner rows R6:666, R2:363 and T1:398.  
**Retrieved:** 2026-11-02T20:46:50Z–2026-11-02T21:00:42Z (reads); 2026-11-02T22:05:48Z (generator run)  
**Counter-evidence:** the phase-1 candidate withdrew Q22-3 C and Q22-9 C against Q-19 and marked Q22-3 B ✗ against Q-20. The internal peer and the coordinator showed that both over-read the rulings: Q-19 does not fix the catalogue's contents or tiers (meta-plan:109; DECISIONS:89), and Q-20's "standalone" means adoptable without the kernel. Both are corrected (§14). "One record" (G1-2) is operator text paraphrased under Q-16, so another reading of Q22-3 B remains possible. Compatible option D is offered.  
**Implication for the spec:** §4 supersedes the parent's §15. It withdraws only Q22-1 B, Q22-3 B and Q22-4 C, and adds Q22-3 D and Q22-4 D under new letters (REQ-ARCH-1001, 1002, 1005).  
**Outline delta:** CONFIRMS OL-077 (bounded, mutually meaningful options with recommendations); EXTENDS OL-003.

<a id="f3"></a>
### F3 — Nine rows and three prose statements presented a pending Q-22 choice as made, and "X3-selected bindings" needs one interpretation

**Claim:** A scan of the 581 parent X3 contributions finds nine true residuals and two false positives. Its markers cover every feature each Q22 item varies.
- **Residual rows:** FND-S4-023, FND-X1-001, OBS-S4-002, FND-W1-010, FND-U6r2-002, FND-U1-011, FND-R6-019, FND-E3-012 and FND-L7-008.
- **Prose statements:** CR-07, the rewind/omit placement at X3:53 and X3:529, and the engine-adapters package at X3:29 and CR-12.
- **The phrase:** "on the X3-selected bindings" appears in 448 of 495 parent finding rows, and "on the selected bindings" in FND-X3-005. One interpretation finding, FND-X3r1-003, fixes their meaning, maps the parent §15 anchors and letters, and fixes the presentation timing.

**Status:** VERIFIED (local measurement plus manual review of the 11 flags)  
**Evidence class:** local-measurement + derivation  
**Evidence:**
- `node docs/planning/work/X3r1/tools/pendscan2.mjs`, which supersedes the phase-1 `pendscan.mjs`; it missed FND-U6r2-002 (peer issue 3);
- the "X3-selected" count (HB11) and the anchor and timing counts (HB25) in `progress.md`;
- the rows as extracted with `tools/px3.mjs` and `tools/pobs.mjs`;
- X3:29, 53, 529, 558 and 563;
- approval-contract:479.

**Retrieved:** 2026-11-02T20:48:21Z–2026-11-02T22:03:08Z  
**Counter-evidence:** the marker list is finite, so a residual worded without any marker would escape. The general rule in FND-X3r1-003 covers such rows by reading.  
**Implication for the spec:** qualification rows add the pending clause (§5.1). O1 and X4 apply FND-X3r1-003 (REQ-ARCH-1003).  
**Outline delta:** CONFIRMS OL-077 (never pre-fill answers).

<a id="f4"></a>
### F4 — Six routed conflict rows were missing from the contradiction register, and one of them silently narrowed an accepted contract

**Claim:** FND-W1-018, FND-S4-024, FND-U4-016, FND-U1-007, FND-U1-015 and FND-U4-002 record conflicts between accepted notes but are absent from parent §7. They are now CR-42 … CR-47.
- FND-W1-018's X3 clause ("optional hardened mode is not offered in spec 1") narrowed the supply-chain note's §9 and is aligned with it.
- FND-U1-007 cites XR-18 where XR-19 governs.
- CR-18 points to open question 2 instead of 6.
- The CR range omits CR-41.

**Status:** VERIFIED  
**Evidence class:** local-measurement + derivation  
**Evidence:** `node docs/planning/work/X3r1/tools/crossnote.mjs` and `tools/conflictscan.mjs` (results in §6); [S6:861–871](S6_supply_chain_trust.md); [X1:655, 667, 668](X1_ontology_convergence.md); X3:548, 569, 594, 1610, 1638 and 1653; the parent's CR status count reproduced at 2026-11-02T21:00:42Z (41 rows: 22 X3, 17 R, 1 open, 1 O1).  
**Retrieved:** 2026-11-02T20:46:50Z–2026-11-02T21:08:56Z  
**Counter-evidence:** both scans read row text only. A conflict described in an unread note body, without the scanned words, would not be found (*What I did not examine*).  
**Implication for the spec:** O1 carries CR-01 … CR-47 (REQ-ARCH-1000). The optional C2+ hardened mode stays available for X4 to place (REQ-ARCH-1006).  
**Outline delta:** CORRECTS the parent's completeness claim; CONFIRMS OL-003.

<a id="f5"></a>
### F5 — Only six of 35 ADR candidates had refresh conditions; all 35 now have alternatives with sources, an evidence class and a refresh condition, or a carried pointer

**Claim:** Twenty-three ADRs are carried, with exact pointers to accepted owner anchors that record their alternatives:
- ADR-12 is carried for its resume part only;
- ADR-22, 23 and 24 carry X3r1 qualifications;
- ADR-26 is carried alongside its fixed rulings.

Seven are Q-22-dependent and take their alternatives from §4 (ADR-02, 04, 05, 06, 07, 09 and 10). Five are X3 derivations with alternatives named in the parent's own text (ADR-01, 11, 21, 25 and 31).  
**Status:** VERIFIED for presence (scan); the alternatives are those of the cited owner anchors, read here  
**Evidence class:** local-measurement + derivation  
**Evidence:** the scan of X3:475–543 for explicit *Refresh:* clauses (logged at HB11; ADR-14 and ADR-32 carry informal X5-refresh statements); the runtime note's refresh conditions ([L1:349](../research/L1_ts_runtime_toolchain.md)); the owner anchors read in full ranges: K4:871–892, R6:662–675, R2:353–366 and 699–709, S4:317–331 and 593–605, H1:342–352, H3:146–153, T1:392–405, S5:120–144, E4:102–127, L2:102–129, L6:155–188, U5:119–124, L7:89–116, I1:825–835, R4:248–260 and 479–487, U4:289–301, L3:174–181, U1:257–267, T3:113–118, R5:129–139 and E3:284–293; X1:648–671; CONVENTIONS:267–285.  
**Retrieved:** 2026-11-02T20:46:43Z–2026-11-02T21:58:25Z  
**Counter-evidence:** the owners' own evidence classes are carried, not re-audited.  
**Implication for the spec:** O1 records each ADR with its §7 row (REQ-ARCH-1004). The parent's "Every ADR keeps its refresh conditions" is superseded.  
**Outline delta:** CONFIRMS meta-plan §8 ("recorded as ADR candidates with current pins and refresh conditions").

<a id="f6"></a>
### F6 — Three stamps, one citation, one trace and one status in the parent need precise qualification

**Claim:** Each of the following is qualified, with the evidence in §8:
- F11's Retrieved stamp postdates the freeze;
- F4's and F12's windows end at a stamp found in no log;
- "X2:145–704" spans unread lines;
- REQ-ARCH-930 traces to F2, which does not discuss the keystore;
- F8 is PARTIALLY VERIFIED, not VERIFIED.

**Status:** VERIFIED  
**Evidence class:** local-measurement  
**Evidence:** greps of parent `progress.md` and `source-read-log.md` for the stamps (the 20:24:00Z and 19:36:10Z stamps are absent; 19:36:06Z, 20:08:08Z–20:12:00Z and 20:23:41Z are present); `frozen_at` 2026-11-02T20:23:50Z in the parent manifest; F11's command re-run at 2026-11-02T21:00:42Z (D-GEN 22, D-PAID 33, D-LINUX 4, D-LINUX-HOST 4); X3:599, 1354–1363, 1395, 1429, 1433 and 1676.  
**Retrieved:** 2026-11-02T20:46:50Z–2026-11-02T21:03:57Z  
**Counter-evidence:** none. The parent's other stamps were not re-audited.  
**Implication for the spec:** the qualification rows FND-X3-008 and FND-X3-011 and the precedence-map rows P21–P25.  
**Outline delta:** CONFIRMS the CONVENTIONS §2 stamp rule.

<a id="f7"></a>
### F7 — Two half-rulings, two label-only observation contributions and one compressed question-map row are completed

**Claim:**
- FND-S2-015 now carries CR-13's stale-exec ruling; the same-sandbox resume question stays explicitly unruled and routed.
- FND-I1-015 now requires the operator-scope record of the supply-chain note's §8.2 rule 2.
- OBS-W3-002's contract-oracle share is stated as converged content.
- OBS-L6-002 records that its copy construction was re-routed to X4.
- Parent §13 row 51 becomes 35 per-question rows: 4 answered (design), 25 partial, 4 routed and 2 not answered.

**Status:** VERIFIED (derivation over the parent text and the source questions read in full)  
**Evidence class:** derivation  
**Evidence:** X3:564 (CR-13), X3:489 (ADR-08) and X3:573 (CR-22); [S6:850](S6_supply_chain_trust.md); [X1:659, 662, 669](X1_ontology_convergence.md); X3:1336 (row 51); `docs/planning/work/X3/addressed-open-questions.md` 222–321; the ADR texts at X3:475–543.  
**Retrieved:** 2026-11-02T20:48:41Z–2026-11-02T21:00:42Z  
**Counter-evidence:** a status is a judgement. After the peer pass, U2 · 9, U3 · 2 and U3 · 5 read as partial, not answered.  
**Implication for the spec:** qualification rows (§9); X4 and O1 own every residual named.  
**Outline delta:** CONFIRMS OL-003.

<a id="f8"></a>
### F8 — The six optional items are carried, and two become requirements

**Claim:** The following are each corrected or bound:
- ADR-22 item 1, to I2's full text (deadline; no retroactive authorization; changed coverage holds);
- §5.2's standalone-adoption story;
- the Q22-5 C0 fallback, for a crash-atomicity failure;
- the run row's semantic-owner wording;
- the approval-contract:338 header-storage duty;
- the scheduler's C1 package boundary, against R5:412.

**Status:** VERIFIED (derivation)  
**Evidence class:** derivation  
**Evidence:** [I2 qualification:9](../planning/reviews/2026-10-27_I2_acceptance_qualification.md); X3:221, 311, 379–425, 517 and 1517; [approval-contract:338, 342, 467, 483](X1r4_artifacts/approval-contract.md); [R5:412](R5_scheduling_triggers.md).  
**Retrieved:** 2026-11-02T20:46:50Z–2026-11-02T21:01:00Z  
**Counter-evidence:** the header-storage binding is an engineered design with no fixture; under Q22-5 option B, its serialization depends on a primitive no one has designed.  
**Implication for the spec:** REQ-ARCH-1008 and REQ-ARCH-1009.  
**Outline delta:** EXTENDS OL-077's evidence discipline to the ADR and owned-part texts.

<a id="f9"></a>
### F9 — The coordinator-only qualification rows preserve every parent field exactly, and the frozen parent is unchanged

**Claim:** 23 finding and 3 observation qualification rows meet the following, and all 62 parent paths and the manifest are byte-identical:
- every parent field is an exact prefix, and claims and questions are verbatim;
- dispositions and status are unchanged;
- no work is assigned to an accepted unit;
- nothing is satisfied.

**Status:** VERIFIED  
**Evidence class:** local-measurement  
**Evidence:** exact command `node docs/planning/work/X3r1/gen/qual.mjs <stamp>`, last run 2026-11-02T22:05:48Z: [`preservation-report.json`](X3r1_artifacts/preservation-report.json) (0 failures; checks counted by class; parent manifest 62 files, 0 changed, SHA-256 `c05f9e15fe97c5320d0d07d10e7deae25b567459befb3cfe08661e40dd4743a0`).  
**Retrieved:** 2026-11-02T22:05:48Z  
**Counter-evidence:** the prefix checks also preserve any earlier error in the parent text; that is why the corrections are appended as clauses.  
**Implication for the spec:** the coordinator can apply the qualified-acceptance merge order in §1 without losing a parent contribution.  
**Outline delta:** CONFIRMS OL-003 traceability.

## 13. Resources, acceptance layers, tiers and theses

**Unit spend.** This unit made **0** paid provider or participant calls, and paid experiment spend is **USD 0**. It ran no spike, install, Docker, network service or hosted call and opened no account. `STOP-PAID` is retained in this WIP. This worker's native inference is **unmeasured** and is recorded `not-measured`, never zero. The coordinator-launched peer and the acceptance reviewer are separate contexts, accounted by the coordinator.

**Acceptance layers.** Everything here is **engineered**: the corrected readout, sweep verdicts, CR and ADR addenda, qualifications and interpretation. The local measurements are the sweep generator, the row scans, the F11 recount, the CR count and the preservation report, each with its exact command. No fixture, live or public layer is claimed.

**Tiers and build rounds.** X3r1 places no part. It makes explicit fixed placements that the parent's ladder omitted (REQ-SEC-111 and Bun/Deno conformance in C1; the Linux C0 claim after runner evidence; one remote backend at C1). The tier of every X3r1 requirement is stated with it.

**Theses.** The parent's thesis marks (X3 §10.3) are unchanged. The repair corrects how the readout presents options. It adds no evidence for or against T1–T10.

## 14. Internal peer critique and dispositions

<a id="x3r1-peer"></a>
**The peer pass.** A separate, fresh, read-only Devin `subagent_general` context (agent `27f0b869`, launched by the coordinator) reviewed the exact PEER-READY candidate. The launcher record shows all 95 of its assistant nodes on `claude-opus-5-5-xhigh`. The peer verified all 43 target hashes and the parent's 62 paths. The pass is critique only and confers no acceptance, and its report is not edited.

**Files.** Copied byte-exact into this WIP:

| File | SHA-256 |
|---|---|
| `peer-report.md` | `8e3fc609d950f6c72d38515d9da3e4adca7ab0a8ea58db50dd25437de3cc1b7d` |
| `peer-prompt.md` | `7a4180b8efec366058c200c23f66662d27382e58308d260d80ba57fded423d2d` |
| `peer-launch.txt` | `0540e79ee47e3c6786b0ab6105aaa6e7ce8b78387935c9c92b1973694e0a4123` |
| `peer-runtime.json` | `ad9f24f9a1d72925d12673db0beb1dd532d0f299c76398f8902447a4178c0c0d` |

**Tally as reported.** Focus areas: **7 PASS / 4 PARTIAL / 1 FAIL**, with FA12 (proportionality) failing. Issues: **0 blocker / 3 major / 14 minor / 4 suggestions**.

**Coordinator direction.** The coordinator's binding direction on majors 1–2 was received at the phase-2 resume (2026-11-02T21:56:19Z) and is applied.

**Sources re-read.** Every source the peer cites that this repair relies on was re-read in this context:
- approval-contract 80–88 and 285–292 (new);
- the runtime-toolchain note L1:349 (new);
- X3:53 and X3:529;
- the rows FND-U6r2-002, FND-S7-011, FND-I2-007, FND-U1-011, FND-R6-019, FND-E3-012 and FND-L7-008;
- DECISIONS 21–23, 36–37, 89, 108 and 119, meta-plan 109 and the failure record's lines 126 and 161, all within ranges already read in full here.

**Peer line-citation error.** The peer cites DECISIONS:37 for Q-8. In this file Q-8 is line 36 and Q-9 is line 37; this note uses those lines.

| # | Peer issue (abridged) | Disposition | Where |
|---|---|---|---|
| 1 | Q22-3 C and Q22-9 C withdrawn on an over-read of Q-19 | **fixed (coordinator direction)**: both reinstated as offered options; each discloses the catalogue rows it narrows (36; 31–32), Q-8's adapter clause (Q22-3 C) and Q-19's whole-vision scope; Q-19 cells re-marked c; C3 variants dropped as adding no decision value; §3.3, §3.5, F2, FND-X3r1-001 and the FND-X3-010 qualification updated | §3.3, §3.5, §4 Q22-3/Q22-9, F2 |
| 2 | Two *Fixed* lines list catalogue tiers that their own options change | **fixed**: catalogue tiers moved into "Context (tier hypotheses, not fixed)" lines in Q22-3, Q22-4, Q22-6 and Q22-9 | §4 |
| 3 | Residual scan missed FND-U6r2-002; F3's count falsified | **fixed**: scan broadened to every feature each item varies (`tools/pendscan2.mjs`), finding 9 residuals; qualification rows for FND-U6r2-002, U1-011, R6-019, E3-012 and L7-008; precedence P33 (X3:53, X3:529) and P34 (X3:29, CR-12); §7 row 28; F3 and FND-X3r1-004 corrected | §5.1, §2, §7, F3 |
| 4 | Q22-3 B ✗ against Q-20 over-reads | **fixed**: re-marked c; the withdrawal rests on G1-2 only | §3.3, §4, FND-X3r1-001, FND-X3-010 row |
| 5 | Applicable rulings marked "·"; authority attributed to Q-20 | **fixed**: G1-1 applied to Q22-5 (and attributed there); G1-3 to Q22-8 A/B/C and Q22-9 B, with the §3.1 paraphrase completed ("C0 still holds about 17 parts, so X4 must size each minimally"); G1-2 to Q22-9 | §3.1, §4, sweep CSV |
| 6 | Q22-4 is a near-empty choice | **fixed**: new compatible option D, external destinations as the only trace UI with the ledger the sole record, which tests Q-9's "local viewer" clause; C keeps its withdrawn letter | §4 Q22-4 |
| 7 | Interpretation does not cover anchors, letters or timing | **fixed**: FND-X3r1-003 and REQ-ARCH-1001/1003 extended; stable letters (new options take D); the seven anchored rows named; timing reading applied to 294 rows (the peer counted 293) | §4 preface, §5.2 |
| 8 | CR-42 re-routes the measurement without saying so | **fixed**: re-route stated in CR-42, the FND-W1-018 qualification and REQ-ARCH-1006 | §6, §11 |
| 9 | CR-44 status overstates its basis | **fixed**: read approval-contract 84–85 and 289; status is now "X3 row ruling; v4 check routed to O1" | §6 |
| 10 | ADR-02's runtime-note refresh list deferred | **fixed**: L1:349's conditions (a)–(g) read and recorded | §7 row 02 |
| 11 | FND-S7-011 and FND-I2-007 truncate I2 item 1 | **fixed**: qualification rows added | §10, §11 |
| 12 | F8 and F6 windows do not bracket their reads | **fixed**: F8 now ends at 21:01:00Z and F6 at 21:03:57Z | §12 |
| 13 | Two sources carry the wrong evidence class | **fixed**: SRC-X3r1-001 and SRC-X3r1-012 changed to derivation, with a limitation note | sources.csv |
| 14 | Q22-7a gaps; 7b-C helper | **fixed**: 7a condition and benefits/costs lines; 7b-C notes that it needs a new helper ADR under Q22-1 A | §4 Q22-7 |
| 15 | "Q-42 in full" abridged in Q22-8 | **fixed**: restated in full | §4 Q22-8 |
| 16 | Satisfaction check run on 16 of 19 rows | **fixed**: run on all 26 rows (23 findings, 3 observations) | preservation-report.json |
| 17 | H4 overclaims | **fixed**: now says X3r1 did not re-read X2 | §8 H4 |
| 18 | Question-map statuses generous | **fixed**: U2 · 9, U3 · 2 and U3 · 5 are now partial; tally 4/25/4/2 | §9.3 |
| 19 | Sweep labels inconsistent | **fixed**: the generator labels every option that gained conditions "offered, conditions written in" | sweep CSV, §3.2 |
| 20 | P14/F5 wording | **fixed**: "explicit *Refresh:* clause"; informal X5 statements in ADR-14 and ADR-32 noted | §2, §7, F5 |
| 21 | NFT-3 figure | **fixed**: the reviewer's 10.8–12.1 ms recorded as the reviewer's reading | §2 P32 |
| FA12 | Proportionality (FAIL) | **fixed** through issues 1, 2, 4, 6 and 7: one standard applied to every option (§3.1, §3.5); withdrawals now only Q22-1 B (Q-42), Q22-3 B (G1-2) and Q22-4 C (G1-2) | §3 |

Totals: 21 of 21 issues and the FA12 verdict fixed; none declined; none routed without a fix. Residual items routed by design (O1/X4) are listed under *Open questions*.

## Question coverage

| # | Unit question / deliverable / acceptance item (abridged) | Answered in | Status |
|---|---|---|---|
| Q1 | Which Q-22 options contradict a fixed ruling read in full (notably Q-42's C1 Windows deliverable), and which corrected, bounded, mutually meaningful option sets with conditional recommendations replace them without pre-filling? | §3, §4; F1, F2 | answered |
| Q2 | Which parent rows and statements still present a pending Q-22 choice as selected, and which cross-note conflicts (FND-W1-018, S4-024, U4-016, U1-007, U1-015) are missing from the register or narrow an accepted contract? | §5, §6; F3, F4 | answered: nine residual rows and three prose statements (broadened scan); FND-U4-002 also found by scan |
| Q3 | Alternatives with sources, evidence class and refresh condition, or a carried pointer, for each ADR; and the half-rulings, label-only contributions, question-map compressions, stamps, citations, traces and statuses that need qualification | §7, §8, §9; F5–F7 | answered |
| D1 | Append-only repair note: corrected G2 readout superseding §15 with a mechanical option-by-ruling table, CR and ADR addenda, exact precedence map, coordinator-only qualification rows, one coordinator-mediated read-only peer, frozen manifest | this note; `X3r1_artifacts/`; §14 peer dispositions | delivered: one coordinator-mediated peer (§14) and the frozen manifest |
| A1 | All 62 parent paths and the manifest byte-identical; the 5 PASS / 5 PARTIAL / 2 FAIL verdict retained; no parent proposal merges before qualified acceptance | §1, §11; `preservation-report.json` | met (re-checked at every generator run; final check at freeze) |
| A2 | No corrected option contradicts a fixed ruling read in full (Q-17, Q-19, Q-20, Q-21/G1, Q-35, Q-41–Q-48, Q-51, the floor with Q-47, approval-contract:483); such moves labelled reopening and not asked; nothing pre-filled | §3, §4; `g2-option-ruling-sweep.csv` | met |
| A3 | Every corrected parent claim carried by a qualification row that keeps the claim verbatim and every field as an exact prefix, keeps open/defer, assigns no work to an accepted unit and satisfies no observation | §11; `preservation-report.json`; prose without rows via §2 and FND-X3r1-001…009 | met |
| A4 | Every execution, Linux-workflow, paid, Q-22 and Q-23 gate open; design synthesis not presented as executed, fixture, live or public evidence | §1, §11, §13 | met |
| R1 | Q22-1: B withdrawn; Q-42 in full; F12, FND-X3-010, §17 item 1 and coverage A2 corrected | §4 Q22-1 and Q22-8; §2 P2–P6; qualification row FND-X3-010 | met |
| R2 | Mechanical option × ruling sweep with DECISIONS lines; omitted rulings listed; Q22-9 C qualified against Q-19; complete corrected readout | §3, §4 | met: Q22-9 C qualified and offered; withdrawals limited to Q22-1 B, Q22-3 B and Q22-4 C |
| R3 | Pending-clause residuals CR-07, FND-S4-023, FND-X1-001, OBS-S4-002; "X3-selected bindings" neutralized (choice stated) | §5 | met: nine residual rows qualified; interpretation finding chosen and extended to anchors, letters and timing (§5.2) |
| R4 | CR register: index the five rows, align W1-018, CR-18 pointer, CR-41 range, completeness claim | §6 | met |
| R5 | ADR register: all 35; §6 intro corrected | §7 | met |
| R6 | Hygiene: F11, F4/F12 stamps, X2 citation, REQ-ARCH-930 trace, F8 status | §8 | met |
| R7 | Half-rulings S2-015 and I1-015; OBS-W3-002 and L6-002; §13 row 51 split | §9 | met |
| OPT | ADR-22 item 1; §5.2 adoption story; Q22-5 fallback; run-row owner; approval-contract:338; scheduler vs R5:412 | §10 | carried, none dropped |
| OL-003, OL-077 | Clarify what to build and where it fits; gate readouts bounded, recommended, consequential, timely and never pre-filled | §2–§6; §4 | discharged for this repair |

## What I did not examine

1. **The runtime-toolchain note beyond line 349.** Its refresh conditions (a)–(g) were read and recorded for ADR-02 (§7); its other sections were not. *Disposition:* out of scope.
2. **The measurement sheets and the positioning note behind the parent's §15 evidence numbers** (L1, S1, S2, R2 sheets; P12). These are quoted here only as the parent quoted them, attributed "as quoted in X3:…". *Disposition:* out of scope for a readout-logic repair. The independent review checked those figures (G7 PASS, failure record lines 116–126).
3. **The v4 approval contract outside lines 80–88, 285–292, 305–354 and 460–489.** The file references `SubmissionRefusal` without defining a binding-digest-mismatch reason. *Disposition:* deferred to O1 (CR-44).
4. **W3's FT-1 … FT-12 table** (OBS-W3-002). *Disposition:* deferred to X4, which builds the oracle.
5. **S2 §8.1 step 4 and the effect model's F6** (FND-S2-015). *Disposition:* deferred to O1 for reconciliation and to X4 for the fixture.
6. **Unread note bodies** that might hold conflicts not worded "cross-note", "conflict" or "contradict". *Disposition:* deferred to O2 (independent review) and O1.
7. **The parent's §§2–5, 8–11 and 16 beyond the lines cited, and its 581-row §12 table.** These were not re-read; content not named in §2 stands as frozen, relying on the review's PASS for G1, G2, G3, G6 and G7. *Disposition:* out of scope.
8. **The S1 sheet behind NFT-3's "~11–13 ms"** (P32). *Disposition:* X4 re-measures under OBS-X3-001.
9. **SQLite atomic commits across attached databases in WAL mode** (Q22-5 B at C0). *Disposition:* X4, only if B is chosen.
10. **The X1 ownership-map CSV.** ADR-01's standalone-proposed alternative relies on X3:29. *Disposition:* out of scope (review G1 PASS).
11. **`local-only-docs/`, external sources, spikes and runtimes.** *Disposition:* out of scope (no spike authorized; STOP-PAID active).

## Open questions

1. **Operator, Q-22**, presented by the coordinator only after X3r1 and the qualified parent are both independently accepted: decisions Q22-1 … Q22-10 as in §4. No new §Q row is proposed. Nothing is pre-filled.
2. **O1:**
   - verify CR-44's binding-mismatch edge against the v4 contract;
   - reconcile S2 §8.1 step 4 with ADR-08 (FND-S2-015);
   - after the Q-22 answer, record which option each Q-22-dependent binding follows (FND-X3r1-003);
   - carry CR-01 … CR-47 and the ADR rows of §7.
3. **X4:**
   - the stalled pre-fence holder fixture (FND-S2-015);
   - the operator-scope-record refusal fixture (FND-I1-015);
   - the exact fleet balance/window oracle (OBS-W3-002);
   - selection and fixtures for the cross-custody copy construction (OBS-L6-002, Q22-6);
   - the receiving-run header-group commit and its typed refusal (REQ-ARCH-1008);
   - the C1 deadline-service package boundary (§10 item 6);
   - the S6:871 compatibility measurement, re-routed to X4, and then placing or declining the optional C2+ hardened compartment mode (CR-42).
4. **Coordinator:**
   - append the qualification rows in the §1 order;
   - present §4, not parent §15.
   - For awareness: the failure record's verbatim reviewer section abbreviates the parent manifest SHA-256 as "c05f9e15…3eac409f" (record line 33). The record header (line 9) and X3r1's recomputation give `c05f9e15…dd4743a0`.

## Spec requirements emitted

- REQ-ARCH-1000 — The cross-note rulings CR-01 … CR-41 (X3 §7) and CR-42 … CR-47 (X3r1 §6) hold in the canonical specification with their affected contracts. This supersedes REQ-ARCH-907's range "CR-01…CR-40" · engineered · cross-tier · F4
- REQ-ARCH-1001 — The G2 readout presented to the operator is X3r1 §4, which supersedes X3 §15. Parent option letters keep their meaning: Q22-1 B, Q22-3 B and Q22-4 C are withdrawn, and Q22-3 D and Q22-4 D are new. The readout is presented only after X3r1 and the qualified X3 are both independently accepted; withdrawn options are not asked, and no answer is pre-filled or inferred · engineered · n/a · F1, F2
- REQ-ARCH-1002 — Every option at an operator gate is checked against every applicable fixed ruling read in full, with the ruling line recorded. An option that contradicts a ruling as worded is withdrawn as "requires reopening …; not asked here" · engineered · n/a · F2
- REQ-ARCH-1003 — Until the operator answers Q-22, every specification statement that depends on a Q-22 decision reads "recommended (Q22-x option A), pending operator". "X3-selected bindings" means the recommended bindings, as qualified by X3r1, and after the answer the operator-selected options. Parent §15 anchors resolve to X3r1 §4 · engineered · cross-tier · F3
- REQ-ARCH-1004 — Every ADR candidate in the canonical specification records its alternatives with sources, its evidence class and its refresh condition, or an exact carried pointer to its owning accepted note's alternatives · engineered · cross-tier · F5
- REQ-ARCH-1005 — The tier ladder places REQ-SEC-111 (full Windows enforcement) and the Bun/Deno conformance runs in C1. No Linux C0 sandbox claim is made before runner evidence, and no second remote-sandbox backend is placed without a new operator decision · engineered · C0–C1 · F2
- REQ-ARCH-1006 — In-realm compartments are not a placement class at C0–C2. An optional C2+ hardened mode inside `in-process` for admitted packages is a recorded plan flag, never a sandbox, and is placed by X4 only after its compatibility-cost and policy-generation measurement, which is re-routed to X4 · fixture-verified · C2 · F4
- REQ-ARCH-1007 — Promoted code admitted for `in-process` placement requires an operator-scope record in addition to an active admission at resolve time, which every placement requires; promoted code otherwise defaults to `component-host` · fixture-verified · C2 · F7
- REQ-ARCH-1008 — A receiving run's `authority.grants.bound` header group commits once, atomically, in that run's StoreScope transaction domain, before its first effect intent and before any C. Its digests are authenticated by the authority part, and a backend that cannot do so refuses standing import with `standing-import-unavailable` · fixture-verified · C0 · F8
- REQ-ARCH-1009 — Before initial canary exposure and every forward traffic change, a current principal or standing decision covers the exact channel, incumbent, candidate, assignment rule, finite fractions, deadline and evidence contract. Authority and artifact identity are revalidated before every channel write, and a final approval never retroactively authorizes exposure. Expired, revoked or changed coverage holds the next move · fixture-verified · C2 · F8

## Proposed register entries

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-X3r1-001,docs/planning/reviews/2026-11-02_X3_acceptance_readout_failure.md,"X3r1 read: X3 acceptance readout failure record (coordinator and independent-reviewer record, not an operator ruling)",Heniochos planning program,2026-11-02T20:46:43Z,sha256:50359a23c4f261034d9de8fde3fbadcc5c4ec338a39f9c67a636c461318c1058,derivation,"Local program source read in bounded ranges 1-252 (full); window 2026-11-02T20:46:43Z–2026-11-02T20:46:50Z; design derivation only, no runtime claim"
SRC-X3r1-002,docs/planning/work/X3/peer-report.md,X3r1 read: X3 internal peer report,Heniochos planning program,2026-11-02T20:46:50Z,sha256:ceae19a2beee555945c808017e62862c6a8d6a89b876e4fcde3836bc284a9589,derivation,"Local program source read in bounded ranges 1-365 (full); window 2026-11-02T20:46:50Z–2026-11-02T20:47:37Z; design derivation only, no runtime claim"
SRC-X3r1-003,docs/design/X3_architecture_and_g2_readout.md,X3r1 read: frozen parent X3 note,Heniochos planning program,2026-11-02T20:46:50Z,sha256:bf10987d4f1d1b5ef3843bf6cd8c14e3ae3635ad9d0702d797ea9cb6a4091670,derivation,"Local program source read in bounded ranges 1-25, 26-91 (selected lines incl. 53), 215-236, 306, 311, 379-427, 471-595, 596-617 (599, 601), 627, 629, 641, 686, 1279-1338, 1339-1682; CSV blocks parsed by read-only scripts; window 2026-11-02T20:46:50Z–2026-11-02T22:03:08Z; design derivation only, no runtime claim"
SRC-X3r1-004,docs/design/X3_artifacts/final-manifest.json,X3r1 read: frozen parent manifest,Heniochos planning program,2026-11-02T20:47:37Z,sha256:c05f9e15fe97c5320d0d07d10e7deae25b567459befb3cfe08661e40dd4743a0,local-measurement,"Local program source read in bounded ranges parsed in full; 62 entries re-hashed; window 2026-11-02T20:47:37Z; design derivation only, no runtime claim"
SRC-X3r1-005,docs/design/X3_artifacts/findings.csv,X3r1 read: parent new findings mirror,Heniochos planning program,2026-11-02T20:48:41Z,sha256:1bf6390154b80ce1a7a21514711cdffb8afb1288a4c9e56ae4720c1bec7c7d0f,derivation,"Local program source read in bounded ranges 11 rows parsed; window 2026-11-02T20:48:41Z–2026-11-02T20:55:45Z; design derivation only, no runtime claim"
SRC-X3r1-006,docs/planning/DECISIONS.md,X3r1 read: operator decisions,Heniochos planning program,2026-11-02T20:47:37Z,sha256:df194848ace0d7271de5628392514004bb5d26c827609738ca172eabbc7cfdb7,operator-statement,"Local program source read in bounded ranges 1-124, 313-325, 369-493; window 2026-11-02T20:47:37Z–2026-11-02T20:55:45Z; design derivation only, no runtime claim"
SRC-X3r1-007,docs/design/X1r4_artifacts/approval-contract.md,X3r1 read: effective v4 approval contract,Heniochos planning program,2026-11-02T20:48:21Z,sha256:8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb,derivation,"Local program source read in bounded ranges 80-88, 285-292, 305-354, 460-489; grep for SubmissionRefusal and mismatch wording; window 2026-11-02T20:48:21Z–2026-11-02T21:58:55Z; design derivation only, no runtime claim"
SRC-X3r1-008,docs/design/X1_ontology_convergence.md,X3r1 read: X1 ontology convergence,Heniochos planning program,2026-11-02T20:48:41Z,sha256:87ee0313f681b37236d4f780e2362690fce32945889f2d9edb74e68570f32da9,derivation,"Local program source read in bounded ranges 454, 456, 458, 477, 640, 648-671; window 2026-11-02T20:48:41Z–2026-11-02T21:03:57Z; design derivation only, no runtime claim"
SRC-X3r1-009,docs/1_meta_plan.md,X3r1 read: meta-plan,Heniochos planning program,2026-11-02T20:48:21Z,sha256:c227653629e89715a7f6c7cc15bf0159ccc1b26c5bad301b25789c32de6a0056,derivation,"Local program source read in bounded ranges 107-161, 257-289; window 2026-11-02T20:48:21Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-010,docs/brief.md,X3r1 read: founding brief (paraphrased),Heniochos planning program,2026-11-02T20:48:41Z,sha256:7d978241e872528348a54bddb4a94b9cf8c8be4efcbe2ee5455f63a014e4cb59,operator-statement,"Local program source read in bounded ranges 1-40 (full); window 2026-11-02T20:48:41Z–2026-11-02T20:55:45Z; design derivation only, no runtime claim"
SRC-X3r1-011,docs/research/CONVENTIONS.md,X3r1 read: note conventions,Heniochos planning program,2026-11-02T20:46:43Z,sha256:7463afcabde8488842fac611c8062720dd79a30568eacdfd4d397307edb9ee5e,derivation,"Local program source read in bounded ranges 1-300 (full); window 2026-11-02T20:46:43Z–2026-11-02T20:46:50Z; design derivation only, no runtime claim"
SRC-X3r1-012,docs/planning/reviews/2026-10-27_I2_acceptance_qualification.md,"X3r1 read: I2 acceptance qualification (coordinator record, not an operator ruling)",Heniochos planning program,2026-11-02T20:55:45Z,sha256:a7b040ebc7e939654f643c91a479571cb79074bca2981a2e75ba770393ccbea9,derivation,"Local program source read in bounded ranges 1-17 (full); window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-013,docs/design/S6_supply_chain_trust.md,X3r1 read: supply-chain trust (accepted),Heniochos planning program,2026-11-02T20:48:41Z,sha256:dd6e36cb107cc787d99183d4a39d08c4288fb071fe469094d5644e8f9ec72eb0,derivation,"Local program source read in bounded ranges 832-871; window 2026-11-02T20:48:41Z–2026-11-02T20:55:45Z; design derivation only, no runtime claim"
SRC-X3r1-014,docs/research/S1r1_linux_enforcement.md,X3r1 read: runner-only Linux completion checkpoint,Heniochos planning program,2026-11-02T21:01:00Z,sha256:80d8b17eaeb1e3ad2af8b0b77528b4ca4836dcd161c2cd81975cf78b9bd3b7fb,derivation,"Local program source read in bounded ranges 1-22; window 2026-11-02T21:01:00Z–2026-11-02T21:03:57Z; design derivation only, no runtime claim"
SRC-X3r1-015,docs/planning/work/X3/addressed-open-questions.md,X3r1 read: questions addressed to X3 (parent WIP),Heniochos planning program,2026-11-02T20:55:45Z,sha256:fafcebec711e3e7a8684a994d18eda85b7b07bf5a344d2ee531a9edd3330069c,derivation,"Local program source read in bounded ranges 222-321 plus heading index; window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-016,docs/planning/work/X3/progress.md,X3r1 read: parent heartbeats,Heniochos planning program,2026-11-02T20:46:50Z,sha256:68ab592e9690d027b7392df39623df02e35ed0bfdfe5446d7a1c196d8eaad699,local-measurement,"Local program source read in bounded ranges stamp grep; 30-45; window 2026-11-02T20:46:50Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-017,docs/planning/work/X3/source-read-log.md,X3r1 read: parent source-read log,Heniochos planning program,2026-11-02T20:55:45Z,sha256:fa2a8e6b40d222055bbe0f8fa914af984aef88a29891fb526b04580ccebbf16d,local-measurement,"Local program source read in bounded ranges stamp grep; 39-45; window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-018,docs/planning/work/X3/gen/obs-map.json,X3r1 read: parent observation map (F11 recount input),Heniochos planning program,2026-11-02T21:00:42Z,sha256:5e1255098e7435723672120c4b927e1763c8717a35064fe810d0f33dfa07a627,local-measurement,"Local program source read in bounded ranges parsed by F11's command; window 2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-019,docs/design/R5_scheduling_triggers.md,X3r1 read: scheduling and triggers (accepted),Heniochos planning program,2026-11-02T20:55:45Z,sha256:f41706ea17b06528dbc4aee9b12cb8c06af46ce0079f164e04a169dfa13be95c,derivation,"Local program source read in bounded ranges 129-139, 412; window 2026-11-02T20:55:45Z–2026-11-02T21:01:00Z; design derivation only, no runtime claim"
SRC-X3r1-020,docs/design/U1_sdk_packages.md,X3r1 read: SDK packages (accepted),Heniochos planning program,2026-11-02T20:48:41Z,sha256:814717aa79bed293c0a161ec2f719afb13bbb599ae28df0be03cfda901da3652,derivation,"Local program source read in bounded ranges 257-267; grep lines 89, 108, 110 (first 300 characters), 405; window 2026-11-02T20:48:41Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-021,docs/design/L3_dependency_policy.md,X3r1 read: dependency policy (accepted),Heniochos planning program,2026-11-02T20:48:41Z,sha256:0d5ba83b0409e6e45c246b52f3a4e66c707146e5a6cedca3e0902374e56a2d1b,derivation,"Local program source read in bounded ranges 174-181; grep line 464; window 2026-11-02T20:48:41Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-022,docs/design/K4_model_plane.md,X3r1 read: model plane (accepted),Heniochos planning program,2026-11-02T20:55:45Z,sha256:e3cb1d76fde79c24c20719d068f0b0dcf1b49c60a0447fc3231cfc268092a5b5,derivation,"Local program source read in bounded ranges 871-892; window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-023,docs/research/R6_durable_engine_adapters.md,X3r1 read: durable engine adapters (accepted),Heniochos planning program,2026-11-02T20:55:45Z,sha256:d818d7fe8828c7edf9d27d6651f0b3e46ac43d4a196dd7f7678e876adda1dcbd,derivation,"Local program source read in bounded ranges 662-675; window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-024,docs/design/R2_ledger_design.md,X3r1 read: ledger design (accepted),Heniochos planning program,2026-11-02T20:55:45Z,sha256:89c293b1547d9ed85ee735eecc7507bea7bf9552cdfa3c466c853d8cadc2200e,derivation,"Local program source read in bounded ranges 353-366, 699-709; window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-025,docs/design/S4_credentials_egress.md,X3r1 read: credentials and egress (accepted),Heniochos planning program,2026-11-02T20:55:45Z,sha256:f2777f45ae39c44239aaf5ccd071fa6d31897099f4ef2ccb0a5ecb6662b8d486,derivation,"Local program source read in bounded ranges 317-331, 593-605; window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-026,docs/design/H1_participant_abi.md,X3r1 read: participant ABI (accepted),Heniochos planning program,2026-11-02T20:55:45Z,sha256:7b0800487013d5d1b37025cdf151e4c00d27cc73aa5dead0b6216f3bde8657c6,derivation,"Local program source read in bounded ranges 342-352; window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-027,docs/design/H3_participant_governance.md,X3r1 read: participant governance (accepted),Heniochos planning program,2026-11-02T20:55:45Z,sha256:363e6132f264045b431244ea7cabc2973b4a2730534911ffebd3eeacad11a28c,derivation,"Local program source read in bounded ranges 146-153; window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-028,docs/design/T1_otel_mapping.md,X3r1 read: OTel mapping (accepted),Heniochos planning program,2026-11-02T20:55:45Z,sha256:2f1997c97750760ec24474e954ade5cba347003f7bc9f8aa8f7c19da144693e3,derivation,"Local program source read in bounded ranges 392-405; window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-029,docs/design/S5_injection_ifc.md,X3r1 read: injection and IFC (accepted),Heniochos planning program,2026-11-02T20:55:45Z,sha256:9ad12288cac1f114ff41f692baa45ca71f41ffed72db8dd8545f8ce0fbed3c27,derivation,"Local program source read in bounded ranges 120-144; window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-030,docs/design/E4_bundles_integrity.md,X3r1 read: bundles and integrity (accepted),Heniochos planning program,2026-11-02T20:55:45Z,sha256:537579e73f37717aae91fa8d335bbe90a1885cc39590876f4710c1f05c44d68b,derivation,"Local program source read in bounded ranges 102-127; window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-031,docs/design/L2_python_interop.md,X3r1 read: Python interop (accepted),Heniochos planning program,2026-11-02T20:55:45Z,sha256:b48a5146641f8746b7b008c17b7ea77298f5290765b9b60f6c72268cdbbc4a5e,derivation,"Local program source read in bounded ranges 102-129; window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-032,docs/design/L6_identity_auth.md,X3r1 read: identity and auth (accepted),Heniochos planning program,2026-11-02T20:55:45Z,sha256:a49352398f9702142af3a5fd9250b873fabd8f7046701a0b3c0131f35b1f58a6,derivation,"Local program source read in bounded ranges 155-188; window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-033,docs/design/U5_distribution.md,X3r1 read: distribution (accepted),Heniochos planning program,2026-11-02T20:55:45Z,sha256:81d58435de6102221c38e8322fe5fec29d285f9d48c2b0bf92b98a60f45d6b18,derivation,"Local program source read in bounded ranges 119-124; window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-034,docs/design/L7_test_strategy_ci.md,X3r1 read: test strategy (accepted),Heniochos planning program,2026-11-02T20:55:45Z,sha256:97ab87e388321a324d336659bdb37415615d6be3f42d6035eaf2b10b6c0d572f,derivation,"Local program source read in bounded ranges 89-116; window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-035,docs/design/I1_promotion_pipeline.md,X3r1 read: promotion pipeline (accepted),Heniochos planning program,2026-11-02T20:55:45Z,sha256:d367bd0e137dd7ee2f34f637661a2416f8c7860a53341fab41a529634460c1c8,derivation,"Local program source read in bounded ranges 825-835; window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-036,docs/design/R4_recovery_fork_replay.md,"X3r1 read: recovery, fork and replay (accepted)",Heniochos planning program,2026-11-02T20:55:45Z,sha256:fb69822081a91472323691f8215951614ed59b57eda1d2f9401249ca0bee2e64,derivation,"Local program source read in bounded ranges 248-260, 479-487; window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-037,docs/design/U4_server_api.md,X3r1 read: server API (accepted),Heniochos planning program,2026-11-02T20:55:45Z,sha256:b49e01dbcfb6701bf412f03ec412d4d1c58eaf9a66499472f223095a4c6b3263,derivation,"Local program source read in bounded ranges 289-301; window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-038,docs/design/T3_accounting_budgets.md,X3r1 read: accounting and budgets (accepted),Heniochos planning program,2026-11-02T20:55:45Z,sha256:bbddc23c610639441f145312799a9302636491b68e1fe2d8f1f9085153e13128,derivation,"Local program source read in bounded ranges 113-118; window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-039,docs/design/E3_benchmark_interop.md,X3r1 read: benchmark interop (accepted),Heniochos planning program,2026-11-02T20:55:45Z,sha256:a368250f40d39a98c09d071be21daa883a56bdb99638c6bc61bd2fa769b7fee3,derivation,"Local program source read in bounded ranges 284-293; window 2026-11-02T20:55:45Z–2026-11-02T21:00:42Z; design derivation only, no runtime claim"
SRC-X3r1-040,docs/research/L1_ts_runtime_toolchain.md,X3r1 read: runtime and toolchain (accepted),Heniochos planning program,2026-11-02T21:58:03Z,sha256:dd74f125beba7d84357379a0e014db41880ce08a7a6c30b629ae30c165b8bb68,derivation,"Local program source read in bounded ranges 349 (full line); grep lines 344, 395, 396, 516; window 2026-11-02T21:58:03Z–2026-11-02T21:58:55Z; design derivation only, no runtime claim"
SRC-X3r1-041,docs/planning/work/X3r1/peer-report.md,"X3r1 read: internal peer critique of the X3r1 candidate (critique only, not acceptance)",Heniochos planning program,2026-11-02T21:56:50Z,sha256:8e3fc609d950f6c72d38515d9da3e4adca7ab0a8ea58db50dd25437de3cc1b7d,derivation,"Local program source read in bounded ranges 1-332 (full); window 2026-11-02T21:56:50Z–2026-11-02T21:58:03Z; design derivation only, no runtime claim"
SRC-X3r1-042,docs/planning/tools/coordinator/csv.mjs,X3r1 read: coordinator CSV helpers (used read-only by X3r1 scripts),Heniochos planning program,2026-11-02T20:48:41Z,sha256:a778f5d53a6b339c138bd6858d948d072644e0366f43c94c9800638a50facc13,local-measurement,"Local program source read in bounded ranges 1-35 (full); window 2026-11-02T20:48:41Z–2026-11-02T20:55:45Z; design derivation only, no runtime claim"
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-X3r1-001,X3r1,major,"Parent Q22-1 option B contradicts Q-42 (full Windows enforcement is a C1 deliverable, REQ-SEC-111) and two more parent options contradict Q-21 G1-2 as worded (Q22-3 B, Q22-4 C); X3r1 section 4 is the complete corrected G2 readout, swept against 22 fixed rulings, and supersedes parent section 15, with Q22-3 C and Q22-9 C offered with their Q-19 whole-vision narrowing disclosed and new options Q22-3 D and Q22-4 D",open,"F1, F2; derivation over DECISIONS read in full plus a mechanical sweep of 33 options x 22 rulings; withdrawn options labelled requires reopening and not asked; parent letters keep their meaning; no answer pre-filled","Coordinator — present X3r1 section 4 only after X3r1 and the qualified parent are both independently accepted; X4, X5 and O1 — wait on the Q-22 answer",docs/design/X3r1_readout_repair.md#f1; docs/design/X3r1_readout_repair.md#f2; docs/design/X3r1_readout_repair.md#x3r1-g2-readout; docs/design/X3r1_artifacts/g2-option-ruling-sweep.csv
FND-X3r1-002,X3r1,minor,"Every option presented at an operator gate must be swept against every applicable fixed ruling read in full, with the ruling line recorded, and an option contradicting a ruling as worded is withdrawn as requires reopening and not asked",open,F2; derivation from the X3 readout failure; process rule for later gate readouts,O4 — readiness lint that every gate readout carries its option-by-ruling sweep; O5 — apply the same sweep to the Q-23 readout,docs/design/X3r1_readout_repair.md#x3r1-sweep; docs/design/X3r1_readout_repair.md#f2
FND-X3r1-003,X3r1,major,"Interpretation: in every X3 row the phrase on the X3-selected bindings (448 of 495 finding rows) and on the selected bindings (FND-X3-005) means the bindings X3 recommends as qualified by X3r1; where a binding depends on a Q-22 decision it means the option the operator selects at G2; recommended option A is not a selection and no binding is selected before the operator answers; any tier placement or feature a Q-22 option varies is recommended (option A) pending operator; parent anchors q22-1 to q22-10 and g2-readout (including FND-X3-002, FND-T1-018, FND-R6-001, FND-R6-002, FND-L4-004, FND-L4-001 and FND-X1-002) resolve to X3r1 section 4, where parent option letters keep their meaning (Q22-1 B, Q22-3 B and Q22-4 C withdrawn; Q22-3 D and Q22-4 D new); presented only after independent X3 acceptance (294 rows) means after X3r1 and qualified-X3 acceptance",open,F3; local count of the phrase plus derivation; one interpretation chosen over 448 identical qualification rows to avoid duplicated merge volume and prefix risk,O1 — apply the interpretation during synthesis and record after the Q-22 answer which option each Q-22-dependent binding follows; X4 — execute rows against the operator-selected options and never against an unanswered recommendation,docs/design/X3r1_readout_repair.md#x3r1-interpretation; docs/design/X3r1_readout_repair.md#f3
FND-X3r1-004,X3r1,major,"Nine X3 rows (FND-S4-023, FND-X1-001, FND-W1-010, OBS-S4-002, FND-U6r2-002, FND-U1-011, FND-R6-019, FND-E3-012, FND-L7-008) and three prose statements (CR-07; rewind/omit at X3:53 and X3:529; the engine-adapters package at X3:29 and CR-12) presented a pending Q-22 choice as made; coordinator-only qualification rows add the pending clause and preserve every parent field as an exact prefix",open,"F3, F9; broadened scan of 581 X3 contributions over every feature each Q22 item varies, with manual review of 11 flags; preservation report 0 failures",Coordinator — append X3r1_artifacts/parent-qualification-findings.csv and parent-qualification-observations.csv only after the parent rows merge verbatim; O1 — synthesize with the pending clauses,docs/design/X3r1_readout_repair.md#x3r1-pending; docs/design/X3r1_readout_repair.md#x3r1-qualification; docs/design/X3r1_artifacts/preservation-report.json
FND-X3r1-005,X3r1,major,"Six routed conflict rows were absent from the X3 contradiction register and are indexed as CR-42 to CR-47; the X3 clause on FND-W1-018 narrowed the accepted supply-chain section 9 and is aligned with it; FND-U1-007 cites XR-18 where XR-19 governs; CR-18 points to open question 6; the register runs CR-01 to CR-47; the hardened-mode measurement is re-routed to X4",open,F4; mechanical scans of parent proposed rows plus derivation over the accepted supply-chain and ontology rulings,O1 — carry CR-01 to CR-47 with affected contracts; X4 — place or decline the optional C2+ hardened compartment mode after its compatibility measurement; O2 — independent review for conflicts in unread note bodies,docs/design/X3r1_readout_repair.md#x3r1-contradictions; docs/design/X3r1_readout_repair.md#f4
FND-X3r1-006,X3r1,major,"Only ADR-01 to ADR-05 and ADR-33 of the 35 X3 ADR candidates carried refresh conditions; X3r1 section 7 gives every ADR alternatives with sources, evidence class and refresh condition, or an exact carried pointer to its owning accepted note",open,F5; scan of the ADR register plus reads of 22 owner alternative anchors,O1 — record each ADR candidate with its section 7 row including the runtime ADR's refresh conditions (a) to (g),docs/design/X3r1_readout_repair.md#x3r1-adr; docs/design/X3r1_readout_repair.md#f5
FND-X3r1-007,X3r1,minor,"X3 stamps, one citation, one requirement trace and one status need qualification: F11 Retrieved postdates the freeze; F4 and F12 windows end at a stamp found in no log; X2:145-704 spans unread lines; REQ-ARCH-930 traces to F1 and ADR-09 rather than F2; F8 is PARTIALLY VERIFIED",open,F6; local measurement over the X3 logs and a read-only re-run of the F11 command,O1 — use the corrected stamps citation trace and status when synthesizing,docs/design/X3r1_readout_repair.md#x3r1-hygiene; docs/design/X3r1_readout_repair.md#f6
FND-X3r1-008,X3r1,major,"X3 half-rulings and label-only contributions are completed: FND-S2-015 carries the stale-exec ruling with the same-sandbox resume step unruled; FND-I1-015 requires the operator-scope record for in-process promoted code; OBS-W3-002 states its oracle contract; OBS-L6-002 re-routes the copy construction; the compressed question-map row becomes 35 per-question rows (4 answered, 25 partial, 4 routed, 2 not answered)",open,F7; derivation over the X3 text and the addressed open questions read in full,X4 — stalled pre-fence holder fixture; operator-scope-record refusal fixture; exact fleet balance and window oracle; copy construction and copy-versus-freeze fixtures; O1 — synthesize the per-question statuses and reconcile the same-sandbox resume step with ADR-08,docs/design/X3r1_readout_repair.md#x3r1-rows; docs/design/X3r1_readout_repair.md#x3r1-qmap; docs/design/X3r1_readout_repair.md#f7
FND-X3r1-009,X3r1,minor,"The six optional review items are carried: canary forward-move authority restated in full (also on FND-S7-011 and FND-I2-007); a standalone story for closure admission; the C0 fallback for a composite crash-atomicity failure; the run-row writer versus semantic-owner wording; the receiving-run header-group storage duty bound; the C1 deadline-service package boundary left to X4",open,F8; derivation,X4 — fixture the receiving-run header-group commit and its typed refusal and confirm the C1 deadline-service package boundary; O1 — record the qualified texts,docs/design/X3r1_readout_repair.md#x3r1-optional; docs/design/X3r1_readout_repair.md#f8
```

### observation-obligations.csv

None. X3r1 needs no new observation obligation, and the existing open obligations are qualified only through the coordinator-only rows of §11.

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
X3r1,paid_model_calls,0,calls,actual,No provider or model calls; STOP-PAID retained,2026-11-02T22:05:48Z
X3r1,paid_experiment_usd,0,USD,actual,Readout repair only; no paid execution; program reserve subtotal unchanged by X3r1,2026-11-02T22:05:48Z
X3r1,inference_usd,,USD,not-measured,Devin subagent_general X3r1 worker on Claude Opus 5.5 XHigh; one distinct context counted once; billing unavailable; not zero; coordinator-launched peer accounted separately,2026-11-02T22:05:48Z
X3r1,elapsed_minutes,78.97,minutes,actual,Worker first heartbeat 2026-11-02T20:46:50Z to phase-1 note assembly,2026-11-02T22:05:48Z
```
