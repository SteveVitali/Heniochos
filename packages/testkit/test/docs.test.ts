// T18 AC6 (SD-047): the testkit docs page's section for the bare loop and the fakes names each of
// them, and its example compiles against the built declarations, importing only public entry points.
// T19 AC9 (SD-048): the page itself, its conformance-kit section, and the adoption example it shows.
// T20 AC9 (SD-049): its section for the fixtures, oracles and timing record, and that section's example.
// T98 deliverable 5 (SD-054): its live-job section shows `test/live-job.ts` as it is, which loads only
// testkit, contracts types and Node built-ins, and runs here with a step that drives the bare loop over
// testkit's own fixture; the section names each live-job export.
// T99 deliverable 4 (REQ-ARCH-909, -910, -911): its NFT section shows `test/nft-example.ts` as it is,
// names each NFT export and refusal, and its example holds a seeded regression past NFT-1's target.
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createBareLoop, createLoopFixture } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { liveJob } from "./live-job.js";
import { verdictAt } from "./nft-example.js";
import { compile } from "./support/compile.js";

const PACKAGE_DIR = fileURLToPath(new URL("..", import.meta.url));
const README = readFileSync(`${PACKAGE_DIR}README.md`, "utf8");
const SECTION = README.slice(README.indexOf("## Bare loop and seam fakes"));
/** A compile reads both packages' declarations: seconds under the parallel suite. */
const HEAVY = 60_000;

describe("the testkit docs page: the bare loop and the fakes (AC6)", () => {
  it("names the loop, each fake, the fixture, the deterministic sources and the adoption check", () => {
    expect(SECTION.length).toBeGreaterThan(0);
    for (const name of [
      "createBareLoop",
      "LoopAttachment",
      "LoopResult",
      "createFakeLedger",
      "createFakeModel",
      "createFakeExec",
      "createFakeDecisionPoint",
      "createFakeBudget",
      "createFakeScorer",
      "createLoopFixture",
      "steppedClock",
      "sequentialIds",
      "seededRandom",
      "checkPlainLibrary",
      "adopt(seams)",
    ]) {
      expect(SECTION, name).toContain(`\`${name}`);
    }
    for (const lookup of [
      "environment-variable",
      "global",
      "registry",
      "container",
      "context-object",
    ]) {
      expect(SECTION, lookup).toContain(`\`${lookup}\``);
    }
  });

  it(
    "its example compiles against the built declarations and imports only public entry points; an unexported name does not compile",
    () => {
      const snippet = /```ts\n([\s\S]*?)```/.exec(SECTION)?.[1] ?? "";
      const imports = [...snippet.matchAll(/from "([^"]+)"/g)].map((m) => m[1] as string);
      expect(imports).toEqual(["@heniochos/contracts", "@heniochos/testkit"]);
      expect(compile(snippet)).toEqual([]);
      expect(
        compile(
          `${snippet}\nimport { trapAmbient } from "@heniochos/testkit";\nvoid trapAmbient;\n`,
        ).length,
      ).toBeGreaterThan(0);
    },
    HEAVY,
  );
});

describe("the testkit docs page and its conformance-kit section (T19 AC9)", () => {
  const KITS = README.slice(README.indexOf("## Conformance kits"));
  const EXAMPLE = fileURLToPath(new URL("../../../examples/testkit/kit.ts", import.meta.url));

  it("has its sections in order, the neutral confidentiality phrase, and no prior-project wording", () => {
    const at = ["## Evidence", "## Bare loop and seam fakes", "## Conformance kits"].map((h) =>
      README.indexOf(h),
    );
    expect(at.every((i) => i > 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(README).toContain("This package contains no third-party proprietary material.");
    expect(README).not.toMatch(/prior project|predecessor|earlier codebase/i);
  });

  it("names the kit, the runner, the report, the shipping check, the standalone set, the plan and the CI checks", () => {
    for (const name of [
      "StandaloneKit",
      "runStandalone",
      "ConformanceReport",
      "STAGE_TABLE",
      "requiredStages",
      "foldStage",
      "summarise",
      "validateConformanceReport",
      "admitForShipping",
      "QuarantineRecord",
      "STANDALONE_REQUIRED",
      "NEXT_ADOPTION_TIER",
      "conformancePlan",
      "checkConformancePlan",
      "PolicyCase",
      "FloorCase",
      "KnobCase",
      "LimitCase",
      "LiveLeg",
      "krn-221.conformance-kits",
      "arch-901.standalone-set",
      "not-applicable",
      "knob_inert",
      "stage_not_run",
    ]) {
      expect(KITS, name).toContain(`\`${name}`);
    }
  });

  it(
    "shows the adoption example as it is, which compiles importing only public testkit exports; an unexported name does not",
    () => {
      const snippet = /```ts\n([\s\S]*?)```/.exec(KITS)?.[1] ?? "";
      expect(snippet).toBe(readFileSync(EXAMPLE, "utf8"));
      expect([...snippet.matchAll(/from "([^"]+)"/g)].map((m) => m[1])).toEqual([
        "@heniochos/testkit",
      ]);
      expect(compile(snippet)).toEqual([]);
      expect(
        compile(
          `${snippet}\nimport { contractStage } from "@heniochos/testkit";\nvoid contractStage;\n`,
        ).length,
      ).toBeGreaterThan(0);
    },
    HEAVY,
  );
});

describe("the testkit docs page: fixtures, oracles and timing (T20 AC9)", () => {
  const PART = README.slice(README.indexOf("## Fixtures, oracles and timing"));

  it("comes after the conformance-kit section and names each piece, its refusals and the time basis", () => {
    expect(README.indexOf("## Fixtures, oracles and timing")).toBeGreaterThan(
      README.indexOf("## Conformance kits"),
    );
    for (const name of [
      "FixtureBundle",
      "FIXTURE_SCHEMA",
      "fixtureDigest",
      "admitFixture",
      "RequestIdentity",
      "ContentRef",
      "capture_not_encrypted",
      "fixture_secret",
      "compareGolden",
      "ReviewedDifferences",
      "PROTECTED_CLASSES",
      "review-blanket",
      "crashOracle",
      "InjectedCrash",
      "raceOracle",
      "RACE_ORDERS",
      "modeOracle",
      "MODE_FORBIDS",
      "classOracle",
      "CLASS_BOUNDS",
      "ledgerFacts",
      "crossCheck",
      "runMutants",
      "MutantSuite",
      "required-mutant-survived",
      "WALK_CATALOGUE",
      "checkWalkClaim",
      "FakeClockObservation",
      "ObservedElapsedWait",
      "observeElapsedWait",
      "checkElapsedClaim",
      "acceptStopEvidence",
      "timeout_not_stop_evidence",
      "lease_expiry_not_stop_evidence",
      "sampleTiming",
      "TIMING_COLLECTIONS",
      "timingRecord",
      "checkTimingClaim",
      "TIMING_MIN_SAMPLES",
      "timingHost",
    ]) {
      expect(PART, name).toContain(`\`${name}`);
    }
  });

  it(
    "its example compiles against the built declarations, importing only public testkit exports",
    () => {
      const snippet = /```ts\n([\s\S]*?)```/.exec(PART)?.[1] ?? "";
      expect([...snippet.matchAll(/from "([^"]+)"/g)].map((m) => m[1])).toEqual([
        "@heniochos/testkit",
      ]);
      expect(compile(snippet)).toEqual([]);
    },
    HEAVY,
  );
});

describe("the testkit docs page: live-job control (T98)", () => {
  const JOBS = README.slice(README.indexOf("## Live-job control (T98)"));
  const SNIPPET = readFileSync(`${PACKAGE_DIR}test/live-job.ts`, "utf8");

  it("shows the live-job example as it is, loading only testkit, contracts types and Node built-ins", () => {
    expect(README.indexOf("## Live-job control (T98)")).toBeGreaterThan(
      README.indexOf("## Shared vectors"),
    );
    expect(/```ts\n([\s\S]*?)```/u.exec(JOBS)?.[1]).toBe(SNIPPET);
    const imports = [...SNIPPET.matchAll(/^import (type )?[^;]*? from "([^"]+)";$/gmsu)];
    expect(imports.length).toBeGreaterThan(0);
    for (const [, typeOnly, from] of imports) {
      expect(
        from === "@heniochos/testkit" ||
          /^node:[a-z]+$/u.test(from ?? "") ||
          (typeOnly !== undefined && from?.startsWith("@heniochos/contracts")),
        from,
      ).toBe(true);
    }
  });

  it("names each live-job export, its codes and STOP-PAID", () => {
    for (const name of [
      "ROUND_ONE_JOBS",
      "RoundOneJobs",
      "RoundOneJob",
      "LiveGate",
      "createJobBook",
      "JobBook",
      "JobEntry",
      "admitJob",
      "JobPlan",
      "JobAdmissionDeps",
      "JobAdmission",
      "JobCredential",
      "JobPrice",
      "JobLimits",
      "runJob",
      "JobRunDeps",
      "JobStep",
      "JobUsage",
      "JobRecord",
      "JOB_LIMITS",
      "JobLimit",
      "JOB_REFUSALS",
      "JobCode",
      "openJobChildren",
      "JobChildrenDeps",
      "JobBroker",
      "JobChildren",
      "JobChild",
      "forbidden",
      "budget_exhausted",
      "reservation_held",
      "secret_in_environment",
      "credential_pattern_in_environment",
      "credential_in_argv",
      "env_name_conflict",
    ]) {
      expect(JOBS, name).toContain(`\`${name}`);
    }
    expect(JOBS).toContain("STOP-PAID");
  });

  it("runs the example with a step that drives the bare loop over testkit's fixture: the fake meters nothing, so the job is held", async () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), "testkit-docs-jobs-")));
    try {
      const stopPaid = () => existsSync(join(root, "STOP-PAID"));
      const step = async () => {
        const f = createLoopFixture();
        const result = await createBareLoop(f.config, { ...f.seams, ...f.deps }).run(f.task, {
          maxSteps: 4,
        });
        expect(result.outcome).toBe("completed");
        return {};
      };
      const held = await liveJob({ present: (n) => n === "ANTHROPIC_API_KEY", stopPaid, step });
      writeFileSync(join(root, "STOP-PAID"), "");
      const stopped = await liveJob({ present: () => true, stopPaid, step });

      expect(held.record).toMatchObject({
        outcome: "held",
        steps: 1,
        reason: { code: "reservation_held" },
      });
      expect(held.book.entry("LV-10/1")).toMatchObject({ isHeld: true });
      expect(stopped.refused).toMatchObject({ code: "forbidden", path: ["STOP-PAID"] });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("the testkit docs page: the NFT report (T99)", () => {
  const NFT = README.slice(README.indexOf("## The NFT report (T99)"));
  const SNIPPET = readFileSync(`${PACKAGE_DIR}test/nft-example.ts`, "utf8");

  it("shows the NFT example as it is, loading only testkit and contracts types", () => {
    expect(README.indexOf("## The NFT report (T99)")).toBeGreaterThan(
      README.indexOf("## Live-job control (T98)"),
    );
    expect(/```ts\n([\s\S]*?)```/u.exec(NFT)?.[1]).toBe(SNIPPET);
    const imports = [...SNIPPET.matchAll(/^import (type )?[^;]*? from "([^"]+)";$/gmsu)];
    expect(imports.map(([, typeOnly, from]) => [typeOnly, from])).toEqual([
      ["type ", "@heniochos/contracts"],
      [undefined, "@heniochos/testkit"],
    ]);
  });

  it("names each NFT export and refusal, and the report's path", () => {
    for (const name of [
      "NFT_TARGETS",
      "NftTarget",
      "NFT_IDS",
      "NftId",
      "NftStatistic",
      "judgeNft",
      "NftMeasured",
      "NftNotRun",
      "NftLine",
      "NftVerdict",
      "nftReport",
      "NftReport",
      "NFT_STATEMENT",
      "NftClaim",
      "checkNftReport",
      "nft_samples_missing",
      "nft_warmups_missing",
      "nft_platform_missing",
      "nft_verdict_missing",
      "claim-held",
      "docs/build/reports/T99-nft-macos.json",
    ]) {
      expect(NFT, name).toContain(`\`${name}`);
    }
  });

  it("runs the example: steps inside NFT-1's p50 target are met, and the same steps slowed past it are held", () => {
    expect([verdictAt(4), verdictAt(5), verdictAt(5.000001), verdictAt(6)]).toEqual([
      "met",
      "met",
      "held",
      "held",
    ]);
  });
});
