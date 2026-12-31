/* ================= v201: hesap — misafir ya da Google ile devam et, oyuncu adı; ortak sunucu (Firebase) ================= */
/* Sunucu: Firebase (Authentication + Realtime Database), eklenti kütüphanesi olmadan REST ile. Ayar satırı herkese açık değerlerdir (gizli anahtar değildir);
   yetkiyi tools/firebase_kurallari.json belirler. Ayar boşken Google girişi kapalıdır, canlı sıralama eski ücretsiz MQTT sunucularıyla çalışır (237).
   Satır biçimini bozma: tools/pages_yayinla.sh bu satırı pages/giris.html'e (Android uygulamasının tarayıcıdaki giriş sayfası) kopyalar. */
const HS_AYAR={"apiKey":"","authDomain":"","databaseURL":"","projectId":""};
const HS={a:HS_AYAR,kim:'https://identitytoolkit.googleapis.com/v1',jeton:'https://securetoken.googleapis.com/v1/token',ek:'',sdkY:'https://www.gstatic.com/firebasejs/12.9.0/',sdk:null,tok:null,tokT:0,tokP:null,is:'',duzen:false};
const HS_K='fk_hesap_v1',HS_SAYFA='https://adnanerdem2000-sudo.github.io/ado/giris.html';
/* kayıt: {tur:'misafir'|'google', uid, rt (yenileme jetonu), eposta (yalnız bu cihazda gösterilir), bek (uygulama girişi için geçici anahtar), kb (bulut kayıt durumu, 239), sil (buluttan silinecek kariyerler)} */
function hsS(){try{return JSON.parse(localStorage.getItem(HS_K)||'{}')||{};}catch(e){return {};}}
function hsYaz(S){try{localStorage.setItem(HS_K,JSON.stringify(S));}catch(e){}}
function hsEk(o){const S=Object.assign(hsS(),o);hsYaz(S);return S;}
const hsVar=()=>!!(HS.a.apiKey&&HS.a.databaseURL);
const hsGoogle=()=>{const S=hsS();return S.tur==='google'&&!!S.uid;};
const hsAd=()=>lbAd(lbS().ad||'');
/* Google penceresi yalnız gerçek bir web adresinde açılabilir (indirilen dosyada açılmaz); uygulama telefonun tarayıcısını kullanır */
const hsUyg=()=>{try{return !!(FKN&&FKN.girisAc);}catch(e){return false;}};
const hsGirisOlur=()=>hsVar()&&(hsUyg()||(!FKN&&/^https?:$/.test(location.protocol)));

/* ---------- jeton ---------- */
class HsHata extends Error{constructor(k,d){super(k);this.kod=k;this.durum=d||0;}}
async function hsIstek(u,o){let r;try{r=await fetch(u,o);}catch(e){throw new HsHata('AG');}let j=null;try{j=await r.json();}catch(e){}
  if(!r.ok){const m=j&&j.error;throw new HsHata(String(m&&m.message||m||r.status).split(' ')[0],r.status);}return j;}
const hsKim=(yol,g)=>hsIstek(`${HS.kim}/accounts:${yol}?key=${encodeURIComponent(HS.a.apiKey)}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(g)});
const HS_BITTI=['TOKEN_EXPIRED','INVALID_REFRESH_TOKEN','USER_NOT_FOUND','USER_DISABLED','INVALID_GRANT','MISSING_REFRESH_TOKEN'];
/* geçerli kimlik jetonu. Misafirin sunucu kimliği ilk gerektiğinde (tabloya yazarken) açılır */
function hsJeton(){if(HS.tok&&Date.now()<HS.tokT)return Promise.resolve(HS.tok);if(HS.tokP)return HS.tokP;return HS.tokP=(async()=>{try{
    if(!hsVar())throw new HsHata('AYAR_YOK');const S=hsS();
    if(S.rt)try{const j=await hsIstek(`${HS.jeton}?key=${encodeURIComponent(HS.a.apiKey)}`,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(S.rt)});
        HS.tok=j.id_token;HS.tokT=Date.now()+Math.max(60,(+j.expires_in||3600)-120)*1000;if(hsS().rt===S.rt)hsEk({rt:j.refresh_token||S.rt,uid:j.user_id||S.uid,bit:0});return HS.tok;
      }catch(e){if(!HS_BITTI.includes(e.kod))throw e;if(S.tur==='google'){hsEk({bit:1});throw new HsHata('YENIDEN_GIRIS');}}
    else if(S.tur==='google')throw new HsHata('YENIDEN_GIRIS');
    const j=await hsKim('signUp',{returnSecureToken:true});hsEk({tur:'misafir',uid:j.localId,rt:j.refreshToken,bit:0});HS.tok=j.idToken;HS.tokT=Date.now()+Math.max(60,(+j.expiresIn||3600)-120)*1000;return HS.tok;
  }finally{HS.tokP=null;}})();}
async function hsDb(yontem,yol,govde,acik){const t=acik?'':'auth='+encodeURIComponent(await hsJeton());return hsIstek(`${HS.a.databaseURL}/${yol}.json?${[t,HS.ek,yontem==='GET'?'':'print=silent'].filter(Boolean).join('&')}`,{method:yontem,body:govde===undefined?undefined:JSON.stringify(govde)});}

/* ---------- Google ile giriş ----------
   Tarayıcı: Firebase giriş penceresi. Android uygulaması: Google, uygulama içi sayfada girişe izin vermez; telefonun tarayıcısında giris.html açılır,
   sonuç uygulamanın geçici açık anahtarıyla şifrelenip uygulamaya geri verilir (yolu dinleyen başka bir uygulama okuyamaz). */
function hsSdk(){return HS.sdk||(HS.sdk=Promise.all([import(HS.sdkY+'firebase-app.js'),import(HS.sdkY+'firebase-auth.js')]).catch(e=>{HS.sdk=null;throw new HsHata('AG');}));}
async function hsPencere(){const [A,U]=await hsSdk();if(!HS.auth)HS.auth=U.initializeAuth(A.initializeApp(HS.a),{persistence:U.inMemoryPersistence,popupRedirectResolver:U.browserPopupRedirectResolver});
  const P=new U.GoogleAuthProvider();P.setCustomParameters({prompt:'select_account'});const r=await U.signInWithPopup(HS.auth,P);const o={uid:r.user.uid,rt:r.user.refreshToken,eposta:r.user.email||''};try{await U.signOut(HS.auth);}catch(e){}return o;}
const HS_DH={name:'ECDH',namedCurve:'P-256'},hsUrl64=u=>lb64(u).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),hsUrlU8=s=>lbU8(s.replace(/-/g,'+').replace(/_/g,'/'));
async function hsTarayici(){const k=await crypto.subtle.generateKey(HS_DH,true,['deriveBits']);hsEk({bek:{jwk:await crypto.subtle.exportKey('jwk',k.privateKey),t:Date.now()}});
  FKN.girisAc(HS_SAYFA+'#k='+hsUrl64(await crypto.subtle.exportKey('raw',k.publicKey)));}
/* uygulama dönüşü: futbolkariyeri://giris?p=<sayfanın açık anahtarı>&d=<iv+şifreli> */
window.fkGirisDonus=async()=>{let u='';try{u=FKN&&FKN.girisAl?FKN.girisAl()||'':'';}catch(e){}if(!u)return;const S=hsS(),B=S.bek;hsEk({bek:null});
  try{const q=new URL(u).searchParams;if(!B||Date.now()-B.t>30*6e4)throw new HsHata('SURE');const k=await crypto.subtle.importKey('jwk',B.jwk,HS_DH,false,['deriveBits']),p=await crypto.subtle.importKey('raw',hsUrlU8(q.get('p')||''),HS_DH,false,[]);
    const a=await crypto.subtle.importKey('raw',await crypto.subtle.deriveBits({name:'ECDH',public:p},k,256),'AES-GCM',false,['decrypt']),d=hsUrlU8(q.get('d')||'');
    const o=JSON.parse(mpTD.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.subarray(0,12)},a,d.subarray(12))));if(!o.uid||!o.rt)throw new HsHata('EKSIK');await hsGirdi(o);
  }catch(e){console.warn('giriş',e);toast(e.kod==='SURE'?'Giriş süresi doldu, yeniden dene':'Giriş tamamlanamadı, yeniden dene');HS.is='';hsCiz();}};
const HS_MES={AG:'İnternet bağlantısı kurulamadı','auth/popup-closed-by-user':'Giriş iptal edildi','auth/cancelled-popup-request':'','auth/popup-blocked':'Tarayıcı giriş penceresini engelledi. Bu sayfa için pencerelere izin ver','auth/network-request-failed':'İnternet bağlantısı kurulamadı','auth/unauthorized-domain':'Bu web adresinde Google girişi açık değil'};
ACTX.hsGoogle=async()=>{if(HS.is)return;if(!hsVar())return toast('Google ile giriş henüz açılmadı');
  if(!hsGirisOlur())return toast(FKN?'Google ile giriş için uygulamayı güncelle':'Google ile giriş için oyunu web sayfasından ya da uygulamadan aç');
  HS.is='giris';hsCiz();try{if(hsUyg()){await hsTarayici();HS.is='';hsCiz();return;}await hsGirdi(await hsPencere());}
  catch(e){console.warn('giriş',e);const k=e.kod||e.code;HS.is='';hsCiz();const m=k in HS_MES?HS_MES[k]:'Giriş tamamlanamadı, yeniden dene';if(m)toast(m);}};
/* giriş tamam: misafir kimliğinin tablodaki kaydı silinir (hesabınki yerine geçer), cihazdaki kariyerler hesaba yüklenir */
async function hsGirdi(o){HS.is='giris';const E=hsS(),ayni=E.uid===o.uid;
  if(E.tur!=='google'&&E.uid&&E.rt&&!ayni)try{await ftKayitSil();await hsKim('delete',{idToken:await hsJeton()});}catch(e){console.warn('misafir kaydı',e);}
  HS.tok=null;HS.tokT=0;const T=lbS();if(!ayni){T.son={};lbYaz(T);}hsEk({tur:'google',uid:o.uid,rt:o.rt,eposta:String(o.eposta||'').slice(0,120),bit:0,bek:null});
  try{const p=await hsDb('GET','profil/'+o.uid);if(p&&p.ad&&!hsAd()){const Z=lbS();Z.ad=lbAd(p.ad);Z.on=p.on?1:0;lbYaz(Z);}else if(hsAd())await hsProfil();}catch(e){console.warn('profil',e);}
  HS.is='';if(W.step==='giris'&&hsAd()&&hsS().tamam)W.step='list';else if(W.step==='giris')W.step='ad';
  hsCiz();toast('Google hesabınla giriş yapıldı');hbEsit(true);lbYayin(true).catch(()=>{});}
async function hsProfil(){if(!hsVar()||!hsGoogle())return;await hsDb('PUT','profil/'+hsS().uid,{ad:hsAd(),on:!!lbS().on});}
/* çıkış: bulut kayıtları hesapta, kariyerler bu cihazda kalır */
ACTX.hsCik=async el=>{if(!el.classList.contains('onay')){el.classList.add('onay');el.textContent='Emin misin? Çıkış yap';return;}el.disabled=true;await hbHepsi();hsBirak();closeModal();toast('Çıkış yapıldı. Kariyerlerin bu cihazda duruyor');hsCiz();};
function hsBirak(){const S=hsS();hsYaz({tur:'misafir',tamam:S.tamam,kb:S.kb});HS.tok=null;HS.tokT=0;HB.bul=null;const T=lbS();T.son={};lbYaz(T);}
/* hesabı ve sunucudaki her şeyi sil; Firebase, hesabı silmek için yakın zamanda giriş ister */
ACTX.hsSil=async el=>{if(!el.classList.contains('onay')){el.classList.add('onay');el.textContent='Emin misin? Hesabı sil';return;}el.disabled=true;
  try{const t=await hsJeton(),u=hsS().uid,yas=Date.now()/1000-(JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).auth_time||0);if(yas>240){toast('Güvenlik için önce yeniden giriş yap, sonra hesabı sil');el.disabled=false;const b=$('#hsYen');if(b)b.hidden=false;return;}
    await ftKayitSil();await hsDb('PATCH','',{['kayit/'+u]:null,['bilgi/'+u]:null,['profil/'+u]:null});await hsKim('delete',{idToken:t});const T=lbS();T.on=0;T.ad='';lbYaz(T);hsYaz({});HS.tok=null;HS.tokT=0;HB.bul=null;closeModal();toast('Hesabın ve sunucudaki verilerin silindi');hsCiz();
  }catch(e){console.warn('hesap silme',e);el.disabled=false;toast(e.kod==='AG'?HS_MES.AG:'Hesap silinemedi, yeniden dene');}};

/* ---------- giriş ekranı ---------- */
const HS_G='<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const hsGDugme=t=>`<button class="hs-g" data-act="hsGoogle" ${HS.is||!hsVar()?'disabled':''}>${HS_G}<span>${HS.is?'Giriş yapılıyor…':t}</span></button>`;
const HS_ONER=['Kanat','Kaptan','Forvet','Libero','Oyunkurucu','Stoper','Golcu','Volkan','Firtina','Yildirim'];
function hsGirisHTML(){const n=slotsList().length;return `<div class="grs-kar"><svg viewBox="0 0 360 200" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="300" cy="100" r="62"/><path d="M300-10v220"/></g><circle cx="300" cy="100" r="4" fill="currentColor"/></svg><h1>Futbol Kariyeri</h1><p>Süper amatörden başla. Futbolcu, teknik direktör, hakem ya da başkan olarak zirveye tırman.</p></div>
  <section class="grs-kt hs-p">${hsGDugme('Google ile devam et')}<p class="muted">${hsVar()?'Kariyerlerin hesabında saklanır. Telefonunu değiştirsen ya da oyunu silsen de kaybolmaz.':'Google ile giriş yakında açılacak.'}</p>
    <button class="btn hs-m" data-act="hsMisafir" ${HS.is?'disabled':''}>Misafir olarak devam et</button><p class="muted">Kariyerlerin yalnız bu cihazda durur.${hsVar()?' İstediğin zaman Google hesabına geçebilirsin.':''}</p></section>
  ${n?`<p class="muted hs-n">Bu cihazdaki ${n} kariyerin duruyor.</p>`:''}`;}
function hsAdHTML(){const S=lbS(),ad=hsAd()||(HS.oner=HS.oner||pick(HS_ONER)+rint(100,9999)),on=S.on!==0;
  return `<button class="btn ghost sm wz-back" data-act="hsGeri">‹ Geri</button><h2 class="h">Oyuncu adın</h2><section class="grs-kt hs-p"><label class="field"><span class="field-label">Takma ad</span><input id="hsAdi" maxlength="20" autocomplete="off" value="${esc(ad)}"></label>
    <label class="hs-c"><input type="checkbox" id="hsTab" ${on?'checked':''}><span><b>Canlı sıralamada yer al</b><small>Takma adın, kariyerindeki isim, yüzün, yaşın, oynadığın kulüpler, sezon istatistiklerin ve kupaların herkese görünür. Ayarlar’dan kapatabilirsin.</small></span></label>
    <button class="cta big" data-act="hsAdTamam"><span>Oyuna başla</span></button></section>`;}
ACTX.hsMisafir=()=>{if(hsS().tur!=='google')hsEk({tur:'misafir'});W.step='ad';showStart();window.scrollTo(0,0);};
ACTX.hsGeri=()=>{W.step='giris';showStart();window.scrollTo(0,0);};
function hsAdKaydet(){const i=$('#hsAdi'),c=$('#hsTab'),ad=lbAd(i&&i.value).slice(0,20);if(ad.length<2){toast('Takma ad en az 2 harf olmalı');return false;}const S=lbS(),kapandi=S.on&&!c.checked;S.ad=ad;S.on=c.checked?1:0;if(kapandi){lbCikis(S);}else lbYaz(S);
  hsEk({tur:hsS().tur||'misafir',tamam:1});hsProfil().catch(()=>{});if(S.on)lbYayin(true).catch(()=>{});return true;}
ACTX.hsAdTamam=()=>{if(!hsAdKaydet())return;W.step='list';showStart();window.scrollTo(0,0);};
/* giriş ekranındaki hesap satırı ve pencere */
function hsSerit(){const S=hsS();return `<button class="hs-s" data-act="hsHesap"><i>${esc((hsAd()||'?').slice(0,1).toLocaleUpperCase('tr-TR'))}</i><span><b>${esc(hsAd()||'Oyuncu')}</b><small>${hsGoogle()?(S.bit?'Yeniden giriş gerekli':'Google hesabı'):'Misafir'}</small></span><em>Hesap</em></button>`;}
function hsHesapHTML(){const S=hsS(),g=hsGoogle(),L=lbS();return `<h3>Hesap</h3>
  <section class="hs-p"><label class="field"><span class="field-label">Takma ad</span><input id="hsAdi" maxlength="20" autocomplete="off" value="${esc(hsAd())}"></label>
    <label class="hs-c"><input type="checkbox" id="hsTab" ${L.on?'checked':''}><span><b>Canlı sıralamada yer al</b><small>Takma adın, kariyerindeki isim, yüzün, yaşın, oynadığın kulüpler, sezon istatistiklerin ve kupaların herkese görünür.</small></span></label></section>
  <p class="sub-h" style="margin:14px 0 6px"><span>Kayıtların</span><span>${g?'Google hesabında':'Bu cihazda'}</span></p>
  ${g?`<p>${esc(S.eposta||'Google hesabı')}</p><p class="muted">${S.bit?'Oturumun kapandı. Kayıtların buluta gitmesi için yeniden giriş yap.':esc(hbDurumMetni())}</p><div id="hsYen" ${S.bit?'':'hidden'}>${hsGDugme('Google ile yeniden giriş yap')}</div>
     <div class="offer-btns"><button class="btn ghost sm" data-act="hsCik">Çıkış yap</button><button class="btn ghost sm" data-act="hsSil">Hesabı sil</button></div>`
   :`<p class="muted">Misafirsin: oyunu silersen ya da telefonunu değiştirirsen kariyerlerin kaybolur.${hsVar()?'':' Google ile giriş yakında açılacak.'}</p>${hsVar()?hsGDugme('Google ile devam et'):''}`}
  <div class="offer-btns"><button class="cta sm" data-act="hsHesapTamam">Kaydet</button><button class="btn" data-act="closeModal">Kapat</button></div>`;}
ACTX.hsHesap=()=>{openModal(hsHesapHTML());if(hsGirisOlur()&&!hsUyg())hsSdk().catch(()=>{});};
ACTX.hsHesapTamam=()=>{if(!hsAdKaydet())return;closeModal();toast('Kaydedildi');hsCiz();};
function hsCiz(){try{if(!$('#start').hidden&&!G){if(['giris','ad','list'].includes(W.step))showStart();}const h=document.querySelector('#modalCard #hsAdi');if(h&&!$('#modal').hidden)openModal(hsHesapHTML());else if(G&&TAB==='lider'&&$('#lbKat'))lbKatYenile();}catch(e){console.warn('hesap',e);}}
showStart=(old=>function(){if(W.step==='list'&&!hsS().tamam)W.step='giris';const r=old.apply(this,arguments);try{const st=$('#start');
    if(W.step==='giris'){st.innerHTML=hsGirisHTML();if(hsGirisOlur()&&!hsUyg())hsSdk().catch(()=>{});}
    else if(W.step==='ad')st.innerHTML=hsAdHTML();
    else if(W.step==='list'){const h=st.querySelector('.start-hero');if(h&&!st.querySelector('.hs-s'))h.insertAdjacentHTML('afterend',hsSerit());}}catch(e){console.warn('hesap',e);}return r;})(showStart);
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&W.step==='ad'&&!$('#start').hidden&&$('#modal').hidden){ACTX.hsGeri();e.preventDefault();e.stopPropagation();}},true);
openSettings=(old=>function(){const r=old.apply(this,arguments);try{const mc=$('#modalCard');if(!mc||mc.querySelector('.hs-a'))return r;const h=`<div class="hs-a"><p class="sub-h" style="margin:14px 0 6px"><span>Hesap</span></p>${hsSerit()}</div>`,s=mc.querySelector('.sv-box');
  if(s)s.insertAdjacentHTML('beforebegin',h);else(mc.lastElementChild||mc).insertAdjacentHTML('beforebegin',h);}catch(e){}return r;})(openSettings);
if(FKN)setTimeout(()=>window.fkGirisDonus(),1200);/* uygulama giriş sırasında kapanıp yeniden açıldıysa */
