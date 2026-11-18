// THROWAWAY (E3 spike). Harbor reward-file verifier contract, run by a Heniochos-shaped runner.
// Modes: 'shared-live' (Harbor shared: same container, verifier-phase network), 'snapshot'
// (docker commit of the subject container -> fresh container with full caps), 'separate'
// (fresh verifier container; only declared artifacts copied in).
import { docker, must, LABEL, PREFIX } from './docker.mjs'
import { mkdtempSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const NET = { public: 'bridge', 'no-network': 'none' }

function parseRewards(json, txt) {
  // Harbor: reward.json preferred when present; a flat object of finite numbers; else reward.txt with one finite number.
  if (json != null) {
    let o; try { o = JSON.parse(json) } catch { return { ok: false, reason: 'reward_json_unparseable' } }
    if (!o || typeof o !== 'object' || Array.isArray(o)) return { ok: false, reason: 'reward_json_not_object' }
    for (const [k, v] of Object.entries(o)) if (typeof v !== 'number' || !Number.isFinite(v)) return { ok: false, reason: 'reward_json_non_finite', key: k }
    return { ok: true, rewards: o, file: 'reward.json' }
  }
  if (txt != null) {
    const s = txt.trim(); const v = Number(s)
    if (!s || !Number.isFinite(v)) return { ok: false, reason: 'reward_txt_invalid' }
    return { ok: true, rewards: { reward: v }, file: 'reward.txt' }
  }
  return { ok: false, reason: 'reward_missing' }
}

async function readIf(ctr, path) { const r = await docker(['exec', ctr, 'cat', path]); return r.code === 0 ? r.stdout : null }

export async function verify({ c, taskDir, subject, envImage, mode, trialId, timeoutSec }) {
  const t0 = Date.now()
  let target = subject, cleanup = []
  const facts = { mode }
  try {
    if (mode === 'shared-live') {
      if (c.verifier.network === 'public') { const r = await docker(['network', 'connect', 'bridge', subject]); facts.netConnect = r.code }
    } else if (mode === 'snapshot' || mode === 'separate') {
      let image
      if (mode === 'snapshot') {
        image = `${PREFIX}/snap:${trialId}`.toLowerCase()
        await must(await docker(['commit', '--pause=true', subject, image]), 'docker commit')
        cleanup.push(['rmi', image])
      } else if (c.verifier.testsDockerfile) {
        image = `${PREFIX}/verifier:${c.caseId.slice(7, 19)}`
        await must(await docker(['build', '-q', '--label', LABEL, '-t', image, '-f', join(taskDir, 'tests/Dockerfile'), join(taskDir, 'tests')], { timeoutMs: 600_000 }), 'verifier build')
      } else image = c.verifier.image ?? envImage
      const name = `${PREFIX}-ver-${trialId}`.toLowerCase()
      const net = mode === 'snapshot' ? (NET[c.verifier.network] ?? 'bridge') : (NET[c.verifier.network] ?? 'none')
      await must(await docker(['run', '-d', '--name', name, '--label', LABEL, '--network', net, image, 'sleep', '3600']), 'verifier container')
      cleanup.push(['rm', '-f', name]); target = name
      if (mode === 'separate') {
        // copy only declared artifacts: the /logs/artifacts convention dir plus [artifacts] paths
        const tmp = mkdtempSync(join(tmpdir(), 'e3art-'))
        const paths = ['/logs/artifacts', ...c.verifier.artifacts]
        facts.artifacts = []
        for (const p of paths) {
          const dst = join(tmp, String(facts.artifacts.length))
          const r = await docker(['cp', `${subject}:${p}`, dst])
          if (r.code === 0 && existsSync(dst)) {
            await docker(['exec', target, 'mkdir', '-p', p.replace(/\/[^/]*$/, '') || '/'])
            const r2 = await docker(['cp', dst, `${target}:${p}`])
            facts.artifacts.push({ path: p, copied: r2.code === 0 })
          } else facts.artifacts.push({ path: p, copied: false })
        }
        rmSync(tmp, { recursive: true, force: true })
      }
    }
    // clear stale reward files, then stage tests unless a tests image already holds them
    await docker(['exec', target, 'sh', '-c', 'rm -f /logs/verifier/reward.json /logs/verifier/reward.txt; mkdir -p /logs/verifier'])
    if (!(mode === 'separate' && c.verifier.testsDockerfile)) {
      await docker(['exec', target, 'sh', '-c', 'rm -rf /tests && mkdir -p /tests'])
      await must(await docker(['cp', join(taskDir, 'tests') + '/.', `${target}:/tests`]), 'stage tests')
    }
    const envArgs = Object.entries(c.verifier.env || {}).flatMap(([k, v]) => ['-e', `${k}=${v}`])
    const tv = Date.now()
    const r = await docker(['exec', ...envArgs, target, 'bash', '/tests/test.sh'], { timeoutMs: timeoutSec * 1000 })
    facts.testExit = r.code; facts.testKilled = r.killed; facts.testMs = Date.now() - tv
    facts.outputTail = (r.stdout + r.stderr).slice(-600)
    if (r.killed) return { outcome: 'not-scorable', reason: 'verifier_timeout', cause: 'instrument', facts, ms: Date.now() - t0 }
    const p = parseRewards(await readIf(target, '/logs/verifier/reward.json'), await readIf(target, '/logs/verifier/reward.txt'))
    if (!p.ok) return { outcome: 'not-scorable', reason: p.reason, cause: 'instrument', facts, ms: Date.now() - t0 }
    return { outcome: 'scored', rewards: p.rewards, file: p.file, facts, ms: Date.now() - t0 }
  } catch (e) {
    facts.error = String(e.message).slice(0, 400)
    return { outcome: 'not-scorable', reason: 'verifier_infrastructure', cause: 'infrastructure', error: facts.error, facts, ms: Date.now() - t0 }
  } finally {
    for (const a of cleanup.reverse()) await docker(a)
  }
}
