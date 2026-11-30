import "./no-network.js";
// T94a AC5 (SD-200; ADR-298; OQ-21 A; S3 §3.6): the compositions' policy-file reader.
// - **Into `createAuthority`.** Operator and user files in JSON, in YAML through the real
//   `documents-yaml` parser, and one of each reach `createAuthority` as `policy@1` data.
// - **T30's precedence holds.** An operator forbid prevails over a user grant, a user grant within the
//   operator's grants is resolved with origin `user-policy`, and one beyond them is refused
//   `widening_layer` at `admit` (D-T64a-1's widening cell). With the operator file absent, the answer
//   names the operator layer absent, and the same user grant is admitted.
// - **Malformed files are refused,** each with its typed code and a path that starts with its layer.
// - **It reads only what it is given,** and no part reads for policy: while `createAuthority` and
//   `admit` run, a census of the file system and a trapped environment record nothing, the source of
//   `authority` imports no file system and reads no environment, and a stand-in that reads the file
//   fails the census.
// Every file is under a per-test temporary root, removed after; the credential is a fake one.
import fs, {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  type AuthorityConfig,
  POLICY_SCHEMA,
  type RunAuthority,
  compileAuthority,
  createAuthority,
} from "@heniochos/authority";
import { type RecordRef, type StoreScope, fakeCredential } from "@heniochos/contracts";
import type { ProtectedRoot } from "@heniochos/contracts/authority";
import { YAML_DEFAULTS, createYamlParser } from "@heniochos/documents-yaml";
import { type HostPolicies, type PolicyFile, readPolicyFiles } from "@heniochos/sdk";
import { afterEach, describe, expect, it } from "vitest";

const cleanups: (() => unknown)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) {
    cleanup();
  }
});
// A generous worker deadline, so a loaded host cannot time a parse out (T60a's precedent).
const YAML = createYamlParser({ ...YAML_DEFAULTS, deadlineMs: 20_000 });
const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t94a",
  storeEpoch: 0,
} as StoreScope;
const ROOTS = [
  {
    root: "/fixture/custody",
    purpose: "custody",
    backup: { excluded: true, exclusion: { kind: "unobserved" } },
  },
  {
    root: "/fixture/keystore",
    purpose: "keystore",
    backup: { excluded: true, exclusion: { kind: "unobserved" } },
  },
] as unknown as ProtectedRoot[];
const read = (include: string) => ({
  kind: "fs.read",
  scope: { paths: { include: [include], except: [] } },
});
const OPERATOR = {
  schema: POLICY_SCHEMA,
  grants: [{ ...read("/fixture/data/**"), mode: "permit" }],
  forbid: [read("/fixture/data/secret/**")],
};
const USER_WITHIN = {
  schema: POLICY_SCHEMA,
  grants: [
    { ...read("/fixture/data/public/**"), mode: "permit" },
    { ...read("/fixture/data/secret/**"), mode: "permit" },
  ],
  forbid: [],
};
const USER_BEYOND = {
  schema: POLICY_SCHEMA,
  grants: [{ ...read("/fixture/other/**"), mode: "permit" }],
  forbid: [],
};
/** The operator document in YAML's block style. */
const OPERATOR_YAML = `schema: ${POLICY_SCHEMA}
grants:
  - kind: fs.read
    scope:
      paths:
        include:
          - "/fixture/data/**"
        except: []
    mode: permit
forbid:
  - kind: fs.read
    scope:
      paths:
        include: ["/fixture/data/secret/**"]
        except: []
`;

function tempRoot(): string {
  const root = mkdtempSync(join(tmpdir(), "heniochos-t94a-policy-"));
  cleanups.push(() => rmSync(root, { recursive: true, force: true }));
  return root;
}
/** Writes each file under `root` and names it for its layer. */
function files(
  root: string,
  entries: Record<string, [layer: PolicyFile["layer"], text: string]>,
): PolicyFile[] {
  return Object.entries(entries).map(([name, [layer, text]]) => {
    const path = join(root, name);
    writeFileSync(path, text);
    return { layer, path };
  });
}
const json = (v: unknown) => JSON.stringify(v, null, 2);
function authorityOf(policies: HostPolicies["policies"]) {
  const ref = {
    stream: { kind: "run" },
    seq: 1,
    hash: `sha256:${"a".repeat(64)}`,
  } as unknown as RecordRef;
  const created = createAuthority({ policies, roots: ROOTS } as AuthorityConfig, {
    store: SCOPE,
    ids: () => "g-1",
    header: async () => ref,
  });
  if (!created.ok) {
    throw new Error(created.error.code);
  }
  return created.value;
}
const admit = (policies: HostPolicies["policies"]) =>
  authorityOf(policies).admit({
    runId: "run-1",
    facts: { mode: "interactive", channel: true, principal: "p-1", writableRoots: [] },
  });
async function admitted(policies: HostPolicies["policies"]): Promise<RunAuthority> {
  const run = await admit(policies);
  if (!run.ok) {
    throw new Error(run.error.refusal.code);
  }
  return run.value;
}
async function readOk(given: readonly PolicyFile[]): Promise<HostPolicies> {
  const r = await readPolicyFiles(given, { yaml: YAML });
  if (!r.ok) {
    throw new Error(`${r.error.code} ${JSON.stringify(r.error.path)}`);
  }
  return r.value;
}
/** Each grant's origin and first included path. */
const grantsOf = (run: RunAuthority) =>
  run
    .view()
    .grants()
    .map((g) => [
      g.origin,
      (g.scope as unknown as { paths: { include: string[] } }).paths.include[0],
    ]);

/** Records every watched file-system call whose path lies under `root`, as `<call> <path>` (T85's `fsCensus` form). */
function fsCensus(root: string) {
  const seen: string[] = [];
  const undo: (() => void)[] = [];
  const watch = (target: Record<string, unknown>, name: string, label: string) => {
    const original = target[name] as (...args: unknown[]) => unknown;
    target[name] = (...args: unknown[]) => {
      if (String(args[0]).startsWith(root)) {
        seen.push(`${label} ${String(args[0])}`);
      }
      return original(...args);
    };
    undo.push(() => (target[name] = original));
  };
  for (const name of [
    "openSync",
    "readFileSync",
    "existsSync",
    "statSync",
    "readdirSync",
    "accessSync",
    "open",
    "readFile",
    "createReadStream",
  ]) {
    watch(fs as unknown as Record<string, unknown>, name, name);
  }
  for (const name of ["open", "readFile", "readdir", "stat", "access"]) {
    watch(fs.promises as unknown as Record<string, unknown>, name, `promises.${name}`);
  }
  syncBuiltinESMExports();
  return {
    seen: () => [...seen],
    restore: () => {
      for (const u of undo.reverse()) {
        u();
      }
      syncBuiltinESMExports();
    },
  };
}
/** Every file-system call under `root` while `work` runs, and with `environment`, every read of the environment. */
async function partReads(
  root: string,
  work: () => Promise<unknown>,
  environment = true,
): Promise<string[]> {
  const census = fsCensus(root);
  const descriptor = Object.getOwnPropertyDescriptor(process, "env") as PropertyDescriptor;
  const env = process.env;
  const reads: string[] = [];
  Object.defineProperty(process, "env", {
    configurable: true,
    get: () => (reads.push("environment read"), env),
  });
  try {
    await work();
  } finally {
    Object.defineProperty(process, "env", descriptor);
    census.restore();
  }
  return [...census.seen(), ...(environment ? reads : [])];
}

describe("policy files reach createAuthority as policy@1 data (T94a AC5)", () => {
  it.each([
    ["JSON", "operator.json", json(OPERATOR), "user.json", json(USER_WITHIN)],
    ["YAML", "operator.yaml", OPERATOR_YAML, "user.yml", json(USER_WITHIN)],
    ["one of each", "operator.yaml", OPERATOR_YAML, "user.json", json(USER_WITHIN)],
  ])("reads %s files into the host's layers", async (_form, opName, opText, userName, userText) => {
    const given = files(tempRoot(), {
      [opName]: ["operator", opText],
      [userName]: ["user", userText],
    });
    const out = await readOk(given);
    expect([out.policies.map((p) => p.layer), out.absent]).toEqual([["operator", "user"], []]);
    expect(out.policies[0]?.document).toEqual(OPERATOR);
    expect(grantsOf(await admitted(out.policies))).toEqual([
      ["operator-policy", "/fixture/data/**"],
      ["user-policy", "/fixture/data/public/**"],
      ["user-policy", "/fixture/data/secret/**"],
    ]);
  });
});

describe("T30's precedence over the host's files (T94a AC5; D-T64a-1's widening cell)", () => {
  it("lets an operator forbid prevail over a user grant, and resolves a user grant within the operator's as user-policy", async () => {
    const given = files(tempRoot(), {
      "operator.json": ["operator", json(OPERATOR)],
      "user.json": ["user", json(USER_WITHIN)],
    });
    const run = await admitted((await readOk(given)).policies);
    const compiled = compileAuthority(run.view(), {
      placements: [{ id: "exec-1", kind: "exec", workspace: ["/fixture/work"] }],
      roots: ROOTS,
    });
    if (!compiled.ok) {
      throw new Error(compiled.error.code);
    }
    const profileRead = compiled.value.placements[0]?.profile.fs?.read;
    const secret = { path: "/fixture/data/secret", match: "subtree" };
    expect([profileRead?.allow, profileRead?.deny]).toMatchObject([
      expect.arrayContaining([secret]),
      expect.arrayContaining([secret]),
    ]);
    expect(
      run
        .view()
        .forbids()
        .filter((f) => JSON.stringify(f).includes("/fixture/data/secret/**")),
    ).toHaveLength(1);
    expect(grantsOf(run)).toContainEqual(["user-policy", "/fixture/data/public/**"]);
  });

  it("refuses a user grant beyond the operator's grants widening_layer at admit, with the operator file present", async () => {
    const given = files(tempRoot(), {
      "operator.json": ["operator", json(OPERATOR)],
      "user.json": ["user", json(USER_BEYOND)],
    });
    const run = await admit((await readOk(given)).policies);
    expect(run).toMatchObject({
      ok: false,
      error: { refusal: { code: "widening_layer" }, cause: "definition_invalid" },
    });
  });

  it("names the operator layer absent when its file is, and then admits the same user grant", async () => {
    const root = tempRoot();
    const given = [
      { layer: "operator", path: join(root, "operator.json") } as const,
      ...files(root, { "user.json": ["user", json(USER_BEYOND)] }),
    ];
    const out = await readOk(given);
    expect([out.policies.map((p) => p.layer), out.absent]).toEqual([["user"], ["operator"]]);
    expect(grantsOf(await admitted(out.policies))).toEqual([["user-policy", "/fixture/other/**"]]);
  });
});

describe("malformed files are refused with a typed code and a path naming their layer (T94a AC5)", () => {
  const CREDENTIAL = fakeCredential("github-token", 194);
  const withGrant = (include: string) =>
    json({ ...USER_BEYOND, grants: [{ ...read(include), mode: "permit" }] });
  it.each([
    ["a JSON syntax error", "user.json", '{"schema": ', "policy_invalid", ["user"]],
    ["a YAML tag", "user.yaml", `schema: !!str ${POLICY_SCHEMA}\n`, "yaml_tag", ["user"]],
    ["a YAML anchor", "user.yaml", `schema: &s ${POLICY_SCHEMA}\n`, "yaml_anchor", ["user"]],
    [
      "a YAML merge key",
      "user.yaml",
      `schema: ${POLICY_SCHEMA}\n<<: {grants: []}\n`,
      "yaml_merge_key",
      ["user"],
    ],
    [
      "an include member",
      "user.json",
      json({ ...USER_BEYOND, $include: "/fixture/more.json" }),
      "policy_executable",
      ["user", "$include"],
    ],
    [
      "interpolation",
      "user.json",
      withGrant("${HOME}/data/**"),
      "policy_interpolation",
      ["user", "grants", 0],
    ],
    [
      "a credential value",
      "user.json",
      withGrant(`/fixture/${CREDENTIAL}/**`),
      "policy_secret",
      ["user", "grants", 0],
    ],
    ["another suffix", "user.toml", "schema = 1\n", "config_invalid", ["user", "path"]],
  ])("refuses %s", async (_case, name, text, code, path) => {
    const r = await readPolicyFiles(files(tempRoot(), { [name]: ["user", text] }), { yaml: YAML });
    expect(r).toMatchObject({ ok: false, error: { code } });
    const error = (r as { error: { path: readonly unknown[]; reason: string } }).error;
    expect(error.path.slice(0, path.length)).toEqual(path);
    expect([
      error.reason.includes(CREDENTIAL),
      error.reason.includes("${HOME}"),
      error.reason.includes(POLICY_SCHEMA),
    ]).toEqual([false, false, false]);
  });

  it("refuses YAML with no parser, a file over the cap, and a path that is no regular file", async () => {
    const root = tempRoot();
    const [yaml] = files(root, { "operator.yaml": ["operator", OPERATOR_YAML] });
    const [big] = files(root, { "big.json": ["user", json(OPERATOR)] });
    mkdirSync(join(root, "dir.json"));
    const results = [
      await readPolicyFiles([yaml as PolicyFile]),
      await readPolicyFiles([big as PolicyFile], {}, { maxBytes: 64 }),
      await readPolicyFiles([{ layer: "user", path: join(root, "dir.json") }]),
    ];
    expect(results.map((r) => !r.ok && [r.error.code, r.error.path])).toEqual([
      ["seam_missing", ["operator"]],
      ["policy_too_large", ["user"]],
      ["policy_unreadable", ["user"]],
    ]);
  });
});

describe("the reader reads only what it is given, and no part reads for policy (T94a AC5)", () => {
  it("opens exactly the given files", async () => {
    const root = tempRoot();
    const given = files(root, {
      "operator.yaml": ["operator", OPERATOR_YAML],
      "user.json": ["user", json(USER_WITHIN)],
    });
    files(root, { "decoy.json": ["user", json(USER_BEYOND)] });
    let out: HostPolicies | undefined;
    // The file-system census only: Node's worker constructor, under documents-yaml's YAML seam, touches
    // the environment object once (the worker itself gets an empty one), and the reader reads no
    // variable itself, which the host-safety scan holds.
    const calls = await partReads(root, async () => (out = await readOk(given)), false);
    expect(out?.policies).toHaveLength(2);
    expect(calls).toEqual(given.map((f) => `promises.open ${f.path}`));
  });

  it("finds nothing under the root or in the environment while createAuthority and admit run, and a stand-in that reads the file fails", async () => {
    const root = tempRoot();
    const given = files(root, {
      "operator.json": ["operator", json(OPERATOR)],
      "user.json": ["user", json(USER_WITHIN)],
    });
    const out = await readOk(given);
    expect(await partReads(root, () => admit(out.policies))).toEqual([]);
    const standIn = async () => {
      readFileSync((given[0] as PolicyFile).path);
      return admit(out.policies);
    };
    expect(await partReads(root, standIn)).toContain(
      `readFileSync ${(given[0] as PolicyFile).path}`,
    );
  });

  it("finds no file-system import and no environment read in authority's source", () => {
    const dir = fileURLToPath(new URL("../../authority/src/", import.meta.url));
    const sources = readdirSync(dir).map((f) => [f, readFileSync(join(dir, f), "utf8")] as const);
    expect(sources.length).toBeGreaterThan(10);
    const found = sources.filter(([, text]) =>
      /from\s+"(?:node:)?fs(?:\/promises)?"|process\.env/u.test(text),
    );
    expect(found.map(([f]) => f)).toEqual([]);
  });
});
