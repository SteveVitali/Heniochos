// T55 AC4's ExecHandle half (REQ-SEC-202; SD-114; ADR-205): with the decision point's authorization
// guard wired, the handle refuses an absent, forged, reused and digest-mismatched authorization, one
// fixture each, and runs a genuine one. `sandbox` has no `authority` edge, so the guard is testkit's
// stand-in, and these are the shared vectors `authority`'s own suite runs against its real guard.
import { fakeCredential } from "@heniochos/contracts";
import type { DecisionContext, ProposedEffect } from "@heniochos/contracts/authority";
import {
  type Sandbox,
  type SandboxAdmission,
  type SandboxHandle,
  createSandbox,
} from "@heniochos/sandbox";
import { AUTHORIZATION_VECTORS, createStandInAuthority } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import {
  CLOCK,
  FENCE,
  PLATFORM,
  RUN,
  execRequest,
  fakeProvider,
  profile,
  recorder,
  recordRef,
} from "./fakes.js";

const ECHO = { kind: "argv", argv: ["echo", "hello"] } as const;
const EFFECT = {
  effect: { run: RUN, ordinal: 1 },
  argsDigest: `hmac-sha256:${"b".repeat(64)}`,
  requirements: [],
} as unknown as ProposedEffect;
const CONTEXT = {
  run: RUN,
  generation: {
    storeEpoch: 0,
    session: 0,
    principalPolicy: 0,
    grants: 0,
    writer: 1,
    scopeFreeze: 0,
    placement: 0,
  },
} as unknown as DecisionContext;

describe("the ExecHandle with the authorization guard wired (AC4, REQ-SEC-202)", () => {
  for (const v of AUTHORIZATION_VECTORS) {
    it(`answers the shared vector "${v.name}"`, async () => {
      const authority = createStandInAuthority(recordRef(1));
      const backend = fakeProvider();
      const sandbox: Sandbox = createSandbox(
        { run: RUN },
        {
          record: recorder().record,
          macos: backend,
          platform: () => PLATFORM,
          clock: CLOCK,
          authorizations: authority.guard,
        },
      );
      const handle = sandbox.handle((await sandbox.admit(profile())) as SandboxAdmission, {
        fence: FENCE,
      }) as SandboxHandle;
      authority.mint(EFFECT, CONTEXT, v.singleUse);
      const answers = [];
      for (const p of v.presented) {
        const r = await handle.exec(ECHO, {
          ...execRequest(),
          authorization: authority.present(p, EFFECT, CONTEXT),
        } as never);
        if (r.kind === "completed") {
          answers.push(null);
        } else if (r.kind === "refused" && r.code === "unauthorized") {
          answers.push(p === "none" ? "absent" : r.path?.at(-1));
        } else {
          answers.push(r.kind);
        }
      }
      expect(answers).toEqual(v.expect);
      expect(backend.spawns()).toBe(v.expect.filter((x) => x === null).length);
    });
  }

  it("consumes a single-use authorization only for a command that passes every other check", async () => {
    const authority = createStandInAuthority(recordRef(1));
    const sandbox = createSandbox(
      { run: RUN },
      {
        record: recorder().record,
        macos: fakeProvider(),
        platform: () => PLATFORM,
        clock: CLOCK,
        authorizations: authority.guard,
      },
    );
    const handle = sandbox.handle((await sandbox.admit(profile())) as SandboxAdmission, {
      fence: FENCE,
    }) as SandboxHandle;
    const a = authority.mint(EFFECT, CONTEXT, true);
    const leaked = await handle.exec(
      { kind: "argv", argv: ["echo", fakeCredential("anthropic-api-key", 1)] },
      { ...execRequest(), authorization: a },
    );
    expect(leaked.kind === "refused" && leaked.code).toBe("credential_in_argv");
    expect((await handle.exec(ECHO, { ...execRequest(), authorization: a })).kind).toBe(
      "completed",
    );
  });

  it("still refuses an expired authorization before the guard, and consumes nothing", async () => {
    const authority = createStandInAuthority(recordRef(1));
    const sandbox = createSandbox(
      { run: RUN },
      {
        record: recorder().record,
        macos: fakeProvider(),
        platform: () => PLATFORM,
        clock: { now: () => Date.parse("2100-01-01T00:00:00.000Z") },
        authorizations: authority.guard,
      },
    );
    const handle = sandbox.handle((await sandbox.admit(profile())) as SandboxAdmission, {
      fence: FENCE,
    }) as SandboxHandle;
    const a = authority.mint(EFFECT, CONTEXT, true);
    const r = await handle.exec(ECHO, { ...execRequest(), authorization: a });
    expect(r.kind === "refused" && [r.code, r.path?.at(-1)]).toEqual(["unauthorized", "expiresAt"]);
    expect(authority.guard.use(a, { run: RUN })).toBeNull();
  });
});
