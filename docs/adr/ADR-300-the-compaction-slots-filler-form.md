# ADR-300: The compaction slot's filler form

- **Status:** Accepted
- **Date:** 2026-11-30
- **Ticket:** T94c
- **Requirement ids:** none stamped. It binds REQ-KRN-516 and REQ-KRN-522 (T75's; LV-06 legs on D-T75-1), so the compaction chain assembles through compose.
- **Spec:** REQ-KRN-516 (spec:2635), REQ-KRN-522 (spec:2641); K7 §3.4 (K7:242, :244, :246). Amends ADR-064 (the catalogue's slot shapes) and ADR-121 (assembly's create check), and resolves ADR-296 decision 9 (D-T94-4).

## Context

ADR-296 decision 9 found the defect (D-T94-4). compose's catalogue declares `context/compact@1` a `chain` (`contracts/src/compose/vocabulary.ts`), and `assemble`'s create check refused any chain filler that is not a function (`compose/src/assemble.ts`). context's binder reads the slot as `CompactionStrategy` objects (`context/src/assembly.ts:27–29`), so no plan with a compaction component assembled through compose: not the reference agent, A3 or the conversation definition.

The spec reads the slot as context's binder does. K7:244 makes `context/compact` a "chain (ordered strategy list, REQ-POS-506)". REQ-KRN-516 runs "the components in order", and REQ-KRN-522 makes each strategy "a component in the `context/compact` slot". compose's rule stays right for the stage chains, `model/request` and `tools/args` (K7:242, :246).

These items land here by the coordinator's routing of D-T94-4 (`2026-11-29-D-T94-4-routing.txt`, SHA256 `bedb0bce…20e1`), its ruling 0 for T94c, point 2 (`2026-11-29-T94c-ruling-0.txt`, SHA256 `40fb80c1…63f8`), and its ruling 1 for T94c, point 2 (`2026-11-29-T94c-ruling-1.txt`, SHA256 `a5ce26ee…d123`).

## Decision

1. **Form (a), the catalogue carries the filler form,** by the operator's answer (operator decisions, addendum 19, item 27: "SlotContract member, 0.35.0 (Recommended)").
   - `SlotContract` gains one optional member, `chainFiller`, with two values: `"stage"` (a stage function, which an absent member also means) and `"strategy"` (a strategy object, an ordered strategy list).
   - `SLOT_CATALOGUE` sets `chainFiller: "strategy"` on `context/compact@1` only. `model/request@1` and `tools/args@1` leave it absent.
   - compose's create check refuses a non-function chain filler unless the slot's contract names the strategy form. compose's source names no slot key, so the catalogue stays the one source of slot shapes. A test holds compose's source free of `SLOT_KEYS` and of every catalogue key as a literal.
2. **The semver gate's verdicts.**
   - Form (a), run first, with no version bumped: `contracts` sizes **major** (`signature-changed` on `SlotContract`, `contracts/api/compose.api.json`), with minors for `schema-changed` (`heniochos/slot-contract@1`), the two sandbox bodies of ADR-301 (`schema-added`, `export-added`) and the registry's `vocabulary-value-added` rows. compose's report did not change. So `contracts` moved 0.34.0 → 0.35.0, with all 22 peer ranges at `^0.35.0`, and `CONTRACTS_MAJOR` and the reference literal at `"0.35"`, as T90a's and T93b's breaking moves did.
   - Form (b), a compose-only rule over existing catalogue data, has no data to read: the three chain slots are each `chain`, `0..many` and removable, and differ only in `key` and `owner`. So (b) is a hard-coded `context/compact@1` key in compose. It changes only compose's source and no exported signature, so the gate would size no `contracts` change and compose at patch. That is the evidence that (b) is possible but keys the check by a literal, which the routing names as the fallback only.
3. **`heniochos/slot-contract@1` is edited in place,** its new member optional (ruling 1 for T94c, point 2). No record or other schema carries it. It is read only by `contracts/schemas/slot-contract.1.json` and `contracts/api/package.api.json`. Addendum 18, item 26, edited `@1` in place for the same reason, that no stored record changes its meaning.
4. **Nothing else about the slot changes.** A chain's members are still sorted by their declared ordering, and each filler is still guarded through `intercept`, whose proxy reads an object's non-function members through (so a strategy's `id` and `instance` read back). No plan digest moves: `heniochos/plan@1` holds slot keys only, and resolve reads only a slot's kind, removability, cardinality and order. T93's plan digests and T93a's fence pass unchanged.
5. **The `chain(key)` accessor on a strategy-form slot.** It is unchanged and calls stage functions only. On a strategy-form slot, each object filler fails its call and degrades (the slot is removable), so a binder reads a strategy-form slot through `slot(key)`, as context's binder does. That is for REC.2.

## Consequences

- The reference agent, A3 and the conversation definition assemble through compose with `definitionComponents`' fillers. `contextFromAssembly(assembly).compaction` holds the `summarize-oldest` strategy, its `instance` equal to the plan's `compact` instance (`sdk/test/composed-admission.test.ts`). T90's binders test fills the slot and reads it back (`tooling/test/binders.test.mjs`).
- A non-function filler of `tools/args@1` or `model/request@1` is still refused `create_failed` (`compose/test/chain-filler.test.ts`).
- Two mutants fail. A compose that admits a non-function filler on every chain fails both stage-chain cases. One keyed on `context/compact@1`'s literal fails the source scan.
- For a new package's START, a `contracts` peer range is now `^0.35.0`.

## Alternatives considered

- **Form (b), a hard-coded key in compose.** Rejected: it writes a slot key into compose, so the catalogue would no longer be the one source of slot shapes.
- **A new slot kind, `strategy-chain`.** Rejected: it changes `SLOT_KINDS`, a closed vocabulary that resolve, the census and the plan read, and so moves plan digests.
- **Wrapping each strategy as a function.** Rejected: context's binder reads objects, and REQ-KRN-522 makes each strategy itself the component.

## Revisit trigger

A second strategy-form chain slot, or a binder that needs `chain(key)` over strategy objects.
