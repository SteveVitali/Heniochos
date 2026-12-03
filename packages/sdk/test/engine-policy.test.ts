import "./no-network.js";
// T94m.3 deliverables 2 and 4 (ADR-334; AC2): retention authority on the composed engine. Governance's
// `authorize` for `data.policy` asks the engine's guarded identity, so at C0, in production, every
// override and restriction is refused before any record. The bindings are proven under the test-only
// identity of `erasure-support.ts`, extended to `data.policy`. Each world is T94h's engine world over
// SQLite under a per-test temporary root, with T94a's sidecar and the fixture backend.
import { join } from "node:path";
import type { Digest, EventEnvelope } from "@heniochos/contracts";
import type { ErasureScopeRef, PrincipalAuthSession } from "@heniochos/contracts/authority";
import { describe, expect, it } from "vitest";
import { type EngineWorld, engineWorld, runOf, terminalOf } from "./engine-support.js";
import { erasingIdentity } from "./erasure-support.js";
import { TASK, scopeOf, start, systemOf } from "./governance-support.js";
import { SCOPE, world } from "./live-support.js";

/** The exposed governance and a request of each policy change on its current version. */
async function policy(e: EngineWorld) {
  const g = e.k.c.governance();
  if (!g.ok) {
    throw new Error(g.error.code);
  }
  const base = async () => (await g.value.policy()).version as Digest;
  return {
    governance: g.value,
    override: async (session: PrincipalAuthSession) =>
      g.value.override({
        class: "content",
        days: 60,
        purpose: "incident_review",
        base: await base(),
        session,
      }),
    restrict: async (scope: ErasureScopeRef, session: PrincipalAuthSession) =>
      g.value.restrict({
        scope,
        reason: "legal_hold",
        reviewAt: "2026-02-01T00:00:00.000Z",
        base: await base(),
        session,
      }),
  };
}
/** A session the engine closed when its client closed. */
function closedOf(e: EngineWorld, session: PrincipalAuthSession) {
  const client = e.engine().connect(session);
  if (!client.ok) {
    throw new Error(client.error.code);
  }
  client.value.close();
  return session;
}
const changes = async (e: EngineWorld) =>
  (await systemOf(e.k)).flatMap((x: EventEnvelope) =>
    x.kind === "data.policy.changed"
      ? [(x.payload as { change: { kind: string } }).change.kind]
      : [],
  );
const codeOf = (r: { ok: boolean; error?: { code: string } }) =>
  r.ok ? "recorded" : r.error?.code;

describe("retention authority at C0 (AC2)", () => {
  it("refuses an override and a restriction method_not_found for a current session, and not_authenticated for a closed one, before any record", async () => {
    // The restore sources given on a fresh store bind no restore ports (T94m.3 deliverable 3).
    const w = world("pol-prod");
    const keys = join(w.root, "keys.backup");
    const unproven = { source: async () => ({ kind: "unproven" }) as const };
    const restore = { keys, ...unproven, journal: async () => "unavailable" as const };
    const e = await engineWorld("pol-prod", { w, restore });
    const p = await policy(e);
    const scope = { scope: SCOPE, erasureScope: "conversation:c-p" } as ErasureScopeRef;
    const opened = () => {
      const s = e.identity.openAuthSession();
      if (!s.ok) {
        throw new Error(s.error.code);
      }
      return s.value;
    };
    const before = await systemOf(e.k);
    const answers = [];
    for (const s of [opened(), closedOf(e, opened())]) {
      answers.push(codeOf(await p.override(s)), codeOf(await p.restrict(scope, s)));
    }
    expect(answers).toEqual([
      "method_not_found",
      "method_not_found",
      "not_authenticated",
      "not_authenticated",
    ]);
    expect(await systemOf(e.k)).toEqual(before);
    expect(codeOf(await p.governance.holdRestored({ session: opened() }))).toBe("seam_missing");
  });

  it("records an override and a restriction under the test-only identity, refusing a closed, stale or other principal's session first", async () => {
    const ids = erasingIdentity();
    const e = await engineWorld("pol-test", { identity: ids.wrap });
    const run = runOf(await e.call("runs/start", start("op-p", TASK)));
    await terminalOf(e.k, run);
    const scope = await scopeOf(e.k, run);
    const p = await policy(e);
    const refused = [];
    for (const s of [
      closedOf(e, ids.session()),
      ids.session({ generation: 2 }),
      ids.session({ principal: "principal-2" }),
    ]) {
      refused.push(codeOf(await p.restrict(scope, s)));
    }
    expect(refused).toEqual(["not_authenticated", "forbidden", "forbidden"]);
    expect(await changes(e)).toEqual([]);
    const who = ids.session();
    expect([codeOf(await p.override(who)), codeOf(await p.restrict(scope, who))]).toEqual([
      "recorded",
      "recorded",
    ]);
    expect(await changes(e)).toEqual(["retention", "restriction"]);
  });
});
