# T94n.5 drafter's notes

**When and how this was written.**
- Round 1 was drafted at 2026-12-07T09:19Z to 09:30Z, read at 73d86daa.
- This revision was drafted from 2026-12-07T19:22Z (Claude Code, claude-opus-5-5, xhigh), under the coordinator's rulings 2, 3 and 4 for T94n.5 and review 1.
- Repository reads are at 848e39a5 (T94n.4b's close) and d689ffb0 (DOC.0's insert, identical in code), with 73d86daa read only to find what moved. Each read was one file at a time through `git show`, plus `ls-tree`, `grep` and one `archive`.

**The files:**
- `095n_T94n.5__read-only-skill-mount.md`, the contract. It is renamed from `095n_T94n.5__skill-scripts-and-mcp-egress.md`, since this ticket now holds neither the scripts' execution nor the MCP egress (point 1 of § 13);
- `ledger-lines.md`, in T94n.4c's committed-insert form;
- this file.

## 1. Inputs, each re-hashed equal before reading, and how the rulings were met

| input | SHA256 (prefix) | read |
|---|---|---|
| ruling 2 for T94n.5 | `3345376645687a95` | whole |
| ruling 3 for T94n.5 | `97365d5ec631edbe` | whole |
| ruling 4 for T94n.5 | `707dbb37f00f9e2a` | whole |
| `review-1.md` | `6f131821794d81d3` | whole, before any edit |
| the working files with review 1 applied (`r1-applied/`) | contract `cbdf0992…`, ledger lines `6f4f4819…`, notes `f87870d7…` | whole |
| T94n.4c's `final/` contract | `68e1a24e90634` | whole (the stub, and its seams) |
| T94n.4c's `final/ledger-lines.md` | `ab3f7a469588` | whole (the form, and § 7 "For T94n.5's drafter") |
| T94n.4c's `final/notes.md` | `a30f257a8e1b` | hashed only |
| the operator's decisions | `5d44199c215b` | addenda 25 and 26 (items 37 and 38) |
| `BUILD/tools/accepted-warnings.txt` | `3e864a13f307` | hashed; 82 lines |
| the START and ruling 1 | `747852dab0a9`, `929bc703b50a` | re-hashed; read in round 1 |

**Ruling 2.**
- **Point 1:** the contract names the operator's answer (Goal; Load; Ruled).
- **Points 2 and 3:** design point 1 and the materialisation are kept, as ruling 3 narrowed them.
- **Points 4 and 5:** these design points move to T94n.5a and T94n.5b (§§ 11 and 12).
- **Point 6:** `authority` 0.11.0 stays here. `sdk` 0.16.0 goes to T94n.5b with `ComposedRunRequest.mcp.presets`.
- **Point 7:** the real-backend case goes to T94n.8 (`ledger-lines.md` § 7).
- **Point 8:** each landed assertion moves with its part. This ticket changes none.
- **Point 9:** the size is re-priced (ruling 4).
- **Point 10:** the row follows T94n.4c's (ruling 4, point 2).

**Ruling 3.**
- **Point 1:** review 1's replacements are the base of this revision.
- **Point 3:** the materialisation is permitted only by a host grant and never asks (deliverable 3; AC4).
- **Point 4:** every run gets the parent's deny (deliverables 2 and 3; AC2; AC3). The profile-reading check is in § 2.
- **Point 5:** finding 4 and the advisories are kept, the script-side ones in T94n.5a's moved text.
- **Point 7:** replaced by ruling 4's price.
- **Point 8:** the re-anchor (§ 2).

**Ruling 4.**
- **Point 1:** the tags are [T94n.4c] for `egress` 0.6.0, the stand-in's removal, the `TESTS` order and `composed-run.ts`' moved lines.
- **Point 2:**
  - the row follows T94n.4c's;
  - `<base>` and `<chainTip>` are T94n.4c's close and branch, kept as placeholders;
  - this is the thirty-fifth insert, with ADR-352;
  - the versions move from `authority` 0.10.0 and `sdk` 0.15.0.
- **Point 3:** § 2.
- **Point 4:** each price is at the earlier rate, 2.1 times and 2.8 times, with the read budget tested at 2.8 times.
- **Point 5:** §§ 5, 11 and 12; `ledger-lines.md` § 8.
- **Point 6:** § 10.
- **Point 7:** nothing written outside this directory's working files and scratch.

## 2. The re-anchor at 848e39a5 (ruling 4, point 3)

**Method.** Each cited file was hashed at 73d86daa and at 848e39a5.
- **Unchanged:** `compile.ts`, `presets.ts`, `policy.ts`, `scopes.ts`, every `instructions` file cited, `materialize.ts`, `macos/profile.ts`, `macos/backend.ts`, `gate.ts`, `kernel.ts`, `intake.ts`, and in `sdk` `run-skills.ts`, `run-tools.ts`, `run-parts.ts`, `run-mcp.ts`, `run-budget.ts`, `run-approvals.ts`, `run-takeover.ts`, `run-flow.ts` and `host.ts`. Also unchanged: `composed-skills.test.ts`, `skill-support.ts`, `mcp-support.ts`, `composed-secret-use.test.ts`, `authority/test/compile.test.ts`, and `tools-mcp`'s and `egress`' `secrets.ts`.
- **Changed:**
  - `admit.ts` (from :616 on; `checkPlacements` :355–383 holds);
  - `decide.ts` (from :483 on; :214–225 and :317 hold);
  - `composed-run.ts` (:174 replaced, +2 at :1237, +1 at :1305; so `rebuild` is :1628–1632);
  - `run-broker.ts` (+2 after :131, +5 after :449);
  - `run-egress.ts`, `egress`' `broker.ts` and `client.ts`, `broker-support.ts` and `live-safety.test.ts` (T94n.4a's entry last, :245–246).

**New facts the contract now states.**
- **Every composed run has a workspace root.** `composed-run.ts:1065–1072` refuses one without it, and the workspace is first in `write.allow` (`compile.ts:165–168`).
  - The backend's base and a command's default `cwd` are the first write-allowed subtree (`backend.ts:274–277`, :470–474). So a root that is only read never becomes either.
  - Without this, a placement whose only read subtree was the mount would take it as its base.
- **The `write` section is emitted only with a `write.allow` rule** (`compile.ts:186`). With none, only the run temp is writable (`profile.ts:194`).
- **A rule over an absent path renders** through its existing prefix (`backend.ts:176–184`). So the root may be added to every run before any mount is made.
- **The close uses an existing member.** `HostPort.freshWorkspace(root, [])` (`host.ts:67`) empties a root. A new `CompositionHost` member would move `sdk`'s report, so it is a stop.

**Ruling 3, point 4's check: no landed case reads a composed run's `exec` profile bytes or digest, except as named.** Searched over `packages/sdk/test` and `tooling/test`, with the two `sdk` test files T94n.4 and T94n.4a added read at 848e39a5.
- **Read by `some` or by inequality only, so unchanged:**
  - `eval-path.test.ts:54–58` and :122–125: the subject's probed profiles, by `some` over `write.deny`;
  - `eval-path.test.ts:150–156`: the verifier's `started.profile` against the subject's `probe.profile` digest, by `not.toBe`. They stay unequal, since their workspaces differ;
  - :205–214, the no-forbid mutant, by `some`.
- **Other `probed` readers:**
  - `broker-support.ts:217` (`probedListener`, the `net` endpoints only);
  - `engine-held-answer.test.ts:568–` (the probe's dimensions, not the profile).
- **Their own compiles, not a composed run's:**
  - `placement.test.ts:283–293`, `policy-files.test.ts:260–272`;
  - `tooling/test/mcp-sandbox.test.mjs`, `verifier-sandbox.test.mjs` and `verify-protected.test.mjs`;
  - `sdk-macos.test.mjs:207–228`.
- **Not a sandbox profile:**
  - `composed-admission.test.ts:259–275`: a hand-built admission (`profile: {}`, `probe.profile: H("2")`);
  - `definition.test.ts:177` and `docs.test.ts:106–107`: the design-debt records' `profile`;
  - every `envelope: { profile: "default@1" }`, and `PROFILE`, a deployment profile.
- **No golden digest.** No `sha256:` literal of 16 or more hex digits is in `packages/sdk/test` or `tooling/test`.
- **The bound record.** `authority.grants.bound` digests each placement's probe report (`admit.ts:681–684`), and no case pins that digest. The root derives from the run's id, so a resume's recompile probes the same profile.
- **The real backend.** `sdk-composed-containment.test.mjs` asserts the OS's denials and reads no profile.

**So no landed assertion changes,** and none is named.

**Committed obligations naming T94n.5, found by a grep at d689ffb0:**
- ADR-331 decision 4, with T94m.2's contract :231: the push for a networked `mcp-stdio` placement. Round 1 and review 1 missed it. It is now T94n.5b's (§ 12).
- D-T94n.4a-1 reading (9) and T94n.4a's contract :135: MCP grants. These are T94n.5b's.
- T94l.1's contract :130: the only credentialed route the decider meets. This is T94n.5b's.
- T94n.4a's and T94n.4b's Plan lines name T94n.5 as the next insert, which holds.

## 3. Design point 1: the read-only root

- **Its form.** `PlacementInput` is in `authority/src/compile.ts:43–49` and its API report (`api/index.api.json:1684–1696`).
  - `RecordedAuthority.placements` (`admit.ts:196`) is passed in by the caller, not read from a record. So the member is no `contracts` change.
  - An added optional member sizes `signature-changed` (chain notes, T94d). `ComposedRunRequest.placement` is a `Pick` of named members (`composed-run.ts:235`), so `sdk`'s report does not move.
- **The compile** (`profileFor`, :136–192). `read.allow` takes the workspace, then the `fs.read` grants' includes (:152–156). `readOnly` appends `subtree(root)` last.
  - `write.allow` exists only for `exec` (:165–168). A grant over `/**` contains any root, so dropping the rules inside it is not enough: `write.deny` gains the root and its parent. The renderer writes the denies after the allows (`profile.ts:216–224`).
- **Admission** (`checkPlacements`, :355–383) adds three checks: an absolute root, `exec` only, and no overlap with any workspace root. A protected root inside the root is refused by the renderer (`profile.ts:195–205`).
- **The forms weighed** (round 1's table, unchanged):

  | form | box read-only | decision held | no `contracts` change | adds no mechanism | taken |
  |---|---|---|---|---|---|
  | a host grant (ruling 3: never asked) | yes | yes, per effect | yes | yes | yes |
  | coding@1 rebased onto the root | yes | no: every `fs.write` naming the root permitted | yes | no | no |
  | an `authority`-derived grant | yes | narrow | no: the recorded `origin` is a closed list | yes | no |
  | `.heniochos/**` in the workspace | yes | no: the floor forbids the write | yes | yes | no |
  | a second sandbox core | yes | yes | yes | no: a core per run | no |

## 4. Design point 2: the mount

- **Root on every run** (ruling 3, point 4).
  - A host grant over `<temp>/skills/**` compiles into every `exec` placement's `write.allow`.
  - Without the parent's deny on every run, one run's commands could rewrite another's mount, or plant a link at its path before it exists, through which `canonical` resolves (`backend.ts:176–184`).
  - The root is `<temp>/skills/<run>` (`host.ts:121`), not a placement's run temp, which the renderer makes writable (`profile.ts:193–194`).
- **The materialisation** (ruling 3, point 3).
  - It is T48's effect over the `exec` placement's session, with origin `kernel` and `HOST_MEDIATION` (`run-parts.ts:219–254`).
  - It is decided with `approverEligibility: "unattended-deny"`, so `decide` gives it no channel (`decide.ts:214–225`, :317): an unmatched requirement or an ask-only grant denies.
  - An answer could not land:
    - a non-permit's begin returns the pending view at once (`gate.ts:1010–1011`);
    - the call refuses `workspace_partial` (`materialize.ts:351–359`);
    - an approve's step lookup throws `recovery_unsupported` for a tool with no step (`run-takeover.ts:292–297`).
  - The scope's mode must be `create`, since `fs.write` matches the mode exactly (`scopes.ts:168–170`, :673).
- **Where it is triggered.** In `activate` (`run-skills.ts:342–400`), after its append (:392–396), and only when the activation is new (`!prior`) and the tree holds a script (`skills.ts:501–503`).
  - The activation is a principal's invocation (`by: "principal"`, :354), not a model tool call.
  - A stop there would need a command dispatched with its probe first (ADR-337 decision 6), so the in-doubt case stays a reading (reading 3). AC5 shows the predicate at the unit layer instead.
- **The mount table** is T94n.5's output and T94n.5a's input. It holds each mount's path, tree digest and outcome. A resumed run's table starts empty; see § 11.
- **The close** empties the root through `freshWorkspace(root, [])` (`host.ts:67`), which leaves an empty owner-only directory, and only after a mount was made.

## 5. The split (ruling 4, point 5)

**The whole after review 1** is about 1,010 at the earlier prices, about 2,830 at 2.8 times. Without deliverable 4 it is about 707, about 1,980 at 2.8 times, so it splits again. **The seams weighed:**

| seam | T94n.5 at 2.8× | the next part at 2.8× | judged |
|---|---|---|---|
| **A (taken):** the export, the root and the mount here; the script's execution in T94n.5a | 1,165 | 1,028 | Each part widens one thing with its own cases: here a read and a decided host write, there an execution. The mount, landed but unused, fails closed. |
| B: the export and the root here (forms only); the mount and the script in T94n.5a | about 566 | about 1,400 | Rejected: T94n.5a near the budget's edge, and this ticket a form with no caller. |
| A with the export moved to T94n.5a | 975 | 1,218 | Rejected: less balanced. The moved text already reads "nothing in this ticket calls it", true here. |

**What seam A costs.** The mount now needs a composed case of its own (AC3, about 62), which the script case carried before. The predicate's unit case (15) and the close leg (4) answer "every new behaviour has a test". Each part also carries its own version, `TESTS` and shared lines.

**The three parts:** about 416, 367 and 354 at the earlier prices (1,137 in all): 874, 771 and 743 at 2.1 times; 1,165, 1,028 and 991 at 2.8 times. None passes 1,750. The 2.8-times total is 3,184, against 2,830 unsplit. The difference is the split's own lines and ADR-331's push (§ 12).

## 6. The versions

| package | from | to | size | approval |
|---|---|---|---|---|
| `authority` | 0.10.0 (T94n.4b's) | 0.11.0 | `signature-changed` (`PlacementInput.readOnly`) | ruling 2 for T94n.5, point 6 |
| `instructions` | 0.3.0 | 0.3.1 | `export-added` | none |
| `sdk` | 0.15.0 (T94n.4c's close, expected unmoved [T94n.4c]) | as the gate sizes it, expected unmoved | range `^0.11.0` on `authority` | — |
| `contracts` | 0.35.6 | unchanged; any change a stop | — | — |
| `egress` | 0.6.0 [T94n.4c] | unchanged | — | — |

`sdk`'s report reaches `authority` only through `* as authority` (`sdk/api/index.api.json:799`), which T94n.4b's 0.10.0 left unsized. Its report has no member for the root, the mount or the table.

## 7. The security checks and their cases

| check | case that fails without it |
|---|---|
| the root in `read.allow`, never `write.allow`, no read beyond it | AC2 (the `write.allow` mutant; no new rule beyond the root); AC3's box and its workspace-mount mutant |
| no command writes under any run's mount, even under a host grant over the parent | AC2's missing-deny and missing-parent-deny mutants; AC3's second host grant |
| the materialisation one decided effect, host grant only, never asked | AC3; AC4 (unattended and attended) with the asking mutant |
| a mount in doubt never recovers through the workspace's step | AC5's predicate and its mutant |
| no key, secret or credential in a body, record or log | AC6's scan |

**Host safety** is the START's: no network, per-test roots, `kek-file` custody, fake credentials, and no real `sandbox-exec`. No script runs.

## 8. The census

- **No cell holds a skill.** Every cell's `exec` placement gains the read-only root and its parent's deny. No census check reads a profile, and no cell materialises.
- **No new seam and no entry** (ADR-323 decision 8).

## 9. The binding table, the size and the PHASE LOG

| row | at d689ffb0 | at the insert | at the close |
|---|---|---|---|
| D-T94-1 | OPEN; its last note the coordinator's at T94n.4b's insert (2026-12-07); T94n.4c's notes follow [T94n.4c] | a note naming T94n.5 and the split | a note on the part landed |
| D-T81-5 | OPEN; the last note: T94k.2 met all but the script clause | none: T94n.5a's insert notes it (`ledger-lines.md` § 8.1) | a note: the read-only mount met; the flip stays T94n.5a's |
| D-T82-4, D-T94n.4a-1 | OPEN | none: T94n.5b's (§ 8.2) | none |
| D-T48-3, D-T94k.2-1, D-T94n-1, D-T94n.2a-1, D-T82a-1 | OPEN | none | none |
| T94k.2's contract | notes to 2026-12-02 (:442, :444) | one amendment note: the export and the mount here, the execution T94n.5a's | — |
| T117's and T94k.1's contracts | — | none: T94n.5a's and T94n.5b's | — |
| REQ-DX-110 | indexed to T94 | stamped as a part; one reqindex warning | — |
| REQ-SEC-517 (T48), REQ-SEC-321 (T81, its tree only) | owned by landed tickets | bound, not stamped | named in the PR |

**The size by file** (the contract's table gives each deliverable):

| file group | earlier | 2.1× | 2.8× |
|---|---|---|---|
| `instructions/src` (the export) | 35 | 74 | 98 |
| `instructions/test` (red first) | 33 | 69 | 92 |
| `authority/src` (the member, compile, admission, the parent's deny) | 58 | 122 | 162 |
| `authority/test` (the root's cases and three mutants) | 71 | 149 | 199 |
| `sdk/src` (the root 13, the materialisation and table 55, the predicate 8, the close 5) | 81 | 170 | 227 |
| `sdk/test` and support (AC3 82, AC4 33, AC5 15) | 130 | 273 | 364 |
| versions, ranges, `TESTS`, shared lines | 8 | 17 | 22 |
| **total** | **416** | **874** | **1,165** |

- **The band.** At 2.8 times the middle is about 1,165, under about 1,750, so this is DRAFT-READY.
- **The checkpoint** comes before the mount's cases: deliverables 1 and 2 with their cases, deliverable 3's `src`, and the version lines. That is about 281 (590 at 2.1 times; 787 at 2.8 times).
- **The stop-past figure** is 1,750 × 281 / 416 ≈ 1,182.

**The PHASE LOG line** is 1,551 bytes with its placeholders (UTF-8, newline excluded). Filled with a 10-character date and `stevenvitali/heniochos-spec1-t94n-4c`, it is 1,575 bytes with a 7-character base and 1,608 with a 40-character one. Each is under 2 KiB.

## 10. The validator's dry run

- **What it ran on.** It ran once after the last edit, in the foreground, in tree mode, on a fresh `git archive d689ffb04afdc56042c69aeeb4f1deb9cdae7526` copy in scratch. It used TMPDIR and a `mktemp` shim in scratch, `--json` into scratch, and the clock's stamp.
- **What was placed,** each once:
  - T94n.4c's `final/` chain row and contract (`68e1a24e…`, `ab3f7a46…`), directly after DOC.0's `95n` row, as a stub with no CURRENT STATE or PHASE LOG of its own;
  - this insert's chain row directly after the stub's, its contract, and its Plan extensions line;
  - CURRENT STATE (`nextTicket: T94n.5`, `updatedAt`) and the PHASE LOG line;
  - T94k.2's amendment note and D-T94-1's note.

  The placeholders were read as: `<base>` d689ffb, `<chainTip>` the copy's chain tip, `<rounds>` 2. § 8's lines belong to the moved parts' inserts and were not placed.
- **The result** is recorded in the return. Nothing was edited after the run, and the copy was then deleted.

## 11. T94n.5a, the script's execution on the mount (moved; for its drafter)

- **What moves.** Numbers are the review-1 draft's (`r1-applied/095n_T94n.5__skill-scripts-and-mcp-egress.md`, `cbdf0992…`):
  - deliverable 3, all but the mount's root, materialisation, recovery and close: `skill.script` on `SKILL_SOURCE`, its definition over deliverable 1's export, the routing, each call's `ScriptRun`, the mint exclusion, and the per-call hash;
  - deliverable 6's first assertion (`composed-skills.test.ts:145`, with the comments at :10 and :138; `toolu_6` at :72 and :150);
  - AC3 less its first bullet; AC4; AC5's second bullet and its third bullet's refused script call; AC8's script half;
  - Notes' design point 2 (the five departures from T94k.2's notes § 13) and readings 3 (the script's half) and 7.

  Round 1's notes § 3 (`round-1/notes.md`) has the evidence.
- **Depends on:** T94n.5 (the export, the read-only root, the mount and its table); T94n.3's guard `tool` directive (`run-budget.ts:241`); T94n.4c only for the `TESTS` order.
- **Anchors** (each file unchanged since 73d86daa, so the draft's anchors hold at 848e39a5):
  - `run-tools.ts`: `SkillExecutor` :297–300, `runsInPlacement` :306–308, `proposalOf` :435, `adapter` :475, `observed` :664, `seams` :683–720 (the credential condition :691–693), `execute` :757;
  - `run-skills.ts:162`; `scripts.ts` :48–94 and :126–271; `skills.ts` :784–834 (:797–801);
  - `run-budget.ts:241`; `run-approvals.ts:70`; `kernel.ts` :1958–1960 and :2149–2154; `intake.ts` :327–329 and :348.
- **New since the draft:**
  - The executor reads T94n.5's mount table. A call naming a skill whose mount is unmade or refused is refused before any effect, with nothing run (a leg of about 6).
  - A resumed run's table starts empty, while the mount stays on disk until the terminal. Say whether a resumed run's mount is found at its derived path and judged by the per-call hash, or is refused.
  - AC3's script case needs the host's grant over the mount (`fs.write`, mode `create`) beside the command's grant.
- **Versions.** Only `sdk` can move, as the gate sizes it from T94n.5's close; it is expected unmoved, since `SkillExecutor` and the definition are internal. `instructions` 0.3.1 and `authority` 0.11.0 are used, not moved.
- **What it owns:**
  - D-T81-5's note at its insert and its flip at its close (the date rule);
  - T117's script-leg note (`ledger-lines.md` § 8.1);
  - a REC.2 row at its close, with readings 3 (the script's half) and 7 and its ADR's.
- **Size** (the draft's prices, less the materialisation leg, which moved here, plus the unmade-mount leg):

  | part | earlier | 2.1× | 2.8× |
  |---|---|---|---|
  | `sdk/src`: the definition, executor and `ScriptRun` 160, the routing 10, the mint exclusion 20, the per-call hash 10 | 200 | 420 | 560 |
  | `sdk/test`: § 13's script case with its checks and mutants 140, the tamper leg 10, the unmade-mount leg 6 | 156 | 328 | 437 |
  | the landed surface assertion and comments | 6 | 13 | 17 |
  | versions, `TESTS`, shared lines | 5 | 11 | 14 |
  | **T94n.5a** | **367** | **771** | **1,028** |
- **Proposed checkpoint:** the `src` before the script case, about 200 (420 at 2.1 times; 560 at 2.8 times), stopping past about 954 (1,750 × 200 / 367).

## 12. T94n.5b, credentialed MCP egress (moved whole; for its drafter)

- **What moves** (the review-1 draft's numbers):
  - deliverable 4 whole;
  - deliverable 6's second assertion (`authority/test/compile.test.ts:204–209`, with review 1's predicate);
  - `sdk` 0.16.0: `signature-changed` on `ComposedRunRequest.mcp.presets` alone, approved by ruling 2 for T94n.5, point 6, and re-pointed here;
  - AC6, AC7 and AC8's MCP scan;
  - Notes' design point 3, "Settled" items 5 and 6, and readings 3 (the start's half), 5 and 6.

  Round 1's notes § 4 has the evidence.
- **New, which the draft and review 1 missed: ADR-331 decision 4 (T94m.2).** It reads: "Where one gains egress (addendum 21, item 31), T94n.5 adds it to the one push at each opening." So a networked `mcp-stdio` placement joins the turn's push (`RunBroker.turn`, `run-broker.ts:153–157`; `pushed`, :233), so that its refusals count in the turn.
  - The landed `composed-mcp.test.ts` case, whose one push names the model placement, holds for a server with no preset.
  - About 35: `src` 10, a case 25.
- **Depends on:** T94n.5 (`authority` 0.11.0); T94n.5a (the order and `sdk`'s version only); T94n.4c (the stand-in gone; `egress` 0.6.0).
- **The consult once the stand-in is gone** (ruling 4, point 3).
  - `openPlacement` loads the server's placement with the start's effect as its origin (`run-broker.ts:513`), and every consult of it carries that origin (`egress/src/broker.ts:546–550`, :597).
  - So T94n.4's credential mode with an origin decides it unchanged (`egress/src/client.ts:256–286`): it decides and records a `secret.use`-only effect, runs the flow check, and permits `{ binding }`.
  - No MCP request makes a no-origin consult. T94n.4c's request check answers only no-origin consults and denies any not from the model placement [T94n.4c], so an MCP consult never meets it.
- **Anchors re-taken at 848e39a5.** `run-broker.ts` moved +2 after :131 and +5 after :449 since 73d86daa.
  - `run-broker.ts`: `execPolicy` :328–338; admit's bindings :387–428 (`credentialed` :422–427); `binding` :455–462; `secretUse` :463–468; `dispatch` :469; `openPlacement` :504–524; `closePlacement` :525–528; `push` :529–543; `declares` :558–562.
  - `run-egress.ts`: `record` :149–186 and the decider's deps :187–196. T94n.4c rewrites the path with no origin [T94n.4c].
  - `composed-run.ts`: `mcp` :251, `others` :822; `run-mcp.ts`: :69–82, the start's requirement :181–190; `compile.ts`' `egressFor` :195–284 (its `exec` guard :232); `tools-mcp/src/client.ts` :67–77 and :300–320.
- **Versions.** `authority` moves from T94n.5's 0.11.0 as the gate sizes `egressFor`'s internal change (a patch expected); `sdk` moves to 0.16.0 as approved, its range `^0.11.0` holding; `egress` 0.6.0 [T94n.4c], `tools-mcp` and `contracts` are unmoved.
- **What it owns:** T117's MCP note, T94k.1's note and D-T82-4's note (`ledger-lines.md` § 8.2); the notes owed on D-T94n.4a-1 reading (9) and on T94n.4a's (:135), T94m.2's (:231; ADR-331 decision 4 goes in its ADR) and T94l.1's (:130) contracts; and a REC.2 row at its close, with readings 3 (the start's half), 5 and 6.
- **Size:**

  | part | earlier | 2.1× | 2.8× |
  |---|---|---|---|
  | `authority/src`: the `mcp-stdio` compile | 25 | 53 | 70 |
  | `authority/test`: its case and mutant 48, the landed assertion 8 | 56 | 118 | 157 |
  | `sdk/src`: configuration 15, binding 35, load 15, ADR-331's push 10 | 75 | 158 | 210 |
  | `sdk/test`: the composed cases 165, the push case 25 | 190 | 399 | 532 |
  | versions, `TESTS`, shared lines | 8 | 17 | 22 |
  | **T94n.5b** | **354** | **743** | **991** |

  At 2.1 times the rounded rows sum to 745.
- **Proposed checkpoint:** `authority`'s compile with its case, `sdk`'s `src` and the landed assertion, about 159 (334 at 2.1 times; 445 at 2.8 times), stopping past about 786 (1,750 × 159 / 354).

## 13. Points for the coordinator

1. **The contract is renamed** `095n_T94n.5__read-only-skill-mount.md`, and the old working file is removed. The chain row, the accepted-warning line and the validator use the new name. The moved parts' file names in `ledger-lines.md` § 8 are proposals.
2. **The seam** is the one the coordinator expected (§ 5). The export stays here.
3. **ADR-331 decision 4's push** is a committed obligation on unit 6 that the draft and review 1 missed. It is priced into T94n.5b (§ 12).
4. **The operator's answer** (addendum 26, item 38) says "T94n.5 proceeds as drafted; skill scripts ship and D-T81-5's script clause closes". Under ruling 4's split, both now happen at T94n.5a's close, and the mount, its per-call hash and its read-only box are unchanged in substance. This is not put as an operator point: the split is the coordinator's sizing ruling.
5. **The real-backend mount case** is noted for T94n.8's drafter, at about 126 at 2.8 times.
