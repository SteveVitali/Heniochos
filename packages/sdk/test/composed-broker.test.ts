import "./loopback.js";
// T94e's broker at admission (D-T59-5's admission clauses, D-T32-5; ADR-304, ADR-305), on composed runs
// over the scope's SQLite store and T94a's one sidecar child. Each run connects its own broker before
// its compile; after the header group, inside its `createRun`, its grants settle, the model placement
// is loaded, bound (revision 2, with the custody report) and minted, and the model route is built over
// the minted credentials. The model replays scripted exchanges; every dial is to a loopback stub this
// file starts, by IP literal. Fake credentials only; every root is temporary.
import net from "node:net";
import { readFileSync } from "node:fs";
import {
  type EventEnvelope,
  type JsonSchema,
  type RunRef,
  fakeCredential,
  findCredentials,
  normalizeSchema,
  ok,
  refusal,
  validator,
} from "@heniochos/contracts";
import { credentialCensus } from "@heniochos/egress";
import {
  ABLATE_VALIDATOR,
  type ComposedRunDeps,
  MODEL_ROUTE,
  compileDefinition,
  referenceCodingDefinition,
  referenceConversationDefinition,
  startComposedRun,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  type Composed,
  type HostOptions,
  KEY,
  MODEL,
  NAME,
  ROUTE_PATH,
  SECRET_USE,
  backend,
  composed,
  depsOf,
  eventsOf,
  install,
  ofKind,
  requestOf,
  runOf,
  seamsFor,
} from "./composed-support.js";
import { later, until } from "./live-support.js";

const coding = () => referenceCodingDefinition({ model: MODEL });
const kindsOf = (d: { plan: { components: readonly { declaration: { kind: string } }[] } }) =>
  d.plan.components.map((c) => c.declaration.kind);
const ADMISSION = [
  "egress.broker.lifecycle",
  "egress.policy.loaded",
  "secrets.bindings.bound",
  "secrets.placement.minted",
];
/** Whether `e`'s body is valid against the committed schema its envelope names. */
function bodyOk(e: EventEnvelope | undefined): boolean {
  const id = (e?.schema as { id?: string } | undefined)?.id ?? "";
  const at = id.lastIndexOf("@");
  const file = `../../contracts/schemas/${id.slice("heniochos/".length, at)}.${id.slice(at + 1)}.json`;
  const n = normalizeSchema(
    JSON.parse(readFileSync(new URL(file, import.meta.url), "utf8")) as JsonSchema,
  );
  return n.ok && validator(n.value)(JSON.parse(JSON.stringify(e?.payload))).ok;
}
/** One run of `definition` (with `overlay`) over `k`, its model answering "Done"; `edit` changes the request or deps. */
async function once(
  k: Composed,
  n: number,
  o: {
    readonly definition?:
      ReturnType<typeof coding> | ReturnType<typeof referenceConversationDefinition>;
    readonly overlay?: typeof ABLATE_VALIDATOR;
    readonly host?: HostOptions;
    readonly edit?: (d: ComposedRunDeps) => ComposedRunDeps;
    readonly before?: () => Promise<void>;
  } = {},
) {
  k.replay([ROUTE_PATH, ROUTE_PATH, ROUTE_PATH]);
  k.before = o.before;
  const request = requestOf(k.w, n, o.definition ?? coding(), o.overlay);
  const deps = depsOf(k, seamsFor({ history: [] }), backend(), o.host);
  const started = await startComposedRun(request, o.edit ? o.edit(deps) : deps);
  if (!started.ok) {
    return { refused: started.error, events: await eventsOf(k, request.run) } as const;
  }
  const exit = (await started.value.handle.exit) as Record<string, unknown>;
  return { exit, events: await eventsOf(k, request.run) } as const;
}
const kindsAfterHeader = (events: readonly EventEnvelope[]) => {
  const header = events.find((e) => e.kind === "ledger.run.created")?.commit;
  return events.filter((e) => e.commit !== header).map((e) => e.kind);
};
const producerOf = (e: EventEnvelope | undefined) =>
  (e as { producer?: { part?: string } } | undefined)?.producer?.part;

describe("the broker's admission records and the model placement's mint (AC3, AC5)", () => {
  it("commits the lifecycle, policy, revision-2 bindings and mint records after the header group and before the first model call, and the first call carries the minted base and placeholder", async () => {
    const k = await composed("admission");
    install(k.w, kindsOf(coding()));
    const r = await once(k, 71);
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const events = r.events;
    const after = kindsAfterHeader(events);
    const first = after.indexOf("model.call.requested");
    // The client's records follow the header group in this order, every one before the first model call.
    const at = ADMISSION.map((x) => after.indexOf(x));
    expect(at).toEqual([...at].sort((a, b) => a - b));
    for (const kind of ADMISSION) {
      expect(after.indexOf(kind)).toBeGreaterThanOrEqual(0);
      expect(after.indexOf(kind)).toBeLessThan(first);
      expect(producerOf(events.find((e) => e.kind === kind))).toBe("egress");
    }
    // Revision 2, with the model route's one binding and every report member.
    const [bound] = ofKind(events, "secrets.bindings.bound");
    expect((bound?.schema as { id: string }).id).toBe("heniochos/secrets-bindings-bound@2");
    expect(bodyOk(bound)).toBe(true);
    const body = bound?.payload as {
      bindings: { secret: { name: string }; outcome: string }[];
      custody: Record<string, unknown>;
    };
    expect(body.bindings.map((b) => [b.secret.name, b.outcome])).toEqual([[NAME, "resolved"]]);
    expect(body.custody).toMatchObject({
      placement: "sidecar",
      providers: {
        kek: "kek-file",
        "scope-key": "kek-file",
        secret: "kek-file",
        master: "kek-file",
      },
      escrow: "no-escrow",
      epoch: expect.any(Number) as unknown,
      ledgerBackup: { kind: "unverified" },
    });
    expect((body.custody.roots as { purpose: string }[]).map((x) => x.purpose).sort()).toEqual([
      "custody",
      "keystore",
    ]);
    // The first model call carries the run's own minted base and placeholder, never the key.
    // The model placement's, not a later dispatch's in the exec placement (T94j.1; ADR-318).
    const minted = k.minted.find((m) => m.routes[MODEL_ROUTE])?.routes[MODEL_ROUTE];
    expect(k.sent[0]).toBe(`${minted?.baseUrl}/v1/messages`);
    expect(k.heads[0]?.["x-api-key"]).toBe(minted?.placeholderHeaders["x-api-key"]);
    expect(JSON.stringify(k.heads[0])).not.toContain(KEY);
    expect(JSON.stringify(events)).not.toContain(KEY);
  });

  it("states one revision-2 record on the reference agent, A3 and the conversation definition, each over its own listener in turn; a second run started while one is open meets the sidecar's refusal", async () => {
    const k = await composed("every-run");
    const conversation = referenceConversationDefinition({ model: MODEL });
    install(k.w, [...kindsOf(coding()), ...kindsOf(conversation)]);
    let second: Awaited<ReturnType<typeof startComposedRun>> | undefined;
    const runs = [
      await once(k, 72, {
        // While the first run's broker is open, a second run is started on the same sidecar.
        before: async () => {
          if (second === undefined) {
            const q = requestOf(k.w, 75, coding());
            second = await startComposedRun(q, depsOf(k, seamsFor({ history: [] }), backend()));
          }
        },
      }),
      await once(k, 73, { overlay: ABLATE_VALIDATOR }),
      await once(k, 74, { definition: conversation }),
    ];
    for (const r of runs) {
      const bound = ofKind(r.events, "secrets.bindings.bound");
      expect(bound.map((e) => (e.schema as { id: string }).id)).toEqual([
        "heniochos/secrets-bindings-bound@2",
      ]);
      const after = kindsAfterHeader(r.events);
      expect(after.indexOf("secrets.bindings.bound")).toBeLessThan(
        after.indexOf("model.call.requested"),
      );
    }
    // Three listeners, one per run; the second start was refused before its compile, by the open broker.
    const ports = k.brokers.map((b) => (b.endpoint as { port?: number }).port);
    expect(new Set(ports).size).toBe(3);
    expect(second?.ok ? "started" : (second?.error as { code?: string }).code).toBe(
      "config_invalid",
    );
    expect(await eventsOf(k, runOf(75))).toEqual([]);
    expect(runs[0]?.events.some((e) => JSON.stringify(e).includes(runOf(75).run))).toBe(false);
  });
});

describe("an unmatched target and the credential census (AC3, AC5)", () => {
  it("denies an unmatched target through the run's placement under egress with a keyed digest after its policy record, and the census finds nothing, or one finding with the bound record withheld", async () => {
    const k = await composed("unmatched");
    install(k.w, kindsOf(coding()));
    // The loopback stub the denied request names; the broker must never reach it.
    const reached: number[] = [];
    const stub = net.createServer((c) => (reached.push(1), c.destroy()));
    await new Promise<void>((resolve) => stub.listen(0, "127.0.0.1", resolve));
    later(() => new Promise<void>((resolve) => stub.close(() => resolve())));
    const target = `127.0.0.1:${(stub.address() as net.AddressInfo).port}`;
    let answer = "";
    const r = await once(k, 76, {
      before: async () => {
        if (answer !== "") {
          return;
        }
        const broker = k.brokers.at(-1);
        const token = k.minted.at(-1)?.routeToken;
        const port = (broker?.endpoint as { port: number }).port;
        answer = await new Promise<string>((resolve) => {
          const s = net.connect(port, "127.0.0.1", () =>
            s.write(
              `CONNECT ${target} HTTP/1.1\r\nhost: ${target}\r\nproxy-authorization: Bearer ${token}\r\n\r\n`,
            ),
          );
          let got = "";
          s.on("data", (d: Buffer) => (got += d.toString()));
          s.on("close", () => resolve(got));
        });
        // The decided record commits on the run's stream before the model call goes on: the wait is
        // on the ledger's commit wake-ups, registered before the first look.
        const store = k.c.store();
        if (!store.ok) {
          throw new Error("the store is not ready");
        }
        const { ledger } = store.value;
        const has = async () => {
          for await (const e of ledger.reader.events(runOf(76), {
            kinds: ["egress.request.decided"],
          })) {
            return e !== undefined;
          }
          return false;
        };
        await new Promise<void>((resolve) => {
          const off = ledger.onCommit(() => {
            void has().then((y) => y && (off(), resolve()));
          });
          void has().then((y) => y && (off(), resolve()));
        });
      },
    });
    expect(answer).toMatch(/^HTTP\/1\.1 403/u);
    expect(reached).toEqual([]);
    const events = r.events;
    const [decided] = ofKind(events, "egress.request.decided");
    const body = decided?.payload as { verdict: string; targetDigest?: string; binding?: string };
    expect([body.verdict, producerOf(decided)]).toEqual(["deny", "egress"]);
    expect(body.targetDigest).toMatch(/^hmac-sha256:[0-9a-f]{64}$/u);
    expect(JSON.stringify(events)).not.toContain(target);
    const kinds = events.map((e) => e.kind);
    expect(kinds.indexOf("egress.policy.loaded")).toBeLessThan(
      kinds.indexOf("egress.request.decided"),
    );
    // REQ-SEC-447's census over the run's records: the grant kinds come from the host's policy layer.
    const bound = ofKind(events, "secrets.bindings.bound").map((e) => e.payload) as never[];
    const bindings = (bound[0] as unknown as { bindings: { id: string; grant: string }[] })
      .bindings;
    const grants = bindings.map((b) => ({ id: b.grant, kind: SECRET_USE().kind }));
    // A decided record naming the run's binding, as an injected request records it.
    const injected = {
      seq: (body as unknown as { seq: number }).seq + 1,
      binding: bindings[0]?.id,
    };
    const decidedAll = [body, injected] as never[];
    expect(credentialCensus({ grants, bound, decided: decidedAll })).toEqual([]);
    expect(credentialCensus({ grants, bound: [], decided: decidedAll })).toHaveLength(1);
  });
});

describe("the bindings from the run's grants, a refusal after the header, and the compile-time fingerprint (AC3)", () => {
  it("refuses a grant that binds no route after the header, naming the grant: no model call, no mint, and the handle never resolved", async () => {
    const k = await composed("ungranted");
    install(k.w, kindsOf(coding()));
    const r = await once(k, 77, { host: { secret: "198.51.100.7:443" } });
    const error = (r.exit as { error?: { code?: string; path?: unknown[] } } | undefined)?.error;
    expect(r.exit?.kind).toBe("suspended");
    expect(error?.path?.slice(0, 2)).toEqual(["grants", 0]);
    expect([k.sent.length, k.minted.length]).toEqual([0, 0]);
    expect(ofKind(r.events, "secrets.placement.minted")).toEqual([]);
    expect(ofKind(r.events, "model.call.requested")).toEqual([]);
  });

  it("refuses after the header when bind refuses (custody's report refused): nothing bound, no model call, the handle never resolved", async () => {
    const k = await composed("bind-refused");
    install(k.w, kindsOf(coding()));
    const r = await once(k, 78, {
      edit: (d) => ({
        ...d,
        composition: {
          ...d.composition,
          keystore: () => {
            const port = k.c.keystore();
            return port.ok
              ? ok({ ...port.value, custody: async () => refusal("custody_locked", "held") })
              : port;
          },
        },
      }),
    });
    expect(r.exit?.kind).toBe("suspended");
    expect((r.exit as { error?: { code?: string } }).error?.code).toBe("custody_locked");
    expect(ofKind(r.events, "secrets.bindings.bound")).toEqual([]);
    expect([k.sent.length, k.minted.length]).toEqual([0, 0]);
  });

  it("refuses at compile a definition whose knob holds a bound secret's value, by the broker's keyed fingerprint, and starts no run", async () => {
    // Built from T3's convention, reversed so no credential pattern matches it: only the fingerprint can.
    const plain = [...fakeCredential("anthropic-api-key", 95)].reverse().join("");
    expect(findCredentials(plain)).toEqual([]);
    const k = await composed("fingerprint", { env: { FIXTURE_PLAIN_KEY: plain } });
    const base = coding();
    const leaky = {
      ...base,
      plan: {
        ...base.plan,
        components: base.plan.components.map((c) =>
          c.name === "control" ? { ...c, config: { ...c.config, note: plain } } : c,
        ),
      },
    } as typeof base;
    install(k.w, kindsOf(leaky));
    const r = await once(k, 79, {
      definition: leaky,
      host: { grants: [SECRET_USE("api.anthropic.com:443", "FIXTURE_PLAIN_KEY")] },
    });
    const issues = (r.refused ?? []) as { code: string; message: string; path: unknown[] }[];
    const hit = issues.find((i) => i.code === "credential_value");
    expect(hit?.message).toMatch(/check /u);
    expect(hit?.path).toContain("note");
    expect(r.events).toEqual([]);
    // Without the run's fingerprints, compose sees no credential in that knob.
    const bare = compileDefinition(leaky);
    expect(
      (bare.ok ? [] : bare.error).some((i) => (i as { code: string }).code === "credential_value"),
    ).toBe(false);
  });
});

describe("custody lost before admission (AC5)", () => {
  it("refuses the run custody_unavailable before it starts: nothing bound and no model call", async () => {
    const k = await composed("custody-lost");
    install(k.w, kindsOf(coding()));
    const probe = await k.c.egress(
      {},
      { append: async () => undefined, keyed: async () => `hmac-sha256:${"0".repeat(64)}` },
    );
    if (!probe.ok) {
      throw new Error(probe.error.code);
    }
    const pid = probe.value.pid;
    await probe.value.close();
    process.kill(pid, "SIGKILL");
    await until(() => k.c.status().state === "degraded");
    const r = await once(k, 80);
    expect((r.refused as { code?: string } | undefined)?.code).toBe("custody_unavailable");
    expect(r.events).toEqual([]);
    expect([k.sent.length, k.minted.length]).toEqual([0, 0]);
  });
});

describe("the custody record over the real store and sidecar (AC4, T94a's AC4 moved)", () => {
  it("records revision 2 with one binding and with none over the keystore port's report, valid and read back; without the report, revision 1 and an empty list refused", async () => {
    const k = await composed("record");
    const store = k.c.store();
    const port = k.c.keystore();
    if (!store.ok || !port.ok) {
      throw new Error("the composition did not start");
    }
    const { ledger } = store.value;
    const report = await port.value.custody();
    expect(
      bodyOk({ schema: { id: "heniochos/run-custody-report@1" }, payload: report } as never),
    ).toBe(true);
    const runFor = async (n: number) => {
      const run = runOf(n);
      const created = await ledger.createRun(
        {
          run: run.run,
          conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4c98",
          principal: "principal-1",
          participantClass: "native",
          start: "started",
        } as never,
        [{ part: "egress" }],
      );
      if (!created.ok) {
        throw new Error(created.error.code);
      }
      return created.value;
    };
    const bindOn = async (n: number, withReport: boolean, empty: boolean) => {
      const w = await runFor(n);
      const h = await k.c.egress(
        {},
        {
          append: async (d) => void (await w.append(d)),
          keyed: async () => `hmac-sha256:${"0".repeat(64)}`,
          content: async (v) => {
            const c = await w.content.capture({
              bytes: new TextEncoder().encode(JSON.stringify(v)),
              mediaType: "application/json",
            });
            if (!c.ok) {
              throw new Error(c.error.code);
            }
            return c.value.ref as never;
          },
          ...(withReport
            ? {
                custody: async () => {
                  const r = await port.value.custody();
                  return "code" in r ? { ok: false as const, error: r } : ok(r as never);
                },
              }
            : {}),
        },
      );
      if (!h.ok) {
        throw new Error(h.error.code);
      }
      const bindings = empty
        ? []
        : [
            {
              id: "binding-1",
              grant: "grant-1",
              secret: { name: NAME, class: "provider-key" },
              destination: {
                origin: "https://api.anthropic.com",
                port: 443,
                pathPrefix: "/v1",
                methods: ["POST"],
              },
              slot: { header: "x-api-key", scheme: "raw" },
              exposure: "header",
            },
          ];
      const r = await h.value.bind(bindings as never);
      await h.value.close();
      const events = await eventsOf(k, w.run as RunRef);
      return { r, bound: ofKind(events, "secrets.bindings.bound") };
    };
    const one = await bindOn(81, true, false);
    const none = await bindOn(82, true, true);
    for (const [x, length] of [
      [one, 1],
      [none, 0],
    ] as const) {
      expect(x.r.ok).toBe(true);
      expect(x.bound.map((e) => (e.schema as { id: string }).id)).toEqual([
        "heniochos/secrets-bindings-bound@2",
      ]);
      expect(bodyOk(x.bound[0])).toBe(true);
      const body = x.bound[0]?.payload as { bindings: unknown[]; custody: unknown };
      expect(body.bindings).toHaveLength(length);
      expect(body.custody).toEqual(JSON.parse(JSON.stringify(report)));
    }
    const old = await bindOn(83, false, false);
    expect((old.bound[0]?.schema as { id: string }).id).toBe("heniochos/secrets-bindings-bound@1");
    const refused = await bindOn(84, false, true);
    expect(refused.r.ok ? "ok" : refused.r.error.code).toBe("bounds_exceeded");
    expect(refused.bound).toEqual([]);
  });
});
