// THROWAWAY (E3 spike). Single entry point. Subcommands:
//   prepare                      fetch 3 Harbor tasks into out/tasks, unpack Claude Code linux binary, pull/build images, create network
//   broker                       (needs --env-file=.env) start the egress broker container; the real key goes to it on stdin; stays in foreground
//   probe                        egress and broker refusal probes from a subject container
//   trial --task T --arm A --reps N [--model M] [--cap USD] [--lockdown] [--verify-mode shared-live|snapshot|separate]
//   validate                     validate written ATIF files with Harbor's reference model
//   analyze                      summarise out/summary.jsonl
//   cleanup                      remove every container, network and image this spike created
// Arms: oracle | nop | mini (minimal TS agent) | claude (Claude Code CLI, hosted) | msa (mini-swe-agent control arm)
import { mkdirSync, writeFileSync, readFileSync, existsSync, appendFileSync, readdirSync, cpSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomBytes, createHash } from 'node:crypto'
import { docker, sh, must, LABEL, PREFIX } from './lib/docker.mjs'
import { importHarborTask } from './lib/importer.mjs'
import { RunStream } from './lib/ledger.mjs'
import { verify } from './lib/verify.mjs'
import { runMiniAgent } from './lib/mini-agent.mjs'
import { runClaude } from './lib/claude-leg.mjs'
import { runMsa } from './lib/msa-leg.mjs'
import { atifFromMiniAgent, atifFromClaude, rolloutRecord } from './lib/export.mjs'

const SPIKE = dirname(fileURLToPath(import.meta.url))
const OUT = join(SPIKE, 'out')
process.env.E3_DOCKER_HOME = join(OUT, 'docker-home')
mkdirSync(process.env.E3_DOCKER_HOME, { recursive: true })
const STATE = join(OUT, 'state.json')
const NET = `${PREFIX}-int`
const BROKER = `${PREFIX}-broker`
const BROKER_IMAGE = 'node:24-bookworm-slim' // already present on the host; used read-only, never pulled or removed by this spike
const PORT = 18089
const args = process.argv.slice(2)
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d }
const flag = (k) => args.includes(`--${k}`)
const state = () => (existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : {})
const saveState = (s) => writeFileSync(STATE, JSON.stringify(s, null, 2))
const now = () => new Date().toISOString()

const TB2 = { repo: 'harbor-framework/terminal-bench-2', commit: '69671fbaac6d67a7ef0dfec016cc38a64ef7a77c' }
const TB2_FILES = {
  'fix-git': [['environment/Dockerfile', '58daa5a1c0d405b8ece8d806636202c3122d8d51'], ['environment/resources/patch_files/about.md', '7561d9eea0b5acae867453d9581ae0b28eca99a7'], ['environment/resources/patch_files/default.html', 'cff5b5e3eb1946c84586040dd9674a720873ed26'], ['environment/setup.sh', 'e0ac882d24d91d3714a0e61186080ffafffdf738'], ['instruction.md', 'e925a7ae1ea325561eb98ceb6d81878c5d23d6df'], ['solution/solve.sh', 'cb7ca2643d3a3da2bddd911428c06ed1a86b4f3a'], ['task.toml', 'b4773d624c85cd76fc70331a0cba831c5fff02cd'], ['tests/test.sh', 'cb4a41a45e4b23f4d1f1392fd68f6e47c5dbbf57'], ['tests/test_outputs.py', '9a7036348fcc8f7f20be4dca754df67768d4e909']],
  'regex-log': [['environment/Dockerfile', '4c9e232ed0c1fe5bc88a37e9ea1a7de48f222ef0'], ['instruction.md', 'ab7f39b6e55776d9597657a435f902705c69450e'], ['solution/solve.sh', '036acdf6b2ea66b34149a9a0336e7b9aed970a0d'], ['task.toml', 'd85a1eedfe135e218d068aa312e81d34bcbd70a5'], ['tests/test.sh', 'cb4a41a45e4b23f4d1f1392fd68f6e47c5dbbf57'], ['tests/test_outputs.py', '38c51719f480d2e852262ed2453842d5ea1ca79f']],
  'log-summary-date-ranges': [['environment/Dockerfile', '3bd9a8c762cb2e58775f17861b648222b50664e9'], ['environment/log_generator_deterministic.py', '65e71634b2e9585e9bbe7f15b1a706bd93676c72'], ['instruction.md', '43fca5003995e5844f3ea6c388bf568d72f7b08e'], ['solution/solve.sh', '602d816c2d0c79abaf873c230f720748f8bfcdfa'], ['task.toml', '6b3c1393545961e44ae3a844095d1d0049ebc4d6'], ['tests/test.sh', 'cb4a41a45e4b23f4d1f1392fd68f6e47c5dbbf57'], ['tests/test_outputs.py', 'c245058c3fe2b2fa3687f2b14e72c256ad8558da']],
}
const HARBOR_CLONE = join(process.env.HENIOCHOS_AUDIT_ROOT || join('/Users', 'stevenvitali', 'heniochos-audits'), 'harbor-framework__harbor')
const gitBlobSha = (buf) => createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${buf.length}\0`), buf])).digest('hex')

async function prepare() {
  const s = state()
  mkdirSync(join(OUT, 'tasks'), { recursive: true })
  for (const [task, files] of Object.entries(TB2_FILES)) {
    for (const [f, blob] of files) {
      const dst = join(OUT, 'tasks', task, f)
      if (existsSync(dst)) continue
      const r = await fetch(`https://raw.githubusercontent.com/${TB2.repo}/${TB2.commit}/${task}/${f}`)
      const b = Buffer.from(await r.arrayBuffer())
      if (gitBlobSha(b) !== blob) throw new Error(`blob mismatch ${task}/${f}`)
      mkdirSync(dirname(dst), { recursive: true }); writeFileSync(dst, b)
    }
  }
  const sv = join(OUT, 'tasks', 'separate-verifier-environment')
  if (!existsSync(sv)) cpSync(join(HARBOR_CLONE, 'examples/tasks/separate-verifier-environment'), sv, { recursive: true })
  // Claude Code 2.1.301 native linux-arm64 binary (npm optional dependency of @anthropic-ai/claude-code@2.1.301)
  const bin = join(OUT, 'bin')
  if (!existsSync(join(bin, 'package', 'claude'))) {
    mkdirSync(bin, { recursive: true })
    const p = await sh('npm', ['pack', '@anthropic-ai/claude-code-linux-arm64@2.1.301', '--pack-destination', bin, '--json'], { env: { HOME: join(OUT, 'npm-home') } })
    const meta = JSON.parse(p.stdout)[0]
    if (meta.shasum !== '0c116ecacf9f87a6848e7dc40d90841beacfa45b') throw new Error('claude-code-linux-arm64 shasum mismatch')
    await must(await sh('tar', ['-xzf', join(bin, meta.filename), '-C', bin]), 'untar claude')
    s.claudeBinShasum = meta.shasum
  }
  s.pulled ??= []
  for (const img of ['python:3.13-slim-bookworm', 'ubuntu:24.04']) {
    if ((await docker(['image', 'inspect', img])).code !== 0) { await must(await docker(['pull', img], { timeoutMs: 900_000 }), `pull ${img}`); s.pulled.push(img) }
  }
  s.images = {}; s.unbuildable = {}
  for (const task of ['fix-git', 'regex-log', 'log-summary-date-ranges', 'separate-verifier-environment']) {
    const dir = join(OUT, 'tasks', task)
    const c = await importHarborTask(dir, { source: task === 'separate-verifier-environment' ? { repo: 'harbor-framework/harbor', commit: '96ff9c6db90cc015f0fc0987d896670c9c5f1fad', path: 'examples/tasks/' + task } : { repo: TB2.repo, commit: TB2.commit, path: task } })
    writeFileSync(join(dir, '..', `${task}.case.json`), JSON.stringify(c, null, 2))
    const tag = `${PREFIX}/task-${task}:${c.caseId.slice(7, 19)}`
    const t0 = Date.now()
    const b = await docker(['build', '-q', '--label', LABEL, '-t', tag, join(dir, 'environment')], { timeoutMs: 900_000 })
    if (b.code !== 0) { s.unbuildable[task] = { at: now(), code: b.code, tail: b.stderr.split('\n').filter((l) => /not found|fatal|returned a non-zero/i.test(l)).slice(0, 4), prebuiltImage: c.environment.prebuiltImage }; continue }
    const insp = JSON.parse((await docker(['image', 'inspect', tag])).stdout)[0]
    s.images[task] = { tag, id: insp.Id, arch: insp.Architecture, workdir: insp.Config.WorkingDir || '/', size: insp.Size, buildMs: Date.now() - t0 }
  }
  if ((await docker(['network', 'inspect', NET])).code !== 0) await must(await docker(['network', 'create', '--internal', '--label', LABEL, NET]), 'network')
  s.adminToken ??= randomBytes(16).toString('hex')
  saveState(s)
  console.log(JSON.stringify({ images: s.images, unbuildable: s.unbuildable, pulled: s.pulled, network: NET }, null, 1))
}

async function prepareProbe() {
  const s = state()
  const dir = join(OUT, 'tasks', 'compaction-probe')
  cpSync(join(SPIKE, 'inputs', 'tasks', 'compaction-probe'), dir, { recursive: true })
  const c = await importHarborTask(dir, { source: { repo: 'local:spikes/E3-harbor-trials', path: 'inputs/tasks/compaction-probe' } })
  writeFileSync(join(OUT, 'tasks', 'compaction-probe.case.json'), JSON.stringify(c, null, 2))
  const tag = `${PREFIX}/task-compaction-probe:${c.caseId.slice(7, 19)}`
  await must(await docker(['build', '-q', '--label', LABEL, '-t', tag, join(dir, 'environment')], { timeoutMs: 900_000 }), 'build probe')
  const insp = JSON.parse((await docker(['image', 'inspect', tag])).stdout)[0]
  s.images['compaction-probe'] = { tag, id: insp.Id, arch: insp.Architecture, workdir: insp.Config.WorkingDir || '/', size: insp.Size }
  saveState(s)
  console.log(JSON.stringify({ case: c.caseId, issues: c.issues, image: s.images['compaction-probe'] }))
}

async function broker() {
  const s = state()
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY not loaded (run with node --env-file=.env)')
  mkdirSync(join(OUT, 'broker'), { recursive: true })
  await docker(['rm', '-f', BROKER])
  const cap = opt('batch-cap', '12')
  const { spawn } = await import('node:child_process')
  const p = spawn('docker', ['run', '-i', '--rm', '--name', BROKER, '--label', LABEL, '-p', `127.0.0.1:${PORT}:8080`,
    '-e', `E3_ADMIN_TOKEN=${s.adminToken}`, '-e', `E3_BATCH_CAP_USD=${cap}`,
    '-v', `${join(SPIKE, 'lib', 'broker.mjs')}:/srv/broker.mjs:ro`, '-v', `${join(OUT, 'broker')}:/out`, BROKER_IMAGE, 'node', '/srv/broker.mjs'],
  { env: { PATH: '/usr/local/bin:/usr/bin:/bin', HOME: process.env.E3_DOCKER_HOME }, stdio: ['pipe', 'inherit', 'inherit'] })
  p.stdin.write(process.env.ANTHROPIC_API_KEY + '\n') // stdin only; the key is never in argv, the container env or a file
  delete process.env.ANTHROPIC_API_KEY
  for (let i = 0; i < 40; i++) { await new Promise((r) => setTimeout(r, 500)); if ((await docker(['inspect', BROKER])).code === 0) break }
  await must(await docker(['network', 'connect', NET, BROKER]), 'connect broker')
  console.log(`${now()} broker up on 127.0.0.1:${PORT} and ${NET} as ${BROKER}; batch cap USD ${cap}`)
  p.on('close', (code) => { console.log(`${now()} broker exited ${code}`); process.exit(0) })
  process.on('SIGTERM', () => p.stdin.end())
}

async function admin(path, body) {
  const s = state()
  const r = await fetch(`http://127.0.0.1:${PORT}/_admin/${path}`, { method: body ? 'POST' : 'GET', headers: { 'x-admin-token': s.adminToken, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
  return r.json()
}

async function probe() {
  const s = state()
  const img = s.images['log-summary-date-ranges'].tag
  const name = `${PREFIX}-probe`
  await docker(['rm', '-f', name])
  await must(await docker(['run', '-d', '--name', name, '--label', LABEL, '--network', NET, img, 'sleep', '600']), 'probe ctr')
  const py = (code) => docker(['exec', name, 'python3', '-c', code], { timeoutMs: 30_000 })
  const res = {}
  res.dnsExternal = (await py("import socket\ntry:\n print(socket.gethostbyname('api.anthropic.com'))\nexcept Exception as e: print('ERR', type(e).__name__)")).stdout.trim()
  res.tcpExternal = (await py("import socket\ns=socket.socket();s.settimeout(5)\ntry:\n s.connect(('1.1.1.1',443));print('CONNECTED')\nexcept Exception as e: print('ERR', type(e).__name__, e)")).stdout.trim()
  res.hostDockerInternal = (await py("import socket\ntry:\n print(socket.gethostbyname('host.docker.internal'))\nexcept Exception as e: print('ERR', type(e).__name__)")).stdout.trim()
  res.brokerUnknownToken = (await py("import urllib.request as u\nr=u.Request('http://e3spike-broker:8080/v1/models',headers={'x-api-key':'nope'})\ntry:\n print(u.urlopen(r,timeout=5).status)\nexcept Exception as e: print(getattr(e,'code',None), e.headers.get('heniochos-refusal') if hasattr(e,'headers') else e)")).stdout.trim()
  const tok = 'e3s-probe-' + randomBytes(6).toString('hex')
  await admin('session', { token: tok, trial: 'probe', capUsd: 0.01 })
  res.brokerBadPath = (await py(`import urllib.request as u\nr=u.Request('http://e3spike-broker:8080/v1/files',headers={'x-api-key':'${tok}'})\ntry:\n print(u.urlopen(r,timeout=5).status)\nexcept Exception as e: print(getattr(e,'code',None), e.headers.get('heniochos-refusal'))`)).stdout.trim()
  res.brokerModels = (await py(`import urllib.request as u, json\nr=u.Request('http://e3spike-broker:8080/v1/models?limit=100',headers={'x-api-key':'${tok}','anthropic-version':'2023-06-01'})\nd=json.load(u.urlopen(r,timeout=15))\nprint(json.dumps(sorted(m['id'] for m in d.get('data',[]))))`)).stdout.trim()
  await docker(['rm', '-f', name])
  res.at = now()
  writeFileSync(join(OUT, 'probe.json'), JSON.stringify(res, null, 1))
  console.log(JSON.stringify(res, null, 1))
}

async function trialOnce({ task, arm, model, cap, lockdown, verifyMode, rep }) {
  const s = state()
  const dir = join(OUT, 'tasks', task)
  const c = JSON.parse(readFileSync(join(OUT, 'tasks', `${task}.case.json`), 'utf8'))
  const img = s.images[task]
  const trialId = `${task.slice(0, 12)}-${arm}${lockdown ? '-ld' : ''}-${Date.now().toString(36)}-${randomBytes(2).toString('hex')}`
  const tdir = join(OUT, 'trials', trialId); mkdirSync(tdir, { recursive: true })
  const token = `e3s-${randomBytes(12).toString('hex')}`
  const workdir = c.environment.workdir || img.workdir || '/'
  const correlate = { experiment: 'e3-spike', cell: `${arm}|${model ?? '-'}|${lockdown ? 'lockdown' : 'default'}|${opt('claude-env', '') || '-'}`, trial: trialId, case: c.caseId }
  const run = new RunStream(join(tdir, 'run.jsonl'), { participantClass: arm === 'claude' || arm === 'msa' ? 'hosted' : 'native', participant: arm, correlate, environment: { image: img.tag, imageId: img.id, arch: img.arch }, effectiveEnvelope: { maxTurns: 30, costUsd: cap, wallMs: 600_000 } })
  run.append('ledger.run.started', 'mediated', {})
  if (cap > 0) await admin('session', { token, trial: trialId, capUsd: cap })
  const subject = `${PREFIX}-subj-${trialId}`.toLowerCase()
  const runArgs = ['run', '-d', '--name', subject, '--label', LABEL, '--label', `e3.trial=${trialId}`, '--network', NET, '--cpus', String(c.environment.cpus ?? 1), '--memory', `${c.environment.memoryMb ?? 2048}m`]
  if (lockdown) runArgs.push('--cap-drop', 'ALL', '--security-opt', 'no-new-privileges')
  if (arm === 'claude') runArgs.push('-v', `${join(OUT, 'bin', 'package', 'claude')}:/opt/claude/claude:ro`)
  let subjectName = subject, res = {}
  const tStart = Date.now()
  if (arm !== 'msa') await must(await docker([...runArgs, img.tag, 'sleep', '7200']), 'subject container')
  const wallMs = 600_000
  if (arm === 'oracle') {
    await docker(['exec', subject, 'mkdir', '-p', '/solution'])
    await docker(['cp', join(dir, 'solution') + '/.', `${subject}:/solution`])
    const r = await docker(['exec', '-w', workdir, subject, 'bash', '/solution/solve.sh'], { timeoutMs: wallMs })
    run.append('effects.effect.settled', 'mediated', { tool: 'oracle', exit: r.code, ms: Math.round(r.ms) })
    res.outcome = { kind: 'completed', reason: 'answered', cause: 'subject' }
  } else if (arm === 'nop') {
    res.outcome = { kind: 'completed', reason: 'answered', cause: 'subject' }
  } else if (arm === 'mini') {
    res = await runMiniAgent({ brokerUrl: `http://127.0.0.1:${PORT}`, token, model, container: subject, workdir, instruction: c.instruction, maxTurns: 30, maxTokens: 8192, wallMs, run })
    writeFileSync(join(tdir, 'atif.json'), JSON.stringify(atifFromMiniAgent({ trialId, model, instruction: c.instruction, steps: res.steps }), null, 1))
  } else if (arm === 'claude') {
    const extraEnv = Object.fromEntries((opt('claude-env', '') || '').split(',').filter(Boolean).map((kv) => kv.split('=')))
    res = await runClaude({ container: subject, workdir, instruction: c.instruction, model, token, maxTurns: 30, wallMs, run, extraEnv })
    writeFileSync(join(tdir, 'claude.stream.jsonl'), res.msgs.map((m) => JSON.stringify(m)).join('\n'))
    writeFileSync(join(tdir, 'atif.json'), JSON.stringify(atifFromClaude({ trialId, model, instruction: c.instruction, msgs: res.msgs, version: res.init?.claude_code_version }), null, 1))
  } else if (arm === 'msa') {
    res = await runMsa({ spikeDir: SPIKE, outDir: tdir, image: img.tag, workdir, instruction: c.instruction, model: `anthropic/${model}`, token, apiBase: `http://127.0.0.1:${PORT}`, network: NET, trialId, stepLimit: 30, costLimit: cap, wallMs, maxTokens: 8192, run })
    subjectName = res.res?.container_id ?? null
  }
  const agentEnd = Date.now()
  const egress = cap > 0 ? await admin(`session/${token}`) : null
  const runTerminal = run.close(`ledger.run.${res.outcome.kind}`, { outcome: res.outcome, wallMs: agentEnd - tStart, egress: egress && { spentUsd: egress.spent, calls: egress.calls, refused: egress.refused } })
  // Scoring run: its own stream, caused by the subject run's terminal event (E3 answer to E2 OQ4).
  const scoring = new RunStream(join(tdir, 'scoring.jsonl'), { runClass: 'scoring', scorer: { id: 'harbor-reward-file', version: '0.24.0-contract', mode: verifyMode }, correlate, causes: [runTerminal], target: runTerminal })
  scoring.append('ledger.run.started', 'mediated', {})
  let score
  if (!subjectName) score = { outcome: 'not-scorable', reason: 'no_subject_environment', cause: 'infrastructure' }
  else score = await verify({ c, taskDir: dir, subject: subjectName, envImage: img.tag, mode: verifyMode, trialId, timeoutSec: Math.min(c.verifier.timeoutSec, 900) })
  const scoreRef = scoring.append('evals.score.recorded', 'mediated', { target: runTerminal, outcome: score.outcome, rewards: score.rewards, reason: score.reason, cause: score.cause, scale: c.verifier.scale, facts: score.facts })
  const scoringTerminal = scoring.close('ledger.run.completed', { ms: score.ms })
  score.runRef = { run: scoring.runId, scoreEvent: scoreRef }
  const settleMs = Date.now() - agentEnd
  // participant-reported usage
  let reported = null
  if (arm === 'mini') reported = res.steps.reduce((a, st) => ({ input: a.input + (st.usage?.input_tokens || 0), cacheWrite: a.cacheWrite + (st.usage?.cache_creation_input_tokens || 0), cacheRead: a.cacheRead + (st.usage?.cache_read_input_tokens || 0), output: a.output + (st.usage?.output_tokens || 0), calls: a.calls + 1 }), { input: 0, cacheWrite: 0, cacheRead: 0, output: 0, calls: 0 })
  if (arm === 'claude' && res.result) reported = { costUsd: res.result.total_cost_usd, numTurns: res.result.num_turns, usage: res.result.usage, subtype: res.result.subtype }
  if (arm === 'msa' && res.res) reported = { costUsd: res.res.cost, calls: res.res.n_calls, exitStatus: res.res.exit_status }
  const turns = arm === 'mini' ? res.steps.map((st) => ({ model: st.model })) : []
  const rollout = rolloutRecord({ c, trial: { id: trialId, arm, rep, correlate }, participant: { class: arm === 'claude' || arm === 'msa' ? 'hosted' : 'native', name: arm, model, version: res.init?.claude_code_version ?? (arm === 'msa' ? 'mini-swe-agent 2.4.6' : null), mediation: arm === 'mini' ? 'mediated' : 'reported' }, outcome: res.outcome, score, egress: egress && { spentUsd: egress.spent, calls: egress.calls }, reported, turns, atifRef: existsSync(join(tdir, 'atif.json')) ? 'atif.json' : (arm === 'msa' ? 'msa.atif.json' : null) })
  writeFileSync(join(tdir, 'rollout.json'), JSON.stringify(rollout, null, 1))
  // teardown: remove the subject container (and mini-swe-agent's own container)
  for (const n of new Set([subject, subjectName].filter(Boolean))) await docker(['rm', '-f', n])
  const row = { at: now(), trialId, task, arm, model: model ?? null, cap, lockdown: !!lockdown, verifyMode, rep, outcome: res.outcome, score: { outcome: score.outcome, rewards: score.rewards, reason: score.reason, cause: score.cause, ms: score.ms, testMs: score.facts?.testMs, artifacts: score.facts?.artifacts }, agentMs: agentEnd - tStart, settleMs, egress: egress && { spentUsd: egress.spent, calls: egress.calls, refused: egress.refused }, reported, scoringTerminal }
  appendFileSync(join(OUT, 'summary.jsonl'), JSON.stringify(row) + '\n')
  console.log(JSON.stringify({ trialId, outcome: res.outcome.kind, score: score.outcome, rewards: score.rewards, reason: score.reason, agentMs: row.agentMs, settleMs, egress: row.egress }))
  return row
}

async function trial() {
  const task = opt('task'), arm = opt('arm'), reps = Number(opt('reps', '1')), conc = Number(opt('concurrency', '1'))
  const model = opt('model', arm === 'oracle' || arm === 'nop' ? null : 'claude-haiku-5-5')
  const cap = Number(opt('cap', arm === 'oracle' || arm === 'nop' ? '0' : '0.40'))
  const c = JSON.parse(readFileSync(join(OUT, 'tasks', `${task}.case.json`), 'utf8'))
  const verifyMode = opt('verify-mode', c.verifier.mode === 'separate' ? 'separate' : (flag('lockdown') ? 'snapshot' : 'shared-live'))
  const jobs = Array.from({ length: reps }, (_, i) => i + 1)
  const workers = Array.from({ length: Math.min(conc, reps) }, async () => { while (jobs.length) { const rep = jobs.shift(); try { await trialOnce({ task, arm, model, cap, lockdown: flag('lockdown'), verifyMode, rep }) } catch (e) { console.error('trial error', e.message); appendFileSync(join(OUT, 'summary.jsonl'), JSON.stringify({ at: now(), task, arm, rep, error: String(e.message).slice(0, 300) }) + '\n') } } })
  await Promise.all(workers)
}

async function validate() {
  const items = []
  for (const t of readdirSync(join(OUT, 'trials'))) {
    if (existsSync(join(OUT, 'trials', t, 'atif.json'))) items.push({ kind: 'atif', path: join(OUT, 'trials', t, 'atif.json') })
    if (existsSync(join(OUT, 'trials', t, 'msa.traj.json'))) items.push({ kind: 'msa', path: join(OUT, 'trials', t, 'msa.traj.json') })
  }
  const r = await sh(join(SPIKE, '.venv/bin/python'), [join(SPIKE, 'inputs/validate_atif.py')], { input: JSON.stringify(items), env: { HOME: join(OUT, 'py-home'), PYTHONDONTWRITEBYTECODE: '1' } })
  writeFileSync(join(OUT, 'atif-validation.jsonl'), r.stdout)
  console.log(r.stdout, r.stderr.slice(-500))
}

async function analyze() {
  const rows = readFileSync(join(OUT, 'summary.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((r) => !r.error)
  const calls = readFileSync(join(OUT, 'broker', 'egress.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((r) => r.kind === 'call')
  const med = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? (b.length % 2 ? b[(b.length - 1) / 2] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2) : null }
  const groups = {}
  for (const r of rows) { const k = [r.task, r.arm, r.model ?? '-', r.lockdown ? 'lockdown' : 'default', r.verifyMode, r.cap === 0.0005 ? 'gate-test' : '', (r.trialId || '').startsWith('compaction') ? 'probe' : ''].join(' | '); (groups[k] ??= []).push(r) }
  const out = []
  for (const [k, g] of Object.entries(groups)) {
    const scored = g.filter((r) => r.score.outcome === 'scored'), ns = g.length - scored.length
    out.push({ cell: k, n: g.length, scored: scored.length, notScorable: ns, rewardMean: scored.length ? scored.reduce((a, r) => a + (r.score.rewards?.reward ?? 0), 0) / scored.length : null,
      outcomes: Object.entries(g.reduce((a, r) => { const o = `${r.outcome?.kind}/${r.outcome?.cause}`; a[o] = (a[o] || 0) + 1; return a }, {})).map(([o, n]) => `${o}×${n}`).join(' '),
      agentMsMedian: med(g.map((r) => r.agentMs)), agentMsMin: Math.min(...g.map((r) => r.agentMs)), agentMsMax: Math.max(...g.map((r) => r.agentMs)),
      settleMsMedian: med(g.map((r) => r.settleMs)), settleMsMax: Math.max(...g.map((r) => r.settleMs)), testMsMedian: med(g.map((r) => r.score.testMs).filter((x) => x != null)),
      egressUsdSum: g.reduce((a, r) => a + (r.egress?.spentUsd || 0), 0), egressCallsMedian: med(g.map((r) => r.egress?.calls ?? 0)), refused: g.reduce((a, r) => a + (r.egress?.refused || 0), 0) })
  }
  const byTrial = {}
  for (const c of calls) { const t = (byTrial[c.trial] ??= { in: 0, cw: 0, cr: 0, out: 0, usd: 0, n: 0 }); const u = c.usage || {}; t.in += u.input_tokens || 0; t.cw += u.cache_creation_input_tokens || 0; t.cr += u.cache_read_input_tokens || 0; t.out += u.output_tokens || 0; t.usd += c.costUsd || 0; t.n++ }
  const recon = rows.filter((r) => r.reported && byTrial[r.trialId]).map((r) => {
    const e = byTrial[r.trialId]
    if (r.arm === 'mini') return { trial: r.trialId, arm: r.arm, reportedTokens: [r.reported.input, r.reported.cacheWrite, r.reported.cacheRead, r.reported.output], egressTokens: [e.in, e.cw, e.cr, e.out], match: r.reported.input === e.in && r.reported.output === e.out && r.reported.cacheRead === e.cr }
    if (r.arm === 'msa') return { trial: r.trialId, arm: r.arm, reportedUsd: r.reported.costUsd, egressUsd: e.usd, reportedCalls: r.reported.calls, egressCalls: e.n, absDiff: Math.abs((r.reported.costUsd || 0) - e.usd) }
    return { trial: r.trialId, arm: r.arm, reportedUsd: r.reported.costUsd, egressUsd: e.usd, absDiff: Math.abs((r.reported.costUsd || 0) - e.usd) }
  })
  const total = calls.reduce((a, c) => a + (c.costUsd || 0), 0)
  const res = { cells: out, reconciliation: recon, egress: { calls: calls.length, totalUsd: total, byModel: calls.reduce((a, c) => { a[c.model] = (a[c.model] || 0) + (c.costUsd || 0); return a }, {}), estimated: calls.filter((c) => c.provenance !== 'measured').length } }
  writeFileSync(join(OUT, 'analysis.json'), JSON.stringify(res, null, 1))
  console.log(JSON.stringify(res, null, 1))
}

async function cleanup() {
  const s = state()
  const ls = (await docker(['ps', '-aq', '--filter', `label=${LABEL}`])).stdout.split('\n').filter(Boolean)
  for (const id of ls) await docker(['rm', '-f', id])
  await docker(['network', 'rm', NET])
  const imgs = (await docker(['images', '--filter', `label=${LABEL}`, '--format', '{{.Repository}}:{{.Tag}} {{.ID}}'])).stdout.split('\n').filter(Boolean)
  for (const l of imgs) { const [ref] = l.split(' '); if (ref.startsWith(`${PREFIX}/`)) await docker(['rmi', '-f', ref]) }
  for (const img of s.pulled ?? []) await docker(['rmi', img])
  const left = { containers: (await docker(['ps', '-a', '--filter', `label=${LABEL}`, '--format', '{{.Names}}'])).stdout.trim(), images: (await docker(['images', '--format', '{{.Repository}}:{{.Tag}}'])).stdout.split('\n').filter((x) => x.startsWith(PREFIX) || (s.pulled ?? []).includes(x)), networks: (await docker(['network', 'ls', '--format', '{{.Name}}'])).stdout.split('\n').filter((x) => x.startsWith(PREFIX)) }
  console.log(JSON.stringify({ removedContainers: ls.length, removedImages: imgs.length, pulledRemoved: s.pulled ?? [], left }, null, 1))
}

const cmd = args[0]
const table = { prepare, 'prepare-probe': prepareProbe, broker, probe, trial, validate, analyze, cleanup }
if (!table[cmd]) { console.error('usage: node run.mjs prepare|broker|probe|trial|validate|cleanup'); process.exit(2) }
await table[cmd]()
