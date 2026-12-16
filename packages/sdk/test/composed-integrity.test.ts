import "./no-network.js";
// FIX.10 AC1 and AC3 (ADR-402; REQ-KRN-207, REQ-RUN-224, REQ-SEC-518) on the composed run over the
// composition's own store with the fixture backend.
// - AC1: a run's plan is committed as the structural artifact its `compose.plan.bound` names, with the
//   header; `checkLedger` over the store reports no violation, and the plan reads back by its ref. A
//   composed run assembles with no sinks, so it records no `compose.plan.resolved`; compose's assembly
//   case holds that body's `plan` to the binding's ref (`assemble.test.ts`).
// - AC3: the copy takes the composition's credential-store roots. A `local` entry at a store path is
//   refused, a store path inside a directory entry is excluded and counted, and the operator layer's
//   include still lets one in. The store files are synthetic, under the test world's temporary home.
// The composed-run harness opens the composition's SQLite store; no composed-run seam takes the memory
// store. Fake content only; no network; every root is temporary.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { canonicalize } from "@heniochos/contracts";
import { planDigest } from "@heniochos/compose";
import { checkLedger } from "@heniochos/ledger";
import { loadWorkspaceManifest } from "@heniochos/sandbox";
import { referenceCodingDefinition } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  CHECK,
  type HostOptions,
  MODEL,
  composed,
  install,
  ofKind,
  runScripted,
} from "./composed-support.js";
import { FILES, receipt, strongConfig } from "./strong-support.js";
import { FIELDS } from "./support.js";

const KINDS = referenceCodingDefinition({ model: MODEL }).plan.components.map(
  (c) => c.declaration.kind,
);
type Entries = Record<string, object>;
/** Run `n` of the reference coding definition over a workspace of `entries(home)`, under host `host(home)`, with `files` written under the home. */
async function copied(
  label: string,
  n: number,
  o: {
    readonly entries?: (home: string) => Entries;
    readonly files?: Readonly<Record<string, string>>;
    readonly host?: (home: string) => HostOptions;
  } = {},
) {
  const k = await composed(label);
  install(k.w, KINDS);
  for (const [path, text] of Object.entries(o.files ?? {})) {
    mkdirSync(dirname(`${k.w.home}/${path}`), { recursive: true });
    writeFileSync(`${k.w.home}/${path}`, text);
  }
  const root = `${k.w.root}/workspace`;
  const manifest = loadWorkspaceManifest({
    schema: "heniochos/workspace-manifest@1",
    entries: o.entries?.(k.w.home) ?? { "a.txt": { kind: "file", content: { text: "a\n" } } },
  });
  if (!manifest.ok) {
    throw new Error(JSON.stringify(manifest.error));
  }
  const r = await runScripted(k, n, [], {
    backend: { files: FILES, scripts: { [CHECK]: () => receipt(true) } },
    ...(o.host ? { host: o.host(k.w.home) } : {}),
    edit: (q, d) => [
      {
        ...q,
        workspace: { manifest: manifest.value, root },
        verification: { config: strongConfig(root), task: FIELDS },
      },
      d,
    ],
  });
  const exit = r.exit as { kind?: string; outcome?: object; error?: object } | undefined;
  return { k, root, exit, events: r.events ?? [] };
}

describe("the composed run's plan resolves (FIX.10 AC1)", () => {
  it("commits the plan as the structural artifact its binding names, and the checker finds no violation", async () => {
    const o = await copied("integrity-ac1", 71);
    expect(o.exit?.outcome).toMatchObject({ kind: "completed" });
    const store = o.k.c.store();
    if (!store.ok) {
      throw new Error(store.error.code);
    }
    const check = await checkLedger(store.value.store);
    expect(check.violations).toEqual([]);
    const bound = ofKind(o.events, "compose.plan.bound")[0]?.payload as {
      binding: { plan: { digest: string }; planDigest: string };
    };
    const ref = bound.binding.plan;
    const read = await store.value.ledger.reader.content(ref as never);
    expect(read.state).toBe("ok");
    const bytes = read.state === "ok" ? read.bytes : new Uint8Array();
    const text = new TextDecoder().decode(bytes);
    // The bytes are the canonical text of the plan the binding's digest names.
    const plan = JSON.parse(text) as Parameters<typeof planDigest>[0];
    expect(canonicalize(plan)).toEqual({ ok: true, value: text });
    expect(planDigest(plan)).toEqual({ ok: true, value: bound.binding.planDigest });
    expect(ref).toEqual({
      digest: `sha256:${createHash("sha256").update(bytes).digest("hex")}`,
      digestDomain: "structural@1",
      byteLength: Buffer.byteLength(text),
    });
  });
});

const AWS = ".aws/credentials";
const CREDENTIALS = "[fixture]\n; FIX.10's synthetic store file: no credential\n";
const NOTES = "FIX.10's synthetic notes\n";
const CONFIG = { ".config/gh/hosts.yml": "fixture.example: {}\n", ".config/notes.txt": NOTES };
/** The `credentials` entry: a `local` entry from the home's AWS credentials file. */
const aws = (home: string): Entries => ({
  credentials: { kind: "local", src: `${home}/${AWS}`, select: "all" },
});
const counts = (events: Awaited<ReturnType<typeof copied>>["events"]) =>
  ofKind(events, "sandbox.workspace.materialized").map((e) =>
    ((p) => ({ excluded: p.excluded, included: p.included }))(
      e.payload as { excluded: number; included: number },
    ),
  );

describe("the copy applies the store list (FIX.10 AC3)", () => {
  it("(a) refuses a local entry at a store path credential_path_forbidden, writing nothing", async () => {
    const o = await copied("integrity-ac3a", 72, { entries: aws, files: { [AWS]: CREDENTIALS } });
    expect(o.exit).toMatchObject({
      kind: "suspended",
      error: { code: "credential_path_forbidden", path: ["entries", "credentials"] },
    });
    expect(ofKind(o.events, "sandbox.workspace.materialized")).toEqual([]);
    expect(readdirSync(o.root)).toEqual([]);
  });

  it("(b) copies a directory entry without the store path inside it, counting it excluded", async () => {
    const o = await copied("integrity-ac3b", 73, {
      entries: (home) => ({ config: { kind: "local", src: `${home}/.config`, select: "all" } }),
      files: CONFIG,
    });
    expect(o.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(readFileSync(`${o.root}/config/notes.txt`, "utf8")).toBe(NOTES);
    expect(existsSync(`${o.root}/config/gh/hosts.yml`)).toBe(false);
    expect(counts(o.events)).toEqual([{ excluded: 1, included: 0 }]);
  });

  it("(c) copies the store path the operator layer's include covers, in the attended run, counting it included", async () => {
    const o = await copied("integrity-ac3c", 74, {
      entries: aws,
      files: { [AWS]: CREDENTIALS },
      host: (home) => ({ include: [`${home}/${AWS}`] }),
    });
    expect(o.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(readFileSync(`${o.root}/credentials`, "utf8")).toBe(CREDENTIALS);
    expect(counts(o.events)).toEqual([{ excluded: 0, included: 1 }]);
  });
});
