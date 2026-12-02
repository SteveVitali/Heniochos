// The ledger kit's T71 cases (SD-071; deliverable 7), in its S3 stage, which T72's kit assembles: the
// system stream (AC1), erasure with the scope freeze/quiesce primitive and a fork (AC2, AC3, AC6),
// post-capture redaction (AC4), export profiles and the provenance index (AC5), each on the memory and
// SQLite stores, and restore into a new StoreId under recovery hold (AC7) on SQLite. Each case removes
// the temporary directory it makes. Public entry points and the shared fixture only.
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  type ContentRef,
  type EventEnvelope,
  type RunRef,
  type StoreScope,
  type StreamRef,
  digest,
} from "@heniochos/contracts";
import type { ErasureScopeRef } from "@heniochos/contracts/authority";
import type { EventDraft, Redactor } from "@heniochos/contracts/run";
import {
  type RunLedger,
  SEARCH_PROJECTION,
  SYSTEM_KINDS,
  assertRebuildEqualsIncremental,
  createLedger,
  createMemoryProjectionStore,
  createProjector,
  foldSystem,
  recordContentExport,
  systemStream,
} from "@heniochos/ledger";
import {
  openSqliteProjectionStore,
  openSqliteStore,
  restoreSqliteStore,
} from "@heniochos/ledger/sqlite";
import type { Scenario } from "@heniochos/testkit";
import { STATED_DRAFTS } from "./fixtures/drafts.fixture.js";
import {
  PRODUCERS,
  ROOTS,
  type Rig,
  SCOPE,
  cancelRun,
  modelCall,
  recordsOf,
  rig,
  utf8,
} from "./fixtures/governance.fixture.js";

type Check = { readonly name: string; readonly holds: boolean };
const C1 = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a01";
const C2 = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a02";
const C3 = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a03";
const scopeOf = (conversation: string) =>
  ({ scope: SCOPE, erasureScope: `conversation:${conversation}` }) as ErasureScopeRef;
const runStream = (run: RunRef) => ({ kind: "run", ref: run }) as StreamRef;
const refsIn = (v: unknown, out: ContentRef[] = []): ContentRef[] => {
  if (typeof v === "object" && v !== null) {
    const r = v as Partial<ContentRef>;
    if (r.digestDomain === "keyed-content@1" && typeof r.digest === "string") {
      out.push(v as ContentRef);
    } else {
      Object.values(v).forEach((x) => refsIn(x, out));
    }
  }
  return out;
};
const kindsOf = (es: readonly EventEnvelope[]) => es.map((e) => e.kind);
const verified = async (ledger: RunLedger, stream: StreamRef) =>
  (await ledger.verify(stream)).kind === "verified";
const systemRecords = async (ledger: RunLedger) => {
  const out: EventEnvelope[] = [];
  for await (const e of ledger.reader.stream(systemStream(SCOPE))) {
    out.push(e);
  }
  return out;
};
/** A redactor that replaces each "SECRETWORD" and records a loss per replacement. */
const pii: Redactor = {
  redact(bytes) {
    const text = new TextDecoder().decode(bytes);
    const parts = text.split("SECRETWORD");
    return {
      bytes: utf8(parts.join("[PII]")),
      losses: parts
        .slice(1)
        .map((_, i) => ({ rule: "fixture/pii@1", pattern: "word", at: i, length: 5 })),
    };
  },
};
/** Runs `body` on each store in a fresh temporary directory, which it removes. */
async function eachStore(
  id: string,
  body: (r: Rig, store: string, dir: string) => Promise<readonly Check[]>,
): Promise<readonly Check[]> {
  const dir = mkdtempSync(join(tmpdir(), `heniochos-t71-${id}-`));
  const closers: (() => void)[] = [];
  try {
    const out: Check[] = [];
    for (const store of ["memory", "sqlite"] as const) {
      const checks = await body(rig(store, dir, id, closers), store, dir);
      out.push(...checks.map((c) => ({ name: `${store}: ${c.name}`, holds: c.holds })));
    }
    return out;
  } finally {
    closers.forEach((c) => c());
    rmSync(dir, { recursive: true, force: true });
  }
}

const systemStreamCase: Scenario = {
  id: "system-stream-fenced-chained-and-maintenance-only",
  run: () =>
    eachStore("system", async (r) => {
      const gov = r.governance();
      const w = await r.run(1, C1, "a task with SECRETWORD in it");
      const task = refsIn(await recordsOf(r.gov, w.run))[0] as ContentRef;
      const first = await r.gov.system();
      const copied = await gov.copy(
        [task],
        { kind: "dataset", id: "ds-1" },
        { by: "p-1", purpose: "dataset_build" },
      );
      const second = await r.gov.system();
      // A maintenance kind other than `data.*`, which only the governance writer appends (T83).
      const stale = first.ok
        ? await first.value.tryAppend([
            STATED_DRAFTS["ledger.redaction.applied"] as unknown as EventDraft,
          ])
        : undefined;
      const created = (await recordsOf(r.gov, w.run))[0] as EventEnvelope;
      await gov.redact({
        target: { run: w.run, seq: created.seq, hash: created.hash },
        ref: task,
        rule: "fixture/pii@1",
        by: "p-1",
        redactor: pii,
      });
      await w.lease.release();
      await gov.erase({
        scope: scopeOf(C1),
        reason: "user_request",
        by: "p-1",
        cancelRuns: true,
        rootExclusion: ROOTS,
      });
      const migrated = await r.gov.migrate({ fence: true, drainMs: 0 });
      const sys = await systemRecords(r.gov);
      const other = {
        kind: "control",
        ref: { scope: SCOPE, partition: "ledger", domain: "operations", stream: "other" },
      } as StreamRef;
      const misplaced = await r.gov.transact(
        [
          {
            to: { stream: other, expected: (await r.store.state(other)).head },
            group: [STATED_DRAFTS["data.erase.frozen"] as unknown as EventDraft],
          },
        ],
        { producers: [{ part: "ledger" }], conversation: SCOPE.store },
      );
      const foreign = await r.gov.transact(
        [
          {
            to: {
              stream: systemStream(SCOPE),
              expected: (await r.store.state(systemStream(SCOPE))).head,
              fence: second.ok ? second.value.fence : 1,
            },
            group: [STATED_DRAFTS["content.disclosure.authorized"] as unknown as EventDraft],
          },
        ],
        { producers: [{ part: "authority" }], conversation: SCOPE.store },
      );
      const closed = await r.run(2, C3, "another task");
      const ended = (await cancelRun(closed)).ok;
      const after = await cancelRun(closed);
      const kinds = new Set(kindsOf(sys));
      return [
        {
          name: "a later system() supersedes the first writer",
          holds:
            second.ok &&
            first.ok &&
            second.value.fence > first.value.fence &&
            !stale?.ok &&
            stale?.error.code === "superseded",
        },
        {
          name: "every stated maintenance kind lands on the system stream",
          holds:
            copied.ok &&
            migrated.ok &&
            [
              "data.copy.published",
              "data.erase.frozen",
              "ledger.erasure.applied",
              "ledger.redaction.applied",
              "ledger.maintenance.fence_taken",
              "ledger.maintenance.fence_released",
            ].every((k) => kinds.has(k)),
        },
        {
          name: "the system stream holds maintenance kinds only, and its chain verifies",
          holds:
            [...kinds].every((k) => SYSTEM_KINDS.includes(k)) &&
            (await verified(r.gov, systemStream(SCOPE))),
        },
        {
          name: "no maintenance fact lands on a run stream",
          holds: kindsOf(await recordsOf(r.gov, w.run)).every((k) => !SYSTEM_KINDS.includes(k)),
        },
        {
          name: "another control stream refuses a maintenance fact, and the system stream refuses another kind",
          holds:
            !misplaced.ok &&
            !foreign.ok &&
            misplaced.error.error.code === "refused" &&
            foreign.error.error.code === "refused" &&
            misplaced.error.error.detail.code === "system_stream_only" &&
            foreign.error.error.detail.code === "system_kind_required",
        },
        {
          name: "a run append after its terminal event is refused closed",
          holds: ended && !after.ok && after.error.code === "closed",
        },
      ];
    }),
};

const eraseCase: Scenario = {
  id: "erase-quiesces-destroys-deletes-and-reads-erased",
  run: () =>
    eachStore("erase", async (r, store, dir) => {
      const stops: string[] = [];
      const gov = r.governance({ stop: (run) => void stops.push(run.run) });
      const live = await r.run(1, C1, "live task SECRETWORD");
      await modelCall(live, "request chunk one", "the model's reply");
      const suspended = await r.run(1, C1, "suspended task");
      await suspended.lease.release();
      const deadRun = await r.run(2, C1, "dead holder's task");
      r.dead.add(2);
      const fork = await r.run(3, C2, "the fork's own task", {
        forkOf: { run: live.run.run, before: 2 },
      } as never);
      await fork.lease.release();
      const other = await r.run(4, C3, "unrelated task");
      const liveRefs = refsIn(await recordsOf(r.gov, live.run));
      const copy = await gov.copy(
        [liveRefs[0] as ContentRef],
        { kind: "dataset", id: "ds-1" },
        { by: "p-1", purpose: "dataset_build" },
      );
      const runs = [live.run, suspended.run, deadRun.run, fork.run, other.run];
      const projector = createProjector(SEARCH_PROJECTION, {
        reader: r.gov.reader,
        store: createMemoryProjectionStore(),
      });
      const manifest = await r.gov.reader.content(liveRefs[1] as ContentRef);
      const chunks =
        manifest.state === "ok"
          ? (
              JSON.parse(new TextDecoder().decode(manifest.bytes)) as {
                chunks: { digest: string }[];
              }
            ).chunks.map((c) => c.digest)
          : [];
      for (const run of runs) {
        await projector.catchUp(run);
      }
      const head0 = (await r.store.state(systemStream(SCOPE))).head.seq;
      const refused = await gov.erase({
        scope: scopeOf(C1),
        reason: "user_request",
        by: "p-1",
        rootExclusion: ROOTS,
      });
      const head1 = (await r.store.state(systemStream(SCOPE))).head.seq;
      r.log.length = 0;
      const blocked = await gov.erase({
        scope: scopeOf(C1),
        reason: "user_request",
        by: "p-1",
        cancelRuns: true,
        rootExclusion: ROOTS,
      });
      const firstPass = [...r.log];
      const stillReadable = (await r.gov.reader.content(liveRefs[0] as ContentRef)).state === "ok";
      await live.lease.release();
      r.log.length = 0;
      const erased = await gov.erase({
        scope: scopeOf(C1),
        reason: "user_request",
        by: "p-1",
        cancelRuns: true,
        rootExclusion: ROOTS,
      });
      const secondPass = [...r.log];
      const scoped = [
        ...(await Promise.all(runs.slice(0, 4).map((run) => recordsOf(r.gov, run)))).flat(),
        ...(await systemRecords(r.gov)),
      ]
        .flatMap((e) => refsIn(e.payload))
        .filter(
          (ref) => ref.erasureScope === `conversation:${C1}` || ref.erasureScope === "dataset:ds-1",
        );
      const reads = await Promise.all(scoped.map((ref) => r.gov.reader.content(ref)));
      const blobs = await Promise.all(
        [...scoped.map((ref) => ref.digest), ...chunks].map((d) => r.store.blob(d)),
      );
      const otherReads = await Promise.all(
        refsIn(await recordsOf(r.gov, other.run)).map((ref) => r.gov.reader.content(ref)),
      );
      const again = await gov.erase({
        scope: scopeOf(C1),
        reason: "user_request",
        by: "p-1",
        cancelRuns: true,
        rootExclusion: ROOTS,
      });
      const erasures = kindsOf(await systemRecords(r.gov)).filter(
        (k) => k === "ledger.erasure.applied",
      ).length;
      const files =
        store === "sqlite"
          ? readdirSync(dir)
              .filter((f) => f.startsWith("erase.db"))
              .map((f) => readFileSync(join(dir, f)))
          : [];
      const at = (k: string, log: readonly string[]) => log.indexOf(k);
      return [
        {
          name: "erasing an in-use scope without cancelRuns is refused, appending nothing",
          holds: !refused.ok && refused.error.code === "scope_in_use" && head1 === head0,
        },
        {
          name: "the freeze is recorded first, then the stopped holders' runs are cancelled",
          holds:
            firstPass[0] === "data.erase.frozen" &&
            firstPass.filter((k) => k === "ledger.run.cancelled").length === 3,
        },
        {
          name: "a live holder is asked to stop and erasure stays blocked, keys intact, until its stop is observed",
          holds:
            blocked.ok &&
            blocked.value.kind === "blocked" &&
            blocked.value.unresolved.some((x) => x.run === live.run.run) &&
            stops.includes(live.run.run) &&
            !firstPass.some((k) => k.startsWith("destroy")) &&
            stillReadable,
        },
        {
          name: "the keys of the scope and of its copy are destroyed only after every cancel",
          holds:
            erased.ok &&
            erased.value.kind === "erased" &&
            erased.value.erased.length === 2 &&
            at("ledger.run.cancelled", secondPass) >= 0 &&
            at("ledger.run.cancelled", secondPass) < at(`destroy conversation:${C1}`, secondPass) &&
            secondPass.includes("destroy dataset:ds-1"),
        },
        {
          name: "each destroy is recorded by ledger.erasure.applied before custody answers",
          holds:
            secondPass
              .filter((k) => /^(?:destroy|answered) |^ledger\.erasure\.applied$/u.test(k))
              .join(" ") ===
            `destroy conversation:${C1} ledger.erasure.applied answered conversation:${C1} destroy dataset:ds-1 ledger.erasure.applied answered dataset:ds-1`,
        },
        {
          name: "every content ref of the scope, its fork and its copy reads erased",
          holds:
            copy.ok &&
            scoped.length >= 8 &&
            reads.every((x) => x.state === "erased") &&
            refsIn(await recordsOf(r.gov, fork.run)).every(
              (x) => x.erasureScope === `conversation:${C1}`,
            ),
        },
        {
          name: "every reachable ciphertext, request chunks included, is deleted",
          holds: chunks.length === 2 && blobs.every((b) => b === undefined),
        },
        {
          name: "another scope's content still reads",
          holds: otherReads.length > 0 && otherReads.every((x) => x.state === "ok"),
        },
        {
          name: "every chain verifies and the metadata projection rebuilds equal",
          holds:
            (
              await Promise.all(
                [...runs.map(runStream), systemStream(SCOPE)].map((s) => verified(r.gov, s)),
              )
            ).every(Boolean) &&
            (await assertRebuildEqualsIncremental(projector, runs, r.gov.reader)).runs === 5,
        },
        {
          name: "a repeated erase destroys and records nothing again",
          holds: again.ok && again.value.kind === "erased" && erasures === 2,
        },
        {
          name: "no scope key is in the store's files (static scan)",
          holds:
            store === "memory" ||
            (files.length > 0 &&
              r.keys
                .keys()
                .every((k) =>
                  files.every(
                    (f) => !f.includes(k) && !f.toString("latin1").includes(k.toString("hex")),
                  ),
                )),
        },
      ];
    }),
};

const redactionCase: Scenario = {
  id: "redaction-replaces-and-leaves-the-run-unchanged",
  run: () =>
    eachStore("redact", async (r) => {
      const gov = r.governance();
      const w = await r.run(1, C1, "task naming SECRETWORD twice: SECRETWORD");
      const records = await recordsOf(r.gov, w.run);
      const created = records[0] as EventEnvelope;
      const task = refsIn(created.payload)[0] as ContentRef;
      const before = JSON.stringify(records);
      const target = { run: w.run, seq: created.seq, hash: created.hash };
      const wrong = await gov.redact({
        target: { ...target, seq: 2 },
        ref: task,
        rule: "fixture/pii@1",
        by: "p-1",
        redactor: pii,
      });
      const done = await gov.redact({
        target,
        ref: task,
        rule: "fixture/pii@1",
        by: "p-1",
        redactor: pii,
      });
      const old = await r.gov.reader.content(task);
      const replacement = done.ok ? await r.gov.reader.content(done.value.replacement) : undefined;
      const plain = await r.run(2, C3, "a task with nothing to redact");
      const plainCreated = (await recordsOf(r.gov, plain.run))[0] as EventEnvelope;
      const noop = await gov.redact({
        target: { run: plain.run, seq: plainCreated.seq, hash: plainCreated.hash },
        ref: refsIn(plainCreated.payload)[0] as ContentRef,
        rule: "fixture/pii@1",
        by: "p-1",
        redactor: pii,
      });
      const sys = await systemRecords(r.gov);
      return [
        {
          name: "a target that does not reference the ref is refused",
          holds: !wrong.ok && wrong.error.code === "redaction_target_invalid",
        },
        {
          name: "ledger.redaction.applied is appended to the system stream",
          holds:
            done.ok &&
            sys.some(
              (e) => e.kind === "ledger.redaction.applied" && e.seq === done.value.record.seq,
            ),
        },
        {
          name: "the old ref reads redacted with its replacement, and its ciphertext is deleted",
          holds:
            done.ok &&
            old.state === "redacted" &&
            old.replacement?.digest === done.value.replacement.digest &&
            (await r.store.blob(task.digest)) === undefined,
        },
        {
          name: "the replacement holds the redacted bytes",
          holds:
            replacement?.state === "ok" &&
            new TextDecoder().decode(replacement.bytes) === "task naming [PII] twice: [PII]",
        },
        {
          name: "the run's events and chain are byte-identical",
          holds:
            JSON.stringify(await recordsOf(r.gov, w.run)) === before &&
            (await verified(r.gov, runStream(w.run))),
        },
        {
          name: "a redaction that changes nothing is refused",
          holds: !noop.ok && noop.error.code === "redaction_noop",
        },
      ];
    }),
};

const exportCase: Scenario = {
  id: "export-profile-loss-report-and-provenance-index",
  run: () =>
    eachStore("export", async (r) => {
      const w = await r.run(1, C1, "exported task SECRETWORD");
      await modelCall(w, "the request", "the reply SECRETWORD");
      const to = { id: "dest-1", recipient: "rcpt-1", route: "route-1" };
      const plain = await r
        .governance()
        .exportRuns({ runs: [w.run], destination: to, by: "p-1", purpose: "trace_export" });
      const head = (await r.store.state(systemStream(SCOPE))).head.seq;
      const profile = {
        id: "fixture/with-content@1",
        content: "include",
        redactors: [{ rule: "fixture/pii@1", redactor: pii }],
      } as const;
      const unreleased = await r.governance().exportRuns({
        runs: [w.run],
        destination: to,
        profile,
        by: "p-1",
        purpose: "trace_export",
      });
      const partly = await r
        .governance({ release: { covers: (ref) => ref.byteLength > 20 } })
        .exportRuns({
          runs: [w.run],
          destination: to,
          profile,
          by: "p-1",
          purpose: "trace_export",
        });
      const headAfter = (await r.store.state(systemStream(SCOPE))).head.seq;
      const full = await r.governance({ release: { covers: () => true } }).exportRuns({
        runs: [w.run],
        destination: to,
        profile,
        by: "p-1",
        purpose: "trace_export",
      });
      const text = (b: { content: readonly { bytes: Uint8Array }[] }) =>
        b.content.map((c) => new TextDecoder().decode(c.bytes)).join("|");
      const sys = await systemRecords(r.gov);
      const recorded = (seq: number) =>
        sys.find((e) => e.seq === seq)?.payload as
          { destination?: { kind: string; id: string; lossReport: string } } | undefined;
      return [
        {
          name: "the default profile carries no captured content and names each dropped field",
          holds:
            plain.ok &&
            plain.value.content.length === 0 &&
            plain.value.losses.length === 3 &&
            plain.value.losses.every(
              (l) => l.action === "dropped" && l.reason === "profile_excludes_content",
            ) &&
            !JSON.stringify(plain.value).includes("SECRETWORD"),
        },
        {
          name: "every export is recorded with its destination in the provenance index",
          holds:
            plain.ok &&
            full.ok &&
            [plain.value.record.seq, full.value.record.seq].every(
              (s) =>
                recorded(s)?.destination?.kind === "external" &&
                recorded(s)?.destination?.id === "dest-1",
            ),
        },
        {
          name: "a content-bearing export without a release decision for every item is refused, recording nothing",
          holds:
            !unreleased.ok &&
            unreleased.error.code === "release_required" &&
            !partly.ok &&
            partly.error.code === "release_required" &&
            headAfter === head,
        },
        {
          name: "included content passes the profile's redactors and the loss report names each redacted field",
          holds:
            full.ok &&
            full.value.content.length === 3 &&
            !text(full.value).includes("SECRETWORD") &&
            text(full.value).includes("[PII]") &&
            full.value.losses.filter((l) => l.action === "redacted" && l.reason === "fixture/pii@1")
              .length === 2,
        },
        {
          name: "the record binds the loss report by digest",
          holds:
            full.ok &&
            recorded(full.value.record.seq)?.destination?.lossReport ===
              (digest(full.value.losses) as { value: string }).value,
        },
      ];
    }),
};

// T94l (D-T79-7; ADR-324): a content export's provenance, recorded by the one new export beside its
// decision. Its sources are the delivered items' scopes, none for a reference-only export.
const contentExportCase: Scenario = {
  id: "content-export-provenance-names-delivered-scopes",
  run: () =>
    eachStore("content-export", async (r) => {
      const a = refsIn(await recordsOf(r.gov, (await r.run(1, C1, "first")).run))[0];
      const b = refsIn(await recordsOf(r.gov, (await r.run(2, C2, "second")).run))[0];
      const decision = {
        stream: systemStream(SCOPE),
        seq: 1,
        hash: `sha256:${"7".repeat(64)}`,
      } as never;
      const base = { decision, destination: "dest-1", by: "p-1", purpose: "export" } as const;
      const selection = [a, b] as ContentRef[];
      const refOnly = await recordContentExport(r.gov, {
        ...base,
        delivery: "reference-only",
        selection,
        items: 0,
      });
      const plain = await recordContentExport(r.gov, {
        ...base,
        delivery: "plaintext",
        selection,
        items: 1,
      });
      const head = (await r.store.state(systemStream(SCOPE))).head.seq;
      const wide = Array.from({ length: 17 }, (_, n) => ({
        ...a,
        erasureScope: `conversation:w-${n}`,
      }));
      const over = await recordContentExport(r.gov, {
        ...base,
        delivery: "reference-only",
        selection: wide as ContentRef[],
        items: 0,
      });
      const copies = foldSystem(await systemRecords(r.gov)).copies;
      const byRecord = (s: number) => copies.find((c) => c.by.seq === s)?.body;
      const at = (x: typeof refOnly) => (x.ok ? x.value.seq : -1);
      return [
        {
          name: "a reference-only export is recorded external, with no source scope and no item",
          holds:
            byRecord(at(refOnly))?.destination.kind === "external" &&
            JSON.stringify(byRecord(at(refOnly))?.sources) === "[]" &&
            byRecord(at(refOnly))?.items === 0,
        },
        {
          name: "a delivered export's sources are the delivered items' scopes only",
          holds:
            JSON.stringify(byRecord(at(plain))?.sources.map((s) => s.erasureScope)) ===
              JSON.stringify([`conversation:${C1}`]) && byRecord(at(plain))?.items === 1,
        },
        {
          name: "foldSystem lists each export with its destination, the profile binding its decision",
          holds:
            [at(refOnly), at(plain)].every((s) => {
              const d = byRecord(s)?.destination;
              return d?.kind === "external" && d.id === "dest-1";
            }) &&
            (byRecord(at(refOnly))?.destination as { profile?: string }).profile !==
              (byRecord(at(plain))?.destination as { profile?: string }).profile,
        },
        {
          name: "a selection over the body's 16 source scopes is refused before any append",
          holds:
            !over.ok &&
            over.error.code === "bounds_exceeded" &&
            (await r.store.state(systemStream(SCOPE))).head.seq === head,
        },
      ];
    }),
};

const restoreCase: Scenario = {
  id: "restore-mints-a-new-store-id-under-recovery-hold",
  async run() {
    const dir = mkdtempSync(join(tmpdir(), "heniochos-t71-restore-"));
    const closers: (() => void)[] = [];
    try {
      const r = rig("sqlite", dir, "a", closers);
      const w = await r.run(1, C1, "a task restored from backup");
      await modelCall(w, "request", "reply");
      const runA = w.run;
      const projections = openSqliteProjectionStore({ path: join(dir, "p.db") });
      closers.push(() => projections.close());
      const before = createProjector(SEARCH_PROJECTION, {
        reader: r.gov.reader,
        store: projections,
      });
      await before.catchUp(runA);
      const rowsA = JSON.stringify(await before.rows(runA));
      const recordsA = JSON.stringify(await recordsOf(r.gov, runA));
      closers.splice(0).forEach((c) => c());
      const again = openSqliteStore({ scope: SCOPE, path: join(dir, "a.db") });
      const intact = again.describe();
      again.close();
      const B = { ...SCOPE, store: "store-t71-restored" } as StoreScope;
      const sameId = (() => {
        try {
          restoreSqliteStore({ backup: join(dir, "a.db"), path: join(dir, "x.db"), scope: SCOPE });
          return "restored";
        } catch (e) {
          return (e as { code?: string }).code;
        }
      })();
      const crash = (step: number) => {
        try {
          restoreSqliteStore(
            { backup: join(dir, "a.db"), path: join(dir, `c${step}.db`), scope: B },
            {
              fault: (s) => {
                if (s === step) {
                  throw new Error("injected crash");
                }
              },
            },
          );
        } catch {
          /* the injected crash */
        }
        return readdirSync(dir).filter((f) => f.startsWith(`c${step}.db`)).length === 0;
      };
      restoreSqliteStore({ backup: join(dir, "a.db"), path: join(dir, "b.db"), scope: B });
      const restored = openSqliteStore({ scope: B, path: join(dir, "b.db") });
      closers.push(() => restored.close());
      const ledgerB = createLedger({}, { store: restored });
      const runB = { scope: B, run: runA.run } as RunRef;
      const recordsB = await recordsOf(ledgerB, runB);
      const created = await ledgerB.createRun(
        {
          conversation: C1,
          principal: "p-1",
          participantClass: "native",
          start: "started",
        } as never,
        [...PRODUCERS],
      );
      const projectionsB = openSqliteProjectionStore({ path: join(dir, "p.db") });
      closers.push(() => projectionsB.close());
      const after = createProjector(SEARCH_PROJECTION, {
        reader: ledgerB.reader,
        store: projectionsB,
      });
      const refusedReplay = await after.catchUp(runB).then(
        () => "replayed",
        (e: unknown) => (e as { code?: string }).code,
      );
      await after.rebuild([runB]);
      const onto = (() => {
        try {
          restoreSqliteStore({
            backup: join(dir, "a.db"),
            path: join(dir, "b.db"),
            scope: { ...B, store: "store-t71-other" } as StoreScope,
          });
          return "restored";
        } catch (e) {
          return (e as { code?: string }).code;
        }
      })();
      return [
        {
          name: "an intact restart keeps the StoreId and holds nothing",
          holds: intact.store === SCOPE.store && !intact.recoveryHold,
        },
        {
          name: "a restore mints a new StoreId and starts in recovery hold",
          holds:
            restored.describe().store === B.store &&
            restored.describe().recoveryHold &&
            restored.restoredFrom.join() === SCOPE.store,
        },
        {
          name: "the recovered records keep their bytes, positions and chain",
          holds:
            JSON.stringify(recordsB) === recordsA &&
            (await ledgerB.verify(runStream(runB))).kind === "verified",
        },
        {
          name: "the held store refuses every write",
          holds:
            !created.ok &&
            created.error.code === "unavailable" &&
            created.error.cause === "recovery_hold",
        },
        {
          name: "a foreign cursor is refused replay until it resyncs",
          holds:
            refusedReplay === "ledger/store_changed" &&
            JSON.stringify(await after.rows(runB)) === rowsA,
        },
        {
          name: "a restore that keeps the StoreId or lands on a store is refused",
          holds:
            sameId === "ledger/restore_scope_invalid" && onto === "ledger/restore_target_exists",
        },
        { name: "a crash at any restore step leaves no store behind", holds: crash(1) && crash(2) },
      ];
    } finally {
      closers.forEach((c) => c());
      rmSync(dir, { recursive: true, force: true });
    }
  },
};

/** T71's cases, in the order T72's kit lists them. */
export const GOVERNANCE_CASES: readonly Scenario[] = [
  systemStreamCase,
  eraseCase,
  redactionCase,
  exportCase,
  contentExportCase,
  restoreCase,
];
