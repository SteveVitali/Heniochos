/**
 * The one credential-pattern set and its matching (SD-175; ADR-027): shared by the build secret
 * scan (T4) and every redaction or refusal site (REQ-KRN-213, REQ-RUN-226, REQ-SEC-401, -409,
 * REQ-KRN-514), which their owners implement over these functions. The set is versioned data of
 * public token shapes only. Keyed-fingerprint matching finds a registered secret by its keyed
 * digest, so neither the secret nor an unkeyed hash of it is ever held, and without the key it
 * matches nothing.
 *
 * The fake-credential fixture convention: no committed file holds a credential-shaped string, real
 * or fake. A test that needs one builds it at run time with `fakeCredential(patternId, seed)`, a
 * deterministic value of that pattern's shape filled from the characters of "FAKEfake0123456789".
 */
import { keyedDigest } from "./canonical.js";
import { ContractViolation, type Refusal } from "./errors.js";
import type { ContentDigest, CredentialPatternSet } from "./generated/types.js";
import type { Result } from "./result.js";

const freeze = <T>(v: T): T => {
  if (typeof v === "object" && v !== null) {
    for (const c of Object.values(v)) {
      freeze(c);
    }
  }
  return Object.freeze(v);
};

/** Version 1 of the set (`heniochos/credential-patterns@1`). Each pattern is an ECMAScript source, matched with the `u` flag. */
export const credentialPatterns: CredentialPatternSet = freeze({
  version: 1,
  patterns: [
    {
      id: "anthropic-api-key",
      description: "Anthropic API key",
      pattern: "sk-ant-[A-Za-z0-9_-]{20,}",
    },
    {
      id: "openai-api-key",
      description: "OpenAI project, service-account or admin key",
      pattern: "sk-(?:proj|svcacct|admin)-[A-Za-z0-9_-]{20,}",
    },
    {
      id: "openrouter-api-key",
      description: "OpenRouter API key",
      pattern: "sk-or-v1-[a-f0-9]{32,}",
    },
    {
      id: "github-token",
      description: "GitHub personal, OAuth, user, server or refresh token",
      pattern: "gh[pousr]_[A-Za-z0-9]{36,}",
    },
    {
      id: "github-fine-grained-token",
      description: "GitHub fine-grained personal access token",
      pattern: "github_pat_[A-Za-z0-9_]{60,}",
    },
    {
      id: "aws-access-key-id",
      description: "AWS access key id",
      pattern: "(?:AKIA|ASIA)[0-9A-Z]{16}",
    },
    { id: "google-api-key", description: "Google API key", pattern: "AIza[0-9A-Za-z_-]{35}" },
    {
      id: "slack-token",
      description: "Slack bot, user, app or refresh token",
      pattern: "xox[abposr]-[0-9A-Za-z-]{10,}",
    },
    {
      id: "stripe-secret-key",
      description: "Stripe live secret or restricted key",
      pattern: "(?:sk|rk)_live_[0-9A-Za-z]{24,}",
    },
    { id: "npm-token", description: "npm access token", pattern: "npm_[A-Za-z0-9]{36}" },
    { id: "e2b-api-key", description: "E2B API key", pattern: "e2b_[A-Za-z0-9]{24,}" },
    {
      id: "private-key-block",
      description: "PEM private key header",
      pattern: "-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----",
    },
    {
      id: "authorization-bearer",
      description: "HTTP authorization header carrying a bearer token",
      pattern: "[Aa]uthorization:\\s*Bearer\\s+[A-Za-z0-9._~+/-]{20,}",
    },
    {
      id: "jwt",
      description: "JSON Web Token",
      pattern: "eyJ[A-Za-z0-9_-]{8,}\\.eyJ[A-Za-z0-9_-]{8,}\\.[A-Za-z0-9_-]{8,}",
    },
  ],
});

/** One match: the pattern's id and the UTF-16 span it covers. The matched text is never copied. */
export interface CredentialSpan {
  readonly pattern: string;
  readonly start: number;
  readonly end: number;
}

const compiled = new Map<string, RegExp>();
const compile = (source: string): RegExp => {
  let re = compiled.get(source);
  if (!re) {
    compiled.set(source, (re = new RegExp(source, "gu")));
  }
  return re;
};

/** Every span of `text` that matches a pattern of `set`, in text order. */
export function findCredentials(
  text: string,
  set: CredentialPatternSet = credentialPatterns,
): readonly CredentialSpan[] {
  const out: CredentialSpan[] = [];
  for (const p of set.patterns) {
    for (const m of text.matchAll(compile(p.pattern))) {
      out.push({ pattern: p.id, start: m.index, end: m.index + m[0].length });
    }
  }
  return out.sort((a, b) => a.start - b.start || b.end - a.end);
}

/** The domain-separated keyed fingerprint of a secret value: `keyedDigest(key, { domain, value })`. */
export const FINGERPRINT_DOMAIN = "heniochos/credential-fingerprint@1";
export const credentialFingerprint = (
  key: Uint8Array,
  value: string,
): Result<ContentDigest, Refusal> => keyedDigest(key, { domain: FINGERPRINT_DOMAIN, value });

/** Registered secrets, held only as keyed fingerprints, and the key they were taken under (when the caller has it). */
export interface RegisteredFingerprints {
  readonly key?: Uint8Array | undefined;
  readonly fingerprints: readonly string[];
}

/** The registered fingerprint `value` has under the key, or null: always null without the key. */
export function matchFingerprint(
  value: string,
  registered: RegisteredFingerprints,
): ContentDigest | null {
  if (registered.key === undefined) {
    return null;
  }
  const f = credentialFingerprint(registered.key, value);
  return f.ok && registered.fingerprints.includes(f.value) ? f.value : null;
}

const FILL = "FAKEfake0123456789";

/** A value of `pattern`'s shape for a test fixture, built from the subset of regular expressions the set uses. */
/** How often a sampled atom repeats: a bounded quantifier's minimum, once for `+` or no quantifier, none for `*` and `?`. */
const repeatsOf = (q: RegExpExecArray | null): number => {
  if (!q) {
    return 1;
  }
  if (q[1] !== undefined) {
    return Number(q[1]);
  }
  return q[0] === "+" ? 1 : 0;
};
function shaped(source: string, seed: number): string {
  let i = 0;
  const charClass = (): string[] => {
    const members: string[] = [];
    for (i += 1; source[i] !== "]";) {
      const c = source[i] === "\\" ? source[(i += 1)] : source[i];
      i += 1;
      if (source[i] === "-" && source[i + 1] !== "]") {
        for (
          let k = (c as string).charCodeAt(0);
          k <= (source[i + 1] as string).charCodeAt(0);
          k++
        ) {
          members.push(String.fromCharCode(k));
        }
        i += 2;
      } else {
        members.push(c as string);
      }
    }
    i += 1;
    return members;
  };
  const sequence = (): string => {
    let out = "";
    while (i < source.length && source[i] !== ")" && source[i] !== "|") {
      let atom: (n: number) => string;
      if (source[i] === "[") {
        const members = charClass();
        const pool = [...FILL].filter((c) => members.includes(c));
        const chars = pool.length > 0 ? pool : [members[0] as string];
        atom = (n) =>
          Array.from({ length: n }, (_, k) => chars[(k + seed) % chars.length]).join("");
      } else if (source[i] === "(") {
        i += source.startsWith("(?:", i) ? 3 : 1;
        const first = sequence();
        while (source[i] === "|") {
          i += 1;
          sequence();
        }
        i += 1;
        atom = (n) => first.repeat(n);
      } else {
        const escaped = source[i] === "\\";
        const c = escaped ? source[i + 1] : source[i];
        i += escaped ? 2 : 1;
        atom = (n) => (escaped && c === "s" ? " " : (c as string)).repeat(n);
      }
      const q = /^(?:\{(\d+)(?:,\d*)?\}|[+*?])/u.exec(source.slice(i));
      i += q ? q[0].length : 0;
      out += atom(repeatsOf(q));
    }
    return out;
  };
  return sequence();
}

/** A deterministic fake credential of pattern `id`'s shape (the fixture convention above). Throws `ContractViolation` for an unknown id. */
export function fakeCredential(
  id: string,
  seed = 0,
  set: CredentialPatternSet = credentialPatterns,
): string {
  const p = set.patterns.find((x) => x.id === id);
  if (!p || !Number.isSafeInteger(seed) || seed < 0) {
    throw new ContractViolation(
      "contracts/unknown_credential_pattern",
      "fake-credential-of-a-known-pattern",
      "a fake credential names a pattern of the set and a non-negative integer seed",
    );
  }
  return shaped(p.pattern, seed);
}
