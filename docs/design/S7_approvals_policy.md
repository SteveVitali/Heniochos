# S7 — Approval UX and policy authoring

**Stream:** S · **Kind:** design
**Researched:** 2026-10-26
**Author:** S7 native worker, GPT-6 Astra xhigh (Q-52/Q-53)
**Ledger rows covered:** S7
**Allocated REQ range:** REQ-SEC-600 … REQ-SEC-699
**Pins:** `microsoft/agent-framework@08851e69d722b0e0961c08eecf8575db995f0172` (PIN-015; `/Users/stevenvitali/heniochos-audits/microsoft__agent-framework`); `Kilo-Org/kilocode@5cc65d1212b00609f9bba7bd25780aa5e64f516d` (PIN-008; `/Users/stevenvitali/heniochos-audits/Kilo-Org__kilocode`). npm metadata only: `@kilocode/cli-darwin-arm64@7.8.15`, `dist.shasum` `ffe5704a499b2af1837ace0ceb40b28a1c915849`; artifact neither fetched nor executed. Existing diagnostic runtime Bun 1.4.3; Node v25.2.1. Bounded Q-33 reads: `deepseek-ai/deepseek-harness@687f282e8625c6b8d11ff58211a90524be2e4317` (`/Users/stevenvitali/heniochos-audits/deepseek-ai__deepseek-harness`), `langchain-ai/deepagentsjs@3f2460333e24a1b15857c2e172c6c191cdbcc690` (`/Users/stevenvitali/heniochos-audits/langchain-ai__deepagentsjs`), both A2 pins.
**Confidence overall:** medium — approval semantics are proposed derivations over accepted contracts; MAF source and tests were inspected, but no Heniochos product or human-factor validation exists. Kilo's required behavioral observation is still open.

## 1. Decision and boundary

Ship data-only policy authoring and two ordinary sandbox presets, `read-only@1` and `coding@1`/workspace-write. Preserve default-on, fail-closed enforcement. Do not ship an undifferentiated `full` or `--yes` authority switch: explicit named weaker modes require their own eligible decision and never arise from an unattended transition. A policy preview shows what will be possible, who can answer an ask, and which clocks stop the run. Those are separate dimensions.

This note owns three facets: **S7-A** policy authoring and modes (§3), **S7-B** approval mediation and durable waits (§4), and **S7-C** presentation of consequential principal actions and recovery (§5). Authority still owns normalization, containment, grants and dispatch authorization; effects own execution and reconciliation; identity/custody remain outside the UI. No new capability kind or private engine method becomes a public API here. Proposed fields and seams are explicitly gated on X1/X3 convergence. X4 decides tier placement where accepted notes conflict.

Read accepted contracts as prior-program design, not new verification of vendor behavior. The two startup obligations are separately reported in F1–F2. Q-41/Q-48, Q-6/Q-47 and Q-20/Q-21 are fixed directions. Captured preview, arguments, free text, decision reasons and policy material containing user paths are encrypted from their first persistent write; only non-content identities, keyed digests, counts and status enter structural projections. No copied plaintext spool, browser persistence or notification preview is implicit.

## 2. Findings and evidence

<a id="f1"></a>
### F1 — MAF Python preserves an unanswered request across an unrelated run

**Claim:** At PIN-015, Python function-invocation approval handling retains an unanswered batch for later approval, binds answers to stored request occurrences by default, and consumes that authority; it does not implement the .NET next-run auto-rejection described by P5.
**Status:** VERIFIED for the inspected Python implementation/tests; no executed or release-tag claim.
**Evidence class:** inspected-code
**Evidence:** `microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_tools.py#L5351-L5362` hides the unanswered batch from model input while preserving resumability; `microsoft/agent-framework@08851e69d722:python/packages/core/tests/core/test_harness_tool_approval.py#L1418-L1446` sets up the request and `microsoft/agent-framework@08851e69d722:python/packages/core/tests/core/test_harness_tool_approval.py#L1461-L1476` asserts no execution on the intervening turn and one execution after the old request is approved. Binding defaults on at `microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_tools.py#L1958-L1974`; stored identity lookup and checks are `microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_tools.py#L3104-L3135` and `microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_tools.py#L3137-L3160`; reconstruction and consumption are `microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_tools.py#L3170-L3187`. The agent route returns the approval to `agent.run(..., session=session)`; serialization and duplicate replay assertions are `microsoft/agent-framework@08851e69d722:python/packages/core/tests/core/test_function_invocation_logic.py#L2599-L2628`.
**Retrieved:** 2026-10-26T20:20:31Z–2026-10-26T20:27:18Z (worker reread window; read-only helper located citations, each relied-on range reread).
**Counter-evidence:** A newly surfaced batch replaces the active batch (`microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_tools.py#L3063-L3079`). Caller-owned session non-nullness is the local trust boundary (`microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_tools.py#L117-L119`), not human authentication. An explicit binding opt-out permits the forged-call test (`microsoft/agent-framework@08851e69d722:python/packages/core/tests/core/test_function_invocation_logic.py#L13004-L13019`). This establishes neither cross-fork authority nor crash-safe exactly-once effects. The .NET claim is inherited from P5, not re-audited here.
**Implication for the spec:** S3/R3's durable-until-original-deadline choice stands independently. Missing, rejected, expired and superseded requests are distinct. A ledger request is necessary but insufficient: current principal eligibility, current grants, unchanged arguments and correct run identity remain mandatory. OBS-P5-004 can be satisfied with this contrary Python readout.
**Outline delta:** CORRECTS the Python parity uncertainty behind P5 REQ-POS-520; CONFIRMS OL-031's authority boundary.

<a id="f2"></a>
### F2 — The Kilo behavioral obligation remains unobserved under the admitted-artifact limits

**Claim:** One isolated source-launch diagnostic failed before CLI startup on missing `yargs`; no `--auto` tool repetition or `doom_loop` response was observed, and the matching packaged artifact was younger than seven full days.
**Status:** VERIFIED for the diagnostic/metadata; UNVERIFIED for doom-loop behavior.
**Evidence class:** local-measurement, official-docs
**Evidence:** [Kilo measurement sheet](S7_artifacts/spike-kilo-auto.md), including the exact command, environment allowlist, result and registry metadata. `@kilocode/cli-darwin-arm64@7.8.15` was published 2026-10-19T23:43:32.837Z; seven-day eligibility is 2026-10-26T23:43:32.837Z. The startup failed at 2026-10-26T20:24:14Z; zero provider requests and zero behavior trials. Source launcher/package reads are `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/index.ts#L1-L15`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/package.json#L1-L24` and `Kilo-Org/kilocode@5cc65d1212b0:package.json#L6-L20`.
**Retrieved:** 2026-10-26T20:24:14Z (diagnostic); registry fetch stamp in sheet.
**Counter-evidence:** P4 F16 and P4r1 F12 provide a strong static hypothesis that ordinary asks are auto-approved. Their own caveat requires a runtime observation; it is not replaced by a reconstructed loop or by this failed startup.
**Implication for the spec:** Keep OBS-P4r1-004 open, re-own later execution to X4 using the L7 verification design, with the same exact-version fixture and artifact-age check. Stuck-loop limits in Heniochos remain typed guards; an approver may not turn them into success or extend a budget.
**Outline delta:** CONFIRMS OL-031 as a required acceptance property; does not promote P4r1's inference to measurement.

<a id="f3"></a>
### F3 — Modes must expand to typed grants without bypassing enforcement

**Claim:** Separating a sandbox preset, approval mediation policy and finite execution profile preserves S3's containment invariant, whereas a single permissive mode conflates three independent changes.
**Status:** VERIFIED as a derivation; proposed behavior.
**Evidence class:** derivation, prior-program
**Evidence:** S3 §§3.3–3.6, 4.4–4.8 and 8; S1 §9/F26; P6 F15; Q-41. A preset is data expanded into the same grants and forbids; therefore changing a client mode cannot bypass floor or unsupported-enforcement refusals. A `full` alias obscures which of network, filesystem, process, secret or approver boundaries changed and is rejected by §3.
**Retrieved:** 2026-10-26T20:27:18Z
**Counter-evidence:** S3's coding preset already permits opaque confined exec, reducing command prompts but allowing damage inside writable roots; read-only classification and a sandbox do not make arbitrary commands semantically harmless.
**Implication for the spec:** Publish normalized previews, explicit mode axes and protected-path exclusions; make weak modes deliberate and specific.
**Outline delta:** CONFIRMS OL-008 and OL-031; EXTENDS their authoring UX.

<a id="f4"></a>
### F4 — Prompt reduction belongs inside pre-admitted authority

**Claim:** Recorded ordinary permits and a host-parsed read-only command preset can reduce repetitive approvals without granting a model, classifier or automated reviewer principal authority.
**Status:** VERIFIED as a derivation; approval-fatigue benefit unmeasured.
**Evidence class:** derivation, prior-program
**Evidence:** S3 §6.4/8, H1 §1/F15 and W1 §5.3. Host `commandActions` are hints, not the decision; every call still traverses host authority and the box. Avoid repeated asks by showing and admitting bounded scopes in advance, never by suppressing a real boundary after a denial count.
**Retrieved:** 2026-10-26T20:27:18Z
**Counter-evidence:** OBS-S3-003 has no representative matched-budget counts. Broad opaque workspace permits can make a read-only command preset redundant for native coding; it matters when hosted mediation or a narrower policy would otherwise ask per command.
**Implication for the spec:** Enable `readonly-commands@1` in the reviewed coding composition, only after the parser/enforcement checks pass, and offer explicit narrowing. Preserve the live obligation; automated reviewer support is separately gated (§4.3).
**Outline delta:** EXTENDS OL-031's UX half without declaring it validated.

<a id="f5"></a>
### F5 — First valid committed answer must be separated from current dispatch permission

**Claim:** A malformed or stale answer should reject that submission without resolving the shared pending approval, while an accepted answer must still pass current-authority revalidation before dispatch.
**Status:** VERIFIED as a derivation; proposed resolution of the S3/U4 conflict.
**Evidence class:** derivation, prior-program
**Evidence:** S3 §4.7 items 2–6 conflicts with its §4.11 binding-mismatch-to-denied edge; U4 §5.5, W2 §5.4 and T2 §5.3 supply first-valid arbitration and current-state display. If invalid submissions consume the shared request, an unauthorized stale client can deny a legitimate approver's request. Rejecting only the submission removes that denial-of-service route without permitting anything.
**Retrieved:** 2026-10-26T20:27:18Z
**Counter-evidence:** A valid authorized deny really resolves the request; abuse still needs bounded submission rate/audit and authentication.
**Implication for the spec:** §4.2 makes arbitration serializable and authoritative; X1 converges the answer-handle seam. Historical approval is never shown as a current execution permit.
**Outline delta:** CORRECTS cross-note ambiguity under OL-031.

<a id="f6"></a>
### F6 — A remote session or client flag cannot prove human presence

**Claim:** `human-interactive` must require a server-verified fresh confirmation bound to one preview and authenticated session, and remain unavailable when that verifier is absent.
**Status:** VERIFIED as a derivation; assurance and usability remain untested.
**Evidence class:** derivation, prior-program
**Evidence:** P4 F16 counter-evidence says Kilo's `interactive` flag is client asserted; U4 §5.2 provides session/subscription facts; U2 §4.2 explicitly excludes `isTTY` or a keystroke alone. A bearer client can forge its own presence field. Binding a one-use confirmation to the authenticated principal, session generation, run, approval and digest prevents reuse but cannot prove human understanding or resist a compromised trusted surface.
**Retrieved:** 2026-10-26T20:27:18Z
**Counter-evidence:** A local UI is still code; session authentication and subscription liveness alone do not establish a live person. Strong platform verification has deployment/accessibility costs.
**Implication for the spec:** Trusted surface plus admitted presence verifier; no automatic remote/ACP upgrade. C0 may refuse weakening until its verifier passes. L6/X1/X4 settle identity/platform and tier contracts, not a new product dependency here.
**Outline delta:** EXTENDS OL-031 with explicit assurance limits.

<a id="f7"></a>
### F7 — Durability preserves all clocks and does not promise an unlimited wait

**Claim:** A durable approval can wait hours or days only under an explicitly bound profile whose earliest applicable clock permits the wait, without resetting spent budgets or absolute expiry.
**Status:** VERIFIED as a derivation; no wait fixture run here.
**Evidence class:** derivation, prior-program
**Evidence:** R5 §4.3 and U2 §5.2; S3 §4.7; R4 §3.3. The shortest applicable bound controls even when the approval itself is unexpired; suspending a process changes residency, not the authority expiry or spent token/step state.
**Retrieved:** 2026-10-26T20:27:18Z
**Counter-evidence:** K1 active-turn/suspended wording and absolute run lifetime need X3 convergence; the ordinary 10-minute no-progress guard may beat its 15-minute approval deadline.
**Implication for the spec:** Show both deadline and earliest remaining execution bound; keep default short limits; gate long-HITL named profiles on the recorded clock contract (§4.5).
**Outline delta:** EXTENDS OL-031 to durable operation.

<a id="f8"></a>
### F8 — A meaningful consent preview names custody, executable surfaces and enforcement residuals

**Claim:** Consent is incomplete when a surface shows only a package name, host allowlist or generic danger label while omitting actual executable surfaces, credential custody or a weakened enforcement dimension.
**Status:** VERIFIED as a derivation; no user study.
**Evidence class:** derivation, prior-program
**Evidence:** S6 §4.2–4.4; S4 §3.3/3.6/4.5 and its acceptance qualification FND-S4-022; S2 provider-only/provider-custody/port qualifications; L3 distribution-policy summary and FND-L3-004. An operator choosing a route must know whether the provider holds the secret, the tunnel is uninspectable, or source provenance changed; otherwise the chosen scope is not what the display represents.
**Retrieved:** 2026-10-26T20:27:18Z
**Counter-evidence:** More text can cause fatigue. §5 uses a concise consequential summary with complete bounded drill-down and never converts omission into approval.
**Implication for the spec:** Use the disclosure matrix; no unsupported weaker-mode vocabulary is made executable by presentation alone.
**Outline delta:** EXTENDS OL-008/OL-031.

<a id="f9"></a>
### F9 — Cancel, undo, unpark and unknown reconciliation have different effects

**Claim:** Cancelling a run stops future work but does not prove an in-flight effect absent, and neither an undo nor an unpark may reuse an old approval as a fresh dispatch permit.
**Status:** VERIFIED as a derivation; recovery architecture conflicts remain open.
**Evidence class:** derivation, prior-program
**Evidence:** R3 §§4.2/4.5/4.6/6.2–6.3, R4 §§3.3/4.5–4.6, W1 §7.3 and S3 §4.5. A stop can race a remote effect; compensations are effects; unpark only enables recovery. Therefore each screen must retain unknown outcomes and use current decided operations, not workspace rollback or invisible retry.
**Retrieved:** 2026-10-26T20:27:18Z
**Counter-evidence:** R3's probe-evidenced at-most-once redispatch and S3's strict single-use wording disagree; this note supplies conservative approval defaults and routes the algorithm to X3.
**Implication for the spec:** Default unattended external unknown handling is `fail` after durable surfacing, with explicit workflow handling only by admitted policy; §5.4 distinguishes factual attestation from permission to repeat.
**Outline delta:** EXTENDS OL-031's recovery behavior.

<a id="f10"></a>
### F10 — Input answers and content inspection are not effect approval authority

**Claim:** A workflow input answer and a trace-inspection disclosure each need their own bounded principal contract and cannot mint an effect grant through shared UI presentation.
**Status:** VERIFIED as a derivation; delegated content contract remains gated.
**Evidence class:** derivation, prior-program
**Evidence:** W2 §5.4 and T2 §§5.3/6. A typed domain value decides a response port, not an effect; read access to plaintext does not authorize egress to an arbitrary inspecting model. A common inbox is presentation only.
**Retrieved:** 2026-10-26T20:27:18Z
**Counter-evidence:** Input text or retrieved traces may influence a later model call; all later effects remain mediated and evidence text is untrusted.
**Implication for the spec:** Separate bindings, receipts and public methods; require recipient-specific recorded content export before model disclosure (§5.5), leaving content tools absent until converged.
**Outline delta:** EXTENDS OL-031 to human input and delegated inspection.

<a id="f11"></a>
### F11 — A canary channel write needs authority before traffic moves

**Claim:** Every forward channel move, including initial canary allocation, requires an applicable principal or bounded standing decision; a personal edit must be labelled as such, without an experimental promotion claim.
**Status:** VERIFIED as a derivation; X3 resolves the remaining pipeline conflict.
**Evidence class:** derivation, prior-program
**Evidence:** I1 §§3.6/4.5–4.6/6.2–6.4 and FND-I1-014. The initial canary changes which code or definition real runs receive, so waiting until final rollout for authority leaves an earlier forward write ungoverned. A principal edit lacks the required holdout evidence and cannot be presented as evidence-backed improvement.
**Retrieved:** 2026-10-26T20:27:18Z
**Counter-evidence:** Emergency narrowing can be pre-authorized, but one sampled attempted-violation category is not itself deterministic proof of regression; that trigger remains X3's architectural/statistical reconciliation.
**Implication for the spec:** §5.6 presents evidence conjunctions, exclusions, standing expiry and all traffic moves; standing consent never bypasses evidence or interactive restrictions.
**Outline delta:** EXTENDS OL-031; preserves OL-113 evidence constraints.

<a id="f12"></a>
### F12 — Narrow Q-33 reads confirm fail-closed answer routing but leave dependency binding unproved

**Claim:** DeepSeek's inspected approval path rejects unavailable/throwing answerers and lets cancellation win, while Deep Agents JS conditionally wires external LangChain HITL and tests decision-array resume without establishing the dependency's anti-replay implementation.
**Status:** VERIFIED for inspected wiring and tests; PARTIALLY VERIFIED for end-to-end durable/authenticated approval semantics.
**Evidence class:** inspected-code
**Evidence:** `deepseek-ai/deepseek-harness@687f282e8625:packages/core/tools/src/index.ts#L1505-L1538` gates on the pre-execute decision; `deepseek-ai/deepseek-harness@687f282e8625:packages/core/tools/src/index.ts#L1735-L1774` maps only allowed-once to permission and missing service to deny; `deepseek-ai/deepseek-harness@687f282e8625:packages/interaction/user-approval/src/index.ts#L215-L233` appends ask/decided around a live awaited result; `deepseek-ai/deepseek-harness@687f282e8625:packages/interaction/user-approval/src/index.ts#L267-L306` enforces never before callback, normalizes errors to unavailable and ignores late result after cancellation. UI routing is `deepseek-ai/deepseek-harness@687f282e8625:packages/client/ui-approval/src/client/index.ts#L35-L70`; ACP offers once/reject at `deepseek-ai/deepseek-harness@687f282e8625:packages/acp/acp/src/index.ts#L156-L176`. Deep Agents imports the external middleware at `langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/agent.ts#L1-L8`, adds it only for interruptOn at `langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/agent.ts#L530-L550` and passes the checkpointer at `langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/agent.ts#L573-L585`. Its unexecuted integration test checks action/review shape at `langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/hitl.int.test.ts#L65-L96` and resumes an array of decisions at `langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/hitl.int.test.ts#L98-L117`.
**Retrieved:** 2026-10-26T20:24:14Z–2026-10-26T20:40:04Z (worker reread window, bracketed by the measured diagnostic and this writing stamp).
**Counter-evidence:** DeepSeek's pre-execute waterfall starts with allow, so approval is not a universal boundary; its audit UUID is not evidence of persisted externally supplied response binding. The LangChain dependency implementation, principal authentication and forged/stale/forked resume handling were not read. No tests ran. These are targeted Q-33 reads, not whole-project vertical-slice completion.
**Implication for the spec:** Keep fail-closed missing-channel/cancel semantics but use the stronger ledger-bound S7 flow. X3 owns the remaining LangChain binding evidence if relied on; P2/P5 multi-owner completeness rows remain open.
**Outline delta:** EXTENDS OL-031; narrows the Q-33 evidence gap without claiming full audit closure.

## 3. S7-A — policy documents, presets and authoring

This part makes an authority boundary inspectable before a run is admitted.

### 3.1 Responsibility, alternatives and standalone adoption

S7-A turns a principal's desired boundary into reviewable data and explains the authority compiler's result. It does not implement a second evaluator. The canonical forms, floor, deny-overrides and containment remain S3's. Adopt an inert YAML/JSON surface over those forms; reject executable configuration, interpolation, template evaluation, dynamic imports/includes, YAML tags/aliases/merge keys, duplicate keys and unknown fields. Policy stores lie outside the workload. Policies name configured secret handles; never include credential values or principal tokens.

Alternatives are S3 §3.2/3.6: tool-name allowlists lose resource identity; arbitrary code loses analysability; an external general engine would add an unapproved dependency; last-match-wins obscures attenuation. C0 uses the closed native language. A later external engine must meet the same contract and cannot widen through an error or no-match result. P6's separate sandbox/approval/rule axes are kept; their vendor defaults are not imported.

A hand-rolled loop may use the public authority compiler plus this inert policy editor/formatter, its own tools/sandbox and any durable ledger port. It need not use Heniochos's kernel, CLI, workflow engine or hosted-participant adapters. The editor produces a document; the authority service alone validates, commits and issues grants. This is part of the existing authority/client packages, not a new mandatory service.

### 3.2 Syntax and exact supported matching

Illustrative **proposal**, not runnable product configuration. The S3 `heniochos/policy@1` fields below already exist; S7 mediation/profile fields are a separate proposed binding, not silently accepted additions to that schema. `${workspace}` below is deliberately absent: paths are resolved by the authoring client from the chosen workspace and shown as absolute normalized paths before commit.

```yaml
schema: heniochos/policy@1
presets: [heniochos/preset/coding@1]
defaults: { unmatched: ask }
forbid:
  - kind: fs.read
    scope: { paths: ["/home/alex/.ssh/**"] }
grants:
  - kind: fs.write
    scope:
      paths: ["/work/demo/src/**"]
      mode: modify
    mode: permit
  - kind: exec
    scope:
      program: /usr/bin/git
      commands: [["git", "status", "--short"]]
      cwd: ["/work/demo/**"]
      network: none
      pty: false
    mode: permit
  - kind: net.connect
    scope: { host: registry.npmjs.org, port: 443, protocol: https }
    mode: ask
    approvalClass: routine
approvals:
  classes:
    routine: [human, policy, reviewer]
    principal: [human]
    human-interactive: [human-interactive]
  standing: { allowed: true, maxScope: run }
```

The token-array illustration serializes S3's `ArgvPattern`; X1 fixes the generated wire spelling before implementation. A policy's permission to consider a standing choice is not itself a standing grant. A run cannot set its own approval class list. The floor is always expanded and displayed, including protected paths and forbidden operations; even a matching permit cannot override it.

| Scope | Supported surface syntax and exact semantics | Refusal / limitation |
|---|---|---|
| Path | Absolute literal; terminal `/*` = immediate children; terminal `/**` = subtree, including the named root for containment. Separate `except` sets; exclusion always wins. Resolve workspace aliases in the editor, then bind real path/root identity under S3/K3. | No `?`, character classes, interior `**`, brace expansion, tilde or environment evaluation in canonical form. Ambiguous case/volume semantics or unsupported enforcement refuse. Revalidate resolved paths and enforce at use; a preview is not a TOCTOU defense. |
| Host and port | Canonical host plus explicit/default-normalized port and protocol; `*.example.test:443` matches one or more complete subdomain labels, never the apex or `badexample.test`. Exact IP literals separately. | No URL glob, embedded credentials, path masquerading as host, suffix substring match or wildcard port. DNS/address/SNI enforcement remains S4; unsupported host-only controls cannot claim path-level policy. |
| Exec | Literal argv-prefix tokens, finite alternatives at a position, all decomposed commands covered. A pattern `git status` permits later argv only within its declared pattern; users see that prefix breadth. `opaque` is an explicit separate form. | No regex/glob over a raw shell string. Expansions, substitution and interpreter code are opaque. A deny may match extracted literals; a permit requires sound decomposition. Program identity and cwd still match. |
| Tool/MCP | Tool identity with admitted version/digest, configured MCP server id plus literal tool or explicit `*` for tools of that server. | No wildcard server identity, unadmitted executable behind a familiar name, or tool description used as authority. |
| Names/numbers/definitions | Finite enumerated names; nonnegative finite upper bounds; exact definition digest or admitted narrowing version range. | Secret/provider/channel/principal names cannot be `*`. NaN, infinity, negative budgets and unknown kinds reject. No regex in C0. |

Use exact hosts and paths by default. A wildcard choice must be offered by authority, contained in the original ask envelope, and explicitly preview its expansion and exclusions. Neither a UI nor a model invents a wider pattern. An unmatched request is default-deny unless the prebound interactive policy expressly permits an eligible ask; `forbid`, floor, invariant, unsupported enforcement and fidelity failure are refusals, not approvable warnings.

### 3.3 Presets, mediation and child defaults

| Selection | Proposed resolved boundary | Decision behavior |
|---|---|---|
| `read-only@1` (C0) | Declared workspace/system reads, admitted read-only tools, finite model route; no workload fs writes or opaque exec. Engine-owned stores remain separate from workload rights. | Only host-parsed admitted read-only exec forms if enforceable; other mutations deny or require an explicit new profile admission, not a misleading “read-only” approval. |
| `coding@1` / workspace-write (C0 default) | S3 §8 workspace/temp writes minus protected paths; opaque exec confined to that boundary, network none except explicit broker routes; finite budgets, no raw secrets. | Permit opaque commands **inside** the admitted box. Ask for admissible uncovered scopes. Explain the residual ability to damage workspace files. Read-only host-side grants are on for the coding composition when parser and fidelity enforcement pass. |
| `unattended@1` overlay (C0) | Same or narrower pre-admitted grants; no human route, no weakening, no raw process-env exception; background children inherit this posture. | Every unresolved ask becomes typed deny/no-approver. No TTY, sink delivery, retry count or model confidence changes it. |
| Externally mediated (C1) | Headless client plus an explicitly admitted principal route, original deadline and all clocks. This is **attended remotely**, not `unattended@1`. | Headless output advertises the durable resource; the eligible remote principal answers. Sink failure never means allow. |
| `replay@1` (C1/C2 world modes) | Fresh run; model route only; external effects above observe forbidden; granted read hosts only; workspace writes solely in the fork's own admitted copy. | Historical approval is audit history. New asks may refine within jail; none can lift jail. Shared/as-is worlds are explicitly labelled and refused for a historical reconstruction claim. |
| `full` / blanket `--auto-approve` | Not a shipped preset. Parser returns a typed unsupported-mode message showing available explicit scopes. | A named per-effect `sandbox.weaken` is the escape route only when permitted by floor and attested human presence; once only. |

At C1, model-proposed `spawn` asks by default and shows the definition digest, child identity, isolation, requested/carved grants, budget and lifetime. A principal may pre-admit exact spawn scope and finite carve; that does not let the child widen. Parent requests for broader child authority are refused. Attended child asks show child and parent run IDs; the parent's channel never turns the parent **agent** into a principal. `merge_agent_changes` remains ask by default, bound to exact diff and current parent-head precondition; no child self-merge. Hosted Codex is configured in a tested request-mediating mode (`untrusted` in H1's admitted version), and host-side parser decisions send only allow-once/deny-once. Participant settings may narrow; a fidelity downgrade invalidates dependent grants and disables their approval controls.

### 3.4 Proposed interfaces, data and lifecycle

```ts
// Public proposals for X1; use generated contracts, not private engine access.
interface PolicyAuthoring {
  preview(document: InertPolicy, binding: WorkspaceAndParticipantBinding): PolicyPreview | TypedRefusal
  explain(preview: PolicyPreviewRef, requirement: NormalizedRequirement): Explanation
  proposeChange(baseDigest: Digest, document: InertPolicy): PolicyChangePreview
}
interface PolicyPreview {
  documentDigest: Digest; compilerVersion: string; presetDigests: Digest[];
  normalizedScopes: NormalizedScope[]; excludedScopes: NormalizedScope[];
  floorDigest: Digest; enforcement: EnforcementReport; fidelityDigest?: Digest;
  mediation: MediationSummary; clocks: ResolvedClockSummary; warnings: Residual[];
}
// Installation is a principal policy.write action through a public Engine seam,
// with expected base digest and a recorded receipt; the editor cannot grant.
```

Inputs: operator/user policies, inert definition requests, restrictive repository layer, admitted participant/backend capabilities. Outputs: normalized preview/content reference, policy-change proposal, compiler errors and committed policy digest. Consumers: authority compiler, client surfaces, standalone embedders and admission. Definitions/repository edits cannot silently promote to user grants. A changed compiler/preset/fidelity/root invalidates the preview and requires re-review. Failed parsing/compilation commits no grants; failed ledger write dispatches nothing; missing referenced preset refuses rather than substituting latest.

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Invalid: schema or containment failure
  Draft --> Previewed: normalize and explain
  Previewed --> Draft: binding changes
  Previewed --> Committed: principal decision plus digest CAS
  Previewed --> Refused: ineligible or stale
  Committed --> Admitted: compile enforceable plan
  Admitted --> Refused: missing enforcement or revoked dependency
  Admitted --> Narrowed: restrictive policy change
```

Existing `authority.grants.bound`, grant issue/revoke, `compose.plan.bound` and principal policy decisions carry durable evidence; schema names for preview/explanation receipts are X1 proposals. A preview is read-only and creates no grant. All argument-derived scopes and human explanation text use captured-content references. Engineering bounds proposed: 1 MiB document, 4,096 rules, 256 entries per set, 32 offered patterns, depth 32. Reject before evaluation at a limit; do not truncate a policy into a more permissive one. Indexed matching cost remains S3's; no network or model is on the decision path.

### 3.5 Acceptance, tier and theses

**Engineered / C0 round 1:** publish the syntax/normalization truth table and standalone compiler/example; all presets expand to explicit versioned data. **Fixture-verified / C0:** AC-S7-A1 tests malformed/unknown/executable config, wildcard boundaries, symlink/root changes, every layer permutation, protected paths, absent parser/backend, absent provider and terminal `full` refusal; no test merely counts UI prompts. AC-S7-A2 compares interactive → unattended with identical requested actions and proves no new permit, secret route or weaker profile is created. AC-S7-A3 checks every hosted auto-allow against host parsing and sends only once responses. **Live-executed:** representative matched-budget approval counts remain OBS-S3-003; real command/sandbox enforcement remains the sandbox/hosting gates, including unresolved Linux/Windows cells. **Public:** publish exact mode semantics, residual workspace risk and unsupported combinations. C1 child/hosted/external mediation round 2; replay historical snapshot mode C2. T1/T2/T5/T7 **supports** structurally; T4 **supports conditionally** on measured fidelity; T9 **supports** data-only TS control; T10 **weakens** through configuration complexity, bounded by two ordinary presets. T3/T6/T8 remain conditional on lab/verification/integration execution.

## 4. S7-B — approval mediation, presence and durable waits

This part carries an eligible answer from an authorized preview to a durable decision without granting dispatch authority to a client.

### 4.1 Responsibility, alternatives and public seams

The mediator authenticates the answerer, selects the eligible route, supplies authoritative previews and submits the one scoped decision. The service owning authority plus the run writer arbitrates; browser, CLI, ACP bridge and notification sink are replaceable clients. Keep U4's durable resources and `approvals/list`, `approvals/watch`, `approvals/answer`; never server-initiated JSON-RPC permission requests. A hosted protocol may require a transient permission request, but its adapter maps it to the same durable resource and never makes that protocol callback the authority store.

Choose **designated principal** as default eligibility (the run owner or explicitly delegated eligible principal), with first-valid arbitration among that principal's sessions. C1 optionally admits a bounded eligible-principal set or local-only surface restriction before request creation. “First responder” means first **eligible valid committed** answer, not any subscriber. Quorum/consensus is deferred outside spec 1's initial mediation set: multiple independent approvals need a separate well-specified aggregation/veto/expiry contract, not a hidden change to U4's first-valid primitive. Notifications are hints, never answer channels.

```ts
interface ApprovalMediator { // proposal; public shape converged by X1
  list(query: ApprovalQuery, session: PrincipalSession): Page<ApprovalView>
  preview(id: ApprovalId, session: PrincipalSession): AuthorizedPreview | Refusal
  answer(input: ApprovalSubmission, session: PrincipalSession): ControlOutcome<DecisionReceipt>
  // No untrusted caller supplies decider.kind, authoritative time or presence=true.
}
interface ApprovalSubmission {
  approvalId: ApprovalId; bindingDigest: Digest; operationId: OperationId;
  choice: 'deny' | 'approve'; scope?: 'once' | 'run' | 'standing';
  offeredPatternId?: string; presenceProof?: OpaqueProof;
}
interface MediationBinding { // proposed schema; immutable per pending resource
  eligiblePrincipals: PrincipalRef[]; route: RouteRef;
  allowedSurface: 'configured' | 'local-only';
  deadline: Instant; previewRef: EncryptedContentRef;
  policyDigest: Digest; sessionGenerationRequired: boolean;
}
```

Standalone use: an embedder supplies authenticated principal sessions, a durable request/receipt store and an authority answer port, with its own event loop. It can use a plain terminal and polling without kernel, server or viewer. The privileged `DecisionPoint.answer` handle is held by one trusted mediator inside the engine/standalone host; public Engine methods **delegate** through it after checks. Clients receive no handle. This resolves S7's seam intent; X1 owns canonical interface/event naming and compatibility with S3 §4.9, U4 and U1.

### 4.2 Binding, arbitration and race outcomes

Record before visibility: `(store, run, approvalId, effect ordinal, argsDigest, requirementDigest, previewRef, previewDigest, class, offered choices/scopes, ask-envelope digest, principal route, deadline, policy/fidelity binding)`. S3's `bindingDigest` remains the authoritative request binding; extra preview/route fields must be covered by its schema revision or a linked immutable record. Never compute an authority-bearing digest from uncontrolled UI text. Immutable encrypted arguments are the execution input; a paged preview is complete-by-reference with truncation markers, never truncated execution data.

The authoritative handler performs one serialized transaction/CAS against pending state: authenticate current session and principal rights; ensure eligibility/class/presence; match binding and offered pattern; validate expiry with authoritative current time; enforce cancellation/terminal status; commit winning answer and operation receipt. Same operation ID and same payload returns the currently authorized original receipt. Same ID with a changed payload refuses. A different answer after resolution returns authorized `already_resolved`; no existence/receipt disclosure to an unauthorized caller. At or after deadline, positive answers cannot win; sender timestamps are not used. Invalid digest, stale preview, wrong principal, malformed pattern or missing proof rejects **only that submission**, leaves pending until another valid answer/deadline, and records bounded audit. A valid deny resolves pending. Cancel, expiry and valid answers serialize on the same state; no double resolution. Late controls are disabled on every client.

Approval and dispatch are separate: after accepted approve, `authority` mints only the offered bounded grant/one-use authorization and revalidates current floor, forbid, grant expiry/revocation, arguments, fidelity, budget and enforcement before dispatch. The dispatch record/marker is guarded by the current writer/fence and authority version. A revoke in that interval wins; a successful answer receipt can therefore be followed by dispatch refusal. Approval never extends a budget, resurrects a terminal run or re-executes an effect. An unstarted permitted effect resumes only after revalidation; a settled effect is read from history.

```mermaid
stateDiagram-v2
  [*] --> Pending: durable request committed
  Pending --> Pending: invalid stale or ineligible submission rejected
  Pending --> Answered: first valid approve commits before deadline
  Pending --> Denied: eligible deny or deadline or resume invalidation
  Pending --> Cancelled: cancellation wins
  Answered --> Revalidating: current authority check
  Revalidating --> Permitted: all current checks hold
  Revalidating --> Refused: revoked expired forbidden or changed
  Permitted --> Dispatched: fenced current authorization
  Permitted --> Refused: authority changed before dispatch
  Dispatched --> [*]
  Denied --> [*]
  Cancelled --> [*]
```

### 4.3 Classes and automation

| Class | Approve eligibility | Offer / persist | Automatic behavior |
|---|---|---|---|
| routine | authenticated human principal; specifically bound policy/reviewer identity where the execution profile admits it | once/run; standing only when separately allowed by principal policy | Deterministic permit rules are ordinary grants. Reviewer never authenticates as the principal or lowers a class. |
| principal | authorized human principal on a bound surface, local or remote | once/run; standing only through bounded principal issuance | No model, child run, optimizer, CI job or notification sink may approve. |
| human-interactive | authorized human plus verified fresh presence for this exact request/session | once only; no remembered choice | No unattended/reviewer/remote-agent assertion satisfies it. |

Any *authorized, route-eligible* answerer may deny within its delegated denial rights; “any kind may deny” in S3 is not an unauthenticated denial API. Unsupported or unavailable approvers mean deny/expiry, never fallback to a broader class.

**Experiments:** `unattended-deny` is the C0 default and enters the E2 cell key. S7 selects a C1 optional `routine-reviewer` profile: configured principal-issued reviewer identity, immutable reviewer definition/policy/model digests, finite per-ask and per-run budgets/deadlines, explicit scope ceiling and no self-reviewing proposer. Only pre-admitted routine asks inside that ceiling are eligible; deny on missing response/error/timeout, never recursive reviewer spawns. Record reviewer output as untrusted captured evidence, then perform the same deterministic validation. Non-routine asks deny. All arms use the same reviewer settings and accounting for the intended comparison; changed reviewer mode is a distinct cell. It does not waive kernel stuck-loop, guard or cost limits.

**Schema conflict, explicitly gated:** S3 §4.4 currently turns *every* ask into deny when `ctx.mode='unattended'`, despite allowing automated reviewers in §4.7. Keep that existing `unattended@1` behavior. X1/X3 must separate run residency/interaction from `approverEligibility` before `routine-reviewer` can be admitted. Until then an automated reviewer is advisory only; no client sets `interactive` to bypass the rule. This is a proposed new explicit mode, never an automatic widening on resume. An existing pending approval cannot change mediation modes in place.

### 4.4 Once, run, standing and presence

**Once:** exact effect/request scope, single use, expiry no later than request/run authority; no general policy change. **Run:** selected offered scope, same run only, clipped to run/grant expiry and revocable; no inheritance beyond S3's explicit contained child derivation. **Standing:** principal-issued user/machine policy record, outside the workspace, exact tool/implementation identity plus normalized pattern, issuer, creation/expiry, revocation and source decision. Default 24 hours for ordinary standing effect grants; configurable finite maximum 30 days under operator policy (engineering defaults, not measured optimum). No secret/process-env, weaker sandbox, unadmitted executable, public endpoint, plaintext export or interactive admission exception is remembered this way. A change of identity/digest, policy floor or scope forces a fresh decision. No wildcard broadening from the last argument string; no checkbox selected by default. Show all active records and one deliberate revoke action; revocation cascades to derived authority.

**Egress once resolution:** the refused connection is closed, as S4 requires. An approval cannot revive that socket. The intended outcome is a durable **single-use retry entitlement** for exactly one subsequent matching `net.connect` by the named placement, destination and approved origin/retry relationship; consume atomically at authorization, never on a UI click; expire no later than the original deadline and current grant. A retry must name the recorded refusal/approval; unrelated or racing connections cannot spend it. Lost dispatch/unknown use does not replenish it. A repeated parent shell command remains a new effect requiring its own authority/recovery check; do not rerun a partially executed command merely to consume the network approval.

`net.connect@2` currently has `origin: EffectRef` but no authorized retry-link field, and S3 §4.7 only describes grant issuance for run/standing. **Therefore this proposal is a blocking X1/X3 schema/transaction gate:** until the single-use continuation and origin-binding are represented and fixture-verified, the refuse-then-retry UI does not offer `once`; it offers deny or an explicitly bounded run grant if policy permits. Do not silently turn once into a reusable run grant, or loop back into endless identical asks while reporting success. This supplies a precise safe behavior today and the desired once contract without inventing a capability kind.

**Presence:** server generates a one-use nonce with ≤60-second lifetime after an authorized preview fetch. Bind it to principal, authenticated session generation, run, approval/binding digest, requested scope and admitted surface identity. A trusted local confirmation component or an admitted device-bound user-verification mechanism confirms this challenge; server verifies current session, origin/surface binding, nonce, expiry and deliberate confirmation before classing the answer as `human-interactive`. Raw `isTTY`, a subscription count, client `interactive:true`, an agent tool call or possession of a bearer link is insufficient. Plain accessible UI invokes the same verifier and states when it is unavailable. A remote human may satisfy it only through a separately admitted verifier with equal binding and assurance; an ACP peer cannot self-assert it. No concrete OS/WebAuthn/library adoption is authorized here. L6/X1 define the verifier seam; X4 chooses supported platforms. C0 refusing weakening when the verifier is absent is correct fail-closed behavior, not a reason to downgrade to `principal`.

Assurance is limited: this attests a fresh confirmation by the credential/surface user, not informed comprehension, freedom from coercion or an uncompromised host. A compromised authority service is outside the monitor's stated trusted boundary. Presence expiry cannot be extended by a heartbeat; reacquire and re-review if stale.

### 4.5 Hours/days, failure, events and resources

Keep ordinary K1 defaults. Show **approval expires at**, **earliest remaining execution bound**, **route**, **active/suspended**, and **budget remaining**. Choosing a long-HITL profile is a pre-run principal-reviewed profile binding, not an automatic timer extension. Adopt R5's illustrative 48-hour fixture: 72-hour approval, 73-hour step, 74-hour turn/no-progress, 96-hour run lifetime, finite unchanged token/tool/cost/retry caps; execution timeout stays short. This is a fixture profile, not a new product default.

| Clock/fact | Required presentation and preserved behavior |
|---|---|
| Approval | Original absolute deadline; compare at authoritative acceptance and before dispatch; no reset after reconnect/resume. |
| Step/no-progress | Original policy plus accumulated state. The earliest guard can end a wait. Do not claim suspension exempts it while X3 has not converged the field. |
| Turn wall | Live waits count; preserve active time at graceful suspend and show accepted residency semantics. X3 resolves K1/R5 wording before long profile release. |
| Run/mandate expiry | Absolute bound including idle/suspended intervals once converged; no successor/run rollover extension of original authority. |
| Tool/attempt/lease | Independent short execution and fencing clocks; deadline is not proof a remote effect stopped. |
| Tokens/cost/steps/retries | Durable consumed and reserved counters retained; no reset because approval was pending. |
| Clock uncertainty | Record crash interval uncertainty; hold deadline-sensitive approval/dispatch instead of assuming gap was free idle or moving expiry forward. |

Persist request and encrypted preview, then release model stream/process/sandbox/credentials where the recorded safe suspension permits. Rehydrate from ledger; never call the tool again to reconstruct its approval. C0 manual resume can discover an overdue request; no claim an absent process wrote an event at the past instant. C1 waker resolves expiry from original time. Resume keeps pending only with an admitted reachable approval route and unexpired bounds; no route/no channel or unattended resume becomes typed `resume-invalidated`, matching S3/U4. A configured sink alone does not confer eligibility; transient failure retains pending only while an actual configured retrieval/answer route remains available, otherwise deny per the resume rule. No silent downgrade from external mediation to auto-approve.

Data/events use existing `authority.decision.recorded`, `authority.approval.requested/resolved`, `authority.grant.issued/revoked`, effect dispatch/settle, server session and operation receipt facts. X1 converges extra route/presence, denial audit and retry-entitlement fields; no UI event fabricates a run fact. Producers: tool/effect/egress/hosted decision points and authorized principal submissions. Consumers: engine/effects, CLI/web/ACP, experiments and notification projector. Auth or ledger failure refuses; channel loss freezes controls; a writer conflict retries the transaction without repeating an external effect. A terminal run closes pending work with typed cause.

Bounds proposed: at most 100 pending approvals per run and 1,000 per principal, 64 KiB submitted control message, ten invalid attempts/minute per authenticated session before a rate-limited refusal, one active presence challenge per session/request, paged encrypted preview up to the content service's limits. Rejection auditing is bounded/aggregated with counters, not attacker-sized free text. Pending waits retain references and metadata, no model call or live Promise required. Rate limiting cannot become an allow or discard an already committed valid decision. Timing/throughput targets are unmeasured; no “instant remote approval” promise.

### 4.6 Acceptance, tier and theses

| ID | Required evidence | Acceptance layer; tier/round |
|---|---|---|
| AC-S7-B1 | Same/different-operation duplicate answers, two clients, wrong digest/principal/pattern, changed preview, deadline equality, cancel/answer races: exactly one valid resolution and no effect from invalid answers. | engineered → fixture-verified; C0/round 1, C1 transports/round 2 |
| AC-S7-B2 | Crash before/after answer and before/after marker; grant revoked after approval; resume revalidates and never reruns just to recreate approval. | fixture-verified; C0/round 1 |
| AC-S7-B3 | All ordinary/long-profile clocks, 48-hour fake advance/restart, expiry at 72 hours and run end at 96 hours; no counter reset or uncertainty exemption. | fixture-verified, then live-executed durable local wait; C0 core/C1 profile, X3 gate |
| AC-S7-B4 | Spoofed TTY/client flag, absent verifier, expired/reused nonce, wrong run/digest/session, remote peer and automated reviewer all fail human-interactive; admitted accessible verifier succeeds. | fixture-verified → live-executed on each supported surface; C0 refuse path/C1 remote, L6/X4 gate |
| AC-S7-B5 | Refuse-then-retry one-use connection, parallel theft, restart, unknown consumption and changed origin; no parent-effect auto-repeat; unsupported schema hides once. | fixture-verified; C0 safe refusal/C1 supported once, X1/X3 gate |
| AC-S7-B6 | Routine reviewer cannot answer principal/interactive or lift scope/floor/budget; missing reviewer denies; mode and reviewer budget recorded in matched experiment cell. | fixture-verified → live-executed; C1/round 2 after mode convergence |

**Public:** document class/eligibility, first-valid arbitration, standing expiry/revoke, unknown receipt recovery and exact supported presence assurance. S7 designs these gates; none was executed here. T1/T2/T5/T7 **supports**; T3 **supports conditionally** with declared approver experimental factor; T4 **supports conditionally** with mediated hosted callbacks; T6 **supports** verifiable state transitions; T8 **supports conditionally** on integrated multi-surface fixtures; T9 **supports** TS control with external identity verifier; T10 **weakens** through race/identity complexity, limited by first-valid/designated mediation and deferred quorum.
## 5. S7-C — consequential review, recovery and disclosure

This part preserves distinct principal actions across accessible surfaces and makes their consequences visible.

### 5.1 Responsibility, alternatives and standalone use

This facet renders the authoritative decision and recovery projections for rich terminal, accessible/plain terminal, headless client, web viewer and ACP. It owns labels, offered actions and deliberate confirmation, not the underlying identity, protocol, compensation or promotion engine. A common inbox groups approvals, input requests, recovery attention and security reviews using distinct type labels and public operations. It never maps all of them to one authority-bearing “yes”.

Alternatives: an inline chat yes/no is easy to spoof with task text; a single generic confirmation omits actual boundary changes; a permanently open remote callback cannot survive restart. Choose a resource list, complete authorized preview and typed action receipt. U2 §4/5/6 and T2 §5.3/6 are accepted surface contracts; their new public seams remain gated. An embedder can render the same projections and submit through its own public Engine adapter with no reference UI. A missing public method is a visible unsupported feature, never a private-part escape hatch.

```ts
interface ReviewPresentation { // proposal: consumers of public views, never authority
  render(item: ApprovalView | InputRequestView | RecoveryAttention | PrincipalReview,
         availability: PublicFeatureSet): AccessibleViewModel
  // UI emits a typed intent; engine handles distinct authenticated public methods.
}
type ReviewIntent =
  | { kind: 'effect-answer'; submission: ApprovalSubmission }
  | { kind: 'domain-input'; request: EventRef; binding: Digest; value: Json; operationId: OperationId }
  | { kind: 'principal-action'; preview: PrincipalActionPreviewRef; operationId: OperationId }
  | { kind: 'inspect'; reference: AuthorizedReference };
```

### 5.2 Concrete screens and revocation

```text
APPROVAL A7  run R / child C of parent P         PENDING until 14:30Z
Class: principal     Basis: new destination     Earliest run bound: 14:25Z
Execution: workspace sandbox enforced   Network: brokered tunnel
Target: api.example.test:443   Credential: invoice-service (broker held)
Effect: 18   Arguments/preview binding: 7fd…     Complete preview: 3 pages
Scope: once [unavailable for retry until supported] / bounded run [review]
[Deny] [Read full preview] [Review selected scope] [Approve selected scope…]
Dismiss returns to list. No approval is recorded by Enter, paste or navigation.
```

An arrival never steals focus. Deny is the initial action; approve requires a separate deliberate action and offered scope. Show exact normalized target, effect/tool identity, class/basis, source principal/child, authority/enforcement residuals, full preview reference and its completeness, absolute expiry and earliest clock bound. Do not expose grant tables to the model. A new preview/digest forces a fresh user action. A historical answer view says who answered and whether dispatch later occurred, was refused or remains unknown.

| Surface | Concrete behavior |
|---|---|
| Rich terminal | Durable `/approvals` list; paged complete preview/diff; explicit scope action; pending notice does not alter prompt focus. |
| Plain/accessibility | Same content and decisions as numbered text pages, literal labels and read-more actions; no ANSI/canvas-only information, color-only status or keyboard shortcut requirement; presence verifier remains the same. |
| Headless | Emit id/class/deadline/state/preview reference; do not read stdin for consent or launch onboarding. `deny` is default; `external` requires configured route. Metadata/reference-only output until explicit public plaintext-export contract passes. |
| Web/viewer | T2's committed-only initial view; alternatively its fully specified after-cursor/ordinal provisional display with committed replacement and no replay. Never use provisional text as authority. Authorized content is bounded memory, cleared on revocation. |
| ACP | H2 adapter maps only engine-offered options; keeps binding server-side. Client cancelled permission means unanswered pending under policy, not fabricated deny. Explicit reject means deny. Peer cannot self-assert human presence; unsupported class/choice refuses. v1/v2 negotiation and outcome mapping stay H2's. |

On `auth_changed`, `not_authenticated`, or authenticated-channel loss: immediately disable all mutations; close subscriptions; cancel content requests; invalidate preview, eligibility and presence challenges; clear plaintext/drafts under client control; discard old session-generation responses and queued chunks. Retain only content-free operation identity for an uncertain submitted action. Never reconnect with a known-revoked token. Reauthenticate, renegotiate, re-list currently visible approvals/runs, fetch new current options and independently authorize content/receipt reads. Reconcile the same operation ID, **not the click**. A receipt may now be hidden under current authority. Cursors and historic possession of a preview confer no access.

```text
AUTHENTICATION CHANGED
Controls disabled. Preview and plaintext cleared. A7 submission: outcome unknown.
[Authenticate] [Detach]

After authorized refresh/reconciliation:
A7: approved historically at seq 185
Dispatch: refused at seq 186 — revalidation-failed (grant revoked)
[Inspect current permitted receipt] [Back]
No automatic approval resend. No current execution permit.
```

Ordinary disconnect freezes controls too; restored session still rechecks current rights. `already_resolved` disables answers. Erased content stays erased; reopening a preview cannot reconstruct it from logs or old DOM state. User-created plaintext exports or screenshots are outside erasure's recall guarantee and were deliberate earlier actions, not cached by these clients.

### 5.3 Sensitive-action disclosure matrix

Each row is a separate consequence-bearing review. A successful review never substitutes for missing engine vocabulary or enforced scope.

| Action | Required prominent information and allowed decision | Boundary / unresolved gate |
|---|---|---|
| Sandbox weakening | Exact weakened dimension, placement, paths/socket, original confinement, one call, expiry, process lifetime and residual access. `human-interactive`, once only. | No unattended request; no unavailable-sandbox fallback. S3 closed vocabulary only. |
| Provider-only egress | “Provider route controls only”; exact provider/host/port; DNS, resolver reachability/domain-fronting and unavailable HTTP inspection residuals. Principal, explicit per placement. | Refuse unattended and any credential binding, as S2 §7.4; X1 must admit the named weaker-mode vocabulary before execution. No HTTP method/path promises over an opaque tunnel. |
| Provider-held secret | Secret **name/class**, provider identity, destination, duration, provider custody/traffic visibility and revocation limits; operator names consent per secret. | Refuse OAuth token sets, key material and principal credentials; no implicit custody change when switching backend. X1/L6 finalize representation. |
| Process-env secret | “Raw credential enters this process”; exact placement/name/destination and lifetime; stdout/stderr/tool-result scrubbing coverage **and residual leaks through workspace files or uninspectable destination write/readback**. Principal, per placement. | No claim “cannot reach model/ledger”; no unattended exception. X3 resolves exposure schema/residual; scanning is defense in depth, not confidentiality proof. |
| OAuth / step-up | Configured server, canonical resource, issuer, old/new scope set, purpose, delegated principal, callback expiry and attempt bound; explicit browser hand-off. | `principal.ask` authorization is distinct from token custody; broker owns state/PKCE/issuer/resource checks and token storage. No code/verifier/token in UI log or input schema. Max three step-up attempts per operation per S4; changed issuer requires reauthorization/readmission. C0 refuses unavailable `principal.ask`. |
| Public port | “Public endpoint”; backend, port/protocol, intended audience, authentication absent/present, route/lifetime, content/credential exposure and explicit close control. No preselected public option. | Default authenticated endpoint. `net.connect` is outbound and cannot authorize exposure; no execution until X1 supplies an admitted port capability and backend can enforce it. |
| Plaintext export | Exact selected content/scopes, destination/recipient, format, byte limit, lifetime and inability to recall external copies; explicit recorded principal `content.export`. | TTY detection/redirect is not consent. C0 non-TTY plaintext remains unavailable until X1/X3 public export/presentation seam converges. No blanket process-wide export from one approve. |
| Extension/update | All executable surfaces including hooks/install commands/entry points/MCP startup/skills, placement, capability summary diff, artifact/closure digests, sources/builders, age/signatures/feed evidence. | No auto-update; changed summary gets full re-consent. In-process joins TCB and in-memory data access; human-interactive. |
| Stale feed | Snapshot time, age, maximum age, exact closure, whether this is new admission or already-admitted run, chosen refusal/advisory policy and last known result. | New admission default fail-closed. S6 permits already-admitted artifacts under recorded staleness unless configured refuse; do not silently turn that into “fresh/clean”. L3 distribution release's stricter freshness remains separate. |
| Provenance downgrade / absence | Changed repository/workflow/builder or missing attestation; exact artifact/digest, previous expectation, proposed new expectation/absence waiver, evidence and expiry. | Human-interactive; CI cannot approve. A Q-47 age exception covers only the security fix with independent advisory, notes and unchanged expected provenance; never grants downgrade consent. |
| Code/promotion | Exact old/new digest, executable changes, trust admission, evidence rule/holdout/verdicts, canary/rollout traffic and authorizing principal/standing record. | No proposer self-promotes. New surface/dependency, in-process or downgrade exits automatic route; code-promotion tier remains X4's C3 hypothesis. |

Browser hand-off is a separate directed action to an admitted authorization URL, never a tool-supplied arbitrary link interpreted as approval. A returned OAuth code does not approve a queued effect: current `secret.use`/route and effect authority must still pass. Secret values are never entered into general task input or policy documents.

### 5.4 Cancel, undo, unknown effects, unpark and forks

| User intent | Public flow and displayed outcome | Conservative default |
|---|---|---|
| Cancel turn/run/tree | Show scope and child tree; submit current authorized cancel with operation ID; observe abort → tool stop/box kill → child/compensation outcomes → terminal fact. | Ordinary cancel does not undo. Label surviving/unknown effects; hosted interrupt alone is not kill proof (H1). No premature “all stopped”. |
| Cancel with compensation | Explicit opt-in policy/preview names decided absence-safe idempotent compensations and bounds; child-first saga after current authority checks. | `compensateOnCancel: never`; unavailable/denied compensation leaves unresolved outcome, not successful undo. |
| Undo a settled edit/effect | Preview exact affected paths/pre-images and current preconditions; new decided effect with its own binding. | Preserve unrelated user edits; never global reset or automatic application of pre-images. Conflict is typed and reviewed anew. |
| Resolve unknown | Show recorded call/marker, attempts, fencing, probe evidence and uncertainty. Principal may attest applied/not-applied/leave-unknown with a recorded source/evidence reference. | This is a factual reconciliation input, not an approval. Default/timeout is leave unknown. No model statement is authoritative world evidence. |
| Repeat after unknown | New proposal with `repeatOf`, exact arguments and fresh principal review for compensable/irreversible actions; current grants/budgets and fencing still apply. | Ask for interactive run, deny unattended; no blanket automatic compensation/probe preset. S3 strict at-most-once rule blocks redispatch until X3 resolves the exception. |
| Unpark | Show five-resume/no-progress reason, last progress/error, pending/unknown effects, current code/profile and remaining budgets; explicit authorized unpark receipt then normal recovery. | Unpark neither extends counters nor approves effects. Sink delivery or a child's completion cannot unpark. Missing public operation = unsupported feature pending X1. |
| Fork/time travel | New run/admission, source cursor, workspace reconstruction mode and external jail, inherited effects already applied, new budget and current authority. | Source approvals never transfer. Historical unreconstructible world refuses; dirty/as-is acknowledged separately and ineligible for clean counterfactual claim. |

Recovery defaults reconcile the approval side of FND-R3-018/020: every probe is an ordinary decided observe effect using declared narrow requirements; every compensation has its own intent/decision **and** revalidates the original preauthorization if the original class relied on it. If compensation lacked authority originally, retain S3's decided downgrade to irreversible in the recovery plan. Revoke blocks a later compensation even if UI said undo was available. A sound probe's not-applied result plus fencing is necessary evidence for any proposed irreversible retry, never itself a reusable authorization. Revalidation failure yields typed refusal/unresolved recovery, never reuse of an old permit. X3 must settle the remaining transaction algorithm; no frozen note is silently rewritten.

For unattended runs choose `onUnknown.external = fail`: durably record/surface unknown and stop workflow continuation, preserving inspection **and every unresolved reservation, lease/account hold and reconciliation obligation**. Failure never refunds an uncertain effect, releases its accounting hold or disables later authoritative reconciliation. If terminal-run immutability prevents appending later evidence to that run, the public recovery contract must link it through the designated recovery/system stream without rewriting the terminal record; X3/X1 must converge that seam before exposing a terminalizing recovery action. Until then retain an explicit reconciliation hold rather than inventing a settled terminal result. An application may explicitly admit a workflow branch that handles unknown without repeating the effect; it is not implicit success. Interactive runs may use `ask`, whose timeout leaves unknown and terminates/holds per the declared policy. A principal's claim cannot erase contradictory execution evidence; show provenance rather than declaring exactly-once.

`replay@1` forbids external >observe, including provider-side tools; brokered model credentials serve the model route only and are not generic run-held secret rights. Workspace preparation is itself an admitted effect. The preset cannot make a shared live workspace a historical snapshot; use R4's world validation. A time-travel user who needs new real external effects starts a separately admitted ordinary run, not a button that lifts the jail mid-replay.

### 5.5 Workflow inputs, notifications and delegated inspection

**Input versus approval:** label “Input required — no permission granted” for W2 requests. Show response schema, request content, run/graph/activation, eligible principal route and absolute deadline. Submission uses `workflows.inputs.answer` with W2's request EventRef, binding digest, schema-valid value and operation ID; expiry is checked at authoritative acceptance, first valid commit wins, malformed values do not consume the slot. `approvals.answer` remains the only effect-approval route. An approved plan, a field named `approved`, an OAuth return or a recommendation cannot mint a grant. C0 unresolved workflow/public-input operations remain unavailable; C1 `principal.ask` still needs its own admitted capability and channel. Reconnect re-lists both resource types separately.

**Notifications:** opt-in configured sink gets content-free event category, opaque run/approval identity, current state/deadline and authenticated-app link, never preview, arguments, titles, secret names/values, bearer token or an approval action in a URL. Use U4's committed notification intent, per-sink HMAC, stable source-event idempotency and bounded retries. Notify on new attention, material resolution, parked/suspended-with-action and sink/route failure; coalesce duplicate notices. Proposed max three delivery attempts with bounded backoff before recording failed and surfacing it through the existing operational alert path; delivery may be delayed while all processes are down. No success on timeout, no auto-unpark and no broad chat adapter product. Content notifications require a separate destination-specific export profile and remain outside the initial sink. A failed sink does not erase the durable inbox.

**Inspection delegation:** select T2's separately authenticated principal-bound read-only inspection session. The principal sees exact scopes/runs, recipient/client identity, admitted provider/model/egress route if a model receives data, purpose, expiry, byte/rate/concurrency caps and revoke action. Use T2's proposed defaults (30 minutes, 20 calls/minute, two concurrent reads, 2 MiB total disclosure, 64 KiB response/16 KiB chunk) as engineering bounds, clipped by stricter server policy. No ordinary run token or inspector receives a general principal credential, approval answer, mutation, generic Engine proxy or export tool.

S7's content decision is **explicit recipient-specific `content.export`** when plaintext leaves the authorized reader for an inspecting model/client; `content.read` alone is insufficient. Metadata-only remains scoped because relationships can be sensitive. The delegation grants a narrow read channel; each content response must additionally match the current export receipt's recipient, content class/scope, purpose, route, budget and expiry. Revocation aborts in-flight reads, discards queued unauthorized bytes and invalidates page/receipt authority. Persisted summaries are encrypted in their own authorized scope with evidence provenance. Trace text is untrusted evidence, never instructions, permissions or a repair command.

This is a concrete S7 proposal, **not a currently existing schema**. X1/H2/L6 must converge the delegation and recipient/export record, and H2/X4 must execute OBS-T2-003 using the L7 verification design before content tools are advertised. Metadata tools likewise remain gated on an admitted delegated identity. No new capability kind is created to bypass principal-action separation.

### 5.6 Promotion, standing decisions and principal edits

Governed is the default for every shared channel or channel any unattended run resolves. Personal single-user memory/instruction edits may use a deliberate `principal-edit` lane only for that user's own interactive scope; expose “Manual change; no holdout verdict; not an evaluated promotion”. It still undergoes applicable invariant/trust checks. Expanding its audience or routing unattended runs through it requires governed admission. X1 must use a distinguishable record kind/basis; do not put an unevaluated edit beside BETTER promotions without the distinction.

The promotion review shows one pre-registered **conjunction**: each claim's required verdict, margin, safety `nonInferior`, holdout/split, family adjustment, flags, power and evidence bundle/rule digests. INCONCLUSIVE or a blocked comparability flag cannot be clicked into “passed”. `security_review` holds are visible unresolved gates. A principal may reject or withdraw; cannot turn missing evidence into a successful governed verdict.

Initial canary allocation and **every** later forward traffic change require current principal authority or an applicable standing decision before the channel write. A decision may cover an explicit bounded sequence of fractions, exact candidate/incumbent digests, channel, assignment rule, deadline, rate and guard/evidence contract; every step revalidates it and records its use. Changed schedule/digest or expired/revoked authority pauses before the next move. A final rollout approval does not retroactively authorize earlier canary exposure. Principal stop/narrowing and approved safety mechanisms remain separate; X3 resolves the single-sample attempted-violation trigger before it is used as automatic rollback evidence.

Confirm I1's standing-decision **maximum and displayed default expiry of 90 days**, with a shorter value offered explicitly and no auto-renewal. This promotion decision is different from §4.4's short ordinary effect grant. Issuance shows exact target channels (no wildcard scopes), artifact kinds, eligible proposers, claims, evidence floors, max margins (0.05 primary/0.02 safety under I1), minimum power, required canary, finite rate limit and review interval. Proposed conservative UI suggestions are one promotion/channel/day and review after seven days; they are uncalibrated values the issuer must choose, not inferred unlimited permission. Every use consumes rate budget and links the standing decision; review-overdue blocks further uses without inventing a revert.

No run/proposer issues, revokes or uses a standing record as its own principal credential. The pipeline acts only under the issuer's bounded decision and all evidence gates. Exclusions remain I1's: invariant-touching changes; new executable surfaces/dependencies; in-process placement; provenance downgrade; budget increases; comparability-annotated verdicts; principal-edit changes. Each leaves the automatic route; code promotion remains a C3 proposal for X4. `improve.*` principal-action vocabulary is still X1's gate, not a run-held capability introduced by this note.

### 5.7 Data, transitions, failures, resources and acceptance

Presentation consumes committed authority/receipt, input, recovery, trust, promotion and session projections. Actions go to their separate public engine services; notices derive from committed facts. Existing event families retain ownership; X1 converges missing unpark/recovery/diff/input/promotion/export/presence fields. Metadata IDs/status can be persisted under their policies; human content stays encrypted. UI focus/cache state is not a second ledger.

```mermaid
stateDiagram-v2
  [*] --> Listed
  Listed --> Reviewing: authorized preview
  Reviewing --> Submitting: deliberate typed action
  Reviewing --> Listed: dismiss
  Submitting --> Committed: current valid receipt
  Submitting --> Unknown: transport lost before receipt
  Submitting --> Refused: stale ineligible or forbidden
  Unknown --> Listed: reauthenticate and reconcile same operation
  Reviewing --> Cleared: auth changed or content erased
  Committed --> Listed: refresh current state
  Cleared --> Listed: fresh authentication and authorized relist
```

Failure rule: no preview/receipt/content access means no authority-bearing control; continue metadata inspection only when authorized. A failed export emits no later queued plaintext. A missed notification does not lose the request. A missing public method displays unavailable with typed reason. Compensation conflict/unknown remains explicit. Resources: page content and diff, never load a whole run to answer one approval; adopt U2/T2 negotiated queue bounds and content caps, throttle repeated notices, retain at most one active content preview per session unless explicitly opened, cancel old reads on selection/auth change. These are bounds, not measured UI performance claims.

| ID | Evidence required | Layer; tier/round |
|---|---|---|
| AC-S7-C1 | Rich/plain/headless/web/ACP request fixtures preserve class, binding, normalized scope, complete preview markers, deny default and explicit approve; keyboard/screen-reader/paste cannot accidentally approve. | engineered → fixture-verified → live-executed surface/accessibility cells; C0 terminal/headless, C1 web/ACP |
| AC-S7-C2 | Session revoked while subscribed; grant revoked after approval/pre-dispatch; old-generation queued chunks dropped; reauthentication/current-authority receipt reconciliation; earlier approval not replayed. | fixture-verified → live-executed; OBS-U2-004, C0 local/C1 transport |
| AC-S7-C3 | Every §5.3 row has exact disclosure and supported enforcement; absent vocabulary, absent verifier, credential-forbidden provider mode, stale feed/provenance downgrade and redirected plaintext all fail closed as specified. | fixture-verified; C0 refuse paths/C1 supported features |
| AC-S7-C4 | Cancel tree with in-flight unknown; denied compensation; changed undo precondition; unpark without budget reset; fork cannot inherit source grant; jail refuses external mutation. | fixture-verified → live-executed; C0 recovery/C1 tree/fork, C2 snapshot |
| AC-S7-C5 | W2 input cannot mint grant; expired/malformed/competing answers and disconnect preserve distinct receipts; notification duplication/failure leaves durable resource and no unauthorized content. | fixture-verified → live-executed; C1/round 2 |
| AC-S7-C6 | Inspector cross-scope/mutation/injection/pagination probes, ordinary-token refusal, byte/rate/expiry bounds and mid-stream revoke; observed model egress matches recipient decision. | fixture-verified → live-executed; OBS-T2-003, gated C1 metadata/content |
| AC-S7-C7 | Canary writes without current decision refuse; standing expiry/rate/target/evidence exclusions hold; personal edit visibly lacks promotion verdict; single-sample trigger cannot masquerade as statistical evidence. | fixture-verified; C1 governed artifacts/C3 code proposal, X3/X4 gates |

**Public:** publish supported surfaces and accessibility cells, scope and disclosure boundaries, action-versus-effect distinction, opaque/unknown hosted outcomes and exact unsupported capabilities. No accessibility certification or erasure-of-external-copies promise follows from wireframes. T1/T2/T5/T7 **supports**; T3/T6 **supports** explicit evidence and replay boundaries; T4 **supports conditionally** with adapter fidelity; T8 **supports conditionally** on integrated live flows; T9 **supports** typed TS views without replacing identity/native enforcement; T10 **weakens** through surface/security test cost, bounded by shared projections and deferred features.

## 6. Routed findings and observation readouts

All 45 dispatched rows are accounted for. “Accept” below is a proposed design disposition conditional on coordinator acceptance of this note, never a claim that future fixtures ran. Other owners and original landings are retained in the CSV proposals. New execution work is routed to unaccepted build/convergence or surface owners rather than to frozen design units.

| Finding | Proposed disposition | S7 resolution | Remaining work / qualification |
|---|---|---|---|
| FND-P4-005 | accept | §4.3–4.4: Class eligibility is server-checked; human-interactive is one-shot with admitted verifier; no automatic/peer flag approval. | None; presence execution remains a future gate. |
| FND-P5-003 | accept | F1; §4.2/4.5: Ledger binding, fresh revalidation and durable original deadline; Python divergence recorded without rewriting .NET evidence. | None; design resolution only. |
| FND-P2-016 | defer | F12; §4.1–4.2: DeepSeek approval service/caller/UI/ACP path read; no claim of crash-safe or authenticated binding. | X3 remaining approval evidence if relied on; other original owners retain unrelated gaps. |
| FND-P5-012 | defer | F1/F12; §4.2/4.5: MAF Python obligation answered; Deep Agents HITL wiring read; external LangChain internals unexamined. | X3 conditional HITL binding read; other original owners retain unrelated gaps. |
| FND-P10-002 | accept | §4.1/4.5; §5.5: Durable resources and typed handler continuation; no tool replay to recreate approval; W2 input and R3 effect boundaries preserved. | None; earlier accepted co-owner designs supply their parts. |
| FND-P10-011 | accept | §5.3/5.5: Delegated OAuth user identity stays with broker; separate recipient-specific inspection disclosure is gated. | None for this delegated user-credential presentation; broader inspection has its own open row. |
| FND-S1-006 | accept | §3.1–3.3: Q-41 on/fail-closed fixed; no full-mode fallback or approval of unavailable enforcement. | None; Linux/Windows live obligations remain separately open. |
| FND-P12-018 | open | §5.2/5.5: Accessible plain/rich flows, bounded content-free sink; no channel product expansion. | U3/U5/H2 remaining surfaces and public seams. |
| FND-K1-009 | accept | §4.5; §5.4: Durable waits, bottom-up cancellation and separate undo; no replay to reconstruct asks. | None; accepted kernel/tree contracts retained. |
| FND-K1-017 | accept | F1; §4.2/4.5: Durable until original deadline; missing/unattended resume route invalidates with typed deny, not .NET parity assumption. | None. |
| FND-H1-002 | open | §3.3/4.1/4.2: Hosted requests map to host decision resource and narrow once response. | H3 fidelity policy/annotations. |
| FND-H1-003 | open | §3.2–3.3: Repository and participant settings narrow only; never approve an internal bypass. | H3 hosted governance. |
| FND-H1-015 | open | §3.3; §5.4: Tested request-mediating Codex mode, host parse; interrupt is not stop proof; kill/unknown remains visible. | H3 fidelity; X3 current authorization at dispatch. |
| FND-S3-006 | open | §4: Classes, channels, arbitration, presence and clocks specified; schema/long-profile gaps explicit. | X1/X3 answer handle, reviewer mode, clocks and presence representation; L6 verifier. |
| FND-S3-013 | open | §3.3; §5.2: Fidelity downgrade revokes dependent grants and controls; unsupported pre-execution policy refuses. | H3 mappings/annotations. |
| FND-R3-008 | accept | §5.4: Cancel does not undo; opt-in decided absence-safe compensation; unknown remains explicit. | None for presentation; architecture conflicts tracked separately. |
| FND-R3-010 | accept | §4.2/4.5: Pending persists until deadline with eligible route; no-marker permit requires current digest-bound revalidation. | None. |
| FND-R3-018 | open | §5.4: Fresh decisions/revalidation for probes and compensations; repeatOf asks/denies; original decided class preserved. | X3 recovery algorithm convergence. |
| FND-R3-020 | defer | §5.4: No automatic irreversible redispatch; current authorization needed; compensation respects original downgrade and revocation. | X3 transaction/authority convergence; X1 shared fields. |
| FND-E2-013 | open | §4.3: Unattended-deny default; explicit routine-reviewer proposal and cell identity; unavailable reviewer denies. | X1/X3 must resolve S3 unattended mode conflict before reviewer admission. |
| FND-U4-006 | open | §4.1–4.2: Durable resources, no server RPC request, first-valid serialized answer and current receipt. | U3/H2 remaining surface implementations; X1 seam. |
| FND-U4-014 | accept | §5.5: Content-free committed sink intents with event-key dedupe/retries; delivery cannot grant or unpark. | None for S7 notification content policy. |
| FND-U4-016 | open | F5; §4.1–4.2: Bad binding rejects submission only; trusted mediator owns answer handle behind public Engine endpoint. | X1 canonical seam/vocabulary. |
| FND-S6-003 | accept | §5.3: Preview all executable surfaces and changed summary; in-process/downgrade interactive; no auto-update. | None for S7 presentation. |
| FND-S6-005 | accept | §5.3: Distinguish new admission fail-closed from recorded stale existing admission; show age/policy. | None for S7 presentation; execution tests remain future. |
| FND-S4-006 | open | §5.3/5.5: OAuth principal.ask hand-off names issuer/resource/scope delta; broker validation/custody retained. | X4/H2 runtime OAuth fixtures; L7 design matrix only. |
| FND-S4-022 | defer | §4.4; §5.3: Process-env residual disclosed; one-use retry entitlement defined but hidden until origin-binding/consumption schema passes. | X1/X3 once schema and custody/residual; L6 backup policy; X4 execution. |
| FND-R4-005 | open | §5.4/5.5: Explicit unpark and deduplicated attention; no notification/child result auto-unpark. | X1 public unpark/schema; X4 fixture execution. |
| FND-R4-007 | open | §3.3; §5.4: Jailed replay preset; new authority/world binding and source grant nontransfer. | X4 world/jail runtime fixture; X1 missing public controls. |
| FND-S2-002 | open | §5.3: Provider-only explicit principal per placement; residuals shown, credentials/unattended refused. | X1 weaker-mode vocabulary; X4 enforcement fixture. |
| FND-S2-005 | open | §5.3: Operator consent per secret/provider; forbidden secret classes refused. | X1/L6 custody representation/policy. |
| FND-S2-013 | open | §5.3: Public endpoint explicit review; no outbound net.connect substitute; unavailable until capability exists. | X1 port capability; X4 backend fixture. |
| FND-I1-006 | open | §5.6: Conjunction/holdout/margins/flags shown; INCONCLUSIVE never becomes passed. | E4 bundle rule digest. |
| FND-I1-007 | open | §5.6: Proposer never self-promotes; principal actions separate and standing use bounded. | X1 improve actions; I2 optimizer proposals. |
| FND-I1-012 | open | §5.6: 90-day default/max expiry confirmed; explicit targets/rate/review/evidence; no interactive exclusions covered. | X4 code promotion tier/calibration. |
| FND-I1-014 | defer | §5.6: Authorize initial canary and every move; principal-edit clearly unevaluated; single-sample trigger not statistical proof. | X3 trigger/authority; X1 edit record; X4 execution. |
| FND-L3-004 | open | §5.3: Exact-artifact absence waiver/downgrade visible; security floor exception never implies downgrade consent. | X4 CI execution; L7 matrix design only. |
| FND-U2-001 | open | §4.1; §5.1/5.4: Only generated public operations; unavailable controls refuse without private access. | X1/X3/U3/H2 seam convergence. |
| FND-U2-004 | open | §5.2/5.3: Plaintext is explicit principal export; headless reference-only until public contract passes. | X1/X3 presentation/export seam and tier. |
| FND-U2-006 | open | §5.2: Eligible ACP options map durable approvals; cancelled differs from deny; no fabricated success/presence. | H2/X3 protocol/lifecycle mapping; X4 fixture execution. |
| FND-U2-009 | open | §5.2; AC-S7-C2: Explicit clear/freeze/reauth/authorized refresh/current dispatch refusal across surfaces. | U3/H2/X4 execute open OBS-U2-004. |
| FND-R5-002 | open | §4.5: Earliest bound and all clocks displayed; 48h fixture profile explicit, no resets or silent suspension exemption. | X1/X3 clock/profile convergence; X4 fixture execution. |
| FND-W2-001 | open | §5.5: Typed domain input/authority receipts separated; authoritative acceptance expiry and first valid commit. | X1/X3 public workflow fields and operations. |
| FND-T2-003 | open | §5.2; AC-S7-C2: Auth changed clears controls/plaintext; reauthorize receipts/content and never replay approval. | U3/H2/X4 execute cross-surface gate. |
| FND-T2-005 | open | §5.5; AC-S7-C6: Separate principal inspection delegation; choose recipient-specific content.export for model disclosure; tools absent until contract passes. | H2/L6/X1 identity/export schema; X4 execution. |

| Obligation | Evidence now | Proposed status and continuing owner |
|---|---|---|
| OBS-P5-004 | F1: actual Python implementation and tests read; no next-run auto-reject; stored request can resume after unrelated turn. | satisfied; contrary parity readout, no runtime claim |
| OBS-P4r1-004 | F2/sheet: one failed startup diagnostic, no behavior trials; exact artifact under age floor. | open; X4 later admitted local fixture, same v7.8.15 and scripted repeated tool condition |
| OBS-S3-003 | No representative tasks, replicates or paid inference. UI/permit design is not fatigue evidence. | open; X4 build-round live program with U3/H2 surface accounting; ≥5 tasks × ≥3 replicates, matched budgets |
| OBS-U2-004 | Concrete §§4.2/5.2 and AC-S7-C2 fixture specification, no execution. | open; U3/H2 with X4 execution, local C0 and authenticated C1 before release |
| OBS-T2-003 | §5.5 recipient/export proposal and AC-S7-C6, no configured assistant trial. | open; H2/L6/X4 after X1 contract acceptance |

## Question coverage

| # | Unit question / accepted question (abridged) | Answered in | Status |
|---|---|---|---|
| Brief 1 | Modes, rule languages, wildcard rules, profiles and fatigue | §3; §4.3–4.4; §5.2 | answered in design; fatigue empirical result remains OBS-S3-003 |
| Brief 2 | Durable/unattended, hours-long suspension, remote approval and audit | §4; §5.2/5.5 | answered with X1/X3 clock/presence/schema gates; live validation open |
| Acceptance | Unattended never silently widens boundary | §3.3/3.5; §4.3; §5.3/5.4 | designed and fixture obligations explicit; no product execution claimed |
| P5 / K1 | Ledger approval sufficient? resume reject vs durable? | F1; §4.2/4.5 | answered: recorded request necessary, current authority also required |
| K3 / W2 | Task/MCP input route and typed answer receipts | §5.3/5.5 | answered; no input grants authority; C1/public schemas gated |
| S3 / H1 | Opaque coding exec; read-only auto-allow; reviewer identity | §3.3; §4.3 | answered; reviewer new mode gated explicitly |
| S3 / U4 | Presence, multiple clients, local/designated/quorum, deadline | §4.1–4.5 | answered; quorum deferred, missing verifier refuses |
| S4 | Egress once/retry, OAuth, process-env | §4.4; §5.3 | partial: safe fallback decided; X1/X3 retry schema and L6 identity remain |
| S6 / L3 | Executable summary, feed, provenance and age exception | §5.3 | answered; runtime consent fixtures not run |
| W1 | Child asks/spawn/merge/cancel/undo | §3.3; §5.4 | answered |
| R3 | Probes/compensation/repeatOf/unknown | §5.4 | answered for defaults; architecture disagreement routed X3 |
| R4 / L5 | Unpark/replay jail/alerts | §3.3; §5.4/5.5 | answered with public unpark/world schemas gated |
| R5 | Long-HITL clocks/profiles | §4.5 | partial pending X1/X3 central clock vocabulary, no hidden exemption |
| U2 / T2 | Revocation, reauthentication, receipts and plaintext | §5.2/5.3 | answered in design; OBS-U2-004 open |
| T2 | Delegated inspection and recipient disclosure | §5.5 | partial until H2/L6/X1 contract and OBS-T2-003 evidence |
| I1 | Standing defaults, canary and principal-edit | §5.6 | answered for presentation/authority; X3 trigger and X4 tier remain |
| Startup | MAF Python and exact Kilo --auto runtime | F1/F2/F12; §6 | MAF answered; Kilo not answered behaviorally for precise admitted-artifact blockers |

## What I did not examine

- No Heniochos product was implemented or executed; all AC-S7 fixtures, supported presence verifiers and accessibility cells are future execution. Disposition: X4 with U3/H2 after X1/X3/L6 gates.
- No Kilo repeated-tool CLI run occurred. Installed source dependencies were absent; diagnostic stopped on yargs; packaged v7.8.15 was under seven days and not downloaded. Disposition: open OBS-P4r1-004; exact prerequisite and commands in the measurement sheet.
- No approval-fatigue comparison or participant study, no paid model calls. Disposition: OBS-S3-003 stays open; ≥5 tasks × ≥3 matched-budget replicates per arm, counts by class/basis; zero fabricated effect sizes.
- MAF .NET approval internals were not re-read; P5's accepted evidence is inherited. Python tests were inspected, not run; hosted approvals, alternate client routes and all partial-batch cases are not claimed here. Disposition: out of scope for the narrow required Python next-run readout; X3 if later behavior is load-bearing.
- LangChain HITL internals and forged/stale/forked resume handling were not fetched/read. Deep Agents wiring is not their verification. DeepSeek transport authentication and crash restoration were not established. Disposition: new OBS-S7-001 for X3 only if those precedents become load-bearing; Q-33 rows remain multi-owner open.
- No system-wide/runtime/model installation, hosted-service call, Docker repair/run, provider account access or subscription login occurred. Linux completion and Windows enforcement evidence remain their existing open obligations; this note makes no new platform verification claim.
- No general policy-engine adoption, regex language, quorum/consensus protocol, chat channel product or novel public port capability was designed as shipping code. Disposition: outside initial S7 scope; X1 must supply canonical missing vocabulary before any exposed control can execute.
- Existing stores' cryptographic erasure, backup-master recovery and process-env leak prevention were not revalidated. Disposition: X3/L6 custody convergence and X4 execution; residuals explicitly presented, not relabelled safe.
- No model receives trace content and no delegated-inspector disclosure is executed. Disposition: OBS-T2-003 open and content tools absent before contract/test acceptance.

## Open questions

1. **X1 with X3:** converge public mediator/answer-handle, preview binding, single-use egress continuation/origin link and atomic consumption, routine-reviewer eligibility, unpark/recovery/diff, input and principal-action schemas. §4/§5 specify desired behavior and typed unavailable fallback; no private API workaround.
2. **X3 with X1:** settle active/suspended/step/no-progress/run clocks and uncertain crash intervals before long-HITL profile release; settle single-use irreversible redispatch and compensation decision/preauthorization reconciliation without reusing authority.
3. **L6 with X1 and X4:** admit a concrete identity/presence verifier for supported platforms and accessible surfaces. Until then human-interactive weakening/provenance exception remains unavailable; session liveness alone is not presence proof.
4. **H2/L6/X1:** accept recipient-specific content.export binding and separately delegated inspection session before advertising content inspection; ordinary run credentials remain refused.
5. **X3/X1:** resolve canary authorization/trigger semantics and distinguish manual principal edits in event vocabulary. **X4** confirms C3 code-promotion tier and calibrates suggested standing/reviewer/pending limits.
6. **X4 with U3/H2:** schedule the still-open behavioral/live obligations under their artifact/budget gates, including exact Kilo fixture after seven-day admission. L7's verification design is not execution evidence.

No new operator §Q decision is necessary: these are convergence/implementation evidence gates within existing direction. The paid/Docker/runtime-download restrictions remain in force.

## Spec requirements emitted

- REQ-SEC-600 — Preserve separate sandbox preset, mediation mode and finite execution profile; an unattended transition shall never add authority. · fixture-verified · C0 · source finding F3
- REQ-SEC-601 — Parse policy as closed inert data with no executable config, secret values, interpolation or unknown fields. · fixture-verified · C0 · source finding F3
- REQ-SEC-602 — Normalize and display exact supported path, host, argv, tool and finite-set scope semantics with deny-overrides and exclusions. · fixture-verified · C0 · source finding F3
- REQ-SEC-603 — Bind a policy preview to policy, compiler, preset, workspace and fidelity digests and refuse changed bindings before commit. · fixture-verified · C0 · source finding F3
- REQ-SEC-604 — Ship read-only and confined workspace-write presets with protected-path floors and typed refusal of a blanket full/auto-approve mode. · fixture-verified · C0 · source finding F3
- REQ-SEC-605 — Allow opaque exec only inside the explicitly admitted coding sandbox and expose its writable-workspace residual. · live-executed · C0 · source finding F4
- REQ-SEC-606 — Host-side read-only command permits shall use host parsing and current grants, never participant hints or participant policy amendments. · fixture-verified · C1 · source finding F4
- REQ-SEC-607 — Unattended and background child asks shall deny unless a separately admitted explicit mediation contract permits that class, without changing unattended@1 semantics. · fixture-verified · C0/C1 · source finding F4
- REQ-SEC-608 — Expose policy authoring and approval mediation through public standalone ports with no kernel or reference-client dependency. · engineered · C0 · source finding F3
- REQ-SEC-609 — Present durable approval resources through list/watch/answer and never server-initiated JSON-RPC permission requests. · fixture-verified · C0/C1 · source finding F5
- REQ-SEC-610 — Bind each approval to its recorded run, effect, arguments, requirements, complete preview, class, offered scope, route and original deadline. · fixture-verified · C0 · source finding F5
- REQ-SEC-611 — Serialize first valid committed answer, expiry and cancellation; invalid submissions shall not consume pending approval. · fixture-verified · C0 · source finding F5
- REQ-SEC-612 — Deduplicate identical operation retries while refusing changed payloads and authorizing access to historic receipts under current rights. · fixture-verified · C0/C1 · source finding F5
- REQ-SEC-613 — Revalidate current grants, floor, forbids, arguments, fidelity, budgets and enforcement after approval and at dispatch. · fixture-verified · C0 · source finding F5
- REQ-SEC-614 — Keep the privileged answer handle within the trusted mediator and derive decider identity from authenticated service state. · fixture-verified · C0/C1 · source finding F6
- REQ-SEC-615 — Require admitted fresh session/run/digest-bound one-use presence evidence for human-interactive and refuse absent or client-asserted evidence. · fixture-verified · C0 refusal/C1 verifier · source finding F6
- REQ-SEC-616 — Limit automated approvers to explicitly admitted routine scope and budgets, with errors/timeouts denying and principal/interactive classes excluded. · fixture-verified · C1 gated · source finding F4
- REQ-SEC-617 — Record approver mode and reviewer identity/configuration in experiment cell identity and preserve matched budgets. · live-executed · C1 · source finding F4
- REQ-SEC-618 — Distinguish once, run and finite expiring standing grants and never silently widen the selected choice. · fixture-verified · C0/C1 · source finding F5
- REQ-SEC-619 — Keep ordinary standing grants exact-identity scoped, revocable, finite and outside the workspace, excluding sensitive exceptions. · fixture-verified · C1 · source finding F8
- REQ-SEC-620 — Offer egress once after refusal only when a durable atomic single-use retry/origin binding exists; otherwise withhold once instead of issuing a run grant. · fixture-verified · C0 refusal/C1 supported · source finding F8
- REQ-SEC-621 — Restore approval state from durable records without rerunning the original effect to reconstruct a prompt. · fixture-verified · C0 · source finding F7
- REQ-SEC-622 — Preserve original approval expiry and all consumed/reserved execution clocks and budgets across suspend, resume and reconnect. · fixture-verified · C0 · source finding F7
- REQ-SEC-623 — Require an explicit compatible long-HITL profile and show the earliest applicable clock bound without silently changing ordinary defaults. · fixture-verified · C0 core/C1 surface · source finding F7
- REQ-SEC-624 — Treat unavailable routes, uncertain clocks, failed appends and absent enforcement as typed refusal/hold or deadline denial, never approval. · fixture-verified · C0 · source finding F7
- REQ-SEC-625 — Provide equal explicit scope/deny/preview semantics on rich, plain, headless, web and ACP surfaces without accidental Enter/paste approval. · live-executed · C0/C1 · source finding F6
- REQ-SEC-626 — On auth changes disable controls, clear plaintext/previews, discard old-generation data, reauthenticate and refresh current authorized state. · fixture-verified · C0/C1 · source finding F10
- REQ-SEC-627 — Display historical approval separately from current dispatch refusal and reconcile uncertain operation IDs without replaying approval. · fixture-verified · C0/C1 · source finding F5
- REQ-SEC-628 — Show provider-only egress and provider custody with exact residuals and refuse prohibited credential/unattended combinations. · fixture-verified · C1 gated vocabulary · source finding F8
- REQ-SEC-629 — Disclose process-env credential exposure and file/tunnel readback residuals without claiming scrubbing guarantees model-context exclusion. · fixture-verified · C1 · source finding F8
- REQ-SEC-630 — Present OAuth issuer/resource/scope changes through distinct principal hand-off while broker retains tokens and revalidates current effect authority. · fixture-verified · C1 · source finding F10
- REQ-SEC-631 — Refuse public-port execution until an admitted exposure capability exists and require explicit public-audience review. · fixture-verified · C1 gated vocabulary · source finding F8
- REQ-SEC-632 — Require recorded destination/recipient-specific plaintext export and keep unsupported headless content reference-only. · fixture-verified · C0/C1 gate · source finding F10
- REQ-SEC-633 — Present every executable surface and provenance/feed/age evidence, re-consent on changes and never infer downgrade consent from a security floor exception. · fixture-verified · C1 · source finding F8
- REQ-SEC-634 — Distinguish cancel, compensation, undo, unknown attestation and unpark, each with current authority and no hidden effect retry. · fixture-verified · C0/C1 · source finding F9
- REQ-SEC-635 — Require fresh authority and fencing for repeatOf proposals after unknown and default unattended external unknown continuation to fail. · fixture-verified · C0 · source finding F9
- REQ-SEC-636 — Keep replay forks in a new-run jail with explicit world binding and no inherited source approval authority. · fixture-verified · C1/C2 · source finding F9
- REQ-SEC-637 — Keep workflow domain-input responses separate from effect approvals with schema/binding/deadline validation and distinct public receipts. · fixture-verified · C1 · source finding F10
- REQ-SEC-638 — Deliver only content-free bounded approval/run notifications by default with committed intent and idempotent delivery; notifications never grant or unpark. · fixture-verified · C1 · source finding F10
- REQ-SEC-639 — Require separately delegated read-only inspection and current recipient-specific export authority before releasing trace content to a model. · fixture-verified · C1 gated · source finding F10
- REQ-SEC-640 — Require current principal or applicable standing authority before initial canary and each subsequent forward channel move. · fixture-verified · C1/C3 · source finding F11
- REQ-SEC-641 — Present promotion evidence as the registered conjunction and never turn INCONCLUSIVE or missing holdout evidence into an eligible promotion. · fixture-verified · C1 · source finding F11
- REQ-SEC-642 — Bound promotion standing decisions to explicit targets/evidence/rates/review and at most 90 days, excluding interactive changes and self-promotion. · fixture-verified · C1/C3 · source finding F11
- REQ-SEC-643 — Label personal principal edits as unevaluated manual changes and require governed admission before shared or unattended channel use. · fixture-verified · C1 · source finding F11
- REQ-SEC-644 — Keep empirical approval-fatigue and cross-surface/runtime observations open until their required evidence is executed, distinct from design acceptance. · live-executed · C0/C1 · source finding F4

## Proposed register entries

Coordinator merges these append-only proposals. Existing claims are copied verbatim from the current register; other landings are preserved. No unit is marked accepted here.

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-S7-001,https://github.com/microsoft/agent-framework/tree/08851e69d722b0e0961c08eecf8575db995f0172,Python function approval handling and tests,microsoft,2026-10-26T20:43:16Z,microsoft/agent-framework@08851e69d722b0e0961c08eecf8575db995f0172,inspected-code,F1 exact ranges reread; no tests executed; default-branch pin not a shipped-release claim; .NET evidence inherited
SRC-S7-002,https://github.com/Kilo-Org/kilocode/tree/5cc65d1212b00609f9bba7bd25780aa5e64f516d,Kilo source launcher and package requirements,Kilo-Org,2026-10-26T20:43:16Z,Kilo-Org/kilocode@5cc65d1212b00609f9bba7bd25780aa5e64f516d,inspected-code,Source diagnostic stopped before application startup; no doom-loop behavior observed
SRC-S7-003,https://registry.npmjs.org/%40kilocode%2Fcli-darwin-arm64,Exact Kilo application artifact metadata,npm registry,2026-10-26T20:32:32Z,@kilocode/cli-darwin-arm64@7.8.15; dist.shasum ffe5704a499b2af1837ace0ceb40b28a1c915849,official-docs,Metadata only; no artifact fetched; publish2026-10-19T23:43:32.837Z; seven-day eligibility2026-10-26T23:43:32.837Z
SRC-S7-004,docs/design/S7_artifacts/spike-kilo-auto.md,Bounded Kilo source startup diagnostic,Heniochos,2026-10-26T20:24:14Z,Bun1.4.3; PIN-008,local-measurement,One diagnostic exited1 missing yargs; zero provider calls/tools/behavior trials; no performance claim
SRC-S7-005,https://github.com/deepseek-ai/deepseek-harness/tree/687f282e8625c6b8d11ff58211a90524be2e4317,Narrow Q33 approval caller service and clients,deepseek-ai,2026-10-26T20:43:16Z,deepseek-ai/deepseek-harness@687f282e8625c6b8d11ff58211a90524be2e4317,inspected-code,F12 relied-on ranges reread; no authenticated transport or crash-resume proof; no full-slice audit
SRC-S7-006,https://github.com/langchain-ai/deepagentsjs/tree/3f2460333e24a1b15857c2e172c6c191cdbcc690,Narrow Q33 HITL integration wiring and tests,langchain-ai,2026-10-26T20:43:16Z,langchain-ai/deepagentsjs@3f2460333e24a1b15857c2e172c6c191cdbcc690,inspected-code,External LangChain middleware not read; unexecuted test exposes decision-array shape not anti-replay guarantee
SRC-S7-007,docs/design/S7_artifacts/source-read-log.md,Accepted-contract source-read record,Heniochos,2026-10-26T20:43:16Z,S7 accepted-note anchors; Q-41 Q-48 Q-6 Q-47 Q-20 Q-21,prior-program,Accepted design and audit evidence inherited; no fresh claim of vendor live behavior from summaries
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-P4-005,P4,major,"Sandbox-widening approvals need an approval class that auto-approvers, classifiers and remote peers cannot satisfy (Kilo enforces server-side)",accept,Class eligibility is server-checked; human-interactive is one-shot with admitted verifier; no automatic/peer flag approval. None; presence execution remains a future gate. Superseding S7 proposal; no future observation claimed satisfied.,S3; S7 (REQ-POS-412); S7 part at docs/design/S7_approvals_policy.md §4.3–4.4; remaining: None; presence execution remains a future gate.,docs/research/P4_opencode_kilo_qwen_gemini.md#F16; docs/design/S7_approvals_policy.md §4.3–4.4
FND-P5-003,P5,major,MAF binds approval responses to framework-recorded requests (replayed or fabricated approvals cannot authorise) and .NET auto-rejects unanswered requests,accept,"Ledger binding, fresh revalidation and durable original deadline; Python divergence recorded without rewriting .NET evidence. None; design resolution only. Superseding S7 proposal; no future observation claimed satisfied.","S7 approvals design; REQ-POS-519, REQ-POS-520; S7 part at docs/design/S7_approvals_policy.md F1; §4.2/4.5; remaining: None; design resolution only.",docs/research/P5_batteries_harness_libraries.md#F29; docs/design/S7_approvals_policy.md F1; §4.2/4.5
FND-P2-016,P2,note,"Q-33 completeness check (fresh read-only reviewer): DeepSeek Harness 3 slices complete and 6 with gaps, Cordis 8 and 1 (its 5 n/a rows legitimate); no positioning gap",defer,DeepSeek approval service/caller/UI/ACP path read; no claim of crash-safe or authenticated binding. X3 remaining approval evidence if relied on; other original owners retain unrelated gaps. Superseding S7 proposal; no future observation claimed satisfied.,"K2, K3, S7, K7, W1, H2, T1 per docs/planning/reviews/Q33_completeness_check.md; W1 part landed at W1 F1, F4 and §9.12; S7 part at docs/design/S7_approvals_policy.md F12; §4.1–4.2; remaining: X3 remaining approval evidence if relied on; other original owners retain unrelated gaps.",docs/design/W1_subagents.md#f1; docs/design/S7_approvals_policy.md F12; §4.1–4.2
FND-P5-012,P5,note,"Q-33 completeness check (fresh read-only reviewer): Pydantic AI Harness 1 slice complete and 8 with gaps, Deep Agents JS 3 and 6, MAF Harness 3 and 6; no positioning gap; the Python/JS parity table meets the brief",defer,MAF Python obligation answered; Deep Agents HITL wiring read; external LangChain internals unexamined. X3 conditional HITL binding read; other original owners retain unrelated gaps. Superseding S7 proposal; no future observation claimed satisfied.,"K1, K2, K3, R1, R3, S1, S7, T1, E1, H2, P10 per docs/planning/reviews/Q33_completeness_check.md; U4 part landed at U4 §9; S6 part landed at S6 F10; E3 part landed at E3 F21; K5 (Deep Agents Python skills, routed by S6); S7 part at docs/design/S7_approvals_policy.md F1/F12; §4.2/4.5; remaining: X3 conditional HITL binding read; other original owners retain unrelated gaps.",docs/design/U4_server_api.md §9; docs/design/S6_supply_chain_trust.md §10; docs/design/E3_benchmark_interop.md#F21; docs/design/S7_approvals_policy.md F1/F12; §4.2/4.5
FND-P10-002,P10,major,LangGraph interrupt() re-executes the whole node on resume; MAF delivers typed id-keyed responses to a handler without re-execution,accept,Durable resources and typed handler continuation; no tool replay to recreate approval; W2 input and R3 effect boundaries preserved. None; earlier accepted co-owner designs supply their parts. Superseding S7 proposal; no future observation claimed satisfied.,S7/R3/W2 design; REQ-POS-1202; S7 part at docs/design/S7_approvals_policy.md §4.1/4.5; §5.5; remaining: None; earlier accepted co-owner designs supply their parts.,docs/research/P10_orchestration_platform_screen.md#F3; docs/design/W2_workflows_graphs.md#54-human-input-versus-effect-approval; docs/design/S7_approvals_policy.md §4.1/4.5; §5.5
FND-P10-011,P10,minor,"Onyx exposes its index via MCP with delegated, read:search-scoped, short-lived user credentials (documentation)",accept,Delegated OAuth user identity stays with broker; separate recipient-specific inspection disclosure is gated. None for this delegated user-credential presentation; broader inspection has its own open row. Superseding S7 proposal; no future observation claimed satisfied.,S7; S4 part landed at S4 §3.6.3 (REQ-POS-1209); S7 part at docs/design/S7_approvals_policy.md §5.3/5.5; remaining: None for this delegated user-credential presentation; broader inspection has its own open row.,docs/design/S4_credentials_egress.md#f19; docs/design/S7_approvals_policy.md §5.3/5.5
FND-S1-006,S1,major,Claude Code's CLI sandbox (srt) is off by default and fail-open when it cannot start unless failIfUnavailable is set; Kilo also ships off by default,accept,Q-41 on/fail-closed fixed; no full-mode fallback or approval of unavailable enforcement. None; Linux/Windows live obligations remain separately open. Superseding S7 proposal; no future observation claimed satisfied.,S7; operator §Q (default-on posture) (REQ-SEC-100; REQ-SEC-101); S7 part at docs/design/S7_approvals_policy.md §3.1–3.3; remaining: None; Linux/Windows live obligations remain separately open.,docs/research/S1_local_sandbox.md#F16; docs/design/S7_approvals_policy.md §3.1–3.3
FND-P12-018,P12,minor,"OL-128: add accessibility of surfaces, an outbound notification sink for approvals and run state, and content-addressed prompts, skills, profiles and definitions; voice/realtime agents, chat-channel adapters, dedicated multimodal products and a hosted public registry are non-goals for spec 1; media by reference",open,"Accessible plain/rich flows, bounded content-free sink; no channel product expansion. U3/U5/H2 remaining surfaces and public seams. Superseding S7 proposal; no future observation claimed satisfied.","U2; U3; U5; S7; K4; R2; REQ-POS-1404 to REQ-POS-1407; U4 part landed at U4 §3.3, §3.6; S6 part landed at S6 §3.3, §5.2, §5.3 (REQ-SEC-302, REQ-SEC-321); U2 part at docs/design/U2_reference_agent_cli.md §§4/6/7; S7 part at docs/design/S7_approvals_policy.md §5.2/5.5; remaining: U3/U5/H2 remaining surfaces and public seams.",docs/design/U4_server_api.md#f19; docs/design/S6_supply_chain_trust.md §10; docs/design/U2_reference_agent_cli.md §9; docs/design/S7_approvals_policy.md §5.2/5.5
FND-K1-009,K1,minor,"Steer applies at step boundaries, follow-up opens turns, cancel propagates bottom-up to stream, tools (then sandbox kill) and children; approval waits are durable effect states never resolved by re-running code",accept,"Durable waits, bottom-up cancellation and separate undo; no replay to reconstruct asks. None; accepted kernel/tree contracts retained. Superseding S7 proposal; no future observation claimed satisfied.","K1; S7; W1 part landed at W1 §7.3 (REQ-ORC-140) (REQ-KRN-121, REQ-KRN-122); S7 part at docs/design/S7_approvals_policy.md §4.5; §5.4; remaining: None; accepted kernel/tree contracts retained.",docs/design/W1_subagents.md §7.3; docs/design/S7_approvals_policy.md §4.5; §5.4
FND-K1-017,K1,minor,"Cross-unit conflict: P7 REQ-POS-805 keeps pending approvals durable across process loss while P5 REQ-POS-520 rejects requests unanswered at resume; K1 proposes durable until approvalDeadlineMs, then the typed default deny",accept,"Durable until original deadline; missing/unattended resume route invalidates with typed deny, not .NET parity assumption. None. Superseding S7 proposal; no future observation claimed satisfied.",S7 (decides); K1; S7 part at docs/design/S7_approvals_policy.md F1; §4.2/4.5; remaining: None.,docs/design/K1_loop_control_envelope.md#63-exhaustiveness-table; docs/design/S7_approvals_policy.md F1; §4.2/4.5
FND-H1-002,H1,major,"Every side-effecting call of hosted Claude (SDK callback, PreToolUse hook, ACP v1 and v2 request_permission) reached the host decision point and a deny blocked it in every run (30/30 Claude runs: 15 SDK, 15 ACP)",open,Hosted requests map to host decision resource and narrow once response. H3 fidelity policy/annotations. Superseding S7 proposal; no future observation claimed satisfied.,S3; S7; H3 (REQ-HST-120); S7 part at docs/design/S7_approvals_policy.md §3.3/4.1/4.2; remaining: H3 fidelity policy/annotations.,docs/design/H1_participant_abi.md#f2; docs/design/S7_approvals_policy.md §3.3/4.1/4.2
FND-H1-003,H1,major,"Workspace settings can narrow but not widen hosted Claude's authority: project deny applied, project allow and bypass default inert (SDK and claude-agent-acp)",open,Repository and participant settings narrow only; never approve an internal bypass. H3 hosted governance. Superseding S7 proposal; no future observation claimed satisfied.,S7; H3 (REQ-HST-122); S7 part at docs/design/S7_approvals_policy.md §3.2–3.3; remaining: H3 hosted governance.,docs/design/H1_participant_abi.md#f3; docs/design/S7_approvals_policy.md §3.2–3.3
FND-H1-015,H1,major,"Hosted Codex app-server is governable through the box, broker and approval server requests only under approvalPolicy untrusted (on-request under an external sandbox asks nothing); decline blocks 3/3; turn/interrupt ends the turn in 15-19 ms but leaves an approved running command alive 3/3; tokens-only usage equals the broker in 21/22 runs (one post-interrupt report missed the crossing call); Codex reads AGENTS.md up to the enclosing .git unless stopped",open,"Tested request-mediating Codex mode, host parse; interrupt is not stop proof; kill/unknown remains visible. H3 fidelity; X3 current authorization at dispatch. Superseding S7 proposal; no future observation claimed satisfied.","S7; S3; S4 part landed at S4 §3.7 and §4.7; H3 (REQ-HST-114, REQ-HST-124, REQ-HST-125, REQ-HST-137, REQ-HST-138); S7 part at docs/design/S7_approvals_policy.md §3.3; §5.4; remaining: H3 fidelity; X3 current authorization at dispatch.",docs/design/S4_credentials_egress.md §3.7; docs/design/S7_approvals_policy.md §3.3; §5.4
FND-S3-006,S3,major,"Approvals: durable pending effect states bound to approval id and digests, three approval classes naming admissible approver kinds, re-validation before dispatch and on resume, deadlines as typed denies, automated reviewers as approvers outside the monitor; reconciles FND-K1-017's authority half",open,"Classes, channels, arbitration, presence and clocks specified; schema/long-profile gaps explicit. X1/X3 answer handle, reviewer mode, clocks and presence representation; L6 verifier. Superseding S7 proposal; no future observation claimed satisfied.","S3; S7 (channels, deadlines, presence attestation, UX); R3 (REQ-SEC-217 to REQ-SEC-221); S7 part at docs/design/S7_approvals_policy.md §4; remaining: X1/X3 answer handle, reviewer mode, clocks and presence representation; L6 verifier.",docs/design/S3_authority_capabilities.md#f6; docs/design/S7_approvals_policy.md §4
FND-S3-013,S3,major,"Hosted black boxes are governed only through the box, the egress broker, mapped permission requests and the interrupt-and-kill path; admission checks policy against the fidelity record and refuses pre-execution rules nothing can enforce; observed downgrades revoke decision-point-dependent grants",open,Fidelity downgrade revokes dependent grants and controls; unsupported pre-execution policy refuses. H3 mappings/annotations. Superseding S7 proposal; no future observation claimed satisfied.,"H1, H3 (mappings, annotations); S7; S4 part landed at S4 §3.7 (REQ-SEC-230 to REQ-SEC-237); S7 part at docs/design/S7_approvals_policy.md §3.3; §5.2; remaining: H3 mappings/annotations.",docs/design/S4_credentials_egress.md §3.7; docs/design/S7_approvals_policy.md §3.3; §5.2
FND-R3-008,R3,major,"Compensation is an ordinary decided, idempotent, absence-safe effect run as a saga with an unresolved terminal, automatically only for in-doubt recovery or opt-in cancel; edit pre-images are captured but never applied automatically",accept,Cancel does not undo; opt-in decided absence-safe compensation; unknown remains explicit. None for presentation; architecture conflicts tracked separately. Superseding S7 proposal; no future observation claimed satisfied.,S7 (cancel and undo UX); W1 part landed at W1 §7.3 (REQ-ORC-140); S7 part at docs/design/S7_approvals_policy.md §5.4; remaining: None for presentation; architecture conflicts tracked separately.,docs/design/W1_subagents.md §7.3; docs/design/S7_approvals_policy.md §5.4
FND-R3-010,R3,minor,Pending approvals and permitted effects without a marker are never-started: resume keeps the approval until its deadline and re-checks a permitted effect against its recorded argument digest before dispatch,accept,Pending persists until deadline with eligible route; no-marker permit requires current digest-bound revalidation. None. Superseding S7 proposal; no future observation claimed satisfied.,S7 (recheck and approval binding); S7 part at docs/design/S7_approvals_policy.md §4.2/4.5; remaining: None.,docs/design/R3_effect_transaction_model.md#62-the-recovery-procedure-after-any-start-of-a-run-that-has-events; docs/design/S7_approvals_policy.md §4.2/4.5
FND-R3-018,R3,note,"S3 (authority) was accepted during R3 and, per the dispatch, not read: R3's authority-side assumptions (decisions for probes and compensations, recheck on resume, repeatOf default ask) need reconciliation with S3's accepted design",open,Fresh decisions/revalidation for probes and compensations; repeatOf asks/denies; original decided class preserved. X3 recovery algorithm convergence. Superseding S7 proposal; no future observation claimed satisfied.,X3 (reconciliation); S7 (policy defaults); S7 part at docs/design/S7_approvals_policy.md §5.4; remaining: X3 recovery algorithm convergence.,docs/design/R3_effect_transaction_model.md#open-questions; docs/design/S7_approvals_policy.md §5.4
FND-R3-020,R3,major,"Cross-note conflicts between the effect transaction model and the authority model (accepted while R3 ran, unread by it): (a) R3 re-dispatches an in-doubt at-most-once effect (Xp, Cp) as attempt n+1 after a 'not applied' probe (§4.2 step 4, §6.3 B2/B3), while S3 makes an irreversible authorization single-use and never re-executed after dispatched (S3 §4.5, as the tool-system §3.4 also says), so attempt n+1 needs a fresh decision or an explicit authority exception for probe-evidenced re-dispatch; (b) R3 gives a compensation its own decision at recovery time (§4.5), while S3 checks the compensation together with the original call and decides the call as irreversible when the compensation is not permitted, so R3's recorded RecoveryPlan must follow the class as decided (possibly downgraded) or the compensable rows would run an unauthorised compensation; (c) S3 requires revalidation on every observe or idempotent re-execution with deny{revalidation-failed} on failure, while R3 re-checks only the permitted-with-no-marker row and defines no outcome for a failed revalidation of an in-doubt or B8 re-execution. They agree on pure recompute, a single dispatch after recheck for a permit with no marker, approvals lasting until their deadline and unknown classes treated as irreversible",defer,No automatic irreversible redispatch; current authorization needed; compensation respects original downgrade and revocation. X3 transaction/authority convergence; X1 shared fields. Superseding S7 proposal; no future observation claimed satisfied.,"X3 (architecture convergence), with S7 (approval and decision defaults) and U1 (contracts); S7 part at docs/design/S7_approvals_policy.md §5.4; remaining: X3 transaction/authority convergence; X1 shared fields.","coordinator cross-note check at R3 acceptance 2026-10-23 (fresh read-only context aba3cf64, Q-38); docs/design/S7_approvals_policy.md §5.4"
FND-E2-013,E2,minor,"Unattended trials must declare how asks are answered (unattended deny or an automated approver for admissible classes), because an unanswered ask waits for its deadline and then denies; the mode is part of the cell key",open,Unattended-deny default; explicit routine-reviewer proposal and cell identity; unavailable reviewer denies. X1/X3 must resolve S3 unattended mode conflict before reviewer admission. Superseding S7 proposal; no future observation claimed satisfied.,"E2 §3.3, §4.9; REQ-EVAL-208; S7 approver; S7 part at docs/design/S7_approvals_policy.md §4.3; remaining: X1/X3 must resolve S3 unattended mode conflict before reviewer admission.",docs/design/E2_experiment_engine.md#F17; docs/design/S7_approvals_policy.md §4.3
FND-U4-006,U4,major,Approvals are durable resources listed and pushed to every subscribed session and answered by approvals/answer with S3's bindingDigest (first valid answer wins); never server-initiated JSON-RPC requests,open,"Durable resources, no server RPC request, first-valid serialized answer and current receipt. U3/H2 remaining surface implementations; X1 seam. Superseding S7 proposal; no future observation claimed satisfied.",S7 (mediation policies); U3; H2; U2; REQ-DX-210 to REQ-DX-212; U2 part at docs/design/U2_reference_agent_cli.md §§4/6; S7 part at docs/design/S7_approvals_policy.md §4.1–4.2; remaining: U3/H2 remaining surface implementations; X1 seam.,docs/design/U4_server_api.md §3.3 and §5.5; docs/design/U2_reference_agent_cli.md §9; docs/design/S7_approvals_policy.md §4.1–4.2
FND-U4-014,U4,minor,"OL-128 server share: definitions content-addressed and immutable with compare-and-set name pointers; an outbound content-free, HMAC-signed notification sink whose intent commits before delivery",accept,Content-free committed sink intents with event-key dedupe/retries; delivery cannot grant or unpark. None for S7 notification content policy. Superseding S7 proposal; no future observation claimed satisfied.,S7 (what to notify); REQ-DX-216; REQ-DX-270; S7 part at docs/design/S7_approvals_policy.md §5.5; remaining: None for S7 notification content policy.,docs/design/U4_server_api.md#f19; docs/design/S7_approvals_policy.md §5.5
FND-U4-016,U4,minor,"Cross-note: U4's approval rules (the first valid answer resolves, later answers get already_resolved, a binding-digest mismatch rejects only that answer, and the engine forwards answers to DecisionPoint.answer) follow the authority note's §4.7 item 2 and REQ-SEC-219, while the same note's §4.11 state diagram makes a binding mismatch a pending-to-denied transition, §4.9 says only the approval channel holds the answer handle, and no rule covers several answers",open,Bad binding rejects submission only; trusted mediator owns answer handle behind public Engine endpoint. X1 canonical seam/vocabulary. Superseding S7 proposal; no future observation claimed satisfied.,"S7 (approval mediation, modes and multi-answer rule); X1 (answer-handle seam and vocabulary); S7 part at docs/design/S7_approvals_policy.md F5; §4.1–4.2; remaining: X1 canonical seam/vocabulary.","docs/design/S3_authority_capabilities.md §4.7, §4.9, §4.11; docs/design/U4_server_api.md §5.5; FND-U4-015; docs/design/S7_approvals_policy.md F5; §4.1–4.2"
FND-S6-003,S6,major,"Consent that does not cover every executable surface can be bypassed by an update (Gemini omits hook commands; Claude Code shows that a hook exists, not what it runs, and auto-updates); Heniochos re-consents on any change to a capability summary of every executable surface and never auto-updates",accept,Preview all executable surfaces and changed summary; in-process/downgrade interactive; no auto-update. None for S7 presentation. Superseding S7 proposal; no future observation claimed satisfied.,"S6 (REQ-SEC-304, REQ-SEC-318); S7 (presentation); S7 part at docs/design/S7_approvals_policy.md §5.3; remaining: None for S7 presentation.",docs/design/S6_supply_chain_trust.md#f3; docs/design/S7_approvals_policy.md §5.3
FND-S6-005,S6,minor,"goose's OSV check blocks MAL- advisories only for npx and uvx commands, by first package token, and fails open on request, HTTP and parse errors; Heniochos queries the feed over the resolved closure and fails closed at admission by default",accept,Distinguish new admission fail-closed from recorded stale existing admission; show age/policy. None for S7 presentation; execution tests remain future. Superseding S7 proposal; no future observation claimed satisfied.,"S6 (REQ-SEC-309, REQ-SEC-310); S7 (stale-feed presentation); S7 part at docs/design/S7_approvals_policy.md §5.3; remaining: None for S7 presentation; execution tests remain future.",docs/design/S6_supply_chain_trust.md#f5; docs/design/S7_approvals_policy.md §5.3
FND-S4-006,S4,major,"MCP 2026-07-28 makes the client an OAuth 2.1 client with PKCE S256 (refuse without code_challenge_methods_supported), RFC 8707 resource, issuer identity and RFC 9207 iss checks and issuer-keyed credentials; since the MCP client runs in the orchestrator, the broker must be the OAuth client and inject on a route bound to canonical resource and issuer",open,OAuth principal.ask hand-off names issuer/resource/scope delta; broker validation/custody retained. X4/H2 runtime OAuth fixtures; L7 design matrix only. Superseding S7 proposal; no future observation claimed satisfied.,S7 (OAuth hand-off as principal.ask); L3 (MCP client library); L7 (REQ-SEC-425 to REQ-SEC-428); S7 part at docs/design/S7_approvals_policy.md §5.3/5.5; remaining: X4/H2 runtime OAuth fixtures; L7 design matrix only.,docs/design/S4_credentials_egress.md#f8; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts; docs/design/S7_approvals_policy.md §5.3/5.5
FND-S4-022,S4,major,"Design gaps found at acceptance: (a) under the principal-granted process-env weaker mode, output scrubbing covers stdout, stderr and tool results only, so the real value can still reach model context through files the placement writes to the workspace or a body posted through the uninspectable tunnel to the bound destination and read back, and inventory row 19's 'never reaches model context or the ledger' overstates; (b) the grant and session masters are wrapped inside keys.db, which may be backed up, so under recovery-key or os-backup an old backup recovers the current masters, against §5.4's 'never backed up'; (c) a once answer to an egress ask (the authority note's §4.7 offers once but mints grants only for run and standing) has no defined outcome under refuse-then-retry, so the retry asks again",defer,Process-env residual disclosed; one-use retry entitlement defined but hidden until origin-binding/consumption schema passes. X1/X3 once schema and custody/residual; L6 backup policy; X4 execution. Superseding S7 proposal; no future observation claimed satisfied.,X3 (keystore master placement and the process-env residual rule); S7 (disclosure of the weaker mode and the once outcome); X1 (once semantics for net.connect asks); L6 (escrow and restore); L7 (fixtures for row 19 and master rotation); S7 part at docs/design/S7_approvals_policy.md §4.4; §5.3; remaining: X1/X3 once schema and custody/residual; L6 backup policy; X4 execution.,"docs/design/S4_credentials_egress.md §3.6.4, §4.5, §5.4, §6 row 19; docs/design/S3_authority_capabilities.md §4.7; FND-S4-021; docs/design/S7_approvals_policy.md §4.4; §5.3"
FND-R4-005,R4,major,Run-level crash-loop parking: five resumes without a progress fact park the run; automatic resumers skip it; only a recorded unpark or a cancel moves it on,open,Explicit unpark and deduplicated attention; no notification/child result auto-unpark. X1 public unpark/schema; X4 fixture execution. Superseding S7 proposal; no future observation claimed satisfied.,X1 (ledger.run.parked and unparked kinds); S7 (unpark UX); L5 (alerting); S7 part at docs/design/S7_approvals_policy.md §5.4/5.5; remaining: X1 public unpark/schema; X4 fixture execution.,docs/design/L5_deployment_topologies.md §9.1; docs/design/R4_recovery_fork_replay.md#f12; docs/design/S7_approvals_policy.md §5.4/5.5
FND-R4-007,R4,major,"A ledger fork forks the record, not the world: every fork declares a world binding, historical forks are refused when the workspace cannot be reconstructed, and time-travel and counterfactual forks run under a replay@1 jail that denies external effects above observe",open,Jailed replay preset; new authority/world binding and source grant nontransfer. X4 world/jail runtime fixture; X1 missing public controls. Superseding S7 proposal; no future observation claimed satisfied.,S7 (replay@1 preset); S2 (copy-at-head and snapshot bindings); L7 (AC-R4-12); S7 part at docs/design/S7_approvals_policy.md §3.3; §5.4; remaining: X4 world/jail runtime fixture; X1 missing public controls.,docs/design/R4_recovery_fork_replay.md#45-world-binding; docs/design/S7_approvals_policy.md §3.3; §5.4
FND-S2-002,S2,major,Provider domain allowlists are TLS server-name and Host route controls with DNS attached: on E2B a domain allowlist leaves arbitrary DNS and the resolver's whole address (8.8.8.8 on TCP 443) reachable while names are pinned to their real destinations; Modal and Vercel document open DNS or domain fronting; provider-only egress is therefore a named weaker mode,open,"Provider-only explicit principal per placement; residuals shown, credentials/unattended refused. X1 weaker-mode vocabulary; X4 enforcement fixture. Superseding S7 proposal; no future observation claimed satisfied.",S5 (residual exfiltration channels); S7 (granting egress.provider-only); L7 (REQ-SEC-508); S7 part at docs/design/S7_approvals_policy.md §5.3; remaining: X1 weaker-mode vocabulary; X4 enforcement fixture.,docs/design/S2_remote_sandbox_manifest.md#f5; docs/design/S7_approvals_policy.md §5.3
FND-S2-005,S2,minor,"Every provider that injects credentials (E2B rules, Vercel transform, Modal outbound policy, Daytona proxy URL) holds the secret itself; provider injection is the named custody mode provider, operator-named per secret and refused for token sets, key material and principal credentials",open,Operator consent per secret/provider; forbidden secret classes refused. X1/L6 custody representation/policy. Superseding S7 proposal; no future observation claimed satisfied.,X1 (weaker-mode and custody vocabulary); S7 (how the operator names it); L6 (custody policy for provider-held secrets); S7 part at docs/design/S7_approvals_policy.md §5.3; remaining: X1/L6 custody representation/policy.,docs/design/S2_remote_sandbox_manifest.md#75-credentials-and-custody; docs/design/S7_approvals_policy.md §5.3
FND-S2-013,S2,minor,"Port exposure is a decided effect with authenticated endpoints by default, but heniochos/capability@2 has no kind for exposing a port (port appears only as a scope field of net.connect); Vercel exposes ports as public URLs",open,Public endpoint explicit review; no outbound net.connect substitute; unavailable until capability exists. X1 port capability; X4 backend fixture. Superseding S7 proposal; no future observation claimed satisfied.,X1 (capability vocabulary: port exposure); S7 (approval of a public endpoint); S7 part at docs/design/S7_approvals_policy.md §5.3; remaining: X1 port capability; X4 backend fixture.,docs/design/S2_remote_sandbox_manifest.md#49-state-transitions-one-remote-sandbox; docs/design/S7_approvals_policy.md §5.3
FND-I1-006,I1,major,"Promotion decision rules are pre-registered conjunctions over E2 verdicts and flags, one template per claim, with safety guards that require nonInferior; a conjunction of level-alpha tests needs no further adjustment and INCONCLUSIVE never satisfies a rule",open,Conjunction/holdout/margins/flags shown; INCONCLUSIVE never becomes passed. E4 bundle rule digest. Superseding S7 proposal; no future observation claimed satisfied.,E4 (rule digests in bundles); S7 (rule presentation); S7 part at docs/design/S7_approvals_policy.md §5.6; remaining: E4 bundle rule digest.,docs/design/I1_promotion_pipeline.md#f6; docs/design/S7_approvals_policy.md §5.6
FND-I1-007,I1,major,"Humans, agent runs and optimizer runs may propose under identical gates; no proposer promotes its own change, because promotion, rollback, retirement and standing decisions are principal actions no run holds",open,Proposer never self-promotes; principal actions separate and standing use bounded. X1 improve actions; I2 optimizer proposals. Superseding S7 proposal; no future observation claimed satisfied.,X1 (improve.* principal actions; state.write store proposals); I2 (optimizer proposals); S7 (approvals); S7 part at docs/design/S7_approvals_policy.md §5.6; remaining: X1 improve actions; I2 optimizer proposals.,docs/design/I1_promotion_pipeline.md#f7; docs/design/S7_approvals_policy.md §5.6
FND-I1-012,I1,major,"A standing decision is a principal-issued, bounded, expiring record naming targets, proposers, claims and evidence floors; it delegates only the per-change decision, never the evidence, and never covers changes that need interactive consent",open,90-day default/max expiry confirmed; explicit targets/rate/review/evidence; no interactive exclusions covered. X4 code promotion tier/calibration. Superseding S7 proposal; no future observation claimed satisfied.,S7 (issuance presentation and default expiry); X4 (code promotions at C3); S7 part at docs/design/S7_approvals_policy.md §5.6; remaining: X4 code promotion tier/calibration.,docs/design/I1_promotion_pipeline.md#f12; docs/design/S7_approvals_policy.md §5.6
FND-I1-014,I1,major,"Design gaps found at acceptance: (a) the canary stage S6 moves the channel to a split toward the candidate after S4, a forward write, but its entry criteria name no principal or standing decision although channel writes are principal actions, and §7 says S7 is the only forward write; (b) suspension trigger (e) reverts the channel on a new attempted-violation category seen in one stochastic canary run, which is an outcome sample rather than the deterministic fact F11 covers, against the experiment engine's 'not one bad production run' rule and AC-I1-D3; (c) a principal edit is stored as a heniochos/promotion@1 record with basis principal-edit and no holdout behind it",defer,Authorize initial canary and every move; principal-edit clearly unevaluated; single-sample trigger not statistical proof. X3 trigger/authority; X1 edit record; X4 execution. Superseding S7 proposal; no future observation claimed satisfied.,X3 (pipeline authority for canary moves and the single-sample tightening rule); S7 (canary authorisation and principal-edit presentation); X1 (record kinds for principal edits); L7 (fixtures for the canary authorisation and trigger (e)); S7 part at docs/design/S7_approvals_policy.md §5.6; remaining: X3 trigger/authority; X1 edit record; X4 execution.,"docs/design/I1_promotion_pipeline.md §3.3, §6.2, §6.4, §7, F11; docs/design/E2_experiment_engine.md §6.4; FND-I1-013; docs/design/S7_approvals_policy.md §5.6"
FND-L3-004,L3,major,Direct dependencies need expected provenance or an exact-artifact absence waiver; downgrade is human-interactive and never implied by a floor exception,open,Exact-artifact absence waiver/downgrade visible; security floor exception never implies downgrade consent. X4 CI execution; L7 matrix design only. Superseding S7 proposal; no future observation claimed satisfied.,L7 (CI conformance); S7 (review presentation); S7 part at docs/design/S7_approvals_policy.md §5.3; remaining: X4 CI execution; L7 matrix design only.,docs/design/L3_dependency_policy.md#f4; docs/design/S7_approvals_policy.md §5.3
FND-U2-001,U2,major,Reference surfaces require public schema-defined recovery and diff methods; missing engine operations cannot be replaced by private part access,open,Only generated public operations; unavailable controls refuse without private access. X1/X3/U3/H2 seam convergence. Superseding S7 proposal; no future observation claimed satisfied.,X1; X3; H2; S7; REQ-DX-300 to REQ-DX-302; S7 part at docs/design/S7_approvals_policy.md §4.1; §5.1/5.4; remaining: X1/X3/U3/H2 seam convergence.,docs/design/U2_reference_agent_cli.md; docs/design/S7_approvals_policy.md §4.1; §5.1/5.4
FND-U2-004,U2,major,Non-TTY plaintext presentation needs an explicit public recorded export decision; U4 C0 no-content export and useful C0 headless output require convergence,open,Plaintext is explicit principal export; headless reference-only until public contract passes. X1/X3 presentation/export seam and tier. Superseding S7 proposal; no future observation claimed satisfied.,X1; X3; S7; REQ-DX-315; REQ-DX-316; S7 part at docs/design/S7_approvals_policy.md §5.2/5.3; remaining: X1/X3 presentation/export seam and tier.,docs/design/U2_reference_agent_cli.md; docs/design/S7_approvals_policy.md §5.2/5.3
FND-U2-006,U2,major,ACP agent translation preserves durable engine approvals and negotiated v1 versus draft-v2 lifecycle without inventing success or authority,open,Eligible ACP options map durable approvals; cancelled differs from deny; no fabricated success/presence. H2/X3 protocol/lifecycle mapping; X4 fixture execution. Superseding S7 proposal; no future observation claimed satisfied.,H2; S7; X3; L7; REQ-DX-322 to REQ-DX-324; S7 part at docs/design/S7_approvals_policy.md §5.2; remaining: H2/X3 protocol/lifecycle mapping; X4 fixture execution.,docs/design/U2_reference_agent_cli.md; docs/design/S7_approvals_policy.md §5.2
FND-U2-009,U2,minor,Reference clients need an explicit auth_changed and post-approval revocation flow that disables stale controls and never treats an earlier approval as current dispatch permission,open,Explicit clear/freeze/reauth/authorized refresh/current dispatch refusal across surfaces. U3/H2/X4 execute open OBS-U2-004. Superseding S7 proposal; no future observation claimed satisfied.,S7 (approval and reauthentication UX); U3; H2; T2; L7 (revocation fixture); S7 part at docs/design/S7_approvals_policy.md §5.2; AC-S7-C2; remaining: U3/H2/X4 execute open OBS-U2-004.,docs/design/U2_reference_agent_cli.md §§4/6; docs/design/U4_server_api.md §§3.9/6.6; docs/design/S3_authority_capabilities.md §4.7; independent U2 review item 4; docs/design/T2_trace_viewer.md#53-concrete-revocation-and-approval-flow; docs/design/S7_approvals_policy.md §5.2; AC-S7-C2
FND-R5-002,R5,major,Long HITL waits require a declared clock/profile contract preserving authority and original deadlines without resetting consumed budgets or silently excluding suspended time,open,"Earliest bound and all clocks displayed; 48h fixture profile explicit, no resets or silent suspension exemption. X1/X3 clock/profile convergence; X4 fixture execution. Superseding S7 proposal; no future observation claimed satisfied.",X1 (profile and event schema); X3 (clock convergence); S7 (profile surfaces); S7 part at docs/design/S7_approvals_policy.md §4.5; remaining: X1/X3 clock/profile convergence; X4 fixture execution.,"docs/design/R5_scheduling_triggers.md F6; §§4.2-4.5; REQ-RUN-601, REQ-RUN-623, REQ-RUN-624, REQ-RUN-625; docs/design/S7_approvals_policy.md §4.5"
FND-W2-001,W2,major,Public workflow definition resolution driver binding and pending folds plus typed input-control schemas are required for the same participant and engine contracts to cover graph runs,open,Typed domain input/authority receipts separated; authoritative acceptance expiry and first valid commit. X1/X3 public workflow fields and operations. Superseding S7 proposal; no future observation claimed satisfied.,X1; X3; S7; REQ-ORC-200–234; S7 part at docs/design/S7_approvals_policy.md §5.5; remaining: X1/X3 public workflow fields and operations.,docs/design/W2_workflows_graphs.md#48-engine-driver-and-scheduler-mapping-answers-r6-oq8; docs/design/S7_approvals_policy.md §5.5
FND-T2-003,T2,major,Auth changes invalidate controls and plaintext; renewed authentication refreshes authorized state and reauthorizes operation receipts/content without replaying approvals or treating historical answers as current grants,open,Auth changed clears controls/plaintext; reauthorize receipts/content and never replay approval. U3/H2/X4 execute cross-surface gate. Superseding S7 proposal; no future observation claimed satisfied.,S7; U3; H2; L7; S7 part at docs/design/S7_approvals_policy.md §5.2; AC-S7-C2; remaining: U3/H2/X4 execute cross-surface gate.,docs/design/T2_trace_viewer.md#53-concrete-revocation-and-approval-flow; docs/design/S7_approvals_policy.md §5.2; AC-S7-C2
FND-T2-005,T2,major,MCP trace inspection should expose only bounded public read tools under a separately delegated principal session; content needs explicit recipient-specific disclosure authority and mutation paths remain absent,open,Separate principal inspection delegation; choose recipient-specific content.export for model disclosure; tools absent until contract passes. H2/L6/X1 identity/export schema; X4 execution. Superseding S7 proposal; no future observation claimed satisfied.,H2; S7; L6; X1; L7; S7 part at docs/design/S7_approvals_policy.md §5.5; AC-S7-C6; remaining: H2/L6/X1 identity/export schema; X4 execution.,docs/design/T2_trace_viewer.md#6-part-t2-d--bounded-read-only-mcp-inspection; docs/design/S7_approvals_policy.md §5.5; AC-S7-C6
FND-S7-001,S7,major,MAF Python at PIN-015 preserves an unanswered request across an unrelated run and consumes stored request authority on approval; .NET next-run rejection is not Python parity,accept,F1 inspected implementation and tests; OBS-P5-004 answered; no runtime or exactly-once claim,S7 REQ-SEC-610 to REQ-SEC-614,docs/design/S7_approvals_policy.md#f1
FND-S7-002,S7,minor,Kilo v7.8.15 doom_loop behavior under --auto remains unobserved: isolated source startup lacked yargs and exact packaged artifact was below seven full days,open,F2 and measurement sheet; zero behavior trials; no runtime artifact download,X4 later admitted local behavior fixture,docs/design/S7_approvals_policy.md#f2
FND-S7-003,S7,major,Policy authoring separates typed scope presets mediation and clocks; full/auto-approve cannot silently disable sandbox or widen unattended authority,open,F3 and §3; proposed language and mode truth tables,X1 schema; X3 composition; X4 fixtures,docs/design/S7_approvals_policy.md#f3
FND-S7-004,S7,major,Routine automated reviewers need an explicit eligibility contract because the accepted authority algorithm denies every unattended ask,open,F4 and §4.3; unattended-deny remains unchanged until convergence,X1 and X3 reviewer-mode schema; X4 live approval-rate program,docs/design/S7_approvals_policy.md#f4
FND-S7-005,S7,major,First valid committed answer resolves a durable approval; malformed stale or ineligible submissions do not consume it and current authority is checked again at dispatch,open,F5 and §4.1–4.2 resolve mediation semantics; answer-handle/public schema still converge,X1 answer-handle and receipt schema; X3 dispatch transaction,docs/design/S7_approvals_policy.md#f5
FND-S7-006,S7,major,Human-interactive approval requires admitted fresh principal-session-run-digest-bound presence verification and is unavailable when the verifier is absent,open,F6 and §4.4; client flags session liveness and ACP peers cannot self-attest,L6 identity verifier; X1 schema; X4 platform/accessibility execution,docs/design/S7_approvals_policy.md#f6
FND-S7-007,S7,major,Long-HITL surface must expose every applicable clock preserve absolute deadlines and usage and refuse silent suspended-time or crash-gap exemptions,open,F7 and §4.5; ordinary defaults retained; 48-hour fixture profile explicit,X1 and X3 clock convergence; X4 wait fixture,docs/design/S7_approvals_policy.md#f7
FND-S7-008,S7,major,Sensitive review must disclose provider custody egress residuals process-env leakage and every executable surface; once egress retry stays unavailable until single-use origin binding is represented,open,F8 and §4.4/5.3; no new capability kind or broad grant workaround,X1 vocabulary and one-use continuation; X3 residual/atomicity; L6 custody; X4 execution,docs/design/S7_approvals_policy.md#f8
FND-S7-009,S7,major,Unknown-effect failure stops continuation but preserves unresolved accounting holds and later reconciliation; cancel undo unpark and repeat require separate current decided operations,open,F9 and §5.4; conservative defaults; terminal evidence seam explicitly gated,X3 recovery/hold reconciliation; X1 public recovery; X4 fixtures,docs/design/S7_approvals_policy.md#f9
FND-S7-010,S7,major,Domain input cannot mint effect authority and delegated trace content sent to a model needs recipient-specific content.export in addition to a separately authenticated read-only inspection session,open,F10 and §5.2/5.5; content tools remain absent before accepted contract and runtime evidence,X1 schema; H2 and L6 delegation/export; U3 surfaces; X4 execution,docs/design/S7_approvals_policy.md#f10
FND-S7-011,S7,major,Initial canary and every forward channel move need current principal or bounded standing authority; manual principal edits cannot claim evaluated promotion,open,F11 and §5.6; 90-day promotion decision expiry; evidence exclusions retained,X1 principal-action/edit records; X3 canary trigger and authority; X4 tiers/execution,docs/design/S7_approvals_policy.md#f11
FND-S7-012,S7,minor,Q33 targeted reads establish DeepSeek fail-closed answer routing and Deep Agents conditional HITL wiring but do not establish external LangChain anti-replay or transport authentication,defer,F12; read-only helper citations reread; no full-project audit claimed,X3 conditional load-bearing middleware read,docs/design/S7_approvals_policy.md#f12
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-P5-004,"Does MAF Python reject approval requests left unanswered at the next run, as the .NET harness does?",S7,When S7 starts,Code read of MAF Python function-invocation approval handling at PIN-015 (or a superseding pin),S7 approval-binding design; REQ-POS-520,docs/research/S7_*.md; S7 readout/routing: docs/design/S7_approvals_policy.md F1; Python answer differs from .NET; code/tests inspected not executed,satisfied
OBS-P4r1-004,Does kilo run --auto answer the doom_loop permission ask (making the guard inert unattended)?,X4 (local fixture execution after artifact admission),After exact v7.8.15 artifact reaches seven-day eligibility and is admitted,Run kilo v7.8.15 with a scripted model or fixture that repeats one tool call 3 times under --auto; record whether the ask is approved,none,"Superseding row at K1 acceptance (2026-10-22): K1 did not run it (design unit, nothing run) and no longer needs it, because its loop-shape guards end the run failed with a typed reason instead of raising an approval ask (K1 §5.5, REQ-KRN-116); carried to S7 as evidence on auto-approve modes that make guard asks inert; re-stated at H1 acceptance 2026-10-22 as open under S7, because carried in this register means carried forward into the spec rather than re-owned; S7 readout/routing: docs/design/S7_artifacts/spike-kilo-auto.md; no behavioral observation; future same scripted-provider trial",open
OBS-S3-003,"Under heniochos/preset/coding@1, how many approvals per run does the reference coding agent raise on representative tasks, with and without readonly-commands@1, and how are they split by approval class and basis?",X4 with U3 and H2 (build-round live program),Build round 1 live coding cells after budget authorization,">= 5 coding tasks, >= 3 replicates each on the cheapest tier that completes; counts by class and basis from authority.* ledger events; matched budgets",T2 UX half; OL-031; S7 default-mode decision,Superseding row at E2 (2026-10-23): design in docs/design/E2_experiment_engine.md §8 (coding@1 with vs without readonly-commands@1; declared automated approver for routine classes so every ask is counted; 20 tasks x K=3 per arm; Wilson intervals; descriptive; about USD 2); nothing run; S7 readout/routing: docs/design/S7_approvals_policy.md §3.5/4.3; L7 design matrix; counts not measured,open
OBS-U2-004,Do all reference surfaces invalidate stale controls and preserve current authority when authentication or grants are revoked during approval and before dispatch?,U3 and H2 with X4 (execution; L7 design matrix),C0 local authority fixture; C1 authenticated transport before public release,"Revoke a session while subscribed and a grant after approval but before dispatch; observe auth_changed eviction, disabled controls, required reauthentication, refreshed authorized state and typed current-authority refusal; reconnect must not replay a grant or plaintext unavailable under new authority.",Reference approval and authenticated-client live/public claims; REQ-DX-310; REQ-DX-313; REQ-DX-324,FND-U2-009; reference surface revocation matrix; T2 section 5.3 and AC-T2-C2; receipt/content reauthorization after auth_changed explicitly required; S7 readout/routing: docs/design/S7_approvals_policy.md §5.2 and AC-S7-C2; accepted viewer flow; no execution,open
OBS-T2-003,Does the MCP inspection adapter enforce scope recipient caps and revocation while returning accurate bounded evidence references?,H2 with L6 and X4 (execution; X1 contract),C1 metadata after delegated identity acceptance; content after recipient export contract and fixtures,Configured assistant seeded incident corpus; cross-scope/mutation/pagination/injection probes; ordinary run token refused; byte/rate/concurrency/expiry boundaries; revoke during content stream; observed model egress matches explicit recipient decision; no queued unauthorized bytes,REQ-OBS-224; REQ-OBS-225; MCP trace inspection public claims,docs/design/T2_trace_viewer.md sections 6.2-6.4; S7 readout/routing: docs/design/S7_approvals_policy.md §5.5 and AC-S7-C6; content inspection gated,open
OBS-S7-001,If LangChain HITL behavior becomes load-bearing does the exact admitted dependency reject stale duplicate forged edited or forked approval resumes?,X3,Before relying on external HITL binding semantics,Pinned implementation/test read of middleware binding decision count/order and checkpoint/fork authority; executed fixture if a runtime claim is needed,FND-P5-012 remaining conditional S7 evidence gap,docs/design/S7_approvals_policy.md F12,open
OBS-S7-002,Does each admitted human-interactive presence verifier bind live confirmation to the current principal session run and preview without a client-flag or accessibility bypass?,L6 with X4 and U3/H2,Before any human-interactive weaker mode or provenance exception is enabled on that surface,Spoofed flag/TTY absent verifier expired reused wrong-run/digest/session challenge and remote-agent negatives; authorized accessible positive on supported actual platform,REQ-SEC-615; AC-S7-B4,docs/design/S7_approvals_policy.md §4.4,open
OBS-S7-003,Can a once egress approval after refusal authorize exactly one bound retry without replaying its parent effect or becoming a reusable grant?,X1 and X3 (contract) with X4 (execution),Before once is offered for refuse-then-retry egress,Converged origin/retry identity and atomic consume record; race restart lost-response and unknown-use fixtures; unrelated connection cannot consume; parent unknown remains held,REQ-SEC-620; AC-S7-B5,docs/design/S7_approvals_policy.md §4.4,open
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
S7,inference_usd,0,USD,actual,Local-only source diagnostic; zero provider requests/tool behavior trials; no paid batches,2026-10-26T20:43:16Z
S7,elapsed_minutes,27.63,,actual,S7 wall-clock from first heartbeat through final handoff preparation; includes source reads design and checks,2026-10-26T20:48:09Z
```
