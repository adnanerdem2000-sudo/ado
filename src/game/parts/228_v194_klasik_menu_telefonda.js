/* ================= v194: tek menü klasik menü ("Sade menü" kaldırıldı); telefonda alt çubuk ve açılır kategoriler ================= */
/* Kenar çubuğu olmayan ekranlarda (<1000px) çalışır. Kategoriler ve sayfa adları kenar çubuğuyla aynıdır (navCats); telefonda yalnız dokunulan kategori açılır. */
const altCubuk=()=>{try{return !!(G&&G.s&&G.phase!=='tryout'&&!navWide());}catch(e){return false;}};
const KMA_IC={Genel:NI('<path d="M3 11l9-7 9 7v9H3z"/><path d="M9 20v-6h6v6"/>'),Oyuncu:NI('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4.2 4.3-6.3 8-6.3s6.8 2.1 8 6.3"/>'),Takım:NICON.ekip,Transfer:NICON.trf,Rekabet:NICON.cup,Kulüp:NI('<path d="M12 3l8 3v6c0 4.5-3.4 7.8-8 9-4.6-1.2-8-4.5-8-9V6z"/>'),
  Hakemlik:NI('<rect x="7" y="3" width="10" height="18" rx="1.5"/>'),Kariyer:NI('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>')};
const kmaGo=a=>`data-act="navGo" data-tab="${a.tab}" ${a.k?`data-k="${a.k}"`:''} ${a.l?`data-l="${a.l}"`:''}`;
function kmaSimdi(){for(const [c,its] of navCats())if(its.some(x=>navOn(x[2])))return c;return null;}
/* alt çubuk: Ana sayfa · mesleğin ana sayfası · DEVAM · Lig · Menü */
function altCubukHTML(){const C=navCats(),cur=kmaSimdi(),un=unreadCount(),is=C[1]&&C[1][1][0],lig=(C.find(x=>x[0]==='Rekabet')||[0,[]])[1].find(x=>x[2].l==='tbl');
  const b=(ic,l,a,on)=>`<button class="tab${on?' on':''}" ${kmaGo(a)} ${on?'aria-current="page"':''}>${ic}<span>${l}</span></button>`;
  const hub=TAB==='hub',o2=!!(is&&cur===C[1][0]),o4=cur==='Rekabet';
  return b(KMA_IC.Genel,'Ana sayfa',{tab:'hub'},hub)+(is?b(navIcon(is[0]),{kadro:'Kadro',player:'Profilim',club:'Görevim',refs:'Raporlar'}[is[0]]||esc(is[1]),is[2],o2):'')
    +`<button class="tab cont" data-act="fmCont"><b>DEVAM</b>${sd4Ne()?`<small>${sd4Ne()}</small>`:''}${NI('<path d="M9 6l6 6-6 6"/>')}</button>`+(lig?b(NICON.cup,'Lig',lig[2],o4):'')
    +`<button class="tab more${!hub&&!o2&&!o4?' on':''}" data-act="moreTabs">${NI('<path d="M4 7h16M4 12h16M4 17h16"/>')}<span>Menü</span>${un?`<span class="badge">${un>9?'9+':un}</span>`:''}</button>`;}
render=(old=>function(){const r=old.apply(this,arguments);try{const on=altCubuk();document.documentElement.classList.toggle('alt-cubuk',on);const ti=$('#tabsIn');if(on&&ti&&!$('#tabs').hidden){ti.innerHTML=altCubukHTML();v171Ust();}}catch(e){console.warn('v194',e);}return r;})(render);
/* menü penceresi: klasik kategoriler, tek seferde biri açık */
ACTX.moreTabs=(old=>function(){if(!altCubuk())return old.apply(this,arguments);const cur=kmaSimdi()||'Genel',un=unreadCount();
  openModal(`<h3>Menü</h3><div class="nav-modal kma">${navCats().map(([c,its])=>`<section class="kma-k${c===cur?' acik':''}"><button class="kma-b" data-act="kmaAc" aria-expanded="${c===cur}">${KMA_IC[c]||''}<span><b>${esc(c)}</b><small>${esc(its.map(x=>x[1]).join(', '))}</small></span>${un&&its.some(x=>x[0]==='inbox')?`<i class="nav-b">${un>9?'9+':un}</i>`:''}</button>
    <div class="kma-i">${its.map(([ic,l,a])=>`<button class="nav-i" ${kmaGo(a)} ${navOn(a)?'aria-current="page"':''}>${navIcon(ic)}<span>${esc(l)}</span>${ic==='inbox'&&un?`<b class="nav-b">${un>9?'9+':un}</b>`:''}</button>`).join('')}</div></section>`).join('')}</div>
    <div class="ui-extra"><button class="ui-mi btn ghost" data-act="v153Ara"><span>⌕ Oyuncu/kulüp ara</span></button>${document.documentElement.classList.contains('nofs')?'':`<button class="ui-mi btn ghost" data-act="v153Fs"><span>⛶ Tam ekran</span></button>`}<button class="ui-mi btn ghost" data-act="toMenu"><span>⇄ Kariyerlerim</span></button></div><button class="btn ghost" data-act="closeModal" style="width:100%;margin-top:8px">Kapat</button>`);})(ACTX.moreTabs);
ACTX.kmaAc=el=>{const k=el.closest('.kma-k'),ac=!k.classList.contains('acik');for(const x of k.parentElement.children){const o=x===k&&ac;x.classList.toggle('acik',o);x.querySelector('.kma-b').setAttribute('aria-expanded',o);}if(ac)k.scrollIntoView({block:'nearest'});};
