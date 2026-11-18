from pathlib import Path
import csv,json,hashlib,re,collections,subprocess
W=Path('docs/planning/work/X1');A=Path('docs/design/X1_artifacts');N=Path('docs/design/X1_ontology_convergence.md');now=subprocess.check_output(['date','-u','+%FT%TZ'],text=True).strip()
checks=[]
def check(name,value):
 checks.append(dict(check=name,status='PASS' if value else 'FAIL'))
def csvrows(name):return list(csv.DictReader(open(A/name)))
archived=json.load(open(A/'dispatch-inputs.json'));incoming=archived['findings'];fm=json.load(open(A/'findings-resolution.json'))['rows'];fr=csvrows('routing-findings.csv');by={r['finding_id']:r for r in fm};pr={r['finding_id']:r for r in fr}
check('341 finding IDs exactly once',len(fm)==len(by)==len(pr)==341 and set(by)=={x['finding_id'] for x in incoming})
check('all finding incoming rows byte-value preserved',all(by[r['finding_id']]['incoming_row']==r for r in incoming))
check('finding claim exact and rationale landing evidence prefixes preserved',all(pr[r['finding_id']]['claim_or_contract']==r['claim_or_contract'] and all(pr[r['finding_id']][k].startswith(r[k]) for k in ['rationale','landing','evidence']) for r in incoming))
check('only identifier convention terminal; unfinished co-owners active',all(pr[r['finding_id']]['disposition']==('accept' if r['finding_id']=='FND-A3-001' else r['disposition']) for r in incoming))
obs=archived['observations'];om=json.load(open(A/'observations-resolution.json'))['rows'];ob={r['obligation_id']:r for r in om};op={r['obligation_id']:r for r in csvrows('routing-observations.csv')}
check('78 obligation IDs exactly once',len(ob)==len(om)==len(op)==78 and set(ob)==set(obs))
check('all incoming obligation histories exact',all(ob[k]['incoming_row']==v for k,v in obs.items()))
check('all obligation question readout evidence and blocks exact',all(all(op[k][c]==v[c] for c in ['question','earliest_readout','required_evidence','blocks']) and op[k]['landing'].startswith(v['landing']) for k,v in obs.items()))
check('only actual source crosswalk satisfied;77 observations open',all(op[k]['status']==('satisfied' if k=='OBS-A3-001' else 'open') for k in obs))
qs=json.load(open(A/'question-resolutions.json'))['rows'];text=archived['question_groups'];groups=re.split(r'^### ',text,flags=re.M)[1:];check('all47 original question group bodies preserved',all(q['original_group']==g.split('\n',1)[1].strip() for q,g in zip(qs,groups)))
check('47 unique question groups',len(qs)==len({r['question_group_id'] for r in qs})==47 and all(r['original_group'] and r['answer'] and r['remaining_owner'] for r in qs))
check('41 unique repeated-name classifications',len(csvrows('repeated-name-rulings.csv'))==41)
check('32 concrete paired rulings with individualized rationale',len(csvrows('cross-note-rulings.csv'))==32 and len({r['rationale'] for r in csvrows('cross-note-rulings.csv')})==32)
px=csvrows('p-slice-crosswalk.csv');original=archived['original_slice_rows'];pb={r['crosswalk_id']:r for r in px}
check('294 original plus20 completion source rows',len(px)==len(pb)==len({(r['source'],r['line']) for r in px})==314 and all(pb[f'PX-{i:03d}']['supersedes'] for i in range(295,315)))
check('original crosswalk source cells exact',all(all(str(pb[r['id']][k])==str(r[v]) for k,v in [('source','source'),('line','line'),('slice','slice'),('source_status','status'),('source_verdict','verdict'),('source_part_mapping','part')]) for r in original))
# Independently reread literal source rows for all original/completion cells; no code citation evaluation.
source_ok=True
for r in px:
 line=Path(r['source']).read_text().splitlines()[int(r['line'])-1]
 cells=[c.strip() for c in re.split(r'(?<!\\)\|',line.strip())[1:-1]]
 if len(cells)<6 or cells[0]!=r['slice'] or cells[1]!=r['source_status'] or cells[2]!=r['source_verdict'] or cells[5]!=r['source_part_mapping']:source_ok=False
check('314 stored table cells match actual source body lines',source_ok)
check('all applicable crosswalk rows map to admitted planes/layers',all(r['canonical_planes'] and 'UNMAPPED' not in r['canonical_planes'] for r in px))
check('Gemini erroneous n/a preserved historically and superseded',pb['PX-128']['source_status'].startswith('n/a') and pb['PX-128']['superseded_by']=='PX-300' and pb['PX-300']['canonical_planes']=='Run')
for base,new in [('coverage.csv','public-surface-joins.csv'),('public-cases.csv','public-case-joins.csv'),('source-responsibilities.csv','responsibility-joins.csv')]:
 original_rows=list(csv.DictReader(open('docs/design/U6r2_artifacts/'+base))); joined=csvrows(new);check(new+' preserves every original field and order',len(original_rows)==len(joined) and all(all(b[k]==v for k,v in a.items()) for a,b in zip(original_rows,joined)))
for filename,n in [('public-surface-joins.csv',199),('public-case-joins.csv',37),('responsibility-joins.csv',284),('ownership-map.csv',40)]:check(filename+' count',len(csvrows(filename))==n)
manifest=archived['accepted_manifest'];check('72 frozen accepted source hashes unchanged',len(manifest['notes'])==72 and all(hashlib.sha256(Path(r['path']).read_bytes()).hexdigest()==r['sha256'] for r in manifest['notes']))
s=N.read_text();anchors=set(re.findall(r'<a id="([^"]+)"',s));targets=[]
for f in A.glob('*.csv'):
 for r in csv.DictReader(open(f)):
  for k in ['resolution_anchor','canonical_contract','x1_resolution']:
   v=r.get(k,'')
   if v.startswith(str(N)+'#'):targets.append(v.split('#',1)[1])
check('all machine-readable X1 resolution anchors exist',all(a in anchors for a in targets))
check('four new finding anchors exist',all('f'+str(i) in anchors for i in range(1,5)))
heads=re.findall(r'^#{1,6} (.+)$',s,re.M);check('no duplicate or empty headings',len(heads)==len(set(heads)) and not re.search(r'^#{1,6}\s*$',s,re.M))
reqs=re.findall(r'^- (REQ-ARCH-\d+) —',s,re.M);check('32 emitted REQs in allocated block',len(reqs)==len(set(reqs))==32 and all(200<=int(r.rsplit('-',1)[1])<=299 for r in reqs))
check('required closing headings',all('## '+h in s for h in ['Question coverage','What I did not examine','Open questions','Spec requirements emitted','Proposed register entries']))
check('helper native inference counted once',sum('01a199ff-5b46-7700-99d3-81f479cba4d8' in r['source'] for r in csvrows('resource-log.csv'))==1)
check('new normative T/H identifiers qualified',not re.search(r'(?<!unit )(?<!thesis )(?<!landscape )(?<![-\w])(?:T[123]|H[123])\b',re.sub(r'docs/[^\s;|]+|```[\s\S]*?```|`[^`]*`','',s)))
check('no malformed stable identifiers from qualifier insertion',not re.search(r'(?:FND|OBS|REQ|SRC)-unit\s',s) and all(not re.search(r'(?:FND|OBS|REQ|SRC)-unit\s',p.read_text()) for p in A.glob('*.csv')))
# No unresolved critical named type joins: remove comments and string literals, allow TS library/generic names.
blocks='\n'.join(re.findall(r'```ts\n(.*?)```',s,re.S));blocks=re.sub(r'//[^\n]*','',blocks);blocks=re.sub(r"'[^']*'|\"[^\"]*\"|`[^`]*`",'',blocks)
defs=set(re.findall(r'\b(?:type|interface)\s+(\w+)',blocks));uses=set(re.findall(r'\b[A-Z][A-Za-z0-9_]*\b',blocks));unknown=uses-defs-{'K','T','Promise','Record','Exclude','NonNullable'}
check('no undefined critical pseudo-interface symbols',not unknown)
results=dict(recorded_at=now,checks=checks,passed=sum(r['status']=='PASS' for r in checks),failed=sum(r['status']=='FAIL' for r in checks),undefined_type_candidates=sorted(unknown),limits='Mechanical preservation/source-cell checks; semantic source review remains independent. No runtime evidence.')
(A/'preservation-check.json').write_text(json.dumps(results,indent=2)+'\n');print(json.dumps(results,indent=2));raise SystemExit(1 if results['failed'] else 0)
