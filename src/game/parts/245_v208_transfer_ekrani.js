/* ================= v208: transfer ekranı — üç sade sayfa: Oyuncu ara · Görüşmeler · Tüm transferler =================
   - Oyuncu ara (eski "Pazar"): tek sıra mevki, bütçeye uygun / gelmek isteyen düğmeleri; geri kalan süzgeçler "Filtrele" altında. Bir ligin düğmesi yok, tek liste kutusu var.
     Serbest oyuncular ve izleme listesi aynı sayfanın sekmesidir.
   - Görüşmeler (eski "Merkez"): süren görüşme, gelen teklifler, satış listesi, bu sezonki hareketler; boş bölümler hiç çizilmez.
   - Tüm transferler: süzgeçler ve özet tablolar kapalı başlar.
   Fiyat, kulübün görüşmede isteyeceği bedeldir (askPrice); "gelmek isteyen" görüşmedeki ilgi puanıyla (interestOf) aynıdır. */
const TP8={s:'ara',q:'',pos:'all',dp:'',age:99,lg:'',but:1,ist:1,sort:'uy',n:12,ac:0,c:null};
const TP8_N={KL:1,DF:4,OS:3,KN:2,FW:2};
const TP8_POS=[['all','Hepsi'],['KL','Kaleci'],['DF','Defans'],['OS','Orta'],['KN','Kanat'],['FW','Forvet']];
const TP8_SORT=[['uy','Takımına uygunluk'],['ovr','Güç'],['pot','Potansiyel'],['age','Yaş (gençten)'],['fee','Fiyat (ucuzdan)']];
const tp8Bids=()=>((G.m&&G.m.bids)||[]).filter(b=>b.until>G.s.day);
const tp8Cid=p=>(G.tx&&G.tx[p.k])||p.home;
/* kendi kadrona göre: ilk 11'e girer mi, yedeği mi olur */
function tp8Yer(p){const L=TP8.my[p.pos]||[],n=TP8_N[p.pos]||2,r=L.filter(o=>o>=p.ovr).length;return r<n?2:r<n*2?1:0;}
/* aday havuzu: gün, kulüp ya da kadro değişene kadar bir kez kurulur */
function tp8Havuz(hepsi){const lg=hepsi?'*':TP8.lg,key=[G.club,G.s.year,G.s.day,G.tx?Object.keys(G.tx).length:0,lg,G.m.budget].join('|');
  if(TP8.c&&TP8.c.key===key)return TP8.c.L;
  const my=TP8.my={};for(const p of squadOf(G.club))(my[p.pos]=my[p.pos]||[]).push(p.ovr);
  const t=curLeague().tier,all=Object.keys(LEAGUES).filter(l=>!LEAGUES[l].youth),ls=lg==='*'?all:lg?[lg]:all.filter(l=>LEAGUES[l].tier>=Math.max(1,t-1)&&LEAGUES[l].tier<=t+2),L=[];
  for(const l of ls)for(const c of leagueClubs(l)){if(c.id===G.club)continue;for(const p of squadOf(c.id))L.push({p,cid:c.id});}
  TP8.c={key,L};return L;}
/* satırın pahalı alanları (istenen bedel, ilgi, görünen potansiyel) yalnız gerektiğinde hesaplanır */
const tp8F=x=>{if(x.f==null){try{x.f=askPrice(x.p,x.cid).a;}catch(e){x.f=pValue(x.p);}}return x.f;};
const tp8I=x=>{if(x.i==null){try{x.i=interestOf(x.p,x.cid,'tr');}catch(e){x.i=50;}}return x.i;};
const tp8P=x=>x.pt||(x.pt=pPot(x.p));
const tp8Al=x=>tp8F(x)*EUR_TL<=G.m.budget;
function tp8Uy(x){const p=x.p,L=(TP8.my[p.pos]||[]).slice().sort((a,b)=>b-a),n=TP8_N[p.pos]||2,ref=L.length?L[Math.min(n,L.length)-1]:p.ovr-5,P=tp8P(x),gel=p.age<=23?Math.max(0,(P[0]+P[1])/2-p.ovr)*.35:0;
  return (p.ovr-ref)+gel-(p.age>=31?(p.age-30)*.8:0)+(tp8I(x)-50)*.05;}
/* aynı kulübün rol tablosu bir listede yüzlerce kez istenir: liste kurulurken kulüp başına bir kez hesaplanır */
function tp8Rol(fn){const o=squadRoles,M={};squadRoles=id=>M[id]||(M[id]=o(id));try{return fn();}finally{squadRoles=o;}}
/* istenen bedelin hesabı pahalıdır: sıralama piyasa değeriyle yapılır, kesin bedel yalnız listeye girecek oyuncular için hesaplanır */
function tp8Ara(){return tp8Rol(()=>{const q=adNorm(TP8.q.trim()),dp=TP8.dp,bt=G.m.budget/EUR_TL,s=TP8.sort;let L=tp8Havuz(!!q);
  L=L.filter(({p})=>q?adNorm(p.name).includes(q):(TP8.pos==='all'||p.pos===TP8.pos||dp)&&p.age<=TP8.age&&(!dp||(fmPosR(p)[dp]||0)>=15));
  if(!q){if(TP8.but)L=L.filter(x=>pValue(x.p)*.8<=bt);if(TP8.ist)L=L.filter(x=>tp8I(x)>=45);}   /* ada göre aramada herkes görünür */
  const v=s==='uy'?tp8Uy:s==='ovr'?x=>x.p.ovr:s==='pot'?x=>{const P=tp8P(x);return P[0]+P[1];}:s==='age'?x=>-x.p.age:x=>-pValue(x.p);
  let Y=L.map(x=>[v(x),x]).sort((a,b)=>b[0]-a[0]||b[1].p.ovr-a[1].p.ovr);
  if(s==='uy'&&TP8.pos==='all'&&!dp&&!q){const say={};Y=Y.slice(0,600).map(y=>{const k=y[1].p.pos;return [y[0]-(say[k]=(say[k]||0)+1)*.7,y[1]];}).sort((a,b)=>b[0]-a[0]);}   /* öneriler tek mevkiye yığılmasın */
  const out=[];let say=0;for(const [,x] of Y){if(out.length>TP8.n||say>400)break;if(!q&&TP8.but){say++;if(!tp8Al(x))continue;}out.push(x);}
  const son=out.slice(0,TP8.n);if(s==='fee')son.sort((a,b)=>tp8F(a)-tp8F(b));son.forEach(tp8F);son.dv=out.length>TP8.n;return son;});}
function tp8Satir(x){const p=x.p,c=CLUBS[x.cid],[lo,hi]=tp8P(x),y=tp8Yer(p),i=tp8I(x),al=tp8Al(x),iz=(G.m.wl||[]).some(w=>w.k===p.k);
  const et=i<45?'<i class="k">Gelmek istemiyor</i>':y===2?'<i class="g">İlk 11’e girer</i>':p.age<=21&&hi>=p.ovr+6?'<i class="m">Gelecek vaat ediyor</i>':y===1?'<i>Yedek olur</i>':'';
  return `<div class="tp8-r"><button class="tp8-o" data-act="pcard" data-id="${x.cid}" data-k="${p.k}"><span class="tp8-m">${dpTag(p)}</span><span class="tp8-a"><b>${esc(p.name)}</b><small>${flagImg(p.nat,'fl-row')} ${p.age} yaş · ${c?esc(c.short||c.name):''}</small><small class="tp8-e">${et}</small></span>
    <span class="tp8-g"><b>${R200(p.ovr)}</b><small>pot. ${potTxt(lo,hi)}</small></span><span class="tp8-f${al?'':' no'}">${eur(tp8F(x))}</span></button><button class="tp8-y" data-act="wlTog" data-id="${x.cid}" data-k="${p.k}" aria-pressed="${iz}" aria-label="${iz?'İzleme listesinden çıkar':'İzleme listesine al'}: ${esc(p.name)}">${iz?'★':'☆'}</button></div>`;}
function tp8Liste(){const v=tp8Ara();
  if(!v.length)return `<div class="tp8-bos"><p>${TP8.q?'Bu adla oyuncu bulunamadı.':TP8.but||TP8.ist?(G.m.budget<EUR_TL*1000&&TP8.but?'Bonservis bütçen yok. Serbest oyuncular bonservissiz gelir; öbürleri için kiralık teklifi yapabilirsin.':'Bütçene ve seçimine uyan, gelmek isteyen oyuncu yok.'):'Bu seçime uyan oyuncu yok.'}</p>${!TP8.q&&TP8.but?'<button class="btn sm" data-act="tp8But">Bütçe sınırını kaldır</button>':''}<button class="btn sm" data-act="tp8Sek" data-k="ser">Serbest oyunculara bak</button></div>`;
  return `${TP8.q?'<p class="tp8-say">Bütün liglerde arandı, filtreler uygulanmadı</p>':''}${v.map(tp8Satir).join('')}${v.dv?`<button class="btn tp8-dh" data-act="tp8Daha">Daha fazla göster</button>`:''}`;}
function tp8Kutu(){const m=G.m,bos=Math.max(0,((typeof wbudInit==='function'?wbudInit():0)-wageBill())*52),o=trWin();
  return `<section class="panel tp8-kt"><div><span>Bütçe</span><b>${money(m.budget||0)}</b></div><div><span>Yıllık maaş payı</span><b>${amtFmt(bos)}</b></div><div class="${o?'ac':'kp'}"><span>${o?'Transfer kapanışı':'Transfer açılışı'}</span><b>${esc(twNextTxt().replace(/^(kapanış|açılış) /,''))}</b></div></section>`;}
function tp8Sec(k,ad,O){return `<label class="trl-fl"><span>${ad}</span><select class="lf-sel" data-tp8="${k}" aria-label="${ad}">${O.map(o=>o.g?`<optgroup label="${esc(o.g)}">${o.o.map(([v,l])=>`<option value="${v}"${String(TP8[k])===String(v)?' selected':''}>${esc(l)}</option>`).join('')}</optgroup>`:`<option value="${o[0]}"${String(TP8[k])===String(o[0])?' selected':''}>${esc(o[1])}</option>`).join('')}</select></label>`;}
function tp8AraHTML(){const n=(TP8.dp?1:0)+(TP8.age!==99?1:0)+(TP8.lg?1:0)+(TP8.sort!=='uy'?1:0),lg=Object.keys(LEAGUES).filter(l=>!LEAGUES[l].youth).sort((a,b)=>LEAGUES[b].tier-LEAGUES[a].tier||String(LEAGUES[a].name).localeCompare(LEAGUES[b].name,'tr'));
  const me=curLeague().tier,ad=l=>[l,LEAGUES[l].name],dpL=Object.keys(DP_BROAD).filter(k=>DPT[k]&&FMP_PN[k]&&(TP8.pos==='all'||DP_BROAD[k]===TP8.pos));
  return `<div class="tp8-ust"><input id="tp8Q" class="ag-q" type="search" placeholder="Oyuncu adı ara" aria-label="Oyuncu adı ara" value="${esc(TP8.q)}" autocomplete="off"><button class="btn tp8-fb" data-act="tp8Fil" aria-expanded="${!!TP8.ac}">Filtrele${n?` <em>${n}</em>`:''}</button></div>
  <div class="tp8-pos">${TP8_POS.map(([k,l])=>`<button class="chip" data-act="tp8Pos" data-k="${k}" aria-pressed="${TP8.pos===k}">${l}</button>`).join('')}</div>
  ${TP8.ac?`<section class="panel tp8-fp"><div class="trl-fls">${tp8Sec('dp','Mevki',[['','Tümü'],...dpL.map(k=>[k,FMP_PN[k]])])}${tp8Sec('age','Yaş',[[99,'Her yaş'],[21,'21 ve altı'],[25,'25 ve altı'],[30,'30 ve altı']])}
   ${tp8Sec('lg','Lig',[['','Düzeyine yakın ligler'],['*','Bütün ligler'],{g:'Üst düzey ligler',o:lg.filter(l=>LEAGUES[l].tier>me).map(ad)},{g:'Kendi düzeyin',o:lg.filter(l=>LEAGUES[l].tier===me).map(ad)},{g:'Alt düzey ligler',o:lg.filter(l=>LEAGUES[l].tier<me).map(ad)}].filter(o=>!o.g||o.o.length))}${tp8Sec('sort','Sıralama',TP8_SORT)}</div>${n?'<button class="btn ghost sm" data-act="tp8Sil">Filtreleri temizle</button>':''}</section>`:''}
  <div class="tp8-hz"><button class="chip" data-act="tp8But" aria-pressed="${!!TP8.but}">Bütçeme uygun</button><button class="chip" data-act="tp8Ist" aria-pressed="${!!TP8.ist}">Gelmek isteyenler</button></div>
  <div id="tp8L" class="tp8-l">${tp8Liste()}</div>`;}
function tp8SerHTML(){const m=fmInit(),L=((m.faY===G.s.year+1||m.faY===G.s.year)?(m.fa||[]):[]).map(k=>pByKey(k)).filter(p=>p&&tp8Cid(p)!==G.club).sort((a,b)=>b.ovr-a.ovr);
  if(!L.length)return '<div class="tp8-bos"><p>Şu an serbest oyuncu yok. Liste her yaz yenilenir.</p></div>';
  return `<p class="tp8-say">Bonservis ödemezsin, daha yüksek imza parası isterler. Transfer dönemi dışında da imza atabilirsin.</p><div class="tp8-l">${L.map(p=>{const c=CLUBS[tp8Cid(p)];return `<div class="tp8-r"><button class="tp8-o s" data-act="pcard" data-id="${tp8Cid(p)}" data-k="${p.k}"><span class="tp8-m">${dpTag(p)}</span><span class="tp8-a"><b>${esc(p.name)}</b><small>${flagImg(p.nat,'fl-row')} ${p.age} yaş${c?` · eski kulübü ${esc(c.short||c.name)}`:''}</small></span><span class="tp8-g"><b>${R200(p.ovr)}</b></span></button><button class="btn sm" data-act="faGo" data-k="${p.k}">Görüş</button></div>`;}).join('')}</div>`;}
function tp8Izle(){return ((G.m&&G.m.wl)||[]).map(x=>{const p=pByKey(x.k);return p&&tp8Cid(p)!==G.club&&CLUBS[tp8Cid(p)]?{p,cid:tp8Cid(p)}:null;}).filter(Boolean);}
function tp8IzHTML(){const L=tp8Izle();tp8Havuz();return L.length?`<div class="tp8-l">${L.map(tp8Satir).join('')}</div>`:'<div class="tp8-bos"><p>İzleme listen boş. Bir oyuncunun yanındaki ☆ ile ekleyebilirsin; transfer dönemi açılınca hatırlatılır.</p></div>';}
trTabs=function(){mgrInit();fmInit();const iz=tp8Izle().length,S=[['ara','Pazar'],['ser','Serbest'],['izl',`İzlediklerim${iz?' · '+iz:''}`]];
  return `${tp8Kutu()}<div class="stabs tp8-sek">${S.map(([k,l])=>`<button data-act="tp8Sek" data-k="${k}" class="${TP8.s===k?'on':''}">${l}</button>`).join('')}</div><div class="tp8">${TP8.s==='ser'?tp8SerHTML():TP8.s==='izl'?tp8IzHTML():tp8AraHTML()}</div>`;};
const tp8Yeni=()=>{TP8.n=12;render();};
Object.assign(ACTX,{tp8Sek:el=>{TP8.s=el.dataset.k;tp8Yeni();},tp8Pos:el=>{TP8.pos=el.dataset.k;TP8.dp='';tp8Yeni();},tp8Fil:()=>{TP8.ac=TP8.ac?0:1;render();},tp8But:()=>{TP8.but=TP8.but?0:1;tp8Yeni();},tp8Ist:()=>{TP8.ist=TP8.ist?0:1;tp8Yeni();},
  tp8Sil:()=>{Object.assign(TP8,{dp:'',age:99,lg:'',sort:'uy'});tp8Yeni();},tp8Daha:()=>{TP8.n+=20;const b=$('#tp8L');if(b)b.innerHTML=tp8Liste();else render();},
  tp8Git:()=>{TAB='squad';KTAB='transfer';TP8.s='ara';render();window.scrollTo(0,0);}});
document.addEventListener('change',e=>{const el=e.target&&e.target.closest&&e.target.closest('[data-tp8]');if(!el||!G)return;const k=el.dataset.tp8;TP8[k]=k==='age'?+el.value:el.value;tp8Yeni();});
document.addEventListener('input',e=>{if(!e.target||e.target.id!=='tp8Q')return;TP8.q=e.target.value;TP8.n=12;clearTimeout(TP8.t);TP8.t=setTimeout(()=>{const b=$('#tp8L');if(b)b.innerHTML=tp8Liste();},160);});

/* ---------- Görüşmeler ---------- */
viewTrc=function(){const m=fmInit(),n=m.neg,Y=G.s.year,np=n&&(squadOf(n.from).find(x=>x.k===n.k)||pByKey(n.k)),B=tp8Bids(),ST={club:'Kulüple pazarlık',player:'Oyuncuyla sözleşme',done:'Tamamlandı'};
  const lst=squadOf(G.club).filter(p=>m.plan&&(m.plan[p.k]==='sat'||m.plan[p.k]==='kir')),tx=Object.entries(G.txh||{}).flatMap(([k,L])=>L.filter(e=>e.y===Y&&(e.to===G.club||e.from===G.club)&&e.to!==e.from).map(e=>({k,e}))).sort((a,b)=>b.e.d-a.e.d);
  const inn=tx.filter(x=>x.e.to===G.club),out=tx.filter(x=>x.e.from===G.club),sum=L=>L.reduce((a,x)=>a+(x.e.fee>0?x.e.fee:0),0);
  const row=x=>{const p=pByKey(x.k),o=CLUBS[x.e.to===G.club?x.e.from:x.e.to];return `<li><span>${fmtDate(dateOf(x.e.d),true)}</span><b>${p?esc(p.name):'?'}</b><em>${o?esc(o.short):''} · ${x.e.loan?'kiralık':x.e.free?'bonservissiz':x.e.fee>0?eur(x.e.fee):'—'}</em></li>`;};
  const P=(h,r,b)=>`<section class="panel"><p class="sub-h"><span>${h}</span><span>${r}</span></p>${b}</section>`;
  return `<h2 class="h">Görüşmeler</h2>${tp8Kutu()}
  ${np&&CLUBS[n.from]?P('Süren görüşme','',`<div class="trc-neg">${crestSVG(CLUBS[n.from],34)}<div><b>${esc(np.name)}</b><small>${esc(CLUBS[n.from].name)} · ${n.type==='loan'?'Kiralık':n.type==='renew'?'Sözleşme yenileme':n.type==='free'?'Serbest':'Transfer'} · ${ST[n.st]||esc(n.st)}</small><p>${esc((n.log[n.log.length-1]||['',''])[1])}</p></div><button class="cta sm" data-act="trcNeg">Görüşmeye dön</button></div>`):''}
  ${B.length?bidsHTML():''}
  ${!np&&!B.length?'<div class="tp8-bos"><p>Şu an süren görüşme ya da gelen teklif yok.</p><button class="cta sm" data-act="tp8Git">Oyuncu ara</button></div>':''}
  ${lst.length?P('Satış ve kiralık listem',lst.length,`<ul class="trc-tx">${lst.map(p=>`<li><span>${m.plan[p.k]==='sat'?'Satılık':'Kiralık'}</span><div><i data-act="pcard" data-id="${G.club}" data-k="${p.k}" class="clk" style="font-style:normal;font-weight:700">${esc(p.name)}</i></div><em>${eur(pValue(p))}</em></li>`).join('')}</ul>`):''}
  ${tx.length?P('Bu sezonki hareketler',`net ${eur(sum(out)-sum(inn))}`,`${inn.length?`<p class="fmp-sec">Gelenler · ${eur(sum(inn))}</p><ul class="trc-tx">${inn.map(row).join('')}</ul>`:''}${out.length?`<p class="fmp-sec">Gidenler · ${eur(sum(out))}</p><ul class="trc-tx">${out.map(row).join('')}</ul>`:''}`):''}`;};
/* hangi sekmede kalındıysa: bekleyen teklif varken "Transfer" menüsü Görüşmeler'e değil Oyuncu ara'ya açılır, sayı sekmede yazar */
sd4Sekme=(old=>function(){const r=old.apply(this,arguments);try{const b=document.querySelector('.sd4-sek [data-tab=trc]'),n=b?tp8Bids().length+(G.m.neg?1:0):0;if(n&&!b.querySelector('em'))b.insertAdjacentHTML('beforeend',` <em>${n}</em>`);}catch(e){}return r;})(sd4Sekme);

/* ---------- Tüm transferler: süzgeçler ve özet tablolar kapalı başlar ---------- */
const TL8={f:0,o:0};TRLV.n=25;
viewTrl=(old=>function(){const h=old.apply(this,arguments);try{const d=document.createElement('div');d.innerHTML=h;const R=trlRows(+TRLV.y),
    fls=d.querySelector('.trl-fls'),so=d.querySelector('.trl-sort'),q=d.querySelector('#trlQ'),yan=d.querySelector('.trl-side'),n=['lg','cl','ty','pos','fr'].filter(k=>TRLV[k]!=='').length;
    const ust=document.createElement('div');ust.className='tp8-ust';q.before(ust);ust.append(q);ust.insertAdjacentHTML('beforeend',`<button class="btn tp8-fb" data-act="tl8Fil" aria-expanded="${!!TL8.f}">Filtrele${n?` <em>${n}</em>`:''}</button>`);
    if(!TL8.f){fls.remove();if(!n&&!TRLV.q)so.remove();}
    if(!R.length)yan.querySelectorAll('.trl-card').forEach((c,i)=>{if(i<3)c.remove();});
    yan.querySelectorAll('.trl-card').forEach(c=>{if(c.querySelector('p.muted')&&!c.querySelector('table,ol,.filt'))c.remove();});
    const s=document.createElement('details');s.className='tp8-oz';s.open=!!TL8.o;s.innerHTML='<summary>En pahalılar, ligler ve haber ayarı</summary>';yan.before(s);s.append(yan);
    const st=d.querySelector('.trl-strip');if(st)[...st.children].forEach((x,i)=>{if(i===3||i===4)x.remove();});
    return d.innerHTML;}catch(e){console.warn('v208 liste',e);return h;}})(viewTrl);
ACTX.tl8Fil=()=>{TL8.f=TL8.f?0:1;render();};
document.addEventListener('toggle',e=>{if(e.target&&e.target.classList&&e.target.classList.contains('tp8-oz'))TL8.o=e.target.open?1:0;},true);
