/**
 * `Result` carries an expected failure as a value where an operation has no outcome type of its
 * own (REQ-DX-126, U1 C4). `Issue` is one located problem found by validation or a check; its
 * message names the rule that failed, never the value that failed it (REQ-DX-127).
 */
import type { Issue as GeneratedIssue } from "./generated/types.js";

export type Result<T, E> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E };

/** One located problem: a stable snake_case code, where it failed, and a content-free description. Derived from `heniochos/issue@1`. */
export type Issue = GeneratedIssue;

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });

export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });
