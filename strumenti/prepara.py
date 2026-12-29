# mette insieme l'app per GitHub: dati e foto cifrati. python3 prepara.py <cartella>
import datetime,json,sys,os,re,hashlib,hmac,secrets,subprocess,time,shutil,glob
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
import base64
U=lambda b:base64.urlsafe_b64encode(b).decode().rstrip('='); D=lambda s:base64.urlsafe_b64decode(s+'='*(-len(s)%4))
H='/home/claude/fuori/'; dove=sys.argv[1]; S=H+'segreti.json'
seg=json.load(open(S)) if os.path.exists(S) else {'fk':U(secrets.token_bytes(32))}; json.dump(seg,open(S,'w')); os.chmod(S,0o600); fk=D(seg['fk'])
doc=[]
for c in('lavori','clienti','appuntamenti','conti','impostazioni','meteo'):
    n=0
    for l in open(H+f'db/{c}.txt'):
        i=l.find('{"'); 
        if i<0: continue
        try: o=json.loads(l[i:])
        except Exception: o=None
        if not o or 'id' not in o or 'data' not in o: print('riga saltata in',c,l[:80]); continue
        doc.append([c+'/'+o['id'],o['data'],o.get('t') or o['data'].get('tm') or int(datetime.datetime.fromisoformat(o['updatedAt'].replace('Z','+00:00')).timestamp()*1000)]); n+=1
    print(c,n,end='; ')
print()
usate=set(re.findall(r'"(t[0-9a-f]{30}|[0-9a-f]{32})"',json.dumps(doc))); F=[]; os.makedirs(dove+'/foto',exist_ok=True); nuove=0
for id in sorted(usate):
    p=H+'foto/'+id
    if not os.path.exists(p): print('MANCA la foto',id); continue
    b=open(p,'rb').read(); t='image/webp' if b[8:12]==b'WEBP' else 'image/png' if b[:4]==b'\x89PNG' else 'image/jpeg'; n=hmac.new(fk,id.encode(),hashlib.sha256).hexdigest()[:24]; F.append([id,n,t]); q=f'{dove}/foto/{n}'
    if not os.path.exists(q): iv=secrets.token_bytes(12); open(q,'wb').write(iv+AESGCM(fk).encrypt(iv,b,None)); nuove+=1
for q in glob.glob(dove+'/foto/*'):
    if os.path.basename(q) not in {f[1] for f in F}: os.remove(q)
html=open('/home/claude/kit/app/index.html').read().replace('<title>Lavori, prova della Home</title>','<title>Lavori</title>'); html=re.sub(r'<meta name="claude:search"[^>]*>','',html)
testa='<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Lavori"><link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icona-180.png">'
html=html.replace('<title>Lavori</title>','<title>Lavori</title>'+testa,1)
v=time.strftime('%Y-%m-%d %H:%M'); json.dump({'v':v,'fk':U(fk),'doc':doc,'via':seg.get('via',[]),'foto':F,'html':html},open(H+'dati.json','w'),ensure_ascii=False)
for f in('index.html','porta.js','fuori.js','sw.js','manifest.webmanifest','robots.txt','.nojekyll','README.md','icona-180.png','icona-192.png','icona-512.png','icona-mask.png'): shutil.copy(H+'sito/'+f,dove+'/'+f)
# i pezzi della porta portano la loro impronta nel nome: il telefono non puo' usare quelli vecchi
I=open(dove+'/index.html').read()
for f in('porta.js','fuori.js'): I=I.replace(f'src="{f}"',f'src="{f}?v={hashlib.sha256(open(dove+"/"+f,"rb").read()).hexdigest()[:8]}"')
open(dove+'/index.html','w').write(I)
print(subprocess.run(['node',H+'cifra.mjs',dove,H+'dati.json',*[r.strip() for r in open(H+(sys.argv[2] if len(sys.argv)>2 else 'righe.txt')) if r.strip()]],capture_output=True,text=True)); print('documenti',len(doc),'foto',len(F),'nuove',nuove,'versione',v)
