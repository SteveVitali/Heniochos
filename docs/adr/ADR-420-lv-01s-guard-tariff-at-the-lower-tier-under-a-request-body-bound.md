# ADR-420: LV-01's guard tariff at the lower tier, under a request-body bound

- **Status:** Accepted
- **Date:** 2026-12-22
- **Ticket:** T101e. **A change to a budget and pricing rule made by coordinator ruling** (worker rulings 12 and 13 for T101e), not by the worker. It amends ruling 1 for T101's "worst case" choice of tier.
- **Requirement ids:** none stamped. The rows LV-01's runs evidence are stamped by their owning tickets.
- **Spec:** none changed. No package source, `contracts`, `tooling/` or schema change; no version or lockfile move.
- **Amends:** T101c's tariff (`packages/reference-agent/test/legs/haiku.ts`' `HAIKU_TARIFF`, ADR-412), which priced every call at Haiku 5.5's higher tier. Also T101's model slot (`legs/lv01.ts`, ADR-409, with ADR-419's change), which gains the body bound. The price table and the capability snapshot keep both tiers as retrieved.
- **Builds on:** ADR-412 (the tariff and its retrievals), ADR-409 (T101's run path), ADR-419 (the slot's other change), ADR-415 (this ticket's run decisions, the 4,096-token output cap among them).
- **Consumers:** T101e's paid jobs, the fixture mode (AC9) and the named real case.
- **Evidence:**
  - `packages/reference-agent/test/legs/haiku.test.ts`, T101c's AC5 case, changed by coordinator ruling 13 (case (a)). The mutant that restores the higher tier fails it on its own assertion.
  - `packages/reference-agent/test/lv01-job.test.ts`' cases (b) and (c). The mutant that removes the size bound fails (b) on its own assertion. Each mutant was run confined and restored SHA256-equal.
  - `docs/build/runs/T101e.md`, Evidence log E29, E31 and E32.

## Context

Attempt 3's run 3 was refused `budget_exhausted` at call 22 (E29). The guard was working as designed. Each broker lease is a tenth of what remains (S4:471). Each call is reserved at the worst case its tariff gives. `HAIKU_TARIFF` priced every call at the over-100,000-token tier: USD 0.625 per MTok in (the 5-minute cache write) and 2.50 out. That is five times the tier every G0 call met; the largest reported prompt was 7,452 tokens. Under that tariff a ts-01 run's worst case per call outgrew a tenth of the remainder after 18 real calls. A guard denial records its call unpriced, which holds the job (cause 2). The spec's envelope is USD 0.30 at list price, not at a tier no call reaches.

## Decision

1. **A pre-dispatch bound in T101's slot.** `bodyBound` wraps the run's backend, and a rendered request body over `MAX_BODY_BYTES` (90,000 bytes) is refused at the client's dispatch gate. A body of a form whose size it cannot read is refused too. The refusal is typed (`bounds_exceeded` at `["request", "body"]`) and comes before `start`, so nothing is recorded as requested and nothing is sent; the run stops. A body of exactly 90,000 bytes passes.
2. **The tariff prices at the tier up to 100,000 prompt tokens only:** input at the larger of base input (USD 0.10) and the 5-minute cache write (USD 0.125), so USD 0.125 per MTok; output at USD 0.50 (`pricing.md:36`). A 1-hour write is never sent (D-T44-2). The price table and the snapshot are unchanged, so each call's cost record is still priced from the table, at its own tier.
3. **Why no sent call reaches the higher tier.** Each content token covers at least one byte, and the body carries the whole prompt's content, so the content's tokens cannot outnumber the body's bytes.
   - Two forms of prompt token are not carried as bytes of the body:
     - the tool-use system prompt the provider adds to every request with `tools`, 286 tokens for Haiku 5.5 at `auto` (`pricing.md:248`, `:265`);
     - the provider's own message framing, whose count no retrieved line gives.
   - The bound leaves a 10,000-byte margin below the 100,000-token threshold for them, which is many times the tool prompt.
   - Run 3's 18 answered calls reported 0.435 to 0.462 input tokens per body byte, the tool prompt included, so a 90,000-byte body is near 42,000 tokens.
4. **The output cap stays 4,096** (worker ruling 12, point 3). Under this tariff its share of a reservation is USD 0.002. No recorded output passed 813 tokens.
5. **The landed case changes, by coordinator ruling 13:** T101c's AC5 case now asserts this tier (`[0.125, 0.5, 0.625]`: input, output and their sum per MTok). Its title's tier word is now "lower", its comment cites `pricing.md:36`, and its file header names "the higher tier restored" as the mutant in place of "the lower tier". Every other landed assertion stays.

## Consequences

- **A G0 run's list-price spend is bounded by USD 0.30 exactly as the spec states.** Every sent call is priced at its own tier, which is the lower one, and the guard's tariff is that tier's highest input rate.
- **The guard's replay** (case (c), S4:471's rule over run 3's recorded bodies, estimates and charges):
  - Under the old tariff it reproduces the record: the renewal after call 21 is declined, and call 22 is refused.
  - Under this tariff no recorded call is short. At call 22 a lease of USD 0.027958 stands against the call's USD 0.004317.
  - Past call 22, at the run's growth (+821 body bytes and +304 reported input tokens a call, mean output 587), the first refused call projects to call 88. Its body is about 72,000 bytes, under the bound.
  - The run's own allocation is 150 model calls, and no G0 run on record passed 19.
- **A run whose body grows past 90,000 bytes stops at that call,** typed, and its job holds as any call that sent nothing does (D-T101e-5). ts-07's tool results can each be up to 30,000 characters (REQ-KRN-421's budget), so its history can reach the bound sooner than ts-01's.
- The reservations shrink about fivefold, so the run account's leases cover many more calls.

## Alternatives considered

- **A lower output cap under the old tariff:** it moves the first refused call only from 22 to about 26 (2,048) or 28 (1,024) (E29).
- **A larger run envelope:** the operator's line (HUMAN-H3), not this ticket's.
- **A bound of 99,714 bytes (100,000 less the tool prompt):** it assumes the provider's framing adds no tokens beyond the body's JSON overhead, which no retrieved line states.

## Revisit trigger

- A G0 or later leg whose prompts need bodies over 90,000 bytes.
- A provider change to Haiku 5.5's tiers, its tool-use system prompt, or its prompt-length rule (`pricing.md:230`).
- A run refused `bounds_exceeded` at the bound.
