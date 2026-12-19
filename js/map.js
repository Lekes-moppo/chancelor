// ===== Weltkarte (SVG) – Flaggen, Namen, Symbole; Maus & Touch: Ziehen, Pinch-Zoom, Mausrad, Tippen =====
const SVGNS = 'http://www.w3.org/2000/svg';
const REGIME_COLOR = { D: 'var(--demo)', A: 'var(--auto)', X: 'var(--dikt)' };
const FLAG_IMG = /Windows/.test(navigator.userAgent);
// Die Karte wird größer gezeichnet als sichtbar (Rand je Seite), damit beim Ziehen keine leeren Flächen auftauchen
const OVERSCAN = 0.4;
const flagEmoji = iso => String.fromCodePoint(...[...iso].map(c => 127397 + c.charCodeAt(0)));

class WorldMap {
  constructor(svg, { onClick, onHover, fill, label }) {
    this.svg = svg; this.onClick = onClick; this.onHover = onHover; this.fill = fill; this.label = label || (() => ({}));
    const M = window.MAPDATA;
    this.W = M.w; this.H = M.h;
    this.vb = { x: 0, y: 0, w: M.w, h: M.h };
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.classList.add('os');
    this.g = document.createElementNS(SVGNS, 'g');
    this.lg = document.createElementNS(SVGNS, 'g');
    this.lg.setAttribute('class', 'labels');
    svg.appendChild(this.g); svg.appendChild(this.lg);
    this.els = {}; this.lbls = {};
    const small = [];
    for (const [id, c] of Object.entries(M.c)) {
      const p = document.createElementNS(SVGNS, 'path');
      p.setAttribute('d', c.d);
      p.setAttribute('class', 'c');
      p.dataset.id = id;
      this.g.appendChild(p);
      this.els[id] = [p];
      if (c.a < 30) small.push([id, c]);
    }
    for (const [id, c] of small) {
      const ci = document.createElementNS(SVGNS, 'circle');
      ci.setAttribute('cx', c.x); ci.setAttribute('cy', c.y); ci.setAttribute('r', 4);
      ci.setAttribute('class', 'c dotc'); ci.dataset.id = id;
      this.g.appendChild(ci);
      this.els[id].push(ci);
    }
    // Beschriftungen: Flagge + Name + Symbol
    const order = Object.entries(M.c).sort((a, b) => a[1].a - b[1].a);
    for (const [id, c] of order) {
      const iso = typeof ISO2 !== 'undefined' && ISO2[id];
      const g = document.createElementNS(SVGNS, 'g');
      g.setAttribute('class', 'lbl');
      let fl;
      if (iso && (FLAG_IMG || iso === 'XK')) {
        fl = document.createElementNS(SVGNS, 'g');
        const bg = document.createElementNS(SVGNS, 'rect');
        bg.setAttribute('x', -12.5); bg.setAttribute('y', -17.5); bg.setAttribute('width', 25); bg.setAttribute('height', 18); bg.setAttribute('rx', 3);
        bg.setAttribute('class', 'lbl-flagbg');
        fl.appendChild(bg);
        const im = document.createElementNS(SVGNS, 'image');
        fl.appendChild(im);
        im.setAttribute('href', `https://flagcdn.com/w40/${iso.toLowerCase()}.png`);
        im.setAttribute('x', -11); im.setAttribute('y', -16); im.setAttribute('width', 22); im.setAttribute('height', 15);
        im.setAttribute('preserveAspectRatio', 'xMidYMid slice');
        im.setAttribute('class', 'lbl-flag');
      } else if (iso) {
        fl = document.createElementNS(SVGNS, 'text');
        fl.textContent = flagEmoji(iso);
        fl.setAttribute('y', -3); fl.setAttribute('class', 'lbl-emoji');
      }
      if (fl) g.appendChild(fl);
      const nm = document.createElementNS(SVGNS, 'text');
      nm.setAttribute('class', 'lbl-name'); nm.setAttribute('y', 10);
      nm.textContent = typeof COUNTRIES !== 'undefined' && COUNTRIES[id] ? COUNTRIES[id].name : '';
      g.appendChild(nm);
      const bd = document.createElementNS(SVGNS, 'text');
      bd.setAttribute('class', 'lbl-badge'); bd.setAttribute('x', 17); bd.setAttribute('y', -13);
      g.appendChild(bd);
      this.lg.appendChild(g);
      this.lbls[id] = { g, fl, nm, bd, x: c.lx ?? c.x, y: c.ly ?? c.y, size: Math.sqrt(c.a) };
    }
    this.commit();
    this.bind();
    this.recolor();
  }
  recolor() {
    for (const [id, els] of Object.entries(this.els)) {
      const f = this.fill(id);
      els.forEach(e => { e.style.fill = f.color; e.style.fillOpacity = f.opacity ?? 1; e.classList.toggle('me', !!f.me); e.classList.toggle('enemy', !!f.enemy); });
    }
    for (const id of Object.keys(this.els)) { const f = this.fill(id); if (f.me || f.enemy) this.els[id].forEach(e => this.g.appendChild(e)); }
    if (this.selId) this.els[this.selId].forEach(e => this.g.appendChild(e));
    this.info = {};
    for (const id of Object.keys(this.lbls)) {
      const L = this.lbls[id], inf = this.label(id) || {};
      this.info[id] = inf;
      L.bd.textContent = inf.badge || '';
      L.g.classList.toggle('lbl-me', !!inf.me);
    }
    this.layoutLabels();
  }
  select(id) {
    this.selId = id && this.els[id] ? id : null;
    this.svg.querySelectorAll('.sel').forEach(e => e.classList.remove('sel'));
    if (this.selId) this.els[id].forEach(e => { e.classList.add('sel'); this.g.appendChild(e); });
    this.layoutLabels();
  }
  // Größe/Lage der Karte ohne CSS-Transform (der Elterncontainer wird nie transformiert)
  R() { return this.svg.parentElement.getBoundingClientRect(); }
  ppu(v = this.vb) {
    const r = this.R();
    return Math.min(r.width / v.w, r.height / v.h) || 1;
  }
  layoutLabels() {
    if (!this.info || this._pending) return;
    const ppu = this.ppu(), v = this.vb, placed = [];
    const prio = id => (id === this.selId ? 1e6 : 0) + ((this.info[id] || {}).force ? 1e5 : 0) + this.lbls[id].size;
    const ids = Object.keys(this.lbls).sort((a, b) => prio(b) - prio(a));
    const hit = (x0, y0, x1, y1) => placed.some(p => x0 < p[2] && x1 > p[0] && y0 < p[3] && y1 > p[1]);
    for (const id of ids) {
      const L = this.lbls[id], inf = this.info[id] || {};
      const px = L.size * ppu, must = id === this.selId || inf.force;
      const mx = v.w * OVERSCAN, my = v.h * OVERSCAN;
      const vis = L.x > v.x - mx && L.x < v.x + v.w + mx && L.y > v.y - my && L.y < v.y + v.h + my;
      let showFlag = vis && !inf.hideFlag && !!L.fl && (px > 26 || must);
      let showName = vis && (px > 60 || (must && px > 14) || id === this.selId);
      if (!showFlag && !showName) { L.g.style.display = 'none'; continue; }
      const k = clamp(px / 140, 0.85, 1.35);
      const sx = (L.x - v.x) * ppu, sy = (L.y - v.y) * ppu;
      const box = (f, n) => {
        const hw = Math.max(f ? 14 : 0, n ? L.nm.textContent.length * 3.3 : 0) * k;
        return [sx - hw - 2, sy - (f ? 19 : 6) * k - 2, sx + hw + 2, sy + (n ? 14 : 1) * k + 2];
      };
      let bx = box(showFlag, showName);
      if (!must && hit(...bx)) {
        if (showFlag && showName) { showName = false; bx = box(true, false); }
        if (hit(...bx)) { L.g.style.display = 'none'; continue; }
      }
      placed.push(bx);
      L.g.style.display = '';
      L.g.setAttribute('transform', `translate(${L.x},${L.y}) scale(${k / ppu})`);
      if (L.fl) L.fl.style.display = showFlag ? '' : 'none';
      L.nm.style.display = showName ? '' : 'none';
      L.nm.setAttribute('y', showFlag ? 10 : 4);
    }
  }
  // Während Gesten wird die Karte nur per GPU verschoben/skaliert (CSS-Transform) –
  // erst danach wird sie scharf neu gezeichnet (commit). Das macht Zoomen und Ziehen flüssig.
  applyVB(now = false) {
    const v = this.vb, c = this.cvb;
    if (now || !c) return this.commit();
    const r = this.R();
    const sC = Math.max(c.w / r.width, c.h / r.height), sV = Math.max(v.w / r.width, v.h / r.height);
    const k = sC / sV;
    const offX = (r.width - c.w / sC) / 2, offY = (r.height - c.h / sC) / 2;
    const tx = offX * (1 - k) + (c.x - v.x) / sV, ty = offY * (1 - k) + (c.y - v.y) / sV;
    this.svg.style.transform = `translate3d(${tx}px,${ty}px,0) scale(${k})`;
    this._pending = true;
    clearTimeout(this._ct);
    // zu weit vom gezeichneten Bild entfernt → sofort neu zeichnen, sonst kurz nach der letzten Bewegung
    const lim = OVERSCAN * 0.9;
    if (k < 1 / (1 + 2 * lim) || k > 2.5 || Math.abs(tx) > r.width * lim || Math.abs(ty) > r.height * lim) this.commit();
    else this._ct = setTimeout(() => { if (!this._busy) this.commit(); }, 160);
  }
  commit() {
    clearTimeout(this._ct);
    const v = this.vb;
    this.cvb = { ...v };
    const m = OVERSCAN, f = 1 + 2 * m;
    this.svg.setAttribute('viewBox', `${v.x - v.w * m} ${v.y - v.h * m} ${v.w * f} ${v.h * f}`);
    this.svg.style.transform = '';
    this._pending = false;
    const r = Math.max(0.5, 4 / Math.sqrt(this.W / v.w));
    if (r !== this._r) { this._r = r; this.svg.querySelectorAll('.dotc').forEach(c => c.setAttribute('r', r)); }
    this.layoutLabels();
  }
  visible(v = this.vb) {
    const r = this.R();
    const sc = Math.max(v.w / (r.width || 1), v.h / (r.height || 1));
    return { w: (r.width || 1) * sc, h: (r.height || 1) * sc };
  }
  clampVB(v = this.vb) {
    v.w = clamp(v.w, this.W / 60, this.W); v.h = v.w * this.H / this.W;
    // Bildmitte muss auf der Weltkarte bleiben
    v.x = clamp(v.x, -v.w / 2, this.W - v.w / 2);
    v.y = clamp(v.y, -v.h / 2, this.H - v.h / 2);
    return v;
  }
  stopMotion() { cancelAnimationFrame(this._anim); cancelAnimationFrame(this._wheelRaf); this._wheelRaf = null; this._wheel = null; this._busy = false; }
  animateTo(t, ms = 450) {
    this.clampVB(t);
    this.stopMotion();
    const f = { ...this.vb }, t0 = performance.now();
    // Zoom logarithmisch interpolieren, Mittelpunkt linear – wirkt natürlicher
    const fc = { x: f.x + f.w / 2, y: f.y + f.h / 2 }, tc = { x: t.x + t.w / 2, y: t.y + t.h / 2 };
    this._busy = true;
    const step = now => {
      const p = Math.min(1, (now - t0) / ms), e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      const w = f.w * Math.pow(t.w / f.w, e), h = w * this.H / this.W;
      const cx = fc.x + (tc.x - fc.x) * e, cy = fc.y + (tc.y - fc.y) * e;
      Object.assign(this.vb, { x: cx - w / 2, y: cy - h / 2, w, h });
      if (p < 1) { this.applyVB(); this._anim = requestAnimationFrame(step); }
      else { this._busy = false; this.commit(); }
    };
    this._anim = requestAnimationFrame(step);
  }
  // fx/fy: an welcher Stelle des Bildschirms (Anteil 0..1) das Land erscheinen soll
  focus(id, zoom = 6, animate = true, fx = 0.5, fy = 0.5) {
    const c = window.MAPDATA.c[id]; if (!c) return;
    const r = this.R();
    const portrait = r.height > r.width * 1.2;
    const span = clamp(Math.sqrt(c.a) * zoom * (portrait ? 1.25 : 1), this.W / 30, this.W / 1.6);
    const t = { w: span, h: span * this.H / this.W };
    const vis = this.visible(t);
    t.x = (c.lx ?? c.x) + (0.5 - fx) * vis.w - span / 2;
    t.y = (c.ly ?? c.y) + (0.5 - fy) * vis.h - t.h / 2;
    if (animate) this.animateTo(t); else { this.stopMotion(); Object.assign(this.vb, this.clampVB(t)); this.commit(); }
  }
  zoomBy(factor) {
    const v = this.vb, nw = v.w * factor;
    this.animateTo({ w: nw, h: nw * this.H / this.W, x: v.x + (v.w - nw) / 2, y: v.y + (v.h - nw * this.H / this.W) / 2 }, 300);
  }
  overview() { this.animateTo({ x: 0, y: 0, w: this.W, h: this.H }, 550); }
  toSvg(cx, cy, vb = this.vb) {
    const r = this.R();
    const scale = Math.max(vb.w / r.width, vb.h / r.height);
    const ox = (r.width * scale - vb.w) / 2, oy = (r.height * scale - vb.h) / 2;
    return { x: vb.x + (cx - r.left) * scale - ox, y: vb.y + (cy - r.top) * scale - oy, scale };
  }
  zoomAt(cx, cy, factor) {
    const p = this.toSvg(cx, cy);
    const nw = clamp(this.vb.w * factor, this.W / 60, this.W);
    const f = nw / this.vb.w;
    this.vb.x = p.x - (p.x - this.vb.x) * f; this.vb.y = p.y - (p.y - this.vb.y) * f;
    this.vb.w = nw; this.vb.h = nw * this.H / this.W;
    this.clampVB(); this.applyVB();
  }
  // Mausrad/Trackpad: Zoom sanft nachziehen statt zu springen
  wheelZoom(e) {
    cancelAnimationFrame(this._anim);
    const d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 400 : 1);
    const w = this._wheel || (this._wheel = { f: 1 });
    w.f *= Math.exp(clamp(d, -300, 300) * 0.0022);
    w.x = e.clientX; w.y = e.clientY;
    if (this._wheelRaf) return;
    this._busy = true;
    const step = () => {
      const W = this._wheel; if (!W) return;
      const f = Math.pow(W.f, 0.28);
      this.zoomAt(W.x, W.y, f);
      W.f /= f;
      if (Math.abs(Math.log(W.f)) > 0.003) this._wheelRaf = requestAnimationFrame(step);
      else { this._wheelRaf = null; this._wheel = null; this._busy = false; this.applyVB(); }
    };
    this._wheelRaf = requestAnimationFrame(step);
  }
  // Schwung nach dem Loslassen
  fling(vx, vy) {
    this.stopMotion();
    if (Math.hypot(vx, vy) < 0.25) { this.commit(); return; }
    let last = performance.now();
    this._busy = true;
    const step = now => {
      const dt = Math.min(40, now - last); last = now;
      const s = this.toSvg(0, 0).scale;
      this.vb.x -= vx * dt * s; this.vb.y -= vy * dt * s;
      this.clampVB();
      const decay = Math.pow(0.94, dt / 16);
      vx *= decay; vy *= decay;
      if (Math.hypot(vx, vy) > 0.03) { this.applyVB(); this._anim = requestAnimationFrame(step); }
      else { this._busy = false; this.commit(); }
    };
    this._anim = requestAnimationFrame(step);
  }
  bind() {
    const svg = this.svg, ptrs = new Map();
    let gesture = null, lastTap = { t: 0, x: 0, y: 0 }, trail = [];
    const center = () => { const a = [...ptrs.values()]; return { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2, d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) }; };

    svg.addEventListener('wheel', e => { e.preventDefault(); this.wheelZoom(e); }, { passive: false });
    svg.addEventListener('pointerdown', e => {
      this.stopMotion();
      this._busy = true;
      svg.setPointerCapture(e.pointerId);
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      trail = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
      if (ptrs.size === 1) gesture = { type: 'pan', sx: e.clientX, sy: e.clientY, vb: { ...this.vb }, moved: false, target: e.target.dataset && e.target.dataset.id, t: Date.now() };
      else if (ptrs.size === 2) { const c = center(); gesture = { type: 'pinch', c, vb: { ...this.vb }, anchor: this.toSvg(c.x, c.y), moved: true }; }
    });
    svg.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) { if (e.pointerType === 'mouse') this.onHover(e.target.dataset && e.target.dataset.id || null, e); return; }
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!gesture) return;
      if (gesture.type === 'pan' && ptrs.size === 1) {
        const dx = e.clientX - gesture.sx, dy = e.clientY - gesture.sy;
        if (!gesture.moved && Math.hypot(dx, dy) > 7) { gesture.moved = true; svg.classList.add('dragging'); this.onHover(null); }
        if (gesture.moved) {
          const now = performance.now();
          trail.push({ x: e.clientX, y: e.clientY, t: now });
          while (trail.length > 2 && now - trail[0].t > 90) trail.shift();
          const s = this.toSvg(0, 0, gesture.vb).scale;
          this.vb.x = gesture.vb.x - dx * s; this.vb.y = gesture.vb.y - dy * s;
          this.clampVB(); this.applyVB();
        } else if (e.pointerType === 'mouse') this.onHover(e.target.dataset && e.target.dataset.id || null, e);
      } else if (gesture.type === 'pinch' && ptrs.size === 2) {
        const c = center();
        const nw = clamp(gesture.vb.w * gesture.c.d / Math.max(c.d, 1), this.W / 60, this.W);
        this.vb.w = nw; this.vb.h = nw * this.H / this.W;
        const r = this.R();
        const scale = Math.max(this.vb.w / r.width, this.vb.h / r.height);
        const ox = (r.width * scale - this.vb.w) / 2, oy = (r.height * scale - this.vb.h) / 2;
        this.vb.x = gesture.anchor.x - (c.x - r.left) * scale + ox;
        this.vb.y = gesture.anchor.y - (c.y - r.top) * scale + oy;
        this.clampVB(); this.applyVB();
      }
    });
    const up = e => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.delete(e.pointerId);
      svg.classList.remove('dragging');
      if (gesture && gesture.type === 'pan' && !gesture.moved && ptrs.size === 0 && Date.now() - gesture.t < 600) {
        this._busy = false;
        if (this._pending) this.commit();
        const now = Date.now();
        if (now - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) {
          // Doppeltipp: hineinzoomen
          const p = this.toSvg(e.clientX, e.clientY), nw = this.vb.w / 2.2;
          this.animateTo({ w: nw, h: nw * this.H / this.W, x: p.x - nw / 2, y: p.y - nw * this.H / this.W / 2 }, 320);
          lastTap.t = 0;
        } else {
          lastTap = { t: now, x: e.clientX, y: e.clientY };
          this.onClick(gesture.target || null);
        }
      } else if (ptrs.size === 0 && gesture && gesture.type === 'pan' && gesture.moved) {
        // Schwung aus den letzten ~90 ms berechnen
        const a = trail[0], b = trail[trail.length - 1], dt = b ? b.t - a.t : 0;
        if (dt > 10 && performance.now() - b.t < 60) this.fling((b.x - a.x) / dt, (b.y - a.y) / dt);
        else { this._busy = false; this.commit(); }
      } else if (ptrs.size === 0) { this._busy = false; if (this._pending) this.commit(); }
      if (ptrs.size === 1 && gesture && gesture.type === 'pinch') { const p = [...ptrs.values()][0]; gesture = { type: 'pan', sx: p.x, sy: p.y, vb: { ...this.vb }, moved: true }; trail = []; }
      else if (ptrs.size === 0) gesture = null;
    };
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', up);
    svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') this.onHover(null); });
    window.addEventListener('resize', () => this.commit());
  }
}

function legendHTML() {
  return `<span><i style="background:var(--demo)"></i>Demokratie</span><span><i style="background:var(--auto)"></i>Autoritär</span><span><i style="background:var(--dikt)"></i>Diktatur</span>`;
}
function relColor(r) {
  const neg = [224, 69, 123], mid = [111, 120, 150], pos = [47, 191, 143];
  const t = clamp(Math.abs(r) / 80, 0, 1), to = r < 0 ? neg : pos;
  const c = mid.map((m, i) => Math.round(m + (to[i] - m) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
