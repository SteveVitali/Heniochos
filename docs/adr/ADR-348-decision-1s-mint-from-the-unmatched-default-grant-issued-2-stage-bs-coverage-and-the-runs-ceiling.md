# ADR-348: Decision 1's mint from the unmatched default: `grant-issued@2`, stage B's coverage and the run's ceiling

- **Status:** Accepted
- **Date:** 2026-12-07
- **Ticket:** T94n.4a
- **Requirement ids:** REQ-DX-110, as a part: the egress approval's mint from the unmatched default and its records, and the composed run's retry and later commands over it, as `sdk`'s composition carries them, over the `authority` and `contracts` forms this ticket adds. T94 and the other inserts stamp their own parts, and T94o closes the id. Bound, not stamped: REQ-SEC-220, REQ-SEC-613, REQ-SEC-420, REQ-SEC-421, REQ-SEC-620, REQ-SEC-203, REQ-ARCH-815.
- **Spec:** closes D-T94j-2 reading (16)'s gap (ADR-318 decision 4: stage B minted only carved out of a matched `ask` grant). Builds on ADR-187, ADR-209, ADR-306, ADR-318 decisions 3 and 4, ADR-337 decision 6, ADR-340 decision 10, ADR-342 decisions 4 and 6, and ADR-346, and rewrites none of them. Decision 4 below names one exception to ADR-187's ceiling.

## Context

At T94n.4's close, stage B minted a `run` or `standing` grant only carved out of a matched `ask` grant (`authority/src/continuation.ts:737–746`). A `net.connect` grant's scope names its origin effect (`scopes.ts:688–694`), so no host policy can hold an `ask` grant for an egress miss ahead of a run. An egress ask from the policy's unmatched default was therefore refused `mint_without_ask`: a human's approval minted nothing, the retry was asked again, and LV-04's egress approval legs (T115) could not pass.

The contract (`095n_T94n.4a__egress-approval-mint.md`) gave this ticket the mint, its records, its coverage and the v4 calls' answer for it. These decisions shaped it. Each is a gitignored work file in `docs/planning/work/_coordinator/`:
- **The operator's decisions:** `2026-11-20-operator-decisions.txt`, SHA256 `5d44199c215bf30650b34b3b2e0c6f8639338f9c714596ba3538859905537797`.
  - Addendum 21, item 30, decision 1, "Approve exact, run-scoped (Recommended)": an approval of an egress ask from the unmatched default mints one grant for the approved connection, scoped to the run. The broker matches it without its origin, a widening the operator accepted.
  - Addendum 24, item 36, "Additive revision (Recommended)": the record form, `grant-issued@2` and a revision of the continuation's `issued` result, with `basis: default-ask` in place of the carve.
- **Ruling 1 for T94n.4a:** `2026-12-07-T94n.4a-ruling-1.txt`, SHA256 `6b17bcb4ee8a7d51afcf6204f9dd1d1d43e6c948f193115c689f95922029ea4a`. The record forms and their readers (point 1), the view at form (a) (point 2), the coverage with the credentialed miss refused (point 3), no landed assertion change (point 4), the size (point 5).
- **Ruling 2 for T94n.4a:** `2026-12-07-T94n.4a-ruling-2.txt`, SHA256 `86dd67b5cc619d83f256ea1f5549279556a4f3d506f53f461d53c63b9b49a421`. `IssuedR2` stays, with the REC.2 reading's wording.
- **Ruling 3 for T94n.4a:** `2026-12-07-T94n.4a-ruling-3.txt`, SHA256 `070189f7940ac0811dbea4cd1f198a6e72ad746f063098f0556ea266478868d0`. A route-mode ask never yields a tunnel (point 2), and only the run's `exec` placement's ask mints (point 3).
- **Ruling 4 for T94n.4a:** `2026-12-07-T94n.4a-ruling-4.txt`, SHA256 `f7f5d984cbf39c8a6f3ed3feb81d11c62e580eb8d63154d12011a7f4fd0f260a`. Ruling 3's revision accepted.
- **Ruling 5 for T94n.4a:** `2026-12-07-T94n.4a-ruling-5.txt`, SHA256 `e87f43a3677b718ef4659ec16153794cfa9f815569edfb87c3ef02aefc9ea75e`. Re-anchored at T94n.4's close, with T94n.4b after this ticket.
- **Ruling 6 for T94n.4a:** `2026-12-07-T94n.4a-ruling-6.txt`, SHA256 `907a81e40e86e9b5d55177cf891ecd7bd9aefdd862d9282124e03997f04921b5`. Review 2's disposition and the checkpoint's two named cuts.
- **Worker ruling 1 for T94n.4a:** `2026-12-07-T94n.4a-worker-ruling-1.txt`, SHA256 `4dbb69e17ab323cc31298f307b3218a8b7d0865e08d3de7738d0b50eddb71a90`. The run's ceiling (decision 4) and the first named cut.
- **Ruling 1 for T94n.4:** `2026-12-04-T94n.4-ruling-1.txt`, SHA256 `1290bcfd95fd7bc333079cf1ab7277f333c662e1aab3712c74cb00743d4c66c1`. Point 1 moved the mint here; point 3 gave the resume asymmetry to REC.2.
- **Worker ruling 1 for T94n.4:** `2026-12-07-T94n.4-worker-ruling-1.txt`, SHA256 `6ccc3ac40b1e127fea3b0896a7da6d2182c5f4225eaf445f7a8a30e564352731`. T94n.4b, with the request-bound forms, after this ticket.

**The worker's finding.** The contract's seam left `admit.ts` alone, but every grant-set change is judged by admission's change check before it is recorded (T49; ADR-187). Its ceiling loop (`enforce.ts:254–262`) refuses `widening_layer` any held grant that no admitted grant contains, and a decision-1 grant lies, by definition, inside no admitted grant. So B was refused `widening_layer` on every run. The worker returned TICKET-BLOCKED, and worker ruling 1 ruled the narrow fix (decision 4).

## Decision

1. **The record forms** (deliverable 1; `contracts`, additive).
   - **`heniochos/authority/grant-issued@2`** (`GrantIssuedV2`, `src/sources/authority.ts`): revision 1's run member with `basis: "default-ask"` in place of `carve`, and `kind` narrowed to `"net.connect"`. One object, not a union, so no matched, `once` or `standing` grant can take it. It has no array, so its `maxBodyBytes` derives.
   - **`heniochos/approval-continuation/issued@2`** (`IssuedR2`, `src/sources/approval.ts`): the v4 `Issued`'s run member (`issuedRunOf`) with `basis: "default-ask"` in place of `carve`. It is a result form rebuilt from the records, never itself a record, and no call builds or serves it at this ticket (decision 5).
   - **Registration.** `grantIssuedRevisionSources` then `issuedRevisionSources`, after `keystoreRecordSources`, in both `SchemaSources` and `schemaSources`, so no earlier type's printed form changes. Each has an `api/admissions.json` row with its revision 1's users and use. `tooling/registry/kind-fields.json:8` reads `versions: [1, 2]` for `authority.grant.issued`, its basis extended; its content slots are unchanged.
   - **Unchanged:** `GrantIssued`, `Issued`, `IssuanceIssued`, `IssuanceView`, `ContinueResult`, `ScopedLookup`, `GrantIssuedBody`, `APPROVAL_EVENT_BODIES` and `AUTHORITY_EVENT_KINDS`. The issuance's own record keeps `issuance-issued@1`.
2. **The fold and the current revision** (deliverable 2; `authority/src/kinds.ts`, `src/continuation.ts`).
   - **`currentRevision`** also holds for an `authority.grant.issued` envelope naming exactly `grant-issued@2`'s id and committed digest (`sha256:ca638605…2e95`). The digest is held in `GRANT_ISSUED_V2` and the module-internal table `REVISIONS`, beside `AUTHORITY_EVENT_SCHEMAS`, which is unchanged. The internal `grantIssuedV2Draft`, beside `grantIssuedDraft`, writes the record. Neither is exported from the package.
   - **`foldRun`** keeps each ask decision's `origin`, `basis` and `grantIds`. `RUN_KINDS` gains `egress.request.decided`. For each such record at exactly `heniochos/egress-request-decided@1` and its committed digest (the internal `EGRESS_DECIDED_SCHEMA`), with `verdict: "ask"` and a string `approval`, the fold keeps its `mode`, `placement` and `origin` in the `brokered` map, keyed by approval id, the first per id. A record at another schema or with another verdict is passed by.
   - **`foldJournal`** marks a key `revised` when its grant record is at `grant-issued@2`.
3. **The mint** (deliverable 3; `authority/src/continuation.ts`, `src/grants.ts`).
   - **Coverage at B.** When the answer's scope is `run` and no requirement matches an `ask` grant, B mints only when `covered` holds:
     - the approval's ask decision has `origin: "egress"`, `basis: "default-ask"` and an empty `grantIds`;
     - the effect is egress-origin, and its normalized requirements are exactly one `net.connect`;
     - the broker's record of the ask has `mode: "tunnel"`, its `origin` equals the ask's origin ordinal, and its `placement` is one the run's current compile lists with kind `exec` (`deps.authority().compile().placements`; a compile that throws covers nothing).

     Every other ask is refused `mint_without_ask` with nothing minted, as before.
   - **The table's default-ask mint.** `ApprovalMint` takes a second optional member, `basis: "default-ask"`, and its `ask` becomes optional; both are internal. `mintDefault` mints only:
     - a `net.connect` capability that no grant of the current view matches;
     - under the unmatched default `ask`, at scope `run` with no expiry, over a committed resolution.

     The grant is the requirement's own normalized scope, mode `permit`, issuer `authority`, origin `approval`, its provenance the approval and its resolution, with no `approvalClass`, `expiresAt` or carve. Otherwise the table refuses `mint_without_ask` and records nothing. `derive` passes the grant by (the table's `defaults` set), so no child derives from it.
   - **The records** commit in B's one group, as for a matched mint: `authority.issuance.pending`, `authority.issuance.issued` at `issuance-issued@1`, then `authority.grant.issued` at revision 2. Its `scopeDigest` and `grantSetDigest` are computed as revision 1's are.
   - **A matched mint is unchanged:** carved out of its `ask` grant, recorded at `grant-issued@1`, its view a v4 `Issued`.
4. **The run's ceiling admits decision 1's grants** (worker ruling 1 for T94n.4a; the operator's addendum 21, item 30, and addendum 24, item 36). This is the one relaxation of a security check this ticket makes. It is the runtime form of the bound the operator approved knowing that "it widens what an approval grants, since no host-policy `ask` grant bounds it": a carved mint lies inside its `ask` grant, and a decision-1 grant lies inside none.
   - **The form.**
     - The internal `GrantChange` `issued` member carries `basis?: "default-ask"`, set only by `mintDefault` (`grants.ts`, through `issue`'s fourth argument).
     - `admit.ts`'s change check judges a change with that basis, whose grant is a `net.connect` of origin `approval`, against the ceiling plus that change's own grant.
     - A grant so judged is held in `kept`. On the next check, once the grant set holds it (so its change was recorded), the check adds it to the run's ceiling. A second decision-1 mint in the run, and every later change, is then judged against a ceiling that holds it.
   - **Unchanged.**
     - Every other enforceability check still runs on that change: `backend_dimension_missing`, `unenforceable_bound`, `unenforceable_forbid`, the custody denials and the size bound.
     - No other change kind, origin or basis widens the ceiling, and `enforce.ts` is unchanged.
     - The ceiling is per run. A fresh admission or a reopen builds its own from its bound set, `derive` passes the grant by, and the reopen does not reload it.
   - **Its cases and mutants** (`authority/test/default-ask.test.ts`, "the run's ceiling keeps decision 1's grants").
     - Two decision-1 mints in one run (ports 443 and 8443) are each permitted. A carved mint is then permitted and a derivation answers as before, each judged against the ceiling. A default-ask mint of another kind is refused `mint_without_ask` by the table.
     - A forged change, built by wrapping the table's injected check in the test: decision 1's grant with its basis stripped, and the basis on a grant of origin `parent`, are each refused `widening_layer`, with the version unmoved.
     - The mutant where the ceiling does not keep the grant fails the two-mint case (the second mint is `widening_layer`).
     - The mutant where every `issued` change skips the ceiling fails the forged case. It does not fail the carved-mint case: a carve lies inside its `ask` grant, so the ceiling never refuses one on a reachable path, and only a forged change shows the difference.
     - The mutant that drops the origin gate fails the forged case.
   - **Not taken:** exempting every approval-origin grant from the ceiling loop. It is equal under the table's invariants but wider.
5. **The v4 calls** (deliverable 4; form (a), ruling 1 for T94n.4a, point 2).
   - `lookup`, `lookupUse` and `consume`'s pre-use check answer `unsupported-revision`, and `continue` answers `{ state: "unsupported-revision", required: APPROVAL_REVISION }` once B's group commits, first and repeated. Each goes through `unsupported(k)`, which is `priorOf(k)` or a `revised` key (approval-contract.md:345).
   - `viewOf` builds a v4 `Issued` over a revision-1 grant only.
   - No public read is added. `ApprovalContinuationStage` and `ApprovalMediatorDeps` gain no member. The mediator's history (`historyOf`) is unchanged: where `lookup` is not `visible`, it gives the `answered` item only.
6. **Compile, the broker and the composed run are unchanged** (deliverable 5). The grant compiles as every `net.connect` grant does: one permitted `tunnel` destination of its host, port and protocol, with no origin, on the `exec` placement only. With no `ask` rule beside it, the broker permits a later tunnel there with no consult and no decision record. `egress`' and `sdk`'s `src` do not change.
7. **The readers of the new records,** each passing revision 2 by or reading it as the contract gives:
   - `foldJournal`, through `currentRevision`: files the grant as the key's own, so B's commit callback finds it, and marks the key `revised`;
   - `viewOf`: builds no v4 `Issued` over it;
   - `standingGrants`: keeps `standing` grants only;
   - stage A's fold and the mediator's fold: read the run's stream, where no `authority.grant.issued` is;
   - `revalidate.ts`: reads decisions and resolutions only;
   - `reopenAuthority`: reads the bound set and its revocations only (`admit.ts:185–199`), so no mint reloads;
   - `effects`' fold and replay's `inspect`: run-stream projections that the authority journal never reaches;
   - `checkAuthorityBody`: passes `basis: "default-ask"`, a `DECISION_BASES` value;
   - the ledger's append check and the registry: validate the body against `kind-fields.json`'s versions and the committed schema, as the composed cases' SQLite store shows.
8. **Points the contract left to the worker:**
   - the files: `authority/test/default-ask.test.ts` and `sdk/test/composed-default-ask.test.ts` (new), and the asymmetry case in `engine-held-answer.test.ts`;
   - the names: `REVISIONS`, `GRANT_ISSUED_V2`, `grantIssuedV2Draft`, `EGRESS_DECIDED_SCHEMA`, `brokered`, `revised`, `covered`, `mintDefault` and `kept`;
   - `ApprovalMint`'s form: a second optional member, not a union.
9. **The versions.**
   - `contracts` 0.35.4 to 0.35.5 (`export-added`, recorded minor as required), with every peer range `^0.35.0` holding.
   - `authority` 0.9.0 to 0.9.1, a patch. Its API report is unchanged but for its version.
   - `egress` stays 0.5.0 and `sdk` 0.15.0, with their ranges and API reports unchanged. `pnpm-lock.yaml` does not move. `pnpm api` and `pnpm semver` confirmed each.
10. **The cut** (worker ruling 1 for T94n.4a, point 4): AC6's not-reloaded case moved to T94n.7, with the resume work. Its reading (2) stays in the REC.2 row (D-T94n.4a-1), which names it as owed to T94n.7.

## Consequences

- **The cases** (each fails without its check):
  - **AC1 and AC2:** the bodies' validation, the `IssuedR2` fixture, `currentRevision` at each committed digest, and the reload. The revision-2-not-current mutant makes B answer `ledger_unavailable`.
  - **AC3:** the covered mint, its records and scope, and eleven refusals, each with nothing minted and the version unchanged:
    - a `standing` answer, a credentialed miss, a `secret.use`-only ask (T94n.4's credential consult's form), a model-origin ask, a matched ask revoked before the answer;
    - a route-mode record, an `mcp-stdio` placement's record;
    - a record for another effect, a recorded deny, no record, and a record at another schema.

    The origin, recorded-basis, mode and placement mutants each fail one. The table's own refusals and `derive` are cases too, and so is the matched egress mint's revision-1 pin.
  - **AC4:** the v4 calls, also after a reload, and the mediator's history.
  - **AC5** (`composed-default-ask.test.ts`, real SQLite store and T94a's sidecar):
    - the ask is refused 403 `approval_required` at once;
    - B mints at revision 2, and the pushed version carries the grant;
    - the retry and the run's next command pass 200, with no new egress decision and no consult;
    - another port is still asked;
    - the route-mode ask is refused `mint_without_ask` and asked again under the same approval, with nothing reaching the stub. Under the mode mutant, B mints and the retry reaches the stub.
  - **The compile case:** the minted grant's one tunnel destination on the `exec` placement, and none on `mcp-stdio`.
  - **AC6:** a second run asks again. The asymmetry case (`engine-held-answer.test.ts`) commits the ask's broker record before the kill, at the second model call's group, after the command's dispatch and probe. B issues the crashed run's ask on the resumed run, whose next command passes with no re-ask, while T94n.2b's matched case asks again, unchanged.
  - **AC7:** the scan finds no fake key's value in a record, a store file or a model request, and no broker record names a binding. `scopeDigest` and `grantSetDigest` recompute.
- **The widening is the operator's.** On the run's `exec` placement, every later command of the run reaches the approved host, port and protocol with no consult and no record.
- **No public surface moves.** `authority`'s exports are unchanged, so the composed run carries the mint through `runEgress` and `heldAnswer` as it carries a matched one.
- **The ceiling's exception is exact:** it widens only for the table's own default-ask mint and only within the run. A forged basis, or the basis on any other grant, is still refused.
- **Its consumers:**
  - **T94n.4b:** its forms register after these, its `contracts` and `authority` versions size from this ticket's, and its `model-request` decision record passes these readers by.
  - **T94n.5:** its `authority` change sizes from T94n.4b's version. Its MCP grants are its own under decision 3, never decision 1's, and its MCP placement's compile must not carry this grant.
  - **T94n.7:** the resume readings, and the not-reloaded case owed to it.
  - **T115:** its LV-04 egress approval legs read this mint live.
  - **T94o:** its docs page describes it.
  - **REC.2:** the readings in D-T94n.4a-1.
- **The readings for REC.2** (D-T94n.4a-1): the contract's eleven, and a twelfth for decision 4:
  1. the resume asymmetry;
  2. a grant issued before a stop is not reloaded (its case owed to T94n.7);
  3. an approval resolved before a stop whose B never ran is not issued on the resume;
  4. the broker matches the grant without its origin;
  5. no revision-2 view;
  6. REQ-SEC-220's bounds at the request's own scope;
  7. a credentialed miss and a credential consult's ask stay refused;
  8. a route-mode ask is refused;
  9. only the `exec` placement's ask mints;
  10. the broker's record must be committed when B runs;
  11. a tunnel-mode ask to a host and port a route also serves is covered;
  12. the run's ceiling admits decision-1 grants, kept for the run.

## Alternatives considered

- **For ruling 3's point 2 (a route-mode ask):**
  - compile writing no tunnel for a decision-1 grant that a route on the placement covers (the asking command's own tunnel would still pass by the grant, and compile would need to tell a decision-1 grant from a matched one);
  - a compile `deny` destination for the route's host (a deny binds in every mode, so it would refuse the route itself);
  - the mode in the decider's stored value (it changes `egress`' `src`, every egress ask's `argsDigest` and its record, and `sdk`'s rebuild of the asked effect);
  - a `ContinuationDeps` member for the mode (an exported interface's member sizes `signature-changed`, so `authority` would not stay a patch).

  The form taken reads the mode from the broker's own record.
- **For ruling 3's point 3 (the placement):**
  - the decision's origin (the MCP start and the validator's command are both kernel-origin);
  - the intent's tool name (a list of tools fails open for a new placement kind).

  The form taken reads the placement from the record, and its kind from the run's compile: an allow-list of one.
- **For the view:** a public revision-2 read (form (b)). `IssuanceView` and `ContinueResult` are typed over `Issued`, so it would need a breaking `contracts` change, which is the operator's.
- **For the ceiling:** exempting every approval-origin grant (worker ruling 1, point 2, not taken), and a per-change extension without keeping the grant (a second decision-1 mint in the run would be refused).

## Revisit trigger

- REC.2 rules a reading in D-T94n.4a-1, or a revision-2 view is added.
- T94n.7's resume work meets the not-reloaded case.
- An MCP placement gains a network, or a new placement kind is compiled.
- A grant form that compiles into a route is added.
- Any further change to admission's ceiling.
