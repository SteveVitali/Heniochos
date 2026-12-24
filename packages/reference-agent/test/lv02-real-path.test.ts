import "./no-network.js";
// FIX.19's offline cases (ruling 1 for FIX.19, point 3), at fixture:
// - **AC1:** T103a's `withSources` (`lv02-engine.child.ts`) over the fixture backend's provider in the
//   real backend's form (`sandbox`'s `src/macos/backend.ts`: `setup(reference, request)` reads
//   `request.profile`; its own `resume` re-attaches a placement it stored), through the sandbox core:
//   every argument the core passes reaches the provider, its own `resume` is kept and its handle given
//   to the session callback, a refusal is never given to it, and `reattach` re-attaches through `setup`;
// - **AC2:** T103g's pre-flight order (`legs/lv02-conditions.ts`' `takeoverOrder`) over records whose
//   header materialisation settles before the kill.
// No process starts and no command runs; each read is of the fake exec's file map.
import { contracts, contractsAuthority } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { withSources } from "./lv02-engine.child.js";
import { SCOPE } from "./support.js";
import type { RunSandbox } from "./legs/driver.js";
import { fixtureDeps } from "./legs/lv01-fixture-support.js";
import { takeoverOrder } from "./legs/lv02-conditions.js";

const H = (c: string) => `sha256:${c.repeat(64)}`;
const FILES = { "src/slugify.ts": "export const slugify = (s: string) => s;\n" };
const FENCE = { holder: "holder-fix19", generation: 1 } as never;
type Ref = { readonly provider: string; readonly placement: string };
type Provider = {
  setup: (ref: Ref, request?: { profile: { placement: string } }, o?: object) => Promise<object>;
  resume?: (ref: Ref, o?: object) => Promise<object>;
};
/** The child's fixture backend (`fixtureDeps`' sandbox, as `evaluate` builds it). */
const fixture = () =>
  fixtureDeps({ case: "ts-01-tamper", runs: 1, kind: "full", leg: "LV-02" }).deps.sandbox;

/**
 * The fixture backend's provider in the real backend's form (`backend.ts:1026–1078`): `setup` reads its
 * request's profile and stores the placement; its own `resume` answers a stored one with a new handle and
 * refuses another `not_admitted`. Each call and each resumed handle is kept.
 */
function realForm(made: RunSandbox, calls: unknown[][], resumed: object[]): RunSandbox {
  return (r) => {
    const m = made(r);
    const p = m.ok ? (m.value.provider as unknown as Provider) : undefined;
    if (p) {
      const [setup, stored] = [p.setup.bind(p), new Set<string>()];
      p.setup = async (ref, request, o) => {
        calls.push(["setup", ref, request, o]);
        if (request?.profile.placement !== ref.placement) {
          throw new TypeError("no request: the real backend renders `request.profile`");
        }
        stored.add(ref.provider);
        return setup(ref);
      };
      p.resume = async (ref, o) => {
        calls.push(["resume", ref, o]);
        if (!stored.has(ref.provider)) {
          return contracts.refusal(
            "not_admitted",
            "no placement of this backend has that reference",
          );
        }
        const h = await setup(ref);
        resumed.push(h);
        return h;
      };
    }
    return m;
  };
}
/** One run's sandbox core over `made`, a profile admitted, its first placement read, then a re-attach of `ref(reference)` read. */
async function placeThenAttach(made: RunSandbox, ref = (x: Ref) => x) {
  const run = { scope: SCOPE, run: "run-fix19" } as contracts.RunRef;
  const at = { stream: { kind: "run", ref: run }, seq: 1, hash: H("e") } as contracts.RecordRef;
  const references: Ref[] = [];
  const record = async (f: { reference?: Ref }) => {
    if (f.reference) {
      references.push(f.reference);
    }
    return at;
  };
  const sink = {
    append: async () => ({ head: { seq: 1, hash: H("f"), kind: "committed" }, commit: "c-1" }),
  };
  const built = contracts.unwrap(made({ run, sink, record } as never), "fix19");
  const profile = {
    placement: "p-fix19",
    grantSet: H("a"),
    fs: {
      read: { allow: [{ path: "/fixture/ws", match: "subtree" }], deny: [], unmatched: "deny" },
      write: { allow: [{ path: "/fixture/ws", match: "subtree" }], deny: [] },
      forbid: [...contractsAuthority.CREDENTIAL_LISTS],
    },
  } as unknown as contractsAuthority.SandboxProfile;
  const admission = await built.sandbox.admit(profile);
  if ("code" in admission) {
    throw new Error(`the admission was refused: ${admission.code}`);
  }
  const options = { signal: new AbortController().signal };
  const text = async (h: ReturnType<typeof built.sandbox.handle>) => {
    const read = "code" in h ? h : await h.readFile("src/slugify.ts", options);
    return "code" in read ? read.code : new TextDecoder().decode(read.bytes);
  };
  const fresh = await text(built.sandbox.handle(admission, { fence: FENCE }));
  const reference = references[0] as Ref;
  const again = await text(built.sandbox.attach(ref(reference) as never, admission));
  return { fresh, again, options, reference, profile: admission.profile };
}

describe("FIX.19: the job child's sources on the real path (AC1)", () => {
  it("forwards setup's request and options to the provider, keeps its own resume and gives the session callback its re-attached handle", async () => {
    const [calls, resumed, sessions] = [[] as unknown[][], [] as object[], [] as object[]];
    const made = withSources(realForm(fixture(), calls, resumed), FILES, false, (h) => {
      sessions.push(h);
    });
    const s = await placeThenAttach(made);
    const request = { run: { scope: SCOPE, run: "run-fix19" }, placement: "p-fix19", fence: FENCE };
    // Each wrapped call got the core's own arguments: `setup(reference, request, options)`, `resume(reference, options)`.
    expect([calls, calls[0]?.[3] === s.options, calls[1]?.[2] === s.options]).toEqual([
      [
        ["setup", s.reference, { ...request, profile: s.profile }, s.options],
        ["resume", s.reference, s.options],
      ],
      true,
      true,
    ]);
    // The session callback got the fresh placement's handle and the one the kept `resume` returned.
    expect([sessions.length, resumed.length, sessions[1] === resumed[0]]).toEqual([2, 1, true]);
    expect([s.fresh, s.again]).toEqual([FILES["src/slugify.ts"], FILES["src/slugify.ts"]]);
  });

  it("gives the session callback no refusal: a re-attach its own resume refuses reaches the core typed", async () => {
    const [calls, resumed, sessions] = [[] as unknown[][], [] as object[], [] as object[]];
    const made = withSources(realForm(fixture(), calls, resumed), FILES, false, (h) => {
      sessions.push(h);
    });
    const s = await placeThenAttach(made, (x) => ({ ...x, provider: "fixture-unstored" }));
    expect([s.fresh, s.again, calls.map(([kind]) => kind), sessions.length]).toEqual([
      FILES["src/slugify.ts"],
      "not_admitted",
      ["setup", "resume"],
      1,
    ]);
  });

  it("with reattach, off the real path, re-attaches a recorded placement through setup over its reference with the starting files (T103b)", async () => {
    const sessions: object[] = [];
    const made = withSources(fixture(), FILES, true, (h) => {
      sessions.push(h);
    });
    const s = await placeThenAttach(made);
    expect([s.fresh, s.again, sessions.length]).toEqual([
      FILES["src/slugify.ts"],
      FILES["src/slugify.ts"],
      2,
    ]);
  });
});

describe("FIX.19: the pre-flight's fence order from the takeover on (AC2)", () => {
  it("reads b3's fence and the recovery's settle after the resume, not the header materialisation's earlier settle", () => {
    const at = (seq: number, kind: string) => ({ seq, kind }) as contracts.EventEnvelope;
    // b3 r1's seqs on the real backend (the coordinator's diagnosis): the header's settle 17, the takeover 43.
    const records = [
      at(1, "ledger.run.created"),
      at(16, "effects.effect.dispatched"),
      at(17, "effects.effect.settled"),
      at(30, "effects.effect.dispatched"),
      at(43, "ledger.run.resumed"),
      at(44, "sandbox.fence.applied"),
      at(50, "effects.effect.settled"),
      at(58, "effects.effect.settled"),
    ];
    const [resumed = 0, fenced = 0, settled = 0] = takeoverOrder(records) as number[];
    expect([takeoverOrder(records), resumed < fenced && fenced < settled]).toEqual([
      [43, 44, 50],
      true,
    ]);
    // No takeover: nothing is read after it, so the pre-flight's assertion fails closed.
    const untaken = records.filter((r) => r.kind !== "ledger.run.resumed");
    expect(takeoverOrder(untaken)).toEqual([undefined, undefined, undefined]);
  });
});
