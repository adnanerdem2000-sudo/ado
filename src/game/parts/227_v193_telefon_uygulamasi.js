/* ================= v193: telefon uygulaması — Android kabuğu köprüsü, geri tuşu, ekranı açık tutma, yükleme yönlendirmesi ================= */
/* Android uygulaması (android/ klasörü) bu sayfayı kendi içinden açar ve window.FKNative köprüsünü verir. Köprü yoksa (tarayıcı,
   iPhone ana ekran uygulaması) her şey tarayıcının kendi yollarıyla çalışır. Köprü yöntemleri: hazir(), surum(), dosyaKaydet(ad,metin),
   paylas(metin), uyanik(bool), guncelle(). Uygulama bu taraftan fkGeri() ve fkGuncelleme(durum) işlevlerini çağırır. */
const FKN=(()=>{try{return window.FKNative||null;}catch(e){return null;}})();
const FKT={/* Android uygulaması gerçek cihazda/öykünücüde açılmadan adres boş kalır: düğme gizlenir, tarayıcının kendi "ana ekrana ekle" önerisi çalışır.
   Hazır olunca: https://adnanerdem2000-sudo.github.io/ado/futbol-kariyeri.apk */apk:'',kur:null,wl:null,uy:false,gun:''};
function fkIOS(){return /iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);}
function fkAndroid(){return /Android/.test(navigator.userAgent);}
/* ana ekrandan (kurulu) mı açıldı */
function fkKurulu(){try{return !!FKN||navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches;}catch(e){return !!FKN;}}
/* ---------- geri tuşu ----------
   'tamam' = oyun içinde bir şey kapandı / geri gidildi; 'cik' = kapatacak bir şey yok (uygulama arka plana geçer) */
function fkGeri(){try{
  const cz=document.getElementById('cz');if(cz&&!cz.hidden){czClose();return 'tamam';}
  try{if(FX&&$('#fx')&&!$('#fx').hidden){toast('Maç sürüyor. Çıkmak için maç ekranındaki düğmeleri kullan.');return 'tamam';}}catch(e){}
  try{if(MG&&MG.S&&!$('#mvStage').hidden){toast('Önce bu ekranı bitir.');return 'tamam';}}catch(e){}
  const m=$('#modal'),acik=m&&!m.hidden,dro=(()=>{try{return !!DRO.on;}catch(e){return false;}})();
  try{if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();}catch(e){}
  const ev=new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true,cancelable:true});document.body.dispatchEvent(ev);
  return ev.defaultPrevented||acik||dro?'tamam':'cik';}catch(e){return 'cik';}}
window.fkGeri=fkGeri;
/* ---------- kayıt dosyası ve paylaşma: uygulamada sistem penceresi ---------- */
if(FKN){
  svDownload=async function(g){try{FKN.dosyaKaydet(svFileName(g),JSON.stringify({app:'futbol-kariyeri',fmt:1,t:Date.now(),g}));}catch(e){toast('Dosya kaydedilemedi');}};
  kvHamIndir=function(name,text){try{FKN.dosyaKaydet(name,text);}catch(e){toast('Dışa aktarma başarısız');}};
  /* tam ekran: sistem çubuklarını uygulama gizler */
  let fkTam=false;const tam=on=>{fkTam=on;try{FKN.tamEkran(on);}catch(e){}};
  enterFS=()=>tam(true);toggleFS=()=>tam(!fkTam);
  closeMatchView=(old=>function(){tam(false);return old.apply(this,arguments);})(closeMatchView);
  abHostFS=(old=>function(on){tam(!!on);return old.apply(this,arguments);})(abHostFS);window.abHostFS=abHostFS;
  try{if(!navigator.share)Object.defineProperty(navigator,'share',{configurable:true,value:d=>{try{FKN.paylas([d&&d.text,d&&d.url].filter(Boolean).join('\n'));return Promise.resolve();}catch(e){return Promise.reject(e);}}});}catch(e){}
}
/* ---------- maçta ekran kapanmasın ---------- */
function fkUyanik(on){if(on===FKT.uy)return;FKT.uy=on;
  if(FKN){try{FKN.uyanik(on);}catch(e){}return;}
  try{if(on&&navigator.wakeLock)navigator.wakeLock.request('screen').then(w=>{if(FKT.uy)FKT.wl=w;else w.release();}).catch(()=>{FKT.uy=false;});
    else if(!on&&FKT.wl){FKT.wl.release().catch(()=>{});FKT.wl=null;}}catch(e){}}
setInterval(()=>{try{const f=$('#fx');fkUyanik(!!(typeof FX!=='undefined'&&FX&&f&&!f.hidden&&document.visibilityState==='visible'));}catch(e){}},2500);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible'&&!FKN){FKT.uy=false;FKT.wl=null;}});
/* ---------- yükleme yönlendirmesi ---------- */
window.addEventListener('beforeinstallprompt',e=>{if(!FKT.apk)return;e.preventDefault();FKT.kur=e;});
window.addEventListener('appinstalled',()=>{FKT.kur=null;document.querySelectorAll('.fk-kur').forEach(b=>b.remove());toast('Oyun ana ekrana eklendi');});
function fkKurDugme(){return `<button class="btn fk-kur" data-act="fkKur">📱 Telefona uygulama olarak kur<small>${fkIOS()?'Ana ekrandan tam ekran açılır, internetsiz de oynanır':'Android uygulaması, internetsiz de oynanır'}</small></button>`;}
ACTX.fkKur=()=>{const ios=fkIOS();
  openModal(ios?`<h3 class="fk-h">iPhone'a kur</h3><ol class="fk-adim"><li>Bu sayfayı <b>Safari</b> ile aç.</li><li>Alttaki <b>Paylaş</b> düğmesine dokun (yukarı oklu kare).</li><li><b>Ana Ekrana Ekle</b>'yi seç ve <b>Ekle</b>'ye dokun.</li></ol>
    <p class="muted">Oyun ana ekranda kendi simgesiyle durur, tam ekran açılır ve ilk açılıştan sonra internetsiz de çalışır. iPhone, ana ekran uygulamasının kayıtlarını Safari'den ayrı tutar: Safari'de kariyerin varsa önce Ayarlar'dan <b>Kaydı dışa aktar</b>, sonra uygulamada <b>Kayıt dosyası yükle</b>.</p>
    <div class="offer-btns"><button class="btn sm" data-act="closeModal">Tamam</button></div>`
  :`<h3 class="fk-h">Android'e kur</h3><ol class="fk-adim"><li><b>Uygulamayı indir</b>'e dokun.</li><li>İnen dosyayı aç. Telefon sorarsa <b>bu kaynaktan yüklemeye izin ver</b>.</li><li><b>Yükle</b>'ye dokun.</li></ol>
    <p class="muted">Kayıtlar tarayıcı ile uygulama arasında otomatik taşınmaz: burada kariyerin varsa önce Ayarlar'dan <b>Kaydı dışa aktar</b>, sonra uygulamada <b>Kayıt dosyası yükle</b>.</p>
    <div class="offer-btns"><a class="cta sm" href="${FKT.apk}" download>⬇ Uygulamayı indir</a>${FKT.kur?'<button class="btn sm" data-act="fkEkle">Yalnız ana ekrana ekle</button>':''}<button class="btn ghost sm" data-act="closeModal">Kapat</button></div>`);};
ACTX.fkEkle=()=>{const k=FKT.kur;if(!k)return;FKT.kur=null;try{k.prompt();}catch(e){}closeModal();};
showStart=(old=>function(){const r=old.apply(this,arguments);try{const st=$('#start');
  if(W.step==='list'&&!fkKurulu()&&(fkIOS()||fkAndroid()&&FKT.apk)&&/\.github\.io$/.test(location.hostname)&&!st.querySelector('.fk-kur')){const h=st.querySelector('[data-act=help]');if(h)h.insertAdjacentHTML('beforebegin',fkKurDugme());}}catch(e){}return r;})(showStart);
/* ---------- uygulama içi güncelleme ---------- */
window.fkGuncelleme=d=>{FKT.gun=d;const T={indi:'Yeni sürüm indirildi. Uygulamayı kapatıp açınca hazır.',guncel:'Oyun güncel.',ag:'Güncelleme denetlenemedi, internet bağlantını kontrol et.',mobil:'Yeni sürüm var. Ayarlar’dan indirebilirsin.',hata:'Yeni sürüm indirilemedi.',iniyor:'Yeni sürüm indiriliyor…'};if(T[d])toast(T[d]);
  const s=document.querySelector('.fk-sur');if(s&&T[d])s.textContent=T[d];};
ACTX.fkGun=()=>{try{FKN.guncelle();}catch(e){}};
openSettings=(old=>function(){const r=old.apply(this,arguments);try{const mc=$('#modalCard');if(!FKN||!mc||mc.querySelector('.fk-set'))return r;
  (mc.lastElementChild||mc).insertAdjacentHTML('beforebegin',`<div class="fk-set"><p class="sub-h" style="margin:14px 0 6px"><span>Uygulama</span></p><p class="muted fk-sur">Sürüm ${esc(FKN.surum())}</p><button class="btn sm" data-act="fkGun">Güncellemeyi denetle</button></div>`);}catch(e){}return r;})(openSettings);
/* oyun sorunsuz açıldı: uygulama, indirilen sürümü sağlam sayar (açılamayan sürümden kendiliğinden geri döner) */
if(FKN)setTimeout(()=>{try{if(!$('#start').hidden||!$('#app').hidden)FKN.hazir();}catch(e){}},1500);
