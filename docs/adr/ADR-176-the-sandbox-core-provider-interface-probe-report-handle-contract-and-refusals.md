# ADR-176: The sandbox core: its provider interface, probe report, handle contract and typed refusals

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T46
- **Requirement ids:** REQ-SEC-500, REQ-SEC-501, REQ-POS-503, REQ-POS-604, REQ-POS-623, REQ-SEC-101, REQ-POS-811, REQ-SCOPE-111, REQ-SCOPE-310 (shared decision SD-090; gap MAP-F G-5; the SR-11 records POS-503 → SEC-500 and POS-604 → SEC-501)
- **Spec:** §7.1 (responsibility, the run condition, the remote fence's "the probe decides, never the record"); S2 §4.4 (the record and the probe), §4.6 (the seam and the provider interface), §4.9 (state, teardown), §4.11 (failures); P5:706, P6:767, :786, P7:684, S1:513, S2:1105, :1106

## Context

T10 landed the `ExecHandle` seam and `heniochos/sandbox-capabilities@1` in `contracts/compute` (ADR-054), and T11 the backend-neutral `SandboxProfile` (ADR-061). The core implements over them and depends on `contracts` only. S2 sketches the provider interface (create, resume, list by run, fence, delete snapshot) and the probe report. REQ-POS-503, an A-AC row, lists the handle contract. SR-11 records two clauses as superseded by design rows: POS-503's "no teardown at run end" (by SEC-500) and POS-604's capability set (by SEC-501). REQ-SEC-101 asks that a refusal name the failed prerequisite, and T64's AC1 consumes the code a probe reporting `none` gives (`enforcement_unavailable`).

## Decision

- **Types live in `sandbox`.** These are `sandbox` types, not `contracts` ones: `SandboxProvider`, `ProbeReport`, `SandboxSessionRef`, `SandboxCreateRequest`, `SandboxAdmission` and the refusal table. None is a cross-plane seam name (`seamTypeHomes`), and the backends depend on `sandbox`. No `contracts` type changes, and no `contracts` version moves.
- **The provider interface, C0 local slice.** It has `capabilities` (T10's record), `access` (`file-only` or `execution-capable`), `probe(profile)`, `create`, `setup`, `resume`, `list({ run })`, `fence` (T9's `ComputeFence`) and `deleteSnapshot`. S2's `create` is split in two: `create` only allocates the placement's reference, and `setup` runs the fallible steps (render the profile, start). This is how the core records the reference before any fallible step. `setup` and `resume` return T10's `ExecHandle`.
- **The probe report** follows S2's shape. It names the backend, the record's digest and the profile's digest, the instant, a `level` (REQ-SEC-110's `full`, `partial` or `none`), facts, and one entry per enforcement dimension (`fsRead`, `fsWrite`, `net`, `proc`, `env`). Each entry is `enforced`, or `partial` or `none` with a `prerequisite` from REQ-SEC-101's closed list (`helper_missing`, `user_namespaces_unavailable`, `procfs_unavailable`, `os_unsupported`).
- **Three checks, at three times.**
  - **Construction, from the record alone** (`checkBackend`). It refuses `isolation: none` (`unconfined_backend`, REQ-POS-605), a remote backend (`remote_backend_unplaced`, REQ-ARCH-1005), an isolation class outside the configured policy (`backend_refused_by_policy`), and an unclaimed dimension (`dimension_unclaimed`). A claim counts only in full: `fsRead` needs roots and deny-below-root, and `fsWrite` needs roots and protected paths.
  - **Configuration** (`checkProfile`). A broker allow-list on a backend whose broker hop is `none`, or an endpoint kind the hop cannot carry, is `grant_unenforceable` (REQ-POS-811). Nothing is accepted and then ignored.
  - **Admission** (`checkProbe`). The report must be for this backend, record and profile (`capability_probe_mismatch` otherwise), and every dimension must be enforced. A dimension that is not is `enforcement_unavailable`, with the path `["probe", dimension, prerequisite]` and the prerequisite named in the reason. A dimension reported unenforced without a prerequisite from the list is `capability_probe_mismatch`, because the report cannot name the failure REQ-SEC-101 asks for.
- **Every dimension is required at C0.** An absent profile member is deny, which must be enforced, and both credential lists are forbidden in every profile. So S2's rule that "a partial dimension refuses only the profiles that use it" refuses every C0 profile.
- **The handle contract (MAP-F G-5, from the A-AC text).**
  - Lazy creation: nothing is created until the first call.
  - Attach by reference: `attach(reference, admission)` calls `resume`.
  - The reference is recorded through the injected recorder after `create` and before `setup`. A failed setup leaves it recorded, and the handle keeps the refusal. Retry goes through `attach`, so no placement is created twice.
  - Exit codes are data.
  - Typed transient and permanent errors: `SANDBOX_REFUSALS` maps each code to a class, and `refusalClass` reads an unknown code as permanent. `backend_unreachable` (S2's unreachable provider) and `not_recorded` are transient. A missing prerequisite is permanent.
  - The declared capability: a file-only placement refuses every command `exec_not_capable`.
- **The superseded run-end clause (SR-11, POS-503 → SEC-500).** `close` tears the placement down, as S2 §4.9 has it ("close / run end"). The core does not implement "no teardown at run end".
- **The superseded capability set (SR-11, POS-604 → SEC-501).** A policy refuses a backend before a run from T10's record: its isolation class, enforcement half and lifecycle half. Ports are not placed at C0 (`capability@3` is unplaced), and resume is the interface's own operation. `handle.features()` answers each lifecycle feature `supported` or `n/a{reason}`.
- **No authority on the compute side (REQ-POS-623).** The core calls no decision point, never asks or approves, and never imports `authority`. A command runs only with the caller's `Authorization`: if it is absent, or its `expiresAt` has passed on the injected clock, the command is `unauthorized`.
- **Secrets stay out of commands (T32's rule).** A credential-shaped argv word or script is `credential_in_argv`. In the environment, the broker's spawn guard decides when one is injected (T10's hook). Without one, an allowlisted credential-shaped value not named by an exposure grant is `credential_pattern_in_environment`. A name in both the allowlist and the placement's credential environment is `env_name_conflict`.
- **Reused codes.** T31's `presence_verifier_not_admitted` and `operator_setting_mid_run`, T30's `widening_layer` and `layer_unknown`, T10's spawn-guard codes, and the compute seam's `unauthorized` and `stale_fence` are spelled exactly. `TRUST_REFUSAL_CODES` is spelled `<part>/<code>`, which `heniochos/refusal@1` cannot carry (ADR-137). So a handle asked for over an admission this sandbox did not record is refused with the code part of `trust/not_admitted`, `not_admitted`, as T31 reused the code parts of `engine/*`.
- **Unsupported operations (REQ-SCOPE-111, -310).** Background start, snapshots, terminals and port exposure each answer `capability_unsupported`, and `deleteSnapshot` gives the same. None returns a fabricated result or a zero.

## Consequences

- T61's macOS backend and T108/T109's Linux helper implement this interface. Their probes name prerequisites from the list, and a new prerequisite takes a new list entry and a new ADR.
- T64 maps `enforcement_unavailable` to the run's refusal, and reads `admission.enforcement` (`full` or `partial`) for each execution (OQ-03 item 2).
- The recorder's facts reach the run through whatever the composition binds. The core states no ledger kind of its own. D-T46-7 records that the kernel's use owes the binding.

## Alternatives considered

- **Declaring the interface and probe report in `contracts/compute`.** Only `sandbox` and its backends use them, so the entry rule (ADR-041) does not admit them, and the move would bump `contracts` and every peer range.
- **One `create` that records internally.** The core could not guarantee the order, because a backend's `create` could fail after allocating.
- **Naming the prerequisite in the code** (`helper_missing` as the code). T64 consumes `enforcement_unavailable`, and a code per prerequisite would make every consumer list them all.
- **S2's `enforcement_unavailable` for an unreachable provider too.** The same code would then be both transient and permanent.

## Revisit trigger

- A backend's probe needs a prerequisite the list lacks, or a C0 profile that legitimately leaves a dimension unused.
- C1's remote backends need S2's fuller create request (workspace contents, egress attachment, limits, tags), or a fenced in-place resume.
- The kernel binds the recorder to ledger kinds (D-T46-7).
