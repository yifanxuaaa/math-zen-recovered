# Turn the two Codex sessions into replay events: shell commands and apply_patch calls.
import json,re,sys
STR=r'"(?:[^"\\]|\\.)*"'
out=[]
for fn,sid in (('s1.jsonl','cx1'),('s2.jsonl','cx2')):
    base='/Users/yifanxu/Ephemeral-AI-Lab'
    for line in open(fn):
        d=json.loads(line); p=d.get('payload',{}) or {}
        if p.get('type')!='custom_tool_call': continue
        s=p.get('input',''); ts=d['timestamp']
        items=[]
        for m in re.finditer(r'exec_command\(\{',s):
            # take the object text up to the matching close
            depth=0;i=m.end()-1;j=i;instr=False;esc=False
            while j<len(s):
                ch=s[j]
                if instr:
                    if esc: esc=False
                    elif ch=='\\': esc=True
                    elif ch=='"': instr=False
                elif ch=='"': instr=True
                elif ch=='{': depth+=1
                elif ch=='}':
                    depth-=1
                    if depth==0: break
                j+=1
            obj=s[i:j+1]
            c=re.search(r'"?cmd"?\s*:\s*('+STR+')',obj); w=re.search(r'"?workdir"?\s*:\s*('+STR+')',obj)
            if not c: continue
            items.append((m.start(),dict(kind='sh',cmd=json.loads(c.group(1)),cwd=json.loads(w.group(1)) if w else base)))
        for m in re.finditer(r'apply_patch\(('+STR+r')\s*\)',s):
            items.append((m.start(),dict(kind='patch',patch=json.loads(m.group(1)),cwd=base)))
        items.sort(key=lambda x:x[0])
        for k,(_,it) in enumerate(items):
            it.update(ts=ts,sid=sid,seq=k); out.append(it)
json.dump(out,open('codex_events.json','w'))
import collections; print(len(out),collections.Counter((e['sid'],e['kind']) for e in out))
