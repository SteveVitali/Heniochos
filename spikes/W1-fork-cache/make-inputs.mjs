// Throwaway (W1). Deterministically generates the fictional inputs for the fork-cache spike.
// No randomness, no secrets, no proprietary material: every word comes from the fixed lists below.
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const dir = join(here, 'inputs')
mkdirSync(dir, { recursive: true })

const nouns = ['lantern', 'harbor', 'ledger', 'orchard', 'compass', 'meadow', 'quarry', 'beacon', 'canal', 'thicket',
  'granary', 'foundry', 'atlas', 'pylon', 'cistern', 'gazebo', 'kiln', 'mesa', 'trellis', 'vault']
const adjs = ['amber', 'brisk', 'cobalt', 'dusky', 'ember', 'frosty', 'gilded', 'hollow', 'ivory', 'jade',
  'keen', 'lunar', 'mossy', 'nimble', 'opal', 'placid', 'quiet', 'russet', 'silver', 'tidal']
const verbs = ['catalogues', 'reconciles', 'inspects', 'archives', 'measures', 'indexes', 'balances', 'charts',
  'collects', 'validates']
const w = (i, list) => list[i % list.length]

// 12 fictional tools with long, deterministic descriptions (the stable tier's tool declarations).
const tools = []
for (let t = 0; t < 12; t++) {
  const name = `${w(t, adjs)}_${w(t * 3 + 1, nouns)}_tool`
  const sentences = []
  for (let s = 0; s < 6; s++) {
    const k = t * 17 + s * 5
    sentences.push(`The ${w(k, adjs)} ${w(k + 2, nouns)} ${w(k + 1, verbs)} every ${w(k + 3, adjs)} ${w(k + 7, nouns)} in the fictional valley of Orvale, ` +
      `returning entry ${k} of the ${w(k + 4, nouns)} register with its ${w(k + 6, adjs)} margin.`)
  }
  tools.push({
    name,
    description: `Fictional tool ${t + 1} of 12 for the W1 cache spike. ` + sentences.join(' '),
    input_schema: {
      type: 'object',
      properties: {
        target: { type: 'string', description: `Which ${w(t + 5, nouns)} to inspect.` },
        depth: { type: 'integer', description: 'How many levels to examine.', minimum: 1, maximum: 5 },
      },
      required: ['target'],
      additionalProperties: false,
    },
  })
}
writeFileSync(join(dir, 'tools.json'), JSON.stringify(tools, null, 2) + '\n')

// The plan-derived system prompt (stable tier): a fictional glossary.
const sys = ['You are a terse assistant in a fictional bookkeeping game set in the valley of Orvale.',
  'Answer every request with the single word OK unless told otherwise.', '', 'Glossary:']
for (let g = 0; g < 48; g++) {
  sys.push(`- ${w(g, adjs)}-${w(g * 7 + 3, nouns)} (${g + 1}): a ${w(g + 9, adjs)} ${w(g + 11, nouns)} that ${w(g, verbs)} the ${w(g + 4, adjs)} ${w(g + 13, nouns)} of district ${g % 9}.`)
}
writeFileSync(join(dir, 'system-stable.txt'), sys.join('\n') + '\n')

// The run's context tier: instructions and a runtime snapshot. {WORKSPACE} differs between the parent and each fresh child.
const ctx = ['Project instructions (fictional AGENTS.md):']
for (let c = 0; c < 14; c++) {
  ctx.push(`${c + 1}. Keep the ${w(c + 2, adjs)} ${w(c + 5, nouns)} records in the ${w(c + 8, nouns)} folder; never rename a ${w(c + 1, adjs)} entry.`)
}
ctx.push('', 'Runtime snapshot: workspace root {WORKSPACE}; sandbox on; network none; platform fictional-os.')
writeFileSync(join(dir, 'context-template.txt'), ctx.join('\n') + '\n')

// The parent's history before the spawning step: three exchanges plus a final user message (so a request ends on a user turn).
const history = []
for (let h = 0; h < 7; h++) {
  const role = h % 2 === 0 ? 'user' : 'assistant'
  const lines = []
  for (let l = 0; l < 8; l++) {
    const k = h * 31 + l * 3
    lines.push(role === 'user'
      ? `Please note that the ${w(k, adjs)} ${w(k + 1, nouns)} in district ${k % 9} ${w(k, verbs)} ${k % 50 + 3} ${w(k + 5, nouns)} entries this season.`
      : `Noted: the ${w(k + 2, adjs)} ${w(k + 3, nouns)} now holds ${k % 40 + 7} ${w(k + 6, adjs)} entries, reconciled against register ${k}.`)
  }
  history.push({ role, text: lines.join(' ') })
}
writeFileSync(join(dir, 'history.json'), JSON.stringify(history, null, 2) + '\n')

writeFileSync(join(dir, 'task-fork.txt'),
  'You are a forked subagent of the conversation above. Task: reply with the single word OK.\n')
writeFileSync(join(dir, 'task-fresh.txt'),
  'You are a fresh subagent. Task: reply with the single word OK.\n')
console.log('inputs written to', dir)
