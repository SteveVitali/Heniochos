# @heniochos/authority

The authority part decides which effects a run may cause. This first slice is the pure core those
decisions rest on: the `heniochos/capability@2` vocabulary, the closed scope forms with the one
containment function that serves both matching and attenuation, and the exec decomposition grammar
that turns a command string into the commands a grant must cover. The one dependency is
`@heniochos/contracts`, and nothing here performs I/O. The policy document and the floor, the grant
table, `createAuthority` and `decide`, and the full docs page come with later slices.

This package contains no third-party proprietary material.

## The vocabulary

Requirements and grants are spelled in `CAPABILITY_VOCABULARY` (`heniochos/capability@2`), whose
sixteen kinds are `contracts`' `CAPABILITY_KINDS`. `admitCapabilityKind` admits a kind only as an
exact registered entry; an unknown kind, a namespace or a pattern is refused
`capability_kind_unknown`, which a decision records as a deny. `fromCapabilityV1` maps a
`capability@1` value: `exec.unsandboxed` becomes `exec` plus
`sandbox.weaken{mode:'none', placement:'exec'}`, and every shared kind maps unchanged.
`planAuthorityBinding` gives the run plan's authority member, so each run records the vocabulary id.

## Scopes and containment

`normalizeCapability` admits a capability only in its closed forms and returns its normal form:

| form | members | normal form | containment |
|---|---|---|---|
| path set | `include`, `except` | absolute and resolved (no `.` or `..`); sorted | exact: `dir/**` is the subtree with its root, `dir/*` one level, `except` removes |
| host set | `host:port`, `*.domain:port`, IP literals | lower case; canonical IP literals; port 1–65535 | equal, or under a wildcard at any depth, same port; an IP never under a wildcard |
| argv patterns | prefix tokens, alternatives per position, or `opaque` | alternatives sorted, patterns distinct | each inner pattern refines an outer one; `opaque` holds everything and lies only in `opaque` |
| tool and definition references | id, version range, optional digest | closed ranges: `*`, `x.y.z`, `^x.y.z`, `~x.y.z`, `>=a`, `>=a <b` | range inside range; a stated digest must match |
| enumerations and names | finite values | sets sorted | membership, subset; `network` and `pty` by authority order |
| numeric bounds | `maxCost`, `by` | non-negative decimal, trailing zeros removed | at most the bound |

`contains(outer, inner)` is true when every effect `inner` admits is one `outer` admits. It decides
a requirement against a grant and a child grant under its parent, so `attenuate(parent, child)`
refuses `attenuation_widens` whenever the child would hold more. It is total and decidable: any
input returns a boolean, and a value outside the closed forms is contained in nothing. Free text is
never a scope (`scope_free_text`: a command string where patterns belong, a version range in no
closed form); a regular-expression or attribute condition is C1 (`scope_condition_c1`); anything
else outside the forms is `scope_invalid`. `normalizeCommands` normalises an exec scope's
`commands` alone.

## Exec decomposition

`decomposeCommand` splits a command string, as `sh -c` would read it, into word-only simple
commands joined by `&&`, `||`, `;` or `|`. A word is literal text, with quote removal and backslash
escapes. Anything else is `opaque` with its cause: an unsupported construct (expansion,
substitution, subshell, redirection, heredoc, glob, brace, tilde, comment, background, a leading
assignment, a reserved word, negation, a newline, a control or format character), a parse error,
or a limit (`EXEC_LIMITS`). `decomposeArgv` takes an argv call word for word. `execCommands` gives
an exec requirement's `commands`, so `contains` matches a prefix grant only when every decomposed
command matches it. `EXEC_PARSER_VERSION` names the grammar.

`matchExecRules(decomposition, rules)` applies exec rules, each a set of commands with a verdict:

- a permit or ask rule matches only when every command matches one of its prefixes, and the most
  restrictive verdict over the commands wins (deny, then ask, then permit);
- an `opaque` decomposition matches only an `opaque` rule;
- a deny also sees through opacity. It matches the words `literalWords` extracts from an opaque
  script, and from a command whose first token is an interpreter or a wrapper (`indirectionOf`,
  `EXEC_INTERPRETERS`, `EXEC_WRAPPERS`), including each quoted script inside it. When extraction
  stops at `LITERAL_LIMITS`, a deny fails closed;
- a malformed rule refuses the match (`exec_rule_invalid`).

Matching is on exact tokens and never unwraps a wrapper or an interpreter's script. So `sh`,
`bash`, `env`, `xargs`, `sudo`, `python`, `node`, `npx` and their like are prefix-allowable only
by a rule that names them. `createExecMatcher({ rules })` binds a rule set once, refusing
`config_invalid` for a missing or malformed one.

The parser was admitted on three recorded fixture sets in `test/fixtures/`. The differential set
compares it with a reference shell tokenizer whose output was recorded as data; no shell ran. The
adversarial set covers quoting and escaping edge cases, and the forbid-through-opacity set covers
denies behind opacity. The LV-11 check `plat-229.parser-admission` requires all three to pass for
the built parser's version. `monitorVersionDigest` covers `MONITOR_VERSION_PARTS`: the vocabulary,
the containment rules and the parser, each by version. Changing any of them changes the monitor's
version.
