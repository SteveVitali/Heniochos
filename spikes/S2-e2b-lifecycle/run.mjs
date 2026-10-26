// spikes/S2-e2b-lifecycle/run.mjs — THROWAWAY (S2). See README.md.
// Exercises create -> exec -> write log -> pause/resume -> persistent snapshot ->
// restore -> fence probe -> egress probes -> host relay -> teardown on E2B,
// with hard caps, a cost meter and verified cleanup. The sandbox receives no
// credentials: no env vars except non-secret tags, no API key, no tokens.
//
// Usage (from the repo root):
//   node --env-file=.env spikes/S2-e2b-lifecycle/run.mjs --reps 3 [--tier-probe] [--dry]
import { Sandbox, ALL_TRAFFIC, CommandExitError } from 'e2b'
import { createServer, connect as tcpConnect } from 'node:net'
import { createServer as httpServer } from 'node:http'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'

const HERE = dirname(fileURLToPath(import.meta.url))
const OUT = join(HERE, 'out')
mkdirSync(OUT, { recursive: true })

// ---------- hard caps ----------
const MAX_SANDBOXES = 20                 // creations per invocation (incl. restores)
const SANDBOX_TIMEOUT_MS = 180_000       // every sandbox's own E2B timeout (except the tier probe)
const TIER_PROBE_TIMEOUT_MS = 7_200_000  // asks for 2 h; Hobby allows at most 1 h
const WALL_CLOCK_MS = 15 * 60_000        // whole invocation
const RESUME_MARGIN_MS = 120_000         // connect/resume timeout (also added to every reservation)
const INVOCATION_CAP_USD = 0.75          // cost meter aborts above this reservation
const LEG_CAP_USD = 2.25                 // cumulative across invocations (out/spend.json)
// list prices, https://e2b.dev/pricing retrieved 2026-10-26T04:00:16Z
const VCPU_USD_S = 0.000014
const GIB_USD_S = 0.0000045

const args = process.argv.slice(2)
const REPS = Number(args[args.indexOf('--reps') + 1] ?? 3) || 3
const TIER_PROBE = args.includes('--tier-probe')
const DRY = args.includes('--dry')
const EGRESS_ONLY = args.includes('--egress-only')

if (!process.env.E2B_API_KEY) { console.error('E2B_API_KEY not set (load with node --env-file=.env)'); process.exit(2) }
const KEY = process.env.E2B_API_KEY
// redact anything that could carry the key before it is written anywhere
const scrub = (s) => (typeof s === 'string' ? s.split(KEY).join('[redacted]') : s)
const errInfo = (e) => ({ name: e?.name ?? 'Error', message: scrub(String(e?.message ?? e)).slice(0, 300), status: e?.status ?? e?.statusCode ?? undefined })

const RUN_ID = `s2-${new Date().toISOString().replace(/[:.]/g, '')}-${randomUUID().slice(0, 8)}`
const TAG = { spike: 'S2-e2b-lifecycle', run: RUN_ID }
const t0 = Date.now()
const now = () => Date.now()
const stamp = () => new Date().toISOString()
const results = { runId: RUN_ID, startedAt: stamp(), sdk: 'e2b@2.56.0', node: process.version, caps: { MAX_SANDBOXES, SANDBOX_TIMEOUT_MS, TIER_PROBE_TIMEOUT_MS, WALL_CLOCK_MS, INVOCATION_CAP_USD, LEG_CAP_USD }, prices: { VCPU_USD_S, GIB_USD_S, source: 'https://e2b.dev/pricing', retrieved: '2026-10-26T04:00:16Z' }, reps: [], tier: null, teardown: null, meter: null, aborted: null }

// ---------- cumulative spend guard ----------
const SPEND = join(OUT, 'spend.json')
const prior = existsSync(SPEND) ? JSON.parse(readFileSync(SPEND, 'utf8')) : { invocations: [] }
const priorUsd = prior.invocations.reduce((a, b) => a + (b.estimateUsd ?? 0), 0)
if (priorUsd + INVOCATION_CAP_USD > LEG_CAP_USD + 1e-9) { console.error(`leg cap reached: prior ${priorUsd.toFixed(4)} + ${INVOCATION_CAP_USD} > ${LEG_CAP_USD}`); process.exit(3) }

// ---------- cost meter ----------
const created = []   // { id, role, at, killedAt, rate, timeoutMs }
const DEFAULT_RATE = 2 * VCPU_USD_S + 4 * GIB_USD_S
let reservedUsd = 0
function reserve(timeoutMs) {
  if (created.length >= MAX_SANDBOXES) throw new Error('cap: MAX_SANDBOXES')
  if (now() - t0 > WALL_CLOCK_MS) throw new Error('cap: WALL_CLOCK_MS')
  const r = DEFAULT_RATE * ((timeoutMs + RESUME_MARGIN_MS) / 1000)   // a resume may extend life by up to RESUME_MARGIN_MS
  if (reservedUsd + r > INVOCATION_CAP_USD) throw new Error('cap: cost meter (reservation would exceed invocation cap)')
  reservedUsd += r
}
function estimateUsd() {
  return created.reduce((a, c) => a + c.rate * (((c.killedAt ?? now()) - c.at) / 1000), 0)
}
async function create(role, opts, template) {
  const timeoutMs = opts.timeoutMs ?? SANDBOX_TIMEOUT_MS
  reserve(timeoutMs)
  const meta = { ...TAG, role, ...(opts.metadata ?? {}) }
  const o = { ...opts, timeoutMs, metadata: meta, envs: { ...(opts.envs ?? {}) } }
  const ts = now()
  const sbx = template ? await Sandbox.create(template, o) : await Sandbox.create(o)
  const ms = now() - ts
  const rec = { id: sbx.sandboxId, role, at: ts, killedAt: null, rate: DEFAULT_RATE, timeoutMs }
  created.push(rec)
  try {
    const info = await sbx.getInfo()
    rec.cpu = info.cpuCount; rec.memMB = info.memoryMB
    rec.rate = (info.cpuCount ?? 2) * VCPU_USD_S + ((info.memoryMB ?? 4096) / 1024) * GIB_USD_S
    rec.info = { cpuCount: info.cpuCount, memoryMB: info.memoryMB, diskSizeMB: info.diskSizeMB, envdVersion: info.envdVersion, templateId: info.templateId, state: info.state, lifetimeS: Math.round((new Date(info.endAt) - new Date(info.startedAt)) / 1000) }
  } catch (e) { rec.infoError = errInfo(e) }
  return { sbx, ms, rec }
}
async function kill(sbx) {
  const rec = created.find((c) => c.id === sbx.sandboxId)
  try { const ok = await sbx.kill(); if (rec && !rec.killedAt) rec.killedAt = now(); return ok } catch (e) { return errInfo(e) }
}
async function sh(sbx, cmd, opts = {}) {
  const ts = now()
  try {
    const r = await sbx.commands.run(cmd, { timeoutMs: 30_000, ...opts })
    return { exit: r.exitCode, out: scrub(r.stdout).slice(0, 2000), err: scrub(r.stderr).slice(0, 500), ms: now() - ts }
  } catch (e) {
    if (e instanceof CommandExitError) return { exit: e.exitCode, out: scrub(e.stdout ?? '').slice(0, 2000), err: scrub(e.stderr ?? '').slice(0, 500), ms: now() - ts }
    return { error: errInfo(e), ms: now() - ts }
  }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null }

// ---------- host-side mock broker (stands in for the S4 egress broker) ----------
const brokerHits = []
const broker = httpServer((req, res) => {
  brokerHits.push({ at: stamp(), method: req.method, url: req.url, headerNames: Object.keys(req.headers).sort() })
  res.writeHead(200, { 'content-type': 'text/plain' }); res.end('hello-from-host-broker\n')
})
await new Promise((r) => broker.listen(0, '127.0.0.1', r))
const BROKER_PORT = broker.address().port

// joins the in-sandbox relay (stdio lines) to the host broker
async function startRelay(sbx) {
  const code = readFileSync(join(HERE, 'inputs', 'relay.py'), 'utf8')
  await sbx.files.write('/home/user/relay.py', code)
  const socks = new Map()
  let buf = ''
  let ready
  const readyP = new Promise((r) => { ready = r })
  let handle
  const send = (line) => handle.sendStdin(line + '\n').catch(() => {})
  handle = await sbx.commands.run('python3 -u /home/user/relay.py', {
    background: true, stdin: true, timeoutMs: 170_000, envs: { HENIOCHOS_ROLE: 'relay' },
    onStdout: (d) => {
      buf += d
      let i
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 1)
        const [op, id, b64] = line.split(' ')
        if (op === 'R') { ready(); continue }
        if (op === 'D') {
          let s = socks.get(id)
          if (!s) {
            s = tcpConnect(BROKER_PORT, '127.0.0.1')
            s.on('data', (chunk) => send(`D ${id} ${chunk.toString('base64')}`))
            s.on('end', () => send(`E ${id}`))
            s.on('error', () => send(`E ${id}`))
            socks.set(id, s)
          }
          s.write(Buffer.from(b64, 'base64'))
        } else if (op === 'E') {
          socks.get(id)?.end()
        }
      }
    },
  })
  await Promise.race([readyP, sleep(15_000)])
  return { handle, close: async () => { for (const s of socks.values()) s.destroy(); try { await handle.kill() } catch {} } }
}

// ---------- abort plumbing ----------
let aborting = false
async function teardown(reason) {
  const td = { reason, at: stamp(), killed: [], remaining: null, snapshotsDeleted: [], snapshotsRemaining: null }
  try {
    const p = Sandbox.list({ query: { metadata: { spike: TAG.spike, run: RUN_ID }, state: ['running', 'paused'] } })
    while (p.hasNext) for (const s of await p.nextItems()) {
      try { await Sandbox.kill(s.sandboxId); td.killed.push(s.sandboxId) } catch (e) { td.killed.push({ id: s.sandboxId, error: errInfo(e) }) }
      const rec = created.find((c) => c.id === s.sandboxId); if (rec && !rec.killedAt) rec.killedAt = now()
    }
    await sleep(1500)
    const q = Sandbox.list({ query: { metadata: { spike: TAG.spike }, state: ['running', 'paused'] } })
    const rem = []; while (q.hasNext) rem.push(...(await q.nextItems()).map((s) => ({ id: s.sandboxId, state: s.state })))
    td.remaining = rem
  } catch (e) { td.listError = errInfo(e) }
  for (const sid of snapshots) { try { td.snapshotsDeleted.push({ id: sid, ok: await Sandbox.deleteSnapshot(sid) }) } catch (e) { td.snapshotsDeleted.push({ id: sid, error: errInfo(e) }) } }
  try {
    const sp = Sandbox.listSnapshots(); const left = []
    while (sp.hasNext) left.push(...(await sp.nextItems()).filter((s) => snapshots.includes(s.snapshotId)).map((s) => s.snapshotId))
    td.snapshotsRemaining = left
  } catch (e) { td.snapshotsListError = errInfo(e) }
  for (const c of created) if (!c.killedAt) c.killedAt = now()
  return td
}
const snapshots = []
const watchdog = setTimeout(() => { aborting = true; results.aborted = 'wall-clock'; }, WALL_CLOCK_MS)
process.on('SIGINT', () => { aborting = true; results.aborted = 'SIGINT' })

// ---------- one repetition ----------
async function rep(n) {
  const R = { rep: n, steps: {} }
  const S = R.steps
  const W = '/home/user/ws'
  // 1. create (primary), network denied at the provider
  const { sbx, ms, rec } = await create('primary', { allowInternetAccess: false, metadata: { rep: String(n), fence: '1' } })
  S.create = { ms, info: rec.info, infoError: rec.infoError }
  // 2. exec: isolation facts and per-command latency
  S.facts = await sh(sbx, 'uname -srm; id -u; id -un; nproc; head -1 /proc/meminfo; cat /proc/1/comm; (sudo -n true && echo sudo-ok) 2>/dev/null || echo sudo-no; which python3 node curl git | tr "\\n" " "; df -h / | tail -1; cat /sys/class/dmi/id/sys_vendor 2>/dev/null; ls /dev/vd* 2>/dev/null | tr "\\n" " "')
  const lat = []
  for (let i = 0; i < 6; i++) { const r = await sh(sbx, 'true'); lat.push(r.ms) }
  S.execLatency = { warmupDiscarded: lat[0], samples: lat.slice(1), medianMs: median(lat.slice(1)) }
  // 3. workspace + write log via watchDir
  await sh(sbx, `mkdir -p ${W}`)
  await sbx.files.write(`${W}/a.txt`, 'alpha\n')
  await sh(sbx, `echo beta > ${W}/b.txt`)
  const events = []
  let wh
  try {
    wh = await sbx.files.watchDir(W, (e) => events.push({ type: e.type, name: e.name }), { recursive: true })
    const wr = await sh(sbx, `cd ${W} && mkdir -p d && echo gamma > d/c.txt && rm b.txt && mv a.txt a2.txt && chmod 600 d/c.txt && echo more >> a2.txt`)
    await sleep(1500)
    await wh.stop()
    S.writeLog = { cmdExit: wr.exit, events, expectedPaths: ['d', 'd/c.txt', 'b.txt', 'a.txt', 'a2.txt'], observedPaths: [...new Set(events.map((e) => e.name))] }
  } catch (e) { S.writeLog = { error: errInfo(e) } }
  // 4. pause (full) / resume: does a background process survive?
  try {
    const bg = await sbx.commands.run('sleep 600', { background: true, envs: { HENIOCHOS_FENCE: '1', HENIOCHOS_ROLE: 'bg' }, timeoutMs: 170_000 })
    const tp = now(); const paused = await sbx.pause(); const pauseMs = now() - tp
    const st = (await Sandbox.getInfo(sbx.sandboxId)).state
    const tr = now(); const sbx2 = await Sandbox.connect(sbx.sandboxId, { timeoutMs: RESUME_MARGIN_MS }); const resumeMs = now() - tr
    const procs = await sbx2.commands.list()
    const file = await sh(sbx2, `cat ${W}/a2.txt`)
    R.bgPid = bg.pid
    S.pauseResume = { paused, stateWhilePaused: st, pauseMs, resumeMs, bgPid: bg.pid, bgSurvived: procs.some((p) => p.pid === bg.pid), fileAfter: file.out?.trim() }
  } catch (e) { S.pauseResume = { error: errInfo(e) } }
  // 5. persistent snapshot -> new sandbox from it -> verify -> delete snapshot
  try {
    const ts = now(); const snap = await sbx.createSnapshot({ name: `s2-spike-${RUN_ID}-${n}`.slice(0, 60) }); const snapMs = now() - ts
    snapshots.push(snap.snapshotId)
    const { sbx: rs, ms: rms, rec: rrec } = await create('restored', { allowInternetAccess: false, metadata: { rep: String(n) } }, snap.snapshotId)
    const f = await sh(rs, `cat ${W}/a2.txt; ls ${W}/d`)
    const procs = await rs.commands.list().catch(() => [])
    const srcPids = (await sbx.commands.list().catch(() => [])).map((p) => p.pid)
    S.snapshot = { mode: 'full', snapMs, restoreCreateMs: rms, restoredTemplate: rrec.info?.templateId ? 'snapshot' : undefined, fileInRestored: f.out?.trim(), srcPids, restoredPids: procs.map((p) => p.pid), bgInRestored: procs.some((p) => p.pid === R.bgPid) }
    await kill(rs)
    const del = await Sandbox.deleteSnapshot(snap.snapshotId).catch((e) => errInfo(e))
    S.snapshot.deleted = del
    if (del === true) snapshots.splice(snapshots.indexOf(snap.snapshotId), 1)
  } catch (e) { S.snapshot = { error: errInfo(e) } }
  // 5b. filesystem-only snapshot
  try {
    const ts = now(); const snap = await sbx.createSnapshot({ mode: 'filesystem' }); const snapMs = now() - ts
    snapshots.push(snap.snapshotId)
    const { sbx: rs, ms: rms } = await create('restored-fs', { allowInternetAccess: false, metadata: { rep: String(n) } }, snap.snapshotId)
    const f = await sh(rs, `cat ${W}/a2.txt; ls ${W}/d`)
    const procs = await rs.commands.list().catch(() => [])
    S.snapshotFs = { mode: 'filesystem', snapMs, restoreCreateMs: rms, fileInRestored: f.out?.trim(), restoredPids: procs.map((p) => p.pid), bgInRestored: procs.some((p) => p.pid === R.bgPid) }
    await kill(rs)
    const del = await Sandbox.deleteSnapshot(snap.snapshotId).catch((e) => errInfo(e))
    S.snapshotFs.deleted = del
    if (del === true) snapshots.splice(snapshots.indexOf(snap.snapshotId), 1)
  } catch (e) { S.snapshotFs = { error: errInfo(e) } }
  // 6. fence probe: takeover by a second client, process fence by tag, kill-by-run
  try {
    const stale = await sbx.commands.run(`sh -c 'sleep 8; echo stale > ${W}/stale.txt'`, { background: true, envs: { HENIOCHOS_FENCE: '1' }, timeoutMs: 170_000 })
    const tIn = now()
    const inflight = sh(sbx, `sleep 15; echo inflight > ${W}/inflight.txt`, { envs: { HENIOCHOS_FENCE: '1' }, timeoutMs: 60_000 })
    await sleep(1500)
    const tl = now()
    const p = Sandbox.list({ query: { metadata: { run: RUN_ID, rep: String(n), fence: '1' } } })
    const found = []; while (p.hasNext) found.push(...(await p.nextItems()))
    const B = await Sandbox.connect(found[0].sandboxId, { timeoutMs: RESUME_MARGIN_MS })
    const listConnectMs = now() - tl
    const sameToken = (sbx['envdAccessToken'] ?? null) === (B['envdAccessToken'] ?? null)
    const aStill = await sh(sbx, 'echo a-still-works')
    const procs = await B.commands.list()
    const tagged = procs.filter((q) => q.envs?.HENIOCHOS_FENCE === '1')
    const killed = []
    for (const q of tagged) killed.push({ pid: q.pid, ok: await B.commands.kill(q.pid).catch((e) => errInfo(e)) })
    await sleep(10_000)
    const staleAfter = await sh(B, `test -e ${W}/stale.txt && echo present || echo absent`)
    const inflightResult = await inflight
    const inflightFile = await sh(B, `test -e ${W}/inflight.txt && echo present || echo absent`)
    S.fence = { foundByMetadata: found.length, listConnectMs, sameEnvdTokenAfterConnect: sameToken, oldHolderStillExecutes: aStill.exit === 0, taggedProcs: tagged.length, envsVisibleInList: procs.some((q) => q.envs && Object.keys(q.envs).length > 0), killed, staleFileAfterFence: staleAfter.out?.trim(), stalePid: stale.pid, inflight: { resolvedAfterMs: inflightResult.ms, exit: inflightResult.exit, error: inflightResult.error, sinceStartMs: now() - tIn, fileAfter: inflightFile.out?.trim() } }
    // kill-by-run: B kills every sandbox of this run+rep; the old handle must then fail
    const tk = now(); const k = await Sandbox.kill(found[0].sandboxId); const killMs = now() - tk
    const r1 = created.find((c) => c.id === found[0].sandboxId); if (r1) r1.killedAt = now()
    const after = await sh(sbx, 'echo should-fail')
    S.fence.killByRun = { ok: k, killMs, oldHandleAfterKill: after.error ?? { exit: after.exit } }
  } catch (e) { S.fence = { ...(S.fence ?? {}), error: errInfo(e) } }
  // 7. egress probes on a fresh sandbox (default network first), then the relay
  try {
    const { sbx: e, ms: ems } = await create('egress', { metadata: { rep: String(n) } })
    const curl = (u, extra = '') => sh(e, `curl -sS -m 6 -o /dev/null -w '%{http_code}' ${extra} ${u}; echo " rc=$?"`)
    const dns = (h) => sh(e, `getent hosts ${h} >/dev/null && echo resolves || echo no-resolve`)
    const E = { createMs: ems }
    E.default = { example: await curl('https://example.com'), iana: await curl('https://www.iana.org'), ip: await curl('https://1.1.1.1', '-k') }
    await e.updateNetwork({ allowOut: ['example.com'], denyOut: [ALL_TRAFFIC] })
    await sleep(1000)
    E.resolve = await sh(e, `getent ahostsv4 example.com | awk '{print $1}' | sort -u | tr '\\n' ' '; echo '|'; getent ahostsv4 www.iana.org | awk '{print $1}' | sort -u | tr '\\n' ' '`)
    E.allowOne = { sniTo1111: await curl('https://example.com', '-k --connect-to example.com:443:1.1.1.1:443'), hostHdrTo1111: await curl('http://1.1.1.1', '-H "Host: example.com"'), dnsNx: await sh(e, `t=$(date +%s%N); timeout 8 getent hosts s2probe-${randomUUID().slice(0, 8)}.example.org; echo " rc=$? ms=$(( ($(date +%s%N)-t)/1000000 ))"`), example: await curl('https://example.com'), iana: await curl('https://www.iana.org'), ip: await curl('https://1.1.1.1', '-k'), httpExample: await curl('http://example.com'), sniToOtherIp: await curl('https://example.com', '--connect-to example.com:443:www.iana.org:443'), hostHeaderSpoof: await curl('http://www.iana.org', '-H "Host: example.com"'), dnsOther: await dns('www.wikipedia.org') }
    await e.updateNetwork({ allowOut: ['1.1.1.1'], denyOut: [ALL_TRAFFIC] })
    await sleep(1000)
    E.allowIp = { ip: await curl('https://1.1.1.1', '-k'), example: await curl('https://example.com'), dns: await sh(e, `timeout 8 getent hosts www.wikipedia.org >/dev/null; echo "rc=$?"`) }
    await e.updateNetwork({ denyOut: [ALL_TRAFFIC] })
    await sleep(1000)
    E.denyAll = { example: await curl('https://example.com'), dnsOther: await sh(e, `timeout 8 getent hosts www.wikipedia.org >/dev/null; echo "rc=$?"`), loopback: await sh(e, `python3 -m http.server 8765 --bind 127.0.0.1 >/dev/null 2>&1 & sleep 1; curl -sS -m 4 -o /dev/null -w '%{http_code}' http://127.0.0.1:8765/; echo " rc=$?"`) }
    // relay: the remote placement reaches the host-side broker over the harness's own control channel
    const relay = await startRelay(e)
    const rl = []
    for (let i = 0; i < 6; i++) rl.push(await sh(e, `curl -sS -m 10 -x http://127.0.0.1:3128 -w ' %{http_code} %{time_total}' http://upstream.invalid/hello?i=${i}`))
    await relay.close()
    E.relay = { results: rl.map((r) => ({ exit: r.exit, out: r.out?.trim(), ms: r.ms })), warmupDiscarded: rl[0]?.ms, medianCmdMs: median(rl.slice(1).map((r) => r.ms)), curlTimes: rl.map((r) => Number((r.out ?? '').trim().split(' ').pop())) }
    E.directWhileRelay = await curl('http://example.com')
    S.egress = E
    await kill(e)
  } catch (e) { S.egress = { ...(S.egress ?? {}), error: errInfo(e) } }
  return R
}

// ---------- egress-only repetition: does the domain allowlist pin the destination? ----------
async function egressRep(n) {
  const R = { rep: n, mode: 'egress-only', steps: {} }
  const { sbx: e, ms } = await create('egress-front', { metadata: { rep: String(n) } })
  const probe = (args) => sh(e, `curl -sS -m 8 ${args} -o /tmp/b -w '%{http_code}' ; echo " rc=$?"; (grep -c 'Example Domain' /tmp/b 2>/dev/null || echo 0)`)
  try {
    const E = { createMs: ms }
    E.before = { googleDirect: await probe('-k https://8.8.8.8/') }
    await e.updateNetwork({ allowOut: ['example.com'], denyOut: [ALL_TRAFFIC] })
    await sleep(1000)
    E.allowOne = {
      exampleReal: await probe('https://example.com/'),
      sniExampleTo8888: await probe('-k --connect-to example.com:443:8.8.8.8:443 https://example.com/'),
      hostExampleTo8888: await probe('-H "Host: example.com" http://8.8.8.8/'),
      google8888NoSni: await probe('-k https://8.8.8.8/'),
      google8844NoSni: await probe('-k https://8.8.4.4/'),
      quad9NoSni: await probe('-k https://9.9.9.9/'),
      resolvConf: await sh(e, `grep -E '^nameserver' /etc/resolv.conf | tr '\\n' ' '`),
    }
    R.steps.egress = E
  } catch (err) { R.steps.egress = { error: errInfo(err) } }
  await kill(e)
  return R
}

// ---------- main ----------
try {
  if (DRY) { results.dry = true } else {
    for (let n = 1; n <= REPS && !aborting; n++) {
      const r = await (EGRESS_ONLY ? egressRep(n) : rep(n)).catch((e) => ({ rep: n, error: errInfo(e) }))
      results.reps.push(r)
      writeFileSync(join(OUT, `results-${RUN_ID}.json`), JSON.stringify(results, null, 2))
    }
    if (TIER_PROBE && !aborting) {
      try {
        const { sbx, rec } = await create('tier-probe', { timeoutMs: TIER_PROBE_TIMEOUT_MS, allowInternetAccess: false })
        results.tier = { requestedS: TIER_PROBE_TIMEOUT_MS / 1000, grantedLifetimeS: rec.info?.lifetimeS, inferred: rec.info?.lifetimeS == null ? 'unknown' : rec.info.lifetimeS <= 3600 + 5 ? 'Hobby (1 h cap applied)' : 'Pro or above (> 1 h granted)' }
        await kill(sbx)
      } catch (e) { results.tier = { requestedS: TIER_PROBE_TIMEOUT_MS / 1000, createError: errInfo(e), inferred: /hour|3600|limit|exceed/i.test(String(e?.message)) ? 'Hobby (create refused above 1 h)' : 'unknown' } }
    }
  }
} catch (e) {
  results.aborted = results.aborted ?? errInfo(e)
} finally {
  clearTimeout(watchdog)
  results.teardown = await teardown(results.aborted ? 'abort' : 'normal')
  results.meter = { sandboxesCreated: created.length, reservedUsd: Number(reservedUsd.toFixed(6)), estimateUsd: Number(estimateUsd().toFixed(6)), sandboxSeconds: Number(created.reduce((a, c) => a + ((c.killedAt ?? now()) - c.at) / 1000, 0).toFixed(1)), perSandbox: created.map((c) => ({ role: c.role, cpu: c.cpu, memMB: c.memMB, aliveS: Number((((c.killedAt ?? now()) - c.at) / 1000).toFixed(1)) })) }
  results.brokerHits = brokerHits
  results.finishedAt = stamp()
  broker.close()
  const text = scrub(JSON.stringify(results, null, 2))
  writeFileSync(join(OUT, `results-${RUN_ID}.json`), text)
  prior.invocations.push({ runId: RUN_ID, at: results.finishedAt, estimateUsd: results.meter.estimateUsd, sandboxes: created.length, dry: DRY })
  writeFileSync(SPEND, JSON.stringify(prior, null, 2))
  console.log(JSON.stringify({ runId: RUN_ID, reps: results.reps.length, sandboxes: created.length, estimateUsd: results.meter.estimateUsd, remaining: results.teardown.remaining, snapshotsRemaining: results.teardown.snapshotsRemaining, aborted: results.aborted }, null, 1))
  process.exit(0)
}
