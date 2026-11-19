/**
 * The error family (REQ-DX-126, REQ-DX-127; SD-146, SD-147; ADR-013, ADR-014). Expected failures
 * are values of an operation's outcome type, or a `Result`. Only three cases throw: a constructor
 * refusing its configuration or a missing seam (`RefusedError`), a caller breaking a documented
 * precondition (`ContractViolation`), and an infrastructure fault in an operation that has no
 * outcome type. Every thrown error is a `HeniochosError`. Its message and JSON form carry no
 * captured content (prompts, tool arguments or outputs, command lines, file contents), so error
 * text is safe to log; captured content travels by reference, never inside an error.
 */
import type {
  HeniochosErrorJson as GeneratedErrorJson,
  Refusal as GeneratedRefusal,
} from "./generated/types.js";
import { identifierPatterns } from "./identifiers.js";
import type { Result } from "./result.js";

/** A part id: a `package-graph.csv` part (kebab-case), or an `_`-prefixed third-party id. */
export type PartId = string;
/** `<part>/<code>` (REQ-DX-132). */
export type ErrorCode = `${PartId}/${string}`;

/** A typed construction refusal (K7's shape): a snake_case code, a content-free reason, and where. Derived from `heniochos/refusal@1`. */
export type Refusal = GeneratedRefusal;

export const refusal = (
  code: string,
  reason: string,
  path?: readonly (string | number)[],
): Refusal =>
  path === undefined
    ? { kind: "refused", code, reason }
    : { kind: "refused", code, reason, path: [...path] };

/** A cause outside this family keeps only its error type name: its message may hold captured content. */
export interface ForeignCauseJson {
  readonly name: string;
}

/** The JSON form of a `HeniochosError`, derived from `heniochos/error@1`: a nested cause is another error's form, or a foreign cause's type name. */
export type HeniochosErrorJson = GeneratedErrorJson;

export interface HeniochosErrorOptions {
  readonly retryable?: boolean;
  readonly cause?: unknown;
}

const BRAND = Symbol.for("heniochos.error");
const INSPECT = Symbol.for("nodejs.util.inspect.custom");
const ERROR_CODE = new RegExp(identifierPatterns.errorCode, "u");
const TYPE_NAME = /^[A-Za-z_$][A-Za-z0-9_$]{0,63}$/u;

/** An error's type name when it is a plain identifier, else `Error`; never an error's message. */
const typeName = (x: unknown): string => {
  const name: unknown = x instanceof Error ? x.name : undefined;
  return typeof name === "string" && TYPE_NAME.test(name) ? name : "Error";
};

export class HeniochosError extends Error {
  static {
    Object.defineProperty(this.prototype, "name", {
      value: "HeniochosError",
      writable: true,
      configurable: true,
    });
    Object.defineProperty(this.prototype, BRAND, { value: true });
    // Console and util.inspect render the stack, the code and the cause's type, never the cause's text.
    Object.defineProperty(this.prototype, INSPECT, {
      value(this: HeniochosError): string {
        const cause =
          this.cause === undefined
            ? ""
            : `\n  cause: ${HeniochosError.is(this.cause) ? this.cause.code : typeName(this.cause)}`;
        return `${this.stack ?? `${this.name}: ${this.message}`}\n  code: ${this.code}${cause}`;
      },
    });
  }

  readonly code: ErrorCode;
  readonly part: PartId;
  readonly retryable: boolean;
  declare readonly cause?: unknown;

  constructor(code: ErrorCode, message: string, options: HeniochosErrorOptions = {}) {
    super(message, "cause" in options ? { cause: options.cause } : undefined);
    if (!ERROR_CODE.test(code)) {
      throw new ContractViolation(
        "contracts/invalid_error_code",
        "error-code-grammar",
        "an error code follows <part>/<code>",
      );
    }
    this.code = code;
    this.part = code.slice(0, code.indexOf("/"));
    this.retryable = options.retryable === true;
  }

  /** True for an error of this family from any copy of this package (the `Symbol.for` brand). */
  static is(x: unknown): x is HeniochosError {
    return typeof x === "object" && x !== null && (x as Record<symbol, unknown>)[BRAND] === true;
  }

  toJSON(): HeniochosErrorJson {
    return toJson(this, new Set());
  }

  /** Rebuilds an error from its JSON form; `toJSON()` of the result equals the input. */
  static fromJSON(json: HeniochosErrorJson): HeniochosError {
    const cause = json.cause ? { cause: causeFromJson(json.cause) } : {};
    if (json.name === "RefusedError" && json.refusal) {
      return new RefusedError(json.part, json.refusal, cause);
    }
    const options = { retryable: json.retryable === true, ...cause };
    if (json.name === "ContractViolation" && typeof json.rule === "string") {
      return new ContractViolation(json.code, json.rule, json.message, options);
    }
    return new HeniochosError(json.code, json.message, options);
  }
}

function toJson(e: HeniochosError, seen: Set<unknown>): HeniochosErrorJson {
  seen.add(e);
  const extra =
    e instanceof RefusedError
      ? { refusal: e.refusal }
      : e instanceof ContractViolation
        ? { rule: e.rule }
        : {};
  const c = e.cause;
  const cause =
    c === undefined || seen.has(c)
      ? {}
      : { cause: HeniochosError.is(c) ? toJson(c, seen) : { name: typeName(c) } };
  return {
    name: e.name,
    code: e.code,
    part: e.part,
    message: e.message,
    retryable: e.retryable,
    ...extra,
    ...cause,
  };
}

function causeFromJson(json: HeniochosErrorJson | ForeignCauseJson): unknown {
  if ("code" in json) {
    return HeniochosError.fromJSON(json);
  }
  const foreign = new Error();
  foreign.name = typeof json.name === "string" && TYPE_NAME.test(json.name) ? json.name : "Error";
  return foreign;
}

/** A construction refusal: invalid configuration or a missing seam (REQ-DX-131), never retryable. */
export class RefusedError extends HeniochosError {
  static {
    Object.defineProperty(this.prototype, "name", {
      value: "RefusedError",
      writable: true,
      configurable: true,
    });
  }

  readonly refusal: Refusal;

  constructor(part: PartId, r: Refusal, options: Pick<HeniochosErrorOptions, "cause"> = {}) {
    super(`${part}/${r.code}`, r.reason, { ...options, retryable: false });
    this.refusal = refusal(r.code, r.reason, r.path);
  }
}

/** A caller broke a documented precondition; `rule` names it. */
export class ContractViolation extends HeniochosError {
  static {
    Object.defineProperty(this.prototype, "name", {
      value: "ContractViolation",
      writable: true,
      configurable: true,
    });
  }

  readonly rule: string;

  constructor(code: ErrorCode, rule: string, message: string, options: HeniochosErrorOptions = {}) {
    super(code, message, options);
    this.rule = rule;
  }
}

/** The value of an ok result; a refusal throws `RefusedError` as `part`. For scripts and examples. */
export function unwrap<T>(r: Result<T, Refusal>, part: PartId = "contracts"): T {
  if (r.ok) {
    return r.value;
  }
  throw new RefusedError(part, r.error);
}
