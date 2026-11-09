#!/usr/bin/env python3
"""THROWAWAY qualification only: never acquires artifacts or mutates host settings."""
import datetime,hashlib,importlib.util,json,os,pathlib,platform,sys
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
    spec=importlib.util.spec_from_file_location('s1r1_integrity',ROOT/'integrity.py');integrity=importlib.util.module_from_spec(spec);spec.loader.exec_module(integrity)
    try:
        if pathlib.Path(sys.argv[1]).resolve()!=ROOT/'admission.json':raise ValueError('admission_path')
        a,admission_digest=integrity.verified_declaration()
    except (OSError,ValueError,KeyError,TypeError,AttributeError,IndexError) as error:
        save('qualification.json',{'status':'refused','failures':['integrity:'+type(error).__name__]});print(json.dumps({'type':'prerequisite_refusal','reason':'admission_integrity'}));return 97
    now=datetime.datetime.now(datetime.timezone.utc)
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
    required={'node','python','compiler','dbusDaemon','dbusSend','bash','sh','true'}
    if a.get('profile')!='landlock-only-v6':failures.append('profile_not_reviewed')
    baseline=json.loads(integrity.bounded_json(ROOT/'provider-baseline-v6.json'))
    families={'bootstrap','pythonStdlib','pythonExtensions','compilerInternals','compilerHeaders','nativeLibraries','actionRuntime','checkoutGit'}
    if a.get('providerBaseline')!={'file':'provider-baseline-v6.json','qualified':True} or baseline.get('qualified') is not True or not baseline.get('evidenceReceipts'):failures.append('provider_baseline_unqualified')
    if set(baseline.get('requiredFamilies',[]))!=families or {r.get('family') for r in baseline.get('componentFiles',[])}!=families:failures.append('provider_component_families_missing')
    for key in ['kernel','architecture','uid','imageOS','imageVersion']:
        if baseline.get('expectedFacts',{}).get(key) is None or baseline['expectedFacts'][key]!=facts.get(key):failures.append('baseline_fact:'+key)
    for component in baseline.get('componentFiles',[]):
        try:
            target=pathlib.Path(component['path'])
            if not target.is_absolute() or target.resolve()!=pathlib.Path(component['resolvedPath']) or not component['provenanceReviewed'] or not component['evidenceReceipt']:raise ValueError('component_provenance')
            published=datetime.datetime.fromisoformat(component['publishedAt'].replace('Z','+00:00'))
            if published.tzinfo is None or (now-published).total_seconds()<7*86400:raise ValueError('component_release_age')
            if component['evidenceReceipt'] not in {r['id'] for r in baseline['evidenceReceipts']}:raise ValueError('component_receipt_missing')
            if target.stat().st_size!=component['bytes'] or digest(target)!=component['sha256']:raise ValueError('component_bytes')
        except (OSError,ValueError,KeyError,TypeError,AttributeError,IndexError):failures.append('provider_component_unqualified')
    # A new baseline is independently qualified; historical setup/env strings are never rewritten or forced equal.
    if set(a.get('executables',{}))!=required:failures.append('executable_set_not_exact')
    if not required.issubset(a.get('executables',{})):failures.append('executable_closure_missing')
    resolved=None
    if stage=='full':
        try:resolved=integrity.derive_resolution(a,admission_digest)
        except (OSError,ValueError,KeyError,TypeError,AttributeError,IndexError):failures.append('restricted_resolution_derivation')
    records=[]
    for name,record in list(a.get('executables',{}).items())+[(r['name'],r) for r in a.get('libraries',[])]:
        try:
            if record.get('artifact'):
                if stage=='bootstrap':continue
                if resolved is None:raise ValueError('artifact_unqualified')
                records.append({'name':name,**resolved['executables'][name]});continue
            if not isinstance(record.get('publishedAt'),str):raise ValueError('publication_unqualified')
            date=datetime.datetime.fromisoformat(record['publishedAt'].replace('Z','+00:00'))
            if (now-date).total_seconds()<7*86400:raise ValueError('release_age')
            if not record.get('provenanceReviewed') or not record.get('source'):raise ValueError('provenance')
            actual=digest(record['path'])
            if actual!=record['sha256']:raise ValueError('digest')
            records.append({'name':name,'path':record['path'],'sha256':actual,'version':record['version']})
        except (OSError,KeyError,ValueError,TypeError,AttributeError,IndexError):failures.append('unqualified:'+str(name))
    if not a.get('sourceHashes'):failures.append('source_hashes_missing')
    for path,expected in a.get('sourceHashes',{}).items():
        try:
            p=(ROOT/path).resolve()
            if ROOT not in p.parents or digest(p)!=expected:raise ValueError()
        except (OSError,ValueError):failures.append('source_digest:'+path)
    if not a.get('packages') or not a.get('libraries'):failures.append('dependency_closure_missing')
    if stage=='full' and not failures and resolved is not None:save('resolved-admission.json',resolved)
    save('qualification.json',{'at':now.isoformat(),'status':'refused' if failures else 'qualified','failures':failures,'records':records})
    print(json.dumps({'type':'prerequisite_refusal' if failures else 'qualified','reasons':failures}))
    return 97 if failures else 0
def refuse_malformed(error):
    # V7: any remaining malformed-structure path becomes a typed refusal (exit 97) and overwrites any earlier qualification record.
    try:save('qualification.json',{'status':'refused','failures':['malformed_structure:'+type(error).__name__]})
    except OSError:pass
    print(json.dumps({'type':'prerequisite_refusal','reason':'malformed_structure'}));return 97
if __name__=='__main__':
    try:code=main()
    except (OSError,ValueError,KeyError,TypeError,AttributeError,IndexError) as error:code=refuse_malformed(error)
    raise SystemExit(code)
