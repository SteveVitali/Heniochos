// AC1 (REQ-ARCH-107; SD-027; ADR-034): the ledger-event envelope reserves `resource`,
// `provenance` and `profile`; an attribute the producer omits is stored as `unknown`, and no
// absent attribute is ever written as zero (no attribute admits a bare number at all).
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  type EventEnvelope,
  type JsonSchema,
  RESERVED_ATTRIBUTES,
  type ReservedAttributes,
  check,
  reserveAttributes,
  validator,
} from "../src/index.js";
import { EventEnvelopeSchema, ReservedAttributesSchema } from "../src/sources/envelope.js";
import { H, immutableRef, prng, recordRef, runRef } from "./support/values.js";

const valid = (schema: object, value: unknown) =>
  check(schema, JSON.parse(JSON.stringify(value))).ok;
const measuredZero = {
  dimension: "model_calls",
  state: "known",
  value: "0",
  basis: "measured",
  evidence: [recordRef],
};
const known: ReservedAttributes = {
  resource: {
    quantities: {
      model_calls: measuredZero as never,
      input_tokens: {
        dimension: "input_tokens",
        state: "missing",
        reason: "not_reported",
        evidence: [],
      } as never,
    },
  },
  provenance: { sources: [recordRef as never] },
  profile: { ref: immutableRef as never },
};

/** A fixture event whose producer supplied only `given` of the reserved attributes. */
const event = (given: Partial<ReservedAttributes>) => ({
  schema: { id: "heniochos/turn-opened@1", digest: H("1") },
  kind: "ledger.turn.opened",
  stream: { kind: "run", ref: runRef },
  seq: 4,
  previous: H("2"),
  hash: H("3"),
  commit: "commit-1",
  at: "2026-11-12T14:50:11Z",
  producer: { part: "kernel", instance: "kernel-1", version: "0.1.0" },
  scope: { conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b", turn: 1 },
  causes: [],
  // X1's mediation evidence (D-T5-5; ADR-057): who observed the fact, how, and per rule which boundary could stop it.
  evidence: {
    origin: "mediated",
    detectedBy: "native",
    placement: "host",
    coverage: [],
    completeness: "complete",
    missing: [],
  },
  attrs: reserveAttributes(given),
  payload: { trigger: "input" },
});

describe("the envelope's reserved attributes (REQ-ARCH-107)", () => {
  it("the stored envelope requires exactly resource, provenance and profile, in that order", () => {
    const attrs = EventEnvelopeSchema.properties.attrs as unknown as {
      required: string[];
      properties: object;
    };
    expect(attrs.required).toEqual([...RESERVED_ATTRIBUTES]);
    expect(Object.keys(attrs.properties)).toEqual(["resource", "provenance", "profile"]);
    expect(
      valid(EventEnvelopeSchema, {
        ...event({}),
        attrs: { resource: "unknown", provenance: "unknown" },
      }),
    ).toBe(false);
  });

  it("a fixture event omitting an attribute validates, with that attribute recorded as unknown", () => {
    for (const omitted of RESERVED_ATTRIBUTES) {
      const given = Object.fromEntries(
        Object.entries(known).filter(([k]) => k !== omitted),
      ) as Partial<ReservedAttributes>;
      const e = event(given);
      expect(e.attrs[omitted]).toBe("unknown");
      expect(valid(EventEnvelopeSchema, e), omitted).toBe(true);
    }
    expect(event({}).attrs).toEqual({
      resource: "unknown",
      provenance: "unknown",
      profile: "unknown",
    });
    expect(valid(EventEnvelopeSchema, event({}))).toBe(true);
    expect(valid(EventEnvelopeSchema, event(known))).toBe(true);
    expect(valid(EventEnvelopeSchema, event({ profile: "not-applicable" }))).toBe(true);
  });

  it("fails when an absent numeric attribute is written as zero, or as any number or empty value", () => {
    const zeroes = [
      0,
      "0",
      "",
      null,
      {},
      { quantities: {} },
      { quantities: { tokens: 0 } },
      { quantities: { tokens: "0" } },
      { quantities: { tokens: { state: "known", value: 0, basis: "measured", evidence: [] } } },
      {
        quantities: {
          tokens: {
            dimension: "input_tokens",
            state: "known",
            value: 0,
            basis: "measured",
            evidence: [],
          },
        },
      },
      {
        quantities: {
          tokens: {
            dimension: "input_tokens",
            state: "unknown",
            reason: "suspect_zero",
            evidence: [],
            value: "0",
          },
        },
      },
    ];
    for (const resource of zeroes) {
      expect(
        valid(ReservedAttributesSchema, { ...known, resource }),
        JSON.stringify(resource),
      ).toBe(false);
    }
    for (const provenance of [0, "", null, { sources: [] }]) {
      expect(
        valid(ReservedAttributesSchema, { ...known, provenance }),
        JSON.stringify(provenance),
      ).toBe(false);
    }
    for (const profile of [0, "", null, {}]) {
      expect(valid(ReservedAttributesSchema, { ...known, profile }), JSON.stringify(profile)).toBe(
        false,
      );
    }
    // A measured zero is a known value, stated with its basis and evidence: not an absence.
    expect(
      valid(ReservedAttributesSchema, {
        ...known,
        resource: { quantities: { model_calls: measuredZero } },
      }),
    ).toBe(true);
  }, 30_000);

  it("never writes an omitted attribute as anything but unknown, and keeps given ones (seeded property, 300 drafts)", () => {
    const rand = prng(0x107);
    const attributes = validator(ReservedAttributesSchema as unknown as JsonSchema);
    const choices: Record<string, unknown[]> = {
      resource: [known.resource, "not-applicable"],
      provenance: [known.provenance, "not-applicable"],
      profile: [known.profile, "not-applicable"],
    };
    for (let i = 0; i < 300; i++) {
      const given: Record<string, unknown> = {};
      for (const a of RESERVED_ATTRIBUTES) {
        if (rand() < 0.5) {
          given[a] = (choices[a] as unknown[])[Math.floor(rand() * 2)];
        }
      }
      const out = reserveAttributes(given as Partial<ReservedAttributes>);
      for (const a of RESERVED_ATTRIBUTES) {
        expect(out[a]).toEqual(a in given ? given[a] : "unknown");
        if (!(a in given)) {
          expect([0, "0", "", null, "not-applicable"]).not.toContainEqual(out[a]);
        }
      }
      expect(attributes(JSON.parse(JSON.stringify(out))).ok).toBe(true);
    }
  });

  it("types: the envelope's attrs are the reserved attributes, and a number is no attribute value", () => {
    expectTypeOf<EventEnvelope["attrs"]>().toEqualTypeOf<ReservedAttributes>();
    expectTypeOf(reserveAttributes()).toEqualTypeOf<ReservedAttributes>();
    // @ts-expect-error: an absent resource is "unknown", never 0
    const zero: ReservedAttributes = { resource: 0, provenance: "unknown", profile: "unknown" };
    expect(zero).toBeDefined();
  });
});
