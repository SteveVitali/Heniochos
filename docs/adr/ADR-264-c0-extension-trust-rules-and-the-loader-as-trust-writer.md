# ADR-264: The C0 extension trust rules, and the instructions loader as the C0 writer of `trust`'s facts

- **Status:** Accepted
- **Date:** 2026-11-25
- **Ticket:** T80
- **Requirement ids:** REQ-SEC-302, REQ-SEC-303, REQ-SEC-313, REQ-SEC-314, REQ-SEC-322, REQ-SEC-326, REQ-SEC-342, REQ-ARCH-810
- **Spec:** §9.2 (`instructions`), §8.3 Tiers as amended (Amendment 1, A-13; operator, OQ-08; `a1-amendment-record.md` E018), §9.3 Tiers as amended (A-16; OQ-14; E019, R38b, R38a), §3.7 "Extensions at C0"; S6 §3.4, §3.6, §3.8, §7.2 and S6:972–1007; X2:902; X1 `event-registry.csv`:406–412 and X1r1 `canonical-event-registry.csv`:4544–4574. Owns SD-142 and A-13. Coordinator ruling 1 for T80 (2026-11-25).

## Context

Round 1 has no `trust` part: `trust` is C1 (package-graph.csv row 22). The trust rows still have C0 slices, and §8.3 as amended says who carries them at C0: "the round-1 instructions loader writes `trust.admission.proposed`, `trust.admission.recorded` and `trust.admission.status`, and `trust` stays their semantic owner ... Admissions live in the run store's authority stream, `tools-mcp` reads them through a `contracts` seam, and a revoke is a configuration change recorded at the next admission."

T11 shipped `heniochos/admission@1` at a minimal shape: store scope, id, subject, evidence, policy, state and `tcb`. REQ-SEC-314 lists the record's fields as subject, placement, scope, capability summary, requests, MCP mappings, members, evidence, expectations, `tcb`, decider and supersedes. `compose.plan.bound` named no admission, and `instructions` imports `contracts` only (graph row 30).

## Decision

### A-13: the writer, the stream, the seam, revoke as configuration

- **The writer and the producer.** At C0 the `instructions` part writes five `trust.*` kinds; `trust` stays their owner in the kind table.
  - ADR-103 has the store append a kind only under its owner's producer part, and `ledger`'s append test takes each stated draft's producer from the kind table. So every `trust.*` draft is appended under producer part **`trust`** (`TRUST_PRODUCER`), never `instructions`.
  - `trust` is a part id (`partIds`), so the ledger resolves the owner. `trust.*` has no R1 family, so the kind takes its stated tier (taxonomy.ts), and a C0 entry loads at a C0 registry. The ledger's code is unchanged.
  - A writer context and a run writer attribute drafts by part. So the composition creates the run, and the journal's writer context, with `{ part: "trust" }` among their producers. `ledger`'s journal test shows that a run created without it refuses a load fact with `owner_mismatch`.
- **The stream.** The admission facts go to the principal's authority stream in the run store: `{ kind: control, ref: { scope, partition: <principal>, domain: authority, stream: "trust-admissions" } }` (`admissionStream`). This is the authority-domain control stream S6 §3.8 and X1r1 place them in ("admission events in principal control stream"; registry streams `control`), not a run's stream, because no run causes them.
  - The loader commits there through the injected `contracts` `ScopeJournal` (T58), which `ledger` implements over its own transaction (`scopeJournal`). So `instructions` keeps its one `contracts` edge.
  - The load facts, `trust.load.verified` and `.load.refused`, belong to the run that loaded (registry streams `run`), and go into its run group.
- **The read seam.** `AdmissionReader` (contracts `authority/seams.ts`) has one method: `current(subject)` returns the `active` admission of a tree or binary digest as its current `admission@1`. The loader implements it over the stream it writes (`admissionReader`), and `tools-mcp` (T82) takes it injected.
- **Revoke as configuration.** At C0 an admission is the principal's configured decision. At the next admission, `reconcileAdmissions` records every active or superseded admission the configuration no longer lists as `trust.admission.status{revoked, cause: principal}`. The reader then serves it no more, and no configuration file is current authority on its own.

### SD-142: `admission@1`, the tree digest, and the C0 emission

- **`admission@1`, extended in place.** REQ-SEC-314's members join as optional fields: `placement`, `admissionScope` (S6's `scope.level`, with `trustSet` and `definition`; `scope` stays T11's store scope), `capabilitySummary`, `requests`, `mcp`, `members`, `expectations`, `decider` and `supersedes`. No sibling schema id is added. T22's records, which carry none of them, still validate.
  - The record's references gain bounded schema ids (256 characters), so the record is a bounded body: 14,822 bytes.
  - Every member is structural. A path, an argv, a tool list or a description is content, so it enters only as a digest. The capability summary and the MCP mapping are digests over their surfaces, and the declared permissions are `{ source, as, digest }` entries (at most 16, `ADMISSION_LIMITS`).
  - The id is the digest of the record without its id and state (S6 §3.4: `digest(canonical(record minus id, status, statusHistory))`; `admissionAddress`), so one changed field changes the address.
  - The status history is the `trust.admission.status` records: `active` → `superseded`, `revoked` or `quarantined`; `superseded` → `revoked` or `quarantined`; `revoked` and `quarantined` are terminal (`ADMISSION_STATUSES`). `foldAdmissions` refuses a rewrite: a second record under one id, an id that is not its content's address, or a transition the history cannot take (`admission_rewrite`, `digest_mismatch`).
  - An `active` record reads as the T11 state `admitted`.
- **The subject.** `executable { closure, installedTree, transport }`.
  - `closure` names `heniochos/instructions/extension-identity@1`, whose digest covers the scheme below, and the identity's digest.
  - `installedTree` is the tree of a skill or plugin, the installed tree of a package, or the package of a stdio server.
  - `transport` is a stdio server's executable digest. For a tree alone it is the same tree: at C0 the local copy is what was delivered, and registry integrity is C1. This is a C0 reading for REC.2.
- **The tree digest.** `treeDigest` is `sha256` over the canonical JSON of every entry, in byte order of its path:
  - a directory by path;
  - a regular file by path, size and `sha256`.

  There is no exclusion list: dot files, `.git`, `node_modules` and the rest all count. A link or special file is refused (`path_ambiguous`), never followed or skipped. Each file is read once, bound to its listing's identity, through T53's `InstructionFiles` port (`O_NOFOLLOW`). The C0 caps are 4,096 entries, depth 32 and 64 MiB (`TREE_LIMITS`). File modes are not in the digest, because the port reports none (REC.2).
- **Digest identity** (REQ-SEC-302): skill → tree, plugin → tree, package → installed tree, stdio MCP server → binary and package (`IDENTITY_DIGESTS`).
  - A range, `@latest`, tag, branch or path input is resolved once, through an injected `ExtensionResolver`, to an installed location, and then digested. It never appears in the identity. A `digest` input must equal what is installed.
  - An HTTP MCP server is refused `feature_unavailable` before anything is resolved or read (A-16).
- **The load recheck** (REQ-SEC-303). `verifyLoad` recomputes the tree from the bytes it reads once, before any byte runs or enters context, and hands on exactly those bytes, with `trust.load.verified`, only on a match. A mismatch, an unreadable tree (digest `unknown`, never made up) or an admission that is not active refuses, with `trust.load.refused{issue}` (`digest_mismatch`, `not_admitted`, `revoked`).
- **No install path** (REQ-SEC-313). This is T15's decision at this part's own seam (ADR-087), with no tooling import:
  - the code `install_script` (the code part of `trust/install_script`);
  - T15's reasons: `lifecycle-script`, `native-build-step` and `admitted-step-not-executable-at-c0`;
  - T15's six hooks (`installHooks` and `sourceInstallHooks`) and `binding.gyp` or `gypfile`.

  A declared install step is refused before anything is resolved. The part imports no process-spawning module, and `offersInstall` finds no install tool among `tools`' built-ins (tooling test). A run-written file is an unadmitted candidate, so it is inert.
- **Requests and inertness** (REQ-SEC-322, REQ-SEC-326). `allowed-tools` and declared permissions are recorded as requests, and MCP annotations and catalog descriptions as claims, each by digest. Nothing a placement or decision reads depends on them.
  - A code-bearing repository resource loads only under an active admission, at workspace scope or higher, naming its digest (`selectLoadable`). A definition-scope admission does not count. After the set's digest changes, the new and changed members are inert, and the unchanged keep their records.
  - Workspace scope never places in process. In-process placement needs machine scope and `tcb` (code `scope`).
- **Re-consent** (REQ-ARCH-810, C0 slice). An update whose capability summary or expectations differ from the active record's is refused `summary_changed` until a consent naming the new digests is given. When both are unchanged, it needs none. The update supersedes the old record with `cause: update`.
- **The C0 kinds.** These are REQ-SEC-342's C0 slice, with S6:998 "C0 (load events)" and §8.3 as amended. All are audit, tier C0, with no content slots and producer `trust`:

  | kind | stream | maxBodyBytes | body |
  |---|---|---|---|
  | `trust.admission.proposed` | control | 315 | `heniochos/trust/admission-proposed@1` |
  | `trust.admission.recorded` | control | 14,822 | `heniochos/admission@1` |
  | `trust.admission.status` | control | 330 | `heniochos/trust/admission-status@1` |
  | `trust.load.verified` | run | 257 | `heniochos/trust/load-verified@1` |
  | `trust.load.refused` | run | 282 | `heniochos/trust/load-refused@1` |

  Two kinds stay unstated:
  - `trust.verification.performed`: C0 admission is digest-only, with no `verify` step (§3.7), so the verification event is C1.
  - `trust.workspace.evaluated`: the workspace admission flow is C1 by REQ-SEC-326's tier ("later: C1 admission"; INJ-07g: "admission itself is C1"). C0 returns inertness typed, and records no evaluation.

  REQ-SEC-342's part-table cell reads "later: C1 admission events", while §8.3 as amended has the loader write the three admission facts at C0. Both are read as one split: the C1 admission flow (verify, propose with consent presentation, the workspace evaluation) is later, and the three facts of a C0 configured admission are written now. No kind is added or invented.
- **`compose.plan.bound`.** `planBinding` gains an optional `trust { admissions, domains }`. `resolvePlan` lists the admission ids of in-process instances, beside the plan digest and never in it. C0 places nothing in a component host, so `domains` is empty. A run that relied on no admission keeps its binding unchanged.

### The contracts move

Each additive form went through the sources and the generators, and `pnpm semver` sized each against HEAD:

| form | change | gate verdict |
|---|---|---|
| (a) | `admission@1` gains REQ-SEC-314's members as optional fields | major: `signature-changed` on `AdmittedSubject` and `AdmissionSelection`, and 7 authority types reprinted |
| (b) | `planBinding` gains an optional `trust`, so `RunHeader.plan` carries it | major: `signature-changed` on `PlanBinding`, `PlanBound`, `RunHeader`, `RunSpec` and `SpawnRequest` |
| (c) | `RunHeader` gains its own optional `trust`, with `planBinding` unchanged | major: `signature-changed` in the authority, harness and run reports |

No form was sized minor. So `contracts` is 0.32.0, breaking (START rule 4; ruling 1, point 3), with every peer range at `^0.32.0` and `CONTRACTS_MAJOR` and the reference literal at `0.32`.

## Consequences

- `tools-mcp` (T82) reads admissions through `AdmissionReader` and refuses an HTTP MCP server at its client too. T81's skill loader uses `identify`, `verifyLoad` and `selectLoadable`, and T81's `instructions` kit runs `TRUST_CASES` (`packages/instructions/test/trust-cases.ts`).
- T94 binds the rest (D-T80-5):
  - the journal and its writer context with `{ part: "trust" }`;
  - the run's producers with `{ part: "trust" }`;
  - the resolver over the installed-extension directory;
  - the reader into `tools-mcp`;
  - `offersInstall` over each compiled surface;
  - `checkAdmissionStore` over the configured store and the compiled profiles;
  - `resolvePlan`'s binding into `RunHeader.plan`.
- `compose.plan.bound`'s `maxBodyBytes` rises from 2,164 to 54,681, under the stores' 65,536-byte record limit.
- **For REC.2:** the transport reading for local trees; the absence of file modes from the tree digest; `admissionScope` beside T11's store `scope`; Appendix A names `contracts` as REQ-ARCH-810's part while the C0 rule lives in `instructions`; and the C0 revocation cause `principal` for a configuration removal.

## Alternatives considered

- **A sibling record** (`heniochos/trust/admission-entry@1` wrapping `admission@1`). It was additive, but it was refused: the reserved-strings invariant and D-T3-4 extend the schema id and never add a parallel one.
- **A `compose.plan.bound@2` body.** The header group builds `compose.plan.bound` from `RunHeader.plan`, so a new body could not reach a kernel run's header without a `RunHeader` member, form (c), which sizes major too.
- **An `owner` override to `instructions`** in kind-fields.json. Refused: an override is allowed only when the census owner names no part, and `trust` is a part. The A-13 text also keeps `trust` as owner.
- **Stating `trust.workspace.evaluated` at C0.** It is not in REQ-SEC-342's C0 slice or §8.3's three facts, so it waits for the C1 workspace admission.

## Revisit trigger

Reopen this when `trust` lands as a part (C1), which takes over the writer and the stream; when REC.2 rules on the transport or file-mode readings; when T82's MCP client needs more than `current(subject)` from the reader; or when a store's record limit falls below `compose.plan.bound`'s 54,681-byte bound.
