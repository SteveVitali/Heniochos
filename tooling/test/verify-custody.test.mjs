// T89a AC3 (deliverable 4; REQ-KRN-629; ADR-286): verification content custody over the built SQLite
// store and the real keystore. Keys come from keystore's `kek-file` provider with in-process custody,
// in a per-test temporary directory that is deleted; no key byte is printed and no OS keychain is
// touched. A validation's output holds a marker. verify's test command, declaring the run's erasure
// scope as its custody scope, captures it through the subject run writer's content, and the real
// effect gate's settle commits it (verify-run.mjs). Then it reads back through the scope's port, the
// byte scan finds no marker in the store's files, a port current on another scope and a read with no
// port are refused, T70's release lets plaintext leave only under a `plaintext: true` decision
// recorded before any byte is decrypted, and after T83's erasure the content reads `erased`.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import {
  H,
  SCOPE,
  configOf,
  contracts,
  ledgers,
  sqlite,
  subjectRun,
  testCommand,
} from "./verify-run.mjs";

const dist = (path) => import(join(REPO_ROOT, "packages", path));
const { createKeystore, erasureAppliedBody } = await dist("keystore/dist/index.js");
const { bootstrapLocalIdentity, createContentRelease } = await dist("authority/dist/index.js");

const MARKER = "MARKER-T89A-verification-output";
const utf8 = (s) => new TextEncoder().encode(s);
const decode = (b) => new TextDecoder().decode(b);
/** A stand-in placement of the validator, emulating a sandbox: its one command prints the marker and the suite's receipt. */
const placement = () => {
  const text = `${MARKER}\n${JSON.stringify({ executed: 3, failed: 0 })}\n`;
  const stream = (t) => new ReadableStream({ start: (c) => (t && c.enqueue(utf8(t)), c.close()) });
  return {
    placement: "placement-validator",
    capabilities: { isolation: "emulated" },
    exec: async () => ({
      kind: "completed",
      completion: { exit: { kind: "code", code: 0 }, ms: 5 },
      stdout: stream(text),
      stderr: stream(""),
    }),
  };
};
const SESSION = {
  subject: { deployment: SCOPE.deployment, tenant: SCOPE.tenant, principal: "p-1" },
  session: "as-1",
  kind: "human",
  generation: 1,
  ceiling: ["data.erase", "content.export"],
};
/** The custody roots' backup exclusion, as an observed fact (synthetic evidence). */
const ROOTS = {
  observed: true,
  evidence: [
    {
      stream: {
        kind: "control",
        ref: { scope: SCOPE, partition: "p-1", domain: "custody", stream: "c-1" },
      },
      seq: 1,
      hash: H("9"),
    },
  ],
};

let dir;
const closers = [];
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "t89a-custody-"));
});
afterEach(async () => {
  for (const close of closers.splice(0)) {
    await close();
  }
  rmSync(dir, { recursive: true, force: true });
});
/** A real keystore port over the test's own keys directory. */
const portOf = () => {
  const port = createKeystore({ dir: join(dir, "keys"), custodyDir: join(dir, "custody") });
  closers.push(() => port.close());
  return port;
};
/** The SQLite store, the writer's port, the subject run, and one validation of the marker's output. */
async function validated() {
  const path = join(dir, "run.db");
  const store = sqlite.openSqliteStore({ scope: SCOPE, path });
  closers.push(() => store.close());
  const port = portOf();
  const subject = await subjectRun(store, port);
  const scope = subject.writer.content.scope;
  const config = configOf(["/opt/fixture/bin/run-tests", "--all"], "/workspace", {
    custody: scope,
  });
  const result = await testCommand(subject, config, placement()).validate();
  const settled = (await subject.events()).find(
    (e) => e.kind === "effects.effect.settled" && e.payload.outcome.tool === "verify.test-command",
  );
  return { path, store, port, subject, scope, result, output: settled?.payload.outcome.result };
}

describe("verification content custody over the SQLite store and the real keystore (T89 AC4, moved)", () => {
  it("keeps the output keyed in its declared scope from its first write: it reads back through the scope's port, and the byte scan finds no plaintext", async () => {
    const v = await validated();
    expect(v.result.verdict.status, JSON.stringify(v.result.verdict)).toBe("demonstrated");
    expect(await v.subject.ledger.reader.erasureScope(v.subject.run)).toEqual(v.scope);
    for (const ref of [v.output.content, v.output.label]) {
      expect(ref.digestDomain).toBe("keyed-content@1");
      expect(ref.digest.startsWith("hmac-sha256:")).toBe(true);
      expect([ref.origin, ref.erasureScope]).toEqual([v.scope.scope, v.scope.erasureScope]);
    }
    const read = await v.subject.ledger.reader.content(v.output.content);
    expect(read.state).toBe("ok");
    expect(decode(read.bytes).includes(MARKER)).toBe(true);
    const files = sqlite.storeFiles(v.path);
    expect(files.map((f) => f.kind)).toContain("database");
    const scan = sqlite.scanStoreFiles(files, [utf8(MARKER)]);
    expect([scan.findings, scan.truncated]).toEqual([[], false]);
  }, 60_000);

  it("refuses a read without current scoped access: another scope's port scope_not_current, and no port keystore_unavailable", async () => {
    const v = await validated();
    const other = portOf();
    const elsewhere = { scope: SCOPE, erasureScope: "conversation:another-scope" };
    expect((await other.seal(elsewhere, v.output.content.epoch, utf8("other scope"))).kind).toBe(
      "sealed",
    );
    const foreign = await ledgers.readContent(v.store, other, v.output.content);
    expect([foreign.state, foreign.refusal?.code]).toEqual(["unavailable", "scope_not_current"]);
    const portless = await ledgers.readContent(v.store, undefined, v.output.content);
    expect([portless.state, portless.refusal?.code]).toEqual([
      "unavailable",
      "keystore_unavailable",
    ]);
    const own = await ledgers.readContent(v.store, v.port, v.output.content);
    expect(own.state).toBe("ok");
  }, 60_000);

  it("lets plaintext leave only under an explicit plaintext decision, recorded before any byte is decrypted, and reads erased after T83's erasure", async () => {
    const v = await validated();
    const order = [];
    const identity = bootstrapLocalIdentity(
      {
        channel: "in-process",
        installation: H("1"),
        operator: "operator-1",
        ids: (() => {
          let n = 0;
          return () => `fixture-${(n += 1)}`;
        })(),
      },
      {
        stores: [{ store: SCOPE.store, storeEpoch: SCOPE.storeEpoch }],
        reader: () => ({ run: async () => undefined, receipt: async () => undefined }),
      },
    );
    expect(identity.ok, JSON.stringify(identity.error ?? null)).toBe(true);
    const stream = {
      kind: "control",
      ref: {
        scope: SCOPE,
        partition: identity.value.owner.principal,
        domain: "authority",
        stream: "content-disclosure",
      },
    };
    const journal = ledgers.scopeJournal(v.subject.ledger, {
      producers: [{ part: "authority" }],
      conversation: "content-disclosure",
    });
    const delivered = [];
    const release = createContentRelease({
      identity: identity.value,
      journal: {
        ...journal,
        commit: (groups, options) => (order.push("record"), journal.commit(groups, options)),
      },
      stream,
      generations: { current: () => ({ ...v.subject.subject.generation }), epoch: (r) => r.epoch },
      // The store's read through the scope's port: the only path to plaintext.
      decrypt: async (ref) => {
        order.push("decrypt");
        const r = await ledgers.readContent(v.store, v.port, ref);
        return r.state === "ok"
          ? contracts.ok(r.bytes)
          : contracts.err(contracts.refusal("content_unreadable", r.state));
      },
      deliver: async (_recipient, chunk) => void delivered.push(decode(chunk)),
      clock: { now: () => Date.parse("2026-11-20T00:00:00.000Z") },
    });
    const session = identity.value.openAuthSession();
    expect(session.ok).toBe(true);
    const request = (plaintext) => ({
      operation: "content.export",
      selection: [{ ref: v.output.content, mediaType: "text/plain" }],
      recipient: { id: "rcpt-1", route: "route-1", accepts: ["text/plain"] },
      purpose: "verification_review",
      limits: { bytes: 4096, items: 1, chunks: 4 },
      expiresAt: "2026-11-20T00:10:00.000Z",
      ...(plaintext ? { plaintext: true } : {}),
    });
    const useOf = (r) => ({
      selection: r.selection.map((i) => i.ref),
      recipient: { id: r.recipient.id, route: r.recipient.route },
      purpose: r.purpose,
      limits: r.limits,
      expiresAt: r.expiresAt,
    });
    // Without `plaintext: true` the decision is reference-only, and its channel decrypts nothing.
    const refOnly = await release.decide(session.value, request(false));
    expect(refOnly.ok, JSON.stringify(refOnly.error ?? null)).toBe(true);
    expect([refOnly.value.body.delivery, refOnly.value.release]).toEqual([
      "reference-only",
      undefined,
    ]);
    const refChannel = await release.open(refOnly.value.body.decision, useOf(request(false)));
    expect(refChannel.ok).toBe(true);
    const refused = await refChannel.value.decrypt(v.output.content);
    expect(refused.ok).toBe(false);
    expect(refChannel.value.references()).toEqual([v.output.content]);
    expect(order).toEqual(["record"]);
    // With it, the decision is recorded first, then the plaintext leaves through the scope's port.
    const plain = await release.decide(session.value, request(true));
    expect(plain.ok && plain.value.body.delivery).toBe("plaintext");
    const channel = await release.open(plain.value.body.decision, useOf(request(true)));
    const bytes = await channel.value.decrypt(v.output.content);
    expect(bytes.ok && decode(bytes.value).includes(MARKER)).toBe(true);
    expect(order).toEqual(["record", "record", "decrypt"]);
    const disclosures = [];
    for await (const e of v.subject.ledger.reader.stream(stream)) {
      disclosures.push(e);
    }
    expect(disclosures.map((e) => [e.kind, e.payload.delivery])).toEqual([
      ["content.disclosure.authorized", "reference-only"],
      ["content.disclosure.authorized", "plaintext"],
    ]);
    expect(JSON.stringify(disclosures).includes(MARKER)).toBe(false);

    // T83's erase coordinator over T71's governance and the real keystore's destroy.
    const end = await v.subject.capture(utf8("fixture end"));
    const cancelled = await v.subject.writer.tryAppend([
      {
        kind: "ledger.run.cancelled",
        schema: ledgers.HEADER_SCHEMAS.terminal,
        payload: {
          kind: "cancelled",
          by: "operator",
          reason: end.value.content,
          cause: "operator",
        },
      },
    ]);
    expect(cancelled.ok, JSON.stringify(cancelled.error ?? null)).toBe(true);
    const gov = ledgers.createLedger({}, { store: v.store, keystore: v.port });
    const governance = ledgers.createGovernance(gov, {
      keystore: v.port,
      erasureBody: erasureAppliedBody,
    });
    const eraser = ledgers.createEraseCoordinator(gov, governance, {
      authorize: async ({ session: s }) =>
        s.session === SESSION.session
          ? contracts.ok({ principal: "p-1" })
          : contracts.err(contracts.refusal("forbidden", "no current authority")),
      compute: async () => ({ kind: "none" }),
    });
    const receipt = await eraser.erase({
      operation: "op-t89a",
      scope: v.scope,
      reason: "user_request",
      session: SESSION,
      rootExclusion: ROOTS,
    });
    expect(receipt.ok, JSON.stringify(receipt.error ?? null)).toBe(true);
    // The keys are destroyed and the operation completed; custody alone never shows nothing residual,
    // so its report may read `residual` (keystore's `erasureAppliedBody`).
    expect(receipt.value.keys, JSON.stringify(receipt.value)).toBe("destroyed");
    expect(["complete", "residual"]).toContain(receipt.value.phase);
    const erased = await gov.reader.content(v.output.content);
    expect(erased.state).toBe("erased");
  }, 60_000);
});
