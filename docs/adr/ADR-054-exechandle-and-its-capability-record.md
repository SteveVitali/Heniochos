# ADR-054: The `ExecHandle` seam and its capability record, C0 slice

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T10
- **Requirement ids:** REQ-ARCH-102 (context; its leg is not T10's), REQ-ARCH-113 (shared decision SD-034; gap MAP-MC R6)
- **Spec:** §4.1 (the `ExecHandle` seam; the `compute` subpath), §7.1 (what `sandbox` implements behind it); A3 seed (A3:436); S2 §4.6 (S2:465–480), the capability record (S2:403–428); U1 §3.5 (U1:348), §5.7 (U1:746)

## Context

A run's model-directed filesystem, shell and network effects run only through a Compute-plane `ExecHandle` (REQ-ARCH-102). `sandbox`, its backends and hosting implement it, and `tools` and the kernel call it. Gap MAP-MC R6 asks for the seam, and T11's `SandboxProfile`, before every compute and authority consumer (T46–T49, T56, T59, T61).

A3 seeded the seam, and S2 §4.6 refined it for an RPC boundary. The refinement added a capability record, `start`, `list` with digests, `writeFile` pre-image checks, and the fence and write set on `ExecOptions`. U1 §5.7 adds `authorization` to `ExecOptions`, but `Authorization` is T11's type, and T11 lands after T10.

## Decision

- **Where it lives.** It lives in `contracts/compute` (`src/compute/seams.ts`), its ADR-022 home. Its records have one TypeBox source each, in `src/sources/compute.ts`.
- **The seam, at C0.**
  - `ExecHandle` has a `placement`, its `capabilities` record, and `exec(command, request, options?)`. It also has `readFile(path, options?)` with a `maxBytes`, and `writeFile(path, bytes, options?)` with `mode` and `expectPre`. Then come `list(path, options?)`, an `EventStream<FileEntry>` that can carry digests (the digest-diff write-set source), and `close()`.
  - Every call is a request and response or a stream, so the seam can cross a process boundary.
  - Expected failures are outcomes, not throws (T2): `ExecResult`, `ReadFileResult` and `WriteFileResult` are each a success variant or the root `Refusal`.
  - A completed exec carries its recorded `ExecCompletion` and its `stdout` and `stderr` as `ByteStream`s.
- **The records.**
  - `Command` is `argv`, which is preferred, or `shell`.
  - `ExecRequest` holds the command's spawn environment (ADR-055), an optional `cwd`, `timeoutMs`, the `hard` or `cooperative` stop, the holder-generation `fence` (T9's shape) and the write-set mode.
  - `ExecCompletion` holds the exit (`code`, `signal`, or `killed` by timeout, stop or fence), `ms`, an optional `WriteSet`, and the names of the environment the command ran with.
  - `WorkspacePath` is relative and stays inside the workspace: no leading `/`, and no empty, `.` or `..` segment.
  - `FileEntry` and `WriteSet` follow S2.
- **The capability record.** It is S2's `SandboxCapabilities` under S2's id, `heniochos/sandbox-capabilities@1`, with its C0 fields:
  - the backend's id, version and location;
  - the isolation class;
  - per-dimension enforcement claims: filesystem read and write, network, process and environment;
  - lifecycle features: snapshot kinds, write-set method, fence mechanism and terminal.

  A claim is never authority: the probe re-checks each one at admission (S2 rule 1, T46's probe shapes). The handle carries the record itself, not S2's digest of it, so a local caller needs no lookup. The digest is `digest(canonicalize(record))`.
- **Later slices.** These are not declared at C0: `start` and process handles, `snapshot`, `pty`, `exposePort`, remote provider fields (licence, custody, ports, mounts, tags, lifetime) and S2's provider SPI.
- **`authorization`.** It is not declared here. T11 declares `Authorization`. Typing the member before then would make a second authorization type or an untyped hole. A handoff row (D-T10-4) owes the member to T11, under the same `heniochos/exec-request@1`.

## Consequences

- T46 implements the seam's core and fake, T61 the macOS backend and T47–T49 the rest. None declares a second `ExecHandle` (T6's census; `arch-113.contracts-boundary`).
- Until T11 adds `authorization`, an `ExecHandle` built with a decision point cannot be handed the decision through the request. T11 comes next in the chain and lands it before any implementation exists.
- Adding `start` or `snapshot` later changes the interface's signature. ADR-040 sizes that as a breaking change, and ADR-052 makes it a 0.(y+1) bump.

## Alternatives considered

- **S2's full seam now.** It would declare C1 remote features no C0 ticket implements.
- **`capabilities: Digest`, as S2 has it.** Every local caller would need a lookup, and the record would have no consumer at C0.
- **Throwing on refusal.** That is against T2's outcome convention, and a refusal is expected (an unenforceable dimension, a stale fence).

## Revisit trigger

T11 adds `authorization` (D-T10-4). Other triggers: a C1 slice needs `start`, `snapshot`, `pty` or `exposePort`; the remote backend needs S2's provider SPI; or T46's probe shows a capability dimension the record lacks.
