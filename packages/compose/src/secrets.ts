/**
 * The compile-time credential refusal (SD-201; ADR-126; REQ-KRN-213, REQ-KRN-228 as A-21 amends it,
 * REQ-SEC-401's credential-pattern half; K7 §5.3). A plan carries secrets only as reference names: the
 * names in `bindings.secrets` and any `secretRef` a component's knob holds. A string anywhere in a
 * code-built plan, member names included, that matches T3's credential-pattern set (SD-175) is a
 * value, and compiling refuses it before anything is digested, stored or recorded. A credential check
 * the host plugs in runs on the same strings and can refuse them too: T60 adds the keyed-fingerprint
 * half through it, and builds no second pattern set. A function, symbol or other non-data value
 * anywhere in the plan is refused as code. An issue names the place and the rule, never the value.
 */
import { type Issue, findCredentials } from "@heniochos/contracts";
import { type Path, issue } from "./issues.js";

/** A credential check the host plugs in (T60's keyed fingerprints): true when `value` is a registered secret. */
export interface CredentialCheck {
  /** Named in the issue's message: the check's id, never the value. */
  readonly id: string;
  matches(value: string): boolean;
}

/**
 * Issues for every credential value and every code value in `data`, walked whole: each string and
 * member name is matched against the credential-pattern set and then against each of `checks`.
 */
export function credentialIssues(
  data: unknown,
  checks: readonly CredentialCheck[] = [],
  at: Path = [],
): Issue[] {
  const out: Issue[] = [];
  const seen = new WeakSet<object>();
  /** The pattern or check `s` matches, named, or null. */
  const matched = (s: string): string | null => {
    const span = findCredentials(s)[0];
    if (span !== undefined) {
      return `pattern ${span.pattern}`;
    }
    const hit = checks.find((c) => c.matches(s));
    return hit === undefined ? null : `check ${hit.id}`;
  };
  const text = (s: string, path: Path, what: string): boolean => {
    const m = matched(s);
    if (m !== null) {
      out.push(
        issue(
          "credential_value",
          path,
          `a plan holds secrets only as reference names: ${what} matches the credential ${m}`,
        ),
      );
    }
    return m !== null;
  };
  const visit = (v: unknown, path: Path): void => {
    if (typeof v === "string") {
      return void text(v, path, "a value");
    }
    if (v === null || typeof v === "boolean" || typeof v === "number" || v === undefined) {
      return;
    }
    if (typeof v !== "object") {
      return void out.push(
        issue(
          "plan_not_data",
          path,
          "a plan is data: it holds no function, symbol or other code value",
        ),
      );
    }
    if (seen.has(v)) {
      return;
    }
    seen.add(v);
    if (Array.isArray(v)) {
      return v.forEach((x, i) => visit(x, [...path, i]));
    }
    // A member name that matches is reported at its object, never in a path, and not descended into.
    for (const [key, x] of Object.entries(v)) {
      if (!text(key, path, "a member name")) {
        visit(x, [...path, key]);
      }
    }
  };
  visit(data, at);
  return out;
}
