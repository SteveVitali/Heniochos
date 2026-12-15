# ADR-400: The eval path's in-loop test environment (REQ-EVAL-527 as a part)

- **Status:** Accepted
- **Date:** 2026-12-15
- **Ticket:** FIX.8
- **Requirement ids:** REQ-EVAL-527 (spec :3711), stamped as a part. The clean environment of the eval's in-loop protected test is given by the evaluation's request, independently of the subject. It holds `PATH` alone, no directory a subject can write (by path, under the case fold) and no credential, and it is checked before any subject starts (decisions 1, 2 and 4). It stays indexed at T91, and its legs stay T101's (GATE-LIVE-0, G0-01t, D-T91-3) and T121's. Bound, not stamped: REQ-SEC-108 and REQ-SEC-408 (T61's: an explicit allowlist, never the parent's environment); REQ-SEC-409 (T61's spawner value refusals, which still run); REQ-ARCH-820 and REQ-KRN-610 (the receipt rule's reading stays D-FIX.8-1's); REQ-KRN-618 (the validation effect's own authority, unchanged); REQ-DX-110 (`sdk` assembly code that adds no mechanism). This ADR opens D-FIX.8-1.
- **Spec:** no spec, schema, registry or `contracts` change. It builds on T94i's eval path (ADR-313), T94o's oracle mapping (ADR-365), T87's test command (ADR-282), T89a's strong verification (ADR-286), T94n.8's oracle placement (ADR-359), T61's macOS spawn environment and profile (ADR-215, ADR-216), T91's reward-file verifier (ADR-290), T94n.3's real cases (ADR-345), T94n's composition (ADR-388), T100a's ruled case form (ADR-394), the composition census (ADR-323) and ADR-340's peer-range rule. It amends none of them.
- **Consumers:** T100b (its verifier spec passes `environment: { PATH }`); T101 (passes the slot and grants the read root in its LV-01 runs, and reads `ts-03`'s in-loop verdict by D-FIX.8-1); T102, T103, T104 and T105 (their runs use T100a's cases); T121 (the re-checks at GATE-LIVE-1); REC.2 (D-FIX.8-1's readings).
- **Evidence:** `packages/sdk/test/eval-environment.test.ts` (AC1 to AC3); the describe "the eval path's in-loop test environment on real sandbox-exec" in `tooling/test/sdk-composed-containment.test.mjs` (AC4, real `/usr/bin/sandbox-exec`); the mutants M1 to M8, named in the run ledger and the PR body and never committed.

## Context

T100a's worker found that no case's protected test can start in an eval subject's verify loop on real sandbox-exec. Each step of the chain is landed behaviour:

- the eval path's `configOf` built the in-loop `TestCommandConfig` with no `environment`;
- so the test command's exec allowlist was empty, and the macOS start passes exactly that environment;
- so `/usr/bin/env node` found no `node` and exited 127;
- and the test command read that exit as `assertion false`, a scored failure.

Worker ruling 1 for T100a ruled the case form `["/usr/bin/env", "node", "--experimental-strip-types", <test or reporter>, …]`, with no PATH and no host path in any case content. It routed the gap to this fix, before T101.

## Decision

1. **The slot.** `EvalRequest.testEnvironment?: { readonly PATH: string }` in `packages/sdk/src/defaults/eval-path.ts`. It is the eval request's because:
   - the verifier's environment is already the request's, through `verifier(record)`'s spec, so both instruments' environments come from one caller, per eval;
   - a `LiveRuns` member would bind it for every eval of an engine, and the eval path discards the host's `verification`;
   - an operator-layer member would need a policy schema change;
   - the slot is not case content, so it reaches no dataset digest.
2. **The closed key list and the refusals.** `environmentOf` runs at the top of `walk`, after the layout is read and before the runner is built, so a refused slot starts no subject, reads no dataset and adds no run. Each failure is refused `test_environment_invalid` (new) at:
   - `["testEnvironment"]`: not a plain object, or any own key other than `PATH`;
   - `["testEnvironment", "PATH"]`: not a string of 1 to 4,096 characters, or one holding a control character (U+0000 to U+001F, U+007F) or a span `findCredentials` finds;
   - `["testEnvironment", "PATH", <index>]`: a segment that is not absolute and normal (empty, relative, with a `.` or `..` component, or with a trailing `/`), or one inside the installation's layout root, or one that holds or lies in a path of an `fs.write` grant (permit or ask) of the host's own policy layers. Each include is read as a directory, with `dir/**` and `dir/*` both the subtree `dir` and an `except` list never narrowing it. That is wider than `authority`'s compile, which drops `dir/*` from a box's allows while its monitor still permits writes there. Each comparison is under `sandbox`'s case fold (ADR-360), restated here because `sandbox` does not export it.

   A refusal's reason names `PATH` and a segment's index, never a value or a key the caller gave. Why each check:
   - the layout root holds every subject's root and run temp, and a host write grant reaches every `exec` placement's write allows;
   - the profile allows `process-exec` whole, so a planted `node` in a subject-writable `PATH` directory would run.
3. **The carriage.** The checked copy, frozen, is kept on the eval's `Running` state. `ask` passes it to `subjectInputs`, and `configOf` spreads it as `environment` right after `cwd`. A resumed subject's cached inputs take the same copy. With no slot, `configOf` spreads nothing, so the config, and its `configDigest`, are the landed ones. The test command's allowlist then stays empty, and the host's own environment reader is never read.
4. **The record.**
   - The sandbox records the name `PATH` alone (ADR-215 decision 3).
   - The slot's value reaches the records only inside the test command's `configDigest` and the oracle's identity (`packages/sdk/src/defaults/task.ts:117–126`), beside the absolute `cwd`. The composed run stores `{ argv }` only.
   - The read root, the same directory on a real host, is host policy data. It is recorded in plain form in every run's `authority.grants.bound` under that host policy (the subjects', the scoring runs' and any other run's), as every granted path is. The probe record holds the profile's digest only, so the directory is never recorded as the slot.
   - Nothing reaches case content, a dataset digest or committed evidence. Any text that must name the directory writes `<node bin>`.
5. **The read root.** No source change. A host grants Node's bin directory (`<node bin>`, `dirname(realpathSync(process.execPath))`) as an `fs.read` permit over `<node bin>/**` through its own policy layer. `authority`'s compile turns it into every placement's read allows, the subject's own commands included, read-only. The workspace form (`mcp-sandbox.test.mjs`) would grant writes on an `exec` placement instead. The grant keeps the install's prefix (its `etc/npmrc` and global packages) out of every placement's reads.
6. **The verifier.** Unchanged. It already passes its spec's `environment`. A spec that carries `PATH` makes its `instrumentDigest` host-specific, as D-T94i-1's reading (4) records for its `cwd`.
7. **The real case's evidence** (AC4). The case is one sealed case in T100a's ruled form: a typed `src/answer.ts`, and a typed `tests/check.ts` run as `/usr/bin/env node --experimental-strip-types tests/check.ts`. It runs through `k.c.eval` on the composition's real sandbox, and needed no case-local `package.json`.
   - **What Node needed under the box:** the slot's `PATH` and the host's `exec` grant of `/usr/bin/env` under `<eval root>/subjects/**`. It needed no further read and no system read path.
   - **What the read grant does here.** On this host (macOS, Darwin 23.4), the command also started and passed with the `fs.read` grant over `<node bin>/**` dropped (M8), on both Node lines. M8 is killed only by the pass case's own grant-record leg, which finds `<node bin>/**` missing from `authority.grants.bound`. The grant is therefore recorded and honoured, but this box does not show it to be needed: `process-exec` and the kernel's mapping of the binary need no `file-read*` allow over its directory, and the Node binary read nothing else there. T101 grants it as its note says. A command that reads beside its binary (Node's own `lib/`, a package scope) would need it.
   - **The times,** each one case of the two, filtered: v24.22.2, pass 5,685 ms and control 4,963 ms; v26.13.0, pass 3,686 ms and control 3,063 ms. Load was about 17 to 19.
8. **The versions.** `sdk` moves 0.18.0 → 0.19.0: `EvalRequest` gains an optional member, a signature change, the minor digit in 0.x. By ADR-340 decision 11's rule, `reference-agent`'s `@heniochos/sdk` peer moves to `^0.19.0` with no bump of its own. Every other package is unmoved. No `@heniochos` package has been published, so the fix lands at these pre-release versions.
9. **What it leaves** (D-FIX.8-1, REC.2):
   1. a command that never starts still reads `assertion false` under the receipt rule;
   2. with a `PATH` given, the in-loop test command's `configDigest` and the oracle's identity, and the verifier's `instrumentDigest` once its spec carries `PATH`, are bound to one host's toolchain path;
   3. the read grant reaches every placement of every run under that host policy;
   4. the slot holds `PATH` alone;
   5. the subject-writable check is lexical, under the case fold, so a link, or a spelling the fold does not join (`/private`, a firmlink), is the caller's to avoid.

## Consequences

- A TypeScript protected test in T100a's form starts in an eval subject's verify loop on real sandbox-exec when the request passes a `PATH`, and without one it still exits 127 and is scored a failure.
- An unset slot is the landed path, byte for byte in its config, so every landed eval case and the census are unchanged.
- ADR-313 decision 14's test command lists no environment. This ADR adds it, and ADR-313 takes no line (BM-ADR-01). ADR-313's "No real-backend case is added" still holds for `sdk`'s suite: AC4 is in `tooling/test/`, ADR-345's one file.
- `test_environment_invalid` is a new reserved code. Every landed code is unchanged.

## Alternatives considered

- **A `LiveRuns` or host-input member:** not taken (decision 1). It binds every eval of an engine, and the eval path discards the host's `verification`.
- **More keys (a locale, `TZ`):** not taken. `PATH` is the one variable the ruled form needs, and an unset locale is deterministic for cases that print counts.
- **`config_invalid` at the same paths:** not taken. A code of its own names the slot's refusal apart from the request's other members.
- **Reading the host's own `PATH` when the slot is unset:** refused. It would be a hidden default (REQ-SEC-108), and M2 shows AC2 kills it.
- **The check inside `ask`:** refused. A refusal there arrives after the runner has read the dataset, and answers `subject_not_started` (M7).
- **A per-placement read grant:** not taken. It would change `authority`'s policy schema (D-FIX.8-1 (3)).
- **Changing the receipt rule for a command that never starts:** not taken. It would move a landed `verify` predicate and its version (D-FIX.8-1 (1)).

## Revisit trigger

REC.2 rules a D-FIX.8-1 reading. A case needs a variable other than `PATH`. `sandbox` exports its case fold, or `authority`'s compile of write grants changes. A later macOS or Node line needs the read root, or needs more than it, for the ruled form. T101's runs disagree with AC4's reading.
