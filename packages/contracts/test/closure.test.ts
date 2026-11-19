// AC4 (REQ-ARCH-905; SD-031; ADR-050): the ClosureProfile evaluator admits a parallel or durable
// feature only when its worst-case closure fits the profile's protected reserve and the store's
// journal limits, and otherwise refuses with a typed reason. X3 §5.2's candidate rows are
// reproduced from transitions listed one by one (the oracle), and a seeded grid checks every
// answer: a fit has the oracle's numbers, and a refusal names a condition that really holds.
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { check } from "../src/index.js";
import {
  CLOSURE_REFUSAL_CODES,
  type ClosureAdmission,
  type ClosureDemand,
  type ClosureProfile,
  type StoreCapabilities,
  evaluateClosure,
} from "../src/run/index.js";
import {
  ClosureAdmissionSchema,
  ClosureDemandSchema,
  ClosureProfileSchema,
  StoreCapabilitiesSchema,
} from "../src/sources/run.js";
import { PACKAGE_DIR, fixture, runNode } from "./support/node.js";
import { H, immutableRef, prng, scope } from "./support/values.js";

type Frontier = ClosureDemand["frontier"];
type Limits = ClosureProfile["limits"];
const valid = (schema: object, value: unknown) =>
  check(schema, JSON.parse(JSON.stringify(value))).ok;
const ref = (name: string) => ({ id: `heniochos/${name}@1`, digest: H("e") });
const KIB16 = 16 * 1024;
const roomy: Limits = {
  maxEventsPerGroup: 64,
  maxMetadataBytesPerGroup: 1 << 20,
  maxEncryptedContentBytesPerGroup: 1 << 22,
  maxRecordBytes: KIB16,
};

/** X3 §5.2's closure transitions, listed one by one: [name, multiplicity]. */
const listed = (f: Frontier): [string, number][] =>
  (
    [
      ["terminal", 1],
      ["closure-summary", 1],
      ["recovery-anchor", 1],
      ["settle-or-unknown", f.openEffects],
      ["residual-entry", f.openEffects],
      ["reservation-release-or-hold", f.openEffects],
      ["hold-transfer", f.openEffects],
      ["approval-resolution", f.pendingApprovals],
      ["b-refusal", f.pendingApprovals],
      ["input-expiry", f.pendingInputs],
      ["child-terminal-link", f.openChildren],
      ["carve-return-or-hold", f.openChildren],
      ["child-hold-transfer", f.openChildren],
    ] as [string, number][]
  ).filter(([, m]) => m > 0);

const store = (limits: Limits = roomy): StoreCapabilities =>
  ({
    atomicFencedAppend: true,
    multiStreamAtomicCommit: true,
    conditionalControlAppend: true,
    durableOperationDedupe: true,
    uniqueEffectSlot: true,
    atomicCursorPosting: true,
    durableCommit: true,
    durability: { mode: "sqlite-wal-full-fullfsync", evidence: immutableRef },
    limits,
    migration: {
      mode: "maintenance-fence-drain",
      minWriter: ref("ledger"),
      minReader: ref("ledger"),
    },
    content: { inline: true },
  }) as never;

const caps = {
  maxAttempts: 3,
  maxFrontierSlots: 8,
  maxOpenEffects: 8,
  maxOpenChildren: 4,
  maxPendingApprovals: 4,
  maxPendingInputs: 1,
  maxResidualEntriesPerPage: 8,
  maxResidualPages: 2,
};
const profile = (
  f: Frontier,
  o: { events?: number; bytes?: number; max?: number | "unknown"; limits?: Limits } = {},
): ClosureProfile =>
  ({
    identity: immutableRef,
    serializer: immutableRef,
    limits: o.limits ?? roomy,
    ...caps,
    terminalClasses: ["completed", "failed", "cancelled", "budget_exhausted", "refused"],
    transitions: listed(f).map(([n, m]) => ({
      schema: ref(n),
      multiplicity: m,
      maxEncodedBytes: o.max ?? KIB16,
    })),
    protected: {
      events: o.events ?? 40,
      metadataBytes: o.bytes ?? 640 * 1024,
      contentBytes: 0,
      work: { scope, id: "recovery-account" },
    },
  }) as never;
const demand = (f: Frontier): ClosureDemand =>
  ({
    feature: "kernel.run",
    frontier: f,
    transitions: listed(f).map(([n, m]) => ({ schema: ref(n), multiplicity: m })),
  }) as never;
const frontier = (
  openEffects: number,
  openChildren: number,
  pendingApprovals: number,
  pendingInputs: number,
  frontierSlots = 0,
): Frontier => ({ openEffects, openChildren, pendingApprovals, pendingInputs, frontierSlots });

describe("X3 §5.2's candidate profiles (CA-1)", () => {
  it.each([
    ["C0 run", frontier(4, 0, 4, 1), 28, 448],
    ["C1 parent with four children", frontier(4, 4, 4, 1), 40, 640],
    ["C1 eight-slot workflow wave", frontier(8, 0, 2, 1, 8), 40, 640],
  ])(
    "%s reserves %i protected events, within %i KiB at the 16 KiB record cap",
    (_n, f, events, kib) => {
      const fits = evaluateClosure(profile(f, { events, bytes: kib * 1024 }), store(), demand(f));
      expect(fits).toEqual({ kind: "fits", protectedEvents: events, protectedBytes: kib * 1024 });
      expect(valid(ClosureAdmissionSchema, fits)).toBe(true);
      expect(
        evaluateClosure(profile(f, { events: events - 1, bytes: kib * 1024 }), store(), demand(f)),
      ).toMatchObject({ kind: "refused", code: "closure_reserve_exceeded" });
    },
  );
});

describe("each refusal is typed and located", () => {
  const f = frontier(4, 0, 4, 1);
  const cases: [string, () => ClosureAdmission, (string | number)[]][] = [
    [
      "closure_frontier_over_cap",
      () => evaluateClosure(profile(f), store(), demand(frontier(9, 0, 4, 1))),
      ["demand", "frontier", "openEffects"],
    ],
    [
      "closure_limits_exceed_store",
      () => evaluateClosure(profile(f), store({ ...roomy, maxRecordBytes: 1024 }), demand(f)),
      ["profile", "limits", "maxRecordBytes"],
    ],
    [
      "closure_transition_undeclared",
      () => evaluateClosure(profile(frontier(0, 0, 0, 0)), store(), demand(f)),
      ["demand", "transitions", 3],
    ],
    [
      "closure_maximum_unknown",
      () => evaluateClosure(profile(f, { max: "unknown" }), store(), demand(f)),
      ["demand", "transitions", 0],
    ],
    [
      "closure_group_over_limit",
      () =>
        evaluateClosure(
          profile(f, { max: KIB16 + 1, limits: { ...roomy, maxRecordBytes: KIB16 } }),
          store(),
          demand(f),
        ),
      ["demand", "transitions", 0],
    ],
    [
      "closure_transitions_incomplete",
      () =>
        evaluateClosure(profile(f), store(), {
          ...demand(f),
          transitions: demand(f).transitions.slice(1),
        }),
      ["demand", "transitions"],
    ],
    [
      "closure_reserve_exceeded",
      () => evaluateClosure(profile(f, { bytes: 28 * KIB16 - 1 }), store(), demand(f)),
      ["profile", "protected", "metadataBytes"],
    ],
    [
      "closure_residual_over_limit",
      () =>
        evaluateClosure(
          { ...profile(f), maxResidualEntriesPerPage: 1, maxResidualPages: 3 },
          store(),
          demand(f),
        ),
      ["profile", "maxResidualPages"],
    ],
  ];
  it.each(cases)("%s", (code, run, path) => {
    const r = run();
    expect(r).toMatchObject({ kind: "refused", code, path });
    expect(valid(ClosureAdmissionSchema, r)).toBe(true);
  });
  it("covers every refusal code", () =>
    expect(cases.map(([c]) => c)).toEqual([...CLOSURE_REFUSAL_CODES]));
  it("a transition listed twice counts once at its summed multiplicity, against the profile's cap and the group limits", () => {
    const d = demand(f);
    const settle = d.transitions[3] as ClosureDemand["transitions"][number];
    const split = { ...d, transitions: [...d.transitions, { ...settle, multiplicity: 1 }] };
    expect(evaluateClosure(profile(f), store(), split)).toMatchObject({
      kind: "refused",
      code: "closure_transition_undeclared",
      path: ["demand", "transitions", d.transitions.length],
    });
    const halves = {
      ...d,
      transitions: [
        ...d.transitions.filter((t) => t !== settle),
        { ...settle, multiplicity: 2 },
        { ...settle, multiplicity: 2 },
      ],
    };
    expect(evaluateClosure(profile(f, { events: 28 }), store(), halves)).toEqual(
      evaluateClosure(profile(f, { events: 28 }), store(), d),
    );
  });
});

describe("a seeded grid of profiles, stores and demands", () => {
  it("every fit carries the oracle's numbers, and every refusal names a condition that holds", () => {
    const rand = prng(905);
    const int = (n: number) => Math.floor(rand() * n);
    const tally = new Map<string, number>();
    for (let i = 0; i < 2000; i++) {
      const f = frontier(int(10), int(5), int(6), int(3), int(10));
      const unknown = int(12) === 0;
      const max = 256 + int(KIB16);
      const limits: Limits = {
        maxEventsPerGroup: 1 + int(16),
        maxMetadataBytesPerGroup: KIB16 * (1 + int(16)),
        maxEncryptedContentBytesPerGroup: 1 << 20,
        maxRecordBytes: KIB16,
      };
      const storeLimits: Limits = { ...limits, maxRecordBytes: int(20) === 0 ? 1024 : KIB16 };
      const p = {
        ...profile(f, {
          events: int(60),
          bytes: int(800 * 1024),
          max: unknown ? "unknown" : max,
          limits,
        }),
        maxResidualEntriesPerPage: 1 + int(8),
        maxResidualPages: 1 + int(2),
      };
      const d =
        int(15) === 0 ? { ...demand(f), transitions: demand(f).transitions.slice(1) } : demand(f);
      const r = evaluateClosure(p, store(storeLimits), d);
      tally.set(
        r.kind === "fits" ? "fits" : r.code,
        (tally.get(r.kind === "fits" ? "fits" : r.code) ?? 0) + 1,
      );
      const events =
        3 + 4 * f.openEffects + 2 * f.pendingApprovals + f.pendingInputs + 3 * f.openChildren;
      const covered = d.transitions.reduce((s, t) => s + t.multiplicity, 0);
      const bytes = unknown ? Number.NaN : covered * max;
      const holds: Record<string, boolean> = {
        closure_frontier_over_cap:
          f.openEffects > p.maxOpenEffects ||
          f.openChildren > p.maxOpenChildren ||
          f.pendingApprovals > p.maxPendingApprovals ||
          f.pendingInputs > p.maxPendingInputs ||
          f.frontierSlots > p.maxFrontierSlots,
        closure_limits_exceed_store: storeLimits.maxRecordBytes < limits.maxRecordBytes,
        closure_transition_undeclared: false,
        closure_maximum_unknown: unknown,
        closure_group_over_limit:
          !unknown &&
          d.transitions.some(
            (t) =>
              max > limits.maxRecordBytes ||
              t.multiplicity > limits.maxEventsPerGroup ||
              t.multiplicity * max > limits.maxMetadataBytesPerGroup,
          ),
        closure_transitions_incomplete: covered < events,
        closure_reserve_exceeded: events > p.protected.events || bytes > p.protected.metadataBytes,
        closure_residual_over_limit:
          f.openEffects + f.openChildren > p.maxResidualEntriesPerPage * p.maxResidualPages,
      };
      if (r.kind === "refused") {
        expect(holds[r.code], `${i} ${r.code}`).toBe(true);
      } else {
        expect(Object.values(holds).some(Boolean), `${i} fits`).toBe(false);
        expect(r).toEqual({ kind: "fits", protectedEvents: events, protectedBytes: bytes });
      }
    }
    // The grid reaches a fit and every refusal its generator can produce.
    for (const k of [
      "fits",
      ...CLOSURE_REFUSAL_CODES.filter((c) => c !== "closure_transition_undeclared"),
    ]) {
      expect(tally.get(k) ?? 0, k).toBeGreaterThan(0);
    }
  });

  it("is pure: frozen inputs, the same answer each time, nothing touched when run from the build", () => {
    const f = frontier(4, 0, 4, 1);
    const args = [profile(f, { events: 28 }), store(), demand(f)] as const;
    const before = JSON.stringify(args);
    const deep = <T>(o: T): T => {
      if (o && typeof o === "object") {
        for (const v of Object.values(o)) {
          deep(v);
        }
      }
      return o && typeof o === "object" ? Object.freeze(o) : o;
    };
    const frozen = deep(structuredClone(args));
    expect(evaluateClosure(...frozen)).toEqual(evaluateClosure(...frozen));
    expect(JSON.stringify(frozen)).toBe(before);
    const RUN = pathToFileURL(`${PACKAGE_DIR}dist/run/index.js`).href;
    const r = runNode(
      `const R = await import(${JSON.stringify(RUN)}); const [p, s, d] = ${before};
       console.log(JSON.stringify({ out: R.evaluateClosure(p, s, d), ...globalThis.__ambient.restore() }));`,
      { preload: fixture("deny-ambient.mjs") },
    );
    expect(r.status, r.stderr).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual({
      out: evaluateClosure(...args),
      touched: [],
      added: [],
      listeners: [],
    });
  });

  it("the profile, demand and store records validate; a maximum is a number or unknown, never an estimate", () => {
    const f = frontier(4, 0, 4, 1);
    expect(valid(ClosureProfileSchema, profile(f))).toBe(true);
    expect(valid(ClosureProfileSchema, profile(f, { max: "unknown" }))).toBe(true);
    expect(valid(ClosureProfileSchema, profile(f, { max: "estimate" as never }))).toBe(false);
    expect(valid(ClosureProfileSchema, { ...profile(f), terminalClasses: ["timed_out"] })).toBe(
      false,
    );
    expect(valid(ClosureDemandSchema, demand(f))).toBe(true);
    expect(valid(StoreCapabilitiesSchema, store())).toBe(true);
    expect(valid(StoreCapabilitiesSchema, { ...store(), atomicFencedAppend: false })).toBe(false);
    // T23: the reference store states its durability as memory, never as a disk mode it lacks.
    expect(
      valid(StoreCapabilitiesSchema, {
        ...store(),
        durability: { ...store().durability, mode: "memory" },
      }),
    ).toBe(true);
    expect(
      valid(StoreCapabilitiesSchema, {
        ...store(),
        durability: { ...store().durability, mode: "process" },
      }),
    ).toBe(false);
    // T24: a deployment's process durability is its own mode, and every store states whether its read-back settings are durable.
    expect(
      valid(StoreCapabilitiesSchema, {
        ...store(),
        durableCommit: false,
        durability: { ...store().durability, mode: "sqlite-wal-normal" },
      }),
    ).toBe(true);
    expect(
      valid(
        StoreCapabilitiesSchema,
        (({ durableCommit: _gone, ...rest }) => rest)(store() as Record<string, unknown>),
      ),
    ).toBe(false);
  });
});
