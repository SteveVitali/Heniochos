# T94a drafter's notes: choices, the five answers and their evidence

Drafted 2026-11-28T19:45:35Z (`date -u`), from the repository at 747d98b (T93b's close). Every code line below is at that commit, read with `git show 747d98b:<path>`; none was read from the build worktree. T94 is building, so every T94 name is ruling 1's description, re-confirmed by the worker at T94's close.

## The inputs, re-hashed equal before reading

- START `docs/planning/work/_coordinator/2026-11-28-T94a-drafter-start.txt`: `491410ec…c065`.
- T94's plan check: `f4858ada…10b4`. T94's run-ledger plan: `f991536d…6160`. Ruling 1 for T94: `a9ba588a…91d0`.
- The spec at 747d98b: `116c9cc4…6cafb36`, the manifest's Identity pin.

## Points for the coordinator

These are the first draft's points, as returned. T94a's rulings 0 and 1 settle each, and the section "Revision 1" below records how. Where a point below says otherwise, the revision governs.

1. **D-T32-5's composed-run clause goes to T94c** (proposed move).
   - D-T32-5's how-to-verify starts "Every composed run records the custody report". There is no composed run until T94b assembles `LiveCoreComposition`, and the run's start is T94c's.
   - The record's producer is egress's `bind` (answer 3), and binding `bind` on a run is D-T59-5's bindings half, which ruling 1 gives to T94c.
   - So T94a states the record, its schema, its producer and a fixture run on the real SQLite store through the real sidecar. D-T32-5 takes a note and does not flip, and the "every composed run" clause is T94c's.
   - The alternative is to leave the whole row at T94a with a later note, but then T94a cannot close it.
2. **The custody record's form** (answer 3). I chose `secrets.bindings.bound` revision 2, which is additive, over the run's header group, which sizes breaking.
   - With revision 2 as first drafted, a run that binds no credential (a scoring run, or a run refused at admission) states no report. *Withdrawn in revision 1: revision 2 takes `bindings` at `minItems: 0`, so every composed run states it (T94a ruling 1, point 2).*
   - If the coordinator wants every run, scoring runs included, the header-group route is the one. It means a breaking `contracts` move (0.35.0, every peer range, as T64's 0.28.0 was) and a `ledger` header-group change. That breaks ruling 1's "an additive `contracts` source".
3. **The custody read lands in `keystore` src.** Ruling 1 does not name it, but S4:314 and D-T59-5's own note place it on the hosting side (answer 5). It needs:
   - one additive `keystore` export, a read that answers only inside the custody process;
   - ~~a widening of custody's secret-name grammar to admit `_`~~. *This was my misreading: `custody.ts:183`'s class `[A-Za-z0-9._~:-]` already holds `_` (review 1, item 1; T94a ruling 1, point 1). No grammar change.*

   If the coordinator would rather keep `keystore` src untouched in T94a, this item moves to T94c, and T94c then edits T94a's entry.
4. **The policy reader's reach.** It reads the operator and user files only, as T94's AC4 and OQ-21's question say.
   - D-T64a-1's composed cell reads "a widening layer read by the composition's policy-file reader (SD-200), refused" under T64 AC8's heading, "a workspace or project layer cannot widen".
   - A repository-layer file is a run's layer (`RunAdmission.layers`, `admit.ts:110–123, :370–378`), and `createAuthority` refuses it among the host's (`admit.ts:193–200`).
   - Two readings: (a) T94c's cell is met by a widening user file, which `resolvePolicy` refuses `widening_layer` whole (`policy.ts:582`, :760–772; the :640–672 I first cited is the preset branch); or (b) the same reader also reads a repository file when T94c or T95 passes one, for `RunAdmission.layers`. Reading (b) costs little if the reader's input is a list of layer and path pairs.
   - The contract keeps AC4's two host layers. The coordinator, or T94c's drafter, chooses between (a) and (b).
5. **An observation for T94c's drafter, not a proposal.** D-T59-5's bindings half includes restarting the broker on resume with `appended` from the ledger, which is a resume binding. T94d holds resume. Ruling 1 gives the whole bindings half to T94c, so I leave it there.

## The five answers

### 1. The sidecar: one child, both modules, one IPC channel

**The rule.**
- An executable entry outside `src/` (REQ-DX-120, as egress's `child/broker-child.mjs`) calls `serveCustody(process, …)` and `serveBroker(process, { secrets })` on the child's one IPC endpoint.
- A starter in `sdk`'s `src/defaults/` forks it with an empty environment, no argument, no `execArgv`, `serialization: 'advanced'` and standard streams ignored beside IPC.
- The orchestrator gives the same `ChildProcess` to `createKeystore({ custody: 'sidecar' }, { channel })` and to `connectBroker(channel, …)`.

**The evidence.**
- Both modules were built to share the channel. `ipc.ts:1–10` says frames "carry the `heniochos/keystore@1` tag, so the broker module can share the channel and each module ignores the other's". `isFrame` checks that tag (`ipc.ts:43–47`). The broker filters on `heniochos/egress-broker@1` (`broker.ts:71, :1071`), and so does its client (`client.ts:357`).
- `child/broker-child.mjs:5–6` says: "A composition's sidecar entry (T94) hosts `serveBroker` beside the custody module instead".
- ADR-140's Consequences: "T94's entry point calls `serveCustody(process)` beside the broker module". T32's chain notes: "`serveCustody` is the custody module for the custody+broker child over IPC".
- The spawn options are `startEgressBroker`'s (`client.ts:705–724`). Custody's roots arrive in the client's first frame (`ipc.ts:81–99`), never on argv or in the environment (T32's key-material rules).

**The basis.**
- S4:314: the broker "is a component of the `egress` part's sidecar process … It reads secrets from the `keystore` part … inside that process. The orchestrator talks to it over a control channel (an IPC channel to a forked child at C0) and never receives a secret value back".
- S4:890: "In compositions the keystore is served by the custody process (the same sidecar as the broker, §3.1)".
- REQ-SEC-418 (§7.2; S4:1407): the broker is a child process of the orchestrator, never on its event loop. When it is unavailable, there is no network and model routes fail typed, with no fallback.
- Also S4:699–703 (the IPC channel is the broker's lifeline; it uses only `node:` built-ins), REQ-SEC-521 (S2:1126) and S4 F17 (only a separate custody process keeps secrets and KEKs from admitted in-process code).

### 2. Killing it fails both ports closed; and the placement table

**Killing.** SIGKILL on the one child makes the orchestrator's `ChildProcess` emit `disconnect` and `exit`:
- keystore's `channelTransport` runs `gone()` on `disconnect`. Every pending and later call refuses `custody_unavailable`, and the port zero-fills held keys through `onGone` → `dropAll` (`ipc.ts:167–179`; `keystore.ts:290–305`). T32's case already holds this (`sidecar.test.ts:409–437`);
- egress's `connectBroker` runs `lost()` on `disconnect` and on `exit`. The handle reads `unavailable`, pending calls settle `egress_unavailable`, and a `crashed` lifecycle draft is committed (`client.ts:395–420`). T59's case holds it, listener refusing connections included (`egress/test/sidecar.test.ts:106–126`);
- inside the child, both servers close on `disconnect` (`ipc.ts:111–118`; `broker.ts:1085–1087`), and the broker closes its listener and connections (`broker.ts:1–6`). Placements have no network, since their only outbound rule is the broker hop (S4 §4.4).

One child is what makes "both" hold. There is no state in which one port answers and the other does not, short of a module fault inside the one process.

**The placement table** is definition data in `sdk` `src/defaults/`, one row per REQ-SEC-521 component: the decision point, the ledger store and writer, the budget guard, the broker, the keystore, and the parent's Spawner, which C0 has none of (zero spawns, T93). Each row names its process, the orchestrator or the sidecar. Its checks are tests:
- T59's two REQ-SEC-521 cases, over sdk's starter: a static plain-`fork` scan, and a run-time `ps` ancestry with no sandbox launcher (`egress/test/sidecar.test.ts:142–170`);
- `custodyDenials` (`authority/src/custody.ts:52`) over every profile `compileAuthority` produces per `PLACEMENT_KINDS` (`compile.ts:35`), with the sidecar's keystore and custody roots as protected roots;
- keystore's `custody_root_in_workload` refusal (`config.ts:133–150`; ADR-140).

Basis: S4:314, S4:890, REQ-SEC-418, REQ-SEC-521 and S3:543–550 (invariant 2: the ledger store, the keystore and every policy file outside every compiled sandbox profile). T94b re-checks the table against the assembled composition, and T94c runs the composed REQ-SEC-521 check (D-T59-5).

### 3. The custody report record (D-T32-5)

**The answer: `secrets.bindings.bound` revision 2, not a header-group record.**
- S4:1007: "Run headers carry `keystore.custody` (provider per key class, escrow profile, current epoch) inside S4's `secrets.bindings.bound` (§3.9)". ADR-212's Consequences: "The custody report that S4:1007 places inside `secrets.bindings.bound` is not in this body; T94 records it (D-T32-5's dated note), additively". D-T32-5's T60 note says the same.
- A record of its own kind is not open. `applyKindFields` refuses an entry whose kind is not registered (`generate.mjs:196–199`, `kind-unregistered`). The registry has no per-run custody kind: its `keystore.*` kinds are S4 §5.8's lifecycle facts, which D-T50-4 gives T94f. Appendix D.3's proposed spellings are ledger store kinds only.
- The header-group route is breaking.
  - The ledger's header group admits five kinds in a fixed order and "nothing else" (`header.ts:1–10, :31–37, :66–89`). So the report would ride on a member of `RunHeader`, carried on `ledger.run.created`, as `effectiveEnvelope` does.
  - T64 sized exactly that change breaking: `contracts` 0.28.0 and every peer range ("`RunHeader` and `run-created@1` gain the optional `effectiveEnvelope` and the semver check sized that as breaking"; chain notes, T64). It also edits `ledger`'s `headerGroup` and its pinned schema digest.
- Revision 2 is additive. T66 added `model.call.requested` revision 2 as a new body "because an inline record would have been a breaking contracts move", and `contracts` went to 0.29.2, additive (chain notes, T66). T65 added `kernel.retry.*` revision 2 the same way. `kind-fields.json` holds three kinds at versions `[1, 2]`, and the generator takes the largest bound across versions (`generate.mjs:180–262`).
- Editing revision 1 in place would change the exported `SecretsBindingsBoundBody` type, `signature-changed`, which sizes major (T93b's honest form; T64).

**The schema.** A new bounded `contracts` source holds the report: placement, provider per key class, escrow, KEK epoch, roots and the ledger-backup verdict. These are keystore's `CustodyReport` members (`custody.ts:98–110`).
- Its roots must be bounded. `ProtectedRootSchema`'s evidence array has `minItems: 1` and no `maxItems` (`sources/custody.ts:123–136`), and `body-unbounded` refuses an unbounded body (`generate.mjs:255–262`).
- Revision 2 is revision 1's members plus the report. The semver gate's likely verdict is additive (new exports, the T66 form), so `contracts` takes 0.34.1 and every peer range stays `^0.34.0`. If it sizes major, the worker stops (ruling 1, seam item 5).
- **A size risk.** Revision 1's bound is 50,926 B with 16 bindings (ADR-212; the bound must fit one 65,536-byte store record). *Corrected in revision 1:* `bound.mjs` counts six bytes per code point of a `maxLength` (:5, :208), so one root at the shared 4,096-character path bound costs 24,576 B, and two would bring revision 2 to about 100 KB (review 1, item 7). The contract now caps the report at two roots, each path capped as the ADR names, before any lower bindings cap.
- **A metadata reading.** The roots are inline paths under the member name `root`, which `CONTENT_FIELDS` does not list (`append.ts:90–104`). They are host-configured layout paths, structural by T56a's reading of policy-derived scopes. The ADR marks this for REC.2, since ADR-212 put a route's path prefix in a content slot.

**Its kind:** `secrets.bindings.bound`, owner `egress`, registered at X1r1 `canonical-event-registry.csv:4399`, with a version added.

**Its producer:** egress's `bind` (`client.ts:540–590`; the draft at `records.ts:81–82`), for the one-binding and the zero-binding record alike (revision 1 below). It takes the report through one additive client seam, which the composition binds to the content writer's keystore port's `custody()` (`keystore.ts:179–180, :657–658`). With no report, revision 1 is recorded as today. `egress` cannot import `keystore` (graph row 19), so the report crosses as `contracts` data, and the integrated test lives in `sdk`.

**Its group:** S4:491 says `secrets.bindings.bound` is in the header group, but the ledger's header group admits only its five kinds (`header.ts:66–89`), so `bind` commits in the run's next group. That is a REC.2 reading, and it is T94c's binding.

### 4. The policy-file reader (OQ-21; SD-200)

**The rule.**
- One exported function in `sdk` `src/defaults/`. It takes the files as layer and absolute-path pairs for `operator` and `user`, and the `YamlParser` seam injected (`compose/seams.ts:35–48`; a composition passes `documents-yaml`'s `createYamlParser`, `index.ts:95–119`).
- It parses `.json` by `JSON.parse` with no reviver, and `.yaml` or `.yml` through the seam. It bounds each file first, and treats a missing file as an absent layer (a REC.2 reading).
- It returns `PolicyLayerInput[]` (`policy.ts:528–531`) for `AuthorityConfig.policies` (`admit.ts:81–87`).

**The evidence that this is the composition's job and adds no rule.**
- `policy.ts:1–6`: "`parsePolicy` takes an already-parsed value (the compositions read the files, OQ-21 A; `authority` reads none)".
- OQ-21's answer in the manifest (`00_MANIFEST.md:3046–3047`): "The sdk and reference-agent compositions read the files, parse JSON (or YAML through the injected parser where present) and pass policy data to the authority factory". Ruling 13, C-D8 (`:3118`): T94 owns SD-200 and T95 consumes it.

**Precedence.**
- `createAuthority`'s `checkConfig` admits only operator and user layers and runs `parsePolicy` on each, refusing at `["policies", i, "document", …]` (`admit.ts:180–211`).
- `resolvePolicy` layers operator, user, definition, repository in a fixed order (`policy.ts:7–13, :37–41`).
- A user grant beyond the operator's grants is `widening_layer`, rejected whole (`policy.ts:582`, :760–772), and only with an operator layer present (:763–766).

**A malformed file.**
- The YAML seam's own codes (`YAML_REFUSAL_CODES`, `compose/vocabulary.ts:35–51`: tags, anchors, aliases, merge keys, several documents, bounds).
- `parsePolicy`'s codes through `createAuthority`: `policy_executable`, `policy_secret`, `policy_interpolation`, `policy_unknown_field`, `policy_too_large`, `policy_invalid` (`policy.ts:268–274`).
- The construction convention's codes (`factory.ts:49, :69`) for an unreadable file, an unknown suffix or a YAML file with no parser.

Each carries a non-empty path naming the layer, and no reason carries content (as the seam's doc requires, `compose/seams.ts:35–45`).

**The no-part-reads test.**
- T85's `fsCensus` form (`deployment/test/fakes.ts:170–205`, patching `node:fs` and syncing the built-in ESM exports) records what the reader opens: exactly the given files.
- The same census, with an environment trap, records nothing during `createAuthority` and `admit`.
- A source scan finds no `node:fs` import and no `process.env` in `packages/authority/src`.
- A stand-in that reads the file after the reader fails.

### 5. D-T59-5: the hosting half against the bindings half

**The line.** The hosting half is what runs inside the sidecar process and how it starts and dies. The bindings half is every dependency bound to a run or to budget.

**Hosting (T94a):**
- `serveBroker` beside `serveCustody` on one IPC channel (the row's first clause);
- the broker's in-child `deps.secrets` bound to custody's read inside that process. This is D-T59-5's T60 note, "the keystore has no method that returns a value to a caller, so the sidecar entry needs one inside that process only", and S4:314, "It reads secrets from the `keystore` part … inside that process";
- the spawn contract;
- the kill and lifeline semantics;
- the statement that no authority-bearing component is placed in a sandbox (the placement table), the last clause of the row's how-to-verify.

Evidence that the custody read is hosting: `BrokerDeps.secrets` is an in-child dep of `serveBroker` (`broker.ts:160–161`, "Custody's read of a bound secret in this process (T94 binds the keystore)"), so only the entry can bind it. `KeystoreSecrets` returns no value (`keystore.ts:103–118`), and custody's request switch has no read (`custody.ts:1198–1230`). T60's AC1 fixture binds a stand-in in the child (`secret-broker.child.mjs:21–27`).

**Bindings (T94c, by ruling 1):**
- `BrokerLeases` to budget's `LeaseBroker` over the lease log the guard grants into. This is in-child too (`broker.ts:137–146, :154`), but its log is the guard's (`budget/src/lease.ts:1–16, :199`), so it rides with D-T36-6 and D-T77a-1 in T94c. T94c extends the entry for it;
- `estimate`; `renew` to the guard and `interrupt` to the kernel's turn interrupt;
- the decider's `DecisionPoint`, `context`, `content` and `record`;
- `keyed` to the content writer's MAC, and `append` to the run's commit groups;
- the restart on resume with `appended`;
- T60's `compileBindings`, `bind`, `fingerprints`, `mint` and `revoke`, `brokeredHandle`, `admitCredentialHandle`, `content` and the reflection revocation;
- the composed REQ-SEC-521 check;
- D-T32-5's composed-run clause (point 1).

**Kit:** T97 runs `BROKER_CASES` and `SECRET_CASES`.

## The requirement index

Form A, as T85a, T87a, T89a, T90b, T92a and T93a used it.
- REQ-DX-110 stays indexed to T94, the `| REQ-DX-110 | T94 | impl |` row of `00_MANIFEST.md`, line 677 at 747d98b. T94a stamps it as a part, and the validator's one `reqindex` warning falls on T94a's file.
- Each of T94b to T94g will take its own REQ-DX-110 warning, and T94g closes the id.
- T94a stamps no other id. REQ-SEC-418 and REQ-SEC-521 are T59's, and the contract cites them for the boundary only.

The line, in the file's format (ledger-lines.md, section 7):

```
~ reqindex: ticket 095a_T94a__sidecar-entry-and-policy-reader.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'
```

## The budget

- The plan check said about 1,000 raw (D3 about 500, D4 about 350, and the record).
- *Revised:* the contract's figures now give about 1,300 to 1,600, with a centre near 1,450 (section "Revision 1"). The first draft's figures were about 1,150 to 1,450, with a centre near 1,300. The additions are the custody read in `keystore` (about 120 with tests), the revision-2 producer seam and its tests in `egress` (about 115), and the custody record over SQLite (about 110).
- I propose 1,000 changed lines, excluding generated files and fixtures, read at up to 1.75 times (about 1,750). That covers the centre, with room for recent overruns of 17–90%.
- The first cut is deliverable 4, the record (about 300): to T94c, or to an insert of its own, by ruling. The second is the placement checks that repeat T59's cases (about 120), moved to T94c's composed check (T94a ruling 1, point 5).

## Other choices

- **The slug** is `sidecar-entry-and-policy-reader`, short, in the recent inserts' style. The file is `095a_T94a__sidecar-entry-and-policy-reader.md`.
- **Two ADRs**, one for SD-182 and one for SD-200, as T94's AC8 names them. The custody record's form, with its rejected alternative, sits in SD-182's ADR.
- **No docs page.** T94g holds deliverable 6, so T94a writes no README section; T94g documents T94a's exports.
- **Notes for later contracts:** T95 (SD-200 and the sidecar), T97, T98, T100 and T104 (SD-182).
  - A grep of every file from row 96 on (T95 to T121, the HUMAN and GATE markers, CAP, REC and DOC) for T94 with SD-182, SD-200, OQ-21, sidecar, policy-file, custody report or record, D-T32-5, D-T59-5, `serveCustody`, `serveBroker` or placement table found no other.
  - T107 and T121 reach the custody record through D-T32-4, which the contract has T94a note.
- **Dated deferral notes the contract asks for:** D-T32-5, D-T59-5, the D-T94 row, D-T85-3 (T94b's: the starter for the supervisor's custody port), D-T64a-1 (T94c's: the reader for its widening cell), and D-T32-4 (for T121: where each run's custody record lives). None flips.

## The validator run

Run 2026-11-28, finished by 2026-11-28T19:58:17Z (`date -u`).

**The setup.** `check-build-memory.sh` ran in tree mode, with `--json` and `TMPDIR` inside each copy and `--now` the clock. Each copy was a fresh `mktemp -d` under the scratch directory, made by `git -C /Users/stevenvitali/Heniochos archive 747d98b | tar -x`. The drafts were applied by a scratch script: the contract into `docs/tickets/`, the chain row after row 95, the `## Plan extensions` line, the six contract notes and the ledger lines, with the placeholders stamped with sample values. Three copies:

| copy | what it holds | violations | warnings |
|---|---|---|---|
| base | 747d98b only | 0 | 48, equal line for line to `accepted-warnings.txt` |
| drafts | every draft in this directory | 0 | 50: the 48, plus the two below |
| stub | the drafts, plus a stub `095b_T94b__…` row and file | 0 | 51: one more `reqindex` warning, on the stub |

**The two new warnings with the drafts:**
1. `~ reqindex: ticket 095a_T94a__sidecar-entry-and-policy-reader.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'` is the expected form A warning, for `accepted-warnings.txt`.
2. `LEDGER nextTicket 'T94a' is not the lowest chain row that has not landed ('T94')` comes from running at 747d98b, where T94 has not landed. At T94's close, where the coordinator commits the insert, T94 has landed, so the warning does not arise. It needs no accepted-warning line.

**The grammar.** `095a` and `095b` both pass the filename grammar (`NN[a-z]?_<ID>__<slug>.md`), the chain membership, the sequence order and the backward `Depends on:` check, with no violation. The later letters of the split, c to g, take the same single-letter suffix.

All three copies, and the scratch directory, are deleted after the run.

## Revision 1 (under T94a ruling 1)

I began this revision on 2026-11-28 and finished it on 2026-11-29 (the last stamp is 2026-11-29T17:53:59Z, from `date -u`). An API usage limit stopped it once, part-way through deliverable 4. I re-read the files on resuming, and found no partial edit. Everything is still read at 747d98b.

**The inputs, re-hashed equal before reading:**
- the coordinator's ruling 1 for T94a, `5566ed78…a042f`;
- ruling 0 for T94a, `eef1caf8…8e13`;
- ruling 2 for T94, `38e8e59c…05bc`;
- review 1, `10cbc374…83af6`.

### The coordinator's two corrections to ruling 0

These are the coordinator's corrections (T94a ruling 1, "THE TWO CORRECTIONS TO RULING 0"), and the contract applies them as given.

1. **No grammar change (ruling 0 point 3's second half withdrawn).** `custody.ts:183`'s class `[A-Za-z0-9._~:-]` already holds `_`, so every `SecretRef` name (`vocabulary.ts:49`) matches it. My first draft's claim that it "admits no `_`" was a misreading, which ruling 0 then took up. The contract applies review item 1's exact text:
   - "Custody's grammar already admits every `SecretRef` name (`custody.ts:183`; `vocabulary.ts:49`). No grammar change. A test puts and resolves `PROVIDER_API_KEY` through the sidecar."
   - Every "name grammar" clause is gone.
   - The one `keystore` export, the in-process secret read, stays, and `keystore` moves only as the semver gate sizes it.
2. **Every composed run states revision 2 (ruling 0 point 2's narrowing withdrawn).**
   - S4:491 places `secrets.bindings.bound` at run admission, after `authority.grants.bound`. S4:1007 says the run headers carry `keystore.custody` inside it, "so every run states the custody its content and credentials had".
   - Revision 2 is additive: `bindings` at `minItems: 0` (revision 1's `minItems: 1` is `sources/egress.ts:357`), plus the custody report. A run that binds no credential states an empty list with the custody its content keys had.
   - Ruling 0 point 1 now reads "T94c binds revision 2 to every composed run". The contract says this at deliverable 4, deliverable 8, Out of scope, AC9 and Notes. The ADR for SD-182 records this reading of S4:1007 (AC8). The header-group form is not needed.

**The zero-binding record's producer: egress's `bind`, accepting an empty list when given the report.** No sibling call is needed. The evidence:
- today `bind` refuses an empty list as `bounds_exceeded`, "a run binds from 1 to 16 credentials at C0" (`client.ts:541–549`), and revision 1's schema could not hold one (`sources/egress.ts:357`);
- the broker's `bind` op already answers an empty list `bound` with `resolved: []`, because its loop simply runs no iteration (`broker.ts:927–952`);
- so the change is the client's lower bound when the report is present, plus the revision-2 draft. Without the report, an empty list is still refused, and revision 1 is unchanged.

The ADR states whether an empty list keeps the content check (`client.ts:550–559`). AC4 proves both records, one binding and none, over real SQLite.

### Review 1, items 2 to 9, as applied

- **Item 2: ruling 2.**
  - Load cites T94 ruling 2 and T94a's rulings 0 and 1.
  - T94's ADR is "SD-164's surface half", with no census entries, and the census module is gone from sdk's test conventions.
  - Deliverable 7's "T94 owns" follows ruling 2's "T94 KEEPS" (AC5's digest half, REQ-KRN-231 whole, REQ-DX-330 as a part, SD-164's surface half, with no krn-224 conversion). The census is T94g's in Out of scope and Notes.
  - AC7 and AC10 read "krn-224's `sdk` reading is as T94 left it (pending; ruling 2)".
  - In ledger-lines, block 2's T94-landed sentence and block 5's keep list follow ruling 2. Block 5 adds T94b's implementation digests and SD-164's assembly half, T94c's instance producers with REQ-RUN-216, and T94g's census, mutants, list-against-census check, krn-224's conversion and the closing of REQ-DX-330.
- **Item 3: the broker served afresh.**
  - Deliverable 1 takes the review's exact sentence: "When its broker module closes while the channel stands, the entry serves a fresh `serveBroker` on that channel, one run's listener at a time (frames carry no run id). It exits only when the channel goes." Its evidence is cited: `broker.ts:811–814`, `client.ts:696–701`, `broker.ts:1018–1063` and `client.ts:278–290`.
  - Deliverable 2 and AC1 add the two-brokers-in-turn case, with a serve-once mutant, and AC8 has the ADR record the limit.
- **Item 4: orphans, with the coordinator's routing (ruling 1, point 4).**
  - (a) Deliverable 1 adds the env-import intake. The starter passes the taken values (`takeImportedSecrets`, `sandbox/src/macos/environment.ts:162–180`) to the entry in frames of the entry's own tag, before the first `bind`, and the entry's `SecretSource` answers them with custody `env-import` (S4:346, S4:969). Deliverable 7 gains the matching allowance for the entry's intake and its `SecretSource`, which add no other rule. Deliverable 2 and AC3 test it, and AC8 has the ADR record it.
  - (b) The placement table's re-check is T94c's composed REQ-SEC-521 check (D-T59-5).
  - (c) The reader's module is named as `sdk`'s one file-system reader beside T94b's host port, which T94b's scan admits.
  - (d) The model route's brokered handle is T94b's. `admitCredentialHandle` and every other credential handle are T94c's.
  - The starter's return is the review's text: the child, its pid, a loss signal and a stop. The generation and token check are the keystore port's `mac` (`sidecar.test.ts:414–418`), which T94b binds.
- **Item 5: ruling 0 point 4.**
  - The widening case runs at `admit` (`admit.ts:398–402`), with an operator file present, as D-T64a-1's widening cell. The rule is cited at `policy.ts:760–772`.
  - The review's exact sentence, "T94a meets D-T64a-1's widening cell with a widening user-scope file (ruling 0). The workspace-or-project-layer clause (T64 AC8) and the rest stay T94c's.", is in Load's deferral list, deliverable 8 and AC9. Out of scope keeps only "the rest of D-T64a-1 beyond its widening cell".
- **Item 6: ruling 0 points 1 and 2,** in the form ruling 1 amends them: "every composed run", never "that binds a credential".
  - The split is ruling 0's. The Notes cite ruling 0's path and SHA256, with ruling 1's amendment.
  - The `<D-T32-5 ruling>` placeholder is gone, and ledger-lines block 2 cites "T94a ruling 0, point 1, as ruling 1 amends it".
- **Item 7: the bound.** The report holds at most two roots, the keystore and the custody root (`custody.ts:106`). Each path is capped as the ADR names, with bounded evidence, before any lower bindings cap, and `bound.mjs:5, :208`'s six bytes per code point is cited.
- **Item 8: the advisories.**
  - `bind` maps only `custody_locked`, so the read refuses that code.
  - `SECRET_EVENT_SCHEMAS` is keyed by kind, so revision 2 takes "a revision-2 schema ref beside it (the ADR names the form)". `kind-fields.json`'s basis, "is T94's", is updated in place.
  - S4:315 replaces S4:316.
  - An absent operator file lifts the operator's ceiling (`policy.ts:763–766`), so the reader's output names each absent layer. A test holds it, and the ADR records it.
- **Item 9: the cuts** (ruling 1, point 5). The first is deliverable 4, "to T94c, or to an insert of its own, by ruling". The second is the placement checks that repeat T59's cases (about 120), moved to T94c's composed check.
  - The size estimate is now about 1,300 to 1,600 raw, centre near 1,450. Read at 1.75 times, the budget of 1,000 (about 1,750) covers the centre only below an overrun of about 20%, as the review warns.

### Points I could not apply

None: every item of ruling 1 and review 1 is applied. Two points are left to review round 2, which reads at T94's close:
- whether the names T94b's draft uses for the starter's return, the intake and the custody port match what T94a's ADR will name. The contract's stop rule now names that case;
- every T94 name the contract cites, by T94's ADR (ruling 1, point 6).

### The validator dry run, revision 1

Run 2026-11-29 (`--now 2026-11-29T17:50:27Z`). `check-build-memory.sh` ran in tree mode on fresh `mktemp -d` copies under the scratch directory, each from `git -C /Users/stevenvitali/Heniochos archive 747d98b`, with `TMPDIR` and `--json` inside each. The drafts were applied by a scratch script with the placeholders stamped with sample values.

| copy | violations | warnings |
|---|---|---|
| base, 747d98b only | 0 | 48, equal line for line to `accepted-warnings.txt` |
| drafts | 0 | 50 |

The two new warnings with the drafts are:
- the expected `~ reqindex: ticket 095a_T94a__sidecar-entry-and-policy-reader.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`;
- `nextTicket 'T94a' is not the lowest chain row that has not landed ('T94')`, which arises only because T94 has not landed at 747d98b.

**The PHASE LOG line.** It is 1,672 bytes with its placeholders as written. Filled (`<date>` as `2026-11-29`, a 7-character base, `<chainTip>` as `stevenvitali/heniochos-spec1-t94`, `<rounds>` as `two`), it is 1,694 bytes (`wc -c`), within 2 KiB. The `## Plan extensions` line is 4,547 bytes with placeholders, within the range of the recent lines.

The copies and the scratch directory are deleted after the run.
