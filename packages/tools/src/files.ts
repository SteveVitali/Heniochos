/**
 * The file and search built-ins (REQ-KRN-427, -428, REQ-POS-507; ADR-239; K3 §6.2, §6.3, §6.8). Every
 * read, write and search goes through the call's `ExecHandle`, so the sandbox's path policy bounds it,
 * and a path outside the workspace is refused before the handle is called. `edit` is exact and
 * unique-match, with `replace_all`, and atomic: the edits apply in order to a copy, and any failure
 * writes nothing. No edit is addressed by line number. A mutation records its pre-image and post-image
 * digests, so a re-execution under the recorded pair reports `alreadyApplied` when the file already
 * holds the post-image, applies when it holds the pre-image, and is `precondition_failed` otherwise.
 * `glob` and `grep` run ripgrep inside the sandbox, respecting `.gitignore` unless asked not to.
 */
import type { Digest, JsonObject, Result } from "@heniochos/contracts";
import { err, ok } from "@heniochos/contracts";
import type { CapabilityRequirement } from "@heniochos/contracts/authority";
import type { Command, ExecRequest } from "@heniochos/contracts/compute";
import type { ToolErrorClass } from "@heniochos/contracts/harness";
import type { BuiltinContext } from "./coding.js";
import type { ToolRun } from "./dispatch.js";
import { fsRead, fsWrite, resolvePath } from "./requirements.js";
import { byReference, decodeText, page, presenterOf } from "./spill.js";

/** A mutation's recorded digest pair: the file before (`absent` when it did not exist) and after. */
export interface Precondition {
  readonly pre: Digest | "absent";
  readonly post: Digest;
}
/** The most bytes `read` takes from one file; past it the page says the file was cut. */
export const READ_MAX_BYTES = 16 * 1024 * 1024;
/** K3 §6.3's default caps: 200 files from `glob`, 2,000 lines from `grep`. */
export const SEARCH_CAPS = Object.freeze({ files: 200, lines: 2_000 });

const encoder = new TextEncoder();
const failure = (errorClass: ToolErrorClass, message: string): ToolRun => ({
  kind: "error",
  errorClass,
  message,
});
const str = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : fallback);
const int = (v: unknown, fallback: number): number =>
  Number.isSafeInteger(v) && (v as number) >= 0 ? (v as number) : fallback;

/** `sha256:<hex>` of `bytes`, the digest form `ExecHandle.writeFile` answers with. */
export async function sha256(bytes: Uint8Array): Promise<Digest> {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return `sha256:${Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join("")}` as Digest;
}
/** `path` as a workspace path under `root`, or undefined when it resolves outside the workspace. */
export function workspacePath(root: string, path: string): string | undefined {
  try {
    const abs = resolvePath(root, path);
    const base = resolvePath(root, ".");
    if (abs === base) {
      return ".";
    }
    const prefix = base === "/" ? "/" : `${base}/`;
    return abs.startsWith(prefix) ? abs.slice(prefix.length) : undefined;
  } catch {
    return undefined;
  }
}
const outside = (path: string) =>
  failure("sandbox_refused", `${path} is outside the workspace; nothing was read or written`);

// ---- Requirements ----

const target = (args: JsonObject) => str(args.path, ".");
export const readRequires = (root: string) => (args: JsonObject) => [
  fsRead(root, [typeof args.handle === "string" ? "." : target(args)]),
];
export const writeRequires =
  (root: string) =>
  (args: JsonObject): CapabilityRequirement[] => {
    const p = [target(args)];
    const expect = args.expectPreimage;
    if (expect === "absent") {
      return [fsWrite(root, p, "create")];
    }
    return typeof expect === "string"
      ? [fsWrite(root, p, "modify")]
      : [fsWrite(root, p, "create"), fsWrite(root, p, "modify")];
  };
export const editRequires =
  (root: string) =>
  (args: JsonObject): CapabilityRequirement[] => {
    const p = [target(args)];
    const edits = Array.isArray(args.edits) ? args.edits : [];
    const initialises = edits.some((e) => (e as JsonObject | null)?.old_text === "");
    return initialises
      ? [fsWrite(root, p, "create"), fsWrite(root, p, "modify")]
      : [fsWrite(root, p, "modify")];
  };

// ---- read ----

export async function runRead(ctx: BuiltinContext, args: JsonObject): Promise<ToolRun> {
  if (typeof args.handle === "string") {
    const r = await page(
      args.handle,
      int(args.offset, 0),
      args.limit as number | undefined,
      ctx.budget,
      ctx.spill,
    );
    return r.ok
      ? { kind: "result", content: r.value }
      : failure("execution_failed", r.error.reason);
  }
  const path = target(args);
  const at = workspacePath(ctx.root, path);
  if (at === undefined) {
    return outside(path);
  }
  const r = await ctx.exec.readFile(at, { maxBytes: READ_MAX_BYTES, ...ctx.options });
  if (r.kind === "refused") {
    return r.code === "not_found"
      ? failure("execution_failed", `no file at ${path}`)
      : failure("sandbox_refused", `${r.code}: ${r.reason}`);
  }
  const text = decodeText(r.bytes);
  if (text === undefined) {
    const shown = await byReference(
      `binary file ${path}`,
      r.bytes,
      "application/octet-stream",
      ctx.spill,
    );
    return { kind: "result", content: shown.text, spill: shown.spill };
  }
  const lines = text.split("\n");
  const from = Math.min(int(args.offset, 0), lines.length);
  const to = Math.min(lines.length, from + int(args.limit, ctx.budget.lines));
  const notes = [
    ...(to < lines.length ? [`[lines ${from}–${to} of ${lines.length}; next offset ${to}]`] : []),
    ...(r.truncated ? [`[the file is cut at ${READ_MAX_BYTES} bytes]`] : []),
  ];
  const shown = await presenterOf(ctx)(
    [lines.slice(from, to).join("\n"), ...notes].join("\n"),
    ctx.budget,
    ctx.spill,
  );
  return { kind: "result", content: shown.text, spill: shown.spill };
}

// ---- write and edit ----

type Change = (current: Uint8Array | undefined) => Result<Uint8Array, string>;

/** The file now: its bytes, `undefined` when absent, or the handle's refusal. */
async function current(ctx: BuiltinContext, at: string) {
  const r = await ctx.exec.readFile(at, ctx.options);
  if (r.kind === "read") {
    return { bytes: r.bytes };
  }
  return r.code === "not_found" ? { bytes: undefined } : { refused: `${r.code}: ${r.reason}` };
}

/**
 * K3 §6.2's state machine for one file mutation. Without a recorded pair it reads the file, applies
 * the change and writes against the pre-image it read. With one, it first compares the file to it.
 * `expect` is `write`'s expected pre-image; `dryRun` stops before the write and returns the pair the
 * gate records as the precondition.
 */
async function mutate(
  ctx: BuiltinContext,
  path: string,
  change: Change,
  options: { readonly verb: string; readonly expect?: string; readonly dryRun?: boolean },
): Promise<ToolRun | Precondition> {
  const at = workspacePath(ctx.root, path);
  if (at === undefined) {
    return outside(path);
  }
  const now = await current(ctx, at);
  if ("refused" in now) {
    return failure("sandbox_refused", now.refused);
  }
  const pre = now.bytes ? await sha256(now.bytes) : "absent";
  const recorded = ctx.precondition;
  if (pre === recorded?.post) {
    const content = `already applied to ${path}: post-image ${recorded.post}`;
    return { kind: "result", content, structured: { path, ...recorded, alreadyApplied: true } };
  }
  if (
    (recorded && pre !== recorded.pre) ||
    (options.expect !== undefined && pre !== options.expect)
  ) {
    return failure(
      "precondition_failed",
      `${path} is not the ${recorded ? "recorded" : "expected"} pre-image; it changed underneath, and nothing was written`,
    );
  }
  const next = change(now.bytes);
  if (!next.ok) {
    return failure("execution_failed", `${next.error}; nothing was written`);
  }
  const post = await sha256(next.value);
  if (options.dryRun === true) {
    return { pre, post };
  }
  const w = await ctx.exec.writeFile(at, next.value, {
    ...ctx.options,
    ...(pre === "absent" ? {} : { expectPre: pre }),
  });
  if (w.kind === "refused") {
    return w.code === "pre_image_mismatch"
      ? failure(
          "precondition_failed",
          `${path} changed between its read and the write; nothing was written`,
        )
      : failure("sandbox_refused", `${w.code}: ${w.reason}`);
  }
  return {
    kind: "result",
    content: `${options.verb} ${path}: pre-image ${pre}, post-image ${w.post}`,
    structured: { path, pre, post: w.post, alreadyApplied: false },
  };
}

/** Occurrences of `needle` in `text`, without overlaps. */
const occurrences = (text: string, needle: string) => text.split(needle).length - 1;
/** K3 §6.2's hint for a missed `old_text`: the line where its first line's text starts, if anywhere. */
function closest(text: string, oldText: string): string {
  const first = oldText
    .split("\n")
    .find((l) => l.trim() !== "")
    ?.trim();
  const line = first === undefined ? -1 : text.split("\n").findIndex((l) => l.includes(first));
  return line < 0 ? "" : `; the closest region starts at line ${line + 1}`;
}
/** The atomic multi-edit over `text`: every edit in order on a copy, or the first failure. */
export function applyEdits(text: string, edits: readonly JsonObject[]): Result<string, string> {
  let out = text;
  for (const [i, e] of edits.entries()) {
    const [oldText, newText] = [str(e.old_text), str(e.new_text)];
    if (oldText === "") {
      if (out !== "") {
        return err(`edit ${i + 1}: an empty old_text only initialises an empty or absent file`);
      }
      out = newText;
      continue;
    }
    const n = occurrences(out, oldText);
    if (n === 0) {
      return err(`edit ${i + 1}: \`old_text\` not found${closest(out, oldText)}`);
    }
    if (n > 1 && e.replace_all !== true) {
      return err(
        `edit ${i + 1}: \`old_text\` matches ${n} times; add surrounding context or set \`replace_all\``,
      );
    }
    out =
      e.replace_all === true
        ? out.split(oldText).join(newText)
        : out.replace(oldText, () => newText);
  }
  return ok(out);
}
const editChange =
  (args: JsonObject): Change =>
  (cur) => {
    const text = cur === undefined ? "" : decodeText(cur);
    if (text === undefined) {
      return err("the file is not UTF-8 text, so it cannot be edited");
    }
    const edits = (Array.isArray(args.edits) ? args.edits : []) as JsonObject[];
    const next = applyEdits(text, edits);
    return next.ok ? ok(encoder.encode(next.value)) : next;
  };

/** `write` or `edit` once, through the state machine; `dryRun` asks for the digest pair instead. */
function mutation(
  ctx: BuiltinContext,
  tool: "write" | "edit",
  args: JsonObject,
  dryRun: boolean,
): Promise<ToolRun | Precondition> {
  if (tool === "edit") {
    return mutate(ctx, target(args), editChange(args), { verb: "edited", dryRun });
  }
  const bytes = encoder.encode(str(args.content));
  const expect = typeof args.expectPreimage === "string" ? args.expectPreimage : undefined;
  return mutate(ctx, target(args), () => ok(bytes), {
    verb: "wrote",
    dryRun,
    ...(expect === undefined ? {} : { expect }),
  });
}
/** Runs `write` or `edit`: without `dryRun` the state machine ends in a `ToolRun`, never a pair. */
export const runMutation = (ctx: BuiltinContext, tool: "write" | "edit", args: JsonObject) =>
  mutation(ctx, tool, args, false) as Promise<ToolRun>;
/** The digest pair a `write` or `edit` would record, read without writing; undefined when the call would fail. */
export async function prepareMutation(
  ctx: BuiltinContext,
  tool: "write" | "edit",
  args: JsonObject,
): Promise<Precondition | undefined> {
  const out = await mutation(ctx, tool, args, true);
  return "kind" in out ? undefined : out;
}

// ---- glob and grep ----

const ignoredFlags = (args: JsonObject) =>
  args.ignored === true ? ["--no-ignore", "--hidden"] : [];

/** One ripgrep run inside the sandbox, as argv with no shell, under the hard stop. */
async function rg(
  ctx: BuiltinContext,
  argv: readonly string[],
  timeoutMs: number,
): Promise<ToolRun | string> {
  const command: Command = { kind: "argv", argv: ["rg", ...argv] };
  const request: ExecRequest = {
    cwd: ".",
    fence: ctx.fence,
    stop: "hard",
    timeoutMs,
    environment: { allowlist: { ...ctx.environment }, exposures: [] },
    writeSet: "none",
    ...(ctx.authorization ? { authorization: ctx.authorization } : {}),
  };
  const r = await ctx.exec.exec(command, request, ctx.options);
  if (r.kind === "refused") {
    return failure("sandbox_refused", `${r.code}: ${r.reason}`);
  }
  const [out, errText] = await Promise.all([drain(r.stdout), drain(r.stderr)]);
  const exit = r.completion.exit;
  if (exit.kind === "killed") {
    return exit.by === "timeout"
      ? { kind: "timeout", acknowledged: true }
      : failure("execution_failed", `ripgrep was stopped (${exit.by})`);
  }
  if (exit.kind === "code" && exit.code === 127) {
    return failure("provider_unavailable", "ripgrep (rg) is not available inside the sandbox");
  }
  if (exit.kind !== "code" || exit.code > 1) {
    return failure("execution_failed", `ripgrep failed: ${errText.trim().slice(0, 512)}`);
  }
  return out;
}
/** A capped listing, presented under the budget. */
async function listing(
  ctx: BuiltinContext,
  out: string,
  cap: number,
  empty: string,
): Promise<ToolRun> {
  const lines = out.split("\n").filter((l) => l !== "");
  const more = lines.length > cap ? [`[${lines.length - cap} more not shown]`] : [];
  const text = lines.length === 0 ? empty : [...lines.slice(0, cap), ...more].join("\n");
  const shown = await presenterOf(ctx)(text, ctx.budget, ctx.spill);
  return { kind: "result", content: shown.text, spill: shown.spill };
}
export async function runSearch(
  ctx: BuiltinContext,
  tool: "glob" | "grep",
  args: JsonObject,
  timeoutMs: number,
): Promise<ToolRun> {
  const path = target(args);
  const at = workspacePath(ctx.root, path);
  if (at === undefined) {
    return outside(path);
  }
  const pattern = str(args.pattern);
  const argv =
    tool === "glob"
      ? ["--files", "--color", "never", ...ignoredFlags(args), "--glob", pattern, "--", at]
      : [
          "--line-number",
          "--no-heading",
          "--color",
          "never",
          ...ignoredFlags(args),
          ...(typeof args.glob === "string" ? ["--glob", args.glob] : []),
          ...(typeof args.context === "number" ? ["--context", String(args.context)] : []),
          "--regexp",
          pattern,
          "--",
          at,
        ];
  const out = await rg(ctx, argv, timeoutMs);
  if (typeof out !== "string") {
    return out;
  }
  return tool === "glob"
    ? listing(ctx, out, int(args.max, SEARCH_CAPS.files), "no files match")
    : listing(ctx, out, int(args.max, SEARCH_CAPS.lines), "no lines match");
}

/** A byte stream's text, read to its end. */
export async function drain(stream: ReadableStream<Uint8Array>): Promise<string> {
  const chunks: Uint8Array[] = [];
  for await (const c of stream) {
    chunks.push(c);
  }
  const all = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.length;
  }
  return new TextDecoder().decode(all);
}
