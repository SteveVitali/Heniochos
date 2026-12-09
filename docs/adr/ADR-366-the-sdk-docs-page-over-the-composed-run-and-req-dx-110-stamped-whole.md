# ADR-366: The `sdk` docs page over the composed run, and REQ-DX-110 stamped whole

- **Status:** Accepted
- **Date:** 2026-12-09
- **Ticket:** T94o.1
- **Requirement ids:** stamped whole: REQ-DX-110 (spec :4472), whose last part is this page; each insert's part is named in decision 7 with its ADR. It stays indexed to T94 in the manifest's generated index. Bound, not stamped: REQ-DX-305 and REQ-DX-303 (T93's, the page's earlier parts), REQ-ARCH-109 (the glossary), and each REQ id a claims row names, at its own layer.
- **Spec:** REQ-DX-110; REQ-DX-305 and REQ-DX-303 (bound). Cites, never amends: ADR-294 (decisions 9 and 11), ADR-296 to ADR-365 and ADR-350.
- **The consumers that are this ticket** (none of these records takes a note, BM-ADR-01): every consumer line in ADR-296 to ADR-365 that names "T94o" or "T94o.1" for the docs page or the closes; DOC.0's note that the root README links the page by path (ADR-350), which holds since the page does not move.
- **Consumers:** T95, whose onboarding links the page's sections and starts a composed run as the run snippet does; T101 and T121, which run D-T94o.1-1, REQ-DX-110's LV-01 leg over the composed run (GATE-LIVE-0's three gate cases, then GATE-LIVE-1's all cases); DOC.3 and DOC.4, whose generated package header and docs site meet this page; REC.2, for the readings in decision 9.

## Context

T94 to T94o landed `sdk`'s re-export surface and its running composition as parts of REQ-DX-110, each insert with its ADR. T93a's page (ADR-294 decision 9) described the definitions only. Its claims table named the owed legs by ticket id and the layer words by their build-memory rule. DOC.0 (ADR-350) made the repository public-facing and set the rules package READMEs follow. T94's routing row, D-T94-1, held every moved item until the family's closes. This ticket completes the page and makes those closes.

The rulings that set this unit, each a gitignored coordinator file in the main checkout under `docs/planning/work/_coordinator/`:
- T94o's drafter START (`2026-12-08-T94o-drafter-start.txt`, SHA256 `f6f97c36a653383f010414cb5a2524c0bc1345a99e2b43efa46762fa48e7f058`): ruling 1, the page and its public-text rules; ruling 2, the prices; ruling 3, the split of T94o into the code and this ticket; ruling 5, the closes;
- rulings 1 to 5 for T94o (`2026-12-08-T94o-ruling-1.txt` `ed090c4c3bdcfea3fa81e2d92d069fa42832bb20d8266a6865561a9aad1ca7a1`; `2026-12-08-T94o-ruling-2.txt` `f16b22fa067279bfb2599f2ca214c3f71562849380cb4257846b43c832129023`; `2026-12-09-T94o-ruling-3.txt` `7565e82dd70d66e62c4fb75b1ba5f80adf25887e19b75a9f62f15b565fcbb444`; `2026-12-09-T94o-ruling-4.txt` `c04f02117b03cbff7f5324be69d3c2ee48775a58fd235c3ef31aa403ded09b53`; `2026-12-09-T94o-ruling-5.txt` `043881ea97c71f14b0088ccc534a20cbce86ed38fa661d681822ad9c95b2d0e5`): the D-T79-6 and D-T84-5 flips (ruling 1, point 7), D-T49-4's coordinator note (ruling 1, point 6) and its flip here (ruling 2, point 5(a)), the disclosure gate's terms (ruling 3, point 3);
- ruling 2 for the T94n split (`2026-12-02-T94n-split-ruling-2.txt`, `c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c`), with `plan-r2.md`: this unit;
- the operator's decision 5, addendum 21, item 32, in `2026-11-20-operator-decisions.txt` (`5d44199c215bf30650b34b3b2e0c6f8639338f9c714596ba3538859905537797`), verbatim: `32. Data erasure and retention by user sessions (LV-08): "Accept as later phase (Recommended)". The option read: "Record the two checks as later-phase (C1) items in the gate readout, in your words, with a follow-up row. The refusals shipped so far stay as they are."`

The page names none of them.

## Decision

1. **The page's form.** `packages/sdk/README.md` keeps T93a's sections (README:7–228) byte-unchanged and the neutral phrase (:5). The scope paragraph (:3) is rewritten to the package's present contents. Nine sections follow "Compiling the definition", in the contract's order, with these headings (the points left to the worker): "What the package exports", "The composition", "A composed run", "Resume", "Containment, egress and credentials", "Verification on a composed run", "Records, data and export", "The eval path and the census", and "Starting a composed run". Each section is a short list of bold-led sentences, each sentence or short run of sentences sharing evidence with one claims row.
2. **The lists, read from the exports.** The docs test holds each:
   - every entry of `api/index.api.json`: a namespace as a table row with its entry point (`| \`name\` | \`from\` |`), and every named export in a code span on the section's group lines. The check runs both ways: a group line that names something the report does not export fails too. This goes past the contract's namespaces, so a new named export fails the test until the page names it;
   - every `AUTHORITY_PLACEMENTS` entry as a row `| \`component\` | process |` in "The composition", the third column in the page's words (the table's `basis` strings carry spec source ids, which the page does not show);
   - every `REGISTERED` entry of `test/census.ts` on its module's line (`` - `@heniochos/<part>`: `` … `` `entry` ``) in "A composed run".

   The names the prose shows outside the export list join `SURFACE` (sixteen), each checked against the API report.
3. **The claims.** Every row names `engineered` or `fixture-verified`; a real-backend case is `fixture-verified` and its row says "on the real macOS backend". Every row cites at least one tracked path, or an ADR by number for an `engineered` row. A path under `tooling/` or `packages/` resolves from the repository's root, any other from the package. The test checks that each path exists in the tree; the run ledger records `git ls-files` over every cited path at the close. The owed cell is "nothing live" or legs of the form "REQ-… [and REQ-…] on LV-nn", joined by "; ", and `LEGS` holds every leg owed (twenty-two REQ ids and nine LV ids). The landed rows keep their claim, layer and evidence; their owed cells lose the ticket ids. The intro defines the two layer words in plain terms and drops the build-memory rule id.
4. **The public text.** The docs test refuses, on the whole page:
   - a ticket id (`T…`, the tail forms included), a `DOC.`, `REC.`, `CAP.` or `FIX.` id, a HUMAN marker, a gate id, a shared-decision id, a deferral id, a Q id, a build-memory rule id;
   - "coordinator", "ruling", "ticket" and "worker", whole words. "The erase coordinator", `engine-governance`'s module, is written "erasure" on the page;
   - a link that leaves the package: a scheme, an absolute path, a climb, or `docs/build/`.

   The spec tier code (`C0`) stays out of the new text, though T93a's sections carry it and the test does not refuse it. The spec program's source ids T93a's data carries (`U2:169`, `K1 §5.11`, `L7`, `X4`, `OBS-K1-004`, the `AD-U2-0n` records) match none of these patterns. The glossary lint, the published-text scan and `front-door.test.mjs` pass with the page. "User session" would trip the glossary's `bare-session` rule, so the data sentence says "no auth session the host opens".
5. **The disclosure gate and the data claims, in present terms.** The disclosure gate is stated as ruling 3, point 3 gives it: a plaintext `content/export` by the owning principal, of one run, is delivered for a held run and an unheld one alike; governance's content-bearing export stays refused on the composed engine; a composed run's `compose.plan.bound` names the plan document in the shared, unowned `plans` scope; `drain` revokes every live disclosure and latches. No "refused until" wording, and no refusal that is gone. The data claims follow decision 5: no user may erase data or change retention through the composition, and such a request is refused (ADR-325 decision 5, ADR-334 decision 3); restoring into a fresh installation and an authorized override are later work, an `engineered` row citing this ADR. Nothing of LV-08 is claimed; REQ-PLAT-530 on LV-08 is owed.
6. **The run snippet.** `test/run.snippet.ts` exports `startReferenceRun(fixtures)`: it builds the composition with `createLiveCoreComposition`, starts it, starts the reference coding run through `startComposedRun`, returns the run's exit and drains the composition in a `finally`. Its fixtures (`RunFixtures`: the configuration, the composition's deps with the host port and transport, the profile, the model, the request less its definition, the run's deps less the composition and host, the run's sandbox and the drain's deadline) are its parameter. The sandbox is a fixture because the composition's own `sandbox` field runs real `/usr/bin/sandbox-exec`, which the docs test must not. The docs test builds the composed world from `live-support`'s `world` and `composed-support`'s `requestOf`, `depsOf` (over a `{ w }`-only stand-in, since only its sandbox closure and its run members are used), `seamsFor`, `backend`, `exchange` and `install`, with `model`'s `replayExchanges` under the route base. The run completes `{ required: true, status: "passed" }`. The page shows the file as it is.
7. **REQ-DX-110, stamped whole.** Its parts, by insert, each with its ADRs: T94 (ADR-296); T94a (ADR-297, ADR-298); T94b (ADR-299); T94c (ADR-300, ADR-301); T94d (ADR-302, ADR-303); T94e (ADR-304, ADR-305); T94f (ADR-306 to ADR-308); T94g (ADR-309); T94g.1 (ADR-310); T94h (ADR-311, ADR-312); T94i (ADR-313 to ADR-315); T94j (ADR-316, ADR-317); T94j.1 (ADR-318); T94k (ADR-319); T94k.1 (ADR-320, ADR-321); T94k.2 (ADR-322); T94k.3 (ADR-323; its bounds ADR-327, at T94l.1); T94l (ADR-324, ADR-325); T94l.1 (ADR-326); T94m (ADR-328); T94m.1 (ADR-329); T94m.2 (ADR-330, ADR-331; ADR-332 and ADR-333 are bounds); T94m.3 (ADR-334); T94n (ADR-335); T94n.1 (ADR-336); T94n.1a (ADR-337); T94n.1b (ADR-338); T94n.2 (ADR-339); T94n.2a (ADR-340; ADR-341 is a bound); T94n.2b (ADR-342; ADR-343 and ADR-344 are kit ADRs); T94n.3 (ADR-345); T94n.4 (ADR-346, ADR-347); T94n.4a (ADR-348); T94n.4b (ADR-349); T94n.4c (ADR-351); T94n.5 (ADR-352); T94n.5a (ADR-353); T94n.5b (ADR-354); T94n.6 (ADR-355); T94n.6a (ADR-356); T94n.7 (ADR-357); T94n.7a (ADR-358); T94n.8 (ADR-359); T94n.8a (ADR-362); T94n.9 (ADR-363); T94n.9a (ADR-364); T94o (ADR-365); T94o.1 (this ADR). DOC.0 (ADR-350), FIX.0, FIX.1 (ADR-360) and FIX.2 (ADR-361) are not parts; the page states FIX.1's and FIX.2's protections, with their legs owed.
8. **The accounting table, the flips and the leg row.** The table below has one row per moved item across T94 and T94a to T94o, each row re-read in full at this close. Its routing is D-T94-1's own text and notes. Each landing gives the insert and its close commit (`git log`); BUILD_INDEX's PR column reads "stacked (opened by the coordinator at landing)" for every insert, so the close commit names it. Every item has a landing insert or a successor row, so D-T94-1 flips DONE. D-T81-4, D-T82-4, D-T79-6, D-T84-5 and D-T49-4 flip DONE as the contract gives them; D-T49-4's clauses each have their landing: T61's half (its note of 2026-11-18), T64a's kernel half (2026-11-19), T94c's composition clause (2026-11-30), the composed case under the macOS backend's real probe at T94d (ADR-302, ADR-303; `tooling/test/sdk-composed-macos.test.mjs`, the run admitted with every custody target unreachable, and a `none` probe refused at admission with no command), and the egress clause at T94o (ADR-365; its close note). D-T94o.1-1 (kind V) opens for REQ-DX-110's LV-01 leg over the composed run; D-T94-2 takes a note naming it, its own scope unchanged. The test files the table's landings rest on, the row's fixture-layer evidence, are those the page's claims rows cite by tracked path (decision 3), each part's file as its ADR names it.

   | item (D-T94-1's routing) | landing inserts (close commit) | row's state at this close | the remainder's owner |
   |---|---|---|---|
   | D3, the sidecar entry and placement table (T94a) | T94a (`a671c8a7`; ADR-297) | no row | none |
   | D4, the policy-file reader (T94a) | T94a (`a671c8a7`; ADR-298) | no row | none |
   | D-T32-5, the custody report record (T94a, moved to T94e) | T94e (`c533fbad`; ADR-304) | DONE 2026-11-30 | none |
   | D-T59-5, its hosting and bindings halves (T94a, T94c) | T94a (`a671c8a7`), T94c (`1eb12970`), T94j.1 (`dc386329`), T94n.3 (`04c139b3`), T94n.8a (`c70423f1`), T94n.9 (`8b42d439`), T94n.9a (`2e20d254`) | OPEN; last note 2026-12-09T06:45:52Z (T94n.9a) | T97 (`BROKER_CASES`) |
   | D2, the assembly and the fields (T94b) | T94b (`0d25cefb`; ADR-299) | no row | none |
   | D-T85-3, the production host port (T94b) | T94b (`0d25cefb`), T94h (`4da5456f`; ADR-311) | DONE 2026-12-01 | none (its `verify` clause is D-T94h-2) |
   | D-T61-4, the macOS backend wiring (T94b) | T94n.3 (`04c139b3`; ADR-345) | DONE 2026-12-07 | none |
   | SD-164's assembly half and the implementation digests (T94b) | T94b (`0d25cefb`; ADR-299) | no row | none |
   | the instance-bearing producers, REQ-RUN-216 (T94c) | T94c (`1eb12970`; ADR-300, ADR-301) | no row | none |
   | D-T46-7 (T94c) | T94c (`1eb12970`; ADR-301) | DONE 2026-11-30 | none |
   | D-T87a-6 (T94c) | T94d (`ea57d217`), T94f (`75d752a1`) | DONE | none |
   | D-T89-5 (T94c) | T94c (`1eb12970`), T94n.8a (`c70423f1`; ADR-362) | DONE 2026-12-09T01:41:49Z | none |
   | D-T89a-4 (T94c) | T94n.8 (`104ff4a4`; ADR-359), T94o (`171d4b04`; ADR-365) | OPEN; last note 2026-12-09T10:54:13Z (T94o) | T100 (its half) |
   | D-T90a-2 (T94c) | T94d (`ea57d217`), T94f (`75d752a1`) | DONE | none |
   | D-T49-4 (T94c) | T61, T64a, T94c (`1eb12970`), T94d (`ea57d217`; ADR-302, ADR-303), T94o (`171d4b04`; ADR-365) | flipped DONE at this close | none |
   | D-T64a-1 (T94c) | T94n.3 (`04c139b3`) | DONE 2026-12-07 | none |
   | D-T68-5 (T94c) | T94d (`ea57d217`), T94n.7a (`b3f657e3`; ADR-358) | DONE 2026-12-08 | none |
   | D-T69-5 (T94c) | T94n.1 (`6dfed3e0`; ADR-336) | DONE 2026-12-04 | none |
   | D-T69-6 (T94c) | T94d (`ea57d217`; ADR-302) | OPEN; last note 2026-11-30 (T94d) | REC.2 (two readings) and T105 (LV-10's INJ-10l) |
   | D-T90b-5 (T94c) | T94d (`ea57d217`) | DONE 2026-11-30 | none |
   | D-T36-6 (T94c) | T94e (`c533fbad`), T94f (`75d752a1`) | OPEN; last note 2026-12-01 (T94f) | REC.2 (the joint-commit reading, D-T94e-1) |
   | D-T77a-1 (T94c) | T94n.1 (`6dfed3e0`) | DONE 2026-12-04 | none |
   | D-T48-3's start and takeover clauses (T94c, T94f) | T94c (`1eb12970`), T94n (`ff102b53`; ADR-335) | OPEN; last note 2026-12-03 (T94n) | REC.2 (D-T94n-2) |
   | D-T44-8 (T94d) | T94n.6 (`be20d9a3`; ADR-355) | DONE 2026-12-08 | none |
   | D-T78-4 (T94d) | T94n.2b (`49c4040c`) | DONE 2026-12-05 | none |
   | D-T84-5's gate (T94d) and ports (T94f) | T94f (`75d752a1`), T94m.3 (`cadf25dc`; ADR-334) | flipped DONE at this close | none |
   | D-T55-6, D-T57-5, D-T58-5, D-T62-4 and D-T65-5 (T94d) | T94j (`a3d72e22`; ADR-316, ADR-317) | DONE 2026-12-02 | none |
   | D-T56-5 (T94d) | T94c (`1eb12970`), T94f (`75d752a1`) | DONE | none |
   | D-T63-3 (T94d) | T94n.3 (`04c139b3`; ADR-345) | OPEN; last note 2026-12-07 (T94n.3) | REC.2 (the compensation routing) |
   | D-T66-5 (T94e) | T94k.2 (`a94a4c9c`), T94n.6 (`be20d9a3`) | DONE 2026-12-08 | none |
   | D-T67-3 (T94e) | T94k.1 (`3470521b`), T94k.2 (`a94a4c9c`), T94o (`171d4b04`) | DONE 2026-12-09T10:54:13Z | none |
   | D-T75-3 (T94e) | T94g.1 (`e1343082`), T94n.6a (`8e6180f5`; ADR-356) | DONE 2026-12-08 | none |
   | D-T76-3 (T94e) | T94 (`e97e0589`), T94g.1 (`e1343082`) | OPEN; last note 2026-12-01 (T94g.1) | T95 (its compile) |
   | D-T52-7 and D-T53-3 (T94e) | T94n.6a (`8e6180f5`; ADR-356) | DONE 2026-12-08 | none |
   | D-T54-4 (T94e) | T94n.6a (`8e6180f5`), met in part | OPEN; last note 2026-12-08 (T94n.6a) | REC.2 (D-T94n.6a-1, reading 1) |
   | D-T80-5 (T94e) | T94k.1 (`3470521b`), T94k.2 (`a94a4c9c`), T94o (`171d4b04`) | DONE 2026-12-09T10:54:13Z | none |
   | D-T81-4 (T94e) | T94k.2 (`a94a4c9c`) | flipped DONE at this close | none |
   | D-T81-5 (T94e) | T94n.5a (`5fa90da2`; ADR-353) | DONE 2026-12-08 | none |
   | D-T82-4 (T94e) | T94k.1 (`3470521b`), T94k.2 (`a94a4c9c`), T94n.5b (`aed11b1d`) | flipped DONE at this close | none |
   | D-T77-4 (T94f) | T94n.3 (`04c139b3`), T94n.7 (`cc094cfa`; ADR-357) | DONE 2026-12-08 | none |
   | D-T79-6 (T94f) | T94l (`a4cf3c45`) | flipped DONE at this close | none |
   | D-T79-7 (T94f) | T94l (`a4cf3c45`) | DONE 2026-12-02 | none |
   | D-T79-8 (T94f) | T94l (`a4cf3c45`), T94l.1 (`179c4f0b`), T94n.9 (`8b42d439`; ADR-363) | DONE 2026-12-09 | none |
   | D-T70-8 (T94f) | T94l.1 (`179c4f0b`), T94n.1 (`6dfed3e0`), T94n.9 (`8b42d439`; ADR-363) | DONE 2026-12-09 | none |
   | D-T71-6 and D-T83-3 (T94f) | T94l (`a4cf3c45`; ADR-325) | DONE 2026-12-02 | none |
   | D-T50-4 (T94f) | T94m.1 (`41e535a4`; ADR-329) and the coordinator | DONE 2026-12-07 | none |
   | D-T91-5, D-T92-3 and the `eval` field (T94g) | T94i (`4068eba3`, re-closed `45b4576f`; ADR-313) | OPEN | T100 (each row's own half) |
   | D6, the `sdk` S0 stage (T94g) | T94i (`4068eba3`; ADR-314) | no row | none |
   | D6, the docs page (T94g) | T94o.1 (this close) | no row | none |
   | D5, the census, REQ-DX-330 (T94g) | T94k.3 (`6d437872`; ADR-323), T94l.1 (`179c4f0b`; ADR-327) | D-T94-3 OPEN | T106 (LV-11), then T121 |
   | REQ-DX-110's close (T94g) | T94o.1 (this close) | stamped whole | D-T94o.1-1 (LV-01: T101, then T121) |
   | D-T94c-1, with D-T89-5's takeover clause | T94n.8a (`c70423f1`; ADR-362) | DONE 2026-12-09 | none |
   | the cut rows D-T94-4, D-T94f-2, D-T94j-1 and D-T94m.2-1 | T94c (`1eb12970`), T94n.3 (`04c139b3`), T94n.2b (`49c4040c`), T94n.1a (`31389276`) | DONE | none |
   | D-T94g.1-1 (T94g.1's cuts) | T94n.6a (`8e6180f5`; ADR-356) | DONE 2026-12-08 | none |
   | D-T94h-1 (T94h's cuts) | T94n.3 (`04c139b3`), T94n.7 (`cc094cfa`; ADR-357) | DONE 2026-12-08 | none |
   | D-T94h-2 (D-T85-3's `verify` clause) | successor row | OPEN | round 2's decomposition |
   | D-T94n.9-1, the model client's hang | T94o (`171d4b04`; ADR-365) | DONE 2026-12-09T10:54:13Z | none |
   | D-T94n-1 (T94n's readings) | reading (10) at T94n.9a (`2e20d254`; ADR-364) | OPEN | REC.2 (readings 1 to 9) |
   | the REC.2 rows D-T94k.2-1, D-T94n-2, D-T94n.1b-1, D-T94n.4c-1, D-T94n.5-1, D-T94n.6a-1, D-T94n.7-1, D-T94n.7a-1, D-T94n.8-1, D-T94n.8a-1, D-T94n.9-2, D-T94n.9a-1 and D-T94o-1 | successor rows | OPEN | REC.2 |
   | strong verification, routed by name (T94j.1 to T94o) | T94n.8 (`104ff4a4`; ADR-359), its mapping T94o (`171d4b04`; ADR-365) | under D-T89a-4 | T100 (D-T89a-4's half) |
   | `binding.trust`, routed by name (T94k.1 to T94o) | T94o (`171d4b04`; ADR-365) | under D-T80-5, DONE | none |
   | the budget notice, routed by name (T94k.2 to T94o) | T94o (`171d4b04`; ADR-365) | under D-T67-3, DONE | none |
   | the disclosure gate with the plaintext export, routed by name (T94l.1 to T94o) | T94n.9 (`8b42d439`; ADR-363), T94n.9a (`2e20d254`; ADR-364) | under D-T79-8 and D-T70-8, DONE | none |
   | the held-orchestrator case, routed by name (T94m to T94o) | T94n.9a (`2e20d254`; ADR-364) | under D-T59-5 | T97 (D-T59-5's `BROKER_CASES`) |

   **Differences from the provisional table** (read at T94n.9a's close, `2e20d254`): D-T80-5, D-T67-3 and D-T94n.9-1 were OPEN there and are DONE at T94o's close (2026-12-09T10:54:13Z); D-T89a-4 gained T94o's note; D-T49-4's last note is now the coordinator's of 2026-12-09T12:42:31Z, after T94o's egress note; D-T81-4, D-T82-4, D-T79-6, D-T84-5 and D-T94-2 each gained the coordinator's 2026-12-09 insert note; D-T94o-1 is new, a REC.2 successor row. No item lost its landing or its owner.
9. **The readings for REC.2.** None new. The run snippet takes its sandbox as a fixture (decision 6); on a host the composition's own `sandbox` field is the run's, which the real-backend cases exercise.

## Consequences

- A later export, placement or registered part fails the docs test until the page names it; so does a removed one that the page still names.
- The page carries no build-process id, so a reader of the published package meets spec ids only. The run ledger, not the page, maps each leg to its ticket.
- The claims table grows to one row per factual sentence, 71 new rows beside T93a's six.
- The run snippet is a second public example of the composition's assembly; a change to `startComposedRun`'s or `createLiveCoreComposition`'s signature breaks it in typecheck and in the docs test.
- REQ-DX-110's fixture-layer parts are complete; its LV-01 leg is D-T94o.1-1.

## Alternatives considered

- **The namespaces only, as the contract's minimum.** Rejected: the named exports are the page's surface too, and a two-way check costs a few lines.
- **The snippet over `composed-support`'s `composed()`.** Rejected: that helper builds the composition itself, so the page would not show `createLiveCoreComposition`.
- **The composition's own sandbox in the snippet.** Rejected for the test: it runs real `/usr/bin/sandbox-exec`, which the docs test must not; the field is shown in the snippet's `RunFixtures` comment.
- **Tracked-ness by `git ls-files` inside the test.** Rejected: a test that spawns `git` reads the host beyond its tree, and a packed tarball has no repository; the close records `git ls-files` over every cited path instead.
- **The ticket ids kept in the owed column.** Rejected by DOC.0's rule: the spec's REQ and LV ids are public, and the build's ticket ids are not.

## Revisit trigger

Reopen when a part's public export, placement or registered entry changes in a way the page's lists cannot describe as rows; when a claim's layer rises above `fixture-verified` (a live leg runs), so the owed cell gives way to the live evidence; or when DOC.3's generated package header replaces the page's hand-written sections.
