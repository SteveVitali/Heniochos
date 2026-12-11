/**
 * The headless client's input (SD-167; REQ-DX-317; U2 §5.1). One command line and at most one bounded
 * input, a UTF-8 prompt or one `heniochos/cli-request@1` request, read from stdin (`-`) or from the
 * embedder's reader for a path, never from a terminal. The same command line and bytes give the same
 * invocation (the start's operation id minted once when none is named), or the same typed refusal,
 * before any engine call; a switch's value is checked before any input is read.
 * - **The bound.** The input is read to EOF up to 1 MiB and refused past it without reading on; a
 *   larger input names a content reference instead.
 * - **The refusals,** with the engine protocol's registered codes: an unknown verb
 *   `engine/method_not_found`; a C1 verb or `approvals: "external"` `engine/feature_unavailable`; a
 *   conflicting, missing or unknown switch, an unknown field or a value outside its domain
 *   `engine/invalid_params`; invalid UTF-8 or malformed JSON `engine/parse`; another request revision
 *   `engine/protocol_unsupported`; an input over the bound `engine/payload_too_large`.
 * - **No authority from input.** A request names a definition tag, the input, an operation id, the
 *   verified definition's test argv, the content mode and the approvals mode. It has no grant, scope
 *   or policy member, and the prompt reaches the engine only as the start's task text.
 */
import { contracts } from "@heniochos/sdk";
import { FLOWS, flowUnavailable } from "./call-map.js";

/** The request's schema id (U2 §5.1). */
export const CLI_REQUEST_SCHEMA = "heniochos/cli-request@1";
/** The most bytes one request or prompt holds before admission (U2 §5.1). */
export const INPUT_LIMIT_BYTES = 1_048_576;

/** Machine stdout's framing: one final JSON object, or framed JSON lines. */
export type CliFormat = "json" | "jsonl";
/** One headless start (U2 §5.1's `HeadlessRequest`, C0's members). */
export interface HeadlessRequest {
  readonly schema: typeof CLI_REQUEST_SCHEMA;
  /** The tag of the `start` leaf's definition. */
  readonly definition: string;
  readonly input: { readonly text: string } | { readonly content: contracts.ContentRef };
  /** The start's idempotency key: a retry after ambiguity resends it. */
  readonly operationId: string;
  /** The verified definition's test argv, as data. */
  readonly test?: { readonly argv: readonly string[] };
  readonly content: "references" | "plaintext";
  readonly approvals: "deny" | "external";
}
/**
 * One command line, read: what it asks and how its output is framed. `run` and `run wait` may bound
 * their observation with `--wait-ms` (T96b; ADR-377), never their run's execution.
 */
export type HeadlessInvocation = { readonly format: CliFormat; readonly deltas: boolean } & (
  | { readonly verb: "run"; readonly request: HeadlessRequest; readonly waitMs?: number }
  | { readonly verb: "wait"; readonly run: string; readonly waitMs?: number }
  | { readonly verb: "inspect"; readonly run: string }
);
/** Where the one input comes from: stdin for `-`, or the embedder's reader for a path. */
export interface HeadlessInput {
  readonly stdin?: AsyncIterable<Uint8Array>;
  open?(path: string): AsyncIterable<Uint8Array>;
  /** Mints a start's operation id when the command line names none; a random one by default. */
  mint?(): string;
}
type Read = contracts.Result<HeadlessInvocation, contracts.Refusal>;

const ID = "^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$";
const object = (required: string[], properties: Record<string, unknown>) => ({
  type: "object",
  additionalProperties: false,
  required,
  properties,
});
const CONTENT_REF = object(
  ["origin", "erasureScope", "epoch", "digest", "digestDomain", "byteLength"],
  {
    origin: { type: "object" },
    erasureScope: { type: "string", minLength: 1 },
    epoch: { type: "integer", minimum: 0 },
    digest: { type: "string", pattern: "^hmac-sha256:[0-9a-f]{64}$" },
    digestDomain: { const: "keyed-content@1" },
    byteLength: { type: "integer", minimum: 0 },
  },
);
const REQUEST = object(["schema", "definition", "input", "operationId"], {
  schema: { const: CLI_REQUEST_SCHEMA },
  definition: { type: "string", pattern: ID },
  input: {
    oneOf: [
      object(["text"], { text: { type: "string", minLength: 1 } }),
      object(["content"], { content: CONTENT_REF }),
    ],
  },
  operationId: { type: "string", pattern: ID },
  test: object(["argv"], {
    argv: { type: "array", minItems: 1, maxItems: 64, items: { type: "string", minLength: 1 } },
  }),
  content: { enum: ["references", "plaintext"] },
  approvals: { enum: ["deny", "external"] },
});
/** Switches that take a value, and the one that takes none. */
const VALUED = new Set([
  "--definition",
  "--prompt-file",
  "--request-file",
  "--format",
  "--content",
  "--operation-id",
  "--test-arg",
  "--wait-ms",
]);
const DELTAS = "--deltas";
const WAIT = "--wait-ms";
const mint = () => `op-${crypto.randomUUID()}`;
/** The switches a request file holds itself, which conflict with it on the command line. */
const IN_REQUEST = ["--definition", "--content", "--operation-id", "--test-arg"];

type Path = readonly (string | number)[];
const refused = (code: string, reason: string, path: Path): Read =>
  contracts.err(contracts.refusal(code, reason, [...path]));
const invalid = (reason: string, path: Path) => refused("engine/invalid_params", reason, path);

/** The framing `argv` asks for, read before anything else so a refusal is framed as asked. */
export function formatOf(argv: readonly string[]): CliFormat {
  const at = argv.lastIndexOf("--format");
  return at >= 0 && argv[at + 1] === "jsonl" ? "jsonl" : "json";
}

/** Each switch's values, in order, and the positional words; or the first unknown switch. */
function switchesOf(argv: readonly string[], from: number) {
  const values = new Map<string, string[]>();
  const words: string[] = [];
  for (let n = from; n < argv.length; n += 1) {
    const word = argv[n] as string;
    if (word === DELTAS) {
      values.set(word, [...(values.get(word) ?? []), ""]);
    } else if (VALUED.has(word) && n + 1 < argv.length) {
      values.set(word, [...(values.get(word) ?? []), argv[(n += 1)] as string]);
    } else if (word.startsWith("-")) {
      return { unknown: n, values, words };
    } else {
      words.push(word);
    }
  }
  return { unknown: undefined, values, words };
}

/** The input's bytes, read to EOF within the bound, from stdin or the embedder's reader. */
async function bytesOf(
  source: string,
  input: HeadlessInput,
  at: string,
): Promise<contracts.Result<Uint8Array, contracts.Refusal>> {
  const stream = source === "-" ? input.stdin : input.open?.(source);
  if (stream === undefined) {
    const reason = "the client has no reader for this input; give it on stdin as -";
    return contracts.err(contracts.refusal("engine/invalid_params", reason, [at]));
  }
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of stream) {
    size += chunk.byteLength;
    if (size > INPUT_LIMIT_BYTES) {
      const reason = "the input is over 1 MiB; name a content reference instead";
      return contracts.err(contracts.refusal("engine/payload_too_large", reason, [at]));
    }
    parts.push(chunk);
  }
  const bytes = new Uint8Array(size);
  parts.reduce((offset, part) => (bytes.set(part, offset), offset + part.byteLength), 0);
  return contracts.ok(bytes);
}
/** `bytes` as UTF-8 text, or `engine/parse` for an invalid sequence. */
function textOf(bytes: Uint8Array, at: string): contracts.Result<string, contracts.Refusal> {
  try {
    return contracts.ok(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    return contracts.err(contracts.refusal("engine/parse", "the input is not UTF-8", [at]));
  }
}
/** A request file's request: decoded, its revision checked, then checked against the schema. */
async function requestOf(text: string): Promise<Read | HeadlessRequest> {
  const value: unknown = await new Response(text).json().catch(() => undefined);
  if (value === undefined) {
    return refused("engine/parse", "the request is not JSON", ["--request-file"]);
  }
  const schema = (value as { readonly schema?: unknown } | null)?.schema;
  if (typeof schema === "string" && schema !== CLI_REQUEST_SCHEMA) {
    const reason = `this client reads ${CLI_REQUEST_SCHEMA} only`;
    return refused("engine/protocol_unsupported", reason, ["schema"]);
  }
  const checked = contracts.check(REQUEST, value, { maxDepth: 16 });
  if (!checked.ok) {
    const issue = checked.error.kind === "invalid" ? checked.error.issues[0] : undefined;
    return invalid("the request is not a cli-request@1 request", issue?.path ?? []);
  }
  const r = value as Partial<HeadlessRequest>;
  return { content: "references", approvals: "deny", ...r } as HeadlessRequest;
}

/** `run`'s request: from a request file, or from a prompt and the switches, checked before it is read. */
async function runOf(
  values: Map<string, string[]>,
  input: HeadlessInput,
): Promise<Read | HeadlessRequest> {
  const prompt = values.get("--prompt-file")?.[0];
  const file = values.get("--request-file")?.[0];
  if ((prompt === undefined) === (file === undefined)) {
    return invalid("give exactly one of --prompt-file and --request-file", ["argv"]);
  }
  const conflict = file === undefined ? undefined : IN_REQUEST.find((s) => values.has(s));
  if (conflict !== undefined) {
    return invalid("a request file holds this switch's value itself", [conflict]);
  }
  const argv = values.get("--test-arg");
  const request = {
    schema: CLI_REQUEST_SCHEMA,
    definition: values.get("--definition")?.[0],
    input: { text: "-" },
    operationId: values.get("--operation-id")?.[0] ?? (input.mint ?? mint)(),
    ...(argv ? { test: { argv } } : {}),
    content: values.get("--content")?.[0] ?? "references",
    approvals: "deny",
  };
  const checked = file === undefined ? contracts.check(REQUEST, request) : contracts.ok(request);
  if (!checked.ok) {
    const issue = checked.error.kind === "invalid" ? checked.error.issues[0] : undefined;
    return invalid("a switch's value is outside its domain", issue?.path ?? []);
  }
  const at = file === undefined ? "--prompt-file" : "--request-file";
  const bytes = await bytesOf(file ?? (prompt as string), input, at);
  const text = bytes.ok ? textOf(bytes.value, at) : bytes;
  if (!text.ok) {
    return text;
  }
  return file === undefined
    ? ({ ...request, input: { text: text.value } } as HeadlessRequest)
    : requestOf(text.value);
}

/**
 * Reads one command line, and its one input from `input` when it names one: the invocation, or the
 * typed refusal of the first fault, in the order the command line gives them.
 */
export async function readInvocation(argv: readonly string[], input: HeadlessInput): Promise<Read> {
  const [verb, sub] = argv;
  const later = FLOWS.find((e) => e.flow === verb && e.capability !== undefined);
  if (later !== undefined) {
    return contracts.err(flowUnavailable(later));
  }
  if (verb !== "run") {
    return refused("engine/method_not_found", "this client serves run only", ["argv", 0]);
  }
  const named = sub === "wait" || sub === "inspect";
  const { unknown, values, words } = switchesOf(argv, named ? 2 : 1);
  if (unknown !== undefined) {
    return invalid("an unknown switch, or a switch with no value", ["argv", unknown]);
  }
  const repeated = [...values].find(([s, v]) => v.length > 1 && s !== "--test-arg");
  if (repeated !== undefined) {
    return invalid("a switch is given twice", [repeated[0]]);
  }
  const format = values.get("--format")?.[0] ?? "json";
  if (format !== "json" && format !== "jsonl") {
    return invalid("--format is json or jsonl", ["--format"]);
  }
  const deltas = values.has(DELTAS);
  const wait = values.get(WAIT)?.[0];
  const waitMs = Number(wait);
  if (wait !== undefined && !(/^[1-9][0-9]*$/u.test(wait) && Number.isSafeInteger(waitMs))) {
    return invalid("--wait-ms is a positive integer of milliseconds", [WAIT]);
  }
  const waiting = wait === undefined ? {} : { waitMs };
  if (named) {
    const [run, ...extra] = words;
    const allowed = ["--format", DELTAS, ...(sub === "wait" ? [WAIT] : [])];
    const other = [...values.keys()].find((s) => !allowed.includes(s));
    if (
      run === undefined ||
      extra.length > 0 ||
      other !== undefined ||
      !new RegExp(ID, "u").test(run)
    ) {
      return invalid(`run ${sub} takes one run id and only ${allowed.join(", ")}`, ["argv"]);
    }
    return contracts.ok(
      sub === "wait"
        ? { verb: sub, format, deltas, run, ...waiting }
        : { verb: sub, format, deltas, run },
    );
  }
  if (words.length > 0) {
    return invalid("run takes no positional word", ["argv"]);
  }
  const request = await runOf(values, input);
  if ("ok" in request) {
    return request;
  }
  if (request.approvals === "external") {
    const reason = "external approvals need an eligible mediator, which C0 does not serve";
    return refused("engine/feature_unavailable", reason, ["approvals"]);
  }
  return contracts.ok({ verb: "run", format, deltas, request, ...waiting });
}
