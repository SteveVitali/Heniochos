# ADR-119: The maintenance fence with drain, and the SQLite migration gate by declared minimum versions

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T25
- **Requirement ids:** REQ-ARCH-814, REQ-ARCH-920
- **Spec:** §5.1 ("Migration: SQLite uses fence-and-drain"); Appendix D.3 (the maintenance and migration spellings; the maintenance fence kept apart from the writer fence, FND-O2-102); X3 §5.1 (X3:342, the state diagram, the failure line "crash mid-migration resumes from the committed step"; X3:1666); X2 S-g and G-g (X2:906); R2 §7.5; ADR-116, ADR-118

## Context

REQ-ARCH-814 requires store schema migrations to declare minimum writer and reader versions, and to either fence live writers or be restricted to changes every admitted older writer tolerates, while runs keep their spec version. REQ-ARCH-920 places fence-and-drain on SQLite at C0, and expand-only steps on Postgres at C1. D.3 spells the records `ledger.maintenance.fence_taken`, `ledger.maintenance.fence_released` and `ledger.migration.step_applied`. It says the maintenance fence is not the writer fence, and the two never share a record. T24's SQLite schema was one script at `user_version` 1 that refused any newer file. X2's G-g asks what an older writer does while a newer process migrates a shared store.

## Decision

- **Steps.** The SQLite schema is a list of numbered, forward-only `StoreMigration` steps: `{ version, minWriter, minReader, change }`. Step 1 (`SQLITE_MIGRATIONS`) is T24's schema plus T25's columns. Store code knows a list of steps (`deps.migrations`, default the built-in one) and writes as the highest version it knows. A new file gets step 1, and later steps run only through `RunLedger.migrate`.
- **Minimums, recorded and checked.** The `stores` row holds `min_writer` and `min_reader`, which a step can only raise. Every write (`commit`, `keep`) checks the minimum writer version inside its transaction, and code below it gets `unavailable` `writer_below_minimum`. An open of a newer schema succeeds only while the code meets its minimum reader version (`store_schema_newer` otherwise), so an older reader still reads what it may. `describe()` reports the minimums as `heniochos/ledger/sqlite-store@<n>` schema references in `capabilities.migration`.
- **Fenced or tolerated.** A step that raises neither minimum is one every admitted older writer tolerates. It runs without the fence, and older writers keep writing. A step that raises a minimum excludes an admitted writer, so it runs only under the held maintenance fence. `migrate()` without `fence` refuses `maintenance_fence_required` and applies nothing. The store refuses such a step too (`maintenance_fence_required`), so the rule does not rest on the ledger alone.
- **The maintenance fence.** `MaintenanceState { generation, fenced }` is on the store's own record: `stores.maintenance_generation` and `maintenance_fenced` in SQLite, and a store field in memory. A commit moves it only by naming it: taking the next generation, holding the current one, or releasing it. While it is taken, every commit that does not hold it is refused `store_maintenance`, and so is every renewal and new run.
- **Drain.** `migrate({ fence: true })` takes the fence, recording `ledger.maintenance.fence_taken { generation, purpose: 'migration', drainMs }`. It then waits on the injected timer until no open run holds a live lease: each must be released, expired on the store's clock, or a dead holder's on this host. Renewals are refused under the fence, so a live holder's lease expires within its length, and the holder stops (ADR-118). Each step then commits with `ledger.migration.step_applied { version, from, minWriter, minReader, fenced, generation }`. The step's change, its `user_version` and its minimums go in the same transaction. Last, the fence is released with `ledger.maintenance.fence_released { generation, outcome: 'completed', steps }`. A drain past `drainMs` releases the fence with `outcome: 'drain_timeout'` and applies nothing. A refused step releases it with `step_refused`. A fence left taken by a migration that stopped between its commits is resumed under its generation, from the committed step.
- **Where the facts go.** The D.3 events are on the store's `operations` control stream (`partition: ledger`, `stream: maintenance`; X3 §5.1), under the `ledger` producer, chained like any stream. `kind-fields.json` states them (audit, C0) with `streams: ["control"]`. The generator now accepts an owner-stated `streams` for a D.3 spelling, whose table row has none, and refuses it for any other row.
- **The two fences apart.** No maintenance column is on `streams`, `runs` or `events`, and no writer fence or lease column is on `stores`. No maintenance body names a fence, holder or lease, and no writer-fence, lease or takeover record names a generation. Taking the maintenance fence moves no writer fence, and a takeover moves no maintenance generation.
- **Runs keep their spec version.** A step changes the physical schema and never an event's bytes. A run created before a migration keeps its header (`heniochos/ledger@1`), its records and its chain, and a newer writer takes it over and continues it.
- **The memory store.** It has no physical schema, so it declares no `versions()`. It implements the maintenance fence, so the shared suite's `fences-maintenance-apart` case runs on both stores.

## Consequences

- An old writer meeting a fenced migration stops twice over: its appends are refused under the fence, and once the minimum passes it, every write it attempts is refused. Its run is resumed by a newer process, under the same spec version.
- A fenced migration stops every live writer of the store. Live runs are taken over after it, with reason `lease_expired`.
- A new file is created at step 1, whatever later steps the code knows. Its later steps run through `migrate`, as on any older store.
- A step's change is SQL that the step's author keeps compatible with the code that writes it. The gate enforces the declared minimums, not the SQL's effect.
- `ledger` 0.4.0's sqlite subpath now loads `node:os` too, for `localHost()` (ADR-118).

## Alternatives considered

- **Migrating automatically at open.** That is the S-g hazard itself: a new process would change the schema under a live old writer. Steps run only through an explicit `migrate`.
- **A `migrations` history table.** The `step_applied` events on the operations stream are the history, chained and verified. `user_version` and the minimums on `stores` are the gate's state.
- **The maintenance fence on the stream rows.** That would make the two fences share records, which D.3 rules out.
- **Renewals allowed under the fence, with the drain waiting for releases.** A holder that never released would then block every migration until the drain timed out. Refusing renewals bounds the drain by the lease length.

## Revisit trigger

Reopen when the Postgres store lands with expand-only steps (REQ-ARCH-920's C1 slice), when a step needs to run without stopping live writers on SQLite, or when restore (`ledger.store.restored`, REQ-ARCH-928) needs the maintenance fence.
