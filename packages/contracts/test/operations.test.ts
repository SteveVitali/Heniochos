// AC3 (REQ-ARCH-202; SD-031; ADR-050): the operation lookup rule. A durable operation is found before
// mutable terminal state; an accepted request stays accepted; a second request with another digest
// under the same id refuses; disclosure is read separately; an absent record is never definitive.
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { type JsonSchema, normalizeSchema, validator } from "../src/index.js";
import {
  type OperationQuery,
  type OperationResolution,
  type StoredOperation,
  resolveOperation,
} from "../src/run/index.js";
import {
  ControlOutcomeSchema,
  OperationLookupSchema,
  OperationReceiptSchema,
} from "../src/sources/run.js";
import { PACKAGE_DIR, fixture, runNode } from "./support/node.js";
import { H, immutableRef, recordRef, runRef, scope } from "./support/values.js";

const compiled = new Map<object, (value: unknown) => boolean>();
/** One validator per schema over the one engine, reused across rows. */
const valid = (schema: object, value: unknown): boolean => {
  if (!compiled.has(schema)) {
    const n = normalizeSchema(JSON.parse(JSON.stringify(schema)) as JsonSchema);
    if (!n.ok) {
      throw new Error("the schema does not normalise");
    }
    const v = validator(n.value);
    compiled.set(schema, (x) => v(JSON.parse(JSON.stringify(x))).ok);
  }
  return (compiled.get(schema) as (value: unknown) => boolean)(value);
};
const commitment = (c: string) => ({
  domain: "scoped-request@1",
  scope,
  epoch: 0,
  digest: `hmac-sha256:${c.repeat(64)}`,
});
const A = commitment("a");
const B = commitment("b");
const operation = { scope, principal: "principal-1", id: "op-1" };
const reason = { code: "operation/absence_unproved", schema: immutableRef.schema };
const fence = { ...recordRef, seq: 9, hash: H("f") };
const receipt = {
  operation,
  binding: {
    method: "runs.cancel",
    schema: { id: "heniochos/run-cancel@1", digest: H("1") },
    target: { kind: "run", ref: runRef },
    requestDigest: A,
  },
  accepted: recordRef,
  targets: [recordRef],
  result: { cancelling: true },
  replayed: false,
};
const stored = {
  accepted: { kind: "accepted", receipt },
  refused: { kind: "refused", operation, requestDigest: A, reason, definitive: true, fence },
  absent: { kind: "not-found", definitive: false },
  expired: { kind: "receipt-expired", operation, tombstone: fence, mayHaveExecuted: true },
} as unknown as Record<"accepted" | "refused" | "absent" | "expired", StoredOperation>;
const requests = { lookup: undefined, same: A, other: B } as const;
type Row = [
  keyof typeof stored,
  keyof typeof requests,
  boolean,
  "open" | "terminal",
  OperationResolution,
];
const q = (
  request: keyof typeof requests,
  disclosed: boolean,
  subject: "open" | "terminal",
): OperationQuery =>
  requests[request] === undefined
    ? { disclosed, subject }
    : { requestDigest: requests[request] as never, disclosed, subject };

const NOT_VISIBLE = { kind: "not-visible" } as const;
const TABLE: Row[] = [
  // An accepted request stays accepted, whatever the subject's state now: the record is found first.
  ["accepted", "lookup", true, "open", stored.accepted],
  ["accepted", "lookup", true, "terminal", stored.accepted],
  [
    "accepted",
    "same",
    true,
    "terminal",
    { kind: "accepted", receipt: { ...receipt, replayed: true } } as never,
  ],
  ["refused", "same", true, "terminal", stored.refused],
  // A second request with another digest under the same id refuses (operation/payload_conflict).
  ["accepted", "other", true, "open", { kind: "conflict", operation, fence: recordRef } as never],
  [
    "accepted",
    "other",
    true,
    "terminal",
    { kind: "conflict", operation, fence: recordRef } as never,
  ],
  ["refused", "other", true, "open", { kind: "conflict", operation, fence } as never],
  // Disclosure is separate: it hides a record, never rewrites it as refused, absent or new.
  ["accepted", "lookup", false, "open", NOT_VISIBLE],
  ["accepted", "same", false, "terminal", NOT_VISIBLE],
  ["accepted", "other", false, "open", NOT_VISIBLE],
  ["refused", "lookup", false, "open", NOT_VISIBLE],
  ["expired", "lookup", false, "open", NOT_VISIBLE],
  // Absence is never definitive; only a submission with no record reaches the subject's state.
  ["absent", "lookup", true, "open", { kind: "not-found", definitive: false }],
  ["absent", "lookup", false, "terminal", { kind: "not-found", definitive: false }],
  ["absent", "same", true, "open", { kind: "new" }],
  ["absent", "same", false, "terminal", { kind: "subject-terminal" }],
  // Past the receipt horizon the id cannot silently become new.
  ["expired", "lookup", true, "open", stored.expired],
  ["expired", "same", true, "open", stored.expired],
  ["expired", "other", true, "terminal", stored.expired],
];

describe("the operation lookup rule (REQ-ARCH-202)", () => {
  it.each(TABLE)(
    "%s record, %s, disclosed %s, subject %s",
    (record, request, disclosed, subject, expected) => {
      expect(resolveOperation(stored[record], q(request, disclosed, subject))).toEqual(expected);
    },
  );

  it("over every combination, the subject's state matters only when no durable record exists", () => {
    for (const record of Object.keys(stored) as (keyof typeof stored)[]) {
      for (const request of Object.keys(requests) as (keyof typeof requests)[]) {
        for (const disclosed of [true, false]) {
          const open = resolveOperation(stored[record], q(request, disclosed, "open"));
          const terminal = resolveOperation(stored[record], q(request, disclosed, "terminal"));
          if (record === "absent" && request !== "lookup") {
            expect([open.kind, terminal.kind]).toEqual(["new", "subject-terminal"]);
          } else {
            expect(terminal).toEqual(open);
          }
          if (record !== "absent") {
            expect(open.kind).not.toBe("new");
          }
          if (open.kind === "not-found") {
            expect(open.definitive).toBe(false);
          }
        }
      }
    }
  });

  it("is pure: frozen inputs, the same answer each time, nothing touched when run from the build", () => {
    const deep = <T>(o: T): T => {
      if (o && typeof o === "object") {
        for (const v of Object.values(o)) {
          deep(v);
        }
      }
      return o && typeof o === "object" ? Object.freeze(o) : o;
    };
    const before = JSON.stringify(stored.accepted);
    const frozen = deep(structuredClone(stored.accepted));
    const query = deep(q("same", true, "open"));
    expect(resolveOperation(frozen, query)).toEqual(resolveOperation(frozen, query));
    expect(JSON.stringify(frozen)).toBe(before);
    const RUN = pathToFileURL(`${PACKAGE_DIR}dist/run/index.js`).href;
    const r = runNode(
      `const R = await import(${JSON.stringify(RUN)}); const [s, q] = ${JSON.stringify([stored.accepted, q("same", true, "open")])};
       console.log(JSON.stringify({ out: R.resolveOperation(s, q).kind, ...globalThis.__ambient.restore() }));`,
      { preload: fixture("deny-ambient.mjs") },
    );
    expect(r.status, r.stderr).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual({
      out: "accepted",
      touched: [],
      added: [],
      listeners: [],
    });
  });

  it("every lookup answer the rule gives is a valid OperationLookup; absence and refusal keep their fixed members", () => {
    for (const [record, request, disclosed, subject] of TABLE) {
      const r = resolveOperation(stored[record], q(request, disclosed, subject));
      if (!["conflict", "new", "subject-terminal"].includes(r.kind)) {
        expect(valid(OperationLookupSchema, r), r.kind).toBe(true);
      }
    }
    expect(valid(OperationReceiptSchema, receipt)).toBe(true);
    expect(valid(OperationLookupSchema, { kind: "not-found", definitive: true })).toBe(false);
    expect(valid(ControlOutcomeSchema, { ...stored.refused, definitive: false })).toBe(false);
    const { fence: _f, ...unfenced } = stored.refused as { fence: unknown };
    expect(valid(ControlOutcomeSchema, unfenced)).toBe(false);
    expect(valid(OperationLookupSchema, { ...stored.expired, mayHaveExecuted: false })).toBe(false);
  });
});
