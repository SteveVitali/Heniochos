import "./no-network.js";
// T94o's direct case of `withOracleLayer` (worker ruling 1; ADR-365, refining ADR-359): a strong
// run's oracle forbid joins a request `repository` layer in its place, since authority takes each
// layer once.
import { POLICY_SCHEMA } from "@heniochos/authority";
import type { Digest } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import { oracleOf, withOracleLayer } from "../src/defaults/run-parts.js";

const entries = [{ path: "tests/a.test.ts", digest: `sha256:${"a".repeat(64)}` as Digest }];
const oracle = oracleOf({ id: "exec-1" }, { root: "/w", entries }, "/m")?.layer;
const added = (oracle?.document as { forbid: unknown[] }).forbid;
const paths = { include: ["/w/out.json"], except: [] };
const own = { id: "instruments", kind: "fs.write", scope: { paths, mode: "modify" } };
const user = { layer: "user", document: { schema: POLICY_SCHEMA, grants: [], forbid: [] } };
const repository = {
  layer: "repository",
  document: { schema: POLICY_SCHEMA, grants: [{ kind: "exec" }], forbid: [own], extra: 1 },
};

describe("the oracle's layer joined with the request's (T94o, worker ruling 1)", () => {
  it("joins the oracle's forbid after a request repository layer's own, in its place, mutating nothing", () => {
    const given = [user, repository];
    const before = structuredClone(given);
    const joined = withOracleLayer(given, oracle);
    expect(joined).toEqual([
      user,
      { layer: "repository", document: { ...repository.document, forbid: [own, ...added] } },
    ]);
    expect(given).toEqual(before);
  });

  it("appends the oracle's layer with no request repository layer, or one already naming its forbid", () => {
    expect(withOracleLayer([user], oracle)).toEqual([user, oracle]);
    const held = { ...repository, document: { ...repository.document, forbid: [...added] } };
    expect(withOracleLayer([held], oracle)).toEqual([held, oracle]);
  });

  it("gives the request's layers as they are with no oracle", () => {
    const given = [user, repository];
    expect(withOracleLayer(given, undefined)).toBe(given);
  });
});
