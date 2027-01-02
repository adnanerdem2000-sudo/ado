# Futbol Kariyeri — geliştirme notları

Kullanıcıyla her zaman Türkçe konuş. Oyun Türkçe; arayüz metinleri, yorumlar ve commit mesajları da Türkçe.

## Derle ve test et
- `bash build.sh` → `dist/futbol-kariyeri.html` (~15,37 milyon bayt, tek dosya; v215). Son satır `SYNTAX_OK` değilse hata mesajı kaynak dosya:satır verir. Boyut sınırı derlemede denetlenir: 15,5 milyon baytta UYARI, 16.000.000 baytı aşarsa derleme başarısız (artifact sınırı).
- `node tools/mac_goz.js` ve `node tools/an_goz.js`: 3B görüntünün ölçümü (aşağıda “3B maçta görünen hareket”). `tools/mac3b.js` şu an çalışmıyor (“ABM hazır olmadı”).
- `node tools/hareket_test.js [--tohum 3] [--sn 240] [--ayrinti]`: maçta görünen hareketin sayısal sınaması (ayak–top uzaklığı, ayak kayması, eklem ve top sıçraması, iç içe geçme); tarayıcısız, ~20 sn. Son satır HAREKET_OK.
- `node tools/sahne_test.js [--tohum 1] [--ayrinti] [--motor eski_hareket.js]`: gol sevinci, kart, değişiklik, devre arası, sahneden dönüş ve “simülasyon beklerken görüntü yetişti” durumu; ayak kayması, sıçrama, ani hız değişimi. ~25 sn, son satır SAHNE_OK. (İki sınama `tools/iskelet_fk.js`'i paylaşır.)
- `node tools/gol_test.js --tohum 5 --sn 50 [--ayrinti] [--iz] [--resim x.jpg --yakin | --kaleci]` gerçek maçta gol → sevinç → tekrar → santra → devre arası zincirini oynatır: gövdeden kopan ayak, takılan maç. Son satır GOLTEST_OK. **Maç görüntüsüne dokunan her değişiklikten sonra en az 4 tohumla (paralel) çalıştır**; tohumlar birebir tekrarlanmaz, “örnek yok” çıkarsa başka tohum dene.
- `node tools/kaydirma_test.js [--sn 45] [--yuk 740] sihirbaz td oyuncu bsk` her ekranda seçim yapar, dokunulan öğe yerinden kayarsa söyler; son satır KAYDIRMA_OK (profilleri ikişer çalıştır).
- `node tools/kariyer_sim.js <profil> --sezon 2 --dk 25 [--rapor x.json]` çok sezonluk kariyer simülasyonu (maçlar klasik motorla görüntüsüz); son satır SIM_OK.
- `node tools/an_test.js [--n 60] [--sc f_ceza,…] [--oz 70] [--sut 0.75] [--file eski.html]` futbolcu anlarını (pozisyon modu) bir bota oynatır: sonuç dağılımı, şut/kurtarış oranları, top ışınlanması; `--fizik` top fiziği sınamaları; `--akis [--hz 90] [--ciz]` ekranda çizilen konumları kare kare ölçer (titreme, iç içe geçme, ani dönüş; `--n 3` ile ~12 sn). Fizik ya da yapay zekâ değişince eski derlemeyle karşılaştır. Son satır ANTEST_OK (~20 sn).
- `node tools/smoke.js [profil...]` → Playwright ile td, oyuncu, yrd, scout, dr, sd, bsk, ref kariyerlerini başlatıp `fmCont()` ile ilerletir. Son satır `SMOKE_OK` olmalı. Komutları 118 saniyenin altında tut (tüm profiller ~65 sn).
- Klavye: Space = Devam (gün atla), Esc = pencere/katman kapat, sihirbazda geri, önceki sekme (v130).
- Başlangıç noktası: v127 (md5 `521d2ea0f6ae9dd076f37ecd562f9bbe`, Ekim 2026 yüklemesi). `tools/split.js` başka yerde düzenlenmiş tek dosyayı yeniden parçalar.

## Yapı
- `src/manifest.txt` derleme sırasıdır: dosya yolu, `| düz satır` ya da `@abdoc adoball/manifest.txt`. Çıktı, satırların birebir birleşimidir.
- `src/game/parts/NNN_*.js` hepsi tek bir klasik `<script>` bloğudur (ortak global kapsam, `'use strict'`). Sıra önemlidir: üst düzeydeki `const`/`let` tanımları kendinden önce kullanılamaz.
- `src/game/data/`, `src/engine3d/data/`, `src/adoball/data/`: tek satırlık dev veri (kadrolar, bayraklar, modeller, sesler). **Bu dosyaları okuma, `cat` etme**; gerekirse `grep -o '.\{0,80\}aranan.\{0,80\}'` ile parça al.
- Sıkıştırılmış gömme (v151, v171): manifestte veri dosyası satırı derlemede `tools/sikistir.js` ile paketlenir (uzun base64 dizileri ikiliye çevrilip deflate-raw); kaynak dosyalar düz kalır, düzenleme sonrası yalnız derle. Her pakette "açılan metin = kaynak" sınaması derlemede yapılır (`node tools/sikistir.js [--y] <dosya>` elle sınar). İki biçim:
  - `@z <veri.js>` (tembel): `adoZKayit(ad, paket)` → `ad` window özelliği olur, ilk okunduğunda açılır (DecompressionStream ile boşta önceden, yoksa yedek JS `adoInflate`). Yalnız `var X = {…};` / `Object.assign(X, {…});` (X önceden @z). Açılışta gerekmeyen 3B modeller (Meshy, saç, kafa derisi, GLB) böyle.
  - `@zy <veri.js>` (yerinde, açılışta gereken veri): bildirim olduğu gibi kalır — `const X=adoZYerinde("yol")`, `var`/`let`, IIFE içi `var` ya da `Object.assign(X, adoZYerinde(…))` (sözcüksel `const` nesneye ekleme, ör. CLUB_INFO) — yani const/TDZ/kapsam değişmez. Paketler derleyicinin ilk @zy bloğunun önüne koyduğu ön yükleme betiğine (`window.__adoZon`) taşınır; orada hemen `fetch(data:)` + DecompressionStream ile eşzamansız açılır, ana betik çalışırken bayt hazırdır (yalnız metin + JSON.parse; yoksa yedek JS inflate, eski Safari'de ~+230 ms). Oyun verileri (SQ_RL, FLAGS, LOOKS, POSD, CARD, FOOT_DB, GI, CLUB_INFO ek, COACH_RL, HW_REAL, AMG, TRG) ve 3B hareket verileri (ADO_MOCAP, ADO_MX, ADO_MOCAP_G) böyle. Adoball iframe'inde açıcı yok: `@zy` yalnız ana belgede.
  - Açılışta hangi paketin ne kadar sürdüğü: `__adoZ.yer` (yerinde) ve `__adoZ.acilan` (tembel).
- Yeni büyük veri eklerken boyutu ölç: açılışta gerekmeyeni `@z`, üst düzeyde ya da açılışta okunanı `@zy` ile göm (dosya tek bir değer tanımlamalı). Zaten sıkıştırılmış içerikte (ör. `ado_stad_data`) kazanç küçük, açma maliyeti var; düz bırak. `DecompressionStream` olmayan tarayıcılar için `adoAc(u8)` (Promise) ya da `adoInflate(u8)` kullan (178_v151).
- Profesyonel temanın renk seçenekleri (yeşil, lacivert) `src/shell/tema_renk.css`'te; `node tools/tema_renk.js` style.css'teki mor tonlardan üretir (`body.pro.pv-yesil` / `pv-lacivert`). style.css'te renk değiştirince yeniden çalıştır. Tema seçimi 208_v173 (`setsGet().theme`, `.pv`).
- `src/adoball/` gömülü Adoball maç motorudur (iframe `srcdoc` ile açılır). Derleyici içindeki `<!--`, `<script`, `</script` dizilerini `<\x07` ile kaçırır; kaynakta normal yaz.
- `src/engine3d/engine*.js` 3B motor (`window.Ado3D`); Adoball iframe'i `parent.Ado3D`'yi kullanır.

## Gerçek oyuncu verisi (v128, FotMob)
- `src/game/data/fm_kariyer.js` (`FMK_Z`): sıkıştırılmış kariyer + boy + milli maç verisi; oyunda `FMK` olarak açılır, `fmkRec(p)` ile okunur. Elle düzenleme; yeniden üret.
- Üretim hattı `tools/veri/` (ağ gerekir, ~45 dk; önbellek scratchpad'de tutulabilir):
  `bash build.sh` → `node tools/veri/0_disa_aktar.js oyun.json` → `1_kulup_esle.js oyun.json önbellek kulupler.json` → `2_oyuncu_cek.js oyun.json kulupler.json önbellek oyuncular.json` → `4_bonservis.js oyun.json oyuncular.json önbellek bonservis.json` (SofaScore, curl) → `5_boy_sofascore.js oyun.json oyuncular.json bonservis.json önbellek boy_ss.json` → `6_mevki.js oyun.json kulupler.json oyuncular.json önbellek mevki.json` → `3_veri_uret.js oyun.json kulupler.json oyuncular.json önbellek --bon bonservis.json --boy boy_ss.json --mevki mevki.json` → `bash build.sh`.
- Uzun işleri `setsid nohup … &` ile başlat; FotMob'a Node fetch, SofaScore'a curl ile gidilir (SofaScore Node fetch'ini engelliyor).
- Kulüpler kadro örtüşmesiyle, oyuncular ad + yaş (+ takım ya da uyruk) ile eşlenir. Kadro verisi değişirse hattı yeniden çalıştır.
- Sezon alanında `C` = takvim yılı sezonu (MLS, Eliteserien, J1, Brasileirão…; FotMob "2023" → y=2022, ekranda `krYL()` ile "2023"), `L` = kiralık. Kiralıktan kalıcıya geçiş (ör. Mbappé 2018) yalnız SofaScore aynı kulübe kalıcı transfer kaydı veriyorsa yazılır. `3_veri_uret.js` önbellekten ~8 sn'de, ağ olmadan yeniden üretir.
- Ad eşleme aksan/ğ/ı farkını yok sayar: `adNorm()`; POSD, FOOT_DB, HW_REAL, LOOKS, CARD ve FMK kayıtlarına FotMob verisi açılınca takma ad eklenir (178_v151).
- `node tools/kariyer_kontrol.js [--file oyun.html] [--shot x.png] "Oyuncu Adı"` oyuncunun oyundaki geçmişini, forma numarasını, boyunu ve milli maçını yazdırır (ad aksansız da yazılabilir).
- Verisi olmayan oyuncuya oyun öncesi geçmiş uydurulmaz; boyu tahminse ekranda "tahmini" yazar.

## Kadrolar ve forma numaraları (v151)
- Gerçek kadrolar `SQ_RL` (`sq_rl.js`; satır `Ad|mevki|yaş|güç farkı|uyruk|değer bin €|forma no`) → 132_v110 `SQ_REAL`'i kurar. Eski `NEW_SQ`, `NEW_SQ2`, `NEW_SQ3`, `SQ_ADD`, `SQ_FIX` derlemede değil (`src/game/data/eski/`); SQ_RL hepsinin üzerine yazıyordu.
- Forma numarası (7. alan) `node tools/forma_no.js` ile eski SQ_FIX/SQ_ADD'den (aynı kulüp, aksansız ad) yazılır; bulunamayana numara uydurulmaz. SQ_RL yeniden üretilirse bu aracı tekrar çalıştır.
- Gerçek kadrosu olmayan (üretilmiş) kulüpler arayüzde "Temsili kadro" diye işaretlenir (`kadroTemsili(id)`).
- Para: `EUR_TL` kur değil iç para birimidir (kayıt uyumu için sabit); tek döviz kuru `KUR.eur`, ₺ karşılığı `tlOf()`.

## Kod kuralları (mevcut koda uy)
- Yeni özellik = yeni sürüm parçası: `src/game/parts/NNN_vXXX_kisa_ad.js`, başında `/* ================= vXXX: açıklama ================= */`. Manifestte son `vNNN` parçasından sonra, `150_takvim_…` satırından önce ekle; dosya numarası 162'den devam eder (162 = v128). CSS'i `src/shell/style.css` sonuna `/* vXXX: … */` başlığıyla ekle.
- Mevcut fonksiyonlar çoğunlukla sarmalanarak değiştirilir: `fn=(old=>function(){const r=old.apply(this,arguments);try{…}catch(e){}return r;})(fn);`. Küçük düzeltmeleri doğrudan ilgili parçada yapabilirsin.
- Durum: `G` (kayıt; `save()` ile localStorage'a), `W` (kariyer sihirbazı), `TAB`, `render()`. Görünümler HTML dizesi döndürür (`viewHub` vb.). Tıklamalar `data-act="ad"` → `ACTX.ad(el)` (161_events.js'deki tek dinleyici).
- Yardımcılar: `$`, `esc`, `clamp`, `rnd`, `rint`, `pick`, `money`/`eur`, `msg(tür,başlık,metin)` gelen kutusu, `toast()`, `closeModal()`.
- Gerçek oyuncu/kulüp verisi uydurma; kaynağı belli olmayan değer ekleme. Eski kayıtlarla uyumu koru (yeni alanlara `G.x=G.x||…` ile varsayılan ver).

## Telefon uygulaması (v193)
- `android/`: bağımlılıksız Android kabuğu (WebView). Oyunu `assets/index.html`'den, sabit `https://appassets.androidplatform.net/ado/index.html` adresiyle sunar; kayıtlar bu adrese bağlıdır, **adresi, `applicationId`'yi ve imza anahtarını değiştirme** (kayıtlar görünmez olur / güncelleme kurulmaz).
- Derle: `ANDROID_HOME=<sdk> bash tools/android_derle.sh <anahtar.jks> <şifre dosyası> <çıktı>` → APK + AAB (Play Store). SDK: `platforms;android-36`, `build-tools;36.0.0`. Anahtar depoda değildir (depo herkese açık), kullanıcıdadır; yoksa kullanıcıdan iste, yenisini üretme.
- Uygulama açılışta yayındaki `surum.json`'u (`tools/surum_json.sh`) denetler, yeni `index.html`'i indirip SHA-256 ile doğrular, sonraki açılışta kullanır. Yalnız oyun değiştiyse yeni APK gerekmez; `android/` değişince gerekir (`APK=<dosya> bash tools/pages_yayinla.sh …` ikisini birlikte yayımlar).
- JS tarafı `227_v193_telefon_uygulamasi.js`: `window.FKNative` köprüsü, `fkGeri()` (geri tuşu), kurulum penceresi. Köprü yoksa tarayıcı yolları çalışır.

## Futbolcu anlarının fiziği (v195)
- `229_v195_an_fizigi.js`: 012'nin çağırdığı `ballStep`, `kick`, `predictPath`, `attach`, `separate`, `gkAI`, `heroShoot`, `setKick`, `checkBall`, `pzGkShot`… burada tanımlıdır (012'de tekrar tanımlama). Tek adım işlevi `fzAdim`'dir: uçuş, yapay zekâ öngörüsü, vuruş çözücü (`fzCoz`) ve ekrandaki yol çizgisi hep onu kullanır; ayrı bir yaklaşık hesap ekleme.
- `b.om` yan falso (rad/sn), `b.wx/wy` üst/geri falso; `kick`'in `om` parametresi eski birimdedir (×`FZ.OM`). Topun yönünü/yerini elle değiştiren kod `S.pathAt=-1` yapmalı (öngörü önbelleği).
- Şut türünü `fzSutTur` belirler (nişan halkası da onu kullanır). Kullanıcı isteği: plase kendiliğinden olmaz, yalnız ŞUT basılıyken joystick bir yandan öbür yana çevrilince olur.
- Kaleci kurtarışı zar değil temastır (`fzEldiven`, `fzKurtar`); direk oyunu bitirmez (`fzDirek`, `S.dirN`).

## Meslek puanı ve canlı sıralama (v200)
- `236_v200_meslek_puani.js`: `PN_M` her mesleğin ölçüsü (futbolcu piyasa değeri; TD ve yardımcı resmî maç başına puan; gözlemci keşif değeri; doktor tedavi başarısı; SD ve başkan kazandırılan değer; hakem not ortalaması). Sayaçlar `G.pn`'de, `pnTik` `save` ve `newSeason` öncesi çalışır; sonucu `pnPuan()` verir. Yalnız oyunda oluşan kayıtlardan hesapla. Tabloya giriş: 10 maç/vaka, gözlemcide 1 keşif.
- `237_v200_canli_siralama.js`: oda sisteminin (194) açık MQTT sunucularında saklanan, cihaz anahtarıyla (ECDSA) imzalı kayıtlar: `adofk1/lider1/<meslek>/<kimlik>`. Oyuncu giriş ekranında takma adını onaylamadan hiçbir şey gönderme; e-posta gibi kişisel bilgi ekleme. Gelen her alan `lbGecerli`'de denetlenir, ekrana `esc` ile yazılır. Kayıt biçimi değişirse konu adındaki sürümü artır. Puan oyuncunun cihazında hesaplandığı için hile tümüyle önlenemez; bunun için gerçek sunucu gerekir.
- Stil sınıfları `lid-` ile başlar (`lb-` başka yerde kullanılıyor). Sınama: `node tools/siralama_test.js [resim klasörü]` → SIRATEST_OK.
- Kariyer sihirbazı her seçimde baştan çizilir; aynı adımda kaydırma konumunu 236'nın başındaki `showStart` sarmalı korur.

## Hesap, bulut kayıt, ortak sunucu (v201)
- Arkadaşla oynama (oda, 194/213/215/219/221/222) kullanıcı isteğiyle şimdilik kapalı: `MP_ACIK=false` (194). Kodu silme; açmadan yeni giriş noktası ekleme.
- `238_v201_hesap.js`: giriş ekranı (`W.step` 'giris' → 'ad' → 'list'), misafir ya da Google; durum `fk_hesap_v1` (`hsS()`). Sunucu Firebase, REST ile (Google penceresi için SDK yalnız gerektiğinde gstatic'ten). **`HS_AYAR` boşken Google düğmesi kapalıdır ve sıralama eski MQTT sunucularını kullanır; doluysa MQTT hiç kullanılmaz** (237'de `ft…`: `tablo/<meslek>/<uid>`, ilk 100 kayıt EventSource ile canlı).
- Sunucuyu kurmak (kullanıcı yapar): Firebase projesi → Authentication'da Google ve Anonim açık, yetkili alan adı `adnanerdem2000-sudo.github.io` → Realtime Database → kurallar `tools/firebase_kurallari.json` → web uygulaması ayarı (apiKey, authDomain, databaseURL, projectId) `HS_AYAR` satırına. Bu değerler gizli değildir; hizmet hesabı anahtarı depoya konmaz. Kayıt alanı eklenirse kuralları da güncelle.
- `239_v201_bulut_kayit.js`: Google hesabında kariyerler `bilgi/` (özet+sürüm) ve `kayit/` altında. Sürüm kuralı sunucudadır; iki cihaz ayrı ilerlediyse `hbSor` sorar, hiçbir kayıt sormadan ezilmez.
- Android'de Google girişi tarayıcıda `pages/giris.html` ile yapılır, sonuç uygulamanın geçici anahtarıyla şifreli `futbolkariyeri://giris` adresiyle döner (`FKNative.girisAc/girisAl`); bunun için v201 ya da sonrası APK gerekir. `pages_yayinla.sh` ayarı sayfaya kopyalar.
- Sınama: `node tools/hesap_test.js` → HESAPTEST_OK (önce Firebase öykünücüsü; komut dosyanın başında).

## Alttan başlama ve tırmanış (v202)
- Kullanıcı isteği: her kariyer alttan başlar. `HAZIR_BASLANGIC=false` (083) senaryoları ve Orta/Zirve seviyesini arayüzden kaldırır; kod eski kayıtlar ve sınamalar (`W.lvl='orta'`) için durur. Hazır kulüple başlama yolu ekleme.
- “Hızlı başla” düğmesi kullanıcı isteğiyle kaldırıldı (v212); geri getirme.
- Canlı sıralamada ortak “başarı puanı” yok (kullanıcı istemedi): futbolcu bonservis değerine, öbür meslekler kendi ölçüsüne göre sıralanır. Hazır başlamış eski kariyer (`pnHazir`: `G.scn` ya da `G.v172lv`) tabloya girmez.
- `240_v202_tirmanis.js`: `G.tir` = {lig düzeyi: [kulüp, sezon, yaş, lig]}; Kariyerim'de “Tırmanış”, yeni basamakta gelen kutusu haberi.
- Aynı parçada: iş değiştirince yaş ilerler (`mgrSign`/`staffSign`), lisans kursu açılınca haber gelir, futbolcu sezon içinde en çok bir kez kulüp değiştirir (`G.tasY`).
- `smoke.js` ve `kariyer_sim.js` artık alttan başlar; `--ust` Süper Lig başlangıcını sınar.

## Sadeleştirme (v204)
- Kullanıcı isteği: ekranlar kalabalık olmasın. `242_v204_sadelestirme.js`: DEVAM tek ilerleme düğmesidir; ana sayfadaki `endDay/stDay/mgrAdv` düğmesi gizlenir ama DOM'da kalır (`fmContTarget` ona basar, silme). Telefonda üst çubukta yalnız kulüp, tarih, ayarlar.
- Menüde satır eklemek: yine `navCats` sarmalı, sonra `SD4_M`'de bir gruba koy (sayfanın üstünde sekme olur) ve kısa adını `SD4_AD`'ye yaz. İçi boş sayfa için `SD4_BOS`. Ayrıntılı (birleşmemiş) liste `navHam()`.
- `msg('gundem',…)` metninde oyuncunun ya da kulübünün adı yoksa mesaj gelen kutusuna değil gazeteye (`G.feed`) gider; kişisel olması gereken başlıklar `SD4_KISI`'dedir. Gelen kutusu 120'yi aşınca yanıt bekleyenler silinmez.
- Uzun liste: `sd4Kes(liste, n, anahtar, düğme adı)`. Telefonda sayfa 390 px'i aşarsa alt çubuk kayar; yeni sayfada `document.documentElement.scrollWidth`'i ölç.

## Meslek dengesi (v205)
- `243_v205_meslek_dengesi.js`: `tirTavan()` iş tekliflerini bugüne kadarki en üst düzeyin bir üstüyle sınırlar (026 ve 027 kullanır). Personelin sezon puanı `stPuan` iş sayısına değil isabete bağlıdır; sayaçlar `stSifir` ile her sözleşmede sıfırlanır (terfi eşiği 26 + kademe × 8). Değiştirince iyi/kötü karar veren botla ölç: iyi oynayan yükselmeli, rastgele tıklayan yerinde kalmalı.
- Sezon ortasında yardımcıdan teknik direktörlüğe geçiş `hcOrta` iledir; `staffHC`/`mgrSign` doğrudan çağrılırsa yeni sezon açılır.
- Hakemde dördüncü ağır ihlal sezon cezasıdır (`mhkSezon`, `M.sz`), men ancak ondan sonra; men edilen aynı karakterle başka mesleğe geçebilir. Yaş sınırı `yasDoldu()` (yönetici 72, personel 70, hakem 55).
- Canlı sıralamada TD, yardımcı, hakem ve doktor değeri lig katsayısıyla çarpılır (`PN_KT`, `pnKat`; 236). Gözlemci görev raporunda bütçe aşılamaz (027 `scReport`).

## Hareket motoru (v208)
- 3B maçta görüntüyü `src/engine3d/hareket.js` (`AdoHareket`) üretir. Simülasyon (000) temasları `S.hc` günlüğüne yazar (`hcL`: vuruş, kontrol, sürme, kafa, müdahale, kurtarış; rastgele sayı çekmez, sonuç değişmez). Görüntü simülasyonun ~1,9 sn gerisinden gelir; bu yüzden adımlar, vuruş hazırlığı ve kaleci uçuşu temas anına göre geriye doğru planlanır. Top yalnız temasla yön değiştirir.
- Akış: `H.it(sim,hc)` her adımda, `H.an(T)` her karede (`H.P[i]` poz ve konum, `H.top`). 005'te `hmKay/hmKur` (ağırlık `HMX.w`, tekrar `S.rp.hb`), motorda `st.hm/st.hmW` (`HM9`). Ağırlık 1 iken eski düzeltme katmanları (ayak kilidi, IK, `oaTS`…) çalışmaz; onlar yalnız hareket motoru yokken ve hakem, yan hakem, top toplayıcı gibi motor dışı kişilerde kullanılır (v209). İkisini aynı anda düzeltmeye çalışma.
- Görünen bir hata varsa eski katmanlara yama ekleme: `node tools/hareket_test.js` ile ölç, nedeni `hareket.js`'te bul. Yeni temas türü eklenince hem `hcL` hem `temas()` sınıflaması güncellenir.
- Kurgu kesmesi atış öncesinde, ölü topun başında ve şut sonrasında yapılmaz (`hmKesilir`). Hakem kariyerinde karar penceresi pozisyon ekranda bitince açılır (`gecikme()`, 119 `abrGec`).

## İki kamera ve oyuncu isimleri (v210)
- v211: Kulübe açısı kullanıcı isteğiyle **şimdilik kapalı** (`KULUBE_ACIK=false`, engine_4 → `Ado3D.kulube`); tek açı Yayın, düğmeler “3B · 2B”. Kodu silme, istenmeden açma.
- Kullanıcı isteği: 3B maç yalnız iki açıdan izlenir: **Yayın** (`KAM`, `kamYayin`; geniş, yukarıdan yan kamera) ve **Kulübe** (`kamKulube`; teknik direktörün gözü, kendi kulübesinin önünde sabit; `st.kulTk` 0 ev, 1 deplasman). Yakın plan, tekrar kamerası, taktik/yüksek açı, yakınlaştırma ekleme. Hepsi `engine_4.js`'te; `R._camOverride` ve `R.anCam` (futbolcu anları) bunun dışındadır.
- Sahneler (gol, kart, değişiklik, korner, VAR, devre) açıyı değil yalnız bakılan yeri değiştirir: 005 `kamOdak` → `st.odak`; null ise top. Kadrajı değiştirince `tools/mac_goz.py`'nin “top kadraj dışı” satırına bak (v210: 3 tohumda 66/0/0 kare; yakın köşe korneri en zor yer).
- Başkan ve SD locası (`loca`) yayın açısını kullanır, cam çerçeve üstte kalır.
- Oyuncuların altında halka çizilmez (top sahibi, seçili, kart, karakteristik, yönetilen oyuncu dahil); geri getirme. `st.rings` yalnız sahadaki bir yeri gösterir (Pro'da önerilen konum, ortanın düşeceği yer).
- İsim ayarı `fk_isim_v210` = 'top' (yalnız topu olan, varsayılan) | 'hep' (herkes): 246 `isimHep()` ve 005'teki eşi aynı anahtarı okur; Ayarlar'da ve maçtaki Görünüm penceresinde seçilir. Yönetilen futbolcunun adı (Pro'da `__abRing` → `adlar`, anlarda `S.hero`) her iki seçenekte de yazar. Sarı isim yok.

## Temas ve sahneler (v209)
- Maç çekirdeğinde (000) temas yalnız oyuncu topa gerçekten yetişince olur: `AV_RCH` (0 = eski davranış), erişim sınırları `RC_V` vuruş, `RC_K` kontrol, `RC_H` kafa, `RC_G` kaleci; gövdeler `collide()` ile en az .64–.70 m ayrık. Değiştirince 30'ar maçla gol, şut, pas isabeti, faul karşılaştır (v209: 3,0 gol, 24 şut, %77 pas).
- Sahneler de `AdoHareket`'tedir: `sevinc(g)` golü ana kayda ekler, `sur(m)` sahneyi m adım sürer; kart, değişiklik, devre arası ve duraklama `dal(t,tip)` ile görüntü anından ayrılan dalda oynar, `don(D,t)` ile ana kayda dönülür. `git(i,{hak|x,y|cik})` oyuncuyu yürütür (hakeme, saha dışına). 005'te `hmDal/hmDalBit/hmGit/hmIki`.
- Jestler (`P[i].jest`, motorda `hmJest`) yalnız kol, gövde ve başı değiştirir; bacaklar motorundur (diz çökme, diz kayması, sıçrama hariç).
- Kayıt bitince (simülasyon kart/VAR için bekliyor) kök yol hızından sürdürülür (`taban`), veri gelince fark `r.G={t1:0}` ile ivmesi sınırlı kapanır (`gitAdim`). Konumu doğrudan düzeltme; hız sıçrar.
- Ekrandaki hakem `refAk` ile sıçramadan izlenir; kart, ekrandaki hakem oyuncunun yanına varınca çıkar.

## Transfer ekranı (v208)
- Kullanıcı isteği: sade ve süzgeçli. `245_v208_transfer_ekrani.js`: Oyuncu ara (`trTabs`: Pazar, Serbest, İzlediklerim) · Görüşmeler (`viewTrc`) · Tüm transferler (`viewTrl`). Varsayılan liste bütçeye uygun ve gelmek isteyenlerdir; başka süzgeç “Filtrele” içine girer, dışarıya düğme sırası ekleme. Boş bölüm çizilmez.
- `askPrice` pahalıdır (~0,3 ms): sıralama piyasa değeriyle yapılır, bedel yalnız gösterilecek satırlarda hesaplanır. Eski `trHTML`, `faHTML` ekranda kullanılmaz.

## Maç, plan ekranları ve olay sıklığı (v215)
- Maç yapay zekâsı (000) `YZ` anahtarıyladır: `opts.params.YZ===0` v214 davranışıdır, karşılaştırmada kullan. Hedef (maç başı): ~3 gol, 25 şut, 10 korner, %80 pas.
- `hareket.js` adım planı yol kesmesini (`kirQ`: devre dizilişi, santra) aşamaz; kesmede bitirilen plan `kg` ile oradan sürer. Tekrar ve sahneden dönüşte planı `geriSar`/`yenHedef` tazeler. Devre bitişi, diziliş değişmeden 4 adım önce işlenir (005 `dlFlush`, `DL.ht`). Kaleci yatay uçar; gol sevincinde 5–8 arkadaş golcüye koşar.
- Plan ekranları `252_v215_plan_ve_taktik.js`, sınıflar `p15-`: sezon öncesi planı (bölüm satırları + seçenekler + altta beklenen sonuç), taktik (açılır listeler + Diziliş · Talimatlar · Analiz · Kayıtlı), maç hazırlığı (Rakip · Özel plan · Duran toplar). Kullanıcı isteği: futbol menajerliği oyunu düzeni, düğme duvarı yok; yeni seçenek var olan bölüme satır olarak eklenir. `sz172Ok` düğmesinde `data-auto="1"` kalmalı (sınamalar basar).
- Küçük olaylar `253_v215_olay_seyreltme.js`: kullanıcı isteği “her gün bir şey olmasın”. Hayat olayları (EVENTS) ortak hakla en az 38 gün arayla; cevap istemeyen haberler dört haftada bir “Kısa notlar”da (`SY_NOT`); tekrarlayan istekler `SY_ARA`/`SY_TEK` aralıklarıyla. Yeni küçük haber eklerken bu tablolara yaz. Başkan ve SD haftada 1–2 karar alır (201 `want`).

## Saat, mevsim ve hava (v214)
- `251_v214_saat_mevsim_hava.js`. Veri `IKL` (`src/game/data/iklim.js`, elle düzenleme): 613 şehrin yeri, saat dilimi ve aylık iklim normalleri (NASA POWER, 2014–2023), kulüp→şehir. Üretim: `tools/iklim/` (`sehir.json`, `kulup_sehir.json` → `nasa_cek.js` → `normal.json` → `node tools/iklim/uret.js`). Yeni kulüp eklenince `kulup_sehir.json`'a da yaz ve yeniden üret. Hava canlı hava durumu değildir; normallerden, tarihe ve konuma bağlı üretilir (aynı gün hep aynı, yakın şehirler benzer).
- Hava için zar atma: gün `hvGun(s,ts)`, saat `hvSaat`, maç `hvMac(homeId,day)`, yerdeki kar `hvKar`, güneş `gunes(s,ts)`, mevsim `mevsim(s,ts)` (güney yarımkürede ters; tropikte yağmur/kurak). Maçta `S.wx` (096 `wxOf`) ve 3B ışık (`gokDurum(W,dk)`) aynı kaynaktandır.
- Maç saati `macSaati(homeId,day,tür)`: oyunun kendi programı (gerçek fikstür saati değil). Şehir adı görünmez `U+200B` ile sarılıdır (Roma kulübü / Roma şehri çeviride ayrılır); karşılaştırırken `slice(1,-1)`, sözlük anahtarı da işaretlidir.
- Oyun saati `GZ`/`G.gz`: gün 08:00'de başlar, ana sayfa açıkken ilerler, maçtan 1 saat önce durur; hiçbir şeyi engellemez, yalnız gökyüzü bandını (`gkGun`) yeniler, `render()` çağırma.
- 3B: `R.setHava(ad | gokDurum nesnesi)` → `gokKur` (güneş yönü, renk, bulut, yağış, kar, mevsim çimi); yayın maçında `window.ADO_GOK(dk)` ile dakika ilerledikçe değişir (005 `gokGun`), anlarda 235 `an3Gok`. 2B görünümde yağış `yagis2B`. Kar varken top turuncudur.
- Adoball simülasyonuna yalnız `wet`/`heavy` verilir (`__abWx`); `wind` ölçümde top hatası verdi (temassız top, saha dışı), düzeltmeden açma.

## Giriş ekranı, ayarlar, müzik (v213)
- Giriş ekranı kullanıcının seçtiği “C” tasarımıdır (kulüp merkezi): `248_v213_giris_ekrani.js`, `body.grs`, sınıflar `grs-`. Aynı dosyadaki `AYR` tablosu Ayarlar sekmesidir (ses, müzik, dil, görünüm, oyun); yeni genel ayarı bu tabloya ekle, ayrı pencere açma.
- Menü müziği `247_v213_muzik.js` (`MUZ`, `muz…`): dosya yok, Web Audio ile üretilir; maçta susar.
- Canlı sıralamada çevrim dışı oyuncu da kalır (`LB_OMUR` 1 yıl). MQTT sunucusu kaydı silerse görülen imzalı satırlar cihaz arşivinden (`fk_lider_arsiv_`) yeniden gönderilir; tam kalıcılık için Firebase gerekir.

## Diller (v213)
- Oyun Türkçe çizilmeye devam eder; `249_v213_dil.js` ekrana yazılan metni (DOM, öznitelik, canvas, Adoball iframe'i: `dilKur(win)`) sözlükten çevirir. Kod yazarken metni yine Türkçe yaz, `if(dil…)` ekleme. Metni ekrandan okuyup karar veren kod yazma (çevrilmiş olabilir), `data-` alanı kullan.
- Sözlük `tools/dil/<kod>.json`: anahtar Türkçe metin, değişken yerler `{}`; çeviride `{}` sırayla, `{0} {1}` numarayla, `{o}` sıra sayısı; `{}` ile numaralıyı karıştırma, sayıları eşit olsun. `node tools/dil/sozluk.js en` → `src/game/data/dil_en.js` (elle düzenleme) → derle.
- Yeni dil: `tools/dil/<kod>.json` + `sozluk.js <kod>` + manifestte 249'dan önce `@z game/data/dil_<kod>.js` + `DILLER` ve `DIL_AYAR` (yerel ayar, ay/gün, sıra sayısı, tek harfli başlıklar `harf`, maç etiketleri `mac`). Dosya sınırına dikkat: bir sözlük dosyaya ~0,55 MB ekler.
- Yeni metin yazınca İngilizcesini de ekle. Eksik bulma: `cikar.js` (kaynaktaki metinler), `birlesik.js en çıktı.txt <parçalar>` (`+` ile kurulan cümleler), `gez.js çıktı.json --dil en <profil>` ardından `kalan.js en çıktı.json` (ekranda Türkçe kalanlar), `cev.js en "metin"` (tek metin).
- Kişi, kulüp ve lig adları çevrilmez; soyadı sözcükle aynıysa (`Yüksek`, `Ateş`) `DIL_SOY` / `ksur` (U+2060) ve `KISA` korur.

## Seçimde sayfa yerinde kalır (v213)
- Kullanıcı isteği: listede alttaki bir şeyi seçince sayfa yukarı atlamasın. `250_v213_kaydirma.js` aynı ekran yeniden çizilince dokunulan öğeyi parmağın altında tutar; yeni ekrana geçirip başa dönmesi gereken düğme `KY_ATLA`'ya yazılır. Maç içi katmanları `innerHTML` ile değil `kyCiz(kap, html, anahtar)` ile çiz (aynı içerik yeniden çizilmez, iç kaydırma korunur).

## Akış ve büyük anlar (v206)
- `244_v206_akis_ve_buyuk_anlar.js`. **DEVAM sonraki olaya gider** (`akIlerle`): futbolcu, yardımcı, gözlemci, doktor, hakem. Yeni bir mesaj oyuncudan iş bekliyorsa `akMesajMi`'ye ekle, yoksa atlanır. Gün gün ilerleme `setsGet().adim='gun'` ya da `akGun` düğmesi; `mdGo`, tatil (`HOL5`) ve oda eskisi gibi tek gün yürür. Atlanan günlerin özeti `AK_OZ`.
- Haftalık masa (başkan, SD): kararlar kuyrukta birikir, `akKarar()` cumartesi, 4 kararda ya da acil işte (`acil`, `info`, `g:'el'`) durdurur; `masaAc` hepsini tek pencerede gösterir. Yeni acil karara `acil:1` ver.
- Sahneler: `anTara` kupa, kulüp, gol ve maç farkını `G.an` ile bulur, `anEkle(tip,{…})` sıraya koyar, `anMetin` metni verir. Eski kayıtta geçmiş olaylar için sahne açılmaz. Ses `bdcSnd` ayarına uyar.
- Futbolcu yalnız 16 yaşında başlar (`PL_YAS`, süper amatör A takımı; `tryLg()`). 12 yaş başlangıcı kullanıcı isteğiyle kapatıldı (v207), geri getirme; u14/u16 ligleri ve ilgili kod yalnız eski kayıtlar (ve kapalı oda sistemi) için durur.

## Canlı sıralamada oyuncu profili (v203)
- `241_v203_oyuncu_karti.js`: satıra dokununca kulüpler, sezonlar (maç, gol, asist, ortalama reyting), kupalar, transferler ve değer geçmişi. Kart tablo satırından ayrı saklanır, yalnız dokununca indirilir: Firebase `kart/<meslek>/<uid>` = {t, j: JSON metni, <12000 karakter}, MQTT `adofk1/kart1/<meslek>/<kimlik>` (satırla aynı imza). Alan eklenirse hem `oyYap` hem `oyGecerli` değişir; gelen metin `oyAd` + `esc` dışında ekrana yazılmaz.
- Tabloda hangi kariyer duruyorsa kart da onundur (`fk_kart_v1`, `oyYay`). Tablodan çıkınca ve hesap silinince kart da silinir.
- Geçmişe yeni yazılanlar: `h.kp` (kupa maçları), `h.gb` (yöneticinin G,B,M,gol sayıları), `h.sr` (sıra), `h.no` (hakem notu), görevden sezon içinde ayrılınca kayıt; `G.ktx` kendi transferleri. Eski kayıtlarda bunlar yoktur, uydurma.
- `.tmk` içindeki adlar oyundaki oyuncu/kulüp sayfalarına bağlanmaz (gerçek futbolcuyla aynı adı alan kullanıcılar için).

## Görünüm: tek 3B motor (v199)
- Kullanıcı isteği: elle çizilmiş/afiş görünümü ve heykel modeller beğenilmedi, kaldırıldı; geri getirme. Bütün meslekler ve futbolcu anları aynı motoru (`engine_4.js`, `Ado3D`) kullanır. Benzer oyunlardan ayrışma sürer: dört renkli düğmeli standart düzene dönme.
- Motorun ışığı `HAVA` tablosudur (altin, gunduz, bulut, gece): `R.setHava(ad)` ya da oluşturmada `window.ADO_HAVA`. Maçın havasını `havaSec(takım, takım, wx)` (235) belirler: aynı maç her görünümde aynı saatte oynanır. Kullanıldığı yerler: 235, 101 (`f3Build`), 113 (`abSetup`) → Adoball 005.
- `235_v199_an_sahnesi.js`: anlar motorla çizilir. Koordinat: an x → motor z, an y → motor x = 105−y (`an3X`). Fizik okunur, yazılmaz; durumdan aksiyona geçiş `an3Olay` (vuruş 18, kaleci 1/2, kafa 11, müdahale 12…). Kamera `AN3_K`/`GKC`, kaydırılmış izdüşüm `R.anCam={eye,at,fov,kx,ky}` ile `proj()` ve motor aynı noktayı verir; üst katman (çizgi, ad) `mgDraw`'da 2B kalır. WebGL yoksa, hata olursa ya da Ayarlar'dan “Sade (2B)” seçilirse (`af_gorunum_v198`='duz') eski `drawPlayer` çizimi çalışır; ikisini de bozma.
- `setMatch({keep:1,…})` renk, ad ve hava aynıysa stadı yeniden kurmaz. Vuruş aksiyonunda `d[11]` fizikte topun ayaktan çıktığı andır.

## “Topa vur” kontrolü (v198)
- `234_v198_topa_vur.js`: `ctlCfg().duzen` 'vur' (varsayılan) | 'tus' (eski düğmeler). Çizgi → `tvCizgi` (hız, uzunluk, eğri) → `tvPlan` (şut/pas/uzun/duran top) → `tvUygula`. Ekrandaki çizgi yönü = topun ekrandaki yönü (`tvSaha`, izdüşümün tersi). Falso yalnız eğri > %10 ise; düz çizgiye falso ekleme. İpucu ve öğretici metinleri iki düzene göre ayrı (`tvIpucu`, `v154TutFill`): yeni senaryo `h` metni düğme adı içerirse çizerek düzende o cümle atılır.
- Çizerek şutun fiziği `fzVurHes` (229): temas kayması (ox, oy) hızdan alıp dönüşe verir; sert ve ortadan vuruş yalpalar. Önizleme de onu kullanır. Koşu ağırlığı `v198Mom` (172). Ağ düzlemi `fzAgY` motorun eğik ağıyla (`netBack`) aynıdır, 45 cm esner; birini değiştirince ötekini de değiştir.
- `node tools/an_test.js --fizik` hem top fiziğini (`fzSina`) hem kontrolü (`tvSina`) sınar.

## 3B maçta görünen hareket (v199)
- Ölç, sonra değiştir: `tools/mac_goz.js` + `tools/mac_goz.py` (teknik direktör yayını: ayak kayması, ani dönüş, tek karelik top/gövde sıçraması, topun kadrajdan çıkması; vuruşta ayak–top uzaklığı) ve `tools/an_goz.js` (futbolcu anları). Tohum rastgeleliği sabitler ama açılış zamanlaması yüzünden iki koşu birebir aynı değildir; türlere göre ortalamaları karşılaştır.
- Basan ayak aksiyonlarda da kilitlenir (`fkAk`, `fkTop`); görünen yön en çok 13 rad/sn döner; vuruşta top, motor topunun yolunu çıkış anından izler (`oaTS`).
- Maç motorunda sekme `blSek` (000): hız, iniş açısı ve dönüş; öngörüler de onu kullanır. Değişince `tools/mac_test.js` ile önce/sonra karşılaştır.

## Kramponlar ve 3B mağaza (v196)
- `src/engine3d/krampon.js` (`window.AdoKrampon`): 9 model, 22 seri (`KAT`; anahtarlar `SHOP.krampon.items` ile aynı), desenler, ağ üretimi, küçük resim (`resim`). Motor betikleri oyun parçalarından sonra yüklenir: parçalar AdoKrampon'u yalnız çalışma anında kullanır. Gerçek marka/logo benzetmesi yapma.
- `230_v196_kramponlar.js`: etki tablosu `KR_E`, durum `G.p.kr={id,r,om,oz}` (`krOf()` eski kaydı taşır), `krC(C,'s|p|h|k|g|z')` an motorundaki tek etki kapısı (012, 172, 229), eskime `krAsin` (mrFinish'te). Etki yalnız ayaktaki kramponundur. Yeni seri: `KAT` + `SHOP.krampon.items` + `KR_E` + `231`'de `MZ_RAF`/`MZ_KAIDE`.
- 3B maç: `f3Look`/`abLook` → `bt` → Adoball `buildR3Players` → motor `buildLook`; diğer oyuncularınki `AdoKrampon.rast(ada bağlı)`. Gövde ağındaki ayak üçgenleri indeks sonuna alınır (`krSirala`), yakın planda yerine krampon ağı çizilir (`krAg`).
- `231_v196_magaza_3b.js`: gezilen mağaza (`mzAc`, kendi WebGL2 sahnesi, `Ado3D.figur` ile futbolcu). Modlar: gez, incele, sut, liste, satici. Deneme vuruşu `mzSutHes` = `heroShoot` formülü; orada değişirse burada da değiştir. Kapanınca bağlam bırakılır.

## Akıcı görüntü (v197)
- Futbolcu anları: `232_v197_akici_gorunum.js` yalnız görünüm katmanıdır; fizik 1/120 adımla aynen çalışır. Çizimden önce ara değerli ve birbirinden ayrılmış konumlar geçici yazılır, çizimden sonra `finally` ile geri alınır. Çizimde konumu fizikten okuyan yeni kod `mgDraw` içinde olmalı. Duran topta futbolcu topa koşar (`S.run`), güç ve nişan bırakma anındaki gibi kalır.
- 3B yayın "kurgu"su (`KG`, 005): maç süresi görüntü hızlandırılarak değil, sakin bölümler kısa kararmayla atlanarak tutulur. Geçiş bitince simülasyon bekler, görüntü son `KG_LD` sn'yi doğal hızda oynayıp yetişir (`KG.ld`); bu sırada simülasyon görüntüden ~3 sn öndedir: canlı görünümde `sim.mode==='dead'` okuyan kod `dlOl()` ile de sınanmalı. Görünmeden geçen aksiyonları `R.gkPrune`, eski top teslimini `kgTop` temizler.
- Ölü topta maç saati tek seferde sıçrar (`sim.jmp`); geçen gerçek süre `viewT` farkıyla değil `offAt()` payıyla (ör. `obE`) hesaplanır.
- 3B gövde ayrımı `engine_4.js` `SP_ON` bloğundadır (yalnız görüntü).
- v212: kurgu geçişi ekranda atak sürerken yapılmaz. Karar simülasyonun anına değil, ekrandaki andan simülasyona kadarki kayda bakar (`kgSakin`, `KGR`); geçiş atağın 5 sn öncesine iner (`KG_LD`, `kgPay`).
- Maç pencereleri telefonda kendi içinde kayar ve düğmeleri altta sabittir (`#halftime-overlay`). `overflow:hidden` kartı esnek sütunun çocuğu yapma: Safari'de küçülüp düğmeyi keser. Yeni pencereyi 393×793, 360×640 ve 852×393'te dene.

## Menü (v194)
- Tek menü klasik menüdür (`navCats`: Genel, Takım, Transfer, Rekabet, Kulüp, Kariyer…). "Sade menü" kullanıcı isteğiyle tamamen kaldırıldı; geri getirme, ikinci bir menü düzeni ekleme. Eski kayıtlardaki `setsGet().ui` yok sayılır.
- Bilgisayar (≥1000px): kenar çubuğu (`navHTML`, 054). Telefon/tablet: `228_v194` alt çubuğu (`html.alt-cubuk`: Ana sayfa · meslek · DEVAM · Lig · Menü) ve Menü penceresinde aynı kategoriler, tek seferde biri açık. Yeni ekran için yalnız `navCats`'e eklemek yeter.

## Yayın
Değişiklikten sonra: `bash build.sh` → `node tools/smoke.js` → commit/push. Kullanıcı dosyayı isterse `dist/futbol-kariyeri.html`'i `SendUserFile` (`display: attach`) ile gönder; artifact olarak yayımlanabilir (16 MB sınırı; derleme 16.000.000 baytı aşarsa durur).
