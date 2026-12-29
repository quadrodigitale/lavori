# unisce un file "Novita" mandato dal telefono all'archivio qui: python3 ricevi.py <file.json>. Vince il piu' recente
import json,sys,os,base64
H='/home/claude/fuori/'; N=json.load(open(sys.argv[1])); assert N.get('da')=='lavori'
S=json.load(open(H+'segreti.json')); via=dict(map(tuple,S.get('via',[]))); C={}
def leggi(c):
    if c not in C:
        C[c]={}; p=H+f'db/{c}.txt'
        for l in (open(p) if os.path.exists(p) else []):
            i=l.find('{"')
            if i>=0: o=json.loads(l[i:]); C[c][o['id']]=o
    return C[c]
import datetime
quando=lambda o:o.get('t') or (o.get('data') or {}).get('tm') or int(datetime.datetime.fromisoformat(o['updatedAt'].replace('Z','+00:00')).timestamp()*1000)
for p,d,t in N['doc']:
    c,i=p.split('/',1); D=leggi(c); v=D.get(i)
    if v and quando(v)>t: print('tengo quello di qui:',p); continue
    if d is None: D.pop(i,None); via[p]=t; print('eliminato',p)
    else: D[i]={'data':d,'id':i,'t':t}; via.pop(p,None); print('scritto' if v else 'nuovo',p)
for i,t,b in N['foto']: open(H+'foto/'+i,'wb').write(base64.b64decode(b)); print('foto',i,t)
for c,D in C.items(): open(H+f'db/{c}.txt','w').write(''.join(json.dumps(o,ensure_ascii=False)+'\n' for o in D.values()))
S['via']=list(via.items()); json.dump(S,open(H+'segreti.json','w'))
