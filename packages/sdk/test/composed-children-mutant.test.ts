import "./no-network.js";
// T94k AC2's mutant (ADR-319): with the compile's content port dropping the stored set's
// `children`, as a port that ignores the declared option would, no record references a bound file's
// content, the store never commits it, and deliverable 1's first case fails `content_missing`
// before any request.
import { mkdirSync, writeFileSync } from "node:fs";
import type { ContentRef } from "@heniochos/contracts";
import type * as InstructionsPart from "@heniochos/instructions";
import { describe, expect, it, vi } from "vitest";
import { KINDS } from "./approval-support.js";
import { composed, install, ofKind, runScripted } from "./composed-support.js";

vi.mock("@heniochos/instructions", async (original) => {
  const m = await original<typeof InstructionsPart>();
  return {
    ...m,
    compileInstructions: (
      selection: Parameters<typeof m.compileInstructions>[0],
      deps: Parameters<typeof m.compileInstructions>[1],
      options?: Parameters<typeof m.compileInstructions>[2],
    ) =>
      m.compileInstructions(
        selection,
        {
          ...deps,
          content: {
            read: (ref, o) => deps.content.read(ref, o),
            capture: (input, o) => {
              const { children: _dropped, ...rest } = o ?? {};
              return deps.content.capture(input, rest);
            },
          },
        },
        options,
      ),
  };
});

describe("the stored set's children, dropped by the content port (AC2's mutant)", () => {
  it("fails the first request content_missing: the bound file's content was never committed", async () => {
    const k = await composed("children-mutant");
    install(k.w, KINDS);
    const root = `${k.w.root}/workspace/sub`;
    mkdirSync(root, { recursive: true });
    writeFileSync(`${root}/AGENTS.md`, "t94k fixture nested guidance\n");
    const r = await runScripted(k, 1, []);
    // The projection's context tier refuses `content_missing` (`context`'s `readTexts`), which the
    // kernel ends the run with as `failed/internal` before any request is sent.
    expect(r.exit?.outcome).toMatchObject({ kind: "failed", reason: "internal" });
    expect(k.bodies).toHaveLength(0);
    const [discovered] = ofKind(r.events ?? [], "instruction.discovered");
    const store = k.c.store();
    const reader = store.ok ? store.value.ledger.reader : undefined;
    const stored = await reader?.content((discovered?.payload as { stored: ContentRef }).stored);
    const [entry] = (
      JSON.parse(new TextDecoder().decode(stored?.state === "ok" ? stored.bytes : undefined)) as {
        items: { item: { path: ContentRef; scope: { base: ContentRef }; content: ContentRef } }[];
      }
    ).items;
    const states = await Promise.all(
      [entry?.item.path, entry?.item.scope.base, entry?.item.content].map(
        async (ref) => (await reader?.content(ref as ContentRef))?.state,
      ),
    );
    expect(states).toEqual(["missing", "missing", "missing"]);
  });
});
