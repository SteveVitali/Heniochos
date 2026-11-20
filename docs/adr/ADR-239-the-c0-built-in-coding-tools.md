# ADR-239: the C0 built-in coding tools, their output budget and handles

- **Status:** Accepted
- **Date:** 2026-11-20
- **Ticket:** T69
- **Requirement ids:** REQ-ARCH-102, REQ-KRN-421, REQ-KRN-422, REQ-KRN-427, REQ-KRN-428, REQ-KRN-430, REQ-POS-211, REQ-POS-705, REQ-POS-507 (edit and spill clauses); D-T56-6; SD-132 and SD-135 to SD-138 consumed
- **Spec:** §4.1, §9.3, §9.6; K3 §4.8, §6 (K3:1168–1298); A3:748; P2:927; P4r1:965

## Context

K3 §6 names seven C0 built-ins over the injected `ExecHandle`. `tools` imports `contracts` only (package-graph.csv row 26). So `authority`'s exec grammar and presets, `context`'s handle table and `ledger`'s content store are reached by injection or by data, never by import. T52's `BINDING_SITES` puts a spill binding on `effects.effect.settled.spill`, a member the C0 settled body (`EffectSettledBody`, T37) does not carry. D-T56-6 asks that the `shell` classifier lower from `contracts`' `READONLY_COMMAND_FORMS`, with `find`'s exclusions over the parsed argv, and that the `command` form name `/bin/sh` opaque.

## Decision

- **One provider.** `codingTools({ root, fence, environment?, output?, submit? }, { spill })` returns the definitions (`heniochos.coding`), `run`, `prepare` and `executor(exec)`. Each call takes its own `ExecHandle` (the kernel's `permit.exec`), and each command carries the permit's authorization and the placement's fence. A path that resolves outside the root is refused `sandbox_refused` before the handle is called, as defence in depth. A missing root or fence is `config_invalid`, and a missing spill seam is `seam_missing`.
- **Edits** follow K3 §6.2. `edit` is exact and unique, with `replace_all` and an empty `old_text` only for an empty or absent file. It applies atomically to a copy. A miss names the closest line, and a duplicate names its count. There is no line-number argument. Each mutation's model-visible result names its pre-image and post-image digests (`sha256:<hex>` of the bytes, WebCrypto, the form `writeFile` answers with), so the settled result content records them. `prepare` returns the pair before execution, for the gate's `EffectPreparation.precondition`. Under a recorded pair, the post-image is `alreadyApplied`, the pre-image applies, and anything else is `precondition_failed`. `write` takes `expectPreimage` (a digest or `absent`). Its requirement is `fs.write` `modify` for a digest, `create` for `absent`, and both when it states none.
- **`shell`.** An `argv` is passed with no shell, and a `command` is `{ kind: "shell" }` under `/bin/sh -c` in the sandbox. `ExecRequest.environment` is exactly the configured allowlist with no exposures. The harness reads no ambient environment and no workspace file for it, so a cwd `.env` is never a credential source (REQ-POS-211 as REQ-SEC-409 governs; the SR-11 record). The stop is `hard` at the clamped timeout. Stdout and stderr are labelled, and the exit code is data (`ok`).
- **The classifier** (D-T56-6). `readOnlyForm(argv)` holds when the argv starts with a `READONLY_COMMAND_FORMS` form word for word, program as spelled, and no later word is or begins with one of the form's `without` words. So `-execdir` is excluded with `-exec`. That is the one list, read form by form. A `command` string is always `irreversible`. T29's grammar lives in `authority`, out of reach, and the requirement it states is opaque, so lowering it would claim what the decision cannot see. The `argv` requirement is `exec{program: argv[0], commands: [argv as one pattern]}`, `decomposeArgv`'s normal form. The `command` requirement is `exec{program: "/bin/sh", commands: "opaque"}`. A read-only call is `shared` on `*-read`, and any other call `exclusive` on `*`.
- **Search.** `glob` and `grep` run `rg` as argv through `ExecHandle.exec`, `.gitignore` respected unless `ignored`, capped at 200 files and 2,000 lines. They state `fs.read` on their root (K3's table), because ripgrep only reads. A missing `rg` (exit 127) is `provider_unavailable`.
- **The output budget.** `present(text, budget, spill)` passes output within 30,000 characters and 2,000 lines unchanged. Otherwise it stores the text once through `SpillSeam.store`, binds a handle through `SpillSeam.bind`, and shows the head and the tail (40 % of each bound) around one line with the handle and the full size. Binary output (a NUL or invalid UTF-8) is always stored by reference. `read{handle, offset, limit}` pages the blob in bytes, ending on a whole character and reserving the footer's room within the budget.
- **Handles.** `tools` keeps no counter. The composition binds `SpillSeam.bind` to `context`'s `bindHandles` over `HANDLE_TABLE`, so an ordinal is one more than the lineage's maximum, folded from the ledger, and `read` to `readHandle`. Each binding returns on the `ToolRun`, the `CallRecord` and `settle`'s third argument, so it commits with the call before any request prints it (T52's H3). `proc:<n>` belongs to C1's background shell and PTY tools: the seam's binding carries its kind, and no C0 built-in mints one.
- **Knobs.** `CODING_KNOBS` declares the `output` budget (observable in the model request) and the `environment` allowlist (`exec-arguments`). The kit's S4 shows each configuration key takes effect: root, fence, environment and output.
- **The kit.** `packages/tools/test/kit.ts` runs S2 with the adopter `test/adopter.ts` over the bare loop's fake handle; the docs page shows that file as it is. S3 runs T54's, T68's and T69's cases, and S4 the four knobs. The T54 and T68 case modules now import `@heniochos/tools` and resolve committed schemas through the contracts package (`import.meta.resolve`), so CI-11a's transpiled copy runs them too.

## Consequences

- **Owed to T94** (D-T69-5): recording each spill binding inline on `effects.effect.settled`. The C0 body has no `spill` member, and the `EffectGate.settle` seam takes no binding. Adding them is a `contracts` body revision (`effect-settled@2`, as T66 did for `model.call.requested@2`) and a seam change. T94 also passes `prepare`'s pair as the marker's precondition, binds `ToolPlane.execute` to `run` with `permit.exec`, and binds `SpillSeam` to `ledger`'s content port and `context`'s handle functions. An absent pre-image (`absent`) has no `Digest` form in `EffectPreparation`, so a create's precondition is the composition's to state, or REC.2's.
- **K3 deviations for REC.2.**
  - A `command` string is never lowered, though K3 would lower a parsed pipeline of allowlisted programs.
  - `read{handle}` states `fs.read` on the workspace root, because T54's rule allows an empty list only for a `pure` tool. That over-states, and never under-states, what the call needs.
  - Stdout and stderr are labelled sections, not interleaved, because the handle's streams are separate.
- **Residuals of K3's list** (the classifier is not a security control, K3:1250; the sandbox bounds them). `find -ok`, `-fprint` and `-fls`; `rg --pre`; and `git diff --output` read as `observe`. `authority`'s `readonly-commands@1` never permits `find`.

## Alternatives considered

- **`glob` and `grep` over `ExecHandle.list` and `readFile`, matched in the harness.** Rejected: no `.gitignore` reading, one spawn per file, and K3 names ripgrep.
- **A `tools`-owned spill kind.** Rejected: the registry has none, and X1 puts the binding on `effects.effect.settled`.
- **Lower `command` strings through a copy of T29's grammar.** Rejected: a second parser, and an opaque requirement that the decision cannot read.

## Revisit trigger

Reopen when T94 records spill bindings and preconditions on a real store, when C1 lands `read_output`, `background` or PTY sessions, when an edit variant other than `exact-unique` is selected, or if LV-01, LV-03 or LV-05 observes a built-in reaching the host outside its `ExecHandle`.
