"""Future-runner integrity only. Matching bytes never supplies external execution authority."""
import copy,hashlib,json,os,pathlib,re
ROOT=pathlib.Path(__file__).resolve().parent
GOVERNING_FILES=('.gitignore', 'README.md', 'acquire.py', 'finalize.py', 'inputs/broker-contracts.json', 'inputs/broker.mjs', 'inputs/canary.py', 'inputs/landlock.py', 'inputs/oracle-fixtures-v3.json', 'inputs/oracle-fixtures-v4.json', 'inputs/oracles.mjs', 'inputs/relay.c', 'inputs/srt-worker.mjs', 'inputs/supervise.py', 'inputs/workload.mjs', 'integrity.py', 'inventory.py', 'manifest.json', 'package.json', 'prepare.py', 'provider-baseline-v6.json', 'provider-observed-v5.json', 'run.mjs', 'session.py', 'supply.json')
def file_digest(path):
    h=hashlib.sha256()
    with open(path,'rb') as f:
        while chunk:=f.read(1048576):h.update(chunk)
    return h.hexdigest()
def bounded_json(path,limit=1048576):
    with open(path,'rb') as f:data=f.read(limit+1)
    if len(data)>limit:raise ValueError('json_size_bound')
    return data
def verified_declaration():
    expected=os.environ.get('S1R1_ADMISSION_SHA256','')
    if not re.fullmatch('[0-9a-f]{64}',expected):raise ValueError('admission_digest_missing')
    path=ROOT/'admission.json'
    if path.is_symlink():raise ValueError('admission_symlink')
    raw=bounded_json(path)
    if hashlib.sha256(raw).hexdigest()!=expected:raise ValueError('admission_digest_mismatch')
    declaration=json.loads(raw)
    hashes=declaration.get('sourceHashes',{})
    if set(hashes)!=set(GOVERNING_FILES):raise ValueError('governing_source_set')
    for relative in GOVERNING_FILES:
        target=ROOT/relative
        if target.is_symlink() or target.resolve()!=target or not re.fullmatch('[0-9a-f]{64}',hashes[relative]) or file_digest(target)!=hashes[relative]:raise ValueError('governing_source_digest:'+relative)
    return declaration,expected
def derive_resolution(declaration,admission_digest):
    # The selected plan has one Node archive and one extracted regular file. No supplied path is trusted.
    supply=json.loads(bounded_json(ROOT/'supply.json'))
    artifacts=supply.get('artifacts',[])
    if len(artifacts)!=1 or artifacts[0].get('id')!='node':raise ValueError('selected_artifact_set')
    item=artifacts[0];proofs=json.loads(bounded_json(ROOT/'out/acquisition.json'))
    if len(proofs)!=1:raise ValueError('acquisition_proof_set')
    proof=proofs[0];archive=ROOT/'vendor/archives/0.tar';node=ROOT/'vendor/node/bin/node'
    if archive.is_symlink() or node.is_symlink() or archive.resolve()!=archive or node.resolve()!=node:raise ValueError('acquisition_path')
    if proof.get('id')!='node' or proof.get('version')!=item['version'] or proof.get('digest')!=item['digest'] or proof.get('archive')!=str(archive) or proof.get('controlFiles')!={} or set(proof.get('files',{}))!={'node/bin/node'}:raise ValueError('acquisition_receipt_shape')
    if archive.stat().st_size!=proof.get('bytes') or not 0<archive.stat().st_size<=item['maxBytes'] or file_digest(archive)!=item['digest']:raise ValueError('acquisition_archive_digest')
    actual=file_digest(node)
    if actual!=proof['files']['node/bin/node']:raise ValueError('acquisition_member_digest')
    selected=declaration['executables']['node']
    if selected.get('artifact')!='node' or selected.get('relativePath')!='node/bin/node' or selected.get('sha256') not in (None,actual):raise ValueError('selected_node_binding')
    resolved=copy.deepcopy(declaration);resolved['executables']['node'].update(path=str(node),sha256=actual)
    resolved['runtimeRoot']=str(ROOT/'vendor/node');resolved['isolatedPath']=':'.join([str(ROOT/'vendor/node/bin'),'/usr/bin','/bin'])
    resolved['integrity']={'admissionSHA256':admission_digest,'sourceCount':len(GOVERNING_FILES),'acquisitionSHA256':file_digest(ROOT/'out/acquisition.json'),'authority':'external exact C/W approval required; integrity alone grants none'}
    return resolved
