# ADR-040: API reports, the version-bump rule and the breaking-change classifier

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T6
- **Requirement ids:** REQ-DX-167, REQ-DX-160, REQ-DX-161, REQ-DX-168, REQ-POS-325, REQ-DX-129 (shared decision SD-155)
- **Spec:** §12.6 REQ-DX-160, -161, -167, -168; §9.6 REQ-POS-325; U1 Part U1-D V1, V2, V7, V8, V9 (U1:879–947); D-T2-7

## Context

Every public entry point needs a committed, machine-checked API report. CI must fail when a report changes without a recorded version bump of at least the implied size, and the classifier must treat every REQ-DX-161 case as breaking. U1 V9 names API Extractor "or an equivalent". No new dependency is admitted here, and the reports must see more than TypeScript signatures: closed vocabularies, event kinds, schema ids, safety defaults, satellites and Node lines. Changesets and trains are T111's.

## Decision

- **The reports.** `tooling/api/report.mjs` (`pnpm api`, `pnpm api:check`) uses the TypeScript checker, already a dev dependency. It covers every product package, meaning a workspace member that is a graph row, and writes three kinds of file under `api/`:
  - **`<entry>.api.json`, one per export-map entry.** The root entry's file is `index`; a subpath's uses its path with `-` for `/`. Each export records its kind and its declaration text, printed without comments and without `export`/`declare`. It also records a 16-hex digest of its JSDoc, its parsed `@deprecated` fields, `async: true` when a call returns a promise, and `leaks` (module references into TypeBox, zod, Effect and other effect systems, Node streams or emitters). Unexported declarations an export reaches are listed under `internal`. Each is keyed by name, qualified by file only where two share a name.
  - **`package.api.json`.** It holds the version, the graph row (part, kind, tier) and `engines.node`. It also lists the runtimes, the entries and the declared promise-returning exports. Further sections give the schema ids with file digests and the closed vocabularies: `enum` lists and string-`const` unions in each schema, by JSON pointer, plus the generated registry's value domains. The event kinds come with their payload versions. Last come the policy inputs.
  - **`policy.json`, hand-written.** It holds `asyncExports`, `runtimes`, `safetyDefaults` (each a value on a strictest-to-loosest ladder), `upcasters`, `migrations`, `apiVersions` and `releases`. Each key's shape is validated. An unknown key or a malformed value is a finding, and that key is dropped.
- **The report gate (`dx-167.api-reports`).** It fails on a missing report (a `contracts` subpath's is reported under REQ-DX-113), on drift from a regeneration, or on an orphan. Over the composed build, each packed artifact must carry its committed `api/` files byte for byte. Its packed `.d.ts` files must equal the ones the reports were generated from (REQ-POS-325: published with each release). `contracts` and the part template now list `api` in `files`.
- **REQ-DX-129 over the reports (`dx-129.public-signatures`).** It fails on any leak, on a promise-returning export the policy does not declare, and on a declared one that is no longer async. In `contracts` the only declared ones are `abortable` and `settleOnAbort`, both waiting on the caller's work.
- **The classifier (`tooling/api/semver.mjs`).** It sizes every difference between two report sets:
  - **major:** a removed export or entry point; a changed kind, text, async flag, leak set or reachable declaration; an export or entry point moved to another package; a removed closed-vocabulary value or event kind; a schema id's major changed or removed; a payload version dropped without an upcaster from it; a removed upcaster; a loosened or removed safety default; a removed satellite (charged to its part's core package); a dropped Node line or runtime; a retired `apiVersion`;
  - **minor:** an addition of any of these, a deprecation change, a tightened safety default, a payload version change with an upcaster, a schema body edited under the same id, a new runtime's conformance (REQ-DX-168);
  - **patch:** a documentation-only change.
- **Unconditional violations.** These fail whatever the bump:
  - dropping a Node line before its end of life (`tooling/matrix/node-lines.mjs` POLICY; a line with no recorded date is never past it);
  - removing a deprecated export before its removal date;
  - from 1.0, removing a stable export that was never deprecated (REQ-POS-325, V7);
  - retiring an `apiVersion` early.
- **The bump rule (`dx-160.semver-gate`).** Each package's recorded bump, its report's version before and after, must be at least its largest change. A decrease fails. A new package needs none. In 0.x the minor is the breaking position (V7): `0.y` to `0.(y+1)` is major-sized, and a patch bump is minor-sized, which covers additions and documentation. The "before" is the reports committed at a git ref: `node tooling/api/semver.mjs --base <ref>`, `pnpm lv11 --api-base <ref>`, with HEAD as the default. So a worker's pre-commit LV-11 run gates its own working-tree change.
- **The stability policy every part's public seam package follows (REQ-POS-325).** Breaking changes only in a major. A dated deprecation before a stable member is removed (from 1.0). A committed, machine-checked report packed with each release.

## Consequences

- From this commit, a ticket that changes a package's public surface regenerates its reports (`pnpm api`) and bumps that package's version by the implied size, or LV-11 fails. For `contracts` at 0.0.x, an addition needs at least 0.0.(z+1), and a break 0.(y+1).0. ADR-016's runtime major check keys on the semver major, which stays 0 through 0.x. Its own revisit trigger fires here: this ticket defines 0.x's breaking position as the minor. The compatibility consequence for `requireContractsMajor` and the `^0` peer range is recorded as a handoff (D-T6-2).
- The reports carry closed vocabularies and kinds, so the `contracts` root report pair is large (`package.api.json` lists 555 kinds). They are generated and gated, never hand-edited.
- A same-id schema body edit is sized minor by digest. V5 says an incompatible edit takes a new major. The classifier does not prove compatibility; the schema diff is the review artifact.
- With the default base, an LV-11 run on a clean checkout compares HEAD with itself and passes with `changes: 0`, which its details record. A gate run supplies `--api-base` (the previous gate's tip or the last release).

## Alternatives considered

- API Extractor: a new dependency under the release-age floor and an ask-first boundary, and it sees only TypeScript surfaces, not vocabularies, kinds or safety defaults.
- Comparing against a committed "released" copy of every report: it doubles the files. The git ref gives the same comparison and leaves the release baseline to T111/T112.
- Treating any same-id schema change as major: every additive optional field would force a package major, against V5's minor-for-additive rule.

## Revisit trigger

T111's changesets become the recorded-bump source, or T112's release evidence supplies the release baseline. Another revisit trigger is a schema-compatibility checker landing. A third is `contracts` reaching 1.0.0.
