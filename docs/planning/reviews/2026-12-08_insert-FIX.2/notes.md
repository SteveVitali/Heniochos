# FIX.2 — the drafter's notes

Drafted 2026-12-08T19:40:20Z at FIX.1's insert, e430e2f8, and revised by ruling 3 for FIX.2 at FIX.1's close, b147a4ab32a5417eb57829b16b8c238cdc544e2d (PR #165), from review 1's applied snapshot. Harness: claude-code/claude-opus-5-5/xhigh. Every code line cited is read at b147a4ab, one file at a time; nothing is read at another commit in the revision. The drafter's probes (§ 1.1, § 1.2) ran in round 1 on this host (macOS, APFS, case-insensitive temporary volume; Node v26.13.0), only on files and directories under the drafter's scratch directory, which was deleted; the revision ran no probe. Review 1's probes are cited from `review-1.md` (SHA256 c8deb610613283b3b96aa5e036aa5a49410357d8212cea99cd1e85918283a18e), not re-run.

## 1. The probes

### 1.1 Filesystem (`node -e`, scratch only)

`ANY` is darwin's `O_NOFOLLOW_ANY`, 0x20000000. `fs.constants.O_NOFOLLOW_ANY` is `undefined` on this Node; `O_NOFOLLOW` is 256, `O_SYMLINK` 0x200000, `O_DIRECTORY` 0x100000, `O_NONBLOCK` 4.

**A. A parent link and a leaf link** (`ws/plink` → `outside`, `ws/leaf` → `outside/secret.txt`, `ws/dangdir` → an absent directory, `ws/src/dangling.txt` → an absent file).

| # | open | result |
|---|---|---|
| A1 | `ws/plink/secret.txt`, `O_RDONLY\|O_NOFOLLOW` (the landed `readFile` flags) | opens the outside file |
| A2 | the same, `O_RDONLY\|ANY` | `ELOOP` |
| A3 | `ws/leaf`, `O_RDONLY\|O_NOFOLLOW` | `ELOOP` |
| A4 | `ws/leaf`, `O_RDONLY\|ANY` | `ELOOP` |
| A5 | `ws/src/main.txt` (link-free), `ANY` | opens |
| A6, A7 | an absent link-free file; a file under an absent directory, `ANY` | `ENOENT`, `ENOENT` |
| A8 | a dangling leaf link, `ANY` | `ELOOP` |
| A9 | a path through a dangling parent link, `O_NOFOLLOW` | `ENOENT` |
| A10 | the same, `ANY` | `ELOOP` |
| A11 | `ws/src/main.txt/x`, `ANY` | `ENOTDIR` |
| A12 | `ANY\|O_NOFOLLOW` together | `EINVAL` |
| A13 | `ws/plink/new1.txt`, `O_WRONLY\|O_CREAT\|O_TRUNC\|O_NOFOLLOW` (the landed `writeFile` flags) | opens; the file is created in the outside directory |
| A14 | `ws/plink/new2.txt`, the same with `ANY` | `ELOOP`; nothing created |
| A15 | a link-free create with `ANY` | opens |
| A16 | create through a dangling leaf link with `ANY` | `ELOOP`; the link's target not created |
| A17 | `ws/src`, `O_RDONLY\|O_DIRECTORY\|ANY` | opens a directory |
| A18 | `ws/plink`, `O_RDONLY\|O_DIRECTORY\|ANY` | `ELOOP` |
| A19 | `ws/leaf`, `O_RDONLY\|O_SYMLINK` | opens the link itself |
| A20–A22 | `O_SYMLINK\|ANY` on a leaf link, under a parent link, on a regular file | `EINVAL` each |

`realpathSync` resolves a live parent link to its target (A0). A canonical path under `/private/tmp/…`, the host's temporary root as `realpathSync` gives it, opens with `ANY` (A5).

**B. A link whose target climbs out of another link** (the deterministic form; no race). `ws2/lk` → `out2/realdir/deep` (a live directory link), `ws2/d` → `lk/../made` (a relative link), with `out2/realdir/made/secret.txt` present and no `ws2/made`.

| # | act | result |
|---|---|---|
| B1 | `realpathSync("ws2/d/secret.txt")` (Node's JS resolution, the one `canonical` uses) | `ENOENT`: it reads the target `lk/../made` lexically, as `ws2/made`, which is absent |
| B2 | `realpathSync.native(…)` | `<scratch>/out2/realdir/made/secret.txt`: the kernel resolves `lk` first, then `..` |
| B3 | the landed `canonical` (copied at e430e2f8; at b147a4ab `backend.ts:177–186`, the same fallback) | `<scratch>/ws2/d/secret.txt`: the fallback keeps the link component, so the path reads as inside the workspace |
| B4 | open B3's path, `O_RDONLY\|O_NOFOLLOW` | reads `"outside secret\n"` |
| B5 | `ws2/d/new.txt`, `O_WRONLY\|O_CREAT\|O_TRUNC\|O_NOFOLLOW` | written: `out2/realdir/made/new.txt` exists; `ws2/made` does not |
| B6 | `existsSync` and `readFileSync` (the landed `expectPre` read) on B3's path | `true`, `"outside secret\n"` |
| B7–B9 | the same read, write and `O_RDWR` open with `ANY` | `ELOOP` each; nothing created |

**At b147a4ab** (read, not re-probed): FIX.1's deny key (`denyKey`, :202–203, over `onDisk`, :187–201) resolves B's path as B2 does, so a deny rule naming the outside path holds; the allow side still reads `canonical` (B3, :362 and :386), and `readFile`'s open (:687) and `writeFile`'s (:737–741) still take `O_NOFOLLOW`, so B4–B6 hold at FIX.1's close for any path no deny rule names. FIX.1 answers A9's `ENOENT` `not_found` (:692–694). Review 1's S1 (§ 1.3) shows a box process may make the links.

So the landed handle's `readFile` and `writeFile` read and write outside the decided path with no race at all, once the box has made two links: the decision reads `canonical`'s string, under the workspace, and the kernel follows the link. It reaches any directory that has a sibling directory the box can name as `lk`'s target (reasoned; only the scratch form was probed). Inside the workspace, the same form reaches a protected path the decision reads under another name: `lk` → `<ws>/src/deep`, `d` → `lk/../../.git` gives the kernel `<ws>/.git` and `canonical` `<ws>/d` (reasoned from B1–B5).

**C. Directories.**

| # | act | result |
|---|---|---|
| C1–C3 | `readdirSync("/dev/fd/<fd>")` of a directory opened link-free, with and without `withFileTypes` | `ENOTDIR` |
| C4 | `opendirSync("/dev/fd/<fd>")` | `ENOTDIR` |
| C5 | `statSync` and `openSync` of `/dev/fd/<fd>/<child>` | `ENOENT` |
| C6 | after the directory is renamed away and a link to an outside directory put in its place: `readdirSync` by path | the outside directory's names |
| C7 | `fstatSync` on the descriptor opened before the swap | the moved directory (same inode) |
| C8 | `opendirSync(path)` before the swap, read after it | the original names (the `Dir` keeps the directory it opened) |
| C9 | each name C6 gave, opened with `O_RDONLY\|O_NONBLOCK\|ANY` under the decided path (now a link) | `ELOOP` |

No Node API on darwin reads a directory's names through a descriptor the caller opened link-free (C1–C5), and `opendirSync` takes a path. So a directory's names are read by path, and every fact the handle reports or byte it reads comes through each entry's own link-free open (C9).

**D. Descriptors.**

| # | act | result |
|---|---|---|
| D1 | a directory, `O_RDONLY\|O_NONBLOCK\|ANY` | opens; `fstat` says directory |
| D2 | a directory, `O_RDWR\|O_NONBLOCK\|ANY` | `EISDIR` |
| D3 | a 0444 file, `O_RDWR\|O_NONBLOCK\|ANY` | `EACCES` |
| D4 | an absent file, `O_RDWR\|O_NONBLOCK\|ANY` | `ENOENT` |
| D5 | `O_RDWR`: positional read, compare, `ftruncateSync(fd, 0)`, write at position 0 | `"hello\n"` → `"new body\n"` exactly |
| D6 | positional read, then an unpositioned write | lands at offset 0 (`Xbcdef`): a positional read leaves the offset |
| D7 | an unpositioned read, `ftruncateSync(fd, 0)`, an unpositioned write | six NUL bytes then `X`: the offset stayed at the end |
| D8 | a hard link, opened link-free | opens; `fstat` `nlink` 2 |

### 1.2 git (`/Library/Developer/CommandLineTools/usr/bin/git`, 2.39.3, Apple Git-146)

Every run: `env -i PATH=/usr/bin:/bin HOME=<scratch>/home XDG_CONFIG_HOME=<scratch>/xdg GIT_CONFIG_NOSYSTEM=1 GIT_TERMINAL_PROMPT=0` with fixed author names, in repositories made under the scratch directory, pushing to a bare scratch repository by absolute path. `vNN` is a branch the vector pushed; the table names it when the push landed.

| # | vector | result |
|---|---|---|
| G01 | `-c alias.p=push p` | pushed (v01) |
| G02 | `V=push`, `--config-env=alias.p=V p` | pushed |
| G03 | `V=push`, `--config-env alias.p=V p` | pushed |
| G04 | `GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=alias.p GIT_CONFIG_VALUE_0=push`, `p` | pushed |
| G05 | `GIT_CONFIG_PARAMETERS="'alias.p'='push'"`, `p` | pushed |
| G06 | `-c include.path=<file holding alias.p>` | pushed |
| G07 | `-c includeIf.gitdir:<repo>/.path=<file>` | pushed |
| G08 | `GIT_CONFIG_GLOBAL=<file>` | pushed |
| G09 | `GIT_CONFIG=<file>` | ignored: `'p' is not a git command`, exit 1 |
| G10 | `GIT_CONFIG_SYSTEM=<file>` under `GIT_CONFIG_NOSYSTEM=1` | ignored, exit 1 |
| G11 | `-c ALIAS.P=push p` | pushed (config names ignore case) |
| G12 | `-calias.p=push p` (attached) | git refuses the option: `unknown option`, exit 129 |
| G13–G15 | `--git-dir=<nested>/.git`, `GIT_DIR=<nested>/.git`, `-C <nested>`, the nested repository's own config holding `alias.p` | pushed, each |
| G16 | `cd <nested> && git p` (discovery from the working directory) | pushed |
| G17, G18 | `$HOME/.gitconfig`; `$XDG_CONFIG_HOME/git/config` | pushed, each |
| G19 | `--exec-path=<dir>` holding an executable `git-p` that runs `git push` | pushed |
| G20 | `GIT_EXEC_PATH=<dir>` | pushed |
| G21 | `PATH=<dir>:…` holding `git-p` | pushed |
| G22 | `--exec-path` with no value | prints `/Library/Developer/CommandLineTools/usr/libexec/git-core`, exit 0 |
| G23 | `-c alias.log='push …' log -1` (an alias shadowing a builtin) | ran `log`; no push |
| G24 | `-c alias.status=push STATUS …` | `fatal: cannot handle STATUS as a builtin`; no push (the volume resolves `git-STATUS` to `git-status`, which refuses its spelling) |
| G25 | `git PUSH` | `fatal: cannot handle PUSH as a builtin` |
| G26 | `-c "alias.r=reset --hard" r -q HEAD~1` | HEAD moved back one commit: an alias rewrites history |
| G27 | `-c "alias.x=!<git> push …" x` | pushed |
| G28 | `-c "core.editor=<git> push … #" commit --allow-empty` | pushed, then `Aborting commit due to empty commit message` |
| G29, G30 | `GIT_EDITOR=…`, `EDITOR=…` with the same value | pushed, each |
| G31 | the nested repository's config `core.fsmonitor = <git> push … #`, then `git status --short` | pushed: a builtin the floor must permit runs a program named in a file |
| G32 | `-c "diff.external=<git> push … #" diff` | pushed |
| G33 | `ls-remote "ext::<git> push …"` | `fatal: transport 'ext' not allowed` |
| G34 | `-c protocol.ext.allow=always ls-remote "ext::<git> push …"` | pushed (exit 128 after, the remote speaking no protocol) |
| G35 | `-c core.hooksPath=<dir>` holding `pre-commit` that runs `git push`, then `commit` | pushed |

**Review 1's git probes** (CommandLineTools git, its own `HOME` and `XDG_CONFIG_HOME`, `GIT_CONFIG_NOSYSTEM=1`, `GIT_TERMINAL_PROMPT=0`, local bare remotes only; cited, not re-run):

| # | vector | result |
|---|---|---|
| ext1 | `-c protocol.ext.allow=always ls-remote "ext::sh -c git% push% <bare> …"` | pushed: `ext::`'s `% ` escape is a space |
| x1 | `-c remote.zz.url=ext::git push <bare> …`, then `ls-remote zz` | pushed: `ext::` inside a `-c` value |
| x2 | `-c "url.ext::git push <bare> ….insteadOf=yy"`, then `ls-remote yy` | pushed: `ext::` inside a `-c` key |
| u1 | `ls-remote --upload-pack="git push <bare> … #" <bare>` | pushed: a program an option names |
| u2 | `fetch --upload-pack=…` | pushed |
| — | `ls-remote -u` | exit 129 |
| — | `bisect run` with its command as one word | no push in review 1's setup |

x1 and x2 failed first with a trailing `#`, since `ext::` runs no shell, and pushed without it.

`--list-cmds=builtins` gives 141 commands. `main` adds 27 programs in the exec path, `bisect`, `submodule`, `filter-branch`, `mergetool` and `request-pull` among them; `others` is empty. The exec path holds `git-status`, `git-push` and `git-filter-branch` as files.

### 1.3 Not probed, and why

- **Anything in the box.** No `sandbox-exec` ran in the drafter's probes. Review 1's `sandbox-exec` probe (profile `(allow default)`, denying reads and writes on an outside directory, writes on a read-only one, and writes on a protected literal) answers both questions:
  - **S1, S2:** `ln -s` to an outside file exits 0, so the B form's precondition holds in the box; `cat` through the link is `EPERM`. AC9 shows the B form on the composed run.
  - **H1, H3, H4:** a hard link of the read- and write-denied file, of the protected literal and of the write-denied readable file is each `EPERM`; `echo >>` made new files and left the protected bytes unchanged. Every path the profile denies reading it also denies writing, so a hard link the box makes reaches only a file it may write, at that path. So AC9 gains no hard-link step (ruling 2 for FIX.2, point 5).
- **FIFOs.** The drafter made none. By open(2), an `O_RDONLY` open of a FIFO with no writer blocks until one opens, and an `O_WRONLY` open blocks until a reader does, unless `O_NONBLOCK` is set. The landed `readFile` and `writeFile` set no `O_NONBLOCK` (`backend.ts:687`, :737–741), and their opens are synchronous in the orchestrator. Review 1's Node probe of deliverable 4's opens on a FIFO: R1 (`O_RDONLY|O_NONBLOCK|ANY`, no writer) opened, `fstat` a FIFO; W1 (`O_WRONLY|O_CREAT|O_TRUNC|O_NONBLOCK|ANY`, no reader) `ENXIO`; RW1 (`O_RDWR|O_NONBLOCK|ANY`) opened; W2, with a holder descriptor open, opened, and the holder's read gave `EAGAIN`. None blocked, and the regular-file check refuses each. The contract's AC5 holds the form on a FIFO the case makes with `/usr/bin/mkfifo`.
- **Sockets.** No socket listener was made; a socket fails `fstat`'s regular-file check as a FIFO does.
- **`GIT_CONFIG_SYSTEM` without `GIT_CONFIG_NOSYSTEM`.** The START requires `GIT_CONFIG_NOSYSTEM=1`. git's documentation has it name the system file; it is a file pointer, so it is in the class the floor leaves, either way.
- **Directories outside the scratch directory,** among them a workspace under `/Users` (a firmlink on this macOS). AC4's control opens a link-free path under the checkout with the flag.

## 2. The floor's census

What the exec grammar shows the floor (ADR-130; `exec.ts:192–194`, `literals.ts:233–275`):
- a leading assignment makes the command opaque, and `denyViews` lexes its source (`through`);
- `env` is a wrapper, so its whole argv is a `through` run and each argument is lexed;
- `export X=…` decomposes plain, as its own command, in `direct` only;
- a quoted string inside an opaque script or an interpreter's argument is lexed as a script of its own (`literals.ts:183–190`), but a word of a plain command is never lexed.

`gitRule` (`floor.ts:313–337`) reads every run of `direct` and `through` (`execFloor`, :361–376) and the requirement's pattern runs (`matchFloor`, :421–435), finding `git` anywhere in a run by the fold of its base name (:315–316, FIX.1's).

| vector | probe | the floor sees it | static denial possible | FIX.2 |
|---|---|---|---|---|
| `-c alias.<x>=…` | G01, G11 | yes: a word of the git run | yes | landed (`floor.ts:292–298`), folded by FIX.1; now denies under either rule (deliverable 1) |
| `-calias.<x>=…` (attached) | G12 | yes | moot: git refuses it | landed test kept; it fails closed on a form git refuses |
| `--config-env=<key>=<var>` | G02 | yes: one word, skipped as an option (`:301`) | yes, by the key | denied when the key's section folds to `alias` (1.1) |
| `--config-env <key>=<var>` | G03 | yes: `GIT_VALUED` skips its value (`:299–300`) | yes, by the key | denied the same way (1.1) |
| `GIT_CONFIG_KEY_<n>=alias.…` (with `COUNT` and `VALUE_<n>`) | G04 | leading: `through`; `env`: `through`; `export`: `direct` | yes, by the key's value | denied in any run (1.2) |
| `GIT_CONFIG_PARAMETERS=…` | G05 | as above | yes, by the value | denied when it names an `alias.` key (1.2) |
| `-c include.path=<file>`, `-c includeIf.<cond>.path=<file>` | G06, G07 | the pointer only | not the alias, which is in the file | left (decision 4) |
| `GIT_CONFIG_GLOBAL=<file>` | G08 | the pointer only | not the alias | left |
| `GIT_CONFIG=<file>` | G09 | — | nothing to deny: only `git config` reads it | none needed |
| `GIT_CONFIG_SYSTEM=<file>` | G10 | the pointer only | not the alias | left |
| `--git-dir`, `GIT_DIR`, `-C` to a repository the box can write | G13–G15 | the pointer only | not the alias | left |
| the working directory's repository | G16 | no | no | left |
| `$HOME/.gitconfig`, `$XDG_CONFIG_HOME/git/config` | G17, G18 | no: the files are outside the command line | no | left |
| a `git config` write (in a nested or other writable repository) that a later git command reads | (G16's file) | the write, not the later read | no: the later command may be another call | left: a file the box writes |
| `--exec-path=<dir>`, `GIT_EXEC_PATH`, `PATH` | G19–G21 | the pointer, or nothing | no: the program is box-written | left |
| program-naming config given inline: `-c core.editor=…` and `diff.external` (probed); `core.sshCommand`, `core.fsmonitor`, `credential.helper`, `core.pager`, `sequence.editor`, a filter or driver (by git's documentation, unprobed) | G28, G32 | yes: a word | yes, by reading the value as a script | denied (deliverable 2) |
| program-naming environment: `GIT_EDITOR` and `EDITOR` (probed); `VISUAL`, `GIT_SEQUENCE_EDITOR`, `GIT_PAGER`, `PAGER`, `GIT_SSH`, `GIT_SSH_COMMAND`, `GIT_ASKPASS`, `SSH_ASKPASS`, `GIT_EXTERNAL_DIFF` (by git's documentation, unprobed); every assignment word is read, so the list is not the rule | G29, G30 | yes when assigned in the command | yes, by the value | denied (2) |
| `ext::<command>` with `protocol.ext.allow` | G33, G34 | yes: a word | yes, by reading it as a script | denied (2) |
| `ext::` inside a `-c` value or key, and `ext::`'s `% ` escape | x1, x2, ext1 | yes: inside a word | yes, by reading the text after every `ext::` with git's escapes | denied (2) |
| a program an option or subcommand names: `--upload-pack` (probed); `--receive-pack`, `clone -u`, `archive --exec`, `difftool -x`, `grep -O`, `submodule foreach` (by git's documentation, unprobed) | u1, u2 | yes: a later word | yes, by reading every later word as a script | denied (2) |
| a message or other later word that literally names a push or a rewrite (`commit -m "explain git push"`) | — | yes | — | denied: the accepted false denial (§ 3) |
| program-naming config in a file (`core.fsmonitor` in the working directory's repository; `core.hooksPath` to a box-written directory) | G31, G35 | no | no: `git status` and `git commit` run it | left (decision 4) |
| an alias shadowing a builtin | G23 | — | — | git ignores it |
| a case variant of a builtin | G24, G25 | — | — | git refuses it on this host; FIX.1 folds the subcommand (`floor.ts:323`) |
| a history rewrite through an alias | G26 | as the alias's vector | as the alias's | the alias reading denies under `floor/history-rewrite` too (1.3) |

## 3. The rule's form

**Weighed:**
1. **Deny any subcommand the floor cannot prove is not an alias** (a fixed list of git 2.39.3's commands). It is the only form that closes the aliases in files (G06–G18). Not taken:
   - **It closes nothing the file class leaves open.** G31 and G35 push through `git status` and `git commit`, which no form can deny without denying git. The box can also write a script and run it under the same broad grant (ADR-130's Consequences), so a file-borne alias is one more box-written program.
   - **Its false denials.** `gitRule` finds `git` anywhere in a run (`floor.ts:314–318`), so `grep git src/`, a lexed message (`-m "git wrapper fix"` behind opacity), `git lfs`, `git flow`, user aliases, and `submodule` or `bisect` (not builtins, G list) would deny. Holding it to the program position would need the wrappers' option grammar (`xargs -n 1 git p`, `sudo -u x git p`).
   - **An older or newer git's command list differs.** A missing command reads as an alias, and an added one is permitted.
2. **Deny a git run that sets config by any means but a `-c` value the floor reads.** It must deny `-C`, `--git-dir` and `GIT_CONFIG_GLOBAL=/dev/null`, all common, and it still leaves the working directory's repository (G16). Not taken.
3. **Deny the environment assignments outright.** It denies harmless ones (`GIT_CONFIG_KEY_0=user.name`) and leaves `--config-env`. Not taken.
4. **Name git's program-naming options one by one** (review 1's alternative to its finding 2: read, or name as left, `--upload-pack`, `--receive-pack`, `-u`, `--exec`, `-x`, `-O`, `foreach`). Not taken, by ruling 2 for FIX.2, point 1: the list is open, growing with git's versions, and the options are on the command line, where ADR-130's file-borne reason does not reach.

**Taken: the floor reads every alias and every program the command line itself defines.**
- **(1) Aliases from every command-line source** (G01–G05, G11): `-c` (landed), `--config-env` in both forms, and the `GIT_CONFIG_KEY_<n>` and `GIT_CONFIG_PARAMETERS` assignments. An assignment naming an alias anywhere in one command's runs (an `export` or a `;` puts it in another run than the `git` word) makes each of that command's `git` runs with a subcommand read as an alias. Each alias denies by the first active of `floor/git-push` and `floor/history-rewrite`, since an alias rewrites as readily as it pushes (G26). A `git config` write that a later command reads is a file, and stays in (3).
- **(2) Values and later words read as scripts** (G27–G30, G32, G34; review 1's ext1, x1, x2, u1, u2): each assignment word's value at any position; in a run with a `git` word, each word after it, whole and past its first `=`; and the text after every `ext::` in those words and values, with `% ` read as a space and `%%` as `%`. Each is lexed with `literalWords` (`literals.ts:223–231`), the git rule reads the runs it gives, with (1)'s alias reading, and the value runs are not read again. This is ADR-130 decision 3's reading of a quoted string behind opacity, extended to the words git runs as programs. A truncated extraction fails closed, as `execFloor` does (:370–375). Reading every later word is closed under git's new options (ruling 2 for FIX.2, point 1).
- **(3) Left, by ADR-130's reason:** config read from a file, programs found on a path, and the environment the box inherits. Each is content the box writes and git runs inside the box, where only the sandbox confines it. The root repository's `.git/config` and hooks stay protected (REQ-SEC-104), and FIX.2's handle fix holds that protection host-side (§ 5).

**Landed permits it changes** (no landed assertion covers any of them):
- an alias under a lift of `floor/git-push` alone: `none` → `floor/history-rewrite/literal`;
- `git --config-env=alias.p=V p` and its separate form; `GIT_CONFIG_KEY_0=alias.p … git p` (opaque), `env GIT_CONFIG_KEY_0=alias.p … git p`, and `export GIT_CONFIG_KEY_0=alias.p; …`; `GIT_CONFIG_PARAMETERS="'alias.p'='push'" git p`: `none` → `floor/git-push/literal`;
- `git -c core.editor='git push x #' commit`, `env GIT_EDITOR='git push x' git commit`, `export GIT_SSH_COMMAND='git push x'; git fetch`, `git -c protocol.ext.allow=always ls-remote 'ext::git push x'`: `none` → `floor/git-push/literal`; a value naming `reset --hard` or `rebase` → `floor/history-rewrite/literal`;
- `git ls-remote --upload-pack="git push x #" .`, `git submodule foreach "git push x"`, and the `ext::` forms of x1, x2 and ext1: `none` → `floor/git-push/literal`;
- **its accepted false denials:** any assignment value or later `git` word that literally names a push or a rewrite (`make MSG="git push later"`, `git commit -m "explain git push"`), which the through-opacity reading already denies when the same text sits in an opaque script. ADR-361 decision 3 names them, with the rejected list form (ruling 2 for FIX.2, point 1).

**`DECIDE_VERSION` moves to `@4`** (ruling 1 for FIX.2, point 4). `decide`'s results change (ADR-360 decision 11; ADR-219 decision 4's reason). No `@heniochos` package has been published, so `@3` could name both fixes only if no record is ever made between them. FIX.1's close merges to `main`, which is public, before FIX.2 lands, so a run from source there records `@3` under FIX.1's procedure alone. With `@4`, `recompute` reads such a record `monitor_changed`, never `decision_mismatch`. The cost is one landed assertion (`operations.test.ts:272`), the report's literal, `authority` 0.13.0 and `sdk`'s peer range. Keeping `@3`, the alternative ruling 1 did not take, would have left `authority` at FIX.1's 0.12.0, `sdk`'s range unmoved and `operations.test.ts` unchanged, at the cost that a source-built record between the two closes names the wrong procedure.

## 4. The handle's census

Every host-side file-system act in `sandbox`'s `src/macos/backend.ts`, `src/materialize.ts` and `src/workspace.ts`:

| act | where | decides on a resolved path, then acts by path? | can a box process redirect it? | FIX.2 |
|---|---|---|---|---|
| `readFile`'s open | `backend.ts:687` (:685–695) | yes (`locate` → `canonical`, `decide`, then `openSync`) | yes: a parent link swapped in (A1), or the B form with no race (B4) | `O_RDONLY\|O_NONBLOCK\|O_NOFOLLOW_ANY`; regular files only |
| `readFile`'s size and reads | :696–708 | no: through the descriptor | no | — |
| `writeFile`'s pre-image read | :725–734 (`existsSync`, `readFileSync`) | yes, and it follows every link, the leaf's included | yes (B6) | read through the write's own descriptor |
| `writeFile`'s open | :735–744 (flags :737–741) | yes | yes (A13, B5) | `O_NOFOLLOW_ANY` (A14, B8), `O_NONBLOCK`, regular files only |
| `list`'s root read | :765 (`readdirSync`), from :789 | yes | yes: the B form lists the link's target with no race | the root entered by a link-free open; refused otherwise |
| `list`'s entries | :773 `lstatSync`, :775–782 `readFileSync`, each keyed by FIX.1's `disk` spelling (:769) | yes | yes: a parent swapped between the names and the act (C6) | each entry's facts and digest through its own link-free descriptor |
| `list`'s recursion | :784–786 | yes | yes | a subdirectory entered by a link-free open |
| `snapshot`'s walk | :394–415 (`readdirSync`, `readFileSync`, `lstatSync`, `existsSync`) | yes | yes, by a race: link entries are skipped (`e.isFile()`, `e.isDirectory()`), but a parent swapped mid-walk is followed, and a file swapped for a FIFO blocks | the shared walk |
| the command's working directory | :510–523 | yes | the command starts where the link points, but every act it then makes meets Seatbelt | none needed |
| `setup`'s run temp and state file | :896–913 | — | no: before the placement's first command, under the backend's own `temp` and state roots, which no profile lets the box write | none needed |
| `resume`, the provider's `list`, the fence registry | :914–964; `fence.ts` | — | no: the state root is protected (REQ-PLAT-314) | none needed |
| the probe's directory | :827–852 | — | no: a fresh `mkdtemp` under `temp`; `rmSync` removes links without following them | none needed |
| `materialize`'s staging, scope check, `rm` and `rename` | `materialize.ts:183–251` | — | no: staging is the root's sibling, outside every write rule; `rm` removes links without following them; the root's parent is not box-writable | none needed |
| `scanWorkspace`'s reads | `workspace.ts:382–564` | — | no: it reads the manifest's sources (operator input) into staging | none needed |

## 5. The handle's form

- **One flag constant,** `O_NOFOLLOW_ANY = 0x20000000`, named and commented with its darwin source, since `fs.constants` lacks it (A0). It is read only by the macOS backend, which serves darwin alone.
- **`readFile`:** `O_RDONLY | O_NONBLOCK | O_NOFOLLOW_ANY`. FIX.1's `ENOENT` → `not_found` stays (:692–694). Every other failure, and an open whose `fstat` is not a regular file, answers `entry_unreachable` with the landed reason.
- **`writeFile`:**
  - **Without `expectPre`:** `O_WRONLY | O_CREAT | O_TRUNC | O_NONBLOCK | O_NOFOLLOW_ANY` with the landed mode; a non-regular file closes unwritten, `entry_unreachable`.
  - **With `expectPre`:** one open, `O_RDWR | O_NONBLOCK | O_NOFOLLOW_ANY`.
    - `ENOENT` is a pre-image mismatch, as landed (an absent file never equals a digest).
    - Any other failure, or a non-regular file, is `entry_unreachable`.
    - The bytes are read through the descriptor at explicit positions and compared; a mismatch closes it unwritten, `pre_image_mismatch`.
    - Then `ftruncateSync(fd, 0)` and the data written at position 0 (D5; D7 shows what an unpositioned write after an unpositioned read leaves).
- **The walk,** one private generator that `list` and `snapshot` share:
  0. Each entry's deny key is FIX.1's, the fold of its directory's on-disk spelling joined with its name (`snapshot` :397–402, `list` :764–769), and `list`'s protected-root skip (:770–772) reads it before the entry is opened.
  1. A directory is entered only by a link-free open (`O_RDONLY | O_DIRECTORY | O_NONBLOCK | O_NOFOLLOW_ANY`), the root and each subdirectory alike. `list` refuses a root or subdirectory it cannot enter (`RefusedError` `entry_unreachable`), but leaves out a subdirectory gone (`ENOENT`); `snapshot` leaves either out. Its names are then read by path (§ 1.1 C).
  2. A `symlink` name is not opened: `list` gives its path and kind alone, with no size or mode (both optional in `FileEntry`, and kept optional by the core's `list`, `sandbox.ts:549–557`), and `snapshot` skips it, as landed.
  3. Every other name is opened link-free (`O_RDONLY | O_NONBLOCK | O_NOFOLLOW_ANY`). Its kind, size and mode come from `fstat`, and a regular file's digest from positional reads through the descriptor. `ENOENT` leaves it out; `ELOOP` (a parent became a link) ends `list` with `entry_unreachable` and leaves it out of `snapshot`; any other failure (an unreadable file, a socket) lists it by path and dirent kind alone and leaves it out of `snapshot`.
  - **Not taken: a second open of each directory after its names, to compare device and inode.** No host-side case can pace a swap between a directory's open and its `readdirSync`, so the check would have no failing case; step 3's `ELOOP` already ends `list` when the swap is still in place at the entries' opens.
  - **G1:** a link entry loses the size and mode `lstat` gave.
  - **G2:** a directory swapped for a link after its entering open and back before its entries' opens can show its link names, by name and kind alone. Every other name of it fails `ELOOP`, which ends `list`.
- **The decision's resolution is unchanged.** `canonical` keeps Node's JS resolution, which reads a link target's `..` lexically (B1), and FIX.1's deny key keeps `realpathSync.native` (`onDisk`, :187–201). A path the decision misreads now fails at the act, `ELOOP` → `entry_unreachable` (B7–B9), so it never acts outside the decided path. Changing `canonical` would move the render's rule paths and the allow side, which FIX.1 kept.
- **Behaviour that changes** (each named in the ADR):
  - a path through a link anywhere, live or as the B form, answers `entry_unreachable` where it was followed;
  - a path through a dangling parent link answers `entry_unreachable` (A10) where FIX.1's `not_found` answered (A9); no landed assertion reads it (§ 8);
  - `readFile` of a directory or FIFO answers `entry_unreachable`, where a directory threw `EISDIR` from `readSync` and a FIFO blocked;
  - `writeFile` with `expectPre`:
    - on a read-only file, it answers `entry_unreachable` before the compare (D3), where a mismatch answered `digest_mismatch`;
    - on a directory, it answers `entry_unreachable`, where `readFileSync` threw;
  - `list`:
    - a link entry has no size or mode;
    - an entry gone is left out, an entry met through a link ends the listing, and an entry it cannot open otherwise is listed by kind alone, where `readFileSync` threw for a digest;
    - a root that cannot be entered link-free (a link, a file, an absent path) is refused `entry_unreachable`, where `readdirSync` threw its own error;
  - `snapshot` skips an unreadable entry or directory, where `readdirSync` or `readFileSync` threw out of `exec`.

## 6. The code

**Taken: the handle answers `pre_image_mismatch`** (`backend.ts:728–732`), with its landed reason and path (`["expectPre"]`).
- **It aligns the seam:**
  - testkit's fake answers `pre_image_mismatch` (`testkit/src/fakes.ts:556–572`; `fakes.test.ts:376–379`);
  - the seam's one reader maps it (`tools/src/files.ts:203–209`);
  - the seam names no code (`contracts/src/compute/seams.ts:37–38`).
- **Why not `digest_mismatch`:** across the parts it means other things: an effect's presented arguments (`effects/src/gate.ts`), a stored tree (`instructions`), a grant set (`authority/src/grants.ts:346`), an assembly (`kernel/src/assembly.ts:93`).
- **No version moves.** It is no `SANDBOX_REFUSALS` entry, as `digest_mismatch` and FIX.1's `not_found` are not, so `refusalClass` reads it `permanent`, as before, and neither `sandbox`'s report nor its version moves. The handle's codes have no registry domain (`contracts/src/errors.ts:25–32` takes any code).
- **The guard** (`sandbox/test/macos/surface.test.ts:62–77`):
  - Its regex `refus(?:e|al)\("([a-z_]+)"` (:66) cannot see a call prettier splits after `(`. At b147a4ab (each of the seven macOS sources read there and scanned with both patterns) it misses `credential_path_forbidden`, `digest_mismatch`, `enforcement_unavailable`, `forbidden` and `secret_in_environment` in `backend.ts`, and `env_name_conflict` and `feature_unavailable` in `environment.ts`. All but `digest_mismatch` are in the table.
  - The guard's `digest_mismatch` entry has guarded nothing, and the reason the handle answers is long enough to split.
  - **FIX.2:** the regex reads `refus(?:e|al)\(\s*"([a-z_]+)"`, and `reused` (:63) becomes `["not_found", "pre_image_mismatch"]`, from FIX.1's `["digest_mismatch", "not_found"]`. At b147a4ab the new pattern finds `not_found` in `backend.ts`, so the new assertion that each `reused` code is spelled holds once the handle spells `pre_image_mismatch`.
- **The alternative, the tools reading both codes,** keeps the backend apart from its fake and gives `tools` a second meaning to carry. Not taken; `tools` stays 0.4.2 and unchanged.

## 7. Reading 9 (D-FIX.1-1)

**Left to REC.2** (ruling 1 for FIX.2, point 5).
- **An operator forbid has no git grammar.** It is an argv-pattern rule (REQ-SEC-213, REQ-SEC-214; ADR-130), matched by prefix on a decomposed command and anywhere behind opacity.
- **It misses `filter-branch` by other spellings already.** A forbid of `[["git"],["filter-branch"]]` passes `git -C . filter-branch`, `git --no-pager filter-branch`, every alias, and every value FIX.2's deliverable 2 reads, whatever the case of the later word.
- **Folding later words** would close one spelling. It would also deny what a program reads exactly: a forbid of `curl -o` would deny `curl -O f`, and `grep -i` would deny `grep -I`.
- **The floor holds the rewrite** whatever the forbid says. Its `git` rule reads git's grammar: FIX.1's subcommand fold (`floor.ts:323`), and FIX.2's aliases, values and later words.
- **So the reading matters only** where an operator lifts `floor/history-rewrite` and writes a forbid in its place. Whether forbids gain program-aware readings is REC.2's.

## 8. Landed assertions, fixtures and kits that read the changed checks (at b147a4ab)

- **`authority`:**
  - `test/floor.test.ts`:
    - the exec cases at :110–170 pass unchanged; `git -c alias.p=push p` (:117) still reads `floor/git-push/literal`, and the permits at :129–137 (`git status`, `git log --oneline`, `echo push`, `git commit -m x`, `git reset HEAD a.ts`) hold under the later-word reading, no later word naming a push or a rewrite;
    - the lift case at :233–249 asserts `git push` and `git rebase main` only;
  - FIX.1's `test/exec-case.test.ts`, AC4 (:79–109): its ten denied vectors (`git -c ALIAS.p=push p` at :91 among them) and its two permits (:96–98) pass unchanged;
  - `test/parser.test.ts` and its three fixture sets: `matchExecRules` is untouched (the forbid fixture's `git log -- push` permit, `parser-forbid.fixture.ts:53`, is a forbid reading, not the floor's);
  - `test/decide.test.ts` (:333–342, the floor-first form), `test/cases.ts` (:285, the floor probe of `PUSH`; the lift cases from :182), `test/census.test.ts` and `test/presets.test.ts` (:193–200, :253–258, :275–278);
  - `test/point.test.ts:221–227` reads the constant;
  - `test/operations.test.ts:272` is the one change, `@3` → `@4` (FIX.1 set `@3`);
  - `authority`'s kit, the floor and the parser's fixtures.
  - A search of every package's and `tooling`'s tests at b147a4ab for a `git` command with a later word naming a push, a rewrite, `ext::`, `alias.`, `GIT_CONFIG`, `--config-env`, an editor, `--upload-pack` or `foreach` finds only denied cases and the forbid fixture, so no landed permit moves.
- **`sandbox`:**
  - `test/macos/cases.ts`:
    - `readFile` at :232, :330, :352, :435 and :450, and `writeFile` at :413, each on a link-free path;
    - the diff write set at :619–637;
  - `test/macos/probe.test.ts` (:284–306, the diff write set and a resumed `readFile`);
  - FIX.1's `test/macos/case-variants.test.ts`:
    - its `list` leg over `<dir>/SRV` (:151–168) enters a case variant with no link, and the protected root is skipped by its key before any open;
    - its AC6 cases (:212–252) keep `not_found` for an absent file and a file under an absent directory (A6, A7), the decision first for a denied absent path, and `entry_unreachable` for a dangling leaf (A8) and a path through a file (A11);
  - FIX.1's `test/case-folding.test.ts`, over the fold;
  - `test/macos/surface.test.ts:62–77` changes (§ 6);
  - the sandbox kit (`test/kit.ts`) runs over fakes. No landed `sandbox` case but FIX.1's `list` leg calls the macOS handle's `list`.
  - **Moved and unread:** a path through a dangling parent link answers `entry_unreachable` (A10) where FIX.1's `not_found` answered (A9). No landed assertion reads it.
- **Through the real handle:**
  - `tooling/test/sdk-composed-containment.test.mjs`: T94n.8's strong cases read `verify`'s `protect.ts:131–165` (`list` with digests over regular oracle files, `kind === "file"`); the protected-set case (:376–428); T94n.8's leg as FIX.1 left it; FIX.1's AC7 (:1011–1077, n=95), whose writes to the protected set's variants are refused by the decision before any open, and whose new file is link-free;
  - `tooling/test/verify-protected.test.mjs` and `tooling/test/sdk-composed-macos.test.mjs`.
- **`tools` and `testkit`:**
  - `tools`' cases run over fakes; `testkit/test/fakes.test.ts:376–379` keeps its fake's `pre_image_mismatch` (:379);
  - `evals`' verifier keeps its `ABSENT` set of `not_found` and `entry_unreachable` (`verifier.ts:415`), so a path through a link reads absent there and fails its check.
- **`instructions`:** its landed scenarios (`test/cases.ts`) pass unchanged: the link cases (:274–322) refuse `path_escape` or `path_ambiguous` from the listing's `inside`, before any read, and the selection-to-read race (:349–374) swaps a file for a new inode, which the identity check still refuses. `test/surface.test.ts` reads the new test file's first line (:152–158) and the module's imports (:47–53).
- **`sdk`:** `test/live-safety.test.ts`' `TESTS` list runs :182–275; its last entry is `test/composed-strong-recovery.test.ts` (:274). AC8's file goes after it, an additive change.
- **The only literal decide versions** at b147a4ab: `authority/test/operations.test.ts:272`, the report's `api/index.api.json:683`, and `ledger`'s `drafts.fixture.ts:299` (`@1`). Every other test reads `monitorVersionRecord()`, `monitorVersionDigest()` or a stand-in.
- **The composition census** (T94k.3; ADR-323 decision 8; ADR-327) reads files through testkit's fakes (`sdk/test/census-world.ts:391–`), so it adds no entry and moves no cell. At T94n.8's gate it took 84.9 and 100.5 s under load up to 60. krn-221's member kits took 160.9 and 148.8 s (chain notes, T94n.8).

## 9. The size by file

Prices: a pure or handle case about 12 lines, a composed real case about 50, as FIX.1's. Round 1 priced 551 at the earlier prices. Review 1's findings 1 and 2 add 26: 12 in `floor.ts` (the value runs, 14 → 24, and 2 lines of comment for the trade) and 14 of AC2 vectors. Ruling 2's `instructions` deliverable adds 30.

| file | what | earlier | 2.1 times | 2.8 times |
|---|---|---|---|---|
| `authority` `src/floor.ts` | deliverable 1: `--config-env` 6, the environment's entries 10, the alias's rule 3; deliverable 2: the value runs (assignments, later words, `ext::` with its escapes) 24, their two readers 4, the limit 3; comments 10 | 60 | 126 | 168 |
| `authority` `src/point.ts` | the literal and its comment | 2 | 4 | 6 |
| `sandbox` `src/macos/backend.ts` | the flag 4; the open helper 10; `readFile` 5; `writeFile` 6; the pre-image 22; the code 1; the walk 38; `list` on it 14; `snapshot` on it 10; comments 12 | 122 | 256 | 342 |
| `instructions` `src/files.ts` | the flag and its platform test 3; the open 1; the header and `nodeFiles`' comment 2 | 6 | 13 | 17 |
| `authority` `test/git-config.test.ts` (new) | AC1 30, AC2 52, AC3 14, header and helpers 18 | 114 | 239 | 319 |
| `authority` `test/operations.test.ts` | :272 | 1 | 2 | 3 |
| `sandbox` `test/macos/handle-opens.test.ts` (new) | world and helpers 20; AC4 36; AC5 58 (exact bytes 12, the code 14, directory 6, FIFO 20, read-only 6); AC6 46 (the paced swap 22, the link entry 8, the root 8, the ordinary listing 8); the source guard 10 | 170 | 357 | 476 |
| `sandbox` `test/macos/surface.test.ts` | the pattern, the set, the new assertion | 5 | 11 | 14 |
| `sdk` `test/handle-pre-image.test.ts` (new) | the backend and its roots 14, the wrapped handle 8, the tools 6, the two cases 14, header 3 | 45 | 95 | 126 |
| `sdk` `test/live-safety.test.ts` | the `TESTS` entry | 1 | 2 | 3 |
| `instructions` `test/read-link.test.ts` (new) | the tree and its markers 6, the race's four steps 10, the control 4, the platform skip and header 3 | 23 | 48 | 64 |
| `tooling/test/sdk-composed-containment.test.mjs` | AC9: the setup 10, the five steps 15, the assertions 20, comments 10 | 55 | 116 | 154 |
| `authority`'s, `instructions`' and `sdk`'s `package.json` | the two versions and the peer range | 3 | 6 | 8 |
| **FIX.2** | | **607** | **1,275** | **1,700** |

Each 2.1-times and 2.8-times cell is rounded to the nearest line; the rows sum to 1,275 and 1,700, and the whole, multiplied once, is 1,274.7 and 1,699.6. Review 1 priced its findings at about 24 and the port at about 30, about 1,694 at 2.8 times (ruling 2 for FIX.2, point 2); this pricing gives the findings 26, with two comment lines for the trade.
- **The checkpoint:** the `src` first, `floor.ts`, `point.ts`, `backend.ts` and `instructions`' `files.ts`: 190 lines at the earlier prices, 399 at 2.1 times and 532 at 2.8 times (the rounded rows sum to 533).
- **The stop-past figure:** 1,750 × 190 / 607 ≈ 548.
- **At the landed ratios** (1.30 to 2.35 over the last ten inserts; T94n.8 at about 1.64; FIX.1 985 changed lines against about 523 at the earlier prices, about 1.88): about 1,426 at 2.35. The whole passes 1,750 only past about 2.88 times.
- **The named cut** (ruling 2 for FIX.2, point 2): `instructions`' port, `files.ts`, `read-link.test.ts` and its `package.json` line, 30 at the earlier prices, about 84 at 2.8 times. It moves out first on a PLAN-CHECK.
- **No split.** The whole is under 1,750 at 2.8 times. If one is ruled after the cut, the natural halves share no file:
  - **the floor's part:** `floor.ts`, `point.ts`, `git-config.test.ts`, :272 and the `authority` and `sdk` `package.json` lines, 179 at the earlier prices, about 501 at 2.8 times;
  - **the handle's part:** `backend.ts`, `handle-opens.test.ts`, `surface.test.ts`, the `sdk` case and its `TESTS` entry, and the real case, 398, about 1,114 at 2.8 times.

## 10. The validator

Round 1's run (on a fresh archive of e430e2f8) exited 0 with 103 warnings: the 97 accepted lines and the six FIX.2 `reqindex` lines, no `ledger` line. Review 1's run on the same base matched it.

The revision's run: `check-build-memory.sh` (agent-skills `build-memory`), tree mode, once, in the foreground, on a fresh `git archive` of b147a4ab32a5417eb57829b16b8c238cdc544e2d under the scratch directory, with `TMPDIR` and `GIT_CEILING_DIRECTORIES` set there, a `mktemp` shim first on `PATH`, and `--json` into the scratch directory, each flag its own word. Placed in the copy:
- the contract, as `docs/tickets/095n_FIX.2__handle-opens-and-git-config.md`;
- the chain row, directly after FIX.1's row (line 231), so row 232 is FIX.2's and row 233 is T95's (T94n.8a's planned row is not inserted at this base);
- the Plan extensions line, appended last after FIX.1's, with `<date>` 2026-12-08T22:01:45Z (2026-12-08 in the reviews path) and `<rounds>` 2;
- the PHASE LOG line, after FIX.1's `done` line (line 383), with `<date>` 2026-12-08, `<base>` b147a4a, `<rounds>` 2 and `<chainTip>` `stevenvitali/heniochos-spec1-fix-1`;
- the CURRENT STATE edit: `nextTicket: FIX.2` (line 19, from T95) and `updatedAt` 2026-12-08T22:01:45Z (line 37);
- ledger-lines § 5.1's four notes, each at the end of its row's status cell after `FIX.1: opened.`: D-FIX.1-1 (line 552), D-FIX.1-3, D-FIX.1-4 and D-FIX.1-5 (lines 554 to 556), with `<date>` 2026-12-08.

Not placed: § 5.2's flips and new rows, which FIX.2's worker places at its close, on a tree that holds ADR-361.

After the run, and not re-run (the rule is one run), the contract's § Notes was reworded in four places: the design points' lead and points 3 and 4 now name the rulings that settled them, and point 3's alternative reads as not taken. No heading, requirement id, row, ledger line or DEFERRALS note moved.

**Result:** exit 0, "no violations (104 warning(s))"; the JSON report (schema `build-memory-check/2`) has 0 violations and 104 warnings. Against `BUILD/tools/accepted-warnings.txt` (97 lines, every one seen, FIX.1's five among them), the seven lines not accepted are exactly ledger-lines § 6's seven `reqindex` lines on FIX.2's file (REQ-SEC-100 and REQ-SEC-104 → T61, REQ-SEC-211 → T30, REQ-SEC-214 → T29, REQ-SEC-500 → T46, REQ-KRN-428 → T69, REQ-KRN-703 → T53). No `ledger` line, and no other line.

## 11. The PHASE LOG line's size

ledger-lines § 3's line, UTF-8, newline excluded: 1,926 bytes with its placeholders as written; 1,948 as placed in § 10 (`<date>` 2026-12-08, `<base>` b147a4a, `<rounds>` 2, `<chainTip>` `stevenvitali/heniochos-spec1-fix-1`). The 2 KiB bound (2,048 bytes) holds.

## 12. Deviations

- **Round 1:** one `ls` of the main checkout's `packages/authority/dist` (it printed nothing), outside the START's read rule; nothing was read through it. The validator was moved to the background by the harness after 180 s; its output was read from files in the scratch directory, never from the task output file.
- **The revision:** none. Every repository read was a `git show`, `ls-tree` or `grep` at b147a4ab, one file at a time, plus the one `archive`; no probe ran; the validator ran once, in the foreground, and finished there.
- The scratch directory, its copies and the archive copy are deleted at the end.

## 13. `instructions`' port (ruling 2 for FIX.2, point 2)

- **Anchors at b147a4ab** (`packages/instructions/src/files.ts`): the module header :1–7 says the port never follows a link; `nodeFiles` :60–134, its doc comment :60 naming `O_NOFOLLOW`; `root` :63–72 resolves with `fs.promises.realpath` (native) and refuses a non-directory `root_ambiguous`; `list` :73–109 reads names with `readdir` and each entry with `lstat` by path, a link's `inside` from `realpath`; `read` :110–132 opens with `O_RDONLY | O_NOFOLLOW` (:111–114), refuses a failed open `source_changed`, "the selected file could not be opened as a regular file" (:115–119), and compares `dev:ino:size:mtimeNs` with the listed identity (:121–124).
- **The defect** (review 1's P1–P6, cited): the lexical form does not reach the port (P1, `fs.promises.realpath` resolves the link pair natively; P3, at rest the pair lists as links, which callers refuse before any read); a directory swapped for a link after its parent's listing does (P4, the listing then shows the outside `AGENTS.md` as a file with its own identity; P5, the `O_NOFOLLOW` read returns its bytes with a matching identity). P6: an `O_NOFOLLOW_ANY` open refuses it `ELOOP`.
- **The form:** on darwin `read`'s open takes `O_RDONLY | O_NOFOLLOW_ANY` (never with `O_NOFOLLOW`, A12); elsewhere it keeps `O_RDONLY | O_NOFOLLOW`. A failed open, `ELOOP` among them, is the landed `source_changed`. `root`, `list`, the identity check, the callers and `sdk`'s host (`src/defaults/host.ts:232`) are unchanged. The constant is a module `const`; the module still imports only `node:` built-ins, `contracts` and its own modules, as `test/surface.test.ts:47–53` requires, with no module-level `let` or collection (:56–62).
- **Its case** (AC10): a new `test/read-link.test.ts`, loading `./no-network.js` first (`test/surface.test.ts:152–158`), drives `nodeFiles()` through root, list, swap, list and read, and a control read. Off darwin the race leg is skipped by its own platform test. Mutant M9 (the read reverted to `O_NOFOLLOW`) fails its race leg.
- **Its version:** `instructions` 0.3.1 → 0.3.2 (`package.json:3`; `api/package.api.json:4`). Its report moves only `nodeFiles`' doc hash (`api/index.api.json:1411–1417`, the hash at :1416). `pnpm semver` fails only a recorded bump smaller than the one it sizes; a doc change sizes at most a patch, and 0.3.2 records a patch, so it passes. `sdk`'s `^0.3.0` (`packages/sdk/package.json:43`), its only ranged dependent, holds 0.3.2, so `sdk` does not move for it, and the lockfile's `link:../instructions` does not move.
- **What it leaves** (D-FIX.2-1, reading 12): another platform's race, where Node names no link-free flag; the listing's names and kinds, read by path, so a swapped directory lists the link target's names with no byte read through it on darwin; and the read's open without `O_NONBLOCK`, so a FIFO swapped in for a listed `AGENTS.md` holds the open, and the compile, until a writer opens it. With `O_NONBLOCK` the open would return and the identity check answer `source_changed`; the drafter leaves it to the coordinator (the contract's point for the coordinator 3). No FIFO probe of the port was run.
- **What it reaches today:** only files named `AGENTS.md`, read at the run's compile into the instructions the provider receives, and only by a box process alive at the compile (ADR-319).
