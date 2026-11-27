// T89a's run-and-effect-gate harness (deliverables 3 and 4; ADR-286), over the built packages: a subject
// run opened on a ledger store with its keystore port and the producers `_loop` and `effects`, as
// effects' hand-rolled adoption opens one (packages/effects/test/hand-rolled.ts), with a real effect
// gate over its writer and testkit's fake decision point. Each effect the subject or the validator
// makes goes through that gate and its records land on the subject run. `testCommand` builds verify's
// real test-command validator over the run: its gate, its own decision context, the placement it is
// given and a capture through the run writer's content. The budget's admission is a stand-in of the
// `contracts` seam. Synthetic values only.
import { join } from "node:path";
import { REPO_ROOT } from "../lib/common.mjs";

const load = (p) => import(join(REPO_ROOT, "packages", p));
export const contracts = await load("contracts/dist/index.js");
export const ledgers = await load("ledger/dist/index.js");
export const sqlite = await load("ledger/dist/sqlite.js");
export const effects = await load("effects/dist/index.js");
export const testkit = await load("testkit/dist/index.js");
export const verify = await load("verify/dist/index.js");

export const H = (c) => `sha256:${c.repeat(64)}`;
export const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-t89a", storeEpoch: 0 };
const CONVERSATION = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a89";
export const PRODUCERS = [{ part: "_loop" }, { part: "effects" }];
const utf8 = (s) => new TextEncoder().encode(s);
/** The decision drafts' requirement reference, in a scope outside the run's own. */
const REQUIREMENTS = {
  origin: SCOPE,
  erasureScope: "conversation:fixture-requirements",
  epoch: 0,
  digest: `hmac-sha256:${"9".repeat(64)}`,
  digestDomain: "keyed-content@1",
  byteLength: 16,
};
const GENERATION = {
  storeEpoch: 0,
  session: 1,
  principalPolicy: 1,
  grants: 1,
  writer: 1,
  scopeFreeze: 0,
  placement: 0,
};
/** One principal's decision context on `run`: the subject's, or the validator's own. */
export const contextOf = (run, principal) => ({
  run,
  principal,
  residency: "unattended",
  approverEligibility: "unattended-deny",
  generation: GENERATION,
  evaluatedAt: "2026-11-01T00:00:00.000Z",
  policy: { schema: { id: "heniochos/t89a/policy@1", digest: H("2") }, digest: H("3") },
  budgetAccount: { scope: SCOPE, id: "acct-validation" },
  taintFacts: [],
});

/** Opens the subject run on `store` with `keystore`: its writer, reader and real effect gate. */
export async function subjectRun(store, keystore) {
  const ledger = ledgers.createLedger({}, { store, keystore });
  const created = await ledger.createRun(
    { conversation: CONVERSATION, principal: "p-1", participantClass: "native", start: "started" },
    PRODUCERS,
  );
  if (!created.ok) {
    throw new Error(`the subject run was refused: ${created.error.code}`);
  }
  const writer = created.value;
  const decide = testkit.createFakeDecisionPoint({ permit: ["exec", "fs.write"] });
  const gate = effects.createEffectGate(
    {},
    {
      writer,
      reader: ledger.reader,
      lease: writer.lease,
      decide,
      decisionDrafts: testkit.standInDecisionDrafts(REQUIREMENTS),
    },
  );
  /** Bytes captured through the run writer's content, with a label of their own. */
  const capture = async (bytes, label = "verify.test-command output") => {
    const content = await writer.content.capture({ bytes, mediaType: "text/plain" });
    const labelled = await writer.content.capture({
      bytes: utf8(JSON.stringify({ integrity: "untrusted", source: label })),
      mediaType: "application/json",
    });
    if (!content.ok || !labelled.ok) {
      return content.ok ? labelled : content;
    }
    return contracts.ok({ content: content.value.ref, label: labelled.value.ref });
  };
  /** A proposal of `tool`, its arguments captured as its preview. */
  const proposal = async (tool, requirements, spec, timeoutMs, args) => {
    const captured = await capture(utf8(JSON.stringify(args)), tool);
    if (!captured.ok) {
      throw new Error(`capture refused: ${captured.error.code}`);
    }
    return {
      origin: "kernel",
      tool: { id: tool, version: "0.1.0" },
      args: captured.value.content,
      preview: captured.value.content,
      requirements,
      spec,
      timeoutMs,
      mediation: {
        origin: "mediated",
        missing: [],
        placement: "workload",
        coverage: [],
        completeness: "complete",
      },
    };
  };
  const run = writer.run;
  return {
    ledger,
    writer,
    gate,
    decide,
    run,
    capture,
    proposal,
    subject: contextOf(run, "principal-subject"),
    /** Every committed event of the run, in order. */
    async events() {
      const out = [];
      for await (const e of ledger.reader.events(run)) {
        out.push(e);
      }
      return out;
    },
    /** Each effect's settled outcome, by ordinal, as the run's records hold it. */
    async settles() {
      return (await this.events())
        .filter((e) => e.kind === "effects.effect.settled")
        .map((e) => ({ effect: e.scope.effect, outcome: e.payload.outcome }));
    },
  };
}

/** The test command's pass rule: a binary assertion, retried when not scorable or failed. */
const VALIDATOR = {
  declaration: {
    scorer: { id: "@heniochos/verify#testCommand", version: "0.1.0" },
    scale: { kind: "binary" },
    direction: "higher",
    gating: true,
    threshold: true,
  },
  onNotScorable: "retry",
};
/** A test-command configuration running `argv` in `cwd`, with any of T89a's members in `over`. */
export const configOf = (argv, cwd, over = {}) => ({
  instance: "tests-pass",
  version: "0.1.0",
  implDigest: H("9"),
  argv,
  cwd,
  timeoutMs: 30_000,
  receipt: { executed: "executed", failed: "failed" },
  minExecuted: 1,
  validator: VALIDATOR,
  onFail: "retry",
  environment: { PATH: "/usr/bin:/bin" },
  ...over,
});
const ref = (c) => ({ schema: { id: "heniochos/case@1", digest: H("c") }, digest: H(c) });
/** The one required requirement whose exact oracle is `config`. */
export const requirementOf = (config) => ({
  id: "tests",
  statement: REQUIREMENTS,
  predicate: { kind: "assertion-group", definition: ref("f") },
  oracle: {
    component: {
      kind: verify.TEST_COMMAND_KIND,
      version: config.version,
      implDigest: config.implDigest,
    },
    configDigest: contracts.digest(config).value,
    instance: config.instance,
  },
  evidence: [ref("e")],
  trigger: "pre-finish",
  coverage: {
    domain: REQUIREMENTS,
    exclusions: [],
    adequacy: "bounded-fixture",
    acceptedLimitations: [],
  },
  freshness: { workspace: "exact-generation" },
  onFail: config.onFail,
  onNotScorable: VALIDATOR.onNotScorable,
});

/** verify's test command over `subject`'s run and gate, in `exec`'s placement, under its own decision context. */
export function testCommand(subject, config, exec, extra = {}) {
  const admits = [];
  const command = verify.createTestCommand(config, {
    gate: subject.gate,
    context: contextOf(subject.run, "principal-validator"),
    exec,
    fence: extra.fence ?? { holder: "holder-validator", generation: 1 },
    budget: { admit: async (intent) => (admits.push(intent), { kind: "admit" }) },
    propose: (intent) =>
      subject.proposal(intent.tool, [intent.requirement], intent.spec, intent.timeoutMs, {
        argv: intent.argv,
      }),
    capture: (bytes) => subject.capture(bytes),
    ...(extra.protection ? { protection: extra.protection } : {}),
  });
  const target = { run: subject.run, head: 1, snapshot: H("1") };
  return {
    command,
    admits,
    /** One validation of the configuration's requirement. */
    validate: () => command.validate(requirementOf(config), target),
  };
}
