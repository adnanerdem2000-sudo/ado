/* ================= v196: kramponlar — 9 farklı model, 22 seri, renk seçimi, gerçek etki, eskime; 3B maçta ve anlarda ayakta görünür ================= */
/* Modeller, desenler ve renkler: src/engine3d/krampon.js (AdoKrampon.KAT; anahtarlar mağazadakiyle aynı). Burada fiyat, etki, eskime ve arayüz var.
   Etki değerleri 0-10: s şut isabeti, p pas isabeti, h hız, k top kontrolü, g şut gücü, z ıslak zemin tutuşu; d ömür (tam maç), i idman gelişimi (%).
   Eskiden etki "sahip olunan en iyi seri"den gelirdi ve hepsi aynıydı; artık yalnız ayağındaki kramponun kendi etkisi geçerli. */
const KR_E={
  kr1:{s:2,p:2,h:1,k:1,g:1,d:30},kr2:{s:2,p:1,h:4,k:2,g:1,d:20},kr3:{s:4,p:5,h:2,k:4,g:2,d:24},kr4:{s:6,p:6,h:5,k:5,g:5,d:30},
  kr_ag:{s:1,p:1,h:1,k:2,g:1,d:40,i:3},kr_deri:{s:3,p:4,h:1,k:4,g:2,d:36},kr_neon:{s:2,p:1,h:5,k:2,g:1,d:18},kr_buz:{s:3,p:3,h:4,k:3,g:1,d:18},
  kr_knit:{s:3,p:5,h:2,k:6,g:1,d:22},kr_guc:{s:4,p:2,h:2,k:2,g:7,d:26},kr_elite:{s:4,p:3,h:8,k:4,g:3,d:18},kr_elitek:{s:5,p:8,h:3,k:8,g:2,d:22},
  kr_krom:{s:6,p:4,h:9,k:5,g:5,d:16},kr_altin:{s:6,p:8,h:5,k:9,g:4,d:20},kr_sg:{s:3,p:2,h:3,k:3,g:4,z:5,d:28},kr_tf:{s:1,p:2,h:1,k:3,g:0,d:45,i:4},
  kr_akis:{s:3,p:3,h:4,k:5,g:2,d:18},kr_batim:{s:3,p:2,h:6,k:3,g:2,d:18},kr_kamu:{s:4,p:2,h:2,k:2,g:6,d:28},kr_ikiyuz:{s:3,p:6,h:3,k:5,g:2,d:22},
  kr_alev:{s:6,p:3,h:4,k:4,g:7,d:22},kr_geo:{s:4,p:4,h:5,k:6,g:3,d:18}};
const KR_AD={s:'Şut isabeti',p:'Pas isabeti',h:'Hız',k:'Top kontrolü',g:'Şut gücü'};
/* yeni seriler + eskilerin güncellenen açıklamaları */
SHOP.krampon.items.push(
  ['kr_batim','Hız serisi · Gün batımı','Tüy gibi hafif, renk geçişli üst yüzey. Koşu yoluna atılan toplar için.',E6(260),1,3,{c:'#ffcf3f',a:'#ffffff',t:2,s:'hiz',p:'#ff2f6d'}],
  ['kr_akis','Bağcıksız · Akış','Bağcık yok, esnek ağız: ayağı eldiven gibi sarar.',E6(280),1,3,{c:'#f7f7f7',a:'#ff3b6b',t:2,s:'hiz',p:'#ff3b6b'}],
  ['kr_geo','Bağcıksız · Kristal','Kırık yüzeyli desen, topa yapışan kaplama.',E6(420),2,4,{c:'#f0f3f8',a:'#39c3f0',t:3,s:'hiz',p:'#14365a'}],
  ['kr_ikiyuz','Kontrol serisi · İki yüz','Dış yan ve iç yan ayrı renk; iç yandaki kavrama pası düzeltir.',E6(340),1,4,{c:'#ff4a26',a:'#2f9bff',t:3,s:'kontrol',k:'#1a1c22',p:'#f4f4f6'}],
  ['kr_kamu','Güç serisi · Kamuflaj','Kalın vuruş bölgesi, sağlam dikiş. Sert zeminin adamı.',E6(300),1,3,{c:'#5b6b3d',a:'#2f3a20',t:3,s:'guc',p:'#1c2214'}],
  ['kr_alev','Yüksek bilek · Ejder','Ayak bileğini saran örgü ve alev desen: uzaktan vuranlar için.',E6(560),2,5,{c:'#17181c',a:'#ff3a1f',t:3,s:'kontrol',k:'#0f1013',p:'#ff3a1f'}],
  ['kr_sg','Islak zemin · Çelik çivi','Uzun çelik çiviler: yağmurda ve karda ayağın kaymaz.',E6(230),0,3,{c:'#24476b',a:'#e8f1fa',t:2,s:'guc',p:'#c4ccd6'}],
  ['kr_tf','Halı saha · Kauçuk taban','Mahalle maçlarının vazgeçilmezi. İdmanda gelişimi artırır, çok uzun dayanır.',E6(55),0,3,{c:'#f4f4f2',a:'#d9252f',t:1,s:'ag',p:'#c98a4b'}]);
{const A={kr1:'İlk kramponun: her işe yarar, hiçbir işte öne çıkmaz.',kr2:'Hafif taban, ince üst yüzey. Kanatlar için uygun fiyatlı hız.',kr3:'Dalgalı vuruş yüzeyi: pas ve ilk dokunuşta belirgin fark.',kr4:'Senin adınla: renklerini kendin seçersin, her özelliği yüksek.',
  kr_ag:'Suni çim için kısa, sık çiviler. İdmanda gelişimi artırır.',kr_deri:'Yumuşak deri ve katlanan dil: topu hissedersin, uzun dayanır.',kr_neon:'Ultra hafif, düşük kesim. İlk adımda fark yaratır.',kr_buz:'Bağcıksız, buz gibi parlak: dengeli ve hafif.',
  kr_knit:'Çorap gibi örgü yaka, kavramalı üst yüzey: top ayağından çıkmaz.',kr_guc:'Kaburgalı vuruş bölgesi ve karbon taban: uzaktan şutlar için.',kr_elite:'Elit seri: karbon plaka, en düşük ağırlık.',kr_elitek:'Elit seri yüksek bilek: pas ve kontrolün zirvesi.',
  kr_krom:'Yalnızca 500 çift: aynalı yüzey. En hızlısı.',kr_altin:'Kupa gecesi için altın kaplama, örgü bilekli.'};
  for(const it of SHOP.krampon.items){if(A[it[0]])it[2]=A[it[0]];(it[6]=it[6]||{}).kid=it[0];}}
const krIt=id=>SHOP.krampon.items.find(x=>x[0]===id);

/* ---------- durum: G.p.kr={id ayağındaki, r:{id:renk}, om:{id:kalan ömür 0-1}, oz:{c,a,p} imza renkleri} ---------- */
function krOf(){const p=G.p,up=p.up=p.up||{};let K=p.kr;if(!K||typeof K!=='object')K=p.kr={id:null,r:{},om:{}};K.r=K.r||{};K.om=K.om||{};
  if(up.krampon&&!SHOP.krampon.items.some(x=>up[x[0]]))up.kr1=true;/* eski kayıt / olaydan alınan krampon */
  if(K.id&&!up[K.id])K.id=null;
  if(!K.id){const own=SHOP.krampon.items.filter(x=>up[x[0]]);if(own.length)K.id=(own.find(x=>x[6]&&x[6].c===up.kc)||own.sort((a,b)=>(b[6].t||0)-(a[6].t||0))[0])[0];}
  return K;}
const krOm=id=>{const v=krOf().om[id];return v==null?1:clamp(v,0,1);};
const KR_YOK={m:'klasik',p:0,mt:0,c:['#4a4d52','#8a8e95','#2b2d31','#2b2d31','#8a8e95','#c9ccd2']};
function krTasId(id,r){return AdoKrampon.tasarim(id,r==null?krOf().r[id]||0:r,krOf().oz);}
function krTas(){try{const K=krOf();return K.id?krTasId(K.id):KR_YOK;}catch(e){return KR_YOK;}}
/* ayaktaki kramponun etkisi (eskidikçe azalır: ömrün son %30'unda yarıya kadar) */
function krEtki(){const K=krOf(),E=K.id&&KR_E[K.id];if(!E)return null;const o=krOm(K.id),f=o>=0.3?1:0.5+0.5*o/0.3,r={};for(const k of ['s','p','h','k','g','z','i'])r[k]=(E[k]||0)*f;return r;}
/* an motoru: C.kr bir kez hesaplanır; k → 0-10 değer */
function krC(C,k){try{if(C.kr===undefined)C.kr=C.up&&C.up.krampon&&G&&G.p&&isPl()?krEtki():null;return C.kr?C.kr[k]||0:0;}catch(e){return 0;}}
/* haftanın indirimi ve sınırlı üretimlerin satışta olduğu haftalar */
const krHaf=()=>{try{return Math.floor(absDay()/7);}catch(e){return 0;}};
function krInd(){const L=SHOP.krampon.items.filter(x=>!AdoKrampon.KAT[x[0]].sinirli&&x[0]!=='kr1'&&x[0]!=='kr4');return L[hash('kr'+krHaf())%L.length][0];}
function krStok(id){if(!AdoKrampon.KAT[id].sinirli)return 0;const i=id==='kr_krom'?0:3;for(let n=0;n<6;n++)if((krHaf()+n+i)%5<2)return n;return 0;}
const krFiyat=id=>{const c=krIt(id)[3];return krInd()===id?Math.round(c*0.8):c;};
const krYenF=id=>Math.round(krIt(id)[3]*0.4);
function krGiy(id,r){const K=krOf(),up=G.p.up;if(!up[id])return false;if(r!=null)K.r[id]=r;K.id=id;up.krampon=true;up.kc=krTasId(id).c[0];save();return true;}
function krYenile(id){const c=krYenF(id);if(G.p.money<c){toast('Paran yetmiyor');return false;}G.p.money-=c;krOf().om[id]=1;save();toast('Yeni çift hazır');return true;}
buyItem=(old=>function(cat,k){const it=krIt(k);if(!it||!KR_E[k])return old.apply(this,arguments);const had=!!G.p.up[k],c0=it[3];
  if(!had&&krStok(k)){toast('Bu seri şu an satışta değil');return;}
  let r;try{it[3]=krFiyat(k);r=old.apply(this,arguments);}finally{it[3]=c0;}
  if(!had&&G.p.up[k]){const K=krOf();K.om[k]=1;if(KRV[k]!=null)K.r[k]=KRV[k];krGiy(k);render();}return r;})(buyItem);

/* ---------- etkiler: idman ve eskime (hız, kontrol, güç, isabet ve ıslak zemin 012, 172 ve 229'da krC ile) ---------- */
gainAttr=(old=>function(k,v){try{if(G&&G.p&&isPl()){const E=krEtki();if(E&&E.i)v*=1+E.i/100;}}catch(e){}return old.call(this,k,v);})(gainAttr);
function krAsin(dk){const K=krOf(),id=K.id,E=id&&KR_E[id];if(!E)return;const a=krOm(id),b=Math.max(0,a-clamp(dk/90,0.1,1.4)/E.d);K.om[id]=b;const n=krIt(id)[1];
  if(a>0.3&&b<=0.3)msg('coach','Kramponların eskidi',`${n} artık eski tutuşunu vermiyor. Etkisi giderek azalacak; mağazadan yeni çift alabilirsin (${money(krYenF(id))}).`);
  else if(a>0&&b<=0)msg('coach','Kramponların bitti',`${n} iyice aşındı: etkisi yarıya indi. Yeni bir çift alma zamanı.`);}
mrFinish=(old=>function(){let dk=0;try{if(MR&&!MR.krA&&isPl()){MR.krA=1;const oy=MR.role==='start'||(MR.entry&&MR.events.some(e=>e.k==='in')&&MR.end>=MR.entry&&!(MR.out&&MR.outMin&&MR.outMin<MR.entry));if(oy)dk=Math.max(1,(MR.outMin||90)-(MR.role==='start'?0:MR.entry));}}catch(e){}
  const r=old.apply(this,arguments);try{if(dk)krAsin(dk);}catch(e){console.warn('krampon',e);}return r;})(mrFinish);

/* ---------- 3B maç: oyuncunun kramponu motora gider (diğer oyuncularınki ada bağlı seçilir) ---------- */
f3Look=(old=>function(p){const r=old.apply(this,arguments);try{if(r&&p&&p.k==='ME'&&isPl())r.bt=krTas();}catch(e){}return r;})(f3Look);
abLook=(old=>function(p){const r=old.apply(this,arguments);try{if(r&&p&&p.k==='ME'&&isPl())r.bt=krTas();}catch(e){}return r;})(abLook);

/* ---------- anlar (2B çizim): ayaktaki krampon ---------- */
function krAyak(c,e,x,y,lw,side,yon,det){
  const d=e.bt||(e.bt=e.isC?krTas():AdoKrampon.rast(hash((e.side||'')+(e.num||0)+(e.skin||'')))),C=d.c,b=AdoKrampon.MODEL[d.m].bilek,up=d.mt?shade(C[0],0.12):C[0];
  const w=lw*(side?0.98:0.72),h=lw*0.46,s=side||(yon<0?-1:1);
  if(!det){c.fillStyle=up;c.beginPath();c.ellipse(x,y,w,h*0.92,0,0,7);c.fill();return;}
  if(b){const bh=lw*(b===2?1.05:0.55);c.fillStyle=C[3];c.fillRect(x-s*lw*(side?0.42:0.02)-lw*0.37,y-h*0.55-bh,lw*0.74,bh+h*0.3);}
  if(side){
    const P=new Path2D();P.moveTo(x-s*w*0.98,y+h*0.62);P.quadraticCurveTo(x-s*w*1.08,y-h*0.7,x-s*w*0.72,y-h*1.0);P.lineTo(x-s*w*0.02,y-h*0.92);P.quadraticCurveTo(x+s*w*0.85,y-h*0.35,x+s*w*1.06,y+h*0.3);P.quadraticCurveTo(x+s*w*1.08,y+h*0.6,x+s*w*0.95,y+h*0.62);P.closePath();
    c.fillStyle=up;c.fill(P);c.save();c.clip(P);
    c.fillStyle=d.p===8?C[1]:d.p===6?C[4]:C[1];
    if(d.p===6||d.p===8){c.globalAlpha=d.p===6?0.75:1;c.beginPath();c.moveTo(x+s*w*0.1,y-h*1.2);c.lineTo(x+s*w*1.2,y-h*1.2);c.lineTo(x+s*w*1.2,y+h);c.lineTo(x-s*w*0.1,y+h);c.fill();c.globalAlpha=1;}
    else if(d.p===7||d.p===9||d.p===5||d.p===11){for(const [a,q,r] of [[-0.6,-0.2,0.3],[-0.1,0.25,0.26],[0.3,-0.25,0.24],[0.7,0.2,0.22]]){c.beginPath();c.ellipse(x+s*w*a,y+h*q,lw*r*0.6,lw*r*0.34,a,0,7);c.fill();}}
    else if(d.p===10){c.beginPath();c.moveTo(x-s*w*1.2,y-h*1.2);c.lineTo(x-s*w*0.1,y-h*0.7);c.lineTo(x-s*w*0.45,y-h*0.2);c.lineTo(x+s*w*0.15,y);c.lineTo(x-s*w*0.3,y+h);c.lineTo(x-s*w*1.2,y+h);c.fill();}
    else if(d.p){c.beginPath();c.moveTo(x-s*w*0.62,y+h*0.6);c.lineTo(x-s*w*0.05,y-h*1.0);c.lineTo(x+s*w*0.24,y-h*0.8);c.lineTo(x-s*w*0.3,y+h*0.6);c.fill();}
    c.fillStyle='rgba(255,255,255,'+(d.mt?0.6:0.28)+')';c.beginPath();c.ellipse(x+s*w*0.35,y-h*0.42,w*0.4,h*0.16,s*0.35,0,7);c.fill();c.restore();
    c.fillStyle=C[2];c.fillRect(x-w*1.0,y+h*0.5,w*2.0,Math.max(1,h*0.3));
    if(lw>5){const q=Math.max(1,lw*0.12);for(const a of [-0.8,-0.5,0.2,0.5,0.78])c.fillRect(x+s*w*a-q/2,y+h*0.75,q,q*1.1);}
  }else{
    c.fillStyle=C[2];c.beginPath();c.ellipse(x,y+h*0.22,w*1.04,h*0.92,0,0,7);c.fill();c.fillStyle=up;c.beginPath();c.ellipse(x,y-h*0.04,w,h*0.95,0,0,7);c.fill();
    if(d.p){c.fillStyle=C[1];c.beginPath();c.ellipse(x+(yon<0?-1:1)*w*0.42,y+h*0.1,w*0.26,h*0.5,0.5*(yon<0?-1:1),0,7);c.fill();}
    if(AdoKrampon.MODEL[d.m].bg){c.strokeStyle=C[5];c.lineWidth=Math.max(0.7,lw*0.07);c.beginPath();for(const q of [-0.62,-0.38,-0.14]){c.moveTo(x-w*0.26,y+h*q);c.lineTo(x+w*0.26,y+h*q);}c.stroke();}
    c.fillStyle='rgba(255,255,255,'+(d.mt?0.55:0.3)+')';c.beginPath();c.ellipse(x-w*0.28,y+h*0.22,w*0.3,h*0.2,0,0,7);c.fill();}}

/* ---------- mağaza listesi ---------- */
const KRV={};/* listede bakılan renk (henüz alınmamış modeller) */
const krResim=(id,r,w,h)=>{try{return AdoKrampon.resim(krTasId(id,r),w||300,h||188);}catch(e){return null;}};
function krIll(id,r){const u=krResim(id,r);return u?`<img class="ill v160ill kr-img" src="${u}" alt="" loading="lazy">`:v6Boot(krIt(id)[6]);}
const krBar=(E,o)=>`<div class="kr-bar">${Object.keys(KR_AD).map(k=>{const v=E[k]||0,f=o&&o[k]!=null?v-o[k]:0;return `<span><i>${KR_AD[k]}</i><b><u style="width:${v*10}%"></u></b><em class="${f>0?'art':f<0?'ek':''}">${v}${f?` (${f>0?'+':'−'}${Math.abs(f)})`:''}</em></span>`;}).join('')}</div>`;
const krEk=E=>[E.z?'Yağmur ve karda kaymaz':'',E.i?`İdman gelişimi +%${E.i}`:'',`Ömrü ≈ ${E.d} maç`].filter(Boolean).join(' · ');
const krRenkler=(id,sec,act)=>`<div class="kr-rnk">${AdoKrampon.KAT[id].renk.map((R,i)=>`<button data-act="${act}" data-k="${id}" data-i="${i}" aria-pressed="${i===sec}" aria-label="${esc(R[0])}" title="${esc(R[0])}" style="background:linear-gradient(135deg,${R[1]} 0 50%,${R[2]} 50% 76%,${R[3]} 76%)"></button>`).join('')}<small>${esc((AdoKrampon.KAT[id].renk[sec]||AdoKrampon.KAT[id].renk[0])[0])}</small></div>`;
const krSec=id=>G.p.up[id]?krOf().r[id]||0:KRV[id]||0;
function krListe(){const p=G.p,K=krOf(),ind=krInd(),cur=K.id?KR_E[K.id]:null,items=SHOP.krampon.items.filter(v160Vis);
  return `<p class="muted v160-nt">Etki yalnızca ayağındaki kramponda geçerlidir ve maçlarda eskidikçe azalır. Parantez içi: şu ankiyle farkı.</p>
  <ul class="shop2 v160s kr-l">${items.map(([k,n,d,c,f,m])=>{const own=!!p.up[k],on=K.id===k,s=krSec(k),E=KR_E[k],st=own?0:krStok(k),om=krOm(k),fy=krFiyat(k);
    const act=own?(on?'<span class="pill good">Ayağında</span>':`<button class="btn ghost" data-act="v160giy" data-k="${k}">Giy</button>`)+(om<0.7?`<button class="btn ghost" data-act="krYenile" data-k="${k}" ${p.money<krYenF(k)?'disabled':''}>Yeni çift · ${money(krYenF(k))}</button>`:'')
      :st?`<span class="pill">Yeni parti ${st} hafta sonra</span>`:`<button class="btn" data-act="buy2" data-c="krampon" data-k="${k}" ${p.money<fy?'disabled':''}>${fy<c?`<s>${money(c)}</s> `:''}${money(fy)}</button>`;
    return `<li class="${own?'own':''}">${krIll(k,s)}<div class="si"><b>${n}${k===ind&&!own?' <em class="kr-ind">%20 indirim</em>':''}</b><p>${d}</p>${krBar(E,cur&&!on?cur:null)}<small>${krEk(E)}${own?` · Kalan ömür %${Math.round(om*100)}`:`${f?` · Şöhret +${f}`:''} · Moral +${m}`}</small>${krRenkler(k,s,'krRenk')}</div><div class="kr-act">${act}</div></li>`;}).join('')}</ul>`;}
v160List=(old=>function(SH){return SHOPC==='krampon'&&isPl()&&SH.krampon?krListe():old.apply(this,arguments);})(v160List);
ACTX.krRenk=el=>{const k=el.dataset.k,i=+el.dataset.i;if(G.p.up[k]){krOf().r[k]=i;if(AdoKrampon.KAT[k].ozel)krOf().oz=null;if(krOf().id===k)krGiy(k,i);else save();}else KRV[k]=i;render();};
ACTX.krYenile=el=>{if(krYenile(el.dataset.k))render();};
ACTX.v160giy=(old=>function(el){const k=el.dataset.k;if(!KR_E[k])return old.apply(this,arguments);if(krGiy(k)){render();toast(`${krIt(k)[1]} ayağında`);}})(ACTX.v160giy);
