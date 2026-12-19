// Converts world-atlas TopoJSON into a compact JS file with projected SVG paths.
// usage: node build-map.js <countries-50m.json> <out.js>
const fs = require('fs');
const topo = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const out = process.argv[3];

const byName = { 'Kosovo': 'XKX', 'N. Cyprus': '196', 'Somaliland': '706', 'Indian Ocean Ter.': '036' };
const merge = {};
const m = (to, ...ids) => ids.forEach(i => merge[i] = to);
m('208', '304', '234');
m('840', '630', '850', '316', '016', '580');
m('826', '239', '086', '654', '612', '660', '238', '136', '060', '092', '796', '500', '832', '831', '833');
m('250', '666', '876', '663', '652', '258', '540', '260');
m('246', '248');
m('528', '533', '531', '534');
m('554', '570', '184');
m('156', '446', '344');
m('036', '334', '574');
m('504', '732');
const drop = new Set(['010', 'Siachen Glacier']);

// decode arcs
const { scale, translate } = topo.transform;
const arcs = topo.arcs.map(arc => {
  let x = 0, y = 0;
  return arc.map(([dx, dy]) => { x += dx; y += dy; return [x * scale[0] + translate[0], y * scale[1] + translate[1]]; });
});

// Natural Earth I projection
const W = 2000;
function proj(lon, lat) {
  const l = lon * Math.PI / 180, p = Math.max(-62, Math.min(84, lat)) * Math.PI / 180;
  const p2 = p * p, p4 = p2 * p2;
  const x = l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)));
  const y = p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)));
  return [x, y];
}
const xmax = proj(180, 0)[0];
const ytop = proj(0, 84)[1], ybot = proj(0, -60)[1];
const S = W / (2 * xmax);
const H = Math.round((ytop - ybot) * S);
const P = (lon, lat) => { const [x, y] = proj(lon, lat); return [(x + xmax) * S, (ytop - y) * S]; };

function ringPoints(ring) {
  const pts = [];
  ring.forEach((ai, k) => {
    let a = ai >= 0 ? arcs[ai] : arcs[~ai].slice().reverse();
    a.forEach((pt, j) => { if (k > 0 && j === 0) return; pts.push(pt); });
  });
  return pts;
}

const countries = {};
const arcOwners = new Map();
let jumps = 0;
for (const g of topo.objects.countries.geometries) {
  const nm = g.properties.name;
  let id = g.id === undefined ? byName[nm] : g.id;
  if (drop.has(g.id) || drop.has(nm) || !id) continue;
  const isMain = !merge[id];
  if (merge[id]) id = merge[id];
  const polys = g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : [];
  const c = countries[id] || (countries[id] = { d: '', area: 0, best: null, bestA: -1, ring: null, mBest: null, mA: -1, mRing: null });
  for (const poly of polys) {
    let polyArea = 0, cx = 0, cy = 0, outer = null;
    poly.forEach((ring, ri) => {
      ring.forEach(ai => {
        const k = ai >= 0 ? ai : ~ai;
        if (!arcOwners.has(k)) arcOwners.set(k, new Set());
        arcOwners.get(k).add(id);
      });
      let raw = ringPoints(ring);
      let cross = false;
      for (let i = 1; i < raw.length; i++) if (Math.abs(raw[i][0] - raw[i - 1][0]) > 180) cross = true;
      if (cross) {
        const pos = raw.filter(p => p[0] > 0).length >= raw.length / 2;
        raw = raw.map(([lo, la]) => [pos ? (lo < 0 ? 180 : lo) : (lo > 0 ? -180 : lo), la]);
      }
      const pts = raw.map(([lo, la]) => P(lo, la));
      let s = '', last = null, prev = null;
      for (const [x, y] of pts) {
        if (prev && Math.abs(x - prev[0]) > W / 2) jumps++;
        prev = [x, y];
        const rx = Math.round(x * 10) / 10, ry = Math.round(y * 10) / 10;
        if (last && last[0] === rx && last[1] === ry) continue;
        s += (last ? 'L' : 'M') + rx + ' ' + ry;
        last = [rx, ry];
      }
      c.d += s + 'Z';
      // shoelace
      let a = 0, sx = 0, sy = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
        const f = x0 * y1 - x1 * y0; a += f; sx += (x0 + x1) * f; sy += (y0 + y1) * f;
      }
      a /= 2;
      if (ri === 0 && Math.abs(a) > 1e-9) { polyArea = Math.abs(a); cx = sx / (6 * a); cy = sy / (6 * a); outer = pts; }
    });
    c.area += polyArea;
    if (polyArea > c.bestA) { c.bestA = polyArea; c.best = [cx, cy]; c.ring = outer; }
    if (isMain && polyArea > c.mA) { c.mA = polyArea; c.mBest = [cx, cy]; c.mRing = outer; }
  }
}
// Bester Platz für Beschriftung: Punkt im Inneren mit größtem Abstand zum Rand
function inside(r, x, y) { let o = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; } return o; }
function edgeDist(r, x, y) { let m = Infinity; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [ax, ay] = r[j], [bx, by] = r[i]; const dx = bx - ax, dy = by - ay; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(x - ax - t * dx, y - ay - t * dy)); } return m; }
function labelPoint(r, fallback) {
  if (!r || r.length < 4) return fallback;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of r) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  let best = fallback, bd = inside(r, fallback[0], fallback[1]) ? edgeDist(r, fallback[0], fallback[1]) : -1;
  let cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = x1 - x0, h = y1 - y0;
  for (let it = 0; it < 4; it++) {
    const N = 24;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
      const x = cx - w / 2 + w * i / N, y = cy - h / 2 + h * j / N;
      if (!inside(r, x, y)) continue;
      const d = edgeDist(r, x, y);
      if (d > bd) { bd = d; best = [x, y]; }
    }
    cx = best[0]; cy = best[1]; w /= 4; h /= 4;
  }
  return best;
}
const nb = {};
for (const owners of arcOwners.values()) {
  const o = [...owners];
  for (const a of o) for (const b of o) if (a !== b) (nb[a] = nb[a] || new Set()).add(b);
}
const res = { w: W, h: H, c: {} };
for (const [id, c] of Object.entries(countries)) {
  if (c.mBest) { c.best = c.mBest; c.ring = c.mRing; }
  res.c[id] = {
    d: c.d,
    x: Math.round(c.best[0] * 10) / 10,
    y: Math.round(c.best[1] * 10) / 10,
    ...(() => { const l = labelPoint(c.ring, c.best); return { lx: Math.round(l[0] * 10) / 10, ly: Math.round(l[1] * 10) / 10 }; })(),
    a: Math.round(c.area),
    n: nb[id] ? [...nb[id]] : []
  };
}
fs.writeFileSync(out, '// Generiert aus Natural Earth (world-atlas, 1:50m), Public Domain\nwindow.MAPDATA=' + JSON.stringify(res) + ';\n');
console.log('countries', Object.keys(res.c).length, 'size', fs.statSync(out).size, 'H', H, 'jumps', jumps);
