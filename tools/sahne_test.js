#!/usr/bin/env node
/* Sahnelerin sınaması (tarayıcısız): gol sevinci, duraklama (kart / değişiklik), devre arası yürüyüşü, karta ve sahadan çıkan oyuncu, sahneden oyuna dönüş, simülasyon beklerken görüntünün yetişmesi.
   Ölçülen: basan ayağın kayması, gövde hızı ve sıçraması, dönüş hızı, eklem sıçraması, iç içe geçme.
   node tools/sahne_test.js [--tohum 1] [--gol 3] [--ayrinti]  → son satır SAHNE_OK ya da SAHNE_HATA */
'use strict';
const path = require('path'), fs = require('fs'), ROOT = path.resolve(__dirname, '..'), { BN, fk } = require('./iskelet_fk.js');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; }, AYR = process.argv.includes('--ayrinti');
const cdir = path.join(ROOT, 'src/adoball/js/3_cekirdek_2d'), Sim2D = require(path.join(cdir, fs.readdirSync(cdir).find(f => f.startsWith('000')))), AH = require(path.resolve(arg('--motor', path.join(ROOT, 'src/engine3d/hareket.js'))));
const DT = AH.DT, hyp = Math.hypot, say = {}, t0 = Date.now(); let tur = '', on = null, TOH = +arg('--tohum', 1);
const ek = (k, v, t, i) => { k = tur + ' · ' + k; const q = say[k] || (say[k] = { n: 0, top: 0, mx: 0, l: [] }); q.n++; q.top += v; if (v > q.mx) q.mx = v; q.l.push([v, t, i]); };
function kare(H, T) {
  H.an(T); const F = H.P.map(r => r.var ? Object.assign(fk(r), { X: r.X, Z: r.Z, yaw: r.yaw, w: r.akt, yr: r.yer.slice(), jm: r.jest ? r.jest.md : 0 }) : null), dt = 1 / 60;
  if (on) F.forEach((f, i) => { const g = on[i]; if (!f || !g) return; const v = hyp(f.X - g.X, f.Z - g.Z) / dt; ek('gövde hızı', v, T, i); if (v > 12) ek('! gövde sıçraması', v, T, i); f.vx = (f.X - g.X) / dt; f.vz = (f.Z - g.Z) / dt; if (g.vx != null && f.w < .02 && g.w < .02) { const u = hyp(f.vx - g.vx, f.vz - g.vz) / dt; ek('ivme', u, T, i); if (u > 90) ek('! ani hız değişimi', u, T, i); } ek('dönüş', Math.abs(Math.atan2(Math.sin(f.yaw - g.yaw), Math.cos(f.yaw - g.yaw))) / dt, T, i);
    for (let j = 0; j < 13; j++) { const u = hyp(f.J[j][0] - g.J[j][0], f.J[j][1] - g.J[j][1], f.J[j][2] - g.J[j][2]) / dt; if (u > 28) ek('! eklem hızı>28 ' + BN[j][0], u, T, i); }
    if (f.w < .02 && g.w < .02 && f.jm !== 14 && g.jm !== 14) for (const [a, q] of [['tbR', 1], ['tbL', 0]]) if (f.yr[q] && g.yr[q] && f[a][1] < .035 && g[a][1] < .035) { const k = hyp(f[a][0] - g[a][0], f[a][2] - g[a][2]) / dt; ek('ayak kayması', k, T, i); if (k > 1) ek('! kayma>1', k, T, i); } });
  for (let i = 0; i < 22; i++) for (let j = i + 1; j < 22; j++) if (F[i] && F[j] && F[i].w < .5 && F[j].w < .5) { const d = hyp(F[i].X - F[j].X, F[i].Z - F[j].Z); if (d < .42) ek('! iç içe', .42 - d, T, i * 100 + j); }
  on = F;
}
let gol = 0, dal = 0, bek = 0; const GOL = +arg('--gol', 3);
for (; gol < GOL && Date.now() - t0 < 50000; TOH++) {
  const s = Sim2D.create({ seed: TOH, curve: 'elite', names: ['A', 'B'] }), H = AH.kur({ gk: s.players.filter(p => p.role === 'GK').map(p => p.id) }); s.hc = []; let ev = 0, son = -99, f = 0;
  while (!s.finished && gol < GOL && Date.now() - t0 < 50000) {
    s.step(); H.it(s, s.hc); s.hc.length = 0; const n = (H.n - 1) * DT; let g = null, faul = null; for (; ev < s.events.length; ev++) { const e = s.events[ev]; if (e.type === 'GOAL') g = e; if (e.type === 'FOUL' && e.p2 >= 0) { H.dus(e.p2); faul = e; } }
    if (g) {      // gol: son 2 sn'den sevincin 9. saniyesine
      gol++; tur = 'gol'; on = null; H.sevinc({ c: g.p, tm: g.team, kendi: !!(g.meta && g.meta.own), x: g.x, y: g.y, tohum: TOH }); for (let T = Math.max(.2, n - 1); T < n + 9; T += 1 / 60) { while ((H.n - 1) * DT < T + 1.9) H.sur(25); kare(H, T); } on = null; son = n;
    } else if (f && n > f + 1.9) {      // faul: karta yürüyen oyuncu, dal, dönüş
      let T = n - 1.9; const q = f; f = 0; dal++; tur = 'kart'; on = null; const id = H.C.length ? H.C[H.C.length - 1].id : 5, r = H.P[id]; for (let k = 0; k < 30; k++) { kare(H, T); T += 1 / 60; } H.hak = { x: r.X + 5, y: r.Z + 1 }; H.git(id, { hak: 1, dur: 1.4, v: 1.75, t1: T + 6 });
      tur = 'dal'; const D = H.dal(T, 'dur', {}); let t = D.t; const T1 = t; for (; t < T1 + 4; t += 1 / 60) { while ((D.n - 1) * DT < t + 1.9) D.sur(25); kare(D, t); } tur = 'dönüş'; H.don(D, T1); for (t = T1 + 1 / 60; t < T1 + 1.1; t += 1 / 60) kare(H, t); on = null; son = n;
      if (dal % 2) { tur = 'tünel'; const es = new Array(22).fill(-1); for (let i = 1; i < 11; i++) { es[i] = i + 11; es[i + 11] = i; } const T2 = t, E = H.dal(T2, 'tunel', { x: 53.5, y: 72.5, es }); for (t = E.t; t < T2 + 7; t += 1 / 60) { while ((E.n - 1) * DT < t + 1.9) E.sur(25); kare(E, t); } on = null; }
    } else if (faul && !f && dal < 6 && n - son > 20) f = n;
    else if (!f && bek < 6 && s.mode === 'live' && n - son > 25) {      // simülasyon bekliyor (kart, VAR): görüntü kaydın sonuna yetişir, sonra oyun sürer; oyuncu donmamalı, fırlamamalı
      son = n; bek++; tur = 'bekleme'; on = null; let T = n - 1.9; const adim = () => { s.step(); H.it(s, s.hc); s.hc.length = 0; for (; ev < s.events.length; ev++) { const e = s.events[ev]; if (e.type === 'FOUL' && e.p2 >= 0) H.dus(e.p2); if (e.type === 'GOAL') return false; } return true; };
      for (; T < n; T += 1 / 60) kare(H, T); let ok = true; for (; ok && T < n + 3; T += 1 / 60) { while (ok && (H.n - 1) * DT < T + 1.9) ok = adim(); kare(H, T); } on = null; if (!ok) { bek--; break; }
    }
  }
}
console.log(`gol ${gol} · dal ${dal} · bekleme ${bek} · ${((Date.now() - t0) / 1000).toFixed(0)} sn`); let hata = 0;
for (const k of Object.keys(say).sort()) { const q = say[k]; q.l.sort((a, b) => b[0] - a[0]); const p99 = q.l[Math.floor(q.l.length * .01)][0]; if (AYR || !/^.*! eklem/.test(k)) console.log(k.padEnd(34), 'n', String(q.n).padStart(7), ' ort', (q.top / q.n).toFixed(3), ' %99', p99.toFixed(3), ' en çok', q.mx.toFixed(2), AYR ? q.l.slice(0, 5).map(e => e[0].toFixed(1) + '@' + e[1].toFixed(2) + '#' + e[2]).join(' ') : ''); if (/ayak kayması/.test(k) && (q.top / q.n > .05 || p99 > .8)) hata++; if (/gövde sıçraması/.test(k)) hata++; if (/iç içe/.test(k) && q.n > 60) hata++; }
for (const k of Object.keys(say)) if (/! ani hız/.test(k) && say[k].n > 80) { hata++; console.log('ani hız değişimi çok: ' + k); }
console.log(gol && dal ? hata ? 'SAHNE_HATA ' + hata : 'SAHNE_OK' : 'SAHNE_HATA örnek yok');
