// AC4 (REQ-DX-131): the factory convention on the reference part, and the contracts major
// (REQ-DX-108, runtime half: a part loaded against an incompatible major refuses).
import fs, { readFileSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { describe, expect, it } from "vitest";
import { CONTRACTS_MAJOR, RefusedError, requireContractsMajor } from "../src/index.js";
import { type KvDeps, createKv, memoryStore } from "./fixtures/reference-part.js";
import { PACKAGE_DIR } from "./support/node.js";

/** Stubs environment, file and global-registry access to throw while `fn` runs, and the clock, ids and randomness defaults too. */
function denyAmbient<T>(fn: () => T): T {
  const undo: (() => void)[] = [];
  const deny = (what: string) => () => {
    throw new Error(`ambient access: ${what}`);
  };
  const swap = (obj: object, key: string, value: unknown) => {
    const saved = Object.getOwnPropertyDescriptor(obj, key);
    Object.defineProperty(obj, key, {
      configurable: true,
      ...(typeof value === "function" && key === "env"
        ? { get: value as () => never }
        : { writable: true, value }),
    });
    undo.push(() =>
      saved ? Object.defineProperty(obj, key, saved) : Reflect.deleteProperty(obj, key),
    );
  };
  swap(process, "env", deny("process.env"));
  for (const k of [
    "readFileSync",
    "readFile",
    "existsSync",
    "statSync",
    "readdirSync",
    "openSync",
    "accessSync",
  ]) {
    swap(fs, k, deny(`fs.${k}`));
  }
  syncBuiltinESMExports();
  swap(Symbol, "for", deny("Symbol.for"));
  for (const [obj, key] of [
    [Date, "now"],
    [Math, "random"],
    [crypto, "randomUUID"],
    [performance, "now"],
  ] as const) {
    swap(obj, key, deny(key));
  }
  const globals = Reflect.ownKeys(globalThis).length;
  try {
    return fn();
  } finally {
    for (const u of undo.reverse()) {
      u();
    }
    syncBuiltinESMExports();
    expect(Reflect.ownKeys(globalThis).length).toBe(globals);
  }
}

const injected = (): Required<Pick<KvDeps, "clock" | "ids" | "random">> => {
  let n = 0;
  return {
    clock: { now: () => 1_700_000_000_000 },
    ids: { next: () => `id-${++n}` },
    random: { next: () => 0.25 },
  };
};

describe("createX(config, deps) (REQ-DX-131)", () => {
  it("constructs reading no environment, file or global registry, and runs on the injected clock, ids and randomness", async () => {
    const store = memoryStore();
    store.data.set("p:k", "v");
    const kv = denyAmbient(() => createKv({ capacity: 2, prefix: "p:" }, { store, ...injected() }));
    const found = await denyAmbient(() => kv.get("k"));
    expect(found).toEqual({ kind: "found", value: "v", at: 1_700_000_000_000, id: "id-1" });
    expect(denyAmbient(() => kv.sample())).toBe(0.25);
  });

  it("falls back to the real clock, ids and randomness when none is injected", async () => {
    const store = memoryStore();
    store.data.set("k", "v");
    const before = Date.now();
    const found = await createKv({ capacity: 1 }, { store }).get("k");
    expect(found.kind === "found" && found.at >= before && /^[0-9a-f-]{36}$/.test(found.id)).toBe(
      true,
    );
  });

  it.each([
    ["a missing seam", { capacity: 1 }, {}, "ref-kv/seam_missing", ["deps", "store"]],
    ["no deps at all", { capacity: 1 }, undefined, "ref-kv/seam_missing", ["deps", "store"]],
    [
      "a seam that is not an object",
      { capacity: 1 },
      { store: "memory" },
      "ref-kv/seam_missing",
      ["deps", "store"],
    ],
    [
      "config failing its schema",
      { capacity: 0 },
      { store: memoryStore() },
      "ref-kv/config_invalid",
      ["config", "capacity"],
    ],
    [
      "config with an unknown key",
      { capacity: 1, colour: "CAPTURED-crimson" },
      { store: memoryStore() },
      "ref-kv/config_invalid",
      ["config", "colour"],
    ],
    [
      "config that is not JSON data",
      { capacity: 1, prefix: new Date(0) },
      { store: memoryStore() },
      "ref-kv/config_invalid",
      ["config", "prefix"],
    ],
    [
      "config that passes its schema but is not I-JSON",
      { capacity: 2 ** 53 },
      { store: memoryStore() },
      "ref-kv/config_invalid",
      ["config", "capacity"],
    ],
  ])("throws RefusedError with a typed Refusal for %s", (_case, config, deps, code, path) => {
    const thrown = (() => {
      try {
        createKv(config, deps as KvDeps);
      } catch (e) {
        return e;
      }
      return null;
    })();
    expect(thrown).toBeInstanceOf(RefusedError);
    const e = thrown as RefusedError;
    expect([e.code, e.refusal.kind, e.refusal.path]).toEqual([code, "refused", path]);
    expect(e.refusal.code).toBe(code.split("/")[1]);
    expect(JSON.stringify(e)).not.toContain("CAPTURED");
  });
});

describe("the contracts major (REQ-DX-108, runtime; ADR-052)", () => {
  it("is the compatibility unit of the package version: 0.y before 1.0, M from 1.0", () => {
    const { version } = JSON.parse(readFileSync(`${PACKAGE_DIR}package.json`, "utf8")) as {
      version: string;
    };
    const [major, minor] = version.split(".");
    expect(CONTRACTS_MAJOR).toBe(major === "0" ? `0.${minor}` : major);
  });

  it("a part built against another major refuses with contracts/version_mismatch at construction", () => {
    const [, minor] = CONTRACTS_MAJOR.split(".").map(Number);
    expect(() =>
      createKv({ capacity: 1 }, { store: memoryStore() }, `0.${(minor as number) + 1}`),
    ).toThrow(expect.objectContaining({ code: "contracts/version_mismatch", part: "contracts" }));
    expect(() => requireContractsMajor("ref-kv", CONTRACTS_MAJOR)).not.toThrow();
    expect(() => requireContractsMajor("ref-kv", `${CONTRACTS_MAJOR}.7`)).not.toThrow();
  });

  it("before 1.0 the minor is the unit: an older 0.y, a bare major or a malformed value refuses", () => {
    const [, minor] = CONTRACTS_MAJOR.split(".").map(Number);
    const refuses = (builtAgainst: unknown) =>
      expect(
        () => requireContractsMajor("ref-kv", builtAgainst as string),
        String(builtAgainst),
      ).toThrow(RefusedError);
    for (const v of [
      `0.${(minor as number) - 1}`,
      `0.${(minor as number) - 1}.9`,
      `0.${(minor as number) + 1}.0`,
      "0",
      "1",
      "1.0.0",
      0,
      Number(CONTRACTS_MAJOR),
      "",
      "0.x",
      "^0.1",
      "v0.1.0",
      "0.01",
      undefined,
    ]) {
      refuses(v);
    }
  });
});
