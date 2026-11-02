#!/usr/bin/env python3
"""Hash/copy only declared owned evidence, after stage wrappers have observed final stop."""
import hashlib,json,os,pathlib,stat,sys
ROOT=pathlib.Path(__file__).resolve().parent;OUT=ROOT/'out'
def receipt_json(path,cap):
    fd=os.open(path,os.O_RDONLY|os.O_NOFOLLOW)
    with os.fdopen(fd,'rb',buffering=0) as source:
        before=os.fstat(source.fileno())
        if not stat.S_ISREG(before.st_mode) or before.st_size>cap:raise RuntimeError('final_receipt_read_bound')
        data=source.read(before.st_size);after=os.fstat(source.fileno())
        if len(data)!=before.st_size or (before.st_size,before.st_mtime_ns,before.st_ino)!=(after.st_size,after.st_mtime_ns,after.st_ino):raise RuntimeError('final_receipt_changed')
    return json.loads(data)
def main():
    manifest=json.load(open(ROOT/'manifest.json'));plan=manifest['artifacts'];export=OUT/'export'
    if sys.platform!='linux' or not (sys.flags.isolated and sys.flags.no_site and sys.flags.dont_write_bytecode):raise RuntimeError('runner_startup')
    if not OUT.is_dir() or OUT.is_symlink() or export.exists() or export.is_symlink():raise RuntimeError('fresh_export_required')
    export.mkdir(mode=0o700)
    stages={}
    for stage in ['acquisition','session']:
        if (OUT/(stage+'-spec.json')).exists():
            path=OUT/(stage+'-wrapper.json')
            wrapper=receipt_json(path,65536)
            if wrapper.get('stop',{}).get('confirmed') is not True:raise RuntimeError('stage_stop_unconfirmed')
            receipt=OUT/(stage+'-stop.json')
            final=receipt_json(receipt,1048576)
            checks={'wrapperExit':wrapper.get('rc')==0,'wrapperStop':wrapper.get('stop',{}).get('confirmed') is True,
              'wrapperCapture':wrapper.get('overflow') is False and wrapper.get('captureError') is None,
              'wrapperDeadline':wrapper.get('timeout') is False and wrapper.get('interrupted') is False,
              'receiptAfterExit':wrapper.get('receiptWrittenAfterSupervisorExit') is True,
              'supervisionType':final.get('type')=='supervision','leaderExited':final.get('leaderExited') is True,
              'controllerExit':final.get('rc')==0,'supervisionStop':final.get('stop',{}).get('confirmed') is True,
              'supervisionCapture':final.get('overflow') is False,'supervisionDeadline':final.get('timeout') is False and final.get('interrupted') is False}
            stages[stage]={'valid':all(checks.values()),'checks':checks,'finalReceipt':stage+'-stop.json','wrapperReceipt':stage+'-wrapper.json'}
    names=plan['fixedJSON']+[f'sample-{i}.json' for i in range(manifest['maxOuterSamples'])]
    if len(names)!=len(set(names)) or len(names)>plan['maxFiles']:raise RuntimeError('artifact_name_bound')
    rows=[];total=0
    for name in names:
        if pathlib.Path(name).name!=name or not name.endswith('.json'):raise RuntimeError('artifact_name')
        path=OUT/name
        if not path.exists():continue
        info=path.lstat()
        if not stat.S_ISREG(info.st_mode) or info.st_size>plan['maxFileBytes'] or total+info.st_size>manifest['maxArtifactBytes']-plan['hashReserveBytes']:raise RuntimeError('artifact_read_bound')
        fd=os.open(path,os.O_RDONLY|os.O_NOFOLLOW)
        with os.fdopen(fd,'rb',buffering=0) as source:
            opened=os.fstat(source.fileno())
            if not stat.S_ISREG(opened.st_mode) or (opened.st_ino,opened.st_dev)!=(info.st_ino,info.st_dev):raise RuntimeError('artifact_identity_changed')
            data=source.read(info.st_size)
        after=path.stat()
        if len(data)!=info.st_size or (after.st_size,after.st_mtime_ns,after.st_ino)!=(info.st_size,info.st_mtime_ns,info.st_ino):raise RuntimeError('artifact_changed_during_finalization')
        total+=len(data);(export/name).write_bytes(data);rows.append({'name':name,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()})
    hashes={'type':'final_artifact_hashes','files':rows,'dataBytes':total,'stageValidity':stages,
      'candidateCellEvidenceMayBeReviewed':stages.get('acquisition',{}).get('valid') is True and stages.get('session',{}).get('valid') is True,
      'validityPolicy':'Every candidate cell additionally requires its own outer/inner controls and receipt checks. Any invalid stage makes every candidate cell not-scorable. Hashing does not certify a claim.',
      'selfHashExcluded':'artifact-hashes.json','selfHashPolicy':'hash this manifest externally after artifact retrieval; no self-referential digest','missingExpectedSessionReceipt':not any(r['name']=='session-stop.json' for r in rows),'sourceOfSet':'manifest.artifacts.fixedJSON plus bounded sample indices; no other file is read or exported'}
    data=(json.dumps(hashes,indent=2)+'\n').encode()
    if len(data)>plan['hashReserveBytes'] or total+len(data)>manifest['maxArtifactBytes']:raise RuntimeError('hash_manifest_bound')
    (export/'artifact-hashes.json').write_bytes(data)
if __name__=='__main__':
    try:main()
    except (OSError,ValueError,KeyError,RuntimeError) as e:
        export=OUT/'export'
        # Only a short refusal is added; previously copied bytes remain explicitly incomplete.
        if export.is_dir() and not export.is_symlink():(export/'finalization-refusal.json').write_text(json.dumps({'type':'finalization_refusal','reason':str(e) if isinstance(e,RuntimeError) else type(e).__name__,'complete':False})+'\n')
        raise SystemExit(97)
