// THROWAWAY (E3 spike). Harbor task directory -> Heniochos-shaped case record.
// Reads task.toml with a TOML parser only; no Harbor or Python code is involved.
import { readFile, readdir, stat } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join, relative } from 'node:path'
import { parse as parseToml } from 'smol-toml'

async function walk(dir, base = dir, out = []) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) await walk(p, base, out)
    else if (e.isFile()) out.push(relative(base, p))
  }
  return out.sort()
}

const sha256 = (b) => createHash('sha256').update(b).digest('hex')

// Canonical case digest: sha256 over "path\0sha256(content)\n" lines, sorted by path.
export async function taskDigest(dir) {
  const files = await walk(dir)
  const lines = []
  for (const f of files) lines.push(`${f}\0${sha256(await readFile(join(dir, f)))}\n`)
  return { digest: 'sha256:' + sha256(lines.join('')), files }
}

const CANARY = /canary GUID|SHOULD NEVER APPEAR IN TRAINING CORPORA/i

export async function importHarborTask(dir, { source } = {}) {
  const issues = []
  const raw = await readFile(join(dir, 'task.toml'), 'utf8')
  const t = parseToml(raw)
  const known = new Set(['schema_version', 'version', 'task', 'metadata', 'verifier', 'agent', 'environment', 'solution', 'source', 'multi_step_reward_strategy', 'steps', 'artifacts'])
  for (const k of Object.keys(t)) if (!known.has(k)) issues.push({ level: 'warn', code: 'unknown_key', key: k })
  const schemaVersion = t.schema_version ?? null
  if (!schemaVersion) issues.push({ level: 'info', code: 'schema_version_absent', detail: 'pre-1.x task; legacy fields mapped' })
  const env = t.environment ?? {}
  const ver = t.verifier ?? {}
  const verEnv = ver.environment ?? null
  // Harbor: explicit mode wins; a [verifier.environment] implies separate; otherwise shared.
  const verifierMode = ver.environment_mode ?? (verEnv ? 'separate' : 'shared')
  const legacyNet = env.allow_internet === undefined ? undefined : (env.allow_internet ? 'public' : 'no-network')
  const envNet = env.network_mode ?? legacyNet ?? 'public'
  if (env.allow_internet !== undefined) issues.push({ level: 'warn', code: 'deprecated_allow_internet' })
  for (const k of ['memory', 'storage']) if (env[k] !== undefined) issues.push({ level: 'warn', code: 'deprecated_size_field', key: k })
  if (t.steps?.length) issues.push({ level: 'error', code: 'multi_step_unsupported_in_spike' })
  const has = async (p) => stat(join(dir, p)).then(() => true, () => false)
  const instruction = await readFile(join(dir, 'instruction.md'), 'utf8')
  const { digest, files } = await taskDigest(dir)
  let canary = false
  for (const f of files) if (CANARY.test(await readFile(join(dir, f), 'utf8').catch(() => ''))) { canary = true; break }
  return {
    schema: 'e3spike/case@0',
    caseId: digest,                                   // content digest of the whole task directory
    source: { kind: 'harbor-task', name: t.task?.name ?? null, ...source, schemaVersion },
    instruction,
    environment: {
      dockerfile: (await has('environment/Dockerfile')) ? 'environment/Dockerfile' : null,
      prebuiltImage: env.docker_image ?? null,
      workdir: env.workdir ?? null,
      network: envNet,
      cpus: env.cpus ?? null, memoryMb: env.memory_mb ?? null,
      os: env.os ?? 'linux',
    },
    agent: { timeoutSec: t.agent?.timeout_sec ?? null, user: t.agent?.user ?? null },
    verifier: {
      kind: 'harbor-reward-file',
      mode: verifierMode,
      timeoutSec: ver.timeout_sec ?? 600,
      network: verEnv?.network_mode ?? ver.network_mode ?? (verifierMode === 'separate' ? envNet : 'public'),
      image: verEnv?.docker_image ?? null,
      testsDockerfile: (await has('tests/Dockerfile')) ? 'tests/Dockerfile' : null,
      env: ver.env ?? {},
      artifacts: t.artifacts ?? [],
      // Harbor rewards carry no declared scale; the importer must supply one (E1 F13). These tasks write 0/1.
      scale: { kind: 'binary', key: 'reward', pass: 1 },
    },
    oracle: (await has('solution/solve.sh')) ? 'solution/solve.sh' : null,
    contamination: { canary },                       // benchmark canary present: never export for training
    issues,
  }
}
