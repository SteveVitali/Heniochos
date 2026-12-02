import "./no-network.js";
// T94a AC2 (REQ-SEC-521, S2:1126; S3 §3.5 invariant 2; ADR-297): the placement table of the
// authority-bearing components, and the checks that hold it. They live here, so `sdk` gains no checking
// code, and T94e's composed REQ-SEC-521 check runs them again over the composition.
// - **The rows** are REQ-SEC-521's list, each in the orchestrator or the sidecar, none in a sandbox.
// - **The sidecar rows, statically.** The starter starts one process, by a plain `fork` with the
//   spawn-environment options, and neither it nor the entry imports a sandbox.
// - **The sidecar rows, at run time.** The child is the plain Node binary under this process, with no
//   sandbox launcher in its ancestry, and its one pid answers both ports.
// - **The custody roots.** Every profile `compileAuthority` compiles over the sidecar's own keystore
//   and custody roots denies both, and a keystore root inside a workload root is refused.
// Three mutants fail the checks: a broker row in a sandbox, a profile missing a root's deny, and the
// starter launching through a wrapper. Roots are per-test temporary directories, removed after.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  type RunAuthority,
  PLACEMENT_KINDS,
  POLICY_SCHEMA,
  compileAuthority,
  createAuthority,
  custodyDenials,
} from "@heniochos/authority";
import type { RecordRef, StoreScope } from "@heniochos/contracts";
import type { ProtectedRoot, SandboxProfile } from "@heniochos/contracts/authority";
import { type BrokerChannel, connectBroker } from "@heniochos/egress";
import { type CustodyReport, createKeystore } from "@heniochos/keystore";
import { AUTHORITY_PLACEMENTS, type AuthorityPlacement, startCustodySidecar } from "@heniochos/sdk";
import ts from "typescript";
import { afterEach, describe, expect, it } from "vitest";

const cleanups: (() => unknown)[] = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) {
    await cleanup();
  }
});
const read = (path: string) =>
  readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), "utf8");
const ps = (field: string, pid: number) =>
  spawnSync("/bin/ps", ["-o", `${field}=`, "-p", String(pid)], { encoding: "utf8" }).stdout.trim();
const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t94a",
  storeEpoch: 0,
} as StoreScope;
/** REQ-SEC-521's authority-bearing components, in its order. */
const REQ_SEC_521 = ["decision-point", "ledger", "budget-guard", "broker", "keystore", "spawner"];

function tempRoot(): string {
  const root = mkdtempSync(join(tmpdir(), "heniochos-t94a-placement-"));
  cleanups.push(() => rmSync(root, { recursive: true, force: true }));
  return root;
}
/** A started sidecar with its keystore port and its broker handle, stopped at teardown. */
async function sidecar(root: string) {
  const started = await startCustodySidecar();
  if (!started.ok) {
    throw new Error(started.error.code);
  }
  const s = started.value;
  cleanups.push(() => s.stop());
  const keystore = createKeystore(
    { dir: join(root, "keys"), custodyDir: join(root, "custody"), custody: "sidecar" },
    { channel: s.channel },
  );
  cleanups.push(() => keystore.close());
  const handle = await connectBroker(
    s.channel as BrokerChannel,
    {},
    {
      append: async () => undefined,
      keyed: async () => `hmac-sha256:${"0".repeat(64)}`,
    },
  );
  if (!handle.ok) {
    throw new Error(handle.error.code);
  }
  cleanups.push(() => handle.value.close());
  return { sidecar: s, keystore, broker: handle.value };
}

/** What breaks the table: a component list other than REQ-SEC-521's, a sandboxed row, or a sidecar row that is no sidecar module. */
function rowFailures(rows: readonly AuthorityPlacement[]): string[] {
  const out: string[] = [];
  if (JSON.stringify(rows.map((r) => r.component)) !== JSON.stringify(REQ_SEC_521)) {
    out.push("the components are not REQ-SEC-521's list");
  }
  for (const r of rows) {
    if (r.process !== "orchestrator" && r.process !== "sidecar") {
      out.push(`${r.component} runs in ${String(r.process)}`);
    }
    if (r.basis.length === 0) {
      out.push(`${r.component} has no basis`);
    }
  }
  const sidecarRows = rows.filter((r) => r.process === "sidecar").map((r) => r.component);
  if (JSON.stringify(sidecarRows) !== JSON.stringify(["broker", "keystore"])) {
    out.push("the sidecar rows are not the broker and the keystore");
  }
  return out;
}

const SPAWNS = new Set([
  "fork",
  "spawn",
  "spawnSync",
  "exec",
  "execSync",
  "execFile",
  "execFileSync",
]);
/** What breaks the sidecar rows statically, read from the syntax tree of the starter and the entry. */
function launchFailures(starter: string, entry: string): string[] {
  const out: string[] = [];
  const calls: ts.CallExpression[] = [];
  const imports: string[] = [];
  const visit = (node: ts.Node): void => {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      SPAWNS.has(node.expression.text)
    ) {
      calls.push(node);
    }
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      imports.push(node.moduleSpecifier.text);
    }
    if (ts.isStringLiteralLike(node) && /sandbox-exec|bwrap/u.test(node.text)) {
      out.push(`a sandbox launcher is named: ${node.text}`);
    }
    ts.forEachChild(node, visit);
  };
  for (const [name, text] of [
    ["sidecar.ts", starter],
    ["sidecar.mjs", entry],
  ] as const) {
    visit(ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true));
  }
  const [only] = calls;
  if (calls.length !== 1 || !only || (only.expression as ts.Identifier).text !== "fork") {
    out.push(
      `the launch is not one plain fork: ${calls.map((c) => c.expression.getText()).join(", ")}`,
    );
  } else {
    const options = only.arguments[2];
    const members =
      options && ts.isObjectLiteralExpression(options)
        ? Object.fromEntries(
            options.properties.flatMap((p) =>
              ts.isPropertyAssignment(p)
                ? [[p.name.getText(), p.initializer.getText().replace(/\s+/gu, "")]]
                : [],
            ),
          )
        : {};
    const expected = { env: "{}", execArgv: "[]", serialization: '"advanced"' };
    for (const [k, v] of Object.entries(expected)) {
      if (members[k] !== v) {
        out.push(`the fork's ${k} is not ${v}`);
      }
    }
    if (only.arguments[1]?.getText() !== "[]") {
      out.push("the fork passes arguments");
    }
  }
  const outside = imports.filter(
    (i) =>
      !i.startsWith("node:") &&
      ![
        "@heniochos/budget",
        "@heniochos/contracts",
        "@heniochos/egress",
        "@heniochos/keystore",
        "@heniochos/model",
      ].includes(i),
  );
  if (outside.length > 0) {
    out.push(`it imports ${outside.join(", ")}`);
  }
  return out;
}

describe("the placement table's rows (T94a AC2; REQ-SEC-521)", () => {
  it("lists REQ-SEC-521's components, each in the orchestrator or the sidecar, none in a sandbox", () => {
    expect(rowFailures(AUTHORITY_PLACEMENTS)).toEqual([]);
    expect(
      Object.isFrozen(AUTHORITY_PLACEMENTS) && AUTHORITY_PLACEMENTS.every(Object.isFrozen),
    ).toBe(true);
  });

  it("fails on a mutant that places the broker in a sandbox", () => {
    const mutant = AUTHORITY_PLACEMENTS.map((r) =>
      r.component === "broker"
        ? ({ ...r, process: "sandbox" } as unknown as AuthorityPlacement)
        : r,
    );
    expect(rowFailures(mutant)).toEqual([
      "broker runs in sandbox",
      "the sidecar rows are not the broker and the keystore",
    ]);
  });
});

describe("the sidecar rows, statically and at run time (T94a AC2)", () => {
  const starter = read("src/defaults/sidecar.ts");
  const entry = read("child/sidecar.mjs");

  it("starts one process by a plain fork with the spawn-environment options, and imports no sandbox", () => {
    expect(launchFailures(starter, entry)).toEqual([]);
  });

  it("fails on a mutant starter that launches the entry through a wrapper", () => {
    const wrapped = starter
      .replace(
        'import { fork } from "node:child_process";',
        'import { spawn } from "node:child_process";',
      )
      .replace(
        /fork\(ENTRY, \[\],/u,
        'spawn("/usr/bin/sandbox-exec", ["-p", "(version 1)", process.execPath, ENTRY.pathname],',
      );
    expect(wrapped).not.toBe(starter);
    expect(launchFailures(wrapped, entry)).toEqual(
      expect.arrayContaining([
        "a sandbox launcher is named: /usr/bin/sandbox-exec",
        "the launch is not one plain fork: spawn",
      ]),
    );
  });

  it("runs the plain Node binary under this process, with no sandbox launcher above it, and one pid answers both ports", async () => {
    const s = await sidecar(tempRoot());
    const pid = s.sidecar.pid;
    expect(ps("args", pid).startsWith(process.execPath)).toBe(true);
    expect(Number(ps("ppid", pid))).toBe(process.pid);
    for (const p of [pid, process.pid]) {
      expect(ps("args", p)).not.toMatch(/sandbox-exec|bwrap|sandbox-linux/u);
    }
    expect(s.broker.pid).toBe(pid);
    expect(await s.keystore.custody()).toMatchObject({ placement: "sidecar" });
  });
});

describe("the custody roots are outside every compiled profile (T94a AC2; REQ-SEC-438)", () => {
  /** The run authority of a host configured with `roots`, admitted with no placement. */
  async function runAuthority(roots: readonly ProtectedRoot[]): Promise<RunAuthority> {
    const ref = {
      stream: { kind: "run" },
      seq: 1,
      hash: `sha256:${"a".repeat(64)}`,
    } as unknown as RecordRef;
    const authority = createAuthority(
      {
        policies: [
          {
            layer: "operator",
            document: {
              schema: POLICY_SCHEMA,
              grants: [
                {
                  kind: "fs.read",
                  scope: { paths: { include: ["/fixture/data/**"], except: [] } },
                  mode: "permit",
                },
              ],
              forbid: [],
            },
          },
        ],
        roots,
      },
      { store: SCOPE, ids: () => "g-1", header: async () => ref },
    );
    if (!authority.ok) {
      throw new Error(authority.error.code);
    }
    const run = await authority.value.admit({
      runId: "run-1",
      facts: { mode: "interactive", channel: true, principal: "p-1", writableRoots: [] },
    });
    if (!run.ok) {
      throw new Error(run.error.refusal.code);
    }
    return run.value;
  }
  /** Each placement kind's compiled profile under `roots`, with the denials it lacks. */
  function profiles(run: RunAuthority, roots: readonly ProtectedRoot[], work: string) {
    return PLACEMENT_KINDS.map((kind) => {
      const compiled = compileAuthority(run.view(), {
        placements: [{ id: `pl-${kind}`, kind, workspace: [work] }],
        roots,
      });
      if (!compiled.ok) {
        throw new Error(compiled.error.code);
      }
      return compiled.value.placements[0]?.profile as SandboxProfile;
    });
  }

  it("denies the sidecar's keystore and custody roots in every profile compileAuthority compiles", async () => {
    const root = tempRoot();
    const work = join(root, "work");
    mkdirSync(work);
    const s = await sidecar(root);
    const report = (await s.keystore.custody()) as CustodyReport;
    const roots = report.roots;
    expect(roots.map((r) => r.purpose)).toEqual(["keystore", "custody"]);
    const compiled = profiles(await runAuthority(roots), roots, work);
    expect(compiled).toHaveLength(PLACEMENT_KINDS.length);
    expect(compiled.map((p) => custodyDenials(p, roots))).toEqual(PLACEMENT_KINDS.map(() => []));

    // The mutant: a profile missing the keystore root's read deny fails the check.
    const [first] = compiled as [SandboxProfile];
    const keystoreRoot = (roots[0] as ProtectedRoot).root;
    const read = first.fs?.read;
    const missing = {
      ...first,
      fs: {
        ...first.fs,
        read: { ...read, deny: (read?.deny ?? []).filter((r) => r.path !== keystoreRoot) },
      },
    } as SandboxProfile;
    expect(custodyDenials(missing, roots)).toMatchObject([
      { code: "unenforceable_forbid", path: ["roots", 0, "read"] },
    ]);
  });

  it("refuses a keystore whose root lies inside a workload root", () => {
    const root = tempRoot();
    const work = join(root, "work");
    expect(() =>
      createKeystore(
        {
          dir: join(work, "keys"),
          custodyDir: join(root, "custody"),
          custody: "sidecar",
          workloadRoots: [work],
        },
        { channel: { send: () => true, on: () => undefined, off: () => undefined } },
      ),
    ).toThrow(expect.objectContaining({ code: "keystore/custody_root_in_workload" }));
  });
});
