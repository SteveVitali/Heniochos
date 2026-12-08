import "./no-network.js";
// T94n.6a AC4 (deliverable 4; ADR-356; REQ-RUN-220, REQ-RUN-208; D-T53-3): the byte scan of a composed
// run over the real SQLite store with `kek-file` custody, in the instruction world, with a bound
// `AGENTS.md` rendered into two requests, a command's output and a reply each holding a canary. None of
// the canaries is in any store file, record or blob; every captured content slot the case reads is
// keyed; each pass finds its control; and each pass emptied fails the report. Fake credentials only;
// every root is temporary; no real sandbox-exec.
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { KEY, ofKind, runScripted } from "./composed-support.js";
import { isRequestDecision, payloadOf } from "./request-check-support.js";
import {
  CLEAN,
  SHELL_DESCRIPTION,
  type ScanCut,
  canaryForms,
  kekOf,
  scanWorld,
} from "./scan-support.js";
import { talk, world } from "./views-support.js";

const DIR = "t94n6a-scan-dir-omega";
const GUIDANCE = "t94n6a scan fixture guidance kappa";
const OUTPUT = "t94n6a scan output canary sigma";
const REPLY = "t94n6a scan reply canary tau";
const PRINCIPAL = "principal-t94n6a-scan";
const PROGRAM = "/fixture/bin/t94n6a-scan";
const keyed = (ref: unknown) =>
  (ref as { digest?: string } | undefined)?.digest?.startsWith("hmac-sha256:") === true;
/** Each ref under `value`, by the shape `effects`' `inspect` serves: a digest and a byte length. */
const refsIn = (value: unknown): unknown[] =>
  typeof value !== "object" || value === null
    ? []
    : "digest" in value && "byteLength" in value
      ? [value]
      : Object.values(value).flatMap(refsIn);

/** The scanned world: one run whose bound `AGENTS.md`, command output and reply each hold a canary. */
async function scanned(label: string) {
  const k = await world(label);
  mkdirSync(`${k.w.root}/workspace/${DIR}`, { recursive: true });
  writeFileSync(`${k.w.root}/workspace/${DIR}/AGENTS.md`, `${GUIDANCE}\n`);
  const r = await runScripted(
    k,
    95,
    [[{ tool: "shell", id: "toolu_1", input: { argv: [PROGRAM] } }], [{ text: REPLY }]],
    {
      backend: { programs: { [PROGRAM]: talk(1, OUTPUT) as never } },
      host: { programs: [PROGRAM] },
      edit: (q, d) => [{ ...q, spec: { ...q.spec, principal: PRINCIPAL as never } }, d],
    },
  );
  const canaries = canaryForms({
    text: [
      GUIDANCE,
      DIR,
      OUTPUT,
      REPLY,
      KEY,
      ...k.bodies.map((b) => createHash("sha256").update(b).digest("hex")),
    ],
    keys: kekOf(k.w.home),
  });
  const scan = (cut?: ScanCut) =>
    scanWorld(k.w.home, canaries, { principal: PRINCIPAL, description: SHELL_DESCRIPTION }, cut);
  return { k, r, scan };
}

describe("the byte scan of a composed store (AC4)", () => {
  it("finds no canary in any store file, record or blob, each pass finding its control, and every content slot keyed", async () => {
    const { k, r, scan } = await scanned("scan");
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const events = r.events ?? [];
    const store = k.c.store();
    const text = async (ref: unknown) => {
      const c = store.ok ? await store.value.ledger.reader.content(ref as never) : undefined;
      return c?.state === "ok" ? new TextDecoder().decode(c.bytes) : "";
    };
    // Each text canary was captured: the guidance rendered into two requests, the output sent in the
    // next, and the reply read back from its call's stored response.
    const bodies = k.bodies.map((b) => new TextDecoder().decode(b));
    expect(bodies.filter((b) => b.includes(GUIDANCE)).length).toBeGreaterThanOrEqual(2);
    expect(bodies.some((b) => b.includes(OUTPUT))).toBe(true);
    const completed = ofKind(events, "model.call.completed");
    const responses = await Promise.all(
      completed.map((e) => text((e.payload as { response: unknown }).response)),
    );
    expect(responses.some((t) => t.includes(REPLY))).toBe(true);
    const report = scan();
    expect(report).toMatchObject(CLEAN);
    expect(report.files).toEqual(
      expect.arrayContaining(["ledger:database:ledger.db", "ledger:database:keys.db"]),
    );
    // The keyed slots: each instruction record's content, revision 2's request, each flow fact's body,
    // each content-class chunk of each stored assembly, and each model-request decision's digest.
    const instruction = events
      .filter((e) => e.kind.startsWith("instruction."))
      .flatMap((e) => refsIn(e.payload));
    expect([instruction.length > 0, kekOf(k.w.home).length]).toEqual([true, 1]);
    const requested = ofKind(events, "model.call.requested");
    const facts = ofKind(events, "flow.context.bound");
    const decided = events.filter(isRequestDecision);
    expect([facts.length, decided.length]).toEqual([requested.length, requested.length]);
    const chunks = (
      await Promise.all(
        requested.map(async (e) => {
          const assembly = await text((e.payload as { assembly: unknown }).assembly);
          const artifact = JSON.parse(assembly || "{}") as {
            segments?: { class: string; chunk: string }[];
          };
          return (artifact.segments ?? [])
            .filter((s) => s.class === "content")
            .map((s) => ({ digest: s.chunk }));
        }),
      )
    ).flat();
    expect(chunks.length).toBeGreaterThan(0);
    const slots = [
      ...instruction,
      ...requested.map((e) => (e.payload as { request: unknown }).request),
      ...facts.map((e) => (e.payload as { derived: { content: unknown } }).derived.content),
      ...chunks,
      ...decided.map((e) => payloadOf(e).request),
    ];
    expect(slots.filter((s) => !keyed(s))).toEqual([]);
  });

  it("fails the report with each pass emptied (AC4's four mutants)", async () => {
    const { scan } = await scanned("scan-mutants");
    expect([scan("no-files"), scan("no-keys"), scan("no-records"), scan("no-blobs")]).toMatchObject(
      [
        { found: [], vacuous: ["files"], missed: ["files:principal", "keys:no-escrow"] },
        { found: [], vacuous: [], missed: ["keys:no-escrow"] },
        { found: [], vacuous: ["records"], missed: ["records:principal"] },
        { found: [], vacuous: ["blobs"], missed: ["blobs:description"] },
      ],
    );
  });
});
