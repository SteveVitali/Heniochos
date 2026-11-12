# ADR-039: The glossary lint's target set

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T5
- **Requirement ids:** REQ-ARCH-109, REQ-POS-521 (gap MAP-F G-3)
- **Spec:** A3 §7.2 ("normative text means requirement sentences, contract definitions and spec section bodies"); REQ-ARCH-109's LV-11 hook (bound to the composed run's build and stores, SR-03); `o4r1-lint-baseline.csv`

## Context

REQ-ARCH-109's binding check in round 1 is the LV-11 CI gate. Gap MAP-F G-3 leaves the target set to this ticket: product docs and public identifiers. The ratified spec was linted by O4, and O4r1 fixed or baselined its hits. It is frozen, so the build adds new normative text only in the parts it ships.

## Decision

The target set is every workspace package that is a `package-graph.csv` row (a product package):
- **Product docs.** Its Markdown files outside `test/` and `fixtures/` directories, read as prose: code blocks, code spans, link targets, URLs and comments are blanked. Also its `package.json` description.
- **Public identifiers.** Its package name and export-map subpaths, the names each export-map entry module exports, and every schema id under `schemas/`. Each is split into words (`AuthSession` reads as `Auth Session`).
- **Not in the set:**
  - the spec and the design notes, which are ratified, linted by O4 and amended only by protocol;
  - the adopted registry spellings, which are normative by reference, X1 having ruled on names such as `server.session.*`;
  - members inside adopted X1 shapes;
  - build tooling, the package template, spikes and tests.
- **The baseline.** `o4r1-lint-baseline.csv` is the committed baseline. Its entries pass wherever their line appears in the target set. A test proves that each entry's spec line fails without the baseline and passes with it.

## Consequences

- The set grows with the build: each new part's docs and exports are linted from its first commit.
- Declaration comments are not yet in the set. The docs site that renders them adds them.

## Alternatives considered

- Linting the spec as well. Rejected: the spec is frozen, O4 recorded its candidate forms without ruling on them, and a build check cannot amend it.
- Linting all product source comments. Rejected: internal comments are not product docs, and the docs site defines what is published.

## Revisit trigger

A docs site or API reference renders declaration comments or other text, a non-package product surface (CLI help, a web UI) ships, or the spec is amended.
