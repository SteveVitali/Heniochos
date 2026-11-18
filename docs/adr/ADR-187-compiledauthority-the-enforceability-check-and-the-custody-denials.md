# ADR-187: CompiledAuthority, the enforceability check and the custody denials

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T49
- **Requirement ids:** REQ-SEC-215, REQ-SEC-216, REQ-SEC-240, REQ-SEC-438, REQ-POS-518 (shared decision SD-113; OQ-03 item 1)
- **Spec:** §8.1 (REQ-SEC-215, -216, -240); §8.2 (REQ-SEC-438); §7.1's enforcement table (spec:2030, :2033); S3 F5 (S3:156–171), §3.7 (S3:613–624), §4.8 (S3:908–935); S4 F13 (S4:198), F14 (S4:210), threat row 6 (S4:1088); P5 F23 (P5:331–339); ADR-129, ADR-131, ADR-132, ADR-133, ADR-176, ADR-178, ADR-181, ADR-182, ADR-184

## Context

SD-113 is this ticket's: `CompiledAuthority` with its monitor table, per-placement `SandboxProfile` instances (T11's shape, gap MAP-MC R6), the egress policy, the enforceability issue codes, and the protected and denied paths. REQ-SEC-216 names four codes, judged per dimension against the probe. F5 says a forbid or bound that the enforcement on another path cannot express must refuse. P5 F23 found a construction-time refusal that a backend factory bypassed. REQ-SEC-438 says every profile denies the custody targets, and that the probe asserts each one unreachable.

## Decision

- **One compile per version.** `compileAuthority(view, context)` is pure. It yields the monitor table (grants and forbids by kind, the floor's digest, the unmatched default and the `monitorVersion` digest) and, per placement, one profile and one `heniochos/egress-policy@1`. Each is stamped with the version's grant-set digest, with the digests of the profile list and the policy list. The run caches each compile by version and digest, and `compiles()` counts real compiles.
- **The profile** (S3 §4.8's base):
  - The read allow is the placement's workspace roots plus the permitted `fs.read` includes.
  - The read deny is the protected roots, the `fs.read` forbids, the permits' excepts and the bound workspace's read forbids (D-T48-4). `unmatched` is `deny`.
  - An exec placement writes its workspace roots and the permitted `fs.write` includes, minus the protected roots, the floor's protected paths, the `fs.write` forbids, the excepts and the bound forbids. Other placements get no `fs.write` at all, which is its deny value (S3: an MCP stdio server gets no workspace write and no network).
  - Both credential lists are always forbidden.
  - `net` is `broker` with the configured endpoints only when the placement's egress policy has a permit or ask rule, and `none` otherwise.
  - `extensions` stays absent, because every weaker mode is refused at C0 (T31).
  - A `dir/*` pattern has no rule form: an allow drops it, which is narrower, and a deny takes the subtree, which is wider.
  - System read-only paths are not compiled. They are the backend's rendering (spec:2026, "the runtime's start-up reads"), recorded for REC.2.
- **The egress policy.** `net.connect` and each `net.fetch` host compile to tunnel destinations named by grant id. An IP literal adds its literal grant. A host egress-policy@1 cannot name (a one-label wildcard) and a `net.connect` server name other than its host are compile issues (`unenforceable_bound`). The egress preset documents bound to an exec placement are checked by digest (`digest_mismatch` otherwise), and their rules are copied with `from.preset`. A route's `credential` slot is carried unbound, which is the compile hook T60's secret broker fills (gap MAP-MC R7). A placement with egress rules but no configured broker endpoint compiles to no network and an `unenforceable_bound` issue. A `policy@1` preset (`heniochos/preset/...`) is a grant preset, T56's, and refuses `feature_unavailable` at C0. The two id spaces stay apart; this is D-T47-3's reconciliation.
- **The check** (`checkEnforceability`) runs before every record that adds or keeps authority: the bound set, and each issued grant (an approval's mint, a derivation, a lowering or a shrink). It runs over the compiled version, the backend's record, the probe reports taken again under the new profiles, and the injected egress check. A revocation only removes authority and is never refused, so an operator's stop always takes effect (S3 §3.12). A judged issued grant still refuses `feature_unavailable` at C0, because its v4 issuance body is the approval stages' (ADR-186). The check's issues:
  - **`backend_dimension_missing`, per placement and per dimension.** Every placement profile uses all five dimensions (ADR-176's C0 reading). It applies when no backend is bound, when the report is not for this backend, record and profile, when the level is `none`, when the executor is unconfined, or when a dimension is not `enforced`. It also applies when a placement with egress rules has no egress check bound, and to the egress check's own issues of that code.
  - **`unenforceable_bound`.** An `exec` grant without network on a backend that cannot deny all network. A network grant on a backend with no broker hop. A path grant beside an `exec` grant on a backend that cannot confine to roots, naming the competing exec (REQ-POS-518). The compile's issues, and the egress check's issues of that code.
  - **`unenforceable_forbid`.** A read forbid or protected root beside `exec` on a backend that cannot deny below a root, and a write forbid or floor protected path on one that cannot protect paths inside a writable root. A REQ-SEC-438 target the probe does not report `unreachable`. A profile `custodyDenials` finds lacking.
  - **`widening_layer`.** At admission, T30's whole-layer refusal. On a change, a held grant that no admitted grant contains.

  Any issue refuses. The refusal's code is the first issue's code, its cause is S3's (`definition_invalid` for a forbid or a widening, `enforcement_unavailable` otherwise), and every issue is returned.
- **A factory is no bypass.** The backend is an `EnforcementBackend` (`capabilities` and `probe(profile)`; a `SandboxProvider` is one) given as a value or as a factory. A factory is called first and judged the same way. A factory that throws, or a value without both members, counts as no backend.
- **The fallbacks** (REQ-SEC-240). `remote` and `local-vm` refuse `feature_unavailable`, and the per-call `human-interactive` weakening refuses `presence_verifier_not_admitted` (T31's code; no verifier at C0). There is no unsandboxed fallback.
- **Custody.** The custody directory and the keystore are the host's configured `heniochos/protected-root@1` records. `createAuthority` requires both, and every profile denies each one for read and write (a secrets root, if configured, too). The platform targets are no path: keychain services (S4:198: "the profile property to assert is 'the keychain is unreadable', tested by a probe, not a named rule"), the session bus (S4:210), Unix sockets beyond the broker's (spec:2030) and other processes' memory and environment (spec:2033). Each is denied by what a backend-neutral profile does not hold, and is asserted by the probe's `custody` section. `CUSTODY_TARGET_SOURCES` cites each source, and `custodyDenials` names whatever a profile lacks.
- **The codes.** `ENFORCEABILITY_CODES` is REQ-SEC-216's spelling, and `widening_layer` is T30's code reused. The exported names avoid "issue", because T31's guard refuses mutator-sounding export names (`identity.test.ts`).

## Consequences

- T61's macOS probe and T108/T109's Linux helper must report the `custody` section; a probe that does not is refused (D-T49-4). T61 renders the profile's read and write denials, the bound forbids included (D-T48-4).
- The egress check meets egress's real `checkEnforceability` on the composed run. Its issue shape is egress's `EgressIssue` without the mode, so no mapping is needed (D-T47-3).
- No cross-path analysis exists beyond the exec rules above (for example, a `net.fetch` method bound against an exec with proxy network). It is recorded for REC.2.

## Alternatives considered

- **Judging only permits.** A `once` answer runs an ask grant without a grant-set change, so ask grants are judged too.
- **Tying `backend_dimension_missing` to the record's claims.** Then no forbid or bound issue could arise alone, and S3 ties that code to the probe.
- **Naming platform targets as profile rules.** S4 F13 found the keychain's mach service undetermined, and T11's profile has no member for them.
- **Compiling `dir/*` as a subtree allow.** That widens.

## Revisit trigger

- A profile member for a platform target lands.
- T61 or the Linux helper measures a target that the probe cannot assert.
- T56 expands grant presets.
- REC.2 rules on the system read paths or on cross-path analysis.
- A placement kind beyond exec, mcp-stdio and browser becomes C0.
