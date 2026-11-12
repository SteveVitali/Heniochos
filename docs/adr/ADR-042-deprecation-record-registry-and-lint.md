# ADR-042: The deprecation record, its generated registry and its lint

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T6
- **Requirement ids:** REQ-DX-163 (shared decision SD-156)
- **Spec:** §12.6 REQ-DX-163; U1 V4 and §6.4 (U1:879–947); ADR-019 (T2's warn-once emitter), ADR-020 (the code grammar)

## Context

Every deprecation carries four things:
- a since-version;
- a removal date at least six months after the deprecating release;
- a replacement;
- a `HENIOCHOS_DEP_*` code.

It warns once per process and is listed in a generated registry. It is removed only in a major released on or after its date. A lint fails on a missing field or a past-due symbol. No package has released yet, so the deprecating release's date is often unknown.

## Decision

- **The record.** It is a JSDoc tag in product source: `@deprecated since <semver> removal <YYYY-MM-DD> use <replacement> code HENIOCHOS_DEP_<nnnn>`. The fields may come in any order, and `use` may span several words (`tooling/api/deprecations.mjs` `parseDeprecation`).
- **The registry.** Each product package has `api/deprecations.json`, generated with its API reports (ADR-040), sorted by code and gated for drift. Each entry gives code, symbol (`Class.member` for members), since, removal and use. It is packed with the package.
- **The lint (`dx-163.deprecations`).** It fails on:
  - `deprecation-<field>-missing` and `-invalid`, for each field (the code against T2's grammar, read from the built `contracts`);
  - `deprecation-window-short`: the removal date is earlier than six calendar months after the deprecating release, with the day clamped to the month's end. That release's date is the one the package's `api/policy.json` `releases` records for `since`. While none is recorded, it is today, because the release can be no earlier than that;
  - `deprecation-past-due`: today, in UTC, is after the removal date and the symbol is still present;
  - `deprecation-code-duplicate`;
  - `deprecation-not-emitted`: a deprecated function, method, arrow constant or class whose body does not call `emitDeprecation("<its code>", …)`. That is T2's emitter, which warns once per process.
- **Removal.** The classifier (ADR-040) fails removing a deprecated export before its removal date, at any version. The bump gate sizes a removal as a major, which in 0.x means the minor position.

## Consequences

- The release process records each release's date in `releases` (T112). Until then the window is measured from today, so an unreleased deprecation's removal date has to move when its release slips.
- Deprecated types and interfaces have no runtime. They are listed and linted, but they emit nothing.

## Alternatives considered

- A fifth tag field for the deprecating release's date: U1 V4 fixes four fields.
- Measuring the window from the commit that added the tag: that needs history, and a release can come long after the commit.

## Revisit trigger

T112's release evidence writes release dates, or a deprecation crosses a runtime that lacks `process.emitWarning`.
