// Fixtures for T69's built-in cases and kit: a recording spy over testkit's fake `ExecHandle`, a scripted
// ripgrep, a spill stand-in whose handle ordinals fold from its recorded bindings the way T52's handle
// table does, and dispatch seams that record each settle with its spilled handles. Every path, id and
// digest is fictitious; no command runs anywhere, and no file outside the fake workspace is read.
import type { ContentRef, JsonObject, RunRef } from "@heniochos/contracts";
import type { Decision } from "@heniochos/contracts/authority";
import type { Command, ExecHandle, ExecRequest, ExecResult } from "@heniochos/contracts/compute";
import type { CallOutcome, HandleBinding } from "@heniochos/contracts/harness";
import { type FakeProgram, createFakeExec } from "@heniochos/testkit";
import {
  type CodingToolsConfig,
  type DispatchSeams,
  type SpillSeam,
  type ToolRun,
  codingTools,
  createToolRegistry,
  sha256,
} from "@heniochos/tools";

export const ROOT = "/work";
export const FENCE = { holder: "holder-1", generation: 1 } as ExecRequest["fence"];
export const ENV = Object.freeze({ PATH: "/usr/bin:/bin", HOME: "/work", LANG: "C.UTF-8" });
export const RUN = {
  scope: { deployment: "dep-1", tenant: "ten-1", store: "store-t69", storeEpoch: 0 },
  run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a69",
} as RunRef;
export const FINAL = {
  type: "object",
  properties: { answer: { type: "string" } },
  required: ["answer"],
  additionalProperties: false,
} as const;
export const CONFIG: CodingToolsConfig = { root: ROOT, fence: FENCE, environment: ENV };
export const PERMIT = {
  verdict: "permit",
  authorization: { id: "auth-t69" },
} as unknown as Extract<Decision, { verdict: "permit" }>;

/** One call the spy saw: the method, its path or command, and the request a command carried. */
export interface Seen {
  readonly method: "exec" | "readFile" | "writeFile" | "list";
  readonly path?: string;
  readonly command?: Command;
  readonly request?: ExecRequest;
}
const bytesOf = (text: string) => new TextEncoder().encode(text);
const stream = (text: string) =>
  new ReadableStream<Uint8Array>({
    start: (c) => {
      if (text !== "") {
        c.enqueue(bytesOf(text));
      }
      c.close();
    },
  });
/** A completed command with its output, or `exit` killed or signalled. */
export function completed(
  request: ExecRequest,
  stdout: string,
  exit: Extract<ExecResult, { kind: "completed" }>["completion"]["exit"] = {
    kind: "code",
    code: 0,
  },
  stderr = "",
): ExecResult {
  const names = Object.keys(request.environment.allowlist).sort();
  return {
    kind: "completed",
    completion: {
      environment: { placement: "placement-t69", exposures: [], names, credentialNames: [] },
      exit,
      ms: 4,
    },
    stdout: stream(stdout),
    stderr: stream(stderr),
  } as unknown as ExecResult;
}
/** ripgrep over the fake workspace's files, for `--files --glob` and `--regexp` alone. */
function fakeRg(
  files: ReadonlyMap<string, Uint8Array>,
  argv: readonly string[],
  request: ExecRequest,
) {
  const at = (flag: string) => argv[argv.indexOf(flag) + 1] ?? "";
  const paths = [...files.keys()].filter((p) => !p.startsWith(".")).sort();
  if (argv.includes("--files")) {
    const suffix = at("--glob").replace(/^\*+/u, "");
    const hits = paths.filter((p) => p.endsWith(suffix));
    return completed(request, hits.map((p) => `${p}\n`).join(""), {
      kind: "code",
      code: hits.length ? 0 : 1,
    });
  }
  const pattern = new RegExp(at("--regexp"), "u");
  const hits = paths.flatMap((p) =>
    new TextDecoder()
      .decode(files.get(p))
      .split("\n")
      .flatMap((line, i) => (pattern.test(line) ? [`${p}:${i + 1}:${line}\n`] : [])),
  );
  return completed(request, hits.join(""), { kind: "code", code: hits.length ? 0 : 1 });
}

/**
 * A spy over testkit's fake handle: every call is recorded before it is served. `script` answers a
 * command first (a timeout, a refusal, scripted output); otherwise `rg` runs over the fake workspace
 * and any other program runs as the fake runs it.
 */
export function spyExec(
  files: Readonly<Record<string, string>> = {},
  script?: (command: Command, request: ExecRequest) => ExecResult | undefined,
  programs: Readonly<Record<string, FakeProgram>> = {},
) {
  const fake = createFakeExec({ placement: "placement-t69", fence: FENCE, files, programs });
  const seen: Seen[] = [];
  const exec: ExecHandle = {
    placement: fake.placement,
    capabilities: fake.capabilities,
    async exec(command, request, options) {
      seen.push({ method: "exec", command, request });
      const argv = command.kind === "argv" ? command.argv : [];
      return (
        script?.(command, request) ??
        (argv[0] === "rg"
          ? fakeRg(fake.files, argv.slice(1), request)
          : fake.exec(command, request, options))
      );
    },
    readFile(path, options) {
      seen.push({ method: "readFile", path });
      return fake.readFile(path, options);
    },
    writeFile(path, bytes, options) {
      seen.push({ method: "writeFile", path });
      return fake.writeFile(path, bytes, options);
    },
    list(path, options) {
      seen.push({ method: "list", path });
      return fake.list(path, options);
    },
    close: () => fake.close(),
  };
  return {
    exec,
    seen,
    // The fake keeps a plain Map; a case changes a file underneath the built-ins through it.
    files: fake.files as Map<string, Uint8Array>,
    text: (p: string) => new TextDecoder().decode(fake.files.get(p)),
  };
}

/**
 * The spill stand-in: blobs kept by digest, and bindings recorded in `ledger` in order. `bind` gives
 * the next ordinal of `out` folded from the recorded bindings, never a counter, so a stand-in rebuilt
 * over the same records (a resume) continues the sequence.
 */
export function memorySpill(ledger: HandleBinding[] = [], blobs = new Map<string, Uint8Array>()) {
  const stored: Uint8Array[] = [];
  const seam: SpillSeam = {
    async store(bytes) {
      stored.push(bytes);
      const digest = await sha256(bytes);
      blobs.set(digest, bytes);
      return {
        origin: RUN.scope,
        erasureScope: "conv-t69",
        epoch: 0,
        digest: `hmac-sha256:${digest.slice(7)}`,
        digestDomain: "keyed-content@1",
        byteLength: bytes.length,
      } as ContentRef;
    },
    async bind(content) {
      const max = Math.max(
        0,
        ...ledger.filter((b) => b.id.kind === "out").map((b) => b.id.ordinal),
      );
      const binding = {
        id: { kind: "out", ordinal: max + 1 },
        at: { epoch: 0 },
        origin: RUN,
        lineage: "lineage-t69",
        introduced: { item: ledger.length + 1 },
        content,
      } as unknown as HandleBinding;
      ledger.push(binding);
      return binding;
    },
    async read(handle, offset, limit) {
      const b = ledger.find((x) => `${x.id.kind}:${x.id.ordinal}` === handle);
      const blob = b?.content ? blobs.get(`sha256:${b.content.digest.slice(12)}`) : undefined;
      return {
        ok: true,
        value: blob
          ? { kind: "available", bytes: blob.slice(offset, offset + limit), total: blob.length }
          : { kind: "unavailable", state: "unknown" },
      };
    },
  };
  return { seam, ledger, blobs, stored };
}

/** The built-ins with a final-output schema, their registry and a spill stand-in. */
export function builtins(over: Partial<CodingToolsConfig> = {}, spill = memorySpill()) {
  const coding = codingTools({ ...CONFIG, submit: FINAL as never, ...over }, { spill: spill.seam });
  const registry = createToolRegistry([coding.source]);
  if (!registry.ok) {
    throw new Error(`registry refused: ${registry.error.code} ${registry.error.reason}`);
  }
  return { coding, registry: registry.value, spill };
}
const CONTENT = {
  origin: RUN.scope,
  erasureScope: "conv-t69",
  epoch: 0,
  digest: `hmac-sha256:${"c".repeat(64)}`,
  digestDomain: "keyed-content@1",
  byteLength: 1,
} as ContentRef;
/** Dispatch seams that permit every call and record each execute and each settle with its spilled handles. */
export function seamsOver(execute: DispatchSeams["execute"]) {
  const settles: { outcome: CallOutcome; spill?: readonly HandleBinding[] }[] = [];
  let executed = 0;
  const seams: DispatchSeams = {
    decide: { decide: async () => PERMIT },
    context: async () => ({}) as never,
    refs: async () =>
      ({
        effect: { run: RUN, ordinal: settles.length + 1 },
        args: CONTENT,
        argsDigest: CONTENT.digest,
        preview: CONTENT,
        mediation: { origin: "native" },
      }) as never,
    approve: async () => PERMIT,
    reject: async () => undefined,
    effects: {
      begin: async () => undefined,
      settle: async (_e, outcome, facts) => {
        settles.push({ outcome, ...(facts?.spill ? { spill: facts.spill } : {}) });
      },
    },
    execute: async (call, permit, options) => {
      executed += 1;
      return execute(call, permit, options);
    },
    content: async () => CONTENT,
  };
  return { seams, settles, executed: () => executed };
}
/** A proposed call as the model part emits it. */
export const proposed = (name: string, args: JsonObject, call = `call-${name}`) =>
  ({ type: "tool_call", call, name, argumentsJson: JSON.stringify(args), parsed: args }) as const;
/** A run that always times out, with its claimed stop and acknowledgement. */
export const timesOut =
  (stop: "hard" | "cooperative", acknowledged: boolean) => async (): Promise<ToolRun> => ({
    kind: "timeout",
    stop,
    acknowledged,
  });
