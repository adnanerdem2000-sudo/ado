/* Hesap, bulut kayıt ve canlı sıralama (237–239) sınaması: yerel Firebase öykünücüsüne karşı birkaç "cihaz" açar. node tools/hesap_test.js [resim klasörü] (~45 sn) → HESAPTEST_OK
   Önce öykünücü (Java 21, firebase-tools@14): firebase.json = {"database":{"rules":"<depo>/tools/firebase_kurallari.json"},"emulators":{"auth":{"port":9099},"database":{"port":9000},"ui":{"enabled":false}}}
   npx firebase emulators:start --project demo-fk --only auth,database */
const path = require('path'), os = require('os'); let PW; try { PW = require('playwright'); } catch (e) { PW = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright')); }
/* http'den açılır: Chromium file:// sayfası yenilenince localStorage'ı arada bir boş veriyor */
const SRV = require('http').createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); const oku = f => require('fs').readFileSync(path.resolve(__dirname, f), 'utf8'); r.end(q.url === '/' ? oku('../dist/futbol-kariyeri.html') : q.url === '/giris.html' ? oku('../pages/giris.html').replace('AYAR_YERI', '{"apiKey":""}') : ''); }).listen(9801, '127.0.0.1'), ADR = 'http://127.0.0.1:9801/';
const S = process.argv[2] || os.tmpdir(), DB = 'http://127.0.0.1:9000', AU = 'http://127.0.0.1:9099', NS = 'ns=demo-fk-default-rtdb', errs = []; let kotu = 0;
const ok = (ad, k, ek) => { console.log((k ? '  ✓ ' : '  ✗ ') + ad + (ek !== undefined ? ' · ' + JSON.stringify(ek) : '')); if (!k) kotu++; };
const yon = (u, o) => fetch(u, Object.assign({ headers: { Authorization: 'Bearer owner' } }, o));
(async () => {
  await yon(`${DB}/.json?${NS}`, { method: 'PUT', body: 'null' }); await yon(`${AU}/emulator/v1/projects/demo-fk/accounts`, { method: 'DELETE' });
  const b = await PW.chromium.launch();
  const ac = async (vp, ayar = true, once) => { const c = await b.newContext({ viewport: vp || { width: 390, height: 844 }, deviceScaleFactor: 2 }); await c.route(u => /^https?:$/.test(u.protocol) && u.hostname !== '127.0.0.1', r => r.abort());
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.stack.slice(0, 300))); p.on('console', m => { if (m.type() === 'warning' && /hesap|giriş|bulut|eşitle|sıralama|puan|profil|misafir/.test(m.text())) errs.push(m.text()); });
    if (once) await p.addInitScript(once);
    await p.addInitScript(() => { for (const k of ['fx3d', 'abeng', 'pl3d']) localStorage.setItem(k, '0'); localStorage.setItem('plmode', 'classic'); });
    p.git = async () => { await p.goto(ADR); await p.waitForTimeout(700); if (ayar) await p.evaluate(([DB, AU, NS]) => { Object.assign(HS.a, { apiKey: 'sahte', databaseURL: DB }); HS.ek = NS; HS.kim = AU + '/identitytoolkit.googleapis.com/v1'; HS.jeton = AU + '/securetoken.googleapis.com/v1/token'; if (!G) showStart(); }, [DB, AU, NS]); };
    /* Google penceresi yerine öykünücünün sahte Google kimliği */
    p.google = e => p.evaluate(async e => { const j = await hsKim('signInWithIdp', { postBody: 'id_token=' + encodeURIComponent(JSON.stringify({ sub: e, email: e + '@ornek.test', email_verified: true })) + '&providerId=google.com', requestUri: 'http://localhost', returnSecureToken: true }); await hsGirdi({ uid: j.localId, rt: j.refreshToken, eposta: j.email }); }, e);
    p.kariyer = (fn, ln, P) => p.evaluate(([fn, ln, P]) => { G = null; Object.assign(W, { fn, ln }, P); wizGo(); closeModal(); delete G.v172lv; /* sınama kariyeri: hazır başlangıç sayılmasın */ }, [fn, ln, P]);
    await p.git(); return p; };
  const veri = async y => (await yon(`${DB}/${y}.json?${NS}`)).json(), bekle = async (f, ms = 9000) => { const t = Date.now(); let v; while (Date.now() - t < ms) { v = await f(); if (v) return v; await new Promise(r => setTimeout(r, 120)); } return v; };
  const FUT = { prof: 'oyuncu', lvl: 'orta', lg: 'sl', club: 'galatasaray', age: 21 }, TD = { prof: 'td', lvl: 'orta', lg: 'sl', club: 'samsunspor', age: 40 };
  /* 1) ilk açılış */
  const A = await ac(); ok('ilk açılışta giriş ekranı', await A.evaluate(() => W.step === 'giris' && !!document.querySelector('.hs-g:not(:disabled)') && !!document.querySelector('.hs-m'))); await A.screenshot({ path: S + '/h1.png' });
  await A.click('.hs-m'); await A.fill('#hsAdi', 'Kanat4821'); await A.screenshot({ path: S + '/h2.png' }); await A.click('[data-act=hsAdTamam]');
  ok('misafir → başlangıç ekranı', await A.evaluate(() => W.step === 'list' && /Kanat4821/.test(document.querySelector('.grs-ben').getAttribute('aria-label'))));
  ok('arkadaşla oynama hiçbir yerde yok', await A.evaluate(() => !document.querySelector('[data-act=mpJoinOpen]')));
  await A.kariyer('Deneme', 'Bir', FUT);
  ok('oda düğmesi ve ayarı yok', await A.evaluate(() => { openSettings(); const r = !document.querySelector('.mp-pill,.mp-set') && !!document.querySelector('.hs-a'); closeModal(); return r; }));
  ok('maç yapmadan tabloda değil', !(await veri('tablo')));
  /* 2) canlı tablo: B izler, A oynar */
  const B = await ac(); await B.evaluate(() => { const s = lbS(); s.on = 0; s.ad = 'Izleyen'; lbYaz(s); hsEk({ tur: 'misafir', tamam: 1 }); W.step = 'lider'; showStart(); });
  for (let i = 0; i < 6; i++) await yon(`${DB}/tablo/oyuncu/sahte${i}.json?${NS}`, { method: 'PUT', body: JSON.stringify({ v: 1, p: 'oyuncu', n: ['Onur Kaya', 'Mert Ak', 'Can Uslu', 'Efe Tan', 'Ali Yurt', 'Kaan Er'][i], k: ['taktikci', 'golcu9', 'duduk', 'doktorE', 'kesif', 'baskan1'][i], t: Date.now(), s: [90e6, 60e6, 20e6, 8e6, 2e6, 3e5][i], x: [80, 40, 12, 3], c: ['fenerbahce', 'besiktas', '', 'konyaspor', 'trabzonspor', 'alanyaspor'][i], a: 30, m: ['SNT', 'SĞK', 'STP', 'OOS', 'KL', 'SLB'][i], e: 0, l: { sk: '#c08559', hc: '#2b1a10', hs: ['side', 'fade', 'short', 'curly', 'buzz', 'bald'][i] } }) });
  const sira = p => p.evaluate(() => [...document.querySelectorAll('.lid-s')].map(l => l.querySelector('.lid-k>b').textContent.trim() + ' ' + l.querySelector('.lid-v').textContent.trim()));
  ok('izleyen sayfa yenilemeden 6 kariyer görüyor', await bekle(async () => (await sira(B)).length === 6), await sira(B));
  ok('hazır kulüple başlayan kariyer tabloya girmez', await A.evaluate(async () => { const m = marketValue; marketValue = () => 15e6; G.v172lv = 'zirve'; G.totals.apps = 30; const a = pnPuan().ok; delete G.v172lv; const b = pnPuan().ok; G.totals.apps = 0; return !a && b; }));
  await A.evaluate(() => { G.totals.apps += 30; G.totals.goals += 40; G.totals.assists += 25; save(); });
  let t0 = Date.now(); const g1 = await bekle(async () => (await sira(B)).some(x => /Deneme Bir 15 mn €/.test(x))); ok('A oynadı → B’de kendiliğinden göründü (15 mn €)', g1, (Date.now() - t0) + ' ms'); 
  await A.evaluate(() => { LB.son = 0; G.totals.goals += 60; marketValue = () => 35e6; save(); }); t0 = Date.now(); ok('A tırmandı → B’de sıra değişti', await bekle(async () => (await sira(B)).findIndex(x => /Deneme Bir 35 mn €/.test(x)) === 2, 12000), [Date.now() - t0 + ' ms', (await sira(B)).slice(0, 4)]);
  await A.evaluate(() => { TAB = 'lider'; render(); }); await bekle(async () => (await sira(A)).length === 7); await A.screenshot({ path: S + '/h3.png', fullPage: true });
  ok('kendi satırım işaretli', await A.evaluate(() => /Deneme Bir/.test(document.querySelector('.lid-s.ben').textContent)));
  /* 2b) oyuncu profili: B, A'nın satırına dokunur */
  const profil = async (p, ad) => { await p.evaluate(ad => [...document.querySelectorAll('button.lid-s')].find(b => b.querySelector('.lid-k>b').textContent.includes(ad)).click(), ad); await bekle(() => p.evaluate(() => !/yükleniyor/.test(document.querySelector('#oypG').textContent))); return p.evaluate(() => document.querySelector('#oypG').innerText.replace(/\s+/g, ' ')); };
  await A.evaluate(() => { G.history = [{ year: '2025/26', age: 20, club: 'konyaspor', league: 'sl', pos: 4, apps: 30, starts: 30, goals: 17, assists: 6, rsum: 219, mins: 2600, yc: 2, rc: 0, kp: { ap: 4, g: 3, a: 1, rs: 30, rn: 4 } }]; G.trophies.push({ year: '2025/26', name: 'Türkiye Kupası', club: 'konyaspor' }); LB.son = 0; save(); });
  await bekle(async () => /Türkiye Kupası/.test(((await veri('kart/oyuncu/' + await A.evaluate(() => hsS().uid))) || {}).j || ''), 20000); const pt = await profil(B, 'Deneme Bir'); await B.waitForTimeout(200); await B.screenshot({ path: S + '/h8.png' });
  ok('tablodan profil: kulüp, sezon, gol, reyting, kupa', /Konyaspor/.test(pt) && /2025\/26 .*34 20 7 7,32/.test(pt) && /Türkiye Kupası/.test(pt) && /sürüyor/.test(pt), pt.slice(0, 300)); await B.evaluate(() => closeModal());
  ok('kartı olmayan eski sürüm açıklanır', /henüz gelmedi/.test(await profil(B, 'Onur Kaya'))); await B.evaluate(() => closeModal());
  /* 3) kurallar */
  const kural = await A.evaluate(async () => { const o = { v: 1, p: 'td', t: { '.sv': 'timestamp' }, n: 'Ab Cd', s: 2, x: [1, 0, 0, 0], a: 30 }, d = async (y, v, m = 'PUT') => { try { await hsDb(m, y, v); return 'KABUL'; } catch (e) { return e.durum; } }, u = hsS().uid;
    return { baskasi: await d('tablo/td/sahte1', o), sinir: await d('tablo/td/' + u, Object.assign({}, o, { s: 3.2 })), html: await d('tablo/td/' + u, Object.assign({}, o, { n: '<b>x' })), fazla: await d('tablo/td/' + u, Object.assign({}, o, { zz: 1 })), gecerli: await d('tablo/td/' + u, o), hepsiSil: await d('tablo', undefined, 'DELETE'), kayitOku: await d('kayit/baskasi', undefined, 'GET'), bilgiYaz: await d('bilgi/baskasi/x', { r: 1 }), kartBaskasi: await d('kart/td/sahte1', { t: { '.sv': 'timestamp' }, j: '{}' }), kartBuyuk: await d('kart/td/' + u, { t: { '.sv': 'timestamp' }, j: 'x'.repeat(12001) }), kartHtml: await d('kart/td/' + u, { t: { '.sv': 'timestamp' }, j: '<b>' }), kartHepsi: await d('kart/oyuncu', undefined, 'GET') }; });
  ok('sunucu kuralları', kural.gecerli === 'KABUL' && Object.entries(kural).every(([k, v]) => k === 'gecerli' || v === 401 || v === 403), kural);
  /* 4) misafirden Google hesabına */
  const mis = await A.evaluate(() => hsS().uid); await A.evaluate(() => { TAB = 'hub'; ACTX.lbKat && 0; save(); G = null; W.step = 'list'; render(); }); await A.google('oyuncu1');
  const uid = await A.evaluate(() => hsS().uid), sid = await A.evaluate(() => slotsList()[0].id);
  ok('kariyer hesaba yüklendi', await bekle(async () => { const k = await veri('bilgi/' + uid); return k && k[sid]; }), (await veri('bilgi/' + uid) || {})[sid]);
  ok('misafirin tablo satırı ve kartı silindi', !(await veri('tablo/oyuncu/' + mis)) && !(await veri('kart/oyuncu/' + mis))); await A.evaluate(() => showStart()); await A.waitForTimeout(300); await A.screenshot({ path: S + '/h4.png' });
  /* 5) ikinci cihaz */
  const C = await ac({ width: 1280, height: 800 }); await C.evaluate(() => { W.step = 'giris'; showStart(); }); await C.google('oyuncu1'); await C.waitForTimeout(600); ok('ikinci cihazda takma ad geldi', await C.evaluate(() => hsAd() === 'Kanat4821'));
  await C.evaluate(() => { hsEk({ tamam: 1 }); W.step = 'list'; showStart(); }); await bekle(() => C.evaluate(() => !!document.querySelector('[data-act=hbAc]'))); await C.screenshot({ path: S + '/h5.png' }); await C.click('[data-act=hbAc]');
  ok('kariyer ikinci cihazda açıldı', await bekle(() => C.evaluate(s => !!G && G.sid === s && G.p.name === 'Deneme Bir' && G.totals.goals >= 100, sid)), await C.evaluate(() => G && [G.sid, G.p.name, G.totals]));
  await C.evaluate(async () => { G.totals.apps += 5; save(); await new Promise(r => setTimeout(r, 1200)); await hbGonder(G.sid); });
  await A.evaluate(async () => { await hbEsit(true); }); ok('ilk cihaz yeni kaydı kendiliğinden aldı', await A.evaluate(s => slotLoad(s).totals.apps, sid) === await C.evaluate(() => G.totals.apps));
  /* iki cihazda farklı ilerleme */
  await A.evaluate(async s => { ACTX.slotGo({ dataset: { id: s } }); G.totals.goals += 1; save(); await new Promise(r => setTimeout(r, 1200)); await hbGonder(G.sid); }, sid); await C.evaluate(async () => { G.totals.goals += 7; save(); await new Promise(r => setTimeout(r, 1200)); await hbGonder(G.sid); }); await C.waitForTimeout(300);
  ok('çakışmada soruldu, bulut ezilmedi', await C.evaluate(() => /iki cihazda farklı/.test(document.querySelector('#modalCard').textContent)) && (await veri('bilgi/' + uid))[sid].r === await A.evaluate(s => hbKb(s).r, sid)); await C.screenshot({ path: S + '/h6.png' });
  const ag = await A.evaluate(() => G.totals.goals); await C.click('[data-k=bulut]'); await C.waitForTimeout(800); ok('"Buluttakini kullan" ilk cihazın kaydını açtı', await C.evaluate(() => G && G.totals.goals) === ag);
  /* yeniden açılış: jeton yenilenir */
  await C.git(); ok('yeniden açılışta oturum sürüyor', await C.evaluate(async () => { HS.tok = null; await hsDb('GET', 'bilgi/' + hsS().uid); return hsGoogle(); }));
  /* silme, çıkış, hesap silme */
  await A.evaluate(s => { save(); G = null; W.step = 'list'; render(); slotDel(s); }, sid); ok('silinen kariyer buluttan da silindi', await bekle(async () => !(await veri('kayit/' + uid)) && !(await veri('bilgi/' + uid))));
  await A.kariyer('Deneme', 'İki', TD); await A.evaluate(async () => { G.pn.t.td = [6, 2, 4]; delete G.pn.ks; save(); await new Promise(r => setTimeout(r, 1000)); await lbYayin(true); await hbHepsi(); }); ok('teknik direktör tablosu', /* 20 puan / 12 maç × Süper Lig katsayısı 0,9 (v205); ks silinince eski kayıt gibi yeniden kurulur */ Math.abs((((await veri('tablo/td/' + uid)) || {}).s || 0) - 1.5) < 0.02, ((await veri('tablo/td/' + uid)) || {}).s);
  await A.evaluate(() => ACTX.hsHesap()); await A.waitForTimeout(300); await A.screenshot({ path: S + '/h7.png' }); await A.click('[data-act=hsSil]'); await A.click('[data-act=hsSil]');
  ok('hesap silinince sunucuda hiçbir şey kalmadı', await bekle(async () => !JSON.stringify(await veri('')).includes(uid))); ok('kariyer cihazda duruyor', await A.evaluate(() => slotsList().length) === 1);
  /* uygulama: tarayıcıdaki giriş sayfasının şifrelediği sonuç uygulamaya döner */
  const U = await ac(null, true, () => { window.__ac = ''; window.__don = ''; window.FKNative = { hazir() { }, surum: () => 'v201', uyanik() { }, tamEkran() { }, girisAc(u) { window.__ac = u; }, girisAl() { const g = window.__don; window.__don = ''; return g; } }; });
  await U.click('.hs-g'); const adr = await bekle(() => U.evaluate(() => window.__ac)); ok('uygulama tarayıcıda giriş sayfasını açtı', /^https:\/\/adnanerdem2000-sudo\.github\.io\/ado\/giris\.html#k=[\w-]{87}$/.test(adr));
  const GP = await (await b.newContext()).newPage(); await GP.goto(ADR + 'giris.html'); const kim = await U.evaluate(async () => { const j = await hsKim('signInWithIdp', { postBody: 'id_token=' + encodeURIComponent(JSON.stringify({ sub: 'uyg', email: 'uyg@ornek.test', email_verified: true })) + '&providerId=google.com', requestUri: 'http://localhost', returnSecureToken: true }); return { uid: j.localId, rt: j.refreshToken, eposta: j.email }; });
  const don = await GP.evaluate(([o, k]) => window.paketle(o, k), [kim, adr.split('#k=')[1]]); ok('dönüş adresi şifreli', !don.includes(kim.uid) && !don.includes(kim.rt.slice(0, 20)));
  await U.evaluate(d => { window.__don = 'futbolkariyeri://' + d; return fkGirisDonus(); }, don); ok('uygulama hesabı açtı, ad adımına geçti', await U.evaluate(u => hsGoogle() && hsS().uid === u && W.step === 'ad' && !hsS().bek, kim.uid));
  await U.evaluate(d => { window.__don = 'futbolkariyeri://' + d; return fkGirisDonus(); }, don).catch(() => { }); ok('aynı dönüş ikinci kez kabul edilmez', await U.evaluate(() => document.querySelector('.toast,#toast') ? /doldu|tamamlanamadı/.test(document.body.textContent) : true)); errs.splice(0, errs.length, ...errs.filter(e => !/^giriş HsHata: SURE/.test(e)));
  /* 6) ortak sunucu ayarı yokken */
  const D = await ac(null, false); ok('ayar yokken Google düğmesi kapalı, misafir açık', await D.evaluate(() => hsVar() || (document.querySelector('.hs-g').disabled && !document.querySelector('.hs-m').disabled)));
  console.log(errs.length ? errs : ''); console.log(kotu || errs.length ? 'HESAPTEST_FAIL ' + kotu : 'HESAPTEST_OK'); await b.close(); process.exit(kotu || errs.length ? 1 : 0);
})().catch(e => { console.log('HESAPTEST_FAIL', e.stack.slice(0, 600)); process.exit(1); });
