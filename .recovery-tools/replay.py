import json,os,re,subprocess,base64,sys
HERE=os.path.dirname(os.path.abspath(__file__))
R=os.path.join(HERE,'root'); LOG=open(os.path.join(HERE,'replay.log'),'w')
HOME='/Users/yifanxu'; LAB=HOME+'/Ephemeral-AI-Lab'; MZ=LAB+'/math-zen'
os.makedirs(R+MZ,exist_ok=True); os.makedirs(R+'/ptmp',exist_ok=True); os.makedirs(HERE+'/images',exist_ok=True)
def mp(p):  # map a real path into the sandbox
    p=os.path.expanduser(p) if p.startswith('~') else p
    p=re.sub(r'^(/private)?/tmp/',R+'/ptmp/',p)
    return R+p if p.startswith('/Users/') else p
def rw(cmd):
    cmd=re.sub(r'(/private)?/tmp/claude-501',R+'/ptmp/claude-501',cmd)
    cmd=cmd.replace(HOME,R+HOME)
    return cmd
DENY=re.compile(r'\b(kill|pkill|killall|lsof|osascript|launchctl|npm|npx|gh|docker|caffeinate|ffmpeg|say)\b|(^|[;&|]\s*)open\s|git\s+(push|commit|clone)|http\.server|tools/dev\.mjs|node\s+dev')
PROFILE=f'''(version 1)(allow default)(deny network-outbound (remote ip))(deny network-bind)
(deny file-write* (require-not (require-any (subpath "{R}") (subpath "/dev") (subpath "/private/var/folders"))))
(deny signal (target others))'''
cwd={}
ev=json.load(open(os.path.join(HERE,'events.json')))
stats={'write':0,'edit':0,'edit_fail':0,'read_snap':0,'img':0,'bash':0,'bash_skip':0,'bash_fail':0}
def wfile(path,content,mode='w'):
    q=mp(path); os.makedirs(os.path.dirname(q),exist_ok=True)
    open(q,mode).write(content)
for e in ev:
    n=e['name']; i=e['input']; r=(e.get('result') or {}); tur=r.get('tur')
    if n=='Write':
        if r.get('is_error'): continue
        wfile(i['file_path'],i.get('content','')); stats['write']+=1
    elif n=='Edit':
        if r.get('is_error'): continue
        q=mp(i['file_path'])
        if isinstance(tur,dict) and tur.get('originalFile'): wfile(i['file_path'],tur['originalFile'])
        s=open(q).read() if os.path.exists(q) else None
        if s is None or i['old_string'] not in s: stats['edit_fail']+=1; print('EDIT-FAIL',e['ts'],i['file_path'],file=LOG); continue
        s=s.replace(i['old_string'],i['new_string']) if i.get('replace_all') else s.replace(i['old_string'],i['new_string'],1)
        wfile(i['file_path'],s); stats['edit']+=1
    elif n=='Read':
        if not isinstance(tur,dict): continue
        fi=tur.get('file') or {}
        p=i.get('file_path','')
        if tur.get('type')=='image' and fi.get('base64'):
            open(os.path.join(HERE,'images',e['ts'][:19].replace(':','')+'_'+os.path.basename(p)+'.jpg'),'wb').write(base64.b64decode(fi['base64'])); stats['img']+=1
        elif tur.get('type')=='text' and p.startswith(LAB) and fi.get('startLine',1)==1 and fi.get('numLines',0)>=fi.get('totalLines',1):
            wfile(p,fi['content']+('' if fi['content'].endswith('\n') else '\n')); stats['read_snap']+=1; print('SNAP',e['ts'],p,file=LOG)
    elif n=='Bash':
        cmd=i.get('command','')
        if DENY.search(cmd): stats['bash_skip']+=1; print('SKIP',e['ts'],cmd[:160].replace('\n',' '),file=LOG); continue
        c0=cwd.get(e['sid'],R+MZ)
        cmd2=re.sub(r'\bsleep\s+[\d.]+\s*;?','true;',rw(cmd))
        try:
            p=subprocess.run(['sandbox-exec','-p',PROFILE,'/bin/zsh','-c',cmd2+f'\n__rc=$?; pwd > "{R}/.cwd"; exit $__rc'],cwd=c0,capture_output=True,text=True,timeout=45,env={'TMPDIR':R+'/ptmp/','TMPPREFIX':R+'/ptmp/zsh','HOME':R+HOME,'PATH':'/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin:/usr/local/bin','LANG':'en_US.UTF-8'})
            rc=p.returncode; err=p.stderr[-300:]
        except subprocess.TimeoutExpired: rc='timeout'; err=''
        stats['bash']+=1
        if rc!=0: stats['bash_fail']+=1; print('FAIL',rc,e['ts'],cmd[:200].replace('\n',' '),'||',err.replace('\n',' '),file=LOG)
        try: nc=open(R+'/.cwd').read().strip()
        except: nc=c0
        cwd[e['sid']]=nc if nc.startswith(R+MZ) else R+MZ
print(stats); print(stats,file=LOG)
