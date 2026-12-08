import "./no-network.js";
// T94k.2 deliverable 1 (D-T81-5 less its script clause; D-T80-5's load-facts clause; REQ-DX-110 as a
// part; ADR-322) on the composed run over SQLite, through T94h's engine, with one admitted skill under the
// test's temporary root and T94e's scripted exchanges:
// - the catalogue's version is bound in `instruction.discovered`, and the first request's context tier
//   holds its index;
// - only a principal input invoking the skill with its sending session activates it: its body enters once
//   as untrusted `skill_loaded` content with its load facts, a repeat appends the already-loaded receipt,
//   and a model proposal, a mention, a forged session and another principal's session activate nothing;
// - the first activation records a surface holding the resource read and `skill.script` (T94n.5a), with
//   its `refresh_prefix` edit before the next request;
// - a resource read is a model tool call: its delivery is the call's tool result, its load facts in its
//   settle group; it reads only the admitted tree's own files, re-hashed at each read, and refuses an
//   unlisted path, a `..`, an absolute path and a link.
import { rmSync, symlinkSync, writeFileSync } from "node:fs";
import type { ContentRef, EventEnvelope, RunRef } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import { ROUTE_PATH, exchange, ofKind, resultsOf } from "./composed-support.js";
import { recordsOf, runOf, terminalOf } from "./engine-support.js";
import {
  BODY,
  NOTES,
  OUTSIDE,
  appended,
  extensionsOf,
  invocation,
  send,
  skillEngine,
  stepped,
  textOf,
} from "./skill-support.js";

const START = { operationId: "op-skills", definition: { tag: "coding" } };
const read = (id: string, path: string) => ({
  tool: "skill_read",
  id,
  input: { skill: "fmt", path },
});
const text = (b: Uint8Array | undefined) => new TextDecoder().decode(b);
const count = (s: string, part: string) => s.split(part).length - 1;
const groupOf = (events: readonly EventEnvelope[], e: EventEnvelope | undefined) =>
  events.filter((x) => x.commit === e?.commit).map((x) => x.kind);
/** The settle of the call whose intent names `tool`, in its order among them. */
const settleOf = (events: readonly EventEnvelope[], tool: string, n = 0) => {
  const intent = events.filter(
    (e) =>
      e.kind === "effects.effect.intended" &&
      (e.payload as { tool?: { id?: string } }).tool?.id === tool,
  )[n];
  const effect = (intent as { scope?: { effect?: number } } | undefined)?.scope?.effect;
  return events.find(
    (e) =>
      e.kind === "effects.effect.settled" &&
      (e as { scope?: { effect?: number } }).scope?.effect === effect,
  );
};
const resultFor = (lines: readonly string[], id: string) =>
  lines.find((l) => l.startsWith(`result ${id}`)) ?? "";

describe("skills on the composed run (AC1)", () => {
  it("binds the catalogue, indexes it, activates only the sender's invocation once, joins the resource read and confines each read to the admitted tree", async () => {
    const s = await skillEngine("skills-main");
    const { e } = s;
    const absolute = `${extensionsOf(s.w)}/outside.txt`;
    e.k.script([
      exchange(ROUTE_PATH, [{ tool: "fmt", id: "toolu_1", input: {} }]),
      exchange(ROUTE_PATH, [
        read("toolu_2", "notes.md"),
        read("toolu_3", "missing.md"),
        read("toolu_4", "../outside.txt"),
        read("toolu_5", absolute),
        { tool: "skill.script", id: "toolu_6", input: { path: "notes.md" } },
      ]),
      exchange(ROUTE_PATH),
      exchange(ROUTE_PATH),
    ]);
    const started = e.call("runs/start", START);
    const { client } = s.sender;
    stepped(e.k, {
      1: async () => {
        const run = runOf(await started);
        await send(e, client, run, "op-mention", {
          parts: [{ kind: "text", text: "please use the fmt skill" }],
        });
        await send(e, client, run, "op-forged", invocation("fmt", "s-forged"));
        await send(e, client, run, "op-other", invocation("fmt", s.other));
        await send(e, client, run, "op-invoke", invocation("fmt", s.sender.session));
      },
      2: async () => {
        await send(
          e,
          client,
          runOf(await started),
          "op-again",
          invocation("fmt", s.sender.session),
        );
      },
    });
    const run: RunRef = runOf(await started);
    expect((await terminalOf(e.k, run)).kind).toBe("ledger.run.completed");
    const events = await recordsOf(e.k, run);
    const kinds = events.map((x) => x.kind);

    // The catalogue's version is bound, and the first request's context tier holds its index alone.
    const [discovered] = ofKind(events, "instruction.discovered");
    expect((discovered?.payload as { bindings: object[] }).bindings).toEqual([
      expect.objectContaining({ subject: "skill-catalogue", channel: "skills" }),
    ]);
    const first = text(e.k.bodies[0]);
    expect(first).toContain("fmt (local/fmt): Formats the fmt fixture's code.");
    expect(first).not.toContain(BODY);

    // One body, from the sender's own invocation, untrusted, with its load facts in its group.
    const [loaded, ...more] = appended(events, "skill_loaded");
    expect(more).toEqual([]);
    const body = loaded?.payload as {
      role: string;
      ref: never;
      source: { event: { seq: number }; digest: string };
    };
    expect(body.role).toBe("user");
    const delivered = await textOf(e.k, body.ref);
    expect(delivered).toContain(BODY);
    expect(delivered).toContain('stage="body" trust="untrusted"');
    expect(groupOf(events, loaded)).toContain("trust.load.verified");
    const invoked = events.find((x) => x.seq === body.source.event.seq);
    const input = (invoked?.payload as { input: never }).input;
    expect(await textOf(e.k, input)).toContain(s.sender.session);
    // The model's proposal (a call named for the skill) was answered unknown_tool before it.
    expect(resultFor(resultsOf(e.k, 1), "toolu_1")).toContain("unknown_tool");
    // The repeat appends the receipt naming the delivery, and no second body reaches a request.
    const [receipt] = appended(events, "_skill_receipt");
    expect((receipt?.payload as { source: { event: { seq: number } } }).source.event.seq).toBe(
      loaded?.seq,
    );
    expect(count(text(e.k.bodies.at(-1)), BODY)).toBe(1);

    // The first activation's surface, with its edit, before the next request; skill.script is on it (T94n.5a).
    const surfaces = ofKind(events, "tools.surface.recorded");
    const later = surfaces[1];
    expect(surfaces).toHaveLength(2);
    expect(groupOf(events, later)).toEqual(["tools.surface.recorded", "context.edit.recorded"]);
    // The name map is in the surface's stored declarations artifact: its values are the tool ids.
    const artifact = await textOf(
      e.k,
      (later?.payload as { declarations: ContentRef }).declarations,
    );
    const names = Object.values((JSON.parse(artifact ?? "{}") as { nameMap: object }).nameMap);
    const added = (later?.payload as { added: string[] }).added;
    expect([added, names.includes("skill.script")]).toEqual([["skill_read", "skill_script"], true]);
    const requested = events.filter((x) => x.kind === "model.call.requested");
    expect(later?.seq).toBeGreaterThan(requested[0]?.seq ?? Infinity);
    expect(later?.seq).toBeLessThan(requested[1]?.seq ?? 0);
    const results = resultsOf(e.k, 2);
    expect(resultFor(results, "toolu_6")).toContain("unknown_tool");

    // The read's delivery is its tool result, its load facts in its settle group.
    expect(resultFor(results, "toolu_2")).toContain(NOTES);
    expect(resultFor(results, "toolu_2")).toMatch(/stage=\\?"resource\\?" trust=\\?"untrusted/u);
    expect(groupOf(events, settleOf(events, "skill.read"))).toContain("trust.load.verified");
    // Confined to the tree's own files and path-safe: no byte from outside it reaches a request.
    expect(resultFor(results, "toolu_3")).toContain("resource_missing");
    expect(resultFor(results, "toolu_4")).toContain("path_escape");
    expect(resultFor(results, "toolu_5")).toContain("path_escape");
    expect(e.k.bodies.some((b) => text(b).includes(OUTSIDE))).toBe(false);
    expect(s.touched.filter((p) => p.includes("outside.txt") || p.includes("missing.md"))).toEqual(
      [],
    );
    expect(kinds).not.toContain("ledger.run.failed");
  });

  it("refuses a read of a file changed since admission, and of a link added to the tree, digest_mismatch, typed, with trust.load.refused and no byte delivered", async () => {
    const s = await skillEngine("skills-changed");
    const { e } = s;
    const root = `${extensionsOf(s.w)}/fmt`;
    e.k.script([
      exchange(ROUTE_PATH, [{ tool: "fmt", id: "toolu_1", input: {} }]),
      exchange(ROUTE_PATH, [read("toolu_2", "notes.md")]),
      exchange(ROUTE_PATH, [read("toolu_3", "peek.md")]),
      exchange(ROUTE_PATH),
      exchange(ROUTE_PATH),
    ]);
    const started = e.call("runs/start", START);
    stepped(e.k, {
      1: async () =>
        void (await send(
          e,
          s.sender.client,
          runOf(await started),
          "op-invoke",
          invocation("fmt", s.sender.session),
        )),
      // After the activation, one file of the admitted tree changes.
      2: () => writeFileSync(`${root}/notes.md`, "CHANGED notes the model must never see"),
      // Restored, the tree differs only by a link to a file outside it.
      3: () => {
        writeFileSync(`${root}/notes.md`, NOTES);
        symlinkSync(`${extensionsOf(s.w)}/outside.txt`, `${root}/peek.md`);
      },
    });
    const run = runOf(await started);
    await terminalOf(e.k, run);
    rmSync(`${root}/peek.md`);
    const events = await recordsOf(e.k, run);
    const changed = resultFor(resultsOf(e.k, 2), "toolu_2");
    const linked = resultFor(resultsOf(e.k, 3), "toolu_3");
    expect([changed, linked].map((l) => l.includes("digest_mismatch"))).toEqual([true, true]);
    const refused = (n: number) =>
      events.find(
        (x) =>
          x.commit === settleOf(events, "skill.read", n)?.commit && x.kind === "trust.load.refused",
      )?.payload as { issue: string; recomputedDigest: string } | undefined;
    // The changed file is re-hashed and refused; the link is refused rather than followed.
    expect(refused(0)?.issue).toBe("digest_mismatch");
    expect(refused(0)?.recomputedDigest).toMatch(/^sha256:/u);
    expect(refused(1)?.recomputedDigest).toBe("unknown");
    expect(
      e.k.bodies.some((b) => /CHANGED notes|t94k\.2 fixture text outside/u.test(text(b))),
    ).toBe(false);
  });
});
