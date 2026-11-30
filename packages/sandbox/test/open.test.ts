// T94c (coordinator ruling 2 for T94c's worker; D-T48-3's start clause; ADR-301): `SandboxHandle.open`
// opens a placement with no command. It takes the lazy handle's one opening: a fresh handle creates
// the placement, records its reference before setup and runs setup; an attached one resumes. It
// answers the recorded reference, so a composition can key the workspace materialisation on it before
// the placement's first command, and a later command reuses the same placement.
import {
  type Sandbox,
  type SandboxAdmission,
  type SandboxHandle,
  createSandbox,
} from "@heniochos/sandbox";
import { describe, expect, it } from "vitest";
import {
  CLOCK,
  FENCE,
  PLATFORM,
  RUN,
  type FakeProviderOptions,
  execRequest,
  fakeProvider,
  profile,
  recorder,
} from "./fakes.js";

const ECHO = { kind: "argv", argv: ["echo", "hello"] } as const;

async function placed(options: FakeProviderOptions = {}, rec = recorder()) {
  const backend = fakeProvider(options);
  const sandbox: Sandbox = createSandbox(
    { run: RUN },
    { record: rec.record, macos: backend, platform: () => PLATFORM, clock: CLOCK },
  );
  const admission = (await sandbox.admit(profile())) as SandboxAdmission;
  const handle = sandbox.handle(admission, { fence: FENCE }) as SandboxHandle;
  return { backend, sandbox, admission, handle, rec };
}
const references = (rec: ReturnType<typeof recorder>) =>
  rec.facts.filter((f) => f.kind === "reference");

describe("SandboxHandle.open (D-T48-3's start clause)", () => {
  it("answers the recorded reference with no command run, recording it once", async () => {
    const { backend, handle, rec } = await placed();
    const ref = await handle.open();
    expect(backend.calls).toEqual(["probe", "create", "setup"]);
    expect(backend.spawns()).toBe(0);
    expect(ref).toEqual(handle.reference());
    expect(references(rec)).toEqual([{ kind: "reference", reference: ref }]);
    expect(await handle.open()).toEqual(ref);
    expect(references(rec)).toHaveLength(1);
  });

  it("shares the one opening with the first command: one create and one setup", async () => {
    const { backend, handle, rec } = await placed();
    const [ref, ran] = await Promise.all([handle.open(), handle.exec(ECHO, execRequest())]);
    expect(ran.kind).toBe("completed");
    const again = await handle.exec(ECHO, execRequest());
    expect(again.kind).toBe("completed");
    expect(backend.calls).toEqual(["probe", "create", "setup", "exec", "exec"]);
    expect(references(rec)).toEqual([{ kind: "reference", reference: ref }]);
  });

  it("resumes an attached reference, with no create", async () => {
    const first = await placed();
    const ref = await first.handle.open();
    const attached = first.sandbox.attach(
      ref as NonNullable<ReturnType<SandboxHandle["reference"]>>,
      first.admission,
    ) as SandboxHandle;
    expect(await attached.open()).toEqual(ref);
    expect(first.backend.calls).toEqual(["probe", "create", "setup", "resume"]);
  });

  it("refuses handle_closed on a closed handle, opening nothing", async () => {
    const { backend, handle } = await placed();
    await handle.close();
    expect(await handle.open()).toMatchObject({ kind: "refused", code: "handle_closed" });
    expect(backend.calls).toEqual(["probe"]);
  });

  it("passes a create refusal through, with no record and no setup", async () => {
    const create = { kind: "refused", code: "backend_unreachable", reason: "no helper" } as const;
    const { backend, handle, rec } = await placed({ create });
    expect(await handle.open()).toMatchObject({ code: "backend_unreachable" });
    expect(backend.calls).toEqual(["probe", "create"]);
    expect(references(rec)).toEqual([]);
  });

  it("refuses not_recorded when the reference cannot be recorded, with no setup", async () => {
    const { backend, handle } = await placed({}, recorder({ failOn: "reference" }));
    expect(await handle.open()).toMatchObject({ kind: "refused", code: "not_recorded" });
    expect(backend.calls).toEqual(["probe", "create"]);
  });
});
