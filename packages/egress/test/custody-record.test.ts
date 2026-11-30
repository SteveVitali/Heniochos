import "./no-network.js";
// T94e (D-T32-5; T94a's deliverable 4, moved; ADR-304): `bind` given the run's custody report records
// `secrets.bindings.bound` revision 2, with one binding or none; without the report it records
// revision 1 and refuses an empty list exactly as before. A report missing a member is refused before
// anything is resolved or recorded. The census reads both revisions.
import { readFileSync } from "node:fs";
import {
  type ContentRef,
  type JsonSchema,
  type Refusal,
  type Result,
  digest,
  err,
  normalizeSchema,
  ok,
  refusal,
  validator,
} from "@heniochos/contracts";
import type { RunCustodyReport } from "@heniochos/contracts/compute";
import type { EventDraft } from "@heniochos/contracts/run";
import {
  SECRET_BINDINGS_REVISION,
  SECRET_EVENT_SCHEMAS,
  compileBindings,
  connectBroker,
  credentialCensus,
  serveBroker,
} from "@heniochos/egress";
import { afterEach, describe, expect, it } from "vitest";
import { NAME, SECRET, grant } from "./secret-cases.js";
import {
  channelPair,
  httpRoute,
  keyed,
  onTeardown,
  policy,
  standInCustody,
  teardown,
} from "./support.js";

afterEach(teardown);
const KIND = "secrets.bindings.bound";
const schemaOf = (id: string) =>
  JSON.parse(
    readFileSync(
      new URL(
        `../../contracts/schemas/${id.replace(/^heniochos\//u, "").replace(/@(\d+)$/u, ".$1")}.json`,
        import.meta.url,
      ),
      "utf8",
    ),
  ) as JsonSchema;
const check = (id: string) =>
  ((n) => (n.ok ? validator(n.value) : () => ({ ok: false })))(normalizeSchema(schemaOf(id)));
const ref = (v: unknown): ContentRef =>
  ({
    origin: { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 0 },
    erasureScope: "conversation:c-1",
    epoch: 0,
    digest: (digest(v as never) as { value: string }).value.replace("sha256:", "hmac-sha256:"),
    digestDomain: "keyed-content@1",
    byteLength: 16,
  }) as unknown as ContentRef;
/** The report keystore's `custody()` gives over a sidecar: two unobserved roots and an unverified backup. */
export const REPORT: RunCustodyReport = {
  placement: "sidecar",
  providers: { kek: "kek-file", "scope-key": "kek-file", secret: "kek-file", master: "kek-file" },
  escrow: "no-escrow",
  epoch: 1,
  roots: [
    {
      root: "/tmp/heniochos-test/keystore",
      purpose: "keystore",
      backup: { excluded: true, exclusion: { kind: "unobserved" } },
    },
    {
      root: "/tmp/heniochos-test/custody",
      purpose: "custody",
      backup: { excluded: true, exclusion: { kind: "unobserved" } },
    },
  ],
  ledgerBackup: { kind: "unverified" },
};
/** A broker in this process whose custody holds the test secret, its client given `custody` when set. */
async function world(custody?: () => Promise<Result<RunCustodyReport, Refusal>>) {
  const [child, parent] = channelPair();
  const frames: string[] = [];
  const send = parent.send.bind(parent);
  parent.send = (m: unknown, cb?: (e: Error | null) => void) => (
    frames.push(JSON.stringify(m)),
    send(m, cb)
  );
  const server = serveBroker(child, {
    network: { resolve: async () => [], connect: () => Promise.reject(new Error("no dial")) },
    trust: [],
    secrets: standInCustody({ [NAME]: SECRET }),
  } as never);
  const drafts: EventDraft[] = [];
  const asks: string[] = [];
  const r = await connectBroker(
    parent,
    {},
    {
      append: async (d) => void drafts.push(...d),
      keyed: async (t) => keyed(t),
      content: async (v) => ref(v),
      ...(custody ? { custody: async () => (asks.push("custody"), custody()) } : {}),
    },
  );
  if (!r.ok) {
    throw new Error(r.error.reason);
  }
  const handle = r.value;
  onTeardown(() => (handle.close(), server.close()));
  const compiled = compileBindings(
    [grant()],
    policy({
      placement: "pl-1",
      routes: [httpRoute("svc", "https://api.example.com", { credential: { slot: "x-api-key" } })],
    }),
  );
  if (!compiled.ok) {
    throw new Error(compiled.error.reason);
  }
  const bound = () =>
    drafts
      .filter((d) => d.kind === KIND)
      .map((d) => ({ schema: d.schema, body: JSON.parse(JSON.stringify(d.payload)) as object }));
  return { handle, bindings: compiled.value.bindings, bound, frames, asks };
}
const code = (r: { ok: boolean; error?: { code?: string } }) => (r.ok ? "ok" : r.error?.code);

describe("secrets.bindings.bound revision 2 (D-T32-5; ADR-304)", () => {
  it("names its committed revision-2 schema by id and digest, beside the revision-1 table", () => {
    const committed = schemaOf(SECRET_BINDINGS_REVISION.id);
    expect([
      (committed as { $id: string }).$id,
      (digest(committed) as { value: string }).value,
    ]).toEqual([SECRET_BINDINGS_REVISION.id, SECRET_BINDINGS_REVISION.digest]);
    expect(SECRET_EVENT_SCHEMAS[KIND].id).toBe("heniochos/secrets-bindings-bound@1");
  });

  it("records revision 2 with one binding and the report, valid against its schema, with no value", async () => {
    const w = await world(async () => ok(REPORT));
    expect(code(await w.handle.bind(w.bindings))).toBe("ok");
    const [one] = w.bound();
    expect(one?.schema).toEqual(SECRET_BINDINGS_REVISION);
    expect(check(SECRET_BINDINGS_REVISION.id)(one?.body).ok).toBe(true);
    expect((one?.body as { custody: unknown }).custody).toEqual(REPORT);
    expect((one?.body as { bindings: unknown[] }).bindings).toHaveLength(1);
    expect(JSON.stringify(one?.body).includes(SECRET)).toBe(false);
  });

  it("records revision 2 with an empty list and the same report", async () => {
    const w = await world(async () => ok(REPORT));
    expect(code(await w.handle.bind([]))).toBe("ok");
    const [none] = w.bound();
    expect(none?.schema).toEqual(SECRET_BINDINGS_REVISION);
    expect(none?.body).toEqual({ bindings: [], custody: REPORT });
    expect(check(SECRET_BINDINGS_REVISION.id)(none?.body).ok).toBe(true);
  });

  it("without the report, records revision 1 as before and still refuses an empty list", async () => {
    const w = await world();
    expect(code(await w.handle.bind([]))).toBe("bounds_exceeded");
    expect(code(await w.handle.bind(w.bindings))).toBe("ok");
    const [one] = w.bound();
    expect(one?.schema).toEqual(SECRET_EVENT_SCHEMAS[KIND]);
    expect(check(SECRET_EVENT_SCHEMAS[KIND].id)(one?.body).ok).toBe(true);
    expect(Object.hasOwn(one?.body ?? {}, "custody")).toBe(false);
  });

  it("refuses a report missing a member, an overlong root, or custody's own refusal, before any resolve or record", async () => {
    const { escrow: _escrow, ...missing } = REPORT;
    const long = {
      ...REPORT,
      roots: [{ ...REPORT.roots[0], root: `/${"r".repeat(512)}` }],
    } as RunCustodyReport;
    for (const [report, want] of [
      [async () => ok(missing as never), "custody_report_invalid"],
      [async () => ok(long), "custody_report_invalid"],
      [async () => err(refusal("custody_unavailable", "custody is gone")), "custody_unavailable"],
    ] as const) {
      const w = await world(report);
      expect(code(await w.handle.bind(w.bindings))).toBe(want);
      expect([w.bound().length, w.frames.some((f) => f.includes('"bind"'))]).toEqual([0, false]);
      expect(w.asks).toEqual(["custody"]);
    }
  });

  it("is read by the census under both revisions: nothing for a granted binding, one finding with the record withheld", () => {
    const binding = { id: "b-1", grant: "grant-1" };
    const decided = [{ seq: 4, binding: "b-1" }];
    const grants = [{ id: "grant-1", kind: "secret.use" }];
    for (const bound of [
      { bindings: [binding] },
      { bindings: [binding], custody: REPORT },
    ] as never[]) {
      expect(credentialCensus({ grants, bound: [bound], decided: decided as never })).toEqual([]);
    }
    expect(credentialCensus({ grants, bound: [], decided: decided as never })).toHaveLength(1);
  });
});
