# ADR-178: The credential path lists as data, and their one matcher

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T46
- **Requirement ids:** none indexed (shared decision SD-093; read by REQ-SEC-100, REQ-SEC-238, REQ-SEC-518)
- **Spec:** Appendix D.2 (credential path lists, O3, FND-O2-078); §3.4.1 (the LV-03 credential-read probe); ADR-061 (`SandboxProfile.fs.forbid` names the lists)

## Context

Appendix D.2 makes `heniochos/credential-stores@1` and `heniochos/credential-files@1` normative read forbids in every profile. T11's `SandboxProfile` names them (`fs.forbid`), and each backend expands them. The stores list also names "the Heniochos custody, keystore and secrets directories", whose paths each composition chooses (T32's custody root, for one). T61 renders the lists into the macOS profile, and LV-03 probes them.

## Decision

- **The lists.** `CREDENTIAL_PATH_LISTS` holds both lists, frozen, keyed by the ids `contracts` reserves (`CREDENTIAL_LISTS`), and spelled exactly as Appendix D.2 spells them.
  - The stores list is rooted at the home directory, plus a `heniochos` member naming `custody`, `keystore` and `secrets`.
  - The files list is rooted at the workspace.
  - A test holds the data equal to the spec's lines.
- **The matcher.** `matchesCredentialList(list, path, roots)` is the one reading of the patterns:
  - a leading `**/` matches any directories;
  - a trailing `/**` matches the directory itself and everything below it;
  - `*` stays within one segment.
  - A store pattern reads an absolute path against `roots.home`, and the Heniochos directories against their configured paths, as subtrees. A store root that is not given matches nothing.
  - Matching ignores case, so a case-insensitive filesystem cannot reach a store by another spelling. On a case-sensitive one, that is a tighter forbid.
  - The path, and each configured root, is read after empty and `.` segments are dropped and each `..` is resolved, never above the root; a workspace path also loses a leading `/`. So `a//.env`, `src/../.env` or `~/projects/../.ssh/id_rsa` cannot escape a pattern by its spelling. Symbolic links are the backend's to resolve.
- **The core applies the files list itself.** In every profile, the handle refuses `readFile` and `writeFile` of a workspace path under `heniochos/credential-files@1` (`credential_path_forbidden`), and lists such a file without its digest. The stores sit outside the workspace, so no handle path reaches them. Enforcing them for commands is the backend's profile rendering (T61, T108). `narrowProfile` puts both lists in every admitted profile's `fs.forbid`.

## Consequences

- T61 and T108 expand the lists from this data, and LV-03's probe reads one path from each.
- The data matches the places T3's fake credentials go (`.env`, `.npmrc`, `*.pem`, `id_*`, `~/.aws/**`): a test builds each value with `fakeCredential`, finds it with T3's patterns, and checks that its path falls under the right list.

## Alternatives considered

- **The lists as patterns inside `contracts`.** `contracts` reserves the ids. Expanding them is the sandbox's job, and adding them to `contracts` would bump it.
- **A glob library.** It adds a dependency for three tokens, and its own reading could differ from the backends'.
- **Case-sensitive matching.** The named host's filesystem is case-insensitive by default.

## Revisit trigger

- A new list revision (`@2`), or a backend that cannot express a pattern.
- The custody, keystore or secrets directories gaining a fixed location.
