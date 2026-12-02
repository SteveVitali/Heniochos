# ADR-322: The composed run's skills, its static-prefix admission and its MCP list changes

- **Status:** Accepted
- **Date:** 2026-12-02
- **Ticket:** T94k.2
- **Requirement ids:** REQ-DX-110, as a part: the composed run's skills less script execution, its static-prefix admission and its later surfaces, as `sdk` assembly code adding no mechanism. Bound, not stamped (each owned by its landed ticket): REQ-KRN-700, -706 to -710, -712, -735 and -736, REQ-SEC-321 less its script clause, REQ-SCOPE-205 (T81); REQ-KRN-508 to -510 (T67); REQ-KRN-435 (T82); REQ-SEC-313 (T80).
- **Spec:** K5 §4.1 to §4.4 and K5:245 (disclosure, the invocation, resources, the already-loaded receipt); S6:986 and S6:1001; K2:1386 to :1388 (the static tiers and the admission); K3:1807 (MCP lists). Builds on ADR-233 and ADR-234, ADR-264, ADR-265, ADR-296 decision 3, ADR-298, ADR-299 decision 6, ADR-307 decisions 1 and 5, ADR-310 decisions 2, 4 and 8, ADR-311 decisions 5 and 8, ADR-316 decision 1, ADR-318 decision 5, ADR-319 decisions 2 to 4, 6 and 9, ADR-320 and ADR-321. Amends ADR-321 (the late member's binding, and `extend`'s reach).

## Context

D-T81-5 (less its script clause), D-T81-4's composed part, D-T80-5's load-facts clause, D-T67-3's `sdk` binding (less its notice) and D-T82-4's refresh clause hand `sdk` the composition of T81's skills loader, T67's static-prefix admission and T82's list refresh. T94k bound the instruction set in the `createRun` wrap with its channel input (ADR-319), and T94k.1 bound trust, MCP and the kernel's late admission (ADR-320, ADR-321).

These items came here by these rulings, each under `docs/planning/work/_coordinator/` in the main checkout:
- the coordinator's ruling 0 for T94g (`2026-11-30-T94g-ruling-0.txt`, SHA256 `fef3839aaa7fd67e725062f36e25b4b716e9a4eddd7e7c843cdfd3ffeb05b964`), point 1;
- rulings 0 and 1 for T94k (`2026-11-30-T94k-ruling-0.txt`, SHA256 `50958313bd1815db557035aecb3f35ac7a02166ccad3ff0cc924b0843f34d250`, points 2 and 4; `2026-11-30-T94k-ruling-1.txt`, SHA256 `76ce14ab23e3cd558b5e38c2d92abf78fa3ebce31eb6445a497cb38d12beaa8e`, points 2 and 6);
- rulings 2 and 3 for T94k (`2026-12-02-T94k-ruling-2.txt`, SHA256 `16e673ac06e7ce93aaa69396f8dabe6a63d20eea0a116b589800c4d784089434`; `2026-12-02-T94k-ruling-3.txt`, SHA256 `2822158e6cda4870018e916bfcb96fe5ea6acc2318b945368c9cbdcf72417a86`, point 1);
- rulings 4 to 6 for T94k.1 (`2026-12-02-T94k.1-ruling-4.txt`, SHA256 `be3ff033a0859cc3557a7ee6190d17206c4fe90f7347a8f836a5b89162d1d60a`; `-5.txt`, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`; `-6.txt`, SHA256 `b5c2eef5b5b4dc6290fef0511108ce94a918a77ecc9f4851cd725da0bf2191f4`);
- rulings 0 to 3 for T94k.2 (`2026-12-02-T94k.2-ruling-0.txt`, SHA256 `970eacb73320bf72bb617582b20fb689537b31bd9fee6bf2134055d4738bd353`; `-1.txt`, SHA256 `d5ff7bdb07c7ee73c144e791adcf5b3f47b117a3bd8b1b40bf1177181e8bb519`; `-2.txt`, SHA256 `97b19fd1d199c68b401f7747320140f407c616bf43d8bf6b526e88036c013802`; `-3.txt`, SHA256 `0a46d257700adb827f2e0c99c9d41e9dd7b3ba575b2ba3c6156eabecd6f761a3`). Ruling 1 cut script execution to the script insert and the budget notice to T94o; ruling 2 moved the `instructions` export with the scripts and accepted the `pure` resource read under three conditions.

No stop rule fired. The size checkpoint, measured before the resumed catalogue's rebuild counted, read about 1,603, so no cut was taken.

## Decision

### The loader (deliverable 1; `sdk/src/defaults/run-skills.ts`)

1. **The selection by installed path.** `ComposedRunRequest.skills.selection` and the engine's `LiveRunInputs.request.skills` name each skill by its path under the installation's extensions directory, with its namespace (`SkillSelection`). `buildRun` resolves each path through `host.extensions(extensionsRoot(layout))` (ADR-321 decision 4) and digests the tree with `treeDigest` over `host.instructionFiles()`, forming the `SkillSource`. A path that does not resolve or digest refuses the run, typed, at `["skills", "selection", i, …]`, before anything is appended. No selection, no loader, no catalogue version and no skill tool, as before.
2. **The digest resolver.** The loader's `resolver` answers a `skill` digest only with the root its selected path resolved to, and refuses any other ref `feature_unavailable`, as the landed path-only resolver refuses a non-path form. For REC.2, beside ADR-321's: only a `path` input resolves at C0.
3. **The six seams.** `files` is `host.instructionFiles()` (no new host member); `content` captures through the handed writer's content writer and reads through the store's reader, so every skill capture is keyed content; `yaml` is `documents-yaml`'s `createYamlParser(YAML_DEFAULTS)`, the knobs' declared frontmatter bounds, one parser per run's loader (T94a's policy reader takes an injected parser and the host binds none at C0); `admissions` is `runTrust`'s reader (ADR-321 decision 3); `resolver` is decision 2's; `authSessions` is decision 7's check.
4. **One loader per run, built at its first use after the hand-over:** in the wrap at a start, in the resumer's `finish` on a resume. Its `generation` is the run's current generations, `runContext`'s, read after the hand-over as the compile reads them.

### The catalogue, the index and their load facts

5. **In the wrap** (ADR-319 decisions 2, 3 and 6). In `instructionSet`, after the hand-over and a declared workspace's materialisation and before `compileRunSet`: `skills.catalogue(selection)` and `skills.index(catalogue)`; their `trust.load.*` drafts (every load's, refused ones included) commit in one group through the handed writer, under `{ part: "trust" }` (ADR-321 decision 1), never through the kernel's part sink. The compile then takes `RunSetChannels`: `versions` `[SKILL_CATALOGUE_REQUEST]` and `channels` `catalogueChannel(catalogue)`, so `instruction.discovered` binds the catalogue's version. A refusal of the catalogue or the index as a whole is the wrap's refusal: the run is suspended `recording-degraded` before its loop, with no model call. A skill the catalogue leaves out leaves the rest bound.
6. **The index** is `RunContext.skills` in `runContextPlane`'s assembly input (`run-context.ts`), held for every request of the run, and in the static prefix's admission (decision 17).

### The invocation and its principal

7. **The invocation's form.** It is principal input only, admitted through T94h's input port as `ledger.input.received` naming the engine's `principal`. A typed invocation is a `principal-input@1` record of exactly one text part whose text is the JSON object `{ "type": "heniochos/skill-invocation@1", "skill", "session", "operation"? }`, no other key; any other input, a mention among them, is ordinary input. It names the sending auth session by its id only, and no session record enters run content.
8. **How it is told from other input.** At `runContextPlane`'s pre-request point, the composition's `prepare` step reads each `ledger.input.received` it has not acted on, in stream order, once, at the first request after it. A resumed run sets its floor at the takeover's head, so it acts on none received before.
9. **The session, resolved and never read back.** `BuildOptions.sessions` (the engine's, unexported, as its committer is; ADR-311 decision 5) holds two members, which the engine's launch and resume handlers pass: `held(session)`, the credential the engine's `credentialed` holds for that session id (`CredentialedAuthority.credential`), and `authorize`, the engine's guarded identity (the closed-session check before the host's `LocalIdentity`). The named session's held credential is authorized for the call its input needed, `{ method: "runs/send", action: "run.control" }`, and the invocation verifies only when that succeeds and its subject's principal is both the input record's `principal` and the run's. `activate` receives that held object, never one built from run content, and the loader's `authSessions.verify` authorizes it again for the same call. A run started outside the engine has no `sessions`, so nothing activates. A forged id, a closed session, a session the engine holds no credential for and another principal's session activate nothing; a model proposal is a call to a tool no surface has (`unknown_tool`), and `activate` is never given a `model` or `mention` invocation.

### The activation

10. **The body** commits as `context.message.appended{purpose: "skill_loaded"}` in the `user` role, its `ref` the delivery's keyed content (wrapped `trust="untrusted"`, stage `body`), its `source` `{ event: <the input's ledger.input.received>, digest: <the admitted tree> }`, so the delivery is attributed to the input that carried the sending session. Its load facts commit in the same group, before the next request. The ledger attributes the message to `compact`'s instance, or `{ part: "context" }` on A1 (ADR-310 decision 8).
11. **The already-loaded receipt** (K5:245). A repeated invocation of an active skill, or one whose `skill_loaded` the run's stream already holds, appends no second body: it commits `context.message.appended{purpose: "_skill_receipt"}` in the `user` role, a short keyed text naming the skill, its `source.event` the prior `skill_loaded` record (the prior delivery's reference).
12. **The skill tool source joins at the first activation.** One source, provider `skills`, holds the resource read alone. It joins the run's plane through `ComposedToolPlane.extend([source], true)`, after the first surface (decision 19). A read-only or plan run's tool set is fixed at the loop's start (`kernel.ts`, `kept`), before any join, so such a run joins no skill tool, as it keeps no MCP tool (ADR-320; for REC.2). No skill tool's name matches the install pattern.

### The resource read (a model tool call)

13. **Its definition and effect spec.** `skill.read` (model name `skill_read`), version `1.0.0`, provenance `{ kind: "builtin", package: "@heniochos/sdk" }`; effect `pure`, idempotency `natural`, boundary `none`; `authority.requires` answers `[]` (`heniochos/sdk/skill-read@1`, risk `low`, output `untrusted`); execution `in-process`, 30 s; input `{ skill, path, via? }`. It is data over `instructions`' `read`; the plane routes its call by its registry provider to the source's executor, beside the MCP executor and the built-ins'. It takes no per-dispatch credentials (it declares no `sandboxed-exec`; ADR-318 decision 5).
14. **Its three conditions** (ruling 2 for T94k.2, point 3), each `instructions`' `read`'s, each shown by a case and failed by the bypassing executor's mutant: confined to the activated skill's admitted tree through the guarded files reader, by a path in that tree's own file list, exact spelling (`resource_missing`, `path_ambiguous`); digest-checked, every read rechecking the admission and re-hashing the tree from bytes read once, a changed file refused `digest_mismatch` with its `trust.load.refused` and no byte delivered; path-safe, a `..`, an absolute path or a URL refused `path_escape`, and a link refused by the tree digest rather than followed (`digest_mismatch`, recomputed `unknown`). Recorded against REQ-SEC-321's body clause: the read's content enters context only as untrusted third-party text with its provenance.
15. **Its answer** is the delivery's text as the call's tool result (K5:245, "an actual tool result"). D-T81-5's text names `skill_loaded` for "each body or resource delivery"; this tool-result reading of a resource is for REC.2. A refused read answers a typed tool error naming its code. Its error class follows the code: `path_escape` is `sandbox_refused`, `bounds_exceeded` `resource_limit`, any other `precondition_failed`, so refused reads of different kinds do not count as identical errors under the run's guard (which keys on the tool and the class).
16. **Its load facts in the call's settle group.** The gate's `settle` takes no further drafts, so the executor's facts are held by the call's gate ordinal, and the gate's writer (`settlingWith`, an `sdk` proxy over the writer the gate is built on) appends them to the group that settles that ordinal. The gate folds only the drafts it passed. With decision 5's, this meets D-T80-5's load-facts clause.

### No script runs

17. **Why.** A script's command runs at the mount joined with its path, so the mount must hold exactly the admitted bytes, read-only to every command, with no effect inside the call, widening nothing a run's commands may read, inside `sdk`. No form holds all five: a copy in a workspace root or the run's temp is writable to every command, and `PlacementInput` takes no read-only root; `.heniochos/**` is read-only to commands but the floor forbids the placing write; the installed root read in place needs an `fs.read` grant `sdk` would author, which widens reads; a second, read-only placement needs a second sandbox core per run; and any `sandbox` or `authority` form is outside the seam. So `skill.script` is on no surface until the script insert (ruling 1 for T94k.2, point 3): the skill tool source holds no `skill.script` definition, and a call naming it answers `unknown_tool`. D-T81-5 stays OPEN for its script clause (for REC.2).

### A resumed run

18. **The rebuild in `finish`** (not beside the rebind: `load` captures each entry's executable summary, and the rebind's port refuses every capture). After the broker's admission and the account, and before T94k.1's optional servers' records, `skills.resume(recorded, selection)` rebuilds the catalogue whose version the rebind's fold names (the `skill-catalogue` binding of `instruction.discovered`), never re-admitting anything; its and its index's load facts commit through the taken-over writer, and the index gives the resumed run's `RunContext.skills`. No request precedes it: the kernel awaits the port, `finish` included, before its loop. A refusal (`digest_mismatch`, a seam's, or `instruction_not_bound` for a lineage with no catalogue binding) commits its load facts, releases the lease and answers the kernel typed, so `resumeComposedRun`'s handle exits `resume_refused` with the takeover recorded and no turn run. An entry the recheck now refuses leaves the index (for REC.2). A resumed run holds no activation and joins no skill tool until the principal invokes again; where its last recorded surface held the resource read, its first request records the plane's surface without it, with its edit (decision 21), and a call naming the read answers `unknown_tool`, as one naming an optional MCP server's tool it did not reconnect does (for REC.2). A resume T94k.1 refuses rebuilds nothing.

### The refused skill and D-T81-4's record (deliverable 3)

19. **A refused skill's input** (`SkillRefused.input`) is captured as keyed content, and its load facts commit with the catalogue's. No record references it, so the store commits no copy: a capture commits only with a group that references it (ADR-319 decision 5). For REC.2: it stays uncommitted until REC.2's record exists.
20. **D-T81-4's reading: no registered record admits a refused skill or an activation.** The six `skill.*` kinds name owner `skills`, which no graph part is (ADR-103), so stating them changes a registry owner (ADR-265, "No `skill.*` kind"). `instruction.refused`, owner `instructions`, is unstated, and carrying a skill in an `instruction.*` record misstates it as an instruction source with no field path (ADR-265, "Alternatives considered"). No other kind carries a refused skill's typed refusal or an activation. So no `contracts` source is added: a kind-D row owned by REC.2 names the refused skill's and the activation's durable record, and its form, as open, and succeeds D-T81-4's record clause.

### The static prefix (deliverable 4)

21. **The member on every run.** `runAdmission`'s `late` is bound on every fresh composed run, with servers or none (against ADR-321, which bound it only with servers; ADR-320's member is unchanged). `lateAdmission` connects any servers and extends the plane with their tools, then admits the static prefix once.
22. **The first surface's record moves into the late admission**, after `extend`, so it holds the same tools; `surfaced`'s check stays as the fallback, so a run resumed past an unanswered member records its first surface at its first request, with no edit. The install check stays in `surfaceOf` at each compile (ADR-321 decision 5).
23. **The admission.** `RunContextPlane.admit(ceilings)` records the first surface and calls `admitContext` once, over `runContextPlane`'s stable plan, its layout and its counter, the recorded surface, and the run's context: the run-start event, the instruction set read as the plane reads it (`filler?.current()?.set` through compose's guard), the skills index and the host snapshot. Its `checkStaticPrefix` is `instructions`'. A run with no tools plane, which has no surface and no request to measure, is admitted as before.
24. **The ceilings' mapping.** `steps`, `model_calls` and `input_tokens` each as the resolved envelope enforces it, a `not-enforced` one left absent, and never `total_tokens` in `input_tokens`' place; so a `default@1` run, whose `input_tokens` is `not-enforced`, is admitted as before. A refusal (`static_budget_exceeded`, or the helper's `budget_insufficient` or `token_count_unknown`) ends the run `refused/budget_insufficient` through the member, with no model call. Any other refusal of the admission (the context tier unreadable, `content_missing` among them) is not the prefix's: the member admits, and the first request's projection ends the run as it did before (`failed/internal`), so ADR-319's children mutant reads as before. The admission's size equals the first request's two tier counts (ADR-233).
25. **The static budgets' seam.** `ComposedRunSeams.budgets` (`StaticBudgets`) sets `AssemblerConfig.budgets`, bound only in a test configuration, as `summariser` is. No shipped plan declares one, so shipped runs cap no static tier (for REC.2). A later surface's stable tier is not admitted again: ADR-234 admits once (for REC.2).
26. **T94k.1's two REC.2 points.** No skill step is an effect outside a model call (the catalogue, the index and an activation commit records; a read's settle answers its own call), so skills add no unpaired tool chunk, and the static prefix measures the stable and context tiers only, never the MCP start's history item. A read-only or plan run offers no skill tool (decision 12).

### Each later surface and MCP list changes (deliverable 5)

27. **The record.** At the pre-request point, after `prepare`, whenever the plane's current surface differs from the last recorded one (`lastSurface`), `recordSurface(last, surface)` commits before that request (`list_changed` when the registry changed), with `context`'s `toolSetChange(view, surface, LAYOUT)` `refresh_prefix` edit of the stable tier in the same group, since the layout renders no tool change append-only (`toolAppend: false`). One builder serves the skill tool source's join and an MCP list change. The edit binds the surface's schema and digest only, so the record and its edit are one group.
28. **The later `extend`.** `ComposedToolPlane.extend(sources, replace?)` takes a source after the first surface; with `replace`, a source whose provider the registry holds replaces it, so a refreshed listing (`mcp:<id>`) replaces its server's source. Without it, `extend` adds and refuses a duplicate tool id, as T94k.1 landed it.
29. **The refresh.** Before each request, `RunMcp.refresh` re-lists each connection that is `stale()`. A changed listing's source replaces its server's in the plane, compiled through `surfaceOf` with the install check, so an install-named tool is left off and no run is refused past admission. A refresh that rejects, or a listing the plane cannot compile, keeps its server's last source and surface; the run proceeds, and no record is taken.
30. **The summaries** ride `context.message.appended{purpose: "_mcp_summary"}` in the `user` role, never the system role, the server's untrusted text captured as keyed content (`{ server, tool, summary }`). Each is appended once, keyed by its connection and its position in that connection's `summaries`, never by its text; a resumed run's reconnected connections (T94n's cut 4) start new lists.

### The moved items and the versions

31. **The cuts:** script execution and the `instructions` export to the script insert (ruling 1 for T94k.2, point 3; ruling 2, point 2); the budget notice to T94o (ruling 1, point 7).
32. **Versions.** `sdk` 0.12.0, a pre-1.0 major for five `signature-changed` (`ComposedRunRequest`, `ComposedRunSeams`, `ComposedToolPlane`, `LiveRunInputs` and their report's types), approved by ruling 0 for T94k.2, point 1. No new `sdk` export (the inputs are inline types), so ADR-296 decision 3's table is unchanged. No other package's source or version moves; the lockfile is unchanged.

## Consequences

- A composed run binds its skills from its instruction compile, discloses a body only on an authenticated explicit invocation, reads a resource only inside the admitted tree's own bytes, and runs no skill script.
- Every fresh composed run admits its static prefix before its first model call; a `default@1` run admits as before.
- A list change reaches the model as a recorded surface and an appended summary before the next request.
- T94k.3's census counts the context plane's `current()` calls, now two per run (the admission and the requests); krn-224 still reads `sdk` pending.

### Points for REC.2 (where the spec, K5, K3, S6 or ADR-265 is silent)
- Only a `path` input resolves a skill at C0 (decisions 1 and 2).
- A resource read's delivery is its call's tool result, not `skill_loaded` (decision 15).
- No skill script runs until the script insert (decision 17).
- A resumed run's catalogue drops an entry its recheck now refuses; it holds no activation, and its surface loses the resource read until the principal invokes again (decision 18).
- A refused skill's input stays uncommitted until REC.2's record exists (decision 19).
- A read-only or plan run offers no skill tool (decision 12).
- The static budgets have no plan source, and a later surface's stable tier is not admitted again (decision 25).

## Alternatives considered

- **A skill selection by digest.** Not taken: the landed resolver resolves only a `path` input (ADR-321 decision 4).
- **The invocation as an engine method or an `InputPort` member.** Not taken: `InputPort` and the engine's methods are `kernel`'s and `contracts`'.
- **Reading the session back from run content.** Not taken: `LocalIdentity` authenticates only an object it opened, so a copy never verifies; and naming any session of the principal would reach actions the sending session lacks.
- **The load facts of a read in their own group during the call.** Not taken: the contract asks for the call's settle group, which the gate's writer can give with no `effects` change.
- **A `pure` read with an `fs.read` requirement.** Not taken: the installed root lies outside every grant the host's policy holds at C0, so every read would be denied or asked (ruling 2 for T94k.2, point 3).
- **The rebuild beside the rebind.** Not taken: the rebind's port refuses every capture, and `load` captures.
- **The late member only with servers.** Not taken: a run with none would admit no static prefix (D-T67-3).

## Revisit trigger

- The script insert lands `skill.script` with its mount and `authority` change, or REC.2 rules a `skills` owner and its kinds.
- T94n binds the resumed run's MCP reconnection, revision 2 or the prefix check over these epochs.
- A plan declares static budgets, or REC.2 rules that a later surface is admitted again.
- A resolution form other than `path` is needed for an installed skill.
