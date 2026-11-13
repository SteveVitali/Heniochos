# ADR-110: SR-11 record for REQ-POS-512's "replace built-ins by name": no conflict with REQ-KRN-202

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T22
- **Requirement ids:** REQ-POS-512, REQ-KRN-202, REQ-POS-500
- **Spec:** §4.2 (REQ-POS-512 and REQ-KRN-202 rows); P5 F14 (P5:715); K7 §4.2; the manifest's SR-11 records ("POS-512 → KRN-202, if the ticket confirms a conflict")

## Context

REQ-POS-512 says the stack is named and ordered, and that user components replace built-ins by name before exclusions apply (P5 F14: Deep Agents splices user middleware into a named stack, and profile exclusions win after custom replacement). REQ-KRN-202 says slot keys are package-scoped, carry their contract major and are never bare strings. The decomposition asked this ticket to confirm or refute a conflict: if one is confirmed, REQ-KRN-202 governs, the clause is recorded superseded with both ids, and no test asserts it.

## Decision

**No conflict is confirmed.** The clause is implemented and tested as written.
- REQ-KRN-202 governs slot keys, the addresses of slots. REQ-POS-512's "name" is a component's name in the stack. Heniochos names a component by its kind, `<package>#<export>`, which is package-scoped by REQ-DX-132's grammar, or by the definition's own instance name, which K7 §5.5 already uses to address components in overlays. Neither is a slot key, and neither is a bare string standing for a slot.
- K7 §4.2 rejects names as identity, not as handles. Replacement by name changes which component fills the place; the instance id is still content-derived (ADR-107).
- So an overlay component with an existing name replaces that component in place, in the same slot, and the overlay's exclusions apply after its components, so an exclusion also removes a replacement of the same name, as P5 F14 records ("exclusions win after custom replacement"). `order.test.ts` asserts both, and the kit case `replaces-by-name-before-exclusions` repeats them.
- The second clause, that a recursion count is never the only loop bound, is held by `recursion_only_bound` (ADR-109).

## Consequences

- No clause of REQ-POS-512 is superseded, and REQ-KRN-202 is unchanged. The coordinator's SR-11 list can record this row as "no conflict (T22, ADR-110)".
- REQ-POS-512 stays a NONE (property) row: fixture-verified, with the API report as its property evidence, and not live-verified. No LV-11 check exists to re-read it yet.

## Alternatives considered

- **Confirm a conflict.** That would treat any name as a bare string. Component kinds are typed, scoped identifiers, and REQ-KRN-202 does not speak to them.
- **Replace by slot only.** A one-filler slot already replaces its default by filling it. That leaves many-filler slots, chains and providers, with no way to swap a built-in without excluding it and re-ordering, which is the factory-ordered stack K7 F1 rejects.

## Revisit trigger

The C1 document overlays (REQ-KRN-214) address components differently, or the kernel's named stack (T51) needs replacement across slots.
