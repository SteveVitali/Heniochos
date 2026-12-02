import "./loopback.js";
// T94j.1 deliverable 3 (D-T59-5's `mint` and `revoke` clauses; REQ-SEC-424, REQ-SEC-447; ADR-318), over the
// real SQLite store and T94a's sidecar, with a credentialed route on a preset that is not a model preset
// (a model route is metered, and fails `budget_unavailable` before T94m's lease gate):
// - each dispatch in the run's `exec` placement records `egress.policy.loaded` and
//   `secrets.placement.minted` after its marker and before its command, under its gate ordinal, and
//   `secrets.placement.revoked` after its settle; its command presents the minted credentials and its
//   authorization, and its request reaches the stub with the key in its slot only;
// - with the workspace's materialisation on the gate before the calls (at the header since T94k),
//   each record names the call's gate ordinal, never the plane's own counter; a second dispatch
//   loads and mints again under a fresh route token;
// - the admission binds the tool key on the exec placement's route beside the model's;
// - with `load` refused, the dispatch runs no command and settles a typed tool error;
// - only a `sandboxed-exec` call is a dispatch in the placement: `submit` and a stand-in MCP call are not.
// Fake credentials only; every root is temporary; the stubs are this file's own.
import type { EventEnvelope } from "@heniochos/contracts";
import { err, refusal } from "@heniochos/contracts";
import type { PlacementCredentials } from "@heniochos/contracts/compute";
import { loadWorkspaceManifest } from "@heniochos/sandbox";
import { codingTools } from "@heniochos/tools";
import { describe, expect, it } from "vitest";
import { runsInPlacement } from "../src/defaults/run-tools.js";
import { kindsOf, startAsking } from "./approval-support.js";
import {
  CALLER,
  TOOL_KEY,
  brokerWorld,
  credentialsOf,
  postVia,
  stub,
  stubGrants,
  stubPreset,
} from "./broker-support.js";
import { FENCE, PLACEMENT, eventsOf, resultsOf } from "./composed-support.js";

const shell = (id: string) => ({ tool: "shell", id, input: { argv: [CALLER] } });
const effectOf = (e: EventEnvelope | undefined) => (e?.scope as { effect?: number }).effect;
/** The seq of the first `kind` record after `from`, optionally scoped to effect `n`. */
const after = (events: readonly EventEnvelope[], kind: string, from: number, n?: number) =>
  events.find((e) => e.kind === kind && e.seq > from && (n === undefined || effectOf(e) === n))
    ?.seq ?? -1;

describe("load, mint and revoke at each dispatch in the exec placement (AC2)", () => {
  it("loads and mints after the marker under the gate ordinal, presents them to the command, and revokes after the settle, afresh at each dispatch", async () => {
    const { k, time } = await brokerWorld("dispatch-order");
    const s = await stub();
    const seen: { command: { argv?: string[] }; request: unknown }[] = [];
    const calls: { credentials?: PlacementCredentials; status: number; kinds: string[] }[] = [];
    const manifest = loadWorkspaceManifest({
      schema: "heniochos/workspace-manifest@1",
      entries: { "notes.txt": { kind: "file", content: { text: "hello" } } },
    });
    const r = await startAsking(k, 31, [[shell("toolu_1")], [shell("toolu_2")]], {
      time,
      host: { programs: [CALLER], grants: stubGrants(s.port) },
      backend: {
        brokerHop: true,
        seen: seen as never,
        programs: {
          [CALLER]: async (_o, request, echo) => {
            const credentials = credentialsOf(request);
            const reached = credentials ? await postVia(credentials) : { status: 0 };
            await k.brokers.at(-1)?.flush();
            const now = await eventsOf(k, r.run);
            calls.push({
              ...(credentials ? { credentials } : {}),
              ...reached,
              kinds: now.map((e) => e.kind),
            });
            return echo?.("called");
          },
        },
      },
      edit: (request, deps) => [
        {
          ...request,
          placement: { ...request.placement, presets: [stubPreset(s.port)] },
          workspace: {
            manifest: manifest.ok ? manifest.value : (undefined as never),
            root: `${k.w.root}/workspace`,
          },
        },
        deps,
      ],
    });
    const exit = await r.exit();
    const events = await eventsOf(k, r.run);
    expect(exit.outcome).toMatchObject({ kind: "completed" });
    // Both requests reached the stub with the key in its slot, never the placeholder.
    expect(calls.map((c) => c.status)).toEqual([200, 200]);
    expect(s.seen).toEqual([TOOL_KEY, TOOL_KEY]);
    // The admission bound the tool key on the exec placement's route, beside the model route's key.
    const bound = kindsOf(events, "secrets.bindings.bound")[0]?.payload as {
      bindings: { secret: { name: string } }[];
    };
    expect(bound.bindings.map((b) => b.secret.name).sort()).toEqual(
      ["FIXTURE_PROVIDER_KEY", "FIXTURE_TOOL_KEY"].sort(),
    );
    // The materialisation took a gate ordinal at the header, before the calls (T94k), so the second
    // call's gate ordinal is past the plane's own count of two calls.
    const intents = kindsOf(events, "effects.effect.intended");
    const ordinals = intents
      .filter((e) => (e.payload as { tool: { id: string } }).tool.id === "shell")
      .map(effectOf);
    expect(ordinals).toHaveLength(2);
    expect(ordinals[1]).toBeGreaterThan(2);
    const minted = kindsOf(events, "secrets.placement.minted").filter(
      (e) => (e.payload as { placement: string }).placement === PLACEMENT,
    );
    const verifier = intents.find(
      (e) => (e.payload as { tool: { id: string } }).tool.id === "verify.test-command",
    );
    expect(minted.map((e) => (e.payload as { origin?: number }).origin)).toEqual([
      ...ordinals,
      effectOf(verifier),
    ]);
    for (const n of [...ordinals, effectOf(verifier)] as number[]) {
      const marker = after(events, "effects.effect.dispatched", 0, n);
      const loaded = after(events, "egress.policy.loaded", marker);
      const mint = minted.find((e) => (e.payload as { origin?: number }).origin === n)?.seq ?? -1;
      const settled = after(events, "effects.effect.settled", 0, n);
      const revoked = after(events, "secrets.placement.revoked", 0, n);
      expect([marker < loaded, loaded < mint, mint < settled, settled < revoked]).toEqual([
        true,
        true,
        true,
        true,
      ]);
    }
    // At each command its mint is recorded and its revocation is not yet.
    expect(calls.map((c) => c.kinds.filter((x) => x.startsWith("secrets.placement.")))).toEqual([
      ["secrets.placement.minted", "secrets.placement.minted"],
      [
        "secrets.placement.minted",
        "secrets.placement.minted",
        "secrets.placement.revoked",
        "secrets.placement.minted",
      ],
    ]);
    // Each dispatch minted under a fresh route token, the placement's own, and its request names its ordinal.
    const [first, second] = calls.map((c) => c.credentials);
    expect(first?.routeToken).not.toBe(second?.routeToken);
    expect([first?.placement, first?.origin, second?.origin]).toEqual([PLACEMENT, ...ordinals]);
    const decided = kindsOf(events, "egress.request.decided").map(
      (e) => (e.payload as { origin?: number }).origin,
    );
    expect(decided).toEqual(expect.arrayContaining(ordinals));
    // Each command carried its credentials and its effect's authorization.
    const commands = seen.filter((x) => x.command.argv?.[0] === CALLER);
    expect(
      commands.map((x) => [
        credentialsOf(x.request)?.origin,
        Boolean((x.request as { authorization?: unknown }).authorization),
      ]),
    ).toEqual(ordinals.map((n) => [n, true]));
  });

  it("runs no command and answers a typed tool error when the dispatch's load is refused", async () => {
    const { k, time } = await brokerWorld("dispatch-refused");
    const s = await stub();
    const seen: { command: { argv?: string[] } }[] = [];
    const r = await startAsking(k, 32, [[shell("toolu_1")]], {
      time,
      host: { programs: [CALLER], grants: stubGrants(s.port) },
      backend: { brokerHop: true, seen: seen as never },
      edit: (request, deps) => [
        { ...request, placement: { ...request.placement, presets: [stubPreset(s.port)] } },
        {
          ...deps,
          composition: {
            ...deps.composition,
            egress: async (start, d) => {
              const h = await deps.composition.egress(start, d);
              return h.ok
                ? ({
                    ok: true,
                    value: {
                      ...h.value,
                      load: (p, policy) =>
                        p.id === PLACEMENT
                          ? Promise.resolve(err(refusal("egress_unavailable", "held by the case")))
                          : h.value.load(p, policy),
                    },
                  } as typeof h)
                : h;
            },
          },
        },
      ],
    });
    await r.exit();
    const events = await eventsOf(k, r.run);
    expect(seen.filter((x) => x.command.argv?.[0] === CALLER)).toEqual([]);
    const settled = kindsOf(events, "effects.effect.settled")[0]?.payload as {
      outcome?: { kind?: string; errorClass?: string };
    };
    expect(settled.outcome).toMatchObject({ kind: "tool_error", errorClass: "sandbox_refused" });
    expect(
      kindsOf(events, "secrets.placement.minted").filter(
        (e) => (e.payload as { placement: string }).placement === PLACEMENT,
      ),
    ).toEqual([]);
    expect(resultsOf(k, 1).join("")).toContain("held by the case");
  });

  it("takes only a sandboxed-exec call as a dispatch in the placement: not submit, not an MCP call", () => {
    const unused = () => Promise.reject(new Error("no call runs here"));
    const tools = codingTools(
      { root: "/fixture/workspace", fence: FENCE, submit: { type: "object" } as never },
      { spill: { store: unused, bind: unused } as never },
    ).source.tools;
    expect(Object.fromEntries(tools.map((t) => [t.id, runsInPlacement(t)]))).toMatchObject({
      read: true,
      shell: true,
      write: true,
      edit: true,
      submit: false,
    });
    expect(runsInPlacement({ execution: { placement: "mcp-stdio" } } as never)).toBe(false);
  });
});
