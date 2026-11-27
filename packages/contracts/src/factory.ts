/**
 * The construction convention (REQ-DX-131; SD-148; ADR-015; U1 C8). A part is made by
 * `createX(config, deps)`, or `openX(config, deps): Promise<X>` when opening needs I/O. `config` is
 * JSON-compatible data validated against the part's published schema, so the same configuration
 * can come from a document; `deps` holds seams only: objects and functions such as sinks, stores,
 * backends and component instances. A part reads no environment variable, file or global registry
 * to find configuration or collaborators (compositions may offer `fromEnv()` helpers). Clocks, id
 * sources and randomness are injectable, with real defaults. A missing seam or invalid
 * configuration throws `RefusedError` at construction; no permissive default is substituted.
 */
import { type PartId, RefusedError, refusal } from "./errors.js";
import { checkIJson, type JsonSchema } from "./json.js";
import { validator } from "./validator.js";

export interface Clock {
  /** Milliseconds since the Unix epoch. */
  now(): number;
}

export interface IdSource {
  /** A fresh identifier, unique within its use. */
  next(): string;
}

export interface RandomSource {
  /** A number uniformly distributed in [0, 1). */
  next(): number;
}

/** The ambient seams every factory accepts in `deps`. */
export interface AmbientDeps {
  readonly clock?: Clock;
  readonly ids?: IdSource;
  readonly random?: RandomSource;
}

export const systemClock: Clock = { now: () => Date.now() };
export const randomIds: IdSource = { next: () => crypto.randomUUID() };
export const systemRandom: RandomSource = { next: () => Math.random() };

/** The ambient seams of `deps`, with the real defaults where none was injected. */
export const ambient = (deps: AmbientDeps): Required<AmbientDeps> => ({
  clock: deps.clock ?? systemClock,
  ids: deps.ids ?? randomIds,
  random: deps.random ?? systemRandom,
});

/** Refuses `seam_missing` for the first named seam of `deps` that is not an object or function. */
export function requireSeams<D extends object>(
  part: PartId,
  deps: D,
  names: readonly (keyof D & string)[],
): void {
  for (const name of names) {
    const seam: unknown = (deps as Partial<D> | undefined)?.[name];
    if ((typeof seam !== "object" && typeof seam !== "function") || seam === null) {
      throw new RefusedError(
        part,
        refusal("seam_missing", `the ${name} seam is required`, ["deps", name]),
      );
    }
  }
}

/**
 * Returns `config` once it is I-JSON and valid against the part's published schema; otherwise
 * refuses `config_invalid` at the first issue's location. The reason names the rule, never the value.
 */
export function validateConfig<C>(part: PartId, schema: JsonSchema, config: unknown): C {
  const json = checkIJson(config);
  const result = json.ok ? validator(schema)(config) : json;
  if (!result.ok) {
    const [first] = result.error;
    throw new RefusedError(
      part,
      refusal("config_invalid", `the configuration is invalid: ${first?.message ?? "rejected"}`, [
        "config",
        ...(first?.path ?? []),
      ]),
    );
  }
  return config as C;
}

/**
 * The compatibility unit ("major") of this `contracts` package: `0.y` before 1.0, where the minor is
 * the breaking position (ADR-040), and `M` from 1.0 (REQ-DX-108; ADR-016 as read by ADR-052).
 */
export const CONTRACTS_MAJOR = "0.33";

const VERSION = /^(0|[1-9][0-9]*)(?:\.(0|[1-9][0-9]*)(?:\.(0|[1-9][0-9]*))?)?$/;

/** The compatibility unit of a version or unit string (`0.y` below 1.0, `M` from 1.0), or null when it names none. */
const unitOf = (version: unknown): string | null => {
  const m = typeof version === "string" ? VERSION.exec(version) : null;
  if (!m) {
    return null;
  }
  if (m[1] !== "0") {
    return m[1] as string;
  }
  return m[2] === undefined ? null : `0.${m[2]}`;
};

/**
 * Refuses `contracts/version_mismatch` unless `part` was built against this compatibility unit.
 * `builtAgainst` is the `contracts` version or unit the part was compiled against, written into the
 * part as a literal (`"0.9"` or `"0.9.0"`); a bare `0`, or anything that names no unit, refuses,
 * because it cannot tell one breaking 0.x line from another (REQ-DX-108; ADR-052).
 */
export function requireContractsMajor(part: PartId, builtAgainst: string): void {
  if (unitOf(builtAgainst) !== CONTRACTS_MAJOR) {
    throw new RefusedError(
      "contracts",
      refusal(
        "version_mismatch",
        `${part} was built against contracts ${String(builtAgainst)}, and this is contracts ${CONTRACTS_MAJOR}`,
        ["contracts"],
      ),
    );
  }
}
