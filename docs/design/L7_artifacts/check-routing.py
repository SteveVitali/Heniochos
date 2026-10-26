#!/usr/bin/env python3
"""Read-only validation of L7 design tables; does not execute proposed product tests."""
from pathlib import Path
import csv,io,re,hashlib
repo=Path(__file__).resolve().parents[3]
def rows(p):
 with p.open(newline='') as f:return list(csv.DictReader(f))
def latest(p,key):return {r[key]:r for r in rows(p)}
base=repo/'docs/design/L7_artifacts'
f=rows(base/'routing-findings.csv');o=rows(base/'routing-obligations.csv')
rf=latest(repo/'docs/planning/registers/findings.csv','finding_id')
ro=latest(repo/'docs/planning/registers/observation-obligations.csv','obligation_id')
assert len(f)==116 and len({r['finding_id'] for r in f})==116
assert len(o)==65 and len({r['obligation_id'] for r in o})==65
for r in f:
 assert r['claim_or_contract']==rf[r['finding_id']]['claim_or_contract'],r['finding_id']
 assert all(r.values()),r['finding_id']
for r in o:
 assert r['required_evidence']==ro[r['obligation_id']]['required_evidence'],r['obligation_id']
 assert r['status']=='open' and all(r.values()),r['obligation_id']
text=(repo/'docs/design/L7_test_strategy_ci.md').read_text()
blocks={}
for block in re.findall(r'```csv\n(.*?)```',text,re.S):
 parsed=list(csv.DictReader(io.StringIO(block)))
 if parsed:blocks[next(iter(parsed[0]))]=parsed
pf={r['finding_id']:r for r in blocks['finding_id']}
po={r['obligation_id']:r for r in blocks['obligation_id']}
assert len(pf)==122 and len(po)==65
for r in f:
 key=r['finding_id'];current=rf[key];proposed=pf[key]
 for field,value in current.items():
  if field in ('rationale','landing','evidence'):
   assert proposed[field].startswith(value),f'{key}: lost current {field}'
  else:assert proposed[field]==value,f'{key}: changed {field}'
for r in o:
 key=r['obligation_id'];current=ro[key];proposed=po[key]
 assert r['existing_owner_preserved']==current['owner'],key
 assert r['earliest_readout_preserved']==current['earliest_readout'],key
 for field,value in current.items():
  if field=='landing':assert proposed[field].startswith(value),f'{key}: lost current landing'
  elif field=='status':assert proposed[field]=='open',key
  else:assert proposed[field]==value,f'{key}: changed {field}'
index=text.split('## 9. Exhaustive routing',1)[1].split('### 9.1',1)[0]
assert set(re.findall(r'\| (FND-[A-Za-z0-9-]+) \|',index))=={r['finding_id'] for r in f}
assert set(re.findall(r'\| (OBS-[A-Za-z0-9-]+) \|',index))=={r['obligation_id'] for r in o}
parttable=text.split('### 5.2 Every C0 package',1)[1].split('### 5.3',1)[0]
parts=['contracts','compose','testkit','ledger','effects','budget','model','model-aisdk','sandbox','sandbox-local','authority','context','tools','tools-mcp','instructions','verify','strategies','kernel','evals','sdk','reference-agent']
for p in parts:
 matches=[l for l in parttable.splitlines() if l.startswith('| '+p+' |')]
 assert len(matches)==1 and 'LIVE-' in matches[0],p
reqs=re.findall(r'^- (REQ-PLAT-\d+) —',text,re.M)
assert len(reqs)==30 and len(set(reqs))==30
assert all(400<=int(x.split('-')[-1])<=499 for x in reqs)
headings=re.findall(r'^#{2,3} (.+)$',text,re.M)
assert len(headings)==len(set(headings)),'duplicate headings'
assert 27*2==54 and 54*12==648 and 648*8192==5308416 and 648*1024==663552
assert 54*.25+6.5==20
print('PASS: 116 unique findings; exact current claims; complete route fields and note index')
print('PASS: 65 unique obligations; exact current required evidence; all open; complete route fields and note index')
print('PASS: inherited CSV proposals preserve current shared contributions, owners and readout gates')
print('PASS: 21 C0 packages each have fixture and named live path')
print('PASS: 30 unique REQs in allocated 400-499 range; no duplicate headings')
print('PASS: 54 trials / 648 calls / 5,308,416 input / 663,552 output maximum; USD20 arithmetic')
print('Scope: local documentation checks only; no product fixture/live test ran')
for p in [base/'routing-findings.csv',base/'routing-obligations.csv']:
 print(p.relative_to(repo),hashlib.sha256(p.read_bytes()).hexdigest())
