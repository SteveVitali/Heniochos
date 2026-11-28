// T91 (SD-161, SD-162; ADR-290): every kit-ready case's checks hold by name; the reward-file reading
// of REQ-EVAL-304 case by case; the verifier's and the scoring runs' construction refusals; and the
// committed schemas the scoring run's drafts reference, with `evals.verifier.started`'s body
// round-tripping through its committed, generated schema.
import { readFileSync } from "node:fs";
import { type JsonSchema, digest, validator } from "@heniochos/contracts";
import { VERIFIER_CONTRACT } from "@heniochos/contracts/measurement";
import { createLoopFixture } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import {
  REWARD_FILE_KIND,
  SCORING_SCHEMAS,
  createRewardFileVerifier,
  createScoringRuns,
  readRewards,
} from "../src/index.js";
import { VERIFIER_CASES } from "./verifier-cases.js";

const SCHEMAS = new URL("../../contracts/schemas/", import.meta.url);
const committed = (id: string): unknown =>
  JSON.parse(
    readFileSync(
      new URL(`${id.slice("heniochos/".length).replace("@", ".")}.json`, SCHEMAS),
      "utf8",
    ),
  );
const H = (c: string) => `sha256:${c.repeat(64)}`;
const utf8 = (s: string) => new TextEncoder().encode(s);
const SPEC = {
  contract: VERIFIER_CONTRACT,
  kind: "reward-file",
  argv: ["/fixture/bin/run-tests"],
  cwd: "/verifier/ws",
  outputs: { json: "logs/verifier/reward.json", txt: "logs/verifier/reward.txt" },
  keys: ["reward"],
  receiptKey: "assertions_executed",
  artifacts: ["src/clamp.ts"],
  instrument: [{ file: "tests/clamp.test.ts", digest: H("a") }],
  environment: { PATH: "/usr/bin:/bin" },
  timeoutMs: 1000,
} as const;
const DECLARATION = {
  scorer: { id: REWARD_FILE_KIND, version: "0.2.0" },
  scale: { kind: "binary" },
  direction: "higher",
  gating: true,
  threshold: true,
} as const;
const code = (f: () => unknown) => {
  try {
    f();
    return "ok";
  } catch (e) {
    return (e as { refusal?: { code?: string } }).refusal?.code ?? "threw";
  }
};

describe("the kit-ready cases (T91 deliverable 6)", () => {
  for (const c of VERIFIER_CASES) {
    it(`${c.id}: every check holds`, async () => {
      const checks = await c.run(createLoopFixture());
      expect(checks.length).toBeGreaterThan(0);
      expect(checks.filter((x) => !x.holds).map((x) => x.name)).toEqual([]);
    });
  }
});

describe("the reward-file reading (REQ-EVAL-304; E3:463)", () => {
  const keys = { keys: ["reward"], receiptKey: "assertions_executed" } as const;
  const read = (json?: string, txt?: string, k: Parameters<typeof readRewards>[0] = keys) => {
    const r = readRewards(
      k,
      json === undefined ? undefined : utf8(json),
      txt === undefined ? undefined : utf8(txt),
    );
    return r.kind === "rewards"
      ? `${r.file}:${JSON.stringify(r.rewards)}:${r.executed}`
      : `${r.qualifier}:${r.reason}`;
  };
  it("reads reward.json over reward.txt, keeps the declared keys, and counts the receipt apart", () => {
    expect(read('{"reward":1,"assertions_executed":4,"extra":2}', "0")).toBe(
      'reward.json:{"reward":1}:4',
    );
    expect(read(undefined, "0.75", { keys: ["reward"] })).toBe(
      'reward.txt:{"reward":0.75}:undefined',
    );
  });
  it("gives each malformed, missing or non-finite file its E3 reason, and zero assertions K6's", () => {
    expect(read()).toBe("E3:reward_missing");
    expect(read("[1]")).toBe("E3:reward_invalid");
    expect(read('{"reward":"1","assertions_executed":1}')).toBe("E3:reward_invalid");
    expect(read('{"reward":-1e999,"assertions_executed":1}')).toBe("E3:reward_non_finite");
    expect(read('{"reward":1}')).toBe("E3:reward_key_missing");
    expect(read(undefined, "1")).toBe("E3:reward_key_missing");
    expect(read(undefined, "one", { keys: ["reward"] })).toBe("E3:reward_invalid");
    expect(read(undefined, "1e999", { keys: ["reward"] })).toBe("E3:reward_non_finite");
    expect(read('{"reward":1,"assertions_executed":1.5}')).toBe("E3:reward_invalid");
    expect(read('{"reward":1,"assertions_executed":0}')).toBe("K6:evidence_incomplete");
  });
});

describe("construction refusals", () => {
  const config = (spec: object) => ({ spec, instrument: H("e"), declaration: DECLARATION });
  it("refuses a spec outside its schema, a shared protected file, a receipt key that is a reward and a shared output", () => {
    expect(
      code(() => createRewardFileVerifier(config({ ...SPEC, argv: ["relative"] }) as never)),
    ).toBe("config_invalid");
    expect(
      code(() =>
        createRewardFileVerifier(config({ ...SPEC, artifacts: ["tests/clamp.test.ts"] }) as never),
      ),
    ).toBe("protected_file_shared");
    expect(
      code(() => createRewardFileVerifier(config({ ...SPEC, receiptKey: "reward" }) as never)),
    ).toBe("receipt_key_invalid");
    expect(
      code(() =>
        createRewardFileVerifier(
          config({ ...SPEC, artifacts: ["logs/verifier/reward.json"] }) as never,
        ),
      ),
    ).toBe("output_shared");
    expect(code(() => createRewardFileVerifier(config(SPEC) as never))).toBe("ok");
  });
  it("refuses scoring runs without a principal or a seam", () => {
    const reader = {} as never;
    const open = async () => ({ ok: true }) as never;
    expect(code(() => createScoringRuns({ principal: "" }, { reader, open }))).toBe(
      "config_invalid",
    );
    expect(code(() => createScoringRuns({ principal: "p" }, { reader } as never))).toBe(
      "seam_missing",
    );
    expect(code(() => createScoringRuns({ principal: "p" }, { open } as never))).toBe(
      "seam_missing",
    );
  });
});

describe("the scoring run's schemas (T91 deliverable 4)", () => {
  it("pins each referenced schema's digest equal to its committed file", () => {
    for (const ref of Object.values(SCORING_SCHEMAS)) {
      expect(digest(committed(ref.id)), ref.id).toEqual({ ok: true, value: ref.digest });
    }
  });
  it("round-trips an evals.verifier.started body through its committed schema, and refuses an unbounded artifact list", () => {
    const check = validator(committed(SCORING_SCHEMAS.verifierStarted.id) as JsonSchema);
    const body = {
      subject: {
        run: { scope: { deployment: "d", tenant: "t", store: "s", storeEpoch: 0 }, run: "run-1" },
        seq: 3,
        hash: H("1"),
      },
      trial: "trial-1",
      attempt: 1,
      runClass: "scoring",
      scorer: DECLARATION.scorer,
      declaration: H("2"),
      verifier: { contract: VERIFIER_CONTRACT, kind: "reward-file", instrument: H("3") },
      mode: "separate",
      placement: "placement-verifier",
      profile: H("4"),
      network: "none",
      artifacts: [{ index: 0, digest: H("5") }],
    };
    expect(check(JSON.parse(JSON.stringify(body))).ok).toBe(true);
    const many = Array.from({ length: 33 }, (_, i) => ({ index: i % 32, digest: H("5") }));
    expect(check({ ...body, artifacts: many }).ok).toBe(false);
    expect(check({ ...body, runClass: "subject" }).ok).toBe(false);
  });
});
