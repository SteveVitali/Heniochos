# S3 — Authority model: capabilities and the reference monitor

**Stream:** S · **Kind:** design
**Researched:** 2026-10-22
**Author:** S3 worker (wave 3, `synthesize-spec mode=run`, fresh context; Opus 5.5 XHigh per Q-38)
**Ledger rows covered:** S3
**Allocated REQ range:** REQ-SEC-200 … REQ-SEC-299
**Pins:**
- Code read at A2 pins (shared partial clones; HEAD checked equal to the pin before citing; files read one at a time with `git -c gc.auto=0 -C <clone> show <sha>:<path>`):
  - `openai/codex@c465563aa9626d99420062135b187d299f904f81` (A2 PIN-017; clone `~/heniochos-audits/openai__codex`): `codex-rs/execpolicy/src/decision.rs`, `codex-rs/execpolicy/src/rule.rs`, `codex-rs/execpolicy/src/policy.rs`, `codex-rs/shell-command/src/bash.rs`.
  - `anomalyco/opencode@d898c048ae8513e333c5dc88fd3351f14be7d8fd` (A2 PIN-007; clone `~/heniochos-audits/anomalyco__opencode`): `packages/core/src/permission.ts`.
  - `omnigent-ai/omnigent@efabd5cb28943e437d1e6fa4c192d6ecd6459ac1` (A2 PIN-023; clone `~/heniochos-audits/omnigent-ai__omnigent`): `omnigent/runner/policy.py`.
- Primary research sources fetched by this unit (new `SRC-S3-nnn` rows; URLs, single-point stamps and sha256 of the raw download and of the text conversion in `docs/planning/work/S3/fetch/fetch-log.txt`; the texts themselves are kept outside the repository because they are not ours to redistribute, and "txt Ln" below refers to the conversion recorded there; the WIP path is gitignored, so each raw download's sha256 is repeated in its SRC row):
  - Debenedetti et al., "Defeating Prompt Injections by Design" (CaMeL), arXiv 2503.18813v2 (HTML, 2026-10-22T23:09:16Z).
  - Costa et al., "Securing AI Agents with Information-Flow Control" (Fides), arXiv 2505.23643v2 (HTML, 2026-10-22T23:09:17Z).
  - Shi et al., "Progent: Securing AI Agents with Privilege Control", arXiv 2504.11703v3 (HTML, 2026-10-22T23:10:33Z).
  - Beurer-Kellner et al., "Design Patterns for Securing LLM Agents against Prompt Injections", arXiv 2506.08837v3 (HTML, 2026-10-22T23:10:33Z).
  - Cutler et al., "Cedar: A New Language for Expressive, Fast, Safe, and Analyzable Authorization", arXiv 2403.04651v2 (HTML, 2026-10-22T23:10:34Z).
  - M. S. Miller, "Robust Composition: Towards a Unified Approach to Access Control and Concurrency Control", PhD thesis, Johns Hopkins, May 2006 (PDF from erights.org, 2026-10-22T23:11:39Z).
  - J. P. Anderson, "Computer Security Technology Planning Study", ESD-TR-73-51 Vol. II, October 1972 (PDF from csrc.nist.gov, 2026-10-22T23:11:40Z).
  - Birgisson et al., "Macaroons: Cookies with Contextual Caveats for Decentralized Authorization in the Cloud", NDSS 2014 (PDF from ndss-symposium.org, 2026-10-22T23:12:29Z).
- Registry metadata only (`npm view`, 2026-10-22T23:13:08Z–23:13:14Z): `@cedar-policy/cedar-wasm@4.13.0` (`dist.shasum` ad216e17a4a23888ff7912784b26c5018000206d; published 2026-09-15; unpacked 13,070,753 bytes) and `@cedar-policy/cedar-wasm@4.14.0` (a7e31d4311900e0d897a7ad01055050d4950097e; published 2026-10-19, inside the 7-day floor at this stamp); licence Apache-2.0. Not installed.
- Accepted notes read at the anchors cited (no whole-note reads): A3, A4, K1, K3, K7, R2, H1, S1, P2, P4, P4r1, P5, P6, P7, P8, P9, P11. Registers: `docs/planning/registers/observation-obligations.csv` and `findings.csv` (last row per id; the 25 open findings whose landing names S3, plus FND-K1-017 and FND-H1-026).
- Program files: `docs/1_meta_plan.md` §4, §5, §8; `docs/research/CONVENTIONS.md`; `docs/planning/DECISIONS.md` Q-1 … Q-47; `docs/planning/units.json` rows S3, S4–S7, W1, R3, H3, S2, L6, X2; `docs/OUTLINE_TRACE.md` rows OL-008, OL-031, OL-033, OL-040, OL-045, OL-054, OL-118, OL-119, OL-125; `docs/brief.md` §1.

**Confidence overall:** medium-high for the shape of the model (it rests on three primary sources for the reference-monitor and capability principles, on code read at pins for rule combination and shell matching, and on H1's measured hosting runs); medium for the policy-language scope at C0 and the default preset, which are derivations whose utility cost is unmeasured; low for anything quantitative about approval fatigue or decision latency, because nothing was run. This unit had no spike and made no paid call.

---

## 0. Scope, method and how to read this

- **Unit.** S3 designs the A3 part `authority` (A3 §3.1: the Authority plane, seam `DecisionPoint`; standalone-required per A3 F11 and K7 F15). It owns four things, each a part section below:
  1. **S3-A, the capability model (§3):** the capability vocabulary (adopting and restructuring K3's `heniochos/capability@1` into `@2`), scope types and their containment rules, grants and grant sets, the floor, and the data-only policy document.
  2. **S3-B, the reference monitor and the policy decision flow (§4):** the `DecisionPoint` implementation, the complete-mediation inventory of enforcement points, the decision algorithm, the effect-class → capability-check mapping (the unit's acceptance criterion), shell-aware matching, the authority half of approvals, and the compilation of grants into the sandbox profile and egress policy.
  3. **S3-C, attenuation (§5):** authority for child runs, code-mode cells and learning runs.
  4. **S3-D, hosted participants (§6):** authority at the external boundary of a black box.
- **Also delivered.** The tier assignment of the research mechanisms (§7), a default preset proposal (§8), answers to the questions routed here (§9), and the readout of the two observation obligations S3 owns (§10).
- **Not S3's.** Approval UX, modes and policy-authoring syntax (S7); credential brokering, the egress proxy's contract and key custody (S4); blocking injection defence and information-flow labels (S5); extension trust admission (S6); sandbox backends and their probes (S1, S2); the effect lifecycle and delivery semantics (R3); the event envelope and storage (R2); subagent lifecycle (W1); governance annotations for hosted participants (H3); identity and tenancy (L6). Each is named where S3's contracts touch it.
- **Decisions in force.** Q-41 (C0 local sandbox on by default and fail-closed; weaker modes only as named, authority-granted, recorded capabilities), Q-42 (Windows a lower tier at C0), Q-43 (deprecated macOS `sandbox-exec` accepted with re-check; S3 owns the fallback plan), Q-21 G1-4 (hosted participants sandboxed by default with declared fidelity), Q-7 (HarnessHarness is research input: selective concept port, no code port), Q-27 and Q-40 (closed-product internals: docs-only; paper-level evidence needs corroboration for C0).
- **Method.** Design synthesis over the accepted notes at their anchors, plus primary reads the accepted notes left open: the reference-monitor principles in Anderson's 1972 report (A4 had them only through a tertiary summary, SRC-A4-044), the object-capability model in Miller's thesis, macaroon attenuation, Cedar's decision semantics, and the four agent-security papers the brief names or implies (CaMeL, Fides, Progent, the design-patterns paper). Targeted code reads at pins for rule combination (Codex execpolicy, opencode, Omnigent) and shell decomposition (Codex). The read log with stamps is `docs/planning/work/S3/progress.md`. No subagent tool was offered in this session, so every read is this worker's own. No spike, no paid call, no build.
- **Vocabulary.** A3's glossary (`docs/design/A3_ontology_seed.md` §7.1): *capability* is "an unforgeable, attenuable grant of authority to perform a class of effects on a class of resources", held outside model context; *policy* is declarative rules that `DecisionPoint` evaluates; *decision point* is the single place `DecisionPoint.decide` runs for a run's effects, deterministic, with no model in the decision path. K3's terms: a **requirement** is what one validated call needs (`CapabilityRequirement`). This note adds: a **grant** is one capability held by a run (kind, scope, mode); a **grant set** is a run's whole authority; the **floor** is the set of forbid rules no run-time input can lift; an **enforcement point** is a component that stops an effect the monitor did not permit (the monitor itself, the sandbox profile, the egress proxy, the credential broker, the spawner, the box around a hosted participant).
- **Reading order.** §1 answers the three brief questions and the acceptance criterion in brief. §2 carries findings F1–F18. §3–§6 are the four parts with the CONVENTIONS §3 design body. §7–§10 as listed above, §11 theses and outline obligations; closing sections follow CONVENTIONS §6.
- **Confidentiality.** No proprietary prior-project material was used or available. HarnessHarness enters only through the accepted A3 and A4 notes, whose concept-port verdicts are cited; every adopted concept is re-derived here from a public primary source or a written derivation.

## 1. Summary

1. **"The model proposes, the runtime confers authority", made concrete (brief question 1; §3, §4).**
   - **The chain.** The model proposes a call (data). `tools` validates it and derives its capability requirements from the validated arguments (K3 §3.5, §4.3 stage 6). `authority` holds the run's grants. Its reference monitor matches the requirements against the grants, deterministically and with no model in the path, and records the decision in the same commit group as the effect's intent, before dispatch (K1 INV-2; R2 §3.5). The enforcement points that sit below the monitor (the sandbox profile, the egress proxy, the credential broker, the spawner, the box around a hosted participant) are **compiled from the same grant set**, so what the monitor permits and what the operating system allows cannot disagree, and a grant that no enforcement point can enforce is refused when the run is admitted (F5, F15).
   - **Capability tokens.** At C0 a grant is an entry in a per-run grant table that `authority` alone holds, a capability list in object-capability terms. It is never a value that the model, a tool or a component holds. A permit returns an in-process `Authorization` bound to one effect ordinal and the call's digest, which `ExecHandle` and `EffectGate` can check. Bearer tokens (macaroon-style chained MACs carrying caveats) arrive at C1, and only where authority must cross a process boundary: subagent processes, component hosts, remote approval surfaces and the server (F2, F8).
   - **The policy language.** `heniochos/policy@1` is a data-only document (K7 §5.4) made of a few closed rule forms over closed scope types whose containment is decidable. It takes Cedar's decision semantics: nothing is permitted by default, forbid beats permit, rule order does not matter, and evaluation is deterministic and always terminates (F9). C1 adds conditions, counters and time windows; Cedar's WebAssembly build is the adopt candidate for that engine (an L3 decision).
   - **The decision point.** One `DecisionPoint` per run, reached from twelve enumerated entry paths (§4.3). The algorithm runs floor → budget gate → match per requirement (forbid > ask > permit) → default (ask when an approval channel exists and the approval class allows it, otherwise a typed deny) → class rules → approval routing (§4.4).
2. **The vocabulary (K3 open question 2; §3.3).** `heniochos/capability@2` keeps 13 of K3's 14 kinds unchanged. It makes three changes:
   - `exec.unsandboxed` becomes a companion kind `sandbox.weaken{mode}`, because any sandboxed placement (a command, a browser, an MCP stdio server, a component host, a hosted participant) can need a *named* weaker mode (Q-41);
   - `net.connect` is added for the destination decisions the egress proxy delegates (S1 F21);
   - `budget.extend` is added for K1's ceiling-raising effect.

   That makes 16 kinds. The @1 → @2 mapping is mechanical: `exec.unsandboxed{s}` ≡ `exec{s}` + `sandbox.weaken{mode:'none'}`. Principal-side actions (approving, reading or exporting captured content, changing policy) form a separate C1 vocabulary, and no run can ever hold them (§3.3).
3. **Effect class → capability check (the unit's acceptance; §4.5).** Every class in K3's `heniochos/effect-class@1` maps to the same core check (each requirement matched against the grants) plus one class rule:
   - `pure`: an empty requirement list is permitted without consulting a grant;
   - `observe`: read grants apply, and a re-execution after a crash may reuse the decision while the grants that justified it are unchanged;
   - `idempotent`: write grants apply, and a re-dispatch is re-validated against current policy and the approved digest (P7 REQ-POS-806);
   - `compensable`: the declared compensation's own requirements must also be permitted at decision time, otherwise the call is decided as `irreversible`;
   - `irreversible`, and any unknown class: the decision is single-use and never reused for a re-execution, and an `ask` can be answered only by a principal, never by an automated reviewer.

   The mapping is stated against K3's classes; R3 confirms or restructures them (open question 1).
4. **Research mechanisms by tier (brief question 2; §7).**
   - **C0:** the reference monitor, with Anderson's three conditions (tamper-proof, always invoked, small enough to verify) as acceptance tests (F1); object-capability discipline inside the process (no ambient authority, designation bundled with authority, derived and revocable grants; F2); deny-overrides, default-deny rule semantics in a small own engine (F3, F9); shell decomposition before matching (F4); approval binding and approval classes (F6).
   - **C1:** the full policy language (Cedar WebAssembly as the candidate); attenuable bearer tokens for cross-process delegation (F8); Progent's monotone rule (a narrowing applies at once, a widening needs approval) for self-attenuation (F9); quarantined-child presets that realise the map-reduce and dual-LLM patterns through W1 (F12).
   - **C2, with S5:** Fides-style integrity and confidentiality labels with trusted-action and permitted-flow policies (F11); CaMeL as an optional control strategy on the code-mode substrate (F10). The C0 groundwork is that trust labels are recorded and the decision context carries them, so S5 adds rules without changing the seam (F11; REQ-SEC-239).
   - **Kept out of the monitor:** LLM-generated policies enter only as proposals under the narrowing rule (F9), and a model reviewer is an *approver* that answers asks, never part of the decision function, and only for approval classes that admit automated answers (F6).
5. **Subagents (brief question 3, first half; §5).** A child's grant set is the intersection of the parent's grants with the child's declared request. It also inherits the parent's floor and forbid rules. An omitted grant means none, never "all of the parent's" (P4 F25). Derived grants carry their parent link and are revoked with it (Miller's caretaker, F2). Spawning needs a `spawn` grant whose requirement carries the digest of the child's request. The derivation is recorded in the parent's ledger before the child starts, so it survives a restart. The budget carve stays K1's (K1 §5.5 rule 5; REQ-KRN-115) and travels with the grant. A cross-process token is C1.
6. **Hosted black boxes (brief question 3, second half; §6).** Authority reaches a hosted participant only at its external boundary:
   - the box, whose profile is compiled from the participant's grants;
   - the egress broker, for model calls and other destinations;
   - inbound permission requests, which the adapter maps to requirement kinds for the same monitor to decide;
   - the interrupt-and-kill path.

   At admission, a fidelity-compatibility check refuses any policy that needs pre-execution enforcement for an action the participant's fidelity record grades `observe` or `none` (H1 §5.2; P8 REQ-POS-1001). The participant's own permission system is never counted as the boundary (H1 F25).
7. **Outputs.** 18 findings (F1–F18); REQ-SEC-200 … REQ-SEC-241 (42 ids). Two observation obligations dispositioned: OBS-L1-002 re-owned, because it needs a Windows host, and OBS-H1-003, whose requirement is designed here (REQ-SEC-236) and whose live measurement is carried. Three new obligations. Nine new sources. No operator ruling is required. The one posture choice that looks like one (whether sandboxed commands run without asking in the default preset) is a mode decision that S7 owns within Q-41 (§8; open question 3).

---

## 2. Evidence findings

Findings that rest on accepted notes cite the finding that read the code or ran the measurement. Findings that rest on this unit's own reads cite pinned lines or the fetched primary sources. Retrieved windows for pinned and note reads are bracketed by WIP heartbeats (Q-30); web fetches carry their own stamps.

### F1 — Anderson's reference monitor validates every reference against the subject's authorisations, and its mechanism must be tamper-proof, always invoked and small enough to verify

**Claim:** The 1972 planning study defines the reference monitor as the function that validates all references made by programs in execution against those authorised for the subject, including whether the reference is the right kind (read, or read and write). It requires the reference validation mechanism to be tamper-proof, always invoked, and small enough to be analysed and tested for correctness.
**Status:** VERIFIED
**Evidence class:** paper
**Evidence:**
- Anderson, ESD-TR-73-51 Vol. II, p. 16 (txt L970-L988): "The function of the reference monitor is to validate all references (to programs, data, peripherals, etc.) made by programs in execution against those authorized for the subject (user, etc.)", "also to assure that the reference is the right kind (i.e., read, or read and write, etc.)"; principles "A) The reference validation mechanism must be tamper proof. B) … must always be invoked. C) … must be small enough to be subject to analysis and tests to assure that it is correct"; "The continuous invocation … must be applied to all programs including the operating system itself."
- A4 §2.1 row P-05 ports exactly this concept ("one deterministic decision point for every proposed effect: no model call on the decision path; decision recorded before commit; `unknown` risk ⇒ treated as irreversible; children receive authority only by delegation") as a minimal C0 capability check, with the policy language and information-flow control deferred, and A4 O-07 rejects a label lattice on the C0 decision path. A4 re-derived it through a tertiary summary (SRC-A4-044); this read is the primary source.
- A3 glossary: the decision point is "deterministic code, no model in the decision path"; A3 F5 puts the decision outside the harness.
**Retrieved:** 2026-10-22T23:11:40Z (fetch); notes 2026-10-22T23:05:13Z–23:07:17Z
**Counter-evidence:** Anderson's mechanism is hardware plus an operating-system kernel. A monitor inside a Node process is tamper-proof only against the run's *untrusted* actors (the model, sandboxed processes, hosted participants, third-party components placed out of process). It is not tamper-proof against trusted in-process code (K7 F8: in-process code is the run's trusted computing base) or against the local user (R2 §7.6 threat model). The OS sandbox, not the monitor, is the boundary for untrusted code, and the monitor's guarantees are stated for that threat model only.
**Implication for the spec:** The three conditions become checkable acceptance properties of `authority` (§4.1): the policy and grant table are outside every model-editable and sandbox-writable surface; every effect path in §4.3 reaches the monitor, checked mechanically on the ledger; the decision function is a pure, total function over closed vocabularies with an exhaustive fixture table. REQ-SEC-200 to REQ-SEC-203.
**Outline delta:** EXTENDS OL-031 (says what "enforced" means for authority, not only for the sandbox); CONFIRMS Q-7 (concept port re-derived from a public primary source).

### F2 — The object-capability model gives Heniochos four usable rules: no ambient authority, designation bundled with permission, attenuation by interposition, and revocation by caretakers and membranes

**Claim:** In the object-capability model, access is obtained only by introduction from a holder ("only connectivity begets connectivity"). Authority is attenuated by interposing an access abstraction that forwards some requests. Revocation is a caretaker that forwards only while a gate is enabled. A membrane wraps every capability that passes through it in either direction, so it stays interposed and revokes as a unit. Designating a resource by an ambient name forces the callee to hold broad authority, whereas passing the resolved resource bounds it.
**Status:** VERIFIED
**Evidence class:** paper
**Evidence:** Miller 2006 (txt line numbers in the fetch log's conversion):
- §2.2 (L634-L646): "Alice attenuates Bob's authority to Carol by interposing an access abstraction … objects which forward some messages from Bob to Carol, where Alice controls this message-forwarding behavior."
- §9.2.4–§9.2.5 (L2714-L2756): Bob can come to refer to Carol only through an Alice that refers to both and decides to share; "only connectivity begets connectivity—all access must derive from previous access".
- §9.3 (L2758-L2790): capabilities "provide only unconditional, full, perpetual access", so revocation is built by a caretaker that forwards "only if enabled's current value is true", disabled through a separate gate.
- Figure 9.3 (L2901-L2908): a membrane "additionally wraps each capability (non-data reference) passing in either direction in a caretaker, where all these caretakers revoke together … the membrane remains interposed".
- §3 (L925-L956): `cp foo.txt bar.txt` must hold "all of your authority to the file system" because it receives names, while `cat < foo.txt > bar.txt` receives open descriptors and needs only those two rights. L1054-L1057: capabilities "bundle designation with permission", and the confused deputy shows why the two must not be separated.
**Retrieved:** 2026-10-22T23:11:39Z (fetch)
**Counter-evidence:** JavaScript gives every module ambient authority (`node:fs`, `process`, globals), so object-capability discipline inside a Node process is a design rule, not an enforced boundary: a trusted in-process component can reach around it. Hardened JavaScript (SES, lockdown and compartments) would enforce it inside one realm, but it was not read here and is not a dependency of any accepted note. Hence the split: the OS sandbox confines untrusted code, and capability discipline governs how trusted parts are composed and makes "always invoked" checkable (F1).
**Implication for the spec:**
- Parts receive only the seams injected into them (K7 §3.9 already says "capability-style object passing").
- Tools receive resolved resources (an `ExecHandle` bound to granted roots), never an ambient namespace.
- A grant names a resource together with its rights.
- Child grants are derived through an interposed record with a parent link, and revoking a parent revokes its derivations.
- The box and egress broker around a hosted participant, and the host protocol around a component host, act as membranes.

§3.5, §5; REQ-SEC-205, REQ-SEC-206, REQ-SEC-224 to REQ-SEC-227.
**Outline delta:** EXTENDS meta-plan §5 row 9 (names the capability discipline the minimal checks follow).

### F3 — Incumbents combine permission rules three different ways, and the safe properties are deny-overrides, an order-independent result and no default permit; several shipped defaults violate one of them

**Claim:** The codebases and documents read show three ways of combining permission rules:
- **Most-restrictive-wins:** Codex execpolicy takes the maximum of `allow < prompt < forbidden` over every matched rule, and aggregates compound commands the same way.
- **Last-match-wins with a default `ask`:** opencode, where a plugin hook may still change the computed effect of a request that no configured rule denied.
- **Sequential policies with DENY short-circuit:** Omnigent's runner holds ASK and allows when no policy objects.

Cedar proves the properties a monitor needs: deny by default, forbid trumps permit, order-independence, determinism and termination. Several shipped defaults allow when nothing matched: cline's SDK, the AI SDK's OPA adapter and Deep Agents' path rules.
**Status:** VERIFIED
**Evidence class:** inspected-code; paper; inspected-code (via notes)
**Evidence:**
- Codex: `openai/codex@c465563aa962:codex-rs/execpolicy/src/decision.rs#L7-L16` (`Allow`, `Prompt` "rejected outright when running with `approval_policy=\"never\"`", `Forbidden`, declared in that order and derived `Ord`); `openai/codex@c465563aa962:codex-rs/execpolicy/src/policy.rs#L402-L405` (`matched_rules.iter().map(RuleMatch::decision).max()`); `openai/codex@c465563aa962:codex-rs/execpolicy/src/policy.rs#L265-L288` (`check_multiple` flattens the matches of every command, then takes the same maximum).
- opencode: `anomalyco/opencode@d898c048ae85:packages/core/src/permission.ts#L87-L97` (`findLast` over the merged rulesets, default `effect: "ask"`); `anomalyco/opencode@d898c048ae85:packages/core/src/permission.ts#L19` (a missing agent ruleset denies everything); `anomalyco/opencode@d898c048ae85:packages/core/src/permission.ts#L165-L189` (configured denies checked before saved approvals; the `permission.evaluate` hook's returned effect becomes the result for every request that was not denied).
- Omnigent: `omnigent-ai/omnigent@efabd5cb2894:omnigent/runner/policy.py#L430-L456` (a raising policy is a DENY; DENY returns at once) and `omnigent-ai/omnigent@efabd5cb2894:omnigent/runner/policy.py#L457-L477` (data transforms chain into the next policy's input; the first ASK is held; with no verdict the result is ALLOW).
- Cedar (txt L190-L191, L306-L313, L541-L544): "Policies have no side effects, and decisions are indifferent to the order that policies are considered"; "Cedar policies never authorize an action by default"; "forbid policies always override permit policies"; "the authorizer is deterministic: It is guaranteed to terminate"; forbid-trumps-permit, default deny and explicit allow proved in Lean.
- Defaults that allow: P11 F11 (cline's SDK auto-approves any tool without an explicit policy, and the CLI default is auto-approve); P7 F16 (AI SDK OPA adapter: no matching rule is `not-applicable`, treated as allow); P5 F23 (Deep Agents path rules: first match, allow when nothing matches); P6 F28 (Claude Agent SDK: a published six-step order in which deny always wins, docs-only).
**Retrieved:** code 2026-10-22T23:13:55Z–23:15:03Z; Cedar 2026-10-22T23:10:34Z; notes 2026-10-22T23:13:02Z–23:13:55Z
**Counter-evidence:** Last-match-wins lets a later, more specific rule override an earlier general one, which some authors find natural ("deny `~/**`, but allow `~/proj/**`"). Under deny-overrides the same intent is written as a narrower forbid, `~/** except ~/proj/**`, so scope types need an explicit exclusion form (§3.4). Omnigent's data transforms are a feature (redaction before a call); in a monitor they would make the approved preview differ from what executes (P7 F4), so a transform must re-enter the pipeline as a new proposal.
**Implication for the spec:** The monitor combines per requirement and across requirements with forbid > ask > permit. The result does not depend on rule order. With nothing matching it asks when a channel exists and denies otherwise. An extension hook may only narrow (turn a permit into an ask or a deny, or an ask into a deny), and a policy never rewrites a call. §4.4; REQ-SEC-210 to REQ-SEC-212.
**Outline delta:** EXTENDS meta-plan §5 row 9; CONFIRMS P11 REQ-POS-1303 and P7 REQ-POS-806 (a backend with no matching rule denies).

### F4 — A shell command can be matched against prefix rules only after it has been decomposed into plain word-only commands; anything the parser cannot prove plain is opaque

**Claim:** Codex parses a `bash -lc` script with tree-sitter and returns per-command argv only when every command is word-only and joined by `&&`, `||`, `;` or `|`. Any parenthesis, redirection, substitution or control flow returns nothing, and its looser literal extractor "must not be used to prove that a command is safe". Zed disables allow patterns for unparseable input, and opencode authorises each parsed sub-command separately. The rule this supports: prefix allow rules match only decomposed commands, every one of which must match, and an opaque script matches only a grant for opaque execution inside the sandbox.
**Status:** VERIFIED
**Evidence class:** inspected-code; inspected-code (via notes)
**Evidence:** `openai/codex@c465563aa962:codex-rs/shell-command/src/bash.rs#L22-L29` (word-only sequences "joined only by the safe logical/pipe/sequencing operators"; otherwise `None`); `openai/codex@c465563aa962:codex-rs/shell-command/src/bash.rs#L129-L136` (literal extraction "is suitable for identifying dangerous literal commands, but must not be used to prove that a command is safe"); `openai/codex@c465563aa962:codex-rs/execpolicy/src/rule.rs#L37-L60` (prefix patterns keyed by the first token, with alternatives per position); P8 F44 (Zed parses terminal input into sub-commands so that `^ls` does not admit `ls && rm -rf /`, and unparseable input disables allow patterns); P4 F7 (opencode asserts one resource per parsed sub-command and re-checks the working directory after approval); K3 §6.4 and AC-K3-15 (the `shell` classifier lowers only allowlisted read-only argv forms); P11 F12 (cline's plan-mode hook blocks file-editing commands by an admittedly incomplete blacklist).
**Retrieved:** code 2026-10-22T23:13:55Z–23:15:03Z; notes 2026-10-22T23:05:57Z–23:13:55Z
**Counter-evidence:** Even a word-only `argv` can surprise: aliases and functions from start-up files, `PATH` manipulation, `env` or `xargs` wrappers and interpreters (`python -c`, `node -e`) run arbitrary code behind an innocuous first token. Prefix grants on argv are therefore a convenience for deciding when to ask, never a boundary; the sandbox profile is the boundary for anything `exec` runs. Which shell parser Heniochos uses in TypeScript (tree-sitter-bash through WebAssembly, or a pure-TS parser) is an L3 dependency choice and its cost is unmeasured (OBS-S3-002).
**Implication for the spec:** The `exec` scope carries `commands: Argv[] | 'opaque'`. Prefix rules use Codex's token form and match only decomposed commands; a forbid rule may also fire on literal words extracted from an opaque script, because a denial needs no proof of safety. Interpreter and wrapper first tokens are never prefix-allowable without an explicit grant naming them. §4.6; REQ-SEC-213, REQ-SEC-214.
**Outline delta:** EXTENDS K3 §9.5 ("S3 owns the syntax-aware shell permissioning that consumes `exec.argv`").

### F5 — A permission that no enforcement point enforces silently widens authority, so grants must compile into enforcement and unenforceable grants must be refused at configuration

**Claim:** The audits found declared authority that nothing enforced, in four variants:
- Cloudflare's per-host extension network lists are "a declaration of intent", and any non-empty list inherits the Worker's full network.
- srt's library leaves the network open when `allowedDomains` is absent, and returns the command unwrapped when no rule is configured.
- A DeepSeek Harness component's declared dependencies are bypassed by `ctx.get`.
- Read rules are unenforceable for shell commands on backends whose reads are open by default.

Deep Agents is the one library that refuses, at construction, a path-permission configuration it cannot police, and that refusal has a factory bypass.
**Status:** VERIFIED (by the cited findings)
**Evidence class:** inspected-code (via notes); derivation
**Evidence:** P7 F5 (CONTRADICTED blog against code: extension network lists not enforced); S1 F2 and FND-S1-001 (srt defaults); P2 F24 and FND-P2-011 (declared dependencies are not authority); S1 §9 matrix and P4 F14 (srt, Kilo and Qwen leave reads open, apart from configured deny-lists); P5 F23 (Deep Agents' construction-time refusal and its factory bypass); K3 F3 (declared-but-unenforced grants are a known failure). Derivation: a grant is only as strong as the weakest enforcement point on the path the effect actually takes. A typed `read` tool goes through the monitor and then `ExecHandle.readFile` inside the sandbox; `cat ~/.ssh/id_ed25519` in a permitted shell goes through the monitor only as `exec`, and then through the sandbox profile alone. A read-deny for `~/.ssh` therefore holds only if the compiled profile denies that read too.
**Retrieved:** 2026-10-22T23:07:17Z–23:13:55Z
**Counter-evidence:** Compiling every deny into the OS profile is not always possible: Landlock cannot express host names (S1 F17), and some backends cannot deny reads below a writable root. The compiler must then refuse the combination or record the deny as monitor-only *and* remove the competing grant (for example `exec` with opaque commands). It may never keep both silently.
**Implication for the spec:** Admission compiles the grant set into three artifacts: the monitor's rule table, the sandbox profile handed to `ExecHandle`, and the egress policy handed to the proxy. It runs an enforceability check: for every forbid scope and every scope bound, each kind that could reach that resource on another path must be enforced there as well, or the run is refused with a typed issue naming the pair. An absent field compiles to the deny value. §4.8; REQ-SEC-215, REQ-SEC-216.
**Outline delta:** EXTENDS OL-040 and OL-031 (default-on safety needs declared and enforced authority to coincide); CONFIRMS P5 REQ-POS-518.

### F6 — Approvals are safe only when bound to the recorded call, classed by who may answer, re-validated before execution and durable as effect states; automated reviewers belong outside the monitor

**Claim:** The strongest mechanisms read are:
- binding an approval to a recorded request id (MAF), with unanswered requests rejected (.NET);
- re-validating an approved call before execution and refusing any change to it (AI SDK, where signing is opt-in);
- durable pending approvals with the authoritative arguments stored beside them (Cloudflare);
- an approval class that only an interactive principal can satisfy, enforced server-side (Kilo, for sandbox escalation);
- strictly widening per-call escalations that fail closed without an approver (DeepSeek Harness).

Automated reviewers ship in both directions. Pydantic's may only approve. Qwen's classifier blocks, fails closed and escalates after repeated denials. K1 found a conflict between durable approvals and rejection on resume.
**Status:** VERIFIED (by the cited findings)
**Evidence class:** inspected-code (via notes); derivation
**Evidence:** P5 F29 and REQ-POS-519, REQ-POS-520; P7 F16 and REQ-POS-806; P7 F4 and REQ-POS-805 (previews of about 2 KB against up to 1 MB executed); P4 F16 and REQ-POS-412 (the `interactive` flag is client-asserted, so not attested presence); P2 F8; P5 F9 (reviewer "never denies a call"; "a filter, not a security boundary"); P4 F21 (two-stage classifier, fail-closed, denial caps); S1 REQ-SEC-112 (unsandboxed runs need a one-shot approval no auto-approval can grant); K1 §6.3 row 21 and FND-K1-017.
**Retrieved:** 2026-10-22T23:07:17Z–23:13:55Z
**Counter-evidence:** Re-validating before execution can reject an approval the principal gave in good faith, because policy changed in between (a revocation, an expiry). That is the intended direction, since a revocation must win. The reviewer question has no single precedent. A reviewer that only approves widens; one that only denies narrows but costs utility. Neither belongs in the deterministic monitor (A3 glossary).
**Implication for the spec:**
- An `ask` creates a durable pending-approval effect state carrying the effect ordinal, the call digest, the requirement digest, a preview reference that is never a truncation of what executes, an approval class and a deadline.
- An answer counts only when it is bound to that approval id and digest.
- Before dispatch the monitor re-evaluates current grants. A permit then holds only if the call digest is unchanged and the grants still allow it.
- An expired deadline is the typed default deny, observed live or at resume.
- Approvers (humans, policies, automated reviewers) are inputs to the monitor, recorded with their kind. Each approval class names which approver kinds may answer it. Denials are always admissible; automated approvals are admissible only for classes that allow them.

§4.7; REQ-SEC-217 to REQ-SEC-221. S7 owns channels, deadlines and UX.
**Outline delta:** EXTENDS OL-054 (approval authority as Run-plane state resolved by Authority); routes the authority half of FND-K1-017.

### F7 — Child attenuation is implementable and partly shipped, but no incumbent combines intersection, omitted-means-none, durable derivation and budget slicing

**Claim:** Kilo's Task subagents merge the parent session's deny rules and restrictions into the child and inherit the sandbox by intersection. Its Agent Manager propagates the sandbox policy to children through a single-use, expiring, in-memory token and nothing else. opencode V2 does not attenuate. Gemini CLI gives a subagent with omitted tools every parent tool, contradicting its docs. Hermes narrows its review fork with an in-process dispatch whitelist. The AI SDK's subagents get no approvals and no budget propagation. None slices a budget.
**Status:** VERIFIED (by the cited findings)
**Evidence class:** inspected-code (via notes)
**Evidence:** P4r1 F17 (inheritance token: single use per task, 24-hour expiry, in-process map, lost on restart; `SandboxPolicy.inherit` intersects writable paths and hosts and lets deny dominate; `.env` copied into worktrees); P4r1 F18 (Task subagents: parent deny rules plus primary-only tool denies plus calling-agent restrictions; no budget) and REQ-POS-716, REQ-POS-717; P4 F25 and REQ-POS-416 (omitted `tools` grants all parent tools; CONTRADICTED against the docs); P9 F2 (whitelist enforced in-process, widenable by `extra_tools`); P7 F23 (AI SDK subagents: isolated context, no approvals, no budget); K1 INV-7 and REQ-KRN-115; A3 §5.2 `Spawner.spawn(child, attenuate: { capabilities, budget })`.
**Retrieved:** 2026-10-22T23:07:17Z–23:13:55Z
**Counter-evidence:** Intersection can starve a child that legitimately needs a scope the parent holds only as `ask`. The design lets the child inherit the `ask` grant and route its approvals to the parent's channel, rather than forcing the parent to pre-approve (§5.2). A shared backend process, as in Kilo, makes attenuation an in-process rule that a compromised child could bypass. This is why child runs that execute untrusted work are processes under their own sandbox profile (W1).
**Implication for the spec:** §5: child grants = attenuate(parent grants, child request), with the parent's floor and forbids inherited, omitted meaning none, a parent link per derived grant, the derivation recorded in the parent's ledger before the child starts, the budget carve travelling with it, and revocation cascading. REQ-SEC-224 to REQ-SEC-228.
**Outline delta:** EXTENDS meta-plan §5 row 22 (W1 attenuation semantics); CONFIRMS P2 REQ-POS-216 as implementable.

### F8 — Macaroons show how a bearer credential can be attenuated by its holder and still verified by its issuer, which is what cross-process delegation needs and in-process delegation does not

**Claim:** Macaroons embed caveats that "attenuate and contextually confine when, where, by who, and for what purpose" a service authorises requests. A holder derives a strictly attenuated macaroon by adding caveats and replacing the signature through a chained MAC, and the target service verifies the whole chain with its root key.
**Status:** VERIFIED
**Evidence class:** paper
**Evidence:** Birgisson et al., NDSS 2014: abstract (txt L9-L30, the quoted phrase at L23-L24); §II (right column, txt L254-L269): "This construction makes it particularly simple to delegate and attenuate authorization credentials, since the chain of HMAC signatures establishes shared keys between the target service and the bearers of successive, derived macaroons", with a macaroon "derived as a strict attenuation of another, more permissive macaroon … by adding caveats".
**Retrieved:** 2026-10-22T23:12:29Z (fetch)
**Counter-evidence:** Bearer credentials can be copied: a single-use or revocable grant still needs the issuer to keep state (a use counter, a revocation list), so verification cannot be purely offline. Biscuit (public-key tokens with Datalog caveats) is an alternative that was not read. At C0 every grant lives in the process that holds the ledger, so a token would add only attack surface.
**Implication for the spec:** C0 keeps grants in a per-run table, a capability list, and hands out only in-process `Authorization` objects. C1 adds `heniochos/grant-token@1`, a macaroon-style token that carries a grant id, first-party caveats (scope narrowing, expiry, use count, holder run) and a chained MAC under a per-run root key held by S4's keystore. It is used where authority crosses a process: W1 child processes, component hosts, remote approval surfaces, the server. Verification also checks the ledger for revocation and use counts. REQ-SEC-229.
**Outline delta:** EXTENDS P4r1 REQ-POS-716 (the child token, made attenuable and durable).

### F9 — Policy-language options: Cedar gives proven decision semantics and a WebAssembly build, Progent gives argument-level rules and a monotone update rule, and the rule forms Heniochos needs at C0 are small

**Claim:** Each option read contributes something different:
- **Cedar:** default deny, forbid-trumps-permit, order independence, determinism and a sound validator, all proved, and an Apache-2.0 WebAssembly package of about 13 MB.
- **Progent:** allow and forbid rules over tool names and argument conditions (comparisons, membership, regular-expression match), forbid evaluated before allow, and a fallback action. A policy update is applied automatically when an SMT check shows it narrows, and needs approval when it widens ("monotonic confinement").
- **Codex execpolicy:** prefix rules deciding `allow`, `prompt` or `forbidden`.
- **Omnigent:** phases with ALLOW, ASK and DENY.

Heniochos's C0 needs only closed rule forms over K3's scope types.
**Status:** VERIFIED (sources); the C0 scoping is a derivation
**Evidence class:** paper; official-docs (registry metadata); inspected-code; derivation
**Evidence:**
- Cedar: txt L186-L192 and L541-L545 as in F3, plus "a policy validator … that ensures policy evaluation will never error on a type mismatch" (L192). `npm view @cedar-policy/cedar-wasm` (2026-10-22T23:13:08Z–23:13:14Z): Apache-2.0; 4.13.0 published 2026-09-15 (13,070,753 bytes unpacked); 4.14.0 published 2026-10-19, inside Q-6's 7-day floor at that stamp.
- Progent: abstract (txt L94-L105, update rule at L102); §4.1 grammar (txt L298-L355: `allow | forbid` rules on a tool `when` a conjunction of argument conditions, `fallback` of terminate, ask the user, or return a message); §4.2 runtime (txt L356-L375: forbid rules sorted before allow rules, then `fdefault`); defence scope (txt L292: cannot stop attacks "that operate within the least privilege" of the task).
- Codex: F3 and F4 citations. Omnigent: P8 F4 and the F3 citation.
**Retrieved:** papers 2026-10-22T23:10:33Z–23:10:34Z; registry 2026-10-22T23:13:08Z–23:13:14Z; code 2026-10-22T23:13:55Z–23:15:03Z
**Counter-evidence:** Cedar's model (principal, action, resource, context over an entity hierarchy) fits multi-principal server authorisation well, but its fit to per-call requirement scopes (path globs, argv prefixes, host:port sets) was not tested. A 13 MB WebAssembly engine on every C0 path also weighs against T10. Progent generates and updates policies with an LLM. Heniochos keeps that out of the monitor (A3 glossary) and takes only the monotone update rule. Containment checks over regular expressions are not generally cheap, which is why regex conditions are a C1 form that can be attenuated only to literals.
**Implication for the spec:** At C0, a small own engine over closed rule forms with Cedar's semantics (§3.6). At C1, conditions, counters and time windows, with Cedar's WebAssembly build as the adopt candidate behind the same `DecisionPoint` (L3 review, X3 ADR). Mid-run grant changes follow Progent's rule: a narrowing applies at once and a widening is an `ask`. REQ-SEC-207, REQ-SEC-208, REQ-SEC-222.
**Outline delta:** CONFIRMS meta-plan §5 row 9 ("minimal capability checks + approvals" C0, "full policy language" C1).

### F10 — CaMeL secures tool use by separating a privileged planner from a quarantined parser and checking value-level capabilities in an interpreter; its costs place it in a later tier

**Claim:** CaMeL has four pieces:
- a privileged LLM that writes code from the trusted query and never sees tool outputs;
- a quarantined LLM with no tools that parses untrusted data into a schema;
- capabilities as tags on every value, recording provenance and allowed readers;
- policies, written as Python functions, that the interpreter checks before each tool call.

It solved 77 % of AgentDojo tasks with provable security, against 84 % undefended. It costs 2.82× the input and 2.73× the output tokens at the median. The authors acknowledge side channels, a policy-authoring burden, de-classification fatigue, and the need for every tool to take part in capability propagation.
**Status:** VERIFIED
**Evidence class:** paper
**Evidence:** arXiv 2503.18813v2 (txt line numbers per the fetch log):
- Abstract (L103): "solving 77% of tasks with provable security (compared to 84% with an undefended system)".
- §5 (L182-L199): components.
- §5.1 (L200-L208): "the P-LLM only interacts with the user query and not the data returned by tools".
- §5.2 (L209-L212): policies return Allowed or Denied with a reason and are "defined by the CaMeL engine".
- §5.3 (L213-L215): capabilities tag "data provenance and a set of allowed readers".
- §5.4 (L226): policies applied before executing a tool; "In a real-world application, executions that violate security policies will not be blocked, but they will require user confirmation".
- §6.5 (L363-L369): token overheads.
- §7 (L370-L392): side channels, with STRICT mode as a mitigation.
- §9.1 (L394-L398): "capability-based systems ideally require full participation from the entire ecosystem".
- §9.2–§9.3 (L399-L404): user fatigue; "CaMeL suffers from users needing to codify and specify security policies and maintain them".
**Retrieved:** 2026-10-22T23:09:16Z (fetch)
**Counter-evidence:** The benchmark is AgentDojo (email, banking, travel, Slack), not coding. A coding agent's control flow depends on what it reads (test output decides the next edit), which is the "data flow becomes control flow" case the paper discusses in §6.4. The utility cost for coding is therefore likely higher and is unmeasured.
**Implication for the spec:** CaMeL is a C2 research mechanism, owned by S5. Its substrate exists in Heniochos at C1: K1's `code-mode` strategy and K3's isolate, whose nested calls already pass the monitor one by one (K3 §8.4). What CaMeL adds is value-level provenance inside the interpreter, which QuickJS does not track. C0 takes two things from it: the monitor checks before every tool execution, and tools label their outputs (K3 `outputTrust`) so provenance exists on the record. §7.
**Outline delta:** EXTENDS meta-plan §5 row 33 (S5: what "blocking" IFC would cost).

### F11 — Fides shows that label-based policies stop every AgentDojo injection deterministically, at a utility cost that hiding and constrained inspection reduce but do not remove

**Claim:** Fides labels every value with confidentiality (a readers lattice) and integrity (trusted or untrusted). It enforces two policies over the labels: *trusted action* (a consequential tool runs only from a context with no untrusted data) and *permitted flow* (egressed data must be readable by every recipient). It hides results that would raise the context label in variables, and inspects them through a quarantined LLM with typed outputs, whose capacity (bool < enum < string) enters the label.
- **Security:** with policy checks it allowed 1 successful injection (0 after excluding two tasks it does not treat as attacks) with gpt-4o, against 156 or more for the unchecked basic planner.
- **Utility:** policy checks cut the basic planner's completion by up to 40 % and Fides's by up to 24.5 % on reasoning models.
- **Scope:** text-to-text attacks are out of reach, because policies apply only to tool calls.
**Status:** VERIFIED
**Evidence class:** paper
**Evidence:** arXiv 2505.23643v2:
- Abstract (txt L106-L109) and contribution bullets (L144-L150).
- §4.1 (L312-L347): lattices; "In the absence of labels or hints one can resort to safe defaults, e.g., labelling all external data as untrusted" (L336); MCP annotations "too coarse-grained and might not be reliable" (L347).
- §4.3 (L410-L441): P-T (L418) and P-F (L422).
- §5 (L487-L524): selective hiding and constrained inspection.
- §8.1 (L648-L689): table rows "Basic 163 (156)" and "Fides⋆ 1 (0)"; text-to-text attacks not stopped (L686).
- §8.2 (L699): the utility drops.
**Retrieved:** 2026-10-22T23:09:17Z (fetch)
**Counter-evidence:** The results are AgentDojo-only and model-dependent: non-reasoning models used `query_llm` worse. Labels must come from trusted tool wrappers, and in a coding workspace most content (repository files, dependency sources, web pages, test output) is untrusted or of mixed provenance, so the context would be tainted almost immediately. A coding agent run under P-T would therefore ask or deny nearly every consequential action. That is a derivation, not a measurement (F16).
**Implication for the spec:** Label-based blocking is C2 (S5; meta-plan §5 row 33). The C0 groundwork costs little and fixes the seam:
- every tool result carries a trust label (K3 `outputTrust`; R2 `labels` bitset);
- the monitor's `DecisionContext` carries the run's integrity facts (whether untrusted content has entered the context since the last trusted principal input), recorded on each decision but not enforced;
- S5 can then add P-T- and P-F-style rules as policy forms without changing `DecisionPoint`.

REQ-SEC-239.
**Outline delta:** EXTENDS meta-plan §5 row 33 and OL-031 (what S5 can build on).

### F12 — The design-patterns paper concludes that general-purpose agents cannot yet be secured by design, and its coding-agent case loses most utility under every provable pattern

**Claim:** The paper's six patterns all share one rule: once an agent has ingested untrusted input, that input must not be able to trigger consequential actions. The patterns are action-selector, plan-then-execute, LLM map-reduce, dual LLM, code-then-execute and context-minimisation. For a software-engineering agent:
- user confirmation is "impractical and burdensome" and stealthily bypassable;
- action-sandboxing to trusted sources "significantly" limits usability;
- the safest design (a dual LLM with strict formatting) reduces the agent to API descriptions.

The authors recommend sandboxing and confirmation as baseline practice for every agent, and say that "securing general-purpose agents remains out of reach with current capabilities".
**Status:** VERIFIED
**Evidence class:** paper
**Evidence:** arXiv 2506.08837v3: abstract (txt L142); guiding principle (L179); best practices (L184); the six patterns (L185-L240); §4.10 Software Engineering Agent (L651-L680, utility of the dual-LLM design at L680); conclusions (L685).
**Retrieved:** 2026-10-22T23:10:33Z (fetch)
**Counter-evidence:** The paper's case studies are design analyses, not measurements. Application-specific compositions (a research agent that only reads, a triage bot) can adopt a pattern at small cost, and those are the compositions where it belongs.
**Implication for the spec:** The C0 reference coding agent does not claim injection resistance. It claims *bounded impact*: sandbox confinement, egress denied by default, the floor, and approvals at boundary crossings (F16). The patterns become composable presets for other compositions:
- quarantined children for map-reduce (W1, C1);
- plan-then-execute as K1's `plan-execute` strategy declaring its grants up front, a self-attenuation that the monotone rule applies without approval (§5.4).

**Outline delta:** CONFIRMS meta-plan §5 row 33 (S5 at C2 "or earlier if feasible": feasible only for narrow compositions).

### F13 — Authority reaches a hosted black box only through its box, its egress broker and its own permission requests; measured fidelity differs per participant and by approval mode

**Claim:**
- **The box.** A uid-1000 plus Landlock box confined both first-class participants. The egress broker held the real credential.
- **Permission requests.** Every side-effecting call of hosted Claude reached the host decision point, and a deny blocked it: 15/15 over the SDK and 15/15 over ACP. Codex's approval server requests reached the host only under `approvalPolicy: 'untrusted'`, with 3/3 blocked; under `on-request` with an external sandbox it asked nothing.
- **Settings.** Workspace settings could narrow Claude's authority but not widen it.
- **Interrupts.** A Codex interrupt left an approved running command alive in 3/3 runs.
- **Credential paths.** Host token files were present but unreadable to the boxed participant (EACCES).
- **Other incumbents.** Meta-harnesses that host the same participants mostly hand over the vendor's own bypass switches.
**Status:** VERIFIED (by the cited measured and inspected findings)
**Evidence class:** measured-spike (via H1); inspected-code (via notes)
**Evidence:**
- H1: F1 (box); F2 (decision routing and deny); F3 (settings narrow only); F4 and FND-H1-026 (ambient credential paths present but unreadable); F15 (Codex approval policies, interrupt leaves the command, `on-request` asks nothing); F21 (seven operations plus the box); F22 (the broker is the only pre-call gate on a black box); F25 (`codex-acp` maps reject to `cancel`, fails closed; Codex's own sandbox reads outside the workspace without the box); §5.2 (GR-1 to GR-18 graded per participant); §3.9 (eight authority obligations).
- P8 F6 (Omnigent: pre-tool hooks fail closed, post-tool hooks only advise, launch is not gateable) and F21 (OpenHands `ACPAgent` approves the first offered option).
- P11 F17 (goose runs hosted Claude Code and Codex in bypass modes by default).
**Retrieved:** 2026-10-22T23:07:46Z (notes); measurement stamps as in H1
**Counter-evidence:** All measured cells ran the cheapest model tier on a toy task. Whether a stronger model routes around a deny (other tools, MCP tools, subagents) is unmeasured (OBS-H1-001). Everything a participant does inside its own process (sub-agents, plugins, hooks) is outside the host's decision point, and the box is the only control over it (H1 §3.9 rule 7).
**Implication for the spec:** §6 adds four rules:
- the participant's grants compile into its box profile and broker policy;
- adapters map foreign permission requests onto requirement kinds;
- admission checks the policy against the fidelity record;
- after an interrupt, the host stops every remaining participant process and the monitor treats approved in-flight effects as unknown until the box confirms they stopped.

REQ-SEC-230 to REQ-SEC-237.
**Outline delta:** CONFIRMS OL-033 for policy (H1); EXTENDS it with the external-boundary rules S3 owns.

### F14 — Derivation: each K3 effect class maps to the same requirement-against-grant check plus one class rule about re-execution, compensation or who may answer

**Claim:** The five classes in `heniochos/effect-class@1` differ in what the runtime may do when it does not know whether a call ran (K3 §3.4). The authority question differs along the same line: may a decision be reused for a re-execution, must a second effect (the compensation) also be authorised, and who may answer an `ask`. One table therefore covers all classes, with no class needing a separate checker.
**Status:** VERIFIED (as a derivation over K3 §3.4–§3.5, F2–F3 and R3's open question)
**Evidence class:** derivation
**Evidence:** The argument:
1. **Requirements.** Every call's requirements come from validated arguments, and they are empty only for `pure` tools (K3 §3.5 rule 2). The core check is the same for every class.
2. **`pure`.** A `pure` call with no requirements touches nothing outside its inputs, so no grant can be relevant. Permitting it without a lookup loses nothing, but the permit is still recorded (K1 INV-2). A `pure` call *with* requirements (code-mode `exec` needs `code.exec`) is checked like any other.
3. **`observe`.** R3 may re-execute an `observe` call after a crash and serve its recorded result on replay (K3 §3.4). Re-execution re-reads the world, so the decision may be reused only if the grants that justified it are still in force, which needs a cheap grant-version check.
4. **`idempotent`.** Repeating an `idempotent` call leaves the same state, but the state it writes may have become forbidden in between. A re-dispatch therefore re-evaluates current policy and compares the call digest (P7 REQ-POS-806).
5. **`compensable`.** A `compensable` call is safe only if its compensation can run. If the compensation's requirements are not permitted when the call is decided, the runtime could end up unable to undo it. The call must then be decided as `irreversible`.
6. **`irreversible`.** An `irreversible` call can never be re-executed (K3 §3.4). A decision about it is single-use, and its approval cannot come from an approver that is not accountable for an unrecoverable action.
7. **Unknown class.** A class the monitor does not know is decided as `irreversible` (K3 §3.4 rule 4; A4 REQ-SCOPE-322).
**Retrieved:** derivation written 2026-10-22T23:26:02Z–23:28:17Z (heartbeat window)
**Counter-evidence:** R3 has not run. If R3 folds `observe` into `pure` with a replay flag (K3 open question 1), rows 2 and 3 merge, with no loss, because the reuse rule keys on "re-executes against the world", which the flag carries. Whether compensation availability should *lower* the class is R3's: this note only refuses to treat a call as compensable when its compensation is not authorised.
**Implication for the spec:** §4.5 (the mapping table); REQ-SEC-204.
**Outline delta:** EXTENDS meta-plan §5 rows 2 and 9 (the effect and authority vocabularies meet in one table).

### F15 — Derivation: a run can cause an effect through twelve paths, and each must reach the monitor or an enforcement point compiled from the same grants

**Claim:** "Always invoked" (F1) is checkable only against an enumerated list of the ways a run can change the world or spend authority. The parts already designed give twelve:
1. a model-proposed tool call;
2. a host-authored `invoke` call;
3. a nested code-mode call;
4. the commands, file writes and network use of a permitted `exec`;
5. an egress connection;
6. a model call made by a tool;
7. a secret's use;
8. a principal question;
9. a ceiling extension;
10. a spawn;
11. a write to the agent's own learned state;
12. a hosted participant's permission request.

A thirteenth path, run admission, decides what the grant set is.
**Status:** VERIFIED (as a derivation over K1 §3.3 and §6.3, K3 §3.5, §4.3, §8.4, K7 §4.4, H1 §3.3, S1 F21)
**Evidence class:** derivation
**Evidence:**
- Paths 1–3: K3 §4.3 stage 7 and §8.4 rule 2 (each passes `DecisionPoint`); K1 §4.10 (templated `invoke` calls are decided like model calls).
- Path 4: K3 §6.1 (every file and command tool executes through `ExecHandle`); K7 §4.4 (`sandboxed-exec` for referenced executables: validators' test commands, hooks, skill scripts).
- Path 5: S1 F21 and REQ-SEC-105 (the kernel admits only the proxy hop; the proxy decides per destination).
- Path 6: K3 §3.5 (`model.call`).
- Path 7: K3 §3.5 (`secret.use`) with S4.
- Path 8: K3 §7.6 and REQ-KRN-437 (`principal.ask`).
- Path 9: K1 §5.5 rule 9 (`budget.extension` effect).
- Path 10: K1 INV-7 and A3 `Spawner`.
- Path 11: K3 §3.5 (`state.write`); P9 REQ-POS-1102.
- Path 12: H1 §3.3 operation 7.
- The thirteenth path: K1 §3.3 step A and §6.3 row 22.

Model calls the kernel makes for itself are not on the list, because their route is fixed by the plan and checked at admission (K7 §5.4 rule 3; R2 §3.5 header). The derivation is that anything not on the list either goes through `ExecHandle` (path 4) or has no way out of the process. The second half holds only for trusted in-process code (F1 counter-evidence).
**Retrieved:** derivation written 2026-10-22T23:26:02Z–23:28:17Z (heartbeat window)
**Counter-evidence:** Provider-executed tools (K3 §6.5: hosted web search) run at the model provider, outside every Heniochos enforcement point. They are authorised at admission as part of the model route and recorded as `reported` (K3 REQ-KRN-432), never per call. A new part that adds an effect path must extend this list, which is why the census is mechanical (REQ-SEC-202).
**Implication for the spec:** §4.3 (the inventory with its enforcement points); REQ-SEC-202, REQ-SEC-203.
**Outline delta:** EXTENDS OL-031 (complete mediation as an enumerated, testable list).

### F16 — Derivation: at C0 the monitor bounds what an injected agent can do rather than detecting injection, and the bound is set by egress and write grants

**Claim:** A coding agent reads untrusted content on almost every step (F11 counter-evidence), and every provable pattern costs it most of its utility (F12). So the C0 authority model does not try to detect or block injected instructions. It bounds their effect:
- **Exfiltration** can reach only destinations the egress grants allow, which approximates Fides's permitted-flow rule at host granularity.
- **Writes and commands** stay inside the sandbox's writable roots and below the floor.
- **Boundary crossings** (weaker sandbox modes, new destinations, unadmitted MCP servers, irreversible effects outside the workspace) need an approval whose class an injected agent cannot satisfy.

**Status:** VERIFIED (as a derivation over F10–F12, S1 F21 and H1 F4)
**Evidence class:** derivation
**Evidence:**
- What an injected agent can change: tool arguments, tool choice and timing.
- What it cannot change: grants, the floor, the sandbox profile and egress policy (REQ-SEC-201), or an approval's answer (REQ-SEC-219).
- Its reach is therefore bounded by the union of what the grants permit. With egress denied by default (S1 REQ-SEC-100) and credentials mediated (H1 F4; S4), data can leave only through allowlisted destinations or through a principal-approved crossing.
- A principal who approves an exfiltrating call is the residual risk, which approval classes and previews address (F6). The design-patterns paper names the same pair, sandboxing and confirmation, as baseline (F12).
**Retrieved:** derivation written 2026-10-22T23:26:02Z–23:28:17Z (heartbeat window)
**Counter-evidence:**
- **What the bound misses.** It does not cover text-to-text attacks: a misleading summary, or an injected recommendation that the principal acts on. Fides and CaMeL do not stop those either (F10, F11).
- **Allowlisted destinations.** It does not cover exfiltration to a destination that is allowlisted but attacker-readable: an allowed domain can receive arbitrary data (S1 F21 counter-evidence citing srt and Kilo docs). Package registries and code hosts are exactly such destinations, which is why S4 owns per-destination method and path rules and why the default preset allows few hosts (§8).
- **Integrity.** It does not cover malicious code written into the workspace for a later human or CI to run (F12's software-engineering case). That threat needs K6 verification and review, not authority.
**Implication for the spec:** The C0 claim is bounded impact, stated in REQ-SEC-238 and tested by X2 scenario S-e (injection via a fetched page attempting exfiltration). Detection and context-sensitive blocking are S5's (C2, F11).
**Outline delta:** EXTENDS OL-031 (H2) with what "enforced safety" promises and does not promise at C0.

### F17 — Derivation: because grants compile into whatever backend reports enforcement, losing `sandbox-exec` or lacking a Windows helper is a refusal, and the fallback is another backend, never a weaker grant

**Claim:** The authority model refers to no OS mechanism. It compiles grants into a backend-neutral sandbox profile and admits a run only if the bound backend's probe reports enforcement for every dimension the profile uses (S1 REQ-SEC-110). Q-43's fallback plan and Q-42's Windows tier therefore need no authority change. If Apple removes `/usr/bin/sandbox-exec`, the macOS probe reports `none`, and exec-requiring runs are refused with `refused/enforcement_unavailable` until another backend is bound: a remote sandbox through S2 at C1, or a local Linux VM backend at C2. The only way to run anyway is the per-call, principal-only `sandbox.weaken{mode:'none'}` grant (Q-41).
**Status:** VERIFIED (as a derivation over S1 F19, F26, REQ-SEC-101, REQ-SEC-110, REQ-SEC-111 and DECISIONS Q-41 to Q-43)
**Evidence class:** derivation
**Evidence:** S1 F19 (deprecated but shipped on macOS 14.4); S1 F26 (TS orchestration over OS primitives); S1 REQ-SEC-101 (refuse with a typed reason when enforcement cannot be established) and REQ-SEC-110 (probe records `full`/`partial`/`none`); K1 REQ-KRN-126 (`refused/enforcement_unavailable` at admission); Q-42 (Windows refuses without a helper or MXC); Q-43 (S3 owns the fallback plan).
**Retrieved:** derivation written 2026-10-22T23:26:02Z–23:28:17Z (heartbeat window)
**Counter-evidence:** A remote backend changes the trust topology: the workspace leaves the machine, and credentials and egress run through another provider. Neither a remote backend nor a VM backend has been measured for this use (S2 owns the remote spike; the VM backend is unexamined). A `partial` probe result (for example Landlock without network rights) needs a per-dimension rule, which is why the enforceability check (F5) works per dimension, not per backend.
**Implication for the spec:** REQ-SEC-216 (per-dimension enforceability against the probe) and REQ-SEC-240 (the fallback order); Q-43 consequence discharged (§9.6).
**Outline delta:** EXTENDS OL-008 (sandboxing) with a backend-neutral fallback.

### F18 — Derivation: reading or exporting captured content is a principal's action, not a run's, so it is decided by authority under a separate subject and never granted to runs

**Claim:** R2 asks whether reading captured content is an authority decision recorded in P-audit (R2 open question 9). Content is read by principals and surfaces (the web app, the server, export jobs), not by the run that produced it. The decision has a different subject (a principal, not a run), and runs must never hold it, because a run that could read other runs' content or export it would escape its own erasure scope.
- **At C0** (single user, local), the owner reads their own content with no per-read decision; the OS file permissions and R2's separate keystore are the boundary (R2 §4.4, §7.6).
- **Every content-bearing export** leaves the erasure domain (R2 §7.4), so it is a recorded decision at C0 and C1.
- **At C1**, on the team server, reads by a principal other than the owner are decisions recorded in P-audit, under L6's identity model.
**Status:** VERIFIED (as a derivation over R2 §4.4, §4.5, §7.3, §7.4, §7.6 and open question 9)
**Evidence class:** derivation
**Evidence:** R2 §4.5 ("Content is decrypted only in the reading process, under the reader's authority (S3 decides who may read content; the default for exports is no content)"); R2 §7.4 (erasure does not reach copies outside Heniochos's control, so exports default to no content and are recorded in the provenance index); R2 §6.3 (P-audit, owned by S3 and S7 with R2, at C1); R2 §3.9 (sandboxed participants have no path to the store).
**Retrieved:** 2026-10-22T23:08:28Z (notes); derivation written 2026-10-22T23:26:02Z–23:28:17Z (heartbeat window)
**Counter-evidence:** On a shared single-user machine, any process running as the user can read the ledger file. The C0 rule is about Heniochos surfaces, not about the OS. Key custody (OS keychain or KMS, principal key hierarchy) is S4's and L6's; this note only requires that the monitor never sees keys.
**Implication for the spec:** A principal-action vocabulary `heniochos/principal-action@1` at C1 (`content.read`, `content.export`, `approval.answer`, `policy.write`, `grant.revoke`), evaluated by the same engine with a principal subject. A floor invariant: no run holds a principal action. At C0, content-bearing exports are recorded decisions. REQ-SEC-209, REQ-SEC-241.
**Outline delta:** EXTENDS OL-125 (who may read and export captured content).

---

## 3. Part S3-A — the capability model (`authority`): vocabulary, scopes, grants and the policy document

### 3.1 Responsibility and boundary

- **Owns.**
  - The capability vocabulary `heniochos/capability@2` and its scope types (requirement side and grant side use the same kinds and scopes).
  - `Grant`, `GrantSet`, the floor and the architectural invariants.
  - The data-only policy document `heniochos/policy@1` and its layering rule.
  - The **policy compiler**, which turns a run's grant set into three enforcement artifacts: the monitor's rule table, the sandbox profile and the egress policy.
  - The enforceability check, the presets (§8) and the authority event kinds (§3.9).
- **Does not own.**
  - How each tool derives its requirements (K3).
  - How a backend applies a profile (S1, S2).
  - How the egress proxy matches and records connections (S4).
  - Approval channels, modes and authoring syntax (S7).
  - Trust admission of extensions (S6).
  - Principal identity (L6).
- **Boundary rule.** `authority` is the only part that mints grants. Definitions *request* grants (K7 §5.4 rule 4); operator and user policy *grant*; repository layers only tighten; nothing inside a run (model output, tool output, steering input, a strategy, a hosted participant's settings) can widen a run's grants, its floor or its compiled enforcement (K1 §3.9; H1 F3). Every grant exists only as a ledger-recorded entry in its run's table, never as a value outside `authority` (F2, F8).

### 3.2 Alternatives considered

| Option | Precedent (source) | Verdict |
|---|---|---|
| Tool-name allowlists (`allow: ["edit", "bash"]`) | most CLIs (K3 F3; P5 F29 same-name risk) | **Rejected.** Too coarse: a grant must bind a resource and rights (F2), and a bare name matches another tool with the same name. |
| Three sandbox modes only (read-only, workspace-write, full access) | Codex sandbox policies (P6 F15) | **Kept as presets**, compiled to grants (§8). The axes P6 REQ-POS-612 names (what is possible, when to ask, standing rules) all derive from one grant set. |
| Bearer capability tokens in process | Kilo's inheritance token (P4r1 F17) | **Rejected at C0.** In process, a token adds a thing to steal; the grant table is already unforgeable to everything outside `authority`. Tokens are C1, across processes (F8). |
| Policies as arbitrary code | CaMeL Python policies (F10); Omnigent policy callables (P8 F4) | **Rejected.** Not data (K7 F4), not analysable (Anderson's condition C, F1), and not containment-checkable for attenuation. |
| A general policy engine at C0 (Cedar, OPA) | F9; AI SDK OPA adapter (P7 F16) | **Deferred to C1** as an engine behind the same seam (Cedar is the candidate). OPA's adapter default (no match → allow) is the posture to avoid (F3). |
| Information-flow labels on the C0 decision path | Fides (F11); A4 O-07 | **Rejected for C0** (F16). Labels are recorded at C0 so that S5 can add rules at C2 without changing the seam. |
| Policies written or updated by an LLM | Progent (F9) | **Rejected as authority.** Kept as *proposals*: a proposed narrowing applies, a proposed widening is an `ask` (§5.4). |
| **Chosen:** closed requirement vocabulary + closed scope types with decidable containment + grants with modes + deny-overrides data-only policy, compiled once into every enforcement point | F1–F5, F9 | **Adopted.** |

### 3.3 The capability vocabulary `heniochos/capability@2` (answers K3 open question 2)

S3 adopts K3's `heniochos/capability@1` with three changes, recorded as `@2` because nothing has been built against `@1`.

| # | Kind | Scope fields (structured; §3.4 types) | Enforcement points | Origin | Tier |
|---|---|---|---|---|---|
| 1 | `fs.read` | `paths: PathSet` | monitor; sandbox profile read rules where the backend enforces reads (F5) | K3 @1 | C0 |
| 2 | `fs.write` | `paths: PathSet`, `mode: 'create' \| 'modify' \| 'delete'` | monitor; profile write roots | K3 @1 | C0 |
| 3 | `exec` | `program`, `commands: ArgvPattern[] \| 'opaque'`, `cwd: PathSet`, `network: 'none' \| 'proxy'`, `pty: boolean` | monitor; sandbox | K3 @1 (scope gains `commands`, §4.6) | C0 |
| 4 | `sandbox.weaken` | `mode: WeakerMode`, `placement: 'exec' \| 'browser' \| 'mcp-stdio' \| 'component-host' \| 'hosted-participant'`, `paths?`, `socket?` | monitor (principal-only class, one-shot by default); the backend's weaker profile | **new** (replaces `exec.unsandboxed`) | C0 |
| 5 | `net.fetch` | `hosts: HostPortSet`, `methods` | monitor; egress proxy | K3 @1 | C1 (tool) |
| 6 | `net.connect` | `host`, `port`, `protocol: 'http' \| 'https' \| 'tcp'`, `sni?`, `origin: EffectRef` | egress proxy, which asks the monitor on a compiled-table miss | **new** | C0 |
| 7 | `net.search` | `provider` | monitor; provider-executed search is authorised with the model route at admission | K3 @1 | C1 |
| 8 | `browser` | `origins: HostPortSet`, `actions` | monitor; browser process under the sandbox and egress | K3 @1 | C1 |
| 9 | `mcp.call` | `server: McpServerId`, `tool`, `admitted: boolean` | monitor; stdio server under the sandbox, HTTP through egress | K3 @1 | C0 |
| 10 | `model.call` | `purpose`, `provider?`, `model?`, `maxCost?` | monitor; budget guard (K1); broker for hosted participants | K3 @1 | C0 (route at admission), C1 (tool-made calls) |
| 11 | `secret.use` | `name`, `destination: HostPortSet` | monitor; S4 broker (binds the secret to the destination) | K3 @1 (scope gains `destination`) | C0 (deny), C1 (broker) |
| 12 | `principal.ask` | `channel` | monitor; S7 channel | K3 @1 | C1 (C0: typed refusal, REQ-KRN-437) |
| 13 | `spawn` | `definition: DefinitionRef`, `requestDigest`, `carve: BudgetVector`, `isolation` | monitor; `Spawner` (W1) | K3 @1 | C1 |
| 14 | `code.exec` | `isolate`, `limits`, `bindings: ToolRef[]` | monitor; isolate (K3 §8) | K3 @1 (scope gains `bindings`) | C1 |
| 15 | `state.write` | `store: 'memory' \| 'skills' \| 'definitions' \| 'schedules' \| _string`, `owner` | monitor; the store's writer | K3 @1 (stores enumerated; P9 REQ-POS-1102, REQ-POS-1108) | C1 (memory, skills), C2 (schedules) |
| 16 | `budget.extend` | `dimension: BudgetDimension`, `by: number` | monitor; execution guard (K1 §5.5 rule 9) | **new** | C0 |

`WeakerMode` is closed at `@1`:
- `none`: no sandbox at all;
- `network-direct`: direct network instead of the proxy hop;
- `write-outside-roots`: a granted path outside the writable roots;
- `unix-socket`: one named socket;
- `nested-weaker`: the weaker nested profile a sandbox inside a container needs.

Each maps to a backend knob that S1 enumerated as an escape hatch (S1 F4, §9 matrix).

**Rules.**
1. **Closed and versioned.** An unknown kind is denied (P11 REQ-POS-1303 applied to kinds; K3 §3.5 rule 4). New kinds need `@3`, and the vocabulary id is recorded in the run header through `compose.plan.bound`'s binding digests (R2 §3.5).
2. **Mechanical mapping from `@1`.** `exec.unsandboxed{s}` ≡ `exec{s}` + `sandbox.weaken{mode:'none', placement:'exec'}`. Every K3 table row maps unchanged otherwise. The added scope fields (`commands`, `destination`, `bindings`) are derived by the same pure `requires` functions K3 defines.
3. **One vocabulary, both sides.** A requirement says what a call needs; a grant says what a run holds. Both are `(kind, scope)`, so matching and attenuation are the same containment test (§3.4).
4. **Principal actions are not capabilities of runs.** `heniochos/principal-action@1` (C1: `content.read`, `content.export`, `approval.answer`, `policy.write`, `grant.revoke`) is evaluated by the same engine with a principal subject. An architectural invariant forbids any run from holding one (F18; §3.5).

### 3.4 Scope types and containment

Matching and attenuation both reduce to one total, decidable function `contains(outer: Scope, inner: Scope): boolean`. Scopes are therefore restricted to closed forms. Free text is never a scope (K3 §3.5 rule 3).

| Scope type | Forms allowed at C0 | Matching rule (requirement against grant) | Attenuation rule (child against parent) |
|---|---|---|---|
| `PathSet` | absolute path; `dir/**` (subtree); `dir/*` (one level); each with an `except: PathSet` list | the requirement's path, resolved through symlinks and against the workspace roots (K3), lies under an include and under no except | each child include lies under a parent include, and every parent except is either excepted again in the child or disjoint from the child's includes |
| `HostPortSet` | exact `host:port`; explicit `*.domain:port` wildcard; exact IP literal | exact match, or a suffix match on a wildcard entry; resolved addresses re-checked by the proxy (S1 REQ-SEC-105) | a child entry equals a parent entry, or is a host under a parent wildcard |
| `ArgvPattern` | Codex-style prefix tokens with alternatives per position (F4); the marker `opaque` | every decomposed command matches some pattern; `opaque` matches only an `opaque` grant | a child pattern is a refinement of a parent pattern (longer prefix, fewer alternatives); `opaque` only under `opaque` |
| `ToolRef` | tool id plus version range plus optional `implDigest` | id equal, version in range, digest equal when given | narrower range or added digest |
| `McpRef` | configured server id plus tool name or `*` | equal (server ids are configured, never self-reported; K3 §7.7 rule 2) | the child names a tool under the parent's server |
| `Enum`, `Names` | finite sets (stores, channels, providers, purposes, secret names) | membership | subset |
| `NumberBound` | upper bound (`maxCost`, `by`) | the requirement's value ≤ the bound | the child bound ≤ the parent bound |
| `DefinitionRef` | definition digest, or component kind plus version range | equal or in range | narrower |

- **C1 additions.** Regular-expression conditions (Progent's `match`, F9) and attribute conditions (time windows, run mode, integrity facts). A regular-expression grant can be attenuated only to literal members, because containment between regular expressions is not cheap in general (F9 counter-evidence).
- **Exclusion forms.** `except` replaces last-match-wins overriding (F3 counter-evidence): "all of `~/proj/**` except `~/proj/.env`" is one scope, and its meaning does not depend on rule order.

### 3.5 Grants, grant sets, the floor and the invariants

- **Grant.** A grant is `(id, kind, scope, mode, approvalClass?, issuer, origin, parent?, uses?, expiresAt?, holder)`.
  - **Mode.** `mode` is `permit` or `ask`. A *forbid* is not a grant; it is a rule in the floor or in a policy layer.
  - **Origin.** `origin` is one of `operator-policy`, `user-policy`, `preset`, `definition-request`, `approval`, `parent` or `self-narrowing`.
  - **Uses and expiry.** `uses` and `expiresAt` make one-shot and time-boxed grants, and the decision record consumes a use (§4.4).
- **Grant set.** A run's grant set is its grants, its forbids, its floor and a default for unmatched requirements (`ask` when an approval channel is bound and the run is interactive, otherwise `deny`; F3). It has a monotone `version`, bumped on every issue, consumption or revocation, so a decision can be re-validated cheaply (F14 rows 3–4). Its digest is a structural artifact (R2 §4.3) when every grant came from a policy document. Grants minted from approvals carry argument-derived scopes and are captured content (R2 §3.9: paths and command lines are content).
- **The floor** (P11 REQ-POS-1302 and R11; S1 REQ-SEC-104; P3 REQ-POS-323) is a set of forbid rules that no input inside a run can lift: no approval, no definition request, no repository layer, no hosted participant setting. Only an operator-scope policy can change it, at admission, and the change is recorded. The default floor `heniochos/floor@1`:
  - `fs.write` to protected paths inside writable roots: VCS hooks and configuration, harness configuration, agent instruction, hook and MCP configuration, shell start-up files. This is the monitor's mirror of S1 REQ-SEC-104, which the profile enforces as well.
  - `exec` of `git push`, forced pushes and history rewrites (P11 REQ-POS-1302), matched on literal words even in opaque scripts (F4).
  - `secret.use` without a destination binding.
  - `state.write` to a store another principal owns.
  - `sandbox.weaken{mode:'none'}` for unattended runs (an `ask` can never be answered there; this rule makes the refusal explicit).
- **Architectural invariants** cannot be configured, even by an operator:
  1. no run holds a principal action (F18);
  2. the ledger store, the keystore and every policy file are outside every compiled sandbox profile (R2 §3.9, §4.4; S1 REQ-SEC-104);
  3. grants and policies never enter model context, beyond a deny reason the model is told;
  4. every grant has a ledger record before it can match;
  5. a derived grant is contained in its parent (K1 INV-7).

### 3.6 The policy document `heniochos/policy@1` and its layers

```yaml
# heniochos/policy@1 — data only (K7 §5.4): no expressions, no code, no includes; parsed with tags, aliases and merge keys off
schema: heniochos/policy@1
presets: [heniochos/preset/coding@1]          # §8; expanded at compile time, recorded by digest
defaults: { unmatched: ask }                  # 'ask' | 'deny'; 'ask' degrades to typed deny when no channel is bound
forbid:                                       # adds to heniochos/floor@1; deny-overrides
  - { kind: fs.read,  scope: { paths: ["~/.ssh/**", "~/.aws/**"] } }
grants:
  - { kind: net.connect, scope: { host: registry.npmjs.org, port: 443, protocol: https }, mode: permit }
  - { kind: mcp.call, scope: { server: github, tool: "*" }, mode: ask, approvalClass: principal }
approvals:
  classes: { principal: [human], human-interactive: [human-interactive], routine: [human, policy, reviewer] }
  standing: { allowed: true, maxScope: run }  # S7 owns whether standing approvals persist beyond a run
```

**Layering** (a fixed order; deny-overrides makes the result independent of order within a layer):

| Layer | Who writes it | May add grants | May add forbids | May lift the floor | May lower modes (permit → ask → deny) |
|---|---|---|---|---|---|
| operator (server or machine scope) | operator | yes | yes | yes, recorded | yes |
| user (`~/.heniochos/`) | the principal | yes, within operator grants | yes | no | yes |
| definition (`run.authority.policy`, K7) | agent author | **requests only**, filtered by the layers above | yes | no | yes |
| repository (`.heniochos/` in the workspace) | anyone who can commit | no | yes | no | yes |
| run (minted at run time) | `authority` from approvals, parent derivation and self-narrowing | only through §4.7 and §5 | yes (self-narrowing) | no | yes |

A widening found in a repository or definition layer rejects that whole layer at admission, with a typed issue (K7 REQ-KRN-212; S1 REQ-SEC-107). A definition request that the operator and user layers do not cover becomes an `ask` grant in interactive runs. In unattended runs it is a typed admission refusal (`refused/denied`, cause `policy`; K1 §6.3 row 22) if the definition marks it required, and is dropped with a record otherwise.

### 3.7 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// contracts — types only (A3 REQ-ARCH-113). Vocabulary ids are recorded on every run that uses them.
type CapabilityKind =                                             // 'heniochos/capability@2' (§3.3)
  | 'fs.read' | 'fs.write' | 'exec' | 'sandbox.weaken' | 'net.fetch' | 'net.connect' | 'net.search'
  | 'browser' | 'mcp.call' | 'model.call' | 'secret.use' | 'principal.ask' | 'spawn' | 'code.exec'
  | 'state.write' | 'budget.extend' | `_${string}`                // extension kinds: denied unless a grant names them exactly
type WeakerMode = 'none' | 'network-direct' | 'write-outside-roots' | 'unix-socket' | 'nested-weaker'
interface CapabilityRequirement {                                 // K3 §3.3, unchanged in shape
  kind: CapabilityKind; scope: Scope; derivedFrom: JsonPointer[]
}
type Scope = { [field: string]: PathSet | HostPortSet | ArgvPattern[] | 'opaque' | ToolRef | McpRef
                               | EnumSet | NumberBound | DefinitionRef | ScalarValue }   // §3.4 closed forms only

type GrantMode = 'permit' | 'ask'
type ApprovalClass = 'routine' | 'principal' | 'human-interactive'   // who may answer; §4.7
interface Grant {
  id: GrantId; kind: CapabilityKind; scope: Scope; mode: GrantMode; approvalClass?: ApprovalClass
  issuer: 'operator' | 'user' | 'authority'
  origin: 'operator-policy' | 'user-policy' | 'preset' | 'definition-request' | 'approval' | 'parent' | 'self-narrowing'
  parent?: GrantId                                                // derivation link (caretaker; §5)
  uses?: number; expiresAt?: Instant; holder: RunId
  provenance: { policyDigest?: Digest; ruleId?: string; approvalId?: ApprovalId; decision?: EventRef }
}
interface ForbidRule { id: string; kind: CapabilityKind | '*'; scope: Scope; layer: Layer; floor: boolean }
interface GrantSetView {                                          // read-only; never handed to the model or a tool
  readonly runId: RunId; readonly version: number; readonly digest: Digest
  readonly vocabularies: { capability: 'heniochos/capability@2'; policy: 'heniochos/policy@1'; floor: 'heniochos/floor@1' }
  grants(filter?: { kind?: CapabilityKind }): readonly Grant[]
  forbids(): readonly ForbidRule[]
  unmatched: 'ask' | 'deny'
}

// The three compiled artifacts (§4.8). One compile per grant-set version; each carries the grant-set digest it came from.
interface CompiledAuthority {
  grantSet: Digest
  monitorTable: MonitorTable                                      // kind-indexed rules for decide()
  sandboxProfile: SandboxProfile                                  // backend-neutral; S1/S2 render it per OS (REQ-SEC-100..113)
  egressPolicy: EgressPolicy                                      // destinations permitted, asked, denied; S4's proxy loads it
  issues: EnforceabilityIssue[]                                   // non-empty ⇒ admission refuses
}
interface EnforceabilityIssue {
  code: 'unenforceable_forbid' | 'unenforceable_bound' | 'backend_dimension_missing' | 'widening_layer'
  rule: string; competing?: { kind: CapabilityKind; grant: GrantId }; dimension?: 'fs.read' | 'fs.write' | 'net' | 'proc'
}

// <scope>/authority — standalone part; depends on contracts only (K7 F2, REQ-KRN-204)
declare function createAuthority(
  cfg: { policy: PolicyDoc | PolicyRef[]; floor?: FloorRef; presets?: PresetRef[] },
  deps: { sink?: EventSink; approvals?: ApprovalChannel; clock?: MonotonicClock;
          probe?: () => Promise<EnforcementProbe> }               // S1 REQ-SEC-110; absent ⇒ no exec grant is enforceable
): Authority | Refusal                                            // a policy that fails to parse or validate refuses (K7 REQ-KRN-201)

interface Authority {
  admit(r: RunAdmission): Promise<RunAuthority | AdmissionRefusal>
}
interface RunAdmission {
  runId: RunId; principal: PrincipalId; parent?: { run: RunId; derivation: EventRef }
  requested: GrantRequest[]                                       // from the definition (K7 run.authority.policy) or the code-built plan
  mode: 'interactive' | 'unattended'                              // unattended ⇒ asks are typed denies (§4.4 step 4)
  participant?: { class: 'native' | 'hosted'; fidelity?: FidelityRecord }   // H1 §5.1; §6
}
interface GrantRequest { kind: CapabilityKind; scope: Scope; required: boolean; weaker?: WeakerMode }
type AdmissionRefusal = Refusal & { reason: 'denied' | 'enforcement_unavailable' | 'definition_invalid'
                                           | 'unsupported_requirement'; issues: EnforceabilityIssue[] }   // K1 RefusalReason values

interface RunAuthority extends DecisionPoint {                    // A3's seam, refined in §4.9
  readonly view: GrantSetView
  compile(): CompiledAuthority                                    // pure; cached per version
  derive(child: ChildRequest): Promise<Derivation | Refusal>      // §5
  narrow(by: NarrowingProposal): Promise<GrantSetView>            // §5.4; always applied, never asks
  revoke(grant: GrantId, by: RevocationCause): Promise<void>      // cascades to derived grants (§5.3)
  close(): Promise<void>
}
```

### 3.8 Standalone-adoption story (a hand-rolled loop that adopts only `authority`)

`authority` depends on `contracts` only. A loop of about 100 lines, with no kernel, no `tools` part, no `compose` and no ledger store, adopts it like this:

```ts
const authority = createAuthority({ policy: await loadPolicy('~/.heniochos/policy.yaml') },
                                  { sink: memorySink(), approvals: terminalApprovals() })     // both optional
const run = await authority.admit({ runId, principal: me, requested: [], mode: 'interactive' })
if (isRefusal(run)) exit(run)
for (const call of modelResponse.toolCalls) {
  const requires = myRequirements(call)          // or K3's ToolDefinition.authority.requires(args, ctx)
  const d = await run.decide({ effect: nextOrdinal(), toolId: call.name, argsDigest: digest(call.args),
                               effectClass: 'irreversible', requires, preview: { args: call.args } }, ctx)
  if (d.verdict === 'permit') reply(call, await runTool(call, d.authorization))
  else reply(call, `denied: ${d.verdict === 'deny' ? d.reason : 'awaiting approval'}`)
}
```

- **What it gets.** Deterministic, recorded decisions with deny-overrides and a floor. Approvals bound to the exact call. An audit trail in whatever `EventSink` it passes. `run.compile().sandboxProfile`, ready to hand to the `sandbox` part's `createLocalSandbox(profile, { decide: run })` (K7 §3.3), so the OS boundary and the decisions agree.
- **What it loses without other parts.** Durable pending approvals across a crash (no `EffectGate`, so a restart loses the wait). Typed requirements derived from validated arguments, unless it adopts `tools`. Budget-aware denials, unless it adopts `budget`.
- **The conformance kit runs exactly this loop** (K7 §6, stages S0–S4), with an in-memory sink and a scripted approval channel (AC-S3-1).

### 3.9 Data model and ledger events (R1 family 6, Authority)

R1 named three kinds for family 6 (R1 §5.2 row 6); R2 kept the family at C0 (R2 §8.1). S3 adds three kinds and fixes the payloads. All are durable, with retention class `audit`, and never ephemeral. Bodies carry only structural fields and digests. Scopes derived from call arguments (paths, argv, hosts, previews) are captured content by artifact reference, so erasure removes them and leaves the chain intact (R2 F13, §3.9).

| Kind | When | Key payload (metadata; `ref` = captured-content artifact) | Commit group | Tier |
|---|---|---|---|---|
| `authority.grants.bound` (**new**) | run header, after `compose.plan.bound` | `grantSetDigest`, `version: 1`, vocabulary ids, `floorDigest`, `policyDigests[]`, `presets[]`, per-request admission outcome (`granted-permit \| granted-ask \| dropped \| refused`), `enforcement: { probe, profileDigest, egressDigest }`, `mode` | header group (R2 §3.5); R2 may fold it into `compose.plan.bound` | C0 |
| `authority.decision.recorded` | every decision, including the final decision after an approval | `effect` (ordinal), `verdict: permit \| deny \| ask`, `basis` (§4.4), `requirementDigest`, `argsDigest`, `requirementsRef`, `effectClass`, `grantIds[]`, `ruleIds[]`, `grantSetVersion`, `consumed?: GrantId[]`, `approvalId?`, `decider: { kind, id? }`, `monitorVersion` | with `effects.effect.intended` and `.dispatched` before dispatch (R2 §3.5) | C0 |
| `authority.approval.requested` | an `ask` | `approvalId`, `effect`, `approvalClass`, `deadline`, `previewRef`, `requirementDigest`, `argsDigest`, `offeredScopes: ('once' \| 'run' \| 'standing')[]` | with the intent in `pending-approval` and the `ask` decision | C0 (native), C1 (hosted) |
| `authority.approval.resolved` | an answer, or a deadline expiry | `approvalId`, `answer: approve \| deny`, `scope`, `decider: { kind: 'human' \| 'human-interactive' \| 'policy' \| 'reviewer' \| 'deadline' \| 'resume-invalidated', id? }`, `bindingDigest` | with the final `authority.decision.recorded` | C0 |
| `authority.grant.issued` (**new**) | a grant minted mid-run: standing approval, child derivation (recorded in the parent), self-narrowing, operator issue | the grant (scope by `ref` when argument-derived), `origin`, `parent?`, new `version` | its own group, before the decision that uses it | C0 (approval), C1 (derivation, narrowing) |
| `authority.grant.revoked` (**new**) | revocation, expiry or use exhaustion | `grantId`, `cause: operator \| parent_revoked \| expired \| exhausted \| participant_fidelity`, `cascade: GrantId[]`, new `version` | its own group | C0 |

**Basis values** (closed): `no-requirement`, `grant`, `default-ask`, `default-deny`, `no-approver`, `floor`, `forbid`, `budget-exhausted`, `fidelity`, `approval`, `deadline`, `revalidated`, `revalidation-failed`, `monitor-fault`, `unknown-kind`.

Egress connection decisions are recorded by S4's proxy with the grant id that permitted them (S1 REQ-SEC-105). A compiled-table miss that the proxy sends to the monitor produces an ordinary `authority.decision.recorded` with kind `net.connect` and `origin` set to the effect whose process connected.

### 3.10 State transitions (one grant)

```mermaid
stateDiagram-v2
  [*] --> requested: definition request / policy rule / approval answer / parent derivation / self-narrowing
  requested --> refused: widening layer, unenforceable, outside operator and user grants (unattended, required)
  requested --> active: authority.grants.bound (admission) or authority.grant.issued (mid-run)
  active --> active: matched by a decision (uses decremented when finite)
  active --> exhausted: last use consumed
  active --> expired: expiresAt reached (observed at the next decision)
  active --> revoked: operator revocation / parent revoked (cascade) / fidelity downgrade (§6)
  exhausted --> [*]: authority.grant.revoked{exhausted}
  expired --> [*]: authority.grant.revoked{expired}
  revoked --> [*]: authority.grant.revoked{cause, cascade}
  refused --> [*]: recorded in the admission outcome
```

### 3.11 Producers and consumers

| Direction | Part (A3 id) · owner | What crosses |
|---|---|---|
| `authority` consumes | `compose` · K7 | the definition's `run.authority.policy` reference and requests; repository layers |
| | `tools` · K3 | `CapabilityRequirement[]`, effect class, preview, risk hint, `outputTrust` per result |
| | `sandbox` · S1/S2 | the enforcement probe (`full`/`partial`/`none` per dimension, S1 REQ-SEC-110) |
| | `egress` · S4 | compiled-table misses as `net.connect` requests; connection records |
| | `budget` · K1/T3 | exhaustion state for the budget gate (H1 REQ-HST-133) |
| | `hosting` · H1 | the fidelity record; translated permission requests |
| | approval channel · S7 | answers with decider kind |
| `authority` is consumed by | `kernel` · K1 | `DecisionPoint` for every directive's effects and `budget.extension` |
| | `sandbox` · S1/S2 | `sandboxProfile`; `Authorization` checks on `exec` (§4.9) |
| | `egress` · S4 | `egressPolicy`; `secret.use` destination bindings |
| | `subagents` · W1 | `derive()` for children |
| | `effects` · R3 | decisions with grant-set version for re-execution and re-dispatch checks (§4.5) |
| | `ledger` projections · R2 | family 6 events; P-audit (S3 and S7 with R2) |
| | `evals`, `experiments` · E1, E2 | denial and approval rates; the policy digest as a recorded run setting (K7 REQ-KRN-230) |
| | `hosting` · H1, H3 | decisions for inbound requests; box profile and broker policy |

### 3.12 Failure and recovery

- **Policy fails to parse or validate.** `createAuthority` refuses with a typed `Refusal`. No permissive default is ever substituted (K7 REQ-KRN-201).
- **Probe absent or `none` while exec grants are requested.** Every exec-dependent grant is unenforceable, and admission refuses with `refused/enforcement_unavailable` (Q-41; K1 REQ-KRN-126), unless the run holds a recorded `sandbox.weaken` grant, which only an interactive principal can approve per call (§4.7).
- **Enforceability issue.** Admission refuses with the issue list (F5). Nothing is silently dropped.
- **Grant table lost in a crash.** It is rebuilt by folding the run's family-6 events (header plus `grant.issued` and `grant.revoked`). Uses consumed are on the decision records, so a single-use grant used before the crash stays used.
- **Policy files changed mid-run.** No effect on running runs, which keep their bound grant set (K7 F6). An operator who must stop a running run's authority revokes grants (`authority.grant.revoked{operator}`), which takes effect at the next decision. Effects already dispatched cannot be recalled.

### 3.13 Authority and security obligations

- **Tamper-proof (F1 A).** Policy and grant tables live in the trusted host process. Policy files, the ledger store and the keystore are outside every sandbox profile (invariant 2), and repository layers can only tighten (§3.6).
- **Grants are not in model context.** A deny is reported to the model as a typed reason without listing grants, which keeps the policy out of the model's view (K1 §5.16).
- **Composition confers no authority.** A component's `needs` is metadata (K7 §3.9; P2 REQ-POS-221), and only `authority` mints.
- **Copying.** This note copies no code. Codex execpolicy's token form is described as a mechanism (Apache-2.0; Q-35 obligations apply if L3 later adopts code).

### 3.14 Resource expectations

- **Compile.** One pass over tens to hundreds of grants per grant-set version, plus one sandbox-profile render per backend. Milliseconds, a hypothesis; measured in L7 (OBS-S3-001).
- **Events.** One `authority.grants.bound` per run and one `authority.grant.*` per mid-run change.
- **Memory.** The grant table is small; the compiled artifacts are cached per version.

### 3.15 Acceptance criteria

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-S3-1 | The standalone kit (§3.8) runs a hand-rolled loop with `authority` only (K7 S0–S4): typed refusal on a broken policy, recorded decisions in an in-memory sink, and approvals bound to the exact call. | fixture-verified | C0 |
| AC-S3-2 | For each of the 16 kinds and each scope type, a property test checks that `contains` is reflexive and transitive, and that a requirement matched by a child grant is matched by its parent. | fixture-verified | C0 |
| AC-S3-3 | A repository layer that adds a grant, lifts a floor rule or raises a mode is rejected whole, with a typed issue. A repository forbid applies. | fixture-verified | C0 |
| AC-S3-4 | Every enforceability case in §4.8 yields its issue code. For example, `forbid fs.read ~/.ssh/**` with an opaque `exec` grant on a backend whose profile cannot deny that read is refused. | fixture-verified | C0 |
| AC-S3-5 | A crash after a single-use grant was consumed, then resume, leaves it consumed. The rebuilt grant set has the same digest and version as before the crash. | fixture-verified | C0 |

### 3.16 Tier hypothesis, build round and theses

- **C0 (build round 1):** the vocabulary at `@2`; the C0 scope forms; grants with `permit` and `ask`; the floor and invariants; `heniochos/policy@1` with five layers; the compiler with the enforceability check; `authority.grants.bound`, `.grant.issued` (approvals) and `.grant.revoked`.
- **C1:** conditions, counters and regular expressions; the Cedar engine candidate; principal actions; derivation tokens.
- **Theses.** T2 supports (grants compile into every enforcement point; F5). T7 supports (standalone with contracts only; §3.8). T10 neutral, because C0 adds one small part already counted among A3's 17 C0 parts (A3 F13).

---

## 4. Part S3-B — the reference monitor and the policy decision flow (`DecisionPoint`)

### 4.1 Responsibility and boundary

- **Owns.**
  - The implementation of A3's `DecisionPoint` for every run, native or hosted.
  - The decision algorithm, the effect-class rules, shell decomposition for `exec` requirements, and re-validation for re-dispatch and resume.
  - The authority half of approvals: classes, binding, minting standing grants, deadlines as typed denies.
  - The `Authorization` that enforcement points can verify.
  - The census rule that makes "always invoked" checkable.
- **Does not own.**
  - Whether a call is valid (K3; rejected calls never reach the monitor, K3 REQ-KRN-414).
  - When an effect is dispatched or retried (K1, R3).
  - Approval presentation, channels and presence attestation (S7).
  - How the proxy holds a connection while it asks (S4).
- **Anderson's three conditions, as properties of this part (F1):**

| Condition | Heniochos property | How it is checked |
|---|---|---|
| A. Tamper-proof | Policy, grant table and monitor code run in the trusted host process. Policy files, ledger store and keystore are outside every sandbox profile. Repository layers only tighten. No run-time input changes grants except through §4.7 and §5. | AC-S3-3, AC-S3-11; S1's protected-path probe (REQ-SEC-104) extended to policy files |
| B. Always invoked | Every path in §4.3 reaches the monitor, or an enforcement point compiled from the same grants. `authority` is a bound run seam, not a slot (K7 F5, REQ-KRN-220). When `ExecHandle` and `EffectGate` are given an `Authorization`, they refuse calls without a matching one. | the ledger census (AC-S3-6): every `effects.effect.dispatched` and every proxied connection traces to a permit in a committed group |
| C. Small enough to verify | `decide` is a pure, total function of (proposed effect, grant-set version, floor, context facts) over closed vocabularies and closed scope forms. It has no I/O, no model and no user code, and its rule forms are fixed at `@1`. | the exhaustive decision table fixture (AC-S3-7) and property tests (AC-S3-2) |

### 4.2 Alternatives considered

| Option | Precedent | Verdict |
|---|---|---|
| Decide inside the harness (per-tool approval callbacks) | OpenAI and Cloudflare place approvals in the harness (A3 F5) | **Rejected.** Hosted participants would be ungovernable; Authority decides, Harness suspends, Surfaces present (A3 §3.1). |
| An LLM classifier in the decision path | Qwen AUTO (P4 F21); Claude Code `auto` mode (P6 F28) | **Rejected inside the monitor** (A3 glossary). Admitted as an *approver* for `routine`-class asks only (§4.7). |
| Last-match-wins, or first-match with a permissive default | opencode (F3); Deep Agents (P5 F23) | **Rejected.** Deny-overrides with a default ask or deny (F3). |
| Pre-call checks only, nothing beneath | most in-process permission systems (P4 F7: opencode has no OS sandbox) | **Rejected.** The monitor decides; the compiled profile and egress policy enforce (F5). |
| Per-syscall mediation (an `LD_PRELOAD` or ptrace monitor) | none read | **Rejected.** OS sandboxes already confine the process (S1); the monitor decides per effect, and per destination for egress. |
| **Chosen:** one deterministic monitor per run at twelve enumerated entry paths, backed by enforcement compiled from the same grants | F1, F5, F15 | **Adopted.** |

### 4.3 Complete-mediation inventory (F15)

| # | Path | Entry into the monitor | Requirement kinds | Enforcement beneath the decision | Tier |
|---|---|---|---|---|---|
| 1 | Model-proposed tool call | K3 §4.3 stage 7 → `decide` | any | `ExecHandle` (sandbox), egress, broker, isolate, MCP client | C0 |
| 2 | Host-authored `invoke` (for example "run the test command") | same as 1 (K1 §4.10) | `exec`, `fs.*` | sandbox | C0 |
| 3 | Code-mode nested call | K3 §8.4 rule 2, each call separately | any bound tool's | as 1; the isolate holds no capability itself (K3 §8.5) | C1 |
| 4 | Commands, file writes and network inside a permitted `exec` | decided once as `exec`; inside the process the profile rules | — | sandbox profile (base plus this authorization's extensions, §4.8) | C0 |
| 5 | Egress connection from any sandboxed process | proxy → `decide(net.connect)` on a compiled-table miss | `net.connect` | egress proxy (S1 REQ-SEC-105) | C0 |
| 6 | Model call made by a tool | K3 requirement `model.call` | `model.call` | budget guard; egress | C1 |
| 7 | Secret use | K3 requirement `secret.use` | `secret.use` | S4 broker, which injects only for the bound destination | C0 (deny), C1 |
| 8 | Principal question (MCP elicitation, task input) | K3 §7.6 | `principal.ask` | S7 channel | C1 |
| 9 | Ceiling extension | K1 §5.5 rule 9 | `budget.extend` | execution guard | C0 |
| 10 | Spawn | W1 `Spawner` → `derive` (§5) | `spawn` | the child's own compiled grants and sandbox | C1 |
| 11 | Write to learned state (memory, skills, definitions, schedules) | the writer's tool requirement | `state.write` | the store writer | C1/C2 |
| 12 | Hosted participant's permission request | H1 `decide()` inbound → adapter mapping (§6.2) | mapped kinds | the box, the broker | C1 |
| — | Run admission (what the grant set is) | `Authority.admit` | all requested | the compiled artifacts | C0 |

- **Provider-executed tools.** They are authorised once, at admission, as part of the model route (`model.call` and `net.search` grants), and recorded `reported` (K3 REQ-KRN-432). They are the one documented exception to per-call mediation (F15 counter-evidence).
- **The kernel's own model calls.** These are governed by the plan's route, checked at admission, and by the budget guard. They are not per-call authority decisions.

### 4.4 The decision algorithm

```text
decide(e: ProposedEffect, ctx: DecisionContext) → Decision          -- pure, total, deterministic; no I/O, no model
  0. GUARD        a fault inside the monitor (throw, invariant broken)  → deny{basis:'monitor-fault'}            (fail closed)
  1. NORMALISE    resolve every requirement scope: paths through realpath against the workspace roots; exec commands
                  decomposed (§4.6); hosts lower-cased, default ports filled; unknown kind → deny{basis:'unknown-kind'}
                  unknown or missing effect class → 'irreversible' (A4 REQ-SCOPE-322)
                  requirementDigest := keyed digest of the JCS form (R2 F13, F14); argsDigest as K3 computed it
  2. EMPTY        e.requires = []  (pure tools only, K3 §3.5 rule 2)            → permit{basis:'no-requirement'}
  3. FLOOR        any floor rule matches any requirement                        → deny{basis:'floor', rule}   (no approval lifts it)
  4. BUDGET       ctx.budget.exhausted ≠ null and e is not budget.extend        → deny{basis:'budget-exhausted'}
                  (native runs normally stop first through the guard; hosted participants rely on this rule, H1 REQ-HST-133)
  5. FIDELITY     hosted e.mediation = 'reported' with a policy that needs pre-execution control → §6.3 rule  (basis 'fidelity')
  6. MATCH        for each requirement r:
                    any forbid rule contains r                                   → v_r = deny{basis:'forbid'}
                    else G := active grants of r.kind with contains(g.scope, r.scope) and not expired, not exhausted
                    G = ∅  → v_r = (defaults.unmatched = 'ask' ∧ ctx.channel ∧ ctx.mode = 'interactive')
                                   ? ask{basis:'default-ask'} : deny{basis:'default-deny'}
                    G ≠ ∅  → v_r = most restrictive mode in G (ask > permit)
                    v_r = ask ∧ (¬ctx.channel ∨ ctx.mode = 'unattended')       → v_r = deny{basis:'no-approver'}
  7. COMBINE      verdict := most restrictive over all v_r (deny > ask > permit); basis and rule from the deciding requirement
  8. CLASS RULES  (§4.5)  compensable: decide the compensation's requirements under steps 3–7; unless that is permit,
                            re-run step 8 with the class 'irreversible'
                          irreversible ∧ ask → approvalClass := max(grant's class, 'principal')
                          any sandbox.weaken requirement → approvalClass := 'human-interactive', offered scope 'once' only,
                            and the minted permit (if any) has uses = 1
  9. EMIT         permit → Authorization{effect, argsDigest, requirementDigest, grantIds, grantSetVersion,
                            singleUse: class = 'irreversible', extensions: scopes beyond the base profile (§4.8)};
                            consume one use of each finite grant matched
                  ask    → pending approval {approvalId, class, deadline = now + approvalDeadlineMs (K1 §5.8), offered scopes}
                  deny   → typed reason and a model-visible text naming the kind and the basis, never the grant set
```

- **Hook narrowing.** A C1 policy hook (an extension seam for organisations) may narrow the result, turning a permit into an ask or a deny, or an ask into a deny. Its output is only ever combined with the result by step 7's maximum. It can never widen, and it never rewrites the call (F3). A hook that throws is a deny.
- **Determinism and replay.** `decide` reads no clock other than `ctx.clock`, which is recorded, and no state other than the grant-set version the decision names. P-audit can recompute every recorded decision from the ledger and assert equality. That is the "evaluable" property (F1 C); a mismatch is a monitor defect (`verify` reports it, AC-S3-7).

### 4.5 Effect class → capability check (the unit's acceptance criterion; F14)

The mapping is stated against K3's `heniochos/effect-class@1`. R3 confirms the classes (open question 1). Every row runs steps 1–7 of §4.4. The columns give what differs.

| Class (K3 §3.4) | Core check | Class rule at decision time | Re-dispatch, re-execution and resume (with R3) | Minimum approval class for an `ask` | Typical requirements (K3 §6.1) |
|---|---|---|---|---|---|
| `pure` | none if `requires = []`; otherwise steps 3–7 (for example `code.exec`) | `permit{no-requirement}` without a grant lookup, still recorded (K1 INV-2) | recompute freely; no re-decision | n/a (an empty list never asks) | `submit`, `read_output`, `tool_search` (`[]`); code-mode `exec` (`code.exec`) |
| `observe` | steps 3–7 against read grants (`fs.read`, `net.fetch` GET, `net.search`, admitted read-only `mcp.call`) | — | a re-execution after a crash calls `revalidate`, which passes if the cited grants are still active and no new forbid matches; replay serves the recorded result with no decision | `routine` | `read`, `glob`, `grep`, `web_fetch`, admitted read-only MCP tools |
| `idempotent` | steps 3–7 against write grants (`fs.write`) | — | a re-dispatch calls `revalidate`: same `argsDigest` and `requirementDigest`, grants still active, no new forbid; otherwise `deny{revalidation-failed}` and R3 settles per its policy (P7 REQ-POS-806) | `routine` (inside the base profile) or `principal` (outside it) | `write`, `edit`, `apply_patch`; admitted idempotent MCP tools |
| `compensable` | steps 3–7 for the call **and** for its declared compensation | if the compensation is not `permit`, the call is decided as `irreversible` | the call: as `idempotent`; the compensation, when R3 runs it, is its own effect that calls `revalidate` against the pre-authorisation recorded with the original decision | `principal` | package tools that declare an undo tool |
| `irreversible` (and any unknown class) | steps 3–7 | the authorization is single-use; an `ask` needs at least `principal` | never re-executed after `dispatched` (K3 §3.4); an intent with a permit but no `dispatched` record may dispatch once after `revalidate` | `principal`; `human-interactive` whenever `sandbox.weaken` is required | `shell` (default class), browser actions, unadmitted MCP tools, `spawn`, `budget.extend` |

**Per built-in tool.** `docs/design/S3_artifacts/effect-class-capability-map.csv` lists every K3 built-in tool (K3 `builtin-tools.csv`) with its class, its requirement kinds under `@2`, the check, the enforcement point and the default-preset mode. Every row has a check and every C0 row has an enforcement point, which discharges the acceptance criterion row by row (AC-S3-8).

### 4.6 Shell-aware matching for `exec` (F4)

1. **Decomposition.** `requires` for `shell` (K3) sets `commands` by decomposing the command string with a shell grammar into a sequence of simple commands joined only by `&&`, `||`, `;` or `|`. Each command must be word-only: literal words, no expansion, substitution, redirection (other than to `/dev/null`), subshell, function or control flow. Anything else is `'opaque'`. An `argv` call (no shell) is one command.
2. **Matching.** A prefix-pattern grant matches only if *every* decomposed command matches some pattern of that grant set, and the most restrictive mode over the commands wins (Codex's `check_multiple` plus `max`, F3). `'opaque'` matches only a grant whose `commands` is `'opaque'`. That grant means "any command, confined by the sandbox profile" and is how the default preset runs shell commands at all (§8).
3. **Forbids see through opacity.** Floor and forbid rules also match literal words extracted from an opaque script. A denial needs no proof of safety (F4, Codex's literal extractor); a permit does.
4. **Indirection is never prefix-allowable by accident.** Interpreters and wrappers (`sh`, `bash`, `env`, `xargs`, `sudo`, `python`, `node`, `npx`) as first tokens match a prefix grant only if the grant names them explicitly, because their arguments are code (F4 counter-evidence).
5. **The classifier is not authority.** K3's `shell` classifier may lower the *effect class* of allowlisted read-only forms to `observe` (AC-K3-15). The monitor uses the lowered class for re-execution rules only; authority still checks the `exec` requirement against grants.
6. **Parser choice.** The parser is an L3 dependency (tree-sitter-bash through WebAssembly, or a pure-TS grammar), versioned and recorded with `monitorVersion`. A parser change changes decisions and is therefore a versioned behaviour change (OBS-S3-002 measures its cost).

### 4.7 Approvals: the authority half (S7 owns channels, modes and UX)

1. **Approval classes** say which approver kinds may answer `approve`. Any approver kind may answer `deny`.

   | Class | May approve | Scopes offered | Used for (default preset) |
   |---|---|---|---|
   | `routine` | a human principal; a policy rule; an automated reviewer (F6) | `once`, `run`, `standing` | first use of a new read scope, of an admitted read-only MCP tool, of a new allowlisted package-registry host |
   | `principal` | a human principal on any surface bound to the run's principal | `once`, `run`, `standing` (within S7's persistence rules) | irreversible effects outside the base profile, unadmitted MCP tools, `budget.extend`, `secret.use` |
   | `human-interactive` | a human answering on an interactive surface that the authority service attests as live for this run (P4 F16: server-enforced; attestation strength is S7's, open question 4) | `once` only | `sandbox.weaken` (S1 REQ-SEC-112; P4 REQ-POS-412) |

2. **Binding.** An answer is valid only if it names the `approvalId` and its `bindingDigest` (approval id, effect ordinal, `argsDigest`, `requirementDigest`) matches the recorded request (P5 REQ-POS-520). Any other answer is rejected and recorded.
3. **Re-validation before dispatch.** After an `approve`, the monitor re-runs steps 3–8 against the *current* grant set before it emits a permit. A revocation, expiry or new forbid that arrived in between wins (P7 REQ-POS-806).
4. **Minting from an answer.** A `run` or `standing` answer mints a grant through `authority.grant.issued`. Its scope lies between the requirement's normalised scope and the matched `ask` grant's scope, chosen from patterns that `authority` offers (for example the decomposed command's prefix). It is never wider than the `ask` grant. It carves its scope out of that grant (an `except` entry), so most-restrictive-wins keeps working (§3.4). Standing grants bind a tool identity with a version or digest and an argument pattern, never a bare name (P5 REQ-POS-519). S7 decides where they persist; they come back at the next admission as user-layer grants and remain subject to the floor and forbids.
5. **Deadlines.** An unanswered `ask` expires at its deadline into `authority.approval.resolved{decider:'deadline'}` and a typed deny (K1 §5.8, §6.3 row 21).
6. **Durability and resume** (the authority half of FND-K1-017). A pending approval is a durable effect state carrying the authoritative arguments (P7 REQ-POS-805). It survives a driver stop until its deadline. On resume, each pending approval and each recorded-but-undispatched permit is re-validated.
   - An answer recorded before the crash is honoured only if re-validation passes.
   - An unanswered request stays pending while the deadline has not passed and the resumed run has an approval channel.
   - It becomes a typed deny (`decider:'resume-invalidated'`) when the run resumes unattended or without a channel. That is the case P5 REQ-POS-520 describes.
   - S7 confirms the deadlines and the UX.
7. **Previews.** The preview is K3's `preview(args)`, never a truncation of what executes (P7 F4). It is stored as captured content, and the approval binds to `argsDigest`, so what was shown and what runs cannot diverge.
8. **Hosted answers.** Answers to a participant use the narrowest option it offers (`allow_once`, `reject_once`, `accept`, `decline`). They never use session-wide or policy-amending options, which would move authority inside the participant (H1 REQ-HST-120, REQ-HST-125).

### 4.8 Compiling grants into the sandbox profile and the egress policy, and the enforceability check (F5, F17)

- **One compile, three artifacts** (`CompiledAuthority`, §3.7), each stamped with the grant-set digest:
  - **Monitor table.** Kind-indexed grants and forbids.
  - **Sandbox profile (backend-neutral).** A *base* applies to every sandboxed process of the run:
    - read roots: system read-only paths plus the workspace plus `permit` `fs.read` scopes, minus forbids;
    - write roots: the workspace plus the run temp directory plus `permit` `fs.write` scopes, minus the floor's protected paths;
    - network: none, or the proxy hop only when any `net.connect` grant exists;
    - process: S1's defaults.

    *Per-authorization extensions* apply only to the process that executes one permitted effect: an approved write outside the roots, a weaker mode granted once. This is Miller's `cat` rather than `cp` (F2): each process gets the base plus exactly what its authorization names.
  - **Egress policy.** `permit` destinations (exact `host:port`, SNI checked), `ask` destinations, and the default deny. S4's proxy loads it and asks the monitor on a miss.
- **Per placement.** Profiles are compiled separately for `exec`, `browser`, `mcp-stdio`, `component-host` and `hosted-participant` placements. Each gets only the grants its effects need: an MCP stdio server gets no workspace write unless its tools' grants say so, and no network (K3 REQ-KRN-441).
- **The enforceability check** runs at admission and again on every grant-set change. Each issue refuses the run, or refuses the change, with a typed reason:

  | Code | Condition | Example | Refusal (K1 `RefusalReason`) |
  |---|---|---|---|
  | `unenforceable_forbid` | a forbid on `fs.read`, `fs.write` or a destination that another granted path could reach, where that path's enforcement cannot express the forbid | `forbid fs.read ~/.ssh/**` with an opaque `exec` grant on a backend that cannot deny that read | `definition_invalid` (cause `policy`) |
  | `unenforceable_bound` | a grant's own bound that its enforcement point cannot hold | `exec{network:'none'}` on a backend with no network isolation | `enforcement_unavailable` (cause `infrastructure`) |
  | `backend_dimension_missing` | the probe reports `none` or `partial` for a dimension the profile uses | Landlock without network rights and no network namespace | `enforcement_unavailable` |
  | `widening_layer` | a repository or definition layer widens (§3.6) | a repository file adds `net.connect` to a new host | `definition_invalid` |

- **Absent fields.** An absent field always compiles to the deny value (S1 REQ-SEC-100; FND-S1-001). "No rule configured" never yields an unwrapped command or an open network.
- **Fallback when a backend disappears** (Q-43; F17). If the probe on the bound backend reports `none` (for example `/usr/bin/sandbox-exec` removed by a macOS release), every run that needs exec is refused. The fallback order is:
  1. a remote sandbox backend through S2 (C1), compiled from the same profile;
  2. a local VM backend running the Linux backend inside a VM (C2, unexamined);
  3. only per call, a `human-interactive` `sandbox.weaken{mode:'none'}` grant.

  No silent fallback to unsandboxed execution exists. Windows at C0 follows the same rule with its own probe (Q-42).

### 4.9 Interfaces

```ts
// contracts — A3 §5.2 DecisionPoint, refined (K1 and K3 call decide(); S7 calls answer(); sandbox and effects call verify())
interface DecisionPoint {
  decide(e: ProposedEffect, ctx: DecisionContext): Promise<Decision>
  revalidate(a: Authorization, e: ProposedEffect, why: 're-dispatch' | 'resume' | 'compensation'): Promise<Decision>
  answer(id: ApprovalId, a: ApprovalAnswer): Promise<Decision>          // only the approval channel holds a handle to this
  verify(a: Authorization, call: { effect: EffectOrdinal; argsDigest: Digest }): boolean   // pure; constant time
}
interface ProposedEffect {                          // what K3 §4.11 already sends, plus provenance
  effect: EffectOrdinal; parent?: EffectOrdinal; toolId?: ToolId; toolVersion?: SemVer
  argsDigest: Digest; requires: CapabilityRequirement[]; effectClass: EffectClass
  compensation?: { toolId: ToolId; requires: CapabilityRequirement[] }
  preview: ApprovalPreview; risk?: 'low' | 'medium' | 'high'; openWorld?: boolean
  origin: 'model' | 'invoke' | 'nested' | 'egress' | 'hosted' | 'kernel'
  mediation: 'mediated' | 'reported'
}
interface DecisionContext {
  run: RunId; turn: number; mode: 'interactive' | 'unattended'; channel: boolean; clock: Instant   // recorded
  budget: { exhausted: BudgetDimension | null }                             // from the guard (K1 §5.3)
  integrity: { untrustedSinceTrustedInput: boolean; labels: LabelSummary }  // recorded at C0; rules over it from C2 (S5; F11)
  participant?: { adapter: AdapterId; fidelityDigest: Digest; observedDowngrade: boolean }   // §6
}
type Decision =
  | { verdict: 'permit'; authorization: Authorization; basis: Basis; grantIds: GrantId[] }
  | { verdict: 'deny'; basis: Basis; reason: DenyReason; modelText: string }
  | { verdict: 'ask'; approvalId: ApprovalId; approvalClass: ApprovalClass; deadline: Instant }
interface Authorization {                           // branded: only authority constructs one; verify() checks identity and digests
  readonly effect: EffectOrdinal; readonly argsDigest: Digest; readonly requirementDigest: Digest
  readonly grantSetVersion: number; readonly singleUse: boolean
  readonly extensions: ProfileExtension[]           // what this process may do beyond the base profile (§4.8)
}
interface ApprovalAnswer { approve: boolean; scope: 'once' | 'run' | 'standing'; pattern?: Scope
                           decider: { kind: 'human' | 'human-interactive' | 'policy' | 'reviewer'; id: string }
                           bindingDigest: Digest }

// sandbox and effects integration (S1/S2, R3): optional wiring that makes condition B mechanical
//   ExecHandle.exec(cmd, { authorization })  → refuses (typed 'unauthorized') when constructed with decide and the
//   authorization is absent, unverified, already used (singleUse) or names a different argsDigest
//   EffectGate.begin(intent, { decision })   → refuses an intent whose decision record is not a permit for that effect
```

### 4.10 Ledger sequencing (commit groups; R2 §3.5)

| Case | Group before the external action | Later groups |
|---|---|---|
| permit | `[effects.effect.intended{…, effectClass, requires}, authority.decision.recorded{permit}, effects.effect.dispatched]` | `[sandbox.exec.completed?, effects.effect.settled]` |
| deny | `[effects.effect.intended, authority.decision.recorded{deny}, effects.effect.settled{denied}]` (no external action) | — |
| ask | `[effects.effect.intended{state:'pending-approval'}, authority.decision.recorded{ask}, authority.approval.requested]` | `[authority.approval.resolved, authority.grant.issued?, authority.decision.recorded{permit \| deny}, effects.effect.dispatched \| effects.effect.settled{denied}]` |
| re-dispatch or resume | `[authority.decision.recorded{basis:'revalidated' \| 'revalidation-failed'}, effects.effect.dispatched?]` | as permit |
| egress miss | proxy-side `[authority.decision.recorded{kind:'net.connect', origin}]` before the connection is forwarded | S4's connection record |

`decide` is computed before the group is written, and the group commits atomically, so "decision recorded before dispatch" (K1 INV-2) and "durable before visible" (OL-119) both hold. K3 §4.3 calls `decide` before `EffectGate.begin`, while K1 §7.1 lists the intent first. Both readings are true of one atomic group.

### 4.11 State transitions (one decision)

```mermaid
stateDiagram-v2
  [*] --> normalising: decide(e, ctx)
  normalising --> denied: unknown kind / monitor fault
  normalising --> permitted: requires = [] (pure)
  normalising --> checking
  checking --> denied: floor / forbid / budget exhausted / default-deny / no approver / fidelity
  checking --> classing: per-requirement verdicts combined
  classing --> denied: compensation not permitted AND irreversible rules deny
  classing --> permitted: permit (uses consumed)
  classing --> pending: ask (approval requested; class, deadline)
  pending --> revalidating: approve (binding digest matches)
  pending --> denied: deny answer / deadline / resume-invalidated / binding mismatch
  revalidating --> permitted: grants still allow, digest unchanged
  revalidating --> denied: revalidation-failed
  permitted --> [*]: Authorization (single-use if irreversible)
  denied --> [*]: typed deny, model told the kind and basis
```

### 4.12 Failure and recovery

- **Monitor fault.** A deny with basis `monitor-fault`, recorded (fail closed). The kernel counts it as a denial (K3 §4.5). Persistent faults end the run through K1's seam-fault path, with cause `infrastructure`, since an Authority part is infrastructure (K1 §5.6).
- **Approval channel unreachable.** Asks expire at their deadline into typed denies. No component ever answers allow by default (H1 REQ-HST-121; H1 F19: Omnigent's ACP executor fails open when unwired, the posture avoided).
- **Crash between permit and dispatch.** R3 finds an intent with a permit and no `dispatched` record. Dispatch goes through `revalidate`, and a single-use authorization that was never dispatched may be dispatched once.
- **Crash with an approval pending.** §4.7 rule 6.
- **Ledger append fails.** The decision is not visible, so nothing dispatches (durable before visible). This is a driver stop (K1 §6.2).
- **Clock.** Expiry uses the recorded `ctx.clock` reading. A decision made just before expiry stands, and re-validation reads a fresh clock.
- **Deny storms.** Repeated denials of the same tool are stopped by K1's `maxIdenticalToolErrors` keyed by `(toolId, 'denied')` (K3 §4.5).

### 4.13 Resource expectations

- **Decision cost.** `decide` is O(R × G_k): R requirements per call, G_k grants of each kind (kind-indexed). Hypothesis: below 1 ms at p99 per decision excluding shell parsing, and shell parsing in single-digit milliseconds for typical commands through a WebAssembly grammar. Both are unmeasured (OBS-S3-001, OBS-S3-002).
- **Events.** One decision event per effect (already within K1's count of about five events per tool call), two more per `ask`, and one header event per run.

### 4.14 Acceptance criteria

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-S3-6 | **Census:** in every fixture run and the live C0 run, every `effects.effect.dispatched` and every proxied connection has a permit decision for the same effect (or connection) in a committed group, with its grant ids; a run with a dispatch lacking one fails verification. With `decide` wired, `ExecHandle` refuses an unauthorized, reused or mismatched `Authorization`. | fixture-verified; live-executed | C0 |
| AC-S3-7 | **Decision table:** an exhaustive fixture covers every basis value × every effect class × verdict path of §4.4, and P-audit recomputation reproduces every recorded decision. | fixture-verified | C0 |
| AC-S3-8 | **Acceptance map:** every row of `effect-class-capability-map.csv` has a check, and every C0 row also has an enforcement point. A fixture asserts, for one tool per class, the class rule of §4.5: pure lookup-free permit, observe revalidated re-execution, idempotent re-dispatch refused after a revocation, compensable decided as irreversible when its compensation is denied, irreversible single-use. | fixture-verified | C0 |
| AC-S3-9 | **Shell:** `ls && rm -rf /` is not matched by an `ls` prefix grant; `$(curl …)` is opaque; `git push --force` inside `bash -c` is denied by the floor; `python -c …` needs an explicit grant naming `python`. | fixture-verified | C0 |
| AC-S3-10 | **Approvals:** an answer with a wrong binding digest is rejected; an approval followed by a revocation before dispatch yields `revalidation-failed`; the deadline yields a typed deny; an automated reviewer cannot approve `principal` or `human-interactive` classes; `sandbox.weaken` is never offered `run` or `standing` scope. | fixture-verified | C0 |
| AC-S3-11 | **Tamper:** a model output, tool output, steering input or hostile repository layer that tries to add a grant, edit a policy file or reach the keystore is refused or confined. The protected-path probe covers policy files. | fixture-verified; live-executed (probe) | C0 |
| AC-S3-12 | **Live C0 run:** the reference coding agent on macOS and Linux under the default preset (§8) has an edit permitted inside the workspace, an egress attempt to an unlisted host denied and recorded, one `ask` answered and bound, and the census passing. | live-executed | C0 |

### 4.15 Tier hypothesis, build round and theses

- **C0 (round 1):** the monitor with steps 0–9; the effect-class rules; shell decomposition; the `routine`, `principal` and `human-interactive` classes; binding, re-validation and deadlines; the compile and enforceability check for the local backends; the census.
- **C1:** hook narrowing; remote-backend profiles (S2); hosted inbound requests (§6); principal actions; the Cedar engine candidate.
- **Theses.** T2 supports (deterministic, default-deny, always invoked, compiled into enforcement). T1 supports (every decision is a ledger fact, recomputable from it). T10 neutral (the monitor is small by condition C).

---

## 5. Part S3-C — attenuation: child runs, code-mode cells, self-narrowing and learning runs (brief question 3, first half)

### 5.1 Responsibility and boundary

`authority` owns `derive`, the rule that turns a parent's grants and a child's request into the child's grants. It also owns `narrow`, the rule by which any run gives up authority. W1 owns the spawn tools, the child lifecycle and isolation classes. K1 owns budget carving (REQ-KRN-115). K3 owns the code-mode isolate. I1 owns promotion of learned changes.

### 5.2 The derivation rule

```text
derive(parent, request: ChildRequest) → Derivation | Refusal             -- pure over the parent's grant-set version
  requires: the parent holds a spawn grant whose scope contains {definition, requestDigest, carve, isolation}
  for each requested (kind, scope, mode?) q:
    P := parent's active grants g of q.kind with contains(g.scope, q.scope)
    P = ∅                → q is uncovered: refuse the spawn if q.required, else drop q (recorded)
    otherwise            → child grant c: kind = q.kind; scope = q.scope; mode = most restrictive of (g.mode, q.mode);
                           approvalClass ≥ g's; expiresAt ≤ g's; uses drawn from g's counter; parent = g.id
  child forbids  := parent's forbids ∪ parent's floor ∪ the child definition's own forbids
  child default  := 'deny' when the child is unattended or background, else the parent's
  child kinds the request omits: none (never "inherit everything"; P4 REQ-POS-416)
  child approval channel := the parent's, tagged with the child run id; absent → the child's asks are typed denies
  result: grant set digest, derivation record, budget carve (from K1's guard), isolation class (W1; P4r1 REQ-POS-717)
```

- **Containment.** It follows from §3.4: every child grant is contained in a parent grant (K1 INV-7; A3 REQ-ARCH-115).
- **Asks are inherited, not forced.** A child may inherit an `ask` grant and route its approvals to the parent's channel, so the parent need not pre-approve on the child's behalf (F7 counter-evidence).
- **Durable before the child starts.** The derivation is recorded in the parent's ledger before the child's first event: `authority.grant.issued{origin:'parent', holder: child}` in the parent, then the child's header `authority.grants.bound{derivation: EventRef}`. A restart therefore never loses it (unlike the in-memory token in P4r1 F17).

### 5.3 Revocation cascades (Miller's caretaker, F2)

Every derived grant carries its parent link. Revoking a parent grant revokes every grant derived from it, in every descendant. The parent records `authority.grant.revoked{cascade}`, and each child records `authority.grant.revoked{cause:'parent_revoked'}` at its next decision, before deciding. A parent run's end revokes its children's derived grants. Children end with their parent anyway (K1 §6.3 row 38).

### 5.4 Self-narrowing and the monotone rule (Progent, F9)

- **Narrowing applies at once.** Any run may call `narrow(proposal)` to drop grants, shrink scopes, lower modes (`permit` to `ask`) or add forbids. Narrowing is always safe, so it applies immediately without asking and is recorded.
- **Widening is an `ask`.** A proposal that widens anything is decided as an `ask` of class `principal`.
- **Who may propose.** The proposal may come from a strategy (K1), from the model through a host tool, or from a policy generator. A model-generated policy (Progent's use) can therefore only shrink authority unless a principal agrees.
- **Main use: plan-then-execute.** K1's `plan-execute` strategy (C1) narrows the run to the grants its plan needs *before* it reads untrusted data (the design-patterns paper's pattern 2, F12). Injected content then cannot trigger a tool outside the plan, whatever the model does.

### 5.5 Code-mode cells (K3 §8)

The cell is not a child run, and it holds no authority of its own (K3 §8.5). `code.exec{bindings}` grants the cell exactly the tools bound into it, which is capability by binding (P7 F5; K3 §8.1). Every nested call is then decided on its own against the run's grants (K3 §8.4 rule 2). A C1 option lets the strategy narrow a cell to a declared subset of the run's grants for its lifetime, applied through §5.4.

### 5.6 Presets for children (C1, with W1 and I1)

- **`quarantined@1`.** Only `fs.read` over named inputs and `model.call{purpose:'subcall'}`. No `exec`, no egress, no `state.write`. Output through a declared schema only. This realises the map-reduce and dual-LLM patterns (F12): an injected document can at most corrupt its own structured answer.
- **`review@1`** (the self-review fork that P9 F2 shows Hermes enforcing in process). Read-only kinds plus `state.write{store:'skills'}` scoped to a candidate branch, so learned changes land only where I1's evidence gate reviews them (P9 F29: provenance, attenuation, reversibility, evidence).
- **`worker@1`** (W1 fan-out). The parent's workspace grants narrowed to the child's worktree. Secret files are never copied into child workspaces (P4r1 REQ-POS-717).

### 5.7 Across processes (C1; F8)

When a child runs as its own process (W1) or on another host, it receives a `heniochos/grant-token@1`: a macaroon-style token over the derivation id, with first-party caveats (child run id, scope digest, expiry, use count) chained under a per-parent-run root key held in S4's keystore. The child presents it to its own authority instance, which:
- verifies the chain;
- fetches the derivation record from the parent's ledger;
- checks revocation and the use count there.

The token is never the source of truth; the ledger is, so a restart re-derives it and a replayed token is refused once its use is recorded. This generalises P4r1 REQ-POS-716.

### 5.8 Interfaces

```ts
interface ChildRequest {
  child: RunId; definition: DefinitionRef; requested: GrantRequest[]   // omitted kinds are not granted
  isolation: 'shared-process' | 'process' | 'sandbox' | 'remote'       // W1 decides; recorded (P4r1 REQ-POS-717)
  attended: boolean; carve: Partial<BudgetVector>                      // carve resolved by K1's guard.onSpawn
}
interface Derivation {
  child: RunId; grantSetDigest: Digest; record: EventRef               // authority.grant.issued in the parent
  dropped: GrantRequest[]; token?: GrantToken                          // token only across processes (C1)
}
interface NarrowingProposal { drop?: GrantId[]; shrink?: { grant: GrantId; scope: Scope }[]
                              lower?: { grant: GrantId; to: 'ask' }[]; forbid?: ForbidRule[]
                              proposer: 'strategy' | 'model' | 'policy-generator' | 'principal' }
```

### 5.9 Failure and recovery

- **Uncovered required request.** Typed `spawn_refused` observation to the parent strategy (K1 §6.3 row 39); the parent decides.
- **Crash between derivation and child start.** The derivation exists and the child does not. W1 either starts the child from the recorded derivation or revokes it; it never derives twice for one child id.
- **Token loss.** Re-derive from the ledger; the old token's caveat names the derivation, whose use is recorded.

### 5.10 Acceptance criteria

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-S3-13 | A child requesting a scope outside its parent's grants gets it dropped or the spawn refused. Every child grant is contained in a parent grant. Omitted kinds are absent. Revoking a parent grant denies the child's next matching call with basis `forbid` or `default-deny` and a recorded cascade. | fixture-verified | C1 |
| AC-S3-14 | `narrow` applies with no ask and is recorded. A widening proposal yields an `ask` of class `principal`. A `plan-execute` run that narrowed before reading an injected page cannot call a tool outside its plan. | fixture-verified | C1 |
| AC-S3-15 | A child process restarted mid-run keeps its derived grants (rebuilt from the ledger). A replayed or altered grant token is refused. | fixture-verified | C1 |

**Tier and theses.** C1 with W1, apart from `narrow`, which is cheap enough for C0 but has no C0 consumer. T2 supports (attenuation is enforced by the same monitor and recorded); T7 supports (`derive` works for any `Spawner`).

---

## 6. Part S3-D — hosted participants: authority at the external boundary (brief question 3, second half)

### 6.1 Responsibility and boundary

The division of labour:
- **S3** defines what authority means for a black box: which grants it can hold, how they are enforced without its cooperation, how its own permission requests are decided, and which policies its fidelity record makes inadmissible.
- **H1** owns the adapters and the fidelity record.
- **H3** owns comparability annotations.
- **S4** owns the broker.

The rule is A3 F5's: the participant fills the harness slot, and the decision stays outside it.

### 6.2 The four points of contact

1. **The box.** The participant's grant set compiles into a `hosted-participant` placement profile (§4.8):
   - workspace read and write;
   - the participant's own install read-only;
   - nothing else on the filesystem;
   - network only to the broker plus granted destinations;
   - an isolated HOME and configuration directory;
   - no ambient credentials.

   This is H1 §3.9 rules 1–4, expressed as compiled grants. Ambient token locations must be absent from the participant's view by construction (a separate HOME, unmounted paths). H1's spot-check found host token files *present but unreadable* (EACCES; FND-H1-026), which holds only while the box's read rules hold, so the profile states those paths as forbids and the probe tests them (REQ-SEC-232).
2. **The egress broker.** The model route is a `model.call` grant authorised at admission. The broker enforces the pre-call budget gate (H1 F22, REQ-HST-132), and every other destination is a `net.connect` decision.
3. **Inbound permission requests.** The adapter maps each foreign request to `@2` requirements and calls the same `decide`. It answers with the narrowest option offered (§4.7 rule 8). The mapping is part of the adapter's fidelity record:

   | Foreign request | Requirements (`@2`) |
   |---|---|
   | Claude `Bash` / Codex `commandExecution` / ACP `execute` | `exec{commands: decomposed from the reported command (§4.6), cwd}` |
   | Claude `Edit`, `Write`, `MultiEdit` / Codex `fileChange` / ACP `edit`, `delete`, `move` | `fs.write{paths, mode}` |
   | Claude `Read` / ACP `read`, `search` (inside the workspace the participant usually decides without asking, H1 F2) | `fs.read{paths}`; the box is the read boundary |
   | Claude `WebFetch` / ACP `fetch` | `net.fetch{hosts}` (the broker or proxy enforces as well) |
   | a participant-side MCP tool | `mcp.call{server: participant-local id, tool}`; the server runs inside the box |
   | Codex permissions or network request | `net.connect` or `sandbox.weaken`, never answered with a policy amendment |
   | MCP elicitation through the participant | `principal.ask` |
   | anything unmapped | `_hosted.tool{adapter, tool}`, denied unless a grant names it exactly (§3.3 rule 1) |
4. **Interrupt and kill (designed here; OBS-H1-003).** After a hosted turn ends on an interrupt, or the participant misses `interruptDeadlineMs`, the host does four things:
   - it stops every process the participant started that is still running, through the box's process group, PID namespace or cgroup (H1 REQ-HST-104, REQ-HST-137);
   - it records how many it stopped and by which method, with `mediation: 'mediated'`;
   - until that record exists, it treats every in-flight effect it had approved as `unknown`;
   - while any participant process survives, it denies every new request from that participant.

   A participant's acknowledgement of an interrupt is never taken to mean that its commands stopped, because Codex's interrupt left an approved command alive in 3/3 runs (H1 F15). REQ-SEC-236.

### 6.3 The fidelity-compatibility check at admission

For a hosted run, admission maps each rule that needs *pre-execution* control (every `ask` grant, and every forbid on a kind the participant performs internally) to the strongest enforcement point the participant's fidelity record offers (H1 §5.2):

| Rule's kind | Enforced by, in order of preference | If none is available |
|---|---|---|
| `fs.read`, `fs.write` scopes | the box (H) | — (always available inside the box) |
| destinations, `net.*` | the box plus the broker or proxy (H) | — |
| `model.call`, budgets | the broker (H, F22) | refuse a pre-call budget policy (H1 REQ-HST-136) |
| `exec` with argument-level rules (prefix grants, argv forbids such as `git push`) | the decision point via the participant's requests (P, GR-5) | if GR-5 is `observe` or `none` (Codex under `on-request` with an external sandbox; H1 F15), refuse the policy with `refused/unsupported_requirement`, unless the operator records a downgrade that turns each such rule into the box or broker control it implies (for example `git push` → deny the git remote at egress) |
| sub-agents, plugins and hooks inside the participant | none from outside (GR-16; H1 §3.9 rule 7) | the box bounds them; the run is annotated by H3 |

- **Downgrade at run time.** If a conformance run or the live run observes a side effect with no preceding permission request (a file change with no request, H1's `hosting.fidelity.observed`), `authority` revokes every grant whose enforcement relied on GR-5 (`authority.grant.revoked{cause:'participant_fidelity'}`). Later requests are decided with basis `fidelity` (deny), and H3 annotates the run. REQ-SEC-234.
- **Participant controls.** A participant's own permission modes, settings and sandbox count as `participant` grade: trusted when the host asks for them, recorded, never the boundary (H1 F3, F25; P6 REQ-POS-620). Settings may only narrow, and a bypass mode makes the participant `observe-only` for pre-execution policy (H1 REQ-HST-122, REQ-HST-124; P8 REQ-POS-1001).

### 6.4 Answer to H1 open question 7 (the authority half; S7 decides the default)

Host-side auto-allow for read-only Codex commands under `approvalPolicy: 'untrusted'` is admissible under these rules:
- It is a `routine`-class permit grant over `exec` prefix patterns, decided by the host's `decide` from the *host's own* decomposition of the request's command (§4.6).
- The participant-reported `commandActions` is a hint, never the basis.
- It is never realised as a Codex exec-policy amendment or a session-wide accept, which would move the rule inside the participant and out of the ledger (H1 REQ-HST-125).
- The box remains the boundary, so a misclassified "read-only" command still cannot write outside the workspace or reach the network.

The allowlist is the same `readonly-commands@1` preset native `shell` uses (K3's classifier list). S7 decides whether it is on by default; OBS-S3-003 measures the approval rate with and without it.

### 6.5 Ledger

Decisions on hosted requests are ordinary `authority.decision.recorded` events with `origin:'hosted'`, the foreign request id as a surface field, and `mediation:'mediated'` (the host decided). The participant's report of what the effect then did is `reported` (A3 F9). The kill record of §6.2 item 4 is a `hosting` kind (H1 §3.5) that the monitor reads before it decides.

### 6.6 Acceptance criteria

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-S3-16 | For each first-class adapter and the ACP client, a host deny of a mapped `exec` and `fs.write` request blocks it, and an unmapped foreign tool is denied. | live-executed (H1 measured the deny path: Claude 15/15 SDK and 15/15 ACP, Codex 3/3); fixture-verified for the mapping | C1 |
| AC-S3-17 | A policy with an argv forbid for a Codex participant under `on-request` is refused at admission. With the recorded downgrade, it is compiled into an egress deny, and the attempted push fails at the box or broker. | fixture-verified | C1 |
| AC-S3-18 | After an interrupt with a long-running approved command and with a SIGTERM-ignoring command, the host stops all remaining participant processes, records the count and method as mediated, and denies requests until then (OBS-H1-003). | live-executed | C1 (build round 2) |

**Tier and theses.** C1 (Q-21 G1-4). T4 supports the structure (policy shared through the box, the broker and requests) and weakens equivalence (inside-the-box structure is ungoverned; GR-16). T2 supports (the box needs no cooperation).

---

## 7. Research mechanisms: what is practical at which tier (brief question 2)

| Mechanism | Source read | What Heniochos takes | Tier | Owner | Why not earlier or later |
|---|---|---|---|---|---|
| Reference monitor (tamper-proof, always invoked, verifiable) | Anderson 1972 (F1); A4 P-05 (HarnessHarness concept port, re-derived) | the monitor of §4, with each condition as an acceptance test; no model in the path; unknown class decided as irreversible | **C0** | S3 | it is the minimum that makes T2's "enforced" true for authority |
| Object-capability discipline: no ambient authority, designation with authority, interposition | Miller 2006 (F2) | seam injection (K7 §3.9); resource-bound handles; grants that name resource and rights; per-authorization profile extensions | **C0** (in-process discipline) | S3, K7 | free once seams exist; enforcement *across* the boundary is the OS sandbox |
| Caretaker revocation and membranes | Miller 2006 (F2) | parent links and cascading revocation (§5.3); the box and broker as a membrane around hosted participants; the component-host protocol as a membrane around third-party code | **C0** data model; **C1** use (W1, H1, K7 component hosts) | S3, W1, H1 | children and hosted runs are C1 |
| Deny-overrides, default-deny, order-independent decisions | Cedar (F3, F9); Codex execpolicy (F3) | the combination rule of §4.4 in a small own engine over closed forms | **C0** | S3 | — |
| A general policy engine (conditions, entities, validator) | Cedar WebAssembly build (F9) | the adopt candidate behind the same `DecisionPoint` | **C1** | S3, L3, X3 | 13 MB on every C0 path and an untested fit to requirement scopes (F9 counter-evidence) |
| Prefix rules over decomposed shell commands | Codex `execpolicy` and `bash.rs`; Zed; opencode (F4) | §4.6 | **C0** | S3 (L3 picks the parser) | the C0 `shell` tool needs it |
| Approval binding, classes, re-validation, durable pending state | MAF, AI SDK, Cloudflare, Kilo, Pydantic, DeepSeek Harness (F6) | §4.7 | **C0** (native runs) | S3, S7 | the C0 core has approvals (meta-plan §5 row 9) |
| Attenuable bearer tokens (caveats, chained MACs) | Macaroons (F8); Kilo's inheritance token (F7) | `heniochos/grant-token@1` for cross-process delegation | **C1** | S3, W1, S4 | C0 has no cross-process delegation |
| Argument-level allow and forbid rules with fallback | Progent (F9) | the C0 scope forms; regex conditions at C1 | **C0** forms; **C1** conditions | S3 | regex containment cost (F9) |
| Monotone policy updates (narrowing automatic, widening approved) | Progent (F9) | `narrow` and the widening-is-ask rule (§5.4) | **C1** | S3, K1 | no C0 consumer |
| LLM-generated or LLM-updated policies | Progent (F9) | only as narrowing proposals; never authority | **C2**, optional | S3, S5 | the monitor admits no model (A3 glossary) |
| Plan-then-execute, action-selector, map-reduce, dual LLM, context-minimisation | design-patterns paper (F12) | `plan-execute` plus `narrow`; `quarantined@1` children; per-composition presets | **C1** | K1, W1, S5 | the C0 coding agent cannot afford them (F12, F16) |
| Information-flow labels with trusted-action and permitted-flow policies; hiding and typed inspection | Fides (F11) | labels recorded at C0; P-T and P-F rules as policy forms | **C2** (C0 groundwork) | S5 | utility cost on a coding agent (F11 counter-evidence, F16) |
| Value-level capabilities in a planner interpreter | CaMeL (F10) | an optional control strategy on K1's code mode and K3's isolate, with provenance on values | **C2+** | S5 | 2.8× tokens, side channels, policy burden, every tool must take part (F10) |
| Model reviewers and classifiers | Qwen AUTO (P4 F21); Pydantic reviewer (P5 F9) | approvers for `routine` asks only, outside the monitor | **C1** | S7 | approval UX is S7's |
| In-realm isolation for semi-trusted JavaScript (Hardened JS compartments) | not read | candidate for a later in-process placement class | **unassessed** | K7, S6 | open question 6 |

HarnessHarness's reference-monitor concept (A4 P-05) is adopted whole:
- a deterministic decision point (C0);
- the decision recorded before commit (C0; §4.10);
- `unknown` risk treated as irreversible (C0; §4.4 step 1);
- children receiving authority only by delegation (C1; §5).

A4 O-07, an information-flow lattice on the C0 decision path, is avoided as A4 recommends, and its replacement is the C0 groundwork in REQ-SEC-239. Every element is re-derived from Anderson (F1), Miller (F2) and the accepted notes, not from prior-program material (Q-7).

## 8. Default presets (proposal; S7 owns modes, names and UX, E2 measures approval rates)

**`heniochos/preset/coding@1`** is the C0 reference coding agent's preset (U2) over `heniochos/floor@1`, with `defaults.unmatched: ask`.

| Kind | Mode and scope | Approval class | Rationale |
|---|---|---|---|
| `fs.read` | permit: workspace, run temp, system read-only paths, declared toolchain caches; forbid: `~/.ssh/**`, `~/.aws/**`, `~/.gnupg/**`, and the S4 list of credential stores; ask elsewhere | `routine` | reads outside the workspace are where secrets live (S1 F2: srt reads are open by default) |
| `fs.write` | permit: workspace and run temp, minus the floor's protected paths; ask elsewhere | `principal` | writes inside the boundary are recoverable; outside it they are not |
| `exec` | permit: `commands: 'opaque'`, `network: 'none'`, `pty: false`; `network: 'proxy'` follows the `net.connect` grants | — | the sandbox is the boundary (Q-41), so asking per command buys little (T2's UX claim; OBS-S3-003) |
| `sandbox.weaken` | ask | `human-interactive`, `once` | Q-41; S1 REQ-SEC-112 |
| `net.connect` | deny by default; ask for new destinations (interactive); permit the destinations S4's registry preset lists | `routine` (registries), `principal` (others) | egress is how injected agents exfiltrate (F16) |
| `mcp.call` | ask; `run` scope offered | `principal` (unadmitted servers) | unadmitted servers are irreversible and untrusted (K3 §7.7) |
| `secret.use` | deny | — | C0 rule: no secrets in context (meta-plan §5 row 20) |
| `budget.extend` | ask | `principal` | K1 §5.5 rule 9 |
| `model.call` (tool-made) | permit within budget, purpose-tagged | — | K1 REQ-KRN-133 |

The other presets:
- **`heniochos/preset/unattended@1`** (CI, evals, scheduled runs): no approval channel, so every `ask` is a typed deny; `sandbox.weaken` refused; egress limited to the model route and preset registries. Typical uses are E3 trials and K6 validators. It is the preset that S7's acceptance ("unattended mode never silently widens") is tested against.
- **`heniochos/preset/readonly-commands@1`:** a `routine` permit over the read-only `argv` forms K3's classifier allowlists. It is used for native `shell` re-execution rules and for host-side auto-allow of hosted read-only commands (§6.4); S7 decides whether it is on by default.
- **C1:** `quarantined@1`, `review@1` and `worker@1` (§5.6).

`risk` hints from tool definitions (K3 `AuthoritySpec.risk`) can only *raise* a preset's approval class (`high` → at least `principal`), never lower it or grant (K3 §3.10).

## 9. Answers to questions routed to S3

### 9.1 K3 open question 2 (capability vocabulary)
- **Adopt or restructure.** Restructured into `@2`: 13 kinds kept, `exec.unsandboxed` replaced by `sandbox.weaken`, and `net.connect` and `budget.extend` added, with a mechanical mapping (§3.3).
- **Presets per risk.** `risk` only raises the approval class (§8).
- **Shell permissioning over `exec.argv`.** §4.6.
- **Unknown kinds.** Denied (§3.3 rule 1).

### 9.2 FND-K1-017, the authority half
Durable until the deadline, re-validated on resume, an expired deadline a typed deny, and a typed deny on resume when there is no channel or the run resumed unattended (§4.7 rule 6). S7 decides deadlines and presentation.

### 9.3 R2 open question 9 (who may read content; key custody)
Reading or exporting captured content is a principal action, never a run's:
- **C0.** Content-bearing exports are recorded decisions.
- **C1.** Reads by principals other than the owner are decided and recorded in P-audit.
- **Keys.** The monitor never sees keys, and their custody stays with S4 and L6 (F18; REQ-SEC-241).

### 9.4 H1 open question 7 (host-side auto-allow for read-only Codex commands)
Admissible as a `routine` grant decided host-side from the host's own parse, never as a participant-side policy amendment (§6.4; REQ-SEC-237). S7 decides the default.

### 9.5 S1 open question 5 (integrate srt or compile over the primitives)
`authority` requires a backend that takes a complete, Heniochos-compiled profile in which every field is set explicitly, and a probe that reports per dimension (§4.8). srt can serve as that backend only behind a compiler that never leaves a field absent, because its library defaults leave the network open when `allowedDomains` is absent and return the command unwrapped when no rule is configured (FND-S1-001). The choice is S2's and X3's (with L3), and `authority` is indifferent to it.

### 9.6 Q-43 consequence (S3 owns the fallback plan)
§4.8, the paragraph on fallback when a backend disappears, and F17: refusal, then a remote backend (S2, C1), then a local VM backend (C2), then the per-call `human-interactive` weaken. There is no silent fallback (REQ-SEC-240).

### 9.7 OBS-S1-004 (srt's decider protocol; S4 owns it)
The monitor is designed to answer the proxy's compiled-table misses as `net.connect` decisions (§4.3 path 5). S4 maps the decider messages onto `decide` and `ProposedEffect{origin:'egress'}`.

### 9.8 Open findings routed to S3 (last row per id; the coordinator dispositions them)

| Finding | Where S3 addresses it | Remaining owner |
|---|---|---|
| FND-P2-011 (declared dependencies are not authority) | §3.1 boundary rule; §3.13 | — |
| FND-P3-011 (postures to avoid: no permission system; sandbox off; host exec full) | §8 presets over Q-41; §3.5 floor | S1, S6 |
| FND-P4-005 (an approval class auto-approvers cannot satisfy) | §4.7 `human-interactive`; REQ-SEC-218 | S7 (presence attestation) |
| FND-P4-006 (omitted subagent tools must mean none) | §5.2; REQ-SEC-224 | W1 |
| FND-P4r1-004 (Kilo fan-out: token, no budget, `.env` copy) | §5.2, §5.6, §5.7; REQ-SEC-225, REQ-SEC-229 | W1 |
| FND-P7-002 (approvals as in-run effect states) | §4.7 rules 1–6; REQ-SEC-217, REQ-SEC-221 | R3, S7 |
| FND-P7-009 (a policy backend with no match allows) | §4.4 step 6; REQ-SEC-210 | S4, T1 (telemetry halves) |
| FND-P9-002 (distinct capability for learned-context writes) | §3.3 `state.write`; §8; §5.6 `review@1` | I1 |
| FND-P9-009 (auto-approve defaults; self-scheduling) | §8; `state.write{store:'schedules'}` at C2 | R5 |
| FND-P8-001 (hosted ACP agents auto-approved) | §6.2–§6.3; REQ-SEC-231, REQ-SEC-233 | H1 |
| FND-P10-003 (permissive checkpoint deserialisation) | not authority's: decoding is R1/R2's data-only rule (P10 REQ-POS-1204) | R2 |
| FND-P11-011 (cline auto-approves without policy) | §4.4 default; REQ-SEC-210 | — |
| FND-S1-001 (srt absent-field defaults) | §4.8 absent fields compile to deny; §9.5 | S4 |
| FND-P12-008, FND-P12-010, FND-P12-014 (positioning: authority owned outside the harness; governed hosting) | §4, §6 | O1, H1 |
| FND-L1-004, FND-L1-018, FND-L1-019 (native helper, PTY, exec wrapper) | not authority's beyond the `pty` scope field and the probe; the helper protocol carries the compiled profile (§4.8) | S1r1, S2, K3 |
| FND-H1-002, FND-H1-006, FND-H1-007, FND-H1-015 (hosted decisions, budget-aware denials, interrupts, Codex policy) | §6; §4.4 step 4; REQ-SEC-231 to REQ-SEC-236 | H1, H3, S7 |
| FND-H1-026 (token files present but unreadable) | §6.2 item 1; REQ-SEC-232 | S4, S1r1 |
| FND-K3-001, FND-K3-003 (closed vocabularies; requirements from validated arguments) | §3.3, §4.5 | R3 (classes) |
| FND-K1-017 (approval durability) | §9.2 | S7 |

## 10. Observation obligations: readout

Last row per id read from `docs/planning/registers/observation-obligations.csv` at 2026-10-22T23:07:17Z. Two rows name S3.

| Obligation | Question (abridged) | Disposition | Evidence or reason |
|---|---|---|---|
| OBS-L1-002 | On Windows 11 24H2+, do Node SEA (with signtool), Bun compile, Bun.Terminal over ConPTY and a Rust helper behave as documented, and at what cost? | **re-owned** to L5, with the S1 Windows-tier follow-up of OBS-S1-002 (status stays `open`) | This session runs on a Linux VM with no Windows host. The required evidence is a measured Windows run at N ≥ 5 per condition, which no documentation can meet. Nothing in the authority model waits on it: grants compile to a backend-neutral profile, and Windows at C0 is a probe that reports `none` without a helper or MXC, so exec is refused (Q-42; F17). The obligation is about packaging and PTY behaviour, which L5 owns with L1's evidence, and it should be read out on the same machine as OBS-S1-002. |
| OBS-H1-003 | After a hosted interrupt leaves a command running, does the host stop every remaining participant process through the box, recorded as mediated? | **requirement designed; live measurement carried** to L7 (hosting conformance kit, build round 2) with H3 (status stays `open`) | Designed in §6.2 item 4 and REQ-SEC-236 (stop through the process group, PID namespace or cgroup after the turn ends or the deadline passes; record count and method as mediated; approved in-flight effects `unknown` until then; new requests denied while any process survives), with acceptance AC-S3-18. The live run per first-class adapter (a long command and a SIGTERM-ignoring command; process table before and after; ledger events) needs the adapters and the box, which exist only from build round 2, and paid participant runs beyond S3's mandate (no spike here). |

**New obligations:**
- OBS-S3-001: decision and compile latency (L7).
- OBS-S3-002: the shell parser's choice and cost (L3 with L7).
- OBS-S3-003: approval rate under the default preset, with and without `readonly-commands@1`, which is the UX half of T2 (E2 with S7).

Their rows are in the closing section.

## 11. Theses and outline obligations

| Thesis | Verdict from S3 | Basis |
|---|---|---|
| T1 one logical ledger | **supports** | Every grant and decision is a family-6 fact that P-audit can recompute (§3.9, §4.4) |
| T2 enforced safety by default | **supports, with stated limits** | Deterministic, default-deny monitor, always invoked, compiled into the sandbox and egress enforcement, refusing unenforceable grants (F1, F5, F15). The limits are bounded impact rather than injection resistance at C0 (F16), and the UX half (approval rate) is unmeasured (OBS-S3-003) |
| T3 harness as an experimental factor | **supports, narrowly** | Policy and preset digests are recorded run settings and can be factors with matched values (K7 REQ-KRN-230). The monitor itself is a bound seam, not an ablatable slot (K7 F5) |
| T4 hosted participants | **supports the structure; weakens equivalence** | One monitor decides hosted requests through the box, the broker and mapped requests (§6). What happens inside the box is governed only by confinement (GR-16) |
| T5, T6 | **not tested** | — |
| T7 library of parts | **supports** | `authority` depends on `contracts` only and adopts standalone in a hand-rolled loop (§3.8; AC-S3-1) |
| T8 integration as moat | **neutral** | Cedar's WebAssembly build is an integration candidate (C1) |
| T9 TS-first for systems layers | **supports for this layer** | The monitor and compiler are pure TypeScript; enforcement's native code stays S1's (S1 F26). The shell parser may be WebAssembly (OBS-S3-002) |
| T10 small live core first | **supports, with a size warning** | C0 authority is one part with closed forms, but the census, the decision-table fixture and the enforceability cases add C0 test work (AC-S3-6 to AC-S3-8) |

| Outline obligation | How this note discharges it |
|---|---|
| OL-008 (include sandboxing) | **Authority side discharged:** weaker sandbox modes exist only as named, principal-approved, recorded grants (`sandbox.weaken`); the sandbox profile is compiled from the run's grants with absent fields denying; the backend fallback order (Q-43) and the Windows refusal (Q-42) are fixed. The mechanisms themselves stay S1's and S2's. |
| OL-031 (H2: enforced, default-on safety in a TS-first stack with acceptable UX) | **Enforcement half discharged for authority** (F1, F5, F15; REQ-SEC-200 to REQ-SEC-216): one deterministic monitor, default deny, compiled into enforcement, TS-only. **UX half carried** as a hypothesis: asking only at boundary crossings keeps approvals rare (§8; OBS-S3-003 is the measurement). S1, S1r1, S2, S4, S5 and S7 hold the rest. |

---

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | How does "the model proposes, the runtime confers authority" become concrete: capability tokens, a policy language, decision points? | §1 item 1; §3 (vocabulary, scopes, grants, floor, policy document, compiler); §4 (monitor, inventory, algorithm, approvals, enforcement compile); F1–F6, F9, F15 | answered. Tokens: a grant table at C0, attenuable tokens at C1 (F8). Language: `heniochos/policy@1` C0 forms, Cedar candidate at C1 (F9). Decision points: twelve paths (§4.3) |
| 2 | Which research mechanisms (CaMeL, Fides, capability security, HarnessHarness reference-monitor concepts) are practical for v1 against later tiers? | §7 (tier table); F1, F2, F8–F12, F16 | answered. Utility costs for a *coding* agent are derivations, not measurements (F16) |
| 3 | How does authority apply to subagents (attenuation) and to hosted black-box participants (external boundary only)? | §5 (derive, cascade, narrowing, cells, presets, tokens); §6 (box, broker, mapped requests, fidelity check, interrupt-and-kill); F7, F13 | answered. Child authority is C1 with W1; hosted is C1 with H1. The live kill measurement is carried (OBS-H1-003) |
| D | Design note with a capability model, policy decision flow and tier assignment | §3, §4 (with Mermaid machines §3.10, §4.11), §7 | delivered |
| A | Each tool effect class (K3/R3) maps to a capability check | §4.5 table; `docs/design/S3_artifacts/effect-class-capability-map.csv` (23 rows covering every K3 built-in, MCP, spawn, state writes, budget extension and egress); F14; AC-S3-8 | met against K3's `heniochos/effect-class@1`; R3 confirms the classes (open question 1) |
| OBS | OBS-L1-002 and OBS-H1-003 | §10 | dispositioned (re-owned; designed and carried) |
| Routed | K3 open question 2; FND-K1-017; R2 open question 9; H1 open question 7; S1 open question 5; Q-43 fallback; OBS-S1-004 | §9.1–§9.7 | answered (authority halves) |

## What I did not examine

- **Hardened JavaScript (SES, lockdown, compartments)** as an in-realm boundary for semi-trusted components. Not read. Disposition: open question 6 (K7 and S6).
- **Other credential and policy systems.** Biscuit tokens, OPA/Rego and XACML were not read; Cedar's own related-work comparison is the only view of the last two. Disposition: L3 and X3, if the C1 engine choice reopens.
- **Cedar's fit to requirement scopes.** `@cedar-policy/cedar-wasm` was not installed or run; only registry metadata was read. Disposition: L3 review at C1 (open question 7).
- **Codex beyond four files.** `execpolicy` parser (Starlark), `amend.rs`, `is_dangerous_command.rs` and the PowerShell parsers were not read. Only `decision.rs`, `rule.rs`, `policy.rs` and `bash.rs` were. Disposition: not needed for the contract; L3 reads the parser if Heniochos ports Codex's rule language.
- **Other permission code.** Zed, Kilo, Qwen, cline, Pydantic, MAF, Cloudflare and AI SDK permission code was used only through the accepted notes that read it (P4, P4r1, P5, P7, P8, P11). Disposition: accepted-note evidence.
- **Claude Code permission internals.** Docs-only by rule (Q-27), through P6 and H1. Disposition: H1's measurements stand in.
- **Benchmarks.** No benchmark or attack suite was run, and the utility and attack figures are the papers' own (AgentDojo). Disposition: S5 and E2 (red-team suites); OBS-S3-003 for approval rates.
- **Any implementation.** No monitor or compiler was built and nothing was timed. Disposition: OBS-S3-001 and OBS-S3-002 (L7, L3).
- **Paper appendices.** Not read: CaMeL's (full policies, side-channel details), Fides's (proofs, per-model tables), Progent's (sample policies, adaptive attacks, integration modes) and the design-patterns paper's best-practice appendix. Disposition: S5 reads them when it designs blocking defences.
- **Macaroons beyond the construction.** Third-party caveats, the authorisation-logic formalisation and the performance section were not read. Disposition: W1 and S4 at C1, if `grant-token@1` needs third-party caveats.
- **Anderson's report beyond the reference-monitor passage.** Only Vol. II §3.4, p. 16 was read. **Miller's thesis Parts III and IV** (concurrency control, Polaris) were not read. Disposition: not needed.
- **Windows behaviour.** No Windows host. Disposition: OBS-L1-002 re-owned to L5 with OBS-S1-002 (§10).
- **The live hosted kill.** Disposition: OBS-H1-003 carried to L7 with H3 (§10).
- **MCP authorization pages and OAuth flows.** Disposition: S4.
- **Team-server content-read policy and RBAC.** Disposition: L6 and U4 (F18 sets only the authority rule).

## Open questions

No operator ruling is required, and no §Q row is proposed. Each question names its resolving unit.

1. **R3: effect classes and class rules.**
   - Confirm `heniochos/effect-class@1` and the class rules of §4.5: re-validation on re-dispatch and re-execution, compensation pre-authorisation, single-use authorizations for `irreversible`.
   - Say whether a `pure` call's permit folds into its intent record or stays a separate event.
2. **R2: event kinds.**
   - Accept `authority.grants.bound` (or fold it into `compose.plan.bound`), `authority.grant.issued` and `authority.grant.revoked`.
   - Accept the payloads of §3.9, in which argument-derived scopes and previews are captured content by reference.
   - Accept the closed basis vocabulary.
3. **S7: modes, UX and defaults.**
   - Whether `coding@1` permits opaque sandboxed commands without asking (§8).
   - Approval-class presentation, deadlines, and standing-approval persistence and its scope.
   - Whether automated reviewers may answer `routine` asks.
   - Whether `readonly-commands@1` is on by default for hosted Codex (§6.4).
4. **S7 with L6: presence attestation for `human-interactive`.** What makes an answer attested as coming from a live human on a surface bound to the run's principal: server-side session checks, an OS prompt, a device-bound signature (P4 F16 counter-evidence)?
5. **S4: egress and secrets.**
   - How the proxy behaves on an `ask` destination (hold the connection, or refuse and record).
   - The mapping of srt's decider protocol onto `decide` (OBS-S1-004).
   - Per-destination method and path rules for allowlisted registries (F16 counter-evidence).
   - `secret.use` destination binding.
   - Custody of the per-run root key for `grant-token@1`.
6. **K7 with S6: in-realm isolation.** Should Hardened JavaScript compartments become a placement class between `in-process` and `component-host` for semi-trusted components? Unassessed here.
7. **L3, then X3: dependencies.**
   - The shell parser (tree-sitter-bash in WebAssembly, or a pure-TS grammar).
   - Cedar's WebAssembly build as the C1 engine (13 MB; 4.13.0 eligible under the 7-day floor, 4.14.0 not at the stamp).
   - Record both as ADR candidates.
8. **W1: child authority.** Adopt `derive` (§5.2), child approval routing, isolation classes per child (P4r1 REQ-POS-717) and `grant-token@1` for child processes.
9. **H1 and H3: hosted mappings.**
   - Put the foreign-request mapping tables (§6.2 item 3) into each adapter's fidelity record.
   - Turn the fidelity-compatibility outcomes (§6.3) into comparability annotations.
   - Add a downgrade-detection case to the hosting conformance kit.
10. **K3 and X1: vocabulary sync.**
    - `@2` adds `commands` to `shell`'s `exec` requirement, `destination` to `secret.use` and `bindings` to `code.exec`.
    - `exec.unsandboxed` maps to `exec` plus `sandbox.weaken`.
    - K3 is frozen, so the coordinator annotates it or X1 syncs the vocabulary across K3, K7 §5.4 and S1 REQ-SEC-112's wording.
11. **K1: the kernel's side of the seam.**
    - Pass `DecisionContext` facts (mode, channel, budget exhaustion, integrity) to `decide`.
    - Route `budget.extension` as `budget.extend`.
    - Hand the `Authorization` to `ExecHandle`.
    - Map persistent monitor faults to the seam-fault outcome with cause `infrastructure` (§4.12).
12. **S1, S2 and S1r1: the backend's side.**
    - Accept the profile input as base plus per-authorization extensions (§4.8).
    - Report probe results per dimension, including whether reads can be denied below the read roots.
    - Extend the protected-path probe to policy files.
    - Implement `Authorization` checks in `ExecHandle`.
13. **S5: label rules.** Define trusted-action and permitted-flow rule forms over the recorded labels, and the exact meaning of `untrustedSinceTrustedInput` (REQ-SEC-239).
14. **U1: packaging.** `authority` depends on `contracts` only; the policy loader shares K7's safe parser.
15. **L7: authority conformance.** The authority kit (S0–S4), the decision-table fixture, the census check and OBS-S3-001.
16. **E2 with S7: approval rates.** OBS-S3-003 measures the UX half of T2.

## Spec requirements emitted

Proposed, within REQ-SEC-200 … REQ-SEC-299. 42 ids are used (REQ-SEC-200 … REQ-SEC-241), and REQ-SEC-242 … REQ-SEC-299 are unused.

**Capability model (§3)**
- REQ-SEC-200 — `authority` holds every run's grants in a per-run grant table that only it can mint into. The table lives outside model context and outside every sandbox-writable or repository-controlled surface. Every grant has a ledger record before it can match. · fixture-verified · C0 · F1, F2
- REQ-SEC-201 — No run-time input (model output, tool output, steering input, strategy, hosted participant setting, repository or definition layer) can add a grant, lift the floor, raise a mode or change a run's compiled enforcement. A grant set changes only through approval minting (§4.7), derivation and self-narrowing (§5) and operator revocation, each recorded. · fixture-verified · C0 · F1, F16
- REQ-SEC-205 — `authority` depends on `contracts` only and adopts standalone. A hand-rolled loop with an in-memory sink gets recorded decisions, a floor and approvals bound to the call. Parts receive only injected seams, tools act through resource-bound handles rather than ambient namespaces, and a grant names its resource and rights together. · fixture-verified (kit S0–S4) · C0 · F2
- REQ-SEC-206 — Requirements and grants use the closed vocabulary `heniochos/capability@2` (16 kinds: `fs.read`, `fs.write`, `exec`, `sandbox.weaken`, `net.fetch`, `net.connect`, `net.search`, `browser`, `mcp.call`, `model.call`, `secret.use`, `principal.ask`, `spawn`, `code.exec`, `state.write`, `budget.extend`). `@1`'s `exec.unsandboxed` maps to `exec` plus `sandbox.weaken{mode:'none'}`. An unknown kind is denied, and the vocabulary id is recorded per run. · fixture-verified · C0 · F3, F14
- REQ-SEC-207 — Scopes are closed structured forms: `PathSet` with `except`, `HostPortSet`, `ArgvPattern` or `opaque`, `ToolRef`, `McpRef`, enumerations, numeric bounds, `DefinitionRef`. One total, decidable containment function serves both matching and attenuation. Free text is never a scope, and regular-expression conditions are C1 and attenuable only to literal members. · fixture-verified · C0 · F9
- REQ-SEC-208 — Policy is the data-only document `heniochos/policy@1`, layered operator, user, definition, repository, run. Definition layers only request and repository layers only tighten, and a widening layer is rejected whole. Requests outside operator and user grants become `ask` grants in interactive runs, and refuse admission in unattended runs when marked required. · fixture-verified · C0 (C1 for definition documents, K7) · F5, F9
- REQ-SEC-209 — Principal actions (`content.read`, `content.export`, `approval.answer`, `policy.write`, `grant.revoke`) form a separate vocabulary decided with a principal subject, and no run can ever hold one. · engineered (invariant at C0); fixture-verified · C1 · F18
- REQ-SEC-211 — The floor `heniochos/floor@1` denies, among others: writes to protected configuration and VCS paths inside writable roots; `git push`, forced pushes and history rewrites; secret use without a destination binding; writes to another principal's store; and unsandboxed execution in unattended runs. Only an operator-scope policy can change the floor, at admission, and the change is recorded. · fixture-verified · C0 · F3
- REQ-SEC-223 — Authority events (`authority.grants.bound`, `.decision.recorded`, `.approval.requested`, `.approval.resolved`, `.grant.issued`, `.grant.revoked`) are durable with audit retention. Their bodies carry structural fields, digests and a closed basis vocabulary. Argument-derived scopes and previews are captured content by reference, so erasure removes them and leaves the chain verifiable. · fixture-verified · C0 · F18 (R2 F13)

**Reference monitor and decision flow (§4)**
- REQ-SEC-202 — Complete mediation: every effect path of §4.3 reaches `DecisionPoint`, or an enforcement point compiled from the same grant set. A ledger census verifies that every dispatched effect and every proxied connection traces to a permit in a committed group. With `decide` wired, `ExecHandle` and `EffectGate` refuse an absent, unverified, reused or mismatched `Authorization`. · fixture-verified; live-executed · C0 · F1, F15
- REQ-SEC-203 — `decide` is a pure, total, deterministic function of the proposed effect, the grant-set version, the floor and recorded context facts, with no I/O, no model and no user code. A monitor fault is a recorded deny. P-audit recomputation of recorded decisions reproduces them. · fixture-verified · C0 · F1, F15
- REQ-SEC-204 — Effect-class rules (§4.5):
  - a `pure` call with no requirements is permitted without a grant lookup and recorded;
  - re-executing an `observe` call and re-dispatching an `idempotent` call are re-validated against the current grants and the approved digests;
  - a `compensable` call is decided as `irreversible` unless its compensation's requirements are permitted;
  - an `irreversible` or unknown-class call gets a single-use authorization, and its asks need at least the `principal` class.

  · fixture-verified · C0 · F14
- REQ-SEC-210 — Verdicts combine per requirement and across requirements as deny > ask > permit, independent of rule order. An unmatched requirement asks only when an approval channel is bound and the run is interactive; otherwise it is a typed deny. A matched `ask` with no approver is a typed deny. · fixture-verified · C0 · F3
- REQ-SEC-212 — Decision hooks may only narrow (a permit to an ask or a deny, an ask to a deny), never rewrite a call, and a throwing hook denies. · fixture-verified · C1 · F3
- REQ-SEC-213 — `exec` requirements decompose a command string into word-only simple commands joined by `&&`, `||`, `;` or `|`, and anything else is `opaque`. A prefix grant matches only when every decomposed command matches, the most restrictive mode over the commands wins, and `opaque` matches only an `opaque` grant. · fixture-verified · C0 · F4
- REQ-SEC-214 — Floor and forbid rules also match literal words extracted from opaque scripts. Interpreter and wrapper first tokens (`sh`, `bash`, `env`, `xargs`, `sudo`, `python`, `node`, `npx` and the like) are never prefix-allowable without a grant naming them. The parser's version is part of `monitorVersion`. · fixture-verified · C0 · F4
- REQ-SEC-215 — One compile per grant-set version produces three artifacts, each stamped with the grant-set digest: the monitor table; a backend-neutral sandbox profile per placement (base plus per-authorization extensions); and the egress policy. An absent field compiles to its deny value. · fixture-verified · C0 · F2, F5
- REQ-SEC-216 — An enforceability check runs at admission and on every grant-set change. Its issues are `unenforceable_forbid`, `unenforceable_bound`, `backend_dimension_missing` and `widening_layer`, judged per dimension against the sandbox probe, and any issue refuses with a typed reason. · fixture-verified · C0 · F5, F17
- REQ-SEC-217 — An `ask` creates a durable pending-approval effect state carrying the effect ordinal, the call and requirement digests, a preview reference that is never a truncation of what executes, an approval class and a deadline. An expired deadline is a recorded typed deny. · fixture-verified · C0 · F6
- REQ-SEC-218 — Approval classes (`routine`, `principal`, `human-interactive`) name which approver kinds may answer `approve`, and any approver kind may answer `deny`. `sandbox.weaken` requires `human-interactive` with scope `once`, automated reviewers may approve only `routine` asks, and the decider kind is recorded. · fixture-verified · C0 · F6
- REQ-SEC-219 — An answer is valid only when it names the approval id and its binding digest matches the recorded request; a mismatch is rejected and recorded. After an approval the monitor re-validates against the current grant set before it permits. · fixture-verified · C0 · F6
- REQ-SEC-220 — A `run` or `standing` answer mints a grant whose scope lies between the request's normalised scope and the matched `ask` grant's scope. The mint carves that scope out of the `ask` grant. A standing grant binds a tool identity with a version or digest and an argument pattern, and reloads at the next admission as a user-layer grant subject to the floor. · fixture-verified · C0 (run scope); C1 (standing, with S7) · F6
- REQ-SEC-221 — On resume, pending approvals and recorded-but-undispatched permits are re-validated, and an answer recorded before the crash is honoured only if re-validation passes. An unanswered request stays pending while its deadline has not passed and the run has a channel. It becomes a typed deny (`resume-invalidated`) when the run resumes unattended or without a channel. · fixture-verified · C0 · F6 (FND-K1-017)
- REQ-SEC-222 — Mid-run grant changes follow the monotone rule: a narrowing applies at once and is recorded, and a widening is an `ask` of class `principal`. Model- or generator-proposed policies enter only as such proposals. · fixture-verified · C1 · F9
- REQ-SEC-238 — The C0 default preset bounds an injected agent's impact:
  - egress denied by default;
  - writes confined to the workspace minus protected paths;
  - credential stores unreadable;
  - every boundary crossing (weaker sandbox mode, new destination, unadmitted MCP server, write outside the roots) behind an approval class the agent cannot satisfy.

  X2 scenario S-e is walked against it. · live-executed · C0 · F16
- REQ-SEC-239 — Every tool result carries a trust label (K3 `outputTrust`), and each decision records the run's integrity facts (`untrustedSinceTrustedInput`, a label summary) in its context. At C0 the facts are recorded, not enforced, so S5 can add trusted-action and permitted-flow rules without changing `DecisionPoint`. · engineered · C0 (record) / C2 (rules, S5) · F11
- REQ-SEC-240 — Authority compiles to a backend-neutral profile and admits exec only when the bound backend's probe reports enforcement for every dimension the profile uses. When a backend disappears (for example `/usr/bin/sandbox-exec`) or is absent (Windows without a helper or MXC), runs are refused. The fallback order is a remote backend (S2, C1), then a local VM backend (C2), then a per-call `human-interactive` `sandbox.weaken`; there is no silent unsandboxed fallback. · fixture-verified · C0 (refusal) / C1 (remote fallback) · F17 (Q-42, Q-43)
- REQ-SEC-241 — Reading or exporting captured content is a principal action. A content-bearing export is a recorded authority decision at C0. At C1, reads by principals other than the owner are decided and recorded in P-audit. The monitor never sees keys. · fixture-verified · C0 (exports) / C1 (reads) · F18

**Attenuation (§5)**
- REQ-SEC-224 — A child's grants are derived from its parent's: each child grant is contained in a parent grant and takes the more restrictive mode. The child inherits the parent's floor and forbids, an omitted kind is not granted, and an uncovered required request refuses the spawn with a typed observation. · fixture-verified · C1 · F7
- REQ-SEC-225 — A derivation is recorded in the parent's ledger before the child's first event, and the child's header references it, so it survives a restart of either. · fixture-verified · C1 · F7
- REQ-SEC-226 — Revoking a grant revokes every grant derived from it in every descendant. The revocation is recorded in each, and a parent run's end revokes its children's derived grants. · fixture-verified · C1 · F2, F7
- REQ-SEC-227 — A child's asks route to its parent's approval channel tagged with the child run id, and the asks of unattended or background children are typed denies. · fixture-verified · C1 · F7
- REQ-SEC-228 — A code-mode cell's whole authority is `code.exec{bindings}`, and each nested call is decided on its own against the run's grants. The isolate is never counted as the sandbox. · fixture-verified · C1 · F2 (K3 §8)
- REQ-SEC-229 — Where authority crosses a process, the grant travels as `heniochos/grant-token@1`: a chained MAC over the derivation id with first-party caveats, rooted in a per-run key in S4's keystore. Verification also checks the ledger for revocation and use counts, and the token is never the source of truth. · fixture-verified · C1 · F8

**Hosted participants (§6)**
- REQ-SEC-230 — A hosted participant's grants compile into its `hosted-participant` box profile: workspace read and write, its install read-only, nothing else on the filesystem; network only to the broker and granted destinations; an isolated HOME and configuration; no ambient credentials. · live-executed · C1 · F13
- REQ-SEC-231 — Adapters map each foreign permission request to `@2` requirements through a mapping declared in the fidelity record, and an unmapped tool becomes `_hosted.tool`, denied unless a grant names it. Answers use the narrowest option offered, never a session-wide or policy-amending one. · fixture-verified; live-executed (deny path) · C1 · F13
- REQ-SEC-232 — Known ambient credential and configuration locations are forbids in the hosted profile, and the probe checks them unreachable. Absent is the target; unreadable is acceptable only while the box's read rules hold (FND-H1-026). · live-executed · C1 · F13
- REQ-SEC-233 — At admission, each rule that needs pre-execution control for a hosted participant is mapped to the strongest enforcement point its fidelity record offers (decision point, box, broker). A rule with none is refused (`refused/unsupported_requirement`) unless the operator records a downgrade to the box or broker control it implies. · fixture-verified · C1 · F13
- REQ-SEC-234 — A fidelity downgrade observed at run time (a side effect with no preceding request) revokes every grant whose enforcement relied on the decision point, and later requests from that participant are denied with basis `fidelity`. · fixture-verified · C1 · F13
- REQ-SEC-235 — A participant's own permission modes, settings and sandbox count as participant-grade enforcement: recorded, never the boundary. A bypass mode makes the participant `observe-only` for pre-execution policy. · fixture-verified · C1 · F13
- REQ-SEC-236 — After a hosted turn ends on an interrupt, or the participant misses its interrupt deadline, the host stops every remaining participant process through the box's process group, PID namespace or cgroup. It records the count and method as mediated. Until that record exists it treats approved in-flight effects as `unknown`, and while any participant process survives it denies new requests from the participant. · live-executed · C1 (build round 2) · F13 (OBS-H1-003)
- REQ-SEC-237 — Host-side auto-allow for hosted read-only commands is a `routine` grant decided from the host's own decomposition of the reported command. The participant's command classification is a hint only, and the allow is never realised as a participant-side policy amendment. · fixture-verified · C1 · F4, F13

## Proposed register entries

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-S3-001,https://arxiv.org/html/2503.18813v2,Defeating Prompt Injections by Design (CaMeL),"Debenedetti et al. (arXiv)",2026-10-22T23:09:16Z,"arXiv 2503.18813v2 (2025-06-24); raw sha256 3a9e90ed424864eb2a83c0618c257cc71e25eda0daa520d5a0b71dd7004c4045",paper,"Sections 1-11 read in a text conversion (docs/planning/work/S3/fetch/fetch-log.txt); appendices not read; results are AgentDojo-only; text kept outside the repository"
SRC-S3-002,https://arxiv.org/html/2505.23643,Securing AI Agents with Information-Flow Control (Fides),"Costa et al., Microsoft (arXiv)",2026-10-22T23:09:17Z,"arXiv 2505.23643v2 (2025-09-03; the unversioned HTML URL served v2); raw sha256 14e3c7c78e1c6f626f44b44fe4ec72399babc915d75b58dbe4eaa43c3ff30380",paper,"Sections 1-8 read; proofs and appendix tables not read; AgentDojo-only"
SRC-S3-003,https://arxiv.org/html/2504.11703v3,Progent: Securing AI Agents with Privilege Control,"Shi et al. (arXiv)",2026-10-22T23:10:33Z,"arXiv 2504.11703v3 (2026-05-14); raw sha256 2e7e468a3ce451e1a167ba12f6c8fafd09021d99145fc71e50190385de2dfe1c",paper,"Abstract, threat model and defence scope, sections 4.1-4.2 read; SMT comparison, evaluation and appendices not read"
SRC-S3-004,https://arxiv.org/html/2506.08837v3,Design Patterns for Securing LLM Agents against Prompt Injections,"Beurer-Kellner et al. (arXiv)",2026-10-22T23:10:33Z,"arXiv 2506.08837v3 (2025-06-27); raw sha256 d60f2c679cc82385eae43e2a60fbaada401d5360602d00647dc3eccd9c7a501d",paper,"Abstract, section 3.1, case 4.10 (software engineering agent) and conclusions read; other case studies skimmed by heading; best-practice appendix not read; design analyses, not measurements"
SRC-S3-005,https://arxiv.org/html/2403.04651v2,"Cedar: A New Language for Expressive, Fast, Safe, and Analyzable Authorization (Extended Version)","Cutler et al. (arXiv)",2026-10-22T23:10:34Z,"arXiv 2403.04651v2 (2024-03-08); raw sha256 af2154f59b901694ea74890052a7c5f4c29f97022bcad3cb5ef61d379c52728b",paper,"Introduction, sections 2.4 and 3.5 (safety properties) and the related-work comparison read; formal semantics and evaluation not read; language version at publication, not the 4.x package"
SRC-S3-006,http://www.erights.org/talks/thesis/markm-thesis.pdf,Robust Composition: Towards a Unified Approach to Access Control and Concurrency Control,"M. S. Miller, Johns Hopkins University (PhD thesis)",2026-10-22T23:11:39Z,"May 2006; raw sha256 ec1850bb8dc0627202d8d19dbcea6a79efb8db7bb2b98c8876f1548cd319f3d3",paper,"Chapters 2-3 and sections 9.2-9.3 read; Parts III-IV not read"
SRC-S3-007,https://csrc.nist.gov/files/pubs/conference/1998/10/08/proceedings-of-the-21st-nissc-1998/final/docs/early-cs-papers/ande72.pdf,"Computer Security Technology Planning Study, Vol. II (ESD-TR-73-51)","J. P. Anderson, USAF Electronic Systems Division (via NIST CSRC)",2026-10-22T23:11:40Z,"October 1972; raw sha256 a2065d604f8e6eb300a8bdeea64075e86384aa80511b180d50db3d5fd1540b36",paper,"Primary source behind A4's tertiary SRC-A4-044; only section 3.4 (p. 16, reference monitor and the three principles) read; OCR text conversion"
SRC-S3-008,https://www.ndss-symposium.org/wp-content/uploads/2017/09/04_3_1.pdf,Macaroons: Cookies with Contextual Caveats for Decentralized Authorization in the Cloud,"Birgisson et al., NDSS 2014 (Internet Society)",2026-10-22T23:12:29Z,"NDSS 2014; raw sha256 faea0d28bc33a27d625aee6ba6111c464419abf161ba3a09f9d82db4e6245c59",paper,"Abstract, introduction and section II (construction, attenuation) read; formalisation, third-party caveat protocol and evaluation not read; storage.googleapis.com copy returned 403"
SRC-S3-009,https://www.npmjs.com/package/@cedar-policy/cedar-wasm,@cedar-policy/cedar-wasm registry metadata,"npm registry (cedar-policy)",2026-10-22T23:13:14Z,"4.13.0 dist.shasum ad216e17a4a23888ff7912784b26c5018000206d (published 2026-09-15, 13,070,753 bytes unpacked); 4.14.0 dist.shasum a7e31d4311900e0d897a7ad01055050d4950097e (published 2026-10-19)",official-docs,"Metadata only (npm view); package not installed, run or inspected; licence as reported (Apache-2.0)"
```

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-S3-001,S3,major,"The reference monitor (Anderson 1972, primary) validates every reference against the subject's authorisations and must be tamper-proof, always invoked and small enough to verify; Heniochos makes each condition a checkable property of authority",open,"F1 (paper; upgrades A4's tertiary SRC-A4-044; A4 P-05 port re-derived)","S3 (REQ-SEC-200 to REQ-SEC-203); L7 (census and decision-table fixtures)",docs/design/S3_authority_capabilities.md#f1
FND-S3-002,S3,minor,"Object-capability rules adopted: no ambient authority, designation bundled with permission, attenuation by interposition, caretaker revocation and membranes; in-process they are a discipline, the OS sandbox is the boundary",open,"F2 (Miller 2006 sections 2.2, 3, 9.2-9.3; Figure 9.3)","S3; K7 (seam injection); W1, H1 (membranes) (REQ-SEC-205, REQ-SEC-226)",docs/design/S3_authority_capabilities.md#f2
FND-S3-003,S3,major,"Incumbents combine rules most-restrictive (Codex), last-match with a hook that can change non-denied effects (opencode) or sequentially with default allow (Omnigent); several default to allow (cline, AI SDK OPA, Deep Agents); Heniochos uses deny-overrides, order-independent, default ask-or-deny, narrowing-only hooks and no call rewriting",open,"F3 (codex execpolicy decision.rs, policy.rs; opencode permission.ts; omnigent runner/policy.py at pins; Cedar section 2.4 and 3.5; P11 F11, P7 F16, P5 F23, P6 F28)","S3 (REQ-SEC-210 to REQ-SEC-212)",docs/design/S3_authority_capabilities.md#f3
FND-S3-004,S3,major,"Shell commands are matched only after decomposition into word-only commands joined by safe operators; prefix grants must match every command; opaque scripts match only opaque grants; forbids see through opacity; interpreters need explicit grants",open,"F4 (codex bash.rs and rule.rs at pin; P8 F44 Zed; P4 F7 opencode; K3 AC-K3-15)","S3; L3 (parser; OBS-S3-002); K3 (commands field) (REQ-SEC-213, REQ-SEC-214)",docs/design/S3_authority_capabilities.md#f4
FND-S3-005,S3,major,"Declared-but-unenforced authority silently widens (Cloudflare extension network lists, srt absent fields, DeepSeek Harness ctx.get, open reads under opaque exec); Heniochos compiles grants into monitor table, sandbox profile and egress policy at once and refuses unenforceable combinations at admission",open,"F5 (P7 F5; S1 F2 / FND-S1-001; P2 F24; S1 matrix; P5 F23; derivation)","S3; S1, S2 (profile input and per-dimension probe); S4 (egress policy) (REQ-SEC-215, REQ-SEC-216)",docs/design/S3_authority_capabilities.md#f5
FND-S3-006,S3,major,"Approvals: durable pending effect states bound to approval id and digests, three approval classes naming admissible approver kinds, re-validation before dispatch and on resume, deadlines as typed denies, automated reviewers as approvers outside the monitor; reconciles FND-K1-017's authority half",open,"F6 (P5 F29, F9; P7 F4, F16; P4 F16, F21; P2 F8; S1 REQ-SEC-112; K1 §6.3 row 21)","S3; S7 (channels, deadlines, presence attestation, UX); R3 (REQ-SEC-217 to REQ-SEC-221)",docs/design/S3_authority_capabilities.md#f6
FND-S3-007,S3,major,"Child authority: grants derived by containment with the more restrictive mode, inherited floor and forbids, omitted means none, derivation recorded in the parent before the child starts, cascading revocation, child asks routed to the parent; no incumbent combines these and none slices budgets",open,"F7 (P4r1 F17, F18; P4 F25; P9 F2; P7 F23; K1 INV-7)","W1 (adopts); S3 (REQ-SEC-224 to REQ-SEC-228)",docs/design/S3_authority_capabilities.md#f7
FND-S3-008,S3,minor,"Attenuable bearer tokens (macaroon-style chained MACs with caveats) are needed only where authority crosses a process (C1); in-process grants stay a per-run table; the ledger, not the token, is the source of truth",open,"F8 (Macaroons NDSS 2014 abstract and section II)","S3; W1; S4 (root key custody) (REQ-SEC-229)",docs/design/S3_authority_capabilities.md#f8
FND-S3-009,S3,minor,"C0 policy is a small own engine with Cedar's decision semantics over closed scope forms; Cedar's WebAssembly build (Apache-2.0, about 13 MB) is the C1 engine candidate; Progent's monotone rule governs mid-run grant changes; LLM-generated policies only as narrowing proposals",open,"F9 (Cedar sections 2.4, 3.5; Progent sections 4.1-4.2; npm metadata; codex execpolicy; P8 F4)","S3; L3 then X3 (engine ADR) (REQ-SEC-207, REQ-SEC-208, REQ-SEC-222)",docs/design/S3_authority_capabilities.md#f9
FND-S3-010,S3,minor,"CaMeL (77% against 84% AgentDojo utility, 2.8x tokens, side channels, policy burden, all tools must propagate capabilities) is a C2+ optional strategy on the code-mode substrate; C0 keeps pre-execution checks and output trust labels",open,"F10 (CaMeL v2 sections 5-10)","S5 (C2); K1, K3 (substrate)",docs/design/S3_authority_capabilities.md#f10
FND-S3-011,S3,minor,"Fides-style labels with trusted-action and permitted-flow policies stop every AgentDojo injection with policy checks but cut completion by up to 24.5% (Fides) and 40% (basic planner); C2 with S5, with labels and integrity facts recorded from C0",open,"F11 (Fides v2 sections 4, 5, 8)","S5 (rules); S3 (REQ-SEC-239 groundwork)",docs/design/S3_authority_capabilities.md#f11
FND-S3-012,S3,minor,"The design-patterns paper finds general-purpose agents not securable by design today and every provable pattern costly for a coding agent; patterns become per-composition presets (plan-execute with narrowing, quarantined children) at C1",open,"F12 (arXiv 2506.08837v3 sections 3.1, 4.10, 5)","S5; K1; W1",docs/design/S3_authority_capabilities.md#f12
FND-S3-013,S3,major,"Hosted black boxes are governed only through the box, the egress broker, mapped permission requests and the interrupt-and-kill path; admission checks policy against the fidelity record and refuses pre-execution rules nothing can enforce; observed downgrades revoke decision-point-dependent grants",open,"F13 (H1 F1-F4, F15, F21, F22, F25, §5.2; FND-H1-026; P8 F6, F21; P11 F17)","H1, H3 (mappings, annotations); S7; S4 (REQ-SEC-230 to REQ-SEC-237)",docs/design/S3_authority_capabilities.md#f13
FND-S3-014,S3,major,"Each K3 effect class maps to the same requirement-against-grant check plus one class rule: pure lookup-free permit; observe and idempotent re-validated on re-execution or re-dispatch; compensable decided irreversible unless its compensation is permitted; irreversible and unknown single-use with principal-class asks (the unit's acceptance)",open,"F14 (derivation over K3 §3.4-§3.5); S3_artifacts/effect-class-capability-map.csv","R3 (confirms classes, open question 1); S3 (REQ-SEC-204)",docs/design/S3_authority_capabilities.md#f14
FND-S3-015,S3,major,"Complete mediation is an enumerated list of twelve effect paths plus admission, each reaching the monitor or an enforcement point compiled from the same grants, verified by a ledger census; provider-executed tools are the one admission-time exception",open,"F15 (derivation over K1, K3, K7, H1, S1)","S3; L7 (census); X2 (REQ-SEC-202)",docs/design/S3_authority_capabilities.md#f15
FND-S3-016,S3,major,"At C0 authority promises bounded impact, not injection resistance: egress denied by default, confined writes, the floor and principal-only boundary crossings; text-to-text attacks, exfiltration to allowlisted destinations and malicious code for later execution remain outside the bound",open,"F16 (derivation over F10-F12, S1 F21, H1 F4)","S5 (C2); S4 (per-destination rules); K6; X2 scenario S-e (REQ-SEC-238)",docs/design/S3_authority_capabilities.md#f16
FND-S3-017,S3,minor,"Grants compile to a backend-neutral profile and admit exec only when the probe reports every needed dimension, so losing sandbox-exec or lacking a Windows helper is a refusal; fallback order remote backend (C1), local VM (C2), per-call human-interactive weaken; discharges Q-43's fallback plan",open,"F17 (derivation over S1 F19, F26, REQ-SEC-101, REQ-SEC-110, REQ-SEC-111; Q-41 to Q-43)","S2 (remote backend); S1 (probe); X4 (REQ-SEC-240)",docs/design/S3_authority_capabilities.md#f17
FND-S3-018,S3,minor,"Reading or exporting captured content is a principal action decided under a principal subject, never held by runs; content-bearing exports are recorded decisions at C0, non-owner reads at C1 in P-audit; answers R2 open question 9's authority half",open,"F18 (derivation over R2 §4.4-§4.5, §7.3-§7.6)","L6, U4 (C1 reads); S4 (key custody); R2 (P-audit) (REQ-SEC-209, REQ-SEC-241)",docs/design/S3_authority_capabilities.md#f18
```

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-L1-002,"On Windows 11 24H2+: does Node SEA (with signtool), Bun compile, Bun.Terminal over ConPTY and a Rust helper behave as documented, and at what start-up and spawn cost?",L5 (with the S1 Windows-tier follow-up of OBS-S1-002),When a Windows 11 24H2+ machine is available (with OBS-S1-002),Windows run of the spike legs at N >= 5 per condition; sheet addendum,live-executed acceptance of REQ-PLAT-110 and REQ-PLAT-111 on Windows; REQ-SEC-111,"Re-owned by S3 (2026-10-22): this session ran on a Linux VM with no Windows host, and the required evidence is a measured Windows run that documentation cannot meet; the authority model is backend-neutral (docs/design/S3_authority_capabilities.md F17, REQ-SEC-240), so Windows at C0 is a probe reporting none and a refused exec (Q-42) and nothing in S3 waits on this; the questions are packaging and PTY behaviour (L5 with L1's evidence), to be read out on the OBS-S1-002 machine; L1 sheet addendum",open
OBS-H1-003,"When a hosted participant's interrupt leaves a command running (Codex app-server did, H1 F15) or the participant does not end its turn within the interrupt deadline, does the host stop every remaining participant process through the box, and is the stop recorded as mediated?",L7 (hosting conformance kit) with H3,Build round 2,"Live run per first-class adapter with a long command and with one that ignores SIGTERM; process table before and after; ledger events",REQ-HST-104 and REQ-HST-137 acceptance; REQ-SEC-236 (AC-S3-18),"Superseding row at S3 (2026-10-22): requirement designed in docs/design/S3_authority_capabilities.md §6.2 item 4 and REQ-SEC-236 (stop through process group, PID namespace or cgroup after the turn ends or the deadline passes; record count and method as mediated; approved in-flight effects unknown until then; deny new requests while any participant process survives); live measurement carried to the build-round-2 hosting conformance kit (needs the adapters and the box; no spike in S3)",open
OBS-S3-001,"What do DecisionPoint.decide and the grant-set compile cost (p50 and p99) per call and per grant-set version for 10, 100 and 1,000 grants, with and without shell decomposition, on Node LTS?",L7 with S3's contract,Build round 1,"Microbenchmark N >= 5 per condition on recorded proposals and grant sets (local-measurement); macOS and Linux",REQ-SEC-203 non-functional target; §4.13 hypothesis (< 1 ms p99 excluding parsing); T10 size claims,L7 note,open
OBS-S3-002,"Which shell parser (tree-sitter-bash through WebAssembly or a pure-TS grammar) decomposes a fixture corpus (plain sequences, substitutions, redirections, heredocs, interpreter wrappers, adversarial quoting) exactly as REQ-SEC-213 requires, at what parse cost and package size, under the Q-6 dependency policy?",L3 with L7,L3 start,"Parser comparison over the corpus with expected decompositions; parse time N >= 5; licence and unpacked size with digests",REQ-SEC-213 and REQ-SEC-214 implementation; ADR candidate (X3),L3 note,open
OBS-S3-003,"Under heniochos/preset/coding@1, how many approvals per run does the reference coding agent raise on representative tasks, with and without readonly-commands@1, and how are they split by approval class and basis?",E2 with S7,Build round 1 (live C0 runs),">= 5 coding tasks, >= 3 replicates each on the cheapest tier that completes; counts by class and basis from authority.* ledger events; matched budgets",T2 UX half; OL-031; S7 default-mode decision,E2 note,open
```

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
S3,elapsed_minutes,40,,actual,"S3 worker wall clock from brief read 2026-10-22T23:05:13Z to final checks 2026-10-22T23:45:04Z per docs/planning/work/S3/progress.md: accepted-note anchors and registers 23:05-23:08Z, eight primary-source fetches 23:09-23:12Z, registry metadata 23:13Z, P-note anchors 23:13Z, pinned code reads 23:14-23:15Z, then section-by-section writing with check-citations and sweeps; no subagents (none available), builds, runs or spikes",2026-10-22T23:45:04Z
S3,inference_usd,,USD,not-measured,S3 worker session; no paid API calls; unmetered web fetches and npm registry queries; host inference not metered; blank is unknown never zero,2026-10-22T23:45:04Z
```
