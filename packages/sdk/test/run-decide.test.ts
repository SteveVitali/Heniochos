import "./no-network.js";
// Worker ruling 3 for T94j, F4 (ADR-316): an approved call presents the authorization the point last
// minted for the same effect, arguments and requirements; any other is presented as it is, so the gate's
// re-check and the sandbox guard judge it unchanged (a stale one is refused `mismatched`).
import type { Authorization } from "@heniochos/contracts/authority";
import { describe, expect, it } from "vitest";
import { latestAuthorization } from "../src/defaults/run-decide.js";

const run = { scope: { store: "s" }, run: "run-latest" };
const auth = (id: string, o: { ordinal?: number; args?: string; requirements?: string } = {}) =>
  ({
    decision: id,
    effect: { run, ordinal: o.ordinal ?? 3 },
    args: o.args ?? "hmac-sha256:a",
    requirements: o.requirements ?? "sha256:r",
  }) as unknown as Authorization;

describe("an approved call's latest authorization (F4)", () => {
  it("presents the latest mint for the same effect, arguments and requirements", () => {
    const latest = new Map([[3, auth("au-latest")]]);
    expect(latestAuthorization(latest, auth("au-kernel"))).toBe(latest.get(3));
  });

  it("substitutes nothing when the arguments, requirements or effect differ, or nothing was minted since", () => {
    const latest = new Map([[3, auth("au-latest")]]);
    for (const given of [
      auth("au-kernel", { args: "hmac-sha256:b" }),
      auth("au-kernel", { requirements: "sha256:other" }),
      auth("au-kernel", { ordinal: 4 }),
    ]) {
      expect(latestAuthorization(latest, given)).toBe(given);
    }
    const kernel = auth("au-kernel");
    expect(latestAuthorization(new Map(), kernel)).toBe(kernel);
    expect(latestAuthorization(latest, undefined)).toBeUndefined();
  });
});
