#!/usr/bin/env python3
"""FUTURE RUNNER ONLY: exact private acquisition; no installers or maintainer scripts."""
import ctypes,datetime,hashlib,importlib.util,json,os,pathlib,resource,stat,subprocess,sys,lzma,zlib,time,urllib.request,urllib.parse
ROOT=pathlib.Path(__file__).resolve().parent
OUT=ROOT/'out'
GNU_MAGIC=b'ustar  \0'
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
def load_module(name,file):
    spec=importlib.util.spec_from_file_location(name,ROOT/file);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
def read_bounded(path,limit):
    fd=os.open(path,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK|os.O_CLOEXEC)
    with os.fdopen(fd,'rb') as f:
        if not stat.S_ISREG(os.fstat(f.fileno()).st_mode):raise Refusal('openpgp_output_not_regular')
        data=f.read(limit+1)
    if len(data)>limit:raise Refusal('openpgp_output_bound')
    return data
def openpgp_verify(transaction,admission,supply,owner,integrity):
    """V8: owned gpgv check of the pinned clearsigned SHASUMS256.txt.asc against the keyring pinned in source, before any download or extraction.
    The archive line is matched in gpgv's verified --output, never in the raw signed text. Missing gpgv or any invalid signature refuses."""
    spec=supply['openpgp'];item=supply['artifacts'][0];vendor=transaction.vendor;limit=spec['maxOutputBytes']
    keyring=integrity.exact_path(ROOT/spec['keyring'],'openpgp_keyring_path');signed=integrity.exact_path(ROOT/spec['signedFile'],'openpgp_signed_path')
    if integrity.file_digest(keyring)!=spec['keyringSha256'] or integrity.file_digest(signed)!=spec['signedFileSha256']:raise Refusal('openpgp_input_digest')
    gpgv=admission['executables']['gpgv']['path']
    try:info=os.stat(gpgv)
    except OSError as error:raise Refusal('gpgv_unavailable') from error
    if not stat.S_ISREG(info.st_mode) or not os.access(gpgv,os.X_OK):raise Refusal('gpgv_unavailable')
    home=vendor/'gnupg-home';home.mkdir(mode=0o700);output=vendor/'openpgp-verified.txt';status_file=vendor/'gpgv-status.txt';stderr_file=vendor/'gpgv-stderr.txt'
    # env -i equivalent: only these four variables reach gpgv; every file it writes is bounded by RLIMIT_FSIZE.
    env={'PATH':'/usr/bin:/bin','HOME':str(home),'LANG':'C','LC_ALL':'C'}
    def limits():
        resource.setrlimit(resource.RLIMIT_FSIZE,(limit,limit));resource.setrlimit(resource.RLIMIT_CORE,(0,0))
    row={'command':'gpgv','state':'started','argv':['gpgv','--homedir','<vendor>/gnupg-home','--status-fd','1','--keyring',spec['keyring'],'--output','<vendor>/openpgp-verified.txt',spec['signedFile']],'maxBytes':limit};transaction.processes.append(row)
    try:
        with open(status_file,'xb') as status_out,open(stderr_file,'xb') as stderr_out:
            child=subprocess.Popen([gpgv,'--homedir',str(home),'--status-fd','1','--keyring',str(keyring),'--output',str(output),str(signed)],env=env,stdin=subprocess.DEVNULL,stdout=status_out,stderr=stderr_out,start_new_session=True,preexec_fn=limits)
            try:row['rc']=child.wait(timeout=min(spec['timeoutSeconds'],max(.1,180-(time.monotonic()-transaction.started))));row['state']='leader_exit_observed'
            except subprocess.TimeoutExpired:row['state']='timeout'
    finally:
        row['stop']=owner.stop_owned();save('acquisition-processes.json',transaction.processes)
    if not row['stop']['confirmed']:raise Refusal('acquisition_stop_unconfirmed')
    status=read_bounded(status_file,limit).decode('utf-8','replace');stderr=read_bounded(stderr_file,limit).decode('utf-8','replace')
    lines=[line.split() for line in status.splitlines() if line.startswith('[GNUPG:] ')];keywords=[line[1] for line in lines if len(line)>1]
    valid=[line for line in lines if len(line)>1 and line[1]=='VALIDSIG']
    record={'status':status,'stderr':stderr[:8192],'rc':row.get('rc'),'state':row['state'],'keywords':keywords}
    bad={'BADSIG','ERRSIG','EXPSIG','EXPKEYSIG','REVKEYSIG','NO_PUBKEY','NODATA','BADARMOR','FAILURE'}.intersection(keywords)
    # VALIDSIG <fpr> <date> <timestamp> <expire> <version> <reserved> <pubkey-algo> <hash-algo> <class> <primary-key-fpr>
    if row['state']!='leader_exit_observed' or row.get('rc')!=0 or bad or len(valid)!=1 or keywords.count('GOODSIG')!=1 or len(valid[0])<12 or valid[0][11]!=spec['primaryFingerprint']:
        save('acquisition-openpgp.json',{**record,'verified':False});raise Refusal('openpgp_signature_not_valid_for_pinned_primary_key')
    # V9 hardening: the VALIDSIG signature-creation timestamp (seconds since epoch, or ISO 8601 yyyymmddThhmmss) must also clear the seven-day floor.
    # GnuPG 2.4.4 doc/DETAILS (VALIDSIG): "*-TIMESTAMP may either be a number of seconds since Epoch or an ISO 8601 string
    # which can be detected by the presence of the letter 'T'". V10: any other form is the typed refusal below, not a bare ValueError.
    created=valid[0][4]
    try:created=datetime.datetime.strptime(created,'%Y%m%dT%H%M%S').replace(tzinfo=datetime.timezone.utc).timestamp() if 'T' in created else int(created)
    except ValueError as error:
        save('acquisition-openpgp.json',{**record,'verified':False,'signatureTimestamp':valid[0][4][:64]});raise Refusal('openpgp_signature_timestamp_format') from error
    if time.time()-created<7*86400:
        save('acquisition-openpgp.json',{**record,'verified':False,'signatureCreated':created});raise Refusal('openpgp_signature_below_release_age_floor')
    text=read_bounded(output,limit).decode('utf-8','strict');name=urllib.parse.urlparse(item['url']).path.rsplit('/',1)[1]
    named=[line.rstrip('\r') for line in text.split('\n') if line.rstrip('\r').endswith('  '+name)]
    if named!=[item['digest']+'  '+name]:
        save('acquisition-openpgp.json',{**record,'verified':False,'namedLines':named});raise Refusal('openpgp_archive_line_mismatch')
    result={'verified':True,'validsigPrimaryFingerprint':valid[0][11],'validsigSigningFingerprint':valid[0][2],'signatureTimestamp':valid[0][4],'signatureAgeFloorCleared':True,'pubkeyAlgorithm':valid[0][8],'hashAlgorithm':valid[0][9],'signatureClass':valid[0][10],
      'signedArchiveDigest':item['digest'],'signedFileSha256':spec['signedFileSha256'],'keyringSha256':spec['keyringSha256'],'verifiedOutputSha256':hashlib.sha256(text.encode()).hexdigest(),'verifier':'image gpgv recorded as platform surface (platform-surface.json gpgv family)'}
    save('acquisition-openpgp.json',{**record,**result});return result
XZ_MAGIC=b'\xfd7zXZ\x00';XZ_CHECK_BYTES={0:0,1:4,4:8,10:32}
def xz_integer(buf,i,end):
    # xz-file-format 1.2: at most nine bytes, minimal encoding, never past the field end.
    value=0
    for k in range(9):
        if i+k>=end:raise Refusal('xz_integer_truncated')
        byte=buf[i+k];value|=(byte&0x7F)<<(7*k)
        if not byte&0x80:
            if k and not byte:raise Refusal('xz_integer_not_minimal')
            return value,i+k+1
    raise Refusal('xz_integer_bound')
def xz_declared_layout(path,transaction):
    """V7: read fixed xz framing before any decoder exists. One single-stream file, every Block one LZMA2 filter, declared dictionary <= the supply maximum."""
    supply=transaction.supply;maximum=supply['maxXzDictionaryBytes'];memlimit=supply['xzDecoderMemlimitBytes']
    # The decoder needs slightly more than the dictionary (xz(1) DecMem); the allowance stays bounded at 8 MiB.
    if not 0<maximum<memlimit<=maximum+8388608:raise Refusal('xz_memlimit_declaration')
    with open(path,'rb',buffering=0) as f:
        size=os.fstat(f.fileno()).st_size
        def at(offset,count):
            f.seek(offset);data=f.read(count)
            if len(data)!=count:raise Refusal('xz_stream_truncated')
            return data
        if size<32:raise Refusal('xz_stream_truncated')
        header=at(0,12);footer=at(size-12,12);flags=header[6:8]
        if header[:6]!=XZ_MAGIC or flags[0] or flags[1] not in XZ_CHECK_BYTES or int.from_bytes(header[8:12],'little')!=zlib.crc32(flags):raise Refusal('xz_stream_header_not_reviewed')
        if footer[10:12]!=b'YZ' or footer[8:10]!=flags or int.from_bytes(footer[:4],'little')!=zlib.crc32(footer[4:10]):raise Refusal('xz_stream_footer_not_reviewed')
        backward=(int.from_bytes(footer[4:8],'little')+1)*4;index_at=size-12-backward
        if backward>supply['maxXzIndexBytes'] or index_at<12:raise Refusal('xz_index_bound')
        index=at(index_at,backward);end=backward-4
        if index[0] or int.from_bytes(index[end:],'little')!=zlib.crc32(index[:end]):raise Refusal('xz_index_not_reviewed')
        count,i=xz_integer(index,1,end)
        if not 0<count<=supply['maxXzBlocks']:raise Refusal('xz_block_count_bound')
        records=[]
        for _ in range(count):
            unpadded,i=xz_integer(index,i,end);uncompressed,i=xz_integer(index,i,end);records.append((unpadded,uncompressed))
        if end-i>3 or any(index[i:end]):raise Refusal('xz_index_padding')
        if sum(u for _,u in records)>supply['maxDecompressedBytes']:raise Refusal('xz_declared_uncompressed_bound')
        offset=12;blocks=[]
        for unpadded,uncompressed in records:
            transaction.deadline()
            if offset>=index_at:raise Refusal('xz_block_bound')
            length=(at(offset,1)[0]+1)*4
            if length==4 or offset+length>index_at:raise Refusal('xz_block_header_not_reviewed')
            block=at(offset,length);end=length-4;bflags=block[1]
            if int.from_bytes(block[end:],'little')!=zlib.crc32(block[:end]):raise Refusal('xz_block_header_crc')
            # Reserved bits must be zero and the filter count field must say exactly one filter.
            if bflags&0x3F:raise Refusal('xz_filter_chain_not_reviewed')
            data=unpadded-length-XZ_CHECK_BYTES[flags[1]];j=2
            if data<1:raise Refusal('xz_index_record')
            if bflags&0x40:
                declared,j=xz_integer(block,j,end)
                if declared!=data:raise Refusal('xz_block_size_mismatch')
            if bflags&0x80:
                declared,j=xz_integer(block,j,end)
                if declared!=uncompressed:raise Refusal('xz_block_size_mismatch')
            filter_id,j=xz_integer(block,j,end);properties,j=xz_integer(block,j,end)
            if filter_id!=0x21 or properties!=1 or j>=end:raise Refusal('xz_filter_not_lzma2')
            value=block[j];j+=1
            if value&0xC0 or value>40:raise Refusal('xz_dictionary_encoding')
            dictionary=0xFFFFFFFF if value==40 else (2|(value&1))<<(value//2+11)
            if dictionary>maximum:raise Refusal('xz_dictionary_above_declared_maximum')
            if any(block[j:end]):raise Refusal('xz_block_header_padding')
            blocks.append({'offset':offset,'headerBytes':length,'unpaddedBytes':unpadded,'uncompressedBytes':uncompressed,'dictionaryByte':value,'dictionaryBytes':dictionary,'sizeFieldsPresent':bflags>>6})
            offset+=(unpadded+3)&~3
        if offset!=index_at:raise Refusal('xz_single_stream_layout')
    return {'streamBytes':size,'check':flags[1],'indexBytes':backward,'blocks':blocks,'maxDictionaryBytes':maximum,'decoderMemlimitBytes':memlimit}
class RawTarStream:
    """Never invoke a high-level tar parser; produce at most the caller's bounded request."""
    def __init__(self,path,compression,transaction):
        if compression=='xz':transaction.xz.append(xz_declared_layout(path,transaction))
        self.file=open(path,'rb',buffering=0);self.transaction=transaction;self.pending=b'';self.finished=False
        self.kind=compression
        # V7: the decoder limit is the declared dictionary maximum plus a bounded allowance, never the v6 fixed 64 MiB.
        if compression=='xz':self.decoder=lzma.LZMADecompressor(format=lzma.FORMAT_XZ,memlimit=transaction.supply['xzDecoderMemlimitBytes'])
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
        self.supply=supply;self.vendor=vendor;self.expanded=0;self.staged=0;self.members=0;self.decompressed=0;self.declared=0;self.started=time.monotonic();self.processes=[];self.xz=[]
        self.links=[];self.skipped_links=0;self.long_names=0
    def deadline(self):
        if time.monotonic()-self.started>180:raise Refusal('acquisition_deadline')
    def unpack(self,archive_path,compression,dest,prefix='',selected=None):
        files={};seen=set();stream=RawTarStream(archive_path,compression,self);long_name=None
        try:
            while True:
                # Header is exactly512bytes. Unsupported metadata refuses before payload is read.
                header=stream.read(512)
                if header==bytes(512):
                    if long_name is not None:raise Refusal('tar_gnu_longname_dangling')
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
                # V8: the inspected Node archive uses GNU headers, GNU long names ('L') and three symbolic links ('2').
                # Exactly those are added: hard links, PAX, GNU long links, sparse and special entries still refuse.
                if kind not in (b'0',b'\0',b'5',b'2',b'L'):raise Refusal('tar_extended_link_sparse_or_special_not_reviewed')
                gnu=header[257:265]==GNU_MAGIC
                if not gnu and (header[257:263]!=b'ustar\0' or header[263:265]!=b'00'):raise Refusal('tar_format_not_reviewed')
                # A GNU header must leave its atime/ctime/offset/longnames/sparse/realsize area (bytes 345-499) all zero.
                if gnu and any(header[345:500]):raise Refusal('tar_gnu_extension_not_reviewed')
                size=octal(header[124:136]);mode=octal(header[100:108])
                if kind==b'L':
                    # One bounded, NUL-terminated GNU long name applies to the next real entry only; it is never written anywhere.
                    if not gnu or long_name is not None or header[:100].rstrip(b'\0')!=b'././@LongLink':raise Refusal('tar_gnu_longname_not_reviewed')
                    if not 1<size<=self.supply['maxGnuLongNameBytes']:raise Refusal('tar_gnu_longname_bound')
                    if size>self.supply['maxDecompressedBytes']-self.declared:raise Refusal('declared_payload_bound')
                    self.declared+=size;payload=stream.read(size);padding=(-size)%512
                    if padding and stream.read(padding)!=bytes(padding):raise Refusal('tar_padding_not_zero')
                    if not payload.endswith(b'\0'):raise Refusal('tar_gnu_longname_not_terminated')
                    long_name=field_text(payload);self.long_names+=1
                    if not long_name:raise Refusal('tar_gnu_longname_empty')
                    continue
                name=field_text(header[:100]);base='' if gnu else field_text(header[345:500])
                if base:name=base+'/'+name
                if long_name is not None:
                    # GNU tar stores the first 100 bytes of the long name in the following header's name field.
                    if long_name.encode()[:100]!=header[:100].rstrip(b'\0'):raise Refusal('tar_gnu_longname_mismatch')
                    name=long_name;long_name=None
                if kind==b'5' and size:raise Refusal('tar_directory_payload')
                target=None
                if kind==b'2':
                    target=field_text(header[157:257])
                    if size or not target:raise Refusal('tar_link_entry_not_reviewed')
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
                if kind==b'2':
                    # V8: a link is never materialised and can never be selected; non-selected links are skipped and recorded.
                    if chosen:raise Refusal('archive_link_not_selectable')
                    self.skipped_links+=1
                    if len(self.links)<self.supply['maxSkippedLinkRecords']:self.links.append({'path':name,'target':target})
                    continue
                if chosen and selected is not None and kind==b'5':raise Refusal('selected_member_not_regular')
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
    # V7: same no-follow regular-file bounded read as every other integrity input.
    supply=json.loads(integrity.bounded_json(ROOT/'supply.json'))
    if not isinstance(supply,dict) or not isinstance(admission,dict):raise Refusal('declaration_shape')
    if sys.platform!='linux' or not supply['authorized'] or not admission['authorized']:raise Refusal('acquisition_not_authorized')
    if admission.get('unresolved'):raise Refusal('qualification_review_incomplete')
    if not (sys.flags.isolated and sys.flags.no_site and sys.flags.dont_write_bytecode):raise Refusal('python_startup_isolation')
    owner=load_owner();vendor=ROOT/'vendor';vendor.mkdir(mode=0o700,exist_ok=False)
    downloads=vendor/'archives';downloads.mkdir();records=[];total=0;transaction=Transaction(supply,vendor)
    opener=urllib.request.build_opener(NoRedirect())
    # V8: fixed-point maps of this owned stage process (platform surface, recorded at run time; Q-44 addendum 2026-11-09).
    surface=load_module('s1r1_surface','surface.py')
    bounds=json.loads(integrity.bounded_json(integrity.exact_path(ROOT/'platform-surface-v8.json','platform_declaration_path')))['bounds'];points=[]
    def snapshot(point):
        try:points.append(surface.maps_record(point,vendor,bounds))
        except (surface.Unrecorded,OSError,ValueError) as error:raise Refusal('platform_maps_unrecorded:'+point) from error
    try:
        snapshot('acquisition:after-imports')
        # V8: OpenPGP verification of the pinned signed checksum file happens before any download or extraction.
        openpgp=openpgp_verify(transaction,admission,supply,owner,integrity)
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
            records.append({'id':item['id'],'version':item['version'],'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'bytes':count,'digest':digest.hexdigest(),'archive':str(target),'files':files,'controlFiles':control_files,'openpgp':openpgp if item['id']=='node' else None})
            save('acquisition.json',records)
        snapshot('acquisition:after-extraction')
    finally:
        save('acquisition-maps.json',{'schema':'s1r1-process-maps-v8','stage':'acquisition','points':points,'conditional':'platform files are recorded, not qualified; results are conditional on the recorded image'})
        save('acquisition-bounds.json',{'downloadBytes':total,'reservedExtractedBytes':transaction.expanded,'cumulativeDebTarBytes':transaction.staged,'decompressedBytesIncludingSkippedHeadersAndPadding':transaction.decompressed,'declaredPayloadBytesIncludingSkipped':transaction.declared,'archiveMembers':transaction.members,'completeArtifacts':len(records),'plannedArtifacts':len(supply['artifacts']),'noMaintainerScriptsExecuted':True,'xzDeclaredLayouts':transaction.xz,
          'gnuLongNameEntries':transaction.long_names,'skippedLinkCount':transaction.skipped_links,'skippedLinkEntries':transaction.links,'linksMaterialised':0})
if __name__=='__main__':
    # V7: malformed declarations or receipts (TypeError/AttributeError/IndexError) are typed refusals, never exit 1.
    # V8: RuntimeError already covers RecursionError, Refusal and an unrecorded platform snapshot.
    try:main()
    except (OSError,ValueError,KeyError,TypeError,AttributeError,IndexError,RuntimeError,lzma.LZMAError,zlib.error,subprocess.SubprocessError) as error:
        row={'type':'prerequisite_refusal','reason':str(error) if isinstance(error,Refusal) else type(error).__name__}
        # V10: the immediate cause (for example the maps snapshot's Unrecorded path) is kept, bounded; no environment is captured.
        cause=error.__cause__
        if cause is not None:row['cause']={'type':type(cause).__name__,'message':str(cause)[:512]}
        if OUT.is_dir():save('acquisition-refusal.json',row)
        print(json.dumps(row));raise SystemExit(97)
