# ADR-031: The build secret scan and the provided: yes/no record rule

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T4
- **Requirement ids:** REQ-SCOPE-107 (shared decision SD-009; consumes SD-175; gap MAP-PLAT G7)
- **Spec:** §13.7 REQ-SCOPE-107; §13.5 (credentials never enter tracked files or logs, OL-080); hand-off §4.7

## Context

No credential value may appear in any tracked file or commit. The program's interim `secrets-sweep.mjs` searched committable files with its own eight patterns plus the literal values of the `.env.example` names. It skipped commit messages and history, and it skipped any file named `.env` even when one was committable. T3 made one credential-pattern set for every consumer (ADR-027).

## Decision

`tooling/sweeps/secrets.mjs`:
- **Patterns.** T3's `credentialPatterns` and `findCredentials`, imported from this checkout's built `contracts`. If they are not built, the scan fails closed with `SD-009 patterns-not-built` (exit 2).
- **Surfaces.**
  - Tracked and untracked-but-not-ignored files, and the members of any archive among them.
  - Every commit message on every ref.
  - Every blob reachable from a ref, in pre-push mode and on LV-11. Lazy fetching is off, so a missing object (a partial clone's) is never fetched: the scan fails closed (exit 2).
  - The staged diff, in pre-commit mode (`--staged`).
- **Literal values.** When the environment supplies one (`node --env-file=<primary checkout>/.env`), the value of each name `.env.example` declares is searched for literally (8 characters or more), as the interim tool did.
- **Two structural checks.** `env-file-committable`: a `.env` or `.env.*` file (`.env.example` aside) that a commit could carry. `record-not-provided-form`: in the build's records (`docs/build/`, `docs/adr/`, `docs/tickets/DEFERRALS.md`), a credential name followed by `=` or `:` carries only `provided: yes` or `provided: no`.
- **The record rule in the scan's own report.** Each credential name is listed with `provided: yes|no`, in the CLI and in LV-11's details. A value is never printed, logged or passed as an argument.
- **Findings.** `REQ-SCOPE-107 credential.<pattern id>` or `credential-value.<name>`, located by path (or `commit:<sha>`, `blob:<sha>`, `<archive>!<member>`), line and column.

## Consequences

- The real tree was clean on every surface, 3,696 history blobs included.
- The interim sweep stays the pre-commit rule until the coordinator switches the operating rules (gap G7).
- Each runtime redaction or refusal site (T27, T33, T52, T60, T61) uses the same pattern set, so the build scan and the product agree on what a credential looks like.

## Alternatives considered

- Keeping the interim tool's own list: two pattern sets would drift (MAP-F G-2).
- Reading `.env` directly: the scan would then hold every secret in memory even when no value check was asked for. `--env-file` keeps that the operator's choice.

## Revisit trigger

T3's pattern set gains a version, a credential needs a keyed-fingerprint search (T60), or the build adds a record directory outside the three named.
