// Throwaway (W1). Summarizes results.json files: per arm N, mean, median, sd, min, max of cache read, cache write,
// uncached input and computed cost; hit counts; totals. Usage: node summarize.mjs <results.json>...
import { readFileSync } from 'node:fs'

const files = process.argv.slice(2)
const stat = (xs) => {
  const n = xs.length; if (!n) return null
  const s = [...xs].sort((a, b) => a - b); const mean = xs.reduce((a, b) => a + b, 0) / n
  const sd = n > 1 ? Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1)) : 0
  const med = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2
  return { n, mean, med, sd, min: s[0], max: s[n - 1] }
}
const fmt = (v, d = 0) => (v === null || v === undefined ? '—' : Number(v).toFixed(d))
for (const f of files) {
  const j = JSON.parse(readFileSync(f, 'utf8'))
  console.log(`\n### ${j.provider} ${j.model} (${j.stamp}); returned model ids: ${[...new Set(j.results.map((r) => r.model))].join(', ')}`)
  console.log(`calls ${j.results.length}; HTTP 200 ${j.results.filter((r) => r.status === 200).length}; meter ${j.results.at(-1).meterUsd.toFixed(6)} USD`)
  const sum = (k) => j.results.reduce((a, r) => a + (r.usage?.[k] ?? 0), 0)
  console.log(`token sums: inTotal ${sum('inTotal')}, cacheRead ${sum('cacheRead')}, cacheWrite ${sum('cacheWrite')}, uncached ${sum('uncached')}, out ${sum('out')}`)
  console.log('| Arm | N | hits (read > 0) | cache read mean / median / sd / min–max | cache write mean / sd | uncached mean / sd | cost USD mean / sd / min–max |')
  console.log('|---|---|---|---|---|---|---|')
  for (const arm of ['parent', 'fork', 'fresh', 'negative']) {
    const rs = j.results.filter((r) => r.kind === arm && r.usage)
    if (!rs.length) continue
    const rd = stat(rs.map((r) => r.usage.cacheRead)), wr = stat(rs.map((r) => r.usage.cacheWrite))
    const un = stat(rs.map((r) => r.usage.uncached)), c = stat(rs.map((r) => r.costUsd))
    console.log(`| ${arm} | ${rd.n} | ${rs.filter((r) => r.usage.cacheRead > 0).length} | ${fmt(rd.mean, 1)} / ${fmt(rd.med)} / ${fmt(rd.sd, 1)} / ${rd.min}–${rd.max} | ${fmt(wr.mean, 1)} / ${fmt(wr.sd, 1)} | ${fmt(un.mean, 1)} / ${fmt(un.sd, 1)} | ${c.mean.toFixed(7)} / ${c.sd.toFixed(7)} / ${c.min.toFixed(7)}–${c.max.toFixed(7)} |`)
  }
  console.log('per call: kind#i status ms inTotal read write uncached out cost')
  for (const r of j.results) console.log(`  ${r.kind}#${r.i} ${r.status} ${r.ms} ${r.usage?.inTotal} ${r.usage?.cacheRead} ${r.usage?.cacheWrite} ${r.usage?.uncached} ${r.usage?.out} ${r.costUsd.toFixed(7)} stop=${r.stop}`)
}
