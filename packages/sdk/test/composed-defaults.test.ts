import "./no-network.js";
// T94l.1 deliverable 4 (ADR-326): no test-only grant in a production default. `sdk` holds no grant of its
// own; a run's grants come from the host's policy layers, read from its files. With no policy file under
// the world's temporary home, a composed run admits no `secret.use` and no `ask` grant: nothing binds a
// credential, no request carries one, and a credentialed miss the decider is asked about is denied with
// no binding. No module under `src/` names a test-only grant or imports from `test/`.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { defaultLayout } from "@heniochos/deployment";
import { describe, expect, it } from "vitest";
import { compositionRoots, readPolicyFiles } from "@heniochos/sdk";
import { TOOL_KEY } from "./broker-support.js";
import { KEY } from "./composed-support.js";
import { flowRun, flowWorld, ofKind } from "./flow-support.js";

const SRC = new URL("../src/", import.meta.url).pathname;
const modules = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory()
      ? modules(join(dir, d.name))
      : d.name.endsWith(".ts")
        ? [join(dir, d.name)]
        : [],
  );

describe("no test-only grant in a production default (AC5)", () => {
  it("admits no secret.use and no ask grant with no policy file: nothing binds or is minted, and no request leaves", async () => {
    const k = await flowWorld("defaults-none");
    const facts = k.w.host.facts();
    const layout = defaultLayout(facts);
    if (!layout.ok) {
      throw new Error(layout.error.code);
    }
    const read = await readPolicyFiles(compositionRoots(layout.value, facts.home).policyFiles);
    expect(read).toMatchObject({ ok: true, value: { policies: [], absent: ["operator", "user"] } });
    const policies = read.ok ? read.value.policies : [];
    const r = await flowRun(k, 68, [], {
      edit: (request, deps) => [request, { ...deps, authority: { ...deps.authority, policies } }],
    });
    // The admitted grant set, inline on its committed record, holds no secret.use and no ask grant.
    const [granted] = ofKind(r.events, "authority.grants.bound");
    expect(granted).toBeDefined();
    expect(JSON.stringify(granted?.payload)).not.toMatch(/"secret\.use"|"mode":"ask"/u);
    const bound = ofKind(r.events, "secrets.bindings.bound").map(
      (e) => (e.payload as { bindings: unknown[] }).bindings,
    );
    expect(bound).toEqual([[]]);
    expect(k.minted.flatMap((m) => Object.keys(m.routes))).toEqual([]);
    // So the model route has no credential to inject: the run is refused before any request leaves.
    expect(r.exit).toMatchObject({ kind: "suspended", error: { code: "config_invalid" } });
    expect([k.bodies, ofKind(r.events, "model.call.requested")]).toEqual([[], []]);
  });

  it("finds no test-only grant and no import from test/ in any module under src/", () => {
    const sources = modules(SRC).map((f) => [f, readFileSync(f, "utf8")] as const);
    expect(sources.length).toBeGreaterThan(30);
    for (const [file, text] of sources) {
      for (const marker of [
        /from\s+["'][^"']*\/test\//u,
        /FIXTURE_(?:TOOL|PROVIDER)_KEY/u,
        /fakeCredential\(/u,
        /127\.0\.0\.1:9\b/u,
        /\begressAsk\b/u,
        TOOL_KEY,
        KEY,
      ]) {
        expect([
          file,
          typeof marker === "string" ? text.includes(marker) : marker.test(text),
        ]).toEqual([file, false]);
      }
    }
  });
});
