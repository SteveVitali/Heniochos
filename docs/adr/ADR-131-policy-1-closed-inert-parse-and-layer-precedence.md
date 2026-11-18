# ADR-131: `policy@1` as closed inert data, and its layer precedence

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T30
- **Requirement ids:** REQ-SEC-601, REQ-SEC-208 (shared decision SD-106; OQ-21 A)
- **Spec:** §8.1; §2.5 invariant 2; S3 §3.6 (S3:550–577), S3:1460; S7 §3.1–§3.4 (S7:169–273), S7:659

## Context

Policy is the data-only document `heniochos/policy@1`. S7 rejects executable configuration, interpolation, includes, merge keys, duplicate keys and unknown fields, and says policies name secret handles, never values. OQ-21 A settles that the compositions read the policy files and pass the data, and `authority`'s graph row gives it `contracts` only at C0 (`documents@C1`). S3's layer table fixes what each layer may do, but leaves open how a user layer relates to an absent operator layer, how a repository layer "lowers a mode", and what rejecting a widening layer does to the admission.

## Decision

- **Data in, no file read.** `parsePolicy(value)` takes an already-parsed value. `authority` adds no YAML parser and imports no Node module; YAML input reaches it through `documents-yaml` in the compositions.
- **The inertness walk runs first**, over the whole value, before any field is read. It refuses `policy_executable` (a function, symbol or bigint; a non-plain object; an accessor; a symbol key; an `EXECUTABLE_MEMBERS` name such as `<<`, `$ref`, `$include`, `import` or `hooks`), `policy_secret` (any string in which `contracts`' `findCredentials` finds a credential), `policy_interpolation` (`${`, `$NAME`, `$(`, `{{`, `%{`, `<%`) and `policy_too_large` (S7 §3.4's bounds: 4 096 entries a list, depth 32; a document is never truncated). Then the closed form: `policy_unknown_field` at every level and `policy_invalid`; scopes go through T29's `normalizeCapability`, keeping its codes. Every refusal carries its path.
- **Members.** `schema` (exactly `heniochos/policy@1`), `presets` (exact versioned ids, recorded; expansion is T56's), `defaults.unmatched`, `forbid`, `grants` (each with `mode`, optional `approvalClass` and `id`), `requests` (each with `required`), `approvals` and `floor.lift` (ADR-132).
- **Layers.** `resolvePolicy` takes `{layer, document}` inputs for operator, user, definition and repository, in that precedence whatever the input order. The run layer is `authority`'s own and is never an input (`layer_not_input`); any other source is `layer_unknown`.
  - A user grant must lie within an operator grant at the same or a stricter mode when an operator layer is given. With no operator layer, the user layer is the top grant layer.
  - A definition layer only requests: grants, presets, approvals or a floor change are a widening.
  - A repository layer only tightens: forbids; `ask` entries each contained in a granted permit (most-restrictive-wins makes them a mode lowering, and they keep the covering grant's issuer and origin); and a lowered unmatched default.
  - Any widening rejects that whole layer with `widening_layer` and the path, and the admission is refused (S3's `EnforceabilityIssue` reading: a non-empty issue list refuses admission).
- **Requests.** A covered request becomes a grant (origin `definition-request`, issuer `authority`) at the strictest mode of the request and its covering grants. An uncovered request is an `ask` grant in an interactive run; in an unattended run a required one refuses admission (`admission_denied`, "refused/denied, cause policy") and an optional one is dropped with its outcome.
- **Unmatched default.** Unstated, it is `ask`; a lower layer may only move it toward `deny`; the result degrades to `deny` without a channel or in an unattended run.

## Consequences

- REQ-SEC-601's four refusals are each typed and located, and T94/T95 parse files and pass data without `authority` touching the filesystem.
- A refused layer stops the admission rather than being dropped, so a repository's valid forbids are not silently lost alongside its widening.
- `approvals` are carried per layer for T56/T57; this ticket does not merge them.

## Alternatives considered

- **Validating against a committed `policy@1` JSON schema.** It would give generic issues, not the four typed causes with paths, and could not see accessors, live objects or credentials.
- **Dropping a widening layer and continuing.** It loses that layer's forbids and makes the outcome depend on which entry widened.
- **Requiring an operator layer for any user grant.** It makes `~/.heniochos/` unusable on a machine with no operator policy, with no safety gain: the floor binds either way, and only an operator layer can lift it.

## Revisit trigger

The C1 slice of REQ-SEC-208 (definition documents, K7), a C1 policy language, or T56's preset expansion needs a member this closed form lacks.
