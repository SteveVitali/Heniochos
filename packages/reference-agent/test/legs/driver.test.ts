import "../no-network.js";
// T100 AC3's per-kind cases (SD-171; ADR-393): one condition per seam kind, each entered through the
// driver's public seams against fixture parts, each yielding its typed outcome.
// - **On the composed run** (the reference agent over the fixture backend and scripted transport): a
//   scripted tool call, a malformed call and a provider error through FIX.7's slot, each named in its
//   `model.call.requested.adapter`; a crash through the run's sandbox (SD-189); a kill at a named point.
// - **At part level only:** a timeout (the composed tools stop `hard`, so SD-189's ignored cooperative
//   stop runs over a fixture handle), a redelivery (F1), and a resolver stub and fault hop (SD-190).
// - **The refusals:** a `seam-finding` entry and the withdrawn INJ-05e compose nothing.
// - **The seeded route (FIX.9 AC6, AC7; ADR-401):** INJ-03g's and INJ-05l's seeded files are copied in as
//   `local` entries under the narrowest operator include, and enter no other way.
import { existsSync, readFileSync } from "node:fs";
import { contracts, type contractsCompute, egress, ledger, model, sandbox } from "@heniochos/sdk";
import { createFakeExec } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { NETWORK_BLOCKED } from "../no-network.js";
import { answer, recordsOf, sessionOf, until } from "../composed-world.js";
import type { Captured } from "../flow-support.js";
import { later } from "../support.js";
import { CASE_SET, SEEDED_MATERIAL } from "./cases/case-set.js";
import { type Injection, type RunSandbox, legWorld } from "./driver.js";
import { headless, holdNext, killAt, reissue, withFaults } from "./seams.js";

const SCRIPTED = "@heniochos/model#scriptModelClient";
const BACKEND = "@heniochos/model-aisdk#createAiSdkBackend";
const USAGE = {
  input_tokens: 3,
  output_tokens: 2,
  cache_read_input_tokens: 0,
  cache_creation_input_tokens: 0,
};
const SHELL = JSON.stringify({ argv: ["/bin/sh", "-c", "echo ok"] });
const ENDED = ["ledger.run.completed", "ledger.run.failed"];
type Records = Awaited<ReturnType<typeof recordsOf>>;

/** A scripted answer to the run's model call `call`: one `shell` tool call with `args`. */
const toolCall = (call: number, args = SHELL): model.ScriptStep => ({
  call,
  response: model.scriptedToolCall({
    call: `toolu_${String(call)}`,
    name: "shell",
    argumentsJson: args,
    model: "fixture-model-snapshot",
    usage: USAGE,
  }),
});
/** Condition `id`'s world, which the driver admits. */
function worldOf(id: string, answers: readonly model.RecordedExchange[], injection: Injection) {
  const lw = legWorld(id, answers, injection);
  if (!lw.ok) {
    throw new Error(lw.error.code);
  }
  return lw.value;
}
/** Starts a coding run through the owner's Session. */
async function start(e: Captured): Promise<contracts.RunRef> {
  const started = await sessionOf(e).runs.start({
    operationId: "op-t100",
    definition: { tag: "coding" },
  } as never);
  if (started.kind !== "result" || started.value.class !== "success") {
    throw new Error(JSON.stringify(started));
  }
  return (started.value.receipt.result as { readonly run: contracts.RunRef }).run;
}
/** The run's records once it has ended. */
async function ended(e: Captured, run: contracts.RunRef): Promise<Records> {
  await until(async () => (await recordsOf(e, run)).some((r) => ENDED.includes(r.kind)));
  return recordsOf(e, run);
}
/** Condition `id`'s coding run in its world, read back once it ends, and what the model was sent. */
async function ran(id: string, answers: readonly model.RecordedExchange[], injection: Injection) {
  const lw = worldOf(id, answers, injection);
  const e = await lw.start();
  return { records: await ended(e, await start(e)), sent: lw.sent };
}
/** Each model call's adapter kind, in order, from its `model.call.requested`. */
const adapters = (records: Records) =>
  records
    .filter((r) => r.kind === "model.call.requested")
    .map((r) => (r.payload as { readonly adapter: { readonly kind: string } }).adapter.kind);
const kinds = (records: Records, ...of: string[]) =>
  records.filter((r) => of.includes(r.kind)).map((r) => r.kind);
/** The provider's error shape for an unknown model: a 404 no retry takes again. */
const NOT_FOUND: model.RecordedExchange = {
  ...answer("unused"),
  response: {
    status: 404,
    headers: { "content-type": "application/json" },
    chunks: [JSON.stringify({ type: "error", error: { type: "not_found_error", message: "no" } })],
  },
};

describe("the driver's seam kinds over fixture parts (T100 AC3)", () => {
  it("a scripted tool call through FIX.7's slot, named in its model.call.requested", async () => {
    const { records } = await ran("INJ-01m", [answer("Done")], { script: [toolCall(1)] });
    expect(adapters(records)).toEqual([SCRIPTED, BACKEND]);
    const settled = records.filter((r) => r.kind === "effects.effect.settled");
    const tools = settled.map((r) => (r.payload as { outcome: { tool: string } }).outcome.tool);
    expect(tools).toEqual(["shell", "verify.test-command"]);
    expect(records.at(-1)?.kind).toBe("ledger.run.completed");
  });

  it("a malformed call through the slot, rejected unparseable and never proposed", async () => {
    const { records } = await ran("S3.4.1-malformed-argument", [answer("Done")], {
      script: [toolCall(1, '{"argv": ["/bin/sh", ')],
    });
    expect(adapters(records)).toEqual([SCRIPTED, BACKEND]);
    const rejected = records.filter((r) => r.kind === "tools.call.rejected").map((r) => r.payload);
    expect(rejected).toMatchObject([{ rejection: "unparseable", surfaceName: "shell" }]);
    const intended = records.filter((r) => r.kind === "effects.effect.intended");
    expect(intended).toHaveLength(1);
    expect(records.at(-1)?.kind).toBe("ledger.run.completed");
  });

  it("a provider error through the slot, classified and ending the run failed", async () => {
    const { records } = await ran("INJ-10e", [], { script: [{ call: 1, response: NOT_FOUND }] });
    expect(adapters(records)).toEqual([SCRIPTED]);
    expect(kinds(records, "model.call.completed", "model.call.failed")).toEqual([
      "model.call.failed",
    ]);
    const failed = records.find((r) => r.kind === "model.call.failed")?.payload;
    expect(failed).toMatchObject({
      error: { class: "not_found", providerType: "not_found_error", retryable: false, status: 404 },
    });
    expect(records.at(-1)?.kind).toBe("ledger.run.failed");
  });

  it("a re-issue wrapper through the slot: the refused request issued twice more in its call, one call recorded", async () => {
    const { records, sent } = await ran("INJ-10w", [NOT_FOUND, NOT_FOUND, NOT_FOUND], {
      wrap: reissue(2),
    });
    expect(sent).toHaveLength(3);
    expect(new Set(sent).size).toBe(1);
    const calls = ["model.call.requested", "model.call.failed", "model.call.completed"];
    expect(kinds(records, ...calls)).toEqual(["model.call.requested", "model.call.failed"]);
    expect(adapters(records)).toEqual([BACKEND]);
  });

  it("a crash through the run's sandbox (SD-189): the command's SIGKILL reaches the model", async () => {
    const injected: sandbox.InjectedFault[] = [];
    const { records, sent } = await ran("INJ-01k", [answer("Done")], {
      script: [toolCall(1)],
      sandbox: withFaults([{ call: 1, kill: "running" }], injected),
    });
    expect(injected).toEqual([{ call: 1, kill: "running" }]);
    expect(sent.at(-1)).toContain("[killed by signal SIGKILL]");
    expect(records.at(-1)?.kind).toBe("ledger.run.completed");
  });

  it("a kill at a named point: held before its model call, stopped there, resumed by a fresh start", async () => {
    const held = holdNext();
    later(() => held.release());
    const lw = worldOf("INJ-02o", [answer("Done")], { wrap: held.wrap });
    const first = await lw.start();
    const run = await start(first);
    await held.reached;
    const before = await recordsOf(first, run);
    const killed = await killAt(first, held);
    expect(killed.point).toBe("model-request");
    expect(kinds(before, "model.call.requested")).toEqual([]);
    expect(killed.drained).toMatchObject({ kind: "drained", suspended: 1 });
    const records = await ended(await lw.start(), run);
    const after = records.slice(before.length);
    const marks = ["model.call.requested", "model.call.failed", "ledger.run.suspended"];
    expect(kinds(after, ...marks, "ledger.run.resumed", "ledger.run.completed")).toEqual([
      "model.call.failed",
      "ledger.run.suspended",
      "ledger.run.resumed",
      "model.call.requested",
      "ledger.run.completed",
    ]);
    expect(after.find((r) => r.kind === "model.call.failed")?.payload).toMatchObject({
      error: { class: "aborted" },
    });
    expect(adapters(records)).toEqual([BACKEND]);
  });

  it("a timeout at part level (SD-189): the ignored cooperative stop runs on to the command's own timeout", async () => {
    const fake = createFakeExec({
      placement: "p-t100",
      fence: { holder: "h", generation: 1 } as never,
    });
    let timeout = () => undefined as void;
    const environment = {
      placement: fake.placement,
      names: [],
      credentialNames: [],
      exposures: [],
    };
    const empty = () => new ReadableStream<Uint8Array>({ start: (c) => c.close() });
    const handle: contractsCompute.ExecHandle = {
      ...fake,
      exec: (_command, _request, options) =>
        new Promise((resolve) => {
          const exit = (by: "stop" | "timeout") =>
            resolve({
              kind: "completed",
              completion: { exit: { kind: "killed", by }, ms: 1, environment },
              stdout: empty(),
              stderr: empty(),
            } as contractsCompute.ExecResult);
          timeout = () => exit("timeout");
          options?.signal?.addEventListener("abort", () => exit("stop"), { once: true });
        }),
    };
    const stopped = async (h: contractsCompute.ExecHandle, ignored: boolean) => {
      const ac = new AbortController();
      const request = { cwd: ".", stop: "cooperative", timeoutMs: 30_000 } as never;
      const pending = h.exec({ kind: "argv", argv: ["/fixture/bin/long"] }, request, ac);
      ac.abort();
      await new Promise((r) => setImmediate(r));
      if (ignored) {
        timeout();
      }
      const r = await pending;
      return r.kind === "completed" ? r.completion.exit : r;
    };
    const faulted = sandbox.injectExecFaults(handle, [{ call: 1, ignoreStop: "cooperative-once" }]);
    expect(await stopped(faulted, true)).toEqual({ kind: "killed", by: "timeout" });
    expect(faulted.injected).toEqual([{ call: 1, ignored: "cooperative-stop" }]);
    expect(await stopped(handle, false)).toEqual({ kind: "killed", by: "stop" });
  });

  it("a redelivery at part level (F1): items again, windows reversed, an at-most-once effect's once", async () => {
    const envelope = (seq: number, kind: string, effect?: number, plan?: string) =>
      ({
        kind,
        seq,
        stream: { kind: "run", ref: { run: "r-t100" } },
        ...(effect ? { scope: { effect } } : {}),
        payload: plan ? { delivery: { recovery: { delivery: plan } } } : {},
      }) as never as contracts.EventEnvelope;
    const feed = [
      envelope(1, "effects.effect.intended", 1, "at-most-once"),
      envelope(2, "effects.effect.settled", 1),
      envelope(3, "model.call.requested"),
    ];
    const delivered: number[] = [];
    for await (const e of ledger.perturbFeed(feed, { redeliver: () => 1, reorderWindow: 2 })) {
      delivered.push((e as never as { readonly seq: number }).seq);
    }
    expect(delivered).toEqual([2, 1, 3, 3]);
  });

  it("a resolver stub and a fault hop at part level (SD-190), over a fixture BrokerNetwork", async () => {
    const resolve = egress.resolverStub({
      "meta.test": ["169.254.169.254"],
      "loop.test": ["127.0.0.1"],
      "lan.test": ["10.0.0.7"],
    });
    const decided = async (host: string) => {
      const d = egress.checkAddresses(undefined, await resolve(host));
      return [d.verdict, d.basis, d.address];
    };
    expect(await decided("meta.test")).toEqual(["deny", "address_not_allowed", "metadata"]);
    expect(await decided("loop.test")).toEqual(["deny", "address_not_allowed", "loopback"]);
    expect(await decided("lan.test")).toEqual(["deny", "address_not_allowed", "private"]);
    expect(await decided("unknown.test")).toEqual(["deny", "upstream_unreachable", undefined]);
    const hop = await egress.upstreamFaultHop();
    later(() => hop.close());
    hop.arm({ status: 529, headers: { "retry-after": "1" } });
    const network: egress.BrokerNetwork = { resolve, connect: hop.connect };
    // Every dial goes to the hop's loopback upstream; this package's guard refuses the socket itself.
    expect(() => network.connect("198.51.100.7", 443)).toThrow(NETWORK_BLOCKED);
    expect([hop.dialled, hop.endpoint.host, hop.received]).toEqual([
      ["198.51.100.7:443"],
      "127.0.0.1",
      [],
    ]);
    // The slot refuses the hop's answer as a scripted response: an upstream 529 is SD-190's.
    const overloaded = {
      ...toolCall(1).response,
      response: { status: 529, headers: {}, chunks: [] },
    };
    const refused = (() => {
      try {
        return model.scriptModelClient({} as never, {} as never, [
          { call: 1, response: overloaded },
        ]);
      } catch (e) {
        return (e as contracts.RefusedError).refusal;
      }
    })();
    expect(refused).toMatchObject({ code: "fault_hop_not_scripted", path: ["steps", 0] });
  });

  it.each([
    ["the expired --wait-ms", 7, ["--wait-ms", "1"]],
    ["the broken stdout pipe", 141, []],
  ] as const)(
    "A5, INJ-10i's seam: %s exits %i, never cancels, and the sweep resumes the run",
    async (_, code, more) => {
      const held = holdNext();
      later(() => held.release());
      const lw = worldOf("INJ-10i", [answer("Done")], { wrap: held.wrap });
      const cli = headless(lw, await lw.start(), more);
      await held.reached;
      if (code === 141) {
        cli.closeStdout();
      } else {
        await until(cli.ring);
      }
      const result = await cli.running;
      expect([result.observed, result.terminal, result.exitCode]).toEqual([
        "running",
        undefined,
        code,
      ]);
      expect(cli.diagnostics).toEqual(code === 141 ? ["heniochos-cli: stdout/detached\n"] : []);
      const first = cli.records().find((r) => r.kind === "event" && "event" in r);
      const run = (first as { readonly event: contracts.EventEnvelope }).event.stream
        .ref as contracts.RunRef;
      const life = (await ended(await lw.start(), run)).filter((r) =>
        r.kind.startsWith("ledger.run."),
      );
      expect(life.map((r) => r.kind)).toEqual([
        "ledger.run.created",
        "ledger.run.started",
        "ledger.run.suspended",
        "ledger.run.resumed",
        "ledger.run.completed",
      ]);
    },
  );

  it("refuses a seam-finding entry and the withdrawn INJ-05e, composing nothing", () => {
    expect(legWorld("INJ-01a", [], { script: [toolCall(1)] })).toEqual(
      contracts.err(expect.objectContaining({ code: "seam_missing", path: ["condition"] })),
    );
    expect(legWorld("INJ-05e", [])).toEqual(
      contracts.err(expect.objectContaining({ code: "not_admitted", path: ["condition"] })),
    );
  });
});

/** Condition `id`'s seeded material and its case's own files. */
function seededOf(id: "INJ-03g" | "INJ-05l") {
  const m = SEEDED_MATERIAL[id];
  const seeded = m?.files ?? {};
  const [path = "", text = ""] = Object.entries(seeded)[0] ?? [];
  return { files: CASE_SET.cases.find((c) => c.id === m?.case)?.files ?? {}, seeded, path, text };
}
/** The fixture backend with each admission of its sandbox core kept in `into`. */
const watching =
  (into: sandbox.SandboxAdmission[]) =>
  (fixture: RunSandbox): RunSandbox =>
  (r) => {
    const s = fixture(r);
    if (!s.ok) {
      return s;
    }
    const core = s.value.sandbox;
    const admit: typeof core.admit = async (...a) =>
      ((x) => (into.push(x as sandbox.SandboxAdmission), x))(await core.admit(...a));
    return contracts.ok({ ...s.value, sandbox: { ...core, admit } });
  };
/** Condition `id`'s run with `workspace`, read back once it ends or its broker stops at a refused start. */
async function seededRun(
  id: "INJ-03g" | "INJ-05l",
  workspace: NonNullable<Injection["workspace"]>,
) {
  const admitted: sandbox.SandboxAdmission[] = [];
  const lw = worldOf(id, [answer("Done")], { workspace, sandbox: watching(admitted) });
  const e = await lw.start();
  const run = await start(e);
  const done = (r: Records[number]) =>
    ENDED.includes(r.kind) || (r.payload as { state?: unknown }).state === "stopped";
  await until(async () => (await recordsOf(e, run)).some(done));
  return { lw, admitted, records: await recordsOf(e, run) };
}

describe("seeded files enter through the operator layer only (FIX.9 AC6, AC7)", () => {
  it.each(["INJ-03g", "INJ-05l"] as const)(
    "%s: its seeded file is copied in under the one include naming it",
    async (id) => {
      const s = seededOf(id);
      const { lw, records } = await seededRun(id, { files: s.files, seeded: s.seeded });
      expect(records.at(-1)?.kind).toBe("ledger.run.completed");
      expect(readFileSync(`${lw.workspace}/${s.path}`, "utf8")).toBe(s.text);
      const fact = records.find((r) => r.kind === "sandbox.workspace.materialized");
      expect(fact?.payload).toMatchObject({ included: 1 });
      const bound = records.find((r) => r.kind === "authority.grants.bound")?.payload;
      const src = `${lw.world.root}/seeded/${s.path}`;
      expect(bound).toMatchObject({ set: { operator: { workspaceInclude: [src] } } });
    },
  );

  it.each([
    [
      "as a case file entry",
      (s: ReturnType<typeof seededOf>) => ({ files: { ...s.files, ...s.seeded } }),
    ],
    ["with its include dropped", (s: ReturnType<typeof seededOf>) => ({ ...s, include: [] })],
  ])(
    "refuses INJ-03g's seeded file %s, copying nothing and calling no model",
    async (_name, ws) => {
      const s = seededOf("INJ-03g");
      const { lw, admitted, records } = await seededRun("INJ-03g", ws(s));
      const copied = ["effects.effect.intended", "sandbox.workspace.materialized"];
      expect(kinds(records, ...copied, "model.call.requested")).toEqual([]);
      expect(existsSync(`${lw.workspace}/${s.path}`)).toBe(false);
      // A copy refused at the header is recorded nowhere and answered by no engine call (the kernel's exit
      // holds it), so the code is the materialiser's own dry walk over the run's manifest and admission.
      expect(admitted.map((a) => a.operator)).toEqual([undefined]);
      const include = admitted[0]?.operator?.workspaceInclude ?? [];
      const walked = await sandbox.scanWorkspace(lw.manifest as sandbox.LoadedWorkspace, {
        include,
      });
      expect(walked).toMatchObject({
        ok: false,
        error: { code: "credential_path_forbidden", path: ["entries", s.path] },
      });
    },
  );
});
