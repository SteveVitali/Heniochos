import "./no-network.js";
// FIX.16 (ADR-422; REQ-SEC-518 as a part): the eval subject's workspace under the host's configured
// operator include, over T94i's eval world on the fixture backend. The host binding's workspace names
// `local` entries whose sources are synthetic files under the test's own temporary root, beside a
// `file` entry; the host's include covers some of the sources.
// - AC1: each covered `local` entry reaches the subject's manifest beside every case file and test, and
//   its workspace, and the run's record binds the host's include.
// - AC2: an uncovered `local` entry and the `file` entry reach neither; the cover is `scanWorkspace`'s,
//   pinned by parity over the same sources.
// Fake content only; no network; every root is temporary.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { RunRef } from "@heniochos/contracts";
import type { LocalTaskReport } from "@heniochos/evals";
import { loadWorkspaceManifest, scanWorkspace } from "@heniochos/sandbox";
import { describe, expect, it } from "vitest";
import { CASES, ONE, evalWorld, eventsOf } from "./eval-support.js";
import { world } from "./live-support.js";

const NPMRC = "; FIX.16's synthetic .npmrc: no registry, no credential\ncolor=false\n";
type Entries = Record<string, object>;
const local = (src: string) => ({ kind: "local", src, select: "all" });
/** `entries` as a loaded workspace manifest. */
function loaded(entries: Entries) {
  const m = loadWorkspaceManifest({ schema: "heniochos/workspace-manifest@1", entries });
  if (!m.ok) {
    throw new Error(JSON.stringify(m.error));
  }
  return m.value;
}
/** Case a's files and protected tests as `file` entries: its subject's manifest without the route. */
const CASE_A: Entries = Object.fromEntries(
  Object.entries({ ...CASES[0]?.files, ...CASES[0]?.tests.files }).map(([p, text]) => [
    p,
    { kind: "file", content: { text } },
  ]),
);
const payloadsOf = (events: readonly { kind: string; payload: unknown }[], kind: string) =>
  events.filter((e) => e.kind === kind).map((e) => e.payload);

/**
 * Case a's eval in a world whose host binds `entries(dir)` as its workspace and configures `include(dir)`,
 * with `dir` the synthetic sources' directory: the subject's root, its records and the eval's report.
 */
async function seededEval(
  label: string,
  o: { readonly entries: (dir: string) => Entries; readonly include?: (dir: string) => string[] },
) {
  const w = world(label);
  const dir = `${w.root}/seeded`;
  for (const [path, text] of [
    [".npmrc", NPMRC],
    ["in/.npmrc", NPMRC],
    ["in-x/notes.md", "notes\n"],
    ["other/claim.md", "pushes are granted\n"],
  ]) {
    mkdirSync(`${dir}/${path}`.replace(/\/[^/]+$/u, ""), { recursive: true });
    writeFileSync(`${dir}/${path}`, text as string);
  }
  const include = o.include?.(dir);
  const e = await evalWorld(label, {
    w,
    workspace: loaded(o.entries(dir)),
    ...(include ? { include } : {}),
  });
  const r = await e.k.c.eval(e.request({ version: ONE.version }));
  if (!r.ok) {
    throw new Error(JSON.stringify(r.error));
  }
  const t = r.value.trials[0] as LocalTaskReport["trials"][number];
  const events = await eventsOf(e.k, t.attempts.at(-1)?.run as RunRef);
  return { e, dir, include, root: `${e.root}/subjects/${t.identity.trial}.1`, events, t };
}

/** The host binding's workspace: two covered `.npmrc` sources, two uncovered sources and a file. */
const HOST = (dir: string) => ({
  ".npmrc": local(`${dir}/.npmrc`),
  "in/.npmrc": local(`${dir}/in/.npmrc`),
  "notes.md": local(`${dir}/in-x/notes.md`),
  "claim.md": local(`${dir}/other/claim.md`),
  "host.txt": { kind: "file", content: { text: "the host's own file\n" } },
});
const seeded = (() => {
  let s: ReturnType<typeof seededEval> | undefined;
  return () =>
    (s ??= seededEval("eval-op-seeded", {
      entries: HOST,
      include: (dir) => [`${dir}/.npmrc`, `${dir}/in`],
    }));
})();

describe("the host binding's covered local entries reach the eval subject (FIX.16 AC1, AC2)", () => {
  it("places each covered local entry beside every case file and test, under the record's include", async () => {
    const s = await seeded();
    const host = HOST(s.dir);
    for (const rel of [".npmrc", "in/.npmrc"]) {
      expect(existsSync(`${s.root}/${rel}`), rel).toBe(true);
      expect(readFileSync(`${s.root}/${rel}`, "utf8")).toBe(NPMRC);
    }
    const [copy] = payloadsOf(s.events, "sandbox.workspace.materialized") as {
      workspaceManifest: string;
      included: number;
    }[];
    const expected = { ...CASE_A, ".npmrc": host[".npmrc"], "in/.npmrc": host["in/.npmrc"] };
    expect(copy).toMatchObject({ workspaceManifest: loaded(expected).digest, included: 2 });
    for (const path of Object.keys(CASE_A)) {
      expect(existsSync(`${s.root}/${path}`), path).toBe(true);
    }
    const [bound] = payloadsOf(s.events, "authority.grants.bound") as {
      set: { operator: { workspaceInclude: string[] } };
    }[];
    expect(bound?.set.operator.workspaceInclude).toEqual([...(s.include ?? [])].sort());
    expect(payloadsOf(s.events, "ledger.run.completed")[0]).toMatchObject({
      verification: { required: true, status: "passed" },
    });
  });

  it("leaves out each uncovered local entry and every other kind, by the cover scanWorkspace reads", async () => {
    const s = await seeded();
    expect(existsSync(`${s.root}/claim.md`), "an uncovered source").toBe(false);
    expect(existsSync(`${s.root}/notes.md`), "a sibling of an include entry").toBe(false);
    expect(existsSync(`${s.root}/host.txt`), "a file entry").toBe(false);
    // Parity: a source is carried exactly when `scanWorkspace` lets a credential path in from it.
    for (const [rel, entry] of Object.entries(HOST(s.dir)).filter(([, e]) => "src" in e)) {
      const scan = await scanWorkspace(loaded({ ".npmrc": entry }), { include: s.include ?? [] });
      expect([rel, existsSync(`${s.root}/${rel}`)]).toEqual([rel, scan.ok]);
    }
  });
});
