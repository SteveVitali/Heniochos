// T20 AC1 (SD-049; REQ-PLAT-403): fixture admission refuses a `fixture@1` bundle missing any element
// REQ-PLAT-403 lists (provenance, exogenous inputs, request or continuation identity, sanitation
// identity, encrypted first capture), refuses plaintext captured content and any credential, and admits
// a complete synthetic or captured bundle. Every bundle here is synthetic; fixture instants are at
// the Unix epoch, so none is a real date, and credential text is built at run time.
import { readFileSync } from "node:fs";
import {
  type ContentRef,
  type JsonValue,
  digest,
  fakeCredential,
  unwrap,
} from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import {
  type FixtureBundle,
  type FixtureContent,
  admitFixture,
  admitForShipping,
  createBareLoop,
  createLoopFixture,
  fixtureDigest,
  runStandalone,
} from "../src/index.js";
import { BARE_LOOP_FIXTURE } from "./fixtures/bare-loop.fixture.js";
import { CI_SIDE, SUBJECT, boundedPartKit } from "./kit.js";
import { d } from "./support/cells.js";

const h = (v: unknown) => unwrap(digest(v), "testkit");
const REQUEST = {
  model: "fake-model",
  messages: [{ role: "user", text: "Say hello through the shell." }],
};
const inline = (value: JsonValue): FixtureContent => ({ kind: "inline", value });
const ref = (n: number): ContentRef =>
  ({
    digest: `hmac-sha256:${n.toString(16).repeat(64)}`,
    origin: { deployment: "fixture", tenant: "fixture", store: "fixture", storeEpoch: 0 },
    erasureScope: "scope-1",
    epoch: 0,
    digestDomain: "keyed-content@1",
    byteLength: 64,
  }) as ContentRef;
const sealed = (n: number): FixtureContent => ({ kind: "sealed", ref: ref(n) });

/** A complete synthetic bundle; `over` replaces top-level members. */
function synthetic(over: Partial<Record<keyof FixtureBundle, unknown>> = {}): FixtureBundle {
  const identity = {
    route: "fixture/fake-model",
    adapterRevision: "0.0.0",
    requestDigest: h(REQUEST),
    toolsDigest: d(5),
    schemaDigest: d(6),
    profileDigest: d(7),
    purpose: "main",
  };
  return {
    schema: "heniochos/fixture@1",
    id: "hello",
    version: 1,
    source: {
      kind: "synthetic",
      sourceRefs: ["packages/testkit/src/fixture.ts"],
      reviewer: "synthetic",
      sanitizationDigest: d(1),
    },
    subject: { contractDigest: d(2), definitionDigest: d(3), runtimeDigest: d(4) },
    model: [
      {
        identity,
        request: inline(REQUEST),
        frames: [{ ordinal: 0, transportEvent: "turn", bytes: inline({ text: "hi" }) }],
        usage: "unknown",
        terminal: "finish",
      },
      {
        identity: { ...identity, continuationDigest: d(8) },
        continues: 0,
        request: inline(REQUEST),
        frames: [
          { ordinal: 0, transportEvent: "turn", bytes: inline({ text: "done" }) },
          { ordinal: 1, after: "after-send", transportEvent: "end", bytes: inline(null) },
        ],
        usage: "unknown",
        terminal: "finish",
      },
    ],
    clock: {
      wallOrigin: "1970-01-01T00:00:00.000Z",
      monotonicOrigin: 0,
      advances: [{ at: "every-read", byMs: 1000 }],
    },
    ids: ["fx-1", "fx-2"],
    rng: { algorithm: "mulberry32", seed: "1" },
    world: { treeDigest: d(9), permissions: ["exec"], network: "deny" },
    fault: [{ position: "after-send", phase: "after", action: "kill" }],
    oracle: { digest: d(10), expected: d(11), review: null },
    requirements: ["REQ-PLAT-403"],
    caps: { cpus: 2, rssBytes: 2 ** 31, diskBytes: 2 ** 31, caseMs: 60_000 },
    ...over,
  } as FixtureBundle;
}
/** The same bundle as captured from a released leg: every byte member sealed from its first write. */
function captured(over: Partial<FixtureBundle["source"]> = {}): FixtureBundle {
  const b = synthetic();
  const model = b.model.map((x, i) => ({
    ...x,
    request: sealed(i + 1),
    frames: x.frames.map((f, n) => ({ ...f, bytes: sealed(10 + n) })),
  }));
  return {
    ...b,
    source: {
      ...b.source,
      kind: "captured",
      capturedAt: "1970-01-01T00:00:00Z",
      adapterDigest: d(12),
      leg: "LV-01",
      ...over,
    },
    model,
  };
}
/** A bundle is JSON data: a member set to undefined is absent. */
const json = (b: unknown): unknown => JSON.parse(JSON.stringify(b));
const codes = (b: unknown) =>
  ((r) => (r.ok ? [] : [...new Set(r.error.map((i) => i.code))]))(admitFixture(json(b)));
const model0 = (over: object) =>
  ((b) => ({ ...b, model: [{ ...b.model[0], ...over }, b.model[1]] }))(synthetic());

describe("fixture admission (AC1)", () => {
  it("admits a complete synthetic bundle and a complete captured one, each with its digest as the cells bind it", () => {
    for (const b of [synthetic(), captured()]) {
      const r = admitFixture(b);
      expect(r.ok && r.value.digest).toBe(fixtureDigest(b));
    }
    expect(fixtureDigest(synthetic({ rng: { algorithm: "mulberry32", seed: "2" } }))).not.toBe(
      fixtureDigest(synthetic()),
    );
  });

  it("refuses missing provenance: no sources or reviewer, a capture without its date, adapter or released leg, a synthetic bundle claiming a capture", () => {
    expect(codes(synthetic({ source: { ...synthetic().source, sourceRefs: [] } }))).toEqual([
      "provenance_missing",
    ]);
    expect(codes(synthetic({ subject: { contractDigest: d(2), definitionDigest: d(3) } }))).toEqual(
      ["provenance_missing"],
    );
    for (const k of ["capturedAt", "adapterDigest", "leg"] as const) {
      expect(codes(captured({ [k]: undefined })), k).toEqual(["provenance_missing"]);
    }
    expect(codes(synthetic({ source: { ...synthetic().source, leg: "LV-01" } }))).toEqual([
      "provenance_invalid",
    ]);
  });

  it("refuses an exogenous input left unfixed: the clock, the id sequence, the random seed, the world, the faults, the transport order", () => {
    expect(
      codes(synthetic({ clock: { wallOrigin: "now", monotonicOrigin: 0, advances: [] } })),
    ).toEqual(["exogenous_input_missing"]);
    expect(codes(synthetic({ ids: ["fx-1", "fx-1"] }))).toEqual(["exogenous_input_missing"]);
    expect(codes(synthetic({ rng: { algorithm: "mulberry32" } }))).toEqual([
      "exogenous_input_missing",
    ]);
    expect(codes(synthetic({ world: { treeDigest: d(9), permissions: [] } }))).toEqual([
      "exogenous_input_missing",
    ]);
    expect(
      codes(synthetic({ fault: [{ position: "after-send", phase: "during", action: "kill" }] })),
    ).toEqual(["exogenous_input_missing"]);
    expect(
      codes(model0({ frames: [{ ordinal: 1, transportEvent: "turn", bytes: inline("x") }] })),
    ).toEqual(["exogenous_input_missing"]);
  });

  it("refuses a request without its exact identity or with a wrong digest, and a continuation without its continuation identity", () => {
    const identity = synthetic().model[0]?.identity;
    expect(codes(model0({ identity: { ...identity, toolsDigest: undefined } }))).toEqual([
      "request_identity_missing",
    ]);
    expect(codes(model0({ identity: { ...identity, purpose: "" } }))).toEqual([
      "request_identity_missing",
    ]);
    expect(codes(model0({ request: inline({ ...REQUEST, model: "other" }) }))).toEqual([
      "request_digest_mismatch",
    ]);
    expect(codes(model0({ usage: "zero" }))).toEqual(["binding_invalid"]);
    expect(admitFixture(model0({ request: inline(Number.NaN) })).ok).toBe(false);
    const b = synthetic();
    expect(codes({ ...b, model: [b.model[0], { ...b.model[1], identity }] })).toEqual([
      "continuation_identity_missing",
    ]);
    expect(codes({ ...b, model: [b.model[0], { ...b.model[1], continues: 1 }] })).toEqual([
      "continuation_identity_missing",
    ]);
    expect(codes(model0({ identity: { ...identity, continuationDigest: d(8) } }))).toEqual([
      "continuation_identity_missing",
    ]);
  });

  it("refuses a bundle without its sanitation identity, and a sanitized release bundle without its original, report, or own digest", () => {
    const s = synthetic().source;
    expect(codes(synthetic({ source: { ...s, sanitizationDigest: undefined } }))).toEqual([
      "sanitation_identity_missing",
    ]);
    expect(codes(synthetic({ source: { ...s, derivedFrom: d(13) } }))).toEqual([
      "sanitation_identity_missing",
    ]);
    expect(
      admitFixture(synthetic({ source: { ...s, derivedFrom: d(13), transformationReport: d(14) } }))
        .ok,
    ).toBe(true);
  });

  it("refuses a plaintext captured fixture: captured content is sealed from its first write", () => {
    const b = captured();
    expect(
      codes({ ...b, model: [{ ...b.model[0], request: inline(REQUEST) }, b.model[1]] }),
    ).toEqual(["capture_not_encrypted"]);
    expect(
      codes({
        ...b,
        model: [
          b.model[0],
          {
            ...b.model[1],
            frames: [{ ordinal: 0, transportEvent: "turn", bytes: inline("plain") }],
          },
        ],
      }),
    ).toEqual(["capture_not_encrypted"]);
    for (const bad of [
      { digestDomain: "plain" },
      { epoch: -1 },
      { byteLength: undefined },
      { erasureScope: "" },
    ]) {
      expect(
        codes({
          ...b,
          model: [
            { ...b.model[0], request: { kind: "sealed", ref: { ...ref(1), ...bad } } },
            b.model[1],
          ],
        }),
        JSON.stringify(bad),
      ).toEqual(["binding_invalid"]);
    }
    // No content rides outside the declared members, at any level.
    expect(codes({ ...b, raw: "plain" })).toEqual(["unknown_field"]);
    expect(codes({ ...b, source: { ...b.source, notes: "plain" } })).toEqual(["unknown_field"]);
    expect(codes({ ...b, model: [{ ...b.model[0], plaintext: "plain" }, b.model[1]] })).toEqual([
      "unknown_field",
    ]);
    expect(
      codes({
        ...b,
        model: [
          b.model[0],
          { ...b.model[1], frames: b.model[1]?.frames.map((f) => ({ ...f, text: "plain" })) },
        ],
      }),
    ).toEqual(["unknown_field"]);
  });

  it("refuses a credential anywhere in a bundle, and names no value in any issue", () => {
    const secret = fakeCredential("anthropic-api-key");
    const b = model0({
      frames: [{ ordinal: 0, transportEvent: "turn", bytes: inline({ text: secret }) }],
    });
    const r = admitFixture(b);
    expect(codes(b)).toEqual(["fixture_secret"]);
    expect(JSON.stringify(r)).not.toContain(secret);
  });

  it("admits testkit's own bundle for the standard task, bound to the run's requests and to the golden it is compared with", async () => {
    const bundle = BARE_LOOP_FIXTURE;
    expect(admitFixture(bundle).ok).toBe(true);
    expect(bundle.oracle.expected).toBe(
      h(
        JSON.parse(
          readFileSync(new URL("fixtures/bare-loop.golden.json", import.meta.url), "utf8"),
        ),
      ),
    );
    const f = createLoopFixture();
    await createBareLoop(f.config, { ...f.seams, ...f.deps }).run(f.task, { maxSteps: 4 });
    expect(bundle.model.map((x) => x.identity.requestDigest)).toEqual(
      f.seams.model.requests.map((r) => h(JSON.parse(JSON.stringify(r)))),
    );
  });

  it("is how a kit carries its fixtures: S3 admits each bundle, and one it refuses fails S3 and blocks shipping", async () => {
    const run = (fixtures: readonly unknown[]) =>
      runStandalone(boundedPartKit({ fixtures }), {
        subject: SUBJECT,
        stages: CI_SIDE,
        probe: () => [{ name: "s2.module-load", outcome: "passed" }],
      });
    const ok = await run([synthetic()]);
    expect(ok.stages.S3.details.find((x) => x.name === "s3.fixture hello")).toEqual({
      name: "s3.fixture hello",
      outcome: "passed",
    });
    const bad = await run([synthetic({ source: { ...synthetic().source, sourceRefs: [] } })]);
    expect(bad.stages.S3).toMatchObject({
      outcome: "failed",
      reason: "fixture-provenance-missing",
    });
    expect(admitForShipping(bad).ok).toBe(false);
  });
});
