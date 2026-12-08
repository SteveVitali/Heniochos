# T94n.6a: the drafter's notes

Drafted from T94n.6's final notes § 12 under this insert's START (`_coordinator/2026-12-07-T94n.6a-drafter-start.txt`, SHA256 `11c2b2993db71a1906dd9db8a21452a364529645a988e9d7eef97cf5207da08f`). It was revised at T94n.6's close under ruling 3 for T94n.6a, starting from the review-1-applied drafts (`r1-applied/`). Round 1 read the repository at 92d070a5 and bd0d688a. This revision read it only at be20d9a3bc75706764d6d95d6be15067dc80f33b, T94n.6's close, where T94n.5a, T94n.5b and T94n.6 have landed. So every stub tag is dropped, and each claim they marked is now checked against the code and the ADRs.

## 1. Inputs, each re-hashed equal before reading

| input | SHA256 |
|---|---|
| START | `11c2b299…7da08f` |
| ruling 2 for T94n.6a (review 1 applied) | `c53dad4f…375ccd` |
| ruling 3 for T94n.6a (this revision) | `a0d952b7…696b5e` |
| review 1 for T94n.6a | `a586e2b5…3a320a` |
| `r1-applied/` contract, ledger-lines, notes (the working files the same bytes) | `7ced3d8b…54015f`, `e7e4b94d…445215`, `781fd224…bc9c99` |
| T94n.6 final contract | `edd14155…1a793d` |
| T94n.6 final ledger-lines | `42a1c55e…c76bad` |
| T94n.6 final notes (§ 12 the scope) | `c59a47f7…359a09` |
| T94n.6 r1-applied contract (the whole) | `bd4d9711…eaa45c` (ruling 2's figure) |
| T94n.6 r1-applied ledger-lines, notes | `bf5b6bc7…63d353`, `1a4fc624…38f460` |
| T94n.6 reviews 1 and 2 | `ded95165…2ccb03`, `1003f5a3…165403` |
| rulings 1 to 5 for T94n.6 | `39eaa688…260660`, `f2531a9a…ab5f72`, `9918503e…be9153`, `2453f9df…815d60`, `640e2c3f…498ab9` |
| chain notes at 92d070a5 (round 1) | `97f7b47d…28ca9f` |
| accepted-warnings (87 lines) | `9f6c9417…938fa9` |
| the spec at be20d9a3 | `116c9cc4…cafb36`, the manifest's pin, so its line anchors hold |

Round 1's stubs of T94n.5a and T94n.5b are superseded by their landed contracts and code. This revision read none of them again.

## 2. The re-anchor at be20d9a3

Each anchor the contract cites was re-read at be20d9a3, one file at a time.
- **Moved:**
  - `run-model.ts`: `RunCallsInputs` :72–97 to :74–108 (`writer` :80, `client` :82; T94n.6's `stored` :104–107); `requested` :276–309 to :287–331; `strict` :305 to :316; new, `request_not_stored` :325–328 and the two drafts :321, :330.
  - `composed-run.ts`: the `effects/replay` import :105 to :106; `runCalls` :673–689 to :702–720; `capabilities` :788–790 to :824–826; `capabilities_unknown` :1477–1484 to :1514–1522.
  - `run-context.ts`: `summary` :410–422 to :462–474; new, `assembled` :406–427 (holdings :420–425), `store` :268–286 (`content_ref_invalid` :283), `bind` :287–297 and `stored` :504.
  - `model-aisdk/src/index.ts`: `strict_not_applied` :273–277 to :277–281, after the kind's rename (:72).
  - `flow-support.ts`: `storeOf` :123–124 to :126–127.
  - `composed-exec-credential.test.ts`: its scan :65–76 to :66–76.
  - `live-safety.test.ts`: `TESTS` :182–250 to :182–262; T94n.6's entries :259–261.
- **Unchanged and confirmed:**
  - `replay.ts:270–282`, :291–303, :346–; `effects/package.json:3`, :14–16;
  - `transcript.ts:427`; `handles.ts:128`; `context/src/index.ts:35`, :56; `usage.ts:35–40`, :54–109; `assemble.ts:417–435`, :988–1001; `requests.ts:121–126`; `summariser.ts:223`;
  - `surface.ts:126`, :258, :374–403, :439–475;
  - `capabilities.ts:82–97`, :106, :121, :167, :177; `records.ts:6–8`, :108–144; `client.ts:398`, :523, :582;
  - `compaction.ts:172–194`;
  - `scan.ts:1–8`, :23, :46–81; `sqlite.ts:35`, :249–262; `content.ts:7–8`, :44; `layout.ts:80`; `custody.ts:367`; `secrets.ts:507–531`;
  - `report.mjs:8`, :503–525; `semver.mjs:37–58`, :188–192;
  - `composed-support.ts:78–79`, :109–112, :426, :493–501, :504–, :519; `composed-context.test.ts:174–195`, :229–232, :429–445; `composed-instructions.test.ts:44–45`, :51, :60; `composed-default-ask.test.ts:1`, :18, :156, :194–211; `reexports.test.ts:155–215`, :245–256; `census.ts:101–124`, :133–182; `census-world.ts:96–102`; `broker-support.ts:20`, :34–42; `composed-broker.test.ts:144–150`; `docs.test.ts:46`; `index.ts:35`, :63–71; `policy.json:2`.
- **New, from the landed cases:** `composed-script.test.ts` (:1, :24, :90–144, :147–246, :245) with `skill-support.ts` (:23, :24, :29–30, :191–195, :226–236); `composed-mcp-credential.test.ts` (:1, :32, :44, :127–223, :187–201, :228, :246); `contracts/src/generated/types.ts:7925–7943` (`AssemblySegment`); `assemble.ts:179–184` (`AssemblyArtifact`); `run-flow.ts:215–218` (`keyOf`).
- **The size does not move** with the re-anchor (§ 9).

## 3. Where T94n.6's final form departs from the whole

The whole (r1-applied) drafted the readers beside revision 2 in one ticket. T94n.6, as landed (ADR-355), changes what they sit on:

| the whole assumed | T94n.6 as landed | effect here |
|---|---|---|
| `contracts` 0.35.7, revision 2's pattern widened | `model-aisdk`'s kind renamed (`createAiSdkBackend`, :72); `contracts` 0.35.6 | the scanned records validate as they are; the warning runs through the renamed backend, whose `strict_not_applied` (:277–281) is unchanged |
| `sdk` 0.16.0 (T94n.5) → 0.16.1 | `sdk` 0.16.0, moved at T94n.5b (`mcp.presets`) and unmoved by T94n.6 | this ticket sizes 0.16.0 → 0.16.1 alone |
| the recorder's strict value in the recorder deliverable, with one `RunCallsInputs` member for both | strict left `{ requested: false, applied: false }` (`run-model.ts:316`; ADR-355 decision 4); its own member, `stored`, carries the references only | the strict value and its member are new here |
| the decision is T94n.4b's | T94n.4c's, in the hook (ADR-351); its digest the body sent's, now named by the flow fact (T94n.4b's note of 2026-12-08) | the scan's keyed slots read T94n.4c's decisions and the flow fact |
| appended scans to T94n.5's script and MCP cases, or its follow-on | T94n.5 split three ways (ruling 4 for T94n.5) | `composed-script.test.ts`:147 and `composed-mcp-credential.test.ts`:228; the follow-on clause is void |
| D-T54-4's reading in D-T94n.6-1 (reading 7) | D-T94n.6-1's reading 7 is the census oracle | D-T54-4's reading is D-T94n.6a-1's (reading 1) |
| `TESTS` after T94n.5's last | after T94n.6's last (:261) | after `composed-recorded-request-mutant.test.ts` |
| one ADR (ADR-351 expected) | ADR-355 for T94n.6 | ADR-356 here |
| "`@heniochos/effects/replay`, which no `sdk` file imports yet" | unchanged by T94n.6 | wrong: `composed-run.ts:106` imports `createResumer` from it, and `index.ts:35` re-exports it; corrected |
| refs keyed by their JSON text | `keyOf` reads a ref through `canonicalize` (`run-flow.ts:215–218`; ADR-355 decision 6) | no form here keys or compares a ref by its text (§ 5, choice 12) |

## 4. The seams with T94n.6, as landed

- **What this ticket needs from T94n.6,** each confirmed at be20d9a3:
  - revision 2 on every composed call, main and summariser: `stored` is bound (`composed-run.ts:719`), so each record is `requestedAssemblyDraft`'s (`run-model.ts:330`), with its stored `assembly`, whose `allowedTools` the narrowing reads (`requests.ts:125`; `assemble.ts:988`, :1000);
  - the summariser's revision-2 record (the usage half);
  - the rename (the scan's records validate).
- **What it changes of T94n.6's:** nothing. The strict value replaces the hard-coded one in the input both drafts take; `stored` is untouched.
- **The nudge's holdings.** The kernel calls `plane.summary` before every summariser call, the first and each nudge (`compaction.ts:178–191`). `summary` (`run-context.ts:462–474`) runs `assembled`, which sets the plane's `latest` (:420–425), and the call's `bind` stages its manifest and assembly from it (:287–297). So the nudge's call has its own holdings. If the recorder still refuses it `request_not_stored` (`run-model.ts:325–328`), the worker stops (deliverable 1).
- **The summariser's request** is rebuilt with no tools and no `tool_choice` (ADR-355). The usage half reads only purpose, usage and cost. The strict check reads `requested: false` from it and narrows the surface to `[]`, so `asked` is empty and the state is `consistent` (`surface.ts:457–460`).
- **`sdk`'s version** is 0.16.0 at be20d9a3 (`sdk/package.json:3`), and FIX.0 moves no package.

## 5. Choices

1. **`content` is required on the export's deps.** `InspectDeps.content` is optional, but the strict check reads each request's stored assembly, a structural blob, to narrow it. Without it the summariser would read `strict_not_requested`. Requiring the read does not force content into the view: `inspect`'s own `content` option still decides that.
2. **The checkpoint is the read side end to end** (193), not § 12's proposal (127, the `src` and the views case). § 12's would land the strict value without its only case if the rest moved at a stop: the thing ruling 4, point 2 moved it here to avoid.
3. **AC2's own-run and no-secret check** (about 30) is new against § 12. The START asks a case that fails without each security check. The two-run view with its own-canary control and its other-run mutant is that case for "reads only the run's own records". The second run makes one more call (ruling 2 for T94n.6a). The key and `kek-file` canaries over the serialized view cover "never prints a secret".
4. **The export's two lists** (`policy.json`'s `asyncExports`, `reexports.test.ts`' `ASSEMBLY`) are named as deliverable 5's changes. Without them `pnpm api` fails `async-export-undeclared` (`report.mjs:519–520`) and the export-class case fails (`reexports.test.ts:247–248`).
5. **The guards for a support file.** `scan-support.ts` loads no guard, as no landed support file does. It is imported by `./loopback.js` cases (T94n.4a's, T94n.5b's) and `./no-network.js` cases (T94n.5a's, this ticket's), and a guard of its own would conflict with one of them.
6. **The skill's frontmatter is not a canary** in the appended scan of T94n.5a's case. Only the `SKILL.md` body (`BODY`) and the script's output (`OUT`) are: the skills index offers `name` and `description` to the model, and where they rest is D-T94k.2-1's owner question (REC.2 reading 5).
7. **Canary encodings.** UTF-8 for text; raw, lowercase hex and base64 for the `kek-file` key's bytes; the bare hex of each body's plain SHA-256 (it matches both `sha256:<hex>` and a bare form). ADR-244 searches only what the caller gives.
8. **The decisions' count.** The keyed-decision assertion is paired with a count equal to the request records', so it cannot pass over no decision.
9. **The resume rules** are not restated as binding: no case here stops or resumes.
10. **Text canaries hold nothing JSON escapes.** The record pass reads JSON text, where a newline or a quote is escaped, so a multi-line canary's UTF-8 bytes would not match a record holding it. Each text canary is one line with no quote, backslash or control character. The script's canary is the stand-in's output, `OUT` (`composed-script.test.ts:47`, held sealed in the result, :221), not its `echo` line (`skill-support.ts:194`): the script's bytes are never captured (`instructions/src/skills.ts:495–498`), so that line reaches no store.
11. **Two keyed slots for revision 2's storage** (ruling 3, point 2): each call's `flow.context.bound` `derived.content`, which now names the body sent, and each content-class segment's `chunk` in the stored assembly. The stored assembly is structural and plaintext by design, but it names refs and digests only (`types.ts:7925–7943`), so the blob pass reads it with no canary expected there. A plain digest of a content chunk there would be a REQ-RUN-208 finding that the body-digest canary cannot see.
12. **No form assumed `JSON.stringify` order** (ruling 3, point 2, ADR-355 decision 6). The views pass `context`'s folds, which key their own state. The strict check reads the `assembly` ref as recorded and parses the canonical JSON it names, reading `allowedTools` by key. The scan searches bytes, the keyed slots read digest prefixes, and AC2 matches entries by number, call, attempt and position. The contract adds one rule for the worker: a case that compares two refs does so through `canonicalize` or by digest.

## 6. The byte scan's controls and the appended cases

- **The case's controls:** the planted principal (file and record passes: the `runs` row holds it whole, `sqlite.ts:250`; the header record holds it) and a declared tool's description (blob pass: the surface's declarations artifact, `surface.ts:393`, stored as it is, `content.ts:44`). The three mutants (a pass over nothing) each miss a control.
- **The appended cases,** each by its landed file and title:

| case | contract | what the scan appends |
|---|---|---|
| `composed-default-ask.test.ts`, "mints the approved tunnel through stage B: the retry and the next command pass with no new decision, another port and a second run still ask" (:156), under `./loopback.js` | T94n.4a AC5 and AC7 | the record and blob passes beside its file scan (:200–211), `TOOL_KEY` and `KEY` as canaries, with `keys.db` scanned (neither leaves custody there), `principal-1` and a built-in tool's description as controls |
| `composed-script.test.ts`, "runs one decided skill.script effect at its skill's mount, and none before activation, denied, at the floor or on a changed mount" (:147), under `./no-network.js`; ADR-353 decision 7 | T94n.5a AC1, AC5 | beside its `leakedIn` file scan for `KEY` (:245), the record and blob passes and `keys.db`, with `KEY`, `BODY` (`skill-support.ts:24`) and the script's output `OUT` (:47) as canaries, `principal-1` (`live-support.ts:95`) as control; meets D-T94k.2-1's byte-scan clause |
| `composed-mcp-credential.test.ts`, "decides and checks the server's request for its start's effect before the binding is injected, never under the exec placement's token, and pushes and counts its placement in the turn" (:228), AC4's "Decided and injected" leg, under `./loopback.js`, over `brokerWorld`; ADR-354 | T94n.5b AC4, AC6 | beside its helper's file scan for both keys (`served`, :187–201), the record and blob passes and `keys.db`, with `KEY` and the injected `TOOL_KEY` as canaries (`credentialCensus` reads no value) |

- **Ruling 2's three fixes stand** as applied: the canaries for T94n.5b's leg (`TOOL_KEY` and `KEY`, as `served` already scans, :188), `keys.db` with its journal files in the file pass, and AC2's second run with one more call, its entries matched to the first run's own records.

## 7. Versions

| package | from | to | why |
|---|---|---|---|
| `sdk` | 0.16.0 | 0.16.1 | `export-added` (`semver.mjs:188–192`), a minor change, a patch bump in 0.x (`bumpSize` :37–58); `RunCallsInputs` internal; the parts opaque in its report |
| every other package | — | unmoved | no `src` change; `contracts` 0.35.6, `model` 0.8.0, `model-aisdk` 0.2.0, `effects` 0.6.0, `context` 0.8.0, `tools` 0.4.2, `ledger` 0.17.2, `authority` 0.11.1, `instructions` 0.3.1 |

No range moves: `sdk` already peers `context ^0.8.0`, `effects ^0.6.0`, `ledger ^0.17.0`, `model ^0.8.0`, `model-aisdk ^0.2.0` and `tools ^0.4.0` (`sdk/package.json:36–51`). No `pnpm-lock.yaml` line moves.

## 8. The rows

| row | at be20d9a3 (last notes) | at the insert | at the close | evidence |
|---|---|---|---|---|
| D-T52-7 | OPEN (2026-12-01 ×2) | note: T94n.6a, the export | DONE (date rule) | AC2 |
| D-T53-3 | OPEN (2026-12-01 ×2) | note: T94n.6a, the scan | DONE (date rule; ruling 3 for T94n.6, point 4) | AC4 |
| D-T54-4 | OPEN (2026-11-16; 2026-12-01 ×2) | note: T94n.6a | met-in-part note; OPEN for REC.2 (ruling 2 for T94n.6, point 3) | AC3; D-T94n.6a-1 reading 1 |
| D-T75-3 | OPEN (2026-11-20; 2026-12-01 ×2) | note: T94n.6a, the usage half | DONE (date rule) | AC1 |
| D-T94g.1-1 | OPEN (2026-12-02; T94n.6's insert note 2026-12-08 and its close note 2026-12-08T04:36:16Z: cut 2 met, cut 3 T94n.6a's) | note: cut 3 here | DONE (date rule) | AC1, with cut 2 at T94n.6's close |
| D-T94k.2-1 | OPEN (2026-12-02; REC.2's) | note: the appended scan bears on it | byte-scan clause met note; REC.2's | AC4's appended scan of T94n.5a's case |
| D-T94-1 | OPEN (2026-12-08 notes through T94n.6's close) | note: inserted | note: part landed | the ADR |
| D-T53-1 | OPEN (LV-07, T117) | none | none | ledger-lines § 7 |
| D-T44-8, D-T66-5 | DONE at T94n.6's close | none | none | — |
| D-T94n.6-1 | OPEN (opened at T94n.6's close, nine readings) | none | none | none repeated; reading 7 the census oracle, reading 2 bounding the narrowing |
| D-T94n.6a-1 | — | — | opened (kind D, REC.2) | the contract's six readings |

The date rule: a flip needs a UTC date the row does not carry, or a full `date -u +%FT%TZ` stamp it does not carry (chain notes, "Records"). The insert's notes are dated `<date>`, so a close on the insert's UTC date flips with its full close stamp. D-T94g.1-1 already carries 2026-12-08 and T94n.6's full stamp, so its flip needs the close's own full stamp or a later date.

## 9. The PHASE LOG line, and the size by file

- **The PHASE LOG `inserted` line** (ledger-lines § 3.2) is 1,693 bytes (UTF-8, newline excluded, with the placeholders as written). Filled at the insert (`<base>` 7 characters, `<chainTip>` `stevenvitali/heniochos-spec1-fix-0`, `<rounds>` 2, `<date>` 10) it is 1,715, and 1,716 with this run's `stevenvitali/heniochos-spec1-t94n-6`. Both are under 2 KiB. It grew 14 bytes against round 1 for "and before T95".
- **The size by file** (unchanged by the re-anchor; the two new keyed slots and the canary rule add a few lines within the case's 60 and the support's 40):

| file or group | earlier prices | at 2.1 times | at 2.8 times |
|---|---|---|---|
| `sdk/src/defaults/run-model.ts` (the strict value, the member) | 14 | 29 | 39 |
| `sdk/src/defaults/composed-run.ts` (the wiring) | 6 | 13 | 17 |
| the export's file and `sdk/src/index.ts` (with the narrowing) | 55 | 116 | 154 |
| `sdk/api/policy.json` and `test/reexports.test.ts` | 3 | 6 | 8 |
| the usage case | 60 | 126 | 168 |
| the views case and its mutant | 52 | 109 | 146 |
| own run and no secret, with its mutant | 30 | 63 | 84 |
| the strict check's cases and mutants | 63 | 132 | 176 |
| `test/scan-support.ts`, `composed-scan.test.ts` and the three mutants | 112 | 235 | 314 |
| the three appended scans | 18 | 38 | 50 |
| the version and `TESTS` | 6 | 13 | 17 |
| **total** | **419** | **880** | **1,173** |

- **The checkpoint:** the read side end to end, about 193 (about 540 at 2.8 times). The stop-past figure is 1,750 × 193 / 419, about 806.
- **The smallest move:** the usage half (60; 168 at 2.8 times). The next: the byte scan (130; 364).
- **No planned cut.** At 2.8 times the whole is about 1,173, under the read budget of about 1,750.

## 10. The census

- Its world binds `strictSchemas: false` (`census-world.ts:100`), so every census request still records `{ requested: false, applied: false }`. `checkNeeds` is reached only when a request is strict.
- Its oracles read kinds (`census.ts:101–124`); none reads `strict` or usage. D-T94n.6-1's reading 7 holds that the `assemble` oracle reads kinds only.
- `REGISTERED` (:133–182) already lists `lastSurface` with its call site (:181). The export's `inspect` and `checkStrictEcho` are a reader's calls, which no composed run makes; ruling 1 for T94n.6, point 3 gave the split no entry.
- No seam, component or stand-in changes, so it stays passing with no entry.

## 11. The validator run

- **Run once,** in tree mode over a fresh `git archive be20d9a3bc75706764d6d95d6be15067dc80f33b` copy (T94n.6's close) in the scratch directory. It ran with `TMPDIR`, a `mktemp` shim first on `PATH`, `--json` to a scratch path and `--now` from the clock, each flag its own word. There were no stubs, and FIX.0 was not placed: its contract is not drafted. The copy held:
  - this chain row directly after T94n.6's `95n` row, and this contract;
  - this Plan extensions line, the PHASE LOG line (`<base>` be20d9a, `<chainTip>` `stevenvitali/heniochos-spec1-t94n-6`), `nextTicket` T94n.6a and `updatedAt`;
  - the two amendment notes and the seven DEFERRALS notes, each placed once, with `<rounds>` 2.
- **Run at** 2026-12-08T05:05:28Z. The full-stamp placeholders took 2026-12-08T05:05:23Z (the Plan extensions lead, `updatedAt`, and the amendment notes' "line of"); every other `<date>` took 2026-12-08.
- **Result:** exit 0, no violations, 88 warnings. 87 are the accepted lines (`BUILD/tools/accepted-warnings.txt`, every one seen). The 88th is this draft's `reqindex` line, which matches ledger-lines § 6 exactly. There is no `ledger` line, since `nextTicket` T94n.6a is the lowest unlanded row there, and no other warning.
- The copy was deleted after the run, and the scratch directory after this note.

## 12. Points for the coordinator

1. **The place.** The chain row goes directly after FIX.0's, and the Plan extensions and PHASE LOG lines read "after FIX.0 and before T95". The notes read "(95n, after FIX.0; …)", as T94n.4c's read "after DOC.0". `<base>` and `<chainTip>` are FIX.0's close and `stevenvitali/heniochos-spec1-fix-0`, and CURRENT STATE expects `lastCompleted` FIX.0. The thirty-ninth run-time insert and ADR-356 are unchanged, and FIX.0 is named only where the contract depends on it: Depends on, Out of scope, and AC6's LV-11 line, where `scope-107.secret-scan` must pass or the worker stops.
2. **Three small additions** came from point 2's facts, each security evidence and within the size: the flow fact's and the stored assembly's keyed slots (choice 11); the one-line rule for text canaries (choice 10); and the rule on comparing refs (choice 12).
3. **D-T94n.6-1's reading 2** (tools narrowed after projection) bears on the strict check for main requests. Reading 4 of T94n.6a's row names it without repeating it.
4. **The checkpoint and price are unchanged:** 419 (880 at 2.1 times, 1,173 at 2.8 times), the checkpoint 193 (540), and the stop past about 806.
5. **ADR-302.** Decision 7 records the hard-coded `strict`, and its Revisit trigger names "a strict echo". ADR-356 states in its own header that it amends that decision (BM-ADR-01), as ADR-355 does for the `adapter.kind` gap. ADR-355's own Revisit trigger names this ticket's strict value too.
6. **D-T54-4's REC.2 row** is this ticket's own (D-T94n.6a-1, reading 1), not D-T94n.6-1.
