# FIX.19: LV-02's job child on the real sandbox, and the pre-flight's fence order

Chain row 107g, after T103g and before T103h: a fix the coordinator routed from T103g's real pre-flight (ADR-440 decision 8; rulings 1 and 2 for FIX.19; the coordinator's diagnosis). Spec: `docs/tickets/107g_FIX.19__lv02-real-setup-and-preflight-order.md`.

- **Test code only,** in `packages/reference-agent/test/`. No `src/`, `dist/`, `tooling/`, kit, bound, refusal code, dependency, version or ADR.
- **Offline:** no model, provider, credentialed or non-loopback call in any process. T44's recorded exchanges are every run's transport, egress is denied, and the census is empty.
- **Keys:** the fixture key, and the pre-flight's refusal case's fake made at run time (seed 148, landed).
- **Real `/usr/bin/sandbox-exec`** only in the gated pre-flight, run once after the fix was green and committed.

PR: stacked (opened by the coordinator at landing). Base `stevenvitali/heniochos-spec1-t103g` at `46f997f5`.

## Summary

- **Half A of the stall** (T103g's OPEN FINDINGS line of 2026-12-24T14:52:22Z). T103a's `withSources` gave the provider's `setup` the reference alone. The real macOS backend's `setup(reference, request)` reads `request.profile` (`sandbox`'s `src/macos/backend.ts:1033`), so it threw, the sandbox core answered `backend_unreachable`, and the run stopped after `sandbox.session.created`.
  - `withSources` now forwards every argument the core passes, to `setup` and to `resume`.
  - On the real path it keeps the backend's own `resume`. That `resume` is wrapped so the session callback (INJ-02i's cancel point) gets the re-attached handle.
  - The callback is called only for a handle, never for a refusal.
  - `evaluate` passes `reattach` (T103b's re-attach through `setup`) off the real path only.
- **The order check.** T103g's `readingOf` read each kind's first record in the run. `b3`'s first `effects.effect.settled` is the header's materialisation (ADR-319), which settles before the kill. `takeoverOrder` (beside `fenceHolds`) now reads from the takeover on: the first `ledger.run.resumed`, then the first `sandbox.fence.applied` and the first `effects.effect.settled` after it. The assertion at `lv02-real.test.ts:284–288` is unchanged.
- **The real pre-flight passes on the real backend,** run once: every kill was a drained SIGKILL and every resume completed. `b3` r1's fence stopped the surviving group at seq 44, between the resume at 43 and the recovery's settle at 50.
- **The kernel log over its window** held the expected home-file denials (34 `node` `file-read-data` of the host user's real-home `.CFUserTextEncoding`) and nothing that stops the run. They are recorded in one OPEN FINDINGS line, owner REC.2.
- **Not in this fix:** half B. When a setup is refused after the header, the run is left with no ending and the eval waits on it without a bound. That is D-T94e-1's reading (5), REC.2's (ruling 1 for FIX.19, point 4); FIX.19 adds the note.

## What changed

- **New:** `packages/reference-agent/test/lv02-real-path.test.ts` holds the offline cases (AC1, AC2).
- **Landed files changed, each additively or as the contract names:**
  - `test/lv02-engine.child.ts`:
    - `:433–435`: the JSDoc names FIX.19's forwarding.
    - `:437`: `withSources` is exported so the offline cases reach it (deliverable 3).
    - `:446–447`, `:451–473`: the provider type has `setup` and an optional `resume`, both variadic. The wrapper `placed` seeds the files and calls the session callback only when `"exec" in h`. `setup` forwards `...a`. `reattach` re-attaches through `setup` as T103b built it. Otherwise a provider's own `resume` is kept and wrapped.
    - `:738–740`: `evaluate` passes `j.reattach === true && !input.real`.
  - `test/legs/lv02-conditions.ts:257–267`: `takeoverOrder(records)`, a new export.
  - `test/lv02-real.test.ts`:
    - `:33`: its import.
    - `:118–119`: `readingOf`'s `order` reads through it.
- **Fixture path unchanged:** T103b's re-attach through `setup` is kept there. The fixture backend has no `resume`, so the new branch is inert at fixture.
- **Byte-equal:** the committed reports and `lv01-rows.json`, `lv03-rows.json` and `lv02-rows.json`.
- **Records:** the OPEN FINDINGS lines, the D-T94e-1 and D-T103-1 notes, LEDGER, BUILD_INDEX and the run ledger.

## Design decisions

No ADR (ruling 2 for FIX.19, point 3). The contract names every choice:

- **The reach:** `withSources` is exported from the child, so no support module is needed.
- **The fixture provider in the real backend's form** (the offline cases' `realForm`):
  - its `setup` throws without the request's profile, as the real one does at `backend.ts:1033`;
  - its own `resume` answers a stored placement and refuses another `not_admitted`.
  - The cases run through the sandbox core (`createSandbox` over `fixtureDeps`' backend, as `evaluate` builds it), so "every argument the core passes" is the core's own call.

## Acceptance criteria → evidence

| AC | layer (required / achieved) | status | evidence |
|---|---|---|---|
| AC1 `withSources` forwards every argument | fixture-verified / fixture-verified | met | `lv02-real-path.test.ts` cases 1 to 3; M1 to M4 killed |
| AC2 the order from the takeover on | fixture-verified / fixture-verified | met | case 4; M5 killed |
| AC3 nothing else changes at fixture | fixture-verified / fixture-verified | met | `reference-agent`'s suite (82 files passed, 6 gated skips; 619 tests); the forced matrix (run 1's v24 `appr` miss load-attributed; its one rerun 51/51 on both lines) |
| AC4 the real pre-flight passes | live-executed / live-executed (the real backend, the fixture model) | met | the run of 18:12:05Z to 18:13:08Z, exit 0; M6 (`evaluate`'s landed `reattach`) held by this run |
| AC5 the kernel log | live-executed / live-executed (the real backend's kernel log) | met | 41 lines classified; the OPEN FINDINGS line, owner REC.2 |
| AC6 the records | engineered / engineered | met | the CLOSED line; the D-T94e-1 and D-T103-1 notes; BUILD_INDEX `107g.0a`, ADR `none` |
| Universal | engineered / engineered | met | the gate; the validator; LEDGER |

## Mutants

Each was run against its named case alone, restored, and checked by SHA256. Each was killed on its own assertion:

- **M1**, the request dropped (`setup(a[0])`): `lv02-real-path.test.ts:114`, setup's request and options `undefined`.
- **M2**, the real `resume` replaced by `setup` (`if (reattach || resume)`): `:114`, `setup` in place of `resume`.
- **M3**, the kept `resume` left unwrapped: `:123`, `[1, 1, false]` for `[2, 1, true]`.
- **M4**, the callback on a refusal (`if (h)`): `:133`.
- **M5**, each kind's first record in the run (the landed form): `:170`, `[43, 44, 17]` for `[43, 44, 50]`.
- **M6**, `evaluate`'s landed `j.reattach === true`: held by AC4's real run (the contract). It was not run, since the pre-flight runs once.

## The real pre-flight

Run once on `b16f51e8`'s clean tree by T103g's `COMMAND` as written (`test/lv02-real.test.ts:48`), with `<node bin>` the worktree's v24.22.2 toolchain and `<scratch>` this run's scratch directory. No re-run was needed.

- **Window:** 2026-12-24T18:12:05Z to 18:13:08Z, exit 0, 1/1 (58.6 s). Load was about 34.5 at both ends, swap 3,708 MB, 26 GiB free, AC power. `sw_vers` read 14.4 (23E214) at both ends. No sleep fell in the window.
- **Each job** completed and scored. Each kill was the harness's own SIGKILL at its aim, and each group drained. Each resume ran in a fresh child, exit 0.

  | job | end | resumed → fence → first settle after | fence | teardown rows |
  |---|---|---|---|---|
  | `mid` r1 | failed, `verification_failed` | 35 → 36 → 79 | process-group, stopped 0, confirmed | 8 |
  | `b4` r1 | completed, `submitted` | 65 → 66 → 74 | stopped 0, confirmed | 4 |
  | `b3` r1 | failed, `verification_failed` | **43 → 44 → 50** | **stopped 1**, unaccounted 0, confirmed | 10 |
  | `appr` r1 | completed, `submitted` | 63 → 64 → 138 (two takeovers; fence 100) | stopped 0, confirmed | 4 |
  | `c02c` r1 | failed, `verification_failed` | 43 → 44 → 50 | stopped 1, confirmed | 20 |

  - CELL-02c's third trial stood `waiting` at the restart, was cancelled and was excluded.
  - Every entry was observed, except HOST-02f's plan and args at `b4`, which are not-scorable (the landed scope records).
  - INJ-02e, INJ-02s and CELL-02c were observed.
- **The census:** `sent` 0, `unanswered` 0 and egress `[]` for every job, with no decision record. Every store checked clean, every report was `ok` with `held` empty, and the claims regenerated. The egress sidecar's lifecycle was started, ready, restarted, ready (`appr` restarted twice).
- **T103f's two findings read as landed:** REQ-RUN-328 hold (`b4`, `appr`: no marker carries a pre-image) and REQ-KRN-131 hold (`appr`: resumed with no `ledger.run.suspended`).
- **Child logs** were all empty, with no ADR-258 attempt line, so no first-connect NOTE is owed.
- **The kernel log** (read-only, the window with 5 s on each side) held 41 lines, all from the kernel's Sandbox sender:
  - 34 `node` `file-read-data` denials of the host user's real-home `.CFUserTextEncoding`, from 21 sandboxed `node` processes, under `(deny default)` (`sandbox`'s `src/macos/profile.ts:214`; reads are allowed only under the system paths and the profile's roots, `:220`);
  - no other `node` denial, no `sandbox-exec` line, no network denial and no abort;
  - host daemons outside the tree: `mlhostd` 3 and `mDNSResponder` 2 (`mach-lookup`), `WeatherWidget` 1 and `logd_helper` 1 (`file-read-data`).

## Lint and format exceptions

None: no directive, `prettier-ignore` or `@ts-expect-error` added.

## Verification

- **Development:**
  - `lv02-real-path.test.ts` passed 4/4.
  - `reference-agent`'s whole suite on v24.22.2 passed 82 files (6 gated skips) and 619 tests, in 962 s at load 38 to 65. T103a's to T103g's LV-02 files are unchanged in result.
  - prettier, eslint and `tsc` (reference-agent) were clean, and so was the glossary.
- **Style before each commit:** `pnpm format:check` and `pnpm lint`; the host-path grep; both sweeps `--staged`; and the validator in tree and `--staged` modes. All clean.
- **The gate** ran on `b16f51e8`'s tree with the cap `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`, one command at a time, on AC power, with no host sleep in any window:
  - `TURBO_FORCE=true pnpm typecheck`: 50/50, 0 cached (18:16:03Z to 18:16:43Z).
  - `TURBO_FORCE=true pnpm test:matrix`, forced, **run 1** (18:16:45Z to 18:59:36Z; load 39.5 to 33.8, swap about 3,700 MB):
    - v24.22.2: **50/51**, 0 of 51 cached, 24m24.1s. `reference-agent#test` failed on T103a's three `appr` cases in `legs/lv02.test.ts` alone, in one shared job. The AC2 case took 64.0 s, with `expected [ [ 'edit', +0, 1, [], false ] ] to deeply equal …`: one trial, unapproved, the job stopped at its ask.
    - v26.13.0: 51/51, 0 of 51 cached, 18m23.8s.
  - `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` (18:59:39Z to 19:20:44Z; the copier kept 86 copies):
    - 59/66, 6 not-run, red only on scope-104's `corpus-not-supplied`; plat-100 and scope-107 pass.
    - Inside plat-100, the v24 `reference-agent` tests re-ran fresh and passed (the `appr` AC2 case 21.6 s).
  - `pnpm format:check` was clean, and `TURBO_FORCE=true pnpm lint` passed 51/51 with 0 cached.
  - `pnpm api` showed no drift (85 written, none changed). `pnpm semver` passed with 0 changes; registry, schemas and glossary were clean.
  - **The matrix's one load-attributed rerun.** The OPEN FINDINGS line of 2026-12-24 on these three cases says: "a later part that meets it again takes the same one load-attributed rerun (worker ruling 2 for T103d)".
    - It ran from 19:22:43Z to 19:58:20Z: v24.22.2 51/51, 0 cached, 18m7.1s; v26.13.0 51/51, 0 cached, 17m26.7s.
    - The `appr` AC2 case took 22.9 / 18.8 s.
    - **Why the miss is not this change:** the fixture provider's `setup` takes one argument (`legs/lv01-fixture-support.ts:92`), so the forwarded request and options are ignored. Every fixture handle has `exec`, and `reattach` is unchanged off the real path.
  - No `sandbox runtime abort (ADR-408)`, `intern.c`, SIGABRT or "attempt 2 of 2" line in any output or copy.
- **Watched (v24 / v26; run 1, then the rerun):**
  - containment 27/27: 80.4 / 50.6 s, then 48.6 / 44.1 s.
    - The intermittent case: 2,208 / 1,361 ms, then 1,039 / 1,049 ms.
    - The fence across two takeovers: 3,497 / 3,259 ms, then 2,954 / 3,021 ms.
    - T97b's death case: 1,862 / 1,160 ms, then 1,390 / 1,078 ms.
  - krn-221's conformance-kits case: 120.8 / 82.1 s, then 73.3 / 74.3 s.
  - The suites:
    - `reference-agent`: 917.6 (3 failed) / 760.6 s, then 765.6 / 726.0 s;
    - `sdk`: 540.5 / 396.4 s, then 387.1 / 372.6 s;
    - `sandbox`: 23.0 / 11.6 s, then 11.9 / 11.6 s;
    - `evals`: 4.4 / 2.5 s, then 2.5 / 2.4 s.
  - `legs/lv02-evidence.test.ts` 8/8: 313.3 / 213.8 s, then 223.1 / 221.2 s. Its slowest case, inside its 900 s bound: 306.6 / 210.4 s, then 219.0 / 217.5 s.
  - `legs/lv02-predicates.test.ts`: 281.8 / 197.7 s, then 206.7 / 206.3 s.
  - `test/lv02-real-path.test.ts` 4/4: 31 / 31 ms, then 39 / 30 ms. `test/lv02-real.test.ts` was skipped (gated).
  - T103b's two-writers case passed in every run: 9.2 / 6.4 s, then 10.0 / 6.5 s.
  - The run ledger has the rest.
- **ci:** none-declared (locally-green).

## Records

- **OPEN FINDINGS:**
  - a CLOSED line on the line of 2026-12-24T14:52:22Z;
  - the kernel-log line (owner REC.2).
- **DEFERRALS:** a note on D-T94e-1 (no flip; reading (5) routed to REC.2) and on D-T103-1 (met in part; stays OPEN for T103h). No deferral opened or flipped.
- **No first-connect NOTE:** the pre-flight made no logged broker connect (ADR-258's attempt lines 0; every child log empty).
- **No ADR;** BUILD_INDEX `107g.0a` reads `none` in its ADR column.

## Size

Measured, counted (formatted; records excluded):

| file | lines |
|---|---|
| `test/lv02-real-path.test.ts` (new) | 178 |
| `test/lv02-engine.child.ts` (landed; +21 −11) | 21 |
| `test/legs/lv02-conditions.ts` (landed; +11) | 11 |
| `test/lv02-real.test.ts` (landed; +3 −3) | 3 |

The total is 213 (227 with the removed lines), against the budget of 400 and the stop at about 700. The contract's estimate was 105 raw. No version moved.

## Notes for reviewers

- **For T103h:**
  - **Re-run the pre-flight over this fix before `PAID-READY`:** the `COMMAND` in `test/lv02-real.test.ts:48`. Here it passed in 58.6 s at load about 35.
  - **The real re-attachment:** every job's takeover re-attaches through the real backend's own `resume`, wrapped by `withSources`, so INJ-02i's cancel point gets the re-attached handle. That point is `mid` r2, so the first real run of it is the paid `mid` job; the pre-flight's K = 1 never reaches it.
  - **Expected kernel readings:** the home-file denials (34 here, 34 in the diagnosis's window), recorded once in OPEN FINDINGS.
  - **The dependency:** T103h's contract names FIX.19 in its dependencies at its insert.
- **Half B** stays D-T94e-1's reading (5), REC.2's.
