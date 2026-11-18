"""Read-only structural checker. Prints JSON; does not execute product examples."""
import csv,hashlib,json,pathlib,re,subprocess
P=pathlib.Path(__file__).resolve().parents[3]; O=P/'docs/design/U6r1_artifacts'
def read(name):return list(csv.DictReader(open(O/name)))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def key(identity):
 s=re.sub('[^a-z0-9]+','-',identity.lower()).strip('-')[:64].rstrip('-') or 'surface'
 return s+'-'+hashlib.sha256(identity.encode()).hexdigest()[:16]
base=list(csv.DictReader(open(P/'docs/design/U6_artifacts/coverage.csv')));rows=read('coverage.csv');delta=read('delta.csv');maps=read('source-responsibilities.csv');sources=read('source-read-map.csv');recipes=read('recipe-identities.csv')
assert len(rows)==len(delta)
assert len({r['surface_id'] for r in rows})==len(rows)
assert len({r['executable_check'].split(':')[0] for r in rows})==len(rows)
assert [r['surface_id'] for r in rows[:len(base)]]==[r['surface_id'] for r in base]
changed=0
for b,r,d in zip(base,rows,delta):
 assert b['executable_check'].split(':')[0]==r['executable_check'].split(':')[0]==d['check_id']
 fields=[k for k in b if b[k]!=r[k]]; changed+=bool(fields)
 assert d['surface_id']==b['surface_id'] and d['status']==('changed' if fields else 'unchanged')
 assert d['changed_fields']==';'.join(fields)
 assert json.loads(d['original'])=={k:b[k] for k in fields}
 assert json.loads(d['corrected'])=={k:r[k] for k in fields}
for r,d in zip(rows[len(base):],delta[len(base):]):
 assert d['status']=='added' and json.loads(d['original']) is None and json.loads(d['corrected'])==r
 assert r['kind']=='logical-facet'
for r in rows:
 assert all(v.strip() for v in r.values())
 k=key(r['surface_id'])
 assert r['human_guide']==f"planned:/parts/{r['part']}/{k}",r['surface_id']
 assert r['agent_recipe']==f"planned:use-{r['part']}/references/{k}.md",r['surface_id']
for field in ['human_guide','agent_recipe']:
 assert len({r[field] for r in rows})==len(rows)
for r in recipes:
 assert r['metadata_name']==r['intended_parent_directory']=='use-'+r['part']
 assert re.fullmatch('[a-z0-9]+(?:-[a-z0-9]+)*',r['metadata_name']) and len(r['metadata_name'])<=64
assert {r['part'] for r in recipes}=={r['part'] for r in rows}
checks={r['executable_check'].split(':')[0] for r in rows};mapped={x for m in maps for x in m['coverage_checks'].split(';') if x}
assert checks==mapped,{'unmapped':sorted(checks-mapped),'unknown':sorted(mapped-checks)}
assert {m['unit'] for m in maps}=={s['unit'] for s in sources}
scope=json.load(open(O/'scope-inventory.json'))
assert {(n['unit'],n['path']) for n in scope['notes']}=={(s['unit'],s['path']) for s in sources}
for m in maps:
 assert m['reason'] and m['source_anchor'] and m['responsibility']
 if not m['coverage_checks']:assert m['disposition'] in ['not-public-runtime','out-of-scope-new-public-surface']
for s in sources:assert sha(P/s['path'])==s['sha256'],s['path']
frozen=json.load(open(O/'frozen-parent-manifest.json'))
for f in frozen['files']:assert sha(P/f['path'])==f['expected_sha256']==f['actual_sha256'],f['path']
# Verify the manifest covers every original artifact, not only the primary.
expected={str(p.relative_to(P)) for p in (P/'docs/design/U6_artifacts').iterdir() if p.is_file()}|{'docs/design/U6_docs_onboarding.md'}
assert expected=={f['path'] for f in frozen['files']}
latest={r['obligation_id']:r for r in csv.DictReader(open(P/'docs/planning/registers/observation-obligations.csv'))}
for r in read('preserved-observations.csv'):assert r==latest[r['obligation_id']] and r['status']=='open'
text=(P/'docs/design/U6r1_coverage_repair.md').read_text();heads=re.findall(r'^#{1,6} (.+)$',text,re.M)
assert len(heads)==len(set(heads))
for h in ['Question coverage','What I did not examine','Open questions','Spec requirements emitted','Proposed register entries']:assert h in heads
assert 'name: use-ledger' in text and 'original review remains **7 PASS / 1 PARTIAL / 1 FAIL**' in text
summary=json.load(open(O/'census-summary.json'))
assert summary['corrected_rows']==len(rows) and summary['added']==len(rows)-len(base) and summary['changed']==changed
stamp=subprocess.check_output(['date','-u','+%FT%TZ'],text=True).strip()
print(json.dumps({'measured_at':stamp,'status':'PASS','original_rows':len(base),'corrected_rows':len(rows),'added':len(rows)-len(base),'changed':changed,'unchanged':len(base)-changed,'logical_parts':len(recipes),'packages_added':0,'source_notes':len(sources),'responsibility_rows':len(maps),'original_files_verified':len(frozen['files']),'product_evidence':'not-run','limits':'Structural comparison only; semantic completeness requires fresh independent review'},indent=2))
