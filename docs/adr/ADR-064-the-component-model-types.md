# ADR-064: The component model types in `contracts/compose`

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T12
- **Requirement ids:** REQ-DX-143, REQ-KRN-204, REQ-ARCH-213 (SD-040)
- **Spec:** §4.1, §4.2 (what `compose` consumes); K7 Parts K7-A and K7-B (K7:136–533, K7:1292); U1 §3.5 and §5.1–§5.4 (U1:1392); X1 §8 and §11.2

## Context

Components fill typed slots of five kinds, and the slot, declaration, ordering and knob types must live in `contracts` so that the parts that only provide components need no `compose`. T2's slot-key grammar (SD-153) is `<part>/<name>@<major>` with kebab-case names. U1's catalogue spells its names with dots and camel case, and the glossary lint bans a bare "manifest".

## Decision

- **Records**, one TypeBox source each: `SlotKey` (the text form, T2's grammar), `SlotKind`, `SlotContract`, `Ordering`, `KnobSpec` (bounds in its JSON Schema, at least one observable effect, an effect test, `researchOnly`), `ComponentPlacement` (K7 §4.4's four classes), `ComponentIdentity`, `ComponentDeclaration`, `ComponentInstance` (resolved knob values with every default applied, and their `configDigest`), `heniochos/plan@1` (`ResolvedPlan`), `RunSettings` and the `compose.plan.bound` payload `PlanBound` (`heniochos/compose/plan-bound@1`).
- **Names.** K7's `ComponentManifest` is `ComponentDeclaration`, for the glossary, as T11 named `CopyAlias`. K7's `Placement` is `ComponentPlacement`, since `placement` already names a compute identity.
- **Slot keys.** `SLOT_KEYS` holds the C0 keys in the grammar's kebab-case form of U1's names, for example `kernel/decision-prepare-request@1` and `kernel/observe-outcome@1`, with `context/notice@1` as written. `SLOT_CATALOGUE` gives each key's kind, cardinality, removability and owner, the part its key names. U1's `observe/*` family is not a key: its namespace is no part. An owner adds an observer slot under its own part. The C1 decision slots join when their owner lands.
- **Defaults.** A decision slot is never empty: its default is `owner-default`, the filler its owning part ships, named when that part lands. The control-strategy default is U1's `@heniochos/strategies#toolLoop`.
- **`Assembly` and `Component`** are TypeScript interfaces in `./compose`. A seam whose members are functions has no JSON Schema. Its records (`SlotKey`, the plan digest, `ComponentDeclaration`) are sourced. This is AC5's one recorded difference: `Assembly` has no TypeBox source.
- **Bindings at C0.** `plan@1` binds the execution envelope by profile and digest, and the effect policy by digest. `RunSettings` carries the envelope profile without overrides. Both join T13's `ExecutionEnvelopePolicy` (D-T12-1).
- **The graph rule.** `COMPONENT_ONLY_PARTS` (`context`, `tools`, `instructions`, `verify`, `profiles`, `improve`) may not depend on `compose`: `checkGraphFile` and `edgeRules` report `component-part-depends-on-compose` (REQ-KRN-204). `contracts/compose` importing `compose` is already `contracts-io-import` (arch-113) and `r2`.

## Consequences

- T22, T26 and T27 resolve, assemble and declare knobs over these types, and the slot owners (T51, T52, T53, T54, T87, T88) fill the catalogue's slots.
- A new C0 slot is a contracts change. Its key must pass T2's validator.

## Alternatives considered

- **U1's dotted names as keys.** They fail T2's validator, which AC3 binds.
- **Named default fillers now.** They would invent export names that the kernel's ticket has not chosen.

## Revisit trigger

T2's grammar widens to dotted names; a C1 slot lands; the component host (C1) needs a placement class the four lack.
