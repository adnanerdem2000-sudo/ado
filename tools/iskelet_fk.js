/* Hareket sınamalarının ortak ileri kinematiği: AdoHareket pozundan eklemlerin, ayak ucunun, alnın ve avucun dünya konumu (iskelet: engine_4 BODY_BONES) */
'use strict';
const BN = [['Hips', -1, [0, .98, 0]], ['Torso', 0, [0, .04, 0]], ['Head', 1, [0, .582, 0]], ['ArmL', 1, [-.18, .49, -.005]], ['ForeL', 3, [0, -.335, 0]], ['ArmR', 1, [.18, .49, -.005]], ['ForeR', 5, [0, -.335, 0]], ['LegL', 0, [-.09, -.02, 0]], ['ShinL', 7, [0, -.45, 0]], ['FootL', 8, [0, -.44, 0]], ['LegR', 0, [.09, -.02, 0]], ['ShinR', 10, [0, -.45, 0]], ['FootR', 11, [0, -.44, 0]]];
function fk(r) {      // eklemlerin dünya konumu + ayak ucu, alın, avuç
  const M = [], P = [], p = r.pose, c = Math.cos(r.yaw), s = Math.sin(r.yaw), dun = v => [r.X + (v[0] * c + v[2] * s) * r.ws, v[1] * r.hs, r.Z + (-v[0] * s + v[2] * c) * r.ws], mv = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  BN.forEach((b, i) => { const k = i * 3, ax = p[k], ay = i ? p[k + 1] : 0, az = p[k + 2], cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az); const m = [cy * cz, -cy * sz, sy, sx * sy * cz + cx * sz, -sx * sy * sz + cx * cz, -sx * cy, -cx * sy * cz + sx * sz, cx * sy * sz + sx * cz, cx * cy];
    if (b[1] < 0) { M[i] = m; P[i] = [0, .98 + p[1], 0]; } else { const a = M[b[1]], o = []; for (let u = 0; u < 3; u++) for (let w = 0; w < 3; w++) o[u * 3 + w] = a[u * 3] * m[w] + a[u * 3 + 1] * m[3 + w] + a[u * 3 + 2] * m[6 + w]; M[i] = o; const q = mv(a, b[2]); P[i] = [P[b[1]][0] + q[0], P[b[1]][1] + q[1], P[b[1]][2] + q[2]]; } });
  const uc = (i, v) => { const q = mv(M[i], v); return dun([P[i][0] + q[0], P[i][1] + q[1], P[i][2] + q[2]]); };
  return { J: P.map(dun), ayR: uc(9, [0, -.03, .07]), ayL: uc(12, [0, -.03, .07]), tbR: uc(9, [0, -.07, .13]), tbL: uc(12, [0, -.07, .13]), alin: uc(2, [0, .13, .1]), elR: uc(4, [0, -.30, 0]), elL: uc(6, [0, -.30, 0]), gogus: uc(1, [0, .33, .13]) };
}
module.exports = { BN, fk };
