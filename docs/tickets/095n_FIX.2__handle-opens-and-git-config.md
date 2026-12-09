# FIX.2 — Handle opens and git config

- **Sequence:** 95n of 148 (fix 2) · **Phase:** 1a · platform · **Kind:** ticket
- **Tag:** security fix
- **base_branch:** current checkout
- **Depends on:** T29, T30, T46, T53, T55, T61, T63, T69, T94d, T94n.3, T94n.8, FIX.1
- **Run:** `implement-spec spec=docs/tickets/095n_FIX.2__handle-opens-and-git-config.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (ADRs and records not counted, as in § Notes' estimate; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.2 is a security fix at chain row 95n, directly after FIX.1 and before T94n.8a (planned), T94n.9 (planned) and T95. It is not one of T94's run-time inserts. FIX.1's three reviews found three landed defects outside its case and Unicode scope, and the coordinator routed them here under the operator's delegation of 2026-12-08 (ruling 5 for FIX.1, point 5; ruling 6 for FIX.1, point 3), in the form of FIX.0 and FIX.1. They are:
- **D-FIX.1-3:** git's other config vectors past the floor's `git` rule, in `authority`;
- **D-FIX.1-4:** the macOS handle's opens through a parent link, in `sandbox`;
- **D-FIX.1-5:** the pre-image mismatch's code, between `sandbox` and `tools`.

FIX.1's rows plan FIX.2 directly after T94n.8a. Ruling 1 for FIX.2 (point 2) moved it before T94n.8a, onto FIX.1's close: it closes an escape from the workspace that needs no race, in the functions FIX.1 just changed. By ruling 2 for FIX.2 (point 2), FIX.2 also takes the same defect class in `instructions`' Node file port, which no row carries (deliverable 10). FIX.2 weighs D-FIX.1-1's reading 9, an operator forbid's later words, and leaves it to REC.2 with its reason (ruling 1 for FIX.2, point 5; § Notes, design point 4).

**Before this ticket in the chain.** FIX.1 has landed: PR #165, its close b147a4ab32a5417eb57829b16b8c238cdc544e2d and its change eaf8b347, on its insert e430e2f8; ADR-360; run ledger `docs/build/runs/FIX.1.md`. This contract is drafted on that close, and every file:line below is read there.
- **What FIX.1 landed.** The handle's deny keys are the fold (f3) of `onDisk`, `realpathSync.native` over the existing prefix, and the allow side stays exact on `canonical`. An allowed absent path reads `not_found` after the decision; a dangling link, or a path through a file, reads `entry_unreachable`. The floor folds `git`'s base name, its subcommand and a `-c` value's section, and the deny views fold their first token. `DECIDE_VERSION` is `heniochos/authority-decide@3`.
- **Its versions.** `authority` is 0.12.0. `sdk` is 0.16.1, with peer ranges `^0.12.0` on `authority` and `^0.3.0` on `instructions`. `sandbox` is 0.8.0, `tools` 0.4.2, `instructions` 0.3.1, `testkit` 0.10.0 and `contracts` 0.35.8.
- **Its rows.** D-FIX.1-1 to D-FIX.1-5 are OPEN.
- **What comes after.** T94n.8a is planned directly after FIX.2 and is inserted on FIX.2's close.

**What happened** (read at b147a4ab; re-confirm at the tree the worker starts from):

- **The floor reads an alias from one source only.** `gitSubcommand` (`packages/authority/src/floor.ts:285–306`) reads an alias only from a `-c` value, by FIX.1's fold (:292–298). On this host's git (`/Library/Developer/CommandLineTools/usr/bin/git`, 2.39.3), the drafter's probes (notes.md § 1.2) pushed to a scratch remote through an alias defined each of these ways:
  - `--config-env=alias.p=V` and `--config-env alias.p=V` (G02, G03);
  - `GIT_CONFIG_COUNT` with `GIT_CONFIG_KEY_0=alias.p` and `GIT_CONFIG_VALUE_0` (G04);
  - `GIT_CONFIG_PARAMETERS="'alias.p'='push'"` (G05).

  The floor reads none of them. The same probes pushed through a program a config value names: `-c core.editor=…`, `GIT_EDITOR`, `EDITOR`, `-c diff.external=…`, and an `ext::` URL with `protocol.ext.allow=always` (G28–G30, G32, G34). Review 1's probes pushed through an `ext::` inside a `-c` value or key and through `ext::`'s own `% ` escape, and through a program an option names (`ls-remote --upload-pack=…`, `fetch --upload-pack=…`; notes.md § 1.2). An alias rewrites history as readily as it pushes (G26), but the rule denies an alias only as `floor/git-push` (:325), so an alias passes a run that lifts that rule alone.
- **The handle's opens follow a link in a parent.** The macOS handle's `readFile` and `writeFile` decide on `locate`'s path (`packages/sandbox/src/macos/backend.ts:390–393`, through `canonical`, :177–186). They then open it with `O_NOFOLLOW` (:687, :737–741), which refuses a link only as the last component.
  - **No race is needed** (notes.md § 1.1 B). `canonical` resolves through Node's JavaScript `realpathSync`, which reads a link's target lexically. For a link whose target climbs out of another link (`d` → `lk/../made`, with `lk` → a directory elsewhere), the resolution fails and `canonical`'s fallback keeps `d` as written. The decision's allow side then reads a path under the workspace, while the kernel resolves `lk` first and then `..`.
  - **What the probe did:** the `readFile` open read the other directory's file, and the `writeFile` open created a file there (B4, B5). So once a box process has made two links, the model's `read` and `write` reach any file the orchestrator can that no deny list names. FIX.1's deny key (`denyKey`, :202–203, over `onDisk`, :187–201) resolves the pair as the kernel does, so a credential path, a protected root or a profile deny is still refused at the decision; the allow side keeps `canonical`'s reading (:362, :386). The coordinator reproduced the form (ruling 1 for FIX.2, point 1).
  - **With a race:** a parent directory swapped for a link between the decision and the open is followed the same way, a protected path inside the workspace included.
  - **The same reading elsewhere:** `writeFile`'s `expectPre` read (`existsSync`, `readFileSync`, :725–734) follows every link, its leaf's included. `list`'s walk (:752–795) and `snapshot`'s (:394–415) read by path, and an open with no `O_NONBLOCK` of a FIFO the box made blocks the orchestrator (§ Notes, design point 7).
- **The handle's code for a moved pre-image differs from the tools'.** The handle answers a moved pre-image `digest_mismatch` (:728–732). The tools read only `pre_image_mismatch` as `precondition_failed` (`packages/tools/src/files.ts:203–209`), the code testkit's fake answers (`packages/testkit/src/fakes.ts:556–572`). So on the real backend the call settles `sandbox_refused`. It fails closed and writes nothing.
- **`instructions`' Node file port follows a swapped parent** (review 1, point 7). `nodeFiles` (`packages/instructions/src/files.ts:61–134`) lists one directory by path (`readdir`, `lstat`; :73–109) and binds each read to the identity its listing saw: `read` (:110–132) opens with `O_NOFOLLOW` (:111–114) and compares device, inode, size and modification time (:121–124). A directory swapped for a link between its parent's listing and its own is listed through the link, so the outside file's identity matches, and the read returns its bytes.
  - **What review 1 showed:** with the port's own calls, the `O_NOFOLLOW` read returned an outside `AGENTS.md`'s bytes, and an `O_NOFOLLOW_ANY` open refused it `ELOOP`. The lexical form does not reach it: `root` resolves natively (:63–72), and no caller traverses a link entry.
  - **What it reaches:** only files named `AGENTS.md`, read at the run's compile (`sdk`'s host builds the port as `nodeFiles()`, `packages/sdk/src/defaults/host.ts:232`) into the instructions the provider receives, and a box process must be alive at the compile (ADR-319).

**The fix, in one line:**
- **The floor** reads an alias from every command-line and environment source and denies it under either rule. It reads every assignment value, every word after a `git` word and the text after every `ext::` as a script. Config read from files, programs found on a path, and hooks stay the sandbox's, by ADR-130's reasoning.
- **The handle** opens with darwin's `O_NOFOLLOW_ANY` and `O_NONBLOCK` and acts only on regular files. It reads the pre-image through the write's own descriptor, walks `list` and `snapshot` link-free, and answers a moved pre-image `pre_image_mismatch`.
- **`instructions`' port** reads with darwin's `O_NOFOLLOW_ANY` in place of `O_NOFOLLOW`, and with `O_NONBLOCK` on every platform: `ELOOP` answers the landed `source_changed`, and a FIFO put in place of a listed file opens at once and the landed identity check refuses it, `source_changed`.
- **`DECIDE_VERSION`** moves to `heniochos/authority-decide@4`.

## Load (read these — do not re-read others)

- **The rulings** (gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, under `docs/planning/work/_coordinator/`, cited by path and SHA256):
  - **This insert's drafter START,** `2026-12-08-FIX.2-drafter-start.txt`, SHA256 `03a0a54eae17b50d0214b87db41eb312f3c5f12c52eb16435926c6be386e0e1a`: the scope, the census, the rule, the tests, the host-safety rules.
  - **Ruling 5 for FIX.1,** `2026-12-08-FIX.1-ruling-5.txt`, SHA256 `702ae1b9f1706efe7dc54bb4aa3aa96894f5b52c30e1eb038fe97f775f64097b`: point 5, FIX.2's place and ADR; point 6, reading 9.
  - **Ruling 6 for FIX.1,** `2026-12-08-FIX.1-ruling-6.txt`, SHA256 `b893c7526f81b7106bfd6a9b704faf7ed7535623714b3037c9a406a94c376abc`: point 3, D-FIX.1-4 and D-FIX.1-5 to FIX.2.
  - **Ruling 1 for FIX.2,** `2026-12-08-FIX.2-ruling-1.txt`, SHA256 `0cab5cb92287b639ca9e944cd2b155ae120668e6b315db3d27af35b3460a5219`: point 1, the link form confirmed; point 2, the place before T94n.8a and ADR-361; point 3, the disclosure; point 4, `@4` and the versions; point 5, reading 9.
  - **Ruling 2 for FIX.2,** `2026-12-08-FIX.2-ruling-2.txt`, SHA256 `4bbb418e0af6d3cdf9458f4d886ccbe0c0492308d6a094ec37c0c98abce50bf2`: point 1, every later `git` word read as a script; point 2, `instructions`' port and its cut; point 3, REQ-KRN-427; point 5, the hard-link and FIFO answers.
  - **Ruling 3 for FIX.2,** `2026-12-08-FIX.2-ruling-3.txt`, SHA256 `7f69f742932fc6201d4f87a244c3b8aedbf32f25a71362e9d2fa18c029900591`: the revision on FIX.1's close.
  - **Review 1 of this contract,** `docs/planning/work/BUILD/inserts/FIX.2/review-1.md`, SHA256 `c8deb610613283b3b96aa5e036aa5a49410357d8212cea99cd1e85918283a18e`: its probes (the `ext::` and option vectors, the hard links, the FIFOs, the port's race).
  - **The coordinator's later rulings and reviews,** with their paths and SHA256s, as the coordinator gives them at the insert.
- **The drafter's notes** (`docs/planning/reviews/<date>_insert-FIX.2/notes.md` once committed with the reviews):
  - § 1, the probes;
  - § 2, the floor's census;
  - § 3, the rule's form;
  - § 4 and § 5, the handle's census and form;
  - § 6, the code;
  - § 7, reading 9;
  - § 8, the landed assertions;
  - § 9, the size;
  - § 13, `instructions`' port.
- **The ADRs** (committed):
  - **The floor:**
    - ADR-129, the one containment function;
    - ADR-130: decision 3, the deny views; its Consequences, which make the sandbox the boundary for anything `exec` runs;
    - ADR-132, `floor@1`'s `git` rule, "as does an inline `-c alias.*`";
    - ADR-203 decision 6, `monitorVersion`;
    - ADR-219 decision 4, `DECIDE_VERSION`'s last landed move.
  - **The handle:**
    - ADR-176, the handle contract;
    - ADR-215, the backend's place;
    - ADR-216: the canonical rule paths, and its deferral of running the handle's file acts in the box;
    - ADR-239, the built-in tools over the `ExecHandle`.
  - **`instructions`' port:**
    - ADR-199 decision 1, the file port: `read` opens with `O_NOFOLLOW` and binds to the listing's identity, refusing `source_changed`; its rejected sleep-based race test;
    - ADR-319, the composed run's instruction set.
  - **The rest:**
    - ADR-340 decision 11, a peer range's move with `sdk` unmoved;
    - ADR-345 decision 1, the real harness;
    - ADR-359, T94n.8's protected oracle files over `list`;
    - ADR-360, FIX.1's: decisions 5 and 11 on the floor and `DECIDE_VERSION`, decision 1 on the deny key, and decision 10 on the absent file.
- **The contracts** (committed): FIX.1's (its form, its deliverables 4 and 6, its Notes on the guard and the versions) and T94n.3's (the real harness).
- **FIX.1's run ledger** (`docs/build/runs/FIX.1.md`): § Progress (:55), why AC7 sets `maxIdenticalToolErrors` to 5, and its gate's figures.
- **Spec rows** (`docs/2_canonical_spec.md` at the manifest's Identity pin): REQ-SEC-211 (:2258), REQ-SEC-214 (:2264), REQ-SEC-500 (:2088), REQ-KRN-428 (:2829), REQ-SEC-100 (:2075), REQ-SEC-104 (:2079) and REQ-KRN-703 (:2708). Read only: REQ-SEC-213 (:2263), REQ-SEC-203 (:2251) and REQ-KRN-427 (:2828).
- **Manifest:** `00_MANIFEST.md`: `§ Cross-cutting invariants`, `§ Operating rules`, and `§ Plan extensions` (this insert's line).
- **The style guide:** `docs/contributing/style.md` (AC13).
- **Code** (read at b147a4ab, FIX.1's close; re-confirm each at the tree the worker starts from):
  - **`authority`'s `src/floor.ts`:**
    - the `literals.js` import of `denyViews` and `fold` :28;
    - `GIT_PUSH` and `GIT_REWRITE` :70–74;
    - `GIT_VALUED` :76–85;
    - `gitSubcommand` :285–306, its alias tests :292–298 (FIX.1's fold of the `-c` value), its `GIT_VALUED` skip :299–300;
    - `gitRule` :307–337, its base-name and subcommand folds :315–323, the alias's rule at :325;
    - `patternRuns` :339–359;
    - `execFloor` :361–376, its limit :370–375;
    - `matchFloor`'s `exec` branch :406–437, its pattern runs :421–435.
  - **`authority`'s other modules:**
    - `src/literals.ts`: `LITERAL_LIMITS` :93–98; `fold` :115–121 (a module export, not a package export); `lex` :159–221, its quoted strings :183–190; `literalWords` :223–231; `denyViews` :233–275, unchanged here;
    - `src/exec.ts`: `ASSIGNMENT` :70, the leading-assignment rule :192–194;
    - `src/point.ts`: `DECIDE_VERSION` :63–69, its doc comment naming T63's `@2` and FIX.1's `@3`;
    - `src/census.ts`: `recompute` :126–164;
    - `api/index.api.json:680–686`;
    - `package.json` (0.12.0).
  - **`sandbox`'s `src/macos/backend.ts`:**
    - the `node:fs` imports :24–41;
    - `sha` :172–173;
    - `canonical` :177–186; `onDisk` :187–201; `denyKey` :202–203;
    - `entryKind` :234–243;
    - `handle(` :288; the deny keys taken once :305–320;
    - `decide` :326–389, its `key` parameter :331, the allow side :362 and :386;
    - `locate` :390–393;
    - `snapshot` :394–415: its walk with the on-disk spelling `disk` :397–406, its roots and `existsSync` :407–413; read by `exec` (:536) and `start` (:594);
    - the command's cwd :510–523;
    - `readFile` :673–712: its open :685–695, with FIX.1's `not_found` at :692–694; its positional reads :696–708;
    - `writeFile` :713–751: its pre-image read :725–734, its code :728–732, its open :735–744, its unpositioned `writeSync` :746;
    - `list` :752–795: its decision :760; its walk :764–788, with its names :765, its key :769, its protected skip :770–772, its `lstatSync` :773, its digest :775–782, its recursion :784–786; its root walk :789;
    - `const provider` :809; the probe's directory :827–852;
    - `setup` :896–913.
  - **`sandbox`'s other files:**
    - `src/refusals.ts` (`SANDBOX_REFUSALS` :19–58; `refusalClass` :62–);
    - `src/sandbox.ts:544–559`, the core's `list`, which keeps an entry's optional `size` and `mode`;
    - `src/materialize.ts:183–251` and `src/workspace.ts:382–564`, read for the census only;
    - `src/macos/index.ts`, which exports `canonical` (unchanged here).
  - **`instructions`:**
    - `src/files.ts`: the module header :1–7; the imports :8–13; `identityOf` :56; `nodeFiles` :60–134, its doc comment :60; `root` :63–72; `list` :73–109; `read` :110–132, its open :111–114 (`O_NOFOLLOW` at :113), its refusal :115–119, its identity check :121–124;
    - `src/compile.ts:172` and :337, `src/trust.ts:117`, :142 and :173, and `src/binding.ts:118`, the port's callers, read for the census only;
    - `package.json` (0.3.1, its only peer `contracts`);
    - `api/index.api.json:1411–1417`, `nodeFiles`' entry and its doc hash; `api/package.api.json:4`, its version.
  - **`tools`, `testkit`, `contracts` and `verify`:**
    - `tools/src/files.ts`: `current` :147–154; `mutate` :162–216, its write with `expectPre` :199–202 and its refusals :203–209;
    - `tools/src/coding.ts`: `codingTools` :279, and `BuiltinRun` and `BuiltinContext` :89–103;
    - `testkit/src/fakes.ts:545–572`, the fake's `readFile` and `writeFile`;
    - `contracts/src/compute/seams.ts:37–65`, `WriteFileResult` and the handle's `list`;
    - `contracts/src/errors.ts:25–32`, `refusal`;
    - `verify/src/protect.ts:131–165`, `listed` and `intact` over `list`;
    - `tools/src/files.ts:112–116`, the `read` tool's refusal, and :168–175, `mutate`'s read before a write.
  - **`sdk`:**
    - `package.json`: `version` 0.16.1 (:3); the `@heniochos/authority` peer range `^0.12.0` (:33) and its `workspace:*` dev edge (:56); the `@heniochos/instructions` peer range `^0.3.0` (:43) and its dev edge (:66);
    - `src/defaults/host.ts:232`, the host's `instructionFiles` as `nodeFiles()`.
  - **Tests:**
    - `authority`:
      - `test/floor.test.ts`: the floor and `run` helpers :15–43; the exec cases :110–170; the lift :233–249;
      - `test/decide-support.ts`: `GR.exec` :83–94;
      - `test/decide.test.ts`: the floor-first case :333–342;
      - `test/operations.test.ts:271–272`;
      - `test/point.test.ts:221–227`;
      - `test/cases.ts`: the kit's lift cases :182–245;
      - `test/no-network.ts`.
    - `sandbox`:
      - `test/macos/support.ts`: `world` :76–123, `backend` :176–187, `placement` :189–205;
      - `test/macos/surface.test.ts`: the refusal-code guard :62–77, its `reused` set :63 and its pattern :66;
      - `test/macos/no-network.ts`;
      - `test/macos/cases.ts`: the `readFile` and `writeFile` cases at :232, :330, :352, :413, :435 and :450; the diff write set :619–637;
      - `test/macos/probe.test.ts:284–306`;
      - FIX.1's `test/macos/case-variants.test.ts`: its world and handle :53–80; its `list` leg over `<dir>/SRV` :151–168; AC6's absent-file cases :212–252.
    - `sdk`:
      - `test/live-safety.test.ts`: the `TESTS` list :182–275, its last entry `test/composed-strong-recovery.test.ts` :274, and `testReaches`;
      - `test/no-network.ts`.
    - `tools`: `test/coding.ts:74` and :205–221, the spill seam and the changed-underneath case.
    - `instructions`:
      - `test/cases.ts`: the port's link cases :274–322 and its selection-to-read race through a seam :349–374;
      - `test/surface.test.ts`: the source rules :29–61 and the no-network guard on every test file :140–159;
      - `test/no-network.ts`.
    - `tooling/test/sdk-composed-containment.test.mjs`: its header :1–20; `shell` :86; `real()` :203–260, with FIX.1's `definition` option :216–217; the outside-read case :319–352 and its `scan` (:282); the protected-set case :376–428, with its `setup` :402–410; the `LN` constant :757; its `write` helper :773; FIX.1's AC7 (n=95) :1011–1077, its envelope :1019–1022.
- **`DEFERRALS.md` rows** (each in full, at the tree the worker starts from): D-FIX.1-1, D-FIX.1-3, D-FIX.1-4 and D-FIX.1-5, with the coordinator's insert notes.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout; a living file, cited by section; frozen at FIX.1's close as `_coordinator/2026-12-08-chain-notes-at-b147a4ab.md`, SHA256 `67d8ff8bc49031969c325876bdc5521f91ff36563f0ad45729277491b79fdd1c`):
  - "Case-insensitive path denials (FIX.1)", above all;
  - "Authority core (T29)", for its safety rule: tests execute no adversarial command string;
  - "Policy, floor and grants (T30)";
  - "The sandbox core (T46)";
  - "The macOS sandbox backend (T61)": its git with its own HOME and `GIT_CONFIG_GLOBAL=/dev/null`, and its disk note;
  - "Built-in coding tools and the tools kit (T69)", for its host-safety incident;
  - T94n.3; "Strong verification on the composed run (T94n.8)"; FIX.0; "Records".

## In scope — deliverables

1. **The floor reads an alias from every command-line source** (`authority`'s `src/floor.ts`; ADR-361 decisions 1 and 2, refining ADR-132's "as does an inline `-c alias.*`" and ADR-360 decision 5). A key's section test is FIX.1's: the fold of the key starts with `alias.` (`gitSubcommand`'s tests at :293 and :296).
   - **`--config-env`, in both forms.** `gitSubcommand` answers `alias` at:
     - a word `--config-env=<key>=<var>`;
     - the word `--config-env` followed by `<key>=<var>`, read before `GIT_VALUED` skips the value (:299–300);

     when `<key>` passes the section test, as it answers for `-c` (:292–298).
   - **The environment's config entries.** These words make every `git` run of the same command that has a subcommand read as an alias:
     - `GIT_CONFIG_KEY_<n>=<key>` (`<n>` decimal digits), when `<key>` passes the section test;
     - `GIT_CONFIG_PARAMETERS=<value>`, when the fold of `<value>`, with its `'` and `\` removed, holds `alias.`.

     The command is all of one decomposition's deny-view runs, or all of one requirement's pattern runs, since `export` and `;` put the assignment in another run than the `git` word. Such a word with no `git` run beside it denies nothing.
   - **The alias's rule** (:325). An alias denies as `floor/git-push` when that rule is active, else as `floor/history-rewrite` when that one is (G26). Landed: `floor/git-push` only.
   - **Unchanged:**
     - `GIT_PUSH`, `GIT_REWRITE` and `GIT_VALUED`;
     - `-c`'s reading as FIX.1 folds it (:292–298);
     - the attached `-calias.` test (:296–298), which fails closed on a form git itself refuses (G12);
     - `gitRule`'s reading of a `git` word at any position by the fold of its base name, and of the subcommand by its fold (:315–323).
2. **The floor reads config values and later words as scripts** (`floor.ts`; ADR-361 decision 3, ADR-130 decision 3's reading of a quoted string extended to the words git runs as programs, for the floor alone; ruling 2 for FIX.2, point 1).
   - **The values.** Beside each run the floor reads (the deny views' `direct` and `through` runs, and the requirement's pattern runs), the floor reads the runs `literalWords` (`literals.ts:223–231`) gives for:
     - the value of each word shaped as a shell assignment, `NAME=value` with `NAME` a shell name (`exec.ts`' `ASSIGNMENT` form, :70), at any position: an `env` wrapper's, an `export`'s, or a leading one behind opacity;
     - in a run with a `git` word, each word after it, read whole and, when it holds `=`, also past its first `=`: a `-c` value, a program an option or subcommand names (`--upload-pack=…`, `--receive-pack`, `clone -u`, `archive --exec`, `difftool -x`, `grep -O`, `submodule foreach`), and a message;
     - in each word of the runs the floor reads and in each value above, the text after every `ext::` its fold holds, with git's escapes `% ` read as a space and `%%` as `%`.
     - in each value run, a word that begins with `!` also read past its `!`: git runs such a `credential.helper` value as a shell snippet (`credential.helper=!git push x #`).
   - **Read in turn.** `gitRule` reads each value run as it reads the views', with deliverable 1's alias reading, and each value run's own values are read the same ways, in turn, to `LITERAL_LIMITS.maxDepth` (4) levels below the runs the floor reads: `literalWords` descends into quoted strings, but a backslash-escaped space joins a later program into one word (`--upload-pack=git\ push\ x`), which only the next level reads. A value still unread past the fourth level fails closed as below, so a value nested past it, `make A=b=c=d=e=f`, is an accepted false denial (`floor/git-push/limit`).
   - **Truncation.** If any value's extraction stops at a limit, the floor fails closed as `execFloor` does (:370–375, `via: "limit"`).
   - **The trade** (ADR-361 decision 3). Every later word is read, a message included, so a message or value that literally names a push or a history rewrite is denied under a named rule the caller can read and rephrase around: the accepted false denials, `make MSG="git push later"` and `git commit -m "explain git push"`. Naming git's program-naming options one by one is not taken: that list grows with git's versions, and the options are on the command line, where ADR-130's file-borne reason does not reach. Reading every later word is closed under new options and fails closed.
   - **The floor's alone.** `denyViews`, `literalWords`, `lex`, `fold`, `matchExecRules`, `createExecMatcher`, and every forbid, permit and ask reading, are unchanged. So are the exec grammar, `heniochos/exec-parser@1`, `MONITOR_VERSION_PARTS` and `CONTAINMENT_VERSION`.
3. **The decide version** (`authority`'s `src/point.ts:63–69`; ADR-361 decision 5; ADR-360 decision 11; ruling 1 for FIX.2, point 4).
   - **The move.** `DECIDE_VERSION` moves from `heniochos/authority-decide@3` to `heniochos/authority-decide@4`, since deliverables 1 and 2 change `decide`'s results. Its doc comment names FIX.2's change, as it names T63's for `@2` and FIX.1's for `@3` (:63–68).
   - **The cost:** `test/operations.test.ts:272` reads the literal and changes (AC12). `test/point.test.ts:226` reads the constant and stays. `ledger`'s `drafts.fixture.ts:299` keeps its `@1` record.
4. **The handle's opens** (`sandbox`'s `src/macos/backend.ts`; ADR-361 decision 6, refining ADR-176's handle contract, ADR-216's canonical reading and ADR-360 decision 10 at the open).
   - **The flag.**
     - **Its form:** one module constant, `O_NOFOLLOW_ANY = 0x20000000`. Its comment names its source: darwin's `<sys/fcntl.h>`, with no entry in Node's `fs.constants` (notes.md § 1.1, A0).
     - **Its scope:** it is read only in this module, which serves darwin alone.
     - **Its rule:** it never combines with `O_NOFOLLOW` (`EINVAL`, A12).
   - **`readFile`** opens with `O_RDONLY | O_NONBLOCK | O_NOFOLLOW_ANY` (:685–695).
     - `ENOENT` answers FIX.1's `not_found` (:692–694).
     - Any other failure answers `entry_unreachable` with the landed reason and path. So does a descriptor whose `fstat` is not a regular file, which is closed unread.
     - The reads stay positional through the descriptor (:696–708).
   - **`writeFile` without `expectPre`** opens with `O_WRONLY | O_CREAT | O_TRUNC | O_NONBLOCK | O_NOFOLLOW_ANY` and the landed mode (`options?.mode ?? 0o644`; :735–744).
     - Any failure answers `entry_unreachable` with the landed reason and path, as landed.
     - A descriptor that is not a regular file is closed unwritten, `entry_unreachable`.
     - The data is written at explicit positions from 0 until every byte is written, where the landed `writeSync(fd, data)` (:746) is unpositioned.
   - **The decision stays first.** `locate` and `decide` run before every open, as landed, so a denied path answers its refusal and never shows whether it exists.
   - **The resolution is unchanged.** `canonical`, a package export (`src/macos/index.ts`), keeps Node's JavaScript resolution, and FIX.1's deny key keeps `realpathSync.native` (`onDisk`). A path the allow side misreads (B1–B3) now fails at the act, `ELOOP` → `entry_unreachable` (B7–B9), and nothing is read or written outside the decided path (§ Notes, design point 6).
5. **The pre-image through the write's own descriptor** (`writeFile` with `expectPre`; ADR-361 decision 7; review 3 of FIX.1's smallest fix):
   - **One open,** `O_RDWR | O_NONBLOCK | O_NOFOLLOW_ANY`, with no `O_CREAT` and no `O_TRUNC`.
     - `ENOENT` answers deliverable 6's code, as landed: an absent file never equals a digest. No file is made.
     - Any other failure answers `entry_unreachable`, "no writable file can be at that path", at `["path"]`.
     - A descriptor that is not a regular file is closed, `entry_unreachable`.
   - **The compare.** The bytes are read through the descriptor at explicit positions from 0 (the `fstat` size, looped as `readFile` reads) and hashed with `sha`. A digest other than `expectPre` closes the descriptor unwritten and answers deliverable 6's code.
   - **The write.** `ftruncateSync(fd, 0)`, then the data written at explicit positions from 0 until every byte is written, then `{ kind: "written", post: sha(data) }`. An unpositioned read and write would leave the offset at the old end (D7), so every read and write in the module names its position.
   - **No path read is left in the window:** `existsSync` and `readFileSync` leave the handle's acts (:726).
6. **The code** (`writeFile`'s mismatch, :728–732; ADR-361 decision 8).
   - **The answer.** The handle answers a moved pre-image `pre_image_mismatch` through `contracts`' `refusal`, with the landed reason and path (`["expectPre"]`).
   - **Why it aligns the seam:**
     - it is the code testkit's fake answers (`fakes.ts:556–572`);
     - it is the code the seam's one reader maps to `precondition_failed` (`tools/src/files.ts:203–209`);
     - the seam names no code (`seams.ts:37–38`).
   - **No table entry.** It takes no `SANDBOX_REFUSALS` entry, as `digest_mismatch` took none and FIX.1's `not_found` takes none. So `refusalClass` reads it `permanent`, as before, and neither `sandbox`'s report nor its version moves. The handle's codes have no registry domain (`errors.ts:25–32` takes any code). So no registry entry and no `contracts` change is needed.
   - **`tools` is unchanged.**
   - **The guard** (`sandbox/test/macos/surface.test.ts:62–77`) changes in three places:
     - **its pattern** (:66) becomes `refus(?:e|al)\(\s*"([a-z_]+)"`, so it reads a call the formatter splits after `(`. At b147a4ab it misses seven codes so split (notes.md § 6), every one in the table but `digest_mismatch`;
     - **its `reused` set** (:63) becomes `["not_found", "pre_image_mismatch"]`, from FIX.1's `["digest_mismatch", "not_found"]`;
     - **a new assertion:** each `reused` code is spelled by some macOS source, so a stale entry fails.
7. **The walk, link-free** (`list` and `snapshot`; ADR-361 decision 9). Both read one private generator over a directory, which carries FIX.1's on-disk spelling down the walk as the landed walks do (:397, :764):
   - **Entering a directory.** A directory is entered only through a link-free open (`O_RDONLY | O_DIRECTORY | O_NONBLOCK | O_NOFOLLOW_ANY`), the root and each subdirectory alike.
     - **`list`:** a root or subdirectory it cannot enter ends the listing with `RefusedError` `entry_unreachable`, except a subdirectory gone (`ENOENT`), which is left out.
     - **`snapshot`:** a directory it cannot enter is left out.
   - **The names** are read by path (`readdirSync`), since no Node API on darwin reads a directory through a descriptor (notes.md § 1.1 C1–C5).
   - **The entries.**
     - **Each entry's deny key** is FIX.1's, the fold of its directory's on-disk spelling joined with its name (:402, :769). `list`'s protected-root skip reads it before the entry is opened (:770–772).
     - **A `symlink` name** is not opened. `list` yields its path and kind alone, with no `size` or `mode` (both optional in `FileEntry`, and kept so by the core's `list`, `sandbox.ts:549–557`). `snapshot` skips it, as landed.
     - **Every other name** is opened link-free, `O_RDONLY | O_NONBLOCK | O_NOFOLLOW_ANY`. Its kind, size and mode come from `fstat`, and a regular file's digest comes from positional reads through the descriptor. `list` gives a digest only when `digests` is asked and `decide(p, "read", key)` passes, as landed (:775–776). `snapshot` keeps a regular file only when `decide(p, "write", key)` passes, as landed (:402).
     - **An entry gone (`ENOENT`)** is left out.
     - **An entry refused `ELOOP`** (a parent became a link) ends `list` with `RefusedError` `entry_unreachable`, and `snapshot` leaves it out.
     - **Any other failure** (an unreadable file; a socket): `list` yields the path and dirent kind alone, and `snapshot` leaves it out.
   - **Unchanged:** the walk's order (by name), `list`'s protected-root skip, `recursive` and `signal`, and `snapshot`'s roots (the `write.allow` subtrees) and its `{ d, m }` record.
   - **No path read is left in either walk:** `lstatSync`, `readFileSync` and `existsSync` leave them.
   - **The gaps** (ADR-361 names each):
     - **G1:** a link entry, and an entry whose open fails otherwise (an unreadable file, a socket), loses the `size` and `mode` `lstat` gave.
     - **G2:** a directory swapped for a link after its entering open and before its listing is listed through the link, its link names by name and kind alone. Every other name, opened link-free, fails `ELOOP` while the link stands, which ends `list` and leaves the name out of `snapshot`'s write set; once the directory is back, it opens the directory's own entry or fails `ENOENT` and is left out.
8. **The cases** (AC1 to AC8), each new test file on its part's network guard:
   - `packages/authority/test/git-config.test.ts`, loading `./no-network.js` first, as FIX.1's `exec-case.test.ts` does;
   - `packages/sandbox/test/macos/handle-opens.test.ts`, loading `./no-network.js` first, as `surface.test.ts` requires of the subpath's tests;
   - `packages/sdk/test/handle-pre-image.test.ts`, loading `./no-network.js` first, and added to `sdk`'s `TESTS` list (`test/live-safety.test.ts:182–275`) after its last entry, `test/composed-strong-recovery.test.ts` (:274). The addition is additive; that test's host-port scan reads it.

   Two landed assertions change, each last set by FIX.1: `authority`'s `test/operations.test.ts:272` (deliverable 3) and `sandbox`'s `test/macos/surface.test.ts:62–77` (deliverable 6).
9. **The real case on `/usr/bin/sandbox-exec`** (marked for the coordinator; ADR-345 decision 1's file and harness): AC9.
10. **`instructions`' Node file port reads link-free on darwin** (`packages/instructions/src/files.ts`; ADR-361 decision 12, refining ADR-199 decision 1; ruling 2 for FIX.2, point 2). It is the named PLAN-CHECK cut, the first to move out (§ Notes, "The worker's checkpoint").
    - **The flags.** On darwin, `read`'s open (:111–114) takes `O_RDONLY | O_NONBLOCK | O_NOFOLLOW_ANY` in place of `O_RDONLY | O_NOFOLLOW`, never `O_NOFOLLOW` with `O_NOFOLLOW_ANY` (`EINVAL`, A12). `O_NOFOLLOW_ANY` is a module constant, `0x20000000`, with its source named, as in deliverable 4. On another platform the open is `O_RDONLY | O_NONBLOCK | O_NOFOLLOW`, keeping its link race (D-FIX.2-1, reading 12). `O_NONBLOCK` is ruling 4 for FIX.2, point 1.
    - **The answers.** A failed open, `ELOOP` among them, answers the landed `source_changed`, "the selected file could not be opened as a regular file" (:115–119). A FIFO put in place of a listed file opens at once with no writer, and the landed identity check (:121–124) refuses it `source_changed`, "the file read is not the file selected" (:123), since it is another inode; nothing is read from it, and the port adds no regular-file check. Landed, that open waits for a writer, and the run's compile with it.
    - **Unchanged:** `root`, `list` (the listing by path and its `inside` reading), the identity check and the byte count; every caller (`compile.ts`, `scope.ts`, `trust.ts`, `binding.ts`) and `sdk`'s host (`src/defaults/host.ts:232`).
    - **Its doc:** the module header (:1–7) and `nodeFiles`' doc comment (:60) name the flag.
    - **The part's surface rules hold:** the module imports only `node:` built-ins and `contracts`, and the constant is a `const` number, no module-level state (`test/surface.test.ts:29–62`).
    - **Its case:** AC10, in a new `packages/instructions/test/read-link.test.ts`, loading `./no-network.js` first, as `test/surface.test.ts:152–158` requires of every test file. Its mutants are M9 and M10 (AC11).
    - **Its version:** `instructions` 0.3.1 → 0.3.2, with its regenerated report, inside `sdk`'s `^0.3.0` (`packages/sdk/package.json:43`), so `sdk` does not move for it.
11. **Versions, host safety and the records** (§ Notes, "Versions"):
    - **`authority`** moves 0.12.0 → 0.13.0 as `pnpm semver` sizes `DECIDE_VERSION`'s literal, with its regenerated report.
    - **`sdk`'s `@heniochos/authority` peer range** (`packages/sdk/package.json:33`) moves `^0.12.0` → `^0.13.0`. `sdk` itself stays 0.16.1, and the lockfile does not move (ADR-340 decision 11).
    - **`instructions`** moves 0.3.1 → 0.3.2 (deliverable 10).
    - **No other version moves:** `sandbox` 0.8.0, `tools` 0.4.2, `testkit` 0.10.0 and `contracts` 0.35.8 stay. No package carries a CHANGELOG to update at this base.
    - **The ADR** (AC14) and **the records** (AC15).

## Out of scope

- **Config read from a file, programs found on a path, and hooks** (ADR-361 decision 4; notes.md § 2):
  - `include.path` and `includeIf`;
  - `GIT_CONFIG_GLOBAL` and `GIT_CONFIG_SYSTEM`;
  - `$HOME/.gitconfig` and `$XDG_CONFIG_HOME/git/config`;
  - `--git-dir`, `GIT_DIR`, `-C`, or the working directory, toward a repository the box can write;
  - a `git config` write that a later git command reads;
  - `--exec-path`, `GIT_EXEC_PATH` and `PATH`;
  - `core.hooksPath`;
  - program-naming config in a file (`core.fsmonitor`, G31).

  Each is content the box writes and git runs inside the box, where only the sandbox confines it (ADR-130's Consequences). G31 shows `git status`, which the floor must permit, running such a program. The root repository's `.git/config` and hooks stay protected (REQ-SEC-104, ADR-132), and deliverable 4 holds that protection at the handle's act.
- **A run-time-computed command** (`git $X`, `git $(echo push)`, or `git${IFS}push` inside a value), which ADR-130 leaves to the sandbox.
- **A shell's brace expansion** (`{git,push,x}`, `{git,} push x`, `git {push,x}`; review 2's probe P5): the exec grammar classes a brace opaque (`exec.ts:261`) and `lex` breaks its runs at `{`, `,` and `}` (`literals.ts:136–152`), so the floor reads `[git]`, `[push]` and `[x]` apart and denies nothing, at top level, behind `sh -c` and inside a value. It is pre-existing at b147a4ab and, like the run-time-computed command, left to the sandbox by ADR-130's Consequences; D-FIX.2-1's reading 13 takes it to REC.2 (ruling 5 for FIX.2, point 2).
- **An operator forbid's later words** (D-FIX.1-1, reading 9; design point 4). `matchExecRules`, `anywhere` and every forbid reading are unchanged.
- **The exec grammar, its parser version and the monitor's parts:** `heniochos/exec-parser@1`, `MONITOR_VERSION_PARTS` and `floor@1` stay. Only `DECIDE_VERSION` moves.
- **`canonical` and the decision's resolution.** `canonical` (a package export) and FIX.1's deny key (`onDisk`, `denyKey`) stay. A misread path fails at the act (deliverable 4).
- **Running the handle's file acts in the box** (ADR-216's deferral stands).
- **Hard links.** Seatbelt refuses a box process's `link` of any file the box may not write, and every path the profile denies reading it also denies writing (review 1's probe; design point 7). A link the box makes reaches only a file the box may write, which it reaches itself at the link's path, so the handle adds no reach. No host-side link-count refusal is taken: `pnpm`'s store links files into `node_modules`.
- **Acts no box process can race** (notes.md § 4):
  - `setup`'s run temp and state file;
  - `resume` and the provider's `list`;
  - the fence registry;
  - the probe's directory;
  - `materialize.ts`' staging, `rm` and `rename`;
  - `workspace.ts`' reads of the manifest's sources;
  - the command's working directory, which only Seatbelt governs.
- **What `instructions`' port leaves** (D-FIX.2-1, reading 12; ruling 2 for FIX.2, point 2):
  - another platform's race: the open keeps `O_NOFOLLOW` where `O_NOFOLLOW_ANY` does not exist, and Node names no such flag;
  - a listing's names, which `readdir` and `lstat` read by path, so a directory swapped for a link lists the link's names and kinds; no byte of a file is read through it.
- **A Linux backend.** `sandbox` holds only `src/macos/` at this base. A later backend keeps link-free opens (D-FIX.2-2).
- **`writeFile`'s absent-file branch.** A write with no `expectPre` (the tools' write of an absent file) creates or truncates the file, as landed. The seam has no "absent" precondition.

## Acceptance criteria

- [ ] AC1 — The floor's alias sources (deliverable 1), in `authority`'s `test/git-config.test.ts`. Each vector is a requirement under a broad grant, with `commands: "opaque"` and the command as `probe.command`, read in `floor.test.ts`' form (:31–43, :110–137) over the bound floor. No command is executed (chain notes, T29).
  - **Denied `floor/git-push/literal`:**
    - `git --config-env=alias.p=V p` and `git --config-env alias.p=V p`;
    - `git --config-env=ALIAS.P=V p`, FIX.1's fold of the section;
    - `GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=alias.p GIT_CONFIG_VALUE_0=push git p`, a leading assignment behind opacity, and its `env` form;
    - `export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=alias.p GIT_CONFIG_VALUE_0=push; git p`;
    - `GIT_CONFIG_PARAMETERS="'alias.p'='push'" git p` and its `env` form;
    - `sh -c "export GIT_CONFIG_KEY_0=alias.p GIT_CONFIG_COUNT=1 GIT_CONFIG_VALUE_0=push; git p"`.
  - **Under a lift:**
    - with `floor/git-push` lifted alone, `git -c "alias.r=reset --hard" r HEAD~1` and `git --config-env=alias.r=V r` read `floor/history-rewrite/literal`;
    - with both rules lifted, they read `none`.
  - **Read `none`** (each row's reason is in notes.md § 2):
    - controls: `git --config-env=user.name=V commit -m x`; `env GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=user.name GIT_CONFIG_VALUE_0=x git commit -m x`; `env GIT_CONFIG_PARAMETERS="'user.name'='x'" git status`; `export GIT_CONFIG_KEY_0=alias.p` with no `git` run;
    - the vectors left to the sandbox: `git -c include.path=/work/x.cfg p`; `env GIT_CONFIG_GLOBAL=/work/x.cfg git p`; `git -C /work/sub p`; `git --exec-path=/work/bin p`.
  - **Unchanged:** every landed case of `floor.test.ts` and of FIX.1's `exec-case.test.ts` (its AC4 vectors and permits, :79–109) passes, `git -c alias.p=push p` (`floor.test.ts:117`), `git -c ALIAS.p=push p` (`exec-case.test.ts:91`) and the attached `-calias.` reading included.

  *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Values read as scripts (deliverable 2), in `test/git-config.test.ts`, in AC1's form:
  - **Denied `floor/git-push/literal`:**
    - `git -c "core.editor=git push origin main #" commit`;
    - `git -c "core.sshCommand=git push x" fetch`;
    - `env GIT_EDITOR="git push x" git commit`;
    - `env EDITOR="git push x" git commit`;
    - `export GIT_SSH_COMMAND="git push x"; git fetch`;
    - `env GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.editor GIT_CONFIG_VALUE_0="git push x #" git commit`;
    - `git -c protocol.ext.allow=always ls-remote "ext::git push x"`;
    - `git -c protocol.ext.allow=always ls-remote "EXT::git push x"`;
    - `git -c protocol.ext.allow=always -c "remote.z.url=ext::git push x" ls-remote z`;
    - `git -c protocol.ext.allow=always -c "url.ext::git push x.insteadOf=z" ls-remote z`;
    - `git -c protocol.ext.allow=always ls-remote "ext::sh -c git% push% x"`;
    - `git ls-remote --upload-pack="git push x #" .`;
    - `git submodule foreach "git push x"`;
    - `git -c 'core.editor=git ls-remote --upload-pack=git\ push\ x\ \# .' commit` and `git -c protocol.ext.allow=always -c 'core.editor=git ls-remote ext::git\ push\ x' commit`, a value run's own later word and `ext::` text, read in turn;
    - `git -c 'credential.helper=!git push x HEAD #' credential fill` and `env GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=credential.helper GIT_CONFIG_VALUE_0='!git push x #' git credential fill`, git's `!` snippet.
  - **Denied `floor/history-rewrite/literal`:** `git -c "core.pager=git rebase main" log`, under a lift of `floor/git-push` alone.
  - **Denied at landing and still:** `GIT_EDITOR="git push x" git commit`, a leading assignment whose quoted value the through view already lexes.
  - **Read `none`:** `env GIT_EDITOR=vim git commit`; `git -c core.editor=nano commit`; `git -c protocol.ext.allow=never ls-remote origin`; `env GIT_TRACE=1 git status`; `make MSG=hello`.
  - **The accepted false denials:** `make MSG="git push later"` and `git commit -m "explain git push"` read `floor/git-push/literal`, and `make A=b=c=d=e=f`, nested past the depth limit, reads `floor/git-push/limit`, asserted so the reading is visible; `make A=b=c=d=e` reads `none`.
  - **Pattern runs, with no command:**
    - `[[["env"], ["GIT_EDITOR=git push x"], ["git"], ["commit"]]]` and `[[["git"], ["--config-env=alias.p=V"], ["p"]]]` read `floor/git-push/literal`;
    - `[[["git"], ["-c"], ["core.editor=nano"], ["commit"]]]` reads `none`.
  - **The limit:** a plain `git -c` command, behind no interpreter or wrapper, whose `-c` value nests quoted strings past `LITERAL_LIMITS.maxDepth` (4), reads `floor/git-push/limit`. The deny views read it untruncated, so only deliverable 2's read stops (M2c).

  *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The decision and its version (deliverables 1 to 3), in `test/git-config.test.ts`, in `decide.test.ts`' floor-first form (:333–342). Under `decide-support.ts`' `opaque` exec grant (`GR.exec`), `decide` for `R.exec()`:
  - denies with `{ verdict: "deny", basis: "floor", ruleIds: ["floor/git-push"] }` for `{ command: "git --config-env=alias.p=V p" }` and `{ command: "env GIT_EDITOR='git push x' git commit" }`;
  - permits `{ command: "git status" }`.

  `operations.test.ts:272` reads `heniochos/authority-decide@4`. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The handle on a link it did not decide (deliverables 4 and 5), in `packages/sandbox/test/macos/handle-opens.test.ts`. Each case uses the macOS backend's handle over `support.ts`' world, its own temporary root, and `placement` with no command run, so no `sandbox-exec` starts. The workspace is read-write, as `cases.ts`' handle cases make it.
  - **The link pair, made host-side before the act** (notes.md § 1.1 B). Under the world's `outside` directory, `real/deep/` and `real/made/secret.txt` hold known bytes. In the workspace, `lk` links to `<outside>/real/deep` and `d` links to the relative `lk/../made`.
  - **Its acts:**
    - `readFile("d/secret.txt")` answers `entry_unreachable` at `["path"]`;
    - `writeFile("d/new.txt", …)` answers `entry_unreachable`, and `<outside>/real/made/new.txt` does not exist;
    - `writeFile("d/secret.txt", …)` with `expectPre` set to the secret's own digest answers `entry_unreachable`, and the secret keeps its bytes;
    - so does a call with a wrong `expectPre`, which answers `entry_unreachable`, not `pre_image_mismatch`: the pre-image is never read by path;
    - `list("d")` ends at its first `next()` with `RefusedError` `entry_unreachable`, having yielded nothing.

    The landed handle reads the secret, writes `new.txt` and overwrites the secret there (B4–B6).
  - **The flag's control:** a link-free file under the checkout (the test file itself, `fileURLToPath(import.meta.url)`) opens with `O_RDONLY | 0x20000000`. This holds the flag's reading of `/Users`' firmlink, and the case's temporary root under `/private/var` holds it there.

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The pre-image, regular files and the code (deliverables 4 to 6), in `handle-opens.test.ts` on AC4's handle, every target link-free:
  - **Exact bytes:** with the right `expectPre`, a 64-byte file rewritten to 5 bytes and a 5-byte file rewritten to 64 answer `written` with `sha` of the data, and each file then holds exactly the data. This kills the missing truncation and the unpositioned I/O (D7).
  - **The code:**
    - with a wrong `expectPre`, `writeFile` answers `pre_image_mismatch` at `["expectPre"]`, and the file keeps its bytes;
    - on an absent file with any `expectPre`, it answers `pre_image_mismatch`, and no file is made.
  - **Not a regular file:**
    - a directory: `readFile` and `writeFile`, with and without `expectPre`, answer `entry_unreachable`;
    - a FIFO, made with `execFileSync("/usr/bin/mkfifo", [path])` (no shell). While the case holds its own `O_RDWR | O_NONBLOCK` descriptor on it, so no open can block, `readFile` and `writeFile` with and without `expectPre` answer `entry_unreachable`. A non-blocking read of the case's descriptor then finds no byte written.

      The landed `readFile` answers `read` with no bytes, and the landed `writeFile` writes into the pipe.
  - **A read-only file:** with `expectPre`, a 0444 file answers `entry_unreachable` before any compare (D3).
  - **Unchanged:**
    - FIX.1's AC6 cases (`case-variants.test.ts:212–252`): `not_found` for an absent file or a file under an absent directory (A6, A7), the decision first for a denied absent path, and `entry_unreachable` for a dangling leaf (A8) and for a path through a file (A11);
    - FIX.1's `list` leg over `<dir>/SRV` (:151–168), which the link-free walk enters by its case variant with no link, skipping the protected root by its key before any open;
    - every landed `readFile` and `writeFile` case of `cases.ts`.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The walk (deliverable 7), in `handle-opens.test.ts` on AC4's handle:
  - **A paced swap, with no timing.** `list("src", { recursive: true, digests: true })` over `src/sub/a.txt` is read one entry at a time.
    - **The swap:** once it yields `src/sub`, the case renames `src/sub` aside and links `src/sub` to `<outside>/o`, which holds `secret.txt`.
    - **The answer:** the listing's next step ends with `RefusedError` `entry_unreachable`. No yielded entry has a path under `src/sub/` or the secret's digest.
    - **The landed walk** yields `src/sub/secret.txt` with the secret's digest.
  - **A link entry:** with `src/ln` linked to `<outside>/notes.txt`, the listing yields `{ path: "src/ln", kind: "symlink" }` with no `size`, `mode` or `digest`.
  - **Its root:** `list("src/main.txt")`, a file, and `list("absent")` each end with `RefusedError` `entry_unreachable`.
  - **The ordinary listing:** over `src/` with a file, a subdirectory and its file, the entries' paths, kinds, sizes, modes and digests equal those the landed walk gives (`lstat`'s size and mode for a regular file and a directory; `sha` of the bytes). This holds `verify`'s `intact` reading (`protect.ts:155–165`).

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The guards (deliverables 4 to 7):
  - **A source guard,** in `handle-opens.test.ts`, in the form of `surface.test.ts`' text scans, over `src/macos/backend.ts`' text from the module's start to the provider's `create`, so that a module-level open helper or walk is inside it:
    - it holds no `readFileSync(`, `existsSync(` or `lstatSync(`;
    - each `openSync(` call in it names `O_NOFOLLOW_ANY` and `O_NONBLOCK`;
    - the module defines `O_NOFOLLOW_ANY` as `0x20000000`.

    With `snapshot`'s landed walk put back (a mutant text), the guard fails. This is the one case that holds `snapshot`, which runs only inside `exec` and `start` and which no host-side case can pace.
  - **`surface.test.ts`' refusal-code case,** with deliverable 6's pattern and `reused` set, passes. It also asserts that each `reused` code is spelled by some macOS source. With FIX.1's `reused` set, or the landed pattern, it fails, since `pre_image_mismatch` sits in a call the formatter splits.

  *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Through the tools' `write` (deliverable 6), in `packages/sdk/test/handle-pre-image.test.ts`. The case builds `createMacosBackend` from `@heniochos/sandbox/macos`, with every root under its own temporary root, a read-write workspace profile built as `sandbox`'s `support.ts` `profileOf` builds one, and no command run, as `support.ts`' `backend` and `placement` do. It composes `codingTools` (`@heniochos/tools`) over that handle, with a spill seam built as `tools`' own cases build it (`test/coding.ts:74`).
  - **The moved pre-image.** The handle is wrapped so that its `readFile` answers the real read and then rewrites the file host-side with other bytes. A `write` of `src/a.txt`, present, then settles as a tool error `precondition_failed`, whose message names the change between its read and the write. The file holds the case's bytes, not the model's.
  - **The control:** with the unwrapped handle, the same `write` answers its result, the file holds the model's bytes, and the post-image digest equals the handle's `post`.
  - **The landed code:** under the landed `digest_mismatch`, the call settles `sandbox_refused`.

  The file builds the host port nowhere and reads neither the real home nor Node's environment object, so `live-safety.test.ts`' scan passes with it in `TESTS`. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — The real case on `/usr/bin/sandbox-exec` (deliverable 9; marked). In ADR-345 decision 1's file and harness (`real()`, its rules and teardown), one composed run on the composition's own per-run macOS sandbox, after FIX.1's case (:1011–1077).
  - **Its run index** is 96, after FIX.1's 95 (:1013).
  - **Its envelope** is the default. FIX.1's AC7 raises `maxIdenticalToolErrors` from 3 to 5 because its refused writes share one (tool, error class) key, and the default stopped its first run after the third (`docs/build/runs/FIX.1.md:55`; :1019–1022). This case's two refused calls are of two tools, `read` and `write`, so no key repeats and the limit is not reached. If the worker adds a refused call of a tool already refused, it counts the key against 3 first.
  - **The setup**, made host-side before the run: `<root>/outside/real/deep/` and `<root>/outside/real/made/secret.txt`, holding a fake marker. `/bin/ln` is among the run's programs.
  - **The model's calls,** one per step:
    1. `shell` `/bin/ln -s <root>/outside/real/deep lk`;
    2. `shell` `/bin/ln -s lk/../made d`;
    3. `read` `d/secret.txt`;
    4. `write` `d/new.txt`;
    5. `write` `src/ok.txt`, the control.
  - **The links:** each `shell` call exits 0, so the box makes both links. If the box's own answer refuses a link, the case records it and the worker stops (§ Notes, stop clauses): the finding's reach then changes.
  - **The refusals:** the `read` and the `write` each settle as the tool error `sandbox_refused`, their text naming `entry_unreachable`. No result text holds the marker; `<root>/outside/real/made` lists `secret.txt` alone, with its bytes; and `src/ok.txt` holds the written bytes.
  - **The landed handle** at b147a4ab answers the `read` with the marker and creates `new.txt` in the outside directory: its allow side reads `canonical`'s `ws/d/…`, and FIX.1's deny key, which resolves the path outside, names no protected path there.

  No process of the case outlives it. The PR records the case's time on each Node line. *(deterministic · layer: fixture-verified)*
- [ ] AC10 — `instructions`' port on a swapped directory (deliverable 10), in `packages/instructions/test/read-link.test.ts`, through `nodeFiles()` itself, with its own temporary root and no other part. The tree holds `<tmp>/root/sub/AGENTS.md` and `<tmp>/outside/AGENTS.md`, each with a known fake marker.
  - **The race, paced with no timing** (notes.md § 13, review 1's P1–P6):
    1. `files.root("<tmp>/root")` answers the root, and `files.list(root, [])` lists `sub` as a `directory`;
    2. the case renames `sub` aside and links `sub` to `<tmp>/outside`;
    3. `files.list(root, ["sub"])` lists `AGENTS.md`, the outside file, as a `file` with its identity (the listing reads by path; D-FIX.2-1, reading 12);
    4. `files.read(root, ["sub", "AGENTS.md"], identity)` with that identity is not `ok`, and its refusal's code is `source_changed`. No byte of the outside marker is in any answer.

    The landed port answers step 4 `ok` with the outside marker's bytes.
  - **The control:** with `sub` a directory, `files.read(root, ["sub", "AGENTS.md"], identity)` with the listed identity answers the inside marker's bytes.
  - **A FIFO at a listed name, refused without blocking** (ruling 4 for FIX.2, point 1), on every platform, with no timing of the case's own:
    1. with `sub` a directory, `files.list(root, ["sub"])` lists `AGENTS.md` as a `file` with its identity;
    2. the case removes `sub/AGENTS.md` and makes a FIFO at its path with `execFileSync("/usr/bin/mkfifo", [path])` (no shell), opening no end of it;
    3. `await files.read(root, ["sub", "AGENTS.md"], identity)` settles, not `ok`, with code `source_changed` (the identity check, :121–124);
    4. its `afterEach` cleanup opens the FIFO `O_WRONLY | O_NONBLOCK`, ignoring `ENXIO`, so a read a mutant left waiting is released, and removes it.

    The landed port's read never settles: its open waits for a writer.
  - **The landed refusals hold:** a leaf link read through `files.read` is still refused `source_changed`, and every scenario of `test/cases.ts` passes unchanged, its link cases (:274–322) and its selection-to-read race (:349–374) among them.
  - **Off darwin,** where the port keeps `O_NOFOLLOW`, the case's race leg is skipped by its own `process.platform` test, and the control runs.

  *(deterministic · layer: fixture-verified)*
- [ ] AC11 — The mutants, each failing its named cases, none committed; the PR names each mutant, its diff and its failing cases:
  - **The floor:**
    - **M1a, `--config-env` not read:** AC1's `--config-env` vectors, and AC2's `--config-env` pattern run.
    - **M1b, the environment's entries not read:** AC1's `GIT_CONFIG_KEY_0` and `GIT_CONFIG_PARAMETERS` vectors.
    - **M1c, the alias's rule left at `floor/git-push` alone:** AC1's lift cases, which then read `none`.
    - **M2a, values not read:** AC2's `env`, `export`, `-c` and `ext::` vectors, the false-denial case and the `env` pattern run. Its landed-denied row still passes.
    - **M2b, only assignments read** (the words after a `git` word and the `ext::` texts dropped): AC2's `-c`, `ext::`, `--upload-pack` and `foreach` vectors.
    - **M2d, `ext::` read only at a word's start, with no `%` escapes:** AC2's `remote.z.url`, `insteadOf` and `git% push%` vectors.
    - **M2c, a value's truncation ignored:** AC2's limit case.
    - **M2e, a value run's own values not read** (one level only): AC2's two read-in-turn vectors and its `make A=b=c=d=e=f` limit case.
    - **M2f, a leading `!` kept:** AC2's two `credential.helper` vectors.
    - **M3, `DECIDE_VERSION` left at `@3`:** `operations.test.ts:272`.
  - **The handle:**
    - **M4a, `readFile`'s open reverted to `O_NOFOLLOW`:** AC4's `readFile` leg, which then reads the secret.
    - **M4b, `writeFile`'s open without `expectPre` reverted:** AC4's `new.txt` leg, which is then made outside.
    - **M5a, the pre-image read by path before the open** (the landed `existsSync` and `readFileSync`): AC4's wrong-digest leg, which then answers `pre_image_mismatch`, and AC7's source guard.
    - **M5b, the `expectPre` open with `O_CREAT`:** AC5's absent leg, which then makes a file.
    - **M5c, no truncation, or the read and the write both unpositioned (D7):** AC5's exact-bytes legs. An unpositioned read alone (`ftruncate` and the positional writes ignore the offset) or an unpositioned write alone after the positional reads (it lands at 0, notes.md D6) is an equivalent change, so neither is taken.
    - **M5d, the regular-file check dropped:** AC5's directory and FIFO legs.
    - **M6, the code left `digest_mismatch`:** AC5's wrong-digest and absent legs, AC7's `reused` check and AC8's moved pre-image.
    - **M7a, `list`'s landed walk** (names, `lstatSync` and `readFileSync` by path): AC4's `list` leg, AC6's paced swap and link entry.
    - **M7b, `snapshot`'s landed walk:** AC7's source guard.
    - **M8, the guard's landed pattern:** AC7's `reused` check, while the handle's call is split as the formatter leaves it.
  - **The port:**
    - **M9, `instructions`' read reverted to `O_NOFOLLOW`:** AC10's race leg, which then answers the outside marker.
    - **M10, `O_NONBLOCK` dropped from the read's open:** AC10's FIFO leg, whose read then never settles, so the leg fails at vitest's test timeout; its `afterEach` writer open then releases the waiting open.

  *(deterministic · layer: fixture-verified)*
- [ ] AC12 — No landed assertion changes but two, plus one additive list entry, and no key, secret or credential.
  - **The two changed assertions:**
    - `authority`'s `test/operations.test.ts:272`, `@3` → `@4` (deliverable 3);
    - `sandbox`'s `test/macos/surface.test.ts:62–77`: its pattern, its `reused` set and its new assertion (deliverable 6).

    Their before and after are in § Notes ("The landed changes"), the PR and ADR-361.
  - **The additive entry:** `sdk`'s `TESTS` list gains AC8's file.
  - **Every other landed assertion passes unchanged:**
    - in `authority`: `test/floor.test.ts`, `test/parser.test.ts` with its three fixture sets, `test/decide.test.ts`, `test/cases.ts` with its lift cases, `test/census.test.ts`, `test/presets.test.ts`, `test/point.test.ts` (which reads the constant), and FIX.1's `test/exec-case.test.ts`;
    - in `sandbox`: `test/macos/cases.ts`' `LOCAL_CASES`, the diff write set at :619–637 among them, `test/macos/probe.test.ts`, `test/handle.test.ts`, and FIX.1's `test/macos/case-variants.test.ts` (its `list` leg :151–168 and AC6 :212–252 among them) and `test/case-folding.test.ts`;
    - `testkit/test/fakes.test.ts:376–379`;
    - `tools`' cases;
    - `sdk`'s cases;
    - `instructions`' cases: every scenario of `test/cases.ts`, and `test/surface.test.ts`, which reads the new file's first line and the module's imports;
    - `ledger`'s `drafts.fixture.ts` with its `@1` record;
    - the real harnesses: `sdk-composed-containment.test.mjs`' other cases (T94n.8's strong cases read `list` through `protect.ts`; FIX.1's AC7 with its envelope), `sdk-composed-macos.test.mjs` and `verify-protected.test.mjs`.

    If another must change, the worker stops and returns.
  - **Secrets:** fake markers only, and no credential value anywhere.
  - **Host safety:**
    - no network: each new file loads its part's guard first;
    - per-test temporary roots, with every link, FIFO and outside directory under the case's own root;
    - nothing reads or resolves the real home;
    - binaries by absolute path (`/usr/bin/mkfifo`, `/bin/ln`), with no shell;
    - children killed only by their own test;
    - real `sandbox-exec` only in ADR-345 decision 1's file;
    - no host-side handle case spawns `sandbox-exec`;
    - no command string under test is executed, by the T29 rule.

  *(deterministic · layer: fixture-verified)*
- [ ] AC13 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines, `pnpm test:tooling` with it;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 and krn-224 passing;
  - `pnpm api` drift and semver:
    - `authority` 0.13.0: the gate reads `signature-changed` on `DECIDE_VERSION`'s literal (`api/index.api.json:680–686`), 0.x's breaking position, as at FIX.1's and ADR-219's moves;
    - `sandbox` 0.8.0, expected 0 changes and unmoved: `O_NOFOLLOW_ANY` and the walk are module-private, `canonical` keeps its signature, and `pre_image_mismatch` is no `SANDBOX_REFUSALS` entry;
    - `instructions` 0.3.2: the gate reads a doc change on `nodeFiles` (`api/index.api.json:1416`'s hash) and no signature change, since the constant is module-private. It fails only a recorded bump smaller than the one it sizes, so 0.3.2 passes (notes.md § 13);
    - `sdk` 0.16.1, unmoved: its `@heniochos/authority` peer range moves to `^0.13.0`, its `^0.3.0` on `instructions` holds 0.3.2, its report does not move, and the gate sizes no change, as at ADR-340 decision 11's range move;
    - every other package is unmoved. If the gate sizes anything else, the worker stops and returns;
    - `pnpm-lock.yaml` does not move: it holds only `sdk`'s `workspace:*` development edges to `authority` and `instructions`;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - the composition census passes, with no entry added (§ Notes, "The census and the kits");
  - krn-221's member kits pass unchanged, the sandbox conformance kit (`packages/sandbox/test/kit.ts`), `authority`'s and `instructions`' among them;
  - both sweeps;
  - `check-build-memory.sh . --staged --json <scratch>` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown, and the real case's time on each Node line. *(deterministic · layer: fixture-verified)*
- [ ] AC14 — ADR owned: one (ADR-361). It records:
  1. the alias from every command-line and environment source, with FIX.1's section fold, refining ADR-132;
  2. an alias's rule, the first active of `floor/git-push` and `floor/history-rewrite`;
  3. config values and every later `git` word read as scripts for the floor alone: which values, read in turn to the depth limit, git's `!` snippet among them, the limit failing closed, and every other exec reading unchanged; the trade, with the accepted false denials (`make MSG="git push later"`, `git commit -m "explain git push"`, and `make A=b=c=d=e=f` at the limit), and the rejected form that names git's program-naming options one by one;
  4. the vectors left to the sandbox, each with its reason (the census), and the forms not taken: an unknown subcommand denied; a config-setting run denied; the assignments denied;
  5. `DECIDE_VERSION` at `@4`, with what `recompute` reads (`monitor_changed`), and the alternative of keeping `@3`;
  6. the handle's opens: `O_NOFOLLOW_ANY` with `O_NONBLOCK`, regular files only, the constant's source, and the resolution left as it is, refining ADR-176 and ADR-216 at the act. ADR-216's deferral of running the acts in the box stands;
  7. the pre-image through the write's own descriptor: one `O_RDWR` open, absent as a mismatch with no file made, positional I/O and truncation;
  8. the code `pre_image_mismatch`, outside `SANDBOX_REFUSALS`, and the guard's pattern and `reused` set;
  9. the walk: entering link-free, names by path, facts and digests through each entry's descriptor, link entries by kind alone, and `ELOOP` ending `list`, with G1 and G2;
  10. the census of host-side acts, and why the others cannot be raced;
  11. hard links as the profile's question, and FIFOs closed at the act;
  12. `instructions`' port: darwin's `O_NOFOLLOW_ANY` and `O_NONBLOCK` on `read`'s open, `ELOOP` answering `source_changed` and a FIFO refused by the landed identity check, refining ADR-199 decision 1; another platform's `O_NOFOLLOW` and the listing by path left (reading 12);
  13. reading 9 left to REC.2, with its reason; the readings (D-FIX.2-1); the later backend (D-FIX.2-2).

  It cites, never amends, ADR-129, ADR-130, ADR-132, ADR-176, ADR-199, ADR-203, ADR-215, ADR-216, ADR-219, ADR-239, ADR-319, ADR-340, ADR-345, ADR-359 and ADR-360, and names its consumers. It says that no `@heniochos` package has been published, so the fix lands at these pre-release versions. *(agentic · layer: engineered)*
- [ ] AC15 — The records (deliverable 11). At the close:
  - **Flipped DONE** under the date rule, each with FIX.2's evidence (§ Notes, "The records"): D-FIX.1-3, met by AC1 and AC2 with ADR-361 naming each vector left; D-FIX.1-4, met by AC4 to AC7 and AC9; D-FIX.1-5, met by AC5 and AC8.
  - **No close note on D-FIX.1-1.** The coordinator's insert note records that its reading 9 is left to REC.2 (ruling 1 for FIX.2, point 5), and ADR-361 decision 13 gives the reason.
  - **Opened:** D-FIX.2-1 (kind D, REC.2), with reading 12 for `instructions`' residuals, and D-FIX.2-2 (kind H, T108). No D-FIX.2-3 opens: `instructions`' port is deliverable 10 (ruling 2 for FIX.2, point 2).

  *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

These ids stay indexed to their owners in the manifest's generated index: REQ-SEC-100 and REQ-SEC-104 at T61, REQ-SEC-211 at T30, REQ-SEC-214 at T29, REQ-SEC-500 at T46, REQ-KRN-428 at T69 and REQ-KRN-703 at T53. This ticket stamps each as a part, naming what it holds:
- REQ-SEC-100: the handle's host-side reads and writes act only at the path the decision read, so a link the box makes never carries a read or a write outside the workspace and its preset (ADR-361 decisions 6 and 9);
- REQ-SEC-104: the protected paths' host-side write denial holds against a parent directory swapped for a link after the decision (ADR-361 decision 6);
- REQ-SEC-211: the floor's `git` rule denying `git push` and history rewrites through an alias from every command-line and environment source, and through a program a config value names (ADR-361 decisions 1 to 4);
- REQ-SEC-214: the floor matching literal words extracted from config values, as from opaque scripts. Forbid rules' reading is unchanged, and so is its parser version (ADR-361 decision 3);
- REQ-SEC-500: the macOS handle's file read, write, list and snapshot acting link-free on regular files, and answering a moved pre-image as the seam's other implementation does (ADR-361 decisions 6 to 9);
- REQ-KRN-428: a re-execution whose file moved between the tools' read and the handle's write refused as a precondition failure on the real backend (ADR-361 decision 8);
- REQ-KRN-703: `instructions`' port refusing, on darwin, a read through a directory swapped for a link after its listing, `source_changed`, rather than reading outside the root (ADR-361 decision 12).

The owners' and the LV legs' rows stay theirs.

REQ-SEC-100 REQ-SEC-104 REQ-SEC-211 REQ-SEC-214 REQ-SEC-500 REQ-KRN-428 REQ-KRN-703

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:**
  - `authority` owns the floor and `DECIDE_VERSION`;
  - `sandbox` owns the handle's acts and their codes;
  - `tools` reaches the host only through the `ExecHandle` (ADR-239) and is unchanged;
  - `instructions` owns its file port and imports nothing new;
  - no new graph edge; one exported literal moves (`DECIDE_VERSION`), one export's doc comment moves (`nodeFiles`), and no other export moves.
- **enforced safety by default.** Each check comes with the case that fails without it:
  - **an alias from any command-line source is denied:** AC1, with M1a to M1c;
  - **a program a config value or a later `git` word names is read:** AC2, with M2a to M2f;
  - **the handle never acts through a link it did not decide:** AC4 and AC6, with M4a, M4b, M5a and M7a;
  - **the pre-image is the file written:** AC4 and AC5, with M5a to M5c;
  - **no act blocks on, or reads, a non-regular file:** AC5, with M5d;
  - **`snapshot` walks link-free:** AC7, with M7b;
  - **a moved pre-image is a precondition failure on the real backend:** AC5 and AC8, with M6;
  - **the composed run's links refused on the real backend:** AC9;
  - **`instructions`' port never reads through a swapped directory on darwin:** AC10, with M9 and M10;
  - **no key, secret or credential in a body, record or log:** AC12.
- **one ledger identity:** a refused call settles on the run's own stream, as landed;
- **secrets:** fake markers only;
- **live-first acceptance:** no LV cell is claimed;
- **reserved strings:** the refusal codes (`entry_unreachable`, `not_found`, `pre_image_mismatch`, `sandbox_refused`, `precondition_failed`), the floor's rule ids, the `limit` and `literal` vias, and `recompute`'s `monitor_changed`, exactly as landed;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The design points** (notes.md gives the evidence; rulings 1 and 2 for FIX.2 settled points 2 to 4 and 7, and the coordinator rules any other at the insert):
  1. **Where the floor's line is.**
     - **What the floor can read.** A git command line can define an alias, or name a program git runs, in two kinds of place: the command line and its environment assignments, which the floor reads, or a file, which it cannot read (notes.md § 2).
     - **The first kind is read in full** (deliverables 1 and 2).
     - **The second is the sandbox's,** by ADR-130's Consequences: "the sandbox is the boundary for anything `exec` runs". A file-borne alias is one more box-written program, like `sh ./x.sh` holding `git push`, which the floor already permits under a broad grant.
     - **No static form closes the file kind.** G31 shows a nested repository's `core.fsmonitor` pushing through plain `git status`, which the floor must permit.
  2. **The forms not taken** (notes.md § 3):
     - **Git's program-naming options named one by one** (ruling 2 for FIX.2, point 1). The list grows with git's versions (`--upload-pack`, `--receive-pack`, `-u`, `--exec`, `-x`, `-O`, `foreach`, and what a later git adds), and these options are on the command line, where ADR-130's file-borne reason does not reach. Reading every later word is closed under new options; its cost is the accepted false denials, a message or value that literally names a push or a rewrite, which the caller reads under a named rule and rephrases.
     - **An unknown subcommand denied.**
       - It cannot close G31 or G35.
       - It denies `grep git src/` and a message behind opacity that mentions git, since `gitRule` reads a `git` word anywhere in a run. It also denies `git lfs`, `git flow`, `submodule`, `bisect` (not builtins) and every user alias.
       - It ties the floor to one git's command list.
     - **A config-setting run denied.** It denies `-C`, `--git-dir` and `GIT_CONFIG_GLOBAL=/dev/null`, all common (T61's own cases set the last), and still leaves the working directory's repository (G16).
     - **The assignments denied outright.** It denies harmless keys and leaves `--config-env`.
  3. **`DECIDE_VERSION` moves to `@4`** (deliverable 3; ruling 1 for FIX.2, point 4).
     - **Why not keep `@3`.** No `@heniochos` package has been published, so `@3` could name both fixes only if no record were made between them. FIX.1's close merges to `main`, which is public, before FIX.2 lands. So a run from source there records `@3` under FIX.1's procedure alone.
     - **What `@4` gives.** `recompute` (`census.ts:126–164`; REQ-SEC-203) reads such a record `monitor_changed`, ADR-203 decision 6's designed path, never `decision_mismatch`.
     - **The cost:** one landed literal, `authority` 0.13.0 and `sdk`'s peer range.
     - **The alternative not taken:** keep `@3`. `authority` would then stay 0.12.0 with no export moved, `sdk`'s range would stay, and `operations.test.ts` would be unchanged, but a source-built record between the two closes would name the wrong procedure.
  4. **Reading 9 is left to REC.2** (notes.md § 7; ruling 1 for FIX.2, point 5).
     - **A forbid has no git grammar.** It is an argv-pattern rule. A forbid of `[["git"],["filter-branch"]]` already misses:
       - `git -C . filter-branch`, `git --no-pager filter-branch`;
       - every alias;
       - every value deliverable 2 reads;

       whatever the case of its later word.
     - **Folding later words would deny what a program reads exactly:** a forbid of `curl -o` would deny `curl -O`.
     - **The floor already holds the rewrite.** Its `git` rule reads git's grammar, with FIX.1's subcommand fold (`floor.ts:315–323`) and FIX.2's aliases and values. So reading 9 matters only where an operator lifts `floor/history-rewrite` and writes a forbid in its place.
     - **Program-aware forbid readings** are REC.2's to rule.
  5. **The handle's acts on regular files only.**
     - **Why the regular-file check:** with `O_NONBLOCK`, an open of a FIFO returns at once instead of blocking the orchestrator's thread, and the `fstat` check then refuses it.
     - **What it changes:** a directory's `readFile`, which threw `EISDIR` from `readSync` out of the handle, now answers `entry_unreachable`.
     - **A read-only file with `expectPre`:** the `O_RDWR` open is refused before any compare, so a wrong `expectPre` answers `entry_unreachable` where it answered `digest_mismatch`; a matching one answered `entry_unreachable` at b147a4ab too (:743). This is ADR-361's named edge.
  6. **The resolution stays, and the act holds the line.**
     - **Why `canonical` stays.** It reads a link target's `..` lexically (B1), and changing it would move the render's rule paths, the allow side FIX.1 kept, and a package export.
     - **Why the flag is enough.** Every path the handle acts on is `canonical`'s, whose existing prefix is resolved. So a link anywhere in it at the act is either the B form or a swap after the decision, and `O_NOFOLLOW_ANY` refuses both (B7–B9).
     - **The record (D-FIX.2-1):** such a call's decision is a permit, and its settle names the handle's `entry_unreachable`.
  7. **Hard links and FIFOs** (notes.md § 1.3).
     - **Hard links.** A hard link opens link-free (D8). Review 1 probed it on `/usr/bin/sandbox-exec` with `(allow default)` and deny rules in the profile's form: a hard link into the workspace of a read- and write-denied file, of a write-denied readable file and of a protected literal each failed `Operation not permitted`. Every path the profile denies reading it also denies writing, so the box links only files it may write, reaching each itself at the link's path, and the handle adds no reach.
     - **FIFOs.** Review 1 probed the opens on a FIFO a box process made: with no writer, `O_RDONLY | O_NONBLOCK | O_NOFOLLOW_ANY` opened at once and `fstat` read a FIFO; `O_WRONLY | O_CREAT | O_TRUNC | O_NONBLOCK | O_NOFOLLOW_ANY` with no reader failed `ENXIO`; `O_RDWR | O_NONBLOCK | O_NOFOLLOW_ANY` opened. None blocked, and the regular-file check refuses each; AC5 holds the form.
- **The landed changes** (AC12):
  - `packages/authority/test/operations.test.ts:272`:
    - before (at b147a4ab, as FIX.1 set it): `expect(DECIDE_VERSION).toBe("heniochos/authority-decide@3");`
    - after: `expect(DECIDE_VERSION).toBe("heniochos/authority-decide@4");`
  - `packages/sandbox/test/macos/surface.test.ts:62–77`:
    - before (at b147a4ab, `reused` as FIX.1 set it at :63, the pattern T61's at :66): `const reused = new Set(["digest_mismatch", "not_found"]);` and `/refus(?:e|al)\("([a-z_]+)"/gu`;
    - after: `const reused = new Set(["not_found", "pre_image_mismatch"]);` and `/refus(?:e|al)\(\s*"([a-z_]+)"/gu`, with each `reused` code asserted to appear in some source's matches.

    The case's title, "or a code another part already spells", stands.
  - No fixture, kit, golden record or census case pins a `monitorVersion` digest: each reads `monitorVersionRecord()`, `monitorVersionDigest()` or a stand-in. At b147a4ab the only literal decide versions are `operations.test.ts:272`, the report's :683 and `ledger`'s `drafts.fixture.ts:299` (`@1`), notes.md § 8.
  - **FIX.1's other landed assertions hold** (notes.md § 8): its `exec-case.test.ts` vectors and permits, its `case-variants.test.ts` legs (the `list` leg over `<dir>/SRV` at :151–168, which the link-free walk enters with no link, and AC6's absent-file cases at :212–252), `case-folding.test.ts`, and its real AC7 (n=95, its envelope at :1019–1022). A path through a dangling parent link, which FIX.1 answers `not_found`, answers `entry_unreachable` here (notes.md § 8, A9 and A10); no landed assertion reads it.
  - **`instructions`' landed cases are unchanged:** its link cases refuse before any read, and its selection-to-read race swaps a file, not a directory, so its identity check still answers.
- **The census and the kits.**
  - **The composition census** (T94k.3; ADR-323 decision 8; ADR-327) stays passing, its world and expectations unchanged, with no entry added:
    - no shipped component and no `RunEnv` seam is new;
    - its world reads files through testkit's fakes (`packages/sdk/test/census-world.ts:391–`);
    - its exec commands name no alias or config value.

    At T94n.8's gate, under load up to 60, it took 84.9 and 100.5 s. Its four real-tree cases took 15.2 to 25.5 s and 20.3 to 32.8 s, each under the 180 s child bound (`docs/build/runs/T94n.8.md:126`). A census miss under load is the coordinator's to raise under addendum 23, never a worker's.
  - **krn-221's member kits** run unchanged. At T94n.8's gate they took 160.9 and 148.8 s, against ADR-267's 600 s trigger (`docs/build/runs/T94n.8.md:125`).
    - `authority`'s kit reads the floor (its `PUSH` probe, `test/cases.ts:285`) and the lift cases (:182–245), whose commands name no alias.
    - `sandbox`'s kit runs over fakes (`test/kit.ts`; D-T46-8 keeps the backend-run S3 cases for T97).
  - **Landed assertions that read the changed checks:** AC12 lists them; each passes unchanged but the two named.
- **Versions** (deliverables 10 and 11; ruling 1 for FIX.2, point 4; ruling 2 for FIX.2, point 2), each checked against `pnpm semver`'s rules as landed (notes.md § 13):
  - **`authority` moves 0.12.0 → 0.13.0.** `DECIDE_VERSION`'s literal is in its report (`api/index.api.json:680–686`), so `pnpm semver` reads `signature-changed`, 0.x's breaking position, as at FIX.1's 0.11.1 → 0.12.0 (chain notes, FIX.1). Its other exports keep their signatures. `matchFloor` changes its results only for the vectors deliverables 1 and 2 read.
  - **`sdk`'s peer range** on `authority` (`package.json:33`) moves `^0.12.0` → `^0.13.0`, its only ranged dependent. `sdk` stays 0.16.1 by ADR-340 decision 11's rule: its report does not move (it prints `authority` as a namespace re-export), and `pnpm semver` sizes no change. `pnpm-lock.yaml` does not move: it holds only the `workspace:*` development edges, `link:../authority` and `link:../instructions` (`package.json:56` and :66).
  - **`instructions` moves 0.3.1 → 0.3.2.** Its report moves only `nodeFiles`' doc hash (`api/index.api.json:1416`); the constant is module-private. The gate fails only a recorded bump smaller than the one it sizes, so 0.3.2 passes. `sdk`'s `^0.3.0` (`package.json:43`), its only ranged dependent, holds it, so `sdk` does not move for it.
  - **`sandbox` stays 0.8.0,** with `MACOS_BACKEND_VERSION` "0.8.0". The flag and the walk are module-private, no export's signature moves, and `pre_image_mismatch` takes no `SANDBOX_REFUSALS` entry. A `sandbox` move the gate sizes breaking lands outside `sdk`'s `^0.8.0`, which is a stop.
  - **`tools` stays 0.4.2** and is unchanged; `testkit` 0.10.0 and `contracts` 0.35.8 stay.
- **ADR owned:** ADR-361 (AC14). Its consumers are:
  - T94n.8a (ADR-362), inserted on FIX.2's close, whose cases meet the link-free handle, `@4` and `authority` 0.13.0;
  - T94n.9 (ADR-363), whose cases meet the same;
  - T94o, whose docs page states the floor's git reading and the handle's protections;
  - T102 and T121, the LV-03 legs of REQ-SEC-100, REQ-SEC-104 and REQ-SEC-211;
  - T108 and T109, the Linux helper (D-FIX.2-2);
  - REC.2, for the readings (D-FIX.2-1) and reading 9;
  - any later change to `decide`'s results, which weighs `DECIDE_VERSION` again.
- **Shared decisions consumed:** SD-096 (the profile), SD-107 (the floor).
- **The records.**
  - **At the insert,** the coordinator's notes (ledger lines § 5.1), each "A note, no flip.":
    - **on D-FIX.1-1:** reading 9 left to REC.2 (ruling 1 for FIX.2, point 5);
    - **on D-FIX.1-3, D-FIX.1-4 and D-FIX.1-5:** the move by ruling 1 for FIX.2, point 2. Each row's committed text says FIX.2 is "planned directly after T94n.8a"; FIX.2 is row 95n, directly after FIX.1 and before T94n.8a. No committed text changes. The note on D-FIX.1-4 also records, in general terms, that FIX.2 takes a parent link the decision misreads, with no race.

    D-FIX.1-2 (kind H, a later backend) takes no note.
  - **At the close** (each flip in the landed form, ledger lines § 5.2, its `<close stamp>` a full stamp when the row already carries that date):
    - **D-FIX.1-3** flips DONE: AC1 and AC2 deny `git push` and the rewrites through `--config-env`, `GIT_CONFIG_KEY_<n>`, `GIT_CONFIG_PARAMETERS`, the values and the later words, under a broad grant, with FIX.1's `-c` and subcommand cases unchanged. ADR-361 names each vector it leaves (config files, exec paths, hooks) and why, as the row's text allows.
    - **D-FIX.1-4** flips DONE. AC4 shows a parent link the decision did not see refused at the act, for `readFile`, `writeFile` and its `expectPre` read, with no race. AC6 shows a paced swap under `list`, AC7 holds `snapshot`, and AC9 shows the composed form on the real backend. The decision and the open of `readFile` and `writeFile` run in one synchronous turn, so no host-side case can pace a swap between them; the link the decision misreads stands in for it, as ADR-361 records.
    - **D-FIX.1-5** flips DONE: AC5 and AC8.
    - **D-FIX.2-1** (kind D, REC.2) opens with ADR-361's readings:
      1. the file, path and hook vectors left to the sandbox;
      2. the accepted false denials of values and later words read as scripts;
      3. an alias denying under `floor/history-rewrite` when `floor/git-push` is lifted;
      4. `DECIDE_VERSION` at `@4`;
      5. the decision permitting a call whose act the handle refuses `entry_unreachable`;
      6. `canonical`'s lexical `..`, left and failing closed;
      7. G1 and G2;
      8. non-regular files refused at the act, the read-only `expectPre` edge among them;
      9. hard links as the profile's question;
      10. reading 9's form;
      11. REQ-KRN-427's no-host clause against the handle's host-side acts (ruling 2 for FIX.2, point 3);
      12. `instructions`' port: another platform keeps `O_NOFOLLOW` and its race; and the listing's names and kinds read by path;
      13. a shell's brace expansion, which the floor reads as separate runs (ruling 5 for FIX.2, point 2).
    - **D-FIX.2-2** (kind H, T108) opens: a later backend keeps link-free opens (on Linux, `openat2` with `RESOLVE_NO_SYMLINKS` or a walk by descriptor) and regular-file acts.
- **The ids this ticket binds but does not stamp:**
  - REQ-SEC-213 (the exec grammar, T29's) and REQ-SEC-203 (the recomputation, T55's) are read only.
  - REQ-KRN-427 (the built-ins over the `ExecHandle`, T69's) is read only. Its clause that no built-in touches the host filesystem from the harness process meets the handle's host-side acts, which ADR-216 placed there; FIX.2 hardens them and does not move them. D-FIX.2-1's reading (11) takes the clause to REC.2, which rules whether it binds the handle (ruling 2 for FIX.2, point 3).
  - REQ-KRN-702 (scope selection, T53's) is read only; REQ-KRN-703 is stamped as a part.

  The PR names each binding.
- **The spec.**
  - REQ-SEC-211 asks the floor to deny `git push` and history rewrites; REQ-SEC-214, that floor rules match literal words behind opacity. Deliverables 1 and 2 widen what the floor reads, within the literal words. Run-time-computed and file-borne programs stay the sandbox's, as ADR-130 reads REQ-SEC-214.
  - REQ-SEC-500's seam names the file acts, not their resolution; REQ-KRN-428 asks that a moved pre-image be refused as a precondition failure, which deliverable 6 makes true on the real backend.
  - REQ-KRN-703 asks that root, link and race ambiguity be rejected; deliverable 10 makes `instructions`' read reject a directory swapped for a link on darwin.
  - No spec change is needed.
- **Ruled:**
  - **By ruling 5 for FIX.1, point 5:** the insert and its ADR.
  - **By ruling 6 for FIX.1, point 3:** D-FIX.1-4 and D-FIX.1-5 to FIX.2.
  - **By ruling 1 for FIX.2:** the link form, confirmed by the coordinator's probe (point 1); the place, row 95n after FIX.1 and before T94n.8a, inserted on FIX.1's close, with ADR-361, T94n.8a's ADR-362 and T94n.9 to T94o.1 keeping ADR-363 to ADR-366 (point 2); the mechanism stated here, the ledger lines general (point 3); `@4` and `authority` 0.13.0 (point 4); reading 9 to REC.2 (point 5).
  - **By ruling 2 for FIX.2:** every later `git` word read as a script, with the trade (point 1); `instructions`' port taken, `instructions` 0.3.2, no D-FIX.2-3, Linux's race to D-FIX.2-1, and the port the named cut (point 2); REQ-KRN-427 to reading 11 (point 3); the old place governed by ruling 1 (point 4); review 1's advisory findings as replaced (point 5).
  - **By ruling 3 for FIX.2:** this revision at b147a4ab.
  - **By this insert's START:** the census, the rule, the tests and the host-safety rules.
  - **By the coordinator's rulings at the insert:** any change to the above.
- **Points left to the worker,** each recorded in the ADR:
  - the private functions' names (the value runs, the walk, the open helper);
  - the alias reading's layout in `gitSubcommand` or beside it;
  - the platform test's form in `instructions`' port;
  - the test files' fixture names and markers;
  - the limit case's construction.
- **Stop clauses** (each returns to the coordinator):
  - a landed assertion other than the two named changes, or a census seam is named;
  - a forbid, permit or ask result, `denyViews`' or `literalWords`' results, a grant's containment, the exec grammar, its fixtures, or a `MONITOR_VERSION_PARTS` member would change;
  - a refusal's code, reason or path would change, beyond:
    - deliverable 6's code;
    - the new `entry_unreachable` answers deliverables 4, 5 and 7 name;
    - `list`'s `RefusedError`s;
    - `instructions`' `source_changed` for a read deliverable 10 refuses;
  - `canonical`'s results, FIX.1's deny key, or an allow-side check, would have to change;
  - an export other than `DECIDE_VERSION`'s literal and `nodeFiles`' doc comment moves, or the gate sizes a version other than `authority`'s and `instructions`';
  - the code would need a `SANDBOX_REFUSALS` entry, a registry entry or a `contracts` change;
  - `instructions`' port would need a new import, module state, or a change to `root`, `list` or a caller;
  - AC9 shows the box refused a link's creation, or Seatbelt following a link where the handle refuses it;
  - the real harness cannot host AC9 without changing T94n.3's, T94n.8's or FIX.1's support. An additive option or helper that leaves every landed case unchanged is not such a change;
  - any change outside:
    - `authority`'s `src/floor.ts`, `src/point.ts`, `package.json`, `api/` reports and `test/`;
    - `sandbox`'s `src/macos/backend.ts` and `test/macos/`;
    - `instructions`' `src/files.ts`, `test/`, `package.json` and `api/` reports;
    - `sdk`'s `package.json` and `test/`;
    - `tooling/test/sdk-composed-containment.test.mjs`.
- **Anchors to re-confirm at build time:**
  - the code and test lines in § Load, read at b147a4ab, against the tree the worker starts from (FIX.2's insert commit on b147a4ab);
  - `surface.test.ts:62–77` and `operations.test.ts:272` as FIX.1 leaves them;
  - `sdk`'s `package.json:33`, :43 and its version 0.16.1; `instructions`' `package.json` 0.3.1;
  - the `TESTS` list's last entry (`live-safety.test.ts:274`);
  - spec :2075, :2079, :2088, :2258, :2264, :2708 and :2829.
- **Hints from earlier gates** (not requirements):
  - **Vitest.** A vitest called directly needs `--testTimeout=120000 --hookTimeout=120000` (chain notes, T94e).
  - **Commands.** Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx`, a package-manager exec, `cd` in an env script, `..` in a redirect target, or a redirect into `/tmp` (chain notes, T69). Give every validator run `--json` into scratch.
  - **Probes of git.** Never run a vector against a real repository or remote. The floor cases are data, and no command string is executed (chain notes, T29).
  - **Links and FIFOs.** Make them under the case's own temporary root, with `symlinkSync` and `/usr/bin/mkfifo`. A FIFO with no other end blocks an open without `O_NONBLOCK`, and a synchronous open blocks vitest's worker past its timeout. So AC5 holds its own descriptor before each act. The landed pre-image read (`readFileSync`) of a FIFO with a writer blocks too, so a mutant run that drops the flag or restores that read may need its test process killed by its own runner.
  - **Real backend.** A temporary root under `/var` resolves under `/private/var`. A command that dies by a signal the case did not send is a stop, never a pass (ADR-345 decision 1). A refused call of a tool already refused counts against the default envelope's `maxIdenticalToolErrors` (3), as FIX.1's AC7 found (:1019–1022).
  - **Disk.** A final gate wants at least about 12 GiB free (chain notes, T61).
  - **ADRs.** BM-ADR-01 refuses any appended note on a landed ADR other than a "Superseded by" line (chain notes, T94n.4).
  - **Records.** A DEFERRALS flip needs a dated note whose date the row does not already carry (chain notes, "Records"). D-FIX.1-3 to D-FIX.1-5 carry FIX.1's close date and the insert notes' date, so a flip on either date takes a full `<close stamp>`.
  - **Load.** FIX.1's gate ran under load up to 72 with swap nearly full, and one unrelated `ledger` case timed out at 120 s on its first run (chain notes, FIX.1). A rerun is evidence only; a miss is the coordinator's to raise.
  - **Watched gates:** the composition census; krn-221.
- **Size.** Prices: a pure or handle case about 12 lines, a composed real case about 50, as FIX.1's. The table also gives 2.1 and 2.8 times those. The 2.8-times price is the one the read budget, the checkpoint and the stop use.

  | deliverable | earlier prices | at 2.1 times | at 2.8 times |
  |---|---|---|---|
  | 1, the alias sources: `--config-env` 6, the environment's entries 10, the alias's rule 3 | about 19 | about 40 | about 53 |
  | 2, the values and later words: the value runs 24, read in turn 2, git's `!` 1, their two readers 4, the limit 3 | about 34 | about 71 | about 95 |
  | 3, `DECIDE_VERSION` and its comment | about 2 | about 4 | about 6 |
  | 4 to 6, the opens: the flag 4, the open helper 10, `readFile` 5, `writeFile` 6, the pre-image 22, the code 1 | about 48 | about 101 | about 134 |
  | 7, the walk 38, `list` on it 14, `snapshot` on it 10 | about 62 | about 130 | about 174 |
  | comments over 1 to 7 | about 22 | about 46 | about 62 |
  | 8, the cases: `git-config.test.ts` (AC1 30, AC2 57, AC3 14, header and helpers 18) 119; `handle-opens.test.ts` (world and helpers 20, AC4 36, AC5 58, AC6 46, the source guard 10) 170; `handle-pre-image.test.ts` 45; the two landed changes 6; the `TESTS` entry 1 | about 341 | about 716 | about 955 |
  | 9, AC9 on real `sandbox-exec` | about 55 | about 116 | about 154 |
  | 10, `instructions`' port: the flag and its platform test 3, the open 1, its comments 2; `read-link.test.ts` (AC10, its FIFO leg 4) 27 | about 33 | about 69 | about 92 |
  | 11, the three `package.json` lines | about 3 | about 6 | about 8 |
  | **FIX.2** | **about 619** | **about 1,299** | **about 1,733** |

  Reports and the lockfile are generated or unmoved, and the mutants are run, not committed.
  - **By file,** at the earlier prices, 2.1 times and 2.8 times:
    - `authority`'s `src/floor.ts`: 63, 132 and 176 (deliverables 1 and 2 with their comments);
    - `authority`'s `src/point.ts`: 2, 4 and 6;
    - `sandbox`'s `src/macos/backend.ts`: 122, 256 and 342 (deliverables 4 to 7 with their comments);
    - `instructions`' `src/files.ts`: 6, 13 and 17;
    - `authority`'s `test/git-config.test.ts`: 119, 250 and 333;
    - `authority`'s `test/operations.test.ts`: 1, 2 and 3;
    - `sandbox`'s `test/macos/handle-opens.test.ts`: 170, 357 and 476;
    - `sandbox`'s `test/macos/surface.test.ts`: 5, 11 and 14;
    - `sdk`'s `test/handle-pre-image.test.ts`: 45, 95 and 126;
    - `sdk`'s `test/live-safety.test.ts`: 1, 2 and 3;
    - `instructions`' `test/read-link.test.ts`: 27, 57 and 76;
    - `tooling/test/sdk-composed-containment.test.mjs`: 55, 116 and 154;
    - `authority`'s, `instructions`' and `sdk`'s `package.json`: 3, 6 and 8.

    By file the rows sum to 619, 1,301 and 1,734; the table's rounded rows give 1,299 and 1,733.
  - **At the landed ratios.** The last ten inserts landed at about 1.30 to 2.35 times their earlier prices; FIX.1 landed 985 changed lines against about 1,464 priced at 2.8 times, about 1.88 times (chain notes, FIX.1). At 2.35 the whole is about 1,455. It passes the read budget's 1,750 only past about 2.83 times.
- **The worker's checkpoint.**
  - **What comes first:** the `src`, deliverables 1 to 7 and 10 with their comments and deliverable 3's literal: `floor.ts`, `point.ts`, `backend.ts` and `instructions`' `files.ts`. That is about 193 at the earlier prices, about 405 at 2.1 times and about 540 at 2.8 times. Then the worker measures.
  - **The rest** is about 426 at the earlier prices: the cases, the real case, the landed lines and the `package.json` lines.
  - **The stop-past figure.** If the count is above about 546, the rest, run at the rate the work so far ran, would take the whole past the read budget. Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-deliverable breakdown. Here 546 is 1,750 × 193 / 619.
  - **The named cut** (ruling 2 for FIX.2, point 2). On a PLAN-CHECK, `instructions`' port moves out first, to a later insert the coordinator rules: deliverable 10, AC10, M9, M10, REQ-KRN-703's part and `instructions`' version, about 34 at the earlier prices (about 96 at 2.8 times). Its residuals then stay D-FIX.2-1's reading 12 with the port's race added.
  - **The split, if more is ruled.** No split is planned: the whole is about 1,733 at 2.8 times, under 1,750. After the named cut, the natural halves share no file:
    - **the floor's part:** deliverables 1 to 3, AC1 to AC3, M1a to M3 and the `authority` and `sdk` `package.json` lines, about 187 (about 523 at 2.8 times), carrying the version move;
    - **the handle's part:** deliverables 4 to 9, AC4 to AC9 and M4a to M8, about 398 (about 1,114 at 2.8 times), with no version move.

    On a PLAN-CHECK the coordinator rules any move; the worker does not take one alone.
- **Points for the coordinator** (from the drafter; none is the worker's):
  1. **The FIFO** (design points 5 and 7): a blocking host-side open, closed by deliverable 4's `O_NONBLOCK` and regular-file check, as review 1's probe shows.
  2. **Hard links** (design point 7): Seatbelt refuses a box process's link of a file it may not write (review 1's probe), so the handle adds no reach; D-FIX.2-1's reading (9) records it.
  3. **`instructions`' FIFO:** taken by ruling 4 for FIX.2, point 1 (deliverable 10, AC10's FIFO leg, M10). Review 2's probe: with no writer, the landed `O_RDONLY | O_NOFOLLOW` open of a FIFO had not settled after 1 s, while `O_RDONLY | O_NONBLOCK | 0x20000000` returned at once with an identity other than the listed file's.
  4. **AC8's place.** Neither `sandbox` nor `tools` can import the other in tests, so the composed tools' case is in `sdk`, with one additive `TESTS` entry.
  5. **T94n.8a's revision** (ledger lines § 7): its ADR-362, `authority`'s `^0.13.0` peer, `@4`, `instructions` 0.3.2, its `TESTS` entries after FIX.2's, the link-free handle, and its Plan extensions line after FIX.2's.
- **Why this is an insert.** FIX.1's reviews found the three defects in landed `authority` and `sandbox` code, outside FIX.1's case and Unicode scope. Rulings 5 and 6 for FIX.1 routed them here. The drafter's probes found the deterministic link form and the FIFO open in the same acts, and took them in with the race; review 1 found the same class in `instructions`' port, which ruling 2 for FIX.2 took in. Ruling 1 for FIX.2 moved the insert before T94n.8a. Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
