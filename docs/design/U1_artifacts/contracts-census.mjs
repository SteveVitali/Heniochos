#!/usr/bin/env node
// U1 contracts census (local-measurement, read-only over accepted design notes).
// Lists every TypeScript `interface X` / `type X =` declared inside ```ts fences of the
// accepted design notes, and reports names declared in more than one note with
// differing text. Usage:
//   node docs/design/U1_artifacts/contracts-census.mjs docs/design/*.md > docs/design/U1_artifacts/contracts-census.csv
// Output columns: name,notes,declarations,distinct_bodies,sites
import fs from 'node:fs';
import path from 'node:path';

const files = process.argv.slice(2).filter((f) => f.endsWith('.md') && !path.basename(f).startsWith('U1_'));
const decls = new Map(); // name -> [{note, line, body}]
const declRe = /^\s*(?:export\s+)?(?:declare\s+)?(interface|type)\s+([A-Z][A-Za-z0-9_]*)\b/;

for (const f of files) {
  const note = path.basename(f).split('_')[0];
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  let inTs = false;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^```ts\b/.test(l.trim())) { inTs = true; continue; }
    if (inTs && /^```/.test(l.trim())) { inTs = false; continue; }
    if (!inTs) continue;
    const m = declRe.exec(l);
    if (!m) continue;
    // body: this line plus following lines until a line that starts a new declaration or blank
    let body = l.replace(/\/\/.*$/, '').trim();
    for (let j = i + 1; j < lines.length && j < i + 40; j++) {
      const n = lines[j];
      if (/^```/.test(n.trim()) || declRe.test(n) || /^\s*$/.test(n) || /^\s*(declare\s+)?function\s/.test(n)) break;
      body += ' ' + n.replace(/\/\/.*$/, '').trim();
    }
    body = body.replace(/\s+/g, ' ').trim();
    const name = m[2];
    if (!decls.has(name)) decls.set(name, []);
    decls.get(name).push({ note, line: i + 1, body });
  }
}

const rows = [];
for (const [name, ds] of decls) {
  const notes = [...new Set(ds.map((d) => d.note))];
  if (notes.length < 2) continue;
  const bodies = new Set(ds.map((d) => d.body));
  rows.push({ name, notes: notes.join(';'), n: ds.length, distinct: bodies.size,
    sites: ds.map((d) => `${d.note}:L${d.line}`).join(';') });
}
rows.sort((a, b) => b.distinct - a.distinct || a.name.localeCompare(b.name));
console.log('name,notes,declarations,distinct_bodies,sites');
for (const r of rows) console.log([r.name, r.notes, r.n, r.distinct, r.sites].map((v) => `"${String(v)}"`).join(','));
console.error(`files=${files.length} names=${decls.size} multi-note=${rows.length} conflicting=${rows.filter((r) => r.distinct > 1).length}`);
