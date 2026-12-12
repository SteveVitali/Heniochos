# ADR-382: The secret-path census scanner: its census, its passes, its report and its command (REQ-SEC-445, as a part)

- **Status:** Accepted
- **Date:** 2026-12-11
- **Ticket:** T97c
- **Requirement ids:** REQ-SEC-445 (spec :2174; Appendix A :7216), as a part: the census tool and its seeded leaks, held at the fixture layer. T97c.1 stamps it at its C0 slice, and its LV-05 leg row is T97c.1's.
- **Spec:** §7.2 (:2127), the `egress` part; S4 §6, the secret path inventory (`docs/design/S4_credentials_egress.md` :1068–1117), for its seven sinks and its rows' numbers.
- **Serves:** SD-103 (secret-path census tooling), which T97c.1's ADR-383 records.
- **Builds on:**
  - ADR-027: T3's credential-pattern set, keyed-fingerprint matching and the fake-credential convention (SD-175);
  - ADR-213: T60's fingerprint keys (SD-101);
  - ADR-244: T72's store-file byte scan (SD-186);
  - ADR-356: T94n.6a's three-pass byte scan of one composed world, its canary forms and its positive controls;
  - ADR-379 decision 13: T97's cut, which routes deliverable 3 to this insert.

  It refines none of them.
- **Consumers:**
  - T97c.1: the C0 census run over S4 §6's C0 paths;
  - T104 (GATE-LIVE-0) and T121 (GATE-LIVE-1): LV-05's stores and captures, INJ-05l's census of child environments and argv among them.
- **Evidence:**
  - `tooling/scan/secret-census.mjs`, the scanner and its command;
  - `tooling/test/secret-census.test.mjs` (6 cases, in `pnpm test:tooling`);
  - the mutant table in `docs/build/runs/T97c.md`. Each mutant was run against its named case by a test-name filter, and its source restored byte-exact.

## Context

REQ-SEC-445 makes S4 §6's inventory a conformance census: a fixture run with every secret class bound and every path exercised finds no secret value in context, tool results, events, captured content, exports or logs. Before this ticket, no tool scanned those sinks for a secret value and reported where. T94n.6a's scan reads one composed world, but it lives in `sdk`'s test tree, which a tooling module does not import. T97c.1's census and LV-05's legs (T104, T121) each need one tool that any of them can run.

The contract leaves three points to the worker: the census file's shape, the set of canary forms, and how the record passes read a store.

## Decision

1. **The census, and the secrets apart from it.**
   - **The census file** is `{ version: 1, sinks }`. Each sink is `{ kind, row, location, control }` with exactly one of:
     - `bytes`: base64 in the file;
     - `file`: an absolute path;
     - `store`: an absolute path to a SQLite store, which also takes `blob`.
   - **What each field holds:**
     - `kind` is one of S4 §6's seven: Ctx, Tool, Env, Log, Exp, Ldg or Host.
     - `row` is the S4 §6 row that reaches it. The module's `PATH_ROWS` holds each row's sinks, and row 22 reaches none.
     - `location` is a free text naming where the sink is.
     - `control` is a text the sink is known to hold, and `blob` is a text one of the store's blobs holds. These are the sink's positive controls.
   - **The secrets** come on standard input only: `{ canaries: { text, keys }, registered: { key, fingerprints } }`, with each key and the fingerprint key in base64. So the caller writes its census to disk but never its secrets, and the command holds them in memory only. An in-process caller passes both to `scanCensus` with the parts that `loadParts` loads.
   - **Setup codes** name what is wrong and where, never a value:
     - `sink-row <i>`: the row does not reach the kind;
     - `sink-invalid <i>`: a field is missing or not one of `bytes`, `file` and `store` is given;
     - `sink-location <i>`: the location holds a canary form, a registered fingerprint or a pattern match;
     - `sink-unreadable <i>`: a path is not absolute, absent, or not a regular file;
     - `canary-invalid`: a text canary is empty, is not well-formed, or holds a character JSON escapes; or a key is empty;
     - `census-unreadable` and `secrets-unreadable`: an input that cannot be read or does not have its shape;
     - `parts-not-built`: the built entries are missing.
2. **The canary forms.** A text canary is searched as its UTF-8 bytes, which are also its form inside a JSON record, since it holds no character JSON escapes. A key is searched as its raw bytes, lowercase hex, base64 and base64url. These are T94n.6a's forms with base64url added, the URL-safe form in which a key also travels. The forms are named `text#<i> utf8` and `key#<j> <form>`.
3. **Three passes over every read of a sink.**
   - **Canary:** each form, at every offset.
   - **Pattern:** T3's `findCredentials` over the read's bytes as Latin-1, so each span's start is its byte offset.
   - **Fingerprint:** each pattern match's `matchFingerprint` against the registered fingerprints under the caller's key (T60's keys).
4. **A store has three reads, each read-only.**
   - **Files:** T72's `storeFiles` and `scanStoreFiles` over the database, WAL, shared-memory and journal files, with every form and the control. The pattern and fingerprint passes also run over each file's bytes.
   - **Records:** `node:sqlite` with `readOnly: true`. Every table that `sqlite_master` lists is read by `SELECT *`, and every TEXT value is read whole.
   - **Blobs:** every BLOB value is read whole, so a canary that SQLite splits across overflow pages is still found (T94n.6a's point). INTEGER and REAL values are not read.
   - **Where a find is:** each find is placed as `<file kind>@<offset>`, `record <table>.<column> row <n>@<offset>` or `blob <table>.<column> row <n>@<offset>`. A table or column whose name would print a secret is named by its ordinal instead (`table#<i>`, `column#<j>`).
   - A writer may hold the store open, and its WAL is read as it stands.
5. **No vacuous pass.**
   - **The reads' controls.** A bytes or file read must find its sink's `control`. A store's files and records reads find `control`, and its blobs read finds `blob`.
   - **The pattern pass** must find one fake of each pattern of the loaded set, built at run time by `fakeCredential`.
   - **The fingerprint pass** must match the first of those fakes, fingerprinted under the caller's key by `credentialFingerprint`.
   - **A vacuous pass** is no sinks, no canaries, an empty pattern set, no registered fingerprints, or a read of no bytes.
   - Any vacuous pass or missed control makes the report `failed`, whatever was found. A pass that did not run cannot clear a sink, and it cannot vouch for a find either.
6. **The report names locations only.** It is `{ status, kinds, found, vacuous, missed, setup }`, and each find is `{ kind, row, location, pass, at }`. Its lines are:
   - `found <kind> row <row> <location>: <pass> <at>`;
   - `vacuous …`, `missed …` and `setup <code>`;
   - then `secret-census: <status> (<n> found; kinds <list|none>)`.

   No line holds a value, a fingerprint or the bytes around a find. A location that holds one is refused (decision 1), and a store's names are guarded (decision 4).
7. **The command:** `node tooling/scan/secret-census.mjs --census <file> < <secrets>`.
   - **Exits:** 0 clean, 1 findings, and 2 for setup or a failed pass.
   - **The parts** are loaded in `tooling/sweeps/secrets.mjs`'s form (:67–76): `existsSync` on `packages/contracts/dist/index.js` and `packages/ledger/dist/sqlite.js`, then a computed import of each. A missing entry gives `setup parts-not-built` and exit 2.
   - **Errors.** Any throw goes through `runCli`, which prints only the error's class and site, never its message, and exits 2.
   - **Standard input** is read only from a pipe, never from a terminal.
   - **What it does not join.** The command joins no LV-11 entry, and changes no package, registry or graph row.
8. **Host is seeded at the scanner only.** No C0 path reaches Host, because S4 §6's rows 18 and 25 are C1. The seeded-leak case therefore gives Host a fixture file standing for a hosted participant's environment, on row 18. T97c.1's ADR-383 records this beside its C0 census.
9. **The cut's accounting.**
   - **What came here.** ADR-379 decision 13 routed T97's deliverable 3, the census, to the insert at 98c. Ruling 1 for the T97 split, point 3, divided it. This ticket takes deliverable 3's scanner and AC3's seeded-leak clause.
   - **What stays with T97c.1:**
     - the C0 census run and the OS rows;
     - the C0 path subset by tier and the residuals;
     - SD-103's ADR (ADR-383);
     - REQ-SEC-445's LV-05 leg row and the REC.2 row;
     - D-T97-1's flip.
   - **The size.** The two files measured 832 lines (the module 435, the cases 397), against the budget of 950. The checkpoint measured 491, against the stop-past figure of about 1,110, so the named cut (the store passes and the command) was not taken.

## Consequences

- T97c.1 runs the command on its C0 census, and T104 and T121 run it on LV-05's stores and captures. Each needs only a census file and its secrets on a pipe.
- REQ-SEC-445 gains its tool at the fixture layer. The tool alone proves no census: that is T97c.1's run, and the live leg is LV-05's.
- The scanner finds what its forms and T3's patterns name. It does not find a secret that is compressed, encrypted, JSON-escaped, or split across separate values. A census that needs such a form adds it to the forms, by a new ADR.
- T72's file scan lists at most 100 finds per file per canary (`SCAN_FINDING_LIMIT`). The report then lists those 100 for that file's read, and its status reads `findings` all the same.
- A store table that cannot be read, such as a virtual table whose module is not loaded, fails the command with exit 2. It is never skipped.

## Alternatives considered

- **Importing T94n.6a's `scan-support.ts`.** Rejected: a tooling module imports no package's test tree, so its passes are rebuilt here in its form.
- **A package export for the scanner.** Rejected: the contract allows no `src` change and no version move.
- **The secrets inside the census file.** Rejected: it would put the secrets on disk. Standard input keeps them in the caller's memory and pipe.
- **Exit 1 when a find and a failed pass come together.** Rejected: a failed pass cannot be trusted in either direction, so the report is `failed` with its finds listed.
- **A JSON report on standard output.** Not taken: the lines read like `tooling/sweeps/secrets.mjs`' output, and an in-process caller already has the report object.

## Revisit trigger

- T97c.1's census, or LV-05's legs, need a sink form not given here, such as a stream or a directory.
- A secret is found in a sink in an encoding that these forms miss.
- T3's pattern set or fingerprint form changes, or T72's `storeFiles` or `scanStoreFiles` changes.
- A C1 slice makes Host reachable, so its sink is seeded by a real path.
