/* ================= v203: canlı sıralamada oyuncu profili — kulüpler, sezonlar, kupalar, transferler, değer geçmişi ================= */
/* Tablodaki satıra dokununca o oyuncunun kariyer kartı açılır. Kart, tablo satırından ayrı saklanır ve yalnız dokununca indirilir:
   ortak sunucuda kart/<meslek>/<uid> = {t, j: metin}; MQTT'de adofk1/kart1/<meslek>/<kimlik> (satırla aynı imza). Satırı olmayan oyuncunun kartı da gönderilmez.
   Kart yalnız oyunda oluşan kayıtlardan kurulur (G.history, süren sezon, G.trophies, G.mvh, kendi transferleri); eksik bilgi uydurulmaz.
   Gelen her alan oyGecerli'de denetlenir, ekrana esc ile yazılır. */
const OY_T='adofk1/kart1/',OY_K='fk_kart_v1',OY_EN=11000,OY_SZ=45,OY_KU=90,OY_TX=30;
const OYK={bek:new Map(),bul:new Map(),ac:null};

/* ---------- sezon kayıtları: kupa maçları ve teknik direktörün galibiyetleri de geçmişe yazılır ---------- */
const oyKp0=()=>({ap:0,g:0,a:0,rs:0,rn:0});
function oyKp(){const s=G.s;if(!s.kp){const k=s.kp=oyKp0(),C=s.cups;if(C&&C.club===G.club&&!(G.history||[]).some(h=>h.year===seasonLabel(s.year)))for(const c of C.list||[]){const t=c.st||{};k.ap+=t.apps||0;k.g+=t.goals||0;k.a+=t.assists||0;}}return s.kp;}
cupStat=(old=>function(k,res){try{const t=oyKp();t.ap++;t.g+=res.goals||0;t.a+=res.assists||0;if(res.rating){t.rs+=res.rating;t.rn++;}}catch(e){}return old.apply(this,arguments);})(cupStat);
closeSegment=(old=>function(pos){let k=null,n=0;try{k=oyKp();n=G.history.length;if(!pos&&!G.s.stats.apps&&k.ap)pos=0;}catch(e){}
  const r=old.apply(this,arguments);
  try{if(k&&G.history.length===n&&k.ap)G.history.push(Object.assign({year:seasonLabel(G.s.year),age:G.p.age,club:G.club,league:G.s.league,pos:null},blankStats()));/* yalnız kupada oynadıktan sonra ayrıldı */
    const h=G.history[G.history.length-1];if(k&&k.ap&&G.history.length>n)h.kp=Object.assign({},k,{rs:Math.round(k.rs*10)/10});G.s.kp=oyKp0();}catch(e){console.warn('sezon kaydı',e);}return r;})(closeSegment);
/* bu sezon kulübün resmî maçları: [G,B,M,atılan,yenen] */
function oySezon(){const o=[0,0,0,0,0],ek=(u,t)=>{o[u>t?0:u===t?1:2]++;o[3]+=u;o[4]+=t;};
  for(const rd of G.s.results||[]){const x=rd&&rd.find(y=>y[0]===G.club||y[1]===G.club);if(x)x[0]===G.club?ek(x[2],x[3]):ek(x[3],x[2]);}
  const C=G.s.cups;if(C&&C.club===G.club&&C.list)for(const k of C.list)for(const m of k.res||[])ek(m.us,m.them);return o;}
const oyRol=()=>({sd:1,bsk:2})[(G.m||{}).role]||0;
mgrSeasonEnd=(old=>function(){const n=G.history.length;const r=old.apply(this,arguments);try{const h=G.history[G.history.length-1];if(G.history.length>n&&h.pos==='TD'){h.gb=oySezon();h.sr=tablePos();h.rl=oyRol();}}catch(e){console.warn('sezon kaydı',e);}return r;})(mgrSeasonEnd);
/* görevden sezon içinde ayrılan teknik direktörün o sezonu eskiden hiç yazılmıyordu */
mgrSacked=(old=>function(){let h=null;try{const g=oySezon(),yl=seasonLabel(G.s.year),L=G.history[G.history.length-1];if(G.phase==='season'&&g[0]+g[1]+g[2]&&!(L&&L.year===yl&&L.club===G.club&&L.pos==='TD'))h={year:yl,age:G.p.age,club:G.club,league:G.s.league,pos:'TD',apps:g[0]+g[1]+g[2],goals:g[3],assists:g[4],rsum:0,gb:g,sr:tablePos(),rl:oyRol(),ay:1};}catch(e){}
  const r=old.apply(this,arguments);if(h)G.history.push(h);return r;})(mgrSacked);
staffSeasonEnd=(old=>function(){const n=G.history.length;let g=null;try{g=oySezon();}catch(e){}const r=old.apply(this,arguments);
  try{const h=G.history[G.history.length-1];if(G.history.length>n&&h.pos==='ST'){h.sf=G.staff;if(G.staff==='yrd')h.gb=g;if(G.staff==='ref'){const L=refJob().rlog.filter(x=>x.y===h.year&&x.rt);if(L.length)h.no=Math.round(L.reduce((a,x)=>a+x.rt,0)/L.length*100)/100;}}}catch(e){console.warn('sezon kaydı',e);}return r;})(staffSeasonEnd);
/* sezon sürerken teknik direktörlüğe geçen görevlinin yarım sezonu */
staffHC=(old=>function(){let h=null;try{const g=oySezon(),yl=seasonLabel(G.s.year);if(isStaff()&&g[0]+g[1]+g[2]&&!G.history.some(x=>x.year===yl))h={year:yl,age:G.p.age,club:G.club,league:G.s.league,pos:'ST',apps:0,goals:0,assists:0,rsum:0,title:(G.job&&G.job.title)||'',sf:G.staff,gb:G.staff==='yrd'?g:undefined};}catch(e){}
  if(h)G.history.push(h);return old.apply(this,arguments);})(staffHC);
/* kendi transferleri: transfer listesi eski sezonları sildiği için ayrıca saklanır */
function oyTx(){if(!G.ktx){G.ktx=[];for(const y in (G.trl&&G.trl.s)||{})for(const r of G.trl.s[y])if(r[1]==='ME')G.ktx.push([+y,r[5],r[6],r[7],r[8]||0]);G.ktx.sort((a,b)=>a[0]-b[0]);}return G.ktx;}
trlPush=(old=>function(row){let L=null;try{if(row[1]==='ME')L=oyTx();}catch(e){}const r=old.apply(this,arguments);if(L&&r)L.push([trlY(),row[5],row[6],row[7],row[8]||0]);return r;})(trlPush);

/* ---------- kendi kartın ----------
   sz: [yıl,tür,yaş,kulüp,lig,…]  tür 0 futbolcu: maç,gol,asist,puan×10,sarı,kırmızı,dakika,kupa maç,gol,asist,puan×10,puanlı maç,sıra
   tür 1 yönetici: G,B,M,atılan,yenen,sıra,rol(0 td,1 sd,2 bsk),ayrıldı   tür 2 görevli: meslek,unvan,puan,maç,iyi,zayıf,not×100,G,B,M */
const OY_I=v=>Math.round(+v||0),oyY=s=>parseInt(s,10)||0;
function oySz(){const O=[];let rn=[0,0,0];
  const f=(y,a,c,l,s,k,sr)=>[y,0,a,c,l,s.apps,s.goals,s.assists,OY_I(s.rsum*10),s.yc|0,s.rc|0,OY_I(s.mins),k.ap|0,k.g|0,k.a|0,OY_I(k.rs*10),k.rn|0,sr|0];
  for(const h of G.history||[]){const y=oyY(h.year);if(!y)continue;
    if(h.pos==='TD'){const g=h.gb||[-1,h.apps|0,0,h.goals|0,h.assists|0];O.push([y,1,h.age,h.club,h.league,...g.map(OY_I),h.sr|0,h.rl|0,h.ay|0]);}/* eski kayıtta yalnız maç sayısı var: G = −1, B = maç */
    else if(h.pos==='ST'){const R=[h.rn|0,h.rg|0,h.rb|0],d=h.rn!=null?R.map((v,i)=>Math.max(0,v-rn[i])):[0,0,0];if(h.rn!=null)rn=R;O.push([y,2,h.age,h.club,h.league,h.sf||(h.rn!=null?'ref':''),h.title||'',OY_I(h.sc),...d,OY_I((h.no||0)*100),...(h.gb||[0,0,0]).slice(0,3)]);}
    else O.push(f(y,h.age,h.club,h.league,h,h.kp||oyKp0(),h.pos));}
  /* süren sezon; ya da kaydı yazılmadan yarıda kalan (görevden men, bahis cezası) son sezon */
  if(G.s&&(G.phase==='season'||(G.phase!=='tryout'&&!(G.history||[]).some(h=>oyY(h.year)===G.s.year)&&oySezon().slice(0,3).some(v=>v)))){const y=G.s.year,a=G.p.age,c=G.club,l=G.s.league;
    if(isPl())O.push(f(y,a,c,l,G.s.stats||blankStats(),oyKp(),0));
    else if(G.mode==='mgr'){const g=oySezon();O.push([y,1,a,c,l,...g,g[0]+g[1]+g[2]?tablePos():0,oyRol(),0]);}
    else{const j=G.job||{},ref=G.staff==='ref',L=ref?refJob().rlog.filter(x=>x.y===seasonLabel(y)&&x.rt):[];O.push([y,2,a,c,l,G.staff,j.title||'',0,...(ref?[j.rn|0,j.rgood|0,j.rbad|0].map((v,i)=>Math.max(0,v-rn[i])):[0,0,0]),L.length?OY_I(L.reduce((s,x)=>s+x.rt,0)/L.length*100):0,...(G.staff==='yrd'?oySezon().slice(0,3):[0,0,0])]);}}
  return O.slice(-OY_SZ);}
function oyYap(X,S){const p=G.p,c=G.contract||{},o={v:1,p:X.p,t:Date.now(),n:lbAd(p.name)||lbAd(S.ad),sr:G.phase==='season'?1:0,
    b:[Math.round(heightAt(p.age)*100),{'Sağ':1,'Sol':2}[p.foot]||0,p.num|0,G.phase==='retired'?0:Math.max(0,c.years|0),OY_I(c.wage)],
    tp:[G.totals.apps|0,G.totals.goals|0,G.totals.assists|0],ml:[p.caps|0,p.natGoals|0],
    sz:oySz(),ku:(G.trophies||[]).slice(-OY_KU).map(t=>[oyAd(t.name,60),oyY(t.year),t.club||'']),
    mv:(G.mvh||[]).slice(-30).map(m=>[oyY(m.y),OY_I(m.v)]),tx:oyTx().slice(-OY_TX)};
  /* boyut sınırı: en eski ödüllerden başlayarak kısalt */
  while(mpTE.encode(JSON.stringify(o)).length>OY_EN&&(o.ku.length>20||o.sz.length>20)){if(o.ku.length>20)o.ku.splice(0,10);else o.sz.shift();}return o;}

/* ---------- gelen kartı doğrula ---------- */
const oyN=(v,a,b)=>typeof v==='number'&&isFinite(v)?clamp(Math.round(v),a,b):0,oyC=c=>typeof c==='string'&&lbVar(CLUBS,c)?c:'',oyL=l=>typeof l==='string'&&lbVar(LEAGUES,l)?l:'';
const oyAd=(s,n)=>String(s==null?'':s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>&"`]/g,'').replace(/\s+/g,' ').trim().slice(0,n);
function oyGecerli(o,p){if(!o||typeof o!=='object'||o.v!==1||o.p!==p||typeof o.t!=='number'||o.t>Date.now()+LB_GUN)return null;const D=(x,n)=>Array.isArray(x)?x.filter(Array.isArray).slice(-n):[],y=v=>Number.isInteger(v)&&v>=1950&&v<=2200,sy=(x,k)=>Array.isArray(x)?Array.from({length:k},(_,i)=>oyN(x[i],0,1e9)):Array(k).fill(0);
  const sz=[];for(const s of D(o.sz,OY_SZ)){if(!y(s[0])||![0,1,2].includes(s[1]))continue;const b={y:s[0],k:s[1],a:oyN(s[2],0,90),c:oyC(s[3]),l:oyL(s[4])},n=(i,e=9999)=>oyN(s[i],0,e);
    if(b.k===0)Object.assign(b,{ap:n(5),g:n(6),as:n(7),rs:n(8,1e5)/10,yc:n(9),rc:n(10),mn:n(11,1e5),kap:n(12),kg:n(13),ka:n(14),krs:n(15,1e5)/10,krn:n(16),sr:n(17,99)});
    else if(b.k===1)Object.assign(b,{g:oyN(s[5],-1,999),b:n(6,999),m:n(7,999),at:n(8),ye:n(9),sr:n(10,99),rl:n(11,2),ay:n(12,1)});
    else Object.assign(b,{sf:lbVar(PROF,String(s[5]))?String(s[5]):'',un:oyAd(s[6],40),pu:oyN(s[7],-999,999),n:n(8),iy:n(9),za:n(10),no:n(11,1000)/100,g:n(12,999),b:n(13,999),m:n(14,999)});sz.push(b);}
  const b=sy(o.b,5);return {p,t:o.t,n:lbAd(o.n),sr:o.sr?1:0,h:b[0]>=120&&b[0]<=220?b[0]:0,ay:['','Sağ','Sol'][b[1]]||'',no:b[2]>0&&b[2]<100?b[2]:0,sy:Math.min(b[3],9),tp:sy(o.tp,3),ml:sy(o.ml,2),sz,
    ku:D(o.ku,OY_KU).map(k=>({n:oyAd(k[0],60),y:y(k[1])?k[1]:0,c:oyC(k[2])})).filter(k=>k.n),mv:D(o.mv,30).filter(m=>y(m[0])&&m[1]>=0&&m[1]<=4e8).map(m=>[m[0],oyN(m[1],0,4e8)]),
    tx:D(o.tx,OY_TX).filter(t=>y(t[0])&&oyC(t[1])&&oyC(t[2])).map(t=>({y:t[0],f:t[1],t:t[2],ty:oyN(t[3],0,5),fee:oyN(t[4],0,5e8)}))};}

/* ---------- gönder / sil ---------- */
function oyDepo(){try{return JSON.parse(localStorage.getItem(OY_K)||'{}')||{};}catch(e){return {};}}
function oyDepoYaz(D){try{localStorage.setItem(OY_K,JSON.stringify(D));}catch(e){}}
async function oyGonder(p,o){if(hsVar()){await hsJeton();await hsDb('PUT',`kart/${p}/${hsS().uid}`,{t:{'.sv':'timestamp'},j:JSON.stringify(o)});return;}
  const u8=await lbImza(o),id=LB.anahtar.id;(LB.bek=LB.bek||{})['kart/'+p+'/'+id]={u8,t:o.t,kn:OY_T+p+'/'+id};lbBasla();}
/* tabloda hangi kariyer duruyorsa kartı da onunki olur: daha iyi bir eski kariyer kaldıysa onun saklanan kartı tazelenir */
async function oyYay(X,zorla){const S=lbS(),b=(S.son||{})[X.p];if(!S.on||!b)return;const D=oyDepo(),d=D[X.p],id=lbBenId(),taze=d&&d.u===id&&Date.now()-d.t<20*36e5;let o;
  if(b.id===pnS().id){o=oyYap(X,S);if(!zorla&&taze&&d.id===b.id&&JSON.stringify(Object.assign({},d.o,{t:0}))===JSON.stringify(Object.assign({},o,{t:0})))return;}
  else{if(!d||d.id!==b.id||(taze&&!zorla))return;o=Object.assign({},d.o,{t:Date.now()});}
  await oyGonder(X.p,o);const E=oyDepo();E[X.p]={id:b.id,u:lbBenId(),t:Date.now(),o};oyDepoYaz(E);}
lbYayin1=(old=>async function(X,zorla){const r=await old.apply(this,arguments);try{await oyYay(X,zorla);}catch(e){if(e.kod!=='AG')console.warn('sıralama kartı',e);}return r;})(lbYayin1);
ftKayitSil=(old=>async function(){const u=hsVar()&&hsS().uid;try{localStorage.removeItem(OY_K);}catch(e){}const r=await old.apply(this,arguments);if(u)await hsDb('PATCH','kart',Object.fromEntries(LB_SIRA.map(p=>[p+'/'+u,null])));return r;})(ftKayitSil);
lbCikis=(old=>async function(S){const P=Object.keys(S.son||{}).filter(p=>lbVar(PN_M,p));try{localStorage.removeItem(OY_K);}catch(e){}const r=await old.apply(this,arguments);
  if(!hsVar()&&LB.anahtar&&P.length){for(const p of P){const k='kart/'+p+'/'+LB.anahtar.id;(LB.bek=LB.bek||{})[k]={u8:new Uint8Array(0),t:Date.now(),kn:OY_T+p+'/'+LB.anahtar.id};}lbBasla();}return r;})(lbCikis);

/* ---------- başkasının kartını al ---------- */
async function oyGel(topic,pay){const [p,id,ek]=topic.slice(OY_T.length).split('/'),k=p+'/'+id,B=OYK.bek.get(k);if(!B||ek!==undefined||pay.length<20||pay.length>OY_EN*2)return;
  try{const P=JSON.parse(mpTD.decode(pay)),pub=lbU8(P.k);if(await lbKim(pub)!==id)return;const K=await crypto.subtle.importKey('raw',pub,LB_EC,false,['verify']);if(!await crypto.subtle.verify(LB_SG,K,lbU8(P.g),mpTE.encode(P.b)))return;const g=oyGecerli(JSON.parse(P.b),p);if(g)B(g);}catch(e){}}
lbAl=(old=>function(c,topic,pay){return topic.startsWith(OY_T)?oyGel(topic,pay):old.apply(this,arguments);})(lbAl);
async function oyOku(p,id){const k=p+'/'+id;
  if(hsVar()){const d=await hsIstek(`${HS.a.databaseURL}/kart/${p}/${encodeURIComponent(id)}.json?${HS.ek||''}`);if(!d||typeof d.j!=='string'||d.j.length>OY_EN*1.5)return null;let o;try{o=JSON.parse(d.j);}catch(e){return null;}return oyGecerli(o,p);}
  if(!/^[0-9a-f]{20}$/.test(id))return null;const con=LB.cons.filter(c=>c.st==='bağlı');if(!con.length)throw new HsHata('AG');
  /* iki sunucudan da gelebilir: ilk gelenden sonra kısa süre beklenir, yenisi alınır */
  return new Promise(res=>{let g=null,t2=0;const son=()=>{clearTimeout(t1);clearTimeout(t2);OYK.bek.delete(k);for(const c of con)if(c.ws&&c.ws.readyState===1)lbYol(c,mqPkt(0xA2,new Uint8Array([0,3,...mqStr(OY_T+k)])));res(g);},t1=setTimeout(son,5000);
    OYK.bek.set(k,x=>{if(!g||x.t>g.t)g=x;if(!t2)t2=setTimeout(son,con.length>1?500:0);});for(const c of con)lbYol(c,mqPkt(0x82,new Uint8Array([0,2,...mqStr(OY_T+k),0])));});}

/* ---------- profil penceresi ---------- */
ACTX.lbProfil=el=>{oyAc(el.dataset.p,el.dataset.id);};
async function oyAc(p,id){if(!lbVar(PN_M,p))return;const k=p+'/'+id,e=(LB.tab[p]&&LB.tab[p].get(id))||(LB.ben&&LB.ben[p]&&LB.ben[p].id===id?LB.ben[p]:null);if(!e||e.d)return;const ben=id===lbBenId();OYK.ac=k;
  let g=null,du='yok';
  if(ben)try{const X=pnPuan(),S=lbS(),b=(S.son||{})[p],d=oyDepo()[p];if(X&&X.p===p&&(!b||b.id===pnS().id))g=oyGecerli(oyYap(X,S),p);else if(d)g=oyGecerli(d.o,p);}catch(x){console.warn('sıralama kartı',x);}
  const h=OYK.bul.get(k);if(!g&&h&&Date.now()-h.t<60000)g=h.g;
  openModal(`<div class="tmk" id="oypG">${oyHTML(e,g,g?'':'yuk',ben)}</div><button class="cta" data-act="closeModal">Kapat</button>`);$('#modalCard').classList.add('wide');$('#modalCard').scrollTop=0;if(g)return;
  try{g=await oyOku(p,id);if(g){OYK.bul.set(k,{g,t:Date.now()});if(OYK.bul.size>60)OYK.bul.delete(OYK.bul.keys().next().value);}}catch(x){du='ag';}
  const el=$('#oypG');if(el&&OYK.ac===k&&!$('#modal').hidden)el.innerHTML=oyHTML(e,g,g?'':du,ben);}
ACTX.oyYeni=()=>{const [p,id]=(OYK.ac||'/').split('/');oyAc(p,id);};
const OY_BIR=/Oyuncusu|Kralı|Haftanın|Altın Top|Ballon|Kopa|Cruyff|Yashin|Eldiven|kokart|MVP/i,OY_TER=/^Terfi|yükselme/;
/* aynı ödüller tek satırda: "Süper Lig Şampiyonluğu ×3 · 2027/28, 2029/30…" */
function oyKupa(L){const M=new Map();for(const k of L){const a=k.n.replace(/\s*\([^)]*\)/g,'').trim()||k.n,m=M.get(a)||{n:a,y:[],c:new Set()};m.y.push(k.y);if(k.c)m.c.add(k.c);M.set(a,m);}return [...M.values()].sort((a,b)=>b.y.length-a.y.length);}
const oyAra=(a,b)=>a===b?seasonLabel(a):seasonLabel(a)+' – '+seasonLabel(b),oyCr=(c,s)=>c?crestSVG(CLUBS[c],s):'<i class="kr-dot"></i>',oyK=c=>c?esc(CLUBS[c].short||CLUBS[c].name):'—',oyLg=l=>l?esc(LEAGUES[l].short||LEAGUES[l].name):'';
const oyPn=(b,h,s,ek)=>`<section class="tmk-p${ek||''}"><p class="sub-h"><span>${b}</span>${s?`<span>${s}</span>`:''}</p>${h}</section>`;
function oyGrafik(P,peak){const n=P.length,mx=peak||1,X=i=>i/(n-1)*300,Y=v=>76-v/mx*70,d=P.map((q,i)=>`${i?'L':'M'}${X(i).toFixed(1)} ${Y(q[1]).toFixed(1)}`).join(''),i=P.findIndex(q=>q[1]===mx);
  return `<div class="tmk-g"><svg viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label="Bonservis değeri ${eur(P[0][1])} ile başladı, en yüksek ${eur(mx)}, şimdi ${eur(P[n-1][1])}"><path class="al" d="${d}L300 80L0 80Z"/><path class="cz" d="${d}"/></svg><i style="left:${X(i)/3}%;top:${Y(mx)/.8}%"></i></div><p class="tmk-gx"><span>${P[0][2]}<b>${eur(P[0][1])}</b></span><span>${P[n-1][2]}<b>${eur(P[n-1][1])}</b></span></p>`;}
function oyHTML(e,g,du,ben){const c=CLUBS[e.c],pl=e.p==='oyuncu',kup=g?g.ku.filter(k=>!OY_BIR.test(k.n)&&!OY_TER.test(k.n)):[],bir=g?g.ku.filter(k=>OY_BIR.test(k.n)):[],ter=g?g.ku.filter(k=>OY_TER.test(k.n)):[];
  const S0=g?g.sz.filter(s=>s.k===0):[],S1=g?g.sz.filter(s=>s.k===1):[],S2=g?g.sz.filter(s=>s.k===2):[],top=(L,f)=>L.reduce((a,s)=>a+f(s),0),ort=L=>{const n=top(L,s=>(s.rs?s.ap:0)+s.krn);return n?dec(top(L,s=>s.rs+s.krs)/n,2):'–';},kl=e.m==='KL';
  const lg=c&&LEAGUES[c.league]?LEAGUES[c.league].name:'';
  const hd=`<header class="tmk-h"><div class="tmk-f">${lbYuz(e)}</div><div class="tmk-a"><h3>${g&&g.no&&pl?`<i>#${g.no}</i> `:''}${esc(e.n)}</h3>${e.k&&e.k!==e.n?`<small>Oyuncu: ${esc(e.k)}${ben?' (sen)':''}</small>`:ben?'<small>Senin kariyerin</small>':''}<p>${c?crestSVG(c,26)+`<span><b>${esc(c.name)}</b>${esc(lg)}</span>`:`<span><b>${e.e?'Emekli':esc(PROF[e.p].n)}</b></span>`}</p></div><div class="tmk-d"><small>${esc(PN_M[e.p].l)}</small><b>${PN_M[e.p].f(e.s)}</b></div></header>`;
  const P=g&&pl?g.mv.map(m=>[m[0],m[1],seasonLabel(m[0])]).concat(e.e?[]:[[9999,e.s,'Şimdi']]):[],pk=P.reduce((a,m)=>Math.max(a,m[1]),pl?e.s:0),yc=top(S0,s=>s.yc),rc=top(S0,s=>s.rc);
  const bl=[['Görev',pl?'':e.e?'Emekli '+PROF[e.p].n.toLocaleLowerCase('tr-TR'):PROF[e.p].n],['Yaş',e.a],['Mevki',pl?e.m+(e.e?' (emekli)':''):''],['Boy',g&&pl&&g.h?dec(g.h/100,2)+' m':''],['Ayak',g&&pl?g.ay:''],['Sözleşme',g&&!e.e&&g.sy&&c?g.sy+' yıl daha':''],['Milli takım',g&&S0.length&&g.ml[0]?`${g.ml[0]} maç, ${g.ml[1]} gol`:''],['Kart',yc+rc?`${yc} sarı, ${rc} kırmızı`:''],['En yüksek değer',pl&&P.length>1?eur(pk):'']].filter(x=>x[1]!==''&&x[1]!=null);
  const T=g?g.tp:e.x,sr=(v,l)=>`<div><b>${v}</b><span>${l}</span></div>`,kn=g?kup.length:0;
  const st=pl?sr(T[0],'Maç')+sr(kl?'–':T[1],'Gol')+sr(T[2],'Asist')+(g?sr(ort(S0),'Ort. reyting')+sr(kn,'Kupa'):sr(e.x[3],'Kupa/ödül')):PN_M[e.p].mac?sr(e.x[0]+e.x[1]+e.x[2],'Maç')+sr(e.x[0],'G')+sr(e.x[1],'B')+sr(e.x[2],'M')+(g?sr(kn,'Kupa'):sr(e.x[3],'Kupa/ödül')):(e.p==='ref'?sr(e.x[0],'Maç')+(g?sr(top(S2,s=>s.iy),'İyi maç'):''):e.p==='dr'?sr(e.x[0],'Başarılı')+sr(e.x[1],'Başarısız'):sr(e.x[0],'Keşif'))+(g?sr(S2.length,'Sezon')+(e.p==='ref'?'':sr(kn,'Kupa')):'');
  let h=hd+`<dl class="tmk-b">${bl.map(x=>`<div><dt>${x[0]}</dt><dd>${esc(x[1])}</dd></div>`).join('')}</dl><div class="strip tmk-s">${st}</div>`;
  if(!g)return h+`<p class="tmk-n" role="status">${du==='yuk'?'Kariyer geçmişi yükleniyor…':du==='ag'?'Bağlantı kurulamadı. <button class="btn sm" data-act="oyYeni">Yeniden dene</button>':'Bu oyuncunun kulüpleri ve sezonları henüz gelmedi. Oyunun eski bir sürümünü kullanıyor olabilir; güncelleyip oynayınca burada görünür.'}</p>`;
  if(P.length>1&&pk>0)h+=oyPn('Bonservis değeri',oyGrafik(P,pk),`en yüksek ${eur(pk)}`);
  const son=g.sz[g.sz.length-1],sur=s=>g.sr&&s===son?' <em>sürüyor</em>':'',kulup=(s,ek)=>`<td class="l tmk-k"><span>${oyCr(s.c,18)}<b>${oyK(s.c)}</b></span><small>${[oyLg(s.l)+(s.k===0&&s.sr?`, ${s.sr}. sıra`:''),s.a?s.a+'&nbsp;yaş':'',...ek].filter(Boolean).join(' · ')}</small></td>`,tab=(b,B,L,R,F,s)=>oyPn(b,`<div class="tbl-wrap"><table class="kr-t tmk-t"><thead><tr><th class="l">Sezon</th>${B.map((x,i)=>`<th${i?'':' class="l"'}>${x}</th>`).join('')}</tr></thead><tbody>${L.slice().reverse().map(s=>`<tr${sur(s)?' class="cur"':''}><td class="l">${seasonLabel(s.y)}${sur(s)}</td>${R(s)}</tr>`).join('')}</tbody>${F?`<tfoot>${F}</tfoot>`:''}</table></div>`,s);
  const td=v=>`<td>${v}</td>`;
  const f0=()=>{const ek=pl&&T[0]>top(S0,s=>s.ap+s.kap);return tab(pl?'Sezon sezon':'Futbolculuk yılları',['Kulüp','Maç','Gol','Asist','Ort.'],S0,s=>kulup(s,[s.kap?`kupada ${s.kap} maç`:''])+td(s.ap+s.kap)+td(kl?'–':s.g+s.kg)+td(s.as+s.ka)+td(ort([s])),`<tr><td class="l" colspan="2">Toplam</td>${td(pl?T[0]:top(S0,s=>s.ap+s.kap))}${td(kl?'–':pl?T[1]:top(S0,s=>s.g+s.kg))}${td(pl?T[2]:top(S0,s=>s.as+s.ka))}${td(ort(S0))}</tr>`)+(ek?'<p class="tmk-n sol">Toplamda, sezon satırlarına ayrılmamış eski kupa maçları da var.</p>':'');};
  const f1=()=>{const L=S1.filter(s=>s.g>=0);return tab(['td','sd','bsk'].includes(e.p)?'Sezon sezon':'Yöneticilik yılları',['Kulüp','G','B','M','Gol','Sıra'],S1,s=>kulup(s,[s.rl?PROF[['td','sd','bsk'][s.rl]].n:S1.some(x=>x.rl)?'Teknik direktör':'',s.ay?'sezon içinde ayrıldı':'',s.g<0?s.b+' lig maçı':''])+(s.g<0?td('–')+td('–')+td('–'):td(s.g)+td(s.b)+td(s.m))+td(s.at+':'+s.ye)+td(s.sr?s.sr+'.':'–'),L.length?`<tr><td class="l" colspan="2">Toplam</td>${td(top(L,s=>s.g))}${td(top(L,s=>s.b))}${td(top(L,s=>s.m))}${td(top(S1,s=>s.at)+':'+top(S1,s=>s.ye))}<td></td></tr>`:'');};
  const f2=()=>{const rf=S2.some(s=>s.sf==='ref'),yr=S2.some(s=>s.sf==='yrd');return tab(['yrd','scout','dr','ref'].includes(e.p)?'Sezon sezon':'Diğer görevler',[rf&&!yr?'Görev':'Kulüp ve görev',...(rf?['Maç','İyi','Zayıf','Not']:yr?['G','B','M']:['Puan'])],S2,s=>(s.sf==='ref'?`<td class="l tmk-k"><b>${esc(s.un||'Hakem')}</b><small>${s.a?s.a+'&nbsp;yaş':''}</small></td>`:kulup(s,[esc(s.un)]))+(rf?s.sf==='ref'?td(s.n)+td(s.iy)+td(s.za)+td(s.no?dec(s.no,2):'–'):td('–').repeat(4):yr?s.sf==='yrd'?td(s.g)+td(s.b)+td(s.m):td('–').repeat(3):td(s.pu||'–')));};
  const J=(pl?[[S0,f0],[S1,f1],[S2,f2]]:['td','sd','bsk'].includes(e.p)?[[S1,f1],[S2,f2],[S0,f0]]:[[S2,f2],[S1,f1],[S0,f0]]).filter(x=>x[0].length);h+=J.map(x=>x[1]()).join('');
  /* kulüpler: art arda aynı kulüpte geçen sezonlar birleşir */
  const Y=[];for(const s of g.sz){if(!s.c||s.sf==='ref')continue;const l=Y[Y.length-1],n=s.k?0:s.ap+s.kap;if(l&&l.c===s.c&&l.k===s.k){l.b=s.y;l.n+=n;l.g+=s.k?0:s.g+s.kg;l.a+=s.k?0:s.as+s.ka;}else Y.push({c:s.c,k:s.k,a0:s.y,b:s.y,n,g:s.k?0:s.g+s.kg,a:s.k?0:s.as+s.ka,l:s.l,un:s.k===1?PROF[['td','sd','bsk'][s.rl]].n:s.k===2&&s.sf?PROF[s.sf].n:''});}
  const ky=Y.length?oyPn('Kulüpler',`<ol class="tmk-y">${Y.slice().reverse().map(x=>{const k=[...new Set(kup.filter(q=>q.c===x.c&&q.y>=x.a0&&q.y<=x.b).map(q=>q.n))].length,w=kup.filter(q=>q.c===x.c&&q.y>=x.a0&&q.y<=x.b).length;return `<li>${oyCr(x.c,30)}<div><b>${esc(CLUBS[x.c].name)}</b><small>${oyAra(x.a0,x.b)}${x.k&&x.un!==PROF[e.p].n?' · '+esc(x.un):''}</small></div><span>${x.k?'':`${x.n} maç · ${kl?'':x.g+' gol · '}${x.a} asist`}${w?`<em>${w} kupa</em>`:''}</span></li>`;}).join('')}</ol>`,new Set(Y.map(x=>x.c)).size+' kulüp'):'';
  const kl2=(b,L)=>L.length?`<p class="tmk-ka">${b} <em>${L.length}</em></p><ul class="tmk-ku">${oyKupa(L).map(k=>`<li><b>${k.y.length>1?`<i>${k.y.length}×</i> `:''}${esc(k.n)}</b><small>${[...new Set(k.y)].filter(Boolean).map(seasonLabel).slice(-8).join(', ')}${k.c.size?' · '+[...k.c].slice(0,3).map(oyK).join(', '):''}</small></li>`).join('')}</ul>`:'';
  const kk=oyPn('Kupalar ve ödüller',kup.length+bir.length+ter.length?kl2('Kupalar',kup)+kl2('Bireysel ödüller',bir)+kl2('Terfi ve yükselme',ter):'<p class="muted">Henüz kupa ya da ödül yok.</p>');
  h+=`<div class="tmk-2">${ky}${kk}</div>`;
  if(g.tx.length)h+=oyPn('Transferler',`<ul class="kr-tx tmk-x">${g.tx.slice().reverse().map(t=>`<li><span class="kr-y">${seasonLabel(t.y)}</span><span class="kr-c">${oyCr(t.f,16)}<span>${oyK(t.f)}</span><b>→</b>${oyCr(t.t,16)}<span>${oyK(t.t)}</span></span><em class="${['fe','ln','fr','rt','ln','fr'][t.ty]}">${t.ty===5?'Altyapıdan':trlFeeTxt({ty:t.ty,fee:t.fee})}</em></li>`).join('')}</ul>`,g.tx.length);
  return h;}
/* satır tıklanır; klavyeyle de seçilir */
lbSatir=(old=>function(e){return old.apply(this,arguments).replace(/^<li class="(lid-s[^"]*)">/,(m,s)=>`<li><button class="${s}" data-act="lbProfil" data-p="${e.p}" data-id="${esc(e.id)}">`).replace(/<\/li>$/,'</button></li>');})(lbSatir);
