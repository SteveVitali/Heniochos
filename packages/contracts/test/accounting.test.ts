// AC1–AC4 (REQ-ARCH-212, REQ-DX-157; SD-033; ADR-053): `Value<T>` keeps unknown apart from zero,
// quantities and money are typed by dimension and currency, a charge keeps its original identity
// through a transfer, a transfer conserves the reserved total, the held-exposure and all-in-flight
// records validate, one `UsageRecord` serves model calls and hosted participants, `Mediation` has
// its three values and `Cell` names only the experiment cell. Also D-T3-4 (the full `Quantity` under
// its T3 id) and D-T9-6 (`ClosureProfile.protected.work`). Declarations only: the arithmetic is T34's.
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  type ChargeRef,
  type Money,
  type MoneyBinary,
  type MoneyIn,
  type Quantity,
  type QuantityBinary,
  type QuantityComparison,
  type QuantityOf,
  RESOURCE_DIMENSIONS,
  type UInt,
  type Value,
  check,
  glossary,
} from "../src/index.js";
import type { UsageRecord } from "../src/model/index.js";
import type { ChargeIdentity, ChargePosting, ClosureProfile, Mediation } from "../src/run/index.js";
import { schemaSources } from "../src/schemas.js";
import {
  AccountVectorSchema,
  AccountingAdvanceSchema,
  ChargePostingSchema,
  DecimalSchema,
  FundingStateSchema,
  HeldExposureSchema,
  InFlightBoundSchema,
  MoneySchema,
  ReservationTransferSchema,
  ResourceDimensionSchema,
} from "../src/sources/accounting.js";
import { UsageRecordSchema } from "../src/sources/model.js";
import { QuantitySchema } from "../src/sources/pairs.js";
import { ClosureProfileSchema, MediationSchema } from "../src/sources/run.js";
import { PACKAGE_DIR } from "./support/node.js";
import { H, immutableRef, recordRef, runRef, scope } from "./support/values.js";

const valid = (schema: object, value: unknown) =>
  check(schema, JSON.parse(JSON.stringify(value))).ok;
const account = (id: string) => ({ scope, id });
const eventRef = { run: runRef, seq: 4, hash: H("e") };
const known = (v: unknown) => ({
  state: "known",
  value: v,
  basis: "reported",
  evidence: [recordRef],
});
const unknown = { state: "unknown", reason: "suspect_zero", evidence: [recordRef] };
const missing = { state: "missing", reason: "not_reported", evidence: [] };
const reports = () =>
  readdirSync(`${PACKAGE_DIR}api`).filter(
    (f) => f.endsWith(".api.json") && f !== "package.api.json",
  );
const report = (file: string) =>
  JSON.parse(readFileSync(`${PACKAGE_DIR}api/${file}`, "utf8")) as {
    exports: Record<string, { kind: string; signature: string[] }>;
  };

describe("Value<T>: unknown is its own state, never zero (AC1)", () => {
  it("types: an unknown or missing value is not a number, and a number is not a value", () => {
    type Unknown = Extract<Value<UInt>, { readonly state: "unknown" }>;
    expectTypeOf<Unknown>().not.toMatchTypeOf<number>();
    expectTypeOf<number>().not.toMatchTypeOf<Value<UInt>>();
    expectTypeOf<0>().not.toMatchTypeOf<Value<UInt>>();
    expectTypeOf<Unknown>().not.toHaveProperty("value");
    const u = unknown as unknown as Value<UInt>;
    // @ts-expect-error a value is never a number
    const n: number = u;
    // @ts-expect-error zero is not an unknown value
    const z: Value<UInt> = 0;
    expect([n, z]).toBeDefined();
  });

  it("the generic form is exactly the form every record field carries", () => {
    expectTypeOf<UsageRecord["input"]["total"]>().toEqualTypeOf<Value<UInt>>();
    expectTypeOf<UsageRecord["scope"]["epoch"]>().toEqualTypeOf<Value<UInt>>();
    type Known = Extract<Quantity, { readonly state: "known"; readonly dimension: "money" }>;
    expectTypeOf<Known["value"]>().toEqualTypeOf<Money>();
  });

  it("a schema check rejects an unknown or missing value serialized as 0, or a number for a count", () => {
    const tokens = { dimension: "input_tokens" };
    for (const bad of [
      0,
      "0",
      null,
      {},
      { ...tokens, ...unknown, value: "0" },
      { ...tokens, ...missing, value: 0 },
      { ...tokens, ...known(0) },
      { ...tokens, ...known("01") },
      { ...tokens, ...known("-1") },
      { ...tokens, state: "unknown", evidence: [] },
    ]) {
      expect(valid(QuantitySchema, bad), JSON.stringify(bad)).toBe(false);
    }
    for (const good of [
      { ...tokens, ...unknown },
      { ...tokens, ...missing },
      { ...tokens, ...known("0") },
      { ...tokens, ...known("123456789012345678901234567890") },
    ]) {
      expect(valid(QuantitySchema, good), JSON.stringify(good)).toBe(true);
    }
    const usage = modelCallUsage();
    expect(valid(UsageRecordSchema, usage)).toBe(true);
    expect(valid(UsageRecordSchema, { ...usage, input: { ...usage.input, total: 0 } })).toBe(false);
    expect(
      valid(UsageRecordSchema, {
        ...usage,
        input: { ...usage.input, cacheRead: { ...unknown, value: "0" } },
      }),
    ).toBe(false);
  }, 30_000);
});

describe("exact quantities typed by T3 dimension (AC2; D-T3-4)", () => {
  it("the dimension set is T3 §3.4's, one unit each, and the schema's enum is the same set", () => {
    const dims = Object.keys(RESOURCE_DIMENSIONS);
    expect(
      new Set(
        (ResourceDimensionSchema as unknown as { anyOf: { const: string }[] }).anyOf.map(
          (m) => m.const,
        ),
      ),
    ).toEqual(new Set(dims));
    for (const d of [
      "model_calls",
      "tool_calls",
      "steps",
      "spawns",
      "approval_requests",
      "input_tokens",
      "output_tokens",
      "total_tokens",
      "money",
      "sandbox_instance_ms",
      "cpu_ms",
      "ingress_bytes",
      "egress_bytes",
      "network_requests",
      "ledger_events",
      "metadata_bytes",
      "content_bytes",
      "retained_storage_bytes",
      "live_sandboxes",
      "live_child_slots",
      "live_model_slots",
      "depth",
      "wall_ms",
    ]) {
      expect(dims, d).toContain(d);
    }
    for (const unit of Object.values(RESOURCE_DIMENSIONS)) {
      expect(unit).toMatch(/^[a-z][a-z-]*$/);
    }
    expect(Object.isFrozen(RESOURCE_DIMENSIONS)).toBe(true);
  });

  it("types: adding or comparing quantities of different dimensions, or money of different currencies, does not type-check", () => {
    const add = ((a) => a) as QuantityBinary;
    const compare = (() => "unknown") as QuantityComparison;
    const addMoney = ((a) => a) as MoneyBinary;
    const input = {
      dimension: "input_tokens",
      ...known("10"),
    } as unknown as QuantityOf<"input_tokens">;
    const output = {
      dimension: "output_tokens",
      ...known("4"),
    } as unknown as QuantityOf<"output_tokens">;
    const usd = {
      currency: "USD",
      amount: { coefficient: "125", scale: 2 },
    } as unknown as MoneyIn<"USD">;
    const eur = {
      currency: "EUR",
      amount: { coefficient: "1", scale: 0 },
    } as unknown as MoneyIn<"EUR">;
    expectTypeOf(add(input, input)).toEqualTypeOf<QuantityOf<"input_tokens">>();
    expect(compare(output, output)).toBe("unknown");
    expect(addMoney(usd, usd)).toBe(usd);
    // @ts-expect-error input tokens and output tokens are different dimensions
    add(input, output);
    // @ts-expect-error a comparison across dimensions does not type-check either
    compare(input, output);
    // @ts-expect-error dollars and euros are never summed
    addMoney(usd, eur);
    const moneyQuantity = {
      dimension: "money",
      state: "known",
      value: usd,
      basis: "derived",
      evidence: [],
    } as const;
    // @ts-expect-error a token quantity cannot hold money
    const wrong: QuantityOf<"input_tokens"> = moneyQuantity;
    expect(wrong).toBeDefined();
    expectTypeOf<
      Extract<QuantityOf<"money">, { readonly state: "known" }>["value"]
    >().toEqualTypeOf<Money>();
    expectTypeOf<
      Extract<QuantityOf<"steps">, { readonly state: "known" }>["value"]
    >().toEqualTypeOf<string>();
  });

  it("the record carries its dimension: a count dimension holds a UInt, money a Money, and an unknown dimension refuses", () => {
    const usd = { currency: "USD", amount: { coefficient: "-125", scale: 2 } };
    expect(valid(QuantitySchema, { dimension: "money", ...known(usd) })).toBe(true);
    expect(valid(QuantitySchema, { dimension: "money", ...known("125") })).toBe(false);
    expect(valid(QuantitySchema, { dimension: "steps", ...known(usd) })).toBe(false);
    expect(valid(QuantitySchema, { dimension: "tokens", ...known("1") })).toBe(false);
    expect(valid(QuantitySchema, known("1"))).toBe(false);
    expect((QuantitySchema as { $id?: string }).$id).toBe("heniochos/accounting/quantity@1");
    expect((schemaSources as Record<string, unknown>).Quantity).toBe(QuantitySchema);
  });

  it("Decimal and Money are exact: bounded digits and scale, no float, exponent, leading zero or negative zero", () => {
    for (const c of ["0", "7", "-7", "1".repeat(128), `-${"9".repeat(128)}`]) {
      expect(valid(DecimalSchema, { coefficient: c, scale: 18 }), c).toBe(true);
    }
    for (const c of ["-0", "01", "1.5", "1e3", "", " 1", "1".repeat(129), "NaN", "Infinity"]) {
      expect(valid(DecimalSchema, { coefficient: c, scale: 0 }), c).toBe(false);
    }
    for (const scale of [-1, 19, 1.5]) {
      expect(valid(DecimalSchema, { coefficient: "1", scale }), String(scale)).toBe(false);
    }
    expect(valid(DecimalSchema, { coefficient: 1, scale: 0 })).toBe(false);
    expect(valid(MoneySchema, { currency: "USD", amount: { coefficient: "1", scale: 2 } })).toBe(
      true,
    );
    for (const currency of ["usd", "US", "USDT", ""]) {
      expect(
        valid(MoneySchema, { currency, amount: { coefficient: "1", scale: 2 } }),
        currency,
      ).toBe(false);
    }
  });
});

const vector = (o: Record<string, bigint>) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.toString()]));
const sum = (...vs: Record<string, string>[]) => {
  const out: Record<string, bigint> = {};
  for (const v of vs) {
    for (const [k, n] of Object.entries(v)) {
      out[k] = (out[k] ?? 0n) + BigInt(n);
    }
  }
  return out;
};
const funding = (id: string, reserved: Record<string, bigint>, revision: number) => ({
  account: account(id),
  revision,
  allocation: vector({ model_calls: 10n, "money:USD": 500n }),
  committed: vector({}),
  reserved: vector(reserved),
  closureReserve: vector({ ledger_events: 40n }),
  observedOverrun: vector({}),
  state: "active",
  cursors: [
    { stream: { kind: "run", ref: runRef }, head: { kind: "committed", seq: 3, hash: H("3") } },
  ],
});

describe("charge identity, the reservation transfer and held exposure (AC3)", () => {
  const original = { charge: account("charge-1") as unknown as ChargeRef, minted: eventRef };
  const direct = {
    charge: original,
    account: account("child"),
    amount: vector({ model_calls: 1n, "money:USD": 30n }),
    posted: recordRef,
    via: { kind: "direct" },
  };
  const transferred = {
    ...direct,
    via: { kind: "transfer", reservation: "res-1", from: account("parent") },
  };

  it("a charge funded through a transfer carries its one original identity, and no record has a slot for another", () => {
    expect(valid(ChargePostingSchema, direct)).toBe(true);
    expect(valid(ChargePostingSchema, transferred)).toBe(true);
    expect(transferred.charge).toEqual(direct.charge);
    expect(
      valid(ChargePostingSchema, {
        ...transferred,
        via: { ...transferred.via, charge: account("charge-2") },
      }),
    ).toBe(false);
    expect(
      valid(ChargePostingSchema, { ...transferred, originalCharge: account("charge-2") }),
    ).toBe(false);
    type Slots<T> = {
      [K in keyof T]-?: NonNullable<T[K]> extends ChargeIdentity | ChargeRef ? K : never;
    }[keyof T];
    expectTypeOf<Slots<ChargePosting>>().toEqualTypeOf<"charge">();
    expectTypeOf<Slots<Extract<ChargePosting["via"], { readonly kind: "transfer" }>>>().toBeNever();
  });

  it("a reservation-transfer fixture conserves the reserved total and moves the same reservation", () => {
    const transfer = {
      from: account("parent"),
      to: account("child"),
      reservation: "res-1",
      amount: vector({ model_calls: 4n, "money:USD": 200n }),
      target: runRef,
      binding: H("9"),
      expectedRevision: 7,
    };
    const before = [
      funding("parent", { model_calls: 6n, "money:USD": 300n }, 7),
      funding("child", {}, 0),
    ];
    const after = [
      funding("parent", { model_calls: 2n, "money:USD": 100n }, 8),
      funding("child", { model_calls: 4n, "money:USD": 200n }, 1),
    ];
    expect(valid(ReservationTransferSchema, transfer)).toBe(true);
    for (const f of [...before, ...after]) {
      expect(valid(FundingStateSchema, f)).toBe(true);
    }
    expect(sum(...before.map((f) => f.reserved))).toEqual(sum(...after.map((f) => f.reserved)));
    expect(sum(after[1]!.reserved)).toEqual(sum(before[1]!.reserved, transfer.amount));
    expect(valid(ReservationTransferSchema, { ...transfer, reservation: undefined })).toBe(false);
    expect(valid(ReservationTransferSchema, { ...transfer, amount: { model_calls: 4 } })).toBe(
      false,
    );
    expect(valid(ReservationTransferSchema, { ...transfer, amount: { tokens: "4" } })).toBe(false);
    expect(valid(ReservationTransferSchema, { ...transfer, amount: { "money:usd": "4" } })).toBe(
      false,
    );
  });

  it("the cursor and its delta are one record: neither advances alone", () => {
    const cursor = (seq: number) => ({
      stream: { kind: "run", ref: runRef },
      head: { kind: "committed", seq, hash: H(String(seq)) },
    });
    const advance = {
      account: account("child"),
      expectedRevision: 1,
      from: cursor(3),
      through: cursor(5),
      suffix: [
        { ...recordRef, seq: 4 },
        { ...recordRef, seq: 5 },
      ],
      consumed: vector({ model_calls: 1n }),
      overrun: vector({}),
    };
    expect(valid(AccountingAdvanceSchema, advance)).toBe(true);
    for (const k of ["from", "through", "consumed", "overrun", "expectedRevision"] as const) {
      const { [k]: _gone, ...rest } = advance;
      expect(valid(AccountingAdvanceSchema, rest), k).toBe(false);
    }
    expect(valid(AccountingAdvanceSchema, { ...advance, suffix: [] })).toBe(false);
  });

  it("a held-exposure and all-in-flight fixture validates, and its bound is every exposure plus its terms", () => {
    const hold = (reservation: string, n: bigint, cause: string) => ({
      account: account("root"),
      reservation,
      amount: vector({ "money:USD": n }),
      cause,
      evidence: [recordRef],
    });
    const exposures = [
      hold("res-1", 120n, "dispatched"),
      hold("res-2", 80n, "outcome-unknown"),
      hold("res-3", 15n, "closure"),
    ];
    const bound = {
      account: account("root"),
      exposures,
      tariff: vector({ "money:USD": 40n }),
      retry: vector({ "money:USD": 20n }),
      closure: vector({ ledger_events: 40n }),
      bound: vector({ "money:USD": 275n, ledger_events: 40n }),
    };
    for (const e of exposures) {
      expect(valid(HeldExposureSchema, e)).toBe(true);
    }
    expect(valid(InFlightBoundSchema, bound)).toBe(true);
    expect(
      sum(...exposures.map((e) => e.amount), bound.tariff, bound.retry, bound.closure),
    ).toEqual(sum(bound.bound));
    expect(valid(HeldExposureSchema, { ...exposures[0], cause: "estimated" })).toBe(false);
    expect(valid(InFlightBoundSchema, { ...bound, bound: undefined })).toBe(false);
    expect(valid(AccountVectorSchema, { "money:USD": "1.5" })).toBe(false);
  });
});

/** A native model call observed at the provider, attributed to its attempt's original charge. */
function modelCallUsage() {
  const tokens = (n: string) => known(n);
  return {
    schema: { id: "heniochos/usage@1", digest: H("a") },
    observationId: recordRef,
    channel: "provider",
    source: { observer: "model-1", participantClass: "native" },
    scope: { kind: "call", id: "call-1", epoch: tokens("1") },
    accumulation: "final",
    coverage: { complete: true, missing: [] },
    input: {
      total: tokens("1200"),
      uncached: tokens("200"),
      cacheRead: tokens("1000"),
      cacheWrite: tokens("0"),
      writesByTTL: [{ ttl: "5m", tokens: tokens("0") }],
    },
    output: { total: tokens("300"), reasoning: tokens("120"), text: unknown, other: missing },
    modalities: [],
    iterations: [],
    modifiers: immutableRef,
    attribution: {
      kind: "attempt",
      originalCharge: account("charge-1"),
      attempt: { run: runRef, call: 1, attempt: 1 },
      purpose: "main",
    },
    posting: "same-charge-only",
  };
}

describe("one UsageRecord, Mediation's three values, and Cell (AC4; REQ-DX-157)", () => {
  it("a model-call fixture and a hosted-participant fixture are the one record type", () => {
    const call = modelCallUsage();
    const hosted = {
      ...call,
      channel: "participant",
      source: { observer: "hosting-1", transport: "egress-1", participantClass: "hosted" },
      scope: { kind: "session", id: "session-9", epoch: missing },
      accumulation: "cumulative",
      coverage: {
        complete: false,
        through: { epoch: "3", sequence: "41" },
        missing: ["output.reasoning"],
      },
      attribution: {
        kind: "aggregate",
        coverageGroup: { scope, id: "group-1" },
        boundRuns: [runRef],
        candidateCharges: [],
        purposes: { kind: "unknown" },
        reconciliation: "unmatched",
      },
      posting: "evidence-only",
    };
    expect(valid(UsageRecordSchema, call)).toBe(true);
    expect(valid(UsageRecordSchema, hosted)).toBe(true);
    // An aggregate total never posts to a charge, and an attempt observation never posts as evidence only.
    expect(valid(UsageRecordSchema, { ...hosted, posting: "same-charge-only" })).toBe(false);
    expect(valid(UsageRecordSchema, { ...call, posting: "evidence-only" })).toBe(false);
    expect(
      valid(UsageRecordSchema, {
        ...call,
        attribution: { ...call.attribution, purpose: "review" },
      }),
    ).toBe(false);
    expect((UsageRecordSchema as { $id?: string }).$id).toBe("heniochos/usage@1");
  });

  it("UsageRecord is exported by exactly one entry point, and no other usage record type exists", () => {
    const owners = reports().filter((f) => "UsageRecord" in report(f).exports);
    expect(owners).toEqual(["model.api.json"]);
    for (const f of reports()) {
      for (const name of Object.keys(report(f).exports)) {
        expect(
          name === "UsageRecord" || !/Usage(?:Record|Observation)/.test(name),
          `${f} ${name}`,
        ).toBe(true);
      }
    }
  });

  it("Mediation has exactly the three values XR-04 ruled", () => {
    expectTypeOf<Mediation>().toEqualTypeOf<"mediated" | "reported" | "reconstructed">();
    for (const v of ["mediated", "reported", "reconstructed"]) {
      expect(valid(MediationSchema, v)).toBe(true);
    }
    for (const v of ["inferred", "observed", "", 0]) {
      expect(valid(MediationSchema, v), String(v)).toBe(false);
    }
  });

  it("Cell names only the experiment cell: the glossary's term, and no entry point exports any other Cell", () => {
    const cell = glossary.terms.find((t) => t.term === "cell");
    expect(cell?.definition).toMatch(/experiment's factor space/);
    const experiment = report("index.api.json").exports.ExperimentCell?.signature.join("\n");
    expect(experiment).toBeDefined();
    for (const f of reports()) {
      const c = report(f).exports.Cell;
      if (c) {
        expect(c.signature.join("\n").replace(/^type Cell\b/, "type ExperimentCell"), f).toBe(
          experiment,
        );
      }
    }
  });
});

describe("the closure profile's protected work account (D-T9-6)", () => {
  it("protected.work is an AccountRef, required in the same profile schema", () => {
    expectTypeOf<ClosureProfile["protected"]["work"]>().toMatchTypeOf<{
      readonly scope: unknown;
      readonly id: string;
    }>();
    const props = ClosureProfileSchema as unknown as {
      $id: string;
      properties: {
        protected: { required: string[]; properties: { work: { properties: object } } };
      };
    };
    expect(props.$id).toBe("heniochos/closure-profile@1");
    expect(props.properties.protected.required).toContain("work");
    expect(Object.keys(props.properties.protected.properties.work.properties)).toEqual([
      "scope",
      "id",
    ]);
  });
});
