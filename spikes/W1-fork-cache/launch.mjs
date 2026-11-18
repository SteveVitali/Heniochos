// Throwaway (W1). Starts run.mjs with an explicit environment allowlist (CONVENTIONS §9.3):
// only PATH, HOME and the one credential the chosen provider needs. Never prints values.
import { spawn } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const provider = argv[argv.indexOf('--provider') + 1]
const keyName = provider === 'anthropic' ? 'ANTHROPIC_API_KEY' : provider === 'openai' ? 'OPENAI_API_KEY' : null
const env = { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '' }
if (keyName && process.env[keyName] && !argv.includes('--dry-run')) env[keyName] = process.env[keyName]
const child = spawn(process.execPath, [join(here, 'run.mjs'), ...argv], { env, stdio: 'inherit' })
child.on('exit', (code) => process.exit(code ?? 1))
