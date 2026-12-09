import "./no-network.js";
// FIX.2 AC8 (ADR-361 decisions 7 and 8; REQ-SEC-100, K3 §6.2): the tools' `write` over the real macOS
// handle. `createMacosBackend` is built over roots under the case's own temporary root, with a
// read-write workspace profile and no command run, as `sandbox`'s test support builds one, and
// `codingTools` composes over its handle. A pre-image moved between the tool's read and the handle's
// write settles `precondition_failed`, the file keeping the case's bytes; the control writes the
// model's. The file builds no host port and reads neither the real home nor the environment.
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Digest, Id, JsonObject, RecordRef, RunRef, StoreScope } from "@heniochos/contracts";
import { CREDENTIAL_LISTS, type SandboxProfile } from "@heniochos/contracts/authority";
import type { ExecHandle, HolderGeneration } from "@heniochos/contracts/compute";
import { createMacosBackend } from "@heniochos/sandbox/macos";
import { createFakeLedger } from "@heniochos/testkit";
import { codingTools } from "@heniochos/tools";
import { afterEach, describe, expect, it } from "vitest";

const SCOPE = {
  deployment: "fixture",
  tenant: "fixture",
  store: "fixture",
  storeEpoch: 0,
} as StoreScope;
const RUN = { scope: SCOPE, run: "run-fix2-ac8" } as RunRef;
const FENCE = { holder: "holder-1", generation: 1 } as HolderGeneration;
const PLACEMENT = "placement-ac8" as Id<"placement">;
const MODEL = "the model's bytes\n";
const MOVED = "the case's bytes, written between the read and the write\n";
const sha = (s: string) => `sha256:${createHash("sha256").update(s).digest("hex")}` as Digest;
/** A spill seam as `tools`' cases pass one; a `write` never spills, so any call fails the case. */
const unused = async (): Promise<never> => {
  throw new Error("this case never spills");
};
const SPILL = { store: unused, bind: unused, read: unused };

let dir: string | undefined;
afterEach(() => {
  if (dir) {
    rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  }
});
/** The macOS handle over a read-write workspace with `src/a.txt` present, and the workspace. */
async function handleOf() {
  dir = realpathSync(mkdtempSync(join(tmpdir(), "hl-ac8-")));
  const at = (...p: string[]) => join(dir as string, ...p);
  for (const d of [
    "home",
    "admission",
    "state",
    "custody",
    "keystore",
    "secrets",
    "temp",
    "ws/src",
  ]) {
    mkdirSync(at(d), { recursive: true });
  }
  writeFileSync(at("ws", "src", "a.txt"), "the file before the call\n");
  const ledger = createFakeLedger({ scope: SCOPE });
  const record = async (body: object): Promise<RecordRef> => {
    const r = await ledger.sink(RUN).append([
      {
        kind: "sandbox.fence.applied",
        schema: { id: "heniochos/sandbox-fence-applied@1", digest: `sha256:${"f".repeat(64)}` },
        payload: JSON.parse(JSON.stringify(body)) as JsonObject,
      },
    ]);
    return { stream: { kind: "run", ref: RUN }, seq: r.last, hash: r.head.hash } as RecordRef;
  };
  const b = createMacosBackend(
    {
      roots: {
        home: at("home"),
        admission: at("admission"),
        state: at("state"),
        heniochos: { custody: at("custody"), keystore: at("keystore"), secrets: at("secrets") },
      },
      temp: at("temp"),
    },
    { record, environment: {} },
  );
  const ws = at("ws");
  const profile = {
    placement: PLACEMENT,
    grantSet: `sha256:${"a".repeat(64)}`,
    fs: {
      read: { allow: [{ path: ws, match: "subtree" }], deny: [], unmatched: "ask" },
      write: { allow: [{ path: ws, match: "subtree" }], deny: [] },
      forbid: [...CREDENTIAL_LISTS],
    },
  } as SandboxProfile;
  const request = { run: RUN, placement: PLACEMENT, fence: FENCE, profile };
  const ref = await b.create(request);
  if ("kind" in ref) {
    throw new Error(`create refused: ${ref.code}`);
  }
  const h = await b.setup(ref, request);
  if ("kind" in h && h.kind === "refused") {
    throw new Error(`setup refused: ${h.code}`);
  }
  return { h: h as ExecHandle, ws };
}
const write = (ws: string, exec: ExecHandle) =>
  codingTools({ root: ws, fence: FENCE, environment: {} }, { spill: SPILL }).run(
    { tool: "write", args: { path: "src/a.txt", content: MODEL } },
    { exec },
  );

describe("AC8: the tools' write over the macOS handle", () => {
  it("settles a pre-image moved between the read and the write as precondition_failed", async () => {
    const { h, ws } = await handleOf();
    const file = join(ws, "src", "a.txt");
    const moving: ExecHandle = {
      ...h,
      readFile: async (path, options) => {
        const r = await h.readFile(path, options);
        writeFileSync(file, MOVED);
        return r;
      },
    };
    const r = await write(ws, moving);
    expect(r).toMatchObject({ kind: "error", errorClass: "precondition_failed" });
    expect(r.kind === "error" ? r.message : "").toBe(
      "src/a.txt changed between its read and the write; nothing was written",
    );
    expect(readFileSync(file, "utf8")).toBe(MOVED);
  });

  it("writes the model's bytes through the unwrapped handle, with the handle's post-image", async () => {
    const { h, ws } = await handleOf();
    const r = await write(ws, h);
    expect(r).toMatchObject({
      kind: "result",
      structured: { path: "src/a.txt", post: sha(MODEL) },
    });
    expect(r.kind === "result" ? r.content : "").toContain(`post-image ${sha(MODEL)}`);
    expect(readFileSync(join(ws, "src", "a.txt"), "utf8")).toBe(MODEL);
  });
});
