// THROWAWAY (E3 spike). mini-swe-agent control arm hosted as a subprocess (Python, uv venv).
import { sh } from './docker.mjs'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

export async function runMsa({ spikeDir, outDir, image, workdir, instruction, model, token, apiBase, network, trialId, stepLimit, costLimit, wallMs, maxTokens, run }) {
  const home = join(outDir, 'home'); mkdirSync(join(home, 'mswea'), { recursive: true })
  const req = {
    image, workdir, instruction, model, token, api_base: apiBase, max_tokens: maxTokens,
    step_limit: stepLimit, cost_limit: costLimit, wall_s: Math.round(wallMs / 1000), traj: join(outDir, 'msa.traj.json'),
    run_args: ['--network', network, '--label', 'heniochos.spike=e3', '--label', `e3.trial=${trialId}`],
  }
  // explicit allowlist: no provider key (the token is a placeholder routed by the broker), isolated HOME
  const env = { HOME: home, MSWEA_GLOBAL_CONFIG_DIR: join(home, 'mswea'), MSWEA_SILENT_STARTUP: '1', MSWEA_CONFIGURED: 'true',
    PYTHONDONTWRITEBYTECODE: '1', LITELLM_LOCAL_MODEL_COST_MAP: 'True', DOCKER_CONFIG: join(home, 'docker') }
  const t0 = Date.now()
  const r = await sh(join(spikeDir, '.venv/bin/python'), [join(spikeDir, 'inputs/msa_driver.py')], { env, input: JSON.stringify(req), timeoutMs: wallMs + 60_000 })
  const line = r.stdout.split('\n').find((l) => l.startsWith('E3RESULT '))
  const res = line ? JSON.parse(line.slice(9)) : null
  run.append('hosting.participant.exited', 'mediated', { exit: r.code, killed: r.killed, ms: Date.now() - t0, stderrBytes: r.stderr.length })
  let outcome
  const es = res?.exit_status
  if (!res) outcome = { kind: 'failed', reason: '_participant_crashed', cause: 'infrastructure', stderr: r.stderr.slice(-400) }
  else if (es === 'Submitted') outcome = { kind: 'completed', reason: 'answered', cause: 'subject', native: es }
  else if (es === 'LimitsExceeded') outcome = { kind: 'budget_exhausted', reason: 'steps_or_cost', cause: 'subject', native: es }
  else if (es === 'TimeExceeded') outcome = { kind: 'budget_exhausted', reason: 'wall_clock', cause: 'subject', native: es }
  else if (es === 'RepeatedFormatError') outcome = { kind: 'failed', reason: 'malformed_output_limit', cause: 'subject', native: es }
  else outcome = { kind: 'failed', reason: 'internal', cause: 'unknown', native: es, error: res.error }
  return { outcome, res, stderrTail: r.stderr.slice(-600), wallMs: Date.now() - t0 }
}
