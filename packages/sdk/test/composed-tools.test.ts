import "./no-network.js";
// T94d AC1, AC3, AC4 and AC8's decision point (deliverables 1, 3, 4 and 8; REQ-DX-110 as a part;
// ADR-302, ADR-303): the composed run's tools plane over `tools`' intake, `dispatch` and the
// built-ins, on the scope's SQLite store through `startComposedRun`, with T94b's model route
// replaying scripted tool calls, the run's real decision point, and the fixture backend.
import { readFileSync } from "node:fs";
import {
  type EventEnvelope,
  type JsonSchema,
  normalizeSchema,
  validator,
} from "@heniochos/contracts";
import type { Authorization } from "@heniochos/contracts/authority";
import type { CallOutcome } from "@heniochos/contracts/harness";
import { HANDLE_TABLE, type HandleTable } from "@heniochos/context";
import { type ToolPlane, hostTimer } from "@heniochos/kernel";
import type { ComposedRun, ComposedRunDeps, ComposedToolPlane } from "@heniochos/sdk";
import {
  type ToolDefinition,
  codingTools,
  createToolRegistry,
  timeoutOutcome,
} from "@heniochos/tools";
import { afterAll, describe, expect, it } from "vitest";
import {
  BIG,
  FENCE,
  HANG,
  KEY,
  type Block,
  type Composed,
  MODEL,
  composed,
  install,
  ofKind,
  runScripted,
  shortGraces,
  typedAnswersOf,
} from "./composed-support.js";
import { referenceCodingDefinition } from "@heniochos/sdk";
import { CLEAN, SHELL_DESCRIPTION, canaryForms, kekOf, scanWorld } from "./scan-support.js";

/** Whether `e`'s body is valid against the committed schema its envelope names (`effect-dispatched@1` or `@2`). */
function bodyOk(e: EventEnvelope | undefined): boolean {
  const id = (e?.schema as { id?: string } | undefined)?.id ?? "";
  const at = id.lastIndexOf("@");
  const file = `../../contracts/schemas/${id.slice("heniochos/".length, at)}.${id.slice(at + 1)}.json`;
  const n = normalizeSchema(
    JSON.parse(readFileSync(new URL(file, import.meta.url), "utf8")) as JsonSchema,
  );
  return n.ok && validator(n.value)(JSON.parse(JSON.stringify(e?.payload))).ok;
}
const kinds = referenceCodingDefinition({ model: MODEL }).plan.components.map(
  (c) => c.declaration.kind,
);
const call = (tool: string, id: string, input: object): Block => ({ tool, id, input });
const payload = <T>(e: EventEnvelope | undefined) => e?.payload as T;
const toolId = (e: EventEnvelope) => payload<{ tool: { id: string } }>(e).tool.id;
/** Each tool effect's intent, its decisions, its markers and its settle, by the gate's ordinal. */
function effectsOf(events: readonly EventEnvelope[]) {
  const by = (kind: string, ordinal: number) =>
    ofKind(events, kind).filter((e) => (e.scope as { effect?: number }).effect === ordinal);
  return ofKind(events, "effects.effect.intended").map((e) => {
    const ordinal = (e.scope as { effect: number }).effect;
    return {
      ordinal,
      tool: toolId(e),
      intent: e,
      decisions: ofKind(events, "authority.decision.recorded").filter(
        (d) => payload<{ effect: number }>(d).effect === ordinal,
      ),
      markers: by("effects.effect.dispatched", ordinal),
      settles: by("effects.effect.settled", ordinal).map((e) => e.seq),
      settle: payload<{ outcome: CallOutcome & Record<string, unknown> }>(
        by("effects.effect.settled", ordinal)[0],
      )?.outcome,
    };
  });
}
const worlds: Composed[] = [];
afterAll(() => void worlds.splice(0));
async function world(label: string): Promise<Composed> {
  const k = await composed(label);
  install(k.w, kinds);
  worlds.push(k);
  return k;
}
/**
 * The AC4 host-timer cases' wall-clock bound (ADR-341, amending ADR-302 decision 6's 10 s): a whole composed run whose
 * call meets `shortDeadlines`' 200 ms deadline finishes inside it, 150 times that deadline. A hang still fails at the
 * run's 120 s test timeout.
 */
const HOST_TIMER_CASE_BOUND_MS = 30_000;
/** The run's registry with `shell` and `edit` declaring a 200 ms deadline, so the kernel's deadline fires on the host timer. */
function shortDeadlines(k: Composed) {
  const unused = () => Promise.reject(new Error("the registry's own built-ins run nothing"));
  const source = codingTools(
    { root: `${k.w.root}/workspace`, fence: FENCE },
    { spill: { store: unused, bind: unused, read: unused } },
  ).source;
  const short = (d: ToolDefinition): ToolDefinition =>
    d.id === "shell" || d.id === "edit"
      ? ({
          ...d,
          execution: { ...d.execution, timeoutMs: { ...d.execution.timeoutMs, default: 200 } },
        } as ToolDefinition)
      : d;
  const r = createToolRegistry([{ ...source, tools: source.tools.map(short) }]);
  if (!r.ok) {
    throw new Error(r.error.code);
  }
  return r.value;
}
/** The `shell` built-in's definition, whose SD-139 placement stop is `hard`. */
const SHELL = codingTools(
  { root: "/fixture/workspace", fence: FENCE },
  {
    spill: {
      store: () => Promise.reject(new Error("unused")),
      bind: () => Promise.reject(new Error("unused")),
      read: () => Promise.reject(new Error("unused")),
    },
  },
).source.tools.find((d) => d.id === "shell") as ToolDefinition;
/** The composition's store with its run writers' captures observed, by the captured reference's digest. */
function observed(
  store: ReturnType<ComposedRunDeps["composition"]["store"]>,
  into: Map<string, Uint8Array>,
): ReturnType<ComposedRunDeps["composition"]["store"]> {
  if (!store.ok) {
    return store;
  }
  const { ledger } = store.value;
  const createRun: typeof ledger.createRun = async (...a) => {
    const w = await ledger.createRun(...a);
    if (!w.ok) {
      return w;
    }
    const capture: typeof w.value.content.capture = async (input, o) => {
      const c = await w.value.content.capture(input, o);
      if (c.ok) {
        into.set(c.value.ref.digest, input.bytes);
      }
      return c;
    };
    const content = new Proxy(w.value.content, {
      get: (t, k) => (k === "capture" ? capture : (Reflect.get(t, k, t) as unknown)),
    });
    return {
      ok: true,
      value: new Proxy(w.value, {
        get: (t, k) => (k === "content" ? content : (Reflect.get(t, k, t) as unknown)),
      }),
    };
  };
  return { ok: true, value: { ...store.value, ledger: { ...ledger, createRun } as never } };
}
/** A plane that delegates to the run's own composed plane, once the run has started. */
function delegating(get: () => ComposedToolPlane | undefined, execute?: ToolPlane["execute"]) {
  const real = () => get() as ComposedToolPlane;
  return {
    propose: (c: never) => real().propose(c),
    execute: execute ?? ((c, p, o) => real().execute(c, p, o)),
    refused: (c: never, why: never) => real().refused(c, why),
  } as ToolPlane;
}

describe("the composed run's tools plane (AC1)", () => {
  const MIXED = [
    call("read", "toolu_1", { path: "src/a.txt" }),
    call("nope", "toolu_2", {}),
    call("read", "toolu_3", { pth: "src/a.txt" }),
  ];
  /** Each proposed call's one outcome: a settled effect, or a `tools.call.rejected` under `tools`. */
  function oneOutcome(events: readonly EventEnvelope[]) {
    const tools = effectsOf(events).filter((e) => e.tool === "read");
    const rejected = ofKind(events, "tools.call.rejected");
    return {
      settled: tools.map((e) => e.settle?.kind),
      rejected: rejected.map((e) => [payload<{ rejection: string }>(e).rejection, e.producer]),
    };
  }

  it("records exactly one outcome per proposed call, a rejection as tools.call.rejected with its raw call", async () => {
    const k = await world("plane-one-outcome");
    const r = await runScripted(k, 51, [MIXED], { backend: { files: { "src/a.txt": "a\n" } } });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(oneOutcome(r.events ?? [])).toEqual({
      settled: ["ok"],
      rejected: [
        ["unknown_tool", { part: "tools" }],
        ["invalid_arguments", { part: "tools" }],
      ],
    });
    // The raw call is read back as content, in the run's erasure scope.
    const store = k.c.store();
    const raw = await Promise.all(
      ofKind(r.events ?? [], "tools.call.rejected").map(async (e) => {
        const c = store.ok
          ? await store.value.ledger.reader.content(payload<{ call: never }>(e).call)
          : undefined;
        return c && "bytes" in c
          ? (JSON.parse(new TextDecoder().decode(c.bytes as Uint8Array)) as unknown)
          : c;
      }),
    );
    expect(raw).toEqual([
      { call: "toolu_2", name: "nope", arguments: "{}" },
      { call: "toolu_3", name: "read", arguments: '{"pth":"src/a.txt"}' },
    ]);
  });

  it("fails the one-outcome case with ADR-301's stand-in plane bound instead", async () => {
    const k = await world("plane-stand-in");
    const standIn = {
      propose: () => {
        throw new Error("the fixture exchange proposes no call");
      },
      execute: async () => Promise.reject(new Error("the fixture exchange runs no call")),
      refused: () => {
        throw new Error("the fixture exchange refuses no call");
      },
    } as never;
    const r = await runScripted(k, 52, [MIXED], {
      backend: { files: { "src/a.txt": "a\n" } },
      seams: { tools: standIn },
    });
    expect(oneOutcome(r.events ?? [])).not.toEqual({
      settled: ["ok"],
      rejected: [
        ["unknown_tool", { part: "tools" }],
        ["invalid_arguments", { part: "tools" }],
      ],
    });
  });

  it("stores a repaired call's preview naming its rules and model id, and names a nested call's parent ordinal", async () => {
    const k = await world("plane-repair-nested");
    let run: ComposedRun | undefined;
    let nested: unknown;
    // Before commit: the bytes the run's writer captured, by digest, and the effects the decision seam received.
    const captured = new Map<string, Uint8Array>();
    const decided: { preview: { digest: string } }[] = [];
    const r = await runScripted(
      k,
      53,
      [
        [
          {
            tool: "edit",
            id: "toolu_1",
            json: '{"path":"src/a.txt","edits":[{"old_text":"a","new_text":"b"}],"extra":1}',
          },
        ],
      ],
      {
        started: (s) => (run = s),
        seams: {
          // Each decided effect, as the kernel's facts hook sees it (the context is the run's own since T94f).
          decisions: { facts: (effect: never) => void decided.push(effect) } as never,
        },
        edit: (q, d) => [
          q,
          {
            ...d,
            composition: {
              ...d.composition,
              store: () => observed(d.composition.store(), captured),
            },
          },
        ],
        backend: {
          files: { "src/a.txt": "a\n", "src/b.txt": "b\n" },
          reads: {
            // The parent edit's first read starts one call of its own, as a tool-initiated call does.
            "src/a.txt": async () => {
              nested ??= await run?.tools()?.nested("toolu_1", {
                type: "tool_call",
                call: "toolu_n",
                name: "read",
                argumentsJson: '{"path":"src/b.txt"}',
                parsed: { path: "src/b.txt" },
              } as never);
              return { kind: "read", bytes: new TextEncoder().encode("a\n"), truncated: false };
            },
          },
        },
      },
    );
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(nested).toMatchObject({ outcome: { kind: "ok" }, parent: "toolu_1", depth: 1 });
    const fx = effectsOf(r.events ?? []);
    const [edit, read] = ["edit", "read"].map((t) => fx.find((e) => e.tool === t));
    expect([
      payload<{ parent?: number }>(edit?.intent).parent,
      payload<{ parent?: number }>(read?.intent).parent,
    ]).toEqual([undefined, edit?.ordinal]);
    // The repaired call's preview, as the decision seam received it before commit, names its rule and the
    // proposing model (its durable home is T94e's, worker ruling 4, item 2).
    const bytes = captured.get(decided[0]?.preview.digest ?? "");
    expect(bytes && JSON.parse(new TextDecoder().decode(bytes))).toMatchObject({
      tool: "edit",
      repairs: ["extra-property@1"],
      model: MODEL.model,
    });
  });

  it("keeps the repaired call's preview and its id on its committed intent, in its decision's group, and a nested call's intent at revision 1 (T94n.7a AC3, AC9)", async () => {
    const k = await world("plane-repair-durable");
    const CANARY = "t94n7a preview canary rho";
    let run: ComposedRun | undefined;
    let nested: unknown;
    const r = await runScripted(
      k,
      53,
      [
        [
          {
            tool: "edit",
            id: "toolu_1",
            json: `{"path":"src/a.txt","edits":[{"old_text":"a","new_text":"${CANARY}"}],"extra":1}`,
          },
        ],
      ],
      {
        started: (s) => (run = s),
        backend: {
          files: { "src/a.txt": "a\n", "src/b.txt": "b\n" },
          reads: {
            "src/a.txt": async () => {
              nested ??= await run?.tools()?.nested("toolu_1", {
                type: "tool_call",
                call: "toolu_n",
                name: "read",
                argumentsJson: '{"path":"src/b.txt"}',
                parsed: { path: "src/b.txt" },
              } as never);
              return { kind: "read", bytes: new TextEncoder().encode("a\n"), truncated: false };
            },
          },
        },
      },
    );
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(nested).toMatchObject({ outcome: { kind: "ok" } });
    const fx = effectsOf(r.events ?? []);
    const [edit, read] = ["edit", "read"].map((t) => fx.find((e) => e.tool === t));
    type Body = {
      args: { erasureScope: string };
      preview?: object;
      surface?: object;
      parent?: number;
    };
    const [body, inner] = [edit, read].map((e) => payload<Body>(e?.intent));
    // The edit's intent names its call and holds its preview, keyed in the run's erasure scope, in its decision's group.
    expect([(edit?.intent.schema as { id: string }).id, body?.surface]).toEqual([
      "heniochos/effect-intended@2",
      { toolCallId: "toolu_1" },
    ]);
    expect(body?.preview).toMatchObject({
      digestDomain: "keyed-content@1",
      erasureScope: body?.args.erasureScope,
    });
    expect((body?.preview as { digest?: string }).digest).toMatch(/^hmac-sha256:[0-9a-f]{64}$/u);
    expect(edit?.decisions.map((d) => d.commit)).toEqual([edit?.intent.commit]);
    const store = k.c.store();
    const preview = store.ok
      ? await store.value.ledger.reader.content(body?.preview as never)
      : undefined;
    expect(preview?.state).toBe("ok");
    expect(
      JSON.parse(new TextDecoder().decode(preview?.state === "ok" ? preview.bytes : undefined)),
    ).toMatchObject({
      tool: "edit",
      args: { edits: [{ new_text: CANARY }] },
      repairs: ["extra-property@1"],
      model: MODEL.model,
    });
    // The tool-initiated read's intent stays at revision 1, naming its parent's ordinal.
    expect([
      (read?.intent.schema as { id: string }).id,
      inner?.parent,
      inner?.preview,
      inner?.surface,
    ]).toEqual(["heniochos/effect-intended@1", edit?.ordinal, undefined, undefined]);
    const canaries = canaryForms({ text: [KEY, CANARY], keys: kekOf(k.w.home) });
    expect(
      scanWorld(k.w.home, canaries, { principal: "principal-1", description: SHELL_DESCRIPTION }),
    ).toMatchObject(CLEAN);
  });

  it("keeps no tool above observe on a read-only run's surface", async () => {
    const k = await world("plane-read-only");
    let run: ComposedRun | undefined;
    const r = await runScripted(k, 54, [], {
      started: (s) => (run = s),
      edit: (q, d) => [{ ...q, mode: "read-only" }, d],
    });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const names = Object.keys(run?.tools()?.surface.nameMap ?? {});
    expect(names).toContain("read");
    expect(names.filter((n) => ["write", "edit", "shell"].includes(n))).toEqual([]);
  });
});

describe("a nested call never continues another call's effect (T94n.7a AC5; ADR-358)", () => {
  it("refuses a nested call whose id the run holds, recording nothing, and begins one of two concurrent calls with one id", async () => {
    const k = await world("plane-nested-ids");
    let run: ComposedRun | undefined;
    let got: unknown[] | undefined;
    const captured = new Map<string, Uint8Array>();
    const read = (id: string, path: string) =>
      run?.tools()?.nested("toolu_1", {
        type: "tool_call",
        call: id,
        name: "read",
        argumentsJson: JSON.stringify({ path }),
        parsed: { path },
      } as never);
    const edit = { path: "src/a.txt", edits: [{ old_text: "a", new_text: "b" }] };
    const r = await runScripted(
      k,
      57,
      [[call("read", "toolu_0", { path: "src/b.txt" })], [call("edit", "toolu_1", edit)]],
      {
        started: (s) => (run = s),
        edit: (q, d) => [
          q,
          {
            ...d,
            composition: {
              ...d.composition,
              store: () => observed(d.composition.store(), captured),
            },
          },
        ],
        backend: {
          files: { "src/a.txt": "a\n", "src/b.txt": "b\n", "src/c.txt": "c\n", "src/d.txt": "d\n" },
          reads: {
            // The edit's first read nests its own id, step 1's, a new one, and one id twice at once.
            "src/a.txt": async () => {
              if (!got) {
                got = [];
                for (const id of ["toolu_1", "toolu_0", "toolu_n"]) {
                  got.push(await read(id, "src/b.txt"));
                }
                got.push(
                  ...(await Promise.all([
                    read("toolu_m", "src/c.txt"),
                    read("toolu_m", "src/d.txt"),
                  ])),
                );
              }
              return { kind: "read", bytes: new TextEncoder().encode("a\n"), truncated: false };
            },
          },
        },
      },
    );
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(
      got?.map(
        (x) => (x as { code?: string }).code ?? (x as { outcome: CallOutcome }).outcome.kind,
      ),
    ).toEqual(["duplicate_call", "duplicate_call", "ok", "ok", "duplicate_call"]);
    const events = r.events ?? [];
    const fx = effectsOf(events);
    const settles = ofKind(events, "effects.effect.settled");
    // One intent per call begun, each settled once with its own outcome; nothing for a refused call.
    // The edit's ordinal is the nested reads' parent, and the test command's intent stays at revision 1.
    const rows = fx.map((e) => {
      const { surface, parent } = payload<{ surface?: { toolCallId: string }; parent?: number }>(
        e.intent,
      );
      const n = settles.filter((s) => s.scope.effect === e.ordinal).length;
      const at = (e.intent.schema as { id: string }).id.split("@")[1];
      return `${e.tool}@${at} ${surface?.toolCallId ?? "-"} ${parent ?? "-"} ${n} ${e.settle?.kind} ${e.settle?.tool}`;
    });
    const p = fx[1]?.ordinal;
    expect(rows).toEqual([
      "read@2 toolu_0 - 1 ok read",
      "edit@2 toolu_1 - 1 ok edit",
      `read@1 - ${p} 1 ok read`,
      `read@1 - ${p} 1 ok read`,
      "verify.test-command@1 - - 1 ok verify.test-command",
    ]);
    expect(ofKind(events, "tools.call.rejected")).toEqual([]);
    // The one `toolu_m` read begun carries its own arguments and preview; the refused one stored nothing.
    const texts = [...captured.values()].map((b) => new TextDecoder().decode(b));
    const args = payload<{ args: { digest: string } }>(fx[3]?.intent).args.digest;
    expect(JSON.parse(new TextDecoder().decode(captured.get(args)))).toEqual({ path: "src/c.txt" });
    expect(
      texts.filter((t) => t.includes('"surfaceName":"read"') && t.includes("src/c.txt")),
    ).toHaveLength(1);
    expect(texts.some((t) => t.includes("src/d.txt"))).toBe(false);
  });
});

describe("the built-ins and the decision point (AC3; AC8's T94c cut 2)", () => {
  it("edits with prepare's digest pair on its marker, creates with none, stores an over-budget output with its binding in the settle (T94e), and commits each call with the kernel's one decision", async () => {
    const k = await world("builtins");
    const seen: { command: { argv?: string[] }; request: { authorization?: Authorization } }[] = [];
    const r = await runScripted(
      k,
      55,
      [
        [
          call("edit", "toolu_1", {
            path: "src/a.txt",
            edits: [{ old_text: "a", new_text: "b" }],
          }),
          call("write", "toolu_2", { path: "new.txt", content: "n\n", expectPreimage: "absent" }),
        ],
        [call("shell", "toolu_3", { argv: [BIG] })],
      ],
      {
        backend: {
          files: { "src/a.txt": "a\n" },
          seen: seen as never,
          programs: {
            [BIG]: async () => ({
              kind: "completed",
              completion: {
                environment: { placement: "p", exposures: [], names: [], credentialNames: [] },
                exit: { kind: "code", code: 0 },
                ms: 1,
              },
              stdout: new Blob(["x".repeat(40_000)]).stream(),
              stderr: new Blob([]).stream(),
            }),
          },
        },
      },
    );
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const fx = effectsOf(r.events ?? []);
    const [edit, write, shell] = ["edit", "write", "shell"].map((t) =>
      fx.find((e) => e.tool === t),
    );
    // The edit's marker carries prepare's pair; the create's carries none.
    const pair = (e: typeof edit) =>
      payload<{ precondition?: { pre: string; post: string } }>(e?.markers[0])?.precondition;
    expect([pair(edit)?.pre, pair(edit)?.post]).toEqual([
      expect.stringMatching(/^sha256:/u) as unknown,
      expect.stringMatching(/^sha256:/u) as unknown,
    ]);
    // The create's marker records its absent pre-image, and both markers validate against their schema.
    expect(pair(write)?.pre).toBe("absent");
    expect(pair(write)?.post).toMatch(/^sha256:/u);
    expect([edit, write].map((e) => (e?.markers[0]?.schema as { id: string }).id)).toEqual([
      "heniochos/effect-dispatched@2",
      "heniochos/effect-dispatched@2",
    ]);
    expect([edit, write].map((e) => bodyOk(e?.markers[0]))).toEqual([true, true]);
    expect([edit?.settle?.kind, write?.settle?.kind]).toEqual(["ok", "ok"]);
    // The over-budget output (T94e; D-T69-5; ADR-304): stored once, its one binding committed in its
    // settle's group at revision 2, which the handle table folds; the model sees one handle line.
    expect(shell?.settle).toMatchObject({ kind: "ok" });
    const spilled = ofKind(r.events ?? [], "effects.effect.settled").filter(
      (e) => "spill" in (e.payload as object),
    );
    expect(spilled.map((e) => [(e.schema as { id: string }).id, e.scope?.effect])).toEqual([
      ["heniochos/effect-settled@2", shell?.intent?.scope?.effect],
    ]);
    let table: HandleTable | undefined;
    for (const e of r.events ?? []) {
      table = HANDLE_TABLE.apply(e, table) ?? table;
    }
    expect(Object.keys(table?.bound ?? {})).toEqual(["out:1"]);
    const store = k.c.store();
    const result = (shell?.settle as { result?: { content?: unknown } } | undefined)?.result;
    const read = store.ok
      ? await store.value.ledger.reader.content(result?.content as never)
      : undefined;
    const shown = JSON.parse(
      read && "bytes" in read ? new TextDecoder().decode(read.bytes as Uint8Array) : '""',
    ) as string;
    // The model sees the head and the tail of the 40,000 characters around one line naming `out:1`.
    expect([
      shown.startsWith("x"),
      shown.includes("x\n[exit code 0]"),
      shown.length < 40_000,
    ]).toEqual([true, true, true]);
    expect(shown.split("\n").filter((l) => /out:1(?!\d)/u.test(l))).toHaveLength(1);
    // Each tool call's intent commits with the kernel's one decision, and its command carries that decision's authorization.
    for (const e of [edit, write, shell]) {
      expect(e?.decisions.map((d) => payload<{ verdict: string }>(d).verdict)).toEqual(["permit"]);
    }
    const big = seen.find((s) => s.command.argv?.[0] === BIG)?.request.authorization;
    const decided = payload<{ argsDigest: string; requirementDigest: string }>(shell?.decisions[0]);
    expect([big?.args, big?.requirements]).toEqual([decided.argsDigest, decided.requirementDigest]);
    // The validator's effect is decided by the real point, on the user layer's grant (D-T87a-6).
    const check = fx.find((e) => e.tool === "verify.test-command");
    expect(payload<{ verdict: string; basis: string }>(check?.decisions[0])).toMatchObject({
      verdict: "permit",
      basis: "grant",
    });
  });

  it("refuses a create whose path appeared since the call read it, by its precondition, writing nothing", async () => {
    const k = await world("builtins-stale-create");
    let reads = 0;
    const r = await runScripted(
      k,
      59,
      [[call("write", "toolu_1", { path: "new.txt", content: "n\n", expectPreimage: "absent" })]],
      {
        backend: {
          // The call's precondition read sees no file; the path appears before the write reads it again.
          reads: {
            "new.txt": async () =>
              (reads += 1) === 1
                ? { kind: "refused", code: "not_found", reason: "no file at the path" }
                : { kind: "read", bytes: new TextEncoder().encode("other\n"), truncated: false },
          },
        },
      },
    );
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const write = effectsOf(r.events ?? []).find((e) => e.tool === "write");
    expect(payload<{ precondition?: { pre: string } }>(write?.markers[0])?.precondition?.pre).toBe(
      "absent",
    );
    expect(write?.settle).toMatchObject({ kind: "tool_error", errorClass: "precondition_failed" });
  });

  it("answers a failed prepare check with the tool's typed error, dispatching nothing, and goes on", async () => {
    const k = await world("builtins-failed-prepare");
    const r = await runScripted(
      k,
      60,
      [
        [
          call("write", "toolu_1", {
            path: "src/a.txt",
            content: "x\n",
            expectPreimage: `sha256:${"0".repeat(64)}`,
          }),
          call("edit", "toolu_2", {
            path: "src/a.txt",
            edits: [{ old_text: "no such text", new_text: "b" }],
          }),
        ],
      ],
      { backend: { files: { "src/a.txt": "a\n" } } },
    );
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const fx = effectsOf(r.events ?? []);
    const [write, edit] = ["write", "edit"].map((t) => fx.find((e) => e.tool === t));
    expect([write?.markers.length, edit?.markers.length]).toEqual([0, 0]);
    expect([write?.settle?.kind, edit?.settle?.kind]).toEqual(["abandoned", "abandoned"]);
    // The model's view is the ledger's (T94g.1; ADR-310): each call answered by its typed settle, and the
    // run's next step proceeded.
    expect(typedAnswersOf(k, 1).map((o) => [o.tool, o.kind])).toEqual([
      ["write", "abandoned"],
      ["edit", "abandoned"],
    ]);
  });

  it("fails the decision case with a gate that re-decides a tool call", async () => {
    const k = await world("builtins-redecide");
    const seen: { command: { argv?: string[] }; request: { authorization?: Authorization } }[] = [];
    let run: ComposedRun | undefined;
    const real = () => run?.tools();
    // The mutant: the kernel decides a copy of each effect under another argument digest, so the gate finds no decision of its own and decides again.
    const mutant = {
      ...delegating(real),
      propose: async (c: never) => {
        const p = (await (real() as ComposedToolPlane).propose(c)) as {
          effect?: { argsDigest: string };
        };
        return p.effect
          ? { ...p, effect: { ...p.effect, argsDigest: `hmac-sha256:${"d".repeat(64)}` } }
          : p;
      },
    } as ToolPlane;
    await runScripted(k, 56, [[call("shell", "toolu_1", { argv: ["echo", "x"] })]], {
      started: (s) => (run = s),
      seams: { tools: mutant },
      backend: { seen: seen as never },
    }).then((r) => {
      const shell = effectsOf(r.events ?? []).find((e) => e.tool === "shell");
      const carried = seen.find((s) => s.command.argv?.[0] === "echo")?.request.authorization;
      const decided = payload<{ argsDigest: string } | undefined>(shell?.decisions[0]);
      expect(carried?.args).not.toEqual(decided?.argsDigest);
    });
  });
});

describe("the kernel's applied stop and the stop signal on the gate's dispatch (AC4)", () => {
  /** One run: a `shell` call the kernel's kill ends, then an `edit` the stop reaches before its marker. */
  async function stopped(
    label: string,
    n: number,
    mutate?: (real: () => ComposedToolPlane | undefined) => ToolPlane,
  ) {
    const k = await world(label);
    let run: ComposedRun | undefined;
    const real = () => run?.tools();
    const t0 = performance.now();
    const r = await runScripted(
      k,
      n,
      [
        [call("shell", "toolu_1", { argv: [HANG] })],
        [call("edit", "toolu_2", { path: "src/a.txt", edits: [{ old_text: "a", new_text: "b" }] })],
      ],
      {
        started: (s) => (run = s),
        seams: { registry: shortDeadlines(k), ...(mutate ? { tools: mutate(real) } : {}) },
        backend: {
          files: { "src/a.txt": "a\n" },
          // The hung command ends only when the kernel's kill reaches its signal.
          programs: {
            [HANG]: (o) =>
              new Promise((resolve) =>
                o?.signal?.addEventListener(
                  "abort",
                  () =>
                    resolve({
                      kind: "completed",
                      completion: {
                        environment: {
                          placement: "p",
                          exposures: [],
                          names: [],
                          credentialNames: [],
                        },
                        exit: { kind: "killed", by: "stop" },
                        ms: 1,
                      },
                      stdout: new Blob([]).stream(),
                      stderr: new Blob([]).stream(),
                    }),
                  { once: true },
                ),
              ),
          },
          // The edit's pre-image read answers only once the stop it is given arrives, so prepare's
          // pair is ready just after the stop and before the gate's dispatch; a read given no stop answers at once.
          reads: {
            "src/a.txt": (o) => {
              const read = {
                kind: "read",
                bytes: new TextEncoder().encode("a\n"),
                truncated: false,
              };
              return o?.signal
                ? new Promise((resolve) =>
                    o.signal?.addEventListener("abort", () => resolve(read), { once: true }),
                  )
                : Promise.resolve(read);
            },
          },
        },
      },
    );
    const fx = effectsOf(r.events ?? []);
    return {
      ms: Math.round(performance.now() - t0),
      interrupts: ofKind(r.events ?? [], "kernel.interrupt.applied").map((e) => e.payload),
      shell: fx.find((e) => e.tool === "shell"),
      edit: fx.find((e) => e.tool === "edit"),
      // The model's view is the ledger's (T94g.1; ADR-310): the typed answers its next request carries.
      history: [{ outcomes: typedAnswersOf(k, k.bodies.length - 1) as unknown as CallOutcome[] }],
    };
  }
  /** The first case: the hard stop settled as the kernel applied it, and the model's view agreeing. */
  const hardIssues = (s: Awaited<ReturnType<typeof stopped>>) => {
    const expected = { kind: "timeout", tool: "shell", stop: "hard", acknowledged: false };
    const viewed = s.history.flatMap((h) => h.outcomes ?? []).filter((o) => o.kind === "timeout");
    return [
      JSON.stringify(s.shell?.settle) === JSON.stringify(expected) ? "" : "settle",
      JSON.stringify(viewed[0], Object.keys(expected).sort()) ===
      JSON.stringify(expected, Object.keys(expected).sort())
        ? ""
        : "view",
    ].filter(Boolean);
  };
  /** The second case: stopped before its marker, abandoned, and the kernel's stop cooperative. */
  const markerIssues = (s: Awaited<ReturnType<typeof stopped>>) =>
    [
      s.edit?.markers.length === 0 ? "" : "marker",
      (s.edit?.settle?.kind as string | undefined) === "abandoned" ? "" : "settle",
      JSON.stringify(s.interrupts[1]) === JSON.stringify({ target: "tool", stop: "cooperative" })
        ? ""
        : "stop",
    ].filter(Boolean);

  it("settles a killed shell call timeout/hard/unacknowledged, equal to kernel.interrupt.applied, and abandons a call stopped before its marker", async () => {
    const s = await stopped("stop", 57);
    expect(s.interrupts).toEqual([
      { target: "tool", stop: "hard" },
      { target: "tool", stop: "cooperative" },
    ]);
    expect(hardIssues(s)).toEqual([]);
    expect(markerIssues(s)).toEqual([]);
    expect(s.edit?.settle).toEqual({ kind: "abandoned", tool: "edit", reason: "cancelled" });
    // A host-timer case under its wall-clock bound (each under 30 s; ADR-341).
    expect(s.ms).toBeLessThan(HOST_TIMER_CASE_BOUND_MS);
  });

  it("fails both cases with a plane that settles by SD-139's timeoutOutcome and withholds the stop from the gate's dispatch", async () => {
    const s = await stopped("stop-mutant", 58, (real) =>
      delegating(real, (c, permit, o) => {
        const gate = permit.effects as NonNullable<typeof permit.effects>;
        const shell = (c as { tool: string }).tool === "shell";
        return (real() as ComposedToolPlane).execute(
          c,
          {
            ...permit,
            effects: {
              ...gate,
              stopped: gate.stopped,
              begin: (...a: Parameters<typeof gate.begin>) => gate.begin(...a),
              // Mutant 2: the gate's dispatch never sees the stop.
              dispatch: (t: never, p: never) => gate.dispatch(t, p),
              // Mutant 1: a stopped call settles by its placement's stop, acknowledged.
              settle: (e: never, outcome: CallOutcome, opt?: never) =>
                gate.settle(
                  e,
                  outcome.kind === "timeout" && shell
                    ? (timeoutOutcome(SHELL, "irreversible", false) as never)
                    : (outcome as never),
                  opt,
                ),
            } as never,
          },
          o,
        );
      }),
    );
    expect(hardIssues(s)).not.toEqual([]);
    expect(markerIssues(s)).not.toEqual([]);
    expect(s.ms).toBeLessThan(HOST_TIMER_CASE_BOUND_MS);
  });
});

describe("a stop a call does not answer within the grace (FIX.22 AC6 and AC7; REQ-KRN-420; ADR-458)", () => {
  type Reads = NonNullable<NonNullable<Parameters<typeof runScripted>[3]>["backend"]>;
  const EDIT = call("edit", "toolu_1", {
    path: "src/a.txt",
    edits: [{ old_text: "a", new_text: "b" }],
  });
  /**
   * Run `n`: `first`, stopped at its 200 ms deadline, then a command; its first call and its records. By default
   * the kernel's first grace and the plane's are cut, and the kernel's second is left whole, to settle in.
   */
  async function stopped(label: string, n: number, first: Block, backend: Reads, cut = 2) {
    const k = await world(label);
    const r = await runScripted(k, n, [[first], [call("shell", "toolu_2", { argv: [BIG] })]], {
      seams: { registry: shortDeadlines(k) },
      edit: (q, d) => [q, { ...d, timer: shortGraces(cut) }],
      backend: { files: { "src/a.txt": "a\n" }, ...backend },
    });
    const events = r.events ?? [];
    const [effect] = effectsOf(events);
    const stops = ofKind(events, "kernel.interrupt.applied");
    return {
      settle: effect?.settle,
      settles: effect?.settles,
      stop: stops.map((e) => e.payload),
      stoppedAt: stops[0]?.seq,
      answered: typedAnswersOf(k, 1)[0],
      ended: r.exit?.outcome?.kind,
    };
  }
  const READ = { kind: "read", bytes: new TextEncoder().encode("a\n"), truncated: false };
  /** An `edit` whose own read, after its marker, is held until `until` answers; `prepare`'s, given the stop, is not. */
  const heldEdit = (until: (stop: AbortSignal) => Promise<unknown>): Reads => {
    let stop = new AbortController().signal;
    return {
      reads: {
        "src/a.txt": async (o) => {
          await (o?.signal ? (stop = o.signal) : until(stop));
          return READ;
        },
      },
    };
  };
  const aborted = (s: AbortSignal | undefined) =>
    new Promise<void>((resolve) => s?.addEventListener("abort", () => resolve(), { once: true }));
  const UNANSWERED = { kind: "unknown", reason: "stop_unacknowledged" };

  it("settles an edit that answers no stop unknown before the interrupt, once, though it returns while the run goes on", async () => {
    let release = () => undefined as void;
    const held = new Promise<void>((resolve) => (release = resolve));
    let returned = false;
    const s = await stopped("stop-held-edit", 62, EDIT, {
      ...heldEdit(() => held.then(() => (returned = true))),
      // The next turn's command lets the abandoned edit return while the run still takes its records.
      programs: {
        [BIG]: (_o, _r, echo) => (release(), hostTimer.sleep(20).then(() => echo?.("done"))),
      },
    });
    expect([s.ended, returned, s.settle, s.answered]).toMatchObject([
      "completed",
      true,
      { ...UNANSWERED, tool: "edit" },
      { kind: "unknown", tool: "edit" },
    ]);
    expect(s.stop).toEqual([{ target: "tool", stop: "hard" }]);
    expect(s.settles).toHaveLength(1);
    expect(s.settles?.[0]).toBeLessThan(s.stoppedAt ?? 0);
  });

  it("settles a command that ends by itself only after the grace unknown, never acknowledged", async () => {
    const environment = { placement: "p", exposures: [], names: [], credentialNames: [] };
    const exited = {
      kind: "completed",
      completion: { environment, exit: { kind: "code", code: 0 }, ms: 1 },
      stdout: new Blob([]).stream(),
      stderr: new Blob([]).stream(),
    };
    const s = await stopped("stop-late", 63, call("shell", "toolu_1", { argv: [HANG] }), {
      // The kernel's kill reaches it, and it still ends with its own exit code, a cut grace later: after the plane's.
      programs: {
        [HANG]: (o) =>
          aborted(o?.signal)
            .then(() => hostTimer.sleep(20))
            .then(() => exited),
      },
    });
    expect([s.settle, s.stop]).toMatchObject([
      { ...UNANSWERED, tool: "shell" },
      [{ target: "tool", stop: "hard" }],
    ]);
  });

  it("settles a call that answers within the grace timeout, cooperative and acknowledged", async () => {
    const s = await stopped("stop-answered", 64, EDIT, heldEdit(aborted), 0);
    expect([s.settle, s.stop]).toEqual([
      { kind: "timeout", tool: "edit", stop: "cooperative", acknowledged: true },
      [{ target: "tool", stop: "cooperative" }],
    ]);
  });
});
