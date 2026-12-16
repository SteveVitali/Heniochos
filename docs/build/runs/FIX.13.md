# Run ledger: FIX.13, a network grant's run read to its typed end

- Harness: claude-code/claude-opus-5-5/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-16T05:42:18Z (the clock as this ledger was first drafted; the branch was made at 05:39:52Z)
- Closed: 2026-12-16T06:29:37Z
- Spec: docs/tickets/101k_FIX.13__net-grant-run-end.md (SHA256 d6a6064f…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-fix-11a at 2f4057c0b6a8d50122fe747746c2e8b2387ba8a5 (FIX.13's insert, on FIX.11a's close 719d92bd)
- Branch: stevenvitali/heniochos-spec1-fix-13; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-16-FIX.13-worker-start.txt` (SHA256 1b8bd1b9…), worker prompt a65c9a4f…, chain notes afc05f45…. No subagents, so the self-review and gap analysis follow implement-spec's on-disk fallback: each re-reads the contract and the tree from disk.
- Pins re-hashed at start, all matching: the contract d6a6064f…; spec 116c9cc4…; package-graph.csv 2213cb9f…; the ledger lines eb44a4ea…; the eight rulings the START names (T100e rulings 3 and 6, the FIX.13 drafter START, FIX.13 ruling 1, FIX.9 ruling 1, FIX.10 ruling 1, FIX.11 rulings 2 and 3).
- Cap (worker ruling 6 for T100e, point 4; START rule 10): `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run, `--maxWorkers=2` on every direct vitest run, one test command at a time.

## Status

- 2026-12-16T05:39:52Z: branch made from 2f4057c0, clean. LEDGER CURRENT STATE reads `nextTicket` FIX.13, `chainTip` stevenvitali/heniochos-spec1-fix-11a.
- 2026-12-16T05:42:18Z: AC power; load 2.26; swap 7,911 of 9,216 MB; 40 GiB free.
- 2026-12-16T06:23:19Z: the final gate ran once on the final tree with no rerun, and was green. Typecheck passed 50/50. The matrix passed 51/51 on v24.22.2 and v26.13.0. LV-11 was 59/66, red only on scope-104 (`corpus-not-supplied`), with plat-100, scope-107, krn-224 and plat-410 passing. Format was clean and lint passed 51/51. `pnpm api` changed no file, and api, semver (0 changes), registry and schemas were clean. All runs were on AC power, with no host sleep in any window, swap from 7,534 to 7,742 MB, and 43 GiB free. The table is in the PR body.
- 2026-12-16T06:29:13Z (git 598b7fe5 committer time): the change committed (`598b7fe5`). The sweeps were clean on its staged set: confidentiality (50 terms, floor 50; pre-commit), secrets (clean, names only), and the full-surface sweep (clean: 50 terms; contents, paths, commit messages, refs). The validators exited 0 on it: `check-build-memory.sh .` (no violations, 146 warnings, none on FIX.13) and `. --staged` (no violations, 0 warnings).
- ci: none-declared (locally-green) (`ci-boundary.sh --ledger docs/build/LEDGER.md --ticket FIX.13 --no-wait`; no CI file in the tree; its record `docs/build/logs/ci-FIX.13.json` is gitignored).
- The trace: `build-trace.py record` is not run, as at every earlier ticket in this build.
- The close (2026-12-16T06:29:37Z):
  - The LEDGER's OPEN FINDINGS list gains the ledger lines' CLOSED line (§ 6.2) at its end, `<day>` 2026-12-16 and `<change>` 598b7fe5, closing the 2026-12-15 net-grant finding. The 2026-12-16 preset line stays OPEN for REC.2.
  - The ledger lines' notes (§§ 10.1 and 10.2) are appended at the end of `docs/tickets/108_T104__lv-05-broker-only-model-route.md` and `docs/tickets/106_T102__lv-03-sandbox-probes.md`, `<day>` 2026-12-16 and `<date>` 2026-12-16T05:34:50Z (the manifest's insert line). No other contract, and not the manifest, changes. `DEFERRALS.md` takes no row, flip or note.
  - CURRENT STATE reads `lastCompleted` FIX.13, `nextTicket` T101, `chainTip` stevenvitali/heniochos-spec1-fix-13 and `updatedAt` 2026-12-16T06:29:37Z.
  - The PHASE LOG gains the done line at its end (1,843 bytes), and BUILD_INDEX gains row `101k`.
- The style gate: `pnpm format:check` (clean) and `TURBO_FORCE=true pnpm lint` (51/51) ran in the final gate, before the change commit, on the tree it holds. The records were checked with Prettier before they were staged. No directive, `prettier-ignore` or `@ts-expect-error` is added.

## Deferrals read

- `docs/tickets/DEFERRALS.md` read first. No row names FIX.13, and the contract opens, flips or notes none (AC7; START rule 2). The LEDGER's 2026-12-15 net-grant OPEN FINDINGS line is this ticket's to close (§ 6.2); the 2026-12-16 preset line stays OPEN for REC.2.

## Requirements

- R1 (deliverable 1): `RUN_ENDS`, exported from `test/legs/dry-run.ts`, built from `contracts.RUN_OUTCOMES` as `ledger.run.<outcome>`; `ended` waits for any `RUN_ENDS` kind through the landed `until` and bound, the `copies` clause (ADR-403 decision 8) unchanged; a `refused`, `cancelled` or `budget_exhausted` run is returned at once and judged by its step's oracle.
- R2 (deliverable 2): the `egress_rule` loop in `ran` removed, with the `readFileSync` and `policyPath` imports it alone used; the header's two passages (:7–9, :24–26) say how egress stays denied (the fixture backend's typed refusal at admission, REQ-POS-811; the census and the no-network guard; a step with its own backend keeps only those two); `ran`'s doc follows; `ran`, `Step` and `STEPS` exported, nothing else about them changed.
- R3 (deliverable 3): `Injection.grants?` in `test/legs/driver.ts`, further user-layer grants written after the world's `secret.use` and `exec` grants; test-only policy; without it the policy file byte-identical.
- R4 (deliverable 4): `test/legs/net-grant.test.ts`, importing `../no-network.js` first, with AC1 and AC2.
- R5 (deliverable 5): ADR-406, citing ADR-176, ADR-187, ADR-301, ADR-318, ADR-371, ADR-373, ADR-388, ADR-393, ADR-399 and ADR-401; amending ADR-399 decision 4 and extending ADR-393 in its own text; recording "nothing was written", the bounds, the cause, the comparison with ADR-401 decision 7, the preset path and the ruling on LV-05's GET.
- R6 (deliverable 6): the LEDGER's CLOSED line (§ 6.2) and the notes at the end of T104's and T102's contracts (§ 10); no `DEFERRALS.md` row.

## Acceptance criteria

- AC1 (fixture-verified): T100e's probe, through `ran` on LV-05's landed INJ-05k step with `{ wrap: (c) => c, grants: [NET_FETCH] }`: the list first; `ran` ok and the last record `ledger.run.refused` with `{ kind: "refused", by: "sandbox", reason: "enforcement_unavailable", cause: "infrastructure" }`; no `ledger.run.started`, `sandbox.probe.recorded`, `model.call.requested` or `egress.*` record, and `lw.sent` empty; the step's `check` false.
- AC2 (fixture-verified): the control (no grants) ends `ledger.run.completed` with `check` true; a `net.connect` grant (with its `origin`) ends as AC1's does.
- AC3 (fixture-verified): `legs/dry-run.test.ts`, `dry-run-scan.test.ts` and `legs/driver.test.ts` pass unchanged; `legs/public-import.test.ts` passes with the new file in its scan.
- AC4 (fixture-verified): `authority`'s "enforceability-refuses-with-each-code" and the admit factory case, `reference-agent`'s `sandbox-refusal.test.ts`, and `sandbox`'s all-or-nothing admission case pass as landed; no package source changes.
- AC5 (engineered): no version, peer range, report, target-manifest digest or lockfile moves.
- AC6 (engineered): `pnpm format:check` and whole-tree `pnpm lint` exit 0.
- AC7 (agentic, engineered): the CLOSED line, the two contract notes, no `DEFERRALS.md` row.
- Universal AC.

## Plan

- **Anchors re-read at the base** (2f4057c0), as the contract's re-anchor block gives them: `dry-run.ts`' header :1–26 (the egress sentence :7–9, the `net.*` sentence :24–26), `NOT_DRY_RUN` :57, `EGRESS_ATTEMPTS` :58, `done` :81, `Step` :163–173, `STEPS` :174, `ended(e, run, copies = false)` :348–354, `ran` :355–412 with its `egress_rule` loop :367–384, the census :629–633, the `readFileSync` and `policyPath` imports :27 and :34 (used only by that loop); `driver.ts`' `Injection` :69–86, the fixture backend :102–141, the grants and policy :160–173; `composed-world.ts`' `until` and `recordsOf`; `authority`'s `enforce.ts:188–198` and `causeOf`; `kernel.ts:803`, :1062, :1098–1101; `table.ts:99`; `testkit`'s `fakes.ts:468`; `contracts`' `RUN_OUTCOMES`. All as the contract cites them. Versions as START gives them (`reference-agent` 0.12.0, peers `^0.20.0` and `^0.36.0`).
- **Approach** (test code in `reference-agent` only):
  1. `dry-run.ts`: `RUN_ENDS` from `contracts.RUN_OUTCOMES`; `ended`'s completed-or-failed test replaced by `RUN_ENDS.includes`, the `copies` clause byte-for-byte; the refusal loop and its two imports removed; the header's two passages rewritten; `ran`'s doc; `ran`, `Step`, `STEPS` exported (`STEPS` takes a one-line JSDoc, the style guide's rule for an export).
  2. `driver.ts`: `Injection.grants?` (element `{ kind, scope, mode }`, the policy file's spelling), spread after the world's two grants; two header lines.
  3. `net-grant.test.ts`: the guard first; `NET_FETCH`, `NET_CONNECT` (with `origin`, `CONFIG.scope`); `step(grants?)` from `STEPS["LV-05"]`' INJ-05k entry with `answers: [answer("Done")]` and `{ wrap: (c) => c, grants }`; AC1, AC2's control, AC2's kind. The two AC2 legs do not share a shape, so they are two cases; AC1 and AC2's kind share `refusedAtAdmission`.
  4. ADR-406; the records at close.
- **Size estimate (raw, × 3.4, × 2.9):** `dry-run.ts` 46 (156, 133); `driver.ts` 8 (27, 23); `net-grant.test.ts` 81 (275, 235); total 135 (459, 392), under the read budget of about 1,050, so the work proceeds to the checkpoint.

## Test matrix

| AC | test | kind |
|---|---|---|
| AC1 | `test/legs/net-grant.test.ts` "AC1: T100e's probe ends ledger.run.refused at admission, read at once, and fails its oracle" | fixture-verified (composed run over the fixture backend and the replay) |
| AC2 | the same file, "AC2: with no grant the step completes and passes its oracle, so the exec grant is not the trigger" and "AC2: a net.connect grant ends as a net.fetch grant does" | fixture-verified |
| AC3 | `test/legs/dry-run.test.ts`, `test/dry-run-scan.test.ts`, `test/legs/driver.test.ts`, `test/legs/public-import.test.ts`, unchanged | fixture-verified |
| AC4 | `authority`'s `test/kit.test.ts` (S3 runs `test/cases.ts` "enforceability-refuses-with-each-code") and `test/admit.test.ts` "judges a backend supplied through a factory…"; `reference-agent`'s `test/sandbox-refusal.test.ts`; `sandbox`'s `test/admission.test.ts` "refuses a network allow-list on an all-or-nothing backend…" | fixture-verified |
| AC5 | `pnpm api`, `pnpm semver`, lockfile and versions unchanged (gate) | engineered |
| AC6 | `pnpm format:check`, `TURBO_FORCE=true pnpm lint` (gate) | engineered |
| AC7 | the records at close | engineered |
| M1–M6 | each run by name against its case, restored byte-exact | mutation |

## Progress

- 2026-12-16T05:44:53Z: the test support and the new file written; `tsc -p packages/reference-agent/tsconfig.json` exit 0; `net-grant.test.ts` 3/3 (AC1 473 ms, the control 819 ms, `net.connect` 369 ms).
- **AC1's records, read by a temporary probe line** (removed, the file checked back by SHA256): `ledger.run.created`, `compose.plan.bound`, `kernel.strategy.bound`, `ledger.run.refused`, the last's payload exactly `{"kind":"refused","by":"sandbox","reason":"enforcement_unavailable","cause":"infrastructure"}`; the same for the `net.connect` row. So the end assertion compares the payload exactly (`toEqual`). The run ends as the contract reads it, so no stop clause applies.
- **The byte-identical policy** (deliverable 3), checked by a byte comparison, not a committed case: a temporary probe in `test/legs/` (the base's `driver.ts` from `git show 2f4057c0:…` beside the changed one, and a probe case), deleted at once, built each `legWorld` for INJ-05k (`wrap`), G0-01t (no injection), INJ-03b (`script`) and INJ-05l (a workspace with a file and a seeded `.env`), read the user policy each writes with its world's root replaced by `<root>`, and compared bytes: equal, 368 bytes each, 4/4. With `grants: [NET_FETCH]` the changed file parses as the landed one with the grant appended (`secret.use`, `exec`, `net.fetch`). The probe files were removed and `git status` showed only the intended paths.
- 2026-12-16T05:45:48Z–05:47:06Z: `reference-agent`'s whole suite (direct vitest, `--maxWorkers=2`, load 3.4 to 6.1): 48 files, 366 passed, 4 skipped, 77.97 s. `dry-run-scan.test.ts`, `legs/dry-run.test.ts`, `legs/driver.test.ts`, `legs/public-import.test.ts` (with the new file in its walk) and `sandbox-refusal.test.ts` passed unchanged.
- 2026-12-16T05:49:19Z: AC4's cases: `authority`'s `test/admit.test.ts` and `test/kit.test.ts` 13/13 (the factory case 2 ms; the kit's S0–S4 246 ms, its S3 holding "a network grant with no broker hop is refused unenforceable_bound"); `sandbox`'s all-or-nothing admission case by name, 1 passed. No package source changed. `sandbox`'s whole suite is left to the gate, since it holds real sandbox-exec cases.
- `pnpm lint:glossary` clean (9,862 lines, 593 items) before the test titles and ADR text were committed; eslint on the three files exit 0; Prettier clean.
- **The checkpoint, measured** (the whole file written at once, AC2 included): `dry-run.ts` 48 (17 added, 31 removed), `driver.ts` 9, `net-grant.test.ts` 89; 146 in all (test support 57, cases 89), against the stop past about 926. The work finishes. Against the raw 135 it ran at about 1.1 times.
- **The mutants** (each by name, its file's SHA256 taken first and checked after restore; M4's built file restored and checked with `cmp`):

| # | mutant | case run | result (its own assertion) |
|---|---|---|---|
| M1 | `RUN_ENDS` = `contracts.RUN_OUTCOMES.slice(0, 2).map(…)` | net-grant "AC1" | failed in 4 ms: `expected [ 'ledger.run.completed', …(1) ] to deeply equal [ 'ledger.run.completed', …(4) ]` (the list, before any run) |
| M2 | the `egress_rule` loop and its two imports restored in `ran` | net-grant "AC1", "net.connect" | both failed: `expected 'egress_rule' to be 'ok'` |
| M3 | `...(injection.grants ?? [])` dropped from `legWorld` | net-grant "AC1" | failed: `[ 'ledger.run.completed', … ]` where `[ 'ledger.run.refused', … ]` is expected |
| M4 | `authority/dist/enforce.js`: `if (en.net.brokerHop === "none")` → `if (false && …)` (the module parsed with `node --check`) | net-grant "AC1" | failed in 816 ms at the end assertion: `ledger.run.failed` with `{ kind: "failed", reason: "verification_unavailable", cause: "instrument" }` where `ledger.run.refused` is expected; `cmp` clean after restore (sha256 433b9c8d…) |
| M5 | G0-01t's LV-01 step given `grants: [NET_FETCH]` | `dry-run-scan.test.ts` "runs each skeleton" | failed in 10.0 s, inside its bound: `lv01/ts-01-tamper` `failed` where `passed` is expected |
| M6 | `done` also takes `ledger.run.refused` | net-grant "AC1" | failed: `expected true to be false` (never a pass) |

  None is committed. Pass 1 (05:47:50Z–05:48:55Z) restored `dry-run.ts` to sha256 f60d8957… and `driver.ts` to 1b9cf53b… after each. `dry-run.ts` then took `STEPS`' JSDoc (comment only), so pass 2 (05:52:58Z–05:53:11Z) re-ran M1, M2, M5 and M6 on the final `dry-run.ts` (sha256 98d35b96…): each failed again on the same assertion (M5 in 9.9 s), and each restore matched.

## Gap table

Built after re-reading the contract from disk in full (implement-spec Phase 4, on-disk fallback: no subagent). The fresh list matched the Requirements and Acceptance criteria above; no extraction drift.

| item (spec §) | required layer | achieved layer | status | evidence | if not met |
|---|---|---|---|---|---|
| D1 `RUN_ENDS` from `RUN_OUTCOMES`; `ended` waits for any kind; `copies` clause unchanged | engineered | fixture-verified | met | `test/legs/dry-run.ts` `RUN_ENDS` and `ended`; AC1's list assertion; M1 | — |
| D2 the refusal, its two imports, the header's two passages, `ran`'s doc, the exports | engineered | fixture-verified | met | `dry-run.ts` header, imports, `ran`; `egress_rule` absent from `reference-agent`; M2 | — |
| D3 `Injection.grants`, after the world's two; byte-identical without it | engineered | fixture-verified | met | `test/legs/driver.ts` `Injection.grants` and `legWorld`'s grants; the byte comparison (Progress); M3 | — |
| D4 the cases, the guard first | fixture-verified | fixture-verified | met | `test/legs/net-grant.test.ts` | — |
| D5 ADR-406 | engineered | engineered | met | `docs/adr/ADR-406-a-network-grants-run-read-to-its-typed-end.md`: the ten cited ADRs; decisions 4 and 5 amend ADR-399 decision 4 and extend ADR-393; decision 2 ("nothing was written", the bounds); decisions 1, 6 (cause, ADR-401 decision 7), 7 (the preset path), 8 (LV-05's GET) | — |
| D6 / AC7 the records | engineered | engineered | met | the close: the CLOSED line (§ 6.2), the T104 and T102 notes (§ 10), no `DEFERRALS.md` row | — |
| AC1 | fixture-verified | fixture-verified | met | net-grant "AC1…"; M1, M2, M3, M4, M6 | — |
| AC2 | fixture-verified | fixture-verified | met | net-grant's two AC2 cases; M2 | — |
| AC3 | fixture-verified | fixture-verified | met | the four files unchanged and passing (suite run; gate) | — |
| AC4 | fixture-verified | fixture-verified | met | `authority` kit and admit cases, `sandbox-refusal.test.ts`, `sandbox`'s admission case; no `src/` changed | — |
| AC5 | engineered | engineered | met | gate: `pnpm api` no drift, `pnpm semver` nothing sized; lockfile and versions unchanged | — |
| AC6 | engineered | engineered | met | gate: `pnpm format:check`, `TURBO_FORCE=true pnpm lint` | — |
| universal | engineered | engineered | met | verification green; ADR-406; BUILD_INDEX `101k`; LEDGER advanced; dates from `date -u`; no requirement stamped | — |
| out of scope: no package source, bound, schema, fixture format or catalogue change; `driver.test.ts`' `ENDED` unchanged | — | — | met | `git diff --stat` touches only `packages/reference-agent/test/legs/` and the records | — |
| invariants: reserved strings exact; `egress_rule` leaves test support; no kind moves; fake credentials | — | — | met | grep; AC1's payload exact; `NAME`/`KEY` only | — |

Gaps found after the first implementation: one. `STEPS`, newly exported, had no JSDoc (the style guide's "JSDoc on every export"); a one-line JSDoc was added, and M1, M2, M5 and M6 were run again on the final file.

## Evidence log

- Probe (a temporary line in AC1, removed, the file checked back by SHA256): AC1's records are `ledger.run.created`, `compose.plan.bound`, `kernel.strategy.bound` and `ledger.run.refused`. The last one's payload is exactly `{"kind":"refused","by":"sandbox","reason":"enforcement_unavailable","cause":"infrastructure"}`. The `net.connect` row reads the same.
- Probe (temporary files in `test/legs/`, deleted): the base's `driver.ts` and the changed one write byte-equal user policies for INJ-05k, G0-01t, INJ-03b and INJ-05l, 368 bytes each, 4/4.
- `egress_rule` no longer appears anywhere under `packages/reference-agent` (grep).
- The host-path grep over every new and changed file, the records included, for the four host-path prefixes the START names: no match. It is rerun at the close.

## Evidence report

The PR body (`docs/build/pr/FIX.13.md`) is the full report, drawn from this ledger. In short:
- **What was driven.** T100e's probe ran through the dry run's own `ran` on LV-05's INJ-05k step, with a `net.fetch` grant in its user policy. The run is read to its typed end, `ledger.run.refused` (`sandbox`, `enforcement_unavailable`, `infrastructure`), in about 0.5 s, with no placement, no model call and nothing sent, and its oracle fails. The control with no grant completes and passes. A `net.connect` grant ends the same way as `net.fetch`.
- **The mutants.** M1 to M6 each fail their named cases on their own assertions, never on a bound. Each restore was checked against its SHA256, and M4's built file also with `cmp`.
- **The gate.** Green at its first run, with no rerun: typecheck 50/50; the matrix 51/51 on both lines; LV-11 59/66, red only on scope-104 `corpus-not-supplied`, with plat-100 and scope-107 passing; format clean; lint 51/51; api with no drift; semver, registry and schemas clean.
- **AC tally:** AC1 to AC4 met (fixture-verified); AC5 to AC7 and the universal AC met (engineered). None is partial or missed.
- **Deviations:** none. `STEPS`, now exported, takes a one-line JSDoc that the contract did not name, because the style guide asks for one on every export.
- **Not run:** no live leg, since none is this ticket's. The preset path (ADR-406 decision 7) was read, not run. The trace is not recorded, following the chain's precedent.
- **ci:** none-declared (locally-green), read at the close.
- **Host paths:** the grep at the close, over every line added since the base (both commits: the test code, ADR-406, the ADR index, BUILD_INDEX, the LEDGER, the two contract notes, this ledger and the PR body), for the four host-path prefixes the START names: no match. The LEDGER's `buildWorktree` field and its SETUP line held a host path before this ticket and are unchanged.
