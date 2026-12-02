import "./no-network.js";
// T94k deliverable 2's instructions half (REQ-KRN-701, REQ-POS-204; ADR-319): `compileInstructions`
// captures the stored set last, naming as its children every content ref the set holds (each item's
// path, scope base, body and label, and the targets), through `ContentPort.capture`'s declared
// option. Over a content port that commits a capture only with an append that references it, and
// its children with it, as the ledger's does, `resumeInstructions` reads back each item's scope
// base and body once `instruction.discovered` commits. Files live in a per-test temporary tree,
// deleted at teardown.
import type { ContentRef } from "@heniochos/contracts";
import type { ContentInput, ContentResult, EventDraft } from "@heniochos/contracts/run";
import {
  type ContentPort,
  compileInstructions,
  nodeFiles,
  resumeInstructions,
} from "@heniochos/instructions";
import { afterEach, describe, expect, it } from "vitest";
import { GENERATION, RUN, contentStore, rig, tree } from "./support.js";

const FILES = {
  "AGENTS.md": "t94k fixture root guidance\n",
  "sub/AGENTS.md": "t94k fixture nested guidance\n",
};
const trees: ReturnType<typeof tree>[] = [];
afterEach(() => {
  for (const t of trees.splice(0)) {
    t.done();
  }
});
const select = (root: string) => ({
  roots: [{ id: "root-1", path: root }],
  workspace: "untrusted" as const,
  generation: GENERATION,
});
const isRef = (v: unknown): v is ContentRef =>
  typeof v === "object" &&
  v !== null &&
  (v as { digestDomain?: unknown }).digestDomain === "keyed-content@1";
/** Every content ref a value holds, at any depth. */
const refsOf = (v: unknown, out: ContentRef[] = []): ContentRef[] => {
  if (isRef(v)) {
    out.push(v);
  } else if (typeof v === "object" && v !== null) {
    Object.values(v).forEach((x) => refsOf(x, out));
  }
  return out;
};

/** A port that stages each capture and commits it, children too, once an append references it. */
function stagedPort() {
  const sealed = contentStore();
  const staged = new Map<string, readonly string[]>();
  const committed = new Set<string>();
  const port: ContentPort = {
    async capture(input: ContentInput, options) {
      const c = await sealed.capture(input);
      if (c.ok) {
        staged.set(
          c.value.ref.digest,
          (options?.children ?? []).map((x) => x.digest),
        );
      }
      return c;
    },
    async read(ref: ContentRef): Promise<ContentResult> {
      return committed.has(ref.digest) ? sealed.read(ref) : { state: "missing" };
    },
  };
  const commit = (drafts: readonly EventDraft[]) => {
    const add = (d: string): void => {
      if (!committed.has(d) && staged.has(d)) {
        committed.add(d);
        staged.get(d)?.forEach(add);
      }
    };
    refsOf(drafts.map((d) => d.payload)).forEach((r) => add(r.digest));
  };
  return { port, commit };
}

describe("the stored set's children (T94k deliverable 2)", () => {
  it("captures the stored set last, naming every item's path, scope base, body and label, and the targets, as its children", async () => {
    const t = tree(FILES);
    trees.push(t);
    const seen: { input: ContentInput; children: readonly string[] }[] = [];
    const sealed = contentStore();
    const content: ContentPort = {
      capture: async (input, options) => (
        seen.push({ input, children: (options?.children ?? []).map((x) => x.digest) }),
        sealed.capture(input)
      ),
      read: (ref) => sealed.read(ref),
    };
    const r = await compileInstructions(select(t.root), { files: nodeFiles(), content });
    expect(r.ok).toBe(true);
    if (!r.ok) {
      return;
    }
    const { set } = r.value.bound;
    expect(set.items).toHaveLength(2);
    const stored = seen.at(-1);
    expect(new TextDecoder().decode(stored?.input.bytes)).toContain('"items"');
    const held = new Set(refsOf(set.items).map((x) => x.digest));
    expect(new Set(stored?.children)).toEqual(held);
    for (const { item, label } of set.items) {
      for (const ref of [item.path, item.scope.base, item.scope.targets, item.content, label]) {
        expect(stored?.children).toContain(ref.digest);
      }
    }
    // Only the stored set names children.
    expect(seen.slice(0, -1).every((s) => s.children.length === 0)).toBe(true);
  });

  it("over a port that commits only referenced captures and their children, resumes each item's scope base and body once instruction.discovered commits", async () => {
    const t = tree(FILES);
    trees.push(t);
    const { port, commit } = stagedPort();
    const r = await compileInstructions(select(t.root), { files: nodeFiles(), content: port });
    if (!r.ok) {
      throw new Error(r.error.code);
    }
    const run = rig();
    commit(r.value.drafts);
    await run.append(r.value.drafts);
    const resumed = await resumeInstructions(run.ledger, RUN, {
      content: port,
      roots: r.value.bound.roots,
    });
    expect(resumed.ok ? resumed.value.bound.digest : resumed.error.code).toBe(r.value.bound.digest);
    const texts = await Promise.all(
      (resumed.ok ? resumed.value.bound.set.items : []).map(async ({ item }) => {
        const [base, body] = [await port.read(item.scope.base), await port.read(item.content)];
        return [base, body].map((x) =>
          x.state === "ok" ? new TextDecoder().decode(x.bytes) : x.state,
        );
      }),
    );
    expect(texts).toEqual([
      ["", FILES["AGENTS.md"]],
      ["sub", FILES["sub/AGENTS.md"]],
    ]);
    expect(resumed.ok && resumed.value.bound.sources).toHaveLength(2);
  });
});
