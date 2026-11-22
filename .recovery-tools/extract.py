# Build a chronological, de-duplicated event list from the math-zen transcripts.
import json,glob,os,sys
P=os.path.expanduser('~/.claude/projects/-Users-yifanxu-Ephemeral-AI-Lab-math-zen')
calls={}; results={}
for f in glob.glob(P+'/*.jsonl'):
    sid=os.path.basename(f)[:8]
    for line in open(f):
        d=json.loads(line)
        m=d.get('message') or {}
        cs=m.get('content') if isinstance(m,dict) else None
        if not isinstance(cs,list): continue
        for c in cs:
            if not isinstance(c,dict): continue
            if c.get('type')=='tool_use' and c['id'] not in calls:
                calls[c['id']]=dict(ts=d.get('timestamp',''),sid=sid,name=c['name'],input=c.get('input',{}))
            if c.get('type')=='tool_result' and c.get('tool_use_id') not in results:
                results[c['tool_use_id']]=dict(tur=d.get('toolUseResult'),is_error=c.get('is_error',False),content=c.get('content'))
ev=[]
for i,c in calls.items():
    c['id']=i; c['result']=results.get(i)
    if c['name'] in('Bash','Write','Edit','Read'): ev.append(c)
ev.sort(key=lambda c:c['ts'])
json.dump(ev,open('events.json','w'))
import collections
print(len(ev),collections.Counter(e['name'] for e in ev), ev[0]['ts'], ev[-1]['ts'])
print(collections.Counter(e['sid'] for e in ev))
