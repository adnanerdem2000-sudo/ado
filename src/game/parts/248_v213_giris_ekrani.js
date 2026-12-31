/* ================= v213: giriş ekranı "Kulüp merkezi" — kulüp renginde kariyer kartı, canlı sıralama, alt sekmeler ve genel ayarlar ================= */
/* Bütün giriş adımları (giriş, takma ad, kariyerler, sıralama, yardım, ayarlar, sihirbaz) açık renkli tek görünümdedir: body.grs (src/shell/giris.css).
   Başlangıç ekranı açıkken oyun temasının sınıfları (pro, fut, pv-…) kaldırılır, oyuna geçince applyTheme geri koyar; böylece renkler değişkenlerden gelir ve iki görünüm birbirine karışmaz.
   W.step'e iki yeni adım eklendi: 'yardim' ve 'ayar'. Sihirbazın kendi adımlarını eski parçalar çizer, burada yalnız simgeleri değişir. */
const GRS_ANA=['list','lider','yardim','ayar'];
const grsI=(d,s=24,k=1.9)=>`<svg class="grs-i" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="${k}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const GRS_S={ev:'<path d="M4 11 12 4l8 7v8.5a.5.5 0 0 1-.5.5H15v-6H9v6H4.500a.5.5 0 0 1-.5-.5z"/>',kupa:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5.500H5V7a3 3 0 0 0 3.200 3M16 5.500h3V7a3 3 0 0 1-3.200 3M12 13v3.500M8.500 20h7M10 20c0-2 .5-3.500 2-3.500s2 1.500 2 3.500"/>',soru:'<circle cx="12" cy="12" r="8.500"/><path d="M9.700 9.600a2.400 2.400 0 1 1 3.400 2.200c-.8.4-1.100.9-1.100 1.700M12 16.600v.1"/>',
  ayar:'<path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>',ok:'<path d="m9 5 7 7-7 7"/>',arti:'<path d="M12 5v14M5 12h14"/>',nokta:'<path d="M6 12h.01M12 12h.01M18 12h.01"/>',geri:'<path d="m15 5-7 7 7 7"/>',tel:'<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',bulut:'<path d="M7 18a4 4 0 0 1-.4-8A5.500 5.500 0 0 1 17 9.500a4.300 4.300 0 0 1 .3 8.500z"/>'};
/* meslek simgeleri (sihirbazda emoji yerine) */
const GRS_M={oyuncu:'<circle cx="12" cy="12" r="8.500"/><path d="m12 8.200 3.500 2.500-1.300 4.100H9.800l-1.300-4.100zM12 8.200V3.600M15.500 10.700l4.500-1.300M14.200 14.800l2.700 3.900M9.800 14.800l-2.700 3.900M8.500 10.700 4 9.400"/>',td:'<rect x="5" y="4.500" width="14" height="16" rx="1.500"/><path d="M9 3h6v3H9zM8.500 10.500l2.500 2.500M11 10.500 8.500 13M13 17c2.500 0 2.500-3.500 2.500-6M13.800 12.600l1.700-1.800 1.700 1.800"/>',
  yrd:'<path d="M5 20 9 7h6l4 13zM7.300 13h9.400M3.500 20h17M11 7V4h2v3"/>',scout:'<circle cx="7" cy="15.500" r="3.500"/><circle cx="17" cy="15.500" r="3.500"/><path d="M10.500 15.500h3M4 13.500 6 6h3v7M20 13.500 18 6h-3v7"/>',dr:'<rect x="4" y="7.500" width="16" height="12" rx="1.500"/><path d="M9 7.500V5h6v2.500M12 10.500v6M9 13.500h6"/>',
  sd:'<path d="M4 8h13M14 5l3 3-3 3M20 16H7M10 13l-3 3 3 3"/>',bsk:'<path d="M4 9.500 12 4l8 5.500M5 9.500h14M6.500 12v5M10.200 12v5M13.800 12v5M17.500 12v5M4.500 20h15"/>',ref:'<path d="M3 9h10.500a5.500 5.500 0 1 1-5.300 7H3z"/><circle cx="13.500" cy="14.500" r="1.800"/><path d="M13.500 6V4M17 6.800l1-1.700"/>'};

/* ---------- görünüm sınıfı ---------- */
function grsTema(ac){const b=document.body,v=b.classList.contains('grs');if(ac){b.classList.add('grs');b.classList.remove('pro','fut','pv-yesil','pv-lacivert');}else b.classList.remove('grs');
  if(ac!==v){const m=document.querySelector('meta[name=theme-color]');if(m)m.content=ac?'#eef1ef':'#0b1d14';}return v;}
applyTheme=(old=>function(){const r=old.apply(this,arguments);if(!$('#start').hidden)grsTema(true);return r;})(applyTheme);
render=(old=>function(){const r=old.apply(this,arguments);if($('#start').hidden&&grsTema(false))applyTheme();return r;})(render);

/* ---------- kariyer kartı ---------- */
/* kayıt özetine lig sırası, puan ve sıradaki rakip eklenir (yalnız sezon sürerken, kulübü olan mesleklerde) */
slotMeta=(old=>function(){const m=old.apply(this,arguments);try{const s=G.s;m.st=G.staff||'';if(G.phase==='season'&&s&&G.club&&G.staff!=='ref'){const T=tableOf(s.league,s.results),i=T.findIndex(r=>r.id===G.club),f=ourFixture();
    if(i>=0&&T[i].o)m.lg=[i+1,T[i].p];if(f)m.rk=f[0]===G.club?f[1]:f[0];}}catch(e){}return m;})(slotMeta);
function grsLum(h){const n=parseInt(String(h||'').replace('#',''),16);if(!(n>=0))return 0;const f=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);};return .2126*f(n>>16&255)+.7152*f(n>>8&255)+.0722*f(n&255);}
const grsClub=x=>x.prof==='ref'||x.st==='ref'||x.phase==='tryout'?null:CLUBS[x.club]||null;
function grsKart(x){const c=grsClub(x),r=c&&/^#[0-9a-f]{6}$/i.test(c.c1)?c.c1:'#0c2a1a',ac=grsLum(r)>.27,rk=x.rk&&CLUBS[x.rk];
  const B=x.lg?[['Lig sırası',x.lg[0]],['Puan',x.lg[1]]]:[['Sezon',seasonLabel(x.year)],['Yaş',x.age]];if(c&&rk)B.push(['Sıradaki maç',rk.name]);else if(x.apps)B.push(['Maç',x.apps]);else if(x.lg)B.push(['Sezon',seasonLabel(x.year)]);
  return `<section class="grs-kart${ac?' acik':''}" style="--k1:${r}">${c?`<div class="grs-arma">${crestSVG(c,150)}</div>`:''}<small>${esc(x.title||(PROF[x.prof]||{}).n||'')}</small><b style="font-size:${Math.min(33,Math.floor(345/Math.max(...String(x.name).split(/\s+/).map(w=>w.length))))}px">${esc(x.name)}</b><span>${c?esc(c.name):x.phase==='tryout'?'Seçme günü':seasonLabel(x.year)}</span>
    <dl>${B.map(([a,b])=>`<div><dt>${a}</dt><dd>${esc(String(b))}</dd></div>`).join('')}</dl><i class="hb-yer" data-id="${x.id}"></i>
    <div class="grs-kd"><button class="grs-dv" data-act="slotGo" data-id="${x.id}">Devam et</button><button class="grs-nk" data-act="grsSec" data-id="${x.id}" aria-label="Kariyer seçenekleri">${grsI(GRS_S.nokta,24,3)}</button></div></section>`;}
function grsSira(x){const c=grsClub(x);return `<li><button class="grs-sr" data-act="slotGo" data-id="${x.id}">${c?crestSVG(c,34):`<i class="grs-mi">${grsI(GRS_M[x.prof]||GRS_M.oyuncu,22)}</i>`}<span><b>${esc(x.name)}</b><small>${esc([x.title||(PROF[x.prof]||{}).n,c?c.name:''].filter(Boolean).join(' · '))}</small><i class="hb-yer" data-id="${x.id}"></i></span></button><button class="grs-nk" data-act="grsSec" data-id="${x.id}" aria-label="Kariyer seçenekleri">${grsI(GRS_S.nokta,22,3)}</button></li>`;}
ACTX.grsSec=el=>{const x=slotsList().find(s=>s.id===el.dataset.id);if(!x)return;const c=grsClub(x);
  openModal(`<h3>${esc(x.name)}</h3><p class="muted">${esc([x.title||(PROF[x.prof]||{}).n,c?c.name:''].filter(Boolean).join(' · '))}<br>${seasonLabel(x.year)} · ${x.age} yaş${x.apps?` · ${x.apps} maç`:''}</p><div class="grs-sec"><button class="btn" data-act="svExp" data-id="${x.id}">Dosya olarak indir</button><button class="btn grs-sil" data-act="grsSil" data-id="${x.id}">Kariyeri sil</button><button class="btn" data-act="closeModal">Kapat</button></div>`);};
ACTX.grsSil=el=>{if(!el.classList.contains('onay')){el.classList.add('onay');el.textContent='Emin misin? Geri alınamaz, sil';return;}slotDel(el.dataset.id);closeModal();toast('Kariyer silindi');showStart();};

/* ---------- ana sayfa ---------- */
const grsMes=()=>{const s=slotsList()[0],p=s&&s.prof;return p&&PN_M[p]?p:'oyuncu';};
function grsSrHTML(){const p=grsMes(),L=lbListe(p).slice(0,3),n=lbBagli();
  return `<div class="grs-h"><h3>Canlı sıralama</h3><button data-act="grsTum" data-k="${p}">Tümü ${grsI(GRS_S.ok,15,2.2)}</button></div><p class="grs-hm">${esc(LB_AD(p))}</p>`
   +(L.length?L.map((e,i)=>{const c=CLUBS[e.c];return `<button class="grs-ls" data-act="grsTum" data-k="${p}"><i>${i+1}</i><span class="grs-yz">${lbYuz(e)}</span><span class="grs-ln"><b>${esc(e.n)}</b><small>${esc(c?c.name:e.a+' yaş')}</small></span><em>${PN_M[e.p].f(e.s)}</em></button>`;}).join('')
   :`<p class="grs-bos">${!lbKripto()?'Bu tarayıcı canlı tabloyu desteklemiyor.':n&&Date.now()-(LB.acAt0||0)>2500?'Bu tabloda henüz kimse yok. İlk sırayı sen alabilirsin.':navigator.onLine===false?'İnternet yok. Bağlanınca tablo burada görünür.':'Bağlanıyor…'}</p>`);}
function grsSrCiz(){const e=$('#grsSr');if(!e)return;const h=grsSrHTML();if(e.__h!==h){e.__h=h;e.innerHTML=h;}}
lbCizPlan=(old=>function(){const r=old.apply(this,arguments);if($('#grsSr')&&!LB.grs)LB.grs=setTimeout(()=>{LB.grs=0;try{grsSrCiz();}catch(e){console.warn('sıralama',e);}},400);return r;})(lbCizPlan);
/* 237'deki bekçi yalnız tam sayfayı tanır; ana sayfadaki özet de tabloyu açık tutar */
lbBekci=(old=>function(){if($('#grsSr')&&!$('#start').hidden){LB.acAt=Date.now();LB.cons.forEach(lbTamamla);return;}return old.apply(this,arguments);})(lbBekci);
function grsSrBasla(){setTimeout(()=>{try{if(!$('#grsSr')||!lbKripto())return;const p=grsMes();if(LB.prof!==p){LB.prof=p;LB.acAt0=Date.now();setTimeout(grsSrCiz,2700);}lbBasla();}catch(e){console.warn('sıralama',e);}},0);}
ACTX.grsTum=el=>{LB.gor=el.dataset.k;W.step='lider';showStart();window.scrollTo(0,0);};
function grsAna(){const L=slotsList(),ad=hsAd()||'Oyuncu';
  const ilk=`<section class="grs-ilk"><b>İlk kariyerini kur</b><p>Süper amatörden başla, basamak basamak tırman.</p><div class="grs-ms">${Object.entries(PROF).map(([k,v])=>`<button data-act="grsMes" data-k="${k}" aria-pressed="${W.prof===k}">${esc(v.n)}</button>`).join('')}</div><button class="grs-bs" data-act="wz" data-k="${W.prof==='oyuncu'?'mevki':'kim'}">${esc((PROF[W.prof]||PROF.oyuncu).n)} olarak başla</button></section>`;
  return `<header class="grs-bas"><h1>Futbol Kariyeri</h1><button class="grs-ben" data-act="hsHesap" aria-label="Hesap: ${esc(ad)}">${esc(ad.slice(0,1).toLocaleUpperCase('tr-TR'))}</button></header>
   <div class="grs-iz"><div>${L.length?grsKart(L[0]):ilk}${L.length>1?`<section class="grs-kt grs-dg"><h3>Diğer kariyerler</h3><ul>${L.slice(1).map(grsSira).join('')}</ul></section>`:''}<div id="grsBul"></div>
   ${L.length?`<button class="grs-yn" data-act="wz" data-k="prof">${grsI(GRS_S.arti,22,2.2)}<span>Yeni kariyer</span>${grsI(GRS_S.ok,18,2.2)}</button>`:''}</div>
   <div><section class="grs-kt" id="grsSr"></section><div id="grsKur"></div></div></div>`;}
ACTX.grsMes=el=>{W.prof=el.dataset.k;showStart();};
const GRS_NAV=[['list','ev','Kariyer'],['lider','kupa','Sıralama'],['yardim','soru','Yardım'],['ayar','ayar','Ayarlar']];
const grsNav=()=>`<nav class="grs-nav" aria-label="Ana menü"><div>${GRS_NAV.map(([k,i,n])=>`<button data-act="grsGit" data-k="${k}"${W.step===k?' aria-current="page"':''}>${grsI(GRS_S[i],23)}${n}</button>`).join('')}</div></nav>`;
ACTX.grsGit=el=>{if(W.step===el.dataset.k){window.scrollTo(0,0);return;}W.step=el.dataset.k;W.del=null;showStart();window.scrollTo(0,0);};

/* ---------- yardım: "Nasıl oynanır" metni, konu konu açılır ---------- */
function grsYardim(){let h='';const o=openModal;try{openModal=x=>{h=x;};showHelp();}finally{openModal=o;}
  const d=document.createElement('div');d.innerHTML=h;const K=[];for(const e of d.querySelectorAll('.help>h4')){let t='',n=e.nextElementSibling;while(n&&n.tagName!=='H4'){t+=n.outerHTML;n=n.nextElementSibling;}K.push([e.innerHTML,t]);}
  return `<header class="grs-bas"><h1>Nasıl oynanır?</h1></header><section class="grs-kt grs-yr">${K.map(([a,b])=>`<details><summary>${a}${grsI(GRS_S.ok,17,2.2)}</summary>${b}</details>`).join('')}</section>`;}

/* ---------- ayarlar ---------- */
const AB_TERCIH='adoball_2d_v1';/* 3B maç ekranının kendi tercihleri (Adoball 005 PREF_KEY) */
function grsGfx(){try{const v=JSON.parse(localStorage.getItem(AB_TERCIH)||'{}').gfx;return ['low','mid','high'].includes(v)?v:'auto';}catch(e){return 'auto';}}
const AYR={
  dil:{oku:()=>dilSec(),yaz:v=>dilDegis(v)},
  gfx:{oku:grsGfx,yaz:v=>{let o={};try{o=JSON.parse(localStorage.getItem(AB_TERCIH)||'{}')||{};}catch(e){}o.gfx=v;localStorage.setItem(AB_TERCIH,JSON.stringify(o));try{if(ABM.win&&ABM.win.ado2d&&ABM.win.ado2d.view.gfx)ABM.win.ado2d.view.gfx(v);}catch(e){}}},
  isim:{oku:()=>isimHep()?'hep':'top',yaz:v=>localStorage.setItem(ISIM_LS,v)},
  adim:{oku:()=>akOn()?'olay':'gun',yaz:v=>{const s=setsGet();s.adim=v;setsPut(s);}},
  wgp:{oku:()=>wgPer(),yaz:v=>{const s=setsGet();s.wgp=v;setsPut(s);}},
  tema:{oku:()=>temaSecim(),yaz:v=>ACTX.temaSec({dataset:{v}})},
  rp:{oku:()=>setsGet().rp!==false,yaz:v=>{const s=setsGet();s.rp=!!v;setsPut(s);}},
  tit:{oku:()=>setsGet().tit!==0,yaz:v=>{const s=setsGet();s.tit=v?1:0;setsPut(s);if(v)vib(25);}},
  tablo:{oku:()=>!!lbS().on,yaz:v=>{const S=lbS();if(v){S.on=1;lbYaz(S);hsProfil().catch(()=>{});}else lbCikis(S);}},
  ses:{oku:()=>sesYuzde(),yaz:v=>sesKaydet(v)},
  mz:{oku:()=>muzYuzde(),yaz:v=>muzKaydet(v)}};
const ayrSec=(k,n,L)=>{const v=AYR[k].oku(),s=L.find(x=>x[0]===v)||L[0];return `<label class="ayr"><span>${n}</span><em>${esc(s[1])}</em>${grsI(GRS_S.ok,17,2.2)}<select data-ayr="${k}">${L.map(([a,b])=>`<option value="${a}"${a===v?' selected':''}>${esc(b)}</option>`).join('')}</select></label>`;};
const ayrAc=(k,n,a)=>`<label class="ayr"><span>${n}${a?`<small>${a}</small>`:''}</span><input type="checkbox" role="switch" data-ayr="${k}"${AYR[k].oku()?' checked':''}></label>`;
const ayrDz=(k,n)=>{const v=AYR[k].oku();return `<label class="ayr"><span>${n}</span><input type="range" min="0" max="100" step="5" value="${v}" data-ayr="${k}" style="--v:${v}%"></label>`;};
const ayrGit=(act,n,d,ek='')=>`<button class="ayr" data-act="${act}"${ek}><span>${n}</span><em>${esc(d)}</em>${grsI(GRS_S.ok,17,2.2)}</button>`;
const ayrDil=()=>ayrSec('dil','Dil',Object.entries(DILLER));
function grsAyar(){const g=hsGoogle();
  return `<header class="grs-bas"><h1>Ayarlar</h1></header><div class="grs-ay">
   <section class="grs-kt">${ayrDil()}${ayrDz('mz','Müzik')}${ayrDz('ses','Oyun sesleri')}${navigator.vibrate?ayrAc('tit','Titreşim'):''}</section>
   <section class="grs-kt">${ayrSec('gfx','3B maç kalitesi',[['auto','Otomatik'],['high','Yüksek'],['mid','Orta'],['low','Düşük']])}${ayrSec('isim','Oyuncu isimleri',[['top','Topu olan'],['hep','Herkes']])}${ayrAc('rp','Gollerden sonra tekrar')}${ayrGit('ctlOpen','Kontroller',ctlCfg().duzen==='tus'?'Düğmeler':'Topa vur')}</section>
   <section class="grs-kt">${ayrSec('adim','Devam düğmesi',[['olay','Sonraki olaya git'],['gun','Gün gün ilerle']])}${ayrSec('wgp','Maaş gösterimi',[['yil','Yıllık'],['ay','Aylık'],['hf','Haftalık']])}${ayrSec('tema','Oyun içi tema',TEMA_L.map(x=>[x[0],x[1].replace('Profesyonel · ','')]))}</section>
   <section class="grs-kt">${ayrAc('tablo','Canlı sıralamada görün')}${ayrGit('hsHesap','Hesap',g?'Google':hsAd()||'Misafir')}${ayrGit('svImp','Kayıt dosyası','Yükle')}${FKN?ayrGit('fkGun','Güncellemeyi denetle','Sürüm '+FKN.surum()):''}</section>
   <p class="grs-dip">Kariyerini dosya olarak indirmek için kariyer kartındaki üç noktaya dokun.</p></div>`;}
document.addEventListener('input',e=>{const el=e.target.closest&&e.target.closest('input[type=range][data-ayr]');if(!el)return;el.style.setProperty('--v',el.value+'%');AYR[el.dataset.ayr].yaz(+el.value);});
document.addEventListener('change',e=>{const el=e.target.closest&&e.target.closest('[data-ayr]');if(!el||el.type==='range')return;const k=el.dataset.ayr;
  try{AYR[k].yaz(el.type==='checkbox'?el.checked:el.value);}catch(x){console.warn('ayar',x);}
  if(el.tagName==='SELECT'){const m=el.closest('.ayr').querySelector('em');if(m)m.textContent=el.options[el.selectedIndex].textContent;}});
/* kontroller penceresinden dönünce satırdaki seçim güncellensin */
closeModal=(old=>function(){const r=old.apply(this,arguments);try{if(W.step==='ayar'&&!$('#start').hidden&&$('#modal').hidden){const y=window.scrollY;showStart();window.scrollTo(0,y);}}catch(e){}return r;})(closeModal);
/* oyun içindeki Ayarlar: dil ve müzik en üstte */
openSettings=(old=>function(){const r=old.apply(this,arguments);try{const mc=$('#modalCard'),h=mc&&mc.querySelector(':scope > h3');if(h&&!mc.querySelector('.ayr-g'))h.insertAdjacentHTML('afterend',`<section class="ayr-g">${ayrDil()}${ayrDz('mz','Müzik')}${navigator.vibrate?ayrAc('tit','Titreşim'):''}</section>`);}catch(e){console.warn('ayarlar',e);}return r;})(openSettings);

/* ---------- çizim ---------- */
showStart=(old=>function(){const st=$('#start'),y=window.scrollY,ayni=!st.hidden&&st.dataset.adim===W.step;const r=old.apply(this,arguments);
  try{grsTema(true);const a=W.step;st.dataset.adim=a;
    if(GRS_ANA.includes(a)){const kur=st.querySelector('.fk-kur');
      st.innerHTML=(a==='list'?grsAna():a==='yardim'?grsYardim():a==='ayar'?grsAyar():`<div class="grs-lid">${lbSayfa()}</div>`)+grsNav();
      if(a==='list'){grsSrCiz();grsSrBasla();if(kur){kur.innerHTML=`${grsI(GRS_S.tel,22)}<span>Telefona kur<small>${fkIOS()?'Ana ekrandan tam ekran açılır':'Android uygulaması'}</small></span>${grsI(GRS_S.ok,18,2.2)}`;kur.className='grs-yn fk-kur';$('#grsKur').appendChild(kur);}hbRozet();}}
    else{for(const b of st.querySelectorAll('.wz-back'))b.innerHTML=grsI(GRS_S.geri,20,2.2)+'Geri';
      if(a==='prof')for(const b of st.querySelectorAll('.prof')){const i=b.querySelector('i');if(i)i.innerHTML=grsI(GRS_M[b.dataset.k]||GRS_M.oyuncu,25,1.7);}}
    if(ayni)window.scrollTo(0,y);}catch(e){console.warn('giriş ekranı',e);}return r;})(showStart);
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&(W.step==='yardim'||W.step==='ayar')&&!$('#start').hidden&&$('#modal').hidden){W.step='list';showStart();e.preventDefault();e.stopPropagation();}},true);
