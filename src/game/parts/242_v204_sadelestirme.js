/* ================= v204: sadeleştirme — tek ilerleme düğmesi, sade üst çubuk, kişisel gelen kutusu, sekmeli menü, kısa sayfalar ================= */

/* ---------- 1) ilerleme: DEVAM tek düğmedir. Ana sayfadaki aynı işi yapan büyük düğme gizlenir (fmContTarget onu kullanır, silinmez);
   günleri tek tek geçen mesleklerde yerine "Maç gününe git" kalır. Telefonda üst çubuktaki kopyası gizlidir (style.css) ---------- */
const SD4_ILERI=new Set(['endDay','stDay','mgrAdv']);
function sd4Ana(){if(!G||TAB!=='hub'||!G.s||G.phase!=='season')return;const v=$('#view'),b=v&&v.querySelector('.cta[data-act]:not([data-act=closeModal])');if(!b||!SD4_ILERI.has(b.dataset.act)||!document.querySelector('#top .fm-cont'))return;
  const kap=b.closest('.day-ctas')||b;kap.classList.add('sd4-yok');if(v.querySelector('.sd4-mac'))return;const g=mdLeft();
  if(b.dataset.act!=='mgrAdv'&&akOn())kap.insertAdjacentHTML('afterend','<button class="btn sd4-mac" data-act="akGun">Yalnız bugünü bitir</button>');
  else if(altCubuk()&&b.dataset.act!=='mgrAdv'&&g>1)kap.insertAdjacentHTML('afterend',`<button class="btn sd4-mac" data-act="mdGo">Maç gününe git<small>${g} gün</small></button>`);}
/* DEVAM'ın altında ne yapacağı yazar */
function sd4Ne(){try{if(!G||!G.s)return '';if(G.phase!=='season')return G.phase==='off'?'Yeni sezon':'';const t=dayType(G.s.day);if(mdStopT(t))return t==='milli'?'Milli maç':t==='kupa'?'Kupa maçı':'Maç günü';
    return G.mode==='mgr'?'Maç gününe':akMi(1)?(isPl()&&trSceneOn(t)?'İdmana çık':'Sonraki olaya'):'Yarına';}catch(e){return '';}}

/* ---------- 2) menü: aynı işi yapan sayfalar tek satır, sayfanın üstünde sekme. navHam() ayrıntılı listeyi verir ---------- */
/* [satır adı, üyeler, sekme gösterme] — üyeler menü kimliğidir; tek üye görünüyorsa satır kendi adını taşır */
const SD4_M={
  Takım:[['Kadro',['kadro','trep','din','soz','plan']],['Taktik ve maç',['taktik','prep','mrep']],['Antrenman',['train','setp']],['Teknik ekip',['ekip']],['Altyapı',['acad','res']]],
  Transfer:[['Transfer',['trf','trc','loans','tlog']],['Gözlem ağı',['gzl']]],
  Rekabet:[['Lig',['league','fix','goal','cup'],1],['Avrupa',['avr']],['İstatistikler',['stats','rdr']],['Transferler',['tlog']],['Ödüller ve efsaneler',['awards','bdo','leg']]],
  Kulüp:[['Yönetim',['board','hist']],['Keşifler',['disc','w50','pr172o']],['Sağlık ekibi',['med','drt']]],
  Kariyer:[['Kariyerim',['career','lcg','sezon','zaman']],['Canlı sıralama',['lider']],['Menajer ve sponsorlar',['agent']],['Yaşam ve mağaza',['life','night']]]};
const SD4_AD={kadro:'Kadro',trep:'Rapor',din:'Dinamikler',soz:'Sözleşmeler',plan:'Planlayıcı',prep:'Maç hazırlığı',mrep:'Maç analizi',setp:'Duran toplar',acad:'Altyapı',res:'Rezerv takımlar',trc:'Görüşmeler',trf:'Oyuncu ara',loans:'Kiralıklar',tlog:'Tüm transferler',
  stats:'İstatistikler',rdr:'Rakip radarı',awards:'Ödüller',bdo:'Ballon d’Or',leg:'Efsaneler',board:'Yönetim',hist:'Kulüp tarihi',disc:'Keşiflerim',w50:'50 yıldız',pr172o:'Önerilerim',career:'Kariyerim',lcg:'Hedefler',sezon:'Sezon özetleri',zaman:'Zaman çizelgesi',life:'Yaşam ve mağaza',night:'Gece hayatı'};
/* içi boş sayfa menüde görünmez; içi dolunca kendiliğinden gelir */
const SD4_BOS={sezon:()=>!Object.keys(v165().sz||{}).length&&!Object.keys(G.ssum||{}).length,ssum:()=>true,mrep:()=>!(G.m&&G.m.an&&G.m.an.length),loans:()=>{const m=G.m||{};return !Object.keys(m.lout||{}).length&&!Object.keys(m.loans||{}).length;},
  awards:()=>!Object.keys(G.awards||{}).length,bdo:()=>!Object.keys(bdoAll()).length,nt:()=>!(G.m&&(G.m.nt||G.m.ntOff))};
const sd4Bos=id=>{try{return !!(SD4_BOS[id]&&SD4_BOS[id]());}catch(e){return false;}};
let SD4_HAM=0;
function navHam(){SD4_HAM++;try{return navCats();}finally{SD4_HAM--;}}
navCats=(old=>function(){const C=old.apply(this,arguments);if(SD4_HAM)return C;try{
    const tr=C.find(x=>x[0]==='Transfer'),rk=C.find(x=>x[0]==='Rekabet');let L=C;
    if(tr&&rk&&tr[1].length===1){rk[1].push(tr[1][0]);L=C.filter(x=>x!==tr);}   /* tek sayfalık "Transfer" başlığı açılmaz */
    return L.map(([ad,its])=>{const var_=its.filter(x=>!sd4Bos(x[0])||navOn0(x[2])),al=new Set(),out=[];
      for(const [gad,ids,sekmesiz] of SD4_M[ad]||[]){const U=ids.map(id=>var_.find(x=>x[0]===id)).filter(Boolean);if(!U.length)continue;U.forEach(x=>al.add(x));
        out.push(U.length===1&&!sekmesiz?[U[0][0],U[0][1],U[0][2]]:[U[0][0],gad,Object.assign({},U[0][2],{uy:U,sz:sekmesiz?1:0})]);}
      const kalan=var_.filter(x=>!al.has(x));
      /* mesleğin kendi sayfaları (ör. Gözlem masası) kategorinin başında kalır */
      return [ad,ad==='Kulüp'&&!its.some(x=>x[0]==='board')?[...kalan.filter(x=>x[0]==='club'),...kalan.filter(x=>x[0]!=='club'),...out]:ad==='Kulüp'&&kalan.some(x=>x[0]==='bsk')?[...kalan.filter(x=>x[0]==='bsk'),...out,...kalan.filter(x=>x[0]!=='bsk')]:[...out,...kalan]];}).filter(c=>c[1].length);
  }catch(e){console.warn('v204 menü',e);return C;}})(navCats);
/* birleşik satır, üyelerinden biri açıkken seçili görünür */
const navOn0=navOn;
navOn=function(a){if(a&&a.uy)return (a.sz&&TAB===a.tab)||a.uy.some(x=>navOn0(x[2]));return navOn0(a);};
/* sayfanın üstündeki sekmeler */
function sd4Sekme(){if(!G||!G.s||G.phase==='tryout')return;const v=$('#view');if(!v||v.querySelector('.sd4-sek'))return;
  const eski=TAB==='squad'&&G.mode==='mgr'?v.querySelector('.filt [data-act=ktab]'):null;if(eski)eski.closest('.filt').classList.add('sd4-yok');
  let U=null;for(const [,its] of navCats())for(const [,,a] of its)if(a.uy&&!a.sz&&a.uy.some(x=>navOn0(x[2])))U=a.uy;if(!U||U.length<2)return;
  const n=document.createElement('nav');n.className='filt sd4-sek';n.setAttribute('aria-label','Bölümün sayfaları');
  n.innerHTML=U.map(([id,l,a])=>`<button class="chip" ${kmaGo(a)} aria-pressed="${navOn0(a)}">${esc(SD4_AD[id]||l)}${id==='din'&&G.m&&G.m.talks&&G.m.talks.length?` <em>${G.m.talks.length}</em>`:''}</button>`).join('');
  v.prepend(n);const s=n.querySelector('[aria-pressed=true]');if(s)n.scrollLeft=Math.max(0,s.offsetLeft-n.clientWidth/2+s.offsetWidth/2);}

/* ---------- 3) gelen kutusu: yalnız seninle ya da kulübünle ilgili olanlar; genel haber doğrudan gazeteye gider ---------- */
const SD4_KISI=/sezon özeti hazır|Maaşlar yatmadı|sponsor|Bağış sözü|Canlı yayın tartışması|Başkanın sevinci|Hoca tartışması|Menajer|hakkında iddialar|Transfer kaçtı|Kulis:|Tefeci|Düğünde|Gece hayatı|^Hakem /i;
function sd4Genel(t,title,body,x){if(t!=='gundem'||!G||!G.s||(x&&(x.offer||x.ev||x.pr)))return false;
  if(x&&x.totw){const L=x.totw.L.flat();return isPl()?!L.some(p=>p.me):!(G.mode==='mgr'&&L.some(p=>p.c===G.club));}
  const m=String(title||'')+' '+String(body||'');if(SD4_KISI.test(title))return false;
  const ad=[PN(),!isRef()&&G.club&&CLUBS[G.club]&&CLUBS[G.club].name].filter(s=>s&&String(s).length>2);return !ad.some(s=>m.includes(s));}
msg=(old=>function(t,title,body,extra){let g=false;try{g=sd4Genel(t,title,body,extra);}catch(e){}if(!g)return old.apply(this,arguments);
  if(extra&&extra.totw){G.twL=extra.totw;}
  feedAdd({src:'Spor Gündemi',h:'@sporgundemi',cat:/transfer|kiralık/i.test(title)?'tr':'gen',txt:`${title}. ${String(body||'').replace(/<[^>]+>/g,'')}`.slice(0,280)});})(msg);
/* haftanın 11'i dizilişiyle gazetede */
gzKrallik=(old=>function(){let h=old.apply(this,arguments);try{const T=G.twL;if(T&&G.s&&T.y===G.s.year&&GZ_OFF===0)h+=`<aside class="gz-kutu sd4-11"><h4>${T.w}. haftanın 11’i</h4>${twPitchHTML(T)}</aside>`;}catch(e){}return h;})(gzKrallik);
ACTX.sd4Kutu=()=>openModal(`<h3>Gelen kutusu</h3><div class="sd4-ls"><button class="btn" data-act="sd4K" data-k="readAll">Tümünü okundu say</button><button class="btn" data-act="sd4K" data-k="inbClean">Okunmuş mesajları sil</button><button class="btn" data-act="sd4K" data-k="inbEdit">Seçerek sil</button><button class="btn" data-act="inbSet">Bildirim ayarları</button></div><button class="btn ghost" data-act="closeModal" style="width:100%;margin-top:8px">Kapat</button>`);
ACTX.sd4K=el=>{const k=el.dataset.k;closeModal();if(k==='readAll'){G.inbox.forEach(m=>{m.read=true;});save();render();}else ACTX[k](el);};

/* ---------- 4) uzun sayfalar: önce özet, gerisi dokununca ---------- */
const SD4_AC={};
function sd4Kes(ul,n,k,ad){if(!ul||ul.children.length<=n+2||SD4_AC[k])return;[...ul.children].forEach((x,i)=>{if(i>=n)x.classList.add('sd4-yok');});
  ul.insertAdjacentHTML('afterend',`<button class="btn ghost sd4-tum" data-act="sd4Tum" data-k="${k}">${ad} (${ul.children.length})</button>`);}
ACTX.sd4Tum=el=>{SD4_AC[el.dataset.k]=1;const ul=el.previousElementSibling;if(ul)for(const x of ul.children)x.classList.remove('sd4-yok');el.remove();};
/* krampon rafı: kapalı kartta resim, ad, güçlü yan ve fiyat; dokununca ayrıntı */
let SD4_KR=null;
function sd4Kr(){const ul=$('#view .kr-l');if(!ul)return;const S=krStat();ul.classList.add('sd4-raf');
  for(const li of ul.children){const b=li.querySelector('.kr-rnk [data-k]')||li.querySelector('[data-k]'),k=b&&b.dataset.k;if(!k)continue;li.dataset.act='sd4KrAc';li.dataset.k=k;li.classList.toggle('acik',SD4_KR===k);
    const p=li.querySelector('.si p');if(p&&S[k])p.insertAdjacentHTML('beforebegin',`<span class="sd4-guc">${esc(S[k])}</span>`);}}
function krStat(){const o={};for(const k in KR_E){const E=KR_E[k],L=Object.keys(KR_AD).map(x=>[KR_AD[x],E[x]||0]).sort((a,b)=>b[1]-a[1]).slice(0,2);o[k]=L.map(x=>`${x[0]} ${x[1]}`).join(' · ');}return o;}
ACTX.sd4KrAc=el=>{const k=el.dataset.k;SD4_KR=SD4_KR===k?null:k;for(const li of el.parentElement.children)li.classList.toggle('acik',li.dataset.k===SD4_KR);};
/* Avrupa: telefonda bölüm bölüm */
let SD4_EU='lig';
euViewHTML=(old=>function(){const h=old.apply(this,arguments);if(navWide())return h;try{const t=document.createElement('template');t.innerHTML=h;const R=t.content,g=R.querySelector('.eu-grid');if(!g||g.children.length<2)return h;
    const [mac,...yan]=[...g.children[1].children],B={lig:[g.children[0]],mac:[mac],eleme:[],bilgi:yan};let son=0;
    for(const x of [...R.children]){if(x===g){son=1;continue;}if(!son)continue;if(/Eleme turları/.test((x.querySelector('.sub-h')||{}).textContent||''))B.eleme.push(x);else B.bilgi.push(x);}
    if(!B[SD4_EU])SD4_EU='lig';const s=document.createElement('div');s.className='filt sd4-eu';s.innerHTML=[['lig','Puan durumu'],['mac','Maçlar'],['eleme','Eleme turları'],['bilgi','Kurallar ve ödüller']].map(([k,l])=>`<button class="chip" data-act="sd4Eu" data-k="${k}" aria-pressed="${SD4_EU===k}">${l}</button>`).join('');
    g.before(s);for(const k in B)for(const x of B[k]){if(k!==SD4_EU)x.classList.add('sd4-yok');g.parentNode.insertBefore(x,null);}g.remove();
    const d=document.createElement('div');d.append(R);return d.innerHTML;}catch(e){console.warn('v204 avrupa',e);return h;}})(euViewHTML);
ACTX.sd4Eu=el=>{SD4_EU=el.dataset.k;render();};
/* menajer rehberi: önce seninle ilgilenebilecek olanlar */
AGV.uy=1;
agListRows=(old=>function(){if(!isPl()||!G.s||!AGV.uy||AGV.q.trim()||AGV.nat)return old.apply(this,arguments);
  const A=agWorld(),bak=A.list,me=agMeScore(),mid=(agMine()||{}).id;try{const L=bak.filter(a=>a.rep<=me+22||a.id===mid).sort((x,y)=>y.rep-x.rep).slice(0,12);if(L.length<3)return old.apply(this,arguments);A.list=L;
    return `<p class="muted sd4-agn">Bu sıralar seninle ilgilenebilecek menajerler. Şöhretin arttıkça daha büyükleri gelir.</p>${old.apply(this,arguments)}<button class="btn ghost sd4-tum" data-act="sd4Ag">Bütün menajerler (${bak.length})</button>`;}finally{A.list=bak;}})(agListRows);
ACTX.sd4Ag=()=>{AGV.uy=0;const b=$('#agList');if(b)b.innerHTML=agListRows();};
/* sezon özeti: kart + en iyi goller + sezonun oyuncusu tek sayfada ("Sezon özeti" ile "Sezon özetleri" birleşti) */
V165_V.sezon=(old=>function(){const V=v165(),ys=Object.keys(V.sz||{}).map(Number).sort((a,b)=>b-a);if(!ys.length)return Object.keys(G.ssum||{}).length?viewSsum():old.apply(this,arguments);
  const h=old.apply(this,arguments);try{const y=seasonLabel(V165SZ!=null&&V.sz[V165SZ]?V165SZ:ys[0]);if(!Object.values(G.ssum||{}).some(x=>x.y===y))return h;SSY=y;const s=viewSsum(),i=s.indexOf('<div class="ss-grid">'),j=h.lastIndexOf('<section class="panel">');
    return i<0?h:j<0?h+s.slice(i):h.slice(0,j)+s.slice(i)+h.slice(j);}catch(e){return h;}})(V165_V.sezon);
ACTX.ssOpen=el=>{const y=el.dataset.y||null;SSY=y;const n=y&&Object.keys(v165().sz||{}).map(Number).find(k=>seasonLabel(k)===y);if(n!=null&&n!=='')V165SZ=n;TAB=y&&n==null?'ssum':'sezon';render();window.scrollTo(0,0);};
function sd4Kisa(){const v=$('#view');if(!v)return;
  if(TAB==='life')sd4Kr();
  if(TAB==='leg')sd4Kes(v.querySelector('.leg-grid'),navWide()?18:8,'leg','Bütün efsaneler');
  if(TAB==='career'){const c=v.querySelector('.v5cr');if(c)c.remove();const t=v.querySelector('.tline');if(t&&t.children.length>7)sd4Kes(t,5,'tline','Bütün anlar');}}

render=(old=>function(){const r=old.apply(this,arguments);try{if(G&&G.s&&!$('#tabs').hidden){{const m=document.querySelector('#top .md-go');if(m)m.classList.toggle('sd4-ayni',G.mode==='mgr');}/* yöneticide DEVAM zaten maç gününe gider */sd4Ana();sd4Sekme();sd4Kisa();}}catch(e){console.warn('v204',e);}return r;})(render);
/* eski kayıtlarda birikmiş genel haberler okundu sayılır (silinmez) */
render=(old=>function(){try{if(G&&G.s&&Array.isArray(G.inbox)&&!G.sd4g){G.sd4g=1;for(const m of G.inbox)if(!m.read&&sd4Genel(m.t,m.title,m.body,m))m.read=true;}}catch(e){}return old.apply(this,arguments);})(render);
