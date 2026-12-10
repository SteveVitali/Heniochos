import "./no-network.js";
// T95b AC2 and AC5's module scan: the diff view (REQ-DX-311's C0 slice) over T95a.1's composed
// world. The run writes and edits a file and runs a shell command, which `testkit`'s fake exec runs
// no shell for: the harness's own change to the workspace stands in for what the command may have
// written.
// - **The byte checks.** Every workspace file, every run's records and the store's database and its
//   write-ahead log are the same bytes before and after the view.
// - **The mutants.** A view that reads the workspace to show its current state, a view that
//   restores the changed file, completeness forced `complete`, and a module that reads a file or a
//   process.
import { readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { type DiffView, diffLines, requestFlow } from "../src/index.js";
import type { Captured } from "./flow-support.js";
import { answer, composedWorld, recordsOf, sessionOf, until } from "./composed-world.js";

type Run = Parameters<typeof recordsOf>[1];
const CALLS = [
  { tool: "write", id: "toolu_1", input: { path: "notes.txt", content: "alpha\n" } },
  {
    tool: "edit",
    id: "toolu_2",
    input: { path: "notes.txt", edits: [{ old_text: "alpha", new_text: "beta" }] },
  },
  { tool: "shell", id: "toolu_3", input: { argv: ["/bin/sh", "-c", "echo made > made.txt"] } },
];
/** Every file under `dir`, by its path below it, with its bytes. */
function filesUnder(dir: string, keep = (_name: string) => true): Map<string, string> {
  const entries = readdirSync(dir, { recursive: true, withFileTypes: true });
  const files = entries.filter((f) => f.isFile() && keep(f.name));
  return new Map(
    files.map((f) => {
      const path = join(f.parentPath, f.name);
      return [path.slice(dir.length), readFileSync(path).toString("base64")];
    }),
  );
}
/**
 * What a recorded-effects view shows of this run, and the workspace left as the harness made it.
 */
function diffIssues(view: DiffView, recorded: readonly string[]): string[] {
  const shown = view.paths.map((p) => p.path);
  const named = view.unpatched.map((e) => e.tool);
  return [
    shown.every((p) => recorded.includes(p)) || `shown beyond the records: ${shown.join()}`,
    !diffLines(view).some((l) => l.includes("made.txt")) || "the workspace's current file shown",
    view.completeness === "incomplete" || "completeness not incomplete",
    named.includes("shell") || "the shell effect not named",
  ].filter((issue): issue is string => issue !== true);
}
async function startCoding(e: Captured): Promise<Run> {
  const started = await sessionOf(e).runs.start({
    operationId: "op-diff",
    definition: { tag: "coding" },
  } as never);
  if (started.kind !== "result" || started.value.class !== "success") {
    throw new Error(JSON.stringify(started));
  }
  return (started.value.receipt.result as { readonly run: Run }).run;
}

describe("the diff view over the composed world (AC2)", () => {
  it("lists the recorded effects, marks the shell effect incomplete, and reads no workspace", async () => {
    const cw = composedWorld("diff", [answer("Working", CALLS), answer("Done")], { check: true });
    const e = await cw.start();
    const run = await startCoding(e);
    await until(async () =>
      (await recordsOf(e, run)).some((r) => r.kind === "ledger.run.completed"),
    );
    // The harness's change, outside the run: what the shell command may have written.
    writeFileSync(join(cw.workspace, "made.txt"), "made\n");
    const store = (name: string) => name === "ledger.db" || name === "ledger.db-wal";
    const before = {
      workspace: filesUnder(cw.workspace),
      records: await recordsOf(e, run),
      store: filesUnder(cw.world.home, store),
    };
    expect(before.store.size).toBe(2);

    const answered = await requestFlow(e.engine, sessionOf(e), "diff", { run });
    if (!answered.ok) {
      throw new Error(answered.error.code);
    }
    const view = answered.value as DiffView;
    expect(filesUnder(cw.workspace)).toEqual(before.workspace);
    expect(await recordsOf(e, run)).toEqual(before.records);
    expect(filesUnder(cw.world.home, store)).toEqual(before.store);

    const posts = before.records.flatMap((r) => {
      const marker = (r.payload as { precondition?: { pre: string; post: string } }).precondition;
      return r.kind === "effects.effect.dispatched" && marker ? [marker] : [];
    });
    expect(posts.map((p) => p.pre)).toEqual(["absent", posts[0]?.post]);
    expect(view).toMatchObject({
      mode: "recorded-effects",
      base: {},
      paths: [{ path: "notes.txt", base: "absent", head: posts[1]?.post, effects: [1, 2] }],
      changedPaths: 1,
      completeness: "incomplete",
      stale: false,
      unknown: [],
      workspace: "not-shown",
    });
    expect(view.effects.map((x) => [x.tool, x.outcome])).toEqual([
      ["write", "ok"],
      ["edit", "ok"],
      ["shell", "ok"],
      ["verify.test-command", "ok"],
    ]);
    expect(view.unpatched.map((x) => x.tool)).toEqual(["shell", "verify.test-command"]);
    expect(diffLines(view)).toContain("current workspace: not shown (C0 serves no runs/diff)");
    expect(diffIssues(view, ["notes.txt"])).toEqual([]);

    const current = await requestFlow(e.engine, sessionOf(e), "diff-workspace", { run });
    expect(current).toMatchObject({
      ok: false,
      error: { code: "engine/feature_unavailable", missing: "runs/diff (workspace-current)" },
    });

    // The mutants: the workspace's current state shown, completeness forced, the change restored.
    const reading = { ...view, paths: [...view.paths, { path: "made.txt", base: "", head: "" }] };
    expect(diffIssues(reading as DiffView, ["notes.txt"])).not.toEqual([]);
    expect(diffIssues({ ...view, completeness: "complete" }, ["notes.txt"])).not.toEqual([]);
    rmSync(join(cw.workspace, "made.txt"));
    expect(filesUnder(cw.workspace)).not.toEqual(before.workspace);
  });
});

describe("the diff view's module scan (AC5)", () => {
  const SRC = fileURLToPath(new URL("../src/diff-view.ts", import.meta.url));
  /** File-system, process and host-binding names, which the module never uses. */
  const BANNED =
    /^(?:fs|process|require|readFile\w*|writeFile\w*|spawn\w*|exec\w*|fork|workspaceFile|freshWorkspace|host)$/u;
  const findings = (text: string) => {
    const out: string[] = [];
    const visit = (node: ts.Node) => {
      if (ts.isIdentifier(node) && BANNED.test(node.text)) {
        out.push(node.text);
      }
      if (ts.isStringLiteral(node) && node.text.startsWith("node:")) {
        out.push(node.text);
      }
      ts.forEachChild(node, visit);
    };
    visit(ts.createSourceFile("diff-view.ts", text, ts.ScriptTarget.Latest, true));
    return out;
  };

  it("uses no file-system or process API, and a mutant that does fails", () => {
    const text = readFileSync(SRC, "utf8");
    expect(findings(text)).toEqual([]);
    const mutant = `import { readFileSync } from "node:fs";\n${text}\nexport const now = () => readFileSync(process.cwd());\n`;
    expect(findings(mutant)).toEqual(["readFileSync", "node:fs", "readFileSync", "process"]);
  });
});
