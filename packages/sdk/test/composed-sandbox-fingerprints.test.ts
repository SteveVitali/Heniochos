import "./no-network.js";
// T94n.3 deliverable 4, its resumed form (D-T61-4's fingerprint clause; D-T59-5; ADR-345). The run's
// broker keeps the fingerprints it registered, and every sandbox request the run makes carries them: the
// start's, through the `sandbox` field given to `runAdmission`, and a resume's one request, made at the
// resume's build (T94n.2b; ADR-342), carrying the restarted broker's. The run dispatches a granted CHECK
// before its stop, so its placement's probe is recorded (ADR-337 decision 6), and is stopped `evicted` at
// its second model request, outside the kernel window. The fixture backend's guard reads the request's
// fingerprints (`composed-support.ts`, `spawnGuard`); the real backend's refusal is the tooling case's.
// The mutant (the build's request without them) fails the resumed assertion. Fake credentials only.
import { type RegisteredFingerprints, ok } from "@heniochos/contracts";
import type { ComposedRunDeps } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import type { RunSandboxRequest } from "../src/defaults/run-sandbox.js";
import { CHECK, ofKind } from "./composed-support.js";
import { evictedAfter, resumedBy } from "./recovery-support.js";

interface Watched {
  readonly requests: RunSandboxRequest[];
  readonly registered: RegisteredFingerprints[];
}
/** `d` with its sandbox requests and its broker's registered fingerprints watched (test wraps only). */
function watched(d: ComposedRunDeps, into: Watched): ComposedRunDeps {
  return {
    ...d,
    composition: {
      ...d.composition,
      sandbox: (q) => (into.requests.push(q), d.composition.sandbox(q)),
      egress: async (start, e) => {
        const h = await d.composition.egress(start, e);
        return h.ok
          ? ok({
              ...h.value,
              fingerprints: async (secrets: Parameters<typeof h.value.fingerprints>[0]) => {
                const r = await h.value.fingerprints(secrets);
                if (r.ok) {
                  into.registered.push(r.value);
                }
                return r;
              },
            })
          : h;
      },
    },
  };
}

describe("the run's fingerprints in its sandbox requests (T94n.3 deliverable 4)", () => {
  it("passes the start's broker's fingerprints at the start, and the restarted broker's at the resume's build", async () => {
    const start: Watched = { requests: [], registered: [] };
    const s = await evictedAfter(
      "sandbox-fingerprints",
      33,
      [[{ tool: "shell", id: "toolu_1", input: { argv: [CHECK] } }]],
      { edit: (q, d) => [q, watched(d, start)] },
    );
    expect(s.exit).toMatchObject({ kind: "suspended" });
    expect(start.registered).toHaveLength(1);
    expect(start.requests).toHaveLength(1);
    expect(start.requests[0]?.fingerprints).toBe(start.registered[0]);
    const resume: Watched = { requests: [], registered: [] };
    const r = await resumedBy(s, [], { deps: (d) => watched(d, resume) });
    expect(ofKind(r.events, "ledger.run.resumed")).toHaveLength(1);
    expect(resume.registered).toHaveLength(1);
    expect(resume.requests).toHaveLength(1);
    expect(resume.requests[0]?.fingerprints).toBe(resume.registered[0]);
    // A restarted broker registers under its own key, so its fingerprints are not the start's.
    expect(resume.registered[0]?.fingerprints).not.toEqual(start.registered[0]?.fingerprints);
  });
});
