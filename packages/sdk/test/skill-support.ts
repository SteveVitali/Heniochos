// Shared fixtures for T94k.2's skills cases (ADR-322), over T94c's composed-run world and T94h's engine. A
// skill is installed under the installation's extensions directory inside the test's temporary root, and
// admitted through the principal's configured admission on the store's authority stream. The world's
// instruction files reader is the guarded `filesUnder`, watched, so a case reads every root, listing and
// file the run touched. Fake credentials only; no network; every root is temporary.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { ContentRef, EventEnvelope } from "@heniochos/contracts";
import { ok, unwrap } from "@heniochos/contracts";
import type { LocalIdentity } from "@heniochos/authority";
import { defaultLayout } from "@heniochos/deployment";
import type { InstructionFiles } from "@heniochos/instructions";
import type { ComposedRunRequest, LiveClient } from "@heniochos/sdk";
import { extensionsRoot, runTrust } from "../src/defaults/run-trust.js";
import type { Composed, HostOptions } from "./composed-support.js";
import { type EngineWorld, engineWorld } from "./engine-support.js";
import { type World, filesUnder, world } from "./live-support.js";
import { H } from "./support.js";

export type Configured = NonNullable<ComposedRunRequest["trust"]>["admissions"][number];
export const PRINCIPAL = "principal-1";
export const BODY = "t94k.2 fixture skill body: format before committing";
export const NOTES = "t94k.2 fixture resource notes";
export const OUTSIDE = "t94k.2 fixture text outside every skill tree";
export const SELECTION = { selection: [{ namespace: "local", path: "fmt" }] } as const;
/** A valid `SKILL.md` for `name`. */
export const skillFile = (name: string, body = BODY) =>
  `---\nname: ${name}\ndescription: Formats the ${name} fixture's code.\n---\n${body}\n`;
/** The installation's extensions directory under `w`. */
export const extensionsOf = (w: Pick<World, "home">) =>
  extensionsRoot(unwrap(defaultLayout({ platform: "darwin", home: w.home }), "test"));

/** Installs skill `name` with `files` (default a valid `SKILL.md` and `notes.md`), and answers its configured admission. */
export function installSkill(
  w: Pick<World, "home">,
  name: string,
  files: Record<string, string> = { "SKILL.md": skillFile(name), "notes.md": NOTES },
): Configured {
  const root = `${extensionsOf(w)}/${name}`;
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(`${root}/${path}`), { recursive: true });
    writeFileSync(`${root}/${path}`, text);
  }
  writeFileSync(`${extensionsOf(w)}/outside.txt`, OUTSIDE);
  return {
    extension: { kind: "skill", source: { form: "path", value: name } },
    decision: {
      placement: "sandboxed-exec",
      admissionScope: { level: "user" },
      capabilitySummary: H("c"),
      evidence: { schema: { id: "heniochos/evidence-bundle@1", digest: H("a") }, digest: H("b") },
      policy: {
        schema: { id: "heniochos/trust-policy/extension@1", digest: H("a") },
        digest: H("f"),
      },
      decider: { principal: PRINCIPAL, approvalClass: "principal" },
    } as Configured["decision"],
  };
}
/** Admits `configured` on the principal's authority stream, as a fresh start's trust step does. */
export async function admitSkills(k: Composed, configured: readonly Configured[]): Promise<void> {
  const store = k.c.store();
  if (!store.ok) {
    throw new Error(store.error.code);
  }
  const files = k.w.host.instructionFiles();
  const done = await runTrust({
    ledger: store.value.ledger,
    principal: PRINCIPAL,
    conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4c99",
    files,
    resolver: k.w.host.extensions(extensionsOf(k.w)),
    admissions: configured,
  });
  if (!done.ok) {
    throw new Error(done.error.code);
  }
}

/** A world whose instruction files reader is the guarded `filesUnder`, recording each path it is asked for. */
export function watched(label: string): { readonly w: World; readonly touched: string[] } {
  const touched: string[] = [];
  const held: { files?: InstructionFiles } = {};
  const at = () => held.files as InstructionFiles;
  const w = world(label, {
    instructionFiles: () => ({
      root: (path) => (touched.push(path), at().root(path)),
      list: (root, dir) => (touched.push([root, ...dir].join("/")), at().list(root, dir)),
      read: (root, path, identity) => (
        touched.push([root, ...path].join("/")),
        at().read(root, path, identity)
      ),
    }),
  });
  held.files = filesUnder(w.root);
  return { w, touched };
}

/** A principal input invoking `skill` with auth session `session`, by its id only. */
export const invocation = (skill: string, session: string) => ({
  parts: [
    {
      kind: "text",
      text: JSON.stringify({ type: "heniochos/skill-invocation@1", skill, session }),
    },
  ],
});
/** An engine over a watched world, its next run selecting `fmt` (of `files`), with a sender's session and another principal's. */
export async function skillEngine(
  label: string,
  files?: Record<string, string>,
  more: {
    readonly host?: (w: World) => HostOptions;
    readonly definitions?: NonNullable<Parameters<typeof engineWorld>[1]>["definitions"];
  } = {},
) {
  const { w, touched } = watched(label);
  let other: unknown;
  const identity = (base: LocalIdentity): LocalIdentity => {
    const opened = base.openAuthSession();
    other = opened.ok ? opened.value : undefined;
    // The host's identity answers this one session as another principal's: C0 has one owner.
    const authorize: LocalIdentity["authorize"] = (credential, call) => {
      const asked = base.authorize(credential, call);
      return asked.ok && credential === other
        ? ok({
            ...asked.value,
            subject: { ...asked.value.subject, principal: "principal-2" as never },
          })
        : asked;
    };
    return { ...base, authorize } as LocalIdentity;
  };
  const e = await engineWorld(label, {
    w,
    identity,
    ...(more.host ? { host: more.host(w) } : {}),
    ...(more.definitions ? { definitions: more.definitions } : {}),
  });
  await admitSkills(e.k, [installSkill(w, "fmt", files)]);
  e.request = { skills: SELECTION };
  const sender = e.identity.openAuthSession();
  const client = sender.ok ? e.engine().connect(sender.value) : undefined;
  const others = e.engine().connect(other);
  if (!sender.ok || !client?.ok || !others.ok) {
    throw new Error("no session");
  }
  // The engine holds a session's credential once it authorized one of its calls.
  await e.call("runs/list", {}, others.value);
  return {
    e,
    w,
    touched,
    sender: { session: sender.value.session as string, client: client.value },
    other: (other as { session: string }).session,
  };
}
/** Sends `input` to `run` from `client` as a steer, under operation `id`. */
export const send = (e: EngineWorld, client: LiveClient, run: object, id: string, input: object) =>
  e.call("runs/send", { operationId: id, run, input, whenBusy: "steer" }, client);
/** Runs `steps[n]` as the run's `n`th model request reaches the transport, before it is answered. */
export function stepped(k: Composed, steps: Record<number, () => Promise<void> | void>): void {
  let n = 0;
  k.before = async () => {
    n += 1;
    await steps[n]?.();
  };
}
/** The text of `ref` in `k`'s store. */
export async function textOf(k: Composed, ref: ContentRef): Promise<string | undefined> {
  const store = k.c.store();
  const read = store.ok ? await store.value.ledger.reader.content(ref) : undefined;
  return read?.state === "ok" ? new TextDecoder().decode(read.bytes) : read?.state;
}
/** The `context.message.appended` records of `purpose`. */
export const appended = (events: readonly EventEnvelope[], purpose: string) =>
  events.filter(
    (e) =>
      e.kind === "context.message.appended" &&
      (e.payload as { purpose?: string }).purpose === purpose,
  );
