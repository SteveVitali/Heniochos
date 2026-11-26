# ADR-265: Agent Skills at C0 in the instructions part: the native profile, the catalogue, labelled disclosure, the recheck and scripts as per-call effects

- **Status:** Accepted
- **Date:** 2026-11-26
- **Ticket:** T81
- **Requirement ids:** REQ-KRN-707, REQ-KRN-708, REQ-KRN-709, REQ-KRN-710, REQ-KRN-711, REQ-KRN-712, REQ-KRN-735, REQ-SCOPE-205, REQ-SEC-321
- **Spec:** §9.2 (`instructions`, its C0 slice), §13.7 (REQ-SCOPE-205), §8.3 Tiers as amended (A-13); K5 §4.1 to §4.4 (`docs/design/K5_instructions_skills_memory.md`, the field-by-field profile at lines 199–213 at 630f301); S6:1001; A2:492 and A2 `standards-pins.csv` row 7 (`agentskills/agentskills@69ef37e9424c0a7ea9dd2293b559e43ec8176379:docs/specification.mdx`); coordinator ruling 1 for T81 (2026-11-25)

## Context

T81 ships the C0 skills loader in `instructions`, on T80's trust rules (`verifyLoad`, `treeDigest`, `admissionReader`, `admit`) and T53's instruction set (`compileInstructions` and its compile-time version bindings). `instructions` imports `contracts` only (package-graph.csv row 30), so YAML, the sandbox, the effect gate, the budget, the content store and authentication all arrive injected through `contracts` seams. Coordinator ruling 1 cut the ticket at deliverable 5: the kit, the conformance matrix and the docs page move to the T81a insert, with REQ-KRN-700, -706 and -736. The ruling also settled four points: no `contracts` change, no `skill.*` kind, AC1's "recorded" read through the existing records first, and the ASCII name reading recorded here for T81a's matrix.

## Decision

### The native profile `heniochos-skills@1` (REQ-KRN-707, REQ-SCOPE-205)

- **The pin.** `SKILLS_PIN` names the commit, the file and the lines each rule reads: the table at L25–L32, `name` at L58–L65, `description` at L91–L96, `license` at L110–L114, `compatibility` at L123–L128, `metadata` at L147–L152, `allowed-tools` at L163–L167, the body at L176–L185, disclosure at L216–L224 and file references at L226–L237. Each index item carries `format: agentskills-69ef37e9424c` and the profile's digest as its `validationProfile`.
- **The envelope.** `readSkillFile` decodes strict UTF-8 and keeps a BOM (so a BOM fails the opening line). The first line is exactly `---`, a later standalone `---` line closes the frontmatter, and the text between goes to the injected `YamlParser`. That is T27's seam, which `documents-yaml` fills and which refuses tags, anchors, aliases, merge keys and duplicate keys; its refusal keeps its own code, under the path `frontmatter`. The body is the exact bytes after the closing line.
- **Two classes of refusal.** This follows K5 §4.2's rule that a portable-shape error and a stricter-profile refusal have separate codes.
  - A value the pinned prose rejects is `field_missing`, `field_invalid` or `name_mismatch`, with the field as its path. That covers a non-string, the bounds the pin states (`name` 1–64, `description` 1–1024, `compatibility` 1–500), the name grammar, the directory match, a metadata value that is not a string, and an `allowed-tools` that is not a string.
  - A value the prose admits but the native profile refuses is `unsupported_name_profile` (a Unicode name) or `unsupported_field_profile`. That covers an all-whitespace value, `license` past 1024, metadata past 64 keys, 128-character keys, 2048-character values or 16 KiB, a metadata key with whitespace, and `allowed-tools` past 4096 or with a token past 256.
  - An unknown top-level key is `field_unknown`. Nothing is coerced, trimmed, normalised or repaired: `version: 1.5` is refused, not stringified, and a quoted description keeps its spaces.
- **The stricter ASCII name reading (for T81a's matrix).** L62 reads "unicode lowercase alphanumeric characters (`a-z`, `0-9`)". The profile takes the stricter reading, ASCII `[a-z0-9]+(-[a-z0-9]+)*`, as K5 §4.2 chose. A name matching the Unicode reading (`\p{Ll}`, `\p{Lo}`, `\p{Nd}` and single hyphens) is refused `unsupported_name_profile`, never called an invalid skill. Directory equality is byte for byte (L65), with no NFKC or case folding.
- **The reference validator.** K5 F1 read `skills-ref`'s validator and parser at the pin, and K5 §4.2 records their behaviour. T81 had no access to them and makes no claim of its own about their behaviour; T81a's matrix cites K5 §4.2 and this ADR.
- **Where T81 differs from K5 §4.2, and why.**
  - A `license` naming a bundled file is not resolved or checked for existence at C0. A license name and a file name cannot be told apart from the value. The value stays data, and the file is readable as a resource.
  - `compatibility` is validated but not evaluated at activation. C0 has no environment model to judge a declared requirement against, so no incompatibility refusal is made.
  - Metadata keys may hold no whitespace, a cap K5 does not set. T12's `heniochos/skill-index-item@1` types metadata keys and requested tools as `^\S+$`, at most 256 characters, so a key with whitespace could not be indexed. That also gives the 256-character token cap.
  - `allowed-tools` is kept as its whitespace-separated tokens, unresolved, with no named grammar parse at C0. Each is only a request.
  - A lowercase `skill.md` is refused `path_ambiguous`, with no proposed rename: renames are migration, which is C1.
  - The body and index caps are bytes (65,536 each), not K5's 5,000 and 1,000 tokens, because the loader takes no token counter. The token budgets are the assembler's (T66, T67). The 32-read cap counts per activation, not per run.
  - No model-proposed activation is offered at C0. K5 allows one under a compiled trigger policy, but C0 compiles none, so every model proposal is refused (REQ-KRN-710).

### Identity and the catalogue (REQ-KRN-708)

- A skill is selected as `{ namespace, tree }`: a source namespace (an id) and the digest of an admitted tree. The injected `ExtensionResolver` finds the installed location by that digest.
- `catalogue` reads the admission now through `contracts`' `AdmissionReader`, then runs T80's `verifyLoad`. That recomputes the tree with no exclusion list and hands on only the bytes it hashed, with `trust.load.verified` or `.refused`. An installed tree with no active admission stays out, refused `not_admitted` (REQ-SEC-326, -313).
- The entry is T12's `SkillIndexItem`. Its qualified id is `{ namespace, name }`, and its version (`tree`) is the admitted tree's digest. A SKILL.md has exactly one exact-case root entry, and two paths of a tree that fold together refuse.
- Two passing skills that share a logical name are both refused `skill_ambiguous`, with no compiled mapping at C0. Neither the name nor a qualified name then resolves to a substitute (`skill_unavailable`).
- The catalogue's version is the digest of every entry's identity: its id, tree, files digest, profile and validated fields, with content references and admission state left out. `catalogueChannel` resolves T53's `SKILL_CATALOGUE_REQUEST` (`skill-catalogue`) to it. So `compileInstructions` records the compile-time identity in `instruction.discovered`'s bindings, with no new record.

### Disclosure, labels and attribution (REQ-KRN-709, REQ-SEC-321)

- **The three stages.**
  - `index` gives the metadata delivery and the `SkillIndexItem`s for the assembler, with no body.
  - `activate` gives the full body.
  - `read` gives one resource on request.
- **Each delivery.**
  - The text sits in `SKILL_WRAPPER`, which names the source, version and stage, with `trust="untrusted"`.
  - A provenance record (stage, skill, tree, admission, path) is captured as content, and a `FlowLabel` names it: integrity `untrusted`, readers `unknown`, coverage closed, with the run's generations.
  - The text and the label are captured through T53's `ContentPort` as a `LabeledRef`.
  - Each delivery carries a `SkillAttribution`: the catalogue, or the authenticated principal and auth session, with the activation that a model's or principal's resource read rides on.
- **The load fact.** Every disclosure is a load, so it records T80's load fact for the loading run's group.

### Invocation (REQ-KRN-710)

- Only `{ by: "principal" }` activates, with an auth session that the injected `AuthSessionCheck` verifies. The composition binds that check to the engine's authentication.
- `{ by: "model" }` (a proposal) and `{ by: "mention" }` (text naming the skill or its trigger phrase) are refused `invocation_not_explicit`. They disclose and record nothing. No API scans text for triggers.
- An activation confers no authority: a script it allows is still decided per call.

### The recheck at every boundary (REQ-KRN-735)

- **What every boundary does.** `index`, `activate`, `read` and `script` each first read the admission now and re-hash the tree through `verifyLoad`. A revocation therefore refuses the next disclosure or call (`not_admitted`), and a changed byte refuses it with `digest_mismatch` and `trust.load.refused`.
- **Derived content.** The index is derived from the frontmatter. It narrows at once: a revoked skill drops out of it, with its refusal.
- **Resume.** `resume(recorded, selection)` rebuilds the catalogue from the run's own selection, with no re-admission, and checks each tree against its recorded digest. The result must equal the version the run recorded.
  - A revoked skill still rebuilds, so the recorded identity stays intact, and it then refuses at its next disclosure.
  - A changed tree refuses the resume with `digest_mismatch`.
- **A C0 reading for REC.2.** `AdmissionReader.current` returns active admissions only. So a superseded admission refuses at the next disclosure, which is stricter than `verifyLoad`'s allowance for a resume.

### Resources (REQ-KRN-712)

- **Paths.** A read names a relative path inside the immutable root. An absolute path, a URL scheme, an empty, `.` or `..` segment, a backslash or a NUL is refused `path_escape`. A case or normalization alias is refused `path_ambiguous`, and a file the tree lacks `resource_missing`. Links cannot occur, because T80's tree digest refuses them.
- **Traversal.** A read names its referrer (`via`), which must be a delivered resource (`resource_unreached`). A read back to the body or up its own chain is `resource_cyclic`. Depth 4, 32 reads per activation and 64 KiB per read bound the traversal (`bounds_exceeded`), and nothing is cut.
- **"Unless separately authorized."** The loader never serves bytes outside its immutable root. A separately authorized read is the tool plane's ordinary `fs.read` or `net.fetch` call, decided by the decision point, and the loader's refusal stands (a C0 reading for REC.2).

### Scripts as per-call `sandboxed-exec` effects (REQ-KRN-711, REQ-SEC-321)

- **The call.** `script(activation, { path, interpreter, args, timeoutMs }, run)` runs these steps in order:
  1. checks the path;
  2. rechecks the admission and the tree;
  3. checks the call's shape: an absolute interpreter, plain words, a timeout of at most 600 s and an absolute mount;
  4. requires a sandboxing placement (`ExecHandle.capabilities.isolation` other than `none`);
  5. has `ScriptBudget.admit` admit the budget;
  6. asks the composer to propose the effect, and refuses any proposal that is not exactly this call (`skill.script`, `SKILL_SCRIPT_SPEC`: irreversible, no idempotency, the workspace boundary, and the call's one `exec` requirement);
  7. runs it through `EffectGate.run`, whose decision point decides each call.
- **The intent.** It names `placement: "sandboxed-exec"`.
- **What plays no part.** `allowed-tools` plays no part: the requirement is the exact command (the interpreter, then `<mount>/<path>`, then the arguments). A denial is refused `script_denied`.
- **The command.** It runs through the injected `ExecHandle` with the allowlisted environment and the placement's fence. The permit-bound handle the composition passes (T64a's) stamps the authorization, so the request carries none.
- **T80's process-API scan (coordinator ruling 2 for T81).** T80's 'trust/no-install-path' case scanned `src/` with `/node:child_process|node:worker_threads|\bspawn\(|\bexec\(/u`, so the member call `run.exec.exec(` on the injected `ExecHandle` matched it. A separate first commit narrows it, before the change and under BM-TEST-01, to `PROCESS_API`, `/node:child_process|node:worker_threads|(?<![.\w$])(?:spawn|exec)\(/u` (packages/instructions/test/trust-cases.ts).
  - The import checks are unchanged. `spawn(` and `exec(` now match only as bare calls.
  - The case keeps its name and every other check. A test holds that an import of either module, a bare `spawn(` and a bare `exec(` still match, and that `handle.exec(` does not.
  - **Why the member call is not a spawn by the part.** The handle is the placement's sandbox, injected through `contracts`, and the part's sources still import no process API. D-T80-2's evidence is unchanged in meaning: no install step is executed, and `instructions` spawns nothing itself.

### AC1's "recorded" (ruling 1, point 3)

- **Neither existing record can carry it.** The ruling asked whether `instruction.discovered` or the `skill-catalogue` binding could carry a refused skill's input bytes and its typed refusal, with no body, schema or kind-table change.
  - `instruction.discovered`'s `loaded[]` holds an instruction-source id, a version digest, an origin of `repository` or `principal`, a state and a reason code: no content slot, and no field path. Its stored set's items are `InstructionItem`s, with a root, a scope and a precedence that a skill does not have.
  - The binding is a subject, a channel and a version digest.
- **So the refusal is a typed value.** It is `SkillRefused`: the `Refusal` (code, reason and the field as its path), the source, the load facts, and `input`, the SKILL.md's exact bytes captured through the injected `ContentPort`.
- **What is owed.** The durable record is owed to T94's composed run and REC.2 (D-T81-4).

### No `skill.*` kind (ruling 1, point 2)

- The registry's six `skill.*` kinds name owner `skills`, and package-graph.csv has no `skills` part. ADR-103 resolves a producer to a graph part, so stating them under `instructions` would change a registry owner.
- T81 states none, and `instructions`' surface test still finds the six owned by `skills`, unstated. This owner gap is a reading for REC.2.

### The kit-ready modules (ruling 1, the seam)

- **The modules for T81a.** These are the modules T81a's kit runs. They import `@heniochos/instructions` by name, never `../src`, and read no committed file at run time.
  - `packages/instructions/test/skill-cases.ts` exports `SKILL_CASES`: 12 scenarios over AC1 to AC5.
  - `packages/instructions/test/skill-support.ts` exports `rig`, `scriptRun`, `fixtureYaml`, `memoryContent`, `memoryJournal`, `trees` and the fixture constants.
  - `packages/instructions/test/fixtures/skills.fixture.ts` exports `CORPUS`, `ENVELOPES`, `TREE_YAML`, `FMT_TREE`, `LINT_TREE`, `MARKS` and `skillText`.
- **The checks outside the cases.**
  - `test/skills.test.ts` holds the checks over committed schemas.
  - `tooling/test/skills-yaml.test.mjs` holds each recorded answer of the fixture parser equal to the real `documents-yaml` parser's, and the built loader's verdicts over the real parser equal to the corpus's.

## Consequences

- The part adopts without a kernel or a YAML library: a foreign loop supplies the file port, the content port, a YAML parser, an admission reader, a resolver and an auth-session check, then calls `catalogue`, `index`, `activate`, `read` and, through its own gate and sandbox, `script`.
- **Costs at C0.**
  - Every disclosure re-hashes the whole skill tree, at most 256 files and 8 MiB.
  - A refused skill and an activation have no ledger record of their own at C0: only the load facts and, at T94, `context.message.appended{purpose: skill_loaded}` are durable.
  - The C0 readings above (superseded at a disclosure, a separately authorized read, no token caps in the loader, the owner gap) go to REC.2.
- **No version moves elsewhere.** `instructions` moves to 0.3.0. `contracts`, `testkit`, every peer range and the lockfile are unchanged.

## Alternatives considered

- **Stating the six `skill.*` kinds under `instructions`.** Refused by ruling 1: it would change a registry owner.
- **Carrying a refused skill in `instruction.discovered`.** It would misstate a skill as an instruction source and lose the field path (see above).
- **A table-free fixture YAML parser (a small YAML subset).** A subset parser of its own would be a second, untested YAML implementation. The recorded-answer table, held equal to the real parser by a tooling test, keeps the stand-in honest with no YAML code in the part.
- **Refusing the whole catalogue on an ambiguous name or one invalid skill.** That fails closed more widely than needed: only the colliding or invalid skills are refused, and the rest stay bound.
- **Hiding the handle call from T80's scan** (a bound alias, an indexed access, or a move out of `src/`). Ruling 2 forbids gaming the scan: the scan is narrowed to what it means, in its own commit.

## Revisit trigger

- T94's composed run, when it records a refused skill or an activation (D-T81-4).
- REC.2's ruling on the `skills` owner gap.
- A first release of the Agent Skills format that changes `docs/specification.mdx` past the pin.
- C1's trigger policy for model-proposed activation, or a token counter in the loader.
