import "./no-network.js";
// T94j deliverable 7 (D-T58-5, D-T55-6's `approved`, D-T62-4's `mediator.approver`; REQ-SEC-220,
// REQ-SEC-613; ADR-316, ADR-317) on the composed run: an approved answer is issued by stage B over the
// scope's journal, and its use dispatches through stage C's hook, its current decision in the dispatch
// marker's group. Every record keys the call on its gate ordinal (F1): a workspace setup's effect on the
// gate, at the header since T94k, moves the asked call past the plane's own count. A minted grant
// revoked between the issuance and the use denies the use while the carved ask still matches.
import type { EventEnvelope } from "@heniochos/contracts";
import { loadWorkspaceManifest } from "@heniochos/sandbox";
import { describe, expect, it } from "vitest";
import {
  ASKED,
  answerPending,
  approvalWorld,
  groupOf,
  kindsOf,
  startAsking,
  suspended,
  until,
} from "./approval-support.js";
import { CHECK, type Composed, eventsOf, resultsOf } from "./composed-support.js";

const shell = (id: string, program: string) => ({ tool: "shell", id, input: { argv: [program] } });
const effectOf = (e: EventEnvelope | undefined) => (e?.scope as { effect?: number })?.effect;
/** Every event of the run's authority journal (its control stream, partitioned by the principal). */
async function journalOf(k: Composed): Promise<EventEnvelope[]> {
  const store = k.c.store();
  const out: EventEnvelope[] = [];
  if (store.ok) {
    for (const s of await store.value.ledger.reader.streams()) {
      if ((s as { kind: string; ref?: { domain?: string } }).ref?.domain === "authority") {
        for await (const e of store.value.ledger.reader.stream(s)) {
          out.push(e as EventEnvelope);
        }
      }
    }
  }
  return out;
}
const manifest = (files: Record<string, string>) => {
  const loaded = loadWorkspaceManifest({
    schema: "heniochos/workspace-manifest@1",
    entries: Object.fromEntries(
      Object.entries(files).map(([path, text]) => [path, { kind: "file", content: { text } }]),
    ),
  });
  if (!loaded.ok) {
    throw new Error(loaded.error.code);
  }
  return loaded.value;
};

describe("stages B and C on the composed run (AC5)", () => {
  it("issues a run approval in one B group minting one grant, and dispatches its use with the C decision in the marker's group, keyed on the gate's ordinal", async () => {
    const k = await approvalWorld("stages-run");
    const seen: { command: { argv?: string[] } }[] = [];
    const root = `${k.w.root}/workspace`;
    const r = await startAsking(k, 51, [[shell("toolu_1", CHECK)], [shell("toolu_2", ASKED)]], {
      backend: { seen: seen as never },
      edit: (q, d) => [{ ...q, workspace: { manifest: manifest({ "a.txt": "a\n" }), root } }, d],
    });
    const before = await until(r, suspended);
    // The workspace setup's effect, begun on the gate at the header before the first call (T94k),
    // moves the asked call's gate ordinal past the plane's own count of proposed calls (2).
    const intents = kindsOf(before, "effects.effect.intended");
    const asked = intents.at(-1);
    expect(intents.map((e) => (e.payload as { tool: { id: string } }).tool.id)).toEqual([
      "workspace.materialize",
      "shell",
      "shell",
    ]);
    expect(effectOf(asked)).toBe(3);
    const request = kindsOf(before, "authority.approval.requested")[0];
    expect((request?.payload as { effect: { ordinal: number } }).effect.ordinal).toBe(3);
    const { answer } = await answerPending(r, { scope: "run" });
    expect(answer).toMatchObject({ ok: true, value: { kind: "committed" } });
    expect((await r.exit()).outcome).toMatchObject({ kind: "completed" });
    const events = await eventsOf(k, r.run);
    // B: the selection, the issuance and the one minted grant, committed in one journal group.
    const journal = await journalOf(k);
    const issued = kindsOf(journal, "authority.issuance.issued")[0];
    expect(groupOf(journal, issued)).toEqual([
      "authority.issuance.pending",
      "authority.issuance.issued",
      "authority.grant.issued",
    ]);
    expect((issued?.payload as { effect: number }).effect).toBe(3);
    expect(kindsOf(journal, "authority.grant.issued")).toHaveLength(1);
    // C: the use's current decision commits in the asked call's marker group.
    const marker = kindsOf(events, "effects.effect.dispatched").find((e) => effectOf(e) === 3);
    expect(groupOf(events, marker)).toEqual([
      "effects.effect.dispatched",
      "authority.decision.recorded",
    ]);
    const c = events.find((e) => e.commit === marker?.commit && e.kind !== marker?.kind);
    expect(c?.payload).toMatchObject({ effect: 3, verdict: "permit", basis: "revalidated" });
    expect(seen.filter((s) => s.command.argv?.[0] === ASKED)).toHaveLength(1);
  });

  it("issues a standing approval and admits its use, keyed on the gate's ordinal", async () => {
    const k = await approvalWorld("stages-standing");
    const seen: { command: { argv?: string[] } }[] = [];
    const r = await startAsking(k, 53, [[shell("toolu_1", ASKED)]], {
      backend: { seen: seen as never },
    });
    await until(r, suspended);
    const { answer } = await answerPending(r, { scope: "standing" });
    expect(answer).toMatchObject({ ok: true, value: { kind: "committed" } });
    expect((await r.exit()).outcome).toMatchObject({ kind: "completed" });
    const journal = await journalOf(k);
    expect(kindsOf(journal, "authority.grant.issued")[0]?.payload).toMatchObject({
      scopeKind: "standing",
    });
    expect(kindsOf(journal, "authority.authorization.use_refused")).toEqual([]);
    const events = await eventsOf(k, r.run);
    const marker = kindsOf(events, "effects.effect.dispatched").find((e) => effectOf(e) === 1);
    expect(groupOf(events, marker)).toEqual([
      "effects.effect.dispatched",
      "authority.decision.recorded",
    ]);
    expect(seen.filter((x) => x.command.argv?.[0] === ASKED)).toHaveLength(1);
  });

  it.each([
    ["revoked", "revalidation_failed"],
    ["narrowed", "revalidation_failed"],
  ] as const)(
    "refuses the use at C's current re-decision when its minted grant is %s between B and C",
    async (change, code) => {
      const k = await approvalWorld(`stages-${change}`);
      const root = `${k.w.root}/workspace`;
      let changed: unknown;
      // The run, once started: its read hook reaches its authority through it.
      const held: { r?: Awaited<ReturnType<typeof startAsking>> } = {};
      const ask = {
        kind: "fs.write",
        scope: { paths: { include: [`${root}/src/a.txt`], except: [] }, mode: "modify" },
        mode: "ask",
      };
      const r = await startAsking(
        k,
        change === "revoked" ? 54 : 55,
        [
          [
            {
              tool: "edit",
              id: "toolu_1",
              input: { path: "src/a.txt", edits: [{ old_text: "a", new_text: "b" }] },
            },
          ],
        ],
        {
          host: { grants: [ask] },
          backend: {
            files: { "src/a.txt": "a\n" },
            reads: {
              // The use's own pre-dispatch read comes after stage B: the minted grant changes here, before C.
              "src/a.txt": async () => {
                const authority = held.r?.started.approvals()?.authority;
                const grant = kindsOf(await journalOf(k), "authority.grant.issued")[0]?.payload as
                  { grant?: string } | undefined;
                if (changed === undefined && authority && grant?.grant) {
                  changed =
                    change === "revoked"
                      ? await authority.revoke(grant.grant, "operator")
                      : await authority.narrow({ drop: [grant.grant] });
                }
                return { kind: "read", bytes: new TextEncoder().encode("a\n"), truncated: false };
              },
            },
          },
        },
      );
      held.r = r;
      await until(r, suspended);
      await answerPending(r, { scope: "run" });
      expect((await r.exit()).outcome).toMatchObject({ kind: "completed" });
      expect(changed).toMatchObject({ ok: true });
      // C's seal is the admitted grant set's, unchanged; its current re-decision reads the grants now.
      const journal = await journalOf(k);
      expect(kindsOf(journal, "authority.authorization.use_refused")[0]?.payload).toMatchObject({
        stage: "C",
        reason: code,
      });
      const events = await eventsOf(k, r.run);
      expect(kindsOf(events, "effects.effect.dispatched").filter((e) => effectOf(e) === 1)).toEqual(
        [],
      );
      expect(resultsOf(k, k.bodies.length - 1)[0]).toMatch(/^result toolu_1 error: /u);
    },
  );
});
