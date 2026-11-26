# ADR-271: The context kit's package test bound raised to 600 s

- **Status:** Accepted
- **Date:** 2026-11-26
- **Ticket:** T82
- **Requirement ids:** REQ-KRN-221 (the part's kit through T19's runner), REQ-PLAT-100 (the matrix on both Node lines)
- **Spec:** T82 coordinator ruling 3 (`docs/planning/work/_coordinator/2026-11-26-T82-ruling-3.txt`, SHA256 d5b8e068a71e3b20fc48c829a2f444e6d3251fde35a078111ebbc968c5e4a7ab); ADR-197, ADR-255, ADR-267

## Context

`packages/context/test/kit.test.ts` › "the context kit › passes S0–S4 with every case, STATE-PRES-1 at S3, and each configuration key takes effect" runs the whole context kit in the package suite under an explicit 300,000 ms bound, set when T76a added the summariser cells (36302bd). This change does not touch `context`. Under load from outside the build, the case passed its bound in two successive T82 gate runs:

- gate run 3: Node v26.13.0, the 300,000 ms bound, at load about 55 (10:05:55Z to 10:45:49Z, loads 32.28 to 56.98);
- gate run 4: Node v24.22.2, 343,692 ms, at load about 55 to 60 (from 11:02:49Z, load 45.26).

Earlier, T81's gate 1 recorded the same case at 158.5 s on v26 and 185.4 s on v24, at load 37 to 59. In T81's gate 2 the kit's child was cut at ADR-255's then 180 s cap (ADR-266's `ETIMEDOUT` at 180,018 ms). A repeat timeout of one case blocks a gate (START's load rule), so T82 returned TICKET-BLOCKED (its block 2).

## Decision

The operator's answer, addendum 15, item 22, received 2026-11-26T15:42:39.130Z, verbatim: "Raise to 600 s, then speed it up (Recommended)". The option read: "One separate test commit in T82, with an ADR, raises that one test's bound from 300 s to 600 s, and the whole gate reruns, about 1.5 to 2 hours. I also schedule a small tooling ticket, after T82a, that runs the context kit's slow stage across several child processes, so its time stops growing with load."

- That one case's bound goes from 300,000 to 600,000 ms, in a separate `test` commit, with a comment naming this record.
- Nothing else changes. No case is removed, skipped, reduced or made cheaper, and no other bound moves.
- No outer limit cuts the case below 600,000 ms. A case's own bound overrides the turbo wrapper's `--testTimeout=120000` default (ADR-197), and no guard holds context's package bounds. ADR-267's two context cases (the pairing and state-grid cases) and the kit child cap (300,000 ms) are unchanged.

## Consequences

- **What this amends.** The case's earlier 300 s bound (T76a). ADR-267 does not hold this case and is unchanged.
- **The cost.** A real hang in this case now costs up to 600 s before it is reported. Every gate still records its time on each Node line, with the loads.
- **Next.** The speed-up ticket is the coordinator's. It follows after T82a and runs the kit's slow stage across several child processes.
- **Size.** One changed line and this record, outside T82's budget.

## Alternatives considered

- **Rerunning at a lower load only.** The build takes no pass by rerun, and the load comes from outside the build.
- **Making the kit cheaper,** for example with a smaller state grid. The operator's option keeps every case whole, and the speed-up ticket parallelises it instead.

## Revisit trigger

The case over 400 s (two-thirds of the new bound) at any measured load, or the speed-up ticket landing.
