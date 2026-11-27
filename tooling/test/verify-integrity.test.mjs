// T89 over the built packages (REQ-KRN-619, REQ-KRN-630; ADR-285).
// - AC2 with INJ-02t's branch at fixture layer: a child process this test starts asks verify's real
//   completion gate about a finish; its validator's effect commits its intent and marker to the run's
//   record, a file in this test's temporary directory, and the test kills the child with SIGKILL while
//   the command runs. A gate built over that record afterwards, as a resumed drive builds one, holds the
//   attempt under its original identity: no verdict, no new attempt and no budget admission, however
//   often it is asked. Only an authoritative resolution ends the hold: `not_applied` frees one fresh
//   attempt in the same round, and `applied` is judged unproven `evidence_missing` and never re-run.
// - AC5: a validator's passing outcome, carried as an automated answer, never satisfies a principal or
//   human-interactive approval in authority's real eligibility rule, and a presence-required answer is
//   unavailable with no admitted presence verifier.
// The child is killed by its own PID only; the temporary directory is removed in teardown.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import {
  CANDIDATE,
  CONFIG,
  RUN,
  fileRecord,
  passing,
  placement,
  validatorWorld,
  verify,
} from "./verify-world.mjs";

const CHILD = join(REPO_ROOT, "tooling/test/fixtures/verify-crash-child.mjs");
const DENY = join(REPO_ROOT, "tooling/test/fixtures/deny-network.mjs");
const authority = await import(join(REPO_ROOT, "packages/authority/dist/index.js"));

let dir;
let child;
afterEach(() => {
  if (child && child.exitCode === null && child.signalCode === null) {
    child.kill("SIGKILL");
  }
  if (dir) {
    rmSync(dir, { recursive: true, force: true });
  }
  [dir, child] = [undefined, undefined];
});

/** Starts the crash child over `record` and kills it once its command is in flight; resolves with its exit. */
async function killMidCommand(record) {
  child = spawn(process.execPath, ["--import", DENY, CHILD, record], {
    stdio: ["ignore", "pipe", "pipe"],
    env: { PATH: "/usr/bin:/bin:/usr/sbin:/sbin" },
  });
  const exited = once(child, "exit");
  await new Promise((resolve, reject) => {
    child.stdout.on("data", (b) => String(b).includes("running") && resolve());
    exited.then(([code, signal]) => reject(new Error(`the child ended first: ${code} ${signal}`)));
  });
  child.kill("SIGKILL");
  const [code, signal] = await exited;
  return { code, signal };
}
const shape = (d) => [d.kind, d.feedback.length, d.drafts.length];
const verdicts = (record) => record.read().filter((e) => e.kind.startsWith("verify."));

describe("a validation killed mid-command keeps its attempt and holds across the resume (T89 AC2, INJ-02t at fixture layer; REQ-KRN-619)", () => {
  it("holds with its identity and no verdict, then frees one fresh attempt on `not_applied`, or judges `applied` unproven and never re-runs", async () => {
    dir = mkdtempSync(join(tmpdir(), "t89-crash-"));
    const path = join(dir, "run.jsonl");
    expect(await killMidCommand(path)).toEqual({ code: null, signal: "SIGKILL" });
    const record = fileRecord(path);
    // Durable before the command: the intent and the marker. No settle, and no verdict.
    expect(record.read().map((e) => `${e.kind}:e${e.scope.effect}`)).toEqual([
      "effects.effect.intended:e1",
      "effects.effect.dispatched:e1",
    ]);
    const applied = join(dir, "applied.jsonl");
    copyFileSync(path, applied);

    // The resumed gate: its placement and budget are spies that must see nothing while the attempt is held.
    const spy = placement(() => passing());
    const resumed = validatorWorld(record, spy.exec);
    const held = [];
    for (let i = 0; i < 3; i += 1) {
      held.push(await resumed.gate.beforeFinish(CANDIDATE));
      record.commit(held.at(-1).drafts);
    }
    expect(held.map(shape)).toEqual([
      ["escalate", 0, 0],
      ["escalate", 0, 0],
      ["escalate", 0, 0],
    ]);
    const state = await resumed.gate.state();
    expect([state.open, state.attempts, state.rounds]).toEqual([
      { effect: { run: RUN, ordinal: 1 }, attempt: 1 },
      1,
      0,
    ]);
    expect([spy.calls.length, resumed.admits.length, verdicts(record).length]).toEqual([0, 0, 0]);

    // Recovery's probe finds the command never applied: one fresh attempt, effect 2, passes in round 1.
    record.append(1, "effects.effect.resolved", {
      correlationId: "e1",
      resolution: "not_applied",
      by: "probe",
    });
    const freed = await resumed.gate.beforeFinish(CANDIDATE);
    expect(freed.kind).toBe("allow");
    expect([spy.calls, resumed.admits.length]).toEqual([[CONFIG.argv.join(" ")], 1]);
    expect(
      record
        .read()
        .filter((e) => e.kind === "effects.effect.intended")
        .map((e) => e.scope.effect),
    ).toEqual([1, 2]);

    // On the other branch the command applied, with no result in hand: judged unproven, never run again.
    const other = fileRecord(applied);
    other.append(1, "effects.effect.resolved", {
      correlationId: "e1",
      resolution: "applied",
      by: "late_result",
    });
    const spy2 = placement(() => passing());
    const judged = validatorWorld(other, spy2.exec);
    const blocked = await judged.gate.beforeFinish(CANDIDATE);
    expect([blocked.kind, blocked.reason, blocked.feedback[0]?.reason.code]).toEqual([
      "block",
      "verification_unavailable",
      "evidence_missing",
    ]);
    expect([spy2.calls.length, judged.admits.length]).toEqual([0, 0]);
    expect(blocked.drafts.map((d) => d.kind)).toEqual([...Object.values(verify.VERDICT_KINDS)]);
  }, 60_000);
});

describe("no critic or validator satisfies a principal action (T89 AC5; REQ-KRN-630)", () => {
  const route = { principal: "principal-operator", eligibility: "routine-reviewer" };
  const approve = { approve: true, scope: "once" };
  it("a passing validation carried as an automated answer never approves a principal or human-interactive ask, and presence stays unavailable", async () => {
    const record = fileRecord(
      join((dir = mkdtempSync(join(tmpdir(), "t89-principal-"))), "run.jsonl"),
    );
    const spy = placement(() => passing());
    const passed = await validatorWorld(record, spy.exec).gate.beforeFinish(CANDIDATE);
    expect(passed.kind).toBe("allow");
    const answers = ["reviewer", "policy"].flatMap((kind) =>
      ["principal", "human-interactive"].map((cls) => {
        const r = authority.eligibleAnswer(
          cls,
          { kind, principal: "principal-validator" },
          approve,
          route,
        );
        return `${kind} ${cls} ${r.ok ? "approved" : r.error.code}`;
      }),
    );
    expect(answers).toEqual([
      "reviewer principal ineligible",
      "reviewer human-interactive presence_verifier_not_admitted",
      "policy principal ineligible",
      "policy human-interactive presence_verifier_not_admitted",
    ]);
    const presence = authority.eligibleAnswer(
      "human-interactive",
      { kind: "human-interactive", principal: "principal-operator" },
      approve,
      route,
    );
    expect(presence.ok ? "approved" : presence.error.code).toBe("presence_verifier_not_admitted");
  });
});
