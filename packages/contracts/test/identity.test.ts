// AC6, AC6a, AC7, AC8 (REQ-ARCH-201, -200, -108, -204, -218; SD-026; ADR-026): the X1 §2 identity
// model at its C0 slice. Values are validated by the one engine against the TypeBox sources, and
// the type-level rules are asserted with expectTypeOf and @ts-expect-error (a broken rule fails
// `pnpm typecheck`).
import { describe, expect, expectTypeOf, it } from "vitest";
import type {
  AppendTarget,
  AuthSession,
  Connection,
  ControlRef,
  Conversation,
  OriginBytes,
  ReadOnlyIndex,
  RecoveryRef,
  RunRef,
  StorageConnection,
  StoreScope,
  TerminalSubject,
  Turn,
  WriterFence,
} from "../src/index.js";
import * as contracts from "../src/index.js";
import { type JsonSchema, validator } from "../src/index.js";
import { declaredSchemaSources, schemaSources } from "../src/schemas.js";
import * as S from "../src/sources/identity.js";
import { namespacedPairs } from "../src/sources/pairs.js";
import { apiReport } from "./support/api-report.js";
import { PACKAGE_DIR } from "./support/node.js";

const valid = (schema: object, value: unknown) =>
  validator(schema as unknown as JsonSchema)(value).ok;
const H = (c: string) => `sha256:${c.repeat(64)}`;
const K = (c: string) => `hmac-sha256:${c.repeat(64)}`;
const scope = { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 0 };
const run = { scope, run: "run-1" };
const event = { run, seq: 7, hash: H("a") };
const without = (o: Record<string, unknown>, key: string) =>
  Object.fromEntries(Object.entries(o).filter(([k]) => k !== key));
type Assignable<A, B> = [A] extends [B] ? true : false;

describe("identity and ref types validate valid values and reject invalid ones (REQ-ARCH-201)", () => {
  it("bounded scalars: event positions and ordinals start at 1; digests, ids and instants keep their grammar", () => {
    for (const s of [S.EventSeqSchema, S.OrdinalSchema]) {
      expect([1, 2, Number.MAX_SAFE_INTEGER].map((v) => valid(s, v))).toEqual([true, true, true]);
      expect([0, -1, 1.5, 2 ** 53, "1"].map((v) => valid(s, v))).toEqual([
        false,
        false,
        false,
        false,
        false,
      ]);
    }
    expect([H("0"), K("0")].map((v) => valid(S.DigestSchema, v))).toEqual([true, false]);
    expect(
      [K("f"), H("f"), `hmac-sha256:${"A".repeat(64)}`].map((v) => valid(S.ContentDigestSchema, v)),
    ).toEqual([true, false, false]);
    expect(
      [
        "2026-11-12T06:46:54Z",
        "2026-11-12T06:46:54.123456789Z",
        "2026-11-12T06:46:54+01:00",
        "2026-13-01T00:00:00Z",
      ].map((v) => valid(S.InstantSchema, v)),
    ).toEqual([true, true, false, false]);
    for (const id of ["", "a/b", "a b", "x".repeat(129), "-lead"])
      expect(valid(S.StoreScopeSchema, { ...scope, store: id }), id).toBe(false);
    expect(valid(S.StoreScopeSchema, { ...scope, extra: 1 })).toBe(false);
  });

  it("refs: an event ref names a real position; a head is empty only at 0 and committed from 1", () => {
    expect(valid(S.EventRefSchema, event)).toBe(true);
    expect(valid(S.EventRefSchema, { ...event, seq: 0 })).toBe(false);
    expect(valid(S.HeadSchema, { kind: "empty", seq: 0, hash: H("0") })).toBe(true);
    expect(valid(S.HeadSchema, { kind: "empty", seq: 1, hash: H("0") })).toBe(false);
    expect(valid(S.HeadSchema, { kind: "committed", seq: 0, hash: H("0") })).toBe(false);
    expect(valid(S.HeadSchema, { kind: "committed", seq: 1, hash: H("0") })).toBe(true);
    expect(
      valid(S.RecordRefSchema, { stream: { kind: "run", ref: run }, seq: 1, hash: H("b") }),
    ).toBe(true);
  });

  it("run, control and recovery discriminants are distinct, in the schema and in the type", () => {
    const control = { scope, partition: "principal-1", domain: "operations", stream: "ctl-1" };
    const recovery = { scope, subject: run, terminal: event, stream: "rec-1" };
    expect(
      [
        { kind: "run", ref: run },
        { kind: "control", ref: control },
        { kind: "recovery", ref: recovery },
      ].map((v) => valid(S.StreamRefSchema, v)),
    ).toEqual([true, true, true]);
    expect(
      [
        { kind: "run", ref: control },
        { kind: "control", ref: run },
        { kind: "recovery", ref: run },
        { kind: "system", ref: run },
      ].map((v) => valid(S.StreamRefSchema, v)),
    ).toEqual([false, false, false, false]);
    expect(valid(S.ControlRefSchema, { ...control, domain: "kernel" })).toBe(false);
    expectTypeOf<
      | Assignable<RunRef, ControlRef>
      | Assignable<RunRef, RecoveryRef>
      | Assignable<ControlRef, RecoveryRef>
      | Assignable<RecoveryRef, ControlRef>
    >().toEqualTypeOf<false>();
  });

  it("a read-only index can never be passed where writer authority is required", () => {
    const index = { scope, index: "idx-1", head: { kind: "committed", seq: 3, hash: H("c") } };
    expect(valid(S.ReadOnlyIndexSchema, index)).toBe(true);
    expect(valid(S.WriterFenceSchema, index)).toBe(false);
    expect(valid(S.WriterFenceSchema, { stream: { kind: "run", ref: run }, fence: 1 })).toBe(true);
    expect(valid(S.WriterFenceSchema, { stream: { kind: "run", ref: run }, fence: 0 })).toBe(false);
    expectTypeOf<ReadOnlyIndex>().not.toExtend<WriterFence>();
    const write = (_w: WriterFence) => undefined;
    const read = {} as ReadOnlyIndex;
    // @ts-expect-error a read-only index is not a writer fence
    write(read);
  });

  it("a frozen terminal subject admits no further fact: it is no append target and holds no head", () => {
    const terminal = { run, terminal: event };
    expect(valid(S.TerminalSubjectSchema, terminal)).toBe(true);
    expect(
      valid(S.TerminalSubjectSchema, {
        ...terminal,
        head: { kind: "committed", seq: 8, hash: H("d") },
      }),
    ).toBe(false);
    expect(valid(S.OpenSubjectSchema, terminal)).toBe(false);
    const append = (_t: AppendTarget) => undefined;
    const frozen = {} as TerminalSubject;
    // @ts-expect-error a terminal subject is not an open subject
    append({ kind: "run", subject: frozen });
    expectTypeOf<TerminalSubject>().not.toExtend<
      Extract<AppendTarget, { kind: "run" }>["subject"]
    >();
  });
});

describe("REQ-ARCH-200 at its C0 slice", () => {
  it("origin bytes are read-only: a write after capture does not type-check", () => {
    const captured = {
      origin: { originStore: "store-0", run: "run-0", seq: 1, hash: H("e") },
      canonical: '{"a":1}',
      destination: scope,
    };
    expect(valid(S.OriginBytesSchema, captured)).toBe(true);
    const o = captured as unknown as OriginBytes;
    const attempt = () => {
      // @ts-expect-error origin bytes are read-only
      o.canonical = "{}";
      // @ts-expect-error so is the origin identity
      o.origin.seq = 2;
    };
    expect(typeof attempt).toBe("function");
  });

  it("an unqualified local reference fails validation and its qualified form passes", () => {
    expect(
      [run, "run-1", { run: "run-1" }, { scope: { store: "store-1" }, run: "run-1" }].map((v) =>
        valid(S.RunRefSchema, v),
      ),
    ).toEqual([true, false, false, false]);
    const identity = {
      ref: run,
      conversation: { scope, id: "conv-1" },
      root: run,
      runClass: {
        class: "subject",
        participant: {
          kind: "native",
          plan: { schema: { id: "heniochos/plan@1", digest: H("1") }, digest: H("2") },
        },
      },
    };
    expect(valid(S.RunIdentitySchema, identity)).toBe(true);
    expect(valid(S.RunIdentitySchema, { ...identity, parent: "run-0" })).toBe(false);
    expect(valid(S.RunIdentitySchema, { ...identity, conversation: "conv-1" })).toBe(false);
  });

  it("content and request commitments each carry their scope and key; one missing either is rejected", () => {
    const content = {
      origin: scope,
      erasureScope: "erase-1",
      epoch: 0,
      digest: K("1"),
      digestDomain: "keyed-content@1",
      byteLength: 12,
    };
    const request = { domain: "scoped-request@1", scope, epoch: 3, digest: K("2") };
    expect([valid(S.ContentRefSchema, content), valid(S.RequestCommitmentSchema, request)]).toEqual(
      [true, true],
    );
    for (const key of ["origin", "erasureScope", "epoch", "digest"])
      expect(valid(S.ContentRefSchema, without(content, key)), key).toBe(false);
    for (const key of ["scope", "epoch", "digest"])
      expect(valid(S.RequestCommitmentSchema, without(request, key)), key).toBe(false);
    expect(valid(S.ContentRefSchema, { ...content, digest: H("1") })).toBe(false);
  });

  it("names the backend StorageConnection and the public binding StoreScope, and exports no StoreBinding", () => {
    const report = apiReport(`${PACKAGE_DIR}dist/index.d.ts`);
    expect(report.exports).toEqual(expect.arrayContaining(["StorageConnection", "StoreScope"]));
    expect(report.exports.filter((n) => /StoreBinding/u.test(n))).toEqual([]);
    expect(Object.keys(contracts).filter((n) => /StoreBinding/u.test(n))).toEqual([]);
    expectTypeOf<StorageConnection["scope"]>().toEqualTypeOf<StoreScope>();
  }, 30_000);
});

describe("entities and run class (REQ-ARCH-108, REQ-ARCH-204)", () => {
  const plan = { schema: { id: "heniochos/plan@1", digest: H("1") }, digest: H("2") };

  it("conversation ⊃ run ⊃ turn ⊃ step, each with a stable id, and a child run carrying its parent", () => {
    expect(valid(S.ConversationSchema, { scope, conversation: "conv-1" })).toBe(true);
    const child = {
      ref: { scope, run: "run-2" },
      conversation: { scope, id: "conv-1" },
      root: run,
      parent: run,
      runClass: { class: "subject", participant: { kind: "hosted", plan } },
    };
    expect(valid(S.RunIdentitySchema, child)).toBe(true);
    expect(valid(S.TurnSchema, { run, turn: 1 })).toBe(true);
    expect(valid(S.StepSchema, { run, turn: 1, step: 4 })).toBe(true);
    expect([{ run, turn: 0 }, { turn: 1 }].map((v) => valid(S.TurnSchema, v))).toEqual([
      false,
      false,
    ]);
    expect(valid(S.StepSchema, { run, step: 4 })).toBe(false);
    expect(contracts.digest(child)).toEqual(contracts.digest(structuredClone(child)));
  });

  it("a trial owns exactly one subject run plus zero or more scoring runs caused by its terminal event", () => {
    const trial = { scope, trial: "trial-1", subject: run, scoring: [] as unknown[] };
    expect(valid(S.TrialSchema, trial)).toBe(true);
    expect(
      valid(S.TrialSchema, {
        ...trial,
        scoring: [
          { run: { scope, run: "score-1" }, causedBy: event },
          { run: { scope, run: "score-2" }, causedBy: event },
        ],
      }),
    ).toBe(true);
    expect(
      [
        without(trial, "subject"),
        { ...trial, subject: [run, run] },
        { ...trial, subjects: [run] },
        { ...trial, scoring: [{ run }] },
      ].map((v) => valid(S.TrialSchema, v)),
    ).toEqual([false, false, false, false]);
  });

  it("run class: a controller states its kind and has no fabricated model participant", () => {
    const ok = [
      { class: "subject", participant: { kind: "native", plan } },
      { class: "scoring", participant: { kind: "hosted", plan } },
      { class: "controller", controllerKind: "experiment", participant: { kind: "controller" } },
    ];
    expect(ok.map((v) => valid(S.RunClassSchema, v))).toEqual([true, true, true]);
    const refused = [
      { class: "controller", participant: { kind: "controller" } },
      { class: "controller", controllerKind: "experiment", participant: { kind: "native", plan } },
      { class: "controller", controllerKind: "benchmark", participant: { kind: "controller" } },
      { class: "subject", controllerKind: "experiment", participant: { kind: "native", plan } },
      { class: "subject", participant: { kind: "controller" } },
    ];
    expect(refused.map((v) => valid(S.RunClassSchema, v))).toEqual([
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  it("conversation, auth session, connection and turn are four distinct types, none accepted for another", () => {
    expect(
      valid(S.AuthSessionSchema, { scope, principal: "p-1", session: "sess-1", generation: 0 }),
    ).toBe(true);
    expect(valid(S.ConnectionSchema, { scope, connection: "conn-1" })).toBe(true);
    expect(valid(S.ConnectionSchema, { scope, conversation: "conv-1" })).toBe(false);
    expect(valid(S.ConversationSchema, { scope, connection: "conn-1" })).toBe(false);
    type Four = [Conversation, AuthSession, Connection, Turn];
    type AnyCross<T extends unknown[]> = {
      [I in keyof T]: { [J in keyof T]: I extends J ? false : Assignable<T[I], T[J]> }[number];
    }[number];
    expectTypeOf<AnyCross<Four>>().toEqualTypeOf<false>();
  });
});

describe("REQ-ARCH-218: each named pair is two distinct, namespaced schemas", () => {
  const registered = new Set(
    [...Object.values(schemaSources), ...declaredSchemaSources].map(
      (s) => (s as { $id?: string }).$id,
    ),
  );
  it("never shares a schema id, and each member is registered in its own namespace", () => {
    for (const [a, b] of namespacedPairs) {
      expect(a).not.toBe(b);
      expect([registered.has(a), registered.has(b)]).toEqual([true, true]);
      const ns = (id: string) => id.split("/").slice(1, -1).join("/");
      expect(ns(a).length > 0 && ns(b).length > 0 && ns(a) !== ns(b)).toBe(true);
    }
  });

  it("does not merge the two members: a value of one is not a value of the other", () => {
    const P = schemaSources;
    expect([valid(P.MutationOutcome, "accepted"), valid(P.EvidenceOutcome, "accepted")]).toEqual([
      true,
      false,
    ]);
    expect([valid(P.EvidenceOutcome, "not-run"), valid(P.MutationOutcome, "not-run")]).toEqual([
      true,
      false,
    ]);
    expect([valid(P.PromotionClaim, "fix"), valid(P.BeliefClaim, "fix")]).toEqual([true, false]);
    const cell = { run, effect: 2 };
    expect([valid(P.CodeCell, cell), valid(P.ExperimentCell, cell)]).toEqual([true, false]);
    const experiment = { scope, cell: "cell-1", levels: { model: "m-1" } };
    expect([
      valid(P.ExperimentCell, experiment),
      valid(P.ExperimentCell, { ...experiment, levels: { "bad key": "m-1" } }),
      valid(P.CodeCell, experiment),
    ]).toEqual([true, false, false]);
    const quantity = {
      dimension: "input_tokens",
      state: "missing",
      reason: "not_reported",
      evidence: [],
    };
    expect(valid(P.Quantity, quantity)).toBe(true);
    expect(
      valid(P.Quantity, {
        dimension: "input_tokens",
        state: "known",
        value: "1.5",
        basis: "measured",
        evidence: [],
      }),
    ).toBe(false);
  });
});
