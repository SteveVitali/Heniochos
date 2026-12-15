import "./no-network.js";
// FIX.8's AC1 to AC3 (ADR-400): the eval request's `testEnvironment`, over T94i's eval world on the
// fixture backend. AC1: the slot is every in-loop test command's environment and its config's, the
// verifier keeps its spec's, the subject passes, and no record or referenced content holds the value.
// AC2: unset, every command's allowlist is empty and no config holds an environment, in a world whose
// host environment reader holds PATH. AC3: each malformed slot is refused before any subject starts,
// echoing nothing it was given. `@heniochos/verify`'s `createTestCommand` is wrapped to keep each
// config and its placement.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { type Digest, type RunRef, fakeCredential, findCredentials } from "@heniochos/contracts";
import type { LocalTaskReport } from "@heniochos/evals";
import type { EvalRequest } from "@heniochos/sdk";
import type * as Verify from "@heniochos/verify";
import { describe, expect, it, vi } from "vitest";
import type { Composed } from "./composed-support.js";
import {
  CASES,
  EVAL_CHECK,
  type EvalWorld,
  ONE,
  VERIFY,
  evalWorld,
  eventsOf,
} from "./eval-support.js";
import { world } from "./live-support.js";
import { ORACLE } from "./strong-support.js";

const m = vi.hoisted(() => ({ commands: [] as [Verify.TestCommandConfig, string][] }));
vi.mock("@heniochos/verify", async (original) => {
  const v = await original<typeof Verify>();
  const createTestCommand: typeof v.createTestCommand = (config, deps) => (
    m.commands.push([config, deps.exec.placement]),
    v.createTestCommand(config, deps)
  );
  return { ...v, createTestCommand };
});

const SLOT = "/opt/fixture-toolchain/bin";
const sha = (b: Uint8Array) => `sha256:${createHash("sha256").update(b).digest("hex")}`;
type Seen = { command: { argv?: string[] }; request: { environment?: Record<string, unknown> } };
/** The environment of each command the backend saw whose program is `program`. */
const envsOf = (seen: unknown[], program: string) =>
  (seen as Seen[]).filter((s) => s.command.argv?.[0] === program).map((s) => s.request.environment);
const runsIn = async (e: EvalWorld) => {
  const store = e.k.c.store();
  return store.ok
    ? (await store.value.ledger.reader.streams()).filter((s) => s.kind === "run").length
    : -1;
};
/** Each content reference in `events`' payloads, read as text ("" when unread). */
async function contentOf(k: Composed, events: readonly { payload: unknown }[]) {
  const refs: unknown[] = [];
  const walk = (v: unknown): void => {
    if (v && typeof v === "object") {
      const keyed = (v as { digestDomain?: unknown }).digestDomain === "keyed-content@1";
      return keyed ? void refs.push(v) : Object.values(v).forEach(walk);
    }
  };
  walk(events.map((e) => e.payload));
  const store = k.c.store();
  const read = async (ref: unknown) =>
    store.ok ? await store.value.ledger.reader.content(ref as never) : undefined;
  return Promise.all(
    refs.map(async (ref) => {
      const r = await read(ref);
      return r?.state === "ok" ? new TextDecoder().decode(r.bytes) : "";
    }),
  );
}
/** Case a's eval in its own cell with `over`: its subject's root, records and end, and its scoring records. */
async function evalOf(e: EvalWorld, cell: string, over: Partial<EvalRequest> = {}) {
  m.commands.length = 0;
  const config = { ...e.request().config, cell };
  const r = await e.k.c.eval(e.request({ version: ONE.version, config, ...over }));
  if (!r.ok) {
    throw new Error(JSON.stringify(r.error));
  }
  const t = r.value.trials[0] as LocalTaskReport["trials"][number];
  const subject = await eventsOf(e.k, t.attempts.at(-1)?.run as RunRef);
  return {
    root: `${e.root}/subjects/${t.identity.trial}.1`,
    subject,
    scoring: await eventsOf(e.k, t.scoring.run),
    end: subject.find((x) => x.kind === "ledger.run.completed")?.payload,
  };
}

describe("the eval path's in-loop test environment (FIX.8 AC1 to AC3)", () => {
  it("refuses each malformed slot before any subject starts, echoing nothing, then gives a good slot to every in-loop test command alone", async () => {
    const seen: unknown[] = [];
    const w = world("eval-env-set");
    const write = {
      kind: "fs.write",
      scope: { paths: { include: [`${w.home}/tools/**`], except: [] }, mode: "modify" },
      mode: "permit",
    };
    const e = await evalWorld("eval-env-set", { w, seen, grants: () => [write] });
    let gets = 0;
    const { datasets } = e.request();
    const counted = { get: (v: Digest) => ((gets += 1), datasets.get(v)) };
    // The layout root (the eval root's parent) with its last component upper-cased.
    const layout = e.root.slice(0, -"/evals".length);
    const cut = layout.lastIndexOf("/");
    const upper = `${layout.slice(0, cut)}${layout.slice(cut).toUpperCase()}/evals/subjects/x/bin`;
    const token = fakeCredential("npm-token", 81);
    expect(findCredentials(`/opt/${token}/bin`)).not.toEqual([]);
    const P = ["testEnvironment", "PATH"];
    // Each case, its slot, its refusal's path, and what the refusal may not hold: the values and
    // unknown keys given.
    const refused: [string, unknown, (string | number)[], string[]][] = [
      ["3.1 key", { PATH: SLOT, HOME: "/h" }, ["testEnvironment"], [SLOT, "HOME", "/h"]],
      ["3.1 no PATH", { NODE_OPTIONS: "--x" }, ["testEnvironment"], ["NODE_OPTIONS", "--x"]],
      ["3.1 not an object", "/usr/bin", ["testEnvironment"], ["/usr/bin"]],
      ["3.2 empty", { PATH: "" }, P, []],
      ["3.2 control", { PATH: "/usr/bin\u0007:/bin" }, P, ["/usr/bin\u0007:/bin"]],
      ["3.3 credential", { PATH: `/opt/${token}/bin` }, P, [token]],
      ["3.4 empty segment", { PATH: "/a::/b" }, [...P, 1], ["/a::/b"]],
      ["3.4 relative", { PATH: "bin" }, [...P, 0], ["bin"]],
      ["3.4 not normal", { PATH: "/a/../b" }, [...P, 0], ["/a/../b"]],
      ["3.5 layout root", { PATH: `${e.root}/subjects/x/bin` }, [...P, 0], [`${e.root}/subjects`]],
      ["3.5 fold", { PATH: upper }, [...P, 0], [upper]],
      ["3.5 write grant", { PATH: `${w.home}/tools/bin` }, [...P, 0], [`${w.home}/tools`]],
    ];
    const runs = await runsIn(e);
    for (const [at, testEnvironment, path, held] of refused) {
      const r = await e.k.c.eval(e.request({ datasets: counted, testEnvironment } as never));
      expect([at, r.ok ? "ok" : [r.error.code, r.error.path]]).toEqual([
        at,
        ["test_environment_invalid", path],
      ]);
      const json = JSON.stringify(r);
      for (const s of held) {
        expect(json).not.toContain(JSON.stringify(s).slice(1, -1));
      }
      expect([await runsIn(e), gets, seen.length]).toEqual([runs, 0, 0]);
    }
    // AC1: a good slot over the same world runs, and reaches the in-loop test command alone.
    const r = await evalOf(e, "cell-env-set", {
      datasets: counted,
      testEnvironment: { PATH: SLOT },
    });
    expect(gets).toBeGreaterThan(0);
    const checks = envsOf(seen, EVAL_CHECK);
    expect(checks).not.toEqual([]);
    for (const env of checks) {
      expect([env?.allowlist, env?.exposures]).toEqual([{ PATH: SLOT }, []]);
    }
    const entries = Object.keys(CASES[0]?.tests.files ?? {}).map((p) => ({
      path: p,
      digest: sha(readFileSync(`${r.root}/${p}`)),
    }));
    expect(m.commands).not.toEqual([]);
    for (const [config, placement] of m.commands) {
      expect([config.environment, config.oracleFiles, placement]).toEqual([
        { PATH: SLOT },
        { root: r.root, entries },
        ORACLE,
      ]);
    }
    const verifies = envsOf(seen, VERIFY);
    expect(verifies).not.toEqual([]);
    for (const env of verifies) {
      expect(env?.allowlist).toEqual({ PATH: "/usr/bin:/bin" });
    }
    expect(r.end).toMatchObject({ verification: { required: true, status: "passed" } });
    expect(r.scoring).not.toEqual([]);
    for (const events of [r.subject, r.scoring]) {
      expect(JSON.stringify(events)).not.toContain(SLOT);
      expect((await contentOf(e.k, events)).filter((t) => t.includes(SLOT))).toEqual([]);
    }
  }, 300_000);

  it("leaves an unset slot's command environment empty and its config without one, never reading the host's", async () => {
    const seen: unknown[] = [];
    const e = await evalWorld("eval-env-unset", { seen });
    expect(e.k.w.host.environment().PATH).toBe("/usr/bin:/bin");
    const r = await evalOf(e, "cell-env-unset");
    const checks = envsOf(seen, EVAL_CHECK);
    expect(checks).not.toEqual([]);
    for (const env of checks) {
      expect(env?.allowlist).toEqual({});
    }
    expect(m.commands).not.toEqual([]);
    for (const [config] of m.commands) {
      expect(Object.hasOwn(config, "environment")).toBe(false);
    }
    expect(r.end).toMatchObject({ verification: { required: true, status: "passed" } });
  }, 300_000);
});
