#!/usr/bin/env node
/* Hareket motoru sınaması (tarayıcısız): maç çekirdeği + src/engine3d/hareket.js. Canlı oyunda saniyede 60 kare için ölçer:
     temas: vuruş/dokunuş anında ayağın (kafanın, elin) topa uzaklığı · basan ayağın kayması · bir karede eklem, gövde ve top sıçraması · dönüş hızı
   node tools/hareket_test.js [--tohum 3] [--sn 240] [--bas 0] [--ayrinti] [--poz t0,t1,dosya.json]
   Son satır: HAREKET_OK ya da HAREKET_HATA. */
'use strict';
const path = require('path'), fs = require('fs'), ROOT = path.resolve(__dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; }, var_ = k => process.argv.includes(k);
const cdir = path.join(ROOT, 'src/adoball/js/3_cekirdek_2d'), Sim2D = require(path.join(cdir, fs.readdirSync(cdir).find(f => f.startsWith('000')))), AH = require(path.join(ROOT, 'src/engine3d/hareket.js'));
const TOH = +arg('--tohum', 3), SN = +arg('--sn', 240), BAS = +arg('--bas', 0), AYR = var_('--ayrinti'), DT = .04;
const BN = [['Hips', -1, [0, .98, 0]], ['Torso', 0, [0, .04, 0]], ['Head', 1, [0, .582, 0]], ['ArmL', 1, [-.18, .49, -.005]], ['ForeL', 3, [0, -.335, 0]], ['ArmR', 1, [.18, .49, -.005]], ['ForeR', 5, [0, -.335, 0]], ['LegL', 0, [-.09, -.02, 0]], ['ShinL', 7, [0, -.45, 0]], ['FootL', 8, [0, -.44, 0]], ['LegR', 0, [.09, -.02, 0]], ['ShinR', 10, [0, -.45, 0]], ['FootR', 11, [0, -.44, 0]]];
function fk(r) {      // eklemlerin dünya konumu + ayak ucu, alın, avuç
  const M = [], P = [], p = r.pose, c = Math.cos(r.yaw), s = Math.sin(r.yaw), dun = v => [r.X + (v[0] * c + v[2] * s) * r.ws, v[1] * r.hs, r.Z + (-v[0] * s + v[2] * c) * r.ws], mv = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  BN.forEach((b, i) => { const k = i * 3, ax = p[k], ay = i ? p[k + 1] : 0, az = p[k + 2], cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az); const m = [cy * cz, -cy * sz, sy, sx * sy * cz + cx * sz, -sx * sy * sz + cx * cz, -sx * cy, -cx * sy * cz + sx * sz, cx * sy * sz + sx * cz, cx * cy];
    if (b[1] < 0) { M[i] = m; P[i] = [0, .98 + p[1], 0]; } else { const a = M[b[1]], o = []; for (let u = 0; u < 3; u++) for (let w = 0; w < 3; w++) o[u * 3 + w] = a[u * 3] * m[w] + a[u * 3 + 1] * m[3 + w] + a[u * 3 + 2] * m[6 + w]; M[i] = o; const q = mv(a, b[2]); P[i] = [P[b[1]][0] + q[0], P[b[1]][1] + q[1], P[b[1]][2] + q[2]]; } });
  const uc = (i, v) => { const q = mv(M[i], v); return dun([P[i][0] + q[0], P[i][1] + q[1], P[i][2] + q[2]]); };
  return { J: P.map(dun), ayR: uc(9, [0, -.03, .07]), ayL: uc(12, [0, -.03, .07]), tbR: uc(9, [0, -.07, .13]), tbL: uc(12, [0, -.07, .13]), alin: uc(2, [0, .13, .1]), elR: uc(4, [0, -.30, 0]), elL: uc(6, [0, -.30, 0]), gogus: uc(1, [0, .33, .13]) };
}
const s = Sim2D.create({ seed: TOH, curve: 'elite', names: ['A', 'B'] }), gk = s.players.filter(p => p.role === 'GK').map(p => p.id), H = AH.kur({ gk }); s.hc = [];
const hyp = Math.hypot, say = {}, ek = (k, v, t, i) => { const q = say[k] || (say[k] = { n: 0, top: 0, mx: 0, kotu: 0, l: [] }); q.n++; q.top += v; if (v > q.mx) q.mx = v; q.l.push([v, t, i]); };
let T = 0, on = null, kare = 0, islenen = new Set(), sure0 = Date.now(), poz = null, cpu = 0; const pa = arg('--poz', null); if (pa) { const q = pa.split(','); poz = { a: +q[0], b: +q[1], f: q[2], K: [] }; }
const EV = {}; let evn = 0;
while (!s.finished && T < BAS + SN) {
  s.step(); H.it(s, s.hc); s.hc.length = 0; for (; evn < s.events.length; evn++) { const e = s.events[evn]; if (e.type === 'FOUL' && e.p2 >= 0) H.dus(e.p2); }
  const n = (H.n - 1) * DT; if (n < AH.GOR + .1) continue; const Tn = n - AH.GOR; if (Tn < BAS) { T = Tn; if (Tn > BAS - 5) H.an(Tn); continue; }
  for (; T < Tn; T += 1 / 60) {
    const c0 = process.hrtime.bigint(); H.an(T); cpu += Number(process.hrtime.bigint() - c0); kare++; const F = H.P.map(r => r.var ? Object.assign(fk(r), { X: r.X, Z: r.Z, yaw: r.yaw, w: r.akt, ey: r.eylem ? r.eylem.k : '', v: r.v, hy: r.pose[1], yr: r.yer ? r.yer.slice() : [1, 1] }) : null), B = { x: H.top.x, y: H.top.z + .11, z: H.top.y, e: H.top.elde }, dead = !H.O.length ? 0 : (() => { const o = H.O[H.O.length - 1]; return H.O.some(o => o.t0 <= T && T < o.t1) ? 1 : 0; })();
    if (poz && T >= poz.a && T <= poz.b) poz.K.push({ t: +T.toFixed(3), b: [B.x, B.y, B.z].map(v => +v.toFixed(3)), p: H.P.map((r, i) => F[i] && hyp(r.X - B.x, r.Z - B.z) < 16 ? { i, J: F[i].J.map(j => j.map(v => +v.toFixed(3))), t: [F[i].tbR, F[i].tbL, F[i].elR, F[i].elL, F[i].alin].map(j => j.map(v => +v.toFixed(3))) } : null).filter(Boolean) });
    if (on) {
      const dt = 1 / 60, db = hyp(B.x - on.B.x, B.y - on.B.y, B.z - on.B.z) / dt; if (!dead && !on.dead) { ek('top hızı', db, T, -1); if (db > 45) ek('! top sıçraması', db, T, -1); }
      F.forEach((f, i) => { const g = on.F[i]; if (!f || !g) return; const v = hyp(f.X - g.X, f.Z - g.Z) / dt; if (v > 12) { if (v < 60) ek('! gövde hızı>12', v, T, i); return; } ek('gövde hızı', v, T, i); if (f.w < .02 && !H.P[i].gk) { ek('kalça alçalması', -f.hy, T, i); if (f.hy < -.2) ek('! çömelme>.2', -f.hy, T, i); const ac = hyp(f.J[9][0] - f.J[12][0], f.J[9][2] - f.J[12][2]); ek('ayak açıklığı', ac, T, i); if (ac > 1.15) ek('! açıklık>1.15', ac, T, i); } let da = Math.atan2(Math.sin(f.yaw - g.yaw), Math.cos(f.yaw - g.yaw)) / dt; ek('dönüş hızı', Math.abs(da), T, i); if (Math.abs(da) > 14) ek('! dönüş>14', Math.abs(da), T, i);
        for (let j = 0; j < 13; j++) { const u = hyp(f.J[j][0] - g.J[j][0], f.J[j][1] - g.J[j][1], f.J[j][2] - g.J[j][2]) / dt; if (u > 28) ek('! eklem hızı>28 ' + BN[j][0], u, T, i); }
        if (g.tbR && f.w < .02 && g.w < .02) for (const a of ['tbR', 'tbL']) if (f[a][1] < .035 && g[a][1] < .035) { const k = hyp(f[a][0] - g[a][0], f[a][2] - g[a][2]) / dt; const q = a === 'tbR' ? 1 : 0, y0 = f.yr[q], y1 = g.yr[q], tur = y0 && y1 ? 'basan ayak kayması' : 'salınan ayak yere yakın'; ek(tur, k, T, i); if (k > 1 && y0 && y1) ek('! kayma>1', k, T, i); } });
      for (let i = 0; i < 22; i++) for (let j = i + 1; j < 22; j++) if (F[i] && F[j] && F[i].w < .5 && F[j].w < .5) { const d = hyp(F[i].X - F[j].X, F[i].Z - F[j].Z); if (d < .42) ek('! iç içe', .42 - d, T, i); }
    }
    /* temas anları: T'yi içeren kare aralığında tam temas anında ölç */
    if (!dead || 1) for (const r of H.P) for (const c of r.C) if (!islenen.has(c) && c.t > BAS + .3 && c.t <= T && c.t > T - .1) {
      islenen.add(c); H.an(c.t); const f = fk(r), b = [H.top.x, H.top.z + .11, H.top.y], u = q => hyp(q[0] - b[0], q[1] - b[1], q[2] - b[2]); if (r.akt > .3) continue; let d;
      if (c.tur === 'kafa') d = u(f.alin) - .11; else if (c.tur === 'gogus') d = u(f.gogus) - .11; else if (c.tur === 'tac' || c.tur === 'elat' || c.tur === 'el') d = Math.min(u(f.elR), u(f.elL)) - .13; else { d = (c.f === 'L' ? u(f.ayL) : c.f === 'R' ? u(f.ayR) : Math.min(u(f.ayL), u(f.ayR))) - .13; if (!c.f) ek('! ayaksız ' + c.tur, 1, c.t, r.i); }
      ek('temas ' + c.tur, Math.max(0, d), c.t, r.i); if (d > .18) ek('! uzak temas ' + c.tur, d, c.t, r.i);
    }
    for (const r of H.P) for (const e of r.A) if (!islenen.has(e) && e.t <= T && e.t > T - .1) { islenen.add(e); H.an(e.t); const f = fk(r), u = q => hyp(q[0] - e.x, q[1] - (e.z || .11), q[2] - e.y); ek('eylem ' + e.k + (e.kac ? ' (kaçan)' : ''), e.k === 'uc' || e.k === 'tut' ? Math.max(0, Math.min(u(f.elR), u(f.elL)) - .13) : e.k === 'kay' ? Math.max(0, Math.min(u(f.ayR), u(f.ayL)) - .13) : 0, e.t, r.i); }
    H.an(T); on = { F, B, dead };
  }
}
console.log(`tohum ${TOH} · ${kare} kare (${(kare / 60).toFixed(0)} sn) · hareket hesabı ${(cpu / 1e6 / kare).toFixed(2)} ms/kare · toplam ${((Date.now() - sure0) / 1000).toFixed(0)} sn`);
let hata = 0; for (const k of Object.keys(say).sort()) { const q = say[k]; q.l.sort((a, b) => b[0] - a[0]); const p95 = q.l[Math.floor(q.l.length * .05)][0]; console.log(k.padEnd(28), 'n', String(q.n).padStart(7), ' ort', (q.top / q.n).toFixed(3), ' %95', p95.toFixed(3), ' en çok', q.mx.toFixed(2), AYR || k[0] === '!' ? ' · ' + q.l.slice(0, 4).map(z => `${z[0].toFixed(2)}@${z[1].toFixed(2)}#${z[2]}`).join(' ') : ''); if (/^! (top|gövde|dönüş)/.test(k)) hata += q.n; }
if (poz) fs.writeFileSync(poz.f, JSON.stringify(poz.K));
console.log(hata ? 'HAREKET_HATA ' + hata : 'HAREKET_OK');
