"""Document-only checks for I3. No network, model call, product/runtime import or shared-state write."""
from pathlib import Path
import csv, io, json, re, hashlib, subprocess
root=Path(__file__).resolve().parents[3]
a=root/'docs/design/I3_artifacts'; note=root/'docs/design/I3_profiles_assumption_debt.md'
checks=[]
def check(ok,what):
 if not ok: raise AssertionError(what)
 checks.append(what)
def rows(name): return list(csv.DictReader((a/name).open()))
def parse_blocks(text):
 return {b.splitlines()[0]:b for b in re.findall(r'```csv\n([\s\S]*?)```',text)}
text=note.read_text(); blocks=parse_blocks(text)
for name in ['sources.csv','findings.csv','observation-obligations.csv','resource-log.csv']:
 mirror=(a/name).read_text(); header=mirror.splitlines()[0]
 check(header==(root/'docs/planning/registers'/name).read_text().splitlines()[0],name+' exact register header')
 check(blocks.get(header)==mirror,name+' exact note/mirror equality')
 n=len(next(csv.reader(io.StringIO(mirror))))
 check(all(len(r)==n for r in csv.reader(io.StringIO(mirror))),name+' complete row widths')
for path in [note,a/'removal-plan-examples.md']:
 clean=re.sub(r'```[\s\S]*?```','[fenced content]',path.read_text())
 headings=re.findall(r'^#{1,6} (.+)$',clean,re.M)
 check(len(headings)==len(set(headings)),path.name+' no duplicate headings')
 hs=list(re.finditer(r'^(#{1,6}) .+$',clean,re.M))
 check(all(clean[left.end():right.start()].strip() or len(right.group(1))>len(left.group(1)) for left,right in zip(hs,hs[1:])),path.name+' no empty sections')
closing=['Question coverage','What I did not examine','Open questions','Spec requirements emitted','Proposed register entries']
check(all('## '+x in text for x in closing),'all five closing sections')
reqs=[int(x) for x in re.findall(r'^- REQ-IMP-(\d+) —',text,re.M)]
check(reqs==list(range(300,318)),'18 unique emitted requirements inside REQ-IMP-300..399')
prior=json.loads((a/'prior-routed-rows.json').read_text());findings={r['finding_id']:r for r in rows('findings.csv')}
for key,old in prior['findings'].items():
 new=findings[key]
 for field in ['finding_id','unit_id','severity','claim_or_contract']:check(new[field]==old[field],key+' exact '+field)
 for field in ['rationale','landing','evidence']:check(new[field].startswith(old[field]+'; '),key+' preserved '+field)
 check(new['disposition'] in ['open','defer'],key+' active routing')
 current=[r for r in csv.DictReader((root/'docs/planning/registers/findings.csv').open()) if r['finding_id']==key][-1]
 check(current==old,key+' saved prior equals current last row')
ob=rows('observation-obligations.csv')[0]; old=prior['observation']
for f in ['obligation_id','question','earliest_readout','required_evidence','blocks','status']:check(ob[f]==old[f],'original OBS-K4-008 '+f)
check(ob['status']=='open' and ob['owner']=='X4 (first C2 improvement cycle execution)','observation re-owned and remains open')
check(ob['landing'].startswith(old['landing']+'; '),'observation original E2 readout and estimates retained')
expected={
 'FND-P2-010':['X3','X4','O1'],'FND-P5-002':['X1','X3','X4','O1'],
 'FND-K4-016':['X3','X4','O1'],'FND-E5-008':['X3','X4','O1'],
 **{'FND-I3-'+str(i).zfill(3):['X1','X3','X4','O1'] for i in range(1,6)}}
route_matrix={}
for id,units in expected.items():
 r=findings[id];route_matrix[id]=[]
 for unit in units:
  found=bool(re.match(r'^(open|defer)',r['disposition'],re.I) and re.search(r'(^|[^A-Za-z0-9])'+unit+r'([^A-Za-z0-9]|$)',r['landing']))
  check(found,id+' routes to '+unit+' under rows.mjs active/token predicate');route_matrix[id].append(unit)
manifest=json.loads((a/'accepted-source-read-manifest.json').read_text())
for source in manifest['sources']:
 check(hashlib.sha256((root/source['path']).read_bytes()).hexdigest()==source['sha256'],'accepted source unchanged: '+source['path'])
data=json.loads((a/'removal-plans.json').read_text())
check(data['status']=='ENGINEERED_TEMPLATE_BLOCKED_NOT_EXECUTED' and len(data['examples'])==2,'two explicit blocked engineered examples')
required={'schema','metadata','purpose','base','runSettings','factors','design','dataset','scorers','replicates','analysis','budget','approvals'}
allowed=required|{'hypotheses','schedule'}
arequired={'schema','primary','effect','test','multiplicity','power','guards','interim'}
aallowed=arequired|{'secondary','holdout','nonInferiority'}
md=(a/'removal-plan-examples.md').read_text()
jsonblocks=[json.loads(b) for b in re.findall(r'```json\n([\s\S]*?)```',md)]
for i,ex in enumerate(data['examples']):
 s=ex['experimentSpec']; b=ex['bindingSidecar'];pre=ex['id']+': '
 check(jsonblocks[2*i]==s and jsonblocks[2*i+1]==b,pre+'markdown/JSON examples identical')
 check(required<=s.keys() and s.keys()<=allowed,pre+'only public E2 ExperimentSpec fields with every required field')
 check(arequired<=s['analysis'].keys() and s['analysis'].keys()<=aallowed,pre+'only public E2 AnalysisPlan fields with every required field')
 check(s['purpose']=='removal-test' and b['maturity']=='confirmatory-removal',pre+'explicit purpose/maturity bridge blocker')
 check(s['factors'][0]['kind']=='profile' and [x['id'] for x in s['factors'][0]['levels']]==['incumbent','removed'],pre+'exact paired profile treatment')
 check(len(s['factors'])==2 and len(s['factors'][1]['levels'])==1 and s['factors'][1]['levels'][0]['endpoint']['allowFallbacks'] is False,pre+'one fixed no-fallback model route')
 check(s['design']['groups']==[{'id':'remove-one-rule','vary':'profile','incumbent':'incumbent','challengers':['removed'],'within':['model']}],pre+'paired incumbent comparison')
 check(s['replicates']['K']==3 and s['design']['stages'][0]['n']==340 and s['design']['stages'][0]['K']==3,pre+'frozen n340 K3')
 check(s['budget']['trials']==340*3*2==b['funding']['subjectTrials'],pre+'2040 planned trials')
 check(b['funding']['maxSubjectModelCalls']==2040*4 and b['funding']['maxModelJudgeCalls']==0,pre+'8160 subject-call bound and zero model judges')
 check(s['schedule']['maxRerunsPerTrial']==0 and s['analysis']['interim']=='none' and not s['budget']['allowTruncation'],pre+'no reruns/peeking/truncation success')
 check(s['dataset']['split']==s['analysis']['holdout']['split']=='holdout',pre+'sealed holdout')
 metrics=[s['analysis']['primary']]+s['analysis']['secondary']
 check(len(metrics)==7 and len({m['id'] for m in metrics})==7,pre+'primary five safety and one cost endpoint')
 margins=s['analysis']['nonInferiority']
 check([m['margin'] for m in margins]==[.05]+[.02]*5+[.001],pre+'explicit absolute metric margins')
 check(b['decisionRule']['all']==[{'metric':m['id'],'flag':'nonInferior'} for m in metrics],pre+'positive conjunction for all seven metrics')
 check(b['exposure']['requiredQueries']==len(metrics)==7 and b['exposure']['maxToHoldout']==1,pre+'seven-family exposure needs non-default allocation')
 check(b['funding']['subjectUsdCap']==s['budget']['costUsd']==100 and b['funding']['allInUsdCap']==125,pre+'finite proposed confirmation caps')
 check(2040*45==91800 and b['funding']['trialReservationSumUsd']==91.8,pre+'exact millidollar reservation arithmetic')
 check(all(k in b['blockers'] for k in ['unbound_symbols','case_aware_method_admission','per_metric_margin_binding','whole_contract_power_and_effect_tests','fresh_holdout_and_7_query_allocation','current_tariff_bound_and_complete_funding','full_screening_plan_and_failure_hypothesis_registration']),pre+'execution blockers preserved')
 check('$UNBOUND.' in json.dumps(s) and not isinstance(s['analysis']['power']['assumptions']['omega2'],(float,int)),pre+'unknown evidence stays symbolic and non-executable')
print(json.dumps({'status':'PASS','scope':'Document shape/arithmetic/preservation/routing only; no product fixture or runtime claim','checks':len(checks),'routeMatrix':route_matrix,'details':checks},indent=2))
