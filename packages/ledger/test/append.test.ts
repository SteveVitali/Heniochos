// AC2, AC3, AC4, AC6 (REQ-RUN-211, REQ-RUN-223, REQ-RUN-200, REQ-RUN-111, REQ-RUN-216, REQ-POS-1407,
// REQ-RUN-215, REQ-RUN-212; SD-056; ADR-104): envelope and identity validation at append. Each
// malformed field is a typed `AppendError`; accepted envelopes validate against the committed
// `heniochos/event-envelope@1` schema through the one validator engine.
import { readFileSync } from "node:fs";
import {
  type EventCorrelation,
  type JsonSchema,
  type KindSpec,
  type ProducerRef,
  RefusedError,
  check,
  kindTable,
} from "@heniochos/contracts";
import type { EventSink } from "@heniochos/contracts/run";
import { describe, expect, it } from "vitest";
import {
  type AdmittedDraft,
  type AppendContext,
  checkJoinKeys,
  checkMetadataBody,
  createValidatingSink,
  loadKindRegistry,
  validateDraft,
  validateGroup,
} from "../src/index.js";
import {
  CONVERSATION,
  EXTENSIONS,
  H,
  STATED_DRAFTS,
  content,
  extension,
  extensionDraft,
  media,
} from "./fixtures/drafts.fixture.js";

const SCHEMAS = new URL("../../contracts/schemas/", import.meta.url);
const committed = (path: string) =>
  JSON.parse(readFileSync(new URL(path, SCHEMAS), "utf8")) as JsonSchema;
const ENVELOPE = committed("event-envelope.1.json");
const registry = loadKindRegistry({
  extensions: [
    ...EXTENSIONS,
    extension("_acme.media.attached", { contentSlots: ["image"] }),
    extension("_acme.output.shown", { contentSlots: ["output"] }),
  ],
});
const ctx = (over: Partial<AppendContext> = {}): AppendContext => ({
  registry,
  producer: { part: "model", instance: "model-main", version: "0.1.0" } as ProducerRef,
  conversation: CONVERSATION,
  ...over,
});
const loop = ctx({ producer: { part: "_acme" } });
const reason = (r: ReturnType<typeof validateDraft>) =>
  r.ok
    ? "ok"
    : r.error.code === "refused"
      ? `${r.error.reason}/${r.error.detail.code}`
      : r.error.code;
const run = {
  scope: { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 0 },
  run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a60",
};
/** The full envelope a store would write for an admitted draft, with made-up store-assigned members. */
const envelope = (a: AdmittedDraft, seq = 1) => ({
  schema: a.schema,
  kind: a.kind.kind,
  stream: { kind: "run", ref: run },
  seq,
  previous: H("1"),
  hash: H("2"),
  commit: "commit-1",
  at: "2026-11-13T09:00:00Z",
  producer: a.producer,
  scope: a.scope,
  ...(a.correlate ? { correlate: a.correlate } : {}),
  causes: a.causes,
  evidence: {
    origin: "mediated",
    detectedBy: "native",
    placement: "host",
    coverage: [],
    completeness: "complete",
    missing: [],
  },
  attrs: a.attrs,
  payload: a.payload,
});
const requested = STATED_DRAFTS["model.call.requested"];

describe("the registry at append (AC2)", () => {
  it("accepts a conforming draft of each stated kind under its owner, and its envelope validates against the committed schema", () => {
    for (const d of Object.values(STATED_DRAFTS)) {
      // A kind's producer is its owner's part (`authority/issuance` is `authority`'s).
      const owner = registry.get(d.kind)?.ownerPart as string;
      const r = validateDraft(d, ctx({ producer: { part: owner } }));
      expect(reason(r), d.kind).toBe("ok");
      if (r.ok) {
        expect(check(ENVELOPE, JSON.parse(JSON.stringify(envelope(r.value)))).ok, d.kind).toBe(
          true,
        );
      }
    }
  });

  it("refuses an ephemeral kind `ephemeral_kind`", () => {
    const delta = kindTable.find((k) => k.kind === "model.call.delta");
    const r = loadKindRegistry({
      table: [
        {
          ...delta,
          versions: [1],
          retention: "none",
          contentSlots: [],
          maxBodyBytes: 64,
          tier: "C0",
          intent: false,
        } as never,
      ],
    });
    expect(r.get("model.call.delta")?.durability).toBe("ephemeral");
    expect(
      reason(
        validateDraft(
          {
            kind: "model.call.delta",
            schema: { id: "heniochos/model/call-delta@1", digest: H("a") },
            payload: {},
          },
          ctx({ registry: r }),
        ),
      ),
    ).toBe("ephemeral_kind/ephemeral_kind");
  });

  it("refuses a kind under a first-party producer that is not its owner; a hand-rolled loop appends standard kinds and only its own `_` kinds", () => {
    expect(reason(validateDraft(requested, ctx({ producer: { part: "kernel" } })))).toBe(
      "owner_mismatch/owner_mismatch",
    );
    expect(reason(validateDraft(requested, ctx({ producer: { part: "ledger" } })))).toBe(
      "owner_mismatch/owner_mismatch",
    );
    expect(reason(validateDraft(requested, loop))).toBe("ok");
    expect(reason(validateDraft(extensionDraft("_acme.plan.noted"), loop))).toBe("ok");
    expect(
      reason(
        validateDraft(extensionDraft("_acme.plan.noted"), ctx({ producer: { part: "_other" } })),
      ),
    ).toBe("owner_mismatch/owner_mismatch");
    expect(reason(validateDraft(extensionDraft("_acme.plan.noted"), ctx()))).toBe(
      "owner_mismatch/owner_mismatch",
    );
  });

  it("refuses an unregistered, unloaded, namespace or `kernel.directive.issued` kind (REQ-RUN-212)", () => {
    expect(
      reason(
        validateDraft(
          { ...requested, kind: "kernel.directive.issued" },
          ctx({ producer: { part: "kernel" } }),
        ),
      ),
    ).toBe("unknown_kind/rejected_event");
    // Every ledger kind its owner has not stated yet, read from the table rather than pinned (BM-TEST-01).
    for (const k of kindTable.filter((x) => x.owner === "ledger" && x.versions === "unknown")) {
      expect(
        reason(
          validateDraft({ ...requested, kind: k.kind }, ctx({ producer: { part: "ledger" } })),
        ),
        k.kind,
      ).toBe("unknown_kind/kind_unloaded");
    }
    expect(reason(validateDraft({ ...requested, kind: "model.call" }, ctx()))).toBe(
      "unknown_kind/namespace_only",
    );
    expect(reason(validateDraft({ ...requested, kind: "model.call.*" }, ctx()))).toBe(
      "unknown_kind/wildcard",
    );
    expect(reason(validateDraft({ ...requested, kind: "model.call.invented" }, ctx()))).toBe(
      "unknown_kind/unregistered",
    );
  });

  it("refuses a version the kind does not register, naming a newer one", () => {
    // One past the kind's newest registered version, derived from the kind table, never pinned.
    const versions = kindTable.find((k) => k.kind === "model.call.requested")?.versions as number[];
    const newer = `heniochos/model/call-requested@${Math.max(...versions) + 1}`;
    expect(
      reason(validateDraft({ ...requested, schema: { id: newer, digest: H("a") } }, ctx())),
    ).toBe("version_unsupported/version_newer");
    expect(
      reason(
        validateDraft(
          extensionDraft("_com.example.plan.noted", undefined, 2),
          ctx({ producer: { part: "_com.example" } }),
        ),
      ),
    ).toBe("ok");
  });

  it("refuses a body over the kind's cap", () => {
    const big = extension("_acme.plan.big", { maxBodyBytes: 32 });
    const r = loadKindRegistry({ extensions: [big] });
    expect(
      reason(
        validateDraft(extensionDraft("_acme.plan.big", { n: "x".repeat(40) }), {
          ...loop,
          registry: r,
        }),
      ),
    ).toBe("body_too_large/body_too_large");
    expect(
      reason(validateDraft(extensionDraft("_acme.plan.big", { n: "x" }), { ...loop, registry: r })),
    ).toBe("ok");
  });
});

describe("captured content stays out of metadata (AC2, AC4; REQ-RUN-223, REQ-POS-1407)", () => {
  it("refuses an error body, command line, path, argument or output field carried inline in a first-party body", () => {
    for (const field of [
      "errorBody",
      "commandLine",
      "command",
      "argv",
      "args",
      "arguments",
      "path",
      "paths",
      "cwd",
      "output",
      "outputs",
      "stdout",
      "stderr",
    ]) {
      expect(
        reason(
          validateDraft({ ...requested, payload: { ...requested.payload, [field]: "x" } }, ctx()),
        ),
        field,
      ).toBe("content_inline/content_field_inline");
      expect(
        checkMetadataBody({ nested: [{ [field]: ["y"] }] }, []).map((f) => f.path),
        field,
      ).toEqual([["nested", 0, field]]);
    }
  });

  it("keeps an extension body opaque at append, while the kit's full check still fails it", () => {
    const body = { result: { stdout: "hello", stderr: "" } };
    expect(reason(validateDraft(extensionDraft("_acme.plan.noted", body), loop))).toBe("ok");
    expect(checkMetadataBody(body, []).map((f) => f.code)).toEqual([
      "content_field_inline",
      "content_field_inline",
    ]);
    expect(checkMetadataBody(body, [], { opaque: true })).toEqual([]);
  });

  it("a declared slot holds a content or media reference; an undeclared reference and an inline slot are refused", () => {
    expect(
      reason(validateDraft(extensionDraft("_acme.output.shown", { output: content }), loop)),
    ).toBe("ok");
    expect(
      reason(validateDraft(extensionDraft("_acme.media.attached", { image: media }), loop)),
    ).toBe("ok");
    expect(reason(validateDraft(extensionDraft("_acme.plan.noted", { image: media }), loop))).toBe(
      "content_inline/slot_undeclared",
    );
    expect(
      reason(validateDraft(extensionDraft("_acme.plan.noted", { attachments: [content] }), loop)),
    ).toBe("content_inline/slot_undeclared");
    expect(
      reason(validateDraft(extensionDraft("_acme.media.attached", { image: "a picture" }), loop)),
    ).toBe("content_inline/slot_inline");
    expect(
      reason(
        validateDraft(
          { ...requested, payload: { ...requested.payload, request: { messages: [] } } },
          ctx(),
        ),
      ),
    ).toBe("content_inline/slot_inline");
  });

  it("refuses inline binary and base64 media; media by artifact reference validates", () => {
    expect(
      reason(
        validateDraft(
          extensionDraft("_acme.media.attached", { image: new Uint8Array([137, 80, 78, 71]) }),
          loop,
        ),
      ),
    ).toBe("content_inline/inline_binary");
    expect(
      reason(
        validateDraft(
          extensionDraft("_acme.plan.noted", { attachment: { bytes: new Uint8Array(4) } }),
          loop,
        ),
      ),
    ).toBe("content_inline/inline_binary");
    expect(
      reason(
        validateDraft(
          {
            ...requested,
            payload: { ...requested.payload, picture: "data:image/png;base64,iVBORw0KGgo=" },
          },
          ctx(),
        ),
      ),
    ).toBe("content_inline/inline_media");
    const ok = validateDraft(extensionDraft("_acme.media.attached", { image: media }), loop);
    expect(
      ok.ok &&
        check(committed("media-ref.1.json"), (ok.value.payload as { image: unknown }).image).ok,
    ).toBe(true);
  });
});

describe("structural positions skip only the name check, only at the declared member (T56a AC1, AC2; ADR-207)", () => {
  const bound = STATED_DRAFTS["authority.grants.bound"];
  const authority = ctx({ producer: { part: "authority" } });
  const PATHS = { include: ["/work/**"], except: [] };
  type Body = Record<string, unknown> & { admissionOutcomes: Record<string, unknown>[] };
  /** The fixture body with its first request's scope replaced, and `extra` members merged in. */
  const body = (scope?: unknown, extra: Record<string, unknown> = {}): Body => {
    const b = structuredClone(bound.payload) as unknown as Body;
    if (scope !== undefined) {
      b.admissionOutcomes[0] = {
        request: { kind: "fs.read", scope, required: true },
        outcome: "dropped",
      };
    }
    return { ...b, ...extra };
  };
  const at = (payload: unknown) =>
    ((r) =>
      r.ok
        ? ["ok"]
        : r.error.code === "refused"
          ? [`${r.error.reason}/${r.error.detail.code}`, r.error.detail.path]
          : [r.error.code])(validateDraft({ ...bound, payload }, authority));
  const scopeAt = ["payload", "admissionOutcomes", 0, "request", "scope"];

  it("appends a definition's fs.read, fs.write and exec scopes, their paths and cwd held inline at the declared positions", () => {
    expect(registry.get("authority.grants.bound")?.structuralPositions).toEqual([
      "/admissionOutcomes/*/request/scope/paths",
      "/admissionOutcomes/*/request/scope/cwd",
      // Revision 2's recorded set (T94f; ADR-306), resolving in @2 only.
      "/set/grants/*/scope/paths",
      "/set/grants/*/scope/cwd",
      "/set/forbids/*/capability/scope/paths",
      "/set/forbids/*/capability/scope/cwd",
      "/set/floor/protected/*/scope/paths",
    ]);
    expect(at(bound.payload)).toEqual(["ok"]);
  });

  it("refuses a content field beside a declared member in the same scope", () => {
    for (const field of ["stdout", "args"]) {
      expect(at(body({ paths: PATHS, [field]: "x" })), field).toEqual([
        "content_inline/content_field_inline",
        [...scopeAt, field],
      ]);
    }
  });

  it("refuses a declared member's name at any undeclared position", () => {
    expect(
      at(
        body(undefined, {
          enforcement: { ...(bound.payload.enforcement as object), paths: PATHS },
        }),
      ),
    ).toEqual(["content_inline/content_field_inline", ["payload", "enforcement", "paths"]]);
    const b = body();
    b.admissionOutcomes[0] = { ...b.admissionOutcomes[0], paths: PATHS };
    expect(at(b)).toEqual([
      "content_inline/content_field_inline",
      ["payload", "admissionOutcomes", 0, "paths"],
    ]);
    expect(at(body({ nested: { paths: PATHS } }))).toEqual([
      "content_inline/content_field_inline",
      [...scopeAt, "nested", "paths"],
    ]);
  });

  it("checks an object aliased at a declared and a later undeclared position at both", () => {
    const scope = { paths: PATHS };
    expect(at(body(scope, { standingImports: [{ scope }] }))).toEqual([
      "content_inline/content_field_inline",
      ["payload", "standingImports", 0, "scope", "paths"],
    ]);
    const cyclic: Record<string, unknown> = { a: 1 };
    cyclic.self = cyclic;
    expect(checkMetadataBody(cyclic, [])).toEqual([]);
  });

  it("walks a shared object outside the declared prefixes once, so the walk stays linear, and re-walks one on the way to a declared position", () => {
    const walks = new Map<string, number>();
    const counted = <T extends object>(name: string, o: T): T =>
      new Proxy(o, {
        ownKeys: (t) => (walks.set(name, (walks.get(name) ?? 0) + 1), Reflect.ownKeys(t)),
      });
    // A chain of 16 objects, each holding two references to the next: 2^17 - 1 paths, 17 objects.
    let node: object = counted("end", { end: true });
    for (let i = 0; i < 16; i++) {
      node = counted(`n${i}`, { l: node, r: node });
    }
    const shared = counted("shared", { note: "x" });
    const scope = counted("scope", { paths: PATHS });
    const outcome = (s: unknown) => ({
      request: { kind: "fs.read", scope: s, required: true },
      outcome: "dropped",
    });
    const positions = [
      "/admissionOutcomes/*/request/scope/paths",
      "/admissionOutcomes/*/request/scope/cwd",
    ];
    const findings = checkMetadataBody(
      {
        chain: node,
        a: shared,
        b: [shared, shared],
        enforcement: { shared },
        admissionOutcomes: [outcome(scope), outcome(scope)],
      },
      [],
      { positions },
    );
    expect(findings).toEqual([]);
    expect([...walks.values()].reduce((a, b) => a + b, 0) - (walks.get("scope") ?? 0)).toBe(17 + 1);
    expect(walks.get("scope")).toBe(2);
  });

  it("still runs the binary, inline-media, reference and name checks inside a declared member's value", () => {
    expect(at(body({ paths: { include: [new Uint8Array(1)], except: [] } }))).toEqual([
      "content_inline/inline_binary",
      [...scopeAt, "paths", "include", 0],
    ]);
    expect(at(body({ paths: new Uint8Array(2) }))).toEqual([
      "content_inline/inline_binary",
      [...scopeAt, "paths"],
    ]);
    expect(at(body({ paths: { include: ["data:text/plain;base64,QUJD"], except: [] } }))).toEqual([
      "content_inline/inline_media",
      [...scopeAt, "paths", "include", 0],
    ]);
    expect(at(body({ paths: { include: [content], except: [] } }))).toEqual([
      "content_inline/slot_undeclared",
      [...scopeAt, "paths", "include", 0],
    ]);
    expect(at(body({ paths: { ...PATHS, stdout: "x" } }))).toEqual([
      "content_inline/content_field_inline",
      [...scopeAt, "paths", "stdout"],
    ]);
  });

  it("behaves as before for a kind or a call that declares no position, and a malformed position skips nothing", () => {
    const fields = (positions?: readonly string[]) =>
      checkMetadataBody(bound.payload, [], positions ? { positions } : {}).map(
        (f) => f.path?.slice(-1)[0],
      );
    expect(fields()).toEqual(["paths", "paths", "cwd"]);
    expect(
      fields([
        "/admissionOutcomes/*/request/scope/paths",
        "/admissionOutcomes/*/request/scope/cwd",
      ]),
    ).toEqual([]);
    expect(
      fields([
        "admissionOutcomes/*/request/scope/paths",
        "",
        "/admissionOutcomes/*/request/scope/cwd/",
      ]),
    ).toEqual(["paths", "paths", "cwd"]);
    const plain = Object.fromEntries(
      Object.entries(kindTable.find((k) => k.kind === "authority.grants.bound") as KindSpec).filter(
        ([k]) => k !== "structuralPositions",
      ),
    ) as KindSpec;
    const r = validateDraft(bound, {
      ...authority,
      registry: loadKindRegistry({ table: [plain] }),
    });
    expect(reason(r)).toBe("content_inline/content_field_inline");
  });
});

describe("envelope and identity (AC3, AC4; REQ-RUN-200, REQ-RUN-111, REQ-RUN-216)", () => {
  it("returns a typed AppendError for each malformed field, at the draft's index", () => {
    const cases: [unknown, string][] = [
      [
        { ...requested, id: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5d" },
        "envelope_invalid/member_unknown",
      ],
      [
        { ...requested, schema: { id: "model-call@1", digest: H("a") } },
        "envelope_invalid/schema_invalid",
      ],
      [
        { ...requested, schema: { id: "heniochos/model/call-requested@1" } },
        "envelope_invalid/schema_invalid",
      ],
      [{ ...requested, scope: { turn: 0 } }, "envelope_invalid/scope_invalid"],
      [{ ...requested, scope: { step: 1.5 } }, "envelope_invalid/scope_invalid"],
      [{ ...requested, scope: { conversation: CONVERSATION } }, "envelope_invalid/member_unknown"],
      [{ ...requested, causes: [{ seq: 1 }] }, "envelope_invalid/causes_invalid"],
      [{ ...requested, attrs: { cost: 0 } }, "envelope_invalid/member_unknown"],
      [
        { ...requested, payload: { ...requested.payload, call: 2 ** 60 } },
        "envelope_invalid/payload_not_json",
      ],
      ["not a draft", "envelope_invalid/draft_invalid"],
    ];
    for (const [draft, want] of cases) {
      expect(reason(validateDraft(draft, ctx(), 3)), JSON.stringify(draft)).toBe(want);
    }
    const r = validateDraft({ ...requested, scope: { turn: 0 } }, ctx(), 3);
    expect(!r.ok && r.error.code === "refused" && [r.error.index, r.error.detail.path]).toEqual([
      3,
      ["scope", "turn"],
    ]);
  });

  it("the producer carries part, instance, version and participant; a malformed one is refused", () => {
    const full = validateDraft(
      requested,
      ctx({
        producer: {
          part: "model",
          instance: "model-main",
          version: "0.1.0",
          participant: "participant-1",
        } as ProducerRef,
      }),
    );
    expect(full.ok && full.value.producer).toEqual({
      part: "model",
      instance: "model-main",
      version: "0.1.0",
      participant: "participant-1",
    });
    for (const producer of [
      { part: "Model" },
      { part: "model", version: "latest" },
      { part: "model", instance: "has space" },
      { part: "model", extra: 1 },
      {},
    ]) {
      expect(
        reason(validateDraft(requested, ctx({ producer: producer as never }))),
        JSON.stringify(producer),
      ).toMatch(/^envelope_invalid\//);
    }
  });

  it("the envelope carries the conversation and run-local ordinals from the writer and the draft, and the correlation keys", () => {
    const r = validateDraft(
      {
        ...requested,
        scope: { turn: 1, step: 4, effect: 2, childRun: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a61" },
      },
      ctx({
        correlate: {
          principal: "p-1",
          experiment: "exp-1",
          trial: "t-1",
          case: "case-1",
        } as EventCorrelation,
      }),
    );
    expect(r.ok && [r.value.scope, r.value.correlate]).toEqual([
      {
        conversation: CONVERSATION,
        turn: 1,
        step: 4,
        effect: 2,
        childRun: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a61",
      },
      { principal: "p-1", experiment: "exp-1", trial: "t-1", case: "case-1" },
    ]);
    expect(
      reason(validateDraft(requested, ctx({ correlate: { toolCallId: "call_1" } as never }))),
    ).toBe("envelope_invalid/correlate_invalid");
    expect(reason(validateDraft(requested, ctx({ conversation: "" })))).toBe(
      "envelope_invalid/scope_invalid",
    );
  });

  it("provider and participant ids are surface fields, and a provider id used as a join key fails the check", () => {
    expect(
      reason(
        validateDraft(
          extensionDraft("_acme.plan.noted", { surface: { toolCallId: "call_9" } }),
          loop,
        ),
      ),
    ).toBe("ok");
    expect(
      reason(validateDraft(extensionDraft("_acme.plan.noted", { toolCallId: "call_9" }), loop)),
    ).toBe("envelope_invalid/provider_id_outside_surface");
    expect(
      reason(
        validateDraft(
          extensionDraft("_acme.plan.noted", {
            callId: "call_9",
            surface: { toolCallId: "call_9" },
          }),
          loop,
        ),
      ),
    ).toBe("envelope_invalid/provider_id_as_join_key");
    expect(
      checkJoinKeys({ surface: { threadId: "th_1" } }, {}, {
        trial: "th_1",
      } as EventCorrelation).map((f) => f.code),
    ).toEqual(["provider_id_as_join_key"]);
    expect(
      checkJoinKeys({ surface: { sessionId: "s-1" } }, { childRun: "s-1" } as never).map(
        (f) => f.path,
      ),
    ).toEqual([["scope", "childRun"]]);
  });
});

describe("`_` kinds are stored and returned opaquely (AC6, REQ-RUN-215)", () => {
  it("passes an extension body through unchanged, for npm-scope and reverse-DNS owners", () => {
    const body = { items: 3, labels: ["a", "b"], nested: { deep: [1, { x: true }] } };
    for (const [kind, part] of [
      ["_acme.plan.noted", "_acme"],
      ["_com.example.plan.noted", "_com.example"],
    ] as const) {
      const r = validateDraft(extensionDraft(kind, body), ctx({ producer: { part } }));
      expect(r.ok && r.value.payload).toEqual(body);
      if (r.ok) {
        expect(check(ENVELOPE, JSON.parse(JSON.stringify(envelope(r.value)))).ok).toBe(true);
      }
    }
  });
});

describe("commit groups and the validating sink", () => {
  it("validates every draft in order; the first refusal refuses the group", () => {
    const g = validateGroup(
      [
        extensionDraft("_acme.plan.noted"),
        extensionDraft("_acme.plan.noted", { attachment: new Uint8Array(2) }),
      ],
      loop,
    );
    expect(!g.ok && g.error.code === "refused" && [g.error.index, g.error.reason]).toEqual([
      1,
      "content_inline",
    ]);
    expect(reason(validateGroup([], loop) as never)).toBe("envelope_invalid/group_empty");
  });

  it("forwards a valid group, refuses an invalid one before the inner sink, and refuses a missing producer or sink", async () => {
    const seen: unknown[] = [];
    const inner: EventSink = {
      append: async (group) =>
        (seen.push(group),
        {
          commit: "c-1",
          first: 1,
          last: 1,
          head: { kind: "committed", seq: 1, hash: H("3") },
        }) as never,
    };
    const sink = createValidatingSink(
      { producer: { part: "_acme" }, conversation: CONVERSATION, extensions: EXTENSIONS },
      { sink: inner },
    );
    await sink.append([extensionDraft("_acme.plan.noted") as never]);
    await expect(
      sink.append([extensionDraft("_acme.plan.noted", { attachment: new Uint8Array(2) }) as never]),
    ).rejects.toMatchObject({
      refusal: { code: "content_inline", path: ["group", 0, "payload", "attachment"] },
    });
    expect(seen).toHaveLength(1);
    expect(() =>
      createValidatingSink({ conversation: CONVERSATION } as never, { sink: inner }),
    ).toThrow(RefusedError);
    expect(() =>
      createValidatingSink(
        { producer: { part: "_acme" }, conversation: CONVERSATION },
        {} as never,
      ),
    ).toThrow(RefusedError);
  });
});

describe("a body that shares sub-objects is bounded before any tree walk (T72; ADR-245)", () => {
  // Each of `depth` objects holds two references to the next: 2^(depth+1) - 1 values as a tree.
  const chain = (depth: number, walks?: Map<string, number>) => {
    const counted = <T extends object>(name: string, o: T): T =>
      walks
        ? new Proxy(o, {
            ownKeys: (t) => (walks.set(name, (walks.get(name) ?? 0) + 1), Reflect.ownKeys(t)),
          })
        : o;
    let node: object = counted("end", { end: true });
    for (let i = 0; i < depth; i++) {
      node = counted(`n${i}`, { l: node, r: node });
    }
    return node;
  };

  it("refuses a body whose tree form passes the kind's cap, walking each distinct object a bounded number of times", () => {
    const walks = new Map<string, number>();
    // 2^19 values as a tree: without the bound, the I-JSON check, the join-key walk and canonicalisation
    // each expand every occurrence (the end object alone 2^18 times), and the walk counts show it.
    const r = validateDraft(extensionDraft("_acme.plan.noted", { chain: chain(18, walks) }), loop);
    expect(reason(r)).toBe("body_too_large/body_too_large");
    expect(walks.size).toBe(19);
    expect(Math.max(...walks.values())).toBeLessThanOrEqual(2);
  });

  it("bounds by the store's per-record limit when it is the smaller, and admits a small body that shares an object", () => {
    const small = chain(4);
    expect(reason(validateDraft(extensionDraft("_acme.plan.noted", { small }), loop))).toBe("ok");
    expect(
      reason(
        validateDraft(
          extensionDraft("_acme.plan.noted", { chain: chain(8) }),
          ctx({ producer: { part: "_acme" }, maxRecordBytes: 256 }),
        ),
      ),
    ).toBe("body_too_large/record_over_limit");
    const scope = { ...content.origin };
    const twice = { a: { scope }, b: [{ scope }, scope] };
    expect(reason(validateDraft(extensionDraft("_acme.plan.noted", twice), loop))).toBe("ok");
  });
});
