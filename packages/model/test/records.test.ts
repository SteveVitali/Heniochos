// T35 AC5 and AC1's recorded raw stop (REQ-KRN-301, -317, -319, -320, -331; SD-084): the model.call.*
// payload builders, checked against the committed body schemas and the generated kind table.
import "./no-network.js";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { check, digest, kindTable } from "@heniochos/contracts";
import {
  type UsageRecord,
  callMetadata,
  purposeLines,
  usageCharge,
} from "@heniochos/contracts/model";
import {
  ANTHROPIC_MESSAGES,
  MODEL_EVENT_SCHEMAS,
  abortedError,
  checkRequest,
  classifyError,
  completedDraft,
  deltaFrame,
  estimate,
  failedDraft,
  mapStopReason,
  priceCall,
  requestedAssemblyDraft,
  requestedDraft,
  structuralArtifact,
  usageFromRaw,
} from "@heniochos/model";
import type { StructuralRef } from "@heniochos/contracts/run";
import { describe, expect, it } from "vitest";
import {
  AT,
  CAPS,
  MODEL,
  PRICES,
  RUN,
  charge,
  content,
  ref,
  request,
} from "./fixtures/model.fixture.js";

const schema = (path: string) =>
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`../../contracts/schemas/${path}`, import.meta.url)),
      "utf8",
    ),
  ) as Record<string, unknown>;
const bodySchema = (kind: keyof typeof MODEL_EVENT_SCHEMAS) =>
  schema(`model/${kind.replace("model.", "").replace(".", "-")}.1.json`);
const ADAPTER = {
  kind: "@heniochos/model#testAdapter",
  version: "0.1.0",
  implDigest: `sha256:${"a".repeat(64)}`,
} as const;
const RAW = {
  input_tokens: 10,
  cache_read_input_tokens: 20,
  cache_creation_input_tokens: 30,
  output_tokens: 5,
};

const usageFor = (purpose: "main" | "judge", n: number): UsageRecord => {
  const r = usageFromRaw(
    ANTHROPIC_MESSAGES,
    {
      dialect: "anthropic-messages",
      stop: "end_turn",
      usage: RAW,
      produced: { textChars: 3, reasoningBlocks: 0, toolCalls: 0 },
    },
    {
      observation: ref(n),
      charge: charge(String(n)),
      attempt: { run: RUN, call: n, attempt: 1 },
      purpose,
      observer: "model.test",
    },
  );
  if (!r.ok) {
    throw new Error(r.error.code);
  }
  return r.value;
};
const requestedInput = (over: object = {}) => {
  const req = request({
    tools: [
      {
        surfaceName: "lookup",
        description: "test",
        input: { form: "json", schema: { type: "object" }, strict: true },
      },
    ],
  });
  const caps = checkRequest(req, CAPS);
  const meta = callMetadata({
    maxTokens: 100,
    stream: true,
    endpoint: { host: "api.test.invalid", port: 443 },
  });
  if (!caps.ok || !meta.ok) {
    throw new Error("fixture");
  }
  return {
    request: req,
    metadata: meta.value,
    route: { endpointClass: "provider", dialect: "anthropic-messages" },
    adapter: ADAPTER,
    estimate: estimate(req, PRICES, { at: AT }),
    strict: caps.value.strict,
    requestRef: content("q"),
    step: 1,
    ...over,
  } as Parameters<typeof requestedDraft>[0];
};
const requested = (over: object = {}) => requestedDraft(requestedInput(over));
const completed = (raw: string | undefined, over: object = {}) => {
  const usage = usageFor("main", 3);
  return completedDraft({
    call: 1,
    attempt: 1,
    stop: mapStopReason(ANTHROPIC_MESSAGES, raw),
    responseModel: "test-model-alpha-snapshot",
    usage,
    cost: priceCall(usage, PRICES, MODEL, { at: AT, enforcement: ref(2) }),
    reasoningBlocks: 0,
    toolCalls: 1,
    timing: { firstChunkMs: 12 },
    responseRef: content("s"),
    ...over,
  });
};

describe("the model.call.* builders (AC5, REQ-KRN-317, -319)", () => {
  it("names each committed body schema by its id and file digest, and every kind is registered, stated and model-owned", () => {
    for (const [kind, s] of Object.entries(MODEL_EVENT_SCHEMAS) as [
      keyof typeof MODEL_EVENT_SCHEMAS,
      { id: string; digest: string },
    ][]) {
      const committed = bodySchema(kind);
      expect([committed.$id, (digest(committed) as { value: string }).value], kind).toEqual([
        s.id,
        s.digest,
      ]);
      const spec = kindTable.find((k) => k.kind === kind);
      expect([spec?.owner, spec?.tier, typeof spec?.maxBodyBytes], kind).toEqual([
        "model",
        "C0",
        "number",
      ]);
    }
    expect(Object.keys(MODEL_EVENT_SCHEMAS).sort()).toEqual(
      kindTable
        .filter((k) => k.kind.startsWith("model.call."))
        .map((k) => k.kind)
        .sort(),
    );
    expect(kindTable.find((k) => k.kind === "model.call.delta")?.durability).toBe("ephemeral");
  });
  it("records the model reference, endpoint class, product, dialect, adapter identity and digest, estimate and strict mode on the request", () => {
    const r = requested({
      route: { endpointClass: "gateway", product: "test-gateway", dialect: "anthropic-messages" },
    });
    if (!r.ok) {
      throw new Error(r.error.code);
    }
    expect(check(bodySchema("model.call.requested"), r.value.payload).ok).toBe(true);
    expect(r.value).toMatchObject({
      kind: "model.call.requested",
      schema: MODEL_EVENT_SCHEMAS["model.call.requested"],
      scope: { step: 1 },
    });
    expect(r.value.payload).toMatchObject({
      model: MODEL,
      endpointClass: "gateway",
      product: "test-gateway",
      dialect: "anthropic-messages",
      adapter: ADAPTER,
      purpose: "main",
      strict: { requested: true, applied: true },
    });
    expect(requested({ adapter: { kind: ADAPTER.kind, version: "0.1.0" } })).toMatchObject({
      ok: false,
      error: { code: "adapter_digest_missing" },
    });
  });
  it("records revision 2 with the stored assembly under the request's checks, its schema the committed file's (T94n.6)", () => {
    const assembly = {
      digest: `sha256:${"b".repeat(64)}`,
      digestDomain: "structural@1",
      byteLength: 64,
    } as StructuralRef;
    const r = requestedAssemblyDraft(requestedInput(), assembly);
    const one = requested();
    if (!r.ok || !one.ok) {
      throw new Error("fixture");
    }
    const committed = schema("model/call-requested.2.json");
    expect([r.value.schema.id, r.value.schema.digest]).toEqual([
      committed.$id,
      (digest(committed) as { value: string }).value,
    ]);
    expect(check(committed, r.value.payload).ok).toBe(true);
    expect(r.value.payload).toEqual({ ...(one.value.payload as object), assembly });
    const refused = (over: object) =>
      requestedAssemblyDraft(requestedInput(over), assembly) as { error?: { code: string } };
    expect([
      refused({ adapter: { kind: ADAPTER.kind, version: "0.1.0" } }).error?.code,
      refused({
        route: { endpointClass: "gateway", product: "a b", dialect: "anthropic-messages" },
      }).error?.code,
      refused({ request: { call: 1, attempt: 1, model: MODEL } }).error?.code,
    ]).toEqual(["adapter_digest_missing", "metadata_out_of_bound", "purpose_missing"]);
  });
  it("records the normalized and raw stop, response model, routed upstream and the usage and cost records by structural reference", () => {
    const r = completed("pause_turn", { routedUpstream: "test-upstream" });
    if (!r.ok) {
      throw new Error(r.error.code);
    }
    const p = r.value.draft.payload as Record<string, unknown>;
    expect(check(bodySchema("model.call.completed"), p).ok).toBe(true);
    expect([p.stop, p.rawStop, p.responseModel, p.routedUpstream]).toEqual([
      "paused",
      "pause_turn",
      "test-model-alpha-snapshot",
      "test-upstream",
    ]);
    for (const [i, a] of r.value.artifacts.entries()) {
      expect(a.ref).toEqual(p[i === 0 ? "usage" : "cost"]);
      expect(`sha256:${createHash("sha256").update(a.input.bytes).digest("hex")}`).toBe(
        a.ref.digest,
      );
      expect([a.input.class, a.ref.byteLength]).toEqual(["structural", a.input.bytes.length]);
    }
    const unknown = completed("_novel_stop");
    expect(
      unknown.ok && [
        (unknown.value.draft.payload as Record<string, unknown>).stop,
        (unknown.value.draft.payload as Record<string, unknown>).rawStop,
      ],
    ).toEqual(["unknown", "_novel_stop"]);
    expect(
      structuralArtifact(usageFor("main", 3)).ok &&
        (structuralArtifact(usageFor("main", 3)) as { value: { ref: unknown } }).value.ref,
    ).toEqual(r.value.artifacts[0]?.ref);
  });
  it("records an abort as model.call.failed with class aborted, a reconstruction only as an abort, and a classified error with its body slot", () => {
    const usage = usageFor("main", 3);
    const aborted = failedDraft({
      call: 1,
      attempt: 1,
      error: abortedError(),
      usage,
      cost: priceCall(usage, PRICES, MODEL, { at: AT, enforcement: ref(2) }),
    });
    if (!aborted.ok) {
      throw new Error(aborted.error.code);
    }
    expect(aborted.value.draft.kind).toBe("model.call.failed");
    expect(check(bodySchema("model.call.failed"), aborted.value.draft.payload).ok).toBe(true);
    expect((aborted.value.draft.payload as { error: unknown }).error).toEqual({
      class: "aborted",
      retryable: false,
    });
    const reconstructed = failedDraft({
      call: 2,
      attempt: 1,
      error: abortedError(),
      reconstructed: "driver_stop",
    });
    expect(reconstructed.ok && reconstructed.value.draft.payload).toEqual({
      call: 2,
      attempt: 1,
      error: { class: "aborted", retryable: false },
      reconstructed: { reason: "driver_stop" },
    });
    expect(
      failedDraft({
        call: 2,
        attempt: 1,
        error: { class: "timeout", retryable: true },
        reconstructed: "driver_stop",
      }),
    ).toMatchObject({ ok: false, error: { code: "reconstruction_invalid" } });
    const http = failedDraft({
      call: 3,
      attempt: 1,
      error: classifyError(ANTHROPIC_MESSAGES, {
        kind: "http",
        status: 404,
        providerType: "not_found_error",
        body: content("b"),
      }),
    });
    expect(http.ok && check(bodySchema("model.call.failed"), http.value.draft.payload).ok).toBe(
      true,
    );
    expect(kindTable.find((k) => k.kind === "model.call.failed")?.contentSlots).toEqual(["body"]);
  });
  it("builds family 16 deltas only as ephemeral frames within their bound", () => {
    const f = deltaFrame({ call: 1, after: 4, part: "text", block: 0, delta: "hi" });
    expect(
      f.ok && [f.value.kind, check(bodySchema("model.call.delta"), f.value.payload).ok],
    ).toEqual(["model.call.delta", true]);
    expect(
      deltaFrame({ call: 1, after: 4, part: "text", delta: "x".repeat(16_385) }),
    ).toMatchObject({ ok: false, error: { code: "metadata_out_of_bound" } });
  });
  it("records the effect ceiling of a request that enables provider-executed tools, and none otherwise (T41; REQ-ARCH-918, REQ-RUN-318)", () => {
    const above = requested({ effectCeiling: "irreversible" });
    const none = requested();
    if (!above.ok || !none.ok) {
      throw new Error("fixture");
    }
    expect([
      (above.value.payload as { effectCeiling?: string }).effectCeiling,
      check(bodySchema("model.call.requested"), above.value.payload).ok,
    ]).toEqual(["irreversible", true]);
    expect("effectCeiling" in (none.value.payload as object)).toBe(false);
  });
});

describe("the purpose tag (AC5, REQ-KRN-331)", () => {
  it("carries the purpose through to usage and cost, and refuses a cost whose purpose is not its usage's", () => {
    const usage = usageFor("judge", 5);
    const cost = priceCall(usage, PRICES, MODEL, { at: AT, enforcement: ref(2) });
    expect([
      usage.attribution.kind === "attempt" && usage.attribution.purpose,
      cost.attribution.kind === "attempt" && cost.attribution.purpose,
    ]).toEqual(["judge", "judge"]);
    const other = priceCall(usageFor("main", 6), PRICES, MODEL, { at: AT, enforcement: ref(2) });
    expect(completed("end_turn", { usage, cost: other })).toMatchObject({
      ok: false,
      error: { code: "purpose_mismatch" },
    });
  });
  it("never charges judge spend to the subject: adding a judge-tagged call leaves the subject's lines unchanged", () => {
    const charges = (us: readonly UsageRecord[]) =>
      us.map((u) => usageCharge(u)).map((c) => (c.ok ? c.value : (undefined as never)));
    const subject = [usageFor("main", 3), usageFor("main", 4)];
    const before = purposeLines(charges(subject));
    const after = purposeLines(charges([...subject, usageFor("judge", 5)]));
    expect(after.main).toEqual(before.main);
    expect(after.judge?.model_calls).toMatchObject({ state: "known", value: "1" });
    expect(before.judge).toBeUndefined();
  });
});
