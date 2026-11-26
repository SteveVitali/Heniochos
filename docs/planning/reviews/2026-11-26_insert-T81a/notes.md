# T81a insert — drafter's notes

Drafted 2026-11-25T23:46:28Z by the T81a insert drafter (Claude Code, `claude-opus-5-5`, xhigh), Phase 3 of a scoped decompose-spec mode=extend. Phase 4 is the fresh-context reviewers'. Every read was at 630f301 (T80's close) through `git -C /Users/stevenvitali/Heniochos-heniochos-spec1 -c gc.auto=0 show 630f301:<path>` or `ls-tree`/`grep 630f301`, apart from the gitignored work files in the main checkout. No other git command touched the worktree.

## 0. Inputs checked

| Input | SHA256 | Result |
|---|---|---|
| START, `_coordinator/2026-11-25-T81a-drafter-start.txt` | `8a9c6a10…ec17c` | match |
| `inserts/T81a/T81-plan-check.md` | `bf3e224a…27e6` | match |
| `_coordinator/2026-11-25-T81-ruling-1.txt` | `ea5cc141…da13` | match |
| `inserts/T81/agentskills-specification-69ef37e9424c.mdx` (the pinned file) | `b9079c0c…b220` | match |
| `docs/2_canonical_spec.md` at 630f301 | `116c9cc4…fb36` | the manifest's Identity pin |

## 1. The requirement-index form: form A

**Proposal.** Form A, as T64a, T76a and T78a used: the three ids stay indexed to T81, T81a stamps them, T81's PR stamps none of them, and the validator's warnings go into `accepted-warnings.txt`.

**Evidence.**
- The index is generated from the frozen `req-index.csv` by a gitignored generator (`00_MANIFEST.md:481`). Re-owning a row (a form B) would need a hand-added row source, as Amendment 2's three new ids came from `extensions.json` for T77a (`00_MANIFEST.md:483`). Those were new ids, not moved ones; no split has re-owned a row.
- The validator only warns here. For each id in a Round-1 ticket's `## Requirement IDs` section that the index assigns elsewhere, it emits `warn reqindex` (`check-build-memory.sh:1209–1219`; the warn call at :1217). It is never a violation.
- T81's own file raises no warning: its section lists all twelve ids, and the index assigns all twelve to T81. Its dated note sits under `## Notes`, outside the section the validator scans.
- T81a's section holds the three ids and no other id, so nothing else warns. I checked it with the validator's own awk and grep over the drafted file.

**The warning lines** (append after the file's current 21, making 24). The format is the file's:

```
~ reqindex: ticket 082a_T81a__instructions-kit-matrix-and-docs-page.md stamps REQ-KRN-700 but the manifest index assigns it to 'T81'
~ reqindex: ticket 082a_T81a__instructions-kit-matrix-and-docs-page.md stamps REQ-KRN-706 but the manifest index assigns it to 'T81'
~ reqindex: ticket 082a_T81a__instructions-kit-matrix-and-docs-page.md stamps REQ-KRN-736 but the manifest index assigns it to 'T81'
```

**The filename.** `082a_T81a__instructions-kit-matrix-and-docs-page.md` matches the validator's grammar, `^[0-9]{2,3}[a-z]?_<ID_RE>__[a-z0-9-]+\.md$` (`check-build-memory.sh:379–380`), and its id reads `T81a`. The sequence key `82` makes `Depends on: T81` a backward edge (:500–520). The slug is `instructions-kit-matrix-and-docs-page`.

## 2. The example and the docs page

**The rule written** (deliverable 5, "The example"): the adopter is `test/adopter.ts`, shown on the docs page, and the `examples/index.csv` row stays planned. The precedent holds at the fixed commit:
- **The part's class.** `package-graph.csv` row 30 reads `instructions,instructions,Harness,core,standalone-next-tier,C0,contracts`. Spec §2.3 (spec line 520) names `context`, `tools`, `instructions` and `verify` as the next adoption tier, "standalone, not standalone-required". Its kit rule still requires every part's docs page and kit at its tier.
- **testkit's lists.** `STANDALONE_REQUIRED` (`packages/testkit/src/conformance.ts:108–119`) has the thirteen, without `instructions`. `NEXT_ADOPTION_TIER` (:121) has it.
- **arch-901.** `standaloneSetCheck` iterates only `STANDALONE_REQUIRED`'s C0 parts (`tooling/kits/standalone.mjs:455`). It lists the next tier only in its details (:481). So a missing `instructions` example raises no `adopter-missing` finding.
- **krn-221.** `planFor` returns `{ reason: "plan-without-example" }` for a part with no indexed example (:307–311). That goes into the part's details entry (:415), not into the findings.
- **R9.** A row with an empty `example` is not-run, `example-not-landed`, with no finding (`tooling/graph/examples.mjs:126–129`). `dx-150.example-index` passes only when every required part's example ran, so it stays not-run.
- **The precedent rows.** `examples/index.csv` lines 14–16 still read `context,,context;model,C0,planned (U1 §7.3)`, `tools,,…,planned` and `instructions,,instructions;sandbox-local,C0,planned` after T69 landed the tools kit and T76 the context kit.
- **T69.** `docs/build/pr/T69.md:32–34` has `test/adopter.ts`, `kit.ts`, `kit.test.ts` and `docs.test.ts`, with the README as "the docs page, with the adopter as it is". `packages/tools/test/docs.test.ts` holds the README's `ts` block equal to `test/adopter.ts`. The chain note for T69 agrees.
- **T76.** `docs/build/pr/T76.md:49–52`. `packages/context/test/docs.test.ts` holds the adoption section's snippet equal to `test/adopter.ts`, and runs it against the kit's fixtures.
- **The contrast, T74.** `authority` is standalone-required, so T74 indexed `examples/authority/standalone.ts`, with a packed-tarball test (`pr/T74.md:12`, :42). The T28 chain note ("a standalone-required part needs a kit and an adopter from its first ticket") applies only to that set.

**Where a part's docs page lives: its package README.** `packages/contracts/test/docs.test.ts` reads `${PACKAGE_DIR}README.md` as "the kit rule's docs page" (its header comment). Tools', context's and authority's docs tests each read `../README.md`. So the page is `packages/instructions/README.md`, which at 630f301 has 13 lines and covers T53 only.

**A gotcha written into Notes.** The glossary lint (`arch-109.glossary-lint`; `pnpm lint:glossary`) scans every product package's `.md` outside `test/` and `fixtures/` (`tooling/glossary/lint.mjs:293–300`), with code spans blanked (:202–219). Its bare-agent rule matches `\bagents?\b` case-insensitively, and allows only "agent definition", "reference/coding agent" and `AGENTS.md` (:112–118). The standard's name in plain prose would be a hit. A code span avoids it. Changing the allow list is not T81a's, and DOC.3 grows the lint later.

## 3. Later contracts and DEFERRALS

I grepped every file under `docs/tickets/` at 630f301 for `T81` and for `KRN-700`, `KRN-706`, `KRN-736`, "instructions kit", "conformance matrix" and "Agent Skills".

**Two need a note** (drafts in `ledger-lines.md` §5):
- **T106** (`110_T106__lv-11-local-runner-pipeline.md`). Its header reads `Depends on: T81, T102, T103, T104, T105` (line 5), and its Load names "T81 (the last kit-owning ticket before this one)" (line 22). The `instructions` kit is now T81a's, and CI-11a at GATE-LIVE-0 runs every C0 kit (its deliverable 2 and AC2).
- **T119** (`127_T119__lv-13-docs-and-examples-on.md`, a skeleton). Its header reads `Depends on: T73, T81, GATE-G1, T114, T118` (line 5). REQ-KRN-706 and REQ-KRN-736 are LV-13 CI rows (spec lines 2711, 2723, 6045 and 6075), and they move to T81a. No 1b skeleton carries a dated note yet; GATE-G1 and GATE-G2 do. The note has no `Run:` line, so the skeleton check (`check-build-memory.sh:509–513`) is unaffected.

**No note needed:**
- **T82** line 48 names T81 for "Agent Skills and skill scripts", which T81 keeps.
- **T117** depends on T81 for the LV-07 rows, which T81 keeps.
- **T83 to T94, T101, T103, T121, every HUMAN and GATE marker, and the tail** name neither T81 nor the three ids.
- **Executed contracts** (frozen, earlier in the chain) also name T81 as the kit's owner: T53 lines 43 and 47, and T80 lines 40, 44 and 88. Both tickets met their obligation (the kit cases), and T81's note and the Plan extensions line record the new owner. I propose no note on them; the coordinator may decide otherwise. T27 line 47 names T81 for injecting `documents-yaml` into `instructions`, which is T81's YAML seam, kept.

**DEFERRALS** (at 630f301). `T81` appears once, in D-T80-5 ("T81 and T82 consume the seams first"). That is T80's admission seams, which T81 keeps (deliverable 2). No row names T81 as the source of the kit, the matrix, the page or the three ids. D-T53-2, D-T53-3 and D-T80-2 to D-T80-4 cite case ids in `test/cases.ts` and `test/trust-cases.ts` as fixture evidence. Deliverable 2 keeps both files at their paths, with every case id and check name unchanged, so those citations still resolve and no note is needed. D-T53-1 and D-T80-1 cite LV-07 legs only.

## 4. The budget

**Proposal: 600 changed lines,** excluding generated files and fixtures, with ADRs and records not counted, read at up to 1.75 times (about 1,050).
- **The plan check's figures:** 5a about 240 and 5b about 370, about 610 raw.
- **Up to about 130 more** that the plan check, which sized the whole of T81, may have left out: S4's knob and limit cases (about 40), the two independent adoptions (about 30), the residual matrix and the claim-layer check (about 40), and deliverable 2's schema read and source scan (about 20).
- **So about 610 to 740 raw,** or about 855 to 1,035 with the 40% margin. That is under 1,050, as T76a's 850 was set against its estimate.
- **The proceed rule written** follows ruling 1 for T81: raw against the read budget. If T81a's own plan check sizes it raw over about 1,050, the worker returns the breakdown, and the cut is at the seam between 5a and 5b.
- **Overruns are common** at this point in the chain (T78a about 1,130 against 550; T79 about 2,469 against 990; T80 about 2,350 against 940). The build records an overrun and closes normally (chain notes, "Size budget").

## 5. The pinned text, by line range (for the matrix's normative-prose column)

These are line ranges only, read from the coordinator's byte-exact copy; no text is copied. Each is a surface of K5 §4.2 (K5:203–217):
- directory and `SKILL.md`: L6–L21;
- the YAML envelope: L21–L32;
- `name`: L27 and L58–L65 (the ASCII reading the stricter choice cites is L62);
- `description`: L28 and L91–L96;
- `license`: L29 and L110–L114;
- `compatibility`: L30 and L123–L128;
- `metadata`: L31 and L147–L152;
- `allowed-tools`: L32 and L163–L167;
- unknown top-level keys: L25–L32 (six fields named, and nothing said of others);
- the body: L176–L185;
- progressive disclosure: L216–L224;
- triggers: L95–L96;
- `scripts/`: L191–L198;
- `references/`, `assets/` and other files: L187–L189, L200–L214 and L226–L237;
- version, digest and signature: no line at the pin;
- validation: L239–L247, which names `skills-ref`. The matrix's validator column takes `skills-ref`'s behaviour from K5 F1 (K5:23–32) and K5 §4.2 (K5:199–217), as design (revision 2).

The pin row's locator (standards-pins.csv line 7) names L25–L32, L58–L65 and L216–L224, which agree.

## 6. Points for the coordinator to decide (revision 1; all decided by T81a ruling 0 and ruling 1, see Revision 2)

1. **The validator column.** The contract follows START: the column records that `skills-ref` was not read, and claims nothing.
   - K5 §4.2's middle column, "Reference implementation actually read" (K5:201–217), records the K5 author's static reading of the pinned parser and validator. K5's source row says that all three files were read in full (K5:610, SRC-K5-001). Standards-pins line 7 records `skills-ref` as "not examined".
   - The coordinator could let the column cite K5's reading as a design-layer "reference static prediction" (K5:219's term), labelled and never re-read, which REQ-KRN-736's evidence-layer rule allows. That would change deliverable 4's second column and AC4's third bullet.
   - Otherwise REQ-KRN-706's "separating … reference parser/validator behavior" is met in form only, and the ADR should mark it for REC.2.
2. **D-T8-2 and REQ-DX-150.** With `tools`, `context` and now `instructions` all left planned, `dx-150.example-index` cannot pass at T121 unless some ticket indexes their examples. D-T8-2's trigger reads "each C0 part ticket (its example)". Resolving this is not T81a's to do. The coordinator may note D-T8-2 or route it.
3. **Commit timing.** The phase-log line's `base`, `chainTip` and `next` depend on whether the insert is committed before T81 lands or on T81's landed tip. Both fills are in `ledger-lines.md` §3.
4. **The 120 s stop in AC7.** It comes from the T76a chain note ("a later kit that passes 120 s goes back to the operator"), on top of START's 180 s cap. Keep it or drop it.
5. **The T119 note.** T119 would be the first 1b skeleton with a dated note.
6. **The matrix's home.** It goes in `src` as an additive export, as T74's `CLAIM_TIERS` did, or in `test/` with no `src` change. The contract leaves the choice to T81a's ADR. The coordinator may fix one.
7. **LV-13 on packed tarballs.** Tools' `test/adopter.ts` imports a test support module (`./coding-support.js`), which no tarball ships (`files` is `dist`, `api`, `LICENSE` and `NOTICE`). T81a's adopter will likely do the same. Running the page's snippet against packed tarballs is T119's work; the T119 note names the snippet file only.

## Revision 2 (after review round 1; T81a rulings 0 and 1)

Revised 2026-11-26T00:24:40Z. The inputs matched: ruling 0 `3fceee16…51f2`, ruling 1 `ba35e852…d1d7`, `review-1.md` `1363c52a…4c2a`, and T81 ruling 2 `af46c027…4353`. Every new citation was read at 630f301: K5 F1 (K5:23–32), ADR-255 (:21, :43), ADR-264 (:91), `compile.ts:85–90`, `surface.test.ts:46–53`, `seams.ts:49`, `trust-cases.ts:422–429`, testkit `kit.ts:408–413`, the three kits with limit cases, context `docs.test.ts:45–55`, X1 `public-surface-joins.csv` rows 30 and 87, and spec lines 927, 2691 and 4749.

| Finding | What changed |
|---|---|
| 1. The validator column (ruling 0 point 1; ruling 1 point 1) | D4's column now uses the reviewer's text: each cell cites its K5 §4.2 row (K5:203–217) and K5 F1 (K5:23–32), and names a `skills-ref` range only where the K5 cell does (`parser.py` 12–27, 42–64). It is layer `engineered`, "design-layer, as read at the pin in K5 F1; not re-read at build", and claims no validator conformance. AC4's bullet and AC9's matrix point changed to match. The Load's pin line notes that K5 F1 later read `validator.py` and `parser.py`. The design anchors add F1, and §4.2's column at K5:199–217 (ruling 0's K5:199–213, read as :217). The Goal, the Plan extensions line and the PHASE LOG line say the same. No line says the validator was not read. |
| 2. Where the matrix ships (ruling 0 point 6) | D4 gains "Where it ships", with two forms: the README's table, held to a `test/` data module; or a file `files` lists, such as an exported `src` module in `dist`. It is never `test/` alone. AC4 adds "ships in the packed tarball". AC6 adds a `package.json` bullet: the version, or a `files` entry for the matrix. The hints add the `./[a-z]+.js` naming rule and `files` keeping `LICENSE` and `NOTICE`. |
| 3. No 120 s stop (ruling 0 point 4; ruling 1 point 3) | The 120 s stop case is gone. AC7 uses the reviewer's text: a child past 180 s is a timeout, rerun once and load-attributed; one over 120 s is reported with its load, and ADR-255's revisit trigger (:43) is recorded as fired; nothing stops. AC7 and AC9 record the departure from ADR-255's Decision (:21) by ruling 0 point 4, with the operator's addendum 10, item 17 words as ruling 1 quotes them. |
| 4. The commit point (ruling 0 point 3; ruling 1 point 4) | One fill only: base `<T81 close>`, chainTip `stevenvitali/heniochos-spec1-t81 (unchanged)`, next T81a, and the date as `date -u +%F`. It is 1,605 bytes drafted and 1,622 filled in the dry run. ledger-lines §3a drafts the CURRENT STATE edit: `nextTicket: T81a` and `updatedAt`. |
| 5. The source scan (ruling 1 point 5) | D2 uses the reviewer's text: the scan reads the built files beside the resolved entry, so `trust/no-install-path` keeps its conjunct (:422–429) in both places. It takes T81's pattern, and never weakens it. The Load adds T81 ruling 2, `seams.ts:49`, and the scan as T81 leaves it. A new stop case says narrowing is T81's. AC3 and a hint say the same. |
| 6. The adopter's ports | D3: the instruction adoption goes through T53's `CompileDeps` (`compile.ts:85–90`), and the ADR maps each K5:128 and K5:195 port to its built type, or records it as not built. The flows follow §9.2 and X1 rows 30 and 87. `adopt` runs both, and the docs test runs each alone (context's `docs.test.ts:45–55`). AC2 and AC9 changed to match. |
| 7. Normative-prose cells | An unspecified surface cites L25–L32 as "not specified at the pin". "No sentence, list item or table row is reproduced; field, file and directory names are identifiers." AC4 changed to match. |
| 8. S4 | Anchored to `kit.config` and testkit `kit.ts:408–413`, with limit cases for numeric limit keys, as budget's, ledger's and documents-yaml's kits have. "As T69's and T74's kits do" is dropped. |
| 9. The snippet on LV-13 (ruling 1 point 7) | D3 adds: the adopter imports only `@heniochos/*` and `node:`, or the ADR lists each relative import, for T119. REQ-DX-605 is in the Load. AC2, AC9 and the T119 note changed to match. |
| 10. T106's note | It now reads "names T81a for the `instructions` kit, which T81a lands over T81's case modules". The Plan extensions line says "a kit-owning ticket". |
| 11. Owners not redirected | T81's note now redirects the kit rule under **library of parts** in its § Cross-cutting invariants. AC9 records that this ticket lands the kit ADR-264's Consequences (:91) name as T81's, and the Load cites ADR-264:91. |
| 12. Records check | Re-run below. |
| Ruling 0 point 2 | D5's example text says that dx-150 and D-T8-2 are the coordinator's to route before T121. |
| Ruling 0 point 5 | The T119 note is kept, since the dry run accepts it (below). |
| Also | Every bare "ruling 1" now reads "T81 ruling 1", now that T81a has rulings too. The native-stricter cells carry their layer (`fixture-verified` where kit cases hold them), so every matrix cell meets the docs test's layer-word check. The size budget stays 600: the adopter's two flows add about 20 lines, inside the estimate's 130-line allowance. |

**Validator dry run.** A fresh scratch copy came from `git -C /Users/stevenvitali/Heniochos archive 630f301` with `GIT_NO_LAZY_FETCH=1`, with TMPDIR and `--json` inside the scratch directory; nothing was fetched and the worktree was not touched. It had the final drafts applied: the contract, the chain row, the Plan extensions line, the PHASE LOG line (1,622 bytes filled), and the T81, T106 and T119 notes. CURRENT STATE was left at T81, since T81 has not landed in the copy. The unchanged copy gave 0 violations and 21 warnings, equal to `accepted-warnings.txt`. The revised copy gave 0 violations and 24 warnings. No warning was removed, and the 3 new warnings are exactly ledger-lines §6's three reqindex lines, byte-equal. The skeleton note on T119 raised nothing, so it is kept (ruling 0 point 5). The scratch directory was deleted afterwards.

## Revision 3 (review round 2, REVIEW CLEAN with seven advisories; T81a ruling 2)

Revised 2026-11-26T00:48:59Z. The inputs matched: ruling 2 `ab77fba3…39a0` and `review-2.md` `04dc6f55…7397`. Each finding is applied word for word, using the reviewer's text at the line it names, and nothing else is changed (ruling 2, points 1 and 2). The line numbers are the contract's after revision 3.

| Finding | Line changed |
|---|---|
| 1. The S3 namespace trap | Notes, Hints, line 370: a new bullet, "The adopter commits its drafts to its own stand-in ledger, … T53's kinds are `instruction.*` and T80's `trust.*`." |
| 2. Native stricter cells | Deliverable 4, line 157: "citing T81's ADR" now reads "citing T81's ADR or, where the ADR is silent, T81's refusal code and the kit case ids that hold it, marked for REC.2". |
| 3. Stale kit-time hint | Notes, Hints, line 373: the kit times are now T80's gate measurements (runs/T80.md:171): "context 83.2 s / 41.6 s, effects 19.9 s / 56.1 s, authority 21.3 s / 8.7 s (v24 / v26, load 26–34)". |
| 4. The pinned copy in Load | Load, The pin, line 54: the pinned file is cited as `docs/planning/work/BUILD/inserts/T81/agentskills-specification-69ef37e9424c.mdx`, SHA256 `b9079c0c10b7930e8c6a20ff2bc10cda2a3343c55185120e3f1116a1a529b220`, in place of "the byte-exact copy the coordinator's START names". |
| 5. REQ-KRN-700's C0 slice | AC9, line 314: a new bullet, "REQ-KRN-700's C0 slice: the instruction and skill parts; the memory and migration parts come at C1 and later (§9.2 Tiers; K5:564)". The bullet before it now ends with ";". |
| 6. S4 wording | Deliverable 1, S4, line 123: "a knob case for each key" now reads "a knob case for each other key". |
| 7. Size | Notes, Size, line 376: the list adds "the README's verbatim copy of `test/adopter.ts` (about 60–120)". The line's lead-in, "up to about 130 more", is unchanged by ruling 2 point 2, so with this item the allowance reads about 190 to 250. The raw-over-1,050 stop still covers it, as the reviewer notes. |

ledger-lines.md is unchanged in revision 3. The CURRENT STATE edit (§3a) stays as drafted (ruling 2 point 3).

**Validator dry run (revision 3).** A fresh scratch copy came from `git -C /Users/stevenvitali/Heniochos archive 630f301` with `GIT_NO_LAZY_FETCH=1`, with TMPDIR and `--json` inside the scratch directory. It had the final drafts applied, without the CURRENT STATE edit: the contract, the chain row, the Plan extensions line, the PHASE LOG line (1,622 bytes filled), and the T81, T106 and T119 notes. The unchanged copy gave 0 violations and 21 warnings, equal to `accepted-warnings.txt`. The revised copy gave 0 violations and 24 warnings. No warning was removed, and the 3 new warnings are exactly ledger-lines §6's three reqindex lines, byte-equal. The scratch directory was deleted afterwards.
