import "./no-network.js";
// T94l's content release, export configuration and provenance on the composed engine (ADR-324; AC1, AC3):
// one release authority over T70's `createContentRelease`, a reference-only export to a configured
// destination decided, reserved and recorded beside its decision with nothing decrypted or delivered;
// a plaintext export delivered through the disclosure gate (T94n.9); an unlisted destination refused with no
// release call; a closed session refused before the identity is asked; the configuration checked at the
// engine role's start; the 16-scope bound; and a failed provenance append answering an unknown outcome.
// Each run is the composed coding run over the fixture backend on SQLite under a per-test temporary root.
import { readFileSync } from "node:fs";
import type { ContentRef, RunRef, StoreScope } from "@heniochos/contracts";
import type { EngineRequest } from "@heniochos/contracts/engine";
import { foldSystem } from "@heniochos/ledger";
import { describe, expect, it } from "vitest";
import { type Answer, engineWorld, recordsOf, runOf, terminalOf } from "./engine-support.js";
import {
  TASK,
  codeOf,
  destination,
  disclosuresOf,
  received,
  start,
  systemOf,
  taskOf,
} from "./governance-support.js";
import { PROFILE, compose, runInputs, world } from "./live-support.js";

/** An engine with one configured destination, and the task ref of one composed run that has ended. */
async function exported(label: string) {
  const w = world(label);
  const dest = destination(w.root, "dest-1");
  const e = await engineWorld(label, { w, exports: [dest] });
  const run = runOf(await e.call("runs/start", start("op-run", TASK)));
  await terminalOf(e.k, run);
  return { e, dest, run, ref: taskOf(await recordsOf(e.k, run)) };
}
/** A session the host's identity opens, and its client. */
function session(e: Awaited<ReturnType<typeof exported>>["e"]) {
  const opened = e.identity.openAuthSession();
  const client = opened.ok ? e.engine().connect(opened.value) : undefined;
  if (!opened.ok || !client?.ok) {
    throw new Error("no session");
  }
  return { credential: opened.value, client: client.value };
}
let operations = 0;
const exportOf = (selection: readonly ContentRef[], extra: object = {}) => ({
  operationId: `op-x-${(operations += 1)}`,
  selection,
  destination: "dest-1",
  ...extra,
});

describe("the release and the export configuration (AC1)", () => {
  it("decides, reserves and records a reference-only export, delivering no byte; a plaintext one is delivered through the disclosure gate", async () => {
    const { e, dest, run, ref } = await exported("ref-only");
    const { credential, client } = session(e);
    const a = await e.call("content/export", exportOf([ref]), client);
    expect(a.result?.class).toBe("success");
    expect(a.result?.receipt?.result).toMatchObject({ delivery: "reference-only", items: 0 });
    const [decision] = await disclosuresOf(e.k);
    expect(decision?.payload).toMatchObject({
      operation: "content.export",
      delivery: "reference-only",
    });
    const system = await systemOf(e.k);
    const kinds = system.map((x) => x.kind);
    expect(kinds).toEqual(["data.copy.reserved", "data.copy.published"]);
    expect(system[0]?.payload).toMatchObject({
      class: "export",
      destination: { kind: "external", id: "dest-1" },
      sources: [{ erasureScope: ref.erasureScope }],
    });
    // The provenance index holds the export, naming its destination and no source scope (D-T79-7).
    expect(foldSystem(system).copies.map((c) => [c.body.destination, c.body.sources])).toEqual([
      [expect.objectContaining({ kind: "external", id: "dest-1" }), []],
    ]);
    expect(received(dest)).toBe(false);

    const heads = [(await disclosuresOf(e.k)).length, system.length];
    const plain = await e.call("content/export", exportOf([ref], { plaintext: true }), client);
    expect(plain.result?.receipt?.result).toMatchObject({ delivery: "plaintext", items: 1 });
    const after = (await systemOf(e.k)).slice(heads[1]).map((x) => x.kind);
    expect([(await disclosuresOf(e.k)).length, after]).toEqual([
      (heads[0] as number) + 1,
      ["data.copy.reserved", "data.copy.published"],
    ]);
    expect(received(dest)).toBe(true);
    // The byte scan: no credential and no plaintext in any answer, run record or governance record.
    const scanned = JSON.stringify([
      a,
      plain,
      await recordsOf(e.k, run),
      await systemOf(e.k),
      await disclosuresOf(e.k),
    ]);
    // T70's decision names the auth session by id (`authSession`), never the credential itself.
    expect(scanned).not.toContain("make the tests pass");
    expect(scanned).not.toContain(JSON.stringify(credential));
    expect(scanned).not.toContain(JSON.stringify(credential.ceiling));
    // The listed stand-ins are gone from the engine plane (ADR-324, amending ADR-311 decision 10).
    const plane = readFileSync(
      new URL("../src/defaults/composed-engine.ts", import.meta.url),
      "utf8",
    );
    expect(plane).not.toContain("content release is bound by T94l");
  });

  it("refuses an unlisted destination export_unconfigured and a closed session's export not_authenticated, each with no release call", async () => {
    const { e, ref } = await exported("refusals");
    e.asked.length = 0;
    const other = await e.call("content/export", { ...exportOf([ref]), destination: "elsewhere" });
    expect(codeOf(other)).toBe("export_unconfigured");
    expect(e.asked).toEqual(["content/export"]);
    const { credential, client } = session(e);
    expect((await e.call("runs/list", {}, client)).result).toBeDefined();
    client.close();
    e.asked.length = 0;
    const closed = (await e.engine().engine.call(credential, {
      jsonrpc: "2.0",
      id: 1,
      method: "content/export",
      params: exportOf([ref]),
    } as EngineRequest)) as Answer;
    expect(codeOf(closed)).toBe("engine/not_authenticated");
    expect(e.asked).toEqual([]);
    expect([(await disclosuresOf(e.k)).length, (await systemOf(e.k)).length]).toEqual([0, 0]);
  });

  it("refuses a repeated or malformed destination id at the engine role's start, and no engine starts", async () => {
    const deliver = () => Promise.resolve();
    for (const exports of [
      [
        { id: "dest-1", deliver },
        { id: "dest-1", deliver },
      ],
      [{ id: "not a destination", deliver }],
    ]) {
      const c = compose(world("bad-exports"), {}, undefined, runInputs(), undefined, { exports });
      expect((await c.start(PROFILE)).kind).not.toBe("started");
      expect(c.engine().ok).toBe(false);
      expect(c.status().roles.engine).not.toBe("ready");
    }
  });
});

describe("the export's provenance on the composed engine (AC3)", () => {
  it("refuses a selection over 16 source scopes bounds_exceeded, recording and decrypting nothing", async () => {
    const { e, ref } = await exported("bound");
    const store = e.k.c.store();
    if (!store.ok) {
      throw new Error(store.error.code);
    }
    // Seventeen more scopes the principal owns: header-only runs, so nothing is captured or decrypted.
    const refs: ContentRef[] = [];
    for (let n = 0; n < 17; n += 1) {
      const created = await store.value.ledger.createRun(
        {
          conversation: `c-bound-${n}`,
          principal: "principal-1",
          participantClass: "native",
          start: "started",
        } as never,
        [{ part: "_t94l" }],
      );
      if (!created.ok) {
        throw new Error(created.error.code);
      }
      const scope = await store.value.ledger.reader.erasureScope(created.value.run as RunRef);
      const digest = `hmac-sha256:${String(n).padStart(64, "0")}` as ContentRef["digest"];
      refs.push({
        ...ref,
        digest,
        erasureScope: scope.erasureScope,
        origin: scope.scope as StoreScope,
      });
    }
    // The owner index takes each header as it commits.
    const owned = async () =>
      (await Promise.all(refs.map((r) => e.call("content/read", { ref: r })))).every(
        (a) => codeOf(a) === undefined,
      );
    for (let n = 0; n < 1000 && !(await owned()); n += 1) {
      await new Promise((resolve) => setImmediate(resolve));
    }
    const over = await e.call("content/export", exportOf(refs));
    expect(codeOf(over)).toBe("bounds_exceeded");
    expect([(await disclosuresOf(e.k)).length, (await systemOf(e.k)).length]).toEqual([0, 0]);
  });

  it("answers an unknown outcome, never success, when the provenance append fails after the decision", async () => {
    const { e, ref } = await exported("unknown");
    const store = e.k.c.store();
    if (!store.ok) {
      throw new Error(store.error.code);
    }
    // Fault injection: the system stream's second fence raise in the call, the provenance's, rejects.
    const sqlite = store.value.store;
    const raise = sqlite.raiseFence.bind(sqlite);
    let system = 0;
    sqlite.raiseFence = (stream, expected) => {
      const ref2 = stream.ref as { partition?: string; stream?: string };
      const isSystem = ref2.partition === "ledger" && ref2.stream === "maintenance";
      return isSystem && (system += 1) > 1
        ? Promise.reject(new Error("fault injected"))
        : raise(stream, expected);
    };
    try {
      const a = await e.call("content/export", exportOf([ref]));
      expect(a.result?.class).toBe("outcome-unknown");
    } finally {
      sqlite.raiseFence = raise;
    }
    const system2 = await systemOf(e.k);
    expect(system2.map((x) => x.kind)).toEqual(["data.copy.reserved"]);
    expect((await disclosuresOf(e.k)).map((x) => x.kind)).toEqual([
      "content.disclosure.authorized",
    ]);
  });
});
