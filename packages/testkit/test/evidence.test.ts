// T17 AC1, AC2 and AC5's redaction (SD-043; REQ-PLAT-400, REQ-ARCH-225, REQ-PLAT-424): every result
// is bound to what REQ-PLAT-400 names, every attempt is kept, a failure survives validation, and
// no report carries a completeness flag. Credential fixtures are built at run time by
// `fakeCredential` (T3's convention), so no committed file holds a credential-shaped string.
import { credentialPatterns, fakeCredential, findCredentials } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import { type EvidenceCell, redactCommand, validateReport } from "../src/index.js";
import { attempt, cell, d, report } from "./support/cells.js";

const codes = (r: ReturnType<typeof validateReport>) =>
  r.ok ? [] : r.error.map((i) => `${i.code} ${i.path.join(".")}`);
const without = <T extends object>(o: T, key: string): T =>
  Object.fromEntries(Object.entries(o).filter(([k]) => k !== key)) as T;

// REQ-PLAT-400's bindings, from its text: where each lives, and the path a missing one is reported at.
const BINDINGS: readonly [string, (c: EvidenceCell) => EvidenceCell, string][] = [
  ["subject digest", (c) => without(c, "subjectDigest"), "cells.0.subjectDigest"],
  ["definition digest", (c) => without(c, "definitionDigest"), "cells.0.definitionDigest"],
  ["runtime digest", (c) => without(c, "runtimeDigest"), "cells.0.runtimeDigest"],
  ["fixture digest", (c) => without(c, "fixtureDigest"), "cells.0.fixtureDigest"],
  ["oracle digest", (c) => without(c, "oracleDigest"), "cells.0.oracleDigest"],
  ["target", (c) => without(c, "target"), "cells.0.target"],
  ["mode", (c) => without(c, "mode"), "cells.0.mode"],
  ["enforcement", (c) => without(c, "enforcement"), "cells.0.enforcement"],
  [
    "clocks",
    (c) => ({ ...c, attempts: [without(attempt(), "clocks")] }),
    "cells.0.attempts.0.clocks",
  ],
  [
    "artifacts",
    (c) => ({ ...c, attempts: [without(attempt(), "artifacts")] }),
    "cells.0.attempts.0.artifacts",
  ],
  ["attempts", (c) => without(c, "attempts"), "cells.0.attempts"],
];

describe("validateReport over REQ-PLAT-400's bindings (AC1)", () => {
  it("accepts a complete report", () => {
    expect(
      codes(
        validateReport(
          report([
            cell("c1"),
            cell("c2", { mode: "pure", attempts: [attempt({ outcome: "failed" })] }),
          ]),
        ),
      ),
    ).toEqual([]);
  });

  it.each(BINDINGS)("rejects a result without its %s", (_, drop, path) => {
    expect(codes(validateReport(report([drop(cell("c1"))])))).toEqual([`binding_missing ${path}`]);
  });

  it("rejects a binding in the wrong shape, an empty attempt list and the report's own missing subject", () => {
    expect(
      codes(validateReport(report([cell("c1", { runtimeDigest: "sha256:XYZ" as never })]))),
    ).toEqual(["binding_invalid cells.0.runtimeDigest"]);
    expect(
      codes(
        validateReport(report([cell("c1", { target: { os: "darwin", arch: "", version: "1" } })])),
      ),
    ).toEqual(["binding_invalid cells.0.target.arch"]);
    expect(codes(validateReport(report([cell("c1", { attempts: [] })])))).toEqual([
      "binding_invalid cells.0.attempts",
    ]);
    expect(codes(validateReport(without(report([cell("c1")]), "subjectDigest")))).toEqual([
      "binding_missing subjectDigest",
    ]);
    expect(codes(validateReport({ ...report([cell("c1")]), schemaVersion: 2 }))).toEqual([
      "report_record_unknown record",
    ]);
    expect(
      codes(
        validateReport(report([cell("c1", { attempts: [attempt({ reason: "Not A Code" })] })])),
      ),
    ).toEqual(["binding_invalid cells.0.attempts.0.reason"]);
  });

  it("keeps every attempt: a dropped or renumbered attempt, or a rerun naming no parent, is rejected", () => {
    const three = [
      attempt({ outcome: "failed" }),
      attempt({ attempt: 2, rerunOf: 1, outcome: "failed" }),
      attempt({ attempt: 3, rerunOf: 2 }),
    ];
    const ok = validateReport(report([cell("c1", { attempts: three })]));
    expect(ok.ok && ok.value.cells[0]?.attempts).toEqual(three);
    expect(
      codes(validateReport(report([cell("c1", { attempts: [three[0], three[2]] as never })]))),
    ).toEqual([
      "attempt_sequence_broken cells.0.attempts.1.attempt",
      "rerun_parent_invalid cells.0.attempts.1.rerunOf",
    ]);
    expect(
      codes(
        validateReport(
          report([
            cell("c1", { attempts: [three[0], without(three[1] as never, "rerunOf")] as never }),
          ]),
        ),
      ),
    ).toEqual(["rerun_parent_invalid cells.0.attempts.1.rerunOf"]);
  });

  it("rejects merged, dropped and fake-live results, a pass with no artifacts, and a not-run attempt with no class or reason", () => {
    expect(codes(validateReport(report([cell("c1"), cell("c1")])))).toEqual([
      "duplicate_cell cells.1.id",
    ]);
    expect(codes(validateReport(report([cell("c1")]), { scheduled: ["c1", "c2"] }))).toEqual([
      "scheduled_cell_missing cells",
    ]);
    expect(
      codes(
        validateReport(report([cell("c1", { mode: "transport-replay", layer: "live-executed" })])),
      ),
    ).toEqual(["layer_exceeds_mode cells.0.layer"]);
    expect(codes(validateReport(report([cell("c1", { subjectDigest: d(7) })])))).toEqual([
      "subject_mismatch cells.0.subjectDigest",
    ]);
    expect(
      codes(validateReport(report([cell("c1", { attempts: [attempt({ artifacts: [] })] })]))),
    ).toEqual(["passed_without_artifacts cells.0.attempts.0.artifacts"]);
    expect(
      codes(validateReport(report([cell("c1", { attempts: [attempt({ outcome: "not-run" })] })]))),
    ).toEqual([
      "binding_missing cells.0.attempts.0.notRun",
      "not_run_reason_missing cells.0.attempts.0.reason",
    ]);
    expect(
      codes(validateReport(report([cell("c1", { attempts: [attempt({ notRun: "skipped" })] })]))),
    ).toEqual(["not_run_class_unexpected cells.0.attempts.0.notRun"]);
    const reversed = attempt({
      clocks: {
        startedAt: "2026-11-13T00:00:01.5Z",
        endedAt: "2026-11-13T00:00:01Z",
        timeBasis: "fake",
      },
    });
    expect(codes(validateReport(report([cell("c1", { attempts: [reversed] })])))).toEqual([
      "clocks_reversed cells.0.attempts.0.clocks",
    ]);
  });

  it("names the rule and path in every issue, never the rejected value", () => {
    const r = validateReport(
      report([cell("c1", { part: "", runtimeDigest: "sha256:secret-looking-value" as never })]),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) {
      for (const i of r.error) {
        expect(i.message).not.toContain("secret-looking-value");
      }
    }
  });
});

describe("evidence cells as execution evidence (AC2; REQ-ARCH-225)", () => {
  // `docs.ExampleEvidenceBinding`'s shape at its C0 slice: an example joined to the cells that ran it.
  const binding = { example: "examples/contracts/seams.ts", cells: ["c1"] };

  it("is referenced by an example binding and has no field pointing back to it", () => {
    const r = validateReport(report([cell("c1")]));
    expect(r.ok && r.value.cells.map((c) => c.id)).toEqual(binding.cells);
    expect(
      codes(validateReport(report([{ ...cell("c1"), example: binding.example } as EvidenceCell]))),
    ).toEqual(["unknown_field cells.0.example"]);
    expect(Object.keys(cell("c1")).filter((k) => /example|doc/i.test(k))).toEqual([]);
  });

  it("keeps a failure through validation", () => {
    const failed = cell("c1", {
      attempts: [attempt({ outcome: "failed", reason: "oracle-mismatch" })],
    });
    const r = validateReport(report([failed]));
    expect(r.ok && r.value.cells[0]?.attempts[0]).toEqual(failed.attempts[0]);
  });

  it("has no completeness flag a finite chain could set, on the report or a cell", () => {
    for (const flag of ["complete", "completeness", "releaseComplete", "coverageComplete"]) {
      expect(codes(validateReport({ ...report([cell("c1")]), [flag]: true }))).toEqual([
        `unknown_field ${flag}`,
      ]);
      expect(
        codes(validateReport(report([{ ...cell("c1"), [flag]: true } as EvidenceCell]))),
      ).toEqual([`unknown_field cells.0.${flag}`]);
    }
  });
});

describe("redacted commands (AC5; REQ-PLAT-424)", () => {
  it("leaves no raw credential of any registered pattern, keeps environment names only and digests the output", () => {
    for (const [i, p] of credentialPatterns.patterns.entries()) {
      const secret = fakeCredential(p.id, i);
      const r = redactCommand({
        executable: "node",
        args: ["--key", secret, `--header=${secret}`],
        envNames: ["TOKEN_NAME", "HOME", "HOME"],
        cwdClass: "workspace",
        exitCode: 0,
        output: `out ${secret}`,
      });
      expect(r.ok).toBe(true);
      if (!r.ok) {
        continue;
      }
      expect(findCredentials(JSON.stringify(r.value))).toEqual([]);
      expect(r.value.args).toEqual(["--key", `[redacted:${p.id}]`, `--header=[redacted:${p.id}]`]);
      expect(r.value.envNames).toEqual(["HOME", "TOKEN_NAME"]);
      expect(r.value.outputDigest).toMatch(/^sha256:[0-9a-f]{64}$/u);
    }
  });

  it("refuses an assignment passed as an environment name, and validateReport refuses a command that still holds a credential", () => {
    const r = redactCommand({
      executable: "node",
      args: [],
      envNames: ["API_KEY=value"],
      cwdClass: "workspace",
      exitCode: null,
      output: "",
    });
    expect(!r.ok && r.error.code).toBe("env_name_invalid");
    const leaked = attempt({
      commands: [
        {
          executable: "node",
          args: [fakeCredential("github-token")],
          envNames: [],
          cwdClass: "workspace",
          exitCode: 1,
          outputDigest: d(9),
        },
      ],
    });
    expect(codes(validateReport(report([cell("c1", { attempts: [leaked] })])))).toEqual([
      "unredacted_credential cells.0.attempts.0.commands.0",
    ]);
  });
});
