# ADR-368: The reference agent's policy files through `sdk`'s reader (the OQ-21 answer)

- **Status:** Accepted
- **Date:** 2026-12-09
- **Ticket:** T95
- **Requirement ids:** REQ-DX-300 (spec :4097), stamped whole at this ticket with ADR-367; this ADR records its policy-file part (deliverable 7, AC7).
- **Spec:** OQ-21 (the manifest's open-question record: which component reads the operator and user policy files, MAP-AUTH G3; answered A, no spec change); SD-200 (the compositions' policy-file reader, owned by T94, built by T94a). Cites, never amends: ADR-298 (the reader), ADR-299 (the host port), ADR-367 (the entry).
- **Consumers:** T95a to T95c and T96, which start the reference engine through `createReferenceEngine` and so read the same files; T101 at GATE-LIVE-0 and T121 at GATE-LIVE-1, which run REQ-DX-300's LV-01 leg (D-T95-2); REC.2, for the readings in decision 4.

## Context

OQ-21 asked which component reads the operator and user policy files that `authority`'s `createAuthority` layers under T30's precedence. Its answer A gave the compositions one reader, SD-200, owned by T94 and landed by T94a (ADR-298): `sdk`'s `readPolicyFiles(files, deps, options)` reads only the absolute paths its caller passes, parses JSON itself and YAML through an injected parse seam, and answers `policy@1` layers or a typed refusal at a path that starts with the file's layer. T95's contract (deliverable 7, AC7, its note of 2026-11-29) has the reference agent supply the operator and user files' paths and the `documents-yaml` parser, and build no reader of its own. Coordinator ruling 1 for T95 (ADR-367's Context) keeps deliverable 7 here.

## Decision

1. **The paths.** `createReferenceEngine` takes the installation's layout from the host port: `deployment.defaultLayout(host.facts())`, then `compositionRoots(layout, home).policyFiles`. That gives the operator file at `<home>/.heniochos/trust/policy.json` and the user file at `<home>/.heniochos/policy.json`, in that order. A host with no C0 layout is refused with the layout's own code (`target_unsupported`). The entry resolves no path of its own and reads no environment.
2. **The reader.** It calls `readPolicyFiles(roots.policyFiles, { yaml })`, imported from `sdk`, where `yaml` is the bindings' parse seam, by default `documentsYaml.createYamlParser(documentsYaml.YAML_DEFAULTS)`. The layout's two files are `.json`, which the reader parses itself, so the seam is handed over but not called at these paths. A file that does not exist is no layer. Any refusal is answered unchanged, before any composition is built: `policy_invalid` for text that is not JSON or not UTF-8, or for data that is not `policy@1` (for example `["operator", "schema"]`), and the reader's other codes, each at a path whose first member is the layer.
3. **Into `createAuthority`.** The reader's layers become `LiveRuns.authority.policies`, which the composition hands to each composed run's `createAuthority`. Beside them go the installation's protected roots from the same `compositionRoots`: custody (`<home>/.heniochos/custody/root`), keystore (`<home>/.heniochos/keys`) and secrets (`<home>/.heniochos/secrets`). Each is marked backup-excluded with the exclusion `unobserved`, since the reference agent observes no platform exclusion, and the protected-root schema has that stated, never assumed. T30's precedence holds over this configuration, as `test/policy.test.ts` shows on `createAuthority` and `admit`:
   - an operator forbid prevails over a user grant;
   - a user grant within the operator's grants resolves with origin `user-policy`;
   - a user grant beyond them is refused `widening_layer` at `admit` (cause `definition_invalid`);
   - with the operator file absent, the same user grant is admitted.

   A composition started with both files holds the same two layers.
4. **No second reader.** The package's source imports no built-in and calls no file read or parse. The import scan (`test/scan.test.ts`) fails a mutant that reads a file, parses JSON or calls a YAML seam's `parse`, and asserts the one `readPolicyFiles(roots.policyFiles, …)` call. Two readings for REC.2:
   - the files are read once, when the engine is created, so a change to either file takes effect at the next start;
   - the secrets root is protected although no C0 run writes it, because `compositionRoots` names it.

## Consequences

- The reference agent and `sdk`'s compositions read the same files the same way, and one reader holds the refusal codes and the size cap (ADR-298).
- A malformed policy file stops the reference engine before custody starts, so nothing runs under a partial policy.
- The YAML seam is supplied but unused while the layout names `.json` files. A layout that named a YAML file would use it with no change here.
- Policy changes need a restart of the reference engine.

## Alternatives considered

- **Read the files in the reference agent,** with `node:fs` and `JSON.parse`. Rejected: OQ-21's answer and the contract give one reader (SD-200), and a second would split the refusal codes and the size cap.
- **Let `createAuthority` find the files.** Rejected: `authority` reads no file system or environment (ADR-298's census), and the paths are the host's.
- **Leave the protected roots empty,** as `sdk`'s fixture run inputs do. Rejected: the installation's custody, keystore and secrets roots are the host's to protect, and `compositionRoots` names them.

## Revisit trigger

Reopen this decision when the layout names a policy file in YAML, when a policy change must apply to a running engine, or when the platform's backup exclusion can be observed and recorded as evidence.
