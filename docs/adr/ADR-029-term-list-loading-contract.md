# ADR-029: The term-list loading contract

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T4
- **Requirement ids:** REQ-SCOPE-103 (shared decision SD-007; OQ-16 A; gaps MAP-PLAT G6 and G15)
- **Spec:** §13.7 REQ-SCOPE-103 and REQ-ARCH-1504; §13.5 (the confidentiality bullet); hand-off §4.5 items 2–4; FND-O2-125, FND-O2-129

## Context

Every confidentiality check reads a gitignored term list that a build context must never open, copy, hash into a record or replace with a placeholder. A build worktree has no list of its own (FND-O2-125). The interim sweep copied the list into a temporary file (FND-O2-129) and accepted any non-empty list. OQ-16 A has the operator supply the term count and the corpus path through the environment.

## Decision

`tooling/sweeps/terms.mjs`, `loadTerms({ root, env })`:
- **Where.** `CONF_TERMS` holds one or more absolute paths separated by `:`. In a build worktree that is the primary checkout's list. Without `CONF_TERMS`, the default is `local-only-docs/confidentiality-terms.txt` under the checkout being swept. A relative `CONF_TERMS` entry is refused.
- **How.** Each list is read once into the sweep process's memory. It is never copied to a file, a temporary file or an output.
- **What a term is.** A line that is not blank and does not start with `#`, trimmed. The count is the interim sweep's count of such lines. A term matches literally and case-insensitively, anywhere in a text, overlapping hits included. The interim sweep read lines as basic regular expressions, so a list of plain terms matches the same way.
- **The floor.** `CONF_TERMS_FLOOR` is the operator's declared minimum, a positive integer, and it is required.
- **Failing closed.** The load fails, and the sweep exits 2 (never a pass), with one coded finding: `SD-007 term-list-path-not-absolute | term-list-unreadable | term-list-empty | term-floor-undeclared | term-floor-invalid | term-count-below-floor`. A list is named by its position (`CONF_TERMS#2`), never by its path.
- **What is never written.** A term, a list's path, its byte length or its digest never reaches any output or file. Outputs may state the term count and the floor, which Q-60 allows. Each list's SHA-256 is computed in memory only for the REQ-ARCH-1504 check (ADR-030) and never leaves the process.

## Consequences

- A build context runs the sweep with `CONF_TERMS` set to the primary checkout's list and the floor the operator gives. It never sees the list.
- The LV-11 checks that read the list fail closed in a context that has not supplied both variables (ADR-032).

## Alternatives considered

- An optional floor that defaults to one term: a placeholder list would pass, the failure FND-O2-125 names.
- Regular-expression terms, as the interim tool read them: a term with a metacharacter would match more than itself, and a build tool cannot review a list it never opens.
- Auto-discovering the primary checkout's list from a linked worktree: any test or LV-11 run in a build context would read the real list without anyone naming it.

## Revisit trigger

The operator changes the list's format (for example, regular-expression terms or several named lists), or wants the floor recorded somewhere other than the environment.
