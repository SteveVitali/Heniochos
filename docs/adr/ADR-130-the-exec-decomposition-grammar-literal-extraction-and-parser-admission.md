# ADR-130: The exec decomposition grammar, literal extraction, the interpreter list and parser admission (SD-105)

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T29
- **Requirement ids:** REQ-SEC-213, REQ-SEC-214, REQ-PLAT-228, REQ-PLAT-229 (shared decision SD-105)
- **Spec:** §8.1 (REQ-SEC-213, -214), §13.2 (REQ-PLAT-228, -229); §3.4.2 (Amendment 1, INJ-03c); S3 F4 and §4.6 (the anchors S3:1477–1478); L3 F6 (the anchors L3:500–501); the manifest's gap MAP-AUTH R5

## Context

An `exec` requirement must decompose a command string into word-only simple commands joined by `&&`, `||`, `;` or `|`, and class anything else `opaque` (REQ-SEC-213). It must fail opaque on unsupported constructs, errors and limits, and require every literal command plus explicit wrapper and interpreter grants (REQ-PLAT-228). Floor and forbid rules must see through opacity, interpreter and wrapper first tokens must never be prefix-allowable without a naming grant, and the parser's version is part of `monitorVersion` (REQ-SEC-214). Differential, adversarial and forbid-through-opacity fixtures must pass before the parser's production use (REQ-PLAT-229). L3 F6 measured two third-party parsers, but no authority satellite exists in `package-graph.csv`. So the parser is pure TypeScript in the core part (MAP-AUTH R5), with no third-party dependency.

## Decision

1. **The grammar** (`decomposeCommand`, `EXEC_PARSER_VERSION` = `heniochos/exec-parser@1`). It models a string as `sh -c` and `bash -c` read it.
   - **Words.** A word is literal text: single quotes literal, double quotes with `\"` and `\\` escapes, and a backslash escaping any next character outside quotes. Words are separated by spaces and tabs.
   - **Joiners.** `&&`, `||`, `;` and `|` separate commands, with or without surrounding space.
   - **Opaque, unsupported:** `$` in any form, a backquote, `(` and `)`, `<` and `>` (heredocs included), `*`, `?`, `[`, `{` and `}`, a leading `~` or one after `=` or `:`, a leading `#`, `!`, `&` alone, `|&`, `;;` and `;&`, an assignment or reserved word in command position, a trailing `;`, `\$` or `` \` `` inside double quotes, and an empty word. So are a newline, any other control character, and format or non-space separator characters (bidirectional overrides, zero-width spaces, NBSP).
   - **Opaque, error:** an unterminated quote, a trailing backslash, an empty command, empty input.
   - **Opaque, limit:** past 16 384 characters, 1 024 words, 64 commands or a 4 096-character word, so that every word fits an argv pattern token.
   - **Argv.** An argv call is one command, word for word (`decomposeArgv`), and `execCommands` gives each command as its exact pattern.
   - **Deviation from S3 §4.6.** S3 lets a redirection to `/dev/null` stay decomposed. This grammar classes every redirection opaque, as REQ-SEC-213's "word-only" and the contract's AC3 say. A conservative choice only adds opacity.
2. **Rules** (`matchExecRules`; `createExecMatcher` binds a rule set once and refuses `config_invalid`). An exec rule is `{ commands, verdict }`, with the verdict `permit`, `ask` or `deny`. The spec's "mode" is the verdict; the glossary reserves "permission mode".
   - A permit or ask rule matches only when every decomposed command matches one of its prefix patterns, and the most restrictive verdict over the commands wins, whatever the rule order.
   - An `opaque` decomposition matches only an `opaque` rule. An `opaque` rule matches any command.
   - A malformed rule refuses the whole match (`exec_rule_invalid`); it is never skipped.
3. **Denies see through opacity** (`literalWords`). A deny pattern matches in three places:
   - a decomposed command, by prefix;
   - the literal words of an opaque script, at any word;
   - a command whose first token is an interpreter or a wrapper, at any word of the command and of each argument read as a script.

   Extraction is lenient. It splits runs at operators, brackets, commas and newlines, and splits words at whitespace and `$`. It removes quotes and descends into every quoted string as a script of its own, to a depth of four. When extraction stops at a limit (1 MiB, 65 536 words or that depth) and a deny pattern exists, the match fails closed to deny. A permit never relies on extraction.
4. **Interpreters and wrappers** (`EXEC_INTERPRETERS`, `EXEC_WRAPPERS`, `indirectionOf`).
   - The interpreters are the shells (`sh`, `bash`, `zsh`, `dash`, `ksh`, `mksh`, `fish`, `csh`, `tcsh`, `pwsh`), the script runtimes (`python`, `pypy`, `node`, `deno`, `bun`, `perl`, `ruby`, `php`, `lua`, `tclsh`, `osascript`, the `awk` family), and `eval`, `source` and `.`.
   - The wrappers are `env`, `sudo`, `doas`, `su`, `xargs`, `exec`, `nohup`, `nice`, `ionice`, `timeout`, `time`, `command`, `builtin`, `stdbuf`, `chroot`, `setsid`, `unshare`, `nsenter`, `flock`, `watch`, `strace`, `ltrace`, `find`, `parallel`, `ssh`, and the package runners `npx`, `pnpx`, `bunx`, `uvx` and `pipx`.
   - A token is recognised by its base name with any version suffix, so `/usr/bin/python3.12` is `python`. Matching is on exact tokens and never unwraps. So such a first token is prefix-allowable only by a rule naming that token exactly: a rule naming `sh` does not name `/bin/sh`.
5. **The monitor version.** `MONITOR_VERSION_PARTS` holds the vocabulary, the containment rules (ADR-129) and the parser, each by version, and `monitorVersionDigest` hashes them. The `monitorVersion` record that decisions carry is T55's (SD-114), and it includes these parts.
6. **Parser admission** (REQ-PLAT-229). Three fixture sets are TypeScript data modules in `packages/authority/test/fixtures/`, recorded for `heniochos/exec-parser@1`.
   - **Recording.** Nothing was executed. The reference tokenizer is Python 3.15.2's `shlex` (`posix=True`, `punctuation_chars=True`, `whitespace_split`, no commenters), reading the inputs from a file. The syntax check is GNU bash 3.2.57(1)-release's `bash -n`, over a file holding each input, under an empty environment: it parses and runs nothing. The recorder script is quoted in the fixture header.
   - **The differential set** (97 cases). Each case is hand-labelled. Wherever the parser decomposes, its words and joiners equal the reference tokens, and the input parses as bash.
   - **The adversarial set** (77 quoting and escaping edge cases). Each is hand-labelled, with the reference recorded beside it.
   - **The forbid-through-opacity set** (34 cases). These are denies behind opacity, interpreters and wrappers, with controls the deny must not touch.
   - **The gate.** The sets run as the authority kit's cases. The LV-11 check `plat-229.parser-admission` requires them, and the REQ-PLAT-228 cases, to pass for the built parser's version. A new parser version is admitted only by fixtures recorded for it.

## Consequences

- A decomposition records its parser version, and so does `monitorVersion`. A grammar change is `@2`, with new fixtures and a new admission.
- Prefix rules are a convenience for deciding when to ask, never a boundary: the sandbox is the boundary for anything `exec` runs (S3 F4's counter-evidence). Literal extraction finds literal words only. A command computed at run time (`$x push`, `git $(echo push)`) is opaque and matches only an `opaque` rule, and only the sandbox confines it.
- The extraction is deliberately over-inclusive. An opaque script that merely mentions a floor phrase is denied, which costs only an approval, never authority.
- Other shells' grammars (zsh's `=cmd`, fish) are not modelled. A tool that runs one must still class through this grammar, and so its prefix rules are at most as permissive as bash's.

## Alternatives considered

- **unbash or tree-sitter-bash behind an injected seam** (L3 F6). Rejected for C0: no authority satellite exists in the package graph, and a core part takes no third-party parser.
- **Unwrapping `env`, `sudo` or `sh -c` to match the inner command against permits.** Rejected: it would make an interpreter prefix-allowable by a grant that does not name it (REQ-SEC-214).
- **Classing every interpreter or wrapper command opaque.** Rejected: REQ-SEC-214 allows them under a grant that names them, so they stay word-only commands that need such a grant.
- **Executing the inputs in a shell to record the reference.** Rejected: some inputs are destructive by design, and the contract records the reference as fixtures with no shell executed.

## Revisit trigger

- T54's shell tool or T102's LV-03 run finds a command class that the grammar makes opaque but users need decomposed, or the reverse.
- An authority parser satellite is added to the package graph.
- T30's floor@1 needs forbid patterns that literal extraction cannot express.
