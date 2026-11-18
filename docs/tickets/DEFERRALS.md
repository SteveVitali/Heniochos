# Deferred obligations ledger

> **Maintained companion — NOT a generated ticket.** Committed and hand-maintained; preserved
> across any ticket regeneration; never overwritten or deleted. It has no `NN_` sequence prefix
> so it is not mistaken for a chain ticket.

The rules:
1. **Every run, first:** read this file. If the ticket you are about to implement — or a
   prerequisite it depends on — unblocks any `OPEN` row, **closing that row is part of your
   run**: verify it for real, then flip it to `DONE` with the `date -u +%F` date and evidence.
2. **Never delete a row.** Flip `OPEN` → `DONE` (verified) or `WONTFIX` (with a reason).
   History stays.
3. **When you defer something new,** append a row here in the same run that defers it. A
   deferral that is not in this file did not happen.
4. **Gates refuse to pass** while any `OPEN` row scoped to that phase remains. Treat an open
   row as gate-blocking.
5. **Human work is scheduled, not deferred by default.** A `P` (human-prerequisite) row, or any
   row whose `unblocked by` names a person, carries:
   - `owner: <who>` and `trigger: <date -u +%F | ticket id>` in `unblocked by`;
   - `withholds: <claim>` in `why deferred`.
   The same obligation deferred a second time (an appended `DEFERRED-AGAIN <date -u +%F>` note)
   stops the chain for the operator's explicit choice: keep with a plan (a new trigger), amend
   the spec, or waive by ADR. (`H` is a handoff seam, not human work.)

Status values: `OPEN` (owed) · `PARTIAL` · `DONE` (verified — add `date -u +%F` + evidence) ·
`WONTFIX` (add reason) · `ACCEPTED-SKELETON` (intentionally minimal for now; revisit at the
named ticket). Optional `kind`: V (verification) | F (functionality) | D (deviation) |
H (handoff seam) | P (human prerequisite) | X (other).

Pre-existing normalized debt is tracked in `docs/build/BACKLOG.csv`; a row here cites its
`BL-` id where one exists (no duplication).

| id | item | why deferred | unblocked by | how to verify | proxy now | status |
|---|---|---|---|---|---|---|
| D-T1-1 | kind V. The LV-11 CI legs of REQ-PLAT-100, REQ-PLAT-101, REQ-PLAT-105, REQ-PLAT-112, REQ-PLAT-232 and REQ-SCOPE-106 over the composed build (T1 AC11) | Live-first acceptance: these CI rows close only on LV-11 run over the build artifacts and stores of a composed LV-01 run at the same gate (SR-03); T1's fixture results never close them | T106 at GATE-LIVE-0; re-checked by T121 at GATE-LIVE-1 | On the operator's local runner, `pnpm lv11 --artifacts <the composed run's tarballs> --store-id <each StoreId>`: every registered check passes, and the check-result record is attached to that gate's evidence report | fixture-verified: the tooling suite passes on Node v24.22.2 and v26.13.0; `pnpm lv11` passes 6/6 over T1's own composed build, with no store ids | OPEN |
| D-T1-2 | kind V. The LV-09 legs of REQ-PLAT-103 and REQ-DX-533 (T1 AC2) | Both rows are live-executed. Their path is LV-09 COMPOSED at GATE-LIVE-1, and T1 reports them fixture-verified only | T118 at GATE-LIVE-1 | T118's evidence report binds back to T1's PR: a standalone adoption from packed tarballs through `tooling/pack/harness.mjs` (online), on every C0-advertised target | fixture-verified: the harness passes 4/4 cells (macOS 14.4 arm64, Node 24 and 26, npm and pnpm) over the template tarball, each import with type stripping off | OPEN |
| D-T1-3 | kind V. REQ-PLAT-106, reported `release-gate` (T1 AC12) | A NONE (release) row: it closes at the operator-approved release gate (REQ-ARCH-1210) or at a CI policy check, and is listed as not live-verified (spec §3.6) | The first operator-approved release gate | A review that the workspace uses pnpm workspaces, Turborepo and Vitest on the reference Node lines: root `package.json`, `pnpm-workspace.yaml`, `turbo.json`, and a `pnpm test:matrix` run | engineered: recorded in `docs/build/pr/T1.md` § Workspace | OPEN |
| D-T1-5 | kind D. Turborepo 2.11 shares its local cache across git worktrees, so turbo runs in the build worktree wrote their cache under the main worktree's `.turbo/` (gitignored; found by the coordinator at the T1 boundary, 2026-11-12) | Found after T1 closed. The build's caches belong inside the build worktree (manifest operating rule 5; OQ-16 A) | T1 (landed) · trigger: T2 · owner: the T2 worker | The committed turbo configuration keeps the local cache inside the worktree it runs in; `pnpm lv11` and the tooling suite run in the build worktree, and the main worktree's `.turbo/` gains no entries (the coordinator removed the stray cache at the boundary) | interim: each worker exports `TURBO_CACHE_DIR=/Users/stevenvitali/Heniochos-heniochos-spec1/.turbo/cache` before running turbo | OPEN |
