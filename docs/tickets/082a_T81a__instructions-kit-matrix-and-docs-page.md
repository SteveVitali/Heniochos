# T81a — The instructions kit, the Agent Skills conformance matrix and the docs page

- **Sequence:** 82a of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T81
- **Run:** `implement-spec spec=docs/tickets/082a_T81a__instructions-kit-matrix-and-docs-page.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 600 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket takes T81's deliverable 5. The coordinator split T81 at that seam on 2026-11-25, after T81's plan check sized the whole ticket at about 2,400 changed lines raw (about 3,360 with the build's 40% margin) against its 1,190-line budget read at 1.75 times (about 2,085). This ticket:
- assembles the `instructions` conformance kit (S0–S4) on T19's runner, run through CI-11a's child, over T53's, T80's and T81's case modules, with its kit test;
- adopts the instruction part and the skill part, each alone, through their minimal ports on testkit's bare loop, as the kit's S2 adopter;
- moves T53's `test/cases.ts` and T80's `test/trust-cases.ts` off their `../src` imports and the run-time reads the kit's child cannot reach;
- publishes, in the packed tarball, the revisioned Agent Skills conformance matrix, whose validator column takes K5 F1's reading at the pin as design, and the part's docs page, with every claim qualified by its evidence layer and a residual matrix, and the docs page's test;
- writes its ADR.

Each item moved here is cited from T81's contract, as `T81 deliverable 5 (moved)` or `T81 ACn (moved)`, and never restated. This ticket changes no landed `src` behaviour, event body, schema or kind table, and no `contracts` surface (deliverable 6).

This ticket was inserted at run time after T81. The lines cited below are at 630f301, T80's close. T81's own files are named by T81's ADR. Re-confirm every file, symbol and line at build time, against the tree T81 leaves.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T81's plan check, `docs/planning/work/BUILD/inserts/T81a/T81-plan-check.md`, SHA256 `bf3e224a1b9c298005b55a618e98119edccdb4e4920e7cb10c2fdea78a0627e6`: its rows 5a and 5b, its proposed cut and its point on the example;
  - the coordinator's ruling 1 for T81, `docs/planning/work/_coordinator/2026-11-25-T81-ruling-1.txt`, SHA256 `ea5cc14112795f169d8f070056bffe60b02d0d72c96c8cf0abb05989fda1da13`: its "MOVES TO T81a" list, "THE SEAM", and points 2, 4 and 5 of "YOUR OTHER POINTS";
  - ruling 2 for T81, `docs/planning/work/_coordinator/2026-11-25-T81-ruling-2.txt`, SHA256 `af46c02714ca78b6a2fb2cb633ea5b139372d274c672245ee382cd8226ea4353`: if T81's injected exec-handle call trips `trust/no-install-path`'s source scan, T81 narrows the scan's `spawn(` and `exec(` match to bare calls in its own commit (deliverable 2);
  - ruling 0 for T81a, `docs/planning/work/_coordinator/2026-11-25-T81a-ruling-0.txt`, SHA256 `3fceee1694571dc83736c88a38586bd94fc67a55c0225e5f0a15c4de61a051f2`: the validator column, the example, the kit's time and where the matrix ships;
  - ruling 1 for T81a, `docs/planning/work/_coordinator/2026-11-25-T81a-ruling-1.txt`, SHA256 `ba35e852c3b50c8481d213df5ab8325d183c7ab5a12bf134a5c41ea385a7d1d7`: its points 1 to 7, and the operator's words it quotes for the kit's time (AC7).
- **T81's contract** ([`082_T81__agent-skills-instructions-kit.md`](082_T81__agent-skills-instructions-kit.md)), with its dated note:
  - deliverable 5, AC6, AC7, and AC8's CI rows;
  - for the boundary only: deliverables 1 to 4, AC1 to AC5 and AC8's LV-07 rows.
- **What T81 lands** (re-confirm each by name):
  - its ADR, which names its kit-ready case modules and their exports (T81 ruling 1, seam item 1), records the stricter ASCII name reading as a native stricter choice for this ticket's matrix, citing the pin's lines (point 4), and records the `skill.*` owner gap for REC.2 (point 2);
  - its constructor, with its required configuration keys and seams, its refusal codes and exports, its fixture YAML parser and its stand-ins;
  - AC1's record of a refused skill (point 3), and any `DEFERRALS.md` row T81 opens;
  - `test/trust-cases.ts`'s source scan as T81 leaves it, with any narrowing T81 ruling 2 led it to make, in its own commit, and its ADR's record of that;
  - `packages/instructions/README.md` and `package.json` as T81 leaves them;
  - `docs/build/pr/T81.md` and `docs/build/runs/T81.md`, which list the items moved here.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, its section's part table and its Appendix A index row:
  - [§9.2](../2_canonical_spec.md#s9-2): [REQ-KRN-700](../2_canonical_spec.md#req-req-krn-700), [REQ-KRN-706](../2_canonical_spec.md#req-req-krn-706) and [REQ-KRN-736](../2_canonical_spec.md#req-req-krn-736), this ticket's rows;
  - for the boundary only:
    - §9.2's other rows and §13.7's REQ-SCOPE-205, T81's;
    - REQ-KRN-221, REQ-KRN-226 and REQ-KRN-201 (the kit's stages, the next adoption tier, and the refusal at construction), T19's;
    - REQ-DX-150 (the example index, rule R9), T8's;
    - REQ-DX-605 (LV-13 compiles and runs snippets against the exact packed artifacts, with no workspace imports), T113's.
- **Spec sections:**
  - [§9.2](../2_canonical_spec.md#s9-2), the section text above its table: Formats, "Standalone adoption" and Tiers. Its normative per-part source, X1's `docs/design/X1_artifacts/public-surface-joins.csv`, gives the smallest public examples: row 30 for `instructions` (DOC-029) and row 87 for `instructions::skills` (DOC-086);
  - [§2.3](../2_canonical_spec.md#s2-3): the next adoption tier, the kit rule (every part ships its docs page and its kit at its tier), and "Live witnesses" (a part LV-09 never loads closes its standalone-adoption rows on LV-11 through its kit's S2);
  - [§3.4.2](../2_canonical_spec.md#s3-4-2): no row of `leg-amendments-r1.csv` names this ticket's three ids (re-confirm).
- **The pin.** `docs/research/A2_artifacts/standards-pins.csv` line 7, the Agent Skills row: its pinned revision, its locator's line ranges, and its `sdk_signal_at_pin` cell, which records the `skills-ref` directory as not examined; K5 F1 (K5:23–32) later read `validator.py` and `parser.py` at the same pin. The worker reads the pinned file from `docs/planning/work/BUILD/inserts/T81/agentskills-specification-69ef37e9424c.mdx`, SHA256 `b9079c0c10b7930e8c6a20ff2bc10cda2a3343c55185120e3f1116a1a529b220`. It never copies the file, or any part of it, into a committed file (deliverable 4).
- **Design anchors** (`docs/design/K5_instructions_skills_memory.md`; re-confirm at build time):
  - the rows' anchors K5:564, :570 and :600;
  - F1 (K5:23–32): the pinned specification and `skills-ref`'s `validator.py` and `parser.py`, read in full at the pin, as inspected code and not execution evidence;
  - §3.1's standalone adoption of the instruction part (K5:124–128) and §4.1's of the skill part (K5:191–195): what a hand-written loop supplies;
  - §4.2, the field-by-field conformance (K5:197–219): its surfaces (K5:203–217) are the matrix's rows, its "Reference implementation actually read" column (K5:199–217) is the source of the matrix's validator column, and K5:219 keeps the corpus's columns separate;
  - §7's evidence plan (K5:477–496), K5:556 (a design matrix is never presented as implemented conformance) and OBS-K5-003 (K5:663: no numerical budget, savings or latency claim before its measurements).
- **Manifest:**
  - `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`;
  - `§ Plan extensions`: this insert's line, T65a's (the 1.75 reading and the style gate), T76a's and T78a's.
- **The style guide:** `docs/contributing/style.md` (AC10).
- **Code** (at 630f301; re-confirm as T81 leaves it):
  - CI-11a, `tooling/kits/standalone.mjs`:
    - `runKit` (:267–304);
    - S1's `publicApiFindings` (:98–158), which refuses a relative import that leaves the kit's directory (:126–131), a deep import (:139–141) and a name the entry's API report does not export (:146–153);
    - S2's probe and the packages it allows (:183–227);
    - krn-221's `conformanceKitsCheck` (:374–425), and `planFor`'s `plan-without-example` (:307–311);
    - arch-901's `standaloneSetCheck`, which checks only the standalone-required C0 parts (:455).
  - `tooling/graph/example-run.mjs`: `KIT_CHILD_TIMEOUT_MS` (:93; ADR-255), and `runInChild`, which transpiles only the kit directory's sources into a temporary directory (:102–123).
  - `tooling/graph/examples.mjs` (R9): a row with no example is not-run, `example-not-landed` (:126–129).
  - `examples/index.csv` line 16, the `instructions` row, planned.
  - `docs/2_canonical_spec_artifacts/package-graph.csv` row 30: `instructions` is `standalone-next-tier`, and `contracts` is its only dependency.
  - testkit:
    - `packages/testkit/src/kit.ts`: `Scenario` (:67–71), `KnobCase` (:86–91), `LimitCase` (:93–97) and `StandaloneKit` (:103–130);
    - `packages/testkit/src/conformance.ts`: `STAGE_TABLE`'s `instructions: kit()` (:83), `STANDALONE_REQUIRED` (:108–119) and `NEXT_ADOPTION_TIER` (:121).
  - The part's test modules, in `packages/instructions/test/`:
    - `cases.ts`: `INSTRUCTIONS_CASES` (:115), and its `../src/index.js` import (:17–37);
    - `trust-cases.ts`: `TRUST_CASES` (:189), its `../src/index.js` import (:26–59), and the source scan, read relative to the module's own URL (:403–408);
    - `support.ts`: its `../src/index.js` type import (:37), and `committedSchema`, which reads `../../contracts/schemas` relative to its own URL (:59–70);
    - the conjunct of `trust/no-install-path` that the scan feeds (:422–429), which D-T80-2 cites;
    - `cases.test.ts` and `trust-cases.test.ts`, which run both lists in the package suite;
    - `surface.test.ts`: `files` keeps `LICENSE` and `NOTICE` (:46), and every `src` import is `@heniochos/contracts`, a `node:` built-in or `./[a-z]+.js` (:47–53).
  - The part's sources and manifest:
    - `packages/instructions/src/compile.ts:85–90`: `CompileDeps` (`files`, `content`, and optional `channels` and `counter`), the instruction part's ports as T53 built them;
    - `packages/instructions/package.json`: `files` is `dist`, `api`, `LICENSE` and `NOTICE`, so `test/` is not in the packed tarball.
  - `packages/contracts/src/compute/seams.ts:49`: `ExecHandle`'s method is `exec(`, which the scan's `\bexec\(` matches.
  - testkit's S4 fails a `kit.config` key that has no knob or limit case (`packages/testkit/src/kit.ts:408–413`); budget's, ledger's and documents-yaml's kits have limit cases (`packages/budget/test/kit.ts:205`, `packages/ledger/test/kit.ts:805`, `packages/documents-yaml/test/kit.ts:103`).
  - The models:
    - `packages/tools/test/`: `kit.ts` (:78–89), `kit.test.ts`, `adopter.ts`, `docs.test.ts`, and `support.ts`'s `committedSchema` through `import.meta.resolve("@heniochos/contracts")` (:50–65);
    - `packages/context/test/`: `kit.ts`, `adopter.ts`, `docs.test.ts` (its snippet run, :45–55) and `support.ts` (:42–65);
    - `packages/authority/test/`: `kit.ts` (`construct`, `required`, `adopt` and `knobs`; :136–153), `adopter.ts`, and `docs.test.ts`, which holds the page's ports section to the API report and its claim tiers table to an exported value.
  - `tooling/glossary/lint.mjs`: the bare-agent rule (:112–118), over every product package's `.md` outside `test/` and `fixtures/` (:293–300), with code spans blanked (`proseLines`, :202–219).
  - `tooling/test/standalone.test.mjs:74`: krn-221's whole-tree case, on ADR-214's list (`tooling/test/whole-tree.mjs:178–185`).
- **`DEFERRALS.md` rows,** for the boundary only:
  - D-T53-1 to D-T53-4 and D-T80-1 to D-T80-5, whose fixture evidence cites case ids in `test/cases.ts` and `test/trust-cases.ts` (deliverable 2);
  - D-T8-2: REQ-DX-150 closes only when every C0 part's example is indexed and runs (deliverable 5);
  - D-T19-2 and D-T19-3: krn-221's, arch-901's and CI-13a's legs;
  - T81's rows, once T81 opens them.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): the sections for T17 and T18 (with T19's kits and T20's fixtures), T28 (a kit's module-load probe), T53, T60a (ADR-214's reopen clause), T69, T73, T74, T76 and T76a (kit times, and the 180 s cap), T79 (ADR-263; krn-221 at 480 s), T80 (its kit cases for T81), and T81's once it is written.
- **Earlier tickets:**
  - T8 (SD-045; ADR-047 and ADR-049: the graph rules and the example index);
  - T18 (SD-047; ADR-099 and ADR-100: the bare loop, and `adopt(seams)`);
  - T19 (SD-048; ADR-101: `StandaloneKit`, the stage runner and CI-11a);
  - T20 (ADR-102: a kit's fixtures are TypeScript data modules);
  - T53 (ADR-198 to ADR-200: the instruction manifest and its kit cases);
  - T60a (ADR-214: the whole-tree bound and its reopen clause);
  - T69 (ADR-239), T74 (ADR-250) and T76 (ADR-253): the tools, authority and context kits and docs pages;
  - T76a (ADR-255: the kit child's 180 s cap; its Decision's 120 s stop line, :21, and its revisit trigger, :43);
  - T79 (ADR-263: krn-221 names a failed kit's cases);
  - T80 (SD-142; ADR-264: the trust rules and their kit cases; its Consequences name "T81's `instructions` kit", :91);
  - T81 (its ADR: Agent Skills, its case modules and its native stricter choices).

## In scope — deliverables

1. **The `instructions` kit** (T81 deliverable 5 (moved), its kit; T81 AC6).
   - `packages/instructions/test/kit.ts` exports `kit`, a `StandaloneKit` at tier C0 for part `instructions` (T19). krn-221 finds it by that path.
   - **Construction (S3).** `construct` builds the part through T81's constructor, by the name T81's ADR gives it. `required` lists each configuration key and seam whose absence must refuse, and each absence refuses with a typed `Refusal`.
   - **S2.** `adopt` is deliverable 3's adopter, on testkit's bare loop.
   - **S3.** `scenarios` holds T53's `INSTRUCTIONS_CASES`, T80's `TRUST_CASES` and the cases of every module T81's ADR names, each by its id.
   - **S4.** `kit.config` holds every key of T81's constructor configuration, less those the ADR lists with their reasons. S4 has a knob case for each other key, since testkit fails a `kit.config` key with no case (`kit.ts:408–413`), and a limit case for each numeric limit key, as budget's, ledger's and documents-yaml's kits have. None is left out silently.
   - **S6** is not applicable: `instructions` has no real backend (`STAGE_TABLE`).
   - **Imports.** The kit and every module in its import closure:
     - import the part only as `@heniochos/instructions`, and name only exports in that entry's API report;
     - import no relative module outside `test/` (S1);
     - load no kernel, `compose`, model or remote-memory part, and no `documents-yaml`. `instructions`' only graph edge is `contracts` (package-graph.csv row 30), so the kit's YAML seam is T81's fixture parser.
   - **The kit test.** `test/kit.test.ts` runs the kit through T19's `runStandalone`, as `packages/tools/test/kit.test.ts` does, and checks every case id of the three lists by name.

   (REQ-KRN-700)
2. **The case modules' move** (T81 deliverable 5 (moved), "moving T53's and T80's cases off `../src` imports and file reads"; T81 ruling 1, seam item 2).
   - `test/cases.ts`, `test/trust-cases.ts` and `test/support.ts` import the part as `@heniochos/instructions`, not `../src/index.js`.
   - No module in the kit's import closure reads a file through a path, relative to its own location, that leaves `test/`. The kit's child holds only the kit directory's transpiled sources (`example-run.mjs:102–123`). So:
     - `committedSchema` finds a committed schema beside the resolved `@heniochos/contracts` entry, as tools' and context's supports do;
     - trust-cases' source scan (:403–408) reads the part's built files beside the resolved `@heniochos/instructions` entry, so `trust/no-install-path` keeps the same conjunct (:422–429) in the kit's child and in the package suite. The scan's pattern is as T81 leaves it (T81 ruling 2), and this ticket never weakens it;
     - the per-test temporary trees stay as they are: a case writes its tree under the OS temporary directory at run time, and deletes it at teardown.
   - Both files keep their paths, and every case id and check name stays as it is, so the fixture evidence that D-T53-2, D-T53-3 and D-T80-2 to D-T80-4 cite still resolves. `cases.test.ts` and `trust-cases.test.ts` still run both lists in the package suite.
   - If a module T81's ADR names is not kit-ready, this ticket makes it so in the same way, through its imports and run-time reads only. The run ledger records it.
3. **The hand-rolled adopter** (T81 deliverable 5 (moved), "the independently adoptable instruction and skill parts behind explicit minimal ports").
   - `test/adopter.ts` exports the kit's `adopt(seams)` (ADR-100), and adopts each part alone on testkit's bare loop:
     - the instruction part, through T53's `CompileDeps` ports (`compile.ts:85–90`), which are K5:128's design ports as T53 built them, with no skill port. It selects root and nested instructions for one edit target (§9.2's "Standalone adoption"; X1 row 30, DOC-029);
     - the skill part, through the ports K5:195 names as T81 builds them, with no instruction port. It lists the selected metadata, then reveals one exact body (X1 row 87, DOC-086).

     The ADR maps each port of K5:128 and K5:195 to its built type, or records it as not built at C0.
   - `adopt` runs both, each given only its own ports. The docs test runs each one alone, as context's docs test runs its snippet (`docs.test.ts:45–55`).
   - Neither adoption needs a model client or a remote memory. A token counter is optional, and with none a count is `unknown` (T53). No kernel or `compose` is loaded.
   - Every port it supplies is a public type of `@heniochos/instructions`. The docs page lists them, and shows the file as it is (deliverable 5).
   - **Imports.** The adopter imports only `@heniochos/*` entries and `node:` built-ins, so its snippet can run against the packed tarballs at LV-13 (REQ-DX-605), or the ADR lists each relative import it keeps, for T119.

   (REQ-KRN-700)
4. **The conformance matrix** (T81 deliverable 5 (moved), its matrix; T81 AC7).
   - The matrix is a TypeScript data module, and it is revisioned: it names its revision, and the pin it was read against, which is the pin row's revision. A change to any row takes a new revision. The ADR states the form.
   - It has one row per field and surface of K5 §4.2 (K5:203–217), with three separate columns:
     - **normative prose:** the pin row, and the pinned file's line range for that row. A surface the pin does not specify cites the frontmatter table (L25–L32) as "not specified at the pin". The column cites and never quotes: no sentence, list item or table row of the pinned file is reproduced in a committed file, and field, file and directory names are identifiers;
     - **reference parser and validator behaviour:** each cell cites its K5 §4.2 row (K5:203–217) and K5 F1 (K5:23–32), naming a `skills-ref` file range only where that K5 cell names one (`parser.py` 12–27, 42–64). Each cell carries layer `engineered`, described as "design-layer, as read at the pin in K5 F1; not re-read at build", and states nothing beyond K5's reading. The page claims no validator conformance (K5:219, :556);
     - **native stricter choices:** the part's own choice for that row, citing T81's ADR or, where the ADR is silent, T81's refusal code and the kit case ids that hold it, marked for REC.2, with the kit case ids whose checks hold it and its layer, `fixture-verified` where those cases hold it; or "no C0 choice", with the reason. The stricter ASCII name reading is one of them (T81 ruling 1, point 4).
   - **Where it ships.** The matrix must be in the packed tarball, because REQ-KRN-706's LV-13 leg runs against the packed tarballs (T81a ruling 0, point 6). LV-13 reads the packed tarballs, and `files` is `dist`, `api`, `LICENSE` and `NOTICE` (`package.json` at 630f301), so it is never in `test/` alone. It takes one of two forms:
     - **in the README:** its rows are a `test/` data module shipped as the README's table, which the docs test holds equal to it;
     - **in a file the package's `files` lists:** for example a `src` module exported from `@heniochos/instructions` and built into `dist`, as T74's `CLAIM_TIERS` is from `authority`. That export is additive, and it is this ticket's only `src` change. A new `src` module is named like `./[a-z]+.js` (`surface.test.ts:47–53`). Any other listed file is a `files` entry, and `files` keeps `LICENSE` and `NOTICE` (:46).

     The ADR states which, and why.

   (REQ-KRN-706)
5. **The docs page** (T81 deliverable 5 (moved), its docs page; T81 AC7).
   - `packages/instructions/README.md` is the part's docs page, as each part's package README is (`contracts`, `tools`, `context` and `authority`). It covers the whole part: T53's instruction manifest, T80's trust rules, T81's skills, the kit, the matrix and the adopter.
   - **Adoption.** A section on adopting the part by hand shows `test/adopter.ts` as it is. A ports section names each port the adopter supplies.
   - **The matrix** is on the page, with its revision.
   - **Claims and residuals.**
     - Every claim on the page names its evidence layer, in BM-STATUS-01's words, and none names a layer above what its cited evidence reached.
     - At C0 nothing is claimed staging-verified, live-executed, public or human-completed: the live legs are owed (AC8; LV-07's are T81's).
     - A residual matrix has one row for each claim class REQ-KRN-736 names: conformance, erasure, hook coverage, token savings, recall quality and latency. Each row gives the class's C0 status, either the layer reached or "no claim at C0", and where the rest is owed: a later slice, a leg ticket, or an observation such as OBS-K5-003.
   - **The example** (T81 ruling 1, point 5; T81a ruling 0, point 2). `instructions` is a next-adoption-tier part (§2.3; package-graph.csv row 30), as `tools` and `context` are. Their kits landed with the adopter in `test/adopter.ts`, shown on the docs page, and their `examples/index.csv` rows stayed planned (T69, T76). This ticket follows them:
     - the adopter is `test/adopter.ts`, shown on the page;
     - the `instructions` row in `examples/index.csv` stays as it is, planned;
     - R9 reads the part not-run, `example-not-landed`, never a pass, and `dx-150.example-index` stays not-run (ADR-049). dx-150 and D-T8-2 are not this ticket's: the coordinator routes them before T121, across `tools`, `context` and `instructions` (T81a ruling 0, point 2);
     - arch-901 checks only the standalone-required C0 parts (`standalone.mjs:455`), so it does not read this part;
     - krn-221's plan for the part reads `plan-without-example` (:307–311), which is a detail, not a finding.

     The PR records each of these.
   - **The docs test,** `test/docs.test.ts`, follows tools' and context's. It checks that:
     - the page names the part's surface;
     - its adoption section's snippet equals `test/adopter.ts`, and the snippet runs against the kit's fixtures;
     - each port the page names is an export in `api/index.api.json`, as authority's test checks;
     - its matrix table equals the data module's rows and revision, and each case id a row names is in the kit's S3 lists;
     - each claim row names one of BM-STATUS-01's six layer words, and the residual matrix has its six classes;
     - the page holds none of the phrases tools' and context's docs tests refuse.

   (REQ-KRN-736, REQ-KRN-706)
6. **The seam with T81, and the stop rule** (T81 ruling 1, "THE SEAM").
   - **T81 owns:**
     - deliverables 1 to 4, AC1 to AC5 and AC8's LV-07 rows;
     - the constructor, refusal codes, exports, fixture YAML parser and stand-ins;
     - its kit-ready case modules, named in its ADR.

     T53 owns the instruction manifest, and T80 the trust rules.
   - **This ticket adds:** the kit and its test; the adopter; deliverable 2's moves; the matrix; the docs page and its test; the ADR.
   - **It changes none of these:**
     - any landed `src` behaviour of `instructions`. T53's, T80's and T81's package tests pass with no change beyond deliverable 2's imports and reads;
     - a landed event body, its source or its `kind-fields.json` entry, the generated kind table, or a committed schema;
     - any `contracts` surface;
     - `docs/2_canonical_spec_artifacts/package-graph.csv`, which is the spec's;
     - `examples/index.csv`;
     - CI-11a's runner, its probe or its caps (`tooling/kits/standalone.mjs`, `tooling/graph/example-run.mjs`).
   - **The stop rule.** If this ticket would need any of those changes, the worker stops and returns to the coordinator, before writing code around it. The likely cases are:
     - a case or the adopter needs a T81 export that T81 did not make, or a T81 export behaves otherwise than its ADR states;
     - a T53 or T80 case cannot run in the kit's child without a `src` change;
     - the kit needs `documents-yaml`, or another package outside `instructions`' graph edges;
     - a matrix row or a docs claim needs a new kind, body member or refusal code;
     - `trust/no-install-path` fails over T81's source, in the kit's child or the package suite. Narrowing the scan is T81's (T81 ruling 2); this ticket never narrows, works around or weakens it.
7. **Records.**
   - One ADR (AC9).
   - The leg-closure rows (AC8).
   - The run ledger and the PR body record the move: T81's deliverable 5, AC6, AC7 and AC8's LV-13 and LV-11 CI rows, with REQ-KRN-700, REQ-KRN-706 and REQ-KRN-736. They moved from T81 by the coordinator's ruling 1 for T81 of 2026-11-25 (`2026-11-25-T81-ruling-1.txt`, SHA256 `ea5cc14112795f169d8f070056bffe60b02d0d72c96c8cf0abb05989fda1da13`).

## Out of scope

- **Everything T81 keeps** (T81 ruling 1, "T81 KEEPS"):
  - deliverables 1 to 4, AC1 to AC5 and AC8's LV-07 rows;
  - the constructor, refusal codes, exports, fixture YAML parser and stand-ins;
  - the `skill.*` kinds, of which T81 states none (point 2), and AC1's record of a refused skill (point 3).
- **Earlier parts:**
  - the instruction manifest, its scope selection and its budgets: T53;
  - the trust rules, admissions and `trust.*` facts: T80;
  - the bare loop: T18; `StandaloneKit`, the stage runner and CI-11a: T19;
  - the example index and R9: T8.
- **Later:**
  - the memory hierarchy, imports and migration (REQ-KRN-714 to -732) and learned memory;
  - the C1 and C2 slices of REQ-KRN-700 and REQ-KRN-736; S5, one foreign loop, from C1;
  - an indexed `instructions` example (D-T8-2);
  - the package README header template, and the glossary lint's growth to the public set: DOC.3.
- **The live closures:**
  - LV-13 (T119, 1b) and LV-11's CI-11a at GATE-LIVE-1 (T121), for this ticket's rows;
  - LV-07 (T117, 1b), for T81's.

## Acceptance criteria

- [ ] AC1 — T81 AC6 (moved), its kit clause (deliverable 1).
  - `test/kit.test.ts` runs the kit through T19's `runStandalone`, and S2 to S4 pass.
    - Every case id of `INSTRUCTIONS_CASES`, `TRUST_CASES` and T81's case modules passes in S3 by name, and each required key and seam is refused at construction.
    - Each knob and limit passes in S4. S6 is not-run, and the report validates.
  - Through CI-11a's `runKit` on the final tree, on each Node line, the kit passes S0 to S4:
    - S1 finds no relative import leaving `test/`, no deep import and no unexported name;
    - S2's module-load probe finds no kernel, `compose`, model part, `documents-yaml` or other undeclared part loaded.
  - krn-221's details read `instructions` passed, with S0 to S4 passed, and its findings name no `instructions` stage.
  - With one case module dropped from S3's lists, the kit test fails.

  (REQ-KRN-700) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — T81 AC6 (moved), its adopter clause (deliverable 3).
  - The adopter's instruction adoption and its skill adoption each run on testkit's bare loop, each with its own ports and none of the other's, and neither with a model client or a remote memory. `adopt` runs both in S2, and the docs test runs each one alone.
  - The instruction adoption selects root and nested instructions for one edit target, and the skill adoption lists the selected metadata, then reveals one exact body.
  - The docs test shows the snippet as it is. The adopter imports only `@heniochos/*` entries and `node:` built-ins, or the ADR lists each relative import.
  - Each port the docs page's ports section names is an export in the entry's API report.

  (REQ-KRN-700) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The case modules' move (deliverable 2).
  - No module in the kit's import closure imports `../src`, or reads a file through a path, relative to its own location, that leaves `test/`. S1 in `runKit` holds the first.
  - The case ids and check names of `INSTRUCTIONS_CASES` and `TRUST_CASES` are those at T81's close. The PR lists both sets, unchanged.
  - `cases.test.ts` and `trust-cases.test.ts` pass in the package suite, and both lists pass in the kit's child. `trust/no-install-path`'s check keeps its scan conjunct in both, over the pattern T81 leaves.

  (REQ-KRN-700) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — T81 AC7 (moved), its matrix clause (deliverable 4).
  - The matrix names its revision and the pin row's revision, and has one row per surface of K5 §4.2 (K5:203–217), with its three columns separate.
  - Every normative-prose cell cites a line range of the pinned file, or the frontmatter table as "not specified at the pin". The PR lists each row's range, and no committed file reproduces a sentence, list item or table row of the pinned file.
  - Every validator cell cites its K5 §4.2 row and K5 F1, is labelled `engineered` (design-layer), and states nothing beyond K5's reading.
  - Every native-stricter cell cites T81's ADR, or states "no C0 choice" with its reason. Each kit case id a cell names passes in the kit's S3. The stricter ASCII name reading is among the cells.
  - The page's matrix equals the module's rows and revision (the docs test). With a row's case id removed from the kit's lists, the docs test fails.
  - The matrix ships in the packed tarball: in `README.md`, or under a path `package.json`'s `files` lists.

  (REQ-KRN-706) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — T81 AC7 (moved), its docs-page clause (deliverable 5).
  - `packages/instructions/README.md` names the part's surface and shows `test/adopter.ts` as it is, and its snippet runs against the kit's fixtures.
  - Every claim on the page names its evidence layer, none above what its evidence reached, and none staging-verified, live-executed, public or human-completed.
  - Its residual matrix has a row for each of REQ-KRN-736's six claim classes, each with its C0 status and where the rest is owed.
  - The owed legs are named: LV-13 (T119) and LV-11's CI-11a (T121) for this ticket's rows, and LV-07 (T117) for T81's.
  - The page passes `arch-109.glossary-lint`, and holds none of the phrases the sibling docs tests refuse.
  - With the matrix, the residual matrix or the adoption section removed, the docs test fails.

  (REQ-KRN-736, REQ-KRN-706) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The seam (deliverable 6).
  - A `git diff` against T81's close shows no change:
    - under `packages/contracts/`;
    - to `tooling/registry/kind-fields.json`, the generated kind table or a committed schema;
    - to `package-graph.csv` or `examples/index.csv`;
    - to `tooling/kits/standalone.mjs` or `tooling/graph/example-run.mjs`;
    - to any line of a landed module in `packages/instructions/src/`, other than the entry's export of deliverable 4's module, if the ADR puts it there;
    - to `packages/instructions/package.json`, other than its version, or a `files` entry for the matrix.
  - T53's, T80's and T81's package tests pass, with changes only to deliverable 2's imports and reads.
  - The API report lists any new export. `instructions`' version moves only as the semver gate requires, and `contracts` does not move.
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The kit's time.
  - On each Node line, the run ledger and the PR body record the `instructions` kit child's time through `runKit`, and krn-221's time (`tooling/test/standalone.test.mjs:74`), each with its command's start and end loads.
  - The kit's child runs under CI-11a's 180 s cap (`KIT_CHILD_TIMEOUT_MS`; ADR-255), and the cap is never stretched. A child past the cap is a timeout, rerun once and load-attributed. One over 120 s on either line is reported with its load, and the run ledger records that ADR-255's revisit trigger (ADR-255:43) fired. Nothing stops.
  - This departs from ADR-255's 120 s stop line (its Decision, :21: "Above 120 s … the worker stops"), by T81a ruling 0, point 4, under the operator's addendum 10, item 17, received 2026-11-25T18:18:19.132Z: "continue regardless of load and as long as at least 10GB free" (as T81a ruling 1, point 3 quotes it). The ADR records the departure. The coordinator reopens ADR-255 when the trigger fires.
  - If krn-221 passes 400 s, the run ledger records that ADR-214's reopen clause fired, as T79's did.

  *(deterministic · layer: fixture-verified)*
- [ ] AC8 — T81 AC8 (moved), its CI rows. These are leg closures, a record of the owed legs, closed only by the leg tickets' evidence:
  - REQ-KRN-706 and REQ-KRN-736 on LV-13, against the packed tarballs (T119, 1b, at GATE-LIVE-1);
  - REQ-KRN-700 on LV-11's CI-11a, kit stage S2 (T121 at GATE-LIVE-1).

  The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket. Every leg named here runs later, so a `DEFERRALS.md` row is opened at close for each. *(agentic · layer: engineered)*
- [ ] AC9 — The ADR. It notes that T81's contract held these items, and that they land here by the coordinator's ruling 1 for T81 of 2026-11-25 (`2026-11-25-T81-ruling-1.txt`, SHA256 `ea5cc14112795f169d8f070056bffe60b02d0d72c96c8cf0abb05989fda1da13`). It records:
  - the kit: its constructor, its required keys and seams, S3's case lists by module and export, and S4's knobs and limits, with each key that has no observable effect at C0 and its reason;
  - deliverable 2's moves: the schema read, the source scan's form, and any T81 module made kit-ready;
  - the adopter's two adoptions, the ports each supplies mapped to K5:128's and K5:195's, and each relative import it keeps, for T119;
  - the matrix: where it ships (the README or a `files` path) and why, its revision form, its rows, and its validator column's source, K5 §4.2 and F1, read at the pin and not re-read;
  - the docs page's claim and residual rules;
  - the example rule (deliverable 5), and what R9, arch-901 and krn-221 read for this part;
  - the kit's time and krn-221's, and the departure from ADR-255's 120 s stop line (AC7);
  - that this ticket lands the `instructions` kit that ADR-264's Consequences (:91) name as T81's;
  - REQ-KRN-700's C0 slice: the instruction and skill parts; the memory and migration parts come at C1 and later (§9.2 Tiers; K5:564).

  Each point where the spec and K5 are silent is marked for REC.2. *(agentic · layer: engineered)*
- [ ] AC10 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected;
  - `pnpm api` drift and semver;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

These moved here from T81 with their ACs (T81 ruling 1, "MOVES TO T81a" and seam item 3). The manifest's generated index keeps all three at T81 (Notes). This ticket stamps each one whole, at its C0 slice, and T81's PR stamps none of them.

REQ-KRN-700
REQ-KRN-706
REQ-KRN-736

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: the kit rule (§2.3: the part's docs page and its kit at its tier); the part adopts with no kernel, model or remote memory, and S2's probe holds it;
- **enforced safety by default**: no matrix row or docs claim presents `allowed-tools`, a declared permission or an invocation as a grant;
- **live-first acceptance**: no LV-07, LV-11 or LV-13 cell is claimed from fixtures, and the legs are owed (AC8);
- **confidentiality**: the docs page is a published product surface, so it uses only the neutral phrase (Q-61);
- **reserved strings**: the part, kind and refusal names exactly as registered;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADR owned:** one ADR for the kit, the adopter, the matrix and the docs page (AC9), with no shared-decision id. T81's contract owned none. Its consumers are T106 (CI-11a at GATE-LIVE-0), T119 (LV-13), T121 (LV-11 at GATE-LIVE-1) and DOC.3 (the package README).
- **Shared decisions consumed:**
  - SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16);
  - SD-045 (T8); SD-134 (T12); SD-047 (T18); SD-048 (T19); SD-053 (T27); SD-142 (T80).
- **Kit:** the `instructions` kit (S0–S4) and its docs page are this ticket's (MAP-HAR HAR-19), moved from T81.
- **The requirement index.** `00_MANIFEST.md`'s index is generated, and it keeps these three ids at T81. This ticket stamps them, and T81's PR does not (T81 ruling 1, seam item 3). So the validator's three `reqindex` warnings fall on this file, as T76a's four and T78a's four fell on theirs.
- **Anchors to re-confirm at build time:** the K5 lines in § Load; the code lines in § Load, which are at 630f301 and move with T81.
- **Hints from earlier gates** (not requirements):
  - The glossary lint (`arch-109.glossary-lint`, or `pnpm lint:glossary`) reads the package's README as product prose, with code spans blanked. Its bare-agent rule allows only "agent definition", "reference agent", "coding agent" and `AGENTS.md` (`lint.mjs:112–118`). So the standard's name, and any other use of "agent", in the page's prose needs a code span. The rule's allow list is not this ticket's to change.
  - A kit imports its own package by name, so `typecheck` builds the package first, and a new export the kit uses fails S1 until `pnpm api` has run (chain notes, T19).
  - The kit's child runs a transpiled copy of `test/` only. That is why tools' and context's supports read committed schemas through `import.meta.resolve("@heniochos/contracts")` (chain notes, T69 and T76).
  - Every package test file imports `./no-network.js` first.
  - The adopter commits its drafts to its own stand-in ledger, as context's adopter does (context `adopter.ts:14–60`), never to the loop's seams: S3 holds the fixture ledgers to `instructions.` (testkit `kit.ts:366–387`), and T53's kinds are `instruction.*` and T80's `trust.*`.
  - A new `src` module must be named like `./[a-z]+.js` (`surface.test.ts:47–53`), and `files` keeps `LICENSE` and `NOTICE` (:46).
  - `ExecHandle`'s method is `exec(` (`contracts/src/compute/seams.ts:49`), and trust-cases' scan matches `\bexec\(`. T81 ruling 2 has T81 narrow the match to bare calls, in its own commit, if T81's call trips it.
  - Kit times so far, in T80's gate (runs/T80.md:171): context 83.2 s / 41.6 s, effects 19.9 s / 56.1 s, authority 21.3 s / 8.7 s (v24 / v26, load 26–34). krn-221 took 72.8 s on v24 and 84.8 s on v26 in T80's gate, and 480 s in T79's run 3.
- **Size.** The estimate is about 610 to 860 changed lines raw:
  - the plan check's figures: about 240 for 5a (the kit, the adopter, the kit test and the moves) and about 370 for 5b (the matrix as data, the docs page and its test);
  - up to about 250 more that the plan check may have left out: S4's knob and limit cases (about 40), the two adoptions (about 30), the residual matrix and the claim-layer check (about 40), deliverable 2's schema read and source scan (about 20), and the README's verbatim copy of `test/adopter.ts` (about 60–120).

  With the build's 40% margin that is about 855 to 1,205, against 600 read at 1.75 times (about 1,050), and under the build's proceed line of 1.2 times that (about 1,260). If this ticket's own plan check sizes it raw over about 1,050, the worker returns the per-deliverable breakdown and the coordinator rules on the cut, at the seam between 5a and 5b.
- **Why this is an insert.**
  - T81's plan check sized T81 at about 2,400 changed lines raw (about 3,360 with the margin), against 1,190 read at 1.75 times (about 2,085).
  - It proposed this cut, and the coordinator accepted it (T81 ruling 1).
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
