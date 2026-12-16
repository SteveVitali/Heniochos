# FIX.11a — The production configuration, `run` and the `bin`'s start

- **Sequence:** 101j of 148 (fix 11a, the fourth of four parts) · **Phase:** 1a · legs · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** FIX.11, with the tickets that landed the code it changes or runs: T94c (`ComposedRunSeams`, ADR-301), T94h (the engine, `LiveRuns` and `LiveRunInputs`, ADR-311), T95a.1 (the reference engine's composed world, ADR-371), T95c (the target manifest, preflight and packed box, ADR-373), T96, T96a and T96b (the headless client's request and exit table, run path and live controls, ADR-375 to ADR-377), T100e (the shipped `bin` and its start refusal, ADR-399), FIX.9 (the reference agent's include setting, ADR-401) and FIX.11 (the installation record, its owner-only check and `productionIdentity`, ADR-403)
- **Run:** `implement-spec spec=docs/tickets/101j_FIX.11a__production-configuration-and-bin-start.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 600 changed lines excl. generated/fixtures (the coordinator's drafter START for FIX.9's insert and its FIX.9 drafter rulings 1 and 2; ADRs, records and the API reports not counted; read at up to 1.75 times its figure, about 1,050, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.11a is a fix at chain row 101j, directly after FIX.11 and before HUMAN-H2, so before T101. It is the fourth of four parts (ADR-404).

**What it does.**
- It defines the reference agent's production configuration: one JSON document, `reference-agent.json`, in the layout's `trust/` directory, read once at start, bounded and owner-only, and checked by the closed `CONFIG_SCHEMA`. FIX.9's include setting and FIX.11's designation are read from it in production.
- It holds REQ-SEC-518's floor at configuration: a configuration that pairs a non-empty include with the admission mode `unattended` is refused.
- It gives the shipped `bin` its production `run` and binds FIX.11's `identity`, so a configured installation starts over the production composition. With no document, T100e's start refusal stays exactly as landed.

**How it was routed.**
- **The deferral.** Worker ruling 1 for T100e (`docs/planning/work/_coordinator/2026-12-15-T100e-worker-ruling-1.txt`, SHA256 3997adc8d45fad97e4f507bba395aea8c482667bc455cdcb5d560c7f7ad9e134; a gitignored work file; point 2) moved the `bin`'s production bindings to a fix before T101.
- **The names.** Worker ruling 4 for T100e (`docs/planning/work/_coordinator/2026-12-15-T100e-worker-ruling-4.txt`, SHA256 f6cd6d6208216fc31e3fdebfeec5fe4e195ca5a891902ae09f8a95c65c9e5674; a gitignored work file) names them owed to FIX.11, and D-T96b-3's note from T100e reads "the coordinator routes them to FIX.11, before T105 (worker rulings 1 and 4 for T100e)". Both read as FIX.11 and this suffixed part; T100e's text is not changed (FIX.9 drafter ruling 2, point 6).
- **The design and the split.** The coordinator's FIX.9 drafter ruling 2 (`docs/planning/work/_coordinator/2026-12-15-FIX.9-drafter-ruling-2.txt`, SHA256 1156898c02c728910294c11e503885f45cfdf52d28a7e21e874be3d5152dd2c9; a gitignored work file) set the configuration floor (point 2) and the configuration document (point 4), and split FIX.11 by size (point 6): this part takes the production configuration, `run` and the `bin`'s start, at row 101j, inserted at FIX.11's close.

**When.** Inserted and re-anchored at FIX.11's close, before its START. Its deadline is T105, which runs the packed `bin` over the production composition (D-T96b-1, D-T96b-3). It sits before HUMAN-H2 so that every product change lands before the first paid leg (SR-03).

- **Re-anchored at FIX.11's close** (5727b421, by the coordinator at this insert):
  - **The cited files.** Of the 8 existing files this contract cites by path, 5 are unchanged between 944c5674 and 5727b421. The rest, and the changed files it cites by bare name:
    - `packages/reference-agent/src/engine.ts` moved with FIX.9's and FIX.11's changes (ADR-401, ADR-403): `ReferenceConfig.operator` now holds `workspaceInclude` (FIX.9) and `designation` (FIX.11, never handed to authority), each in `CONFIG_SCHEMA`. The cited `BINDINGS` (:132) is at :157, `CONFIG_SCHEMA`'s open `scope` and `profile` (:118–119) are at :129–130, and the run's onboarding and `LiveRuns` (:292–297) are at :354–359, each unchanged in text.
    - `packages/sdk/src/defaults/composed-run.ts` moved with FIX.9's and FIX.10's changes: the cited residency read in `runContext` (:804–818) is at :805–819, unchanged in text.
    - `packages/sdk/src/defaults/host.ts` moved with FIX.11's change (ADR-403): the host port gained `installation(layout)` (its interface at :145) and `operatorFile(layout, name, maxBytes)` (:162), with `prepare`'s directory loop moved into `madeDirectories` (:297; `prepare` at :529–532). The cited `compositionRoots` (:108–127) is at :178–197, its `policyFiles` (:122–125) at :192–195 and the operator policy file's path (:123) at :193, unchanged in text. `operatorFile` is the reader deliverable 1 names: it refuses `config_invalid` at `["config"]` for a malformed document and at `["config", "mode"]` under the record's owner-only checks, and answers `undefined` when there is no file.
    - `packages/reference-agent/src/installation.ts` is FIX.11's new file: `productionIdentity(host, config)` (:17), which reads the record through the host port's `installation` (:35). The owner-only check this contract names as FIX.11's is in `sdk`'s host port (`host.ts`), which `operatorFile` shares, not in this file.
    - `packages/reference-agent/src/target-manifest.ts` moved with T100e's close and FIX.9's and FIX.11's changes: it reads version 0.11.0 (:74), and the declaration digest is `sha256:b6b959e5…` (:182–183). That is the landed digest AC6 reproduces first.
    - `packages/contracts/src/factory.ts` moved with FIX.10's change: only `CONTRACTS_MAJOR` moved, "0.35" → "0.36" (:89). The cited `validateConfig` (:69) is unchanged.
    - `packages/reference-agent/api/policy.json` moved with T100e's change: its `asyncExports` gained `runHeadlessProcess`. The `policy.json` this contract names is the host's operator policy file in the layout (`host.ts:193`), not this report.
    - `packages/reference-agent/test/scan.test.ts` moved with T100e's and FIX.11's changes: its two pinned lists gained `headless-entry.ts` (:75) and `installation.ts` (:83), and `./headless-entry.js` (:100) and `./installation.js` (:107). The cited :2–8 and :18–19 are unchanged. `production.ts` joins the same two lists.
    - `packages/reference-agent/test/entry.test.ts` moved with FIX.9's change: it gained the AC5 describe for `operator.workspaceInclude`. This contract reads it as unchanged.
    - `packages/reference-agent/test/headless-bin.test.ts` and `packages/reference-agent/test/packed.test.ts` moved with T100e's change and close: the unconfigured refusal, the static binding check and the shipped `bin`'s pins read as cited. FIX.11 changed neither; `packed.test.ts`' pins follow this ticket's version and digest.
  - **The versions there:** `sdk` 0.20.0, `reference-agent` 0.11.0, `authority` 0.13.0, `ledger` 0.19.0.
  - **ADR-404** is free at 5727b421 (ADR-401 to ADR-404 are held for FIX.9 to FIX.11a; FIX.12 took ADR-405 out of turn).
  - **The host-resource cap** in force when its START is written binds this ticket's worker, as its START gives.

**What happened** (read at 944c5674, in T100e's worker returns and in review A of this insert; notes.md and its addenda give the evidence):
- **No configuration document exists.** T100e's `bin` loads none, and no spec row or layout member names one (review A, finding 11). The layout names `trust/` for "the C0 operator admission records" (`packages/deployment/src/layout.ts:39–40`), and the operator policy file sits there (`packages/sdk/src/defaults/host.ts:123`, `${layout.trust}/policy.json`).
- **No production `run` exists.** `createReferenceEngine` requires `run` (`packages/reference-agent/src/engine.ts:132`), and nothing builds a production `LiveRuns.run(launch)` (`packages/sdk/src/defaults/composed-engine.ts:113–140`). T100e's `bin` refuses `config_invalid` at `["bindings", "identity"]` or `["bindings", "run"]` (ruling 1 for T100e, point 2).
- **The include floor keys on residency.** The sandbox's floor (`packages/sandbox/src/materialize.ts:170–179`) reads residency from the definition's mediation (`packages/sdk/src/defaults/composed-run.ts:804–818`; `run-approvals.ts:71`). The admission mode reaches only authority's admission facts (`packages/authority/src/policy.ts:533–538`) and its floor (`floor/unattended-unsandboxed`, `floor.ts:543–546`). So a run configured `unattended` over the attended coding definition would still admit a covered include (review A, finding 1).

## Load (read these — do not re-read others)

- **The spec:** REQ-SEC-518 (`docs/2_canonical_spec.md:2092`), REQ-PLAT-508 (:2555), REQ-DX-317 (:4113), REQ-DX-320 (:4116), REQ-ARCH-1500 (:2292); U2 §5.1 (`docs/design/U2_reference_agent_cli.md:374–410`).
- **The ADRs:** ADR-301, ADR-311, ADR-371, ADR-373, ADR-375, ADR-376, ADR-377, ADR-399, ADR-401, ADR-403.
- **The code, in `reference-agent`:**
  - `src/engine.ts` (`ReferenceConfig`, `CONFIG_SCHEMA`, `ReferenceBindings`, `BINDINGS`, `hostAuthority`, `createReferenceEngine`), `src/headless.ts`, T100e's `bin` and its start refusal (ADR-399), FIX.11's `src/installation.ts` (the owner-only check, `productionIdentity`), `src/target-manifest.ts`;
  - T100e's `headless-bin.test.ts`, `test/packed.test.ts`, T96b's `test/fixtures/headless-child.mjs`, `test/composed-world.ts` (`TARIFF`, `CAPABILITIES`, `LIMITS`), `test/flow-support.ts`.
- **Elsewhere:** `contracts`' `src/factory.ts:69` (`validateConfig`); `sdk`'s `src/defaults/composed-engine.ts:113–140`, `src/defaults/composed-run.ts` (`ComposedRunRequest`, `ComposedRunSeams`), `src/defaults/host.ts:108–127` and `src/defaults/policy-files.ts:92–150` (the bounded read); `deployment`'s `defaultLayout`.
- **The records:** `docs/tickets/DEFERRALS.md` D-T96b-1 and D-T96b-3; `docs/tickets/00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.

## In scope — deliverables

1. **The configuration document** (`reference-agent`, a new `src/production.ts`; FIX.9 drafter ruling 2, point 4).
   - **The file:** `reference-agent.json` in the layout's `trust/` directory (`deployment.defaultLayout(host.facts()).trust`), beside the operator policy file. The name:
     - places it in the directory the layout gives the C0 operator's admission records, which an operator already writes for `policy.json`;
     - names the part that reads it, so it is never taken for a policy layer (`readPolicyFiles` reads only the two policy files, `host.ts:122–125`) or for FIX.11's `installation.json`;
     - ends `.json`, parsed with no reviver, as a policy file's `.json` is.
   - **How it is read:** once at start, by the `bin`, before any binding is built, through FIX.11's host-port member `operatorFile(layout, "reference-agent.json", 65_536)`: `trust/` checked on its `lstat` and the file on the opened handle's `fstat` (opened `O_RDONLY | O_NOFOLLOW | O_NONBLOCK`; no link, the process's uid, `(mode & 0o077) === 0`); at most 65,536 bytes, read as at most 65,537 so a file that grows is still refused before any parse; fatal UTF-8; `JSON.parse` with no reviver, which makes a `"__proto__"` member an own data member, never a prototype, so the closed schema refuses it; then `validateConfig` and the configuration check (deliverable 3). `CONFIG_SCHEMA`'s `scope` and `profile` are open objects (`engine.ts:118–119`), closed later by the composition's schema (`sdk`'s `live.ts:141–151`) and the supervisor's profile check. Duplicate keys keep the last, and every check reads the parsed value.
   - **The reader.** No landed reader fits as it is: `readPolicyFiles` reads only the two policy layers and runs `parsePolicy` on each, and its `open(path, "r")` follows a link (`policy-files.ts:99`). The reference agent's source may import no built-in and parse no text (`scan.test.ts:2–8`, :18–19), so the document is read by FIX.11's host-port member, in `readPolicyFiles`' bounded form with FIX.11's owner-only check, and with no new dependency; `src/production.ts` holds no read.
   - **Absent** (`ENOENT` only): the `bin` keeps T100e's typed start refusal exactly (an unconfigured installation). A symbolic link at the name, dangling or not, fails the open and is refused at `["config", "mode"]`, never read as absent.
   - **Refused `config_invalid`:** at `["config"]` for a file that is not UTF-8, not JSON or over the cap; at `["config", "mode"]` for one that is a symbolic link, not a regular file, not the process's uid's, or reachable by its group or others, or that sits in a `trust/` that fails FIX.11's directory check; and at `validateConfig`'s own `["config", …]` paths. No refusal names a host path or the document's content.
   - No path of its own from argv or an environment variable: the path is the layout's (`defaultLayout(host.facts())`), whose home the host port reads through `homedir()`, as for `policy.json`. No default for any member.
2. **The `runs` member.** `ReferenceConfig` gains `runs`: `limits`, `workspace` (absolute and resolved), `admission` (`mode` and `channel`), `capabilities` and `tariff`, each in `CONFIG_SCHEMA` (`additionalProperties: false`), with no default.
3. **The configuration check** (REQ-SEC-518's floor at configuration; FIX.9 drafter ruling 2, point 2). After `validateConfig`, a configuration that sets both a non-empty `operator.workspaceInclude` and `runs.admission.mode: "unattended"` is refused `config_invalid` at `["config", "runs", "admission", "mode"]`, before any binding is called. It runs in the `bin` before it builds a binding, and in `createReferenceEngine`'s configuration step. The `bin`'s only `run` is the production one, whose admission facts come from `runs.admission` alone, so the check holds the floor for it; a resume or the sweep reopens the start's recorded mode (`authority`'s `admit.ts:268`), so neither pairs a recorded include with a later `unattended`. An embedder's own `ReferenceBindings.run` sets its own admission facts, for a start, a resume and the sweep (`sdk`'s `composed-engine.ts:138–139`, :643–644; `engine.ts:292–297`), and no configuration check sees them: that is the direct-composition case of FIX.9's OPEN FINDINGS line (ledger lines § 6.5). Neither landed floor changes; FIX.9's OPEN FINDINGS line (owner the coordinator, routed to REC.2) records a direct `sdk` embedder's case.
4. **The production `run`** (`src/production.ts`). `LiveRuns.run(launch)` from the configuration's `runs` member:
   - **the request:** `limits`; the placement `{ id: <a shipped constant>, workspace: [runs.workspace] }`; the admission facts `{ mode, channel }` from `runs.admission`, the launch's `principal`, and `writableRoots: [runs.workspace]`;
   - **the seams:** `model: { endpoint: config.model.endpoint, capabilities: runs.capabilities }`, `tariff: () => runs.tariff`, `decisions: {}`;
   - no wrapper and no sandbox override.

   When it is built, a missing member, or a `workspace` that is not absolute and resolved, is refused `config_invalid` at that member's path. Every other value is refused by the run's own start codes, unchanged.
5. **The `bin` starts when configured.**
   - **No document:** T100e's refusal stays exactly as landed.
   - **Configured** (both `operator.designation` and `runs` present): the `bin` checks the document, builds FIX.11's `productionIdentity` and the production `run`, and starts over the production composition.
   - **Only one present:** refused `config_invalid` at the missing member's path.
6. **The versions and docs:** `reference-agent` 0.11.0 → 0.12.0, with its target manifest's version and declaration digest recomputed; the README's configuration and start paragraphs, which name the document's path and members.
7. **ADR-404**, citing ADR-301, ADR-311, ADR-373, ADR-375 to ADR-377, ADR-399, ADR-401 and ADR-403 without amending them. It records the document's path and name, the configuration check, and the open choices below.
8. **The records** (AC8).

## Out of scope

- **Landed in the earlier parts:** FIX.9's include setting, FIX.10's plan artifact and store roots, FIX.11's installation record and `productionIdentity`.
- **Other changes:** any change to `contracts`, `sdk`, `sandbox`, `authority`, `deployment`, the fixture format or the spec. Neither landed floor changes.
- **The live legs:** T101 to T105 at GATE-LIVE-0. T105 runs the packed `bin` over the production composition.
- **The net-grant hang** that T100e's worker saw (the coordinator's routing).

## Acceptance criteria

- [ ] AC1 — **The configuration document** (deliverables 1 and 2). In a new `test/production.test.ts`, over a host binding whose facts name a per-test temporary home:
  - **absent:** the start answers T100e's refusal, unchanged;
  - **present and valid:** the document at `trust/reference-agent.json`, mode 0600, gives the configuration it holds;
  - **refused at `["config"]`:** a file that is not UTF-8, not JSON, or over 65,536 bytes;
  - **refused at `["config", "mode"]`:** the file at 0644; a symbolic link in its place pointing at a valid owner-only document; and `trust/` at 0755;
  - **refused at `validateConfig`'s path:** an unknown member, a top-level `"__proto__"` member, and a `runs` member off its schema.

  *(deterministic · layer: fixture-verified)*
- [ ] AC2 — **The configuration check** (deliverable 3). A non-empty include with `runs.admission.mode: "unattended"` is refused at `["config", "runs", "admission", "mode"]`, and a binding spy is never called. The same include with `interactive`, and an empty include with `unattended`, pass the check. `createReferenceEngine` refuses the same configuration before any binding is called.

  *(deterministic · layer: fixture-verified)*
- [ ] AC3 — **The production run** (deliverable 4). For a launch:
  - **the inputs:** `run(launch)` gives the request and seams the configuration names (the limits, the placement over `runs.workspace`, the admission facts with the launch's principal, the model endpoint and capabilities, the tariff), with no wrapper and no `sandbox`;
  - **refused `config_invalid` when it is built:** each missing `runs` member at its path, and a relative or unresolved `runs.workspace` at `["config", "runs", "workspace"]`.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — **The `bin` starts when configured** (deliverable 5).
  - **In process:** an engine created with the production `identity` and `run` over the case's injected host (its home a per-test root, never `createCompositionHost()`'s real readers in process) and a transport that is never dialled, starts, and a request naming an unknown definition is refused before any model call, with its exit code.
  - **As a process:** in T100e's process-case form, the built entry is run with `HOME` a scratch root and a configured installation (the document and FIX.11's record under that root). It answers the same refused request with its exit code and stderr code, under T100e's network denial, and no `sandbox-exec` runs, since nothing is placed.
  - **Unconfigured:** T100e's start-refusal case passes unchanged.
  - **Partly configured:** refused `config_invalid` at the missing member's path.

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — **The census and the gates.**
  - `tooling/test/scripted-slot.test.mjs` stays green: the production run binds no wrapper.
  - No computed import is added (REQ-DX-104).
  - T97c.1's secret census, the composition census and the egress kit are unchanged.
  - Every landed assertion named in § Notes passes.

  *(deterministic · layer: engineered)*
- [ ] AC6 — **The versions** (deliverable 6). `reference-agent` is 0.12.0. Its target manifest's version and `TARGET_DECLARATION_DIGEST` are recomputed, after the worker first reproduces the landed digest (FIX.11's; ADR-373). `packed.test.ts`'s pins follow. No other package moves, and `pnpm-lock.yaml` does not change. *(deterministic · layer: engineered)*
- [ ] AC7 — **The style gate.** `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0. New and changed code follows `docs/contributing/style.md`. Its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class. Each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`. *(deterministic · layer: engineered)*
- [ ] AC8 — **The records** (deliverable 8). At the close:
  - D-T96b-3 takes a note: the production bindings have landed, and the row stays OPEN until T105 runs the packed `bin` (ledger lines § 5.1);
  - D-T96b-1 takes a note (§ 5.2);
  - no row opens or flips.

  *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This ticket stamps no requirement id. The packed `bin`'s cells are claimed live by T105. § Notes names the ids it binds.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:** the reference agent composes `sdk`'s `LiveRuns` and FIX.11's identity from public exports, and adds no mechanism; no new graph edge.
- **enforced safety by default.** Each check comes with the case that fails without it:
  - **the configuration is owner-only and bounded:** AC1, with M1 and M2;
  - **no unattended include:** AC2, with M4;
  - **no hidden default:** AC1, AC3 and AC4's refusals, with M3;
  - **no ambient read:** the per-test home, and the scratch `HOME` of AC4's process case;
  - **no production wrapper:** AC5.
- **one ledger identity:** no record kind or schema changes.
- **secrets:** fake credentials only. The production transport is never dialled in a case.
- **live-first acceptance:** no LV cell is claimed here.
- **reserved strings:** `config_invalid`, `seam_missing` and T96's exit codes, exactly as landed.
- **precedence and the settled-wording table.**
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The design points and open choices** (notes.md and its addenda; the coordinator rules each at the insert):
  1. **The workspace comes from the configuration.** U2 §5.1 lists a "cwd/workspace binding" among a headless request's fields, but ADR-375 decision 1 makes the host's `run` binding the workspace's source at C0. The configuration's `runs.workspace` is deterministic, and reads no ambient state. The process's working directory is the alternative.
  2. **The admission mode is configured.** `runs.admission` names `mode` and `channel`, with no default: a headless start has no terminal (REQ-DX-317), and the operator decides between attended and unattended. The configuration check holds REQ-SEC-518's floor for `unattended` (deliverable 3), since the include floor keys on residency, not the mode.
  3. **The document's name and place** (deliverable 1). One document per part in `trust/` keeps the operator's files together, and the name keeps it apart from the policy layers.
  4. **The owner-only check and the read are FIX.11's host-port member,** since the reference agent's source may import no built-in and parse nothing (`scan.test.ts`), and `sdk`'s host reads live in its host port (FIX.11, deliverable 4).
- **The consumers.** T105 runs the packed `bin` over the production composition, with the document and the installation record under a scratch home. T102 and T104 take the include from FIX.9's driver route (the world's configuration and `Injection.workspace`), never from this document.
- **Landed assertions reading the changed paths:**
  - `headless-bin.test.ts`: the unconfigured refusal, unchanged, and its static check that the `bin` calls only the binding over `createReferenceEngine` and `createCompositionHost()` (T100e's AC2). Build the configured start in `src/production.ts`, reached through the shipped binding, so the `bin` file and that check stay unchanged; if the `bin` file must change, convert the check in its own commit (BM-TEST-01) and name it in the PR. Its packed-`bin` cases run with `HOME` a scratch root; one that inherits the real `HOME` gets a scratch one, since the `bin` now reads and writes under it;
  - `scan.test.ts`: its pinned file and import lists gain `production.ts`, and nothing else in it changes;
  - unchanged: `entry.test.ts`, `policy.test.ts`, `packed.test.ts` (the pins follow), the cold-start, first-run and headless-child fixtures, and `release-gates/abort.mjs`.
- **The kits:** `pnpm test` for `reference-agent`; T97c.1's secret census; `tooling/test/scripted-slot.test.mjs`; the composition census.
- **Versions:** `reference-agent` 0.11.0 → 0.12.0, a minor. It is private, and no package depends on it.
- **ADR owned:** ADR-404. It supersedes no clause (BM-ADR-01).
- **Ids bound, not stamped:** REQ-SEC-518 (T48), REQ-PLAT-508 (T31), REQ-DX-317 and REQ-DX-320 (T96).
- **Ruled:**
  - worker ruling 1 for T100e (point 2);
  - worker ruling 4 for T100e (the names);
  - FIX.9 drafter ruling 2 (points 2, 4 and 6);
  - FIX.9 drafter ruling 3 (point 7).
- **Stop clauses** (stop, commit the work so far green, and return with the evidence):
  - Starting the configured engine places a sandbox or probes the backend. Never stub the real backend.
  - FIX.11's owner-only check cannot serve the document as it is, or the read needs a change outside `reference-agent`; the coordinator rules.
  - A change outside `reference-agent` would be needed.
  - The measured count passes the checkpoint's stop-past figure.
- **Host safety.**
  - Loopback only, and per-test roots. The process case's `HOME` is a scratch root, never the real home.
  - No wall-clock sleep: the composition's clock, and T100e's timers in its process-case form.
  - Fake credentials only. The production transport is never dialled.
  - No real `sandbox-exec`: nothing is placed in AC4.
  - The host-resource cap in force when the worker's START is written, as that START states it (FIX.9 drafter ruling 3, point 7).
  - Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx`, a package-manager exec, `cd` in an env script, `..` in a redirect target, or a redirect into `/tmp` (chain notes, T69). Give every validator run `--json` into scratch.
- **Anchors to re-confirm at the base:** T100e's `bin` and its refusal (ADR-399); FIX.11's owner-only check and `productionIdentity`; `CONFIG_SCHEMA` as FIX.9 and FIX.11 left it.
- **Size.** Raw counts, priced at 3.4 times with 2.9 beside it, the source and the cases apart (notes.md and its addenda).

  | file | raw | at 3.4 times | at 2.9 times |
  |---|---|---|---|
  | `src/production.ts` (new): the module doc 5, the document reader 14, the run 26, the refusals 6 | 51 | 173 | 148 |
  | `src/engine.ts`: `runs` with its docs 8, `CONFIG_SCHEMA` 18, the configuration check 6 | 32 | 109 | 93 |
  | T100e's `bin`: read the document, keep the refusal when absent, bind both | 12 | 41 | 35 |
  | `src/index.ts` (the export) | 1 | 3 | 3 |
  | `src/target-manifest.ts` (version and digest), `package.json` and `README.md` | 10 | 34 | 29 |
  | **source** | **106** | **360** | **307** |
  | `test/production.test.ts` (new): header 12, AC1 22, AC2 10, AC3 30, AC4 in process 18, partly configured 6 | 98 | 333 | 284 |
  | T100e's process-case file: AC4 as a process | 26 | 88 | 75 |
  | `test/packed.test.ts` (the pins) | 2 | 7 | 6 |
  | **cases** | **126** | **428** | **365** |
  | **FIX.11a** | **232** | **789** | **673** |

  The API reports and the lockfile are generated or unmoved, and not counted. The run mutants are not committed.
  - **At the measured rates, by class:**
    - **the source** at FIX.5's 1.6 to FIX.7's 2.5: about 170 to 265;
    - **the cases** at 2.5 to T100c's 3.0: about 315 to 378;
    - **together:** about 485 to 643. FIX.6's 1.8 overall gives about 418, T100d's 2.6 about 603 and T100c's 3.0 about 696.
  - **If FIX.11 passes FIX.9's resume case on,** it comes here: about 258 raw, about 877 at 3.4 times.
- **The run mutants** (run, not committed; each fails the cases named):
  - **M1:** the owner-only check is skipped: AC1's mode cases fail.
  - **M2:** the size cap is skipped: AC1's over-cap case fails.
  - **M3:** an absent document is read as an empty configuration: AC1's absent case and AC4's unconfigured case fail.
  - **M4:** the configuration check is skipped: AC2 fails.
  - **M5:** the production run binds a wrapper: AC5's scripted-slot check fails.
- **The worker's checkpoint.**
  - **What comes first:** the source, the header, AC1 and AC2 (the document and the check). That is about 150 raw, about 510 at 3.4 times and about 435 at 2.9. Then the worker measures, and states the measured figure.
  - **The rest** is about 82 raw: AC3, AC4 in process and as a process, partly configured, the pins.
  - **The stop-past figure:** about 679 (1,050 × 510 / 789). Past it, the worker commits the work so far, green, and returns PLAN-CHECK. The measured count is never multiplied.
  - **The named cut.** AC4's process case (about 26 raw, about 88 at 3.4 times) goes to T105, which runs the packed `bin` as a process anyway, and T105's note says so (ledger lines § 7).
- **Why this is an insert.**
  - T100e's worker stopped at planning on the production bindings, and worker ruling 1 for T100e routed them to a fix before T101.
  - FIX.9 drafter ruling 2 defined the configuration's source and its floor, and split this part from FIX.11 by size.
  - So T105's packed `bin` starts over the production composition from one owner-only document, and no shipped configuration admits an include in an unattended run.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
