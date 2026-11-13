# ADR-126: The compile-time credential refusal at `toPlan()` and its keyed-fingerprint hook (SD-201)

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T27
- **Requirement ids:** REQ-KRN-213, REQ-KRN-228 (A-21), REQ-SEC-401 (its credential-pattern half)
- **Spec:** §4.3 (REQ-KRN-213, K7:1311) and its C0 paragraph; §4.2 (REQ-KRN-228 as A-21 amends it; REQ-KRN-207); §3.4.2 (the rows decided at round-1 exit); K7 §5.3 ("Secrets appear only as `secretRef: { name }`"); Amendment 1 erratum E1 (X01–X03, X06, X11b); `leg-amendments-r1.csv` INJ-05e, HOST-05f; ADR-027 (SD-175), ADR-120

## Context

REQ-KRN-213 keeps secrets out of definitions, plans, digests and `compose.*` events, as reference names only, and says "a value matching a known credential pattern is rejected on export and flagged at load". At C0, definitions are built in code, and the plan export is T22's `toPlan()`, which writes the plan artifact through T26's binder (erratum E1). A-21 states REQ-KRN-228's exception: `toPlan()` refuses a credential-pattern value under REQ-SEC-401. SD-201 makes this ticket the owner of that refusal, built once over T3's matcher (SD-175), with a hook through which T60 adds the keyed-fingerprint half and builds no second pattern set. T60 also owns `SecretName`, `SecretClass` and `SecretRef` (SD-101, SD-102). The load branch has no C0 operation: INJ-05e is withdrawn (decision d).

## Decision

- **Where.** The scan is the first step of compose's compile, the step shared by `toPlan` and `resolvePlan`. It runs before the envelope is resolved, anything is digested, or a resolution exists. So a refused plan reaches no binder, plan store or sink, and nothing writes the value to an artifact, a digest or a `compose.*` event.
- **What is scanned.** The whole code-built plan, walked as data:
  - every string value and every member name;
  - its components (declarations with their knob defaults, set configuration, names, origins), overlays, bindings, the hosted record, the facts beside the plan, the description and the annotations.
  Editor text is scanned too, so that no credential reaches any record.
- **The match.** Each string is first matched against `findCredentials` and T3's versioned set (`credentialPatterns`), then against each check in `CompileOptions.credentialChecks`. A match is refused `credential_value` at its path. The message names the pattern id or the check id, never the value. A non-data value (a function, a symbol) is refused `plan_not_data`.
- **The hook** is `CredentialCheck { id, matches(value) }`. T60 plugs in its keyed-fingerprint check, `matchFingerprint` over its registered fingerprints and key, and so adds no second pattern refusal. `credentialIssues(data, checks)` is exported, so that policies, profiles and T60's own verifier reuse the one scan.
- **Reference names.** At C0 a plan's secrets are the names in `bindings.secrets` (T12's `plan@1`). A component's knob may hold K7's `{ secretRef: { name } }` shape as plain data, and its schema decides the form. The `SecretRef` type itself is T60's. A name never matches a credential pattern, so it passes.
- **The load branch.** No C0 operation loads a plan that carries a value. Compiling refuses it, and the only C0 load is resume by the recorded digest (REQ-KRN-207), where a patched artifact fails `plan_artifact_mismatch` before anything reads it. A case shows this. "Flagged at load" is not claimed. REQ-KRN-213 is decided at round-1 exit (§3.4.2; AC11a), and its export branch is observed live by HOST-05f (T104, T121).

## Consequences

- No credential-shaped value, real or fake, can sit in a code-built plan, even in a description. A host that needs editor notes with token-like text keeps them outside the plan.
- The scan covers the plan's input, so the stored artifact, the digest input and `compose.plan.*` bodies are clean by construction. The compose kit's case byte-scans a bound and assembled run's stored plan, header records and events for every pattern.
- A refusal is a typed issue in `toPlan`'s `Result`, never a throw. That is REQ-KRN-228's "typed refusal", and T94's composition surfaces it unchanged.
- The scan costs one regex pass per string per pattern over a plan of at most `PLAN_INSTANCE_LIMIT` instances.

## Alternatives considered

- **Scanning the canonical plan after compiling.** That would miss the facts beside the plan, the editor text and overlay inputs. It would also need the digest pipeline to touch the value first.
- **Scanning only knob values.** Credentials reach plans through bindings, hosted records and annotations too, and K7 §5.3 says "in any field".
- **Declaring `SecretRef` here.** It is T60's (SD-101, SD-102). Declaring it here would make a second declaration site.
- **A throwing refusal.** REQ-DX-126 keeps expected failures as values of the operation's outcome type, and `toPlan` returns a `Result`.

## Revisit trigger

Reopen when T60 lands `SecretRef` and the keyed-fingerprint provisioning, so that the plan schema can type `secretRef` knob values. Reopen when the credential-pattern set gets a new version, or when the C1 `documents` loader adds a load path that must flag rather than refuse.
