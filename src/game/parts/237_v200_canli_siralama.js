/* ================= v200: canlı sıralama — bütün oyuncuların meslek meslek ortak tablosu ================= */
/* Taşıma: oda sistemiyle (194) aynı ücretsiz MQTT sunucuları. Her oyuncunun kaydı kendi konusunda "saklanan ileti"dir:
   adofk1/lider1/<meslek>/<kimlik>. Kayıt oyuncunun cihazındaki ECDSA anahtarıyla imzalanır, kimlik = açık anahtarın özeti:
   başkası adına kayıt yazılamaz ya da değiştirilemez. (Oyuncunun kendi cihazındaki puanı şişirmesi bununla önlenemez; o, puanı hesaplayan bir sunucu ister.)
   Hiçbir şey oyuncu giriş ekranında (238) takma adını onaylamadan gönderilmez, kutuyu kaldıran görünmez; gönderilen: takma ad, kariyerdeki isim, kulüp, yaş, mevki, puan satırı ve yüz seçimi.
   238'deki ortak sunucu ayarı doluysa MQTT hiç kullanılmaz (ft… işlevleri).
   Bağlantı yalnız sayfa açıkken ya da kayıt gönderilirken açılır. Meslek başına bir kayıt: o meslekteki en iyi kariyer. */
const LB_K='fk_lider_v1',LB_T='adofk1/lider1/',LB_GUN=864e5,LB_OMUR=365*LB_GUN;
const LB_AD=k=>PROF[k].n;
const LB_SIRA=['oyuncu','td','bsk','sd','yrd','scout','dr','ref'].filter(k=>PROF[k]&&PN_M[k]);
const LB={cons:[],prof:null,tab:{},yuz:{},bek:null,son:0,ciz:0,bak:0,acAt:0,anahtar:null,duzen:false};
function lbS(){try{return JSON.parse(localStorage.getItem(LB_K)||'{}')||{};}catch(e){return {};}}
function lbYaz(S){try{localStorage.setItem(LB_K,JSON.stringify(S));}catch(e){}}
const lbKripto=()=>!!(window.crypto&&crypto.subtle&&window.WebSocket);
const lb64=u=>{let s='';for(const b of new Uint8Array(u))s+=String.fromCharCode(b);return btoa(s);},lbU8=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const LB_EC={name:'ECDSA',namedCurve:'P-256'},LB_SG={name:'ECDSA',hash:'SHA-256'};
async function lbKim(pub){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',pub));return [...h.subarray(0,10)].map(x=>x.toString(16).padStart(2,'0')).join('');}
/* cihazın anahtarı: ilk katılışta üretilir */
async function lbAnahtar(){if(LB.anahtar)return LB.anahtar;const S=lbS();if(!S.jwk){const k=await crypto.subtle.generateKey(LB_EC,true,['sign','verify']);S.jwk=await crypto.subtle.exportKey('jwk',k.privateKey);const pub=await crypto.subtle.exportKey('raw',k.publicKey);S.pub=lb64(pub);S.id=await lbKim(pub);const T=lbS();lbYaz(Object.assign(T,{jwk:S.jwk,pub:S.pub,id:S.id}));}
  return LB.anahtar={k:await crypto.subtle.importKey('jwk',S.jwk,LB_EC,false,['sign']),pub:S.pub,id:S.id};}
async function lbImza(o){const A=await lbAnahtar(),b=JSON.stringify(o),g=await crypto.subtle.sign(LB_SG,A.k,mpTE.encode(b));return mpTE.encode(JSON.stringify({b,k:A.pub,g:lb64(g)}));}

/* ---------- gelen kaydı doğrula ---------- */
const lbAd=s=>String(s==null?'':s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>&"'`]/g,'').replace(/\s+/g,' ').trim().slice(0,24);
const lbVar=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const LB_SINIR={oyuncu:[0,4e8],td:[0,3],yrd:[0,3],scout:[0,2e10],dr:[0,100],ref:[0,10],sd:[-5e9,5e9],bsk:[-5e9,5e9]};
function lbGecerli(o,p){if(!o||o.v!==1||o.p!==p||typeof o.t!=='number'||o.t>Date.now()+LB_GUN||(!hsVar()&&o.t<Date.now()-LB_OMUR))return null;if(o.d)return {d:1,t:o.t,p};
  const S=LB_SINIR[p],n=lbAd(o.n),g=p;if(n.length<2||typeof o.s!=='number'||!(o.s>=S[0]&&o.s<=S[1]))return null;
  if(!Array.isArray(o.x)||o.x.length!==4||!o.x.every(v=>Number.isInteger(v)&&v>=0&&v<1e5))return null;
  const L=o.l||{},rk=v=>/^#[0-9a-f]{6}$/i.test(v||'')?v:null;
  return {p,g,k:lbAd(o.k),t:o.t,n,s:o.s,x:o.x,c:typeof o.c==='string'&&lbVar(CLUBS,o.c)?o.c:'',a:clamp(o.a|0,10,90),m:/^[A-ZÇĞİÖŞÜ]{2,4}$/.test(o.m||'')?o.m:'',e:o.e?1:0,
    l:{sk:rk(L.sk)||'#c08559',hc:rk(L.hc)||'#2b1a10',hs:HAIR_OPT.some(h=>h[0]===L.hs)?L.hs:'short',bd:BD_OPT.some(b=>b[0]===L.bd)?L.bd:null}};}
async function lbAl(c,topic,pay){if(!topic.startsWith(LB_T)||pay.length<20||pay.length>1600)return;const [p,id,ek]=topic.slice(LB_T.length).split('/');if(ek!==undefined||!lbVar(PN_M,p)||!/^[0-9a-f]{20}$/.test(id||''))return;
  let P,o;try{P=JSON.parse(mpTD.decode(pay));o=JSON.parse(P.b);}catch(e){return;}if(!o||typeof o.t!=='number')return;
  /* c.gor: bu sunucuda doğrulanmış hâliyle duran kaydın zamanı; bozuk ya da eski kayıt görülürse 0 olur ve doğrusu geri yazılır (lbTamamla) */
  const T=LB.tab[p]=LB.tab[p]||new Map(),v=T.get(id);if(v&&v.t===o.t&&v.ham&&v.ham.length===pay.length&&v.ham.every((x,i)=>x===pay[i])){c.gor[p+id]=o.t;return;}
  c.gor[p+id]=0;if(v&&v.t>=o.t)return;if(!v&&T.size>=5000)return;
  const g=lbGecerli(o,p);if(!g)return;
  try{const pub=lbU8(P.k);if(await lbKim(pub)!==id)return;const K=await crypto.subtle.importKey('raw',pub,LB_EC,false,['verify']);if(!await crypto.subtle.verify(LB_SG,K,lbU8(P.g),mpTE.encode(P.b)))return;}catch(e){return;}
  const w=T.get(id);if(w&&w.t>g.t)return;c.gor[p+id]=g.t;if(w&&w.t===g.t)return;g.id=id;g.ham=pay.slice();T.set(id,g);lbCizPlan();}
/* arşiv (v213): görülen imzalı kayıtlar (silme kaydı dahil) cihazda da durur. Tablo açılınca oradan yüklenir ve lbTamamla eksik sunuculara geri yazar:
   ortak sunucular sıfırlansa bile çevrimdışı oyuncular yerini kaybetmez. İmza yüklerken yeniden sınanır. */
const LB_AK='fk_lider_arsiv_',LB_AN=60;
function lbArsivYaz(p){if(hsVar()||!p||!LB.tab[p])return;try{const L=[...LB.tab[p].values()].filter(x=>x.ham),A=L.filter(x=>!x.d).sort((a,b)=>b.s-a.s).slice(0,LB_AN).concat(L.filter(x=>x.d).sort((a,b)=>b.t-a.t).slice(0,20)),j=JSON.stringify(A.map(x=>[x.id,mpTD.decode(x.ham)]));if(A.length&&j!==LB.arS){localStorage.setItem(LB_AK+p,j);LB.arS=j;}}catch(e){}}
async function lbArsivOku(p){if(hsVar())return;LB.arO=LB.arO||{};if(LB.arO[p])return;LB.arO[p]=1;let L=[];try{L=JSON.parse(localStorage.getItem(LB_AK+p)||'[]');}catch(e){}if(!Array.isArray(L))return;const c={gor:{}};for(const x of L.slice(0,LB_AN+20))try{await lbAl(c,LB_T+p+'/'+x[0],mpTE.encode(x[1]));}catch(e){}}
const lbBenId=()=>hsVar()?hsS().uid:lbS().id;
function lbListe(p){const T=LB.tab[p],B=LB.ben&&LB.ben[p];if(!T&&!B)return [];const L=T?[...T.values()]:[];if(B&&B.id===lbBenId()&&!(T&&T.has(B.id)))L.push(B);return L.filter(x=>!x.d&&(hsVar()||x.t>Date.now()-LB_OMUR)).sort((a,b)=>b.s-a.s||(b.x[0]+b.x[1]+b.x[2])-(a.x[0]+a.x[1]+a.x[2])||a.t-b.t||(a.id<b.id?-1:1));}
function lbSiram(p){const id=lbBenId();if(!id||!LB.tab[p])return 0;const i=lbListe(p).findIndex(x=>x.id===id)+1;return hsVar()&&i>FT_EN?0:i;}/* ilk 100 dışında sıra bilinmez */

/* ---------- bağlantı ---------- */
const lbBagli=()=>hsVar()?(FT.st==='bağlı'?1:0):LB.cons.filter(c=>c.st==='bağlı').length;
/* ortak sunucu (238'deki ayar doluysa): tablo/<meslek>/<kimlik>. En iyi 100 kayıt açık bir akışla gelir, bir oyuncunun puanı değişince satır o an yer değiştirir.
   Akış açılamazsa (ağ engeli, bağlantı sınırı) 20 saniyede bir okunur. */
const FT_EN=100,FT={es:null,p:null,st:'',ham:{},zm:0,n:0};
const ftYol=p=>`${HS.a.databaseURL}/tablo/${p}.json?${[HS.ek,'orderBy=%22s%22','limitToLast='+FT_EN].filter(Boolean).join('&')}`;
function ftIsle(p){const T=new Map();for(const [id,o] of Object.entries(FT.ham||{})){const g=o&&typeof o==='object'?lbGecerli(Object.assign({},o,{x:o.x&&Array.isArray(o.x)?o.x:[0,1,2,3].map(i=>o.x&&o.x[i]||0)}),p):null;if(g){g.id=id;T.set(id,g);}}LB.tab[p]=T;lbCizPlan();}
function ftOlay(p,e,birles){let d;try{d=JSON.parse(e.data);}catch(x){return;}if(!d||FT.p!==p)return;const y=String(d.path||'/').split('/').filter(Boolean);
  if(!y.length)FT.ham=birles?Object.assign(FT.ham||{},d.data):(d.data||{});
  else{let o=FT.ham=FT.ham||{};for(const k of y.slice(0,-1)){if(!lbVar(o,k)||typeof o[k]!=='object'||!o[k])o[k]={};o=o[k];}const s=y[y.length-1];if(d.data===null)delete o[s];else if(birles&&o[s]&&typeof o[s]==='object')Object.assign(o[s],d.data);else o[s]=d.data;}
  FT.st='bağlı';ftIsle(p);}
async function ftOku(p){try{const d=await hsIstek(ftYol(p));if(FT.p!==p)return;FT.ham=d||{};FT.st='bağlı';FT.n=0;ftIsle(p);}catch(e){if(FT.p!==p)return;FT.st='kapalı';FT.n++;lbCizPlan();}}
function ftBasla(p){if(FT.p===p)return;ftBirak();FT.p=p;FT.st='bağlanıyor';FT.n=0;let es;const yedek=()=>{if(FT.p!==p)return;ftOku(p);clearInterval(FT.zm);FT.zm=setInterval(()=>{if(document.visibilityState==='visible')ftOku(p);},20000);};
  if(typeof EventSource==='undefined'){yedek();return;}es=FT.es=new EventSource(ftYol(p));es.addEventListener('put',e=>ftOlay(p,e,false));es.addEventListener('patch',e=>ftOlay(p,e,true));es.addEventListener('cancel',()=>{es.close();yedek();});
  es.onerror=()=>{if(FT.es!==es)return;if(es.readyState===2){FT.es=null;yedek();}else{FT.st='bağlanıyor';if(++FT.n>3){es.close();FT.es=null;yedek();}lbCizPlan();}};es.onopen=()=>{FT.n=0;};}
function ftBirak(){if(FT.es)FT.es.close();clearInterval(FT.zm);FT.es=null;FT.p=null;FT.st='';FT.ham={};}
async function ftYaz(p,o){await hsJeton();const uid=hsS().uid,k=JSON.parse(JSON.stringify(o,(a,v)=>v===null?undefined:v));k.t={'.sv':'timestamp'};await hsDb('PUT',`tablo/${p}/${uid}`,k);const g=lbGecerli(o,p);if(g){g.id=uid;(LB.ben=LB.ben||{})[p]=g;}lbCizPlan();}
/* kendi kayıtlarını tablodan sil */
async function ftKayitSil(){if(!hsVar()||!hsS().uid)return;const u=hsS().uid;LB.ben={};for(const p of LB_SIRA)await hsDb('DELETE',`tablo/${p}/${u}`);}
function lbYol(c,p){try{c.ws.send(p);return true;}catch(e){return false;}}
function lbKonu(c,topic,u8){const tb=mqStr(topic),b=new Uint8Array(tb.length+u8.length);b.set(tb);b.set(u8,tb.length);return lbYol(c,mqPkt(0x31,b));}
function lbPaket(c,h,body){const t=h>>4;
  if(t===2){if(body[1]!==0){c.st='reddetti';try{c.ws.close();}catch(e){}return;}c.st='bağlı';c.n=0;clearInterval(c.ping);c.ping=setInterval(()=>{if(c.ws&&c.ws.readyState===1)lbYol(c,new Uint8Array([0xC0,0]));},20000);
    if(LB.prof)lbAbone(c);lbBosalt(c);lbCizPlan();}
  else if(t===3){const q=(h>>1)&3,tl=(body[0]<<8)|body[1],topic=mpTD.decode(body.subarray(2,2+tl));lbAl(c,topic,body.slice(2+tl+(q?2:0))).catch(()=>{});}}
function lbAbone(c){const p=LB.prof;if(!p||c.ab[p])return;c.ab[p]=1;lbYol(c,mqPkt(0x82,new Uint8Array([0,1,...mqStr(LB_T+p+'/+'),0])));
  /* sunucular birbirini tamamlasın: bir sunucuda eksik ya da eski kalan imzalı kayıtlar öbüründen taşınır */
  c.tam=Date.now()+7000;}
function lbTamamla(c){const p=LB.prof;if(!p||c.st!=='bağlı'||!c.ab[p]||Date.now()<(c.tam||0))return;c.tam=Date.now()+20000;let n=0;
  for(const [id,e] of LB.tab[p]||[]){if((c.gor[p+id]||0)>=e.t||!e.ham)continue;lbKonu(c,LB_T+p+'/'+id,e.ham);c.gor[p+id]=e.t;if(++n>=40)break;}}
function lbBosalt(c){for(const [k,u] of Object.entries(LB.bek||{}))if(!c.git[k+u.t]&&lbKonu(c,u.kn||LB_T+k,u.u8)){c.git[k+u.t]=1;u.ok=1;}}
function lbAc(c){if(c.dead)return;c.st='bağlanıyor';let ws;try{ws=new WebSocket(c.b.u,['mqtt']);}catch(e){c.st='hata';return;}
  c.ws=ws;c.ab={};c.gor={};ws.binaryType='arraybuffer';c.buf=new Uint8Array(0);const to=setTimeout(()=>{if(c.st!=='bağlı')try{ws.close();}catch(e){}},12000);
  ws.onopen=()=>lbYol(c,mqConnect(c));ws.onmessage=ev=>{const d=new Uint8Array(ev.data),nb=new Uint8Array(c.buf.length+d.length);nb.set(c.buf);nb.set(d,c.buf.length);c.buf=nb;mqParse(c);};
  ws.onclose=()=>{clearTimeout(to);clearInterval(c.ping);c.st='kapalı';c.ws=null;if(c.dead)return;c.n=(c.n||0)+1;lbCizPlan();if(LB.prof||c.n<3)c.rt=setTimeout(()=>lbAc(c),Math.min(30000,1500*Math.pow(1.7,c.n)));};ws.onerror=()=>{};}
function lbBasla(){LB.acAt=Date.now();if(hsVar()){if(LB.prof)ftBasla(LB.prof);clearInterval(LB.bak);LB.bak=setInterval(lbBekci,3000);return;}if(!LB.cons.length){LB.cons=MQB.map(b=>({b,st:'kapalı',n:0,al:lbPaket,ab:{},gor:{},git:{}}));LB.cons.forEach(lbAc);clearInterval(LB.bak);LB.bak=setInterval(lbBekci,3000);}
  else for(const c of LB.cons)if(c.st==='bağlı'){lbAbone(c);lbBosalt(c);}}
function lbKapat(){clearInterval(LB.bak);ftBirak();for(const c of LB.cons){c.dead=true;clearTimeout(c.rt);clearInterval(c.ping);try{if(c.ws){if(c.ws.readyState===1)c.ws.send(new Uint8Array([0xE0,0]));c.ws.close();}}catch(e){}}LB.cons=[];LB.prof=null;}
/* sayfa kapandıysa ve gönderilecek kayıt kalmadıysa bağlantıyı bırak */
function lbBekci(){if($('#lbKok')){LB.acAt=Date.now();LB.cons.forEach(lbTamamla);if(Date.now()-(LB.arT||0)>15000){LB.arT=Date.now();lbArsivYaz(LB.prof);}return;}if(LB.prof)lbArsivYaz(LB.prof);LB.prof=null;const s=Date.now()-LB.acAt,b=Object.values(LB.bek||{});if(s>25000||(s>8000&&b.every(x=>x.ok))){if(b.some(x=>x.ok))LB.bek=null;lbKapat();}}

/* ---------- kendi kaydın ---------- */
function lbGovde(S,X){const p=G.p,L=PL();return {v:1,p:X.p,t:Date.now(),n:lbAd(p.name)||lbAd(S.ad),k:lbAd(S.ad),s:X.v,x:X.x,c:G.staff==='ref'?'':G.club||'',a:p.age|0,m:X.p==='oyuncu'?(meTag(p)||''):'',e:G.phase==='retired'?1:0,l:{sk:L.sk,hc:L.hc,hs:L.hs,bd:p.age<18?null:L.bd||null}};}
async function lbGonder(p,o){if(hsVar())return ftYaz(p,o);const u8=await lbImza(o),A=LB.anahtar;(LB.bek=LB.bek||{})[p+'/'+A.id]={u8,t:o.t};
  const g=lbGecerli(o,p);if(g){g.id=A.id;g.ham=u8;(LB.tab[p]=LB.tab[p]||new Map()).set(A.id,g);}lbBasla();lbCizPlan();}
let LB_IS=false;
async function lbYayin(zorla){if(LB_IS||!lbKripto()||!G||!lbS().on)return;if(!zorla&&Date.now()-LB.son<LB_ARA)return;const X=pnPuan();if(!X||!X.ok)return;LB_IS=true;LB.son=Date.now();
  try{await lbYayin1(X,zorla);}finally{LB_IS=false;}}
async function lbYayin1(X,zorla){const S=lbS();if(!S.on)return;
  const son=(S.son=S.son||{})[X.p],id=pnS().id;let o=lbGovde(S,X);if(o.n.length<2)return;
  if(son&&son.id!==id&&son.b&&!son.b.d&&X.v<=son.b.s){if(!zorla&&Date.now()-son.b.t<20*36e5)return;o=Object.assign({},son.b,{t:Date.now(),k:lbAd(S.ad)});}/* bu meslekte daha iyi bir kariyerin tabloda: o kalır, yalnız tazelenir */
  else{const im=x=>JSON.stringify(Object.assign({},x,{t:0}));if(!zorla&&son&&son.id===id&&im(son.b)===im(o)&&Date.now()-son.b.t<20*36e5)return;S.son[X.p]={id,b:o};}
  if(S.son[X.p].b.t!==o.t)S.son[X.p].b=o;
  try{await lbGonder(X.p,o);const T=lbS();T.son=Object.assign(T.son||{},{[X.p]:S.son[X.p]});lbYaz(T);}catch(e){if(e.kod!=='AG')console.warn('sıralama',e);}}
const LB_ARA=15000;let LB_PL=0;
save=(old=>function(){const r=old.apply(this,arguments);try{if(!LB_PL&&G&&localStorage.getItem(LB_K))LB_PL=setTimeout(()=>{LB_PL=0;const m=$('#match');if(m&&!m.hidden)return;lbYayin().catch(()=>{});},Math.max(3000,LB_ARA-(Date.now()-LB.son)+50));}catch(e){}return r;})(save);

/* ---------- sayfa ---------- */
function lbYuz(e){const k=e.id+e.t;if(LB.yuz[k])return LB.yuz[k];const c=CLUBS[e.c]||{c1:'#2a8c4a',c2:'#fff'};let s='';try{s=faceSVG(e.l,e.g==='oyuncu'?{c1:c.c1,c2:c.c2,age:e.a}:{coach:true,c1:c.c1,age:e.a});}catch(x){}return LB.yuz[k]=s;}
function lbSatir(e,i,ben){const c=CLUBS[e.c],ek=[e.m,e.a+' yaş',c?c.short||c.name:'',e.e?'Emekli':''].filter(Boolean);
  return `<li class="lid-s${i<3?' lid-'+(i+1):''}${ben?' ben':''}"><b class="lid-n">${hsVar()&&i>=FT_EN?FT_EN+'+':i+1}</b><div class="lid-f">${i<60||ben?lbYuz(e):''}</div><div class="lid-k"><b>${esc(e.n)}${ben?' <em>sen</em>':''}</b>${e.k&&e.k!==e.n?`<i>${esc(e.k)}</i>`:''}<span>${c?crestSVG(c,15):''}${esc(ek.join(' · '))}</span><small>${pnAlt(e.g,e.x)}${e.x[3]?` · ${e.x[3]} kupa/ödül`:''}</small></div><div class="lid-v"><b>${PN_M[e.p].f(e.s)}</b></div></li>`;}
function lbGovdeHTML(){const p=LB.gor,L=lbListe(p),S=lbS(),id=lbBenId(),bi=id?L.findIndex(x=>x.id===id):-1,n=lbBagli();
  const du=!lbKripto()?'Bu tarayıcı canlı tabloyu desteklemiyor.':n?`<i class="lid-on"></i>Canlı · ${L.length} ${({oyuncu:'futbolcu',td:'teknik direktör',bsk:'başkan',sd:'sportif direktör',yrd:'yardımcı antrenör',scout:'gözlemci',dr:'doktor',ref:'hakem'})[p]}`:(hsVar()?FT.n<2:LB.cons.some(c=>(c.n||0)<2))?'Bağlanıyor…':'Bağlantı kurulamadı. İnternetini denetle; sayfa açık kaldıkça yeniden denenir.';
  let h=`<p class="lid-d" role="status">${du}</p>`;
  if(L.length)h+=`<ol class="lid-l">${L.slice(0,100).map((e,i)=>lbSatir(e,i,i===bi)).join('')}${bi>=100?`<li class="lid-ara">…</li>${lbSatir(L[bi],bi,true)}`:''}</ol>`;
  else if(n&&Date.now()-LB.acAt0>2500)h+=`<section class="panel lid-bos"><b>Bu tabloda henüz kimse yok</b><p class="muted">İlk sırayı sen alabilirsin.</p></section>`;return h;}
function lbKatil(){if(!lbKripto())return '';if(!G||G.phase==='tryout')return `<section class="panel lid-kt"><p class="muted">Tabloya girmek için bir kariyer aç, oynadıkça kendiliğinden tabloya girersin.</p></section>`;
  const S=lbS(),X=pnPuan();if(!X)return '';const M=PN_M[X.p];
  if(S.on){const o=(S.son||{})[X.p],bas=o&&o.id!==pnS().id&&o.b&&X.ok&&X.v<=o.b.s;
    return `<section class="panel lid-kt"><div class="lid-kh"><div><p class="kicker">${esc(M.l)}</p><b class="pn-v">${X.n||X.p==='oyuncu'?M.f(X.v):'—'}</b></div><button class="btn sm" data-act="hsHesap">Hesap</button></div>
      <p class="muted">${X.hz?'Bu kariyer hazır bir kulüple başladı, bu yüzden tabloya girmez. Tabloda yalnız alttan başlayan kariyerler yarışır.':!X.ok?`Tabloya girmek için ${X.en-X.n} ${pnBirim(X.p)} daha gerekiyor.`:bas?`Tabloda bu meslekteki daha iyi kariyerin duruyor (${esc(o.b.n)}, ${M.f(o.b.s)}). Bu kariyer onu geçince yerini alır.`:'Puanın oynadıkça kendiliğinden güncellenir.'}</p></section>`;}
  return `<section class="panel lid-kt"><b>Tabloda görünmüyorsun</b><p class="muted">Katılırsan takma adın, kariyerindeki isim, yüzün, yaşın, oynadığın kulüpler, sezon istatistiklerin ve kupaların herkese görünür.</p><div class="offer-btns"><button class="cta sm" data-act="lbKat">Tabloya katıl</button></div></section>`;}
function lbSayfa(){if(!LB.gor||!PN_M[LB.gor])LB.gor=(pnPuan()||{}).p||'oyuncu';
  setTimeout(()=>{if($('#lbKok')&&lbKripto()){if(LB.prof!==LB.gor){LB.prof=LB.gor;LB.acAt0=Date.now();setTimeout(lbCizPlan,2700);lbArsivOku(LB.gor);}lbBasla();}},0);
  return `<div id="lbKok"><h2 class="h">Canlı sıralama</h2><p class="muted lid-a">Oyunu oynayan herkes, meslek meslek. Kariyerini görmek için bir oyuncuya dokun.</p>
    <div class="chips lid-p" role="tablist">${LB_SIRA.map(k=>`<button class="chip" role="tab" data-act="lbMes" data-k="${k}" aria-pressed="${k===LB.gor}">${esc(LB_AD(k))}</button>`).join('')}</div>
    <p class="muted lid-a">${esc(PN_M[LB.gor].a)} Tabloya girmek için en az ${LB.gor==='scout'?'1 keşif':PN_EN+' '+(LB.gor==='dr'?'vaka':'resmî maç')} gerekir.</p>
    <div id="lbKat">${lbKatil()}</div><div id="lbGv">${lbGovdeHTML()}</div></div>`;}
function lbCizPlan(){if(LB.ciz)return;LB.ciz=setTimeout(()=>{LB.ciz=0;const el=$('#lbGv');if(el){const h=lbGovdeHTML();if(LB.sonH!==h||!el.firstChild){LB.sonH=h;el.innerHTML=h;}}},400);}
function lbKatYenile(){const el=$('#lbKat');if(el)el.innerHTML=lbKatil();}
ACTX.lbMes=el=>{LB.gor=el.dataset.k;const kok=$('#lbKok'),y=window.scrollY,sl=(kok.querySelector('.lid-p')||{}).scrollLeft||0;kok.outerHTML=lbSayfa();window.scrollTo(0,y);const c=document.querySelector('.lid-p');if(c)c.scrollLeft=sl;};
ACTX.lbKat=async()=>{const S=lbS();S.on=1;lbYaz(S);lbKatYenile();hsProfil().catch(()=>{});try{await lbYayin(true);lbCizPlan();lbKatYenile();toast('Tabloya katıldın');}catch(e){console.warn('sıralama',e);}};
/* çıkış: ortak sunucuda kayıt silinir; MQTT'de yerine içi boş imzalı kayıt konur */
async function lbCikis(S){const son=S.son||{};S.on=0;S.son={};lbYaz(S);LB.ben={};try{if(hsVar())await ftKayitSil();else for(const p of Object.keys(son))if(PN_M[p])await lbGonder(p,{v:1,p,d:1,t:Math.max(Date.now(),son[p].b.t+1)});}catch(e){if(e.kod!=='AG')console.warn('sıralama',e);}lbCizPlan();}

V165_V.lider=lbSayfa;
navCats=(old=>function(){const C=old.apply(this,arguments);try{const k=C.find(x=>x[0]==='Kariyer');if(k)k[1].splice(1,0,['lider','Canlı sıralama',{tab:'lider'}]);}catch(e){}return C;})(navCats);
NICON.lider=NI('<path d="M4 20v-7h5v7M9.5 20V6h5v14M15 20v-10h5v10M3 20h18"/>');
/* giriş ekranı: kariyer açmadan da bakılabilir */
showStart=(old=>function(){const r=old.apply(this,arguments);try{const st=$('#start');if(W.step==='list'){const h=st.querySelector('[data-act=help]');if(h&&!st.querySelector('[data-k=lider]'))h.insertAdjacentHTML('beforebegin','<button class="btn" data-act="wz" data-k="lider">Canlı sıralama</button>');}
  else if(W.step==='lider')st.innerHTML=`<button class="btn ghost sm wz-back" data-act="wz" data-k="list">‹ Geri</button>${lbSayfa()}`;}catch(e){console.warn('sıralama',e);}return r;})(showStart);
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&W.step==='lider'&&!$('#start').hidden&&$('#modal').hidden){W.step='list';showStart();e.preventDefault();e.stopPropagation();}},true);
