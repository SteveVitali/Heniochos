DRAFT-READY FIX.8
- **Files**, in `docs/planning/work/BUILD/inserts/FIX.8/`:
  - `101f_FIX.8__eval-test-environment.md`: b6cf4f2b410c32c0a84f9f845d91ed202c96d927c1f91704f882333a45fa1252
  - `ledger-lines.md`: 910f86df8a74ea16b4515541a39da325a31b6b1bf2001896a509ee71bbb5cdbd
  - `notes.md`: aad7a4080aefce7a9ae4fe60a8bb16dac1f2567b110dfe85f7457c8671f96e65
- **Slot:** `EvalRequest.testEnvironment?: { readonly PATH: string }` in `sdk`'s eval-path.ts. It sits beside `verifier(record)`; I chose it over `LiveRuns` and the operator layer.
  - **Keys:** `PATH` alone.
  - **Checks:** made at the top of `walk`, before the runner is built, and refused as `test_environment_invalid`. A refusal echoes no value or caller key. The checks are: one key; a string of 1 to 4,096 characters with no control characters and no `findCredentials` span; every segment absolute and normal; no segment in the layout root.
  - **Carriage:** `Running` keeps a frozen copy and `configOf` spreads it into the config. A resumed subject reuses its cached inputs.
- **Unused:** with no slot the spread adds nothing, so the config, its `configDigest` and the empty allowlist are byte-identical to today's. The host's own environment is never read (AC2, M2).
- **Record:** the sandbox records the name `PATH` only. The value reaches records only inside `configDigest` and the oracle identity, next to the absolute cwd. The composed run stores `{ argv }` only. Nothing reaches case content, the dataset digest or committed evidence.
- **Read root:** no source change. The host's own user-layer `fs.read` permit over `<node bin>/**` is enough, because `profileFor` compiles it into every placement. The real case also needs an exec grant for `/usr/bin/env`.
  - After the validator run I narrowed this from Node's install root to its bin directory. The install root could expose `<prefix>/etc/npmrc`, which the `**/.npmrc` credential-file rule does not match.
  - If Node needs a further read under the box, a stop clause returns it to you rather than widening the read.
- **Verifier environment:** unchanged. Its spec's `environment` is already its whole allowlist, and its schema admits `PATH`.
- **Cases:**
  - AC1 (slot set), AC2 (slot unset) and AC3 (five refusal groups) go in a new `sdk` file, `test/eval-environment.test.ts`, which is added to live-safety's `TESTS`.
  - `evalWorld` gains four optional members.
  - Mutants M1 to M8 are run and not committed.
- **Real case (AC4):** a new describe in `tooling/test/sdk-composed-containment.test.mjs`, with a pass case and a control on real sandbox-exec through the eval path.
  - The test is TypeScript, run as `/usr/bin/env node --experimental-strip-types tests/check.ts`.
  - **Kit:** `pnpm test:tooling` inside `test:matrix` on v24.22.2 and v26.13.0, plus LV-11 plat-100, at about 5 to 30 s per case under the 120 s bound.
  - No landed assertion changes, and the census needs no new entry.
- **Versions:** `sdk` 0.18.0 → 0.19.0, and `reference-agent`'s peer moves to `^0.19.0`. `verify`, `sandbox` and `evals` are unchanged.
- **Size** (raw / at 3.4 / at 2.9): 247 / 840 / 716, split as source 47 / 160 / 136 and cases 200 / 680 / 580. At the measured rates that is about 575 to 618 against a budget of 600, read at up to about 1,050.
  - **Checkpoint:** after the source, eval-support and AC4: about 125 / 425 / 363, with a stop past about 531.
  - **Named cut, if the total passes about 900 measured:** AC2's config leg and the `createTestCommand` capture.
- **Points for you:**
  1. Timing of T100b's note: it is placed at T100b's own insert, at T100a's close.
  2. T102 and T104 may need the same dependency note.
  3. The phase cell is "1a · legs".
  4. The OPEN FINDINGS line is named by subject, not id.
  5. The refusal code `test_environment_invalid` is new; `config_invalid` is the alternative.
  6. The no-start reading (`assertion false`) is left to REC.2 through D-FIX.8-1.
- **Validator:** one tree-mode run on a fresh archive of 4e7eac6c, with exit 0, no violations and 142 warnings. They are the 140 accepted lines plus exactly the two expected: my REQ-EVAL-527 reqindex line and the `nextTicket` line. The copy and scratch directory are deleted (`test ! -e`).
  - **Ran before the read-root change:** that later edit only changed wording inside existing lines and moved nothing the validator reads, but it was not re-run.
- **PHASE LOG line:** 1,678 bytes with placeholders, 1,718 filled.

harness: claude-code/claude-opus-5-5/xhigh