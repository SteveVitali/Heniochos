# Run ledger: FIX.19, LV-02's job child on the real sandbox and the pre-flight's fence order

- Harness: claude-code/claude-opus-5-5/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-24T17:46:46Z
- Spec: docs/tickets/107g_FIX.19__lv02-real-setup-and-preflight-order.md (SHA256 a3411296…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-t103g at 46f997f5826b333624b08d954c198d14bc49a1f5 (T103g's close 6f88ef6c and the coordinator's insert of FIX.19)
- Branch: stevenvitali/heniochos-spec1-fix-19; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-24-FIX.19-worker-start.txt` (SHA256 12b911ed…), worker prompt a65c9a4f…, chain notes f4b3e4c1…, rulings 1 and 2 for FIX.19 (3b1ff0ca…, 51a21ed0…). No subagents: the self-review and the gap analysis follow implement-spec's on-disk fallback (every changed file re-read from disk in full).
- Pins re-hashed at start, all matching: the START, the worker prompt, the chain notes, the contract, the spec 116c9cc4…, package-graph.csv 2213cb9f…, rulings 1 and 2 for FIX.19, ruling 1 and worker rulings 1 and 3 for T103g, worker ruling 1 for T102f, the operator's cached-gate answer, ruling 2 for T95, worker ruling 6 for T100e, the diagnosis's return (2c638a59…) and its two diffs (83f1b99b…, b6285e25…).
- Cap: `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run; `--maxWorkers=2 --testTimeout=120000 --hookTimeout=120000` on every direct vitest run; one test or gate command at a time.
- Offline: T44's recorded exchanges as every run's transport, egress denied; the fixture key and fake values made at run time; real `/usr/bin/sandbox-exec` only in the gated pre-flight (`LV02_REAL=1`); `out/t101/STOP-PAID` and the round's journal untouched.

## Status

- 2026-12-24T17:46:46Z: branch made from 46f997f5, clean. `out/t101/STOP-PAID` present, untouched. LEDGER CURRENT STATE: nextTicket FIX.19, chainTip stevenvitali/heniochos-spec1-t103g.
- 2026-12-24T17:50:51Z: context read (the contract, rulings 1 and 2 for FIX.19, the diagnosis's return, diffs and probe readings, the chain notes' named sections, `test/lv02-engine.child.ts` and `test/lv02-real.test.ts` whole, `fenceHolds`, `lv02-kill-real.test.ts:73–76`, `sandbox`'s `src/sandbox.ts:370–415` and `src/macos/backend.ts:1020–1080` read only, ADR-440). Host: load 37.80 / 36.12 / 35.27; swap 4,408 of 6,144 MB; 28 GiB free; AC power; last Wake line 2026-12-23T20:41:55Z.

## Deferrals read

- `docs/tickets/DEFERRALS.md` read first. D-T94e-1 (OPEN, REC.2; reading (5)) and D-T103-1 (OPEN, kind H, for T103h) take notes at the close; no row opens or flips (the contract; ruling 1 for FIX.19, points 4 and 10).

## Requirements

1. `withSources` forwards every `setup` (and `resume`) argument to the provider's own.
2. With `reattach` set and the job off the real path, `resume` re-attaches through `setup` as T103b built it.
3. On the real path the provider's own `resume` is kept, wrapped so the session callback gets the re-attached handle; the starting files a no-op there.
4. The session callback is called only for a handle, never for a refusal.
5. `evaluate` passes `reattach` off the real path only.
6. The pre-flight reads `b3`'s order from the takeover on; the assertion at `lv02-real.test.ts:284–288` unchanged.
7. Offline cases with their mutants for 1 to 4 and 6 (an export or a support module, named).
8. The real pre-flight runs once through its `COMMAND`, passing, with its full reading (ruling 1 for FIX.19, point 7 for any re-run).
9. The kernel log over the pre-flight's window read, classified and recorded (one OPEN FINDINGS line, owner REC.2).
10. The records: the CLOSED line, the kernel-log line, the D-T94e-1 and D-T103-1 notes, BUILD_INDEX `107g.0a` (ADR `none`), the LEDGER advanced. No ADR.

## Acceptance criteria

- AC1 `withSources` forwards every argument (fixture-verified); AC2 the order from the takeover on (fixture-verified); AC3 nothing else changes at fixture (fixture-verified); AC4 the real pre-flight passes (live-executed: the real backend, the fixture model); AC5 the kernel log (live-executed: the real backend's kernel log); AC6 the records (engineered); the universal AC.

## Plan

- `test/lv02-engine.child.ts`: `withSources` exported; its wrapper `placed` seeds the files and gives the session callback a handle only (`"exec" in h`); `setup` forwards `...a`; `reattach` re-attaches through `setup` as before, otherwise a provider's own `resume` is kept and wrapped by `placed`. `evaluate` passes `j.reattach === true && !input.real`.
- `test/legs/lv02-conditions.ts`: `takeoverOrder(records)` beside `fenceHolds` (an additive export): the first `ledger.run.resumed`, then the first `sandbox.fence.applied` and `effects.effect.settled` after it. `test/lv02-real.test.ts`'s `readingOf` reads `order` through it.
- New `test/lv02-real-path.test.ts` (the offline cases): `withSources` through the sandbox core (`createSandbox` over the child's fixture backend, `fixtureDeps`' sandbox), a profile admitted, `handle(…).readFile` for the fresh placement and `attach(…).readFile` for the re-attach, over the fixture provider in the real backend's form (`realForm`: `setup(reference, request)` reads `request.profile`; its own `resume` answers a stored placement and refuses another `not_admitted`); the order case over a record list with the header's settle before the takeover.
- Size estimate (raw, the contract's figures): about 105 raw, about 357 at 3.4 and 304 at 2.9; under about 700, so proceed.

## Test matrix

| AC | Case (file) | Mutant (its case's own assertion) |
|---|---|---|
| AC1 | "forwards setup's request and options …" (`lv02-real-path.test.ts`) | M1 the request dropped; M2 the real `resume` replaced by `setup`; M3 the kept `resume` left unwrapped |
| AC1 | "gives the session callback no refusal …" | M4 the callback on a refusal |
| AC1, AC3 | "with reattach, off the real path, re-attaches …" (T103b's form) | (T103b's landed cases) |
| AC2 | "reads b3's fence and the recovery's settle after the resume …" | M5 the landed first-in-run reading |
| AC3 | `reference-agent`'s whole suite (T103a to T103g's LV-02 cases among them) | — |
| AC4 | the real pre-flight (`lv02-real.test.ts`, `LV02_REAL=1`) | M6 `evaluate`'s landed `j.reattach === true` (held by the real run alone; not run, the pre-flight runs once) |
| AC5 | the kernel log over AC4's window | — |

## Progress

- 2026-12-24T17:50:51Z: the code and the offline cases written; prettier, eslint (the four files) and `tsc -p packages/reference-agent/tsconfig.json` clean; `lv02-real-path.test.ts` 4/4 (v24, 2.65 s); `pnpm lint:glossary` clean (9,862 lines, 593 items).
- Mutants M1 to M5, each against its named case alone (`-t`), each killed on its own assertion, the source restored and checked by SHA256 (child 8891e7a0…, conditions da9e3f88…):
  - M1 (`setup(a[0])`): `lv02-real-path.test.ts:114`, the setup call's request and options `undefined`;
  - M2 (`if (reattach || resume)`): `:114`, the second call `setup` (with no request) in place of `resume`;
  - M3 (`else if (resume && reattach)`): `:123`, `[1, 1, false]` for `[2, 1, true]` (the resumed handle never given to the callback);
  - M4 (`if (h)` for `if ("exec" in h)`): `:133`, the callback called with the refusal;
  - M5 (`of(rs, kind)`): `:170`, `[43, 44, 17]` for `[43, 44, 50]`.
- 2026-12-24T18:07:12Z: AC3 in development, `reference-agent`'s whole suite on v24.22.2 (direct vitest, `--maxWorkers=2`, scratch HOME and TMPDIR, 17:51:10Z to 18:07:12Z, 962.0 s; load 38.4 to 65.4; swap 4,408 to 3,708 MB; 27 GiB free): 82 files passed, 6 skipped (the six gated real files, flags unset); 619 tests passed, 44 skipped. Among them T103a to T103g's LV-02 files unchanged in result: `legs/lv02.test.ts` 16/16 (120.0 s), `legs/lv02-matrix.test.ts` 12/12 (151.8 s), `legs/lv02-conditions.test.ts` 8/8, `legs/lv02-processes.test.ts` 9/9 (105.0 s), `legs/lv02-cells.test.ts` 10/10, `legs/lv02-predicates.test.ts` 6/6 (261.8 s), `legs/lv02-evidence.test.ts` 8/8 (282.1 s; the pre-flight's refusal case among them), `lv02-prechecks.test.ts` 7/7, `lv02-kill.test.ts` 7/7; `lv02-real-path.test.ts` 4/4. No ADR-408, `intern.c` or SIGABRT line.
- 2026-12-24T18:09Z: the style gate before the change commit: `pnpm format:check` clean; `pnpm lint` 51/51 (49 cached; `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`). The host-path grep over the five new and changed files: none.
- **Measured before the real run** (formatted, counted; generated files and records excluded): `test/lv02-real-path.test.ts` 178 (new); `test/lv02-engine.child.ts` +21 −11; `test/legs/lv02-conditions.ts` +11; `test/lv02-real.test.ts` +3 −3: **213** (227 with the lines removed), against the budget of 400 (about 700 at 1.75×). Against the contract's 105 raw, about 2.03.

## Gap table

(at the close)

## Evidence log

(at the close)

## Evidence report

(at the close)
