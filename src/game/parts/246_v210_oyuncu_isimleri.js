/* ================= v210: oyuncu isimleri ayarı (topu olan / hepsi) ================= */
/* Kullanıcı isteği: maçta oyuncuların altında halka çıkmaz. Kimin adının yazacağı tek ayardır; maç içindeki Görünüm penceresi (Adoball 005, isimHep) aynı anahtarı okur. */
const ISIM_LS='fk_isim_v210';
function isimHep(){try{return localStorage.getItem(ISIM_LS)==='hep';}catch(e){return false;}}
openSettings=(old=>function(){const r=old.apply(this,arguments);try{const mc=$('#modalCard');if(!mc||mc.querySelector('.isim-set'))return r;const v=isimHep()?'hep':'top',x=mc.querySelector('.wgp-set');
    const h=`<div class="wgp-set isim-set"><span class="field-label">Maçta oyuncu isimleri</span><div class="chips">${[['top','Yalnız topu olan'],['hep','Herkes, hep açık']].map(([k,l])=>`<button class="chip" data-act="isimAyar" data-v="${k}" aria-pressed="${v===k}">${l}</button>`).join('')}</div></div>`;
    if(x)x.insertAdjacentHTML('beforebegin',h);else mc.insertAdjacentHTML('beforeend',h);}catch(e){}return r;})(openSettings);
ACTX.isimAyar=el=>{try{localStorage.setItem(ISIM_LS,el.dataset.v);}catch(e){}document.querySelectorAll('[data-act=isimAyar]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===el.dataset.v)));};
