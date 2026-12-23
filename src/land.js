// The shape of the island: heights, water, paths, cliffs and the maps the grass reads.
import { pack } from './figure.js';
import { THREE, V, rng, fbm, sstep, clamp, mat, G, MAPB, rockGeo } from './engine.js';

export const TRACK = new THREE.CatmullRomCurve3([[6, 9.5], [0, 9.0], [-6, 10.1], [-12, 12.4], [-18, 11.2], [-22.5, 7.2], [-24, 1.5], [-22.5, -4.6], [-18, -9.7], [-11, -12.3], [-3, -11.5], [4, -12.6], [11, -13.4], [18, -12.4], [23.4, -9], [25.6, -3], [24.8, 3.4], [21.6, 7.8], [17, 9.8], [13.4, 13], [9.4, 12.7]].map(p => V(p[0], 0, p[1])), true, 'centripetal');
export const TN = 640, TP = TRACK.getSpacedPoints(TN).slice(0, TN), SIDE = TP.map((p, i) => { const a = TP[(i + TN - 1) % TN], b = TP[(i + 1) % TN], t = b.clone().sub(a).normalize(); return V(t.z, 0, -t.x); });
export const HALF = .95, TY = 1.46;
export function nearest(x, z, hint = -1) { let m = 1e9, b = 0; const n = hint < 0 ? TN : 60; for (let j = 0; j < n; j++) { const i = hint < 0 ? j : (hint - 30 + j + TN) % TN, d = (TP[i].x - x) ** 2 + (TP[i].z - z) ** 2; if (d < m) { m = d; b = i; } } return [b, Math.sqrt(m)]; }
const TG = {}; for (const p of TP) { for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const k = `${Math.round(p.x) + i},${Math.round(p.z) + j}`; (TG[k] ||= []).push(p); } }
const tdist = (x, z) => { const L = TG[`${Math.round(x)},${Math.round(z)}`]; if (!L) return 9; let m = 81; for (const p of L) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
export const tdist0 = tdist;
export const cut = (x, z) => x > 6.4 && x < 18.2 && Math.abs(z - (8.9 + (x - 12) * .06)) < .62; // garden shortcut
export const OBS = V(17.5, 3, -3.6);
const EX = 74, EZ = 60, CZ = 4; // the island is an uneven oval
export const edge = (x, z) => { const a = Math.atan2((z - CZ) / EZ, x / EX); return Math.hypot(x / EX, (z - CZ) / EZ) / (1 + .05 * Math.sin(a * 3 + 1) + .035 * Math.sin(a * 5 + 2) + .018 * Math.sin(a * 11)); };
export const EDGE_GLSL = `{float ea=atan((p.z-${CZ}.)/${EZ}.,p.x/${EX}.);if(length(vec2(p.x/${EX}.,(p.z-${CZ}.)/${EZ}.))/(1.+.05*sin(ea*3.+1.)+.035*sin(ea*5.+2.)+.018*sin(ea*11.))>.992)discard;}`;
const curve = (P, n) => new THREE.CatmullRomCurve3(P.map(([x, z]) => V(x, 0, z)), false, 'centripetal').getSpacedPoints(n);
export const STREAM = curve([[-23, 1.5], [-29, -2], [-36, -8.5], [-46, -11], [-58, -15], [-66, -19], [-76, -21]], 90);
export const PATHS = [
  [[1.2, 6.4], [1.4, 9], [2.2, 11.6], [2.2, 15]], // door to jetty
  [[1.2, 7.4], [-3, 8.4], [-9, 9.9], [-13, 11.6], [-20, 14.6], [-28, 15], [-36, 14]], // to the square
  [[-36, 14], [-42, 9], [-47.5, 7.4]], [[-42, 9], [-44, 1], [-43.6, -6], [-43.4, -15], [-41, -21.5]], // pet store, bridge, treehouse
  [[-41, -21.5], [-34, -29], [-22, -33], [-8, -30], [6, -32], [20, -34], [30, -33], [36, -29]], // the high north
  [[36, -29], [40, -24.5], [47, -25.5], [50, -31], [46, -36], [41.5, -33.5], [45.5, -31]], // up to the viewpoint
  [[36, -29], [35, -18], [34, -6], [35, 6], [37, 16], [40, 24]], // east side
  [[34, -6], [29, -1.5], [24.4, -.6], [20, .6], [16.6, 0]], // observatory
  [[40, 24], [36, 36], [26, 47], [12, 51.5], [-4, 52.5], [-18, 51], [-26, 49.5]], // south, around the lake
  [[-26, 49.5], [-37, 44], [-44, 34], [-45, 27], [-41, 20], [-36, 14]], // cafe and pond
  [[-20, 14.6], [-19, 8.6], [-17.5, 8.2]], [[-13, 11.6], [-12.2, 9.4], [-10.8, 7.6]], [[2.2, 11.6], [7, 10.8], [10.4, 8.6]], [[-16.6, 1.2], [-14.2, 3.2], [-13.4, 8], [-13, 11.6]], [[45, 24], [40, 24]],
];
const PP = PATHS.map(p => curve(p, Math.max(8, p.reduce((a, q, i) => i ? a + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0) / .7 | 0))); export const pathPts = PP;
const grid = (L, c) => { const g = new Map(); for (const p of L) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = (Math.floor(p.x / c) + i) * 4096 + Math.floor(p.z / c) + j; if (!g.has(k)) g.set(k, []); g.get(k).push(p); } return (x, z) => { const l = g.get(Math.floor(x / c) * 4096 + Math.floor(z / c)); if (!l) return c; let m = c * c; for (const p of l) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); }; };
export const pdist = grid(PP.flat(), 3), sdist = grid(STREAM, 5);
// level ground for things that stand on it: x, z, radius, height
export const PADS = [[-36, 14, 8.2, 1.5], [-49, 2.6, 6.6, 1.55], [-49.6, 26, 5.4, 1.5], [45.4, -31, 3.0, 11.2], [44.6, 24, 6.4, 1.7], [-41, -23.4, 2.6, 4.2], [58, 6, 4.4, 2.2], [-18, -46, 3.4, 4.6], [6, 53.2, 3, 2]];
export const POND = [-28, 40.5, 7.2];
const lakeQ = (x, z) => { const a = Math.atan2((z - 31.5) / 14, (x - 5) / 27); return Math.hypot((x - 5) / 27, (z - 31.5) / 14) / (1 + .07 * Math.sin(a * 3) + .05 * Math.sin(a * 5 + 1)); };
export const wet = (x, z) => Math.min(lakeQ(x, z), Math.hypot(x - POND[0], z - POND[1]) / POND[2] / (1 + .1 * Math.sin(Math.atan2(z - POND[1], x - POND[0]) * 3)));
export function H(x, z) {
  const q = edge(x, z), n = fbm(x * .3 + 9, z * .3 + 4), out = sstep(22, 36, Math.hypot(x * .82, z * 1.1)); let y = .9 + n * .9 * (1 - out * .45) + 1.9 * Math.exp(-((x - OBS.x) ** 2 + (z - OBS.z) ** 2) / 20);
  y += out * (fbm(x * .05 + 3, z * .05 + 7) * 2.6 - .35) + 9.6 * Math.exp(-Math.pow(((x - 45) ** 2 + (z + 31) ** 2) / 105, 1.25)) + 2.9 * Math.exp(-((x + 41) ** 2 + (z + 25) ** 2) / 130) + 3.2 * Math.exp(-((x + 18) ** 2 + (z + 47) ** 2) / 90) + 1.6 * Math.exp(-((x - 58) ** 2 + (z - 8) ** 2) / 120);
  const flat = Math.max(sstep(2.6, 1.25, tdist(x, z)), Math.abs(x) < 13 && z > -7.4 && z < 8.2 ? 1 : 0, Math.hypot(x - 19.6, z - 3.6) < 2 ? 1 : 0, x < -14 && x > -21 && z > 1.6 && z < 7 ? 1 : 0, x < -13.4 && x > -20 && z > -5 && z < .4 ? 1 : 0); y = y * (1 - flat) + 1.38 * flat;
  for (const [a, b, r, h] of PADS) { const d = Math.abs(x - a) < r + 5 && Math.abs(z - b) < r + 5 ? Math.hypot(x - a, z - b) : 99; if (d < r + 4.5) { const k = sstep(r + 4.5, r, d); y = y * (1 - k) + h * k; } }
  const w = wet(x, z), sh = sstep(1.42, 1.08, w); y = y * (1 - sh) + Math.min(y, 1.25) * sh; if (z > 11.5 || x < -15) y -= sstep(1.1, .8, w) * (2.7 + n);
  if (x < -19.5) { if (x > -27 && Math.abs(z) < 9) y = Math.min(y, 1.38 - 2.6 * sstep(1.7, .7, Math.abs(z - 1.6 + (x + 22) * .1 * (x > -24 ? 1 : -2.2))) * sstep(-19.5, -21.5, x)); if (x < -23) { const d = sdist(x, z), k = sstep(5, 2.8, d); y = y * (1 - k) + Math.min(y, 1.45) * k; y -= sstep(2.4, 1.1, d) * 2.4; } }
  return y - sstep(.965, 1.0, q) * 1.6 * (sdist(x, z) < 2.6 ? 0 : 1);
}
// how clear the ground is of buildings, for grass and flowers
export const KEEP = []; // filled in by the builders: [x0, x1, z0, z1]
export const clearOf = (x, z, r) => tdist(x, z) > r && !(Math.abs(x) < 13.5 && z > -7.6 && z < 5.6) && Math.hypot(x - OBS.x, z - OBS.z) > 3.4 && Math.hypot(x - 19.6, z - 3.6) > 2.2 && !(x < -14 && x > -21 && z > 1.4 && z < 7.4) && !(x < -13.6 && x > -20 && z > -5 && z < .9) && !(x < -1.4 && x > -9.4 && z > 5.6 && z < 8.5) && !(x > -.1 && x < 2.5 && z > 5 && z < 8) && !(x > 8.2 && x < 12.8 && z > 5 && z < 8.2) && !cut(x, z);
export const FLOWERS = [[44, 24, 12, .95], [-36, 14, 11, .42], [-49, 6, 8, .4], [-12, 44, 0, 0], [-6, -26, 9, .5], [30, -36, 7, .5], [2, 56, 8, .6], [-30, -30, 7, .45], [60, 6, 8, .5], [-52, 32, 7, .5], [14, 10, 5, .35]];

export function maps() { // the height map and the path, flower and building map
  const { x0, z0, w, d } = MAPB, n = 400, m = 340, F = new Float32Array(n * m); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * w / n, z = z0 + (j + .5) * d / m; F[j * n + i] = edge(x, z) > .985 ? -9 : H(x, z); } const hf = new Uint16Array(n * m); for (let i = 0; i < F.length; i++) hf[i] = THREE.DataUtils.toHalfFloat(F[i]); const t = new THREE.DataTexture(hf, n, m, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; G.tH.value = t;
  const s = 7, c = document.createElement('canvas'); c.width = w * s; c.height = d * s; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'lighter'; g.setTransform(s, 0, 0, s, -x0 * s, -z0 * s); for (const [x, z, r, k] of FLOWERS) { if (!r) continue; const q = g.createRadialGradient(x, z, 0, x, z, r); q.addColorStop(0, `rgb(0,${k * 255 | 0},0)`); q.addColorStop(.6, `rgb(0,${k * 200 | 0},0)`); q.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = q; g.fillRect(x - r, z - r, r * 2, r * 2); }
  const r = rng(5); for (let i = 0; i < 160; i++) { const x = x0 + r() * w, z = z0 + r() * d, q = 1 + r() * 2.4, h = g.createRadialGradient(x, z, 0, x, z, q); h.addColorStop(0, 'rgb(0,95,0)'); h.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = h; g.fillRect(x - q, z - q, q * 2, q * 2); }
  g.lineCap = g.lineJoin = 'round'; for (const [wd, a] of [[2.5, 90], [2.05, 90], [1.6, 75]]) { g.strokeStyle = `rgb(${a},0,0)`; g.lineWidth = wd; g.beginPath(); for (const P of PP) P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p.x, p.z)); g.stroke(); } for (const [x, z, q] of [[-36, 14, 6.4], [44.6, 24, 3.4], [45.4, -31, 2.2]]) { g.fillStyle = 'rgb(255,0,0)'; g.beginPath(); g.arc(x, z, q, 0, 7); g.fill(); }
  g.fillStyle = 'rgb(0,0,255)'; const st = .5; for (let x = -34; x < 34; x += st) for (let z = -16; z < 16; z += st) if (!clearOf(x, z, 1.22)) g.fillRect(x - st / 2, z - st / 2, st, st); for (const [a, b, e, f] of KEEP) g.fillRect(a, e, b - a, f - e);
  const tx = new THREE.CanvasTexture(c); tx.flipY = false; tx.colorSpace = THREE.NoColorSpace; tx.generateMipmaps = true; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.anisotropy = 4; G.tM.value = tx; return c;
}
export function terrainGeo(coarse = 1) { // fine around the house and the track, coarser further out
  const line = (a, b, c0, c1) => { const L = []; let v = a; while (v < b) { L.push(v); v += v > c0 && v < c1 ? .32 * coarse : .78 * coarse; } L.push(b); return L; }, X = line(-76, 76, -30, 30), Z = line(-58, 66, -17, 19), n = X.length, m = Z.length, Y = new Float32Array(n * m), P = [], N = []; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) Y[j * n + i] = H(X[i], Z[j]);
  const nm = (i, j) => { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), c = Math.max(0, j - 1), e = Math.min(m - 1, j + 1), v = V(-(Y[j * n + b] - Y[j * n + a]) / (X[b] - X[a]), 1, -(Y[e * n + i] - Y[c * n + i]) / (Z[e] - Z[c])); return v.normalize(); }, put = (i, j) => { const e = E[j * n + i]; if (e > 1) { const x = X[i] / e, z = CZ + (Z[j] - CZ) / e; P.push(x, H(x, z), z); } else P.push(X[i], Y[j * n + i], Z[j]); const v = nm(i, j); N.push(v.x, v.y, v.z); };
  const E = new Float32Array(n * m), inn = (i, j) => E[j * n + i] <= 1; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) E[j * n + i] = edge(X[i], Z[j]); for (let j = 0; j < m - 1; j++) for (let i = 0; i < n - 1; i++) { if (!(inn(i, j) || inn(i + 1, j) || inn(i, j + 1) || inn(i + 1, j + 1))) continue; put(i, j); put(i, j + 1); put(i + 1, j); put(i + 1, j); put(i, j + 1); put(i + 1, j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.userData.planar = true; return g;
}
// the rock below: a ragged cone hanging in the clouds
export function underside(cx, cz, rad, top, depth, seed, n = 200, L = 18) { const P = [], I = [], at = (i, k) => { const a = i / n * Math.PI * 2, t = k / L, c = Math.cos(a), s = Math.sin(a), e = rad(a), r = e * (1.004 + .012 * Math.sin(t * 30)) * (Math.pow(1 - t, .62) * .9 + .1 * (1 - t)) * (1 + (fbm(c * 3 + seed + t * 4, s * 3 + t * 5) - .5) * .42 * Math.min(1, t * 6)), x = cx + c * r, z = cz + s * r; const y = k === 0 ? top(cx + c * e, cz + s * e) + .02 : -depth * Math.pow(t, .82) * (1 + (fbm(c * 5 + seed, s * 5) - .5) * .7 * t) + .3; return [x, y, z]; }; for (let k = 0; k <= L; k++) for (let i = 0; i < n; i++) P.push(...at(i, k)); for (let k = 0; k < L; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; I.push(a, b, a + n, b, b + n, a + n); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
export const rimR = (a) => { let lo = 30, hi = 100; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (edge(Math.cos(a) * m, CZ + Math.sin(a) * m) < 1.004) lo = m; else hi = m; } return lo; };
export function distant(scene) { // smaller islands drifting further out
  const g = new THREE.Group(), rk = mat(4, '#7a6d64', .95, 0, { dyn: 1, c2: '#6c8a48' }), tr = mat(7, '#3f5f34', .9, 0, { dyn: 1, sc: [['#e79ab4', '#f0b9c8'], ['#4d7a3a', '#5f8f42'], ['#c8762c', '#b8502a'], ['#c8d2d8', '#aebcc4']] }), wl = mat(0, '#d9c8b0', .8, 0, { dyn: 1 }), rf = mat(0, '#a8523c', .7, 0, { dyn: 1 }); const L = []; const r = rng(44);
  [[-128, -10, -92, 17], [96, 14, -128, 14], [150, -14, -30, 22], [-20, 22, -170, 15], [-158, 8, 22, 13], [118, 4, 84, 11], [-96, 18, 104, 9], [30, -20, 150, 16], [62, 34, -190, 10]].forEach(([x, y, z, R], k) => { const q = new THREE.Group(), top = new THREE.Mesh(rockGeo(1, k + 5, 4).scale(R / 1.2, R * .22, R * .9), rk); q.add(top); q.add(new THREE.Mesh(underside(0, 0, (a) => R * (.9 + .16 * Math.sin(a * 3 + k) + .08 * Math.sin(a * 7)), () => .4, R * 1.5, k * 3, 60, 9), rk)); for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * R * .55, s = R * (.07 + r() * .07), t = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 2).scale(1, 1.15, 1), tr); t.position.set(Math.cos(a) * d, R * .15 + s * .8, Math.sin(a) * d); q.add(t); } if (k % 2 === 0) { const h = R * .16, b = new THREE.Mesh(new THREE.BoxGeometry(h, h * .8, h), wl), c = new THREE.Mesh(new THREE.ConeGeometry(h * .95, h * .7, 4).rotateY(Math.PI / 4), rf); b.position.set(R * .12, R * .2, R * .1); c.position.set(R * .12, R * .2 + h * .75, R * .1); q.add(b, c); } pack(q); q.position.set(x, y, z); q.rotation.y = k * 1.3; g.add(q); L.push([q, y, k]); }); scene.add(g); return { g, step(t) { for (const [q, y, k] of L) q.position.y = y + Math.sin(t * .12 + k * 2) * 1.1; } };
}
