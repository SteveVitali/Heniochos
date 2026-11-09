#!/usr/bin/env python3
"""THROWAWAY qualification only: never acquires artifacts or mutates host settings."""
import datetime,hashlib,importlib.util,json,os,pathlib,platform,sys
ROOT=pathlib.Path(__file__).resolve().parent
OUT=ROOT/'out';OUT.mkdir(exist_ok=True)
# V8: typed-refusal classes include RuntimeError and its subclass RecursionError (symlink loops, deep JSON nesting).
MALFORMED=(OSError,ValueError,KeyError,TypeError,AttributeError,IndexError,RuntimeError,RecursionError)
def save(name,data):(OUT/name).write_text(json.dumps(data,indent=2)+'\n')
def digest(path):
    h=hashlib.sha256()
    with open(path,'rb') as f:
        while chunk:=f.read(1048576):h.update(chunk)
    return h.hexdigest()
def fact(path):
    try:return pathlib.Path(path).read_text()[:4096]
    except OSError as e:return {'unavailable':e.errno}
def load(name,file):
    spec=importlib.util.spec_from_file_location(name,ROOT/file);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
def main():
    integrity=load('s1r1_integrity','integrity.py')
    try:
        if pathlib.Path(sys.argv[1]).resolve()!=ROOT/'admission.json':raise ValueError('admission_path')
        a,admission_digest=integrity.verified_declaration()
    except MALFORMED as error:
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
    if stage not in ('bootstrap','full'):failures.append('stage_not_reviewed')
    if sys.platform!='linux' or platform.machine()!='x86_64':failures.append('runner_architecture')
    if a.get('authorized') is not True:failures.append('not_authorized')
    if a.get('unresolved'):failures.append('unresolved_prerequisites')
    if os.environ.get('S1R1_RUN_ATTEMPT')!='1':failures.append('attempt_not_one')
    if os.environ.get('S1R1_BRANCH')!=a.get('branch'):failures.append('branch_mismatch')
    # V8: the image identity is recorded at run time (platform-surface.json), never compared with a pre-run expectation.
    if a.get('imageIdentity')!='record-at-run-time' or 'expectedImageVersion' in a:failures.append('image_identity_mode_not_reviewed')
    # Workflow commit W checks out an exact earlier source commit C. No source file embeds its own SHA.
    source=os.environ.get('S1R1_SOURCE_COMMIT','')
    if len(source)!=40 or source!=os.environ.get('S1R1_CHECKED_OUT_SHA'):failures.append('reviewed_source_checkout_mismatch')
    required={'node','python','compiler','dbusDaemon','dbusSend','bash','sh','true','gpgv'}
    if a.get('profile')!='landlock-only-v6':failures.append('profile_not_reviewed')
    # V8 platform surface (DECISIONS Q-44 addendum 2026-11-09): bootstrap records every declared family; full re-verifies it unchanged.
    record=None
    if a.get('providerBaseline')!={'mode':'record-at-run-time','declaration':'platform-surface-v8.json','record':'out/platform-surface.json'}:failures.append('platform_surface_mode_not_reviewed')
    try:
        surface=load('s1r1_surface','surface.py')
        declaration=json.loads(integrity.bounded_json(integrity.exact_path(ROOT/'platform-surface-v8.json','platform_declaration_path')))
        if not isinstance(declaration,dict) or declaration.get('mode')!='record-at-run-time':raise ValueError('platform_declaration_shape')
        if stage=='bootstrap':
            record=surface.record(declaration,ROOT,os.environ,stage)
            data=json.dumps(record,indent=2)+'\n'
            if len(data.encode())>declaration['bounds']['maxRecordBytes']:raise ValueError('platform_record_bound')
            (OUT/'platform-surface.json').write_text(data)
        else:
            record=json.loads(integrity.bounded_json(integrity.exact_path(OUT/'platform-surface.json','platform_record_path'),declaration['bounds']['maxRecordBytes']))
            if not isinstance(record,dict) or record.get('status')!='recorded' or record.get('stage')!='bootstrap':raise ValueError('platform_record_shape')
            image=record.get('imageIdentity',{})
            if image.get('S1R1_IMAGE_OS')!=os.environ.get('S1R1_IMAGE_OS') or image.get('S1R1_IMAGE_VERSION')!=os.environ.get('S1R1_IMAGE_VERSION') or image.get('kernelRelease')!=os.uname().release:failures.append('platform_image_changed_between_stages')
            if surface.verify_unchanged(declaration,record):failures.append('platform_surface_changed_between_stages')
    except MALFORMED as error:
        failures.append('platform_surface_unrecorded:'+(str(error) if type(error).__name__=='Unrecorded' else type(error).__name__));record=None
    if set(a.get('executables',{}))!=required:failures.append('executable_set_not_exact')
    if not required.issubset(a.get('executables',{})):failures.append('executable_closure_missing')
    resolved=None
    if stage=='full':
        try:resolved=integrity.derive_resolution(a,admission_digest)
        except MALFORMED:failures.append('restricted_resolution_derivation')
    # V8: platform executables are recorded (no expected digest, no age claim); the adopted Node keeps its exact resolution.
    recorded={path:row for row in (record or {}).get('files',[]) for path in row.get('paths',[])}
    records=[]
    for name,entry in a.get('executables',{}).items():
        try:
            if entry.get('artifact'):
                if stage=='bootstrap':continue
                if resolved is None:raise ValueError('artifact_unqualified')
                records.append({'name':name,'class':'adopted',**resolved['executables'][name]});continue
            if entry.get('class')!='platform-surface':raise ValueError('executable_class_not_reviewed')
            row=recorded[entry['path']]
            records.append({'name':name,'class':'platform-surface','path':entry['path'],'resolvedPath':row['resolvedPath'],'bytes':row['bytes'],'sha256':row['sha256']})
        except (KeyError,ValueError,TypeError,AttributeError,IndexError):failures.append('unrecorded:'+str(name))
    if not a.get('sourceHashes'):failures.append('source_hashes_missing')
    for path,expected in a.get('sourceHashes',{}).items():
        try:
            p=(ROOT/path).resolve()
            if ROOT not in p.parents or digest(p)!=expected:raise ValueError()
        except (OSError,ValueError,RuntimeError):failures.append('source_digest:'+path)
    if not a.get('packages') or not (record or {}).get('families',{}).get('loaderAndLibraries',{}).get('closure'):failures.append('dependency_closure_missing')
    if stage=='full' and not failures and resolved is not None:save('resolved-admission.json',resolved)
    save('qualification.json',{'at':now.isoformat(),'stage':stage,'status':'refused' if failures else 'qualified','failures':failures,'records':records,
      'platformSurface':{'record':'out/platform-surface.json','sha256':digest(OUT/'platform-surface.json') if (OUT/'platform-surface.json').is_file() else None,'conditional':'results are conditional on the recorded image'}})
    print(json.dumps({'type':'prerequisite_refusal' if failures else 'qualified','reasons':failures}))
    return 97 if failures else 0
def refuse_malformed(error):
    # V7: any remaining malformed-structure path becomes a typed refusal (exit 97) and overwrites any earlier qualification record.
    try:save('qualification.json',{'status':'refused','failures':['malformed_structure:'+type(error).__name__]})
    except OSError:pass
    print(json.dumps({'type':'prerequisite_refusal','reason':'malformed_structure'}));return 97
if __name__=='__main__':
    try:code=main()
    except MALFORMED as error:code=refuse_malformed(error)
    raise SystemExit(code)
