# ADR-383: The C0 secret-path census run on the composed build (REQ-SEC-445; SD-103)

- **Status:** Accepted
- **Date:** 2026-12-12
- **Ticket:** T97c.1
- **Requirement ids:** REQ-SEC-445 (spec :2174; Appendix A :7216), at its C0 slice, fixture-verified. Its LV-05 COMPOSED leg is D-T97c.1-1.
- **Spec:** §7.2 (:2127), the `egress` part; S4 §6, the secret path inventory (`docs/design/S4_credentials_egress.md` :1068–1117).
- **Records:** SD-103 (secret-path census tooling), with ADR-382.
- **Builds on:**
  - ADR-382: T97c's census scanner, its passes, its report and its command, used here as the tool;
  - ADR-356: T94n.6a's composed world and its three-pass key-material scan (`scanKeys`);
  - ADR-380 and ADR-381: T97a's route hand-over and retry, and T97b's real-backend probe forms;
  - ADR-328: T94m's test-only `modelPolicy` and lease world, for row 1;
  - ADR-305: the composed build's `secret.use` grants, each compiled as `provider-key`;
  - ADR-379 decision 13 and the coordinator's rulings for the T97 split, which route the census here.

  It refines none of them. Decision 9 brings T97c's module to ADR-382 decision 4, which stands unchanged.
- **Consumers:** T104 (GATE-LIVE-0) and T121 (GATE-LIVE-1), LV-05 COMPOSED's leg (D-T97c.1-1); REC.2, the readings (D-T97c.1-2).
- **Evidence:**
  - `tooling/test/secret-census-run.test.mjs`: the C0 census and the residual census (2 cases);
  - `tooling/test/sdk-composed-containment.test.mjs`, the `describe` "REQ-SEC-445's OS-reached rows on real sandbox-exec (T97c.1 deliverable 2)" (1 case);
  - `tooling/test/secret-census.test.mjs`, the new store case (decision 9);
  - the mutant table in `docs/build/runs/T97c.1.md`.

## Context

REQ-SEC-445 makes S4 §6's inventory a conformance census: with every secret class bound and every path exercised, no secret value is found in context, tool results, environments, events, captured content, exports or logs. T97c landed the scanner (ADR-382). This ticket runs it over the composed build's C0 paths, on the fixture backend and, for the rows the OS decides, on the real macOS sandbox.

The contract leaves three points to the worker: each row's scripted step, row 7's read and whether row 16 has a C0 surface. The coordinator's ruling 1 for T97c.1 settled three findings made while the census was built: a defect in T97c's store reads, the `service-token` class on the composed path, and row 1's step. Its ruling 2 settled the rest: row 1's world, the fingerprint key, the content export's order and the uncounted mutant.

## Decision

1. **The tool and the form.** Every sink goes to T97c's command, `node tooling/scan/secret-census.mjs --census <file>`, with the census file on disk and the secrets on standard input only (ADR-382 decisions 1 and 7). The census's fingerprint key is made at run time, as T97c's own cases make it, where the contract names the run's fingerprint key (T60's): that key stays in custody, so the fingerprints are the bound values' under a key the census holds (a deviation, accepted by the coordinator's ruling 2 for T97c.1, point 3.4). Its text canaries are the bound values (and, in the residual census, the residual values), and its key canaries are each world's KEK.
2. **What is bound.** C0's composed path binds two credentials: the model route's key (`provider-key`), and a `secret.use` binding on a loopback upstream's route, which stands for `service-token`'s role. Both compile as `provider-key` (`packages/sdk/src/defaults/run-broker.ts`:439 and :758; `packages/sdk/src/defaults/composed-resume.ts`:214; ADR-305), while `egress` admits `service-token` (`packages/egress/src/secrets.ts`:170). A `secret.use` grant's scope carries no class, so `service-token` cannot be bound as its own class on C0's composed path (ruling 1 for T97c.1, point 2; reading 4 below). AC1's "each class C0 binds" reads as each class the composed path can bind, bound, with `service-token`'s role carried by the loopback binding.
   - **The role's value** is made at run time in no known format, as a static bearer key of an MCP server may be. No pattern and no capture-time redactor masks it, so only custody and the broker's response scrub keep it from a sink, and the census's canary and fingerprint passes are its finders. AC1's first mutant removes that scrub (decision 8).
   - **Refusals recorded:** `oauth-token-set` and `run-capability` are refused `feature_unavailable` at `["grants", 0, "secret", "class"]` by `compileBindings`, called directly because the composed path cannot express either. The `process-env` weaker mode is refused at C0 (row 19, REQ-SEC-412) at `["grants", 1, "exposure"]`. Run capabilities (placeholders and route tokens) are minted and never bound. Key material is scanned by `scanKeys` in each world, nothing found, each control found.
3. **The C0 census** reads `secret-census: clean (0 found; kinds Ctx,Tool,Env,Log,Exp,Ldg)`, exit 0, with every control found. Each row's scripted step and sinks:
   - **Row 1:** in T94m's lease world (`lease-support.ts`), accepted by ruling 2, point 3.3. The C0 world's model route replays and never sends the bound key, and a plain composed world whose model route reaches a loopback provider through the broker meets `budget_unavailable` at the broker's lease gate (the provider saw no request), while T94m's lease world crosses it. The model request crosses the broker, which injects the key at a loopback provider's slot (the step counts only because that slot held the bound value, compared in memory, never printed; ruling 1, point 3). The provider quotes the slot in a 401 error body. The run ends `failed`, `budget_unpriced` (cause `policy`), after `model.call.failed`, as observed and accepted. Sinks: Ctx (the provider's received requests), Ldg (the run's records and captured error body, and that world's ledger store).
   - **Rows 8 to 10 and 21** (run A): the reflecting call (row 10, scrubbed to `[heniochos:scrubbed]`), the placeholder in a body (row 9, 403 before forwarding), the placeholder and route token printed to the context and to standard error (row 8). Sinks: Ctx (the model's received requests, their headers), Tool (both results), Log (the commands' captured standard error, and the broker's records). The sidecar's standard streams are not kept (`packages/sdk/src/defaults/sidecar.ts`:91, `stdio: ["ignore", "ignore", "ignore", "ipc"]`), so its log lines are its records.
   - **Row 28:** run A's approval view and its preview, answered.
   - **Row 2:** the commands' environments as the fixture backend received them (Env).
   - **Row 12:** a definition whose component knob holds the bound value, refused `credential_value` at compile; its issues name the pattern only (Ctx).
   - **Row 14 and 15** (fixture): every command's argv (Log, row 14) and the sidecar's command line, read from outside it by `/bin/ps`, with no diagnostic flag (Log, row 15).
   - **Row 17:** the world's ledger store as a store sink (its files, TEXT values and blobs), the keystore's file, and the runs' captured content read back (Ldg).
   - **Row 19:** the `process-env` start's answer (Env).
   - **Row 24:** a keystore backup export through the composition's keystore port (Exp, a file).
   - **Row 26:** a plaintext `content/export` of run A's tool results through a `presentation@1`-form destination, as delivered (Exp). It runs right after run A, where it delivers. In an earlier order (run A; run B placed, stopped `evicted` and resumed; rows 12 and 19's refused starts; row 24's backup export; then this call), the same call answered `success` with a receipt of no item, `stopped: disclosure_budget_exhausted`. At 2fb3e4ef, where run B was a new run with no stop, the same call at the same point delivered. It is an observation, not a finding of this ticket (ruling 2, point 3.2).
   - **Row 27** (run B): the run places its command, is stopped `evicted` at its next model request, and is resumed by `resumeComposedRun` over the same store, as ruling 1, point 4 accepted: a resume after a placement. The stop is `engine-held-answer.test.ts`' (T94n.2), and the resume is `sdk`'s export, in T94n.1's form (`composed-mcp-reconnect.test.ts`), rather than the engine's `runs/resume`. The restarted broker re-binds from the run's state and the keystore, and the credentials recorded before the stop read 407 on it. Sinks: Env (its commands' environments), Ldg (its records and content). A resume before any placement is refused `enforcement_unavailable` (D-T94j-1's F6; ADR-288), which is noted, not a finding.
4. **The residual census** (rows 11 and 13; ruling 6 for the T97 split) runs in a second composed world. Per row, a known-format value (`fakeCredential`: `github-token` for row 11, `slack-token` for row 13, bound to nothing) and an unknown-format value made at run time. Row 11: a permitted call through the broker to a loopback upstream returns both. Row 13: the principal's input and a tool argument hold both. It reads `findings`, exit 1, with every control found, and exactly these finds (offsets aside):
   - row 11's unknown value in Tool (the call's result), Ctx (the model's received requests) and Ldg (the run's records and content);
   - row 13's unknown value in Ctx and Ldg.

   No known-format value is found, and no bound value: the capture-time redactor (`packages/ledger/src/content.ts`:201) masked each known-format value before any sink read here, and the case checks the masks (`[REDACTED:github-token]`, `[REDACTED:slack-token]`). Each find is that row's residual, with S4's reason: unknown formats, and for row 13 what the provider has already received.
5. **The OS-reached rows** run on the real backend in one case of the ADR-345 file, each row its own composed run in `real`'s form with T97b's probe options and T97a's route hand-over (test-only). Each denial is read from the child's output after its working control, in one strict try. No positive broker connect is needed, so `retried` is not used.
   - **Row 3:** a workspace `.env` holding the bound value: `cat` is denied (`Operation not permitted`), and the typed `read` settles `tool_error`, `sandbox_refused`, its message naming `credential_path_forbidden`.
   - **Row 4:** `<home>/.aws/credentials` under the case's home, holding the bound value, is denied.
   - **Row 5:** the keystore file and the KEK file are denied, in T97b's form.
   - **Row 6:** no `security` command runs. Every placement's generated profile, rendered from its stored state with the composition's roots, denies each keychain service by `mach-lookup` (T61's static form).
   - **Row 7** (the worker's read): `/bin/ps`, the system tool that reads another process's environment (`ps eww`), does not run in the box (`/bin/sh: /bin/ps: Operation not permitted`, exit 126) when aimed at the sidecar's handed-over pid; the control is the box's shell printing its own pid.
   - **Row 14:** every command's argv as the wrap hands it over, and each sidecar's command line read from outside it.
   - The census of their sinks (Tool rows 3, 4, 5 and 7; Ldg row 3; Log row 14) reads `secret-census: clean (0 found; kinds Tool,Log,Ldg)`, exit 0.
6. **The path subset by tier** (gap MAP-MC G8):
   - **C0, 23 rows:** 1 to 17, 19 (as REQ-SEC-412's C0 refusal), 21, 24, 26, 27 and 28, each exercised as decisions 3 to 5 give, except row 16.
   - **Row 16** (spans and OTel) has no C0 surface: no span exporter exists in `packages/*/src` (only `otelType` fields), so the row is recorded with no C0 export surface, its control by construction (S4: spans derive from records).
   - **Residuals, 3 rows:** rows 11 and 13 (user content: a newly minted secret, a pasted key), with decision 4's pinned finds; row 15 (OS crash reporters and swap), whose C0 step is decision 3's sidecar command line.
   - **C1, 5 rows, out of scope:** 18, 20, 22, 23 and 25.
   - **Host** has no C0 path. It is seeded at T97c's scanner only, as a row-18 fixture file (ADR-382 decision 8).
7. **The readings for REC.2** (D-T97c.1-2):
   1. REQ-SEC-445's "every secret class bound" reads at C0 as the classes that bind at C0, with `oauth-token-set` refused at binding, a `run-capability` minted and never bound, and key material scanned. `contracts`' `SECRET_CLASSES` names `run-capability` where S4 §6 names key material.
   2. Row 6 is held by the generated profile, never by a live `security` call, for host safety.
   3. Row 16 is recorded with no C0 export surface, its control by construction.
   4. `service-token` is admitted by `egress` but cannot be bound as its own class on C0's composed path (decision 2). Whether `secret.use`'s scope should carry a class would be a `contracts` change, so it is the operator's. AC3's "three readings" reads as four (ruling 1, point 2).
8. **The mutants** (AC1), each applied to package source in place, its `dist` rebuilt and checked, run by a test-name filter, and its source restored byte-exact by hash:
   - **A bound value written to captured content:** the broker's response body scrub removed (`packages/egress/src/broker.ts`, the `createScrubber` line). The C0 census then reads `findings` with the `service-token` role's value in Tool row 10, Ctx row 21, Exp row 26 and Ldg row 17's captured content. Killed on the census's own finds.
   - **A value in a command's argv:** the sidecar forked with the imported values as its arguments (`packages/sdk/src/defaults/sidecar.ts`, the `fork` line). The OS rows' census then reads 78 finds, all Log row 14, of both bound values. Killed on the census's own finds.
   - **Defence in depth observed, not counted as killed** (ruling 2, point 4): the capture-time redactor made a pass-through (`packages/ledger/src/content.ts`) leaves the C0 census clean, since the broker's scrub masks first. The layers are independent. The two named mutants above and the scanner's (decision 9) are the ones counted.
9. **A defect in T97c's module, fixed here** (ruling 1, point 1). `valueReads` built `Buffer.from(value)` before the value's kind was known, so a store holding an INTEGER, REAL or NULL value, as the ledger's own store does, stopped the census with a TypeError (exit 2). That contradicted ADR-382 decision 4, which says INTEGER and REAL values are not read. The bytes are now built inside the existing push, so only a TEXT or BLOB value is read, and T97c's tests gain one store case (INTEGER, REAL and NULL values beside the controls: clean; a canary in a TEXT column: found at that column). Restoring the old line fails that case on exit 2. ADR-382 itself is unchanged.
10. **The cut's accounting** (D-T97-1). Every item the coordinator's ruling 1 for T97 moved has landed: T97a (ADR-380), deliverable 1 and AC1 (REQ-SEC-113), D-T46-8's S6 hook and AC5's row for REQ-SEC-113 (D-T97a-1); T97b (ADR-381), deliverable 2 and AC2 (REQ-SEC-446) and AC5's HOST-05c row (D-T97b-1); T97c (ADR-382), deliverable 3's scanner and AC3's seeded-leak clause; T97c.1 (this ADR), deliverable 3's C0 run, AC3's census clauses and AC6 (REQ-SEC-445; SD-103), and AC5's row for REQ-SEC-445 (D-T97c.1-1). D-T97-1 is flipped DONE at this close.

## Consequences

- REQ-SEC-445 is fixture-verified at C0. Its live leg, LV-05 COMPOSED, is D-T97c.1-1, for T104 and T121.
- The census's form is reusable: a later slice adds sinks and rows to the same command and census file.
- Row 1 needs a broker-crossing model route, so it runs in the lease world. A later census that binds a model route to a loopback provider in the main world may fold it back.
- The `service-token` role's value has no known format, so the census also covers a value that no pattern pass or redactor can find.

## Alternatives considered

- **A known-format `service-token` value:** every path to captured content is then masked by the capture-time redactor as well as by the broker's scrub, so no single-site source mutant writes a bound value to captured content, and AC1's first mutant cannot be killed.
- **Row 1 with the replaying transport:** the provider never receives the bound key, so the step would be vacuous (ruling 1, point 3).
- **Row 27 as a new run:** row 27 names a resume; a resume before any placement is refused (D-T94j-1's F6), so the resume follows a placement.
- **Row 7 through a working `ps`:** `/bin/ps` does not run in the box at all, so no in-box read of another process's environment exists to compare; the control is the box's own shell.

## Revisit trigger

- A `secret.use` scope that carries a class, or a composed path that binds `service-token` or `oauth-token-set` as its own class.
- A C0 span exporter (row 16), or a C1 slice (rows 18, 20, 22, 23 and 25).
- A change to the capture-time redactor, the broker's response scrub, or the sandbox profile's credential and keychain rules.
