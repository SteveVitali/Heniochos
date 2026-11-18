/**
 * `Result` carries an expected failure as a value where an operation has no outcome type of its
 * own (REQ-DX-126, U1 C4). `Issue` is one located problem found by validation or a check; its
 * message names the rule that failed, never the value that failed it (REQ-DX-127).
 */
export type Result<T, E> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E };

export interface Issue {
  /** A stable snake_case code for the rule that failed. */
  readonly code: string;
  /** Where in the checked value the rule failed: property names and array indexes. */
  readonly path: readonly (string | number)[];
  /** A content-free description of the rule. */
  readonly message: string;
}

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });

export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });
