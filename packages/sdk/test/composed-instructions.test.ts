import "./no-network.js";
// T94k deliverables 1, 3 and 4 (D-T66-5's bound instruction set; D-T94g.1-1's cut 4 and its
// finding; D-T78-4's `resumeInstructions`; REQ-KRN-501, REQ-KRN-701, REQ-RUN-216, REQ-POS-204;
// ADR-319) on the composed run over the scope's SQLite store, its model replaying T94e's scripted
// exchanges under the run's route base:
// - the run's `createRun` wrap compiles the instruction set over the placement's root through the
//   host port's reader (each test's own, under its temporary root) and commits
//   `instruction.discovered` under the `instructions` instance before the first request, whose
//   context tier renders each bound `AGENTS.md` once, in K5's order, from the store; a later edit
//   never reaches the run; an empty set proceeds;
// - a declared workspace is materialised in the wrap before the compile, so its nested `AGENTS.md`
//   is bound and rendered, and `context`'s fold rule keeps the materialisation out of the first
//   request;
// - a run resumed after its first step rebinds its set from the store alone, with no second
//   `instruction.discovered`, and its next request holds the stored file, never one changed since;
// - a placement root absent at the header suspends the run with `root_ambiguous` and no model call,
//   and its resume is refused `instruction_not_bound` with its head unchanged.
// Fake credentials only; every root is temporary; nothing reads the real home or environment.
import { mkdirSync, writeFileSync } from "node:fs";
import type { ContentRef, EventEnvelope } from "@heniochos/contracts";
import { MATERIALIZE_TOOL } from "@heniochos/sandbox";
import { type ComposedRunDeps, type ComposedRunRequest, resumeComposedRun } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  ASKED,
  KINDS,
  approvalWorld,
  resumeAsking,
  startAsking,
  suspended,
  until,
} from "./approval-support.js";
import {
  type Composed,
  composed,
  eventsOf,
  install,
  materialized,
  ofKind,
  runScripted,
} from "./composed-support.js";
import { filesUnder } from "./live-support.js";

const ROOT_TEXT = "t94k fixture root guidance alpha";
const NESTED_TEXT = "t94k fixture nested guidance beta";
const EDIT = "/fixture/bin/edit";
const shell = (id: string, program: string) => ({ tool: "shell", id, input: { argv: [program] } });
const text = (b: Uint8Array | undefined) => new TextDecoder().decode(b);
const count = (s: string, part: string) => s.split(part).length - 1;
/** Writes the instruction files under `k`'s placement root, before the run starts. */
function files(k: Pick<Composed, "w">, entries: Record<string, string>): string {
  const root = `${k.w.root}/workspace`;
  for (const [path, body] of Object.entries(entries)) {
    mkdirSync(`${root}/${path}`.replace(/\/[^/]+$/u, ""), { recursive: true });
    writeFileSync(`${root}/${path}`, `${body}\n`);
  }
  return root;
}
const kindsOf = (events: readonly EventEnvelope[]) => events.map((e) => e.kind);
async function world(label: string): Promise<Composed> {
  const k = await composed(label);
  install(k.w, KINDS);
  return k;
}

describe("the composed run's instruction set at a start (AC1, AC2)", () => {
  it("commits instruction.discovered under the instructions instance before the first request, which renders each bound AGENTS.md once, in K5's order, from the store", async () => {
    const k = await world("set-start");
    files(k, { "AGENTS.md": ROOT_TEXT, "sub/AGENTS.md": NESTED_TEXT });
    const r = await runScripted(k, 1, []);
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const events = r.events ?? [];
    const kinds = kindsOf(events);
    const discovered = ofKind(events, "instruction.discovered");
    expect(discovered).toHaveLength(1);
    expect(kinds.indexOf("instruction.discovered")).toBeLessThan(
      kinds.indexOf("model.call.requested"),
    );
    const set = r.started?.producers.find((p) => p.part === "instructions");
    expect(discovered[0]?.producer).toMatchObject({
      part: "instructions",
      instance: set?.instance,
    });
    const body = discovered[0]?.payload as {
      stored: ContentRef;
      loaded: { state: string }[];
    };
    expect(body.loaded.map((l) => l.state)).toEqual(["bound", "bound"]);
    // Each bound file's path, scope base, body and label reads back from the store (the finding's
    // form).
    const store = k.c.store();
    const reader = store.ok ? store.value.ledger.reader : undefined;
    const stored = await reader?.content(body.stored);
    const items = (
      JSON.parse(text(stored?.state === "ok" ? stored.bytes : undefined)) as {
        items: {
          item: { path: ContentRef; scope: { base: ContentRef }; content: ContentRef };
          label: ContentRef;
        }[];
      }
    ).items;
    const read = await Promise.all(
      items.flatMap(({ item, label }) =>
        [item.path, item.scope.base, item.content, label].map(async (ref) => {
          const c = await reader?.content(ref);
          return c?.state === "ok" ? text(c.bytes) : c?.state;
        }),
      ),
    );
    expect(read.slice(0, 3)).toEqual(["root-1:AGENTS.md", "", `${ROOT_TEXT}\n`]);
    expect(read.slice(4, 7)).toEqual(["root-1:sub/AGENTS.md", "sub", `${NESTED_TEXT}\n`]);
    expect(JSON.parse(read[3] as string)).toMatchObject({ integrity: "untrusted" });
    // The first request's context tier: each file once, the root's before the nested one.
    const first = text(k.bodies[0]);
    expect([count(first, ROOT_TEXT), count(first, NESTED_TEXT)]).toEqual([1, 1]);
    expect(first.indexOf(ROOT_TEXT)).toBeLessThan(first.indexOf(NESTED_TEXT));
  });

  it("keeps a bound file's change after the start out of the run's later requests", async () => {
    const k = await world("set-changed");
    const root = files(k, { "sub/AGENTS.md": NESTED_TEXT });
    const r = await runScripted(k, 2, [[shell("toolu_1", EDIT)]], {
      host: { programs: [EDIT] },
      backend: {
        programs: {
          [EDIT]: async (_o, _q, echo) => {
            writeFileSync(`${root}/sub/AGENTS.md`, "t94k fixture changed guidance\n");
            return echo?.("edited");
          },
        },
      },
    });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(k.bodies.length).toBeGreaterThanOrEqual(2);
    const later = text(k.bodies[1]);
    expect([count(later, NESTED_TEXT), count(later, "changed guidance")]).toEqual([1, 0]);
    expect(ofKind(r.events ?? [], "instruction.discovered")).toHaveLength(1);
  });

  it("commits an empty set when no instruction file is under the root, and the run proceeds", async () => {
    const k = await world("set-empty");
    const r = await runScripted(k, 3, []);
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const [discovered] = ofKind(r.events ?? [], "instruction.discovered");
    expect((discovered?.payload as { loaded: unknown[] }).loaded).toEqual([]);
    expect(text(k.bodies[0])).not.toContain("<instructions ");
    // The world's reader refuses a root outside its temporary root.
    const outside = await filesUnder(`${k.w.root}/workspace`).root(k.w.root);
    expect(outside.ok ? "read" : outside.error.code).toBe("path_escape");
  });
});

describe("the rebind on a resume, and a missing root (AC3, AC4)", () => {
  it("resumes a run stopped after its first step with no second instruction.discovered, its next request holding the stored file, never one changed since", async () => {
    const k = await approvalWorld("set-resume");
    const root = files(k, { "sub/AGENTS.md": NESTED_TEXT });
    const first = await startAsking(k, 4, [[shell("toolu_1", ASKED)]]);
    await until(first, suspended);
    first.started.run.handle.stop("evicted");
    expect(await first.exit()).toMatchObject({ kind: "suspended", stop: "evicted" });
    writeFileSync(`${root}/sub/AGENTS.md`, "t94k fixture changed guidance\n");
    const sent = k.bodies.length;
    const r = await resumeAsking(first, [], { channel: false });
    expect((await r.exit()).outcome).toMatchObject({ kind: "completed" });
    const events = await eventsOf(k, r.run);
    expect(ofKind(events, "instruction.discovered")).toHaveLength(1);
    expect(kindsOf(events)).toContain("ledger.run.resumed");
    const next = text(k.bodies[sent]);
    expect([count(next, NESTED_TEXT), count(next, "changed guidance")]).toEqual([1, 0]);
  });

  it("suspends a run whose placement root is absent at the header root_ambiguous, with no model call, and refuses its resume instruction_not_bound with the head unchanged", async () => {
    const k = await world("set-missing");
    const absent = `${k.w.root}/absent`;
    let kept: readonly [ComposedRunRequest, ComposedRunDeps] | undefined;
    const r = await runScripted(k, 5, [], {
      edit: (q, d) => (kept = [{ ...q, placement: { ...q.placement, workspace: [absent] } }, d]),
    });
    if (!kept) {
      throw new Error("the run was not built");
    }
    const [request, deps] = kept;
    expect(r.exit).toMatchObject({
      kind: "suspended",
      stop: "recording-degraded",
      error: { code: "root_ambiguous" },
    });
    const kinds = kindsOf(r.events ?? []);
    expect(kinds).not.toContain("model.call.requested");
    expect(kinds).not.toContain("instruction.discovered");
    expect(k.bodies).toHaveLength(0);
    const before = await eventsOf(k, request.run);
    expect(before.length).toBeGreaterThan(0);
    const resumed = await resumeComposedRun(request, deps);
    expect(resumed.ok ? "resumed" : (resumed.error as { code?: string }).code).toBe(
      "instruction_not_bound",
    );
    expect(await eventsOf(k, request.run)).toHaveLength(before.length);
  });
});

describe("a declared workspace, materialised before the compile (AC3)", () => {
  it("binds and renders the workspace's nested AGENTS.md, and its first request carries no materialisation", async () => {
    const { k, r } = await materialized("set-declared", 6, {
      "a.txt": "a\n",
      "sub/AGENTS.md": `${NESTED_TEXT}\n`,
    });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const events = r.events ?? [];
    const kinds = kindsOf(events);
    // The materialisation's effect is the run's first, settled before the compile and the first
    // request.
    // Its settle names `sandbox`'s reserved id, the one `context`'s fold rule reads (ADR-319).
    const intents = ofKind(events, "effects.effect.intended");
    expect((intents[0]?.payload as { tool: { id: string } }).tool.id).toBe(MATERIALIZE_TOOL);
    const [settled] = ofKind(events, "effects.effect.settled");
    expect((settled?.payload as { outcome: { tool: string } }).outcome.tool).toBe(MATERIALIZE_TOOL);
    expect(ofKind(events, "sandbox.workspace.materialized")).toHaveLength(1);
    expect(kinds.indexOf("sandbox.workspace.materialized")).toBeLessThan(
      kinds.indexOf("instruction.discovered"),
    );
    expect(kinds.indexOf("instruction.discovered")).toBeLessThan(
      kinds.indexOf("model.call.requested"),
    );
    const [discovered] = ofKind(events, "instruction.discovered");
    expect((discovered?.payload as { loaded: unknown[] }).loaded).toHaveLength(1);
    const first = text(k.bodies[0]);
    expect(count(first, NESTED_TEXT)).toBe(1);
    expect(first).not.toContain("workspaceManifest");
  });
});
