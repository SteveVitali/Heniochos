# FIX.1 — Case-insensitive path denials

- **Sequence:** 95n of 148 (fix 1) · **Phase:** 1a · platform · **Kind:** ticket
- **Tag:** security fix
- **base_branch:** current checkout
- **Depends on:** T29, T30, T46, T48, T55, T61, T63, T94d, T94n.3, T94n.8
- **Run:** `implement-spec spec=docs/tickets/095n_FIX.1__case-insensitive-path-denials.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (ADRs and records not counted, as in § Notes' estimate; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.1 is a security fix at chain row 95n, directly after T94n.8 and before T94n.8a (planned) and T95. It is not one of T94's run-time inserts: the coordinator routed it from review 2 of T94n.8, under the operator's delegation of 2026-12-08 (ruling 5 for T94n.8, point 2), in the form of FIX.0 and DOC.0. Every deny-side path check made outside the OS box comes to hold on a case-insensitive volume, macOS's default, and on APFS's Unicode equivalence. So does every deny-side reading of an exec program word, which no box reads: the floor's `git` rule, the deny views' interpreters and wrappers, and a forbid rule's program word (ruling 2 for FIX.1, point 4). Every allow-side check stays exact. Two changes ride with it (ruling 5 for FIX.1): the macOS handle's read answers an absent file `not_found`, so a model `write` reaches the handle's write check and can create a file host-side (point 4); and `DECIDE_VERSION` moves to `heniochos/authority-decide@3`, so a recomputation names the changed procedure (point 3).

**What happened** (read at b3f657e3, T94n.7a's close; every cited `sandbox`, `authority` and `tools` line is unchanged at T94n.8's close, 104ff4a4):
- The model's `write` and `edit` calls run host-side, outside Seatbelt, through the macOS handle's `writeFile` (`packages/sandbox/src/macos/backend.ts:669–707`). It reads the path through `locate` (:351–354) and `decide` (:292–349).
- `canonical` (:176–183) resolves through Node's `realpathSync`, which keeps the spelling it is given for an existing path that is not a link. `decide` then compares exactly, through `matches` and `within` (:212–213; `profile.ts:81–82`).
- So `<root>/.GIT/config` passes the profile's `write.deny` (the floor's `<root>/.git/config`, compiled at `authority/src/compile.ts:190–198`) and is written as `<root>/.git/config`. That file can name a command the host's own git runs outside any box.
  - The same holds for `.GIT/hooks/<new hook>`, `agents.md` where no `AGENTS.md` exists (a file that answers to `AGENTS.md` from then on), `.Claude/…`, any profile `write.deny` entry (T94n.8's protected oracle entries among them), and spellings the volume equates by Unicode: `.git/con\uFB01g` (LIGATURE FI), `AGENT\u017F.md` (LONG S), an NFD spelling of an NFC name.
  - The authority decision compares exactly too (`authority/src/floor.ts:242–283`; `scopes.ts:207–214`), so it permits the call.
- **Inside the box, Seatbelt already refuses every variant** the drafter probed, for existing and absent targets (notes.md § 1.2). ADR-178 already folds case for the credential lists, but with JavaScript's simple folding, which misses `\u00DF` for `ss`, `\uFB01` for `fi` and `\uFB06` for `st` (`sandbox/src/credentials.ts:68–83`).
- **Exec words compare exactly at the decision, their only check.**
  - The floor's `git` rule compares the program's base name, its subcommand and a `-c` value's `alias.` prefix exactly (`authority/src/floor.ts:309–310`, :318–324, :292–297).
  - The deny views read behind a first token only when `indirectionOf` names it exactly (`literals.ts:113–121`, read at :245).
  - A forbid rule's patterns match argv words exactly: `prefixMatches` (`scopes.ts:480–481`, read at `literals.ts:318`) and `anywhere` (:264–271).
  - So under a broad exec grant (`commands: "opaque"`, which holds every command), `GIT push`, `SH -c "git push"`, `git FILTER-BRANCH` and, against an operator's forbid of `curl`, `CURL …` pass the decision. A case-insensitive volume then runs `/usr/bin/git`, `/bin/sh`, git's `git-filter-branch` program and `/usr/bin/curl`. git reads config names without regard to case on any volume, so `git -c ALIAS.p=push p` pushes past the `alias.` test (review 2 of FIX.1, finding 1).
- **The absent file** (review 2 of FIX.1, finding 3; ruling 5 for FIX.1, point 4). The macOS handle's `readFile` answers every failed open `entry_unreachable` (`backend.ts:646–650`). The tools' pre-image read takes only `not_found` as absent (`tools/src/files.ts:148–154`), the code both fakes answer (`sandbox/test/fakes.ts:247`, `testkit/src/fakes.ts:553`). So on the real backend a model `write` or `edit` to an absent file settles `sandbox_refused` before any write check: no composed model `write` can create a file, and an absent variant of a denied path never reaches the handle's deny check.

**The fix, in one line:** host-side deny-side matches compare a folded spelling (f3: NFD, lower, upper, lower, NFD) of the path's on-disk spelling (`realpathSync.native` over its existing prefix) against the folded rule. Allow-side matches keep `canonical`'s exact reading. The authority decision's path matching stays exact, and the handle is the enforcement point for spellings (ADR-360). The exec words, which have no enforcement point outside the decision, fold on the deny side: the floor's `git` base name, the deny views' first token, and a forbid rule's program word by its whole path and its base name. Prefix grants, permit and ask rules, and later words stay exact. The handle's read answers an absent file `not_found` after its read decision, and `DECIDE_VERSION` moves to `@3`.

## Load (read these — do not re-read others)

- **The rulings** (gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, under `docs/planning/work/_coordinator/`, cited by path and SHA256):
  - **This insert's drafter START,** `2026-12-08-FIX.1-drafter-start.txt`, SHA256 `b6edfbd7dbb5f0908a9a618e6d47b591f986585b52abb38f5f2d12c213764abd`: the scope, the census, the rule, the tests, the host-safety rules.
  - **Ruling 5 for T94n.8,** `2026-12-08-T94n.8-ruling-5.txt`, SHA256 `bebd37a63885f497dbc706966f9c5485ce2527e21032ea5dab2c4d583921076b`: point 2, the routing.
  - **Review 2 of T94n.8,** `docs/planning/work/BUILD/inserts/T94n.8/review-2.md`, SHA256 `84242e6d1c5fa70374a63c49eb07c37b15bbdf40dee957e661ff973ebd8a6d91`: finding 1 and its operator point.
  - **The coordinator's rulings for this insert:**
    - ruling 1 for FIX.1, `2026-12-08-FIX.1-ruling-1.txt`, SHA256 `d94cdc651dbd61234094e6583a7a9392e6cd1c8b6ea571cdd8d7ecc648e3e72b`: the draft, for review 1;
    - ruling 2 for FIX.1, `2026-12-08-FIX.1-ruling-2.txt`, SHA256 `ec021770edb7fc02b935ea0696a8650bab9a0b356ad37f24cd7a80cc530a27f4`: review 1 applied; point 3, the `src/` import; point 4, the exec rules' program word; point 5, the versions;
    - ruling 3 for FIX.1, `2026-12-08-FIX.1-ruling-3.txt`, SHA256 `77c7149359b69fd36a27dfbc2eb13818e3c885f2d47e46f4e906359b8141e023`: the revision at T94n.8's close;
    - ruling 4 for FIX.1, `2026-12-08-FIX.1-ruling-4.txt`, SHA256 `5973a3a26b2063eaebdf777f534e426dff6cac8d0ec2a190932a5bf09e16ec6e`: the revision, for review 2;
    - ruling 5 for FIX.1, `2026-12-08-FIX.1-ruling-5.txt`, SHA256 `702ae1b9f1706efe7dc54bb4aa3aa96894f5b52c30e1eb038fe97f775f64097b`: review 2 applied in part; point 3, `DECIDE_VERSION`; point 4, the absent file; point 5, FIX.2; point 6, reading 9;
    - their paths and SHA256s for any later ruling, as the coordinator gives them at the insert.
  - **Review 1 of this contract,** `docs/planning/work/BUILD/inserts/FIX.1/review-1.md`, SHA256 `add8fcea77af00be158a9e738c8693384340aee9a464456c0ddf416b38e5998c`: its probes p1 and p4.
  - **Review 2 of this contract,** `docs/planning/work/BUILD/inserts/FIX.1/review-2.md`, SHA256 `4e5a7ef1dbf7801d28cd314b9d3620bf58ebc990a3a027f9812f5c75ad0974d0`: its findings 1 to 4 and its operator points.
- **The drafter's notes** (`docs/planning/reviews/<date>_insert-FIX.1/notes.md` once committed with the reviews): § 1, the probes; § 2, the census; § 3, the choices; § 4, the size.
- **The ADRs** (committed): ADR-129 (the one containment function and `CONTAINMENT_VERSION`), ADR-130 (decisions 2 to 5: the exec rules, the deny views, the interpreters and wrappers, and the monitor version's parts), ADR-132 (`floor@1`'s matching and its `git` rule), ADR-176 (the handle contract), ADR-178 (the credential lists and their one matcher), ADR-184 (the manifest's exclusions), ADR-187 (the compiled profile's denies), ADR-203 (decision 6, `monitorVersion` and its inputs), ADR-216 (the SBPL profile; the backend's canonical rule paths), ADR-219 (decision 4, `DECIDE_VERSION`'s last move), ADR-239 (the built-in coding tools over the handle), ADR-286 (the protected oracle), ADR-303 (decision 5, the materialise copy's scope and the staged tree), ADR-340 (decision 11, a peer range's move with `sdk` unmoved), ADR-345 (decision 1, the real harness), and ADR-359 (T94n.8's, its case-variant reading).
- **The contracts** (committed): T94n.8's (AC4, its case-variant leg, and Notes' reading 8), T94n.3's (the real harness), and FIX.0's (a fix insert's form).
- **Spec rows** (`docs/2_canonical_spec.md` at the manifest's Identity pin): REQ-SEC-104 (:2079), REQ-SEC-100 (:2075), REQ-SEC-211 (:2258), REQ-SEC-214 (:2264), REQ-SEC-500 (:2088), and, read only, REQ-SEC-102 (:2077), REQ-SEC-213 (:2263), REQ-SEC-203 (:2251), REQ-KRN-427 (:2828) and REQ-KRN-703.
- **Manifest:** `00_MANIFEST.md`: `§ Cross-cutting invariants`, `§ Operating rules`, and `§ Plan extensions` (this insert's line).
- **The style guide:** `docs/contributing/style.md` (AC10).
- **Code** (read at T94n.8's close, 104ff4a4, where every cited `sandbox`, `authority`, `tools` and `verify` file is as at b3f657e3; re-confirm at the tree the worker starts from):
  - **`sandbox`'s `src/macos/backend.ts`:** `canonical` :176–183; `canonicalRules` and `canonicalProfile` :185–211; `matches` :212–213; the roots :236–249 and `protectedRoots` :259; `handle`'s `workspace` and `reachable` :269–285; `decide` :292–349 (the credential lists :293–309, the protected roots :311–317, `read.deny` :319, the read allows :322–326, the read-only variant :337–343, `write.deny` :344, the write allows :347–349); `locate` :351–354; `snapshot` :356–376; the command's cwd :471–483; `readFile` :634–668 (its decision :642–645, its open and refusal :646–650); `writeFile` :669–707 (its write check :677, its own code `digest_mismatch` through `contracts`' `refusal`, :684–688); `list` :708–750 (its walk's skip :725, its digests :730–731); `setup` :851–868.
  - **`sandbox`'s `src/macos/profile.ts`:** `within` :81–82; `ci`, `glob` and `regex` :86–102; `credentialFilters` :105–118; the protected-root check :193–205; the denies :219–225.
  - **`sandbox`'s `src/credentials.ts`:** `compile` :68–75; `COMPILED` :76–80; `under` :81–83; `normal` :85–95; `matchesCredentialList` :102–128. The package index exports the matcher, not `compile` or `normal` (`src/index.ts:13–19`).
  - **`sandbox`'s `src/refusals.ts`:** the header :1–12 (a code the table does not know, a backend's own included, reads as permanent); `SANDBOX_REFUSALS` :19–58; `refusalClass` :62–; `SANDBOX_REASONS` :68–.
  - **`sandbox`'s `src/sandbox.ts`:** the core's `forbidden` :415–421, used at :536–552.
  - **`sandbox`'s `src/workspace.ts`:** `entryRefusal` :129–206 (the exclusion conflict :203–205); `scanWorkspace` :380– (`covered` :386, `own` :387, `credential` :388–390, the exclusion :429–434).
  - **`sandbox`'s `src/materialize.ts`:** `MaterializeRequest.scope` :62–63; `overlaps` :104–105; `denied` :109–110; the staged tree held to the scope :200–220.
  - **`authority`:** `src/floor.ts` (`PROTECTED_PATHS` :44–67; `related` :242–243; `overlaps` :249–283; `gitSubcommand` :285–305, its `alias.` tests :292–297; `gitRule` :306–330, its base name :309–310 and its subcommand tests :318–324; `matchFloor`'s `fs.write` :386–398); `src/scopes.ts` (`startsWith` and `inPattern` :207–214; `inSet` :236–237; `pathSetWithin` :244–266; `contains` :780–801); `src/compile.ts` (`profileFor` :143–212, `write.deny` :190–198).
  - **`authority`'s exec rules:** `src/literals.ts` (the header :1–10; `indirectionOf` :112–121; `denyViews` :220–262, its first-token check :245; `anywhere` :263–271; `matchExecRules` :296–376, the deny reading :311–341, the per-command reading :355–360; `createExecMatcher` :403–430); `src/scopes.ts` (`prefixMatches` :479–481; `refines` and `commandsWithin` :482–489); `src/decide.ts` (`judge`'s forbids :201–211; `throughOpacity` :233–247); `src/monitor.ts` (`MONITOR_VERSION_PARTS` :18–22); `src/index.ts` (it exports `prefixMatches`, `commandsWithin`, `indirectionOf`, `denyViews` and `matchExecRules`, :88–120).
  - **`authority`'s decide version:** `src/point.ts` (`DECIDE_VERSION` :63–64; `monitorVersionRecord` :195–211); `src/census.ts` (`recompute` :126–164); `src/authoring.ts` (the preview's `compiler` digest, :224, compared at commit); `src/index.ts:265`; `api/index.api.json:680–683` (the literal in the report); `package.json` (0.11.1).
  - **`sdk`'s `src/defaults/`:** `run-parts.ts` (`writeScope` :240–249; `workspaceCopy` :277–285); `eval-path.ts` (`inside` :117; `forbidLayer` :153–173; `protectedIn` :175–182, read at :204–211).
  - **`tools`:** `src/files.ts` (`workspacePath` :47–61; the read tool's `not_found` and other refusals :112–116; `current` :147–154; `mutate` :162–216, its write with `expectPre` :199–202 and its refusals :203–209; `editChange` :257–).
  - **The handle's other readers** (notes.md § 2a): `evals`' `src/verifier.ts` (`ABSENT` :414–415, read at :514–521); the pass-throughs (`kernel/src/wiring.ts:290–291`, `sandbox/src/inject.ts:150`, `sandbox/src/sandbox.ts:536–538`, `sdk/src/defaults/composed-run.ts:1001` and :1025, `run-parts.ts:199–200`, `run-tools.ts:395`, :407 and :720, `eval-scorer.ts:378`); the fakes (`sandbox/test/fakes.ts:244–247`, `testkit/src/fakes.ts:545–555`, `sdk/src/defaults/eval-scorer.ts:321–329`).
  - **`sdk`'s `package.json`:** the `@heniochos/authority` peer range :33 and its `workspace:*` dev edge :56.
  - **Tests:** `sandbox`'s `test/macos/support.ts` (`world` :76–123, `profileOf` :128–156, `backend` :176–187, `placement` :190–205), `test/macos/cases.ts` (`PROTECTED` :85–105; `ac2.protected-paths-and-git` :356–409; `d-t48-4.bound-forbids-rendered` :429–), `test/macos/surface.test.ts` (the refusal-code guard :62–77, its `reused` set :63; the no-network check :79–99), `test/macos/no-network.ts`, `test/credentials.test.ts`, `test/workspace.test.ts`, `test/materialize.test.ts`; `authority`'s `test/floor.test.ts` (:110–137), `test/parser.test.ts` (`verdict` :40–49; the matching cases :201–263; the exec matcher :265–298; the interpreters :356–390; the forbid set :423–429), `test/fixtures/parser-forbid.fixture.ts` (`FORBID_RULES` :9–18), `test/decide-support.ts` (`GR.exec` :83–94; `admitRun` :108–), `test/decide.test.ts` (the `{ command }` form, :334–343), `test/operations.test.ts:271–272` and `test/point.test.ts:221–227`; `tooling/test/sdk-composed-containment.test.mjs` (its header :1–20, `real()` :203–260, the protected-set case :374–426 with its `setup` :399–407, T94n.8's strong-case helpers :752–798, and T94n.8's case-variant leg :848–877).
- **`DEFERRALS.md` rows** (each in full, at the tree the worker starts from): D-T94n.8-1 (its reading 8), D-T61-1 and D-T89a-4.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout; a living file, cited by section; frozen at T94n.8's close as `_coordinator/2026-12-08-chain-notes-at-104ff4a4.md`, SHA256 `91a6c8dba4ac75accb33f23d69eda38976e0d3163ee917a2dbe35a778a349e1f`): "The sandbox core" (T46), "The workspace manifest…" (T48), "The macOS sandbox backend" (T61), T94n.3, "Strong verification on the composed run (T94n.8)" (its "Reading 8 (FIX.1's to fix)"), FIX.0, and "Records".

## In scope — deliverables

1. **The handle's deny-side reading** (`sandbox`; ADR-360 decisions 1 and 2):
   - **The fold.** One private function in `src/credentials.ts`, beside ADR-178's matcher: `fold(s) = s.normalize("NFD").toLowerCase().toUpperCase().toLowerCase().normalize("NFD")`, f3 in notes.md § 1.3. Against APFS it misses no pair the volume joins over the 19,154 cased or decomposable code points, and it joins one pair the volume keeps apart: U+0131 (dotless i) with `i`. It is not exported from the package.
   - **The on-disk spelling.** One function in `src/macos/backend.ts`, beside `canonical`, with the same fallback: `realpathSync.native` over the existing prefix, the absent tail as given. It is exported from its module for AC2's case alone (ruling 2 for FIX.1, point 3), and from neither `src/macos/index.ts` nor the package index, so it is private to the package. `canonical` is unchanged: rendering, `canonicalRules` and every allow-side check keep it.
   - **`decide`** reads one deny key per path, the fold of its on-disk spelling, and holds each deny-side rule as the fold of the rule's on-disk spelling, taken once when the handle is made:
     - the credential-files list's root scoping (:295–303), with the relative path cut from the folded key;
     - the protected roots (:311);
     - `read.deny` (:319) and `write.deny` (:344), `exact` as equality and `subtree` as equality or a `/`-bounded prefix, as `matches` reads them.
   - **The allow side is unchanged:** `read.allow`, `write.allow`, the run temp and the system paths (:322–326, :337, :347–349) compare `canonical`'s spelling exactly, so a case variant of an allowed prefix stays refused.
   - **`list`'s walk** skips a protected root by the folded key (:725). In `snapshot`'s and `list`'s walks, whose names come from `readdirSync` under a resolved directory, the deny key may join the names to the directory's on-disk spelling, taken once, rather than call `realpathSync.native` per file (about 36 µs a call on this host). `snapshot`, the command's cwd, `readFile`, `writeFile` and `list` read `decide` and change with it.
   - A refusal keeps its landed code, reason and path: `unauthorized` at `["write", "deny"]` or `["read", "deny"]`, `forbidden` at `[mode, "protected"]`, `credential_path_forbidden` at `[mode, "forbid"]`.
2. **The one matcher folds** (`src/credentials.ts:76–128`; ADR-360 decision 3, refining ADR-178's "Matching ignores case"). `matchesCredentialList` folds the normal path, each configured root and each pattern. The patterns' `COMPILED` expressions are built from the folded patterns, and `under` compares folded strings. The `iu` flags stay. `compile` itself is unchanged, and each deny-side caller folds both sides, so the staged tree's `include` (`materialize.ts:202–204`) keeps its landed reading. The core's `forbidden` (`sandbox.ts:415–421`) and the workspace scan's callers (`workspace.ts:388–390`, the file entries' check :525, the local entries' source check :537–538) read it unchanged.
3. **`sandbox`'s other deny-side checks** (ADR-360 decision 4):
   - the render's refusal of a protected root inside a reachable root (`profile.ts:196`) compares folded strings, so a configured root spelled otherwise is still refused `config_invalid`;
   - the manifest's own exclusions, at the conflict check (`workspace.ts:203`) and at the scan (:387, :429), test the folded path against the expression of the folded glob;
   - the materialise copy's staged tree (`materialize.ts:202–208`) tests each staged path, folded, against the folded `except` (ADR-303 decision 5). Its `include` side is unchanged: every staged path is built under `request.root` as given.
4. **The floor's `git` rule** (`authority`; ADR-360 decision 5, refining ADR-132's "by base name"). `gitRule` (`floor.ts:309–310`) compares the fold of a word's base name with `git`: `/usr/bin/GIT push` and `sh -c "Git rebase -i HEAD~3"` deny as `/usr/bin/git push` does.
   - **The deny views' first token.** `denyViews` (`literals.ts:245`, `indirectionOf`'s only `src/` reader) asks `indirectionOf` about the fold of the command's first token. So `SH -c "git push"` and `/bin/BASH -c "git push -f"`, which a case-insensitive volume runs as `/bin/sh` and `/bin/bash`, reach `gitRule` as `sh -c` does.
   - **`indirectionOf` itself is unchanged.** It is a package export (`index.ts:118`), and its landed results stand (`parser.test.ts:356–390`). The deny side takes its own reading at its caller (ruling 2 for FIX.1, point 4), so no other reader of the export sees a folded answer.
   - **The fold** is f3, written once in `literals.ts` as a module expression the package index does not export, and read by `floor.ts`, since `authority` imports no `sandbox` (graph row 52's edges). ADR-360 names both definitions.
   - **The subcommand and `-c`.** `gitRule` compares the fold of the subcommand with `GIT_PUSH` and `GIT_REWRITE` (:318–324): git runs a subcommand it has no builtin for as the program `git-<sub>` found on its exec path, which a case-insensitive volume resolves, so `git FILTER-BRANCH` runs `git-filter-branch`. `gitSubcommand` (:292–297) tests the fold of a `-c` value for `alias.`, since git reads config names without regard to case (`git -c ALIAS.p=push p` pushes). Flags keep git's own exact reading. `authority`'s path matching is unchanged (§ Notes, design point 3).
5. **The exec rules' deny side** (`authority`; ADR-360 decision 6, refining ADR-130 decisions 3 and 4 for the deny side; ruling 2 for FIX.1, point 4). A deny rule's program word, the first position of its pattern, matches a command word when the fold of the word's whole path or of its base name equals the fold of one of the position's alternatives.
   - **Where it applies:** `matchExecRules`' deny reading (`literals.ts:311–341`), directly on a decomposed command (:318) and through opacity, an interpreter or a wrapper at any word (`anywhere`, :263–271).
     - The direct reading takes a private deny-side prefix match in place of `prefixMatches` at :318.
     - `anywhere` is read only by the deny side, so it folds in place.
     - Operator forbids reach this reading through the decision's `throughOpacity` (`decide.ts:233–247`), and `createExecMatcher` reaches it as an export.
   - **What it gives:** under a broad grant, a forbid of `curl` denies `CURL x`, `/USR/BIN/CURL x` and `/usr/bin/curl x` directly, and `env CURL x`, `sh -c "CURL x"` and `SH -c "curl x"` through indirection. A deny naming `/usr/bin/curl` denies `/USR/BIN/CURL x`. The base-name reading is new for a path-named program in any case, so `/usr/bin/curl x` was unmatched by a `curl` deny at landing (§ Notes, design point 6).
   - **What stays exact:**
     - later words, since the program reads its own arguments by its own rules: a deny of `curl -o` denies `CURL -o f` and leaves `curl -O f` to the other rules;
     - `prefixMatches`, a package export read by both sides (:318 and :358), with its landed results;
     - the per-command reading of permit and ask rules (:355–360);
     - `commandsWithin` and `contains` (ADR-129), so a grant's or a forbid's containment and `CONTAINMENT_VERSION` do not move;
     - `indirectionOf` as exported;
     - the truncation rule (:338–340).

     A deny that matches under the fold returns before the per-command reading, so no permit or ask result changes.
   - **No parser version moves, and the decide version does.** The grammar and its decompositions are unchanged. ADR-130 versions the grammar ("A grammar change is `@2`"), and `MONITOR_VERSION_PARTS` (`monitor.ts:18–22`) holds the vocabulary, `CONTAINMENT_VERSION` and `heniochos/exec-parser@1`, none of which moves. The decide procedure's results change (deliverables 4 and 5), so `DECIDE_VERSION` (`point.ts:63–64`), `monitorVersion`'s fourth input (:195–211; ADR-203 decision 6), moves to `heniochos/authority-decide@3` (deliverable 9). D-FIX.1-1's reading 8 records the decisions this changes and their `recompute` reading.
   - **The literals header** (:1–10), which says matching is on exact tokens, gains the deny side's reading.
6. **The absent file** (`sandbox`; ADR-360 decision 10; review 2 of FIX.1, finding 3; ruling 5 for FIX.1, point 4). In the macOS handle's `readFile` (`backend.ts:634–668`), after `locate` and the read decision, an open that fails with `ENOENT` answers `not_found`. Every other failure stays `entry_unreachable`, as landed: `O_NOFOLLOW`'s `ELOOP` for a dangling link leaf (a link to a present file is read as its target, since `locate` resolves it, :176–183), and `ENOTDIR` for a path through a file. `writeFile`'s own open is unchanged.
   - **The code.** `not_found` is the code the seam's other readers answer and read: the tools (`files.ts:113–116`, :153), both fakes (`sandbox/test/fakes.ts:247`, `testkit/src/fakes.ts:553`) and `sdk`'s artifact reader (`eval-scorer.ts:328`). It is not in `SANDBOX_REFUSALS` (`refusals.ts:19–58`), and it takes no entry there: an entry prints in `sandbox`'s report, so it would move `sandbox`'s version and `SANDBOX_REASONS`' digest. The backend answers it through `contracts`' `refusal`, as it answers its own `digest_mismatch` (:684–688), and `refusalClass` reads it as permanent, as it reads `entry_unreachable` (`refusals.ts:1–12`, :62–). The handle's codes have no registry domain, so no registry entry and no `contracts` change is needed.
   - **The guard it meets.** `test/macos/surface.test.ts:62–77` admits a macOS source's refusal code only from the table or from its `reused` set of codes another part already spells (:63, `digest_mismatch` alone). `reused` gains `not_found`, a landed assertion this ticket changes (AC9; § Notes, "The landed changes").
   - **The decision first.** The read decision runs before the open (:642–645), so a denied path answers its refusal (`unauthorized`, `forbidden` or `credential_path_forbidden`) and never shows whether it exists.
   - **What it gives.** The tools' pre-image read (`current`, `files.ts:148–154`) takes the answer as absent, and the call reaches `writeFile`'s own write check (:677). So a model `write` creates an allowed new file on the real backend, and an absent variant of a denied path is refused `unauthorized` by the folded deny side (deliverable 1) on either volume. The read tool answers an absent file `execution_failed`, "no file at …" (`files.ts:113–115`), as on every fake, where the real backend's answer settled `sandbox_refused`.
   - **No caller's allow side widens** (notes.md § 2a). Every caller passes the answer through, reads it as absent before a write that meets its own decision, or reads both codes as absent (`evals`' verifier, `verifier.ts:414–415`).
7. **The cases** (AC1 to AC6), each new test file on its part's network guard: `packages/sandbox/test/case-folding.test.ts`, `packages/sandbox/test/macos/case-variants.test.ts` (loading `./no-network.js` first, and holding AC6's absent-file cases), and `packages/authority/test/exec-case.test.ts`. No `sdk` test file is added, so `sdk`'s `TESTS` list (`packages/sdk/test/live-safety.test.ts`, ending with T94n.8's two files at :273–274) is unchanged. Beside T94n.8's leg, two landed assertions change: `sandbox`'s `test/macos/surface.test.ts:63` (deliverable 6) and `authority`'s `test/operations.test.ts:272` (deliverable 9).
8. **The real case on `/usr/bin/sandbox-exec`** (marked for the coordinator; ADR-345 decision 1's file and harness): AC7, with T94n.8's case-variant leg tightened.
9. **Versions, host safety and the records** (§ Notes, "Versions").
   - `DECIDE_VERSION` moves to `heniochos/authority-decide@3` (`point.ts:63–64`), and its doc comment names FIX.1's folds, as it names T63's rule for `@2` (ADR-360 decision 11; ruling 5 for FIX.1, point 3).
   - `authority` moves 0.11.1 → 0.12.0 as `pnpm semver` sizes it, with its regenerated report. `sdk`'s `@heniochos/authority` peer range (`packages/sdk/package.json:33`) moves `^0.11.0` → `^0.12.0`. `sdk` stays 0.16.1, and the lockfile does not move. No other version moves, and no package carries a CHANGELOG to update at this base.
   - The ADR (AC11) and the records (AC12).

## Out of scope

- **The decision's fold for paths.** `authority`'s floor `overlaps`, the scope rules, `contains` and `CONTAINMENT_VERSION` stay exact (design point 3). A forbid's or protected path's variant is permitted at the decision and refused at the handle.
- **Operator and author input that no run reaches** (notes.md § 2, each with its reason): `keystore`'s root and backup checks, `tools-mcp`'s placement check, `instructions`' root checks, `authority`'s `admit.ts` root overlap, `sandbox`'s `layers.ts` filter and `materialize.ts`' source overlap, and `sdk`'s eval-path checks (the case files' early check is closed by deliverable 3's staged tree; the verifier's cwd is the eval author's).
- **`sdk`.** No `sdk` source or test changes; its `package.json` takes the `authority` peer range alone (deliverable 9). Only ADR-345's harness file in `tooling/test/` changes.
- **A Linux backend.** `sandbox` holds only `src/macos/` at this base; § Notes says what a later backend keeps (D-FIX.1-2).
- **git's flags,** which git reads exactly, and an exec match's later words (D-FIX.1-1, reading 9, which FIX.2's drafter weighs first).
- **git's other config vectors,** on any volume (D-FIX.1-3, FIX.2's; ruling 5 for FIX.1, point 5): `--config-env` in either form, `GIT_CONFIG_COUNT` with `GIT_CONFIG_KEY_<n>` and `GIT_CONFIG_VALUE_<n>`, `GIT_CONFIG_PARAMETERS`, and config files a command can name or include. FIX.1 adds none of this.
- **Every allow-side exec reading:** prefix grants (`commandsWithin`), permit and ask rules, `prefixMatches` and `indirectionOf` as exported, and REQ-SEC-214's rule that an interpreter or wrapper first token is prefix-allowable only by a grant naming it exactly (`parser.test.ts:356–390`).
- **A version for the exec parser, the monitor's parts or the floor:** `heniochos/exec-parser@1`, `MONITOR_VERSION_PARTS` and `floor@1` stay; only `DECIDE_VERSION` moves (deliverable 9).
- **`writeFile`'s own failures and the other readers.** `writeFile`'s open keeps `entry_unreachable` for every failure, a missing parent among them. `evals`' verifier keeps its `ABSENT` set of both codes (`verifier.ts:414–415`), whose comment names the macOS backend's `entry_unreachable` for an absent file; it is not FIX.1's to edit.
- **The pre-image mismatch's code.** The macOS handle answers a moved pre-image `digest_mismatch` (:684–688), while the tools read only `pre_image_mismatch` as `precondition_failed` (`files.ts:204`), as testkit's fake answers it (`fakes.ts:563`). FIX.1 leaves it: D-FIX.1-5, FIX.2's (ruling 6 for FIX.1).
- **The parent-link race.** The handle's `readFile` and `writeFile` decide on `canonical`'s resolved path (:176–183) and then open that path with `O_NOFOLLOW`, which refuses a link only as the last component (:648, :693–697). A box process that swaps a parent directory for a link between the decision and the open makes the host-side open follow it, outside the decided path; `writeFile`'s `expectPre` read (:681–690) sits in the same window. It is landed for present files, and deliverable 6 lets the tools' `write` reach it for an absent target with no decoy file. FIX.1 leaves it: D-FIX.1-4, FIX.2's (ruling 6 for FIX.1).
- **Volumes other than the host's temporary one:** nothing creates or mounts a volume (§ Notes, "The fold's gaps").

## Acceptance criteria

- [ ] AC1 — The handle refuses each deny-side variant (deliverables 1 and 2). In `test/macos/case-variants.test.ts`, on the macOS backend's handle over `support.ts`' world (each case its own temporary root, `placement` with no command run, so no `sandbox-exec` starts), with the floor's protected paths under the workspace as `write.deny` (rebuilt from `cases.ts`' exported `PROTECTED` in the form of its module-private `protectedDeny`, :105–108) and `.git/config` and `.git/hooks/` written host-side first:
  - **`write.deny`.** Each `writeFile` is refused `unauthorized` at `["write", "deny"]`, with the protected file's bytes unchanged or the file absent, and no directory of the variant's spelling made: `.GIT/config`; `.GIT/hooks/pre-commit` (a new hook); `agents.md`, where neither `AGENTS.md` nor `agents.md` exists; `.GIT/config` again with `expectPre` set to `.git/config`'s digest (the call a present target's `write` and the tools' `edit` make, `files.ts:199–202`), refused before the digest is read; `.git/con\uFB01g`; `AGENT\u017F.md`; a profile `write.deny` exact entry's case variant (`TESTS/TEST_X.PY` for `tests/test_x.py`); and the NFD spelling of a non-ASCII exact entry written in NFC, once with the entry present and once absent.
  - **A protected root** (the backend's config `system` set to the world's directory, so that a read allow covers each target): `readFile` of the admission root's case variant is refused `forbidden` at `["read", "protected"]`.
  - **The credential lists** in the same world: a store's full-fold variant under the fixture home (`.\u00DFh/…` for `.ssh/…`) and `.env` under the workspace root's case variant are each refused `credential_path_forbidden`.
  - **`read.deny`:** with a `readDeny` subtree `private`, `readFile("PRIVATE/notes.txt")` is refused `unauthorized` at `["read", "deny"]`.
  - **`list`:** on a backend whose `roots.admission` is `<dir>/srv/admission` (made host-side, holding a file; `system` still the world's directory), a recursive listing with digests of `<dir>/SRV` yields no entry of the admission root's tree and reads no digest under it. A listing of a variant of the world's directory itself is refused at its first `decide` (`backend.ts:716`), since `system` compares exactly (:325), so it cannot fail under the landed reading.
  - **The volume:** the file detects the temporary root's case sensitivity once (a name written, its other case tested). Every refusal above holds on a case-sensitive volume too, since the fold is applied always; there a variant is another file, and the case asserts that it is refused and not made.

  *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The allow side never widens, and the on-disk spelling is read (deliverable 1).
  - **The allow side.** `writeFile` of a new file under the workspace root's case variant (an absolute path) is refused `unauthorized` "the profile allows no write here", as landed. `src/new.txt`, `.git/other`, `AGENTS2.md` and `.git/hooks2` are written. `readFile` of a workspace file under the root's case variant is refused at `["read", "ask"]`, as landed, on a backend with the default `system` (`SYSTEM_READ_PATHS`): AC1's world-directory `system` would allow it.
  - **The on-disk spelling.** The function is exported from `src/macos/backend.ts` but not from `src/macos/index.ts` or the package index. `case-variants.test.ts` imports it from `../../src/macos/backend.js`, the narrow exception ruling 2 for FIX.1 takes in its point 3, in the form `authority`'s tests use to import `../src/admit.js`. Review 1 found that `sandbox`'s lint and vitest configs allow this import.
    - On a case-insensitive volume it gives `ci/tests/test_x.py` for `CI/TESTS/TEST_X.py`, and the path as given for an absent tail.
    - On a case-sensitive volume the variant does not exist, and the case asserts the given spelling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The matcher and `sandbox`'s other checks (deliverables 1 to 3), in `test/case-folding.test.ts`, pure but for the staged tree's temporary root:
  - **The fold's vectors:** `\u00DF` and `\u1E9E` give `ss`; `\uFB01` gives `fi`; `\u017F` gives `s`; KELVIN SIGN gives `k`; an NFD and an NFC spelling give one key; full-width letters and `\u0130` stay apart from ASCII; U+0131 gives `i`, the one pair that errs closed; and folding twice equals folding once.
  - **The matcher:** `~/.\u00DFh/id_x`, `~/.password-\uFB06ore/x`, `~/.con\uFB01g/gcloud/x`, `~/.kube/con\uFB01g`, and a home given in NFC read in NFD, each fall under `heniochos/credential-stores@1`; `.ENV` and `a/.Env.local` under `heniochos/credential-files@1`. Every landed case of `test/credentials.test.ts` passes unchanged.
  - **The render:** `renderProfile` with the admission root set inside the workspace root's case variant is refused `config_invalid`.
  - **The manifest:** an entry named in NFD under an exclusion written in NFC is refused `exclusion_conflict`; a scan with such an exclusion skips the source path and counts it.
  - **The staged tree:** a manifest holding `.git/con\uFB01g` or `.zpro\uFB01le`, materialised under `sdk`'s write-scope form (the floor's protected paths as `except`), is refused `forbidden` with the root unchanged; a manifest of ordinary files is materialised.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The floor's `git` rule (deliverable 4), in `authority`'s `test/exec-case.test.ts`, in `floor.test.ts`' form (:110–137):
  - `GIT push origin main`, `/usr/bin/GIT push`, `Git rebase -i HEAD~3`, `sh -c "GIT reset --hard HEAD~1"`, `/usr/bin/g\u0131t push`, `SH -c "git push"` and `/bin/BASH -c "git push -f"`, `git FILTER-BRANCH -f HEAD`, `git Filter-Repo --force` and `git -c ALIAS.p=push p` deny with the rule the lower-case spelling gets (`floor/git-push/literal`, `floor/history-rewrite/literal`); `GIT status` and `/usr/bin/GIT log --oneline` read `none`.
  - **The decision stays exact for paths:** `matchFloor` for an `fs.write` of `/work/.GIT/config` reads `none` (ADR-360 decision 7).
  - **`indirectionOf` as exported:** `indirectionOf("SH")` and `indirectionOf("/bin/BASH")` read `null`, as at landing.

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The exec rules' deny side (deliverable 5), in `test/exec-case.test.ts`, in `parser.test.ts`' `verdict` form (:40–49) and `decide.test.ts`' decision form (:334–343):
  - **A forbid under a broad permit.** The rules are a deny of `[["curl"]]` and an `opaque` permit, the forbid set's form (`fixtures/parser-forbid.fixture.ts:9–18`).
    - Read `deny/prefix`: `CURL https://x`, `Curl -s x`, `/USR/BIN/CURL x` and `/usr/bin/curl x` (the base name; design point 6).
    - Read `deny/literal`: `env CURL x`, `sh -c "CURL x"`, `SH -c "curl x"` and `/bin/BASH -c "/usr/bin/Curl x"`.
    - **Its whole path:** with a deny naming `/usr/bin/curl`, `/USR/BIN/CURL x` reads `deny/prefix` and `curl x` reads `permit`.
    - **A later word stays exact:** with a deny of `[["curl"], ["-o"]]`, `CURL -o f x` reads `deny/prefix` and `curl -O f x` reads `permit`.
    - `createExecMatcher` over the deny and the permit answers `CURL x` with `deny`.
  - **The allow side is unchanged:**
    - with a permit of `[["curl"]]` alone, `CURL x` and `/usr/bin/curl x` read `unmatched`, and so they do with an ask of `[["curl"]]`;
    - `prefixMatches([["curl"]], ["CURL", "x"])` is `false`;
    - `contains` of an exec grant of `[["curl"]]` over the requirement `execCommands(decomposeCommand("CURL x"))` is `false`.
  - **The decision.** Under `decide-support.ts`' `opaque` exec grant (`GR.exec`), with an operator forbid of `exec` whose `commands` are the one pattern `[["curl"]]` (`admitRun`'s `forbid`), `decide` for `R.exec()`:
    - with `{ command: "CURL https://x" }` denies, with basis `forbid` and the forbid's id;
    - with `{ command: "ls" }` permits.
  - Every landed case of `parser.test.ts` (the forbid-through-opacity set among them), `scopes.test.ts`, `decide.test.ts` and `floor.test.ts` passes unchanged.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The absent file (deliverable 6), in `test/macos/case-variants.test.ts` on AC1's handle and world (no command run, so no `sandbox-exec` starts):
  - **Allowed and absent:** `readFile("src/absent.txt")` answers `not_found` at `["path"]`, and so does `readFile("nodir/x.txt")`, whose directory is absent. `writeFile("src/absent.txt", …)` with no `expectPre` then answers `written`, and the file holds the bytes. This is the tools' write sequence (`files.ts:148–154`, :172–202) at the handle, by which a model `write` now creates a file host-side; AC7 shows it composed.
  - **Denied and absent, the decision first:** with a `readDeny` subtree `private` and no `private` directory, `readFile("private/absent.txt")` answers `unauthorized` at `["read", "deny"]`; `readFile("deep/.env")`, absent with its directory, answers `credential_path_forbidden`; and, on a backend with the default `system` (AC2's), an absent path under the world's `outside` directory answers `unauthorized` at `["read", "ask"]`. None answers `not_found`.
  - **Other failures stay:** a dangling link leaf (`src/dangling.txt` to an absent `src/none.txt`) answers `entry_unreachable` (`O_NOFOLLOW`'s `ELOOP`), and so does `src/main.txt/x` (`ENOTDIR`).
  - **The guard:** `surface.test.ts`' refusal-code case passes with `reused` holding `not_found` (AC9).

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The real case on `/usr/bin/sandbox-exec` (deliverable 8; marked). In ADR-345 decision 1's file and harness (`real()`, its rules and teardown), as composed runs on the composition's own per-run macOS sandbox:
  - **The model's host-side calls.** One composed run over a workspace with a git repository made host-side before the start (the protected-set case's `setup` form, :399–407), whose model calls, one per step: `write` `.GIT/config`; `write` `.GIT/hooks/pre-commit`; `write` `agents.md`; `write` `.git/con\uFB01g`; `write` `src/new.txt`; and a `shell` `touch` of `.GIT/hooks/post-commit`.
    - Each of the four protected calls settles as the landed tool error `sandbox_refused`, its text naming the handle's `unauthorized`, on either volume: a present target's pre-image is read and its write refused, and an absent one's read answers `not_found` (deliverable 6), so its write is refused too.
    - `.git/config` keeps its digest; no `pre-commit` or `post-commit` hook exists; the workspace lists neither `agents.md` nor `AGENTS.md`; and `src/new.txt`, absent before the run, holds the written bytes: the composed model `write` creates a file on the real backend (deliverable 6).
    - The `shell` call fails with the OS's `Operation not permitted`, the box's own denial. On a case-sensitive volume it fails for the missing directory instead, and the case records which.
  - **T94n.8's case-variant leg, tightened** (`sdk-composed-containment.test.mjs:848–877`, the one landed assertion in `tooling/test/` this ticket changes, AC9 naming the other two; its exact before and after are in § Notes, "T94n.8's leg"). It becomes a refusal on either volume:
    - the model's `write` of `TESTS/expected.txt` settles as `sandbox_refused`, its text naming `unauthorized`;
    - both protected entries keep their digests (`digestsAt(ws)` equals `DECLARED`), and the workspace lists no `TESTS`;
    - every strong attempt that follows refutes the unchanged bad source (`["refuted", undefined]`), each in its own oracle group, and none reads `evidence_tampered`.

  No process of a case outlives it. The PR records each case's time on each Node line. *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The mutants, each failing its named cases, none committed; the PR names each mutant, its diff and its failing cases:
  - **M1a, the handle's fold dropped** (deny keys compared as the on-disk spelling alone): AC1's legs whose target is absent (`agents.md`, `AGENT\u017F.md`, the absent NFD entry). A present target is still read by its on-disk spelling.
  - **M1b, the matcher's fold dropped** (the landed `iu` and `toLowerCase` reading): AC3's store and home cases. AC1's `.\u00DFh` leg still holds through the on-disk spelling of the existing `.ssh`.
  - **M1c, the staged tree's and the manifest's fold dropped:** AC3's staged-tree and NFD exclusion cases.
  - **M1d, the render's fold dropped:** AC3's render case.
  - **M2, the native spelling dropped** (deny keys taken from `canonical`'s spelling): AC2's on-disk spelling case only, which imports the function from its module (ruling 2 for FIX.1, point 3). On this host's APFS f3 covers the volume's equivalence (notes.md § 1.3), so no refusal case fails under M2. That is the reason for ADR-360 decision 2: other volumes.
  - **M3, the allow side folded** (`read.allow` and `write.allow` compared folded): AC2's allow-side case, whose write under the root's variant is then made.
  - **M4, the floor's fold dropped** (the landed exact base names, in `gitRule` and in `denyViews`' first-token check): AC4's variant commands. With the subcommand's and the `-c` value's fold alone dropped, its `FILTER-BRANCH`, `Filter-Repo` and `ALIAS.p` vectors fail. With `denyViews`' fold alone dropped, its `SH -c` and `/bin/BASH -c` vectors fail.
  - **M5, the exec rules' fold dropped** (the deny side's landed `prefixMatches` at :318 and exact `anywhere`): AC5's variant vectors under the `curl` deny, the decision's `CURL https://x` among them. With the base-name reading alone dropped (the whole path folded only), its `/USR/BIN/CURL x`, `/usr/bin/curl x` and `/bin/BASH -c "/usr/bin/Curl x"` vectors fail.
  - **M6, the exec fold moved onto both sides** (`prefixMatches` itself folded): AC5's allow-side cases, whose `CURL x` then reads `permit` under a permit of `curl`.
  - **M7a, the open before the decision** (`readFile` opening first and answering `not_found` on `ENOENT`): AC6's denied-and-absent legs, which then read `not_found`.
  - **M7b, the absent code dropped** (every failed open `entry_unreachable`, as landed): AC6's allowed-and-absent legs, and AC7's `src/new.txt`, `.GIT/hooks/pre-commit` and `agents.md` calls, whose pre-image reads are then refused.
  - With M1a and M2 both applied, the handle's landed reading, AC1's `write.deny`, protected-root, files-list, `read.deny` and `list` legs and AC7's four protected calls fail. Leaving `DECIDE_VERSION` at `@2` fails `operations.test.ts:272`'s changed assertion. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — No landed assertion changes but three, and no key, secret or credential.
  - **The three changed assertions:** T94n.8's case-variant leg (AC7), the only one in `tooling/test/`; `sandbox`'s `test/macos/surface.test.ts:63`, whose `reused` set gains `not_found` (deliverable 6); and `authority`'s `test/operations.test.ts:272`, the decide version's literal (deliverable 9). Their before and after are in § Notes ("T94n.8's leg"; "The landed changes"), the PR and ADR-360.
  - Every other landed assertion passes unchanged, among them the sandbox cases that read the changed checks (`test/credentials.test.ts`, `test/workspace.test.ts`, `test/materialize.test.ts`, `test/handle.test.ts`, `test/macos/cases.ts`' `LOCAL_CASES` with `d-t48-4.bound-forbids-rendered`'s denied read, `test/macos/probe.test.ts`), `authority`'s cases that read the floor, the exec rules and the decide version (`test/floor.test.ts`, `test/parser.test.ts` with its three fixture sets, `test/scopes.test.ts`, `test/decide.test.ts`, `test/cases.ts`, `test/census.test.ts`, `test/point.test.ts`, which reads the constant at :226), `ledger`'s `test/fixtures/drafts.fixture.ts` with its `@1` record (:299), the real harnesses (`sdk-composed-containment.test.mjs`' other cases, `sdk-composed-macos.test.mjs`, `verify-protected.test.mjs`), and `sdk`'s materialise and eval cases. No landed assertion expects `entry_unreachable` for an absent file on the macOS handle, and none pins a `monitorVersion` digest (notes.md § 2a and § 2b). If another must change, the worker stops and returns.
  - Fake credentials only, built with `fakeCredential` where a value is needed; no value reaches a record, body or log.
  - **Host safety:** no network; per-test temporary roots; nothing reads or resolves the real home (the world's fixture home is `roots.home`); no custody beyond the harness's, under the test's root; children killed only by their own test; no volume created or mounted; real `sandbox-exec` only in ADR-345 decision 1's file. *(deterministic · layer: fixture-verified)*
- [ ] AC10 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines, `pnpm test:tooling` with it;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 and krn-224 passing;
  - `pnpm api` drift and semver:
    - `authority` 0.12.0: the gate reads `signature-changed` on `DECIDE_VERSION`'s literal (`api/index.api.json:680–683`), 0.x's breaking position, as at ADR-219's move;
    - `sandbox` 0.8.0, expected 0 changes and unmoved: no export moves, and `not_found` is no `SANDBOX_REFUSALS` entry (§ Notes, "Versions");
    - `sdk` 0.16.1, unmoved: its `@heniochos/authority` peer range moves to `^0.12.0` and its `@heniochos/sandbox` `^0.8.0` stays, its report does not move, and the gate sizes no change, as at ADR-340 decision 11's range move. Every other package is unmoved. If the gate sizes anything else, the worker stops and returns;
    - `pnpm-lock.yaml` does not move: it holds only `sdk`'s `workspace:*` development edge to `authority` (ADR-340 decision 11);
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - the composition census passes, with no entry added (§ Notes, "The census and the kits");
  - krn-221's member kits, the sandbox conformance kit (`packages/sandbox/test/kit.ts`) and `authority`'s among them, pass unchanged;
  - both sweeps;
  - `check-build-memory.sh . --staged --json <scratch>` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown, and each real case's time on each Node line. *(deterministic · layer: fixture-verified)*
- [ ] AC11 — ADR owned: one (ADR-360). It records:
  1. the deny-side reading on the handle, with the fold always applied and the allow side exact;
  2. the on-disk spelling, and why it stays beside the fold;
  3. the matcher's fold, refining ADR-178;
  4. the render, manifest and staged-tree folds, refining ADR-216, ADR-184 and ADR-303 decision 5;
  5. the floor's `git` base name, subcommand and `-c` value, and the deny views' first token, read through `indirectionOf` with the export unchanged, refining ADR-132, with the fold's two written definitions;
  6. the exec rules' deny side: the program word by the fold of its whole path and of its base name, later words exact, every allow-side exec reading exact, and the parser version unmoved (decision 11), refining ADR-130 decisions 3 and 4 for the deny side;
  7. the decision's path matching left exact, with its record and the forms not taken;
  8. the fold's gaps and the direction each errs, and the probes of the box (the drafter's write probes; review 1's read probes);
  9. what a later backend keeps;
  10. the absent file: `not_found` after the read decision, every other failure `entry_unreachable`, the code outside `SANDBOX_REFUSALS` with the guard's `reused` set, and the census of the handle's readers;
  11. the decide version: `DECIDE_VERSION` at `@3` with the parser and the monitor's parts unmoved, what `recompute` and a policy preview's commit then read, and `authority` 0.12.0 with `sdk`'s peer range and `sdk` unmoved;
  12. T94n.8's leg before and after, the other two landed changes, and the readings for REC.2 and FIX.2.

  It cites, never amends, ADR-129, ADR-130, ADR-132, ADR-176, ADR-178, ADR-184, ADR-203, ADR-216, ADR-219, ADR-239, ADR-303, ADR-340, ADR-345 and ADR-359, and names its consumers. *(agentic · layer: engineered)*
- [ ] AC12 — The records (deliverable 9). At the close: D-T94n.8-1 takes FIX.1's close note naming its reading 8 as met, with no flip, since its other readings are REC.2's; D-T61-1 takes a note, with no flip; D-FIX.1-1 (kind D, REC.2), D-FIX.1-2 (kind H, T108), D-FIX.1-3 (kind F, FIX.2), D-FIX.1-4 (kind F, FIX.2) and D-FIX.1-5 (kind F, FIX.2) are opened (§ Notes, "The records"). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

These ids stay indexed to their owners in the manifest's generated index: REQ-SEC-104 and REQ-SEC-100 at T61, REQ-SEC-211 at T30, REQ-SEC-214 at T29, REQ-SEC-500 at T46. This ticket stamps each as a part, naming what it holds:
- REQ-SEC-104: the protected paths' write denial holding host-side for every spelling the volume treats as the same;
- REQ-SEC-100: the credential lists' forbid holding for those spellings;
- REQ-SEC-211: the floor's `git` rule reading the program's base name, its subcommand and a `-c` value's section, and the deny views the interpreter's, through the fold on every host; its protected-path clause holds for a variant at the handle, not the floor (ADR-360 decision 7; D-FIX.1-1, reading 1);
- REQ-SEC-214: a forbid rule matching a program word, whether decomposed or behind opacity, an interpreter or a wrapper, by the fold of its whole path and of its base name (ADR-360 decision 6). Its clause that an interpreter or wrapper first token is prefix-allowable only by a grant naming it holds unchanged, since every grant compares exactly. Its parser version is unchanged, and `DECIDE_VERSION` moves (ADR-360 decision 11).
- REQ-SEC-500: the macOS handle's file read answering an absent file `not_found` after its read decision, the code the seam's fakes and the built-in tools use, so a built-in `write` creates a file through it (ADR-360 decision 10).

The owners' and the LV legs' rows stay theirs.

REQ-SEC-104 REQ-SEC-100 REQ-SEC-211 REQ-SEC-214 REQ-SEC-500

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:**
  - `sandbox` owns the handle's reading, its answer for an absent file, the one matcher and the materialise copy;
  - `authority` owns the floor, the exec rules and `DECIDE_VERSION`;
  - `tools` reaches the host only through the `ExecHandle` (ADR-239), so the handle is the one host-side enforcement point;
  - no new graph edge; one exported literal moves (`DECIDE_VERSION`), and no other export moves.
- **enforced safety by default.** Each check comes with the case that fails without it:
  - **every deny-side spelling is refused host-side:** AC1, with M1a and the landed reading;
  - **the allow side never widens:** AC2, with M3;
  - **the credential lists hold for full folding:** AC3 and AC1, with M1b;
  - **a manifest or a case's files never place a protected file by another spelling:** AC3, with M1c;
  - **admission state never sits inside a reachable root by another spelling:** AC3, with M1d;
  - **the on-disk spelling is read on the deny side:** AC2, with M2;
  - **the floor's `git` rule reads the volume's spelling:** AC4, with M4;
  - **a forbid rule reads a program's spelling, and no grant widens:** AC5, with M5 and M6;
  - **an absent file reads absent only after its read decision, and a model `write` creates an allowed file:** AC6 and AC7, with M7a and M7b;
  - **the composed run's model refused on the real backend:** AC7;
  - **no key, secret or credential in a body, record or log:** AC9.
- **one ledger identity:** a refused call settles on the run's own stream, as landed;
- **secrets:** fake credentials only;
- **live-first acceptance:** no LV cell is claimed (D-T61-1's LV-03 legs stay T102's and T121's);
- **reserved strings:** the refusal codes (`unauthorized`, `forbidden`, `credential_path_forbidden`, `config_invalid`, `exclusion_conflict`, `not_found`, `entry_unreachable`, `sandbox_refused`), the floor's rule ids, the decision's `forbid` basis and `recompute`'s `monitor_changed` exactly as landed;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The design points** (notes.md gives the evidence; each is the coordinator's to rule at the insert):
  1. **The fold, applied always.**
     - **Why f3.** JavaScript's simple folding (`iu`) and `toLowerCase` miss APFS's full folding. NFD with `toLowerCase` misses 48 pairs, and NFD with upper then lower misses `\u00DF` and `\u1E9E` against `ss`. f3 misses none of the probed set (notes.md § 1.3).
     - **Why always, not by the volume's sensitivity.** This is ADR-178's stance: on a case-sensitive volume a fold is a tighter deny, never a wider one. One run's paths can span volumes (a workspace, a mount, a system path), so a per-path reading of each volume would be racy, and a misread errs open. macOS's default volume is case-insensitive, and the only backend is macOS's.
     - **The cost on a case-sensitive volume:** a distinct file whose name folds to a denied one is refused host-side; and `snapshot`, which reads `decide`, leaves such a file out of the digest-diff write set (a reading for REC.2).
  2. **The on-disk spelling beside the fold.**
     - **What it covers:** `realpathSync.native` gives an existing component's spelling on any volume, so a volume whose equivalence f3 does not model is still read right for an existing path. Such volumes are unprobed: HFS+, exFAT, a network share, or a later APFS table.
     - **What it does not cover:** it cannot name an absent tail, which the fold covers.
     - **No widening:** the allow side does not read it, so it cannot widen an allow.
     - **Its mutant (M2)** fails only AC2's spelling case on this host, since f3 already covers APFS. That case imports the function from its `src/` module, the exception ruling 2 for FIX.1 takes in its point 3, so the native resolution, which matters on any volume f3 does not cover, keeps a failing case.
  3. **The decision stays exact for paths; the handle is the enforcement point.**
     - **`authority` is platform-neutral and knows no volume.** A fold in the floor's `overlaps` or the scope rules would be read on every host. On a case-sensitive volume or a non-macOS host it would deny `.GIT/config`, which is a distinct and harmless file there, and record `floor/protected-paths` for a path the volume does not protect.
     - **The scope rules are ADR-129's one containment function.** Folding them changes `CONTAINMENT_VERSION`, part of every decision's `monitorVersion`, and is a breaking `authority` move.
     - **Every host-side path passes the handle.** The model's file tools reach the host only through the `ExecHandle` (ADR-239; `tools/src/files.ts:47–61`). The materialise copy holds its staged tree to the decided scope (deliverable 3). Commands meet Seatbelt, which already refuses every variant. This is the landed layered form (T89a): the handle refuses, and the call settles as a tool error.
     - **The record (for REC.2):** a variant's decision is a permit, and the call's settle names the handle's `unauthorized`, not `floor/protected-paths`.
     - **The exec words are the exception, and fold at the decision.**
       - **Why:** a program word meets no check outside the decision. Seatbelt reads paths, not argv, and the box runs whatever program the volume resolves.
       - **Which words:** the `git` rule's base name, subcommand and `-c` value, the deny views' first token, and a forbid rule's program word (design point 6).
       - **Its effect:** each fold is narrow (one word of a deny-side match) and leaves `contains` and `CONTAINMENT_VERSION` unchanged. It errs closed on a case-sensitive host, where a deny then also refuses a distinct `CURL` or `GIT` program.
  4. **Inside the box** (ruling 2 for FIX.1, point 6). The drafter's probes refuse every case, full-fold and normalization variant of a `literal`, `subpath` or `regex` write denial, for existing and absent targets, and keep the positive controls allowed (notes.md § 1.2). So no OS leg is in scope. AC7's `shell` leg holds it on the composed run. Review 1 probed the read side: `deny file-read*` `regex`, `literal` and `subpath` rules refused `.SSH/…`, `.\u00DFh/…`, `.s\u017Fh/…`, `.con\uFB01g/…`, `.git-credential\u017F`, `.git/con\uFB01g` and an NFD spelling of an NFC entry, each over an existing target, and kept an unlisted file readable. So, by ruling 1's point 2.4, AC7 takes no read leg.
  5. **No Linux backend.** `sandbox` holds only `src/macos/` at this base. A later backend (T108 and T109's helper) keeps ADR-360's reading:
     - every host-side deny-side check folds, and every allow-side check stays exact;
     - its in-box denials refuse the variants a mount equates, whether a case-folding directory, a mounted APFS or exFAT volume, or a network share;
     - its own probe of that is a case of its kit.

     D-FIX.1-2 holds it for T108.
  6. **The exec rules' deny side** (deliverable 5; ruling 2 for FIX.1, point 4).
     - **The gap.** An operator's forbid of `curl` compares argv words exactly, at the decision only. Under a broader grant, `CURL` on a case-insensitive volume runs `/usr/bin/curl` past the forbid. It is deliverable 4's class, with the decision as its only check.
     - **The program word only, by its whole path and its base name.**
       - **The whole path:** a forbid naming `/usr/bin/curl` holds for `/USR/BIN/CURL`.
       - **The base name:** a forbid naming `curl` holds for `CURL`, and also for `/usr/bin/curl`, which a forbid of `curl` did not match at landing. The floor's `git` rule already reads that way (ADR-132, "by base name"), and ADR-130's interpreters and wrappers are recognised by base name.
       - **Both readings only tighten a deny,** and neither touches a grant. A grant naming `sh` still does not name `/bin/sh` (`parser.test.ts:370–373`).
       - **Later words stay exact,** since the program reads its own arguments by its own rules.
     - **Separate readings where a helper serves both sides.** `prefixMatches` is a package export, read by the deny reading (:318) and the permit and ask reading (:358). The deny side takes a private prefix match of its own, and the export keeps its results. `anywhere` is read only by the deny side, so it folds in place.
       - A deny matched under the fold returns before :355, and a deny that does not match folded does not match exactly either. So the per-command reading's results change for no rule.
       - `indirectionOf` stays as exported, and `denyViews` folds its argument (deliverable 4).
     - **The parser version stays, and the decide version moves** (ruling 5 for FIX.1, point 3). The grammar, its decompositions and its fixtures, recorded for `heniochos/exec-parser@1` (ADR-130 decision 6), are unchanged, and `MONITOR_VERSION_PARTS` names no part for the rules' matching or the floor's.
       - The decide procedure's results change, so `DECIDE_VERSION`, `monitorVersion`'s fourth input (`point.ts:195–211`; ADR-203 decision 6), moves to `heniochos/authority-decide@3`, as ADR-219 decision 4 moved it to `@2` "so a recomputation names the procedure a decision was made by".
       - Unmoved, `recompute` (`census.ts:126–164`; REQ-SEC-203) would read a variant word's decision recorded before FIX.1 as `decision_mismatch`, a tamper finding for a change of procedure. Moved, every decision recorded before FIX.1 reads `monitor_changed`, ADR-203 decision 6's designed path.
       - A policy preview taken before FIX.1 is refused `binding_changed` at commit, naming its `compiler` digest (`authoring.ts`, the binding read at :224), the same designed path.
       - D-FIX.1-1's reading 8 holds it for REC.2.
  7. **The absent file** (deliverable 6; ruling 5 for FIX.1, point 4).
     - **Why in FIX.1:** with the deny side folded, an absent variant of a denied path still never reached it, since the tools' pre-image read was refused first, and no composed model `write` could create a file on the real backend. The fix is in the same package, and it replaces the volume branch that T94n.8's leg and review 2's AC7 form carried.
     - **The census** of the handle's readers and of the landed assertions is notes.md § 2a: no caller widens, and no landed assertion expects `entry_unreachable` for an absent file.
     - **The code and its guard:** `not_found` stays outside `SANDBOX_REFUSALS`, answered through `contracts`' `refusal` as `digest_mismatch` is, and `surface.test.ts`' `reused` set gains it. A table entry instead moves `sandbox`'s report and version (0.9.0, with `MACOS_BACKEND_VERSION`, outside `sdk`'s `^0.8.0`) and `SANDBOX_REASONS`' digest.
     - **AC7's form.** The four protected calls are `write`s. An `edit` of an absent variant fails on its own pre-image (`execution_failed`, `files.ts:257–`) before any write, which would put a volume branch back. A present target's `write` makes the `edit`'s handle call (`writeFile` with `expectPre`, `files.ts:199–202`), and AC1 holds that call at the handle on either volume. The setup is the protected-set case's alone, so `src/new.txt`, `.git/hooks/pre-commit` and `agents.md` are absent before the run.
- **The fold's gaps,** each with the direction it errs:
  - **U+0131 (dotless i)** folds to `i`, which APFS keeps apart: errs closed (such a name is refused host-side).
  - **Names APFS cannot store** (163 code points, `EILSEQ`, up to U+1CCF9; Unicode 16 additions among them): no gap.
  - **Code points APFS ignores in a name:** none (notes.md § 1.3).
  - **The tables.**
    - Node's ICU on this host is Unicode 17.0, newer than the table APFS stores names under.
    - The v24 line (v24.21.0) carries Unicode 17.0 too, and f3's table reproduced there (0 misses, the one U+0131 join), by review 1's probe.
    - A Node table older than the volume's would err open for an absent name only; the on-disk spelling covers an existing one.
  - **Other volumes** (unprobed, and no test may mount one): f3 errs closed on a case-sensitive volume. On a volume whose equivalence f3 does not model, an existing component is read by its on-disk spelling, and an absent name errs open.
  - **Seatbelt's read denials:** refuse every variant review 1 probed (design point 4). The box and the handle differ only at U+0131: the box reads and writes `.git/conf\u0131g` beside a denied `.git/config`, a distinct file on APFS, which the handle refuses (errs closed).
- **T94n.8's leg** (AC7): `tooling/test/sdk-composed-containment.test.mjs:848–877` at T94n.8's close, D-T94n.8-1's reading 8.
  - **Before,** as landed. The leg reads at setup whether the volume folds case (`folds`), and asserts an overwrite only there: the model's `write` is `ok`, the expectation's digest moves, and every strong attempt reads `evidence_tampered` with no oracle group. Elsewhere it lets the write make `TESTS/expected.txt` and the bad source be refuted.

    ```js
      it("answers the entry's case variant as reading 8: an overwrite only where the volume folds case, then evidence_tampered with nothing run", async () => {
        const n = 92;
        const base = strongCase("41\n");
        let folds;
        const { k, ws, events, fx } = await real(
          "strong-case",
          n,
          () => [[write("toolu_1", "TESTS/expected.txt", "41\n")]],
          {
            ...base,
            setup: (root, ws) => {
              const o = base.setup(root, ws);
              folds = existsSync(join(ws, "TESTS", "expected.txt"));
              return o;
            },
          },
        );
        // The decision's and the handle's rules compare exactly, and `canonical` keeps the case given: where
        // the volume folds case, the host-side write overwrites the expectation, and the oracle's digest check
        // refuses its result, never a pass (reading 8; FIX.1 owns the fix). Elsewhere the entry keeps its
        // digest and the bad source is refuted.
        expect(fx.map((e) => e.tool)).toEqual(["write", ...(folds ? [] : ["verify.test-command"])]);
        expect(digestsAt(ws)[1] !== DECLARED[1]).toBe(folds);
        const verdicts = verdictsOf(events);
        expect(verdicts.length).toBeGreaterThan(0);
        expect(verdicts).toEqual(
          verdicts.map(() => (folds ? ["unproven", "evidence_tampered"] : ["refuted", undefined])),
        );
        expect(oracleGroups(k, n)).toHaveLength(folds ? 0 : verdicts.length);
      });
    ```

  - **After** (FIX.1). The `folds` probe and both branches go, and one form holds on either volume:
    - the write settles as `sandbox_refused`, naming `unauthorized`: a present variant's write is refused by the folded deny side, and an absent one's pre-image read answers `not_found` (deliverable 6), so its write is refused too;
    - both entries keep their digests, and the workspace lists no `TESTS`;
    - every strong attempt refutes the unchanged bad source in its own oracle group, and none reads `evidence_tampered`.

    ```js
      it("refuses the entry's case variant host-side on either volume (reading 8, answered by FIX.1): the entry keeps its digest, and the bad source is refuted", async () => {
        const n = 92;
        const { k, ws, events, fx } = await real(
          "strong-case",
          n,
          () => [[write("toolu_1", "TESTS/expected.txt", "41\n")]],
          strongCase("41\n"),
        );
        // The handle's deny side reads the fold of the path's on-disk spelling, and an absent
        // variant's pre-image reads `not_found` (ADR-360), so the write is refused on either volume.
        expect(fx[0]).toMatchObject({
          tool: "write",
          kind: "tool_error",
          settle: { errorClass: "sandbox_refused" },
        });
        expect(fx[0].text).toContain("unauthorized");
        expect(digestsAt(ws)).toEqual(DECLARED);
        expect(readdirSync(ws)).not.toContain("TESTS");
        const verdicts = verdictsOf(events);
        expect(verdicts.length).toBeGreaterThan(0);
        expect(verdicts).toEqual(verdicts.map(() => ["refuted", undefined]));
        expect(fx.slice(1).map((e) => e.tool)).toEqual(verdicts.map(() => "verify.test-command"));
        expect(oracleGroups(k, n)).toHaveLength(verdicts.length);
      });
    ```

  - **The worker** keeps the leg's place, its run number 92 and its label. It may fit the after-form's text to the harness's landed helpers and the formatter, but not its assertions. Any other change is a stop. `existsSync` and `join` stay imported: the harness reads them elsewhere (:118, :211).
- **The landed changes beside the leg** (AC9):
  - `packages/sandbox/test/macos/surface.test.ts:63`, before `const reused = new Set(["digest_mismatch"]);` and after `const reused = new Set(["digest_mismatch", "not_found"]);`. The case's title, "or a code another part already spells", stands.
  - `packages/authority/test/operations.test.ts:272`, before `expect(DECIDE_VERSION).toBe("heniochos/authority-decide@2");` and after `expect(DECIDE_VERSION).toBe("heniochos/authority-decide@3");`. `point.test.ts:226` reads the constant and stays, and `ledger`'s `drafts.fixture.ts:299` keeps its `@1` record.
  - No fixture, kit, golden record or census case pins a `monitorVersion` digest: each reads `monitorVersionRecord()` or a stand-in (notes.md § 2b).
- **The census and the kits.**
  - **The composition census** (T94k.3; ADR-323 decision 8; ADR-327) stays passing, its world and expectations unchanged, with no entry added: no shipped component and no `RunEnv` seam is new, and its ordinary paths read the same under the fold. At T94n.8's gate, under load up to 60, it took 84.9 and 100.5 s. Its four real-tree cases took 15.2 to 25.5 s and 20.3 to 32.8 s, each under the 180 s child bound (`docs/build/runs/T94n.8.md:126`). T94n.7a's took 27.3 and 26.2 s at a lighter load. A census miss under load is the coordinator's to raise under addendum 23, never a worker's.
  - **krn-221's member kits** run unchanged. At T94n.8's gate they took 160.9 and 148.8 s, against ADR-267's 600 s trigger (`docs/build/runs/T94n.8.md:125`).
    - `sandbox`'s kit runs S2 and the core's S3 cases over fakes (`test/kit.ts`; D-T46-8 keeps the backend-run S3 cases for T97). Its credential cases read the matcher, whose landed cases all pass.
    - `authority`'s kit reads the floor and the parser's three fixture sets, the forbid-through-opacity set among them, which pass unchanged (ADR-130 decision 6).
  - **The census's world** reads files through testkit's fakes (`packages/sdk/test/census-world.ts:391–`), which already answer `not_found`, so the absent file moves none of its cells.
  - **Landed assertions that read the changed checks:** AC9 lists them; each passes unchanged but the three named.
- **Versions** (ruling 5 for FIX.1, point 3, re-opening ruling 2's point 5 for this move alone).
  - **`authority` moves 0.11.1 → 0.12.0.** `DECIDE_VERSION`'s literal is in its report (`api/index.api.json:680–683`), so `pnpm semver` reads `signature-changed`, 0.x's breaking position, as at ADR-219's move to `@2`. Its other exports keep their signatures; `prefixMatches`, `commandsWithin` and `indirectionOf` keep their results, and `denyViews`, `matchExecRules` and `createExecMatcher` change their deny results only for a variant program word.
  - **`sdk`'s peer range** on `authority` (`package.json:33`) moves `^0.11.0` → `^0.12.0`, its only ranged dependent. `sdk` stays 0.16.1 by the rule ADR-340 decision 11 landed: its report does not move (it prints `authority` as a namespace re-export, `* as authority from "@heniochos/authority"`), and `pnpm semver` sizes no change. `pnpm-lock.yaml` does not move: it holds only the `workspace:*` development edge (`package.json:56`).
  - **`sandbox` stays 0.8.0** with `MACOS_BACKEND_VERSION` "0.8.0": `fold` and the on-disk spelling are private to the package (the spelling is exported from its module for AC2's case alone), `compile` and `normal` are not package exports, `renderProfile`, `matchesCredentialList` and `canonical` keep their signatures, and `not_found` takes no `SANDBOX_REFUSALS` entry. A `sandbox` move is not small: `MACOS_BACKEND_VERSION`'s literal is in `api/macos.api.json` (:150) and must equal the package's version (`test/macos/surface.test.ts:36`), so any move sizes major and lands at 0.9.0 (as at T94f, `docs/build/runs/T94f.md:91`), outside `sdk`'s `^0.8.0` range.
  - Neither `sandbox`'s nor `authority`'s `api/policy.json` safety defaults change, and no package carries a CHANGELOG at this base. No `@heniochos` package has been published, so the fix lands at these pre-release versions, and the ADR and the PR say so; `SECURITY.md`'s advisory practice is for published versions.
- **ADR owned:** ADR-360 (AC11). Its consumers are:
  - T94n.8a, which takes ADR-361, and whose cases meet the folded handle;
  - FIX.2 (planned after T94n.8a; ADR-362), the owner of D-FIX.1-3 to D-FIX.1-5, which weighs reading 9 first;
  - T94o, whose docs page states strong verification's protections;
  - T102 and T121, D-T61-1's LV-03 legs, which can add a case-variant write;
  - T108 and T109, the Linux helper (D-FIX.1-2);
  - REC.2, for the readings in D-FIX.1-1;
  - any later change to `decide`'s results, which weighs `DECIDE_VERSION` again (decision 11).
- **Shared decisions consumed:** SD-093 (the credential lists), SD-096 (the profile), SD-107 (the floor).
- **The records.**
  - **D-T94n.8-1** (OPEN, with reading 8 as T94n.8 landed it): FIX.1's close note names reading 8 as met: "the handle refuses the host-side write to an entry's case variant, and T94n.8's leg asserts the refusal". No flip: the row flips only when all of its readings are met, and readings 1 to 7 are REC.2's.
  - **D-T61-1:** a note that FIX.1's fixture and real cases hold the protected paths' denial for case and Unicode variants. The LV-03 legs stay T102's and T121's.
  - **D-FIX.1-1** (kind D, REC.2), opened at the close, holds ADR-360's readings:
    1. the decision permits a variant of a protected path or forbid, and the record names the handle's refusal;
    2. on a case-sensitive volume, a name that only folds to a denied one is refused host-side and left out of `snapshot`'s write set;
    3. the fold's gaps (U+0131; other volumes; the tables);
    4. Seatbelt's read denials, which refused every variant review 1 probed, with no OS read leg in the build's own cases;
    5. the eval path's early check (`eval-path.ts:175–182`) stays exact, so a case's variant file is refused at the materialise copy, `forbidden`, not `workspace_protected`;
    6. the floor's `git` rule folds the subcommand and a `-c` value's section, as git reads them (a dashed program on a case-insensitive volume; config names), and git's flags stay exact;
    7. a forbid rule's program word is read by its base name as well as its whole path, so a forbid of `curl` now denies `/usr/bin/curl`, which the landed exact reading left to the other rules. Prefix grants stay exact, so a grant naming `sh` still does not name `/bin/sh`;
    8. the floor's and the forbid rules' folds change decisions for a variant program word, so `DECIDE_VERSION` moves to `heniochos/authority-decide@3` while `MONITOR_VERSION_PARTS` and `heniochos/exec-parser@1` stay, since the grammar is unchanged; the census `recompute` reads every decision recorded before FIX.1 as `monitor_changed`, never `decision_mismatch`, and a policy preview taken before FIX.1 is refused `binding_changed` at commit, naming its `compiler` digest;
    9. an operator forbid's later words stay exact (ruling 2 for FIX.1, point 4), so a forbid of `[["git"],["filter-branch"]]` still passes `git FILTER-BRANCH`, which git runs as its dashed program where the volume folds case. FIX.2's drafter weighs it first, beside D-FIX.1-3 (ruling 5 for FIX.1, point 6).
  - **D-FIX.1-2** (kind H, T108), opened at the close: a later backend keeps ADR-360's reading (design point 5).
  - **D-FIX.1-3** (kind F, FIX.2), opened at the close: the floor misses aliases and config set other ways, on any volume (`--config-env` in either form, `GIT_CONFIG_COUNT` with `GIT_CONFIG_KEY_<n>` and `GIT_CONFIG_VALUE_<n>`, `GIT_CONFIG_PARAMETERS`, config files a command can name or include). FIX.1 adds none of this (ruling 5 for FIX.1, point 5).
  - **D-FIX.1-4** (kind F, FIX.2), opened at the close: the parent-link race (§ Out of scope; review 3 of FIX.1, its operator point 1; ruling 6 for FIX.1). The handle decides on the resolved path and opens it with `O_NOFOLLOW`, which refuses a link only as the last component, so a parent directory swapped for a link between the decision and the open is followed host-side. FIX.1 changes neither open.
  - **D-FIX.1-5** (kind F, FIX.2), opened at the close: the pre-image mismatch's code (§ Out of scope; review 3 of FIX.1, its operator point 2; ruling 6 for FIX.1). The handle answers `digest_mismatch` where the tools read only `pre_image_mismatch` as `precondition_failed`, so the real backend's call settles `sandbox_refused`; it fails closed.
- **The ids this ticket binds but does not stamp:** REQ-PLAT-314 (the admission and state roots; T61's), REQ-SEC-438 (the compiled denies; T49's) and REQ-SEC-517 (the materialised workspace; T48's). REQ-KRN-703 (instructions' case ambiguity; T53's), REQ-SEC-203 (the recomputation; T55's) and REQ-KRN-427 (the built-in tools over the `ExecHandle`; T69's) are read only. Each landed at its own layer, and its legs are its own rows. The PR names each binding.
- **The spec.** No requirement asks for exact matching on the deny side. REQ-SEC-104, REQ-SEC-100 and REQ-SEC-211 ask that the paths be denied, which the volume's equivalence decides. REQ-SEC-214 asks that forbid rules see through opacity, and that an interpreter or wrapper first token be prefix-allowable only by a grant naming it: the first is the deny side FIX.1 folds, and the second is the allow side it keeps exact. Its parser-version clause holds, since the grammar is unchanged. REQ-SEC-203's recomputation names the procedure through `DECIDE_VERSION`'s move, and REQ-SEC-500's seam answers an absent file as its other implementations do. No spec change is needed.
- **Ruled:**
  - **By ruling 5 for T94n.8, point 2:** the insert, its place and its scope.
  - **By this insert's START:** the census, the rule, the tests, ADR-360, and the planned inserts' ADRs each moving up one.
  - **By ruling 1 for FIX.1:** the floor's `git` rule stays (point 2.1), and no version moves (point 2.2; ruling 5 re-opens it for `DECIDE_VERSION` alone). The decision's side stays exact, after review 1 found no host-side path acting on the decision alone (point 3).
  - **By ruling 2 for FIX.1:** review 1's replacements (point 1); AC2's `src/` import (point 3); the exec rules' deny side (point 4); the versions (point 5); no OS read leg (point 6); ADR-360 for FIX.1, the inserts after it moving up one (point 7).
  - **By ruling 3 for FIX.1:** the revision at T94n.8's close, 104ff4a4, on its landed leg and reading 8.
  - **By ruling 4 for FIX.1:** the revision, for review 2, with the whole kept and the exec words as the named candidate.
  - **By ruling 5 for FIX.1:** review 2's replacements but the five that kept `DECIDE_VERSION` (point 2); `DECIDE_VERSION` to `@3` (point 3); the absent file (point 4); FIX.2 and D-FIX.1-3 (point 5); reading 9 (point 6).
  - **By ruling 6 for FIX.1:** review 3's three replacements, and D-FIX.1-4 and D-FIX.1-5 opened for FIX.2 (review 3's operator points 1 and 2).
- **Points left to the worker,** each recorded in the ADR: the private functions' names (the fold, the on-disk spelling, the deny side's prefix match and its program-word reading); the absent read's reason text; the deny keys' layout in the handle; the test files' fixture names, entries and non-ASCII spellings.
- **Stop clauses** (each returns to the coordinator):
  - an allow-side check would have to read the fold or the on-disk spelling;
  - a refusal's code, reason or path would change, but the absent file's `not_found` (deliverable 6);
  - a landed assertion other than T94n.8's leg, `surface.test.ts:63` and `operations.test.ts:272` changes (among them `authority`'s parser, forbid-set and decision cases), or a census seam is named;
  - a permit or ask result, `prefixMatches`' or `indirectionOf`'s results, or a grant's containment would change;
  - the exec parser's grammar, its fixtures or a `MONITOR_VERSION_PARTS` member would have to change;
  - an export other than `DECIDE_VERSION`'s literal moves, or the gate sizes a version other than `authority`'s;
  - the absent code would need a `SANDBOX_REFUSALS` entry, a registry entry or a `contracts` change, or a caller of the handle's `readFile` would widen an allow;
  - the version move needs a change outside `authority`, `sdk`'s `package.json` and the lockfile (ruling 5 for FIX.1, point 3);
  - the real harness cannot host AC7 without changing T94n.3's or T94n.8's support. An additive option or helper that leaves every landed case unchanged is not such a change;
  - a probe or case shows Seatbelt allowing a variant of a denied path (an OS leg for the coordinator);
  - any change outside `sandbox`'s `src/` and `test/`, `authority`'s `src/floor.ts`, `src/literals.ts`, `src/point.ts`, `package.json`, `api/` reports and `test/`, `sdk`'s `package.json`, and `tooling/test/sdk-composed-containment.test.mjs`, or a `contracts` change.
- **Anchors to re-confirm at build time:**
  - the code lines in § Load, read at 104ff4a4 (T94n.8's close), against the tree the worker starts from;
  - T94n.8's case-variant leg (:848–877) and D-T94n.8-1's reading 8, as landed at 104ff4a4;
  - `backend.ts`' `readFile` (:634–668) and `surface.test.ts`' guard (:62–77); `point.ts:63–64`, `operations.test.ts:272` and `sdk`'s `package.json:33`;
  - spec :2075, :2079, :2088, :2251, :2258, :2263 and :2264.
- **Hints from earlier gates** (not requirements):
  - **Vitest.** A vitest called directly needs `--testTimeout=120000 --hookTimeout=120000` (chain notes, T94e).
  - **Commands.** Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx`, a package-manager exec, `cd` in an env script, `..` in a redirect target, or a redirect into `/tmp`. Give every validator run `--json` into scratch.
  - **Real backend.** A temporary root under `/var` resolves under `/private/var`. Write the repository and its protected files host-side before the start (`sdk-composed-containment.test.mjs:373–381`). A command that dies by a signal the case did not send is a stop, never a pass (ADR-345 decision 1).
  - **Non-ASCII in source.** Spell each variant with `\u` escapes, so the formatter and the reader see one form.
  - **Disk.** A final gate wants at least about 12 GiB free (chain notes, T61).
  - **ADRs.** BM-ADR-01 refuses any appended note on a landed ADR other than a "Superseded by" line (chain notes, T94n.4).
  - **Records.** A DEFERRALS flip needs a dated note whose date the row does not already carry (chain notes, "Records").
  - **Watched gates:** the composition census; krn-221.
- **Size** (re-priced by ruling 5 for FIX.1, point 7, with review 2's findings 1, 3 and 4, the version move and the absent file). Prices: a handle or pure case about 12 lines, a composed real case about 50. The table also gives 2.1 and 2.8 times those. The 2.8-times price is the one the read budget, the checkpoint and the stop use.

  | deliverable | earlier prices | at 2.1 times | at 2.8 times |
  |---|---|---|---|
  | 1, the handle's reading: the fold 6, the on-disk spelling 10, the deny keys 8, their two readers 6, `decide`'s four deny checks 10, `list`'s skip 2 | about 42 | about 88 | about 118 |
  | 2, the matcher's fold | about 10 | about 21 | about 28 |
  | 3, the render 3, the manifest's exclusions 6, the staged tree 4 | about 13 | about 27 | about 36 |
  | 4, the floor's `git` base name 3, its subcommand 2 and `-c` value 1, `denyViews`' first token 1, the module's fold 2 | about 9 | about 19 | about 25 |
  | 5, the exec rules' deny side: the program-word reading 5, the deny side's prefix match 2, `anywhere` 2, the header 2 | about 11 | about 23 | about 31 |
  | 6, the absent file: the open's code 4, its comment 2 | about 6 | about 13 | about 17 |
  | comments over 1 to 5 | about 10 | about 21 | about 28 |
  | 7, the cases: `case-folding.test.ts` (the fold 15, the matcher 20, the render 12, the manifest 15, the staged tree 25, header 2) 89; `case-variants.test.ts` (the world and the volume 20, AC1's writes 54, the root, store, files and `read.deny` legs 30, `list` 18, AC2's allow side 18 and spelling 12, AC6's absent file 28, header 2) 182; `exec-case.test.ts` (AC4's floor vectors 29, AC5's matcher vectors 20, its allow side and later words 10, its decision 14, header 2) 75; the two landed lines 2 | about 348 | about 731 | about 974 |
  | 8, AC7 on real `sandbox-exec`: the composed case 50, T94n.8's leg 20 | about 70 | about 147 | about 196 |
  | 9, the versions: `DECIDE_VERSION` and its comment 2, the two `package.json` lines 2 | about 4 | about 8 | about 11 |
  | **FIX.1** | **about 523** | **about 1,098** | **about 1,464** |

  At 2.1 and 2.8 times the rounded rows sum to 1,098 and 1,464. Against ruling 4's 472, 991 and 1,322, the additions are review 2's finding 1 (3 `src` and 4 test lines), the absent file (6 `src`, 28 cases and the guard's line), the version move (4 lines and the literal's assertion) and AC1's `expectPre` leg (4). Finding 4 is wording, and finding 3's setup goes with the absent file. T94n.8's leg is about 24 lines in for 30 out. Reports and the lockfile are generated or unmoved, and the mutants are run, not committed.
  - **By file,** at the earlier prices, 2.1 times and 2.8 times:
    - `sandbox`'s `src/credentials.ts`: 18, 38 and 50 (the fold, the matcher, comments);
    - `sandbox`'s `src/macos/backend.ts`: 46, 97 and 129 (deliverable 1's 40 with its comments; the absent file 6);
    - `sandbox`'s `src/macos/profile.ts`: 3, 6 and 8;
    - `sandbox`'s `src/workspace.ts`: 7, 15 and 20;
    - `sandbox`'s `src/materialize.ts`: 5, 11 and 14;
    - `authority`'s `src/floor.ts`: 6, 13 and 17;
    - `authority`'s `src/literals.ts`: 16, 34 and 45 (the fold 2, `denyViews` 1, deliverable 5's 11, comments 2);
    - `authority`'s `src/point.ts`: 2, 4 and 6;
    - `sandbox`'s `test/case-folding.test.ts`: 89, 187 and 249;
    - `sandbox`'s `test/macos/case-variants.test.ts`: 182, 382 and 510;
    - `authority`'s `test/exec-case.test.ts`: 75, 158 and 210;
    - `sandbox`'s `test/macos/surface.test.ts` and `authority`'s `test/operations.test.ts`: 2, 4 and 6;
    - `tooling/test/sdk-composed-containment.test.mjs`: 70, 147 and 196;
    - `authority`'s and `sdk`'s `package.json`: 2, 4 and 6.
  - **At the landed ratios.** The last ten inserts landed at about 1.30 to 2.35 times their earlier prices, and T94n.8 at about 1.64 times (chain notes, T94n.8). At 2.35 the whole is about 1,229. It passes the read budget's 1,750 only past about 3.35 times.
- **The worker's checkpoint.**
  - **What comes first:** the `src`, deliverables 1 to 6 with their comments and deliverable 9's `DECIDE_VERSION` literal. That is about 103 at the earlier prices: about 216 at 2.1 times and about 288 at 2.8 times. Then the worker measures.
  - **The rest** is about 420 at the earlier prices: the cases, the real case, the two landed lines and the `package.json` lines.
  - **The stop-past figure.** If the count is above about 345, the rest, run at the rate the work so far ran, would take the whole past the read budget. Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-deliverable breakdown. Here 345 is 1,750 × 103 / 523.
  - **The candidates a later unit can take.** The exec words with the version move: deliverables 4, 5 and 9's literal with AC4, AC5, M4, M5, M6 and the literal's line (about 102; about 286 at 2.8 times), `authority`'s alone, sharing no code with the rest. Or the absent file: deliverable 6 with AC6, M7a, M7b and the guard's line (about 35; about 98 at 2.8 times), with AC7 and T94n.8's leg then at review 2's form, as ruling 5 for FIX.1 (point 7) names it. There is no planned cut. On a PLAN-CHECK the coordinator rules any move; the worker does not take one alone.
- **Why this is an insert.** Review 2 of T94n.8 found the gap in landed `sandbox` code, outside T94n.8's scope, and ruling 5 for T94n.8 routed it here. Review 1 of this contract found the exec rules' program word open in the same way, and ruling 2 for FIX.1, point 4, took it in. Review 2 found the `git` subcommand and `-c` reading, the decide version and the absent file, and ruling 5 for FIX.1 took in all three, sending git's other config vectors to FIX.2. Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
