import "./no-network.js";
// T94n.6a AC2 (deliverable 3; ADR-356; REQ-RUN-442; D-T52-7): `inspectComposedRun` over a composed run's
// SQLite store shows `context`'s P-transcript and handle table at the position asked, after the chain
// verifies, reading the store and writing nothing; and over two runs of one store, each run's view holds
// only its own records and content, and no key's bytes. Fake credentials only; every root is temporary;
// no real sandbox-exec.
import type { ModelCallRequestedBodyV2 } from "@heniochos/contracts/model";
import { describe, expect, it } from "vitest";
import { KEY, ofKind, runOf, runScripted } from "./composed-support.js";
import { canaryForms, kekOf } from "./scan-support.js";
import { call, spill, talk, viewOf, world } from "./views-support.js";

type Views = {
  transcript?: { items: { handle?: string }[] };
  handles?: { bound: Record<string, { origin: { seq: number } }> };
};
const handlesIn = (v: Views) => (v.transcript?.items ?? []).flatMap((i) => i.handle ?? []);

describe("the composed run's views (AC2)", () => {
  it("shows the transcript and handle table at the head and as they stood before the binding, on a verified chain, appending nothing", async () => {
    const k = await world("views-spill");
    const r = await spill(k, 93);
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const head = r.events?.at(-1)?.seq;
    const view = await viewOf(k, runOf(93));
    const at = view.ok ? (view.value as Views) : {};
    expect(view.ok && [view.value.at, view.value.chain.kind]).toEqual([head, "verified"]);
    expect(handlesIn(at)).toEqual(["out:1"]);
    const bound = at.handles?.bound["out:1"];
    expect(bound).toBeDefined();
    // Before the binding commits, neither view holds it.
    const before = await viewOf(k, runOf(93), { at: (bound?.origin.seq ?? 1) - 1 });
    const earlier = before.ok ? (before.value as Views) : undefined;
    expect([earlier && handlesIn(earlier), earlier?.handles?.bound["out:1"]]).toEqual([
      [],
      undefined,
    ]);
    // Two reads at one position are equal, and neither appended to the run.
    expect(await viewOf(k, runOf(93))).toEqual(view);
    const store = k.c.store();
    const after = store.ok ? await store.value.ledger.reader.head(runOf(93)) : undefined;
    expect(after?.seq).toBe(head);
  });

  it("shows only its own run's records and content, and no key's bytes in any form", async () => {
    const k = await world("views-own");
    const own = ["t94n6a views canary alpha", "t94n6a views canary beta"];
    const programs = ["/fixture/bin/views-a", "/fixture/bin/views-b"];
    const shell = (i: number, id: string) => [call("shell", id, { argv: [programs[i] as string] })];
    const runs = [
      await runScripted(k, 96, [shell(0, "toolu_1")], o(0)),
      // The second run makes one more model call than the first.
      await runScripted(k, 97, [shell(1, "toolu_1"), shell(1, "toolu_2")], o(1)),
    ];
    function o(i: number) {
      return {
        backend: { programs: { [programs[i] as string]: talk(1, own[i] as string) as never } },
        host: { programs: [programs[i] as string] },
      };
    }
    const secrets = canaryForms({ text: [KEY], keys: kekOf(k.w.home) });
    const utf8 = (t: string) => new TextEncoder().encode(t);
    // Each run's view, the first's first: a check reading the other run's records names too few
    // calls or too many.
    for (const i of [0, 1]) {
      const view = await viewOf(k, runOf(96 + i), { content: true });
      expect(view.ok).toBe(true);
      const served = view.ok ? view.value.content : [];
      // The view's JSON, and each served content's raw bytes, which the JSON writes as indexed numbers.
      const read = [
        utf8(JSON.stringify(view)),
        ...served.flatMap((c) => (c.read.state === "ok" ? [c.read.bytes] : [])),
      ];
      const holds = (needle: Uint8Array) => read.some((b) => Buffer.from(b).indexOf(needle) >= 0);
      expect([holds(utf8(own[i] as string)), holds(utf8(own[1 - i] as string))]).toEqual([
        true,
        false,
      ]);
      expect(secrets.filter(holds)).toEqual([]);
      const records = ofKind(runs[i]?.events ?? [], "model.call.requested");
      expect(records).toHaveLength(2 + i);
      expect(
        view.ok && view.value.strict.map(({ call, attempt, at }) => ({ call, attempt, at })),
      ).toEqual(
        records.map((e) => {
          const p = e.payload as ModelCallRequestedBodyV2;
          return { call: p.call, attempt: p.attempt, at: e.seq };
        }),
      );
    }
  });
});
