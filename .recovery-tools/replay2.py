import json,os,re,subprocess,base64,sys
HERE=os.path.dirname(os.path.abspath(__file__))
R=os.path.join(HERE,'root2'); LOG=open(os.path.join(HERE,'replay2.log'),'w')
HOME='/Users/yifanxu'; LAB=HOME+'/Ephemeral-AI-Lab'; MZ=LAB+'/math-zen'
for d in (R+MZ,R+'/ptmp',R+HOME+'/.npm'): os.makedirs(d,exist_ok=True)
os.makedirs(HERE+'/images2',exist_ok=True)
# read-only views of things the sessions read but never wrote
for name in ('.codex','.claude'):
    if not os.path.lexists(R+HOME+'/'+name): os.symlink(HOME+'/'+name,R+HOME+'/'+name)
def mp(p):
    p=re.sub(r'^(/private)?/tmp/',R+'/ptmp/',p)
    return R+p if p.startswith('/Users/') else p
def rw(cmd):
    cmd=re.sub(r'(/private)?/tmp/',R+'/ptmp/',cmd)  # covers /tmp/x and /private/tmp/x
    cmd=re.sub(r'(?<![\w/])/Users/yifanxu',R+HOME,cmd)
    cmd=re.sub(r'/var/folders/[^\s\'"]*codex-clipboard-[^\s\'"]*',R+'/clipboard.png',cmd)
    return cmd
DENY=re.compile(r'\b(kill|pkill|killall|lsof|osascript|launchctl|gh|docker|caffeinate|say|open_in_codex)\b|(^|[;&|\n]\s*)open\s|git\s+(push|commit)|http\.server|tools/dev\.mjs|node\s+dev|site-workflow\.mjs|set-project-id\.mjs|127\.0\.0\.1|localhost')
PROFILE=f'''(version 1)(allow default)(deny network-bind)
(deny file-write* (require-not (require-any (subpath "{R}") (subpath "/dev") (subpath "/private/var/folders"))))
(deny signal (target others))'''
ENV={'TMPDIR':R+'/ptmp/','TMPPREFIX':R+'/ptmp/zsh','HOME':R+HOME,'PATH':HOME+'/.nvm/versions/node/v24.21.0/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin','LANG':'en_US.UTF-8','npm_config_cache':R+HOME+'/.npm'}
stats={}
def bump(k): stats[k]=stats.get(k,0)+1
def wfile(path,content):
    q=mp(path); os.makedirs(os.path.dirname(q),exist_ok=True); open(q,'w').write(content)
def sh(cmd,c0,tag,timeout=240):
    probe=re.sub(r"<<-?\s*'?([A-Za-z_]+)'?\n.*?\n\1(\n|$)",'',cmd,flags=re.S)
    if DENY.search(probe): bump('sh_skip'); print('SKIP',tag,cmd[:140].replace('\n',' '),file=LOG); return None
    cmd2='ps(){ true; }; pgrep(){ true; }\n'+re.sub(r'\bsleep\s+[\d.]+','true',rw(cmd))
    os.makedirs(c0,exist_ok=True) if c0.startswith(R) else None
    try:
        p=subprocess.run(['sandbox-exec','-p',PROFILE,'/bin/zsh','-c',cmd2+f'\n__rc=$?; pwd > "{R}/.cwd"; exit $__rc'],cwd=c0 if os.path.isdir(c0) else R+LAB,capture_output=True,text=True,timeout=timeout,env=ENV)
        rc=p.returncode; err=p.stderr[-300:]
    except subprocess.TimeoutExpired: rc='timeout'; err=''
    bump('sh')
    if rc!=0: bump('sh_fail'); print('FAIL',rc,tag,cmd[:200].replace('\n',' '),'||',err.replace('\n',' '),file=LOG)
    try: return open(R+'/.cwd').read().strip()
    except: return c0
def apply_patch(patch,base,tag):
    lines=patch.split('\n'); i=0; cur=None
    def resolve(p): return p if p.startswith('/') else base+'/'+p
    while i<len(lines):
        L=lines[i]
        m=re.match(r'\*\*\* (Add|Update|Delete) File: (.+)',L)
        if m:
            op,path=m.group(1),resolve(m.group(2).strip()); i+=1
            if op=='Add':
                body=[]
                while i<len(lines) and not lines[i].startswith('*** '): body.append(lines[i][1:] if lines[i].startswith('+') else lines[i]); i+=1
                wfile(path,'\n'.join(body)+'\n'); bump('patch_add'); continue
            if op=='Delete':
                q=mp(path); os.path.exists(q) and os.remove(q); bump('patch_del'); continue
            q=mp(path); text=open(q).read() if os.path.exists(q) else None
            if i<len(lines) and lines[i].startswith('*** Move to: '): i+=1
            hunks=[];h=None
            while i<len(lines) and not (lines[i].startswith('*** ') and not lines[i].startswith('*** End of File')):
                s=lines[i]
                if s.startswith('@@'): h=[[],[]]; hunks.append(h)
                elif s.startswith('*** End of File'): pass
                else:
                    if h is None: h=[[],[]]; hunks.append(h)
                    t=s[:1]; v=s[1:]
                    if t in(' ',''): h[0].append(v); h[1].append(v)
                    elif t=='-': h[0].append(v)
                    elif t=='+': h[1].append(v)
                i+=1
            if text is None: bump('patch_fail'); print('PATCH-NOFILE',tag,path,file=LOG); continue
            ok=True
            for old,new in hunks:
                o='\n'.join(old); n='\n'.join(new)
                if o and o in text: text=text.replace(o,n,1)
                elif not o: text=text+n+'\n'
                else: ok=False; print('PATCH-HUNK-FAIL',tag,path,o[:120].replace('\n','⏎'),file=LOG)
            open(q,'w').write(text); bump('patch_upd' if ok else 'patch_partial')
            continue
        i+=1
# ---- build unified timeline
ev=[]
for e in json.load(open(HERE+'/codex/codex_events.json')):
    e['src']='codex'; ev.append(e)
for e in json.load(open(HERE+'/mz/events.json')): e['src']='claude'; e['seq']=0; ev.append(e)
ev.sort(key=lambda e:(e['ts'],e.get('seq',0)))
cwd={}
for e in ev:
    tag=e['ts'][:19]+' '+e['src']
    if e['src']=='codex':
        if e['kind']=='patch': apply_patch(e['patch'],e['cwd'],tag)
        else: sh(e['cmd'],mp(e['cwd']),tag)
        continue
    n=e['name']; i=e['input']; r=(e.get('result') or {}); tur=r.get('tur')
    if n=='Write' and not r.get('is_error'): wfile(i['file_path'],i.get('content','')); bump('write')
    elif n=='Edit' and not r.get('is_error'):
        q=mp(i['file_path'])
        if isinstance(tur,dict) and tur.get('originalFile'): wfile(i['file_path'],tur['originalFile'])
        s=open(q).read() if os.path.exists(q) else None
        if s is None or i['old_string'] not in s: bump('edit_fail'); print('EDIT-FAIL',tag,i['file_path'],file=LOG); continue
        s=s.replace(i['old_string'],i['new_string']) if i.get('replace_all') else s.replace(i['old_string'],i['new_string'],1)
        wfile(i['file_path'],s); bump('edit')
    elif n=='Read' and isinstance(tur,dict):
        fi=tur.get('file') or {}; p=i.get('file_path','')
        if tur.get('type')=='text' and p.startswith(LAB) and fi.get('startLine',1)==1 and fi.get('numLines',0)>=fi.get('totalLines',1):
            q=mp(p); cur=open(q).read() if os.path.exists(q) else None
            new=fi['content']+('' if fi['content'].endswith('\n') else '\n')
            if cur!=new: print('SNAP-DIFF' if cur else 'SNAP-NEW',tag,p,file=LOG); wfile(p,new)
            bump('read_snap')
    elif n=='Bash':
        c0=cwd.get(e['sid'],R+MZ)
        nc=sh(i.get('command',''),c0,tag)
        if nc: cwd[e['sid']]=nc if nc.startswith(R+MZ) else R+MZ
print(stats); print(stats,file=LOG)
