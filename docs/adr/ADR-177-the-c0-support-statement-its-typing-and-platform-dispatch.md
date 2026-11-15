# ADR-177: The C0 support statement, its typing, and platform dispatch

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T46
- **Requirement ids:** REQ-ARCH-1203, REQ-ARCH-1005 (shared decision SD-091; gap MAP-MC G5; OQ-22 A)
- **Spec:** §3.7 (platforms; extensions at C0), §7.1 (backends; tiers), §3.4.1 (LV-12); X4:945, X3r1:1226; manifest § Decomposition decisions, OQ-22 ("Record 'refusal unverified'"); `live-legs.csv` line 15 (LV-14's hold)

## Context

REQ-ARCH-1203 says the C0 support statement "claims only platforms whose live legs passed. At plan time that is macOS 14.4 arm64". Linux is a declared unverified tier until LV-12 passes on a recorded image, and Windows refuses sandboxed execution with a typed reason. Gap MAP-MC G5 asks how the statement is typed. T17's `RoundOneExit.platformsClaimed` (SD-183) lists only platforms whose legs all passed, in the form `macos-14.4-arm64` or `linux-<recorded image>`. OQ-22 answers that a start failure on the Windows runner is recorded as "refusal unverified". §3.7 also requires the C0 statement to say that extension admission is digest-only.

## Decision

- **The type.** `SupportStatement` is frozen data: `{ tier: "C0", platforms, extensions: "digest-only" }`. It is built by `supportStatement(legs)` from the legs' `EvidenceOutcome`s, never asserted by hand. The entries:
  - `macos-14.4-arm64` is `claimed` when LV-03 passed, and `pending` otherwise. Its legs are carried with it.
  - `macos-15`, `macos-26` and `macos-27` are `declared-unverified`.
  - `linux` is `declared-unverified` until LV-12. Once LV-12 passes on a recorded image, the entry becomes `linux-<image>`, `claimed`, with the measured mode (`full` or `partial`).
  - `windows` is `refusing`, with the refusal code `os_unsupported`. Its `verification` is `refusal-verified` only on a passing LV-14. Anything else, an engine start failure (`engine-start-failed`) included, is `refusal-unverified`.
- **Filling `platformsClaimed`.** `platformsClaimed(statement)` returns the claimed entries with their legs, which is the input T17's `roundOneExit` takes. The statement never claims for the exit record; the exit record re-checks every leg.
- **The docs entry** is the "Support statement" section of `packages/sandbox/README.md`.
- **Dispatch.** `dispatchPlatform(facts, { macos, linux })` sends `darwin` to the macOS backend (T61) and `linux` to the Linux satellite (T108, T109). Every other platform is `os_unsupported`, Windows included, even when a backend is at hand: no C0 backend ships a helper or MXC, and MXC's presence alone is never enforcement (§3.7). A platform without its backend is `backend_missing`. `createSandbox` refuses a remote backend at construction, so no second remote backend is ever dispatched (REQ-ARCH-1005).
- **Platform facts are injected.** `createSandbox` takes `platform()` in its deps, defaulting to Node's platform and architecture with the version unknown. The core never infers a macOS version from a kernel release. The version a run records is its backend's to report (T61).

## Consequences

- GATE-LIVE-1 feeds the legs' outcomes into `supportStatement` and passes `platformsClaimed` to `roundOneExit`. Without LV-03 evidence, nothing is claimed.
- A new platform tier, or a macOS major that passes LV-03 on a new build (Q-54), is a new entry and a new ADR.

## Alternatives considered

- **A constant statement claiming macOS 14.4 arm64.** It would claim before the legs pass, which is what REQ-ARCH-1203 forbids.
- **Typing the statement in `testkit` beside `RoundOneExit`.** `sandbox` cannot depend on `testkit` at run time, and the statement is the part's own product fact.
- **Treating Windows' refusal as verified by the typed code alone.** OQ-22 records "refusal unverified" until the runner observes it.

## Revisit trigger

- LV-12 or LV-14 runs (T120).
- macOS leaves 14.4 on the named host (Q-54).
- C1 adds Windows enforcement (REQ-SEC-111) or a remote backend.
