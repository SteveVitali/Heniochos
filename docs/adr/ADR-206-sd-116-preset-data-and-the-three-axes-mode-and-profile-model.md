# ADR-206: SD-116, preset data and the three-axes, mode and profile model

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T56
- **Requirement ids:** REQ-POS-612, REQ-SEC-238, REQ-SEC-600, REQ-SEC-604, REQ-SEC-605, REQ-SEC-607, REQ-SEC-623 (shared decision SD-116; consumer T94; Amendment 1 A-14, the operator's OQ-11 answer; SD-199 and the OQ-12 A reading consumed from T42's ADR-164)
- **Spec:** §8.1 (the rows and its Policy and UX item on the read-only command preset); §3.4.2 (HOST-03d, HOST-03e, INJ-03f, HOST-04q, the REQ-SEC-238 binding); S3 §8 (S3:1255–1276, the presets; S3:1273, `readonly-commands@1`); S7 §3.3 (S7:226–235); S7:658, :662, :663, :665, :681; K3:1249 and AC-K3-15 (K3:1289); P6:775; ADR-131, ADR-132, ADR-137, ADR-164, ADR-183, ADR-187, ADR-188, ADR-204

## Context

`policy@1` records presets as exact versioned ids (ADR-131), and T49's `admit` refused every one `feature_unavailable` until this ticket expanded them. REQ-POS-612 keeps three independent axes: sandbox policy, approval policy and standing rules. REQ-SEC-600 keeps the sandbox preset, the mediation mode and the finite execution profile apart, and an unattended transition never adds authority. REQ-SEC-604 ships read-only and confined workspace-write presets with protected-path floors, and refuses a blanket full or auto-approve mode. REQ-SEC-605 allows opaque exec only in the admitted coding sandbox and exposes its writable-workspace residual. Amendment 1 (A-14) adopts S3 §8's `heniochos/preset/readonly-commands@1` as written: a `routine` permit over K3's read-only command forms. Its classifier, `tools`' `shell`, is T69's and is not built, and `authority` cannot import `tools`. `authority` cannot import `sandbox` (the credential path data) or `ledger` (SD-199's `longHitl`) either. `authority.grants.bound` records presets by reference, at most 256 (ADR-204, which names this ticket as its reopen trigger).

## Decision

1. **Presets are part data, one axis each.** `GRANT_PRESETS` holds four `heniochos/grant-preset@1` documents (a new `contracts` source, registered last), each sealed by the digest of its body:
   - `read-only@1` (sandbox): workspace reads; every `fs.write` and opaque `/bin/sh` forbidden, so its compiled profile denies the `/` subtree to writes.
   - `coding@1` (sandbox; the C0 default, `C0_DEFAULT_PRESET`): workspace reads, workspace writes (asks elsewhere fall to the unmatched default), opaque `/bin/sh` in the workspace with no network and no pty, and `residual: 'writable-workspace'`.
   - `unattended@1` (mediation): it makes the run unattended and adds nothing.
   - `readonly-commands@1` (rules): a `routine` permit for each argv form of `contracts`' `READONLY_COMMAND_FORMS`.

   Both sandbox presets name both credential lists, which the sandbox expands. Neither lifts `floor@1`, so a protected write is denied by the floor under either.
2. **The read-only command forms are one list in `contracts`.** `READONLY_COMMAND_FORMS` (`contracts/authority`) holds K3:1249's allowlist in its order, as argv forms, with `find`'s two cited exclusions as data. `authority`'s preset permits from it, and T69's classifier lowers from it (D-T56-6). The preset adds no program the citation does not name.
3. **Expansion.** A preset named by the operator or user layer, or by the run's mode selection (taken as the user layer's), expands in `resolvePolicy` onto the run's writable roots. Each grant has origin `preset`, its preset's digest as `policyDigest` and `<preset id>/<entry id>` as its rule id. A user layer's preset grants stay within the operator's grants, or the layer is rejected whole. An unknown id refuses `preset_unknown`, and nothing is substituted (S7 §3.4). An overlay that makes the run unattended resolves it unattended and never the reverse, so the transition only drops definition requests and turns the unmatched default to deny.
4. **The mode selection** (`selectMode`) keeps four fields that never merge: the sandbox preset, the mediation mode (`attended` or `unattended`), the execution profile id (T43's, such as `default@1`) and the standing-rule presets.
   - A value of another field's domain is `invalid_params`.
   - A blanket full or auto-approve mode is refused `presence_verifier_not_admitted`, the code T46, T49, T55 and T57 give (ADR-137). Its only escape route is a per-effect `sandbox.weaken` with attested presence (S7 §3.3), which C0 cannot verify. The reason names the explicit presets.
   - `admit` judges the selection first, so a refusal records nothing and no run starts.
5. **Long-HITL** (OQ-12 A, consumed). A requested approval wait, or any long-HITL profile, goes to an injected `HitlCheck`, `ledger`'s `longHitl` with the run's execution envelope bound. A refusal returns SD-199's `LongHitlRefusal` unchanged, beside a `long_hitl_unsupported` refusal naming its earliest bound. No second refusal type is declared, the selection holds no clock, and no default moves. Without the check, a requested wait is refused `seam_missing`.
6. **Mediation** (`mediationContext`). An attended run is `attached` with a `human` approver. An unattended run, and a background child, which inherits the posture, is `unattended-deny`, so every ask denies. A separately admitted mediation contract lets an unattended ask through for its classes only: attended remotely (S7 §3.3), `routine-reviewer` when it holds `routine` alone and `human` when it holds `principal`. A `human-interactive` class is refused for want of the presence verifier. `unattended@1`'s grants and default are unchanged by a contract.
7. **The writable-workspace residual.** It is recorded on the run through registered fields only. `authority.grants.bound`'s `presets` names the coding preset, whose document declares `residual: 'writable-workspace'`. Its `enforcement.profileDigest` binds the compiled profiles, whose `fs.write` allow, less the protected-path and root denies, is the residual's extent. `residualsOf(compiled)` exposes it per exec placement. No new field or kind is written.
8. **`presets` keeps its bound of 256** (ADR-204's reopen trigger). Its basis is still S7:273's 256 entries per set, and C0's cardinality sits far below it: at most four grant-preset references, deduplicated, plus the egress preset documents bound to the placements. `admit` now refuses `bounds_exceeded` past the bound before it records, and grant presets are recorded by reference, never by their scopes.

## Consequences

- `contracts` 0.26.7 is additive: the `GrantPreset` source, `READONLY_COMMAND_FORMS`, and `GRANTS_BOUND_LIMITS` moved unchanged into the authority vocabulary and exported. The grants-bound schema's digest is unchanged, and no peer range moves. `authority` 0.4.0 is breaking-sized: `resolvePolicy` takes the selected presets, `RunAdmission`, `AuthorityDeps` and `AdmissionRefusal` gain members, and there are new exports. No package has an `authority` range.
- The composition (T64, T94) binds the selection from `RunSettings`, the `hitl` check, and the decision context from `mediationContext` (D-T56-5).
- **Conservative readings, for REC.2.**
  - `find` is not permitted. A prefix permit admits every later word, so it cannot hold "without `-exec` or `-delete`". An exec forbid sees those words only through a command given as `facts.command`, which the wiring may not pass, and listing further spellings would be from memory.
  - A form is permitted only as argv with its program as spelled (`ls`, never `/bin/ls`). No redirection, pipe or substitution form is permitted.
  - Opaque exec is `/bin/sh`'s, K3:1244's `command` form.
  - S3 §8's rows that a closed scope cannot name are not preset grants: any-host `net.connect` asks, MCP asks, `secret.use` deny, `budget.extend` asks, and reads of system paths and toolchain caches. They fall to the unmatched default and the effect-class rules. An irreversible crossing asks at least `principal`, and a weaker mode is refused for want of the verifier.
  - The `sandbox.weaken` ask row is never a preset grant, because C0 refuses every such grant (ADR-137).
- REQ-SEC-238's crossings sit behind a class the agent cannot satisfy: a run credential is refused `forbidden` for `approval.answer` (T31), and no run's grant table holds a principal action.

## Alternatives considered

- **Presets as `policy@1` documents.** They would need workspace paths by interpolation, which `policy@1` refuses, and they have no committed schema to record a reference against.
- **The command forms as a testkit vector** (ADR-183's pattern). `tools`' production classifier cannot read `testkit`, so the list would be written twice.
- **Computing the earliest bound in `authority`.** That is a second implementation of `longHitl`. The check is injected, as T53's SD-198 helper is (D-T53-4).
- **Refusing a blanket auto-approve mode with `approval_disable_refused`.** That code is T31's for disabling per-call approval of an unsandboxed command. S7 §3.3 refuses `full` and blanket `--auto-approve` as one mode whose only escape route is presence.
- **A new run-record field or kind for the residual.** None is registered, and the coordinator's rule forbids inventing one.

## Revisit trigger

- T69 builds the classifier.
- The scope language gains an exclusion or exact-argv form.
- C1 adds the hosting mapping of the axes, the externally mediated mode, or the long-HITL profile surface.
- A preset needs a host path (system reads, toolchain caches, run temp).
- A composition needs more than 256 preset references.
