# T94n.5a drafter's notes

**When and how this was written.**
- Drafted from 2026-12-07T20:15:13Z (Claude Code, claude-opus-5-5, xhigh), under this insert's START and the coordinator's rulings 2 to 5 for T94n.5. Revised from 2026-12-07T23:28:40Z under rulings 2 and 3 for T94n.5a, starting from review 1's applied text (`r1-applied/`).
- The revision's repository reads are at 68f48f9a (T94n.5's close), one file at a time through `git show`, plus `ls-tree` and `grep` there, and the one `archive` of 68f48f9a for the validator. Round 1 read at 848e39a5 and archived d689ffb0.
- Nothing was written outside this directory and the scratch directory, which is deleted. `round-1/` and `r1-applied/` are untouched.

**The files:**
- `095n_T94n.5a__skill-script-execution.md`, the contract, under the name T94n.5's `ledger-lines.md` § 8.1 proposed;
- `ledger-lines.md`, in T94n.5's committed-insert form;
- this file.

## 1. Inputs, each re-hashed equal before reading

| input | SHA256 (prefix) | read |
|---|---|---|
| this insert's START | `273ea221572c` | whole |
| rulings 2 and 3 for T94n.5a | `dee0fac11c9b`, `4a5e6cd2bb87` | whole (the revision) |
| this insert's `review-1.md` | `573c571b73b5` | whole (the revision) |
| this insert's `r1-applied/` contract, ledger lines and notes | `1a0df36facf5`, `29735d697087`, `33bc7cddc36a` | the revision's starting text, equal to the working files before it |
| T94n.5's `final/` contract | `ba05cef2bc81` | whole (round 1's stub) |
| T94n.5's `final/ledger-lines.md` | `fdf9b1b1d2ad` | whole (the form; § 8.1's drafted lines) |
| T94n.5's `final/notes.md` | `187a90b1d132` | §§ 1, 4, 8, 9, 11 and 13 |
| T94n.5's `r1-applied/` contract | `cbdf09926144` | deliverables 3, 6 to 8; AC3 to AC5, AC8, AC10; Notes |
| T94n.5's `r1-applied/notes.md` and `round-1/notes.md` | `f87870d722a5` (the same bytes) | § 3 |
| T94n.5's `review-1.md`, `review-2.md`, `review-2-replacements.md` | `6f131821794d`, `3b27b3230599`, `3474b010f934` | whole |
| rulings 2, 3, 4 and 5 for T94n.5 | `334537664568`, `97365d5ec631`, `707dbb37f00f`, `e129b29b6a5a` | whole |
| T94n.4c's `final/` contract and `ledger-lines.md` | `68e1a24e9063`, `ab3f7a469588` | round 1: the row, the stub and the `TESTS` order |
| the operator's decisions | `5d44199c215b` | addendum 26, item 38 |
| the chain notes at 848e39a5 | `9eca251c7ee7` | T81, T94k.2, T94n.3 and "Records" |
| rulings 1 and 2 for T94k.2; ruling 2 for the T94n split | `d5ff7bdb07c7`, `97b19fd1d199`, `c0dbbf832b98` | hashed only, each equal to the pin T94n.5's lines cite |
| `BUILD/tools/accepted-warnings.txt` | `5e2f49e2ad9e` | hashed at the revision's run; 84 lines (§ 14) |

**Committed reads.**
- **Round 1, at 848e39a5:** T94k.2's review notes § 13 (`docs/planning/reviews/2026-12-02_insert-T94k.2/notes.md`); the DEFERRALS rows D-T81-5, D-T94-1, D-T94k.2-1 and the landed flips' form; T117's contract; the manifest's chain rows 95 to 96, index rows and `## Plan extensions`; spec :2716, :2729, :2839 and :4472; and the code § Load lists.
- **The revision, at 68f48f9a:**
  - the first-parent commits from 848e39a5, with the files each changes;
  - T94n.5's change (410b7d09) to `instructions`' `scripts.ts`, `skills.ts` and `index.ts`, and to `sdk`'s `run-skills.ts`, `mount-table.ts`, `run-parts.ts`, `composed-run.ts`, `composed-resume.ts`, `skill-support.ts`, `engine-support.ts` and `live-safety.test.ts`;
  - `composed-mount.test.ts` whole; `sandbox/src/materialize.ts` (the head, :104–125, :214–232, :255–330); `authority`'s `literals.ts` (:1–112) and `scopes.ts` (:474–484, :670–684); `tools/src/intake.ts` (:300–350); `trust.ts` (:88–102);
  - ADR-352 whole; T94n.5's committed contract (its "T94n.5a" and "resumed" lines); DEFERRALS D-T81-5, D-T94n.5-1 and D-T94-1's latest notes; T117's notes; the LEDGER's CURRENT STATE and PHASE LOG tail; the manifest's rows 95n to 96; and the six packages' `package.json` versions with `sdk`'s ranges.
  - The six docs-only commits (DOC.0's, T94n.4c's and T94n.5's inserts and closes) touch no file outside `docs/`, and DOC.0's change no package. So every anchor in a file T94n.4c and T94n.5 did not change stands as read at 848e39a5.

## 2. The settled points, carried out

- **The operator's answer** (addendum 26, item 38): the contract's Goal and § Notes, "Ruled". The check on every call is deliverable 4's per-call hash, with AC3.
- **Ruling 2 for T94n.5, point 4:** design point 1, with the five departures of the whole's notes § 3 named one by one.
- **Ruling 3 for T94n.5:** AC1's denied script (the kernel's `denied`, `kernel.ts:1958–1960`, :2149–2154); the materialisation's host-grant-only form is used, never re-stated as this ticket's (AC1's host grants; AC3's unmade mount).
- **Ruling 4 for T94n.5:** the scope is exactly § 11's; the price is at 2.8 times, with the checkpoint and the stop there.
- **Ruling 5 for T94n.5:** built on, not re-opened. Points 2 and 4 are landed (ADR-352 decisions 2 and 5); point 9's open question is answered in § 6.
- **Ruling 2 for T94n.5a:** its applied text stands: the command fact in `propose` (deliverable 2), AC1's floor leg with its no-command mutant, and the resumed run's refusal kept as a REC.2 reading. Its point 3's restoring form is not taken.
- **Ruling 3 for T94n.5a:** the re-anchor and point 2's facts (§ 15), the size (§ 12) and the validator (§ 14).

## 3. Choices

1. **The run's own skill tool source.** `skill.script`'s `requires(args)` is synchronous and takes only the arguments (`requirements.ts:101–110`), yet it needs the run's activations and the mount table. So `runSkills` builds its source per run. `SKILL_SOURCE` is used only inside `run-skills.ts` (the grep at 68f48f9a finds it at :164 and its join, :394, alone in `packages/`), and is in neither `sdk`'s index nor its API report, so no report moves.
2. **Refusal before any effect, in `requires`.** A throw is `requirements_underived`, rejected `invalid_arguments` with only `tools.call.rejected` recorded (`intake.ts:320–325`; `run-tools.ts:740–743`). The executor could refuse too, but after the marker, so it is not taken for these calls.
3. **The per-call hash in the executor, after the marker.** Digesting is asynchronous and goes through the files port, which `requires` cannot await. The tampered call therefore records its one effect, settled as a tool error with no command (REC.2 reading 4). The reader is `runSkills`' own `files` (`composed-run.ts:1551`), the one `holdsScript` already digests through (`run-skills.ts:414–423`), so `src` reads no `node:fs` outside `host.ts`.
4. **The dispatch permit.** `ToolExecutor`'s `permit` is the decision (`dispatch.ts:46–50`). The dispatch permit exists only inside the adapter's `begin` (`run-tools.ts:556`), so the routing holds it per call, as `read` holds the facts (:702–709).
5. **The budget.** A `RunBudget` member beside `validation`, over the same guard directive (`run-budget.ts:237–254`), keyed to `SKILL_SCRIPT_TOOL`. It is internal and not a `RunEnv` seam, so the census needs no entry (as ADR-345 decision 7 found).
6. **The fence** is `liveFence` (`composed-run.ts:796`), the one the run's other commands use.
7. **The resumed run refuses** (§ 6), by the activation's delivery against the resume's floor, since the table holds a resumed mount served (§ 15).
8. **"Never under another skill's permit"** is read as: a call runs only at its named skill's mount. The `requires` lookup and the executor's must agree, and the exact-call check (`scripts.ts:289–303`) refuses any drift. AC1's leg and mutant show it.
9. **Two new test files.** AC2 dials the broker's listener, so its file loads `./loopback.js`; every other case is in a file loading `./no-network.js` (the START's host-safety rule).
10. **`skill.script` joins at any first activation,** as the whole and § 13 give it. Joining it only when a skill holding a script activates would keep the landed assertion unchanged, but it re-opens § 13's design, and the surface would change again at a later activation. It is not taken.
11. **`requires` gives the export a clamped timeout.** Intake derives the requirement before it clamps (`intake.ts:320`, :348), and `scriptRequirement` refuses an ask above 600 s, or none (`scripts.ts:155–157`). Passing the raw ask would reject a long ask `invalid_arguments`, against AC1's timeout leg. The requirement holds no timeout, so the clamp changes nothing the exact-call check reads.

## 4. The seams

- **`sdk`'s `src/defaults/` only:**
  - `run-skills.ts`: the run's source, the definition, the executor's script branch with the per-call hash and the `ScriptRun`, and the resumed activation's check against the floor;
  - `run-tools.ts`: `SkillExecutor`'s input, the held dispatch permit, the credential condition and the command fact;
  - `run-budget.ts`: the script budget member;
  - `composed-run.ts`: the wiring of the table, the budget, the fence and the files into `runSkills`' inputs.
- **Read, not changed:** `instructions` (`script`, `scriptEffect`, `scriptRequirement`, `treeDigest`), `authority` (the read-only root), `sandbox` (`materializeWorkspace`), T94n.5's `mount-table.ts` and `skillMounts`, `tools` (intake, `requirementsFor`, `dispatch`), `kernel`, `budget`, `contracts`, `egress`.
- **`sdk`'s tests:** two new files, the landed assertion in `composed-skills.test.ts`, and `live-safety.test.ts`' `TESTS`.

## 5. Where T94n.5 as landed departs from the whole

The whole is T94n.5's `r1-applied/` (`cbdf0992…`). Each departure, and what it means here:

| item | the whole | T94n.5 as landed (68f48f9a; ADR-352) | here |
|---|---|---|---|
| the mount's root | on every run's `exec` placement at the start | at the start, the resume and the eval verifier, through one derivation (decision 2) | a resumed run's box still reads its own root |
| `write.allow` | the root never in it | every rule at or inside the mounts' parent dropped (decision 1) | a script's `cwd` is the mount, set explicitly (`scripts.ts:226`), so the backend's base moves nothing here |
| the mount table | none; the executor read "the skill's mount" | its own module, by tree digest (`mount-table.ts`; decision 5) | `requires` and the executor read it by the activation's tree digest |
| the trigger | at a skill's first activation | at its first activation in the process (`first`, `run-skills.ts:354`, :404; decision 3), where T94n.5's final draft had a new delivery only (`!prior`) | a resumed re-invocation calls the hook, and `prior` by key serves its mount (decision 4), so the refusal rests on the activation against the floor (§ 15) |
| a denied materialisation | "leaves that skill's scripts refused" | leaves the mount unmade, the table `refused`, the activation standing | AC3's unmade-mount leg shows the script's half |
| the materialisation's grant | over the run's mount | over the mounts' parent, `<temp>/skills/**`, since the engine mints the run's id (ADR-352, Consequences) | AC1's two grants both name the parent; the command's is a prefix naming the interpreter |
| the materialisation's case | the whole's AC3 first bullet and AC5 | `composed-mount.test.ts` | AC1 asserts only that it precedes the script's effect |
| the close | "removes … or the run's existing close path" | emptied through `freshWorkspace(root, [])` once this process began a copy (`run-parts.ts:481`, :495; decision 7) | none here |
| a landed input | none | `composed-trust.test.ts` moves | none here |
| versions | `sdk` 0.16.0 for `ComposedRunRequest.mcp`; `egress` 0.5.0 | `sdk` 0.15.0; `authority` 0.11.0; `instructions` 0.3.1; `egress` 0.6.0; `ComposedRunRequest.mcp` is T94n.5b's | `sdk` sized from T94n.5's close, expected unmoved |
| `TESTS` | after T94n.4b's last entry | after T94n.4c's (`live-safety.test.ts:250–252`) | after T94n.5's |
| the forward reference | — | the draft's "§ Notes, "For T94n.5a"" is gone from the committed text (`095n_T94n.5__read-only-skill-mount.md:130`) | no note (`ledger-lines.md` § 4.2) |

## 6. § 11's open questions, answered

1. **An unmade or refused mount.** A call naming a skill whose table entry is `refused`, or that has none, is rejected in `requires(args)`, before any intent, with nothing run (deliverable 4; AC3's unmade-mount leg). The same branch refuses a skill not activated in this process, and a skill with no script, which has no entry. The copy's `prior` reads only its own key, so a run's settled workspace copy is never read as the mount's (ADR-352 decision 4): a denied mount is refused by its own decision.
2. **A resumed run's mount: refused.**
   - **The form.** A resumed process's table starts empty, but the re-invocation is the skill's first activation in the process. So it calls the mount hook, and `prior` serves the earlier materialisation by its key with no new effect: the table holds it `materialized` (§ 15). So `requires` refuses a skill whose first activation in this process found its body delivered at or before the resume's floor (`run-skills.ts:305`, :373–379, :444). That is about 8 lines in `run-skills.ts`.
   - **The forms rejected.**
     - **Trusting the served outcome under the per-call hash.** A script would run under a materialisation another process decided, under that process's host policy, which may have changed since.
     - **Finding the mount at its derived path.** The same objection holds, and a path on disk carries no outcome: a refused materialisation (an occupied root, `materialize.ts:292`) leaves whatever occupied it there.
   - **The cost:** a resumed run loses the scripts of skills activated before its stop (REC.2 reading 3). Ruling 2's restoring form (about +40) is now T94n.5's landed behaviour, so a later form need only drop the check.
   - **Its case:** AC4, over an engine-started run stopped by the engine's drain and resumed by a fresh engine over the same world through `resumed` (`composed-engine.ts:548–573`), whose build carries the engine's sessions (:620). `resumeComposedRun` (`composed-resume.ts:52–56`) and T94n.5's resumed case pass none, so no skill activates there.
     - The script runs once before the stop: a command dispatched, with its probe recorded (ADR-337 decision 6).
     - After the resume, a re-invocation appends the receipt, with no new `workspace.materialize` intent. The model's `skill_script` call is rejected, with no new intent and no second command.
     - The table-alone mutant runs the script and fails.
     - The binding rules hold: no stop in a batch, no test-only `modelPolicy`, and no permitted request on the resumed run's model route.
   - **The stop clauses.** The worker stops in either case:
     - the activation cannot be told apart without changing T94n.5's table, `skillMounts` or the hook;
     - the resumed mount is not served, so the mutant cannot fail.
3. **AC3's host grants** are AC1's: test-only grants in the user layer of the host's policy (`composed-mount.test.ts:63–68`, :173–175; `literals.ts:2–9`):
   - `fs.write` over the mounts' parent in mode `create`;
   - the script's command, as a prefix naming its interpreter, with `cwd` under the parent.

   The engine mints the run's id, so neither grant can name the mount.

## 7. The landed assertion

- **`composed-skills.test.ts:145`**, before `[["skill_read"], false]` over `names.includes("skill.script")`, where `names` are the name map's keys (surface names, `surface.ts:100–101`), so the second member could never be true. After `[["skill_read", "skill_script"], true]`, the second member read from the name map's values. The comments at :10–11 and :138 are reworded.
- **`toolu_6`** (:72, :150) names the id `skill.script`. `resolveName` (`intake.ts:154`) matches surface names exactly, by case-fold, by an MCP tool's own name, or by a declared alias; the definition declares none. So it stays `unknown_tool`.
- **The re-grep** at 68f48f9a over `packages/sdk/test` for `skill_script`, `skill.script`, `skill_read`, `SKILL_SOURCE` and `SKILL_READ_TOOL` finds only `composed-skills.test.ts:10`, :35, :72, :138 and :145, and `composed-skills-mutant.test.ts:46`; T94n.5's new files name none. Lines :35 and the mutant's :46 name `skill_read` in a scripted call, which does not change; :72 is `toolu_6`; :10, :138 and :145 are deliverable 6's. Outside planning records, `skill.script` appears only in `instructions` (its source and API report), the `skill.script.proposed` kind in `contracts`' generated registry and its API report, `run-skills.ts`' comments, and this test.

## 8. The versions

- **What `pnpm api` reads:** each package's report against its base, T94n.5's close. Only `sdk`'s `src` changes. Its report names `ComposedToolPlane` (`sdk/src/index.ts:104`), which is unchanged. It names none of `SkillExecutor`, `ToolPlaneInputs`, `RunBudget`, `RunSkills`, `SKILL_SOURCE`, `SKILL_PROVIDER`, `runsInPlacement`, `MountTable`, `SkillMount`, `createMountTable` or `skillMounts` (0 hits each in `sdk/api/index.api.json` at 68f48f9a). So it finds no drift.
- **What `pnpm semver` sizes:** no package. At 68f48f9a, `sdk` is 0.15.0, `instructions` 0.3.1, `authority` 0.11.0, `contracts` 0.35.6 and `egress` 0.6.0, and T94n.5's change leaves `pnpm-lock.yaml` unmoved.
- **The ranges.** `sdk` holds `^0.11.0` on `authority` and `^0.3.0` on `instructions` (`sdk/package.json:33`, :43; dev links `workspace:*`, :56, :66), and reaches the 0.3.1 export through the workspace link. Raising the range to `^0.3.1` would not move the lockfile, which records no importer's peer range (`sdk`'s dev link is `workspace:*`, `pnpm-lock.yaml:225–259`). `^0.3.0` follows the build's convention (`contracts` held at `^0.35.0` while 0.35.6's exports are used), so the raise is not taken.
- **Neither stop arises:** no `contracts` change and no `authority` change.

## 9. The census

No shipped cell holds a skill, so no census run builds `runSkills`, joins a skill source or makes a script call. The mint exclusion keys on `SKILL_SCRIPT_TOOL` alone, so no built-in's dispatch changes. The budget member is internal, so no entry is added.

## 10. The security checks and their cases

| check | the case that fails without it |
|---|---|
| one decided effect and its permit | AC1's one intent and settle, with the second-effect mutant |
| never before activation | AC1's `unknown_tool` leg |
| never after a refused decision | AC1's denied script, answered by the kernel; AC1's floor leg, with the no-command mutant |
| never under another skill's mount | AC1's other-skill mutant, refused `script_invalid` |
| never with no materialised mount | AC3's unmade mount |
| never for a skill activated before the resume | AC4, with the table-alone mutant |
| reads the mount, writes none of it | AC1's command (`cwd` the mount, no write set) under T94n.5's profile, whose AC2 and AC3 mutants fail without the deny (ADR-352 decisions 1 and 2); the real-backend proof is T94n.8's candidate |
| the per-call hash | AC3's tampered mount, with the no-hash mutant |
| no credential minted for a script | AC2, with the mint mutant; `shell` still mints |
| no key, secret or credential in a body, record or log | AC5's scan |

## 11. The binding table

| row | at 68f48f9a | at the insert | at the close |
|---|---|---|---|
| D-T81-5 | OPEN; notes of 2026-12-01 and 2026-12-02, then T94n.5's close note of 2026-12-07T23:04:04Z (the mount met; the script clause and the flip T94n.5a's) | the coordinator's note naming T94n.5a (T94n.5's § 8.1 draft, re-checked) | flips DONE under the date rule with a full `date -u +%FT%TZ` stamp, or its met-not-flipped note |
| D-T94-1 | OPEN; its latest notes T94n.4c's (2026-12-07T21:29:43Z), the coordinator's at T94n.5's insert and T94n.5's (2026-12-07T23:04:04Z) | a note naming T94n.5a and its part | a note on the part landed |
| D-T94n.5a-1 (new) | — | — | opened, kind D, readings 1 to 7 for REC.2 |
| D-T94n.5-1 | OPEN, opened 2026-12-07T23:04:04Z, readings 1 to 5 | none: its reading 1 is the check this ticket's reading 4 relies on, and its reading 4 stands | none |
| D-T94k.2-1 | OPEN | none | none (reading 3 names it) |
| D-T82a-1, D-T94n-1, D-T94n.2a-1 | OPEN | none | none |
| D-T82-4, D-T94n.4a-1 | OPEN | none: T94n.5b's | none |
| T117's contract | three notes of 2026-12-02 (T94n.5 added none) | one amendment note (T94n.5's § 8.1 draft, with the resume and the grants' form added) | — |
| T94n.5's contract | committed with no dangling reference (:130) | none | — |
| T94k.2's contract | T94n.5's note names T94n.5a | none | — |
| REQ-DX-110 | indexed to T94 | stamped as a part; one reqindex warning | — |
| REQ-SEC-321, REQ-KRN-711 (T81), REQ-SEC-300 (T82) | owned by landed tickets | bound, not stamped | named in the PR, which says that skill scripts ship |

## 12. The size, the checkpoint and the PHASE LOG

**The size by file** (the contract's table gives each deliverable):

| file group | earlier | 2.1× | 2.8× |
|---|---|---|---|
| `sdk/src/defaults/run-skills.ts` (the source and definition 57, the executor and `ScriptRun` 73, the hash 10, the resumed activation's check 8) | 148 | 311 | 414 |
| `run-tools.ts` (the routing 10, the mint exclusion 20, the command fact 6) | 36 | 76 | 101 |
| `run-budget.ts` (the script budget member) | 12 | 25 | 34 |
| `composed-run.ts` (the wiring) | 30 | 63 | 84 |
| the script cases' file and support (AC1, AC3, AC4, AC5) | 251 | 527 | 703 |
| the broker case's file (AC2) | 50 | 105 | 140 |
| `composed-skills.test.ts` (the landed assertion and comments) | 6 | 13 | 17 |
| `live-safety.test.ts`' `TESTS` and shared lines | 6 | 13 | 17 |
| **total** | **539** | **1,132** | **1,509** |

At 2.1 times the rounded rows sum to 1,133; at 2.8 times, to 1,510.
- **What the revision moved.** Ruling 2 accepted about 523 (1,098; 1,464). Three changes add 16:
  - the resumed activation's check, 8 (§ 15);
  - AC4's served-mount assertion, 2;
  - the host's grants, 8 where round 1 had 2, since both name the mounts' parent with the temp root's derivation.
- **The band.** At 2.8 times the middle is about 1,509, about 241 under about 1,750, so this is DRAFT-READY. The whole passes 1,750 only past about 3.2 times.
- **Against § 11.** § 11 priced about 367 (1,028 at 2.8 times). The 172 added are:
  - AC1's floor leg and mutant, 35, and the command fact, 6;
  - AC4's resumed case and mutant, 63;
  - the other skill's leg and mutant, 27;
  - the budget member, 12;
  - the resumed activation's check, 8, and the host's grants, 8;
  - the scan, 6, and the before-activation leg, 4;
  - the unmade-mount leg's 2 over § 11's 6, and the second file's 1.
- **The checkpoint:** the `src` (226) and the landed assertion (6), about 232 (487 at 2.1 times; 650 at 2.8 times). The stop-past figure is 1,750 × 232 / 539 ≈ 753.
- **The smallest move a later unit can take:** AC4's composed case and mutant (about 63; 176 at 2.8 times), leaving a unit-layer case here (about 20). The refusal is this ticket's `src` and does not move, so no script runs unchecked at any close.

**The PHASE LOG line** is 1,760 bytes with its placeholders (UTF-8, newline excluded). Filled with a 10-character date, `<rounds>` 2 and `stevenvitali/heniochos-spec1-t94n-5`, it is 1,783 bytes with a 7-character base (68f48f9, measured again as placed in the validator's copy) and 1,816 with a 40-character one. Each is under 2 KiB.

## 13. Points for the coordinator

1. **The resumed refusal's mechanism moved** (§ 15).
   - The landed trigger is the skill's first activation in the process, and `prior` by key serves a resumed re-invocation's mount from the earlier fact. So the table alone no longer refuses a resumed run.
   - The refusal now checks the activation against the resume's floor: about 8 lines, and AC4's mutant becomes the table-alone form.
   - Ruling 2's restoring form is now landed behaviour, so dropping the check would run resumed scripts under the per-call hash. The refusal is kept, as rulings 2 and 3 direct.
2. **`requires` clamps the timeout** (§ 3, choice 11). This was an omission in round 1's text against the export's timeout check, and is now in deliverable 1.
3. **The grants name the mounts' parent** (AC1; T117's note and § 7). A grant over the exact command cannot name the run's mount before the engine mints the run's id, so the command's grant is a prefix naming the interpreter, with `cwd` under the parent.
4. **T94n.5's contract takes no note.** Its committed text has no dangling reference, so `ledger-lines.md` § 4.2 is now "none", and the Plan extensions line's conditional is gone.
5. **The size** is about 539 / 1,132 / 1,509, with the checkpoint at 232 (650 at 2.8 times), stopping past about 753 (§ 12).
6. **No operator point.** The operator's "skill scripts ship and D-T81-5's script clause closes" happens at this close, and deliverable 9 and AC6 have the PR body say so.
7. **The `instructions` range** stays `^0.3.0` (§ 8).

## 14. The validator's run

- **What it ran on.** It ran once after the contract's and the ledger lines' last edit, in the foreground, in tree mode, on a fresh `git archive 68f48f9a7b7827035d1ae162787794001cf0f26f` copy in scratch. It used TMPDIR and a `mktemp` shim in scratch, `--json` into scratch, and the clock's stamp (2026-12-07T23:30:40Z).
- **What was placed,** each once and with no stubs:
  - this insert's chain row, directly after T94n.5's `95n` row and before row `96`;
  - its contract;
  - its Plan extensions line at the section's end (the manifest's last);
  - CURRENT STATE (`nextTicket: T94n.5a`, `updatedAt`) and the PHASE LOG line at the log's end;
  - T117's amendment note;
  - the D-T94-1 and D-T81-5 notes.

  The placeholders were read as: `<base>` 68f48f9, `<chainTip>` `stevenvitali/heniochos-spec1-t94n-5`, `<rounds>` 2. § 5.3's close-time lines were not placed, and § 4.2 places nothing.
- **The result:** exit 0, no violations, 85 warnings. They are the 84 lines of `accepted-warnings.txt` (`5e2f49e2…`, all present) plus this insert's own `reqindex` line (`ledger-lines.md` § 6). There is no `ledger` line and no other line. The contract and the ledger lines were not edited after the run, and the copy was then deleted with the scratch directory.

## 15. The revision at T94n.5's close (rulings 2 and 3 for T94n.5a)

### 15.1 What moved in the re-anchor

- **Lines moved,** in the files T94n.4c and T94n.5 changed (each now at 68f48f9a):
  - **`instructions`' `scripts.ts`:** `relative` moved in and `scriptRequirement` was added before `intentOf`. The constants are at :48–57, the types at :59–95, `scriptRequirement` at :138–184, `intentOf` at :186–215, `attempt` at :218–256 and `scriptEffect` at :263–316.
  - **`skills.ts`:** the scripts rule is at :495–497 and `script` at :778–828. In **`index.ts`**, `scriptRequirement` is at :102 and `treeDigest` at :174.
  - **`run-skills.ts`:** `READ` is at :121–162, `SKILL_SOURCE` at :163–164, `failed` at :201–205, `activate` at :343–408 and `execute` at :480–499. New are the `mount` input (:100–101), `first` (:354), the mount hook (:403–406) and `holdsScript` (:409–423).
  - **`composed-run.ts`:** `REBUILT_TOOLS` is at :434–439, `liveFence` at :796, the plane's inputs at :1508–1533, `runSkills`' inputs at :1544–1563 and `rebuild` at :1665–1669. New is `mounts` (:1658).
  - **The rest:** `composed-resume.ts`' `sessions` is at :282; `skill-support.ts`' `installSkill` at :33–59 and `skillEngine` at :108–157; `live-safety.test.ts`' T94n.5 entries at :250–252.
- **Unchanged since 848e39a5:**
  - `sdk`'s `run-tools.ts`, `run-budget.ts`, `run-approvals.ts`, `host.ts` and `src/index.ts`;
  - `tools`, `authority`'s `floor.ts` and `decide.ts`, `kernel`, `budget`, `contracts`, `egress`'s `broker.ts`, `sandbox` and `trust.ts`;
  - `composed-skills*.test.ts`, `composed-support.ts` and `broker-support.ts`.
- **Tags.** Every [T94n.5] and [T94n.4c] tag is dropped: the landed code and ADR-352 confirm each. Where it helps, a cite to the code or the ADR stands in its place. [T94n.4b] on `contracts` 0.35.6 stays as provenance.
- **What changed beyond the lines:**
  1. the resumed refusal's mechanism (deliverable 4, AC4, design point 2, reading 3, Settled 5 to 7, the stop clauses, D-T94n.5a-1's reading (3) and the D-T94-1 close note);
  2. `requires`' clamped timeout (deliverable 1);
  3. the grants over the mounts' parent (AC1, AC4, T117's note and § 7);
  4. T94n.5's contract note dropped (ledger lines § 4.2);
  5. the size, +16 (§ 12).

### 15.2 Ruling 3's point 2 facts against the forms

- **Versions: confirmed** (§ 8). No form changes.
- **`TESTS`: confirmed** at `live-safety.test.ts:250–252`. Deliverable 8 puts this ticket's entries after :252.
- **The executable summary is not read back: confirmed** (`run-skills.ts:409–423`; ADR-352 decision 3 and its Alternatives).
  - The per-call hash compares the mount's digest with the activation's admitted tree, the table's key, never the summary.
  - The table holds a mount only for a tree `holdsScript` finds a script in, so "holds no script" is the table's missing entry.
  - No form here assumed the summary is read back. `script`'s own recheck reads the installed root (`skills.ts:791`).
- **`prior()` by stored key: confirmed** (`run-parts.ts:394–423`; decision 4).
  - **The unmade-mount refusal holds.** The mount's copy reads only its own key, so it is decided and denied under its own decision, and the table holds it `refused`.
  - **The resumed refusal's premise broke.** The same key match serves a resumed re-invocation's mount from the earlier fact (`materialize.ts:268–277`; the key keeps the session's run and placement, :112–119). That is because the landed trigger is the first activation in the process (`run-skills.ts:354`, :404), not T94n.5's final draft's `!prior`. So the table holds an outcome the resumed process did not decide. That meets round 1's own stop clause at draft time.
  - **The refusal now rests on the activation's delivery against the floor,** with AC4's table-alone mutant.
- **The close: confirmed** (`run-parts.ts:481`, :495; D-T94n.5-1, reading 4). `began` is set before `prior` is consulted, so a resumed process whose re-invocation's mount is served also empties the root after its terminal. Only a resumed process that calls no copy leaves it. The refusal stays a REC.2 reading (reading 3), and AC4 checks the mount on disk before the terminal.
- **The test-only host grant and the options: confirmed** (`composed-mount.test.ts:63–68`, :173–175; `skill-support.ts:108–116`; `engine-support.ts:87–89`). AC1 and AC4 use them as landed, and the command's grant names the parent too, as a prefix.
