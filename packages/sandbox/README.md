# @heniochos/sandbox

The backend-neutral core of the `sandbox` part, C0 slice. Every model-directed command and file
operation runs through an `ExecHandle` (the seam in `@heniochos/contracts/compute`). This package
admits each placement's profile against the backend's own claims and probe, hands out lazy handles,
and refuses, with a typed snake_case code, everything C0 cannot enforce. It depends on
`@heniochos/contracts` only and holds no approval authority: it never decides, asks or approves, and it
enforces only the policy it is given.

The backends sit outside the core's own modules. The macOS backend, with its profile generator and its
process-group `ComputeFence`, is T61's `./macos` subpath of this package (below). The Linux
exec-boundary helper is T108's and T109's satellite. The core dispatches to them and implements neither.

## Adopting it

```ts
import { createSandbox } from "@heniochos/sandbox";

const sandbox = createSandbox({ run }, { record, macos: backend });
const admission = await sandbox.admit(profile);          // a refusal, or the recorded admission
if ("kind" in admission) throw new Error(admission.code);
const handle = sandbox.handle(admission, { fence });     // nothing is created yet
const result = await handle.exec({ kind: "argv", argv: ["pnpm", "test"] }, request);
await handle.close();                                    // tears the placement down
```

- `record` makes a fact durable on the run and returns its record: the admission, a placement's
  reference, and every refused weakening are recorded before the call answers.
- `request` is the compute seam's `ExecRequest`. It must carry the decision point's `Authorization`; without one, or
  with an expired one, the command is refused `unauthorized`. With `deps.authorizations` (the decision point's
  `AuthorizationGuard`) wired, a forged, mismatched or reused authorization is refused `unauthorized` too, its
  path naming which.
- Exit codes are data. Every refusal is a `heniochos/refusal@1` value, and `refusalClass(r)` says
  whether it is `transient` or `permanent`; an unknown code reads as permanent.

`examples/sandbox/standalone.ts` adopts the core on a hand-rolled loop, and `test/kit.ts` is the
part's conformance kit.

## Admission

`admit(profile, { layers, operator })` runs in a fixed order, and the first refusal ends it:

1. **Weaker modes.** A profile extension or a settings knob asking for any `sandbox.weaker-mode@1`
   value, `none` (a command outside the sandbox) included, is refused `presence_verifier_not_admitted`,
   with or without an unsafe acknowledgement. `sandbox.weaken(request)` gives the same answer. The
   refusal is recorded first, and no probe or command runs.
2. **Settings layers.** Operator, user and repository layers (see below).
3. **Platform dispatch.** macOS goes to the macOS backend and Linux to the Linux satellite. Windows,
   and any other platform, is refused `os_unsupported`; a missing backend is `backend_missing`.
4. **Configuration.** From the capability record alone, a grant the backend cannot enforce is
   refused `grant_unenforceable`: a broker allow-list on an all-or-nothing network, or an endpoint
   kind its broker hop cannot carry. `sandbox.configure(profile)` runs this check without admitting.
5. **The probe.** The backend probes under the narrowed profile. The report must be for this backend,
   record and profile, and every dimension (`fsRead`, `fsWrite`, `net`, `proc`, `env`) must be
   enforced. A dimension that is not is refused `enforcement_unavailable`, with the failed prerequisite
   (`helper_missing`, `user_namespaces_unavailable`, `procfs_unavailable`, `os_unsupported`) in its
   path. Any other disagreement is `capability_probe_mismatch`. The record's claim is never authority.
   The report and its vocabularies are `contracts/compute` records, re-exported here, so `authority`
   reads the same report at admission; its `custody` section states each REQ-SEC-438 target.

Construction already refuses a backend from its record alone: `isolation: none`
(`unconfined_backend`), a remote backend (`remote_backend_unplaced`), an isolation class outside the
configured policy (`backend_refused_by_policy`), or a dimension the record does not claim
(`dimension_unclaimed`).

## Handles

A handle is created at its first call. The backend first allocates the placement's reference, the
core records it, and only then does setup run, so a failed setup still leaves the reference recorded.
`sandbox.attach(reference, admission)` resumes a placement by its reference. A file-only backend's
handle refuses every command `exec_not_capable`. A handle never runs a credential on the command line
(`credential_in_argv`) or in the environment (`credential_pattern_in_environment`, or the broker's
spawn guard when one is given). It refuses reads and writes of `heniochos/credential-files@1` paths
(`credential_path_forbidden`), and lists them without digests.

`handle.interactive` is T82's `InteractiveExec`: one long-lived command with its standard input open
and its output streamed, such as a stdio MCP server (T82a, ADR-272). A start passes every check a
command passes, by the same pre-checks, and reaches the backend's `interactive` on the placement's
handle; a backend that serves none refuses it `capability_unsupported`. It is an attached process
bounded by its handle and its request's time bound, not a background start.

Background start, snapshots, terminals and port exposure are not served at C0. Each answers
`capability_unsupported`, and `handle.features()` gives each as `n/a` with its reason, never a
fabricated result or a zero.

## Settings layers

Destination grants, writable-path grants, a broker network and weakening knobs come only from the
operator or user layer. A repository layer may only tighten: deny a destination or a writable path, or
set the network to `none`. A repository layer that widens is refused whole, `widening_layer`, at the
setting's path. The tightenings narrow the admitted profile, and both credential lists are forbidden
in every profile. Settings, and the operator layer authority bound, appear only in the admission
record. A change after admission is refused: `operator_setting_mid_run` for the operator layer,
`settings_mid_run` otherwise.

## Credential path lists

`CREDENTIAL_PATH_LISTS` holds the two lists of Appendix D.2 as data:
- `heniochos/credential-stores@1`: home-relative stores such as `~/.ssh/**` and `~/.aws/**`, plus the
  Heniochos custody, keystore and secrets directories each composition names;
- `heniochos/credential-files@1`: workspace patterns such as `**/.env` and `**/*.pem`.

`matchesCredentialList(list, path, roots)` is the one reading of the patterns, without regard to case,
and after empty and `.` segments are dropped and `..` is resolved, so no other spelling of a path
escapes its pattern.

## Workspace manifest

`loadWorkspaceManifest(doc)` loads `heniochos/workspace-manifest@1`, the data-only description of a
placement's starting workspace, and returns it frozen with its digest. The plan carries that digest as
`bindings.sandbox.workspaceManifest`, so two plans whose workspaces differ have different digests.
C0 serves `dir`, `file` and `local` entries. A `git`, `worktree`, `archive` or `mount` entry, a base,
a blob and the `git-tracked` selection each refuse `feature_unavailable` by name. A credential-shaped
value refuses the workspace manifest (`secret_in_manifest`), and so does an unknown key
(`manifest_invalid`), a path that escapes (`path_escape`) or an entry its own exclusions name
(`exclusion_conflict`).

`narrowWorkspace(base, layers)` applies definition and repository layers by scope, never by order. A
layer may drop entries, mark them read-only, drop environment names and add exclusions. Anything
else refuses the layer, `widening_layer`, at the member's path.

`materializeWorkspace(request, deps)` is `workspace.materialize`, one `idempotent` effect through
the injected `EffectGate`, keyed by the workspace manifest's digest and the sandbox session (its
placement, not its holder generation). The same workspace manifest in the same sandbox session is one
effect. Its fact, the `sandbox.workspace.materialized` body, records each entry's digest, the tree
digest and how many paths were excluded or let in. The tree is built beside the root and moved into
place only after the fact is recorded. An earlier effect under the key that is not settled refuses
`recovery_required`, and recovery re-runs it with `rematerialize` by its recorded plan. One that
settled any other way than `ok` refuses `workspace_partial`. A partial tree is never used.

Every copy applies both credential lists (and the workspace manifest's own exclusions): an excluded
path is skipped and counted. Where a `local` entry is bound instead of copied, each excluded path
becomes a read forbid, and `bindProfile(profile, forbids)` adds them to the profile; a bind whose
admitted profile lacks one refuses `exclusion_conflict`. Only the operator layer's `workspace.include`
lets an excluded path in. An entry that names one without it refuses `credential_path_forbidden`, and
in an unattended run the floor refuses `workspace.include` itself (`forbidden`), before anything is
proposed.

## Support statement

`supportStatement(legs)` claims only platforms whose live legs passed:

| Platform | C0 status |
|---|---|
| macOS 14.4 arm64 | claimed once LV-03 passes; `pending` until then |
| macOS 15, 26 and 27 | declared unverified |
| Linux | declared unverified until LV-12 passes on a recorded image, then claimed in the measured mode |
| Windows | refusing (`os_unsupported`): no C0 backend ships a helper or MXC. The refusal is verified by a passing LV-14; an engine start failure on the Windows runner is recorded as refusal unverified |

C0 extension admission is digest-only: the tree digest and no install scripts. The release-age floor,
registry signature, provenance and malware-feed checks arrive at C1. `platformsClaimed(statement)`
gives the claimed platforms with their legs, which `RoundOneExit.platformsClaimed` takes. Full Windows
enforcement and the Bun and Deno conformance runs are C1, and no second remote backend is placed.

## Fault injection

`injectExecFaults(handle, faults)` wraps any `ExecHandle` for a test or a live leg's injection,
through the public API only. Each fault names the exec call it hits. It can kill the command at a
named boundary: `before-spawn`, `running` (a hard stop at the next timer turn after the call is
issued), or `after-exit` (the outcome is lost). Each kill is reported as the `SIGKILL` exit. A fault
can instead ignore the caller's first cooperative stop. A hard stop is never ignored, and every
applied fault is listed in `injected`.

## The macOS backend (`@heniochos/sandbox/macos`)

T61's default-on macOS backend is this package's `./macos` subpath (ADR-215 to ADR-217).
`createMacosBackend` is the `SandboxProvider` that `createSandbox` dispatches macOS to. The subpath
needs only Node's built-ins and the system's `/usr/bin/sandbox-exec`, so it is a subpath of the core
rather than a satellite (REQ-DX-100). The core's own modules still start no process.

### Adopting it

```ts
import { createSandbox } from "@heniochos/sandbox";
import { createMacosBackend, spawnGuard, takeImportedSecrets } from "@heniochos/sandbox/macos";

const imported = takeImportedSecrets(["PROVIDER_API_KEY"], process.env); // before anything is spawned
const backend = createMacosBackend(
  { roots: { home, admission, state, heniochos: { custody, keystore, secrets } }, temp, importedSecrets: ["PROVIDER_API_KEY"] },
  { record: recordFenceApplied, fingerprints: () => registered },  // the run's sink; the broker's keyed fingerprints
);
const sandbox = createSandbox({ run }, { record, macos: backend, guard: spawnGuard(() => registered) });
```

### What it enforces

- **Every command under `/usr/bin/sandbox-exec`**, by that fixed path and with no other route. If the
  helper is missing, not root-owned or writable by another user, the backend warns at startup, its
  probe reports no enforcement, and a command is refused `enforcement_unavailable`. It is never run
  unwrapped.
- **A generated deny-default profile** (`renderProfile`) per placement, from the compiled
  `heniochos/sandbox-profile@1`:
  - Reads are allowed only under the profile's read allows, the run temp and the system read-only
    paths. A read outside them is denied in the box. The handle's own read refuses it as the ask it is,
    since a placement has no approval channel.
  - Writes are allowed only under the profile's write allows and the run temp, less its write denials:
    REQ-SEC-104's protected set and the bound workspace's forbids. The `read-only-workspace` variant
    writes only the run temp.
  - Both credential lists are never reachable, matched without regard to case. Neither are the custody,
    keystore and secrets directories, the admission records, the backend's own state or the keychain
    services.
  - Outbound network reaches only the broker's loopback port and granted Unix-socket paths.
- **An explicit spawn environment** (`buildEnvironment`): the allowlist plus the placement's
  placeholders, never the parent's environment. Both sets of names are recorded. A bound secret, by the
  run's keyed fingerprint, or a credential-shaped value refuses the placement, with no exception at C0.
- **Long-lived commands** (`handle.interactive`, T82a): the same checks as a command, by the same
  function, under the same rendered profile, with a standard-input pipe. Each output stream holds at
  most `INTERACTIVE_BUFFER` bytes ahead of its reader. The fence registry records each one. The time
  bound, a kill, an abort, the handle's `close`, a fence stop and the leader's exit each kill its
  group.
- **The start-up probe**: a no-op under the real profile. It reports the enforcement level, the
  platform facts (the macOS version and build, the kernel, the support entry's tier) and each custody
  target.
- **The process-group fence** (`createProcessGroupFence`, the backend's `fence`). It stops a previous
  holder generation's process groups, records `sandbox.fence.applied`, and confirms only a stop it
  observed. A process that left its group, or a start with no recorded group, holds the stop.

The support statement names macOS 14.4 on arm64 only, claimed once LV-03 passes. Every other macOS
release is a declared, unverified tier. The Linux helper is `sandbox-linux`'s, behind the `sandbox-local` satellite
(T108, T109), and Windows is refused by the core.
