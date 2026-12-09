import "./no-network.js";
// T94o AC2 (deliverable 1; REQ-SEC-342; ADR-365), on the composed run over the scope's SQLite store and
// T94a's one sidecar: a fresh start binds its plan's trust resolution. The reference cell, every
// component first-party, records `compose.plan.bound` with the resolution's binding and the engine's
// definition digest, and no `trust` member. The seam case and the no-`firstParty` mutant are
// `composed-plan-trust-mutant.test.ts`'; the unidentified start is `composed-run.test.ts`'.
import { digest, unwrap } from "@heniochos/contracts";
import { compileDefinition, referenceCodingDefinition } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { startRun } from "../dist/defaults/composed-run.js";
import {
  MODEL,
  ROUTE_PATH,
  backend,
  composed,
  depsOf,
  eventsOf,
  install,
  requestOf,
  seamsFor,
} from "./composed-support.js";

const coding = () => referenceCodingDefinition({ model: MODEL });
const KINDS = coding().plan.components.map((c) => c.declaration.kind);

describe("the start binds its plan's trust resolution (T94o AC2)", () => {
  it("records the reference cell's resolution with the definition digest, and no trust member", async () => {
    const k = await composed("plan-trust");
    install(k.w, KINDS);
    k.replay([ROUTE_PATH, ROUTE_PATH, ROUTE_PATH]);
    const definitionDigest = unwrap(digest(coding()), "sdk-test");
    const request = requestOf(k.w, 1, coding());
    const deps = depsOf(k, seamsFor({ history: [] }), backend());
    const started = await startRun(request, deps, { definitionDigest });
    if (!started.ok) {
      throw new Error(JSON.stringify(started.error));
    }
    const exit = (await started.value.run.handle.exit) as { outcome?: object };
    expect(exit.outcome).toMatchObject({ kind: "completed" });
    const events = await eventsOf(k, request.run);
    const bound = events.find((e) => e.kind === "compose.plan.bound")?.payload as {
      binding: Record<string, unknown>;
    };
    const { plan: _stored, ...binding } = bound.binding;
    const digests = k.w.host.implDigests(KINDS).digests;
    const compiled = compileDefinition(coding(), { implDigests: digests });
    expect(compiled.ok && compiled.value.plan.identified).toBe(true);
    expect(binding).toEqual(
      compiled.ok && { ...compiled.value.resolution.binding, definitionDigest },
    );
    expect(Object.hasOwn(bound.binding, "trust")).toBe(false);
  });
});
