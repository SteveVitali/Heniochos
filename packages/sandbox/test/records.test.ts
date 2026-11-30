// T94c (deliverable 6; D-T46-7; ADR-301): the core's admission and reference records. Each draft
// validates against its committed body schema, its schema ref is that file's id and digest, and a
// probe whose facts pass the body's bound is refused `bounds_exceeded`, never cut.
import { readFileSync } from "node:fs";
import { type JsonSchema, digest, normalizeSchema, unwrap, validator } from "@heniochos/contracts";
import {
  SANDBOX_RECORD_SCHEMAS,
  type Sandbox,
  type SandboxAdmission,
  type SandboxHandle,
  type SandboxSessionRef,
  createSandbox,
  probeRecordedDraft,
  placementCreatedDraft,
} from "@heniochos/sandbox";
import { describe, expect, it } from "vitest";
import { CLOCK, FENCE, PLATFORM, RUN, fakeProvider, profile, recorder } from "./fakes.js";

const committed = (file: string) =>
  JSON.parse(
    readFileSync(new URL(`../../contracts/schemas/${file}`, import.meta.url), "utf8"),
  ) as JsonSchema;
const check = (file: string) =>
  ((n) => (n.ok ? validator(n.value) : () => ({ ok: false })))(normalizeSchema(committed(file)));
async function admitted(facts?: Record<string, string>) {
  const sandbox: Sandbox = createSandbox(
    { run: RUN },
    {
      record: recorder().record,
      macos: fakeProvider(facts ? { report: (r) => ({ ...r, facts }) } : {}),
      platform: () => PLATFORM,
      clock: CLOCK,
    },
  );
  return { sandbox, admission: (await sandbox.admit(profile())) as SandboxAdmission };
}

describe("the core's two run records (D-T46-7)", () => {
  it("names each committed schema by its id and its file's digest", () => {
    for (const [kind, file] of [
      ["sandbox.probe.recorded", "sandbox-probe-recorded.1.json"],
      ["sandbox.session.created", "sandbox-session-created.1.json"],
    ] as const) {
      expect(SANDBOX_RECORD_SCHEMAS[kind]).toEqual({
        id: committed(file).$id,
        digest: unwrap(digest(committed(file)), "sandbox"),
      });
    }
  });

  it("drafts an admission as sandbox.probe.recorded and a reference as sandbox.session.created, each valid", async () => {
    const { sandbox, admission } = await admitted();
    const probe = probeRecordedDraft(admission);
    expect(probe.ok && probe.value).toMatchObject({
      kind: "sandbox.probe.recorded",
      payload: {
        placement: admission.placement,
        admission: admission.digest,
        enforcement: "full",
        level: "full",
        facts: { fixture: "probe" },
      },
    });
    expect(probe.ok && check("sandbox-probe-recorded.1.json")(probe.value.payload).ok).toBe(true);
    const handle = sandbox.handle(admission, { fence: FENCE }) as SandboxHandle;
    const ref = (await handle.open()) as SandboxSessionRef;
    const session = placementCreatedDraft(ref, admission);
    expect(session).toMatchObject({
      kind: "sandbox.session.created",
      payload: { provider: ref.provider, placement: ref.placement, fence: FENCE },
    });
    expect(check("sandbox-session-created.1.json")(session.payload).ok).toBe(true);
  });

  it("refuses a probe whose facts pass the body's bound as bounds_exceeded, naming the fact", async () => {
    const long = await admitted({ note: "x".repeat(257) });
    expect(probeRecordedDraft(long.admission)).toMatchObject({
      ok: false,
      error: { code: "bounds_exceeded", path: ["admission", "probe", "facts", "note"] },
    });
    const many = await admitted(
      Object.fromEntries([...Array(17).keys()].map((i) => [`f${i}`, ""])),
    );
    expect(probeRecordedDraft(many.admission)).toMatchObject({
      error: { code: "bounds_exceeded" },
    });
  });
});
