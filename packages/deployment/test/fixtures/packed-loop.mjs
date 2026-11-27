// The hand-rolled loop the packed box runs (T85a AC2): the supervisor from the packed `deployment`
// tarball, over T85's fake ports and profile fixture, copied beside this file and run under Node's
// type stripping. It validates the local profile, starts it, reads `status`, loses custody, reads
// `status` again and drains, then prints what it saw as JSON with the Heniochos packages it loaded.
// It runs with no test runner, and loads no kernel, composer or reference agent.
import { registerHooks } from "node:module";

const loaded = [];
registerHooks({ load: (url, context, next) => (loaded.push(url), next(url, context)) });
const { createDeploymentSupervisor } = await import("@heniochos/deployment");
const { fakeDeployment } = await import("./fakes.ts");
const { LOCAL_PROFILE } = await import("./profiles.fixture.ts");

const fake = fakeDeployment({ home: "/fixture/home/packed" });
const supervisor = createDeploymentSupervisor({ deployment: "packed" }, fake.deps);
const report = await supervisor.validate(LOCAL_PROFILE);
await supervisor.start(LOCAL_PROFILE);
const ready = supervisor.status();
fake.live.custody?.kill();
const lost = supervisor.status();
const drained = await supervisor.drain("2026-01-01T00:10:00.000Z");
const parts = loaded.flatMap(
  (url) => /\/node_modules\/@heniochos\/([a-z-]+)\//u.exec(url)?.[1] ?? [],
);
process.stdout.write(
  JSON.stringify({
    report: report.kind === "valid" ? report.deployment : report.code,
    starts: fake.log.filter((line) => line.endsWith(".start")),
    ready: ready.state,
    lost: [lost.state, lost.reason],
    drained: [drained.kind, drained.completed, drained.stopped],
    parts: [...new Set(parts)].sort(),
  }),
);
