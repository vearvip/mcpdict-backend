#!/usr/bin/env python3
"""Optional post-update hook. Never writes to the source container or its databases."""
import argparse,datetime,fcntl,json,os,re,subprocess as sp,sys,time,uuid
from pathlib import Path
from prepare_data import require,snapshot
ROOT=Path(__file__).resolve().parent

def cmd(*args):
    return sp.check_output(['docker',*args],text=True).strip()

def switch(active,staged,bak,cid):
    stopped=moved=installed=False
    try:
        cmd('stop','-t','30',cid)
        stopped=True
        active.rename(bak)
        moved=True
        staged.rename(active)
        installed=True
        cmd('start',cid)
        for i in range(30):
            if sp.run(['docker','exec',cid,'python3','-c',
                       'import urllib.request as r; r.urlopen("http://127.0.0.1:3000/api/health",timeout=3)'],
                       stdout=sp.DEVNULL,stderr=sp.DEVNULL).returncode==0: break
            time.sleep(1)
        with (ROOT/'verify.py').open('rb') as check:
            sp.run(['docker','exec','-i',cid,'python3','-','http://127.0.0.1:3000'],stdin=check,check=True)
        print('新双库通过检查。原快照保留在',bak)
    except BaseException:
        if installed:
            cmd('stop','-t','30',cid)
            active.rename(staged)
        if moved:bak.rename(active)
        if stopped:cmd('start',cid)
        raise

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--container',required=True)
    p.add_argument('--name',default='mcpdict-r11f-api')
    p.add_argument('--data',type=Path,required=True)
    args=p.parse_args()
    require(re.fullmatch('mcpdict-r11f-[a-z0-9-]{1,42}',args.name),'新版容器名无效')
    require(re.fullmatch('[a-zA-Z0-9][a-zA-Z0-9_.-]*',args.container),'来源容器名无效')
    active=args.data.resolve(strict=True)
    lock=(active.parent/'.r11f-data.lock').open('a')
    fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
    live=json.loads(cmd('inspect','--type','container',args.name))[0]
    require(live['State']['Running'] and any(m['Destination']=='/data' and not m['RW'] and m['Source']==str(active) for m in live['Mounts']) and
            any(m['Destination']=='/app' and not m['RW'] and m['Source']==str(ROOT/'runtime') for m in live['Mounts']),'容器与当前发布目录或数据库不匹配')
    source=cmd('inspect','--type','container','-f','{{.Id}}',args.container)
    require(source!=live['Id'],'无效来源')
    old=json.loads((active/'manifest.json').read_text())
    args.container=source
    if snapshot(args)==old['before']:
        print('源数据未变')
        return
    stamp=datetime.datetime.now().strftime('%Y%m%d-%H%M%S')+'-'+uuid.uuid4().hex[:6]
    stage=active.parent/('next-'+stamp)
    backup=active.parent/('previous-'+stamp)
    sp.run([sys.executable,str(ROOT/'prepare_data.py'),'--container',source,'--output',stage],check=True)
    new=json.loads((stage/'manifest.json').read_text())
    require(new['character']['version']>=old['character']['version'],'拒绝字库回退')
    sp.run([str(ROOT/'runtime'/'bun'),'--no-install',str(ROOT/'runtime'/'build-search.js')],
           env={**os.environ,'MCPDICT_DATA_DIR':str(stage)},check=True)
    (stage/'search-115.bin').chmod(0o644)
    require(new['before']==snapshot(args),'准备期间数据再次变化')
    switch(active,stage,backup,live['Id'])
if __name__=='__main__':
    main()
