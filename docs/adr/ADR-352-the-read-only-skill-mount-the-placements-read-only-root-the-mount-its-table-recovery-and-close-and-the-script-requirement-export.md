# ADR-352: The read-only skill mount: the placement's read-only root, the mount, its table, recovery and close, and the script requirement export

- **Status:** Accepted
- **Date:** 2026-12-07
- **Ticket:** T94n.5
- **Requirement ids:** REQ-DX-110, as a part: the composed run's skill mount. That is its read-only root on every run's `exec` placement, its materialisation, its mount table, its recovery check and its close, as `sdk` assembly code over the `authority` and `instructions` forms this ticket adds. T94 and the other inserts stamp their own parts, and T94o closes the id. Bound, not stamped: REQ-SEC-517 (T48's: the mount's materialisation is one idempotent effect keyed by manifest and session, never served partial) and REQ-SEC-321 (T81's, its content-addressed tree only: the mount holds the admitted tree at its digest; its script clause is T94n.5a's).
- **Spec:** SD-092 (the materialise effect, T48), SD-142 (the tree digest, T80) and SD-164. Builds on ADR-185, ADR-307, ADR-316, ADR-322, ADR-323 and ADR-335, and rewrites none of them.

## Context

T94k.2 cut a skill script's execution, with the `instructions` export that builds its requirement, to a later insert with an `authority` change. No form inside `sdk` could show a skill's admitted tree read-only to a script's command: `PlacementInput` took no read-only root, and no shipped grant covers a write outside the workspace (coding@1's writes rebase onto the writable roots). The operator approved the read-only mount (addendum 26, item 38, "Approve read-only mount (Recommended)"): commands may read, never write, the admitted files of skills that hold scripts, at a per-run mount checked by hash on every call. These decisions shaped this ticket. Each is a gitignored work file in `docs/planning/work/_coordinator/`:
- **The operator's decisions:** `2026-11-20-operator-decisions.txt`, SHA256 `5d44199c215bf30650b34b3b2e0c6f8639338f9c714596ba3538859905537797` (addendum 26, item 38; addendum 21, item 31, decision 3, is T94n.5b's).
- **Rulings 1 and 2 for T94k.2:** `2026-12-02-T94k.2-ruling-1.txt` (SHA256 `d5ff7bdb07c7ee73c144e791adcf5b3f47b117a3bd8b1b40bf1177181e8bb519`, point 3, the script cut) and `2026-12-02-T94k.2-ruling-2.txt` (SHA256 `97b19fd1d199c68b401f7747320140f407c616bf43d8bf6b526e88036c013802`, point 2, the export moved).
- **Ruling 1 for T94n.5:** `2026-12-07-T94n.5-ruling-1.txt`, SHA256 `929bc703b50a48cfc2de6ed7baef7cebced28dba0353daa7513ca3100ee0cfee` (the versions moved from).
- **Ruling 2 for T94n.5:** `2026-12-07-T94n.5-ruling-2.txt`, SHA256 `3345376645687a95d447f136da7e17bfbf5614dfafa3bbaec4ea348c89f82538`. It records the operator's answer, accepts the read-only root as drafted, approves `authority` 0.11.0 on `PlacementInput` alone, and sends the real-backend mount case to T94n.8.
- **Ruling 3 for T94n.5:** `2026-12-07-T94n.5-ruling-3.txt`, SHA256 `97365d5ec631edbe64eb6b5af6a3444b3c6ba83d1d2d0acecbe8d411cbfcb448`. The materialisation is permitted only by a host grant and never asks (point 3), and every composed run's box denies writes under the mounts' parent (point 4).
- **Ruling 4 for T94n.5:** `2026-12-07-T94n.5-ruling-4.txt`, SHA256 `707dbb37f00f9e2a5e2a89a29d061fc05a1e89c4e94c5a362cf1f0d7df19da63`. It sets the chain order, the re-anchor and the 2.8-times price, and splits unit 6 three ways (point 5).
- **Ruling 5 for T94n.5:** `2026-12-07-T94n.5-ruling-5.txt`, SHA256 `e129b29b6a5abff0a0cb057efbdc1791544c258c1aa5ee29b761dcccba511de2`. The root goes on at the start, the resume and the verifier through one derivation; `write.allow` drops every rule inside the mounts' parent; the mount table is its own module; the trust case's input moves.

## Decision

1. **The read-only placement root** (`authority` 0.11.0; deliverable 2).
   - `PlacementInput` gains `readonly readOnly?: readonly string[]`: absolute roots an `exec` placement reads and never writes. It is `authority`'s own type, not a `contracts` one.
   - `checkPlacements` refuses `config_invalid`, at `["placements", i, "readOnly"]`, a root that is not an absolute resolved path or is `/`, a root on a placement whose kind is not `exec`, and a root at, inside or containing any placement's workspace root.
   - `profileFor`: `read.allow` is the placement's other rules, then each root as a subtree, last. `write.allow` drops every rule at or inside a root's parent. `write.deny` gains each root and its parent as subtrees. A placement with no `write.allow` rule still compiles no `write` section.
   - A placement with no read-only root compiles byte for byte as before: AC2's case checks the profile's digest measured at the base. The root adds no grant, no decision rule and no egress, and reads nothing beyond itself.
2. **The run's mount root** (`sdk`; deliverable 3).
   - The root is `<temp>/skills/<run>`, where `<temp>` is `compositionRoots(…).temp` and `<run>` is the first 32 hex digits of the run id's `digest`, the same at a resume. `mountRootFor` derives it, and `withMount` adds it as the `exec` placement's read-only root. Both are internal to `run-parts.ts`.
   - `withMount` is applied at three sites: the start's admission (`composed-run.ts`), the resume's placements, which feed the reopen, R21's check and the reopened compile (`composed-resume.ts`), and the eval verifier's placement (`eval-scorer.ts`, `<run>` from the scoring run's id). The verifier's root is never made.
   - So every composed run's box, at its start and its resume, and every verifier's, reads its own root and denies writes under the mounts' parent. A host grant over `<temp>/skills/**` lets no command write any run's mount, and the backend's base and default `cwd` stay the workspace's.
3. **The materialisation** (`skillMounts` in `run-parts.ts`).
   - At a skill's first activation in the process, after its body's group commits, `run-skills.ts` calls the composition's `mount` hook when the tree holds a script.
   - "Holds a script" is the loader's rule: a file under `scripts/`, or one beginning `#!`. The activation's executable summary is keyed content that no record names, so the store keeps no copy to read back. The hook reads the installed tree again through `instructions`' `treeDigest`, and applies the rule only when the digest is the admitted tree's.
   - The tree is copied to `<root>/<tree digest hex>`, the skill's mount, through T48's `materializeWorkspace` over the `exec` placement's opened session. Its manifest has one `local` entry, `"."`, over the installed root, `readOnly: true`.
   - It is its own decided `workspace.materialize` effect through the run's gate: origin `kernel`, `HOST_MEDIATION`, its requirement `fs.write` over `<mount>/**` in mode `create`, and its request scope `{ include: ["<mount>/**"], except: [] }`.
   - It is decided in the run's context with `approverEligibility: "unattended-deny"`. No shipped preset grants it, so only a host grant permits it, and it is never asked, attended or not.
   - A denied, refused or failed copy leaves the mount unmade, and the activation stands. A skill with no script, and a second activation, materialise nothing.
   - The workspace's copy and the mount's go through one `materialization(inputs, target)`. The workspace's target keeps its landed scope, mode and context.
4. **`prior` matched by key** (a fix to `sdk`'s own binding of D-T48-3's `prior`). `prior` took the run's last `workspace.materialize` intent whatever its key. With two copies in one run, a mount after the workspace's would have read the workspace's settled effect and refused `workspace_partial`. A resumed workspace hook after a denied mount would have read the mount's. `prior` now takes the last intent whose stored `key` is the one asked for, or whose arguments cannot be read, which is the landed behaviour for a run with one copy.
5. **The mount table** (`mount-table.ts`, internal). For each activated script-holding skill it keeps the mount path and tree digest with the outcome: `materialized`, or `refused` with its code. T94n.5a's executor is its one reader. This ticket reads it only in its unit case. A resumed run's table starts empty, and how a resumed run's mount is treated is T94n.5a's.
6. **Recovery** (`copiesWorkspace`, beside `materializeStep`). `rebuild` calls `materializeStep` only when the stored arguments' `root` is the workspace's root. A skill mount's copy in doubt has no step, so the table refuses it (ADR-335), and a partial mount is never served.
7. **The close.** `closingWith` gains an `ended` callback, called after a run's terminal exit and after its broker closes, at the start and at the resume. It is `skillMounts`' `close`, which empties the run's mount root through `CompositionHost.freshWorkspace(root, [])`, as a best effort, whenever this process began a copy. `CompositionHost` gains no member.
8. **The `instructions` export** (`instructions` 0.3.1; deliverable 1). `scriptRequirement(request: ScriptRequest, mount: string): Result<CapabilityRequirement, Refusal>`.
   - It checks the call as `intentOf` does and normalises the path through the file lookup's own rule. `relative` moves from `skills.ts` to `scripts.ts`, and `skills.ts` imports it.
   - It builds the exact `exec` requirement: the interpreter, `<mount>/<path>` and the arguments, with `cwd` the mount and `network: "none"`.
   - `intentOf` builds through it, and refuses `script_invalid` if the requirement's path word is not the found file's. A malformed call refuses `script_invalid`, and a path the lookup refuses, `path_escape`.
   - Its consumer is T94n.5a's `skill.script` definition. Nothing here calls it.
9. **The points left to the worker.**
   - Tests: `instructions/test/script-requirement.test.ts` (AC1); `authority`'s cases join `compile.test.ts` (AC2); `sdk/test/composed-mount.test.ts` (AC3, AC4, AC6) and `sdk/test/run-mounts.test.ts` (the table and AC5).
   - The export is `scriptRequirement`. The hex length is 32. The manifest is built inline in `skillMounts`.
   - The table is `createMountTable` and `MountTable`, and the predicate is `copiesWorkspace`.
   - The emptying joins the existing close path, `closingWith`.
10. **The split and the versions.**
    - **The split** (ruling 4 for T94n.5, point 5). This ticket keeps the read-only root, the mount and the export. T94n.5a takes the script's execution on the mount: `skill.script` on the skill tool source, its definition over the export, its executor, routing and `ScriptRun`, the mint exclusion, the per-call hash, and the landed surface assertion. T94n.5b takes the credentialed MCP egress, whole.
    - **The versions.** `authority` 0.10.0 → 0.11.0, sized `signature-changed` on `PlacementInput` alone, a pre-1.0 major approved by ruling 2, point 6. `instructions` 0.3.0 → 0.3.1, `export-added`. `sdk`'s `authority` range is `^0.11.0`, and `sdk` stays 0.15.0. `contracts`, `egress`, `tools-mcp`, `sandbox`, `effects`, `tools` and `kernel` do not move, and neither does the lockfile.

## Consequences

- Every composed run's box reads its own mount root, which holds at most admitted trees' bytes, each already the model's through `skill_read`. It writes under no run's mount, even under a host grant over the mounts' parent. Until T94n.5a lands, nothing runs from the mount: it fails closed.
- A run with no host `fs.write` grant over its mount in mode `create` mounts nothing. T117's LV-07 script leg needs that grant.
- The test-only grant in AC3 names the mounts' parent, `<temp>/skills/**`. The engine mints each run's id, so no grant can name a run's own mount before it starts. That is also the host's form, and the box legs run under it.
- The engine world's test support gains `host` and `definitions` options, and `skillEngine` the skill's files and a per-world host. AC4's unattended run uses the reference definition with `mediation: "unattended"`, test-only.
- A resumed process empties the mount root only when it began a copy itself. Otherwise the root stays under the temp parent, as after a crash.
- **The readings for REC.2** (D-T94n.5-1):
  1. the materialisation is permitted only by a host grant and never asked, with the mounts' parent in `write.deny` on every composed run's `exec` placement, at its start and its resume, and on every eval verifier's placement as the check that keeps every command off every mount;
  2. the box of every composed run reads its own mount root;
  3. a mount's materialisation in doubt has no recovery step, shown by the predicate's unit case and by no composed case;
  4. the mount root is emptied after the terminal as a best effort, a crash, or a resumed process that began no copy, leaving it under the temp parent;
  5. the mount is made at a skill's first activation, whether or not a script is later called, and only for a tree that holds a script.
- **Consumers:**
  - T94n.5a, whose executor reads the mount table and digests the tree at each call;
  - T117, whose LV-07 script leg needs the materialisation's host grant;
  - T94n.7, whose intent revision carries the mount's `effects.effect.intended` and keeps its `root` readable for the recovery check;
  - T94n.8, whose composed REQ-SEC-521 check re-reads the `exec` placement's read-only root, and which may take the real-backend mount case;
  - T94o, whose docs page describes the mount;
  - REC.2, for the readings above.
- This decision meets ADR-322's Revisit trigger for the mount and the `authority` change. The trigger's `skill.script` half is T94n.5a's.

## Alternatives considered

- **Rebasing coding@1's `workspace: true` grants onto the root,** a decision-level write grant over it: rejected, since it grants a write where the operator's answer forbids one.
- **An `authority`-derived grant:** rejected. Its recorded `origin` is a closed `contracts` vocabulary, so a new origin would break it.
- **`.heniochos/**` as the mount's parent:** rejected, since its floor forbids the placing write.
- **A second sandbox core** for a read-only placement: rejected, since it adds a mechanism where the root suffices.
- **A mount step for a never-dispatched intent,** so an answer could land: not taken (ruling 3, point 3). It adds recovery machinery and widens nothing the operator asked for.
- **Reading the executable summary from the store:** not possible. The store holds no copy of keyed content that no record names.
- **Restating `intentOf` in `sdk`:** rejected, since the two would drift. The export is the one builder.

## Revisit trigger

Reopen when any of these happens:
- T94n.5a's executor treats a resumed run's mount, or needs the table to persist;
- a host must grant the mount by an approval rather than a host grant;
- a placement kind other than `exec` needs a read-only root;
- the real-backend mount case (T94n.8) shows the box reading or writing otherwise;
- REC.2 rules a reading above otherwise.
