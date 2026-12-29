#!/usr/bin/env node
/* Futbolcu anları testi (pozisyon modu, 012/168/229): derlenmiş oyunu headless Chromium'da açar, futbolcu kariyeri başlatır ve her senaryoyu
   (PZ_SCL) görüntüsüz, 1/120 sn adımlarla bir bota oynatır. Sonuç dağılımını, şut/gol/kurtarış oranlarını ve top tutarlılığını (ışınlanma, NaN,
   havada enerji artışı) ölçer. Aynı tohumla iki sürüm karşılaştırılabilir.
   Kullanım: node tools/an_test.js [--file dist/futbol-kariyeri.html] [--n 60] [--oz 70] [--guc 70] [--sc f_ceza,g_kurtar] [--rapor x.json] [--fizik]
     --sut 0.75: şut gücü sabit (0 = 0,15-0,90 arası rastgele)
     --ek 'js': oyun açıldıktan sonra sayfada çalıştırılır (ayar denemesi), --iz: sahiplik/vuruş izleri
     --oz: oyuncunun bütün özellikleri, --guc: iki takımın gücü, --fizik: yalnız top fiziği sınamaları (v195)
   Son satır ANTEST_OK ya da ANTEST_HATA. */
'use strict';
const path = require('path'), fs = require('fs');
function loadPlaywright() { try { return require('playwright'); } catch (e) { } return require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright')); }
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const FIZ = args.includes('--fizik'), IZ = args.includes('--iz');
const FILE = path.resolve(__dirname, '..', opt('--file', 'dist/futbol-kariyeri.html')), N = +opt('--n', 60), OZ = +opt('--oz', 70), GUC = +opt('--guc', 70), SC = opt('--sc', ''), RAP = opt('--rapor', ''), TOH = +opt('--tohum', 1), PAR = +opt('--par', 3), EK = opt('--ek', ''), SUT = +opt('--sut', 0);

/* sayfada çalışan bot ve ölçüm */
function sayfa({ ids, N, OZ, GUC, TOH, SUT }) {
  const seed = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const R0 = Math.random, out = {}, hata = [];
  const xs = Object.values(CLUBS).filter(c => c && c.c1), us = Object.assign({}, xs[3], { str: GUC }), opp = Object.assign({}, xs[9], { str: GUC });
  const bas = (b, v) => { if (v && !IN.btn[b]) { IN.btn[b] = true; IN.t0[b] = 0; IN.q.push({ b, type: 'd' }); } else if (!v && IN.btn[b]) { IN.btn[b] = false; IN.q.push({ b, type: 'u', hold: 0.3 }); } };
  const dok = b => { IN.q.push({ b, type: 'd' }); IN.q.push({ b, type: 'u', hold: 0.05 }); };
  const joy = (x, y) => { const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } IN.jx = x; IN.jy = y; };
  function bot(S, B) {
    const b = S.ball, h = S.hero, o = b.owner, near = L => { let m = 99, e = null; for (const x of L) { const d = Math.hypot(x.x - h.x, x.y - h.y); if (d < m) { m = d; e = x; } } return [m, e]; };
    if (S.phase !== 'play') return;
    const ctx = mgCtx();
    if (ctx === 'gk') {
      if (S.mode === 'air') { const D = S.drop; if (D && Math.hypot(D.x - 34, D.y) < 9) { joy(D.x - h.x, D.y - h.y); if (Math.hypot(b.x - h.x, b.y - h.y) < 1.3 && b.z < 2.8 && !B.tt) { B.tt = 1; dok('a'); } } else joy(0, 0); return; }
      if (!o && b.kind === 'shot' && b.vy < -4 && b.last && b.last.side === 'opp') { if (B.r == null) B.r = 0.16 + Math.random() * 0.12; B.r -= 1 / 120; if (B.r <= 0 && !B.d) { const t = (b.y - h.y) / -b.vy, x = b.x + b.vx * t; if (t < 0.5) { B.d = 1; const dx = x - h.x; joy(Math.abs(dx) > 0.9 ? Math.sign(dx) : 0, 0); if (Math.abs(dx) > 0.9) dok('a'); } } return; }
      if (S.pz && S.pz.id === 'g_libero' && !B.c) { B.c = 1; dok('b'); } joy(0, 0); return;
    }
    if (ctx === 'set') {
      if (S.kicked) return;
      if (S.type === 'korner' || S.ck === 'take') { if (S.live > 0.6) bas('a', S.charge < 0.68); return; }
      const tx = 34 + B.yon * (S.type === 'penalti' ? 2.6 : 2.7), tz = S.type === 'penalti' ? 0.8 : 1.6; joy(clamp((tx - S.aim.x) * 2, -1, 1), clamp((S.aim.z - tz) * 2, -1, 1));
      if (S.live > 1.6) { if (S.charge < 0) { joy(0, 0); bas('a', true); } else { joy(0, 0); if (S.charge > 0.55) bas('a', false); } } return;
    }
    if (S.mode === 'air') { const D = S.drop; if (D && S.kicked) { joy(D.x - h.x, D.y - h.y); const dh = Math.hypot(b.x - h.x, b.y - h.y); if (dh < 2.2 && b.z < 3.1 && b.vz < 0 && !B.j) { B.j = 1; joy(B.yon * 0.8, S.ck === 'def' ? 0.5 : -0.2); dok('a'); } } else joy(0, 0); return; }
    if (S.mode === 'def' || S.mode === 'cp') {
      const T = o && o.side === 'opp' ? o : b, gx = 34 - T.x, gy = -T.y, gl = Math.hypot(gx, gy) || 1, d = Math.hypot(T.x - h.x, T.y - h.y), k = S.mode === 'def' && d > 2 ? 1.2 : 0;
      joy(T.x + (T.vx || 0) * 0.25 + gx / gl * k - h.x, T.y + (T.vy || 0) * 0.25 + gy / gl * k - h.y); bas('c', d > 4);
      if (d < 1.35 && S.t > (B.tk || 0)) { B.tk = S.t + 0.7; dok('b'); } return;
    }
    if (o === h) {
      const [od] = near(actOpps()), dg = Math.hypot(h.x - 34, h.y), x = xg(h.x, h.y, actOpps());
      if (S.charge >= 0) { joy(B.yon * 0.9, -0.3); if (S.charge > B.guc) bas('a', false); return; }
      if (!S.bu && !S.gates && (x > 0.12 || dg < 17 || (dg < 24 && S.live > S.limit * 0.6))) { B.yon = S.gk.x < 34 ? 1 : -1; if (Math.random() < 0.25) B.yon *= -1; B.guc = SUT || 0.15 + Math.random() * 0.75; bas('a', true); joy(B.yon * 0.9, -0.3); return; }
      const t = passPick(); if (t && (od < 1.7 || S.bu) && S.t > (B.p || 0)) { B.p = S.t + 1; joy(t.x - h.x, t.y - h.y); dok('b'); return; }
      if (od < 1.5 && Math.random() < 0.01) dok('c');
      let dx = 34 - h.x, dy = 6 - h.y; const m = Math.hypot(dx, dy); dx /= m; dy /= m; for (const e of actOpps()) { const ex = h.x - e.x, ey = h.y - e.y, q = Math.hypot(ex, ey); if (q < 4) { dx += ex / q * (4 - q) * 0.35; dy += ey / q * (4 - q) * 0.2; } } joy(dx, dy); bas('c', od > 5 && dg > 22); return;
    }
    bas('c', false); if (S.charge >= 0) bas('a', false);
    if (!o && !b.held && b.kind !== 'shot') { let p = null; for (const q of predictPath()) if (Math.hypot(q.x - h.x, q.y - h.y) - 0.6 < 6 * q.t && q.z < 1.8) { p = q; break; } p = p || b; joy((p.x - h.x) * 1.5, (p.y - h.y) * 1.5); return; }
    const [od, oe] = near(actOpps()); joy(oe && od < 3 ? (h.x - oe.x) * 0.4 : 0, h.y > 12 ? -0.35 : 0);
    if (S.ak && S.live > 1.2 && !B.k) { joy(0, -1); bas('c', true); if (S.live > 3) B.k = 1; }
  }
  const tur = {}; let ctxAtk = null; const h9 = heroShoot; heroShoot = function () { ctxAtk = { n: 0 }; const r = h9.apply(this, arguments); if (MG.S && ctxAtk.n) { const t = MG.S.lastShot || '?'; tur[t] = (tur[t] || 0) + 1; } ctxAtk = null; return r; };
  let nIsin = 0, nNaN = 0, nEn = 0, maxIs = 0, adim = 0, gT = 0, gS = 0, gA = 0; const izN = [];
  const T0 = performance.now(), F0 = mgFlash; mgFlash = () => { }; const sg = PZ.on; let kay = null;
  const k0 = kick; kick = function (by, tx, ty, tz, v, om, a, z, kind) { const r = k0.apply(this, arguments); if (kay) { const b = MG.S.ball; if (kind === 'shot') { if (by && by === MG.S.hero && ctxAtk) ctxAtk.n++; kay.sut++; kay.vs += Math.hypot(b.vx, b.vy, b.vz); } else if (kind === 'pass') kay.pas++; } return r; };
  for (const id of ids) {
    const sc = PZ_SC[id], r = out[id] = { n: 0, kod: {}, sut: 0, pas: 0, vs: 0, sure: 0, tut: 0, gol: 0, kurt: 0, dis: 0, blk: 0, dir: 0 }; kay = r;
    for (let i = 0; i < N; i++) {
      Math.random = seed(TOH * 100003 + i * 7919 + id.length * 131 + id.charCodeAt(2) * 17 + id.charCodeAt(id.length - 1)); PZ.cur = { sc };
      const pos = { KL: 'KL', STP: 'DF', BEK: 'DF', DM: 'OS', MC: 'OS', OOS: 'OS', KANAT: 'KN', FORVET: 'FW' }[Object.keys(sc.w)[0]];
      const at = {}; for (const k in G.p.a) at[k] = OZ;
      let S; try {
        resetInput(); S = MG.S = makeChance(sc.type, { cond: 90, wx: 'acik', wind: 0, us, opp, a: at, energy: 90, morale: 60, up: {}, pos, num: 9, sub: sc.sub || null }); S.rpDone = true; let res = null, ol = []; const ki = e => !e ? '-' : e === S.hero ? 'BEN' : e.isGK ? 'KL' : e.side === 'us' ? 'biz' : 'rak'; let po = S.ball.owner, pl = S.ball.lastT, pm = S.mode; S.done = x => { res = x; };
        const B = { yon: Math.random() < 0.5 ? -1 : 1, guc: 0.5 }; let g = 0;
        while (MG.S === S && g++ < 120 * 40) {
          bot(S, B); const b = S.ball, x0 = b.x, y0 = b.y, z0 = b.z, o0 = b.owner, h0 = b.held, e0 = b.vx * b.vx + b.vy * b.vy + b.vz * b.vz + 2 * 9.81 * b.z, l0 = b.lastT, ph = S.phase, c0 = b.colN || 0;
          mgStep(1 / 120); adim++; if (MG.S === S) { if (b.lastT !== pl) { pl = b.lastT; ol.push(ki(b.last) + ':' + (b.kind || 'temas')); } if (b.owner !== po) { po = b.owner; if (po) ol.push(ki(po) + ' aldı'); } if (S.mode !== pm) { pm = S.mode; ol.push('[' + pm + ']'); } if (S.ofs && S.res && S.res.code === 'offside') ol.push('OFS ' + ki(S.ofs)); } if (b.owner === S.hero && o0 === S.hero && S.phase === 'play') { const q = Math.hypot(b.x - S.hero.x, b.y - S.hero.y); gT++; gS += q; if (q > 0.72) gA++; } if (MG.S !== S) break;
          const v = Math.max(Math.sqrt(Math.max(0, e0)), Math.hypot(b.vx, b.vy, b.vz), 12), d = Math.hypot(b.x - x0, b.y - y0, b.z - z0);
          if (!(b.x === b.x && b.y === b.y && b.z === b.z)) { nNaN++; break; }
          if (ph === 'play' && !h0 && !b.held && d > v / 120 + 0.12) { nIsin++; if (izN.length < 25) izN.push([id, S.mode, d.toFixed(2), 'sahip', o0 ? o0.role : '-', '→', b.owner ? b.owner.role : '-', b.kind, S.tac ? 'taç' : '', x0.toFixed(1), y0.toFixed(1), b.x.toFixed(1), b.y.toFixed(1), 'an', S.live.toFixed(2)].join(' ')); if (d > maxIs) maxIs = d; (out._is = out._is || {})[id] = (out._is[id] || 0) + 1; }
          if (ph === 'play' && !o0 && !b.owner && !h0 && !b.held && b.lastT === l0 && (b.colN || 0) === c0 && b.vx * b.vx + b.vy * b.vy + b.vz * b.vz + 2 * 9.81 * b.z > e0 * 1.02 + 0.5) nEn++;
        }
        MG.S = null; if (!res) { hata.push(id + ': bitmedi'); continue; }
        { const k = res.code + ' | ' + ol.filter((x, i) => x !== ol[i - 1]).slice(-5).join(' > '); (r.iz = r.iz || {})[k] = (r.iz[k] || 0) + 1; }
        r.n++; r.sure += S.live; r.kod[res.code] = (r.kod[res.code] || 0) + 1;
      } catch (e) { hata.push(id + ': ' + (e.stack || e).toString().split('\n').slice(0, 2).join(' ')); MG.S = null; if (hata.length > 12) break; }
    }
  }
  Math.random = R0; mgFlash = F0; kick = k0; PZ.on = sg; resetInput();
  return { tur, out, hata, gT, gS, gA, izN, nIsin, nNaN, nEn, maxIs, adim, ms: performance.now() - T0 };
}

(async () => {
  const { chromium } = loadPlaywright(), browser = await chromium.launch(), errs = [];
  const ac = async () => {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 860 } }), page = await ctx.newPage();
    await ctx.route(u => !/^(file|data|blob|about)/.test(u.protocol), r => r.abort());
    page.on('pageerror', e => errs.push('pageerror: ' + e.message.split('\n')[0]));
    page.on('console', m => { if (/warn|error/.test(m.type()) && /senaryo|pozisyon|fizik|v1\d\d/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
    await page.goto('file://' + FILE, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(1500);
    await page.evaluate(() => { G = null; Object.assign(W, { prof: 'oyuncu', fn: 'Test', ln: 'Oyuncu', age: 18, lvl: 'orta' }); wizGo(); }); await page.waitForTimeout(400); if (EK) await page.evaluate(EK); return page;
  };
  if (FIZ) { const p = await ac(), r = await p.evaluate(() => typeof fzSina === 'function' ? fzSina() : [{ ok: 0, ad: 'fzSina yok' }]); let k = 0; for (const x of r) { console.log((x.ok ? 'TAMAM ' : 'HATA  ') + x.ad + '  ' + (x.d || '')); if (!x.ok) k++; } await browser.close(); console.log(k ? 'ANTEST_HATA' : 'ANTEST_OK'); process.exit(k ? 1 : 0); }
  const pages = await Promise.all(Array.from({ length: PAR }, ac));
  let ids = await pages[0].evaluate(() => PZ_SCL.map(s => s.id)); if (SC) ids = SC.split(',');
  const parts = Array.from({ length: PAR }, () => []); ids.forEach((x, i) => parts[i % PAR].push(x));
  const rs = await Promise.all(pages.map((p, i) => p.evaluate(sayfa, { ids: parts[i], N, OZ, GUC, TOH, SUT })));
  await browser.close();
  const T = { gT: 0, gS: 0, gA: 0, nIsin: 0, nNaN: 0, nEn: 0, maxIs: 0, adim: 0, ms: 0 }, all = {}, is = {}, hata = errs.slice();
  for (const r of rs) { hata.push(...r.hata); Object.assign(is, r.out._is || {}); delete r.out._is; Object.assign(all, r.out); for (const k of ['gT', 'gS', 'gA', 'nIsin', 'nNaN', 'nEn', 'adim']) T[k] += r[k]; T.maxIs = Math.max(T.maxIs, r.maxIs); T.ms = Math.max(T.ms, r.ms); }
  for (const id of ids) { const r = all[id]; if (r) console.log(id.padEnd(13), String(r.n).padStart(4), (r.sure / Math.max(1, r.n)).toFixed(1).padStart(5) + 'sn', ('şut ' + r.sut + (r.sut ? ' ' + (r.vs / r.sut).toFixed(1) + 'm/s' : '')).padEnd(18), Object.entries(r.kod).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + Math.round(v / r.n * 100)).join('  ')); }
  if (IZ) for (const id of ids) if (all[id] && all[id].iz) { console.log('--', id); for (const [k, v] of Object.entries(all[id].iz).sort((a, b) => b[1] - a[1]).slice(0, 14)) console.log('   ', v, k); }
  const top = {}; let nn = 0; for (const id of ids) if (all[id]) { nn += all[id].n; for (const [k, v] of Object.entries(all[id].kod)) top[k] = (top[k] || 0) + v; }
  console.log('\nTOPLAM %', Object.entries(top).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + (v / nn * 100).toFixed(1)).join('  '));
  const s = k => top[k] || 0, sa = s('goal') + s('saved') + s('wide') + s('over') + s('post') + s('blocked'), ks = s('kGoal') + s('kSave') + s('kCatch');
  console.log(`BENİM ŞUTUM ${sa}: gol %${(s('goal') / sa * 100).toFixed(0)} kurtarış %${(s('saved') / sa * 100).toFixed(0)} aut %${((s('wide') + s('over')) / sa * 100).toFixed(0)} direk %${(s('post') / sa * 100).toFixed(0)} blok %${(s('blocked') / sa * 100).toFixed(0)} · KALECİ: kurtarış %${(100 - s('kGoal') / ks * 100).toFixed(0)}`);
  { const t = {}; let n = 0; for (const r of rs) for (const [k, v] of Object.entries(r.tur)) { t[k] = (t[k] || 0) + v; n += v; } console.log('ŞUT TÜRÜ %', Object.entries(t).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + Math.round(v / n * 100)).join('  '), '(yer: yerden, std: düz, drv: sert, fin: plase, alt: kaldırma, lob: aşırtma)'); }
  console.log(`TOP: ışınlanma ${T.nIsin} (en çok ${T.maxIs.toFixed(2)} m) NaN ${T.nNaN} enerji artışı ${T.nEn} · adım ${T.adim} · ${(T.ms / 1000).toFixed(1)} sn · adım başı ${(T.ms * PAR / Math.max(1, T.adim) * 1000).toFixed(1)} µs`);
  console.log(`TOP SÜRME: ayak–top ortalama ${(T.gS / T.gT).toFixed(2)} m, açık (>0,72 m) %${(T.gA / T.gT * 100).toFixed(0)}`);
  if (T.nIsin) { console.log('ışınlanan anlar', JSON.stringify(is)); if (IZ) for (const r of rs) for (const x of r.izN) console.log('  ', x); }
  for (const h of [...new Set(hata)].slice(0, 12)) console.log('HATA', h);
  if (RAP) fs.writeFileSync(RAP, JSON.stringify({ all, T, top }));
  console.log(hata.length || T.nNaN ? 'ANTEST_HATA' : 'ANTEST_OK'); process.exit(hata.length || T.nNaN ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
