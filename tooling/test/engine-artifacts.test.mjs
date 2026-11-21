// T77 AC1 (REQ-DX-250, -251, -253; ADR-256): the engine registry's six generated artifacts are
// committed and equal a regeneration; a seeded one-byte difference in any of them fails the check, as
// does a missing one; and the coverage check fails on an action-less method, a method with no recorded
// transcript exchange or reference entry, and an undocumented frame type or error code.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import {
  OUTPUTS,
  RECORDED,
  checkEngineArtifacts,
  coverage,
  loadRegistry,
} from "../engine/generate.mjs";

const reg = await loadRegistry(REPO_ROOT);
const committed = (p) => readFileSync(join(REPO_ROOT, p), "utf8");
const codes = (fs) => fs.map((f) => `${f.code} ${f.path}`);
const recorded = () =>
  new Set(JSON.parse(committed(RECORDED)).exchanges.map((x) => x.request.method));
const base = () => ({
  methods: reg.ENGINE_METHODS,
  exempt: reg.EXEMPT_METHODS,
  frames: reg.FRAME_TYPES,
  errors: reg.ENGINE_ERRORS,
  recorded: recorded(),
  reference: committed(OUTPUTS.reference),
});
/** Every `$ref` in `doc` that names no definition under `prefix`. */
const dangling = (doc, defs, prefix) =>
  [...JSON.stringify(doc).matchAll(/"\$ref":"([^"]+)"/g)]
    .map(([, r]) => r)
    .filter((r) => !r.startsWith(prefix) || !Object.hasOwn(defs, r.slice(prefix.length)));

describe("the engine's generated artifacts", () => {
  it("are committed, equal a regeneration, and cover every method, frame and error", async () => {
    expect(await checkEngineArtifacts(REPO_ROOT, { reg })).toEqual([]);
  });
  it("fail on a seeded one-byte difference in each artifact, and on a missing one", async () => {
    for (const path of Object.values(OUTPUTS)) {
      const read = (p) => {
        const text = committed(p);
        return p === path ? `${text.slice(0, 40)}#${text.slice(41)}` : text;
      };
      expect(codes(await checkEngineArtifacts(REPO_ROOT, { read, reg })), path).toEqual([
        `engine-artifact-drift ${path}`,
      ]);
    }
    const read = (p) => (p === OUTPUTS.openapi ? null : committed(p));
    expect(codes(await checkEngineArtifacts(REPO_ROOT, { read, reg }))).toEqual([
      `engine-artifact-missing ${OUTPUTS.openapi}`,
    ]);
  });
  it("fail coverage on an action-less, untranscribed or undocumented method, frame or error", () => {
    expect(coverage(base())).toEqual([]);
    const actionless = reg.ENGINE_METHODS.map((m) =>
      m.name === "runs/get" ? { ...m, action: "none" } : m,
    );
    expect(codes(coverage({ ...base(), methods: actionless }))).toEqual([
      `engine-method-actionless ${OUTPUTS.reference}`,
    ]);
    const missing = recorded();
    missing.delete("runs/cancel");
    expect(codes(coverage({ ...base(), recorded: missing }))).toEqual([
      `engine-method-untranscribed ${RECORDED}`,
    ]);
    const text = committed(OUTPUTS.reference);
    const cut = (needle) => ({ ...base(), reference: text.replace(needle, "") });
    expect(codes(coverage(cut("### `runs/close`")))).toEqual([
      `engine-method-undocumented ${OUTPUTS.reference}`,
    ]);
    expect(codes(coverage(cut("| `evicted` |")))).toEqual([
      `engine-frame-undocumented ${OUTPUTS.reference}`,
    ]);
    expect(codes(coverage(cut("| `engine/conflict` |")))).toEqual([
      `engine-error-undocumented ${OUTPUTS.reference}`,
    ]);
  });
  it("are a 2020-12 bundle and an OpenAPI 3.1 document whose references all resolve", async () => {
    const { isSchema2020 } = await import(
      pathToFileURL(join(REPO_ROOT, "packages/contracts/dist/index.js")).href
    );
    const bundle = JSON.parse(committed(OUTPUTS.bundle));
    expect(isSchema2020(bundle)).toBe(true);
    expect(dangling(bundle, bundle.$defs, "#/$defs/")).toEqual([]);
    const api = JSON.parse(committed(OUTPUTS.openapi));
    expect(api.openapi).toBe("3.1.0");
    expect(dangling(api, api.components.schemas, "#/components/schemas/")).toEqual([]);
    const routed = reg.ENGINE_METHODS.filter((m) => m.http !== "rpc-only").map((m) => m.client);
    const ops = Object.values(api.paths).flatMap((p) => Object.values(p).map((o) => o.operationId));
    expect(ops.sort()).toEqual(["rpc", ...routed].sort());
  });
  it("cite no spec text, line or digest, so a spec amendment never drifts them", () => {
    for (const path of Object.values(OUTPUTS)) {
      expect(committed(path), path).not.toMatch(/canonical_spec|§|REQ-[A-Z]+-\d|[A-Z]\d+:\d+/);
    }
  });
});
