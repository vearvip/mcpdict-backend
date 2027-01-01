#!/usr/bin/env python3
"""Launch an isolated R11f API. Never stops or replaces an existing service."""
import argparse, hashlib,json,os,re,subprocess as sp,sys,time
from pathlib import Path
BASE=Path(__file__).resolve().parent
IMAGE='sha256:979e616872f487315bfcbf0363702aec93e81d3caa74ffd134082fa0e0631c68'
TAG='mcpdict-local/python:r11f-979e616872f4'
def require(ok,reason):
    if not ok:sys.exit(reason)
def docker(*args):
    return sp.check_output(['docker',*args],text=True).strip()
def inspect(kind,name):
    proc=sp.run(['docker',kind,'inspect','-f','{{.Id}}',name],text=True,capture_output=True)
    return proc.stdout.strip() if proc.returncode==0 else ''
def sha(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for chunk in iter(lambda:f.read(1<<20),b''):h.update(chunk)
    return h.hexdigest()
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--data',type=Path,required=True)
    parser.add_argument('--name',default='mcpdict-r11f-api')
    parser.add_argument('--ca',type=Path,help='可选，使用宿主机受信任的公共 CA 证书合集 PEM')
    parser.add_argument('--port',type=int,default=18311)
    parser.add_argument('--network',help='可选，使用与反代相同的 Docker 自定义网络')
    args=parser.parse_args()
    name=args.name
    require(re.fullmatch('mcpdict-r11f-[a-z0-9-]{1,42}',name),'请使用 mcpdict-r11f- 开头的独立服务名')
    require(docker('version','--format','{{.Server.Os}}/{{.Server.Arch}}')=='linux/amd64','此包仅支持 Linux amd64 Docker 宿主机')
    require(not inspect('container',name),'已存在同名服务，未进行替换')
    require(1024<=args.port<=65535,'端口无效')
    data=args.data.resolve(strict=True)
    manifest=json.loads((data/'manifest.json').read_text())
    require(manifest['character']['coordinates']=='WGS84','资料版本未通过预检')
    for n in ('mcpdict.db','wordlists.sqlite','flags.json'):
        f=data/n
        require(not f.is_symlink() and sha(f)==manifest['sha256'][n],n+' 与备份清单不一致')
    if inspect('image',IMAGE)!=IMAGE:
        require(not inspect('image',TAG),'目标镜像标签冲突')
        sp.run(['docker','image','load','--input',str(BASE/'python-image.tar.gz')],check=True)
    require(inspect('image',IMAGE)==IMAGE,'离线基础镜像 ID 校验未通过')
    runtime=BASE/'runtime'
    require(not any(':' in str(p) or ',' in str(p) for p in [runtime,data]),'请使用无冒号和逗号的绝对路径')
    for p in [runtime, *runtime.rglob('*')]:
        require(not p.is_symlink(),'运行目录含符号链接')
        if p.stat().st_nlink==1 or p.is_dir():
            p.chmod(0o755 if p.is_dir() or p.name=='bun' else 0o644)
    cmd=['run','--detach','--name',name,'--pull=never','--read-only','--user','1000:1000',
         '--cap-drop=ALL','--security-opt=no-new-privileges','--pids-limit=192',
         '--restart=unless-stopped','--tmpfs','/tmp:rw,nosuid,nodev,noexec,size=128m',
         '--workdir','/app','--env','MCPDICT_HOST=0.0.0.0',
         '--mount',f'type=bind,src={runtime},dst=/app,readonly',
         '--mount',f'type=bind,src={data},dst=/data,readonly']
    if args.ca:
        ca=args.ca.resolve(strict=True)
        pem=ca.read_bytes()
        require(b'BEGIN CERTIFICATE' in pem and b'PRIVATE KEY' not in pem and ',' not in str(ca),'只接受可信的公共 CA 合集')
        cmd.extend(['--mount',f'type=bind,src={ca},dst=/etc/ssl/certs/ca-certificates.crt,readonly'])
    if args.network:
        require(re.fullmatch('[a-zA-Z0-9][a-zA-Z0-9_.-]*',args.network) and args.network not in ('bridge','host','none'),'请确认代理容器的自定义网络')
        require(docker('network','inspect','-f','{{.Driver}}',args.network)=='bridge','请选择已验证的 Docker 自定义 bridge 网络')
        cmd+=['--network',args.network]
        upstream=f'{name}:3000'
    else:
        cmd+=['-p',f'127.0.0.1:{args.port}:3000']
        upstream=f'127.0.0.1:{args.port}'
    cid=docker(*cmd,IMAGE,'/app/bun','--no-install','server.js')
    print('新容器',cid,flush=True)
    for _ in range(35):
        try:
            msg=docker('exec',cid,'python3','-c','import urllib.request as r; print(r.urlopen("http://127.0.0.1:3000/api/health",timeout=3).read().decode())')
            api=json.loads(msg)['data']
            if api['release']=='R11f' and api['points']==manifest['character']['points']:
                print('健康检查通过',api,'反代上游',upstream)
                return
        except (sp.CalledProcessError,ValueError,KeyError): pass
        time.sleep(1)
    sys.exit('新容器未通过检查，请勿切换代理。检查 docker logs '+cid)
if __name__=='__main__':main()
