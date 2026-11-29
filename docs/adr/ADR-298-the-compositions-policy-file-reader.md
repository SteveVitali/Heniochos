# ADR-298: The compositions' policy-file reader

- **Status:** Accepted
- **Date:** 2026-11-29
- **Ticket:** T94a
- **Requirement ids:** REQ-DX-110, as a part: the policy-file reader, as `sdk` assembly code that adds no mechanism. T94i closes the row (the later inserts' letters are those of the coordinator's ruling 0 for T94c (`docs/planning/work/_coordinator/2026-11-29-T94c-ruling-0.txt`, SHA256 40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8)). Composed here, not stamped: REQ-SEC-601 (`policy@1` and its layers, T30) and REQ-DX-106 (the YAML parser lives in `documents-yaml`, and a composition injects it).
- **Spec:** §12.6 and §2.4's invariants 4 and 5, with OQ-21's answer, "The composition reads (Recommended)", and the manifest's ruling 13, C-D8 (T94 owns SD-200; T95 consumes it). Anchors re-confirmed at build time:
  - S3:567–575, the layering table (operator; user, `~/.heniochos/`; definition; repository; run);
  - S3:543–550, invariant 2 (every policy file is outside every compiled sandbox profile);
  - `authority`'s `policy.ts` module doc: `parsePolicy` takes parsed data, the compositions read the files, and `authority` reads none.
- **Shared decision:** SD-200, the compositions' one policy-file reader, which T95 consumes. T94's contract held it. It lands here by the coordinator's ruling 1 for T94 of 2026-11-28 (`docs/planning/work/_coordinator/2026-11-28-T94-ruling-1.txt`, SHA256 a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0), as T94a's rulings 0 and 1 settle it (`2026-11-28-T94a-ruling-0.txt`, SHA256 eef1caf8bac3439978887158fc990c164f93b7d48470f7e1270db33bc1758e13; `2026-11-28-T94a-ruling-1.txt`, SHA256 5566ed780b70f3f38b5fec6ef043d3663988bc93010bcc26a0d0222a822a042f).

## Context

T30 made `policy@1` closed, inert data in five layers, with `parsePolicy` taking already-parsed values. OQ-21 answered that the composition reads the files, and `authority` reads none. `createAuthority` takes the host's operator and user layers as `AuthorityConfig.policies`. A run brings its own definition and repository layers in `RunAdmission.layers`. D-T64a-1's widening cell needs a widening user-scope file refused through the composition's reader. T95's reference agent needs one function to call.

## Decision

1. **One exported function,** `readPolicyFiles(files, deps?, options?)`, in `packages/sdk/src/defaults/policy-files.ts`. It is assembly code (ADR-296 decision 3), and its types are `PolicyFile`, `PolicyFileDeps`, `PolicyFileOptions`, `HostPolicies` and `HostPolicyLayer`.
   - **For T95** (its deliverable 7, AC7): this is the reader to call.
   - **For T94b:** this module and T94b's host port are `sdk`'s only file-system readers, and T94b's import scan admits this module's `node:fs/promises` (T94a ruling 1, point 4 (c); ruling 2, point 3).
2. **Its input.**
   - Each file names its layer, `operator` or `user`, and an absolute, normalized path its caller gives: T94b's host port (D-T85-3) or T95's flows.
   - The reader resolves no home-relative path, reads no environment variable and looks up no home directory. The host-safety scan holds this over its source.
   - Its one dependency is the YAML parse seam, `contracts`' `YamlParser`, which a composition injects (`documents-yaml`'s `createYamlParser`; REQ-DX-106).
   - It reads only the operator and user scopes. A repository-layer file is not in scope (T94a ruling 0, point 4).
3. **Parsing, as data only.**
   - A `.json` file is parsed by `JSON.parse` with no reviver.
   - A `.yaml` or `.yml` file is parsed through the injected seam, whose refusals keep their codes: a tag, anchor, alias, merge key, several documents and the bounds.
   - Any other suffix is refused `config_invalid`. A YAML file read with no parser injected is refused `seam_missing`.
   - The text must be UTF-8, and anything else is refused `policy_invalid`.
4. **Each document passes `parsePolicy` before it is returned.** So a malformed file is refused at the reader, with a path that names its file by its layer: `[layer, …the parse path]`. Examples are `policy_executable` for a `$include`, `policy_interpolation`, `policy_secret`, and `policy_invalid` for JSON that does not parse.
   - The reader returns the parsed data, never the parsed form. `createAuthority` parses each document again and stays the authority on it.
   - This adds no policy rule: the parser is `authority`'s own.
5. **The size cap.** A file over `maxBytes`, 1,048,576 bytes by default, is refused `policy_too_large` (`parsePolicy`'s code). The check runs on the file's size before it is read, and again on the bytes read.
6. **Absent layers.** A missing file (`ENOENT`) is an absent layer, since `AuthorityConfig.policies` is optional. The answer's `absent` names every host layer with no file, whether it was missing or not given.
   - An absent operator layer lifts the operator's ceiling on user grants, because `resolvePolicy` applies the user-within-operator rule only when an operator layer is present. The tests show both sides: with the operator file present, a widening user file is refused `widening_layer` at `admit`; with it absent, the same user grant is admitted.
   - **For REC.2:** S3 and S7 are silent on a missing policy file. This reads one as an absent layer, never as an empty one or a refusal. A composition that requires an operator layer refuses on `absent`.
7. **Refusals.** Each is typed, with no file content in its reason.
   - For a file, the path's first member is its layer.
   - The argument checks (`config_invalid`) locate the argument: `["files", i, "layer"]`, `[layer, "path"]` or `["options", "maxBytes"]`.
   - Any other read failure is refused `policy_unreadable`: the file is not a regular file, or it could not be opened or read. This is the one new code, because no YAML, `parsePolicy` or construction code names a read failure.
8. **Its output** is `HostPolicies { policies, absent }`. `policies` holds `PolicyLayerInput` entries in the given order, for `AuthorityConfig.policies`. A run's definition and repository layers stay `RunAdmission.layers`, never the reader's output. T30's precedence, operator then user, then definition, then repository, is `resolvePolicy`'s.
9. **No part reads for policy.** The tests hold this four ways:
   - while `createAuthority` and `admit` run over the reader's output, a census in T85's `fsCensus` form records no file-system call under the temporary root, and a trapped environment records no read;
   - a source scan finds no `node:fs` import and no environment read in `packages/authority/src`;
   - a stand-in that reads the file fails the census;
   - the reader itself opens exactly the files it was given.

   **For REC.2:** the injected YAML seam runs each parse in a worker that `documents-yaml` starts with an empty environment (`env: {}`). Node's worker constructor still touches the orchestrator's environment object once per worker, so the environment trap is applied to `createAuthority` and `admit`, and the reader's own census is the file-system census. The reader reads no variable, and the host-safety scan holds its source to that.

## Consequences

- T95 and T94b read the host's policy files through one function, and a malformed file never reaches `createAuthority`.
- The reader keeps `authority` free of file I/O, and `sdk`'s only other file-system reader is T94b's host port.
- A host that lacks an operator file gets user grants with no operator ceiling, which is `resolvePolicy`'s rule, made visible in `absent`.

## Alternatives considered

- **`authority` reading the files.** That breaks OQ-21's answer and `authority`'s inert-data rule.
- **Returning the documents unchecked**, so `createAuthority` refuses them at `["policies", i, …]`. Such a path names an index, not the file, so a host could not say which file was bad.
- **Treating a missing operator file as an error.** No requirement asks for it, and `AuthorityConfig.policies` is optional. The answer names the layer absent, so a composition that needs one can refuse.
- **Reading the YAML with a parser of its own.** REQ-DX-106 places the parser in `documents-yaml`, injected.

## Revisit trigger

- REC.2's ruling on decision 6 or on the YAML worker's environment (decision 9).
- A repository-layer or definition-layer file format that a composition must read.
- T95 needing an option the reader does not give, such as a watch or a reload.
