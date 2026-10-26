// spikes/S2-e2b-lifecycle/analyze.mjs — THROWAWAY (S2). Summarises out/results-*.json for the sheet.
// Usage: node spikes/S2-e2b-lifecycle/analyze.mjs
import { readdirSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out')
const runs = readdirSync(OUT).filter((f) => f.startsWith('results-')).sort().map((f) => JSON.parse(readFileSync(join(OUT, f), 'utf8')))
const stat = (xs) => {
  const s = xs.filter((x) => typeof x === 'number' && Number.isFinite(x)).sort((a, b) => a - b); const n = s.length
  if (!n) return { n: 0 }
  const mean = s.reduce((a, b) => a + b, 0) / n; const sd = Math.sqrt(s.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, n - 1))
  const q = (p) => s[Math.min(n - 1, Math.floor(p * (n - 1)))]
  return { n, mean: +mean.toFixed(1), median: n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2, sd: +sd.toFixed(1), min: s[0], max: s[n - 1], iqr: [q(0.25), q(0.75)] }
}
const full = runs.flatMap((r) => r.reps.filter((p) => p.steps?.create).map((p) => ({ run: r.runId, ...p })))
const egressOnly = runs.flatMap((r) => r.reps.filter((p) => p.mode === 'egress-only'))
const pick = (f) => full.map(f)
const out = {
  invocations: runs.map((r) => ({ runId: r.runId, reps: r.reps.length, sandboxes: r.meter.sandboxesCreated, sandboxSeconds: r.meter.sandboxSeconds, estimateUsd: r.meter.estimateUsd, remaining: r.teardown.remaining.length, snapshotsRemaining: r.teardown.snapshotsRemaining?.length ?? null, tier: r.tier ? r.tier.inferred : undefined })),
  createMs_primary: stat(pick((p) => p.steps.create.ms)),
  execTrueMs_perRepMedian: stat(pick((p) => p.steps.execLatency.medianMs)),
  execTrueMs_allSamples: stat(full.flatMap((p) => p.steps.execLatency.samples)),
  writeLog_allPathsObserved: pick((p) => p.steps.writeLog.observedPaths.length === p.steps.writeLog.expectedPaths.length).filter(Boolean).length + '/' + full.length,
  pauseMs: stat(pick((p) => p.steps.pauseResume.pauseMs)),
  resumeMs: stat(pick((p) => p.steps.pauseResume.resumeMs)),
  pauseBgSurvived: pick((p) => p.steps.pauseResume.bgSurvived).filter(Boolean).length + '/' + full.length,
  snapshotFullMs: stat(pick((p) => p.steps.snapshot.snapMs)),
  restoreFromFullCreateMs: stat(pick((p) => p.steps.snapshot.restoreCreateMs)),
  restoreFullFileOk: pick((p) => /alpha\nmore\nc\.txt/.test(p.steps.snapshot.fileInRestored ?? '')).filter(Boolean).length + '/' + full.length,
  restoreFullBgPresent: full.filter((p) => p.steps.snapshot.restoredPids).map((p) => p.steps.snapshot.bgInRestored).filter(Boolean).length + '/' + full.filter((p) => p.steps.snapshot.restoredPids).length,
  snapshotFsMs: stat(full.filter((p) => p.steps.snapshotFs).map((p) => p.steps.snapshotFs.snapMs)),
  restoreFromFsCreateMs: stat(full.filter((p) => p.steps.snapshotFs).map((p) => p.steps.snapshotFs.restoreCreateMs)),
  restoreFsFileOk_bgAbsent: full.filter((p) => p.steps.snapshotFs).map((p) => /c\.txt/.test(p.steps.snapshotFs.fileInRestored ?? '') && !p.steps.snapshotFs.bgInRestored).filter(Boolean).length + '/' + full.filter((p) => p.steps.snapshotFs).length,
  snapshotsDeleted: pick((p) => p.steps.snapshot.deleted === true).filter(Boolean).length + full.filter((p) => p.steps.snapshotFs?.deleted === true).length,
  fence_listConnectMs: stat(pick((p) => p.steps.fence.listConnectMs)),
  fence_sameTokenAfterConnect: pick((p) => p.steps.fence.sameEnvdTokenAfterConnect).filter(Boolean).length + '/' + full.length,
  fence_oldHolderStillExecutes: pick((p) => p.steps.fence.oldHolderStillExecutes).filter(Boolean).length + '/' + full.length,
  fence_staleAbsentAfterTagKill: pick((p) => p.steps.fence.staleFileAfterFence === 'absent').filter(Boolean).length + '/' + full.length,
  fence_inflight: full.filter((p) => p.steps.fence.inflight).map((p) => ({ exit: p.steps.fence.inflight.exit, resolvedAfterKillMs: p.steps.fence.inflight.resolvedAfterMs, file: p.steps.fence.inflight.fileAfter })),
  fence_killMs: stat(pick((p) => p.steps.fence.killByRun.killMs)),
  fence_oldHandleAfterKill: [...new Set(pick((p) => p.steps.fence.killByRun.oldHandleAfterKill?.name))],
  egressCreateMs: stat(pick((p) => p.steps.egress.createMs)),
  relay_curlTotalS_afterWarmup: stat(full.flatMap((p) => p.steps.egress.relay.curlTimes.slice(1)).map((s) => +(s * 1000).toFixed(1))),
  relay_cmdRoundTripMs_afterWarmup: stat(full.flatMap((p) => p.steps.egress.relay.results.slice(1).map((x) => x.ms))),
  relay_allOk: full.map((p) => p.steps.egress.relay.results.every((x) => (x.out ?? '').startsWith('hello-from-host-broker'))).filter(Boolean).length + '/' + full.length,
  egress_cells: Object.fromEntries(['default', 'allowOne', 'allowIp', 'denyAll'].map((k) => [k, Object.fromEntries(Object.keys(full.find((p) => p.steps.egress[k])?.steps.egress[k] ?? {}).map((c) => [c, [...new Set(full.filter((p) => p.steps.egress[k]).map((p) => { const v = p.steps.egress[k][c]; return v?.out !== undefined ? v.out.trim().replace(/\n/g, ' ') : (v?.error ? 'cmd-timeout' : String(v)) }))].join(' / ') + ` (n=${full.filter((p) => p.steps.egress[k]?.[c]).length})`]))])),
  egressOnly_cells: Object.fromEntries(Object.keys(egressOnly.at(-1)?.steps.egress.allowOne ?? {}).map((c) => [c, [...new Set(egressOnly.filter((p) => p.steps.egress.allowOne[c]).map((p) => p.steps.egress.allowOne[c].out.trim().replace(/\n/g, ' ')))].join(' / ') + ` (n=${egressOnly.filter((p) => p.steps.egress.allowOne[c]).length})`])),
  brokerHits: runs.reduce((a, r) => a + (r.brokerHits?.length ?? 0), 0),
  brokerHeaderNames: [...new Set(runs.flatMap((r) => (r.brokerHits ?? []).flatMap((h) => h.headerNames)))],
}
console.log(JSON.stringify(out, null, 1))
