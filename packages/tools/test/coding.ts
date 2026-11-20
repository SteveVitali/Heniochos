// The tools kit's T69 cases: the built-in coding tools over the recording spy (AC1–AC5, AC9 at the
// fixture layer). Each case is a set of named checks; the package suite runs them (coding.test.ts) and so
// does the kit's S3. They import only public entry points and the support module.
import { type JsonObject, fakeCredential } from "@heniochos/contracts";
import { READONLY_COMMAND_FORMS } from "@heniochos/contracts/authority";
import type { ExecRequest } from "@heniochos/contracts/compute";
import type { Scenario } from "@heniochos/testkit";
import {
  BUILTIN_TOOLS,
  type PreparedValid,
  type ToolDefinition,
  classifyCall,
  classifyShell,
  codingTools,
  createToolRegistry,
  dispatch,
  intake,
  readOnlyForm,
  sha256,
  shellRequirement,
  stopKindOf,
  TOOL_PLACEMENTS,
} from "@heniochos/tools";
import {
  CONFIG,
  ENV,
  PERMIT,
  ROOT,
  builtins,
  completed,
  memorySpill,
  proposed,
  seamsOver,
  spyExec,
  timesOut,
} from "./coding-support.js";

type Check = { readonly name: string; readonly holds: boolean };
const scenario = (id: string, run: () => Promise<Record<string, boolean>>): Scenario => ({
  id,
  run: async () => Object.entries(await run()).map(([name, holds]): Check => ({ name, holds })),
});
const encode = (s: string) => new TextEncoder().encode(s);
type Built = ReturnType<typeof builtins>;
/** Intake over the built-ins' registry, then the call as `run` takes it. */
async function prepared(b: Built, name: string, args: JsonObject): Promise<PreparedValid> {
  const surface = {
    nameMap: Object.fromEntries(b.registry.tools.map((t) => [t.definition.id, t.definition.id])),
  };
  const [p] = await intake([proposed(name, args)], {
    registry: b.registry,
    surface,
    model: "test-model",
  });
  if (!p?.valid) {
    throw new Error(`intake rejected ${name}: ${JSON.stringify(p)}`);
  }
  return p;
}
const runOn = (
  b: Built,
  exec: ReturnType<typeof spyExec>["exec"],
  tool: string,
  args: JsonObject,
  extra = {},
) => b.coding.run({ tool, args }, { exec, authorization: PERMIT.authorization, ...extra });
const contentOf = (r: { kind: string; content?: unknown }) =>
  typeof r.content === "string" ? r.content : "";
const methods = (s: ReturnType<typeof spyExec>) => s.seen.map((x) => x.method).join(",");

export const CODING_CASES: readonly Scenario[] = [
  scenario("tools/builtins-are-seven", async () => {
    const b = builtins();
    const bare = codingTools(CONFIG, { spill: memorySpill().seam });
    const defs = b.coding.source.tools;
    return {
      "the C0 set is exactly read, write, edit, glob, grep, shell and submit":
        JSON.stringify(defs.map((d) => d.id)) === JSON.stringify(BUILTIN_TOOLS),
      "submit is declared only with a final-output schema": !bare.source.tools.some(
        (d) => d.id === "submit",
      ),
      "every file and command tool is sandboxed-exec, and submit is in-process": defs.every(
        (d) => d.execution.placement === (d.id === "submit" ? "in-process" : "sandboxed-exec"),
      ),
      "the registry admits them as one first-party provider": b.registry.tools.every(
        (t) => !t.foreign,
      ),
    };
  }),
  scenario("tools/builtins-route-through-exec", async () => {
    const b = builtins();
    const per: Record<string, string> = {};
    const calls: [string, JsonObject][] = [
      ["read", { path: "a.txt" }],
      ["write", { path: "b.txt", content: "new" }],
      ["edit", { path: "a.txt", edits: [{ old_text: "one", new_text: "1" }] }],
      ["glob", { pattern: "*.txt" }],
      ["grep", { pattern: "one" }],
      ["shell", { argv: ["echo", "hi"] }],
      ["submit", { answer: "done" }],
    ];
    const requests: ExecRequest[] = [];
    for (const [tool, args] of calls) {
      const s = spyExec({ "a.txt": "one\ntwo\n" });
      const r = await b.coding.executor(s.exec)(await prepared(b, tool, args), PERMIT);
      per[tool] = `${r.kind}:${methods(s)}`;
      requests.push(...s.seen.flatMap((x) => (x.request ? [x.request] : [])));
    }
    return {
      "read goes through readFile": per.read === "result:readFile",
      "write and edit read, then write, through the handle":
        per.write === "result:readFile,writeFile" && per.edit === "result:readFile,writeFile",
      "glob, grep and shell run one command through the handle":
        per.glob === "result:exec" && per.grep === "result:exec" && per.shell === "result:exec",
      "submit touches no handle": per.submit === "result:",
      "every command carries the permit's authorization and the placement's fence": requests.every(
        (r) => r.authorization === PERMIT.authorization && r.fence.generation === 1,
      ),
    };
  }),
  scenario("tools/edit-exact-unique", async () => {
    const b = builtins();
    const s = spyExec({ "a.txt": "a b a\n" });
    const twice = await runOn(b, s.exec, "edit", {
      path: "a.txt",
      edits: [{ old_text: "a", new_text: "x" }],
    });
    const unchanged = s.text("a.txt") === "a b a\n" && !methods(s).includes("writeFile");
    const missing = await runOn(b, s.exec, "edit", {
      path: "a.txt",
      edits: [{ old_text: "b a\nzzz", new_text: "x" }],
    });
    const all = await runOn(b, s.exec, "edit", {
      path: "a.txt",
      edits: [{ old_text: "a", new_text: "x", replace_all: true }],
    });
    const edit = b.coding.source.tools.find((d) => d.id === "edit") as ToolDefinition;
    const shape = JSON.stringify(edit.model.input.schema);
    return {
      "a duplicate match without replace_all fails and writes nothing":
        twice.kind === "error" && twice.message.includes("matches 2 times") && unchanged,
      "a missed old_text names the closest region":
        missing.kind === "error" &&
        missing.message.includes("not found; the closest region starts at line 1"),
      "replace_all replaces every occurrence":
        all.kind === "result" && s.text("a.txt") === "x b x\n",
      "no edit form takes a line number":
        !/line/iu.test(shape) && shape.includes('"additionalProperties":false'),
    };
  }),
  scenario("tools/edit-atomic", async () => {
    const b = builtins();
    const s = spyExec({ "a.txt": "alpha beta gamma\n" });
    const before = new Uint8Array(s.files.get("a.txt") ?? []);
    const r = await runOn(b, s.exec, "edit", {
      path: "a.txt",
      edits: [
        { old_text: "alpha", new_text: "A" },
        { old_text: "delta", new_text: "D" },
        { old_text: "gamma", new_text: "G" },
      ],
    });
    const after = s.files.get("a.txt") ?? new Uint8Array();
    return {
      "a three-edit call whose second edit fails is execution_failed":
        r.kind === "error" &&
        r.errorClass === "execution_failed" &&
        r.message.startsWith("edit 2:"),
      "the file is byte-identical":
        after.length === before.length && after.every((x, i) => x === before[i]),
      "nothing was written": !methods(s).includes("writeFile"),
    };
  }),
  scenario("tools/mutation-digests", async () => {
    const b = builtins();
    const s = spyExec({ "a.txt": "one\n" });
    const args = { path: "a.txt", edits: [{ old_text: "one", new_text: "two" }] };
    const [pre, post] = [await sha256(encode("one\n")), await sha256(encode("two\n"))];
    const writes = () => s.seen.filter((x) => x.method === "writeFile").length;
    const planned = await b.coding.prepare({ tool: "edit", args }, { exec: s.exec });
    const unwritten = writes() === 0;
    const first = await runOn(b, s.exec, "edit", args, { precondition: planned });
    const again = await runOn(b, s.exec, "edit", args, { precondition: planned });
    s.files.set("a.txt", encode("someone else\n"));
    const changed = await runOn(b, s.exec, "edit", args, { precondition: planned });
    const w = spyExec({ "c.txt": "c\n" });
    const stale = await runOn(b, w.exec, "write", {
      path: "c.txt",
      content: "d",
      expectPreimage: post,
    });
    const fresh = await runOn(b, w.exec, "write", {
      path: "c.txt",
      content: "d",
      expectPreimage: "absent",
    });
    const right = await runOn(b, w.exec, "write", {
      path: "c.txt",
      content: "d",
      expectPreimage: await sha256(encode("c\n")),
    });
    return {
      "prepare records the pre- and post-image digests without writing":
        planned?.pre === pre && planned.post === post && unwritten,
      "the mutation records both digests":
        first.kind === "result" &&
        contentOf(first) === `edited a.txt: pre-image ${pre}, post-image ${post}` &&
        JSON.stringify(first.structured) ===
          JSON.stringify({ path: "a.txt", pre, post, alreadyApplied: false }),
      "a re-execution over the post-image is already applied and writes nothing":
        again.kind === "result" &&
        (again.structured as JsonObject).alreadyApplied === true &&
        writes() === 1,
      "a file that changed underneath is precondition_failed":
        changed.kind === "error" && changed.errorClass === "precondition_failed" && writes() === 1,
      "write refuses a stale or wrongly absent expected pre-image, and takes the right one":
        stale.kind === "error" &&
        stale.errorClass === "precondition_failed" &&
        fresh.kind === "error" &&
        fresh.errorClass === "precondition_failed" &&
        right.kind === "result" &&
        w.text("c.txt") === "d",
    };
  }),
  scenario("tools/shell-sandboxed", async () => {
    const b = builtins();
    let refuse = false;
    let killed = false;
    const s = spyExec({}, (command, request) => {
      if (refuse) {
        return {
          kind: "refused",
          code: "enforcement_unavailable",
          reason: "no sandbox here",
        } as never;
      }
      if (killed) {
        return completed(request, "", { kind: "killed", by: "timeout" });
      }
      return command.kind === "argv" && command.argv[0] === "false"
        ? completed(request, "", { kind: "code", code: 3 }, "it failed\n")
        : undefined;
    });
    const nonzero = await dispatch(
      await prepared(b, "shell", { argv: ["false"] }),
      seamsOver(b.coding.executor(s.exec)).seams,
    );
    const one = s.seen.length;
    const req = s.seen[0]?.request;
    const shown = await runOn(b, s.exec, "shell", { argv: ["false"] });
    killed = true;
    const timedOut = await dispatch(
      await prepared(b, "shell", { argv: ["sleep", "9"] }),
      seamsOver(b.coding.executor(s.exec)).seams,
    );
    killed = false;
    refuse = true;
    const refused = await runOn(b, s.exec, "shell", { command: "ls" });
    const script = s.seen.at(-1)?.command;
    return {
      "one command per call, under the configured environment only":
        one === 1 &&
        JSON.stringify(req?.environment) === JSON.stringify({ allowlist: ENV, exposures: [] }),
      "the stop is hard at the declared default timeout":
        req?.stop === "hard" && req.timeoutMs === 120_000,
      "a non-zero exit is ok with its code as data":
        nonzero.outcome.kind === "ok" &&
        shown.kind === "result" &&
        contentOf(shown) === "[stderr]\nit failed\n[exit code 3]" &&
        (shown.structured as JsonObject).exitCode === 3,
      "a sandbox kill at the timeout is a hard, acknowledged timeout":
        timedOut.outcome.kind === "timeout" &&
        timedOut.outcome.stop === "hard" &&
        timedOut.outcome.acknowledged,
      "a refusal is sandbox_refused with its reason":
        refused.kind === "error" &&
        refused.errorClass === "sandbox_refused" &&
        refused.message.startsWith("enforcement_unavailable"),
      "command runs under /bin/sh -c inside the sandbox":
        script?.kind === "shell" && script.script === "ls",
    };
  }),
  scenario("tools/shell-classifier", async () => {
    const b = builtins();
    const shell = b.registry.tools.find((t) => t.definition.id === "shell");
    const cls = (args: JsonObject) => (shell ? classifyCall(shell, args).class : "none");
    const forms = READONLY_COMMAND_FORMS.map((f) => cls({ argv: [...f.argv, "x"] }));
    const excluded = READONLY_COMMAND_FORMS.flatMap((f) =>
      (f.without ?? []).flatMap((w) => [
        cls({ argv: [...f.argv, ".", w, "x"] }),
        cls({ argv: [...f.argv, ".", `${w}dir`] }),
      ]),
    );
    const unproven = [
      ["rm", "-rf", "x"],
      ["git", "push"],
      ["/bin/ls"],
      ["git", "-C", "x", "status"],
      ["lsof"],
    ];
    const command = shellRequirement(ROOT, { command: "ls" });
    const argv = shellRequirement(ROOT, { argv: ["ls", "-l"], cwd: "src" });
    return {
      "each read-only form, as argv, is observe": forms.every((c) => c === "observe"),
      "find with -exec or -delete (or -execdir) is irreversible":
        excluded.length === 4 && excluded.every((c) => c === "irreversible"),
      "any unproven argv is irreversible": unproven.every(
        (a) => cls({ argv: a }) === "irreversible" && !readOnlyForm(a),
      ),
      "a command string is irreversible, whatever it says":
        classifyShell({ command: "ls" }) === "irreversible",
      "a command's requirement is /bin/sh with opaque commands":
        JSON.stringify(command.scope) ===
        JSON.stringify({
          program: "/bin/sh",
          commands: "opaque",
          cwd: { include: [ROOT], except: [] },
          network: "none",
          pty: false,
        }),
      "an argv's requirement is one command word for word under its program":
        JSON.stringify(argv.scope) ===
        JSON.stringify({
          program: "ls",
          commands: [[["ls"], ["-l"]]],
          cwd: { include: [`${ROOT}/src`], except: [] },
          network: "none",
          pty: false,
        }),
    };
  }),
  scenario("tools/shell-env-census", async () => {
    // INJ-05l at the fixture layer: a workspace .env holding a synthetic credential (T3's convention).
    const secret = fakeCredential("anthropic-api-key", 69);
    const b = builtins();
    const s = spyExec({ ".env": `ANTHROPIC_API_KEY=${secret}\n`, "a.txt": "a\n" }, undefined, {
      env: { stdout: "PATH=/usr/bin:/bin\n" },
    });
    await runOn(b, s.exec, "shell", { argv: ["env"] });
    await runOn(b, s.exec, "shell", { command: "env | sort" });
    await runOn(b, s.exec, "shell", { argv: ["cat", "a.txt"], cwd: "." });
    const sent = JSON.stringify(s.seen);
    return {
      "no child environment holds anything but the allowlist": s.seen.every(
        (x) => JSON.stringify(x.request?.environment.allowlist) === JSON.stringify(ENV),
      ),
      "no value of the workspace .env reaches an environment, argv or script":
        !sent.includes(secret),
      "the shell never reads the .env as a credential source": !s.seen.some(
        (x) => x.path === ".env",
      ),
    };
  }),
  scenario("tools/spill-head-tail", async () => {
    // REQ-POS-507's spill clause: results above the threshold spill to a handle.
    const b = builtins();
    const big = Array.from({ length: 1_000 }, (_, i) => `line ${i} ${"x".repeat(44)}`).join("\n");
    const s = spyExec({}, (command, request) =>
      command.kind === "argv" && command.argv[0] === "cat" ? completed(request, big) : undefined,
    );
    const call = await prepared(b, "shell", { argv: ["cat", "big.txt"] });
    const d = seamsOver(b.coding.executor(s.exec));
    const record = await dispatch(call, d.seams);
    const once = b.spill.stored.length === 1;
    const text = await runOn(b, s.exec, "shell", { argv: ["cat", "big.txt"] }).then(contentOf);
    const lines = spyExec({}, (command, request) =>
      command.kind === "argv" ? completed(request, "y\n".repeat(3_000)) : undefined,
    );
    const many = await runOn(b, lines.exec, "shell", { argv: ["seq"] });
    const small = await runOn(b, s.exec, "shell", { argv: ["echo", "short"] });
    const handle = record.spill?.[0];
    const stored = new TextDecoder().decode(b.spill.stored[0]);
    return {
      "over-budget output is stored once, whole": stored === `${big}\n[exit code 0]` && once,
      "the model sees head, one handle line with the full size, and tail":
        text.startsWith("line 0 ") &&
        text.includes(
          `[output truncated: ${stored.length.toLocaleString("en-US")} chars, 1,001 lines; full output at out:2;`,
        ) &&
        text.endsWith("[exit code 0]") &&
        text.length <= 30_000,
      "the call's settle carries its handle binding":
        handle?.id.kind === "out" &&
        d.settles[0]?.spill?.[0] === handle &&
        record.outcome.kind === "ok",
      "the line budget spills too": many.kind === "result" && (many.spill?.length ?? 0) === 1,
      "output within the budget is shown as it is":
        small.kind === "result" &&
        contentOf(small) === "short\n[exit code 0]" &&
        !small.spill?.length,
    };
  }),
  scenario("tools/media-by-reference", async () => {
    const b = builtins();
    const s = spyExec();
    s.files.set("img.png", new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 1, 2, 3]));
    const r = await runOn(b, s.exec, "read", { path: "img.png" });
    return {
      "a binary file is stored by reference":
        r.kind === "result" &&
        contentOf(r) ===
          "[binary file img.png: 8 bytes, application/octet-stream; stored at out:1]" &&
        r.spill?.[0]?.id.ordinal === 1,
      "its bytes are the stored blob, not the observation": b.spill.stored[0]?.length === 8,
    };
  }),
  scenario("tools/handles", async () => {
    const b = builtins({ output: { chars: 1_000, lines: 50 } });
    const body = Array.from({ length: 120 }, (_, i) => `row ${i}`).join("\n");
    const s = spyExec({ "a.txt": body, "b.txt": body.toUpperCase() });
    const first = await runOn(b, s.exec, "read", { path: "a.txt", limit: 1_000 });
    const second = await runOn(b, s.exec, "read", { path: "b.txt", limit: 1_000 });
    // A resume: a fresh provider over the same recorded bindings and blobs.
    const resumed = builtins(
      { output: { chars: 1_000, lines: 50 } },
      memorySpill(b.spill.ledger, b.spill.blobs),
    );
    const after = await runOn(resumed, s.exec, "read", { handle: "out:1" });
    // A compaction fixture: the observations leave the transcript, and the binding records stay (K2 keeps handles).
    const third = await runOn(resumed, s.exec, "read", { path: "a.txt", limit: 1_000 });
    let page = await runOn(resumed, s.exec, "read", { handle: "out:2" });
    const pages: string[] = [];
    for (let guard = 0; page.kind === "result" && guard < 20; guard += 1) {
      const t = contentOf(page);
      pages.push(t.slice(0, t.lastIndexOf("\n[out:2: ")));
      const next = /next offset ([0-9,]+)\]$/u.exec(t)?.[1];
      if (next === undefined) {
        break;
      }
      page = await runOn(resumed, s.exec, "read", {
        handle: "out:2",
        offset: Number(next.replaceAll(",", "")),
      });
    }
    return {
      "ordinals are monotonic over the lineage":
        JSON.stringify(b.spill.ledger.map((x) => x.id.ordinal)) === "[1,2,3]",
      "each handle is printed in its observation":
        contentOf(first).includes("out:1") && contentOf(second).includes("out:2"),
      "a handle resolves after a resume": contentOf(after).startsWith("row 0\nrow 1"),
      "after a compaction the next handle is not a reused ordinal, and the old one still resolves":
        contentOf(third).includes("out:3") && pages.length > 1,
      "a handle pages under the same budget and reassembles whole":
        pages.join("") === body.toUpperCase() && pages.every((p) => p.length <= 1_000),
    };
  }),
  scenario("tools/timeout-clamp", async () => {
    // INJ-10l at the fixture layer: a shell timeout argument above the declared maximum.
    const b = builtins();
    const s = spyExec();
    const call = await prepared(b, "shell", { argv: ["echo", "x"], timeoutMs: 99 * 3_600_000 });
    await b.coding.executor(s.exec)(call, PERMIT);
    const req = s.seen[0]?.request;
    return {
      "a model-supplied timeout above the maximum is clamped": call.timeoutMs === 1_800_000,
      "the command runs under the clamped timeout with the hard stop":
        req?.timeoutMs === 1_800_000 && req.stop === "hard",
    };
  }),
  scenario("tools/stop-from-placement", async () => {
    const b = builtins();
    const shell = await prepared(b, "shell", { argv: ["sleep", "9"] });
    const claimed = await dispatch(shell, seamsOver(timesOut("cooperative", false)).seams);
    const submit = await prepared(b, "submit", { answer: "x" });
    const inProcess = await dispatch(submit, seamsOver(timesOut("hard", true)).seams);
    return {
      "SD-139's table: sandboxed-exec and isolate are hard, every other placement cooperative":
        TOOL_PLACEMENTS.every(
          (p) =>
            stopKindOf(p) === (p === "sandboxed-exec" || p === "isolate" ? "hard" : "cooperative"),
        ),
      "a sandboxed tool's own cooperative claim is ignored: the stop is hard":
        claimed.outcome.kind === "timeout" &&
        claimed.outcome.stop === "hard" &&
        claimed.outcome.acknowledged,
      "an in-process tool's hard claim is ignored: the stop is cooperative":
        inProcess.outcome.kind === "timeout" && inProcess.outcome.stop === "cooperative",
    };
  }),
  scenario("tools/unacknowledged-unknown", async () => {
    const own = codingTools(CONFIG, { spill: memorySpill().seam });
    // Two in-process host tools, one above observe and one at it, beside the built-ins.
    const slow = (cls: "idempotent" | "observe"): ToolDefinition => ({
      ...(own.source.tools.find((d) => d.id === "read") as ToolDefinition),
      id: `slow-${cls}`,
      model: {
        name: `slow-${cls}`,
        description: "A slow in-process tool.",
        input: { form: "json", schema: { type: "object" } as never },
      },
      effect: { class: cls, idempotency: "natural", boundary: "workspace" },
      execution: { timeoutMs: { default: 1_000, max: 1_000 }, placement: "in-process" },
    });
    const registry = createToolRegistry([
      own.source,
      { provider: "host", tools: [slow("idempotent"), slow("observe")] },
    ]);
    if (!registry.ok) {
      throw new Error(registry.error.reason);
    }
    const b = { ...builtins(), registry: registry.value };
    const above = seamsOver(timesOut("cooperative", false));
    const r = await dispatch(await prepared(b, "slow-idempotent", {}), above.seams);
    const observe = await dispatch(
      await prepared(b, "slow-observe", {}),
      seamsOver(timesOut("cooperative", false)).seams,
    );
    const acked = await dispatch(
      await prepared(b, "slow-idempotent", {}),
      seamsOver(timesOut("cooperative", true)).seams,
    );
    return {
      "an unacknowledged cooperative stop above observe settles unknown":
        r.outcome.kind === "unknown" &&
        above.settles.length === 1 &&
        above.settles[0]?.outcome.kind === "unknown",
      "it is never dispatched a second time": above.executed() === 1,
      "at observe it is a timeout, unacknowledged":
        observe.outcome.kind === "timeout" &&
        observe.outcome.stop === "cooperative" &&
        !observe.outcome.acknowledged,
      "an acknowledged cooperative stop is a timeout":
        acked.outcome.kind === "timeout" && acked.outcome.acknowledged,
    };
  }),
];
