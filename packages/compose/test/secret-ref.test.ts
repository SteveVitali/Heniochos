// T60 AC2 (REQ-SEC-401; SD-201) through T27's compile-time hook, with no compose→egress edge. The keyed
// fingerprint check runs through `toPlan()`'s `credentialChecks` as a stand-in of the exact shape egress's
// `fingerprintCheck(registered)` returns, `{ id: FINGERPRINT_DOMAIN, matches }` over T3's `matchFingerprint`
// (egress's suite holds the real one to that shape). A spy shows that T27's credential-pattern refusal,
// `credentialIssues`, is what runs, with the check beside the pattern set. A census finds no second
// credential-pattern refusal: the secret broker never calls T3's matching. And the plan schema holds secrets
// only by the reference-name grammar `heniochos/secret-ref@1` uses.
import { readFileSync, readdirSync } from "node:fs";
import {
  FINGERPRINT_DOMAIN,
  credentialFingerprint,
  fakeCredential,
  matchFingerprint,
  unwrap,
} from "@heniochos/contracts";
import { SECRET_NAME_PATTERN } from "@heniochos/contracts/compute";
import { describe, expect, it, vi } from "vitest";
import { toPlan } from "../src/index.js";
import * as secrets from "../src/secrets.js";
import {
  REGISTERED_SECRET,
  fingerprintPlan,
  leakedPlan,
  secretRefPlan,
} from "./fixtures/knobs.fixture.js";
import { BINDINGS, FIVE_KINDS, plan } from "./fixtures/plans.fixture.js";

vi.mock("../src/secrets.js", { spy: true });
/** A patterned test-only key, never a real one. */
const KEY = new Uint8Array(32).fill(9);
const registered = {
  key: KEY,
  fingerprints: [unwrap(credentialFingerprint(KEY, REGISTERED_SECRET), "compose")],
};
const check = Object.freeze({
  id: FINGERPRINT_DOMAIN,
  matches: (value: string) => matchFingerprint(value, registered) !== null,
});
const codes = (r: ReturnType<typeof toPlan>) =>
  r.ok ? [] : r.error.map((i) => `${i.code}: ${i.message}`);
const schema = (n: string) =>
  JSON.parse(
    readFileSync(new URL(`../../contracts/schemas/${n}.1.json`, import.meta.url), "utf8"),
  ) as {
    properties: Record<
      string,
      { properties: Record<string, { items: { pattern: string } }> } & { pattern: string }
    >;
  };

describe("the keyed-fingerprint half of the compile-time refusal (AC2)", () => {
  it("refuses a registered secret's value through toPlan's hook, beside T27's pattern refusal, which a spy shows running", () => {
    vi.mocked(secrets.credentialIssues).mockClear();
    expect(toPlan(fingerprintPlan()).ok).toBe(true);
    const refused = codes(toPlan(fingerprintPlan(), { credentialChecks: [check] }));
    expect(refused).toEqual([
      `credential_value: a plan holds secrets only as reference names: a value matches the credential check ${FINGERPRINT_DOMAIN}`,
    ]);
    const leaked = codes(toPlan(leakedPlan()));
    expect(
      leaked.length > 0 &&
        leaked.every(
          (c) => c.startsWith("credential_value") && c.includes("pattern anthropic-api-key"),
        ),
    ).toBe(true);
    expect(
      vi.mocked(secrets.credentialIssues).mock.calls.map((call) => call[1]?.length ?? 0),
    ).toEqual([0, 1, 0]);
    expect(refused.join().includes(REGISTERED_SECRET)).toBe(false);
  });
  it("finds no second credential-pattern refusal: the secret broker never calls T3's matching, and credential_value has one producer", () => {
    const src = (pkg: string) =>
      readdirSync(new URL(`../../${pkg}/src/`, import.meta.url))
        .filter((f) => f.endsWith(".ts"))
        .map(
          (f) =>
            [f, readFileSync(new URL(`../../${pkg}/src/${f}`, import.meta.url), "utf8")] as const,
        );
    expect(
      src("egress")
        .filter(([, t]) => /findCredentials|credentialPatterns/u.test(t))
        .map(([f]) => f),
    ).toEqual([]);
    const parts = readdirSync(new URL("../../", import.meta.url)).filter(
      (p) =>
        p !== "contracts" && readdirSync(new URL(`../../${p}/`, import.meta.url)).includes("src"),
    );
    expect(
      parts
        .flatMap((p) =>
          src(p)
            .filter(([, t]) => /(["'`])credential_value\1/u.test(t))
            .map(([f]) => `${p}/${f}`),
        )
        .sort(),
    ).toEqual(["compose/issues.ts", "compose/secrets.ts"]);
  });
  it("holds plans to SecretRef names: the plan schema's secrets are the reference-name grammar, and a value there is refused at compile", () => {
    expect(schema("plan").properties["bindings"]!.properties["secrets"]!.items.pattern).toBe(
      SECRET_NAME_PATTERN,
    );
    expect(
      (schema("secret-ref").properties["name"] as unknown as { pattern: string }).pattern,
    ).toBe(SECRET_NAME_PATTERN);
    expect(toPlan(secretRefPlan()).ok).toBe(true);
    // An AWS access key id fits the name grammar, so the compile-time refusal, not the schema, keeps it out.
    expect(new RegExp(SECRET_NAME_PATTERN, "u").test(fakeCredential("aws-access-key-id", 4))).toBe(
      true,
    );
    const valued = codes(
      toPlan(
        plan(FIVE_KINDS, {
          bindings: { ...BINDINGS, secrets: [fakeCredential("aws-access-key-id", 4)] },
        }),
      ),
    );
    expect(valued.length > 0 && valued.every((c) => c.startsWith("credential_value"))).toBe(true);
  });
});
