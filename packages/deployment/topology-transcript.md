# Topology transcript template

This template is reported `release-gate`. The first operator-approved release gate (REQ-ARCH-1210) fills it for each topology that release publishes, and it is never filled or closed at round-1 exit. REQ-PLAT-324 closes there, or at a CI policy check, and is listed as not live-verified until then. Every cell starts unfilled and claims no evidence layer. A cell is filled only from its own evidence, and a cell that is not is listed under "Unverified cells" with its reason.

- **Topology:** the local topology, which is the embedded SDK and the local CLI.
- **Promised platforms:** macOS and Linux (`C0_PLATFORMS`).
- **Scope statement:** left blank here. It comes from HUMAN-H10's readout, at the first public release.

Each cell records what L5 §8's live-executed step names: the raw transcript, the versions and digests of the admitted artifacts, the environment, N, and the timing variance.

## Installation

A fresh install of the admitted artifacts, then a harmless local task and one governed tool command.

| platform | raw transcript | versions and digests | environment | N | timing variance |
|---|---|---|---|---|---|
| macOS | unfilled | unfilled | unfilled | unfilled | unfilled |
| Linux | unfilled | unfilled | unfilled | unfilled | unfilled |

## Fault

The engine, custody, the store and the transport, each killed at a recorded boundary.

| platform | raw transcript | versions and digests | environment | N | timing variance |
|---|---|---|---|---|---|
| macOS | unfilled | unfilled | unfilled | unfilled | unfilled |
| Linux | unfilled | unfilled | unfilled | unfilled | unfilled |

## Recovery

The restart after each fault, with the ledger head's continuity and stale-effect fencing checked.

| platform | raw transcript | versions and digests | environment | N | timing variance |
|---|---|---|---|---|---|
| macOS | unfilled | unfilled | unfilled | unfilled | unfilled |
| Linux | unfilled | unfilled | unfilled | unfilled | unfilled |

## Erasure

One scope erased, with its keys destroyed and its content no longer readable.

| platform | raw transcript | versions and digests | environment | N | timing variance |
|---|---|---|---|---|---|
| macOS | unfilled | unfilled | unfilled | unfilled | unfilled |
| Linux | unfilled | unfilled | unfilled | unfilled | unfilled |

## Restore

An old backup restored, with its declared escrow semantics checked and the store held for recovery until the operator releases it.

| platform | raw transcript | versions and digests | environment | N | timing variance |
|---|---|---|---|---|---|
| macOS | unfilled | unfilled | unfilled | unfilled | unfilled |
| Linux | unfilled | unfilled | unfilled | unfilled | unfilled |

## Unverified cells

This is the disclosure that REQ-PLAT-324 and L5 §8's public step ask for. Every cell above that is not filled from its own evidence is listed here with its reason. In this template, no cell is filled, so every cell is listed.

| section | platform | reason |
|---|---|---|
| Installation | macOS | not run: filled at the first operator-approved release gate |
| Installation | Linux | not run: filled at the first operator-approved release gate |
| Fault | macOS | not run: filled at the first operator-approved release gate |
| Fault | Linux | not run: filled at the first operator-approved release gate |
| Recovery | macOS | not run: filled at the first operator-approved release gate |
| Recovery | Linux | not run: filled at the first operator-approved release gate |
| Erasure | macOS | not run: filled at the first operator-approved release gate |
| Erasure | Linux | not run: filled at the first operator-approved release gate |
| Restore | macOS | not run: filled at the first operator-approved release gate |
| Restore | Linux | not run: filled at the first operator-approved release gate |
