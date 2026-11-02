"""Read-only source-data checker. No writes, examples, imports or ancestor builders."""
import csv, hashlib, json, re, subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
A=ROOT/'docs/design/U6r2_artifacts'
P=ROOT/'docs/design/U6r1_artifacts'
def read(path):return list(csv.DictReader(path.open()))
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def require(condition,label):
    if not condition:raise AssertionError(label)
anc=json.loads((A/'frozen-ancestors.json').read_text())
require(len(anc['files'])==32,'32 ancestors')
for p,h in anc['files'].items():require(sha(ROOT/p)==h,'ancestor '+p)
require(anc['reviews']=={'U6':'7 PASS / 1 PARTIAL / 1 FAIL','U6r1':'8 PASS / 0 PARTIAL / 1 FAIL'},'review history')
before=read(P/'coverage.csv'); after=read(A/'coverage.csv'); original=read(ROOT/'docs/design/U6_artifacts/coverage.csv')
require((len(original),len(before),len(after))==(128,190,199),'counts')
require(len({r['part'] for r in after})==40,'parts')
def keyed(rs):return {r['surface_id']:r for r in rs}
b=keyed(before); a=keyed(after)
require(len(a)==len(after),'unique identities')
checks={r['executable_check'].split(':')[0] for r in after}
require(checks=={f'DOC-{i:03}' for i in range(1,200)},'all check identities')
for r in before:
    v=a[r['surface_id']]
    for f in ['surface_id','kind','part','package_or_subpath','human_guide','agent_recipe']:
        require(v[f]==r[f],'retained identity/route '+r['surface_id']+' '+f)
    require(v['executable_check'].split(':')[0]==r['executable_check'].split(':')[0],'retained check')
for r in original:
    require(a[r['surface_id']]['human_guide']==r['human_guide'],'original guide')
    require(a[r['surface_id']]['agent_recipe']==r['agent_recipe'],'original recipe')
for r in after:
    ident=r['surface_id'];slug=re.sub('[^a-z0-9]+','-',ident.lower()).strip('-')[:64].rstrip('-') or 'surface'
    k=slug+'-'+hashlib.sha256(ident.encode()).hexdigest()[:16]
    require(r['human_guide']==f"planned:/parts/{r['part']}/{k}",'guide route '+ident)
    require(r['agent_recipe']==f"planned:use-{r['part']}/references/{k}.md",'recipe route '+ident)
require(len({r['human_guide'] for r in after})==199,'route collisions')
def check_delta(src,name):
    source=keyed(src);ds=read(A/name);require(len(ds)==199,'delta rows '+name)
    tally={'added':0,'changed':0,'unchanged':0}
    require({r['surface_id'] for r in ds}==set(a),'delta identity set')
    for d in ds:
        v=a[d['surface_id']];prev=source.get(d['surface_id'])
        changed=[f for f in v if prev and prev[f]!=v[f]]
        status='added' if prev is None else 'changed' if changed else 'unchanged'
        require(d['status']==status,'delta status '+d['surface_id'])
        require(d['changed_fields']==';'.join(changed),'exact changed fields')
        require(json.loads(d['original'])=={f:prev[f] for f in changed},'exact before')
        require(json.loads(d['corrected'])==(v if prev is None else {f:v[f] for f in changed}),'exact after')
        tally[status]+=1
    return tally
tally=check_delta(before,'delta.csv');check_delta(original,'delta-from-original128.csv')
require(tally=={'added':9,'changed':7,'unchanged':183},'delta tally')
require(all(r['kind']=='logical-facet' for r in after if r['surface_id'] not in b),'no new package')
sm=read(A/'source-read-map.csv');historical=read(P/'source-read-map.csv')
require(len(sm)==69,'source universe')
hm={r['unit']:r for r in historical}
for r in sm:
    require(sha(ROOT/r['path'])==r['sha256'],'source hash '+r['unit'])
    for f in ['path','sha256','read_scope','disposition','snapshot_at']:require(r[f]==hm[r['unit']][f],'historical attribution '+f)
    require(bool(r['u6r2_read_window'])==r['u6r2_disposition'].startswith('reread'),'read distinction')
require(sum(bool(r['u6r2_read_window']) for r in sm)==12,'actual read count')
actual=read(A/'actual-source-reads.csv');require(len(actual)==12,'actual reads')
for r in actual:require(r['sha256']==hm[r['unit']]['sha256'],'actual read hash')
rs=read(A/'source-responsibilities.csv');prior=read(P/'source-responsibilities.csv')
require(len(rs)==284,'responsibility count')
require(len({r['responsibility_id'] for r in rs})==284,'responsibility unique')
rm={r['responsibility_id']:r for r in rs}
for r in prior:
    for f in ['unit','source_path','responsibility']:require(rm[r['responsibility_id']][f]==r[f],'responsibility identity')
mapped=set()
for r in rs:
    require(r['unit'] in hm and r['source_path']==hm[r['unit']]['path'],'source joins')
    ids=set(r['coverage_checks'].split(';'))-{''}
    require(ids<=checks,'mapped existing checks')
    mapped|=ids
require(mapped==checks,'every check source-mapped')
cases=read(A/'public-cases.csv');require(len(cases)==37,'case count')
require(len({c['case_id'] for c in cases})==37,'case IDs unique')
for c in cases:
    require(c['coverage_check'] in checks,'case check')
    require(all(c[f] for f in c),'case complete')
    require(c['evidence']=='engineered-only; no fixture/live/public execution','evidence boundary')
required={'CASE-WEB-FETCH','CASE-WEB-PROVIDER','CASE-WEB-ADAPTER','CASE-BROWSER-MCP-LOCAL','CASE-BROWSER-MCP-REMOTE','CASE-BROWSER-OUTPUT','CASE-BROWSER-MODEL','CASE-BROWSER-NATIVE','CASE-CONTEXT-REPLACE','CASE-CONTEXT-REFRESH_PREFIX','CASE-CONTEXT-REWIND','CASE-CONTEXT-OMIT','CASE-CONTEXT-BINDING'}
require(required<={c['case_id'] for c in cases},'mandatory cases')
for r in sm:
    require(r['responsibility_ids']==';'.join(x['responsibility_id'] for x in rs if x['unit']==r['unit']),'source responsibility join')
for name in ['recipe-identities.csv','preserved-observations.csv']:
    require((A/name).read_bytes()==(P/name).read_bytes(),'preserved copy '+name)
require((A/'preserved-parent-observations.csv').read_bytes()==(ROOT/'docs/design/U6_artifacts/observation-obligations.csv').read_bytes(),'parent observations')
for name,count in [('preserved-observations.csv',8),('preserved-parent-observations.csv',4)]:
    obs=read(A/name);require(len(obs)==count and all(r['status']=='open' for r in obs),'observations still open')
recipes=read(A/'recipe-identities.csv');require(len(recipes)==40,'recipe count')
for r in recipes:require(r['intended_parent_directory']==r['metadata_name']=='use-'+r['part'],'recipe exact name')
note=(ROOT/'docs/design/U6r2_public_case_coverage.md').read_text()
headings=re.findall(r'^##+ (.+)$',note,re.M);require(len(headings)==len(set(headings)),'unique headings')
for h in ['Question coverage','What I did not examine','Open questions','Spec requirements emitted','Proposed register entries']:require(h in headings,'closing '+h)
for name in ['sources.csv','findings.csv','observation-obligations.csv','resource-log.csv']:
    pattern=r'### '+re.escape(name)+r'\n\n```csv\n(.*?)\n```'
    m=re.search(pattern,note,re.S);require(m is not None,'CSV block '+name)
    require(m[1]+'\n'==(A/name).read_text(),'exact CSV mirror '+name)
require(not read(A/'observation-obligations.csv'),'no new observations')
require(all(r['disposition']=='open' for r in read(A/'findings.csv')),'new findings open')
require(all(r['finding_id'].startswith('FND-U6r2-') for r in read(A/'findings.csv')),'no premature superseding rows')
summary=json.loads((A/'census-summary.json').read_text())
require(summary['product_evidence']=='not-run' and summary['packages_added']==0,'summary evidence')
ret=A/'return-manifest.json'
if ret.exists():
    for p,h in json.loads(ret.read_text())['files'].items():require(sha(ROOT/p)==h,'return manifest '+p)
print(json.dumps(dict(measured_at=subprocess.check_output(['date','-u','+%FT%TZ'],text=True).strip(),status='PASS',ancestors_verified=32,source_hashes_verified=69,sources_reread=12,original_rows=128,first_repair_rows=190,corrected_rows=199,**tally,parts=40,packages_added=0,responsibility_rows=284,case_rows=37,observations_preserved_open=12,product_evidence='not-run',limits='Structural checks only; independent semantic review and all runtime evidence outstanding'),indent=2))
