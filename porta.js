/* Porta d'ingresso. Qui non c'e' nessun dato: solo il lucchetto.
   Ogni dispositivo ha due chiavi. Quella privata nasce sul dispositivo, resta li' e non si puo' copiare fuori (chiave non esportabile).
   Quella pubblica serve a chi prepara i dati: con quella si chiude, ma non si apre. Un dispositivo ammesso si apre da solo.
   I primi dispositivi avevano la chiave chiusa con Face ID: si apre un'ultima volta cosi', poi resta pronta come le altre. */
(()=>{const $=s=>document.querySelector(s),TE=new TextEncoder,TD=new TextDecoder,SC=crypto.subtle,caso=n=>crypto.getRandomValues(new Uint8Array(n));
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),d64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const SALE=TE.encode('lavori, chiave del dispositivo, 1');
/* archivio del telefono */
const IDB=new Promise((r,x)=>{const q=indexedDB.open('lavori-app',1);q.onupgradeneeded=()=>{for(const n of['chiave','doc','foto','memo'])q.result.createObjectStore(n)};q.onsuccess=()=>r(q.result);q.onerror=()=>x(q.error)});
const tx=async(n,m,f)=>{const d=await IDB;return new Promise((r,x)=>{const t=d.transaction(n,m),q=f(t.objectStore(n));t.oncomplete=()=>r(q?.result);t.onerror=t.onabort=()=>x(t.error)})};
const ARC={leggi:(n,k)=>tx(n,'readonly',s=>s.get(k)),metti:(n,k,v)=>tx(n,'readwrite',s=>s.put(v,k)),togli:(n,k)=>tx(n,'readwrite',s=>s.delete(k)),chiavi:n=>tx(n,'readonly',s=>s.getAllKeys()),tutti:n=>tx(n,'readonly',s=>s.getAll())};
/* cifre */
const daSegreto=async(s,info,esce=false)=>SC.deriveKey({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(32),info:TE.encode(info)},await SC.importKey('raw',s,'HKDF',false,['deriveKey']),{name:'AES-GCM',length:256},esce,['encrypt','decrypt']);
const chiudi=async(k,b)=>{const i=caso(12),c=new Uint8Array(await SC.encrypt({name:'AES-GCM',iv:i},k,b)),o=new Uint8Array(12+c.length);o.set(i);o.set(c,12);return o},apri=(k,b)=>{b=new Uint8Array(b);return SC.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12))};
const EC={name:'ECDH',namedCurve:'P-256'};
/* Face ID: restituisce 32 byte che esistono solo dopo il riconoscimento */
const segreto=async id=>{const c=await navigator.credentials.get({publicKey:{challenge:caso(32),rpId:location.hostname,allowCredentials:[{type:'public-key',id,transports:['internal']}],userVerification:'required',timeout:90000,extensions:{prf:{eval:{first:SALE}}}}}),s=c.getClientExtensionResults().prf?.results?.first;if(!s)throw Object.assign(Error('prf'),{code:'prf'});return new Uint8Array(s)};
/* tiene la chiave su questo dispositivo, poi la rilegge e la prova: alcuni telefoni non sanno conservare una chiave gia' montata. In quel caso si tengono i suoi byte, sempre e solo qui */
const PRIV=b=>SC.importKey('pkcs8',b,EC,false,['deriveBits']),LOC=b=>SC.importKey('raw',b,'AES-GCM',false,['encrypt','decrypt']);
const monta=async o=>{if(!o)return o;try{if(o.k&&o.lk){const K=await SC.generateKey(EC,false,['deriveBits']);await SC.deriveBits({name:'ECDH',public:K.publicKey},o.k,256);await apri(o.lk,await chiudi(o.lk,new Uint8Array(4)));return o}}catch(e){console.warn('chiave',e)}if(o.kb&&o.lb)return{...o,k:await PRIV(o.kb),lk:await LOC(o.lb)};const{k,lk,...r}=o;return r};
const tieni=async(o,kb,lb)=>{const k=await PRIV(kb),lk=await LOC(lb);try{await ARC.metti('chiave','io',{...o,k,lk});const q=await monta(await ARC.leggi('chiave','io'));if(q?.k)return q}catch(e){console.warn('chiave montata no',e)}await ARC.metti('chiave','io',{...o,kb:new Uint8Array(kb),lb:new Uint8Array(lb)});return{...o,k,lk}};
/* attivazione: nasce la coppia di chiavi; la privata resta su questo dispositivo */
const nuova=async()=>{const K=await SC.generateKey(EC,true,['deriveBits']);return tieni({pub:new Uint8Array(await SC.exportKey('raw',K.publicKey)),quando:Date.now()},await SC.exportKey('pkcs8',K.privateKey),caso(32))};
/* apre la chiave dei dati: serve Face ID e un file chiavi.json che contenga questo dispositivo */
const chiaveDati=async(io,CH)=>{const mia=CH.k.find(x=>x.p==b64(io.pub));if(!mia)throw Object.assign(Error('attesa'),{code:'attesa'});let pri=io.k,lk=io.lk;if(!pri){const s=await segreto(io.id),kb=await apri(await daSegreto(s,'privata'),io.pri),lb=await SC.exportKey('raw',await daSegreto(s,'locale',true));pri=await PRIV(kb);lk=await LOC(lb);try{Object.assign(io,await tieni(io,kb,lb))}catch(e){console.warn('resta Face ID',e)}}const dk=async CH=>{const m=CH.k.find(x=>x.p==b64(io.pub));if(!m)throw Object.assign(Error('attesa'),{code:'attesa'});const z=await SC.deriveBits({name:'ECDH',public:await SC.importKey('raw',d64(m.e),EC,false,[])},pri,256);return SC.importKey('raw',await apri(await daSegreto(z,'dati'),d64(m.c)),'AES-GCM',false,['encrypt','decrypt'])};return[await dk(CH),lk,dk]};
const riga=io=>'LAVORI-1.'+b64(io.pub);
/* l'ultima copia buona resta sul telefono: elenco e dati insieme, cosi' si apre subito e anche senza rete */
const CC='lavori-dati',copia=async()=>{try{const c=await caches.open(CC),r=await c.match('chiavi.json');if(!r)return null;const CH=await r.json();return await c.match(CH.f)?CH:null}catch{return null}};
const leggiDati=async f=>{let r;try{r=await(await caches.open(CC)).match(f)}catch{}if(!r){try{r=await fetch(f)}catch{}if(!r?.ok)throw Object.assign(Error('rete'),{code:'rete'})}return r.arrayBuffer()};
const fissa=async(CH,dati)=>{try{const c=await caches.open(CC);await c.put(CH.f,new Response(dati));await c.put('chiavi.json',new Response(JSON.stringify(CH)));for(const k of await c.keys())if(/\/dati-/.test(k.url)&&!k.url.endsWith(CH.f))await c.delete(k)}catch{}};
self.PORTA={ARC,chiudi,apri,chiaveDati,riga,b64,d64,leggiDati,fissa};
/* ---------------- schermata ---------------- */
const DI=t=>{$('#t').innerHTML=t},ALTRO=h=>{$('#a').innerHTML=h||''},TASTO=(t,f)=>{const b=$('#b');b.hidden=!t;b.textContent=t||'';b.onclick=f?async()=>{b.disabled=true;$('#e').textContent='';try{await f()}catch(e){errore(e)}finally{b.disabled=false}}:null};
const errore=e=>{console.warn(e);$('#e').textContent=e?.code=='prf'?'Questo dispositivo non permette di usare Face ID per aprire i dati. Scrivimelo in chat.':e?.name=='NotAllowedError'?'Face ID non è andato. Riprova, oppure attiva il dispositivo senza Face ID.':e?.code=='attesa'?'I dati per questo dispositivo non sono ancora pronti.':e?.code=='rete'?'Non c’è connessione. Riprova tra poco.':'Qualcosa non è andato ('+(e?.name||e?.message||e)+'). Riprova.'};
const prendi=async(f,t='json')=>{let r;try{r=await fetch(f,{cache:'no-cache'})}catch{throw Object.assign(Error('rete'),{code:'rete'})}if(!r.ok)return null;return t=='json'?r.json():r.arrayBuffer()};
const mostraRiga=io=>{const r=riga(io);DI('<b>Dispositivo attivato</b><span>Copia questa riga e incollala nella chat con Claude. Non è un segreto: serve a chiudere i dati per questo dispositivo.</span>');ALTRO(`<code id="r">${r}</code>`);TASTO('Copia la riga',async()=>{try{await navigator.clipboard.writeText(r)}catch{const s=getSelection(),q=document.createRange();q.selectNodeContents($('#r'));s.removeAllRanges();s.addRange(q);document.execCommand('copy')}$('#b').textContent='Copiata';setTimeout(()=>$('#b').textContent='Copia la riga',1800)})};
const attiva=()=>{DI('<b>Lavori</b><span>Attiva l’app su questo dispositivo. Si fa una volta sola, poi si apre da sola.</span>');ALTRO('');TASTO('Attiva',async()=>mostraRiga(await nuova()))};
const apriApp=async(io,CH)=>{const[k,lk,dk]=await chiaveDati(io,CH);TASTO('');ALTRO('');DI('<b>Lavori</b>');if(document.readyState!='complete')await new Promise(r=>addEventListener('load',()=>setTimeout(r,0),{once:true}));await self.APRI(k,lk,CH,dk)};
const entra=async(io,CH)=>{if(io.k){try{return await apriApp(io,CH)}catch(e){console.warn(e);errore(e);DI('<b>Lavori</b>');TASTO('Riprova',async()=>location.reload());return}}
 DI('<b>Lavori</b><span>Face ID serve solo quest’ultima volta. Poi l’app si apre da sola.</span>');TASTO('Apri con Face ID',()=>apriApp(io,CH));if((await ARC.chiavi('doc')).length)return;ALTRO('<button id="sf" class="se">Attiva senza Face ID</button>');$('#sf').onclick=()=>{$('#e').textContent='';attiva()}};
(async()=>{if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});navigator.storage?.persist?.().catch(()=>{});if(!self.crypto?.subtle||!self.indexedDB){DI('<b>Lavori</b><span>Apri questa pagina con Safari sul tuo iPhone o iPad.</span>');return}
 const io=await monta(await ARC.leggi('chiave','io'));if(!io)return attiva();const c=await copia();if(io.k&&c?.k?.some(x=>x.p==b64(io.pub))){await entra(io,c);return}
 let CH=null;try{CH=await prendi('chiavi.json')}catch(e){if(c)CH=c;else{errore(e);DI('<b>Lavori</b>');TASTO('Riprova',async()=>location.reload());return}}if(CH?.k?.some(x=>x.p==b64(io.pub)))await entra(io,CH);else mostraRiga(io)})().catch(errore);

})();
