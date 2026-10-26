# U3 documentation-only audit; run from repository root; frozen allocation baseline5c29e1f.
from pathlib import Path
import re,csv,io,collections,subprocess
p=Path('docs/design/U3_web_app.md');text=p.read_text();errors=[]
headings=re.findall(r'^#{1,6} (.+)$',text,re.M)
for h,n in collections.Counter(headings).items():
 if n>1: errors.append('Duplicate heading '+h)
for title in ['Question coverage','What I did not examine','Open questions','Spec requirements emitted','Proposed register entries']:
 if title not in headings:errors.append('Missing closing section '+title)
reqs=re.findall(r'^- (REQ-DX-\d+) —',text,re.M)
if len(reqs)!=38 or len(set(reqs))!=38 or any(not 400<=int(x.rsplit('-',1)[1])<=499 for x in reqs):errors.append('Requirement count/range/uniqueness')
blocks=[]
for b in re.findall(r'```csv\n(.*?)```',text,re.S):blocks.append(list(csv.DictReader(io.StringIO(b))))
newf={};supf={};obss={}
for b in blocks:
 if not b:continue
 if 'finding_id' in b[0]:
  for r in b:(newf if r['finding_id'].startswith('FND-U3-') else supf)[r['finding_id']]=r
 if 'obligation_id' in b[0]:
  for r in b:obss[r['obligation_id']]=r
expectedf=set('FND-P5-012 FND-P12-018 FND-K3-024 FND-S3-001 FND-S3-006 FND-S3-015 FND-R3-016 FND-U4-001 FND-U4-006 FND-U4-012 FND-U2-001 FND-U2-002 FND-U2-005 FND-U2-006 FND-U2-007 FND-U2-009 FND-T2-001 FND-T2-002 FND-T2-003 FND-T2-004 FND-T2-005 FND-T2-006 FND-T2-008 FND-S7-006 FND-S7-010 FND-L7-009 FND-H2-008 FND-T3-001 FND-T3-008 FND-L6-006 FND-L6-012'.split());expectedo=set('OBS-K3-003 OBS-K3-004 OBS-S3-001 OBS-S3-003 OBS-U4-001 OBS-U4-002 OBS-U2-002 OBS-U2-003 OBS-U2-004 OBS-T2-001 OBS-T2-002 OBS-S7-002'.split())
if set(supf)!=expectedf:errors.append('Finding dispatch coverage mismatch')
if set(obss)!=expectedo:errors.append('Observation dispatch coverage mismatch')
basef={r['finding_id']:r for r in csv.DictReader(io.StringIO(subprocess.check_output(['git','show','5c29e1f:docs/planning/registers/findings.csv'],text=True)))}
for id,r in supf.items():
 if r['claim_or_contract']!=basef[id]['claim_or_contract']:errors.append('Altered incoming claim '+id)
 for field in ['rationale','landing','evidence']:
  if not r[field].startswith(basef[id][field]):errors.append('Lost incoming prefix '+id+' '+field)
 if id!='FND-U4-012' and r['disposition']!=basef[id]['disposition']:errors.append('Unexpected closure '+id)
baseo={r['obligation_id']:r for r in csv.DictReader(io.StringIO(subprocess.check_output(['git','show','5c29e1f:docs/planning/registers/observation-obligations.csv'],text=True)))}
for id,r in obss.items():
 for field in ['question','earliest_readout','required_evidence','blocks']:
  if r[field]!=baseo[id][field]:errors.append('Altered observation '+id+' '+field)
 if r['status']!='open':errors.append('Unexpected satisfied '+id)
 if not r['landing'].startswith(baseo[id]['landing']):errors.append('Lost observation history '+id)
 if baseo[id]['owner'] not in r['landing']:errors.append('Lost prior owner '+id)
if 'in progress; final pins' in text:errors.append('Unfinished header')
paragraphs=text.split('\n\n');dups=[x[:70] for x,n in collections.Counter(paragraphs).items() if n>1 and len(x)>100]
if dups:errors.append('Duplicate long paragraph '+str(dups))
screen=text.split('### 3.2 Complete screen/read/control map')[1].split('### 3.3')[0]
screens=len(re.findall(r'^\| \*\*',screen,re.M))
wire=text.split('### 3.3 Concrete wireframes')[1].split('### 3.4')[0]
print(f'Structure: {len(headings)} unique headings; {len(reqs)} requirements400–437; {screens} screen rows; {wire.count("```text")} ASCII wireframes; {text.count("```mermaid")} Mermaid transitions')
print(f'Routing: {len(newf)} new findings; {len(supf)}/{len(expectedf)} exact inherited claims/prefixes; {len(obss)}/{len(expectedo)} open observations with exact original question/evidence/readout/blocks')
print('Errors:',len(errors))
for e in errors:print(e)
raise SystemExit(bool(errors))
