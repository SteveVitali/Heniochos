# @heniochos/sandbox

The backend-neutral core of the `sandbox` part, C0 slice. Every model-directed command and file
operation runs through an `ExecHandle` (the seam in `@heniochos/contracts/compute`). This package
admits each placement's profile against the backend's own claims and probe, hands out lazy handles,
and refuses, with a typed snake_case code, everything C0 cannot enforce. It depends on
`@heniochos/contracts` only and holds no approval authority: it never decides, asks or approves, and it
enforces only the policy it is given.

The backends are satellites. The macOS backend, with its profile generator and its process-group
`ComputeFence`, is T61's; the Linux exec-boundary helper is T108's and T109's. This package dispatches
to them and implements none of them.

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
  with an expired one, the command is refused `unauthorized`.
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
