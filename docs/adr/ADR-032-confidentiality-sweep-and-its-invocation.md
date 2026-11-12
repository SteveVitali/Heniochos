# ADR-032: The build's confidentiality sweep replaces the interim tools, and how a build worktree invokes it

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T4
- **Requirement ids:** REQ-SCOPE-103, REQ-SCOPE-102 (with SD-007, SD-008 and SD-009); consumes SD-002, SD-003 and SD-173 (T1)
- **Spec:** §13.7 REQ-SCOPE-102 and -103; §13.5; §3.4 (LV-11 on the operator's local runner); hand-off §4.5 item 2 and §4.7; manifest operating rule 1; DECISIONS, Q-23 2026-11-12 build rulings on T1, item 1

## Context

Manifest operating rule 1 runs the program's `confidentiality-sweep.sh` and `secrets-sweep.mjs` before every commit and push, "until the build's own REQ-SCOPE-103 and REQ-SCOPE-107 checks land, which then replace them under the same rule". REQ-SCOPE-103 widens the surfaces to every artifact kind REQ-SCOPE-102 claims. The sweep must never become a hosted-CI job, and the operator's lockfile ruling carries forward.

## Decision

**The sweep** is `tooling/sweeps/confidentiality.mjs` (`pnpm sweep:confidentiality`).
- **Surfaces.**
  - Contents and paths of tracked and untracked-but-not-ignored files.
  - Tracked archive members, recognised by their bytes and expanded in memory (gzip, tar, zip; nested to three levels; bounded).
  - Every commit message on every ref, remote-tracking refs included.
  - For a merge commit, its message and the lines its own resolution adds (`git show --cc`). That covers a merge made locally and one the host wrote and a fetch brought in.
  - Ref names and annotated-tag messages.
  - The staged diff, in pre-commit mode.
  - `local-only-docs` never tracked and never in history.
- **The lockfile rule.** In lockfiles only (`pnpm-lock.yaml`, `package-lock.json`, `npm-shrinkwrap.json`, `yarn.lock`, `Cargo.lock`, at any depth or inside an archive), a hit lying wholly inside an integrity or checksum hash value is ignored. Those values are `sha1-`, `sha256-`, `sha384-` and `sha512-` base64, and quoted or `#`-prefixed hex of 40–128 characters. A hit that reaches outside one counts, and every other file and surface is fully swept.
- **Locations only (SD-173).** A finding is `REQ-SCOPE-103 term-in-<surface>` with a path or locator, line and column. The surface is in the code, so ADR-008's format needs no new field.
  - The locators are `commit:<sha>`, `tag:<sha>`, `refs#<n>`, `<archive>!<member>`, `stdin` and `packed`.
  - A path, member or tarball name that itself holds a term is reported by position, as `paths#<n>` or `<archive>!#<k>`. For `paths#<n>`, n is the line of `git ls-files --cached --others --exclude-standard`.
  - A ref is reported by its line in `git for-each-ref --format='%(refname)'`.
- **The same run** also applies the digest check (ADR-030) and the hosted-CI check below.
- **Exit codes.** 0 clean, 1 findings, 2 setup or error (never a pass).

**The commands.** `<primary checkout>` is today `/Users/stevenvitali/Heniochos`, and `<n>` is the floor the operator declares (ADR-029).

| when | command (from the build worktree root) |
|---|---|
| before a commit | `CONF_TERMS="<primary checkout>/local-only-docs/confidentiality-terms.txt" CONF_TERMS_FLOOR=<n> node tooling/sweeps/confidentiality.mjs --staged` and `node --env-file=<primary checkout>/.env tooling/sweeps/secrets.mjs --staged` |
| before a push | the same two without `--staged` |
| before posting a PR title, body, review comment or release notes | the same environment, `node tooling/sweeps/confidentiality.mjs --stdin < <saved text>` |
| before any publish | the same environment, `node tooling/sweeps/confidentiality.mjs --pack <tarball>…` |
| LV-11, on the operator's local runner | the same environment, plus `CONF_CORPUS=<corpus>` at GATE-LIVE-1: `node --env-file=<primary checkout>/.env tooling/lv11/run.mjs …` |

**LV-11 registrations** (T1's entry point):
- `scope-103.confidentiality-sweep`: the pre-push surfaces and the composed build's packed tarballs.
- `scope-103.not-hosted`.
- `arch-1504.term-list-digest`.
- `scope-104.overlap-scan` (ADR-033).
- `scope-107.secret-scan` (ADR-031).

The checks that need operator inputs fail closed without them, with a coded setup finding. The record then shows `fail` with that code, which T106 and T121 read as a check that could not run (`live-legs.csv`:12, hold).

**Never hosted.** `tooling/sweeps/hosted-ci.mjs` (`scope-103.not-hosted`) fails on a hosted-CI configuration line that invokes the sweep, the overlap or digest check, the interim sweep, LV-11, `CONF_TERMS`, `CONF_CORPUS` or the term-list path. A root `package.json` script that does any of those counts too, transitively. The configurations covered are `.github/workflows`, GitLab, CircleCI, Azure, Bitbucket, Travis and Buildkite. A self-hosted runner's workflow is still a hosted-CI configuration. The secret scan alone may run in hosted CI (REQ-SCOPE-107 "runs locally and in CI").

## Consequences

- **The switch-over.** The coordinator amends operating rule 1 to name these commands when this ticket lands (hand-off §4.5 item 2; contract § Out of scope). Until then the interim tools stay the rule, and both were run before each of this ticket's commits.
- **In a build context.** `pnpm lv11` reports `scope-104.overlap-scan` failing closed (`corpus-not-supplied`), since a build context never has the corpus. `scope-103.confidentiality-sweep` and `arch-1504.term-list-digest` fail closed too, unless the term-list variables are supplied. Those failures are the inputs' absence, not findings.
- **Scope.** Commit author identities and historical file contents are outside the term sweep. The spec's surfaces are the current contents, paths, messages and refs.

## Alternatives considered

- A `hold` status in the LV-11 record for checks without their inputs: it would change T1's SD-002 record, whose revisit trigger is T106's.
- An environment guard that refuses to run under a hosted-CI variable: it would also refuse a self-hosted local runner. The static check covers the configuration itself.
- Reporting a ref or path hit by name, as the interim tool did: the name is the matched text.

## Revisit trigger

T106 or T121 needs a hold status distinct from fail; a host-written surface appears that the sweep cannot read locally; or the operator rules a new surface into REQ-SCOPE-102.
