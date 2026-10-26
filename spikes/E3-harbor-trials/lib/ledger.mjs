// THROWAWAY (E3 spike). A ledger-shaped JSONL stream per run: dense seq, kind, mediation, body.
// Not R2's store; only enough shape to test where trial, scoring and export facts land.
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { randomUUID } from 'node:crypto'

export class RunStream {
  constructor(path, header) {
    mkdirSync(dirname(path), { recursive: true })
    this.path = path; this.seq = 0; this.closed = false
    this.runId = header.runId ?? randomUUID()
    this.append('ledger.run.created', 'mediated', { ...header, runId: this.runId })
  }
  append(kind, mediation, body = {}) {
    if (this.closed) throw new Error(`run ${this.runId} closed: refused append of ${kind}`)
    const ev = { runId: this.runId, seq: ++this.seq, at: new Date().toISOString(), kind, mediation, body }
    appendFileSync(this.path, JSON.stringify(ev) + '\n')
    return { runId: this.runId, seq: ev.seq }
  }
  close(kind, body) { const ref = this.append(kind, 'mediated', body); this.closed = true; return ref }
}
