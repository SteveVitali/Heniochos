# ADR-272: The macOS backend's InteractiveExec, the sandbox core's pass-through and the real-sandbox MCP test

- **Status:** Accepted
- **Date:** 2026-11-26
- **Ticket:** T82a
- **Requirement ids:** REQ-SEC-300 (part), REQ-SEC-338 (part), REQ-KRN-441 (part)
- **Spec:** §9.3 (REQ-SEC-300, REQ-SEC-338, REQ-KRN-441) and §7.1 (REQ-SEC-500, for the boundary); ADR-176, ADR-215 to ADR-217, ADR-221, ADR-270; T82 rulings 1 and 2, T82a worker ruling 1

## Context

T82's contract held these items. They land here by the coordinator's ruling 1 for T82 of 2026-11-26 (`docs/planning/work/_coordinator/2026-11-26-T82-ruling-1.txt`, SHA256 `a6fd158e6540a05cc6e1971ff3f38aca1c242a3f56ca82ed2021b61175a915cc`): T82 deliverable 5's backend half and AC5's real-sandbox clauses. T82a's own plan check sized the whole insert at about 1,860 raw lines. The coordinator's worker ruling 1 for T82a (`2026-11-26-T82a-worker-ruling-1.txt`, SHA256 `d39fc5272b1599f4c021b22d992adb401b25c1d9b14bfa3e0a2ce85bcb23dc85`) cut it at the contract's fallback seam. T82a keeps D1 to D3. D4 to D6 move to the T82c insert: the `tools-mcp` kit, krn-221's member kits and the packed-tarball install, with REQ-KRN-405.

ADR-270 decision 1 added `InteractiveExec` beside `ExecHandle`. Its `start(command, request: ExecRequest, options)` takes the one-shot request unchanged, so a backend applies exec's checks to a long-lived command. At T82's close the macOS backend spawned with standard input ignored and buffered output until exit (spawn.ts), and the core's `SandboxHandle` exposed no long-lived command: its `start` is REQ-SEC-500's background start, refused as a later slice.

## Decision

1. **One start site.** `spawn.ts` keeps its one `spawn` call, now in `launch(run, input)`: `/usr/bin/sandbox-exec` by its fixed path, `-p <profile> -- <argv>`, no shell, in a new process group. `runSandboxed` calls it with standard input ignored and `startSandboxed` with a pipe. Both share `supervise`: the group recorded once it exists, killed at the time bound or an abort, killed again when the leader exits, the pipes closed within `DRAIN_MS`. A one-shot command keeps `OUTPUT_LIMIT`, `DRAIN_MS` and its exit mapping. `static.test.ts` counts the `spawn` and `execFile` calls (one each), both `launch` sites and the backend's `runSandboxed` (two) and `startSandboxed` (one) calls. Two new mutations, a session spawned from its argv and one through a shell, fail with their findings.
2. **One set of checks.** `exec`'s checks are now one function, `checkCommand`, which `exec` and the session's `start` both call: a closed handle, the helper, imported secrets left in the orchestrator's environment, the holder generation, `buildEnvironment`, the argv, the time bound, the write set and the working directory, in that order, each with its existing code. A refused start appends no registry row.
3. **The session** (`handle().interactive.start`):
   - It runs under the profile `setup` or `resume` rendered for the placement (the handle's own `rendered`), never a second rendering.
   - The fence registry gets `starting` before the spawn, `started` with the group's id before the start is reported, and `exited` once it has ended. So a stop of an earlier holder generation kills a live session and confirms as for a command.
   - **Streams and back-pressure.** Each output stream holds at most `INTERACTIVE_BUFFER` (1 MiB, exported from `@heniochos/sandbox/macos`) ahead of its reader. Past that the pipe is paused, so the server blocks on its own write (pull back-pressure, contracts streams.ts). When the pipe closes, what is queued stays readable. If a reader is still behind when the leader exits, the pipes are destroyed after `DRAIN_MS`. The stream then closes with what it holds, and output still in the pipe is dropped, so a stalled reader cannot hold a session open.
   - **Teardown.** `request.timeoutMs` bounds the whole life. A kill, an abort, the time bound, `close()` on the handle (which kills every live session and waits for each end), a fence stop and the leader's exit each kill the whole group. `exit` settles once, with `killed` by `stop` or `timeout`, the code, or the signal, the recorded environment, and for `writeSet: "diff"` the digest-diff write set. `watch` is refused `capability_unsupported`, as by `exec`.
   - **A write after the exit** rejects with `RefusedError` `sandbox/handle_closed` (path `stdin`). The pipe's `EPIPE` is caught, never unhandled. No new refusal code is added.
   - `kill()` kills the group with `SIGKILL` for both stop kinds, as an aborted command is killed. A cooperative stop's grace is not served (for REC.2).
   - `MACOS_CAPABILITIES` is unchanged except `backend.version`. T82's seam adds no capability member.
4. **The core's pass-through.** `SandboxHandle` gains one member, `interactive: InteractiveExec`. Its `start` runs the same pre-checks as `exec` (one shared `preChecks`): a closed handle, a file-only placement, the caller's `Authorization` present and unexpired, no credential in the argv or the environment, no name in both the allowlist and the credential environment, the spawn guard, and the decision point's guard last. It then opens the placement and calls the backend's `interactive`. The typed provider return is `PlacementHandle`, an `ExecHandle` with an optional `interactive`, which `SandboxProvider.setup` and `resume` now return. A backend that serves none is refused `capability_unsupported` (path `interactive`). `start`, `features()` and `FEATURES` are unchanged: the session is T82's attached stdio process, bounded by its handle and its request's time bound, not REQ-SEC-500's background start. That stays a later slice (for REC.2).
5. **Version.** The semver gate sized `sandbox` major: a `SandboxHandle` member and the `setup`/`resume` returns. In 0.x that is 0.5.0, with `MACOS_BACKEND_VERSION` and `MACOS_CAPABILITIES.backend.version` following. No package depends on `sandbox`, so no range moves. `contracts` does not move, and the lockfile is unchanged.
6. **The real-sandbox test** (`tooling/test/mcp-sandbox.test.mjs`, over the built packages):
   - The profile is compiled by `compileAuthority` for an `mcp-stdio` placement from the grant set that `createAuthority`'s admission bound after probing the real backend. It is then admitted through `createSandbox` on the real macOS backend.
   - The stub is a script in the per-test workspace, run by the verified toolchain's Node (`process.execPath`, realpath). Its install directory is a read root of the placement (`PlacementInput.workspace`), never the worktree root.
   - The stub's probe targets (the fake credential files, the fake keystore file and the listener's port) are written into its own file. So no argv, environment or stdio byte carries a path or value.
   - The composition binds `McpPlacement.exec` over the core's `interactive`, and stamps the decision point's authorization on each start, as T64a's permit `ExecHandle` does on each command (ADR-221). T82's client builds its `ExecRequest` with no `Authorization`, and the core refuses such a start `unauthorized`. T94 binds this (note on D-T82-4).
   - **"No keystore path in any profile"** (REQ-SEC-338). ADR-270 does not read it, so this is a C0 reading, for REC.2: no allow rule of the compiled profile reaches the keystore path, and the server's environment and argv do not hold it. The custody denials T49 and T61 write are deny rules naming the keystore root. They are kept, and the server never receives the profile.
   - macOS adds `__CF_USER_TEXT_ENCODING` to every process it launches. The test, like T82's, reads it as no ambient credential.
   - **The unenforceable profile.** A profile whose read root holds the backend's state and admission roots probes `profile-refused-config_invalid` at level `none`, and `createSandbox` refuses it `enforcement_unavailable` at admission. No handle is issued, the registry has no row, and the test process has no child. A start the real backend refuses at its helper re-check comes back through T82's client as `enforcement_unavailable`, recorded on `tools.mcp.refused`, with no row.
7. **What T82c may rely on.** It may rely on `SandboxHandle.interactive`, `PlacementHandle.interactive` and the macOS backend's `interactive.start` as decided above, and on `INTERACTIVE_BUFFER`. T82c's kit uses an in-memory session and starts no process, so it needs no change to this session. T82a's plan-check findings F1 to F3 (S2's plain-library check over `connectServer`, the kit-owned S3 cases and the bare loop's decision port) go to T82c's drafter with the plan check, and nothing here decides them.

## Consequences

- Every long-lived command a placement starts goes through the same start site, checks, profile and fence as a one-shot command. Removing either path's checks fails `session.exec-checks`, and removing the core's fails `interactive.test.ts`.
- `LOCAL_CASES` gains seven cases for T97's compute kit (D-T46-8): `session.streams-before-exit`, `session.exit-kinds`, `session.teardown`, `session.fence-stop`, `session.exec-checks`, `session.environment` and `session.core-admission`. Each holds every process group the registry recorded gone.
- The backend still lives in `packages/sandbox/src/macos/`, and the session moves with it if T108 moves the backend (D-T61-5). The Linux backend's body either implements `InteractiveExec` or records REQ-SEC-300's Linux claim as held.
- **For REC.2:** the keystore-path reading (decision 6); the hard stop for both stop kinds (decision 3); the attached session as distinct from REQ-SEC-500's background start (decision 4); the dropped tail of a stalled reader's output after `DRAIN_MS` (decision 3).

## Alternatives considered

- **A second `spawn` call for the session.** The static test would have to accept two sites. One `launch` keeps one fixed form for both.
- **The session as `SandboxHandle.start`.** `start` is REQ-SEC-500's background start, refused at C0, and T82's client takes the session on `McpPlacement.exec`, not on the handle's `start`. Changing `start` would change `features()` and FEATURES' answers.
- **Node's `Readable.toWeb`.** When the pipe is destroyed at the drain, it errors the web stream after the queued chunks (an `ABORT_ERR` on the next read, checked on Node 24.22.2), so a reader sees an abort rather than the stream's end. The small `pulled` adapter closes the stream instead.
- **A new refusal code for a write after the exit.** `handle_closed` already names a closed command's input. No vocabulary change was needed.

## Revisit trigger

T108's Linux backend implements the seam, or moves the macOS backend into `sandbox-local`; REC.2 rules on any reading above; REQ-SEC-500's background start lands at C1; a stop kind's grace is required at C0; T82c or T94 needs a session member this ADR does not name.
