/* ================= v194: telefon menüsü — benzer ekranlar tek başlıkta, kardeş ekranlar sayfa üstünde sekme ================= */
/* Yalnız kenar çubuğunun olmadığı ekranlarda (<1000px) ve sade menüde çalışır; bilgisayardaki kenar çubuğu ve klasik menü değişmez.
   Hiçbir ekran kaldırılmaz: menüden inen her ekran, ailesinin sekmelerinde durur. m: v172Key anahtarları (sekme[:KTAB|:LTAB]). */
const TLM=[
  {id:'hub',g:'Ana sayfa',m:['hub']},
  {id:'kutu',g:'Ana sayfa',l:'Gelen kutusu',m:['inbox','news']},
  {id:'takvim',g:'Ana sayfa',m:['cal']},
  {id:'gorev',g:'Görevim',l:'Görevim',m:['club','refs']},
  {id:'ben',g:'Ben',l:'Oyuncu profilim',m:['player','perk','mates','agent']},
  {id:'kadro',g:'Takım',l:'Kadro',m:['squad:kadro','kadro','squad:soz','plan','trep']},
  {id:'taktik',g:'Takım',l:'Taktik ve antrenman',m:['squad:taktik','train','setp']},
  {id:'ekip',g:'Takım',l:'Ekip ve altyapı',m:['squad:iliski','dyn','squad:ekip','acad','res']},
  {id:'mac',g:'Maç',l:'Maç hazırlığı',m:['prep','mrep','rdr']},
  {id:'lig',g:'Maç',l:'Lig ve kupalar',m:['league:tbl','league:fx','league:g','league:cup','avr','stats']},
  {id:'trf',g:'Kulüp',l:'Transfer',m:['trc','squad:transfer','squad:gozlem','loans','tlog']},
  {id:'kulup',g:'Kulüp',l:'Kulüp',m:['bsk','board','fin','hcm','nt','hist']},
  {id:'odul',g:'Maç',l:'Ödüller',m:['awards','bdo','leg']},
  {id:'kar',g:'Ben',l:'Kariyerim',m:['career','lcg','zaman','sezon','ssum']},
  {id:'yas',g:'Ben',l:'Yaşam',m:['life','rout','sm','night','_cz']}];
/* sekmelerde ve menü açıklamasında kısa ad */
const TLM_AD={'league:tbl':'Puan durumu','league:g':'Gol krallığı','squad:kadro':'Oyuncular','kadro':'Diziliş','squad:transfer':'Pazar','squad:gozlem':'Gözlem','squad:soz':'Sözleşmeler','plan':'Planlayıcı','trep':'Takım raporu',
  'squad:ekip':'Teknik ekip','res':'Rezerv','setp':'Duran toplar','prep':'Hazırlık','mrep':'Analiz','rdr':'Rakipler','trc':'Merkez','tlog':'Tüm transferler','career':'Genel bakış','lcg':'Hedefler','zaman':'Zaman çizelgesi','sezon':'Sezonlar','ssum':'En iyi goller',
  'life':'Mağaza','rout':'Saha dışı','_cz':'Kumarhane','leg':'Efsaneler','player':'Profil','mates':'Arkadaşlar','agent':'Menajer','hist':'Tarih','train':'Antrenman','inbox':'Mesajlar'};
const tlmAcik=()=>{try{return !!(G&&G.s&&G.phase!=='tryout'&&uiSade()&&!navWide());}catch(e){return false;}};
const tlmAd=x=>TLM_AD[v172Key(x[2])]||x[1];
/* [{id,g,l,mem:[menü öğesi…]}] — yalnız bu meslekte bulunan ekranlar */
function tlmAileler(){const F=new Map(TLM.map(f=>[f.id,{id:f.id,g:f.g,l:f.l,m:f.m,mem:[]}])),yer={};for(const f of TLM)for(const k of f.m)yer[k]=f.id;
  const ref=typeof isRef==='function'&&isRef(),var1=new Set(),ek=isStaff()?'gorev':isPl()?'ben':'kulup';let gece=false;
  for(const [,its] of navCats())for(const it of its){const k=v172Key(it[2]);if(var1.has(k))continue;var1.add(k);if(k==='night')gece=true;F.get(yer[k]||ek).mem.push(it);}
  if(gece&&!ref)F.get('yas').mem.push(['casino','Kumarhane ve iddaa',{tab:'_cz'}]);
  const tasi=(a,b)=>{const A=F.get(a),B=F.get(b);if(A.mem.length===1&&B.mem.length){B.mem.push(A.mem[0]);B.m=B.m.concat(A.m);A.mem=[];}};
  /* tek ekranlık başlık açılmaz: yakın aileye katılır */
  if(!F.get('mac').mem.some(x=>x[2].tab!=='rdr'))tasi('mac','lig');
  if(!F.get('trf').mem.some(x=>x[2].tab!=='tlog')){tasi('trf','kulup');tasi('trf','lig');}
  if(isStaff())tasi('ekip','kadro');
  const sira=(f,x)=>{const i=f.m.indexOf(v172Key(x[2]));return i<0?50:i;};
  return [...F.values()].filter(f=>f.mem.length).map(f=>{f.mem.sort((a,b)=>sira(f,a)-sira(f,b));
    /* ailenin ana ekranı bu meslekte yoksa başlık ilk ekranın adını taşır (ör. sportif direktörde "Antrenman") */
    f.ad=f.mem.length===1||(f.id==='mac'&&f.mem[0][2].tab!=='prep')||(f.id==='taktik'&&f.mem[0][2].tab!=='squad')||(f.id==='kadro'&&f.mem[0][2].tab==='kadro')?f.mem[0][1]:(f.l||f.mem[0][1]);
    if(ref&&f.id==='gorev'&&f.mem.length>1)f.ad='Hakemlik';return f;});}
const tlmAcikMi=x=>x[2].tab!=='_cz'&&navOn(x[2]);
/* başlığa dokununca: ilk dolu ekran (ör. sezon başında boş Ödüller yerine Efsaneler) */
const tlmHedef=f=>f.mem.find(x=>x[2].tab!=='_cz'&&!v172Bos(v172Key(x[2])))||f.mem[0];
function tlmSimdi(){for(const f of tlmAileler())if(f.mem.some(tlmAcikMi))return f;return null;}
/* alt çubuk (Ana sayfa · Takım/Görevim/Ben · DEVAM · Maç · Menü) aynı aileleri kullanır */
uiGroups=(old=>function(){if(!tlmAcik())return old.apply(this,arguments);try{const o=[],G2={};for(const f of tlmAileler()){if(!G2[f.g])o.push([f.g,G2[f.g]=[]]);const h=tlmHedef(f);G2[f.g].push([f.mem[0][0],f.ad,Object.assign({},h[2],{tlm:f.id})]);}return o;}catch(e){console.warn('v194',e);return old.apply(this,arguments);}})(uiGroups);
navOn=(old=>function(a){if(a&&a.tlm){const f=tlmAileler().find(x=>x.id===a.tlm);return !!f&&f.mem.some(x=>x[2].tab!=='_cz'&&old(x[2]));}return old.apply(this,arguments);})(navOn);
UIG_IC['Görevim']=UIG_IC['Görevim']||UIG_IC['Kulüp'];
/* sayfa üstü: yalnız bu ailenin ekranları */
uiStrip=(old=>function(){if(!tlmAcik())return old.apply(this,arguments);if(TAB==='league')return '';const f=tlmSimdi();if(!f||f.mem.length<2)return '';
  return `<nav class="grp-tabs tlm-s" aria-label="${esc(f.ad)}">${f.mem.map(x=>{const on=tlmAcikMi(x),bos=v172Bos(v172Key(x[2]));return `<button class="grp-t${on?' on':''}${bos&&!on?' bos':''}" ${uiGoAttrs(x[2])} ${on?'aria-current="page"':''}>${esc(tlmAd(x))}</button>`;}).join('')}</nav>`;})(uiStrip);
/* lig sayfasının kendi sekmeleri var: ailede olup orada olmayanlar aynı sıraya eklenir */
function tlmLig(){const v=$('#view'),st=v&&v.querySelector('[data-act=ltab]'),k=st&&st.parentElement;if(!k||k.querySelector('.tlm-l'))return;const f=tlmAileler().find(x=>x.id==='lig');if(!f)return;const var2=l=>!!k.querySelector(`[data-act=ltab][data-k="${l}"]`);let h='';
  for(const x of f.mem){const a=x[2];if(a.tab==='league'?var2(a.l||'tbl'):a.tab==='avr'&&var2('avr'))continue;const b=`<button class="${esc(st.className.replace(/\bon\b/,''))} tlm-l" ${uiGoAttrs(a)} aria-pressed="${navOn(a)}">${esc(tlmAd(x))}</button>`,pd=k.querySelector('[data-act=ltab][data-k="tbl"]');if(a.l==='fx'&&pd)pd.insertAdjacentHTML('afterend',b);else h+=b;}
  if(h)k.insertAdjacentHTML('beforeend',h);}
render=(old=>function(){const r=old.apply(this,arguments);try{if(tlmAcik()){if(TAB==='league')tlmLig();const s=document.querySelector('#view > .tlm-s'),o=s&&s.querySelector('.on');if(o)s.scrollLeft=o.offsetLeft-(s.clientWidth-o.offsetWidth)/2;}}catch(e){console.warn('v194',e);}return r;})(render);
/* menü penceresi: aile başına bir kutu, altında içindekiler */
ACTX.moreTabs=(old=>function(){if(!tlmAcik())return old.apply(this,arguments);const cur=tlmSimdi(),un=unreadCount();
  openModal(`<h3>Menü</h3><div class="ui-menu tlm">${tlmAileler().filter(f=>f.id!=='hub').map(f=>{const x=f.mem[0],alt=f.mem.length>1?f.mem.filter(y=>!v172Bos(v172Key(y[2]))).map(tlmAd).join(' · '):'';
    return `<button class="tlm-k${cur&&cur.id===f.id?' on':''}" ${uiGoAttrs(tlmHedef(f)[2])}>${navIcon(x[0])}<span><b>${esc(f.ad)}</b>${alt?`<small>${esc(alt)}</small>`:''}</span>${f.id==='kutu'&&un?`<i class="nav-b">${un>9?'9+':un}</i>`:''}</button>`;}).join('')}</div><button class="btn ghost" data-act="closeModal" style="width:100%;margin-top:8px">Kapat</button>`);
  try{if(v153Narrow()){const fs=!document.documentElement.classList.contains('nofs');$('#modal .ui-menu').insertAdjacentHTML('afterend',`<div class="ui-extra"><button class="ui-mi btn ghost" data-act="v153Ara"><span>⌕ Oyuncu/kulüp ara</span></button>${fs?`<button class="ui-mi btn ghost" data-act="v153Fs"><span>⛶ Tam ekran</span></button>`:''}</div>`);}}catch(e){}})(ACTX.moreTabs);
