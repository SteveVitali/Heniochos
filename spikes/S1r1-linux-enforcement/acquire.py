#!/usr/bin/env python3
"""FUTURE RUNNER ONLY: exact private acquisition; no installers or maintainer scripts."""
import ctypes,datetime,hashlib,importlib.util,json,os,pathlib,resource,subprocess,sys,tarfile,time,urllib.request,urllib.parse
ROOT=pathlib.Path(__file__).resolve().parent
OUT=ROOT/'out'
class Refusal(RuntimeError):pass
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):raise Refusal('redirect_not_reviewed')
def save(name,obj):
    data=json.dumps(obj,indent=2)+'\n';target=OUT/name
    used=sum(p.stat().st_size for p in OUT.iterdir() if p.is_file() and p!=target)
    if used+len(data.encode())>20971520-65536:raise Refusal('acquisition_artifact_bound')
    target.write_text(data)
def load_owner():
    spec=importlib.util.spec_from_file_location('s1r1_owned_supervisor',ROOT/'inputs/supervise.py')
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
    if ctypes.CDLL(None,use_errno=True).prctl(36,1,0,0,0):raise Refusal('acquisition_subreaper_unavailable')
    return module
class Transaction:
    def __init__(self,supply,vendor):
        self.supply=supply;self.vendor=vendor;self.expanded=0;self.staged=0;self.members=0;self.started=time.monotonic();self.processes=[]
    def deadline(self):
        if time.monotonic()-self.started>180:raise Refusal('acquisition_deadline')
    def unpack(self,archive,dest,prefix='',selected=None):
        files={};seen=set()
        for member in archive:
            self.deadline()
            if self.members>=self.supply['maxArchiveMembers']:raise Refusal('archive_member_bound')
            self.members+=1
            name=member.name
            if prefix:
                if name.rstrip('/')==prefix.rstrip('/') and member.isdir():continue
                if not name.startswith(prefix):raise Refusal('archive_prefix')
                name=name[len(prefix):]
            while name.startswith('./'):name=name[2:]
            if not name or name=='.':continue
            relative=pathlib.PurePosixPath(name)
            if len(name.encode())>512 or relative.is_absolute() or '..' in relative.parts:raise Refusal('archive_traversal_or_path_bound')
            if selected is not None and str(relative) not in selected:continue
            if member.issym() or member.islnk() or member.sparse or not (member.isfile() or member.isdir()):raise Refusal('archive_link_sparse_or_special_requires_review')
            path=dest.joinpath(*relative.parts)
            if self.vendor.resolve() not in path.resolve().parents:raise Refusal('archive_destination')
            if member.isdir():path.mkdir(parents=True,exist_ok=True);continue
            if str(relative) in seen or path.exists():raise Refusal('archive_duplicate_file')
            seen.add(str(relative))
            # Reserve declared bytes BEFORE opening/writing any member, including .deb control/data.
            if member.size<0 or member.size>self.supply['maxExtractedBytes']-self.expanded:raise Refusal('extraction_bound')
            self.expanded+=member.size
            path.parent.mkdir(parents=True,exist_ok=True);digest=hashlib.sha256();left=member.size
            with archive.extractfile(member) as source,open(path,'xb') as target:
                while left:
                    self.deadline();chunk=source.read(min(65536,left))
                    if not chunk:raise Refusal('archive_short_member')
                    target.write(chunk);digest.update(chunk);left-=len(chunk)
            path.chmod(0o755 if member.mode&0o111 else 0o644)
            files[str(path.relative_to(self.vendor))]=digest.hexdigest()
        if selected and len(files)!=len(selected):raise Refusal('selected_archive_file_missing')
        return files
    def deb_tar(self,dpkg,target,kind,owner):
        self.deadline();remaining=self.supply['maxDebTarBytes']-self.staged
        if remaining<=0:raise Refusal('deb_tar_staging_bound')
        spool=self.vendor/'archives'/(target.name+'.'+kind+'.tar')
        safe={'PATH':'/usr/bin:/bin','HOME':str(self.vendor),'LANG':'C','LC_ALL':'C'}
        def limits():
            resource.setrlimit(resource.RLIMIT_FSIZE,(remaining,remaining));resource.setrlimit(resource.RLIMIT_CORE,(0,0))
        row={'command':kind,'archive':target.name,'state':'started','maxBytes':remaining};self.processes.append(row)
        try:
            with open(spool,'xb') as output:
                child=subprocess.Popen([dpkg,'--'+kind+'-tarfile',str(target)],env=safe,stdin=subprocess.DEVNULL,stdout=output,stderr=subprocess.DEVNULL,start_new_session=True,preexec_fn=limits)
                try:row['rc']=child.wait(timeout=min(10,max(.1,180-(time.monotonic()-self.started))));row['state']='leader_exit_observed'
                except subprocess.TimeoutExpired:row['state']='timeout'
        finally:
            row['stop']=owner.stop_owned();save('acquisition-processes.json',self.processes)
        size=spool.stat().st_size;self.staged+=size
        if not row['stop']['confirmed']:raise Refusal('acquisition_stop_unconfirmed')
        if row['state']!='leader_exit_observed' or row.get('rc')!=0 or size>=remaining:raise Refusal('deb_tar_incomplete_or_bound')
        return spool

def main():
    supply=json.load(open(ROOT/'supply.json'));admission=json.load(open(sys.argv[1]))
    if sys.platform!='linux' or not supply['authorized'] or not admission['authorized']:raise Refusal('acquisition_not_authorized')
    if admission.get('unresolved'):raise Refusal('qualification_review_incomplete')
    if not (sys.flags.isolated and sys.flags.no_site and sys.flags.dont_write_bytecode):raise Refusal('python_startup_isolation')
    owner=load_owner();vendor=ROOT/'vendor';vendor.mkdir(mode=0o700,exist_ok=False)
    downloads=vendor/'archives';downloads.mkdir();records=[];total=0;transaction=Transaction(supply,vendor)
    opener=urllib.request.build_opener(NoRedirect())
    try:
        for index,item in enumerate(supply['artifacts']):
            transaction.deadline()
            published=datetime.datetime.fromisoformat(item['publishedAt'].replace('Z','+00:00'))
            if (datetime.datetime.now(datetime.timezone.utc)-published).total_seconds()<7*86400:raise Refusal('release_age')
            url=urllib.parse.urlparse(item['url'])
            if url.scheme!='https' or url.hostname not in supply['networkHosts'] or url.username or url.password:raise Refusal('artifact_url')
            target=downloads/(str(index)+('.deb' if item['kind']=='deb' else '.tar'))
            digest=hashlib.new(item['algorithm']);count=0
            with opener.open(item['url'],timeout=15) as response,open(target,'xb') as output:
                while True:
                    transaction.deadline()
                    allowance=min(item['maxBytes']-count,supply['maxDownloadBytes']-total)
                    if allowance<=0:raise Refusal('download_bound')
                    chunk=response.read(min(65536,allowance))
                    if not chunk:break
                    count+=len(chunk);total+=len(chunk);digest.update(chunk);output.write(chunk)
            if digest.hexdigest()!=item['digest']:raise Refusal('artifact_digest')
            dest=vendor/item['destination']
            if vendor.resolve() not in dest.resolve().parents:raise Refusal('destination_scope')
            dest.mkdir(parents=True,exist_ok=True)
            control_files={}
            if item['kind']=='tar':
                with tarfile.open(target) as archive:files=transaction.unpack(archive,dest,item['prefix'],{'bin/node'} if item['id']=='node' else None)
            elif item['kind']=='deb':
                control=vendor/('control-'+item['id']);control.mkdir()
                # dpkg-deb only emits tar streams; it never extracts files or executes control scripts.
                for kind,directory in [('ctrl',control),('fsys',dest)]:
                    spool=transaction.deb_tar(admission['executables']['dpkgDeb']['path'],target,kind,owner)
                    with tarfile.open(spool,mode='r:') as archive:extracted=transaction.unpack(archive,directory)
                    if kind=='ctrl':control_files=extracted
                    else:files=extracted
                    spool.unlink()
                control_text=[];control_bytes=0
                for relative,value in control_files.items():
                    file=vendor/relative;size=file.stat().st_size
                    if size>65536 or size>supply['maxControlTextBytes']-control_bytes:raise Refusal('control_text_bound')
                    control_bytes+=size;control_text.append({'path':relative,'sha256':value,'contents':file.read_text(errors='replace')})
                save('acquisition-control-'+item['id']+'.json',control_text)
            else:raise Refusal('archive_kind')
            records.append({'id':item['id'],'version':item['version'],'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'bytes':count,'digest':digest.hexdigest(),'archive':str(target),'files':files,'controlFiles':control_files})
            save('acquisition.json',records)
    finally:
        save('acquisition-bounds.json',{'downloadBytes':total,'reservedExtractedBytes':transaction.expanded,'cumulativeDebTarBytes':transaction.staged,'archiveMembers':transaction.members,'completeArtifacts':len(records),'plannedArtifacts':len(supply['artifacts']),'noMaintainerScriptsExecuted':True})
if __name__=='__main__':
    try:main()
    except (OSError,ValueError,KeyError,RuntimeError,tarfile.TarError,subprocess.SubprocessError) as error:
        row={'type':'prerequisite_refusal','reason':str(error) if isinstance(error,Refusal) else type(error).__name__}
        if OUT.is_dir():save('acquisition-refusal.json',row)
        print(json.dumps(row));raise SystemExit(97)
