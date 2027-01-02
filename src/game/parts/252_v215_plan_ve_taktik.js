/* ================= v215: sezon öncesi planı, taktik ve maç hazırlığı — bölümlü, sade ekranlar =================
   Kullanıcı isteği: bu ekranlar futbol menajerliği oyunlarındaki gibi düzenli menülerle çalışsın, kalabalık düğme duvarı olmasın.
   - Sezon öncesi planı (sz172TdRender): solda bölüm satırları (ad + geçerli seçim), seçilen bölümün seçenekleri yanında (telefonda altında) açılır;
     altta planın beklenen sonucu (kondisyon, uyum, maliyet, sakatlık) hep görünür. Hesap sz172TdApply'dadır; burada yalnız öngörüsü yazılır.
   - Taktik (tacView): diziliş, yaklaşım ve şablon açılır listedir; sekmeler Diziliş · Talimatlar · Analiz · Kayıtlı taktikler.
   - Maç hazırlığı (viewPrep): sekmeler Rakip · Özel plan · Duran toplar.
   Ortak sınıflar p15-; oyun mantığı değişmedi, eylemler (fmTi, fmPut, spSet, oiSet, sprSet…) eskisidir. */

const p15Num=n=>(n>0?'+':n<0?'−':'')+Math.abs(n);
/* seçenek satırı: ad, açıklama, sağda etkiler */
function p15Op(attr,on,ad,acik,etki,dis){return `<button class="p15-op" ${attr} aria-pressed="${!!on}"${dis?' disabled':''}><i></i><span><b>${ad}</b>${acik?`<small>${acik}</small>`:''}</span>${etki?`<em>${etki}</em>`:''}</button>`;}
/* yan yana kısa seçenekler */
function p15Sg(list,cur,attr){return `<div class="p15-sg">${list.map(([k,n])=>`<button ${attr(k)} aria-pressed="${k===cur}">${n}</button>`).join('')}</div>`;}
function p15Sek(id,list,cur){return `<div class="p15-tabs" role="tablist">${list.map(([k,n])=>`<button data-act="stab" data-id="${id}" data-k="${k}" role="tab" aria-selected="${k===cur}">${n}</button>`).join('')}</div>`;}
const p15Cur=(id,list)=>list.some(x=>x[0]===STB[id])?STB[id]:list[0][0];

/* ---------- sezon öncesi planı ---------- */
const P15_RISK={10:'Yok',14:'Düşük',18:'Orta'};
function p15Ong(T){const K=SZ172_KAMP[T.kamp],S=SZ172_SURE[T.sure],O=SZ172_ODAK[T.odak],dc=Math.round(K[3].c+S[2].c+O[2].c),df=Math.round(K[3].f+S[2].f+O[2].f),f0=Math.round((fmInit().fm.fam)||50);
  return {c:clamp(76+dc,30,100),f0,f:clamp(f0+df,0,100),pr:sz172TdCost(T.kamp),risk:P15_RISK[T.sure]||'Düşük'};}
/* yardımcının önerisi: bütçe rahatsa irtifa, uyum düşükse taktik odağı, kademeli zorlaşan rakipler */
function p15Oner(T){const m=G.m,c=sz172TdCost('irtifa');T.kamp=c>0&&m.budget>=c*12?'irtifa':'tesis';T.sure=14;T.fr=['kolay','denk','zor'];T.odak=((fmInit().fm.fam)||50)<60?'taktik':'denge';T.hedef='kabul';const C=T.mode==='off'?[]:sz172Caps();if(C[0])T.cap=C[0].k;}
function p15Bol(T){const m=G.m,c=myClub(),off=T.mode==='off',f=x=>Object.entries(x).map(([k,v])=>v?`${{c:'Kondisyon',f:'Uyum',m:'Moral'}[k]} ${p15Num(v)}`:'').filter(Boolean).join('<br>');
  const L=[
   ['kamp','Kamp yeri',SZ172_KAMP[T.kamp][0],()=>Object.entries(SZ172_KAMP).map(([k,x])=>{const cost=sz172TdCost(k),dis=cost>0&&m.budget<cost;return p15Op(`data-act="sz172T" data-g="kamp" data-v="${k}"`,T.kamp===k,x[0],dis?'Bütçe yetmiyor':x[1],`${f(x[3])}${cost?`<u>${money(cost)}</u>`:'<u>Ücretsiz</u>'}`,dis);}).join('')],
   ['sure','Kamp süresi',SZ172_SURE[T.sure][0],()=>Object.entries(SZ172_SURE).map(([k,x])=>p15Op(`data-act="sz172T" data-g="sure" data-v="${k}"`,+T.sure===+k,x[0],x[1],f({c:x[2].c,f:x[2].f})||'Etkisiz')).join('')],
   ['odak','Çalışma odağı',SZ172_ODAK[T.odak][0],()=>Object.entries(SZ172_ODAK).map(([k,x])=>p15Op(`data-act="sz172T" data-g="odak" data-v="${k}"`,T.odak===k,x[0],{kondisyon:'Dayanıklılık ve kuvvet ağırlıklı',taktik:'Diziliş, roller ve duran toplar',denge:'İkisi bir arada'}[k],f(x[2]))).join('')],
   ['mac','Hazırlık maçları',`${T.fr.length} maç`,()=>T.fr.map((lv,i)=>`<div class="p15-r"><span>${i+1}. maç</span>${p15Sg([['kolay','Kolay'],['denk','Denk'],['zor','Güçlü']],lv,k=>`data-act="sz172T" data-g="fr" data-i="${i}" data-v="${k}"`)}</div>`).join('')
     +`<div class="p15-r"><span>Maç sayısı</span><div class="p15-say"><button data-act="sz172Fr" data-v="-1" aria-label="Maç çıkar"${T.fr.length<=2?' disabled':''}>−</button><b>${T.fr.length}</b><button data-act="sz172Fr" data-v="1" aria-label="Maç ekle"${T.fr.length>=4?' disabled':''}>+</button></div></div><p class="p15-n">Güçlü rakip uyumu daha çok artırır; yenilirsen moral düşebilir.</p>`]];
  if(!off){const C=sz172Caps(),cp=C.find(p=>p.k===T.cap)||C[0],n=leagueClubs(c.league).length,o=m.obj,up=Math.max(1,o.pos-1),dn=Math.min(n-1,o.pos+2),ad=t=>{const x=sz172ObjTxt(t,n);return x===o.txt||x==='Ligde kalmak'?`En az ${t}. sıra`:x;},hd={kabul:o.txt,iddia:ad(up),dusur:ad(dn)};
    L.push(['cap','Kaptan',cp?esc(cp.name):'—',()=>C.map((p,i)=>p15Op(`data-act="sz172T" data-g="cap" data-v="${p.k}"`,T.cap===p.k,esc(p.name),`${POS_TR[p.pos]||p.pos} · ${p.age} yaş${i===0?' · soyunma odasının adayı':''}`,`Güç ${R200(p.ovr)}`)).join('')]);
    L.push(['hedef','Sezon hedefi',esc(hd[T.hedef]||o.txt),()=>p15Op('data-act="sz172T" data-g="hedef" data-v="kabul"',T.hedef==='kabul',esc(o.txt),`Yönetimin önerdiği hedef · en az ${o.pos}. sıra`,'Güven +3')+(o.pos>1?p15Op('data-act="sz172T" data-g="hedef" data-v="iddia"',T.hedef==='iddia',esc(hd.iddia),'Daha iddialı hedef koy','Güven +6<br>Bütçe +%5'):'')+(dn>o.pos?p15Op('data-act="sz172T" data-g="hedef" data-v="dusur"',T.hedef==='dusur',esc(hd.dusur),'Daha gerçekçi hedef iste','Güven −6'):'')]);}
  return L;}
sz172TdRender=function(){const T=SZ172T;if(!T)return;const off=T.mode==='off',L=p15Bol(T);if(T.bol===undefined)T.bol='kamp';const P=p15Ong(T);
  const html=`<section class="p15 p15-plan"><header class="p15-h"><div><small>${off?`${seasonLabel(G.s.year+1)} · yaz arası`:`${seasonLabel(G.s.year)} · ilk lig maçı ${fmtDate(dateOf(G.s.cal[0]))}`}</small><h3>Sezon öncesi hazırlık</h3></div><button class="p15-b" data-act="p15Oner">Yardımcının önerisi</button></header>
   <div class="p15-ak">${L.map(([k,n,v,ic])=>`<button class="p15-s" data-act="p15Bol" data-k="${k}" aria-expanded="${T.bol===k}"><span>${n}</span><b>${v}</b></button>${T.bol===k?`<div class="p15-i">${ic()}</div>`:''}`).join('')}</div>
   <footer class="p15-f"><dl><div><dt>Kondisyon</dt><dd>%${P.c}</dd></div><div><dt>Taktik uyum</dt><dd>%${P.f}</dd></div><div><dt>Maliyet</dt><dd>${P.pr?money(P.pr):'Yok'}</dd></div><div><dt>Sakatlık riski</dt><dd>${P.risk}</dd></div></dl>
   <div class="p15-fb"><button class="p15-b" data-act="closeModal">Sonra karar ver</button><button class="p15-b ana" data-act="sz172Ok" data-auto="1">${off?'Planı kaydet':'Planı onayla'}</button></div></footer></section>`;
  const kart=$('#modalCard');if(kart&&!$('#modal').hidden&&kart.querySelector('.p15-plan')){const sc=kart.scrollTop;kart.innerHTML=html;kart.scrollTop=sc;}else{openModal(html);try{kart.querySelector('[data-act="sz172Ok"]').focus({preventScroll:true});}catch(e){}}
  try{$('#modalCard').classList.add('p15m');}catch(e){}};
ACTX.p15Bol=el=>{if(!SZ172T)return;const k=el.dataset.k;SZ172T.bol=SZ172T.bol===k&&window.innerWidth<760?null:k;sz172TdRender();};
ACTX.p15Oner=()=>{if(!SZ172T)return;p15Oner(SZ172T);sz172TdRender();toast('Yardımcının planı uygulandı; istediğin bölümü değiştirebilirsin');};
closeModal=(old=>function(){const r=old.apply(this,arguments);try{$('#modalCard').classList.remove('p15m');}catch(e){}return r;})(closeModal);
openModal=(old=>function(h){try{$('#modalCard').classList.remove('p15m');}catch(e){}return old.apply(this,arguments);})(openModal);

/* ---------- taktik ---------- */
const P15_TAK=[['oyn','Diziliş'],['tal','Talimatlar'],['ana','Analiz'],['kut','Kayıtlı']];
function p15Oy(q,i,xi){const m=G.m,inj=(m.inj||{})[q.k],ban=(m.ban||{})[q.k],md=moodOf(relOf(q)),c=Math.round(pCond(q)),S=FMF[m.fm.f],s=i>=0?S[i]:null,R=s?FMR[slotKind(s)].find(r=>r[0]===m.fm.roles[i].r):null,pp=s?dpPen(q,s):0;
  const act=i>=0?`data-act="fmSel" data-i="${i}"`:FMS>=0&&!inj&&!ban?`data-act="fmPut" data-i="${FMS}" data-k="${q.k}"`:`data-act="pcard" data-id="${G.club}" data-k="${q.k}"`;
  return `<button class="p15-o${i>=0&&FMS===i?' sec':''}" ${act}><span class="mv${pp>=10?' kotu':pp>0?' orta':''}">${s?KIND15(s):dpTag(q)}</span><span class="ad"><b>${esc(q.name)}</b><small>${inj?`<u>Sakat · ${inj} hf</u>`:ban?`<u>Kadro dışı · ${ban} hf</u>`:R?R[1]+(s[0]!=='KL'?' · '+DUTY[m.fm.roles[i].d][0].toLowerCase():''):dpTag(q)+' · '+q.age+' yaş'}</small></span><span class="kn${c<60?' kotu':c<75?' orta':''}">%${c}</span><i class="fm-md m-${md[0]}" title="${md[1]}"></i><em>${R200(q.ovr)}</em></button>`;}
const KIND15=s=>({GK:'KL',CB:'STP',FB:s[1]<.5?'SLB':'SĞB',DM:'ÖL',CM:'MO',AM:'OO',WM:s[1]<.5?'SLO':'SĞO',W:s[1]<.5?'SLK':'SĞK',ST:'SF'}[slotKind(s)]||s[0]);
function p15Sec(sq,xi){const m=G.m,f=m.fm,S=FMF[f.f],inj=m.inj||{},ban=m.ban||{};if(!(FMS>=0&&S[FMS]))return '';const s=S[FMS],kind=slotKind(s),p=sq.find(x=>x.k===xi[FMS]),r=f.roles[FMS];
  const cands=sq.filter(q=>!inj[q.k]&&!ban[q.k]&&q.k!==xi[FMS]).map(q=>({q,e:slotEff(q,FMS)})).sort((a,b)=>b.e-a.e).slice(0,6);
  return `<section class="p15-k p15-sl"><div class="p15-kh"><b>${p?esc(p.name):'Boş mevki'}</b><span>${KIND_N[kind]}</span><button class="p15-x" data-act="fmSel" data-i="${FMS}" aria-label="Seçimi kapat">×</button></div>
   <div class="p15-r"><span>Rol</span><select data-p15="rol">${FMR[kind].map(([k,n])=>`<option value="${k}"${r.r===k?' selected':''}>${n}${p?'  '+('★'.repeat(fitStars(roleFit(p,k)))||'☆'):''}</option>`).join('')}</select></div>
   ${s[0]!=='KL'?`<div class="p15-r"><span>Görev</span>${p15Sg(Object.entries(DUTY).map(([k,v])=>[k,v[0]]),r.d,k=>`data-act="fmDuty" data-i="${FMS}" data-k="${k}"`)}</div>`:''}
   <p class="p15-alt">Bu mevkiye en uygun oyuncular</p>${cands.map(({q,e})=>`<button class="p15-o" data-act="fmPut" data-i="${FMS}" data-k="${q.k}"><span class="mv">${dpTag(q)}</span><span class="ad"><b>${esc(q.name)}</b><small>${xi.includes(q.k)?'İlk 11’de · yer değiştirir':'Yedek'}</small></span><span class="kn">Uygunluk ${Math.round(e)}</span><em>${R200(q.ovr)}</em></button>`).join('')}</section>`;}
function p15Tal(f){const say=g=>TI.filter(t=>t.g===g&&(f.ti[t.k]||t.d)!==t.d).length,top=TI.filter(t=>(f.ti[t.k]||t.d)!==t.d).length;
  return Object.entries(TI_G).map(([g,n])=>`<section class="p15-k"><div class="p15-kh"><b>${n}</b><span>${say(g)?`${say(g)} değişiklik`:'Varsayılan'}</span></div>${TI.filter(t=>t.g===g).map(t=>{const v=f.ti[t.k]||t.d;return `<div class="p15-r${v!==t.d?' dg':''}"><span>${t.n}</span>${p15Sg(t.o,v,k=>`data-act="fmTi" data-k="${t.k}" data-v="${k}"`)}</div>`;}).join('')}</section>`).join('')
   +(top?'<button class="p15-b" data-act="p15Sifir">Talimatları varsayılana döndür</button>':'');}
function p15Ana(d,f){const bar=(l,v)=>`<div class="p15-br"><span>${l}</span><i><em style="width:${v}%"></em></i><b>${v}</b></div>`;
  return `<section class="p15-k"><div class="p15-kh"><b>Takımın dengesi</b><span>50 = ortalama</span></div>${bar('Hücum',d.atk)}${bar('Savunma',d.def)}${bar('Topa sahip olma',d.pos)}${bar('Pres',d.prs)}</section>
   <section class="p15-k"><div class="p15-kh"><b>Hazırlık durumu</b></div>${bar('Taktik uyum',Math.round(f.fam))}${bar('Takım kimyası',Math.round(clamp(50+harm(),0,100)))}</section>
   <section class="p15-k"><div class="p15-kh"><b>Yardımcının notları</b><span>${d.W.length||''}</span></div>${d.W.length?`<ul class="p15-w">${d.W.map(([t,k])=>`<li class="${k}"><b>${{good:'Artı',bad:'Sorun',warn:'Dikkat'}[k]||'Not'}</b><span>${esc(t)}</span></li>`).join('')}</ul>`:'<p class="p15-n">Sistem kadronla uyumlu görünüyor.</p>'}</section>`;}
function p15Kut(){const L=tlib();return `<section class="p15-k"><div class="p15-kh"><b>Kayıtlı taktikler</b><span>${L.length}/6</span></div>${L.length?L.map((t,i)=>`<div class="p15-t"><span><b>${esc(t.n)}</b><small>${t.fm.f} · ${TAC[t.tac]?TAC[t.tac].n:''}</small></span><button class="p15-b" data-act="tlLoad" data-i="${i}">Yükle</button><button class="p15-x" data-act="tlDel" data-i="${i}" aria-label="Sil">×</button></div>`).join(''):'<p class="p15-n">Henüz kayıtlı taktik yok. Kaydettiğin taktiğe maç sırasında tek dokunuşla geçebilirsin.</p>'}
   <div class="p15-ye"><input id="tlName" maxlength="24" placeholder="Taktik adı (ör. Hücum 4-3-3)"><button class="p15-b ana" data-act="tlSave">Şimdiki taktiği kaydet</button></div></section>`;}
tacView=function(){const m=fmInit(),f=m.fm,S=FMF[f.f],sq=squadOf(G.club),xi=mgrXI(),c=myClub(),d=tacDims(),cur=p15Cur('tak',P15_TAK);
  const slots=S.map((s,i)=>{const p=sq.find(x=>x.k===xi[i]),yer=`left:${s[1]*100}%;top:${s[0]==='KL'?89:(1-s[2])*84+4}%`,R=FMR[slotKind(s)].find(r=>r[0]===f.roles[i].r);
    if(!p)return `<button class="fm-slot empty${FMS===i?' sel':''}" style="${yer}" data-act="fmSel" data-i="${i}"><span class="fm-sh">+</span><b>${KIND_N[slotKind(s)]}</b></button>`;
    const pp=dpPen(p,s);return `<button class="fm-slot${FMS===i?' sel':''} ${pp>=10?'bad':pp>0?'mid':''}" style="${yer}" data-act="fmSel" data-i="${i}"><span class="fm-sh" style="background:${c.c1};color:${c.c2}">${R200(p.ovr)}</span><b>${esc(ksur(p.name))}</b><small>${R?R[1]:''}</small></button>`;}).join('');
  const opt=(o,v)=>o.map(([k,n])=>`<option value="${k}"${k===v?' selected':''}>${n}</option>`).join('');
  const yed=sq.filter(q=>!xi.includes(q.k)).sort((a,b)=>b.ovr-a.ovr);
  const sag=cur==='oyn'?`${p15Sec(sq,xi)}<section class="p15-k"><div class="p15-kh"><b>İlk 11</b><span>Kondisyon · moral · güç</span></div>${xi.map((k,i)=>{const q=sq.find(x=>x.k===k);return q?p15Oy(q,i,xi):'';}).join('')}</section><section class="p15-k"><div class="p15-kh"><b>Yedekler</b><span>${FMS>=0?'Dokun: seçili mevkiye koy':yed.length+' oyuncu'}</span></div>${yed.map(q=>p15Oy(q,-1,xi)).join('')}</section>`
    :cur==='tal'?p15Tal(f):cur==='ana'?p15Ana(d,f):p15Kut();
  return `<div class="p15 p15-tak" data-sek="${cur}"><div class="p15-bar"><label><span>Diziliş</span><select data-p15="form">${opt(Object.keys(FMF).map(k=>[k,k]),f.f)}</select></label><label><span>Yaklaşım</span><select data-p15="tac">${opt(Object.entries(TAC).map(([k,v])=>[k,v.n]),m.tac)}</select></label><label><span>Şablon</span><select data-p15="pre">${f.pre?'':'<option value="" selected>Özel</option>'}${opt(Object.entries(PRESET).map(([k,v])=>[k,v.n]),f.pre)}</select></label><div class="p15-uy"><span>Uyum</span><b>%${Math.round(f.fam)}</b></div></div>
   ${p15Sek('tak',P15_TAK,cur)}<div class="p15-duo"><div class="p15-sol"><div class="fm-pitch">${slots}</div><div class="p15-alt2"><button class="p15-b" data-act="fmAuto">En iyi 11’i seç</button><span>${FMS>=0?'Yerine oyuncu, rol ve görev seç':'Değiştirmek için oyuncuya dokun'}</span></div></div><div class="p15-sag">${sag}</div></div></div>`;};
/* telefonda oyuncu konunca alttan açılan pencere kapanır; saha yeniden görünür */
fmPut=(old=>function(i,k){if(window.innerWidth<1000)FMS=-1;return old.apply(this,arguments);})(fmPut);
ACTX.p15Sifir=()=>{const m=fmInit();let n=0;for(const t of TI)if((m.fm.ti[t.k]||t.d)!==t.d){m.fm.ti[t.k]=t.d;n++;}if(n){m.fm.pre=null;m.fm.fam=Math.max(20,m.fm.fam-Math.min(8,n*2));}save();render();toast('Talimatlar varsayılana döndü');};
document.addEventListener('change',e=>{const el=e.target.closest&&e.target.closest('[data-p15]');if(!el)return;const v=el.value;try{switch(el.dataset.p15){
  case 'form':fmForm(v);break;case 'pre':if(v)fmPreset(v);break;case 'rol':if(FMS>=0)fmRole(FMS,v);break;
  case 'tac':G.m.tac=v;fmInit().fm.pre=null;save();render();break;}}catch(x){console.warn('v215 taktik',x);}});

/* ---------- maç hazırlığı ---------- */
const P15_HAZ=[['rak','Rakip'],['plan','Özel plan'],['dur','Duran toplar']];
function p15Kisi(list,cur,bos){return `<option value="">${bos}</option>${list.map(p=>`<option value="${p.k}"${cur===p.k?' selected':''}>${esc(p.name)} · ${dpTag(p)} · ${R200(p.ovr)}</option>`).join('')}`;}
function p15Plan(){const opp=oiOpp();if(!opp)return '<section class="p15-k"><p class="p15-n">Sıradaki rakip belli olunca özel plan yapabilirsin.</p></section>';const O=oiGet(opp.id),P=oiProf(opp.id),M=oiMods(opp),sq=squadOf(opp.id).slice().sort((a,b)=>b.ovr-a.ovr),yz=v=>`${v>0?'+':v<0?'−':''}%${Math.abs(v)}`;
  return `<section class="p15-k"><div class="p15-kh"><b>Rakibe özel plan</b><span>${esc(opp.name)}</span></div>
   <div class="p15-r"><span>Yakın markaj</span><select data-chg2="oiSet" data-f="mark">${p15Kisi(sq.filter(p=>p.pos!=='KL').slice(0,12),O.mark,'Yok')}</select></div>
   <div class="p15-r"><span>Üstüne gidilecek savunmacı</span><select data-chg2="oiSet" data-f="weak">${p15Kisi(sq.filter(p=>p.pos==='DF').slice(0,6),O.weak,'Yok')}</select></div>
   <div class="p15-r"><span>Pres</span><select data-chg2="oiSet" data-f="press">${[['nor','Normal'],['yuksek','Önde yoğun pres'],['dus','Derin blok']].map(([k,l])=>`<option value="${k}"${O.press===k?' selected':''}>${l}</option>`).join('')}</select></div>
   <dl class="p15-dl"><div><dt>Beklenen hücum etkisi</dt><dd>${yz(Math.round((M.u-1)*100))}</dd></div><div><dt>Beklenen yenen gol etkisi</dt><dd>${yz(Math.round((M.o-1)*100))}</dd></div></dl></section>
   <section class="p15-k"><div class="p15-kh"><b>Rakibi tanı</b></div><dl class="p15-dl"><div><dt>Yıldızı</dt><dd>${P.star?`${esc(P.star.name)} · ${R200(P.star.ovr)}`:'—'}</dd></div><div><dt>En zayıf savunmacısı</dt><dd>${P.weak?`${esc(P.weak.name)} · ${R200(P.weak.ovr)}`:'—'}</dd></div><div><dt>Pas kalitesi</dt><dd>${Math.round(P.pas)}</dd></div><div><dt>Hız</dt><dd>${Math.round(P.hiz)}</dd></div></dl>${P.pas<68?'<p class="p15-n">Pasları zayıf: önde pres işe yarayabilir.</p>':''}${P.hiz>74?'<p class="p15-n">Hızlılar: derin blok arkaya koşuları keser.</p>':''}</section>`;}
function p15Dur(){const m=trInit(),sq=squadOf(G.club),xi=mgrXI(),sp=spQual(),cap=captOf(),xs=xi.map(k=>sq.find(p=>p.k===k)).filter(Boolean),nm=k=>{const p=sq.find(x=>x.k===k);return p?ksur(p.name):'—';},s=sprGet(),F=sprFit(),uy=v=>v>0.5?'Uygun':v<-0.2?'Zayıf':'Orta';
  const sec=(k,cur)=>`<select data-chg="spSet" data-k="${k}">${p15Kisi(xs,m.sett[k],`Otomatik (${esc(nm(cur))})`)}</select>`;
  return `<section class="p15-k"><div class="p15-kh"><b>Görevliler</b><span>Kalite ${dec(sp.q,1)}/20</span></div>
   <div class="p15-r"><span>Kaptan</span><select data-chg="captSet">${p15Kisi(xs.concat(sq.filter(p=>!xi.includes(p.k))),m.capk,`Kulübün kaptanı (${esc(nm(cap))})`)}</select></div>
   <div class="p15-r"><span>Penaltı</span>${sec('pen',sp.pen)}</div><div class="p15-r"><span>Serbest vuruş</span>${sec('fk',sp.fk)}</div><div class="p15-r"><span>Korner</span>${sec('ck',sp.ck)}</div></section>
   <section class="p15-k"><div class="p15-kh"><b>Hücum kornerleri</b></div>${Object.entries(SPR_CK).map(([k,[n,a]])=>p15Op(`data-act="sprSet" data-g="ck" data-k="${k}"`,s.ck===k,n,a,uy(F.ck[k]||0))).join('')}</section>
   <section class="p15-k"><div class="p15-kh"><b>Korner savunması</b></div>${Object.entries(SPR_DF).map(([k,[n,a]])=>p15Op(`data-act="sprSet" data-g="df" data-k="${k}"`,s.df===k,n,a,uy(F.df[k]||0))).join('')}</section>
   <button class="p15-b" data-act="tab" data-tab="setp">Duran top düzenleyicisini aç</button>`;}
viewPrep=(old=>function(){if(!(G&&G.mode==='mgr'&&G.m))return old.apply(this,arguments);try{const cur=p15Cur('haz15',P15_HAZ),n=nextOppInfo(),me=myClub(),l=n&&(n.home?me:n.opp),r=n&&(n.home?n.opp:me);
  const ic=cur==='rak'?(oppAnalysis()||'<section class="p15-k"><p class="p15-n">Sıradaki rakip henüz belli değil.</p></section>'):cur==='plan'?p15Plan():p15Dur();
  return `<h2 class="h">Maç hazırlığı</h2><div class="p15 p15-haz"><div class="p15-mac">${n?`<div class="tk">${crestSVG(l,34)}<b>${esc(l.name)}</b></div><div class="or"><b>${fmtDate(dateOf(n.day))}</b><small>${n.home?'İç saha':'Deplasman'}</small></div><div class="tk">${crestSVG(r,34)}<b>${esc(r.name)}</b></div>`:'<p class="p15-n">Programda lig maçı yok.</p>'}</div>
   <div class="p15-alt2"><button class="p15-b" data-act="prepQuick">Yardımcı hazırlasın</button><span>Markaj, pres ve duran top planını rakibe göre ayarlar</span></div>${p15Sek('haz15',P15_HAZ,cur)}<div class="p15-ic" data-sek="${cur}">${ic}</div></div>`;}catch(e){console.warn('v215 hazırlık',e);return old.apply(this,arguments);}})(viewPrep);
