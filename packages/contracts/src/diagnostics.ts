/**
 * Output channels (REQ-DX-134; SD-152; ADR-019; U1 C11). Parts never write to standard output or
 * error. Facts go to the ledger through the injected sink; diagnostics go to an optional injected
 * `diagnostics` callback; a deprecation warning goes through `process.emitWarning` as a
 * `DeprecationWarning` with its `HENIOCHOS_DEP_<nnnn>` code, once per process.
 */
import { ContractViolation } from "./errors.js";
import type { Diagnostic as GeneratedDiagnostic } from "./generated/types.js";
import { identifierPatterns } from "./identifiers.js";

/** One diagnostic: an error code, the part, a level and a content-free message. Derived from `heniochos/diagnostic@1`. */
export type Diagnostic = GeneratedDiagnostic;

export type DiagnosticsCallback = (diagnostic: Diagnostic) => void;

/** Delivers `diagnostic` to the injected callback, if any. A throwing callback never changes the caller's behaviour. */
export function report(diagnostics: DiagnosticsCallback | undefined, diagnostic: Diagnostic): void {
  try {
    diagnostics?.(diagnostic);
  } catch {
    // An observer's fault is the observer's; the reporting operation continues unchanged.
  }
}

export type DeprecationCode = `HENIOCHOS_DEP_${string}`;

const DEPRECATION_CODE = new RegExp(identifierPatterns.deprecationCode, "u");
const EMITTED = Symbol.for("heniochos.deprecations.emitted");

/**
 * Emits one `DeprecationWarning` with `code` per process, however often it fires and however many
 * copies of this package are loaded (the record is keyed on `globalThis` by `Symbol.for`). Returns
 * true when this call emitted it.
 */
export function emitDeprecation(code: DeprecationCode, message: string): boolean {
  if (!DEPRECATION_CODE.test(code)) {
    throw new ContractViolation(
      "contracts/invalid_deprecation_code",
      "deprecation-code-grammar",
      "a deprecation code follows HENIOCHOS_DEP_<nnnn>",
    );
  }
  const store = globalThis as { [EMITTED]?: Set<string> };
  const emitted = (store[EMITTED] ??= new Set<string>());
  if (emitted.has(code)) {
    return false;
  }
  emitted.add(code);
  globalThis.process?.emitWarning?.(message, { type: "DeprecationWarning", code });
  return true;
}
