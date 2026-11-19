import "./no-network.js";
// T60 AC1 across processes (REQ-SEC-400, REQ-SEC-402): an orchestrator stand-in child forks the
// custody+broker child, binds a seeded fake provider key that only custody holds, calls through the
// broker on a brokered handle to an endpoint that checks the real key and echoes it, and closes. A census
// over the orchestrator's heap snapshot (the memory dump hook), its environment and arguments, every
// broker frame it received, every event and record it drafted and every content it stored finds the key
// nowhere, while the endpoint accepted it. This process builds the key only to search for it. The content
// writer's half of REQ-SEC-402 (only its own scope's keys, zero-filled on close) is keystore's
// `keystore.scope-keys` case (T32); the broker's own held buffers are `secrets/held-values-…`.
import { type ChildProcess, fork } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SCRUBBED } from "@heniochos/egress";
import { afterEach, describe, expect, it } from "vitest";
import { SECRET } from "./secret-cases.js";
import { onTeardown, teardown, tempDir } from "./support.js";

afterEach(teardown);
const ORCHESTRATOR = fileURLToPath(new URL("./fixtures/orchestrator.child.mjs", import.meta.url));

describe("no long-lived secret in the orchestrator (AC1)", () => {
  it("a census over the orchestrator's memory, environment, arguments, frames, events, records and content finds the provider key nowhere", async () => {
    const dir = tempDir("census");
    const child: ChildProcess = fork(ORCHESTRATOR, [], {
      env: {},
      execArgv: [],
      serialization: "advanced",
      stdio: ["ignore", "ignore", "ignore", "ipc"],
    });
    onTeardown(() =>
      child.exitCode === null && child.signalCode === null ? child.kill("SIGKILL") : undefined,
    );
    const report = await new Promise<{
      snapshot: string;
      steps: boolean[];
      frames: unknown[];
      drafts: unknown[];
      contents: unknown[];
      answer: { status: number; body: string; headers: Record<string, string> };
      argv: number;
      execArgv: number;
      names: string[];
    }>((resolve) => (child.once("message", (m) => resolve(m as never)), child.send({ dir })));
    const heap = readFileSync(report.snapshot);
    // A heap snapshot holds every flat string (all an IPC frame, an HTTP answer or the environment can deliver) but no buffer contents, so the frames are searched as bytes too.
    const recorded = JSON.stringify(
      [report.frames, report.drafts, report.contents, report.answer],
      (_k, v: unknown) => (v instanceof Uint8Array ? Buffer.from(v).toString("latin1") : v),
    );
    expect([
      report.steps.every(Boolean),
      report.answer.status,
      report.answer.body.includes(SCRUBBED),
      report.answer.headers["x-echo"] === SCRUBBED,
    ]).toEqual([true, 200, true, true]);
    expect([
      heap.length > 1_000_000,
      heap.includes("heniochos-ph-"),
      heap.includes(SECRET),
    ]).toEqual([true, true, false]);
    expect([
      recorded.includes(SECRET),
      recorded.includes("secrets.bindings.bound"),
      recorded.includes("secrets.placement.minted"),
    ]).toEqual([false, true, true]);
    expect([
      report.argv,
      report.execArgv,
      report.names.filter((n) => n !== "__CF_USER_TEXT_ENCODING"),
    ]).toEqual([2, 0, []]);
  });
});
