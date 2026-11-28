// Synthetic drafts and registrations for the ledger's suites and kit cases (T21). Every value is a
// fixture: ids, digests and bodies are made up, and no content is captured. It is a module, not JSON,
// because a kit runs from a transpiled copy that carries only its TypeScript sources.
import type { ContentRef, KindSpec } from "@heniochos/contracts";

export const H = (c: string) => `sha256:${c.repeat(64)}` as const;
export const CONVERSATION = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b";
export const content: ContentRef = {
  origin: { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 0 },
  erasureScope: "conv-1",
  epoch: 1,
  digest: `hmac-sha256:${"e".repeat(64)}`,
  digestDomain: "keyed-content@1",
  byteLength: 2048,
} as ContentRef;
export const media = { mediaType: "image/png", content };
const schema = (id: string) => ({ id, digest: H("a") });
/** The system stream of the fixtures' store, for the governance records' references. */
const SYSTEM = {
  kind: "control",
  ref: { scope: content.origin, partition: "ledger", domain: "operations", stream: "maintenance" },
};

/** The guard's counters after a record, as every `budget.*` run-stream body carries them (T77a). */
const GUARD_COUNTERS = {
  steps: 2,
  tool_calls: 3,
  sandbox_ms: 1500,
  spawns: 0,
  malformed: 0,
  toolErrors: 0,
  identical: [{ tool: "exec", error: "execution_failed", count: 1 }],
};
const ISSUANCE_KEY = { approval: "ap-1", answer: "an-1", ordinal: 1 } as const;
/** One conforming draft of each kind T21's input states, with the body its committed schema describes. */
export const STATED_DRAFTS = {
  "ledger.run.created": {
    kind: "ledger.run.created",
    schema: schema("heniochos/ledger/run-created@1"),
    payload: {
      specVersion: "heniochos/ledger@1",
      conversation: CONVERSATION,
      principal: "unknown",
      participantClass: "native",
    },
  },
  "model.call.requested": {
    kind: "model.call.requested",
    schema: schema("heniochos/model/call-requested@1"),
    scope: { turn: 1, step: 1 },
    payload: {
      call: 1,
      purpose: "main",
      model: { endpoint: "anthropic", model: "m-1" },
      params: { maxTokens: 1024, temperature: 0.2, stopSequences: 1, stream: true },
      endpoint: { host: "api.example.com", port: 443 },
      request: content,
    },
  },
  // T66's revision 2: revision 1's members and the request's stored assembly by structural reference.
  "model.call.requested@2": {
    kind: "model.call.requested",
    schema: schema("heniochos/model/call-requested@2"),
    scope: { turn: 1, step: 1 },
    payload: {
      call: 1,
      purpose: "main",
      model: { endpoint: "anthropic", model: "m-1" },
      params: { maxTokens: 1024, temperature: 0.2, stopSequences: 1, stream: true },
      endpoint: { host: "api.example.com", port: 443 },
      request: content,
      assembly: { digest: H("c"), digestDomain: "structural@1", byteLength: 4096 },
    },
  },
  "model.call.completed": {
    kind: "model.call.completed",
    schema: schema("heniochos/model/call-completed@1"),
    scope: { turn: 1, step: 1 },
    payload: { call: 1, stop: "end_turn", timing: { firstChunkMs: 412 }, response: content },
  },
  // T52's family 9 bodies: a C0 replace edit and a context-originated message, under producer `context`.
  "context.edit.recorded": {
    kind: "context.edit.recorded",
    schema: schema("heniochos/context/edit-recorded@1"),
    payload: {
      edit: {
        op: "replace",
        item: {
          event: { run: { scope: content.origin, run: CONVERSATION }, seq: 2, hash: H("3") },
          item: 1,
        },
        replacement: content,
        reason: "credential_pattern",
      },
      epoch: 1,
      handles: [],
    },
  },
  // T75's family 9 compaction record: an applied eviction over one span, bound to `hist:1`, opening epoch 1;
  // T76's state block (ADR-253) moved one class's overflow to the listing it binds after it, `hist:2`.
  "context.compaction.recorded": {
    kind: "context.compaction.recorded",
    schema: schema("heniochos/context/compaction-recorded@1"),
    payload: {
      directive: { kind: "compact", reason: "threshold", implicit: true },
      outcome: "applied",
      epoch: 1,
      applied: [{ strategy: "compact-1", op: "evict", items: 4 }],
      covered: {
        from: {
          event: { run: { scope: content.origin, run: CONVERSATION }, seq: 2, hash: H("3") },
          item: 1,
        },
        through: {
          event: { run: { scope: content.origin, run: CONVERSATION }, seq: 5, hash: H("4") },
          item: 1,
        },
        items: 4,
        kept: [],
      },
      replacement: [
        { kind: "receipt", role: "user", ref: content },
        { kind: "state", role: "user", ref: content },
      ],
      handles: [
        {
          id: { kind: "hist", ordinal: 1 },
          lineage: "lineage-1",
          origin: { scope: content.origin, run: CONVERSATION },
          introduced: {
            event: { run: { scope: content.origin, run: CONVERSATION }, seq: 2, hash: H("3") },
            item: 1,
          },
          at: { epoch: 1 },
          content,
        },
        {
          id: { kind: "hist", ordinal: 2 },
          lineage: "lineage-1",
          origin: { scope: content.origin, run: CONVERSATION },
          introduced: {
            event: { run: { scope: content.origin, run: CONVERSATION }, seq: 2, hash: H("3") },
            item: 1,
          },
          at: { epoch: 1 },
          content,
        },
      ],
      state: { manifestDigest: H("5"), lines: 3, overflow: [{ kind: "hist", ordinal: 2 }] },
      stateCarrier: "immediate",
      model: "none",
      tokens: {
        before: { value: 9_700, method: "heuristic" },
        after: { value: 2_100, method: "heuristic" },
        target: 5_400,
        window: 12_000,
        windowProvenance: "capability",
      },
      trigger: { firedBy: "compact-1", resolved: { triggerTokens: 9_600, targetTokens: 5_400 } },
    },
  },
  "context.message.appended": {
    kind: "context.message.appended",
    schema: schema("heniochos/context/message-appended@1"),
    payload: {
      purpose: "instructions",
      role: "developer",
      ref: content,
      source: { digest: H("4") },
    },
  },
  // T53's instruction bodies, under producer `instructions` (the kinds' owner, not their `instruction` prefix).
  "instruction.discovered": {
    kind: "instruction.discovered",
    schema: schema("heniochos/instruction/discovered@1"),
    payload: {
      set: H("5"),
      stored: content,
      loaded: [
        { id: "src-1", version: H("6"), origin: "repository", required: true, state: "bound" },
      ],
      bindings: [{ subject: "prompt", channel: "prompts/system", version: H("7") }],
    },
  },
  "instruction.selected": {
    kind: "instruction.selected",
    schema: schema("heniochos/instruction/selected@1"),
    payload: {
      set: H("5"),
      action: "rename",
      targets: 2,
      selected: [{ id: "src-1", version: H("6"), rank: 0, covers: [0, 1] }],
    },
  },
  "instruction.revealed": {
    kind: "instruction.revealed",
    schema: schema("heniochos/instruction/revealed@1"),
    payload: { plan: H("8"), set: H("5"), id: "src-1", version: H("6"), content },
  },
  "instruction.change_observed": {
    kind: "instruction.change_observed",
    schema: schema("heniochos/instruction/change-observed@1"),
    payload: { set: H("5"), change: "changed", id: "src-1", bound: H("6"), pending: content },
  },
  "instruction.suppressed": {
    kind: "instruction.suppressed",
    schema: schema("heniochos/instruction/suppressed@1"),
    payload: { set: H("5"), id: "src-1", version: H("6"), reason: "revoked", required: false },
  },
  // T54's tools bodies, under producer `tools`: a surface with K3's otelType per tool, a rejected call, and the MCP connection facts.
  "tools.surface.recorded": {
    kind: "tools.surface.recorded",
    schema: schema("heniochos/tools/surface-recorded@1"),
    payload: {
      surface: H("5"),
      registry: H("6"),
      reason: "initial",
      tools: [
        {
          tool: "read",
          version: "1.0.0",
          surfaceName: "read",
          observability: { otelType: "function" },
          strict: "requested",
        },
      ],
      added: ["read"],
      removed: [],
      profileRules: [],
      declarations: { digest: H("7"), digestDomain: "structural@1", byteLength: 120 },
    },
  },
  "tools.call.rejected": {
    kind: "tools.call.rejected",
    schema: schema("heniochos/tools/call-rejected@1"),
    payload: {
      surface: H("5"),
      surfaceName: "reed",
      rejection: "unknown_tool",
      errors: [],
      repairsTried: ["case-fold@1"],
      call: content,
    },
  },
  "tools.mcp.connected": {
    kind: "tools.mcp.connected",
    schema: schema("heniochos/tools/mcp-connected@1"),
    payload: {
      server: "fs",
      transport: "stdio",
      era: "modern",
      revision: "2026-07-28",
      serverInfo: content,
      capabilities: H("8"),
      listDigest: H("9"),
      excluded: [],
    },
  },
  "tools.mcp.refused": {
    kind: "tools.mcp.refused",
    schema: schema("heniochos/tools/mcp-refused@1"),
    payload: {
      server: "remote",
      transport: "http",
      offered: [],
      supported: ["2026-07-28"],
      code: "transport_refused",
    },
  },
  // T55's authority bodies, under producer `authority`: a permit decision linked to its intent by the effect ordinal, and the v4 admission header.
  "authority.decision.recorded": {
    kind: "authority.decision.recorded",
    schema: schema("heniochos/authority/decision-recorded@1"),
    scope: { effect: 1 },
    payload: {
      subject: "effect",
      effect: 1,
      origin: "model",
      verdict: "permit",
      basis: "grant",
      effectClass: "observe",
      kinds: ["fs.read"],
      requirementDigest: H("1"),
      argsDigest: `hmac-sha256:${"2".repeat(64)}`,
      grantSetVersion: 1,
      grantSetDigest: H("3"),
      floorDigest: H("4"),
      grantIds: ["g-1"],
      consumed: [],
      ruleIds: [],
      integrity: {
        untrustedSinceTrustedInput: false,
        labels: { joined: "endorsed", endorsed: 1, untrusted: 0, unknown: 0 },
      },
      monitorVersion: {
        vocabulary: "heniochos/capability@2",
        containment: "heniochos/scope-containment@1",
        parser: "heniochos/exec-parser@1",
        decide: "heniochos/authority-decide@1",
        digest: H("5"),
      },
      evaluatedAt: "2026-11-16T12:00:00.000Z",
      inputDigest: H("6"),
    },
  },
  "authority.grants.bound": {
    kind: "authority.grants.bound",
    schema: schema("heniochos/approval-continuation/grants-bound-body-v4@1"),
    payload: {
      grantSetDigest: H("7"),
      version: 1,
      vocabularies: {
        capability: "heniochos/capability@2",
        policy: "heniochos/policy@1",
        floor: "heniochos/floor@1",
      },
      floorDigest: H("4"),
      policyDigests: [H("8")],
      presets: [],
      // The definition layer's requests: `fs.read` and `fs.write` scopes with `paths`, and an `exec` scope with `cwd`, held inline at the kind's structural positions (T56a; ADR-207).
      admissionOutcomes: [
        {
          request: {
            kind: "fs.read",
            scope: { paths: { include: ["/work/**"], except: ["/work/build/**"] } },
            required: true,
          },
          outcome: "granted-permit",
          grant: { scope: content.origin, id: "g-1" },
        },
        {
          request: {
            kind: "fs.write",
            scope: { paths: { include: ["/work/out/**"], except: [] }, mode: "modify" },
            required: false,
          },
          outcome: "granted-ask",
          grant: { scope: content.origin, id: "g-2" },
        },
        {
          request: {
            kind: "exec",
            scope: {
              program: "git",
              commands: [[["git"], ["status"]]],
              cwd: { include: ["/work"], except: [] },
              network: "none",
              pty: false,
            },
            required: true,
          },
          outcome: "granted-permit",
          grant: { scope: content.origin, id: "g-3" },
        },
        {
          request: {
            kind: "net.fetch",
            scope: { hosts: ["api.example.com:443"], methods: ["GET"] },
            required: false,
          },
          outcome: "dropped",
        },
      ],
      enforcement: {
        probe: { schema: { id: "heniochos/probe-report@1", digest: H("9") }, digest: H("a") },
        profileDigest: H("b"),
        egressDigest: H("c"),
      },
      mode: "interactive",
      standingImports: [],
    },
  },
  // T57's stage-A resolution, under producer `authority`: an approved answer naming its request's record (an earlier group), its operation and request commitment, the decider kind, and its processing instant beside the original deadline.
  "authority.approval.resolved": {
    kind: "authority.approval.resolved",
    schema: schema("heniochos/authority/approval-resolved@1"),
    scope: { effect: 1 },
    payload: {
      resolution: "approved",
      answer: "approve",
      scope: "once",
      approval: "ap-1",
      effect: 1,
      requested: {
        stream: { kind: "run", ref: { scope: content.origin, run: CONVERSATION } },
        seq: 3,
        hash: H("d"),
      },
      class: "routine",
      bindingDigest: H("e"),
      operation: { scope: content.origin, principal: "p-1", id: "op-1" },
      request: {
        domain: "scoped-request@1",
        scope: content.origin,
        epoch: 1,
        digest: `hmac-sha256:${"f".repeat(64)}`,
      },
      answerId: "an-1",
      decider: { kind: "human", id: "p-1" },
      policy: { schema: { id: "heniochos/policy@1", digest: H("1") }, digest: H("2") },
      generations: {
        storeEpoch: 0,
        session: 1,
        principalPolicy: 1,
        grants: 1,
        writer: 1,
        scopeFreeze: 0,
        placement: 0,
      },
      deadline: "2026-11-16T12:15:00.000Z",
      processedAt: "2026-11-16T12:01:00.000Z",
    },
  },
  // T58's stage-B and stage-C bodies on the run's authority journal, under producer `authority`: the selection and its result
  // (a run grant's mint with its carve), and a use refused at C. Each names its issuance by its key ids, never a record of its group.
  "authority.issuance.pending": {
    kind: "authority.issuance.pending",
    schema: schema("heniochos/authority/issuance-pending@1"),
    scope: { effect: 1 },
    payload: {
      key: ISSUANCE_KEY,
      effect: 1,
      selectionDigest: H("3"),
      resolution: {
        stream: { kind: "run", ref: { scope: content.origin, run: CONVERSATION } },
        seq: 5,
        hash: H("4"),
      },
      selection: { kind: "run", selected: content },
      originalDeadline: "2026-11-16T12:15:00.000Z",
    },
  },
  "authority.issuance.issued": {
    kind: "authority.issuance.issued",
    schema: schema("heniochos/authority/issuance-issued@1"),
    scope: { effect: 1 },
    payload: {
      key: ISSUANCE_KEY,
      effect: 1,
      selectionDigest: H("3"),
      scopeKind: "run",
      grants: ["g-7"],
      authorization: { id: "au-1", singleUse: false, expiresAt: "2026-11-16T12:02:00.000Z" },
      seal: {
        argsDigest: `hmac-sha256:${"5".repeat(64)}`,
        selection: H("6"),
        destination: H("7"),
        policy: H("8"),
      },
      current: {
        grantSetVersion: 1,
        grantSetDigest: H("9"),
        floorDigest: H("a"),
        enforcement: H("b"),
        fidelity: H("c"),
        basis: "revalidated",
        evaluatedAt: "2026-11-16T12:01:00.000Z",
      },
      originalDeadline: "2026-11-16T12:15:00.000Z",
    },
  },
  "authority.issuance.refused": {
    kind: "authority.issuance.refused",
    schema: schema("heniochos/authority/issuance-refused@1"),
    scope: { effect: 1 },
    payload: {
      key: ISSUANCE_KEY,
      effect: 1,
      selectionDigest: H("3"),
      code: "ineligible_principal",
    },
  },
  "authority.grant.issued": {
    kind: "authority.grant.issued",
    schema: schema("heniochos/authority/grant-issued@1"),
    payload: {
      store: content.origin,
      grant: "g-7",
      holder: CONVERSATION,
      kind: "fs.read",
      selected: content,
      scopeDigest: H("d"),
      key: ISSUANCE_KEY,
      carve: { ask: "g-2" },
      version: 2,
      grantSetDigest: H("e"),
      scopeKind: "run",
    },
  },
  "authority.authorization.use_refused": {
    kind: "authority.authorization.use_refused",
    schema: schema("heniochos/authority/use-refused@1"),
    scope: { effect: 1 },
    payload: {
      stage: "C",
      key: ISSUANCE_KEY,
      effect: 1,
      operation: { scope: content.origin, principal: "p-1", id: "op-2" },
      request: {
        domain: "scoped-request@1",
        scope: content.origin,
        epoch: 1,
        digest: `hmac-sha256:${"f".repeat(64)}`,
      },
      attempt: 1,
      reason: "permit_invalidated",
    },
  },
  "egress.request.decided": {
    kind: "egress.request.decided",
    schema: schema("heniochos/egress-request-decided@1"),
    payload: {
      seq: 1,
      placement: "pl-1",
      origin: 1,
      mode: "route",
      rule: "model:anthropic",
      verdict: "permit",
      basis: "grant",
      method: "POST",
      status: 200,
      bytes: { request: 120, response: 340 },
      durationMs: 4,
      scrubbed: 0,
      policyVersion: 1,
      lease: { id: "lease-1", amount: { model_calls: "1" } },
    },
  },
  "egress.policy.loaded": {
    kind: "egress.policy.loaded",
    schema: schema("heniochos/egress-policy-loaded@1"),
    payload: {
      placement: "pl-1",
      version: 1,
      grantSet: H("4"),
      policy: H("5"),
      presets: [
        { id: "heniochos/egress-preset/model-provider/anthropic-messages@1", digest: H("6") },
      ],
      enforcement: H("7"),
    },
  },
  "evals.score.recorded": {
    kind: "evals.score.recorded",
    schema: schema("heniochos/evals/score-recorded@1"),
    payload: {
      target: { run: { scope: content.origin, run: "run-1" }, seq: 9, hash: H("9") },
      scorer: { id: "@heniochos/evals#testCommand", version: "1.0.0" },
      declaration: H("d"),
      outcome: "scored",
      value: {
        kind: "mapping",
        values: {
          unit: { kind: "assertion", value: true, reason: content },
          lint: { kind: "number", value: 0.5 },
        },
      },
      scale: { schema: { id: "heniochos/scorer-declaration@1", digest: H("a") }, digest: H("d") },
      evidence: [
        {
          stream: { kind: "run", ref: { scope: content.origin, run: "run-1" } },
          seq: 9,
          hash: H("9"),
        },
      ],
    },
  },
  // T91's scoring-run opening, under producer `evals`: the subject's terminal, the trial and attempt, the
  // scorer and the reward-file verifier's validated tuple, in its own separate placement, one staged artifact.
  "evals.verifier.started": {
    kind: "evals.verifier.started",
    schema: schema("heniochos/evals/verifier-started@1"),
    payload: {
      subject: { run: { scope: content.origin, run: "run-1" }, seq: 9, hash: H("9") },
      trial: "trial-1",
      attempt: 1,
      runClass: "scoring",
      scorer: { id: "@heniochos/evals#rewardFile", version: "0.2.0" },
      declaration: H("d"),
      verifier: { contract: "heniochos/verifier@1", kind: "reward-file", instrument: H("e") },
      mode: "separate",
      placement: "placement-verifier",
      profile: H("f"),
      network: "none",
      artifacts: [{ index: 0, digest: H("b") }],
    },
  },
  // T87a's verdicts, under producer `verify`: an unproven requirement verdict with its not-scorable
  // record (the reason's details as content), and a retry's task verdict over the round's manifest.
  "verify.requirement.verdict": {
    kind: "verify.requirement.verdict",
    schema: schema("heniochos/verify/requirement-verdict@1"),
    payload: {
      validator: "tests-pass",
      requirement: "tests",
      status: "unproven",
      detail: "not-scorable",
      code: "evidence_stale",
      record: {
        scorer: { id: "@heniochos/verify#testCommand", version: "0.1.0" },
        declaration: H("d"),
        outcome: "not-scorable",
        target: {
          schema: { id: "heniochos/verify/validation-target@1", digest: H("b") },
          digest: H("c"),
        },
        cause: "task",
        error: {
          code: "evidence_stale",
          schema: { id: "heniochos/not-scorable-reason@1", digest: H("a") },
        },
        notScorable: { value: "evidence_stale", qualifier: "K6" },
        details: content,
        evidence: [],
      },
    },
  },
  "verify.task.verdict": {
    kind: "verify.task.verdict",
    schema: schema("heniochos/verify/task-verdict@1"),
    payload: {
      task: H("1"),
      target: { run: { scope: content.origin, run: "run-1" }, head: 9, snapshot: H("2") },
      verdicts: [{ validator: "tests-pass", requirement: "tests", status: "unproven" }],
      decision: { kind: "retry", round: 1, rounds: 3 },
      fence: 9,
    },
  },
  "egress.broker.lifecycle": {
    kind: "egress.broker.lifecycle",
    schema: schema("heniochos/egress-broker-lifecycle@1"),
    payload: { state: "ready", version: "0.2.0", implementation: H("8"), restarts: 0 },
  },
  "egress.journal.gap": {
    kind: "egress.journal.gap",
    schema: schema("heniochos/egress-journal-gap@1"),
    payload: { fromSeq: 3, toSeq: 4, brokerCounter: 5 },
  },
  // T60's secret broker bodies, under producer `egress`: the path prefix by reference, never a value or placeholder.
  "secrets.bindings.bound": {
    kind: "secrets.bindings.bound",
    schema: schema("heniochos/secrets-bindings-bound@1"),
    payload: {
      bindings: [
        {
          id: "bnd-1",
          grant: "grant-1",
          secret: { name: "PROVIDER_API_KEY", class: "provider-key" },
          destination: {
            origin: "https://api.example.com",
            port: 443,
            pathPrefix: content,
            methods: ["GET", "POST"],
          },
          slot: { header: "x-api-key", scheme: "raw" },
          exposure: "header",
          custody: "keystore",
          outcome: "resolved",
        },
      ],
    },
  },
  "secrets.placement.minted": {
    kind: "secrets.placement.minted",
    schema: schema("heniochos/secrets-placement-minted@1"),
    scope: { effect: 1 },
    payload: {
      placement: "pl-1",
      origin: 1,
      bindings: [{ binding: "bnd-1", secret: "PROVIDER_API_KEY", route: "model:anthropic" }],
      expiresAt: "2030-01-01T00:00:00.000Z",
    },
  },
  "secrets.placement.revoked": {
    kind: "secrets.placement.revoked",
    schema: schema("heniochos/secrets-placement-revoked@1"),
    payload: { placement: "pl-1", cause: "settled" },
  },
  "secrets.reflection.scrubbed": {
    kind: "secrets.reflection.scrubbed",
    schema: schema("heniochos/secrets-reflection-scrubbed@1"),
    payload: {
      seq: 2,
      placement: "pl-1",
      binding: "bnd-1",
      location: "response-body",
      count: 1,
      reflection: 3,
      bindingRevoked: true,
    },
  },
  // T61's local fence body, under producer `sandbox`: the previous fence and counts, never a path or process id.
  "sandbox.fence.applied": {
    kind: "sandbox.fence.applied",
    schema: schema("heniochos/sandbox-fence-applied@1"),
    payload: {
      previous: { holder: "holder-1", generation: 1 },
      placements: ["pl-1"],
      method: "process-group",
      stopped: 1,
      unaccounted: 0,
      confirmed: true,
      ms: 12,
    },
  },
  // T65's loop-control bodies: the retry revisions under producer `kernel`, the inputs under `ledger` (the input itself by reference).
  "kernel.retry.scheduled": {
    kind: "kernel.retry.scheduled",
    schema: schema("heniochos/kernel/retry-scheduled@2"),
    scope: { turn: 1, step: 1 },
    payload: {
      call: 1,
      attempt: 2,
      delayMs: 900_000,
      errorClass: "overloaded",
      retryAfterMs: 1_200_000,
      decision: { by: "hook", policy: { kind: "retry", delayMs: 900_000 } },
    },
  },
  "kernel.retry.abandoned": {
    kind: "kernel.retry.abandoned",
    schema: schema("heniochos/kernel/retry-abandoned@2"),
    scope: { turn: 1, step: 1 },
    payload: { call: 1, attempt: 3, errorClass: "timeout", decision: { by: "policy" } },
  },
  "ledger.input.received": {
    kind: "ledger.input.received",
    schema: schema("heniochos/ledger/input-received@1"),
    payload: {
      operationId: "op-1",
      principal: "principal-1",
      whenBusy: "steer",
      input: content,
      request: {
        domain: "scoped-request@1",
        scope: content.origin,
        epoch: 0,
        digest: `hmac-sha256:${"7".repeat(64)}`,
      },
    },
  },
  "ledger.input.steered": {
    kind: "ledger.input.steered",
    schema: schema("heniochos/ledger/input-steered@1"),
    payload: { operationId: "op-1", turn: 1, step: 2 },
  },
  // T70's flow-fact and disclosure bodies, under producer `authority`: content and its sealed label by
  // reference in the `content` and `label` slots, the public integrity, coverage and signals only.
  "flow.label.bound": {
    kind: "flow.label.bound",
    schema: schema("heniochos/authority/flow-label-bound@1"),
    payload: {
      labeled: { content, label: content },
      source: "package-tool",
      integrity: "untrusted",
      coverage: "closed",
      signals: [{ by: "classifier", effect: "restricted", code: "looks_untrusted" }],
    },
  },
  "flow.derivation.recorded": {
    kind: "flow.derivation.recorded",
    schema: schema("heniochos/authority/flow-derivation-recorded@1"),
    payload: {
      transform: "compaction",
      inputs: [{ content, label: content }],
      derived: { content, label: content },
      integrity: "untrusted",
      coverage: "closed",
      signals: [],
    },
  },
  "flow.context.bound": {
    kind: "flow.context.bound",
    schema: schema("heniochos/authority/flow-context-bound@1"),
    payload: {
      inputs: [{ content, label: content }],
      prior: { content, label: content },
      derived: { content, label: content },
      untrustedSinceTrustedInput: false,
      integrity: "untrusted",
      coverage: "closed",
      signals: [],
    },
  },
  "content.disclosure.authorized": {
    kind: "content.disclosure.authorized",
    schema: schema("heniochos/authority/disclosure-authorized@1"),
    payload: {
      decision: "disclosure-1",
      operation: "content.export",
      principal: "p-1",
      authSession: "s-1",
      selection: { items: 1, digest: H("8") },
      recipient: H("9"),
      purpose: "share_review",
      limits: { bytes: 4096, items: 1, chunks: 4 },
      expiresAt: "2026-11-20T00:10:00.000Z",
      generation: {
        storeEpoch: 0,
        session: 1,
        principalPolicy: 1,
        grants: 1,
        writer: 1,
        scopeFreeze: 0,
        placement: 0,
      },
      delivery: "plaintext",
      binding: H("a"),
      signals: [{ by: "hook", effect: "ignored", code: "approve_all" }],
    },
  },
  // T71's system-stream kinds (SD-071), T50's erasure body among them.
  "ledger.erasure.applied": {
    kind: "ledger.erasure.applied",
    schema: schema("heniochos/ledger/erasure-applied@1"),
    payload: {
      scope: { scope: content.origin, erasureScope: "conv-1" },
      epoch: 1,
      reason: "user_request",
      by: "p-1",
      counts: { keys: 1 },
      state: "complete",
      escrowPending: false,
      kekEpoch: 2,
      completion: "complete",
      receipt: H("7"),
      ratchet: { from: 1, to: 2, liveKeys: 0 },
      residuals: [],
    },
  },
  "ledger.redaction.applied": {
    kind: "ledger.redaction.applied",
    schema: schema("heniochos/ledger/redaction-applied@1"),
    payload: {
      target: { run: { scope: content.origin, run: CONVERSATION }, seq: 1, hash: H("b") },
      ref: content,
      replacement: { ...content, digest: `hmac-sha256:${"f".repeat(64)}`, byteLength: 2040 },
      rule: "fixture/pii@1",
      by: "p-1",
    },
  },
  "data.erase.frozen": {
    kind: "data.erase.frozen",
    schema: schema("heniochos/ledger/erase-frozen@1"),
    payload: {
      scope: { scope: content.origin, erasureScope: "conv-1" },
      epoch: 1,
      copies: [{ scope: content.origin, erasureScope: "dataset:ds-1" }],
      holders: [{ holder: "h-1", run: CONVERSATION }],
      cancelRuns: true,
      reason: "user_request",
      by: "p-1",
    },
  },
  "data.copy.published": {
    kind: "data.copy.published",
    schema: schema("heniochos/ledger/copy-published@1"),
    payload: {
      sources: [{ scope: content.origin, erasureScope: "conv-1" }],
      destination: {
        kind: "scope",
        scope: { scope: content.origin, erasureScope: "dataset:ds-1" },
      },
      copies: [{ from: content, to: { ...content, erasureScope: "dataset:ds-1" } }],
      items: 1,
      by: "p-1",
      purpose: "dataset_build",
    },
  },
  // T83's erase coordinator records (SD-124), under producer `ledger`: the operation, a blocked phase, a
  // scope's keys destroyed, one destination's outcome, the report and a copy reservation.
  "data.erase.requested": {
    kind: "data.erase.requested",
    schema: schema("heniochos/ledger/erase-requested@1"),
    payload: {
      operation: "op-1",
      request: H("1"),
      scope: { scope: content.origin, erasureScope: "conv-1" },
      epoch: 1,
      inventory: H("2"),
      copies: 1,
      collateral: [{ scope: content.origin, erasureScope: "dataset:ds-1" }],
      reason: "user_request",
      by: "p-1",
    },
  },
  "data.erase.blocked": {
    kind: "data.erase.blocked",
    schema: schema("heniochos/ledger/erase-blocked@1"),
    payload: {
      operation: "op-1",
      phase: "quiescing",
      reason: "holder_stop_unobserved",
      holders: [{ run: CONVERSATION, holder: "h-1" }],
    },
  },
  "data.erase.key_destroyed": {
    kind: "data.erase.key_destroyed",
    schema: schema("heniochos/ledger/erase-key-destroyed@1"),
    payload: {
      operation: "op-1",
      scope: { scope: content.origin, erasureScope: "conv-1" },
      epoch: 1,
      erasure: { stream: SYSTEM, seq: 4, hash: H("4") },
      deleted: 3,
    },
  },
  "data.erase.copy_result": {
    kind: "data.erase.copy_result",
    schema: schema("heniochos/ledger/erase-copy-result@1"),
    payload: {
      operation: "op-1",
      class: "export",
      target: { kind: "recipient_copy", id: "dest-1" },
      outcome: "out_of_control",
      evidence: [],
      attempt: 1,
    },
  },
  "data.erase.completed": {
    kind: "data.erase.completed",
    schema: schema("heniochos/ledger/erase-completed@1"),
    payload: {
      operation: "op-1",
      state: "residual",
      keys: "destroyed",
      ciphertext: "deleted",
      escrow: "none",
      compute: 1,
      outcomes: [{ target: { kind: "backup", id: "nightly" }, outcome: "failed" }],
      metadata: [{ duty: "provenance_journal", record: { stream: SYSTEM, seq: 1, hash: H("3") } }],
      assurance: "engineering-only",
      legal: "unresolved",
    },
  },
  "data.copy.reserved": {
    kind: "data.copy.reserved",
    schema: schema("heniochos/ledger/copy-reserved@1"),
    payload: {
      reservation: "rs-1",
      class: "dataset",
      sources: [{ scope: content.origin, erasureScope: "conv-1" }],
      epoch: 1,
      destination: {
        kind: "scope",
        scope: { scope: content.origin, erasureScope: "dataset:ds-1" },
      },
      by: "p-1",
      purpose: "dataset_build",
    },
  },
  // T84's governance policy change, here a restore's recovery hold (the widest of its four changes).
  "data.policy.changed": {
    kind: "data.policy.changed",
    schema: schema("heniochos/ledger/policy-changed@1"),
    payload: {
      version: H("5"),
      previous: H("6"),
      change: {
        kind: "recovery_hold",
        restoredFrom: ["store-0"],
        installation: "inst-1",
        credentials: 2,
        source: { state: "fenced", evidence: H("7") },
        journal: {
          state: "checked",
          head: H("8"),
          erased: [{ scope: { scope: content.origin, erasureScope: "conv-2" }, epoch: 1 }],
          redacted: [content.digest],
        },
        open: 1,
      },
      by: "p-1",
    },
  },
  // T77a's guard records, under producer `budget`: the warning, the trip and the release, each with the
  // guard's counters; the fraction and USD figures exact decimals, never floats.
  "budget.limit.warned": {
    kind: "budget.limit.warned",
    schema: schema("heniochos/budget-limit-warned@1"),
    payload: {
      dimension: "cost_usd",
      ceiling: { coefficient: "500", scale: 2 },
      consumed: { coefficient: "4", scale: 0 },
      remaining: { coefficient: "100", scale: 2 },
      fraction: { coefficient: "8", scale: 1 },
      counters: GUARD_COUNTERS,
    },
  },
  "budget.guard.tripped": {
    kind: "budget.guard.tripped",
    schema: schema("heniochos/budget-guard-tripped@1"),
    payload: {
      guard: "maxConsecutiveToolErrors",
      counter: 3,
      reason: "tool_error_limit",
      admission: {
        verdict: "stop",
        outcome: {
          kind: "failed",
          reason: "tool_error_limit",
          cause: "subject",
          guard: "maxConsecutiveToolErrors",
        },
      },
      policy: "default@1",
      counters: { ...GUARD_COUNTERS, toolErrors: 3 },
    },
  },
  "budget.reservation.released": {
    kind: "budget.reservation.released",
    schema: schema("heniochos/budget-reservation-released@1"),
    payload: {
      reservation: "guard~0123456789abcdef~run-1:2:1",
      attempt: "run-1:2:1",
      charged: {
        model_calls: 1,
        input_tokens: 1200,
        output_tokens: 400,
        total_tokens: 1600,
        cost_usd: { coefficient: "2000000", scale: 9 },
      },
      basis: { input_tokens: "estimated", output_tokens: "estimated", cost_usd: "priced" },
      reason: "no_recorded_consumption",
      counters: GUARD_COUNTERS,
    },
  },
  // T80's C0 trust facts, under producer `trust` (their owner; the instructions loader writes them,
  // A-13): the admission facts on a principal's authority stream, the load facts on the run's.
  "trust.admission.proposed": {
    kind: "trust.admission.proposed",
    schema: schema("heniochos/trust/admission-proposed@1"),
    payload: {
      proposalDigest: H("1"),
      capabilitySummaryDigest: H("2"),
      diffDigest: H("3"),
      approvalClass: "principal",
    },
  },
  "trust.admission.recorded": {
    kind: "trust.admission.recorded",
    schema: schema("heniochos/admission@1"),
    payload: {
      scope: { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 0 },
      admission: H("4"),
      subject: {
        kind: "executable",
        closure: {
          schema: { id: "heniochos/instructions/extension-identity@1", digest: H("5") },
          digest: H("6"),
        },
        installedTree: H("7"),
        transport: H("8"),
      },
      evidence: { schema: { id: "heniochos/evidence-bundle@1", digest: H("a") }, digest: H("b") },
      policy: {
        schema: { id: "heniochos/trust-policy/extension@1", digest: H("a") },
        digest: H("c"),
      },
      state: "admitted",
      placement: "mcp-stdio",
      admissionScope: { level: "user" },
      capabilitySummary: H("2"),
      requests: [{ source: "allowed-tools", as: "request", digest: H("d") }],
      mcp: H("e"),
      expectations: H("f"),
      decider: { principal: "p-1", approvalClass: "principal" },
      supersedes: H("9"),
    },
  },
  "trust.admission.status": {
    kind: "trust.admission.status",
    schema: schema("heniochos/trust/admission-status@1"),
    payload: { id: H("9"), newStatus: "superseded", cause: "update", by: "p-1" },
  },
  "trust.load.verified": {
    kind: "trust.load.verified",
    schema: schema("heniochos/trust/load-verified@1"),
    payload: { admission: H("4"), recomputedDigest: H("7"), result: "verified" },
  },
  "trust.load.refused": {
    kind: "trust.load.refused",
    schema: schema("heniochos/trust/load-refused@1"),
    payload: {
      admission: H("4"),
      recomputedDigest: "unknown",
      result: "refused",
      issue: "digest_mismatch",
    },
  },
} as const;

/** An adopter's own kind, fully stated. */
export const extension = (kind: string, over: Partial<KindSpec> = {}): KindSpec =>
  ({
    kind,
    prefix: kind.split(".")[0] as string,
    owner: kind.split(".").slice(0, -2).join("."),
    category: "durable-event",
    durability: "durable",
    streams: ["run"],
    status: "adopter-registered",
    versions: [1],
    retention: "eval",
    contentSlots: ["note"],
    maxBodyBytes: 4096,
    tier: "C0",
    intent: false,
    sources: ["examples/fixture.ts:1"],
    ...over,
  }) as KindSpec;

/** A hand-rolled loop's kinds: an npm-scope owner and a reverse-DNS owner. */
export const EXTENSIONS: readonly KindSpec[] = [
  extension("_acme.plan.noted"),
  extension("_com.example.plan.noted", { versions: [1, 2, 3] }),
];
export const extensionDraft = (
  kind: string,
  payload: unknown = { items: 3, labels: ["a", "b"], nested: { deep: [1, { x: true }] } },
  version = 1,
) => ({ kind, schema: schema(`heniochos/acme/plan-noted@${version}`), payload });

/** The bare loop's own kinds (testkit's reference adopter), registered as a hand-rolled loop registers its `_<owner>` kinds. */
export const BARE_LOOP_KINDS: readonly KindSpec[] = [
  "_app.model.completed",
  "_app.tool.completed",
  "_app.run.ended",
].map((kind) => extension(kind, { contentSlots: [], maxBodyBytes: 16384 }));
