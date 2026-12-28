/* ================= v172: tek güç ölçeği (0–100) ================= */
/* ---------- tek güç ölçeği ----------
   İç hesaplar (ovr, pot, takım gücü) 100'lük ölçekte ve değişmez. v115'ten beri ekranda ab200() ile 200'lük gösteriliyordu;
   kartta "140 GENEL" yazarken özellikler 65–77 görünüyordu. Ölçülen dağılım (27.523 oyuncu): en iyiler 88–91 (Kane 91, Mbappé 90),
   Premier Lig ortancası 79, Süper Lig ortancası 70, alt ligler 50'ler. Bu dağılım istenen okunuşa (yıldız 85–92, sıradan lig oyuncusu 60–75)
   zaten uyduğu için gösterim, iç değerin yuvarlanmış hâlidir (1–99); sıralama birebir korunur. Tüm ekranlar R200/ab200/potTxt üzerinden geçtiği için
   tek noktadan değişir. */
function gucGoster(o){const v=+o;if(!isFinite(v))return o;return Math.max(1,Math.min(99,Math.round(v)));}
ab200=gucGoster;
const GUC_IPUCU='Genel güç 0–100 ölçeğindedir (özelliklerle aynı). 85+ dünya yıldızı · 75–84 üst düzey lig oyuncusu · 65–74 iyi lig oyuncusu · 55–64 alt lig oyuncusu · 55 altı gelişmekte.';
ACTX.gucIp=()=>{try{toast(GUC_IPUCU);}catch(e){}};
const v172IpBtn=()=>`<button type="button" class="v172-ip" data-act="gucIp" title="${esc(GUC_IPUCU)}" aria-label="Güç ölçeği nedir?">?</button>`;
/* profil: "Mevcut yetenek" kutusuna ipucu */
pfBuild=(old=>function(mc){const r=old.apply(this,arguments);try{const s=mc&&mc.querySelector('.ca-sec .ca-row > div:first-child > span');if(s&&!s.querySelector('.v172-ip'))s.insertAdjacentHTML('beforeend',' '+v172IpBtn());}catch(e){}return r;})(pfBuild);
/* kadro, transfer, gözlem tabloları: "Güç" başlığına ipucu */
function v172GucBaslik(root){try{if(!root)return;for(const th of root.querySelectorAll('th')){if(th.querySelector('.v172-ip'))continue;const t=th.textContent.trim().replace(/[▾▴▲▼\s]+$/,'');if(/^(güç|GÜÇ|Güç|CA|Yetenek)$/.test(t)){th.title=GUC_IPUCU;th.insertAdjacentHTML('beforeend',v172IpBtn());}}
    for(const b of root.querySelectorAll('.pc-ovr > b, .lic-ovr > b'))if(!b.title)b.title=GUC_IPUCU;}catch(e){}}

render=(old=>function(){const r=old.apply(this,arguments);try{if(G&&G.phase!=='tryout'){v172GucBaslik($('#view'));}}catch(e){}return r;})(render);
/* oyuncu kartı / karşılaştırma pencereleri: güç başlığına ipucu */
openModal=(old=>function(){const r=old.apply(this,arguments);try{v172GucBaslik($('#modalCard'));}catch(e){}return r;})(openModal);
