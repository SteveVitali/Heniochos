# T94n.4a: the drafter's notes

Drafted 2026-12-07T07:24:53Z from the START `_coordinator/2026-12-07-T94n.4a-drafter-start.txt` (SHA256 `95ce4ec0f654fe3fd066f3808ca58895b036dc2c9ad258800ebc0439e8d0c3d5`). Rounds 1 and 2 read the code at 99006e48, and ruling 3's revision at 04c139b3 (T94n.3's close, PR #150). From ruling 5's revision every code claim is at dd1f59e1 (T94n.4's close, PR #151), read with `git show dd1f59e1:<path>`. T94n.4's code is landed there, so no claim rests on its drafts.

Revised 2026-12-07T07:43:15Z under the coordinator's ruling 1 for T94n.4a (`_coordinator/2026-12-07-T94n.4a-ruling-1.txt`, SHA256 `6b17bcb4ee8a7d51afcf6204f9dd1d1d43e6c948f193115c689f95922029ea4a`), as its point 6 gives:
- the view is form (a): form (b)'s members, cases and version move are removed;
- the REC.2 reading and the Out of scope line are added;
- the size is re-priced.

Ruling 2 (`_coordinator/2026-12-07-T94n.4a-ruling-2.txt`, SHA256 `86dd67b5cc619d83f256ea1f5549279556a4f3d506f53f461d53c63b9b49a421`) kept `IssuedR2` and accepted the REC.2 wording (§ 2.4).

Revised 2026-12-07T08:36:50Z under the coordinator's ruling 3 (`_coordinator/2026-12-07-T94n.4a-ruling-3.txt`, SHA256 `070189f7940ac0811dbea4cd1f198a6e72ad746f063098f0556ea266478868d0`), on review 1 (`review-1.md`, SHA256 `1496e43ffb2993fc7c1deca43be32bb2cfc888c8626cdd619b01400f7b2ac545`), from the review-applied drafts (contract `42725b33…`, ledger lines `4782324f…`, notes `ee9e6f3a…`, each verified):
- point 2, a route-mode ask is refused (§ 3.2);
- point 3, only an `exec` placement's ask mints (§ 3.3);
- point 4, every `file:line` is at 04c139b3 (§ 8);
- point 5, the size is re-priced (§ 9);
- point 6, the validator's run (§ 10).

Ruling 4 (`_coordinator/2026-12-07-T94n.4a-ruling-4.txt`, SHA256 `f7f5d984cbf39c8a6f3ed3feb81d11c62e580eb8d63154d12011a7f4fd0f260a`) accepted that revision.

Revised 2026-12-07T14:44:37Z under the coordinator's ruling 5 (`_coordinator/2026-12-07-T94n.4a-ruling-5.txt`, SHA256 `e87f43a3677b718ef4659ec16153794cfa9f815569edfb87c3ef02aefc9ea75e`), over T94n.4's close, dd1f59e1. T94n.4 was split by its worker ruling 1 (`_coordinator/2026-12-07-T94n.4-worker-ruling-1.txt`, SHA256 `6ccc3ac40b1e127fea3b0896a7da6d2182c5f4225eaf445f7a8a30e564352731`), its request-bound part moved to T94n.4b, after this insert. The revision starts from the ruling-3 drafts (`r3-revised/`: contract `63a44d17…`, ledger lines `ea7a91d0…`, notes `3a1cbb12…`, each verified):
- every `file:line` is at dd1f59e1, and the stub's claims are replaced by landed ones (§ 8.1);
- the registration follows `keystoreRecordSources`: `contracts` 0.35.4 → 0.35.5, `authority` 0.9.0 → 0.9.1, ADR-348 (§ 2, § 6);
- the seams with T94n.4's landed code, and T94n.4b's (§ 7);
- the landed assertions, with T94n.4's cases (§ 3.8);
- the size at the landed ratios and at 2 times (§ 9);
- the validator's run (§ 10).

## 1. The choices

1. **Two one-object bodies,** not unions. `grant-issued@2` is `grant-issued@1`'s run member with `basis: "default-ask"` in place of `carve` and `kind` narrowed to `net.connect`. `issued@2` is the v4 `Issued`'s run member with `basis: "default-ask"` in place of `carve`. So the schema itself refuses a revision-2 record of anything but decision 1's mint: no `standing`, no `once`, no other kind, no carve.
2. **`currentRevision` accepts `grant-issued@2`** through a module-internal table. Without it, B commits its group and then fails (§ 2.3). `AUTHORITY_EVENT_SCHEMAS` keeps revision 1, so `AUTHORITY_KINDS`, `checkAuthorityBody` and every test that holds them equal to the committed files are unchanged.
3. **The view is form (a), as ruled** (ruling 1 for T94n.4a, point 2). The v4 calls answer `unsupported-revision` for decision 1's issuance, and no public read is added (§ 2.4).
4. **Coverage is exact:** an egress-origin `default-ask` decision with no grant ids, answered `run`, whose effect requires one `net.connect` and nothing else, and whose broker record is a tunnel on the run's `exec` placement (ruling 3). The table checks its own invariants again (kind, scope, no expiry, nothing matching, unmatched `ask`).
5. **A credentialed miss is refused.** It requires `secret.use` beside `net.connect`, so one `net.connect` grant is not "exactly the approved request" (`plan.md` § 6, item 4). Ruled so (ruling 1 for T94n.4a, point 3).
6. **`derive` passes the grant by.** No product `src` calls `GrantTable.derive` at dd1f59e1 (`git grep '\.derive('` finds only `run-flow.ts`' flow-fact derive), but a child derived from it would compile to a tunnel permit in another run, so "scoped to the run" needs the exclusion.
7. **Compile, the broker and `egress` are unchanged.** The grant is an ordinary `net.connect` permit.
8. **The broker's record is read, not changed.** B folds `egress.request.decided` from the run's stream for the ask's mode and placement (§ 3.1 to § 3.4). No `contracts`, `egress` or `sdk` `src` change, and no public `authority` member.
9. **The cases** are five composed (`sdk`) cases and the part (`authority`) cases the contract's size table prices, with four mutants, plus the schema cases. The resumed cases follow T94n.2b's egress case with no `egressAsk` grant, in its file.

## 2. Design point 1: the record forms and their readers

### 2.1 The bodies

**`heniochos/authority/grant-issued@2`** (`GrantIssuedV2`, `contracts/src/sources/authority.ts`), beside `GrantIssuedSchema` (:1026–1039):

| member | form | from |
|---|---|---|
| `store` | `scope()` | `grantIssuedBase` :1015 |
| `grant` | `id("grant")` | :1016 |
| `holder` | `id("run")` | :1017 |
| `kind` | `Type.Literal("net.connect")` | narrowed from `literals(CAPABILITY_KINDS)` :1018 |
| `selected` | `contentRef()` | :1019 (a content slot, `kind-fields.json:8`) |
| `scopeDigest` | `digest()` | :1020 |
| `key` | `issuanceKey()` | :1021 |
| `basis` | `Type.Literal("default-ask")` | in place of `carve: object({ ask: id("grant") })` :1022 |
| `version` | `ordinal()` | :1023 |
| `grantSetDigest` | `digest()` | :1024 |
| `scopeKind` | `Type.Literal("run")` | the run member :1028 |

**`heniochos/approval-continuation/issued@2`** (`IssuedR2`, `contracts/src/sources/approval.ts`), beside `issuedRunOf` (:329–336): `issuedBase()`'s nine (`stage`, `result`, `key`, `winner`, `answerReceipt`, `resultRef`, `issuanceDecision`, `originTarget`, `originalDeadline`; :247–257), `scopeKind: "run"`, `selection: selectionRun()`, `authorization: grantAuthorizationRun()`, `grant: ref()`, and `basis: Type.Literal("default-ask")` in place of `carve: atomicGrantCarve()`.

**Bounds.** Each member uses the helper its revision 1 uses, so every string is bounded. `grant-issued@2` has no array, so its `maxBodyBytes` derives as for revision 1; `issued@2`, a result form and not a kind body, keeps `grantAuthorizationRun`'s `extensions` array (`approval.ts:305`). `basis` is a `DECISION_BASES` value (`sources/authority.ts:963`), so `checkAuthorityBody` (`kinds.ts:181–228`) passes it.

**Revision numbers.** `grant-issued` 1 → 2 for `authority.grant.issued` (`kind-fields.json:8`, `versions: [1, 2]`). `issued` 1 → 2 in the approval-continuation family; the family's own revision stays `heniochos/approval-continuation@4` (`vocabulary.ts:144`), as `grants-bound-body-v4@2` left it.

**Registration.** `grantIssuedRevisionSources` (in `sources/authority.ts`) then `issuedRevisionSources` (in `sources/approval.ts`), each in the form of `grantsBoundRevisionSources` (`approval.ts:1203–1215`: "Registered after every other source, so no earlier type's printed form changes"). Both go after `keystoreRecordSources`, the last group at dd1f59e1, in `SchemaSources` (:218–219) and `schemaSources` (:285–286). T94n.4b's `requestDecisionSources` follows them (worker ruling 1 for T94n.4).

**`api/admissions.json`.** Each new contracts type needs a row (`tooling/api/census.mjs:95–135`, `admission-missing`). The rows take revision 1's users and use: `GrantIssued`'s (`authority`, `trace`, `evals`; `ledger-payload`; admissions.json:198) and `Issued`'s (`authority`, `effects`, `identity`; `ledger-payload`; :237).

**What stays.** `IssuanceIssued` (`issuance-issued@1`, :995–1009) already records decision 1's issuance: its run member has `grants` (min 1) and no carve, and its `current.basis` is B's `revalidated` (`continuation.ts:449`). `APPROVAL_EVENT_BODIES` (`vocabulary.ts:148–159`) is the overlay map; only `kinds.ts:135` reads it, for `grants.bound`, and `approval.test.ts:295–304` holds its keys and values to the overlay CSV, so it stays. The v4 overlay `GrantIssuedBody` (`approval.ts:837–857`) is written by no C0 code and stays.

### 2.2 No breaking `contracts` change

- `IssuanceView` and `ContinueResult` (`authority/seams.ts:162–169`) are typed over `Issued`. Adding `IssuedR2` to either changes its printed form (`signature-changed`), so this draft does not.
- No `authority` view type over `IssuedR2` is added (form (a); ruling 1 for T94n.4a, point 2).
- So `contracts` sizes `export-added` only: `GrantIssuedV2`, `IssuedR2` and their sources' exports.
- Ruling 3's coverage adds no `contracts` member: it reads the landed `egress-request-decided@1` (`sources/egress.ts:217–241`).

### 2.3 Each reader

| reader | sees it? | how it reads or passes it by |
|---|---|---|
| B's commit callback (`continuation.ts:794–806`) | yes | Finds the grant through `foldJournal`'s `results` (:801–804). Needs `currentRevision` to hold, else it throws `ledger_unavailable` after the group commits, and the table never adds the grant (`grants.ts:561–566` follow `issue`). AC2's mutant. |
| `foldJournal` (:334–362) | yes | Not current → `priorKeys.add(k)` (:340–341), and every call on the key answers `unsupported-revision`. Current → filed as the key's `grant` (:350–354). |
| `foldRun` (:289–333) | no | Reads the run's stream; `authority.grant.issued` is on the authority journal (`kinds.ts:249`, "each in its effect's scope but `authority.grant.issued`"; `continuation.ts:168–172`). Extended to keep the ask decision's `origin`, `basis`, `grantIds` (:305–313), and the broker's recorded asks (§ 3.1). |
| `viewOf` (:479–585) | yes | Today's run branch reads `g.carve.ask` (:568–575), undefined at revision 2. It branches on the record's schema: revision 2 is never built as a v4 `Issued`, and nothing builds `IssuedR2` at this ticket (form (a)). |
| C's `preUse` and `check` (:823–925) | yes | `preUse` answers `unsupported-revision` for a revision-2 key. No C follows an egress B (ADR-318 decision 3; T94j.1 :183). |
| `standingGrants` (:175–188) | yes | Keeps `scopeKind === "standing"` only (:183), so passes it by. |
| stage A's fold (`stage.ts:381–390`) | no | Reads the run's stream (intents, decisions, requests, resolutions). |
| the mediator's fold (`mediator.ts:194–215`) | no | Reads `REQUESTED` and `RESOLVED` only (:202). Its history (`historyOf`, :268–316) reads B through `lookup` and, where it is not `visible`, gives the `answered` item only (:288–314). So decision 1's approval shows no `issued` item (REC.2 reading 5). |
| `revalidate.ts` | no | Reads `authority.decision.recorded` and `authority.approval.resolved` (:49–50). Its `approved` path re-decides over the current view, where the grant is an ordinary permit. |
| `reopenAuthority` (`admit.ts:185–278`) | no | Reads the bound set (`grants.bound@2`) and later revocations only (:185–199: "a mint's `authority.grant.issued` is T94j's"). So no mint reloads: reading 2. |
| `effects`' fold and replay's `inspect` (`effects/src/replay.ts`) | no | Run-stream projections; the authority journal never reaches them. |
| `ledger`'s append check and `tooling/registry` | yes | Validate the body against `kind-fields.json`'s versions and the committed schema; `positions.mjs` declares no structural position for the kind. |
| `checkAuthorityBody` (`kinds.ts:181`) | if called | `basis` is a closed value; `selected` a content ref. |
| `sdk` (`src/`) | no | No `src` reads `authority.grant.issued` (`git grep` over `packages/**/src/**`). Test support's `journalOf` reads every journal event (`broker-support.ts:108–121`). |
| REC.2 | — | Reads the forms through the row's readings 5 and 6. |

### 2.4 The view: form (a), as ruled

- **The constraint.** The v4 contract shows a result only as a v4 `T` (approval-contract.md:345: "returns the explicit `ScopedLookup` unsupported-revision branch, never visible v4 `T`"; REQ-ARCH-815, spec :1197: "never be cast to current authority"). The stage's calls are `Pick<ApprovalContinuation, …>` (`continuation.ts:129–135`), so `lookup` and `continue` cannot return `IssuedR2`.
- **The ruling** (point 2). The v4 `lookup`, `continue` and `consume` answer `unsupported-revision` for decision 1's issuance, and no public read is added.
  - `ApprovalContinuationStage` and `ApprovalMediatorDeps` gain no member, so `authority`'s API report does not move.
  - The mediator's history is unchanged: for a non-`visible` lookup it gives `answered` only (`mediator.ts:288–314`).
  - `sdk`'s `src` does not change: `run-use.ts:100` ignores `continue`'s answer.
- **What it costs.** Per the ruling's REC.2 reading, the history shows the answer with no `issued` item, and a revision-2 view is later work. The contract's Out of scope and the REC.2 row's reading 5 state it.
- **Settled by ruling 2** (point 1). `IssuedR2` stays: addendum 24 names "a revision of the continuation's `issued` form". Decision 1's records on the ledger are `issuance.pending`, `issuance-issued@1` and `grant-issued@2`; `issued@2` is registered as the result form `viewOf` would rebuild (`resultRef` is `ev(ISSUED, …)`, `continuation.ts:522`), never written as a record body. The admissions check reads declared users, not imports (`tooling/api/census.mjs:91–139`), so its row passes.

## 3. Design point 2: coverage, compile and the resume

### 3.1 Coverage (with points A and B and their evidence in § 3.2 to § 3.5)

- **The default ask** carries `grants: []` (`decide.ts:214–217`). The combined decision takes the deciding requirement's basis (`combine`, :249–261), and its record's `grantIds` are the deciding verdict's grants (:254–255).
- **An egress ask offers `run` and `standing` only** (:388–391), so `once` never reaches the mint.
- **B already re-decides** the effect under the approval (`continuation.ts:706–712`). A changed default (`deny`), floor or forbid refuses before coverage is read, and the table's own `unmatched` check stands behind it.
- **The asked requirement list** is empty for an unmatched ask (:739–746), which is where today's `mint_without_ask` is.
- **The broker's recorded ask** (ruling 3, points 2 and 3). B's third condition reads one record per approval:
  - **What it is.** The broker records each refusal with `mode` (`broker.ts:490–500` on a route, :730–740 on a tunnel), the approval id passed to `refuse` (:562, :771; and :599, T94n.4's credential consult, in route mode), and its placement's id and origin from the loaded placement (`placementFields`, :463–469). The client's drain commits it as `egress.request.decided` (`client.ts:551–608`), scoped to its origin effect (`records.ts:74–75`), with `mode`, `placement`, `origin` and `approval` in the committed schema (`sources/egress.ts:217–241`; `kind-fields.json:45`, `versions: [1]`).
  - **That its approval is the ask's.** The decider returns the point's own `decision.approval` (`client.ts:147–150`), which is `authority.approval.requested`'s `approval` (`DecisionSchema`, `contracts/src/sources/authority.ts:352–358`), the key B's `approvals` fold uses (`continuation.ts:317–326`).
  - **The fold.** `RUN_KINDS` (`continuation.ts:98`) gains the kind, and the run's read (:365–370) is incremental, so each record is folded once. `currentRevision` reads a non-`authority` kind as current (`kinds.ts:100–102`), so the fold checks the record's schema id and digest itself, against a constant a test holds equal to `schemas/egress-request-decided.1.json`, as `egress`' `EGRESS_EVENT_SCHEMAS` holds it (`records.ts:23–27`; `sha256:bd47e46e…`). `authority` depends on `contracts` only (`package.json:32`), so the constant is its own, with no package edge.
  - **Trust.** Only the run's egress client writes the kind, from the broker's own observation in the sidecar; a sandboxed command never writes the run's stream.
- **The refusals, each with its case** (AC3):

| ask | why it is refused | its form |
|---|---|---|
| `standing` answer | scope `run` only (operator: "ending with the run") | egress offered scope (:388–391) |
| credentialed miss | requires `secret.use` beside `net.connect` | `secretUseEffect` (`egress/src/client.ts:211–230`) |
| T94n.4's credential consult `ask` | requires `secret.use` only, and the broker records it in route mode | `credentialConsult` (`client.ts:234–288`, the effect's value :262); `broker.ts:597–600`; D-T94n.4-1 readings (1) and (4) |
| model-origin `net.connect` ask | origin not `egress` | `decide.test.ts:416` builds effects by origin |
| egress ask decided on a matched `ask` grant, grant gone at B | recorded basis `grant`, grant ids non-empty | `judge` :219–233 |
| route-mode ask (ruling 3, point 2) | the broker's record has `mode: "route"` | § 3.2 |
| ask from an `mcp-stdio` or any non-`exec` placement (point 3) | the record's placement is not compiled as `exec` | § 3.3 |
| no record, or one at another schema | B cannot read the mode or the placement, so it fails closed | § 3.4 |

### 3.2 Point A: a route-mode ask never yields a tunnel

- **The rule** (ruling 3, point 2): an approval of a route-mode ask never yields a tunnel that passes by a route's HTTP rules; the route-mode request and its retry still go through the route and its consult.
- **The form.** B mints only when the broker's record of the ask has `mode: "tunnel"`. A route-mode ask is refused `mint_without_ask`. Its retry goes through the route, whose `ask` verdict consults again (`broker.ts:559–562`), and is asked again, as today.
- **Why the mode is known only from the record.**
  - The decider's stored value is `{ kind, scope: { host, port, protocol, sni?, origin } }` (`client.ts:136–145`), and `egressEffect` adds only the origin (:108–124): no mode.
  - The route consult takes its protocol from the upstream and an SNI only for a secure name host (`broker.ts:546–557`). The tunnel consult takes `https` and `sni: host` (:761–769). For an `https` name host the two requirements are identical, so the point cannot tell them apart.
- **Why the retry is not "decided on the minted grant".** No grant compiles into a route: routes come only from bound presets (`compile.ts:253–271`), and every `net.connect` grant compiles as a `tunnel` destination with no origin (:232–252). A grant minted from a route-mode ask is therefore a tunnel. And since the two consults give one requirement, the point would also permit the asking command's own tunnel by that grant. So the form mints nothing for a route-mode ask, and a grant decided on the route's own rules is later work (the contract's Out of scope).
- **Forms rejected.**
  1. *Compile writes no tunnel for a decision-1 grant whose host and port a route on the placement covers.* Other commands' tunnels would then miss and be asked (`policy.ts:190–232` gives `default_deny`; `broker.ts:760–771` consults). But the asking command's own tunnel consults with the same requirement, origin included, and the point permits it by the grant. It would also need compile to tell a decision-1 grant from a matched one.
  2. *A compile `deny` destination for the route's host.* A deny binds in every mode (`policy.ts:199–205`, :212–215), so it would refuse the route itself.
  3. *The mode in the decider's stored value.* It changes `egress`' `src`, every egress ask's `argsDigest` and its record, and `sdk`'s rebuild of the asked effect, against ruling 3's "no landed assertion changed".
  4. *A `ContinuationDeps` member for the mode.* `ContinuationDeps` is in `authority`'s API report (`api/index.api.json:661–664`), and a member added to an exported interface sizes `signature-changed` (chain notes, T94d). So `authority` would not stay a patch, and `sdk`'s `src` would change to supply it.
- **Its cases.**
  - AC3's route-mode refusal at the part layer: a record for an `https` name host, the case where a minted grant would have yielded a tunnel.
  - AC3's mode mutant.
  - AC5's composed route-mode case: the stub's preset (`broker-support.ts:66–86`) narrowed to `ask` as `askingPreset` narrows it (`composed-secret-use.test.ts:33–41`), with its credential removed so that `binding` finds none (`run-broker.ts:455–461`) and the consult's effect requires one `net.connect`. Under the mode mutant, B mints there, so the case's no-grant assertion fails. The stub's upstream is `http` with `loopback-plain`, so the composed case shows the refusal and the retry asked again, and the part case covers the `https` record.

### 3.3 Point B: only an `exec` placement's ask mints

- **The rule** (ruling 3, point 3): decision 1 covers only an ask whose origin is an `exec` placement's effect. An MCP server's start, or any other non-`exec` origin, is refused `mint_without_ask`, so a decision-1 grant never reaches the run's commands from an MCP placement (decision 3, "never shared").
- **How the origin's placement is known.** From the same record. Its `placement` is the loaded placement's id and its `origin` the effect that placement was loaded for (`placementFields`, `broker.ts:463–469`):
  - on the `exec` placement, the dispatch's effect (`run-broker.ts:469–475`);
  - on an `mcp-stdio` placement, the server's start (`openPlacement`, :504–523, called with the start's permit effect, `run-mcp.ts:208`).

  B reads the placement's kind from the run's compile (`deps.authority().compile().placements`; `compile.ts:65–70`, :83; `ContinuationDeps.authority`, `continuation.ts:110–127`; `admit.ts:143`), as `openPlacement` itself reads it (`run-broker.ts:505–507`). It also checks that the record's `origin` is the ask's origin ordinal (`a.request.effect.ordinal`, `continuation.ts:610`).
- **Why not the decision's origin or the intent's tool.** The MCP start is a kernel-origin effect (`run-mcp.ts:197`) whose requirement is `exec` with network `none` (ADR-321 decision 8), and the validator's test command is also kernel-origin on the `exec` placement (`composed-run.ts:1014–1024`). A list of tool names (`MCP_START_TOOL`, `run-mcp.ts:52`) would fail open for a new placement kind. The compiled kind (`PLACEMENT_KINDS`, `compile.ts:35`: `exec`, `mcp-stdio`, `browser`) is an allow-list of one.
- **Its cases.** AC3's `mcp-stdio` refusal at the part layer: at dd1f59e1 an `mcp-stdio` placement's network is `none`, so no composed case can reach the broker from one. And the placement mutant.

### 3.4 The record's timing (reading 10)

- **The window.** The broker batches observations (`BROKER_LIMITS.batch` 32 and `batchMs` 100, `broker.ts:76–78`; `observe`, :323–330), and the client commits each batch through the run's writer (`client.ts:551–608`). The decider records the ask's decision and approval request before the broker refuses (`client.ts:148`), so an answer can resolve before the record commits.
- **What B does.** It refuses `mint_without_ask` and commits its refusal: it fails closed. The same command's retry is asked under the same approval id (`point.ts:417–418`), which the mediator already lists resolved (`mediator.ts:207–219`), so only a later command's ask can be answered. A crash before the batch commits, or a journal gap (`client.ts:558–567`), loses the record the same way.
- **What the cases do.** AC5's cases answer only once the record is committed, and AC6's resumed cases kill only after it. T94n.2b's landed case answers its leg 2 inside the dispatch (`engine-held-answer.test.ts:420`), at once; this ticket's cases add the wait (about 8 lines in support).
- **No wait in the product.** A wait in B or in `runEgress` would change B's answer or `sdk`'s `src`. A human's answer does not land in a 100 ms window; an automated answerer could, and T115's note says so.

### 3.5 Points left for the coordinator

- **A route-covered tunnel-mode ask** (reading 11). A tunnel to a host and port a route on the placement also serves is decided by destinations only (`policy.ts:190–205`: a route joins the rules only in route mode), so it misses, consults and is asked as a tunnel. Its approval yields a tunnel, which is the approved request. Route-mode requests there keep the route's HTTP rules: in route mode a permit destination never outranks the route's own `ask` or HTTP refusal (`policy.ts:212–227`). If the coordinator wants it refused too, B can refuse when the placement's compiled routes name the host and port (`PlacementCompile.egress`, `compile.ts:69`), with no `contracts` change: about 6 lines, a case at about 40 and a mutant at about 15.
- **A matched route-mode mint** is T94j.1's landed path, unchanged here. Its carved grant also compiles as a tunnel. Whether that lets its asking command's own tunnel pass was not examined; it is outside this ticket.

### 3.6 Compile and the broker

- **`egressFor`** (`compile.ts:195–275`) writes each `net.connect` grant of the view as one tunnel destination `{ host, port, protocol }` with the grant's mode as its verdict and `from: { grant }`, no origin (:204–231). It does so only for an `exec` placement (:232).
- **The SNI issue** (:236–243) fires only when SNI differs from the host. A tunnel consult always sends `sni: host` (`broker.ts:768`), so the requirement's SNI equals its host.
- **The broker's tunnel** (`broker.ts:758–776`) consults only on `ask` or `default_deny`. With decision 1's permit rule and no `ask` rule beside it, a later tunnel to that host and port is permitted with no consult.
  - **The matched case differs:** the ask grant's tunnel rule stays beside B's, the matcher ranks `ask` above `permit`, and the retry is sent to the decider (ADR-318 decision 3).
- **Tunnels never inject:** the tunnel path has no `credentialPlan` (:758–784). T94n.4's credential consult is on the route path only, for a permitted route whose binding is held (:593–605); the tunnel path is unchanged by it (ADR-346).

### 3.7 The resume

- **The asymmetry** (ruling 1 for T94n.4, point 3).
  - **T94n.2b's egress case** (`engine-held-answer.test.ts:402–566`) answers the crashed run's ask through the held form. `heldAnswer` issues B on the resumed run and pushes (`composed-run.ts:1871–1896`, the issue and push at :1892–1893; ADR-342 decision 4).
  - **With matched grants** (its `egressAsk` per ordinal), B's grant is bound to ordinal 1 and leg 2's command (ordinal 2) asks again (W2; D-T94n.2b-1 reading (iii)).
  - **With the unmatched default,** B on the resumed run reads the pre-stop record from the run's stream, and its decision-1 grant compiles to a tunnel with no origin, so the resumed run's next command passes with no ask. The exec placement keeps its id across the resume (`composed-run.ts:498`, the run request's placement). AC6's case pins both.
- **Not reloaded.** The reopen takes the bound set and its revocations only (`admit.ts:185–199`). So a grant B minted before a kill is gone from the resumed run's table and compile, and its next command asks again: AC6's case.
- **Resolved, B never ran.** `answerResolved` takes only effects the gate holds `pending_approval` (`composed-run.ts:1906–1931`). An egress ask's command has dispatched, and `runEgress` arms its watcher only at a live ask (`run-egress.ts`, `record`). So it is never issued on the resume. This is a reading only, with no case.
- **The binding rules** (START). Every resumed case:
  - has its command dispatched, with its probe recorded, before the kill (ADR-337 decision 6), and its ask's broker record committed before it (§ 3.4);
  - stops outside the kernel finding's window (ADR-340 decision 10), with one call per asking step;
  - sets no test-only `modelPolicy` (D-T94n-1 reading (10));
  - uses only the scripted exchanges, so no permitted request is posted on the resumed run's model route (T94n.4's review 1, finding 2). At dd1f59e1 such a request would meet only T94n.4's stand-in, which records nothing (`run-egress.ts:88–99`).

### 3.8 The landed assertions

- **None is expected to change.**
  - **Matched grants only:** `composed-egress.test.ts:143–248` and `:292–368` and `engine-held-answer.test.ts:402–566` use `egressAsk`, so B takes the matched path, which reads no broker record.
  - **No landed test asserts `mint_without_ask`:** `git grep` over `packages/**` at dd1f59e1 finds it only in `continuation.ts:746` and `grants.ts:509`.
  - **T94n.4's cases answer no approval and run no stage B:** `egress/test/credential-consult.test.ts`, `sdk/test/composed-exec-credential.test.ts` and `sdk/test/run-egress.test.ts` (its no-origin consult case, :107, records nothing). None calls `issue` or builds a continuation.
  - **No `authority` test runs an egress-origin B.** `authority`'s `census.test.ts` builds `egress.request.decided` fixtures for its own census (:68, :134–151), which the continuation's fold never reads.
  - **The resumed cases join `engine-held-answer.test.ts`** and change none of its assertions.
- **The comments that become untrue** are reworded, with no assertion changed:
  - `broker-support.ts:93–97` ("an ask from the unmatched default mints nothing (ADR-318)");
  - `composed-egress.test.ts:2–6` ("since stage B mints a run grant only carved out of a matched ask grant");
  - `engine-held-answer.test.ts:428–430` ("stage B mints only carved out of a matched `ask` grant").

## 4. The security checks and their cases

| check | the case that fails without it |
|---|---|
| exactly the approved connection | AC3's grant scope equals the normalized requirement; AC5's other port is still asked |
| run-scoped, ends with the run | AC3's table refuses `standing` and an expiry; AC3's `derive`; AC6's not-reloaded case |
| minted only for an unmatched-default egress ask | AC3's refusals, with the origin and recorded-basis mutants |
| a route-mode approval never yields a tunnel | AC3's route-mode refusal and the mode mutant; AC5's route-mode case |
| only an `exec` placement's ask mints, never an MCP placement's | AC3's `mcp-stdio` refusal and the placement mutant |
| no broker record, no mint | AC3's no-record and other-schema refusals; AC2's fold case |
| every other unmatched ask still refused | AC3's refusal table (§ 3.1) |
| a matched mint unchanged | AC3's pin (`grant-issued@1` with its carve); `continuation.test.ts:174` and T94n.2b's and T94j.1's egress cases unchanged |
| never reused across runs | AC6's second run, asked again |
| never outlives its run, a takeover or resume included | AC6's not-reloaded case |
| no key, secret or credential in the records | AC7's scan; the forms hold no binding member |
| the records recompute | AC7: `scopeDigest` from kind and scope, `grantSetDigest` the table's view digest; AC4: the v4 calls' answer the same after a reload |
| the tunnel never injects | AC7: no credential consult and no `secret.use` decision for the retry or the next command |

## 5. The census

- **The world and its stand-in.** The census world's broker stand-in "listens on nothing, and the model route's requests go to the scripted exchanges" (`census-world.ts:6–11`). It implements `EgressBrokerHandle`'s members (:251–388), which this ticket does not change.
- **No consult, so no egress-origin ask, so no egress B.** A tool's ask, if a census run made one, keeps today's coverage: model-origin, never minted from the default. B's added fold reads records only, and changes none.
- **The registered entries** (`census.ts:133–176`) gain nothing: no new shipped component or `RunEnv` seam. No stage member is added, and `createApprovalContinuation` is reached through the run's build as now.
- **No oracle reads the authority journal** (`census.ts:101–123`). The census's world, entries and oracles are unchanged, and it stays passing.

## 6. The versions, as `pnpm api` and `pnpm semver` will size them

- **`contracts` 0.35.4 → 0.35.5** (0.35.4 at dd1f59e1; T94n.4 did not move it). `export-added`: two types and their sources' exports. No existing printed form moves, since both groups register last. Peer ranges `^0.35.0` hold.
- **`authority`: from 0.9.0 only as `pnpm semver` sizes it, a patch expected (0.9.1)** (0.9.0 at dd1f59e1; T94n.4 did not move it; ruling 1 for T94n.4a, point 2). 0.9.1 is within `sdk`'s `^0.9.0` (`package.json:33`; a caret on 0.x reads ≥0.9.0 <0.10.0), so no range moves. No export moves:
  - `ApprovalContinuationStage`, `ApprovalMediatorDeps` and `ContinuationDeps` gain no member (a member added to an exported interface would size `signature-changed`, even an optional one; chain notes, T94d);
  - `GrantTable`, `ApprovalMint` and `grantIssuedDraft` are absent from the API report at dd1f59e1. The revision table, the new draft builder, the broker-record fold and its schema constant stay internal, and `currentRevision` keeps its signature.

  If the gate sizes more, the worker stops and returns.
- **`egress`:** unchanged at T94n.4's 0.5.0 (0.4.2 at 04c139b3). Nothing in compile (an `authority` file) or the broker changes.
- **`sdk`:** its `src` does not change, and its ranges stay `^0.9.0` on `authority`, `^0.35.0` on `contracts` and `^0.5.0` on `egress` (`package.json:33`, :37, :41 at dd1f59e1). Its API report is expected unchanged, so its version stays 0.15.0 (T94n.3's, which T94n.4 did not move).
- **`pnpm-lock.yaml`:** does not move (workspace links).

## 7. The seams

- **T94n.2b's landed code** (at dd1f59e1):
  - `heldAnswer`'s `uses.issue(x.approval, false)` and `broker.push()` (`composed-run.ts:1892–1893`) carry the mint on the resume unchanged;
  - the reopen over the restarted broker (ADR-342) is unchanged;
  - W2's matched mint (`continuation.ts:758–807`) is unchanged;
  - the egress case's `egressAsk` grants keep it matched (§ 3.8).
- **T94n.3's close** (04c139b3, ADR-345; chain notes, "Containment on the real backend (T94n.3)"):
  - its O1 fix (`run-broker.ts:284–290`: the writer shut before the broker closes, after a refused `fingerprints`) is off this ticket's path: no case here refuses a fingerprint;
  - its `TESTS` entries (`live-safety.test.ts:237–242`) precede T94n.4's and this ticket's;
  - `sdk` 0.15.0 stands at T94n.4's close;
  - D-T94n.3-1's readings (the validator's budget, the real-backend cases, the success closure) are not met here.
- **T94n.4's close** (dd1f59e1, ADR-346 and ADR-347; chain notes, "The broker's check on permitted credentialed routes (T94n.4)"; worker ruling 1 for T94n.4):
  - **registration:** no `requestDecisionSources` at dd1f59e1, so this ticket's groups follow `keystoreRecordSources` (`schemas.ts:219`, :286), and `contracts` moves 0.35.4 → 0.35.5;
  - **`kind-fields.json`:** this ticket changes :8 only (`grant.issued` `[1, 2]`); :7 (`decision.recorded` `[1]`) is untouched;
  - **`authority` 0.9.0** is this ticket's base, and 0.9.1 meets `sdk`'s `^0.9.0` (§ 6);
  - **the credential consult** (`broker.ts:593–605`; `credentialConsult`, `client.ts:234–288`): its `ask` is recorded in route mode with an approval (:599), so B's fold keeps it, and B refuses it on two counts, `secret.use` only and route mode (§ 3.1; D-T94n.4-1 readings (1) and (4));
  - **the stand-in** (`modelRouteStandIn`, `run-egress.ts:88–99`, bound at `composed-run.ts:1238`; `RunBroker.modelBinding()`, `run-broker.ts:132–133`, :452–454): not met. It answers only a no-origin consult on the model placement's route binding, raises no ask and records no decision (`run-egress.test.ts:107`), so no approval and no B come of it. The model route's permitted requests are recorded `verdict: "permit"`, which B's fold passes by. No case here reaches it (§ 3.7; D-T94n.4-1 reading (7));
  - **`foldPresented`'s pass-by** (`run-egress.ts:264–267`): not met. It skips an ask whose decision has no `net.connect`. Decision 1's ask has one, so a crashed run's ask is presented and answered on the resume as before (§ 3.7). B's record read is a separate fold over the run's stream, never over the presented set (D-T94n.4-1 reading (5));
  - **`TESTS`:** T94n.4's last entry is `"test/composed-exec-credential.test.ts"` (`live-safety.test.ts:244`); this ticket's follow it;
  - **the ADRs:** ADR-346 and ADR-347 are T94n.4's (BM-ADR-01 refuses an appended note on a landed ADR), so this ticket's is ADR-348;
  - **`egress` 0.5.0** and `sdk` 0.15.0 stay unmoved.
- **T94n.4b** (after this ticket; worker ruling 1 for T94n.4): its `decision-recorded@2` passes this ticket's `foldRun` change by. That change keeps approvals from `subject: "effect"` decisions only (`continuation.ts:305`) and broker records with `verdict: "ask"` and an `approval` only. The seams it follows are in the ledger lines, § 7.
- **T94j.1's landed B for egress** (ADR-318 decisions 3 and 4) is the path this ticket's mint runs on, unchanged. Its Revisit trigger ("lets a host grant `net.connect` without naming an origin") is not met: the grant's scope names its origin, and only compile drops it, as before.

## 8. The binding table (each row confirmed at dd1f59e1 with every dated note)

| row or contract | its state at dd1f59e1 | this insert |
|---|---|---|
| D-T94j-2 | OPEN; readings (1)–(23); notes 2026-12-02 (T94j, coordinator, T94j.1, coordinator: "(16) blocks LV-04 … routed to an insert before T115") | coordinator's note at insert: (16) superseded by decision 1 and this mint, its coverage narrowed by ruling 3; stays OPEN for REC.2. Close note: (16) met |
| D-T94-1 | OPEN; notes through 2026-12-07 (coordinator, T94n.3 and T94n.4 inserted; T94n.4's close: the `exec` placement's check landed, its request-bound part moved to T94n.4b, "No flip; the closes stay T94o's") | coordinator's note at insert naming this insert's items; close note by the worker |
| D-T94n.2b-1 | OPEN; readings (1)–(7), (i)–(iii); notes 2026-12-07 (coordinator, O1 to T94n.3; T94n.3's close, O1 fixed, "Stays OPEN") | coordinator's note at insert: (iii) stays a matched ask's, the asymmetry in this insert's row |
| D-T94n.3-1 | OPEN; opened at T94n.3's close (2026-12-07), readings (1)–(7) | not met; named only |
| D-T94n.4-1 | OPEN; opened at T94n.4's close (2026-12-07), kind D, readings (1)–(8) | met at readings (1) and (4) (the credential consult's `ask`, refused here), (5) (its pass-by, beside B's record read) and (7) (the stand-in, not reached); named in the readings, no note |
| D-T94n-1 (reading (10)) | OPEN; notes 2026-12-03 and 2026-12-04 | bound: no test-only `modelPolicy` on a resume |
| D-T94n.2a-1 | OPEN; notes 2026-12-04 | bound: no stop inside a batch |
| D-T70-3, D-T59-5 | OPEN (T104's; T94n.8's); D-T70-3's notes of 2026-12-07 (the `exec` placement's check landed, the model route's owed to T94n.4b) | not met: a tunnel never injects |
| D-T94l.1-1 | OPEN; T94n.4's note of 2026-12-07 (reading (5) ended for the `exec` placement, its model half owed to T94n.4b) | not met |
| T115's contract | skeleton; note 2026-12-02 (LV-04's egress legs blocked) | amendment note at insert, with ruling 3's coverage |
| T94j.1's contract (:183) | landed; "so it always mints a grant" | no note: ADR-318 decision 4 holds the record |
| D-T94n.4a-1 (expected) | — | opened at the close, kind D, REC.2: the eleven readings (ledger lines § 5.2) |

Requirement ids: REQ-DX-110 stamped as a part (form A). Bound, not stamped:
- REQ-SEC-220 and REQ-SEC-613 (T58);
- REQ-SEC-420 and REQ-SEC-421 (T59);
- REQ-SEC-620 and REQ-SEC-203 (T55);
- REQ-ARCH-815 (T62).

All were confirmed in the manifest's index (:604, :2622, :2639, :2725, :2726, :2800, :2807).

### 8.1 The anchors re-read (ruling 3, point 4, at 04c139b3; ruling 5, point 4, at dd1f59e1)

- **Unchanged blobs** between 99006e48 and 04c139b3: every `contracts`, `authority` and `egress` file cited, and `sdk`'s `run-use.ts`, `run-egress.ts`, `run-mcp.ts`, `composed-egress.test.ts`, `engine-held-answer.test.ts`, `broker-support.ts` and `composed-secret-use.test.ts`. Their lines stand.
- **Changed by T94n.3,** re-anchored: `composed-run.ts` (`uses` and `runEgress` :1210–1238, `heldAnswer` :1869–1894, `answerResolved` :1904–1929; the validator's proposal :1014–1024 unmoved), `run-broker.ts` (`dispatch` :464–470, `openPlacement` :499–518), `composed-support.ts` (`unmatched` :586–587, :612), `census-world.ts` (the stand-in :251–388), `live-safety.test.ts` (`TESTS` :182–243) and `DEFERRALS.md`. `sdk/package.json:33` still reads `^0.9.0`.
- **Unchanged blobs** between 04c139b3 and dd1f59e1: every `contracts`, `authority` and `tooling` file cited; `egress`' `policy.ts` and `records.ts`; and `sdk`'s `run-use.ts`, `run-mcp.ts`, `composed-resume.ts`, `composed-support.ts`, `census-world.ts`, `composed-egress.test.ts`, `engine-held-answer.test.ts`, `broker-support.ts` and `composed-secret-use.test.ts`. Their lines stand.
- **Changed by T94n.4,** re-anchored:
  - `egress/src/broker.ts`: `BROKER_LIMITS` :76–78, `observe` :323–330, `placementFields` :463–469, `onRequest` :473–710 (record :490–500, facts :546–557, ask consult :559–562, credential consult :593–605), `onConnect` :713–828 (record :730–740, decide and consult :758–776, `sni` :768);
  - `egress/src/client.ts`: `secretUseEffect` :211–230, `credentialConsult` :234–288, the drain :551–608 (gap :558–567); `egressEffect`, `createEgressDecider` and its stored value unmoved;
  - `sdk`: `run-broker.ts` (`modelBinding` :132–133 and :452–454, `binding` :455–461, `dispatch` :469–475, `openPlacement` :504–523, the O1 fix :284–290), `run-egress.ts` (`modelRouteStandIn` :88–99, `foldPresented` :233–300), `composed-run.ts` (`uses` and `runEgress` :1210–1240, `heldAnswer` :1871–1896, `answerResolved` :1906–1931; :498 and :1014–1024 unmoved), `live-safety.test.ts` (`TESTS` :182–245);
  - the `egress` and `sdk` `package.json`s (`egress` 0.5.0; `sdk` 0.15.0, its range on `egress` `^0.5.0`), and `DEFERRALS.md`.
- **New at dd1f59e1:** ADR-346, ADR-347, `egress/test/credential-consult.test.ts` and `sdk/test/composed-exec-credential.test.ts`.

## 9. The size, the checkpoint and the PHASE LOG line

- **Unit prices:** a part's case about 40, a mutant about 15; each composed case priced against a landed one (ruling 3, point 5); and 1.7 times those.
- **By deliverable:** the contract's table. About 956 old, about 1,625 at 1.7 times (956 × 1.7 = 1,625.2; the rows, each rounded, sum to 1,626).
- **The composed cases against landed ones:**
  - the asymmetry, about 140, against T94n.2b's egress resume case (`engine-held-answer.test.ts:402–566`, 165 lines): one leg, not two, so no live answer and retry inside the dispatch (about 25 of the 165), in that file with its helpers, plus the kill's wait for the record;
  - not reloaded, about 110, against the same: one live answer and retry before the kill and one re-ask after, with no held answer, no pending view and no lease span (about 55 of the 165); in a new file, about 40 more;
  - approve and retry, about 100, against the asked case (`composed-egress.test.ts:144–248`, 105 lines);
  - the route-mode ask, about 60, in approve and retry's file.
- **By file** (old / 1.7 times):

| file group | old | 1.7× |
|---|---|---|
| `contracts/src/sources/authority.ts` (22), `sources/approval.ts` (16), `schemas.ts` (6), `kind-fields.json` and `admissions.json` (4), `authority/index.ts` exports (3) | 51 | 87 |
| `contracts`' schema cases | 35 | 60 |
| `authority/src/kinds.ts` (18), `continuation.ts` (6 + 14 + 37 + 12 + 15), `grants.ts` (40) | 142 | 241 |
| `authority`'s cases (`continuation`, `grants`, `compile`, `mediator`), with four mutants | 266 | 452 |
| `sdk`'s composed cases (one new file, and two cases in `engine-held-answer.test.ts`), the record wait and the reworded support comments | 454 | 772 |
| `package.json` versions, `TESTS` entries, shared lines | 8 | 14 |
| **total** | **956** | **about 1,626** |

- **What ruling 3 added** (old): the fold 14 and the checks 12; the covered mint's record 8, three refusals 35, the schema constant 6 and two mutants 30; the route-mode case 60; the record wait 8. That is 173. The composed cases' re-pricing added 189 (350 in place of 161).
- **The checkpoint:**
  - **First:** deliverables 1 to 3 with the covered-mint, refusal, table and schema-constant cases. About 380 old, about 646 at 1.7 times.
  - **Stop past** 1,750 × 380 / 956 ≈ 696.
  - **The rest:** about 576 old: the v4 calls 15, the compile, v4-call and history cases and the matched pin 39, four mutants 60, the composed cases 449, the reworded comments 5 and the shared lines 8.
- **Against the operator's figure** (about 870 at 1.7 times, about 512 old): the composed cases priced against landed ones and ruling 3's coverage.
- **Earlier pricings:** form (b), about 652 and 1,108 (stop past about 819); form (a) in rounds 1 and 2, about 594 and 1,010 (stop past about 899).
- **No planned cut.** The smallest candidate is AC6's not-reloaded case (about 110, about 187), to T94n.7 by the coordinator's ruling only. At 1.75 times the whole is about 1,673, still under 1,750.
- **The landed ratios** (chain notes): T94n.3 about 1.13, T94n.4 about 2.1 times the price of the scope it kept, the last six from 1.13 to 2.1. At those, the whole is about 1,080 to 2,008.
- **At 2 times the margin does not hold.** The whole is about 1,912, about 162 past 1,750; the break-even rate is about 1.83 times (1,750 / 956). The checkpoint catches it: at 2 times its first part reads about 760, past the stop figure of about 696, so the worker returns PLAN-CHECK before the composed cases. With the named cut (110 old), the rest at 2 times is about 1,692, under 1,750; at 2.1 times it is about 1,777, and a second cut would be the coordinator's.
- **The PHASE LOG `inserted` line:** 1,707 bytes with its placeholders (UTF-8, newline excluded). Filled with T94n.4's close as a 7-character base (`dd1f59e`, the form T94n.4's own `inserted` line takes), `stevenvitali/heniochos-spec1-t94n-4` and `<rounds>` 2, it is 1,730; with a 40-character base, 1,763. Both are under 2 KiB.

## 10. The validator's dry run

- **What it ran on.** Once, at 2026-12-07T14:47:42Z, after the last edit to the contract and the ledger lines, in the foreground, in tree mode, on a fresh `git archive dd1f59e1` copy in scratch. It used TMPDIR and a `mktemp` shim in scratch, `--json` into scratch, and the clock's stamp. (Ruling 3's run was on 04c139b3 at 2026-12-07T08:39:59Z, with T94n.4's `r1-applied` stub placed; rounds 1 and 2 ran on 99006e48 at 07:34:15Z and 07:43:47Z.)
- **What was placed, each once, with no stub:**
  - this insert's chain row, after T94n.4's landed `95n` row, and its contract;
  - the Plan extensions line, at the manifest's end;
  - CURRENT STATE (`nextTicket` T95 → T94n.4a, `updatedAt`) and the PHASE LOG line, at the LEDGER's end;
  - T115's note, and the three DEFERRALS notes.
  `<base>` was read as `dd1f59e`, `<chainTip>` as the copy's chain tip (`stevenvitali/heniochos-spec1-t94n-4`), and `<rounds>` as 2.
- **The result:** exit 0, no violations, 81 warnings. Against `BUILD/tools/accepted-warnings.txt` (80 lines, SHA256 `1437542cf7b5948237cf4f3600b1954bfe19ae1168a225fbfada1c399875c712`), all 80 appear, and exactly one is new:
  - `~ reqindex: ticket 095n_T94n.4a__egress-approval-mint.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'` (identical to the ledger lines' § 6).
  There is no `nextTicket` line, and no other line.
- **The PHASE LOG line,** filled as above, was 1,730 bytes. With its placeholders it is 1,707 bytes; with a 40-character base it is 1,763, under 2 KiB.
- **Afterwards,** the copy was deleted.
