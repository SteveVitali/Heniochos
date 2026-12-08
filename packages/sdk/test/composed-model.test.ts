import "./no-network.js";
// T94d AC5 (deliverable 5; D-T44-8; REQ-DX-110 as a part; ADR-302): the model client's per-run ports
// and the call recorder on the composed run, over the scope's SQLite store and T94b's model route on
// `replayExchanges` with fake credentials. `identify` names the committed request record as each
// terminal's usage observation and the guard's reservation as its charge and enforcement, learned
// through observe-only wraps of the run's ledger and meter; the request body is stored and resolves
// byte for byte; the records are valid against their committed schemas.
import { readFileSync } from "node:fs";
import {
  type EventEnvelope,
  type JsonSchema,
  type RunRef,
  normalizeSchema,
  validator,
} from "@heniochos/contracts";
import { readRequest } from "@heniochos/context";
import { attemptId } from "@heniochos/kernel";
import { describe, expect, it } from "vitest";
import {
  type Composed,
  MODEL,
  composed,
  install,
  ofKind,
  runScripted,
} from "./composed-support.js";
import { referenceCodingDefinition } from "@heniochos/sdk";

const kinds = referenceCodingDefinition({ model: MODEL }).plan.components.map(
  (c) => c.declaration.kind,
);
/** The paths at which `e`'s body fails the committed schema its envelope names; none when valid. */
const failing = (e: EventEnvelope) => {
  const { id } = e.schema as { id: string };
  const at = id.lastIndexOf("@");
  const file = `../../contracts/schemas/${id.slice("heniochos/".length, at)}.${id.slice(at + 1)}.json`;
  const n = normalizeSchema(
    JSON.parse(readFileSync(new URL(file, import.meta.url), "utf8")) as JsonSchema,
  );
  const r = n.ok ? validator(n.value)(JSON.parse(JSON.stringify(e.payload))) : undefined;
  return r?.ok
    ? []
    : ((r?.error ?? []) as unknown as { path: string[] }[]).map((x) => x.path.join("."));
};
const refOf = (e: EventEnvelope) => ({ stream: e.stream, seq: e.seq, hash: e.hash });
/** A stored item's bytes, parsed as JSON when `json`. */
async function read(k: Composed, ref: unknown, json = true): Promise<unknown> {
  const store = k.c.store();
  const c = store.ok ? await store.value.ledger.reader.content(ref as never) : undefined;
  const bytes = c && "bytes" in c ? (c.bytes as Uint8Array) : undefined;
  return json && bytes ? (JSON.parse(new TextDecoder().decode(bytes)) as unknown) : bytes;
}
async function world(label: string) {
  const k = await composed(label);
  install(k.w, kinds);
  return k;
}

describe("the model client's per-run ports and the call recorder (AC5)", () => {
  it("commits each request record before its request, names it and the reservation on every terminal, and stores the body", async () => {
    const k = await world("model-ports");
    let run: RunRef | undefined;
    const before: number[] = [];
    // At each request: how many request records of the run are committed already.
    k.before = async () => {
      const store = k.c.store();
      let n = 0;
      if (store.ok && run) {
        for await (const e of store.value.ledger.reader.events(run)) {
          n += e.kind === "model.call.requested" ? 1 : 0;
        }
      }
      before.push(n);
    };
    const r = await runScripted(k, 71, [], {
      edit: (q, d) => ((run = q.run), [q, d]),
    });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const events = r.events ?? [];
    const requested = ofKind(events, "model.call.requested");
    const completed = ofKind(events, "model.call.completed");
    expect(requested).toHaveLength(1);
    expect(before).toEqual([1]);
    // The terminal's usage observes the committed request record; its charge and enforcement are the guard's reservation.
    const p = completed[0]?.payload as {
      usage: unknown;
      cost: unknown;
      call: number;
      attempt: number;
    };
    const usage = (await read(k, p.usage)) as { observationId?: unknown };
    const cost = (await read(k, p.cost)) as {
      enforcementRef?: { stream?: unknown };
      attribution?: { originalCharge?: { id?: string } };
    };
    expect(usage.observationId).toEqual(refOf(requested[0] as EventEnvelope));
    const reservation = attemptId(run as RunRef, p.call, p.attempt);
    expect(JSON.stringify(usage)).toMatch(
      new RegExp(`"id":"guard~[0-9a-f]{16}~${reservation}"`, "u"),
    );
    // The enforcement: the reservation's accepted record, on the run's accounting control stream.
    expect(cost.enforcementRef?.stream).toMatchObject({
      kind: "control",
      ref: { domain: "accounting" },
    });
    expect(cost.attribution?.originalCharge?.id).toMatch(
      new RegExp(`^guard~[0-9a-f]{16}~${reservation}$`, "u"),
    );
    // The body sent resolves byte for byte from the call's flow fact, the last before its record, and the
    // record names the chunk manifest `readRequest` reads back (T94n.6; ADR-355). The call went brokered.
    const record = requested[0] as EventEnvelope;
    const q = record.payload as { credentialMode: string };
    const store = k.c.store();
    const reader = store.ok ? store.value.ledger.reader : undefined;
    const fact = events.findLast((e) => e.kind === "flow.context.bound" && e.seq < record.seq);
    const sent = (fact?.payload as { derived: { content: unknown } } | undefined)?.derived.content;
    const body = sent ? await reader?.request(sent as never) : undefined;
    expect(body?.ok && body.value).toEqual(k.bodies[0]);
    expect(reader && (await readRequest(reader, record))).toMatchObject({ ok: true });
    expect(q.credentialMode).toBe("brokered");
    // The terminal and the request record are valid against their schemas, the request's `adapter.kind`
    // included: model-aisdk's kind is renamed to REQ-DX-132's grammar (T94n.6; D-T44-8's last clause).
    expect(completed.map(failing)).toEqual([[]]);
    expect(requested.map(failing)).toEqual([[]]);
  });

  it("fails the observation case with an identify that names another record", async () => {
    const k = await world("model-identify-mutant");
    const r = await runScripted(k, 72, [], {
      edit: (q, d) => [
        q,
        {
          ...d,
          composition: {
            ...d.composition,
            model: (m) =>
              d.composition.model({
                ...m,
                identify: (req) => {
                  const id = m.identify(req);
                  return { ...id, observation: { ...id.observation, seq: 1 } as never };
                },
              }),
          },
        },
      ],
    });
    const requested = ofKind(r.events ?? [], "model.call.requested")[0] as EventEnvelope;
    const usage = (await read(
      k,
      (ofKind(r.events ?? [], "model.call.completed")[0]?.payload as { usage: unknown }).usage,
    )) as { observationId?: unknown };
    expect(usage.observationId).not.toEqual(refOf(requested));
  });

  it("refuses a digest+artifact call content_missing with the content port unbound, sending nothing", async () => {
    const k = await world("model-content-unbound");
    const r = await runScripted(k, 73, [], {
      edit: (q, d) => [
        q,
        {
          ...d,
          composition: {
            ...d.composition,
            model: (m) => {
              const { content: _unbound, ...rest } = m;
              return d.composition.model(rest);
            },
          },
        },
      ],
    });
    expect(k.sent).toEqual([]);
    expect(r.exit?.outcome).toMatchObject({ kind: "failed" });
    expect(ofKind(r.events ?? [], "model.call.requested")).toHaveLength(0);
  });
});
