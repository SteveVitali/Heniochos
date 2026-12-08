import "./loopback.js";
// T94n.5a AC2 (deliverable 3; ADR-353) on the composed run over SQLite, through T94h's engine and the real
// sidecar, under a networked `exec` profile: the stub preset's credentialed route with the fixture
// backend's broker hop (T94j.1's `broker-support`). A skill script mints nothing: its dispatch records no
// policy load, mint or revoke under its ordinal, its command's request carries no credentials, and its
// stand-in interpreter's dial of the broker's listener is answered 407. A `shell` call in the same run
// still loads, mints and revokes. AC5: no record, store file, body or request header holds a fake key.
// Fake credentials only; every root is temporary; the stub is this file's own.
import type { EventEnvelope } from "@heniochos/contracts";
import type { PlacementCredentials } from "@heniochos/contracts/compute";
import { describe, expect, it } from "vitest";
import {
  CALLER,
  TOOL_KEY,
  TOOL_KEY_NAME,
  connectVia,
  credentialsOf,
  probedListener,
  stub,
  stubGrants,
  stubPreset,
} from "./broker-support.js";
import { KEY, ROUTE_PATH, backend, exchange, requestOf } from "./composed-support.js";
import { CODING, recordsOf, runOf, terminalOf } from "./engine-support.js";
import {
  SELECTION,
  SH,
  commandGrant,
  createGrant,
  invocation,
  leakedIn,
  scriptCall,
  scripted,
  send,
  skillEngine,
  stepped,
} from "./skill-support.js";

const NONE = { records: false, store: false, requests: false };
const toolOf = (e: EventEnvelope) => (e.payload as { tool?: { id?: string } }).tool?.id;
const effectOf = (e: EventEnvelope) => (e.scope as { effect?: number } | undefined)?.effect;
const MINTS = ["egress.policy.loaded", "secrets.placement.minted", "secrets.placement.revoked"];

describe("a skill script under a networked exec profile (T94n.5a AC2)", () => {
  it("mints nothing for a script, whose dial is answered 407, while shell still loads, mints and revokes", async () => {
    const s = await stub();
    const r = await skillEngine("script-broker", scripted("fmt"), {
      host: (w) => ({
        programs: [CALLER],
        grants: [...stubGrants(s.port), createGrant(w.home), commandGrant(w.home)],
      }),
      env: { [TOOL_KEY_NAME]: TOOL_KEY },
    });
    const { e } = r;
    const presented: {
      script?: PlacementCredentials | undefined;
      shell?: PlacementCredentials | undefined;
    } = {};
    const dials: number[] = [];
    const b = backend({
      brokerHop: true,
      programs: {
        // The stand-in interpreter: no credentials, so its tunnel through the broker carries no known token.
        [SH]: async (_o, request, echo) => {
          presented.script = credentialsOf(request);
          dials.push((await connectVia(probedListener(b), "unknown", "127.0.0.1:9")).status);
          return echo?.("checked");
        },
        [CALLER]: async (_o, request, echo) => {
          presented.shell = credentialsOf(request);
          return echo?.("called");
        },
      },
    });
    e.backend = b;
    const placement = requestOf(r.w, 0, CODING).placement;
    e.request = {
      skills: SELECTION,
      placement: { ...placement, presets: [stubPreset(s.port)] },
    } as typeof e.request;
    e.k.script([
      exchange(ROUTE_PATH, [scriptCall("toolu_1") as never]),
      exchange(ROUTE_PATH, [scriptCall("toolu_2") as never]),
      exchange(ROUTE_PATH, [{ tool: "shell", id: "toolu_3", input: { argv: [CALLER] } }]),
      exchange(ROUTE_PATH),
    ]);
    const started = e.call("runs/start", {
      operationId: "op-broker",
      definition: { tag: "coding" },
    });
    stepped(e.k, {
      1: async () =>
        void (await send(
          e,
          r.sender.client,
          runOf(await started),
          "op-invoke",
          invocation("fmt", r.sender.session),
        )),
    });
    const run = runOf(await started);
    expect((await terminalOf(e.k, run)).kind).toBe("ledger.run.completed");
    const events = await recordsOf(e.k, run);
    const intended = (tool: string) =>
      events.find((x) => x.kind === "effects.effect.intended" && toolOf(x) === tool);
    const [script, shell] = [
      effectOf(intended("skill.script") as EventEnvelope),
      effectOf(intended("shell") as EventEnvelope),
    ];
    expect([typeof script, typeof shell]).toEqual(["number", "number"]);
    // An ordinal's placement mint: the policy load between its marker and its settle, and the mint and
    // revoke in its scope.
    const seqOf = (kind: string, ordinal?: number) =>
      events.find((x) => x.kind === kind && effectOf(x) === ordinal)?.seq ?? -1;
    const minted = (ordinal?: number) =>
      events
        .filter((x) =>
          x.kind === "egress.policy.loaded"
            ? x.seq > seqOf("effects.effect.dispatched", ordinal) &&
              x.seq < seqOf("effects.effect.settled", ordinal)
            : MINTS.includes(x.kind) && effectOf(x) === ordinal,
        )
        .map((x) => x.kind);
    // The script: no load, mint or revoke under its ordinal, no credentials, and its dial refused 407.
    expect(minted(script)).toEqual([]);
    expect(presented.script).toBeUndefined();
    expect(dials).toEqual([407]);
    // `shell` in the same run still loads, mints and revokes, and its command carries its credentials.
    expect(minted(shell)).toEqual(MINTS);
    expect(presented.shell).toBeDefined();
    expect(leakedIn(e.k, events, TOOL_KEY)).toEqual(NONE);
    expect(leakedIn(e.k, events, KEY)).toEqual(NONE);
  });
});
