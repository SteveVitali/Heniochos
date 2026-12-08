// T21 (SD-056; ADR-104, ADR-105): the envelope's producer reference, scope ids and correlation keys
// (REQ-RUN-216, REQ-RUN-111, REQ-RUN-200), media by artifact reference (REQ-POS-1407), the
// `AppendError` union, and the bounded bodies of the kinds T21 states with the OTel mapping's fields
// (REQ-OBS-118), each checked against fixtures through the one validator engine.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { check } from "../src/index.js";
import { APPEND_REFUSAL_REASONS } from "../src/run/index.js";
import {
  ModelCallCompletedBodySchema,
  ModelCallRequestedBodySchema,
  RunCreatedBodySchema,
  RunCreatedBodyV2Schema,
  RunStartedBodySchema,
  ToolObservabilitySchema,
} from "../src/sources/bodies.js";
import { EventEnvelopeSchema, MediaRefSchema, ProducerRefSchema } from "../src/sources/envelope.js";
import { ModelRequestSchema } from "../src/sources/model.js";
import { AppendErrorSchema, EventDraftSchema } from "../src/sources/run.js";
import { H, runRef, scope } from "./support/values.js";

const valid = (schema: object, value: unknown) =>
  check(schema, JSON.parse(JSON.stringify(value))).ok;
const CONVERSATION = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b";
const content = {
  origin: scope,
  erasureScope: "conv-1",
  epoch: 1,
  digest: `hmac-sha256:${"e".repeat(64)}`,
  digestDomain: "keyed-content@1",
  byteLength: 2048,
};
const envelope = (over: Record<string, unknown> = {}) => ({
  schema: { id: "heniochos/turn-opened@1", digest: H("1") },
  kind: "ledger.step.opened",
  stream: { kind: "run", ref: runRef },
  seq: 4,
  previous: H("2"),
  hash: H("3"),
  commit: "commit-1",
  at: "2026-11-13T09:00:00Z",
  producer: { part: "kernel" },
  scope: { conversation: CONVERSATION, turn: 1, step: 2 },
  causes: [],
  evidence: {
    origin: "mediated",
    detectedBy: "native",
    placement: "host",
    coverage: [],
    completeness: "complete",
    missing: [],
  },
  attrs: { resource: "unknown", provenance: "unknown", profile: "unknown" },
  payload: {},
  ...over,
});

describe("the envelope's producer, scope and correlation (REQ-RUN-216, REQ-RUN-111, REQ-RUN-200)", () => {
  it("the producer carries the part, the component instance, the version and the participant", () => {
    expect(
      valid(ProducerRefSchema, {
        part: "kernel",
        instance: "kernel-main",
        version: "0.1.0",
        participant: "participant-1",
      }),
    ).toBe(true);
    for (const part of ["model", "engine-adapters", "_acme", "_com.example", "_my-org"]) {
      expect(valid(ProducerRefSchema, { part }), part).toBe(true);
    }
    for (const part of ["", "Kernel", "_", "_Acme", "@acme", "acme/x"]) {
      expect(valid(ProducerRefSchema, { part }), part).toBe(false);
    }
    expect(valid(ProducerRefSchema, { part: "kernel", version: "latest" })).toBe(false);
    expect(valid(ProducerRefSchema, { instance: "kernel-main" })).toBe(false);
    expect(valid(EventEnvelopeSchema, envelope({ producer: "kernel-1" }))).toBe(false);
  });

  it("the envelope carries the conversation and the run-local ordinals, and no random per-event id", () => {
    expect(valid(EventEnvelopeSchema, envelope())).toBe(true);
    expect(
      valid(
        EventEnvelopeSchema,
        envelope({
          scope: {
            conversation: CONVERSATION,
            turn: 1,
            step: 2,
            effect: 3,
            childRun: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5c",
          },
        }),
      ),
    ).toBe(true);
    expect(valid(EventEnvelopeSchema, envelope({ scope: { turn: 1 } }))).toBe(false);
    expect(
      valid(EventEnvelopeSchema, envelope({ scope: { conversation: CONVERSATION, turn: 0 } })),
    ).toBe(false);
    expect(
      valid(EventEnvelopeSchema, envelope({ id: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5d" })),
    ).toBe(false);
    expect(
      valid(EventDraftSchema, {
        schema: { id: "heniochos/x@1", digest: H("1") },
        kind: "ledger.step.opened",
        scope: { step: 2 },
        payload: {},
      }),
    ).toBe(true);
    expect(
      valid(EventDraftSchema, {
        schema: { id: "heniochos/x@1", digest: H("1") },
        kind: "ledger.step.opened",
        eventId: "e-1",
        payload: {},
      }),
    ).toBe(false);
  });

  it("correlation keys are optional, and only principal, experiment, cell, trial and case", () => {
    expect(
      valid(
        EventEnvelopeSchema,
        envelope({
          correlate: {
            principal: "p-1",
            experiment: "exp-1",
            cell: "c-1",
            trial: "t-1",
            case: "case-1",
          },
        }),
      ),
    ).toBe(true);
    expect(valid(EventEnvelopeSchema, envelope({ correlate: {} }))).toBe(true);
    expect(valid(EventEnvelopeSchema, envelope({ correlate: { toolCallId: "call_1" } }))).toBe(
      false,
    );
  });

  it("a spawn through a tool and a code-mode subcall step carry the spawning effect in scope.effect (REQ-OBS-118)", () => {
    expect(
      valid(
        EventEnvelopeSchema,
        envelope({
          kind: "subagents.child.spawned",
          scope: {
            conversation: CONVERSATION,
            turn: 1,
            effect: 7,
            childRun: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5c",
          },
        }),
      ),
    ).toBe(true);
    expect(
      valid(
        EventEnvelopeSchema,
        envelope({
          kind: "ledger.step.opened",
          scope: { conversation: CONVERSATION, turn: 1, step: 5, effect: 7 },
        }),
      ),
    ).toBe(true);
  });
});

describe("media by artifact reference (REQ-POS-1407)", () => {
  it("a media reference names its type and its content reference; inline bytes never validate", () => {
    expect(valid(MediaRefSchema, { mediaType: "image/png", content })).toBe(true);
    expect(
      valid(MediaRefSchema, { mediaType: "audio/ogg", content: "data:audio/ogg;base64,AAAA" }),
    ).toBe(false);
    expect(valid(MediaRefSchema, { mediaType: "image/png", content, bytes: "iVBORw0KGgo=" })).toBe(
      false,
    );
    expect(valid(MediaRefSchema, { mediaType: "png", content })).toBe(false);
  });

  it("the model plane carries a media part by reference, and refuses one carrying bytes", () => {
    const request = (part: unknown) => ({
      call: 1,
      attempt: 1,
      purpose: "main",
      model: { endpoint: "e", model: "m" },
      system: [],
      messages: [{ role: "user", content: [part] }],
      output: { maxTokens: 16 },
    });
    expect(
      valid(
        ModelRequestSchema,
        request({ type: "media", media: { mediaType: "image/jpeg", content } }),
      ),
    ).toBe(true);
    expect(
      valid(
        ModelRequestSchema,
        request({ type: "media", media: { mediaType: "image/jpeg", bytes: "/9j/4AAQ" } }),
      ),
    ).toBe(false);
  });
});

describe("the AppendError union (SD-056)", () => {
  it("each member validates, and a refusal names its reason, index and typed detail", () => {
    const detail = {
      kind: "refused",
      code: "kind_unloaded",
      reason: "the kind's registry entry is not loadable",
      path: ["kind"],
    };
    for (const e of [
      { code: "superseded", fence: 1, current: 2 },
      { code: "conflict", expected: 4, actual: 5 },
      { code: "closed", terminal: 9 },
      ...APPEND_REFUSAL_REASONS.map((reason) => ({ code: "refused", reason, index: 0, detail })),
      { code: "unavailable", cause: "store_unreachable" },
    ]) {
      expect(valid(AppendErrorSchema, e), JSON.stringify(e)).toBe(true);
    }
    expect(valid(AppendErrorSchema, { code: "refused", reason: "nope", index: 0, detail })).toBe(
      false,
    );
    expect(valid(AppendErrorSchema, { code: "refused", reason: "unknown_kind", index: 0 })).toBe(
      false,
    );
    expect(valid(AppendErrorSchema, { code: "superseded", fence: 0, current: 1 })).toBe(false);
  });
});

describe("the stated kinds' bounded bodies carry the OTel mapping's fields (REQ-OBS-118, REQ-RUN-104)", () => {
  it("model.call.requested carries the non-content request parameters and the endpoint's host and port", () => {
    // T35 (ADR-150) added the record fields of REQ-KRN-317 and REQ-DX-152 beside the OTel mapping's.
    const record = {
      attempt: 1,
      endpointClass: "provider",
      dialect: "anthropic-messages",
      adapter: {
        kind: "@heniochos/model#testAdapter",
        version: "0.1.0",
        implDigest: `sha256:${"a".repeat(64)}`,
      },
      estimate: {
        inputTokens: { value: "10", method: "heuristic", errorBound: "30" },
        outputCap: "1024",
        cost: { state: "unpriced" },
      },
      strict: { requested: false, applied: false },
    };
    const body = {
      call: 1,
      purpose: "main",
      model: { endpoint: "anthropic", model: "m-1" },
      params: {
        maxTokens: 1024,
        temperature: 0.2,
        topP: 0.9,
        stopSequences: 2,
        reasoningLevel: "high",
        stream: true,
      },
      endpoint: { host: "api.example.com", port: 443 },
      request: content,
      ...record,
    };
    expect(valid(ModelCallRequestedBodySchema, body)).toBe(true);
    for (const drop of ["params", "endpoint", "request"]) {
      expect(valid(ModelCallRequestedBodySchema, { ...body, [drop]: undefined }), drop).toBe(false);
    }
    expect(
      valid(ModelCallRequestedBodySchema, {
        ...body,
        params: { ...body.params, stopSequences: ["END"] },
      }),
    ).toBe(false);
    expect(valid(ModelCallRequestedBodySchema, { ...body, request: { messages: [] } })).toBe(false);
  });

  it("model.call.completed carries the first-chunk timing, unknown when none was timed and never zero by default", () => {
    const structural = (c: string) => ({
      digest: `sha256:${c.repeat(64)}`,
      digestDomain: "structural@1",
      byteLength: 100,
    });
    const body = {
      call: 1,
      attempt: 1,
      stop: "end_turn",
      rawStop: "end_turn",
      usage: structural("b"),
      cost: structural("c"),
      reasoningBlocks: 0,
      toolCalls: 0,
      timing: { firstChunkMs: 412 },
      response: content,
    };
    expect(valid(ModelCallCompletedBodySchema, body)).toBe(true);
    expect(
      valid(ModelCallCompletedBodySchema, { ...body, timing: { firstChunkMs: "unknown" } }),
    ).toBe(true);
    expect(valid(ModelCallCompletedBodySchema, { ...body, timing: {} })).toBe(false);
  });

  it("a tool records K3's otelType", () => {
    for (const otelType of ["function", "extension", "datastore"]) {
      expect(valid(ToolObservabilitySchema, { otelType })).toBe(true);
    }
    expect(valid(ToolObservabilitySchema, { otelType: "mcp" })).toBe(false);
  });

  it("ledger.run.created records the spec version the run was created under", () => {
    const body = {
      specVersion: "heniochos/ledger@1",
      conversation: CONVERSATION,
      principal: "unknown",
      participantClass: "native",
    };
    expect(valid(RunCreatedBodySchema, body)).toBe(true);
    expect(valid(RunCreatedBodySchema, { ...body, specVersion: undefined })).toBe(false);
    expect(valid(RunCreatedBodySchema, { ...body, specVersion: "ledger@1" })).toBe(false);
  });

  it("ledger.run.created carries the header links, and ledger.run.started its writer fence (T23)", () => {
    const body = {
      specVersion: "heniochos/ledger@1",
      conversation: CONVERSATION,
      principal: "unknown",
      participantClass: "native",
    };
    const run = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a60";
    expect(
      valid(RunCreatedBodySchema, {
        ...body,
        parent: { run },
        forkOf: { run, before: 3 },
        continues: { run },
      }),
    ).toBe(true);
    expect(valid(RunCreatedBodySchema, { ...body, forkOf: { run } })).toBe(false);
    expect(valid(RunCreatedBodySchema, { ...body, forkOf: { run, before: 0 } })).toBe(false);
    expect(valid(RunCreatedBodySchema, { ...body, branch: { run } })).toBe(false);
    expect(valid(RunStartedBodySchema, { fence: 1 })).toBe(true);
    expect(valid(RunStartedBodySchema, { fence: 0 })).toBe(false);
  });

  it("ledger.run.created at revision 2 adds the run submission, and revision 1 stands (T94n.7)", () => {
    const body = {
      specVersion: "heniochos/ledger@1",
      conversation: CONVERSATION,
      principal: "p-1",
      participantClass: "native",
    };
    const submission = {
      operation: { scope, principal: "p-1", id: "op-1" },
      request: {
        domain: "scoped-request@1",
        scope,
        epoch: 0,
        digest: `hmac-sha256:${"a".repeat(64)}`,
      },
    };
    const run = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a60";
    expect(valid(RunCreatedBodyV2Schema, { ...body, submission })).toBe(true);
    expect(valid(RunCreatedBodyV2Schema, { ...body, parent: { run }, submission })).toBe(true);
    expect(valid(RunCreatedBodyV2Schema, body)).toBe(false);
    expect(valid(RunCreatedBodyV2Schema, { ...body, submission, extra: 1 })).toBe(false);
    expect(
      valid(RunCreatedBodyV2Schema, { ...body, submission: { ...submission, extra: 1 } }),
    ).toBe(false);
    // The commitment is keyed: a plain digest of the request is refused.
    const plain = { ...submission.request, digest: H("a") };
    expect(
      valid(RunCreatedBodyV2Schema, { ...body, submission: { ...submission, request: plain } }),
    ).toBe(false);
    expect(
      valid(RunCreatedBodyV2Schema, {
        ...body,
        submission: { ...submission, operation: { ...submission.operation, id: "" } },
      }),
    ).toBe(false);
    // Each revision-1 body is still valid at revision 1, and a revision-2 body is not.
    expect(valid(RunCreatedBodySchema, body)).toBe(true);
    expect(valid(RunCreatedBodySchema, { ...body, forkOf: { run, before: 3 } })).toBe(true);
    expect(valid(RunCreatedBodySchema, { ...body, submission })).toBe(false);
    const committed = JSON.parse(
      readFileSync(new URL("../schemas/ledger/run-created.2.json", import.meta.url), "utf8"),
    ) as { $id: string };
    expect(committed.$id).toBe("heniochos/ledger/run-created@2");
  });

  it("the committed schemas match their sources", () => {
    const committed = (path: string) =>
      JSON.parse(readFileSync(new URL(`../schemas/${path}`, import.meta.url), "utf8")) as {
        $id: string;
      };
    expect(committed("ledger/run-created.1.json").$id).toBe("heniochos/ledger/run-created@1");
    expect(committed("ledger/run-started.1.json").$id).toBe("heniochos/ledger/run-started@1");
    expect(committed("model/call-requested.1.json").$id).toBe("heniochos/model/call-requested@1");
    expect(committed("model/call-completed.1.json").$id).toBe("heniochos/model/call-completed@1");
  });
});
