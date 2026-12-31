/* ================= v200: kariyer sihirbazında kaydırma yerinde kalır; her mesleğin kendi puanı ================= */
/* ---------- sihirbaz: seçim yapınca sayfa yukarı atlamaz ----------
   Her seçim ekranı baştan çizer ve eskiden sayfayı en üste alıyordu. Aynı adımda kalınıyorsa dikey ve (yana kayan şeritlerde) yatay konum korunur. */
let V200_ADIM=null;
showStart=(old=>function(){const st=$('#start'),ayni=!!(st&&!st.hidden&&st.firstChild&&V200_ADIM===W.step),y=window.scrollY,sol=[];
  if(ayni)try{const say={};for(const e of st.querySelectorAll('div,ul,section')){const k=e.className;say[k]=(say[k]||0)+1;if(e.scrollLeft>0)sol.push([k,say[k],e.scrollLeft]);}}catch(e){}
  const r=old.apply(this,arguments);V200_ADIM=W.step;
  if(ayni)try{window.scrollTo(0,y);if(sol.length){const say={};for(const e of st.querySelectorAll('div,ul,section')){const k=e.className;say[k]=(say[k]||0)+1;const s=sol.find(x=>x[0]===k&&x[1]===say[k]);if(s)e.scrollLeft=s[2];}}}catch(e){}
  try{v200Yuz();}catch(e){}return r;})(showStart);
/* aşağıda saç, ten, sakal seçerken yüz görünmüyordu: kimlik kartı ekrandan çıkınca köşede küçük önizleme */
function v200Yuz(){let el=$('#wzYuz');const st=$('#start'),k=st&&!st.hidden&&W.step==='kim'?st.querySelector('.wz-lic .lic-photo'):null;
  if(!k){if(el)el.hidden=true;return;}if(!el){el=document.createElement('div');el.id='wzYuz';el.setAttribute('aria-hidden','true');document.body.appendChild(el);}
  el.innerHTML=k.innerHTML;el.hidden=k.getBoundingClientRect().bottom>20;}
window.addEventListener('scroll',()=>{const el=$('#wzYuz'),k=document.querySelector('#start:not([hidden]) .wz-lic .lic-photo');if(!el)return;const h=!k||k.getBoundingClientRect().bottom>20;if(el.hidden!==h)el.hidden=h;},{passive:true});
render=(old=>function(){const r=old.apply(this,arguments);const el=$('#wzYuz');if(el&&G)el.hidden=true;return r;})(render);

/* ---------- meslek puanı ----------
   Hepsi oyunda zaten oluşan kayıtlardan hesaplanır (lig ve kupa sonuçları, hakem notları, tedaviler, raporlar, bonservisler).
   G.pn: t = meslek → [g,b,m] (biten sezonlar), s = süren sezonun anlık sayımı, ref = [maç, not toplamı], dr = [başarılı, başarısız],
   kes = raporuyla transfer olan oyuncular, yn = görevdeki kulübün değer kaydı, yt = önceki kulüplerden birikmiş değer. */
const PN_EN=10;
const pnIsaret=v=>(v<0?'−':v>0?'+':'')+eur(Math.abs(v));
/* lig katsayısı (v205): amatörde alınan sonuç, üst ligde alınanla aynı sayılmaz. Katsayı kaynak değil oyun kuralıdır; milli maç ve UEFA görevi tam sayılır. */
const PN_KT={3:.5,4:.55,5:.62,6:.7,7:.8,8:.9,9:1},PN_KTA='Lig düzeyi çarpan olarak girer: amatör ligde 0,5, 3. Lig’de 0,62, 1. Lig’de 0,8, Süper Lig’de 0,9, Avrupa’nın büyük liglerinde 1.';
const pnKat=l=>{const L=LEAGUES[l];return L?PN_KT[clamp(L.tier||3,3,9)]:.5;};
const PN_M={
  oyuncu:{l:'Bonservis değeri',f:v=>eur(v),a:'Futbolcular güncel bonservis (piyasa) değerine göre sıralanır.'},
  td:{l:'Maç başına puan',f:v=>dec(v,2),mac:1,a:`Teknik direktörler resmî maç başına puan ortalamasına göre sıralanır: galibiyet 3, beraberlik 1 puan. Lig, kupa, Avrupa ve milli maçlar sayılır. ${PN_KTA}`},
  yrd:{l:'Maç başına puan',f:v=>dec(v,2),mac:1,a:`Yardımcı antrenörler, görevdeyken takımın resmî maç başına aldığı puana göre sıralanır. ${PN_KTA}`},
  scout:{l:'Keşif değeri',f:v=>eur(v),a:'Gözlemciler, raporuyla transfer edilen oyuncuların bugünkü toplam piyasa değerine göre sıralanır.'},
  dr:{l:'Tedavi başarısı',f:v=>dec(v,1),a:`Doktorlar 100 üzerinden doğru teşhis ve sorunsuz iyileşen oyuncu oranına göre sıralanır. ${PN_KTA}`},
  sd:{l:'Kazandırılan değer',f:pnIsaret,mac:1,a:'Sportif direktörler görevdeyken kadro değerindeki artışa göre sıralanır; ödenen bonservis düşülür, satış geliri eklenir.'},
  bsk:{l:'Kazandırılan değer',f:pnIsaret,mac:1,a:'Başkanlar görevdeyken kulüp değerindeki artışa göre sıralanır: kadro değeri, transfer geliri ve gideri, kasa ve borç birlikte sayılır; tesis yatırımı eksi yazılmaz.'},
  ref:{l:'Maç notu',f:v=>dec(v,2),a:`Hakemler, yönettikleri maçlarda gözlemciden aldıkları not ortalamasına göre sıralanır. ${PN_KTA}`}};
const pnProf=()=>isPl()?'oyuncu':G.mode==='staff'?G.staff:(G.m&&G.m.role)||'td';
function pnS(){if(!G.pn)G.pn={v:1,id:mpNewPid(),t:{}};G.pn.t=G.pn.t||{};return G.pn;}
/* süren sezondaki kulüp maçları (lig + kupa/Avrupa) */
function pnSezon(){const o=[0,0,0],ek=(u,t)=>{o[u>t?0:u===t?1:2]++;};
  for(const rd of G.s.results||[]){const x=rd&&rd.find(y=>y[0]===G.club||y[1]===G.club);if(x)x[0]===G.club?ek(x[2],x[3]):ek(x[3],x[2]);}
  const C=G.s.cups;if(C&&C.club===G.club&&C.list)for(const k of C.list)for(const m of k.res||[])ek(m.us,m.them);return o;}
function pnMac(P,p){const y=G.s.year;let S=P.s;
  if(!S||S.p!==p||S.c!==G.club||S.y!==y){
    if(S){const t=P.t[S.p]=P.t[S.p]||[0,0,0];pnKs(P,S.p);P.ks[S.p]+=pnSk(S);S.n.forEach((v,i)=>t[i]+=Math.max(0,v-S.b[i]));}
    const n=pnSezon();let b=[0,0,0];
    if(S&&S.y===y)b=n;/* sezon içinde değişen görev: önceki maçlar yeni göreve yazılmaz */
    else if(!S&&G.mode==='mgr'&&G.mt){P.t[p]=[G.mt.w||0,G.mt.d||0,G.mt.l||0];if(G.phase==='off'&&!(G.m&&G.m.sacked&&!G.summary))b=n;}/* eski kayıt */
    P.s={p,c:G.club,y,n,b,k:pnKat(G.s.league)};}
  else{S.n=pnSezon();if(S.k==null)S.k=pnKat(G.s.league);}
  /* milli takım maçları (teknik direktör) */
  const J=p==='td'&&G.m&&G.m.nt;if(J&&J.res){let en=P.nt||0;for(const r of J.res){const k=r.y*1000+(r.d||0);if(k<=(P.nt||0))continue;const t=P.t.td=P.t.td||[0,0,0];pnKs(P,'td');P.ks.td+=r.us>r.th?3:r.us===r.th?1:0;t[r.us>r.th?0:r.us===r.th?1:2]++;en=Math.max(en,k);}P.nt=en;}}
/* katsayılı puan toplamı: P.ks[meslek]; süren sezonunki pnSk. Eski kayıtta biten sezonlar kariyer geçmişindeki liglerden, orada olmayanlar bugünkü ligden hesaplanır. */
const pnSk=S=>(S.k==null?pnKat(G.s.league):S.k)*(3*Math.max(0,S.n[0]-S.b[0])+Math.max(0,S.n[1]-S.b[1]));
function pnKs(P,p){const K=P.ks=P.ks||{};if(K[p]!=null)return K[p];const t=P.t[p]||[0,0,0],top=3*t[0]+t[1];let a=0,b=0;
  for(const h of G.history||[]){if(!h.gb||(p==='td'?h.pos!=='TD'||h.rl:h.sf!==p))continue;const x=3*h.gb[0]+h.gb[1];a+=x;b+=x*pnKat(h.league);}
  return K[p]=a>0?top*b/a:top*pnKat(G.s.league);}
function pnTop(P,p){const t=(P.t[p]||[0,0,0]).slice(),S=P.s;if(S&&S.p===p)S.n.forEach((v,i)=>t[i]+=Math.max(0,v-S.b[i]));return t;}
/* kulüp değeri (€): kiralık gelenler hariç kadro; başkanda kasa − borç da */
function pnKulup(p){let v=0;const L=(G.m&&G.m.loans)||{};for(const x of squadOf(G.club))if(!L[x.k])v+=pValue(x)||0;
  if(p==='bsk'){const B=bk172();if(!B)return null;v+=((B.kasa||0)-(B.debt||0))/EUR_TL;}return v;}
function pnDeger(P,p,simdi){if(p!=='sd'&&p!=='bsk')return;let Y=P.yn;const w=G.s.year*100+(G.s.week||0);
  if(Y&&(Y.c!==G.club||Y.p!==p)){P.yt=P.yt||{};P.yt[Y.p]=(P.yt[Y.p]||0)+Y.son;Y=P.yn=null;}
  if(PN_ARA)return;
  if(!Y){if(G.phase!=='season')return;const v=pnKulup(p);if(v==null)return;P.yn={p,c:G.club,v0:v,sp:0,son:0,w};return;}
  if(!simdi&&Y.w===w)return;if(G.phase!=='season')return;Y.w=w;const v=pnKulup(p);if(v!=null)Y.son=Math.round(v-Y.v0+Y.sp);}
function pnTik(simdi){if(!G||!G.s||!G.p||!G.club||G.phase==='tryout'||G.phase==='retired')return;if(typeof W3!=='undefined'&&W3.on)return;const P=pnS(),p=pnProf();if(!PN_M[p])return;
  if(p==='oyuncu'){P.mv=marketValue();return;}
  if(PN_M[p].mac)pnMac(P,p);
  if(p==='ref'){const L=refJob().rlog,R=P.ref=P.ref||[0,0,''],k=x=>x.y+'|'+x.d+'|'+x.h;const kt=x=>x.uefa?1:pnKat(x.lid||G.s.league);if(R[3]==null)R[3]=L.length&&R[0]?R[1]*L.reduce((a,x)=>a+kt(x),0)/L.length:0;for(const x of L){if(k(x)===R[2])break;R[0]++;R[1]+=x.rt||0;R[3]+=(x.rt||0)*kt(x);}if(L.length)R[2]=k(L[0]);}
  else if(p==='dr'){const j=jobInit(),D=P.dr=P.dr||[0,0],o=P.dro||{};const kt=pnKat(G.s.league);if(D[2]==null)D[2]=D[0]*kt;[['correct',0],['healed',0],['wrong',1],['reinj',1]].forEach(([f,i])=>{const v=j[f]||0,e=o[f]||0;const f1=v>=e?v-e:v;D[i]+=f1;if(!i)D[2]+=f1*kt;o[f]=v;});P.dro=o;}
  else if(p==='scout'){const j=jobInit(),K=P.kes=P.kes||{};for(const r of j.reps||[])if(r.ok&&r.k)K[r.k]=1;for(const r of j.rq||[])if(r.st==='tamam'&&r.k)K[r.k]=1;}
  else pnDeger(P,p,simdi);}
/* bonservis geliri/gideri ve tesis yatırımı */
txNote=(old=>function(k,to,fee){let from=null;try{const L=G&&G.txh&&G.txh[k],p=pByKey(k);from=L&&L.length?L[L.length-1].to:(p?p.home:null);}catch(e){}const r=old.apply(this,arguments);
  try{const Y=G&&G.pn&&G.pn.yn;if(Y&&fee>0&&from!==to&&Y.c===G.club){if(to===G.club)Y.sp-=fee;else if(from===G.club)Y.sp+=fee;}}catch(e){}return r;})(txNote);
rlKasa=(old=>function(v,k,grp){const r=old.apply(this,arguments);try{const Y=G.pn&&G.pn.yn;if(Y&&Y.p==='bsk'&&grp==='yatirim'&&v<0)Y.sp+=-v/EUR_TL;}catch(e){}return r;})(rlKasa);
save=(old=>function(){try{pnTik();}catch(e){console.warn('puan',e);}return old.apply(this,arguments);})(save);
/* yeni sezondan hemen önce biten sezonu say; yeni kulübün değer kaydı sezon kurulduktan sonra başlar (PN_ARA) */
let PN_ARA=false;
newSeason=(old=>function(){PN_ARA=true;try{pnTik();}catch(e){}finally{PN_ARA=false;}return old.apply(this,arguments);})(newSeason);

/* hazır kulüple başlamış eski kariyer (Orta/Zirve ya da senaryo): alttan tırmananlarla yarışmaz, tabloya girmez */
const pnHazir=()=>!!(G.scn||G.v172lv);
/* güncel puan: {p meslek, v değer, n sayılan maç/vaka/keşif, en gereken, ok tabloya girer mi, x satır bilgisi} */
function pnPuan(){try{if(!G||!G.s||!G.p||G.phase==='tryout')return null;pnTik(true);const P=pnS(),p=pnProf(),M=PN_M[p];if(!M)return null;const kupa=(G.trophies||[]).filter(t=>!/terfi/i.test(t.name||'')).length;
  let v=0,n=0,ham=null,en=PN_EN,x=[0,0,0,kupa];
  if(p==='oyuncu'){v=G.phase==='retired'?P.mv||0:marketValue();const T=G.totals||{};x=[T.apps||0,T.goals||0,T.assists||0,kupa];n=x[0];}
  else if(M.mac){const t=pnTop(P,p);n=t[0]+t[1]+t[2];x=[...t,kupa];if(p==='td'||p==='yrd')ham=n?dec((3*t[0]+t[1])/n,2):null;v=p==='td'||p==='yrd'?(n?(pnKs(P,p)+(P.s&&P.s.p===p?pnSk(P.s):0))/n:0):(((P.yt||{})[p]||0)+(P.yn&&P.yn.p===p?P.yn.son:0));}
  else if(p==='ref'){const R=P.ref||[0,0];n=R[0];v=n?(R[3]||0)/n:0;ham=n?dec(R[1]/n,2):null;x[0]=n;}
  else if(p==='dr'){const D=P.dr||[0,0];n=D[0]+D[1];v=n?100*(D[2]||0)/n:0;ham=n?'%'+dec(100*D[0]/n,1):null;x[0]=D[0];x[1]=D[1];}
  else if(p==='scout'){en=1;const K=Object.keys(P.kes||{});for(const k of K){const q=pByKey(k);if(q){n++;v+=pValue(q)||0;}}x[0]=n;}
  const hz=pnHazir();return {p,hz,v:p==='oyuncu'||p==='scout'||p==='sd'||p==='bsk'?Math.round(v):Math.round(v*1000)/1000,n,en,ham,ok:n>=en&&!hz,x};}catch(e){console.warn('puan',e);return null;}}
function pnAlt(p,x){return p==='oyuncu'?`${x[0]} maç · ${x[1]} gol · ${x[2]} asist`:PN_M[p].mac?`${x[0]+x[1]+x[2]} maç · ${x[0]}G ${x[1]}B ${x[2]}M`:p==='ref'?`${x[0]} maç yönetti`:p==='dr'?`${x[0]} başarılı · ${x[1]} başarısız`:`${x[0]} keşif`;}
const pnBirim=p=>p==='dr'?'vaka':p==='scout'?'keşif':'resmî maç';
/* Kariyerim sayfasının başında */
function pnKart(){const S=pnPuan();if(!S)return '';const M=PN_M[S.p];let sira='';try{sira=lbSiram(S.p);}catch(e){}
  return `<section class="panel pn-k"><div><p class="kicker">Meslek puanın · ${esc(M.l)}</p><b class="pn-v">${S.n||S.p==='oyuncu'?M.f(S.v):'—'}</b><small>${S.ham!=null&&S.n?`Lig katsayısıyla (katsayısız ${S.ham}) · `:''}${pnAlt(S.p,S.x)}${S.ok||S.hz?'':` · tabloya girmek için ${S.en-S.n} ${pnBirim(S.p)} daha`}</small></div>
    <button class="btn" data-act="tab" data-tab="lider">${sira?`Canlı sıralama · ${sira}.`:'Canlı sıralama'}</button></section>`;}
viewCareer=(old=>function(){const h=old.apply(this,arguments);try{return pnKart()+h;}catch(e){return h;}})(viewCareer);
