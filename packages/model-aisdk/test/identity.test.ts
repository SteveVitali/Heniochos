// T94n.6 AC1 (deliverables 1 and 2; D-T44-8's last clause; REQ-DX-132; ADR-355): the backend's component
// kind is `<package>#<export>`, naming the export that creates it, and `model`'s revision-2 record over
// its identity validates against the committed schema, `adapter.kind` included.
import "./no-network.js";
import { readFileSync } from "node:fs";
import { check, identifierPatterns } from "@heniochos/contracts";
import { callMetadata } from "@heniochos/contracts/model";
import type { StructuralRef } from "@heniochos/contracts/run";
import { estimate, requestedAssemblyDraft } from "@heniochos/model";
import { createAiSdkBackend } from "@heniochos/model-aisdk";
import { describe, expect, it } from "vitest";
import { AT, PRICES, content, request } from "./fixtures/kit.fixture.js";

const REQUESTED_2 = JSON.parse(
  readFileSync(
    new URL("../../contracts/schemas/model/call-requested.2.json", import.meta.url),
    "utf8",
  ),
) as Record<string, unknown>;

describe("the backend's component kind (AC1; REQ-DX-132)", () => {
  it("names the export that creates it in the componentKind grammar, and a revision-2 record over it validates", () => {
    const { identity } = createAiSdkBackend();
    expect(identity.kind).toBe("@heniochos/model-aisdk#createAiSdkBackend");
    expect(new RegExp(identifierPatterns.componentKind, "u").test(identity.kind)).toBe(true);
    const meta = callMetadata({
      maxTokens: 64,
      stream: true,
      endpoint: { host: "provider.test", port: 443 },
    });
    const assembly = {
      digest: `sha256:${"b".repeat(64)}`,
      digestDomain: "structural@1",
      byteLength: 64,
    } as StructuralRef;
    const r = meta.ok
      ? requestedAssemblyDraft(
          {
            request: request(),
            metadata: meta.value,
            route: { endpointClass: "provider", dialect: "anthropic-messages" },
            adapter: identity,
            estimate: estimate(request(), PRICES, { at: AT }),
            strict: { requested: false, applied: false },
            requestRef: content("manifest"),
          },
          assembly,
        )
      : meta;
    expect(r.ok && check(REQUESTED_2, r.value.payload)).toMatchObject({ ok: true });
  });
});
