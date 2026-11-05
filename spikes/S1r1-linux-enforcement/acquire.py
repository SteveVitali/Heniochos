#!/usr/bin/env python3
"""FUTURE RUNNER ONLY: exact private acquisition; no installers or maintainer scripts."""
import ctypes,datetime,hashlib,importlib.util,json,os,pathlib,resource,subprocess,sys,lzma,zlib,time,urllib.request,urllib.parse
ROOT=pathlib.Path(__file__).resolve().parent
OUT=ROOT/'out'
class Refusal(RuntimeError):pass
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):raise Refusal('redirect_not_reviewed')
def save(name,obj):
    data=json.dumps(obj,indent=2)+'\n';target=OUT/name
    used=sum(p.stat().st_size for p in OUT.iterdir() if p.is_file() and p!=target)
    if used+len(data.encode())>20971520-4194304:raise Refusal('acquisition_artifact_bound')
    target.write_text(data)
def load_owner():
    spec=importlib.util.spec_from_file_location('s1r1_owned_supervisor',ROOT/'inputs/supervise.py')
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
    if ctypes.CDLL(None,use_errno=True).prctl(36,1,0,0,0):raise Refusal('acquisition_subreaper_unavailable')
    return module
class RawTarStream:
    """Never invoke a high-level tar parser; produce at most the caller's bounded request."""
    def __init__(self,path,compression,transaction):
        self.file=open(path,'rb',buffering=0);self.transaction=transaction;self.pending=b'';self.finished=False
        self.kind=compression
        if compression=='xz':self.decoder=lzma.LZMADecompressor(format=lzma.FORMAT_XZ,memlimit=67108864)
        elif compression=='gzip':self.decoder=zlib.decompressobj(wbits=31)
        elif compression=='raw':self.decoder=None
        else:raise Refusal('compression_not_reviewed')
    def close(self):self.file.close()
    def read(self,size,eof_ok=False):
        if not 0<size<=65536:raise Refusal('raw_read_request_bound')
        chunks=[];count=0
        while count<size and not self.finished:
            self.transaction.deadline()
            remaining=self.transaction.supply['maxDecompressedBytes']-self.transaction.decompressed
            if size-count>remaining:raise Refusal('decompressed_stream_bound')
            if self.decoder is None:
                chunk=self.file.read(size-count)
                if not chunk:self.finished=True
            else:
                if self.decoder.eof:
                    if self.decoder.unused_data or self.file.read(1):raise Refusal('concatenated_or_trailing_compression')
                    self.finished=True;continue
                if self.kind=='gzip':
                    data=self.pending or self.file.read(65536)
                    if not data:raise Refusal('compressed_stream_truncated')
                    chunk=self.decoder.decompress(data,size-count);self.pending=self.decoder.unconsumed_tail
                else:
                    data=self.file.read(65536) if self.decoder.needs_input else b''
                    if self.decoder.needs_input and not data:raise Refusal('compressed_stream_truncated')
                    chunk=self.decoder.decompress(data,max_length=size-count)
            self.transaction.decompressed+=len(chunk);count+=len(chunk);chunks.append(chunk)
        data=b''.join(chunks)
        if len(data)!=size and not (eof_ok and not data):raise Refusal('raw_tar_truncated')
        return data

def octal(field):
    value=field.strip(b' \0')
    if not value or any(c not in b'01234567' for c in value):raise Refusal('tar_number_encoding_not_reviewed')
    return int(value,8)
def field_text(field):
    head,_,tail=field.partition(b'\0')
    if tail.strip(b'\0'):raise Refusal('tar_text_encoding')
    return head.decode('utf-8')

class Transaction:
    def __init__(self,supply,vendor):
        self.supply=supply;self.vendor=vendor;self.expanded=0;self.staged=0;self.members=0;self.decompressed=0;self.declared=0;self.started=time.monotonic();self.processes=[]
    def deadline(self):
        if time.monotonic()-self.started>180:raise Refusal('acquisition_deadline')
    def unpack(self,archive_path,compression,dest,prefix='',selected=None):
        files={};seen=set();stream=RawTarStream(archive_path,compression,self)
        try:
            while True:
                # Header is exactly512bytes. Unsupported metadata refuses before payload is read.
                header=stream.read(512)
                if header==bytes(512):
                    if stream.read(512)!=bytes(512):raise Refusal('tar_end_marker')
                    while True:
                        tail=stream.read(512,eof_ok=True)
                        if not tail:break
                        if tail!=bytes(512):raise Refusal('tar_nonzero_trailing_data')
                    break
                if self.members>=self.supply['maxArchiveMembers']:raise Refusal('archive_member_bound')
                self.members+=1
                expected=octal(header[148:156])
                if sum(header[:148])+8*32+sum(header[156:])!=expected:raise Refusal('tar_header_checksum')
                kind=header[156:157]
                if kind not in (b'0',b'\0',b'5'):raise Refusal('tar_extended_link_sparse_or_special_not_reviewed')
                if header[257:263]!=b'ustar\0' or header[263:265]!=b'00':raise Refusal('tar_format_not_reviewed')
                name=field_text(header[:100]);base=field_text(header[345:500])
                if base:name=base+'/'+name
                size=octal(header[124:136]);mode=octal(header[100:108])
                if kind==b'5' and size:raise Refusal('tar_directory_payload')
                if size>self.supply['maxDecompressedBytes']-self.declared:raise Refusal('declared_payload_bound')
                self.declared+=size
                while name.startswith('./'):name=name[2:]
                full=pathlib.PurePosixPath(name)
                if len(name.encode())>512 or full.is_absolute() or '..' in full.parts:raise Refusal('archive_traversal_or_path_bound')
                if name in seen:raise Refusal('archive_duplicate_member')
                seen.add(name)
                relative=name
                if prefix:
                    if name.rstrip('/')==prefix.rstrip('/') and kind==b'5':relative=''
                    elif not name.startswith(prefix):raise Refusal('archive_prefix')
                    else:relative=name[len(prefix):]
                chosen=bool(relative and relative!='.' and (selected is None or relative in selected))
                path=dest.joinpath(*pathlib.PurePosixPath(relative).parts)
                if chosen and self.vendor.resolve() not in path.resolve().parents:raise Refusal('archive_destination')
                output=None;digest=hashlib.sha256()
                if chosen and kind==b'5':path.mkdir(parents=True,exist_ok=True)
                elif chosen:
                    if path.exists():raise Refusal('archive_duplicate_file')
                    if size>self.supply['maxExtractedBytes']-self.expanded:raise Refusal('extraction_bound')
                    self.expanded+=size;path.parent.mkdir(parents=True,exist_ok=True);output=open(path,'xb')
                try:
                    left=size
                    while left:
                        chunk=stream.read(min(65536,left));left-=len(chunk)
                        if output:output.write(chunk);digest.update(chunk)
                    padding=(-size)%512
                    if padding and stream.read(padding)!=bytes(padding):raise Refusal('tar_padding_not_zero')
                finally:
                    if output:output.close()
                if chosen and kind!=b'5':
                    path.chmod(0o755 if mode&0o111 else 0o644);files[str(path.relative_to(self.vendor))]=digest.hexdigest()
        finally:stream.close()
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
    spec=importlib.util.spec_from_file_location('s1r1_integrity',ROOT/'integrity.py');integrity=importlib.util.module_from_spec(spec);spec.loader.exec_module(integrity)
    admission,_=integrity.verified_declaration()
    if pathlib.Path(sys.argv[1]).resolve()!=ROOT/'admission.json':raise Refusal('admission_path')
    supply=json.load(open(ROOT/'supply.json'))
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
                files=transaction.unpack(target,item['compression'],dest,item['prefix'],{'bin/node'} if item['id']=='node' else None)
            elif item['kind']=='deb':
                control=vendor/('control-'+item['id']);control.mkdir()
                # dpkg-deb only emits tar streams; it never extracts files or executes control scripts.
                for kind,directory in [('ctrl',control),('fsys',dest)]:
                    spool=transaction.deb_tar(admission['executables']['dpkgDeb']['path'],target,kind,owner)
                    extracted=transaction.unpack(spool,'raw',directory)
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
        save('acquisition-bounds.json',{'downloadBytes':total,'reservedExtractedBytes':transaction.expanded,'cumulativeDebTarBytes':transaction.staged,'decompressedBytesIncludingSkippedHeadersAndPadding':transaction.decompressed,'declaredPayloadBytesIncludingSkipped':transaction.declared,'archiveMembers':transaction.members,'completeArtifacts':len(records),'plannedArtifacts':len(supply['artifacts']),'noMaintainerScriptsExecuted':True})
if __name__=='__main__':
    try:main()
    except (OSError,ValueError,KeyError,RuntimeError,lzma.LZMAError,zlib.error,subprocess.SubprocessError) as error:
        row={'type':'prerequisite_refusal','reason':str(error) if isinstance(error,Refusal) else type(error).__name__}
        if OUT.is_dir():save('acquisition-refusal.json',row)
        print(json.dumps(row));raise SystemExit(97)
