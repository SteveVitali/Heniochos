// T94f deliverable 1 (ADR-306; REQ-RUN-400, REQ-RUN-401, REQ-SEC-200): `admit` records the run's grant
// set inline in revision 2 of `authority.grants.bound`, under its C0 cap, and `reopenAuthority`
// rebuilds the run's `RunAuthority` from that record and its later revocations alone: the recorded ids,
// the digest equal to the record's, nothing appended and no policy resolved again. A run recorded
// before the revision is refused `schema_version_unsupported`.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { check } from "@heniochos/contracts";
import { ADMISSION_SCHEMAS } from "@heniochos/authority";
// From the source module, so `tableOf` reads the same table registry the reopen writes.
import {
  GRANTS_BOUND_MAX_BYTES,
  type RecordedAuthority,
  type RunAdmission,
  type RunAuthority,
  createAuthority,
  reopenAuthority,
  tableOf,
} from "../src/admit.js";
import { describe, expect, it } from "vitest";
import {
  EXEC,
  FACTS,
  G,
  STORE,
  config,
  fakeBackend,
  headerSeam,
  ids,
} from "./admission-support.js";

const file = JSON.parse(
  readFileSync(
    fileURLToPath(
      new URL(
        "../../contracts/schemas/approval-continuation/grants-bound-body-v4.2.json",
        import.meta.url,
      ),
    ),
    "utf8",
  ),
) as Record<string, unknown>;
const authorityOver = (grants: readonly object[], seam = headerSeam()) => {
  const a = createAuthority(config(grants), {
    store: STORE,
    ids: ids(),
    header: seam.header,
    append: seam.append,
  });
  if (!a.ok) {
    throw new Error(a.error.code);
  }
  return a.value;
};
const admission = (): RunAdmission =>
  ({ runId: "run-1", facts: FACTS, placements: [EXEC], backend: fakeBackend() }) as RunAdmission;
async function admitted(grants: readonly object[] = [G.read, G.write, G.exec]) {
  const seam = headerSeam();
  const run = await authorityOver(grants, seam).admit(admission());
  if (!run.ok) {
    throw new Error(run.error.refusal.code);
  }
  const [entry] = seam.log;
  return { seam, run: run.value, entry: entry as { schema: { id: string }; payload: object } };
}
const recordOf = (
  run: RunAuthority,
  entry: { schema: { id: string }; payload: object },
  extra: Partial<RecordedAuthority> = {},
): RecordedAuthority => ({
  runId: "run-1",
  bound: {
    ref: run.bound,
    schema: entry.schema,
    payload: JSON.parse(JSON.stringify(entry.payload)),
  },
  placements: [EXEC],
  backend: fakeBackend(),
  ...extra,
});
const grantIds = (r: RunAuthority) =>
  r
    .view()
    .grants()
    .map((g) => g.id.id);

describe("the grant set on the record (AC1)", () => {
  it("records revision 2 with the set inline, valid against its committed schema and under the C0 cap", async () => {
    const { run, entry } = await admitted();
    expect(entry.schema).toEqual(ADMISSION_SCHEMAS["authority.grants.bound"]);
    expect(entry.schema.id).toBe("heniochos/approval-continuation/grants-bound-body-v4@2");
    expect(check(file, entry.payload).ok).toBe(true);
    const set = (entry.payload as { set: { grants: { id: { id: string } }[] } }).set;
    expect(set.grants.map((g) => g.id.id)).toEqual(grantIds(run));
    expect(JSON.stringify(entry.payload).length).toBeLessThan(GRANTS_BOUND_MAX_BYTES);
  });

  it("refuses a set past the cap bounds_exceeded at admission, recording nothing", async () => {
    const seam = headerSeam();
    const many = Array.from({ length: 128 }, (_, i) => ({
      ...G.read,
      scope: {
        paths: {
          include: [`/fixture/data/${"d".repeat(200)}-${i}/**`],
          except: [`/fixture/data/${"d".repeat(200)}-${i}/private/**`],
        },
      },
    }));
    const run = await authorityOver(many, seam).admit(admission());
    expect(run.ok ? "admitted" : run.error.refusal.code).toBe("bounds_exceeded");
    expect(seam.log).toHaveLength(0);
  });
});

describe("reopenAuthority (AC1)", () => {
  it("reopens the set with the recorded ids and the record's digest, appending nothing, and registers its table", async () => {
    const { seam, run, entry } = await admitted();
    const reopened = await reopenAuthority(authorityOver([G.read]), recordOf(run, entry));
    expect(reopened.ok).toBe(true);
    if (!reopened.ok) {
      return;
    }
    expect(reopened.value.view().digest).toBe(
      (entry.payload as { grantSetDigest: string }).grantSetDigest,
    );
    expect(reopened.value.view().digest).toBe(run.view().digest);
    expect(grantIds(reopened.value)).toEqual(grantIds(run));
    expect(reopened.value.view().forbids()).toEqual(run.view().forbids());
    expect(reopened.value.bound).toEqual(run.bound);
    expect(reopened.value.compile().profileDigest).toBe(run.compile().profileDigest);
    expect(tableOf(reopened.value)).toBeDefined();
    expect([seam.log.length, seam.appended.length]).toEqual([1, 0]);
  });

  it("reads no policy again: a host whose policy changed since the start reopens the recorded set unchanged", async () => {
    const { run, entry } = await admitted([G.read, G.write]);
    const seam = headerSeam();
    // The changed host grants only exec; a reopen that resolved policy again would hold exec alone.
    const reopened = await reopenAuthority(authorityOver([G.exec], seam), recordOf(run, entry));
    expect(reopened.ok && reopened.value.view().digest).toBe(run.view().digest);
    expect(
      reopened.ok &&
        reopened.value
          .view()
          .grants()
          .map((g) => g.kind),
    ).toEqual(["fs.read", "fs.write"]);
    expect([seam.log.length, seam.appended.length]).toEqual([0, 0]);
  });

  it("keeps a grant revoked before the stop revoked, at the revocation's version and digest", async () => {
    const { seam, run, entry } = await admitted();
    const gone = grantIds(run)[0] as string;
    const revoked = await run.revoke(gone, "operator");
    expect(revoked.ok).toBe(true);
    const body = (seam.appended[0] as { payload: { grantSetDigest: string } }).payload;
    const reopened = await reopenAuthority(
      authorityOver([]),
      recordOf(run, entry, { revoked: [body as never] }),
    );
    expect(reopened.ok).toBe(true);
    if (!reopened.ok) {
      return;
    }
    expect(grantIds(reopened.value)).not.toContain(gone);
    expect(reopened.value.view()).toMatchObject({ version: 2, digest: body.grantSetDigest });
    expect(reopened.value.view().digest).toBe(run.view().digest);
  });

  it("refuses a pre-revision run schema_version_unsupported, a body without its set body_invalid and a moved digest digest_mismatch", async () => {
    const { run, entry } = await admitted();
    const code = async (r: RecordedAuthority) => {
      const out = await reopenAuthority(authorityOver([]), r);
      return out.ok ? "reopened" : out.error.refusal.code;
    };
    const v1 = { id: "heniochos/approval-continuation/grants-bound-body-v4@1" };
    expect(
      await code({ ...recordOf(run, entry), bound: { ...recordOf(run, entry).bound, schema: v1 } }),
    ).toBe("schema_version_unsupported");
    const { set: _set, ...bare } = entry.payload as { set: unknown };
    expect(
      await code({
        ...recordOf(run, entry),
        bound: { ...recordOf(run, entry).bound, payload: bare },
      }),
    ).toBe("body_invalid");
    const moved = { ...entry.payload, grantSetDigest: `sha256:${"0".repeat(64)}` };
    expect(
      await code({
        ...recordOf(run, entry),
        bound: { ...recordOf(run, entry).bound, payload: moved },
      }),
    ).toBe("digest_mismatch");
    const foreign = { admit: async () => Promise.reject(new Error("unused")) };
    const out = await reopenAuthority(foreign as never, recordOf(run, entry));
    expect(out.ok ? "reopened" : out.error.refusal.code).toBe("config_invalid");
  });
});
