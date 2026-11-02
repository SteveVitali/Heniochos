#!/usr/bin/env python3
"""THROWAWAY qualification only: never acquires artifacts or mutates host settings."""
import datetime,hashlib,json,os,pathlib,platform,sys
ROOT=pathlib.Path(__file__).resolve().parent
OUT=ROOT/'out';OUT.mkdir(exist_ok=True)
def save(name,data):(OUT/name).write_text(json.dumps(data,indent=2)+'\n')
def digest(path):
    h=hashlib.sha256()
    with open(path,'rb') as f:
        while chunk:=f.read(1048576):h.update(chunk)
    return h.hexdigest()
def fact(path):
    try:return pathlib.Path(path).read_text()[:4096]
    except OSError as e:return {'unavailable':e.errno}
def main():
    a=json.load(open(sys.argv[1]));now=datetime.datetime.now(datetime.timezone.utc)
    stage=sys.argv[2] if len(sys.argv)>2 else 'bootstrap'
    facts={'at':now.isoformat(),'kernel':platform.release(),'architecture':platform.machine(),'uid':os.getuid(),
      'distro':fact('/etc/os-release'),'selfStatus':{line.split(':')[0]:line.split(':',1)[1].strip() for line in fact('/proc/self/status').splitlines() if line.startswith(('Uid:','Gid:','Cap','NoNewPrivs:','Seccomp:'))} if sys.platform=='linux' else {},
      'usernsClone':fact('/proc/sys/kernel/unprivileged_userns_clone'),
      'apparmorUserns':fact('/proc/sys/kernel/apparmor_restrict_unprivileged_userns'),
      'maxUserNamespaces':fact('/proc/sys/user/max_user_namespaces'),
      'lsm':fact('/sys/kernel/security/lsm'),'apparmorEnabled':fact('/sys/module/apparmor/parameters/enabled'),
      'yama':fact('/proc/sys/kernel/yama/ptrace_scope'),
      'imageVersion':os.environ.get('S1R1_IMAGE_VERSION'),'imageOS':os.environ.get('S1R1_IMAGE_OS'),
      'run':os.environ.get('S1R1_RUN_ID'),'attempt':os.environ.get('S1R1_RUN_ATTEMPT'),'workflowSha':os.environ.get('S1R1_COMMIT'),'sourceSha':os.environ.get('S1R1_SOURCE_COMMIT')}
    save('baseline-inventory.json' if stage=='bootstrap' else 'post-acquisition-inventory.json',facts)
    failures=[]
    if sys.platform!='linux' or platform.machine()!='x86_64':failures.append('runner_architecture')
    if a.get('authorized') is not True:failures.append('not_authorized')
    if a.get('unresolved'):failures.append('unresolved_prerequisites')
    if os.environ.get('S1R1_RUN_ATTEMPT')!='1':failures.append('attempt_not_one')
    if os.environ.get('S1R1_BRANCH')!=a.get('branch'):failures.append('branch_mismatch')
    if os.environ.get('S1R1_IMAGE_VERSION')!=a.get('expectedImageVersion'):failures.append('image_mismatch')
    # Workflow commit W checks out an exact earlier source commit C. No source file embeds its own SHA.
    source=os.environ.get('S1R1_SOURCE_COMMIT','')
    if len(source)!=40 or source!=os.environ.get('S1R1_CHECKED_OUT_SHA'):failures.append('reviewed_source_checkout_mismatch')
    required={'node','python','bwrap','socat','rg','compiler','dbusDaemon','dbusSend','bash','sh','true','applySeccomp','dpkgDeb'}
    if not required.issubset(a.get('executables',{})):failures.append('executable_closure_missing')
    records=[]
    for name,record in list(a.get('executables',{}).items())+[(r['name'],r) for r in a.get('libraries',[])]:
        try:
            if record.get('artifact'):
                if stage=='bootstrap':continue
                record['path']=str(ROOT/'vendor'/record['relativePath'])
                proofs=json.load(open(OUT/'acquisition.json'))
                proof=next(p for p in proofs if p.get('id')==record['artifact'])
                supply=json.load(open(ROOT/'supply.json'))
                expected=next(p for p in supply['artifacts'] if p['id']==record['artifact'])
                if proof['digest']!=expected['digest'] or hashlib.new(expected['algorithm'],pathlib.Path(proof['archive']).read_bytes()).hexdigest()!=expected['digest']:raise ValueError('archive_proof')
                actual=digest(record['path'])
                if actual!=proof['files'][record['relativePath']]:raise ValueError('extracted_content')
                if record.get('sha256') and actual!=record['sha256']:raise ValueError('selected_binary')
                record['sha256']=actual;records.append({'name':name,**record});continue
            if not isinstance(record.get('publishedAt'),str):raise ValueError('publication_unqualified')
            date=datetime.datetime.fromisoformat(record['publishedAt'].replace('Z','+00:00'))
            if (now-date).total_seconds()<7*86400:raise ValueError('release_age')
            if not record.get('provenanceReviewed') or not record.get('source'):raise ValueError('provenance')
            actual=digest(record['path'])
            if actual!=record['sha256']:raise ValueError('digest')
            records.append({'name':name,'path':record['path'],'sha256':actual,'version':record['version']})
        except (OSError,KeyError,ValueError):failures.append('unqualified:'+name)
    if not a.get('sourceHashes'):failures.append('source_hashes_missing')
    for path,expected in a.get('sourceHashes',{}).items():
        try:
            p=(ROOT/path).resolve()
            if ROOT not in p.parents or digest(p)!=expected:raise ValueError()
        except (OSError,ValueError):failures.append('source_digest:'+path)
    if not a.get('packages') or not a.get('libraries'):failures.append('dependency_closure_missing')
    if stage=='full':
        try:
            proofs=json.load(open(OUT/'acquisition.json'));expected=json.load(open(ROOT/'supply.json'))['artifacts']
            if {p['id'] for p in proofs if 'id' in p}!={p['id'] for p in expected}:raise ValueError('artifact_set')
            for item in expected:
                proof=next(p for p in proofs if p.get('id')==item['id'])
                if proof['version']!=item['version'] or proof['digest']!=item['digest']:raise ValueError('artifact_identity')
                for rel,value in (proof['files']|proof.get('controlFiles',{})).items():
                    if digest(ROOT/'vendor'/rel)!=value:raise ValueError('closure_digest')
            for package in a['packages']:
                if package['name'].startswith('@') or package['name'] in ('commander','node-forge','zod'):
                    meta=json.load(open(ROOT/'vendor/node_modules'/package['name']/'package.json'))
                    if meta['version']!=package['version']:raise ValueError('npm_version')
        except (OSError,ValueError,KeyError,StopIteration):failures.append('actual_artifact_closure')
        a['runtimeRoot']=str(ROOT/'vendor/node');a['srtRoot']=str(ROOT/'vendor/node_modules/@anthropic-ai/sandbox-runtime')
        a['isolatedPath']=':'.join([str(ROOT/'vendor/node/bin'),str(ROOT/'vendor/ubuntu/usr/bin'),'/usr/bin','/bin'])
        if not failures:save('resolved-admission.json',a)
    save('qualification.json',{'at':now.isoformat(),'status':'refused' if failures else 'qualified','failures':failures,'records':records})
    print(json.dumps({'type':'prerequisite_refusal' if failures else 'qualified','reasons':failures}))
    return 97 if failures else 0
if __name__=='__main__':raise SystemExit(main())
