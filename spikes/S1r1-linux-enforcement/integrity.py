"""Future-runner integrity only. Matching bytes never supplies external execution authority."""
import copy,hashlib,json,os,pathlib,re,stat
ROOT=pathlib.Path(__file__).resolve().parent
# V8: adds the platform-surface helper and declaration, the pinned Node release keyring and the pinned clearsigned checksum file.
GOVERNING_FILES=('.gitignore', 'README.md', 'acquire.py', 'finalize.py', 'inputs/broker-contracts.json', 'inputs/broker.mjs', 'inputs/canary.py', 'inputs/landlock.py', 'inputs/node-release-keys-481637f8.kbx', 'inputs/node-v24.22.1-SHASUMS256.txt.asc', 'inputs/oracle-fixtures-v3.json', 'inputs/oracle-fixtures-v4.json', 'inputs/oracles.mjs', 'inputs/relay.c', 'inputs/srt-worker.mjs', 'inputs/supervise.py', 'inputs/workload.mjs', 'integrity.py', 'inventory.py', 'manifest.json', 'package.json', 'platform-surface-v8.json', 'prepare.py', 'provider-baseline-v6.json', 'provider-observed-v5.json', 'run.mjs', 'session.py', 'supply.json', 'surface.py')
HEX64=re.compile('[0-9a-f]{64}')
def open_regular(path):
    # V7: every integrity input is opened without following a final symlink, without blocking on a FIFO, and must be a regular file.
    fd=os.open(path,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK|getattr(os,'O_CLOEXEC',0))
    try:
        if not stat.S_ISREG(os.fstat(fd).st_mode):raise ValueError('integrity_input_not_regular')
        return os.fdopen(fd,'rb')
    except BaseException:
        os.close(fd);raise
def exact_path(path,reason):
    # No symlink at the path itself and no symlinked parent: the resolved path must equal the fixed path.
    if path.is_symlink() or path.resolve()!=path:raise ValueError(reason)
    return path
def file_digest(path):
    h=hashlib.sha256()
    with open_regular(path) as f:
        while chunk:=f.read(1048576):h.update(chunk)
    return h.hexdigest()
def bounded_json(path,limit=1048576):
    with open_regular(path) as f:data=f.read(limit+1)
    if len(data)>limit:raise ValueError('json_size_bound')
    return data
def verified_declaration():
    expected=os.environ.get('S1R1_ADMISSION_SHA256','')
    if not HEX64.fullmatch(expected):raise ValueError('admission_digest_missing')
    path=exact_path(ROOT/'admission.json','admission_symlink')
    raw=bounded_json(path)
    if hashlib.sha256(raw).hexdigest()!=expected:raise ValueError('admission_digest_mismatch')
    declaration=json.loads(raw)
    if not isinstance(declaration,dict) or not isinstance(declaration.get('sourceHashes'),dict):raise ValueError('declaration_shape')
    hashes=declaration['sourceHashes']
    if set(hashes)!=set(GOVERNING_FILES):raise ValueError('governing_source_set')
    for relative in GOVERNING_FILES:
        target=ROOT/relative
        if target.is_symlink() or target.resolve()!=target or not isinstance(hashes[relative],str) or not HEX64.fullmatch(hashes[relative]) or file_digest(target)!=hashes[relative]:raise ValueError('governing_source_digest:'+relative)
    return declaration,expected
def derive_resolution(declaration,admission_digest):
    # The selected plan has one Node archive and one extracted regular file. No supplied path is trusted.
    supply=json.loads(bounded_json(exact_path(ROOT/'supply.json','supply_path')))
    artifacts=supply.get('artifacts') if isinstance(supply,dict) else None
    if not isinstance(artifacts,list) or len(artifacts)!=1 or not isinstance(artifacts[0],dict) or artifacts[0].get('id')!='node':raise ValueError('selected_artifact_set')
    # V7: the acquisition receipt gets the same exact-path, no-symlink and regular-file checks as the other inputs.
    receipt=exact_path(ROOT/'out/acquisition.json','acquisition_receipt_path')
    item=artifacts[0];proofs=json.loads(bounded_json(receipt))
    if not isinstance(proofs,list) or len(proofs)!=1 or not isinstance(proofs[0],dict):raise ValueError('acquisition_proof_set')
    proof=proofs[0];archive=ROOT/'vendor/archives/0.tar';node=ROOT/'vendor/node/bin/node'
    if archive.is_symlink() or node.is_symlink() or archive.resolve()!=archive or node.resolve()!=node:raise ValueError('acquisition_path')
    files=proof.get('files')
    if proof.get('id')!='node' or proof.get('version')!=item['version'] or proof.get('digest')!=item['digest'] or proof.get('archive')!=str(archive) or proof.get('controlFiles')!={} or not isinstance(files,dict) or set(files)!={'node/bin/node'}:raise ValueError('acquisition_receipt_shape')
    if archive.stat().st_size!=proof.get('bytes') or not 0<archive.stat().st_size<=item['maxBytes'] or file_digest(archive)!=item['digest']:raise ValueError('acquisition_archive_digest')
    # V8: the receipt must carry the owned gpgv verification: VALIDSIG primary key, signed archive line, pinned keyring and signed file.
    pgp=supply.get('openpgp');openpgp=proof.get('openpgp')
    if not isinstance(pgp,dict) or not isinstance(openpgp,dict) or openpgp.get('verified') is not True or openpgp.get('validsigPrimaryFingerprint')!=pgp.get('primaryFingerprint') or openpgp.get('signedArchiveDigest')!=item['digest'] or openpgp.get('signedFileSha256')!=pgp.get('signedFileSha256') or openpgp.get('keyringSha256')!=pgp.get('keyringSha256'):raise ValueError('acquisition_openpgp')
    actual=file_digest(node)
    if actual!=files['node/bin/node']:raise ValueError('acquisition_member_digest')
    executables=declaration.get('executables')
    selected=executables.get('node') if isinstance(executables,dict) else None
    if not isinstance(selected,dict) or selected.get('artifact')!='node' or selected.get('relativePath')!='node/bin/node':raise ValueError('selected_node_binding')
    # V7: the declared bin/node member digest must be bound explicitly; a missing (None) digest refuses instead of accepting any member.
    if not isinstance(selected.get('sha256'),str) or not HEX64.fullmatch(selected['sha256']):raise ValueError('selected_node_digest_unbound')
    if selected['sha256']!=actual:raise ValueError('selected_node_binding')
    resolved=copy.deepcopy(declaration);resolved['executables']['node'].update(path=str(node),sha256=actual)
    resolved['runtimeRoot']=str(ROOT/'vendor/node');resolved['isolatedPath']=':'.join([str(ROOT/'vendor/node/bin'),'/usr/bin','/bin'])
    resolved['integrity']={'admissionSHA256':admission_digest,'sourceCount':len(GOVERNING_FILES),'acquisitionSHA256':file_digest(receipt),'authority':'external exact C/W approval required; integrity alone grants none'}
    # V8: bind the run-time platform-surface record and the acquisition-stage maps; every result is conditional on that recorded image.
    record_path=exact_path(ROOT/'out/platform-surface.json','platform_record_path');maps_path=exact_path(ROOT/'out/acquisition-maps.json','acquisition_maps_path')
    record=json.loads(bounded_json(record_path,4194304));maps=json.loads(bounded_json(maps_path,4194304))
    image=record.get('imageIdentity') if isinstance(record,dict) else None
    if not isinstance(image,dict) or record.get('status')!='recorded' or record.get('stage')!='bootstrap':raise ValueError('platform_record_shape')
    if not isinstance(maps,dict) or [p.get('point') for p in maps.get('points',[]) if isinstance(p,dict)]!=['acquisition:after-imports','acquisition:after-extraction']:raise ValueError('acquisition_maps_shape')
    resolved['platformSurface']={'record':'out/platform-surface.json','sha256':file_digest(record_path),'imageOS':image.get('S1R1_IMAGE_OS'),'imageVersion':image.get('S1R1_IMAGE_VERSION'),'kernelRelease':image.get('kernelRelease'),
      'acquisitionMapsSHA256':file_digest(maps_path),'conditional':'every result is conditional on this recorded image; platform files carry no pre-run age, provenance or expected-digest claim'}
    return resolved
