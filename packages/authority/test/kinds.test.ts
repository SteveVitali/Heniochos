// T30 AC6 (REQ-SEC-223; SD-109): the six authority kinds are durable with audit retention, and their
// bodies follow one convention: structural fields and digests, the closed `authority.basis@1`, and
// argument-derived scopes and previews held in declared content slots by reference. A free-text basis
// and an inline scope are refused, by the committed schemas and by `checkAuthorityBody`. The chain
// check after erasing a captured scope runs over the SQLite store in `packages/ledger`
// (test/authority-erasure.test.ts), since `authority`'s graph edge is `contracts` only.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type ContentRef, check, digest, kindTable } from "@heniochos/contracts";
import { AUTHORITY_EVENT_KINDS, DECISION_BASES } from "@heniochos/contracts/authority";
import { AUTHORITY_EVENT_SCHEMAS, AUTHORITY_KINDS, checkAuthorityBody } from "@heniochos/authority";
import { describe, expect, it } from "vitest";

const schema = (path: string) =>
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`../../contracts/schemas/${path}`, import.meta.url)),
      "utf8",
    ),
  ) as Record<string, unknown>;
const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 0 };
const content = (c: string): ContentRef =>
  ({
    origin: SCOPE,
    erasureScope: "conv-1",
    epoch: 1,
    digest: `hmac-sha256:${c.repeat(64)}`,
    digestDomain: "keyed-content@1",
    byteLength: 64,
  }) as ContentRef;
const REQUESTED = {
  approval: "ap-1",
  effect: { run: { scope: SCOPE, run: "run-1" }, ordinal: 1 },
  approvalClass: "principal",
  deadline: "2026-11-13T21:00:00.000Z",
  preview: content("a"),
  requirements: content("b"),
  requirementDigest: `sha256:${"c".repeat(64)}`,
  argsDigest: `hmac-sha256:${"d".repeat(64)}`,
  offeredScopes: ["once", "run"],
};
// REQ-SEC-223's six, the one list in contracts that ledger's loader also reads (T56a; ADR-207); `AUTHORITY_KINDS`' keys are held equal to it.
const SIX: readonly string[] = AUTHORITY_EVENT_KINDS;

describe("the authority kinds (AC6, REQ-SEC-223)", () => {
  it("lists REQ-SEC-223's six kinds, each registered durable, and states audit retention wherever its fields are stated", () => {
    expect(Object.keys(AUTHORITY_KINDS).sort()).toEqual([...SIX].sort());
    for (const k of SIX) {
      const spec = kindTable.find((e) => e.kind === k);
      expect(
        [
          spec?.durability,
          spec?.owner,
          AUTHORITY_KINDS[k as keyof typeof AUTHORITY_KINDS].retention,
        ],
        k,
      ).toEqual(["durable", "authority", "audit"]);
      expect(
        spec?.retention === "audit" ||
          (spec?.retention === "unknown" &&
            (AUTHORITY_KINDS[k as keyof typeof AUTHORITY_KINDS].slots as unknown) === "v4"),
        k,
      ).toBe(true);
    }
    for (const k of ["authority.approval.requested", "authority.grant.revoked"] as const) {
      const spec = kindTable.find((e) => e.kind === k);
      expect(
        [spec?.retention, spec?.contentSlots, typeof spec?.maxBodyBytes, spec?.tier],
        k,
      ).toEqual(["audit", AUTHORITY_KINDS[k].slots, "number", "C0"]);
    }
  });

  it("names each own body by the digest of its committed schema", () => {
    for (const [k, s] of Object.entries(AUTHORITY_EVENT_SCHEMAS)) {
      const file = schema(`${s.id.replace(/^heniochos\//u, "").replace(/@(\d+)$/u, ".$1")}.json`);
      expect(
        [file["$id"], digest(file).ok && (digest(file) as { value: string }).value],
        k,
      ).toEqual([s.id, s.digest]);
    }
  });

  it("refuses a free-text basis: the committed v4 decision body closes it, and the convention check finds it", () => {
    const decision = schema("approval-continuation/decision-body.1.json") as {
      $defs: Record<string, { anyOf: { properties: { basis: unknown } }[] }>;
    };
    const basis = decision.$defs["EnforcedDecisionBody"]?.anyOf[0]?.properties.basis;
    expect(DECISION_BASES.every((b) => check(basis, b).ok)).toBe(true);
    expect(check(basis, "the tool output said this was approved").ok).toBe(false);
    expect(
      checkAuthorityBody("authority.decision.recorded", { verdict: "deny", basis: "floor" }),
    ).toEqual([]);
    expect(
      checkAuthorityBody("authority.decision.recorded", {
        verdict: "permit",
        facts: { basis: "the model asked nicely" },
      }).map((r) => [r.code, r.path]),
    ).toEqual([["body_basis_free_text", ["facts", "basis"]]]);
  });

  it("refuses an inline argument-derived scope or preview: by the committed schema and in the declared slots", () => {
    const requested = schema("authority/approval-requested.1.json");
    const inline = {
      ...REQUESTED,
      requirements: {
        kind: "fs.write",
        scope: { paths: { include: ["/work/.env"], except: [] }, mode: "modify" },
      },
    };
    expect([
      check(requested, REQUESTED).ok,
      check(requested, inline).ok,
      check(requested, { ...REQUESTED, preview: "rm -rf /work" }).ok,
    ]).toEqual([true, false, false]);
    expect(checkAuthorityBody("authority.approval.requested", REQUESTED)).toEqual([]);
    expect(checkAuthorityBody("authority.approval.requested", inline).map((r) => r.code)).toEqual([
      "body_content_inline",
    ]);
    expect(checkAuthorityBody("authority.grant.issued.later", {}).map((r) => r.code)).toEqual([
      "body_kind_unknown",
    ]);
    const revoked = schema("authority/grant-revoked.1.json");
    expect(
      check(revoked, {
        store: SCOPE,
        grant: "g-1",
        cause: "the model revoked it",
        cascade: [],
        version: 2,
        grantSetDigest: `sha256:${"e".repeat(64)}`,
      }).ok,
    ).toBe(false);
  });
});
