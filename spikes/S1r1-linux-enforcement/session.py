#!/usr/bin/env python3
"""Outer ownership boundary: the Node controller and all fixtures are supervised."""
import json,os,pathlib,sys
root=pathlib.Path(__file__).resolve().parent
admission=json.load(open(sys.argv[1]))
if not admission['authorized'] or admission.get('unresolved'):raise SystemExit(97)
out=root/'out';out.mkdir(exist_ok=True)
env={'PATH':admission['isolatedPath'],'HOME':str(out/'session-home'),'TMPDIR':str(out/'session-tmp'),'LANG':'C','LC_ALL':'C'}
for name in ('HOME','TMPDIR'):pathlib.Path(env[name]).mkdir(exist_ok=True)
spec={'session':True,'timeoutSeconds':1200,'argv':[admission['executables']['node']['path'],str(root/'run.mjs'),'--admission',str(pathlib.Path(sys.argv[1]).resolve())],'cwd':str(root),'env':env}
path=out/'session-spec.json';path.write_text(json.dumps(spec))
fd=os.open(out/'session-stop.json',os.O_WRONLY|os.O_CREAT|os.O_TRUNC,0o600);os.dup2(fd,1);os.close(fd)
os.execve(admission['executables']['python']['path'],[admission['executables']['python']['path'],'-I','-S','-B',str(root/'inputs/supervise.py'),str(path)],env)
