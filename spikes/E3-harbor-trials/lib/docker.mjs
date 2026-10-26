// THROWAWAY (E3 spike). Docker CLI wrapper: explicit env allowlist, timeouts, spike labels.
import { spawn } from 'node:child_process'

export const LABEL = 'heniochos.spike=e3'
export const PREFIX = 'e3spike'

// The docker CLI gets only these variables. ANTHROPIC_API_KEY is added ONLY for the one
// `docker run` of the broker container (passed as `-e ANTHROPIC_API_KEY` with no value on argv).
const BASE_ENV = () => ({ PATH: '/usr/local/bin:/usr/bin:/bin:/opt/homebrew/bin', HOME: process.env.E3_DOCKER_HOME })

export function sh(cmd, args, { env = {}, input, timeoutMs = 600_000, onStdout, cwd } = {}) {
  return new Promise((resolve) => {
    const t0 = performance.now()
    const p = spawn(cmd, args, { env: { ...BASE_ENV(), ...env }, cwd, stdio: ['pipe', 'pipe', 'pipe'] })
    let out = '', err = '', killed = false
    const timer = setTimeout(() => { killed = true; p.kill('SIGKILL') }, timeoutMs)
    p.stdout.on('data', (d) => { const s = d.toString(); out += s; onStdout?.(s) })
    p.stderr.on('data', (d) => { err += d.toString() })
    p.on('close', (code, signal) => { clearTimeout(timer); resolve({ code, signal, killed, stdout: out, stderr: err, ms: performance.now() - t0 }) })
    if (input !== undefined) p.stdin.end(input); else p.stdin.end()
  })
}

export const docker = (args, o) => sh('docker', args, o)

export async function must(r, what) {
  if (r.code !== 0) throw new Error(`${what} failed (code ${r.code}${r.killed ? ', killed' : ''}): ${(r.stderr || r.stdout).slice(-800)}`)
  return r
}
