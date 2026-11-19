// T27 AC4 (REQ-KRN-211): compose has no exec path. Its graph edges and manifest name `contracts` alone,
// its source imports nothing that can start a process or a worker, and its API report exports no
// function that takes or returns an exec handle, request or process: an executable a plan references
// leaves compose only as `SandboxedExecRequest` data.
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const DIR = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(`${DIR}${p}`, "utf8");

describe("compose has no exec path (AC4)", () => {
  it("its manifest and graph row name contracts alone, at C0", () => {
    const m = JSON.parse(read("package.json")) as Record<
      string,
      Record<string, string> | undefined
    >;
    expect(
      Object.keys({ ...m["dependencies"], ...m["peerDependencies"], ...m["optionalDependencies"] }),
    ).toEqual(["@heniochos/contracts"]);
    const row = read("../../docs/2_canonical_spec_artifacts/package-graph.csv")
      .split("\n")
      .find((l) => l.startsWith("compose,"));
    expect(row?.split(",")[6]).toBe("contracts;documents@C1");
  });

  it("its source imports only contracts and its own modules: no process, worker or sandbox module", () => {
    const specifiers = readdirSync(`${DIR}src`).flatMap((f) =>
      [...read(`src/${f}`).matchAll(/from "([^"]+)"/g)].map((x) => x[1] as string),
    );
    expect(specifiers.length).toBeGreaterThan(0);
    expect(
      specifiers.filter(
        (s) => !s.startsWith("./") && !/^@heniochos\/contracts(\/[a-z]+)?$/.test(s),
      ),
    ).toEqual([]);
    expect(
      readdirSync(`${DIR}src`).filter((f) =>
        /child_process|worker_threads|node:vm|new Function|\beval\(/.test(read(`src/${f}`)),
      ),
    ).toEqual([]);
  });

  it("no export takes or returns an exec handle or request; the executable leaves as data", () => {
    const exports = (
      JSON.parse(read("api/index.api.json")) as {
        exports: Record<string, { kind: string; signature: string[] }>;
      }
    ).exports;
    const callable = Object.entries(exports).filter(
      ([, e]) => e.kind === "function" || e.kind === "const",
    );
    expect(callable.length).toBeGreaterThan(0);
    for (const [name, e] of callable)
      expect(e.signature.join("\n"), name).not.toMatch(
        /ExecHandle|ExecRequest|ChildProcess|Worker\b/,
      );
    expect(exports["SandboxedExecRequest"]?.kind).toBe("interface");
    expect(exports["SandboxedExecRequest"]?.signature.join("\n")).toMatch(
      /readonly effect: "sandboxed-exec";[\s\S]*readonly argv: readonly string\[\];/,
    );
  });
});
