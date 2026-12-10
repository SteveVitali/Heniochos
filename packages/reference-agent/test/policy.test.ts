import "./no-network.js";
// T95 AC7 (deliverable 7; OQ-21 A; SD-200; REQ-DX-300): the reference agent's policy files.
// - **The paths.** The entry reads the operator file at `<home>/.heniochos/trust/policy.json` and the user
//   file at `<home>/.heniochos/policy.json`, the paths the installation's layout gives, through `sdk`'s
//   `readPolicyFiles`, and hands their `policy@1` data, with the installation's protected roots, to the
//   composition's authority configuration, which each run's `createAuthority` takes.
// - **T30's precedence holds** over that configuration: an operator forbid prevails over a user grant,
//   a user grant within the operator's grants is resolved with origin `user-policy`, and one beyond them
//   is refused `widening_layer` at `admit`. With the operator file absent, the same user grant is
//   admitted.
// - **A malformed file is refused** with the reader's typed code, at a path naming its layer, and no
//   composition is built.
// - **End to end,** a composition started with both files holds the same configuration.
import {
  type LiveCoreConfig,
  type LiveCoreDeps,
  type LiveRuns,
  authority,
  type contracts,
  createLiveCoreComposition,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  type World,
  SCOPE,
  fakeComposition,
  policyPath,
  reference,
  started,
  world,
  writePolicy,
} from "./support.js";

const read = (include: string) => ({
  kind: "fs.read",
  scope: { paths: { include: [include], except: [] } },
});
const OPERATOR = {
  schema: authority.POLICY_SCHEMA,
  grants: [{ ...read("/fixture/data/**"), mode: "permit" }],
  forbid: [read("/fixture/data/secret/**")],
};
const USER_WITHIN = {
  schema: authority.POLICY_SCHEMA,
  grants: [
    { ...read("/fixture/data/public/**"), mode: "permit" },
    { ...read("/fixture/data/secret/**"), mode: "permit" },
  ],
  forbid: [],
};
const USER_BEYOND = {
  schema: authority.POLICY_SCHEMA,
  grants: [{ ...read("/fixture/other/**"), mode: "permit" }],
  forbid: [],
};
const json = (v: unknown) => JSON.stringify(v, null, 2);

/** The authority configuration the entry handed the composition over `w`'s files. */
async function handed(w: World): Promise<LiveRuns["authority"]> {
  const recorded = fakeComposition();
  await reference(w, { createComposition: recorded.create });
  const [first] = recorded.constructed;
  if (first === undefined) {
    throw new Error("no composition was built");
  }
  return first.deps.runs.authority;
}
/** A run's authority over `config`, as the composed run creates it, admitted for one run. */
function admit(config: LiveRuns["authority"]) {
  const ref = { stream: { kind: "run" }, seq: 1, hash: `sha256:${"a".repeat(64)}` };
  const created = authority.createAuthority(config, {
    store: SCOPE,
    ids: () => "g-1",
    header: async () => ref as unknown as contracts.RecordRef,
  });
  if (!created.ok) {
    throw new Error(created.error.code);
  }
  return created.value.admit({
    runId: "run-1",
    facts: { mode: "interactive", channel: true, principal: "p-1", writableRoots: [] },
  });
}
async function admitted(config: LiveRuns["authority"]) {
  const run = await admit(config);
  if (!run.ok) {
    throw new Error(run.error.refusal.code);
  }
  return run.value;
}
/** Each grant's origin and first included path. */
const grantsOf = (run: authority.RunAuthority) =>
  run
    .view()
    .grants()
    .map((g) => [
      g.origin,
      (g.scope as unknown as { paths: { include: string[] } }).paths.include[0],
    ]);

describe("the policy files reach the composition's authority configuration through sdk's reader (AC7)", () => {
  it("reads the layout's operator and user paths into policy@1 layers, with the installation's protected roots", async () => {
    const w = world("paths");
    expect(policyPath(w, "operator")).toBe(`${w.home}/.heniochos/trust/policy.json`);
    expect(policyPath(w, "user")).toBe(`${w.home}/.heniochos/policy.json`);
    writePolicy(w, "operator", json(OPERATOR));
    writePolicy(w, "user", json(USER_WITHIN));

    const config = await handed(w);
    expect(config.policies).toEqual([
      { layer: "operator", document: OPERATOR },
      { layer: "user", document: USER_WITHIN },
    ]);
    const unobserved = { excluded: true, exclusion: { kind: "unobserved" } };
    expect(config.roots).toEqual([
      { root: `${w.home}/.heniochos/custody/root`, purpose: "custody", backup: unobserved },
      { root: `${w.home}/.heniochos/keys`, purpose: "keystore", backup: unobserved },
      { root: `${w.home}/.heniochos/secrets`, purpose: "secrets", backup: unobserved },
    ]);
  });

  it("hands no layer when neither file exists", async () => {
    expect((await handed(world("none"))).policies).toEqual([]);
  });

  it("holds the same configuration in a composition it starts", async () => {
    const w = world("started");
    writePolicy(w, "operator", json(OPERATOR));
    writePolicy(w, "user", json(USER_WITHIN));
    const seen: LiveCoreDeps[] = [];
    const create = (c: LiveCoreConfig, d: LiveCoreDeps) => (
      seen.push(d),
      createLiveCoreComposition(c, d)
    );
    const engine = await started(w, { createComposition: create });
    expect(engine.definitions).toHaveLength(2);
    expect(seen.map((d) => d.runs.authority.policies?.map((p) => p.layer))).toEqual([
      ["operator", "user"],
    ]);
  });
});

describe("T30's precedence over the reference agent's files (AC7)", () => {
  it("lets an operator forbid prevail over a user grant, and resolves a user grant within the operator's as user-policy", async () => {
    const w = world("within");
    writePolicy(w, "operator", json(OPERATOR));
    writePolicy(w, "user", json(USER_WITHIN));
    const run = await admitted(await handed(w));
    expect(grantsOf(run)).toEqual([
      ["operator-policy", "/fixture/data/**"],
      ["user-policy", "/fixture/data/public/**"],
      ["user-policy", "/fixture/data/secret/**"],
    ]);
    const forbids = run
      .view()
      .forbids()
      .filter((f) => JSON.stringify(f).includes("/fixture/data/secret/**"));
    expect(forbids).toHaveLength(1);
  });

  it("refuses a user grant beyond the operator's grants widening_layer at admit", async () => {
    const w = world("beyond");
    writePolicy(w, "operator", json(OPERATOR));
    writePolicy(w, "user", json(USER_BEYOND));
    expect(await admit(await handed(w))).toMatchObject({
      ok: false,
      error: { refusal: { code: "widening_layer" }, cause: "definition_invalid" },
    });
  });

  it("admits the same user grant when the operator file is absent", async () => {
    const w = world("absent");
    writePolicy(w, "user", json(USER_BEYOND));
    const config = await handed(w);
    expect(config.policies?.map((p) => p.layer)).toEqual(["user"]);
    expect(grantsOf(await admitted(config))).toEqual([["user-policy", "/fixture/other/**"]]);
  });
});

describe("a malformed policy file is refused with a typed reason (AC7)", () => {
  it.each([
    ["not JSON", "user", "{ grants: ", ["user"]],
    ["not policy@1 data", "operator", json({ schema: "other" }), ["operator", "schema"]],
    ["not UTF-8 text", "user", new Uint8Array([0xff, 0xfe, 0x7b]), ["user"]],
  ] as const)(
    "refuses a file that is %s policy_invalid at its layer, and builds no composition",
    async (_name, layer, text, path) => {
      const w = world("malformed");
      writePolicy(w, layer, text);
      const recorded = fakeComposition();
      const r = await reference(w, { createComposition: recorded.create });
      expect(r).toMatchObject({ ok: false, error: { code: "policy_invalid", path } });
      expect(recorded.constructed).toEqual([]);
    },
  );
});
