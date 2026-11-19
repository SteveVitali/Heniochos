// T37 AC7 and D-T28-1 at the fixture layer, on the ledger's memory and SQLite stores: the four bodies
// are the committed schemas and every committed body validates against its own; the intent records
// T28's delivery record, read back from the ledger; captured content (arguments, results and
// pre-images) travels by keyed reference only, so a byte scan of every payload finds no plaintext; and
// the store's unique slots refuse a second marker for one attempt, a second settle and a second resolve.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { type ContentRef, check, digest } from "@heniochos/contracts";
import type { EffectOutcome, EventDraft } from "@heniochos/contracts/run";
import {
  EFFECT_EVENT_SCHEMAS,
  derivePlan,
  markerDraft,
  resolvedDraft,
  settledDraft,
} from "@heniochos/effects";
import type { StoreAdapter } from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";
import { cref, gateRig, proposal, spec } from "./fixtures/gate.fixture.js";
import { SCOPE } from "./fixtures/ledger.fixture.js";

const dir = mkdtempSync(join(tmpdir(), "heniochos-t37-stores-"));
const opened: { close(): void }[] = [];
afterAll(() => {
  for (const s of opened) {
    s.close();
  }
  rmSync(dir, { recursive: true, force: true });
});
const schemaFile = (id: string) =>
  JSON.parse(
    readFileSync(
      fileURLToPath(
        new URL(
          `../../contracts/schemas/${id.slice("heniochos/".length, -2)}.1.json`,
          import.meta.url,
        ),
      ),
      "utf8",
    ),
  ) as Record<string, unknown>;
const value = <T>(r: { ok: boolean; value?: T; error?: { code: string } }): T => {
  if (!r.ok) {
    throw new Error(`refused: ${r.error?.code}`);
  }
  return r.value as T;
};
const STORES: Record<string, () => { readonly store?: StoreAdapter }> = {
  memory: () => ({}),
  sqlite: () => {
    const s = openSqliteStore({ scope: SCOPE, path: join(dir, `${opened.length}.db`) });
    opened.push(s);
    return { store: s };
  },
};

describe("the four bodies (AC7, D-T28-1)", () => {
  it("name their committed schemas by id and digest", () => {
    for (const [kind, ref] of Object.entries(EFFECT_EVENT_SCHEMAS)) {
      const committed = schemaFile(ref.id);
      expect([committed.$id, (digest(committed) as { value: string }).value], kind).toEqual([
        ref.id,
        ref.digest,
      ]);
    }
  });
});

for (const [name, open] of Object.entries(STORES)) {
  describe(`on the ${name} store`, () => {
    it("records the delivery record, keyed digests and references only, every body valid for its schema (AC7, D-T28-1)", async () => {
      const r = await gateRig(open());
      const gate = r.gate();
      const capture = async (text: string): Promise<ContentRef> =>
        value(
          await r.writer.content.capture({
            bytes: new TextEncoder().encode(text),
            mediaType: "text/plain",
          }),
        ).ref as ContentRef;
      const secrets = [
        "ARGS-PLAINTEXT-to:ops@example.test",
        "RESULT-PLAINTEXT-message-id-4411",
        "PREIMAGE-PLAINTEXT-old-line",
        "PREVIEW-PLAINTEXT-send",
      ];
      const [args, result, preimage, preview] = (await Promise.all(secrets.map(capture))) as [
        ContentRef,
        ContentRef,
        ContentRef,
        ContentRef,
      ];
      const edit = spec({
        class: "idempotent",
        idempotency: "precondition",
        boundary: "workspace",
      });
      const t = value(
        await gate.begin(proposal(edit, args, "acme-edit", { preview } as never), r.context),
      );
      const p = value(
        await gate.dispatch(t, { precondition: { pre: `sha256:${"6".repeat(64)}` }, preimage }),
      );
      value(
        await gate.settle(p.effect, {
          kind: "ok",
          tool: "acme-edit",
          result: { content: result, label: result },
        } as EffectOutcome),
      );
      const events = await r.events();
      const text = JSON.stringify(events.map((e) => e.payload));
      for (const s of secrets) {
        expect(text, s).not.toContain(s);
      }
      const intent = events.find((e) => e.kind === "effects.effect.intended")?.payload as {
        args: ContentRef;
        delivery: { classVocabulary: string; argsDigest: string; recovery: unknown };
      };
      expect([
        intent.delivery.classVocabulary,
        intent.delivery.argsDigest,
        intent.args.digest,
        intent.args.digestDomain,
      ]).toEqual(["heniochos/effect-class@1", args.digest, args.digest, "keyed-content@1"]);
      expect(intent.delivery.argsDigest).toMatch(/^hmac-sha256:[0-9a-f]{64}$/u);
      expect(intent.delivery.recovery).toEqual(derivePlan(edit));
      for (const e of events.filter((x) => x.kind.startsWith("effects."))) {
        expect(
          check(
            schemaFile(EFFECT_EVENT_SCHEMAS[e.kind as keyof typeof EFFECT_EVENT_SCHEMAS].id),
            e.payload,
          ).ok,
          e.kind,
        ).toBe(true);
      }
    }, 30_000);

    it("refuses a second marker for one attempt, a second settle and a second resolve, by the store's unique slots (AC7, REQ-RUN-356)", async () => {
      const r = await gateRig(open());
      const gate = r.gate();
      const t = value(await gate.begin(proposal(spec()), r.context));
      const p = value(await gate.dispatch(t));
      value(
        await gate.settle(p.effect, {
          kind: "unknown",
          tool: "acme-send",
          reason: "stop_unacknowledged",
        } as EffectOutcome),
      );
      value(await gate.resolve(p.effect, { resolution: "unresolved", by: "run_close" }));
      const duplicate = async (d: EventDraft) => {
        const out = await r.writer.tryAppend([d]);
        return out.ok ? "ok" : out.error.code === "refused" ? out.error.reason : out.error.code;
      };
      const unknown = { kind: "unknown", tool: "acme-send", reason: "again" } as EffectOutcome;
      expect([
        await duplicate(
          markerDraft(1, {
            attempt: 1,
            fence: r.writer.fence.fence,
            deadline: "2026-01-01T00:00:00.000Z",
          }),
        ),
        await duplicate(settledDraft(1, unknown, "mediated", 1)),
        await duplicate(resolvedDraft(1, { resolution: "applied", by: "probe" })),
      ]).toEqual(["intent_duplicate", "intent_duplicate", "intent_duplicate"]);
      // A second attempt's marker is another slot (the cap and recovery decide it), and its round is 0 at C0.
      expect(
        await duplicate(
          markerDraft(1, {
            attempt: 2,
            fence: r.writer.fence.fence,
            deadline: "2026-01-01T00:00:00.000Z",
          }),
        ),
      ).toBe("ok");
      const markers = (await r.events(["effects.effect.dispatched"])).map(
        (e) => e.payload as { correlationId: string; round: number },
      );
      expect(markers.map((m) => [m.correlationId, m.round])).toEqual([
        ["e1.a1", 0],
        ["e1.a2", 0],
      ]);
    }, 30_000);
  });
}
