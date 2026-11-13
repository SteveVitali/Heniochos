# ADR-087: The install-execution policy, refusal-only at C0 (SD-013)

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T15
- **Requirement ids:** REQ-PLAT-213, REQ-DX-513, REQ-SEC-308 (shared decision SD-013; Amendment 1 A-03, OQ-15 item 2)
- **Spec:** §13.2 (REQ-PLAT-213, REQ-DX-513, REQ-SEC-308 as amended by R02b and R03b); L3 §4.3 ("Executable installation"); U5:674; S6:981; ADR-010 (SD-174)

## Context

SD-013 owns the install-execution policy. Its consumers are T80 (C0 extension trust rules), T82 (`tools-mcp`) and T108 (the Linux helper). Amendment 1, item A-03, makes the C0 slice of REQ-DX-513 and REQ-SEC-308 refusal-only: an install step is refused with a typed reason and never executed. T1 already sets `ignoreScripts: true` for the workspace (SD-174).

## Decision

- **The rules are policy data** in the trusted policy, `rules.install`, under the pinned digest:
  - `lifecycleScripts: "off"`, `installSteps: "refuse"`, and `refusalCode: "trust/install_script"`.
  - `installHooks`: `preinstall`, `install` and `postinstall`, which a registry install runs.
  - `sourceInstallHooks`: `prepare`, `preprepare` and `postprepare`, which a git or directory install also runs.
  - `installers`.
- **A step** is each declared hook, or an implicit native build: a `binding.gyp` file or `gypfile: true`.
- **`decideInstallStep(step)`** refuses every step with `{ kind: "refused", code: "trust/install_script", reason, package, hook }`:
  - `lifecycle-script` for a hook;
  - `native-build-step` for a native build;
  - `admitted-step-not-executable-at-c0` for a step presented as admitted, even one with exact inputs, outputs and a capability summary.

  The module imports no process API, and a test runs it with every process and file call denied. The code is the reserved string exactly, as a test checks against the spec's REQ-SEC-308 row.
- **`admitExtensionInstall({ installer, packages })`** refuses an extension install if any closure package has a step. That is REQ-SEC-308's refusal with `trust/install_script`, and every refusal is listed. The installer must be conformant (ADR-089).
- **No Heniochos install hook.** `checkInstallHooks` holds the root manifest and every workspace member to both hook lists and to the native-build rule, and every packed artifact of the composed build too.
- **The LV-11 checks.**
  - `plat-213.install-execution` refuses each installed closure package that has a registry install step. It reads each virtual-store package's own directory, never a symlinked dependency, and it is not-run when nothing is installed. It also admits the composed build's packed artifacts as an extension closure.
  - `plat-213.install-hooks` is the static check.
  - On the worktree, the 45 installed packages declare no registry install step. Two of them declare `prepare`, which a registry install never runs.
- **Not built here.** Admitting and running a bounded `sandboxed-exec` build or install step is the later C1 slice of REQ-DX-513 and REQ-SEC-308. So is the product `trust` part, in round 2.

## Consequences

- A future dependency with an install script or `binding.gyp` fails `plat-213.install-execution` until the C1 slice admits its step, or a dependency without one replaces it.
- T80 and T82 live in product parts, and product parts cannot import build tooling (ADR-079). They implement this same decision at their seams: the same code, the same reasons, and never an execution. T22 owns the `trust/*` refusal codes (SD-051), and `trust/install_script` is the spelling REQ-SEC-308 reserves.

## Alternatives considered

- **Treating `prepare` as a dependency install hook.** The registry install never runs it, so two packages in the closure would be refused falsely.
- **A reviewed exception list for "optional" install scripts.** At C0 no step is admitted, and the closure needs none.

## Revisit trigger

The C1 slice admits `sandboxed-exec` steps; pnpm changes which hooks a registry install runs; or a C0 dependency needs a build step.
