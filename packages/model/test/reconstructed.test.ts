// T41 (SD-079; REQ-RUN-403, REQ-RUN-318, REQ-ARCH-918): `model`'s own builder is the resumer's
// writer of a reconstructed `model.call.failed`. The resumer takes it through the `contracts/run`
// seam type `ReconstructedCallBuilder`, so `effects` never imports `model`; this suite holds the real
// `failedDraft` to that type and checks what it builds against the committed body schemas. The
// resumer's own suite meets the ledger's owner check with a stand-in of the same type (ADR-162).
import "./no-network.js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { check } from "@heniochos/contracts";
import type { ReconstructedCallBuilder, ReconstructedCallInput } from "@heniochos/contracts/run";
import { MODEL_EVENT_SCHEMAS, abortedError, failedDraft } from "@heniochos/model";
import { describe, expect, it } from "vitest";

const schema = (path: string) =>
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`../../contracts/schemas/${path}`, import.meta.url)),
      "utf8",
    ),
  ) as Record<string, unknown>;
// The real builder, typed as the seam the resumer and the kernel take injected: this line fails to compile if they drift apart.
const builder: ReconstructedCallBuilder = failedDraft;
const cut = (over: Partial<ReconstructedCallInput> = {}): ReconstructedCallInput => ({
  call: 3,
  attempt: 2,
  error: abortedError(),
  reconstructed: "driver_stop",
  step: 4,
  ...over,
});

describe("the reconstructed call's writer (SD-079)", () => {
  it("builds one model.call.failed of class aborted, reason driver_stop, with no partial accounting, valid for the committed schema", () => {
    const r = builder(cut());
    if (!r.ok) {
      throw new Error(r.error.code);
    }
    expect(r.value.artifacts).toEqual([]);
    expect(r.value.draft).toMatchObject({
      kind: "model.call.failed",
      schema: MODEL_EVENT_SCHEMAS["model.call.failed"],
      scope: { step: 4 },
      payload: {
        call: 3,
        attempt: 2,
        error: { class: "aborted", retryable: false },
        reconstructed: { reason: "driver_stop" },
      },
    });
    expect(
      (r.value.draft.payload as { providerEffects?: unknown }).providerEffects,
    ).toBeUndefined();
    expect(check(schema("model/call-failed.1.json"), r.value.draft.payload).ok).toBe(true);
  });
  it("carries may_have_run only on a reconstruction, and refuses a reconstruction that is not an abort", () => {
    const above = builder(cut({ providerEffects: "may_have_run" }));
    expect(
      above.ok && [
        above.value.draft.payload,
        check(schema("model/call-failed.1.json"), above.value.draft.payload).ok,
      ],
    ).toEqual([expect.objectContaining({ providerEffects: "may_have_run" }), true]);
    expect(
      failedDraft({ call: 1, attempt: 1, error: abortedError(), providerEffects: "may_have_run" }),
    ).toMatchObject({ ok: false, error: { code: "reconstruction_invalid" } });
    expect(builder(cut({ error: { class: "timeout", retryable: true } }))).toMatchObject({
      ok: false,
      error: { code: "reconstruction_invalid" },
    });
  });
  it("states the effect ceiling in the request schema and the may_have_run flag in the failure schema, and nothing else accepts them", () => {
    const requested = schema("model/call-requested.1.json") as {
      properties: Record<string, { anyOf?: { const?: string }[] }>;
    };
    expect(requested.properties.effectCeiling?.anyOf?.map((x) => x.const).sort()).toEqual([
      "compensable",
      "idempotent",
      "irreversible",
      "observe",
      "pure",
    ]);
    const failed = schema("model/call-failed.1.json") as {
      properties: Record<string, { const?: string }>;
    };
    expect(failed.properties.providerEffects?.const).toBe("may_have_run");
  });
});
