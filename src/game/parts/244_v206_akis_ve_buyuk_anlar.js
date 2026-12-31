/* ================= v206: akış ve büyük anlar — DEVAM sonraki olaya gider, haftalık masa, büyük an sahneleri, 16 yaş başlangıcı ================= */

/* ---------- 1) DEVAM: olaysız günleri tek dokunuşta geçer. Durduğu yerler: maç, kupa, milli maç, hazırlık maçı, oynanan idman, karar penceresi,
   kişisel olay, transfer teklifi, sakatlık, milli davet, bekleyen hasta, transferin son günü. Ayarlar'dan "gün gün" seçilirse eskisi gibi bir gün ilerler. ---------- */
let AK_TEK=0,AK_OZ=null;
function akOn(){try{return setsGet().adim!=='gun';}catch(e){return true;}}
/* bak=1: yalnız düğme yazısı için, açık pencereye bakmadan */
function akMi(bak){try{return !!(akOn()&&G&&G.s&&G.phase==='season'&&!isRole()&&(isPl()||isStaff())&&!MD_RUN&&!AK_TEK&&!HOL5.on&&!(G.mp&&G.mp.on)&&(bak||$('#modal').hidden)&&!(typeof FX!=='undefined'&&FX));}catch(e){return false;}}
function akDurak(t){if(t==='kupa'&&isRef()){try{return !!(pr172CupAsg(G.s.day)&&!(mhkOf().susp>0));}catch(e){return false;}}return t==='mac'||t==='kupa'||t==='milli'||t==='hzm';}
function akMesajMi(m){return !!((m.ev&&!m.ev.done)||(m.offer&&m.offer.status==='open')||(isPl()&&m.t==='injury')||m.t==='nat'||(isStaff()&&/^(Sağlık kontrolü bekleniyor|Yeni gözlem görevi)/.test(m.title)));}
function akIlerle(){const kisi=isPl(),d0=G.s.day,ts=today(),a0=kisi?Object.assign({},G.p.a):null,eski=new Set(G.inbox.map(m=>m.id)),int0=!!(G.job&&G.job.intOff),yol0=!!(G.job&&G.job.trip);let n=0,dur=null;
  if(kisi&&trSceneOn(dayType(d0))){AK_OZ=null;return finishDay();}
  while(n<60&&G.phase==='season'){const t=dayType(G.s.day);if(n&&(akDurak(t)||(kisi&&trSceneOn(t))))break;
    const g0=G.s.day;if(kisi){autoPlan();if(DT[t].team&&!G.p.injury)teamSession(t);nextDay();}else if(t==='kupa'&&isRef()){try{v170RefCup();}catch(e){nextDay();}}else{staffDay();nextDay();}
    n++;if(G.phase!=='season'||!$('#modal').hidden||G.s.day===g0)break;
    if(v155().q.length)break;if(isStaff()&&G.staff==='dr'&&drWaiting().length)break;
    dur=G.inbox.find(m=>!eski.has(m.id)&&akMesajMi(m));if(dur)break;
    if(G.job&&((G.job.intOff&&!int0)||(yol0&&!G.job.trip)))break;try{if(ddToday())break;}catch(e){}}
  const yeni=G.inbox.filter(m=>!eski.has(m.id));
  AK_OZ=n>1?{n,y:G.s.year,d:G.s.day,a:fmtDate(ts,true),b:fmtDate(today(),true),kz:kisi?Object.keys(ATTR).map(k=>[ATTR[k],G.p.a[k]-a0[k]]).filter(x=>x[1]>=0.05).sort((x,y)=>y[1]-x[1]).slice(0,3):[],m:yeni.filter(m=>m!==dur&&m.t!=='report').slice(0,3).map(m=>({id:m.id,t:m.title}))}:null;
  save();render();window.scrollTo(0,0);
  if(!$('#modal').hidden||G.phase!=='season')return;if(v155Gate())return;if(dur)akPencere(dur);}
/* kişisel olay ve teklif: gelen kutusunda beklemek yerine karşına çıkar */
function akPencere(m){const E=m.ev&&EVENTS[m.ev.id],kutu=!E||/^ag_/.test(m.ev.id);
  openModal(`<section class="ak-p t-${esc(m.t)}"><span class="kicker">${esc(m.offer?'Transfer teklifi':m.t==='injury'?'Sağlık':m.t==='nat'?'Milli takım':'Bugün')} · ${fmtDate(today(),true)}</span><h3>${esc(m.title)}</h3><p>${esc(String(m.body||'').replace(/<[^>]+>/g,''))}</p>
   <div class="v155-opts">${kutu?(m.offer||m.ev?`<button class="cta v155-o" data-act="akKutu" data-id="${m.id}"><b>${m.offer?'Teklifi incele':'Aç'}</b></button><button class="btn v155-o" data-act="closeModal"><b>Sonra bakarım</b></button>`:`<button class="cta v155-o" data-act="closeModal"><b>Tamam</b></button>`)
     :E.o.map((o,i)=>`<button class="${i?'btn':'cta'} v155-o" data-act="akOlay" data-id="${m.id}" data-i="${i}"><b>${esc(o[0])}</b></button>`).join('')}</div></section>`);if(!m.offer&&!m.ev)m.read=true;}
ACTX.akOlay=el=>{const id=el.dataset.id,i=+el.dataset.i;closeModal();resolveEvent(id,i);};
ACTX.akKutu=el=>{closeModal();INSEL=el.dataset.id;TAB='inbox';render();window.scrollTo(0,0);};
ACTX.endDay=()=>akMi()?akIlerle():finishDay();
ACTX.stDay=()=>{if(akMi())return akIlerle();staffDay();nextDay();save();render();window.scrollTo(0,0);};
ACTX.akGun=()=>{AK_TEK=1;AK_OZ=null;try{if(isPl())finishDay();else ACTX.stDay();}finally{AK_TEK=0;}};
V155_GATE.add('akGun');try{MP_ADV.add('akGun');}catch(e){}
/* "Bu arada": atlanan günlerin özeti */
viewHub=(old=>function(){const h=old.apply(this,arguments);try{const O=AK_OZ;if(!O||!G||!G.s||G.phase!=='season'||O.y!==G.s.year||O.d!==G.s.day)return h;
    return `<section class="panel ak-oz"><p class="sub-h"><span>${O.n} gün geçti</span><span>${esc(O.a)} – ${esc(O.b)}</span></p>${O.kz.length?`<p class="ak-kz">${O.kz.map(([k,v])=>`<b>${esc(k)} +${dec(v,1)}</b>`).join('')}</p>`:''}${O.m.length?`<ul>${O.m.map(m=>`<li><button data-act="akKutu" data-id="${m.id}">${esc(m.t)}</button></li>`).join('')}</ul>`:O.kz.length?'':'<p class="muted" style="margin:0">Sakin günlerdi; önemli bir gelişme olmadı.</p>'}</section>`+h;}catch(e){return h;}})(viewHub);
openSettings=(old=>function(){const r=old.apply(this,arguments);try{const mc=$('#modalCard');if(!mc||mc.querySelector('.ak-set'))return r;const g=akOn()?'olay':'gun',x=mc.querySelector('.wgp-set');
    const h=`<div class="wgp-set ak-set"><span class="field-label">DEVAM düğmesi</span><div class="chips">${[['olay','Sonraki olaya git'],['gun','Gün gün ilerle']].map(([k,l])=>`<button class="chip" data-act="akAyar" data-v="${k}" aria-pressed="${g===k}">${l}</button>`).join('')}</div></div>`;
    if(x)x.insertAdjacentHTML('beforebegin',h);else mc.insertAdjacentHTML('beforeend',h);}catch(e){}return r;})(openSettings);
ACTX.akAyar=el=>{const s=setsGet();s.adim=el.dataset.v;setsPut(s);document.querySelectorAll('[data-act=akAyar]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===s.adim)));AK_OZ=null;try{render();}catch(e){}};

/* ---------- 2) haftalık masa (başkan, sportif direktör): kararlar tek tek araya girmez, haftada bir ve maçtan önce aynı masada toplanır.
   Seçim ve genel kurul işleri, hocanın ayrılması gibi acil kararlar beklemez. ---------- */
function akKarar(){const q=v155().q;if(!q.length)return false;if(!isRole()||!akOn())return true;return q.length>=4||q.some(x=>x.acil||x.info||x.g==='el')||wdOf(today())===5;}
mgrAdvance=(old=>function(){const r=old.apply(this,arguments);try{if(isRole()&&akOn()&&G.phase==='season'&&$('#modal').hidden&&v155().q.length&&akKarar())v155Gate();}catch(e){}return r;})(mgrAdvance);
let MASA_R=[];
const masaL=()=>v155().q.filter(x=>!x.info);
function masaMi(){return isRole()&&akOn()&&G.phase==='season'&&(masaL().length>1||(MASA_R.length&&masaL().length));}
function masaAc(){const L=masaL();openModal(`<section class="masa"><span class="kicker">${isBsk()?'Başkanlık masası':'Sportif direktör masası'} · ${fmtDate(today(),true)}</span><h3>${MASA_R.length?`${L.length} karar kaldı`:`Bu hafta ${L.length} karar`}</h3>
   ${MASA_R.length?`<ul class="masa-r">${MASA_R.map(x=>`<li><b>${esc(x[0])}</b><small>${esc(x[1])}</small></li>`).join('')}</ul>`:''}
   ${L.map((ev,i)=>`<details class="masa-i" name="masa"${i?'':' open'}><summary>${esc(ev.t)}</summary><div class="v155-b">${ev.b}</div>${ev.x||''}<div class="v155-opts">${(ev.o||[['ok','Tamam']]).map((x,j)=>`<button class="${i||j?'btn':'cta'} v155-o" data-act="masaKarar" data-id="${ev.id}" data-k="${esc(x[0])}"${x[3]?' data-auto="1"':''}><b>${esc(x[1])}</b>${x[2]?`<small>${esc(x[2])}</small>`:''}</button>`).join('')}</div></details>`).join('')}
   <p class="muted v155-note">Masadaki kararlar verilmeden gün ilerlemez.</p></section>`);}
v155Show=(old=>function(ev){if(ev&&!ev.info&&!ev.det&&masaMi())return masaAc();return old.apply(this,arguments);})(v155Show);
ACTX.masaKarar=el=>{const V=v155(),i=V.q.findIndex(x=>String(x.id)===el.dataset.id);if(i<0){closeModal();return render();}const ev=V.q[i],sec=(ev.o||[]).find(x=>String(x[0])===el.dataset.k);V.q.splice(i,1);V.q.unshift(ev);
  MASA_R.push([ev.t,sec?sec[1]:'Tamam']);ACTX.v155Dec(el);if(!masaL().length){MASA_R=[];return;}if($('#modal').hidden)masaAc();};
/* masadan çıkılırsa (başka pencere açıldı, gün değişti) yanıt listesi yeni masaya taşınmaz */
nextDay=(old=>function(){MASA_R=[];return old.apply(this,arguments);})(nextDay);

/* ---------- 3) büyük anlar: kariyerin dönüm noktaları tam ekran sahneyle gelir. Durum farkından bulunur (G.an), sıraya girer (G.anQ), ekran boşalınca gösterilir ---------- */
const AN_KUPA='<svg viewBox="0 0 120 130" aria-hidden="true"><defs><linearGradient id="anK" x1="0" x2="1"><stop offset="0" stop-color="#a8741a"/><stop offset=".35" stop-color="#ffe9a3"/><stop offset=".6" stop-color="#e8b93c"/><stop offset="1" stop-color="#8c5a10"/></linearGradient></defs><path d="M34 22H12c0 26 10 40 28 42M86 22h22c0 26-10 40-28 42" fill="none" stroke="url(#anK)" stroke-width="7"/><path d="M30 10h60c0 40-8 66-30 72C38 76 30 50 30 10z" fill="url(#anK)"/><path d="M53 80h14l3 18H50z" fill="url(#anK)"/><path d="M38 98h44l4 20H34z" fill="#2a2118"/><path d="M44 104h32v8H44z" fill="url(#anK)"/><path d="M42 18c0 26 4 42 11 52" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round"/></svg>';
const AN_GOL=[50,100,150,200,250,300,400,500,600,700,800],AN_MAC=[100,200,300,400,500,600,700,800];
function anEkle(tip,x){try{if(!G||isRef()&&/imza|cikis|dusme|sampiyon|kupa/.test(tip))return;G.anQ=G.anQ||[];G.anQ.push(Object.assign({tip,c:G.club,y:G.s.year},x||{}));if(G.anQ.length>6)G.anQ.shift();}catch(e){}}
function anOz(){const T=G.totals||{};return {t:(G.trophies||[]).length,c:G.phase==='season'||(G.history||[]).length?G.club:null,g:T.goals||0,m:T.apps||0};}
function anTara(){if(!G||!G.s||HOL5.on||G.phase==='retired')return;
  if(!G.an){G.an=anOz();G.an.ilk=(G.history||[]).length||(G.s.results||[]).length?1:0;return;}const A=G.an,N=anOz(),yeni=(G.trophies||[]).slice(A.t);
  for(const t of yeni){const n=String(t.name||''),x={c:t.club||G.club,ad:n};
    if(/Şampiyonluğu/.test(n)&&!/Dünya|Avrupa/.test(n)){try{const r=table().find(v=>v.id===G.club);if(r&&r.o)x.r=[r.p,r.g,r.b,r.m,r.a,r.y];const h=isPl()&&(G.history||[])[G.history.length-1];if(h&&h.apps)x.h=[h.apps,h.goals||0,h.assists||0];}catch(e){}x.l=G.s.league;anEkle('sampiyon',x);}
    else if(/^Terfi: |FIFA kokartı/.test(n))anEkle('terfi',x);else if(/yükselme$|^Ayın |terfi$|Ballon|Kopa|Cruyff/.test(n))continue;else if(isPl()&&/Kral|Yılın|Altın Top/.test(n))anEkle('odul',x);else if(/Kupa|Lig|Şampiyon|Dünya|Avrupa|Cup/.test(n))anEkle('kupa',x);}
  A.t=N.t;
  if(G.phase==='season'){if(A.c!==G.club&&CLUBS[G.club]){const ilk=A.c==null;A.c=G.club;if(!isBsk())anEkle('imza',{c:G.club,ilk:ilk?1:0,kira:G.loan?1:0});}
    if(!A.ilk&&TAB==='hub'&&dayType(G.s.day)==='mac'){const s=isPl()&&G.s.squad&&G.s.squad.r===G.s.week?G.s.squad.role:'';if(!isPl()||s==='start'||s==='sub'){A.ilk=1;anEkle('ilkmac',{s});}}}
  if(isPl()){if(!A.g&&N.g>0)anEkle('ilkgol');for(const k of AN_GOL)if(A.g<k&&N.g>=k)anEkle('donum',{n:k,b:'gol'});for(const k of AN_MAC)if(A.m<k&&N.m>=k)anEkle('donum',{n:k,b:'maç'});}
  A.g=N.g;A.m=N.m;}
mgrSacked=(old=>function(){const c=G.club,g=(()=>{try{return oySezon();}catch(e){return null;}})();const r=old.apply(this,arguments);anEkle('kovulma',{c,g});return r;})(mgrSacked);
const anLig=l=>(LEAGUES[l]||{}).name||'';
function anMetin(e){const c=CLUBS[e.c]||{name:'',c1:'#1f7a4d',c2:'#fff'},ad=c.name,pl=isPl(),S=[];let ust='',b='',t='',res=crestSVG(c,104),dg='Devam',kf=0,ton='';
  if(e.tip==='sampiyon'){ust=anLig(e.l)+' · '+seasonLabel(e.y);b='Şampiyon!';t=`${ad} ligi zirvede bitirdi. ${pl?'Kupa töreninde sıra sana geldi.':G.mode==='mgr'?(isBsk()?'Başkanlık döneminin kupası müzede yerini alacak.':isRole()?'Kurduğun kadro kupayı getirdi.':'Bu takımın hocası sensin.'):'Bu kupada senin de emeğin var.'}`;res=AN_KUPA;kf=1;ton='altin';dg='Kupayı kaldır';
    if(e.r)S.push([e.r[0],'puan'],[`${e.r[1]}-${e.r[2]}-${e.r[3]}`,'G-B-M'],[`${e.r[4]}:${e.r[5]}`,'gol']);if(e.h)S.push([e.h[0],'maçın'],[e.h[1],'golün'],[e.h[2],'asistin']);}
  else if(e.tip==='kupa'){ust=seasonLabel(e.y);b=e.ad;t=`Final kazanıldı. ${ad} ${e.ad.endsWith('Ligi')?'Avrupa’da zirvede':'kupayı müzesine götürüyor'}.`;res=AN_KUPA;kf=1;ton='altin';dg='Kupayı kaldır';}
  else if(e.tip==='cikis'){ust='Lig yükseldi';b='Bir üst ligdeyiz!';t=`${ad}, ${anLig(e.a)} sonrası artık ${anLig(e.b)} takımı. Yeni rakipler, daha büyük sahalar.`;kf=1;dg='Yeni sezona';}
  else if(e.tip==='dusme'){ust='Ağır fatura';b='Küme düştük';t=`${ad} gelecek sezon ${anLig(e.a)} takımı. Tribün sessiz; şimdi yeniden ayağa kalkma zamanı.`;ton='kara';dg='Geri döneceğiz';}
  else if(e.tip==='imza'){const k=G.contract||{};ust=e.kira?'Kiralık':e.ilk?'Hikâye başlıyor':'Yeni sayfa';b=e.ilk?'İlk imza':'İmza atıldı';t=pl?`${ad} forması artık senin. ${e.ilk?'Buradan nereye gideceğin sana bağlı.':'Taraftar seni sahada bekliyor.'}`:`${ad} seni ${k.role?esc(String(k.role).toLocaleLowerCase('tr-TR'))+' olarak':''} kapıda karşıladı. ${e.ilk?'Her büyük kariyer küçük bir kulüpte başlar.':'Yeni ekip, yeni hedef.'}`;
    if(pl){try{res=kitSVG(kitOf(c),'',G.p.num);}catch(x){}}S.push([anLig(c.league).replace(/ · .*/,''),'lig']);if(k.years)S.push([k.years+' yıl','sözleşme']);dg='Göreve başla';if(pl)dg='Formayı giy';}
  else if(e.tip==='ilkmac'){const f=isRef()?null:ourFixture(),o=f&&CLUBS[f[0]===G.club?f[1]:f[0]];ust=fmtDate(today(),true);b=isRef()?'İlk görev':'İlk maç';t=isRef()?'Listede ilk kez senin adın var. Düdüğü cebine koy; bugün herkes seni izleyecek.':pl?`${o?esc(o.name)+' karşısında ':''}${e.s==='start'?'ilk 11’desin':'yedek kulübesindesin'}. Forman askıda, soyunma odası sessiz. İlk resmî maçın bugün.`:`${o?esc(o.name)+' maçı: ':''}bu görevdeki ilk resmî maçın bugün. ${G.staff==='dr'?'Çantan hazır, kulübedeki yerin belli.':G.staff==='scout'?'Defterin ilk sayfası boş.':G.staff==='yrd'?'Hocanın yanındaki koltuk senin.':isRole()?'Locada yerin ayrıldı.':'Kadro listesini sen astın.'}`;dg='Hazırım';}
  else if(e.tip==='ilkgol'){ust=seasonLabel(e.y);b='İlk gol!';t=`Kariyerinin ilk resmî golünü ${ad} formasıyla attın. Bu golü ömür boyu anlatacaksın.`;kf=1;dg='Unutmam';}
  else if(e.tip==='donum'){ust='Dönüm noktası';b=`${e.n}. ${e.b}`;t=e.b==='gol'?`Kariyerinde ${e.n} resmî gole ulaştın.`:`Kariyerinde ${e.n} resmî maça çıktın.`;kf=1;dg='Sıradaki';}
  else if(e.tip==='terfi'){ust='Terfi';b=e.ad.replace(/^Terfi: /,'');t=isRef()?'Merkez Hakem Kurulu seni bir üst klasmana yazdı.':`${ad} seni bir üst göreve getirdi. Sorumluluğun da beklenti de büyüdü.`;kf=1;dg='Devam';}
  else if(e.tip==='odul'){ust=seasonLabel(e.y);b=e.ad;t='Ödül törenindeki alkış bu kez senin için.';res=AN_KUPA;kf=1;ton='altin';}
  else if(e.tip==='kovulma'){ust='Görevine son verildi';b='Yollar ayrıldı';t=`${ad} yönetimi seninle devam etmeme kararı aldı. Eşyalarını topladın; telefonun er ya da geç yine çalacak.`;ton='kara';if(e.g&&e.g[0]+e.g[1]+e.g[2])S.push([`${e.g[0]}-${e.g[1]}-${e.g[2]}`,'G-B-M']);dg='Başım dik';}
  else return null;
  return {c,ust,b,t,res,S,dg,kf,ton};}
const anHal=()=>matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function anHTML(M){const R=[M.c.c1,M.c.c2,'#ffd76a'];return `<section class="an-s tmk ${M.ton}" style="--a:${esc(M.c.c1||'#1f7a4d')};--b:${esc(M.c.c2||'#fff')}"><i class="an-isik"></i>${M.kf&&!anHal()?`<div class="an-kf" aria-hidden="true">${Array.from({length:26},(_,i)=>`<i style="left:${(i*37)%100}%;background:${R[i%3]};animation-delay:${(i%9)*.14}s;animation-duration:${2.4+(i%5)*.35}s"></i>`).join('')}</div>`:''}
   <span class="an-ust">${esc(M.ust)}</span><div class="an-res">${M.res}</div><h3>${esc(M.b)}</h3><p class="an-t">${M.t}</p>${M.S.length?`<div class="an-say">${M.S.map(([v,l])=>`<div><b>${esc(String(v))}</b><span>${esc(l)}</span></div>`).join('')}</div>`:''}<button class="cta" data-act="closeModal">${esc(M.dg)}</button></section>`;}
/* tribün uğultusu ve üç notalık açılış; törenlerin ses ayarına uyar */
function anSes(M){const A=v145Snd();if(!A)return;try{const t0=A.currentTime+.03,kara=M.ton==='kara';
    if(M.kf){const n=Math.floor(A.sampleRate*2.6),bf=A.createBuffer(1,n,A.sampleRate),d=bf.getChannelData(0);let y=0;for(let i=0;i<n;i++){y+=((Math.random()*2-1)-y)*.18;d[i]=y;}const s=A.createBufferSource(),g=A.createGain(),f=A.createBiquadFilter();s.buffer=bf;f.type='bandpass';f.frequency.value=700;f.Q.value=.6;g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(.28,t0+.5);g.gain.exponentialRampToValueAtTime(.0001,t0+2.5);s.connect(f);f.connect(g);g.connect(A.destination);s.start(t0);}
    (kara?[196,174.6,146.8]:[261.6,329.6,392]).forEach((q,i)=>{const o=A.createOscillator(),g=A.createGain(),s=t0+i*(kara?.34:.15);o.type='triangle';o.frequency.value=q;g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(.09,s+.03);g.gain.exponentialRampToValueAtTime(.0001,s+1.1);o.connect(g);g.connect(A.destination);o.start(s);o.stop(s+1.2);});}catch(e){}}
const anMesgul=()=>!$('#modal').hidden||(typeof FX!=='undefined'&&FX)||(typeof REF!=='undefined'&&REF)||(typeof TR!=='undefined'&&TR)||HOL5.on||[...document.querySelectorAll('#fx,#match,#mvStage,#start')].some(x=>!x.hidden&&getComputedStyle(x).display!=='none');
let AN_Z=0;
function anGoster(){AN_Z=0;try{if(!G||!G.anQ||!G.anQ.length||anMesgul())return;const e=G.anQ.shift();if(e.tip==='ilkmac'&&(G.phase!=='season'||dayType(G.s.day)!=='mac'))return anSira();const M=anMetin(e);if(!M)return anSira();openModal(anHTML(M));$('#modalCard').classList.add('an-kart');anSes(M);save();}catch(e){console.warn('v206 an',e);}}
function anSira(){if(!AN_Z&&G&&G.anQ&&G.anQ.length)AN_Z=setTimeout(anGoster,90);}
openModal=(old=>function(){const mc=$('#modalCard');if(mc)mc.classList.remove('an-kart');return old.apply(this,arguments);})(openModal);
closeModal=(old=>function(){const r=old.apply(this,arguments);try{if($('#modal').hidden){$('#modalCard').classList.remove('an-kart');anSira();}}catch(e){}return r;})(closeModal);

/* ---------- 4) futbolcu: 12 yaş (altyapının ilk basamağı) ya da 16 yaş (süper amatörde A takım) ---------- */
const akYas=()=>W&&+W.basYas===12?12:16;
const tryLg=()=>{if(!G||!G.p||G.p.age<16)return 'u14';const L=Object.keys(LEAGUES).filter(l=>/^sal\d*$/.test(l)&&leagueClubs(l).length);if(!L.length)return 'u14';return L.includes(G.tryL)?G.tryL:(G.tryL=pick(L));};
function akYasHTML(){return `<div class="field"><span class="field-label">Başlangıç yaşı</span><div class="chips two ak-yas">${[[16,'16 yaş','Süper amatörde A takım; profesyonelliğe daha yakın'],[12,'12 yaş','Altyapının ilk basamağı; uzun yol']].map(([y,l,s])=>`<button class="chip" data-act="akYasSec" data-v="${y}" aria-pressed="${akYas()===y}">${l}<small>${s}</small></button>`).join('')}</div></div>`;}
ACTX.akYasSec=el=>{W.basYas=+el.dataset.v;showStart();};
wizGo=(old=>function(){const pl=W.prof==='oyuncu'&&(!W.lvl||W.lvl==='sifir')&&!W.mpJoin,y=akYas();const r=old.apply(this,arguments);
  try{if(pl&&y===16&&G&&G.p&&G.phase==='tryout'&&G.p.age===12){const p=G.p;p.age=16;p.trust=55;/* 12–16 yaş arasında altyapıda kazanılan gelişim: süper amatör takımlarının gücüne denk (≈44) */
      const fark=clamp(44-OVR(),0,14);for(const k in p.a)p.a[k]=Math.min(p.pot[k]-2,p.a[k]+fark*rnd(.85,1.15));save();render();}}catch(e){console.warn('v206 yaş',e);}return r;})(wizGo);

/* ---------- 5) küçük düzeltmeler ---------- */
/* başkan: aday olduğu kulüpte seçim sonucu hemen açılır */
function akSecim(){const q=isBsk()&&G.phase==='season'&&!HOL5.on?v155().q:[];if(!q.length||q[0].k!=='el_res'||q[0].key!=='ilk'||!$('#modal').hidden)return;setTimeout(()=>{try{const e=G&&isBsk()&&v155().q[0];if(e&&e.key==='ilk'&&$('#modal').hidden)v155Show(e);}catch(x){}},60);}
mgrSign=(old=>function(){const r=old.apply(this,arguments);try{akSecim();}catch(e){}return r;})(mgrSign);
/* maç kartı: tek sözcükten oluşan uzun kulüp adı karttan taşmaz */
function akUzunAd(){document.querySelectorAll('#view .ticket .team b').forEach(b=>{const n=Math.max(...b.textContent.split(/\s+/).map(x=>x.length));if(n>11)b.style.fontSize=Math.max(9.5,Math.min(16,176/n))+'px';});}
render=(old=>function(){const r=old.apply(this,arguments);try{if(G&&G.s&&$('#start').hidden){akUzunAd();anTara();anSira();akSecim();}}catch(e){console.warn('v206',e);}return r;})(render);
/* amatör liglerde kulübünden belirgin zayıf kulüpler teklif yağdırmaz (16 yaş başlangıcında yarım sezonda 17 teklif geliyordu) */
pushOffer=(old=>function(o){try{if(isPl()&&o&&!o.renew&&!o.loan&&!G.mustMove&&!G.tl&&o.kind!=='end'&&G.contract&&G.contract.years>0){const c=CLUBS[o.club],b=myClub(),t=curLeague().tier,k=LEAGUES[o.league].tier;if(t<=4&&!curLeague().youth&&(k<t||(k===t&&c.str<b.str+1)))return;}}catch(e){}return old.apply(this,arguments);})(pushOffer);
