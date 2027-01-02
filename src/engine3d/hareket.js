/* ================= v208: hareket motoru (AdoHareket) =================
   Canlı 3B maçta topun ve 22 oyuncunun görünen hareketini üretir. Eski yol, motorun anlık durumunu birbirini düzelten katmanlarla
   (kaleci, duran top, vuruş, sürme, temas) sonradan yamıyordu: kaleci şuttan sonra zıplıyor, ayak topsuz savruluyor, top sıçrıyordu.
   Burada sıra tersidir:
     1. Simülasyon, görüntünün GOR sn önünde koşar; her adımda konumlar ve temas günlüğü (sim.hc) buraya yazılır (it).
     2. Kök yolu (kes): simülasyonun yolu iki yönlü yumuşatılır, gövdeler ayrılır, temas anında oyuncu topa göre doğru yere kaydırılır.
     3. Adım planı (adimla): her basış önceden yere çivilenir; vuruş, dokunuş ve kontrol adımı temas anına ve topun yerine oturtulur.
     4. an(T): T anındaki poz ve top. Yalnız kayda bakar (saf): tekrar, ağır çekim ve ileri/geri sarma aynı hareketi verir.
   Birimler: saha metresi (x, y) → motor (x, z); zaman = adım × DT. Simülasyona hiçbir şey yazılmaz. DOM kullanmaz (Node'da sınanır:
   tools/hareket_test.js). */
(function (G) {
    'use strict';
    var DT = .04, N = 640, PW = 105, PH = 68, GY0 = 34 - 3.66, GY1 = 34 + 3.66, R0 = .11;      // N: halka uzunluğu (25,6 sn)
    var GOR = 1.9, GEC = 12;                                                                    // görüntü öngörüsü (sn) · kök yolunun kesinleşme payı (adım)
    var hyp = Math.hypot, PI = Math.PI;
    function kis(v, a, b) { return v < a ? a : v > b ? b : v; }
    function yum(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
    function ara(a, b, k) { return a + (b - a) * k; }
    function aci(d) { return Math.atan2(Math.sin(d), Math.cos(d)); }
    /* ---- iskelet (engine_4 BODY_BONES ile aynı) ve ters kinematik ---- */
    var U1 = .45, U2 = .44, K1 = .335, K2 = .30, KALCA = .98, BILEK = .07;                       // uyluk, baldır, üst kol, ön kol (avuç ortası)
    var CAD_X = [0, 1, 1.6, 2.5, 3.5, 4.2, 5, 6, 7, 8.3, 9.5, 10.5], CAD_Y = [1.2, 1.7, 2, 2.6, 2.85, 2.95, 3.1, 3.3, 3.55, 4, 4.3, 4.6];
    function kadans(v) { for (var i = 1; i < 12; i++) if (v <= CAD_X[i]) return ara(CAD_Y[i - 1], CAD_Y[i], (v - CAD_X[i - 1]) / (CAD_X[i] - CAD_X[i - 1])); return 4.6; }
    function basis(v) { var yol = v < 2 ? .86 : v < 3 ? ara(.86, .62, v - 2) : .62 + .05 * (v - 3); return Math.min(1.25 / kadans(v), yol / Math.max(v, .5)); }      // ayağın yerde kalma süresi
    function m3(ax, ay, az, o) {      // Rx·Ry·Rz (mtrs ile aynı sıra), satır öncelikli
        var cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
        o[0] = cy * cz; o[1] = -cy * sz; o[2] = sy; o[3] = sx * sy * cz + cx * sz; o[4] = -sx * sy * sz + cx * cz; o[5] = -sx * cy; o[6] = -cx * sy * cz + sx * sz; o[7] = cx * sy * sz + sx * cz; o[8] = cx * cy; return o;
    }
    function mc(a, b, o) { for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; }
    function mtc(a, b, o) { for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) o[i * 3 + j] = a[i] * b[j] + a[3 + i] * b[3 + j] + a[6 + i] * b[6 + j]; return o; }      // aᵀ·b
    function vuy(m, v, o) { var x = v[0], y = v[1], z = v[2]; o[0] = m[0] * x + m[1] * y + m[2] * z; o[1] = m[3] * x + m[4] * y + m[5] * z; o[2] = m[6] * x + m[7] * y + m[8] * z; return o; }
    function vtu(m, x, y, z, o) { o[0] = m[0] * x + m[3] * y + m[6] * z; o[1] = m[1] * x + m[4] * y + m[7] * z; o[2] = m[2] * x + m[5] * y + m[8] * z; return o; }
    function euler(m, p, k) { p[k] = Math.atan2(-m[5], m[8]); p[k + 1] = Math.asin(kis(m[2], -1, 1)); p[k + 2] = Math.atan2(-m[1], m[0]); }
    var _a = new Float64Array(9), _b = new Float64Array(9), _c = new Float64Array(9), _h = new Float64Array(9), _t = new Float64Array(9), _v = [0, 0, 0], _w = [0, 0, 0], _u = [0, 0, 0];
    /* iki kemikli çözüm: eklemden (dx, dy, dz) hedefe; L1, L2; yon: +1 diz (geriye bükülür), -1 dirsek (öne bükülür); donus: mafsal ekseninin y dönüşü.
       p[k..] üst kemik Euler'i, dönen: alt kemik ax'i. _a üst kemiğin dönüşüdür */
    function cift(p, k, dx, dy, dz, L1, L2, yon, donus) {
        var D = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, Dm = (L1 + L2) * .997, mn = Math.abs(L1 - L2) + .1; dx /= D; dy /= D; dz /= D; D = kis(D, mn, Dm);
        var c = kis((D * D - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1), b = Math.acos(c), s = Math.sin(b) * yon, ay = -(L1 + L2 * c) / D, az = -(L2 * s) / D;
        var hx = Math.cos(donus), hz = -Math.sin(donus), hd = hx * dx + hz * dz; hx -= hd * dx; var hy = -hd * dy; hz -= hd * dz; var hl = Math.sqrt(hx * hx + hy * hy + hz * hz);
        if (hl < .05) { hx = 1; hy = hz = 0; } else { hx /= hl; hy /= hl; hz /= hl; }
        var gx = hy * dz - hz * dy, gy = hz * dx - hx * dz, gz = hx * dy - hy * dx;
        _a[0] = hx; _a[3] = hy; _a[6] = hz; _a[1] = dx * ay - gx * az; _a[4] = dy * ay - gy * az; _a[7] = dz * ay - gz * az; _a[2] = dx * az + gx * ay; _a[5] = dy * az + gy * ay; _a[8] = dz * az + gz * ay;
        euler(_a, p, k); return b * yon;
    }
    /* model uzayında bacak: kalça dönüşü _h, kalça yüksekliği hy; ayak bileği hedefi (x, y, z), ayak yönü fy, eğimi fp (+ burun aşağı) */
    function bacak(p, sag, hy, x, y, z, fy, fp) {
        var k = sag ? 21 : 30; vtu(_h, x, y - (KALCA + hy), z, _v);
        var kn = cift(p, k, _v[0] - (sag ? -.09 : .09), _v[1] + .02, _v[2], U1, U2, 1, fy * .6);
        p[k + 3] = kn; p[k + 4] = p[k + 5] = 0; mc(_h, _a, _b); m3(kn, 0, 0, _a); mc(_b, _a, _c);
        var cy = Math.cos(fy), sy = Math.sin(fy), cp = Math.cos(fp), sp = Math.sin(fp); _b[0] = cy; _b[1] = sy * sp; _b[2] = sy * cp; _b[3] = 0; _b[4] = cp; _b[5] = -sp; _b[6] = -sy; _b[7] = cy * sp; _b[8] = cy * cp;
        mtc(_c, _b, _a); euler(_a, p, k + 6); p[k + 6] = kis(p[k + 6], -.7, 1.1); p[k + 7] = kis(p[k + 7], -.9, .9); p[k + 8] = kis(p[k + 8], -.5, .5);
    }
    /* model uzayında kol: _t gövde dönüşü (model), gövde eklemi tj; el hedefi */
    function kol(p, sag, tj, x, y, z, w) {
        var k = sag ? 9 : 15; vtu(_t, x - tj[0], y - tj[1], z - tj[2], _v); var o0 = p[k], o1 = p[k + 1], o2 = p[k + 2], o3 = p[k + 3];
        var kn = cift(p, k, _v[0] - (sag ? -.18 : .18), _v[1] - .49, _v[2] + .005, K1, K2, -1, sag ? -.5 : .5);
        if (w < 1) { p[k] = o0 + aci(p[k] - o0) * w; p[k + 1] = o1 + aci(p[k + 1] - o1) * w; p[k + 2] = o2 + aci(p[k + 2] - o2) * w; kn = o3 + (kn - o3) * w; } p[k + 3] = kn;
    }
    function govde(p, tj) { m3(p[0], 0, p[2], _h); m3(p[3], p[4], p[5], _a); mc(_h, _a, _t); _w[0] = 0; _w[1] = .04; _w[2] = 0; vuy(_h, _w, _v); tj[0] = _v[0]; tj[1] = KALCA + p[1] + _v[1]; tj[2] = _v[2]; }

    /* ================= kayıt ================= */
    function kur(o) {
        o = o || {}; var H = { n: 0, D: DT, GOR: GOR, ok: 1 }, P = [], i, S22 = 22;
        var bx = new Float64Array(N), by = new Float64Array(N), bz = new Float64Array(N), bvx = new Float32Array(N), bvy = new Float32Array(N), bvz = new Float32Array(N), bo = new Int8Array(N), bm = new Uint8Array(N);
        var gk = o.gk || [0, 11], hs = o.hs || [], ws = o.ws || [];
        function yeni(i) {
            return { i: i, tm: i < 11 ? 0 : 1, gk: gk.indexOf(i) >= 0, x: new Float64Array(N), y: new Float64Array(N), a: new Float64Array(N), sx: new Float32Array(N), sy: new Float32Array(N),
                fx: new Float64Array(N), fy: new Float64Array(N), fa: new Float64Array(N), fin: -1, enaz: 0, kir: 0, kirQ: [], C: [], A: [], L: [], R: [], pt: 0, son: 0, off: new Uint8Array(N),
                tah: -9, pose: new Float32Array(39), X: 0, Z: 0, Y: 0, yaw: 0, yer: [1, 1], var: 0, s: null, Jt: [], jest: null, bk: null, bk0: 0, G: null, cik: null, giz: 1e9, hs: hs[i] || .98, ws: ws[i] || hs[i] || .98, akt: 0, gay: i * 1.7 };
        }
        for (i = 0; i < S22; i++) P.push(yeni(i));
        H.P = P; H.top = { x: 52.5, y: 34, z: 0, vx: 0, vy: 0, vz: 0, elde: -1, ok: 0 }; H.top2 = { on: 0, x: 0, y: 0, z: 0 };
        var X = [], J = [], T = [], O = [], KS = [];      // top düzeltmeleri · elde tutuşlar · ölü toplar · kesmeler (kurgu)
        H.C = []; H.J = J; H.O = O; H.T = T;
        H.sifirla = function () { H.n = 0; X.length = J.length = T.length = O.length = KS.length = H.C.length = 0; for (var q = 0; q < 22; q++) { var h = P[q].hs, w = P[q].ws; P[q] = yeni(q); P[q].hs = h; P[q].ws = w; } };
        H.olcek = function (i, h, w) { P[i].hs = h; P[i].ws = w; };
        H.kesme = function (t) { KS.push(t); if (KS.length > 20) KS.shift(); };
        function son(k) { return kis(k, Math.max(0, H.n - N + 2), H.n - 1); }
        /* her simülasyon adımından sonra: sim (Sim2D), hc: bu adımın temas günlüğü */
        H.it = function (sim, hc) {
            if (SH) sahneBit();
            var k = H.n, q = k % N, B = sim.ball, i, p, r, tk = k * DT, dead = sim.mode === 'dead', d = sim.dead;
            bx[q] = B.x; by[q] = B.y; bz[q] = B.z || 0; bvx[q] = B.vx || 0; bvy[q] = B.vy || 0; bvz[q] = B.vz || 0; bo[q] = B.owner ? B.owner.id : -1; bm[q] = dead ? 2 : 0;
            for (i = 0; i < 22; i++) {
                p = sim.players[i]; r = P[i]; var pq = (k + N - 1) % N; if (p.off && k && !r.off[pq] && !r.cik) r.cik = { k: k, x: r.x[pq], y: r.y[pq], a: r.a[pq], s: 0 }; else if (!p.off) { r.cik = null; r.giz = 1e9; }
                if (r.cik && !r.cik.s && k - r.cik.k > 500 && !r.G) r.cik.s = 1; if (r.cik && !r.cik.s) { r.off[q] = 0; r.x[q] = r.cik.x; r.y[q] = r.cik.y; r.a[q] = r.cik.a; continue; }
                r.off[q] = p.off ? 1 : 0; r.x[q] = p.x; r.y[q] = p.y; var a = Math.atan2(p.fx, p.fy); if (!isFinite(a)) a = 0; r.a[q] = k ? r.a[pq] + aci(a - r.a[pq]) : a;
                if (k && hyp(p.x - r.x[pq], p.y - r.y[pq]) > 1.2) r.kirQ.push(k);
            }
            H.n = k + 1; itme(k);
            /* temaslar */
            var hh = hc || [], j, c, elde = T.length ? T[T.length - 1] : null; if (elde && elde.t1 < 1e8) elde = null;
            for (j = 0; j < hh.length; j++) { c = hh[j]; c.t = (c.pre ? k - 1 : k) * DT + (c.tq || 0); if (c.t < 0) c.t = 0; }
            for (j = 0; j < hh.length; j++) temas(hh[j], hh, k, elde, sim);
            elde = T.length ? T[T.length - 1] : null;
            if (elde && elde.t1 > 1e8 && (dead || bo[q] !== elde.id) && tk > elde.t0 + .02) { elde.t1 = tk; elde.at = 0; }      // sahiplik günlüksüz bitti
            /* top sıçraması (yalnız canlı → canlı): düzeltme temasın iki yanına yayılır */
            if (k > 0 && !dead && bm[(k + N - 1) % N] === 0 && !(X.length && X[X.length - 1].t0 >= tk - DT * 1.5) && !(elde && tk > elde.t0 - .3 && tk < elde.t1 + .02)) {
                var o0 = (k + N - 1) % N, dx = bx[q] - bx[o0], dy = by[q] - by[o0], dz = bz[q] - bz[o0], v0 = hyp(bvx[o0], bvy[o0]), v1 = hyp(bvx[q], bvy[q]), us = Math.max(v0, v1) * DT * 1.25 + .05, l = hyp(dx, dy);
                if (l > us || Math.abs(dz) > Math.max(Math.abs(bvz[o0]), Math.abs(bvz[q])) * DT + .3) {
                    var e1 = hyp(dx - bvx[o0] * DT, dy - bvy[o0] * DT), e2 = hyp(dx - bvx[q] * DT, dy - bvy[q] * DT), wx = e1 < e2 ? bvx[o0] : bvx[q], wy = e1 < e2 ? bvy[o0] : bvy[q];
                    var jx = l > us ? dx - wx * DT : 0, jy = l > us ? dy - wy * DT : 0, jl = hyp(jx, jy), jz = Math.abs(dz) > .3 ? dz : 0;
                    J.push({ t: tk - DT, x: jx, y: jy, z: jz, w: .5, a: kis(jl / 5, .16, .5), b: kis(jl / 5, .16, .5), bz: Math.sqrt(Math.max(.02, 2 * Math.abs(jz) / 9.81)) }); if (J.length > 200) J.splice(0, 50);
                }
            }
            /* ölü top */
            var od = O.length ? O[O.length - 1] : null;
            if (dead && (!od || od.d !== d)) { if (od && od.t1 > 1e8) od.t1 = tk; oluKur(k, d, sim); }
            else if (!dead && od && od.t1 > 1e8) od.t1 = tk;
            if (dead && O.length) { od = O[O.length - 1]; od.x = d.x; od.y = d.y; if (d.taker) od.id = d.taker.id; od.bekle = Math.max(od.bekle, (k - od.k0) * DT + Math.max(0, d.wait - d.timer)); }
        };
        /* ================= sahneler (v209): gol sevinci, kart, değişiklik, devre arası, duraklama =================
           Simülasyon beklerken görüntü sürer: oyuncuların yolu burada adım adım üretilir (ivme ve dönüş sınırlı, gövdeler ayrı), ayaklar ve pozlar
           canlı oyundaki gibi bu yoldan planlanır. Gol sahnesi ana kayda eklenir (sevinc); diğerleri görüntü anından ayrılan bir dalda oynar (dal).
           Kol ve gövde jestleri P[i].jest ile motora bildirilir: { md, c: jest saati, w: ağırlık, h: el } */
        var SH = null, _hd = { x: 0, y: 0, v: 0, var_: 0 };
        function jestEkle(i, md, t0, sur, h) { var J = P[i].Jt; if (J.length && J[J.length - 1].t1 > t0 + .1) J[J.length - 1].t1 = t0 + .1; J.push({ md: md, t0: t0, t1: t0 + sur, h: h || 1 }); if (J.length > 12) J.shift(); }
        H.jest = function (i, md, t0, sur, h) { if (P[i]) jestEkle(i, md, t0, sur, h); };
        function jestAn(r, t, w) {
            for (var i = r.Jt.length - 1; i >= 0; i--) { var j = r.Jt[i]; if (t < j.t0 || t >= j.t1) continue; var g = j.md === 14 ? .16 : .3; w *= yum((t - j.t0) / g) * yum((j.t1 - t) / (j.md === 14 ? .8 : .35)); if (w > .01) r.jest = { md: j.md, c: t - j.t0, w: w, h: j.h }; return; }
        }
        var _bn = [0, 0, 0]; function bakNok(b) { if (b.i != null) { _bn[0] = P[b.i].X; _bn[1] = P[b.i].Z; _bn[2] = 1.5; } else { _bn[0] = b.x; _bn[1] = b.y; _bn[2] = 1.5; } return _bn; }
        function sahneKur(tip, o) {
            var p = (H.n - 1) % N, p2 = (H.n + N - 2) % N, i, r, vx, vy, e; SH = { tip: tip, k0: H.n, o: o || {}, t: 0 };
            for (i = 0; i < 22; i++) { r = P[i]; vx = H.n > 1 && r.ka !== H.n - 1 ? (r.x[p] - r.x[p2]) / DT : 0; vy = H.n > 1 ? (r.y[p] - r.y[p2]) / DT : 0; e = hyp(vx, vy); if (e > 9.5) { vx *= 9.5 / e; vy *= 9.5 / e; } r.s = { vx: vx, vy: vy, h: 0, bx: null, by: null, sab: 0 }; }
        }
        function sahneBit() { if (!SH) return; var i, od = O.length ? O[O.length - 1] : null; for (i = 0; i < 22; i++) { P[i].kirQ.push(H.n); if (P[i].bk) P[i].bk.t1 = H.n * DT; } if (od) od.k0 = H.n; SH = null; }
        /* m sahne adımı ekler */
        H.sur = function (m) {
            if (!SH) sahneKur('dur'); var j, i, k, q, p, r, S;
            for (j = 0; j < m; j++) {
                k = H.n; q = k % N; p = (k + N - 1) % N; SH.t += DT; bx[q] = bx[p]; by[q] = by[p]; bz[q] = bz[p]; bvx[q] = bvy[q] = bvz[q] = 0; bo[q] = -1; bm[q] = 2; if (SAHNE[SH.tip].on) SAHNE[SH.tip].on(p);
                for (i = 0; i < 22; i++) {
                    r = P[i]; S = r.s; r.off[q] = r.off[p]; r.x[q] = r.x[p]; r.y[q] = r.y[p]; r.a[q] = r.a[p]; if (r.off[p]) continue; _hd.v = 0; _hd.var_ = 0; S.bx = null; if (!S.sab) SAHNE[SH.tip].hedef(i, r, S, p, _hd);
                    if (r.off[q]) continue; var hx = 0, hy = 0, dl, am = 5.2;
                    if (_hd.var_) { var dx = _hd.x - r.x[p], dy = _hd.y - r.y[p]; dl = hyp(dx, dy); if (dl > (S.h ? .3 : .1)) { var w = Math.min(_hd.v, Math.sqrt(2 * 2.6 * Math.max(0, dl - .04))); hx = dx / dl * w; hy = dy / dl * w; S.h = 0; } else S.h = 1; }
                    else am = S.kay ? 3.4 : 3.6;
                    if (!S.kay) for (var u = 0; u < 22; u++) if (u !== i && !P[u].off[p]) { var ex = r.x[p] - P[u].x[p], ey = r.y[p] - P[u].y[p]; if (ex > 1.05 || ex < -1.05 || ey > 1.05 || ey < -1.05) continue; var e = hyp(ex, ey); if (e < 1.05 && e > .01) { hx += ex / e * (1.05 - e) * 3; hy += ey / e * (1.05 - e) * 3; } }
                    var ax = hx - S.vx, ay = hy - S.vy, al = hyp(ax, ay), ms = am * DT; if (al > ms) { ax *= ms / al; ay *= ms / al; } S.vx += ax; S.vy += ay; var v = hyp(S.vx, S.vy); if (v < .06 && !_hd.var_) S.vx = S.vy = 0;
                    r.x[q] = r.x[p] + S.vx * DT; r.y[q] = r.y[p] + S.vy * DT;
                    var ha = null; if (v > .55) ha = Math.atan2(S.vx, S.vy); else if (S.bx != null) ha = Math.atan2(S.bx - r.x[q], S.by - r.y[q]); if (ha != null) { var da = aci(ha - r.a[p]), sn = (v > .55 ? 6 : 3) * DT; r.a[q] = r.a[p] + kis(da * .3, -sn, sn); }
                }
                H.n = k + 1; itme(k);
            }
        };
        var SAHNE = {
            /* duraklama (kart, değişiklik, hakem kararı): koşan yavaşlayıp durur, topa / olaya döner */
            dur: { hedef: function (i, r, S, p) { var o = SH.o; if (o.bx != null) { S.bx = o.bx; S.by = o.by; } else { S.bx = H.top.x; S.by = H.top.y; } } },
            /* devre / maç sonu: istenirse eşler tokalaşır, sonra tünele yürünür */
            tunel: { hedef: function (i, r, S, p, h) {
                var o = SH.o, e = o.es ? o.es[i] : -1; h.var_ = 1;
                if (e >= 0 && SH.t < 2.7) { var mx = (r.x[p] + P[e].x[p]) / 2, my = (r.y[p] + P[e].y[p]) / 2, dx = r.x[p] - mx, dy = r.y[p] - my, l = hyp(dx, dy) || 1; h.x = mx + dx / l * .5; h.y = my + dy / l * .5; h.v = 2.2; S.bx = mx; S.by = my; if (l < .62 && !S.tok) { S.tok = 1; jestEkle(i, 7, H.n * DT, 1.2, 1); } return; }
                h.x = o.x; h.y = o.y; h.v = 1.55 + .3 * Math.abs(Math.sin(i * 2.3)); if (hyp(o.x - r.x[p], o.y - r.y[p]) < 1.3) { r.off[H.n % N] = 1; }
            } },
            /* çıkan ve giren oyuncu: durak durak yürüyüş. o.yol[i] = [{ x, y, v, t (en erken ayrılma), bx, by, j: [jest, süre] }] */
            yol: { hedef: function (i, r, S, p, h) {
                var L = SH.o.yol[i], n = S.n || 0, d; if (!L) return; d = L[n]; if (hyp(d.x - r.x[p], d.y - r.y[p]) < .32) { if (d.bx != null) { S.bx = d.bx; S.by = d.by; } if (d.j && !(S.jn > n)) { S.jn = n + 1; jestEkle(i, d.j[0], Math.max(H.n * DT, SH.o.t0 + (d.jt || 0)), d.j[1], 1); } if (n < L.length - 1 && SH.t >= (d.t || 0)) { S.n = n + 1; S.h = 0; d = L[n + 1]; } }
                h.var_ = 1; h.x = d.x; h.y = d.y; h.v = d.v || 1.5; if (d.bx != null && S.bx == null) { S.bx = d.bx; S.by = d.by; }
            } },
            gol: {
                on: function (p) { var o = SH.o, c = P[o.c]; o.cx = c.x[p]; o.cy = c.y[p]; o.cv = hyp(c.s.vx, c.s.vy); o.dv = o.dv || 0; if (o.cv < 1.2 && SH.t > 1.5) o.dv += DT; },
                hedef: function (i, r, S, p, h) {
                    var o = SH.o, t = SH.t, T9 = H.n * DT, hz = Math.abs(Math.sin(i * 12.9898 + o.tohum) * 43758.5453) % 1, d;
                    if (r.tm === o.tm) {
                        if (r.gk) { if (!S.j && t > .4) { S.j = 1; jestEkle(i, hz < .5 ? 15 : 12, T9, 2.6, 1); } S.bx = o.cx; S.by = o.cy; return; }
                        if (i === o.c) {      // golcü: köşeye koşar, sevincini yapar, arkadaşlarını karşılar, sonra yarı sahasına yürür
                            if (t < .22) return; if (!S.j && !o.sakin) { S.j = 1; jestEkle(i, o.son === 14 || hz < .5 ? 13 : 12, T9 + .1, 1.9, hz < .5 ? 1 : -1); }
                            if (o.son === 14 && !S.kay && t > 1.5 && (o.cv > 5.2 || t > 2.5)) { if (o.cv > 3.5) { S.kay = 1; jestEkle(i, 14, T9, 2.7, 1); } else o.son = 12; }
                            if (S.kay) { if (o.cv > .05 || (S.kt = (S.kt || 0) + DT) < 1.5) return; S.kay = 0; o.son = 12; }
                            d = hyp(o.x - o.cx, o.y - o.cy); if (t < o.kos && d > .6) { h.var_ = 1; h.x = o.x; h.y = o.y; h.v = o.sakin ? 2.4 : 6.4; return; }
                            if (S.j < 2 && !o.sakin) { S.j = 2; S.po = t; jestEkle(i, o.son === 14 ? 12 : o.son, T9 + .15, o.son > 24 ? 2.1 : 1.8, 1); } if (o.son > 24 && S.po != null && t < S.po + 1.7) { S.bx = o.cx; S.by = o.cy < 34 ? -20 : PH + 20; } else { S.bx = 52.5; S.by = 34; } if (S.po != null && !S.kar && o.yak > 0 && t > S.po + 1.6) { S.kar = 1; jestEkle(i, 8, T9, 2.2, 1); } if (o.dv > 4.5) { h.var_ = 1; h.x = 52.5; h.y = 34; h.v = 1.7; if (S.j < 3) { S.j = 3; jestEkle(i, 19, T9 + .5, 2.4, 1); } } return;
                        }
                        d = hyp(r.x[p] - o.cx, r.y[p] - o.cy); S.bx = o.cx; S.by = o.cy; if (!r.bk) r.bk = { t0: SH.k0 * DT + .3, t1: 1e9, i: o.c };
                        if (S.uz == null && t > .15 + .35 * hz) { S.uz = d < 52 && o.say < 8 ? 1 : 0; if (S.uz) S.sira = o.say++; if (hz < .7) jestEkle(i, hz < .35 ? 12 : 1 + 18 * (hz < .55 ? 1 : 0), T9, 1.6, hz < .5 ? 1 : -1); }
                        if (S.uz === 1 && o.dv < 4.5) { var ay = o.ya + (S.sira % 2 ? 1 : -1) * (Math.floor(S.sira / 2) * .95 + .45), rr = S.sira < 4 ? 1.0 : 1.45; h.var_ = 1; h.x = o.cx + Math.sin(ay) * rr; h.y = o.cy + Math.cos(ay) * rr; h.v = d > 9 ? 7.6 : d > 4 ? 6.2 : 4.4; if (d < 2.3 && o.cv < 1.5 && !S.sar) { S.sar = 1; o.yak = (o.yak || 0) + 1; jestEkle(i, S.sira < 3 ? 8 : S.sira % 2 ? 15 : 12, T9, S.sira < 3 ? 1.5 : 2.6, hz < .5 ? 1 : -1); } if (S.sar === 1 && S.sira < 6 && o.dv > 1.9) { S.sar = 2; jestEkle(i, 15, T9 + .25 * hz, 2.3, hz < .5 ? 1 : -1); } return; }      // [v215] önce sarılma, sonra hep birlikte zıplama
                        if (S.uz != null && t > 1.4 + hz) { h.var_ = 1; h.x = 52.5 + (o.gs > 0 ? -1 : 1) * (4 + 14 * hz); h.y = kis(r.y[p], 8, 60); h.v = S.uz ? 1.8 : 1.5; if (!S.al && hz < .6) { S.al = 1; jestEkle(i, 19, T9, 2, 1); } }
                        return;
                    }
                    /* yenilen takım: durur, sonra başı önde yarı sahasına yürür */
                    if (r.gk) { if (!S.j && t > 1.3) { S.j = 1; jestEkle(i, hz < .4 ? 3 : 17, T9, 3.4, 1); } S.bx = 52.5; S.by = 34; return; }
                    d = hyp(r.x[p] - o.gs9, r.y[p] - 34); if (!S.j && t > .35 + .7 * hz && d < 38) { S.j = 1; S.dur = hz > .84 ? 3 : 0; jestEkle(i, S.dur ? 3 : hz < .4 ? 17 : hz < .65 ? 1 : 18, T9 + .2, S.dur ? 2.8 : 2.2 + 1.6 * hz, 1); }
                    if (!r.bk) r.bk = { t0: SH.k0 * DT + .5, t1: 1e9, x: r.x[p] + (o.gs9 > 52 ? -9 : 9), y: r.y[p] }; if (t < 1.6 + 1.2 * hz + (S.dur || 0) * .8) { S.bx = o.gs9; S.by = 34; return; } h.var_ = 1; h.x = 52.5 + (o.gs9 > 52 ? 1 : -1) * (6 + 20 * hz); h.y = kis(r.y[p], 6, 62); h.v = 1.15 + .5 * hz;
                }
            }
        };
        /* gol: g = { c: golcü (-1: yok), tm: golü kazanan takım, kendi: kendi kalesine, x, y: topun çizgiyi geçtiği yer, tohum } */
        H.sevinc = function (g) {
            var p = (H.n - 1) % N, i, r, o = { c: g.c, tm: g.tm, gs9: g.x > 52.5 ? PW : 0, gs: g.x > 52.5 ? 1 : -1, say: 0, sakin: g.kendi ? 1 : 0, tohum: g.tohum || 1 }, en = 1e9, od = O.length ? O[O.length - 1] : null;
            if (g.kendi || !(o.c >= 0) || P[o.c].off[p] || P[o.c].tm !== g.tm) { o.c = -1; for (i = 0; i < 22; i++) { r = P[i]; if (r.tm !== g.tm || r.gk || r.off[p]) continue; var d = hyp(r.x[p] - o.gs9, r.y[p] - 34); if (d < en) { en = d; o.c = i; } } if (o.c < 0) o.c = g.tm * 11; }
            r = P[o.c]; var ax = o.gs9 + (o.gs > 0 ? -5 : 5), ay = r.y[p] < 34 ? 4 : PH - 4, dx = ax - r.x[p], dy = ay - r.y[p], l = hyp(dx, dy) || 1, uz = Math.min(l, 12); o.x = r.x[p] + dx / l * uz; o.y = r.y[p] + dy / l * uz; o.ya = Math.atan2(-dx, -dy); o.kos = 2.9;
            var h = Math.abs(Math.sin((g.tohum || 1) * 78.233 + o.c) * 43758.5453) % 1; o.son = o.sakin ? 12 : h < .26 && l > 9 ? 14 : h < .42 ? 15 : h < .58 ? 25 : h < .74 ? 26 : h < .88 ? 27 : 12; if (od) od.ag = 1; for (i = 0; i < 22; i++) P[i].bk = null; sahneKur('gol', o); H.sur(75); return o;
        };
        /* görüntü anı t'den ayrılan dal: geçmiş aynı, gelecek sahnenindir */
        H.dal = function (t, tip, o) {
            var kd = Math.min(H.n - 1, Math.max(1, Math.round(t / DT))); while (kd > 1 && kd * DT > t - .01 && P.some(function (r) { return r.kirQ.indexOf(kd) >= 0; })) kd--;      // dal, yol kesmesinin (devre arası dizilişi) öncesinden ayrılır
            var D = kur({ gk: gk, hs: hs, ws: ws }); D._al(H, P, { bx: bx, by: by, bz: bz, bvx: bvx, bvy: bvy, bvz: bvz, bo: bo, bm: bm }, X, J, T, O, KS, kd, tip || 'dur', o); return D;
        };
        H._al = function (A, AP, B, aX, aJ, aT, aO, aK, k, tip, o) {
            var t = k * DT, i, j, r, a, f, l, kop = function (L, sn) { return L.filter(sn).map(function (e) { return Object.assign({}, e); }); };
            bx.set(B.bx); by.set(B.by); bz.set(B.bz); bvx.set(B.bvx); bvy.set(B.bvy); bvz.set(B.bvz); bo.set(B.bo); bm.set(B.bm); H.n = k + 1; H.t = t;
            kop(aX, function (e) { return e.t0 < t; }).forEach(function (e) { X.push(e); }); kop(aJ, function (e) { return e.t < t; }).forEach(function (e) { J.push(e); }); aK.forEach(function (e) { if (e <= t) KS.push(e); });
            kop(aO, function (e) { return e.t0 <= t; }).forEach(function (e) { if (e.t1 > t) e.t1 = 1e9; O.push(e); }); kop(aT, function (e) { return e.t0 <= t; }).forEach(function (e) { if (e.t1 > t) { e.t1 = 1e9; e.at = 0; } T.push(e); });
            for (i = 0; i < 22; i++) {
                a = AP[i]; r = P[i]; ['x', 'y', 'a', 'fx', 'fy', 'fa', 'off'].forEach(function (n) { r[n].set(a[n]); }); r.hs = a.hs; r.ws = a.ws; r.gay = a.gay; r.fin = Math.min(a.fin, k); if (r.fin < k) { r.fin = a.fin; }
                for (j = Math.max(0, k - 24); j <= Math.min(k, a.fin); j++) { l = j % N; r.x[l] = a.fx[l]; r.y[l] = a.fy[l]; r.a[l] = a.fa[l]; r.sx[l] = r.sy[l] = 0; }      // kök, düzeltilmiş yoldan sürer
                r.kirQ = []; r.giz = a.giz; r.cik = a.cik ? Object.assign({}, a.cik) : null; r.G = a.G ? Object.assign({}, a.G) : null; r.Jt = kop(a.Jt, function (e) { return e.t0 <= t; }); r.C = kop(a.C, function (e) { return e.t <= t; }); r.C.forEach(function (c) { c.coz = 1; c.ox = c.oy = c.dya = 0; c.ra = c.rb = .3; }); r.A = kop(a.A, function (e) { return e.t0 < t; });
                ['L', 'R'].forEach(function (f) { r[f] = a[f].filter(function (e) { return !(e.t0 > t && (e.s0 == null || e.s0 > t)); }).map(function (e) { return Object.assign({}, e); }); l = r[f][r[f].length - 1]; if (l) { if (l.t1 > t) l.t1 = 1e9; if (l.c && l.c.t > t) l.c = null; if (l.t0 > t + .02) l.yh = t; } });
                if (!r.L.length || !r.R.length) { r.L = []; r.R = []; r.son = t; } else { var tl = r.L[r.L.length - 1].t0, tr = r.R[r.R.length - 1].t0; r.son = Math.max(t, tl, tr); r.sir = tl > tr ? 'R' : 'L'; } r.enaz = t + (k > 1 && hyp(r.x[k % N] - r.x[(k - 1) % N], r.y[k % N] - r.y[(k - 1) % N]) > .08 ? .02 : .1);
            }
            sahneKur(tip, o); SH.o.t0 = t; H.sur(60);
        };
        /* dal bitti: ana kayıt dalın durduğu yerden sürer; fark yürüyerek kapanır */
        H.don = function (D, t) {
            var k = Math.min(H.n - 1, Math.round(t / DT)), i, r, d, y, fk = D.t - t, kay = function (e) { e = Object.assign({}, e); ['t', 't0', 't1', 's0', 'ti', 'tk', 'kt'].forEach(function (n) { if (e[n] != null && e[n] < 1e8) e[n] -= fk; }); return e; };
            for (i = 0; i < 22; i++) {
                r = P[i]; d = D.P[i]; if (!d.var || !r.var) { if (d.giz < 1e8) { r.giz = t; if (r.cik) r.cik.s = 1; } continue; } if (r.fin < k) continue; r.fin = k;
                var q = k % N, p = (k + N - 1) % N, a = r.fa[q] + aci(d.yaw - r.fa[q]); y = yol(d, D.t, _kp); r.fx[q] = d.X; r.fy[q] = d.Z; r.fa[q] = a; r.fx[p] = d.X - y[3] * DT; r.fy[p] = d.Z - y[4] * DT; r.fa[p] = a;
                var ey = d.A.filter(function (e) { return e.k !== 'tut' && e.t0 < D.t && e.t1 > D.t; }).map(kay); r.A = r.A.filter(function (e) { return e.t1 <= t || e.t0 > t; });
                if (ey.length) r.A.push(ey[0]); r.A.sort(function (u, v) { return u.t - v.t; });
                ['L', 'R'].forEach(function (f) { r[f] = d[f].filter(function (e) { return e.t0 <= D.t || (e.s0 != null && e.s0 < D.t); }).map(kay); var s = r[f][r[f].length - 1]; if (s) { s.t1 = 1e9; s.c = null; if (s.t0 > t + .02) s.yh = t; } }); if (!r.L.length || !r.R.length) { r.L = []; r.R = []; r.son = t; } else { var tl = r.L[r.L.length - 1].t0, tr = r.R[r.R.length - 1].t0; r.son = Math.max(t, tl, tr); r.sir = tl > tr ? 'R' : 'L'; } r.enaz = t + (hyp(y[3], y[4]) > 2 ? .02 : .1);
                r.C = r.C.filter(function (c) { return c.t > t; }); r.C.forEach(function (c) { if (c.pl) { c.pl = 0; c.f = null; } }); r.Jt = d.Jt.filter(function (e) { return e.t0 < D.t; }).map(kay); r.G = d.G ? Object.assign({}, d.G, { k: k, t1: d.G.t1 < 1e8 ? d.G.t1 - fk : 1e9 }) : ey.length ? null : { k: k, t1: 0 };      // t1: 0 → doğrudan dönüş (ivmesi sınırlı)
            }
        };
        H.sahne = function () { return SH; };
        /* yönlendirme: oyuncu görüntü anından başlayarak hedefe yürür (karta, itiraza, saha dışına), süre bitince kendi yoluna döner.
           o = { x, y | hak: 1 (hakeme), dur: hedefe uzaklık, v: hız, t1: bitiş, bx, by: bakış, cik: 1 (varınca sahadan çıkar) } */
        H.git = function (i, o) { var r = P[i]; if (!r) return; r.G = Object.assign({ k: Math.max(r.fin, 0), t1: 1e9, v: 1.75, dur: 0 }, o); };
        H.birakG = function () { for (var i = 0; i < 22; i++) { P[i].G = null; if (P[i].cik) { P[i].cik.s = 1; P[i].giz = H.t; } } };
        H.hak = null; var _gy = [0, 0, 0];
        function gitAdim(r, k, x, y, a) {
            var G = r.G, q = (k + N - 1) % N, q2 = (k + N - 2) % N, t = k * DT; if (k <= G.k || r.fin !== k - 1) return null; var X0 = r.fx[q], Y0 = r.fy[q], vx = (X0 - r.fx[q2]) / DT, vy = (Y0 - r.fy[q2]) / DT, e = hyp(vx, vy), hx, hy, dl, w, i, c, od = O.length ? O[O.length - 1] : null, akt = t < G.t1; if (e > 9.5) { vx *= 9.5 / e; vy *= 9.5 / e; }
            var ux = x - X0, uy = y - Y0, ul = hyp(ux, uy), ta = 1e9; if (!G.cik) { if (od && od.t1 < 1e8 && od.t1 > t) ta = od.t1; else if (!od || od.t1 <= t) ta = t; for (i = r.C.length - 1; i >= 0; i--) if (r.C[i].t > t && r.C[i].t < ta) ta = r.C[i].t; if (ta - t < ul / 3.4 + .7) akt = false; }
            if (akt) {
                hx = G.x; hy = G.y; if (G.hak && H.hak) { hx = H.hak.x; hy = H.hak.y; } if (hx == null) return null; var dx = hx - X0, dy = hy - Y0; dl = hyp(dx, dy); w = Math.min(G.v, Math.sqrt(2 * 2.2 * Math.max(0, dl - (G.dur || 0) - .05))); if (dl - (G.dur || 0) < (G.h ? .4 : .1)) { w = 0; G.h = 1; } else G.h = 0;
                if (G.cik && dl < .5) { r.giz = Math.min(r.giz, t); if (r.cik) r.cik.s = 1; } hx = dl > .01 ? dx / dl * w : 0; hy = dl > .01 ? dy / dl * w : 0; if (G.bx == null && G.hak && H.hak) { G.yx = H.hak.x; G.yy = H.hak.y; } else { G.yx = G.bx; G.yy = G.by; }
            } else {      // dönüş: kendi yolunun hızı + farkı kapatan yürüyüş
                var tv = tabanT(r, t + DT), bvx = (tv[0] - x) / DT, bvy = (tv[1] - y) / DT; e = hyp(bvx, bvy); if (e > 9) { bvx *= 9 / e; bvy *= 9 / e; } ux -= bvx * DT; uy -= bvy * DT; ul = hyp(ux, uy);      // fark aynı ana göre (yolun bir adımlık ilerlemesi sayılmaz)
                if (ul < .05 && G.d && hyp(bvx - vx, bvy - vy) < .5) { r.G = null; return null; } G.d = 1; w = Math.min(Math.max(2.2, ta < 1e8 ? ul / Math.max(.3, ta - t - .35) : 0), ul * 2.4, 6.5); hx = bvx + (ul > .001 ? ux / ul * w : 0); hy = bvy + (ul > .001 ? uy / ul * w : 0); G.yx = null; e = hyp(hx, hy); if (e > 9.5) { hx *= 9.5 / e; hy *= 9.5 / e; }
            }
            for (i = 0; i < 22; i++) { var s = P[i]; if (s === r || s.off[q] || s.fin < k - 1) continue; var ex = X0 - s.fx[q], ey = Y0 - s.fy[q]; e = hyp(ex, ey); if (e < .95 && e > .01) { hx += ex / e * (.95 - e) * 4; hy += ey / e * (.95 - e) * 4; } }
            var ax = hx - vx, ay = hy - vy, al = hyp(ax, ay), ms = (akt ? 4 : 6.5) * DT; if (al > ms) { ax *= ms / al; ay *= ms / al; } vx += ax; vy += ay; _gy[0] = X0 + vx * DT; _gy[1] = Y0 + vy * DT; e = hyp(vx, vy);
            var ha = a, A0 = r.fa[q]; if (akt) { ha = e > .5 ? Math.atan2(vx, vy) : G.yx != null ? Math.atan2(G.yx - X0, G.yy - Y0) : A0; } else if (ul > .5 && e > .8) ha = Math.atan2(vx, vy); _gy[2] = A0 + kis(aci(ha - A0) * .3, -.24, .24); return _gy;
        }
        /* gövde ayırma payı: adımın kendi içinde çözülür, zamanda iki yönlü yumuşatılır */
        var ix = new Float64Array(22), iy = new Float64Array(22);
        function itme(k) {
            var q = k % N, i, j, it, r, s; ix.fill(0); iy.fill(0);
            for (it = 0; it < 4; it++) for (i = 0; i < 22; i++) {
                r = P[i]; if (r.off[q]) continue;
                for (j = i + 1; j < 22; j++) {
                    s = P[j]; if (s.off[q]) continue; var dx = s.x[q] + ix[j] - r.x[q] - ix[i], dy = s.y[q] + iy[j] - r.y[q] - iy[i]; if (dx > .84 || dx < -.84 || dy > .84 || dy < -.84) continue;
                    var d = hyp(dx, dy); if (d >= .84) continue; if (d < .04) { dx = Math.cos(i + j); dy = Math.sin(i + j); d = 1; } var e = (.84 - Math.min(d, .84)) * .5; if (d === 1) e = .3; dx /= d; dy /= d;
                    var wi = bo[q] === i ? .3 : bo[q] === j ? 1.7 : 1, wj = 2 - wi; ix[i] -= dx * e * wi; iy[i] -= dy * e * wi; ix[j] += dx * e * wj; iy[j] += dy * e * wj;
                }
            }
            for (i = 0; i < 22; i++) { P[i].sx[q] = ix[i]; P[i].sy[q] = iy[i]; }
        }

        /* ================= temasların sınıflanması ================= */
        var ONC = { vur: 5, kafa: 5, tac: 6, elat: 6, kontrol: 3, surme: 2, blok: 3, mud: 3, gogus: 3 };
        function temas(c, hh, k, elde, sim) {
            var r = P[c.id], z = c.z, e, l, i, tur = null; H.C.push(c); if (H.C.length > 400) H.C.splice(0, 100);
            if (c.k === 'kick') {
                if (c.dead === 'throw') tur = 'tac';
                else if (elde && elde.id === c.id && !c.dead) { tur = 'elat'; elde.t1 = c.t; elde.at = c.high ? 2 : 1; elde.ux = c.ux; elde.uy = c.uy; }
                else tur = z > 1.25 ? 'kafa' : 'vur';
            } else if (c.k === 'dok') tur = c.kd === 2 ? (z > 1.5 ? 'kafa' : z > .95 ? 'gogus' : 'kontrol') : 'surme';
            else if (c.k === 'kafa') { c.bek = 1; return; }
            else if (c.k === 'blok' || c.k === 'sek') tur = c.k === 'sek' ? (z > 1.5 ? 'kafa' : z > .95 ? 'gogus' : 'kontrol') : z > 1.1 || c.govde ? null : 'blok';
            else if (c.k === 'mud') { var tb9 = taban(r, k), uz = hyp(c.x - tb9[0], c.y - tb9[1]); if (c.tur === 'slide' || (uz > 1.45 && c.res === 'foul')) { eylem(r, kayKur(r, { k: 'kay', t: c.t, x: c.x, y: c.y, z: 0, o: c.o })); return; } if (uz > 1.45 && c.res !== 'tackle') return; tur = 'mud'; }
            else if (c.k === 'kurt' || c.k === 'uzan' || c.k === 'tut') { kaleci(r, c, sim); return; }
            else if (c.k === 'gkal') {
                for (i = 0; i < hh.length; i++) if ((hh[i].k === 'tut' || hh[i].k === 'kurt') && hh[i].id === c.id) return;
                var ark = c.from >= 0 && P[c.from] && P[c.from].tm === r.tm; if (!c.el || (ark && z < .6)) { c.ux = c.vx; c.uy = c.vy; tur = 'kontrol'; } else { c.tut = 1; kaleci(r, c, sim); return; }
            }
            if (!tur) return;
            e = { tur: tur, t: c.t, x: c.x, y: c.y, z: z, ayak: tur === 'vur' ? (c.foot === 'L' ? 'L' : 'R') : null, ux: c.ux != null ? c.ux : c.dx != null ? c.dx : c.vx, uy: c.uy != null ? c.uy : c.dy != null ? c.dy : c.vy, sut: c.shot || 0, uz: c.high || 0, gx: c.vx, gy: c.vy, olu: c.dead ? 1 : 0, o: ONC[tur], coz: 0, res: c.res };
            e.v = hyp(e.ux, e.uy); kisalt(r, e.t);
            /* yakın temaslar: önemli olan kalır (tek dokunuşla vuruş: kontrol ayrı bir hareket değildir) */
            for (l = r.C.length - 1; l >= 0; l--) { var f = r.C[l]; if (f.t < e.t - .24) break; if (f.pl) continue; if (Math.abs(f.t - e.t) < (f.tur === 'surme' && e.tur === 'surme' ? .16 : .22)) { if (f.o > e.o) return; r.C.splice(l, 1); } }
            r.C.push(e); r.C.sort(function (a, b) { return a.t - b.t; }); if (r.C.length > 90) r.C.splice(0, 30);
        }
        function eylem(r, e) { var s = r.A.length ? r.A[r.A.length - 1] : null; if (s && s.k !== 'tut' && e.t < s.t1 - .15) return null; r.A.push(e); if (r.A.length > 24) r.A.splice(0, 8); return e; }

        /* ================= kök yolu ================= */
        var GK = [], gi; for (gi = -6; gi <= 6; gi++) GK.push(Math.exp(-gi * gi / (2 * 2.3 * 2.3)));
        function kirik(r, k) { var a = 0, b = 1e9; for (var i = 0; i < r.kirQ.length; i++) { if (r.kirQ[i] <= k) a = Math.max(a, r.kirQ[i]); else b = Math.min(b, r.kirQ[i]); } r.ka = a; r.kb = b - 1; }
        var yb = [0, 0, 0];
        function taban(r, k) {      // yumuşatılmış simülasyon yolu + gövde ayırma (temas kayması yok)
            var lo = Math.max(0, H.n - N + 2), hi = H.n - 1, i, w = 0, x = 0, y = 0, a = 0, g, q; kirik(r, k); lo = Math.max(lo, r.ka); hi = Math.min(hi, r.kb);
            for (i = -6; i <= 6; i++) { var m = k + i; if (m < lo || m > hi) { if (k > hi - 6 || k < lo + 6) continue; continue; } g = GK[i + 6]; /* uçta pencere simetrik kalır: yol geri kalmasın */ if (k - i < lo || k - i > hi) continue; q = m % N; w += g; x += g * (r.x[q] + r.sx[q]); y += g * (r.y[q] + r.sy[q]); a += g * r.a[q]; }
            if (!w) { q = kis(k, lo, hi) % N; yb[0] = r.x[q] + r.sx[q]; yb[1] = r.y[q] + r.sy[q]; yb[2] = r.a[q];
                if (k > hi && hi === H.n - 1 && hi > lo && hi !== r.ka) {      // simülasyon bekliyor, kayıt bitti: oyuncu hızıyla, yavaşlayarak sürer (yerinde donmaz)
                    var q1 = (hi - 1) % N, vx = (r.x[q] - r.x[q1]) / DT, vy = (r.y[q] - r.y[q1]) / DT, e = hyp(vx, vy), u = .5 * (1 - Math.exp(-(k - hi) * DT / .5)); if (e > .1) { if (e > 9.5) u *= 9.5 / e; yb[0] += vx * u; yb[1] += vy * u; }
                }
                return yb; }
            yb[0] = x / w; yb[1] = y / w; yb[2] = a / w; return yb;
        }
        var tb0 = [0, 0, 0], tb1 = [0, 0, 0];
        function tabanT(r, t) { var u = t / DT, k = Math.floor(u), f = u - k, a, b; a = taban(r, k); tb0[0] = a[0]; tb0[1] = a[1]; tb0[2] = a[2]; b = taban(r, k + 1); tb1[0] = tb0[0] + (b[0] - tb0[0]) * f; tb1[1] = tb0[1] + (b[1] - tb0[1]) * f; tb1[2] = tb0[2] + (b[2] - tb0[2]) * f; return tb1; }
        /* temas için kök kayması: top, vuran ayağın rahat erişim bölgesinde olsun */
        function coz(r, c) {
            if (c.coz) return; c.coz = 1; var b = tabanT(r, c.t), px = b[0], py = b[1], ya = b[2], k = Math.floor(c.t / DT), B = topT(c.t, 1), v; c.bx = B[0]; c.by = B[1]; c.bz = B[2];
            var b2 = tabanT(r, c.t - .12); v = hyp(px - b2[0], py - b2[1]) / .12; c.hiz = v; b = tabanT(r, c.t); px = b[0]; py = b[1];
            var ua = Math.atan2(c.ux, c.uy), dy = aci(ua - ya), sn = c.tur === 'vur' ? (c.sut ? .75 : 1.05) : c.tur === 'kafa' ? .9 : c.tur === 'tac' || c.tur === 'elat' ? .35 : 9; c.dya = 0;
            if (c.v > .5 && Math.abs(dy) > sn) c.dya = dy - (dy > 0 ? sn : -sn); if (c.tur === 'blok' || c.tur === 'mud') { var ta = Math.atan2(c.bx - px, c.by - py), dt = aci(ta - ya); if (Math.abs(dt) > .9) c.dya = dt - (dt > 0 ? .9 : -.9); }
            ya += c.dya; c.ya = ya; var fx = Math.sin(ya), fy = Math.cos(ya), rx = -fy, ry = fx, ex = c.bx - px, ey = c.by - py, f = ex * fx + ey * fy, s = ex * rx + ey * ry, f0, f1, s0, s1, ust;      // rx, ry: oyuncunun sağı
            if (c.tur === 'vur') { var g = c.ayak === 'L' ? -1 : 1; f0 = .16; f1 = .5; s0 = g > 0 ? -.04 : -.26; s1 = g > 0 ? .26 : .04; ust = 1.6; }
            else if (c.tur === 'surme') { f0 = .1; f1 = .62 + .03 * v; s0 = -.34; s1 = .34; ust = .6; }
            else if (c.tur === 'kontrol') { f0 = .05; f1 = .62; s0 = -.42; s1 = .42; ust = .9; }
            else if (c.tur === 'kafa') { f0 = .1; f1 = .2; s0 = -.07; s1 = .07; ust = 1.4; }
            else if (c.tur === 'gogus') { f0 = .24; f1 = .32; s0 = -.1; s1 = .1; ust = 1; }
            else if (c.tur === 'tac') { f0 = f1 = .3; s0 = s1 = 0; ust = .5; }
            else if (c.tur === 'elat') { f0 = -9; f1 = 9; s0 = -9; s1 = 9; ust = 0; }
            else { f0 = -.1; f1 = .72; s0 = -.55; s1 = .55; ust = c.tur === 'mud' ? 1.5 : .8; }
            var of = f - kis(f, f0, f1), os = s - kis(s, s0, s1), ox = fx * of + rx * os, oy = fy * of + ry * os, ol = hyp(ox, oy); if (ol > ust) { ox *= ust / ol; oy *= ust / ol; ol = ust; }
            c.ox = ox; c.oy = oy; c.ol = ol; c.ra = kis(ol / 1.8, .24, .74); c.rb = kis(ol / 1.7, .3, .95); c.rd = Math.max(.36, Math.abs(c.dya) / 5); if (c.tur === 'tac') c.rb = .9;
            c.s = s - (rx * ox + ry * oy); if (!c.ayak) c.ayak = null;
        }
        function kesK(r, k) {      // k. adımın kesin kök konumu
            var b, x, y, a, t = k * DT, i, c, sw = 0, ox = 0, oy = 0, oa = 0, w, sa = 0;
            if (r.tah === k - 1 && r.fin === k - 1 && k <= H.n - 1 && !r.G) {      // kayıtsız sürdürülen yolun sonu: gerçek yolla fark, ivmesi sınırlı dönüşle kapanır (sıçrama ya da ani koşu olmaz)
                b = taban(r, k - 1); c = (k - 1) * DT; i = (k - 1) % N; if (hyp(r.fx[i] - b[0], r.fy[i] - b[1]) > .05 && !r.A.some(function (e) { return e.k !== 'tut' && e.t1 > c && e.t0 < c + .3; })) r.G = { k: k - 1, t1: 0 };
            }
            if (k > H.n - 4) r.tah = k; b = taban(r, k); x = b[0]; y = b[1]; a = b[2];
            for (i = r.C.length - 1; i >= 0; i--) { c = r.C[i]; if (c.t < t - 1.2) break; if (c.t > t + .75) continue; coz(r, c); w = t < c.t ? yum(1 - (c.t - t) / c.ra) : yum(1 - (t - c.t - .06) / c.rb); if (w > 0) { ox += c.ox * w; oy += c.oy * w; sw += w; } w = t < c.t ? yum(1 - (c.t - t) / (c.rd || .36)) : yum(1 - (t - c.t - .1) / (c.rd || .4)); if (w > 0) { oa += c.dya * w; sa += w; } }
            if (sw > 1) { ox /= sw; oy /= sw; } if (sa > 1) oa /= sa;
            x += ox; y += oy; a += oa;
            for (i = r.A.length - 1; i >= 0; i--) {      // yerdeki hareket: kök, gövdeyle birlikte gider; kalkınca yoluna yürüyerek döner
                c = r.A[i]; if (c.k === 'tut' || t <= c.t0) continue; if (t > c.kt + 9) break;
                if (t <= c.kt) { yer(c, t); w = yum((t - c.t0) / .15); x = ara(x, _yr[0], w); y = ara(y, _yr[1], w); a += aci(c.ya - a) * w; c.kx = null; }
                else { if (c.kx == null) { c.kx = c.lx - x; c.ky = c.ly - y; c.ka = aci(c.ya - a); c.ks = kis(hyp(c.kx, c.ky) / 2, .5, 8); } w = 1 - yum((t - c.kt) / c.ks); x += c.kx * w; y += c.ky * w; a += c.ka * yum(1 - (t - c.kt) / .6); }
                break;
            }
            var q = k % N, p = (k + N - 1) % N; kirik(r, k);
            if (r.fin === k - 1 && k > 1 && k !== r.ka && k !== r.ilk) {      // hız sınırları: gövde 10 m/sn (simülasyon daha hızlıysa onunki), dönüş 11 rad/sn
                var dx = x - r.fx[p], dy = y - r.fy[p], d = hyp(dx, dy), sn = Math.max(.4, hyp(r.x[q] - r.x[p], r.y[q] - r.y[p]) * 1.25); if (d > sn) { x = r.fx[p] + dx * sn / d; y = r.fy[p] + dy * sn / d; }
                var sd = d < .09 ? .24 : d < .16 ? ara(.24, .44, (d - .09) / .07) : .44; if (sd < .44) for (i = r.C.length - 1; i >= 0; i--) { if (r.C[i].t < t - .3) break; if (r.C[i].t < t + .6) { sd = .44; break; } } a = r.fa[p] + kis(a - r.fa[p], -sd, sd);      // ağır oyuncu yerinde en çok 6 rad/sn döner
            }
            if (r.G && (k === r.ka || k === r.ilk) && !r.G.cik) r.G = null;      // kesme: yolun önceki adımı yok, dönülecek fark da yok
            if (r.G) { var gy = gitAdim(r, k, x, y, a); if (gy) { x = gy[0]; y = gy[1]; a = gy[2]; } }
            r.fx[q] = x; r.fy[q] = y; r.fa[q] = a; r.fin = k;
        }
        function kesHep(r, k) { if (r.fin < 0 || k - r.fin > 200) { r.fin = Math.max(-1, k - 60, H.n - N + 10); r.ilk = r.fin + 1; } while (r.fin < k) kesK(r, r.fin + 1); }
        function yol(r, t, o) {      // kök (x, y, yön, vx, vy)
            var u = Math.max(0, t / DT), k = Math.floor(u), f = u - k; kesHep(r, k + 2); kirik(r, k); var k0 = Math.max(k - 1, r.ka, 0), k2 = Math.min(k + 1, Math.max(k, r.kb)), k3 = Math.min(k + 2, Math.max(k, r.kb)), q0 = k0 % N, q1 = k % N, q2 = k2 % N, q3 = k3 % N;
            var m0x = (r.fx[q2] - r.fx[q0]) / 2, m0y = (r.fy[q2] - r.fy[q0]) / 2, m1x = (r.fx[q3] - r.fx[q1]) / 2, m1y = (r.fy[q3] - r.fy[q1]) / 2, f2 = f * f, f3 = f2 * f, a = 2 * f3 - 3 * f2 + 1, b = f3 - 2 * f2 + f, c = -2 * f3 + 3 * f2, d = f3 - f2;
            o[0] = a * r.fx[q1] + b * m0x + c * r.fx[q2] + d * m1x; o[1] = a * r.fy[q1] + b * m0y + c * r.fy[q2] + d * m1y; o[2] = r.fa[q1] + (r.fa[q2] - r.fa[q1]) * f; o[3] = (m0x + (m1x - m0x) * f) / DT; o[4] = (m0y + (m1y - m0y) * f) / DT; return o;
        }

        /* ================= adım planı ================= */
        var ya0 = [0, 0, 0, 0, 0], ya1 = [0, 0, 0, 0, 0], ya2 = [0, 0, 0, 0, 0];
        function dik(r, f, t, o) {      // t anında ayağın rahat basış yeri
            var y = yol(r, t, ya1), v = hyp(y[3], y[4]), g = f === 'R' ? 1 : -1, w = ara(.125, .055, kis(v / 4, 0, 1)); if (r.gk && v < 2) w = .19;
            o.x = y[0] - Math.cos(y[2]) * w * g; o.y = y[1] + Math.sin(y[2]) * w * g; o.a = y[2] - g * .13; return o;
        }
        function bas(r, f, t0, t, o) { var l = r[f], s = l[l.length - 1], p = { t0: t0, t1: 1e9, x: 0, y: 0, a: 0 }; dik(r, f, t, p); if (o) for (var q in o) p[q] = o[q]; l.push(p); if (l.length > 140) l.splice(0, 40); return p; }
        function yerles(r, t) { ['L', 'R'].forEach(function (f) { var l = r[f], s = l[l.length - 1]; if (s && s.t1 > t) s.t1 = t; if (s && s.t0 > t) { s.t0 = t; } bas(r, f, t, t + .02, { sw: 0 }); }); r.son = t; r.sir = 'R'; }
        function salla(r, f, t0, t1, c, ek) {      // f ayağı t0'da kalkar, t1'de basar; c: arada dokunacağı temas
            var l = r[f], s = l[l.length - 1], yk; t0 = Math.max(t0, s.t0 + .05, r.enaz); while (t0 > s.t0 + .07 && t0 > r.enaz) { yk = yol(r, t0, ya0); if (hyp(yk[0] - s.x, yk[1] - s.y) < .6) break; t0 -= .02; } if (t1 < t0 + .09) t1 = t0 + .09; if (!c) { yk = dik(r, f, t1, {}); t1 = Math.max(t1, t0 + Math.min(.3, hyp(yk.x - s.x, yk.y - s.y) / 13)); } var ks = 1e9; for (var qi = 0; qi < r.kirQ.length; qi++) { var kq = r.kirQ[qi] * DT; if (kq > t0 + .02 && kq < ks) ks = kq; } if (t1 > ks - .01) t1 = Math.max(t0 + .02, ks - .01);      // adım yol kesmesini (yeni diziliş) aşamaz: ayak öbür yarıdaki yere uçmasın
            s.t1 = t0;
            var y = yol(r, (t0 + t1) / 2, ya0), v = hyp(y[3], y[4]), p = bas(r, f, t1, Math.min(t1 + Math.min(.16, basis(v) * .45), Math.max(t1, ks - .005)), { sw: 1, s0: t0, c: c || null, v: v }); if (ek) for (var q in ek) p[q] = ek[q]; else { y = yol(r, t1, ya0); var dx = p.x - y[0], dy = p.y - y[1], d = hyp(dx, dy); if (d > .42) { p.x = y[0] + dx * .42 / d; p.y = y[1] + dy * .42 / d; } }      // ayak, gövdenin en çok 42 cm önüne basar
            if (c) { c.pl = 1; c.f = f; } return p;
        }
        /* görüntü geriye atladı (tekrar): gösterilen bölüm canlıda atlanmış olabilir, o bölümün kök yolu ve adımları yoktur; hepsi buradan baştan kurulur */
        function geriSar(t, k) {
            for (var i = 0; i < 22; i++) { var r = P[i], j, c; r.fin = Math.max(-1, k - 60, H.n - N + 10); r.ilk = r.fin + 1; r.tah = -9; r.G = null; r.L = []; r.R = []; r.son = 0; r.enaz = 0; r.kirP = null; for (j = r.C.length - 1; j >= 0; j--) { c = r.C[j]; if (c.t < t - 1) break; if (c.tur !== 'el') { c.pl = 0; c.zp = 0; c.f = null; } } }
        }
        /* sahneden dönüşte havadaki ayak: basacağı yer sahnenin yoluna göre planlanmıştı; oyunun yoluna göre, salınım sürerken (en çok 14 m/sn) kaydırılır */
        function yenHedef(r, f) {
            var s = null, t = H.t, d, e, m; for (var j = r[f].length - 1; j >= 0 && j > r[f].length - 5; j--) if (r[f][j].yh != null) { s = r[f][j]; break; } if (!s) return;      // sonraki adımlar çoktan planlanmış olabilir
            if (t >= s.t0 || t < s.yh - .1) { s.yh = null; return; } if (t <= s.yh) return;      // dalın başı adıma yuvarlanır: görüntü anı bir iki yüzde birlik geride olabilir
           
            var o = dik(r, f, s.t0 + .04, {}); d = hyp(o.x - s.x, o.y - s.y); m = Math.max(0, t - s.yh) * 14; s.yh = t; if (d < 1e-3) return; e = Math.min(1, m / d); s.x += (o.x - s.x) * e; s.y += (o.y - s.y) * e; s.a += aci(o.a - s.a) * e;
        }
        function geriAl(r, t) { ['L', 'R'].forEach(function (f) { var l = r[f]; while (l.length > 1 && l[l.length - 1].t0 >= t) { var c = l.pop().c; if (c) c.pl = 0; } l[l.length - 1].t1 = 1e9; }); r.son = Math.min(r.son, t - .001); r.sir = 'R'; }
        function adimla(r, hedef) {      // hedef anına dek basışları planla
            var koru = 0, i, c;
            r.L.length && yenHedef(r, 'L'); r.R.length && yenHedef(r, 'R');
            if (!r.L.length) yerles(r, Math.max(0, hedef - .4)); else if (hedef - r.son > 6) yerles(r, hedef - 1);
            for (i = 0; i < r.kirQ.length; i++) { var kt = r.kirQ[i] * DT; if (r.son > kt + .011 && r.son < kt + 1.2 && hedef > kt && r.kirP !== r.kirQ[i] && r.L[r.L.length - 1].t0 !== kt) { r.kirP = r.kirQ[i]; geriAl(r, kt); } }      // yol kesmesi planın içinde kaldı: sonrası yeni yola göre planlanır
            var kg = 0, kisit = function () { if (kg && r.son > kg * DT - .005) r.son = kg * DT - .005; return r.son < hedef; };      // adım kesmede bitirildiyse plan da oradan sürer
            while (kisit() && koru++ < 200) {
                var t = r.son; kirik(r, Math.floor(t / DT)); var kk = r.kb + 1; if (kk < 1e8 && kk * DT <= t + .3) { if (kk * DT - t > .1) { var yk9 = yol(r, t, ya0); if (hyp(yk9[3], yk9[4]) > 1) salla(r, r.sir, t - .1, kk * DT - .01, null); } yerles(r, kk * DT); kg = 0; r.kirQ = r.kirQ.filter(function (q) { return q > kk || q * DT > t - 40; }); r.son = kk * DT + .01; continue; } kg = kk < 1e8 ? kk : 0;      // kk: yerles → yol, r.kb'yi değiştirir (v215: okunan sınır 1e9 olunca planlama duruyor, bacaklar eski yerinde kalıyordu)
                var y = yol(r, t + .14, ya0), v = hyp(y[3], y[4]), v5, dn = y[2]; y = yol(r, t + .42, ya0); v5 = hyp(y[3], y[4]); dn = Math.abs(y[2] - dn) / .28; if (v5 > v) v = v5 > 1 ? ara(v, v5, .8) : ara(v, v5, .4); var I = 1 / kadans(v); c = null; if (dn > 1.2) I = Math.min(I, Math.max(.2, 1.15 / dn));      // yerinde dönerken adımlar sıklaşır (basan ayak gövdeyle dönmez)
                for (i = 0; i < r.C.length; i++) if (!r.C[i].pl && r.C[i].t > t - .02 && r.C[i].tur !== 'tac' && r.C[i].tur !== 'elat' && r.C[i].tur !== 'gogus') { c = r.C[i]; break; } else if (!r.C[i].pl && r.C[i].t <= t - .02) r.C[i].pl = 2;
                if (c && c.t > t + 1.1) c = null;
                if (c) {
                    coz(r, c); var ziplama = c.tur === 'kafa' ? kis(c.bz + R0 - 1.70 * r.hs, 0, .62) : 0;
                    if (c.tur === 'kafa') {
                        if (ziplama < .07) { c.pl = 1; c.zp = 0; continue; }
                        var tu = Math.sqrt(2 * ziplama / 9.81); c.zp = ziplama; c.zt = tu; var kalk = c.t - tu;
                        if (kalk - t < I * 1.25) { if (kalk < t + .02) kalk = t + .02; var in1 = c.t + tu; c.pl = 1; salla(r, 'L', kalk, in1, null, { hv: 1 }); salla(r, 'R', kalk + .015, in1 + .03, null, { hv: 1 }); r.son = in1 + .03; r.sir = 'L'; continue; }
                    } else {
                        var on = c.tur === 'vur' ? (c.sut || c.uz ? .17 : .13) : .1, ts = c.t - on, R = ts - t, m = Math.max(0, Math.round(R / I));      // destek ayağının basacağı an
                        var F = c.ayak; if (!F) { F = (m % 2 === 0) ? r.sir : (r.sir === 'R' ? 'L' : 'R'); if (Math.abs(c.s) > .2 && c.tur !== 'surme') F = c.s > 0 ? 'R' : 'L'; }      // m adım sonra vuracak ayak: m çiftse sıradaki
                        var des = F === 'R' ? 'L' : 'R'; if (((m % 2 === 0) ? r.sir : (r.sir === 'R' ? 'L' : 'R')) !== F) { var eb = v > 3 ? .125 : .19; if (m > 0 && R / (m + 1) < eb) m--; else if (R / (m + 1) >= eb) m++; else { if (c.tur === 'vur' && R > .1) m = 1; else F = r.sir; } }
                        if (m <= 0 || R <= .1) {      // destek hazır: vuruş salınımı
                            F = m <= 0 && c.ayak && R > -.1 && c.ayak !== r.sir ? c.ayak : r.sir; if (F !== r.sir) { var sd = r[r.sir][r[r.sir].length - 1], yd = yol(r, c.t, ya0); if (hyp(sd.x - yd[0], sd.y - yd[1]) > .7) F = r.sir; }      // destek olacak ayak çok geride kaldıysa o ayakla vurur (iki ayak birden havada kalmaz)
                            var on2 = c.tur === 'vur' ? (c.sut || c.uz ? .34 : .26) : .2, art = c.tur === 'vur' ? (c.sut || c.uz ? ara(.34, .22, kis((v - 2.5) / 3.5, 0, 1)) : ara(.25, .2, kis((v - 2.5) / 3.5, 0, 1))) : c.tur === 'surme' ? kis(I * .42, .09, .16) : .16;
                            var pr = r[F][r[F].length - 1], kal = Math.max(pr.t0 + .04, c.t - on2); salla(r, F, Math.min(kal, c.t - .07), c.t + art, c); r.son = c.t + art; r.sir = F === 'R' ? 'L' : 'R'; continue;
                        }
                        I = kis(R / m, .15, .62);
                        if (m === 1 && c.tur === 'vur') {      // destek ayağı topun yanına
                            var fa = Math.atan2(c.ux, c.uy), g = c.ayak === 'L' ? 1 : -1, sf = r.sir, p1 = {}; dik(r, sf, ts + .08, p1); var tx = c.bx - Math.sin(fa) * .1 - Math.cos(fa) * .27 * g, ty = c.by - Math.cos(fa) * .1 + Math.sin(fa) * .27 * g, dl = hyp(tx - p1.x, ty - p1.y), kx = dl > .4 ? .4 / dl : 1;
                            salla(r, sf, Math.max(r[sf][r[sf].length - 1].t0 + .06, ts - Math.min(.34, 2 * I - basis(v))), ts, null, { x: p1.x + (tx - p1.x) * kx, y: p1.y + (ty - p1.y) * kx }); r.son = ts; r.sir = sf === 'R' ? 'L' : 'R'; continue;
                        }
                    }
                } else if (v < .4) {      // duruyor: yalnız gerekirse adım
                    var en = null, ek = 0, ff; ['L', 'R'].forEach(function (f) { var s = r[f][r[f].length - 1], d = dik(r, f, t + .4, {}), h = hyp(d.x - s.x, d.y - s.y) / .16 + Math.abs(aci(d.a - s.a)) / .55; if (h > 1 && h > ek) { ek = h; en = f; } });
                    if (!en) { r.son = t + .08; continue; } var dS = dn > 1.2 ? kis(.8 / dn, .18, .34) : .34; salla(r, en, t + .02, t + .02 + dS, null); r.son = t + .02 + dS; r.sir = en === 'R' ? 'L' : 'R'; continue;
                }
                var f1 = r.sir, tl = t + I, sal = Math.max(.14, 2 * I - basis(v)); salla(r, f1, Math.max(r[f1][r[f1].length - 1].t0 + .05, tl - sal), tl, null); r.son = tl; r.sir = f1 === 'R' ? 'L' : 'R';
            }
        }

        /* ================= kaleci ve yer hareketleri ================= */
        var _uc = [0, 0, 0];
        function ucus(q, t) { var z = bz[q] + bvz[q] * t - 4.905 * t * t; _uc[0] = bx[q] + bvx[q] * t; _uc[1] = by[q] + bvy[q] * t; _uc[2] = z < 0 ? 0 : z; return _uc; }
        function kaleci(r, c, sim) {
            var k = H.n - 1, tk = k * DT, b = taban(r, k), px = b[0], py = b[1], q0 = (k + N - 1) % N, V = hyp(bvx[q0], bvy[q0]), canli = k > 0 && bm[q0] === 0, ya = V < 2 ? b[2] : Math.atan2(-bvx[q0], -bvy[q0]), fx = Math.sin(ya), fy = Math.cos(ya), rx = -fy, ry = fx;
            var son = r.A.length ? r.A[r.A.length - 1] : null; if (son && c.t < son.t1 && (son.k === 'uc' || son.t > c.t - .3)) { if (c.tut) elAl(r, c.t, [c.x, c.y, c.z], c); return; }
            var e = { ya: ya, el: c.tut ? 1 : 0, kac: c.k === 'uzan' ? 1 : 0 }, x = c.x, y = c.y, z = c.z, t = c.t, f, s, oi = 0;
            if (e.kac && canli) {      // uzanıp yetişemediği şut: hareket, topun kaleciye en yakın geçtiği anda olur (günlük bir iki adım geç gelebilir)
                var en = 1e9, m, dd; for (m = 0; m < 22; m++) { q0 = (k + N - m) % N; if (k - m < 1 || bm[q0] !== 0) { if (m) break; continue; } dd = Math.abs((bx[q0] - px) * fx + (by[q0] - py) * fy); if (dd < en) { en = dd; t = (k - m) * DT; x = bx[q0]; y = by[q0]; z = bz[q0]; } else if (m > 3) break; }
            }
            /* simülasyon kurtarışı top daha kalecinin 2-3 m önündeyken sonuçlandırır: top, ellere varana dek kendi uçuşunu sürdürür */
            if (!e.kac && canli) {
                f = (bx[q0] - px) * fx + (by[q0] - py) * fy; oi = V > 4 ? kis(f * .42, 0, 1) : 0; var ta = V > 4 ? kis((f - .42 - oi) / V, DT, .34) : DT; ucus(q0, ta); x = _uc[0]; y = _uc[1]; z = _uc[2]; t = tk - DT + ta; if (z > 2.9) z = 2.9;
                X.push({ t0: tk - DT, t1: t, q: q0, x: bx[q0], y: by[q0], z: bz[q0], vx: bvx[q0], vy: bvy[q0], vz: bvz[q0], ex: x, ey: y, ez: z, b: e.el ? .01 : .5 }); if (X.length > 40) X.splice(0, 10);
            }
            var ex = x - px, ey = y - py, zc = z + R0; f = ex * fx + ey * fy; s = ex * rx + ey * ry; var d = Math.abs(s); e.t = t; e.x = x; e.y = y; e.z = zc; e.s = s < 0 ? -1 : 1; e.d = d;
            if (!e.kac && ((d < .62 && zc < 2.75) || (c.k === 'tut') || (e.el && V < 11 && d < 1.7))) {      // ayakta (gerekirse sıçrayarak / eğilerek) tutuş
                e.k = 'tut'; e.zp = kis(zc - 2.06 * r.hs, 0, .6); e.eg = kis((.95 - zc) / .7, 0, 1); e.t0 = t - .34; e.t1 = t + (e.el ? .5 : .3);
                var fh = zc < .7 ? .42 : .34, ox = fx * (f - kis(f, .25, fh)) + rx * s, oy = fy * (f - kis(f, .25, fh)) + ry * s, ol = hyp(ox, oy), us = 2.3; if (ol > us) { ox *= us / ol; oy *= us / ol; ol = us; }
                r.C.push({ tur: 'el', t: t, x: x, y: y, z: z, ux: fx, uy: fy, v: 0, coz: 1, pl: 1, ox: ox, oy: oy, ol: ol, dya: aci(ya - b[2]), ra: kis(ol / 1.9, .3, .74), rb: kis(ol / 1.6, .7, 1.1), rd: .5, bx: x, by: y, bz: z, o: 9, ya: ya, s: 0, hiz: 0 }); r.C.sort(function (a, b) { return a.t - b.t; });
            } else {      // uçuş: gövde eğimi, topa erişecek kalça yeri
                /* [v215] yana giden topta gövde yatay uçar (kalça topun yüksekliğine yakın), üstüne gelen yüksek topta dik sıçrar. Kalça en çok 1,42 m yükselir: daha yükseğe yetişemez, top ellerin üstünden geçer. */
                e.k = 'uc'; var hzT = kis(.6 + .36 * Math.min(d, 2), .62, 1.25), th = Math.acos(kis((zc - hzT) / 1.17, -.06, .985)); if (zc < .75) th = Math.max(th, 1.45); e.th = th; var hd = 1.17 * Math.sin(th) * r.hs, hz = kis(zc - 1.17 * Math.cos(th) * r.hs, .24, 1.42); e.hz = hz;
                var git = kis(d - hd, .1, 2.3), il = kis(f, -.5, 1.4); e.ts = kis(.34 + .11 * d + .1 * Math.max(0, il), .38, .66); e.t0 = t - e.ts; b = tabanT(r, e.t0); e.px = b[0]; e.py = b[1]; e.hx = px + rx * e.s * git + fx * il; e.hy = py + ry * e.s * git + fy * il;
                e.ti = t + kis(Math.sqrt(2 * Math.max(.02, hz - .2) / 9.81), .1, .48); var ks = d < .6 && zc > 1.2 ? .08 : .3 + .18 * git; e.lx = e.hx + rx * e.s * ks; e.ly = e.hy + ry * e.s * ks; e.dik = th < .45 && hz > .8 ? 1 : 0; kalkis(e, e.ti + (e.dik ? .05 : e.el ? .55 : e.kac ? 1.15 : .4));
            }
            if (eylem(r, e) && c.tut) elAl(r, t, [x, y, z], c); else if (c.tut) elAl(r, c.t, [c.x, c.y, c.z], c);
        }
        function elAl(r, t, p, c) { var s = T.length ? T[T.length - 1] : null; if (s && s.t1 > 1e8) { if (s.id === r.i) return; s.t1 = t; } T.push({ id: r.i, t0: t, t1: 1e9, x: p[0], y: p[1], z: p[2], at: 0 }); if (T.length > 60) T.splice(0, 20); }
        var KLK = { uc: 1, kay: .75, dus: .95 };
        function kalkis(e, tk) { e.tk = tk; e.t1 = tk + KLK[e.k]; e.kt = tk + .3; e.kx = null; }
        function kisalt(r, t) { var e = r.A.length ? r.A[r.A.length - 1] : null, y; if (!e || e.k === 'tut' || t > e.t1) return; y = Math.max(e.ti + .1, t - .95); if (y < e.tk) kalkis(e, y); }      // yerdeki oyuncunun sırası geldi: erken kalkar
        function kayKur(r, e) {
            e.t0 = e.t - .36; var b = tabanT(r, e.t0), a, d, b1, v, ek; e.px = b[0]; e.py = b[1]; a = b[2]; d = hyp(e.x - b[0], e.y - b[1]); if (d > .5) a = Math.atan2(e.x - b[0], e.y - b[1]); e.ya = a; b1 = tabanT(r, e.t0 - .1); v = hyp(e.px - b1[0], e.py - b1[1]) / .1; ek = kis(v * .16, .25, .9);
            var g = Math.max(0, Math.min(d - .95, 2.6)); e.hx = e.px + Math.sin(a) * g; e.hy = e.py + Math.cos(a) * g; e.lx = e.hx + Math.sin(a) * ek; e.ly = e.hy + Math.cos(a) * ek; e.ti = e.t + .4; e.s = 1; kalkis(e, e.t + .7); return e;
        }
        /* faul: düşen oyuncu (köprü ya da olay taraması çağırır) */
        H.dus = function (id, sx, sy, t) {
            var r = P[id], k = H.n - 1, b = taban(r, k), q = k % N, q2 = Math.max(0, k - 4) % N, vx = (r.x[q] - r.x[q2]) / .16, vy = (r.y[q] - r.y[q2]) / .16, v = Math.min(6, hyp(vx, vy)), e = { k: 'dus', t: t != null ? t : k * DT, v: v, s: (r.i % 2) ? 1 : -1 }; e.t0 = e.t; b = tabanT(r, e.t); e.ya = v > .8 ? Math.atan2(vx, vy) : b[2]; e.ya = b[2] + aci(e.ya - b[2]);
            var g = .35 + v * .16; e.px = b[0]; e.py = b[1]; e.hx = b[0] + Math.sin(e.ya) * g; e.hy = b[1] + Math.cos(e.ya) * g; e.lx = e.hx + Math.sin(e.ya) * .25; e.ly = e.hy + Math.cos(e.ya) * .25; e.ti = e.t + .42; kalkis(e, e.t + 1.7); return eylem(r, e);
        };
        var _yr = [0, 0, 0];
        function yer(e, t) {      // yerdeki hareketin kökü ve ilerlemesi
            var u; if (e.k === 'dus') { u = 1 - Math.pow(1 - kis((t - e.t0) / (e.ti - e.t0 + .15), 0, 1), 2); _yr[0] = ara(e.px, e.lx, u); _yr[1] = ara(e.py, e.ly, u); _yr[2] = u; return; }
            if (t < e.t) { u = kis((t - e.t0) / (e.t - e.t0), 0, 1); var uu = e.k === 'uc' ? u * u * (1.9 - .9 * u) : u; _yr[0] = ara(e.px, e.hx, uu); _yr[1] = ara(e.py, e.hy, uu); } else { u = 1 - Math.pow(1 - kis((t - e.t) / Math.max(.1, e.ti + .12 - e.t), 0, 1), 2); _yr[0] = ara(e.hx, e.lx, u); _yr[1] = ara(e.hy, e.ly, u); }
            _yr[2] = u;
        }

        /* ================= top ================= */
        function oluKur(k, d, sim) {      // top oyun dışı: yoluna devam eder (sekme, sürtünme, ağ, pano); yeni top noktaya gelir
            var q = (k + N - 1) % N, o = { d: d, k0: k, t0: (k - 1) * DT, t1: 1e9, tur: d.kind, x: d.x, y: d.y, id: d.taker ? d.taker.id : -1, bekle: d.wait - d.timer, gol: d.afterGoal ? 1 : 0, Y: null, tm: d.team };
            if (k > 0 && bm[q] === 0) {
                var B = topT((k - 1) * DT, 1), x = B[0], y = B[1], z = B[2], vx = bvx[q], vy = bvy[q], vz = bvz[q], h = DT / 2, Y = [x, y, z], i, durd = d.kind === 'freekick' || d.kind === 'penalty' || d.kind === 'kickoff' && !d.afterGoal;
                for (i = 0; i < 180; i++) {
                    if (z > .005 || vz > 0) { vz -= 9.81 * h; z += vz * h; if (z < 0) { z = 0; vz = vz < -1.2 ? -vz * .55 : 0; vx *= .8; vy *= .8; } } var sp = hyp(vx, vy), fr = z > .01 ? .012 * sp * sp : (durd ? 5 : .8 + .02 * sp * sp); if (sp > 1e-3) { var ns = Math.max(0, sp - fr * h); vx *= ns / sp; vy *= ns / sp; }
                    var nx = x + vx * h, ny = y + vy * h;
                    if (o.gol) { var gd = nx < 52.5 ? -nx : nx - PW; if (gd > -.2 && y > GY0 && y < GY1) { if (gd > 1.75 && z < 2.3) { nx = nx < 52.5 ? -1.75 : PW + 1.75; vx *= -.035; vy *= .3; vz *= .3; } if (gd > 0) { if (ny < GY0 + .12) { ny = GY0 + .12; vy = 0; } if (ny > GY1 - .12) { ny = GY1 - .12; vy = 0; } if (z > 2.3) { z = 2.3; vz = Math.min(0, vz); } } } }
                    if (nx < -6) { nx = -6; vx = -vx * .2; } if (nx > PW + 6) { nx = PW + 6; vx = -vx * .2; } if (ny < -5) { ny = -5; vy = -vy * .2; } if (ny > PH + 5) { ny = PH + 5; vy = -vy * .2; } x = nx; y = ny; Y.push(x, y, z);
                }
                o.Y = Y;
            }
            O.push(o); if (O.length > 60) O.splice(0, 20);
        }
        var _y = [0, 0, 0];
        function yuv(o, t) { var u = Math.max(0, (t - o.t0) / (DT / 2)), i = Math.min(Math.floor(u), o.Y.length / 3 - 2), f = Math.min(1, u - i); i *= 3; _y[0] = ara(o.Y[i], o.Y[i + 3], f); _y[1] = ara(o.Y[i + 1], o.Y[i + 4], f); _y[2] = ara(o.Y[i + 2], o.Y[i + 5], f); return _y; }
        function olu(o, t, out) {
            H.top2.on = 0; var cik = o.tur === 'throw' || o.tur === 'corner' || o.tur === 'goalkick', ks = -1, i; for (i = 0; i < KS.length; i++) if (KS[i] > o.t0 && KS[i] <= t) ks = KS[i];
            if (!o.Y || ks > 0) { out[0] = o.x; out[1] = o.y; out[2] = 0; return; }      // kurgu kesmesinden sonra top yerinde
            var y = yuv(o, t), gc = t - o.t0;
            if (o.gol) { var u = (gc - 2.6) / 1.7; if (u <= 0 || o.ag) { out[0] = y[0]; out[1] = y[1]; out[2] = y[2]; return; } y = yuv(o, o.t0 + 2.6); u = Math.min(1, u); out[0] = ara(y[0], o.x, u); out[1] = ara(y[1], o.y, u); out[2] = 13 * u * (1 - u); return; }
            if (cik) {
                var va = Math.max(1.5, Math.min(2.4, o.bekle - 1.1)), u2 = (gc - va + .8) / .8; if (u2 <= 0) { out[0] = y[0]; out[1] = y[1]; out[2] = y[2]; return; } u2 = Math.min(1, u2);
                var sx = o.tur === 'throw' ? o.x + (o.x < 52.5 ? 3 : -3) : o.x < 52.5 ? -4.6 : PW + 4.6, sy = o.tur === 'throw' ? (o.y < 34 ? -4.4 : PH + 4.4) : o.y + (o.y < 34 ? 1.5 : -1.5);
                H.top2.on = 1; H.top2.x = y[0]; H.top2.y = y[1]; H.top2.z = y[2]; out[0] = ara(sx, o.x, u2); out[1] = ara(sy, o.y, u2); out[2] = .9 * (1 - u2) + 3.2 * u2 * (1 - u2); return;
            }
            var u3 = yum((gc - .7) / Math.max(.6, hyp(y[0] - o.x, y[1] - o.y) / 5)); out[0] = ara(y[0], o.x, u3); out[1] = ara(y[1], o.y, u3); out[2] = y[2] * (1 - u3);
        }
        var _tp = [0, 0, 0], _kp = [0, 0, 0, 0, 0];
        function birak(h) {      // kalecinin topu elinden çıkardığı nokta
            if (h.bp) return h.bp; var r = P[h.id], y = yol(r, h.t1, _kp), fx = Math.sin(y[2]), fy = Math.cos(y[2]), g = h.at === 2 ? .5 : .42; h.bp = [y[0] + fx * g - fy * .16, y[1] + fy * g + fx * .16, h.at === 2 ? .42 : h.at === 1 ? .5 : 0]; return h.bp;
        }
        /* görünen top. ham=1: elde tutuş/ölü top hesaba katılmaz (temas çözümü için) */
        function topT(t, ham) {
            var u = kis(t / DT, Math.max(0, H.n - N + 2), H.n - 1), k = Math.floor(u), f = u - k, q = k % N, q2 = Math.min(k + 1, H.n - 1) % N, i, j, w, o = _tp;
            if (!ham && bm[q] === 2 || (!ham && bm[q2] === 2 && f > 0 && O.length)) { for (i = O.length - 1; i >= 0; i--) if (O[i].t0 <= t + 1e-6 && t < O[i].t1 + 1e-6) { olu(O[i], t, o); return o; } }
            if (!ham) H.top2.on = 0;
            if (bm[q] === 0 && bm[q2] === 2) { o[0] = bx[q] + bvx[q] * f * DT; o[1] = by[q] + bvy[q] * f * DT; o[2] = Math.max(0, bz[q] + bvz[q] * f * DT); }
            else { o[0] = ara(bx[q], bx[q2], f); o[1] = ara(by[q], by[q2], f); o[2] = ara(bz[q], bz[q2], f); }
            for (i = X.length - 1; i >= 0; i--) { j = X[i]; if (j.t1 < t - .6) break; if (t <= j.t0) continue; if (t < j.t1) { w = t - j.t0; o[0] = j.x + j.vx * w; o[1] = j.y + j.vy * w; o[2] = Math.max(0, j.z + j.vz * w - 4.905 * w * w); return o; } w = 1 - yum((t - j.t1) / j.b); if (w > 0) { if (j.dx == null) { j.dx = j.dy = j.dz = 0; var h1 = topT(j.t1, 1); j.dx = j.ex - h1[0]; j.dy = j.ey - h1[1]; j.dz = j.ez - h1[2]; topT(t, 1); return o; } o[0] += j.dx * w; o[1] += j.dy * w; o[2] += j.dz * w; } break; }
            for (i = J.length - 1; i >= 0; i--) { j = J[i]; if (j.t < t - 1) break; if (j.t > t + .6) continue;
                /* sıçrama [j.t, j.t+DT] aralığında ara değerle yaşanır: önce +w'ye kadar, sonra -(1-w)'den sıfıra */
                if (t <= j.t) { w = yum(1 - (j.t - t) / j.a) * j.w; o[0] += j.x * w; o[1] += j.y * w; }
                else { var g = Math.min(1, (t - j.t) / DT), h2 = Math.max(0, t - j.t - DT); w = j.w - g + (g >= 1 ? (1 - j.w) * (1 - yum(1 - h2 / j.b)) : 0); o[0] += j.x * w; o[1] += j.y * w; w = g >= 1 ? -Math.max(0, 1 - (h2 / j.bz) * (h2 / j.bz)) : -g; o[2] += j.z * w; }
            }
            if (o[2] < 0) o[2] = 0; return o;
        }

        /* ================= poz ================= */
        var tj = [0, 0, 0], AY = [{}, {}], _p2 = new Float32Array(39), _bk = [0, 0, 0], el = { w: 0, x: 0, y: 0, z: 0, g: .11, tek: 0 };
        function ayakAn(r, f, t, v, o) {      // t anında ayak bileği (dünya), yön, eğim
            var l = r[f], i = l.length - 1; while (i > 0 && l[i].t0 > t) i--; var p = l[i], n = l[i + 1], am = kis(.45 + .09 * v, .4, 1.05), s, A, fx, fy; o.yer = 0;
            if (!n || t < p.t1) {      // basıyor
                var hs = Math.min(.2, (p.t1 - p.t0) * .5), e = p.t1 < 1e8 && n ? yum((t - (p.t1 - hs)) / hs) * am * (n.hv ? .6 : 1) : 0, d0 = kis(1 - (t - p.t0) / .07, 0, 1) * (p.sw ? .16 : 0) * (v > 5.5 ? -.6 : 1);
                fx = Math.sin(p.a); fy = Math.cos(p.a); o.x = p.x + fx * (.13 - .13 * Math.cos(e) + .07 * Math.sin(e)) * r.ws; o.y = p.y + fy * (.13 - .13 * Math.cos(e) + .07 * Math.sin(e)) * r.ws; o.z = (BILEK * Math.cos(e) + .13 * Math.sin(e)) * r.hs + Math.abs(d0) * .05; o.a = p.a; o.e = e - d0; o.yer = 1; o.px = p.x; o.py = p.y; o.s = p; return o;
            }
            var t0 = p.t1, t1 = n.t0, c = n.c, S = t1 - t0, u = (t - t0) / S, v2 = n.v != null ? n.v : v, e0 = am, sx, sy, sz, ex, ey, ez;
            fx = Math.sin(p.a); fy = Math.cos(p.a); var ge = (.13 - .13 * Math.cos(e0) + .07 * Math.sin(e0)) * r.ws; sx = p.x + fx * ge; sy = p.y + fy * ge; sz = (BILEK * Math.cos(e0) + .13 * Math.sin(e0)) * r.hs; ex = n.x; ey = n.y; ez = BILEK * r.hs + .01; if (n.hv) { sz *= .8; }
            o.a = p.a + aci(n.a - p.a) * yum(u); o.s = null;
            if (!c) {
                var yk = n.hv ? .0 : kis(.05 + .058 * v2, .06, .46), e1 = u * u * (3 - 2 * u); o.x = ara(sx, ex, e1); o.y = ara(sy, ey, e1); var su = Math.pow(u, .82); o.z = ara(sz, ez, yum(u)) + yk * Math.sin(PI * su) * (.75 + .25 * Math.sin(PI * su));
                var kk = kis(v2 / 7, 0, 1); o.e = u < .35 ? ara(e0, e0 + .45 * kk, yum(u / .35)) : ara(e0 + .45 * kk, v2 > 5.5 ? .1 : -.16, yum((u - .35) / .6)); return o;
            }
            /* vuruş / dokunuş salınımı: geri savurma → temas → devam → basış (dünya konumları, Hermite) */
            var y = yol(r, c.t, ya2), ya = c.ya != null ? c.ya : y[2], ua = Math.atan2(c.ux, c.uy), vur = c.tur === 'vur', g = f === 'R' ? 1 : -1, dfx = Math.sin(ya), dfy = Math.cos(ya), ux = Math.sin(ua), uy = Math.cos(ua); if (!vur || c.v < .5) { ux = dfx; uy = dfy; }
            var ic = vur && !c.sut && !c.uz, zc = c.bz + R0, cx = c.bx - ux * (ic ? .2 : .235), cy = c.by - uy * (ic ? .2 : .235), cz = zc + (vur && !ic ? .1 : ic ? .005 : .01); if (c.tur === 'kontrol' || c.tur === 'blok' || c.tur === 'mud') { var yx = c.bx - y[0], yy = c.by - y[1], yl = hyp(yx, yy) || 1; cx = c.bx - yx / yl * .2; cy = c.by - yy / yl * .2; cz = Math.max(zc, .1); }
            cz = Math.max(cz, BILEK * r.hs + .015); var gu = vur ? (c.sut || c.uz ? 1 : kis(c.v / 18, .35, .7)) : .12, hv = vur ? 5 + 9 * gu : c.tur === 'surme' ? Math.max(c.hiz + 1.5, 2) : 1.2;
            var tb = c.t - (vur ? .12 + .04 * gu : .07), td = c.t + (vur ? .11 : .05), yb = yol(r, tb, ya2), bX, bY, bZ, dX, dY, dZ;
            bX = yb[0] - dfx * (.12 + .4 * gu) - dfy * .11 * g; bY = yb[1] - dfy * (.12 + .4 * gu) + dfx * .11 * g; bZ = .14 + .42 * gu + (vur ? 0 : cz * .5); if (!vur) { bX = ara(sx, cx, .45); bY = ara(sy, cy, .45); bZ = Math.max(.12, cz * .7); if (c.tur === 'surme') bZ = .13 + .02 * c.hiz; }
            var yd = yol(r, td, ya2); dX = vur ? yd[0] + ux * (.3 + .34 * gu) + dfx * .12 : ara(cx, ex, .5); dY = vur ? yd[1] + uy * (.3 + .34 * gu) + dfy * .12 : ara(cy, ey, .5); dZ = vur ? .16 + .5 * gu + cz * .3 : Math.max(.1, cz * .6);
            if (tb < t0 + .02) tb = t0 + .02; if (tb > c.t - .03) tb = c.t - .03; if (td > t1 - .02) td = (c.t + t1) / 2;
            var ta, tc, a0, a1, b0, b1, c0, c1, ma0, ma1, mb0, mb1, mc0, mc1, dd;
            var vbx = (cx - sx) / (c.t - t0), vby = (cy - sy) / (c.t - t0), vbz = 0; if (vur) { vbx = yb[3]; vby = yb[4]; }
            var vcx = ux * hv, vcy = uy * hv, vcz = vur ? (ic ? .3 : 1.2) : 0; if (!vur && c.tur !== 'surme') { vcx = y[3] * .5; vcy = y[4] * .5; } var vdx = (ex - cx) / (t1 - c.t), vdy = (ey - cy) / (t1 - c.t), vdz = vur ? .6 : -.3;
            if (t < tb) { ta = t0; tc = tb; a0 = sx; b0 = sy; c0 = sz; a1 = bX; b1 = bY; c1 = bZ; ma0 = 0; mb0 = 0; mc0 = .8; ma1 = vbx; mb1 = vby; mc1 = vbz; }
            else if (t < c.t) { ta = tb; tc = c.t; a0 = bX; b0 = bY; c0 = bZ; a1 = cx; b1 = cy; c1 = cz; ma0 = vbx; mb0 = vby; mc0 = vbz; ma1 = vcx; mb1 = vcy; mc1 = vcz; }
            else if (t < td) { ta = c.t; tc = td; a0 = cx; b0 = cy; c0 = cz; a1 = dX; b1 = dY; c1 = dZ; ma0 = vcx; mb0 = vcy; mc0 = vcz; ma1 = vdx; mb1 = vdy; mc1 = vdz; }
            else { ta = td; tc = t1; a0 = dX; b0 = dY; c0 = dZ; a1 = ex; b1 = ey; c1 = ez; ma0 = vdx; mb0 = vdy; mc0 = vdz; ma1 = 0; mb1 = 0; mc1 = -.5; }
            dd = tc - ta; var h = kis((t - ta) / dd, 0, 1), h2 = h * h, h3 = h2 * h, A0 = 2 * h3 - 3 * h2 + 1, A1 = (h3 - 2 * h2 + h) * dd, A2 = 3 * h2 - 2 * h3, A3 = (h3 - h2) * dd;
            o.x = A0 * a0 + A1 * ma0 + A2 * a1 + A3 * ma1; o.y = A0 * b0 + A1 * mb0 + A2 * b1 + A3 * mb1; o.z = Math.max(BILEK * r.hs * .9, A0 * c0 + A1 * mc0 + A2 * c1 + A3 * mc1);
            var kc = yum(1 - Math.abs(t - c.t) / .16), ed = vur ? (ic ? .05 : .75) : c.tur === 'kontrol' ? -.25 : .1; o.e = ara(t < c.t ? ara(e0, .6 + .3 * gu, yum((t - t0) / Math.max(.05, tb - t0))) : ara(ed, -.1, yum((t - c.t) / (t1 - c.t))), ed, kc); if (ic || c.tur === 'kontrol' || c.tur === 'blok') o.a = ara(o.a, ya - g * (ic ? .85 : .55), kc); else o.a = ara(o.a, vur ? ya + aci(ua - ya) * .6 : ya, kc);
            return o;
        }
        /* duran/koşan/vuran oyuncu */
        function normal(r, t, p) {
            var y = yol(r, t, _kp), X = y[0], Z = y[1], yaw = y[2], vx = y[3], vy = y[4], v = hyp(vx, vy), k = Math.floor(t / DT), i, c;
            var y2 = yol(r, t + .12, ya2), ax = (y2[3] - vx) / .12, ay = (y2[4] - vy) / .12, fx = Math.sin(yaw), fy = Math.cos(yaw), ivF = ax * fx + ay * fy, ivS = ax * -fy + ay * fx, fw = vx * fx + vy * fy, donus = (y2[2] - yaw) / .12;
            var L = ayakAn(r, 'L', t, v, AY[0]), R = ayakAn(r, 'R', t, v, AY[1]), cv = null, cw = 0, kf = null, kw = 0, zy = 0, cmk = 0, tc = null, gk1 = 0;
            for (i = r.C.length - 1; i >= 0; i--) { c = r.C[i]; if (c.t < t - .9) break; if (c.t > t + 1.2) continue; if (c.tur === 'vur' && Math.abs(c.t - t) < .4) { var w = t < c.t ? yum(1 - (c.t - t) / .3) : yum(1 - (t - c.t) / .38); if (w > cw) { cw = w; cv = c; } } if ((c.tur === 'kafa' || c.tur === 'gogus') && c.t - t < .5 && t - c.t < .45) { kf = c; kw = t < c.t ? yum(1 - (c.t - t) / .4) : yum(1 - (t - c.t) / .4); } if (c.tur === 'tac') tc = c; }
            if (kf && kf.zp > .06) { var tt = Math.abs(t - kf.t), tu = kf.zt; if (tt < tu) zy = kf.zp * (1 - tt * tt / (tu * tu)); else if (t < kf.t) cmk = .16 * yum(1 - Math.abs(kf.t - tu - .1 - t) / .16); else cmk = .12 * yum(1 - Math.abs(t - kf.t - tu - .07) / .14); }
            /* kaleci: şut gelirken hazır duruş; ayakta tutuş */
            var hz = 0, A = null, e; if (r.gk) { for (i = r.A.length - 1; i >= 0; i--) { e = r.A[i]; if (e.t < t - 3) break; if (e.k === 'tut' && t > e.t0 && t < e.t1 + .5) A = e; if (t > e.t - .9 && t < e.t) hz = Math.max(hz, yum((t - e.t + .9) / .35)); } var B = _bk, dB = hyp(B[0] - X, B[1] - Z); hz = Math.max(hz, .55 * yum((30 - dB) / 10)) * yum(1 - v / 4); }
            if (A) { var aw = t < A.t ? yum((t - A.t0) / .3) : yum(1 - (t - A.t) / .5); cmk += aw * .34 * A.eg; if (A.zp > .03) { var at = Math.abs(t - A.t), tz = Math.sqrt(2 * A.zp / 9.81); if (at < tz) zy = A.zp * (1 - at * at / (tz * tz)); } gk1 = aw * A.eg; }
            /* kalça: yükseklik, eğim */
            var kos = kis((v - 1.6) / 2.2, 0, 1), hy = ara(-.022, -.055, kos) - .1 * hz - cmk - .035 * cw, one = kis(.02 + .021 * v + .028 * ivF, -.16, .34) * (fw < -.3 ? -.3 : 1), yat = kis(ivS / 9.81 * .75, -.32, .32) * kis(v / 3, 0, 1);
            p.fill(0); p[0] = one * .55 + .3 * gk1 + .12 * hz; p[2] = yat;
            if (cv) { var gu = cv.sut || cv.uz ? 1 : .45, on = t < cv.t ? 1 : 0; p[0] += cw * (on ? -.05 : -.1) * gu; }
            /* bacaklar model uzayına; basan ayak yetişmiyorsa kalça alçalır */
            var cyw = Math.cos(yaw), syw = Math.sin(yaw), mx = [0, 0], my = [0, 0], mz = [0, 0], g, q, lim = hy + zy / r.hs; m3(p[0], 0, p[2], _h);
            for (g = 0; g < 2; g++) { q = g ? R : L; var dx = q.x - X, dz = q.y - Z; mx[g] = (dx * cyw - dz * syw) / r.ws; mz[g] = (dx * syw + dz * cyw) / r.ws; my[g] = q.z / r.hs; if (zy > 0 && !q.yer) my[g] = Math.max(my[g], zy / r.hs + .1 - .05 * g); var dhx = mx[g] - (g ? -.09 : .09), dh = hyp(dhx, mz[g]), us = my[g] + Math.sqrt(Math.max(.05, .885 * .885 - Math.min(dh * dh, .76))) - KALCA + .02; if (q.yer || (q.s === null && Math.abs(0) > 1)) { var fk2 = lim - us; if (fk2 > -.03) lim -= fk2 > .03 ? fk2 : (fk2 + .03) * (fk2 + .03) / .12; } }
            hy = Math.max(-.24 - cmk, lim); p[1] = hy; bacak(p, false, hy, mx[0], my[0], mz[0], aci(L.a - yaw), L.e); m3(p[0], 0, p[2], _h); bacak(p, true, hy, mx[1], my[1], mz[1], aci(R.a - yaw), R.e);
            /* gövde ve kollar bacakların karşı fazında */
            var fz = kis((mz[1] - mz[0]) / (.5 + .05 * v), -1.2, 1.2), sal = kis(.25 + .11 * v, 0, .95) * kis(v / .8, 0, 1), ne = Math.sin(t * 1.9 + r.gay) * .012;
            p[3] = one * .55 + ne + .22 * hz + .35 * gk1; p[4] = -fz * (.06 + .02 * v) * kis(v / 1.5, 0, 1); p[5] = -yat * .5;
            p[9] = .06 + fz * sal; p[15] = .06 - fz * sal; p[11] = -.13 - .05 * kos; p[17] = .13 + .05 * kos; p[12] = -(.22 + 1.25 * kos + .35 * Math.max(0, -fz) * kos); p[18] = -(.22 + 1.25 * kos + .35 * Math.max(0, fz) * kos);
            if (hz > 0) { p[9] = ara(p[9], -.55, hz); p[15] = ara(p[15], -.55, hz); p[11] = ara(p[11], -.5, hz); p[17] = ara(p[17], .5, hz); p[12] = ara(p[12], -.85, hz); p[18] = ara(p[18], -.85, hz); }
            if (cv) { var sg = cv.f === 'R', d2 = (t < cv.t ? -1 : 1) * cw, g2 = cv.sut || cv.uz ? 1 : .5, s2 = kis((t - cv.t) / .16, -1, 1); p[4] += (sg ? 1 : -1) * -s2 * .32 * g2 * cw; p[3] += (.14 - .1 * s2) * g2 * cw; var kb = sg ? 15 : 9, ks2 = sg ? 9 : 15, ys = sg ? 1 : -1; p[kb] = ara(p[kb], -.35 - .5 * s2, cw * g2); p[kb + 2] = ara(p[kb + 2], ys * .95, cw * g2); p[kb + 3] = ara(p[kb + 3], -.4, cw * g2); p[ks2] = ara(p[ks2], .5 * s2 + .15, cw * g2); p[ks2 + 2] = ara(p[ks2 + 2], -ys * .5, cw * g2); }
            if (kf) { var s3 = kis((t - kf.t) / .14, -1, 1), kg = kf.tur === 'gogus'; p[3] += kw * (kg ? -.34 : (s3 < 0 ? -.3 * -s3 : .34 * s3)); p[9] = ara(p[9], -.5, kw); p[15] = ara(p[15], -.5, kw); p[11] = ara(p[11], -.75, kw); p[17] = ara(p[17], .75, kw); p[12] = ara(p[12], -.9, kw); p[18] = ara(p[18], -.9, kw); }
            /* bakış: top */
            var bB = r.bk && t >= r.bk.t0 && t < r.bk.t1 ? bakNok(r.bk) : _bk, by = aci(Math.atan2(bB[0] - X, bB[1] - Z) - yaw), bd = hyp(bB[0] - X, bB[1] - Z); by = Math.abs(by) > 2.2 ? 0 : kis(by, -1.1, 1.1); p[7] = kis(by - p[4], -1, 1) * .85; p[6] = kis(-Math.atan2(bB[2] + .11 - 1.6, Math.max(1.2, bd)) - (p[0] + p[3]) * .8, -.6, .6); p[8] = -(p[2] + p[5]) * .7;
            r.X = X; r.Z = Z; r.Y = 0; r.yaw = yaw; r.v = v; r.yer[0] = L.yer; r.yer[1] = R.yer;
            /* taç atışı */
            if (tc && t > tc.t - 1.6 && t < tc.t + .3) { el.w = 1; }
            return A;
        }
        /* yerdeki / havadaki tam gövde hareketi: ağırlık w döner, _p2 dolar, kök (ex, ez) */
        var ek = { x: 0, z: 0, yaw: 0, w: 0, e: null };
        function tamGovde(r, t) {
            var i, e, p = _p2; for (i = r.A.length - 1; i >= 0; i--) { e = r.A[i]; if (e.k === 'tut') continue; if (t > e.t0 && t < e.t1) break; e = null; if (r.A[i].t < t - 6) break; } if (!e || i < 0) return 0;
            var s = e.s, hx, hz, hyk, w = yum((t - e.t0) / (e.k === 'dus' ? .22 : .2)), u, yr = yum((t - (e.t + (e.ti - e.t) * .3)) / Math.max(.08, (e.ti - e.t) * .7)); p.fill(0);
            yer(e, t); hx = _yr[0]; hz = _yr[1]; u = _yr[2];
            if (e.k === 'uc') {
                var kalk = yum((t - e.t0) / (e.t - e.t0)), th = e.th * ara(.12, 1, Math.pow(kalk, 1.3)), ia = kis((t - e.t0) / (e.t - e.t0), 0, 1), cm = .36, alc = e.dik ? .8 : .17; if (!e.dik) th = ara(th, 1.5, yr);
                hyk = ia < cm ? ara(.86, .64, yum(ia / cm)) : t < e.t ? ara(.64, e.hz, 1 - Math.pow(1 - (ia - cm) / (1 - cm), 1.7)) : ara(e.hz, alc, Math.min(1, Math.pow(kis((t - e.t) / (e.ti - e.t), 0, 1), 1.8)));      // çök, it, uç, düş
                var itis = ia < cm ? yum(ia / cm) * .9 : Math.max(0, .9 - (ia - cm) * 3.2);
                p[2] = s * th; p[5] = -s * .16 * kalk; var lo = s > 0 ? 21 : 30, hi = s > 0 ? 30 : 21; p[lo] = ara(-.2, .12, kalk); p[lo + 3] = ara(.9, .25, kalk); p[hi] = ara(-.5, -.75, kalk); p[hi + 3] = ara(.7, 1.15, kalk); p[hi + 2] = -s * .2 * kalk; p[lo + 6] = .5; p[hi + 6] = .4; if (e.dik) { p[lo] = p[hi] = ara(-.3, -.12, kalk); p[lo + 3] = p[hi + 3] = ara(.8, .35, kalk); if (t > e.t) { p[lo] = p[hi] = ara(-.12, -.4, yr); p[lo + 3] = p[hi + 3] = ara(.35, .8, yr); } } if (itis > 0) { p[lo] = ara(p[lo], -.75, itis); p[lo + 3] = ara(p[lo + 3], 1.35, itis); p[hi] = ara(p[hi], -.35, itis); p[hi + 3] = ara(p[hi + 3], .9, itis); } p[9] = p[15] = -2.6; p[12] = p[18] = -.35; p[7] = 0; p[8] = s * .25;
            } else if (e.k === 'kay') {
                hyk = t < e.t ? ara(.82, .2, yum(u * 1.15)) : .17; var kq = yum((t - e.t0) / .3); p[0] = -.95 * kq; p[3] = .35 * kq; p[2] = .12; p[21] = ara(-.3, -.66, kq); p[24] = ara(.5, .12, kq); p[27] = .5; p[30] = ara(-.2, -.35, kq); p[33] = ara(.6, 1.85, kq); p[32] = .5 * kq; p[9] = .7 * kq; p[11] = -.8 * kq; p[12] = -.3; p[15] = -.5; p[17] = .9 * kq; p[18] = -.5; p[6] = .35;
            } else {
                var dk = yum((t - e.t0) / .42); hyk = ara(.88, .17, dk * dk); p[0] = 1.42 * dk; p[3] = .12; p[21] = ara(-.3, .1, dk); p[24] = ara(.7, .5, dk); p[30] = ara(.3, -.25, dk); p[33] = ara(.4, .9, dk); p[9] = ara(-1.2, -2.1, dk); p[15] = ara(-1.2, -1.7, dk); p[12] = p[18] = -.9; p[6] = -.5 * dk; p[27] = p[36] = .8 * dk;
            }
            if (t > e.tk) {      // kalkış: çömelme pozundan geçerek
                var kl = yum((t - e.tk) / .42), pp = [.42, 0, 0, .25, 0, 0, -.2, 0, 0, -.6, 0, -.25, -.7, 0, 0, -.6, 0, .25, -.7, 0, 0, -1.75, 0, 0, 1.9, 0, 0, -.3, 0, 0, -.55, 0, 0, 2, 0, 0, .6, 0, 0], j; for (j = 0; j < 39; j++) p[j] = ara(p[j], pp[j], kl); hyk = ara(hyk, .5, kl); w = yum(1 - (t - e.tk - .3) / (e.t1 - e.tk - .3));
            }
            p[1] = hyk / r.hs - KALCA; ek.x = hx; ek.z = hz; ek.yaw = e.ya; ek.w = w; ek.e = e; return w;
        }
        var HT = [0, 0, 0];
        function modelden(r, x, y, z, o) { var c = Math.cos(r.yaw), s = Math.sin(r.yaw); x *= r.ws; z *= r.ws; o[0] = r.X + x * c + z * s; o[1] = y * r.hs; o[2] = r.Z - x * s + z * c; return o; }
        function modele(r, x, y, z, o) { var c = Math.cos(r.yaw), s = Math.sin(r.yaw), dx = x - r.X, dz = z - r.Z; o[0] = (dx * c - dz * s) / r.ws; o[1] = y / r.hs; o[2] = (dx * s + dz * c) / r.ws; return o; }
        function ellerTopa(r, x, y, z, w, g, tek) {      // iki el topun iki yanına (dünya konumu; y: merkez yüksekliği)
            var p = r.pose; govde(p, tj); modele(r, x, y, z, HT); var a = HT[0], b = HT[1], c = HT[2]; if (tek !== 2) kol(p, true, tj, a - g, b, c, w); if (tek !== 1) { govde(p, tj); kol(p, false, tj, a + g, b, c, w); }
        }
        /* T anı: bütün oyuncular ve top */
        H.an = function (t) {
            var i, r, k, h = null, w, n = H.n - 1; if (n < 3) { H.top.ok = 0; return false; } t = kis(t, Math.max(0, (H.n - N + 40) * DT), n * DT); k = Math.min(n, Math.round(t / DT)); if (t < H.t - .5) geriSar(t, k); H.t = t;
            var B = topT(t, 0); _bk[0] = B[0]; _bk[1] = B[1]; _bk[2] = B[2]; H.top.elde = -1;
            for (i = T.length - 1; i >= 0; i--) if (T[i].t0 <= t && t < T[i].t1) { h = T[i]; break; } else if (T[i].t1 < t - 1) break;
            var tc = null, tr = null, od = null; for (i = O.length - 1; i >= 0; i--) if (O[i].t0 <= t && t < O[i].t1 + .01) { od = O[i]; break; }
            for (i = 0; i < 22; i++) {
                r = P[i]; r.var = r.off[k % N] || r.x[k % N] < -20 || t >= r.giz ? 0 : 1; r.jest = null; if (!r.var) continue;
                adimla(r, Math.min(t + .5, n * DT + .3)); normal(r, t, r.pose); w = tamGovde(r, t); r.akt = w;
                if (w > 0) { var p = r.pose, q = _p2, j; for (j = 0; j < 39; j++) p[j] = j === 1 ? ara(p[j], q[j], w) : p[j] + aci(q[j] - p[j]) * w; }
                r.eylem = w > .02 ? ek.e : null; if (r.Jt.length) jestAn(r, t, 1 - w);
            }
            /* kalecinin elleri: tutuş, uçuş, elde top, elden çıkarma */
            for (i = 0; i < 22; i++) {
                r = P[i]; if (!r.var || !r.gk) continue; var e = null, a; for (a = r.A.length - 1; a >= 0; a--) { e = r.A[a]; if ((e.k === 'tut' || e.k === 'uc') && t > e.t0 && t < e.t + (e.el ? .02 : .22)) break; e = null; } if (e) { w = t < e.t ? yum((t - e.t0 - .04) / Math.max(.12, (e.t - e.t0) * .7)) : yum(1 - (t - e.t - .06) / .16); if (e.el && t > e.t) w = 1; ellerTopa(r, e.x, e.z, e.y, w, .13, 0); }
            }
            if (h) {
                r = P[h.id]; H.top.elde = h.id; govde(r.pose, tj); _w[0] = 0; _w[1] = .2; _w[2] = .31; vuy(_t, _w, _u); modelden(r, tj[0] + _u[0], tj[1] + _u[1], tj[2] + _u[2], HT); var hx = HT[0], hy = HT[1], hz = HT[2], g = yum((t - h.t0) / .38), x = ara(h.x, hx, g), y = ara(h.z + R0, hy, g), z = ara(h.y, hz, g);
                if (h.t1 < 1e8 && h.at) { var bp = birak(h), u = yum(1 - (h.t1 - t) / .42), yk = Math.sin(PI * u) * (h.at === 2 ? .1 : .25); x = ara(x, bp[0], u); y = ara(y, bp[2] + R0, u) + yk; z = ara(z, bp[1], u); ellerTopa(r, x, y, z, h.at === 2 ? 1 - yum((u - .55) / .3) : 1, .12, u > .35 ? 1 : 0); } else ellerTopa(r, x, y, z, 1, .13, 0);
                _bk[0] = x; _bk[1] = z; _bk[2] = y - R0;
            } else {
                for (i = T.length - 1; i >= 0; i--) { h = T[i]; if (h.t1 < t - .6) break; if (h.at && t >= h.t1 && t < h.t1 + .6) { var bp2 = birak(h), S0 = topT(h.t1, 1), d0 = bp2[0] - S0[0], d1 = bp2[1] - S0[1], d2 = bp2[2] - S0[2]; B = topT(t, 0); g = 1 - yum((t - h.t1) / .45); var gz = Math.max(0, 1 - Math.pow((t - h.t1) / Math.max(.1, Math.sqrt(2 * bp2[2] / 9.81)), 2)); _bk[0] = B[0] + d0 * g; _bk[1] = B[1] + d1 * g; _bk[2] = B[2] + d2 * (h.at === 2 ? g : gz); break; } }
                /* taç: top ellerde */
                if (od && od.tur === 'throw' && od.id >= 0 && P[od.id].var) tacEl(od, t);
                else for (i = O.length - 1; i >= 0; i--) { od = O[i]; if (od.t1 < t - .5) break; if (od.tur === 'throw' && t >= od.t1 && t < od.t1 + .45) { r = P[od.id]; var by = birakTac(od), S1 = topT(od.t1, 1); g = 1 - yum((t - od.t1) / .4); var e0 = by[0] - S1[0], e1 = by[1] - S1[1]; B = topT(t, 0); _bk[0] = B[0] + e0 * g; _bk[1] = B[1] + e1 * g; _bk[2] = Math.max(0, B[2] + (by[2] - S1[2]) * g); ellerTopa(r, _bk[0], _bk[2] + R0, _bk[1], yum(1 - (t - od.t1) / .2), .12, 0); break; } }
            }
            H.top.x = _bk[0]; H.top.y = _bk[1]; H.top.z = _bk[2]; H.top.ok = 1; return true;
        };
        function birakTac(o) { if (o.bp) return o.bp; var y = yol(P[o.id], o.t1, _kp), hs1 = P[o.id].hs; return o.bp = [y[0] + Math.sin(y[2]) * .34, y[1] + Math.cos(y[2]) * .34, 2.02 * hs1 - R0]; }
        function tacEl(o, t) {
            var r = P[o.id], uz = hyp(r.X - o.x, r.Z - o.y), t1 = o.t1 < 1e8 ? o.t1 : 1e9; if (t1 > 1e8) { return; }      // atış anı öngörüde belli olunca (≥1 sn önce) top ele alınır
            var al = t1 - 1.15; if (t < al) return; var fx = Math.sin(r.yaw), fy = Math.cos(r.yaw), g = yum((t - al) / .38), u = t1 - t, bp = birakTac(o), hx, hy, hz, a = yum((.62 - u) / .3), b = yum((.17 - u) / .17);
            hx = ara(.32, -.12, a); hy = ara(1.18, 1.92 * r.hs, a); var X = r.X + fx * hx, Z = r.Z + fy * hx, Y = hy; X = ara(X, bp[0], b); Z = ara(Z, bp[1], b); Y = ara(Y, bp[2] + R0, b); X = ara(_bk[0], X, g); Z = ara(_bk[1], Z, g); Y = ara(_bk[2] + R0, Y, g);
            var eg = Math.sin(PI * kis((t - al) / .5, 0, 1)); r.pose[3] += .55 * eg - .16 * a * (1 - b) + .2 * b; r.pose[0] += .35 * eg; ellerTopa(r, X, Y, Z, yum((t - al + .15) / .3), .12, 0); _bk[0] = X; _bk[1] = Z; _bk[2] = Y - R0;
        }
        H._yol = yol; H._top = topT; H._taban = tabanT; H._ayak = ayakAn;
        return H;
    }
    var api = { kur: kur, DT: DT, GOR: GOR };
    if (typeof module !== 'undefined' && module.exports) module.exports = api; G.AdoHareket = api;
})(typeof window !== 'undefined' ? window : globalThis);
