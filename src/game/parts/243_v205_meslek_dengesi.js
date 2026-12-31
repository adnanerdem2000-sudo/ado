/* ================= v205: mesleklerde hata ve denge — sezon ortası terfi, şampiyonluk kaydı, yükselme hızı, sezon cezası, yaş sınırı ================= */
/* ---------- teklif tavanı: en çok, bugüne kadar çalıştığın en üst düzeyin bir üstü (026 ve 027'deki teklif listeleri kullanır) ---------- */
function tirTavan(){if(!G||!(G.history||[]).length)return 9;let en=0;const e=l=>{const L=LEAGUES[l];if(L)en=Math.max(en,L.tier||0);};
  for(const h of G.history)e(LEAGUES[h.league]?h.league:(CLUBS[h.club]||{}).league);e((CLUBS[G.club]||{}).league);return clamp(en+1,4,9);}

/* ---------- personelin sezon puanı: sayaçlar her yeni sözleşmede de sıfırlanır; puan, iş sayısına değil isabete bağlıdır ----------
   Eskiden kulüp değiştirince sayaçlar kalıyor, puan her yıl katlanıp kendiliğinden terfi getiriyordu. Terfi eşiği 26 + kademe × 8. */
const ST_AD={yrd:'Yardımcı antrenör',scout:'Gözlemci',dr:'Doktor'};
function stSifir(j){j.pts=0;j.wk={};for(const k of ['correct','wrong','reinj','healed','hits','repsN','rqOk','rqN'])j[k]=0;}
function stPuan(j){const r=G.s.results||[],n=Math.max(1,r.length);
  if(G.staff==='yrd'){let is=0,g=0;for(const w of Object.values(j.wk||{}))is+=(w.trOk?1:0)+(w.anOk?1:0);
    for(const rd of r){const x=rd&&rd.find(y=>y[0]===G.club||y[1]===G.club);if(x&&(x[0]===G.club?x[2]>x[3]:x[3]>x[2]))g++;}
    return ((clamp(is/(2*n),0,1)-0.25)*80+g/n*12+(j.tr-55)*0.2)*(UP('yr_kurs')?1.15:1);}
  if(G.staff==='scout'){/* kabul edilen rapor ve talep + önerilen oyuncunun kulübe göre potansiyeli + rapor sapması; şansa da bağlı olan ret az eksiltir */
    const yl=seasonLabel(G.s.year),h=j.hits||0,q=j.rqOk||0,red=Math.max(0,(j.repsN||0)-h),me=myClub().str,A=(j.rq||[]).filter(x=>x.y===yl&&x.st==='tamam'&&x.real!=null),sp=A.length?A.reduce((a,x)=>a+Math.abs(x.real-x.est),0)/A.length:null;
    const K=[...(j.reps||[]).filter(x=>x.y===yl&&x.ok).map(x=>x.pot),...A.map(x=>{const p=pByKey(x.k);return p?potOf(p):null;})].filter(x=>x>0),kal=K.length?clamp((K.reduce((a,x)=>a+x,0)/K.length-me-2)*1.5,-12,18):0;
    return Math.min(h,5)*5+Math.min(q,3)*6-red*1.5+kal+(sp==null?0:sp<=2?8:sp<=4?3:-5);}
  const iyi=(j.correct||0)+(j.healed||0),t=iyi+(j.wrong||0)+(j.reinj||0);return t?clamp((iyi/t-0.6)*125,-20,50)*Math.min(1,t/12):0;}
/* itibar kademeyle sınırlı: amatör ligde bir sezonda 100 olmasın (eski kayıtta ulaşılmış itibar korunur) */
const ST_IT=[42,58,74,88,100];
function stItibar(){if(!isStaff()||isRef()||!G.job)return;const j=G.job;if(j.itT==null)j.itT=Math.round(j.rep||0);const en=Math.max(ST_IT[clamp(j.lvl|0,0,4)],j.itT);if(j.rep>en)j.rep=en;}
nextDay=(old=>function(){const r=old.apply(this,arguments);try{stItibar();}catch(e){}return r;})(nextDay);
staffSeasonEnd=(old=>function(){const r=old.apply(this,arguments);try{stItibar();}catch(e){}return r;})(staffSeasonEnd);
stGoals=(old=>function(){const L=old.apply(this,arguments);try{if(!isRef()&&G.job){const en=Math.max(ST_IT[clamp(G.job.lvl|0,0,4)],G.job.itT||0);for(const g of L)if(g[0]==='İtibar'&&g[2]>en)g[2]=en;}}catch(e){}return L;})(stGoals);

/* ---------- geçici hocalıktan kalıcı teknik direktörlüğe: sezon kaldığı yerden sürer (eskiden takvim yeni sezona atlıyordu) ---------- */
function hcOrta(id){if(G.phase!=='season')return staffHC(id);
  const once=oySezon(),y=G.s.year,ns=newSeason;newSeason=function(){};try{staffHC(id);}finally{newSeason=ns;}
  G.m.since=y;G.m.bas={y,c:id,g:once};if(G.job){G.job.int=null;G.job.intOff=null;}
  const m0=(G.inbox||[]).find(x=>/ ile anlaştın$/.test(x.title||''));if(m0)m0.body+=' Sezon kaldığı yerden sürüyor.';
  save();render();}
/* bu sezonun önceki bölümü yardımcılık kaydındadır; teknik direktör kaydına yalnız kendi maçları yazılır */
function hcDus(h){const B=G.m&&G.m.bas;if(!B||!h||!h.gb||h.pos!=='TD'||h.v205||h.club!==B.c||h.year!==seasonLabel(B.y))return;h.v205=1;h.gb=h.gb.map((v,i)=>Math.max(0,v-B.g[i]));h.apps=h.gb[0]+h.gb[1]+h.gb[2];h.goals=h.gb[3];h.assists=h.gb[4];}
mgrSeasonEnd=(old=>function(){const n=G.history.length,r=old.apply(this,arguments);try{for(const h of G.history.slice(n))hcDus(h);}catch(e){}return r;})(mgrSeasonEnd);
mgrSacked=(old=>function(){const n=G.history.length,r=old.apply(this,arguments);try{for(const h of G.history.slice(n))hcDus(h);}catch(e){}return r;})(mgrSacked);

/* ---------- hakem: dördüncü ağır ihlal doğrudan men değil, sezon cezası; tahkime itiraz hakkı ---------- */
const refTerfi=()=>[5,4,3,3][clamp((G.job&&G.job.lvl)|0,0,3)];/* bir üst klasmana çıkan hakem sayısı */
function mhkSezon(M,mt,why){const kal=Math.max(0,NR()-(G.s.results||[]).length);M.sz=1;M.marks=2;M.susp=Math.max(6,kal);const j=refJob(),L=j.rlog||[],ort=L.length?L.reduce((a,x)=>a+(x.rt||0),0)/L.length:7;
  msg('board','MHK: sezon cezası',`${mt} maçındaki yönetimin (${why}) sicilindeki dördüncü ağır ihlal oldu. Merkez Hakem Kurulu ${M.susp} maç görev vermeme kararı aldı. Ceza bitince sicilin 2/4’ten sürer; sicilin yeniden dolarsa hakemlikten men edilirsin.`);
  v155Push({g:'ref',k:'ref_tahkim',key:'t'+G.s.year+'-'+G.s.day,p:clamp(0.15+(ort-7)*0.25,0.1,0.6),t:'Sezon cezasına itiraz',b:`<p>MHK sana ${M.susp} maç görev vermeyecek. Kararı Tahkim Kuruluna taşıyabilirsin; kurul, not ortalamana (${dec(ort,2)}) ve raporlarına bakar.</p>`,
    o:[['itiraz','Tahkime başvur','Kabul edilirse ceza 3 maça iner · reddedilirse MHK puanın 2 düşer'],['kabul','Cezayı kabul et','Sicilin ve puanın değişmez']]});}
V155_DEC.ref_tahkim=(ev,k)=>{const M=mhkOf();if(k!=='itiraz')return 'Ceza kabul edildi';if(Math.random()<ev.p){M.susp=Math.min(M.susp,3);msg('board','Tahkim: ceza indirildi',`Tahkim Kurulu cezanı ağır buldu ve ${M.susp} maça indirdi.`);return 'İtiraz kabul edildi · ceza 3 maç';}
  pr172Add(-2,'Tahkim başvurusu reddedildi');msg('board','Tahkim: itiraz reddedildi','Tahkim Kurulu MHK kararını yerinde buldu; ceza değişmedi.');return 'İtiraz reddedildi · MHK −2';};
/* sicil tümüyle temizlenince sezon cezası da silinir */
staffSeasonEnd=(old=>function(){const r=old.apply(this,arguments);try{if(isRef()){const M=mhkOf();if(!M.marks&&M.sz)M.sz=0;}}catch(e){}return r;})(staffSeasonEnd);

/* ---------- yaş sınırı: teknik direktör, sportif direktör, başkan 72 (eskiden de vardı ama teklif gelmeye devam ediyordu); personel 70; hakem 55 ---------- */
const YAS_S={yrd:70,scout:70,dr:70,ref:55};
function yasDoldu(k){if(!G||!G.p||isPl())return false;return G.p.age+1>=(YAS_S[k||soz72CurProf()]||72);}
const yasNot=()=>`<section class="panel"><p class="sub-h"><span>Yaş sınırı</span><span>${G.p.age} yaşında</span></p><p class="muted" style="margin:0">${isRef()?`Hakemlikte yaş sınırı ${YAS_S.ref}. Görevini bırakıp aynı karakterle başka bir mesleğe geçebilirsin.`:'Bu görevin yaş sınırına geldin. Kariyerini emeklilikle tamamlayabilirsin; kupaların ve geçmişin arşivde kalır.'}</p></section>`;

/* ---------- eski kayıtlar: yazılmamış lig şampiyonlukları eklenir, yöneticilerin "(TD)" etiketi düzeltilir (bir kez) ---------- */
function v205Onar(){if(!G||!G.s||G.v205)return;G.v205=1;const T=G.trophies=G.trophies||[],H=G.history||[];
  for(const h of H){if(h.pos==='TD'&&h.rl)for(const t of T)if(t.year===h.year&&t.club===h.club&&/Şampiyonluğu \(TD\)$/.test(t.name))t.name=t.name.replace('(TD)',h.rl===1?'(Sportif direktör)':'(Başkan)');
    const ad=ST_AD[h.sf||(!(G.mesl||[]).length&&G.mode==='staff'?G.staff:'')];if(h.pos!=='ST'||!ad||!LEAGUES[h.league])continue;
    if((G.cpChamps||[]).some(c=>c.y===h.year&&c.lid===h.league&&c.id===h.club)&&!T.some(t=>t.year===h.year&&t.club===h.club&&/Şampiyonluğu/.test(t.name)))T.push({year:h.year,name:`${LEAGUES[h.league].short} Şampiyonluğu (${ad})`,club:h.club});}}
render=(old=>function(){try{v205Onar();}catch(e){console.warn('v205',e);}return old.apply(this,arguments);})(render);
