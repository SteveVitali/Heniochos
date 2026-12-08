# T94n.5b: the drafter's notes

- **Drafted:** 2026-12-07T21:35:43Z (`date -u` at writing), by a fresh-context drafter on `claude-code/claude-opus-5-5/xhigh`, under the START `2026-12-07-T94n.5b-drafter-start.txt` (SHA256 `0afaf3f6866d54b1c63eec9763af314477c6342c1a76d624b94168e6ea42711f`, verified before reading).
- **Outputs:** `095n_T94n.5b__credentialed-mcp-egress.md` (the contract), `ledger-lines.md` and this file. Scratch was used for the validator's copy only and is deleted.
- **Revised:** 2026-12-08T01:30:39Z (`date -u` at writing), by the same drafter, under rulings 2 and 3 for T94n.5b (`2026-12-07-T94n.5b-ruling-2.txt`, SHA256 `d40c80b1ef635f337c266436b611040af4640b237a8f20b58bcd2043066c8b5a`; `2026-12-07-T94n.5b-ruling-3.txt`, SHA256 `657a56fbf7b60eeb1a3600902af9217bc3edf3e20221810f0dce105a6753a02a`; each verified before reading). Review 1's 18 replacements (`r1-applied/`) stand. This revision re-anchors at 5fa90da2 (T94n.5a's close), drops every bracketed T94n.4c, T94n.5 and T94n.5a tag, and writes ruling 2's size.

## 1. Inputs

Every work file the START pins was re-hashed before reading, and each matched: T94n.5's `final/` contract, ledger lines and notes; the review-1-applied whole and its notes (`round-1/notes.md` hashes the same as `r1-applied/notes.md`, `f87870d7…`); reviews 1 and 2 with review 2's replacements; rulings 2 to 5 for T94n.5; T94n.4c's `final/` contract and ledger lines; the operator's decisions; and the frozen chain notes (`9eca251c…`). The repository was read only through `git show`, `git ls-tree`, `git grep` at 848e39a5 and one `git archive` of d689ffb0. No file of T94n.5a's insert was read.

**The revision.** Ruling 3 and ruling 2 for T94n.5b and the frozen chain notes at 5fa90da2 (`_coordinator/2026-12-07-chain-notes-at-5fa90da2.md`, SHA256 `0e2d0a7fa705d60235aa4846f414d49d4de61533eee91fbdc2b119e83ad6c501`; the T94n.4c, T94n.5 and T94n.5a sections) were hashed before reading and matched, and the working files equalled `r1-applied/`. The repository was read only through `git show`, `git ls-tree` and `git grep` at 5fa90da2 (with `git show` at 848e39a5 for an old line's content and for byte comparisons) and one `git archive` of 5fa90da2 for the validator. ADR-351 and ADR-353, and the committed T94n.4c, T94n.5 and T94n.5a contracts, were read at the lines cited.

## 2. Placement

The chain row goes directly after T94n.5a's `95n` row (manifest :223 at 5fa90da2), before row `96` (T95). With T94n.5a landed, the validator's copy placed it there (§ 10), so no re-placement is needed. `<base>` is T94n.5a's close, 5fa90da2, and `<chainTip>` is `stevenvitali/heniochos-spec1-t94n-5a`, as the LEDGER reads there (:31); `nextTicket` reads T95 (:19).

## 3. Where T94n.5's final form departs from the whole, for this part

The whole is `r1-applied/095n_T94n.5__skill-scripts-and-mcp-egress.md` (deliverable 4; deliverable 6's second assertion; AC6, AC7, AC8's MCP scan; design point 3; "Settled" 5 and 6; readings 3, 5 and 6).

| the whole's form | T94n.5's final, and what this contract does |
|---|---|
| `authority` 0.11.0 carries both `PlacementInput.readOnly` and the `mcp-stdio` compile (deliverable 7) | T94n.5 takes 0.11.0 on `readOnly` alone (its deliverable 6). The compile is internal (`egressFor` is unexported), so it sizes from 0.11.0 as a patch, 0.11.1 (§ 6). |
| `sdk` 0.16.0 from T94n.4b's close | Neither T94n.5 nor T94n.5a moved `sdk` (ADR-353 decision 8; `sdk/package.json` reads 0.15.0 at 5fa90da2). 0.16.0 is sized from 0.15.0; another base is a stop. |
| The consult "never reaches T94n.4's interim `request` stand-in … which T94n.4b removes" | T94n.4c removed it (ruling 4, point 3; chain notes, T94n.4c). Every MCP consult carries the start's origin, so none is a no-origin consult, and T94n.4c's request check, which answers only those, never meets one. |
| `egress` unchanged at 0.5.0 | 0.6.0; `sdk`'s range `^0.6.0` (`package.json:41`). Still unmoved here. |
| Anchors at 73d86daa (`run-broker.ts:374–425`, :499–519, :326–340, :450–463, :554–557) | Re-taken at 848e39a5 at round 1, and at 5fa90da2 in this revision (§ 4). |
| `TESTS` after T94n.4b's last entry | After T94n.5a's two entries, the list's last at 5fa90da2 (`live-safety.test.ts:253–255`). |
| The mount root only on a run with a skill selection | On every composed run's `exec` placement, at its start and resume, and on every verifier's (ruling 5). An `mcp-stdio` placement takes none: T94n.5's admission refuses one there. No interaction with this part. |
| AC8's scan includes "No script call's request carries credentials" | That clause is T94n.5a's. This contract keeps the MCP scan (AC6). |
| No push for a networked server | Missed by the whole and review 1 (T94n.5 final notes § 12; review 2). Added as deliverable 4 and AC5. |

**Where this contract adds to the whole,** beyond ADR-331's push:
- **Design point 1** (§ 5.1), the bound routes only on the server's load, with AC4's no-grant leg and its mutant.
- **The tiers as one internal function with a unit case** (AC3). The whole names "a grant that two MCP placements declare binds over the first only" with no case; a composed case with two servers would cost about 46, and the unit case about 20.
- **The unknown key's refusal and the resume legs** (AC2). The whole names the `config_invalid` refusal with no case, and its configuration change reaches the resume's placements (`composed-resume.ts:163` calls `mcpPlacements` too), which R21 compares (`composed-resume.ts:174–193`). Without the resume site passing the presets, a resume of a networked server's run would be refused; so the leg shows the pass, and its mutant fails it.
- **AC1's two mutants and the uncredentialed-route leg.** The whole's AC6 had one mutant; the `net.connect` literal and the uncredentialed preset route are each a clause of its deliverable 4 with no case.

## 4. Anchors re-taken at 5fa90da2

Round 1 re-took the whole's anchors (73d86daa) at 848e39a5. This revision re-takes every anchor at 5fa90da2, T94n.5a's close, where T94n.4c, T94n.5 and T94n.5a have moved these files. Each was read with `git show 5fa90da2:<path>`, and the old line's content with `git show 848e39a5:<path>`.

| file | at 848e39a5 | at 5fa90da2 |
|---|---|---|
| `authority/src/compile.ts` | `PlacementInput` :43–49 (`presets` :48); `IP` :130; `networked` :180–190; `egressFor` :195–284: `add` :204–231 (its IP test :221–223), the `exec` guard :232, the grants :235–251, the presets :253–271 (digest :253–263, routes :268–270, id :269); `compileAuthority`'s comment :307, its issue :323–334 | :43–51 (:50); :137; :200–210; :215–304 (comment :214): :224–251 (:241–243), :252, :255–271, :273–291 (:273–283, :288–290, :289); :327, :343–354 |
| `sdk/src/defaults/run-broker.ts` | `turn`'s comment :152–158; `pushed`, `answered`, `current` :231–237 (`pushed` :233); the interrupt :245–249; `credentialed` :326; `execPolicy` :328–337; `admit` :346–442 (tiers :375–427; grants :376–383; model's policy :385–386; `onExec` :387–394, landed :392–393; bindings :395–407, `secret_unbound` :395–403; load :410–414; `bind` :415–421; `credentialed` :422–427); `turn` :445–449; `turned` :450; `binding` :455–462; `secretUse` :463–468; the dispatch's push :481–486; `openPlacement` :504–524 (raw load :513; :504–517); `closePlacement` :525–528; `push` :529–543; `hostPort` and `declares` :553–562 (`declares` :558–562) | :165–171; :244–250 (:246); :258–262; :339; :341–350; :359–455 (:388–440; :389–397; :398–399; :400–407, :405–406; :400–420, :408–416; :423–427; :428–434; :435–440); :458–462; :463; :477–484; :485–490; :503–508; :526–546 (:535; :526–539); :547–550; :551–565; :575–584 (:580–584) |
| `sdk/src/defaults/composed-run.ts` | `ComposedRunRequest` :227–254 (`mcp` :251); `named`, `opened` :676–682; `servers` :761; placements :821–822; workspace root :1065–1072; late admission :1426–1434; kept turn :1698–1703 (:1702); reconnection :1782–1784 (:1784) | :231–258 (:255); :698–705; :789; :849–850; :1093–1100; :1460–1468; :1739–1744 (:1743); :1823–1825 (:1825) |
| `sdk/src/defaults/composed-resume.ts` | placements :154–157 (`mcpPlacements` :156); R21 :167–186 | :161–164 (:163); :174–193 |
| `sdk/src/defaults/run-flow.ts` | `check` :512–517 | :544–549 |
| `sdk/src/defaults/run-tools.ts` | `seams`' credential condition :691–693 | :731–739; the observed handle :740 |
| `egress/src/client.ts` | `SecretUseDeciderDeps` :173–204; `credentialConsult` :241–286; `mint` :879–943 | :174–208; :238–295 (no-origin path :257–263); :888–952 |
| `sdk/test/live-safety.test.ts` | `TESTS` (no line named) | T94n.5a's entries, the last, :253–255 |

- **Unchanged byte for byte** from 848e39a5 to 5fa90da2 (each compared by SHA256), so their anchors hold: `sdk/src/defaults/run-mcp.ts`; `egress/src/broker.ts` and `src/secrets.ts`; `tools-mcp/src/client.ts`; `authority/src/scopes.ts`; `authority/test/default-ask.test.ts`; and in `sdk/test/`, `composed-mcp`, `composed-secret-use`, `composed-exec-credential`, `composed-exec-turn`, `broker-support`, `mcp-support`, `census.test.ts` and `census-world.ts`.
- **Re-read at the cited lines, holding:** `authority/test/compile.test.ts`, changed by T94n.5, with `PRESET` and `FULL` (:45–68), `npm-registry` (:49–57), the harness (:160–166, with :164), "the exec kind" (:204–209) and `it.each` (:222–230) where they were; `admission-support.ts:50`; `sdk/api/index.api.json:287–289`; `authority/api/index.api.json:1693`; `tooling/api/semver.mjs:16–18`; `sdk/package.json` (:3, :33, :41, :52); the spec at its pin (`116c9cc4…`; :2176, :2316, :2839, :4472).
- **One anchor widened:** `compileBindings` is :125–257 (its comment and body); round 1's :150–256, its binding loop, is kept beside it.
- **The tags.** Every bracketed T94n.4c, T94n.5 and T94n.5a tag is dropped: each claim was checked at 5fa90da2 (the versions, `TESTS`, the request check, the mount root, the exclusion), and none failed. Round 1's bracketed T94n.4 and T94n.4b attributions are replaced by an anchor (`egress/src/broker.ts:598–600`) or dropped where the sentence already names the ticket.
- **Anchors this revision adds:** `run-tools.ts:731–739` and :740; `run-egress.ts:220–229`; `run-broker.ts:465–476` (`modelRoute`); `egress/src/broker.ts:598–600`; `egress/src/client.ts:257–263`; `compile.ts:137` and :214; `live-safety.test.ts:253–255`; `composed-secret-use.test.ts:140–142`; `sdk/package.json:33`, :41 and :52; the committed contracts' lines (T94n.4c's :312; T94n.5's :17 and :155; T94n.5a's :17, :148 and :278).

## 5. The design and its evidence

### 5.1 Design point 1: the server's loaded policy keeps only its bound routes

- **The compile, as ruled** (ruling 2, point 5), puts every credentialed route of a bound preset on the placement, whether or not a grant binds it. `compileBindings` sets `credential.binding` only on a route a grant's destination matches (`egress/src/secrets.ts:150–256`).
- **A permitted route with no binding** consults nothing (ADR-346 decision 1: "A route with no binding … consult[s] nothing and run[s] as before"). `credentialPlan` (`secrets.ts:282–`) refuses a presented placeholder with no live binding (`placeholder_misplaced`), but a request presenting none has every credential header stripped and is forwarded.
- **So without the filter,** a server with a bound preset and no grant, or one whose grant binds over the model's or the `exec` placement's (the tiers), reaches its preset's upstream uncredentialed. The operator was asked whether "an explicit per-server grant let a secret be used through one third-party MCP server's own sandbox", the premise being that MCP servers get no network today. Network for a server with no grant of its own is not in decision 3.
- **The filter** is `sdk`'s, at the load (about 3 lines), with AC4's no-grant leg and the keep-unbound mutant (about 8). The compile, its digest and R21 are unchanged.
- **Not taken:** filtering in `authority`'s compile by the version's `secret.use` grants. The compile cannot see the tiers (`sdk`'s), so a grant the `exec` placement wins would still leave the server's route.
- **Kept** by ruling 2 for T94n.5b, point 2, so reading (5) names the filtered form.

### 5.2 Design point 2 and ADR-331 decision 4's form

- **The obligation.** ADR-331 decision 4: "Where one gains egress (addendum 21, item 31), T94n.5 adds it to the one push at each opening." T94m.2's contract (:110, :196, :231, :299) says the same, and ADR-331's Revisit trigger names it.
- **Why the push matters.** The broker counts each refusal per placement, turn and basis (`egress/src/broker.ts:362–374`), and the run binds its interrupt only for a placement and turn it pushed (`run-broker.ts:258–262`). Without a push, a server's third same-basis refusal interrupts nothing.
- **The form.**
  - `openPlacement` of a networked server (one whose compiled egress holds a route, whether or not design point 1 leaves its loaded policy one; review 1, finding 1) pushes the current turn and awaits it before `mint`, as `dispatch` does (:503–508). At a fresh start the servers start after the first opening (`composed-run.ts:1460–1468`), so `current` is 1; at a resume, `broker.turn(kept)` (:1743) precedes `mcp.connect()` (:1825).
  - `turn` pushes each open networked server beside the model's placement, and `turned` waits for all, so the turn's first model request waits for them, as it waits for the model's (`composed-run.ts:698–705`).
  - `closePlacement` drops the server.
- **Not taken:** pushing without awaiting. A server's request early in a turn could then count under the last turn.
- **The case** (AC5), in AC4's world. The pushes over two turns name the server after the model, and the server's open push precedes its `secrets.placement.minted`. Three same-basis refusals in turn 1 interrupt it, as `composed-exec-turn.test.ts:41–58` shows for the `exec` placement. AC4's no-grant server is pushed at its open and at the second opening, as the granted server is (review 1, finding 1).
  - The mutants: no push for a server (the interrupt leg fails: nothing is applied), a push at its open only (the pushes leg fails at turn 2), and a push only for a server whose loaded policy holds a route (the no-grant leg fails).
  - The landed `composed-mcp.test.ts:142–168` case, a server with no preset, holds: it is not networked, so it is pushed nothing.

### 5.3 The consult and the binding

- **Review 1 verified the MCP consult** at dd1f59e1: `decide` reads no state of the origin, `record` appends on the run's writer, and `verify` reads the consult's own mint. T94n.4c changed only the no-origin path (`egress/src/client.ts:257–263`), and its request check denies a consult not from the model's placement (`sdk/src/defaults/run-egress.ts:220–229`).
- **"One explicit grant per server placement"** is read as a host-policy `secret.use` grant whose destination only that server's bound preset declares (`round-1/notes.md` § 4). The tiers follow T117's note of 2026-12-02, the narrow form on record.
- **`mint` lists only routes with held bindings** (`egress/src/client.ts:888–952`), so a server's `PlacementCredentials` carry exactly its bound routes. `tools-mcp` passes them to the start unchanged.
- **The script's mint exclusion** (T94n.5a; ADR-353 decision 3), checked against the landed form. `seams`' credential condition leaves `held` undefined for `SKILL_SCRIPT_TOOL` (`run-tools.ts:731–739`), so the observed handle (:740) wraps no credentials, and `SkillCall.exec` is that handle, "with no credentials for a script" (:306). `composed-script-broker.test.ts` (:1–8) asserts no load, mint or revoke under the script's ordinal, a 407 on its dial, and `shell`'s load, mint and revoke. Credentialed MCP egress changes none of these. A server's credentials come from `openPlacement` on its own placement and go only to its start (`run-mcp.ts:208`, :221). `inputs.credentials`, the `exec` placement's, is untouched, and a grant the tiers bind over a server never enters `execGrants` (`run-broker.ts:405–407`). `ScriptRun` (`instructions/src/scripts.ts:84`, built per call in `run-skills.ts`; ADR-353 decision 2) is not touched.

## 6. Versions: what `pnpm api` and `pnpm semver` size, and why

- **`authority`.** The change is inside `egressFor` (`compile.ts:215`, unexported; its own comment, :214, "only an exec placement has any", is reworded, and no report reads it). `PlacementInput` already has `presets` (:50), and its API report entry (`api/index.api.json:1693`, `readonly presets?: readonly EgressPreset[]`) does not change. `compileAuthority`'s comment (:327) holds.
  - So `pnpm api` reports no drift, and `pnpm semver` sizes no change. `semver.mjs` fails a bump only when it is smaller than the largest change (:16–18), so any bump passes.
  - The contract records a patch, 0.11.1, for the compile's new behaviour. T94n.4a's precedent: its internal `authority` change took 0.9.1 (chain notes, T94n.4a, "What landed").
  - `sdk`'s `^0.11.0` (`package.json:33`) admits 0.11.1. A drift, or any size above a patch, is a stop, since any other `authority` change is a coordinator design point.
- **`sdk`.** `ComposedRunRequest`'s inline `mcp` type is in the API report (`api/index.api.json:287–289`), so `presets?` is `signature-changed`: a pre-1.0 major, 0.15.0 → 0.16.0 from T94n.5a's close. Ruling 2 for T94n.5, point 6, approved it, and § 12 re-points it here.
  - `RunBroker`, `mcpPlacements` and the tier function are not in the report (no match in `api/index.api.json`), so nothing else sizes.
  - T94n.5a did not move `sdk` (ADR-353 decision 8; 0.15.0 at 5fa90da2), so 0.16.0 is the next major-position bump; another version at the worker's tree is a stop.
- **Unmoved:** `contracts` 0.35.6 (no form needed), `egress` 0.6.0 and `tools-mcp` 0.1.0 (no source change), and `instructions` 0.3.1. The lockfile records no peer range, so it does not move.

## 7. The census

- **No shipped cell configures an MCP server** (`census.test.ts:77`: no `tools-mcp` kind in any shipped cell). So no census run starts a server, and none starts one with a bound preset.
- **The census broker stand-in's `turn`** (`census-world.ts:294`) is called exactly as today: with no networked server, the pushes are the model's and the `exec` placement's.
- **No new seam.** No cell sets `mcp.presets`, and the change adds no shipped component or `RunEnv` seam, so no entry is added and the world gains nothing.

## 8. The records, row by row

Each was read in full at 848e39a5 (DEFERRALS rows with every dated note; each contract's tail of `> Amended` notes) and compared at 5fa90da2. T94k.1's, T94n.4a's and T94m.2's contracts and the D-T82-4, D-T94n.4a-1 and D-T94m.2-2 rows are byte for byte unchanged. T117's contract gained T94n.5a's note (:34) and T94l.1's T94n.4c's (:494), each after the lines cited; D-T94-1 gained T94n.5's and T94n.5a's notes. None carries the note this insert adds.

| record | what it says at 848e39a5 | § 12 or START | this insert | where |
|---|---|---|---|---|
| T117's contract (:28, :32) | an `mcp-stdio` placement compiles no egress; the `authority` change and the operator's question unchanged | § 12 (T117's MCP note) | amendment note at insert | `ledger-lines.md` § 4.1 |
| T94k.1's contract (:172–173, :299, :416–417; note :493) | no egress, no grant over an MCP placement, no credentialed route; the `authority` change T117's leg | § 12 (T94k.1's note) | amendment note at insert; also re-points :493 and :172's "network `none`" | § 4.2 |
| D-T82-4 (notes of 2026-12-02) | "An `mcp-stdio` placement compiles no egress, so no grant binds over it" (twice) | § 12 (D-T82-4's note) | DEFERRALS note at insert | § 5.1 |
| D-T94n.4a-1, reading (9) | "MCP grants are T94n.5's under decision 3" | owed (§ 12) | DEFERRALS note at insert | § 5.1 |
| T94n.4a's contract (:135; also :275, :306) | the MCP egress and grants T94n.5's | owed (§ 12, :135) | amendment note at insert, covering :275 and :306 too | § 4.3 |
| T94m.2's contract (:231; also :110, :196, :299) | "no push for an `mcp-stdio` placement, for T94n.5" | owed (§ 12, :231) | amendment note at insert; ADR-354 records ADR-331 decision 4 | § 4.4 |
| T94l.1's contract (:130) | the only credentialed route the decider meets is the `exec` placement's | owed (§ 12) | amendment note at insert | § 4.5 |
| T94n.4c's contract (:312, confirmed at 5fa90da2) | ADR-351's consumers: T94n.5, "whose MCP placements meet the request check's placement rule" | not in § 12; found here | amendment note at insert | § 4.6 |
| T94n.5's contract (:17, :155) | T94n.5b takes the credentialed MCP egress, with ADR-331 decision 4's push | — | no note | § 4 |
| T94n.5a's contract (:17, :148, :278) | T94n.5b takes the egress; ADR-353's consumer, keeping the script's exclusion | ruling 1 for T94n.5b, point 5 | no note | § 4 |
| D-T94-1 | the inserts' notes; closes T94o's | START (each insert's) | coordinator note at insert; worker note at close | § 5.1, § 5.3 |
| D-T94m.2-2, reading (7) | "no `turn` for an `mcp-stdio` placement" (its MCP part standing after T94n.1a's note) | not in § 12; found here | worker note at close (the push lands then) | § 5.3 |
| REC.2 row | — | § 12 (readings 3's start half, 5, 6, and the ADR's) | D-T94n.5b-1 opened at close, eight readings | § 5.3 |
| ADR-331, ADR-348, ADR-351 | each names T94n.5 for an MCP part | — | no note (BM-ADR-01); ADR-354 records each | contract AC8 |
| D-T60-2, D-T82a-1 | LV-07 legs | — | no note: T117's | § 5.1 |
| D-T94n.4-1 | the `exec` path's readings | — | no note: the server's readings join its own row | § 5.1 |
| D-T94n.1-1, reading (4) | R21's bound | — | no note: the presets are part of the compiled egress it compares | § 5.1 |
| D-T59-5 | the broker's composition; pushes left to T94n.1 and T94n | — | no note: the server's push binds as the `exec` placement's does | § 5.1 |

## 9. Size

Prices: a part's case about 33 to 40 lines, an `sdk` composed case about 46, and a mutant about 15. The 2.8-times price is ruling 4's, used for the read budget, the checkpoint and the stop. Ruling 2 for T94n.5b, point 4, adds review 1's AC5 leg and mutant (about 23). Re-anchoring moved no figure.

| by deliverable | earlier | 2.1× | 2.8× |
|---|---|---|---|
| 1, the compile: `src` 25; AC1's case with two mutants 48 | 73 | 153 | 204 |
| 2, the configuration: `src` 15; unknown key 6; resume legs with mutant 24 | 45 | 95 | 126 |
| 3, binding, load, consult: `src` 53; tiers' unit case 20; AC4 165; no-grant leg 8 | 246 | 517 | 689 |
| 4, the push: `src` 10; AC5 with its no-grant leg and three mutants 63 | 73 | 153 | 204 |
| 6, the landed assertion | 8 | 17 | 22 |
| 7 and 8: versions, `TESTS`, shared lines | 8 | 17 | 22 |
| **total** | **453** | **951** (rows 952) | **1,268** (rows 1,267) |

| by file | earlier | 2.1× | 2.8× |
|---|---|---|---|
| `authority/src` | 25 | 53 | 70 |
| `authority/test` (AC1 48, the landed assertion 8) | 56 | 118 | 157 |
| `sdk/src/defaults` (configuration 15, tiers and bindings 35, load 18, push 10) | 78 | 164 | 218 |
| `sdk/test` (AC4 165 and its no-grant leg 8, AC5 63, AC3 20, AC2 30) | 286 | 601 | 801 |
| versions, `TESTS`, shared | 8 | 17 | 22 |

- **Against § 12's 354:** plus the tiers' unit case 20, the unknown key's and resume legs 30, design point 1's 11, AC5's interrupt leg 15, and review 1's no-grant push leg with its mutant 23. The rows above sum to 453.
- **The checkpoint:** `authority`'s compile with AC1 and the landed assertion (81), and `sdk`'s `src` (78), that is 159: about 334 at 2.1 times and about 445 at 2.8 times. The rest is about 294. Stop past about 614 (1,750 × 159 / 453).
- **The verdict:** at 2.8 times the middle, about 1,268, is under about 1,750, so the contract is drafted whole. The whole passes 1,750 only past about 3.86 times. At 5fa90da2 the chain notes give twelve landed ratios, from 1.13 to 2.85 times, the last three 1.93, 2.17 and 1.84, and keep code inserts priced at 2.8 (T94n.5a).
- **The smallest move a later unit can take:** AC2's resume legs with the resume site's presets (`src` 2, case 24; about 26, or about 73 at 2.8 times), to T94n.7 with the resume work.
  - Until then, a resume's placements carry no presets, so a run with a networked server is refused `unsupported_requirement` by R21 at its resume. That fails closed, and leaves no credentialed MCP request unchecked at any close.
  - The next smallest, AC5's interrupt leg, is the only case of ADR-331 decision 4's purpose, so it is not offered.

## 10. The validator, and the PHASE LOG line

- **Round 1** ran on d689ffb0 with the T94n.4c and T94n.5 stubs (86 warnings, 3 unaccepted, each expected). This revision's run supersedes it.
- **The run.** It ran once, in the foreground, in tree mode (`check-build-memory.sh . --json <scratch>`, `TMPDIR` and a `mktemp` shim in scratch), on a fresh `git archive` of 5fa90da2 (T94n.5a's close), with no stubs. The copy carried:
  - this insert's row directly after T94n.5a's (manifest :224), and its contract;
  - every line `ledger-lines.md` places: the Plan extensions line at the manifest's end; `nextTicket` T94n.5b and `updatedAt`; the PHASE LOG line at the log's end; the six `> Amended` notes; and the three DEFERRALS notes.

  The placeholders were filled for the run: `<date>` the run's stamp (2026-12-08T01:29:42Z) or its date, `<rounds>` 2, `<base>` 5fa90da, and `<chainTip>` `stevenvitali/heniochos-spec1-t94n-5a`.
- **The result:** exit 0, "no violations (86 warning(s))". Set against `BUILD/tools/accepted-warnings.txt` (SHA256 `4f56f1b45a2656c17dc6ab7c3a0e1bc4bc197530d8caf00c9976113902fbf322`, 85 lines, the last T94n.5a's reqindex line):
  - 85 warnings are on the list, and no accepted line went unseen;
  - 1 is not: this insert's reqindex line (`095n_T94n.5b__credentialed-mcp-egress.md`), which `ledger-lines.md` § 6 adds;
  - there is no `ledger` line, since `nextTicket` T94n.5b is the lowest unlanded row. No other warning appeared.

  The copy and the scratch directory are deleted.
- **The PHASE LOG line** is 1,608 bytes (UTF-8, newline excluded) as written, and 1,632 filled (`<date>` 2026-12-08, `<rounds>` 2, `<base>` 5fa90da, `<chainTip>` `stevenvitali/heniochos-spec1-t94n-5a`). Both are under 2 KiB. Each figure kept its width, so the counts equal round 1's.

## 11. The security checks and their cases (the START's five)

| check | case that fails without it |
|---|---|
| A server's grant only on its own placement, never matched by the run's commands, injected only after T94n.4's check | AC1's grant-destination mutant; AC3 with its every-placement mutant; AC4's never-shared legs, its bind-over-`exec`-too and raw-egress mutants, and its decided leg |
| A decision-1 grant or an `exec` grant never reaches a server's placement, nor the reverse | AC1's two mutants (grant destinations, `net.connect` literal); AC4's never-shared legs; T94n.4a's landed refusal (`default-ask.test.ts:338`) |
| The decision before the injection, and a forged fact denies | AC4's decided and check legs |
| A revoked grant denies mid-run, with nothing injected | AC4's revoked leg |
| No key, secret or credential in a body, record or log | AC6's `credentialCensus` scan |

Added beyond the five: a bound preset with no grant gives no egress (AC4's no-grant leg; design point 1), and a networked server's refusals count in the turn (AC5).

## 12. Points for the coordinator

1. **Design point 1** (§ 5.1) is kept by ruling 2 for T94n.5b, point 2: the server's loaded policy keeps only its bound routes. The contract and reading (5) say so.
2. **Design point 2:** the push form (§ 5.2), on compiled egress (review 1, finding 1), awaited at the open and answered together at each opening.
3. **The versions are confirmed at 5fa90da2:** `sdk` 0.15.0 and `authority` 0.11.0, with `sdk`'s ranges `^0.11.0`, `^0.6.0` and `^0.1.0`; `egress` 0.6.0, `contracts` 0.35.6, `tools-mcp` 0.1.0 and `instructions` 0.3.1. ADR-353 decision 8 records that T94n.5a moved none. So `authority` 0.11.1 and `sdk` 0.16.0 stand, and another version at the worker's tree is a stop.
4. **`authority` 0.11.1** is a patch for an unreported change, by T94n.4a's precedent. Recording no bump would also pass the gate; the patch is chosen so the behaviour change is versioned.
5. **Two records beyond § 12's list.** T94n.4c's contract takes a note (§ 4.6; :312 confirmed in the committed file, which has no `> Amended` note yet), and D-T94m.2-2 takes a close note on reading (7).
6. **T94n.5's and T94n.5a's contracts need no note.** T94n.5a's names this ticket at :17, :26, :148 and :278 (the last among ADR-353's consumers, keeping the script's exclusion), and T94n.5's at :17 and :155 (ruling 1 for T94n.5b, point 5). Round 1's T94n.5a lines (:108, :143, :272) were a stub's, and are replaced.
7. **The size** is ruling 2's: about 453, 951 and 1,268, the checkpoint 159 (445) and the stop past about 614. Re-anchoring moved no figure.
8. **The mint exclusion holds, untouched** (§ 5.3): a script call loads, mints and revokes nothing and gets 407, while `shell` still does all three, and credentialed MCP egress touches neither the script's observed handle nor its `ScriptRun`.
9. **The script's real-backend case is T94n.8's** (ruling 2 for T94n.5, point 7). The contract's Out of scope and `ledger-lines.md` § 7 say so beside the networked server's candidate case.
10. **The accepted-warnings list** has 85 lines; the validator's one unaccepted line is this insert's reqindex line (§ 10).
