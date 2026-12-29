/* [v196] KRAMPON: mağazada, listede ve 3B maçta kullanılan ortak krampon modelleri.
   Geometri, desen ve renkler burada kodla üretilir; dış model, doku ya da gerçek marka kullanılmaz.
   Ağ, oyuncu gövdesinin bağ (bind) uzayında sağ ayağın üstüne kurulur (metre; burun +z, taban y=0), sol ayak aynalanır.
   Yuvalar: 12 üst yüzey (desenli) · 13 taban plakası · 14 çivi/şerit · 15 örgü bilek · 16 bağcık · 17 iç astar · 2 tozluk dolgusu (yalnız maç). */
(function () {
    'use strict';
    var G = typeof window !== 'undefined' ? window : globalThis;
    function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
    function ss(a, b, x) { var t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
    function tab(T, x) { if (x <= T[0][0]) return T[0][1]; for (var i = 1; i < T.length; i++) if (x <= T[i][0]) { var a = T[i - 1], b = T[i], t = (x - a[0]) / (b[0] - a[0]); t = t * t * (3 - 2 * t) * .35 + t * .65; return a[1] + (b[1] - a[1]) * t; } return T[T.length - 1][1]; }
    var Z0 = -.088, Z1 = .2, ZL = Z1 - Z0;
    var CX = [[-.09, .083], [-.04, .087], [0, .0935], [.04, .1035], [.08, .1145], [.12, .1235], [.16, .1285], [.2, .1305]];
    var WD = [[-.088, 0], [-.083, .021], [-.074, .032], [-.055, .039], [-.03, .041], [0, .0405], [.03, .0425], [.06, .0465], [.09, .0485], [.12, .0475], [.145, .043], [.165, .037], [.182, .0285], [.193, .018], [.2, 0]];
    var TOP = [[-.088, .05], [-.084, .078], [-.076, .094], [-.066, .1], [.04, .107], [.055, .104], [.075, .094], [.1, .08], [.125, .069], [.15, .063], [.17, .0575], [.185, .051], [.195, .043], [.2, .033]];
    /* m: gövde biçimi — bilek (0 düşük, 1 örgü orta, 2 yüksek), cv çivi türü, bg bağcık, dil dil biçimi, kb kaburga, tk topuk kalkanı, en genişlik, bur burun yuvarlaklığı */
    var MODEL = {
        hiz: { n: 'Hız', bilek: 0, cv: 'bicak', bg: 1, dil: 1, en: .95, alt: -.002, tk: 1 },
        kontrol: { n: 'Kontrol', bilek: 1, cv: 'koni', bg: 1, dil: 0, en: 1, alt: 0, tk: 0 },
        guc: { n: 'Güç', bilek: 0, cv: 'karma', bg: 1, dil: 1, kb: 1, en: 1.05, alt: .003, tk: 1 },
        klasik: { n: 'Klasik', bilek: 0, cv: 'koni', bg: 2, dil: 2, en: 1.03, alt: .003, tk: 0 },
        bagsiz: { n: 'Bağcıksız', bilek: 0, cv: 'bicak', bg: 0, dil: 0, en: .97, alt: 0, tk: 1 },
        yuksek: { n: 'Yüksek bilek', bilek: 2, cv: 'karma', bg: 1, dil: 0, en: 1, alt: 0, tk: 1 },
        sg: { n: 'Islak zemin', bilek: 0, cv: 'demir', bg: 2, dil: 1, en: 1.03, alt: .003, tk: 1 },
        ag: { n: 'Suni çim', bilek: 0, cv: 'cok', bg: 1, dil: 1, en: 1, alt: .001, tk: 0 },
        tf: { n: 'Halı saha', bilek: 0, cv: 'nokta', bg: 2, dil: 1, en: 1.04, alt: .003, tk: 0, kalin: 1 }
    };
    var AG = {};
    function ag(mk, lod) {                     // lod: 0 mağaza/yakın plan, 1 maç yakın, 2 maç yayın → {P,N,UV,S,I,nv}  (yalnız sağ ayak)
        var key = mk + ':' + lod; if (AG[key]) return AG[key];
        var M = MODEL[mk] || MODEL.hiz, NZ = [58, 30, 17][lod], NQ = [16, 9, 5][lod], P = [], UV = [], S = [], I = [], N = [];
        function wd(z) { return tab(WD, z) * M.en; }
        function tp(z) { return tab(TOP, z) + (z > .03 ? M.alt * ss(.2, .12, z) : 0); }
        /* ağız: bilek açıklığının yarı genişliği ve kenar yüksekliği */
        var OZ = -.0125, OA = .0585, OB = .0345;
        function xr(z) { var k = 1 - (z - OZ) * (z - OZ) / (OA * OA); return k > 0 ? OB * Math.sqrt(k) : 0; }
        function yr(z) { var u = cl((z - (OZ - OA)) / (2 * OA), 0, 1), d = Math.sin(Math.PI * u); return tp(z) - (M.bilek ? .012 : .024) * Math.pow(d, .8); }
        var YB = .0205, q0;
        function surf(z, q, sd, of) {           // q: 0 taban kenarı → 1 üst/ağız kenarı; sd +1 dış (lateral), -1 iç
            var x0 = xr(z), w = x0 > 0 ? Math.max(wd(z), x0 + .002) : wd(z), y1 = x0 > 0 ? yr(z) : tp(z), a = q * Math.PI / 2, n = x0 > 0 ? .62 : .8, c = Math.pow(Math.max(0, Math.cos(a)), n), s = Math.pow(Math.max(0, Math.sin(a)), n);
            var bel = sd < 0 ? 1 - .1 * Math.exp(-Math.pow((z - .015) / .035, 2)) * (1 - q) : 1;      // iç kemer girintisi
            var x = x0 + (w * bel - x0) * c, y = YB + (y1 - YB) * s + .0; if (of) { x += of * c; y += of * s; }
            return [tab(CX, z) + sd * x, y, z];
        }
        function put(p, u, v, s) { P.push(p[0], p[1], p[2]); UV.push(u, v); S.push(s); return P.length / 3 - 1; }
        var gr = [];                            // [ilk köşe, son köşe, ilk indeks, son indeks] → parça başına yumuşak normal
        function parca(f) { var v0 = P.length / 3, i0 = I.length; f(); gr.push([v0, P.length / 3, i0, I.length]); }
        function quad(a, b, c, d) { I.push(a, b, c, a, c, d); }
        function izgara(nu, nv, f, s, ters) {
            var A = [], i, j; for (i = 0; i <= nu; i++) { A.push([]); for (j = 0; j <= nv; j++) { var r = f(i / nu, j / nv); A[i].push(put(r[0], r[1], r[2], s)); } }
            for (i = 0; i < nu; i++) for (j = 0; j < nv; j++) { if (ters) quad(A[i][j], A[i][j + 1], A[i + 1][j + 1], A[i + 1][j]); else quad(A[i][j], A[i + 1][j], A[i + 1][j + 1], A[i][j + 1]); }
        }
        /* z örnekleri uçlarda sık */
        function zz(t) { var e = .5 - .5 * Math.cos(Math.PI * t); return Z0 + ZL * (t * .45 + e * .55); }
        parca(function () {
            izgara(NZ, NQ, function (a, b) { var z = zz(a); return [surf(z, b, 1), (z - Z0) / ZL, .5 * b]; }, 12, true);
            izgara(NZ, NQ, function (a, b) { var z = zz(a); return [surf(z, b, -1), (z - Z0) / ZL, 1 - .5 * b]; }, 12, false);
        });
        /* topuk kalkanı: topuğu saran sert kabuk */
        if (M.tk && lod < 2) parca(function () {
            [1, -1].forEach(function (sd) { izgara(lod ? 6 : 14, lod ? 4 : 8, function (a, b) { var z = Z0 + a * .062, qm = .62 - .5 * a * a, p = surf(z, b * qm, sd, .0022 * (1 - Math.pow(b, 6)) * (1 - Math.pow(a, 6))); return [p, a, b]; }, 13, sd > 0); });
        });
        /* taban plakası */
        var YA = M.kalin ? .006 : .0125, YU = M.kalin ? .0275 : .0225;
        function kemer(z) { return M.kalin ? 0 : .0045 * Math.exp(-Math.pow((z - .02) / .028, 2)); }
        parca(function () {
            [1, -1].forEach(function (sd) {
                izgara(NZ, lod === 2 ? 2 : 4, function (a, b) {      // yan duvar
                    var z = zz(a), w = wd(z), fl = Math.min(1, w / .02) * ([.0, .0022, .0024, .0014, -.002][Math.round(b * 4)] || 0), y = YA + kemer(z) + (YU - YA - kemer(z)) * b, bel = sd < 0 ? 1 - .1 * Math.exp(-Math.pow((z - .015) / .035, 2)) : 1;
                    return [[tab(CX, z) + sd * (w * bel * (b < .1 ? .93 : 1) + fl), y, z + (a < .02 ? -.0015 : a > .98 ? .0015 : 0)], a, b];
                }, 13, sd > 0);
            });
        });
        parca(function () { izgara(NZ, 2, function (a, b) { var z = zz(a), w = wd(z) * .93; return [[tab(CX, z) + (b * 2 - 1) * w, YA + kemer(z), z], a, b]; }, 13, false); });
        /* çiviler */
        function silindir(x, z, r0, r1, y0, y1, n, ex, rot) {
            parca(function () {
                var i, A = [], B = [], C, co = Math.cos(rot || 0), si = Math.sin(rot || 0); ex = ex || 1;
                for (i = 0; i < n; i++) { var a = i / n * 2 * Math.PI, ca = Math.cos(a), sa = Math.sin(a) * ex, dx = ca * co - sa * si, dz = ca * si + sa * co; A.push(put([x + dx * r0, y1, z + dz * r0], 0, 0, 14)); B.push(put([x + dx * r1, y0, z + dz * r1], 0, 1, 14)); }
                for (i = 0; i < n; i++) { var j = (i + 1) % n; quad(A[i], A[j], B[j], B[i]); }
                C = put([x, y0 - .0002, z], 0, 1, 14); var D = []; for (i = 0; i < n; i++) { var bb = B[i] * 3; D.push(put([P[bb], P[bb + 1], P[bb + 2]], 0, 1, 14)); } for (i = 0; i < n; i++) I.push(C, D[i], D[(i + 1) % n]);
            });
        }
        var nS = lod === 0 ? 14 : lod === 1 ? 8 : 5, yk = YA + .003;
        function X(z, k) { return tab(CX, z) + k * wd(z); }
        var TP = [[-.058, .55], [-.058, -.55], [-.022, .6], [-.022, -.58]], ON = [[.062, .66], [.062, -.62], [.1, .72], [.1, -.68], [.14, .62], [.14, -.6]];
        if (M.cv === 'koni') TP.concat(ON).forEach(function (q) { silindir(X(q[0], q[1]), q[0], .0068, .0046, .0005, yk, nS); });
        else if (M.cv === 'bicak') { TP.forEach(function (q) { silindir(X(q[0], q[1]), q[0], .0045, .0028, .0005, yk, nS, 2.5, q[1] > 0 ? .25 : -.25); }); ON.concat([[.164, .1]]).forEach(function (q) { silindir(X(q[0], q[1]), q[0], .0042, .0026, .0005, yk, nS, 2.4, q[1] > 0 ? -.6 : q[1] < 0 ? .6 : 1.57); }); }
        else if (M.cv === 'karma') { TP.forEach(function (q) { silindir(X(q[0], q[1]), q[0], .0068, .0046, .0005, yk, nS); }); ON.concat([[.119, 0]]).forEach(function (q) { silindir(X(q[0], q[1]), q[0], .0043, .0027, .0005, yk, nS, 2.3, q[1] > 0 ? -.4 : .4); }); }
        else if (M.cv === 'demir') [[-.052, .5], [-.052, -.5], [.07, .64], [.07, -.62], [.135, .58], [.135, -.58]].forEach(function (q) { silindir(X(q[0], q[1]), q[0], .0072, .0052, -.0005, yk, nS); });
        else if (M.cv === 'cok') { for (var ci = 0; ci < 7; ci++) { var cz = [-.066, -.042, -.016, .055, .085, .115, .145][ci]; [-.68, .68].concat(ci > 2 && ci % 2 ? [0] : []).forEach(function (k) { silindir(X(cz, k), cz, .0045, .0036, .003, yk, Math.min(8, nS)); }); } }
        else for (var ti = 0; ti < (lod === 2 ? 5 : 11); ti++) { var tz = -.07 + ti * (lod === 2 ? .056 : .0235); for (var tk = -2; tk <= 2; tk++) if (!(lod === 2 && tk % 2)) silindir(X(tz, tk * .34 + (ti % 2 ? .1 : -.1) * (tk < 2 ? 1 : -1) * .5), tz, .0036, .003, .0005, YA + .002, lod ? 4 : 6); }
        /* ağız kenarı ve bilek */
        function agiz(t, r, y, yan) { var a = t * 2 * Math.PI, z = OZ + (OA + r * 1.05) * Math.cos(a), x = (OB + r) * Math.sin(a); return [tab(CX, cl(z, OZ - OA, OZ + OA)) * (yan == null ? 1 : 1 - yan) + (yan == null ? 0 : yan * .0862) + x, y, z]; }
        var NA = [44, 26, 14][lod];
        function yrA(t) { return yr(cl(OZ + OA * Math.cos(t * 2 * Math.PI), OZ - OA + 1e-5, OZ + OA - 1e-5)); }
        if (!M.bilek) parca(function () { var nb = lod === 2 ? 3 : 6; izgara(NA, nb, function (a, b) { var f = b * Math.PI * 1.25 - .35, r = .0034; return [agiz(a, .0012 + Math.cos(f) * r, yrA(a) - .0008 + Math.sin(f) * r), a, b]; }, 15, false); });
        else { var H = lod ? (M.bilek === 2 ? .178 : .141) : M.bilek === 2 ? .158 : .126; parca(function () { izgara(NA, lod === 2 ? 4 : lod ? 8 : 16, function (a, b) { var y0 = yrA(a) - .004, on = .5 + .5 * Math.cos(a * 2 * Math.PI), y1 = H + (M.bilek === 2 ? .004 : .007) * on, y = y0 + (y1 - y0) * b, k = ss(.09, .125, y), r = lod ? .0008 + k * .0098 - ss(.13, .18, y) * .0045 : .0012 - .0035 * ss(0, .5, b) - (M.bilek === 2 ? .002 : 0) * b + (b > .93 ? .0014 : 0); return [agiz(a, r, y, lod ? k * .9 : b * .35), a, y * 20]; }, 15, false); }); }
        /* dil */
        if (M.dil) parca(function () {
            izgara(lod === 2 ? 4 : 10, lod === 2 ? 2 : 6, function (a, b) {
                var k = (b - .5) * 2, z = .1 - a * .058, y, w = .0155 + a * .006, zt = z; if (a < .72) y = tp(z) + .0016 - k * k * .004; else { var e = (a - .72) / .28; y = tp(.058) + .002 + e * (M.dil === 2 ? .013 : .017) - k * k * .005; zt = .058 - e * .006 - k * k * .006; }
                return [[tab(CX, zt) + k * w, y, zt], .5 + a * .1, .5];
            }, M.dil === 2 ? 16 : 15, true);
        });
        if (M.dil === 2) parca(function () { izgara(lod === 2 ? 3 : 8, lod === 2 ? 2 : 6, function (a, b) { var k = (b - .5) * 2, z = .0515 + a * .043, w = .0205 + .0035 * Math.sin(a * 2.6), kv = Math.pow(1 - a, 3), y = tp(z) + .0052 + kv * .0125 - k * k * (.0075 - kv * .003); return [[tab(CX, z) + k * w, y, z], 0, 0]; }, 16, false); });
        /* bağcık ve kaburga: yüzeyi izleyen ince şeritler */
        function serit(z, qa, sd2, kal, en, s, eg) {
            parca(function () {
                var n = lod === 2 ? 4 : lod ? 8 : 14, f = function (t) { var k = (t * 2 - 1), q = 1 - Math.abs(k) * qa, sd = k >= 0 ? 1 : -1, zz2 = z + (eg || 0) * k; return surf(zz2, q, sd, .0006); };
                izgara(n, lod === 2 ? 2 : 6, function (a, b) { var p = f(a), u = b * Math.PI, dz = Math.cos(u) * en, dy = Math.sin(u) * kal * (a < .001 || a > .999 ? .1 : 1); return [[p[0], p[1] + dy, p[2] + dz], a, b]; }, s, true);
            });
        }
        if (M.bg && M.dil !== 2 || M.bg === 1) { var nb2 = lod === 2 ? 3 : 5; for (var bi = 0; bi < nb2; bi++) serit(.104 - bi * (.044 / (nb2 - 1)), .24, 0, .0026, .0024, 16, bi % 2 ? .0022 : -.0022); }
        else if (M.bg === 2) for (var b2 = 0; b2 < 3; b2++) serit(.112 - b2 * .0095, .25, 0, .0028, .0026, 16, b2 % 2 ? .002 : -.002);
        if (M.kb) for (var ki = 0; ki < (lod === 2 ? 3 : 5); ki++) serit(.122 + ki * (lod === 2 ? .02 : .0105), .5 - ki * .02, 0, .0022, .0022, 14, .004);
        /* iç astar + iç taban (yalnız mağaza ayrıntısı) */
        var disN = I.length;
        if (lod === 0) {
            parca(function () { izgara(NA, 6, function (a, b) { var y = yrA(a) + (M.bilek ? 0 : .001) - b * (yrA(a) - .034), r = -.0004 - b * .003; return [agiz(a, r, y), a, b]; }, 17, true); });
            if (M.bilek) parca(function () { var H2 = M.bilek === 2 ? .158 : .126; izgara(NA, 5, function (a, b) { var on = .5 + .5 * Math.cos(a * 2 * Math.PI), y0 = yrA(a), y = y0 + (H2 + (M.bilek === 2 ? .004 : .007) * on - y0) * b, r = -.0008 - .0035 * ss(0, .5, b) - (M.bilek === 2 ? .002 : 0) * b; return [agiz(a, r, y, b * .35), a, b]; }, 17, true); });
            parca(function () { izgara(NA, 1, function (a, b) { return [b ? [tab(CX, OZ), .036, OZ] : agiz(a, -.002, .035), a, b]; }, 17, true); });
        }
        var icN = I.length;
        /* maçta: ağız ile oyuncu tozluğu arasındaki dolgu */
        parca(function () { izgara(NA, lod === 2 ? 2 : 4, function (a, b) { var y = .062 + b * .074, t = a * 2 * Math.PI, k = ss(.07, .125, y), z = OZ * (1 - k) - .008 * k + (.054 + (.0505 - .054) * k) * Math.cos(t), x = (.0315 + (.0402 - .0315) * k) * Math.sin(t); return [[tab(CX, cl(z, -.07, .046)) * (1 - k) + .0862 * k + x, y, z], -1, -1]; }, 2, false); });
        /* normaller: parça içinde konuma göre kaynaklanır */
        var nv = P.length / 3, NN = new Float32Array(nv * 3);
        gr.forEach(function (g) {
            var map = new Map(), id = {}, ac = [], i, k;
            for (i = g[0]; i < g[1]; i++) { k = Math.round(P[i * 3] * 5e4) + ',' + Math.round(P[i * 3 + 1] * 5e4) + ',' + Math.round(P[i * 3 + 2] * 5e4); if (!map.has(k)) { map.set(k, ac.length); ac.push([0, 0, 0]); } id[i] = map.get(k); }
            for (i = g[2]; i < g[3]; i += 3) { var a = I[i], b = I[i + 1], c = I[i + 2]; if (id[a] == null || id[b] == null || id[c] == null) continue; var ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;[a, b, c].forEach(function (q) { var r = ac[id[q]]; r[0] += nx; r[1] += ny; r[2] += nz; }); }
            for (i = g[0]; i < g[1]; i++) { var r = ac[id[i]], l = Math.hypot(r[0], r[1], r[2]) || 1; NN[i * 3] = r[0] / l; NN[i * 3 + 1] = r[1] / l; NN[i * 3 + 2] = r[2] / l; }
        });
        return (AG[key] = { P: new Float32Array(P), N: NN, UV: new Float32Array(UV), S: new Float32Array(S), I: new Uint16Array(I), nv: nv, dis: disN, ic: icN, hep: I.length });
    }
    /* maç ağı: iki ayak, gövdeyle aynı 15'li köşe düzeni; iç astar yok, tozluk dolgusu var. ft/sh: ayak ve kaval kemiği [sol(-x), sağ(+x)] */
    function macAg(mk, lod, ft, sh) {
        var m = ag(mk, lod), F = new Float32Array(m.nv * 2 * 15), I = [], s, i, k, j;
        for (s = 0; s < 2; s++) {
            var sx = s ? 1 : -1, of = s * m.nv;
            for (i = 0; i < m.nv; i++) {
                var o = (of + i) * 15, y = m.P[i * 3 + 1], w = m.S[i] === 14 || m.S[i] === 13 ? 0 : ss(.098, .165, y); if (w < .002) w = 0;
                F[o] = m.P[i * 3] * sx; F[o + 1] = y; F[o + 2] = m.P[i * 3 + 2]; F[o + 3] = m.N[i * 3] * sx; F[o + 4] = m.N[i * 3 + 1]; F[o + 5] = m.N[i * 3 + 2]; F[o + 6] = m.UV[i * 2]; F[o + 7] = m.UV[i * 2 + 1]; F[o + 8] = m.S[i];
                F[o + 9] = ft[s]; F[o + 10] = w ? sh[s] : ft[s]; F[o + 11] = w; F[o + 12] = m.S[i] === 14 ? .6 : .62 + .38 * ss(.0, .06, y); F[o + 13] = -1; F[o + 14] = -1;
            }
            [[0, m.dis], [m.ic, m.hep]].forEach(function (r) { for (k = r[0]; k < r[1]; k += 3) { j = [m.I[k], m.I[k + 1], m.I[k + 2]]; if (s) I.push(j[0] + of, j[1] + of, j[2] + of); else I.push(j[0], j[2], j[1]); } });
        }
        return { F: F, I: new Uint16Array(I) };
    }
    /* desenler (GLSL): uv.x topuk 0 → burun 1; uv.y dış alt 0 → üst .5 → iç alt 1. a ana, b vurgu, c ikinci renk */
    var GLSL = [
        'float kH(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
        'float kN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(kH(i), kH(i + vec2(1, 0)), f.x), mix(kH(i + vec2(0, 1)), kH(i + vec2(1, 1)), f.x), f.y); }',
        'float kE(float d) { float w = fwidth(d) + 1e-5; return smoothstep(-w, w, d); }',
        'vec3 krRenk(int p, vec2 uv, vec3 a, vec3 b, vec3 c) {',
        '  float u = uv.x, h = 1.0 - abs(uv.y * 2.0 - 1.0), ic = kE(uv.y - 0.5); vec3 r = a;',
        '  if (p == 1) { float t = h * 0.62 + (u - 0.2) * 0.75, w = mix(0.62, 0.08, smoothstep(0.25, 0.78, u)); float f = abs(fract(t * 5.5) - 0.5) * 2.0; r = mix(r, b, kE(w - f) * kE(u - 0.2) * kE(0.8 - u) * kE(0.86 - h)); r = mix(r, c, kE(0.10 - u)); }',
        '  else if (p == 2) { float d = length(vec2((u - 0.98) * 1.6, (h - 0.35) * 0.62)); float f = abs(fract(d * 13.0) - 0.5) * 2.0; r = mix(r, b, kE(0.34 - f) * smoothstep(0.86, 0.5, d)); r = mix(r, c, kE(0.17 + 0.05 * sin(h * 9.0) - u)); }',
        '  else if (p == 3) { float s1 = abs((u - 0.42) - (h - 0.4) * 0.38), s2 = abs((u - 0.42) + (h - 0.4) * 0.38); r = mix(r, c, kE(0.045 - s2) * kE(0.9 - h)); r = mix(r, b, kE(0.055 - s1) * kE(0.9 - h)); r = mix(r, b, kE(0.07 - u)); }',
        '  else if (p == 4) { float q = min(abs(u - 0.74 - h * 0.05), min(abs(u - 0.80 - h * 0.04), abs(u - 0.86 - h * 0.02))); r = mix(r, a * 0.62, kE(0.0035 - q) * kE(h - 0.12)); r = mix(r, b, kE(0.05 - abs(u - 0.36 - (h - 0.45) * 0.42)) * kE(0.82 - h)); r = mix(r, b, kE(0.09 - u) * kE(h - 0.45)); r = mix(r, a * 0.7, kE(0.012 - abs(h - 0.10))); }',
        '  else if (p == 5) { vec2 g = vec2(u * 9.0 + h * 2.0, h * 4.0), i = floor(g), f = fract(g); float t = kH(i * 2.0 + step(f.y, f.x)); r = t < 0.45 ? a : t < 0.72 ? mix(a, b, 0.55) : t < 0.88 ? b : c; }',
        '  else if (p == 6) { r = mix(a, c, smoothstep(0.12, 0.88, u + (h - 0.5) * 0.16)); r = mix(r, b, kE(0.012 - abs(h - 0.34 - u * 0.35)) * kE(0.8 - u)); }',
        '  else if (p == 7) { float n = kN(vec2(u * 9.0, uv.y * 11.0)) * 0.65 + kN(vec2(u * 19.0 + 4.0, uv.y * 23.0)) * 0.35; r = mix(r, b, kE(n - 0.52)); r = mix(r, c, kE(kN(vec2(u * 11.0 + 9.0, uv.y * 9.0 + 3.0)) - 0.68)); }',
        '  else if (p == 8) { r = mix(a, b, ic); r = mix(r, c, kE(0.028 - abs(uv.y - 0.5)) * kE(u - 0.62)); r = mix(r, c, kE(0.05 - u)); }',
        '  else if (p == 9) { vec2 g = vec2(u * 26.0, uv.y * 30.0), i = floor(g), f = fract(g) - 0.5; float k = kH(i), sc = smoothstep(0.75, 0.0, h) * 0.75 + smoothstep(0.35, 0.0, u) * 0.6; r = mix(r, k > 0.5 ? b : c, kE(sc * 0.55 * (0.4 + kH(i + 7.0)) - length(f + (vec2(kH(i + 3.0), kH(i + 5.0)) - 0.5) * 0.4))); }',
        '  else if (p == 10) { float k = 0.30 + 0.20 * sin(h * 13.0) * smoothstep(1.0, 0.2, h) + 0.16 * kN(vec2(h * 7.0, u * 3.0)); r = mix(r, c, kE(k + 0.07 - u)); r = mix(r, b, kE(k - u)); }',
        '  else if (p == 11) { vec2 g = vec2(u * 46.0, uv.y * 52.0); float k = abs(fract(g.x + abs(fract(g.y * 0.5) - 0.5) * 1.2) - 0.5) * 2.0; float w = clamp(1.4 - fwidth(g.x) * 1.6, 0.0, 1.0); r = mix(a, b, mix(0.38, kE(0.38 - k), w) * (0.35 + 0.65 * smoothstep(0.2, 0.8, u))); r = mix(r, c, kE(0.14 - u) * kE(0.8 - h)); }',
        '  else if (p == 12) { float y = h - 0.42, z1 = u - 0.42 - (y < 0.0 ? (y + 0.22) * 0.55 : (y - 0.16) * 0.55); float w = 0.06 - 0.10 * abs(y); r = mix(r, c, kE(w + 0.016 - abs(z1))); r = mix(r, b, kE(w - abs(z1))); r = mix(r, b, kE(u - 0.93)); }',
        '  return r;',
        '}'].join('\n');
    /* katalog: [renk adı, üst, vurgu, taban, bilek, ikinci renk, bağcık] · p desen, mt aynalı yüzey */
    var KAT = {
        kr1: { m: 'klasik', p: 4, renk: [['Siyah-beyaz', '#17181b', '#f5f5f5', '#e9e9e9', '#26282d', '#8d939c', '#f5f5f5'], ['Beyaz-lacivert', '#f3f4f6', '#1d2f5c', '#1d2f5c', '#dfe3ea', '#8fa3c7', '#1d2f5c'], ['Kırmızı', '#b8182c', '#ffffff', '#f2f2f2', '#7d0f1d', '#ffb3bc', '#ffffff'], ['Orman', '#1f4d37', '#e9e2c8', '#e9e2c8', '#14352a', '#74a48b', '#e9e2c8']] },
        kr2: { m: 'hiz', p: 1, renk: [['Gök', '#28b9ee', '#0f1a24', '#101a24', '#0f1a24', '#f4fbff', '#0f1a24'], ['Limon', '#f2e637', '#1a1a1a', '#1a1a1a', '#1a1a1a', '#ffffff', '#1a1a1a'], ['Mercan', '#ff5d4a', '#ffffff', '#ffffff', '#8f1f14', '#ffd23f', '#ffffff'], ['Gri', '#8b929c', '#ffffff', '#23262b', '#23262b', '#d7ff3a', '#ffffff']] },
        kr3: { m: 'kontrol', p: 2, renk: [['Fuşya', '#ff3f93', '#ffffff', '#ffffff', '#2a1020', '#7a0f45', '#ffffff'], ['Gece mavisi', '#16245c', '#5fd0ff', '#5fd0ff', '#0c1436', '#e8f7ff', '#5fd0ff'], ['Beyaz-kırmızı', '#f6f6f8', '#e02838', '#e02838', '#d9dbe1', '#7d0f1d', '#e02838'], ['Turkuaz', '#10b7a6', '#052e2b', '#052e2b', '#052e2b', '#c9fff6', '#c9fff6']] },
        kr4: { m: 'kontrol', p: 12, ozel: 1, renk: [['İmza sarısı', '#ffd400', '#15161a', '#15161a', '#15161a', '#ffffff', '#15161a'], ['İmza siyahı', '#121316', '#ffd35a', '#ffd35a', '#1e2025', '#ffffff', '#ffd35a'], ['İmza beyazı', '#f7f7f9', '#0d7d5a', '#0d7d5a', '#e2e4e8', '#ffd35a', '#0d7d5a'], ['İmza moru', '#5a2bd8', '#ffffff', '#ffffff', '#2a1270', '#ff7ad9', '#ffffff']] },
        kr_ag: { m: 'ag', p: 11, renk: [['Antrasit-yeşil', '#2b2f36', '#35d49a', '#1b1e23', '#1b1e23', '#35d49a', '#35d49a'], ['Beyaz-mavi', '#f1f4f7', '#2f7df0', '#2f7df0', '#d5dce5', '#2f7df0', '#2f7df0'], ['Turuncu', '#ff7a1a', '#2a1405', '#2a1405', '#2a1405', '#ffe0c4', '#2a1405']] },
        kr_deri: { m: 'klasik', p: 4, renk: [['Klasik siyah', '#121418', '#f2f2f2', '#f2f2f2', '#121418', '#c9ccd2', '#f2f2f2'], ['Kestane', '#7a3f1d', '#f3e2c2', '#f3e2c2', '#4d2611', '#d9a066', '#f3e2c2'], ['Krem', '#efe5cf', '#5a3a22', '#5a3a22', '#d7c8a7', '#a7825c', '#5a3a22'], ['Bordo', '#5a1022', '#e8c56a', '#e8c56a', '#3a0915', '#e8c56a', '#e8c56a']] },
        kr_neon: { m: 'hiz', p: 1, renk: [['Neon sarı', '#d7ff3a', '#111111', '#1a1a1a', '#1a1a1a', '#ffffff', '#111111'], ['Neon pembe', '#ff2e88', '#1c0a14', '#1c0a14', '#1c0a14', '#ffe14d', '#ffffff'], ['Neon yeşil', '#2dff7d', '#06210f', '#06210f', '#06210f', '#ffffff', '#06210f'], ['Neon turuncu', '#ff6a13', '#1a0d05', '#1a0d05', '#1a0d05', '#fff04d', '#ffffff']] },
        kr_buz: { m: 'bagsiz', p: 6, renk: [['Buz mavisi', '#dff4ff', '#ffffff', '#e9f6ff', '#bfe7fb', '#3fb8f0', '#ffffff'], ['Kutup', '#ffffff', '#0b2a4a', '#0b2a4a', '#d9e6f0', '#8fb7d6', '#0b2a4a'], ['Nane', '#dcfff1', '#0c5c45', '#0c5c45', '#a8efd3', '#38c997', '#0c5c45']] },
        kr_knit: { m: 'kontrol', p: 11, renk: [['Kırmızı örgü', '#e2264d', '#ffd1dc', '#2a2a30', '#1c1c22', '#1c1c22', '#ffffff'], ['Lacivert örgü', '#1b2f63', '#7fb2ff', '#0d1733', '#0d1733', '#ffffff', '#ffffff'], ['Kül örgü', '#767d88', '#e6e9ee', '#1d2024', '#1d2024', '#ff6a00', '#ff6a00'], ['Zümrüt örgü', '#0c7f55', '#b8ffdf', '#06331f', '#06331f', '#ffd23f', '#ffffff']] },
        kr_guc: { m: 'guc', p: 3, renk: [['Karbon turuncu', '#1f2a44', '#ff6a00', '#ff6a00', '#141b2d', '#5c77b5', '#ffffff'], ['Lav', '#1a1416', '#ff3524', '#ff3524', '#0f0b0c', '#ffb02e', '#ffb02e'], ['Beyaz-mor', '#f4f2fa', '#6b2ff0', '#6b2ff0', '#d8d0ee', '#b99cff', '#6b2ff0'], ['Asit', '#23271c', '#c8ff2e', '#c8ff2e', '#14170f', '#7d9b2a', '#c8ff2e']] },
        kr_elite: { m: 'hiz', p: 12, renk: [['Gece yarısı', '#151a2e', '#39d0ff', '#39d0ff', '#0c1020', '#ffffff', '#39d0ff'], ['Alev', '#d31f2b', '#ffc21a', '#ffc21a', '#5a0a10', '#ffffff', '#ffffff'], ['Hayalet', '#eef0f4', '#aab2c0', '#c9ced8', '#dfe3ea', '#6b7484', '#8b93a2'], ['Zehir', '#101a12', '#54ff5c', '#54ff5c', '#080f09', '#e9ffe9', '#54ff5c']] },
        kr_elitek: { m: 'yuksek', p: 2, renk: [['Beyaz-altın', '#f4f4f6', '#d4a634', '#d4a634', '#e9e9ee', '#d4a634', '#d4a634'], ['Siyah-altın', '#16161a', '#d4a634', '#d4a634', '#0e0e11', '#d4a634', '#d4a634'], ['Kraliyet', '#2140b8', '#ffffff', '#ffffff', '#142873', '#ffd35a', '#ffffff']] },
        kr_krom: { m: 'hiz', p: 0, mt: 1, renk: [['Krom', '#c9d1db', '#1b1f27', '#1b1f27', '#23272f', '#8a94a3', '#1b1f27'], ['Mavi krom', '#5f9be8', '#0c1c33', '#0c1c33', '#0f2442', '#cfe4ff', '#ffffff']], sinirli: 1 },
        kr_altin: { m: 'yuksek', p: 0, mt: 1, renk: [['Altın', '#e3b341', '#3a2a10', '#fff3c4', '#1a1a1a', '#fff3c4', '#1a1a1a'], ['Pembe altın', '#e59a86', '#4a1f18', '#ffe3da', '#2a1512', '#ffe3da', '#ffffff']], sinirli: 1 },
        kr_sg: { m: 'sg', p: 3, renk: [['Yağmur', '#24476b', '#e8f1fa', '#c4ccd6', '#14293f', '#7fb6e8', '#e8f1fa'], ['Çamur', '#3d3026', '#ffb347', '#c4ccd6', '#241c16', '#8a705a', '#ffb347'], ['Siyah çelik', '#1a1c20', '#c4ccd6', '#c4ccd6', '#101114', '#6d7683', '#c4ccd6']] },
        kr_tf: { m: 'tf', p: 4, renk: [['Mahalle beyazı', '#f4f4f2', '#d9252f', '#c98a4b', '#e2e2de', '#d9252f', '#1f1f22'], ['Gece maçı', '#1c1f2b', '#ffd23f', '#c98a4b', '#10121a', '#ffd23f', '#ffffff'], ['Saks', '#1f56c9', '#ffffff', '#e6e1d6', '#143a8a', '#ffffff', '#ffffff']] },
        kr_akis: { m: 'bagsiz', p: 9, renk: [['Boya', '#f7f7f7', '#ff3b6b', '#ff3b6b', '#e3e3e8', '#2f7df0', '#ffffff'], ['Galaksi', '#17123a', '#c77dff', '#c77dff', '#0c0922', '#5de0ff', '#ffffff'], ['Konfeti', '#ffcf33', '#0b7d5b', '#0b7d5b', '#c79a12', '#e4322b', '#ffffff']] },
        kr_batim: { m: 'hiz', p: 6, renk: [['Gün batımı', '#ffcf3f', '#ffffff', '#ff2f6d', '#ff9a3d', '#ff2f6d', '#ffffff'], ['Aurora', '#39f0b0', '#ffffff', '#4a2bd8', '#1aa57a', '#4a2bd8', '#ffffff'], ['Okyanus', '#e8fbff', '#0a4d8c', '#0a4d8c', '#9fdcf0', '#0e78c4', '#0a4d8c'], ['Şeker', '#ffd1ec', '#ffffff', '#8b5cff', '#ffb0de', '#8b5cff', '#ffffff']] },
        kr_kamu: { m: 'guc', p: 7, renk: [['Orman kamuflajı', '#5b6b3d', '#2f3a20', '#1c2214', '#1c2214', '#a89f6b', '#e4dfc0'], ['Kutup kamuflajı', '#eef1f4', '#a9b4c0', '#39424d', '#39424d', '#6c7a89', '#39424d'], ['Kırmızı kamuflaj', '#c21f30', '#5c0d18', '#17090b', '#17090b', '#ff7a6b', '#ffffff']] },
        kr_ikiyuz: { m: 'kontrol', p: 8, renk: [['Ateş ve buz', '#ff4a26', '#2f9bff', '#f4f4f6', '#1a1c22', '#ffffff', '#ffffff'], ['Gece ve gündüz', '#f5f5f5', '#17181c', '#17181c', '#8b919b', '#ffd23f', '#ffd23f'], ['Limon ve mor', '#e8ff3a', '#6a2bff', '#15161a', '#15161a', '#ffffff', '#ffffff']] },
        kr_alev: { m: 'yuksek', p: 10, renk: [['Ejder', '#17181c', '#ff3a1f', '#ff3a1f', '#0f1013', '#ffc233', '#ffc233'], ['Mavi alev', '#0d1530', '#2f8bff', '#2f8bff', '#080d1e', '#c8f1ff', '#c8f1ff'], ['Beyaz alev', '#f6f6f7', '#ff5a1f', '#ff5a1f', '#e2e2e6', '#ffd23f', '#ff5a1f']] },
        kr_geo: { m: 'bagsiz', p: 5, renk: [['Kristal', '#f0f3f8', '#39c3f0', '#14365a', '#d3dbe6', '#14365a', '#ffffff'], ['Yakut', '#8f1030', '#ff4d6d', '#2a040e', '#4d0719', '#ffc2cf', '#ffffff'], ['Zümrüt', '#0b4d3a', '#2de09a', '#042119', '#06332a', '#d8ffe9', '#ffffff']] }
    };
    function rgb(h) { var n = parseInt(String(h || '#888888').slice(1), 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
    /* tasarım: {m,p,mt,c:[üst,vurgu,taban,bilek,ikinci,bağcık]} */
    function tasarim(id, r, oz) { var K = KAT[id] || KAT.kr1, R = K.renk[r] || K.renk[0], c = R.slice(1); if (oz && K.ozel) { c = c.slice(); if (oz.c) c[0] = oz.c; if (oz.a) { c[1] = oz.a; c[5] = oz.a; } if (oz.p) c[2] = oz.p; } return { m: K.m, p: K.p, mt: K.mt || 0, c: c }; }
    var BUF = new Map();
    function dizi(d) {                         // tasarım → uBt[6] (24 sayı): [ana,desen] [vurgu,metal] [taban,çivi metal] [bilek,-] [ikinci,-] [bağcık,-]
        var k = d.m + d.p + d.mt + d.c.join(''), b = BUF.get(k); if (b) return b; b = new Float32Array(24); for (var i = 0; i < 6; i++) { var q = rgb(d.c[i]); b[i * 4] = q[0]; b[i * 4 + 1] = q[1]; b[i * 4 + 2] = q[2]; } b[3] = d.p; b[7] = d.mt ? 1 : 0; b[11] = MODEL[d.m].cv === 'demir' ? 1 : 0;
        if (BUF.size > 400) BUF.clear(); BUF.set(k, b); return b;
    }
    var HAVUZ = null;
    function rast(h) { if (!HAVUZ) { HAVUZ = []; Object.keys(KAT).forEach(function (k) { var K = KAT[k]; if (K.sinirli || K.m === 'tf' || K.m === 'ag') return; K.renk.forEach(function (_, i) { HAVUZ.push([k, i]); }); }); } h = h >>> 0; var q = HAVUZ[(h ^ (h >>> 9)) % HAVUZ.length]; return tasarim(q[0], q[1]); }
    /* ---------- bağımsız çizici (mağaza, liste küçük resimleri) ---------- */
    var VS = '#version 300 es\nlayout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aU; layout(location=3) in float aS;\nuniform mat4 uVP, uM; out vec3 vN, vW, vL; out vec2 vU; flat out int vS;\nvoid main(){ vec4 w = uM * vec4(aP, 1.0); vW = w.xyz; vL = aP; vN = mat3(uM) * aN; vU = aU; vS = int(aS + 0.5); gl_Position = uVP * w; }';
    var FS = '#version 300 es\nprecision highp float; in vec3 vN, vW, vL; in vec2 vU; flat in int vS; uniform vec4 uBt[6]; uniform vec3 uCam, uK, uKC, uAS, uAG; uniform float uIs; out vec4 o;\n' + GLSL + [
        '',
        /* stüdyo yansıması: tavanda yumuşak kutu, yanda ince şerit, altta zemin */
        'vec3 env(vec3 d, float s) { float k = smoothstep(0.55 - s, 0.75 + s, d.y) * 1.5 + smoothstep(0.10 + s, 0.0, abs(d.y - 0.18)) * smoothstep(-0.2, 0.7, abs(d.x)) * 0.8; return mix(uAG, uAS, smoothstep(-0.4, 0.5, d.y)) + uKC * k * 0.55; }',
        'void main(){',
        '  vec3 n = normalize(vN), v = normalize(uCam - vW); if (!gl_FrontFacing) n = -n; vec3 b; float ks = 0.35, g = 34.0, mt = 0.0;',
        '  float gr = kN(vL.xz * 900.0 + vL.y * 700.0);',
        '  if (vS == 12) { b = krRenk(int(uBt[0].w + 0.5), vU, uBt[0].rgb, uBt[1].rgb, uBt[4].rgb); mt = uBt[1].w; ks = 0.42; b *= 0.965 + 0.07 * gr; }',
        '  else if (vS == 13) { b = uBt[2].rgb; ks = 0.6; g = 70.0; }',
        '  else if (vS == 14) { mt = uBt[2].w; b = mt > 0.5 ? vec3(0.80, 0.83, 0.87) : mix(uBt[2].rgb, uBt[1].rgb, 0.35); ks = 0.6; g = 60.0; }',
        '  else if (vS == 15) { b = uBt[3].rgb; float w = 0.5 + 0.5 * sin(vU.x * 520.0), w2 = 0.5 + 0.5 * sin(vU.y * 60.0); b *= 0.80 + 0.22 * mix(1.0, w, clamp(1.3 - fwidth(vU.x) * 260.0, 0.0, 1.0)) + 0.04 * w2; ks = 0.06; g = 8.0; }',
        '  else if (vS == 16) { b = uBt[5].rgb; ks = 0.12; g = 14.0; }',
        '  else { b = mix(uBt[3].rgb * 0.45, vec3(0.05), 0.5); ks = 0.03; g = 8.0; }',
        '  float nl = dot(n, uK), d = max((nl + 0.12) / 1.12, 0.0), hy = n.y * 0.5 + 0.5; vec3 h = normalize(uK + v), r = reflect(-v, n); float fr = 0.04 + 0.96 * pow(1.0 - max(dot(n, v), 0.0), 5.0);',
        '  float ao = mix(0.55, 1.0, smoothstep(-0.01, 0.05, vL.y)) * (vS == 17 ? 0.35 : 1.0);',
        '  vec3 c = b * (mix(uAG, uAS, hy) * ao + uKC * d);',
        '  c += uKC * ks * (g + 8.0) / 25.13 * pow(max(dot(n, h), 0.0), g) * smoothstep(0.0, 0.15, nl) * 0.35 + env(r, 0.25) * fr * ks * 1.4 * ao;',
        '  if (mt > 0.5) { vec3 e = env(r, 0.06); c = b * e * 1.25 * ao + pow(max(dot(n, h), 0.0), 160.0) * uKC * 1.6; }',
        '  c = mix(c, vec3(0.45, 1.0, 0.9), uIs * (0.10 + 0.55 * pow(1.0 - max(dot(n, v), 0.0), 2.5)));',
        '  c = c / (1.0 + max(max(c.r, c.g), c.b) * 0.12); o = vec4(pow(max(c, vec3(0.0)), vec3(0.95)), 1.0);',
        '}'].join('\n');
    function prg(gl, vs, fs) { var p = gl.createProgram();[[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('krampon: ' + gl.getShaderInfoLog(s)); gl.attachShader(p, s); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('krampon: ' + gl.getProgramInfoLog(p)); var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS), i; for (i = 0; i < n; i++) { var nm = gl.getActiveUniform(p, i).name; u[nm.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, nm); } return { p: p, u: u }; }
    function cizici(gl) {
        var K = prg(gl, VS, FS), BA = {};
        function tampon(mk, lod) {
            var k = mk + lod; if (BA[k]) return BA[k]; var m = ag(mk, lod), f = new Float32Array(m.nv * 9), i, va = gl.createVertexArray();
            for (i = 0; i < m.nv; i++) { f.set([m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2], m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2], m.UV[i * 2], m.UV[i * 2 + 1], m.S[i]], i * 9); }
            gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.I, gl.STATIC_DRAW);
            [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 1, 32]].forEach(function (a) { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 36, a[2]); }); gl.bindVertexArray(null); return (BA[k] = { va: va, n: m.ic });
        }
        return {
            /* o: {vp, cam, k ışık yönü, kc ışık rengi, as, ag ortam} — kare başına bir kez */
            basla: function (o) { gl.useProgram(K.p); gl.uniformMatrix4fv(K.u.uVP, false, o.vp); gl.uniform3fv(K.u.uCam, o.cam); gl.uniform3fv(K.u.uK, o.k); gl.uniform3fv(K.u.uKC, o.kc); gl.uniform3fv(K.u.uAS, o.as); gl.uniform3fv(K.u.uAG, o.ag); },
            ciz: function (d, M, lod, is) { var b = tampon(d.m, lod || 0); gl.uniformMatrix4fv(K.u.uM, false, M); gl.uniform4fv(K.u.uBt, dizi(d)); gl.uniform1f(K.u.uIs, is || 0); var ay = M[0] * (M[5] * M[10] - M[6] * M[9]) - M[4] * (M[1] * M[10] - M[2] * M[9]) + M[8] * (M[1] * M[6] - M[2] * M[5]) < 0; if (ay) gl.frontFace(gl.CW); gl.bindVertexArray(b.va); gl.drawElements(gl.TRIANGLES, b.n, gl.UNSIGNED_SHORT, 0); if (ay) gl.frontFace(gl.CCW); }
        };
    }
    /* küçük matris yardımcıları (sütun öncelikli) */
    function carp(a, b) { var o = new Float32Array(16), i, j; for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) o[i * 4 + j] = a[j] * b[i * 4] + a[4 + j] * b[i * 4 + 1] + a[8 + j] * b[i * 4 + 2] + a[12 + j] * b[i * 4 + 3]; return o; }
    function bakis(e, t, fov, en, yakin, uzak) {
        var zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2], l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l; var xx = zz, xz = -zx, xl = Math.hypot(xx, xz) || 1; xx /= xl; xz /= xl; var yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx, f = 1 / Math.tan(fov / 2), nf = 1 / (yakin - uzak);
        return carp(new Float32Array([f / en, 0, 0, 0, 0, f, 0, 0, 0, 0, (uzak + yakin) * nf, -1, 0, 0, 2 * uzak * yakin * nf, 0]), new Float32Array([xx, yx, zx, 0, 0, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]));
    }
    /* krampon kendi ekseninde ortalanır: dönüş (y), eğim (x), ölçek, konum */
    function yer(x, y, z, yaw, egim, olc, ayna) {
        var cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(egim || 0), sx = Math.sin(egim || 0), s = olc || 1, a = ayna ? -1 : 1, t0 = .165, c0 = Math.cos(-t0), s0 = Math.sin(-t0);
        var R = new Float32Array([cy, 0, -sy, 0, sy * sx, cx, cy * sx, 0, sy * cx, -sx, cy * cx, 0, x, y, z, 1]);          // Ry · Rx
        var L = new Float32Array([a * c0 * s, 0, -s0 * s, 0, 0, s, 0, 0, a * s0 * s, 0, c0 * s, 0, 0, 0, 0, 1]), ox = .108, oy = .055, oz = .055;
        L[12] = -(L[0] * ox + L[4] * oy + L[8] * oz); L[13] = -s * oy; L[14] = -(L[2] * ox + L[6] * oy + L[10] * oz); return carp(R, L);
    }
    var TH = null, THC = new Map();
    /* saydam zeminli küçük resim (dataURL); WebGL yoksa null */
    function resim(d, w, h, yaw) {
        var key = JSON.stringify(d) + w + 'x' + h + (yaw || ''); if (THC.has(key)) return THC.get(key); w = w || 240; h = h || 150;
        try {
            if (!TH) { var cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: true, premultipliedAlpha: false }); if (!gl) { TH = { yok: 1 }; } else TH = { cv: cv, gl: gl, c: cizici(gl) }; }
            if (TH.yok || TH.gl.isContextLost()) { if (!TH.yok) TH = null; return null; }
            var g = TH.gl; if (TH.cv.width !== w || TH.cv.height !== h) { TH.cv.width = w; TH.cv.height = h; } g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.disable(g.CULL_FACE);
            var cam = [0, .11, .9], yk = AdoKr.MODEL[d.m].bilek; TH.c.basla({ vp: bakis(cam, [0, yk ? .012 : -.004, 0], yk ? .225 : .205, w / h, .1, 5), cam: cam, k: [.35, .8, .49], kc: [1.0, .98, .94], as: [.62, .66, .74], ag: [.30, .30, .32] });
            TH.c.ciz(d, yer(0, 0, 0, yaw == null ? 1.95 : yaw, 0, 1), 0); var r = TH.cv.toDataURL('image/png'); if (THC.size > 160) THC.clear(); THC.set(key, r); return r;
        } catch (e) { TH = { yok: 1 }; if (G.console) console.warn('krampon resmi', e && e.message); return null; }
    }
    var AdoKr = { MODEL: MODEL, KAT: KAT, ag: ag, macAg: macAg, GLSL: GLSL, tasarim: tasarim, dizi: dizi, rast: rast, rgb: rgb, cizici: cizici, prg: prg, carp: carp, bakis: bakis, yer: yer, resim: resim };
    G.AdoKrampon = AdoKr;
})();
