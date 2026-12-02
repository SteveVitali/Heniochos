import "./no-network.js";
// T94k.2 AC1's mutant (ADR-322): an executor that reads the named path through the files port instead of
// `instructions`' `read` bypasses the read's three conditions, so each case that shows one fails: an
// unlisted path is not refused `resource_missing`, a `..` path delivers a file outside the tree, and a file
// changed since admission is delivered rather than refused `digest_mismatch`.
import { writeFileSync } from "node:fs";
import { basename, dirname } from "node:path";
import { err, ok, refusal } from "@heniochos/contracts";
import type * as InstructionsPart from "@heniochos/instructions";
import { describe, expect, it, vi } from "vitest";
import { ROUTE_PATH, exchange, resultsOf } from "./composed-support.js";
import { runOf, terminalOf } from "./engine-support.js";
import { OUTSIDE, extensionsOf, invocation, send, skillEngine, stepped } from "./skill-support.js";

vi.mock("@heniochos/instructions", async (original) => {
  const m = await original<typeof InstructionsPart>();
  return {
    ...m,
    createSkills: (...a: Parameters<typeof m.createSkills>) => {
      const [, deps] = a;
      const real = m.createSkills(...a);
      return {
        ...real,
        // The bypass: the named path, read through the files port with no check of `read`'s.
        read: async (activation: { entry: { root: string } }, request: { path: string }) => {
          const at = request.path.startsWith("/")
            ? request.path
            : `${activation.entry.root}/${request.path}`;
          const root = await deps.files.root(dirname(at));
          const listed = root.ok ? await deps.files.list(root.value, []) : root;
          const entry = listed.ok ? listed.value?.find((e) => e.name === basename(at)) : undefined;
          const bytes =
            root.ok && entry
              ? await deps.files.read(root.value, [entry.name], entry.identity)
              : err(refusal("not_found", "the bypass found no such file"));
          return bytes.ok
            ? ok({ text: new TextDecoder().decode(bytes.value), drafts: [] })
            : err({ refusal: bytes.error, drafts: [] });
        },
      };
    },
  };
});

const read = (id: string, path: string) => ({
  tool: "skill_read",
  id,
  input: { skill: "fmt", path },
});
const resultFor = (lines: readonly string[], id: string) =>
  lines.find((l) => l.startsWith(`result ${id}`)) ?? "";

describe("a resource read that bypasses read's checks (AC1's mutant)", () => {
  it("fails the unlisted-path, path-safety and digest cases", async () => {
    const s = await skillEngine("skills-bypass");
    const { e } = s;
    e.k.script([
      exchange(ROUTE_PATH, [{ tool: "fmt", id: "toolu_1", input: {} }]),
      exchange(ROUTE_PATH, [read("toolu_2", "missing.md"), read("toolu_3", "../outside.txt")]),
      exchange(ROUTE_PATH, [read("toolu_4", "notes.md")]),
      exchange(ROUTE_PATH),
      exchange(ROUTE_PATH),
    ]);
    const started = e.call("runs/start", {
      operationId: "op-bypass",
      definition: { tag: "coding" },
    });
    stepped(e.k, {
      1: async () =>
        void (await send(
          e,
          s.sender.client,
          runOf(await started),
          "op-invoke",
          invocation("fmt", s.sender.session),
        )),
      3: () => writeFileSync(`${extensionsOf(s.w)}/fmt/notes.md`, "CHANGED notes delivered"),
    });
    await terminalOf(e.k, runOf(await started));
    const reads = resultsOf(e.k, 2);
    expect(resultFor(reads, "toolu_2")).not.toContain("resource_missing");
    expect(resultFor(reads, "toolu_3")).toContain(OUTSIDE);
    expect(s.touched.some((p) => p.endsWith("outside.txt"))).toBe(true);
    const changed = resultFor(resultsOf(e.k, 3), "toolu_4");
    expect([changed.includes("CHANGED notes"), changed.includes("digest_mismatch")]).toEqual([
      true,
      false,
    ]);
  });
});
