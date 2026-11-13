# ADR-129: The `capability@2` scope normal forms and the one containment function (SD-104)

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T29
- **Requirement ids:** REQ-SEC-206, REQ-SEC-207 (shared decision SD-104; consumers T30, T47, T49, T54–T56, T58, T62, T70)
- **Spec:** §8.1 (REQ-SEC-206, -207), Appendix D.2 (`capability@2`); S3 §3.3 rules 1–3 and §3.4 (S3:474–529, the anchors S3:1458–1459); T11's `heniochos/capability-requirement@1` (ADR-057)

## Context

REQ-SEC-207 asks for one total, decidable containment function over closed scope forms, serving both matching and attenuation. Free text is never a scope, and regular-expression conditions are C1. T11 registered the forms as schema shapes and left containment to this ticket (ADR-057's revisit trigger). S3 §3.4 gives each form's matching and attenuation rules in prose, but not their exact readings: whether `dir/**` holds `dir` itself, how deep a host wildcard reaches, what a version range may say, or what an absent optional member means. T47's egress host semantics must agree with whatever is chosen here.

## Decision

1. **Home.** The `authority` part, a new C0 package from T21's template, depends on `contracts` only. `contracts` is unchanged: the kinds, weaker modes and vocabulary ids are T11's, a kind is admitted through the registry's `admitValue`, and the records stay `CapabilityRequirement`. Nothing is declared twice.
2. **Kinds.** `admitCapabilityKind` admits only an exact `capability@2` entry. An unknown kind, a namespace (`fs`), a pattern (`fs.*`), a candidate (`net.listen`) or `@1`'s `exec.unsandboxed` is refused `capability_kind_unknown`, which a decision records as a deny with basis `unknown-kind`. `fromCapabilityV1` maps `@1` mechanically (S3 rule 2). `exec.unsandboxed{s}` becomes `exec{s}` plus `sandbox.weaken{mode:'none', placement:'exec'}`, and a shared kind is unchanged. A kind `@2` added has no `@1` form. The vocabulary id is `CAPABILITY_VOCABULARY`, and it reaches each run through the plan's `bindings.authority` (`planAuthorityBinding`), which compose records in `compose.plan.bound`.
3. **Normal forms.** `normalizeCapability` accepts only what the committed schema accepts, and refuses more:
   - Paths are absolute and resolved, with no `.` or `..` segment; the caller resolves symlinks and workspace roots first (S3 §3.4). A trailing `/` is dropped, and include and except lists are sorted and deduplicated.
   - Hosts are lower-cased. A host whose last label is numeric must be a dotted-quad IPv4 address with no leading zeros. An IPv6 literal takes RFC 5952's form. A port is 1–65535 with no leading zero, and an IP literal takes no wildcard.
   - Argv alternatives are sorted per position, and patterns are distinct.
   - Bounds are non-negative decimals with trailing zeros removed.
   - A version range is one of `*`, `x.y.z`, `^x.y.z`, `~x.y.z`, `>=a` or `>=a <b`, each a half-open interval with npm's caret rule for 0.x. Anything else, a pre-release included, is free text.
   - The value is bounded at 100 000 visited values and 65 536 list items, so a shared or cyclic structure cannot make the check run without end.
4. **Refusals.**
   - `scope_free_text`: a string where a structured form belongs, including a command string as `commands`.
   - `scope_condition_c1`: a member named `match`, `regex`, `regexp`, `pattern`, `conditions` or `when`, anywhere in the value.
   - `scope_invalid`: any other value outside the forms.
   - `capability_invalid`: a value that is not a capability record.
5. **Containment.** `contains(outer, inner)` holds when the kinds are equal and every scope member of `inner` lies within the same member of `outer`:
   - **Path set**, exactly. `dir/**` is the subtree with its root, `dir/*` one level, and `except` removes. Membership of any path depends only on its longest prefix among the patterns' bases, and on whether it reaches 0, 1, or 2 or more segments past it. So testing three witnesses per prefix, using a segment no base names, decides inclusion. A test compares this with brute force.
   - **Host set**, per entry. An entry is equal, or under a wildcard `*.d:p` at any depth below `d` (never `d` itself), at the same port. An IP literal is never under a wildcard. A single entry covering an inner wildcard is also necessary, so the per-entry rule is exact.
   - **Argv patterns.** Each inner pattern refines some outer pattern: at least as long, with fewer alternatives at each of the outer positions. `opaque` holds every command, and an `opaque` requirement lies only in `opaque`. A decomposed requirement's commands are their exact singleton patterns, so for a requirement this is S3's "every decomposed command matches". For grant against grant, a union of outer patterns covering an inner one is not recognised. That makes attenuation conservative but never wider.
   - **Enumerations** compare by membership, and name sets by subset. `exec.network` (`none` < `proxy`) and `exec.pty` (`false` < `true`) go by authority order.
   - **Bounds:** at most the bound. **Version ranges:** interval inclusion. **References** (tool, definition, `ImmutableRef`, `EffectRef`, digests): equal, except that a range must lie inside a range.
   - **Optional members.** A *constraint* member (`model.call.provider`, `.model`, `.maxCost`; a tool reference's `implDigest`) left absent in a grant is unconstrained. A *resource* member (`sandbox.weaken.paths`, `.socket`) left absent in a grant grants nothing. `net.connect.sni` must be equal, absence included.
6. **Totality.** `contains` returns a boolean for any input. A value outside the forms is contained in nothing and contains nothing, and a fault while reading returns false: a fault denies (REQ-SEC-203). `attenuate(parent, child)` returns the child's normal form only when the parent contains it, and otherwise refuses `attenuation_widens`.

## Consequences

- One function decides matching and attenuation. Its version, `CONTAINMENT_VERSION`, is part of `MONITOR_VERSION_PARTS`, so a change to these rules is a versioned change to decisions.
- T47's egress host check must use these host semantics: a wildcard at any depth, never the apex, an IP never under a wildcard, and the same port. Resolved-address re-checks stay the proxy's.
- Property tests cover the forms over seeded generators: totality over hostile values, agreement with the committed schema, reflexivity, transitivity along attenuation chains and over random triples, and attenuation never widening.
- An `ImmutableRef` or `EffectRef` scope member is compared by equality only; a later revision that needs ranges over them needs a new form.

## Alternatives considered

- **S3's attenuation rule for path sets as written** ("every parent except is excepted again or disjoint"). It is sound, but incomplete where the exact test is cheap, and the exact test is also the matching rule.
- **`dir/**` without its root.** Rejected: `except: ["/w/.git/**"]` would then leave `/w/.git` itself writable or deletable.
- **A single-label host wildcard, as in TLS.** Rejected: S3 says suffix match, and its attenuation rule puts `*.a.example.com` under `*.example.com`.
- **Equality for `network` and `pty`.** Rejected: a grant that allows the proxy or a terminal would then fail a requirement that needs neither.
- **Exact union coverage for argv patterns.** Rejected for C0: it needs a search over token products. Per-pattern refinement is exact for every requirement and conservative only between grants.
- **Validating with the committed schema at run time.** Not possible: the schemas are not on `contracts`' export map and parts take no file reads (REQ-DX-131). The hand-written checker is tested against the schema instead.

## Revisit trigger

- C1's regular-expression or attribute conditions land (REQ-SEC-207's C1 clause), or a tier places `net.listen` or selector-fill (`capability@3`).
- T47's egress check needs a host form these rules do not decide.
- A grant-against-grant attenuation is refused only because a union of parent patterns would cover it.
